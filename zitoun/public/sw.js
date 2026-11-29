// Service worker de Zitoun (version web installable). Rôle: faire fonctionner l'application même sans réseau après une première visite.
// Réseau d'abord (le site est toujours à jour quand on est en ligne), copie locale en secours. Rien d'autre n'est collecté ni envoyé.
const CACHE = 'zitoun-v1';

// À l'installation: copie de la page et de ses fichiers (script, icônes) pour que l'application s'ouvre ensuite même sans réseau.
async function precache() {
  const cache = await caches.open(CACHE);
  const res = await fetch('./', { cache: 'reload' });
  const html = await res.clone().text();
  await cache.put('./', res);
  const scope = self.registration.scope;
  const urls = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css|png|ico|webmanifest))"/g)]
    .map((m) => new URL(m[1], scope).href)
    .filter((u) => u.startsWith(self.location.origin));
  await Promise.all([...new Set(urls)].map((u) => cache.add(u).catch(() => {})));
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(precache().catch(() => {}));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  // Seulement les lectures du même site (le lien WhatsApp et tout le reste passent sans toucher au cache).
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('./') : Response.error()))),
  );
});
