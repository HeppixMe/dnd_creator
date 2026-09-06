import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:1400,height:1000}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+String(e.message).split('\n').slice(0,3).join(' | '));errs.push(l)}};
await p.goto(B); await p.evaluate(()=>localStorage.clear());

// Basis: Kämpfer (mit Schildübung), 14 GES -> RK 12 ohne alles
const base=()=>({id:'s1',name:'Schildmaid',className:'fighter',subclass:'champion',targetLevel:5,
  classes:[{classSlug:'fighter',level:5,subclass:'champion'}],
  abilities:{strength:16,dexterity:14,constitution:14,intelligence:10,wisdom:10,charisma:10},
  race:'human',background:'soldier',skillProficiencies:[],languages:[],inventory:[],
  knownSpellIds:[],notes:[],hp:{current:40,max:40,temp:0},currency:{},conditions:[],asiChoices:{},featChoices:{}});
const rk=(inv,klasse)=>p.evaluate(([inv,klasse,c])=>{
  c.inventory=inv; if(klasse){c.className=klasse;c.classes=[{classSlug:klasse,level:5,subclass:''}];}
  const d=window.DND_SHEET.derive(c);
  return {ac:d.ac, shield:d.shield};
},[inv,klasse,base()]);

const SCHILD={id:'i1',itemSlug:'srd-armor-shield',name:'Schild',quantity:1,equipped:false};
const ZWEIHAND=(eq)=>({id:'i2',itemSlug:'srd-weapon-greataxe',name:'Großaxt',quantity:1,equipped:eq});

await step('ein Schild im Gepäck gibt KEINE Rüstungsklasse mehr', async()=>{
  const ohne=await rk([]);
  const drin=await rk([{...SCHILD,equipped:false}]);
  if(drin.ac!==ohne.ac) throw new Error(`Rucksack-Schild hebt RK von ${ohne.ac} auf ${drin.ac}`);
  if(drin.shield.counts) throw new Error('zählt trotzdem');
  if(!/Gepäck/.test(drin.shield.probleme.join(' '))) throw new Error(JSON.stringify(drin.shield));
});

await step('angelegt gibt es +2', async()=>{
  const ohne=await rk([]);
  const an=await rk([{...SCHILD,equipped:true}]);
  if(an.ac!==ohne.ac+2) throw new Error(`${ohne.ac} -> ${an.ac}`);
  if(!an.shield.counts) throw new Error(JSON.stringify(an.shield));
  if(an.shield.probleme.length||an.shield.hinweise.length) throw new Error('unerwartete Meldung: '+JSON.stringify(an.shield));
});

await step('mit zweihändiger Waffe zählt es nicht', async()=>{
  const ohne=await rk([]);
  const beides=await rk([{...SCHILD,equipped:true},ZWEIHAND(true)]);
  if(beides.ac!==ohne.ac) throw new Error(`RK ${beides.ac}, erwartet ${ohne.ac}`);
  if(beides.shield.counts) throw new Error('zählt trotzdem');
  if(!/Hände/.test(beides.shield.probleme.join(' '))) throw new Error(JSON.stringify(beides.shield.probleme));
});

await step('die Waffe nur im Gepäck stört nicht', async()=>{
  const ohne=await rk([]);
  const r=await rk([{...SCHILD,equipped:true},ZWEIHAND(false)]);
  if(r.ac!==ohne.ac+2) throw new Error(`RK ${r.ac}, erwartet ${ohne.ac+2}`);
});

await step('zwei Schilde geben nicht +4', async()=>{
  const ohne=await rk([]);
  const r=await rk([{...SCHILD,equipped:true},{...SCHILD,id:'i3',equipped:true}]);
  if(r.ac!==ohne.ac+2) throw new Error(`RK ${r.ac}, erwartet ${ohne.ac+2}`);
  if(!/nur das beste/.test(r.shield.hinweise.join(' '))) throw new Error(JSON.stringify(r.shield.hinweise));
});

await step('ohne Übung gilt der Schutz, wird aber gemeldet', async()=>{
  // Magier ist mit Schilden nicht geübt
  const ohne=await rk([],'wizard');
  const r=await rk([{...SCHILD,equipped:true}],'wizard');
  if(r.ac!==ohne.ac+2) throw new Error(`RK ${r.ac}, erwartet ${ohne.ac+2} – der Schutz gilt auch ungeübt`);
  if(!r.shield.counts) throw new Error('sollte zählen');
  if(!/nicht geübt/.test(r.shield.hinweise.join(' '))) throw new Error(JSON.stringify(r.shield.hinweise));
});

await step('das Inventar sagt, woran es liegt', async()=>{
  const c=base(); c.inventory=[{...SCHILD,equipped:false}];
  await p.evaluate((c)=>localStorage.setItem('dnd:characters',JSON.stringify([c])),c);
  await p.goto(B+'#/characters/s1/inventory'); await p.waitForSelector('.shield-note');
  const t=await p.textContent('.shield-note');
  if(!/zählt gerade nicht/.test(t)) throw new Error(t.replace(/\s+/g,' ').slice(0,160));
  if(!/Gepäck/.test(t)) throw new Error(t.replace(/\s+/g,' ').slice(0,160));
});

await step('angelegt meldet das Inventar den Gewinn', async()=>{
  const c=base(); c.inventory=[{...SCHILD,equipped:true}];
  await p.evaluate((c)=>localStorage.setItem('dnd:characters',JSON.stringify([c])),c);
  await p.goto(B+'#/characters/s1/inventory'); await p.reload(); await p.waitForSelector('.shield-note');
  const t=await p.textContent('.shield-note');
  if(!/\+2 Rüstungsklasse/.test(t)) throw new Error(t.replace(/\s+/g,' ').slice(0,160));
});

await step('ohne Schild steht dort gar nichts', async()=>{
  const c=base();
  await p.evaluate((c)=>localStorage.setItem('dnd:characters',JSON.stringify([c])),c);
  await p.goto(B+'#/characters/s1/inventory'); await p.reload(); await p.waitForSelector('.inv-search');
  if(await p.$('.shield-note')) throw new Error('Hinweis ohne Schild');
});

console.log('\nERRORS ('+errs.length+'):'); errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
