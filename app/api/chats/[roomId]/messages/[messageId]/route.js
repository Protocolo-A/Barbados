import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { json,error,sameOrigin } from '@/lib/http';
import { getIO } from '@/lib/socket';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
export async function DELETE(request,{params}){const user=await requireUser();if(!user)return error('No autorizado.',401);if(!sameOrigin(request))return error('Origen no permitido.',403);const {roomId,messageId}=await params;const room=await prisma.chatRoom.findUnique({where:{id:roomId}});if(!room||!(user.role==='ADMIN'||room.clientId===user.id||room.barberId===user.id))return error('No autorizado.',403);const message=await prisma.message.findFirst({where:{id:messageId,roomId}});if(!message)return error('Mensaje no encontrado.',404);if(user.role!=='ADMIN'&&message.senderId!==user.id)return error('Solo puedes eliminar tus propios mensajes.',403);if(message.fileUrl){const filename=message.fileUrl.split('/').pop();if(/^[a-f0-9-]{36}\.enc$/i.test(filename))await unlink(path.join(process.cwd(),'storage','uploads',filename)).catch(()=>{});}await prisma.message.update({where:{id:messageId},data:{deletedAt:new Date(),body:null,fileUrl:null,fileName:null}});getIO()?.to(`room:${roomId}`).emit('chat:deleted',{messageId,roomId});return json({ok:true});}
