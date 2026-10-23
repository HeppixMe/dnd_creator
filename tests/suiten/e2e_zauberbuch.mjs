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
const kopfzeile = () => p.evaluate(() =>
  [...document.querySelectorAll("p.hint")].map((e) => e.textContent.replace(/\s+/g, " ").trim())
    .find((t) => /Zaubertricks|cantrips/i.test(t) && /Zaubergrad|spell level/.test(t)) || "");
const gewaehltZeile = () => p.evaluate(() =>
  [...document.querySelectorAll("p.hint")].map((e) => e.textContent.replace(/\s+/g, " ").trim())
    .find((t) => /^(Gewählt|Chosen)/.test(t)) || "");
const rot = () => p.evaluate(() => !![...document.querySelectorAll("p.hint .error")]
  .find((e) => /Zauber/.test(e.textContent) && !/Zaubertricks/.test(e.textContent)));

await step("der Magier sieht Zauberbuch und Vorbereitungszahl", async () => {
  await zumZauberschritt("Magier", "Mensch", 5);
  const t = await kopfzeile();
  if (!/14 Zauber im Zauberbuch/.test(t)) throw new Error(t);
  if (!/davon \d+ vorbereitbar/.test(t)) throw new Error(t);
  if (/bekannte Zauber/.test(t)) throw new Error("falsches Wort: " + t);
  // Die Vorbereitungszahl ist Intelligenzmodifikator + 5 und damit kleiner
  // als das Buch - sonst waere der ganze Unterschied keiner.
  const vor = Number(/davon (\d+) vorbereitbar/.exec(t)[1]);
  if (!(vor >= 1 && vor < 14)) throw new Error("vorbereitbar: " + vor);
});

await step("der Magier wird bei vierzehn Zaubern nicht gerügt", async () => {
  // Vierzehn jetzt wirkbare Zauber von Grad 1 bis 3 anhaken - genau das, was
  // sein Zauberbuch auf Stufe 5 fasst.
  const n = await p.evaluate(() => {
    const items = [...document.querySelectorAll(".picker-item")].filter((it) => {
      const m = it.querySelector(".picker-meta")?.textContent || "";
      return /^Grad [123]$/.test(m.trim());
    });
    items.slice(0, 14).forEach((it) => (it.querySelector(".picker-choose") || it).click());
    return items.length;
  });
  if (n < 15) throw new Error("zu wenige wirkbare Zauber zur Auswahl: " + n);
  await p.waitForTimeout(900);
  const z = await gewaehltZeile();
  if (!/14 jetzt wirkbare Zauber/.test(z)) throw new Error(z);
  if (await rot()) throw new Error("rot bei 14: " + z);
});

await step("der fünfzehnte Zauber passt nicht mehr ins Buch", async () => {
  await p.evaluate(() => {
    const it = [...document.querySelectorAll(".picker-item")]
      .filter((x) => /^Grad [123]$/.test((x.querySelector(".picker-meta")?.textContent || "").trim()))
      .find((x) => !x.classList.contains("chosen") && !x.querySelector("input:checked"));
    (it.querySelector(".picker-choose") || it).click();
  });
  await p.waitForTimeout(900);
  const z = await gewaehltZeile();
  if (!/15 jetzt wirkbare Zauber/.test(z)) throw new Error(z);
  if (!(await rot())) throw new Error("nicht rot bei 15: " + z);
});

await step("für später vorgemerkte Zauber zählen nicht gegen das Buch", async () => {
  await zumZauberschritt("Magier", "Mensch", 5);
  await p.evaluate(() => {
    // Nur Zauber, die auf dieser Stufe noch nicht wirkbar sind ("ab Stufe X").
    const items = [...document.querySelectorAll(".picker-item")]
      .filter((x) => /ab Stufe/.test(x.querySelector(".picker-meta")?.textContent || ""));
    items.slice(0, 20).forEach((it) => (it.querySelector(".picker-choose") || it).click());
  });
  await p.waitForTimeout(900);
  const z = await gewaehltZeile();
  if (!/für später vorgemerkt/.test(z)) throw new Error(z);
  if (await rot()) throw new Error("rot wegen Vormerkungen: " + z);
});

await step("der Kleriker hat keine Obergrenze für seinen Vorrat", async () => {
  await zumZauberschritt("Kleriker", "Mensch", 5);
  const t = await kopfzeile();
  if (!/vorbereitbare Zauber aus der ganzen Klassenliste/.test(t)) throw new Error(t);
  if (/bekannte Zauber|Zauberbuch/.test(t)) throw new Error("falsches Wort: " + t);
  await p.evaluate(() => {
    const items = [...document.querySelectorAll(".picker-item")]
      .filter((x) => /^Grad [123]$/.test((x.querySelector(".picker-meta")?.textContent || "").trim()));
    items.slice(0, 25).forEach((it) => (it.querySelector(".picker-choose") || it).click());
  });
  await p.waitForTimeout(900);
  if (await rot()) throw new Error("rot, obwohl unbegrenzt: " + (await gewaehltZeile()));
});

await step("der Barde behält das Wort „bekannte Zauber“", async () => {
  await zumZauberschritt("Barde", "Mensch", 5);
  const t = await kopfzeile();
  if (!/8 bekannte Zauber/.test(t)) throw new Error(t);
  if (/Zauberbuch|vorbereitbar/.test(t)) throw new Error(t);
});

await step("der Barde wird über seiner Tabellenzahl weiter gerügt", async () => {
  await p.evaluate(() => {
    const items = [...document.querySelectorAll(".picker-item")]
      .filter((x) => /^Grad [123]$/.test((x.querySelector(".picker-meta")?.textContent || "").trim()));
    items.slice(0, 9).forEach((it) => (it.querySelector(".picker-choose") || it).click());
  });
  await p.waitForTimeout(900);
  if (!(await rot())) throw new Error("nicht rot bei 9 von 8: " + (await gewaehltZeile()));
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
await step("die Zeile des Magiers wird ganz englisch", async () => {
  await sprache("en");
  await zumZauberschritt("Wizard", "Human", 5);
  const t = await kopfzeile();
  if (!t) throw new Error("keine Kopfzeile gefunden");
  if (/Zauber|vorbereitbar|bekannte|höchster/.test(t)) throw new Error("deutsch geblieben: " + t);
  if (!/spells in the spellbook/.test(t)) throw new Error(t);
  if (!/of them preparable/.test(t)) throw new Error(t);
});

await step("die Zeile des Klerikers wird ganz englisch", async () => {
  await zumZauberschritt("Cleric", "Human", 5);
  const t = await kopfzeile();
  if (/Zauber|vorbereitbar|Klassenliste|höchster/.test(t)) throw new Error("deutsch geblieben: " + t);
  if (!/preparable spells from the whole class list/.test(t)) throw new Error(t);
});

await step("die Zeile des Barden bleibt „spells known“", async () => {
  await zumZauberschritt("Bard", "Human", 5);
  const t = await kopfzeile();
  if (/Zauber|bekannte|höchster/.test(t)) throw new Error("deutsch geblieben: " + t);
  if (!/spells known/.test(t)) throw new Error(t);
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
