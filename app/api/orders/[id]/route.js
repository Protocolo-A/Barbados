import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { createNotification } from '@/lib/notify';
import { audit } from '@/lib/audit';
import { z } from 'zod';

const schema = z.object({ status: z.enum(['PROCESSING', 'COMPLETED']) });

export async function PATCH(request, { params }) {
  const actor = await requireUser(['ADMIN']);
  if (!actor) return error('No autorizado.', 403);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error('Estado de pedido inválido.', 422);
  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id }, select: { id: true, userId: true, paymentStatus: true } });
  if (!order) return error('Pedido no encontrado.', 404);
  if (order.paymentStatus !== 'PAID') return error('Solo puedes gestionar pedidos con pago confirmado.', 409);
  const updated = await prisma.order.update({ where: { id }, data: { status: parsed.data.status } });
  await audit(request, actor.id, 'UPDATE_STATUS', 'Order', id, { status: parsed.data.status });
  await createNotification({ userId: order.userId, title: 'Actualización de pedido', body: `Tu pedido ahora está: ${parsed.data.status === 'PROCESSING' ? 'En preparación' : 'Completado'}.` });
  return json({ order: updated });
}
