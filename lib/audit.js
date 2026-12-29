import { prisma } from '@/lib/db';
import { getClientIp } from '@/lib/http';
export async function audit(request, actorId, action, entity, entityId, metadata) {
  try { await prisma.auditLog.create({ data: { actorId, action, entity, entityId, ipAddress: getClientIp(request), metadata } }); }
  catch (e) { console.error('Audit log error:', e.message); }
}
