import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';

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

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().max(1000).optional().nullable(),
  price: z.coerce.number().positive(),
  durationMin: z.coerce.number().int().min(5).max(480),
  active: z.boolean().optional(),
  imageUrl: imageUrlSchema,
  galleryUrls: galleryUrlsSchema,
});

const updateSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().max(1000).optional().nullable(),
  price: z.coerce.number().positive().optional(),
  durationMin: z.coerce.number().int().min(5).max(480).optional(),
  active: z.boolean().optional(),
  imageUrl: imageUrlSchema,
  galleryUrls: galleryUrlsSchema,
});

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

export async function GET() {
  try {
    const services = await prisma.service.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
    });
    return json(
      { services: services.map(serializeService) },
      200,
      { 'Cache-Control': 'no-store' }
    );
  } catch (err) {
    console.error('GET /api/services error:', err);
    return error('No se pudieron cargar los servicios.', 500);
  }
}

export async function POST(request) {
  const user = await requireUser(['ADMIN']);
  if (!user) return error('No autorizado.', 403);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error('Datos de servicio inválidos.', 422);

  try {
    const { imageUrl, galleryUrls } = normalizeMedia({
      imageUrl: parsed.data.imageUrl,
      galleryUrls: parsed.data.galleryUrls,
    });

    const service = await prisma.service.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description ?? '',
        price: parsed.data.price,
        durationMin: parsed.data.durationMin,
        active: parsed.data.active ?? true,
        imageUrl,
        galleryUrls,
      },
    });
    return json({ service: serializeService(service) }, 201);
  } catch (err) {
    console.error('POST /api/services error:', err);
    return error('No se pudo crear el servicio.', 500);
  }
}

export async function PUT(request) {
  const user = await requireUser(['ADMIN']);
  if (!user) return error('No autorizado.', 403);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);

  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error('Datos de servicio inválidos.', 422);

  const existing = await prisma.service.findUnique({ where: { id: parsed.data.id } });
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

  try {
    const service = await prisma.service.update({
      where: { id: parsed.data.id },
      data,
    });
    return json({ service: serializeService(service) });
  } catch (err) {
    console.error('PUT /api/services error:', err);
    return error('No se pudo actualizar el servicio.', 500);
  }
}

export const PATCH = PUT;