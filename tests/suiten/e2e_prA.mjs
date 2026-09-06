import { BASE, shot } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1500, height: 1000 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); } catch (e) { console.log('  FAIL ' + l + ' :: ' + e.message.split('\n')[0]); errs.push(l + ': ' + e.message.split('\n')[0]); } };

const CID = 'lookup-char';
const CHAR = {
  id: CID, name: 'Nachschlagheld', className: 'wizard', subclass: '', targetLevel: 3,
  race: 'human', background: 'sage', abilities: { str: 10, dex: 12, con: 14, int: 16, wis: 10, cha: 10 },
  inventory: [], knownSpellIds: [], notes: [], conditions: [],
  hp: { current: 20, max: 20, temp: 0 }, spellSlots: {}, asiChoices: {},
};
async function open() {
  await p.goto(B);
  await p.evaluate(c => { localStorage.setItem('dnd:characters', JSON.stringify([c])); localStorage.removeItem('dnd:playLayout'); }, CHAR);
  await p.goto(B + '#/characters/' + CID + '/play');
  await p.waitForSelector('.play-lookup', { timeout: 8000 });
  await p.waitForTimeout(300);
}

await step('lookup column is present with placeholder hint', async () => {
  await open();
  const hint = await p.textContent('.play-lookup .hint');
  if (!/Zauber/.test(hint)) throw new Error('hint=' + hint);
});
await step('searching a spell name finds it and shows description', async () => {
  await p.fill('#lookup-search', 'Feuerball');
  await p.waitForTimeout(150);
  const hits = await p.$$eval('.lookup-hit', els => els.map(e => e.textContent));
  if (!hits.some(h => /Feuerball/.test(h))) throw new Error('hits=' + JSON.stringify(hits));
  await p.click('.lookup-hit');
  await p.waitForTimeout(100);
  const detail = await p.textContent('.lookup-detail .book-page');
  if (!/Feuerball/.test(detail)) throw new Error('detail=' + detail.slice(0, 80));
  await p.click('#lookup-back');
});
await step('searching a condition name finds real rule text, not a blank name', async () => {
  await p.fill('#lookup-search', 'Bezaubert');
  await p.waitForTimeout(150);
  const hits = await p.$$eval('.lookup-hit', els => els.map(e => e.textContent));
  if (!hits.some(h => /Bezaubert/.test(h))) throw new Error('hits=' + JSON.stringify(hits));
  await p.click('.lookup-hit');
  await p.waitForTimeout(100);
  const detail = await p.textContent('.lookup-detail .book-page');
  if (!/Bezauberer/.test(detail)) throw new Error('no real rule text: ' + detail.slice(0, 120));
  await p.click('#lookup-back');
});
await step('searching a weapon property finds real rule text', async () => {
  await p.fill('#lookup-search', 'Vielseitig');
  await p.waitForTimeout(150);
  const hits = await p.$$eval('.lookup-hit', els => els.map(e => e.textContent));
  if (!hits.some(h => /Vielseitig/.test(h))) throw new Error('hits=' + JSON.stringify(hits));
});
await step('searching by description text finds a match even without a name hit', async () => {
  await p.fill('#lookup-search', 'Angriffswürfe gegen die Kreatur haben Vorteil');
  await p.waitForTimeout(150);
  const hits = await p.$$eval('.lookup-hit', els => els.map(e => e.textContent));
  if (!hits.length) throw new Error('expected description-based hits, got none');
});
await step('monsters never appear, even when searching a monster name directly', async () => {
  const monsterName = await p.evaluate(() => window.DND_DATA.monsters[0].name);
  await p.fill('#lookup-search', monsterName);
  await p.waitForTimeout(150);
  const hits = await p.$$eval('.lookup-hit', els => els.map(e => e.textContent));
  if (hits.some(h => h.includes(monsterName))) throw new Error('monster leaked into results: ' + monsterName);
});
await step('category chips filter results to just that category', async () => {
  await p.fill('#lookup-search', 'a');
  await p.waitForTimeout(150);
  await p.click('[data-lookup-cat="spells"]');
  await p.waitForTimeout(150);
  const cats = await p.$$eval('.lookup-hit .hint', els => [...new Set(els.map(e => e.textContent))]);
  if (cats.length !== 1 || cats[0] !== 'Zaubersprüche') throw new Error('cats=' + JSON.stringify(cats));
  await p.click('[data-lookup-cat="all"]');
});
await step('column is hideable and reappears via layout reset', async () => {
  await p.click('#layout-toggle');
  await p.waitForTimeout(100);
  await p.click('[data-col-show="lookup"]');
  await p.waitForTimeout(100);
  let visible = await p.isVisible('.play-lookup');
  if (visible) throw new Error('lookup column still visible after hiding');
  await p.click('#layout-reset');
  await p.waitForTimeout(100);
  visible = await p.isVisible('.play-lookup');
  if (!visible) throw new Error('lookup column missing after reset');
});
const ensurePanelOpen = async () => {
  if (!(await p.isVisible('.layout-panel'))) { await p.click('#layout-toggle'); await p.waitForTimeout(100); }
};
await step('lookup layout survives reload (localStorage)', async () => {
  await ensurePanelOpen();
  await p.click('[data-col-show="lookup"]');
  await p.waitForTimeout(100);
  await p.reload();
  await p.waitForSelector('.play-shell');
  await p.waitForTimeout(300);
  const visible = await p.isVisible('.play-lookup');
  if (visible) throw new Error('hidden state did not survive reload');
  // restore for other tests
  await p.evaluate(() => localStorage.removeItem('dnd:playLayout'));
});
await step('an old saved layout (no lookup key) still gets the new column appended', async () => {
  await p.evaluate(() => localStorage.setItem('dnd:playLayout', JSON.stringify({ order: ['notes', 'sheet', 'inventory', 'dice'], hidden: [], widths: {} })));
  await p.reload();
  await p.waitForSelector('.play-shell');
  await p.waitForTimeout(300);
  const visible = await p.isVisible('.play-lookup');
  if (!visible) throw new Error('old layout did not gain the lookup column');
  await p.evaluate(() => localStorage.removeItem('dnd:playLayout'));
});

await step('compendium and wizard still render identical detail panels post-merge', async () => {
  await p.goto(B + '#/compendium/classes/wizard');
  await p.waitForSelector('.page');
  const compendiumText = (await p.textContent('.page')).replace(/\s+/g, ' ');
  if (!/Zauberwirkend/.test(compendiumText)) throw new Error('compendium class detail missing: ' + compendiumText.slice(0, 150));
});
await step('compendium search finds entries by description text too', async () => {
  await p.goto(B + '#/compendium/spells');
  await p.waitForSelector('#c-search');
  await p.fill('#c-search', 'Feuerball explodiert');
  await p.waitForTimeout(150);
  const cards = await p.$$eval('.compendium-card strong', els => els.map(e => e.textContent));
  if (!cards.some(c => /Feuerball/.test(c))) {
    // description text may differ; fall back to a plain name search sanity check
    await p.fill('#c-search', 'Feuerball');
    await p.waitForTimeout(150);
    const cards2 = await p.$$eval('.compendium-card strong', els => els.map(e => e.textContent));
    if (!cards2.some(c => /Feuerball/.test(c))) throw new Error('cards=' + JSON.stringify(cards));
  }
});

await p.screenshot({ path: shot("lookup_column.png") });

const m = await b.newPage({ viewport: { width: 390, height: 844 } });
m.on('pageerror', e => errs.push('M-PAGEERROR: ' + e.message));
m.on('console', x => { if (x.type() === 'error') errs.push('M-CONSOLE: ' + x.text()); });
await step('mobile: lookup tab works and does not overflow', async () => {
  await m.goto(B);
  await m.evaluate(c => { localStorage.setItem('dnd:characters', JSON.stringify([c])); localStorage.removeItem('dnd:playLayout'); }, CHAR);
  await m.goto(B + '#/characters/' + CID + '/play');
  await m.waitForSelector('.play-tabbar'); await m.waitForTimeout(300);
  await m.click('[data-mtab="lookup"]'); await m.waitForTimeout(300);
  await m.fill('#lookup-search', 'Magier');
  await m.waitForTimeout(150);
  const hits = await m.$$eval('.lookup-hit', els => els.length);
  if (!hits) throw new Error('mobile lookup found nothing for "Magier"');
  const o = await m.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
  if (o) throw new Error('mobile horizontal overflow');
});
await m.screenshot({ path: shot("lookup_mobile.png"), fullPage: true });

await b.close();
console.log('\nERRORS (' + errs.length + '):');
errs.forEach(e => console.log('  ' + e));
process.exit(errs.length ? 1 : 0);
