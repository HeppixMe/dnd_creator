// Die Zeitleiste, zweiter Durchgang: was beim Umbau der Stufen mit
// Voraussetzungen, Unterklassen und schon getroffenen Wahlen passiert.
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

const SRD = ['barbarian','bard','cleric','druid','fighter','monk','paladin','ranger','rogue','sorcerer','warlock','wizard'];
const oeffne = async (c) => {
  await p.goto(B);
  await p.evaluate((x) => { localStorage.clear(); localStorage.setItem('dnd:characters', JSON.stringify([x])); }, c);
  await p.goto(B + '#/characters/' + c.id + '/timeline');
  await p.waitForSelector('.timeline', {timeout:15000});
  await p.waitForTimeout(300);
};
const held = () => p.evaluate(() => JSON.parse(localStorage.getItem('dnd:characters'))[0]);
const klasseOeffnen = async (n) => {
  if (!(await p.$('[data-tl-class]'))) { await p.click(`.timeline-item:nth-child(${n}) .timeline-head`); await p.waitForTimeout(350); }
};
const basis = (extra) => ({
  id:'z1', name:'Zeitleiste', className:'fighter', subclass:'', targetLevel:1,
  classes:[{classSlug:'fighter',level:1,subclass:''}],
  abilities:{strength:11,dexterity:11,constitution:11,intelligence:10,wisdom:10,charisma:10},
  race:'halfling-lightfoot', background:'soldier', skillProficiencies:[], languages:[],
  inventory:[], knownSpellIds:[], notes:[], hp:{current:11,max:11,temp:0},
  currency:{}, conditions:[], asiChoices:{}, featChoices:{}, ...extra,
});

// --- Voraussetzungen -----------------------------------------------------
await step('auf Stufe 1 stehen alle zwölf Klassen offen, egal wie die Werte sind', async () => {
  await oeffne(basis());
  await klasseOeffnen(1);
  const opts = await p.$$eval('[data-tl-class] option', (o) => o.map((x) => x.value));
  const fehlt = SRD.filter((x) => !opts.includes(x));
  // Die erste Klasse eines Charakters kennt im Regelwerk keine Mindestwerte -
  // die gelten nur beim Quereinstieg.
  if (fehlt.length) throw new Error('nicht wählbar: ' + fehlt.join(', '));
});

await step('die Umstellung auf Stufe 1 rechnet Trefferwürfel und Trefferpunkte neu', async () => {
  await p.selectOption('[data-tl-class]', 'wizard');
  await p.waitForTimeout(600);
  const c = await held();
  if (c.classes.length !== 1 || c.classes[0].classSlug !== 'wizard') throw new Error(JSON.stringify(c.classes));
  // W6, Konstitution 11 (+0) -> 6 Trefferpunkte.
  if (c.hp.max !== 6) throw new Error('Trefferpunkte ' + c.hp.max);
  const note = await p.textContent('.timeline-note');
  if (!/erste Klasse/.test(note)) throw new Error('kein Hinweis: ' + note);
});

await step('ein echter Quereinstieg verlangt die Mindestwerte weiterhin', async () => {
  await p.click('#tl-add'); await p.waitForTimeout(600);
  await klasseOeffnen(2);
  const opts = await p.$$eval('[data-tl-class] option', (o) => o.map((x) => x.value));
  const fremde = SRD.filter((x) => opts.includes(x) && x !== 'wizard');
  if (fremde.length) throw new Error('trotz Werten von 10/11 wählbar: ' + fremde.join(', '));
});

await step('beim Quereinstieg zählen die Mindestwerte aller beteiligten Klassen', async () => {
  // Intelligenz 13 reicht für den Magier, aber der Kämpfer verlangt Stärke 13
  // oder Geschicklichkeit 13 - beides fehlt. Geprüft wurde früher nur die
  // erste Klasse des Pfades, deshalb rutschte so etwas durch.
  await oeffne(basis({ id:'z2', classes:[{classSlug:'fighter',level:2,subclass:''}], targetLevel:2,
    abilities:{strength:10,dexterity:10,constitution:11,intelligence:15,wisdom:10,charisma:10} }));
  await klasseOeffnen(2);
  const opts = await p.$$eval('[data-tl-class] option', (o) => o.map((x) => x.value));
  if (opts.includes('wizard')) throw new Error('Magier wählbar, obwohl der Kämpfer seine Mindestwerte verfehlt');
});

// --- Unterklasse ---------------------------------------------------------
await step('eine Unterklasse fällt weg, wenn ihre Klasse die Stufe nicht mehr erreicht', async () => {
  await oeffne(basis({ id:'z3', targetLevel:2, subclass:'evocation',
    className:'wizard', classes:[{classSlug:'wizard',level:2,subclass:'evocation'}],
    abilities:{strength:10,dexterity:14,constitution:14,intelligence:16,wisdom:14,charisma:10},
    race:'human', hp:{current:14,max:14,temp:0} }));
  await klasseOeffnen(2);
  await p.selectOption('[data-tl-class]', 'cleric');
  await p.waitForTimeout(700);
  const c = await held();
  const magier = c.classes.find((x) => x.classSlug === 'wizard');
  if (magier.subclass) throw new Error('Unterklasse überlebt: ' + magier.subclass);
  if (c.subclass) throw new Error('Spiegelfeld überlebt: ' + c.subclass);
  const note = await p.textContent('.timeline-note');
  if (!/Unterklasse Schule der Hervorrufung/.test(note)) throw new Error('kein Hinweis: ' + note);
});

await step('die Schule der Hervorrufung heißt nicht mehr Bannmagie', async () => {
  const r = await p.evaluate(() => {
    const w = window.DND_DATA.classes.find((c) => c.slug === 'wizard');
    const namen = w.subclasses.map((s) => s.name);
    const evo = w.subclasses.find((s) => s.slug === 'evocation');
    return { namen, evo: evo.name, merkmale: Object.entries(evo.featuresByLevel || {})
      .map(([l, f]) => l + ':' + f.map((x) => (typeof x === 'string' ? x : x.name)).join('+')) };
  });
  if (r.evo !== 'Schule der Hervorrufung') throw new Error('Name: ' + r.evo);
  if (new Set(r.namen).size !== r.namen.length) throw new Error('doppelte Namen: ' + r.namen.join(', '));
  if (!r.merkmale.includes('2:Hervorrufungs-Kenner+Zauber formen')) throw new Error('Stufe 2: ' + r.merkmale.join(' | '));
  if (!r.merkmale.some((x) => /10:Verstärkte Hervorrufung/.test(x))) throw new Error('Stufe 10: ' + r.merkmale.join(' | '));
});

// --- Verlorene Wahlen ----------------------------------------------------
await step('eine entfallende Attributssteigerung wird gemeldet, nicht stillschweigend geschluckt', async () => {
  await oeffne(basis({ id:'z4', className:'wizard', targetLevel:4,
    classes:[{classSlug:'wizard',level:4,subclass:''}],
    abilities:{strength:10,dexterity:14,constitution:14,intelligence:16,wisdom:14,charisma:10},
    race:'human', hp:{current:22,max:22,temp:0}, asiChoices:{'wizard:4':{intelligence:2}} }));
  await klasseOeffnen(3);
  await p.selectOption('[data-tl-class]', 'cleric');
  await p.waitForTimeout(700);
  const c = await held();
  if (c.asiChoices['wizard:4']) throw new Error('Steigerung noch da');
  const note = await p.textContent('.timeline-note');
  if (!/Steigerung INT \+2/.test(note)) throw new Error('kein Hinweis: ' + note);
});

await step('bleibt die Steigerungsstufe bestehen, bleibt auch die Steigerung', async () => {
  await oeffne(basis({ id:'z5', className:'fighter', targetLevel:5,
    classes:[{classSlug:'fighter',level:5,subclass:''}],
    abilities:{strength:15,dexterity:14,constitution:14,intelligence:13,wisdom:12,charisma:10},
    race:'human', hp:{current:44,max:44,temp:0}, asiChoices:{'fighter:4':{strength:2}} }));
  await p.click('#tl-add'); await p.waitForTimeout(600);
  const c = await held();
  if (c.asiChoices['fighter:4']?.strength !== 2) throw new Error('verloren: ' + JSON.stringify(c.asiChoices));
  const note = await p.evaluate(() => document.querySelector('.timeline-note')?.textContent || '');
  if (note.trim()) throw new Error('unnötiger Hinweis: ' + note.trim());
});

// --- Trefferpunkte -------------------------------------------------------
await step('Anhängen und Entfernen rechnen die Trefferpunkte nach dem Regelwerk', async () => {
  await oeffne(basis({ id:'z6', className:'fighter', targetLevel:1,
    classes:[{classSlug:'fighter',level:1,subclass:''}],
    abilities:{strength:15,dexterity:14,constitution:14,intelligence:10,wisdom:10,charisma:10},
    race:'human', hp:{current:10,max:12,temp:0} }));
  // Mensch: KON 14 +1 = 15, also +2. Stufe 1: 10+2 = 12, angeschlagen auf 10.
  await p.click('#tl-add'); await p.waitForTimeout(600);
  let c = await held();
  // Stufe 2: Durchschnitt 6 + 2 = 8 dazu.
  if (c.hp.max !== 20) throw new Error('Stufe 2: ' + c.hp.max);
  // Die aktuellen TP ziehen um dieselbe Differenz mit, die Wunde bleibt.
  if (c.hp.current !== 18) throw new Error('aktuelle TP nicht mitgezogen: ' + c.hp.current);
  await p.click('#tl-remove'); await p.waitForTimeout(600);
  c = await held();
  if (c.hp.max !== 12) throw new Error('zurück auf Stufe 1: ' + c.hp.max);
  if (c.hp.current !== 10) throw new Error('aktuelle TP: ' + c.hp.current);
});

await step('bei Stufe 20 ist Schluss, bei Stufe 1 auch', async () => {
  await oeffne(basis({ id:'z7', className:'fighter', targetLevel:20,
    classes:[{classSlug:'fighter',level:20,subclass:''}],
    abilities:{strength:15,dexterity:14,constitution:14,intelligence:10,wisdom:10,charisma:10},
    race:'human', hp:{current:164,max:164,temp:0} }));
  if (!(await p.$eval('#tl-add', (e) => e.disabled))) throw new Error('Anhängen über Stufe 20 möglich');
  const zeilen = await p.$$eval('.timeline-item', (e) => e.length);
  if (zeilen !== 20) throw new Error('Zeilen: ' + zeilen);
  await oeffne(basis({ id:'z8' }));
  if (!(await p.$eval('#tl-remove', (e) => e.disabled))) throw new Error('letzte Stufe entfernbar');
});

await step('keine Konsolenfehler', async () => {
  const echte = errs.filter(e => e.startsWith('PAGEERROR') || e.startsWith('CONSOLE'));
  if (echte.length) throw new Error(echte.slice(0,2).join(' | '));
});

await b.close();
process.exit(errs.length ? 1 : 0);
