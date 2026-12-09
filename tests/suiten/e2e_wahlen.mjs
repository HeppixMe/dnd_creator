// Wählbare Merkmale, Übungen nach Wahl und die Drachenabstammung.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
const B = BASE;
let ok = 0, fail = 0;
const t = (n, c, extra) => { if (c) { ok++; console.log("  ok " + n); } else { fail++; console.log("  FAIL " + n + (extra ? " :: " + extra : "")); } };

const b = await chromium.launch(BROWSER);
const p = await b.newPage({ viewport: { width: 1280, height: 1000 } });
const err = [];
p.on("console", (m) => { if (m.type() === "error") err.push(m.text()); });
p.on("pageerror", (e) => err.push("pageerror: " + e.message));
await p.goto(B + "/index.html#/");
await p.waitForFunction(() => window.DND_CHOICEPICK && window.DND_SHEET && window.DND_STARTKIT);

const r = await p.evaluate(() => {
  const CP = window.DND_CHOICEPICK, S = window.DND_SHEET;
  const mk = (cls, lvl, sub, extra) => Object.assign({
    id: "x", name: "P", race: "human", className: cls, subclass: sub || "", targetLevel: lvl,
    classes: [{ classSlug: cls, subclass: sub || "", level: lvl }], background: "soldier",
    abilities: { str: 12, dex: 12, con: 12, int: 12, wis: 12, cha: 12 },
    skillProficiencies: ["stealth", "athletics"], inventory: [], knownSpellIds: [],
    featureChoices: {}, toolChoices: {}, asiChoices: {}, featChoices: {}, hp: {}, currency: {},
  }, extra || {});

  // SRD-Sollzahlen auf Stufe 20 (Anzahl wählbarer Einträge)
  const SOLL = {
    "fighter/battle-master": 10, ranger: 7, paladin: 1, bard: 4, rogue: 4,
    sorcerer: 4, "warlock": 9, "druid/circle-of-the-land": 1, wizard: 0,
  };
  const ist = {};
  for (const [key, _] of Object.entries(SOLL)) {
    const [cls, sub] = key.split("/");
    ist[key] = CP.slotsFor(mk(cls, 20, sub)).reduce((n, s) => n + s.anzahl, 0);
  }

  // Stufenabhängigkeit: Hexenmeister bekommt Anrufungen erst ab Stufe 2
  const wlStufen = [1, 2, 4, 5, 9, 20].map((l) => CP.slotsFor(mk("warlock", l)).reduce((n, s) => n + s.anzahl, 0));

  // Unterklassengebunden: Manöver nur beim Kampfmeister
  const champion = CP.slotsFor(mk("fighter", 20, "champion")).reduce((n, s) => n + s.anzahl, 0);

  // Fachkenntnis wählt aus den GEÜBTEN Fertigkeiten, nicht aus allen
  const fk = CP.slotsFor(mk("rogue", 6, "", { skillProficiencies: ["stealth", "acrobatics"] }))
    .find((s) => s.merkmal === "Fachkenntnis");

  // Doppelvergabe: was auf Stufe 3 gewählt wurde, ist auf Stufe 10 weg
  const sorc = mk("sorcerer", 17, "", { featureChoices: { "sorcerer:3:Metamagie:0": ["Subtiler Zauber", "Ferner Zauber"] } });
  const slot10 = CP.slotsFor(sorc).find((s) => s.level === 10);
  const belegt = CP.bereitsVergeben(sorc, slot10);

  // Wahl landet als benannte Zeile im Bogen
  const kaempfer = mk("fighter", 3, "battle-master", {
    race: "dragonborn", draconicAncestry: "Rot",
    featureChoices: { "fighter:1:Kampfstil:0": ["Verteidigung"], "fighter:3:Manöver:1": ["Kontern", "Präziser Angriff", "Fintenangriff"] },
  });
  const feats = S.derive(kaempfer).snapshot.features;

  // Übungen: Hintergrund und Klasse, mit und ohne Wahl
  const werkzeuge = (bg, cls, tc) => S.derive(mk(cls, 3, "", { background: bg, toolChoices: tc || {} })).combinedProfs.tools;

  return {
    SOLL, ist, wlStufen, champion,
    fkOptionen: fk?.optionen || [],
    metamagieBelegt: [...belegt],
    metamagieOffen: (slot10?.optionen || []).length,
    kampfstilZeile: feats.find((f) => f.startsWith("Kampfstil")),
    manoeverZeile: feats.find((f) => f.startsWith("Manöver")),
    odemZeile: feats.find((f) => f.startsWith("Odemwaffe")),
    resistenz: feats.find((f) => f.startsWith("Schadensresistenz")),
    nacktesKampfstil: feats.includes("Kampfstil"),
    wSoldat: werkzeuge("soldier", "fighter"),
    wSoldatGewaehlt: werkzeuge("soldier", "fighter", { "background:0:0": "srd-tool-dice-set" }),
    wBardeText: S.derive(mk("bard", 3, "", { background: "entertainer" })).combinedProfs.tools.some((x) => /Wahl/i.test(x)),
    wBardeGewaehlt: werkzeuge("entertainer", "bard", {
      "class:0:0": "srd-tool-lute", "class:0:1": "srd-tool-drum", "class:0:2": "srd-tool-flute", "background:1:0": "srd-tool-lyre" }),
    drachenZahl: CP.ancestrySlot(mk("fighter", 1, "", { race: "dragonborn" }))?.optionen.length,
    keinDrache: CP.ancestrySlot(mk("fighter", 1, "", { race: "human" })),
    ungueltig: CP.slotsFor(mk("fighter", 20, "battle-master", { featureChoices: { "fighter:1:Kampfstil:0": ["Erfunden"] } }))
      .find((s) => s.merkmal === "Kampfstil").gewaehlt.length,
  };
});

for (const [key, soll] of Object.entries(r.SOLL))
  t(`${key} auf Stufe 20: ${soll} wählbare Einträge`, r.ist[key] === soll, `sind ${r.ist[key]}`);
// Anrufungen 2/2/2/3/5/8 plus die Paktgabe ab Stufe 3 = 0/2/3/4/6/9
t("Hexenmeister: Wahlen wachsen mit der Stufe (0/2/3/4/6/9)",
  JSON.stringify(r.wlStufen) === JSON.stringify([0, 2, 3, 4, 6, 9]), JSON.stringify(r.wlStufen));
t("Manöver nur beim Kampfmeister, nicht beim Champion", r.champion === 1, String(r.champion));
t("Fachkenntnis wählt aus den geübten Fertigkeiten (plus Diebeswerkzeug)",
  r.fkOptionen.includes("Heimlichkeit") && r.fkOptionen.includes("Akrobatik")
  && r.fkOptionen.includes("Diebeswerkzeug") && !r.fkOptionen.includes("Arkane Kunde"), r.fkOptionen.join(","));
t("Auf Stufe 3 gewählte Metamagie ist auf Stufe 10 belegt",
  r.metamagieBelegt.includes("Subtiler Zauber") && r.metamagieBelegt.includes("Ferner Zauber"), r.metamagieBelegt.join(","));
t("Erfundene Auswahl wird verworfen", r.ungueltig === 0, String(r.ungueltig));
t("Bogen zeigt „Kampfstil: Verteidigung“", r.kampfstilZeile === "Kampfstil: Verteidigung", r.kampfstilZeile);
t("Das nackte „Kampfstil“ wird ersetzt, nicht ergänzt", !r.nacktesKampfstil);
t("Bogen zeigt die drei gewählten Manöver", /Kontern/.test(r.manoeverZeile || ""), r.manoeverZeile);
t("Odemwaffe nennt Abstammung, Schaden und Form",
  r.odemZeile === "Odemwaffe (Rot): Feuer, Kegel 4,5 m, Geschicklichkeit", r.odemZeile);
t("Drachenabstammung gibt die passende Resistenz", r.resistenz === "Schadensresistenz: Feuer", r.resistenz);
t("Zehn Drachenabstammungen", r.drachenZahl === 10, String(r.drachenZahl));
t("Kein Drachengeborener: keine Abstammungswahl", r.keinDrache === null);
t("Werkzeugübungen des Hintergrunds landen im Bogen (Soldat: Landfahrzeuge)",
  r.wSoldat.includes("Landfahrzeuge"), JSON.stringify(r.wSoldat));
t("Gewähltes Glücksspielset kommt dazu",
  r.wSoldatGewaehlt.includes("Würfelset"), JSON.stringify(r.wSoldatGewaehlt));
t("Ohne Wahl steht kein „nach Wahl“-Satz im Bogen", !r.wBardeText);
t("Barde: drei benannte Instrumente statt „Drei Musikinstrumente nach Wahl“",
  ["Laute", "Trommel", "Flöte", "Leier"].every((n) => r.wBardeGewaehlt.includes(n)), JSON.stringify(r.wBardeGewaehlt));

// ---- Assistent ----
const draft = (o) => JSON.stringify(Object.assign({
  id: "cp", name: "Wahltest", race: "dragonborn", className: "warlock", subclass: "the-fiend", background: "entertainer",
  abilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 }, abilityMethod: "array",
  targetLevel: 9, maxLevel: 20, skillProficiencies: ["arcana", "deception"], languages: ["Gemeinsprache"],
  raceAbilityChoices: [], raceSkillProficiencies: [], knownSpellIds: [], preparedSpellIds: [],
  levelChoices: [], feats: [], multiclass: [], asiChoices: {}, featChoices: {},
  startKit: { class: {}, background: {} }, featureChoices: {}, toolChoices: {}, draconicAncestry: "",
  inventory: [], currency: { gp: 0 }, hp: { current: null, max: null, temp: 0 }, spellSlots: {},
  conditions: [], notes: [], attunement: [], deathSaves: { successes: 0, failures: 0 }, inspiration: false, avatarEmoji: "x",
}, o));

const zumSchritt = async (titel) => {
  await p.goto(B + "/index.html#/");
  await p.goto(B + "/index.html#/characters/new");
  await p.reload();
  await p.waitForSelector(".wizard-page");
  for (let i = 0; i < 16 && !(await p.locator(".wizard-page h1").textContent()).includes(titel); i++) {
    await p.locator("#w-continue, #w-next").first().click();
    await p.waitForTimeout(180);
  }
};

await p.goto(B + "/index.html#/");
await p.evaluate((d) => localStorage.setItem("dnd:wizardDraft", d), draft());
await zumSchritt("Wahlen");
t("Assistent hat einen Wahlen-Schritt", (await p.locator(".wizard-page h1").textContent()).includes("Wahlen"));
t("Er zeigt Abstammung, Klassenmerkmale und Übungen",
  JSON.stringify(await p.locator(".wizard-page h3").allTextContents())
    === JSON.stringify(["Drachenabstammung", "Klassenmerkmale", "Übungen nach Wahl"]));

await p.locator("button:has-text('Alles wählen')").click();
await p.waitForTimeout(700);
const d1 = await p.evaluate(() => JSON.parse(localStorage.getItem("dnd:wizardDraft")));
const anzahl = Object.values(d1.featureChoices || {}).reduce((n, l) => n + l.length, 0);
t("„Alles wählen“ füllt alle Merkmalswahlen (Stufe 9: 6 Einträge)", anzahl === 6, String(anzahl));
t("„Alles wählen“ setzt die Drachenabstammung", !!d1.draconicAncestry, d1.draconicAncestry);
t("„Alles wählen“ füllt die Übungen", Object.keys(d1.toolChoices || {}).length > 0);
t("Keine Anrufung doppelt",
  (() => { const alle = Object.values(d1.featureChoices).flat(); return new Set(alle).size === alle.length; })());

// Ein Magier hat nichts zu wählen -> kein Schritt
await p.goto(B + "/index.html#/");
await p.evaluate((d) => localStorage.setItem("dnd:wizardDraft", d),
  draft({ race: "human", className: "wizard", subclass: "", background: "sage", targetLevel: 5 }));
await zumSchritt("Zauber");
const titelWizard = await p.evaluate(() => {
  const steps = [];
  return document.body.innerText.includes("Wahlen") ? "hat Wahlen" : "kein Wahlen-Schritt";
});
t("Magier ohne Wahlmöglichkeiten bekommt keinen Wahlen-Schritt", titelWizard === "kein Wahlen-Schritt", titelWizard);

// ---- Stufenaufstieg ----
await p.goto(B + "/index.html#/");
await p.evaluate(() => localStorage.setItem("dnd:characters", JSON.stringify([{
  id: "lu", name: "Aufsteiger", race: "human", className: "warlock", subclass: "the-fiend", background: "sage",
  classes: [{ classSlug: "warlock", subclass: "the-fiend", level: 1 }], targetLevel: 1,
  abilities: { str: 10, dex: 12, con: 14, int: 12, wis: 10, cha: 16 }, skillProficiencies: ["arcana", "deception"],
  inventory: [], knownSpellIds: [], preparedSpellIds: [], featureChoices: {}, toolChoices: {},
  asiChoices: {}, featChoices: {}, hp: { current: 8, max: 8, temp: 0 }, currency: {}, levelChoices: [], languages: [],
}])));
await p.goto(B + "/index.html#/characters/lu/play");
await p.waitForTimeout(1200);
await p.locator("button:has-text('Stufenaufstieg')").first().click();
await p.waitForTimeout(500);
t("Stufenaufstieg zeigt die neuen Wahlen",
  (await p.locator(".modal h3").allTextContents()).some((h) => h.startsWith("Wahlen")));
await p.locator("#lu-apply").click();
await p.waitForTimeout(300);
t("Ohne Wahl lässt sich die Stufe nicht übernehmen",
  (await p.locator("#lu-err").textContent()).includes("Schauerliche Anrufungen"));
const boxen = p.locator(".modal [data-lu-merkmal]");
await boxen.nth(0).check(); await p.waitForTimeout(250);
await p.locator(".modal [data-lu-merkmal]").nth(1).check(); await p.waitForTimeout(250);
// Der Hexenmeister bekommt auf Stufe 2 auch einen Zauber dazu - ohne den
// hält der Aufstieg an (ein Schirm je Stufe, und keiner bleibt halb leer).
for (let i = 0; i < 4; i++) {
  const frei = await p.$('.modal .spell-box [data-lu-spell]:not([disabled]):not(:checked)');
  if (!frei) break;
  await frei.click(); await p.waitForTimeout(250);
  if (!(await p.$('.modal .spell-row:not(.locked) [data-lu-spell]:not([disabled]):not(:checked)'))) break;
}
await p.locator("#lu-apply").click();
await p.waitForTimeout(1500);
const gespeichert = await p.evaluate(() => JSON.parse(localStorage.getItem("dnd:characters"))[0]);
t("Stufe 2 übernommen", gespeichert.targetLevel === 2, String(gespeichert.targetLevel));
t("Die beiden Anrufungen sind gespeichert",
  (gespeichert.featureChoices["warlock:2:Schauerliche Anrufungen:0"] || []).length === 2,
  JSON.stringify(gespeichert.featureChoices));

t("Kein horizontaler Overflow", await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
t("Keine Konsolenfehler", err.length === 0, err.slice(0, 3).join(" | "));

console.log(`\n${ok} ok, ${fail} FAIL`);
await b.close();
process.exit(fail ? 1 : 0);
