import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { z } from 'zod';

const schema = z.object({
  mode: z.enum(['SELECTED', 'CLEAN_CLOSED', 'ALL']).default('SELECTED'),
  ids: z.array(z.string().min(1)).max(500).optional(),
});

export async function POST(request) {
  const actor = await requireUser(['ADMIN']);
  if (!actor) return error('No autorizado.', 403);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error('Solicitud inválida.', 422);

  const { mode, ids = [] } = parsed.data;
  let where;

  if (mode === 'SELECTED') {
    if (!ids.length) return error('Selecciona al menos una cita.', 400);
    where = { id: { in: ids } };
  } else if (mode === 'CLEAN_CLOSED') {
    where = { status: { in: ['CANCELLED', 'COMPLETED'] } };
  } else {
    where = {};
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const targets = await tx.appointment.findMany({ where, select: { id: true } });
      const targetIds = targets.map((t) => t.id);
      if (!targetIds.length) return { count: 0 };
      await tx.payment.deleteMany({ where: { appointmentId: { in: targetIds } } });
      return tx.appointment.deleteMany({ where: { id: { in: targetIds } } });
    });
    return json({ ok: true, count: result.count });
  } catch (err) {
    if (err?.code === 'P2003') {
      return error('Algunas citas tienen registros vinculados y no pudieron eliminarse.', 409);
    }
    console.error('Appointment bulk delete:', err?.message || err);
    return error('No se pudieron eliminar las citas.', 500);
  }
}
