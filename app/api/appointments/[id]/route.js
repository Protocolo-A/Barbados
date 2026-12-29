import { audit } from '@/lib/audit';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { createNotification } from '@/lib/notify';
import { getIO } from '@/lib/socket';
import { z } from 'zod';
const schema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED']).optional(),
  barberId: z.string().uuid().nullable().optional(),
  notes: z.string().max(500).optional(),
});

export async function PATCH(request, { params }) {
  const user = await requireUser();
  if (!user) return error('No autorizado.', 401);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);
  const { id } = await params;
  const item = await prisma.appointment.findUnique({ where: { id }, include: { payment: true } });
  if (!item) return error('Cita no encontrada.', 404);

  const canManage = user.role === 'ADMIN' || (user.role === 'BARBER' && item.barberId === user.id);
  const canCancel = user.role === 'CLIENT' && item.clientId === user.id;
  if (!canManage && !canCancel) return error('No tienes permiso para modificar esta cita.', 403);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error('Datos inválidos.', 422);
  const data = canCancel ? { status: 'CANCELLED' } : parsed.data;
  if (user.role === 'BARBER' && data.barberId !== undefined) return error('Solo administración puede asignar o cambiar al barbero.', 403);

  if (data.status === 'CANCELLED' && item.payment && ['PENDING', 'PAID'].includes(item.payment.status)) {
    return error(item.payment.status === 'PAID'
      ? 'Esta cita tiene un pago confirmado. Gestiona primero un reembolso fuera del sistema antes de cancelarla.'
      : 'Esta cita tiene un enlace de pago activo. Resuelve el intento de pago antes de cancelarla.', 409);
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      if (data.barberId !== undefined && data.barberId !== null) {
        const barber = await tx.user.findFirst({ where: { id: data.barberId, role: 'BARBER', active: true }, select: { id: true } });
        if (!barber) throw new Error('BARBER_UNAVAILABLE');
        if (data.status === undefined || ['PENDING', 'CONFIRMED'].includes(data.status)) {
          const overlap = await tx.appointment.findFirst({
            where: { id: { not: id }, barberId: data.barberId, status: { in: ['PENDING', 'CONFIRMED'] }, startsAt: { lt: item.endsAt }, endsAt: { gt: item.startsAt } },
            select: { id: true },
          });
          if (overlap) throw new Error('BARBER_BUSY');
        }
      }
      return tx.appointment.update({
        where: { id }, data,
        include: { client: { select: { id: true, name: true } }, barber: { select: { id: true, name: true } }, service: true },
      });
    }, { isolationLevel: 'Serializable' });

    await createNotification({ userId: item.clientId, title: 'Actualización de cita', body: `Tu cita ahora está: ${updated.status}.` });
    if (updated.barberId && updated.barberId !== item.barberId) await createNotification({ userId: updated.barberId, title: 'Nueva cita asignada', body: `Tienes una cita de ${updated.client.name} para ${updated.service.name}.` });
    getIO()?.to(`user:${item.clientId}`).emit('appointment:updated', updated);
    if (updated.barberId) getIO()?.to(`user:${updated.barberId}`).emit('appointment:updated', updated);
    return json({ appointment: updated });
  } catch (e) {
    if (e.message === 'BARBER_BUSY' || e.code === 'P2034') return error('Ese barbero ya tiene otra cita en ese horario. Actualiza y vuelve a intentar.', 409);
    if (e.message === 'BARBER_UNAVAILABLE') return error('Barbero no válido.', 422);
    console.error('Appointment update:', e.message);
    return error('No se pudo actualizar la cita.', 500);
  }
}

export async function DELETE(request, { params }) {
  const actor = await requireUser(['ADMIN']);
  if (!actor) return error('No autorizado.', 403);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);

  const { id } = await params;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.payment.deleteMany({ where: { appointmentId: id } });
      await tx.appointment.delete({ where: { id } });
    });
    await audit(request, actor.id, 'DELETE', 'Appointment', id);
    return json({ ok: true, deletedId: id });
  } catch (err) {
    if (err?.code === 'P2025') return error('Cita no encontrada.', 404);
    if (err?.code === 'P2003') {
      return error('No se puede borrar la cita porque tiene registros vinculados.', 409);
    }
    console.error('Appointment delete:', err?.message || err);
    return error('No se pudo eliminar la cita.', 500);
  }
}
