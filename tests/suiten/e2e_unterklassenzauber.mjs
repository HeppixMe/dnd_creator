// Erweiterte Zauberlisten der Unterklassen: Patronzauber (wählbar) und
// Domänen-, Eid- und Zirkelzauber (stets vorbereitet).
//
// Der Anlass: Ein Hexenmeister mit dem Unhold bekam Feuerball nie zu Gesicht.
// Der Vorrat wurde überall hart über `spell.classes` gefiltert, und dort steht
// bei Feuerball nur Zauberer und Magier. Dieselbe Lücke gab es bei jeder
// Götterdomäne, jedem Heiligen Eid und beim Zirkel des Landes.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
const B = BASE + "/index.html";

const b = await chromium.launch(BROWSER);
const p = await b.newPage({ viewport: { width: 1500, height: 1100 } });
const errs = [];
p.on("pageerror", (e) => errs.push("PAGEERROR: " + e.message));
p.on("console", (m) => { if (m.type() === "error") errs.push("CONSOLE: " + m.text()); });
p.on("dialog", (d) => d.accept());
const step = async (l, fn) => { try { await fn(); console.log("  ok   " + l); }
  catch (e) { console.log("  FAIL " + l + " :: " + String(e.message).split(String.fromCharCode(10)).slice(0,3).join(" | ")); errs.push(l); } };

const held = (extra = {}) => ({
  id: "us1", name: "Prüfling", className: "warlock",
  classes: [{ classSlug: "warlock", level: 5, subclass: "the-fiend" }],
  abilities: { strength: 10, dexterity: 12, constitution: 14, intelligence: 10, wisdom: 10, charisma: 16 },
  race: "human", background: "noble", skillProficiencies: [], languages: ["Gemeinsprache"],
  inventory: [], knownSpellIds: [], notes: [], hp: { current: 38, max: 38, temp: 0 },
  currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 }, conditions: [], spentHitDice: 0,
  deathSaves: { successes: 0, failures: 0 }, inspiration: false, ...extra,
});
const anlegen = async (c) => {
  await p.goto(B);
  await p.evaluate((x) => window.DND_STORE.upsert("dnd:characters", x), c);
  await p.waitForTimeout(150);
};
// Fragt die Regeln direkt - so ist geprüft, was der Assistent und der Bogen
// benutzen, nicht nur was eine Ansicht gerade zeichnet.
const regeln = (c, was) => p.evaluate(({ x, w }) => {
  const R = window.DND_RULES;
  if (w === "erweitert") return [...R.expandedSpellSlugs(x, "warlock")];
  if (w === "immer") return R.alwaysPreparedSpells(x).map((s) => s.slug);
  if (w === "saetze") return R.subclassSpellSets(x).map((s) => s.subclass + ":" + s.art + ":" + s.slugs.size);
  return null;
}, { x: c, w: was });

await p.goto(B);
await p.evaluate(() => localStorage.clear());

// --- Hexenmeister: der Patron erweitert die Liste -------------------------
await step("der Unhold gibt dem Hexenmeister auf Stufe 5 Feuerball", async () => {
  const c = held();
  const erweitert = await regeln(c, "erweitert");
  if (!erweitert.includes("srd-fireball")) throw new Error("ohne Feuerball: " + erweitert.join(", "));
  if (!erweitert.includes("srd-burning-hands")) throw new Error("ohne Brennende Hände: " + erweitert.join(", "));
  // Grad 4 und 5 kann ein Hexenmeister auf Stufe 5 noch nicht wirken.
  if (erweitert.includes("srd-fire-shield")) throw new Error("Grad 4 zu früh dabei");
});

await step("auf Stufe 1 gibt es nur die Zauber des 1. Grades", async () => {
  const c = held({ classes: [{ classSlug: "warlock", level: 1, subclass: "the-fiend" }] });
  const erweitert = await regeln(c, "erweitert");
  if (erweitert.includes("srd-fireball")) throw new Error("Feuerball schon auf Stufe 1");
  if (!erweitert.includes("srd-command")) throw new Error("Befehl fehlt: " + erweitert.join(", "));
});

await step("ohne Unterklasse bleibt die Liste leer", async () => {
  const c = held({ classes: [{ classSlug: "warlock", level: 5, subclass: "" }] });
  const erweitert = await regeln(c, "erweitert");
  if (erweitert.length) throw new Error("trotzdem erweitert: " + erweitert.join(", "));
});

await step("ein anderer Patron gibt andere Zauber", async () => {
  const c = held({ classes: [{ classSlug: "warlock", level: 5, subclass: "the-archfey" }] });
  const erweitert = await regeln(c, "erweitert");
  if (erweitert.includes("srd-fireball")) throw new Error("Feuerball beim Archfeenpatron");
  if (!erweitert.includes("srd-blink")) throw new Error("Flackern fehlt: " + erweitert.join(", "));
});

// --- Der Patronzauber ist auch wirklich wählbar ---------------------------
await step("der Assistent zeigt Feuerball in der Zauberauswahl des Hexenmeisters", async () => {
  await p.goto(B + "#/characters/new");
  await p.waitForSelector("#w-continue", { timeout: 20000 });
  await p.getByRole("button", { name: /^Hexenmeister/ }).first().click();
  await p.waitForTimeout(250);
  await p.getByRole("button", { name: /^Mensch/ }).first().click();
  await p.waitForTimeout(250);
  // Stufe 5, damit der 3. Grad überhaupt zur Verfügung steht.
  for (let i = 0; i < 4; i++) { await p.click("#w-lvl-plus"); await p.waitForTimeout(80); }
  await p.click("#w-continue");
  await p.waitForTimeout(600);
  // Durchklicken, dabei die Unterklasse "Der Unhold" wählen. Es gibt jetzt
  // einen Zauberschirm je Klassenstufe, und Grad 3 - und damit Feuerball -
  // kommt erst auf Stufe 5 dazu. Also alle Zauberschirme abgehen.
  let gefunden = false;
  let kaesten = false;
  for (let i = 0; i < 20; i++) {
    const text = await p.textContent(".page");
    if (/Unterklasse/.test(text)) {
      const unhold = p.getByRole("button", { name: /Der Unhold/ });
      if (await unhold.count()) { await unhold.first().click(); await p.waitForTimeout(200); }
    }
    if (await p.$(".spell-box")) {
      kaesten = true;
      if (/Feuerball/.test(text)) { gefunden = true; break; }
      const opt = p.locator("#w-optimize");
      if (await opt.count()) { await opt.first().click(); await p.waitForTimeout(400); }
    }
    const weiter = p.locator("#w-next");
    if (!(await weiter.count())) break;
    if (await weiter.first().isDisabled()) break;
    await weiter.first().click();
    await p.waitForTimeout(500);
  }
  if (!kaesten) throw new Error("Zauber-Schritt nicht erreicht");
  if (!gefunden) throw new Error("Feuerball steht auf keinem Zauberschirm");
});

// --- Kleriker: Domänenzauber sind stets vorbereitet ----------------------
await step("die Domäne des Lebens gibt stets vorbereitete Zauber", async () => {
  const c = held({ className: "cleric", classes: [{ classSlug: "cleric", level: 5, subclass: "life-domain" }] });
  const immer = await regeln(c, "immer");
  for (const soll of ["srd-bless", "srd-cure-wounds", "srd-lesser-restoration", "srd-spiritual-weapon", "srd-beacon-of-hope", "srd-revivify"]) {
    if (!immer.includes(soll)) throw new Error(soll + " fehlt: " + immer.join(", "));
  }
  // Stufe 7 und 9 noch nicht.
  if (immer.includes("srd-death-ward")) throw new Error("Stufe-7-Zauber zu früh");
});

await step("sie landen auf dem Bogen, ohne gegen die Zahlen zu zählen", async () => {
  const c = held({ className: "cleric", classes: [{ classSlug: "cleric", level: 5, subclass: "life-domain" }],
    knownSpellIds: [], preparedSpellIds: [] });
  await anlegen(c);
  const aktiv = await p.evaluate(() => {
    const x = window.DND_STORE.get("dnd:characters", "us1");
    return window.DND_RULES.activeSpells(x, { intelligence: 0, wisdom: 3, charisma: 3 }).map((s) => s.slug);
  });
  if (!aktiv.includes("srd-bless")) throw new Error("Segnen nicht auf dem Bogen: " + aktiv.join(", "));
  if (!aktiv.includes("srd-spiritual-weapon")) throw new Error("Geistwaffe nicht auf dem Bogen");
});

// --- Paladin und Druide --------------------------------------------------
await step("der Eid der Hingabe gibt Eidzauber ab Stufe 3", async () => {
  const drei = held({ className: "paladin", classes: [{ classSlug: "paladin", level: 3, subclass: "oath-of-devotion" }] });
  const zwei = held({ className: "paladin", classes: [{ classSlug: "paladin", level: 2, subclass: "oath-of-devotion" }] });
  const a = await regeln(drei, "immer");
  const b2 = await regeln(zwei, "immer");
  if (!a.includes("srd-sanctuary")) throw new Error("Zuflucht fehlt auf Stufe 3: " + a.join(", "));
  if (b2.length) throw new Error("auf Stufe 2 schon Eidzauber: " + b2.join(", "));
});

await step("der Zirkel des Landes richtet sich nach der gewählten Landschaft", async () => {
  const ohne = held({ className: "druid", classes: [{ classSlug: "druid", level: 3, subclass: "circle-of-the-land" }] });
  const mit = held({ className: "druid", classes: [{ classSlug: "druid", level: 3, subclass: "circle-of-the-land" }],
    featureChoices: { "druid:3:Landschaft des Zirkels:0": ["Sumpf"] } });
  const a = await regeln(ohne, "immer");
  const c2 = await regeln(mit, "immer");
  if (a.length) throw new Error("ohne Wahl schon Zauber: " + a.join(", "));
  if (!c2.includes("srd-darkness") || !c2.includes("srd-acid-arrow")) throw new Error("Sumpf-Zauber fehlen: " + c2.join(", "));
  // Die Wälder-Zauber dürfen nicht dabei sein.
  if (c2.includes("srd-barkskin")) throw new Error("Wald-Zauber bei der Wahl Sumpf");
});

// --- Im Nachschlagen steht die Liste auch -------------------------------
await step("die Unterklassenseite nennt die erweiterte Zauberliste", async () => {
  await p.goto(B + "#/compendium/classes/warlock/the-fiend");
  await p.waitForSelector(".page", { timeout: 20000 });
  await p.waitForTimeout(500);
  const t = (await p.textContent(".page")).replace(/\s+/g, " ");
  if (!/Erweiterte Zauberliste/.test(t)) throw new Error("Überschrift fehlt");
  if (!/Feuerball/.test(t)) throw new Error("Feuerball fehlt: " + t.slice(0, 200));
  if (!/wählbar/.test(t)) throw new Error("Hinweis zur Wählbarkeit fehlt");
});

await step("und bei der Domäne steht, dass sie stets vorbereitet sind", async () => {
  await p.goto(B + "#/compendium/classes/cleric/life-domain");
  await p.waitForSelector(".page", { timeout: 20000 });
  await p.waitForTimeout(500);
  const t = (await p.textContent(".page")).replace(/\s+/g, " ");
  if (!/Domänenzauber/.test(t)) throw new Error("Überschrift fehlt");
  if (!/stets vorbereitet/.test(t)) throw new Error("Hinweis fehlt: " + t.slice(0, 200));
  if (!/Segnen|Segen/.test(t)) throw new Error("Segnen fehlt");
});

await step("auf Englisch heißt es Expanded Spell List und Fireball", async () => {
  await p.evaluate(() => localStorage.setItem("dnd:sprache", "en"));
  // Die Sprache wird beim Laden gelesen - ein Routenwechsel allein genügt nicht.
  await p.goto(B + "#/compendium/classes/warlock/the-fiend");
  await p.reload();
  await p.waitForSelector(".page", { timeout: 20000 });
  await p.waitForTimeout(800);
  const t = (await p.textContent(".page")).replace(/\s+/g, " ");
  if (!/Expanded Spell List/.test(t)) throw new Error("englische Überschrift fehlt: " + t.slice(0, 160));
  if (!/Fireball/.test(t)) throw new Error("Fireball fehlt: " + t.slice(0, 200));
  await p.evaluate(() => localStorage.setItem("dnd:sprache", "de"));
  await p.goto(B);
  await p.reload();
  await p.waitForTimeout(300);
});

// --- Gegenprobe: ohne die Datei bliebe alles, wie es war ------------------
await step("der Fehler ist nachweisbar: ohne die Tabelle fehlt Feuerball wieder", async () => {
  const erweitert = await p.evaluate(() => {
    const merk = window.DND_SUBCLASS_SPELLS;
    window.DND_SUBCLASS_SPELLS = {};
    const x = {
      classes: [{ classSlug: "warlock", level: 5, subclass: "the-fiend" }],
      abilities: { charisma: 16 },
    };
    const out = [...window.DND_RULES.expandedSpellSlugs(x, "warlock")];
    window.DND_SUBCLASS_SPELLS = merk;
    return out;
  });
  if (erweitert.length) throw new Error("trotzdem erweitert: " + erweitert.join(", "));
});

console.log(errs.length ? "FEHLSCHLAEGE: " + errs.length : "alles gruen");
if (errs.length) { console.log(errs.slice(0, 12).join("\n")); process.exitCode = 1; }
await b.close();
