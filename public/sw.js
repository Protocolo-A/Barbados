self.addEventListener('push', event => {
  let data = {};
  try { data = event.data.json(); } catch { data = { title: 'Barbados', body: event.data?.text() || 'Tienes una notificación.' }; }
  event.waitUntil(self.registration.showNotification(data.title || 'Barbados', { body: data.body || '', icon: '/icon-192.png', badge: '/icon-192.png', data: { url: data.url || '/panel' }, tag: 'barbados-notification' }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = event.notification.data?.url || '/panel';
  if (!url.startsWith('/') || url.startsWith('//')) return;
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(wins => {
    const existing = wins.find(w => w.url.includes(self.location.origin));
    if (existing) { existing.navigate(url); return existing.focus(); }
    return clients.openWindow(url);
  }));
});
