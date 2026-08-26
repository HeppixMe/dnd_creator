# D&D 5e Charaktercreator

Ein Charaktererstellungs-Tool für D&D 5e: Charaktere werden als vollständiger
Höchststufen-Build angelegt, die Zielstufe wird erst am Ende gewählt.
Accounts speichern beliebig viele Charaktere, jederzeit voll editierbar und
für jede Stufe als PDF/JSON exportierbar. Enthält ein Kompendium für Völker,
Klassen, Hintergründe, Zaubersprüche und Items (offizielle SRD-Inhalte plus
klar gekennzeichnete, kuratierte Homebrew-Einträge mit Ausblend-Toggle).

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
weiterhin der klassische Email/Passwort-Login.

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev   # startet auf http://localhost:5173
```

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
