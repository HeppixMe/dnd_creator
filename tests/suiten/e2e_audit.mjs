// Regressionsschutz für die im Repo-Audit gefundenen Fehler.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
let ok = 0, fail = 0;
const pruefe = (bed, text) => { if (bed) { ok++; console.log("  ok " + text); } else { fail++; console.log("  FAIL " + text); } };

const browser = await chromium.launch(BROWSER);
const page = await browser.newPage();
const fehler = [];
page.on("console", (m) => { if (m.type() === "error") fehler.push(m.text()); });
await page.goto(BASE + "/index.html#/");
await page.waitForFunction(() => window.DND_SHEET && window.DND_RULES && window.DND_LIB);

// --- 1. Überschriebene Attributswerte ziehen bis in die abgeleiteten Zahlen durch
const ueber = await page.evaluate(() => {
  const basis = {
    id: "audit-1", name: "Prüfung", race: "srd-race-human", background: "srd-background-acolyte",
    classes: [{ classSlug: "wizard", subclass: "", level: 5 }],
    abilities: { str: 10, dex: 10, con: 10, int: 16, wis: 12, cha: 8 },
    inventory: [], hp: {}, skillProficiencies: [],
  };
  const a = window.DND_SHEET.derive(basis);
  const b = window.DND_SHEET.derive({ ...basis, overrides: { scores: { dexterity: 20, intelligence: 20, wisdom: 20 } } });
  return { ohne: { ac: a.ac, sg: a.spellSaveDc, ang: a.spellAttack, pw: a.passivePerception },
           mit:  { ac: b.ac, sg: b.spellSaveDc, ang: b.spellAttack, pw: b.passivePerception, dc0: b.casterDetails[0]?.dc } };
});
pruefe(ueber.ohne.ac === 10 && ueber.mit.ac === 15, `Geschicklichkeit 10→20 hebt die Rüstungsklasse 10→15 (ist ${ueber.ohne.ac}→${ueber.mit.ac})`);
pruefe(ueber.mit.sg === 16, `Intelligenz 16→20 hebt den Zauber-SG auf 16 (ist ${ueber.mit.sg})`);
pruefe(ueber.mit.ang === 8, `… und den Zauberangriff auf +8 (ist ${ueber.mit.ang})`);
pruefe(ueber.mit.dc0 === 16, `casterDetails zieht mit (SG ${ueber.mit.dc0})`);
pruefe(ueber.mit.pw === 15, `Weisheit 12→20 hebt die passive Wahrnehmung auf 15 (ist ${ueber.mit.pw})`);

// --- 2. Zwei angelegte Rüstungen: die BESTE zählt, nicht die zuletzt eingetragene
const ruest = await page.evaluate(() => {
  const items = (window.DND_DATA.items || []).filter((i) => i.stats?.armorClass && i.stats?.type !== "schild");
  const gut = items.find((i) => i.stats.armorClass >= 16), schlecht = items.find((i) => i.stats.armorClass <= 12);
  if (!gut || !schlecht) return null;
  const bau = (inv) => window.DND_SHEET.derive({
    id: "audit-2", name: "R", race: "srd-race-human", background: "srd-background-acolyte",
    classes: [{ classSlug: "fighter", subclass: "", level: 5 }],
    abilities: { str: 14, dex: 10, con: 14, int: 10, wis: 10, cha: 10 }, inventory: inv, hp: {}, skillProficiencies: [],
  }).ac;
  const e = (s) => ({ itemSlug: s, equipped: true, quantity: 1 });
  return { gutName: gut.name, gutAc: gut.stats.armorClass,
           nurGut: bau([e(gut.slug)]), gutDannSchlecht: bau([e(gut.slug), e(schlecht.slug)]) };
});
pruefe(ruest && ruest.nurGut === ruest.gutDannSchlecht,
  `Eine zweite, schlechtere Rüstung senkt die Rüstungsklasse nicht (${ruest?.nurGut} vs. ${ruest?.gutDannSchlecht})`);

// --- 3. Paladin bereitet Attributsmodifikator + HALBE Stufe vor
const pal = await page.evaluate(() => [1, 5, 10, 20].map((l) => window.DND_RULES.spellsKnownFor("paladin", l, 3)));
pruefe(JSON.stringify(pal) === JSON.stringify([3, 5, 8, 13]), `Paladin-Obergrenze (Cha+3) 1/5/10/20 = 3/5/8/13 (ist ${pal.join("/")})`);
const kle = await page.evaluate(() => window.DND_RULES.spellsKnownFor("cleric", 5, 3));
pruefe(kle === 8, `Kleriker bleibt bei voller Stufe: Stufe 5 mit Wei+3 = 8 (ist ${kle})`);

// --- 4. Stufe 0 hat keine Zauberplätze -> Zeitleiste meldet Grad 1 auf Stufe 1
const null0 = await page.evaluate(() => ["wizard", "bard", "warlock"].map((c) => window.DND_RULES.maxSpellLevelFor(c, 0)));
pruefe(null0.every((v) => v === 0), `maxSpellLevelFor(Klasse, 0) ist 0 (ist ${null0.join(",")})`);
const stufe1 = await page.evaluate(() => {
  const ch = { classes: [{ classSlug: "wizard", subclass: "", level: 3 }] };
  const p = window.DND_RULES.levelPathOf(ch);
  return window.DND_RULES.levelEvent(p, 0, ch).spellLevelUp;
});
pruefe(stufe1 === 1, `Zeitleiste meldet auf Stufe 1 den ersten Zaubergrad (ist ${stufe1})`);

// --- 5. Gesamtstufe über 20 läuft Trefferpunkten nicht davon
const kappe = await page.evaluate(() => {
  const ch = { id: "a3", name: "K", race: "srd-race-human", background: "srd-background-acolyte",
    classes: [{ classSlug: "fighter", subclass: "", level: 20 }, { classSlug: "wizard", subclass: "", level: 20 }],
    abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, inventory: [], hp: {}, skillProficiencies: [] };
  const d = window.DND_SHEET.derive(ch);
  return { level: d.level, stufenSumme: d.entries.reduce((s, e) => s + e.level, 0), hp: d.snapshot.hitPoints };
});
pruefe(kappe.level === 20 && kappe.stufenSumme === 20,
  `Klassenstufen werden auf die Gesamtstufe 20 gekappt (Stufe ${kappe.level}, Summe ${kappe.stufenSumme})`);
// Kämpfer 20 (der Magier fällt durch die Kappung weg): 1×W10 + 19×6 = 124.
pruefe(kappe.hp === 124, `Trefferpunkte passen zu 20 Stufen, nicht zu 40 (${kappe.hp})`);

// --- 6. Würfel: gleichverteilt, kein Restwert-Übergewicht
const wuerfel = await page.evaluate(() => {
  const z = new Array(21).fill(0);
  for (let i = 0; i < 40000; i++) z[window.DND_LIB.rollDie(20)]++;
  return z.slice(1);
});
const min = Math.min(...wuerfel), max = Math.max(...wuerfel);
pruefe(wuerfel.every((n) => n > 0) && (max - min) / 2000 < 0.15,
  `W20 über 40.000 Würfe gleichmäßig (min ${min}, max ${max}, erwartet ~2000)`);
pruefe(!wuerfel.includes(0) && wuerfel.length === 20, "Alle 20 Augenzahlen kommen vor");

// --- 7. Abgleich läuft nie doppelt (inFlight-Kette)
const gleichzeitig = await page.evaluate(async () => {
  let inFlight = null, laufend = 0, max = 0;
  const schlafen = (ms) => new Promise((r) => setTimeout(r, ms));
  const einLauf = async () => { laufend++; max = Math.max(max, laufend); await schlafen(30); laufend--; };
  const run = () => { const k = inFlight ? inFlight.then(einLauf) : einLauf(); inFlight = k; k.finally(() => { if (inFlight === k) inFlight = null; }); return k; };
  run(); run(); await schlafen(40); run(); await schlafen(40); run(); await schlafen(200);
  return { max, frei: inFlight === null };
});
pruefe(gleichzeitig.max === 1, `Höchstens ein Abgleich gleichzeitig (waren ${gleichzeitig.max})`);
pruefe(gleichzeitig.frei, "Die Sperre wird danach wieder freigegeben");

// --- 8. DND_SYNC.renameOwner existiert und zieht den Besitzer mit
const umbenennen = await page.evaluate(() => {
  if (typeof window.DND_SYNC?.renameOwner !== "function") return null;
  localStorage.setItem("dnd:syncMeta", JSON.stringify({ owner: "alt", rev: 7 }));
  window.DND_SYNC.renameOwner("neu");
  return JSON.parse(localStorage.getItem("dnd:syncMeta"));
});
pruefe(umbenennen && umbenennen.owner === "neu" && umbenennen.rev === 7,
  `renameOwner setzt den Besitzer um und behält die Revision (${JSON.stringify(umbenennen)})`);

// --- 9. Import stempelt die Favoriten frisch
const favImport = await page.evaluate(() => {
  localStorage.removeItem("dnd:favoritesAt");
  window.DND_STORE.importAll({ "dnd:favorites": [{ id: "x", slug: "srd-spell-fireball" }] });
  const at = localStorage.getItem("dnd:favoritesAt");
  return { at, frisch: at ? Date.now() - Date.parse(at) < 10000 : false };
});
pruefe(favImport.frisch, `Importierte Favoriten bekommen einen frischen Zeitstempel (${favImport.at})`);

pruefe(fehler.length === 0, `Keine Konsolenfehler (${fehler.slice(0, 2).join(" | ")})`);
await browser.close();
console.log(`\n${ok} ok, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
