import { REPO, shot } from "../helfer/umgebung.mjs";
import { PDFDocument } from 'pdf-lib';
import fs from 'node:fs';
// Minimal DOM/browser shims so the browser modules load under Node.
global.window = global;
global.atob = (b64)=>Buffer.from(b64,'base64').toString('binary');
global.URL = { createObjectURL:()=> 'blob:test', revokeObjectURL(){} };

global.document = { querySelector:()=>null, createElement:()=>({dataset:{},click(){}, style:{}}), head:{appendChild(){}} };
global.PDFLib = { PDFDocument };

for (const f of ['js/data.js','js/data-srd-extra.js','js/storage.js','js/lib.js','js/rules.js','js/sheet-pdf.js'])
  new Function(fs.readFileSync(`${REPO}/${f}`,'utf8')).call(global);

// Die Vorlage liegt als base64 in js/sheet-template.js - dieselbe Quelle,
// die auch der Browser nutzt. Frueher las diese Suite eine eigene
// sheet-slim.pdf aus ihrem Arbeitsverzeichnis; die gab es im Repository
// gar nicht und in der CI erst recht nicht.
new Function(fs.readFileSync(`${REPO}/js/sheet-template.js`,'utf8')).call(global);

const D=window.DND_DATA, R=window.DND_RULES;
// A level-8 wizard: caster, spells, armour, background, skills, coins...
const wiz = D.classes.find(c=>c.slug==='wizard');
const spells = D.spells.filter(s=>s.classes.includes('wizard')).slice(0,34);
const char = {
  id:'t1', name:'Thalion Blattschreiter', className:'wizard', subclass:'evocation',
  race:'elf-high', background:'sage', alignment:'Neutral Gut', xp:34000,
  abilities:{str:8,dex:14,con:13,int:15,wis:12,cha:10},
  maxLevel:20, targetLevel:8,
  skillProficiencies:['arcana','investigation'],
  languages:['Gemeinsprache','Elfisch','Drakonisch'],
  knownSpellIds: spells.map(s=>s.slug),
  levelChoices:[], feats:['Magie-Initiierter'],
  inventory:[
    {id:'a',itemSlug:'srd-weapon-quarterstaff',name:'Kampfstab',quantity:1,equipped:true},
    {id:'b',itemSlug:'srd-armor-leather-armor',name:'Lederruestung',quantity:1,equipped:true},
    {id:'c',itemSlug:'holy-symbol',name:'Heiliges Symbol',quantity:1,equipped:false},
  ],
  currency:{cp:12,sp:5,ep:0,gp:140,pp:2},
  hp:{current:38,max:44,temp:5}, spentHitDice:2,
  deathSaves:{successes:2,failures:1}, inspiration:true,
  spellSlots:{1:2,2:1,3:0,4:1}, attunement:['Stab der Flammen'],
  appearance:'Schlank, silbernes Haar, moosgruener Umhang.',
  backstory:'Wuchs im Blattwald auf und studierte die alten Runen.',
  conditions:[], notes:[],
};

const bytes = await window.DND_SHEET.fillSheet(char);
fs.writeFileSync(shot('filled.pdf'), bytes);
console.log('filled pdf bytes:', bytes.length);

// --- read it back and assert ---
const back = await PDFDocument.load(bytes);
const form = back.getForm();
const txt = n => { try { return form.getTextField(n).getText() ?? ''; } catch { return '<missing>'; } };
const chk = n => { try { return form.getCheckBox(n).isChecked(); } catch { return '<missing>'; } };

const expect=[];
const t=(label,actual,pred)=>expect.push({label,actual,ok:pred(actual)});
const nonEmpty=v=>v!=='' && v!=='<missing>';

t('Name', txt('Name'), v=>v==='Thalion Blattschreiter');
t('Class', txt('Class'), v=>v==='Magier');
t('Subclass', txt('Subclass'), nonEmpty);
t('Species', txt('Species'), nonEmpty);
t('Background', txt('Background'), nonEmpty);
t('Level', txt('Level'), v=>v==='8');
t('PROF BONUS', txt('PROF BONUS'), v=>v==='+3');
t('INT SCORE (15 +1 elf)', txt('INT SCORE'), v=>v==='16');
t('DEX SCORE (14 +2 elf)', txt('DEX SCORE'), v=>v==='16');
t('INT MOD', txt('INT MOD'), v=>v==='+3');
t('WIS SAVE via Text Field71', txt('Text Field71'), nonEmpty);
t('INT SAVE (prof)', txt('INT SAVE'), v=>v==='+6');
t('STR SAVE (no prof)', txt('STR SAVE'), v=>v==='-1');
t('save dot INT checked', chk('Check Box25'), v=>v===true);
t('save dot STR unchecked', chk('Check Box18'), v=>v===false);
t('ARCANA (prof)', txt('ARCANA'), v=>v==='+6');
t('ARCANA dot', chk('Check Box24'), v=>v===true);
t('HISTORY (bg sage) dot', chk('Check Box20'), v=>v===true);
t('ATHLETICS (no prof)', txt('ATHLETICS'), v=>v==='-1');
t('Armor Class (leather 11 + dex3)', txt('Armor Class'), v=>v==='14');
t('SPEED', txt('SPEED'), nonEmpty);
t('PASSIVE PERCEPTION', txt('PASSIVE PERCEPTION'), nonEmpty);
t('Max HP', txt('Max HP'), v=>v==='44');
t('Current HP', txt('Current HP'), v=>v==='38');
t('Temp HP', txt('Temp HP'), v=>v==='5');
t('Max HD', txt('Max HD'), v=>v==='8d6');
t('LANGUAGES', txt('LANGUAGES'), v=>v.includes('Elfisch'));
t('WEAPON PROF', txt('WEAPON PROF'), nonEmpty);
t('SPECIES TRAITS', txt('SPECIES TRAITS'), nonEmpty);
t('CLASS FEATURES 1', txt('CLASS FEATURES 1'), nonEmpty);
t('EQUIPMENT incl. placeholder item', txt('EQUIPMENT'), v=>v.includes('Heiliges Symbol'));
t('GP', txt('GP'), v=>v==='140');
t('APPEARANCE', txt('APPEARANCE'), nonEmpty);
t('BACKSTORY', txt('BACKSTORY / PERSONALITY'), nonEmpty);
t('SPELLCASTING ABILITY', txt('SPELLCASTING ABILITY'), v=>v==='Intelligenz');
t('SPELL SAVE DC (8+3+3)', txt('SPELL SAVE DC'), v=>v==='14');
t('SPELL ATTACK', txt('SPELL ATTACK BONUS'), v=>v==='+6');
t('LVL1 TOTAL (wizard 8)', txt('LVL1 TOTAL'), v=>v==='4');
t('LVL4 TOTAL (wizard 8)', txt('LVL4 TOTAL'), v=>v==='2');
t('LVL5 TOTAL empty at L8', txt('LVL5 TOTAL'), v=>v==='');
t('slot pip L1 #1 used', chk('Check Box52'), v=>v===true);
t('slot pip L1 #3 unused', chk('Check Box40'), v=>v===false);
t('first spell row name', txt('SPELL NAME'), nonEmpty);
t('first spell row level', txt('SPELL LEVEL'), nonEmpty);
// Auf dem Bogen stehen nur Zauber, die der Charakter auf seiner Stufe auch
// wirken kann. Der Magier hier ist Stufe 8 und kommt bis Grad 4; die Vorlage
// nimmt aber die ersten 34 Magierzauber, darunter hoehere Grade. Geprueft wird
// deshalb, dass genau die wirkbaren dastehen - und keiner darueber.
{
  const rowNames = ['', ...Array.from({length:29},(_,i)=>String(i))].map(sfx=>txt('SPELL NAME'+sfx)).filter(Boolean);
  const byName = Object.fromEntries(D.spells.map(s=>[s.name,s]));
  const grade = rowNames.map(n=>byName[n]?.level).filter(v=>v!=null);
  t('Zauberzeilen gefuellt', rowNames.length, v=>v>=10);
  t('kein Zauber ueber Grad 4 auf dem Bogen (Magier Stufe 8)', Math.max(...grade), v=>v<=4);
  const erwartet = spells.filter(s=>s.level<=4).length;
  t('alle wirkbaren Zauber stehen drauf', rowNames.length, v=>v===Math.min(erwartet,30));
}
t('weapon 1 name', txt('NAME - WEAPON 1'), v=>v==='Quarterstab');
t('weapon 1 bonus', txt('BONUS/DC - WEAPON 1'), nonEmpty);
t('inspiration', chk('Check Box1'), v=>v===true);
t('death save success 2', chk('Check Box'in{}?'':'SUCCESS CTR chk'), v=>v===true);
t('death save success 3 unset', chk('SUCCESS RIGHT chk'), v=>v===false);
t('death fail 1', chk('FAILURE LEFT chk'), v=>v===true);
t('armor prof light (wizard=none)', chk('Check Box33'), v=>v===false);
t('attunement 1', txt('ATTUNMENT 1'), nonEmpty);
t('attunement chk', chk('Check Box63'), v=>v===true);

const bad=expect.filter(e=>!e.ok);
for(const e of expect) console.log((e.ok?'  ok  ':'  FAIL'), e.label, '=>', JSON.stringify(e.actual));
console.log('\n'+(expect.length-bad.length)+'/'+expect.length+' assertions passed');
if(bad.length) process.exit(1);
