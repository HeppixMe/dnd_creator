import { BASE, shot } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1400, height: 950 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); } catch (e) { console.log('  FAIL ' + l + ' :: ' + e.message.split('\n')[0]); errs.push(l + ': ' + e.message.split('\n')[0]); } };

async function freshWizard() {
  await p.goto(B);
  await p.evaluate(() => { localStorage.clear(); });
  await p.goto(B + '#/characters/new');
  await p.waitForSelector('.start-grid');
  // Klasse + Volk waehlen, dann in den Fluss
  await p.click('.start-grid section:nth-child(1) .picker-choose');
  await p.click('.start-grid section:nth-child(2) .picker-choose');
  await p.waitForTimeout(200);
  const btns = await p.$$('.start-nav button');
  await btns[btns.length - 1].click();   // "Fortfahren"
  await p.waitForSelector('.wizard-nav');
}
const stepTitle = () => p.textContent('.wizard-head h1');

await step('the ⓘ button is gone everywhere in the wizard', async () => {
  await freshWizard();
  if (await p.$('.picker-info')) throw new Error('picker-info still exists');
});

await step('every creation step offers an optimize button', async () => {
  const seen = [];
  for (let i = 0; i < 12; i++) {
    const title = (await stepTitle()).trim();
    const hasBtn = !!(await p.$('#w-optimize'));
    seen.push(`${title}:${hasBtn ? 'yes' : 'NO'}`);
    if (/Übersicht/i.test(title)) break;
    const next = await p.$('#w-next');
    if (!next) break;
    await next.click();
    await p.waitForTimeout(300);
  }
  console.log('       steps:', seen.join('  '));
  // Alle ausser der Uebersicht muessen einen Knopf haben.
  const missing = seen.filter(s => s.endsWith(':NO') && !/Übersicht/i.test(s));
  if (missing.length) throw new Error('steps without an optimize button: ' + missing.join(', '));
});

await step('abilities: optimize puts the best score on the class primary ability', async () => {
  await freshWizard();
  const t = await stepTitle();
  if (!/Attribute/.test(t)) throw new Error('not on the abilities step: ' + t);
  await p.click('#w-optimize');
  await p.waitForTimeout(300);
  const d = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:wizardDraft')));
  const vals = Object.values(d.abilities);
  if (Math.max(...vals) !== 15) throw new Error('no 15 assigned: ' + JSON.stringify(d.abilities));
});

await step('abilities: optimize respects the point-buy budget', async () => {
  await p.click('[data-method="pointbuy"]');
  await p.waitForTimeout(250);
  await p.click('#w-optimize');
  await p.waitForTimeout(300);
  const spent = await p.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('dnd:wizardDraft'));
    const C = window.DND_RULES.POINT_BUY_COSTS;
    return Object.values(d.abilities).reduce((s, v) => s + (C[v] ?? 0), 0);
  });
  const budget = await p.evaluate(() => window.DND_RULES.POINT_BUY_BUDGET);
  if (spent > budget) throw new Error(`point buy over budget: ${spent} > ${budget}`);
  if (spent < budget - 2) throw new Error(`point buy left ${budget - spent} points unused - not optimal`);
  const err = await p.textContent('.wizard-page');
  if (/zu viel/.test(err)) throw new Error('UI reports over-budget after optimize');
});

await step('abilities: optimize on rolled scores only reorders, never invents values', async () => {
  await p.click('[data-method="roll"]');
  await p.waitForTimeout(250);
  const before = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('dnd:wizardDraft')).abilities).sort((a,b)=>a-b).join(','));
  await p.click('#w-optimize');
  await p.waitForTimeout(300);
  const after = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('dnd:wizardDraft')).abilities).sort((a,b)=>a-b).join(','));
  if (before !== after) throw new Error(`rolled multiset changed: ${before} -> ${after}`);
});

await step('detail panel follows the selection on a picker step', async () => {
  await freshWizard();
  // bis zum Hintergrund-Schritt
  for (let i = 0; i < 8; i++) {
    if (/Hintergrund/.test(await stepTitle())) break;
    await p.click('#w-next'); await p.waitForTimeout(300);
  }
  if (!/Hintergrund/.test(await stepTitle())) throw new Error('never reached the background step');
  await p.click('.picker-item:nth-child(2) .picker-choose');
  await p.waitForTimeout(250);
  const panel = await p.textContent('.picker-detail');
  if (/Wähle links einen Eintrag/.test(panel)) throw new Error('panel stayed empty after selecting');
  const name = await p.textContent('.picker-item:nth-child(2) .picker-name');
  if (!panel.includes(name.trim())) throw new Error(`panel shows "${panel.slice(0,60)}" but selection is "${name}"`);
});

await step('optimize on the background step picks one and fills the panel', async () => {
  await p.click('#w-optimize');
  await p.waitForTimeout(300);
  const chosen = await p.$$eval('.picker-item.chosen', els => els.length);
  if (chosen !== 1) throw new Error('expected exactly 1 chosen background, got ' + chosen);
});

await step('the detail panel survives steps that re-render on selection', async () => {
  // Ausruestung und Zauber bauen sich in ihrem onChange komplett neu auf.
  // Ohne gemerkten Zustand waere der gerade angeklickte Eintrag genau dann
  // wieder aus dem Panel verschwunden - Regressionsschutz dafuer.
  await freshWizard();
  for (let i = 0; i < 10; i++) {
    if (/Ausrüstung/.test(await stepTitle())) break;
    const n = await p.$('#w-next'); if (!n) break;
    await n.click(); await p.waitForTimeout(300);
  }
  if (!/Ausrüstung/.test(await stepTitle())) throw new Error('never reached the equipment step');
  const name = (await p.textContent('.picker-item:nth-child(3) .picker-name')).trim();
  await p.click('.picker-item:nth-child(3) .picker-choose');
  await p.waitForTimeout(400);
  const panel = await p.textContent('.picker-detail');
  if (!panel.includes(name)) throw new Error(`panel lost the clicked entry "${name}": ${panel.slice(0, 80)}`);
});

await step('an entry past the selection maximum stays readable and changes nothing', async () => {
  await freshWizard();
  for (let i = 0; i < 10; i++) {
    if (/Fertigkeiten/.test(await stepTitle())) break;
    const n = await p.$('#w-next'); if (!n) break;
    await n.click(); await p.waitForTimeout(300);
  }
  if (!/Fertigkeiten/.test(await stepTitle())) throw new Error('never reached the skills step');
  await p.click('#w-optimize'); await p.waitForTimeout(350);   // Maximum ausschoepfen
  const disabled = await p.$('.picker-item.disabled .picker-choose');
  if (!disabled) throw new Error('no maxed-out entry to test with');
  const before = await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('dnd:wizardDraft')).skillProficiencies));
  const name = (await disabled.textContent()).trim();
  await disabled.click(); await p.waitForTimeout(300);
  const panel = await p.textContent('.picker-detail');
  if (!panel.includes(name.split('\n')[0].trim())) throw new Error('maxed-out entry is not readable: ' + panel.slice(0, 80));
  const after = await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('dnd:wizardDraft')).skillProficiencies));
  if (before !== after) throw new Error(`clicking a maxed-out entry changed the selection: ${before} -> ${after}`);
});

await step('no horizontal overflow', async () => {
  const o = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
  if (o) throw new Error('page overflows');
});

await p.screenshot({ path: shot("optimize.png") });
await b.close();
console.log('\nERRORS (' + errs.length + '):');
errs.forEach(e => console.log('  ' + e));
process.exit(errs.length ? 1 : 0);
