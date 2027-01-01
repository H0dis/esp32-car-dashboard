// Keeps the whole app on the phone, so it opens with no internet. tools/publish_app.py fills in the version and the file list. A new version is fetched in
// the background and shows at the next opening.
const VERSION = "464e6835cef3", FILES = ["./", "app.css", "ui.js", "cars.js", "templates.js", "setup.js", "data.js", "app.js", "link.js", "board.js", "demo.js", "e92.webp", "codriver.svg", "manifest.webmanifest", "icons.js", "default_layout.js", "engines.js", "fonts/barlow-500.woff2", "fonts/condensed-500.woff2", "fonts/condensed-600.woff2", "fonts/condensed-700.woff2", "fonts/plex-sans.woff2", "icons/180.png", "icons/192.png", "icons/512.png", "icons/mask-512.png"];
self.addEventListener("install", e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.match(e.request.mode === "navigate" ? "./" : e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
