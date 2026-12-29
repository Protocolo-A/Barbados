import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json,error } from '@/lib/http';
export async function GET(){const user=await requireUser(['ADMIN']);if(!user)return error('No autorizado.',403);const sales=await prisma.sale.findMany({include:{user:{select:{name:true,email:true}},order:{include:{items:{include:{product:{select:{name:true}}}}}},appointment:{include:{service:{select:{name:true}}}}},orderBy:{occurredAt:'desc'},take:300});return json({sales});}
