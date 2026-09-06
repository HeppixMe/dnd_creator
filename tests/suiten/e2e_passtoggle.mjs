import { PHP_BASE, shot } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = PHP_BASE + "/index.html";
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); } catch (e) { console.log('  FAIL ' + l + ' :: ' + e.message.split('\n')[0]); errs.push(l); } };

await p.goto(B);
await p.evaluate(() => localStorage.clear());
await p.goto(B);
await p.waitForSelector('#auth-form');

const type = () => p.$eval('#auth-pass', el => el.type);
// Zustand herstellen statt annehmen - die Schritte bauen sonst aufeinander auf
// und ein umgeschaltetes Feld aus dem vorherigen Schritt kippt den naechsten.
async function ensureVisible(want) {
  if ((await type() === 'text') !== want) { await p.click('#auth-pass-toggle'); await p.waitForTimeout(120); }
}

await step('Passwort ist zunächst verborgen', async () => {
  if (await type() !== 'password') throw new Error('type=' + await type());
  if (!await p.$('#auth-pass-toggle')) throw new Error('kein Auge-Knopf');
});

await step('Klick aufs Auge zeigt das Passwort im Klartext', async () => {
  await p.fill('#auth-pass', 'GeheimesWort9');
  await p.click('#auth-pass-toggle');
  await p.waitForTimeout(120);
  if (await type() !== 'text') throw new Error('type=' + await type());
  const v = await p.$eval('#auth-pass', el => el.value);
  if (v !== 'GeheimesWort9') throw new Error('Eingabe verloren: ' + v);
  const pressed = await p.$eval('#auth-pass-toggle', el => el.getAttribute('aria-pressed'));
  if (pressed !== 'true') throw new Error('aria-pressed=' + pressed);
});

await step('erneuter Klick verbirgt es wieder', async () => {
  await p.click('#auth-pass-toggle');
  await p.waitForTimeout(120);
  if (await type() !== 'password') throw new Error('type=' + await type());
  const label = await p.$eval('#auth-pass-toggle', el => el.getAttribute('aria-label'));
  if (!/anzeigen/.test(label)) throw new Error('aria-label=' + label);
});

await step('Fokus und Schreibmarke bleiben beim Umschalten erhalten', async () => {
  await p.fill('#auth-pass', 'abcdefghij');
  await p.$eval('#auth-pass', el => el.setSelectionRange(4, 4));
  await p.click('#auth-pass-toggle');
  await p.waitForTimeout(120);
  const focused = await p.evaluate(() => document.activeElement.id);
  if (focused !== 'auth-pass') throw new Error('Fokus bei: ' + focused);
  const caret = await p.$eval('#auth-pass', el => el.selectionStart);
  if (caret !== 4) throw new Error('Schreibmarke bei ' + caret + ' statt 4');
  // Weitertippen muss an der Stelle landen, nicht am Ende
  await p.keyboard.type('X');
  const v = await p.$eval('#auth-pass', el => el.value);
  if (v !== 'abcdXefghij') throw new Error('Eingabe landete falsch: ' + v);
});

await step('Wechsel zu „Konto anlegen" verbirgt das Passwort wieder', async () => {
  await ensureVisible(true);
  if (await type() !== 'text') throw new Error('Vorbedingung: nicht sichtbar');
  await p.click('#auth-switch');
  await p.waitForTimeout(250);
  if (await type() !== 'password') throw new Error('blieb sichtbar: ' + await type());
});

await step('das Auge überdeckt den Text nicht', async () => {
  const gap = await p.evaluate(() => {
    const i = document.querySelector('#auth-pass');
    const btn = document.querySelector('#auth-pass-toggle');
    const ir = i.getBoundingClientRect(), br = btn.getBoundingClientRect();
    const padRight = parseFloat(getComputedStyle(i).paddingRight);
    return { textEnd: ir.right - padRight, btnLeft: br.left, inside: br.right <= ir.right + 1 };
  });
  if (gap.textEnd > gap.btnLeft + 1) throw new Error('Text läuft unter den Knopf');
  if (!gap.inside) throw new Error('Knopf ragt aus dem Feld');
});

await step('Registrierung funktioniert weiterhin', async () => {
  // Sicherstellen, dass wir wirklich im Konto-anlegen-Modus sind.
  const label = await p.textContent('#auth-form button[type=submit]');
  if (!/Konto anlegen/.test(label)) { await p.click('#auth-switch'); await p.waitForTimeout(250); }
  await p.fill('#auth-user', 'sicht' + Math.floor(Math.random() * 1e6));
  await p.fill('#auth-pass', 'geheim12345');
  await p.click('#auth-form button[type=submit]');
  await p.waitForTimeout(2500);
  if (await p.$('#auth-form')) throw new Error('Formular noch da – ' + (await p.textContent('.error').catch(() => 'ohne Fehlermeldung')));
});

await p.screenshot({ path: shot("passtoggle.png") });
await b.close();
console.log('\nERRORS (' + errs.length + '):');
errs.forEach(e => console.log('  ' + e));
process.exit(errs.length ? 1 : 0);
