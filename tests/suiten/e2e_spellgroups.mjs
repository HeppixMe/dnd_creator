import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch(BROWSER);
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

await step('der Zauber-Schritt steht in Kästen je Grad', async()=>{
  if(!await toSpells('Magier','Mensch')) throw new Error('Schritt nicht erreicht');
  const heads=await p.$$eval('.spell-box > h4',e=>e.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
  // Ein Magier auf Stufe 1 bekommt Zaubertricks und Grad 1 - und nur die.
  if(heads.length!==2) throw new Error(heads.length+' Kästen: '+heads.join(' | '));
  if(!/^Zaubertricks/.test(heads[0])) throw new Error('erster Kasten: '+heads[0]);
  if(!/^Grad 1/.test(heads[1])) throw new Error('zweiter Kasten: '+heads[1]);
  console.log('       ('+heads.join(' · ')+')');
});

await step('jeder Kasten nennt oben die Zahl der auf dieser Stufe gewählten Zauber', async()=>{
  const zahlen=await p.$$eval('.spell-box-count',e=>e.map(x=>x.textContent.trim()));
  if(zahlen.length!==2) throw new Error(zahlen.length+' Zähler');
  if(!zahlen.every(z=>/^gewählt: \d+$/.test(z))) throw new Error('Format: '+zahlen.join(' | '));
  if(!zahlen.every(z=>z==='gewählt: 0')) throw new Error('nicht bei 0 gestartet: '+zahlen.join(' | '));
});

await step('kein Zauber steht im falschen Kasten, und keiner ist noch zu hoch', async()=>{
  const r=await p.evaluate(()=>{
    const D=window.DND_DATA, falsch=[];
    for(const box of document.querySelectorAll('.spell-box')){
      const grad=Number(box.dataset.grad);
      for(const el of box.querySelectorAll('[data-zauber]')){
        const sp=D.spells.find(s=>s.slug===el.dataset.zauber);
        if(sp && (sp.level||0)!==grad) falsch.push(`${sp.name} (Grad ${sp.level}) im Kasten ${grad}`);
      }
    }
    return {falsch:falsch.slice(0,3), text:document.querySelector('.wizard-page').textContent};
  });
  if(r.falsch.length) throw new Error(r.falsch.join('; '));
  // Die "ab Stufe"-Vermerke sind weg: was hier steht, ist jetzt wählbar.
  if(/ab Stufe \d+/.test(r.text)) throw new Error('"ab Stufe" steht noch auf dem Schirm');
});

await step('Auswählen bucht unter der Klassenstufe', async()=>{
  const erste=await p.$('.spell-box [data-zauber]:not([disabled])');
  await erste.click(); await p.waitForTimeout(350);
  const d=await p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:wizardDraft')));
  const picks=d.spellPicks||{};
  if(!(picks['wizard:1']||[]).length) throw new Error('nichts unter wizard:1: '+JSON.stringify(picks));
  if(!(d.knownSpellIds||[]).length) throw new Error('knownSpellIds nicht mitgewachsen');
  const zahlen=await p.$$eval('.spell-box-count',e=>e.map(x=>x.textContent.trim()));
  if(!zahlen.some(z=>z==='gewählt: 1')) throw new Error('kein Zähler auf 1: '+zahlen.join(' | '));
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
