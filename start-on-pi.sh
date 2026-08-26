#!/usr/bin/env bash
set -euo pipefail

# Startet den D&D Charaktercreator auf dem Raspberry Pi (Postgres, Backend,
# Frontend als Docker-Container). Voraussetzung: ./install-on-pi.sh wurde
# einmal ausgeführt. Kann gefahrlos erneut ausgeführt werden - läuft der
# Stack schon, wird er nur aktualisiert/neu gestartet.

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$REPO_DIR"

if [ ! -f .env ]; then
  echo "FEHLER: .env fehlt. Zuerst ./install-on-pi.sh ausführen." >&2
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "FEHLER: Docker ist nicht installiert. Zuerst ./install-on-pi.sh ausführen." >&2
  exit 1
fi

echo "==> Starte D&D Charaktercreator..."
sudo docker compose up -d --remove-orphans

echo "==> Warte, bis das Backend bereit ist..."
READY=0
for _ in $(seq 1 60); do
  if curl -fsS "http://localhost:8080/api/health" >/dev/null 2>&1; then
    READY=1
    break
  fi
  sleep 2
done

PI_IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
PI_IP="${PI_IP:-localhost}"

echo ""
if [ "$READY" -eq 1 ]; then
  echo "==> Läuft! Im Browser öffnen:"
  echo "    http://${PI_IP}:8080"
  echo "    (auf dem Pi selbst auch: http://localhost:8080)"
else
  echo "==> Container gestartet, aber das Backend antwortet noch nicht."
  echo "    Status/Logs prüfen: sudo docker compose ps"
  echo "                        sudo docker compose logs -f"
fi
echo ""
echo "    Stoppen:        sudo docker compose down"
echo "    Logs live:      sudo docker compose logs -f"
echo "    Status:         sudo docker compose ps"
