// Die Bremse beim Anlegen von Konten.
//
// Anmeldungen sind je Konto gebremst; das Anlegen war es gar nicht - ein
// Skript konnte die Benutzerdatei in beliebiger Geschwindigkeit vollschreiben.
import { PHP_BASE, REPO } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

// Andere Suiten legen im selben Durchgang ebenfalls Konten an und zaehlen
// damit gegen dasselbe Fenster. Damit diese Suite unabhaengig von der
// Reihenfolge prueft, setzt sie NUR den Zaehler zurueck - die Konten der
// anderen Suiten bleiben stehen.
const USER_FILE = path.join(REPO, 'api', 'data', 'users.json');
function zaehlerZuruecksetzen() {
  if (!fs.existsSync(USER_FILE)) return;
  try {
    const users = JSON.parse(fs.readFileSync(USER_FILE, 'utf8'));
    if (users && typeof users === 'object' && users['#bremse']) {
      delete users['#bremse'];
      fs.writeFileSync(USER_FILE, JSON.stringify(users, null, 2));
    }
  } catch { /* leere oder kaputte Datei: dann gibt es auch keinen Zaehler */ }
}

const b = await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p = await b.newPage();
const errs = [];
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); }
  catch (e) { console.log('  FAIL ' + l + ' :: ' + String(e.message).split(String.fromCharCode(10))[0]); errs.push(l); } };

const anlegen = (name) => p.request.post(PHP_BASE + '/api/register.php', {
  data: { username: name, password: 'passwort-lang-genug' },
  failOnStatusCode: false,
});
const marke = 'bremse' + Math.floor(Math.random() * 1e6);
const GRENZE = 20;   // muss zu REGISTER_MAX in api/_bootstrap.php passen
zaehlerZuruecksetzen();

await step('bis zur Grenze gehen die Konten durch', async () => {
  for (let i = 1; i <= GRENZE; i++) {
    const r = await anlegen(marke + i);
    if (r.status() !== 201) throw new Error(`Versuch ${i}: HTTP ${r.status()} – ${await r.text()}`);
  }
});

await step('der Versuch darüber wird mit 429 abgewiesen', async () => {
  const r = await anlegen(marke + 'x');
  if (r.status() !== 429) throw new Error('HTTP ' + r.status());
  const body = await r.json();
  if (!/Zu viele/.test(body.error || body.message || JSON.stringify(body))) throw new Error(JSON.stringify(body));
});

await step('auch ein schon vergebener Name zählt gegen die Bremse', async () => {
  // Sonst könnte ein Skript beliebig oft Namen durchprobieren, ohne gezählt
  // zu werden - die Zählung läuft deshalb in einem eigenen Durchgang.
  const r = await anlegen(marke + '1');
  if (r.status() !== 429) throw new Error('HTTP ' + r.status() + ' statt 429');
});

await step('das angelegte Konto funktioniert', async () => {
  const r = await p.request.post(PHP_BASE + '/api/login.php', {
    data: { username: marke + '1', password: 'passwort-lang-genug' }, failOnStatusCode: false });
  if (r.status() !== 200) throw new Error('Anmeldung: HTTP ' + r.status());
});

// Und aufraeumen: diese Suite verbraucht das Fenster absichtlich bis zum
// Anschlag. Bliebe der Zaehler stehen, liefe jede Konto-Suite danach gegen
// die Bremse - egal in welcher Reihenfolge sie drankommt.
zaehlerZuruecksetzen();

await b.close();
process.exit(errs.length ? 1 : 0);
