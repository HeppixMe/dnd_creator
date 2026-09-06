import { BASE, shot } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1400, height: 950 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); } catch (e) { console.log('  FAIL ' + l + ' :: ' + e.message.split('\n')[0]); errs.push(l); } };

async function toDetails() {
  await p.goto(B);
  await p.evaluate(() => localStorage.clear());
  await p.goto(B + '#/characters/new');
  await p.waitForSelector('.start-grid');
  await p.click('.start-grid section:nth-child(1) .picker-choose');
  await p.click('.start-grid section:nth-child(2) .picker-choose');
  await p.waitForTimeout(200);
  const btns = await p.$$('.start-nav button');
  await btns[btns.length - 1].click();
  await p.waitForSelector('.wizard-nav');
  for (let i = 0; i < 12; i++) {
    if (/Aussehen/.test(await p.textContent('.wizard-head h1'))) return true;
    const n = await p.$('#w-next'); if (!n) break;
    await n.click(); await p.waitForTimeout(300);
  }
  return /Aussehen/.test(await p.textContent('.wizard-head h1'));
}
const draft = () => p.evaluate(() => JSON.parse(localStorage.getItem('dnd:wizardDraft')));

await step('kein Auswahlmenü mehr, sondern neun Knöpfe im 3x3-Raster', async () => {
  if (!await toDetails()) throw new Error('Schritt nicht erreicht');
  if (await p.$('#f-align')) throw new Error('altes <select> noch da');
  const n = await p.$$eval('[data-align]', els => els.length);
  if (n !== 9) throw new Error('Knöpfe: ' + n);
  const cols = await p.$eval('.align-grid', el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
  if (cols !== 3) throw new Error('Spalten: ' + cols);
});

await step('jeder Knopf trägt seine Erklärung als title', async () => {
  const missing = await p.$$eval('[data-align]', els =>
    els.filter(e => !e.title || e.title.length < 20).map(e => e.dataset.align));
  if (missing.length) throw new Error('ohne Erklärung: ' + missing.join(', '));
});

await step('Hovern zeigt die Erklärung sofort in der Infozeile', async () => {
  const before = await p.textContent('#align-info');
  await p.hover('[data-align="Chaotisch Böse"]');
  await p.waitForTimeout(150);
  const after = await p.textContent('#align-info');
  if (after === before) throw new Error('Text unverändert');
  if (!/Gier|Hass|Blutdurst/.test(after)) throw new Error('falscher Text: ' + after);
});

await step('Tastaturfokus zeigt die Erklärung ebenfalls', async () => {
  await p.focus('[data-align="Rechtschaffen Gut"]');
  await p.waitForTimeout(150);
  const t = await p.textContent('#align-info');
  if (!/Gesetz|ehrenhaft/.test(t)) throw new Error('Fokus zeigt nichts: ' + t);
});

await step('Klick wählt aus und speichert', async () => {
  await p.click('[data-align="Neutral Gut"]');
  await p.waitForTimeout(250);
  const d = await draft();
  if (d.alignment !== 'Neutral Gut') throw new Error('gespeichert: ' + d.alignment);
  const on = await p.$$eval('.align-btn.chosen', els => els.map(e => e.dataset.align));
  if (on.length !== 1 || on[0] !== 'Neutral Gut') throw new Error('markiert: ' + on.join(','));
  const checked = await p.$eval('[data-align="Neutral Gut"]', el => el.getAttribute('aria-checked'));
  if (checked !== 'true') throw new Error('aria-checked=' + checked);
});

await step('Auswahl wechseln lässt genau eine markiert', async () => {
  await p.click('[data-align="Chaotisch Neutral"]');
  await p.waitForTimeout(250);
  const on = await p.$$eval('.align-btn.chosen', els => els.map(e => e.dataset.align));
  if (on.length !== 1 || on[0] !== 'Chaotisch Neutral') throw new Error('markiert: ' + on.join(','));
});

await step('nochmal auf dieselbe klicken hebt die Wahl auf', async () => {
  await p.click('[data-align="Chaotisch Neutral"]');
  await p.waitForTimeout(250);
  const d = await draft();
  if (d.alignment) throw new Error('noch gesetzt: ' + d.alignment);
  const on = await p.$$eval('.align-btn.chosen', els => els.length);
  if (on !== 0) throw new Error('noch markiert: ' + on);
});

await step('Auswahl übersteht Zurück und Weiter', async () => {
  await p.click('[data-align="Rechtschaffen Böse"]');
  await p.waitForTimeout(200);
  await p.click('#w-back'); await p.waitForTimeout(350);
  await p.click('#w-next'); await p.waitForTimeout(350);
  const on = await p.$$eval('.align-btn.chosen', els => els.map(e => e.dataset.align));
  if (on[0] !== 'Rechtschaffen Böse') throw new Error('nach Rücksprung: ' + on.join(','));
});

await step('die Gesinnung landet im Charakterbogen', async () => {
  const val = await p.evaluate(async () => {
    const d = JSON.parse(localStorage.getItem('dnd:wizardDraft'));
    const bytes = await window.DND_SHEET.fillSheet(d);
    const doc = await window.PDFLib.PDFDocument.load(bytes);
    try { return doc.getForm().getTextField('Alignment').getText(); } catch { return '(Feld fehlt)'; }
  });
  if (val !== 'Rechtschaffen Böse') throw new Error('im PDF steht: ' + val);
});

await step('kein horizontaler Overflow', async () => {
  const o = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
  if (o) throw new Error('Seite läuft über');
});

await p.screenshot({ path: shot("alignment.png") });
await b.close();
console.log('\nERRORS (' + errs.length + '):');
errs.forEach(e => console.log('  ' + e));
process.exit(errs.length ? 1 : 0);
