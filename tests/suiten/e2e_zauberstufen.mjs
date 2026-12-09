// Zauberwahl Stufe für Stufe.
//
// Vorher gab es EINEN Zauberschirm, der den ganzen Vorrat bis Stufe 20
// zeigte - mit "ab Stufe"-Vermerken an Zaubern, die noch gar nicht wirkbar
// waren. Jetzt gilt:
//
//   * ein Schirm je Klassenstufe, und nur mit dem, was dort wählbar ist
//   * ein Kasten je Grad, die Zahl der auf DIESER Stufe gewählten oben
//   * was auf einer früheren Stufe gewählt wurde, steht ausgegraut mit
//     Hinweis da - sichtbar, aber nicht noch einmal wählbar
//   * weiter geht es erst, wenn die Zahl der Stufe erfüllt ist
//   * die Stufen über der Zielstufe wählt man erst beim Aufstieg
//
// Die Buchführung liegt unter `spellPicks["wizard:3"]`; `knownSpellIds`
// bleibt die Vereinigung, damit Bogen und Vorbereiten-Dialog unverändert
// weiterlesen.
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

await p.goto(B);
await p.evaluate(() => localStorage.clear());
await p.waitForFunction(() => !!window.DND_RULES && !!window.DND_DATA);

// --- Die Rechnung je Stufe ----------------------------------------------
await step("spellGainFor nennt für jede Magierstufe nur den Zuwachs", async () => {
  const r = await p.evaluate(() => [1, 2, 3, 4, 5].map((l) => {
    const g = window.DND_RULES.spellGainFor("wizard", l, "");
    return `${g.tricks}/${g.zauber}/${g.maxGrad}/${g.neueGrade.join("+")}`;
  }));
  // Stufe 1: drei Zaubertricks, sechs Zauber ins Buch, Grad 1 neu.
  // Stufe 2: nur zwei Zauber. Stufe 3: zwei Zauber und Grad 2 neu.
  // Stufe 4: ein Zaubertrick kommt dazu. Stufe 5: Grad 3 neu.
  const soll = ["3/6/1/1", "0/2/1/", "0/2/2/2", "1/2/2/", "0/2/3/3"];
  if (r.join(" ") !== soll.join(" ")) throw new Error(r.join(" "));
});

await step("die Summe aller Stufen ist genau das Zauberbuch", async () => {
  const r = await p.evaluate(() => {
    const plan = window.DND_RULES.spellPlanFor([{ classSlug: "wizard", level: 20, subclass: "" }]);
    return { zauber: plan.reduce((a, g) => a + (g.zauber || 0), 0),
      tricks: plan.reduce((a, g) => a + g.tricks, 0),
      buch: window.DND_RULES.spellbookSizeFor("wizard", 20),
      trickZahl: window.DND_RULES.cantripsFor("wizard", 20) };
  });
  if (r.zauber !== r.buch) throw new Error(`${r.zauber} Zauber, Buch fasst ${r.buch}`);
  if (r.tricks !== r.trickZahl) throw new Error(`${r.tricks} Zaubertricks, erlaubt ${r.trickZahl}`);
});

await step("Vorbereiter haben keine feste Zahl, Nichtzauberer keinen Schirm", async () => {
  const r = await p.evaluate(() => ({
    kleriker: window.DND_RULES.spellGainFor("cleric", 5, "").zauber,
    druide: window.DND_RULES.spellGainFor("druid", 5, "").zauber,
    paladin: window.DND_RULES.spellGainFor("paladin", 5, "").zauber,
    barde: window.DND_RULES.spellGainFor("bard", 5, "").zauber,
    kaempfer: window.DND_RULES.spellPlanFor([{ classSlug: "fighter", level: 20, subclass: "" }]).length,
    schurke: window.DND_RULES.spellPlanFor([{ classSlug: "rogue", level: 20, subclass: "" }]).length,
  }));
  for (const k of ["kleriker", "druide", "paladin"]) {
    if (r[k] !== null) throw new Error(`${k} hat eine feste Zahl: ${r[k]}`);
  }
  if (r.barde === null) throw new Error("der Barde sollte eine Tabellenzahl haben");
  if (r.kaempfer || r.schurke) throw new Error("Nichtzauberer bekommen Schirme");
});

await step("Stufen ohne Zuwachs bekommen keinen eigenen Schirm", async () => {
  const r = await p.evaluate(() => window.DND_RULES
    .spellPlanFor([{ classSlug: "cleric", level: 4, subclass: "" }])
    .map((g) => g.level));
  // Der Kleriker bekommt Zaubertricks auf 1, 4 und 10 und keine feste Zahl
  // an Zaubern. Stufe 2 bringt also gar nichts - kein Schirm. Stufe 3 macht
  // Grad 2 wirkbar, dort lohnt der Blick.
  if (r.includes(2)) throw new Error("Stufe 2 hat einen Schirm, obwohl sie nichts bringt: " + r.join(","));
  for (const lvl of [1, 3, 4]) {
    if (!r.includes(lvl)) throw new Error("Stufe " + lvl + " fehlt: " + r.join(","));
  }
});

// --- Der Assistent ------------------------------------------------------
const zumZauberschritt = async (klasse, volk, stufen) => {
  await p.goto(B);
  await p.evaluate(() => localStorage.clear());
  await p.goto(B + "#/characters/new");
  await p.waitForSelector(".start-grid", { timeout: 20000 });
  await p.fill(".start-grid section:nth-child(1) .picker-search", klasse);
  await p.waitForTimeout(250);
  await p.click('.start-grid section:nth-child(1) .picker-item:not([style*="none"]) .picker-choose');
  await p.fill(".start-grid section:nth-child(2) .picker-search", volk);
  await p.waitForTimeout(250);
  await p.click('.start-grid section:nth-child(2) .picker-item:not([style*="none"]) .picker-choose');
  await p.waitForTimeout(250);
  for (let i = 1; i < stufen; i++) { await p.click("#w-lvl-plus"); await p.waitForTimeout(120); }
  const btns = await p.$$(".start-nav button");
  await btns[btns.length - 1].click();
  await p.waitForSelector(".wizard-nav", { timeout: 20000 });
  for (let i = 0; i < 16; i++) {
    if (await p.$(".spell-box")) return;
    const n = await p.$("#w-next"); if (!n) break;
    await n.click(); await p.waitForTimeout(300);
  }
  throw new Error("Zauberschirm nicht erreicht: " + (await p.textContent(".wizard-head .ornate")).trim());
};
const kopf = () => p.evaluate(() => document.querySelector(".wizard-page h3").textContent.replace(/\s+/g, " ").trim());
const grade = () => p.$$eval(".spell-box", (e) => e.map((x) => Number(x.dataset.grad)));
const zaehler = () => p.$$eval(".spell-box-count", (e) => e.map((x) => x.textContent.trim()));
const offen = () => p.evaluate(() => (document.querySelector("#spell-offen") || {}).textContent || "");
const picks = () => p.evaluate(() => JSON.parse(localStorage.getItem("dnd:wizardDraft") || "{}").spellPicks || {});

await step("der erste Schirm nennt Klasse und Stufe und zeigt nur die wählbaren Grade", async () => {
  await zumZauberschritt("Magier", "Mensch", 5);
  const t = await kopf();
  if (!/Magier/.test(t) || !/Stufe 1/.test(t)) throw new Error(t);
  const g = await grade();
  if (JSON.stringify(g) !== JSON.stringify([0, 1])) throw new Error("Kästen: " + g.join(","));
  const seite = await p.textContent(".wizard-page");
  if (/ab Stufe \d+/.test(seite)) throw new Error('"ab Stufe"-Vermerk steht noch da');
});

await step("jeder Kasten nennt oben die Zahl SEINER Stufe", async () => {
  const z = await zaehler();
  if (z.length !== 2) throw new Error(z.length + " Zähler");
  if (!z.every((x) => x === "gewählt: 0")) throw new Error(z.join(" | "));
  // Einen Zaubertrick anhaken: nur dessen Kasten darf hochzählen.
  await p.click('.spell-box[data-grad="0"] [data-zauber]:not([disabled])');
  await p.waitForTimeout(400);
  const z2 = await zaehler();
  if (z2[0] !== "gewählt: 1") throw new Error("Trickkasten: " + z2.join(" | "));
  if (z2[1] !== "gewählt: 0") throw new Error("Grad-1-Kasten zählt mit: " + z2.join(" | "));
});

await step("Weiter hält an, solange die Zahl der Stufe nicht erfüllt ist", async () => {
  const vorher = await kopf();
  await p.click("#w-next");
  await p.waitForTimeout(400);
  if ((await kopf()) !== vorher) throw new Error("ist trotzdem weitergegangen");
  const grund = await offen();
  if (!/fehl/.test(grund)) throw new Error("kein Grund genannt: " + grund);
  console.log("       (" + grund.trim() + ")");
});

await step("\"Optimal wählen\" füllt genau diesen Schirm", async () => {
  await p.click("#w-optimize");
  await p.waitForTimeout(600);
  const z = await zaehler();
  if (z[0] !== "gewählt: 3") throw new Error("Zaubertricks: " + z.join(" | "));
  if (z[1] !== "gewählt: 6") throw new Error("Grad 1: " + z.join(" | "));
  const pk = await picks();
  if (Object.keys(pk).join() !== "wizard:1") throw new Error("gebucht: " + JSON.stringify(Object.keys(pk)));
  if (pk["wizard:1"].length !== 9) throw new Error(pk["wizard:1"].length + " Einträge unter wizard:1");
});

await step("der zweite Schirm sperrt, was auf Stufe 1 gewählt wurde", async () => {
  await p.click("#w-next");
  await p.waitForTimeout(500);
  const t = await kopf();
  if (!/Stufe 2/.test(t)) throw new Error(t);
  // Stufe 2 bringt keinen Zaubertrick - der Kasten fehlt also zu Recht.
  const g = await grade();
  if (JSON.stringify(g) !== JSON.stringify([1])) throw new Error("Kästen: " + g.join(","));
  const r = await p.evaluate(() => {
    const zeilen = [...document.querySelectorAll(".spell-row")];
    const gesperrt = zeilen.filter((z) => z.classList.contains("locked"));
    return { alle: zeilen.length, gesperrt: gesperrt.length,
      gruende: [...new Set(gesperrt.map((z) => (z.querySelector(".spell-row-why") || {}).textContent || ""))],
      sichtbar: gesperrt.every((z) => z.offsetParent !== null || z.getClientRects().length >= 0) };
  });
  if (r.gesperrt !== 6) throw new Error(r.gesperrt + " gesperrte Zeilen, erwartet 6");
  if (!r.gruende.some((x) => /schon auf Stufe 1 gewählt/.test(x))) {
    throw new Error("kein Hinweis: " + JSON.stringify(r.gruende));
  }
  // Sichtbar, nicht ausgeblendet: das war ausdrücklich gewünscht.
  const versteckt = await p.$$eval(".spell-row.locked",
    (e) => e.filter((x) => getComputedStyle(x).display === "none").length);
  if (versteckt) throw new Error(versteckt + " gesperrte Zeilen sind ausgeblendet");
  if (await p.$('.spell-row.locked [data-zauber]:not([disabled])')) {
    throw new Error("eine gesperrte Zeile ist doch anklickbar");
  }
});

await step("die Zahl der Stufe lässt sich nicht überziehen", async () => {
  // Stufe 2 bringt genau zwei Zauber. Nach dem zweiten ist alles andere
  // gesperrt - mit dem Hinweis, dass die Zahl dieser Stufe voll ist.
  for (let i = 0; i < 3; i++) {
    const frei = await p.$('.spell-box [data-zauber]:not([disabled]):not(:checked)');
    if (!frei) break;
    await frei.click(); await p.waitForTimeout(300);
  }
  const z = await zaehler();
  if (z[0] !== "gewählt: 2") throw new Error(z.join(" | "));
  const voll = await p.$$eval(".spell-row.locked .spell-row-why",
    (e) => e.filter((x) => /voll/.test(x.textContent)).length);
  if (!voll) throw new Error("keine Zeile als voll gesperrt");
  if (await p.$('.spell-box [data-zauber]:not([disabled]):not(:checked)')) {
    throw new Error("es lässt sich noch mehr anhaken");
  }
});

await step("alle Stufen bis zur Zielstufe wollen gewählt werden, keine darüber", async () => {
  const gesehen = [];
  for (let i = 0; i < 12; i++) {
    if (!(await p.$(".spell-box"))) break;
    gesehen.push(await kopf());
    const o = await p.$("#w-optimize"); if (o) { await o.click(); await p.waitForTimeout(350); }
    await p.click("#w-next"); await p.waitForTimeout(350);
  }
  const stufen = gesehen.map((t) => Number(/Stufe (\d+)/.exec(t)[1]));
  // Die Zielstufe war 5 - also fünf Schirme, 1 bis 5, und keiner darüber.
  if (JSON.stringify(stufen) !== JSON.stringify([2, 3, 4, 5])) {
    throw new Error("Stufen: " + stufen.join(",") + " (Stufe 1 lag schon hinter uns)");
  }
  const pk = await picks();
  const keys = Object.keys(pk).sort();
  if (keys.join() !== "wizard:1,wizard:2,wizard:3,wizard:4,wizard:5") {
    throw new Error("gebucht: " + keys.join(","));
  }
  const alle = Object.values(pk).flat();
  if (alle.length !== new Set(alle).size) throw new Error("ein Zauber ist doppelt gebucht");
  const summe = Object.values(pk).flat().length;
  const soll = await p.evaluate(() => window.DND_RULES.spellbookSizeFor("wizard", 5)
    + window.DND_RULES.cantripsFor("wizard", 5));
  if (summe !== soll) throw new Error(`${summe} gewählt, erwartet ${soll}`);
});

await step("knownSpellIds bleibt die Vereinigung aller Stufen", async () => {
  const r = await p.evaluate(() => {
    const d = JSON.parse(localStorage.getItem("dnd:wizardDraft") || "{}");
    const aus = Object.values(d.spellPicks || {}).flat();
    return { bekannt: (d.knownSpellIds || []).length, aus: new Set(aus).size,
      fehlend: aus.filter((sl) => !(d.knownSpellIds || []).includes(sl)).length };
  });
  if (r.fehlend) throw new Error(r.fehlend + " gewählte Zauber fehlen in knownSpellIds");
  if (r.bekannt !== r.aus) throw new Error(`${r.bekannt} bekannt, ${r.aus} gewählt`);
});

await step("beim Vorbereiter hält nur die Trickzahl an, nie die Zauberzahl", async () => {
  await zumZauberschritt("Kleriker", "Mensch", 4);
  const t = (await p.textContent(".spell-budget")).replace(/\s+/g, " ");
  if (!/ohne Obergrenze/.test(t)) throw new Error(t);
  // Stufe 1 bringt drei Zaubertricks - die sind eine feste Zahl und halten
  // zu Recht an, obwohl der Zaubervorrat unbegrenzt ist.
  const vorher = await kopf();
  await p.click("#w-next");
  await p.waitForTimeout(450);
  if ((await kopf()) !== vorher) throw new Error("die Zaubertricks hielten nicht an");
  if (!/Zaubertrick/.test(await offen())) throw new Error("falscher Grund: " + (await offen()));
  // Tricks füllen, dann geht es weiter - und auf dem nächsten Schirm, der
  // keine feste Zahl hat, hält nichts mehr auf, auch ohne eine Auswahl.
  await p.click("#w-optimize"); await p.waitForTimeout(500);
  await p.click("#w-next"); await p.waitForTimeout(500);
  const zweiter = await kopf();
  if (zweiter === vorher) throw new Error("nach dem Füllen trotzdem festgehalten: " + (await offen()));
  if (await p.$(".spell-box")) {
    await p.click("#w-next");
    await p.waitForTimeout(500);
    if ((await kopf()) === zweiter) {
      throw new Error("ein Schirm ohne feste Zahl hielt an: " + (await offen()));
    }
  }
});

// --- Alte Charaktere ----------------------------------------------------
await step("ein alter Charakter wird auf die Stufen verteilt", async () => {
  const r = await p.evaluate(() => {
    const R = window.DND_RULES, D = window.DND_DATA;
    const tricks = D.spells.filter((s) => (s.classes || []).includes("wizard") && s.level === 0)
      .slice(0, 3).map((s) => s.slug);
    const g1 = D.spells.filter((s) => (s.classes || []).includes("wizard") && s.level === 1)
      .slice(0, 8).map((s) => s.slug);
    // Mehr Zauber, als das Buch auf Stufe 3 fasst (10) - der Rest muss als
    // Rest liegen bleiben, nicht verschwinden.
    const c = { classes: [{ classSlug: "wizard", subclass: "", level: 3 }],
      knownSpellIds: [...tricks, ...g1] };
    R.migrateSpellPicks(c, R.classEntries(c));
    return { keys: Object.keys(c.spellPicks || {}).sort(),
      verteilt: Object.values(c.spellPicks || {}).flat().length,
      rest: (c.spellPicksRest || []).length,
      bekannt: (c.knownSpellIds || []).length,
      eingabe: tricks.length + g1.length };
  });
  if (!r.keys.length) throw new Error("nichts verteilt");
  if (r.verteilt + r.rest !== r.eingabe) {
    throw new Error(`${r.verteilt} verteilt + ${r.rest} Rest ≠ ${r.eingabe} Eingabe`);
  }
  if (r.bekannt !== r.eingabe) throw new Error("der Vorrat ist geschrumpft: " + r.bekannt);
  console.log(`       (${r.keys.join(", ")}; ${r.rest} als Rest)`);
});

await step("die Verteilung läuft nur einmal und bleibt dann stehen", async () => {
  const r = await p.evaluate(() => {
    const R = window.DND_RULES, D = window.DND_DATA;
    const g1 = D.spells.filter((s) => (s.classes || []).includes("wizard") && s.level === 1)
      .slice(0, 6).map((s) => s.slug);
    const c = { classes: [{ classSlug: "wizard", subclass: "", level: 2 }], knownSpellIds: g1 };
    R.migrateSpellPicks(c, R.classEntries(c));
    const erst = JSON.stringify(c.spellPicks);
    // Von Hand etwas umbuchen, dann noch einmal: die Buchung darf nicht
    // wieder plattgemacht werden.
    R.setSpellPicks(c, "wizard", 2, []);
    const zwischen = JSON.stringify(c.spellPicks);
    R.migrateSpellPicks(c, R.classEntries(c));
    return { erst, zwischen, danach: JSON.stringify(c.spellPicks) };
  });
  if (r.danach !== r.zwischen) throw new Error("die zweite Verteilung hat eingegriffen");
  if (r.erst === "{}") throw new Error("die erste Verteilung hat nichts getan");
});

// --- Der Stufenaufstieg -------------------------------------------------
await step("der Aufstieg bucht unter der neuen Klassenstufe", async () => {
  await p.goto(B);
  const id = await p.evaluate(() => {
    const D = window.DND_DATA;
    const zauber = D.spells.filter((s) => (s.classes || []).includes("wizard") && s.level <= 2)
      .slice(0, 8).map((s) => s.slug);
    const c = { id: window.DND_STORE.uid(), name: "Aufsteigerin", race: "srd-race-human",
      background: "acolyte", classes: [{ classSlug: "wizard", subclass: "school-of-evocation", level: 4 }],
      abilities: { str: 8, dex: 14, con: 13, int: 16, wis: 10, cha: 12 },
      inventory: [], skillProficiencies: [], hp: { current: 20, max: 20, temp: 0 },
      currency: {}, knownSpellIds: zauber };
    window.DND_STORE.upsert("dnd:characters", c);
    return c.id;
  });
  await p.goto(B + "#/characters/" + id + "/play");
  await p.waitForSelector("#levelup", { timeout: 20000 });
  await p.waitForTimeout(600);
  await p.click("#levelup");
  await p.waitForSelector(".modal .spell-box", { timeout: 8000 });
  await p.waitForTimeout(300);
  // Stufe 4 -> 5: zwei Zauber, kein neuer Zaubertrick, Grad 1 bis 3.
  // (Stufe 3 -> 4 waere eine Steigerungsstufe und haette den Dialog schon
  // vor den Zaubern angehalten.)
  const g = await p.$$eval(".modal .spell-box", (e) => e.map((x) => Number(x.dataset.grad)));
  if (JSON.stringify(g) !== JSON.stringify([1, 2, 3])) throw new Error("Kästen: " + g.join(","));
  for (let i = 0; i < 6; i++) {
    const frei = await p.$('.modal .spell-box [data-lu-spell]:not([disabled]):not(:checked)');
    if (!frei) break;
    await frei.click(); await p.waitForTimeout(250);
  }
  await p.click("#lu-apply");
  await p.waitForTimeout(1200);
  const r = await p.evaluate((cid) => {
    const c = JSON.parse(localStorage.getItem("dnd:characters")).find((x) => x.id === cid);
    return { keys: Object.keys(c.spellPicks || {}).sort(), stufe: window.DND_RULES.classEntries(c)[0].level,
      neu: (c.spellPicks || {})["wizard:5"] || [],
      bekannt: (c.knownSpellIds || []).length,
      fehler: (document.querySelector("#lu-err") || {}).textContent || "" };
  }, id);
  if (r.stufe !== 5) throw new Error("Stufe " + r.stufe + " (" + r.fehler + ")");
  if (!r.neu.length) throw new Error("nichts unter wizard:5: " + r.keys.join(","));
  // Acht aus dem Bestand plus die zwei neuen dieser Stufe.
  if (r.bekannt !== 10) throw new Error("Vorrat " + r.bekannt + " statt 10");
  console.log("       (" + r.keys.join(", ") + ")");
});

// --- Englisch -----------------------------------------------------------
await step("der Schirm wird auf Englisch vollständig übersetzt", async () => {
  await p.goto(B);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem("dnd:sprache", "en"); });
  await p.goto(B);
  await p.waitForFunction(() => !!window.DND_I18N);
  await p.waitForTimeout(500);
  await zumZauberschritt("Wizard", "Human", 3);
  const r = await p.evaluate(() => ({
    seite: document.querySelector(".wizard-page").textContent.replace(/\s+/g, " "),
    kaesten: [...document.querySelectorAll(".spell-box > h4")].map((e) => e.textContent.replace(/\s+/g, " ").trim()),
    budget: (document.querySelector(".spell-budget") || {}).textContent || "",
  }));
  for (const rest of ["Zauber", "Zaubertricks", "gewählt", "wählbar", "Stufe "]) {
    if (r.seite.includes(rest)) throw new Error("deutsch geblieben: " + rest);
  }
  if (!r.kaesten.every((k) => /chosen: \d+$/.test(k))) throw new Error(r.kaesten.join(" | "));
  if (!/Cantrips/.test(r.budget) || !/Spells/.test(r.budget)) throw new Error(r.budget);
  // Weiter geht es, dann der Hinweis am gesperrten Eintrag.
  await p.click("#w-optimize"); await p.waitForTimeout(500);
  await p.click("#w-next"); await p.waitForTimeout(500);
  const gruende = await p.$$eval(".spell-row.locked .spell-row-why", (e) => e.map((x) => x.textContent.trim()));
  if (!gruende.length) throw new Error("keine gesperrten Zeilen auf dem zweiten Schirm");
  if (gruende.some((x) => /gewählt|Stufe/.test(x))) throw new Error("deutsch geblieben: " + gruende[0]);
  if (!gruende.some((x) => /already chosen at level \d+/.test(x))) throw new Error(gruende.join(" | "));
});

await step("der Lückenmelder zählt keine Lücke aus der Zauberwahl", async () => {
  // Der Melder sammelt über die ganze Sitzung; gezählt wird hier nur, was
  // aus der Zauberwahl stammt.
  const luecken = await p.evaluate(() => (window.DND_I18N.fehlende() || [])
    .filter((t) => /gewählt|wirkbar|Obergrenze|Zaubertrick|Zauberschirm|dieser Stufe|früheren Entwurf|Klassenliste|Stufenaufstieg|nachschlagen/.test(t)));
  if (luecken.length) throw new Error(luecken.length + " Lücken: " + luecken.slice(0, 5).join(" | "));
});

await p.evaluate(() => localStorage.setItem("dnd:sprache", "de"));

await step("keine Konsolenfehler", async () => {
  const echte = errs.filter((e) => e.startsWith("PAGEERROR") || e.startsWith("CONSOLE"));
  if (echte.length) throw new Error(echte.slice(0, 2).join(" | "));
});

await b.close();
console.log(errs.length ? "FAILS: " + errs.length : "alle ok");
process.exit(errs.length ? 1 : 0);
