// Mensch (Variante): zwei freie Attributspunkte, eine freie Fertigkeit und
// ein Talent schon auf Stufe 1.
//
// Nachgeprüft über die offene SRD-Schnittstelle: /races/human führt keine
// Untervölker, und /feats kennt genau ein Talent (Grappler). Die Variante ist
// also Inhalt des Spielerhandbuchs - Name und Mechanik übernommen, die Prosa
// eigene Arbeit.
//
// Der Talent-Slot ist das Neue daran: bisher kamen Talente ausschließlich aus
// Steigerungsstufen der Klasse ("fighter:4"). Der Slot des Volkes heißt
// "race:human-variant" und hängt an keiner Stufe - er muss ab Stufe 1 gelten,
// beim Absenken der Stufe bleiben und beim Wechsel des Volkes verschwinden.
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
  await p.waitForFunction(() => !!window.DND_DATA && !!window.DND_RULES);
  await p.waitForTimeout(400);
};

// Ein Kämpfer auf Stufe 1 mit der Variante: zwei freie +1, eine Fertigkeit
// und ein Halbtalent (+1 Konstitution) im Volks-Slot.
const HELD = {
  id: "vh1", name: "Probe", className: "fighter",
  classes: [{ classSlug: "fighter", level: 1 }], race: "human-variant", background: "soldier",
  abilities: { strength: 15, dexterity: 14, constitution: 13, intelligence: 12, wisdom: 10, charisma: 8 },
  raceAbilityChoices: ["strength", "constitution"], raceSkillProficiencies: ["athletics"],
  featChoices: { "race:human-variant": { slug: "resilient", ability: "constitution" } },
  asiChoices: {}, skillProficiencies: ["athletics"], languages: ["Gemeinsprache"],
  inventory: [], knownSpellIds: [], notes: [], hp: { current: 12, max: 12, temp: 0 },
  spellSlots: {}, conditions: [], attunement: [],
  currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 }, spentHitDice: 0,
  deathSaves: { successes: 0, failures: 0 }, inspiration: false,
};

await p.goto(B);
await p.evaluate(() => localStorage.clear());
await sprache("de");

// --- Der Eintrag ---------------------------------------------------------
await step("das Volk steht im Bestand und stammt aus dem Regelwerk", async () => {
  const v = await p.evaluate(() => {
    const r = (window.DND_DATA.races || []).find((x) => x.slug === "human-variant");
    return r ? { name: r.name, size: r.size, speed: r.speed, boni: r.abilityBonuses,
      traits: r.traits, quelle: r.source, homebrew: r.isHomebrew } : null;
  });
  if (!v) throw new Error("Volk fehlt");
  if (v.name !== "Mensch (Variante)") throw new Error("Name: " + v.name);
  if (v.quelle !== "PHB" || v.homebrew) throw new Error("Quelle: " + v.quelle + ", homebrew " + v.homebrew);
  // Keine festen Boni - beide +1 sind frei.
  if (Object.keys(v.boni || {}).length) throw new Error("feste Boni: " + JSON.stringify(v.boni));
  if (v.speed !== 30 || v.size !== "Mittelgroß") throw new Error(`${v.speed} ft, ${v.size}`);
});

await step("der gewöhnliche Mensch bleibt unverändert", async () => {
  const v = await p.evaluate(() => {
    const r = (window.DND_DATA.races || []).find((x) => x.slug === "human");
    return { boni: r.abilityBonuses, name: r.name };
  });
  // +1 auf alle sechs, so wie das SRD ihn führt.
  const summe = Object.values(v.boni).reduce((a, c) => a + c, 0);
  if (Object.keys(v.boni).length !== 6 || summe !== 6) throw new Error(JSON.stringify(v.boni));
});

await step("die Wahlmöglichkeiten stehen in den Regeln", async () => {
  const d = await p.evaluate(() => {
    const R = window.DND_RULES;
    return { att: R.raceAbilityChoiceFor("human-variant"), fert: R.raceSkillChoicesFor("human-variant"),
      talent: R.raceFeatSlotFor("human-variant"), sprachen: R.languageAllowance("human-variant", "") };
  });
  if (JSON.stringify(d.att) !== JSON.stringify({ count: 2, amount: 1 })) throw new Error("Attribute: " + JSON.stringify(d.att));
  if (d.fert !== 1) throw new Error("Fertigkeiten: " + d.fert);
  if (d.talent !== "race:human-variant") throw new Error("Talent-Slot: " + d.talent);
  if (d.sprachen.choices !== 1) throw new Error("Sprachen: " + JSON.stringify(d.sprachen));
});

// --- Die Mechanik --------------------------------------------------------
await step("zwei freie +1 landen auf den gewählten Attributen", async () => {
  const d = await p.evaluate(() => {
    const R = window.DND_RULES;
    const v = window.DND_DATA.races.find((x) => x.slug === "human-variant");
    return { zwei: R.raceAbilityTotals(v, ["strength", "dexterity"]),
      // Mehr als zwei genannt: nur die ersten beiden zählen.
      drei: R.raceAbilityTotals(v, ["strength", "dexterity", "charisma"]),
      // Derselbe Wert doppelt: zählt einmal.
      doppelt: R.raceAbilityTotals(v, ["strength", "strength"]) };
  });
  if (JSON.stringify(d.zwei) !== JSON.stringify({ strength: 1, dexterity: 1 })) throw new Error("zwei: " + JSON.stringify(d.zwei));
  if (JSON.stringify(d.drei) !== JSON.stringify({ strength: 1, dexterity: 1 })) throw new Error("drei: " + JSON.stringify(d.drei));
  if (JSON.stringify(d.doppelt) !== JSON.stringify({ strength: 1 })) throw new Error("doppelt: " + JSON.stringify(d.doppelt));
});

await step("der Talent-Slot gilt schon auf Stufe 1", async () => {
  const d = await p.evaluate((h) => {
    const R = window.DND_RULES;
    return { variante: [...R.slotKeysFor(h.classes, "human-variant")],
      elf: [...R.slotKeysFor(h.classes, "elf-high")] };
  }, HELD);
  if (!d.variante.includes("race:human-variant")) throw new Error("Slot fehlt: " + JSON.stringify(d.variante));
  // Ein Kämpfer auf Stufe 1 hat sonst keine Steigerung - beim Elfen also leer.
  if (d.elf.length) throw new Error("Elf hat Slots: " + JSON.stringify(d.elf));
});

await step("das Talent wirkt auf dem Charakterbogen", async () => {
  const d = await p.evaluate((h) => {
    const x = window.DND_SHEET.derive(h);
    return { staerke: x.scores.strength, konstitution: x.scores.constitution };
  }, HELD);
  // Stärke 15 + 1 (Volkswahl) = 16.
  if (d.staerke !== 16) throw new Error("Stärke: " + d.staerke);
  // Konstitution 13 + 1 (Volkswahl) + 1 (Halbtalent) = 15.
  if (d.konstitution !== 15) throw new Error("Konstitution: " + d.konstitution);
});

await step("beim Wechsel des Volkes fällt das Talent weg", async () => {
  const d = await p.evaluate((h) => {
    const R = window.DND_RULES;
    const alsElf = { ...h, race: "elf-high" };
    return {
      variante: R.featsOf(h.featChoices, R.slotKeysFor(h.classes, h.race)).length,
      elf: R.featsOf(alsElf.featChoices, R.slotKeysFor(alsElf.classes, alsElf.race)).length,
      // Und die +1 des Halbtalents gilt dann auch nicht mehr.
      konElf: window.DND_SHEET.derive(alsElf).scores.constitution,
    };
  }, HELD);
  if (d.variante !== 1) throw new Error("Variante: " + d.variante + " Talente");
  if (d.elf !== 0) throw new Error("Elf behält " + d.elf + " Talente");
  // Hochelf: +2 Geschicklichkeit, +1 Intelligenz - nichts auf Konstitution.
  if (d.konElf !== 13) throw new Error("Konstitution als Elf: " + d.konElf);
});

await step("ein Talent aus einer Klassenstufe bleibt davon unberührt", async () => {
  const d = await p.evaluate((h) => {
    const R = window.DND_RULES;
    const held = { ...h, classes: [{ classSlug: "fighter", level: 4 }],
      featChoices: { ...h.featChoices, "fighter:4": { slug: "alert" } } };
    return { slots: [...R.slotKeysFor(held.classes, held.race)].sort(),
      talente: R.featsOf(held.featChoices, R.slotKeysFor(held.classes, held.race)).map((f) => f.key).sort() };
  }, HELD);
  if (JSON.stringify(d.slots) !== JSON.stringify(["fighter:4", "race:human-variant"])) throw new Error(JSON.stringify(d.slots));
  if (d.talente.length !== 2) throw new Error("Talente: " + JSON.stringify(d.talente));
});

// --- Im Assistenten ------------------------------------------------------
await step("der Talent-Schritt erscheint schon auf Stufe 1", async () => {
  await p.evaluate(() => {
    localStorage.setItem("dnd:wizardDraft", JSON.stringify({
      className: "fighter", targetLevel: 1, race: "human-variant", background: "soldier",
      subclass: "", multiclass: [], knownSpellIds: [], extraSpells: {},
      abilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
      raceAbilityChoices: [], raceSkillProficiencies: [], asiChoices: {}, featChoices: {},
      name: "Probe", skillProficiencies: [], languages: ["Gemeinsprache"], inventory: [],
      notes: [], hp: { current: null, max: null, temp: 0 }, spellSlots: {}, conditions: [],
      attunement: [], currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
      wizardStep: "asi", wizardUpdatedAt: new Date().toISOString(),
    }));
  });
  await p.goto(BASE + "/#/characters/new");
  await p.reload();
  await p.waitForTimeout(1500);
  const t = (await p.innerText("main")).replace(/\s+/g, " ");
  if (!/Attributssteigerungen und Talente/.test(t)) throw new Error("falscher Schritt: " + t.slice(0, 120));
  if (!/Mensch \(Variante\) – Talent auf Stufe 1/.test(t)) throw new Error("Volks-Slot fehlt: " + t.slice(0, 300));
  // Beim Volks-Slot gibt es nichts umzuschalten - nur die Talentwahl.
  const d = await p.evaluate(() => ({
    waehler: !!document.querySelector('[data-feat-choose="race:human-variant"]'),
    umschalter: document.querySelectorAll('input[name="mode-race:human-variant"]').length,
  }));
  if (!d.waehler) throw new Error("kein Talentwähler");
  if (d.umschalter) throw new Error(d.umschalter + " Umschalter beim Volks-Slot");
});

// --- Englisch ------------------------------------------------------------
await sprache("en");

await step("Name, Text und Merkmale stehen englisch da", async () => {
  await p.goto(BASE + "/#/compendium/races/human-variant");
  await p.waitForTimeout(700);
  const t = (await p.innerText("main")).replace(/\s+/g, " ");
  for (const s of ["Human (variant)", "One skill of your choice", "One feat of your choice",
                   "already at 1st level", "Player's Handbook"]) {
    if (!t.includes(s)) throw new Error(`"${s}" fehlt: ` + t.slice(0, 300));
  }
  for (const s of ["Mensch (Variante)", "Eine Fertigkeit nach Wahl", "eigene Arbeit"]) {
    if (t.includes(s)) throw new Error(`"${s}" noch deutsch`);
  }
});

await step("zurück auf Deutsch steht wieder der deutsche Eintrag da", async () => {
  await sprache("de");
  const n = await p.evaluate(() => window.DND_DATA.races.find((r) => r.slug === "human-variant").name);
  if (n !== "Mensch (Variante)") throw new Error("Name: " + n);
});

console.log(errs.length ? "FEHLSCHLAEGE: " + errs.length : "alles gruen");
if (errs.length) { console.log(errs.slice(0, 12).join("\n")); process.exitCode = 1; }
await b.close();
