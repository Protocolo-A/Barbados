import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { audit } from '@/lib/audit';
export async function DELETE(request,{params}){const user=await requireUser(['ADMIN']);if(!user)return error('No autorizado.',403);if(!sameOrigin(request))return error('Origen no permitido.',403);const {id}=await params;const row=await prisma.expense.delete({where:{id}}).catch(()=>null);if(!row)return error('Egreso no encontrado.',404);await audit(request,user.id,'DELETE','Expense',id);return json({ok:true});}
