#!/usr/bin/env bash
set -euo pipefail

# Startet den kompletten Stack lokal auf einem Entwickler-PC zum Testen:
# Postgres (lokal oder per Docker-Container), Backend im Watch-Modus und
# Frontend-Dev-Server - mit Hot Reload, nicht die Produktions-Docker-Images.
# Getestet auf Linux (jede Distro mit bash, node, npm, curl - Debian/Ubuntu,
# Fedora, Arch, ...) und macOS. Unter Windows: WSL oder Git Bash verwenden.
#
# Zum Beenden: Strg+C - stoppt Backend und Frontend sauber (der Postgres-
# Docker-Container läuft weiter, damit Testdaten erhalten bleiben; er heißt
# "dnd-creator-test-db" und kann bei Bedarf manuell mit
# 'docker rm -f dnd-creator-test-db' entfernt werden).

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$REPO_DIR"

echo "==> D&D Charaktercreator: lokaler Teststart"
echo "    Verzeichnis: $REPO_DIR"
echo ""

# --- 0. Node/npm/curl vorhanden? ---
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "FEHLER: Node.js/npm nicht gefunden. Node 20+ installieren: https://nodejs.org/" >&2
  exit 1
fi
if ! command -v curl >/dev/null 2>&1; then
  echo "FEHLER: curl nicht gefunden. Auf den meisten Linux-Distros z. B. mit" >&2
  echo "        'sudo apt install curl' / 'sudo dnf install curl' / 'sudo pacman -S curl' installieren." >&2
  exit 1
fi

# --- 1. .env-Dateien anlegen, falls noch nicht vorhanden ---
if [ ! -f backend/.env ]; then
  echo "==> Erzeuge backend/.env für den lokalen Testbetrieb..."
  cp backend/.env.example backend/.env
  # Zufällige Secrets statt der Platzhalter aus .env.example - für lokale
  # Tests unkritisch, aber so verhält sich das Setup von Anfang an korrekt.
  if command -v openssl >/dev/null 2>&1; then
    for VAR in JWT_ACCESS_SECRET JWT_REFRESH_SECRET CSRF_SECRET; do
      SECRET="$(openssl rand -hex 32)"
      # Portable sed-Ersetzung (funktioniert auf GNU- und BSD/macOS-sed)
      sed -i.bak "s#^${VAR}=.*#${VAR}=\"${SECRET}\"#" backend/.env && rm -f backend/.env.bak
    done
  fi
else
  echo "==> backend/.env existiert bereits - wird nicht verändert."
fi

if [ ! -f frontend/.env ] && [ -f frontend/.env.example ]; then
  cp frontend/.env.example frontend/.env
fi
echo ""

# --- 2. Postgres sicherstellen (lokale Instanz oder Docker-Container) ---
DB_READY=0
if command -v pg_isready >/dev/null 2>&1 && pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
  echo "==> Lokale PostgreSQL-Instanz auf Port 5432 gefunden - wird verwendet."
  DB_READY=1
elif (exec 3<>/dev/tcp/localhost/5432) 2>/dev/null; then
  exec 3>&- 3<&-
  echo "==> Es antwortet bereits etwas auf Port 5432 - wird als Postgres angenommen."
  DB_READY=1
fi

if [ "$DB_READY" -ne 1 ]; then
  if command -v docker >/dev/null 2>&1; then
    if docker ps -a --format '{{.Names}}' | grep -qx "dnd-creator-test-db"; then
      echo "==> Starte vorhandenen Postgres-Testcontainer neu..."
      docker start dnd-creator-test-db >/dev/null
    else
      echo "==> Kein lokales Postgres gefunden - starte einen Docker-Testcontainer..."
      docker run -d --name dnd-creator-test-db \
        -e POSTGRES_USER=postgres \
        -e POSTGRES_PASSWORD=postgres \
        -e POSTGRES_DB=dnd_creator \
        -p 5432:5432 \
        postgres:16-alpine >/dev/null
    fi
    echo "==> Warte, bis Postgres bereit ist..."
    for _ in $(seq 1 30); do
      if docker exec dnd-creator-test-db pg_isready -U postgres >/dev/null 2>&1; then
        DB_READY=1
        break
      fi
      sleep 1
    done
  fi
fi

if [ "$DB_READY" -ne 1 ]; then
  echo "FEHLER: Keine erreichbare PostgreSQL-Instanz auf Port 5432 und kein Docker verfügbar." >&2
  echo "        Entweder PostgreSQL lokal installieren/starten, Docker installieren," >&2
  echo "        oder DATABASE_URL in backend/.env auf eine bestehende Instanz zeigen lassen." >&2
  exit 1
fi
echo ""

# --- 3. Abhängigkeiten installieren (nur falls nötig) ---
if [ ! -d node_modules ]; then
  echo "==> Installiere Abhängigkeiten (npm install)..."
  npm install
  echo ""
fi

# --- 4. Datenbank-Schema + Testdaten ---
echo "==> Wende Datenbank-Migrationen an..."
npm run build --workspace @dnd/shared >/dev/null
# 'prisma migrate deploy' generiert den Prisma Client - anders als 'migrate
# dev' - NICHT automatisch mit; ohne diesen Schritt schlägt der Seed (und
# jeder DB-Zugriff) mit "did not initialize yet" fehl, sobald node_modules
# schon vorhanden war (Schritt 3 oben also übersprungen wurde) oder das
# Schema sich seit dem letzten Generate geändert hat.
(cd backend && npx prisma generate --schema prisma/schema.prisma)
(cd backend && npx prisma migrate deploy)
echo "==> Lade SRD- und Homebrew-Testdaten (Seed)..."
npm run seed --workspace backend
echo ""

# --- 5. Backend + Frontend im Dev-Modus starten ---
PIDS=()
CLEANED_UP=0
cleanup() {
  if [ "$CLEANED_UP" -eq 1 ]; then return; fi
  CLEANED_UP=1
  echo ""
  echo "==> Stoppe Backend und Frontend..."
  for PID in "${PIDS[@]:-}"; do
    kill "$PID" 2>/dev/null || true
  done
  wait 2>/dev/null || true
  echo "    Beendet. (Der Postgres-Testcontainer läuft weiter - siehe Kopfkommentar dieses Skripts.)"
}
trap cleanup EXIT INT TERM

echo "==> Starte Backend (http://localhost:4000)..."
npm run dev --workspace backend &
PIDS+=("$!")

echo "==> Starte Frontend (http://localhost:5173)..."
npm run dev --workspace frontend &
PIDS+=("$!")

echo ""
echo "==> Warte, bis das Backend bereit ist..."
for _ in $(seq 1 60); do
  if curl -fsS "http://localhost:4000/api/health" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

echo ""
echo "==> Bereit! Im Browser öffnen: http://localhost:5173"
if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "http://localhost:5173" >/dev/null 2>&1 || true
elif command -v open >/dev/null 2>&1; then
  open "http://localhost:5173" >/dev/null 2>&1 || true
fi
echo ""
echo "    Zum Beenden: Strg+C"
echo ""

wait
