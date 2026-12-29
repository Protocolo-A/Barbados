import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { registerSchema } from '@/lib/validation';
import { json, error, getClientIp, sameOrigin } from '@/lib/http';
import { setSession } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';
import { audit } from '@/lib/audit';
export const runtime = 'nodejs';
export async function POST(request) {
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);
  const ip = getClientIp(request) || 'unknown';
  if (!rateLimit(`register:${ip}`, { limit: 5 }).ok) return error('Demasiados intentos. Prueba más tarde.', 429);
  const parsed = registerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error('Revisa el nombre, correo y contraseña. La clave requiere al menos 10 caracteres.', 422);
  const { name, email, password, phone } = parsed.data;
  if (await prisma.user.findUnique({ where: { email } })) return error('Ese correo ya está registrado.', 409);
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({ data: { name, email, phone: phone || null, passwordHash, role: 'CLIENT' }, select: { id: true, name: true, email: true, role: true } });
  await setSession(user); await audit(request, user.id, 'REGISTER', 'User', user.id);
  return json({ user }, 201);
}
