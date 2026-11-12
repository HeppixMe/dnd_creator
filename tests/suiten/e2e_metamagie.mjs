// Metamagie im Nachschlagen - und die drei Fehler, die dabei herauskamen.
//
// Metamagie stand nur als Auswahlliste in js/data-choices.js: beim
// Nachschlagen war sie nicht zu finden, obwohl sie am Spieltisch so oft
// gebraucht wird wie ein Zustand. Jetzt liegt sie in js/data-rules-text.js,
// zusammen mit Zuständen, Waffeneigenschaften und Kurzregeln - und die
// Auswahlliste liest von dort, damit es nur eine Wahrheit gibt.
//
// Beim Zusammenlegen fielen drei falsche Einträge auf. Gegen
// /api/2014/features/metamagic-* geprüft:
//
//   * "Machtvoller Zauber" trug den Text des Kampfstils "Kampf mit großen
//     Waffen" ("1en und 2en neu würfeln"). Empowered Spell würfelt bis zu
//     Charismamodifikator viele Schadenswürfel neu, egal was sie zeigen.
//   * "Sorgfältiger Zauber" gab dem Ziel für 3 Punkte VORTEIL auf seinen
//     Rettungswurf - man hätte Zauberpunkte ausgegeben, um dem Gegner zu
//     helfen. Gemeint war Heightened Spell, und dort gibt es Nachteil.
//   * "Verstärkter Zauber" war dieselbe Metamagie noch einmal, mit dem
//     richtigen Effekt aber dem falschen Preis.
//
// Das SRD kennt ACHT Optionen. Im Bestand standen neun.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
const B = BASE + "/index.html";

const b = await chromium.launch(BROWSER);
const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
const errs = [];
p.on("pageerror", (e) => errs.push("PAGEERROR: " + e.message));
p.on("console", (m) => { if (m.type() === "error") errs.push("CONSOLE: " + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log("  ok   " + l); }
  catch (e) { console.log("  FAIL " + l + " :: " + String(e.message).split(String.fromCharCode(10)).slice(0, 3).join(" | ")); errs.push(l); } };

const sprache = async (code) => {
  await p.goto(B);
  await p.evaluate((c) => localStorage.setItem("dnd:sprache", c), code);
  await p.goto(B);
  await p.waitForFunction(() => !!window.DND_RULES_TEXT && !!window.DND_CHOICES);
  await p.waitForTimeout(500);
};

// Acht aus dem SRD, dazu Verwandelter Zauber aus Tashas Kessel voller Alles.
const OPTIONEN = [
  ["Achtsamer Zauber", 1], ["Beschleunigter Zauber", 2], ["Ferner Zauber", 1],
  ["Gestreckter Zauber", 1], ["Machtvoller Zauber", 1], ["Gesteigerter Zauber", 3],
  ["Subtiler Zauber", 1], ["Verdoppelter Zauber", null], ["Verwandelter Zauber", 1],
];

await p.goto(B);
await p.evaluate(() => localStorage.clear());
await sprache("de");

// --- Im Nachschlagen ------------------------------------------------------
await step("Metamagie steht als eigene Gruppe in den Regeltexten", async () => {
  const r = await p.evaluate(() => {
    const RT = window.DND_RULES_TEXT;
    return {
      hat: !!RT.metamagie,
      anzahl: (RT.metamagie || []).length,
      gruppen: [...new Set((RT.metamagie || []).map((x) => x.group))],
      labels: [...new Set((RT.metamagie || []).map((x) => x.groupLabel))],
      inAll: (RT.all || []).filter((x) => x.group === "metamagie").length,
      kategorie: [...new Set((RT.metamagie || []).map((x) => x.category))],
    };
  });
  if (!r.hat) throw new Error("keine Gruppe metamagie");
  // Neun Optionen plus ein Übersichtseintrag.
  if (r.anzahl !== 10) throw new Error("Einträge: " + r.anzahl);
  if (r.inAll !== 10) throw new Error("in all: " + r.inAll);
  if (r.gruppen.join() !== "metamagie") throw new Error(r.gruppen.join());
  if (r.labels.join() !== "Metamagie") throw new Error(r.labels.join());
  if (r.kategorie.join() !== "rules") throw new Error(r.kategorie.join());
});

await step("jede Option hat einen Regeltext und eine Kurzzeile", async () => {
  const schlecht = await p.evaluate(() => window.DND_RULES_TEXT.metamagie
    .filter((x) => !x.description || x.description.length < 60 || !x.kurz || x.kurz.length < 20)
    .map((x) => x.slug));
  if (schlecht.length) throw new Error("dünn: " + schlecht.join(", "));
});

await step("die Suche findet Metamagie und die einzelnen Optionen", async () => {
  const treffer = await p.evaluate((namen) => {
    const suche = (q) => window.DND_LIB.searchEntries(q, {
      categories: ["races", "classes", "backgrounds", "spells", "items", "monsters", "feats"],
      extra: { rules: window.DND_RULES_TEXT.all }, limit: 20,
    }).map((h) => h.entry.name);
    const out = {};
    for (const q of ["Metamagie", ...namen]) out[q] = suche(q).includes(q);
    return out;
  }, ["Gesteigerter Zauber", "Subtiler Zauber", "Verdoppelter Zauber"]);
  const fehlt = Object.entries(treffer).filter(([, v]) => !v).map(([k]) => k);
  if (fehlt.length) throw new Error("nicht gefunden: " + fehlt.join(", "));
});

// --- Die Zahlen stimmen --------------------------------------------------
await step("es sind acht Optionen aus dem SRD, keine neunte erfundene", async () => {
  const namen = await p.evaluate(() =>
    (window.DND_RULES_TEXT.metamagie || [])
      .filter((x) => x.slug !== "metamagie" && /^SRD/.test(x.source || ""))
      .map((x) => (x._de && x._de.name) || x.name));
  if (namen.length !== 8) throw new Error(namen.length + ": " + namen.join(", "));
  const soll = ["Achtsamer Zauber", "Beschleunigter Zauber", "Ferner Zauber",
    "Gestreckter Zauber", "Machtvoller Zauber", "Gesteigerter Zauber",
    "Subtiler Zauber", "Verdoppelter Zauber"];
  if (namen.slice().sort().join("|") !== soll.slice().sort().join("|")) {
    throw new Error(namen.join(", "));
  }
});

await step("Verwandelter Zauber kommt aus Tasha und tauscht die Schadensart", async () => {
  const r = await p.evaluate(() => {
    const e = window.DND_RULES_TEXT.bySlug["metamagie-verwandelter-zauber"];
    return e ? { name: e.name, quelle: e.source, text: e.description, kosten: e.kosten } : null;
  });
  if (!r) throw new Error("fehlt");
  if (!/Tasha/.test(r.quelle)) throw new Error("Quelle: " + r.quelle);
  if (r.kosten !== 1) throw new Error("Kosten: " + r.kosten);
  // Genau die sechs Arten der Liste, keine mehr und keine weniger.
  for (const art of ["Säure", "Kälte", "Feuer", "Blitz", "Gift", "Donner"]) {
    if (!r.text.includes(art)) throw new Error("fehlt: " + art);
  }
  for (const art of ["Wucht", "Stich", "Hieb", "Psychisch", "Strahlend", "Nekrotisch"]) {
    if (r.text.includes(art)) throw new Error("zu viel: " + art);
  }
});

await step("die Auswahl bietet jetzt neun Optionen", async () => {
  const namen = await p.evaluate(() =>
    window.DND_CHOICES.forFeature("Metamagie").punkte.map(([n]) => n));
  if (namen.length !== 9) throw new Error(namen.length + ": " + namen.join(", "));
  if (!namen.includes("Verwandelter Zauber")) throw new Error(namen.join(", "));
});

await step("jede Option trägt ihre Kosten als Zahl", async () => {
  const r = await p.evaluate(() => (window.DND_RULES_TEXT.metamagie || [])
    .filter((x) => x.slug !== "metamagie")
    .map((x) => [(x._de && x._de.name) || x.name, x.kosten]));
  for (const [name, kosten] of r) {
    const istZahl = typeof kosten === "number" && kosten >= 1 && kosten <= 3;
    if (!istZahl && kosten !== "grad") throw new Error(`${name}: ${JSON.stringify(kosten)}`);
  }
  const map = Object.fromEntries(r);
  if (map["Gesteigerter Zauber"] !== 3) throw new Error("Gesteigerter: " + map["Gesteigerter Zauber"]);
  if (map["Beschleunigter Zauber"] !== 2) throw new Error("Beschleunigter: " + map["Beschleunigter Zauber"]);
  if (map["Verdoppelter Zauber"] !== "grad") throw new Error("Verdoppelter: " + map["Verdoppelter Zauber"]);
});

await step("die zwei erfundenen Optionen sind weg", async () => {
  const r = await p.evaluate(() => {
    const namen = window.DND_CHOICES.forFeature("Metamagie").punkte.map(([n]) => n);
    const slugs = window.DND_RULES_TEXT.all.map((x) => x.slug);
    return { namen, slugs };
  });
  for (const weg of ["Sorgfältiger Zauber", "Verstärkter Zauber"]) {
    if (r.namen.includes(weg)) throw new Error("noch da: " + weg);
  }
  if (r.slugs.includes("metamagie-sorgfaeltiger-zauber")) throw new Error("Slug noch da");
});

await step("die Kosten stehen an jeder Option", async () => {
  const r = await p.evaluate((paare) => {
    const RT = window.DND_RULES_TEXT;
    const out = [];
    for (const [name, punkte] of paare) {
      const e = RT.metamagie.find((x) => x.name === name);
      if (!e) { out.push(name + ": fehlt"); continue; }
      const text = e.description + " " + e.kurz;
      if (punkte === null) {
        // Verdoppelter Zauber kostet so viel wie der Grad des Zaubers.
        if (!/gleich dem Grad/.test(text)) out.push(name + ": kein Grad-Preis");
        continue;
      }
      const wort = punkte === 1 ? "1 Zauberpunkt" : `${punkte} Zauberpunkte`;
      if (!text.includes(wort)) out.push(`${name}: ${wort} fehlt`);
    }
    return out;
  }, OPTIONEN);
  if (r.length) throw new Error(r.join(" · "));
});

await step("Gesteigerter Zauber gibt Nachteil, nicht Vorteil", async () => {
  const t = await p.evaluate(() =>
    window.DND_RULES_TEXT.bySlug["metamagie-gesteigerter-zauber"].description);
  if (!/Nachteil/.test(t)) throw new Error("kein Nachteil: " + t);
  if (/Vorteil/.test(t)) throw new Error("Vorteil steht noch da: " + t);
  if (!/3 Zauberpunkte/.test(t)) throw new Error("falscher Preis: " + t);
  if (!/ersten/.test(t)) throw new Error("der erste Rettungswurf fehlt: " + t);
});

await step("Machtvoller Zauber würfelt Schadenswürfel neu, nicht 1en und 2en", async () => {
  const t = await p.evaluate(() =>
    window.DND_RULES_TEXT.bySlug["metamagie-machtvoller-zauber"].description);
  if (!/Charismamodifikator/.test(t)) throw new Error("ohne Charisma: " + t);
  // Genau der Text des Kampfstils, der hier stand.
  if (/eine 1 oder 2/.test(t)) throw new Error("der Kampfstil-Text steht noch da");
  if (!/auch wenn du bei demselben Zauber bereits eine andere Metamagie/.test(t)) {
    throw new Error("die Ausnahme fehlt: " + t);
  }
});

await step("Achtsamer Zauber lässt automatisch bestehen", async () => {
  const t = await p.evaluate(() =>
    window.DND_RULES_TEXT.bySlug["metamagie-achtsamer-zauber"].description);
  if (!/automatisch/.test(t)) throw new Error(t);
});

await step("Gestreckter Zauber greift erst ab einer Minute", async () => {
  const t = await p.evaluate(() =>
    window.DND_RULES_TEXT.bySlug["metamagie-gestreckter-zauber"].description);
  if (!/1 Minute/.test(t)) throw new Error(t);
});

await step("Verdoppelter Zauber nennt seine Einschränkung", async () => {
  const t = await p.evaluate(() =>
    window.DND_RULES_TEXT.bySlug["metamagie-verdoppelter-zauber"].description);
  if (!/nur ein Ziel/.test(t)) throw new Error("Einschränkung fehlt: " + t);
  if (!/Magisches Geschoss/.test(t)) throw new Error("Beispiel fehlt: " + t);
});

// --- Eine Wahrheit --------------------------------------------------------
await step("die Auswahlliste liest aus den Regeltexten", async () => {
  const r = await p.evaluate(() => {
    const aus = window.DND_RULES_TEXT.metamagie.filter((x) => x.slug !== "metamagie");
    const punkte = window.DND_CHOICES.forFeature("Metamagie").punkte;
    return {
      namenGleich: aus.map((x) => x.name).join("|") === punkte.map(([n]) => n).join("|"),
      texteGleich: aus.map((x) => x.kurz).join("|") === punkte.map(([, t]) => t).join("|"),
    };
  });
  if (!r.namenGleich) throw new Error("Namen weichen ab");
  if (!r.texteGleich) throw new Error("Kurztexte weichen ab");
});

// --- Der Zauberer wählt --------------------------------------------------
await step("ein Zauberer auf Stufe 3 hat zwei Metamagie-Wahlen", async () => {
  const r = await p.evaluate(() => {
    const held = { id: "mm", name: "Probe", className: "sorcerer", subclass: "draconic-bloodline",
      classes: [{ classSlug: "sorcerer", level: 3, subclass: "draconic-bloodline" }],
      race: "human", abilities: { strength: 10, dexterity: 12, constitution: 14,
        intelligence: 10, wisdom: 10, charisma: 16 },
      featureChoices: {}, featChoices: {}, asiChoices: {} };
    const slots = window.DND_CHOICEPICK.slotsFor(held).filter((s) => s.merkmal === "Metamagie");
    return { anzahl: slots.length, zuWaehlen: slots[0]?.anzahl, optionen: slots[0]?.optionen.length,
             key: slots[0]?.key };
  });
  if (r.anzahl !== 1) throw new Error("Slots: " + r.anzahl);
  if (r.zuWaehlen !== 2) throw new Error("zu wählen: " + r.zuWaehlen);
  if (r.optionen !== 9) throw new Error("Optionen: " + r.optionen);
});

await step("eine getroffene Wahl bleibt erhalten, eine erfundene fällt heraus", async () => {
  const r = await p.evaluate(() => {
    const bau = (wahlen) => ({ id: "mm", name: "Probe", className: "sorcerer",
      subclass: "draconic-bloodline",
      classes: [{ classSlug: "sorcerer", level: 3, subclass: "draconic-bloodline" }],
      race: "human", abilities: { strength: 10, dexterity: 12, constitution: 14,
        intelligence: 10, wisdom: 10, charisma: 16 },
      featureChoices: wahlen, featChoices: {}, asiChoices: {} });
    const key = window.DND_CHOICEPICK.slotsFor(bau({}))
      .find((s) => s.merkmal === "Metamagie").key;
    const lies = (namen) => window.DND_CHOICEPICK.slotsFor(bau({ [key]: namen }))
      .find((s) => s.merkmal === "Metamagie").gewaehlt;
    return {
      gut: lies(["Subtiler Zauber", "Gesteigerter Zauber"]),
      // "Verstärkter Zauber" gibt es nicht mehr - er faellt beim Lesen heraus.
      gemischt: lies(["Subtiler Zauber", "Verstärkter Zauber"]),
    };
  });
  if (r.gut.length !== 2) throw new Error("gute Wahl verloren: " + JSON.stringify(r.gut));
  if (r.gemischt.length !== 1 || r.gemischt[0] !== "Subtiler Zauber") {
    throw new Error("erfundene Wahl: " + JSON.stringify(r.gemischt));
  }
});

// --- Im Spielbereich sichtbar -------------------------------------------
// Bisher stand in der Werte-Spalte nur "5 Zauberpunkte" als Text. Was man
// sich davon leisten kann, musste man im Kopf behalten; abzählen liess sich
// nichts.
const CID = "mm-held";
const ZAUBERER = (level, wahlen) => ({
  id: CID, name: "Punktezähler", className: "sorcerer", subclass: "draconic-bloodline",
  classes: [{ classSlug: "sorcerer", level, subclass: "draconic-bloodline" }],
  targetLevel: level, race: "human", background: "sage",
  abilities: { strength: 10, dexterity: 12, constitution: 14, intelligence: 10, wisdom: 10, charisma: 16 },
  featureChoices: wahlen || {}, featChoices: {}, asiChoices: {},
  skillProficiencies: [], languages: ["Gemeinsprache"], inventory: [],
  knownSpellIds: [], preparedSpellIds: [], notes: [], conditions: [],
  hp: { current: 30, max: 30, temp: 0 }, spellSlots: {}, currency: {},
});

// Charakter setzen und den Spielbereich frisch aufbauen. `reload`, weil ein
// Hashwechsel allein die Seite nicht neu lädt.
const spielen = async (held) => {
  await p.goto(B + "#/");
  await p.evaluate((h) => {
    const spr = localStorage.getItem("dnd:sprache");
    localStorage.clear();
    if (spr) localStorage.setItem("dnd:sprache", spr);
    localStorage.setItem("dnd:characters", JSON.stringify([h]));
  }, held);
  await p.goto(B + "#/characters/" + CID + "/play");
  await p.reload();
  await p.waitForSelector('[data-col="resources"]', { timeout: 30000 });
  await p.waitForTimeout(500);
};
// Den Slot-Schlüssel der Metamagie-Wahl ausrechnen und zwei Optionen setzen.
const mitWahl = async (level, namen) => {
  const held = ZAUBERER(level);
  const key = await p.evaluate((h) => window.DND_CHOICEPICK.slotsFor(h)
    .find((s) => s.merkmal === "Metamagie").key, held);
  return ZAUBERER(level, { [key]: namen });
};
const block = () => p.evaluate(() => {
  const sp = [...document.querySelectorAll('[data-col="resources"] .res-block')]
    .find((b) => /Zauberpunkte/.test(b.querySelector("h3")?.textContent || ""));
  if (!sp) return null;
  return {
    pips: sp.querySelectorAll('[data-slot-key="sp"]').length,
    verbraucht: sp.querySelectorAll('[data-slot-key="sp"].used').length,
    zeilen: [...sp.querySelectorAll(".mm-row")].map((r) => ({
      name: r.querySelector(".mm-name").textContent.trim(),
      preis: r.querySelector(".mm-preis").textContent.trim(),
      knopf: !!r.querySelector(".mm-spend"),
      gesperrt: !!r.querySelector(".mm-spend[disabled]"),
      zuTeuer: r.classList.contains("zu-teuer"),
    })),
    frei: sp.querySelector("strong")?.textContent.trim() || "",
    text: sp.textContent.replace(/\s+/g, " ").trim(),
  };
});

await step("der Zauberer sieht seine Zauberpunkte als Zähler", async () => {
  await spielen(await mitWahl(5, ["Subtiler Zauber", "Gesteigerter Zauber"]));
  const r = await block();
  if (!r) throw new Error("kein Zauberpunkte-Block");
  // Stufe 5 heisst fünf Punkte.
  if (r.pips !== 5) throw new Error("Pips: " + r.pips);
  if (r.verbraucht !== 0) throw new Error("schon verbraucht: " + r.verbraucht);
  if (r.frei !== "5 Punkte frei") throw new Error("frei: " + r.frei);
});

await step("die gewählten Metamagien stehen mit ihrem Preis da", async () => {
  const r = await block();
  if (r.zeilen.length !== 2) throw new Error(JSON.stringify(r.zeilen));
  const map = Object.fromEntries(r.zeilen.map((z) => [z.name, z.preis]));
  if (map["Subtiler Zauber"] !== "1 P") throw new Error(JSON.stringify(map));
  if (map["Gesteigerter Zauber"] !== "3 P") throw new Error(JSON.stringify(map));
});

await step("einsetzen bucht die Kosten ab", async () => {
  await p.evaluate(() => [...document.querySelectorAll(".mm-row")]
    .find((r) => /Gesteigerter/.test(r.textContent)).querySelector(".mm-spend").click());
  await p.waitForTimeout(500);
  const r = await block();
  if (r.verbraucht !== 3) throw new Error("verbraucht: " + r.verbraucht);
  if (r.frei !== "2 Punkte frei") throw new Error("frei: " + r.frei);
  const gespeichert = await p.evaluate((id) =>
    JSON.parse(localStorage.getItem("dnd:characters")).find((c) => c.id === id).sorceryPointsUsed, CID);
  if (gespeichert !== 3) throw new Error("gespeichert: " + gespeichert);
});

await step("was nicht mehr bezahlbar ist, wird gesperrt und abgeblendet", async () => {
  const r = await block();
  const teuer = r.zeilen.find((z) => z.name === "Gesteigerter Zauber");
  // Noch zwei Punkte frei, die Option kostet drei.
  if (!teuer.gesperrt) throw new Error("Knopf nicht gesperrt");
  if (!teuer.zuTeuer) throw new Error("Zeile nicht abgeblendet");
  const billig = r.zeilen.find((z) => z.name === "Subtiler Zauber");
  if (billig.gesperrt || billig.zuTeuer) throw new Error("der billige ist gesperrt");
});

await step("ein Klick auf einen Punkt setzt ihn von Hand", async () => {
  await p.evaluate(() => document.querySelectorAll('[data-slot-key="sp"]')[4].click());
  await p.waitForTimeout(400);
  const r = await block();
  if (r.verbraucht !== 5) throw new Error("verbraucht: " + r.verbraucht);
  if (r.frei !== "0 Punkte frei") throw new Error("frei: " + r.frei);
  // Jetzt ist nichts mehr bezahlbar.
  if (!r.zeilen.every((z) => z.zuTeuer)) throw new Error(JSON.stringify(r.zeilen));
});

await step("die lange Rast gibt die Punkte zurück", async () => {
  await p.click("#rest-long");
  await p.waitForTimeout(600);
  const r = await block();
  if (r.verbraucht !== 0) throw new Error("verbraucht: " + r.verbraucht);
  const gespeichert = await p.evaluate((id) =>
    JSON.parse(localStorage.getItem("dnd:characters")).find((c) => c.id === id).sorceryPointsUsed, CID);
  if (gespeichert !== 0) throw new Error("gespeichert: " + gespeichert);
});

await step("Verdoppelter Zauber bekommt keinen Knopf, sondern den Hinweis Grad", async () => {
  await spielen(await mitWahl(5, ["Verdoppelter Zauber", "Subtiler Zauber"]));
  const r = await block();
  const v = r.zeilen.find((z) => z.name === "Verdoppelter Zauber");
  if (!v) throw new Error(JSON.stringify(r.zeilen));
  if (v.preis !== "Grad") throw new Error("Preis: " + v.preis);
  // Wie viel er kostet, weiss nur, wer gerade zaubert - dafuer gibt es keinen
  // Knopf.
  if (v.knopf) throw new Error("hat einen Knopf");
  if (v.zuTeuer) throw new Error("als zu teuer abgeblendet");
});

await step("ohne gewählte Metamagie sagt der Block, wo man sie wählt", async () => {
  await spielen(ZAUBERER(5));
  const r = await block();
  if (r.zeilen.length) throw new Error(JSON.stringify(r.zeilen));
  if (!/Noch keine Metamagie gewählt/.test(r.text)) throw new Error(r.text.slice(0, 160));
});

await step("auf Stufe 1 gibt es noch keine Zauberpunkte", async () => {
  // Quelle der Magie kommt erst auf Stufe 2.
  await spielen(ZAUBERER(1));
  if (await block()) throw new Error("Block steht schon auf Stufe 1");
});

await step("eine andere Klasse bekommt den Block gar nicht", async () => {
  await spielen({ ...ZAUBERER(5), className: "fighter", subclass: "champion",
    classes: [{ classSlug: "fighter", level: 5, subclass: "champion" }] });
  if (await block()) throw new Error("der Kämpfer hat Zauberpunkte");
});

// --- Englisch ------------------------------------------------------------
await step("Namen und Texte kommen auf Englisch aus dem SRD", async () => {
  await sprache("en");
  const r = await p.evaluate(() => {
    const RT = window.DND_RULES_TEXT;
    const e = RT.bySlug["metamagie-gesteigerter-zauber"];
    const m = RT.bySlug["metamagie-machtvoller-zauber"];
    const u = RT.bySlug["metamagie"];
    return { name: e.name, text: e.description, machtvoll: m.name,
             mText: m.description, uebersicht: u.name, uText: u.description };
  });
  if (r.name !== "Heightened Spell") throw new Error("Name: " + r.name);
  if (!/disadvantage on its first saving throw/.test(r.text)) throw new Error("Text: " + r.text.slice(0, 120));
  if (r.machtvoll !== "Empowered Spell") throw new Error("Name: " + r.machtvoll);
  if (!/reroll a number of the damage dice up to your Charisma modifier/.test(r.mText)) {
    throw new Error("Text: " + r.mText.slice(0, 140));
  }
  if (r.uebersicht !== "Metamagic") throw new Error("Übersicht: " + r.uebersicht);
  if (!/twist your spells/.test(r.uText)) throw new Error("Übersicht: " + r.uText.slice(0, 120));
  for (const rest of ["Zauberpunkt", "Nachteil", "Rettungswurf"]) {
    if (r.text.includes(rest) || r.mText.includes(rest)) throw new Error("deutsch geblieben: " + rest);
  }
});

await step("der gespeicherte Wert bleibt auch auf Englisch deutsch", async () => {
  // Sonst passte die getroffene Wahl nach einem Sprachwechsel nicht mehr zur
  // Liste und wäre aus der Anzeige gefallen.
  const r = await p.evaluate(() => window.DND_CHOICES.forFeature("Metamagie").punkte.map(([n]) => n));
  if (!r.includes("Gesteigerter Zauber")) throw new Error("Werte englisch geworden: " + r.join(", "));
  if (r.length !== 9) throw new Error("Optionen: " + r.length);
});

await step("der Zauberpunkte-Block steht auf Englisch da", async () => {
  await spielen(await mitWahl(5, ["Subtiler Zauber", "Beschleunigter Zauber"]));
  const r = await p.evaluate(() => {
    const sp = [...document.querySelectorAll('[data-col="resources"] .res-block')]
      .find((b) => /Sorcery points/.test(b.querySelector("h3")?.textContent || ""));
    if (!sp) return null;
    return { text: sp.textContent.replace(/\s+/g, " ").trim(),
             namen: [...sp.querySelectorAll(".mm-name")].map((e) => e.textContent.trim()),
             preise: [...sp.querySelectorAll(".mm-preis")].map((e) => e.textContent.trim()) };
  });
  if (!r) throw new Error("kein Block auf Englisch");
  if (!/Font of Magic/.test(r.text)) throw new Error(r.text.slice(0, 200));
  if (!/points free/.test(r.text)) throw new Error("frei: " + r.text.slice(0, 200));
  if (!r.text.includes("use")) throw new Error("einsetzen: " + r.text.slice(0, 200));
  // Die Beschriftung ist englisch, der gespeicherte Wert bleibt deutsch.
  if (!r.namen.includes("Subtle Spell")) throw new Error("Namen: " + r.namen.join(", "));
  if (r.namen.some((n) => /Zauber$/.test(n))) throw new Error("deutsch geblieben: " + r.namen.join(", "));
  for (const rest of ["Zauberpunkte", "Punkte frei", "einsetzen", "Metamagie gewählt"]) {
    if (r.text.includes(rest)) throw new Error("deutsch geblieben: " + rest);
  }
  if (!r.preise.every((x) => /^\d+ p$/.test(x) || x === "Level")) {
    throw new Error("Preise: " + r.preise.join(", "));
  }
});

await step("der Lückenmelder zählt keine neue Lücke", async () => {
  const luecken = await p.evaluate(() => (window.DND_I18N.fehlende() || [])
    .filter((t) => /Metamagi|Zauberpunkt|Zauber verbiegen/.test(t)));
  if (luecken.length) throw new Error(JSON.stringify(luecken.slice(0, 5)));
});

await sprache("de");
await b.close();
console.log(errs.length ? "FAILS: " + errs.length : "alle ok");
process.exit(errs.length ? 1 : 0);
