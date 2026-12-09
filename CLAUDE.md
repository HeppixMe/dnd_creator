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

Neue JS-Dateien gehören **in beides**: das `<script>`-Verzeichnis in
`index.html` (Reihenfolge zählt) und die `ASSETS`-Liste in `sw.js`. Fehlt der
zweite Eintrag, läuft die App online, aber nicht offline.

### Auto-generierte Dateien nie von Hand ändern

Diese Dateien erzeugt ein Werkzeug und überschreibt sie beim nächsten Lauf:

| Datei | Werkzeug |
|---|---|
| `js/i18n-ui-en.js` | `tools/i18n-ui-bauen.mjs` aus `tools/i18n-ui/c*.json` |
| `js/i18n-srd-en.js` | `tools/srd-en-bauen.mjs` |
| `js/i18n-spells-en.js` | `tools/i18n-spells-en.mjs` |
| `js/i18n-monsters-en.js` | `tools/i18n-monsters-en.mjs` |

Geändert wird in der Quelle (den JSON-Dateien unter `tools/`), dann der
Generator neu laufen lassen. Die Generatoren **brechen ab**, wenn ein Wert
keine Übersetzung findet, und schreiben die offene Liste heraus — es kann also
nichts still unübersetzt bleiben.

Sie brauchen `.srd-cache/` (gefüllt von `tools/srd-en-holen.mjs`). Der Ordner
ist nicht eingecheckt, die Ergebnisse schon.

## Maßeinheiten

Der Datenbestand ist **metrisch**, die Quelle (SRD 5.1) imperial. Umgerechnet
wird mit den Faktoren, die das Projekt durchgehend benutzt:

- **1 Fuß = 0,3 m** (5 ft = 1,5 m)
- **1 Pfund = 0,5 kg**

Daraus folgt eine Prüfregel: **jede Entfernung und jede Bewegungsrate ist ein
Vielfaches von 1,5 m.** Werte wie „2 m“ oder „4 m“ sind falsch gerundete
5 bzw. 15 Fuß — auf dem Spielraster ein Feld zu viel oder zu wenig.
`tests/suiten/e2e_bewegungsraten.mjs` prüft das über den ganzen Bestand.

## Zweisprachigkeit (Deutsch / Englisch)

Die App ist deutsch gewachsen; Englisch ist eine Schicht darüber. **Der
deutsche Text ist der Schlüssel.** Drei Wege, je nach Art des Textes:

1. **Oberflächentexte** — `js/i18n.js` übersetzt das fertige Dokument: jeder
   Textknoten wird im Wörterbuch (`js/i18n-ui-en.js`) nachgeschlagen. Ein
   neuer deutscher Text braucht also einen Eintrag in `tools/i18n-ui/c*.json`,
   sonst bleibt er stehen und landet in `DND_I18N.fehlende()`.
2. **Zusammengesetzte Texte** — stehen als ganze Zeichenkette nirgends und
   können nicht im Wörterbuch stehen. Für sie gibt es die `MUSTER`-Liste in
   `js/i18n.js` (Reihenfolge zählt, das erste passende Muster gewinnt) oder,
   in neuem Code vorzuziehen, `T("Text mit {0}", wert)` mit Platzhaltern.
3. **Inhalte** — Namen, Beschreibungen und Werte der Datenobjekte werden in
   `wendeDatenAn()` umgestellt; das Deutsche liegt unter `_de` bzw.
   `_deFelder` beiseite, damit der Weg zurück bleibt.

Dabei gelten vier Regeln, die aus echten Fehlern stammen:

- **Immer ganze Knoten, nie Wort für Wort.** Eine Wortersetzung trifft
  irgendwann etwas, das sie nicht treffen soll.
- **Nie halb übersetzt.** Passt ein Teil nicht, bleibt die ganze Zeile
  deutsch und wird als Lücke gemeldet — eine halb englische Zeile ist
  schlimmer als eine deutsche.
- **Zahl- und Datumsformate entscheidet die Ansicht, nicht die Sprachschicht.**
  Sie sieht an „8.400“ nicht, ob der Punkt ein Tausendertrenner oder ein
  Dezimalpunkt ist — und auf Englisch liest sich das als acht Komma vier.
  Dafür gibt es Helfer, die `window.DND_I18N.istEnglisch()` fragen.
- **Achtung beim deutschen Dezimalkomma in Listen.** Die Listenregel trennt
  an Kommas; „1,5 m, fliegend 9 m“ wurde dadurch zu „1, 16.7 ft, …“. Solche
  Felder brauchen ein eigenes Muster, das die Zeile als Ganzes nimmt.

Die englischen Tabellen sind zusammen über 1 MB groß und werden **erst bei
englischer Oberfläche nachgeladen** (`TABELLEN` in `js/i18n.js`); deutsche
Nutzer zahlen dafür kein Byte. `vorgabe()` liefert bewusst immer `"de"` — die
Browsersprache wird nicht ausgewertet.

## Serverdaten (api/)

Das Backend ist bewusst datenbankfrei: JSON- und Textdateien unter
`api/data/` mit `flock()`-Sperre. Was dort liegt, **gehört nie ins
Repository** und braucht Einträge an **zwei** Stellen:

1. `.gitignore` — damit es nicht eingecheckt wird
2. `api/data/.htaccess` — damit es nicht über das Web abrufbar ist

Veröffentlicht wird von Hand per FTP; einen Deployment-Workflow gibt es nicht
mehr. Beim Hochladen gilt dasselbe wie früher für dessen `exclude`-Liste:
`api/data/` gehört dem Server und darf nicht mit überschrieben oder abgeglichen
werden — sonst sind Konten und Charaktere weg.

Betroffen sind:

- `users.json` — Kontoname und Passwort-Hash. **Sonst nichts**: keine
  E-Mail-Adressen, keine IP-Adressen.
- `chars/` — der Charakterbestand je Konto.
- `anmeldungen.log` — das Anmeldeprotokoll (siehe unten).

Personenbezogene Daten liegen **getrennt** von den Konten, mit eigener
Aufbewahrungsfrist und einzeln löschbar.

### Anmeldeprotokoll

`api/data/anmeldungen.log`, eine Zeile je Ereignis, Tabulatoren als Trenner:

```
2026-10-13T18:54:12+00:00	anmeldung	anna	203.0.113.7	Mozilla/5.0 (...)
```

Protokolliert werden Anmeldung, Abmeldung, Fehlversuch, Versuch gegen ein
gesperrtes Konto, das Anlegen eines Kontos und ein Passwortwechsel. Bei einem Fehlversuch steht der
**versuchte** Name dort — gerade der ist interessant, wenn jemand Namen
durchprobiert. Die Adresse kommt nur aus `REMOTE_ADDR`; `X-Forwarded-For` kann
jeder Client frei setzen.

Aufbewahrung: 90 Tage, höchstens 1 MB; Älteres fällt beim Schreiben von selbst
heraus. Wer die Seite öffentlich betreibt, braucht einen Hinweis in der
Datenschutzerklärung.

## Rechtlicher Rahmen

SRD 5.1 steht unter CC-BY-4.0 und ist wörtlich nutzbar — genau deshalb wird
der englische Wortlaut dort **abgeholt** statt aus dem Deutschen
zurückübersetzt. Für Inhalte aus PHB, Xanathar und Tasha gilt: Name, Stufe,
Merkmalsname und Mechanik übernehmen (Spielmechanik ist nicht schutzfähig),
**Prosa selbst schreiben** — in beiden Sprachen.

## Prüfung vor jedem PR

1. `node --check` auf allen geänderten JS-Dateien, `php -l` auf allen
   geänderten PHP-Dateien
2. `node tests/run.mjs` vollständig, **0 Fehlschläge**. Der Lauf braucht
   ungefähr 20 Minuten — abwarten, nicht abkürzen.
3. Neue Funktionen bekommen eine eigene Suite und einen Eintrag in
   `REIHENFOLGE` in `tests/run.mjs`; Suiten, die das Backend brauchen,
   zusätzlich in `BRAUCHT_PHP`.
4. Jede Browser-Suite startet mit `chromium.launch(BROWSER)` aus
   `tests/helfer/umgebung.mjs` — ohne das findet sie den Browser nicht.

### Sprachlücken messen

Die Sprach-Suiten fegen ihren Bestand vollständig ab (alle Zauber-, alle
Monsterseiten) und zählen deutsche Reste. Die Stoppwortliste darf **nur Wörter
enthalten, die es im Englischen nicht gibt** — `die`, `was`, `man`, `in`, `an`
sind auch englische Wörter und melden sonst englische Sätze als deutsch.
