import { randomUUID } from 'node:crypto';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { createWompiPaymentLink, isWompiEnabled } from '@/lib/wompi';
import { z } from 'zod';
import { releaseExpiredOrderReservations } from '@/lib/order-reservations';

const schema = z.object({ orderId: z.string().uuid().optional(), appointmentId: z.string().uuid().optional() })
  .refine(v => Boolean(v.orderId) !== Boolean(v.appointmentId));
export const runtime = 'nodejs';

export async function POST(request) {
  const user = await requireUser();
  if (!user) return error('Inicia sesión para continuar.', 401);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);
  await releaseExpiredOrderReservations();
  if (!(await isWompiEnabled())) return error('La pasarela Wompi aún no está habilitada por el propietario.', 503);

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error('Selecciona un pedido o una cita.', 422);

  let amount, title, order = null, appointmentId = null, existingPayment = null;
  if (parsed.data.orderId) {
    order = await prisma.order.findFirst({ where: { id: parsed.data.orderId, userId: user.id }, include: { items: true } });
    if (!order || order.paymentStatus !== 'PENDING' || order.status !== 'PENDING') return error('Pedido no disponible para pago.', 404);
    if (!order.reservationExpiresAt || order.reservationExpiresAt <= new Date()) return error('La reserva de inventario venció. Crea un pedido nuevo.', 409);
    amount = Number(order.total);
    title = `Pedido Barbados ${order.id.slice(0, 8)}`;
    existingPayment = await prisma.payment.findUnique({ where: { orderId: order.id } });
  } else {
    const appointment = await prisma.appointment.findFirst({ where: { id: parsed.data.appointmentId, clientId: user.id }, include: { service: true } });
    if (!appointment || appointment.status === 'CANCELLED') return error('Cita no disponible para pago.', 404);
    appointmentId = appointment.id;
    existingPayment = await prisma.payment.findUnique({ where: { appointmentId } });
    if (existingPayment?.status === 'PAID') return error('Esta cita ya tiene un pago confirmado.', 409);
    amount = Number(appointment.price);
    title = `Servicio Barbados: ${appointment.service.name}`;
  }

  if (existingPayment?.status === 'PENDING' && existingPayment.checkoutUrl) {
    if (existingPayment.expiresAt && existingPayment.expiresAt <= new Date()) {
      return error(order
        ? 'El enlace de este pedido venció. La reserva se liberará automáticamente; después podrás crear un pedido nuevo.'
        : 'El enlace de pago venció. Actualiza la página para solicitar uno nuevo.', 409);
    }
    // No creamos otro enlace mientras haya un intento pendiente: evitamos dos enlaces cobrables para la misma operación.
    return json({ checkoutUrl: existingPayment.checkoutUrl, reference: existingPayment.providerRef });
  }

  const reference = `BARBADOS-${order ? 'ORDER' : 'APPT'}-${order?.id || appointmentId}-${randomUUID()}`;
  const expiresAt = order
    ? new Date(Math.min(Date.now() + 45 * 60 * 1000, order.reservationExpiresAt.getTime() - 15 * 60 * 1000))
    : null;
  if (expiresAt && expiresAt <= new Date()) return error('El tiempo de reserva está por vencer. Crea un pedido nuevo después de liberar el inventario.', 409);

  try {
    const link = await createWompiPaymentLink({ reference, amount, title, description: title, expiresAt });
    const data = {
      provider: 'WOMPI', providerRef: reference, checkoutUrl: link.urlEnlace, amount, status: 'PENDING',
      transactionRef: null, rawPayload: link, createdAt: new Date(), expiresAt,
    };
    await prisma.payment.upsert({
      where: order ? { orderId: order.id } : { appointmentId },
      update: data,
      create: { orderId: order?.id || null, appointmentId, ...data },
    });
    return json({ checkoutUrl: link.urlEnlace, qrCodeUrl: link.urlQrCodeEnlace, reference });
  } catch (e) {
    console.error('Wompi link:', e.message);
    return error('No fue posible iniciar el pago. Verifica la configuración del comercio.', 502);
  }
}
