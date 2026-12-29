import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { loginSchema } from '@/lib/validation';
import { json, error, getClientIp, sameOrigin } from '@/lib/http';
import { setSession } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';
import { audit } from '@/lib/audit';
export const runtime = 'nodejs';
export async function POST(request) {
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);
  const ip = getClientIp(request) || 'unknown';
  if (!rateLimit(`login:${ip}`, { limit: 8 }).ok) return error('Demasiados intentos. Espera un momento.', 429);
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error('Correo o contraseña incorrectos.', 422);
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !user.active || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) return error('Correo o contraseña incorrectos.', 401);
  await setSession(user); await audit(request, user.id, 'LOGIN', 'User', user.id);
  return json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}
