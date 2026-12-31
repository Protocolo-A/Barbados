import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json,error,sameOrigin } from '@/lib/http';
import { z } from 'zod';
const schema=z.object({endpoint:z.url(),keys:z.object({p256dh:z.string().min(10),auth:z.string().min(5)})});
export async function POST(request){const user=await requireUser();if(!user)return error('No autorizado.',401);if(!sameOrigin(request))return error('Origen no permitido.',403);if(!process.env.VAPID_PRIVATE_KEY||!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY)return error('Notificaciones push no configuradas por el administrador.',503);const p=schema.safeParse(await request.json().catch(()=>null));if(!p.success)return error('Suscripción inválida.',422);const sub=p.data;await prisma.pushSubscription.upsert({where:{endpoint:sub.endpoint},update:{userId:user.id,p256dh:sub.keys.p256dh,auth:sub.keys.auth},create:{userId:user.id,endpoint:sub.endpoint,p256dh:sub.keys.p256dh,auth:sub.keys.auth}});return json({ok:true});}
