// Ziehen alle Zahlen mit, wenn man Gegenstände an- und ablegt?
//
// Geprüft wird die Kette vom Kästchen im Inventar bis zur Zahl auf dem Bogen:
// Rüstungsklasse, Bewegungsrate, Waffenzeile, Traglast und die Hinweise in
// der Inventarspalte selbst.
import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";

const b = await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p = await b.newPage({viewport:{width:1500,height:950}});
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); }
  catch (e) { console.log('  FAIL ' + l + ' :: ' + String(e.message).split(String.fromCharCode(10)).slice(0,3).join(' | ')); errs.push(l); } };

const CID = 'an1';
const held = (over) => ({ id:CID, name:'Ausrüster', className:'fighter',
  classes:[{classSlug:'fighter', level:3, subclass:''}],
  abilities:{strength:16,dexterity:14,constitution:14,intelligence:10,wisdom:10,charisma:10},
  race:'human', background:'soldier', skillProficiencies:[], languages:[],
  inventory:[
    {id:'i1',itemSlug:'srd-armor-chain-mail',name:'Kettenpanzer',quantity:1,equipped:false},
    {id:'i2',itemSlug:'srd-armor-shield',name:'Schild',quantity:1,equipped:false},
    {id:'i3',itemSlug:'srd-weapon-greatsword',name:'Großschwert',quantity:1,equipped:false},
  ],
  knownSpellIds:[], notes:[], hp:{current:28,max:28,temp:0},
  currency:{cp:0,sp:0,ep:0,gp:0,pp:0}, conditions:[], ...over });

const spielen = async (c) => {
  await p.goto(B);
  await p.evaluate((x) => { localStorage.clear(); localStorage.setItem('dnd:characters', JSON.stringify([x])); }, c);
  await p.goto(B + '#/characters/' + c.id + '/play');
  await p.waitForSelector('.sheet-pages[data-ready="1"]', {timeout:60000});
};
// Der Bogen wird erst nach einer kurzen Verzögerung neu erzeugt, und das
// Erzeugen dauert Sekunden. Eine feste Wartezeit reicht dafür nicht: unter
// Last stand danach noch der ALTE, fertige Bogen da, und die Prüfung las den
// Stand von vorher (genau so ist dieser Testfall im vollen Durchlauf einmal
// fehlgeschlagen, während er allein durchlief). Deshalb wird der aktuelle
// Bogen vorher markiert und danach auf einen unmarkierten, fertigen gewartet -
// das heißt zuverlässig "neu gezeichnet".
const schalten = async (nr) => {
  await p.evaluate(() => document.querySelector('.sheet-pages')?.setAttribute('data-alt', '1'));
  await p.locator('.equip-list [data-eq]').nth(nr).click();
  await p.waitForSelector('.sheet-pages[data-ready="1"]:not([data-alt])', {timeout:60000});
};
const stand = () => p.evaluate(() => {
  const q = (n) => document.querySelector(`.annotationLayer [name="${n}"]`)?.value;
  return { rk:q('Armor Class'), speed:q('SPEED'), w1:q('NAME - WEAPON 1'),
    hinweise:[...document.querySelectorAll('.shield-note')].map((e) => e.textContent.replace(/\s+/g,' ').trim()),
    traglast:document.querySelector('.carry-value')?.textContent.replace(/\s+/g,' ').trim() };
});

await spielen(held());

await step('ohne alles: Rüstungsklasse aus Geschicklichkeit', async () => {
  const s = await stand();
  if (s.rk !== '12') throw new Error('RK ' + s.rk);
});

await step('Rüstung anlegen hebt die Rüstungsklasse auf dem Bogen', async () => {
  await schalten(0);
  const s = await stand();
  if (s.rk !== '16') throw new Error('RK ' + s.rk);
});

await step('Schild anlegen zählt obendrauf', async () => {
  await schalten(1);
  const s = await stand();
  if (s.rk !== '18') throw new Error('RK ' + s.rk);
});

await step('der Schildhinweis in der Spalte zieht sofort mit', async () => {
  const s = await stand();
  if (!s.hinweise.some((h) => /Schild angelegt: \+2/.test(h))) throw new Error(JSON.stringify(s.hinweise));
});

await step('eine zweihändige Waffe verdrängt das Schild – und die Zahl fällt', async () => {
  await schalten(2);
  const s = await stand();
  if (s.rk !== '16') throw new Error('RK ' + s.rk);
  if (!s.hinweise.some((h) => /Beide Hände/.test(h))) throw new Error(JSON.stringify(s.hinweise));
});

await step('Ablegen nimmt die Rüstungsklasse wieder zurück', async () => {
  await schalten(2); // Großschwert ab -> Schild zählt wieder
  let s = await stand();
  if (s.rk !== '18') throw new Error('nach Großschwert ab: ' + s.rk);
  await schalten(1); // Schild ab
  s = await stand();
  if (s.rk !== '16') throw new Error('nach Schild ab: ' + s.rk);
  await schalten(0); // Rüstung ab
  s = await stand();
  if (s.rk !== '12') throw new Error('nach Rüstung ab: ' + s.rk);
  if (s.hinweise.some((h) => /Schild angelegt/.test(h))) throw new Error('Schildhinweis blieb stehen');
});

await step('das Gewicht hängt nicht am Anlegen', async () => {
  const vorher = (await stand()).traglast;
  await schalten(0);
  const nachher = (await stand()).traglast;
  if (vorher !== nachher) throw new Error(vorher + ' -> ' + nachher);
  await schalten(0);
});

await step('die Waffenzeile steht unabhängig vom Anlegen im Bogen', async () => {
  // Bewusst so: was im Gepäck liegt, kann man ziehen und führen.
  const s = await stand();
  if (s.w1 !== 'Großschwert') throw new Error('Waffe 1: ' + s.w1);
});

// --- Bewegungsrate ------------------------------------------------------
await step('schwere Rüstung ohne die nötige Stärke kostet Bewegung', async () => {
  // Stärke 11, durch den Volksbonus des Menschen effektiv 12: zu wenig für
  // den Kettenpanzer (verlangt 13), aber genug Traglast, dass er allein noch
  // nicht belastet - sonst mischte sich der Belastungsabzug in die Prüfung,
  // um die es hier geht.
  await spielen(held({ abilities:{strength:11,dexterity:12,constitution:14,intelligence:10,wisdom:10,charisma:10},
    inventory:[{id:'i1',itemSlug:'srd-armor-chain-mail',name:'Kettenpanzer',quantity:1,equipped:false}] }));
  let s = await stand();
  if (s.speed !== '9 m') throw new Error('ohne Rüstung: ' + s.speed);
  await schalten(0);
  s = await stand();
  if (s.speed !== '6 m') throw new Error('im Kettenpanzer: ' + s.speed);
  if (!s.hinweise.some((h) => /Stärke 13/.test(h))) throw new Error(JSON.stringify(s.hinweise));
  await schalten(0);
  s = await stand();
  if (s.speed !== '9 m') throw new Error('nach dem Ablegen: ' + s.speed);
});

await step('mit genug Stärke bleibt die Bewegungsrate', async () => {
  await spielen(held({ inventory:[{id:'i1',itemSlug:'srd-armor-chain-mail',name:'Kettenpanzer',quantity:1,equipped:true}] }));
  const s = await stand();
  if (s.speed !== '9 m') throw new Error(s.speed);
  if (s.hinweise.length) throw new Error('unerwarteter Hinweis: ' + JSON.stringify(s.hinweise));
});

await step('ein überschriebener Stärkewert zieht die Bewegungsrate nach', async () => {
  await spielen(held({ abilities:{strength:10,dexterity:12,constitution:14,intelligence:10,wisdom:10,charisma:10},
    inventory:[{id:'i1',itemSlug:'srd-armor-chain-mail',name:'Kettenpanzer',quantity:1,equipped:true}],
    overrides:{ scores:{ strength: 14 } } }));
  const s = await stand();
  if (s.speed !== '9 m') throw new Error(s.speed);
});

// --- Die eigenständige Inventarseite ------------------------------------
await step('auch auf der Inventarseite zieht der Hinweis mit', async () => {
  await p.goto(B);
  await p.evaluate((x) => { localStorage.clear(); localStorage.setItem('dnd:characters', JSON.stringify([x])); },
    held({ inventory:[{id:'i2',itemSlug:'srd-armor-shield',name:'Schild',quantity:1,equipped:true}] }));
  await p.goto(B + '#/characters/' + CID + '/inventory');
  await p.waitForSelector('.equip-list [data-eq]');
  const notiz = () => p.evaluate(() => document.querySelector('.shield-note')?.textContent.replace(/\s+/g,' ').trim() || '');
  if (!/Schild angelegt/.test(await notiz())) throw new Error('Start: ' + await notiz());
  await p.locator('.equip-list [data-eq]').nth(0).click();
  await p.waitForTimeout(300);
  if (!/im Rucksack nicht/.test(await notiz())) throw new Error('nach dem Ablegen: ' + await notiz());
});

await step('keine Konsolenfehler', async () => {
  const echte = errs.filter(e => e.startsWith('PAGEERROR') || e.startsWith('CONSOLE'));
  if (echte.length) throw new Error(echte.slice(0,2).join(' | '));
});

await b.close();
process.exit(errs.length ? 1 : 0);
