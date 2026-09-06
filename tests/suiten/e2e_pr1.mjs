import { BASE, shot } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); } catch (e) { console.log('  FAIL ' + l + ' :: ' + e.message.split('\n')[0]); errs.push(l + ': ' + e.message.split('\n')[0]); } };

await p.goto(B); await p.waitForTimeout(400);

await step('favicon.ico + svg + apple-touch links present', async () => {
  const hrefs = await p.$$eval('link[rel*="icon"]', ls => ls.map(l => l.getAttribute('href')));
  for (const want of ['favicon.ico', 'icon.svg', 'icon-512.png'])
    if (!hrefs.includes(want)) throw new Error('missing ' + want + ' in ' + JSON.stringify(hrefs));
});
await step('brand mark is an <img>, no dragon emoji left', async () => {
  const src = await p.$eval('.navbar-brand .brand-mark', el => el.getAttribute('src'));
  if (!src) throw new Error('no brand-mark img');
  const txt = await p.textContent('.navbar-brand');
  if (/🐉/.test(txt)) throw new Error('emoji still present: ' + txt);
});
await step('brand mark actually loads (not a broken image)', async () => {
  const ok = await p.$eval('.navbar-brand .brand-mark', el => el.complete && el.naturalWidth > 0);
  if (!ok) throw new Error('brand image failed to load');
});
await step('nav links render as pills with border-radius', async () => {
  const r = await p.$eval('.navbar-links a', el => getComputedStyle(el).borderRadius);
  if (parseFloat(r) < 100) throw new Error('borderRadius=' + r);
});
await step('active nav link is filled (gold background)', async () => {
  const bg = await p.$eval('.navbar-links a.active', el => getComputedStyle(el).backgroundImage);
  if (!/gradient/.test(bg)) throw new Error('active bg=' + bg);
});

// seed a character to reach the play screen
const cid = await p.evaluate(() => {
  const id = 'pr1-char';
  localStorage.setItem('dnd:characters', JSON.stringify([{
    id, name: 'Vollbild Held', className: 'fighter', subclass: '', targetLevel: 3,
    race: 'human', background: 'soldier', alignment: '',
    abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 10 },
    inventory: [], knownSpellIds: [], notes: [], conditions: [],
    hp: { current: 28, max: 28, temp: 0 }, spellSlots: {}, asiChoices: {},
  }]));
  return id;
});

await step('navbar visible on dashboard', async () => {
  await p.goto(B + '#/'); await p.waitForTimeout(300);
  if (!await p.isVisible('.navbar')) throw new Error('navbar hidden on dashboard');
});
await step('play screen: navbar hidden, own play-bar shown', async () => {
  await p.goto(B + '#/characters/' + cid + '/play');
  await p.waitForSelector('.play-bar', { timeout: 6000 });
  if (await p.isVisible('.navbar')) throw new Error('navbar still visible in play screen');
  if (!await p.isVisible('.play-back')) throw new Error('no back button in play bar');
  const title = await p.textContent('.play-title');
  if (!title.includes('Vollbild Held')) throw new Error('title=' + title);
});
await step('play screen is full-bleed (main has no max-width)', async () => {
  const info = await p.evaluate(() => {
    const m = document.querySelector('main');
    return { mw: getComputedStyle(m).maxWidth, w: m.getBoundingClientRect().width, vw: innerWidth };
  });
  if (info.mw !== 'none') throw new Error('main max-width=' + info.mw);
  if (info.w < info.vw - 2) throw new Error(`main ${info.w} < viewport ${info.vw}`);
});
await step('THE STICKINESS TRAP: navbar returns after leaving play screen', async () => {
  await p.goto(B + '#/'); await p.waitForTimeout(400);
  if (!await p.isVisible('.navbar')) throw new Error('navbar STILL hidden after navigating away');
  const cls = await p.evaluate(() => document.body.className);
  if (/immersive|full-bleed/.test(cls)) throw new Error('body classes not reset: ' + cls);
  const mw = await p.$eval('main', el => getComputedStyle(el).maxWidth);
  if (mw === 'none') throw new Error('main still full-bleed after leaving');
});
await step('back button in play bar navigates to character detail', async () => {
  await p.goto(B + '#/characters/' + cid + '/play');
  await p.waitForSelector('.play-back');
  await p.click('.play-back'); await p.waitForTimeout(400);
  if (!p.url().includes('/characters/' + cid)) throw new Error('url=' + p.url());
  if (!await p.isVisible('.navbar')) throw new Error('navbar hidden after back');
});
await step('no horizontal overflow on play screen', async () => {
  await p.goto(B + '#/characters/' + cid + '/play');
  await p.waitForSelector('.play-bar'); await p.waitForTimeout(400);
  const o = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
  if (o) throw new Error('horizontal overflow');
});
await p.screenshot({ path: shot("pr1_play.png") });
await p.goto(B + '#/'); await p.waitForTimeout(300);
await p.screenshot({ path: shot("pr1_dash.png") });

// mobile
const m = await b.newPage({ viewport: { width: 390, height: 844 } });
m.on('pageerror', e => errs.push('M-PAGEERROR: ' + e.message));
m.on('console', x => { if (x.type() === 'error') errs.push('M-CONSOLE: ' + x.text()); });
await step('mobile: play screen no horizontal overflow', async () => {
  await m.goto(B); await m.evaluate(() => localStorage.setItem('dnd:characters', JSON.stringify([{
    id: 'pr1-char', name: 'Mobil Held', className: 'fighter', subclass: '', targetLevel: 3,
    race: 'human', background: 'soldier', abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 10 },
    inventory: [], knownSpellIds: [], notes: [], conditions: [], hp: { current: 28, max: 28, temp: 0 },
    spellSlots: {}, asiChoices: {} }])));
  await m.goto(B + '#/characters/pr1-char/play');
  await m.waitForSelector('.play-bar'); await m.waitForTimeout(500);
  const o = await m.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
  if (o) throw new Error('mobile horizontal overflow');
});
await m.screenshot({ path: shot("pr1_mobile.png"), fullPage: true });

await b.close();
console.log('\nERRORS (' + errs.length + '):');
errs.forEach(e => console.log('  ' + e));
process.exit(errs.length ? 1 : 0);
