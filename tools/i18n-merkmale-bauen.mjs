// Englische Regeltexte für die Klassenmerkmale des SRD.
//
// Die Namen stehen von Hand in tools/i18n-ui/c7-merkmale-srd.json (deutscher
// Merkmalsname -> amtlicher englischer Name). Die TEXTE holt dieses Werkzeug
// über diesen englischen Namen aus der amtlichen SRD-Schnittstelle
// (.srd-cache/gesammelt.json) - so steht in der englischen Oberfläche der
// Originalwortlaut und keine Rückübersetzung.
//
// Aufruf: node tools/srd-en-holen.mjs && node tools/i18n-merkmale-bauen.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const g = JSON.parse(fs.readFileSync(path.join(REPO, ".srd-cache/gesammelt.json"), "utf8"));
// Namen stehen in allen Teilwoerterbuechern - "Paktgabe" etwa steht schon
// bei den Spielbereichs-Texten, weil es dort als Ueberschrift auftaucht.
const namen = {};
for (const f of fs.readdirSync(path.join(REPO, "tools/i18n-ui")).filter((f) => f.endsWith(".json")).sort()) {
  Object.assign(namen, JSON.parse(fs.readFileSync(path.join(REPO, "tools/i18n-ui", f), "utf8")));
}

const DATEIEN = ["data", "data-srd-extra", "data-classes-extra", "data-classes-homebrew",
  "data-srd-missing", "data-klassen-buecher", "data-races-extra", "data-features-extra"];
global.window = {};
for (const f of DATEIEN) new Function("window", "document", fs.readFileSync(path.join(REPO, "js", f + ".js"), "utf8"))(global.window, undefined);
const D = global.window.DND_DATA;

// API-Merkmale nach Namen. Die Schnittstelle hängt Zusätze an ("Channel
// Divinity (1/rest)"), deshalb zusätzlich ein Zugriff über den Namensanfang.
const apiNachName = new Map();
for (const f of g.features) if (f.desc) {
  if (!apiNachName.has(f.name)) apiNachName.set(f.name, f);
}
function apiText(en) {
  if (apiNachName.has(en)) return apiNachName.get(en).desc;
  for (const [name, f] of apiNachName) if (name.startsWith(en + " (")) return f.desc;
  return null;
}

// Von Hand geschriebene Texte fuer alles, was nicht im SRD steht.
const hand = {};
for (const f of fs.readdirSync(path.join(REPO, "tools")).filter((f) => /^i18n-merkmal-texte-hand.*\.json$/.test(f)).sort()) {
  Object.assign(hand, JSON.parse(fs.readFileSync(path.join(REPO, "tools", f), "utf8")));
}

const texte = {};
const ohneNamen = [];
const ohneText = [];
function nimm(klasse, quelle) {
  for (const arr of Object.values(quelle.featuresByLevel || {})) for (const f of arr) {
    const en = namen[f.name];
    if (!en) ohneNamen.push(klasse + " | " + f.name);
    if (!f.text) continue;
    // Erst die Handarbeit (sie gilt auch dort, wo das SRD einen anderen Text
    // hat), dann der amtliche Text, sonst Lücke.
    const vonHand = hand[klasse + "|" + f.name];
    const d = vonHand || (en ? apiText(en) : null);
    if (d) texte[f.text] = d;
    else ohneText.push(klasse + " | " + f.name + (en ? " -> " + en : ""));
  }
}
for (const c of D.classes) {
  nimm(c.slug, c);
  for (const s of c.subclasses || []) nimm(c.slug + "/" + s.slug, s);
}

const ziel = path.join(REPO, "tools/i18n-ui/c8-merkmal-texte-srd.json");
fs.writeFileSync(ziel, JSON.stringify(texte, null, 2) + "\n");
console.log("Texte aus der SRD-Schnittstelle:", Object.keys(texte).length);
console.log("ohne Namenszuordnung:", ohneNamen.length);
for (const z of ohneNamen) console.log("  NAME?", z);
console.log("ohne englischen Text:", ohneText.length);
for (const z of ohneText) console.log("  TEXT?", z);
