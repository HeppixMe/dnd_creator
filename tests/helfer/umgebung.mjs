// Wo liegt was - eine Stelle für alle Suiten.
//
// Die Suiten liefen ursprünglich aus einem Arbeitsverzeichnis ausserhalb des
// Repositorys und hatten deshalb absolute Pfade eingebaut. Damit sie in der CI
// laufen, leiten sie alles hier ab: das Repository aus dem eigenen Ort, die
// Adressen aus Umgebungsvariablen (die der Runner setzt).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const hier = path.dirname(fileURLToPath(import.meta.url));

/** Wurzel des Repositorys (tests/helfer -> zwei Ebenen hoch). */
export const REPO = path.resolve(hier, "..", "..");

/** Statischer Server (python3 -m http.server), von tests/run.mjs gestartet. */
export const BASE = process.env.DND_BASE || "http://127.0.0.1:8933";

/** PHP-Server für die Konto- und Abgleich-Suiten. */
export const PHP_BASE = process.env.DND_PHP_BASE || "http://127.0.0.1:8934";

/** Ablage für Bildschirmfotos - liegt in .gitignore. */
export const OUT = process.env.DND_OUT || path.join(REPO, "tests", ".ausgabe");
fs.mkdirSync(OUT, { recursive: true });

/** Pfad für ein Bildschirmfoto in der Ablage. */
export const shot = (name) => path.join(OUT, name);

/** Startoptionen für den Browser.
 *
 * In der Entwicklungsumgebung liegt Chromium unter /opt/pw-browsers; in der
 * CI installiert `playwright install` ihn nach ~/.cache/ms-playwright. Die
 * Suiten hatten den ersten Pfad fest eingebaut - auf dem Runner scheiterte
 * damit JEDE Browser-Suite gleich beim Start, noch vor der ersten Prüfung.
 * Gibt es den Pfad nicht, sucht Playwright seinen eigenen Browser.
 */
const EIGENER_BROWSER = process.env.DND_CHROMIUM || "/opt/pw-browsers/chromium";
export const BROWSER = fs.existsSync(EIGENER_BROWSER)
  ? { executablePath: EIGENER_BROWSER }
  : {};

/** Eine Datei aus dem Repository lesen. */
export const repoFile = (rel) => fs.readFileSync(path.join(REPO, rel), "utf8");
