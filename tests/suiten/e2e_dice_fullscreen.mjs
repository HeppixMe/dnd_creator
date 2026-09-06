import { BASE, shot } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1500, height: 1000 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); } catch (e) { console.log('  FAIL ' + l + ' :: ' + e.message.split('\n')[0]); errs.push(l); } };

const CID = 'dice-fs-char';
const CHAR = {
  id: CID, name: 'Wurftest', className: 'fighter', targetLevel: 3,
  race: 'human', background: 'soldier', abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 10 },
  inventory: [], knownSpellIds: [], notes: [], conditions: [],
  hp: { current: 28, max: 28, temp: 0 }, spellSlots: {}, asiChoices: {},
};
await p.goto(B);
await p.evaluate((c) => { localStorage.setItem('dnd:characters', JSON.stringify([c])); localStorage.removeItem('dnd:playLayout'); }, CHAR);
await p.goto(B + '#/characters/' + CID + '/play');
await p.waitForSelector('.dice-bowl', { timeout: 8000 });

await step('the throw layer covers the full viewport, not a small tray', async () => {
  const box = await p.$eval('#dice-bowl', el => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height }; });
  const vw = await p.evaluate(() => window.innerWidth);
  const vh = await p.evaluate(() => window.innerHeight);
  if (box.w < vw * 0.9 || box.h < vh * 0.9) throw new Error('bowl is only ' + JSON.stringify(box) + ' vs viewport ' + vw + 'x' + vh);
});
await step('a thrown die can land far from the dice column (over other columns)', async () => {
  // Mehrfach werfen, damit wir mit hoher Wahrscheinlichkeit mindestens einen
  // Treffer weit links (über Notizen/Bogen/Inventar/Nachschlagen) sehen.
  let landedFarLeft = false;
  for (let i = 0; i < 6 && !landedFarLeft; i++) {
    await p.click('.die-slot[data-die="6"]');
    await p.waitForTimeout(1500);
    const xs = await p.$$eval('#dice-bowl-floor .die3d', els => els.map(e => e.getBoundingClientRect().x));
    if (xs.some((x) => x < 900)) landedFarLeft = true;
    await p.click('#dice-clear');
    await p.waitForTimeout(100);
  }
  if (!landedFarLeft) throw new Error('no die ever landed left of x=900 across 6 throws - still tray-confined?');
});
await step('clicking a die throws exactly once (no double-fire now that the bowl is full-screen)', async () => {
  // "Leeren" räumt nur die aktuell liegenden Würfel weg, nicht die
  // Verlaufsliste - die ist ein fortlaufendes Protokoll. Deshalb hier gegen
  // die Differenz prüfen, nicht gegen eine feste Gesamtzahl.
  await p.click('#dice-clear');
  const before = await p.$$eval('#dice-history li', els => els.length);
  await p.click('.die-slot[data-die="20"]');
  // Der Verlaufseintrag entsteht erst, wenn der Wuerfel wirklich liegt.
  await p.waitForFunction((n) => document.querySelectorAll('#dice-history li').length > n, before, { timeout: 8000 }).catch(() => {});
  const n = await p.$$eval('#dice-bowl-floor .die3d', els => els.length);
  if (n !== 1) throw new Error('expected exactly 1 die, got ' + n);
  const after = await p.$$eval('#dice-history li', els => els.length);
  if (after - before !== 1) throw new Error('expected exactly 1 new history entry, got ' + (after - before));
});
await step('dice do not overlap after landing (soft separation worked)', async () => {
  await p.click('#dice-clear');
  for (let i = 0; i < 4; i++) { await p.click('.die-slot[data-die="6"]'); await p.waitForTimeout(500); }
  await p.waitForTimeout(1200);
  const rects = await p.$$eval('#dice-bowl-floor .die3d', els => els.map(e => e.getBoundingClientRect()));
  let overlaps = 0;
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i], b2 = rects[j];
    const dx = (a.x + a.width / 2) - (b2.x + b2.width / 2);
    const dy = (a.y + a.height / 2) - (b2.y + b2.height / 2);
    if (Math.hypot(dx, dy) < 10) overlaps++;
  }
  if (overlaps > 0) throw new Error(overlaps + ' dice pairs are stacked exactly on top of each other');
});
await step('no horizontal/vertical overflow from the full-screen throw layer', async () => {
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
    || document.documentElement.scrollHeight > document.documentElement.clientHeight + 200);
  if (overflow) throw new Error('page overflows after full-screen dice layer');
});

await p.screenshot({ path: shot("dice_fullscreen.png") });
await b.close();
console.log('\nERRORS (' + errs.length + '):');
errs.forEach(e => console.log('  ' + e));
process.exit(errs.length ? 1 : 0);
