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

await step('Zauber tragen die Namen des offiziellen deutschen SRD', async()=>{
  const r=await p.evaluate(()=>{
    const f=(n)=>{const s=window.DND_DATA.spells.find(x=>x.name===n);return s?s.slug:null;};
    return { zerbersten:f('Zerbersten'), magierhand:f('Magierhand'), feuerpfeil:f('Feuerpfeil'),
      vampirgriff:f('Vampirgriff'), springen:f('Springen'), quelle:window.DND_DATA.spellNameSource };
  });
  const soll={zerbersten:'srd-shatter',magierhand:'srd-mage-hand',feuerpfeil:'srd-fire-bolt',
    vampirgriff:'srd-vampiric-touch',springen:'srd-jump'};
  for(const [k,v] of Object.entries(soll)) if(r[k]!==v) throw new Error(`${k}: ${r[k]} statt ${v}`);
  if(!/SRD 5\.1 DE/.test(r.quelle||'')) throw new Error('Quellenangabe fehlt');
});

await step('die Umbenennungsketten haben sich nicht überschrieben', async()=>{
  const r=await p.evaluate(()=>{
    const g=(slug)=>(window.DND_DATA.spells.find(s=>s.slug===slug)||{}).name;
    return { bane:g('srd-bane'), blight:g('srd-blight'), bestow:g('srd-bestow-curse'),
      augury:g('srd-augury'), divination:g('srd-divination'), foresight:g('srd-foresight') };
  });
  const soll={bane:'Verderben',blight:'Plage',bestow:'Fluch',
    augury:'Vorahnung',divination:'Weissagung',foresight:'Voraussicht'};
  for(const [k,v] of Object.entries(soll)) if(r[k]!==v) throw new Error(`${k}: "${r[k]}" statt "${v}"`);
});

await step('kein Zaubername kommt doppelt vor', async()=>{
  const d=await p.evaluate(()=>{
    const n=window.DND_DATA.spells.map(s=>s.name);
    return [...new Set(n.filter((x,i)=>n.indexOf(x)!==i))];
  });
  if(d.length) throw new Error(d.join(', '));
});

await step('Monster tragen deutsche statt englischer Namen', async()=>{
  const r=await p.evaluate(()=>{
    const n=new Set(window.DND_DATA.monsters.map(m=>m.name));
    const englisch=['Bugbear','Imp','Mimic','Roper','Stirge','Treant','Wraith','Drider','Merrow','Ettercap'];
    const deutsch=['Grottenschrat','Teufelchen','Mimik','Seiler','Blutmücke','Baumhirte','Todesalb'];
    return { nochEnglisch: englisch.filter(x=>n.has(x)), fehlendDeutsch: deutsch.filter(x=>!n.has(x)) };
  });
  if(r.nochEnglisch.length) throw new Error('noch englisch: '+r.nochEnglisch.join(', '));
  if(r.fehlendDeutsch.length) throw new Error('fehlt: '+r.fehlendDeutsch.join(', '));
});

await step('kein Monstername kommt doppelt vor', async()=>{
  const d=await p.evaluate(()=>{
    const n=window.DND_DATA.monsters.map(m=>m.name);
    return [...new Set(n.filter((x,i)=>n.indexOf(x)!==i))];
  });
  if(d.length) throw new Error(d.join(', '));
});

await step('der alte Name findet den Eintrag weiterhin', async()=>{
  const r=await p.evaluate(()=>{
    const s=(q)=>window.DND_LIB.searchEntries(q,{categories:['spells','monsters'],limit:5}).map(h=>h.entry.name);
    return { zerschmettern:s('Zerschmettern'), bugbear:s('Bugbear'), zauberhand:s('Zauberhand') };
  });
  if(!r.zerschmettern.includes('Zerbersten')) throw new Error('Zerschmettern findet nicht Zerbersten: '+r.zerschmettern);
  if(!r.bugbear.includes('Grottenschrat')) throw new Error('Bugbear findet nicht Grottenschrat: '+r.bugbear);
  if(!r.zauberhand.includes('Magierhand')) throw new Error('Zauberhand findet nicht Magierhand');
});

await step('Zauberschulen heißen wie im offiziellen Dokument', async()=>{
  const s=await p.evaluate(()=>[...new Set(window.DND_DATA.spells.map(x=>x.school))].sort());
  const erlaubt=['Bann','Beschwörung','Erkenntnis','Hervorrufung','Illusion','Nekromantie','Verwandlung','Verzauberung'];
  const fremd=s.filter(x=>!erlaubt.includes(x));
  if(fremd.length) throw new Error('unbekannte Schule(n): '+fremd.join(', '));
});

await step('magische Gegenstände tragen die offiziellen Namen', async()=>{
  const r=await p.evaluate(()=>{
    const g=(slug)=>(window.DND_DATA.items.find(i=>i.slug===slug)||{}).name;
    return { terror:g('srd-magic-mace-of-terror'), smiting:g('srd-magic-mace-of-smiting'),
      disruption:g('srd-magic-mace-of-disruption'), beutel:g('srd-magic-bag-of-holding'),
      vorpal:g('srd-magic-vorpal-sword'), stab:g('srd-magic-staff-of-the-magi') };
  });
  const soll={terror:'Streitkolben des Terrors', smiting:'Streitkolben des Niederstreckens',
    disruption:'Streitkolben des Zusammenbruchs', beutel:'Nimmervoller Beutel',
    vorpal:'Henkersschwert', stab:'Stab des Magus'};
  for(const [k,v] of Object.entries(soll)) if(r[k]!==v) throw new Error(`${k}: "${r[k]}" statt "${v}"`);
});

await step('kein Gegenstandsname kommt doppelt vor', async()=>{
  const d=await p.evaluate(()=>{
    const n=window.DND_DATA.items.map(i=>i.name);
    return [...new Set(n.filter((x,i)=>n.indexOf(x)!==i))];
  });
  if(d.length) throw new Error(d.join(', '));
});

await step('die alten Gegenstandsnamen finden weiterhin', async()=>{
  const r=await p.evaluate(()=>{
    const s=(q)=>window.DND_LIB.searchEntries(q,{categories:['items'],limit:3}).map(h=>h.entry.name);
    return { schrecken:s('Streitkolben des Schreckens'), sack:s('Sack der Verwahrung'), vorpal:s('Vorpal-Schwert') };
  });
  if(r.schrecken[0]!=='Streitkolben des Terrors') throw new Error('Schrecken -> '+r.schrecken.join(', '));
  if(!r.sack.includes('Nimmervoller Beutel')) throw new Error('Sack -> '+r.sack.join(', '));
  if(!r.vorpal.includes('Henkersschwert')) throw new Error('Vorpal -> '+r.vorpal.join(', '));
});

await step('durchgehend "Herausforderungsgrad", nicht "-stufe"', async()=>{
  const t=await p.evaluate(()=>{
    const treffer=[];
    const pruef=(wo,txt)=>{ if(/Herausforderungsstufe/.test(txt||'')) treffer.push(wo); };
    const fn=(f)=>typeof f==='string'?'':(f.text||'');
    for(const c of window.DND_DATA.classes){
      for(const fs of Object.values(c.featuresByLevel||{})) for(const f of fs) pruef(c.name,fn(f));
      for(const sc of c.subclasses||[]) for(const fs of Object.values(sc.featuresByLevel||{})) for(const f of fs) pruef(sc.name,fn(f));
    }
    return [...new Set(treffer)];
  });
  if(t.length) throw new Error(t.join(', '));
});

await step('Untote vertreiben steht mit seinen Werten beim Kleriker', async()=>{
  await p.goto(B+'#/compendium/classes/cleric',{waitUntil:'load'}); await p.waitForTimeout(400);
  await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));
  const t=await p.locator('.feature-levels').innerText();
  if(!/Untote vertreiben/.test(t)) throw new Error('Merkmal fehlt');
  if(!/9 Meter/.test(t)) throw new Error('Reichweite fehlt');
  if(!/Weisheitsrettungswurf/.test(t)) throw new Error('Rettungswurf fehlt');
  if(!/Herausforderungsgrad/.test(t)) throw new Error('Vernichtungsgrenze fehlt');
});

await step('die Odemwaffe nennt Schaden, Form und Rettungswurf', async()=>{
  await p.goto(B+'#/compendium/races/dragonborn',{waitUntil:'load'}); await p.waitForTimeout(400);
  const t=await p.locator('.page').innerText();
  if(!/2W6/.test(t)) throw new Error('Schaden fehlt');
  if(!/Kegel 4,5 m/.test(t)) throw new Error('Form fehlt');
  if(!/Konstitutionsmodifikator/.test(t)) throw new Error('SG-Formel fehlt');
  for(const a of ['Blau','Gold','Grün','Silber','Weiß'])
    if(!t.includes(a)) throw new Error('Abstammung fehlt: '+a);
});

await step('keine englischen Attributsschlüssel in der Oberfläche', async()=>{
  await p.goto(B+'#/compendium/classes/wizard',{waitUntil:'load'}); await p.waitForTimeout(400);
  const t=await p.locator('.page').innerText();
  for(const w of ['wisdom','intelligence','charisma','strength','dexterity','constitution'])
    if(new RegExp('\\b'+w+'\\b').test(t)) throw new Error('englischer Schlüssel sichtbar: '+w);
});

console.log(errs.length?('\nERRORS ('+errs.length+'):\n  '+errs.join('\n  ')):'\nalles grün');
await b.close();
