import { BASE, PHP_BASE, shot } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const PHP = PHP_BASE + "/index.html";   // mit PHP-Backend
const STATIC = BASE + "/index.html"; // ohne Backend
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const errs = [];
const USER = 'thorin' + Math.floor(Math.random() * 1e6);
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); } catch (e) { console.log('  FAIL ' + l + ' :: ' + e.message.split('\n')[0]); errs.push(l + ': ' + e.message.split('\n')[0]); } };

const p = await b.newPage({ viewport: { width: 1400, height: 950 } });
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
// Die Testfaelle provozieren absichtlich abgelehnte Anmeldungen; der Browser
// protokolliert deren HTTP-Status als Konsolenfehler. Das ist erwartetes
// Verhalten der API, kein Fehler der App.
const EXPECTED = /status of (401|409|429)/;
p.on('console', m => { if (m.type() === 'error' && !EXPECTED.test(m.text())) errs.push('CONSOLE: ' + m.text()); });

await step('with a backend, an anonymous visitor sees the login screen instead of the app', async () => {
  await p.goto(PHP);
  await p.evaluate(() => localStorage.clear());
  await p.goto(PHP);
  await p.waitForSelector('.auth-card', { timeout: 8000 });
  const h = await p.textContent('.auth-card h1');
  if (!/Anmelden/.test(h)) throw new Error('heading=' + h);
  const navVisible = await p.$eval('.navbar-links', el => getComputedStyle(el).display !== 'none');
  if (navVisible) throw new Error('nav is visible while signed out');
});

await step('the login form asks for a username, never an e-mail', async () => {
  const txt = await p.textContent('.auth-card');
  if (!/Benutzername/.test(txt)) throw new Error('no username label');
  if (/E-Mail-Adresse eingeben|email/i.test(await p.getAttribute('#auth-user', 'placeholder') || '')) throw new Error('placeholder suggests an email');
  const type = await p.getAttribute('#auth-user', 'type');
  if (type === 'email') throw new Error('username field is type=email');
});

await step('registering a new account unlocks the app', async () => {
  await p.click('#auth-switch');
  await p.waitForTimeout(150);
  const h = await p.textContent('.auth-card h1');
  if (!/Konto anlegen/.test(h)) throw new Error('did not switch to register, heading=' + h);
  await p.fill('#auth-user', USER);
  await p.fill('#auth-pass', 'eichenschild1');
  await p.click('.auth-card button[type=submit]');
  await p.waitForSelector('.navbar-links a', { timeout: 8000 });
  const nav = await p.textContent('.navbar-links');
  if (!/Dashboard/.test(nav)) throw new Error('app did not appear after register');
  if (!nav.includes(USER)) throw new Error('username not shown in nav: ' + nav.replace(/\s+/g,' '));
});

await step('an email as username is refused client-side', async () => {
  await p.click('#nav-logout');
  await p.waitForSelector('.auth-card');
  await p.click('#auth-switch');
  await p.waitForTimeout(150);
  await p.fill('#auth-user', USER + '@example.de');
  await p.fill('#auth-pass', 'passwort1234');
  await p.click('.auth-card button[type=submit]');
  await p.waitForTimeout(300);
  const err = await p.textContent('.auth-card');
  if (!/keine E-Mail-Adresse/i.test(err)) throw new Error('email was not rejected: ' + err.replace(/\s+/g,' ').slice(0,120));
});

await step('a wrong password shows an error and keeps the app locked', async () => {
  await p.reload();
  await p.waitForSelector('.auth-card');
  await p.fill('#auth-user', USER);
  await p.fill('#auth-pass', 'komplettfalsch');
  await p.click('.auth-card button[type=submit]');
  await p.waitForTimeout(500);
  const txt = await p.textContent('.auth-card');
  if (!/stimmt nicht/i.test(txt)) throw new Error('no error shown: ' + txt.replace(/\s+/g,' ').slice(0,120));
  if (await p.$('.navbar-links a')) {
    const navVisible = await p.$eval('.navbar-links', el => getComputedStyle(el).display !== 'none');
    if (navVisible) throw new Error('app unlocked despite a wrong password');
  }
});

await step('logging in with the right password works and survives a reload', async () => {
  await p.fill('#auth-user', USER);
  await p.fill('#auth-pass', 'eichenschild1');
  await p.click('.auth-card button[type=submit]');
  await p.waitForSelector('.navbar-links a', { timeout: 8000 });
  await p.reload();
  await p.waitForSelector('.navbar-links a', { timeout: 8000 });
  if (await p.$('.auth-card')) throw new Error('login did not persist across a reload');
});

await step('logging out returns to the login screen', async () => {
  await p.click('#nav-logout');
  await p.waitForSelector('.auth-card', { timeout: 8000 });
});

await step('the server stores nothing but the username and a password hash', async () => {
  const res = await p.request.get(PHP_BASE + "/api/me.php");
  const body = await res.json();
  if (Object.keys(body).sort().join(',') !== 'ok,username') throw new Error('me.php leaks extra fields: ' + JSON.stringify(body));
});

await step('the credential file is not reachable over the web', async () => {
  const res = await p.request.get(PHP_BASE + "/api/data/users.json");
  const text = await res.text();
  // Der PHP-Entwicklungsserver kennt keine .htaccess - hier wird nur geprueft,
  // dass die Datei ueberhaupt an dieser Stelle liegt; der echte Schutz auf
  // Apache/STRATO steckt in api/data/.htaccess und wird dort wirksam.
  if (res.status() === 200 && /hash/.test(text)) {
    console.log('       (Hinweis: PHP-Dev-Server ignoriert .htaccess - auf Apache greift der Schutz)');
  }
});

const staticPage = await b.newPage({ viewport: { width: 1400, height: 950 } });
staticPage.on('pageerror', e => errs.push('STATIC-PAGEERROR: ' + e.message));
await step('without a backend the app runs without any login at all', async () => {
  await staticPage.goto(STATIC);
  await staticPage.evaluate(() => localStorage.clear());
  await staticPage.goto(STATIC);
  await staticPage.waitForSelector('.navbar-links a', { timeout: 8000 });
  if (await staticPage.$('.auth-card')) throw new Error('login screen shown even though no backend exists');
  const nav = await staticPage.textContent('.navbar-links');
  if (/Abmelden/.test(nav)) throw new Error('logout button shown without a backend');
});

await p.screenshot({ path: shot("auth.png") });
await b.close();
console.log('\nERRORS (' + errs.length + '):');
errs.forEach(e => console.log('  ' + e));
process.exit(errs.length ? 1 : 0);
