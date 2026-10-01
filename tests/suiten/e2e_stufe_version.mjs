// Stufenwahl am Anfang der Erstellung + Versionsanzeige + Aktualisierbarkeit.
import { REPO, BASE, BROWSER } from "../helfer/umgebung.mjs";
import fs from "fs";
import { chromium } from "playwright";
let ok = 0, fail = 0;
const pruefe = (b, t) => { if (b) { ok++; console.log("  ok " + t); } else { fail++; console.log("  FAIL " + t); } };
// --- 1. Eine Version, an einer Stelle ---
{
  const ver = fs.readFileSync(`${REPO}/js/version.js`, "utf8");
  const sw = fs.readFileSync(`${REPO}/sw.js`, "utf8");
  const ht = fs.readFileSync(`${REPO}/.htaccess`, "utf8");
  pruefe(/self\.DND_VERSION\s*=/.test(ver), "js/version.js setzt DND_VERSION auf self (Seite und Worker)");
  pruefe(/importScripts\("\.\/js\/version\.js"\)/.test(sw), "sw.js lädt die Version, statt sie zu doppeln");
  pruefe(/CACHE_NAME = "dnd-creator-" \+ self\.DND_VERSION\.version/.test(sw),
    "Der Cache-Name folgt der Version – kein Hochzählen von Hand mehr");
  pruefe(!/ExpiresByType (text|application)\/(css|javascript|text\/javascript)/.test(ht)
    && !/ExpiresByType text\/css/.test(ht), "Keine Wochen-Zwischenspeicherung mehr für CSS/JS");
  pruefe(/FilesMatch "\\\.\(css\|js\)\$"/.test(ht) && /must-revalidate/.test(ht),
    "CSS und JS müssen beim Server nachfragen (must-revalidate)");
  pruefe(/istEigenerCode/.test(sw) && /netzZuerst/.test(sw),
    "Der Service Worker holt eigenen Code zuerst aus dem Netz");
}

const browser = await chromium.launch(BROWSER);
const page = await browser.newPage();
const fehler = [];
page.on("console", (m) => { if (m.type() === "error") fehler.push(m.text()); });
page.on("pageerror", (e) => fehler.push("PAGEERROR " + e.message));
await page.goto(BASE + "/index.html#/");
await page.waitForFunction(() => window.DND_VERSION && window.DND_WIZARD);

// --- 2. Versionsanzeige unten links ---
const v = await page.evaluate(() => {
  const el = document.getElementById("app-version");
  if (!el) return null;
  const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
  return { text: el.textContent, links: r.left, unten: window.innerHeight - r.bottom,
           pos: cs.position, klick: cs.pointerEvents, groesse: parseFloat(cs.fontSize) };
});
pruefe(v && /^v\d+\.\d+\.\d+$/.test(v.text), `Die Versionsnummer steht auf der Seite (${v?.text})`);
pruefe(v && v.pos === "fixed" && v.links < 40 && v.unten < 40, `… unten links (${Math.round(v.links)}px / ${Math.round(v.unten)}px)`);
pruefe(v && v.groesse <= 12, `… klein gehalten (${v.groesse}px)`);
pruefe(v && v.klick === "none", "… und fängt keine Klicks ab");
const passt = await page.evaluate(() => document.getElementById("app-version").textContent === "v" + window.DND_VERSION.version);
pruefe(passt, "Angezeigte Version und DND_VERSION stimmen überein");

// Im Spielen-Bildschirm füllt die Fläche die ganze Höhe und ihr Inhalt läuft
// unten über - ein schwebendes Abzeichen lag dort quer über der
// Trefferwürfel-Zeile. Dort übernimmt die Kopfleiste.
{
  const cid = await page.evaluate(() => {
    const c = { id: window.DND_STORE.uid(), name: "Sicht", race: "srd-race-human", background: "acolyte",
      classes: [{ classSlug: "wizard", subclass: "", level: 5 }],
      abilities: { str: 10, dex: 14, con: 12, int: 16, wis: 10, cha: 10 },
      inventory: [], skillProficiencies: [], hp: { current: 25, max: 25, temp: 0 }, currency: {}, knownSpellIds: [] };
    window.DND_STORE.upsert("dnd:characters", c); return c.id;
  });
  await page.goto(`${BASE}/index.html#/characters/${cid}/play`);
  await page.waitForSelector(".play-bar", { timeout: 25000 });
  await page.waitForTimeout(1500);
  const sp = await page.evaluate(() => {
    const bar = document.querySelector(".play-bar");
    const nach = getComputedStyle(bar, "::after");
    const badge = document.getElementById("app-version");
    const bcs = getComputedStyle(badge);
    // Überlappt irgendein Text die Stelle, an der das Abzeichen sonst läge?
    const r = badge.getBoundingClientRect();
    const hd = document.querySelector(".hd-counter");
    const h = hd && hd.getBoundingClientRect();
    return { barInhalt: nach.content, badgeVersteckt: bcs.display === "none",
             kollision: h ? (r.bottom > h.top && r.top < h.bottom && r.right > h.left) : false };
  });
  pruefe(/v\d+\.\d+\.\d+/.test(sp.barInhalt), `Die Kopfleiste der Spielfläche zeigt die Version (${sp.barInhalt})`);
  pruefe(sp.badgeVersteckt, "Das schwebende Abzeichen ist dort ausgeblendet – keine Überlagerung des Inhalts");
}

// --- 3. Stufe wird am Anfang gewählt ---
await page.evaluate(() => localStorage.removeItem("dnd:wizardDraft"));
await page.goto(BASE + "/index.html#/characters/new");
await page.waitForSelector(".start-level", { timeout: 15000 });
const start = await page.evaluate(() => ({
  anfang: document.querySelector("#w-lvl-out").textContent,
  regler: !!document.querySelector("#w-lvl-range"),
  plus: !!document.querySelector("#w-lvl-plus"),
  vorKlasse: !!document.querySelector(".start-grid"),
}));
pruefe(start.regler && start.plus, "Der Startbildschirm hat eine Stufenwahl mit Regler und +/−");
pruefe(start.anfang === "1", `Voreinstellung ist Stufe ${start.anfang}`);

// Klasse + Volk wählen, dann Stufe 8
await page.evaluate(() => {
  const d = JSON.parse(localStorage.getItem("dnd:wizardDraft") || "{}");
  d.className = "wizard"; d.race = "dwarf-mountain";
  localStorage.setItem("dnd:wizardDraft", JSON.stringify(d));
});
await page.goto(BASE + "/index.html#/");
await page.goto(BASE + "/index.html#/characters/new");
await page.waitForSelector(".start-level", { timeout: 15000 });
await page.evaluate(() => { const r = document.querySelector("#w-lvl-range"); r.value = 8; r.dispatchEvent(new Event("input", { bubbles: true })); });
await page.waitForTimeout(250);
const acht = await page.evaluate(() => ({
  out: document.querySelector("#w-lvl-out").textContent,
  hint: document.querySelector("#w-lvl-hint").textContent,
  draft: JSON.parse(localStorage.getItem("dnd:wizardDraft") || "{}").targetLevel,
}));
pruefe(acht.out === "8" && acht.draft === 8, `Stufe 8 gewählt und gemerkt (Anzeige ${acht.out}, Entwurf ${acht.draft})`);
pruefe(/Stufe 8/.test(acht.hint), `Der Hinweis nennt die Stufe (${acht.hint.slice(0, 80)})`);
pruefe(/Attributssteigerung/.test(acht.hint), "… und was auf dieser Stufe dazugehört");
pruefe(/Grad \d/.test(acht.hint), "… inklusive des erreichbaren Zaubergrads");

// --- 4. "Automatisch erstellen" baut den Charakter für DIESE Stufe ---
await page.click("#w-auto");
await page.waitForTimeout(1500);
const fertig = await page.evaluate(() => {
  const alle = window.DND_STORE.list("dnd:characters");
  const c = alle[alle.length - 1];
  const R = window.DND_RULES, d = window.DND_SHEET.derive(c);
  return { level: d.level, hpMax: c.hp?.max, hpCur: c.hp?.current,
           asiSlots: R.asiSlotsFor(R.classEntries(c)).length,
           asiGesetzt: Object.keys(c.asiChoices || {}).length,
           zauber: (c.knownSpellIds || []).length, bereit: (c.preparedSpellIds || []).length,
           maxGrad: d.maxSpellLevel };
});
pruefe(fertig.level === 8, `Der erzeugte Charakter steht auf Stufe ${fertig.level}`);
pruefe(fertig.hpMax > 8 && fertig.hpCur === fertig.hpMax, `Trefferpunkte für Stufe 8 gesetzt (${fertig.hpCur}/${fertig.hpMax})`);
pruefe(fertig.asiSlots === 2 && fertig.asiGesetzt === 2,
  `Beide fälligen Attributssteigerungen sind verteilt (${fertig.asiGesetzt}/${fertig.asiSlots})`);
pruefe(fertig.maxGrad === 4, `Zaubergrad der Stufe 8 erreicht (${fertig.maxGrad})`);
pruefe(fertig.zauber > 0 && fertig.bereit > 0,
  `Vorrat (${fertig.zauber}) und Vorbereitung (${fertig.bereit}) sind gefüllt`);

pruefe(fehler.length === 0, `Keine Konsolenfehler (${fehler.slice(0, 2).join(" | ")})`);
await browser.close();
console.log(`\n${ok} ok, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
