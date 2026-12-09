// Bekommt jede Zauberklasse auch wirklich Zauber?
//
// Der Anlass: Vierzehn Homebrew-Klassen sind Zauberwirker - sie bekommen
// Zauberplätze nach der vollen Tabelle und werden im Assistenten durch den
// Zauber-Schritt geführt. In `spell.classes` stand aber keiner ihrer Slugs:
// der Vorrat war LEER. Dazu hatten sie null Zaubertricks und keine Obergrenze
// für bekannte Zauber. Und der Bluthexer vom Orden der ruchlosen Seele hat
// einen Pakt - aber Zauberwirken hing bei uns an der Klasse, nicht an der
// Unterklasse, also hatte er keinen einzigen Zauberplatz.
//
// Diese Suite prüft die Zusagen, die das System jeder Zauberklasse macht -
// für alle auf einmal, nicht für eine Handvoll Beispiele. Kommt eine Klasse
// dazu, muss sie sie auch halten.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
const B = BASE + "/index.html";

const b = await chromium.launch(BROWSER);
const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
const errs = [];
p.on("pageerror", (e) => errs.push("PAGEERROR: " + e.message));
p.on("console", (m) => { if (m.type() === "error") errs.push("CONSOLE: " + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log("  ok   " + l); }
  catch (e) { console.log("  FAIL " + l + " :: " + String(e.message).split(String.fromCharCode(10)).slice(0,4).join(" | ")); errs.push(l); } };

await p.goto(B);
await p.evaluate(() => localStorage.clear());
await p.waitForSelector(".page", { timeout: 20000 });

// Die Übersicht einmal holen und danach nur noch prüfen.
const uebersicht = await p.evaluate(() => {
  const D = window.DND_DATA, R = window.DND_RULES;
  return (D.classes || []).map((c) => {
    const kontext = R.casterKontext(c.slug, "", 20);
    if (!kontext.caster) return null;
    const pool = (D.spells || []).filter((s) => (s.classes || []).includes(c.slug));
    const jeGrad = Array.from({ length: 10 }, (_, g) => pool.filter((s) => s.level === g).length);
    return {
      slug: c.slug, name: c.name, homebrew: !!c.isHomebrew,
      vorrat: pool.length, jeGrad,
      maxGrad: R.maxSpellLevelFor(c.slug, 20),
      tricks20: R.cantripsFor(c.slug, 20),
      bekannt20: R.spellsKnownFor(c.slug, 20, 3),
      bereitet: !!kontext.caster.prepares,
    };
  }).filter(Boolean);
});

await step("es gibt überhaupt Zauberklassen (und die Homebrew-Klassen sind dabei)", async () => {
  if (uebersicht.length < 20) throw new Error("nur " + uebersicht.length + " Zauberklassen gefunden");
  const hb = uebersicht.filter((k) => k.homebrew).length;
  if (hb < 14) throw new Error("nur " + hb + " Homebrew-Zauberklassen");
});

await step("keine Zauberklasse hat einen leeren Vorrat", async () => {
  const leer = uebersicht.filter((k) => !k.vorrat).map((k) => k.slug);
  if (leer.length) throw new Error("leer: " + leer.join(", "));
});

await step("wer Zaubertricks lernen darf, hat auch welche in der Liste", async () => {
  const fehlt = uebersicht.filter((k) => k.tricks20 > 0 && !k.jeGrad[0]).map((k) => k.slug);
  if (fehlt.length) throw new Error("Tricks verlangt, keine da: " + fehlt.join(", "));
});

await step("für jeden wirkbaren Zaubergrad gibt es mindestens einen Zauber", async () => {
  const luecken = [];
  for (const k of uebersicht) {
    for (let g = 1; g <= k.maxGrad; g++) if (!k.jeGrad[g]) luecken.push(k.slug + "/Grad " + g);
  }
  if (luecken.length) throw new Error(luecken.join(", "));
});

await step("der Vorrat ist größer als die Zahl der bekannten Zauber", async () => {
  // Sonst bliebe keine Wahl: wer 15 Zauber kennen darf und 15 zur Auswahl
  // hat, waehlt nicht aus, sondern nimmt alles.
  const knapp = uebersicht
    .filter((k) => k.bekannt20 != null && (k.vorrat - k.jeGrad[0]) < k.bekannt20)
    .map((k) => `${k.slug} (${k.vorrat - k.jeGrad[0]} < ${k.bekannt20})`);
  if (knapp.length) throw new Error(knapp.join(", "));
});

await step("jede Homebrew-Zauberklasse hat eine geliehene Fortschrittstabelle", async () => {
  const ohne = await p.evaluate(() => {
    const T = window.DND_CLASS_CASTING || {};
    const D = window.DND_DATA, R = window.DND_RULES;
    return (D.classes || []).filter((c) => c.isHomebrew && R.casterKontext(c.slug, "", 20).caster)
      .filter((c) => !T[c.slug] || !T[c.slug].tricksWie || !T[c.slug].bekanntWie)
      .map((c) => c.slug);
  });
  if (ohne.length) throw new Error("ohne Tabelle: " + ohne.join(", "));
});

// --- Der Weg durch die Oberfläche ---------------------------------------
await step("der Assistent zeigt einer Homebrew-Zauberklasse auch Zauber", async () => {
  await p.goto(B + "#/characters/new");
  await p.waitForSelector("#w-continue", { timeout: 20000 });
  await p.getByRole("button", { name: /^Hexe \(Homebrew\)/ }).first().click();
  await p.waitForTimeout(250);
  await p.getByRole("button", { name: /^Mensch/ }).first().click();
  await p.waitForTimeout(250);
  for (let i = 0; i < 4; i++) { await p.click("#w-lvl-plus"); await p.waitForTimeout(80); }
  await p.click("#w-continue");
  await p.waitForTimeout(600);
  let gefunden = false;
  for (let i = 0; i < 14; i++) {
    if (await p.$('.spell-box[data-grad="0"]')) { gefunden = true; break; }
    const weiter = p.locator("#w-next");
    if (!(await weiter.count())) break;
    const opt = p.locator("#w-optimize");
    if (await weiter.first().isDisabled() && await opt.count()) { await opt.first().click(); await p.waitForTimeout(400); }
    if (await weiter.first().isDisabled()) break;
    await weiter.first().click();
    await p.waitForTimeout(500);
  }
  if (!gefunden) throw new Error("Zauber-Schritt ohne Zaubertrick-Kasten");
  // Der Kasten für Grad 0 muss Zeilen haben - sonst hat die Homebrew-Klasse
  // keine Zauberliste, die zu ihr passt.
  const zeilen = await p.$$eval('.spell-box[data-grad="0"] [data-zauber]', (e) => e.length);
  if (zeilen < 3) throw new Error("zu wenige Zaubertricks: " + zeilen);
});

// --- Pakt-Magie aus der Unterklasse --------------------------------------
await step("der Bluthexer vom Orden der ruchlosen Seele bekommt Paktplätze", async () => {
  const d = await p.evaluate(() => {
    const R = window.DND_RULES;
    const s = "homebrew-blood-hunter", sub = "order-of-the-profane-soul";
    return {
      zwei: R.spellSlotsFor(s, 2, sub),
      drei: R.spellSlotsFor(s, 3, sub),
      neun: R.spellSlotsFor(s, 9, sub),
      zwanzig: R.spellSlotsFor(s, 20, sub),
      tricks: R.cantripsFor(s, 9, sub),
      bekannt: R.spellsKnownFor(s, 9, 3, sub),
      liste: R.spellListFor(s, sub),
      anderer: R.spellSlotsFor(s, 9, "order-of-the-lycan"),
      ohne: R.spellSlotsFor(s, 9, ""),
    };
  });
  if (d.zwei.some((n) => n)) throw new Error("auf Stufe 2 schon Plätze");
  if (d.drei[0] !== 1) throw new Error("Stufe 3: " + JSON.stringify(d.drei));
  if (d.neun[1] !== 2) throw new Error("Stufe 9 (wie Hexenmeister 3): " + JSON.stringify(d.neun));
  if (d.zwanzig[2] !== 2) throw new Error("Stufe 20 (wie Hexenmeister 6): " + JSON.stringify(d.zwanzig));
  if (d.tricks !== 2 || d.bekannt !== 4) throw new Error("Tricks/bekannt: " + d.tricks + "/" + d.bekannt);
  if (d.liste !== "warlock") throw new Error("Liste: " + d.liste);
  // Und nur dieser Orden: die anderen bleiben ohne Zauberwirken.
  if (d.anderer.some((n) => n)) throw new Error("Lykaner hat Plätze");
  if (d.ohne.some((n) => n)) throw new Error("ohne Orden Plätze");
});

await step("seine Zauberauswahl stammt aus der Hexenmeisterliste", async () => {
  const d = await p.evaluate(() => {
    const c = {
      classes: [{ classSlug: "homebrew-blood-hunter", level: 9, subclass: "order-of-the-profane-soul" }],
      abilities: { charisma: 16 },
      knownSpellIds: ["srd-eldritch-blast", "srd-charm-person", "srd-hold-person", "srd-fireball"],
    };
    const sel = window.DND_RULES.spellSelection(c, { charisma: 3 });
    return sel.map((x) => ({ klasse: x.classSlug, grad: x.maxSpellLevel, vorrat: x.pool.map((s) => s.slug) }));
  });
  if (!d.length) throw new Error("keine Zauberauswahl");
  const v = d[0].vorrat;
  if (!v.includes("srd-eldritch-blast")) throw new Error("Unheimlicher Strahl fehlt: " + v.join(", "));
  if (!v.includes("srd-hold-person")) throw new Error("Person festhalten fehlt: " + v.join(", "));
  // Feuerball steht nicht auf der Hexenmeisterliste - er darf nicht dabei sein.
  if (v.includes("srd-fireball")) throw new Error("Feuerball im Vorrat");
});

// --- Gegenproben: die SRD-Klassen bleiben, wie sie waren ------------------
await step("die SRD-Klassen sind unverändert", async () => {
  const d = await p.evaluate(() => {
    const R = window.DND_RULES;
    const out = {};
    for (const s of ["wizard", "sorcerer", "bard", "cleric", "druid", "warlock", "paladin", "ranger"]) {
      out[s] = [R.cantripsFor(s, 20), R.spellsKnownFor(s, 20, 3), R.maxSpellLevelFor(s, 20),
        R.spellSlotsFor(s, 5).join(",")];
    }
    return out;
  });
  const soll = {
    wizard: [5, 23, 9, "4,3,2,0,0,0,0,0,0"],
    sorcerer: [6, 15, 9, "4,3,2,0,0,0,0,0,0"],
    bard: [4, 22, 9, "4,3,2,0,0,0,0,0,0"],
    cleric: [5, 23, 9, "4,3,2,0,0,0,0,0,0"],
    druid: [4, 23, 9, "4,3,2,0,0,0,0,0,0"],
    warlock: [4, 15, 9, "0,0,2,0,0,0,0,0,0"],
    paladin: [0, 13, 5, "4,2,0,0,0,0,0,0,0"],
    ranger: [0, 11, 5, "4,2,0,0,0,0,0,0,0"],
  };
  for (const [k, v] of Object.entries(soll)) {
    if (JSON.stringify(d[k]) !== JSON.stringify(v)) throw new Error(k + ": " + JSON.stringify(d[k]) + " statt " + JSON.stringify(v));
  }
});

await step("die Homebrew-Listen fassen die SRD-Klassen nicht an", async () => {
  // Die Zuordnung darf nur Homebrew-Slugs HINZUFÜGEN. Verlöre oder gewänne
  // eine SRD-Klasse dabei einen Zauber, wäre das Regelwerk verbogen.
  const ist = await p.evaluate(() => {
    const D = window.DND_DATA;
    const out = {};
    for (const k of ["bard", "druid", "warlock", "cleric", "wizard", "paladin", "ranger", "sorcerer"]) {
      out[k] = (D.spells || []).filter((s) => (s.classes || []).includes(k)).length;
    }
    return out;
  });
  // Stand mit den Zaubern aus Xanathar und Tasha (js/data-spells-buecher.js);
  // die SRD-Zauber selbst haben sich nicht verändert.
  const soll = { bard: 139, druid: 153, warlock: 122, cleric: 126, wizard: 330, paladin: 49, ranger: 64, sorcerer: 199 };
  const falsch = Object.entries(soll).filter(([k, n]) => ist[k] !== n).map(([k, n]) => `${k}: ${ist[k]} statt ${n}`);
  if (falsch.length) throw new Error(falsch.join(", "));
});

await step("der Fehler ist nachweisbar: ohne die Listen ist der Vorrat wieder leer", async () => {
  const leer = await p.evaluate(() => {
    const D = window.DND_DATA;
    // Die Zuordnung wieder entfernen, wie sie vor dieser Datei war.
    const slugs = Object.keys(window.DND_CLASS_SPELLLISTS || {});
    const gemerkt = new Map();
    for (const sp of D.spells) {
      const vorher = sp.classes || [];
      if (vorher.some((c) => slugs.includes(c))) {
        gemerkt.set(sp.slug, vorher.slice());
        sp.classes = vorher.filter((c) => !slugs.includes(c));
      }
    }
    const zahl = D.spells.filter((s) => (s.classes || []).includes("homebrew-witch")).length;
    for (const [slug, klassen] of gemerkt) {
      const sp = D.spells.find((x) => x.slug === slug);
      if (sp) sp.classes = klassen;
    }
    return zahl;
  });
  if (leer !== 0) throw new Error("trotzdem " + leer + " Zauber");
});

// --- Verweise der Nachtragslisten ---------------------------------------
// `dazu` und `ohne` nennen Zauber über ihren Slug, und der Lader in
// js/data-class-spelllists.js nimmt still nur die, die es gibt
// (`if (nachSlug.has(s))`). Ein falsches Präfix fällt also lautlos heraus -
// so verlor der Elementalist "Elemente absorbieren" (srd- statt xge-) und
// der Former sechs von sieben Nachträgen.
await step("kein Verweis der Nachtragslisten zeigt ins Leere", async () => {
  const offen = await p.evaluate(() => {
    const vorhanden = new Set((window.DND_DATA.spells || []).map((x) => x.slug));
    const out = [];
    for (const [klasse, regel] of Object.entries(window.DND_CLASS_SPELLLISTS || {})) {
      for (const feld of ["dazu", "ohne"]) {
        for (const sl of regel[feld] || []) if (!vorhanden.has(sl)) out.push(`${klasse}.${feld}: ${sl}`);
      }
    }
    return out;
  });
  if (offen.length) throw new Error(offen.length + " ins Leere: " + offen.slice(0, 8).join(" · "));
});

await step("jeder Nachtrag kommt auch an der Klasse an", async () => {
  const fehlt = await p.evaluate(() => {
    const nachSlug = new Map((window.DND_DATA.spells || []).map((x) => [x.slug, x]));
    const out = [];
    for (const [klasse, regel] of Object.entries(window.DND_CLASS_SPELLLISTS || {})) {
      for (const sl of regel.dazu || []) {
        if ((regel.ohne || []).includes(sl)) continue;
        const sp = nachSlug.get(sl);
        if (!sp) continue;
        if (!(sp.classes || []).includes(klasse)) out.push(`${klasse}: ${sl}`);
      }
    }
    return out;
  });
  if (fehlt.length) throw new Error(fehlt.length + " nicht angekommen: " + fehlt.slice(0, 8).join(" · "));
});

// --- Elemente absorbieren ------------------------------------------------
// Xanathar nennt die auslösenden Schadensarten in der Wirkzeit: acid, cold,
// fire, lightning, thunder. Im Bestand stand "Gift" - eine Art, gegen die der
// Zauber ausdrücklich NICHT hilft - und "Donner" fehlte.
await step("Elemente absorbieren nennt die fünf richtigen Schadensarten", async () => {
  const t = await p.evaluate(() =>
    (window.DND_DATA.spells || []).find((x) => x.slug === "xge-absorb-elements")?.description || "");
  if (!t) throw new Error("Zauber fehlt");
  for (const art of ["Säure", "Kälte", "Feuer", "Blitz", "Donner"]) {
    if (!t.includes(art)) throw new Error("fehlt: " + art + " – " + t.slice(0, 120));
  }
  if (/Gift/.test(t)) throw new Error("Gift gehört nicht dazu: " + t.slice(0, 120));
});

await step("der Elementalist bekommt Elemente absorbieren wirklich", async () => {
  const k = await p.evaluate(() =>
    (window.DND_DATA.spells || []).find((x) => x.slug === "xge-absorb-elements")?.classes || []);
  for (const klasse of ["druid", "ranger", "sorcerer", "wizard", "homebrew-elementalist"]) {
    if (!k.includes(klasse)) throw new Error(klasse + " fehlt: " + k.join(", "));
  }
});

console.log(errs.length ? "FEHLSCHLAEGE: " + errs.length : "alles gruen");
if (errs.length) { console.log(errs.slice(0, 12).join("\n")); process.exitCode = 1; }
await b.close();
