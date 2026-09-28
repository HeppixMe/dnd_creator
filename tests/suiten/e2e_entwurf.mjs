// Unfertige Charaktererstellung: Wer die Seite mittendrin verlässt, findet
// den Entwurf bei seinen Charakteren wieder und setzt ihn an derselben
// Stelle fort.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";

const b = await chromium.launch(BROWSER);
const p = await b.newPage({viewport:{width:1400,height:1000}});
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
p.on('dialog', d => d.accept());
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); }
  catch (e) { console.log('  FAIL ' + l + ' :: ' + String(e.message).split(String.fromCharCode(10)).slice(0,3).join(' | ')); errs.push(l); } };

const speicher = () => p.evaluate(() => localStorage.getItem('dnd:wizardDraft'));
// "Die Seite verlassen": echtes Neuladen, nicht bloss ein Routenwechsel.
const zurueckAufDieUebersicht = async () => {
  await p.goto(B + '#/');
  await p.reload();
  await p.waitForSelector('.page', {timeout:15000});
  await p.waitForTimeout(400);
};
const karte = () => p.evaluate(() => document.querySelector('.draft-card')?.textContent.replace(/\s+/g,' ').trim() || "");
const starte = async (klasse = /^Kämpfer/, volk = /^Mensch/) => {
  await p.goto(B + '#/characters/new');
  await p.waitForSelector('#w-continue', {timeout:20000});
  await p.getByRole('button', { name: klasse }).first().click();
  await p.waitForTimeout(300);
  if (volk) { await p.getByRole('button', { name: volk }).first().click(); await p.waitForTimeout(300); }
};

await p.goto(B);
await p.evaluate(() => localStorage.clear());

await step('das blosse Öffnen des Assistenten legt noch keinen Entwurf an', async () => {
  await p.goto(B + '#/characters/new');
  await p.waitForSelector('.start-grid', {timeout:20000});
  await p.waitForTimeout(400);
  // Beim Aufbau des Startbildschirms wird die Stufe einmal gesetzt; daraus
  // darf noch kein Entwurf entstehen, sonst stünde in der Übersicht eine
  // Karte ohne jeden Inhalt.
  if (await speicher()) throw new Error('Entwurf trotz leerer Auswahl angelegt');
  await zurueckAufDieUebersicht();
  if (await p.$('.draft-card')) throw new Error('Karte ohne Auswahl');
});

await step('nach der Wahl von Klasse und Volk steht der Entwurf bei den Charakteren', async () => {
  await starte();
  await zurueckAufDieUebersicht();
  const t = await karte();
  if (!t) throw new Error('keine Karte');
  if (!/Kämpfer/.test(t) || !/Mensch/.test(t)) throw new Error('Karte: ' + t);
  if (!/Unfertig/.test(t)) throw new Error('nicht als unfertig gekennzeichnet: ' + t);
});

await step('die Karte nennt den Stand und wann zuletzt daran gearbeitet wurde', async () => {
  await p.goto(B + '#/characters/new');
  await p.waitForSelector('#w-continue', {timeout:20000});
  await p.click('#w-continue'); await p.waitForTimeout(400);
  await p.click('#w-next'); await p.waitForTimeout(400);
  const label = (await p.textContent('.wizard-progress-label')).trim();
  await zurueckAufDieUebersicht();
  const t = await karte();
  if (!t.includes(label)) throw new Error(`Karte nennt "${label}" nicht: ${t}`);
  if (!/gerade eben/.test(t)) throw new Error('kein Zeitpunkt: ' + t);
});

await step('Fortsetzen führt genau auf den Schritt zurück, an dem man war', async () => {
  const vorher = (await p.textContent('.draft-card')).match(/Schritt \d+ von \d+/)[0];
  await p.click('.draft-actions a');
  await p.waitForSelector('.wizard-progress-label', {timeout:20000});
  await p.waitForTimeout(500);
  const jetzt = (await p.textContent('.wizard-progress-label')).trim();
  if (jetzt !== vorher) throw new Error(`${vorher} -> ${jetzt}`);
});

await step('auch der Knopf oben führt die Erstellung fort, statt neu anzufangen', async () => {
  await zurueckAufDieUebersicht();
  const knopf = (await p.textContent('.detail-header .button')).trim();
  if (!/fortsetzen/i.test(knopf)) throw new Error('Knopftext: ' + knopf);
});

await step('ein eingetragener Name erscheint auf der Karte', async () => {
  await p.click('.draft-actions a');
  await p.waitForSelector('.wizard-page', {timeout:20000});
  for (let i = 0; i < 12 && !(await p.$('#f-name')); i++) {
    const n = await p.$('#w-next'); if (!n) break;
    await n.click(); await p.waitForTimeout(350);
  }
  if (!(await p.$('#f-name'))) throw new Error('Namensfeld nicht erreicht');
  await p.fill('#f-name', 'Borin Eisenfaust');
  await p.waitForTimeout(400);
  await zurueckAufDieUebersicht();
  if (!(await karte()).includes('Borin Eisenfaust')) throw new Error(await karte());
});

await step('ein fertiggestellter Charakter räumt den Entwurf weg', async () => {
  await p.click('.draft-actions a');
  await p.waitForSelector('.wizard-page', {timeout:20000});
  for (let i = 0; i < 8 && !(await p.$('#w-finish')); i++) {
    const n = await p.$('#w-next'); if (!n) break;
    await n.click(); await p.waitForTimeout(350);
  }
  await p.click('#w-finish');
  await p.waitForTimeout(2500);
  await zurueckAufDieUebersicht();
  if (await p.$('.draft-card')) throw new Error('Entwurfskarte überlebt das Fertigstellen');
  if (await speicher()) throw new Error('Entwurf im Speicher überlebt das Fertigstellen');
  const namen = await p.$$eval('.character-card strong', (e) => e.map((x) => x.textContent.trim()));
  if (!namen.includes('Borin Eisenfaust')) throw new Error('Charakter fehlt: ' + namen.join(', '));
  const knopf = (await p.textContent('.detail-header .button')).trim();
  if (!/Neuer Charakter/.test(knopf)) throw new Error('Knopf bleibt auf Fortsetzen: ' + knopf);
});

await step('ein Entwurf lässt sich verwerfen, ohne die Charaktere anzutasten', async () => {
  await starte(/^Magier/, null);
  await zurueckAufDieUebersicht();
  if (!(await p.$('.draft-card'))) throw new Error('kein zweiter Entwurf');
  await p.click('#draft-discard');
  await p.waitForTimeout(500);
  if (await p.$('.draft-card')) throw new Error('Karte bleibt stehen');
  if (await speicher()) throw new Error('Speicher nicht geleert');
  const namen = await p.$$eval('.character-card strong', (e) => e.map((x) => x.textContent.trim()));
  if (!namen.includes('Borin Eisenfaust')) throw new Error('fertiger Charakter mit verworfen');
});

await step('ein Entwurf ohne Klasse und Volk hinterlässt keine Karte', async () => {
  // Nur die Stufe verstellen - das allein ist noch keine Erstellung.
  await p.goto(B + '#/characters/new');
  await p.waitForSelector('#w-lvl-plus', {timeout:20000});
  await p.click('#w-lvl-plus'); await p.waitForTimeout(300);
  await zurueckAufDieUebersicht();
  if (await p.$('.draft-card')) throw new Error('Karte für eine bloße Stufenwahl');
});

await step('die Bearbeitung eines fertigen Charakters legt keinen Entwurf an', async () => {
  const id = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:characters'))[0].id);
  await p.goto(B + '#/characters/' + id + '/edit');
  await p.waitForSelector('.wizard-page', {timeout:20000});
  await p.waitForTimeout(600);
  if (await speicher()) throw new Error('Bearbeiten schreibt in den Entwurfsspeicher');
  await zurueckAufDieUebersicht();
  if (await p.$('.draft-card')) throw new Error('Karte nach dem Bearbeiten');
});

await step('kein horizontaler Overflow, auch mobil', async () => {
  await starte();
  await zurueckAufDieUebersicht();
  let o = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (o > 2) throw new Error('Desktop scrollt um ' + o + 'px');
  await p.setViewportSize({width:390,height:844});
  await p.waitForTimeout(400);
  o = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (o > 2) throw new Error('Mobil scrollt um ' + o + 'px');
  await p.setViewportSize({width:1400,height:1000});
});

await step('keine Konsolenfehler', async () => {
  const echte = errs.filter(e => e.startsWith('PAGEERROR') || e.startsWith('CONSOLE'));
  if (echte.length) throw new Error(echte.slice(0,2).join(' | '));
});

await b.close();
process.exit(errs.length ? 1 : 0);
