/* Modo sin conexión: guarda la página en el teléfono y la actualiza cuando hay internet. */
const CACHE = "fsy-v7";
const FILES = ["./", "index.html", "Mi%20semana%20FSY.html", "manifest.webmanifest", "general.html", "manifest-general.webmanifest", "ConsejeroAuxiliar.html", "manifest-ca.webmanifest", "icon.svg", "favicon.svg", "favicon-32.png", "apple-touch-icon.png", "img/mapa.jpg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* Solo archivos propios: la hoja de Google siempre va por la red. Primero la red, si falla, la copia guardada. */
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});

/* Al tocar una alerta, abre (o enfoca) la app. */
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:"window", includeUncontrolled:true}).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow("./")));
});
