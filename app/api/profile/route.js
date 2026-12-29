import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';

const updateSchema = z.object({
  name: z.string().trim().min(2, 'Nombre muy corto.').max(80).optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  avatarUrl: z.string().trim().max(300).nullable().optional(),
});

function safeUploadPath(url) {
  const filename = url?.split('/').pop();
  if (!filename || !/^[a-f0-9-]{36}\.(jpg|jpeg|png|webp|enc)$/i.test(filename)) {
    return null;
  }
  return path.join(process.cwd(), 'storage', 'uploads', filename);
}

export async function GET() {
  const user = await requireUser();
  if (!user) return error('No autorizado.', 401);

  const profile = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      phone: true,
      avatarUrl: true,
      createdAt: true,
    },
  });

  if (!profile) return error('Usuario no encontrado.', 404);
  return json({ profile });
}

export async function PATCH(request) {
  const user = await requireUser();
  if (!user) return error('No autorizado.', 401);

  const origin = request.headers.get('origin');
  if (origin && !sameOrigin(request)) return error('Origen no permitido.', 403);

  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return error(parsed.error.issues[0]?.message || 'Datos inválidos.', 422);
  }

  const current = await prisma.user.findUnique({
    where: { id: user.id },
    select: { avatarUrl: true },
  });

  const data = {};
  if (parsed.data.name !== undefined) data.name = parsed.data.name;
  if (parsed.data.phone !== undefined) data.phone = parsed.data.phone || null;
  if (parsed.data.avatarUrl !== undefined) data.avatarUrl = parsed.data.avatarUrl || null;

  const updated = await prisma.user.update({
    where: { id: user.id },
    data,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      phone: true,
      avatarUrl: true,
    },
  });

  if (
    parsed.data.avatarUrl !== undefined &&
    current?.avatarUrl &&
    current.avatarUrl !== updated.avatarUrl
  ) {
    const oldPath = safeUploadPath(current.avatarUrl);
    if (oldPath) await unlink(oldPath).catch(() => {});
  }

  return json({ ok: true, profile: updated });
}

export async function DELETE(request) {
  const user = await requireUser();
  if (!user) return error('No autorizado.', 401);

  const origin = request.headers.get('origin');
  if (origin && !sameOrigin(request)) return error('Origen no permitido.', 403);

  const current = await prisma.user.findUnique({
    where: { id: user.id },
    select: { avatarUrl: true },
  });

  if (current?.avatarUrl) {
    const oldPath = safeUploadPath(current.avatarUrl);
    if (oldPath) await unlink(oldPath).catch(() => {});
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { avatarUrl: null, active: false },
  });

  return json({ ok: true, deleted: true });
}