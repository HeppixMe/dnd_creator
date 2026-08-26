# D&D 5e Charaktercreator

Ein Charaktererstellungs-Tool für D&D 5e: Charaktere werden als vollständiger
Höchststufen-Build angelegt, die Zielstufe wird erst am Ende gewählt.
Accounts speichern beliebig viele Charaktere, jederzeit voll editierbar und
für jede Stufe als PDF/JSON exportierbar. Enthält ein Kompendium für Völker,
Klassen, Hintergründe, Zaubersprüche und Items (offizielle SRD-Inhalte plus
klar gekennzeichnete, kuratierte Homebrew-Einträge mit Ausblend-Toggle).
Unter „Einstellungen" lässt sich außerdem das Farbschema der Oberfläche
wechseln (Dunkel/Hell/Wald/Arkan), die Wahl wird pro Browser gespeichert.

## Rechtlicher Hinweis zu Inhalten

Diese App nutzt ausschließlich das offizielle, frei lizenzierte **5e SRD**
(System Reference Document, Open Gaming License / CC-BY-4.0) als
Regeldatenbasis. Es wird **kein** urheberrechtlich geschütztes Material aus
dem Player's Handbook oder anderen käuflichen Quellen gehostet. Die
Regelwerk-Seite verlinkt stattdessen auf die offiziellen kostenlosen
"Free Basic Rules" von Wizards of the Coast / D&D Beyond. Bilder stammen aus
frei lizenzierten Quellen (z. B. Wikimedia Commons) mit Attribution.

## Struktur

```
backend/    Node + Express + TypeScript API, Prisma + PostgreSQL
frontend/   React + Vite + TypeScript SPA
shared/     Gemeinsame TypeScript-Typen
scripts/    Seed-Skripte für SRD- und Homebrew-Daten
```

## Setup

### Schnellstart zum Testen: `start-local-test.sh`

Für einen schnellen lokalen Testlauf auf einem PC (Linux/macOS; unter
Windows via WSL oder Git Bash) erledigt `./start-local-test.sh` alle
folgenden Schritte automatisch: `.env` anlegen, Postgres sicherstellen
(nutzt eine bereits laufende lokale Instanz, sonst automatisch ein
Docker-Container), Abhängigkeiten installieren, Migrationen + Seed-Daten
einspielen und Backend/Frontend im Hot-Reload-Dev-Modus starten - inklusive
automatischem Öffnen des Browsers auf `http://localhost:5173`. Mit
Strg+C sauber wieder beenden. Für die manuellen Einzelschritte siehe unten.

### Voraussetzungen
- Node.js 20+
- PostgreSQL 14+ (lokal oder z. B. via Docker: `docker run -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:16`)

### Backend

```bash
cd backend
cp .env.example .env   # Werte eintragen (siehe unten)
npm install
npx prisma migrate dev --name init
npm run seed            # SRD- + Homebrew-Daten importieren
npm run dev              # startet auf http://localhost:4000
```

Wichtige `.env`-Werte:
- `DATABASE_URL` — PostgreSQL-Verbindungsstring
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` — zufällige lange Zufallsstrings (z. B. `openssl rand -hex 32`)
- `CORS_ORIGIN` — URL des Frontends (Standard `http://localhost:5173`)

Accounts nutzen ausschließlich Nutzername + Passwort - kein OAuth, keine Email
erforderlich.

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev   # startet auf http://localhost:5173
```

### Monorepo-Hinweis: `@dnd/shared` bauen

Backend und Frontend nutzen npm-Workspaces; das gemeinsame Typen-Paket
`shared/` muss einmal kompiliert sein, bevor `backend` es zur Laufzeit
importieren kann (`npm install` an der Wurzel reicht nicht automatisch aus).
`backend`'s `dev`/`build`/`lint`-Skripte stoßen das selbst an
(`predev`/`prebuild`/`prelint`-Hooks), aber bei Bedarf manuell:

```bash
npm run build:shared   # im Repo-Root
```

## Docker / lokaler Full-Stack-Betrieb

Für einen kompletten lokalen Stack (PostgreSQL + Backend + Frontend hinter
nginx) liegt ein `docker-compose.yml` im Repo-Root bereit:

```bash
cp .env.example .env   # POSTGRES_PASSWORD, JWT_*, CSRF_SECRET ausfüllen
docker compose up --build
```

Das startet:
- `db` — PostgreSQL 16 mit persistentem Volume
- `migrate` — läuft einmalig `prisma migrate deploy` + Seed-Skript, dann Exit
- `backend` — kompilierte Node/Express-API auf Port 4000 (intern)
- `frontend` — Vite-Build hinter nginx auf `http://localhost:8080`, das `/api`-Requests an `backend` weiterleitet

Für Produktion: `CORS_ORIGIN` und die `*_CALLBACK_URL`-Werte in `.env` auf
die echte öffentliche Domain anpassen, `JWT_ACCESS_SECRET` /
`JWT_REFRESH_SECRET` / `CSRF_SECRET` mit `openssl rand -hex 32` erzeugen und
nginx (oder einen vorgeschalteten Reverse-Proxy wie Caddy/Traefik) für TLS
terminieren lassen — `frontend/nginx.conf` selbst spricht nur HTTP.

## Automatisches Hosting (Render)

Für einen Klick-und-fertig-Weg ohne eigenen Server liegt `render.yaml` im
Repo-Root — ein [Render Blueprint](https://render.com/docs/blueprint-spec),
das den kompletten Stack (Backend, Frontend, PostgreSQL) als Code
beschreibt. Einmal verbunden, baut und deployt Render bei jedem Push auf
den verbundenen Branch automatisch neu — kein manuelles Hochladen, kein
eigener VPS nötig.

**Einrichtung (einmalig):**

1. Repo zu GitHub pushen (bereits erledigt, falls dieser Branch schon dort liegt).
2. Auf [render.com](https://render.com) registrieren, dann **New → Blueprint**
   wählen und dieses GitHub-Repo verbinden.
3. Render erkennt `render.yaml` automatisch und zeigt drei geplante
   Ressourcen: `dnd-creator-db` (PostgreSQL), `dnd-creator-backend`
   (Docker-Web-Service) und `dnd-creator-frontend` (statische Seite).
   Mit **Apply** bestätigen.
4. Render generiert automatisch zufällige Werte für `JWT_ACCESS_SECRET`,
   `JWT_REFRESH_SECRET` und `CSRF_SECRET` und verbindet `DATABASE_URL`
   automatisch mit der neu angelegten Datenbank — dafür ist nichts weiter
   zu tun.
5. Nach dem ersten erfolgreichen Deploy die beiden tatsächlich vergebenen
   URLs im Render-Dashboard prüfen (Format `https://<name>.onrender.com` -
   Render hängt bei bereits vergebenen Namen ggf. eine zufällige Endung an).
   Falls sie von den in `render.yaml` hinterlegten Standardwerten abweichen,
   in den Service-Einstellungen einmalig nachziehen:
   - Bei `dnd-creator-backend`: Umgebungsvariable `CORS_ORIGIN` auf die
     tatsächliche Frontend-URL setzen.
   - Bei `dnd-creator-frontend`: Umgebungsvariable `VITE_API_BASE_URL` auf
     `https://<tatsächliche-backend-url>/api` setzen und den Build erneut
     auslösen (Static-Site-Builds backen Umgebungsvariablen zur Build-Zeit
     ein).
6. Datenbank-Migrationen und Seed-Daten laufen automatisch vor jedem
   Backend-Rollout (`preDeployCommand` in `render.yaml`). Falls der
   gewählte Plan diese Funktion nicht unterstützt (z. B. reiner
   Free-Plan): einmalig über den **Shell**-Tab des Backend-Service
   `npx prisma migrate deploy --schema prisma/schema.prisma && npx tsx ../scripts/seedSrd.ts`
   ausführen.

Ab hier reicht `git push` auf den verbundenen Branch — Render baut Backend
und Frontend neu und rollt sie automatisch aus. Kosten/Limits des
Free-Plans (u. a. Ruhezustand nach Inaktivität, zeitlich begrenzte
Gratis-Datenbank) bitte in Renders aktueller Preisübersicht prüfen; ein
bezahlter Plan hebt diese Einschränkungen auf, ohne dass sich an
`render.yaml` etwas ändern muss.

## Weitere Deployment-Optionen

Der `docker-compose.yml`-Stack lässt sich auch unverändert auf jeder
anderen Umgebung betreiben, die Docker Compose unterstützt:

1. **Eigener VPS** (z. B. Hetzner, DigitalOcean, netcup) oder **Raspberry
   Pi**: Docker + Docker Compose installieren, Repo klonen, `.env` mit
   echten Secrets befüllen, `docker compose up -d --build` — für den
   Raspberry Pi übernehmen `install-on-pi.sh` und `start-on-pi.sh` genau
   diese Schritte automatisch (siehe deren Kommentare). Für TLS einen
   Reverse-Proxy wie [Caddy](https://caddyserver.com/) vor `frontend`
   schalten (automatisches Let's-Encrypt-Zertifikat) oder `nginx.conf` um
   ein `ssl_certificate`-Setup erweitern.
2. **Andere PaaS mit Docker-Support** (z. B. Railway, Fly.io): Backend und
   Frontend als zwei separate Services aus den jeweiligen `Dockerfile`s
   deployen, eine verwaltete PostgreSQL-Instanz des Anbieters als
   `DATABASE_URL` eintragen, die Umgebungsvariablen aus `.env.example`
   im Anbieter-Dashboard setzen.
3. **Getrenntes Hosting**: Backend z. B. auf einem Node-fähigen Server
   laufen lassen, Frontend-Build (`npm run build --workspace frontend`,
   Ergebnis in `frontend/dist`) auf einen beliebigen Static-Host (Netlify,
   Cloudflare Pages, S3+CDN) legen — dann `VITE_API_BASE_URL` im
   Frontend-Build auf die volle Backend-URL setzen statt auf den relativen
   `/api`-Pfad.

In allen Fällen gilt: `CORS_ORIGIN` im Backend muss exakt der
öffentlichen Frontend-URL entsprechen, sonst blockiert der Browser die
API-Requests.

## Sicherheit

- Passwörter werden mit Argon2id gehasht, nie im Klartext gespeichert oder geloggt.
- Kurzlebige JWT-Access-Token (15 min) + httpOnly/Secure/SameSite=Strict Refresh-Cookie mit Rotation.
- CSRF-Schutz (Double-Submit-Cookie) auf allen state-changing Endpunkten.
- `helmet`-Security-Header, striktes CORS-Whitelisting, Rate-Limiting auf Auth-Endpunkten.
- Serverseitige Eingabevalidierung (Zod) auf jedem Endpoint, alle DB-Zugriffe parametrisiert über Prisma.
- Generische Fehlermeldungen bei Login/Registrierung gegen Account-Enumeration.

## Tests

```bash
cd backend && npm test
cd frontend && npm test
```

## CI

`.github/workflows/ci.yml` läuft bei jedem Push/PR: installiert
Abhängigkeiten, baut `@dnd/shared`, typprüft und baut Backend + Frontend,
fährt eine PostgreSQL-Testdatenbank hoch, migriert + seedet sie und führt
beide Testsuiten aus.
