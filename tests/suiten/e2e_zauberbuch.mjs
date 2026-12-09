// Das Zauberbuch des Magiers - und das richtige Wort für jede Zahl.
//
// Der Magier hat ZWEI Zahlen, und sie auseinanderzuhalten ist der ganze Punkt:
//
//   Zauberbuch     was er KENNT. Auf Stufe 1 sechs Zauber des 1. Grades, je
//                  weitere Stufe zwei dazu: 6 + 2 * (Stufe - 1).
//   vorbereitet    was davon TÄGLICH zur Verfügung steht:
//                  Intelligenzmodifikator + Magierstufe (mindestens 1).
//
// Auf Stufe 5 sind das vierzehn bekannte und (mit Intelligenz 16) acht
// vorbereitete Zauber. Vorher kannte die App nur die zweite Zahl, nannte sie
// "bekannte Zauber" und färbte im Assistenten alles darüber rot - ein Magier
// sah dort also acht statt vierzehn und eine erfundene Fehlermeldung.
//
// Kleriker, Druide und Paladin haben kein Zauberbuch: sie greifen auf die
// ganze Klassenliste zu, ihr Vorrat ist unbegrenzt. Barde, Zauberer,
// Hexenmeister und Waldläufer haben eine feste Liste bekannter Zauber aus der
// Klassentabelle - dort bleibt das alte Wort richtig.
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

await p.goto(B);
await p.evaluate(() => localStorage.clear());
await sprache("de");

// --- Die Regelzahlen -----------------------------------------------------
await step("das Zauberbuch wächst von 6 auf 44", async () => {
  const r = await p.evaluate(() => Array.from({ length: 20 }, (_, i) =>
    window.DND_RULES.spellbookSizeFor("wizard", i + 1)));
  const soll = Array.from({ length: 20 }, (_, i) => 6 + 2 * i);
  if (r.join() !== soll.join()) throw new Error(r.join(","));
});

await step("Stufe 0 und Stufe 25 fallen auf 1 bzw. 20 zurück", async () => {
  const r = await p.evaluate(() => [
    window.DND_RULES.spellbookSizeFor("wizard", 0),
    window.DND_RULES.spellbookSizeFor("wizard", 25),
    window.DND_RULES.spellbookSizeFor("wizard", undefined),
  ]);
  if (r.join() !== "6,44,6") throw new Error(r.join(","));
});

await step("nur der Magier hat ein Zauberbuch", async () => {
  const r = await p.evaluate(() => ["cleric", "druid", "paladin", "bard", "sorcerer",
    "warlock", "ranger", "fighter", "rogue", "barbarian", "monk"]
    .map((k) => [k, window.DND_RULES.spellbookSizeFor(k, 5)]));
  const mit = r.filter(([, v]) => v != null);
  if (mit.length) throw new Error("hat ein Buch: " + JSON.stringify(mit));
});

await step("vorbereitet bleibt Intelligenzmodifikator plus Stufe", async () => {
  const r = await p.evaluate(() => [1, 5, 10, 20].map((l) =>
    window.DND_RULES.spellsKnownFor("wizard", l, 3)));
  if (r.join() !== "4,8,13,23") throw new Error(r.join(","));
});

await step("das Zauberbuch ist nie kleiner als die Vorbereitungszahl", async () => {
  const schlecht = await p.evaluate(() => {
    const out = [];
    for (let l = 1; l <= 20; l++) {
      // Intelligenz 20 ist das Höchste ohne Gegenstände: Modifikator +5.
      for (let mod = -1; mod <= 5; mod++) {
        const buch = window.DND_RULES.spellbookSizeFor("wizard", l);
        const vor = window.DND_RULES.spellsKnownFor("wizard", l, mod);
        if (vor > buch) out.push({ l, mod, buch, vor });
      }
    }
    return out;
  });
  if (schlecht.length) throw new Error(JSON.stringify(schlecht.slice(0, 3)));
});

// --- Im Zauberauswahl-Modell ---------------------------------------------
const held = (klasse, level, attribute) => ({
  id: "zb", name: "Probe", className: klasse,
  classes: [{ classSlug: klasse, level }],
  abilities: attribute, race: "human", background: "sage",
  skillProficiencies: [], languages: ["Gemeinsprache"], inventory: [], notes: [],
  hp: { current: 20, max: 20, temp: 0 }, currency: {}, conditions: [],
  knownSpellIds: [], preparedSpellIds: [], featureChoices: {}, extraSpells: {},
});
const INT16 = { strength: 10, dexterity: 14, constitution: 14, intelligence: 16, wisdom: 16, charisma: 16 };

await step("spellSelection führt maxVorrat für den Magier", async () => {
  const r = await p.evaluate((c) => {
    const a = window.DND_RULES.spellSelection(c, { intelligence: 3 })[0];
    return { vorrat: a.maxVorrat, bereit: a.maxKnown, bereitet: a.bereitet };
  }, held("wizard", 5, INT16));
  if (r.vorrat !== 14) throw new Error("Buch: " + r.vorrat);
  if (r.bereit !== 8) throw new Error("vorbereitet: " + r.bereit);
  if (r.bereitet !== true) throw new Error("bereitet: " + r.bereitet);
});

await step("der Kleriker hat kein maxVorrat, aber eine Vorbereitungszahl", async () => {
  const r = await p.evaluate((c) => {
    const a = window.DND_RULES.spellSelection(c, { wisdom: 3 })[0];
    return { vorrat: a.maxVorrat, bereit: a.maxKnown, bereitet: a.bereitet };
  }, held("cleric", 5, INT16));
  if (r.vorrat !== null) throw new Error("Buch: " + r.vorrat);
  if (r.bereit !== 8) throw new Error("vorbereitet: " + r.bereit);
});

await step("der Barde behält seine Tabellenzahl und kein Zauberbuch", async () => {
  const r = await p.evaluate((c) => {
    const a = window.DND_RULES.spellSelection(c, { charisma: 3 })[0];
    return { vorrat: a.maxVorrat, bereit: a.maxKnown, bereitet: a.bereitet };
  }, held("bard", 5, INT16));
  if (r.vorrat !== null) throw new Error("Buch: " + r.vorrat);
  if (r.bereit !== 8) throw new Error("bekannt: " + r.bereit);
  if (r.bereitet !== false) throw new Error("bereitet: " + r.bereitet);
});

// --- Der Assistent -------------------------------------------------------
// Bis zum Zauberschritt durchklicken: Klasse, Volk, Stufe, dann "Weiter",
// bis die Kopfzeile "Zauber" heißt.
// Klasse und Volk über den genauen Namen im Eintrag wählen, nicht über den
// Namen der Schaltfläche: der enthält auch die Nebenangabe ("d6", die Boni),
// und seit es "Mensch (Variante)" gibt, trifft ein Anfangsmuster zwei Völker.
const waehleEintrag = async (name) => {
  const ok = await p.evaluate((n) => {
    const b = [...document.querySelectorAll(".picker-choose")]
      .find((x) => x.querySelector(".picker-name")?.textContent.trim() === n);
    if (!b) return false;
    b.click(); return true;
  }, name);
  if (!ok) throw new Error("Eintrag nicht gefunden: " + name);
  await p.waitForTimeout(300);
};

const zumZauberschritt = async (klassenname, volksname, stufen) => {
  await p.goto(B);
  await p.evaluate(() => {
    const spr = localStorage.getItem("dnd:sprache");
    localStorage.clear();
    if (spr) localStorage.setItem("dnd:sprache", spr);
  });
  await p.goto(B + "#/characters/new");
  await p.waitForSelector("#w-continue", { timeout: 20000 });
  await waehleEintrag(klassenname);
  await waehleEintrag(volksname);
  for (let i = 1; i < stufen; i++) { await p.click("#w-lvl-plus"); await p.waitForTimeout(120); }
  await p.click("#w-continue");
  await p.waitForTimeout(500);
  for (let i = 0; i < 16; i++) {
    const kopf = (await p.textContent(".wizard-head .ornate")).trim();
    if (kopf === "Zauber" || kopf === "Spells") return;
    const n = await p.$("#w-next"); if (!n) break;
    await n.click(); await p.waitForTimeout(400);
  }
  throw new Error("Zauberschritt nicht erreicht: " + (await p.textContent(".wizard-head .ornate")).trim());
};
// Die Budget-Zeile des Stufenschirms: "Zaubertricks 0 / 3 · Zauber 0 / 6".
const budget = () => p.evaluate(() => {
  const el = document.querySelector(".spell-budget");
  return el ? el.textContent.replace(/\s+/g, " ").trim() : "";
});
// Die Zahlen des Kastens, der zu einem Grad gehoert.
const kastenZahl = (grad) => p.evaluate((g) => {
  const el = document.querySelector(`.spell-box[data-grad="${g}"] .spell-box-count`);
  return el ? el.textContent.trim() : "";
}, grad);
// Wie viele Zeilen gesperrt sind, weil die Zahl der Stufe voll ist.
const vollGesperrt = () => p.evaluate(() => [...document.querySelectorAll(".spell-row.locked .spell-row-why")]
  .filter((e) => /voll|full/.test(e.textContent)).length);
// Auf dem Schirm alles anhaken, was noch geht - einzeln, denn jeder Haken
// zeichnet den Schirm neu und macht die alten Knoten ungueltig.
const hakenBis = async (grenze) => {
  for (let i = 0; i < grenze; i++) {
    const frei = await p.$('.spell-box[data-grad="1"] [data-zauber]:not([disabled]):not(:checked)');
    if (!frei) break;
    await frei.click();
    await p.waitForTimeout(220);
  }
};

await step("der Magier sieht die Zahl SEINER Stufe, nicht die des ganzen Buchs", async () => {
  await zumZauberschritt("Magier", "Mensch", 5);
  const t = await budget();
  // Auf Stufe 1 fasst das Buch sechs Zauber - und genau sechs stehen hier
  // zur Wahl. Die vierzehn des Buchs auf Stufe 5 verteilen sich auf die
  // fünf Schirme.
  if (!/Zauber 0 \/ 6/.test(t)) throw new Error(t);
  if (!/Zaubertricks 0 \/ 3/.test(t)) throw new Error(t);
  const r = await p.evaluate(() => {
    const plan = window.DND_RULES.spellPlanFor([{ classSlug: "wizard", level: 5, subclass: "" }]);
    return { summe: plan.reduce((a, g) => a + (g.zauber || 0), 0),
      buch: window.DND_RULES.spellbookSizeFor("wizard", 5), schirme: plan.length };
  });
  if (r.summe !== r.buch) throw new Error(`${r.summe} über alle Schirme, Buch fasst ${r.buch}`);
  if (r.schirme !== 5) throw new Error(r.schirme + " Schirme");
});

await step("sechs Zauber füllen die Stufe, der siebte ist gesperrt", async () => {
  await hakenBis(6);
  const t = await budget();
  if (!/Zauber 6 \/ 6/.test(t)) throw new Error(t);
  if (!/gewählt: 6/.test(await kastenZahl(1))) throw new Error("Kasten zählt nicht mit: " + await kastenZahl(1));
  // Jetzt ist die Zahl der Stufe voll: alles Weitere ist sichtbar, aber
  // gesperrt - überzählen kann man gar nicht mehr.
  const gesperrt = await vollGesperrt();
  if (!gesperrt) throw new Error("keine Zeile als voll gesperrt");
  const frei = await p.$('.spell-box[data-grad="1"] [data-zauber]:not([disabled]):not(:checked)');
  if (frei) throw new Error("es lässt sich noch mehr anhaken");
  console.log("       (" + gesperrt + " Zeilen gesperrt)");
});

await step("der Kleriker hat keine Obergrenze für seinen Vorrat", async () => {
  await zumZauberschritt("Kleriker", "Mensch", 5);
  const t = await budget();
  if (!/ohne Obergrenze/.test(t)) throw new Error(t);
  if (/Zauberbuch/.test(t)) throw new Error("falsches Wort: " + t);
  await hakenBis(12);
  if (await vollGesperrt()) throw new Error("gesperrt, obwohl unbegrenzt: " + (await budget()));
  const t2 = await budget();
  if (!/Zauber 12/.test(t2)) throw new Error(t2);
});

await step("der Barde bekommt die Zahl aus seiner Klassentabelle", async () => {
  await zumZauberschritt("Barde", "Mensch", 5);
  const soll = await p.evaluate(() =>
    window.DND_RULES.spellGainFor("bard", 1, "").zauber);
  const t = await budget();
  if (!new RegExp("Zauber 0 / " + soll).test(t)) throw new Error(`${t} (erwartet ${soll})`);
  if (/Zauberbuch|ohne Obergrenze/.test(t)) throw new Error(t);
});

// --- Der Vorbereiten-Dialog ----------------------------------------------
await step("der Vorbereiten-Dialog nennt die Größe des Zauberbuchs", async () => {
  await p.goto(B);
  await p.evaluate((c) => {
    const voll = { ...c, knownSpellIds: window.DND_DATA.spells
      .filter((s) => (s.classes || []).includes("wizard") && s.level > 0 && s.level <= 3)
      .slice(0, 12).map((s) => s.slug) };
    voll.preparedSpellIds = voll.knownSpellIds.slice(0, 8);
    localStorage.setItem("dnd:characters", JSON.stringify([voll]));
  }, held("wizard", 5, INT16));
  await p.goto(B + "#/characters/zb");
  await p.waitForSelector("#prep-open", { timeout: 20000 });
  await p.click("#prep-open");
  await p.waitForSelector(".prep-modal", { timeout: 20000 });
  await p.waitForTimeout(500);
  const t = await p.evaluate(() => document.body.textContent.replace(/\s+/g, " "));
  if (!/Dein Zauberbuch fasst auf dieser Stufe 14 Zauber/.test(t)) {
    throw new Error("Hinweis fehlt: " + t.slice(0, 300));
  }
  if (!/vorbereitet 8 \/ 8/.test(t)) throw new Error("Kappe fehlt");
});

// --- Englisch ------------------------------------------------------------
await step("die Budget-Zeile des Magiers wird ganz englisch", async () => {
  await sprache("en");
  await zumZauberschritt("Wizard", "Human", 5);
  const t = await budget();
  if (!t) throw new Error("keine Budget-Zeile gefunden");
  if (/Zauber|Zaubertricks/.test(t)) throw new Error("deutsch geblieben: " + t);
  if (!/Cantrips 0 \/ 3/.test(t)) throw new Error(t);
  if (!/Spells 0 \/ 6/.test(t)) throw new Error(t);
});

await step("auch die Kästen und ihre Zähler sind englisch", async () => {
  const r = await p.evaluate(() => ({
    kaesten: [...document.querySelectorAll(".spell-box > h4")]
      .map((e) => e.textContent.replace(/\s+/g, " ").trim()),
    seite: document.querySelector(".wizard-page").textContent,
  }));
  if (!r.kaesten.length) throw new Error("keine Kästen");
  if (r.kaesten.some((k) => /Zaubertricks|Grad|gewählt/.test(k))) {
    throw new Error("deutsch geblieben: " + r.kaesten.join(" | "));
  }
  if (!r.kaesten.every((k) => /chosen: \d+$/.test(k))) throw new Error(r.kaesten.join(" | "));
  for (const rest of ["wählbar", "Stufenaufstieg", "Zauber"]) {
    if (r.seite.includes(rest)) throw new Error("deutsch geblieben: " + rest);
  }
});

await step("der Kleriker ohne Obergrenze liest sich englisch", async () => {
  await zumZauberschritt("Cleric", "Human", 5);
  const t = await budget();
  if (/Zauber|Obergrenze|Klassenliste/.test(t)) throw new Error("deutsch geblieben: " + t);
  if (!/from the whole class list, with no cap/.test(t)) throw new Error(t);
});

await step("der Vorbereiten-Dialog nennt das Zauberbuch auf Englisch", async () => {
  await p.goto(B);
  await p.evaluate((c) => {
    const voll = { ...c, knownSpellIds: window.DND_DATA.spells
      .filter((s) => (s.classes || []).includes("wizard") && s.level > 0 && s.level <= 3)
      .slice(0, 12).map((s) => s.slug) };
    voll.preparedSpellIds = voll.knownSpellIds.slice(0, 8);
    localStorage.setItem("dnd:characters", JSON.stringify([voll]));
  }, held("wizard", 5, INT16));
  await p.goto(B + "#/characters/zb");
  await p.waitForSelector("#prep-open", { timeout: 20000 });
  await p.click("#prep-open");
  await p.waitForSelector(".prep-modal", { timeout: 20000 });
  await p.waitForTimeout(1500);
  const t = await p.evaluate(() => document.querySelector(".prep-modal").textContent.replace(/\s+/g, " "));
  if (!/At this level your spellbook holds 14 spells\./.test(t)) {
    throw new Error("nicht übersetzt: " + t.slice(0, 300));
  }
  // Kein halb deutscher Dialog: die Zeile daneben trug bisher "vorbereitet
  // 8 / 8 · höchster Grad jetzt: 3" und blieb dem Lückenmelder verborgen,
  // weil darin weder Umlaut noch Stoppwort steckt.
  for (const rest of ["vorbereitet", "höchster Grad jetzt", "Aus deinem Vorrat"]) {
    if (t.includes(rest)) throw new Error("deutsch geblieben: " + rest);
  }
  if (!/prepared 8 \/ 8/.test(t)) throw new Error(t.slice(0, 300));
  if (!/From your repertoire of 12 spells\./.test(t)) throw new Error(t.slice(0, 300));
});

await step("der Lückenmelder zählt keine neue Lücke", async () => {
  const luecken = await p.evaluate(() => (window.DND_I18N.fehlende() || [])
    .filter((t) => /Zauberbuch|vorbereitbar|Klassenliste/.test(t)));
  if (luecken.length) throw new Error(JSON.stringify(luecken));
});

await sprache("de");
await b.close();
console.log(errs.length ? "FAILS: " + errs.length : "alle ok");
process.exit(errs.length ? 1 : 0);
