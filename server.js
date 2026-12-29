import { createServer } from 'node:http';
import { parse } from 'node:url';
import next from 'next';
import { Server } from 'socket.io';
import { jwtVerify } from 'jose';
import { prisma } from './lib/db.js';
import { releaseExpiredOrderReservations } from './lib/order-reservations.js';

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOST || '0.0.0.0';
const port = Number(process.env.PORT || 3000);
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

function readCookie(header, name) {
  return (header || '').split(';').map(x => x.trim()).find(x => x.startsWith(`${name}=`))?.slice(name.length + 1);
}

await app.prepare();
const httpServer = createServer((req, res) => handle(req, res, parse(req.url, true)));
const io = new Server(httpServer, {
  cors: { origin: dev ? true : (process.env.APP_URL || `http://localhost:${port}`), credentials: true },
  maxHttpBufferSize: 1e6,
  transports: ['websocket', 'polling'],
});

globalThis.__barbadosIo = io;

io.use(async (socket, nextSocket) => {
  try {
    const token = readCookie(socket.handshake.headers.cookie, 'barbados_session');
    if (!token || !process.env.SESSION_SECRET) return nextSocket(new Error('No autorizado'));
    const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.SESSION_SECRET));
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, role: true, active: true } });
    if (!user?.active) return nextSocket(new Error('No autorizado'));
    socket.data.user = user;
    nextSocket();
  } catch { nextSocket(new Error('No autorizado')); }
});

io.on('connection', socket => {
  const user = socket.data.user;
  socket.join(`user:${user.id}`);
  socket.on('room:join', async roomId => {
    if (typeof roomId !== 'string') return;
    const room = await prisma.chatRoom.findUnique({ where: { id: roomId }, select: { clientId: true, barberId: true } });
    if (!room) return;
    const allowed = user.role === 'ADMIN' || room.clientId === user.id || room.barberId === user.id;
    if (allowed) socket.join(`room:${roomId}`);
  });
  socket.on('typing', async ({ roomId, isTyping }) => {
    if (typeof roomId !== 'string') return;
    const room = await prisma.chatRoom.findUnique({ where: { id: roomId }, select: { clientId: true, barberId: true } });
    if (!room || !(user.role === 'ADMIN' || room.clientId === user.id || room.barberId === user.id)) return;
    socket.to(`room:${roomId}`).emit('typing', { roomId, userId: user.id, isTyping: Boolean(isTyping) });
  });
});

const reservationTimer = setInterval(() => releaseExpiredOrderReservations().catch(e => console.error('Reservation cleanup:', e.message)), 60_000);
reservationTimer.unref();
httpServer.listen(port, hostname, () => console.log(`Barbados listo en http://${hostname}:${port}`));
