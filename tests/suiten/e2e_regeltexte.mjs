// Regeltexte und Materialkomponenten: was vorher nur als Name dastand.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
let ok = 0, fail = 0;
const t = (n, c, extra) => { if (c) { ok++; console.log("  ok " + n); } else { fail++; console.log("  FAIL " + n + (extra ? " :: " + extra : "")); } };

const b = await chromium.launch(BROWSER);
const p = await b.newPage({ viewport: { width: 1280, height: 1000 } });
const err = [];
p.on("console", (m) => { if (m.type() === "error") err.push(m.text()); });
p.on("pageerror", (e) => err.push("pageerror: " + e.message));
await p.goto(BASE + "/index.html#/");
await p.waitForFunction(() => window.DND_DATA && window.DND_DATA.merkmalsText && window.DND_DATA.klassentexte);

const r = await p.evaluate(() => {
  const D = window.DND_DATA, L = window.DND_LIB;

  const volkOhne = [];
  for (const race of D.races || []) for (const tr of race.traits || []) {
    const n = typeof tr === "string" ? tr : tr.name;
    const txt = (typeof tr !== "string" && tr.text) || D.merkmalsText(n) || (n === "Odemwaffe" && race.odemwaffe?.text) || "";
    if (!txt) volkOhne.push(`${race.name}: ${n}`);
  }

  const klasseOhne = [];
  let merkmale = 0;
  for (const c of D.classes || []) {
    for (const [lvl, fs] of Object.entries(c.featuresByLevel || {}))
      for (const f of fs) { merkmale++; if (!L.featureText(f)) klasseOhne.push(`${c.name} St${lvl} ${L.featureName(f)}`); }
    for (const sub of c.subclasses || [])
      for (const [lvl, fs] of Object.entries(sub.featuresByLevel || {}))
        for (const f of fs) { merkmale++; if (!L.featureText(f)) klasseOhne.push(`${c.name}/${sub.name} St${lvl} ${L.featureName(f)}`); }
  }

  const spells = D.spells || [];
  const mitM = spells.filter((s) => /M/.test(s.components || ""));
  const mOhneMaterial = mitM.filter((s) => !s.material);
  const materialOhneM = spells.filter((s) => s.material && !/M/.test(s.components || ""));
  const kurz = [...(D.races || []).flatMap((race) => (race.traits || []).map((tr) => {
    const n = typeof tr === "string" ? tr : tr.name;
    return D.merkmalsText(n) || "";
  }))].filter((x) => x && x.length < 25);

  return {
    volkOhne, klasseOhne, merkmale,
    klassentexte: D.klassentexte,
    mZauber: mitM.length,
    mOhneMaterial: mOhneMaterial.map((s) => s.slug),
    materialOhneM: materialOhneM.map((s) => s.slug),
    mitWert: mitM.filter((s) => s.materialWert).length,
    verbraucht: mitM.filter((s) => s.materialVerbraucht).length,
    zuKurz: kurz,
    // Stichproben
    feuerball: spells.find((s) => s.slug === "srd-fireball")?.material,
    toteErwecken: spells.find((s) => s.slug === "srd-raise-dead"),
    kampfrausch: (() => { const c = D.classes.find((x) => x.slug === "barbarian");
      return L.featureText((c.featuresByLevel[1] || []).find((f) => L.featureName(f) === "Kampfrausch")); })(),
    stammvolk: D.merkmalsText("+2 Konstitution"),
    // Stufenabhängige Werte: der Schaden des Hinterhältigen Angriffs stand
    // nirgends - genau die Zahl, um die es einem Schurken geht.
    schleich: [1, 3, 5, 7, 11, 19, 20].map((l) => window.DND_RULES.classScaling([{ classSlug: "rogue", level: l }])["Hinterhältiger Angriff"]),
    schleichReihe: window.DND_RULES.scalingTable("rogue", "Hinterhältiger Angriff").length,
    kampfrausch12: window.DND_RULES.classScaling([{ classSlug: "barbarian", level: 12 }])["Kampfrausch"],
    kampfkunst11: window.DND_RULES.classScaling([{ classSlug: "monk", level: 11 }])["Kampfkunst"],
    keineKlassentabelle: !(() => {
      for (const c of D.classes || []) {
        for (const [, fs] of Object.entries(c.featuresByLevel || {}))
          for (const f of fs) if (/Klassentabelle/.test(L.featureText(f) || "")) return true;
      }
      return false;
    })(),
    bogenSchurke: (() => {
      const c = { id: "x", name: "P", race: "human", className: "rogue", subclass: "", targetLevel: 9,
        classes: [{ classSlug: "rogue", subclass: "", level: 9 }], background: "criminal",
        abilities: { str: 10, dex: 16, con: 12, int: 12, wis: 10, cha: 10 }, skillProficiencies: [],
        inventory: [], knownSpellIds: [], featureChoices: {}, toolChoices: {}, asiChoices: {}, featChoices: {}, hp: {}, currency: {} };
      return window.DND_SHEET.derive(c).snapshot.features.find((f) => f.startsWith("Hinterhältiger Angriff"));
    })(),
    sprachen: D.merkmalsText("Sprachen: Gemeinsprache und Zwergisch"),
  };
});

t("Kein Volksmerkmal ohne Regeltext", r.volkOhne.length === 0, r.volkOhne.slice(0, 5).join(" | "));
t(`Kein Klassenmerkmal ohne Regeltext (von ${r.merkmale})`, r.klasseOhne.length === 0, r.klasseOhne.slice(0, 5).join(" | "));
t("Alle 162 nachgetragenen Klassentexte fanden ihr Merkmal",
  r.klassentexte.gesetzt === 162 && r.klassentexte.verfehlt.length === 0,
  `${r.klassentexte.gesetzt} gesetzt, verfehlt: ${r.klassentexte.verfehlt.join(", ")}`);
t("Kein Regeltext ist bloß eine Floskel (unter 25 Zeichen)", r.zuKurz.length === 0, r.zuKurz.join(" | "));
t("Kampfrausch nennt Bonusaktion, Vorteil und Resistenz",
  /Bonusaktion/.test(r.kampfrausch) && /Vorteil/.test(r.kampfrausch) && /Resistenz/.test(r.kampfrausch));
t("Stammvolk-Attribut wird sauber ausformuliert",
  r.stammvolk.startsWith("Dein Konstitutionswert steigt um 2"), r.stammvolk);
t("Sprachen-Merkmal wird ausformuliert", /Du sprichst, liest und schreibst/.test(r.sprachen), r.sprachen);

t(`Alle ${r.mZauber} Zauber mit „M“ haben eine Materialkomponente`,
  r.mOhneMaterial.length === 0, r.mOhneMaterial.join(", "));
t("Kein Material bei Zaubern ohne „M“", r.materialOhneM.length === 0, r.materialOhneM.join(", "));
t("Feuerball: Fledermausguano und Schwefel", /Guano/i.test(r.feuerball || ""), r.feuerball);
t("Tote erwecken: 500 GM Diamant, wird verbraucht",
  r.toteErwecken.materialWert === 500 && r.toteErwecken.materialVerbraucht === true,
  JSON.stringify({ w: r.toteErwecken.materialWert, v: r.toteErwecken.materialVerbraucht }));
t("Es gibt kostbare und verbrauchte Komponenten", r.mitWert >= 50 && r.verbraucht >= 30,
  `Wert ${r.mitWert}, verbraucht ${r.verbraucht}`);

// ---- Anzeige ----
await p.goto(BASE + "/index.html#/compendium/spells/srd-raise-dead");
await p.waitForSelector(".page"); await p.waitForTimeout(400);
const zauberText = await p.evaluate(() => document.body.innerText);
t("Zauberseite zeigt die Materialkomponente mit Wert und Verbrauch",
  /Materialkomponente/.test(zauberText) && /Diamant/.test(zauberText)
  && /500/.test(zauberText) && /verbraucht/.test(zauberText));

await p.goto(BASE + "/index.html#/compendium/classes/barbarian");
await p.waitForSelector(".page"); await p.waitForTimeout(400);
const klasseText = await p.evaluate(() => document.body.innerText);
t("Klassenseite zeigt den Regeltext zum Kampfrausch",
  /Kampfrausch/.test(klasseText) && /Bonusaktion/.test(klasseText));

await p.goto(BASE + "/index.html#/compendium/races/dwarf-hill");
await p.waitForSelector(".page"); await p.waitForTimeout(400);
const volkText = await p.evaluate(() => document.body.innerText);
t("Volksseite zeigt den Regeltext zur Zwergenzähigkeit",
  /Zwergenzähigkeit/.test(volkText) && /Trefferpunktemaximum/.test(volkText));

t("Hinterhältiger Angriff: 1W6 auf Stufe 1 bis 10W6 ab Stufe 19",
  JSON.stringify(r.schleich) === JSON.stringify(["1W6", "2W6", "3W6", "4W6", "6W6", "10W6", "10W6"]),
  JSON.stringify(r.schleich));
t("Die Stufenreihe hat zehn Stufen", r.schleichReihe === 10, String(r.schleichReihe));
t("Kampfrausch auf Stufe 12: 5× je Rast, +3 Schaden",
  /5× je lange Rast/.test(r.kampfrausch12) && /\+3/.test(r.kampfrausch12), r.kampfrausch12);
t("Kampfkunstwürfel auf Stufe 11 ist 1W8", r.kampfkunst11 === "1W8", r.kampfkunst11);
t("Kein Merkmalstext verweist noch auf eine „Klassentabelle“", r.keineKlassentabelle);
t("Der Bogen nennt den Schaden: „Hinterhältiger Angriff: 5W6“",
  r.bogenSchurke === "Hinterhältiger Angriff: 5W6", r.bogenSchurke);

await p.goto(BASE + "/index.html#/compendium/classes/rogue");
await p.waitForSelector(".page"); await p.waitForTimeout(400);
const schurkeText = await p.evaluate(() => document.body.innerText);
t("Klassenseite zeigt die Stufenreihe des Hinterhältigen Angriffs",
  /Hinterhältiger Angriff nach Stufe/.test(schurkeText) && /10W6/.test(schurkeText));

t("Kein horizontaler Overflow", await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
t("Keine Konsolenfehler", err.length === 0, err.slice(0, 3).join(" | "));

console.log(`\n${ok} ok, ${fail} FAIL`);
await b.close();
process.exit(fail ? 1 : 0);
