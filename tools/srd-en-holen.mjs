// Holt die amtlichen englischen Namen und Texte des SRD 5.1 und schreibt sie
// als Nachschlagetabelle nach js/i18n-srd-en.js.
//
// Quelle: die offene SRD-5.1-Schnittstelle dnd5eapi.co. Das SRD 5.1 steht
// unter CC-BY-4.0 und ist damit woertlich nutzbar - genau deshalb wird hier
// abgeholt statt uebersetzt: die englischen Begriffe sollen die amtlichen
// sein und nicht meine Rueckuebersetzung aus dem Deutschen.
//
// Aufruf:  node tools/srd-en-holen.mjs
// Das Ergebnis wird eingecheckt; der Aufruf ist nur noetig, wenn sich der
// Datenbestand aendert.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HIER, "..");
const API = "https://www.dnd5eapi.co/api/2014";
const CACHE = path.join(REPO, ".srd-cache");
fs.mkdirSync(CACHE, { recursive: true });

// Jede Antwort landet auf der Platte: der Lauf holt rund 1300 Einzelseiten,
// und ein Abbruch soll nicht alles noch einmal ziehen.
async function hol(pfad) {
  const datei = path.join(CACHE, pfad.replace(/\//g, "_") + ".json");
  if (fs.existsSync(datei)) return JSON.parse(fs.readFileSync(datei, "utf8"));
  for (let versuch = 0; versuch < 4; versuch++) {
    try {
      const r = await fetch(API + pfad);
      if (!r.ok) throw new Error(r.status + " " + pfad);
      const j = await r.json();
      fs.writeFileSync(datei, JSON.stringify(j));
      return j;
    } catch (e) {
      if (versuch === 3) throw e;
      await new Promise((f) => setTimeout(f, 500 * (versuch + 1)));
    }
  }
}

const absatz = (d) => (Array.isArray(d) ? d.filter((x) => typeof x === "string").join("\n\n") : (d || ""));

async function sammle(resource) {
  const liste = await hol("/" + resource);
  const out = [];
  let n = 0;
  for (const eintrag of liste.results) {
    const voll = await hol("/" + resource + "/" + eintrag.index);
    out.push({ index: eintrag.index, name: voll.name || eintrag.name, desc: absatz(voll.desc) });
    if (++n % 50 === 0) process.stderr.write(`  ${resource}: ${n}/${liste.results.length}\n`);
  }
  console.error(`${resource}: ${out.length}`);
  return out;
}

const spells = await sammle("spells");
const equipment = await sammle("equipment");
const magicItems = await sammle("magic-items");
const classes = await sammle("classes");
const races = await sammle("races");
const subraces = await sammle("subraces");
const backgrounds = await sammle("backgrounds");
const subclasses = await sammle("subclasses");
// Merkmale: die Schnittstelle liefert zu jedem Klassenmerkmal Klasse, Stufe,
// Namen und Regeltext. Daraus entsteht in srd-en-bauen.mjs die Tabelle
// deutscher Merkmalsname -> englischer Name und Text; zugeordnet wird ueber
// Klasse und Stufe, nicht ueber den Namen (den gibt es ja nur deutsch).
async function sammleMerkmale() {
  const liste = await hol("/features");
  const out = [];
  let n = 0;
  for (const e of liste.results) {
    const v = await hol("/features/" + e.index);
    out.push({
      index: e.index, name: v.name || e.name, desc: absatz(v.desc),
      klasse: v.class?.index || null, unterklasse: v.subclass?.index || null, stufe: v.level ?? null,
    });
    if (++n % 100 === 0) process.stderr.write(`  features: ${n}/${liste.results.length}\n`);
  }
  console.error("features: " + out.length);
  return out;
}
const features = await sammleMerkmale();
const traits = await sammle("traits");
const ruleSections = await sammle("rules");
const monsterListe = (await hol("/monsters")).results.map((r) => ({ index: r.index, name: r.name, desc: "" }));
console.error("monsters: " + monsterListe.length);

// Die kleinen Vokabulare - sie tragen die Begriffe, auf die es am meisten
// ankommt (Fertigkeiten, Zustaende, Schadensarten ...).
const vokabular = {};
for (const r of ["skills", "conditions", "damage-types", "magic-schools", "ability-scores",
                 "weapon-properties", "alignments", "languages", "equipment-categories"]) {
  const liste = await hol("/" + r);
  vokabular[r] = [];
  for (const e of liste.results) {
    const voll = await hol("/" + r + "/" + e.index);
    vokabular[r].push({ index: e.index, name: voll.name || e.name, desc: absatz(voll.desc) });
  }
  console.error(`${r}: ${vokabular[r].length}`);
}

fs.writeFileSync(path.join(CACHE, "gesammelt.json"), JSON.stringify({
  spells, equipment, magicItems, classes, races, subraces, backgrounds,
  subclasses, features, traits, ruleSections,
  monsters: monsterListe, vokabular,
}, null, 1));
console.error("\nGesammelt in .srd-cache/gesammelt.json");
