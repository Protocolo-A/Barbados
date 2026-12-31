import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { audit } from '@/lib/audit';
import { z } from 'zod';

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().max(24).nullable().optional(),
  role: z.enum(['ADMIN', 'BARBER', 'CLIENT']).optional(),
  active: z.boolean().optional(),
  password: z.string().min(10).max(72).optional(),
});

export async function PATCH(request, { params }) {
  const actor = await requireUser(['ADMIN']);
  if (!actor) return error('No autorizado.', 403);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);

  const { id } = await params;
  const target = await prisma.user.findUnique({ where: { id }, select: { id: true, isOwner: true } });
  if (!target) return error('Usuario no encontrado.', 404);
  if (target.isOwner && actor.id !== target.id) {
    return error('La cuenta propietaria no puede ser modificada por otro administrador.', 403);
  }

  const p = schema.safeParse(await request.json().catch(() => null));
  if (!p.success) return error('Datos inválidos.', 422);
  if (id === actor.id && (p.data.active === false || (p.data.role && p.data.role !== 'ADMIN'))) {
    return error('No puedes desactivar ni quitarte tu propio rol de administrador.', 409);
  }

  const data = { ...p.data };
  if (data.password) {
    data.passwordHash = await bcrypt.hash(data.password, 12);
    delete data.password;
  }

  const user = await prisma.user
    .update({ where: { id }, data, select: { id: true, name: true, email: true, role: true, active: true } })
    .catch(() => null);
  if (!user) return error('Usuario no encontrado.', 404);

  await audit(request, actor.id, 'UPDATE', 'User', id);
  return json({ user });
}

export async function DELETE(request, { params }) {
  const actor = await requireUser(['ADMIN']);
  if (!actor) return error('No autorizado.', 403);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);

  const { id } = await params;
  if (id === actor.id) return error('No puedes eliminar tu propia cuenta.', 409);

  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true, isOwner: true },
  });
  if (!target) return error('Usuario no encontrado.', 404);
  if (target.isOwner) {
    return error('La cuenta propietaria no puede ser eliminada.', 403);
  }

  const url = new URL(request.url);
  const hard = url.searchParams.get('hard') === 'true';
  const expectedRole = url.searchParams.get('role');
  if (expectedRole && ['ADMIN', 'BARBER', 'CLIENT'].includes(expectedRole) && target.role !== expectedRole) {
    return error('El rol del usuario no coincide con la selección.', 409);
  }

  if (!hard) {
    const updated = await prisma.user.update({ where: { id }, data: { active: false } }).catch(() => null);
    if (!updated) return error('Usuario no encontrado.', 404);
    await audit(request, actor.id, 'DEACTIVATE', 'User', id);
    return json({ ok: true, mode: 'soft' });
  }

  try {
    await prisma.user.delete({ where: { id } });
    await audit(request, actor.id, 'DELETE', 'User', id);
    return json({ ok: true, mode: 'hard' });
  } catch (err) {
    if (err?.code === 'P2003') {
      return error(
        'No se puede borrar definitivamente porque tiene citas, pedidos o historial asociado. Desactívalo en su lugar.',
        409
      );
    }
    return error('No se pudo eliminar el usuario.', 500);
  }
}
