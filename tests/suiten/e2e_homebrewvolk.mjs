// Homebrew-Völker aus js/data-races-homebrew.js.
//
// Die 26 Homebrew-Völker in js/data.js sind auto-generiert und tabu; was
// dieses Projekt selbst entwirft, kommt über ein Overlay dazu. Diese Suite
// prüft den Weg vom Eintrag bis auf den Charakterbogen - und dass die Regeln
// aus CLAUDE.md eingehalten sind: metrische Vielfache von 1,5 m, eine
// englische Fassung für jeden neuen deutschen Text, ein Merkmalstext zu
// jedem Merkmalsnamen.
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
  await p.waitForFunction(() => !!window.DND_DATA && !!window.DND_I18N);
  await p.waitForTimeout(400);
};
const volk = (slug) => p.evaluate((s) => {
  const r = (window.DND_DATA.races || []).find((x) => x.slug === s);
  return r ? { name: r.name, size: r.size, speed: r.speed, boni: r.abilityBonuses,
    traits: r.traits, description: r.description, quelle: r.source, homebrew: r.isHomebrew } : null;
}, slug);

await p.goto(B);
await p.evaluate(() => localStorage.clear());
await sprache("de");

// --- Der Eintrag ---------------------------------------------------------
await step("das Overlay trägt sein Volk nach", async () => {
  const n = await p.evaluate(() => window.DND_DATA.homebrewVoelkerErgaenzt);
  if (n !== 1) throw new Error("ergänzt: " + n + " (erwartet 1)");
});

await step("die Simianer stehen im Bestand", async () => {
  const v = await volk("homebrew-simian");
  if (!v) throw new Error("Volk fehlt");
  if (v.name !== "Simianer (Homebrew)") throw new Error("Name: " + v.name);
  if (v.size !== "Mittelgroß") throw new Error("Größe: " + v.size);
  if (!v.homebrew || v.quelle !== "HOMEBREW") throw new Error("nicht als Homebrew geführt");
  const soll = { dexterity: 2, strength: 1 };
  if (JSON.stringify(v.boni) !== JSON.stringify(soll)) throw new Error("Boni: " + JSON.stringify(v.boni));
});

await step("kein Volk steht doppelt im Bestand", async () => {
  const doppelt = await p.evaluate(() => {
    const zahl = {};
    for (const r of window.DND_DATA.races || []) zahl[r.slug] = (zahl[r.slug] || 0) + 1;
    return Object.entries(zahl).filter(([, n]) => n > 1).map(([s]) => s);
  });
  if (doppelt.length) throw new Error(doppelt.join(", "));
});

await step("die Bewegungsrate ist ein Vielfaches von 1,5 m", async () => {
  const d = await p.evaluate(() => {
    const r = window.DND_DATA.races.find((x) => x.slug === "homebrew-simian");
    const m = window.DND_RULES.metersFromFeet(r.speed);
    return { fuss: r.speed, meter: m, text: window.DND_RULES.speedText(r.speed),
      glatt: Math.abs(m / 1.5 - Math.round(m / 1.5)) < 1e-9 };
  });
  if (!d.glatt) throw new Error(`${d.fuss} ft = ${d.meter} m - kein Vielfaches von 1,5 m`);
  if (d.text !== "9 m") throw new Error("Text: " + d.text);
});

await step("jedes Merkmal hat einen Text", async () => {
  const ohne = await p.evaluate(() => {
    const r = window.DND_DATA.races.find((x) => x.slug === "homebrew-simian");
    return (r.traits || []).filter((t) => !window.DND_DATA.merkmalsText(t));
  });
  if (ohne.length) throw new Error("ohne Text: " + ohne.join(", "));
});

await step("die Beschreibung wird aus dem Grundtext zusammengebaut", async () => {
  const v = await volk("homebrew-simian");
  // js/data-enrich.js hängt Statur, Bewegungsrate, Boni und Merkmale an.
  for (const teil of ["Greifschwanz", "9 m", "Geschicklichkeit +2", "Mittelgroß"]) {
    if (!v.description.includes(teil)) throw new Error(`"${teil}" fehlt in der Beschreibung`);
  }
});

// --- Im Spiel ------------------------------------------------------------
await step("das Volk ist im Assistenten wählbar", async () => {
  const d = await p.evaluate(() => {
    const waehlbar = (window.DND_DATA.races || []).filter((r) => !r.isParentRace);
    return { drin: waehlbar.some((r) => r.slug === "homebrew-simian"), zahl: waehlbar.length };
  });
  if (!d.drin) throw new Error("nicht wählbar, " + d.zahl + " Völker zur Wahl");
});

await step("die Attributsboni landen auf dem Charakterbogen", async () => {
  const d = await p.evaluate(() => {
    const held = {
      id: "sim1", name: "Prüfling", className: "rogue",
      classes: [{ classSlug: "rogue", level: 3 }], race: "homebrew-simian", background: "criminal",
      abilities: { strength: 10, dexterity: 14, constitution: 12, intelligence: 10, wisdom: 10, charisma: 10 },
      skillProficiencies: [], languages: ["Gemeinsprache"], inventory: [], knownSpellIds: [],
      notes: [], hp: { current: 20, max: 20, temp: 0 }, spellSlots: {}, conditions: [],
      attunement: [], currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 }, spentHitDice: 0,
      deathSaves: { successes: 0, failures: 0 }, inspiration: false,
    };
    const x = window.DND_SHEET.derive(held);
    return { ges: x.scores.dexterity, sta: x.scores.strength, speed: x.speed };
  });
  // 14 + 2 Geschicklichkeit, 10 + 1 Stärke, Bewegungsrate 9 m.
  if (d.ges !== 16) throw new Error("Geschicklichkeit: " + d.ges);
  if (d.sta !== 11) throw new Error("Stärke: " + d.sta);
  if (d.speed !== 9) throw new Error("Bewegungsrate: " + d.speed);
});

await step("die Volksseite zeigt Merkmale und Herkunftsnachweis", async () => {
  await p.goto(BASE + "/#/compendium/races/homebrew-simian");
  await p.waitForTimeout(500);
  const t = (await p.innerText("main")).replace(/\s+/g, " ");
  for (const s of ["Simianer", "Greifschwanz", "Trittsicher", "Übung in Akrobatik", "9 m", "HOMEBREW"]) {
    if (!t.includes(s)) throw new Error(`"${s}" fehlt: ` + t.slice(0, 200));
  }
  if (!/eigene Arbeit/.test(t)) throw new Error("Herkunftsnachweis fehlt");
});

// --- Englisch ------------------------------------------------------------
await sprache("en");

await step("Name und Beschreibung stehen englisch da", async () => {
  const v = await volk("homebrew-simian");
  if (v.name !== "Simian (homebrew)") throw new Error("Name: " + v.name);
  if (/[ÄÖÜäöüß]/.test(v.description)) throw new Error("Beschreibung noch deutsch: " + v.description.slice(0, 120));
  if (!/prehensile tail/i.test(v.description)) throw new Error("Grundtext fehlt: " + v.description.slice(0, 120));
  if (!/canopies/i.test(v.description)) throw new Error("neuer Grundtext fehlt: " + v.description.slice(0, 160));
});

await step("die neuen Merkmale und ihre Texte sind übersetzt", async () => {
  await p.goto(BASE + "/#/compendium/races/homebrew-simian");
  await p.waitForTimeout(600);
  const t = (await p.innerText("main")).replace(/\s+/g, " ");
  for (const s of ["Prehensile Tail", "Sure-Footed", "Proficiency in Acrobatics",
                   "Your tail can grasp", "advantage on saving throws", "Acrobatics skill"]) {
    if (!t.includes(s)) throw new Error(`"${s}" fehlt: ` + t.slice(0, 300));
  }
  // Was dieses Volk mitbringt, darf nicht deutsch stehen bleiben.
  for (const s of ["Greifschwanz", "Trittsicher", "Übung in Akrobatik", "eigene Arbeit"]) {
    if (t.includes(s)) throw new Error(`"${s}" noch deutsch`);
  }
});

await step("die Bewegungsrate steht in Fuß", async () => {
  const t = (await p.innerText("main")).replace(/\s+/g, " ");
  if (!/30 ft/.test(t)) throw new Error("30 ft fehlt: " + t.slice(0, 200));
});

await step("zurück auf Deutsch steht wieder der deutsche Eintrag da", async () => {
  await sprache("de");
  const v = await volk("homebrew-simian");
  if (v.name !== "Simianer (Homebrew)") throw new Error("Name: " + v.name);
  if (!/Greifschwanz/.test(v.description)) throw new Error("Beschreibung: " + v.description.slice(0, 120));
});

console.log(errs.length ? "FEHLSCHLAEGE: " + errs.length : "alles gruen");
if (errs.length) { console.log(errs.slice(0, 12).join("\n")); process.exitCode = 1; }
await b.close();
