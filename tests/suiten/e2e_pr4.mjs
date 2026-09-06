import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); } catch (e) { console.log('  FAIL ' + l + ' :: ' + e.message.split('\n')[0]); errs.push(l + ': ' + e.message.split('\n')[0]); } };
const title = () => p.textContent('.wizard-head .ornate');

async function startWizard(className = 'Kämpfer') {
  await p.goto(B + '#/characters/new');
  await p.evaluate(() => localStorage.removeItem('dnd:wizardDraft'));
  await p.reload(); await p.waitForSelector('.start-grid');
  const ci = await p.$$eval('.start-grid section:nth-child(1) .picker-name', (ns, c) => ns.findIndex(n => n.textContent.trim() === c), className);
  await p.click(`.start-grid section:nth-child(1) .picker-item:nth-child(${ci + 1}) .picker-choose`);
  await p.click('.start-grid section:nth-child(2) .picker-choose');
  await p.click('#w-continue');
  await p.waitForSelector('.wizard-progress');
}

await step('wizard starts on Attribute (advanced NOT first)', async () => {
  await startWizard();
  const t = await title();
  if (!t.includes('Attribute')) throw new Error('title=' + t);
});
await step('advanced button is present next to Weiter', async () => {
  if (!await p.$('#w-advanced')) throw new Error('no #w-advanced button');
  if (!await p.$('#w-next')) throw new Error('no #w-next button');
});
await step('DEFAULT FLOW skips advanced entirely', async () => {
  const seen = [];
  for (let i = 0; i < 14; i++) {
    const t = (await title()).trim();
    seen.push(t);
    if (t.includes('Übersicht')) break;
    await p.click('#w-next'); await p.waitForTimeout(140);
  }
  if (seen.some(t => t.includes('Erweitert'))) throw new Error('advanced appeared in default flow: ' + seen.join(' > '));
  if (!seen.some(t => t.includes('Übersicht'))) throw new Error('never reached review: ' + seen.join(' > '));
  console.log('       flow: ' + seen.join(' > '));
});
await step('advanced button jumps to Erweitert', async () => {
  await startWizard();
  await p.click('#w-advanced'); await p.waitForTimeout(250);
  const t = await title();
  if (!t.includes('Erweitert')) throw new Error('title=' + t);
});
await step('detour shows no step counter, but a hint', async () => {
  const bar = await p.$('.wizard-progress');
  if (bar) throw new Error('step counter shown during detour');
  const lbl = await p.textContent('.wizard-head');
  if (!/Abstecher/.test(lbl)) throw new Error('no detour hint: ' + lbl);
});
await step('returning from advanced lands back on Attribute (not a shifted step)', async () => {
  await p.click('#w-next'); await p.waitForTimeout(250);
  const t = await title();
  if (!t.includes('Attribute')) throw new Error('returned to: ' + t);
});
await step('level set in advanced persists after returning', async () => {
  await p.click('#w-advanced'); await p.waitForTimeout(250);
  for (let i = 0; i < 3; i++) { await p.click('[data-mclvl="primary"][data-dir="1"]'); await p.waitForTimeout(90); }
  const lvl = (await p.textContent('.mc-stepper .pb-value')).trim();
  if (lvl !== '4') throw new Error('level in advanced=' + lvl);
  await p.click('#w-next'); await p.waitForTimeout(250);
  const d = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:wizardDraft') || '{}'));
  if (d.targetLevel !== 4) throw new Error('draft.targetLevel=' + d.targetLevel);
});
await step('THE NUMBERING TRAP: level 4 adds an ASI step and we still continue correctly', async () => {
  // We are on Attribute. Next must go to the ASI step that only exists now.
  const t0 = await title();
  if (!t0.includes('Attribute')) throw new Error('not on Attribute, on ' + t0);
  await p.click('#w-next'); await p.waitForTimeout(250);
  const t1 = await title();
  if (!t1.includes('Attributssteigerungen')) throw new Error('expected ASI step, got ' + t1);
});
await step('back from ASI returns to Attribute', async () => {
  await p.click('#w-back'); await p.waitForTimeout(250);
  const t = await title();
  if (!t.includes('Attribute') || t.includes('Attributssteigerungen')) throw new Error('back landed on ' + t);
});
await step('removing a step mid-flow does not jump to a random step', async () => {
  // Walk to the subclass step, then drop the level back to 1 via advanced so
  // the ASI step disappears; we must not end up on an unrelated screen.
  await startWizard();
  await p.click('#w-advanced'); await p.waitForTimeout(200);
  for (let i = 0; i < 3; i++) { await p.click('[data-mclvl="primary"][data-dir="1"]'); await p.waitForTimeout(80); }
  await p.click('#w-next'); await p.waitForTimeout(200);       // back to Attribute
  await p.click('#w-next'); await p.waitForTimeout(200);       // ASI
  if (!(await title()).includes('Attributssteigerungen')) throw new Error('not on ASI');
  await p.click('#w-next'); await p.waitForTimeout(200);       // Unterklasse
  const before = await title();
  if (!before.includes('Unterklasse')) throw new Error('expected Unterklasse, got ' + before);
  // now the ASI step vanishes underneath us
  await p.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('dnd:wizardDraft'));
    d.targetLevel = 1; d.asiChoices = {};
    localStorage.setItem('dnd:wizardDraft', JSON.stringify(d));
  });
  await p.click('#w-back'); await p.waitForTimeout(250);
  const after = await title();
  if (/Fehler|nicht gefunden/.test(after)) throw new Error('broke: ' + after);
  console.log('       after step removal, back landed on: ' + after.trim());
});
await step('full run still produces a saved character', async () => {
  await startWizard();
  for (let i = 0; i < 14; i++) {
    const t = await title();
    if (t.includes('Übersicht')) break;
    if (t.includes('Aussehen')) await p.fill('#f-name', 'PR4 Held');
    await p.click('#w-next'); await p.waitForTimeout(140);
  }
  await p.click('#w-finish'); await p.waitForTimeout(500);
  const chars = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:characters') || '[]'));
  if (!chars.some(c => c.name === 'PR4 Held')) throw new Error('character not saved: ' + JSON.stringify(chars.map(c => c.name)));
});

await b.close();
console.log('\nERRORS (' + errs.length + '):');
errs.forEach(e => console.log('  ' + e));
process.exit(errs.length ? 1 : 0);
