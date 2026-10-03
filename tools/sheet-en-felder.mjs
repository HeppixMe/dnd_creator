// Erzeugt js/sheet-fields-en.js: die Feldzuordnung für den englischen Bogen.
//
// Die 1:1-Namen stehen von Hand in tools/sheet-en-zuordnung.json. Alles, was
// sich aus der Lage der Felder ableiten lässt, wird hier AUS DEM PDF gelesen
// statt abgetippt:
//   * welcher Haken neben welcher Fertigkeit und welchem Rettungswurf sitzt,
//   * welche Zauberzeilen zu welchem Grad gehören (der Bogen hat Spalten je
//     Grad, keine 30 freien Zeilen wie die deutsche Vorlage),
//   * welcher Kreis zu welcher Zauberzeile gehört ("vorbereitet"),
//   * die Kästchen der Todesrettungswürfe.
// Jeder Name aus der Handarbeit wird gegen die Vorlage geprüft - ein Tippfehler
// fällt hier auf und nicht erst im fertigen PDF.
//
// Aufruf:  node tools/sheet-en-felder.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument } from "pdf-lib";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const zuordnung = JSON.parse(fs.readFileSync(path.join(REPO, "tools/sheet-en-zuordnung.json"), "utf8"));
delete zuordnung._hinweis;

// Vorlage aus js/sheet-template-en.js
const quelle = fs.readFileSync(path.join(REPO, "js/sheet-template-en.js"), "utf8");
const b64 = /window\.DND_SHEET_TEMPLATE_EN = "([^"]+)"/.exec(quelle)?.[1];
if (!b64) { console.error("Keine Vorlage in js/sheet-template-en.js"); process.exit(1); }

const doc = await PDFDocument.load(Buffer.from(b64, "base64"));
const seiten = doc.getPages();
const form = doc.getForm();

// Alle Widgets mit Seite und Lage.
const widgets = [];
for (const f of form.getFields()) {
  const typ = f.constructor.name.replace("PDF", "").replace("Field", "");
  for (const w of f.acroField.getWidgets()) {
    const r = w.getRectangle();
    let s = -1;
    seiten.forEach((p, i) => { if (p.ref === w.P()) s = i; });
    widgets.push({ n: f.getName(), typ, s, x: Math.round(r.x), y: Math.round(r.y) });
  }
}
const namen = new Set(widgets.map((w) => w.n));
const fehler = [];
const pruefe = (name, wo) => { if (name && !namen.has(name)) fehler.push(`${wo}: Feld "${name}" gibt es in der Vorlage nicht`); };

for (const [de, en] of Object.entries(zuordnung.einfach)) pruefe(en, `einfach[${de}]`);
for (const [de, en] of Object.entries(zuordnung.anhaengen)) pruefe(en, `anhaengen[${de}]`);
for (const [i, z] of zuordnung.waffen.entries()) for (const k of ["name", "bonus", "schaden"]) pruefe(z[k], `waffen[${i}].${k}`);
for (const [k, v] of Object.entries(zuordnung.weiter)) if (/^[A-Z]|^[a-z]/.test(v) && namen.has(v) === false && k !== "klasseStufe") fehler.push(`weiter[${k}]: Feld "${v}" gibt es in der Vorlage nicht`);

// --- Haken neben Rettungswürfen und Fertigkeiten --------------------------
// Der Haken sitzt links vom Textfeld, auf derselben Höhe (±3 pt).
function hakenZu(textFeld) {
  const t = widgets.find((w) => w.n === textFeld && w.typ === "Text");
  if (!t) return null;
  const nah = widgets
    .filter((w) => w.typ === "CheckBox" && w.s === t.s && Math.abs(w.y - t.y) <= 3 && w.x < t.x && t.x - w.x < 30)
    .sort((a, b) => (t.x - a.x) - (t.x - b.x));
  return nah[0]?.n || null;
}
const rettung = {};
for (const [de, en] of Object.entries(zuordnung.einfach)) {
  if (!/^ST /.test(en)) continue;
  const box = hakenZu(en);
  if (!box) fehler.push(`Kein Haken neben "${en}"`);
  rettung[de] = { text: en, box };
}
const FERTIGKEITEN = ["ACROBATICS", "ANIMAL HANDLING", "ARCANA", "ATHLETICS", "DECEPTION", "HISTORY",
  "INSIGHT", "INTIMIDATE", "INVESTIGATION", "MEDICINE", "NATURE", "PERCEPTION", "PERFORMANCE",
  "PERSUASION", "RELIGION", "SLEIGHT OF HAND", "STEALTH", "SURVIVAL"];
const fertigkeit = {};
for (const de of FERTIGKEITEN) {
  const en = zuordnung.einfach[de];
  if (!en) { fehler.push(`Fertigkeit ${de} fehlt in der Zuordnung`); continue; }
  const box = hakenZu(en);
  if (!box) fehler.push(`Kein Haken neben "${en}"`);
  fertigkeit[de] = { text: en, box };
}

// --- Todesrettungswürfe ---------------------------------------------------
// Zwei Reihen à drei Kästchen, rechts neben der Trefferpunktebox: die obere
// Reihe sind die Erfolge, die untere die Fehlschläge.
const todReihen = widgets
  .filter((w) => w.typ === "CheckBox" && w.s === 0 && w.x > 300 && w.x < 420 && w.y > 430 && w.y < 480)
  .sort((a, b) => b.y - a.y || a.x - b.x);
const tod = { erfolg: [], fehlschlag: [] };
if (todReihen.length === 6) {
  tod.erfolg = todReihen.slice(0, 3).map((w) => w.n);
  tod.fehlschlag = todReihen.slice(3).map((w) => w.n);
} else {
  fehler.push(`Todesrettungswürfe: ${todReihen.length} Kästchen gefunden, 6 erwartet`);
}

// --- Zauberplätze ---------------------------------------------------------
// "SlotsTotal 19" ... "SlotsTotal 27" sind die Grade 1 bis 9.
const plaetze = {};
for (let lvl = 1; lvl <= 9; lvl++) {
  const total = `SlotsTotal ${18 + lvl}`;
  const rest = `SlotsRemaining ${18 + lvl}`;
  pruefe(total, "plaetze");
  pruefe(rest, "plaetze");
  plaetze[lvl] = { total, rest };
}

// --- Zauberzeilen je Grad -------------------------------------------------
// Seite 3 hat drei Spalten; in jeder stehen die Grade untereinander. Ein
// Zauberfeld gehört zu dem Grad, dessen "SlotsTotal"-Kopf direkt darüber
// steht; was über dem ersten Kopf steht, sind die Zaubertricks.
const spalte = (x) => (x < 200 ? 0 : x < 380 ? 1 : 2);
const koepfe = [];
for (let lvl = 1; lvl <= 9; lvl++) {
  const w = widgets.find((x) => x.n === plaetze[lvl].total);
  koepfe.push({ lvl, sp: spalte(w.x), y: w.y });
}
const gradVon = (w) => {
  const oben = koepfe.filter((k) => k.sp === spalte(w.x) && k.y > w.y - 2).sort((a, b) => a.y - b.y);
  return oben.length ? oben[0].lvl : 0;
};
const zauber = {};
for (const w of widgets.filter((x) => x.s === 2 && x.typ === "Text" && /^Spells /.test(x.n))) {
  const g = gradVon(w);
  (zauber[g] = zauber[g] || []).push(w);
}
// Kreis "vorbereitet": der Haken links neben der Zeile.
const zauberFelder = {};
for (const g of Object.keys(zauber)) {
  zauberFelder[g] = zauber[g]
    .sort((a, b) => b.y - a.y)
    .map((w) => {
      const kreis = widgets
        .filter((k) => k.typ === "CheckBox" && k.s === 2 && Math.abs(k.y - w.y) <= 4 && k.x < w.x && w.x - k.x < 25)
        .sort((a, b) => (w.x - a.x) - (w.x - b.x))[0];
      return kreis ? { name: w.n, box: kreis.n } : { name: w.n };
    });
}
// Plausibilitätsprüfung statt fester Zahlen: der Bogen hat je Grad zwischen
// 7 und 13 Zeilen, und bei Grad 1 fehlt in dieser Vorlage dem letzten Strich
// das Formularfeld (12 statt 13) - das ist eine Eigenschaft der Datei, kein
// Fehler der Zuordnung. Was zählt: jeder Grad hat Zeilen, und zusammen sind
// es rund hundert.
let zeilenGesamt = 0;
for (let g = 0; g <= 9; g++) {
  const ist = (zauberFelder[g] || []).length;
  zeilenGesamt += ist;
  if (ist < 6 || ist > 13) fehler.push(`Zauberzeilen Grad ${g}: ${ist} - erwartet zwischen 6 und 13`);
}
if (zeilenGesamt < 95) fehler.push(`Zauberzeilen zusammen: ${zeilenGesamt} - erwartet mindestens 95`);

if (fehler.length) {
  console.error("FEHLER in der Zuordnung:");
  for (const f of fehler) console.error("  " + f);
  process.exit(1);
}

const ergebnis = {
  einfach: zuordnung.einfach,
  anhaengen: zuordnung.anhaengen,
  waffen: zuordnung.waffen,
  weiter: zuordnung.weiter,
  rettung, fertigkeit, tod, plaetze, zauber: zauberFelder,
};
const kopf = `// Feldzuordnung für den englischen Charakterbogen.
//
// ERZEUGT - nicht von Hand bearbeiten:
//   node tools/sheet-en-felder.mjs
// Die 1:1-Namen stehen in tools/sheet-en-zuordnung.json, alles Übrige liest
// das Werkzeug aus der Vorlage (welcher Haken neben welcher Fertigkeit sitzt,
// welche Zauberzeile zu welchem Grad gehört ...).
//
// Links steht immer der KANONISCHE Name - so heißt das Feld in der deutschen
// Vorlage, und so setzt js/sheet-pdf.js es. Rechts das Feld des englischen
// Bogens.
window.DND_SHEET_FIELDS_EN = `;
fs.writeFileSync(path.join(REPO, "js/sheet-fields-en.js"), kopf + JSON.stringify(ergebnis, null, 1) + ";\n");
console.log("js/sheet-fields-en.js geschrieben.",
  "Fertigkeiten:", Object.keys(fertigkeit).length,
  "| Rettungswürfe:", Object.keys(rettung).length,
  "| Zauberzeilen:", Object.values(zauberFelder).reduce((n, a) => n + a.length, 0),
  "| davon mit Kreis:", Object.values(zauberFelder).flat().filter((z) => z.box).length);
