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

// Was als imperiale Einheit gilt.
//
// Achtung bei "Fuß": `\bFuß\b` schlaegt NIE an, weil `ß` in JS-Regexen kein
// Wortzeichen ist - die Grenze dahinter kann es also nie geben. Deshalb wird
// "Fuß" ueber die vorangehende Zahl erkannt; "Fußmarsch" ohne Zahl bleibt
// damit erwartungsgemaess unbehelligt.
const IMPERIAL = /\b\d+([.,]\d+)?\s*(ft|feet|foot|lbs?|pounds?|miles?|Meilen?|Zoll|inch(es)?)\b|\d+([.,]\d+)?\s*(Fuß|Pfund)|Kubikfuß/i;

await step('kein Datensatz trägt noch imperiale Einheiten', async()=>{
  const treffer=await p.evaluate((src)=>{
    const re=new RegExp(src,'i');
    const D=window.DND_DATA, out=[];
    const felder=['description','text','range','speed','weight','duration','castingTime','components','feature','story'];
    const pruef=(kat,e)=>{
      for(const f of felder){ const v=e[f]; if(typeof v==='string'&&re.test(v)) out.push(`${kat}/${e.slug} ${f}: ${v.slice(0,90)}`); }
      for(const t of e.traits||[]) if(re.test(String(t))) out.push(`${kat}/${e.slug} trait: ${t}`);
    };
    for(const kat of ['races','classes','backgrounds','spells','items','monsters','feats'])
      for(const e of D[kat]||[]) pruef(kat,e);
    for(const r of window.DND_RULES_TEXT?.conditions||[]) pruef('zustand',r);
    for(const r of window.DND_RULES_TEXT?.rules||[]) pruef('regel',r);
    return out;
  }, IMPERIAL.source);
  if(treffer.length) throw new Error(treffer.length+' Fundstellen:\n  '+treffer.slice(0,6).join('\n  '));
});

await step('die Bewegungsrate wird in Metern gerechnet', async()=>{
  const r=await p.evaluate(()=>{
    const R=window.DND_RULES;
    return {t25:R.speedText(25),t30:R.speedText(30),t35:R.speedText(35),t40:R.speedText(40),
      leer:R.speedText(undefined),
      derive:window.DND_SHEET.derive({id:'u',name:'T',className:'fighter',targetLevel:1,
        classes:[{classSlug:'fighter',level:1,subclass:''}],
        abilities:{strength:15,dexterity:14,constitution:13,intelligence:12,wisdom:10,charisma:8},
        race:'dwarf-hill',background:'soldier',skillProficiencies:[],languages:[],inventory:[],
        knownSpellIds:[],notes:[],hp:{current:12,max:12,temp:0},currency:{},conditions:[],asiChoices:{},featChoices:{}}).speed};
  });
  const soll={t25:'7,5 m',t30:'9 m',t35:'10,5 m',t40:'12 m',leer:'–'};
  for(const [k,v] of Object.entries(soll)) if(r[k]!==v) throw new Error(`${k}: ${r[k]}, erwartet ${v}`);
  if(r.derive!==7.5) throw new Error('derive().speed = '+r.derive+', erwartet 7.5 (Hügelzwerg, 25 ft)');
});

await step('das Nachschlagen zeigt Meter, nirgends Fuß', async()=>{
  await p.goto(B+'#/compendium/races/dwarf-hill'); await p.waitForSelector('.page');
  const t=await p.textContent('.page');
  if(!/7,5 m/.test(t)) throw new Error('keine Meterangabe: '+t.replace(/\s+/g,' ').slice(0,200));
  if(/\bft\b|\d+\s*Fuß/.test(t)) throw new Error('imperiale Einheit: '+t.replace(/\s+/g,' ').slice(0,200));
});

await step('der Charakterbogen trägt Meter im Feld SPEED', async()=>{
  const v=await p.evaluate(async()=>{
    const c={id:'u2',name:'Zwergin',className:'fighter',targetLevel:3,
      classes:[{classSlug:'fighter',level:3,subclass:'champion'}],
      abilities:{strength:15,dexterity:14,constitution:13,intelligence:12,wisdom:10,charisma:8},
      race:'dwarf-hill',background:'soldier',skillProficiencies:[],languages:[],inventory:[],
      knownSpellIds:[],notes:[],hp:{current:28,max:28,temp:0},currency:{},conditions:[],asiChoices:{},featChoices:{}};
    const bytes=await window.DND_SHEET.fillSheet(c);
    const doc=await PDFLib.PDFDocument.load(bytes);
    return doc.getForm().getTextField('SPEED').getText();
  });
  if(v!=='7,5 m') throw new Error('SPEED = '+JSON.stringify(v));
});

await step('eine Abweichung im Bogen wirkt jetzt auch im Bogen', async()=>{
  // Vorher stand dort stur der Volkswert - eine Überschreibung blieb wirkungslos.
  const v=await p.evaluate(async()=>{
    const c={id:'u3',name:'Schnelle',className:'fighter',targetLevel:3,
      classes:[{classSlug:'fighter',level:3,subclass:'champion'}],
      abilities:{strength:15,dexterity:14,constitution:13,intelligence:12,wisdom:10,charisma:8},
      race:'dwarf-hill',background:'soldier',skillProficiencies:[],languages:[],inventory:[],
      knownSpellIds:[],notes:[],hp:{current:28,max:28,temp:0},currency:{},conditions:[],
      asiChoices:{},featChoices:{},overrides:{speed:12}};
    const bytes=await window.DND_SHEET.fillSheet(c);
    const doc=await PDFLib.PDFDocument.load(bytes);
    return doc.getForm().getTextField('SPEED').getText();
  });
  if(v!=='12 m') throw new Error('SPEED = '+JSON.stringify(v)+', erwartet "12 m"');
});

await step('"9 m" aus dem Bogen wird als Zahl gelesen', async()=>{
  const r=await p.evaluate(()=>{
    const R=window.DND_RULES;
    return [R.numberFromMeters('9 m'),R.numberFromMeters('7,5 m'),R.numberFromMeters('12'),R.numberFromMeters('abc')];
  });
  if(r[0]!==9||r[1]!==7.5||r[2]!==12||r[3]!==null) throw new Error(JSON.stringify(r));
});

await step('Gewichte und Tragkraft sind in Kilogramm', async()=>{
  const r=await p.evaluate(()=>{
    const cap=window.DND_RULES.carryCapacity(15,'Mittelgroß');
    const schwert=window.DND_DATA.items.find(i=>/Langschwert/.test(i.name));
    return {max:cap.max, gewicht:schwert?.weight};
  });
  if(r.max!==112.5) throw new Error('Tragkraft '+r.max);
  if(!/kg/.test(r.gewicht||'')) throw new Error('Gewicht ohne kg: '+r.gewicht);
});

console.log('\nERRORS ('+errs.length+'):'); errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
