// Englische Zauberwerte.
//
// Der Anlass: In englischer Oberfläche standen auf den Zauberseiten noch
// deutsche Zeilen. Übersetzt waren nur Name und Beschreibung - Wirkzeit,
// Reichweite, Wirkungsdauer, Schule, Materialkomponente und die kompakten
// Mechanikwerte (Rettungswurf-Erfolg, Schaden, Heilung, Wirkungsbereich,
// Steigerung) blieben stehen, wie sie im Datenbestand liegen.
//
// Diese Suite prüft dreierlei:
//   1. Einzelne Werte sind richtig, nicht nur irgendwie englisch - geprüft an
//      Zaubern, deren amtliche englische Fassung bekannt ist.
//   2. Über ALLE 446 Zauberseiten bleibt keine deutsche Zeile übrig. Das ist
//      die Messung, die die Lücke zu einer Zahl macht statt zu einem Gefühl.
//   3. Der Weg zurück nach Deutsch stellt die Werte wieder her - die
//      Umstellung geschieht am Datenobjekt, ein Fehler dort wäre dauerhaft.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
const B = BASE + "/index.html";

const b = await chromium.launch(BROWSER);
const p = await b.newPage({ viewport: { width: 1500, height: 1100 } });
const errs = [];
p.on("pageerror", (e) => errs.push("PAGEERROR: " + e.message));
p.on("console", (m) => { if (m.type() === "error") errs.push("CONSOLE: " + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log("  ok   " + l); }
  catch (e) { console.log("  FAIL " + l + " :: " + String(e.message).split(String.fromCharCode(10)).slice(0, 3).join(" | ")); errs.push(l); } };

const sprache = async (code) => {
  await p.evaluate((c) => localStorage.setItem("dnd:sprache", c), code);
  await p.goto(B);
  await p.waitForFunction(() => !!window.DND_DATA && !!window.DND_I18N);
  await p.waitForTimeout(400);
};
const zauber = (slug) => p.evaluate((s) => {
  const x = (window.DND_DATA.spells || []).find((z) => z.slug === s) || {};
  return { school: x.school, castingTime: x.castingTime, range: x.range, duration: x.duration,
    material: x.material, mechanics: { ...(x.mechanics || {}) } };
}, slug);

await p.goto(B);
await p.evaluate(() => localStorage.clear());
await sprache("en");

// --- Einzelwerte ----------------------------------------------------------
await step("die Tabelle ist nachgeladen", async () => {
  const da = await p.evaluate(() => !!(window.DND_SPELLS_EN?.felder));
  if (!da) throw new Error("js/i18n-spells-en.js fehlt");
  const n = await p.evaluate(() => Object.keys(window.DND_SPELLS_EN.felder).length);
  if (n < 400) throw new Error("nur " + n + " Zauber in der Tabelle");
});

await step("Feuerball: Schule, Reichweite, Dauer, Material, Mechanik", async () => {
  const z = await zauber("srd-fireball");
  const soll = { school: "Evocation", castingTime: "1 action", range: "150 feet", duration: "Instantaneous" };
  for (const [k, v] of Object.entries(soll)) if (z[k] !== v) throw new Error(`${k}: "${z[k]}" statt "${v}"`);
  if (!/bat guano/i.test(z.material || "")) throw new Error("Material: " + z.material);
  if (z.mechanics.sch !== "8d6 fire") throw new Error("Schaden: " + z.mechanics.sch);
  if (z.mechanics.ber !== "sphere with a 20-foot radius") throw new Error("Bereich: " + z.mechanics.ber);
  if (z.mechanics.hg !== "+1d6 per level above 3rd") throw new Error("Steigerung: " + z.mechanics.hg);
  if (z.mechanics.ok !== "half damage") throw new Error("bei Erfolg: " + z.mechanics.ok);
});

await step("die Konzentration bleibt in der englischen Dauer erkennbar", async () => {
  const z = await zauber("srd-wall-of-fire");
  if (z.duration !== "Concentration, up to 1 minute") throw new Error("Dauer: " + z.duration);
  // Der Bogen und die Detailseite lesen die Konzentration aus der Dauer - mit
  // einer englischen Dauer ohne das Wort wäre sie überall verschwunden.
  await p.goto(BASE + "/#/compendium/spells/srd-wall-of-fire");
  await p.waitForTimeout(350);
  const text = await p.innerText("main");
  if (!/Concentration\s+yes/i.test(text.replace(/\s+/g, " "))) throw new Error("Konzentration nicht als ja angezeigt");
});

await step("Zaubertricks steigern über die Charakterstufe", async () => {
  const z = await zauber("srd-fire-bolt");
  if (z.mechanics.hg !== "one more die at levels 5, 11 and 17") throw new Error("Steigerung: " + z.mechanics.hg);
});

await step("ein aus den Büchern übernommener Zauber hat eigene englische Prosa", async () => {
  const t = await p.evaluate(() => (window.DND_DATA.spells || []).find((z) => z.slug === "phb-hex")?.description || "");
  if (/[ÄÖÜäöüß]/.test(t) || !/curse/i.test(t)) throw new Error("Text: " + t.slice(0, 120));
});

await step("der Rettungswurf steht als ganze englische Zeile", async () => {
  await p.goto(BASE + "/#/compendium/spells/srd-fireball");
  await p.waitForTimeout(350);
  const text = (await p.innerText("main")).replace(/\s+/g, " ");
  if (!/Dexterity – on a success: half damage/.test(text)) throw new Error("Zeile fehlt: " + text.slice(0, 300));
});

// --- Messung über alle Zauberseiten --------------------------------------
// Nur was wirklich deutsch aussieht, zählt: die Stoppwörter sind bewusst
// solche, die es im Englischen NICHT gibt - "die", "was" oder "man" würden
// englische Sätze als deutsch melden.
const STOPP_QUELLE = "der|das|den|dem|des|ein|eine|einen|einem|und|oder|nicht|kein|keine|dein|deine|dich|ist|sind|wird|werden|für|mit|vom|aus|zum|zur|noch|wie|alle|alles|mehr|nur|auch|schon|dann|dort|sich|wähle|wählen|Stufe|Grad|Zauber|Waffe|Schaden|Ziel|Kreatur|Kreaturen|Treffer|Zug|Runde|Würfel|Radius|Kantenlänge|Trefferpunkte|Rettungswurf|Wirkzeit|Reichweite|Komponenten|Materialkomponente|Wirkungsdauer|Schule|Angriffswurf|Heilung|Wirkungsbereich|Klassen|verbraucht|Erfolg";

await step("keine deutsche Zeile auf irgendeiner der Zauberseiten", async () => {
  const slugs = await p.evaluate(() => (window.DND_DATA.spells || []).map((x) => x.slug));
  if (slugs.length < 400) throw new Error("nur " + slugs.length + " Zauber");
  const reste = new Map();
  for (const slug of slugs) {
    await p.goto(`${BASE}/#/compendium/spells/${encodeURIComponent(slug)}`);
    await p.waitForTimeout(30);
    const treffer = await p.evaluate((q) => {
      const stopp = new RegExp("\\b(" + q + ")\\b");
      const wurzel = document.querySelector("main") || document.body;
      const out = [];
      const walker = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT);
      for (let k = walker.nextNode(); k; k = walker.nextNode()) {
        const t = (k.nodeValue || "").replace(/\s+/g, " ").trim();
        if (t && (/[ÄÖÜäöüß]/.test(t) || stopp.test(t))) out.push(t);
      }
      return out;
    }, STOPP_QUELLE);
    for (const t of treffer) if (!reste.has(t)) reste.set(t, slug);
  }
  if (reste.size) {
    const liste = [...reste].slice(0, 6).map(([t, s]) => `${s}: ${t.slice(0, 90)}`).join(" | ");
    throw new Error(`${reste.size} deutsche Reste auf ${slugs.length} Seiten - ${liste}`);
  }
  console.log(`       ${slugs.length} Zauberseiten gefegt, 0 deutsche Reste`);
});

// --- Weg zurück ----------------------------------------------------------
await step("zurück auf Deutsch stehen die deutschen Werte wieder da", async () => {
  await p.evaluate(async () => { await window.DND_I18N.setze("de"); });
  await p.waitForTimeout(250);
  const z = await zauber("srd-fireball");
  if (z.school !== "Hervorrufung") throw new Error("Schule: " + z.school);
  if (z.range !== "45 m") throw new Error("Reichweite: " + z.range);
  if (z.duration !== "Sofort") throw new Error("Dauer: " + z.duration);
  if (z.mechanics.sch !== "8W6 Feuer") throw new Error("Schaden: " + z.mechanics.sch);
  if (z.mechanics.ber !== "Kugel mit 6 m Radius") throw new Error("Bereich: " + z.mechanics.ber);
  if (!/Fledermauskot|Guano/i.test(z.material || "")) throw new Error("Material: " + z.material);
});

await step("und der Wechsel hin und her bleibt stabil", async () => {
  for (let i = 0; i < 3; i++) {
    await p.evaluate(async () => { await window.DND_I18N.setze("en"); });
    await p.waitForTimeout(120);
    await p.evaluate(async () => { await window.DND_I18N.setze("de"); });
    await p.waitForTimeout(120);
  }
  const z = await zauber("srd-fireball");
  if (z.mechanics.hg !== "+1W6 je Grad über dem 3.") throw new Error("Steigerung: " + z.mechanics.hg);
});

console.log(errs.length ? "FEHLSCHLAEGE: " + errs.length : "alles gruen");
if (errs.length) { console.log(errs.slice(0, 12).join("\n")); process.exitCode = 1; }
await b.close();
