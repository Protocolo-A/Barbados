import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { audit } from '@/lib/audit';
import { z } from 'zod';
const schema = z.object({ name: z.string().trim().min(2).max(120), description: z.string().max(1000).optional(), price: z.coerce.number().positive(), durationMin: z.coerce.number().int().min(5).max(480), active: z.boolean().optional() });
export async function GET() { return json({ services: await prisma.service.findMany({ where: { active: true }, orderBy: { name: 'asc' } }) }); }
export async function POST(request) {
  const user = await requireUser(['ADMIN']); if (!user) return error('No autorizado.', 403); if (!sameOrigin(request)) return error('Origen no permitido.', 403);
  const parsed = schema.safeParse(await request.json().catch(() => null)); if (!parsed.success) return error('Datos de servicio inválidos.', 422);
  const service = await prisma.service.create({ data: parsed.data }); await audit(request, user.id, 'CREATE', 'Service', service.id); return json({ service }, 201);
}
