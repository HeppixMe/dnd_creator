# D&D 5e Charaktercreator

Ein geführter Charaktererstellungs-Assistent für D&D 5e, der am Ende **deinen
echten Charakterbogen als ausgefüllte PDF** ausgibt. Läuft komplett im Browser:
kein Server, kein Login, keine Installation.

## Starten

**Doppelklick auf `index.html`.** Das war's.

Optional über einen lokalen Webserver (nötig für den Offline-/PWA-Modus):

```bash
python3 -m http.server 8080
# → http://localhost:8080/
```

Kein `npm install`, kein Build-Schritt, kein Backend.

## Charaktererstellung

Der Assistent beginnt bewusst schlicht: **nur Klasse und Volk**, darunter zwei
Wege.

- **✦ Automatisch erstellen** – füllt alles Weitere sinnvoll aus (Attribute nach
  Klassenschwerpunkt, Hintergrund, Fertigkeiten, Startausrüstung inkl. Rüstung
  und Waffen, passende Zauber, Zufallsname) und springt direkt zum fertigen Bogen.
- **Fortfahren →** – führt Schritt für Schritt durch je einen eigenen Bildschirm:

  1. Attribute – Standard-Array, Punktekauf (27 Punkte) oder 4W6-Würfeln
  2. **Erweitert** – optional, überspringbar: Multiklassen und Startgold (siehe unten)
  3. Unterklasse(n)
  4. Hintergrund
  5. Fertigkeiten
  6. Sprachen
  7. Ausrüstung
  8. Zauber (nur bei Zauberklassen, begrenzt nach Stufe)
  9. Aussehen & Persönlichkeit
  10. Zielstufe & Übersicht → **Charakterbogen erzeugen**

Jede Auswahlliste ist scrollbar und durchsuchbar. Das **ⓘ** neben einem Eintrag
klappt eine Buchseite mit den vollständigen Regeltexten auf – Werte, Merkmale,
Beschreibung, Homebrew-Kennzeichnung.

### Erweitert: Multiklassen & Startgold

Der Schritt „Erweitert" taucht im normalen Ablauf **nicht** auf. Er ist über den
Knopf **⚙ Erweiterte Optionen** neben „Weiter" im Attribute-Schritt erreichbar
und kehrt danach dorthin zurück. Er bündelt drei Dinge:

- **Multiklassen**: weitere Klassen hinzufügen und Stufen frei verteilen
  (Gesamtstufe maximal 20). Jede Klasse braucht mindestens **13** im
  geforderten Attribut – sowohl der aktuellen als auch jeder neuen Klasse.
  Nicht erfüllbare Klassen werden mit Begründung angezeigt statt versteckt.
  Berücksichtigt werden reduzierte Multiklassen-Übungen (z. B. keine schwere
  Rüstung beim Quereinstieg), die kombinierte Zauberplatz-Tabelle (Hexenmeister-
  Paktmagie zählt separat), gemischte Trefferpunkte (erste Stufe voll, alle
  weiteren im Mittelwert) und der Übungsbonus aus der Gesamtstufe.
- **Startgold statt Ausrüstung**: würfelt das PHB-Startkapital der ersten
  Klasse aus (z. B. 5W4×10 GM) anstelle des Startpakets, damit frei eingekauft
  werden kann. Gilt nur für die erste Klasse – beim Multiklassen gibt es weder
  Startpaket noch Startgold für weitere Klassen.

## Der Charakterbogen

Es gibt **keinen HTML-Nachbau**: Die mitgelieferte Original-PDF-Vorlage wird über
ihre AcroForm-Felder befüllt – alle 411 Felder, inklusive der Übungspunkte neben
Fertigkeiten und Rettungswürfen, der Zauberplatz-Kästchen und der
Todesrettungswürfe.

Automatisch berechnet werden u. a. Attributsmodifikatoren (inkl. Volksboni),
Übungsbonus, Rüstungsklasse aus der angelegten Rüstung, Initiative, passive
Wahrnehmung, Trefferpunkte und Trefferwürfel, Zauber-Rettungswurf-SG und
-Angriffsbonus sowie die Zauberplätze pro Grad.

## Play-Screen

Der Play-Screen nutzt den ganzen Bildschirm und blendet die globale Navigation
aus; eine schlanke eigene Leiste trägt Zurück-Knopf, Name und Klassenzeile.

```
┌──────────────┬──────────────────────┬──────────────┬──────────────┐
│   NOTIZEN    │   CHARAKTERBOGEN     │   INVENTAR   │    WÜRFEL    │
│ Text + Malen │  (befüllte PDF, live)│  + Traglast  │ (ein-/auskl.)│
└──────────────┴──────────────────────┴──────────────┴──────────────┘
```

Änderungen an Trefferpunkten oder Ausrüstung erzeugen den Bogen sofort neu – er
bleibt die einzige Quelle der Wahrheit. Auf schmalen Bildschirmen werden aus den
Spalten Tabs; im Notizen-Tab gibt es dann zusätzlich eine **Zeichenfläche**
für Finger oder Stift (Farbe, Strichstärke, Radierer), deren Skizzen als Notiz
gespeichert werden.

**Würfel**: Die sieben Würfel liegen als echte 3D-Körper über einer Schale –
Tetraeder, Würfel, Oktaeder, Bipyramide, Dodekaeder und Ikosaeder. Antippen
oder in die Schale ziehen wirft sie; sie taumeln und landen auf dem Ergebnis.
Mehrere Würfel sammeln sich in der Schale, Summe und Modifikator stehen
darunter. Die Körper sind aus ihren Eckpunkten berechnet, nicht gezeichnet –
ohne Fremdbibliothek.

**Ansicht anpassen** (⚙ Ansicht): Spalten lassen sich ein- und ausblenden,
umsortieren und in der Breite verändern. Die Einstellung gilt für alle
Charaktere und wird dauerhaft gespeichert; mindestens eine Spalte bleibt immer
sichtbar. Ausgeblendete Spalten verschwinden auch aus der Tab-Leiste.

**Traglast**: Die Inventarspalte rechnet das getragene Gewicht gegen die
Tragkraft (Stärkewert × 7,5 kg, mit Größenfaktor) und markiert die Schwellen
für *belastet* (×2,5) und *stark belastet* (×5). Der Stärkewert kommt inklusive
Volksbonus und Attributssteigerungen.

**Stufenaufstieg**: Der Knopf unter dem Bogen führt durch genau die
Entscheidungen der neuen Stufe – Klasse (auch neue, wenn die
Multiklassen-Voraussetzungen erfüllt sind), Trefferpunkte (Mittelwert oder
gewürfelt), Attributssteigerung, Unterklasse und neue Zauber.

## Weiterer Funktionsumfang

- **Kompendium**: Völker, Klassen, Hintergründe, Zauber, Gegenstände, Monster –
  SRD plus klar markiertes Homebrew, mit Suche, Homebrew-Filter, Favoriten und
  Vergleichsansicht. Jeder der rund 1250 Einträge hat eine ausführliche
  Beschreibung (Werte, wer eine Rüstung tragen oder eine Klasse spielen kann,
  wirkbare Klassen bei Zaubersprüchen, vollständige Monster-Statblöcke mit
  Aktionen) sowie eine kurze Geschichte/Flavourtext (Abschnitt „Geschichte").
  Fakten stammen aus den echten Datenfeldern; die erzählerische Umrahmung ist
  Vorlagentext, siehe `js/data-enrich.js`.
- **Inventar** und **Notizbuch** je Charakter, **Gruppenübersicht**.
- **DM-Bereich**: Kampagnen mit Flow-Graph-Editor (Knoten ziehen, verbinden,
  Notizen), Encounter-Builder mit Schwierigkeitsberechnung, Zufallsgeneratoren.
- **PWA**: installierbar, funktioniert nach dem ersten Laden offline.

## Wo landen meine Daten?

Ausschließlich im `localStorage` dieses Browsers auf diesem Gerät.

- Keine Synchronisierung zwischen Geräten oder Personen.
- Browserdaten löschen (oder privates Fenster) = Charaktere weg.
- **Backup**: Einstellungen → „Alles exportieren" lädt eine JSON-Datei; auf einem
  anderen Gerät wieder importieren.

Es gibt keinen Passwortschutz – wer Zugriff auf den Browser hat, sieht die
gespeicherten Charaktere.

## Aufbau

```
index.html               Einstiegspunkt, bindet alle Scripts in Ladereihenfolge ein
styles.css               Waldelfen-Design (festes Farbschema, keine Web-Fonts)
manifest.webmanifest     PWA-Manifest
sw.js                    Service Worker (Offline-Cache)
icon.svg                 App-Logo (Vektor)
favicon.ico              App-Logo als Multi-Size-Icon (16-256 px)
icon-512.png             App-Logo fuer Homescreen/PWA
tools/make-icon.py       erzeugt alle drei aus einer Geometriedefinition
vendor/pdf-lib.min.js    PDF-Bibliothek (vendort, kein CDN)
js/data.js               Kompendium (SRD + Homebrew), generiert
js/data-srd-extra.js     ergänzt fehlende SRD-Kernklassen und -Völker
js/dice3d.js             3D-Würfelkörper aus CSS-Flächen (Geometrie berechnet)
js/rules.js              SRD-Regeltabellen (Fertigkeiten, Klassen, Zauberplätze)
js/data-enrich.js        erweitert alle Kompendiumseinträge um Beschreibung + Geschichte
js/storage.js            localStorage-Persistenz
js/lib.js                Spielregel-Logik (Stufen, Encounter-EP, Würfel, Markdown)
js/sheet-pdf.js          befüllt die PDF-Vorlage
js/sheet-template.js     Base64 der PDF-Vorlage (lazy geladen)
js/wizard.js             mehrstufiger Erstellungs-Assistent
js/views-*.js            Seiten (Kompendium, Charaktere, DM-Bereich, Einstellungen)
js/app.js                Hash-Router + Navigation
```

Kein Build-Tool, kein Bundler, keine ES-Module – damit die Seite auch direkt per
`file://` funktioniert. Deshalb sind auch alle Daten und die PDF-Vorlage als
JavaScript eingebettet statt per `fetch()` nachgeladen (`fetch()` scheitert unter
`file://` an CORS).

### Zur PDF-Vorlage

Die gelieferte Vorlage (15,7 MB) enthielt drei verlustfrei komprimierte
Hintergrundbilder mit starkem Filmkorn, die 96 % der Dateigröße ausmachten. Sie
wurden einmalig auf 60 % skaliert, entrauscht und als JPEG neu kodiert:
**15,7 MB → 2,55 MB**, bei unverändertem Layout und allen 411 Formularfeldern.

## Lizenz der Inhalte

Regelinhalte stammen aus dem 5e SRD (OGL / CC-BY-4.0). Homebrew-Einträge sind als
solche gekennzeichnet und mit Quellenangabe versehen.
