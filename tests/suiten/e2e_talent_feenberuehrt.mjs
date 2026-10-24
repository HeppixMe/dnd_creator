// Feenberührt - das erste Talent aus einem Band jenseits des SRD.
//
// Nachgeprüft: die offene SRD-Schnittstelle führt unter /feats genau EIN
// Talent (Grappler). Feenberührt steht in Tashas Kessel voller Alles. Es gilt
// also der Rahmen aus CLAUDE.md - Name, Attributswahl und Mechanik übernommen
// (Spielmechanik ist nicht schutzfähig), die Prosa in beiden Sprachen eigene
// Arbeit.
//
// Drei Dinge sind daran prüfenswert:
//
//   1. Die Attributswahl. Das Talent gibt +1 auf Intelligenz, Weisheit ODER
//      Charisma - also ein Halbtalent mit drei Möglichkeiten. Bisher hatte
//      kein Talent mehr als zwei.
//   2. Die Herkunftszeile. Talente aus dem SRD haben kein `source`; dieses
//      hat eines, und damit heißt die Zeile erstmals "Talent · <Buch>".
//   3. Der englische Text. Talente führen ihren Regeltext in `text`, nicht in
//      `description` - die Sprachschicht schrieb bisher nur `description`,
//      sodass das deutsche `text` auch auf Englisch gewann.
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
  await p.waitForTimeout(600);
};

await p.goto(B);
await p.evaluate(() => localStorage.clear());
await sprache("de");

// --- Der Eintrag ---------------------------------------------------------
await step("das Talent steht im Bestand und nennt sein Buch", async () => {
  const t = await p.evaluate(() => {
    const f = (window.DND_DATA.feats || []).find((x) => x.slug === "fey-touched");
    return f ? { name: f.name, ability: f.ability, prereq: f.prereq, quelle: f.source,
      hat: typeof f.text === "string" && f.text.length > 80 } : null;
  });
  if (!t) throw new Error("Talent fehlt");
  if (t.name !== "Feenberührt") throw new Error("Name: " + t.name);
  if (t.prereq !== null) throw new Error("Voraussetzung gesetzt: " + JSON.stringify(t.prereq));
  if (!t.quelle || !/Tasha/.test(t.quelle)) throw new Error("Quelle: " + t.quelle);
  if (!t.hat) throw new Error("kein eigener Regeltext");
});

await step("die Attributswahl umfasst Intelligenz, Weisheit und Charisma", async () => {
  const c = await p.evaluate(() =>
    (window.DND_DATA.feats || []).find((x) => x.slug === "fey-touched")?.ability?.choices);
  if (!Array.isArray(c)) throw new Error("keine Wahl: " + JSON.stringify(c));
  if (c.slice().sort().join() !== "charisma,intelligence,wisdom") throw new Error(c.join(","));
});

await step("der Eintrag wird nur einmal angehängt", async () => {
  const r = await p.evaluate(() => ({
    anzahl: (window.DND_DATA.feats || []).filter((x) => x.slug === "fey-touched").length,
    gemeldet: window.DND_DATA.buchTalenteErgaenzt,
  }));
  if (r.anzahl !== 1) throw new Error("Einträge: " + r.anzahl);
  if (r.gemeldet !== 1) throw new Error("gemeldet: " + r.gemeldet);
});

await step("der Regeltext nennt beide Zauber und die Schulen", async () => {
  const t = await p.evaluate(() =>
    (window.DND_DATA.feats || []).find((x) => x.slug === "fey-touched").text);
  for (const wort of ["Nebelschritt", "Erkenntnis", "Verzauberung", "1. Grades", "langer Rast"]) {
    if (!t.includes(wort)) throw new Error("fehlt: " + wort);
  }
  // Nebelschritt ist ein Zauber des 2. Grades - die Grad-Angabe gilt nur für
  // den frei gewählten zweiten Zauber, nicht für ihn.
  const ms = await p.evaluate(() =>
    window.DND_DATA.spells.find((s) => s.slug === "srd-misty-step"));
  if (!ms || ms.name !== "Nebelschritt" || ms.level !== 2) throw new Error(JSON.stringify(ms && [ms.name, ms.level]));
});

// --- Die Talentseite -----------------------------------------------------
await step("die Talentseite zeigt Buch, Voraussetzung und Attributsbonus", async () => {
  await p.goto(B + "#/compendium/feats/fey-touched");
  await p.waitForTimeout(700);
  const t = await p.evaluate(() => document.querySelector("#app").textContent.replace(/\s+/g, " "));
  if (!/Talente · Quelle: Tasha's Cauldron of Everything/.test(t)) throw new Error("Herkunft: " + t.slice(0, 200));
  if (!/Voraussetzungkeine/.test(t)) throw new Error("Voraussetzung: " + t.slice(0, 300));
  if (!/Intelligenz oder Weisheit oder Charisma \+1 \(bis Höchstwert 20\)/.test(t)) {
    throw new Error("Attributsbonus: " + t.slice(0, 400));
  }
});

await step("das Talent steht in der Liste der Talente", async () => {
  await p.goto(B + "#/compendium/feats");
  await p.waitForTimeout(700);
  const da = await p.evaluate(() => /Feenberührt/.test(document.querySelector("#app").textContent));
  if (!da) throw new Error("nicht in der Liste");
});

// --- Im Assistenten wählbar ----------------------------------------------
// Ein Kämpfer auf Stufe 4 hat eine Steigerungsstufe; dort muss das Talent
// samt seiner drei Attributsmöglichkeiten zur Wahl stehen.
await step("das Talent lässt sich auf einer Steigerungsstufe wählen", async () => {
  const r = await p.evaluate(() => {
    const held = {
      id: "ft", name: "Probe", className: "fighter",
      classes: [{ classSlug: "fighter", level: 4 }], race: "human", background: "soldier",
      abilities: { strength: 15, dexterity: 14, constitution: 13, intelligence: 12, wisdom: 10, charisma: 8 },
      featChoices: { "fighter:4": { slug: "fey-touched", ability: "intelligence" } },
      asiChoices: {}, skillProficiencies: [], languages: ["Gemeinsprache"], inventory: [],
      knownSpellIds: [], notes: [], hp: { current: 28, max: 28, temp: 0 },
      spellSlots: {}, conditions: [], attunement: [],
      currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 }, spentHitDice: 0,
      deathSaves: { successes: 0, failures: 0 }, inspiration: false,
    };
    const R = window.DND_RULES;
    return { slots: [...R.slotKeysFor(R.classEntries(held), held.race)],
             boni: R.featBonusTotals(held.featChoices,
               R.slotKeysFor(R.classEntries(held), held.race)) };
  });
  if (!r.slots.includes("fighter:4")) throw new Error("kein Slot: " + JSON.stringify(r.slots));
  if (r.boni.intelligence !== 1) throw new Error("Wahl wirkt nicht: " + JSON.stringify(r.boni));
});

await step("der gewählte Attributspunkt wirkt und nur einmal", async () => {
  const r = await p.evaluate(() => {
    const basis = {
      id: "ft2", name: "Probe", className: "fighter",
      classes: [{ classSlug: "fighter", level: 4 }], race: "human", background: "soldier",
      abilities: { strength: 15, dexterity: 14, constitution: 13, intelligence: 12, wisdom: 10, charisma: 8 },
      asiChoices: {}, skillProficiencies: [], languages: ["Gemeinsprache"], inventory: [],
      knownSpellIds: [], notes: [], hp: { current: 28, max: 28, temp: 0 },
      spellSlots: {}, conditions: [], attunement: [],
      currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 }, spentHitDice: 0,
      deathSaves: { successes: 0, failures: 0 }, inspiration: false,
    };
    const R = window.DND_RULES;
    const boni = (fc) => R.featBonusTotals(fc, R.slotKeysFor(R.classEntries(basis), basis.race));
    return {
      leer: boni({}),
      mitInt: boni({ "fighter:4": { slug: "fey-touched", ability: "intelligence" } }),
      mitCha: boni({ "fighter:4": { slug: "fey-touched", ability: "charisma" } }),
      fremderSlot: boni({ "fighter:8": { slug: "fey-touched", ability: "intelligence" } }),
    };
  });
  if (Object.keys(r.leer).length) throw new Error("Bonus ohne Wahl: " + JSON.stringify(r.leer));
  if (r.mitInt.intelligence !== 1) throw new Error("Intelligenz: " + JSON.stringify(r.mitInt));
  if (r.mitInt.charisma) throw new Error("Charisma mitgewandert: " + JSON.stringify(r.mitInt));
  if (r.mitCha.charisma !== 1) throw new Error("Charisma: " + JSON.stringify(r.mitCha));
  if (r.mitCha.intelligence) throw new Error("Intelligenz mitgewandert: " + JSON.stringify(r.mitCha));
  // Ein Kämpfer auf Stufe 4 hat keinen Slot "fighter:8" - die Wahl dort darf
  // nicht wirken.
  if (Object.keys(r.fremderSlot).length) {
    throw new Error("Bonus aus ungültigem Slot: " + JSON.stringify(r.fremderSlot));
  }
});

// --- Englisch ------------------------------------------------------------
await step("Name und Regeltext stehen auf Englisch da", async () => {
  await sprache("en");
  const t = await p.evaluate(() => {
    const f = (window.DND_DATA.feats || []).find((x) => x.slug === "fey-touched");
    return { name: f.name, text: f.text };
  });
  if (t.name !== "Fey Touched") throw new Error("Name: " + t.name);
  if (!/Feywild/.test(t.text)) throw new Error("Text deutsch geblieben: " + t.text.slice(0, 120));
  for (const rest of ["Feenwildnis", "Höchstwert", "Zauberplatz", "Nebelschritt"]) {
    if (t.text.includes(rest)) throw new Error("deutscher Rest: " + rest);
  }
});

await step("die Talentseite bleibt auf Englisch ohne deutsche Reste", async () => {
  await p.goto(B + "#/compendium/feats/fey-touched");
  await p.waitForTimeout(900);
  const t = await p.evaluate(() => document.querySelector("#app").textContent.replace(/\s+/g, " "));
  if (!/Feats · Source: Tasha's Cauldron of Everything/.test(t)) throw new Error("Herkunft: " + t.slice(0, 200));
  if (!/PrerequisitenoneAbility score increase/.test(t)) throw new Error("Beschriftungen: " + t.slice(0, 300));
  if (!/Intelligence or Wisdom or Charisma \+1 \(up to a maximum of 20\)/.test(t)) {
    throw new Error("Attributsliste: " + t.slice(0, 400));
  }
  for (const rest of ["Talente ·", "Voraussetzung", "Attributsbonus", "Feenberührt", "Intelligenz", "Weisheit"]) {
    if (t.includes(rest)) throw new Error("deutsch geblieben: " + rest);
  }
});

await step("der Weg zurück ins Deutsche bleibt offen", async () => {
  await sprache("de");
  const t = await p.evaluate(() => {
    const f = (window.DND_DATA.feats || []).find((x) => x.slug === "fey-touched");
    return { name: f.name, text: f.text };
  });
  if (t.name !== "Feenberührt") throw new Error("Name: " + t.name);
  if (!/Feenwildnis/.test(t.text)) throw new Error("Text englisch geblieben: " + t.text.slice(0, 120));
});

await step("die Talente des SRD bleiben von der Umstellung unberührt", async () => {
  const r = await p.evaluate(() => {
    const f = (window.DND_DATA.feats || []).find((x) => x.slug === "alert");
    return { name: f.name, text: f.text, beschreibung: f.description };
  });
  if (!/überrumpeln/.test(r.text || "")) throw new Error("Regeltext verloren: " + JSON.stringify(r));
  if (r.name !== "Wachsam") throw new Error("Name: " + r.name);
});

await b.close();
console.log(errs.length ? "FAILS: " + errs.length : "alle ok");
process.exit(errs.length ? 1 : 0);
