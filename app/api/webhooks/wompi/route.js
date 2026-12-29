import { prisma } from '@/lib/db';
import { json, error } from '@/lib/http';
import { verifyWompiWebhook } from '@/lib/wompi';
import { createNotification } from '@/lib/notify';
import { getIO } from '@/lib/socket';
export const runtime = 'nodejs';
function cents(value) { return Math.round(Number(value) * 100); }

export async function POST(request) {
  const raw = await request.text();
  const hash = request.headers.get('wompi_hash') || request.headers.get('Wompi_Hash');
  if (!(await verifyWompiWebhook(raw, hash))) return error('Firma de webhook no válida.', 401);
  let payload;
  try { payload = JSON.parse(raw); } catch { return error('JSON inválido.', 400); }

  const reference = payload?.EnlacePago?.IdentificadorEnlaceComercio;
  const transactionId = payload?.IdTransaccion;
  const amount = payload?.Monto;
  const transactionAt = new Date(payload?.FechaTransaccion);
  const approved = payload?.ResultadoTransaccion === 'ExitosaAprobada';
  const real = payload?.EsProductiva === true;
  if (!reference || !transactionId || Number.isNaN(transactionAt.getTime())) return error('Datos de transacción incompletos.', 422);

  const payment = await prisma.payment.findUnique({ where: { providerRef: reference }, include: { order: { include: { items: true } }, appointment: true } });
  if (!payment) return error('Referencia de pago no encontrada.', 404);
  if (payment.status === 'PAID') return json({ received: true, duplicate: true });
  if (payment.status !== 'PENDING') return json({ received: true, ignored: true });
  if (payment.createdAt && transactionAt.getTime() < payment.createdAt.getTime() - 5 * 60 * 1000) return error('La fecha de transacción no coincide con el intento de pago.', 409);
  if (payment.expiresAt && transactionAt > payment.expiresAt) return error('El intento de pago ocurrió después del vencimiento del enlace.', 409);
  if (cents(amount) !== cents(payment.amount)) return error('El monto recibido no coincide con el pedido.', 409);
  if (payment.order && (payment.order.status !== 'PENDING' || !payment.order.reservationExpiresAt || payment.order.reservationExpiresAt <= new Date())) {
    return error('La reserva del pedido expiró antes de confirmar el pago.', 409);
  }
  if (payment.appointment?.status === 'CANCELLED') return error('La cita ya fue cancelada.', 409);

  const payloadToStore = { IdTransaccion: transactionId, FechaTransaccion: payload.FechaTransaccion, ResultadoTransaccion: payload.ResultadoTransaccion, EsProductiva: real, Monto: amount };
  const shouldReject = !approved || ((process.env.WOMPI_REQUIRE_PRODUCTIVE_TRANSACTION ?? 'true') === 'true' && !real);
  if (shouldReject) {
    const changed = await prisma.$transaction(async (tx) => {
      if (payment.order) {
        const orderChanged = await tx.order.updateMany({
          where: { id: payment.order.id, status: 'PENDING', paymentStatus: 'PENDING', reservationExpiresAt: { gt: new Date() } },
          data: { status: 'CANCELLED', paymentStatus: 'FAILED', reservationExpiresAt: null },
        });
        if (orderChanged.count !== 1) return false;
        const paymentChanged = await tx.payment.updateMany({ where: { id: payment.id, status: 'PENDING' }, data: { status: 'FAILED', rawPayload: payloadToStore } });
        if (paymentChanged.count !== 1) throw new Error('PAYMENT_STATE_CHANGED');
        for (const item of payment.order.items) {
          const releasedItem = await tx.product.updateMany({ where: { id: item.productId, reservedStock: { gte: item.quantity } }, data: { reservedStock: { decrement: item.quantity } } });
          if (releasedItem.count !== 1) throw new Error('RESERVATION_INTEGRITY');
        }
      } else {
        const paymentChanged = await tx.payment.updateMany({ where: { id: payment.id, status: 'PENDING' }, data: { status: 'FAILED', rawPayload: payloadToStore } });
        if (paymentChanged.count !== 1) return false;
      }
      return true;
    });
    return json({ received: true, paid: false, ignored: !changed });
  }

  try {
    let userId = null;
    let processed = false;
    await prisma.$transaction(async (tx) => {
      if (payment.order) {
        // La transición del pedido es el candado frente al job de expiración.
        const orderChanged = await tx.order.updateMany({
          where: { id: payment.order.id, status: 'PENDING', paymentStatus: 'PENDING', reservationExpiresAt: { gt: new Date() } },
          data: { status: 'PAID', paymentStatus: 'PAID', paidAt: new Date(), reservationExpiresAt: null },
        });
        if (orderChanged.count !== 1) return;
        const paymentChanged = await tx.payment.updateMany({ where: { id: payment.id, status: 'PENDING' }, data: { status: 'PAID', transactionRef: transactionId, paidAt: new Date(), rawPayload: payloadToStore } });
        if (paymentChanged.count !== 1) throw new Error('PAYMENT_STATE_CHANGED');
        for (const item of payment.order.items) {
          const updated = await tx.product.updateMany({
            where: { id: item.productId, stock: { gte: item.quantity }, reservedStock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity }, reservedStock: { decrement: item.quantity } },
          });
          if (updated.count !== 1) throw new Error('STOCK_CHANGED');
        }
        const cost = payment.order.items.reduce((sum, item) => sum + Number(item.unitCost) * item.quantity, 0);
        await tx.sale.upsert({ where: { orderId: payment.order.id }, update: {}, create: { userId: payment.order.userId, orderId: payment.order.id, kind: 'PRODUCT', gross: payment.amount, cost, profit: Number(payment.amount) - cost } });
        userId = payment.order.userId;
      } else if (payment.appointment) {
        const paymentChanged = await tx.payment.updateMany({ where: { id: payment.id, status: 'PENDING' }, data: { status: 'PAID', transactionRef: transactionId, paidAt: new Date(), rawPayload: payloadToStore } });
        if (paymentChanged.count !== 1) return;
        await tx.appointment.updateMany({ where: { id: payment.appointment.id, status: 'PENDING' }, data: { status: 'CONFIRMED' } });
        await tx.sale.upsert({ where: { appointmentId: payment.appointment.id }, update: {}, create: { userId: payment.appointment.clientId, appointmentId: payment.appointment.id, kind: 'SERVICE', gross: payment.amount, cost: 0, profit: payment.amount } });
        userId = payment.appointment.clientId;
      }
      processed = true;
    });
    if (!processed) return json({ received: true, ignored: true });
    if (userId) {
      await createNotification({ userId, title: 'Pago confirmado', body: 'Barbados confirmó tu pago correctamente.' });
      getIO()?.to(`user:${userId}`).emit('payment:confirmed', { reference });
    }
    return json({ received: true, paid: true });
  } catch (e) {
    console.error('Webhook processing error:', e.message);
    return error(e.message === 'STOCK_CHANGED' ? 'No hay existencias suficientes para completar el pedido.' : 'No se pudo procesar la transacción.', 409);
  }
}
