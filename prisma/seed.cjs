const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  const email = (process.env.SEED_ADMIN_EMAIL || 'admin@barbados.local').toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password || password.length < 12 || password === 'CAMBIAR_ESTA_CLAVE_ANTES_DE_USAR') {
    throw new Error('Configura SEED_ADMIN_PASSWORD con al menos 12 caracteres antes de ejecutar el seed.');
  }
  const existingOwner = await prisma.user.findUnique({ where: { email } });
  if (!existingOwner) {
    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.create({
      data: { name: process.env.SEED_ADMIN_NAME || 'Administrador Barbados', email, passwordHash, role: 'ADMIN', isOwner: true, active: true },
    });
    console.log(`Cuenta propietaria creada: ${email}`);
  } else if (existingOwner.role !== 'ADMIN' || !existingOwner.isOwner) {
    throw new Error(`El correo ${email} ya existe y no pertenece a la cuenta propietaria. Usa otro SEED_ADMIN_EMAIL.`);
  } else {
    // No restablecer la contraseña en cada reinicio del contenedor.
    console.log(`La cuenta propietaria ${email} ya existe; se conserva su contraseña actual.`);
  }

  const services = [
    ['Corte clásico', 'Corte personalizado con acabado limpio.', 12, 30],
    ['Fade / degradado', 'Degradado profesional y perfilado.', 15, 45],
    ['Barba y perfilado', 'Diseño, perfilado y cuidado de barba.', 8, 25],
    ['Corte + barba', 'Servicio completo de corte y barba.', 20, 60],
  ];
  for (const [name, description, price, durationMin] of services) {
    const existing = await prisma.service.findFirst({ where: { name } });
    if (existing) {
      await prisma.service.update({ where: { id: existing.id }, data: { description, price, durationMin, active: true } });
    } else {
      await prisma.service.create({ data: { name, description, price, durationMin } });
    }
  }
  const products = [
    { name: 'Pomada mate', slug: 'pomada-mate', description: 'Fijación media, acabado mate.', category: 'BARBER', sku: 'BAR-POM-001', price: 8.5, cost: 4, stock: 20 },
    { name: 'Aceite para barba', slug: 'aceite-para-barba', description: 'Aceite de cuidado para barba.', category: 'BARBER', sku: 'BAR-ACE-001', price: 7.5, cost: 3.5, stock: 18 },
    { name: 'Camisa clásica', slug: 'camisa-clasica', description: 'Camisa casual de uso diario.', category: 'FASHION', sku: 'MOD-CAM-001', price: 19.99, cost: 10, stock: 12 },
    { name: 'Reloj urbano', slug: 'reloj-urbano', description: 'Reloj de estilo casual.', category: 'FASHION', sku: 'MOD-REL-001', price: 34.99, cost: 18, stock: 8 },
    { name: 'Perfume elegante', slug: 'perfume-elegante', description: 'Fragancia para uso diario.', category: 'FASHION', sku: 'MOD-PER-001', price: 29.99, cost: 15, stock: 10 },
  ];
  for (const p of products) await prisma.product.upsert({ where: { slug: p.slug }, update: {}, create: p });
}
main().then(() => console.log('Seed de Barbados completado.')).catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
