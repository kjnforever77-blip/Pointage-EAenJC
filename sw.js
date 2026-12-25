// Garde l'application disponible sans Internet
// La page (index.html) est prise sur Internet en priorité (3 s max), sinon dans le cache.
const CACHE = 'pointage-v4';
const FICHIERS = ['./', './index.html', './manifest.json', './icon-180.png', './icon-512.png', './face-api.js',
  './models/tiny_face_detector_model-weights_manifest.json', './models/tiny_face_detector_model.bin',
  './models/face_landmark_68_tiny_model-weights_manifest.json', './models/face_landmark_68_tiny_model.bin',
  './models/face_recognition_model-weights_manifest.json', './models/face_recognition_model.bin'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

function reseauDabord(req) {
  return new Promise(resolve => {
    let fini = false;
    const secours = () => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html'));
    const t = setTimeout(() => { if (!fini) { fini = true; secours().then(resolve); } }, 3000);
    fetch(req, { cache: 'no-store' }).then(res => {
      if (res.ok) { const copie = res.clone(); caches.open(CACHE).then(c => c.put(req, copie)); }
      if (!fini) { fini = true; clearTimeout(t); resolve(res); }
    }).catch(() => { if (!fini) { fini = true; clearTimeout(t); secours().then(resolve); } });
  });
}

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== 'GET') return;   // le serveur Apps Script n'est jamais mis en cache
  if (e.request.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('.html')) {
    e.respondWith(reseauDabord(e.request));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(res => {
    if (res.ok) { const copie = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copie)); }
    return res;
  })));
});
