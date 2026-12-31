import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { audit } from '@/lib/audit';
import { z } from 'zod';

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(10).max(72),
  phone: z.string().trim().max(24).nullable().optional(),
  role: z.enum(['ADMIN', 'BARBER', 'CLIENT']),
});

export async function GET() {
  const actor = await requireUser(['ADMIN']);
  if (!actor) return error('No autorizado.', 403);

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isOwner: true,
      active: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 500,
  });

  return json({ users });
}

export async function POST(request) {
  const actor = await requireUser(['ADMIN']);
  if (!actor) return error('No autorizado.', 403);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return error('Datos de usuario inválidos (revisa correo, contraseña de 10+ caracteres y rol).', 422);
  }

  const { password, phone, ...rest } = parsed.data;
  const normalizedPhone = phone ? phone.trim() : null;

  const existing = await prisma.user.findUnique({
    where: { email: rest.email },
    select: { id: true },
  });
  if (existing) return error('El correo ya existe.', 409);

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const user = await prisma.user.create({
      data: {
        ...rest,
        phone: normalizedPhone,
        passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isOwner: true,
        active: true,
        createdAt: true,
      },
    });

    await audit(request, actor.id, 'CREATE', 'User', user.id);
    return json({ user }, 201);
  } catch (err) {
    if (err?.code === 'P2002') return error('El correo ya existe.', 409);
    return error('No se pudo crear el usuario.', 500);
  }
}