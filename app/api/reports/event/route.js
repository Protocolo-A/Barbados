import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { z } from 'zod';
const schema=z.object({type:z.enum(['sale','expense']),id:z.string().uuid(),eventName:z.string().trim().min(2).max(100).nullable()});
export async function PATCH(request){const user=await requireUser(['ADMIN']);if(!user)return error('No autorizado.',403);if(!sameOrigin(request))return error('Origen no permitido.',403);const p=schema.safeParse(await request.json().catch(()=>null));if(!p.success)return error('Datos inválidos.',422);const d=p.data;try{const row=d.type==='sale'?await prisma.sale.update({where:{id:d.id},data:{eventName:d.eventName}}):await prisma.expense.update({where:{id:d.id},data:{eventName:d.eventName}});return json({updated:true,id:row.id});}catch{return error('Registro no encontrado.',404);}}
