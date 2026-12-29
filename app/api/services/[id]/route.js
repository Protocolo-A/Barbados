import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { z } from 'zod';
const schema = z.object({ name: z.string().trim().min(2).max(120).optional(), description: z.string().max(1000).optional(), price: z.coerce.number().positive().optional(), durationMin: z.coerce.number().int().min(5).max(480).optional(), active: z.boolean().optional() });
export async function PATCH(request, { params }) {
 const user = await requireUser(['ADMIN']); if (!user) return error('No autorizado.',403); if (!sameOrigin(request)) return error('Origen no permitido.',403);
 const {id}=await params; const parsed=schema.safeParse(await request.json().catch(()=>null)); if(!parsed.success)return error('Datos inválidos.',422);
 const service=await prisma.service.update({where:{id},data:parsed.data}).catch(()=>null); return service?json({service}):error('Servicio no encontrado.',404);
}
export async function DELETE(request,{params}) { const user=await requireUser(['ADMIN']); if(!user)return error('No autorizado.',403); if(!sameOrigin(request))return error('Origen no permitido.',403); const {id}=await params; const service=await prisma.service.update({where:{id},data:{active:false}}).catch(()=>null); return service?json({ok:true}):error('Servicio no encontrado.',404); }
