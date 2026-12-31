import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json,error } from '@/lib/http';
export async function GET(){const user=await requireUser();if(!user)return error('No autorizado.',401);const notifications=await prisma.notification.findMany({where:{userId:user.id},orderBy:{createdAt:'desc'},take:60});return json({notifications,unread:notifications.filter(n=>!n.readAt).length});}
