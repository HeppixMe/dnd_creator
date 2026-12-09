import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch(BROWSER);
const p=await b.newPage({viewport:{width:1400,height:950}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+e.message.split('\n')[0]);errs.push(l)}};
await p.goto(B); await p.evaluate(()=>localStorage.clear());

await step('jede Zauberklasse bietet ihren ganzen Vorrat bis Stufe 20', async()=>{
  const r=await p.evaluate(()=>{
    const R=window.DND_RULES, D=window.DND_DATA, out={};
    for (const cls of ['wizard','cleric','bard','druid','sorcerer','warlock','ranger','paladin']) {
      const ever=R.maxSpellLevelFor(cls,20);
      const all=D.spells.filter(s=>(s.classes||[]).includes(cls));
      out[cls]={ever, gesamt:all.length,
        waehlbar:all.filter(s=>s.level===0||s.level<=ever).length,
        bisGrad:all.filter(s=>s.level<=ever).length,
        aufStufe1:all.filter(s=>s.level===0||s.level<=R.maxSpellLevelFor(cls,1)).length};
    }
    return out;
  });
  // Bezugsgroesse ist der Zaubergrad, den die Klasse regeltechnisch erreicht -
  // nicht die rohe Zahl der Datensaetze. In js/data.js sind z. B. 26 Zauber
  // der Grade 6 bis 9 als Paladinzauber gefuehrt; ein Paladin ist aber
  // Halbzauberer und kommt nie ueber Grad 5. Die gehoeren also zu Recht nicht
  // in die Auswahl.
  const erwartet={wizard:9,cleric:9,bard:9,druid:9,sorcerer:9,warlock:9,ranger:5,paladin:5};
  for (const [cls,v] of Object.entries(r)) {
    if (v.ever !== erwartet[cls]) throw new Error(`${cls}: höchster Grad ${v.ever}, erwartet ${erwartet[cls]}`);
    if (v.waehlbar !== v.bisGrad) throw new Error(`${cls}: ${v.waehlbar} wählbar, aber ${v.bisGrad} liegen im erlaubten Gradbereich`);
    if (v.waehlbar <= v.aufStufe1) throw new Error(`${cls}: die Auswahl ist nicht größer als auf Stufe 1 (${v.waehlbar})`);
  }
});

await step('Hexenmeister erreicht über die Mystischen Arkana Grad 9', async()=>{
  const r=await p.evaluate(()=>({
    at5:window.DND_RULES.maxSpellLevelFor('warlock',5),
    at11:window.DND_RULES.maxSpellLevelFor('warlock',11),
    at20:window.DND_RULES.maxSpellLevelFor('warlock',20),
    grad6ab:window.DND_RULES.levelForSpellLevel('warlock',6),
  }));
  if(r.at20!==9) throw new Error('Stufe 20 nur Grad '+r.at20);
  if(r.grad6ab!==11) throw new Error('Grad 6 ab Stufe '+r.grad6ab);
  if(r.at5!==3) throw new Error('Stufe 5 sollte Grad 3 sein, ist '+r.at5);
});

await step('Waldläufer hat auf Stufe 1 zwar keine Plätze, aber trotzdem eine Auswahl', async()=>{
  const n=await p.evaluate(()=>{
    const R=window.DND_RULES, D=window.DND_DATA;
    const ever=R.maxSpellLevelFor('ranger',20);
    return D.spells.filter(s=>(s.classes||[]).includes('ranger')&&(s.level===0||s.level<=ever)).length;
  });
  if(n<20) throw new Error('nur '+n+' Zauber wählbar');
});

// --- Der Assistent selbst ---
async function build(cls,race){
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

await step('der Zauber-Schritt zeigt nur die jetzt wählbaren Grade', async()=>{
  if(!await build('Magier','Mensch')) throw new Error('Zauber-Schritt nicht erreicht');
  const r=await p.evaluate(()=>{
    const D=window.DND_DATA;
    const grade=[...document.querySelectorAll('.spell-box')].map(b=>Number(b.dataset.grad));
    const hoch=[...document.querySelectorAll('[data-zauber]')]
      .map(el=>D.spells.find(s=>s.slug===el.dataset.zauber))
      .filter(sp=>sp && sp.level>window.DND_RULES.maxSpellLevelFor('wizard',1))
      .map(sp=>sp.name);
    return {grade, hoch:hoch.slice(0,3), text:document.querySelector('.wizard-page').textContent};
  });
  // Stufe 1: Zaubertricks und Grad 1, nichts darüber.
  if(JSON.stringify(r.grade)!==JSON.stringify([0,1])) throw new Error('Kästen: '+r.grade.join(','));
  if(r.hoch.length) throw new Error('zu hohe Zauber stehen da: '+r.hoch.join(', '));
  if(/ab Stufe \d+/.test(r.text)) throw new Error('"ab Stufe"-Vermerk steht noch auf dem Schirm');
  if(/bis Stufe 20/.test(r.text)) throw new Error('der alte Hinweis "bis Stufe 20" steht noch da');
});

await step('der Plan reicht über alle Stufen bis Grad 9', async()=>{
  const r=await p.evaluate(()=>{
    const plan=window.DND_RULES.spellPlanFor([{classSlug:'wizard',level:20,subclass:''}]);
    return {schirme:plan.length,
      hoechsterGrad:Math.max(...plan.map(g=>g.maxGrad)),
      tricks:plan.reduce((a,g)=>a+g.tricks,0),
      zauber:plan.reduce((a,g)=>a+(g.zauber||0),0),
      buch:window.DND_RULES.spellbookSizeFor('wizard',20),
      tricksGesamt:window.DND_RULES.cantripsFor('wizard',20)};
  });
  if(r.hoechsterGrad!==9) throw new Error('höchster Grad '+r.hoechsterGrad);
  // Jede Magierstufe bringt zwei Zauber ins Buch - also 20 Schirme.
  if(r.schirme!==20) throw new Error(r.schirme+' Schirme statt 20');
  // Die Summe der Schirme muss genau das Zauberbuch und die Trickzahl ergeben.
  if(r.zauber!==r.buch) throw new Error(`${r.zauber} Zauber über alle Schirme, Buch fasst ${r.buch}`);
  if(r.tricks!==r.tricksGesamt) throw new Error(`${r.tricks} Zaubertricks, erlaubt sind ${r.tricksGesamt}`);
});

// --- Der Bogen ---
await step('der Bogen zeigt nur, was auf dieser Stufe wirkbar ist', async()=>{
  const r=await p.evaluate(async()=>{
    const D=window.DND_DATA;
    // Die Zauberzeilen des Bogens heissen SPELL NAME, SPELL NAME0, ... 28.
    const spellNames=(f)=>['', ...Array.from({length:29},(_,i)=>String(i))]
      .map(sfx=>{ try{ return f.getTextField('SPELL NAME'+sfx).getText(); }catch{ return null; } })
      .filter(Boolean);
    const trick=D.spells.find(s=>(s.classes||[]).includes('wizard')&&s.level===0);
    const g1=D.spells.find(s=>(s.classes||[]).includes('wizard')&&s.level===1);
    const g5=D.spells.find(s=>(s.classes||[]).includes('wizard')&&s.level===5);
    const mk=(lvl)=>({id:'t'+lvl,name:'Magier',className:'wizard',targetLevel:lvl,
      abilities:{strength:8,dexterity:14,constitution:13,intelligence:16,wisdom:10,charisma:12},
      race:'human',background:'sage',skillProficiencies:[],languages:[],inventory:[],
      knownSpellIds:[trick.slug,g1.slug,g5.slug],notes:[],hp:{current:20,max:20,temp:0},currency:{},conditions:[]});
    const read=async(lvl)=>{
      const bytes=await window.DND_SHEET.fillSheet(mk(lvl));
      const doc=await PDFLib.PDFDocument.load(bytes);
      const f=doc.getForm();
      const names=[];
      names.push(...spellNames(f));
      return names;
    };
    return {niedrig:await read(3), hoch:await read(9), namen:{trick:trick.name,g1:g1.name,g5:g5.name}};
  });
  const {trick,g1,g5}=r.namen;
  const l=r.niedrig.join('|'), h=r.hoch.join('|');
  if(!l.includes(trick)||!l.includes(g1)) throw new Error('Stufe 3: nutzbare Zauber fehlen: '+l);
  if(l.includes(g5)) throw new Error(`Stufe 3 zeigt den Grad-5-Zauber "${g5}": `+l);
  if(!h.includes(g5)) throw new Error(`Stufe 9 zeigt "${g5}" nicht: `+h);
  console.log(`       (Stufe 3: ${r.niedrig.length} Zauber, Stufe 9: ${r.hoch.length})`);
});

await step('Hexenmeister auf Stufe 11 bekommt seinen Grad-6-Zauber auf den Bogen', async()=>{
  const r=await p.evaluate(async()=>{
    const D=window.DND_DATA;
    const spellNames=(f)=>['', ...Array.from({length:29},(_,i)=>String(i))]
      .map(sfx=>{ try{ return f.getTextField('SPELL NAME'+sfx).getText(); }catch{ return null; } })
      .filter(Boolean);
    const g6=D.spells.find(s=>(s.classes||[]).includes('warlock')&&s.level===6);
    if(!g6) return {skip:true};
    const mk=(lvl)=>({id:'w'+lvl,name:'Hexer',className:'warlock',targetLevel:lvl,
      abilities:{strength:8,dexterity:14,constitution:13,intelligence:10,wisdom:10,charisma:16},
      race:'tiefling',background:'sage',skillProficiencies:[],languages:[],inventory:[],
      knownSpellIds:[g6.slug],notes:[],hp:{current:60,max:60,temp:0},currency:{},conditions:[]});
    const read=async(lvl)=>{
      const bytes=await window.DND_SHEET.fillSheet(mk(lvl));
      const doc=await PDFLib.PDFDocument.load(bytes);
      const f=doc.getForm();
      return spellNames(f);
    };
    return {name:g6.name, at5:await read(5), at11:await read(11)};
  });
  if(r.skip){ console.log('       (keine Grad-6-Hexenmeisterzauber in den Daten)'); return; }
  if(r.at5.includes(r.name)) throw new Error('Stufe 5 zeigt ihn schon: '+r.at5.join('|'));
  if(!r.at11.includes(r.name)) throw new Error('Stufe 11 zeigt ihn nicht: '+r.at11.join('|'));
});

console.log('\nERRORS ('+errs.length+'):');
errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
