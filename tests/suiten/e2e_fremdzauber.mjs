// Zauber aus fremden Klassenlisten: Pakt des Buches, Buch der Uralten
// Geheimnisse und die Magischen Geheimnisse des Barden. Bis v1.8.3 gab es
// dafür nur den Merkmalstext - der Zaubervorrat filterte überall hart auf
// die eigene Klassenliste.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";

const b = await chromium.launch(BROWSER);
const p = await b.newPage({viewport:{width:1500,height:1000}});
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); }
  catch (e) { console.log('  FAIL ' + l + ' :: ' + String(e.message).split(String.fromCharCode(10)).slice(0,3).join(' | ')); errs.push(l); } };

await p.goto(B);
await p.waitForFunction(() => window.DND_RULES && window.DND_SHEET && window.DND_DATA?.spells?.length);

const gewaehrungen = (c) => p.evaluate((x) =>
  window.DND_RULES.extraSpellGrants(x).map((g) => ({ key: g.key, anzahl: g.anzahl, klasse: g.classSlug })), c);

const hexer = (level, fc, extra) => ({
  id: 'fz', name: 'Hexer', className: 'warlock',
  classes: [{ classSlug: 'warlock', level, subclass: 'the-fiend' }],
  abilities: { strength: 10, dexterity: 14, constitution: 14, intelligence: 10, wisdom: 10, charisma: 16 },
  race: 'human', background: 'sage', skillProficiencies: [], languages: ['Gemeinsprache'],
  inventory: [], notes: [], hp: { current: 32, max: 32, temp: 0 }, currency: {}, conditions: [],
  knownSpellIds: ['srd-eldritch-blast', 'phb-hex'],
  preparedSpellIds: ['srd-eldritch-blast', 'phb-hex'],
  featureChoices: fc || {}, extraSpells: extra || {},
});
const PAKT = { 'warlock:3:Paktgabe:1': ['Pakt des Buches'] };

// --- Wann es die Gewährung gibt -----------------------------------------
await step('ohne Pakt des Buches gibt es keine fremden Zauber', async () => {
  const g = await gewaehrungen(hexer(5, {}));
  if (g.length) throw new Error(JSON.stringify(g));
});

await step('mit Pakt des Buches drei Zaubertricks ab Stufe 3', async () => {
  const zu = await gewaehrungen(hexer(2, PAKT));
  if (zu.length) throw new Error('schon auf Stufe 2: ' + JSON.stringify(zu));
  const g = await gewaehrungen(hexer(3, PAKT));
  if (g.length !== 1) throw new Error(JSON.stringify(g));
  if (g[0].key !== 'warlock:buch' || g[0].anzahl !== 3) throw new Error(JSON.stringify(g));
});

await step('das Buch der Uralten Geheimnisse gibt zwei Rituale', async () => {
  const g = await gewaehrungen(hexer(5, { 'warlock:2:Schauerliche Anrufungen:0': ['Buch der Uralten Geheimnisse'] }));
  if (g.length !== 1 || g[0].key !== 'warlock:rituale' || g[0].anzahl !== 2) throw new Error(JSON.stringify(g));
});

await step('die Magischen Geheimnisse des Barden kommen auf 10, 14 und 18', async () => {
  const barde = (level) => ({ className: 'bard', classes: [{ classSlug: 'bard', level, subclass: 'lore' }],
    abilities: { strength: 10, dexterity: 14, constitution: 14, intelligence: 10, wisdom: 10, charisma: 18 },
    race: 'human', knownSpellIds: [], preparedSpellIds: [], featureChoices: {}, extraSpells: {} });
  const zahl = async (l) => (await gewaehrungen(barde(l))).length;
  const r = [await zahl(9), await zahl(10), await zahl(14), await zahl(18)];
  if (r.join() !== '0,1,2,3') throw new Error(r.join(','));
});

// --- Was gewählt werden darf --------------------------------------------
await step('zur Wahl steht der Vorrat aller Klassen, nicht nur der eigene', async () => {
  const r = await p.evaluate((c) => {
    const g = window.DND_RULES.extraSpellGrants(c)[0];
    const alle = window.DND_DATA.spells.filter((sp) => g.passt(sp));
    return { gesamt: alle.length,
             eigene: alle.filter((sp) => (sp.classes || []).includes('warlock')).length,
             fremde: alle.filter((sp) => !(sp.classes || []).includes('warlock')).length };
  }, hexer(5, PAKT));
  if (r.gesamt !== r.eigene + r.fremde) throw new Error(JSON.stringify(r));
  if (r.fremde < 10) throw new Error('kaum fremde Tricks: ' + JSON.stringify(r));
});

await step('ein unpassender Eintrag wird verworfen, ein zu langer gekappt', async () => {
  const r = await p.evaluate((c) => {
    const R = window.DND_RULES, g = R.extraSpellGrants(c)[0];
    // Feuerball ist kein Zaubertrick, "quatsch" gibt es nicht, und vier sind
    // einer zu viel.
    const mit = { ...c, extraSpells: { 'warlock:buch': ['srd-fireball', 'quatsch',
      'srd-acid-splash', 'srd-chill-touch', 'srd-dancing-lights', 'srd-light'] } };
    return R.extraSpellsFor(mit, g).map((sp) => sp.name);
  }, hexer(5, PAKT));
  if (r.length !== 3) throw new Error('Anzahl: ' + r.length + ' (' + r.join(', ') + ')');
  if (r.some((n) => /Feuerball/.test(n))) throw new Error('Feuerball durchgerutscht');
});

await step('das Buch der Uralten Geheimnisse nimmt nur Rituale des 1. Grades', async () => {
  const r = await p.evaluate((c) => {
    const R = window.DND_RULES;
    const g = R.extraSpellGrants(c).find((x) => x.key === 'warlock:rituale');
    const erlaubt = window.DND_DATA.spells.filter((sp) => g.passt(sp));
    return { anzahl: erlaubt.length,
             falscherGrad: erlaubt.filter((sp) => sp.level !== 1).length,
             ohneRitual: erlaubt.filter((sp) => !sp.mechanics?.rit).length };
  }, hexer(5, { 'warlock:2:Schauerliche Anrufungen:0': ['Buch der Uralten Geheimnisse'] }));
  if (!r.anzahl) throw new Error('keine Rituale gefunden');
  if (r.falscherGrad || r.ohneRitual) throw new Error(JSON.stringify(r));
});

// --- Wirkung -------------------------------------------------------------
await step('die fremden Zaubertricks stehen auf dem Bogen', async () => {
  const r = await p.evaluate(async (c) => {
    const bytes = await window.DND_SHEET.fillSheet(c);
    const form = (await PDFLib.PDFDocument.load(bytes)).getForm();
    const namen = [];
    for (let i = 0; i < 29; i++) {
      const n = i === 0 ? 'SPELL NAME' : 'SPELL NAME' + (i - 1);
      try { const v = form.getTextField(n).getText(); if (v) namen.push(v); } catch { /* Feld fehlt */ }
    }
    return namen;
  }, hexer(5, PAKT, { 'warlock:buch': ['srd-acid-splash', 'srd-chill-touch', 'srd-dancing-lights'] }));
  for (const n of ['Säurespritzer', 'Kalte Hand', 'Tanzende Lichter']) {
    if (!r.includes(n)) throw new Error(n + ' fehlt: ' + r.join(', '));
  }
});

await step('sie zählen nicht gegen die eigenen Zaubertricks', async () => {
  const r = await p.evaluate((c) => {
    const a = window.DND_RULES.spellSelection(c, { intelligence: 0, wisdom: 0, charisma: 3 })[0];
    return { eigene: a.bereitTricks.length, max: a.maxCantrips, extra: a.extra.length };
  }, hexer(5, PAKT, { 'warlock:buch': ['srd-acid-splash', 'srd-chill-touch', 'srd-dancing-lights'] }));
  if (r.extra !== 3) throw new Error('Extras: ' + r.extra);
  // Der Hexenmeister hat auf Stufe 5 drei eigene Zaubertricks; einer ist im
  // Vorrat. Die drei aus dem Buch dürfen diese Zahl nicht anheben.
  if (r.eigene !== 1) throw new Error('eigene Tricks: ' + r.eigene);
  if (r.max !== 3) throw new Error('Kappe: ' + r.max);
});

await step('ohne Wahl bleibt der Bogen wie zuvor', async () => {
  const r = await p.evaluate((c) => window.DND_RULES
    .activeSpells(c, { intelligence: 0, wisdom: 0, charisma: 3 }).map((s) => s.name), hexer(5, {}));
  if (r.length !== 2) throw new Error(r.join(', '));
});

// --- Assistent -----------------------------------------------------------
await step('der Assistent bietet die Auswahl an und merkt sie sich', async () => {
  await p.goto(B);
  await p.evaluate(() => localStorage.clear());
  await p.goto(B + '#/characters/new');
  await p.waitForSelector('#w-continue', {timeout:20000});
  await p.getByRole('button', { name: /^Hexenmeister/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByRole('button', { name: /^Mensch/ }).first().click();
  await p.waitForTimeout(300);
  for (let i = 0; i < 4; i++) { await p.click('#w-lvl-plus'); await p.waitForTimeout(120); }
  await p.click('#w-continue');
  await p.waitForTimeout(500);
  for (let i = 0; i < 14; i++) {
    if (/Wahlen/.test((await p.textContent('.wizard-head .ornate')).trim())) break;
    const n = await p.$('#w-next'); if (!n) break;
    await n.click(); await p.waitForTimeout(350);
  }
  const gesetzt = await p.evaluate(() => {
    const i = [...document.querySelectorAll('[data-merkmal]')].find((x) => x.value === 'Pakt des Buches');
    if (!i) return false; i.click(); return true;
  });
  if (!gesetzt) throw new Error('Pakt des Buches nicht wählbar');
  await p.waitForTimeout(500);
  // Die Zauber aus fremden Listen haengen an der KLASSE, nicht an einer
  // Stufe - sie stehen deshalb auf dem LETZTEN Zauberschirm dieser Klasse.
  // Also durchlaufen, bis der Abschnitt auftaucht.
  let ueberschrift = null;
  for (let i = 0; i < 14; i++) {
    ueberschrift = await p.evaluate(() =>
      [...document.querySelectorAll('h4')].map((h) => h.textContent.trim()).find((t) => /Buch der Schatten/.test(t)));
    if (ueberschrift) break;
    const kopf = (await p.textContent('.wizard-head .ornate')).trim();
    if (kopf === 'Zauber') { const o = await p.$('#w-optimize'); if (o) { await o.click(); await p.waitForTimeout(300); } }
    const n = await p.$('#w-next'); if (!n) break;
    await n.click(); await p.waitForTimeout(400);
  }
  if (!ueberschrift) throw new Error('kein Abschnitt für das Buch, zuletzt: '
    + (await p.textContent('.wizard-head .ornate')).trim());
  // Einzeln anklicken: jeder Klick zeichnet den Schirm neu, danach sind die
  // Knoten aus demselben evaluate() ungueltig.
  const gewaehlt = [];
  for (let k = 0; k < 3; k++) {
    const name = await p.evaluate(() => {
      const h4 = [...document.querySelectorAll('h4')].find((x) => /Buch der Schatten/.test(x.textContent));
      if (!h4) return null;
      let el = h4, box = null;
      while ((el = el.nextElementSibling)) { if (el.querySelector?.('.picker-choose')) { box = el; break; } }
      if (!box) return null;
      const it = [...box.querySelectorAll('.picker-item')]
        .find((x) => !x.classList.contains('chosen') && !x.querySelector('input:checked'));
      if (!it) return null;
      const n = it.querySelector('.picker-name').textContent.trim();
      (it.querySelector('.picker-choose') || it).click();
      return n;
    });
    if (!name) break;
    gewaehlt.push(name);
    await p.waitForTimeout(450);
  }
  if (gewaehlt.length !== 3) throw new Error('keine Auswahl möglich: ' + JSON.stringify(gewaehlt));
  await p.waitForTimeout(600);
  const gespeichert = await p.evaluate(() =>
    (JSON.parse(localStorage.getItem('dnd:wizardDraft') || '{}').extraSpells || {})['warlock:buch']);
  if (!gespeichert || gespeichert.length !== 3) throw new Error('nicht gespeichert: ' + JSON.stringify(gespeichert));
});

await step('die Schnellerstellung füllt die Gewährung mit aus', async () => {
  const r = await p.evaluate(() => {
    const d = window.DND_WIZARD.emptyDraft();
    d.className = 'warlock'; d.race = 'human'; d.targetLevel = 5;
    d.featureChoices = { 'warlock:3:Paktgabe:1': ['Pakt des Buches'] };
    window.DND_WIZARD.autoFill(d);
    return (d.extraSpells || {})['warlock:buch'] || [];
  });
  if (r.length !== 3) throw new Error(JSON.stringify(r));
});

await step('kein horizontaler Overflow im Zauberschritt, auch mobil', async () => {
  await p.setViewportSize({width:390,height:844});
  await p.waitForTimeout(500);
  const o = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (o > 2) throw new Error('Overflow: ' + o + 'px');
  await p.setViewportSize({width:1500,height:1000});
});

await step('keine Konsolenfehler', async () => {
  const echte = errs.filter(e => e.startsWith('PAGEERROR') || e.startsWith('CONSOLE'));
  if (echte.length) throw new Error(echte.slice(0,2).join(' | '));
});

await b.close();
process.exit(errs.length ? 1 : 0);
