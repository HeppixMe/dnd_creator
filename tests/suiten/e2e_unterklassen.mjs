// Unterklassen quer über alle Klassen: Keine Klasse darf eine
// Unterklassenstufe versprechen, die sie nicht einlösen kann - und der
// Bluthexer bekommt seine vier Orden samt Merkmalen bis Stufe 20.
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

// --- Quer über alle Klassen ---------------------------------------------
await step('keine Klasse verspricht eine Unterklassenstufe ohne Unterklassen', async () => {
  // Die Ersatzregel in rulesFor() trug fest "3" ein - auch für die
  // Homebrew-Klassen ohne jede Unterklasse. Die Zeitleiste meldete daraufhin
  // "Unterklasse offen", und die Auswahl daneben war eine Sackgasse.
  const schuldige = await p.evaluate(() => window.DND_DATA.classes
    .filter((c) => !(c.subclasses || []).length && (window.DND_RULES.rulesFor(c.slug) || {}).subclassLevel != null)
    .map((c) => c.slug));
  if (schuldige.length) throw new Error(schuldige.length + ': ' + schuldige.slice(0,5).join(', '));
});

await step('jede Klasse mit Unterklassen nennt auch, ab welcher Stufe', async () => {
  const ohne = await p.evaluate(() => window.DND_DATA.classes
    .filter((c) => (c.subclasses || []).length && (window.DND_RULES.rulesFor(c.slug) || {}).subclassLevel == null)
    .map((c) => c.slug));
  if (ohne.length) throw new Error(ohne.join(', '));
});

await step('jede Unterklasse trägt einen eigenen Namen und Merkmale', async () => {
  const fehler = await p.evaluate(() => {
    const out = [];
    for (const c of window.DND_DATA.classes) {
      const namen = (c.subclasses || []).map((s) => s.name);
      if (new Set(namen).size !== namen.length) out.push(c.slug + ': doppelte Namen');
      for (const s of c.subclasses || []) {
        if (!s.name || !s.slug) out.push(c.slug + ': Unterklasse ohne Name/Slug');
        if (!Object.keys(s.featuresByLevel || {}).length) out.push(c.slug + '/' + s.slug + ': keine Merkmale');
      }
    }
    return out;
  });
  if (fehler.length) throw new Error(fehler.slice(0,5).join(' | '));
});

await step('jede Unterklasse hat ein Merkmal auf der Unterklassenstufe ihrer Klasse', async () => {
  const fehler = await p.evaluate(() => {
    const out = [];
    for (const c of window.DND_DATA.classes) {
      const lvl = (window.DND_RULES.rulesFor(c.slug) || {}).subclassLevel;
      if (lvl == null) continue;
      for (const s of c.subclasses || []) {
        if (!(s.featuresByLevel || {})[String(lvl)]) out.push(`${c.slug}/${s.slug}: nichts auf Stufe ${lvl}`);
      }
    }
    return out;
  });
  if (fehler.length) throw new Error(fehler.slice(0,5).join(' | '));
});

// --- Bluthexer -----------------------------------------------------------
await step('der Bluthexer hat vier Orden', async () => {
  const r = await p.evaluate(() => {
    const c = window.DND_DATA.classes.find((x) => x.slug === 'homebrew-blood-hunter');
    return { n: (c.subclasses || []).length, namen: (c.subclasses || []).map((s) => s.name),
             lvl: (window.DND_RULES.rulesFor('homebrew-blood-hunter') || {}).subclassLevel };
  });
  if (r.n !== 4) throw new Error('Orden: ' + r.n);
  if (r.lvl !== 3) throw new Error('Unterklassenstufe: ' + r.lvl);
  for (const n of ['Orden des Geisterschlächters', 'Orden des Lykaners', 'Orden der ruchlosen Seele', 'Orden des Mutanten']) {
    if (!r.namen.includes(n)) throw new Error('fehlt: ' + n + ' (' + r.namen.join(', ') + ')');
  }
});

await step('jeder Orden liefert auf 3, 7, 11, 15 und 18 ein Merkmal', async () => {
  const fehler = await p.evaluate(() => {
    const c = window.DND_DATA.classes.find((x) => x.slug === 'homebrew-blood-hunter');
    const out = [];
    for (const s of c.subclasses) {
      for (const lvl of [3, 7, 11, 15, 18]) {
        if (!(s.featuresByLevel || {})[String(lvl)]?.length) out.push(`${s.slug}: Stufe ${lvl}`);
      }
    }
    return out;
  });
  if (fehler.length) throw new Error(fehler.join(', '));
});

await step('die Klasse selbst hat Merkmale bis Stufe 20, nicht nur bis 2', async () => {
  const r = await p.evaluate(() => {
    const c = window.DND_DATA.classes.find((x) => x.slug === 'homebrew-blood-hunter');
    const stufen = Object.keys(c.featuresByLevel || {}).map(Number).sort((a, b) => a - b);
    return { stufen, hoechste: stufen[stufen.length - 1],
             extra: (c.featuresByLevel['5'] || []).map((f) => f.name || f) };
  });
  if (r.hoechste !== 20) throw new Error('höchste Stufe: ' + r.hoechste);
  for (const lvl of [3, 5, 6, 9, 11, 13, 14, 17, 20]) {
    if (!r.stufen.includes(lvl)) throw new Error('Stufe ' + lvl + ' leer: ' + r.stufen.join(','));
  }
  if (!r.extra.includes('Extra-Angriff')) throw new Error('Stufe 5: ' + r.extra.join(', '));
});

await step('die Fertigkeitswahl ist auf die Liste der Klasse begrenzt', async () => {
  const r = await p.evaluate(() => (window.DND_RULES.rulesFor('homebrew-blood-hunter') || {}).skillChoices);
  if (r.count !== 3) throw new Error('Anzahl: ' + r.count);
  // Vorher standen alle achtzehn Fertigkeiten offen.
  if (r.from.length !== 8) throw new Error('Liste: ' + r.from.length + ' Einträge');
});

await step('der Assistent bietet dem Bluthexer einen Unterklassenschritt', async () => {
  const schritte = await p.evaluate(() => {
    const d = window.DND_WIZARD.emptyDraft();
    d.className = 'homebrew-blood-hunter'; d.race = 'human'; d.targetLevel = 6;
    return window.DND_WIZARD.buildSteps(d);
  });
  if (!schritte.includes('subclass')) throw new Error(schritte.join(', '));
});

// --- Zeitleiste ----------------------------------------------------------
const zeitleiste = async (id, slug, level) => {
  await p.goto(B);
  await p.evaluate(({ id, slug, level }) => {
    localStorage.clear();
    window.DND_STORE.upsert('dnd:characters', { id, name: 'Prüfling', className: slug,
      classes: [{ classSlug: slug, level, subclass: '' }],
      abilities: { strength: 14, dexterity: 16, constitution: 14, intelligence: 14, wisdom: 10, charisma: 10 },
      race: 'human', background: 'soldier', skillProficiencies: [], languages: ['Gemeinsprache'],
      inventory: [], knownSpellIds: [], notes: [], hp: { current: 40, max: 40, temp: 0 },
      currency: {}, conditions: [], asiChoices: {}, featChoices: {} });
  }, { id, slug, level });
  await p.goto(B + '#/characters/' + id + '/timeline');
  await p.waitForSelector('.timeline', {timeout:20000});
  await p.waitForTimeout(400);
};

await step('die Zeitleiste des Bluthexers bietet die Orden zur Wahl an', async () => {
  await zeitleiste('uk1', 'homebrew-blood-hunter', 6);
  const zeilen = await p.$$eval('.timeline-head', (e) => e.map((x) => x.textContent.replace(/\s+/g,' ').trim()));
  if (!/Blutjäger-Orden/.test(zeilen[2])) throw new Error('Stufe 3: ' + zeilen[2]);
  if (!/Extra-Angriff/.test(zeilen[4])) throw new Error('Stufe 5: ' + zeilen[4]);
  await p.click('.timeline-item:nth-child(3) .timeline-head');
  await p.waitForTimeout(400);
  const opts = await p.$$eval('[data-tl-subclass] option', (o) => o.map((x) => x.value).filter(Boolean));
  if (opts.length !== 4) throw new Error('Auswahl: ' + opts.length);
  await p.selectOption('[data-tl-subclass]', opts[1]);
  await p.waitForTimeout(500);
  const gespeichert = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:characters'))[0].classes[0].subclass);
  if (gespeichert !== opts[1]) throw new Error('nicht gespeichert: ' + gespeichert);
});

await step('eine Klasse ohne Unterklassen meldet keine offene Unterklasse mehr', async () => {
  await zeitleiste('uk2', 'homebrew-psion', 5);
  const zeilen = await p.$$eval('.timeline-head', (e) => e.map((x) => x.textContent.replace(/\s+/g,' ').trim()));
  const treffer = zeilen.filter((z) => /Unterklasse/.test(z));
  if (treffer.length) throw new Error('Sackgasse geblieben: ' + treffer.join(' | '));
});

await step('keine Konsolenfehler', async () => {
  const echte = errs.filter(e => e.startsWith('PAGEERROR') || e.startsWith('CONSOLE'));
  if (echte.length) throw new Error(echte.slice(0,2).join(' | '));
});

await b.close();
process.exit(errs.length ? 1 : 0);
