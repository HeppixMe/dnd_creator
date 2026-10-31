// Bewegungsraten - Daten, Rechnung und beide Sprachen.
//
// Der Anlass: Die App ist metrisch, die Quelle (SRD 5.1) imperial. Gerechnet
// wird mit 5 Fuß = 1,5 Meter, also ist JEDE Bewegungsrate ein Vielfaches von
// 1,5 m. 19 Monster hielten sich nicht daran: bei ihnen waren die halben
// Meterzahlen auf ganze gerundet - mal auf, mal ab. 5 Fuß standen als "2 m"
// da (statt 1,5 m), 15 Fuß als "4 m" (statt 4,5 m), 25 Fuß als "8 m" (statt
// 7,5 m). Auf dem Spielraster ist das ein Feld zu viel oder zu wenig.
//
// Dazu kam in englischer Oberfläche ein zweiter Fehler: die allgemeine
// Listenregel trennt an Kommas - und hielt das deutsche Dezimalkomma für
// einen Trenner. Aus "1,5 m, fliegend 9 m" wurde "1, 16.7 ft, fliegend 9 m".
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
const B = BASE + "/index.html";

const b = await chromium.launch(BROWSER);
const p = await b.newPage({ viewport: { width: 1500, height: 1100 } });
const errs = [];
p.on("pageerror", (e) => errs.push("PAGEERROR: " + e.message));
p.on("console", (m) => { if (m.type() === "error") errs.push("CONSOLE: " + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log("  ok   " + l); }
  catch (e) { console.log("  FAIL " + l + " :: " + String(e.message).split(String.fromCharCode(10)).slice(0, 3).join(" | ")); errs.push(l); } };

const sprache = async (code) => {
  await p.goto(B);
  await p.evaluate((c) => localStorage.setItem("dnd:sprache", c), code);
  await p.goto(B);
  await p.waitForFunction(() => !!window.DND_DATA && !!window.DND_I18N);
  await p.waitForTimeout(400);
};

await p.goto(B);
await p.evaluate(() => localStorage.clear());
await sprache("de");

// --- Daten ---------------------------------------------------------------
await step("die Korrekturdatei greift", async () => {
  const n = await p.evaluate(() => window.DND_DATA.monsterBewegungKorrigiert);
  if (n !== 19) throw new Error("korrigiert: " + n + " (erwartet 19)");
});

await step("jede Bewegungsrate der Monster ist ein Vielfaches von 1,5 m", async () => {
  const krumm = await p.evaluate(() => {
    const out = [];
    for (const m of window.DND_DATA.monsters || []) {
      for (const t of String(m.speed || "").matchAll(/([\d.,]+)\s*m\b/g)) {
        const n = Number(t[1].replace(",", "."));
        if (!Number.isFinite(n) || Math.abs(n / 1.5 - Math.round(n / 1.5)) > 1e-9) out.push(m.slug + ": " + m.speed);
      }
    }
    return out;
  });
  if (krumm.length) throw new Error(krumm.length + " krumme Werte, z. B. " + krumm.slice(0, 4).join(" | "));
});

// Die Prüfregel gilt für JEDE Entfernung, nicht nur für Bewegungsraten -
// und die Hälfte davon wurde hier bisher nicht gemessen. Gefunden hat der
// Durchgang genau eine: "Rückruf" stand mit 2 m da, das SRD nennt 5 feet
// (= 1,5 m). Dieselbe Fehlerart wie bei den 19 Monstern, nur in einem
// anderen Feld. Richtiggestellt in js/data-spell-reichweiten-de.js.
await step("dasselbe für die Reichweiten aller Zauber", async () => {
  const krumm = await p.evaluate(() => {
    const out = [];
    for (const sp of window.DND_DATA.spells || []) {
      for (const t of String(sp.range || "").matchAll(/([\d.,]+)\s*m\b/g)) {
        const n = Number(t[1].replace(",", "."));
        if (!Number.isFinite(n) || Math.abs(n / 1.5 - Math.round(n / 1.5)) > 1e-9) out.push(sp.slug + ": " + sp.range);
      }
    }
    return out;
  });
  if (krumm.length) throw new Error(krumm.length + " krumme Reichweiten, z. B. " + krumm.slice(0, 4).join(" | "));
});

await step("Rückruf steht auf den 1,5 m des SRD, auch im Beschreibungstext", async () => {
  const r = await p.evaluate(() => {
    const sp = (window.DND_DATA.spells || []).find((x) => x.slug === "srd-word-of-recall");
    return sp ? { range: sp.range, desc: sp.description, n: window.DND_DATA.zauberreichweitenKorrigiert } : null;
  });
  if (!r) throw new Error("Zauber fehlt");
  if (r.range !== "1,5 m") throw new Error("Reichweite: " + r.range);
  // js/data-enrich.js baut die Beschreibung aus `range` - die Korrekturdatei
  // muss davor laufen, sonst stünde dort weiter "Reichweite 2 m".
  if (!/Reichweite 1,5 m/.test(r.desc || "")) throw new Error("Text: " + String(r.desc).slice(0, 160));
  if (r.n !== 1) throw new Error("korrigiert: " + r.n);
});

await step("dasselbe für die Bewegungsraten der Völker", async () => {
  const krumm = await p.evaluate(() => {
    const out = [];
    for (const r of window.DND_DATA.races || []) {
      const m = window.DND_RULES.metersFromFeet(r.speed);
      if (m == null || Math.abs(m / 1.5 - Math.round(m / 1.5)) > 1e-9) out.push(r.slug + ": " + r.speed);
    }
    return out;
  });
  if (krumm.length) throw new Error(krumm.join(", "));
});

// Die Werte stehen hier als Fuß, wie das SRD sie nennt - so ist geprüft, was
// die Quelle sagt, und nicht nur, dass die Umrechnung in sich stimmt.
const SOLL = {
  "srd-monster-bat": "1,5 m, fliegend 9 m",                                   // 5 ft., fly 30 ft.
  "srd-monster-owl": "1,5 m, fliegend 18 m",                                  // 5 ft., fly 60 ft.
  "srd-monster-violet-fungus": "1,5 m",                                       // 5 ft.
  "srd-monster-gelatinous-cube": "4,5 m",                                     // 15 ft.
  "srd-monster-mimic": "4,5 m",                                               // 15 ft.
  "srd-monster-priest": "7,5 m",                                              // 25 ft.
  "srd-monster-animated-armor": "7,5 m",                                      // 25 ft.
  "srd-monster-white-dragon-wyrmling": "9 m, fliegend 18 m, schwimmend 9 m, grabend 4,5 m", // 30/60/30/15 ft.
  "srd-monster-badger": "6 m, grabend 1,5 m",                                 // 20 ft., burrow 5 ft.
  "srd-monster-vampire-bat-form": "1,5 m, fliegend 9 m",                      // 5 ft., fly 30 ft.
};
await step("die vormals falsch gerundeten Monster stehen auf den SRD-Werten", async () => {
  const ist = await p.evaluate((slugs) => Object.fromEntries(slugs.map((s) =>
    [s, (window.DND_DATA.monsters || []).find((m) => m.slug === s)?.speed ?? null])), Object.keys(SOLL));
  const falsch = Object.entries(SOLL).filter(([s, v]) => ist[s] !== v)
    .map(([s, v]) => `${s}: "${ist[s]}" statt "${v}"`);
  if (falsch.length) throw new Error(falsch.join(" | "));
});

await step("Völker: Waldelf 35 Fuß, Hügelzwerg 25 Fuß, Zentaur 40 Fuß", async () => {
  const d = await p.evaluate(() => {
    const f = (s) => (window.DND_DATA.races || []).find((r) => r.slug === s);
    const r = window.DND_RULES;
    return { wald: [f("elf-wood")?.speed, r.speedText(f("elf-wood")?.speed)],
      zwerg: [f("dwarf-hill")?.speed, r.speedText(f("dwarf-hill")?.speed)],
      centaur: [f("homebrew-centaur")?.speed, r.speedText(f("homebrew-centaur")?.speed)] };
  });
  const soll = { wald: [35, "10,5 m"], zwerg: [25, "7,5 m"], centaur: [40, "12 m"] };
  for (const [k, v] of Object.entries(soll)) {
    if (d[k][0] !== v[0] || d[k][1] !== v[1]) throw new Error(`${k}: ${JSON.stringify(d[k])} statt ${JSON.stringify(v)}`);
  }
});

// --- Rechnung ------------------------------------------------------------
// Rüstung ohne die verlangte Stärke kostet 10 Fuß = 3 m; die Belastungs-
// variante 10 bzw. 20 Fuß = 3 bzw. 6 m.
await step("Rüstung ohne die verlangte Stärke kostet 3 m", async () => {
  const d = await p.evaluate(() => {
    const held = { inventory: [{ itemSlug: "srd-armor-plate-armor", quantity: 1, equipped: true }] };
    const R = window.DND_RULES;
    return { schwach: R.armorSpeedPenalty(held, 10), stark: R.armorSpeedPenalty(held, 15) };
  });
  if (d.schwach.abzug !== 3 || d.schwach.verlangt !== 15) throw new Error("schwach: " + JSON.stringify(d.schwach));
  if (d.stark.abzug !== 0) throw new Error("mit Stärke 15 trotzdem Abzug: " + JSON.stringify(d.stark));
});

await step("belastet kostet 3 m, stark belastet 6 m", async () => {
  const d = await p.evaluate(() => {
    const R = window.DND_RULES;
    // Stärke 10, mittelgroß: belastet über 25 kg, stark belastet über 50 kg.
    // Gewogen wird über den Gegenstand aus dem Bestand (Plattenrüstung,
    // 29 kg); ein Eintrag mit eigenem `weight` wird nicht gewogen.
    const mit = (n) => R.encumbrance({ inventory: n ? [{ itemSlug: "srd-armor-plate-armor", quantity: n }] : [] }, 10, "Mittelgroß");
    return { leer: mit(0), mittel: mit(1), voll: mit(2) };
  });
  if (d.leer.abzug !== 0) throw new Error("leer: " + JSON.stringify(d.leer));
  if (d.mittel.abzug !== 3 || d.mittel.stufe !== "leicht") throw new Error("29 kg: " + JSON.stringify(d.mittel));
  if (d.voll.abzug !== 6 || d.voll.stufe !== "stark") throw new Error("58 kg: " + JSON.stringify(d.voll));
});

await step("der Bogen zieht beide Abzüge von der Bewegungsrate ab", async () => {
  const d = await p.evaluate(() => {
    const held = {
      id: "bw-test", name: "Prüfling", className: "fighter",
      classes: [{ classSlug: "fighter", level: 3 }],
      abilities: { strength: 10, dexterity: 12, constitution: 14, intelligence: 10, wisdom: 10, charisma: 10 },
      race: "dwarf-hill", background: "soldier", skillProficiencies: [], languages: ["Gemeinsprache"],
      inventory: [{ itemSlug: "srd-armor-plate-armor", quantity: 1, equipped: true }],
      knownSpellIds: [], notes: [], hp: { current: 28, max: 28, temp: 0 },
      currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 }, conditions: [], spentHitDice: 0,
      deathSaves: { successes: 0, failures: 0 }, inspiration: false,
    };
    const x = window.DND_SHEET.derive(held);
    return { basis: x.speedBasis, speed: x.speed, ruestung: x.bewegungsabzug.abzug, last: x.belastung.abzug };
  });
  // Hügelzwerg 7,5 m, Plattenrüstung ohne Stärke 15 (-3 m) und über der
  // Belastungsschwelle (-3 m) -> 1,5 m.
  if (d.basis !== 7.5) throw new Error("Basis: " + d.basis);
  if (d.ruestung !== 3 || d.last !== 3) throw new Error("Abzüge: " + JSON.stringify(d));
  if (d.speed !== 1.5) throw new Error("Bewegungsrate: " + d.speed);
});

// --- Englisch ------------------------------------------------------------
await sprache("en");

await step("jede Bewegungsrate der Monster wird ganz englisch", async () => {
  const schlecht = await p.evaluate(() => {
    const out = [];
    const alle = new Set((window.DND_DATA.monsters || []).map((m) => m.speed).filter(Boolean));
    for (const s of alle) {
      const en = window.DND_I18N.uebersetze(s);
      // Kein " m" mehr, kein deutsches Bewegungswort, keine zerschnittene Zahl.
      if (/ m\b/.test(en) || /fliegend|schwimmend|kletternd|grabend|schwebend/.test(en) || /\d,\s/.test(en)) out.push([s, en]);
    }
    return out;
  });
  if (schlecht.length) throw new Error(schlecht.length + " nicht sauber: " + JSON.stringify(schlecht.slice(0, 3)));
});

await step("das Dezimalkomma wird nicht als Listentrenner gelesen", async () => {
  const d = await p.evaluate(() => ({
    eins: window.DND_I18N.uebersetze("1,5 m, fliegend 9 m"),
    zwei: window.DND_I18N.uebersetze("9 m, fliegend 18 m, schwimmend 9 m, grabend 4,5 m"),
    drei: window.DND_I18N.uebersetze("0 m, fliegend 12 m (schwebend)"),
    vier: window.DND_I18N.uebersetze("schwimmend 15 m"),
  }));
  const soll = { eins: "5 ft, fly 30 ft", zwei: "30 ft, fly 60 ft, swim 30 ft, burrow 15 ft",
    drei: "0 ft, fly 40 ft (hover)", vier: "swim 50 ft" };
  for (const [k, v] of Object.entries(soll)) if (d[k] !== v) throw new Error(`${k}: "${d[k]}" statt "${v}"`);
});

await step("die Bewegungsrate steht auch auf der Monsterseite englisch", async () => {
  await p.goto(BASE + "/#/compendium/monsters/srd-monster-white-dragon-wyrmling");
  await p.waitForTimeout(400);
  const text = (await p.innerText("main")).replace(/\s+/g, " ");
  if (!/30 ft, fly 60 ft, swim 30 ft, burrow 15 ft/.test(text)) throw new Error("Zeile fehlt: " + text.slice(0, 260));
  if (/fliegend|schwimmend|grabend/.test(text)) throw new Error("noch deutsche Bewegungswörter");
});

await step("die Bewegungsrate eines Volkes steht in Fuß", async () => {
  await p.goto(BASE + "/#/compendium/races/elf-wood");
  await p.waitForTimeout(400);
  const text = (await p.innerText("main")).replace(/\s+/g, " ");
  if (!/35 ft/.test(text)) throw new Error("35 ft fehlt: " + text.slice(0, 200));
});

await step("zurück auf Deutsch stehen die Meter wieder da", async () => {
  await sprache("de");
  await p.goto(BASE + "/#/compendium/monsters/srd-monster-bat");
  await p.waitForTimeout(400);
  const text = (await p.innerText("main")).replace(/\s+/g, " ");
  if (!/1,5 m, fliegend 9 m/.test(text)) throw new Error("Zeile fehlt: " + text.slice(0, 200));
});

console.log(errs.length ? "FEHLSCHLAEGE: " + errs.length : "alles gruen");
if (errs.length) { console.log(errs.slice(0, 12).join("\n")); process.exitCode = 1; }
await b.close();
