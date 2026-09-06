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

/** Eine Datei aus dem Repository lesen. */
export const repoFile = (rel) => fs.readFileSync(path.join(REPO, rel), "utf8");
