// Saves the whole app on the device. Change N here and VERSION in app.js together whenever any file changes.
const N = 11, VERSION = `chord-loops-${N}`;
const FILES = ['./', 'index.html', 'style.css', 'theory.js', 'songs.js', 'sound.js', 'app.js', 'script.woff2', 'text.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil((async () => {
  // The added number gets past stale copies on the way here. If app.js is still old, stop and keep the saved version.
  const got = await Promise.all(FILES.map(f => fetch(`${f}?v=${N}`, { cache: 'reload' })));
  if (got.some(r => !r.ok) || !(await got[FILES.indexOf('app.js')].clone().text()).includes(`const VERSION = ${N},`)) throw new Error('Update incomplete');
  const c = await caches.open(VERSION); await Promise.all(FILES.map((f, i) => c.put(f, got[i])));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('chord-loops-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : null) || fetch(e.request)));
});
