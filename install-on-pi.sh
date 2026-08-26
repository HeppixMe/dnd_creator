#!/usr/bin/env bash
set -euo pipefail

# Einmalige Einrichtung des D&D Charaktercreators auf einem Raspberry Pi
# (Raspberry Pi OS, 64-bit empfohlen). Installiert Docker, legt die
# Konfiguration (.env) an und baut die Container-Images. Danach mit
# ./start-on-pi.sh starten. Kann gefahrlos erneut ausgeführt werden.

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$REPO_DIR"

echo "==> D&D Charaktercreator: Installation auf dem Raspberry Pi"
echo "    Verzeichnis: $REPO_DIR"
echo ""

if ! command -v apt-get >/dev/null 2>&1; then
  echo "FEHLER: Dieses Skript ist für Raspberry Pi OS (Debian-basiert) gedacht." >&2
  exit 1
fi

ARCH="$(uname -m)"
if [[ "$ARCH" != "aarch64" && "$ARCH" != "arm64" ]]; then
  echo "HINWEIS: Erkannte Architektur '$ARCH' (kein 64-Bit-ARM)."
  echo "         Das Setup ist für 64-Bit Raspberry Pi OS getestet;"
  echo "         auf 32-Bit (armv7) kann der Image-Build fehlschlagen oder sehr lange dauern."
  echo ""
fi

# --- 1. Docker + Compose-Plugin installieren, falls nötig ---
if ! command -v docker >/dev/null 2>&1; then
  echo "==> Docker ist nicht installiert - installiere über das offizielle Setup-Skript..."
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
  echo "    Docker installiert. Damit 'docker' auch ohne sudo funktioniert:"
  echo "    einmal ab- und wieder anmelden (oder 'newgrp docker' ausführen)."
  echo "    Dieses Skript nutzt bis dahin 'sudo docker'."
else
  echo "==> Docker ist bereits installiert ($(docker --version))"
fi

if ! sudo docker compose version >/dev/null 2>&1; then
  echo "FEHLER: 'docker compose' (Plugin) fehlt trotz vorhandenem Docker." >&2
  echo "        Bitte Docker aktualisieren: https://docs.docker.com/engine/install/debian/" >&2
  exit 1
fi
echo "    docker compose: $(sudo docker compose version --short)"
echo ""

# --- 2. .env für docker-compose erzeugen (falls noch nicht vorhanden) ---
if [ ! -f .env ]; then
  echo "==> Erzeuge .env mit zufällig generierten Secrets..."
  PI_IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
  PI_IP="${PI_IP:-localhost}"
  {
    echo "POSTGRES_USER=dnd"
    echo "POSTGRES_PASSWORD=$(openssl rand -hex 24)"
    echo "POSTGRES_DB=dnd_creator"
    echo "JWT_ACCESS_SECRET=$(openssl rand -hex 32)"
    echo "JWT_REFRESH_SECRET=$(openssl rand -hex 32)"
    echo "CSRF_SECRET=$(openssl rand -hex 32)"
    echo "CORS_ORIGIN=http://${PI_IP}:8080"
  } > .env
  chmod 600 .env
  echo "    .env erstellt (CORS_ORIGIN=http://${PI_IP}:8080)."
  echo "    Falls der Pi über eine andere Adresse/Domain erreichbar sein soll,"
  echo "    CORS_ORIGIN in .env entsprechend anpassen (danach neu starten)."
else
  echo "==> .env existiert bereits - wird nicht verändert."
fi
echo ""

# --- 3. Images bauen (Migrationen + Seed laufen automatisch beim ersten Start) ---
echo "==> Baue Docker-Images (kann auf dem Pi mehrere Minuten dauern)..."
sudo docker compose build

echo ""
echo "==> Installation abgeschlossen."
echo "    Starten mit:  ./start-on-pi.sh"
