// Baut js/i18n-ui-en.js aus den Teilwörterbüchern im Arbeitsordner.
import fs from "node:fs";
import path from "node:path";
const quelle = process.argv[2] || "tools/i18n-ui";
const ziel = process.argv[3] || "js/i18n-ui-en.js";
const teile = fs.readdirSync(quelle).filter((f) => /^c\d+-.*\.json$/.test(f)).sort();
const alles = {};
const doppelt = [];
for (const f of teile) {
  const o = JSON.parse(fs.readFileSync(path.join(quelle, f), "utf8"));
  for (const [de, en] of Object.entries(o)) {
    if (alles[de] != null && alles[de] !== en) doppelt.push([de, alles[de], en, f]);
    alles[de] = en;
  }
}
const kopf = `// Englische Oberflächentexte. AUTO-GENERIERT aus tools/i18n-ui/*.json -
// nicht von Hand bearbeiten, sondern dort ändern und
// \`node tools/i18n-ui-bauen.mjs\` laufen lassen.
//
// Schlüssel ist der deutsche Text, genau so, wie er in der Oberfläche steht.
// Fehlt ein Schlüssel, bleibt der deutsche Text stehen und landet in
// DND_I18N.fehlende() - die Lücke hat damit eine Zahl.
window.DND_UI_EN = `;
fs.writeFileSync(ziel, kopf + JSON.stringify(alles, null, 2) + ";\n");
console.log("Einträge:", Object.keys(alles).length, "| Teile:", teile.length, "| Konflikte:", doppelt.length);
for (const d of doppelt) console.log("  KONFLIKT", JSON.stringify(d));
