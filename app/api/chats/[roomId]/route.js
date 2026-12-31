import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { getIO } from '@/lib/socket';
import { unlink } from 'node:fs/promises';
import path from 'node:path';

export async function DELETE(request, { params }) {
  const user = await requireUser();
  if (!user) return error('No autorizado.', 401);

  const origin = request.headers.get('origin');
  if (origin && !sameOrigin(request)) {
    return error('Origen no permitido.', 403);
  }

  const { roomId } = await params;
  const existing = await prisma.chatRoom.findUnique({ where: { id: roomId } });
  if (!existing) return error('Chat no encontrado.', 404);

  const isClient = existing.clientId === user.id;
  const isBarber = existing.barberId === user.id || (user.role === 'BARBER' && !existing.barberId);
  const isAdmin = user.role === 'ADMIN';
  if (!isClient && !isBarber && !isAdmin) return error('No autorizado.', 403);

  const url = new URL(request.url);
  const keepForParticipants = isAdmin && url.searchParams.get('soft') === '1';

  if (isAdmin && !keepForParticipants) {
    const files = await prisma.message.findMany({
      where: { roomId, fileUrl: { not: null } },
      select: { fileUrl: true },
    });
    await Promise.allSettled(
      files.map((m) => {
        const filename = m.fileUrl?.split('/').pop();
        return filename && /^[a-f0-9-]{36}\.enc$/i.test(filename)
          ? unlink(path.join(process.cwd(), 'storage', 'uploads', filename))
          : Promise.resolve();
      })
    );
    await prisma.$transaction(async (tx) => {
      await tx.message.deleteMany({ where: { roomId } });
      await tx.chatRoom.delete({ where: { id: roomId } });
    });
    getIO()?.to(`room:${roomId}`).emit('chat:deleted-room', { roomId });
    return json({ ok: true, scope: 'hard', roomId });
  }

  const now = new Date();
  const data = {};

  if (user.role === 'BARBER') {
    data.barberDeletedAt = now;
    data.barberClearedAt = now;
    if (!existing.barberId) data.barberId = user.id;
  } else if (isClient) {
    data.clientDeletedAt = now;
    data.clientClearedAt = now;
  } else if (isAdmin) {
    data.clientDeletedAt = now;
    data.barberDeletedAt = now;
    data.clientClearedAt = now;
    data.barberClearedAt = now;
    data.clearedAt = now;
  }

  await prisma.chatRoom.update({ where: { id: roomId }, data });
  return json({ ok: true, scope: 'self', deletedAt: now });
}
