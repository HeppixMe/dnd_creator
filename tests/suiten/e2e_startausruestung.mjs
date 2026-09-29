// Startausruestung mit den echten Wahlmoeglichkeiten des SRD 5.1.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
const B = BASE;
let ok = 0, fail = 0;
const t = (n, c, extra) => { if (c) { ok++; console.log("  ok " + n); } else { fail++; console.log("  FAIL " + n + (extra ? " :: " + extra : "")); } };

const b = await chromium.launch(BROWSER);
const p = await b.newPage({ viewport: { width: 1280, height: 1000 } });
const err = [];
p.on("console", (m) => { if (m.type() === "error") err.push(m.text()); });
p.on("pageerror", (e) => err.push("pageerror: " + e.message));
await p.goto(B + "/index.html#/");
await p.waitForFunction(() => window.DND_STARTKIT && window.DND_RULES && window.DND_DATA);

const KLASSEN = ["barbarian","bard","cleric","druid","fighter","monk","paladin","ranger","rogue","sorcerer","warlock","wizard"];
const HGRUND = ["acolyte","charlatan","criminal","entertainer","folk-hero","guild-artisan","hermit","noble","outlander","sage","sailor","soldier","urchin"];

const r = await p.evaluate(([KLASSEN, HGRUND]) => {
  const K = window.DND_STARTKIT, R = window.DND_RULES;
  const unbekannt = [];
  const pruefeSlug = (s, wo) => { if (!R.resolveItem(s)?.slug) unbekannt.push(`${wo}: ${s}`); };
  for (const [art, kits] of [["Klasse", K.CLASS_KITS], ["Hintergrund", K.BACKGROUND_KITS]])
    for (const [slug, kit] of Object.entries(kits)) {
      for (const [s] of kit.fixed || []) pruefeSlug(s, `${art} ${slug} fest`);
      for (const g of kit.groups || []) for (const o of g.options) {
        for (const [s] of o.items || []) pruefeSlug(s, `${art} ${slug}/${g.id}`);
        for (const [s] of o.plus || []) pruefeSlug(s, `${art} ${slug}/${g.id} plus`);
        if (o.pick && !K.groupItems(o.pick).length) unbekannt.push(`${art} ${slug}/${g.id}: Gruppe ${o.pick} leer`);
        if (o.vorbelegt) pruefeSlug(o.vorbelegt, `${art} ${slug}/${g.id} Vorbelegung`);
      }
    }
  for (const [name, grp] of Object.entries(K.ITEM_GROUPS))
    for (const s of grp.slugs) pruefeSlug(s, `Gruppe ${name}`);

  // Jede Wahl muss auch tatsaechlich etwas anderes ergeben
  const wirkungslos = [];
  for (const [art, kits] of [["class", K.CLASS_KITS], ["background", K.BACKGROUND_KITS]])
    for (const [slug, kit] of Object.entries(kits))
      for (const g of kit.groups || []) {
        if (g.options.length < 2) continue;
        const bilder = g.options.map((_, i) =>
          JSON.stringify(K.buildItems({ groups: [g], fixed: [] }, { [g.id]: { option: i, items: [] } })));
        if (new Set(bilder).size !== bilder.length) wirkungslos.push(`${art} ${slug}/${g.id}`);
      }

  // Vorbelegung liefert bei jeder Klasse Ruestung/Waffe wie vorher
  const vor = {};
  for (const c of KLASSEN) {
    const kit = K.forClass(c);
    vor[c] = K.buildItems(kit, K.defaultSelection(kit)).map(([s]) => s);
  }
  return {
    unbekannt, wirkungslos, vor,
    klassenOhneKit: KLASSEN.filter((c) => !K.forClass(c)),
    hgOhneKit: HGRUND.filter((c) => !K.forBackground(c)),
    // "Zwei Kriegswaffen": zwei getrennte Wahlen
    zweiWaffen: (() => {
      const kit = K.forClass("fighter");
      const items = K.buildItems(kit, { waffe: { option: 1, items: ["srd-weapon-halberd", "srd-weapon-whip"] } });
      return items.some(([s]) => s === "srd-weapon-halberd") && items.some(([s]) => s === "srd-weapon-whip");
    })(),
    // Zweimal dasselbe -> eine Zeile mit Menge 2
    gleicheWaffe: (() => {
      const kit = K.forClass("fighter");
      const items = K.buildItems(kit, { waffe: { option: 1, items: ["srd-weapon-halberd", "srd-weapon-halberd"] } });
      const z = items.filter(([s]) => s === "srd-weapon-halberd");
      return z.length === 1 && z[0][1] === 2;
    })(),
    // Ungueltiger Slug wird verworfen, nicht eingepackt
    unsinn: !K.buildItems(K.forClass("fighter"), { waffe: { option: 1, items: ["srd-magic-holy-avenger", ""] } })
      .some(([s]) => s === "srd-magic-holy-avenger"),
    zusammenfassung: K.summary("class", "fighter"),
  };
}, [KLASSEN, HGRUND]);

t("Alle Slugs in Bausätzen und Warengruppen lösen auf", r.unbekannt.length === 0, r.unbekannt.slice(0, 5).join(" | "));
t("Alle 12 Klassen haben einen Bausatz", r.klassenOhneKit.length === 0, r.klassenOhneKit.join(","));
t("Alle 13 SRD-Hintergründe haben einen Bausatz", r.hgOhneKit.length === 0, r.hgOhneKit.join(","));
t("Jede Wahlzeile mit mehreren Optionen ist auch unterscheidbar", r.wirkungslos.length === 0, r.wirkungslos.join(" | "));
t("„Zwei Kriegswaffen“ erlaubt zwei verschiedene", r.zweiWaffen);
t("Zweimal dieselbe Waffe wird zu einer Zeile mit Menge 2", r.gleicheWaffe);
t("Ein Gegenstand außerhalb der Warengruppe wird verworfen", r.unsinn);
t("Kämpfer-Vorbelegung: Kettenpanzer, Langschwert, Schild",
  ["srd-armor-chain-mail", "srd-weapon-longsword", "srd-armor-shield"].every((s) => r.vor.fighter.includes(s)),
  r.vor.fighter.join(","));
t("Magier-Vorbelegung: Kampfstab und Zauberbuch",
  r.vor.wizard.includes("srd-weapon-quarterstaff") && r.vor.wizard.includes("srd-gear-spellbook"), r.vor.wizard.join(","));
t("Kleriker-Vorbelegung: Streitkolben, Schuppenpanzer, Schild, heiliges Symbol",
  ["srd-weapon-mace", "srd-armor-scale-mail", "srd-armor-shield", "srd-gear-amulet"].every((s) => r.vor.cleric.includes(s)),
  r.vor.cleric.join(","));
t("Zusammenfassung nennt die Alternativen",
  r.zusammenfassung.some((z) => z.includes(" oder ")), JSON.stringify(r.zusammenfassung));

// ---- Assistent: Wahl umstellen wirkt im Beutel ----
const draft = (o) => JSON.stringify(Object.assign({
  id: "kit", name: "Kittest", race: "human", className: "fighter", subclass: "", background: "soldier",
  abilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 }, abilityMethod: "array",
  targetLevel: 1, maxLevel: 20, skillProficiencies: [], languages: ["Gemeinsprache"],
  raceAbilityChoices: [], raceSkillProficiencies: [], knownSpellIds: [], preparedSpellIds: [],
  levelChoices: [], feats: [], multiclass: [], asiChoices: {}, featChoices: {},
  startKit: { class: {}, background: {} }, inventory: [], currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
  hp: { current: null, max: null, temp: 0 }, spellSlots: {}, conditions: [], notes: [], attunement: [],
  deathSaves: { successes: 0, failures: 0 }, inspiration: false, avatarEmoji: "🧝",
}, o));

const zumSchritt = async () => {
  // Der Assistent haelt den Entwurf im Speicher. Wer ihn - wie diese Suite -
  // in localStorage austauscht, muss die Seite wirklich neu laden, sonst
  // arbeitet der Assistent auf dem alten Stand weiter.
  await p.goto(B + "/index.html#/");
  await p.goto(B + "/index.html#/characters/new");
  await p.reload();
  await p.waitForSelector(".wizard-page");
  for (let i = 0; i < 12 && await p.locator(".kit-group").count() === 0; i++) {
    await p.locator("#w-continue, #w-next").first().click();
    await p.waitForTimeout(200);
  }
};
const beutel = () => p.evaluate(() => (JSON.parse(localStorage.getItem("dnd:wizardDraft")).inventory || [])
  .map((e) => `${e.itemSlug}|${e.quantity}|${e.equipped ? 1 : 0}|${e.kit || ""}`));

await p.goto(B + "/index.html#/");
await p.evaluate((d) => localStorage.setItem("dnd:wizardDraft", d), draft());
await zumSchritt();
t("Ausrüstungsschritt zeigt Wahlzeilen für Klasse und Hintergrund",
  await p.locator(".kit-group").count() === 5, String(await p.locator(".kit-group").count()));
let inv = await beutel();
t("Startausrüstung wird beim ersten Betreten eingepackt", inv.length > 0);
t("Vorbelegung: Kettenpanzer angelegt", inv.some((x) => x.startsWith("srd-armor-chain-mail|1|1|class")), inv.join(" "));
t("Hintergrund-Ausrüstung ist markiert", inv.some((x) => x.endsWith("|background")));
t("Hintergrund-Startgeld gutgeschrieben (Soldat 10 GM)",
  (await p.evaluate(() => JSON.parse(localStorage.getItem("dnd:wizardDraft")).currency.gp)) === 10);

// Rüstungszeile umstellen -> Lederrüstung + Langbogen + Pfeile
await p.locator('[data-kit="class"][data-grp="ruestung"][data-opt="1"]').check();
await p.waitForTimeout(400);
inv = await beutel();
t("Andere Rüstung gewählt: Kettenpanzer weg, Lederrüstung und Langbogen da",
  !inv.some((x) => x.startsWith("srd-armor-chain-mail")) &&
  inv.some((x) => x.startsWith("srd-armor-leather-armor")) &&
  inv.some((x) => x.startsWith("srd-weapon-longbow")) &&
  inv.some((x) => x.startsWith("srd-gear-arrow|20")), inv.join(" "));

// Zwei getrennte Kriegswaffen
await p.locator('[data-kit="class"][data-grp="waffe"][data-opt="1"]').check();
await p.waitForTimeout(350);
t("„Zwei Kriegswaffen“ zeigt zwei Auswahlfelder",
  await p.locator('[data-kit-item="class"][data-grp="waffe"]').count() === 2);
await p.selectOption('[data-kit-item="class"][data-grp="waffe"][data-slot="0"]', { label: "Hellebarde" });
await p.waitForTimeout(300);
await p.selectOption('[data-kit-item="class"][data-grp="waffe"][data-slot="1"]', { label: "Peitsche" });
await p.waitForTimeout(300);
inv = await beutel();
t("Beide gewählten Waffen liegen im Beutel",
  inv.some((x) => x.startsWith("srd-weapon-halberd")) && inv.some((x) => x.startsWith("srd-weapon-whip")), inv.join(" "));
t("Das Schild der anderen Option ist verschwunden", !inv.some((x) => x.startsWith("srd-armor-shield")), inv.join(" "));

// Selbst gekaufte Sachen ueberleben eine Umwahl
await p.evaluate(() => {
  const d = JSON.parse(localStorage.getItem("dnd:wizardDraft"));
  d.inventory.push({ id: "eigen", itemSlug: "srd-gear-rope-hempen-50-feet", name: "Seil", quantity: 1, equipped: false });
  localStorage.setItem("dnd:wizardDraft", JSON.stringify(d));
});
await zumSchritt();
await p.locator('[data-kit="class"][data-grp="paket"][data-opt="1"]').check();
await p.waitForTimeout(400);
inv = await beutel();
t("Selbst hinzugefügte Ausrüstung überlebt die Umwahl",
  inv.some((x) => x.startsWith("srd-gear-rope-hempen-50-feet")), inv.join(" "));

// Klassenwechsel raeumt die alte Wahl ab
await p.evaluate((d) => localStorage.setItem("dnd:wizardDraft", d), draft({ className: "wizard", background: "sage" }));
await zumSchritt();
inv = await beutel();
t("Magier bekommt Zauberbuch statt Kettenpanzer",
  inv.some((x) => x.startsWith("srd-gear-spellbook")) && !inv.some((x) => x.startsWith("srd-armor-chain-mail")), inv.join(" "));

// Detailseite im Nachschlagen zeigt die Wahlen
await p.goto(B + "/index.html#/compendium/classes/fighter");
await p.waitForSelector(".page", { timeout: 10000 });
await p.waitForTimeout(400);
const txt = await p.evaluate(() => document.body.innerText);
t("Klassendetail nennt die Wahlmöglichkeiten", txt.includes("Kettenpanzer") && txt.includes("oder"));

t("Kein horizontaler Overflow", await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
t("Keine Konsolenfehler", err.length === 0, err.slice(0, 3).join(" | "));

console.log(`\n${ok} ok, ${fail} FAIL`);
await b.close();
process.exit(fail ? 1 : 0);
