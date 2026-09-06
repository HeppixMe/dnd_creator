import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:1600,height:1000}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+String(e.message).split('\n').slice(0,3).join(' | '));errs.push(l)}};
const seed=async(currency)=>{
  await p.goto(B,{waitUntil:'load'});
  await p.evaluate((cur)=>{ localStorage.clear();
    window.DND_STORE.upsert(window.DND_STORE.KEYS.characters,{ id:'goldtest', name:'Goldprobe', race:'human',
      classes:[{classSlug:'fighter',subclass:'',level:3}],
      scores:{strength:14,dexterity:12,constitution:13,intelligence:10,wisdom:11,charisma:9},
      hp:{max:28,current:28,temp:0}, inventory:[], currency:cur, spells:[] });
  },currency);
};
const bogenfeld=(name)=>p.evaluate((n)=>{const e=[...document.querySelectorAll('.sheet-pages input')].find(i=>(i.name||i.id)===n);return e?e.value:null;},name);
// Der Bogen wird asynchron gerendert; auf ein konkretes Feld warten ist
// verlaesslicher als auf eine Anzahl von Eingabefeldern.
const warteAufBogen=()=>p.waitForFunction(()=>[...document.querySelectorAll('.sheet-pages input')].some(i=>(i.name||i.id)==='GP'),{timeout:40000});

await step('gespeichertes Geld steht beim Öffnen im Bogen', async()=>{
  await seed({cp:1,sp:2,ep:3,gp:777,pp:5});
  await p.goto(B+'#/characters/goldtest',{waitUntil:'load'});
  await warteAufBogen();
  for(const [f,v] of [['CP','1'],['SP','2'],['EP','3'],['GP','777'],['PP','5']]){
    const ist=await bogenfeld(f);
    if(ist!==v) throw new Error(`${f}: "${ist}" statt "${v}"`);
  }
});

await step('Geld im PDF-Download landet in den Münzfeldern', async()=>{
  const w=await p.evaluate(async()=>{
    const ch=window.DND_STORE.list(window.DND_STORE.KEYS.characters).find(c=>c.id==='goldtest');
    await window.DND_SHEET.ensureDeps();
    const doc=await PDFLib.PDFDocument.load(await window.DND_SHEET.fillSheet(ch));
    const o={}; for(const k of ['CP','SP','EP','GP','PP']) o[k]=doc.getForm().getTextField(k).getText();
    return o;
  });
  if(w.GP!=='777'||w.PP!=='5') throw new Error(JSON.stringify(w));
});

await step('eine Geldänderung steht sofort im Bogen, nicht erst nach Sekunden', async()=>{
  await seed({cp:0,sp:0,ep:0,gp:0,pp:0});
  await p.goto(B+'#/characters/goldtest/play',{waitUntil:'load'});
  await warteAufBogen();
  const t0=Date.now();
  await p.locator('[data-coin="gp"]').fill('250');
  await p.waitForFunction(()=>{const e=[...document.querySelectorAll('.sheet-pages input')].find(i=>(i.name||i.id)==='GP');return e&&e.value==='250';},{timeout:5000});
  const ms=Date.now()-t0;
  if(ms>2000) throw new Error('brauchte '+ms+' ms');
  console.log('       (nach '+ms+' ms im Bogen)');
});

await step('die Geldeingabe behält den Fokus beim Tippen', async()=>{
  await p.locator('[data-coin="sp"]').fill('42');
  const fokus=await p.evaluate(()=>document.activeElement?.dataset?.coin || document.activeElement?.tagName);
  if(fokus!=='sp') throw new Error('Fokus liegt auf '+fokus);
});

await step('die Änderung ist auch gespeichert', async()=>{
  const cur=await p.evaluate(()=> (window.DND_STORE.list(window.DND_STORE.KEYS.characters).find(c=>c.id==='goldtest')||{}).currency);
  if(cur.gp!==250||cur.sp!==42) throw new Error(JSON.stringify(cur));
  const total=await p.locator('#coin-total').textContent();
  if(!/254,2 GM|254 GM|254,20 GM/.test(total)) console.log('       (Gesamtwert zeigt "'+total+'")');
});

console.log(errs.length?('\nERRORS ('+errs.length+'):\n  '+errs.join('\n  ')):'\nalles grün');
await b.close();
