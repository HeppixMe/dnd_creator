// Die Nachträge: Belastung, präzisierte Monstertexte, Attributsverteilung,
// Waffenname und die Bremse beim Anlegen von Konten.
import { BASE, PHP_BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";

const b = await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p = await b.newPage({viewport:{width:1400,height:950}});
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); }
  catch (e) { console.log('  FAIL ' + l + ' :: ' + String(e.message).split(String.fromCharCode(10)).slice(0,3).join(' | ')); errs.push(l); } };

await p.goto(B);
await p.waitForFunction(() => window.DND_RULES && window.DND_DATA?.items?.length);

// --- Belastung ----------------------------------------------------------
await step('die Belastungsstufen folgen der Traglast', async () => {
  const r = await p.evaluate(() => {
    const R = window.DND_RULES;
    // Stärke 10, mittelgroß: Traglast 75 kg, belastet ab 25, stark ab 50.
    const mit = (kg) => R.encumbrance({ inventory:[{ itemSlug:'srd-armor-plate-armor', quantity:kg }] }, 10, 'Mittelgroß');
    // Plattenrüstung wiegt 29,5 kg - über die Menge lässt sich das Gewicht stellen.
    return { leer:R.encumbrance({inventory:[]},10,'Mittelgroß').abzug, eine:mit(1).abzug, zwei:mit(2).abzug, drei:mit(3).abzug };
  });
  if (r.leer !== 0) throw new Error('leer: ' + r.leer);
  if (r.eine !== 3) throw new Error('29,5 kg von 75: ' + r.eine);
  if (r.zwei !== 6) throw new Error('59 kg von 75: ' + r.zwei);
  if (r.drei !== 6) throw new Error('88,5 kg: ' + r.drei);
});

await step('die Belastung drückt die Bewegungsrate auf dem Bogen', async () => {
  const c = { id:'nb1', name:'Packesel', className:'fighter', classes:[{classSlug:'fighter',level:3,subclass:''}],
    abilities:{strength:10,dexterity:12,constitution:12,intelligence:10,wisdom:10,charisma:10},
    race:'human', background:'soldier', skillProficiencies:[], languages:[],
    inventory:[{id:'i1',itemSlug:'srd-armor-plate-armor',name:'Plattenrüstung',quantity:2,equipped:false}],
    knownSpellIds:[], notes:[], hp:{current:20,max:20,temp:0},
    currency:{cp:0,sp:0,ep:0,gp:0,pp:0}, conditions:[] };
  await p.goto(B);
  await p.evaluate((x) => { localStorage.clear(); localStorage.setItem('dnd:characters', JSON.stringify([x])); }, c);
  await p.goto(B + '#/characters/nb1');
  await p.waitForSelector('.sheet-pages[data-ready="1"]', {timeout:60000});
  const v = await p.evaluate(() => document.querySelector('.annotationLayer [name="SPEED"]')?.value);
  // Mensch 9 m, stark belastet (59 kg von 75) - 6 m.
  if (v !== '3 m') throw new Error('Bewegungsrate ' + v);
});

// --- Monstertexte -------------------------------------------------------
await step('Legendärer Widerstand nennt, wie oft', async () => {
  await p.goto(B);
  await p.waitForFunction(() => window.DND_DATA?.monsters?.length);
  const r = await p.evaluate(() => {
    const ms = window.DND_DATA.monsters || [];
    const vage = [];
    for (const m of ms) for (const a of [...(m.specialAbilities||[]),...(m.actions||[])]) {
      if (a.name === 'Legendärer Widerstand' && !/Dreimal pro Tag/.test(a.description || '')) vage.push(m.name);
    }
    return { vage, anzahl: ms.filter((m) => (m.specialAbilities||[]).some((a) => a.name === 'Legendärer Widerstand')).length };
  });
  if (r.vage.length) throw new Error(r.vage.slice(0,3).join(', '));
  if (r.anzahl < 20) throw new Error('nur ' + r.anzahl + ' Kreaturen mit dem Merkmal');
});

await step('Gestank und Untote Zähigkeit nennen ihren Rettungswurf-SG', async () => {
  const r = await p.evaluate(() => {
    const ms = window.DND_DATA.monsters || [];
    const text = (slug, name) => {
      const m = ms.find((x) => x.slug === slug);
      return [...(m?.specialAbilities||[]),...(m?.actions||[])].find((a) => a.name === name)?.description || '';
    };
    return { grul:text('srd-monster-ghast','Gestank'), hezrou:text('srd-monster-hezrou','Gestank'),
      zombie:text('srd-monster-zombie','Untote Zähigkeit') };
  });
  if (!/SG 10/.test(r.grul)) throw new Error('Grul: ' + r.grul.slice(0,80));
  if (!/SG 14/.test(r.hezrou)) throw new Error('Hezrou: ' + r.hezrou.slice(0,80));
  if (!/SG 5 \+ erlittener Schaden/.test(r.zombie)) throw new Error('Zombie: ' + r.zombie.slice(0,80));
});

// --- Waffenname ---------------------------------------------------------
await step('der Wurfspieß heißt Wurfspieß und bleibt unter dem alten Namen auffindbar', async () => {
  const r = await p.evaluate(() => {
    const it = (window.DND_DATA.items || []).find((i) => i.slug === 'srd-weapon-javelin');
    const treffer = window.DND_LIB.searchEntries('Speer (Wurf-)', { limit: 10 }) || [];
    return { name: it?.name, aliases: it?.aliases || [],
      gefunden: treffer.some((t) => (t.entry || t).slug === 'srd-weapon-javelin') };
  });
  if (r.name !== 'Wurfspieß') throw new Error('Name: ' + r.name);
  if (!r.aliases.includes('Speer (Wurf-)')) throw new Error('alter Name nicht als Suchbegriff: ' + JSON.stringify(r.aliases));
  if (!r.gefunden) throw new Error('unter dem alten Namen nicht auffindbar');
});

await step('die Waffenliste des Druiden passt weiter zu den Gegenständen', async () => {
  const fehlend = await p.evaluate(() => {
    const items = window.DND_DATA.items || [];
    return (window.DND_RULES.rulesFor('druid').weapons || [])
      .filter((n) => n !== 'Einfache Waffen' && n !== 'Kriegswaffen' && !items.some((i) => i.name === n));
  });
  if (fehlend.length) throw new Error(fehlend.join(', '));
});

// --- Attributsverteilung im Assistenten ---------------------------------
await step('das Standard-Array bleibt eine Verteilung, kein Wunschkonzert', async () => {
  await p.goto(B);
  await p.evaluate(() => localStorage.clear());
  await p.goto(B + '#/characters/new');
  // Erster Schritt: Klasse, Volk und Stufe auf einer Seite, weiter geht es
  // mit "Fortfahren"; danach führt "Weiter" bis zu den Attributen.
  await p.waitForSelector('#w-continue', {timeout:20000});
  await p.getByRole('button', { name: /^Kämpfer/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByRole('button', { name: /^Mensch/ }).first().click().catch(() => {});
  await p.waitForTimeout(300);
  await p.click('#w-continue');
  await p.waitForTimeout(400);
  for (let i = 0; i < 12 && !(await p.$('[data-ab]')); i++) {
    const weiter = await p.$('#w-next');
    if (!weiter) break;
    await weiter.click();
    await p.waitForTimeout(350);
  }
  if (!(await p.$('[data-ab]'))) throw new Error('Attributsschritt nicht erreicht');
  // Erste Zeile auf 15, dann zweite Zeile auch auf 15 - die erste muss den
  // Wert der zweiten übernehmen, sechsmal 15 darf nicht entstehen.
  await p.locator('[data-ab]').first().selectOption('15');
  await p.waitForTimeout(250);
  await p.locator('[data-ab]').nth(1).selectOption('15');
  await p.waitForTimeout(250);
  const werte = await p.$$eval('[data-ab]', (els) => els.map((e) => Number(e.value)));
  const soll = [15,14,13,12,10,8];
  if ([...werte].sort((a,b)=>b-a).join(',') !== soll.join(',')) throw new Error('keine gültige Verteilung: ' + werte.join(','));
});

await step('keine Konsolenfehler', async () => {
  const echte = errs.filter(e => e.startsWith('PAGEERROR') || e.startsWith('CONSOLE'));
  if (echte.length) throw new Error(echte.slice(0,2).join(' | '));
});

await b.close();
process.exit(errs.length ? 1 : 0);
