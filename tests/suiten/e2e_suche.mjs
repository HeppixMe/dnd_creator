import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:1400,height:1000}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+String(e.message).split('\n').slice(0,3).join(' | '));errs.push(l)}};
await p.goto(B,{waitUntil:'load'}); await p.waitForTimeout(400);

// Sucht wie die Nachschlagen-Startseite: alle Kategorien plus Unterklassen und Regeln.
const suche=(q)=>p.evaluate((query)=>{
  const D=window.DND_DATA;
  const subs=(D.classes||[]).flatMap(c=>(c.subclasses||[]).map(s=>({...s,parentClass:c})));
  return window.DND_LIB.searchEntries(query,{
    categories:['races','classes','backgrounds','spells','items','monsters','feats'],
    extra:{subclass:subs, rules:window.DND_RULES_TEXT.all}, limit:8,
  }).map(h=>({name:h.entry.name, cat:h.category, rank:h.rank, warum:h.warum||''}));
},q);

await step('das genannte Beispiel steht an erster Stelle', async()=>{
  const r=await suche('Strömungsschritt');
  if(!r.length) throw new Error('keine Treffer');
  if(r[0].name!=='Weg des wandernden Flusses')
    throw new Error('erster Treffer: '+r.map(x=>x.name).join(', '));
  if(!/Strömungstritt/.test(r[0].warum)) throw new Error('Begründung fehlt: '+r[0].warum);
});

await step('der richtig geschriebene Merkmalsname trifft genauso', async()=>{
  const r=await suche('Strömungstritt');
  if(r[0].name!=='Weg des wandernden Flusses') throw new Error(r.map(x=>x.name).join(', '));
  if(r[0].rank>3) throw new Error('nur unscharfer Treffer, Rang '+r[0].rank);
});

await step('die Unterklasse steht vor der Klasse, die sie nur enthält', async()=>{
  const r=await suche('Strömungstritt');
  const sub=r.findIndex(x=>x.cat==='subclass');
  const cls=r.findIndex(x=>x.cat==='classes');
  if(sub<0||cls<0) throw new Error('erwartete beide: '+JSON.stringify(r.map(x=>x.cat)));
  if(sub>cls) throw new Error('Klasse steht vor Unterklasse');
});

await step('ohne Umlaute wird trotzdem gefunden', async()=>{
  for(const q of ['stromungstritt','stroemungstritt']){
    const r=await suche(q);
    if(!r.length||r[0].name!=='Weg des wandernden Flusses')
      throw new Error(q+' -> '+(r.map(x=>x.name).join(', ')||'nichts'));
  }
});

await step('ein Tippfehler im Namen findet den Eintrag', async()=>{
  const r=await suche('Feuerbal');
  if(r[0].name!=='Feuerball') throw new Error(r.map(x=>x.name).join(', '));
});

await step('genaue Namen bleiben ganz oben, unscharfes weiter unten', async()=>{
  const r=await suche('Feuerball');
  if(r[0].name!=='Feuerball'||r[0].rank!==0) throw new Error(JSON.stringify(r[0]));
  const unscharf=r.filter(x=>x.rank>=5);
  const genau=r.filter(x=>x.rank<5);
  if(unscharf.length && genau.length && r.indexOf(unscharf[0])<r.indexOf(genau[genau.length-1]))
    throw new Error('unscharfer Treffer vor einem genauen');
});

await step('Klassenmerkmale sind über ihren Namen auffindbar', async()=>{
  for(const [q,soll] of [['Hinterhältiger Angriff','Schurke'],['Wilde Gestalt','Druide'],['Kampfrausch','Barbar']]){
    const r=await suche(q);
    if(!r.some(x=>x.name===soll)) throw new Error(q+' findet nicht '+soll+', sondern '+(r.map(x=>x.name).join(', ')||'nichts'));
  }
});

await step('Volksmerkmale sind über ihren Namen auffindbar', async()=>{
  const r=await suche('Odemwaffe');
  if(!r.some(x=>x.name==='Drachengeborener')) throw new Error(r.map(x=>x.name).join(', '));
});

await step('der alte Name findet den Eintrag weiterhin zuerst', async()=>{
  const r=await suche('Bugbear');
  if(r[0].name!=='Grottenschrat') throw new Error(r.map(x=>x.name).join(', '));
});

await step('zu kurze Eingaben lösen keine unscharfe Suche aus', async()=>{
  const r=await suche('Str');
  if(r.some(x=>x.rank>=5)) throw new Error('unscharfe Treffer bei 3 Zeichen: '+JSON.stringify(r.filter(x=>x.rank>=5)));
});

await step('Unsinn liefert nichts', async()=>{
  const r=await suche('qqqzzzxyw');
  if(r.length) throw new Error(r.map(x=>x.name).join(', '));
});

await step('die Suche bleibt schnell genug zum Tippen', async()=>{
  const ms=await p.evaluate(()=>{
    const D=window.DND_DATA;
    const subs=(D.classes||[]).flatMap(c=>(c.subclasses||[]).map(s=>({...s,parentClass:c})));
    const o={categories:['races','classes','backgrounds','spells','items','monsters','feats'],
      extra:{subclass:subs, rules:window.DND_RULES_TEXT.all}, limit:40};
    window.DND_LIB.searchEntries('aufwaermen',o);
    const t=performance.now();
    for(let i=0;i<10;i++) window.DND_LIB.searchEntries('qqqzzzxyw',o);
    return (performance.now()-t)/10;
  });
  if(ms>60) throw new Error(ms.toFixed(0)+' ms je Suche');
  console.log('       (schlechtester Fall '+ms.toFixed(1)+' ms je Tastendruck)');
});

await step('die Trefferliste sagt, warum ein Eintrag dabei ist', async()=>{
  await p.goto(B+'#/compendium',{waitUntil:'load'}); await p.waitForTimeout(300);
  await p.fill('#all-search','Strömungsschritt');
  await p.waitForTimeout(400);
  const erste=await p.locator('.search-results li').first().innerText();
  if(!/Weg des wandernden Flusses/.test(erste)) throw new Error('erster Treffer: '+erste);
  if(!/Merkmal: Strömungstritt/.test(erste)) throw new Error('keine Begründung: '+erste);
});

await step('der Treffer führt auf die Unterklassenseite', async()=>{
  await p.locator('.search-results a').first().click();
  await p.waitForTimeout(400);
  const h1=await p.locator('h1').first().innerText();
  if(!/Weg des wandernden Flusses/.test(h1)) throw new Error('gelandet bei: '+h1);
});

console.log(errs.length?('\nERRORS ('+errs.length+'):\n  '+errs.join('\n  ')):'\nalles grün');
await b.close();
