import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1400, height: 950 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); } catch (e) { console.log('  FAIL ' + l + ' :: ' + e.message.split('\n')[0]); errs.push(l); } };

const CID = 'qty-char';
const CHAR = {
  id: CID, name: 'Pfeilheld', className: 'ranger', targetLevel: 3,
  race: 'human', background: 'soldier', abilities: { str: 12, dex: 16, con: 14, int: 10, wis: 12, cha: 8 },
  inventory: [{ id: 'arrows1', itemSlug: 'arrows', name: 'Pfeile', quantity: 20, equipped: false }],
  knownSpellIds: [], notes: [], conditions: [],
  hp: { current: 20, max: 20, temp: 0 }, spellSlots: {}, asiChoices: {},
};
await p.goto(B);
await p.evaluate((c) => { localStorage.setItem('dnd:characters', JSON.stringify([c])); localStorage.removeItem('dnd:playLayout'); }, CHAR);
await p.goto(B + '#/characters/' + CID + '/play');
await p.waitForSelector('.qty-stepper', { timeout: 8000 });

await step('minus button decrements quantity', async () => {
  await p.click('[data-qty-dec]');
  const v = await p.$eval('.qty', el => el.value);
  if (v !== '19') throw new Error('qty=' + v);
});
await step('plus button increments quantity', async () => {
  await p.click('[data-qty-inc]');
  await p.click('[data-qty-inc]');
  const v = await p.$eval('.qty', el => el.value);
  if (v !== '21') throw new Error('qty=' + v);
});
await step('minus never goes below 1', async () => {
  for (let i = 0; i < 25; i++) await p.click('[data-qty-dec]');
  const v = await p.$eval('.qty', el => el.value);
  if (v !== '1') throw new Error('qty=' + v);
});
await step('change survives reload', async () => {
  await p.reload();
  await p.waitForSelector('.qty-stepper');
  const v = await p.$eval('.qty', el => el.value);
  if (v !== '1') throw new Error('qty after reload=' + v);
});

await b.close();
console.log('\nERRORS (' + errs.length + '):');
errs.forEach(e => console.log('  ' + e));
process.exit(errs.length ? 1 : 0);
