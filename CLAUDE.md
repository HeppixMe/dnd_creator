# Arbeitsregeln für dieses Projekt

## Sprache

Alle Oberflächentexte, Commit-Nachrichten, PR-Beschreibungen und Code-Kommentare
auf **Deutsch**.

## Versionsnummer

**Mit jedem Pull Request die Versionsnummer hochzählen.** Sie steht an genau
einer Stelle: `js/version.js` (`self.DND_VERSION = { version, datum }`).
Von dort ziehen sich die Anzeige unten links und der Cache-Name des Service
Workers (`sw.js`) automatisch — ohne die Erhöhung bekommen Nutzer die
Aktualisierung auf Strato nicht zu sehen, weil der alte Cache stehen bleibt.

Auch das Datum mitziehen.

## Datenhaltung

`js/data.js` ist auto-generiert („do not hand-edit") und eine einzige 805-KB-
Zeile. **Nie direkt bearbeiten.** Ergänzungen und Korrekturen kommen in eine
Overlay-Datei `js/data-*.js`, die in `index.html` nach `data.js` geladen wird
und die vorhandenen Objekte an Ort und Stelle erweitert.

Neue JS-Dateien gehören zusätzlich in die `ASSETS`-Liste in `sw.js`.

## Rechtlicher Rahmen

SRD 5.1 steht unter CC-BY-4.0 und ist wörtlich nutzbar. Für Inhalte aus PHB,
Xanathar und Tasha gilt: Name, Stufe, Merkmalsname und Mechanik übernehmen
(Spielmechanik ist nicht schutzfähig), **Prosa selbst schreiben**.

## Prüfung vor jedem PR

1. `node --check` auf allen geänderten JS-Dateien
2. Die Playwright-Sweep-Suiten laufen lassen, 0 Fehlschläge
3. Neue Funktionen bekommen eine eigene Suite
