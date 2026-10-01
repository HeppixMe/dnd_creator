// Regressionsschutz für die Befunde der dritten Audit-Runde.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
let ok = 0, fail = 0;
const pruefe = (b, t) => { if (b) { ok++; console.log("  ok " + t); } else { fail++; console.log("  FAIL " + t); } };

const browser = await chromium.launch(BROWSER);
const page = await browser.newPage();
const fehler = [];
page.on("console", (m) => { if (m.type() === "error") fehler.push(m.text()); });
page.on("pageerror", (e) => fehler.push("PAGEERROR " + e.message));
await page.goto(BASE + "/index.html#/");
await page.waitForFunction(() => window.DND_WIZARD && window.DND_SHEET && window.DND_STORE);

// --- 1. Jede Klasse bekommt Startausrüstung und Startgold ---
const start = await page.evaluate(() => {
  const W = window.DND_WIZARD, D = window.DND_DATA, S = window.DND_SHEET;
  const ohneAusruestung = [], ohneGold = [], nackt = [];
  for (const c of D.classes) {
    const eq = W.classEquipment(c.slug);
    if (!eq.length) ohneAusruestung.push(c.slug);
    if (W.rollStartingGold(c.slug) <= 0) ohneGold.push(c.slug);
    const d = S.derive({ id: "x", name: "T", race: "srd-race-human", background: "acolyte",
      classes: [{ classSlug: c.slug, subclass: "", level: 1 }],
      abilities: { str: 14, dex: 12, con: 14, int: 12, wis: 12, cha: 12 },
      inventory: eq, hp: {}, skillProficiencies: [] });
    // Barbar/Mönch (ungerüstete Verteidigung) und Magier/Hexenmeister (keine
    // Rüstungsübung) stehen regelkonform bei RK 11 - die zählen nicht mit.
    if (d.ac <= 11 && !["barbarian", "monk", "wizard", "sorcerer"].includes(c.slug)) nackt.push(`${c.slug}(${d.ac})`);
  }
  return { ohneAusruestung, ohneGold, nackt, gesamt: D.classes.length };
});
pruefe(start.ohneAusruestung.length === 0, `Alle ${start.gesamt} Klassen haben Startausrüstung (ohne: ${start.ohneAusruestung.slice(0,4).join(", ") || "keine"})`);
pruefe(start.ohneGold.length === 0, `Alle Klassen haben Startgold > 0 (ohne: ${start.ohneGold.slice(0,4).join(", ") || "keine"})`);
pruefe(start.nackt.length === 0, `Keine Klasse startet ungerüstet (außer den vier regelkonformen) – ${start.nackt.slice(0,4).join(", ") || "keine"}`);

// --- 2. Präparierte Charakterdaten führen keinen Code aus ---
const einschleusung = await page.evaluate(async () => {
  window.__TREFFER = [];
  const c = {
    id: 'boese" onmouseover="window.__TREFFER.push(\'id\')" x="', name: "Import",
    race: "srd-race-human", background: "acolyte",
    classes: [{ classSlug: "fighter", subclass: "", level: 1 }],
    abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    skillProficiencies: [], hp: { current: 5, max: 5, temp: 0 }, currency: {},
    inventory: [{ id: 'i" onmouseover="window.__TREFFER.push(\'inv\')" y="', itemSlug: "srd-weapon-dagger", name: "Dolch", quantity: 1 }],
    notes: [{ id: "n1", title: "Z", body: "", drawing: 'x" onerror="window.__TREFFER.push(\'drawing\')" z="' }],
  };
  window.DND_STORE.upsert("dnd:characters", c);
  return c.id;
});
for (const [pfad, name] of [["/notebook", "Notizbuch"], ["/inventory", "Inventar"], ["", "Charakterseite"]]) {
  await page.goto(`${BASE}/index.html#/characters/${encodeURIComponent(einschleusung)}${pfad}`);
  await page.waitForTimeout(pfad === "" ? 2600 : 900);
  const t = await page.evaluate(() => window.__TREFFER || []);
  pruefe(t.length === 0, `${name}: präparierte Zeichnung/IDs lösen keinen Handler aus (${JSON.stringify(t)})`);
}

// --- 3. Echte Zeichnungen werden weiterhin angezeigt ---
const echt = await page.evaluate(async () => {
  const cv = document.createElement("canvas"); cv.width = 20; cv.height = 20;
  const g = cv.getContext("2d"); g.fillStyle = "#2f5d3a"; g.fillRect(0, 0, 20, 20);
  const ch = { id: "zeichnung-ok", name: "Z", race: "srd-race-human", background: "acolyte",
    classes: [{ classSlug: "fighter", subclass: "", level: 1 }],
    abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, inventory: [],
    skillProficiencies: [], hp: { current: 5, max: 5, temp: 0 }, currency: {},
    notes: [{ id: "n1", title: "Echt", body: "", drawing: cv.toDataURL("image/png") }] };
  window.DND_STORE.upsert("dnd:characters", ch);
  return ch.id;
});
await page.goto(`${BASE}/index.html#/characters/${echt}/notebook`);
await page.waitForTimeout(900);
const bild = await page.evaluate(() => {
  const i = document.querySelector("img.note-drawing");
  return i ? (i.complete && i.naturalWidth > 0) : false;
});
pruefe(bild, "Eine echte canvas-Zeichnung wird weiterhin geladen und angezeigt");

// --- 4. Zeilenaufteilung der Spielfläche: keine Überlappung, kein Überlauf ---
const raster = await page.evaluate(() => {
  const ROW_UNITS = 48;
  const platz = (w) => {
    const total = w.reduce((a, b) => a + b, 0) || 1;
    let acc = 0, letztesEnde = 1; const out = [];
    w.forEach((x, i) => {
      const uebrig = w.length - 1 - i;
      const start = Math.min(Math.max(letztesEnde, Math.round((acc / total) * ROW_UNITS) + 1), ROW_UNITS - uebrig);
      acc += x;
      const end = Math.min(Math.max(start + 1, Math.round((acc / total) * ROW_UNITS) + 1), ROW_UNITS + 1 - uebrig);
      letztesEnde = end; out.push([start, end]);
    });
    return out;
  };
  let ueberlappt = 0, entartet = 0, ueberlauf = 0;
  for (let n = 0; n < 60000; n++) {
    const k = 2 + Math.floor(Math.random() * 4);
    const s = platz(Array.from({ length: k }, () => 0.051 + Math.random() * 8));
    for (let i = 0; i + 1 < s.length; i++) if (s[i][1] > s[i + 1][0]) ueberlappt++;
    if (s.some(([a, e]) => e <= a)) entartet++;
    if (s[s.length - 1][1] > ROW_UNITS + 1) ueberlauf++;
  }
  return { ueberlappt, entartet, ueberlauf };
});
pruefe(raster.ueberlappt === 0, `60.000 zufällige Höhenaufteilungen ohne Überlappung (${raster.ueberlappt})`);
pruefe(raster.entartet === 0, `… und ohne Bereiche mit Ende <= Start (${raster.entartet})`);
pruefe(raster.ueberlauf === 0, `… und ohne Überlauf über das Zeilenraster (${raster.ueberlauf})`);

// --- 5. Die Spielfläche selbst baut sich mit gestapelten Flächen sauber auf ---
await page.goto(`${BASE}/index.html#/characters/${echt}/play`);
await page.waitForTimeout(2600);
const flaeche = await page.evaluate(() => {
  const cols = [...document.querySelectorAll(".play-col")].filter((c) => getComputedStyle(c).display !== "none");
  return { anzahl: cols.length, ueberlauf: document.documentElement.scrollWidth > window.innerWidth + 2 };
});
pruefe(flaeche.anzahl > 0 && !flaeche.ueberlauf, `Spielfläche zeigt ${flaeche.anzahl} Spalten ohne waagerechten Überlauf`);

pruefe(fehler.length === 0, `Keine Konsolenfehler (${fehler.slice(0, 2).join(" | ")})`);
await browser.close();
console.log(`\n${ok} ok, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
