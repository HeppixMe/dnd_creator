// Inhalte aus Xanathars Ratgeber und Tashas Kessel: Unterklassen, Artifizier, Zauber.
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

const warte = () => p.waitForFunction(() => window.DND_DATA?.classes?.length && window.DND_RULES);
await p.goto(B);
await warte();

// Je Klasse die neuen Unterklassen (Quelle: Xanathar bzw. Tasha).
const ERWARTET = {
  barbarian: ['path-of-the-ancestral-guardian', 'path-of-the-zealot', 'path-of-the-beast', 'path-of-the-storm-herald', 'path-of-wild-magic'],
  bard: ['college-of-glamour', 'college-of-eloquence', 'college-of-creation'],
  cleric: ['forge-domain', 'grave-domain', 'order-domain', 'peace-domain', 'twilight-domain'],
  druid: ['circle-of-dreams', 'circle-of-wildfire', 'circle-of-spores', 'circle-of-stars'],
  fighter: ['samurai', 'cavalier', 'psi-warrior', 'arcane-archer', 'rune-knight'],
  monk: ['way-of-the-drunken-master', 'way-of-mercy', 'way-of-the-kensei', 'way-of-the-sun-soul', 'way-of-the-long-death', 'way-of-the-astral-self'],
  paladin: ['oath-of-conquest', 'oath-of-redemption', 'oath-of-glory', 'oath-of-the-watchers'],
  ranger: ['gloom-stalker', 'fey-wanderer', 'horizon-walker', 'monster-slayer', 'swarmkeeper'],
  rogue: ['mastermind', 'phantom', 'inquisitive', 'scout', 'swashbuckler', 'soulknife'],
  sorcerer: ['divine-soul', 'shadow-magic', 'aberrant-mind', 'clockwork-soul', 'storm-sorcery'],
  warlock: ['the-celestial', 'the-hexblade', 'the-fathomless', 'the-genie'],
  wizard: ['war-magic', 'order-of-scribes'],
  artificer: ['alchemist', 'armorer', 'artillerist', 'battle-smith'],
};

await step('Neue Unterklassen sind je einmal da und haben Merkmale mit Text', async () => {
  const fehl = await p.evaluate((erw) => {
    const out = [];
    for (const [k, slugs] of Object.entries(erw)) {
      const c = window.DND_DATA.classes.find((x) => x.slug === k);
      if (!c) { out.push('Klasse fehlt: ' + k); continue; }
      for (const s of slugs) {
        const n = (c.subclasses || []).filter((x) => x.slug === s);
        if (n.length !== 1) { out.push(k + '/' + s + ': ' + n.length + 'x'); continue; }
        const fb = n[0].featuresByLevel || {};
        if (!Object.keys(fb).length) out.push(k + '/' + s + ': keine Merkmale');
        for (const arr of Object.values(fb)) for (const f of arr) if (!f.name || !f.text || f.text.length < 30) out.push(k + '/' + s + ': ' + f.name + ' ohne Text');
        if (!n[0].description) out.push(k + '/' + s + ': ohne Beschreibung');
      }
    }
    return out;
  }, ERWARTET);
  if (fehl.length) throw new Error(fehl.slice(0, 5).join(' ; '));
});

await step('Artifizier: Klassendaten und Regeln', async () => {
  const r = await p.evaluate(() => {
    const c = window.DND_DATA.classes.find((x) => x.slug === 'artificer');
    const R = window.DND_RULES;
    return {
      hitDie: c.hitDie, sub: c.subclassLevel,
      slots1: R.spellSlotsFor('artificer', 1), slots5: R.spellSlotsFor('artificer', 5),
      tricks: [R.cantripsFor('artificer', 1), R.cantripsFor('artificer', 10), R.cantripsFor('artificer', 14)],
      bereit: R.spellsKnownFor('artificer', 5, 3),
      regeln: !!R.CLASS_RULES.artificer, ml: R.casterLevelOf([{ classSlug: 'artificer', level: 5 }]),
    };
  });
  if (r.hitDie !== 8 || r.sub !== 3) throw new Error(JSON.stringify(r));
  if (r.slots1[0] !== 2 || r.slots5.slice(0, 2).join() !== '4,2') throw new Error('Plätze ' + JSON.stringify(r));
  if (r.tricks.join() !== '2,3,4') throw new Error('Tricks ' + r.tricks);
  if (r.bereit !== 5) throw new Error('vorbereitet ' + r.bereit);
  if (!r.regeln || r.ml !== 3) throw new Error('Regeln/Multiklasse ' + JSON.stringify(r));
});

await step('Artifizier hat eine Zauberliste und die neuen Zauber', async () => {
  const r = await p.evaluate(() => {
    const D = window.DND_DATA;
    const liste = D.spells.filter((s) => (s.classes || []).includes('artificer'));
    const slugs = new Set(D.spells.map((s) => s.slug));
    const doppelt = D.spells.length - slugs.size;
    const neu = D.spells.filter((s) => /^(xge|tce)-/.test(s.slug));
    return { n: liste.length, doppelt, neu: neu.length, ohne: neu.filter((s) => !s.description || !s.school || s.level == null).map((s) => s.slug) };
  });
  if (r.n < 60) throw new Error('Artifizier-Liste zu kurz: ' + r.n);
  if (r.doppelt) throw new Error('doppelte Zauber-Slugs: ' + r.doppelt);
  if (r.neu < 40) throw new Error('zu wenige neue Zauber: ' + r.neu);
  if (r.ohne.length) throw new Error('unvollständig: ' + r.ohne.join(','));
});

await step('Entfernungen der neuen Zauber sind Vielfache von 1,5 m', async () => {
  const bad = await p.evaluate(() => window.DND_DATA.spells.filter((s) => /^(xge|tce)-/.test(s.slug)).filter((s) => {
    const m = String(s.range || '').match(/^([0-9]+(?:,[0-9]+)?) ?m(?:eter)?\b/);
    if (!m) return false;
    const v = parseFloat(m[1].replace(',', '.'));
    return Math.abs(v / 1.5 - Math.round(v / 1.5)) > 1e-9;
  }).map((s) => s.slug + ':' + s.range));
  if (bad.length) throw new Error(bad.join(', '));
});

await step('Englisch: neue Unterklassen, Zauber und Artifizier übersetzt', async () => {
  await p.evaluate(() => localStorage.setItem('dnd:sprache', 'en'));
  await p.goto(B);
  await p.waitForFunction(() => window.DND_DATA?.classes?.length && window.DND_I18N && window.DND_I18N.istEnglisch());
  await p.waitForTimeout(1500);
  const r = await p.evaluate((erw) => {
    const D = window.DND_DATA, T = (x) => window.DND_I18N.T(x);
    const reste = [];
    const deutsch = (t) => /[äöüß]|\b(und|der|dein|deine|wenn|oder|nicht|eine|einen|auf)\b/.test(t || '');
    for (const [k, slugs] of Object.entries(erw)) {
      const c = D.classes.find((x) => x.slug === k);
      for (const s of slugs) {
        const u = c.subclasses.find((x) => x.slug === s);
        if (deutsch(u.name) || deutsch(u.description)) reste.push(k + '/' + s);
        for (const arr of Object.values(u.featuresByLevel)) for (const f of arr) {
          if (deutsch(T(f.name)) || deutsch(T(f.text))) reste.push(s + ':' + f.name);
        }
      }
    }
    const art = D.classes.find((x) => x.slug === 'artificer');
    for (const arr of Object.values(art.featuresByLevel)) for (const f of arr) if (deutsch(T(f.name)) || deutsch(T(f.text))) reste.push('artificer:' + f.name);
    const zaub = D.spells.filter((s) => /^(xge|tce)-/.test(s.slug)).filter((s) => deutsch(s.name) || deutsch(s.description)).map((s) => s.slug);
    return { reste, zaub, name: art.name };
  }, ERWARTET);
  if (r.name !== 'Artificer') throw new Error('Name: ' + r.name);
  if (r.reste.length) throw new Error('deutsche Reste: ' + r.reste.slice(0, 6).join(', '));
  if (r.zaub.length) throw new Error('Zauber deutsch: ' + r.zaub.slice(0, 6).join(', '));
  await p.evaluate(() => localStorage.setItem('dnd:sprache', 'de'));
});

await step('keine Konsolenfehler', async () => {
  const echte = errs.filter(e => e.startsWith('PAGEERROR') || e.startsWith('CONSOLE'));
  if (echte.length) throw new Error(echte.slice(0,2).join(' | '));
});

await b.close();
process.exit(errs.length ? 1 : 0);
