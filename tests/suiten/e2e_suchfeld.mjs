// Tippen in den Suchfeldern: der Fokus darf nicht verlorengehen.
//
// Der Fehler: in den Kategorielisten des Nachschlagens zeichnete jeder
// Tastendruck die ganze Seite neu, samt Suchfeld. Danach war das Feld ein
// anderes Element, der Fokus lag im Nichts - man konnte nur einen Buchstaben
// auf einmal eingeben.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
let ok = 0, fail = 0;
const pruefe = (b, t) => { if (b) { ok++; console.log("  ok " + t); } else { fail++; console.log("  FAIL " + t); } };

const browser = await chromium.launch(BROWSER);
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const fehler = [];
page.on("console", (m) => { if (m.type() === "error") fehler.push(m.text()); });
page.on("pageerror", (e) => fehler.push("PAGEERROR " + e.message));

// --- 1. Jedes Suchfeld nimmt ein ganzes Wort an ---
const felder = [
  ["#/compendium", "#all-search", "Alles durchsuchen"],
  ["#/compendium/spells", "#c-search", "Zauber"],
  ["#/compendium/items", "#c-search", "Gegenstände"],
  ["#/compendium/monsters", "#c-search", "Monster"],
  ["#/compendium/races", "#c-search", "Völker"],
  ["#/compendium/classes", "#c-search", "Klassen"],
  ["#/compendium/backgrounds", "#c-search", "Hintergründe"],
  ["#/compendium/feats", "#c-search", "Talente"],
];
for (const [route, sel, name] of felder) {
  await page.goto(BASE + "/index.html" + route);
  await page.waitForSelector(sel, { timeout: 15000 });
  await page.click(sel);
  await page.type(sel, "drache", { delay: 40 });
  const r = await page.evaluate((s) => {
    const el = document.querySelector(s);
    return { wert: el.value, fokus: document.activeElement === el };
  }, sel);
  pruefe(r.wert === "drache" && r.fokus, `${name}: "drache" kommt vollständig an, Fokus bleibt (Feld: "${r.wert}", Fokus: ${r.fokus})`);
}

// --- 2. Die Schreibmarke springt beim Tippen nicht ans Ende ---
await page.goto(BASE + "/index.html#/compendium/spells");
await page.waitForSelector("#c-search");
await page.click("#c-search");
await page.type("#c-search", "feuball", { delay: 30 });
await page.evaluate(() => document.querySelector("#c-search").setSelectionRange(3, 3));
await page.keyboard.type("x");
const marke = await page.evaluate(() => {
  const e = document.querySelector("#c-search");
  return { wert: e.value, pos: e.selectionStart };
});
pruefe(marke.wert === "feuxball" && marke.pos === 4,
  `Einfügen mitten im Wort landet an der richtigen Stelle ("${marke.wert}", Schreibmarke ${marke.pos})`);

// --- 3. Die Nachschlagen-Spalte im Spielen-Bildschirm ---
const id = await page.evaluate(() => {
  const c = { id: window.DND_STORE.uid(), name: "L", race: "srd-race-human", background: "acolyte",
    classes: [{ classSlug: "wizard", subclass: "", level: 5 }],
    abilities: { str: 10, dex: 14, con: 12, int: 16, wis: 10, cha: 10 },
    inventory: [], skillProficiencies: [], hp: { current: 25, max: 25, temp: 0 }, currency: {}, knownSpellIds: [] };
  window.DND_STORE.upsert("dnd:characters", c); return c.id;
});
await page.goto(`${BASE}/index.html#/characters/${id}/play`);
await page.waitForSelector("#lookup-search", { timeout: 30000 });
await page.click("#lookup-search");
await page.type("#lookup-search", "drache", { delay: 40 });
const lu = await page.evaluate(() => {
  const el = document.querySelector("#lookup-search");
  return { wert: el.value, fokus: document.activeElement === el };
});
pruefe(lu.wert === "drache" && lu.fokus, `Nachschlagen-Spalte im Spielen-Bildschirm ("${lu.wert}", Fokus: ${lu.fokus})`);

// --- 4. Die Filterung selbst arbeitet weiter ---
await page.goto(BASE + "/index.html#/compendium/spells");
await page.waitForSelector("#c-search");
const filter = await page.evaluate(async () => {
  const warte = () => new Promise((r) => setTimeout(r, 250));
  const zaehler = () => document.querySelector("#c-count").textContent;
  const gesamt = zaehler();
  const s = document.querySelector("#c-search");
  s.value = "feuer"; s.dispatchEvent(new Event("input", { bubbles: true }));
  await warte();
  const gesucht = zaehler();
  const namen0 = [...document.querySelectorAll(".compendium-card strong")].map((e) => e.textContent);
  document.querySelector("#c-hide-homebrew").click();
  await warte();
  const ohneHb = zaehler();
  const namen1 = [...document.querySelectorAll(".compendium-card strong")].map((e) => e.textContent);
  return { gesamt, gesucht, ohneHb, entfernt: namen0.filter((n) => !namen1.includes(n)) };
});
pruefe(filter.gesamt !== filter.gesucht, `Die Suche grenzt ein (${filter.gesamt} -> ${filter.gesucht})`);
pruefe(filter.gesucht !== filter.ohneHb && filter.entfernt.every((n) => /Homebrew/.test(n)),
  `Homebrew ausblenden wirkt auch bei aktiver Suche (${filter.gesucht} -> ${filter.ohneHb}; entfernt: ${filter.entfernt.join(", ") || "nichts"})`);

// --- 5. Favoritenstern in der Liste bleibt bedienbar ---
const stern = await page.evaluate(async () => {
  const s = document.querySelector("#c-search");
  s.value = ""; s.dispatchEvent(new Event("input", { bubbles: true }));
  await new Promise((r) => setTimeout(r, 250));
  const vor = document.querySelector(".favorite-star").classList.contains("active");
  document.querySelector(".favorite-star").click();
  await new Promise((r) => setTimeout(r, 200));
  return { vor, nach: document.querySelector(".favorite-star").classList.contains("active") };
});
pruefe(stern.vor !== stern.nach, `Favoritenstern schaltet weiterhin um (${stern.vor} -> ${stern.nach})`);

pruefe(fehler.length === 0, `Keine Konsolenfehler (${fehler.slice(0, 2).join(" | ")})`);
await browser.close();
console.log(`\n${ok} ok, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
