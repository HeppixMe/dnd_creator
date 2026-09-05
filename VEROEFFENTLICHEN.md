# Veröffentlichen auf STRATO

Der Ablauf ist ein `git pull` im Web-Verzeichnis – mehr nicht. Kein Build,
keine Datenbank, kein Neustart.

```bash
cd /pfad/zum/webverzeichnis
git pull
```

## Warum die Seite früher nach dem Pull gleich aussah

Drei Dinge hielten die alte Fassung fest. Alle drei sind behoben, die
Erklärung steht hier, damit sie nachvollziehbar bleibt:

1. **Der Service Worker lieferte den eigenen Code aus seinem Zwischenspeicher.**
   Er fragte den Server gar nicht erst. Sichtbar wurde eine Änderung erst,
   wenn jemand in `sw.js` den Cache-Namen hochzählte – und daran musste man
   denken. Jetzt holt er HTML, CSS und alles unter `js/` **zuerst aus dem
   Netz**; der Zwischenspeicher ist nur noch die Rückfallebene für offline.
   Cache-zuerst bleibt für die großen, unveränderlichen Brocken (`vendor/`,
   `js/sheet-template.js`, Bilder).

2. **Die `.htaccess` ließ CSS und JavaScript sieben Tage im Browser liegen.**
   Der Browser fragte in der Zeit nicht nach. Jetzt gilt für `.css` und `.js`
   `no-cache, must-revalidate`: nachfragen ist Pflicht, und wenn sich nichts
   geändert hat, antwortet der Server mit einem knappen `304`. Bilder und
   Symbole werden weiterhin lange zwischengespeichert.

3. **Die Version stand an zwei Stellen.** Jetzt nur noch in `js/version.js`;
   `sw.js` lädt sie per `importScripts` und benennt seinen Cache danach.

## Beim Veröffentlichen

Vor dem Pull auf dem Server: in `js/version.js` die Version hochzählen.

```js
self.DND_VERSION = {
  version: "1.2.0",     // <- diese Zeile
  datum: "2026-09-05",
};
```

Das genügt. Der Service Worker verwirft daraufhin von selbst seinen alten
Bestand, weil sein Cache-Name die Version enthält.

## Prüfen, ob es angekommen ist

Unten links in der Ecke steht die laufende Version, z. B. `v1.2.0`. Steht dort
noch die alte Nummer:

* **Einmal neu laden.** Beim ersten Aufruf nach einem Pull kann noch der alte
  Service Worker antworten; er übergibt beim nächsten Laden.
* Hilft das nicht, in den Entwicklerwerkzeugen unter *Application →
  Service Workers* auf *Unregister* und neu laden. Das sollte nach dieser
  Umstellung nicht mehr nötig sein.

## Was NICHT im Repository liegt

`api/data/users.json` und `api/data/chars/` sind in `.gitignore` – ein Pull
fasst die Konten und Charaktere also nicht an. Der Ordner `api/data/` muss für
den Webserver beschreibbar sein (755 oder 775); `api/health.php` im Browser
aufrufen prüft das und nennt im Klartext, woran es sonst hakt.
