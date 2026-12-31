// Laat de app ook openen zonder (goede) verbinding.
// Eigen bestanden: eerst het netwerk (zodat updates meteen binnenkomen), anders de opgeslagen kopie.
// Supabase-verkeer en YouTube gaan er altijd langs.
const CACHE = 'training-v7';
const SHELL = ['./', 'index.html', 'config.js', 'voeding.js', 'meditatie.js', 'dag.js', 'thema.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {
    e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); }
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
  } else if (u.hostname === 'cdn.jsdelivr.net') {
    // vaste versies: een keer ophalen en bewaren (ook de barcodelezer)
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => {
      if (n.ok) { const c = n.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); }
      return n;
    })));
  }
});

// melding van de server aan het einde van de rust
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.title || 'Rust voorbij', {
    body: d.body || 'Tijd voor je volgende set.', tag: 'rust', renotify: true, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => x.url.startsWith(self.registration.scope));
    return c ? c.focus() : self.clients.openWindow('./');
  }));
});
