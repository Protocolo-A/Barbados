import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/db';

const COOKIE = 'barbados_session';
function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error('SESSION_SECRET debe tener al menos 32 caracteres.');
  return new TextEncoder().encode(value);
}
export async function setSession(user) {
  const token = await new SignJWT({ role: user.role, name: user.name })
    .setProtectedHeader({ alg: 'HS256' }).setSubject(user.id).setIssuedAt().setExpirationTime('7d').sign(secret());
  const jar = await cookies();
  jar.set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 });
}
export async function clearSession() { const jar = await cookies(); jar.set(COOKIE, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 }); }
export async function getUser() {
  const jar = await cookies(); const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub) return null;
    return await prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, name: true, email: true, phone: true, role: true, isOwner: true, active: true, avatarUrl: true } });
  } catch { return null; }
}
export async function requireUser(roles = []) {
  const user = await getUser();
  if (!user || !user.active || (roles.length && !roles.includes(user.role))) return null;
  return user;
}

export async function requireOwner() { const user = await getUser(); return user && user.active && user.role === 'ADMIN' && user.isOwner ? user : null; }
