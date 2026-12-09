// Zauberauswahl: Vorrat (Assistent, bis Stufe 20) gegen das, was auf der
// aktuellen Stufe vorbereitet ist - und ob beides transparent dasteht.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
let ok = 0, fail = 0;
const pruefe = (b, t) => { if (b) { ok++; console.log("  ok " + t); } else { fail++; console.log("  FAIL " + t); } };

const browser = await chromium.launch(BROWSER);
const page = await browser.newPage();
const fehler = [];
page.on("console", (m) => { if (m.type() === "error") fehler.push(m.text()); });
page.on("pageerror", (e) => fehler.push("PAGEERROR " + e.message));
await page.goto(BASE + "/index.html#/");
await page.waitForFunction(() => window.DND_RULES && window.DND_SHEET && window.DND_STORE && window.DND_WIZARD);

// --- 1. Der Assistent bietet den ganzen Vorrat bis Stufe 20 an ---
const vorrat = await page.evaluate(() => {
  const R = window.DND_RULES, D = window.DND_DATA;
  const maxEver = R.maxSpellLevelFor("wizard", 20);
  const maxJetzt = R.maxSpellLevelFor("wizard", 3);
  const waehlbar = D.spells.filter((s) => (s.classes || []).includes("wizard") && (s.level === 0 || s.level <= maxEver)).length;
  const jetztWirkbar = D.spells.filter((s) => (s.classes || []).includes("wizard") && (s.level === 0 || s.level <= maxJetzt)).length;
  return { maxEver, maxJetzt, waehlbar, jetztWirkbar };
});
pruefe(vorrat.maxEver === 9, `Auswahlgrenze im Assistenten ist Grad ${vorrat.maxEver} (Stufe 20)`);
pruefe(vorrat.waehlbar > vorrat.jetztWirkbar,
  `Auf Stufe 3 stehen ${vorrat.waehlbar} Zauber zur Wahl, wirkbar sind erst ${vorrat.jetztWirkbar}`);

// --- 2. Vorrat und Vorbereitung sind zwei getrennte Listen ---
const id = await page.evaluate(() => {
  const D = window.DND_DATA;
  const repertoire = D.spells.filter((s) => (s.classes || []).includes("wizard")).slice(0, 40).map((s) => s.slug);
  const c = { id: window.DND_STORE.uid(), name: "Zauberin", race: "srd-race-human", background: "acolyte",
    classes: [{ classSlug: "wizard", subclass: "", level: 9 }],
    abilities: { str: 8, dex: 14, con: 12, int: 18, wis: 10, cha: 10 },
    inventory: [], skillProficiencies: [], hp: { current: 40, max: 40, temp: 0 }, currency: {},
    knownSpellIds: repertoire };
  window.DND_STORE.upsert("dnd:characters", c);
  return c.id;
});
await page.goto(`${BASE}/index.html#/characters/${id}`);
await page.waitForSelector(".spell-summary", { timeout: 25000 });
const block = (await page.textContent(".spell-summary")).replace(/\s+/g, " ");
pruefe(/Vorrat 40/.test(block), `Der Zauberblock nennt die Größe des Vorrats (${block.match(/Vorrat \d+/)?.[0]})`);
pruefe(/Zaubertricks \d+\/\d+/.test(block) && /vorbereitet \d+\/\d+/.test(block),
  "Der Block nennt Zaubertricks und vorbereitete Zauber je als x/y");
pruefe(/höchster Grad 5/.test(block), "Der Block nennt den höchsten Zaubergrad der Stufe");
pruefe(/für höhere Stufen vorgemerkt/.test(block), "Der Block weist die noch nicht wirkbaren Zauber aus");

// --- 3. Der Dialog zeigt gesperrte Einträge MIT Begründung ---
await page.click("#prep-open");
await page.waitForSelector(".prep-modal", { timeout: 5000 });
const dlg = await page.evaluate(() => ({
  zeilen: document.querySelectorAll(".prep-row").length,
  gesperrt: document.querySelectorAll(".prep-row.locked").length,
  mitGrund: document.querySelectorAll(".prep-why").length,
  abStufe: [...document.querySelectorAll(".prep-why")].filter((e) => /ab Stufe \d+/.test(e.textContent)).length,
  kappen: (document.querySelector(".prep-caps") || {}).textContent || "",
}));
pruefe(dlg.zeilen === 40, `Der Dialog listet den ganzen Vorrat (${dlg.zeilen} Einträge)`);
pruefe(dlg.gesperrt > 0 && dlg.abStufe > 0,
  `${dlg.gesperrt} Einträge sind gesperrt und tragen "ab Stufe X" (${dlg.abStufe})`);
pruefe(/Zaubertricks/.test(dlg.kappen) && /höchster Grad jetzt/.test(dlg.kappen),
  "Die Kappen stehen über der Liste");

// --- 4. Vorschlag füllt bis zur Kappe, nicht darüber ---
await page.click("[data-suggest]");
await page.waitForTimeout(250);
await page.click("#prep-save");
await page.waitForTimeout(700);
const nach = await page.evaluate((cid) => {
  const c = window.DND_STORE.get("dnd:characters", cid);
  const R = window.DND_RULES;
  const g = R.spellSelection(c, { intelligence: 4, wisdom: 0, charisma: 0 })[0];
  return { vorrat: c.knownSpellIds.length, bereit: c.preparedSpellIds.length,
           tricks: g.bereitTricks.length, maxT: g.maxCantrips, imVorrat: g.tricks.length,
           zauber: g.bereitZauber.length, maxZ: g.maxKnown,
           zuVielT: g.zuVieleTricks, zuVielZ: g.zuVieleZauber };
}, id);
pruefe(nach.vorrat === 40, `Der Vorrat bleibt unangetastet (${nach.vorrat})`);
// Der Vorrat dieser Probe enthält nur wenige Zaubertricks - der Vorschlag
// kann die Kappe also nur so weit füllen, wie der Vorrat hergibt.
pruefe(nach.tricks === Math.min(nach.imVorrat, nach.maxT) && nach.zauber === nach.maxZ,
  `Der Vorschlag füllt bis zur Kappe bzw. bis der Vorrat leer ist (${nach.tricks}/${nach.maxT} Tricks bei ${nach.imVorrat} im Vorrat, ${nach.zauber}/${nach.maxZ} Zauber)`);
pruefe(nach.zuVielT === 0 && nach.zuVielZ === 0, "Keine Überschreitung nach dem Vorschlag");

// --- 5. Nur das Vorbereitete steht auf dem Charakterbogen ---
const bogen = await page.evaluate(async (cid) => {
  const c = window.DND_STORE.get("dnd:characters", cid);
  const bytes = await window.DND_SHEET.fillSheet(c);
  const form = (await window.PDFLib.PDFDocument.load(bytes)).getForm();
  const namen = [];
  for (let i = 0; i < 12; i++) {
    try { const t = form.getTextField(`SPELL NAME${i}`).getText(); if (t) namen.push(t); } catch { /* Feld fehlt */ }
  }
  const bereit = new Set(c.preparedSpellIds);
  const D = window.DND_DATA;
  const fremd = namen.filter((n) => {
    const sp = D.spells.find((s) => s.name === n);
    return sp && !bereit.has(sp.slug);
  });
  return { namen: namen.length, fremd };
}, id);
pruefe(bogen.namen > 0, `Der Bogen trägt ${bogen.namen} Zauberzeilen`);
pruefe(bogen.fremd.length === 0, `Kein Zauber auf dem Bogen, der nicht vorbereitet ist (${bogen.fremd.join(", ") || "keiner"})`);

// --- 6. Beim Absteigen bleibt der Vorrat, die Auswahl wird als Überhang gemeldet ---
await page.evaluate((cid) => {
  const c = window.DND_STORE.get("dnd:characters", cid);
  c.classes = [{ classSlug: "wizard", subclass: "", level: 3 }];
  c.targetLevel = 3;
  window.DND_STORE.upsert("dnd:characters", c);
}, id);
// Erst weg, dann zurueck: derselbe Hash loest sonst keine Navigation aus und
// die Seite zeigt weiter den Stand von vor der Stufenaenderung.
await page.goto(BASE + "/index.html#/");
await page.waitForTimeout(200);
await page.goto(`${BASE}/index.html#/characters/${id}`);
await page.waitForSelector(".spell-summary", { timeout: 25000 });
const abstieg = await page.evaluate((cid) => {
  const c = window.DND_STORE.get("dnd:characters", cid);
  const g = window.DND_RULES.spellSelection(c, { intelligence: 4, wisdom: 0, charisma: 0 })[0];
  return { vorrat: c.knownSpellIds.length, bereit: c.preparedSpellIds.length,
           ueberGrad: g.ueberGrad.length, grad: g.maxSpellLevel, maxZ: g.maxKnown,
           text: (document.querySelector(".spell-summary") || {}).textContent.replace(/\s+/g, " ") };
}, id);
pruefe(abstieg.vorrat === 40 && abstieg.bereit > 0,
  `Absteigen löscht weder Vorrat (${abstieg.vorrat}) noch Auswahl (${abstieg.bereit})`);
pruefe(abstieg.ueberGrad > 0, `${abstieg.ueberGrad} vorbereitete Zauber liegen jetzt über dem Grad ${abstieg.grad}`);
pruefe(/über dem jetzigen Grad/.test(abstieg.text), "Der Block meldet den Überhang im Klartext");
pruefe(/bitte neu vorbereiten/.test(abstieg.text), "… und nennt den Ausweg");

// --- 7. Der Stufenaufstieg zeigt vorher/nachher ---
await page.goto(`${BASE}/index.html#/characters/${id}/play`);
await page.waitForTimeout(2600);
const luDa = await page.evaluate(() => !!document.querySelector("#levelup") && !document.querySelector("#levelup").disabled);
if (luDa) {
  await page.click("#levelup");
  await page.waitForSelector(".modal", { timeout: 5000 });
  const lu = (await page.textContent(".modal")).replace(/\s+/g, " ");
  pruefe(/Zauberauswahl auf der neuen Stufe/.test(lu), "Der Stufenaufstieg hat einen Abschnitt zur Zauberauswahl");
  pruefe(/Höchster Zaubergrad/.test(lu) && /→/.test(lu), "… und zeigt die Werte als Vorher → Nachher");
  pruefe(/Was auf dieser Stufe dazukommt, wählst du gleich hier/.test(lu),
    "… und sagt, dass die neuen Zauber hier gewählt werden");
  // Gewählt wird hier in denselben Gradkästen wie im Assistenten.
  const kaesten = await page.$$eval(".modal .spell-box > h4",
    (e) => e.map((x) => x.textContent.replace(/\s+/g, " ").trim()));
  pruefe(kaesten.length > 0, `Der Aufstieg zeigt Gradkästen (${kaesten.join(" · ") || "keine"})`);
  pruefe(kaesten.every((k) => /gewählt: \d+$/.test(k)),
    "… und jeder Kasten nennt oben, wie viele auf dieser Stufe gewählt sind");
  // Was schon im Vorrat liegt, ist sichtbar, aber nicht wählbar.
  const gesperrt = await page.$$eval(".modal .spell-row.locked .spell-row-why",
    (e) => e.map((x) => x.textContent.trim()));
  pruefe(gesperrt.some((g) => /schon im Vorrat/.test(g)),
    `… und sperrt, was schon im Vorrat liegt (${gesperrt[0] || "nichts gesperrt"})`);
  // Ohne Auswahl geht es nicht weiter.
  await page.click("#lu-apply");
  await page.waitForTimeout(400);
  const meldung = (await page.textContent("#lu-err")).trim();
  // Welche Sperre zuerst greift, haengt von der Stufe ab (eine offene
  // Attributssteigerung kommt vor den Zaubern) - uebernommen wird so oder
  // so nichts.
  pruefe(/^Bitte /.test(meldung), `Ohne vollständige Auswahl hält der Aufstieg an ("${meldung}")`);
  await page.click("#lu-cancel");
} else {
  pruefe(false, "Stufenaufstieg-Knopf im Spielen-Bildschirm gefunden");
}

// --- 8. Die kompakte Zeile im Spielen-Bildschirm ---
await page.goto(`${BASE}/index.html#/characters/${id}/play`);
await page.waitForTimeout(2600);
const zeile = await page.evaluate(() => {
  const el = document.querySelector(".spell-prep-line");
  return el ? { text: el.textContent.replace(/\s+/g, " ").trim(), knopf: !!document.querySelector("#play-prep") } : null;
});
pruefe(zeile && zeile.knopf, `Spielen-Bildschirm zeigt Stand und Knopf (${zeile ? zeile.text.slice(0, 70) : "fehlt"})`);

pruefe(fehler.length === 0, `Keine Konsolenfehler (${fehler.slice(0, 2).join(" | ")})`);
await browser.close();
console.log(`\n${ok} ok, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
