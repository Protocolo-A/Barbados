import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json,error,sameOrigin } from '@/lib/http';
import { z } from 'zod';
export async function PATCH(request,{params}){const user=await requireUser(['ADMIN']);if(!user)return error('No autorizado.',403);if(!sameOrigin(request))return error('Origen no permitido.',403);const p=z.object({trusted:z.boolean()}).safeParse(await request.json().catch(()=>null));if(!p.success)return error('Estado inválido.',422);const {id}=await params;const device=await prisma.device.update({where:{id},data:{trusted:p.data.trusted}}).catch(()=>null);return device?json({device}):error('Dispositivo no encontrado.',404);}
export async function DELETE(request,{params}){const user=await requireUser(['ADMIN']);if(!user)return error('No autorizado.',403);if(!sameOrigin(request))return error('Origen no permitido.',403);const {id}=await params;const device=await prisma.device.delete({where:{id}}).catch(()=>null);return device?json({ok:true}):error('Dispositivo no encontrado.',404);}
