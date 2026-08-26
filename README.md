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
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — aus der [Google Cloud Console](https://console.cloud.google.com/apis/credentials) (OAuth 2.0 Client, Redirect URI: `http://localhost:4000/api/auth/google/callback`)
- `APPLE_CLIENT_ID` / `APPLE_TEAM_ID` / `APPLE_KEY_ID` / `APPLE_PRIVATE_KEY_PATH` — aus dem [Apple Developer Portal](https://developer.apple.com/account/resources/identifiers/list/serviceId) ("Sign in with Apple")
- `CORS_ORIGIN` — URL des Frontends (Standard `http://localhost:5173`)

Diese OAuth-Zugangsdaten müssen selbst bei Google/Apple beantragt werden —
das kann nicht automatisiert erledigt werden. Ohne diese Werte funktioniert
weiterhin der klassische Email/Passwort-Login. Eine ausführliche
Schritt-für-Schritt-Anleitung dafür steht weiter unten unter
[OAuth-Zugangsdaten einrichten](#oauth-zugangsdaten-einrichten).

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

## Deployment-Optionen

Der `docker-compose.yml`-Stack lässt sich unverändert auf jeder Umgebung
betreiben, die Docker Compose unterstützt:

1. **Eigener VPS** (z. B. Hetzner, DigitalOcean, netcup): Docker + Docker
   Compose installieren, Repo klonen, `.env` mit echten Secrets befüllen,
   `docker compose up -d --build`. Für TLS einen Reverse-Proxy wie
   [Caddy](https://caddyserver.com/) vor `frontend` schalten (automatisches
   Let's-Encrypt-Zertifikat) oder `nginx.conf` um ein `ssl_certificate`-Setup
   erweitern.
2. **PaaS mit Docker-Support** (z. B. Render, Railway, Fly.io): Backend und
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

## OAuth-Zugangsdaten einrichten

Diese Schritte kann nur der Betreiber der App selbst durchführen (erfordert
ein Google- bzw. Apple-Developer-Konto); die Code-Integration ist bereits
vollständig fertig und aktiviert sich automatisch, sobald die folgenden
Werte in `.env` eingetragen sind.

### Google

1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) öffnen, ein Projekt anlegen (falls noch keins existiert).
2. „OAuth-Zustimmungsbildschirm" konfigurieren (externe Nutzer, App-Name, Support-Email).
3. „Anmeldedaten erstellen" → „OAuth-Client-ID" → Anwendungstyp „Webanwendung".
4. Autorisierte Redirect-URI eintragen: `https://DEINE-DOMAIN/api/auth/google/callback` (lokal: `http://localhost:4000/api/auth/google/callback`).
5. Die erzeugte Client-ID/Client-Secret in `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` eintragen, `GOOGLE_CALLBACK_URL` auf dieselbe Redirect-URI setzen.

### Apple

1. Im [Apple Developer Portal](https://developer.apple.com/account/resources/identifiers/list/serviceId) unter „Identifiers" eine neue „Services ID" anlegen (das wird `APPLE_CLIENT_ID`).
2. Bei dieser Services-ID „Sign in with Apple" aktivieren und konfigurieren, Redirect-URI: `https://DEINE-DOMAIN/api/auth/apple/callback`.
3. Unter „Keys" einen neuen Schlüssel mit aktiviertem „Sign in with Apple" erzeugen, die `.p8`-Datei herunterladen (nur einmal möglich) und im Backend-Container/-Server ablegen.
4. `APPLE_TEAM_ID` (oben rechts im Portal), `APPLE_KEY_ID` (Key-ID des erzeugten Schlüssels), `APPLE_PRIVATE_KEY_PATH` (Pfad zur `.p8`-Datei) und `APPLE_CALLBACK_URL` in `.env` eintragen.

Nach dem Eintragen der Werte einfach Backend neu starten — die Login-Buttons
für Google/Apple erscheinen dann automatisch auf der Login-Seite
(`GET /api/auth/providers` meldet dem Frontend, welche Provider aktiv sind).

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
