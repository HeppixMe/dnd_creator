import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:1400,height:1000}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+String(e.message).split(String.fromCharCode(10)).slice(0,3).join(' | '));errs.push(l)}};

// ---------- Nachschlagen ----------
await step('die Zauberliste im Nachschlagen ist nach Grad gegliedert', async()=>{
  await p.goto(B); await p.evaluate(()=>localStorage.clear());
  await p.goto(B+'#/compendium/spells'); await p.waitForSelector('.card-grid');
  const heads=await p.$$eval('.level-heading',e=>e.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
  if(heads.length<8) throw new Error('nur '+heads.length+' Abschnitte: '+heads.join(' | '));
  if(!/^Zaubertricks/.test(heads[0])) throw new Error('erster Abschnitt: '+heads[0]);
  if(!/^Grad 1/.test(heads[1])) throw new Error('zweiter Abschnitt: '+heads[1]);
  const grade=heads.slice(1).map(h=>Number(/Grad (\d+)/.exec(h)?.[1]));
  const sortiert=[...grade].sort((a,b)=>a-b);
  if(JSON.stringify(grade)!==JSON.stringify(sortiert)) throw new Error('nicht aufsteigend: '+grade.join(','));
  console.log('       ('+heads.join(' · ')+')');
});

await step('jeder Abschnitt enthält nur Zauber seines Grades', async()=>{
  const r=await p.evaluate(()=>{
    const D=window.DND_DATA, out=[];
    for(const sec of document.querySelectorAll('.level-section')){
      const h=sec.querySelector('.level-heading').textContent;
      const lvl=/Zaubertricks/.test(h)?0:Number(/Grad (\d+)/.exec(h)[1]);
      // Ueber den Slug pruefen, nicht ueber den Namen: "Weissagung" und
      // "Massenheilung" kommen in den Daten je zweimal vor (Grad 2/4 bzw.
      // 5/9), ein Namensabgleich traefe dann den falschen Eintrag.
      const slugs=[...sec.querySelectorAll('.compendium-card a')].map(a=>a.getAttribute('href').split('/').pop());
      const falsch=slugs.filter(sl=>{ const sp=D.spells.find(s=>s.slug===sl); return sp && (sp.level||0)!==lvl; });
      if(falsch.length) out.push({lvl, falsch:falsch.slice(0,3)});
    }
    return out;
  });
  if(r.length) throw new Error(JSON.stringify(r));
});

await step('die Zahl der Karten stimmt mit dem Bestand überein', async()=>{
  const r=await p.evaluate(()=>({
    karten:document.querySelectorAll('.compendium-card').length,
    gesamt:window.DND_DATA.spells.length,
  }));
  if(r.karten!==r.gesamt) throw new Error(`${r.karten} Karten, ${r.gesamt} Zauber`);
});

await step('die Suche greift weiterhin und lässt leere Abschnitte weg', async()=>{
  await p.fill('#c-search','Feuer'); await p.waitForTimeout(400);
  const sec=await p.$$eval('.level-section',e=>e.length);
  const karten=await p.$$eval('.compendium-card',e=>e.length);
  if(!karten) throw new Error('keine Treffer');
  if(sec>karten) throw new Error(`${sec} Abschnitte für ${karten} Karten`);
  const leer=await p.$$eval('.level-section',e=>e.filter(s=>!s.querySelector('.compendium-card')).length);
  if(leer) throw new Error(leer+' leere Abschnitte');
  await p.fill('#c-search',''); await p.waitForTimeout(300);
});

await step('andere Kategorien bleiben eine einfache Liste', async()=>{
  await p.goto(B+'#/compendium/items'); await p.waitForSelector('.card-grid');
  if(await p.$('.level-section')) throw new Error('Gegenstände sind gegliedert');
});

// ---------- Charaktererstellung ----------
async function toSpells(cls,race){
  await p.goto(B); await p.evaluate(()=>localStorage.clear());
  await p.goto(B+'#/characters/new'); await p.waitForSelector('.start-grid');
  await p.fill('.start-grid section:nth-child(1) .picker-search',cls); await p.waitForTimeout(200);
  await p.click('.start-grid section:nth-child(1) .picker-item:not([style*="none"]) .picker-choose');
  await p.fill('.start-grid section:nth-child(2) .picker-search',race); await p.waitForTimeout(200);
  await p.click('.start-grid section:nth-child(2) .picker-item:not([style*="none"]) .picker-choose');
  await p.waitForTimeout(200);
  const btns=await p.$$('.start-nav button'); await btns[btns.length-1].click();
  await p.waitForSelector('.wizard-nav');
  for(let i=0;i<14;i++){ if(/Zauber/.test(await p.textContent('.wizard-head h1'))) return true; const n=await p.$('#w-next'); if(!n) break; await n.click(); await p.waitForTimeout(300); }
  return false;
}

await step('der Zauber-Schritt ist nach Grad gegliedert', async()=>{
  if(!await toSpells('Magier','Mensch')) throw new Error('Schritt nicht erreicht');
  const heads=await p.$$eval('.picker-group',e=>e.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
  if(heads.length<8) throw new Error('nur '+heads.length+' Abschnitte: '+heads.join(' | '));
  if(!/^Zaubertricks/.test(heads[0])) throw new Error('erster Abschnitt: '+heads[0]);
  console.log('       ('+heads.slice(0,4).join(' · ')+' …)');
});

await step('die Abschnitte nennen ihre Anzahl und ab wann der Grad geht', async()=>{
  const heads=await p.$$eval('.picker-group',e=>e.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
  if(!heads.every(h=>/\(\d+\)/.test(h))) throw new Error('Anzahl fehlt: '+heads.join(' | '));
  const spaeter=heads.filter(h=>/ab Stufe \d+/.test(h));
  if(!spaeter.length) throw new Error('kein "ab Stufe"-Hinweis an höheren Graden: '+heads.join(' | '));
  // Ein Magier auf Stufe 1 kann Grad 1 - dort darf der Hinweis NICHT stehen.
  const grad1=heads.find(h=>/^Grad 1 /.test(h));
  if(/ab Stufe/.test(grad1||'')) throw new Error('Grad 1 fälschlich als später markiert: '+grad1);
});

await step('die Reihenfolge der Einträge folgt den Abschnitten', async()=>{
  const r=await p.evaluate(()=>{
    const D=window.DND_DATA;
    const out=[]; let aktuell=null;
    for(const li of document.querySelectorAll('.picker-list > li')){
      if(li.classList.contains('picker-group')){
        const t=li.textContent;
        aktuell=/Zaubertricks/.test(t)?0:Number(/Grad (\d+)/.exec(t)[1]);
        continue;
      }
      const sl=li.querySelector('.picker-choose')?.dataset.slug;
      const sp=D.spells.find(s=>s.slug===sl);
      if(sp && (sp.level||0)!==aktuell) out.push(`${sp.name} (Grad ${sp.level}) unter Abschnitt ${aktuell}`);
    }
    return out;
  });
  if(r.length) throw new Error(r.slice(0,3).join('; '));
});

await step('die Suche im Picker blendet leere Abschnitte aus', async()=>{
  await p.fill('.picker-search','Feuerball'); await p.waitForTimeout(350);
  const sichtbar=await p.$$eval('.picker-group',e=>e.filter(x=>x.style.display!=='none').map(x=>x.textContent.trim()));
  const treffer=await p.$$eval('.picker-item',e=>e.filter(x=>x.style.display!=='none').length);
  if(!treffer) throw new Error('keine Treffer');
  if(sichtbar.length>treffer) throw new Error(`${sichtbar.length} Abschnitte für ${treffer} Treffer: `+sichtbar.join(' | '));
  await p.fill('.picker-search',''); await p.waitForTimeout(300);
  const wieder=await p.$$eval('.picker-group',e=>e.filter(x=>x.style.display!=='none').length);
  if(wieder<8) throw new Error('nach dem Leeren nur '+wieder+' Abschnitte');
});

await step('Auswählen funktioniert in einem Abschnitt weiterhin', async()=>{
  const erste=await p.$('.picker-item .picker-choose');
  await erste.click(); await p.waitForTimeout(350);
  const d=await p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:wizardDraft')));
  if(!(d.knownSpellIds||[]).length) throw new Error('nichts gewählt');
});

await step('kein horizontaler Overflow', async()=>{
  let o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  if(o>2) throw new Error('Assistent '+o+'px');
  await p.goto(B+'#/compendium/spells'); await p.waitForSelector('.level-heading');
  o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  if(o>2) throw new Error('Nachschlagen '+o+'px');
  await p.setViewportSize({width:390,height:844}); await p.waitForTimeout(300);
  o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  if(o>2) throw new Error('mobil '+o+'px');
});

console.log('\nERRORS ('+errs.length+'):');
errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
