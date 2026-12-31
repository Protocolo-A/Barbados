import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const singleMediaUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) => v === '' || v.startsWith('/') || /^https?:\/\//i.test(v),
    'URL de imagen inválida.'
  );

const imageUrlSchema = singleMediaUrlSchema.optional().nullable();

const galleryUrlsSchema = z
  .union([
    z.array(singleMediaUrlSchema).max(12),
    z.string().max(4000),
  ])
  .optional()
  .nullable();

function parseGalleryInput(input) {
  if (!input) return [];
  if (Array.isArray(input)) {
    return input.map((v) => String(v || '').trim()).filter(Boolean);
  }
  if (typeof input === 'string') {
    return input
      .split(/[\n,]+/)
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeMedia({ imageUrl, galleryUrls, fallbackGallery = [] }) {
  const cleanImg = typeof imageUrl === 'string' ? imageUrl.trim() : '';
  const rawGallery =
    galleryUrls !== undefined ? parseGalleryInput(galleryUrls) : [...fallbackGallery];

  const validGallery = rawGallery.filter(
    (v) => v.startsWith('/') || /^https?:\/\//i.test(v)
  );

  const merged = [];
  if (cleanImg) merged.push(cleanImg);
  for (const url of validGallery) {
    if (!merged.includes(url)) merged.push(url);
  }

  const finalGallery = merged.slice(0, 12);
  const finalImageUrl = cleanImg || finalGallery[0] || null;

  return {
    imageUrl: finalImageUrl,
    galleryUrls: finalGallery,
  };
}

function serializeService(service) {
  const gallery =
    Array.isArray(service.galleryUrls) && service.galleryUrls.length > 0
      ? service.galleryUrls
      : service.imageUrl
        ? [service.imageUrl]
        : [];
  return {
    ...service,
    galleryUrls: gallery,
  };
}

const schema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().max(1000).optional().nullable(),
  price: z.coerce.number().positive().optional(),
  durationMin: z.coerce.number().int().min(5).max(480).optional(),
  active: z.boolean().optional(),
  imageUrl: imageUrlSchema,
  galleryUrls: galleryUrlsSchema,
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
  if (parsed.data.description !== undefined) data.description = parsed.data.description ?? '';
  if (parsed.data.price !== undefined) data.price = parsed.data.price;
  if (parsed.data.durationMin !== undefined) data.durationMin = parsed.data.durationMin;
  if (parsed.data.active !== undefined) data.active = parsed.data.active;

  if (parsed.data.imageUrl !== undefined || parsed.data.galleryUrls !== undefined) {
    const currentGallery = Array.isArray(existing.galleryUrls) ? existing.galleryUrls : [];
    const normalized = normalizeMedia({
      imageUrl:
        parsed.data.imageUrl !== undefined ? parsed.data.imageUrl : existing.imageUrl,
      galleryUrls:
        parsed.data.galleryUrls !== undefined ? parsed.data.galleryUrls : currentGallery,
    });
    data.imageUrl = normalized.imageUrl;
    data.galleryUrls = normalized.galleryUrls;
  }

  const service = await prisma.service.update({ where: { id }, data }).catch(() => null);
  return service ? json({ service: serializeService(service) }) : error('Servicio no encontrado.', 404);
}

export async function DELETE(request, { params }) {
  const user = await requireUser(['ADMIN']);
  if (!user) return error('No autorizado.', 403);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);

  const { id } = await params;
  const service = await prisma.service.update({ where: { id }, data: { active: false } }).catch(() => null);
  return service ? json({ ok: true }) : error('Servicio no encontrado.', 404);
}