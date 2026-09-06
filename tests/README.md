# Tests

59 Playwright-Suiten mit rund 780 Prüfungen, dazu zwei PDF-Durchläufe, die den
Charakterbogen ohne Browser füllen und wieder auslesen.

## Starten

```bash
npm ci                                  # einmalig
npx playwright install chromium         # einmalig
npm test                                # alle Suiten
node tests/run.mjs e2e_wahlen e2e_dice  # nur einzelne
```

`tests/run.mjs` startet selbst zwei Server und beendet sie am Ende wieder:

| Port | Was              | Wofür                                       |
|------|------------------|---------------------------------------------|
| 8933 | `python3 -m http.server` | die Seite selbst                    |
| 8934 | `php -S`         | Konto, Abgleich, Account-Endpunkte          |

Ist kein PHP installiert, überspringt der Runner die vier Suiten, die es
brauchen (`e2e_auth`, `e2e_account`, `e2e_sync`, `e2e_passtoggle`), und sagt
das am Ende. Der Rest läuft normal.

Andere Ports: `DND_PORT` und `DND_PHP_PORT` setzen.

## Aufbau

```
tests/
  run.mjs            Runner: Server starten, Suiten laufen lassen, zusammenzählen
  helfer/
    umgebung.mjs     REPO, BASE, PHP_BASE, shot() - eine Stelle für alle Pfade
  suiten/*.mjs       die Suiten selbst
  .ausgabe/          Bildschirmfotos und erzeugte PDFs (nicht im Repository)
```

Jede Suite ist ein eigenständiges Node-Skript. Sie druckt ihre Ergebnisse als
`  ok …` bzw. `  FAIL …` (zwei führende Leerzeichen) — daran zählt der Runner
mit — und beendet sich mit einem Code ungleich null, wenn etwas fehlschlägt.

## Eine neue Suite anlegen

1. Datei unter `tests/suiten/` anlegen, Namen in die Liste `REIHENFOLGE` in
   `tests/run.mjs` eintragen (sonst meldet der Runner sie als „liegt da, steht
   aber nicht in der Reihenfolge").
2. Pfade und Adressen aus `../helfer/umgebung.mjs` beziehen, nie fest
   verdrahten — sonst läuft sie in der CI nicht.
3. Bildschirmfotos über `shot("name.png")` ablegen.

## In der CI

`.github/workflows/ci.yml` läuft bei jedem Push und jedem Pull Request in drei
Stufen: Syntax, PHP-Lint, dann die Suiten. Der Deploy nach STRATO hängt daran —
was rot ist, geht nicht live. Bei einem Fehlschlag landet `tests/.ausgabe/` als
Artefakt am Lauf.
