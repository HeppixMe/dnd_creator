import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:1400,height:1000}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+String(e.message).split('\n').slice(0,3).join(' | '));errs.push(l)}};
const CHAR={id:'pn1',name:'Grüne Hexe von Ostwald',className:'wizard',subclass:'',targetLevel:5,
  classes:[{classSlug:'wizard',level:5,subclass:''}],
  abilities:{strength:10,dexterity:14,constitution:13,intelligence:16,wisdom:12,charisma:8},
  race:'human',background:'sage',skillProficiencies:[],languages:[],inventory:[],
  knownSpellIds:[],notes:[],hp:{current:30,max:30,temp:0},currency:{},conditions:[],asiChoices:{},featChoices:{}};
await p.goto(B);
await p.evaluate(c=>{localStorage.clear();localStorage.setItem('dnd:characters',JSON.stringify([c]))},CHAR);

// Umlaute werden lesbar umgeschrieben, nicht ersetzt: enthaelt das
// download-Attribut ein Nicht-ASCII-Zeichen, wirft Chromium den Namen ganz weg.
await step('der Dateiname ist der Charaktername, Umlaute lesbar umgeschrieben', async()=>{
  const r=await p.evaluate(()=>({
    hexe:window.DND_SHEET.fileNameFor({name:'Grüne Hexe von Ostwald'}),
    bjoern:window.DND_SHEET.fileNameFor({name:'Björn Eisenfaust'}),
    strasse:window.DND_SHEET.fileNameFor({name:'Straße'}),
    cafe:window.DND_SHEET.fileNameFor({name:'Café Renard'}),
  }));
  const soll={hexe:'Gruene Hexe von Ostwald.pdf',bjoern:'Bjoern Eisenfaust.pdf',
    strasse:'Strasse.pdf',cafe:'Cafe Renard.pdf'};
  for(const [k,v] of Object.entries(soll)) if(r[k]!==v) throw new Error(`${k}: ${r[k]}, erwartet ${v}`);
  for(const v of Object.values(r)) if(/[^\x20-\x7E]/.test(v)) throw new Error('nicht-ASCII im Namen: '+v);
});

await step('unmögliche Zeichen fallen raus, der Rest bleibt', async()=>{
  const r=await p.evaluate(()=>({
    schraeg:window.DND_SHEET.fileNameFor({name:'Bru/no: der "Große"'}),
    leer:window.DND_SHEET.fileNameFor({name:'   '}),
    ohne:window.DND_SHEET.fileNameFor({}),
    punkte:window.DND_SHEET.fileNameFor({name:'...Schatten...'}),
  }));
  for(const [k,v] of Object.entries(r)){
    if(/[\\/:*?"<>|]/.test(v)) throw new Error(k+' enthält verbotene Zeichen: '+v);
    if(!v.endsWith('.pdf')) throw new Error(k+': '+v);
  }
  if(r.leer!=='Charakterbogen.pdf') throw new Error('leerer Name: '+r.leer);
  if(r.ohne!=='Charakterbogen.pdf') throw new Error('fehlender Name: '+r.ohne);
  if(!/Grosse/.test(r.schraeg)) throw new Error('Umlaut nicht umgeschrieben: '+r.schraeg);
});

await step('der Download heißt wirklich so', async()=>{
  await p.goto(B+'#/characters/pn1'); await p.waitForSelector('.sheet-pages[data-ready="1"]',{timeout:60000});
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#dl-pdf')]);
  const name=dl.suggestedFilename();
  if(name!=='Gruene Hexe von Ostwald.pdf') throw new Error(name);
});

await step('die heruntergeladene Datei ist weiter ausfüllbar', async()=>{
  const r=await p.evaluate(async()=>{
    const c=JSON.parse(localStorage.getItem('dnd:characters'))[0];
    const bytes=await window.DND_SHEET.fillSheet(c);
    const doc=await PDFLib.PDFDocument.load(bytes);
    const form=doc.getForm();
    const felder=form.getFields();
    return {n:felder.length, ro:felder.filter(f=>f.isReadOnly&&f.isReadOnly()).length, titel:doc.getTitle()};
  });
  if(r.n<400) throw new Error('nur '+r.n+' Formularfelder');
  if(r.ro!==0) throw new Error(r.ro+' Felder sind schreibgeschützt');
  if(r.titel!=='Grüne Hexe von Ostwald') throw new Error('Titel: '+r.titel);
});

await step('was im Bogen steht, wandert in die Datei', async()=>{
  const t=await p.evaluate(async()=>{
    const c=JSON.parse(localStorage.getItem('dnd:characters'))[0];
    const bytes=await window.DND_SHEET.fillSheet(c,{values:{'Alignment':'Rechtschaffen neugierig'}});
    const doc=await PDFLib.PDFDocument.load(bytes);
    return doc.getForm().getTextField('Alignment').getText();
  });
  if(t!=='Rechtschaffen neugierig') throw new Error('Alignment = '+JSON.stringify(t));
});

console.log('\nERRORS ('+errs.length+'):'); errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
