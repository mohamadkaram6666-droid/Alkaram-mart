const V = 'karam-v3';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png'];
const CDN = ['https://cdn.tailwindcss.com/3.4.17', 'https://unpkg.com/lucide@0.469.0'];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(V);
  await Promise.allSettled([...CORE.map(u => c.add(u)), ...CDN.map(async u => c.put(u, await fetch(u, { mode: 'no-cors' })))]);
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('karam-') && k !== V) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.pathname.includes('admin')) return;
  // الصور يحمّلها المتصفح مباشرة من غير وسيط
  if (url.pathname.startsWith('/storage/')) return;
  const data = url.pathname.startsWith('/rest/v1/');
  const asset = url.origin === location.origin || /tailwindcss|unpkg|jsdelivr|fonts\.(googleapis|gstatic)/.test(url.host) || url.pathname.startsWith('/storage/v1/object/public/');
  if (!data && !asset) return;
  e.respondWith((async () => {
    const client = e.clientId && await self.clients.get(e.clientId);
    if (client && client.url.includes('admin')) return fetch(req);
    const c = await caches.open(V), page = req.mode === 'navigate';
    const hit = await c.match(page ? 'index.html' : req);
    const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(page ? 'index.html' : req, r.clone()); return r; });
    // البيانات: النت الأول، والملفات: النسخة المحفوظة الأول
    if (data) return net.catch(() => hit || Response.error());
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })());
});
