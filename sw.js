// Minimaler Offline-Cache: App-Shell + Daten werden beim ersten Besuch
// gecacht, damit die App danach auch ohne Internetverbindung startet.
const CACHE_NAME = "dnd-creator-v8";
const ASSETS = [
  "./", "./index.html", "./styles.css",
  "./js/data.js", "./js/data-srd-extra.js", "./js/data-classes-extra.js", "./js/data-rules-text.js", "./js/storage.js", "./js/auth.js", "./js/lib.js",
  "./js/rules.js", "./js/data-enrich.js", "./js/sheet-pdf.js", "./js/dice3d.js", "./js/detail-render.js", "./js/wizard.js",
  "./js/views-compendium.js", "./js/views-character.js", "./js/views-auth.js", "./js/views-settings.js",
  "./js/app.js", "./manifest.webmanifest", "./icon.svg", "./favicon.ico", "./icon-512.png",
  // Bogen-Vorlage + PDF-Bibliothek werden erst bei Bedarf geladen, sollen aber
  // offline verfügbar sein, sobald sie einmal geholt wurden.
  "./vendor/pdf-lib.min.js", "./js/sheet-template.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  // Anmeldestatus darf NIE aus dem Cache kommen: eine zwischengespeicherte
  // Antwort von api/me.php wuerde sonst einen abgemeldeten Zustand (oder
  // schlimmer: einen fremden Benutzernamen) dauerhaft weiterreichen.
  if (new URL(event.request.url).pathname.includes("/api/")) return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
      return res;
    }).catch(() => cached))
  );
});
