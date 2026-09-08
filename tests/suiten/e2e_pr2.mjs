import { BASE, shot, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";
const b = await chromium.launch(BROWSER);
const p = await b.newPage({ viewport: { width: 1500, height: 1000 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); } catch (e) { console.log('  FAIL ' + l + ' :: ' + e.message.split('\n')[0]); errs.push(l + ': ' + e.message.split('\n')[0]); } };

const CID = 'pr2-char';
const seed = (extra = {}) => ({
  id: CID, name: 'Traglast Held', className: 'fighter', subclass: '', targetLevel: 3,
  race: 'human', background: 'soldier', alignment: '',
  abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 10 },
  inventory: [], knownSpellIds: [], notes: [], conditions: [],
  hp: { current: 28, max: 28, temp: 0 }, spellSlots: {}, asiChoices: {}, ...extra,
});

await p.goto(B);
await p.evaluate(c => localStorage.setItem('dnd:characters', JSON.stringify([c])), seed());
await p.goto(B + '#/characters/' + CID + '/play');
await p.waitForSelector('.play-bar', { timeout: 8000 });
await p.waitForTimeout(600);

await step('PDF button removed from play screen', async () => {
  if (await p.$('#dl-pdf2')) throw new Error('#dl-pdf2 still present');
});
// Die Zustaende sassen einmal als Chip-Reihe in der Kopfleiste des
// Spielen-Bildschirms; entfernt wurde damals genau das - eine Reihe quer
// ueber den Kopf, mitten im Spiel, aus blossen Namen ohne Regeltext. Seit
// v1.7.0 stehen sie wieder zur Wahl, aber in der Spalte "Werte", mit den
// Regeltexten dahinter und einem Sprung ins Nachschlagen. Die Pruefung haelt
// deshalb fest, was gemeint war: keine Zustaende in der Kopfleiste.
await step('no condition chips in the play bar', async () => {
  if (await p.$('.play-bar [data-cond]')) throw new Error('condition chips back in the header');
  if (await p.$('.cond-row, .condition-chip')) throw new Error('the old chip row is back');
  if (!(await p.$('.play-resources [data-cond]'))) throw new Error('conditions missing from the Werte column');
});
await step('inventory column exists with its own tab', async () => {
  if (!await p.$('.play-col[data-col="inventory"]')) throw new Error('no inventory column');
  if (!await p.$('[data-mtab="inventory"]')) throw new Error('no inventory tab in tabbar');
});
await step('carry bar shows 0,0 kg of 127,5 kg (STR 16 +1 human = 17)', async () => {
  const t = await p.textContent('.carry-value');
  if (!t.includes('0,0 kg') || !t.includes('127,5 kg')) throw new Error('carry-value=' + t.replace(/\s+/g, ' '));
});
await step('adding chain mail updates the carried weight', async () => {
  await p.fill('.play-inventory .inv-search', 'Kettenpanzer');
  await p.waitForTimeout(300);
  await p.click('.play-inventory [data-add]');
  await p.waitForTimeout(400);
  const t = await p.textContent('.play-inventory .carry-value');
  if (!/24,8 kg/.test(t)) throw new Error('expected 24,8 kg carried, got: ' + t.replace(/\s+/g, ' '));
});
await step('per-item weight is listed', async () => {
  const w = await p.textContent('.play-inventory .inv-weight');
  if (!/24,8 kg/.test(w)) throw new Error('item weight=' + w);
});
await step('quantity multiplies the weight', async () => {
  await p.fill('.play-inventory [data-qty]', '3');
  await p.dispatchEvent('.play-inventory [data-qty]', 'change');
  await p.waitForTimeout(400);
  const t = await p.textContent('.play-inventory .carry-value');
  if (!/74,4 kg/.test(t)) throw new Error('expected 74,4 kg, got: ' + t.replace(/\s+/g, ' '));
});
await step('crossing the encumbered threshold warns', async () => {
  const cls = await p.$eval('.play-inventory .carry-fill', el => el.className);
  if (!/heavy|over/.test(cls)) throw new Error('fill class=' + cls + ' (74,4kg > 42,5kg should be encumbered)');
  const t = await p.textContent('.play-inventory .carry-head');
  if (!/belastet/.test(t)) throw new Error('no warning text: ' + t.replace(/\s+/g, ' '));
});
await step('heavily encumbered state is reached and flagged', async () => {
  await p.fill('.play-inventory [data-qty]', '5');
  await p.dispatchEvent('.play-inventory [data-qty]', 'change');
  await p.waitForTimeout(400);
  const cls = await p.$eval('.play-inventory .carry-fill', el => el.className);
  if (!/over/.test(cls)) throw new Error('fill class=' + cls + ' (124kg > 85kg should be over)');
});
await step('weight survives a reload (persisted)', async () => {
  await p.reload(); await p.waitForSelector('.carry-value'); await p.waitForTimeout(500);
  const t = await p.textContent('.play-inventory .carry-value');
  if (!/124,0 kg/.test(t)) throw new Error('after reload: ' + t.replace(/\s+/g, ' '));
});
await step('standalone inventory page shows the same panel', async () => {
  await p.goto(B + '#/characters/' + CID + '/inventory');
  await p.waitForSelector('.carry-value'); await p.waitForTimeout(300);
  const t = await p.textContent('.carry-value');
  if (!/124,0 kg/.test(t)) throw new Error('standalone: ' + t.replace(/\s+/g, ' '));
  if (!await p.$('.equip-list')) throw new Error('no equip list on standalone page');
});
await step('unknown item slugs count as 0 kg, not NaN', async () => {
  await p.evaluate(c => localStorage.setItem('dnd:characters', JSON.stringify([c])),
    seed({ inventory: [{ id: 'a', itemSlug: 'total-nonsense-slug', name: 'Unbekannt', quantity: 2, equipped: false }] }));
  await p.reload();
  await p.waitForSelector('.carry-value'); await p.waitForTimeout(300);
  const t = await p.textContent('.carry-value');
  if (/NaN/.test(t)) throw new Error('NaN in carry value: ' + t);
  if (!/0,0 kg/.test(t)) throw new Error('expected 0,0 kg, got ' + t.replace(/\s+/g, ' '));
});
await step('search keeps focus while typing', async () => {
  await p.click('.inv-search');
  await p.type('.inv-search', 'Seil', { delay: 60 });
  const active = await p.evaluate(() => document.activeElement?.className);
  if (!/inv-search/.test(active || '')) throw new Error('focus lost, active=' + active);
  const val = await p.inputValue('.inv-search');
  if (val !== 'Seil') throw new Error('typed value mangled: ' + val);
});
await step('tiny race halves carry capacity', async () => {
  await p.evaluate(c => localStorage.setItem('dnd:characters', JSON.stringify([c])),
    seed({ race: 'homebrew-fairy', inventory: [] }));
  await p.reload();
  await p.waitForSelector('.carry-value'); await p.waitForTimeout(300);
  const t = await p.textContent('.carry-value');
  // Fee ist winzig und gibt keinen STR-Bonus: 16 * 7,5 * 0,5 = 60 kg.
  if (!/60,0 kg/.test(t)) throw new Error('tiny capacity=' + t.replace(/\s+/g, ' '));
});

await p.goto(B + '#/characters/' + CID + '/play');
await p.waitForSelector('.play-bar'); await p.waitForTimeout(900);
await p.screenshot({ path: shot("pr2_play.png") });

const m = await b.newPage({ viewport: { width: 390, height: 844 } });
m.on('pageerror', e => errs.push('M-PAGEERROR: ' + e.message));
m.on('console', x => { if (x.type() === 'error') errs.push('M-CONSOLE: ' + x.text()); });
await step('mobile: inventory tab switches to the inventory column', async () => {
  await m.goto(B);
  await m.evaluate(c => localStorage.setItem('dnd:characters', JSON.stringify([c])), seed());
  await m.goto(B + '#/characters/' + CID + '/play');
  await m.waitForSelector('.play-tabbar'); await m.waitForTimeout(500);
  await m.click('[data-mtab="inventory"]'); await m.waitForTimeout(400);
  if (!await m.isVisible('.play-col[data-col="inventory"]')) throw new Error('inventory column not shown');
  const o = await m.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
  if (o) throw new Error('mobile horizontal overflow');
});
await m.screenshot({ path: shot("pr2_mobile.png"), fullPage: true });

await b.close();
console.log('\nERRORS (' + errs.length + '):');
errs.forEach(e => console.log('  ' + e));
process.exit(errs.length ? 1 : 0);
