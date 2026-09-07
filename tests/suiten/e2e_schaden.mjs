// Steht überall der richtige Schaden?
//
// Geprüft wird beides: die Daten (Waffenwürfel und Zauberschaden gegen SRD 5.1)
// und die Rechnung (was auf dem Charakterbogen in der Waffenzeile landet).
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
await step('Waffenwürfel und Schadensart stimmen mit dem SRD überein', async () => {
  const soll = {
    'srd-weapon-club': ['1W4','Wuchtschaden',''], 'srd-weapon-dagger': ['1W4','Stichschaden',''],
    'srd-weapon-greatclub': ['1W8','Wuchtschaden',''], 'srd-weapon-handaxe': ['1W6','Hiebschaden',''],
    'srd-weapon-javelin': ['1W6','Stichschaden',''], 'srd-weapon-light-hammer': ['1W4','Wuchtschaden',''],
    'srd-weapon-mace': ['1W6','Wuchtschaden',''], 'srd-weapon-quarterstaff': ['1W6','Wuchtschaden','1W8'],
    'srd-weapon-sickle': ['1W4','Hiebschaden',''], 'srd-weapon-spear': ['1W6','Stichschaden','1W8'],
    'srd-weapon-crossbow-light': ['1W8','Stichschaden',''], 'srd-weapon-dart': ['1W4','Stichschaden',''],
    'srd-weapon-shortbow': ['1W6','Stichschaden',''], 'srd-weapon-sling': ['1W4','Wuchtschaden',''],
    'srd-weapon-battleaxe': ['1W8','Hiebschaden','1W10'], 'srd-weapon-flail': ['1W8','Wuchtschaden',''],
    'srd-weapon-glaive': ['1W10','Hiebschaden',''], 'srd-weapon-greataxe': ['1W12','Hiebschaden',''],
    'srd-weapon-greatsword': ['2W6','Hiebschaden',''], 'srd-weapon-halberd': ['1W10','Hiebschaden',''],
    'srd-weapon-lance': ['1W12','Stichschaden',''], 'srd-weapon-longsword': ['1W8','Hiebschaden','1W10'],
    'srd-weapon-maul': ['2W6','Wuchtschaden',''], 'srd-weapon-morningstar': ['1W8','Stichschaden',''],
    'srd-weapon-pike': ['1W10','Stichschaden',''], 'srd-weapon-rapier': ['1W8','Stichschaden',''],
    'srd-weapon-scimitar': ['1W6','Hiebschaden',''], 'srd-weapon-shortsword': ['1W6','Stichschaden',''],
    'srd-weapon-trident': ['1W6','Stichschaden','1W8'], 'srd-weapon-war-pick': ['1W8','Stichschaden',''],
    'srd-weapon-warhammer': ['1W8','Wuchtschaden','1W10'], 'srd-weapon-whip': ['1W4','Hiebschaden',''],
    'srd-weapon-blowgun': ['1','Stichschaden',''], 'srd-weapon-crossbow-hand': ['1W6','Stichschaden',''],
    'srd-weapon-crossbow-heavy': ['1W10','Stichschaden',''], 'srd-weapon-longbow': ['1W8','Stichschaden',''],
  };
  const ist = await p.evaluate((slugs) => {
    const items = window.DND_DATA.items || [];
    const out = {};
    for (const s of slugs) { const i = items.find((x) => x.slug === s);
      out[s] = i ? [i.stats?.damage || '', i.stats?.damageType || '', i.stats?.twoHandedDamage || ''] : null; }
    return out;
  }, Object.keys(soll));
  const falsch = Object.entries(soll)
    .filter(([s, w]) => !ist[s] || ist[s].join('|') !== w.join('|'))
    .map(([s]) => `${s}: ${ist[s] ? ist[s].join('|') : 'fehlt'} statt ${soll[s].join('|')}`);
  if (falsch.length) throw new Error(falsch.slice(0,3).join(' ; '));
});

await step('Zauberschaden stimmt mit dem SRD überein', async () => {
  const soll = {
    'srd-fire-bolt': '1W10 Feuer', 'srd-acid-splash': '1W6 Säure', 'srd-ray-of-frost': '1W8 Kälte',
    'srd-chill-touch': '1W8 nekrotisch', 'srd-poison-spray': '1W12 Gift', 'srd-sacred-flame': '1W8 gleißend',
    'srd-shocking-grasp': '1W8 Blitz', 'srd-vicious-mockery': '1W4 psychisch', 'srd-produce-flame': '1W8 Feuer',
    'srd-eldritch-blast': '1W10 Energie',
    'srd-burning-hands': '3W6 Feuer', 'srd-inflict-wounds': '3W10 nekrotisch', 'srd-guiding-bolt': '4W6 gleißend',
    'srd-thunderwave': '2W8 Donner', 'srd-hellish-rebuke': '2W10 Feuer',
    'srd-shatter': '3W8 Donner', 'srd-moonbeam': '2W10 gleißend', 'srd-heat-metal': '2W8 Feuer',
    'srd-fireball': '8W6 Feuer', 'srd-lightning-bolt': '8W6 Blitz',
    'srd-blight': '8W8 nekrotisch', 'srd-cone-of-cold': '8W8 Kälte',
    'srd-harm': '14W6 nekrotisch, höchstens bis auf 1 Trefferpunkt',
    'srd-finger-of-death': '7W8 + 30 nekrotisch', 'srd-disintegrate': '10W6 + 40 Kraft',
    'srd-meteor-swarm': '20W6 Feuer + 20W6 Wucht',
  };
  const ist = await p.evaluate((slugs) => {
    const sp = window.DND_DATA.spells || [];
    const out = {};
    for (const s of slugs) { const x = sp.find((y) => y.slug === s); out[s] = x ? (x.mechanics?.sch || '') : null; }
    return out;
  }, Object.keys(soll));
  const falsch = Object.entries(soll).filter(([s, w]) => ist[s] !== w)
    .map(([s]) => `${s}: "${ist[s]}" statt "${soll[s]}"`);
  if (falsch.length) throw new Error(falsch.slice(0,3).join(' ; '));
});

await step('Heilzauber nennen ihre Heilung', async () => {
  const soll = { 'srd-cure-wounds': '1W8 + Zauberattribut', 'srd-healing-word': '1W4 + Zauberattribut',
    'srd-mass-cure-wounds': '3W8 + Zauberattribut', 'srd-heal': '70 Trefferpunkte' };
  const ist = await p.evaluate((slugs) => {
    const sp = window.DND_DATA.spells || [];
    return Object.fromEntries(slugs.map((s) => [s, sp.find((y) => y.slug === s)?.mechanics?.hl ?? null]));
  }, Object.keys(soll));
  const falsch = Object.entries(soll).filter(([s, w]) => ist[s] !== w).map(([s]) => `${s}: "${ist[s]}"`);
  if (falsch.length) throw new Error(falsch.join(' ; '));
});

await step('Hinterhältiger Angriff steigt wie im SRD', async () => {
  const r = await p.evaluate(() => [1,2,3,5,9,11,17,19,20]
    .map((l) => window.DND_RULES.STUFENWERTE.rogue(l)["Hinterhältiger Angriff"]).join(' '));
  const soll = '1W6 1W6 2W6 3W6 5W6 6W6 9W6 10W6 10W6';
  if (r !== soll) throw new Error(r + ' statt ' + soll);
});

await step('Kampfrausch-Schadensbonus steigt wie im SRD', async () => {
  const r = await p.evaluate(() => [1,8,9,15,16,20]
    .map((l) => /\+(\d)$/.exec(window.DND_RULES.STUFENWERTE.barbarian(l)["Kampfrausch"])[1]).join(''));
  if (r !== '223344') throw new Error(r + ' statt 223344');
});

await step('Kampfkunstwürfel steigt wie im SRD', async () => {
  const r = await p.evaluate(() => [1,4,5,10,11,16,17,20]
    .map((l) => window.DND_RULES.martialArtsDie(l)).join(' '));
  if (r !== '4 4 6 6 8 8 10 10') throw new Error(r);
});

// --- Rechnung in der Waffenzeile ---------------------------------------
const zeile = (slug, ctx) => p.evaluate(([s, c]) => {
  const item = (window.DND_DATA.items || []).find((i) => i.slug === s);
  return window.DND_RULES.weaponLine(item, c);
}, [slug, ctx]);

await step('Nahkampfwaffe: Stärke auf Angriff und Schaden', async () => {
  const z = await zeile('srd-weapon-greatsword', { mods:{strength:3,dexterity:1}, pb:2 });
  if (z.damage !== '2W6 Hiebschaden +3') throw new Error(z.damage);
  if (z.attackBonus !== 5) throw new Error('Angriff ' + z.attackBonus);
});

await step('Fernkampfwaffe: Geschicklichkeit, nicht Stärke', async () => {
  const z = await zeile('srd-weapon-longbow', { mods:{strength:0,dexterity:4}, pb:3 });
  if (z.damage !== '1W8 Stichschaden +4') throw new Error(z.damage);
  if (z.attackBonus !== 7) throw new Error('Angriff ' + z.attackBonus);
});

await step('Finesse-Waffe: das bessere der beiden Attribute', async () => {
  const a = await zeile('srd-weapon-rapier', { mods:{strength:1,dexterity:4}, pb:2 });
  const s = await zeile('srd-weapon-rapier', { mods:{strength:4,dexterity:1}, pb:2 });
  if (a.damage !== '1W8 Stichschaden +4' || s.damage !== '1W8 Stichschaden +4') throw new Error(a.damage + ' / ' + s.damage);
});

await step('Vielseitige Waffe zeigt beide Würfel', async () => {
  const z = await zeile('srd-weapon-longsword', { mods:{strength:3,dexterity:0}, pb:2 });
  if (z.damage !== '1W8/1W10 Hiebschaden +3') throw new Error(z.damage);
});

await step('Magische Waffe: Bonus auf Angriff UND Schaden', async () => {
  const z = await zeile('srd-magic-weapon-plus2', { mods:{strength:2,dexterity:0}, pb:2 });
  if (z.damage !== '1W8/1W10 Hiebschaden +4') throw new Error(z.damage);
  if (z.attackBonus !== 6) throw new Error('Angriff ' + z.attackBonus);
});

await step('Zusatzschaden einer magischen Waffe steht dabei', async () => {
  const z = await zeile('srd-magic-flame-tongue', { mods:{strength:3,dexterity:0}, pb:2 });
  if (!/\+ 2W6 Feuer/.test(z.damage)) throw new Error(z.damage);
});

await step('Mönchswaffe: Kampfkunstwürfel und Geschicklichkeit', async () => {
  // Kampfstab 1W6; ein Mönch der 11. Stufe würfelt 1W8 und darf GE nehmen.
  const ohne = await zeile('srd-weapon-quarterstaff', { mods:{strength:0,dexterity:4}, pb:4, monkLevel:0 });
  const mit  = await zeile('srd-weapon-quarterstaff', { mods:{strength:0,dexterity:4}, pb:4, monkLevel:11 });
  if (ohne.damage !== '1W6/1W8 Wuchtschaden') throw new Error('ohne Mönch: ' + ohne.damage);
  if (mit.damage !== '1W8 Wuchtschaden +4') throw new Error('mit Mönch: ' + mit.damage);
  if (mit.attackBonus !== 8) throw new Error('Angriff ' + mit.attackBonus);
  if (!/Kampfkunst/.test(mit.note)) throw new Error('Notiz: ' + mit.note);
});

await step('Kampfkunst verdrängt den größeren Waffenwürfel nicht', async () => {
  // Kurzschwert 1W6, Mönch der 1. Stufe: Kampfkunst 1W4 - der Würfel bleibt.
  const z = await zeile('srd-weapon-shortsword', { mods:{strength:0,dexterity:3}, pb:2, monkLevel:1 });
  if (z.damage !== '1W6 Stichschaden +3') throw new Error(z.damage);
});

await step('Kampfstil Duellieren steht als Hinweis in der Notizspalte', async () => {
  const ein = await zeile('srd-weapon-longsword', { mods:{strength:3,dexterity:0}, pb:2, kampfstile:['Duellieren'] });
  const zwei = await zeile('srd-weapon-greatsword', { mods:{strength:3,dexterity:0}, pb:2, kampfstile:['Duellieren'] });
  if (!/Duellieren/.test(ein.note)) throw new Error('einhändig: ' + ein.note);
  if (/Duellieren/.test(zwei.note)) throw new Error('zweihändig sollte nichts sagen: ' + zwei.note);
});

await step('Kampfstil Bogenschießen zählt +2 auf den Fernkampfangriff', async () => {
  const fern = await zeile('srd-weapon-longbow', { mods:{strength:0,dexterity:3}, pb:2, kampfstile:['Bogenschießen'] });
  const nah = await zeile('srd-weapon-longsword', { mods:{strength:3,dexterity:0}, pb:2, kampfstile:['Bogenschießen'] });
  if (fern.attackBonus !== 7) throw new Error('Fernkampf ' + fern.attackBonus);
  if (nah.attackBonus !== 5) throw new Error('Nahkampf ' + nah.attackBonus);
});

await step('Unbewaffneter Angriff: 1 + Stärke, beim Mönch der Kampfkunstwürfel', async () => {
  const r = await p.evaluate(() => {
    const R = window.DND_RULES;
    const ohne = R.unarmedStrike({ classes:[{classSlug:'fighter',level:5}] }, {strength:3,dexterity:1,pb:3});
    const mit  = R.unarmedStrike({ classes:[{classSlug:'monk',level:5}] }, {strength:0,dexterity:4,pb:3});
    return [ohne.damage, mit.damage, mit.attackBonus];
  });
  if (r[0] !== '1 Wucht +3') throw new Error(r[0]);
  if (r[1] !== '1W6 Wucht +4') throw new Error(r[1]);
  if (r[2] !== 7) throw new Error('Angriff ' + r[2]);
});

// --- Wertetabelle im Nachschlagen --------------------------------------
await step('die Wertetabelle beginnt erst, wo es das Merkmal gibt', async () => {
  const r = await p.evaluate(() => {
    const R = window.DND_RULES;
    return {
      kaempfer: R.scalingTable('fighter', 'Extra-Angriff')[0]?.level,
      zauberer: R.scalingTable('sorcerer', 'Quelle der Magie')[0]?.level,
      kleriker: R.scalingTable('cleric', 'Kanalisiere Göttlichkeit')[0]?.level,
      schurke: R.scalingTable('rogue', 'Hinterhältiger Angriff')[0]?.level,
    };
  });
  if (r.kaempfer !== 5) throw new Error('Extra-Angriff ab Stufe ' + r.kaempfer);
  if (r.zauberer !== 2) throw new Error('Quelle der Magie ab Stufe ' + r.zauberer);
  if (r.kleriker !== 2) throw new Error('Kanalisiere Göttlichkeit ab Stufe ' + r.kleriker);
  if (r.schurke !== 1) throw new Error('Hinterhältiger Angriff ab Stufe ' + r.schurke);
});

// --- Waffenübung --------------------------------------------------------
await step('ohne Übung zählt der Übungsbonus nicht mit', async () => {
  const magier = { mods:{strength:2,dexterity:0}, pb:3, uebungen:['Dolch','Wurfpfeil','Schleuder','Kampfstab','Leichte Armbrust'] };
  const kaempfer = { mods:{strength:2,dexterity:0}, pb:3, uebungen:['Einfache Waffen','Kriegswaffen'] };
  const a = await zeile('srd-weapon-greatsword', magier);
  const b = await zeile('srd-weapon-greatsword', kaempfer);
  if (a.attackBonus !== 2) throw new Error('Magier: ' + a.attackBonus);
  if (!/nicht geübt/.test(a.note)) throw new Error('Notiz fehlt: ' + a.note);
  if (b.attackBonus !== 5) throw new Error('Kämpfer: ' + b.attackBonus);
  if (/nicht geübt/.test(b.note)) throw new Error('falsche Warnung: ' + b.note);
  // Der Schaden bleibt in beiden Fällen gleich - Übung zählt nur auf den Angriff.
  if (a.damage !== b.damage) throw new Error(a.damage + ' / ' + b.damage);
});

await step('einzeln aufgezählte Waffen gelten als geübt', async () => {
  // Der Magier darf den Kampfstab führen, obwohl er keine "Einfachen Waffen" hat.
  const z = await zeile('srd-weapon-quarterstaff', { mods:{strength:1,dexterity:0}, pb:2,
    uebungen:['Dolch','Wurfpfeil','Schleuder','Kampfstab','Leichte Armbrust'] });
  if (z.attackBonus !== 3) throw new Error('Angriff ' + z.attackBonus);
  if (/nicht geübt/.test(z.note)) throw new Error('Notiz: ' + z.note);
});

await step('bei unbekanntem Grundtyp wird nichts behauptet', async () => {
  // Magische und eigene Waffen tragen keinen Grundtyp - dann keine Warnung.
  const z = await zeile('srd-magic-flame-tongue', { mods:{strength:2,dexterity:0}, pb:3, uebungen:['Dolch'] });
  if (z.proficient !== null) throw new Error('proficient=' + z.proficient);
  if (/nicht geübt/.test(z.note)) throw new Error('Notiz: ' + z.note);
});

await step('die Übungsliste des Druiden nennt die Waffen so, wie sie heißen', async () => {
  const fehlend = await p.evaluate(() => {
    const items = window.DND_DATA.items || [];
    const liste = window.DND_RULES.rulesFor('druid').weapons || [];
    return liste.filter((n) => n !== 'Einfache Waffen' && n !== 'Kriegswaffen'
      && !items.some((i) => i.name === n));
  });
  if (fehlend.length) throw new Error('kein Gegenstand heißt so: ' + fehlend.join(', '));
});

await step('keine Klasse nennt eine Waffe, die es nicht gibt', async () => {
  const fehlend = await p.evaluate(() => {
    const items = window.DND_DATA.items || [];
    const R = window.DND_RULES;
    const out = [];
    for (const c of window.DND_DATA.classes || []) {
      for (const n of R.rulesFor(c.slug)?.weapons || []) {
        if (n === 'Einfache Waffen' || n === 'Kriegswaffen') continue;
        if (!items.some((i) => i.name === n)) out.push(c.slug + ': ' + n);
      }
    }
    return out;
  });
  if (fehlend.length) throw new Error(fehlend.slice(0,5).join(' ; '));
});

// --- Angriffsbonus der Monster -----------------------------------------
await step('der Angriffsbonus der Monster stimmt mit dem SRD überein', async () => {
  const soll = { 'Goblin': {'Krummsäbel':4,'Kurzbogen':4}, 'Ork': {'Großaxt':5,'Speer':5},
    'Wolf': {'Biss':4}, 'Zombie': {'Schlag':3}, 'Skelett': {'Kurzschwert':4,'Kurzbogen':4},
    'Bürgerlicher': {'Knüppel':2}, 'Oger': {'Großknüppel':6,'Speer':6},
    'Troll': {'Biss':7,'Kralle':7}, 'Ausgewachsener schwarzer Drache': {'Biss':11,'Kralle':11,'Schweif':11} };
  const ist = await p.evaluate((namen) => {
    const ms = window.DND_DATA.monsters || [];
    const R = window.DND_RULES;
    const out = {};
    for (const n of namen) { const m = ms.find((x) => x.name === n);
      out[n] = m ? Object.fromEntries((m.actions || []).map((a) => [a.name, R.monsterAttackBonus(a, m)])) : null; }
    return out;
  }, Object.keys(soll));
  const falsch = [];
  for (const [name, aktionen] of Object.entries(soll)) {
    for (const [aktion, wert] of Object.entries(aktionen)) {
      const r = ist[name]?.[aktion];
      if (r !== wert) falsch.push(`${name}/${aktion}: ${r} statt +${wert}`);
    }
  }
  if (falsch.length) throw new Error(falsch.slice(0,4).join(' ; '));
});

await step('Aktionen ohne Angriff bekommen keinen Bonus angedichtet', async () => {
  const r = await p.evaluate(() => {
    const ms = window.DND_DATA.monsters || [];
    const R = window.DND_RULES;
    const troll = ms.find((m) => m.name === 'Troll');
    const drache = ms.find((m) => m.name === 'Ausgewachsener schwarzer Drache');
    return {
      mehrfach: R.monsterAttackBonus(troll.actions.find((a) => a.name === 'Mehrfachangriff'), troll),
      odem: R.monsterAttackBonus(drache.actions.find((a) => /Säureatem/.test(a.name)), drache),
    };
  });
  if (r.mehrfach !== null) throw new Error('Mehrfachangriff: ' + r.mehrfach);
  if (r.odem !== null) throw new Error('Odem: ' + r.odem);
});

await step('der Statblock zeigt den Angriffsbonus an', async () => {
  await p.goto(B + '#/compendium/monsters/srd-monster-goblin');
  await p.waitForSelector('.stat-action');
  const t = await p.textContent('.page');
  if (!/\+4 auf den Angriff/.test(t)) throw new Error('kein Angriffsbonus im Statblock');
});

// --- Schaden im Spiel abziehen -----------------------------------------
await step('Schaden geht zuerst auf temporäre Trefferpunkte', async () => {
  const CID = 'sd1';
  const CHAR = {id:CID,name:'Prüfling',className:'fighter',classes:[{classSlug:'fighter',level:3,subclass:''}],
    abilities:{strength:16,dexterity:14,constitution:14,intelligence:10,wisdom:10,charisma:10},
    race:'human',background:'soldier',skillProficiencies:[],languages:[],inventory:[],knownSpellIds:[],notes:[],
    hp:{current:20,max:28,temp:5},currency:{cp:0,sp:0,ep:0,gp:0,pp:0},conditions:[]};
  await p.goto(B);
  await p.evaluate((c) => { localStorage.clear(); localStorage.setItem('dnd:characters', JSON.stringify([c])); }, CHAR);
  await p.goto(B + '#/characters/' + CID + '/play');
  await p.waitForSelector('#hp-minus');
  await p.fill('#hp-delta', '8');
  await p.click('#hp-minus');
  await p.waitForTimeout(300);
  const hp = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:characters'))[0].hp);
  // 8 Schaden auf 5 temporäre: die sind weg, 3 gehen an die echten TP.
  if (hp.temp !== 0 || hp.current !== 17) throw new Error(JSON.stringify(hp));
});

await step('Trefferpunkte fallen nicht unter null', async () => {
  await p.fill('#hp-delta', '99');
  await p.click('#hp-minus');
  await p.waitForTimeout(300);
  const hp = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:characters'))[0].hp);
  if (hp.current !== 0) throw new Error(JSON.stringify(hp));
});

await step('Heilung überschreitet das Maximum nicht', async () => {
  await p.fill('#hp-delta', '99');
  await p.click('#hp-plus');
  await p.waitForTimeout(300);
  const hp = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:characters'))[0].hp);
  if (hp.current !== hp.max) throw new Error(JSON.stringify(hp));
});

// --- Der fertige Bogen --------------------------------------------------
await step('der Bogen zeigt den gerechneten Schaden in der Waffenzeile', async () => {
  const CID = 'sd2';
  const CHAR = {id:CID,name:'Klingenträger',className:'fighter',classes:[{classSlug:'fighter',level:5,subclass:''}],
    abilities:{strength:18,dexterity:12,constitution:14,intelligence:10,wisdom:10,charisma:10},
    race:'human',background:'soldier',skillProficiencies:[],languages:[],
    inventory:[{itemSlug:'srd-weapon-longsword',quantity:1},{itemSlug:'srd-weapon-longbow',quantity:1}],
    knownSpellIds:[],notes:[],hp:{current:40,max:44,temp:0},currency:{cp:0,sp:0,ep:0,gp:0,pp:0},conditions:[]};
  await p.goto(B);
  await p.evaluate((c) => { localStorage.clear(); localStorage.setItem('dnd:characters', JSON.stringify([c])); }, CHAR);
  await p.goto(B + '#/characters/' + CID);
  await p.waitForSelector('.sheet-pages[data-ready="1"]', {timeout:60000});
  const v = await p.evaluate(() => {
    const q = (n) => document.querySelector(`.annotationLayer [name="${n}"]`)?.value;
    return { n1:q('NAME - WEAPON 1'), d1:q('DAMAGE/TYPE - WEAPON 1'), b1:q('BONUS/DC - WEAPON 1'),
             n2:q('NAME - WEAPON 2'), d2:q('DAMAGE/TYPE - WEAPON 2'), b2:q('BONUS/DC - WEAPON 2'),
             n3:q('NAME - WEAPON 3'), d3:q('DAMAGE/TYPE - WEAPON 3') };
  });
  // Stärke 18 (+4), Geschicklichkeit 12 (+1), Übungsbonus +3.
  if (v.n1 !== 'Langschwert' || v.d1 !== '1W8/1W10 Hiebschaden +4' || v.b1 !== '+7') throw new Error(JSON.stringify(v));
  if (v.n2 !== 'Langbogen' || v.d2 !== '1W8 Stichschaden +1' || v.b2 !== '+4') throw new Error(JSON.stringify(v));
  if (v.n3 !== 'Unbewaffneter Angriff' || v.d3 !== '1 Wucht +4') throw new Error(JSON.stringify(v));
});

await step('keine Konsolenfehler', async () => {
  const echte = errs.filter(e => e.startsWith('PAGEERROR') || e.startsWith('CONSOLE'));
  if (echte.length) throw new Error(echte.slice(0,2).join(' | '));
});

await b.close();
process.exit(errs.length ? 1 : 0);
