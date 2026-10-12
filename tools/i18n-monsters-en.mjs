// Baut die englischen Statblock-Werte der Monster nach js/i18n-monsters-en.js.
//
// Warum eine eigene Datei: js/i18n-srd-en.js traegt Name und Beschreibung
// jedes Eintrags. Der Statblock zeigt aber mehr - Typ, Gesinnung, den Zusatz
// zur Ruestungsklasse, die Trefferwuerfel, die Sinne und die Sprachen. Die
// standen in englischer Oberflaeche weiter deutsch da, teils halb uebersetzt:
// "Senses: Darkvision 60 ft., Blindsicht 3 m, passive Wahrnehmung 14".
//
// Quelle ist die offene SRD-5.1-Schnittstelle (CC-BY-4.0), zwischengespeichert
// in .srd-cache/. Von dort kommt der amtliche Wortlaut - "chaotic evil",
// "natural armor", "5d8", "blindsight 10 ft." - statt einer Rueckuebersetzung.
//
// Die Reihenfolge der Sinne uebernimmt die deutsche Fassung: dort steht die
// Dunkelsicht zuerst, die Schnittstelle sortiert alphabetisch. So zeigen
// beide Sprachen dieselbe Zeile in derselben Ordnung.
//
// Was die Schnittstelle nicht kennt, steht in
// tools/i18n-monsters-handarbeit.json. Die Gestaltwandler-Formen gehoeren
// nicht dazu: die kennt sie, nur unter einem anderen Index.
//
// Voraussetzung: .srd-cache/ ist gefuellt (node tools/srd-en-holen.mjs) und
// enthaelt die Monsterseiten. Der Ordner ist nicht eingecheckt; das Ergebnis
// js/i18n-monsters-en.js schon.
//
// Der Lauf bricht ab, wenn ein Wert keine Uebersetzung findet, und schreibt
// die offene Liste nach tools/i18n-monsters-offen.json.
//
// Aufruf:  node tools/i18n-monsters-en.mjs
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HIER, "..");
const CACHE = path.join(REPO, ".srd-cache");

// --------------------------------------------------------- Datenbestand
// Die Datendateien sind Browserskripte, die window.DND_DATA an Ort und Stelle
// erweitern - in genau der Reihenfolge, in der index.html sie laedt.
function ladeDaten() {
  const html = fs.readFileSync(path.join(REPO, "index.html"), "utf8");
  const dateien = [...new Set(html.match(/js\/[a-z0-9-]+\.js/g) || [])]
    .filter((f) => /^js\/data/.test(f));
  const sandkasten = { window: {}, console };
  sandkasten.self = sandkasten.window;
  const kontext = vm.createContext(sandkasten);
  for (const f of dateien) {
    try { vm.runInContext(fs.readFileSync(path.join(REPO, f), "utf8"), kontext, { filename: f }); }
    catch { /* Dateien, die den Browser brauchen, bleiben aussen vor */ }
  }
  return sandkasten.window.DND_DATA;
}

function lies(index) {
  const datei = path.join(CACHE, "_monsters_" + index + ".json");
  return fs.existsSync(datei) ? JSON.parse(fs.readFileSync(datei, "utf8")) : null;
}
// Die Gestaltwandler-Formen heissen bei uns "...-form", in der Schnittstelle
// ohne das Suffix ("srd-monster-vampire-bat-form" -> "vampire-bat"). Deshalb
// wird beides probiert, statt die 18 Eintraege von Hand nachzutragen.
function srdMonster(slug) {
  const index = slug.replace(/^srd-monster-/, "");
  return lies(index) || lies(index.replace(/-form$/, ""));
}

// ------------------------------------------------------------ Wortschatz
// Unsere Sinnesbegriffe -> die Schluessel der Schnittstelle.
const SINN = {
  "Dunkelsicht": "darkvision",
  "Blindsicht": "blindsight",
  "Wahre Sicht": "truesight",
  "Erschütterungssinn": "tremorsense",
  "passive Wahrnehmung": "passive_perception",
};
// So nennt der Statblock sie auf Englisch.
const SINN_EN = {
  darkvision: "Darkvision", blindsight: "Blindsight", truesight: "Truesight",
  tremorsense: "Tremorsense", passive_perception: "passive Perception",
};
// Der Zusatz zur Ruestungsklasse: die Schnittstelle fuehrt ihn als Typ.
const RK_EN = { dex: "Dexterity", natural: "natural armor", armor: "armor", spell: "spell", condition: "condition" };

// Unsere Blocklisten und ihre Namen in der Schnittstelle.
const BLOCKFELDER = [["specialAbilities", "special_abilities"], ["actions", "actions"],
  ["legendaryActions", "legendary_actions"], ["reactions", "reactions"]];
// Die Schnittstelle gibt manche Regeltexte als Liste von Absätzen.
const absatz = (d) => (Array.isArray(d) ? d.filter((x) => typeof x === "string").join("\n\n") : (d || ""));

const HAND = JSON.parse(fs.readFileSync(path.join(HIER, "i18n-monsters-handarbeit.json"), "utf8"));

const D = ladeDaten();
const felder = {};
const offen = [];
let geprueft = 0;
const abweichung = [];

for (const m of D.monsters || []) {
  const slug = m.slug || m.id;
  const srd = /^srd-monster-/.test(slug) ? srdMonster(slug) : null;
  const hand = HAND.monster[slug] || {};
  const ziel = {};

  // --- Typ und Gesinnung: wortwoertlich aus der Quelle ---------------------
  if (m.type) {
    const en = hand.type ?? srd?.type;
    if (en) ziel.type = en; else offen.push({ slug, feld: "type", wert: m.type });
  }
  if (m.alignment) {
    const en = hand.alignment ?? srd?.alignment;
    if (en) ziel.alignment = en; else offen.push({ slug, feld: "alignment", wert: m.alignment });
  }
  if (m.languages) {
    // Die Schnittstelle liefert "" fuer sprachlose Monster - das ist eine
    // Angabe, keine Luecke, deshalb `!= null` statt `??`.
    const en = hand.languages != null ? hand.languages : srd?.languages;
    if (en != null) ziel.languages = en || "–";
    else offen.push({ slug, feld: "languages", wert: m.languages });
  }
  // --- Trefferwuerfel: "5W8" -> "5d8", gegen die Quelle geprueft ----------
  if (m.hitDice) {
    const en = String(m.hitDice).replace(/W/g, "d");
    ziel.hitDice = en;
    if (srd?.hit_dice) {
      geprueft++;
      if (srd.hit_dice !== en) abweichung.push({ slug, feld: "hitDice", unser: en, srd: srd.hit_dice });
    }
  }
  // --- Zusatz zur Ruestungsklasse ----------------------------------------
  if (m.armorClassDetail) {
    const en = hand.armorClassDetail ?? (srd?.armor_class?.[0]?.type ? RK_EN[srd.armor_class[0].type] : null);
    if (en) ziel.armorClassDetail = en;
    else offen.push({ slug, feld: "armorClassDetail", wert: m.armorClassDetail });
  }
  // --- Sinne: unsere Reihenfolge, amtliche Werte --------------------------
  if (m.senses) {
    if (hand.senses != null) ziel.senses = hand.senses;
    else {
      const teile = String(m.senses).split(/,\s*/);
      const en = teile.map((t) => {
        const g = /^(Dunkelsicht|Blindsicht|Wahre Sicht|Erschütterungssinn|passive Wahrnehmung)\s*(.*)$/.exec(t.trim());
        if (!g) return null;
        const schluessel = SINN[g[1]];
        const wert = srd?.senses?.[schluessel];
        if (wert == null) return null;
        return `${SINN_EN[schluessel]} ${wert}`;
      });
      if (en.some((x) => x == null)) offen.push({ slug, feld: "senses", wert: m.senses });
      else ziel.senses = en.join(", ");
    }
  }
  // --- Fähigkeiten, Aktionen, Reaktionen ----------------------------------
  // Name und Regeltext jedes Blocks. Zugeordnet wird über die Stelle in der
  // Liste, nicht über den Namen - den gibt es bei uns ja nur deutsch. Das
  // trägt nur, solange beide Listen gleich lang sind; wo sie es nicht sind,
  // bleibt der Block deutsch und wird gemeldet.
  const bloecke = {};
  for (const [unser, amtlich] of BLOCKFELDER) {
    const a = m[unser];
    if (!Array.isArray(a) || !a.length) continue;
    const hand = HAND.monster[slug]?.[unser];
    if (hand) { bloecke[unser] = hand; continue; }
    const b = srd?.[amtlich];
    if (!Array.isArray(b) || b.length !== a.length) {
      offen.push({ slug, feld: unser, wert: `${a.length} Blöcke, SRD ${b ? b.length : "keine"}` });
      continue;
    }
    bloecke[unser] = b.map((x) => ({ n: x.name || "", d: absatz(x.desc) }));
  }
  if (Object.keys(bloecke).length) ziel.bloecke = bloecke;

  if (Object.keys(ziel).length) felder[slug] = ziel;
}

console.error(`Monster: ${(D.monsters || []).length}, mit englischen Werten: ${Object.keys(felder).length}`);
console.error(`Trefferwuerfel gegen den SRD-Vorrat geprueft: ${geprueft}, Abweichungen: ${abweichung.length}`);
for (const a of abweichung.slice(0, 15)) console.error(`  ${a.slug}: unser "${a.unser}", SRD "${a.srd}"`);

if (offen.length || abweichung.length) {
  const einmalig = [...new Map(offen.map((o) => [o.slug + "|" + o.feld, o])).values()];
  fs.writeFileSync(path.join(HIER, "i18n-monsters-offen.json"),
    JSON.stringify({ offen: einmalig, abweichung }, null, 1));
  const nachFeld = {};
  for (const o of einmalig) nachFeld[o.feld] = (nachFeld[o.feld] || 0) + 1;
  console.error(`\nOhne Uebersetzung: ${einmalig.length}`);
  for (const [f, n] of Object.entries(nachFeld).sort((a, b) => b[1] - a[1])) console.error(`  ${f}: ${n}`);
  console.error("Liste: tools/i18n-monsters-offen.json");
  process.exit(1);
}
fs.rmSync(path.join(HIER, "i18n-monsters-offen.json"), { force: true });

const kopf = `// Englische Statblock-Werte der Monster. AUTOMATISCH ERZEUGT - nicht von
// Hand aendern. Quelle: tools/i18n-monsters-en.mjs (SRD 5.1 unter CC-BY-4.0,
// eigene Arbeit fuer die Gestaltwandler-Formen und Homebrew).
// Neu bauen:  node tools/i18n-monsters-en.mjs
`;
const zeilen = Object.keys(felder).sort().map((s) => `${JSON.stringify(s)}:${JSON.stringify(felder[s])}`);
fs.writeFileSync(path.join(REPO, "js/i18n-monsters-en.js"),
  `${kopf}window.DND_MONSTERS_EN = { felder: {\n${zeilen.join(",\n")}\n} };\n`);
console.error(`js/i18n-monsters-en.js geschrieben (${zeilen.length} Monster).`);
