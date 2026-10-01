// Prüft das Content-Update: neue Zauber und Gegenstände, Werte der
// magischen Ausrüstung, und dass diese Werte auf dem Bogen ankommen.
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
await page.waitForFunction(() => window.DND_DATA && window.DND_SHEET && window.DND_RULES);

// --- 1. Bestand gewachsen, ohne Dubletten ---
const b = await page.evaluate(() => {
  const D = window.DND_DATA;
  const stamm = (s) => String(s).replace(/^(srd|phb|xge|tce|homebrew)-/, "").replace(/^spell-/, "");
  const dop = (arr, key) => {
    const g = new Map(); const out = [];
    for (const x of arr) { const k = key(x); if (g.has(k)) out.push(`${k}: ${g.get(k)} + ${x.slug}`); else g.set(k, x.slug); }
    return out;
  };
  const klassen = new Set(D.classes.map((c) => c.slug));
  return {
    zauber: D.spells.length, gegenstaende: D.items.length,
    neuZauber: D._spellsExtra2Count, neuItems: D._itemsExtraCount, werte: D._magicStatsCount,
    dopSlug: dop(D.spells, (x) => x.slug).concat(dop(D.items, (x) => x.slug)),
    dopName: dop(D.spells, (x) => (x.name || "").toLowerCase()).concat(dop(D.items, (x) => (x.name || "").toLowerCase())),
    dopStamm: dop(D.spells, (x) => stamm(x.slug)),
    unbekannteKlassen: [...new Set(D.spells.flatMap((s) => (s.classes || []).filter((c) => !klassen.has(c))))],
    ranger: D.spells.filter((s) => (s.classes || []).includes("ranger")).length,
  };
});
pruefe(b.neuZauber >= 40, `${b.neuZauber} neue Zauber ergänzt (Bestand ${b.zauber})`);
pruefe(b.neuItems >= 30, `${b.neuItems} neue Gegenstände ergänzt (Bestand ${b.gegenstaende})`);
pruefe(b.werte >= 45, `${b.werte} magische Ausrüstungsstücke haben jetzt Spielwerte`);
pruefe(b.dopSlug.length === 0, `Keine doppelten Slugs (${b.dopSlug.slice(0, 2).join("; ") || "sauber"})`);
pruefe(b.dopName.length === 0, `Keine doppelten Namen (${b.dopName.slice(0, 2).join("; ") || "sauber"})`);
pruefe(b.dopStamm.length === 0, `Kein Zauber zweimal unter verschiedenem deutschen Namen (${b.dopStamm.slice(0, 2).join("; ") || "sauber"})`);
pruefe(b.unbekannteKlassen.length === 0, `Kein Zauber verweist auf eine unbekannte Klasse (${b.unbekannteKlassen.join(", ") || "sauber"})`);
pruefe(b.ranger >= 60, `Waldläufer hat jetzt ${b.ranger} Zauber (vorher 55)`);

// --- 2. Jede magische Waffe hat Werte ---
const werte = await page.evaluate(() => {
  const D = window.DND_DATA;
  const magWaffen = D.items.filter((i) => i.category === "Waffe" && i.rarity !== "common");
  const magRuest = D.items.filter((i) => i.category === "Rüstung" && i.rarity !== "common");
  return {
    waffenOhne: magWaffen.filter((i) => !i.stats?.damage).map((i) => i.name),
    waffen: magWaffen.length,
    ruestOhne: magRuest.filter((i) => !i.stats?.armorClass && !i.stats?.acBonus).map((i) => i.name),
    ruest: magRuest.length,
  };
});
pruefe(werte.waffenOhne.length === 0, `Alle ${werte.waffen} magischen Waffen haben einen Schadenswert (ohne: ${werte.waffenOhne.join(", ") || "keine"})`);
pruefe(werte.ruestOhne.length <= 1, `Magische Rüstungen mit Wert: ${werte.ruest - werte.ruestOhne.length}/${werte.ruest} (ohne: ${werte.ruestOhne.join(", ") || "keine"})`);

// --- 3. Die Werte kommen auf dem Charakterbogen an ---
const bogen = await page.evaluate(async () => {
  const bau = (inv) => ({ id: "x", name: "T", race: "srd-race-human", background: "acolyte",
    classes: [{ classSlug: "fighter", subclass: "", level: 5 }],
    abilities: { str: 16, dex: 18, con: 14, int: 10, wis: 10, cha: 10 },
    inventory: inv, hp: {}, skillProficiencies: [] });
  const e = (slug) => ({ itemSlug: slug, equipped: true, quantity: 1 });
  const felder = async (inv) => {
    const bytes = await window.DND_SHEET.fillSheet(bau(inv));
    const form = (await window.PDFLib.PDFDocument.load(bytes)).getForm();
    const lies = (n) => { try { return form.getTextField(n).getText() || ""; } catch { return ""; } };
    return { name: lies("NAME - WEAPON 1"), bonus: lies("BONUS/DC - WEAPON 1"), schaden: lies("DAMAGE/TYPE - WEAPON 1") };
  };
  const rk = (inv) => window.DND_SHEET.derive(bau(inv)).ac;
  return {
    langbogen: await felder([e("srd-weapon-longbow")]),
    plus3: await felder([e("srd-magic-weapon-plus3")]),
    flamme: await felder([e("srd-magic-flame-tongue")]),
    neueWaffe: await felder([e("hb-weapon-sturmspeer")]),
    rkKette: rk([e("srd-armor-chain-mail")]),
    rkKettePlus2: rk([e("srd-armor-chain-mail"), e("srd-magic-armor-plus2")]),
    rkZwerg: rk([e("srd-magic-dwarven-plate")]),
  };
});
// Kämpfer 5: Übungsbonus +3, STÄ 16 (+3), GES 18 (+4).
pruefe(bogen.langbogen.bonus === "+7" && bogen.langbogen.schaden.includes("+4"),
  `Langbogen nutzt Geschicklichkeit: Angriff ${bogen.langbogen.bonus}, Schaden "${bogen.langbogen.schaden}" (erwartet +7 / +4)`);
pruefe(bogen.plus3.bonus === "+9" && bogen.plus3.schaden.includes("+6"),
  `Waffe +3 zählt auf Angriff und Schaden: ${bogen.plus3.bonus} / "${bogen.plus3.schaden}" (erwartet +9 / +6)`);
pruefe(/2W6 Feuer/.test(bogen.flamme.schaden),
  `Flammenzunge nennt ihren Zusatzschaden: "${bogen.flamme.schaden}"`);
pruefe(bogen.neueWaffe.name === "Sturmspeer" && bogen.neueWaffe.bonus === "+8",
  `Eine neue magische Waffe funktioniert: ${bogen.neueWaffe.name} ${bogen.neueWaffe.bonus} (erwartet +8)`);
pruefe(bogen.rkKettePlus2 === bogen.rkKette + 2,
  `"Rüstung +2" hebt die Rüstungsklasse um 2 (${bogen.rkKette} -> ${bogen.rkKettePlus2})`);
pruefe(bogen.rkZwerg === 20, `Zwergische Ritterrüstung ergibt RK 20 (ist ${bogen.rkZwerg})`);

// --- 4. Die neuen Einträge sind im Nachschlagen auffindbar ---
for (const [suche, treffer] of [["Sturmspeer", "Sturmspeer"], ["Schlingfalle", "Schlingfalle"], ["Mondsichel", "Mondsichel"]]) {
  const gefunden = await page.evaluate((q) => {
    const t = window.DND_LIB.searchEntries(q, { limit: 5 }) || [];
    return t.map((x) => x.entry?.name || x.name || "");
  }, suche);
  pruefe(gefunden.some((n) => n.includes(treffer)), `Suche nach "${suche}" findet den Eintrag (${gefunden.slice(0, 3).join(", ")})`);
}

// --- 5. Kompendiumsseiten der neuen Einträge bauen sich auf ---
for (const [pfad, name] of [["items/hb-weapon-sturmspeer", "Sturmspeer"], ["spells/xge-snare", "Schlingfalle"]]) {
  await page.goto(`${BASE}/index.html#/compendium/${pfad}`);
  await page.waitForTimeout(500);
  const t = ((await page.textContent("#app")) || "").trim();
  pruefe(t.includes(name) && t.length > 100, `Seite ${pfad} zeigt "${name}" (${t.length} Zeichen)`);
}

pruefe(fehler.length === 0, `Keine Konsolenfehler (${fehler.slice(0, 2).join(" | ")})`);
await browser.close();
console.log(`\n${ok} ok, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
