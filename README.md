# D&D 5e Charaktercreator (HTML-Edition)

Das ist die **einfache, backend-freie Variante** des D&D-5e-Charaktercreators.
Keine Anmeldung, kein Server, keine Installation — die App ist eine einzige
statische HTML-Seite mit ein paar JavaScript-Dateien.

> Die vollausgestattete Variante mit Backend, Datenbank und Mehrgeräte-Konten
> lebt auf dem Branch `claude/dnd-character-creator-lcmqeq` bzw. `main` dieses
> Repos. Dieser `html`-Branch ist bewusst simpler und **weniger sicher**
> (siehe "Sicherheitshinweis" unten) — dafür startet er ohne jede Einrichtung.

## Starten

**Option A — direkt öffnen:** Doppelklick auf `index.html`, fertig. Läuft in
jedem modernen Browser (Chrome, Firefox, Edge, Safari).

**Option B — über einen lokalen Webserver** (empfohlen für den Service-Worker/
Offline-Modus, der unter `file://` nicht funktioniert):

```bash
python3 -m http.server 8080
# dann im Browser: http://localhost:8080/
```

Das war's. Kein `npm install`, kein Build-Schritt, kein Backend zum Starten.

## Funktionsumfang

Alles, was die Vollversion kann, minus alles, was einen Server voraussetzt:

- **Charaktererstellung** (Schnellerstellung + voller Editor), Charaktere
  werden intern immer als Stufe-20-Build gespeichert; die Detailseite zeigt
  wahlweise jede Stufe 1–20 an.
- **Kompendium**: Völker, Klassen, Hintergründe, Zaubersprüche, Gegenstände,
  Monster — SRD-Inhalte plus klar markierte Homebrew-Ergänzungen, Suche,
  Homebrew-Filter, Favoriten, Vergleichsansicht.
- **Play-Tools**: Trefferpunkte/Temp-TP, Währung, Zustände, Würfelwurf.
- **Inventar** pro Charakter, **Notizbuch** mit einfachem Markdown.
- **Gruppenübersicht** über alle gespeicherten Charaktere.
- **DM-Bereich**: Kampagnen mit handgezeichnetem Flow-Graph-Editor
  (Knoten verschieben, verbinden, Notizen), Encounter-Builder mit
  automatischer Schwierigkeitsberechnung, Zufallsgeneratoren (NPC-Namen,
  Tavernennamen, Abenteuerhaken).
- **Themes** (4 Farbschemata), **PWA/Offline** (installierbar, funktioniert
  ohne Internetverbindung nach dem ersten Laden über einen Webserver).

### Bewusst nicht enthalten (weil sie einen Server bräuchten)

- **Konten/Login** — es gibt keine Nutzer, nur "diesen Browser".
- **Freigabe-Links** (öffentliche Lese-URLs für Charaktere) — ohne Server
  keine öffentlich erreichbare URL. Stattdessen: JSON-Export.
- **Echter PDF-Export** — statt eines serverseitigen PDF-Generators gibt es
  einen "Drucken"-Knopf (Browser-Druckdialog, "Als PDF speichern").

## Wo landen meine Daten?

Ausschließlich im `localStorage` dieses Browsers auf diesem Gerät. Das heißt:

- Kein Internet nötig, keine Wartezeiten, keine Serverkosten.
- Daten werden **nicht** zwischen Geräten oder Personen synchronisiert.
- Browser-Daten löschen (oder privates Fenster) = Charaktere weg.
- **Backup**: Einstellungen → "Alles exportieren" lädt eine JSON-Datei mit
  allen Charakteren/Kampagnen/Favoriten herunter; "Importieren" spielt sie
  auf einem anderen Gerät/Browser wieder ein.

## Sicherheitshinweis

Diese Variante hat **keine** der Schutzmaßnahmen der Backend-Version
(Passwort-Hashing, Sessions, Rate-Limiting, serverseitige Validierung) — es
gibt schlicht nichts, das geschützt werden müsste, da alle Daten nur lokal
im Browser liegen und nie über ein Netzwerk gesendet werden. Wer die Datei
auf einem gemeinsam genutzten Rechner öffnet, sollte bedenken, dass jede
Person mit Zugriff auf den Browser auch die gespeicherten Charaktere sehen
kann (kein Passwortschutz).

## Aufbau

```
index.html          Einstiegspunkt, bindet alle Scripts in Ladereihenfolge ein
styles.css           Gesamtes Stylesheet (Themes über CSS Custom Properties)
manifest.webmanifest PWA-Manifest
sw.js                 Service Worker (Offline-Cache der App-Shell)
icon.svg              App-Icon
js/data.js            Eingebettetes Kompendium (SRD + Homebrew, generiert)
js/storage.js         window.DND_STORE — localStorage-Persistenz
js/lib.js             window.DND_LIB — Spielregel-Logik (Stufen, Encounter-EP, ...)
js/views-*.js         Seiten-Module (Kompendium, Charaktere, DM-Bereich, Einstellungen)
js/app.js             Hash-Router + Navigation
```

Kein Build-Tool, kein Bundler, keine ES-Module — bewusst so gehalten, damit
die Seite auch direkt per `file://` funktioniert (dafür sind alle Daten
direkt als JS-Objekt in `js/data.js` eingebettet statt per `fetch()`
nachgeladen zu werden, da `fetch()` unter `file://` an CORS scheitert).

## Daten aktualisieren

`js/data.js` wird aus den SRD-/Homebrew-Quelldateien des `main`-Branches
generiert (`scripts/srdData.ts`, `scripts/srd*Generated.json`,
`scripts/homebrewSeed/*.json`). Ändert sich der Kompendiumsinhalt dort, muss
`js/data.js` auf diesem Branch neu erzeugt und committet werden.
