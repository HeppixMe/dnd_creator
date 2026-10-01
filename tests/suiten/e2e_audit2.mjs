// Regressionsschutz für die Befunde der zweiten Audit-Runde.
import { REPO, BASE, BROWSER } from "../helfer/umgebung.mjs";
import fs from "fs";
import { chromium } from "playwright";
let ok = 0, fail = 0;
const pruefe = (b, t) => { if (b) { ok++; console.log("  ok " + t); } else { fail++; console.log("  FAIL " + t); } };
// --- 1. Service Worker cacht alles, was index.html lädt (Dateiprüfung) ---
{
  const sw = fs.readFileSync(`${REPO}/sw.js`, "utf8");
  const html = fs.readFileSync(`${REPO}/index.html`, "utf8");
  const gecacht = new Set([...sw.matchAll(/"(\.\/[^"]+)"/g)].map((m) => m[1].replace(/^\.\//, "")));
  const gebraucht = [
    ...[...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/<link[^>]+href="([^"]+\.css)"/g)].map((m) => m[1]),
  ].map((s) => s.replace(/^\.\//, ""));
  const fehlend = gebraucht.filter((g) => !gecacht.has(g));
  pruefe(fehlend.length === 0, `Alle ${gebraucht.length} Dateien aus index.html sind im Offline-Cache (fehlend: ${fehlend.join(", ") || "keine"})`);
  const tot = [...gecacht].filter((g) => g && g !== "index.html" && !fs.existsSync(`${REPO}/${g}`));
  pruefe(tot.length === 0, `Kein Cache-Eintrag zeigt ins Leere (${tot.join(", ") || "keiner"})`);
  pruefe(!/cache\.addAll\(/.test(sw), "Einzelne cache.add()-Aufrufe statt des alles-oder-nichts addAll()");
  pruefe(/istEinstieg/.test(sw), "index.html wird zuerst aus dem Netz geholt, damit Aktualisierungen ankommen");
}

const browser = await chromium.launch(BROWSER);
const page = await browser.newPage();
const fehler = [];
page.on("console", (m) => { if (m.type() === "error") fehler.push(m.text()); });
page.on("pageerror", (e) => fehler.push("PAGEERROR " + e.message));
await page.goto(BASE + "/index.html#/");
await page.waitForFunction(() => window.DND_SHEET && window.DND_RULES && window.DND_STORE);

// --- 2. Steigerungen und Talente von Stufen, die es nicht mehr gibt, wirken nicht ---
const asi = await page.evaluate(() => {
  const basis = {
    id: "a2-1", name: "Absenken", race: "srd-race-human", background: "srd-background-acolyte",
    abilities: { str: 8, dex: 10, con: 10, int: 15, wis: 10, cha: 10 },
    asiChoices: { "wizard:4": { intelligence: 2 }, "wizard:8": { intelligence: 2 }, "wizard:12": { constitution: 2 },
                  "wizard:16": { dexterity: 2 }, "wizard:19": { dexterity: 2 } },
    featChoices: { }, inventory: [], hp: {}, skillProficiencies: [],
  };
  const bei = (l) => window.DND_SHEET.derive({ ...basis, classes: [{ classSlug: "wizard", subclass: "", level: l }] });
  const a = bei(20), b = bei(4);
  return { hoch: [a.scores.intelligence, a.scores.constitution, a.scores.dexterity],
           tief: [b.scores.intelligence, b.scores.constitution, b.scores.dexterity] };
});
pruefe(JSON.stringify(asi.hoch) === JSON.stringify([19, 12, 14]), `Stufe 20 zählt alle fünf Steigerungen (${asi.hoch.join("/")})`);
pruefe(JSON.stringify(asi.tief) === JSON.stringify([17, 10, 10]), `Stufe 4 zählt nur die Steigerung von Stufe 4 (${asi.tief.join("/")}, erwartet 17/10/10)`);

const talente = await page.evaluate(() => {
  const basis = {
    id: "a2-2", name: "Talente", race: "srd-race-human", background: "srd-background-acolyte",
    abilities: { str: 10, dex: 10, con: 10, int: 15, wis: 10, cha: 10 },
    featChoices: { "wizard:4": { slug: "tough" }, "wizard:8": { slug: "tough" }, "wizard:12": { slug: "tough" } },
    asiChoices: {}, inventory: [], hp: {}, skillProficiencies: [],
  };
  const bei = (l) => window.DND_SHEET.derive({ ...basis, classes: [{ classSlug: "wizard", subclass: "", level: l }] });
  return { hoch: bei(20).chosenFeats.length, tief: bei(4).chosenFeats.length, tiefHp: bei(4).snapshot.hitPoints };
});
pruefe(talente.hoch === 3, `Stufe 20 zeigt alle drei Talente (${talente.hoch})`);
pruefe(talente.tief === 1, `Stufe 4 zeigt nur das Talent von Stufe 4 (${talente.tief})`);
pruefe(talente.tiefHp === 26, `Trefferpunkte auf Stufe 4 zählen nur das eine Talent (${talente.tiefHp}, erwartet 26)`);

// --- 3. Bogen speichern: Maximum vor aktuellen Trefferpunkten anwenden ---
const id = await page.evaluate(() => {
  const c = { id: window.DND_STORE.uid(), name: "TP-Reihenfolge", race: "srd-race-human", background: "srd-background-acolyte",
    classes: [{ classSlug: "fighter", subclass: "", level: 3 }], abilities: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 },
    inventory: [], skillProficiencies: [], hp: { current: 10, max: 20, temp: 0 }, currency: {} };
  window.DND_STORE.upsert("dnd:characters", c); return c.id;
});
await page.goto(`${BASE}/index.html#/characters/${id}`);
await page.waitForSelector(".annotationLayer input", { timeout: 40000 });
await page.waitForTimeout(900);
await page.evaluate(() => {
  const setz = (f, v) => {
    for (const el of document.querySelectorAll(".annotationLayer input, .annotationLayer textarea")) {
      if (el.name === f) { el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); }
    }
  };
  setz("Max HP", "40"); setz("Current HP", "35");
});
await page.click("#sheet-save");
await page.waitForTimeout(1400);
const hp = await page.evaluate((c) => window.DND_STORE.get("dnd:characters", c).hp, id);
pruefe(hp.max === 40 && hp.current === 35,
  `Maximum und aktuelle Trefferpunkte zugleich erhöht: 40/35 gespeichert (ist ${hp.max}/${hp.current})`);

// --- 4. Router meldet auch Fehler aus asynchronen Ansichten ---
await page.goto(BASE + "/index.html#/");
await page.waitForFunction(() => window.DND_SHEET);
const asyncFehler = await page.evaluate(async (cid) => {
  const echt = window.DND_SHEET.fillSheet;
  window.DND_SHEET.fillSheet = async () => { throw new Error("TESTFEHLER"); };
  location.hash = `#/characters/${cid}`;
  await new Promise((r) => setTimeout(r, 2500));
  const t = document.getElementById("app").textContent || "";
  window.DND_SHEET.fillSheet = echt;
  return { gemeldet: /TESTFEHLER|Fehler/.test(t), leer: t.trim().length < 12 };
}, id);
pruefe(asyncFehler.gemeldet && !asyncFehler.leer, "Ein Fehler im asynchronen Teil einer Ansicht wird angezeigt statt verschluckt");

// --- 5. Datenbestand bleibt widerspruchsfrei ---
const daten = await page.evaluate(() => {
  const D = window.DND_DATA; const probleme = [];
  for (const kat of ["races", "classes", "backgrounds", "spells", "items", "monsters", "feats"]) {
    const seen = new Set();
    for (const e of D[kat] || []) { if (seen.has(e.slug)) probleme.push(`${kat}: doppelter Slug ${e.slug}`); seen.add(e.slug); }
  }
  const klassen = new Set((D.classes || []).map((c) => c.slug));
  for (const s of D.spells || []) for (const c of s.classes || []) if (!klassen.has(c)) probleme.push(`Zauber ${s.slug} -> unbekannte Klasse ${c}`);
  return probleme;
});
pruefe(daten.length === 0, `Keine doppelten Slugs, keine Zauber auf unbekannten Klassen (${daten.slice(0, 3).join("; ") || "sauber"})`);

// Der absichtlich ausgeloeste TESTFEHLER aus Pruefung 4 zaehlt nicht mit.
const echteFehler = fehler.filter((f) => !/TESTFEHLER/.test(f));
pruefe(echteFehler.length === 0, `Keine unerwarteten Konsolenfehler (${echteFehler.slice(0, 2).join(" | ")})`);
await browser.close();
console.log(`\n${ok} ok, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
