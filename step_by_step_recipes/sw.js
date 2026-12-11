/* Step by Step offline helper. Keeps the app's own files, so a saved recipe can be cooked with no internet.
   Newest copy first; the saved copy is used only with no connection. */
const CACHE = "step-by-step-2";   // raise the number whenever the icons or file list change
const SHELL = ["./", "app.js", "parse.js", "sample.js", "speech.js", "storage.js", "timers.js", "styles.css", "img/app-192.png", "/solar-star.css", "/voice.js"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "no-cache" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("step-by-step-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin || /\/api\//.test(e.request.url)) return;
  // no-cache: always ask the site if a file changed, so an update never mixes old and new files
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then((r) => {
    if (r.ok && !r.redirected) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || Response.error())));
});
