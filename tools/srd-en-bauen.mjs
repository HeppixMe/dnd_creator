// Baut aus dem abgeholten SRD-Bestand (.srd-cache/gesammelt.json) die
// Nachschlagetabelle js/i18n-srd-en.js: unser Slug -> amtlicher englischer
// Name und Text. Was sich nicht zuordnen laesst, wird am Ende aufgelistet
// und von Hand in tools/srd-en-handarbeit.json ergaenzt.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HIER, "..");
const srd = JSON.parse(fs.readFileSync(path.join(REPO, ".srd-cache/gesammelt.json"), "utf8"));
const handarbeitPfad = path.join(HIER, "srd-en-handarbeit.json");
const handarbeit = fs.existsSync(handarbeitPfad) ? JSON.parse(fs.readFileSync(handarbeitPfad, "utf8")) : {};
// Homebrew kennt die SRD-Schnittstelle nicht - Namen und Texte dafuer stehen
// von Hand in tools/i18n-homebrew-*.json (Form: slug -> { n, d }). Dort
// stehen auch die Unterklassen, weil deren Slugs bei uns anders heissen als
// die Indizes der Schnittstelle.
//
// Dieselbe Form haben die tools/i18n-buecher-*.json: die aus PHB, Xanathar
// und Tasha uebernommenen Eintraege. Die kennt die Schnittstelle ebenfalls
// nicht, und ihre Prosa ist - wie im Deutschen - eigene Arbeit; uebernommen
// sind nur Name, Grad und Mechanik.
const hb = {};
for (const f of fs.readdirSync(HIER).filter((f) => /^i18n-(homebrew|buecher).*\.json$/.test(f)).sort()) {
  Object.assign(hb, JSON.parse(fs.readFileSync(path.join(HIER, f), "utf8")));
}
delete hb._hinweis;

// Den Datenbestand so laden, wie die Seite ihn laedt: die Overlay-Dateien
// ergaenzen Voelker, Klassen und Hintergruende, die in data.js fehlen.
// Reihenfolge wie in index.html.
const DATEIEN = ["data", "data-srd-extra", "data-classes-extra", "data-classes-homebrew",
  "data-srd-missing", "data-races-extra", "data-races-homebrew", "data-races-buecher", "data-rules-text", "data-feats", "data-feats-buecher",
  "data-spells-extra", "data-spells-extra2", "data-spells-buecher", "data-klassen-buecher", "data-backgrounds-extra",
  "data-backgrounds-persona", "data-spell-mechanics", "data-spell-materials",
  "data-spell-dauer-de", "data-spell-reichweiten-de", "data-features-extra", "data-spell-names-de",
  "data-monster-names-de", "data-item-names-de", "data-monster-actions-de",
  "data-items-extra", "data-magic-stats", "data-units"];
global.window = {};
for (const name of DATEIEN) {
  const quelle = fs.readFileSync(path.join(REPO, "js", name + ".js"), "utf8");
  // Die Dateien erwarten `window` und manchmal `document`; letzteres fragen
  // sie selbst ab, bevor sie es benutzen.
  new Function("window", "document", quelle)(global.window, undefined);
}
const D = global.window.DND_DATA;

const nachIndex = (liste) => new Map(liste.map((x) => [x.index, x]));
const spells = nachIndex(srd.spells);
const items = new Map([...nachIndex(srd.equipment), ...nachIndex(srd.magicItems)]);
const monsters = nachIndex(srd.monsters);
const classes = nachIndex(srd.classes);
const races = new Map([...nachIndex(srd.races), ...nachIndex(srd.subraces)]);

// Unsere Volks-Slugs folgen "volk-untervolk", die Schnittstelle fuehrt
// Untervoelker als eigene Eintraege mit anderem Namen.
const VOLK = {
  "human": "human", "dragonborn": "dragonborn", "tiefling": "tiefling",
  "half-elf": "half-elf", "half-orc": "half-orc",
  "elf": "elf", "dwarf": "dwarf", "halfling": "halfling", "gnome": "gnome",
  "elf-high": "high-elf", "elf-wood": "wood-elf", "elf-drow": "dark-elf",
  "dwarf-hill": "hill-dwarf", "dwarf-mountain": "mountain-dwarf",
  "halfling-lightfoot": "lightfoot-halfling", "halfling-stout": "stout-halfling",
  "gnome-rock": "rock-gnome", "gnome-forest": "forest-gnome",
};

const PRAEFIXE = ["weapon-", "armor-", "gear-", "magic-", "tool-", "pack-", "item-", "monster-"];
const kandidaten = (slug) => {
  const r = slug.replace(/^srd-/, "");
  const out = [r];
  for (const p of PRAEFIXE) if (r.startsWith(p)) out.push(r.slice(p.length));
  // "plus1" schreibt die Schnittstelle als ", +1" im Namen.
  for (const v of [...out]) if (/plus\d$/.test(v)) out.push(v.replace(/-?plus(\d)$/, "-$1"));
  return out;
};

// Zweiter Weg: ueber den normalisierten NAMEN. Die Schnittstelle vergibt
// ihre Indizes nicht immer so, wie der Name es nahelegt ("Potion of Acid
// Resistance" liegt nicht unter potion-of-acid-resistance), der Name selbst
// ist aber eindeutig.
const normName = (n) => String(n).toLowerCase()
  .replace(/[,'"()]/g, "")
  .replace(/\+/g, "")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "");
const nachName = (liste) => {
  const m = new Map();
  for (const x of liste) { const k = normName(x.name); if (!m.has(k)) m.set(k, x); }
  return m;
};

// Letzter Weg: aus dem Slug. Unsere Slugs tragen den englischen Namen -
// "phb-blade-ward" ist Blade Ward. Das gilt fuer PHB-/XGE-/TCE-Eintraege,
// die das SRD nicht kennt, und fuer unsere eigenen Ausruestungsstuecke.
// Was dabei danebenlaege (Genitive, Eigennamen), steht in
// tools/srd-en-handarbeit.json.
const KLEIN = new Set(["of", "the", "a", "an", "and", "or", "in", "on", "to", "from", "with", "at", "by", "for"]);
const ausSlug = (slug, praefixe = []) => {
  let r = slug.replace(/^(srd|phb|xge|tce)-/, "");
  for (const p of praefixe) if (r.startsWith(p)) { r = r.slice(p.length); break; }
  return r.split("-").map((w, i) => (i > 0 && KLEIN.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");
};

const tabelle = {};
const offen = [];
// Aus dem Slug abgeleitet statt von der Schnittstelle geholt - wird am Ende
// zum Gegenlesen ausgegeben.
const abgeleitet = [];
const nimm = (slug, treffer) => {
  if (!treffer) return false;
  tabelle[slug] = treffer.desc ? { n: treffer.name, d: treffer.desc } : { n: treffer.name };
  return true;
};

function zuordnen(liste, finde, art, namensIndex, slugPraefixe = []) {
  for (const x of liste) {
    if (hb[x.slug]) { tabelle[x.slug] = hb[x.slug]; continue; }
    if (x.isHomebrew) { offen.push({ art: art + " (Homebrew)", slug: x.slug, de: x.name }); continue; }
    if (handarbeit[x.slug]) { tabelle[x.slug] = handarbeit[x.slug]; continue; }
    let treffer = null;
    for (const k of kandidaten(x.slug)) { treffer = finde(k); if (treffer) break; }
    if (!treffer && namensIndex) {
      for (const k of kandidaten(x.slug)) { treffer = namensIndex.get(normName(k)); if (treffer) break; }
    }
    if (nimm(x.slug, treffer)) continue;
    const ausDemSlug = ausSlug(x.slug, slugPraefixe);
    if (ausDemSlug) { tabelle[x.slug] = { n: ausDemSlug, q: "slug" }; abgeleitet.push({ art, slug: x.slug, en: ausDemSlug, de: x.name }); continue; }
    offen.push({ art, slug: x.slug, de: x.name });
  }
}

zuordnen(D.spells, (k) => spells.get(k), "Zauber", nachName(srd.spells));
zuordnen(D.items, (k) => items.get(k), "Gegenstand", nachName([...srd.equipment, ...srd.magicItems]),
  ["weapon-", "armor-", "gear-", "magic-", "tool-", "pack-", "item-"]);
zuordnen(D.monsters, (k) => monsters.get(k), "Monster", nachName(srd.monsters), ["monster-"]);
zuordnen(D.classes, (k) => classes.get(k), "Klasse");
zuordnen(D.races, (k) => races.get(VOLK[k] || k), "Volk");
zuordnen(D.backgrounds, (k) => srd.backgrounds.find((b) => b.index === k), "Hintergrund");
zuordnen(D.feats || [], () => null, "Talent");
// Unterklassen: eigene Slugs, eigene Tabelle.
zuordnen(D.classes.flatMap((c) => c.subclasses || []), () => null, "Unterklasse");

// Die kleinen Vokabulare als eigene Abschnitte - sie haengen nicht an einem
// Slug unseres Bestands, sondern an den Tabellen in js/rules.js.
const vok = {};
for (const [bereich, liste] of Object.entries(srd.vokabular)) {
  vok[bereich] = Object.fromEntries(liste.map((x) => [x.index, x.desc ? { n: x.name, d: x.desc } : { n: x.name }]));
}

const kopf = `// Amtliche englische Namen und Texte des SRD 5.1.
//
// ERZEUGT - nicht von Hand bearbeiten. Quelle ist die offene
// SRD-5.1-Schnittstelle dnd5eapi.co; das SRD 5.1 steht unter CC-BY-4.0 und
// ist damit woertlich nutzbar. Genau deshalb wird abgeholt statt uebersetzt:
// die englischen Begriffe sollen die amtlichen sein und nicht eine
// Rueckuebersetzung aus unserem Deutsch.
//
// Neu erzeugen:  node tools/srd-en-holen.mjs && node tools/srd-en-bauen.mjs
// Was die Schnittstelle nicht kennt (PHB-Hintergruende, Monsterformen),
// steht in tools/srd-en-handarbeit.json und wird hier mit eingebaut.
//
// Form:  slug -> { n: Name, d: Text }   (d fehlt, wo es keinen gibt)
window.DND_SRD_EN = {
  eintraege: `;
// Regeltexte (js/data-rules-text.js) kommen aus tools/i18n-regeln-bauen.mjs.
const regelnPfad = path.join(HIER, "i18n-regeln-en.json");
const regeln = fs.existsSync(regelnPfad) ? JSON.parse(fs.readFileSync(regelnPfad, "utf8")) : {};
const datei = kopf + JSON.stringify(tabelle, null, 0)
  + ",\n  vokabular: " + JSON.stringify(vok, null, 0)
  + ",\n  regeln: " + JSON.stringify(regeln, null, 0) + ",\n};\n";
fs.writeFileSync(path.join(REPO, "js/i18n-srd-en.js"), datei);

console.log("Zugeordnet:", Object.keys(tabelle).length,
  "(davon aus dem Slug abgeleitet: " + abgeleitet.length + ")");
console.log("Offen:", offen.length);
if (process.argv.includes("--abgeleitet")) {
  for (const a of abgeleitet) console.log(`  ${a.art.padEnd(12)} ${a.en.padEnd(34)} ${a.de}`);
}
const nachArt = {};
for (const o of offen) (nachArt[o.art] = nachArt[o.art] || []).push(o);
for (const [art, liste] of Object.entries(nachArt)) {
  console.log(`\n${art} (${liste.length}):`);
  for (const o of liste) console.log(`  ${o.slug}  [${o.de}]`);
}
