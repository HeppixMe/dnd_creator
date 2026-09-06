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

await step('die neuen Zauber sind da, ohne Dubletten', async()=>{
  const r=await p.evaluate(()=>{
    const D=window.DND_DATA;
    const namen=D.spells.map(s=>s.name), slugs=D.spells.map(s=>s.slug);
    const dupN=namen.filter((n,i)=>namen.indexOf(n)!==i);
    const dupS=slugs.filter((s,i)=>slugs.indexOf(s)!==i);
    return {gesamt:D.spells.length, neu:D.spells.filter(s=>/^(phb|xge|tce)-/.test(s.slug)).length, dupN:[...new Set(dupN)], dupS:[...new Set(dupS)]};
  });
  if(r.neu<40) throw new Error('nur '+r.neu+' neue Zauber');
  if(r.dupN.length) throw new Error('doppelte Namen: '+r.dupN.join(', '));
  if(r.dupS.length) throw new Error('doppelte Slugs: '+r.dupS.join(', '));
  console.log('       ('+r.gesamt+' Zauber gesamt, davon '+r.neu+' neu)');
});

await step('die namentlich gewünschten sind dabei', async()=>{
  const r=await p.evaluate(()=>{
    const f=(n)=>{const s=window.DND_DATA.spells.find(x=>x.name===n);return s?{lvl:s.level,cls:s.classes}:null;};
    return {klinge:f('Klinge des Verderbens'), zerbersten:f('Zerbersten'),
      salve:f('Geschosssalve'), hagel:f('Geschosshagel'), dornen:f('Dornenhagel'), blitz:f('Blitzpfeil')};
  });
  if(!r.klinge||r.klinge.lvl!==9) throw new Error('Klinge des Verderbens: '+JSON.stringify(r.klinge));
  if(!r.klinge.cls.includes('wizard')) throw new Error('Klinge nicht für Magier: '+JSON.stringify(r.klinge.cls));
  if(!r.zerbersten||r.zerbersten.lvl!==2) throw new Error('Zerbersten (Shatter) fehlt');
  for(const [k,v] of Object.entries({salve:3,hagel:5,dornen:1,blitz:3}))
    if(!r[k]||r[k].lvl!==v) throw new Error(k+': '+JSON.stringify(r[k]));
  if(!r.hagel.cls.includes('ranger')) throw new Error('Geschosshagel nicht für Waldläufer');
});

await step('alle Pflichtfelder sind gesetzt und plausibel', async()=>{
  const schlecht=await p.evaluate(()=>{
    const D=window.DND_DATA, out=[];
    const klassen=new Set(D.classes.map(c=>c.slug));
    const schulen=new Set(['Hervorrufung','Beschwörung','Bann','Verwandlung','Verzauberung','Nekromantie','Erkenntnis','Illusion']);
    for(const s of D.spells.filter(x=>/^(phb|xge|tce)-/.test(x.slug))){
      if(!(s.level>=0&&s.level<=9)) out.push(s.slug+': Grad '+s.level);
      if(!schulen.has(s.school)) out.push(s.slug+': Schule "'+s.school+'"');
      if(!s.castingTime||!s.range||!s.components||!s.duration) out.push(s.slug+': Feld leer');
      if(!(s.classes||[]).length) out.push(s.slug+': keine Klasse');
      for(const c of s.classes||[]) if(!klassen.has(c)) out.push(s.slug+': unbekannte Klasse '+c);
      if((s.description||'').length<50) out.push(s.slug+': Beschreibung zu kurz');
    }
    return out;
  });
  if(schlecht.length) throw new Error(schlecht.length+' Mängel:\n  '+schlecht.slice(0,6).join('\n  '));
});

await step('keine imperialen Einheiten in den neuen Texten', async()=>{
  const treffer=await p.evaluate(()=>{
    const re=/\b\d+([.,]\d+)?\s*(ft|feet|foot|lbs?|pounds?|miles?|Meilen?|Zoll|inch(es)?)\b|\d+([.,]\d+)?\s*(Fuß|Pfund)|Kubikfuß/i;
    return window.DND_DATA.spells.filter(s=>/^(phb|xge|tce)-/.test(s.slug))
      .filter(s=>re.test(s.description)||re.test(s.range)).map(s=>s.slug);
  });
  if(treffer.length) throw new Error(treffer.join(', '));
});

await step('der Assistent bietet sie den richtigen Klassen an', async()=>{
  const r=await p.evaluate(()=>{
    const D=window.DND_DATA, R=window.DND_RULES;
    const zaehl=(cls)=>{const ever=R.maxSpellLevelFor(cls,20);
      return D.spells.filter(s=>(s.classes||[]).includes(cls)&&(s.level===0||s.level<=ever)).length;};
    const pal=D.spells.filter(s=>(s.classes||[]).includes('paladin'));
    return {waldlaeufer:zaehl('ranger'), magier:zaehl('wizard'),
      paladinHiebe:pal.filter(s=>/Hieb/.test(s.name)).map(s=>s.name+' G'+s.level),
      paladinMax:Math.max(...pal.map(s=>s.level))};
  });
  if(r.waldlaeufer<50) throw new Error('Waldläufer nur '+r.waldlaeufer+' Zauber');
  if(r.paladinHiebe.length<6) throw new Error('zu wenige Hiebe: '+JSON.stringify(r.paladinHiebe));
  // Paladin ist Halbzauberer - Grad 5 ist das Maximum
  if(r.paladinMax>5) throw new Error('Paladinzauber über Grad 5: '+r.paladinMax);
  console.log('       (Waldläufer '+r.waldlaeufer+', Magier '+r.magier+' wählbar; '+r.paladinHiebe.length+' Hiebe)');
});

await step('sie erscheinen im Nachschlagen und in der Suche', async()=>{
  await p.goto(B+'#/compendium/spells/tce-blade-of-disaster'); await p.waitForSelector('.page');
  const t=await p.textContent('.page');
  if(!/Klinge des Verderbens/.test(t)) throw new Error('Detailseite fehlt');
  if(!/Kraftschaden/.test(t)) throw new Error('Beschreibung fehlt: '+t.replace(/\s+/g,' ').slice(0,200));
  const s=await p.evaluate(()=>({
    name:window.DND_LIB.searchEntries('Klinge des Verderbens').map(h=>h.entry.slug),
    text:window.DND_LIB.searchEntries('Geschosshagel').map(h=>h.entry.slug),
  }));
  if(!s.name.includes('tce-blade-of-disaster')) throw new Error('Suche: '+JSON.stringify(s.name));
  if(!s.text.includes('phb-conjure-volley')) throw new Error('Suche: '+JSON.stringify(s.text));
});

await step('ein neuer Zauber landet auf dem Charakterbogen', async()=>{
  const zeilen=await p.evaluate(async()=>{
    const c={id:'sx',name:'Hexe',className:'warlock',targetLevel:9,
      classes:[{classSlug:'warlock',level:9,subclass:''}],
      abilities:{strength:10,dexterity:14,constitution:14,intelligence:10,wisdom:12,charisma:16},
      race:'tiefling',background:'sage',skillProficiencies:[],languages:[],inventory:[],
      knownSpellIds:['phb-armor-of-agathys','phb-hunger-of-hadar'],notes:[],
      hp:{current:50,max:50,temp:0},currency:{},conditions:[],asiChoices:{},featChoices:{}};
    const bytes=await window.DND_SHEET.fillSheet(c);
    const doc=await PDFLib.PDFDocument.load(bytes);
    const f=doc.getForm();
    return ['',...Array.from({length:29},(_,i)=>String(i))]
      .map(x=>{try{return f.getTextField('SPELL NAME'+x).getText()}catch{return null}}).filter(Boolean);
  });
  const txt=zeilen.join(' | ');
  if(!/Agathys/.test(txt)) throw new Error('Agathys fehlt: '+txt.slice(0,200));
  if(!/Hadar/.test(txt)) throw new Error('Hadar fehlt: '+txt.slice(0,200));
});

console.log('\nERRORS ('+errs.length+'):'); errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
