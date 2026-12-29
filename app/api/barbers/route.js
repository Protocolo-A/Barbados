import { prisma } from '@/lib/db';
import { json } from '@/lib/http';
export async function GET(){const barbers=await prisma.user.findMany({where:{role:'BARBER',active:true},select:{id:true,name:true,avatarUrl:true},orderBy:{name:'asc'}});return json({barbers});}
