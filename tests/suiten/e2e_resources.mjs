import { BASE, shot } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); } catch (e) { console.log('  FAIL ' + l + ' :: ' + e.message.split('\n')[0]); errs.push(l + ': ' + e.message.split('\n')[0]); } };

const CID = 'res-char';
const CHAR = {
  id: CID, name: 'Goldhelm', className: 'wizard', subclass: 'evocation', targetLevel: 5,
  race: 'human', background: 'sage', abilities: { str: 10, dex: 12, con: 14, int: 16, wis: 10, cha: 10 },
  inventory: [], knownSpellIds: [], notes: [], conditions: [],
  hp: { current: 20, max: 28, temp: 0 }, spellSlots: {}, asiChoices: {},
  currency: { cp: 5, sp: 4, ep: 0, gp: 27, pp: 1 },
};
async function open() {
  await p.goto(B);
  await p.evaluate(c => { localStorage.setItem('dnd:characters', JSON.stringify([c])); localStorage.removeItem('dnd:playLayout'); }, CHAR);
  await p.goto(B + '#/characters/' + CID + '/play');
  await p.waitForSelector('.play-layout');
  await p.waitForTimeout(400);
}

await step('the play screen has a Werte column', async () => {
  await open();
  const col = await p.$('.play-col[data-col="resources"]');
  if (!col) throw new Error('no resources column');
  const t = await p.textContent('.play-col[data-col="resources"]');
  for (const want of ['Trefferpunkte', 'Geld', 'Rasten']) {
    if (!t.includes(want)) throw new Error('missing section: ' + want);
  }
});

await step('the character\'s gold is actually shown (was missing entirely)', async () => {
  const gp = await p.$eval('[data-coin="gp"]', el => el.value);
  if (gp !== '27') throw new Error('gp input shows ' + gp);
  const t = await p.textContent('.play-col[data-col="resources"]');
  // 27 gp + 4 sp + 5 cp + 1 pp = 27 + 0.4 + 0.05 + 10 = 37.45
  if (!/37[.,]45/.test(t)) throw new Error('total gold wrong: ' + t.replace(/\s+/g, ' ').slice(0, 200));
});

await step('editing gold persists', async () => {
  await p.fill('[data-coin="gp"]', '99');
  await p.locator('[data-coin="gp"]').blur();
  await p.waitForTimeout(300);
  const stored = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:characters'))[0].currency.gp);
  if (stored !== 99) throw new Error('stored gp=' + stored);
  await p.reload();
  await p.waitForSelector('.play-col[data-col="resources"]');
  const gp = await p.$eval('[data-coin="gp"]', el => el.value);
  if (gp !== '99') throw new Error('after reload gp=' + gp);
});

await step('HP, temp HP, hit dice and spell slots all live in the Werte column', async () => {
  for (const sel of ['#hp-minus', '#hp-plus', '#hp-temp', '#hd-plus', '#rest-long', '.slot-pip']) {
    const inRes = await p.$eval(sel, el => !!el.closest('.play-col[data-col="resources"]')).catch(() => false);
    if (!inRes) throw new Error(sel + ' is not inside the resources column');
  }
});

await step('temp HP is editable and applied before real damage', async () => {
  await p.fill('#hp-temp', '5');
  await p.locator('#hp-temp').blur();
  await p.waitForTimeout(300);
  const before = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:characters'))[0].hp);
  if (before.temp !== 5) throw new Error('temp not stored: ' + JSON.stringify(before));
  await p.fill('#hp-delta', '3');
  await p.click('#hp-minus');
  await p.waitForTimeout(300);
  const after = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:characters'))[0].hp);
  if (after.temp !== 2 || after.current !== before.current) {
    throw new Error(`damage should eat temp first: ${JSON.stringify(before)} -> ${JSON.stringify(after)}`);
  }
});

await step('"Anpassen" button appears under Ansicht', async () => {
  await open();
  if (await p.$('#layout-arrange')) throw new Error('arrange button visible before opening Ansicht');
  await p.click('#layout-toggle');
  await p.waitForTimeout(250);
  const btn = await p.$('#layout-arrange');
  if (!btn) throw new Error('no Anpassen button in the Ansicht panel');
  if (!/Anpassen/.test(await btn.textContent())) throw new Error('wrong label');
});

await step('arrange mode shows drag grips on every column', async () => {
  await p.click('#layout-arrange');
  await p.waitForTimeout(300);
  const grips = await p.$$eval('[data-grip]', els => els.map(e => e.dataset.grip).sort());
  const want = ['dice', 'inventory', 'lookup', 'notes', 'resources', 'sheet'];
  if (grips.join(',') !== want.join(',')) throw new Error('grips=' + grips.join(','));
});

await step('dragging one column onto the middle of another stacks them vertically', async () => {
  const src = await p.$('[data-grip="dice"]');
  const sb = await src.boundingBox();
  const tgtEl = await p.$('.play-col[data-col="notes"]');
  const tb = await tgtEl.boundingBox();
  await p.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2);
  await p.mouse.down();
  // Mitte der Zielspalte, untere Hälfte -> darunter stapeln
  await p.mouse.move(tb.x + tb.width / 2, tb.y + tb.height * 0.7, { steps: 10 });
  await p.waitForTimeout(150);
  const hintVisible = await p.$eval('#drop-hint', el => !el.hidden).catch(() => false);
  if (!hintVisible) throw new Error('no drop indicator while dragging');
  await p.mouse.up();
  await p.waitForTimeout(400);
  const stacks = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:playLayout')).stacks);
  const stacked = stacks.find(s => s.length > 1);
  if (!stacked) throw new Error('nothing got stacked: ' + JSON.stringify(stacks));
  if (!(stacked.includes('notes') && stacked.includes('dice'))) throw new Error('wrong stack: ' + JSON.stringify(stacked));
  if (stacked.indexOf('dice') !== stacked.indexOf('notes') + 1) throw new Error('dice should be below notes: ' + JSON.stringify(stacked));
});

await step('a vertical stack really renders two rows in one grid column', async () => {
  const placed = await p.evaluate(() => {
    const g = (k) => {
      const el = document.querySelector(`.play-col[data-col="${k}"]`);
      const cs = getComputedStyle(el);
      return { col: cs.gridColumnStart, row: cs.gridRowStart, rowEnd: cs.gridRowEnd };
    };
    return { notes: g('notes'), dice: g('dice') };
  });
  if (placed.notes.col !== placed.dice.col) throw new Error('stacked columns are not in the same grid column: ' + JSON.stringify(placed));
  if (placed.notes.row === placed.dice.row) throw new Error('stacked columns share a row: ' + JSON.stringify(placed));
});

await step('the stacked layout survives a reload', async () => {
  const before = await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('dnd:playLayout')).stacks));
  await p.reload();
  await p.waitForSelector('.play-layout');
  const after = await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('dnd:playLayout')).stacks));
  if (before !== after) throw new Error(`${before} -> ${after}`);
});

await step('dragging to a column edge splits it back into its own column', async () => {
  await p.click('#layout-toggle'); await p.waitForTimeout(200);
  await p.click('#layout-arrange'); await p.waitForTimeout(300);
  const src = await p.$('[data-grip="dice"]');
  const sb = await src.boundingBox();
  const tgtEl = await p.$('.play-col[data-col="lookup"]');
  const tb = await tgtEl.boundingBox();
  await p.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2);
  await p.mouse.down();
  await p.mouse.move(tb.x + tb.width - 8, tb.y + tb.height / 2, { steps: 10 });
  await p.mouse.up();
  await p.waitForTimeout(400);
  const stacks = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:playLayout')).stacks);
  const diceStack = stacks.find(s => s.includes('dice'));
  if (diceStack.length !== 1) throw new Error('dice did not become its own column: ' + JSON.stringify(stacks));
});

await step('an old flat {order} layout still loads (migrated to stacks)', async () => {
  await p.evaluate(() => {
    localStorage.setItem('dnd:playLayout', JSON.stringify({
      order: ['dice', 'sheet', 'notes', 'inventory', 'lookup'], hidden: ['lookup'], widths: { dice: 20 },
    }));
  });
  await p.reload();
  await p.waitForSelector('.play-layout');
  const l = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:playLayout')));
  const cols = await p.$$eval('.play-col', els => els.map(e => e.dataset.col));
  if (!cols.includes('resources')) throw new Error('new resources column was swallowed by the old layout');
  const lookupHidden = await p.$eval('.play-col[data-col="lookup"]', el => el.style.display === 'none');
  if (!lookupHidden) throw new Error('hidden flag from the old layout was lost');
});

await step('reset restores the default layout', async () => {
  await p.click('#layout-toggle'); await p.waitForTimeout(200);
  await p.click('#layout-reset'); await p.waitForTimeout(300);
  const stacks = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:playLayout')).stacks);
  // Standard: fuenf Spuren, "Werte" unter den Notizen gestapelt.
  if (JSON.stringify(stacks) !== JSON.stringify([['notes','resources'],['sheet'],['inventory'],['lookup'],['dice']]))
    throw new Error('unexpected default after reset: ' + JSON.stringify(stacks));
});

await step('no horizontal overflow', async () => {
  const o = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
  if (o) throw new Error('page overflows');
});

await p.screenshot({ path: shot("resources.png") });

const m = await b.newPage({ viewport: { width: 390, height: 844 } });
m.on('pageerror', e => errs.push('M-PAGEERROR: ' + e.message));
await step('mobile: Werte has its own tab and does not overflow', async () => {
  await m.goto(B);
  await m.evaluate(c => { localStorage.setItem('dnd:characters', JSON.stringify([c])); localStorage.removeItem('dnd:playLayout'); }, CHAR);
  await m.goto(B + '#/characters/' + CID + '/play');
  await m.waitForSelector('.play-tabbar'); await m.waitForTimeout(400);
  const tab = await m.$('[data-mtab="resources"]');
  if (!tab) throw new Error('no Werte tab on mobile');
  await tab.click(); await m.waitForTimeout(300);
  const vis = await m.$eval('.play-col[data-col="resources"]', el => getComputedStyle(el).display !== 'none');
  if (!vis) throw new Error('Werte column not shown after tapping its tab');
  const gp = await m.$eval('[data-coin="gp"]', el => el.value);
  if (gp !== '27') throw new Error('mobile gp=' + gp);
  const o = await m.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
  if (o) throw new Error('mobile horizontal overflow');
});
await m.screenshot({ path: shot("resources_mobile.png"), fullPage: true });

await b.close();
console.log('\nERRORS (' + errs.length + '):');
errs.forEach(e => console.log('  ' + e));
process.exit(errs.length ? 1 : 0);
