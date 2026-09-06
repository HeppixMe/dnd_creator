import { BASE, shot } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1500, height: 1000 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); } catch (e) { console.log('  FAIL ' + l + ' :: ' + e.message.split('\n')[0]); errs.push(l + ': ' + e.message.split('\n')[0]); } };

const CID = 'lay-char';
const CHAR = {
  id: CID, name: 'Layout Held', className: 'fighter', subclass: 'champion', targetLevel: 3,
  race: 'human', background: 'soldier', abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 10 },
  inventory: [], knownSpellIds: [], notes: [], conditions: [],
  hp: { current: 28, max: 28, temp: 0 }, spellSlots: {}, asiChoices: {},
};
async function open(resetLayout = true) {
  await p.goto(B);
  await p.evaluate(([c, reset]) => {
    localStorage.setItem('dnd:characters', JSON.stringify([c]));
    if (reset) localStorage.removeItem('dnd:playLayout');
  }, [CHAR, resetLayout]);
  await p.goto(B + '#/characters/' + CID + '/play');
  await p.waitForSelector('.play-bar', { timeout: 8000 });
  await p.waitForTimeout(300);
}
// Sichtbare Reihenfolge, wie sie wirklich auf dem Schirm steht: erst nach
// Rasterspalte, dann nach Zeile (seit Spalten gestapelt werden koennen, sagt
// die DOM-Reihenfolge nichts mehr ueber die Anordnung aus).
const colOrder = () => p.$$eval('.play-col', els =>
  els.filter(e => getComputedStyle(e).display !== 'none')
     .map(e => { const r = e.getBoundingClientRect(); return { k: e.dataset.col, x: Math.round(r.x), y: Math.round(r.y) }; })
     .sort((a, b) => (a.x - b.x) || (a.y - b.y))
     .map(e => e.k));
const layoutOf = () => p.evaluate(() => JSON.parse(localStorage.getItem('dnd:playLayout') || 'null'));
// Öffnet das Ansichtsmenü nur, wenn es zu ist - blindes Umschalten würde ein
// bereits offenes Panel wieder schliessen.
async function ensurePanel() {
  if (!await p.$('.layout-panel')) { await p.click('#layout-toggle'); await p.waitForSelector('.layout-panel'); await p.waitForTimeout(150); }
}

await step('settings button opens the layout panel', async () => {
  await open();
  if (await p.$('.layout-panel')) throw new Error('panel open before clicking');
  await p.click('#layout-toggle'); await p.waitForTimeout(250);
  if (!await p.$('.layout-panel')) throw new Error('panel did not open');
  const rows = await p.$$eval('.layout-row', els => els.length);
  if (rows !== 6) throw new Error('expected 6 column rows, got ' + rows);
});
await step('default order stacks Werte under Notizen', async () => {
  const o = await colOrder();
  if (o.join(',') !== 'notes,resources,sheet,inventory,lookup,dice') throw new Error('order=' + o.join(','));
});
await step('hiding a column removes it and its tab, and persists', async () => {
  await p.uncheck('[data-col-show="notes"]'); await p.waitForTimeout(300);
  const o = await colOrder();
  if (o.includes('notes')) throw new Error('notes still visible: ' + o.join(','));
  const tabs = await p.$$eval('[data-mtab]', els => els.map(e => e.dataset.mtab));
  if (tabs.includes('notes')) throw new Error('notes tab still present: ' + tabs.join(','));
  const l = await layoutOf();
  if (!l || !l.hidden.includes('notes')) throw new Error('not persisted: ' + JSON.stringify(l));
});
await step('hidden column survives a reload', async () => {
  await p.reload(); await p.waitForSelector('.play-bar'); await p.waitForTimeout(400);
  const o = await colOrder();
  if (o.includes('notes')) throw new Error('notes came back: ' + o.join(','));
});
await step('grid tracks match the visible columns', async () => {
  const n = await p.$eval('.play-layout', el => el.style.gridTemplateColumns.trim().split(/\s+(?![^(]*\))/).length);
  const vis = (await colOrder()).length;
  if (n !== vis) throw new Error(`grid has ${n} tracks for ${vis} visible columns`);
});
await step('showing it again restores it', async () => {
  await ensurePanel();
  await p.check('[data-col-show="notes"]'); await p.waitForTimeout(300);
  const o = await colOrder();
  if (!o.includes('notes')) throw new Error('notes did not return');
});
await step('reordering by dragging in arrange mode persists', async () => {
  await ensurePanel();
  await p.click('#layout-arrange'); await p.waitForTimeout(300);
  const src = await p.$('[data-grip="dice"]');
  const sb = await src.boundingBox();
  const tb = await p.$eval('.play-col[data-col="inventory"]', el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  await p.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2);
  await p.mouse.down();
  // linker Rand der Inventar-Spalte -> eigene Spalte davor
  await p.mouse.move(tb.x + 6, tb.y + tb.h / 2, { steps: 10 });
  await p.mouse.up(); await p.waitForTimeout(400);
  const o = await colOrder();
  if (o.join(',') !== 'notes,resources,sheet,dice,inventory,lookup') throw new Error('order=' + o.join(','));
  const l = await layoutOf();
  if (l.stacks.flat().join(',') !== 'notes,resources,sheet,dice,inventory,lookup') throw new Error('persisted=' + JSON.stringify(l.stacks));
  await p.click('#layout-arrange'); await p.waitForTimeout(250);
});
await step('flexibel/fest statt Breiten-Regler', async () => {
  // Die Regler im Ansichtsmenue gibt es nicht mehr: dort steht je Spalte nur
  // noch flexibel/fest, die Breite selbst zieht man im Anpassen-Modus direkt
  // an der Spalte (siehe e2e_layout2.mjs).
  await ensurePanel();
  if (await p.$('[data-col-width]')) throw new Error('Breiten-Regler noch vorhanden');
  const before = await p.$eval('.play-col[data-col="notes"]', el => el.getBoundingClientRect().width);
  await p.click('[data-col-mode="notes"][data-mode="fixed"]');
  await p.waitForTimeout(300);
  const tpl = await p.$eval('.play-layout', el => el.style.gridTemplateColumns);
  if (!/rem/.test(tpl)) throw new Error('keine feste Spur: ' + tpl);
  const l = await layoutOf();
  if (l.modes.notes !== 'fixed') throw new Error('nicht gespeichert: ' + JSON.stringify(l.modes));
  const after = await p.$eval('.play-col[data-col="notes"]', el => el.getBoundingClientRect().width);
  if (Math.abs(after - l.widths.notes * 16) > 4) throw new Error(`Breite ${Math.round(after)}px passt nicht zu ${l.widths.notes} rem`);
  if (before === after) throw new Error('Breite unverändert');
});

await step('reset restores the defaults', async () => {
  await ensurePanel();
  await p.click('#layout-reset'); await p.waitForTimeout(350);
  const o = await colOrder();
  if (o.join(',') !== 'notes,resources,sheet,inventory,lookup,dice') throw new Error('after reset order=' + o.join(','));
  const l = await layoutOf();
  if (l.widths.notes !== 18) throw new Error('width not reset: ' + JSON.stringify(l.widths));
});
await step('the last visible column cannot be hidden', async () => {
  await ensurePanel();
  // click() statt uncheck(): uncheck() wartet darauf, dass die Box wirklich
  // aus ist - und genau das verweigert die App bei der letzten Spalte.
  for (const k of ['notes', 'sheet', 'resources', 'inventory', 'lookup', 'dice']) {
    const sel = `[data-col-show="${k}"]`;
    if (await p.isChecked(sel)) { await p.click(sel); await p.waitForTimeout(250); }
  }
  const o = await colOrder();
  if (o.length !== 1) throw new Error('expected exactly one column left, got: ' + o.join(','));
  const l = await layoutOf();
  if (l.hidden.length !== 5) throw new Error('hidden=' + JSON.stringify(l.hidden));
  console.log('       last column standing: ' + o.join(','));
});
await step('a corrupt saved layout falls back to the default', async () => {
  await p.evaluate(() => localStorage.setItem('dnd:playLayout', '{"order":["nonsense"],"hidden":["also-nonsense"],"widths":null}'));
  await p.reload(); await p.waitForSelector('.play-bar'); await p.waitForTimeout(400);
  const o = await colOrder();
  if (o.join(',') !== 'notes,resources,sheet,inventory,lookup,dice') throw new Error('bad fallback: ' + o.join(','));
});
await step('a layout saved before the inventory column existed gains it', async () => {
  await p.evaluate(() => localStorage.setItem('dnd:playLayout',
    JSON.stringify({ order: ['notes', 'sheet', 'dice'], hidden: [], widths: { notes: 20 } })));
  await p.reload(); await p.waitForSelector('.play-bar'); await p.waitForTimeout(400);
  const o = await colOrder();
  if (!o.includes('inventory')) throw new Error('new column swallowed: ' + o.join(','));
  if (o.join(',') !== 'notes,sheet,dice,resources,inventory,lookup') throw new Error('order=' + o.join(','));
});

await open();
await ensurePanel(); await p.waitForTimeout(400);
await p.screenshot({ path: shot("layout_panel.png") });

const m = await b.newPage({ viewport: { width: 390, height: 844 } });
m.on('pageerror', e => errs.push('M-PAGEERROR: ' + e.message));
m.on('console', x => { if (x.type() === 'error') errs.push('M-CONSOLE: ' + x.text()); });
await step('mobile: hidden columns disappear from the tab bar too', async () => {
  await m.goto(B);
  await m.evaluate(c => {
    localStorage.setItem('dnd:characters', JSON.stringify([c]));
    localStorage.setItem('dnd:playLayout', JSON.stringify({ order: ['notes', 'sheet', 'inventory', 'lookup', 'dice'], hidden: ['dice'], widths: {} }));
  }, CHAR);
  await m.goto(B + '#/characters/' + CID + '/play');
  await m.waitForSelector('.play-tabbar'); await m.waitForTimeout(400);
  const tabs = await m.$$eval('[data-mtab]', els => els.map(e => e.dataset.mtab));
  if (tabs.includes('dice')) throw new Error('dice tab still there: ' + tabs.join(','));
  // 'resources' kam spaeter dazu und wird an eine alte Anordnung angehaengt.
  if (tabs.length !== 5) throw new Error('tabs=' + tabs.join(','));
  const o = await m.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
  if (o) throw new Error('mobile horizontal overflow');
});

await b.close();
console.log('\nERRORS (' + errs.length + '):');
errs.forEach(e => console.log('  ' + e));
process.exit(errs.length ? 1 : 0);
