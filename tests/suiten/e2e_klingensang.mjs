// Klingensang (Unterklasse des Magiers): Stufen, Merkmale und Übersetzung.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";

const b = await chromium.launch(BROWSER);
const p = await b.newPage({viewport:{width:1400,height:1000}});
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); }
  catch (e) { console.log('  FAIL ' + l + ' :: ' + String(e.message).split(String.fromCharCode(10)).slice(0,3).join(' | ')); errs.push(l); } };

await p.goto(B);
await p.waitForFunction(() => window.DND_DATA?.classes?.length && window.DND_RULES);
const sub = () => p.evaluate(() => {
  const s = window.DND_DATA.classes.find((c) => c.slug === 'wizard').subclasses.find((x) => x.slug === 'bladesinging');
  return s ? JSON.parse(JSON.stringify(s)) : null;
});

await step('Klingensang gehört zum Magier, einmal, mit Namen', async () => {
  const s = await sub();
  if (!s) throw new Error('fehlt');
  if (s.name !== 'Klingensang') throw new Error(s.name);
  const n = await p.evaluate(() => window.DND_DATA.classes.find((c) => c.slug === 'wizard').subclasses.filter((x) => x.slug === 'bladesinging').length);
  if (n !== 1) throw new Error('mehrfach: ' + n);
});

await step('Merkmale auf den Stufen 2, 6, 10 und 14, alle mit Text', async () => {
  const s = await sub();
  const erwartet = { 2: ['Ausbildung in Krieg und Gesang', 'Klingengesang'], 6: ['Zusätzlicher Angriff'], 10: ['Lied der Abwehr'], 14: ['Lied des Sieges'] };
  for (const [l, namen] of Object.entries(erwartet)) {
    const ist = (s.featuresByLevel[l] || []).map((f) => f.name);
    if (JSON.stringify(ist) !== JSON.stringify(namen)) throw new Error(l + ': ' + ist.join(','));
    for (const f of s.featuresByLevel[l]) if (!f.text) throw new Error(f.name + ' ohne Text');
  }
  if (Object.keys(s.featuresByLevel).length !== 4) throw new Error('zu viele Stufen');
});

await step('Klingengesang: 3 Meter Bewegungsbonus, ein Vielfaches von 1,5 m', async () => {
  const s = await sub();
  const t = s.featuresByLevel[2].find((f) => f.name === 'Klingengesang').text;
  if (!/um 3 Meter/.test(t)) throw new Error(t);
  if (/\b[0-9]+ ?(ft|Fuß)\b/.test(t)) throw new Error('imperial');
});

await step('Englisch: Unterklasse, Merkmalsnamen und -texte sind übersetzt', async () => {
  await p.evaluate(() => localStorage.setItem('dnd:sprache', 'en'));
  await p.goto(B);
  await p.waitForFunction(() => window.DND_DATA?.classes?.length && window.DND_I18N && window.DND_I18N.istEnglisch());
  await p.waitForTimeout(800);
  const r = await p.evaluate(() => {
    const s = window.DND_DATA.classes.find((c) => c.slug === 'wizard').subclasses.find((x) => x.slug === 'bladesinging');
    const T = (x) => window.DND_I18N.T(x);
    const out = { name: s.name, d: s.description, feats: [] };
    for (const arr of Object.values(s.featuresByLevel)) for (const f of arr) out.feats.push([T(f.name), T(f.text)]);
    return out;
  });
  if (r.name !== 'Bladesinging') throw new Error('Name: ' + r.name);
  if (!/dance/.test(r.d)) throw new Error('Beschreibung: ' + r.d);
  const deutsch = r.feats.filter(([n, t]) => /[äöüß]|\b(und|der|die|das|du|dein)\b/.test(n + ' ' + t));
  if (deutsch.length) throw new Error('deutsch geblieben: ' + deutsch.map((x) => x[0]).join(', '));
  if (!r.feats.some(([n]) => n === 'Bladesong')) throw new Error('Bladesong fehlt');
  await p.evaluate(() => localStorage.setItem('dnd:sprache', 'de'));
});

await step('keine Konsolenfehler', async () => {
  const echte = errs.filter(e => e.startsWith('PAGEERROR') || e.startsWith('CONSOLE'));
  if (echte.length) throw new Error(echte.slice(0,2).join(' | '));
});

await b.close();
process.exit(errs.length ? 1 : 0);
