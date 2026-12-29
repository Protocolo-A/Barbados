import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json,error,sameOrigin } from '@/lib/http';
export async function PATCH(request,{params}){const user=await requireUser();if(!user)return error('No autorizado.',401);if(!sameOrigin(request))return error('Origen no permitido.',403);const {id}=await params;const row=await prisma.notification.updateMany({where:{id,userId:user.id},data:{readAt:new Date()}});return row.count?json({ok:true}):error('Notificación no encontrada.',404);}
export async function DELETE(request,{params}){const user=await requireUser();if(!user)return error('No autorizado.',401);if(!sameOrigin(request))return error('Origen no permitido.',403);const {id}=await params;const row=await prisma.notification.deleteMany({where:{id,userId:user.id}});return row.count?json({ok:true}):error('Notificación no encontrada.',404);}
