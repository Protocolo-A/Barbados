import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { error } from '@/lib/http';
import { decryptBuffer, decryptSecret } from '@/lib/crypto-config';

const allowedTypes = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const imageMimeByExt = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

export async function GET(_request, { params }) {
  const user = await requireUser();
  if (!user) return error('Inicia sesión para consultar este archivo.', 401);

  const { filename } = await params;
  const uploadsDir = path.resolve(process.cwd(), 'storage', 'uploads');

  // 1. Avatares de perfil (ADMIN, BARBER, CLIENT)
  if (/^[a-f0-9-]{36}\.(jpe?g|png|webp)$/i.test(filename)) {
    const fileUrl = `/api/uploads/${filename}`;
    const owner = await prisma.user.findFirst({
      where: { avatarUrl: fileUrl },
      select: { id: true },
    });
    if (!owner) return error('Archivo no encontrado.', 404);

    const ext = path.extname(filename).toLowerCase();
    const mime = imageMimeByExt[ext];
    const targetPath = path.resolve(uploadsDir, filename);
    if (!targetPath.startsWith(uploadsDir + path.sep)) {
      return error('Archivo no encontrado.', 404);
    }

    try {
      const bytes = await readFile(targetPath);
      return new Response(bytes, {
        status: 200,
        headers: {
          'Content-Type': mime,
          'Content-Length': String(bytes.length),
          'Cache-Control': 'private, no-store, max-age=0',
          'X-Content-Type-Options': 'nosniff',
          'Cross-Origin-Resource-Policy': 'same-origin',
        },
      });
    } catch {
      return error('Archivo no encontrado.', 404);
    }
  }

  // 2. Adjuntos cifrados de chat
  if (!/^[a-f0-9-]{36}\.enc$/i.test(filename)) return error('Archivo no encontrado.', 404);

  const fileUrl = `/api/uploads/${filename}`;
  const message = await prisma.message.findFirst({ where: { fileUrl, deletedAt: null }, include: { room: true } });
  if (!message || (message.room.clearedAt && message.createdAt <= message.room.clearedAt)) return error('Archivo no encontrado.', 404);
  const allowed = user.role === 'ADMIN' || message.room.clientId === user.id || message.room.barberId === user.id;
  if (!allowed) return error('No tienes permiso para consultar este archivo.', 403);
  if (!allowedTypes.has(message.fileType)) return error('Tipo de archivo no permitido.', 415);

  try {
    const encrypted = await readFile(path.join(uploadsDir, filename));
    const bytes = decryptBuffer(encrypted);
    const isImage = message.fileType.startsWith('image/');
    const safeName = (decryptSecret(message.fileName || 'archivo').replace(/[\r\n"\\]/g, '_').slice(0, 140) || 'archivo');
    const headers = new Headers({
      'Content-Type': message.fileType,
      'Content-Length': String(bytes.length),
      'Content-Disposition': `${isImage ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(safeName)}`,
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin',
    });
    return new Response(bytes, { status: 200, headers });
  } catch {
    return error('Archivo no encontrado o no se pudo descifrar.', 404);
  }
}