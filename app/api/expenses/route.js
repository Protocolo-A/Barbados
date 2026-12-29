import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json, error, sameOrigin } from '@/lib/http';
import { audit } from '@/lib/audit';
import { z } from 'zod';
const schema=z.object({description:z.string().trim().min(2).max(180),category:z.string().trim().min(2).max(80),amount:z.coerce.number().positive().max(10000000),eventName:z.string().max(100).optional(),incurredAt:z.string().datetime().optional()});
export async function GET(){const user=await requireUser(['ADMIN']);if(!user)return error('No autorizado.',403);const expenses=await prisma.expense.findMany({orderBy:{incurredAt:'desc'},take:200});return json({expenses});}
export async function POST(request){const user=await requireUser(['ADMIN']);if(!user)return error('No autorizado.',403);if(!sameOrigin(request))return error('Origen no permitido.',403);const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return error('Datos de egreso inválidos.',422);const d=parsed.data;const expense=await prisma.expense.create({data:{...d,incurredAt:d.incurredAt?new Date(d.incurredAt):new Date()}});await audit(request,user.id,'CREATE','Expense',expense.id);return json({expense},201);}
