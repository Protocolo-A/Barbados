import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { productSchema } from '@/lib/validation';
import { json, error, sameOrigin } from '@/lib/http';
import { audit } from '@/lib/audit';
import { releaseExpiredOrderReservations } from '@/lib/order-reservations';
function slugify(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''); }
export async function GET(request) {
  await releaseExpiredOrderReservations();
  const { searchParams } = new URL(request.url); const category = searchParams.get('category');
  const viewer = await requireUser();
  const admin = viewer?.role === 'ADMIN';
  const products = await prisma.product.findMany({ where: { active: true, ...(category && ['BARBER', 'FASHION'].includes(category) ? { category } : {}) }, orderBy: { createdAt: 'desc' }, select: admin ? { id: true, name: true, slug: true, description: true, category: true, sku: true, price: true, cost: true, stock: true, reservedStock: true, imageUrl: true } : { id: true, name: true, slug: true, description: true, category: true, price: true, stock: true, reservedStock: true, imageUrl: true } });
  const visibleProducts=products.map(p=>admin?{...p,availableStock:Math.max(0,p.stock-p.reservedStock)}:{...p,stock:Math.max(0,p.stock-p.reservedStock),availableStock:Math.max(0,p.stock-p.reservedStock),reservedStock:undefined});
  return json({ products:visibleProducts });
}
export async function POST(request) {
  const user = await requireUser(['ADMIN']); if (!user) return error('No autorizado.', 403);
  if (!sameOrigin(request)) return error('Origen no permitido.', 403);
  const parsed = productSchema.safeParse(await request.json().catch(() => null)); if (!parsed.success) return error('Datos de producto inválidos.', 422);
  const data = parsed.data; const slugBase = slugify(data.name); let slug = slugBase; let n = 1;
  while (await prisma.product.findUnique({ where: { slug } })) slug = `${slugBase}-${++n}`;
  const product = await prisma.product.create({ data: { ...data, sku: data.sku || null, imageUrl: data.imageUrl || null, slug } });
  await audit(request, user.id, 'CREATE', 'Product', product.id); return json({ product }, 201);
}
