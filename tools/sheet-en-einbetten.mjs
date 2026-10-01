// Bettet die englische Bogenvorlage als Base64 in js/sheet-template-en.js ein.
//
// Warum eingebettet und nicht per fetch(): die App soll auch direkt per
// file:// funktionieren, und dort scheitert fetch() an CORS. Genau wie bei der
// deutschen Vorlage (js/sheet-template.js).
//
// Aufruf:  node tools/sheet-en-einbetten.mjs <pfad/zur/EN_Character_Sheet.pdf>
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const quelle = process.argv[2];
if (!quelle) { console.error("Aufruf: node tools/sheet-en-einbetten.mjs <PDF>"); process.exit(1); }

const bytes = fs.readFileSync(quelle);
const b64 = bytes.toString("base64");

const kopf = `// Englische Bogenvorlage (EN_Character_Sheet.pdf), Base64.
//
// ERZEUGT - nicht von Hand bearbeiten:
//   node tools/sheet-en-einbetten.mjs <pfad/zur/EN_Character_Sheet.pdf>
//
// Das ist der klassische, ausfuellbare Charakterbogen (drei Seiten, 334
// Formularfelder). Seine Feldnamen sind ANDERE als die der deutschen Vorlage
// und sein Aufbau unterscheidet sich (drei Waffenzeilen statt sechs,
// Zauberlisten nach Grad statt 30 freier Zeilen). Die Zuordnung dazu steht in
// js/sheet-fields-en.js, das Befuellen in js/sheet-pdf.js.
//
// Wird von js/sheet-pdf.js bei Bedarf nachgeladen (lazy) - auf Deutsch
// kostet die Datei damit nichts.
window.DND_SHEET_TEMPLATE_EN = "`;

fs.writeFileSync(path.join(REPO, "js/sheet-template-en.js"), kopf + b64 + '";\n');
console.log("js/sheet-template-en.js:", (bytes.length / 1024).toFixed(0), "KB PDF ->",
  ((kopf.length + b64.length) / 1024).toFixed(0), "KB JS");
