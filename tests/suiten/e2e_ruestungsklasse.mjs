// Wird die Rüstungsklasse überall richtig gerechnet?
//
// Geprüft wird die Rüstungstabelle gegen das SRD 5.1, die Rechnung selbst
// (R.armorClass) und die Zahl, die am Ende auf dem Bogen und in der
// Werteleiste steht.
import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";

const b = await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p = await b.newPage({viewport:{width:1300,height:900}});
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); }
  catch (e) { console.log('  FAIL ' + l + ' :: ' + String(e.message).split(String.fromCharCode(10)).slice(0,3).join(' | ')); errs.push(l); } };

await p.goto(B);
await p.waitForFunction(() => window.DND_RULES && window.DND_DATA?.items?.length);

// --- Daten -------------------------------------------------------------
await step('die Rüstungstabelle stimmt mit dem SRD überein', async () => {
  // slug: [RK, Typ, Geschicklichkeit zählt?, Höchstwert, Stärke-Voraussetzung]
  const soll = {
    'srd-armor-padded-armor': [11,'leicht',true,null,null],
    'srd-armor-leather-armor': [11,'leicht',true,null,null],
    'srd-armor-studded-leather-armor': [12,'leicht',true,null,null],
    'srd-armor-hide-armor': [12,'mittel',true,2,null],
    'srd-armor-chain-shirt': [13,'mittel',true,2,null],
    'srd-armor-scale-mail': [14,'mittel',true,2,null],
    'srd-armor-breastplate': [14,'mittel',true,2,null],
    'srd-armor-half-plate-armor': [15,'mittel',true,2,null],
    'srd-armor-ring-mail': [14,'schwer',null,null,null],
    'srd-armor-chain-mail': [16,'schwer',null,null,13],
    'srd-armor-splint-armor': [17,'schwer',null,null,15],
    'srd-armor-plate-armor': [18,'schwer',null,null,15],
    'srd-armor-shield': [2,'schild',null,null,null],
    // Elfenrüstung ist ein Kettenhemd: mittel, gedeckelt.
    'srd-magic-elven-chain': [13,'mittel',true,2,null],
  };
  const ist = await p.evaluate((slugs) => {
    const items = window.DND_DATA.items || [];
    return Object.fromEntries(slugs.map((s) => {
      const i = items.find((x) => x.slug === s); const st = i?.stats || {};
      return [s, i ? [st.armorClass ?? null, st.type ?? null, st.dexBonus ?? null, st.dexBonusMax ?? null, st.strengthRequirement ?? null] : null];
    }));
  }, Object.keys(soll));
  const falsch = Object.entries(soll)
    .filter(([s, w]) => JSON.stringify(ist[s]) !== JSON.stringify(w))
    .map(([s]) => `${s}: ${JSON.stringify(ist[s])} statt ${JSON.stringify(soll[s])}`);
  if (falsch.length) throw new Error(falsch.slice(0,3).join(' ; '));
});

// --- Die Rechnung -------------------------------------------------------
const rk = (character, ctx) => p.evaluate(([c, k]) => window.DND_RULES.armorClass(c, k).wert, [character, ctx]);
const held = (klasse, level, inventar, unterklasse) => ({
  id:'rk', name:'Prüfling', className:klasse, classes:[{classSlug:klasse, level, subclass:unterklasse||''}],
  inventory: inventar || [],
});
const an = (slug) => ({ itemSlug: slug, quantity: 1, equipped: true });
const im_gepaeck = (slug) => ({ itemSlug: slug, quantity: 1, equipped: false });

await step('ohne Rüstung: 10 + Geschicklichkeit', async () => {
  const v = await rk(held('fighter', 1), { mods:{dexterity:3} });
  if (v !== 13) throw new Error(String(v));
});

await step('leichte Rüstung: voller Geschicklichkeitsbonus', async () => {
  const v = await rk(held('rogue', 1, [an('srd-armor-studded-leather-armor')]), { mods:{dexterity:5} });
  if (v !== 17) throw new Error(String(v));
});

await step('mittlere Rüstung: Geschicklichkeit höchstens +2', async () => {
  const v = await rk(held('cleric', 1, [an('srd-armor-half-plate-armor')]), { mods:{dexterity:5} });
  if (v !== 17) throw new Error(String(v));
});

await step('schwere Rüstung: keine Geschicklichkeit', async () => {
  const v = await rk(held('fighter', 1, [an('srd-armor-plate-armor')]), { mods:{dexterity:3} });
  if (v !== 18) throw new Error(String(v));
});

await step('schwere Rüstung schlägt "10 + Geschicklichkeit" nicht nach oben um', async () => {
  // Ringpanzer 14, Geschicklichkeit +5: nach den Regeln 14, nicht 15.
  const v = await rk(held('fighter', 1, [an('srd-armor-ring-mail')]), { mods:{dexterity:5} });
  if (v !== 14) throw new Error(String(v));
});

await step('Rüstung im Gepäck schützt nicht', async () => {
  const v = await rk(held('fighter', 1, [im_gepaeck('srd-armor-plate-armor')]), { mods:{dexterity:1} });
  if (v !== 11) throw new Error(String(v));
});

await step('von zwei angelegten Rüstungen zählt die bessere', async () => {
  const v = await rk(held('fighter', 1, [an('srd-armor-chain-mail'), an('srd-armor-hide-armor')]), { mods:{dexterity:1} });
  if (v !== 16) throw new Error(String(v));
});

await step('das Schild kommt obendrauf', async () => {
  const v = await rk(held('fighter', 1, [an('srd-armor-chain-mail')]), { mods:{dexterity:0}, schildBonus:2 });
  if (v !== 18) throw new Error(String(v));
});

await step('Ungepanzerte Verteidigung des Barbaren: 10 + GE + KO', async () => {
  const ohne = await rk(held('barbarian', 1), { mods:{dexterity:2, constitution:3} });
  if (ohne !== 15) throw new Error('ohne Schild: ' + ohne);
  // Der Barbar darf dabei ein Schild führen.
  const mit = await rk(held('barbarian', 1), { mods:{dexterity:2, constitution:3}, schildBonus:2 });
  if (mit !== 17) throw new Error('mit Schild: ' + mit);
  // In Rüstung gilt die Rüstung, nicht mehr die ungepanzerte Rechnung.
  const gepanzert = await rk(held('barbarian', 1, [an('srd-armor-hide-armor')]), { mods:{dexterity:2, constitution:3} });
  if (gepanzert !== 14) throw new Error('in Fellrüstung: ' + gepanzert);
});

await step('Ungepanzerte Verteidigung des Mönchs: 10 + GE + WE, ohne Schild', async () => {
  const ohne = await rk(held('monk', 1), { mods:{dexterity:3, wisdom:2} });
  if (ohne !== 15) throw new Error('ohne Schild: ' + ohne);
  // Mit Schild fällt die Mönchsrechnung weg: 10 + GE + Schild.
  const mit = await rk(held('monk', 1), { mods:{dexterity:3, wisdom:2}, schildBonus:2 });
  if (mit !== 15) throw new Error('mit Schild: ' + mit);
});

await step('Drachenzähigkeit des drachenblütigen Zauberers: 13 + GE', async () => {
  const drache = await rk(held('sorcerer', 3, [], 'draconic-bloodline'), { mods:{dexterity:2} });
  if (drache !== 15) throw new Error('drachenblütig: ' + drache);
  const wild = await rk(held('sorcerer', 3, [], 'wild-magic'), { mods:{dexterity:2} });
  if (wild !== 12) throw new Error('wilde Magie: ' + wild);
});

await step('Kampfstil Verteidigung: +1, aber nur in Rüstung', async () => {
  const gepanzert = await rk(held('fighter', 1, [an('srd-armor-chain-mail')]), { mods:{dexterity:0}, kampfstile:['Verteidigung'] });
  if (gepanzert !== 17) throw new Error('in Rüstung: ' + gepanzert);
  const ohne = await rk(held('fighter', 1), { mods:{dexterity:2}, kampfstile:['Verteidigung'] });
  if (ohne !== 12) throw new Error('ohne Rüstung: ' + ohne);
});

await step('magische Boni kommen obendrauf', async () => {
  const v = await rk(held('fighter', 1, [an('srd-armor-plate-armor'), an('srd-magic-armor-plus2')]), { mods:{dexterity:0} });
  if (v !== 20) throw new Error(String(v));
});

await step('Elfenrüstung deckelt die Geschicklichkeit', async () => {
  // Kettenhemd 13, Geschicklichkeit höchstens +2, dazu ihr eigener +1.
  const v = await rk(held('rogue', 5, [an('srd-magic-elven-chain')]), { mods:{dexterity:5} });
  if (v !== 16) throw new Error(String(v));
});

// --- Was am Ende auf dem Bogen steht ------------------------------------
const bogenRk = async (character) => {
  await p.goto(B);
  await p.evaluate((c) => { localStorage.clear(); localStorage.setItem('dnd:characters', JSON.stringify([c])); }, character);
  await p.goto(B + '#/characters/' + character.id);
  await p.waitForSelector('.sheet-pages[data-ready="1"]', {timeout:60000});
  return p.evaluate(() => document.querySelector('.annotationLayer [name="Armor Class"]')?.value);
};
const voll = (over) => ({ id:'rkb', name:'Bogenprüfling', className:'fighter',
  classes:[{classSlug:'fighter', level:3, subclass:''}],
  abilities:{strength:16,dexterity:14,constitution:14,intelligence:10,wisdom:10,charisma:10},
  race:'human', background:'soldier', skillProficiencies:[], languages:[], inventory:[],
  knownSpellIds:[], notes:[], hp:{current:28,max:28,temp:0}, currency:{cp:0,sp:0,ep:0,gp:0,pp:0}, conditions:[], ...over });

await step('der Bogen zeigt die Rüstungsklasse aus Rüstung und Schild', async () => {
  // Kettenpanzer 16 + Schild 2 = 18.
  const v = await bogenRk(voll({ inventory:[an('srd-armor-chain-mail'), an('srd-armor-shield')] }));
  if (v !== '18') throw new Error(v);
});

await step('der Bogen rechnet die Ungepanzerte Verteidigung mit', async () => {
  // Barbar, GE 14 (+2), KO 16 (+3): 10 + 2 + 3 = 15.
  const v = await bogenRk(voll({ id:'rkb', className:'barbarian',
    classes:[{classSlug:'barbarian', level:3, subclass:''}],
    abilities:{strength:16,dexterity:14,constitution:16,intelligence:10,wisdom:10,charisma:10} }));
  if (v !== '15') throw new Error(v);
});

await step('ein überschriebener Attributswert zieht die Rüstungsklasse richtig nach', async () => {
  // Plattenrüstung 18 kennt keine Geschicklichkeit - eine überschriebene
  // Geschicklichkeit darf daran nichts ändern.
  const v = await bogenRk(voll({ inventory:[an('srd-armor-plate-armor')], overrides:{ scores:{ dexterity: 20 } } }));
  if (v !== '18') throw new Error(v);
});

await step('die Werteleiste zeigt dieselbe Zahl wie der Bogen', async () => {
  const c = voll({ inventory:[an('srd-armor-chain-mail'), an('srd-armor-shield')] });
  const bogen = await bogenRk(c);
  const leiste = await p.evaluate(() => {
    const el = [...document.querySelectorAll('.hint')].find((x) => x.textContent.trim() === 'Rüstungsklasse');
    return el?.nextElementSibling?.textContent?.trim();
  });
  if (leiste !== bogen) throw new Error('Leiste ' + leiste + ' vs Bogen ' + bogen);
});

await step('keine Konsolenfehler', async () => {
  const echte = errs.filter(e => e.startsWith('PAGEERROR') || e.startsWith('CONSOLE'));
  if (echte.length) throw new Error(echte.slice(0,2).join(' | '));
});

await b.close();
process.exit(errs.length ? 1 : 0);
