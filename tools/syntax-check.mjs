// Syntaxpruefung ueber alles, was ausgeliefert wird.
//
// Der Deploy-Workflow prueft bisher nur `js/*.js` - `sw.js` an der Wurzel und
// die Testdateien fielen durch das Raster. Ein Tippfehler im Service Worker
// haette also unbemerkt auf den Server gehen koennen.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// vendor/ ist fremder Code (pdf-lib, pdf.js) und wird nicht mitgeprueft:
// er ist minifiziert und aendert sich nur beim Aktualisieren.
const AUSNAHMEN = [/^vendor\//, /^node_modules\//, /^tests\/\.ausgabe\//];

function sammle(rel) {
  const abs = path.join(REPO, rel);
  if (AUSNAHMEN.some((r) => r.test(rel))) return [];
  const stat = fs.statSync(abs);
  if (stat.isDirectory()) {
    return fs.readdirSync(abs).flatMap((n) => sammle(path.join(rel, n)));
  }
  return /\.(js|mjs)$/.test(rel) ? [rel] : [];
}

const dateien = [...sammle("js"), ...sammle("tools"), ...sammle("tests"), "sw.js"]
  .filter((f, i, a) => a.indexOf(f) === i)
  .filter((f) => fs.existsSync(path.join(REPO, f)));

let fehler = 0;
for (const f of dateien) {
  try {
    // Module brauchen --input-type=module, sonst stolpert `node --check`
    // ueber `import`. Die Browser-Dateien sind klassische Skripte.
    execFileSync(process.execPath, ["--check", path.join(REPO, f)], { stdio: "pipe" });
  } catch (e) {
    fehler++;
    console.error(`✗ ${f}\n${String(e.stderr || e.message).trim()}`);
  }
}
console.log(`${dateien.length} Dateien geprüft, ${fehler} mit Fehlern.`);
process.exit(fehler ? 1 : 0);
