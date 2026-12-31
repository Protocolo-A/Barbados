import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { z } from 'zod';
import { createNotification } from '@/lib/notify';
import { releaseExpiredOrderReservations } from '@/lib/order-reservations';
import { isWompiEnabled } from '@/lib/wompi';
const schema = z.object({ items: z.array(z.object({ productId: z.string().uuid(), quantity: z.coerce.number().int().min(1).max(50) })).min(1).max(30) }).refine(v => new Set(v.items.map(x => x.productId)).size === v.items.length, 'No repitas el mismo producto en el carrito.');
export async function GET() {
 const user=await requireUser(); if(!user)return error('No autorizado.',401);
 await releaseExpiredOrderReservations();
 const where=user.role==='ADMIN'?{}:{userId:user.id};
 const records=await prisma.order.findMany({where,include:{items:{include:{product:{select:{name:true,category:true,imageUrl:true}}}},payment:true,user:{select:{name:true,email:true}}},orderBy:{createdAt:'desc'},take:100});
 const orders=records.map(order=>({...order,paymentStatus:order.payment?.status||order.paymentStatus}));
 return json({orders});
}
export async function POST(request) {
 const user=await requireUser(['CLIENT','ADMIN']); if(!user)return error('Inicia sesión para comprar.',401); if(!sameOrigin(request))return error('Origen no permitido.',403);
 if(!(await isWompiEnabled()))return error('La tienda no puede aceptar pedidos hasta que el propietario active la pasarela de pago.',503);
 const parsed=schema.safeParse(await request.json().catch(()=>null)); if(!parsed.success)return error('Carrito inválido.',422);
 await releaseExpiredOrderReservations();
 const ids=parsed.data.items.map(x=>x.productId);
 try {
  const order=await prisma.$transaction(async tx=>{
   const products=await tx.product.findMany({where:{id:{in:ids},active:true}});
   if(products.length!==new Set(ids).size)throw new Error('PRODUCT_UNAVAILABLE');
   const items=parsed.data.items.map(item=>{const p=products.find(x=>x.id===item.productId);return {productId:p.id,quantity:item.quantity,unitPrice:p.price,unitCost:p.cost};});
   for(const item of items){
    const changed=await tx.$executeRaw`UPDATE "Product" SET "reservedStock" = "reservedStock" + ${item.quantity}, "updatedAt" = NOW() WHERE "id" = ${item.productId} AND "active" = TRUE AND "stock" - "reservedStock" >= ${item.quantity}`;
    if(changed!==1)throw new Error(`NO_STOCK:${products.find(p=>p.id===item.productId)?.name||'producto'}`);
   }
   const total=items.reduce((sum,x)=>sum+Number(x.unitPrice)*x.quantity,0);
   return tx.order.create({data:{userId:user.id,total,reservationExpiresAt:new Date(Date.now()+60*60*1000),items:{create:items}},include:{items:{include:{product:true}}}});
  });
  const admins=await prisma.user.findMany({where:{role:'ADMIN',active:true},select:{id:true}});
  await Promise.allSettled(admins.filter(a=>a.id!==user.id).map(a=>createNotification({userId:a.id,title:'Nuevo pedido pendiente',body:`${user.name} creó el pedido ${order.id.slice(0,8)}.`})));
  return json({order},201);
 } catch(e) { const message=e.message?.startsWith('NO_STOCK:')?`No hay existencias suficientes de ${e.message.slice(9)}.`:e.message==='PRODUCT_UNAVAILABLE'?'Uno o más productos ya no están disponibles.':'No se pudo crear el pedido.';return error(message,409); }
}
