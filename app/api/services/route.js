import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';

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
  .optional()
  .nullable();

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().max(1000).optional().nullable(),
  price: z.coerce.number().positive(),
  durationMin: z.coerce.number().int().min(5).max(480),
  active: z.boolean().optional(),
  imageUrl: imageUrlSchema,
});

const updateSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().max(1000).optional().nullable(),
  price: z.coerce.number().positive().optional(),
  durationMin: z.coerce.number().int().min(5).max(480).optional(),
  active: z.boolean().optional(),
  imageUrl: imageUrlSchema,
});

export async function GET() {
  try {
    const services = await prisma.service.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
    });
    return json({ services }, 200, { 'Cache-Control': 'no-store' });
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
    const cleanImg = typeof parsed.data.imageUrl === 'string' ? parsed.data.imageUrl.trim() : '';
    const service = await prisma.service.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description ?? '',
        price: parsed.data.price,
        durationMin: parsed.data.durationMin,
        active: parsed.data.active ?? true,
        imageUrl: cleanImg || null,
      },
    });
    return json({ service }, 201);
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
  if (parsed.data.imageUrl !== undefined) {
    const cleanImg = typeof parsed.data.imageUrl === 'string' ? parsed.data.imageUrl.trim() : '';
    data.imageUrl = cleanImg || null;
  }

  try {
    const service = await prisma.service.update({
      where: { id: parsed.data.id },
      data,
    });
    return json({ service });
  } catch (err) {
    console.error('PUT /api/services error:', err);
    return error('No se pudo actualizar el servicio.', 500);
  }
}

export const PATCH = PUT;