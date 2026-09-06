import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:1400,height:1000}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+String(e.message).split('\n').slice(0,3).join(' | '));errs.push(l)}};

// Magierin bis zum Zauberschritt bringen (wie in e2e_spells20.mjs)
await p.goto(B); await p.evaluate(()=>localStorage.clear());
await p.goto(B+'#/characters/new'); await p.waitForSelector('.start-grid');
await p.fill('.start-grid section:nth-child(1) .picker-search','Magier'); await p.waitForTimeout(200);
await p.click('.start-grid section:nth-child(1) .picker-item:not([style*="none"]) .picker-choose');
await p.fill('.start-grid section:nth-child(2) .picker-search','Mensch'); await p.waitForTimeout(200);
await p.click('.start-grid section:nth-child(2) .picker-item:not([style*="none"]) .picker-choose');
await p.waitForTimeout(200);
const btns=await p.$$('.start-nav button'); await btns[btns.length-1].click();
await p.waitForSelector('.wizard-nav');
let reached=false;
for(let i=0;i<14;i++){ if(/Zauber/.test(await p.textContent('.wizard-head h1'))){reached=true;break;}
  const n=await p.$('#w-next'); if(!n) break; await n.click(); await p.waitForTimeout(300); }
if(!reached) { console.log('  FAIL Zauber-Schritt nicht erreicht'); errs.push('setup'); }
await p.waitForSelector('.picker-list',{timeout:15000});

await step('die Zauberliste ist gerollt und bleibt es nach einer Auswahl', async()=>{
  const list=await p.$('.picker-list');
  await p.evaluate(()=>{document.querySelector('.picker-list').scrollTop=600});
  await p.waitForTimeout(150);
  const before=await p.evaluate(()=>document.querySelector('.picker-list').scrollTop);
  if(before<200) throw new Error('Liste liess sich nicht rollen: '+before);
  // einen sichtbaren Eintrag in der Mitte anklicken
  const target=await p.evaluate(()=>{
    const l=document.querySelector('.picker-list');
    const items=[...l.querySelectorAll('.picker-choose')];
    const hit=items.find(el=>el.offsetTop>l.scrollTop+40 && el.offsetTop<l.scrollTop+200);
    if(hit) hit.click();
    return hit?hit.dataset.slug:null;
  });
  if(!target) throw new Error('kein Eintrag in Sichtweite');
  await p.waitForTimeout(600);
  const after=await p.evaluate(()=>document.querySelector('.picker-list').scrollTop);
  if(Math.abs(after-before)>60) throw new Error(`Liste sprang von ${before} auf ${after}`);
});

await step('auch die Sucheingabe ueberlebt eine Auswahl', async()=>{
  await p.fill('.picker-search','feuer');
  await p.waitForTimeout(200);
  const sichtbar=await p.$$eval('.picker-item',els=>els.filter(e=>e.style.display!=='none').length);
  if(!sichtbar) throw new Error('Suche findet nichts');
  await p.evaluate(()=>{const l=document.querySelector('.picker-list');
    const hit=[...l.querySelectorAll('.picker-item')].find(e=>e.style.display!=='none');
    hit.querySelector('.picker-choose').click();});
  await p.waitForTimeout(600);
  const q=await p.$eval('.picker-search',e=>e.value);
  if(q!=='feuer') throw new Error('Suche zurueckgesetzt auf "'+q+'"');
  const nachher=await p.$$eval('.picker-item',els=>els.filter(e=>e.style.display!=='none').length);
  if(nachher!==sichtbar) throw new Error(`Filter nicht wieder angewandt: ${sichtbar} -> ${nachher}`);
});

console.log('\nERRORS ('+errs.length+'):'); errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
