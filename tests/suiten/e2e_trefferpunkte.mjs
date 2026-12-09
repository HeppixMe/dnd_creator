// Trefferpunkte: alles, was je Stufe obendraufkommt - an einer Stelle.
//
// Neben Trefferwürfel und Konstitution gibt es drei Quellen, und sie hängen an
// verschiedenen Bezugsgrößen:
//
//   Talent „Robust"      +2 je CHARAKTERstufe
//   Zwergenzähigkeit     +1 je CHARAKTERstufe (Hügelzwerg)
//   Drachenzähigkeit     +1 je KLASSENstufe der Unterklasse
//
// Zwei Fehler steckten darin:
//
//   * Die Drachenzähigkeit wurde NIRGENDS gerechnet. Der Merkmalstext nennt
//     sie („Dein Trefferpunktemaximum steigt um 1 und mit jeder weiteren
//     Zaubererstufe um 1 mehr"), und die andere Hälfte des Merkmals - die
//     Rüstungsklasse 13 + Geschicklichkeit - rechnete armorClass() längst.
//     Ein drachenblütiger Zauberer stand also um seine ganze Zaubererstufe
//     zu niedrig da.
//   * Die Rechnung stand an drei Stellen getrennt und lief auseinander: der
//     Bogen zählte Talent und Volk, die Charakterseite nur das Talent. Ein
//     Hügelzwerg-Kämpfer auf Stufe 5 hatte 49 Trefferpunkte im PDF und 44 in
//     der Ansicht.
//
// Jetzt rechnet R.maxHpFor() das für alle. Diese Suite prüft die Zahlen und
// dass die Stellen nicht wieder auseinanderlaufen.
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

// Ein Charakter mit Konstitution 14 (+2), damit die Grundrechnung einfach
// nachzuvollziehen bleibt. `race` und `featChoices` je Fall.
const HELD = {
  id: "tp", name: "Probe", className: "fighter", subclass: "",
  classes: [{ classSlug: "fighter", level: 5 }], race: "human", background: "soldier",
  abilities: { strength: 10, dexterity: 14, constitution: 14, intelligence: 10, wisdom: 10, charisma: 16 },
  featChoices: {}, asiChoices: {}, skillProficiencies: [], languages: ["Gemeinsprache"],
  inventory: [], knownSpellIds: [], preparedSpellIds: [], notes: [],
  hp: { current: 1, max: 1, temp: 0 }, spellSlots: {}, conditions: [], attunement: [],
  currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 }, spentHitDice: 0,
  deathSaves: { successes: 0, failures: 0 }, inspiration: false,
};
// Gibt { basis, extra, max } für einen Charakter zurück.
const werte = (over) => p.evaluate((o) => {
  const R = window.DND_RULES;
  const c = { ...o.held, ...o.over };
  const e = R.classEntries(c);
  const conMod = window.DND_SHEET.derive(c).mod("constitution");
  return { basis: R.hitPointsFor(e, conMod), extra: R.extraHpFor(c, e),
           max: R.maxHpFor(c, e, conMod), conMod };
}, { held: HELD, over });

const ZAUBERER = (level, subclass) => ({
  className: "sorcerer", subclass, classes: [{ classSlug: "sorcerer", level, subclass }],
});

// --- Drachenzähigkeit ----------------------------------------------------
await step("die Tabelle kennt nur die Drachenblütige Blutlinie", async () => {
  const r = await p.evaluate(() => ["draconic-bloodline", "wild-magic", "champion", "lore", ""]
    .map((s) => [s, window.DND_RULES.subclassHpPerLevel(s)]));
  const map = Object.fromEntries(r);
  if (map["draconic-bloodline"] !== 1) throw new Error("drachenblütig: " + map["draconic-bloodline"]);
  for (const s of ["wild-magic", "champion", "lore", ""]) {
    if (map[s] !== 0) throw new Error(s + ": " + map[s]);
  }
});

await step("der drachenblütige Zauberer bekommt +1 je Zaubererstufe", async () => {
  for (const lvl of [1, 5, 11, 20]) {
    const r = await werte(ZAUBERER(lvl, "draconic-bloodline"));
    if (r.extra !== lvl) throw new Error(`Stufe ${lvl}: +${r.extra} statt +${lvl}`);
    if (r.max !== r.basis + lvl) throw new Error(`Stufe ${lvl}: ${r.max} statt ${r.basis + lvl}`);
  }
});

await step("auf Stufe 5 sind das 37 statt 32", async () => {
  const r = await werte(ZAUBERER(5, "draconic-bloodline"));
  // Zauberer: W6, also 6 + 4×4 = 22, plus 5×2 Konstitution = 32.
  if (r.basis !== 32) throw new Error("Basis: " + r.basis);
  if (r.max !== 37) throw new Error("Maximum: " + r.max);
});

await step("eine andere Blutlinie bekommt nichts", async () => {
  const r = await werte(ZAUBERER(5, "wild-magic"));
  if (r.extra !== 0) throw new Error("+" + r.extra);
});

await step("bei Multiklassen zählt die Zaubererstufe, nicht die Gesamtstufe", async () => {
  const r = await werte({
    className: "sorcerer", subclass: "draconic-bloodline",
    classes: [{ classSlug: "sorcerer", level: 5, subclass: "draconic-bloodline" },
              { classSlug: "fighter", level: 5 }],
  });
  if (r.extra !== 5) throw new Error("+" + r.extra + " statt +5 (Gesamtstufe wäre 10)");
});

// --- Die anderen beiden Quellen, und dass sie sich addieren --------------
await step("der Hügelzwerg bekommt +1 je Charakterstufe", async () => {
  const r = await werte({ race: "dwarf-hill" });
  if (r.extra !== 5) throw new Error("+" + r.extra);
});

await step("das Talent Robust gibt +2 je Charakterstufe", async () => {
  const r = await werte({ featChoices: { "fighter:4": { slug: "tough" } } });
  if (r.extra !== 10) throw new Error("+" + r.extra);
});

await step("ein Talent aus einem Slot, den es nicht gibt, wirkt nicht", async () => {
  const r = await werte({ featChoices: { "fighter:12": { slug: "tough" } } });
  if (r.extra !== 0) throw new Error("+" + r.extra);
});

await step("Volk, Talent und Unterklasse addieren sich", async () => {
  const r = await werte({
    race: "dwarf-hill", className: "sorcerer", subclass: "draconic-bloodline",
    classes: [{ classSlug: "sorcerer", level: 5, subclass: "draconic-bloodline" }],
    featChoices: { "sorcerer:4": { slug: "tough" } },
  });
  // 5 (Volk) + 5 (Blutlinie) + 10 (Robust) = 20
  if (r.extra !== 20) throw new Error("+" + r.extra + " statt +20");
});

// --- Dieselbe Zahl überall -----------------------------------------------
await step("der Bogen rechnet dieselbe Zahl wie die Regeln", async () => {
  const faelle = [
    { race: "dwarf-hill" },
    ZAUBERER(5, "draconic-bloodline"),
    { featChoices: { "fighter:4": { slug: "tough" } } },
    { race: "dwarf-hill", ...ZAUBERER(7, "draconic-bloodline") },
  ];
  for (const over of faelle) {
    const r = await p.evaluate((o) => {
      const R = window.DND_RULES;
      const c = { ...o.held, ...o.over };
      const e = R.classEntries(c);
      const conMod = window.DND_SHEET.derive(c).mod("constitution");
      return { regel: R.maxHpFor(c, e, conMod),
               bogen: window.DND_SHEET.derive(c).snapshot.hitPoints };
    }, { held: HELD, over });
    if (r.regel !== r.bogen) {
      throw new Error(JSON.stringify(over) + ": Regel " + r.regel + " ≠ Bogen " + r.bogen);
    }
  }
});

await step("der Hügelzwerg hat nicht länger zwei verschiedene Maxima", async () => {
  // Genau der Fall, der auseinanderlief: 49 im PDF, 44 in der Ansicht.
  const r = await p.evaluate((held) => {
    const c = { ...held, race: "dwarf-hill" };
    const e = window.DND_RULES.classEntries(c);
    const conMod = window.DND_SHEET.derive(c).mod("constitution");
    return { regel: window.DND_RULES.maxHpFor(c, e, conMod),
             bogen: window.DND_SHEET.derive(c).snapshot.hitPoints,
             ohneZusatz: window.DND_RULES.hitPointsFor(e, conMod) };
  }, HELD);
  if (r.regel !== r.bogen) throw new Error("Regel " + r.regel + " ≠ Bogen " + r.bogen);
  if (r.regel !== r.ohneZusatz + 5) throw new Error("kein Volksbonus: " + r.regel + " vs " + r.ohneZusatz);
});

// Der Stufenaufstieg rechnet bewusst INKREMENTELL: er legt den Zuschlag der
// neuen Stufe auf das bestehende Maximum, weil ein gewürfelter Wert sich nicht
// nachrechnen lässt. Genau dort fehlten die Zuschläge je Stufe - gezählt wurde
// nur der eine Sonderfall, dass „Robust" gerade JETZT genommen wird. Wer es
// schon hatte, wer Hügelzwerg war oder die Drachenblütige Blutlinie führte,
// bekam zu wenig, und das Maximum lief auseinander mit dem, was der Bogen
// rechnet.
//
// Mit dem Mittelwert (die Vorbelegung) müssen beide Wege auf denselben Wert
// kommen - daran ist die Abweichung messbar.
const aufstieg = async (seed) => {
  await p.goto(B);
  await p.evaluate((c) => {
    localStorage.clear();
    localStorage.setItem("dnd:characters", JSON.stringify([c]));
  }, seed);
  await p.goto(B + "#/characters/tp/play");
  await p.waitForSelector("#levelup", { timeout: 20000 });
  await p.waitForTimeout(400);
  await p.click("#levelup");
  await p.waitForSelector(".modal", { timeout: 8000 });
  await p.waitForTimeout(400);
  const angezeigt = await p.evaluate(() => {
    const t = [...document.querySelectorAll(".lu-hp .hint")]
      .map((e) => e.textContent.replace(/\s+/g, " ")).find((x) => /Ergebnis/.test(x)) || "";
    const m = /\+(\d+) TP.*?Maximum (\d+)/.exec(t);
    return m ? { gain: Number(m[1]), max: Number(m[2]), text: t } : { text: t };
  });
  // Zauberklassen bringen beim Aufstieg neue Zauber mit; ohne die Auswahl
  // haelt der Dialog an. Also anhaken, bis nichts mehr offen ist.
  for (let i = 0; i < 8; i++) {
    await p.click("#lu-apply");
    await p.waitForTimeout(500);
    if (!(await p.$(".modal"))) break;
    const meldung = await p.evaluate(() => (document.querySelector("#lu-err") || {}).textContent || "");
    if (!/Zauber/.test(meldung)) break;
    const frei = await p.$('.modal .spell-box [data-lu-spell]:not([disabled]):not(:checked)');
    if (!frei) break;
    await frei.click(); await p.waitForTimeout(300);
  }
  await p.waitForTimeout(600);
  const nach = await p.evaluate(() => {
    const c = JSON.parse(localStorage.getItem("dnd:characters")).find((x) => x.id === "tp");
    const e = window.DND_RULES.classEntries(c);
    const conMod = window.DND_SHEET.derive(c).mod("constitution");
    return { stufe: e.reduce((s, x) => s + x.level, 0), gesetzt: c.hp.max,
             nachRegel: window.DND_RULES.maxHpFor(c, e, conMod) };
  });
  return { angezeigt, nach };
};
// Ein Charakter mit stimmendem Ausgangsmaximum - sonst vergleicht man gegen
// eine Zahl, die vorher schon falsch war.
const mitMaximum = async (over) => {
  const c = await p.evaluate((o) => {
    const c = { ...o.held, ...o.over };
    const e = window.DND_RULES.classEntries(c);
    const conMod = window.DND_SHEET.derive(c).mod("constitution");
    const max = window.DND_RULES.maxHpFor(c, e, conMod);
    return { ...c, hp: { current: max, max, temp: 0 } };
  }, { held: HELD, over });
  return c;
};

await step("der Hügelzwerg steigt um einen Punkt mehr auf", async () => {
  // 6 -> 7: beim Kämpfer keine Steigerungsstufe, der Dialog verlangt also
  // keine Attributsverteilung. Die Unterklasse steht, sonst fragt er sie ab.
  const seed = await mitMaximum({ race: "dwarf-hill", subclass: "champion", targetLevel: 6,
    classes: [{ classSlug: "fighter", level: 6, subclass: "champion" }] });
  const r = await aufstieg(seed);
  if (r.nach.stufe !== 7) throw new Error("Stufe: " + r.nach.stufe);
  if (r.nach.gesetzt !== r.nach.nachRegel) {
    throw new Error("gesetzt " + r.nach.gesetzt + " ≠ Regel " + r.nach.nachRegel);
  }
  // Der Hügelzwerg bringt Konstitution +2 mit, der Modifikator ist also +3:
  // W10 Mittelwert 6 + 3 KON = 9, plus 1 Zwergenzähigkeit = 10.
  if (r.nach.gesetzt - seed.hp.max !== 10) {
    throw new Error("Zuwachs " + (r.nach.gesetzt - seed.hp.max) + " statt 10");
  }
});

await step("der Dialog verspricht genau diesen Zuwachs", async () => {
  const seed = await mitMaximum({ race: "dwarf-hill", subclass: "champion", targetLevel: 6,
    classes: [{ classSlug: "fighter", level: 6, subclass: "champion" }] });
  const r = await aufstieg(seed);
  if (r.angezeigt.gain !== 10) throw new Error("angezeigt: " + r.angezeigt.text);
  if (r.angezeigt.max !== r.nach.gesetzt) {
    throw new Error("angezeigt " + r.angezeigt.max + " ≠ gesetzt " + r.nach.gesetzt);
  }
});

await step("der drachenblütige Zauberer steigt ebenfalls um einen mehr auf", async () => {
  // Zauberer: Steigerungsstufen 4, 8, 12, 16, 19 - 5 -> 6 ist keine.
  const seed = await mitMaximum({ className: "sorcerer", subclass: "draconic-bloodline",
    targetLevel: 5, classes: [{ classSlug: "sorcerer", level: 5, subclass: "draconic-bloodline" }] });
  const r = await aufstieg(seed);
  if (r.nach.stufe !== 6) throw new Error("Stufe: " + r.nach.stufe);
  if (r.nach.gesetzt !== r.nach.nachRegel) {
    throw new Error("gesetzt " + r.nach.gesetzt + " ≠ Regel " + r.nach.nachRegel);
  }
  // W6 Mittelwert 4 + 2 KON = 6, plus 1 Drachenzähigkeit = 7.
  if (r.nach.gesetzt - seed.hp.max !== 7) {
    throw new Error("Zuwachs " + (r.nach.gesetzt - seed.hp.max) + " statt 7");
  }
});

await step("ohne Zuschlag bleibt der Aufstieg, wie er war", async () => {
  const seed = await mitMaximum({ race: "human", subclass: "champion", targetLevel: 6,
    classes: [{ classSlug: "fighter", level: 6, subclass: "champion" }] });
  const r = await aufstieg(seed);
  if (r.nach.gesetzt - seed.hp.max !== 8) {
    throw new Error("Zuwachs " + (r.nach.gesetzt - seed.hp.max) + " statt 8");
  }
  if (r.nach.gesetzt !== r.nach.nachRegel) {
    throw new Error("gesetzt " + r.nach.gesetzt + " ≠ Regel " + r.nach.nachRegel);
  }
});

// --- Die andere Hälfte des Merkmals bleibt, wie sie war ------------------
await step("Drachenzähigkeit gibt weiterhin Rüstungsklasse 13 + Geschicklichkeit", async () => {
  const r = await p.evaluate((held) => {
    const R = window.DND_RULES;
    const bau = (over) => ({ ...held, ...over });
    const ac = (c) => {
      const a = c.abilities;
      const m = (n) => Math.floor((n - 10) / 2);
      return R.armorClass(c, { mods: { dexterity: m(a.dexterity), constitution: m(a.constitution), wisdom: m(a.wisdom) },
        entries: R.classEntries(c) });
    };
    const dr = bau({ className: "sorcerer", subclass: "draconic-bloodline",
      classes: [{ classSlug: "sorcerer", level: 5, subclass: "draconic-bloodline" }] });
    const ohne = bau({ className: "sorcerer", subclass: "wild-magic",
      classes: [{ classSlug: "sorcerer", level: 5, subclass: "wild-magic" }] });
    const leder = window.DND_DATA.items.find((i) => i.stats?.armorClass && /leather/.test(i.slug) && !/studded/.test(i.slug));
    const inRuestung = { ...dr, inventory: [{ itemSlug: leder.slug, qty: 1, equipped: true }] };
    return { mit: ac(dr).wert, ohne: ac(ohne).wert, inRuestung: ac(inRuestung).wert,
             teile: ac(dr).teile.join(" · ") };
  }, HELD);
  // Geschicklichkeit 14 -> +2, also 13 + 2 = 15 gegenüber 10 + 2 = 12.
  if (r.mit !== 15) throw new Error("mit: " + r.mit + " (" + r.teile + ")");
  if (r.ohne !== 12) throw new Error("ohne: " + r.ohne);
  // In Rüstung gilt ausschließlich deren Wert.
  if (r.inRuestung !== 13) throw new Error("in Rüstung: " + r.inRuestung);
});

await step("der Merkmalstext nennt beide Hälften", async () => {
  // DND_LIB.deriveFeatures() liefert nur Namen; der Text hängt am Merkmal der
  // Unterklasse selbst.
  const t = await p.evaluate(() => {
    const cls = window.DND_DATA.classes.find((c) => c.slug === "sorcerer");
    const sub = (cls?.subclasses || []).find((x) => x.slug === "draconic-bloodline");
    const alle = Object.values(sub?.featuresByLevel || {}).flat();
    const f = alle.find((x) => window.DND_LIB.featureName(x) === "Drachenzähigkeit");
    return f ? window.DND_LIB.featureText(f) : "";
  });
  if (!t) throw new Error("Merkmal nicht gefunden");
  if (!/Trefferpunktemaximum/.test(t)) throw new Error("ohne Trefferpunkte: " + t.slice(0, 160));
  if (!/13 \+ Geschicklichkeitsmodifikator/.test(t)) throw new Error("ohne Rüstungsklasse: " + t.slice(0, 160));
});

await b.close();
console.log(errs.length ? "FAILS: " + errs.length : "alle ok");
process.exit(errs.length ? 1 : 0);
