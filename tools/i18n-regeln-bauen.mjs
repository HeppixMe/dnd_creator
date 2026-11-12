// Englische Fassung der Regeltexte aus js/data-rules-text.js.
//
// Zustände und Waffeneigenschaften stehen im SRD mit Regeltext; die holt
// dieses Werkzeug über tools/i18n-regeln-zuordnung.json aus der amtlichen
// Schnittstelle. Für die Kurzregeln nimmt es die passenden Regelabschnitte.
// Ergebnis: tools/i18n-ui/gen-regeln.json (Name und Text als Wörterbuch-
// Einträge) plus der Abschnitt `regeln` in js/i18n-srd-en.js wird von
// tools/srd-en-bauen.mjs daraus gelesen.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const g = JSON.parse(fs.readFileSync(path.join(REPO, ".srd-cache/gesammelt.json"), "utf8"));
const zu = JSON.parse(fs.readFileSync(path.join(REPO, "tools/i18n-regeln-zuordnung.json"), "utf8"));
delete zu._hinweis;
// Für die Kurzregeln passt der Abschnittsname der Schnittstelle nicht immer
// ("Equipment" statt "Encumbrance") - dafür die Namen von Hand.
const namen = zu._namen || {};
delete zu._namen;

global.window = {};
new Function("window", "document", fs.readFileSync(path.join(REPO, "js/data-rules-text.js"), "utf8"))(global.window, undefined);
const RT = global.window.DND_RULES_TEXT;

const regelAbschnitt = new Map(g.ruleSections.map((r) => [r.index, r]));
const merkmal = new Map((g.features || []).map((f) => [f.index, f]));
const vok = g.vokabular;

// Die Metamagie-Optionen stehen nicht in den Regelabschnitten, sondern als
// Klassenmerkmale ("features") - daher das dritte Praefix `f:`. Ihr `desc`
// ist dort eine Zeichenkette, bei den Regelabschnitten eine Liste; beides
// muss hier zu einem Text werden.
function hole(spec) {
  if (spec.startsWith("v:")) {
    const [, bereich, index] = spec.split(":");
    return (vok[bereich] || []).find((x) => x.index === index) || null;
  }
  if (spec.startsWith("f:")) return merkmal.get(spec.slice(2)) || null;
  return regelAbschnitt.get(spec.slice(2)) || null;
}
const alsText = (d) => (Array.isArray(d) ? d.join("\n\n") : String(d || ""));

const regeln = {};
const offen = [];
for (const eintrag of RT.all) {
  const specs = zu[eintrag.slug];
  if (!specs) { offen.push(eintrag.slug); continue; }
  const teile = specs.map(hole);
  if (teile.some((t) => !t)) { offen.push(eintrag.slug + " (Abschnitt fehlt)"); continue; }
  regeln[eintrag.slug] = {
    n: namen[eintrag.slug] || teile[0].name,
    d: teile.map((t) => alsText(t.desc)).filter(Boolean).join("\n\n"),
  };
}
// Was nicht im SRD steht (Inhalte aus PHB, Xanathar, Tasha), kommt von Hand.
// Ohne das blieben diese Eintraege auf englischer Oberflaeche deutsch stehen -
// eine halb uebersetzte Seite, genau das, was CLAUDE.md verbietet.
const handPfad = path.join(REPO, "tools/i18n-regeln-handarbeit.json");
const hand = fs.existsSync(handPfad) ? JSON.parse(fs.readFileSync(handPfad, "utf8")) : {};
delete hand._hinweis;
let vonHand = 0;
for (const [slug, wert] of Object.entries(hand)) {
  regeln[slug] = wert;
  vonHand++;
}
const nochOffen = offen.filter((x) => !hand[x.replace(/ .*$/, "")]);
fs.writeFileSync(path.join(REPO, "tools/i18n-regeln-en.json"), JSON.stringify(regeln, null, 1) + "\n");
console.log("Regeln:", Object.keys(regeln).length, "| davon von Hand:", vonHand,
  "| offen:", nochOffen.length, nochOffen.join(", "));
// Ein Eintrag ohne englische Fassung bleibt deutsch stehen - das soll nicht
// still durchgehen.
if (nochOffen.length) process.exitCode = 1;
