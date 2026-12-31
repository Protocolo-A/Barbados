import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const imageUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) => v === '' || v.startsWith('/') || /^https?:\/\//i.test(v),
    'URL de imagen inválida.'
  )
  .optional();

const schema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().max(1000).optional(),
  price: z.coerce.number().positive().optional(),
  durationMin: z.coerce.number().int().min(5).max(480).optional(),
  active: z.boolean().optional(),
  imageUrl: imageUrlSchema,
});

export async function PATCH(request, { params }) {
  const user = await requireUser(['ADMIN']);
  if (!user) return error('No autorizado.', 403);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);

  const { id } = await params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error('Datos inválidos.', 422);

  const existing = await prisma.service.findUnique({ where: { id } }).catch(() => null);
  if (!existing) return error('Servicio no encontrado.', 404);

  const data = {};
  if (parsed.data.name !== undefined) data.name = parsed.data.name;
  if (parsed.data.description !== undefined) data.description = parsed.data.description;
  if (parsed.data.price !== undefined) data.price = parsed.data.price;
  if (parsed.data.durationMin !== undefined) data.durationMin = parsed.data.durationMin;
  if (parsed.data.active !== undefined) data.active = parsed.data.active;
  if (typeof parsed.data.imageUrl === 'string' && parsed.data.imageUrl.trim() !== '') {
    data.imageUrl = parsed.data.imageUrl.trim();
  }

  const service = await prisma.service.update({ where: { id }, data }).catch(() => null);
  return service ? json({ service }) : error('Servicio no encontrado.', 404);
}

export async function DELETE(request, { params }) {
  const user = await requireUser(['ADMIN']);
  if (!user) return error('No autorizado.', 403);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);

  const { id } = await params;
  const service = await prisma.service.update({ where: { id }, data: { active: false } }).catch(() => null);
  return service ? json({ ok: true }) : error('Servicio no encontrado.', 404);
}