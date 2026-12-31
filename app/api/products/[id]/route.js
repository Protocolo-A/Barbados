import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { productSchema } from '@/lib/validation';
import { json, error, sameOrigin } from '@/lib/http';
import { audit } from '@/lib/audit';

export async function PATCH(request, { params }) {
  const user = await requireUser(['ADMIN']);
  if (!user) return error('No autorizado.', 403);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);
  const { id } = await params;
  const parsed = productSchema.partial().safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error('Datos inválidos.', 422);
  const data = {
    ...parsed.data,
    ...(parsed.data.sku !== undefined ? { sku: parsed.data.sku || null } : {}),
    ...(parsed.data.imageUrl !== undefined ? { imageUrl: parsed.data.imageUrl || null } : {}),
  };

  try {
    const product = await prisma.$transaction(async (tx) => {
      const current = await tx.product.findUnique({ where: { id }, select: { reservedStock: true } });
      if (!current) throw new Error('PRODUCT_NOT_FOUND');
      if (data.stock !== undefined && data.stock < current.reservedStock) throw new Error('STOCK_RESERVED');
      return tx.product.update({ where: { id }, data });
    }, { isolationLevel: 'Serializable' });
    await audit(request, user.id, 'UPDATE', 'Product', id);
    return json({ product });
  } catch (e) {
    if (e.message === 'PRODUCT_NOT_FOUND') return error('Producto no encontrado.', 404);
    if (e.message === 'STOCK_RESERVED' || e.code === 'P2034') return error('Hay unidades reservadas o una compra en curso. No puedes reducir el stock por debajo de las reservas.', 409);
    if (e.code === 'P2002') return error('El SKU ya está asignado a otro producto.', 409);
    return error('No se pudo actualizar el producto.', 400);
  }
}

export async function DELETE(request, { params }) {
  const user = await requireUser(['ADMIN']);
  if (!user) return error('No autorizado.', 403);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);
  const { id } = await params;
  const product = await prisma.product.update({ where: { id }, data: { active: false } }).catch(() => null);
  if (!product) return error('Producto no encontrado.', 404);
  await audit(request, user.id, 'ARCHIVE', 'Product', id);
  return json({ ok: true });
}
