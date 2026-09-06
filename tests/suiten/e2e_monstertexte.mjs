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

await step('kein Monsterblock zeigt mehr das englische Original', async()=>{
  const r=await p.evaluate(()=>{
    let blocks=0, engl=[];
    for(const m of window.DND_DATA.monsters)
      for(const a of [...(m.actions||[]),...(m.specialAbilities||[]),...(m.legendaryActions||[]),...(m.reactions||[])]){
        blocks++;
        if(/\(Original engl\.:/.test(a.description||'')) engl.push(m.name+' / '+a.name);
      }
    return {blocks, engl, ersetzt: window.DND_DATA.monsterTexteErsetzt};
  });
  if(r.engl.length) throw new Error(r.engl.length+' noch englisch: '+r.engl.slice(0,3).join(', '));
  if(r.ersetzt!==314) throw new Error('ersetzt: '+r.ersetzt+' statt 314');
  console.log('       ('+r.ersetzt+' Blöcke ersetzt, '+r.blocks+' insgesamt)');
});

await step('kein englischer Resttext in den Monsterdaten', async()=>{
  const treffer=await p.evaluate(()=>{
    const bad=[];
    const re=/\b(the creature|must succeed on|saving throw|damage on a failed|hit points|creature can repeat)\b/i;
    for(const m of window.DND_DATA.monsters)
      for(const a of [...(m.actions||[]),...(m.specialAbilities||[]),...(m.legendaryActions||[]),...(m.reactions||[])])
        if(re.test(a.description||'')) bad.push(m.name+' / '+a.name);
    return bad;
  });
  if(treffer.length) throw new Error(treffer.length+': '+treffer.slice(0,4).join(', '));
});

await step('die neuen Texte sind durchgehend metrisch', async()=>{
  const treffer=await p.evaluate(()=>{
    const bad=[];
    const re=/\d+\s*(Fuß|feet|foot|ft\.|Pfund|Meilen?|miles?|Zoll)/i;
    for(const m of window.DND_DATA.monsters)
      for(const a of [...(m.actions||[]),...(m.specialAbilities||[]),...(m.legendaryActions||[]),...(m.reactions||[])])
        if(re.test(a.description||'')) bad.push(m.name+' / '+a.name+': '+a.description.slice(0,60));
    return bad;
  });
  if(treffer.length) throw new Error(treffer.length+' imperiale Angaben: '+treffer.slice(0,3).join(' | '));
});

await step('Würfel stehen deutsch, nicht als d10', async()=>{
  const treffer=await p.evaluate(()=>{
    const bad=[];
    for(const [slug,akt] of Object.entries(window.DND_DATA.monsters.reduce((o,m)=>{o[m.slug]=[...(m.actions||[]),...(m.specialAbilities||[]),...(m.legendaryActions||[]),...(m.reactions||[])];return o;},{})))
      for(const a of akt) if(/\b\d+d\d+\b/.test(a.description||'')) bad.push(slug+' / '+a.name);
    return bad;
  });
  if(treffer.length) throw new Error(treffer.length+': '+treffer.slice(0,4).join(', '));
});

await step('der Drache zeigt Odem und Präsenz mit ihren Werten', async()=>{
  await p.goto(B+'#/compendium/monsters/srd-monster-adult-black-dragon',{waitUntil:'load'});
  await p.waitForTimeout(500);
  const t=await p.locator('.page').innerText();
  for(const s of ['36 Metern','Weisheitsrettungswurf gegen SG 16','12W8 Säureschaden','Linie von 18 Metern'])
    if(!t.includes(s)) throw new Error('fehlt: '+s);
  if(/Original engl/.test(t)) throw new Error('englisches Original sichtbar');
});

await step('die Hervorhebungen werden gesetzt, nicht als Sternchen gezeigt', async()=>{
  const t=await p.locator('.page').innerText();
  if(/\*\*/.test(t)) throw new Error('rohe Sternchen im Text');
  const fett=await p.locator('.stat-action strong').count();
  if(fett<4) throw new Error('nur '+fett+' Hervorhebungen');
});

await step('mehrteilige Texte behalten ihre Absätze', async()=>{
  await p.goto(B+'#/compendium/monsters/srd-monster-behir',{waitUntil:'load'});
  await p.waitForTimeout(400);
  const abs=await p.evaluate(()=>{
    const d=[...document.querySelectorAll('.stat-action')].find(x=>/Verschlucken/.test(x.textContent));
    return d ? d.querySelectorAll('p').length : 0;
  });
  if(abs<2) throw new Error('nur '+abs+' Absatz/Absätze');
});

await step('die Sphinx-Brüllstufen stehen einzeln da', async()=>{
  await p.goto(B+'#/compendium/monsters/srd-monster-androsphinx',{waitUntil:'load'});
  await p.waitForTimeout(400);
  const t=await p.locator('.page').innerText();
  for(const s of ['Erstes Brüllen','Zweites Brüllen','Drittes Brüllen','8W10 Donnerschaden'])
    if(!t.includes(s)) throw new Error('fehlt: '+s);
});

await step('Suche findet Monster über ihre Aktionstexte', async()=>{
  const r=await p.evaluate(()=>window.DND_LIB.searchEntries('Furchteinflößende Präsenz',
    {categories:['monsters'],limit:5}).map(h=>h.entry.name));
  if(!r.length) throw new Error('keine Treffer');
});

console.log(errs.length?('\nERRORS ('+errs.length+'):\n  '+errs.join('\n  ')):'\nalles grün');
await b.close();
