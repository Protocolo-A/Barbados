import webpush from 'web-push';
import { prisma } from '@/lib/db';
import { getIO } from '@/lib/socket';
let configured = false;
function configure() {
  if (configured) return;
  if (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT) {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  }
  configured = true;
}
export async function createNotification({ userId, title, body, url = '/panel' }) {
  const item = await prisma.notification.create({ data: { userId, title, body, url } });
  getIO()?.to(`user:${userId}`).emit('notification:new', item);
  try {
    configure();
    if (process.env.VAPID_PRIVATE_KEY) {
      const subs = await prisma.pushSubscription.findMany({ where: { userId } });
      await Promise.allSettled(subs.map(async s => {
        try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title, body, url })); }
        catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await prisma.pushSubscription.delete({ where: { id: s.id } }); }
      }));
    }
  } catch (e) { console.error('Push notification error:', e.message); }
  return item;
}
