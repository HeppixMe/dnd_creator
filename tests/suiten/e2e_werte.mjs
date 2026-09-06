import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:1400,height:1000}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+String(e.message).split('\n').slice(0,4).join(' | '));errs.push(l)}};
await p.goto(B); await p.evaluate(()=>localStorage.clear());

// Liest die Begriffsliste einer Detailseite als {Beschriftung: Wert}.
const werte=async(hash)=>{
  await p.goto(B+hash,{waitUntil:'load'});
  await p.waitForTimeout(250);
  return p.evaluate(()=>{
    const out={};
    document.querySelectorAll('.value-list').forEach(dl=>{
      const kids=[...dl.children];
      for(let i=0;i<kids.length;i+=2) if(kids[i].tagName==='DT') out[kids[i].textContent.trim()]=kids[i+1].textContent.trim();
    });
    return out;
  });
};

await step('jeder Zauber hat Mechanikwerte hinterlegt', async()=>{
  const r=await p.evaluate(()=>{
    const D=window.DND_DATA;
    const ohne=D.spells.filter(s=>!s.mechanics).map(s=>s.name);
    const fremd=Object.keys(D.spellMechanics).filter(k=>!D.spells.some(s=>s.slug===k));
    return {gesamt:D.spells.length, ohne, fremd};
  });
  if(r.ohne.length) throw new Error(r.ohne.length+' ohne Mechanik: '+r.ohne.slice(0,5).join(', '));
  if(r.fremd.length) throw new Error('Werte zu unbekannten Zaubern: '+r.fremd.slice(0,5).join(', '));
  console.log('       ('+r.gesamt+' Zauber, alle mit Mechanikwerten)');
});

await step('Rettungswürfe und Steigerung stehen am Zauber', async()=>{
  const w=await werte('#/compendium/spells/srd-fireball');
  if(!/Geschicklichkeit/.test(w['Rettungswurf']||'')) throw new Error('Feuerball ohne GES-Rettungswurf: '+JSON.stringify(w));
  if(!/halber Schaden/.test(w['Rettungswurf'])) throw new Error('Erfolgswirkung fehlt');
  if(w['Schaden']!=='8W6 Feuer') throw new Error('Schaden: '+w['Schaden']);
  if(!/1W6/.test(w['Auf höheren Graden']||'')) throw new Error('Steigerung fehlt');
  if(!/Zauberer/.test(w['Klassen']||'')) throw new Error('Klassen fehlen');
  const h=await werte('#/compendium/spells/srd-cure-wounds');
  if(!/1W8/.test(h['Heilung']||'')) throw new Error('Wunden heilen ohne Heilwert');
});

await step('Konzentration und Ritual werden ausgewiesen', async()=>{
  const a=await werte('#/compendium/spells/srd-find-familiar');
  if(a['Ritual']!=='ja') throw new Error('Vertrauten finden nicht als Ritual');
  if(a['Konzentration']!=='nein') throw new Error('Vertrauten finden fälschlich mit Konzentration');
  const k=await werte('#/compendium/spells/tce-blade-of-disaster');
  if(k['Konzentration']!=='ja') throw new Error('Klinge des Verderbens ohne Konzentration');
});

await step('Monster zeigen Rettungswürfe, Sinne und Übungsbonus', async()=>{
  const w=await werte('#/compendium/monsters/srd-monster-adult-black-dragon');
  for(const k of ['Rettungswürfe','Fertigkeiten','Sinne','Sprachen','Übungsbonus','Schadensimmunitäten'])
    if(!w[k]) throw new Error('fehlt: '+k+' – vorhanden: '+Object.keys(w).join(', '));
  if(!/Konstitution \+10/.test(w['Rettungswürfe'])) throw new Error('Rettungswurfwert falsch: '+w['Rettungswürfe']);
  if(w['Übungsbonus']!=='+5') throw new Error('Übungsbonus bei HG 14 sollte +5 sein, ist '+w['Übungsbonus']);
});

await step('der Übungsbonus folgt dem Herausforderungsgrad', async()=>{
  const bad=await p.evaluate(()=>{
    const R=window.DND_RULES, out=[];
    const erwartet={'0':2,'1/8':2,'1':2,'4':2,'5':3,'8':3,'9':4,'13':5,'17':6,'21':7,'25':8,'30':9};
    for(const [cr,soll] of Object.entries(erwartet)){
      const ist=R.proficiencyBonusForCr(cr);
      if(ist!==soll) out.push(`HG ${cr}: ${ist} statt ${soll}`);
    }
    return out;
  });
  if(bad.length) throw new Error(bad.join('; '));
});

await step('Klassen zeigen Zauber-SG, Fertigkeitsauswahl und Startgold', async()=>{
  const w=await werte('#/compendium/classes/wizard');
  if(!/8 \+ Übungsbonus \+ INT/.test(w['Zauberrettungswurf-SG']||'')) throw new Error('SG-Formel: '+w['Zauberrettungswurf-SG']);
  if(!/2 aus:/.test(w['Fertigkeiten']||'')) throw new Error('Fertigkeitsauswahl: '+w['Fertigkeiten']);
  if(!/GM/.test(w['Startgold statt Ausrüstung']||'')) throw new Error('Startgold fehlt');
  if(!/Intelligenz, Weisheit/.test(w['Rettungswurf-Übungen']||'')) throw new Error('Rettungswürfe: '+w['Rettungswurf-Übungen']);
  const n=await p.locator('.value-table table tbody tr').count();
  if(n<18) throw new Error('Zauberplatztabelle hat nur '+n+' Zeilen');
});

await step('Völker und Hintergründe zeigen Sprachen und Werkzeuge', async()=>{
  const r=await werte('#/compendium/races/human');
  if(!/Gemeinsprache/.test(r['Sprachen']||'')) throw new Error('Sprachen fehlen');
  if(!/1,75 m/.test(r['Körpergröße']||'')) throw new Error('Körpergröße gerundet: '+r['Körpergröße']);
  const h=await werte('#/compendium/backgrounds/soldier');
  if(!/Landfahrzeuge/.test(h['Werkzeug-Übungen']||'')) throw new Error('Werkzeuge: '+h['Werkzeug-Übungen']);
  if(!/GM/.test(h['Startgeld']||'')) throw new Error('Startgeld fehlt');
});

await step('alle Hintergründe haben Werkzeuge, Sprachen und Startgeld', async()=>{
  const ohne=await p.evaluate(()=>window.DND_DATA.backgrounds
    .filter(b=>!b.startingGold||b.extraLanguages==null||!b.toolProficiencies).map(b=>b.name));
  if(ohne.length) throw new Error(ohne.length+' unvollständig: '+ohne.slice(0,5).join(', '));
});

await step('"welche Tiere" steht bei den Zaubern, die danach fragen', async()=>{
  await p.goto(B+'#/compendium/spells/srd-find-familiar',{waitUntil:'load'});
  await p.waitForTimeout(250);
  const t=await p.locator('.choice-list').first().innerText();
  for(const tier of ['Fledermaus','Katze','Krake','Eule','Wiesel'])
    if(!t.includes(tier)) throw new Error(tier+' fehlt in der Vertrautenliste');
  const links=await p.locator('.choice-list a[href*="/compendium/monsters/"]').count();
  if(links<15) throw new Error('nur '+links+' verlinkte Gestalten');
  await p.goto(B+'#/compendium/spells/srd-conjure-animals',{waitUntil:'load'});
  await p.waitForTimeout(250);
  const n=await p.locator('.choice-list li').count();
  if(n<40) throw new Error('Tiere beschwören listet nur '+n+' Tiere');
});

await step('Klassenmerkmale nennen ihre Auswahl', async()=>{
  // Die Merkmalsliste steckt in einem zugeklappten <details>; innerText
  // liefert dann nur die Zusammenfassung.
  const aufklappen=()=>p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));
  await p.goto(B+'#/compendium/classes/fighter',{waitUntil:'load'});
  await p.waitForTimeout(250); await aufklappen();
  const txt=await p.locator('.feature-levels').innerText();
  for(const stil of ['Bogenschießen','Duellieren','Verteidigung','Zweiwaffenkampf'])
    if(!txt.includes(stil)) throw new Error('Kampfstil fehlt: '+stil);
  await p.goto(B+'#/compendium/classes/druid',{waitUntil:'load'});
  await p.waitForTimeout(250); await aufklappen();
  const d=await p.locator('.feature-levels').innerText();
  if(!/Wählbare Tiergestalten/.test(d)) throw new Error('Wilde Gestalt ohne Tierliste');
  if(!/Braunbär|Wolf/.test(d)) throw new Error('keine konkreten Tiere bei Wilde Gestalt');
});

await step('keine imperialen Einheiten in den neuen Werten', async()=>{
  const treffer=await p.evaluate(()=>{
    const bad=[];
    const pruef=(wo,txt)=>{ if(/\d\s*(Fuß|feet|ft\.|Pfund|lb|Meile|mile|Zoll|inch)/i.test(txt||'')) bad.push(wo+': '+txt); };
    for(const [slug,m] of Object.entries(window.DND_DATA.spellMechanics))
      for(const v of Object.values(m)) if(typeof v==='string') pruef(slug,v);
    for(const b of window.DND_DATA.backgrounds) pruef(b.slug,(b.toolProficiencies||[]).join(' ')+' '+b.startingGold);
    return bad;
  });
  if(treffer.length) throw new Error(treffer.slice(0,5).join(' | '));
});

await step('mobil bricht nichts aus der Seite', async()=>{
  const m=await b.newPage({viewport:{width:390,height:844}});
  for(const h of ['#/compendium/monsters/srd-monster-adult-black-dragon','#/compendium/classes/wizard','#/compendium/spells/srd-conjure-animals']){
    await m.goto(B+h,{waitUntil:'load'}); await m.waitForTimeout(300);
    const over=await m.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
    if(over>2) throw new Error(h+' läuft '+over+' px über');
  }
  await m.close();
});

console.log(errs.length?('\nERRORS ('+errs.length+'):\n  '+errs.join('\n  ')):'\nalles grün');
await b.close();
