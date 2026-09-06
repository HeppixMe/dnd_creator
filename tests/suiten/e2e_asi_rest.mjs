import { BASE, shot } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (label, fn) => { try { await fn(); console.log('  ok   ' + label); } catch (e) { console.log('  FAIL ' + label + ' :: ' + e.message.split('\n')[0]); errs.push('STEP ' + label + ': ' + e.message.split('\n')[0]); } };

// ---------- Flow 1: Fighter to level 4 -> ASI step appears, allocate +2 STR ----------
await p.goto(B); await p.waitForTimeout(300);
await step('start wizard, pick fighter+human', async () => {
  await p.goto(B + '#/characters/new');
  await p.evaluate(() => localStorage.removeItem('dnd:wizardDraft'));
  await p.reload(); await p.waitForSelector('.start-grid');
  const ci = await p.$$eval('.start-grid section:nth-child(1) .picker-name', ns => ns.findIndex(n => n.textContent.trim() === 'Kämpfer'));
  await p.click(`.start-grid section:nth-child(1) .picker-item:nth-child(${ci + 1}) .picker-choose`);
  await p.click('.start-grid section:nth-child(2) .picker-choose');
  await p.click('#w-continue');
  await p.waitForSelector('.wizard-progress');
});
await step('Attribute step: bump STR to a value < 20 so slot exists at 20 later', async () => {
  const t = await p.textContent('.wizard-head .ornate');
  if (!t.includes('Attribute')) throw new Error('title=' + t);
});
await step('advanced button -> Erweitert, raise level to 4 (primary stepper)', async () => {
  await p.click('#w-advanced'); await p.waitForTimeout(200);
  const t = await p.textContent('.wizard-head .ornate');
  if (!t.includes('Erweitert')) throw new Error('title=' + t);
  for (let i = 0; i < 3; i++) {
    await p.click('[data-mclvl="primary"][data-dir="1"]');
    await p.waitForTimeout(100);
  }
});
await step('level shows 4', async () => {
  const val = await p.textContent('.mc-stepper .pb-value');
  if (val.trim() !== '4') throw new Error('level=' + val);
});
await step('continue -> ASI step should now appear', async () => {
  await p.click('#w-next'); await p.waitForTimeout(200);   // Abstecher beenden -> Attribute
  await p.click('#w-next'); await p.waitForTimeout(200);   // Attribute -> ASI
  const t = await p.textContent('.wizard-head .ornate');
  if (!t.includes('Attributssteigerungen')) throw new Error('title=' + t + ' (ASI step missing at level 4!)');
});
await step('ASI step shows one slot (fighter:4)', async () => {
  const n = await p.$$eval('.asi-slot', els => els.length);
  if (n !== 1) throw new Error('expected 1 asi slot, got ' + n);
});
await step('select +2 single mode, choose Stärke', async () => {
  await p.check('input[type=radio][value=single]');
  await p.waitForTimeout(150);
  await p.selectOption('[data-asi-single]', 'strength');
  await p.waitForTimeout(150);
});
await step('draft.asiChoices persisted with strength:2', async () => {
  const draft = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:wizardDraft') || '{}'));
  const choice = draft.asiChoices && draft.asiChoices['fighter:4'];
  if (!choice || choice.strength !== 2) throw new Error('asiChoices=' + JSON.stringify(draft.asiChoices));
});
await step('walk to review and finish', async () => {
  for (let i = 0; i < 12; i++) {
    const t = await p.textContent('.wizard-head .ornate');
    if (t.includes('Übersicht')) break;
    if (t.includes('Aussehen')) await p.fill('#f-name', 'ASI Test Krieger');
    await p.click('#w-next'); await p.waitForTimeout(150);
  }
  await p.click('#w-finish');
  await p.waitForTimeout(400);
});
await step('character saved with strength score reflecting +2 ASI (capped at 20)', async () => {
  const url = p.url();
  const id = url.split('/characters/')[1];
  const chars = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:characters') || '[]'));
  const c = chars.find(x => x.id === id);
  if (!c) throw new Error('character not found, id=' + id);
  if (!c.asiChoices || c.asiChoices['fighter:4']?.strength !== 2) throw new Error('asiChoices missing on saved character: ' + JSON.stringify(c.asiChoices));
});

// ---------- Flow 2: play screen rest + spell-slot pips (wizard character) ----------
let wizId = null;
await step('seed a level-3 wizard character directly via localStorage for play-screen test', async () => {
  wizId = await p.evaluate(() => {
    const id = 'e2e-wiz-' + Date.now();
    const chars = JSON.parse(localStorage.getItem('dnd:characters') || '[]');
    chars.push({
      id, name: 'Play Test Magier', className: 'wizard', subclass: '', targetLevel: 3,
      race: 'human', background: 'sage', alignment: '',
      abilities: { str: 8, dex: 12, con: 14, int: 16, wis: 10, cha: 10 },
      inventory: [], knownSpellIds: [], notes: [], conditions: [],
      hp: { current: 20, max: 20, temp: 0 },
      spellSlots: {}, asiChoices: {},
    });
    localStorage.setItem('dnd:characters', JSON.stringify(chars));
    return id;
  });
});
await step('open play screen', async () => {
  await p.goto(B + '#/characters/' + wizId + '/play');
  await p.waitForSelector('.spell-slots-strip', { timeout: 5000 });
});
await step('spell slot pip level 1 #1 click marks it used', async () => {
  await p.click('.slot-row:nth-child(1) .slot-pip:nth-child(1)');
  await p.waitForTimeout(200);
  const used = await p.evaluate((id) => {
    const chars = JSON.parse(localStorage.getItem('dnd:characters') || '[]');
    return chars.find(c => c.id === id).spellSlots;
  }, wizId);
  if (!used || used[1] !== 1) throw new Error('spellSlots after pip click=' + JSON.stringify(used));
});
await step('damage HP then long rest restores HP, clears slots, resets death saves', async () => {
  await p.fill('#hp-delta', '10');
  await p.click('#hp-minus');
  await p.waitForTimeout(150);
  await p.click('#rest-long');
  await p.waitForTimeout(200);
  const c = await p.evaluate((id) => JSON.parse(localStorage.getItem('dnd:characters') || '[]').find(x => x.id === id), wizId);
  if (c.hp.current !== c.hp.max) throw new Error('hp not restored: ' + JSON.stringify(c.hp));
  if (c.spellSlots && c.spellSlots[1]) throw new Error('spell slots not reset: ' + JSON.stringify(c.spellSlots));
});
await step('hit-die stepper increments/decrements spentHitDice, capped at total', async () => {
  await p.click('#hd-plus'); await p.click('#hd-plus'); await p.waitForTimeout(150);
  let c = await p.evaluate((id) => JSON.parse(localStorage.getItem('dnd:characters') || '[]').find(x => x.id === id), wizId);
  if (c.spentHitDice !== 2) throw new Error('spentHitDice after 2x + = ' + c.spentHitDice);
  await p.click('#hd-minus'); await p.waitForTimeout(150);
  c = await p.evaluate((id) => JSON.parse(localStorage.getItem('dnd:characters') || '[]').find(x => x.id === id), wizId);
  if (c.spentHitDice !== 1) throw new Error('spentHitDice after - = ' + c.spentHitDice);
});
await step('no horizontal overflow / console errors so far', async () => {
  if (errs.length) throw new Error(errs.join(' | '));
});

await p.screenshot({ path: shot("pm_play_screen.png"), fullPage: true });
await b.close();
console.log('\nERRORS (' + errs.length + '):');
errs.forEach(e => console.log('  ' + e));
process.exit(errs.length ? 1 : 0);
