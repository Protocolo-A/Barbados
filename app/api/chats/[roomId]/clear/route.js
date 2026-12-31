import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';

export async function DELETE(request, { params }) {
  const user = await requireUser();
  if (!user) return error('No autorizado.', 401);
  const origin = request.headers.get('origin');
  if (origin && !sameOrigin(request)) return error('Origen no permitido.', 403);

  const { roomId } = await params;
  const room = await prisma.chatRoom.findUnique({ where: { id: roomId } });
  if (!room) return error('Chat no encontrado.', 404);
  if (!(user.role === 'ADMIN' || room.clientId === user.id || room.barberId === user.id)) {
    return error('No autorizado.', 403);
  }

  const now = new Date();
  const data = {};

  if (user.id === room.clientId) {
    data.clientClearedAt = now;
  } else if (user.id === room.barberId) {
    data.barberClearedAt = now;
  } else if (user.role === 'ADMIN') {
    data.clientClearedAt = now;
    data.barberClearedAt = now;
    data.clearedAt = now;
  }

  await prisma.chatRoom.update({ where: { id: roomId }, data });
  return json({ ok: true, scope: 'self', clearedAt: now });
}
