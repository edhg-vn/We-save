const CACHE = 'sochitieu-999dbc1848';
const FILES = ['./index.html', './manifest.webmanifest', './wesave-2-180.png', './wesave-2-192.png', './wesave-2-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('sochitieu-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// The page leaves a calendar file in this cache; opening we-save.ics hands it to the Calendar app.
const ICS = 'wesave-ics';
const empty = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//We save//Nhac nho//VI\r\nEND:VCALENDAR\r\n';
function serveCalendar() {
  return caches.open(ICS).then(c => c.match('./we-save.ics', { ignoreSearch: true })).then(hit => hit ? hit.text() : empty).catch(() => empty)
    .then(text => new Response(text, { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="we-save.ics"', 'Cache-Control': 'no-store' } }));
}
// Answer from the cache at once, then refresh the copy for the next launch.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.endsWith('/we-save.ics')) return e.respondWith(serveCalendar());
  const page = e.request.mode === 'navigate';
  const key = page ? './index.html' : e.request;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(key, { ignoreSearch: true });
    const fresh = fetch(key, { cache: 'no-cache' }).then(res => { if (res.ok) cache.put(key, res.clone()); return res; });
    if (!hit) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return hit;
  }));
});
