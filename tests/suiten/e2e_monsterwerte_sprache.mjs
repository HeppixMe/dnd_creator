// Statblock der Monster: deutsche Mängel und die englische Fassung.
//
// Zwei Anlässe.
//
// Erstens war der deutsche Datenbestand in zwei Feldern nur halb deutsch:
// 42 Stellen trugen englische Fragmente oder einen Mischsatz aus beidem -
// "versteht the languages of its creator, kann aber nicht sprechen", "any six
// languages", "any non-lawful alignment". Dazu ein Grammatikfehler bei
// 13 Monstern ("eine beliebige Sprachen") und ein Tippfehler bei der
// Rieseneule.
//
// Zweitens stand in englischer Oberfläche der halbe Statblock deutsch da:
// Typ, Gesinnung, der Zusatz zur Rüstungsklasse, die Trefferwürfel ("5W8"
// statt "5d8"), die Sinne und alle Fähigkeiten, Aktionen und Reaktionen.
// Die Sinne waren sogar halb übersetzt - "Darkvision 60 ft., Blindsicht 3 m,
// passive Wahrnehmung 14".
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
  await p.waitForTimeout(500);
};
const monster = (slug) => p.evaluate((s) => {
  const m = (window.DND_DATA.monsters || []).find((x) => x.slug === s) || {};
  return { type: m.type, alignment: m.alignment, languages: m.languages, hitDice: m.hitDice,
    armorClassDetail: m.armorClassDetail, senses: m.senses, speed: m.speed,
    erste: (m.specialAbilities || [])[0] || (m.actions || [])[0] || null };
}, slug);

await p.goto(B);
await p.evaluate(() => localStorage.clear());
await sprache("de");

// --- Deutsche Seite ------------------------------------------------------
await step("die deutsche Korrekturdatei greift", async () => {
  const n = await p.evaluate(() => window.DND_DATA.monsterStatblockKorrigiert);
  if (n !== 42) throw new Error("korrigiert: " + n + " (erwartet 42)");
});

await step("keine englischen Fragmente mehr in Gesinnung und Sprachen", async () => {
  const rest = await p.evaluate(() => {
    const schlecht = /\b(understands?|doesn't|can't|cant|speaks?|any|alignment|all|creator|knew|plus|languages|commands|given|works|only|Druidic|Common|Thieves|Riesenulen)\b/;
    const out = [];
    for (const m of window.DND_DATA.monsters || []) {
      for (const f of ["alignment", "languages"]) {
        if (typeof m[f] === "string" && schlecht.test(m[f])) out.push(`${m.slug} ${f}: ${m[f]}`);
      }
    }
    return out;
  });
  if (rest.length) throw new Error(rest.length + " Reste, z. B. " + rest.slice(0, 3).join(" | "));
});

await step("die zwölf fehlenden Reaktionen sind ergänzt", async () => {
  const n = await p.evaluate(() => window.DND_DATA.monsterReaktionenErgaenzt);
  if (n !== 12) throw new Error("ergänzt: " + n + " (erwartet 12)");
  const d = await p.evaluate(() => {
    const f = (s) => (window.DND_DATA.monsters || []).find((m) => m.slug === s)?.reactions || [];
    return { ritter: f("srd-monster-knight")[0]?.name, blob: f("srd-monster-black-pudding")[0]?.name,
      riese: f("srd-monster-stone-giant")[0]?.name, bonus: f("srd-monster-marilith")[0]?.description };
  });
  if (d.ritter !== "Parieren" || d.blob !== "Zerteilen" || d.riese !== "Felsen fangen") throw new Error(JSON.stringify(d));
  // Der Bonus hängt an der Kreatur - die Marilith pariert mit 5, nicht mit 2.
  if (!/um 5 /.test(d.bonus || "")) throw new Error("Marilith-Bonus: " + d.bonus);
});

await step("die ausgebesserten Stellen stehen richtig da", async () => {
  const d = await p.evaluate(() => {
    const f = (s) => (window.DND_DATA.monsters || []).find((m) => m.slug === s) || {};
    return { golem: f("srd-monster-clay-golem").languages, wache: f("srd-monster-guard").languages,
      eule: f("srd-monster-giant-owl").languages, bandit: f("srd-monster-bandit").alignment,
      riese: f("srd-monster-cloud-giant").alignment };
  });
  const soll = {
    golem: "versteht die Sprachen seines Erschaffers, kann aber nicht sprechen",
    wache: "eine beliebige Sprache",
    eule: "Rieseneulen-Sprache, versteht Gemeinsprache, Elfisch und Sylvanisch, spricht sie aber nicht",
    bandit: "beliebige nicht-rechtschaffene Gesinnung",
    riese: "neutral gut (50 %) oder neutral böse (50 %)",
  };
  for (const [k, v] of Object.entries(soll)) if (d[k] !== v) throw new Error(`${k}: "${d[k]}" statt "${v}"`);
});

// --- Englische Seite -----------------------------------------------------
await sprache("en");

await step("die Tabelle ist nachgeladen", async () => {
  const n = await p.evaluate(() => Object.keys(window.DND_MONSTERS_EN?.felder || {}).length);
  if (n < 330) throw new Error("nur " + n + " Monster in der Tabelle");
});

await step("der Statblock eines Drachlings steht ganz englisch", async () => {
  const m = await monster("srd-monster-white-dragon-wyrmling");
  const soll = { type: "dragon", alignment: "chaotic evil", languages: "Draconic", hitDice: "5d8",
    armorClassDetail: "natural armor",
    senses: "Darkvision 60 ft., Blindsight 10 ft., passive Perception 14",
    speed: "9 m, fliegend 18 m, schwimmend 9 m, grabend 4,5 m" };
  // Die Bewegungsrate bleibt im Datenobjekt metrisch - sie wird erst in der
  // Oberfläche umgerechnet, damit sie auch bei Homebrew-Monstern wirkt.
  for (const [k, v] of Object.entries(soll)) if (m[k] !== v) throw new Error(`${k}: "${m[k]}" statt "${v}"`);
});

await step("die Sinne werden nicht mehr halb übersetzt", async () => {
  const schlecht = await p.evaluate(() => {
    const out = [];
    for (const m of window.DND_DATA.monsters || []) {
      if (typeof m.senses !== "string") continue;
      if (/Dunkelsicht|Blindsicht|Wahre Sicht|Erschütterungssinn|Wahrnehmung| m\b/.test(m.senses)) out.push(m.slug + ": " + m.senses);
    }
    return out;
  });
  if (schlecht.length) throw new Error(schlecht.length + " deutsch, z. B. " + schlecht.slice(0, 3).join(" | "));
});

await step("Fähigkeiten und Aktionen sind englisch", async () => {
  const m = await monster("srd-monster-bat");
  if (m.erste?.name !== "Echolocation") throw new Error("Name: " + JSON.stringify(m.erste));
  if (!/blindsight while deafened/.test(m.erste?.description || "")) throw new Error("Text: " + m.erste?.description);
});

await step("auch die ergänzten Reaktionen", async () => {
  const d = await p.evaluate(() => (window.DND_DATA.monsters || [])
    .find((m) => m.slug === "srd-monster-knight")?.reactions?.[0] || null);
  if (d?.name !== "Parry") throw new Error("Name: " + JSON.stringify(d));
  if (!/adds 2 to its AC/.test(d?.description || "")) throw new Error("Text: " + d?.description);
});

await step("die Trefferwürfel heißen d, nicht W", async () => {
  const schlecht = await p.evaluate(() => (window.DND_DATA.monsters || [])
    .filter((m) => typeof m.hitDice === "string" && /W/.test(m.hitDice)).map((m) => m.slug));
  if (schlecht.length) throw new Error(schlecht.length + " mit W: " + schlecht.slice(0, 4).join(", "));
});

await step("Herausforderungsgrad und Erfahrungspunkte englisch formatiert", async () => {
  await p.goto(BASE + "/#/compendium/monsters/srd-monster-archmage");
  await p.waitForTimeout(400);
  const text = (await p.innerText("main")).replace(/\s+/g, " ");
  if (!/CR 12 XP 8,400/.test(text)) throw new Error("Kopfzeile: " + text.slice(0, 180));
  if (!/Challenge Rating 12 \(8,400 XP\)/.test(text)) throw new Error("Werteliste: " + text.slice(0, 300));
  // "8.400" liest sich auf Englisch als acht Komma vier - der deutsche
  // Tausenderpunkt darf hier nicht stehen.
  if (/8\.400/.test(text)) throw new Error("deutscher Tausenderpunkt noch da");
});

// --- Messung über alle Monsterseiten -------------------------------------
const STOPP_QUELLE = "der|das|den|dem|des|ein|eine|einen|einem|und|oder|nicht|kein|keine|dein|deine|dich|ist|sind|wird|werden|für|mit|vom|aus|zum|zur|noch|wie|alle|alles|mehr|nur|auch|schon|dann|dort|sich|wähle|wählen|Stufe|Grad|Zauber|Waffe|Schaden|Ziel|Kreatur|Kreaturen|Treffer|Zug|Runde|Würfel|Sinne|Sprachen|Gesinnung|Größe|Rüstungsklasse|Trefferpunkte|Trefferwürfel|Bewegungsrate|Dunkelsicht|Blindsicht|versteht|sprechen|beliebige|Angriff|Nahkampf|Fernkampf|EP";

await step("keine deutsche Zeile auf irgendeiner der Monsterseiten", async () => {
  const slugs = await p.evaluate(() => (window.DND_DATA.monsters || []).map((m) => m.slug));
  if (slugs.length < 300) throw new Error("nur " + slugs.length + " Monster");
  const reste = new Map();
  for (const slug of slugs) {
    await p.goto(`${BASE}/#/compendium/monsters/${encodeURIComponent(slug)}`);
    await p.waitForTimeout(25);
    const treffer = await p.evaluate((q) => {
      const stopp = new RegExp("\\b(" + q + ")\\b");
      const w = document.querySelector("main") || document.body;
      const out = [];
      const walk = document.createTreeWalker(w, NodeFilter.SHOW_TEXT);
      for (let k = walk.nextNode(); k; k = walk.nextNode()) {
        const t = (k.nodeValue || "").replace(/\s+/g, " ").trim();
        if (t && (/[ÄÖÜäöüß]/.test(t) || stopp.test(t))) out.push(t);
      }
      return out;
    }, STOPP_QUELLE);
    for (const t of treffer) if (!reste.has(t)) reste.set(t, slug);
  }
  if (reste.size) {
    const liste = [...reste].slice(0, 6).map(([t, s]) => `${s}: ${t.slice(0, 80)}`).join(" | ");
    throw new Error(`${reste.size} deutsche Reste auf ${slugs.length} Seiten - ${liste}`);
  }
  console.log(`       ${slugs.length} Monsterseiten gefegt, 0 deutsche Reste`);
});

// --- Weg zurück ----------------------------------------------------------
await step("zurück auf Deutsch steht der deutsche Statblock wieder da", async () => {
  await sprache("de");
  const m = await monster("srd-monster-white-dragon-wyrmling");
  const soll = { type: "Drache", alignment: "chaotisch böse", languages: "Drakonisch", hitDice: "5W8",
    armorClassDetail: "natürliche Rüstung",
    senses: "Dunkelsicht 18 m, Blindsicht 3 m, passive Wahrnehmung 14" };
  for (const [k, v] of Object.entries(soll)) if (m[k] !== v) throw new Error(`${k}: "${m[k]}" statt "${v}"`);
  const bat = await monster("srd-monster-bat");
  if (bat.erste?.name !== "Echoortung") throw new Error("Fähigkeit: " + JSON.stringify(bat.erste));
});

await step("und der Wechsel hin und her bleibt stabil", async () => {
  for (let i = 0; i < 3; i++) {
    await p.evaluate(async () => { await window.DND_I18N.setze("en"); });
    await p.waitForTimeout(150);
    await p.evaluate(async () => { await window.DND_I18N.setze("de"); });
    await p.waitForTimeout(150);
  }
  const m = await monster("srd-monster-bat");
  if (m.senses !== "Blindsicht 18 m, passive Wahrnehmung 11") throw new Error("Sinne: " + m.senses);
  if (m.erste?.name !== "Echoortung") throw new Error("Fähigkeit: " + JSON.stringify(m.erste));
});

console.log(errs.length ? "FEHLSCHLAEGE: " + errs.length : "alles gruen");
if (errs.length) { console.log(errs.slice(0, 12).join("\n")); process.exitCode = 1; }
await b.close();
