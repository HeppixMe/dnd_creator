// Fachkenntnis und der halbe Übungsbonus: Wahlmöglichkeiten, die es schon
// gab, die aber auf keine Zahl im Bogen wirkten.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";

const b = await chromium.launch(BROWSER);
const p = await b.newPage({viewport:{width:1400,height:1000}});
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); }
  catch (e) { console.log('  FAIL ' + l + ' :: ' + String(e.message).split(String.fromCharCode(10)).slice(0,3).join(' | ')); errs.push(l); } };

await p.goto(B);
await p.waitForFunction(() => window.DND_SHEET && window.DND_RULES && window.DND_CHOICEPICK);

// Schurke Stufe 6: Übungsbonus 3, Geschicklichkeit 16 +1 (Mensch) = 17 (+3),
// Weisheit 12 +1 = 13 (+1). Geübt: Heimlichkeit, Fingerfertigkeit, Täuschen,
// Wahrnehmung. Fachkenntnis auf Heimlichkeit, Diebeswerkzeug, Wahrnehmung,
// Fingerfertigkeit.
const SCHURKE = {
  id: 'fk1', name: 'Fachkundige', className: 'rogue',
  classes: [{ classSlug: 'rogue', level: 6, subclass: 'thief' }],
  abilities: { strength: 10, dexterity: 16, constitution: 12, intelligence: 12, wisdom: 12, charisma: 14 },
  race: 'human', background: 'criminal',
  skillProficiencies: ['stealth', 'sleightOfHand', 'deception', 'perception'],
  languages: ['Gemeinsprache'], inventory: [], knownSpellIds: [], notes: [],
  hp: { current: 38, max: 38, temp: 0 }, currency: {}, conditions: [],
  featureChoices: {
    'rogue:1:Fachkenntnis:0': ['Heimlichkeit', 'Diebeswerkzeug'],
    'rogue:6:Fachkenntnis:1': ['Wahrnehmung', 'Fingerfertigkeit'],
  },
};

const bogen = (c) => p.evaluate(async (character) => {
  const bytes = await window.DND_SHEET.fillSheet(character);
  const form = (await PDFLib.PDFDocument.load(bytes)).getForm();
  const lies = (n) => { try { return form.getTextField(n).getText(); } catch { return null; } };
  const haken = (n) => { try { return form.getCheckBox(n).isChecked(); } catch { return null; } };
  return {
    stealth: lies('STEALTH'), perception: lies('PERCEPTION'),
    sleight: lies('SLEIGHT OF HAND'), deception: lies('DECEPTION'),
    acrobatics: lies('ACROBATICS'), athletics: lies('ATHLETICS'),
    passiv: lies('PASSIVE PERCEPTION'), tools: lies('TOOL PROF'),
    stealthPunkt: haken('Check Box10'),
  };
}, c);

// --- Schurke -------------------------------------------------------------
await step('Fachkenntnis verdoppelt den Übungsbonus auf dem Bogen', async () => {
  const r = await bogen(SCHURKE);
  // Geübt und Fachkenntnis: +3 (GES) + 2x3 = +9
  if (r.stealth !== '+9') throw new Error('Heimlichkeit: ' + r.stealth);
  if (r.sleight !== '+9') throw new Error('Fingerfertigkeit: ' + r.sleight);
  // Weisheit +1 + 2x3 = +7
  if (r.perception !== '+7') throw new Error('Wahrnehmung: ' + r.perception);
});

await step('Fertigkeiten ohne Fachkenntnis bleiben unverändert', async () => {
  const r = await bogen(SCHURKE);
  // Nur geübt: +2 (CHA) + 3 = +5
  if (r.deception !== '+5') throw new Error('Täuschen: ' + r.deception);
  // Gar nicht geübt: nur der Attributsmodifikator
  if (r.acrobatics !== '+3') throw new Error('Akrobatik: ' + r.acrobatics);
  if (r.athletics !== '+0') throw new Error('Athletik: ' + r.athletics);
});

await step('die passive Wahrnehmung zieht mit', async () => {
  const r = await bogen(SCHURKE);
  // 10 + 1 (WEI) + 2x3 = 17
  if (r.passiv !== '17') throw new Error('passiv: ' + r.passiv);
});

await step('der Übungspunkt am Rand bleibt ein Punkt', async () => {
  const r = await bogen(SCHURKE);
  if (r.stealthPunkt !== true) throw new Error('Heimlichkeit nicht als geübt markiert');
});

await step('Fachkenntnis auf dem Diebeswerkzeug steht bei den Werkzeugen', async () => {
  const r = await bogen(SCHURKE);
  if (!/Diebeswerkzeug \(Fachkenntnis\)/.test(r.tools || '')) throw new Error('Werkzeuge: ' + r.tools);
});

await step('ohne getroffene Wahl bleibt alles beim einfachen Bonus', async () => {
  const r = await bogen({ ...SCHURKE, featureChoices: {} });
  if (r.stealth !== '+6') throw new Error('Heimlichkeit: ' + r.stealth);
  if (r.perception !== '+4') throw new Error('Wahrnehmung: ' + r.perception);
  if (r.passiv !== '14') throw new Error('passiv: ' + r.passiv);
});

// --- Halber Übungsbonus --------------------------------------------------
await step('die Vielseitigkeit des Barden gibt den halben Bonus, abgerundet', async () => {
  const r = await p.evaluate(() => {
    const R = window.DND_RULES;
    const c = { className: 'bard', classes: [{ classSlug: 'bard', level: 5, subclass: '' }],
      abilities: { strength: 10, dexterity: 12, constitution: 12, intelligence: 10, wisdom: 10, charisma: 16 },
      race: 'human', skillProficiencies: ['persuasion'], featureChoices: {} };
    const d = window.DND_SHEET.derive(c);
    const bon = (k) => R.skillProficiencyBonus(c, k, d.pb, d.skillProfs);
    return { pb: d.pb, geuebt: bon('persuasion'), ungeuebt: bon('acrobatics') };
  });
  if (r.pb !== 3) throw new Error('Übungsbonus: ' + r.pb);
  if (r.geuebt !== 3) throw new Error('geübt: ' + r.geuebt);
  if (r.ungeuebt !== 1) throw new Error('ungeübt (soll abgerundet 1 sein): ' + r.ungeuebt);
});

await step('der bemerkenswerte Athlet rundet auf und nur auf STR, GES und KON', async () => {
  const r = await p.evaluate(() => {
    const R = window.DND_RULES;
    const c = { className: 'fighter', classes: [{ classSlug: 'fighter', level: 7, subclass: 'champion' }],
      abilities: { strength: 16, dexterity: 12, constitution: 14, intelligence: 10, wisdom: 10, charisma: 10 },
      race: 'human', skillProficiencies: ['athletics'], featureChoices: {} };
    const d = window.DND_SHEET.derive(c);
    const bon = (k) => R.skillProficiencyBonus(c, k, d.pb, d.skillProfs);
    return { pb: d.pb, akrobatik: bon('acrobatics'), arkane: bon('arcana'), athletik: bon('athletics') };
  });
  if (r.pb !== 3) throw new Error('Übungsbonus: ' + r.pb);
  if (r.akrobatik !== 2) throw new Error('Akrobatik (soll aufgerundet 2 sein): ' + r.akrobatik);
  if (r.arkane !== 0) throw new Error('Arkane Kunde (Intelligenz, soll 0 sein): ' + r.arkane);
  if (r.athletik !== 3) throw new Error('Athletik (geübt): ' + r.athletik);
});

await step('ein Kämpfer ohne Champion bekommt den halben Bonus nicht', async () => {
  const r = await p.evaluate(() => {
    const R = window.DND_RULES;
    const c = { className: 'fighter', classes: [{ classSlug: 'fighter', level: 7, subclass: 'battle-master' }],
      abilities: { strength: 16, dexterity: 12, constitution: 14, intelligence: 10, wisdom: 10, charisma: 10 },
      race: 'human', skillProficiencies: ['athletics'], featureChoices: {} };
    const d = window.DND_SHEET.derive(c);
    return R.skillProficiencyBonus(c, 'acrobatics', d.pb, d.skillProfs);
  });
  if (r !== 0) throw new Error('Akrobatik: ' + r);
});

// --- Auswahl -------------------------------------------------------------
await step('der Schurke bekommt die Fachkenntnis auf Stufe 1 und 6 zur Wahl', async () => {
  const slots = await p.evaluate(() => window.DND_CHOICEPICK.slotsFor({
    className: 'rogue', classes: [{ classSlug: 'rogue', level: 6, subclass: 'thief' }],
    skillProficiencies: ['stealth', 'perception'], background: 'criminal', featureChoices: {},
  }).filter((s) => s.merkmal === 'Fachkenntnis').map((s) => ({ key: s.key, anzahl: s.anzahl })));
  if (slots.length !== 2) throw new Error('Slots: ' + JSON.stringify(slots));
  if (slots.some((s) => s.anzahl !== 2)) throw new Error('Anzahl: ' + JSON.stringify(slots));
});

await step('eine im Assistenten getroffene Wahl landet im Bogen', async () => {
  await p.goto(B);
  await p.evaluate(() => localStorage.clear());
  await p.goto(B + '#/characters/new');
  await p.waitForSelector('#w-continue', {timeout:20000});
  await p.getByRole('button', { name: /^Schurke/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByRole('button', { name: /^Mensch/ }).first().click();
  await p.waitForTimeout(300);
  await p.click('#w-continue');
  await p.waitForTimeout(400);
  // Bis zum Wahlschritt durchklicken; "Alles wählen" füllt ihn.
  for (let i = 0; i < 14 && !(await p.$('#w-optimize')); i++) {
    const n = await p.$('#w-next'); if (!n) break;
    await n.click(); await p.waitForTimeout(300);
  }
  for (let i = 0; i < 14; i++) {
    const titel = (await p.textContent('.wizard-head .ornate')).trim();
    if (/Wahl|Merkmal/i.test(titel)) break;
    const n = await p.$('#w-next'); if (!n) break;
    await n.click(); await p.waitForTimeout(300);
  }
  const opt = await p.$('#w-optimize');
  if (opt) { await opt.click(); await p.waitForTimeout(500); }
  const wahl = await p.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('dnd:wizardDraft') || '{}');
    return Object.entries(d.featureChoices || {}).filter(([k]) => /Fachkenntnis/.test(k));
  });
  if (!wahl.length) throw new Error('keine Fachkenntnis im Entwurf gespeichert');
  if (!wahl[0][1]?.length) throw new Error('Wahl leer: ' + JSON.stringify(wahl));
});

await step('Überschreibungen im Bogen stürzen nicht ab', async () => {
  const r = await p.evaluate((c) => {
    const d = window.DND_SHEET.derive({ ...c, overrides: { ac: 20 } });
    return { ac: d.ac, passiv: d.passivePerception };
  }, SCHURKE);
  if (r.ac !== 20) throw new Error('RK: ' + r.ac);
  if (r.passiv !== 17) throw new Error('passiv: ' + r.passiv);
});

await step('keine Konsolenfehler', async () => {
  const echte = errs.filter(e => e.startsWith('PAGEERROR') || e.startsWith('CONSOLE'));
  if (echte.length) throw new Error(echte.slice(0,2).join(' | '));
});

await b.close();
process.exit(errs.length ? 1 : 0);
