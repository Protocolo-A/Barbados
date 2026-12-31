import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { createNotification } from '@/lib/notify';
import { z } from 'zod';

const schema = z.object({
  serviceId: z.string().uuid(),
  barberId: z.string().uuid().optional().nullable(),
  startsAt: z.string().datetime(),
  notes: z.string().max(500).optional(),
});

export async function GET() {
  const user = await requireUser();
  if (!user) return error('No autorizado.', 401);
  const where = user.role === 'ADMIN' ? {} : user.role === 'BARBER' ? { barberId: user.id } : { clientId: user.id };
  const appointments = await prisma.appointment.findMany({
    where,
    include: { client: { select: { id: true, name: true, email: true } }, barber: { select: { id: true, name: true } }, service: true, payment: true },
    orderBy: { startsAt: 'asc' }, take: 150,
  });
  return json({ appointments });
}

export async function POST(request) {
  const user = await requireUser();
  if (!user) return error('Inicia sesión para reservar.', 401);
  if (user.role !== 'CLIENT' && user.role !== 'ADMIN') return error('Este perfil no puede reservar.', 403);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error('Datos de reserva inválidos.', 422);

  const { serviceId, barberId, startsAt, notes } = parsed.data;
  const start = new Date(startsAt);
  if (start < new Date(Date.now() - 60_000)) return error('El horario debe ser futuro.', 422);
  const service = await prisma.service.findFirst({ where: { id: serviceId, active: true } });
  if (!service) return error('Servicio no disponible.', 404);
  const end = new Date(start.getTime() + service.durationMin * 60_000);

  try {
    const appointment = await prisma.$transaction(async (tx) => {
      let barber = null;
      if (barberId) {
        barber = await tx.user.findFirst({ where: { id: barberId, role: 'BARBER', active: true } });
        if (!barber) throw new Error('BARBER_UNAVAILABLE');
        const overlap = await tx.appointment.findFirst({
          where: { barberId: barber.id, status: { in: ['PENDING', 'CONFIRMED'] }, startsAt: { lt: end }, endsAt: { gt: start } },
          select: { id: true },
        });
        if (overlap) throw new Error('BARBER_BUSY');
      } else {
        const candidates = await tx.user.findMany({ where: { role: 'BARBER', active: true }, select: { id: true, name: true } });
        for (const candidate of candidates) {
          const overlap = await tx.appointment.findFirst({
            where: { barberId: candidate.id, status: { in: ['PENDING', 'CONFIRMED'] }, startsAt: { lt: end }, endsAt: { gt: start } },
            select: { id: true },
          });
          if (!overlap) { barber = candidate; break; }
        }
        if (candidates.length && !barber) throw new Error('BARBER_BUSY');
      }
      return tx.appointment.create({
        data: { clientId: user.id, barberId: barber?.id || null, serviceId, startsAt: start, endsAt: end, notes, price: service.price },
        include: { service: true, barber: { select: { name: true } } },
      });
    }, { isolationLevel: 'Serializable' });

    if (appointment.barberId) await createNotification({ userId: appointment.barberId, title: 'Nueva solicitud de cita', body: `${user.name} solicitó ${service.name}.` });
    const admins = await prisma.user.findMany({ where: { role: 'ADMIN', active: true }, select: { id: true } });
    await Promise.allSettled(admins.filter((admin) => admin.id !== user.id).map((admin) => createNotification({ userId: admin.id, title: 'Nueva cita solicitada', body: `${user.name} solicitó ${service.name}.` })));
    return json({ appointment }, 201);
  } catch (e) {
    if (e.message === 'BARBER_BUSY' || e.code === 'P2034') return error('Ese horario acaba de ocuparse. Elige otra hora o barbero.', 409);
    if (e.message === 'BARBER_UNAVAILABLE') return error('Barbero no disponible.', 404);
    console.error('Appointment creation:', e.message);
    return error('No se pudo crear la cita.', 500);
  }
}
