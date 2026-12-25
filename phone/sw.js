// Keeps the app itself on the phone, so it opens right away and without internet. tools/phone.js fills in the version and the files.
const NAME = 'gc-app-' + 'VERSION';
const LIST = FILES;

self.addEventListener('install', e => {
  e.waitUntil(
    caches
      .open(NAME)
      .then(c => c.addAll(['./', ...LIST].map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(l => Promise.all(l.filter(n => n.startsWith('gc-app-') && n !== NAME).map(n => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith('/app/')) return;
  e.respondWith(caches.open(NAME).then(async c => (await c.match(e.request, { ignoreSearch: true })) || fetch(e.request)));
});
