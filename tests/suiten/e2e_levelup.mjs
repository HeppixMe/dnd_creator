import { BASE, shot } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1500, height: 1000 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); } catch (e) { console.log('  FAIL ' + l + ' :: ' + e.message.split('\n')[0]); errs.push(l + ': ' + e.message.split('\n')[0]); } };

const CID = 'lu-char';
const seed = (extra = {}) => ({
  id: CID, name: 'Aufstiegsheld', className: 'fighter', subclass: 'champion', targetLevel: 3,
  race: 'human', background: 'soldier', alignment: '',
  abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 10 },
  inventory: [], knownSpellIds: [], notes: [], conditions: [],
  hp: { current: 28, max: 28, temp: 0 }, spellSlots: {}, asiChoices: {}, ...extra,
});
const load = () => p.evaluate(id => JSON.parse(localStorage.getItem('dnd:characters')).find(c => c.id === id), CID);
async function openPlay(c = seed()) {
  await p.goto(B);
  await p.evaluate(x => localStorage.setItem('dnd:characters', JSON.stringify([x])), c);
  await p.goto(B + '#/characters/' + CID + '/play');
  await p.waitForSelector('#levelup', { timeout: 8000 });
  await p.waitForTimeout(300);
}

await step('level-up button sits at the bottom of the sheet column', async () => {
  await openPlay();
  const txt = await p.textContent('#levelup');
  if (!/Stufenaufstieg auf 4/.test(txt)) throw new Error('button text=' + txt.trim());
  const inCol = await p.$eval('#levelup', el => !!el.closest('.play-sheet-col'));
  if (!inCol) throw new Error('button is not inside the sheet column');
});
await step('opens a dialog listing the class to level', async () => {
  await p.click('#levelup');
  await p.waitForSelector('.modal', { timeout: 4000 });
  const t = await p.textContent('.modal');
  if (!/Kämpfer/.test(t)) throw new Error('no class listed');
  if (!/Stufe 3 → 4/.test(t)) throw new Error('no level transition shown: ' + t.slice(0, 200));
});
await step('level 3→4 offers an ASI (fighter milestone)', async () => {
  const t = await p.textContent('.modal');
  if (!/Attributssteigerung/.test(t)) throw new Error('ASI section missing at level 4');
});
await step('applying without choosing an ASI is refused', async () => {
  await p.click('#lu-apply'); await p.waitForTimeout(200);
  const err = await p.textContent('#lu-err');
  if (!/Attributssteigerung/.test(err)) throw new Error('no validation error, got: ' + err);
  if (!await p.$('.modal')) throw new Error('dialog closed despite invalid input');
});
await step('average HP is the default and shows the right gain', async () => {
  const t = await p.textContent('.lu-hp');
  // Kämpfer d10 -> Mittelwert 6, KON 14+1(Mensch)=15 -> +2 => +8 TP
  if (!/\+8 TP/.test(t)) throw new Error('expected +8 TP, got: ' + t.replace(/\s+/g, ' '));
  if (!/neues Maximum 36/.test(t)) throw new Error('expected new max 36, got: ' + t.replace(/\s+/g, ' '));
});
await step('choosing +2 Stärke and applying levels the character', async () => {
  await p.selectOption('#lu-asi-single', 'strength');
  await p.waitForTimeout(200);
  await p.click('#lu-apply');
  await p.waitForTimeout(700);
  const c = await load();
  if (c.targetLevel !== 4) throw new Error('targetLevel=' + c.targetLevel);
  if (!c.classes || c.classes[0].level !== 4) throw new Error('classes=' + JSON.stringify(c.classes));
  if (c.asiChoices['fighter:4']?.strength !== 2) throw new Error('asiChoices=' + JSON.stringify(c.asiChoices));
  if (c.hp.max !== 36) throw new Error('hp.max=' + c.hp.max);
  if (c.hp.current !== 36) throw new Error('hp.current=' + c.hp.current);
});
await step('the ASI actually raises the derived Strength score', async () => {
  const sc = await p.evaluate(id => {
    const c = JSON.parse(localStorage.getItem('dnd:characters')).find(x => x.id === id);
    return window.DND_SHEET.derive(c).scores.strength;
  }, CID);
  if (sc !== 19) throw new Error('STR after +2 (16 base +1 human +2 ASI) should be 19, got ' + sc);
});
await step('rolling HP uses the roll instead of the average', async () => {
  await openPlay(seed({ targetLevel: 4, hp: { current: 30, max: 30, temp: 0 } }));
  await p.click('#levelup'); await p.waitForSelector('.modal');
  await p.check('input[name="lu-hp"][value="roll"]'); await p.waitForTimeout(250);
  await p.click('#lu-roll'); await p.waitForTimeout(250);
  const t = await p.textContent('.lu-hp');
  const m = t.match(/(\d+)<?\/?strong>?\s*gew/) || t.match(/(\d+)\s*gewürfelt/);
  const rolled = m ? Number(m[1]) : null;
  if (!rolled || rolled < 1 || rolled > 10) throw new Error('bad roll for d10: ' + t.replace(/\s+/g, ' '));
  const gain = t.match(/\+(\d+) TP/);
  if (!gain) throw new Error('no gain shown');
  if (Number(gain[1]) !== rolled + 2) throw new Error(`gain ${gain[1]} != roll ${rolled} + 2 CON`);
});
await step('applying a roll without rolling first is refused', async () => {
  await openPlay(seed({ targetLevel: 5, hp: { current: 40, max: 40, temp: 0 } }));
  await p.click('#levelup'); await p.waitForSelector('.modal');
  await p.check('input[name="lu-hp"][value="roll"]'); await p.waitForTimeout(250);
  await p.click('#lu-apply'); await p.waitForTimeout(200);
  const err = await p.textContent('#lu-err');
  if (!/würfle/i.test(err)) throw new Error('no roll validation: ' + err);
});
await step('subclass is required when the level reaches it', async () => {
  // Kämpfer erhält seine Unterklasse auf Stufe 3.
  await openPlay(seed({ targetLevel: 2, subclass: '', hp: { current: 20, max: 20, temp: 0 } }));
  await p.click('#levelup'); await p.waitForSelector('.modal');
  const t = await p.textContent('.modal');
  if (!/Unterklasse/.test(t)) throw new Error('no subclass section at level 3');
  await p.click('#lu-apply'); await p.waitForTimeout(200);
  const err = await p.textContent('#lu-err');
  if (!/Unterklasse/.test(err)) throw new Error('subclass not enforced: ' + err);
  await p.selectOption('#lu-subclass', { index: 1 });
  await p.click('#lu-apply'); await p.waitForTimeout(700);
  const c = await load();
  if (!c.classes[0].subclass) throw new Error('subclass not stored: ' + JSON.stringify(c.classes));
  if (c.subclass !== c.classes[0].subclass) throw new Error('mirror field not updated');
});
await step('multiclassing into a new class works', async () => {
  await openPlay(seed({ targetLevel: 4, subclass: 'champion', abilities: { str: 16, dex: 14, con: 14, int: 10, wis: 10, cha: 10 } }));
  await p.click('#levelup'); await p.waitForSelector('.modal');
  const hasMulti = await p.$('.lu-multi');
  if (!hasMulti) throw new Error('no multiclass section offered');
  await p.click('.lu-multi summary'); await p.waitForTimeout(200);
  const opts = await p.$$eval('.lu-multi input[name="lu-class"]', els => els.map(e => e.value));
  if (!opts.includes('rogue')) throw new Error('rogue not eligible with DEX 14+1: ' + JSON.stringify(opts));
  await p.check('.lu-multi input[value="rogue"]'); await p.waitForTimeout(300);
  // Der erste Schurkengrad bringt Fachkenntnis mit - die will gewaehlt werden,
  // sonst laesst sich die Stufe (zu Recht) nicht uebernehmen.
  // Nach jedem Haken zeichnet der Dialog neu - deshalb je Klick ein frischer
  // Locator statt eines Elementgriffs, der danach nicht mehr im Dokument ist.
  for (let i = 0; i < 2; i++) {
    await p.locator('.modal [data-lu-merkmal]').nth(i).check();
    await p.waitForTimeout(300);
  }
  await p.click('#lu-apply'); await p.waitForTimeout(700);
  const c = await load();
  if (c.classes.length !== 2) throw new Error('classes=' + JSON.stringify(c.classes));
  if (c.classes[1].classSlug !== 'rogue' || c.classes[1].level !== 1) throw new Error('bad new class: ' + JSON.stringify(c.classes));
  if (c.targetLevel !== 5) throw new Error('total level=' + c.targetLevel);
});
await step('level 20 disables the button', async () => {
  await openPlay(seed({ targetLevel: 20, subclass: 'champion', hp: { current: 100, max: 100, temp: 0 } }));
  const dis = await p.$eval('#levelup', el => el.disabled);
  if (!dis) throw new Error('button still enabled at level 20');
});
await step('cancel leaves the character untouched', async () => {
  await openPlay(seed({ targetLevel: 3, subclass: 'champion' }));
  const before = await load();
  await p.click('#levelup'); await p.waitForSelector('.modal');
  await p.click('#lu-cancel'); await p.waitForTimeout(300);
  if (await p.$('.modal')) throw new Error('dialog still open');
  const after = await load();
  if (JSON.stringify(before) !== JSON.stringify(after)) throw new Error('character changed on cancel');
});

await openPlay(seed({ targetLevel: 3 }));
await p.click('#levelup'); await p.waitForSelector('.modal'); await p.waitForTimeout(400);
await p.screenshot({ path: shot("levelup.png") });

await b.close();
console.log('\nERRORS (' + errs.length + '):');
errs.forEach(e => console.log('  ' + e));
process.exit(errs.length ? 1 : 0);
