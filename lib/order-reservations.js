import { prisma } from './db.js';

/** Libera reservas pendientes vencidas; la transición del pedido evita una doble liberación. */
export async function releaseExpiredOrderReservations(now = new Date()) {
  const expired = await prisma.order.findMany({
    where: { status: 'PENDING', paymentStatus: 'PENDING', reservationExpiresAt: { lt: now } },
    select: { id: true, items: { select: { productId: true, quantity: true } } },
    take: 200,
  });
  let released = 0;
  for (const order of expired) {
    const didRelease = await prisma.$transaction(async (tx) => {
      const changed = await tx.order.updateMany({
        where: { id: order.id, status: 'PENDING', paymentStatus: 'PENDING', reservationExpiresAt: { lt: now } },
        data: { status: 'CANCELLED', paymentStatus: 'FAILED', reservationExpiresAt: null },
      });
      if (changed.count !== 1) return false;
      for (const item of order.items) {
        const releasedItem = await tx.product.updateMany({
          where: { id: item.productId, reservedStock: { gte: item.quantity } },
          data: { reservedStock: { decrement: item.quantity } },
        });
        if (releasedItem.count !== 1) throw new Error('RESERVATION_INTEGRITY');
      }
      await tx.payment.updateMany({ where: { orderId: order.id, status: 'PENDING' }, data: { status: 'FAILED' } });
      return true;
    });
    if (didRelease) released += 1;
  }
  return released;
}
