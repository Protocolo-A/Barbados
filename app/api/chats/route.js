import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { z } from 'zod';
import { decryptSecret } from '@/lib/crypto-config';

function getClearedForUser(room, user) {
  if (user.id === room.clientId) return room.clientClearedAt || room.clearedAt || new Date(0);
  if (user.id === room.barberId) return room.barberClearedAt || room.clearedAt || new Date(0);
  return room.clearedAt || new Date(0);
}

function isHiddenForUser(room, user) {
  if (user.role === 'ADMIN') return false;
  if (user.id === room.clientId) {
    if (!room.clientDeletedAt) return false;
    return new Date(room.updatedAt).getTime() <= new Date(room.clientDeletedAt).getTime() + 2000;
  }
  if (user.id === room.barberId) {
    if (!room.barberDeletedAt) return false;
    return new Date(room.updatedAt).getTime() <= new Date(room.barberDeletedAt).getTime() + 2000;
  }
  return false;
}

export async function GET() {
  const user = await requireUser();
  if (!user) return error('No autorizado.', 401);

  const where =
    user.role === 'ADMIN'
      ? {}
      : user.role === 'BARBER'
        ? { barberId: user.id }
        : { clientId: user.id };

  const rooms = await prisma.chatRoom.findMany({
    where,
    include: {
      client: { select: { id: true, name: true, role: true } },
      barber: { select: { id: true, name: true, role: true } },
    },
    orderBy: { updatedAt: 'desc' },
    take: 100,
  });

  const visibleRooms = rooms.filter((r) => !isHiddenForUser(r, user));

  const hydrated = await Promise.all(
    visibleRooms.map(async (r) => {
      const since = getClearedForUser(r, user);
      const lastMessages = await prisma.message.findMany({
        where: {
          roomId: r.id,
          deletedAt: null,
          createdAt: { gt: since },
        },
        orderBy: { createdAt: 'desc' },
        take: 1,
        include: { sender: { select: { name: true } } },
      });

      return {
        ...r,
        messages: lastMessages.map((m) => ({
          ...m,
          body: m.body ? decryptSecret(m.body) : null,
        })),
      };
    })
  );

  return json({ rooms: hydrated });
}

export async function POST(request) {
  const user = await requireUser();
  if (!user) return error('Inicia sesión para abrir un chat.', 401);
  const origin = request.headers.get('origin');
  if (origin && !sameOrigin(request)) return error('Origen no permitido.', 403);

  const p = z
    .object({ barberId: z.string().uuid().optional() })
    .safeParse(await request.json().catch(() => null));
  if (!p.success) return error('Datos inválidos.', 422);

  if (user.role === 'CLIENT') {
    const barberId = p.data.barberId || null;
    if (barberId) {
      const barber = await prisma.user.findFirst({
        where: { id: barberId, role: 'BARBER', active: true },
        select: { id: true },
      });
      if (!barber) return error('Barbero no disponible.', 404);
    }

    let room = await prisma.chatRoom.findFirst({
      where: { clientId: user.id, barberId },
    });

    if (!room) {
      room = await prisma.chatRoom.create({ data: { clientId: user.id, barberId } });
    } else if (room.clientDeletedAt) {
      room = await prisma.chatRoom.update({
        where: { id: room.id },
        data: { clientDeletedAt: null },
      });
    }
    return json({ room }, 201);
  }

  if (user.role === 'BARBER') {
    const room = await prisma.chatRoom.findFirst({
      where: { barberId: user.id, clientId: p.data.barberId },
    });
    if (room) {
      const updated = room.barberDeletedAt
        ? await prisma.chatRoom.update({ where: { id: room.id }, data: { barberDeletedAt: null } })
        : room;
      return json({ room: updated });
    }
    return error('No existe un chat con ese cliente.', 404);
  }

  return error('Selecciona una conversación desde el panel administrador.', 422);
}
