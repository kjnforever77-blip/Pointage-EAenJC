// Garde l'application disponible sans Internet
const CACHE = 'pointage-v2';
const FICHIERS = ['./', './index.html', './manifest.json', './icon-180.png', './icon-512.png', './face-api.js',
  './models/tiny_face_detector_model-weights_manifest.json', './models/tiny_face_detector_model.bin',
  './models/face_landmark_68_tiny_model-weights_manifest.json', './models/face_landmark_68_tiny_model.bin',
  './models/face_recognition_model-weights_manifest.json', './models/face_recognition_model.bin'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== 'GET') return;   // le serveur Apps Script n'est jamais mis en cache
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(enCache => {
      const reseau = fetch(e.request).then(res => {
        if (res.ok) { const copie = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copie)); }
        return res;
      }).catch(() => enCache);
      return enCache || reseau;
    })
  );
});
