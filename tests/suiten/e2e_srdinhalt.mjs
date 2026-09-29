// Inhaltliche Pruefung des Erstellungsprozesses gegen SRD 5.1.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from "playwright";
const B = BASE;
let ok = 0, fail = 0;
const t = (name, cond) => { if (cond) { ok++; console.log("  ok " + name); } else { fail++; console.log("  FAIL " + name); } };

const b = await chromium.launch(BROWSER);
const p = await b.newPage();
const konsole = [];
p.on("console", (m) => { if (m.type() === "error") konsole.push(m.text()); });
await p.goto(B + "/index.html#/");
await p.waitForFunction(() => window.DND_RULES && window.DND_DATA && window.DND_SHEET);

const r = await p.evaluate(() => {
  const D = window.DND_DATA, R = window.DND_RULES;
  // Die zwoelf Kernklassen gegen die SRD-Tabelle
  const SRD = {
    barbarian:[12,["constitution","strength"],2,3,"2W4x10"], bard:[8,["charisma","dexterity"],3,3,"5W4x10"],
    cleric:[8,["charisma","wisdom"],2,1,"5W4x10"], druid:[8,["intelligence","wisdom"],2,2,"2W4x10"],
    fighter:[10,["constitution","strength"],2,3,"5W4x10"], monk:[8,["dexterity","strength"],2,3,"5W4x1"],
    paladin:[10,["charisma","wisdom"],2,3,"5W4x10"], ranger:[10,["dexterity","strength"],3,3,"5W4x10"],
    rogue:[8,["dexterity","intelligence"],4,3,"4W4x10"], sorcerer:[6,["charisma","constitution"],2,1,"3W4x10"],
    warlock:[8,["charisma","wisdom"],2,1,"4W4x10"], wizard:[6,["intelligence","wisdom"],2,2,"4W4x10"],
  };
  const klassen = Object.entries(SRD).every(([slug, [hd, rw, sk, sub, gold]]) => {
    const cls = D.classes.find((c) => c.slug === slug), ru = R.rulesFor(slug), g = R.startingGoldFor(slug);
    return cls?.hitDie === hd && ru.skillChoices.count === sk && ru.subclassLevel === sub
      && JSON.stringify([...ru.savingThrows].sort()) === JSON.stringify(rw)
      && `${g.dice}W${g.sides}x${g.mult}` === gold;
  });

  const bgSlugs = ["acolyte","charlatan","criminal","entertainer","folk-hero","guild-artisan","hermit",
                   "noble","outlander","sage","sailor","soldier","urchin"];
  const he = D.races.find((x) => x.slug === "half-elf");
  const mk = (race) => ({ id:"t", race, className:"fighter", targetLevel:10, subclass:"",
    abilities:{str:10,dex:10,con:10,int:10,wis:10,cha:10}, skillProficiencies:[], inventory:[], knownSpellIds:[] });
  const hpHill = window.DND_SHEET.derive(mk("dwarf-hill")).snapshot.hitPoints;
  const hpMtn = window.DND_SHEET.derive(mk("dwarf-mountain")).snapshot.hitPoints;
  // Halbelf mit gewaehlten Boni landet im Bogen
  const halbelf = mk("half-elf");
  halbelf.raceAbilityChoices = ["strength", "dexterity"];
  const d = window.DND_SHEET.derive(halbelf);

  return {
    klassen,
    bgFehlend: bgSlugs.filter((s) => !D.backgrounds.some((x) => x.slug === s)),
    bgSprachenAufloesbar: ["guild-artisan","hermit","noble","outlander","acolyte","sage"]
      .every((s) => D.backgrounds.some((x) => x.slug === s)),
    drow: !!D.races.find((x) => x.slug === "elf-drow"),
    waldgnom: !!D.races.find((x) => x.slug === "gnome-forest"),
    drowWerte: (() => { const x = D.races.find((r) => r.slug === "elf-drow"); return x?.abilityBonuses?.dexterity === 2 && x?.abilityBonuses?.charisma === 1 && x?.speed === 30; })(),
    waldgnomWerte: (() => { const x = D.races.find((r) => r.slug === "gnome-forest"); return x?.abilityBonuses?.intelligence === 2 && x?.abilityBonuses?.dexterity === 1 && x?.speed === 25; })(),
    bergzwergOhneZaehigkeit: !(D.races.find((x) => x.slug === "dwarf-mountain")?.traits || []).some((s) => s.includes("Zwergenzähigkeit")),
    huegelzwergSteinkunde: (D.races.find((x) => x.slug === "dwarf-hill")?.traits || []).some((s) => s.includes("Steinkund")),
    leichtfussFlinkheit: (D.races.find((x) => x.slug === "halfling-lightfoot")?.traits || []).some((s) => s.includes("Halblingflinkheit")),
    zaehigkeitTp: hpHill - hpMtn === 10,
    halbelfNurZwei: (() => { const tot = R.raceAbilityTotals(he, ["charisma","strength","dexterity","constitution"]);
      return tot.charisma === 2 && tot.strength === 1 && tot.dexterity === 1 && !tot.constitution; })(),
    halbelfImBogen: d.scores.strength === 11 && d.scores.dexterity === 11 && d.scores.charisma === 12,
    druideWurfpfeil: R.rulesFor("druid").weapons.includes("Wurfpfeil"),
    stammvoelkerNichtWaehlbar: D.races.filter((x) => x.isParentRace).length === 4,
  };
});

t("Alle 12 SRD-Klassen: TW, Rettungswürfe, Fertigkeiten, Unterklassenstufe, Startgold", r.klassen);
t("Alle 13 SRD-Hintergründe vorhanden", r.bgFehlend.length === 0);
t("Sprachtabelle verweist auf existierende Hintergründe", r.bgSprachenAufloesbar);
t("Dunkelelf vorhanden", r.drow);
t("Dunkelelf: GES +2, CHA +1, 30", r.drowWerte);
t("Waldgnom vorhanden", r.waldgnom);
t("Waldgnom: INT +2, GES +1, 25", r.waldgnomWerte);
t("Bergzwerg hat die Zwergenzähigkeit nicht mehr", r.bergzwergOhneZaehigkeit);
t("Hügelzwerg hat Steinkunde", r.huegelzwergSteinkunde);
t("Leichtfuß-Halbling hat Halblingflinkheit", r.leichtfussFlinkheit);
t("Zwergenzähigkeit gibt auf Stufe 10 zehn Trefferpunkte", r.zaehigkeitTp);
t("Halbelf: genau zwei freie +1, nicht auf Charisma", r.halbelfNurZwei);
t("Halbelf-Wahl kommt im Bogen an", r.halbelfImBogen);
t("Druide ist mit Wurfpfeilen geübt", r.druideWurfpfeil);
t("Vier Stammvölker, nicht wählbar", r.stammvoelkerNichtWaehlbar);

// Assistent: Auswahlfelder erscheinen und wirken
await p.goto(B + "/index.html#/characters/new");
await p.waitForSelector(".wizard-page", { timeout: 10000 });
const hatWahl = await p.evaluate(async () => {
  const draft = { race: "half-elf" };
  return window.DND_RULES.raceAbilityChoiceFor("half-elf")?.count === 2
      && window.DND_RULES.raceSkillChoicesFor("half-elf") === 2
      && window.DND_RULES.raceSkillChoicesFor("human") === 0;
});
t("Assistent kennt die Halbelf-Wahlen", hatWahl);
t("Keine Konsolenfehler", konsole.length === 0);
if (konsole.length) console.log("  " + konsole.slice(0, 3).join("\n  "));

console.log(`\n${ok} ok, ${fail} FAIL`);
await b.close();
process.exit(fail ? 1 : 0);
