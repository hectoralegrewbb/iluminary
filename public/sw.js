// Iluminary: funciona sin internet. La página se pide primero a la red (para recibir versiones nuevas)
// y los archivos con nombre versionado se sirven desde la caché.
const CACHE = "iluminary-v1";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./favicon.svg", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  // la versión de prueba vive en su carpeta y no se guarda: pisaría a la publicada
  if (new URL(req.url).pathname.includes("/prueba/")) return;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    // el editor es otra página: cada una guarda su copia
    const page = new URL(req.url).pathname.endsWith("/editor.html") ? "./editor.html" : "./index.html";
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          if (res.ok) caches.open(CACHE).then((c) => c.put(page, copy));
          return res;
        })
        .catch(() => caches.match(page)),
    );
    return;
  }
  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
