// Alles rund um Zauber: Klassenlisten, Tabellen, Vorbereitung, Rasten, Bogen.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";

const b = await chromium.launch(BROWSER);
const p = await b.newPage({viewport:{width:1500,height:950}});
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); }
  catch (e) { console.log('  FAIL ' + l + ' :: ' + String(e.message).split(String.fromCharCode(10)).slice(0,3).join(' | ')); errs.push(l); } };

await p.goto(B);
await p.waitForFunction(() => window.DND_RULES && window.DND_DATA?.spells?.length);

// --- Klassenlisten ------------------------------------------------------
await step('die Zauberlisten der Klassen stimmen mit dem SRD überein', async () => {
  const soll = {
    'srd-fireball': ['sorcerer','wizard'],
    'srd-shield': ['sorcerer','wizard'],
    'srd-mage-armor': ['sorcerer','wizard'],
    'srd-magic-missile': ['sorcerer','wizard'],
    'srd-wish': ['sorcerer','wizard'],
    'srd-shocking-grasp': ['sorcerer','wizard'],
    'srd-cure-wounds': ['bard','cleric','druid','paladin','ranger'],
    'srd-healing-word': ['bard','cleric','druid'],
    'srd-bless': ['cleric','paladin'],
    'srd-guiding-bolt': ['cleric'],
    'srd-spiritual-weapon': ['cleric'],
    'srd-sacred-flame': ['cleric'],
    'srd-eldritch-blast': ['warlock'],
    'srd-hellish-rebuke': ['warlock'],
    'srd-hunters-mark': ['ranger'],
    'srd-divine-favor': ['paladin'],
    'srd-goodberry': ['druid','ranger'],
    'srd-entangle': ['druid'],
    'srd-true-resurrection': ['cleric','druid'],
    'srd-vicious-mockery': ['bard'],
  };
  // Verglichen werden die SRD-KLASSEN. Homebrew-Zauberklassen tragen sich
  // ueber js/data-class-spelllists.js in dieselbe Liste ein (sonst haetten
  // sie keinen Vorrat) - sie duerfen diese Pruefung nicht verfaelschen,
  // die Zusage lautet: keine SRD-Klasse gewinnt oder verliert einen Zauber.
  // Der Artifizier (Tasha) ist keine SRD-Klasse und bleibt ebenfalls außen vor.
  const ist = await p.evaluate((slugs) => {
    const sp = window.DND_DATA.spells || [];
    return Object.fromEntries(slugs.map((s) => {
      const x = sp.find((y) => y.slug === s);
      return [s, x ? [...(x.classes || [])].filter((k) => !/^homebrew/.test(k) && k !== 'artificer').sort() : null];
    }));
  }, Object.keys(soll));
  const falsch = Object.entries(soll)
    .filter(([s, k]) => JSON.stringify(ist[s]) !== JSON.stringify([...k].sort()))
    .map(([s]) => `${s}: ${JSON.stringify(ist[s])} statt ${JSON.stringify(soll[s])}`);
  if (falsch.length) throw new Error(falsch.slice(0,3).join(' ; '));
});

await step('Verhexen steht dem Hexenmeister zur Verfügung', async () => {
  const v = await p.evaluate(() => {
    const sp = (window.DND_DATA.spells || []).find((s) => s.slug === 'phb-hex');
    if (!sp) return null;
    return { name:sp.name, level:sp.level, classes:sp.classes, time:sp.castingTime,
      duration:sp.duration, material:sp.material, sch:sp.mechanics?.sch };
  });
  if (!v) throw new Error('nicht im Bestand');
  if (v.name !== 'Verhexen' || v.level !== 1) throw new Error(JSON.stringify(v));
  // Homebrew-Klassen duerfen dazukommen (die Hexe und der Okkultist fuehren
  // Verhexen); die Zusage ist: unter den SRD-Klassen nur der Hexenmeister.
  const srdKlassen = (v.classes || []).filter((k) => !/^homebrew/.test(k));
  if (JSON.stringify(srdKlassen) !== '["warlock"]') throw new Error('Klassen: ' + JSON.stringify(v.classes));
  if (v.time !== '1 Bonusaktion') throw new Error('Wirkzeit: ' + v.time);
  if (!/Konzentration/.test(v.duration)) throw new Error('Dauer: ' + v.duration);
  if (!v.material) throw new Error('Materialkomponente fehlt');
  if (!/1W6 nekrotisch/.test(v.sch || '')) throw new Error('Schaden: ' + v.sch);
});

await step('der Paladin hat keine Zaubertricks', async () => {
  const n = await p.evaluate(() => (window.DND_DATA.spells || [])
    .filter((s) => s.level === 0 && (s.classes || []).includes('paladin')).length);
  if (n !== 0) throw new Error(n + ' Zaubertricks auf der Paladinsliste');
});

await step('der Waldläufer hat keine Zaubertricks', async () => {
  const n = await p.evaluate(() => (window.DND_DATA.spells || [])
    .filter((s) => s.level === 0 && (s.classes || []).includes('ranger')).length);
  if (n !== 0) throw new Error(n + ' Zaubertricks auf der Waldläuferliste');
});

await step('Halbzauberer haben nichts über dem 5. Grad auf der Liste', async () => {
  const zuHoch = await p.evaluate(() => (window.DND_DATA.spells || [])
    .filter((s) => s.level > 5 && ((s.classes || []).includes('paladin') || (s.classes || []).includes('ranger')))
    .map((s) => `${s.name} (G${s.level})`));
  if (zuHoch.length) throw new Error(zuHoch.slice(0,3).join(', '));
});

await step('jeder Zauber gehört mindestens einer Klasse', async () => {
  const ohne = await p.evaluate(() => (window.DND_DATA.spells || [])
    .filter((s) => !(s.classes || []).length).map((s) => s.name));
  if (ohne.length) throw new Error(ohne.slice(0,3).join(', '));
});

// --- Tabellen -----------------------------------------------------------
await step('Zauberplätze der Vollzauberer stimmen', async () => {
  const r = await p.evaluate(() => {
    const R = window.DND_RULES;
    return { s1:R.spellSlotsFor('wizard',1).join(''), s5:R.spellSlotsFor('wizard',5).join(''),
      s11:R.spellSlotsFor('wizard',11).join(''), s20:R.spellSlotsFor('wizard',20).join('') };
  });
  if (r.s1 !== '200000000') throw new Error('Stufe 1: ' + r.s1);
  if (r.s5 !== '432000000') throw new Error('Stufe 5: ' + r.s5);
  if (r.s11 !== '433321000') throw new Error('Stufe 11: ' + r.s11);
  if (r.s20 !== '433332211') throw new Error('Stufe 20: ' + r.s20);
});

await step('Halbzauberer bekommen erst auf Stufe 2 Plätze', async () => {
  const r = await p.evaluate(() => {
    const R = window.DND_RULES;
    return { p1:R.spellSlotsFor('paladin',1).join(''), p2:R.spellSlotsFor('paladin',2).join(''),
      p20:R.spellSlotsFor('paladin',20).join(''), r1:R.spellSlotsFor('ranger',1).join('') };
  });
  if (r.p1 !== '000000000' || r.r1 !== '000000000') throw new Error('Stufe 1 hat Plätze');
  if (r.p2 !== '200000000') throw new Error('Paladin Stufe 2: ' + r.p2);
  if (r.p20 !== '433320000') throw new Error('Paladin Stufe 20: ' + r.p20);
});

await step('Paktmagie des Hexenmeisters stimmt', async () => {
  const r = await p.evaluate(() => [1,2,3,5,9,11,17]
    .map((l) => window.DND_RULES.spellSlotsFor('warlock', l).join('')).join(' '));
  const soll = '100000000 200000000 020000000 002000000 000020000 000030000 000040000';
  if (r !== soll) throw new Error(r);
});

await step('Mystische Arkana heben den höchsten Grad des Hexenmeisters', async () => {
  const r = await p.evaluate(() => [10,11,13,15,17]
    .map((l) => window.DND_RULES.maxSpellLevelFor('warlock', l)).join(''));
  if (r !== '56789') throw new Error(r);
});

await step('Zaubertricks und bekannte Zauber je Klasse stimmen', async () => {
  const r = await p.evaluate(() => {
    const R = window.DND_RULES;
    return {
      bardTricks:[1,4,10].map((l)=>R.cantripsFor('bard',l)).join(''),
      sorcTricks:[1,4,10].map((l)=>R.cantripsFor('sorcerer',l)).join(''),
      klerTricks:[1,4,10].map((l)=>R.cantripsFor('cleric',l)).join(''),
      bardBekannt:[1,5,10,20].map((l)=>R.spellsKnownFor('bard',l)).join(','),
      hexBekannt:[1,5,10,20].map((l)=>R.spellsKnownFor('warlock',l)).join(','),
      waldBekannt:[1,2,5,20].map((l)=>R.spellsKnownFor('ranger',l)).join(','),
    };
  });
  if (r.bardTricks !== '234') throw new Error('Barde Tricks ' + r.bardTricks);
  if (r.sorcTricks !== '456') throw new Error('Zauberer Tricks ' + r.sorcTricks);
  if (r.klerTricks !== '345') throw new Error('Kleriker Tricks ' + r.klerTricks);
  if (r.bardBekannt !== '4,8,14,22') throw new Error('Barde bekannt ' + r.bardBekannt);
  if (r.hexBekannt !== '2,6,10,15') throw new Error('Hexenmeister bekannt ' + r.hexBekannt);
  if (r.waldBekannt !== '0,2,4,11') throw new Error('Waldläufer bekannt ' + r.waldBekannt);
});

await step('die Vorbereitungskappe folgt der Regel Modifikator + Stufe', async () => {
  const r = await p.evaluate(() => {
    const R = window.DND_RULES;
    return { kleriker:R.spellsKnownFor('cleric',5,3), magier:R.spellsKnownFor('wizard',10,4),
      paladin5:R.spellsKnownFor('paladin',5,3), paladin20:R.spellsKnownFor('paladin',20,5),
      minimum:R.spellsKnownFor('cleric',1,-1) };
  });
  if (r.kleriker !== 8) throw new Error('Kleriker ' + r.kleriker);
  if (r.magier !== 14) throw new Error('Magier ' + r.magier);
  if (r.paladin5 !== 5) throw new Error('Paladin 5 ' + r.paladin5);
  if (r.paladin20 !== 15) throw new Error('Paladin 20 ' + r.paladin20);
  if (r.minimum !== 1) throw new Error('Mindestens einer: ' + r.minimum);
});

// --- Wirkungsdauer und Konzentration ------------------------------------
await step('keine Wirkungsdauer beginnt mehr mit "Up to"', async () => {
  const rest = await p.evaluate(() => (window.DND_DATA.spells || [])
    .filter((s) => /^Up to/i.test(s.duration || '')).map((s) => s.name));
  if (rest.length) throw new Error(rest.length + ' Zauber, z. B. ' + rest.slice(0,3).join(', '));
});

await step('Konzentrationszauber sind als solche erkennbar', async () => {
  const r = await p.evaluate(() => {
    const sp = window.DND_DATA.spells || [];
    const konz = (n) => /Konzentration/i.test((sp.find((s) => s.slug === n) || {}).duration || '');
    return { bless:konz('srd-bless'), confusion:konz('srd-confusion'), banishment:konz('srd-banishment'),
      trueStrike:konz('srd-true-strike'), fireball:konz('srd-fireball'),
      anzahl: sp.filter((s) => /Konzentration/i.test(s.duration || '')).length };
  });
  for (const k of ['bless','confusion','banishment','trueStrike']) if (!r[k]) throw new Error(k + ' nicht als Konzentration erkannt');
  if (r.fireball) throw new Error('Feuerball ist kein Konzentrationszauber');
  if (r.anzahl < 150) throw new Error('nur ' + r.anzahl + ' Konzentrationszauber');
});

// --- Rasten -------------------------------------------------------------
const spielen = async (c) => {
  await p.goto(B);
  await p.evaluate((x) => { localStorage.clear(); localStorage.setItem('dnd:characters', JSON.stringify([x])); }, c);
  await p.goto(B + '#/characters/' + c.id + '/play');
  await p.waitForSelector('#rest-short');
};
const held = (slug, level, extra) => ({ id:'zr', name:'Zauberkundige', className:slug,
  classes:[{classSlug:slug, level, subclass:''}],
  abilities:{strength:10,dexterity:12,constitution:14,intelligence:12,wisdom:12,charisma:16},
  race:'human', background:'sage', skillProficiencies:[], languages:[], inventory:[],
  knownSpellIds:[], preparedSpellIds:[], notes:[], hp:{current:20,max:20,temp:0},
  currency:{cp:0,sp:0,ep:0,gp:0,pp:0}, conditions:[], spellSlots:{}, spentHitDice:0, ...extra });
const slots = () => p.evaluate(() => JSON.parse(localStorage.getItem('dnd:characters'))[0].spellSlots || {});

await step('die kurze Rast gibt dem Hexenmeister seine Plätze zurück', async () => {
  await spielen(held('warlock', 5, { spellSlots:{ 3: 2 } }));
  if (Object.keys(await slots()).length === 0) throw new Error('Ausgangslage schon leer');
  await p.click('#rest-short'); await p.waitForTimeout(300);
  const s = await slots();
  if ((s[3] || 0) !== 0) throw new Error('nach der kurzen Rast noch ' + JSON.stringify(s));
});

await step('die kurze Rast gibt dem Magier nichts zurück', async () => {
  await spielen(held('wizard', 5, { spellSlots:{ 1: 2 } }));
  await p.click('#rest-short'); await p.waitForTimeout(300);
  const s = await slots();
  if ((s[1] || 0) !== 2) throw new Error('Plätze verändert: ' + JSON.stringify(s));
});

await step('die lange Rast gibt allen alles zurück', async () => {
  await p.click('#rest-long'); await p.waitForTimeout(300);
  const s = await slots();
  if (Object.values(s).some((n) => n > 0)) throw new Error(JSON.stringify(s));
});

await step('die lange Rast erholt die Hälfte der Trefferwürfel', async () => {
  await spielen(held('wizard', 8, { spentHitDice: 8, hp:{current:5,max:40,temp:3} }));
  await p.click('#rest-long'); await p.waitForTimeout(300);
  const c = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:characters'))[0]);
  if (c.spentHitDice !== 4) throw new Error('verbrauchte Trefferwürfel: ' + c.spentHitDice);
  if (c.hp.current !== c.hp.max) throw new Error('Trefferpunkte: ' + c.hp.current);
  if (c.hp.temp !== 0) throw new Error('temporäre TP: ' + c.hp.temp);
});

// --- Der Bogen ----------------------------------------------------------
await step('der Bogen zeigt Zauberattribut, SG, Angriff und Plätze', async () => {
  const known = await p.evaluate(() => (window.DND_DATA.spells || [])
    .filter((s) => (s.classes || []).includes('cleric') && s.level <= 3).slice(0, 14).map((s) => s.slug));
  const c = held('cleric', 5, { id:'zb', knownSpellIds:known, preparedSpellIds:known,
    abilities:{strength:10,dexterity:12,constitution:14,intelligence:10,wisdom:18,charisma:10} });
  await p.goto(B);
  await p.evaluate((x) => { localStorage.clear(); localStorage.setItem('dnd:characters', JSON.stringify([x])); }, c);
  await p.goto(B + '#/characters/zb');
  await p.waitForSelector('.sheet-pages[data-ready="1"]', {timeout:60000});
  const v = await p.evaluate(() => {
    const q = (n) => document.querySelector(`.annotationLayer [name="${n}"]`)?.value;
    return { attr:q('SPELLCASTING ABILITY'), mod:q('SPELLCASTING MOD'), dc:q('SPELL SAVE DC'),
      atk:q('SPELL ATTACK BONUS'), l1:q('LVL1 TOTAL'), l2:q('LVL2 TOTAL'), l3:q('LVL3 TOTAL'), l4:q('LVL4 TOTAL'),
      zeilen:[...document.querySelectorAll('.annotationLayer input')]
        .filter((e) => /^SPELL NAME/.test(e.name || '') && e.value).length };
  });
  // Weisheit 18 (+4), Übungsbonus +3
  if (v.attr !== 'Weisheit') throw new Error('Attribut ' + v.attr);
  if (v.mod !== '+4' || v.dc !== '15' || v.atk !== '+7') throw new Error(JSON.stringify(v));
  if (v.l1 !== '4' || v.l2 !== '3' || v.l3 !== '2' || v.l4 !== '') throw new Error('Plätze ' + JSON.stringify(v));
  if (v.zeilen < 5) throw new Error('nur ' + v.zeilen + ' Zauberzeilen');
});

await step('der Bogen kreuzt Rituale an', async () => {
  const rit = await p.evaluate(() => (window.DND_DATA.spells || [])
    .filter((s) => s.mechanics?.rit && (s.classes || []).includes('cleric') && s.level <= 3).map((s) => s.slug));
  if (!rit.length) throw new Error('keine Klerikerrituale im Bestand');
  const c = held('cleric', 5, { id:'zb2', knownSpellIds:rit, preparedSpellIds:rit,
    abilities:{strength:10,dexterity:12,constitution:14,intelligence:10,wisdom:18,charisma:10} });
  await p.goto(B);
  await p.evaluate((x) => { localStorage.clear(); localStorage.setItem('dnd:characters', JSON.stringify([x])); }, c);
  await p.goto(B + '#/characters/zb2');
  await p.waitForSelector('.sheet-pages[data-ready="1"]', {timeout:60000});
  const angekreuzt = await p.evaluate(() => {
    const m = window.DND_SHEET._mapping.SPELL_ROWS[0];
    return document.querySelector(`.annotationLayer [name="${m[6]}"]`)?.checked;
  });
  if (!angekreuzt) throw new Error('Ritual-Kästchen der ersten Zeile nicht gesetzt');
});

await step('keine Konsolenfehler', async () => {
  const echte = errs.filter(e => e.startsWith('PAGEERROR') || e.startsWith('CONSOLE'));
  if (echte.length) throw new Error(echte.slice(0,2).join(' | '));
});

await b.close();
process.exit(errs.length ? 1 : 0);
