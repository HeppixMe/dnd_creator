// Schattenelf (Shadar-kai): Untervolk des Elfen aus js/data-races-buecher.js.
//
// Name und Mechanik stammen aus Mordenkainens Compendium der Feinde, die
// Prosa ist eigene Arbeit. Geprüft wird der Weg vom Eintrag bis auf den
// Charakterbogen, die Verknüpfung mit dem Stammvolk, jeder Merkmalstext und
// die englische Fassung.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
const B = BASE + "/index.html";

const b = await chromium.launch(BROWSER);
const p = await b.newPage({ viewport: { width: 1400, height: 1100 } });
const errs = [];
p.on("pageerror", (e) => errs.push("PAGEERROR: " + e.message));
p.on("console", (m) => { if (m.type() === "error") errs.push("CONSOLE: " + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log("  ok   " + l); }
  catch (e) { console.log("  FAIL " + l + " :: " + String(e.message).split(String.fromCharCode(10)).slice(0, 3).join(" | ")); errs.push(l); } };

const sprache = async (code) => {
  await p.goto(B);
  await p.evaluate((c) => localStorage.setItem("dnd:sprache", c), code);
  await p.goto(B);
  await p.waitForFunction(() => !!window.DND_DATA && !!window.DND_I18N && !!window.DND_SHEET);
  await p.waitForTimeout(400);
};
const volk = () => p.evaluate(() => {
  const r = window.DND_DATA.races.find((x) => x.slug === "elf-shadar-kai");
  return r ? { name: r.name, speed: r.speed, boni: r.abilityBonuses, traits: r.traits,
    description: r.description, parent: r.parentRace, quelle: r.source } : null;
});

await p.goto(B);
await p.evaluate(() => localStorage.clear());
await sprache("de");

await step("der Schattenelf steht im Bestand", async () => {
  const v = await volk();
  if (!v) throw new Error("fehlt");
  if (v.name !== "Schattenelf (Shadar-kai)") throw new Error("Name: " + v.name);
  if (v.boni.dexterity !== 2 || v.boni.wisdom !== 1) throw new Error("Boni: " + JSON.stringify(v.boni));
  if (v.speed !== 30) throw new Error("Bewegungsrate: " + v.speed);
  if (v.parent !== "elf") throw new Error("Stammvolk: " + v.parent);
});

await step("der Elf führt ihn als Untervolk", async () => {
  const d = await p.evaluate(() => {
    const e = window.DND_DATA.races.find((x) => x.slug === "elf");
    return (e.subraces || []).map((s) => s.slug);
  });
  if (!d.includes("elf-shadar-kai")) throw new Error(d.join(","));
});

await step("jedes Merkmal hat einen Text", async () => {
  const v = await volk();
  const fehlt = await p.evaluate((t) => t.filter((n) => !window.DND_DATA.featureTexts?.[n]
    && !(window.DND_DATA.merkmalstexte || {})[n]), v.traits);
  // Die Textquelle heißt je nach Stand anders - deshalb über die Detailseite prüfen.
  await p.goto(BASE + "/#/compendium/races/elf-shadar-kai");
  await p.waitForTimeout(500);
  const t = (await p.innerText("main")).replace(/\s+/g, " ");
  for (const s of ["Schattenelf", "Nekrotische Resistenz", "Segen der Rabenkönigin", "Resistenz gegen nekrotischen Schaden", "9 Meter", "eigene Arbeit"]) {
    if (!t.includes(s)) throw new Error(`"${s}" fehlt: ` + t.slice(0, 240));
  }
});

await step("Boni, Sprachen und Bewegungsrate landen auf dem Bogen", async () => {
  const d = await p.evaluate(() => {
    const held = {
      id: "sk1", name: "Prüfling", className: "rogue",
      classes: [{ classSlug: "rogue", level: 3 }], race: "elf-shadar-kai", background: "criminal",
      abilities: { strength: 10, dexterity: 14, constitution: 12, intelligence: 10, wisdom: 10, charisma: 10 },
      skillProficiencies: [], languages: ["Gemeinsprache", "Elfisch"], inventory: [], knownSpellIds: [],
      notes: [], hp: { current: 20, max: 20, temp: 0 }, spellSlots: {}, conditions: [],
      attunement: [], currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 }, spentHitDice: 0,
      deathSaves: { successes: 0, failures: 0 }, inspiration: false,
    };
    const x = window.DND_SHEET.derive(held);
    return { ges: x.scores.dexterity, wei: x.scores.wisdom, speed: x.speed };
  });
  if (d.ges !== 16 || d.wei !== 11) throw new Error(JSON.stringify(d));
  if (d.speed !== 9) throw new Error("Bewegungsrate: " + d.speed);
});

await step("im Assistenten wählbar", async () => {
  const ok = await p.evaluate(() => {
    const w = (window.DND_DATA.races || []).filter((r) => !r.isParentRace);
    return w.some((r) => r.slug === "elf-shadar-kai");
  });
  if (!ok) throw new Error("nicht wählbar");
});

await sprache("en");

await step("englische Fassung ohne deutsche Reste", async () => {
  const v = await volk();
  if (v.name !== "Shadar-kai (elf)") throw new Error("Name: " + v.name);
  if (/[ÄÖÜäöüß]/.test(v.description)) throw new Error("Beschreibung noch deutsch");
  await p.goto(BASE + "/#/compendium/races/elf-shadar-kai");
  await p.waitForTimeout(600);
  const t = (await p.innerText("main")).replace(/\s+/g, " ");
  for (const s of ["Necrotic Resistance", "Blessing of the Raven Queen", "resistance to necrotic damage", "30 feet", "30 ft"]) {
    if (!t.includes(s)) throw new Error(`"${s}" fehlt: ` + t.slice(0, 300));
  }
  if (/[ÄÖÜäöüß]/.test(t)) throw new Error("deutscher Rest: " + (t.match(/.{30}[ÄÖÜäöüß].{30}/) || [""])[0]);
});

console.log(errs.length ? "FEHLSCHLAEGE: " + errs.length : "alles gruen");
if (errs.length) { console.log(errs.slice(0, 12).join("\n")); process.exitCode = 1; }
await b.close();
