// Baut die englischen Zauberwerte nach js/i18n-spells-en.js.
//
// Warum eine eigene Datei: js/i18n-srd-en.js traegt Name und Beschreibung
// jedes Eintrags. Die Zauberseite zeigt aber viel mehr - Wirkzeit, Reichweite,
// Komponenten, Materialkomponente, Wirkungsdauer, Schule und dazu die
// kompakten Mechanikwerte aus js/data-spell-mechanics.js (Rettungswurf-Erfolg,
// Schaden, Heilung, Wirkungsbereich, Steigerung). Die standen bisher nur
// deutsch da, auch in englischer Oberflaeche.
//
// Zwei Quellen, bewusst getrennt:
//
//   1. SRD 5.1 ueber die offene Schnittstelle (CC-BY-4.0), zwischengespeichert
//      in .srd-cache/. Von dort kommen Schule, Wirkzeit, Reichweite,
//      Komponenten, Wirkungsdauer und Materialkomponente der SRD-Zauber -
//      amtlicher Wortlaut statt Rueckuebersetzung.
//   2. Eigene Arbeit fuer alles, was die Schnittstelle nicht kennt: die aus
//      PHB/Xanathar/Tasha uebernommenen und die Homebrew-Zauber, und vor allem
//      die Mechanikwerte - die sind in diesem Projekt selbst geschrieben und
//      stehen nirgends englisch. Regelmaessige Formen uebersetzt die
//      Musterliste unten, der Rest steht in tools/i18n-spells-handarbeit.json.
//
// Einheiten: die Daten sind metrisch, die englischen Texte imperial - mit den
// Faktoren, die das Projekt ohnehin benutzt (1 Fuss = 0,3 m, 1 Pfund = 0,5 kg).
//
// Der Lauf bricht ab, wenn ein Wert keine Uebersetzung findet, und schreibt
// die offene Liste nach tools/i18n-spells-offen.json. So bleibt keine Zeile
// still deutsch stehen.
//
// Voraussetzung: .srd-cache/ ist gefuellt (node tools/srd-en-holen.mjs). Der
// Ordner ist nicht eingecheckt; das Ergebnis js/i18n-spells-en.js schon.
//
// Aufruf:  node tools/i18n-spells-en.mjs
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HIER, "..");

// ------------------------------------------------------- Datenbestand laden
// Die Datendateien sind Browserskripte, die window.DND_DATA an Ort und Stelle
// erweitern. Genau in dieser Reihenfolge laedt sie auch index.html.
const DATEIEN = [
  "js/data.js", "js/data-srd-extra.js", "js/data-srd-missing.js",
  "js/data-spells-extra.js", "js/data-spells-extra2.js", "js/data-spells-buecher.js",
  "js/data-spell-mechanics.js", "js/data-spell-materials.js",
  "js/data-spell-dauer-de.js", "js/data-spell-names-de.js", "js/data-units.js",
];
function ladeDaten() {
  const sandkasten = { window: {}, console };
  sandkasten.self = sandkasten.window;
  sandkasten.globalThis = sandkasten;
  const kontext = vm.createContext(sandkasten);
  for (const f of DATEIEN) {
    vm.runInContext(fs.readFileSync(path.join(REPO, f), "utf8"), kontext, { filename: f });
  }
  return sandkasten.window.DND_DATA;
}

// -------------------------------------------------------------- SRD-Vorrat
function ladeSrd() {
  const verzeichnis = path.join(REPO, ".srd-cache");
  const out = {};
  if (!fs.existsSync(verzeichnis)) return out;
  for (const f of fs.readdirSync(verzeichnis)) {
    if (!/^_spells_/.test(f)) continue;
    const j = JSON.parse(fs.readFileSync(path.join(verzeichnis, f), "utf8"));
    if (j.index) out[j.index] = j;
  }
  return out;
}

// Die Schnittstelle schreibt Wert und Verbrauch in den Materialtext hinein
// ("A diamond worth at least 500gp, which the spell consumes."). Dieses
// Projekt fuehrt beides getrennt (materialWert, materialVerbraucht) und zeigt
// es eigens an - im Text wuerde es also doppelt stehen.
function materialKern(text) {
  let s = String(text);
  s = s.replace(/,?\s*(all of\s+)?which (?:the|this) spell consumes\b/gi, "");
  s = s.replace(/,?\s*(?:together\s+)?worth (?:at least )?[\d.,]+\s*gp(\s+each)?/gi, "");
  s = s.replace(/^[\d.,]+\s*gp worth of\s+/i, "");
  s = s.replace(/\s+/g, " ").replace(/\s+([,.;])/g, "$1").replace(/[,\s]+$/, "").trim();
  s = s.replace(/\.$/, "");
  return s;
}

// ------------------------------------------------------------- Einheiten
const zahlDe = (s) => Number(String(s).replace(/\s/g, "").replace(/\./g, "").replace(",", "."));
const zahlEn = (n) => {
  const r = Math.round(n * 100) / 100;
  return Number.isInteger(r) ? String(r) : String(r).replace(/\.0+$/, "");
};
const fussZahl = (m) => zahlEn(zahlDe(m) / 0.3);
const fuss = (m) => {
  const n = fussZahl(m);
  return `${n} ${n === "1" ? "foot" : "feet"}`;
};
const fussBind = (m) => `${fussZahl(m)}-foot`;
const pfund = (kg) => `${zahlEn(zahlDe(kg) * 2)} lb`;
// Kilometer werden zu Meilen (1 Meile = 1,6 km), Liter zu Gallonen (3,8 l).
const meilen = (km) => {
  const n = zahlEn(zahlDe(km) / 1.6);
  return `${n} mile${n === "1" ? "" : "s"}`;
};
const gallonen = (l) => {
  const n = zahlEn(zahlDe(l) / 3.8);
  return `${n} gallon${n === "1" ? "" : "s"}`;
};

// ------------------------------------------------------- Feste Wertetabellen
// Kurz, abgeschlossen und amtlich - deshalb hier und nicht in der Handarbeit.
// Wo der SRD-Vorrat denselben Wert kennt, prueft der Lauf unten, dass diese
// Tabelle mit ihm uebereinstimmt.
const SCHULE = {
  "Bann": "Abjuration", "Beschwörung": "Conjuration", "Erkenntnis": "Divination",
  "Hervorrufung": "Evocation", "Illusion": "Illusion", "Nekromantie": "Necromancy",
  "Verwandlung": "Transmutation", "Verzauberung": "Enchantment",
};
const WIRKZEIT = {
  "1 Aktion": "1 action", "1 Bonusaktion": "1 bonus action", "1 Reaktion": "1 reaction",
  "1 Minute": "1 minute", "10 Minuten": "10 minutes", "1 Stunde": "1 hour",
  "8 Stunden": "8 hours", "12 Stunden": "12 hours", "24 Stunden": "24 hours",
};
const REICHWEITE = {
  "Berührung": "Touch", "Selbst": "Self", "Sichtweite": "Sight",
  "Special": "Special", "Unbegrenzt": "Unlimited",
  "1,5 m": "5 feet", "2 m": "5 feet", "3 m": "10 feet", "6 m": "20 feet", "9 m": "30 feet",
  "18 m": "60 feet", "27 m": "90 feet", "30 m": "100 feet", "36 m": "120 feet",
  "45 m": "150 feet", "90 m": "300 feet", "150 m": "500 feet", "300 m": "1,000 feet",
  "1,5 km": "1 mile", "800 km": "500 miles",
  "18 m (geworfen)": "60 feet (thrown)",
  "Selbst (1,5 m)": "Self (5 feet)", "Selbst (3 m)": "Self (10 feet)",
  "Selbst (4,5 m)": "Self (15 feet)", "Selbst (9 m)": "Self (30 feet)",
  "Selbst (3-m-Radius)": "Self (10-foot radius)",
  "Selbst (9-m-Radius)": "Self (30-foot radius)",
  "Selbst (18-m-Kegel)": "Self (60-foot cone)",
};
// Die Schnittstelle laesst "Konzentration" im Dauerfeld weg und fuehrt es als
// eigenes Merkmal. Dieses Projekt liest die Konzentration aus der Dauer - der
// Vorsatz muss deshalb stehen bleiben.
const DAUER = {
  "Sofort": "Instantaneous", "Besonders": "Special", "bis aufgehoben": "Until dispelled",
  "1 Runde": "1 round", "1 Minute": "1 minute", "10 Minuten": "10 minutes",
  "1 Stunde": "1 hour", "6 Stunden": "6 hours", "8 Stunden": "8 hours", "24 Stunden": "24 hours",
  "7 Tagen": "7 days", "10 Tagen": "10 days", "30 Tagen": "30 days",
  "bis zu 1 Minute": "Up to 1 minute", "bis zu 10 Minuten": "Up to 10 minutes",
  "Konzentration, bis zu 1 Runde": "Concentration, up to 1 round",
  "Konzentration, bis zu 1 Minute": "Concentration, up to 1 minute",
  "Konzentration, bis zu 10 Minuten": "Concentration, up to 10 minutes",
  "Konzentration, bis zu 1 Stunde": "Concentration, up to 1 hour",
  "Konzentration, bis zu 2 Stunden": "Concentration, up to 2 hours",
  "Konzentration, bis zu 8 Stunden": "Concentration, up to 8 hours",
  "Konzentration, bis zu 24 Stunden": "Concentration, up to 24 hours",
};
// Die Schnittstelle gibt die Dauer ohne den Vorsatz zurueck; beim Abgleich
// wird er deshalb abgezogen.
const ohneKonz = (s) => String(s).replace(/^Concentration,\s*up\s*to\s*/i, "Up to ");

const FEST = { school: SCHULE, castingTime: WIRKZEIT, range: REICHWEITE, duration: DAUER };

// ----------------------------------------------------------- Wortschatz
// Bausteine, aus denen die Mechanikwerte zusammengesetzt sind. Sie werden nur
// innerhalb der Muster eingesetzt, nie als freie Wortersetzung auf ganzen
// Saetzen - eine Wortersetzung trifft irgendwann etwas, das sie nicht treffen
// soll.
const WORT = JSON.parse(fs.readFileSync(path.join(HIER, "i18n-spells-wortschatz.json"), "utf8"));
const HAND = JSON.parse(fs.readFileSync(path.join(HIER, "i18n-spells-handarbeit.json"), "utf8"));

const w = (schluessel, text) => {
  const tab = WORT[schluessel] || {};
  const t = String(text).trim();
  return Object.prototype.hasOwnProperty.call(tab, t) ? tab[t] : null;
};
// Zahlwoerter, wie sie in den Mechanikwerten vorkommen ("bis zu drei
// Kreaturen").
const ZAHLWORT = {
  "ein": "one", "eine": "one", "einen": "one", "zwei": "two", "drei": "three",
  "vier": "four", "fünf": "five", "sechs": "six", "sieben": "seven",
  "acht": "eight", "neun": "nine", "zehn": "ten", "elf": "eleven", "zwölf": "twelve",
};

// Würfel: "4W4 Säure" -> "4d4 acid", "2W6+3" -> "2d6+3".
const wuerfel = (s) => String(s).replace(/(\d*)W(\d+)/g, (_, a, b) => `${a}d${b}`);

// ------------------------------------------------------------- Musterliste
// Reihenfolge zaehlt: das erste passende Muster gewinnt. Ein Muster darf null
// liefern ("passt doch nicht"), dann kommt das naechste zum Zug.
function muster() {
  const P = [];
  const add = (re, fn) => P.push([re, fn]);

  // --- Steigerung auf hoeheren Graden -------------------------------------
  // Ordnungszahl: "per level above 3rd" - so schreibt es das SRD.
  const ENDUNG = { 1: "st", 2: "nd", 3: "rd" };
  const ordnung = (n) => `${Number(n)}${ENDUNG[Number(n)] || "th"}`;
  add(/^\+([\d.,]+) kg und \+(\d*W\d+) je Grad über dem (\d+)\.$/,
    (m) => `+${pfund(m[1])} and +${wuerfel(m[2])} per level above ${ordnung(m[3])}`);
  add(/^\+([\d.,]+) m Radius je Grad über dem (\d+)\.$/,
    (m) => `+${fussBind(m[1])} radius per level above ${ordnung(m[2])}`);
  add(/^\+([\d.,]+) (m|cm) Kantenlänge je Grad über dem (\d+)\.$/,
    (m) => `+${fussBind(m[2] === "cm" ? zahlDe(m[1]) / 100 : m[1])} to each edge per level above ${ordnung(m[3])}`);
  add(/^\+([\d.,]+) km je Grad über dem (\d+)\.$/,
    (m) => `+${meilen(m[1])} per level above ${ordnung(m[2])}`);
  add(/^\+([\d.,]+) Liter je Grad über dem (\d+)\.$/,
    (m) => `+${gallonen(m[1])} per level above ${ordnung(m[2])}`);
  add(/^\+(\d*W\d+) (.+) je Grad über dem (\d+)\.$/, (m) => {
    const art = w("schaden", m[2]) || w("zusatz", m[2]);
    return art == null ? null : `+${wuerfel(m[1])} ${art} per level above ${ordnung(m[3])}`;
  });
  add(/^\+(\d*W\d+|\d+) je Grad über dem (\d+)\.$/,
    (m) => `+${wuerfel(m[1])} per level above ${ordnung(m[2])}`);
  add(/^\+(\d*W\d+|\d+) je zwei Grade über dem (\d+)\.$/,
    (m) => `+${wuerfel(m[1])} per two levels above ${ordnung(m[2])}`);
  add(/^\+(\d*W\d+) je Grad über dem (\d+)\., bis (\d*W\d+)$/,
    (m) => `+${wuerfel(m[1])} per level above ${ordnung(m[2])}, up to ${wuerfel(m[3])}`);
  add(/^\+(\d+) (Ziel|Zielе?) je Grad über dem (\d+)\.$/,
    (m) => `+${m[1]} target per level above ${ordnung(m[3])}`);
  add(/^\+(\d+) (.+) je Grad über dem (\d+)\.$/, (m) => {
    const was = w("zaehlbar", m[2]);
    return was == null ? null : `+${m[1]} ${was} per level above ${ordnung(m[3])}`;
  });
  add(/^(ein|eine|zwei) (.+) mehr je Grad über dem (\d+)\.$/, (m) => {
    const was = w("zaehlbar", m[2]);
    return was == null ? null : `${ZAHLWORT[m[1]]} more ${was} per level above ${ordnung(m[3])}`;
  });
  add(/^(\d+) Kreaturen, \+(\d+) je Grad über dem (\d+)\.$/,
    (m) => `${m[1]} creatures, +${m[2]} per level above ${ordnung(m[3])}`);
  add(/^bis zu (\d+) Gegenstand, \+(\d+) je Grad über dem (\d+)\.$/,
    (m) => `up to ${m[1]} object, +${m[2]} per level above ${ordnung(m[3])}`);

  // --- Wirkungsbereiche ---------------------------------------------------
  const FORM = { "Kugel": "sphere", "Würfel": "cube", "Quader": "cube", "Quadrat": "square",
    "Kreis": "circle", "Zylinder": "cylinder", "Kuppel": "dome", "Kegel": "cone", "Linie": "line" };
  add(/^(Kugel|Kreis) mit ([\d.,]+) m (Radius|Durchmesser)$/,
    (m) => `${FORM[m[1]]} with a ${fussBind(m[2])} ${m[3] === "Radius" ? "radius" : "diameter"}`);
  add(/^(Würfel|Quader|Quadrat|Raum) mit ([\d.,]+) m Kantenlänge$/,
    (m) => `${m[1] === "Raum" ? "room" : FORM[m[1]]} ${fussBind(m[2])} on each side`);
  add(/^(Würfel|Quader|Quadrat|Stein|Feuer) bis ([\d.,]+) m (Kantenlänge|Würfelgröße)$/,
    (m) => `${w("gegenstand", m[1]) || FORM[m[1]]} up to ${fussBind(m[2])} on each side`);
  add(/^Zylinder mit ([\d.,]+) m Radius, ([\d.,]+) m hoch$/,
    (m) => `cylinder with a ${fussBind(m[1])} radius, ${fuss(m[2])} high`);
  add(/^Zylinder, ([\d.,]+) m hoch, ([\d.,]+) m Radius$/,
    (m) => `cylinder, ${fuss(m[1])} high, ${fussBind(m[2])} radius`);
  add(/^Kuppel mit ([\d.,]+) m Radius, bis zu (\w+) Kreaturen$/,
    (m) => `dome with a ${fussBind(m[1])} radius, up to ${ZAHLWORT[m[2]] || m[2]} creatures`);
  add(/^Kegel, ([\d.,]+) m$/, (m) => `cone, ${fuss(m[1])}`);
  add(/^([\d.,]+)-m-Kegel$/, (m) => `${fussBind(m[1])} cone`);
  add(/^Linie, ([\d.,]+) m lang, ([\d.,]+) m breit$/,
    (m) => `line ${fuss(m[1])} long and ${fuss(m[2])} wide`);
  add(/^Linie, ([\d.,]+) m$/, (m) => `line, ${fuss(m[1])}`);
  add(/^Wand,? ([\d.,]+) m lang, ([\d.,]+) m hoch$/,
    (m) => `wall ${fuss(m[1])} long and ${fuss(m[2])} high`);
  add(/^([\d.,]+)-m-(Kreis|Radius)$/,
    (m) => `${fussBind(m[1])} ${m[2] === "Kreis" ? "circle" : "radius"}`);
  add(/^([\d.,]+)-m-Radius um dich$/, (m) => `${fussBind(m[1])} radius around you`);
  add(/^([\d.,]+) m um dich$/, (m) => `${fuss(m[1])} around you`);
  add(/^bis zu (\w+) (.+) in ([\d.,]+) m$/, (m) => {
    const was = w("zaehlbar", m[2]);
    const n = ZAHLWORT[m[1]] || m[1];
    return was == null ? null : `up to ${n} ${was} within ${fuss(m[3])}`;
  });
  add(/^bis zu (\w+) (.+)$/, (m) => {
    const was = w("zaehlbar", m[2]);
    const n = ZAHLWORT[m[1]] || m[1];
    return was == null ? null : `up to ${n} ${was}`;
  });
  add(/^(\w+) (.+) in ([\d.,]+) m$/, (m) => {
    const was = w("zaehlbar", m[2]);
    const n = ZAHLWORT[m[1]] || (/^\d+$/.test(m[1]) ? m[1] : null);
    return was == null || n == null ? null : `${n} ${was} within ${fuss(m[3])}`;
  });
  add(/^alle (.+) in ([\d.,]+) m$/, (m) => {
    const was = w("zaehlbar", m[1]);
    return was == null ? null : `all ${was} within ${fuss(m[2])}`;
  });
  add(/^beliebig viele (.+) in ([\d.,]+) m$/, (m) => {
    const was = w("zaehlbar", m[1]);
    return was == null ? null : `any number of ${was} within ${fuss(m[2])}`;
  });
  add(/^bis ([\d.,]+) m$/, (m) => `up to ${fuss(m[1])}`);
  add(/^bis ([\d.,]+) km$/, (m) => `up to ${meilen(m[1])}`);
  add(/^Dunkelsicht auf ([\d.,]+) m$/, (m) => `darkvision out to ${fuss(m[1])}`);
  add(/^Wahre Sicht auf ([\d.,]+) m$/, (m) => `truesight out to ${fuss(m[1])}`);
  add(/^Flugbewegungsrate ([\d.,]+) m$/, (m) => `flying speed ${fuss(m[1])}`);
  add(/^\+([\d.,]+) m Bewegungsrate$/, (m) => `+${fuss(m[1])} speed`);
  add(/^\+(\d+) Rüstungsklasse$/, (m) => `+${m[1]} to Armor Class`);
  add(/^Resistenz gegen (.+)$/, (m) => {
    const art = w("schaden", m[1]) || w("zusatz", m[1]);
    return art == null ? null : `resistance to ${art}`;
  });
  add(/^Sprung bis ([\d.,]+) m$/, (m) => `jump up to ${fuss(m[1])}`);
  add(/^eine Fläche bis ([\d.,]+) m$/, (m) => `an area up to ${fuss(m[1])}`);
  add(/^Fläche bis ([\d.,]+) m Kantenlänge$/, (m) => `area up to ${fussBind(m[1])} on each side`);
  add(/^Fläche bis ([\d.,]+) km Kantenlänge$/, (m) => `area up to ${meilen(m[1])} on each side`);
  add(/^bis zu ([\d.,]+) Liter Wasser$/, (m) => `up to ${gallonen(m[1])} of water`);
  add(/^Gegenstand bis ([\d.,]+) kg$/, (m) => `an object up to ${pfund(m[1])}`);
  add(/^trägt bis zu ([\d.,]+) kg$/, (m) => `carries up to ${pfund(m[1])}`);

  // --- Schaden und Heilung ------------------------------------------------
  add(/^(\d*W\d+(?:\s*[+-]\s*\d+)?) (.+)$/, (m) => {
    const art = w("schaden", m[2]) || w("zusatz", m[2]);
    return art == null ? null : `${wuerfel(m[1])} ${art}`;
  });
  add(/^(\d*W\d+) \+ Zauberattribut$/, (m) => `${wuerfel(m[1])} + spellcasting ability modifier`);
  add(/^(\d+) (.+)$/, (m) => {
    const art = w("zaehlbar", m[2]) || w("zusatz", m[2]);
    return art == null ? null : `${m[1]} ${art}`;
  });

  return P;
}
const MUSTER = muster();
function austauschen(kern) {
  for (const [re, fn] of MUSTER) {
    const m = re.exec(kern);
    if (!m) continue;
    let wert = null;
    try { wert = fn(m); } catch { wert = null; }
    if (wert != null && wert !== kern) return wert;
  }
  return null;
}

// Ein Mechanikwert: Handarbeit zuerst (sie darf ein Muster ueberstimmen),
// dann die Muster.
function mechWert(roh) {
  const t = String(roh).trim();
  if (Object.prototype.hasOwnProperty.call(HAND.mechanik, t)) return HAND.mechanik[t];
  return austauschen(t);
}

// ---------------------------------------------------------------- Aufbau
const D = ladeDaten();
const SRD = ladeSrd();
const offen = [];
const felder = {};
let abgleich = 0;
const abweichung = [];

const MECH = ["ok", "sch", "hl", "ber", "hg"];
for (const sp of D.spells) {
  const slug = sp.slug || sp.id;
  const srd = /^srd-/.test(slug) ? SRD[slug.replace(/^srd-/, "")] : null;
  const ziel = {};

  // Feste Tabellen - und wo der SRD-Vorrat denselben Wert kennt, wird die
  // Tabelle an ihm geprueft. Nicht die Schnittstelle gewinnt also still,
  // sondern eine Abweichung fliegt auf.
  for (const [feld, tab] of Object.entries(FEST)) {
    const de = sp[feld];
    if (!de) continue;
    const en = tab[de];
    if (en == null) { offen.push({ slug, feld, wert: de }); continue; }
    ziel[feld] = en;
    const amtlich = srd && (feld === "school" ? srd.school?.name
      : feld === "castingTime" ? srd.casting_time
      : feld === "range" ? srd.range : srd.duration);
    if (amtlich) {
      abgleich++;
      const vergleich = feld === "duration" ? ohneKonz(en) : en;
      if (String(amtlich).trim() !== vergleich) abweichung.push({ slug, feld, de, tabelle: vergleich, srd: amtlich });
    }
  }
  // Komponenten sind in beiden Sprachen "V, S, M" - nichts zu tun.
  // Materialkomponente: SRD-Wortlaut, sonst Handarbeit.
  if (sp.material) {
    const hand = HAND.material[slug];
    if (hand != null) ziel.material = hand;
    else if (srd?.material) ziel.material = materialKern(srd.material);
    else offen.push({ slug, feld: "material", wert: sp.material });
  }
  // Mechanikwerte
  const m = sp.mechanics;
  if (m) {
    const neu = {};
    for (const k of MECH) {
      const de = m[k];
      if (!de || typeof de !== "string") continue;
      const en = mechWert(de);
      if (en == null) { offen.push({ slug, feld: "mechanics." + k, wert: de }); continue; }
      if (en !== de) neu[k] = en;
    }
    if (Object.keys(neu).length) ziel.mechanics = neu;
  }
  if (Object.keys(ziel).length) felder[slug] = ziel;
}

// ---------------------------------------------------------------- Ausgabe
const zahl = (o) => Object.keys(o).length;
console.error(`Zauber: ${D.spells.length}, mit englischen Feldern: ${zahl(felder)}`);
console.error(`Gegen den SRD-Vorrat geprueft: ${abgleich} Werte, Abweichungen: ${abweichung.length}`);
for (const a of abweichung.slice(0, 20)) {
  console.error(`  ${a.slug} ${a.feld}: "${a.de}" -> Tabelle "${a.tabelle}", SRD "${a.srd}"`);
}

if (offen.length) {
  const einmalig = [...new Map(offen.map((o) => [o.feld.replace(/\..*/, "") + "|" + o.wert, o])).values()];
  fs.writeFileSync(path.join(HIER, "i18n-spells-offen.json"), JSON.stringify(einmalig, null, 1));
  console.error(`\nOhne Uebersetzung: ${offen.length} Werte (${einmalig.length} verschieden)`);
  const nachFeld = {};
  for (const o of einmalig) nachFeld[o.feld] = (nachFeld[o.feld] || 0) + 1;
  for (const [f, n] of Object.entries(nachFeld).sort((a, b) => b[1] - a[1])) console.error(`  ${f}: ${n}`);
  console.error("Liste: tools/i18n-spells-offen.json");
  process.exit(1);
}
fs.rmSync(path.join(HIER, "i18n-spells-offen.json"), { force: true });

const kopf = `// Englische Zauberwerte. AUTOMATISCH ERZEUGT - nicht von Hand aendern.
// Quelle: tools/i18n-spells-en.mjs (SRD 5.1 unter CC-BY-4.0 fuer die amtlichen
// Angaben, eigene Arbeit fuer Mechanikwerte und Nicht-SRD-Zauber).
// Neu bauen:  node tools/i18n-spells-en.mjs
`;
const zeilen = Object.keys(felder).sort().map((s) => `${JSON.stringify(s)}:${JSON.stringify(felder[s])}`);
fs.writeFileSync(path.join(REPO, "js/i18n-spells-en.js"),
  `${kopf}window.DND_SPELLS_EN = { felder: {\n${zeilen.join(",\n")}\n} };\n`);
console.error(`js/i18n-spells-en.js geschrieben (${zeilen.length} Zauber).`);
