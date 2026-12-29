// Emite eventos al servidor Socket.IO local. Las API siguen funcionando aunque el socket no esté disponible.
export function emitToUser(io, userId, event, payload) { io?.to(`user:${userId}`).emit(event, payload); }
export function emitToRoom(io, roomId, event, payload) { io?.to(`room:${roomId}`).emit(event, payload); }
