import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1400, height: 950 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); } catch (e) { console.log('  FAIL ' + l + ' :: ' + e.message.split('\n')[0]); errs.push(l + ': ' + e.message.split('\n')[0]); } };

const ALL_CLASSES = ['barbarian', 'bard', 'druid', 'warlock', 'fighter', 'cleric', 'wizard', 'monk', 'paladin', 'rogue', 'ranger', 'sorcerer'];

await step('all 12 classes have features at level 1 and 20, and are well spread out', async () => {
  await p.goto(B);
  const data = await p.evaluate((slugs) => slugs.map((slug) => {
    const c = window.DND_DATA.classes.find((x) => x.slug === slug);
    const f = c.featuresByLevel || {};
    // Manche Klassen haben bei einzelnen Stufen (z.B. Barbar auf Stufe 10)
    // nur ein Unterklassen-Merkmal, kein Basisklassen-Merkmal, und beim
    // Paladin liegt das 20.-Stufe-Merkmal ausschliesslich im Eid (der
    // Unterklasse) - das ist korrektes 5e-Design, kein Fehler. Deshalb
    // zaehlt eine Stufe 20, sobald Basisklasse ODER irgendeine Unterklasse
    // sie hat.
    const anySub20 = (c.subclasses || []).some((s) => !!(s.featuresByLevel || {})[20]);
    return { slug, has1: !!f[1], has20: !!f[20] || anySub20, levelCount: Object.keys(f).length, subclasses: c.subclasses.length };
  }), ALL_CLASSES);
  for (const d of data) {
    if (!d.has1) throw new Error(d.slug + ' missing level 1');
    if (!d.has20) throw new Error(d.slug + ' missing level 20 (base or subclass)');
    // Der Magier hat legitim die wenigsten benannten Basisklassen-Merkmale
    // (meist nur ASI) - 9 Stufen ist fuer ihn bereits vollstaendig.
    if (d.levelCount < 8) throw new Error(d.slug + ' only has features at ' + d.levelCount + ' levels');
    if (d.subclasses < 2) throw new Error(d.slug + ' has only ' + d.subclasses + ' subclasses');
  }
});

await step('homebrew subclasses are marked isHomebrew and have their own textSource', async () => {
  const ok = await p.evaluate(() => {
    const fighter = window.DND_DATA.classes.find((c) => c.slug === 'fighter');
    const hb = fighter.subclasses.find((s) => s.slug === 'spellbreaker');
    return hb && hb.isHomebrew === true && hb.textSource === 'original';
  });
  if (!ok) throw new Error('homebrew subclass not marked correctly');
});

await step('data-enrich does not overwrite authored subclass descriptions', async () => {
  const desc = await p.evaluate(() => {
    const fighter = window.DND_DATA.classes.find((c) => c.slug === 'fighter');
    return fighter.subclasses.find((s) => s.slug === 'battle-master').description;
  });
  if (!/Krieg als Handwerk/.test(desc)) throw new Error('description was overwritten: ' + desc);
});

await step('data-enrich still generates descriptions for untouched subclasses (champion)', async () => {
  const desc = await p.evaluate(() => {
    const fighter = window.DND_DATA.classes.find((c) => c.slug === 'fighter');
    return fighter.subclasses.find((s) => s.slug === 'champion').description;
  });
  if (!/Spezialisierung für/.test(desc)) throw new Error('champion description looks wrong: ' + desc);
});

await step('class compendium page shows expanded stat grid and a features section', async () => {
  await p.goto(B + '#/compendium/classes/fighter');
  await p.waitForSelector('.stat-grid');
  const txt = await p.textContent('.page');
  if (!/Rettungswürfe/.test(txt)) throw new Error('missing Rettungswürfe field');
  if (!/Klassenmerkmale/.test(txt)) throw new Error('missing Klassenmerkmale section');
  const subclassLinks = await p.$$eval('.card-grid a.card', els => els.map(e => e.getAttribute('href')));
  if (!subclassLinks.some((h) => h === '#/compendium/classes/fighter/battle-master')) {
    throw new Error('battle-master subclass card not linked: ' + JSON.stringify(subclassLinks));
  }
});

await step('subclass route opens full text with leveled features', async () => {
  await p.goto(B + '#/compendium/classes/fighter/battle-master');
  await p.waitForSelector('.page h1');
  const h1 = await p.textContent('.page h1');
  if (!/Kampfmeister/.test(h1)) throw new Error('wrong title: ' + h1);
  const levels = await p.$$eval('.feature-level h5', els => els.map(e => e.textContent));
  if (!levels.some((l) => /3/.test(l))) throw new Error('no level-3 feature block: ' + JSON.stringify(levels));
});

await step('homebrew subclass route shows the Homebrew badge', async () => {
  await p.goto(B + '#/compendium/classes/fighter/spellbreaker');
  await p.waitForSelector('.page h1');
  const badge = await p.$('.page h1 .badge');
  if (!badge) throw new Error('no homebrew badge on spellbreaker page');
});

await step('unknown subclass route shows a not-found message, not a crash', async () => {
  await p.goto(B + '#/compendium/classes/fighter/does-not-exist');
  const txt = await p.textContent('.page');
  if (!/nicht gefunden/.test(txt)) throw new Error('unexpected content: ' + txt.slice(0, 120));
});

await step('the lookup column in the play screen finds a class feature by name', async () => {
  const CID = 'prb-char';
  const CHAR = {
    id: CID, name: 'PR-B-Test', className: 'fighter', subclass: 'champion', targetLevel: 3,
    race: 'human', background: 'soldier', abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 10 },
    inventory: [], knownSpellIds: [], notes: [], conditions: [],
    hp: { current: 20, max: 20, temp: 0 }, spellSlots: {}, asiChoices: {},
  };
  await p.goto(B);
  await p.evaluate((c) => { localStorage.setItem('dnd:characters', JSON.stringify([c])); localStorage.removeItem('dnd:playLayout'); }, CHAR);
  await p.goto(B + '#/characters/' + CID + '/play');
  await p.waitForSelector('#lookup-search', { timeout: 8000 });
  await p.fill('#lookup-search', 'Kampfmeister');
  await p.waitForTimeout(300);
  const txt = await p.evaluate(() => document.body.textContent);
  if (!/Kampfmeister/.test(txt)) throw new Error('lookup search did not surface the new subclass');
});

await b.close();
console.log('\nERRORS (' + errs.length + '):');
errs.forEach(e => console.log('  ' + e));
process.exit(errs.length ? 1 : 0);
