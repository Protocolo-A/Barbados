import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { writeFile, mkdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const ALLOWED = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function POST(request) {
  const user = await requireUser();
  if (!user) return error('No autorizado.', 401);

  const origin = request.headers.get('origin');
  if (origin && !sameOrigin(request)) return error('Origen no permitido.', 403);

  const formData = await request.formData().catch(() => null);
  const file = formData?.get('file');
  if (!file || typeof file.arrayBuffer !== 'function') {
    return error('Selecciona una imagen válida.', 422);
  }

  const ext = ALLOWED[file.type];
  if (!ext) return error('Solo se permiten imágenes JPG, PNG o WEBP.', 422);

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!buffer.length || buffer.length > 5 * 1024 * 1024) {
    return error('La imagen debe pesar máximo 5 MB.', 422);
  }

  const uploadDir = path.join(process.cwd(), 'storage', 'uploads');
  await mkdir(uploadDir, { recursive: true });

  const id = crypto.randomUUID();
  const filename = `${id}.${ext}`;
  await writeFile(path.join(uploadDir, filename), buffer);

  const avatarUrl = `/api/uploads/${filename}`;

  const previous = await prisma.user.findUnique({
    where: { id: user.id },
    select: { avatarUrl: true },
  });

  const profile = await prisma.user.update({
    where: { id: user.id },
    data: { avatarUrl },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      phone: true,
      avatarUrl: true,
    },
  });

  if (previous?.avatarUrl && previous.avatarUrl !== avatarUrl) {
    const oldName = previous.avatarUrl.split('/').pop();
    if (oldName && /^[a-f0-9-]{36}\.(jpg|jpeg|png|webp|enc)$/i.test(oldName)) {
      await unlink(path.join(uploadDir, oldName)).catch(() => {});
    }
  }

  return json({ ok: true, url: avatarUrl, profile }, 201);
}