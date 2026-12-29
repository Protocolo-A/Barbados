import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { z } from 'zod';
import { getIO } from '@/lib/socket';
import { createNotification } from '@/lib/notify';
import { encryptSecret, decryptSecret } from '@/lib/crypto-config';

function getClearedSince(room, user) {
  if (user.role === 'ADMIN') return room.clearedAt || new Date(0);
  if (user.id === room.clientId) return room.clientClearedAt || room.clearedAt || new Date(0);
  if (user.id === room.barberId) return room.barberClearedAt || room.clearedAt || new Date(0);
  return room.clearedAt || new Date(0);
}

export async function GET(request, { params }) {
  const user = await requireUser();
  if (!user) return error('No autorizado.', 401);

  const { roomId } = await params;
  const room = await prisma.chatRoom.findUnique({ where: { id: roomId } });
  if (!room) return error('Chat no encontrado.', 404);
  if (!(user.role === 'ADMIN' || room.clientId === user.id || room.barberId === user.id)) {
    return error('No autorizado.', 403);
  }

  const since = getClearedSince(room, user);
  const messages = await prisma.message.findMany({
    where: {
      roomId,
      deletedAt: null,
      createdAt: { gt: since },
    },
    include: { sender: { select: { id: true, name: true, role: true } } },
    orderBy: { createdAt: 'asc' },
    take: 500,
  });

  return json({
    messages: messages.map((m) => ({
      ...m,
      body: m.body ? decryptSecret(m.body) : null,
      fileName: m.fileName ? decryptSecret(m.fileName) : null,
    })),
  });
}

export async function POST(request, { params }) {
  const user = await requireUser();
  if (!user) return error('No autorizado.', 401);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);

  const { roomId } = await params;
  const room = await prisma.chatRoom.findUnique({ where: { id: roomId } });
  if (!room) return error('Chat no encontrado.', 404);
  if (!(user.role === 'ADMIN' || room.clientId === user.id || room.barberId === user.id)) {
    return error('No autorizado.', 403);
  }

  const p = z
    .object({
      body: z.string().trim().max(3000).optional(),
      fileUrl: z.string().regex(/^\/api\/uploads\/[a-f0-9-]{36}\.enc$/i).optional(),
      fileName: z.string().max(180).optional(),
      fileType: z.string().max(100).optional(),
    })
    .refine((v) => Boolean(v.body || v.fileUrl))
    .safeParse(await request.json().catch(() => null));
  if (!p.success) return error('Mensaje vacío o inválido.', 422);

  const message = await prisma.message.create({
    data: {
      roomId,
      senderId: user.id,
      body: p.data.body ? encryptSecret(p.data.body) : null,
      fileUrl: p.data.fileUrl || null,
      fileName: p.data.fileName ? encryptSecret(p.data.fileName) : null,
      fileType: p.data.fileType || null,
    },
    include: { sender: { select: { id: true, name: true, role: true } } },
  });

  const visibleMessage = {
    ...message,
    body: p.data.body || null,
    fileName: p.data.fileName || null,
  };

  const now = new Date();
  const roomUpdate = { updatedAt: now };
  if (user.id === room.clientId && room.barberDeletedAt) roomUpdate.barberDeletedAt = null;
  if (user.id === room.barberId && room.clientDeletedAt) roomUpdate.clientDeletedAt = null;

  await prisma.chatRoom.update({ where: { id: roomId }, data: roomUpdate });

  const recipientIds =
    user.id === room.clientId
      ? room.barberId
        ? [room.barberId]
        : (await prisma.user.findMany({ where: { role: 'ADMIN', active: true }, select: { id: true } })).map((x) => x.id)
      : [room.clientId];

  await Promise.allSettled(
    recipientIds
      .filter((id) => id !== user.id)
      .map((userId) =>
        createNotification({
          userId,
          title: `Mensaje de ${user.name}`,
          body: 'Tienes un mensaje nuevo en tu conversación de Barbados.',
        })
      )
  );

  const io = getIO();
  io?.to(`room:${roomId}`).emit('chat:message', visibleMessage);
  for (const recipientId of recipientIds) {
    if (recipientId !== user.id) io?.to(`user:${recipientId}`).emit('chat:message', visibleMessage);
  }

  return json({ message: visibleMessage }, 201);
}
