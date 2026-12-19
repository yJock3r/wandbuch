// Offline-Cache. Version erhöhen, wenn sich Dateien ändern.
const CACHE = 'wandbuch-v33';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'sam-worker.js', 'wallmatch.js', 'manifest.webmanifest', 'config.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
// Große, unveränderliche Dateien (KI-Modell, Laufzeit): einmal laden, dann aus dem Cache
const BIG = /\/(models|vendor)\//;

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'wandbuch-big').map(k => caches.delete(k)))));
  self.clients.claim();
});

// Header für "cross-origin isolation": erlaubt der KI-Erkennung, mehrere Prozessorkerne zu nutzen
function isolate(r) {
  if (!r || r.status === 0 || r.type === 'opaque') return r;
  const h = new Headers(r.headers);
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('Cross-Origin-Embedder-Policy', 'require-corp');
  h.set('Cross-Origin-Resource-Policy', 'same-origin');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (BIG.test(url.pathname)) {
    e.respondWith(caches.open('wandbuch-big').then(async c => {
      const hit = await c.match(e.request);
      if (hit) return isolate(hit);
      const r = await fetch(e.request);
      if (r.ok) c.put(e.request, r.clone());
      return isolate(r);
    }));
    return;
  }
  // Netzwerk zuerst (damit Updates ankommen), offline aus dem Cache
  // no-cache: am Server nachfragen statt bis zu 10 Minuten alten Browser-Cache zu nehmen
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return isolate(r); })
    .catch(() => caches.match(e.request).then(r => isolate(r || null) || caches.match('index.html').then(isolate))));
});
