// Minimaler Offline-Cache: App-Shell + Daten werden beim ersten Besuch
// gecacht, damit die App danach auch ohne Internetverbindung startet.
//
// Diese Liste MUSS alle <script>- und <link>-Dateien aus index.html
// enthalten. Sie war es lange nicht: fuenfzehn spaeter hinzugekommene
// Dateien (die Datenoverlays, sync.js, sheet-view.js, feat-picker.js,
// data-choices.js) fehlten, weil beim Nachruesten eines Features niemand an
// diese Datei dachte. Offline lud die App dann die halbe Shell aus dem Cache
// und scheiterte am Rest - also gar nicht. Die Playwright-Suite e2e_audit2
// vergleicht die Liste jetzt bei jedem Lauf mit index.html.
// Die Version steht in js/version.js - der einzigen Stelle, die beim
// Veröffentlichen angefasst wird. Der Cache heißt danach, verfällt also von
// selbst, sobald eine neue Fassung hochgeladen wird.
importScripts("./js/version.js");
const CACHE_NAME = "dnd-creator-" + self.DND_VERSION.version;
const ASSETS = [
  "./", "./index.html", "./manifest.webmanifest",
  "./icon.svg", "./favicon.ico", "./icon-512.png",
  "./styles.css", "./js/data.js", "./js/data-srd-extra.js",
  "./js/i18n.js", "./js/i18n-srd-en.js", "./js/i18n-ui-en.js", "./js/i18n-spells-en.js", "./js/i18n-monsters-en.js", "./js/data-classes-extra.js", "./js/data-classes-homebrew.js", "./js/data-srd-missing.js", "./js/data-races-extra.js", "./js/data-races-homebrew.js", "./js/data-races-buecher.js", "./js/data-rules-text.js",
  "./js/data-feats.js", "./js/data-feats-buecher.js", "./js/data-spells-extra.js", "./js/data-spells-extra2.js", "./js/data-spells-buecher.js", "./js/data-klassen-buecher.js",
  "./js/data-backgrounds-extra.js", "./js/data-backgrounds-persona.js", "./js/data-spell-mechanics.js", "./js/data-spell-materials.js", "./js/data-spell-dauer-de.js", "./js/data-spell-reichweiten-de.js", "./js/data-features-extra.js",
  "./js/data-spell-names-de.js", "./js/data-monster-names-de.js", "./js/data-monster-bewegung-de.js", "./js/data-monster-statblock-de.js", "./js/data-monster-reaktionen-de.js", "./js/data-item-names-de.js",
  "./js/data-monster-actions-de.js", "./js/data-monster-korrekturen-de.js", "./js/data-items-extra.js", "./js/data-magic-stats.js",
  "./js/data-units.js", "./js/storage.js", "./js/auth.js",
  "./js/sync.js", "./js/lib.js", "./js/rules.js", "./js/startkit.js", "./js/choicepick.js",
  "./js/data-enrich.js", "./js/sheet-pdf.js", "./js/sheet-view.js", "./js/sheet-ink.js",
  "./js/dice3d.js", "./js/dice-physik.js", "./js/data-class-spelllists.js", "./js/data-subclass-casting.js", "./js/data-subclass-spells.js", "./js/data-choices.js", "./js/detail-render.js",
  "./js/feat-picker.js", "./js/wizard.js", "./js/views-compendium.js",
  "./js/views-character.js", "./js/views-auth.js", "./js/views-settings.js",
  "./js/version.js", "./js/app.js", "./vendor/pdf-lib.min.js",
  "./js/sheet-template.js", "./js/sheet-template-en.js", "./js/sheet-fields-en.js"
];

// Einzeln statt per addAll(): addAll() bricht KOMPLETT ab, sobald eine
// einzige Datei nicht geladen werden kann - dann gibt es gar keinen
// Offline-Cache, statt eines fast vollstaendigen. Ein fehlendes Symbol soll
// nicht die ganze Offline-Faehigkeit kosten.
async function precache(cache) {
  await Promise.all(ASSETS.map((url) => cache.add(url).catch(() => {})));
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then(precache));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// Die Einstiegsseite kommt zuerst aus dem Netz, alles andere zuerst aus dem
// Cache.
//
// Warum der Unterschied: index.html nennt die Skripte, die geladen werden.
// Kam sie aus dem Cache, bekam man nach einer Aktualisierung so lange die
// alte Seite, bis jemand von Hand CACHE_NAME hochzaehlt - und wurde dabei
// vergessen, hing der Browser dauerhaft auf einem alten Stand. Umgekehrt
// sind die Skripte selbst unkritisch: sie werden von der jeweils geladenen
// index.html benannt, und offline ist der Cache die einzige Quelle.
function istEinstieg(request) {
  if (request.mode === "navigate") return true;
  const pfad = new URL(request.url).pathname;
  return pfad.endsWith("/") || pfad.endsWith("/index.html");
}

// Eigener Code (HTML, CSS, alle js/-Dateien) kommt ZUERST AUS DEM NETZ, der
// Cache ist nur die Rückfallebene für offline.
//
// Vorher war es umgekehrt, und genau daran scheiterte das Aktualisieren: nach
// einem `git pull` auf dem Server lieferte der Service Worker weiter die alte
// Fassung aus seinem Bestand aus. Sichtbar wurde die neue erst, wenn jemand
// den Cache-Namen hochzählte.
//
// Ausgenommen bleiben die großen, praktisch unveränderlichen Brocken: die
// PDF-Bibliothek unter vendor/ und die Bogenvorlage. Sie jedes Mal neu zu
// prüfen kostet spürbar Zeit und bringt nichts.
const IMMER_AUS_DEM_CACHE = /\/vendor\/|\/js\/sheet-template(-en)?\.js$|\.(png|svg|ico|woff2?)$/i;

function istEigenerCode(request) {
  const pfad = new URL(request.url).pathname;
  if (IMMER_AUS_DEM_CACHE.test(pfad)) return false;
  return pfad.endsWith(".js") || pfad.endsWith(".css") || pfad.endsWith(".webmanifest");
}

// Netz zuerst, aber nicht endlos warten: bei zäher Verbindung nach ein paar
// Sekunden auf den Cache ausweichen, statt die Seite hängen zu lassen.
function netzZuerst(request, timeoutMs = 4000) {
  return new Promise((resolve) => {
    let erledigt = false;
    const ausCache = () => caches.match(request).then((c) => { if (c) { erledigt = true; resolve(c); } });
    const uhr = setTimeout(ausCache, timeoutMs);
    fetch(request)
      .then((res) => {
        clearTimeout(uhr);
        if (erledigt) return;
        erledigt = true;
        const kopie = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, kopie));
        resolve(res);
      })
      .catch(() => {
        clearTimeout(uhr);
        if (erledigt) return;
        caches.match(request).then((c) => { erledigt = true; resolve(c || Response.error()); });
      });
  });
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  // Anmeldestatus darf NIE aus dem Cache kommen: eine zwischengespeicherte
  // Antwort von api/me.php wuerde sonst einen abgemeldeten Zustand (oder
  // schlimmer: einen fremden Benutzernamen) dauerhaft weiterreichen.
  if (new URL(event.request.url).pathname.includes("/api/")) return;

  if (istEigenerCode(event.request)) {
    event.respondWith(netzZuerst(event.request));
    return;
  }

  if (istEinstieg(event.request)) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return res;
        })
        // Offline: der letzte bekannte Stand. Ohne den Rueckfall auf "./"
        // bliebe ein Aufruf ohne Dateinamen unbeantwortet.
        .catch(() => caches.match(event.request).then((c) => c || caches.match("./index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
      return res;
    }).catch(() => cached))
  );
});
