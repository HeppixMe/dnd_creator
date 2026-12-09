import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch(BROWSER);
const p=await b.newPage({viewport:{width:1400,height:1000}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+String(e.message).split('\n').slice(0,3).join(' | '));errs.push(l)}};

// Magierin bis zum ersten Zauberschirm bringen (wie in e2e_spells20.mjs)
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
await p.waitForSelector('.spell-box-list',{timeout:15000});

// Jeder Haken zeichnet den Schirm neu. Ohne gemerkten Rollstand sprang der
// Kasten dabei an den Anfang zurueck - bei Grad 1 mit ueber zwanzig Zaubern
// verliert man so jedes Mal die Stelle.
await step('der Gradkasten ist gerollt und bleibt es nach einer Auswahl', async()=>{
  const ok=await p.evaluate(()=>{
    const liste=[...document.querySelectorAll('.spell-box-list')]
      .find(l=>l.scrollHeight>l.clientHeight+100);
    if(!liste) return false;
    liste.dataset.pruef='1';
    liste.scrollTop=250;
    liste.dispatchEvent(new Event('scroll'));
    return true;
  });
  if(!ok) throw new Error('kein Kasten mit genug Einträgen zum Rollen');
  await p.waitForTimeout(200);
  const vorher=await p.evaluate(()=>document.querySelector('[data-pruef="1"]').scrollTop);
  if(vorher<200) throw new Error('Kasten liess sich nicht rollen: '+vorher);
  // Einen Eintrag anklicken, der gerade sichtbar ist. Gemessen wird mit
  // getBoundingClientRect: offsetTop bezieht sich auf den offsetParent und
  // liegt bei absolut gesetzten Vorfahren voellig daneben.
  const grad=await p.evaluate(()=>{
    const l=document.querySelector('[data-pruef="1"]');
    const k=l.getBoundingClientRect();
    const hit=[...l.querySelectorAll('[data-zauber]:not([disabled])')]
      .find(el=>{ const r=el.getBoundingClientRect(); return r.top>k.top+20 && r.bottom<k.bottom-20; });
    if(hit) hit.click();
    return hit?l.closest('.spell-box').dataset.grad:null;
  });
  if(grad==null) throw new Error('kein Eintrag in Sichtweite');
  await p.waitForTimeout(600);
  const nachher=await p.evaluate((g)=>{
    const l=document.querySelector(`.spell-box[data-grad="${g}"] .spell-box-list`);
    return l?l.scrollTop:-1;
  }, grad);
  if(nachher<0) throw new Error('Kasten nach dem Neuzeichnen nicht gefunden');
  if(Math.abs(nachher-vorher)>60) throw new Error(`Kasten sprang von ${vorher} auf ${nachher}`);
});

await step('ein Haken landet im Entwurf, unter der Klassenstufe', async()=>{
  const picks=await p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:wizardDraft')).spellPicks||{});
  if(!(picks['wizard:1']||[]).length) throw new Error('nichts gebucht: '+JSON.stringify(picks));
});

// Die Picker gibt es weiterhin - nur nicht mehr bei den Zaubern. Dass Suche
// und Rollstand dort eine Auswahl ueberleben, prueft der Ausruestungsschritt.
await step('im Ausrüstungsschritt überlebt die Sucheingabe eine Auswahl', async()=>{
  // Die Ausruestung liegt VOR den Zaubern - also zurueckgehen, bis ein
  // Picker mit Suchfeld auftaucht.
  for(let i=0;i<14;i++){
    if(await p.$('.picker-search')) break;
    const z=await p.$('#w-back'); if(!z) break;
    await z.click(); await p.waitForTimeout(300);
  }
  const feld=await p.$('.picker-search');
  if(!feld) throw new Error('kein Picker mit Suche gefunden, zuletzt: '+(await p.textContent('.wizard-head h1')));
  await p.fill('.picker-search','seil'); await p.waitForTimeout(250);
  const sichtbar=await p.$$eval('.picker-item',els=>els.filter(e=>e.style.display!=='none').length);
  if(!sichtbar) throw new Error('Suche findet nichts');
  await p.evaluate(()=>{
    const hit=[...document.querySelectorAll('.picker-item')].find(e=>e.style.display!=='none');
    hit.querySelector('.picker-choose').click();
  });
  await p.waitForTimeout(600);
  const q=await p.$eval('.picker-search',e=>e.value);
  if(q!=='seil') throw new Error('Suche zurückgesetzt auf "'+q+'"');
  const nachher=await p.$$eval('.picker-item',els=>els.filter(e=>e.style.display!=='none').length);
  if(nachher!==sichtbar) throw new Error(`Filter nicht wieder angewandt: ${sichtbar} -> ${nachher}`);
});

console.log('\nERRORS ('+errs.length+'):'); errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
