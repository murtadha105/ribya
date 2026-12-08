importScripts('tips.js');
const CACHE = 'ribya-v53';
const CORE = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'tips.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && !k.startsWith('ribya-meta')).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin && u.hostname !== 'cdn.jsdelivr.net' && !(u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/'))) return;
  const isPage = e.request.mode === 'navigate';
  const fromNet = () => fetch(e.request).then(res => {
    if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  });
  e.respondWith(isPage
    ? fromNet().catch(() => caches.match(e.request).then(h => h || caches.match('index.html')))
    : caches.match(e.request).then(hit => hit || fromNet()).catch(() => caches.match('index.html')));
});

/* daily reminder: runs when Chrome allows a periodic background sync (not guaranteed) */
function dailyNote() {
  return caches.open('ribya-meta').then(c => c.match('meta.json')).then(r => r ? r.json() : null).catch(() => null).then(m => {
    const tips = self.RIBYA_TIPS || [];
    const d = new Date(), idx = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5);
    const tip = tips.length ? tips[idx % tips.length] : '';
    let title = 'ربية', body = tip;
    if (m && m.owedN > 0) { title = 'تذكير: ناس عليهم لك'; body = 'عليهم لك ' + (m.owedT / 1000).toFixed(3) + ' د.ب (' + m.owedN + ' عملية). ' + tip; }
    return self.registration.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'ribya-daily', lang: 'ar', dir: 'rtl' });
  });
}
self.addEventListener('periodicsync', e => { if (e.tag === 'ribya-daily') e.waitUntil(dailyNote()); });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow('./');
  }));
});
