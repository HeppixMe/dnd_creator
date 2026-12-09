// Fachliche Korrekturen an Attributen, Trefferpunkten und Schaden.
//
// Eine Durchsicht gegen SRD 5.1 und Spielerhandbuch fand an vielen Stellen
// falsche Zahlen. Diese Suite haelt die Korrekturen fest:
//
//   Trefferpunkte  Multiklassen im Assistenten, rueckwirkende Konstitution
//                  beim Aufstieg, Mindestregel je Stufe, Berserkeraxt,
//                  Todesrettungswuerfe bei Rast und Heilung
//   Attribute      Primaler Champion (Barbar 20: STR/KON +4, bis 24)
//   Angriff        Waffenuebungen des Volks, Initiative (Wachsam,
//                  Vielseitigkeit, Ueberschreibung), Bogenschiessen beim
//                  Wurfpfeil, Netz ohne Schaden, Kampfkunst nur ohne
//                  Ruestung, Kneipenschlaeger, magische Waffen
//   Monster        Zusatzschaden, Angriffsbonus laut SRD, Kultfanatiker
//   Texte          Merkmale mit falschen Zahlen
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
const B = BASE + "/index.html";

const b = await chromium.launch(BROWSER);
const p = await b.newPage({ viewport: { width: 1500, height: 1000 } });
const errs = [];
p.on("pageerror", (e) => errs.push("PAGEERROR: " + e.message));
p.on("console", (m) => { if (m.type() === "error") errs.push("CONSOLE: " + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log("  ok   " + l); }
  catch (e) { console.log("  FAIL " + l + " :: " + String(e.message).split(String.fromCharCode(10)).slice(0, 3).join(" | ")); errs.push(l); } };

await p.goto(B);
await p.evaluate(() => localStorage.clear());
await p.waitForFunction(() => !!window.DND_RULES && !!window.DND_SHEET);
await p.waitForTimeout(400);

const HELD = {
  id: "rk", name: "Probe", className: "fighter", subclass: "champion", targetLevel: 3,
  classes: [{ classSlug: "fighter", level: 3, subclass: "champion" }], race: "human", background: "soldier",
  abilities: { strength: 15, dexterity: 14, constitution: 13, intelligence: 10, wisdom: 10, charisma: 8 },
  featChoices: {}, asiChoices: {}, skillProficiencies: [], languages: ["Gemeinsprache"],
  inventory: [], knownSpellIds: [], preparedSpellIds: [], notes: [],
  hp: { current: 1, max: 1, temp: 0 }, spellSlots: {}, conditions: [], attunement: [],
  currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 }, spentHitDice: 0,
  deathSaves: { successes: 0, failures: 0 }, inspiration: false,
};
const im = (fn, arg) => p.evaluate(fn, arg);
const ablage = (c) => im((c) => { localStorage.clear(); localStorage.setItem("dnd:characters", JSON.stringify([c])); }, c);
const gespeichert = () => im(() => JSON.parse(localStorage.getItem("dnd:characters")).find((x) => x.id === "rk"));

// --- Attribute ------------------------------------------------------------
await step("Primaler Champion: Barbar 20 hat Stärke und Konstitution 24", async () => {
  const r = await im((h) => {
    const c = { ...h, race: "half-orc", className: "barbarian", targetLevel: 20, classes: [{ classSlug: "barbarian", level: 20 }],
      abilities: { strength: 18, dexterity: 14, constitution: 18, intelligence: 8, wisdom: 10, charisma: 8 },
      asiChoices: { "barbarian:4": { strength: 1, constitution: 1 }, "barbarian:8": { strength: 1, constitution: 1 } } };
    const d20 = window.DND_SHEET.derive(c);
    const d19 = window.DND_SHEET.derive({ ...c, targetLevel: 19, classes: [{ classSlug: "barbarian", level: 19 }] });
    return { s20: d20.scores.strength, k20: d20.scores.constitution, hp: d20.snapshot.hitPoints, s19: d19.scores.strength };
  }, HELD);
  if (r.s20 !== 24 || r.k20 !== 24) throw new Error(JSON.stringify(r));
  if (r.s19 !== 20) throw new Error("Stufe 19: " + r.s19);
  // W12 mit KON +7: 12+7 + 19 * (7+7) = 285
  if (r.hp !== 285) throw new Error("TP " + r.hp);
});

// --- Trefferpunkte --------------------------------------------------------
await step("mindestens 1 TP je Stufe, nicht nur in der Summe", async () => {
  const n = await im(() => window.DND_RULES.hitPointsFor([{ classSlug: "wizard", level: 3 }], -4));
  if (n !== 4) throw new Error(String(n));
});

await step("die angelegte Berserkeraxt gibt +1 TP je Stufe", async () => {
  const r = await im((h) => {
    const c = { ...h, inventory: [{ itemSlug: "srd-magic-berserker-axe", equipped: true }] };
    return [window.DND_RULES.extraHpFor(c), window.DND_RULES.extraHpFor({ ...c, inventory: [{ itemSlug: "srd-magic-berserker-axe" }] })];
  }, HELD);
  if (r[0] !== 3 || r[1] !== 0) throw new Error(JSON.stringify(r));
});

await step("der Assistent rechnet alle Klassen eines Multiklassen-Charakters", async () => {
  // Gespeichert ohne Trefferpunkte: der Assistent setzt sie beim Speichern.
  await p.goto(B);
  await ablage({ ...HELD, abilities: { ...HELD.abilities, constitution: 14 }, subclass: "",
    classes: [{ classSlug: "fighter", level: 3, subclass: "" }, { classSlug: "wizard", level: 2, subclass: "" }],
    hp: { current: null, max: null, temp: 0 } });
  await p.goto(B + "#/characters/rk/edit");
  await p.waitForSelector(".wizard-page", { timeout: 20000 });
  for (let i = 0; i < 20 && !(await p.$("#w-finish")); i++) {
    // Die Zauberschirme lassen erst weiter, wenn die Zahl der Stufe steht.
    const o = await p.$("#w-optimize"); if (o) { await o.click(); await p.waitForTimeout(250); }
    const n = (await p.$("#w-continue")) || (await p.$("#w-next")); if (!n) break;
    await n.click(); await p.waitForTimeout(300);
  }
  if (!(await p.$("#w-finish"))) throw new Error("Abschluss nicht erreicht");
  await p.click("#w-finish");
  await p.waitForTimeout(1500);
  const c = await gespeichert();
  // Kämpfer 3: 10+2 + 2*(6+2) = 28; Magier 2: 2*(4+2) = 12
  if (c.hp.max !== 40) throw new Error("TP " + c.hp.max);
});

await step("höhere Konstitution beim Aufstieg wirkt rückwirkend auf alle Stufen", async () => {
  await p.goto(B);
  const seed = await im((h) => {
    const c = { ...h, abilities: { ...h.abilities, constitution: 14 } };
    const max = window.DND_RULES.maxHpFor(c, window.DND_RULES.classEntries(c), 2);
    return { ...c, hp: { current: max, max, temp: 0 } };
  }, HELD);
  if (seed.hp.max !== 28) throw new Error("Ausgang " + seed.hp.max);
  await ablage(seed);
  await p.goto(B + "#/characters/rk/play");
  await p.waitForSelector("#levelup", { timeout: 20000 });
  await p.waitForTimeout(400);
  await p.click("#levelup");
  await p.waitForSelector("#lu-asi-single", { timeout: 8000 });
  await p.selectOption("#lu-asi-single", "constitution");
  await p.waitForTimeout(300);
  const versprochen = await im(() => {
    const t = [...document.querySelectorAll(".lu-hp .hint")].map((e) => e.textContent).find((x) => /Ergebnis/.test(x)) || "";
    return Number((/\+(\d+) TP/.exec(t) || [])[1]);
  });
  await p.click("#lu-apply");
  await p.waitForTimeout(900);
  const c = await gespeichert();
  // Stufe 4 mit KON 16: 10+3 + 3*(6+3) = 40. Ohne Rückwirkung wären es 36.
  if (c.hp.max !== 40) throw new Error("TP " + c.hp.max);
  if (versprochen !== 12) throw new Error("Dialog verspricht +" + versprochen);
});

await step("eine kurze Rast lässt die Todesrettungswürfe stehen, Heilung setzt sie zurück", async () => {
  await p.goto(B);
  await ablage({ ...HELD, hp: { current: 0, max: 28, temp: 0 }, deathSaves: { successes: 1, failures: 2 } });
  await p.goto(B + "#/characters/rk/play");
  await p.waitForSelector("#rest-short", { timeout: 20000 });
  await p.waitForTimeout(400);
  await p.click("#rest-short"); await p.waitForTimeout(400);
  let c = await gespeichert();
  if (c.deathSaves.failures !== 2) throw new Error("Rast: " + JSON.stringify(c.deathSaves));
  await p.click("#hp-plus"); await p.waitForTimeout(400);
  c = await gespeichert();
  if (c.hp.current < 1 || c.deathSaves.failures || c.deathSaves.successes) throw new Error("Heilung: " + JSON.stringify(c));
});

// --- Angriff und Initiative ----------------------------------------------
await step("Elfen-Waffentraining: der Hochelf-Magier ist mit dem Langbogen geübt", async () => {
  const r = await im((h) => {
    const R = window.DND_RULES;
    const d = window.DND_SHEET.derive({ ...h, race: "elf-high", className: "wizard", classes: [{ classSlug: "wizard", level: 1 }],
      abilities: { strength: 8, dexterity: 16, constitution: 12, intelligence: 15, wisdom: 12, charisma: 10 } });
    const k = { mods: { strength: d.mod("strength"), dexterity: d.mod("dexterity") }, pb: d.pb, uebungen: d.combinedProfs.weapons };
    return R.weaponLine(R.resolveItem("srd-weapon-longbow"), k);
  }, HELD);
  if (r.attackBonus !== 6 || r.proficient !== true) throw new Error(JSON.stringify(r));
});

await step("Bergzwerge sind mit leichter und mittlerer Rüstung geübt", async () => {
  const a = await im((h) => window.DND_SHEET.derive({ ...h, race: "dwarf-mountain", className: "wizard",
    classes: [{ classSlug: "wizard", level: 1 }] }).combinedProfs.armor, HELD);
  if (!a.includes("light") || !a.includes("medium")) throw new Error(a.join());
});

await step("Initiative: Wachsam +5 und Vielseitigkeit, Überschreibung gilt", async () => {
  const r = await im((h) => {
    const c = { ...h, className: "bard", subclass: "", classes: [{ classSlug: "bard", level: 5 }],
      featChoices: { "bard:4": { slug: "alert" } } };
    return [window.DND_SHEET.derive(c).initiative, window.DND_SHEET.derive({ ...c, overrides: { initiative: 1 } }).initiative];
  }, HELD);
  // GE +2, Wachsam +5, halber Übungsbonus (3) abgerundet +1
  if (r[0] !== 8 || r[1] !== 1) throw new Error(JSON.stringify(r));
});

await step("Wurfpfeil bekommt Bogenschießen, das Netz keinen Schaden", async () => {
  const r = await im(() => {
    const R = window.DND_RULES, k = { mods: { strength: 0, dexterity: 3 }, pb: 2, kampfstile: ["Bogenschießen"] };
    return { pfeil: R.weaponLine(R.resolveItem("srd-weapon-dart"), k), netz: R.weaponLine(R.resolveItem("srd-weapon-net"), k) };
  });
  if (r.pfeil.attackBonus !== 7) throw new Error("Wurfpfeil " + r.pfeil.attackBonus);
  if (/\+/.test(r.netz.damage)) throw new Error("Netz: " + r.netz.damage);
});

await step("Kampfkunst gilt nur ohne Rüstung und Schild", async () => {
  const r = await im((h) => {
    const R = window.DND_RULES;
    const c = { ...h, className: "monk", subclass: "", classes: [{ classSlug: "monk", level: 5 }] };
    const ohne = window.DND_SHEET.derive(c);
    const mit = window.DND_SHEET.derive({ ...c, inventory: [{ itemSlug: "srd-armor-leather-armor", equipped: true }] });
    const u = (d) => R.unarmedStrike(c, { strength: 2, dexterity: 2, pb: 3, ohneRuestung: d.ohneRuestung }).damage;
    return { ohne: ohne.ohneRuestung, mit: mit.ohneRuestung, uOhne: u(ohne), uMit: u(mit) };
  }, HELD);
  if (!r.ohne || r.mit) throw new Error(JSON.stringify(r));
  if (!/1W6/.test(r.uOhne) || /1W/.test(r.uMit)) throw new Error(JSON.stringify(r));
});

await step("Kneipenschläger: der unbewaffnete Schlag macht 1W4", async () => {
  const s = await im(() => window.DND_RULES.unarmedStrike({ className: "fighter", targetLevel: 1 },
    { strength: 3, dexterity: 0, pb: 2, kneipenschlaeger: true }).damage);
  if (!/^1W4/.test(s)) throw new Error(s);
});

await step("magische Waffen: Hammer des Blitzschlags, Tanzendes Schwert, Sonnenklinge", async () => {
  const r = await im(() => {
    const st = (s) => window.DND_RULES.resolveItem(s).stats;
    return { hammer: st("srd-magic-hammer-of-thunderbolts"), tanz: st("srd-magic-dancing-sword"), sonne: st("srd-magic-sun-blade") };
  });
  if (r.hammer.damage !== "2W6" || !r.hammer.properties.includes("Zweihändig")) throw new Error(JSON.stringify(r.hammer));
  if (r.tanz.magicBonus) throw new Error("Tanzendes Schwert +" + r.tanz.magicBonus);
  if (!r.sonne.properties.includes("Finesse")) throw new Error("Sonnenklinge ohne Finesse");
});

// --- Monster ---------------------------------------------------------------
await step("Monster: Zusatzschaden, Angriffsbonus und Trefferpunkte", async () => {
  const r = await im(() => {
    const M = (s) => window.DND_DATA.monsters.find((m) => m.slug === s);
    const akt = (s, n) => M(s).actions.find((a) => a.name === n);
    return {
      drache: akt("srd-monster-adult-red-dragon", "Biss").description,
      assassine: akt("srd-monster-assassin", "Kurzschwert").description,
      lich: window.DND_RULES.monsterAttackBonus(akt("srd-monster-lich", "Lähmende Berührung"), M("srd-monster-lich")),
      lichText: akt("srd-monster-lich", "Lähmende Berührung").description,
      krake: window.DND_RULES.monsterAttackBonus(akt("srd-monster-kraken", "Biss"), M("srd-monster-kraken")),
      fanatiker: M("srd-monster-cult-fanatic").hitPoints,
    };
  });
  if (!/2W6 Feuerschaden/.test(r.drache)) throw new Error(r.drache);
  if (!/7W6 Giftschaden/.test(r.assassine)) throw new Error(r.assassine);
  if (r.lich !== 12 || !/Zauberangriff/.test(r.lichText)) throw new Error("Lich " + r.lich + " " + r.lichText);
  if (r.krake !== 17) throw new Error("Krake " + r.krake);
  if (r.fanatiker !== 33) throw new Error("Kultfanatiker " + r.fanatiker);
});

// --- Merkmalstexte ---------------------------------------------------------
await step("Merkmalstexte nennen die richtigen Zahlen", async () => {
  const t = await im(() => {
    const L = window.DND_LIB, out = {};
    for (const c of window.DND_DATA.classes) {
      for (const owner of [c, ...(c.subclasses || [])]) {
        for (const fs of Object.values(owner.featuresByLevel || {})) {
          for (const f of fs) out[L.featureName(f)] = L.featureText(f);
        }
      }
    }
    return out;
  });
  const pruefe = (name, rx) => { if (!rx.test(t[name] || "")) throw new Error(name + ": " + (t[name] || "fehlt").slice(0, 120)); };
  pruefe("Geschosse ablenken", /Geschicklichkeitsmodifikator/);
  pruefe("Unheimliches Ausweichen", /halbieren/);
  pruefe("Rasende Erneuerung", /SG 10/);
  pruefe("Überlebender", /5 \+ deinen Konstitutionsmodifikator/);
  pruefe("Göttlicher Schlag", /1W8 gleißenden Schaden/);
  pruefe("Feindbezwinger", /Weisheitsmodifikator/);
  pruefe("Feenflucht", /18 Meter/);
});

await b.close();
console.log(errs.length ? "FAILS: " + errs.length : "alle ok");
process.exit(errs.length ? 1 : 0);
