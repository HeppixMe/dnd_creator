# D&D 5e Charaktercreator

Ein geführter Charaktererstellungs-Assistent für D&D 5e, der am Ende **deinen
echten Charakterbogen als ausgefüllte PDF** ausgibt. Ein Werkzeug für
**Spielerinnen und Spieler** – die gesamte Charaktererstellung, das Nachschlagewerk
und der Spielen-Bildschirm laufen im Browser.

## Starten

**Doppelklick auf `index.html`.** Das war's – ohne Konto, rein lokal.

Optional über einen lokalen Webserver (nötig für den Offline-/PWA-Modus):

```bash
python3 -m http.server 8080
# → http://localhost:8080/
```

Kein `npm install`, kein Build-Schritt, kein Bundler.

Auf einem Hosting **mit PHP** (z. B. STRATO) kommt zusätzlich eine Anmeldung mit
Benutzername und Passwort dazu – siehe „Konto" und „Veröffentlichen auf STRATO"
weiter unten. Die Charakterdaten bleiben auch dann im Browser.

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

Jede Auswahlliste ist scrollbar und durchsuchbar. Neben der Liste steht eine
Buchseite mit den vollständigen Regeltexten des **gerade gewählten** Eintrags –
Werte, Merkmale, Beschreibung, Homebrew-Kennzeichnung. Ist ein Auswahl-Maximum
erreicht, lassen sich die übrigen Einträge weiterhin antippen und nachlesen;
sie werden dann nur nicht zusätzlich ausgewählt.

Auf jedem Schritt sitzt in der Fußleiste ein **„Optimal …"**-Knopf, der genau
diesen Schritt sinnvoll für die gewählte Klasse ausfüllt.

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

- **Nachschlagen** (das Kompendium): Völker, Klassen, Hintergründe, Zauber, Gegenstände, Monster –
  SRD plus klar markiertes Homebrew, mit Suche, Homebrew-Filter, Favoriten und
  Vergleichsansicht. Jeder der rund 1250 Einträge hat eine ausführliche
  Beschreibung (Werte, wer eine Rüstung tragen oder eine Klasse spielen kann,
  wirkbare Klassen bei Zaubersprüchen, vollständige Monster-Statblöcke mit
  Aktionen) sowie eine kurze Geschichte/Flavourtext (Abschnitt „Geschichte").
  Fakten stammen aus den echten Datenfeldern; die erzählerische Umrahmung ist
  Vorlagentext, siehe `js/data-enrich.js`.
- **Erweiterte Zauberlisten**: Der Jenseitige Patron gibt dem Hexenmeister
  Zauber, die seine Klasse nicht kennt (der Unhold etwa Feuerball) – sie sind
  wählbar. Domänen-, Eid- und Zirkelzauber sind stets vorbereitet und zählen
  nicht gegen die Zahl vorbereiteter Zauber. Die Listen stehen in
  `js/data-subclass-spells.js` und auf der Seite der Unterklasse.
- **Jede Zauberklasse hat einen Vorrat**: Auch die vierzehn
  Homebrew-Zauberklassen – sie bekommen Zauberplätze, hatten aber keine
  Zauberliste (`js/data-class-spelllists.js`). Und wo eine *Unterklasse* das
  Zauberwirken mitbringt (der Bluthexer vom Orden der ruchlosen Seele
  schließt einen Pakt), rechnet die App mit einem Teil der Klassenstufe
  (`js/data-subclass-casting.js`). Die Suite `e2e_zauberlisten` prüft die
  Zusagen für alle Klassen auf einmal: Zaubertricks, wo sie verlangt werden,
  mindestens ein Zauber je wirkbarem Grad, und ein Vorrat, der größer ist als
  die Zahl der bekannten Zauber – sonst gäbe es nichts zu wählen.
- **Inventar** und **Notizbuch** je Charakter. Die **Gruppenübersicht** liegt
  unter „Erweitert" am Fuß des Dashboards.
- **Sprache**: Deutsch oder English, umschaltbar in den Einstellungen (gilt je
  Gerät, nicht je Charakter). Die englischen Spielinhalte stammen im Wortlaut
  aus dem amtlichen SRD 5.1 – siehe „Zweisprachigkeit" unten.
- **PWA**: installierbar, funktioniert nach dem ersten Laden offline.

## Wo landen meine Daten?

**Mit Konto** gehören deine Charaktere zum Konto und liegen zusätzlich auf dem
Server (`api/data/chars/`, eine JSON-Datei je Konto, per `.htaccess` vom Web
ausgesperrt). Meldest du dich auf einem anderen Gerät an, sind sie dort
ebenfalls da.

- Der `localStorage` bleibt die Arbeitskopie: die App läuft weiter, wenn der
  Server gerade nicht erreichbar ist, und gleicht beim nächsten Mal ab.
- Bei zwei Geräten gewinnt **je Charakter die zuletzt bearbeitete Fassung**
  (Zeitstempel `updatedAt`), nicht „wer zuletzt hochgeladen hat".
- Eine Löschung wird als Grabstein vermerkt und wandert mit – sonst würde der
  Charakter beim nächsten Abgleich vom anderen Gerät wieder auferstehen.
- Beim Abmelden wird der Bestand erst gesichert und dann vom Gerät genommen,
  damit auf einem geteilten Rechner niemand die Charaktere des anderen sieht.
- Geräte-Einstellungen (Spalten-Anordnung und -Breiten, Würfel-Ton) bleiben
  bewusst lokal und werden **nicht** übertragen.
- Grenze: 2 MB je Konto. Das reicht für sehr viele Charaktere; sprengen können
  es praktisch nur zahlreiche gezeichnete Notizen.

**Ohne Konto** (kein PHP-Hosting, `file://`, reiner Statik-Server) bleibt alles
wie bisher rein lokal in diesem Browser – Browserdaten löschen = Charaktere weg.

**Backup** in beiden Fällen: Einstellungen → „Alles exportieren" lädt eine
JSON-Datei, die sich anderswo wieder importieren lässt.

Personenbezogen liegt auf dem Server ausschließlich dein selbstgewählter
Benutzername samt Passwort-Hash (`api/data/users.json`). Keine E-Mail-Adresse,
keine Nutzungsdaten, kein Tracking.

### Warum keine Datenbank?

STRATO-Standard-Hosting bringt zwar MySQL mit, aber eine Datenbank müsste man
erst anlegen und ihre Zugangsdaten pflegen. Eine JSON-Datei je Konto mit
`flock()`-Sperre kommt mit diesen Datenmengen mühelos zurecht und läuft ohne
jede Einrichtung. Sollte der Bestand einmal wirklich groß werden, betrifft ein
Umstieg auf MySQL nur `api/sync.php` – das Frontend merkt davon nichts.

## Konto (Benutzername + Passwort)

Die Anmeldung ist nur aktiv, wenn die Seite auf einem Hosting mit PHP liegt und
`api/me.php` antwortet. Öffnest du die Dateien direkt per `file://` oder legst
sie auf einen reinen Statik-Server, läuft die App unverändert **ohne** Konto.

- Benutzername: 3–32 Zeichen, `A–Z a–z 0–9 . _ -` – **keine E-Mail-Adresse**.
- Passwort: mindestens 8 Zeichen, serverseitig mit `password_hash()` (bcrypt).
- Brute-Force-Bremse in drei Stufen, jeweils für 15 Minuten:
  - 8 Fehlversuche auf ein Konto sperren dieses Konto **nur für die Adresse**,
    von der sie kamen – ein Fremder kann ein Konto so nicht für alle aussperren;
  - 30 Fehlversuche von einer Adresse, egal auf welche Konten, sperren diese
    Adresse (gegen das Durchprobieren vieler Konten);
  - 100 Fehlversuche auf ein Konto von beliebig vielen Adressen sperren das
    Konto ganz (gegen verteilte Angriffe).
- Die Abfrage des aktuellen Passworts in den Einstellungen zählt in dieselbe
  Bremse.
- Ein Passwortwechsel meldet **alle anderen Geräte** ab; das Gerät, auf dem
  gewechselt wurde, bleibt angemeldet.
- Höchstens 10 neue Konten je Adresse und Stunde, 200 insgesamt am Tag. Die
  Charakterablage ist insgesamt auf 500 MB begrenzt; ist sie voll, werden nur
  noch Stände angenommen, die nicht wachsen.

Endpunkte: `api/register.php`, `api/login.php`, `api/logout.php`, `api/me.php`,
`api/sync.php` (Charakterablage des Kontos, siehe oben).
Es gibt bewusst keine Passwort-vergessen-Funktion – ohne E-Mail-Adresse gibt es
keinen Weg, eine Zurücksetzung zuzustellen.

## Veröffentlichen auf STRATO (Standard-Hosting)

Das Projekt braucht **kein** Node, kein Build und keine Datenbank – nur Apache
mit PHP 8, wie es die STRATO-Hosting-Pakete mitbringen.

1. Im STRATO-Kundenlogin unter *Datenbanken und Webspace → PHP-Version* auf
   PHP 8.x stellen. Das ist der **einzige** Ort, an dem die PHP-Version
   eingestellt wird – die `.htaccess` setzt sie bewusst nicht.
2. Den **kompletten Ordnerinhalt** per FTP/SFTP in das Zielverzeichnis laden
   (in der Regel `/` bzw. der Ordner deiner Domain) – inklusive `.htaccess`,
   `api/` und `api/data/.htaccess`. Viele FTP-Programme blenden Dateien mit
   führendem Punkt aus; „versteckte Dateien anzeigen" aktivieren.
3. `api/data/` muss für PHP beschreibbar sein (Rechte `0755`, notfalls `0775`).
   Die Datei `users.json` legt der Server beim ersten Konto selbst an.
4. Seite aufrufen → der Anmeldebildschirm erscheint. Erstes Konto über
   „Konto anlegen" anlegen.

### Automatisch veröffentlichen per Git (GitHub Actions → FTP)

STRATO-Standard-Hosting hat **kein SSH und kein Git auf dem Server** – ein
`git pull` im Webspace ist dort nicht möglich. Der übliche Weg ist deshalb:
GitHub prüft den Stand und lädt ihn per FTP hoch. Git bleibt die Quelle der
Wahrheit, das Hochladen passiert automatisch bei jedem Push auf `main`.

Der fertige Workflow liegt in `.github/workflows/deploy-strato.yml`. Einmalig
einrichten:

1. **FTP-Zugangsdaten** im STRATO-Kundenlogin nachsehen
   (*Datenbanken und Webspace → FTP-Zugänge*): Serveradresse, Benutzername,
   Passwort. Am besten einen eigenen FTP-Zugang nur für das Deployment anlegen.
2. In GitHub unter *Settings → Secrets and variables → Actions → New repository
   secret* drei Secrets anlegen:

   | Name | Wert |
   |---|---|
   | `FTP_SERVER` | z. B. `ftp.strato.de` |
   | `FTP_USERNAME` | dein FTP-Benutzer |
   | `FTP_PASSWORD` | dein FTP-Passwort |

3. Liegt die Seite **nicht** direkt im FTP-Wurzelverzeichnis, zusätzlich unter
   *Variables* eine Variable `FTP_SERVER_DIR` anlegen (z. B. `/htdocs/`).
   Ohne Variable wird `/` verwendet.
4. Push auf `main` – oder im Tab *Actions* den Workflow „Deploy auf STRATO"
   von Hand starten. Der Workflow prüft erst die JavaScript-Syntax und lädt
   nur bei Erfolg hoch; es werden nur geänderte Dateien übertragen.

> **Deine Konten und Charaktere überleben jedes Deployment.** `api/data/users.json`
> und `api/data/chars/` sind im
> Workflow ausdrücklich ausgeschlossen. Die Datei liegt bewusst nicht im
> Repository – ohne diesen Ausschluss würde der Abgleich sie als „gelöscht"
> betrachten und alle Konten mit entfernen.

Kein GitHub-Deployment gewünscht? Dann einfach wie oben beschrieben den
Ordnerinhalt per FTP-Programm hochladen – dabei `api/data/users.json` auf dem
Server unangetastet lassen.

### Anmeldeprotokoll auslesen

Wer sich wann angemeldet hat, steht auf dem Server in
`api/data/anmeldungen.log` – eine Zeile je Ereignis, Tabulatoren als Trenner:

```
2026-10-13T18:54:12+00:00	anmeldung	anna	203.0.113.7	Mozilla/5.0 (...)
2026-10-13T18:55:03+00:00	fehlschlag	eindringling	198.51.100.4	Mozilla/5.0 (...)
2026-10-13T18:55:40+00:00	gesperrt	anna	198.51.100.4	Mozilla/5.0 (...)
```

Die fünf Spalten sind: **Zeit** (UTC, nach ISO 8601), **Ereignis**, **Konto**,
**IP-Adresse**, **Browserkennung**. Als Ereignis kommen vor: `anmeldung`,
`abmeldung`, `fehlschlag`, `gesperrt` (Versuch gegen ein gesperrtes Konto),
`konto-neu` und `passwort-neu`. Ein falsches aktuelles Passwort in den
Einstellungen erscheint ebenfalls als `fehlschlag`. Bei einem Fehlversuch steht dort der **versuchte** Name – gerade
der ist interessant, wenn jemand Namen durchprobiert.

**Abholen** per FTP/SFTP mit demselben Zugang wie beim Hochladen, oder im
STRATO-Kundenlogin über den Datei-Manager. Die Datei liegt im Ordner `api/data/`.
Viele FTP-Programme blenden diesen Ordner nicht aus, aber die `.htaccess` darin
schon – gegebenenfalls „versteckte Dateien anzeigen" einschalten.

**Nicht über den Browser**: `api/data/` ist durch `api/data/.htaccess`
gesperrt, und das ist Absicht – sonst könnte jeder die Adressen deiner
Mitspieler lesen.

**Lesen** lässt sich die Datei in jedem Texteditor. Für eine Tabelle:
in Excel oder LibreOffice über *Daten → Aus Text/CSV* importieren und als
Trennzeichen **Tabulator** wählen; die Zeitspalte als Text behandeln, sonst
zerlegt Excel sie.

Auf der Kommandozeile (macOS, Linux, oder Windows mit Git Bash):

```bash
# Die letzten 20 Ereignisse
tail -20 anmeldungen.log

# Nur gelungene Anmeldungen. Das $'...' setzt den Tabulator ein - so läuft
# es in bash und zsh, auch auf dem Mac (dessen grep kein -P kennt).
grep $'\tanmeldung\t' anmeldungen.log

# Welche Adressen haben Fehlversuche produziert, und wie viele?
grep -E $'\t(fehlschlag|gesperrt)\t' anmeldungen.log | cut -f4 | sort | uniq -c | sort -rn

# Anmeldungen je Konto
grep $'\tanmeldung\t' anmeldungen.log | cut -f3 | sort | uniq -c | sort -rn

# Letzte Anmeldung eines bestimmten Kontos
grep $'\tanmeldung\tanna\t' anmeldungen.log | tail -1
```

**Wer ist gerade angemeldet?** Das sagt das Protokoll nur näherungsweise: eine
`anmeldung` ohne nachfolgende `abmeldung` deutet darauf hin, aber ein
geschlossener Tab meldet sich nicht ab. Für eine verlässliche Antwort bräuchte
es ein Lebenszeichen je Sitzung, und das ist bewusst nicht eingebaut.

**Aufbewahrung** 90 Tage, höchstens 1 MB; Älteres fällt beim Schreiben von
selbst heraus. Die Datei lässt sich jederzeit löschen – sie wird beim nächsten
Ereignis neu angelegt. Sie überlebt jedes Deployment (im Workflow
ausdrücklich ausgeschlossen, wie `users.json` und `chars/`).

> **Datenschutz:** IP-Adressen sind personenbezogene Daten. Wer die Seite
> öffentlich betreibt, braucht dafür einen Hinweis in der
> Datenschutzerklärung – Zweck (Erkennen von Angriffen auf Konten),
> Speicherdauer (90 Tage) und Rechtsgrundlage (berechtigtes Interesse an der
> Sicherheit des Angebots).

### Wenn kein Anmeldebildschirm kommt

`https://deine-domain/api/health.php` im Browser öffnen. Die Seite prüft
PHP-Version, Schreibrechte auf `api/data/` und Sitzungen und schreibt zu jedem
Punkt hin, was zu tun ist. Weil sie öffentlich erreichbar ist, nennt sie nur
„geht“ oder „geht nicht“: keine Serverpfade, keine genaue PHP-Version, keine
Zahl der Konten. Sie legt auch nichts an und schreibt nichts auf den Server.

Häufigste Ursachen:

| Symptom | Ursache | Lösung |
|---|---|---|
| Browser lädt `health.php` als Datei herunter | PHP wird nicht ausgeführt | PHP-Version im Kundenlogin auf 8.x; keine `AddType`/`AddHandler`-Zeile für PHP in der `.htaccess` |
| `"datenordner": {"ok": false}` | `api/data/` nicht beschreibbar | Rechte des Ordners per FTP auf `0755` (notfalls `0775`) setzen |
| `"charakterablage": {"ok": false}` | `api/data/chars/` nicht beschreibbar | dieselben Rechte wie oben; Anmelden klappt dann zwar, Charaktere bleiben aber auf dem Gerät |
| Alles `ok`, trotzdem kein Login | `api/` gar nicht hochgeladen | Ordner `api/` samt Unterordnern nachladen |

Erkennt die App ein vorhandenes, aber defektes Backend, zeigt sie das ab sofort
als roten Balken über der Seite an, statt einfach ohne Anmeldung weiterzulaufen.

Zum Prüfen, dass der Speicher wirklich dicht ist: `https://deine-domain/api/data/users.json`
im Browser öffnen – es muss ein Fehler (403) kommen, **nie** JSON-Inhalt.

HTTPS im STRATO-Kundenlogin aktivieren: das Sitzungs-Cookie wird nur über
HTTPS mit `Secure` gesetzt.

## Aufbau

```
index.html               Einstiegspunkt, bindet alle Scripts in Ladereihenfolge ein
.htaccess                Apache/STRATO: MIME-Typen, Kompression, Caching
api/_bootstrap.php       Sitzung, JSON-Antworten, Eingabepruefung, Benutzerspeicher
api/register.php         Konto anlegen
api/login.php            Anmelden (inkl. Sperre nach zu vielen Fehlversuchen)
api/logout.php           Abmelden
api/me.php               Anmeldestatus + Erreichbarkeitstest fuers Frontend
api/sync.php             Charakterablage je Konto (holen/ablegen, mit Revision)
api/data/                Benutzerspeicher + Charakterablage, per .htaccess vom Web ausgesperrt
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
js/data-classes-extra.js Klassenmerkmale bis Stufe 20 + weitere Unterklassen
js/data-races-extra.js   Untervölker
js/data-backgrounds-extra.js Werkzeuge, Sprachen und Startgeld der Hintergründe
js/data-feats.js         Talente als Alternative zur Attributssteigerung
js/data-spells-extra.js  Zauber aus PHB/XGE/TCE (eigene Prosa)
js/data-spell-mechanics.js Rettungswurf, Schaden, Steigerung je Zauber
js/data-features-extra.js Merkmalstexte, die im Bestand nur als Name standen
js/data-spell-names-de.js  Zaubernamen nach dem offiziellen deutschen SRD 5.1
js/data-monster-names-de.js Monsternamen nach dem offiziellen deutschen SRD 5.1
js/data-item-names-de.js  Gegenstandsnamen nach dem offiziellen deutschen SRD 5.1
js/data-monster-actions-de.js deutsche Aktionstexte der Monster
js/data-class-spelllists.js Zauberlisten der Homebrew-Zauberklassen
js/data-subclass-casting.js Zauberwirken, das erst die Unterklasse mitbringt
js/data-subclass-spells.js erweiterte Zauberlisten der Unterklassen (Patron, Domäne, Eid, Zirkel)
js/data-choices.js       Auswahllisten ("welche Tiere darf ich nehmen")
js/data-rules-text.js    Zustände, Waffeneigenschaften, Kurzregeln
js/data-units.js         metrische Korrekturen am generierten Bestand
js/i18n.js               Sprachschicht: Wörterbuch, Muster, Einheiten, DOM-Übersetzung
js/i18n-srd-en.js        englische Namen und Texte (erzeugt, Quelle SRD 5.1)
js/i18n-ui-en.js         englische Oberflächentexte (erzeugt aus tools/i18n-ui/*.json)
js/detail-render.js      gemeinsamer Detail-Renderer für alle Ansichten
js/sheet-view.js         interaktiver Bogen (pdf.js + Formularebene)
js/dice3d.js             3D-Würfelkörper aus CSS-Flächen (Geometrie berechnet)
js/rules.js              SRD-Regeltabellen (Fertigkeiten, Klassen, Zauberplätze)
js/data-enrich.js        erweitert alle Kompendiumseinträge um Beschreibung + Geschichte
js/storage.js            localStorage-Persistenz + Zusammenfuehren beim Abgleich
js/sync.js               Abgleich der Charaktere mit dem Konto
js/auth.js               Anmeldung gegen /api (inaktiv, wenn kein Backend antwortet)
js/lib.js                Spielregel-Logik (Stufen, Würfel, Markdown)
js/sheet-pdf.js          befüllt die PDF-Vorlage
js/sheet-template.js     Base64 der PDF-Vorlage (lazy geladen)
js/sheet-template-en.js  Base64 der englischen Bogenvorlage (lazy geladen)
js/sheet-fields-en.js    Feldzuordnung für den englischen Bogen (erzeugt)
js/wizard.js             mehrstufiger Erstellungs-Assistent
js/views-*.js            Seiten (Nachschlagen, Charaktere, Anmeldung, Einstellungen)
js/app.js                Hash-Router + Navigation
```

Kein Build-Tool, kein Bundler, keine ES-Module – damit die Seite auch direkt per
`file://` funktioniert. Deshalb sind auch alle Daten und die PDF-Vorlage als
JavaScript eingebettet statt per `fetch()` nachgeladen (`fetch()` scheitert unter
`file://` an CORS).

### Zweisprachigkeit

Die App ist deutsch gewachsen; die zweite Sprache liegt deshalb als Schicht
darüber statt als Umbau jeder Ansicht.

- **Spielinhalte** (Namen und Regeltexte von Zaubern, Gegenständen, Monstern,
  Klassen, Völkern, Hintergründen, Talenten, Zuständen): `js/i18n.js` tauscht
  sie im Datenbestand selbst aus – dasselbe Muster, mit dem die `js/data-*.js`
  ohnehin arbeiten. Damit zeigen Nachschlagen, Assistent, Spielbereich und
  Bogen die englischen Begriffe, ohne dass dort eine Zeile geändert werden
  muss. Das Deutsche bleibt unter `_de` liegen, der Weg zurück ist also offen.
  Die englischen Fassungen stammen aus der offenen SRD-5.1-Schnittstelle
  (dnd5eapi.co, CC-BY-4.0) – abgeholt, nicht rückübersetzt.
- **Oberflächentexte**: `js/i18n-ui-en.js` ist ein Wörterbuch „deutscher Text →
  englischer Text". Übersetzt wird das fertige Dokument: jeder Textknoten und
  jedes Text tragende Attribut wird nachgeschlagen, ein MutationObserver nimmt
  auch alles mit, was später dazukommt. Nachgeschlagen wird immer der ganze
  Text eines Knotens, nie Wort für Wort – eine Wortersetzung trifft früher oder
  später etwas, das sie nicht treffen sollte. Zusammengesetzte Texte
  („Schritt 3 von 10", „5 GM") deckt eine Liste von Mustern ab.
- **Einheiten**: in englischer Sprache rechnet die Anzeige in Fuß und Pfund,
  mit denselben Faktoren, die das Projekt ohnehin benutzt (1 Fuß = 0,3 m,
  1 Pfund = 0,5 kg). Sonst stünde „55 lb" im SRD-Text neben „27,6 kg" in der
  Spalte daneben.
- **Kostet auf Deutsch nichts**: die beiden englischen Tabellen sind zusammen
  rund 800 KB und stehen deshalb NICHT in `index.html`. `js/i18n.js` lädt sie
  erst nach, wenn Englisch eingestellt ist.
- **Was noch fehlt, hat eine Zahl**: alles ohne Übersetzung bleibt deutsch
  stehen und landet in `DND_I18N.fehlende()`. Die Suite `e2e_sprache` läuft
  alle Ansichten und alle Assistentenschritte auf Englisch ab und schlägt an,
  sobald irgendwo noch deutscher Text steht.

Neu erzeugen:

```bash
node tools/srd-en-holen.mjs        # SRD 5.1 abholen (Zwischenspeicher .srd-cache/)
node tools/srd-en-bauen.mjs        # -> js/i18n-srd-en.js
node tools/i18n-merkmale-bauen.mjs # englische Merkmalstexte -> tools/i18n-ui/
node tools/i18n-regeln-bauen.mjs   # englische Regeltexte    -> tools/i18n-regeln-en.json
node tools/i18n-ui-bauen.mjs       # -> js/i18n-ui-en.js
```

Von Hand gepflegt werden nur die Wörterbücher unter `tools/i18n-ui/*.json`
(Oberfläche, Merkmalsnamen), `tools/i18n-homebrew-*.json` (Homebrew und
Klassentexte, die das SRD nicht kennt) und `tools/i18n-merkmal-texte-hand*.json`
(Regeltexte, die es nur bei uns gibt).

### Der englische Charakterbogen

Die Beschriftungen stecken im Hintergrundbild der Vorlage, nicht in den
Formularfeldern – ein englischer Bogen braucht deshalb eine eigene
Vorlagendatei. In englischer Sprache füllt `js/sheet-pdf.js` den klassischen,
ausfüllbaren Bogen aus `js/sheet-template-en.js` (drei Seiten, 334 Felder).

Dessen Aufbau ist ein anderer als der der deutschen Vorlage: andere Feldnamen,
drei Waffenzeilen statt sechs, Zauberlisten je Grad statt dreißig freier
Zeilen, eine Zeile für Klasse, Unterklasse und Stufe statt drei Felder,
eigene Kästen für Alter, Augen und die vier Rollenspiel-Angaben. Damit nicht
jede der rund hundert Schreibstellen beide Fälle kennen muss, sammelt
`fillSheet` die Werte erst unter den **kanonischen** Namen (denen der deutschen
Vorlage) und trägt sie am Ende entweder eins zu eins ein oder über die
Zuordnung in `js/sheet-fields-en.js`. Was dort nicht abzutippen war – welcher
Haken neben welcher Fertigkeit sitzt, welche Zauberzeile zu welchem Grad gehört
– liest `tools/sheet-en-felder.mjs` aus dem PDF selbst; jeder von Hand
eingetragene Feldname wird dabei gegen die Vorlage geprüft.

Umgekehrt gilt dasselbe: der Speichern-Knopf im Bogen vergleicht die
eingetippten Werte mit einer Tabelle, die auf die deutschen Feldnamen
geschrieben ist – `DND_SHEET.kanonischerFeldname()` übersetzt sie zurück, sonst
liefe das Speichern im englischen Bogen ins Leere.

Werte, die aus den Daten und Regeln kommen („1W8 Hiebschaden", Merkmalsnamen,
Übungen), gehen vor dem Eintragen durch `DND_I18N.uebersetze()`: ein PDF ist
kein Dokument, der MutationObserver kommt dort nicht hin.

Neu erzeugen, wenn eine andere Vorlage kommen soll:

```bash
node tools/sheet-en-einbetten.mjs <pfad/zur/EN_Character_Sheet.pdf>
node tools/sheet-en-felder.mjs
```

### Zur PDF-Vorlage

Die gelieferte Vorlage (15,7 MB) enthielt drei verlustfrei komprimierte
Hintergrundbilder mit starkem Filmkorn, die 96 % der Dateigröße ausmachten. Sie
wurden einmalig auf 60 % skaliert, entrauscht und als JPEG neu kodiert:
**15,7 MB → 2,55 MB**, bei unverändertem Layout und allen 411 Formularfeldern.

## Lizenz der Inhalte

Regelinhalte stammen aus dem 5e SRD (OGL / CC-BY-4.0). Homebrew-Einträge sind als
solche gekennzeichnet und mit Quellenangabe versehen.

Die deutschen Namen der SRD-Zauber, -Monster und magischen Gegenstände folgen dem offiziellen
**Systemreferenzdokument 5.1 auf Deutsch**, das Wizards of the Coast am
26.07.2023 unter CC-BY-4.0 veröffentlicht hat. Abgeglichen wurde gegen die
maschinenlesbare Fassung unter <https://openrpg.de/srd/5e/de/>; die
Zuordnung lief über Spielwerte (Grad, Reichweite, Trefferpunkte), bei den
Gegenständen über den englischen Slug – in keinem Fall über Namensähnlichkeit,
die nachweislich falsch paart. Die bisherigen Namen bleiben als Suchbegriffe
erhalten.

Inhalte aus PHB, Xanathar's Guide und Tasha's Cauldron sind **nicht** vom SRD
gedeckt. Von ihnen werden nur Name, Grad und Spielmechanik übernommen — beides
nicht schutzfähig —, sämtliche Beschreibungstexte sind selbst geschrieben.
