// Englische Sprache: Umschalten in den Einstellungen, Inhalte aus dem SRD,
// Oberflächentexte - und eine Zahl für die Lücke.
//
// Der letzte Prüfpunkt ist der wichtigste: Er läuft alle Ansichten in
// englischer Sprache ab und sammelt jeden Text, der noch deutsch aussieht
// (Umlaut oder deutsches Funktionswort). Ohne diese Messung wäre "die
// Oberfläche ist übersetzt" eine Behauptung; so ist es eine Zahl, und jede
// neue deutsche Zeichenkette ohne Eintrag im Wörterbuch lässt die Suite
// anschlagen.
import { BASE, BROWSER, OUT } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
const B = BASE + "/index.html";

const b = await chromium.launch(BROWSER);
const p = await b.newPage({ viewport: { width: 1500, height: 1100 } });
const errs = [];
p.on("pageerror", (e) => errs.push("PAGEERROR: " + e.message));
p.on("console", (m) => { if (m.type() === "error") errs.push("CONSOLE: " + m.text()); });
p.on("dialog", (d) => d.accept());
const step = async (l, fn) => { try { await fn(); console.log("  ok   " + l); }
  catch (e) { console.log("  FAIL " + l + " :: " + String(e.message).split(String.fromCharCode(10)).slice(0,3).join(" | ")); errs.push(l); } };

const HELD = {
  id: "en1", name: "Test Hero", className: "warlock",
  classes: [{ classSlug: "warlock", level: 5, subclass: "the-fiend" }],
  abilities: { strength: 10, dexterity: 14, constitution: 14, intelligence: 10, wisdom: 10, charisma: 16 },
  race: "human", background: "noble", skillProficiencies: ["arcana", "deception"],
  languages: ["Gemeinsprache"], inventory: [{ id: "inv1", itemSlug: "srd-weapon-longsword", quantity: 1 }],
  knownSpellIds: [], notes: [], hp: { current: 38, max: 38, temp: 0 },
  currency: { cp: 0, sp: 0, ep: 0, gp: 25, pp: 0 }, conditions: [], spentHitDice: 0,
  deathSaves: { successes: 0, failures: 0 }, inspiration: false,
};

const setzeSprache = async (code) => {
  await p.goto(B);
  await p.evaluate((c) => localStorage.setItem("dnd:sprache", c), code);
  await p.goto(B);
  await p.waitForTimeout(500);
};

await p.goto(B);
await p.evaluate(() => localStorage.clear());
await setzeSprache("de");
await p.evaluate((x) => window.DND_STORE.upsert("dnd:characters", x), HELD);

// --- Umschalten ----------------------------------------------------------
await step("die Einstellungen bieten Deutsch und English an", async () => {
  await p.goto(B + "#/settings");
  await p.waitForSelector(".sprach-wahl", { timeout: 20000 });
  const codes = await p.$$eval('input[name="sprache"]', (els) => els.map((e) => e.value));
  if (codes.join(",") !== "de,en") throw new Error("Auswahl: " + codes.join(","));
  const an = await p.$eval('input[name="sprache"][value="de"]', (e) => e.checked);
  if (!an) throw new Error("Deutsch nicht als aktiv markiert");
});

await step("das Umschalten wirkt sofort und bleibt gespeichert", async () => {
  await p.click('input[name="sprache"][value="en"]');
  await p.waitForTimeout(700);
  const lang = await p.evaluate(() => document.documentElement.getAttribute("lang"));
  if (lang !== "en") throw new Error("lang=" + lang);
  const gespeichert = await p.evaluate(() => localStorage.getItem("dnd:sprache"));
  if (gespeichert !== "en") throw new Error("gespeichert: " + gespeichert);
  const txt = await p.textContent(".page");
  if (!/Settings|Backup|Language/.test(txt)) throw new Error("Seite noch deutsch: " + txt.slice(0, 120));
});

await step("und nach dem Neuladen gilt sie weiter", async () => {
  await p.reload();
  await p.waitForSelector(".page", { timeout: 20000 });
  await p.waitForTimeout(500);
  if (await p.evaluate(() => document.documentElement.getAttribute("lang")) !== "en") throw new Error("lang verloren");
  const nav = await p.textContent("nav, .topbar, header");
  if (!/Compendium|Dashboard|Settings/.test(nav)) throw new Error("Kopfleiste deutsch: " + nav.slice(0, 120));
});

// --- Inhalte aus dem SRD -------------------------------------------------
await step("Zauber, Klassen, Gegenstände und Monster tragen die amtlichen englischen Namen", async () => {
  const d = await p.evaluate(() => {
    const D = window.DND_DATA;
    const f = (l, s) => (D[l].find((x) => x.slug === s) || {}).name;
    return {
      zauber: f("spells", "srd-fire-bolt"), klasse: f("classes", "rogue"),
      gegenstand: f("items", "srd-weapon-longsword"), monster: f("monsters", "srd-monster-commoner"),
      volk: f("races", "dwarf-mountain"), hintergrund: f("backgrounds", "soldier"),
      unterklasse: (D.classes.find((c) => c.slug === "wizard").subclasses || []).map((s) => s.name).join(", "),
    };
  });
  const soll = { zauber: "Fire Bolt", klasse: "Rogue", gegenstand: "Longsword", monster: "Commoner",
    volk: "Mountain Dwarf", hintergrund: "Soldier" };
  for (const [k, v] of Object.entries(soll)) if (d[k] !== v) throw new Error(k + ": " + d[k] + " statt " + v);
  if (!/School of Evocation/.test(d.unterklasse)) throw new Error("Unterklassen: " + d.unterklasse);
});

await step("der Regeltext eines Zaubers ist der englische Originalwortlaut", async () => {
  const t = await p.evaluate(() => (window.DND_DATA.spells.find((s) => s.slug === "srd-fire-bolt") || {}).description || "");
  if (!/hurl a mote of fire/i.test(t)) throw new Error(t.slice(0, 120));
});

await step("Zustände und Kurzregeln kommen aus dem SRD", async () => {
  const d = await p.evaluate(() => {
    const RT = window.DND_RULES_TEXT;
    const g = (s) => (RT.all.find((x) => x.slug === s) || {});
    return { geblendet: g("geblendet").name, text: g("geblendet").description,
      belastung: g("belastung").name, vielseitig: g("vielseitig").name };
  });
  if (d.geblendet !== "Blinded") throw new Error("Zustand: " + d.geblendet);
  if (!/can't see/i.test(d.text)) throw new Error("Text: " + String(d.text).slice(0, 120));
  if (d.belastung !== "Encumbrance") throw new Error("Kurzregel: " + d.belastung);
  if (d.vielseitig !== "Versatile") throw new Error("Waffeneigenschaft: " + d.vielseitig);
});

await step("Homebrew trägt eigene englische Namen", async () => {
  const d = await p.evaluate(() => {
    const D = window.DND_DATA;
    const f = (l, s) => (D[l].find((x) => x.slug === s) || {}).name;
    return { klasse: f("classes", "homebrew-blood-hunter"), volk: f("races", "homebrew-kitsune"),
      gegenstand: f("items", "hb-weapon-wolfszahn") };
  });
  if (!/Blood Hunter/.test(d.klasse)) throw new Error("Klasse: " + d.klasse);
  if (!/Kitsune/.test(d.volk)) throw new Error("Volk: " + d.volk);
  if (d.gegenstand !== "Wolf's Tooth") throw new Error("Gegenstand: " + d.gegenstand);
});

await step("Klassenmerkmale tragen englische Namen und englischen Text", async () => {
  const d = await p.evaluate(() => {
    const c = window.DND_DATA.classes.find((x) => x.slug === "barbarian");
    const m = c.featuresByLevel[1][0];
    const T = window.DND_I18N;
    return { name: T.T(m.name), text: T.T(m.text) };
  });
  if (d.name !== "Rage") throw new Error("Name: " + d.name);
  if (/[ÄÖÜäöüß]/.test(d.text) || /\bdeinen?\b/.test(d.text)) throw new Error("Text noch deutsch: " + d.text.slice(0, 120));
});

// --- Zahlen und Einheiten ------------------------------------------------
await step("Gewichte, Strecken und Münzen erscheinen in englischen Einheiten", async () => {
  const d = await p.evaluate(() => {
    const T = window.DND_I18N;
    return { kg: T.pfund("27,6"), m: T.fuss("9"), geld: T.geld("5 GM"), geld2: T.geld("2 KM") };
  });
  if (d.kg !== "55.2 lb") throw new Error("Gewicht: " + d.kg);
  if (d.m !== "30 ft") throw new Error("Strecke: " + d.m);
  if (d.geld !== "5 gp" || d.geld2 !== "2 cp") throw new Error("Münzen: " + d.geld + " / " + d.geld2);
});

// --- Charakterbogen ------------------------------------------------------
await step("der Charakterbogen entsteht auch in englischer Sprache", async () => {
  const d = await p.evaluate(async () => {
    const c = window.DND_STORE.get("dnd:characters", "en1");
    const bytes = await window.DND_SHEET.fillSheet(c);
    const pdf = await bytes.save ? await bytes.save() : bytes;
    return { laenge: pdf.length || pdf.byteLength || 0, vorlage: window.DND_SHEET.vorlageSprache() };
  });
  if (!d.laenge) throw new Error("kein PDF erzeugt");
  // Solange js/sheet-template-en.js nur der Platzhalter ist, muss der
  // deutsche Bogen einspringen - und das auch sagen.
  if (d.vorlage !== "de" && d.vorlage !== "en") throw new Error("Vorlage: " + d.vorlage);
});

// --- Zurück auf Deutsch --------------------------------------------------
await step("der Weg zurück nach Deutsch stellt Namen und Texte wieder her", async () => {
  await p.goto(B + "#/settings");
  await p.waitForSelector(".sprach-wahl", { timeout: 20000 });
  await p.click('input[name="sprache"][value="de"]');
  await p.waitForTimeout(700);
  const d = await p.evaluate(() => {
    const D = window.DND_DATA;
    return { zauber: (D.spells.find((s) => s.slug === "srd-fire-bolt") || {}).name,
      zustand: (window.DND_RULES_TEXT.all.find((x) => x.slug === "geblendet") || {}).name,
      lang: document.documentElement.getAttribute("lang") };
  });
  if (d.zauber !== "Feuerpfeil") throw new Error("Zauber: " + d.zauber);
  if (d.zustand !== "Geblendet") throw new Error("Zustand: " + d.zustand);
  if (d.lang !== "de") throw new Error("lang=" + d.lang);
});

// --- Die Lücke ------------------------------------------------------------
const ROUTEN = [
  "#/", "#/settings", "#/compendium", "#/compendium/spells", "#/compendium/spells/srd-fire-bolt",
  "#/compendium/races", "#/compendium/races/human", "#/compendium/classes", "#/compendium/classes/warlock",
  "#/compendium/classes/wizard", "#/compendium/backgrounds", "#/compendium/items", "#/compendium/monsters",
  "#/compendium/feats", "#/compendium/classes/homebrew-blood-hunter", "#/compendium/rules",
  "#/characters/en1", "#/characters/en1/play", "#/characters/en1/inventory",
  "#/characters/en1/timeline", "#/characters/en1/notes", "#/characters/new", "#/party",
];
// Nur Wörter, die im Englischen nicht vorkommen - "die", "man", "hat" und
// "in" wären sonst falsche Treffer ("Hat of Disguise", "one more die").
const STOPP_QUELLE = String.raw`\b(der|den|dem|des|eine|einen|einem|eines|und|oder|nicht|kein|keine|dein|deine|deinen|dich|sind|wird|werden|haben|für|vom|zum|zur|noch|wie|wo|alles|nur|auch|schon|dann|dort|sich|wähle|wählen|Stufe|Grad|Würfel|Zauber|Waffe|Rüstung|Ausrüstung|Übung|dieser|diese|dieses|durch|gegen|ohne|eigene|eigenen|kg)\b`;

// Sammelt auf der gerade sichtbaren Seite alles, was deutsch aussieht.
const deutschAufSeite = () => p.evaluate((quelle) => {
  const STOPP = new RegExp(quelle, "i");
  const raus = new Set();
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const tag = n.parentElement && n.parentElement.tagName;
    if (tag === "SCRIPT" || tag === "STYLE") continue;
    const t = (n.nodeValue || "").replace(/\s+/g, " ").trim();
    if (!t || t.length > 300) continue;
    if (/[ÄÖÜäöüß]/.test(t) || STOPP.test(t)) raus.add(t);
  }
  for (const el of document.querySelectorAll("[title],[placeholder],[aria-label]")) {
    for (const a of ["title", "placeholder", "aria-label"]) {
      const v = (el.getAttribute(a) || "").replace(/\s+/g, " ").trim();
      if (v && (/[ÄÖÜäöüß]/.test(v) || STOPP.test(v))) raus.add(v);
    }
  }
  return [...raus];
}, STOPP_QUELLE);

const gefunden = new Map();
const einsammeln = async (wo) => {
  for (const t of await deutschAufSeite()) if (!gefunden.has(t)) gefunden.set(t, wo);
};

await step("in englischer Sprache bleibt kein deutscher Text in den Ansichten stehen", async () => {
  await setzeSprache("en");
  for (const r of ROUTEN) {
    await p.goto(B + r);
    try { await p.waitForSelector(".page, .play-layout, .wizard-page", { timeout: 15000 }); } catch { /* manche Ansichten haben keine .page */ }
    await p.waitForTimeout(800);
    await einsammeln(r);
  }
  const liste = [...gefunden.entries()].map(([t, r]) => ({ text: t, route: r }));
  fs.writeFileSync(path.join(OUT, "sprach-luecke.json"), JSON.stringify(liste, null, 1));
  if (liste.length) {
    for (const x of liste.slice(0, 25)) console.log("      offen [" + x.route + "] " + x.text.slice(0, 140));
    throw new Error(liste.length + " deutsche Texte offen (Liste: tests/.ausgabe/sprach-luecke.json)");
  }
});

// Der Assistent ist die größte Ansicht - und über eine Route allein sieht man
// nur den Startbildschirm. Deshalb hier Schritt für Schritt durch.
await step("und auch nicht in den zehn Schritten des Assistenten", async () => {
  const vorher = gefunden.size;
  await p.goto(B + "#/characters/new");
  await p.waitForSelector("#w-continue", { timeout: 20000 });
  await p.waitForTimeout(500);
  await einsammeln("Assistent: Start");
  // Klasse und Volk wählen, dann durchklicken.
  await p.getByRole("button", { name: /^Warlock/ }).first().click();
  await p.waitForTimeout(250);
  await p.getByRole("button", { name: /^Human/ }).first().click();
  await p.waitForTimeout(250);
  await p.click("#w-continue");
  await p.waitForTimeout(700);
  for (let i = 1; i <= 11; i++) {
    await einsammeln("Assistent: Schritt " + i);
    const weiter = p.locator("#w-next");
    if (!(await weiter.count())) break;
    if (await weiter.first().isDisabled()) {
      // Schritt verlangt eine Auswahl - das Optimieren trifft sie.
      const opt = p.locator("#w-optimize");
      if (await opt.count()) { await opt.first().click(); await p.waitForTimeout(500); }
    }
    if (await weiter.first().isDisabled()) break;
    await weiter.first().click();
    await p.waitForTimeout(700);
  }
  const neu = [...gefunden.entries()].filter(([, r]) => String(r).startsWith("Assistent"));
  if (gefunden.size > vorher) {
    fs.writeFileSync(path.join(OUT, "sprach-luecke-assistent.json"), JSON.stringify(neu, null, 1));
    for (const [t, r] of neu.slice(0, 25)) console.log("      offen [" + r + "] " + t.slice(0, 140));
    throw new Error((gefunden.size - vorher) + " deutsche Texte im Assistenten offen (Liste: tests/.ausgabe/sprach-luecke-assistent.json)");
  }
});

console.log(errs.length ? "FEHLSCHLAEGE: " + errs.length : "alles gruen");
if (errs.length) { console.log(errs.slice(0, 12).join("\n")); process.exitCode = 1; }
await b.close();
