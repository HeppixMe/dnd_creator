import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:1400,height:1000}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+String(e.message).split('\n').slice(0,3).join(' | '));errs.push(l)}};
await p.goto(B); await p.evaluate(()=>localStorage.clear());

await step('es gibt einen Talentvorrat mit Voraussetzungen und Halbtalenten', async()=>{
  const r=await p.evaluate(()=>({n:window.DND_DATA.feats.length,
    halb:window.DND_DATA.feats.filter(f=>f.ability).length,
    mitPrereq:window.DND_DATA.feats.filter(f=>f.prereq).length,
    ohneText:window.DND_DATA.feats.filter(f=>!f.text||f.text.length<40).map(f=>f.slug)}));
  if(r.n<30) throw new Error('nur '+r.n+' Talente');
  if(r.halb<8) throw new Error('nur '+r.halb+' Halbtalente');
  if(!r.mitPrereq) throw new Error('kein Talent mit Voraussetzung');
  if(r.ohneText.length) throw new Error('Talente ohne Text: '+r.ohneText.join(','));
});

await step('ein Halbtalent hebt den Attributswert im Bogen', async()=>{
  const r=await p.evaluate(()=>{
    const c={id:'f1',name:'T',className:'fighter',targetLevel:4,
      classes:[{classSlug:'fighter',level:4,subclass:'champion'}],
      abilities:{strength:15,dexterity:14,constitution:13,intelligence:12,wisdom:10,charisma:8},
      race:'human',background:'soldier',skillProficiencies:[],languages:[],inventory:[],
      knownSpellIds:[],notes:[],hp:{current:30,max:30,temp:0},currency:{},conditions:[],
      asiChoices:{},featChoices:{'fighter:4':{slug:'durable',ability:'constitution'}}};
    const d=window.DND_SHEET.derive(c);
    return {con:d.scores.constitution, feats:d.chosenFeats.map(f=>f.feat.slug)};
  });
  // 13 Basis + 1 Mensch + 1 Halbtalent = 15
  if(r.con!==15) throw new Error('Konstitution '+r.con+', erwartet 15');
  if(r.feats[0]!=='durable') throw new Error('Talent nicht abgeleitet: '+JSON.stringify(r.feats));
});

await step('"Robust" gibt +2 Trefferpunkte je Stufe', async()=>{
  const r=await p.evaluate(()=>{
    const base={id:'f2',name:'T',className:'fighter',targetLevel:8,
      classes:[{classSlug:'fighter',level:8,subclass:'champion'}],
      abilities:{strength:15,dexterity:14,constitution:13,intelligence:12,wisdom:10,charisma:8},
      race:'human',background:'soldier',skillProficiencies:[],languages:[],inventory:[],
      knownSpellIds:[],notes:[],hp:{max:0},currency:{},conditions:[],asiChoices:{},featChoices:{}};
    const ohne=window.DND_SHEET.derive(base).snapshot.hitPoints;
    const mit=window.DND_SHEET.derive({...base,featChoices:{'fighter:4':{slug:'tough'}}}).snapshot.hitPoints;
    return {ohne,mit};
  });
  if(r.mit-r.ohne!==16) throw new Error(`Stufe 8: ${r.ohne} -> ${r.mit}, erwartet +16`);
});

await step('Voraussetzungen werden geprüft', async()=>{
  const r=await p.evaluate(()=>{
    const R=window.DND_RULES, F=window.DND_DATA.featBySlug;
    const schwach={scores:{strength:10,dexterity:10,charisma:10,intelligence:10,wisdom:10,constitution:10},armor:['light'],caster:false};
    const stark={scores:{strength:16,dexterity:16,charisma:16,intelligence:16,wisdom:16,constitution:16},armor:['light','medium','heavy'],caster:true};
    return {
      ringerSchwach:R.featAllowed(F('grappler'),schwach),
      ringerStark:R.featAllowed(F('grappler'),stark),
      schwerSchwach:R.featAllowed(F('heavily-armored'),schwach),
      schwerStark:R.featAllowed(F('heavily-armored'),stark),
      kriegsNichtzauberer:R.featAllowed(F('war-caster'),schwach),
      kriegsZauberer:R.featAllowed(F('war-caster'),stark),
      wachsamImmer:R.featAllowed(F('alert'),schwach),
      ritualOderWeisheit:R.featAllowed(F('ritual-caster'),{scores:{intelligence:8,wisdom:14},armor:[],caster:false}),
    };
  });
  const soll={ringerSchwach:false,ringerStark:true,schwerSchwach:false,schwerStark:true,
    kriegsNichtzauberer:false,kriegsZauberer:true,wachsamImmer:true,ritualOderWeisheit:true};
  for(const [k,v] of Object.entries(soll)) if(r[k]!==v) throw new Error(`${k}: ${r[k]}, erwartet ${v}`);
});

await step('das Talent steht im Feld FEATS des Bogens', async()=>{
  const t=await p.evaluate(async()=>{
    const c={id:'f3',name:'T',className:'fighter',targetLevel:4,
      classes:[{classSlug:'fighter',level:4,subclass:'champion'}],
      abilities:{strength:15,dexterity:14,constitution:13,intelligence:12,wisdom:10,charisma:8},
      race:'human',background:'soldier',skillProficiencies:[],languages:[],inventory:[],
      knownSpellIds:[],notes:[],hp:{current:30,max:30,temp:0},currency:{},conditions:[],
      asiChoices:{},featChoices:{'fighter:4':{slug:'observant',ability:'wisdom'}}};
    const bytes=await window.DND_SHEET.fillSheet(c);
    const doc=await PDFLib.PDFDocument.load(bytes);
    return doc.getForm().getTextField('FEATS').getText();
  });
  if(!/Aufmerksam/.test(t||'')) throw new Error('FEATS = '+JSON.stringify(t));
  if(!/Weisheit \+1/.test(t)) throw new Error('Attributswahl fehlt: '+t);
});

// --- Der Assistent ---
// Die Zielstufe steht im letzten Schritt. Also erst bis dorthin, Stufe 8
// einstellen, dann zurueckblaettern - dann ist die Steigerung faellig.
await step('der Assistent bietet an jeder Steigerungsstufe ein Talent an', async()=>{
  await p.goto(B); await p.evaluate(()=>localStorage.clear());
  await p.goto(B+'#/characters/new'); await p.waitForSelector('.start-grid');
  await p.fill('.start-grid section:nth-child(1) .picker-search','Kämpfer'); await p.waitForTimeout(200);
  await p.click('.start-grid section:nth-child(1) .picker-item:not([style*="none"]) .picker-choose');
  await p.fill('.start-grid section:nth-child(2) .picker-search','Mensch'); await p.waitForTimeout(200);
  await p.click('.start-grid section:nth-child(2) .picker-item:not([style*="none"]) .picker-choose');
  await p.waitForTimeout(200);
  const btns=await p.$$('.start-nav button'); await btns[btns.length-1].click();
  await p.waitForSelector('.wizard-nav');
  for(let i=0;i<18;i++){ if(await p.$('#f-level')) break;
    const n=await p.$('#w-next'); if(!n) break; await n.click(); await p.waitForTimeout(250); }
  if(!await p.$('#f-level')) throw new Error('Zielstufen-Schritt nicht erreicht');
  await p.evaluate(()=>{const r=document.querySelector('#f-level');r.value='8';
    r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}));});
  await p.waitForTimeout(400);
  let da=false;
  for(let i=0;i<18;i++){ if(await p.$('.asi-slot')){da=true;break;}
    const b=await p.$('#w-back'); if(!b) break; await b.click(); await p.waitForTimeout(250); }
  if(!da) throw new Error('Steigerungsschritt nicht gefunden');
  const radios=await p.$$eval('.asi-mode-row label',e=>e.map(x=>x.textContent.trim()));
  if(!radios.some(r=>/Talent/.test(r))) throw new Error('keine Talent-Option: '+radios.join(' | '));
});

await step('ein im Assistenten gewähltes Talent landet im Entwurf', async()=>{
  const slot=await p.$eval('.asi-slot .asi-mode-row input[value="feat"]',e=>e.name.replace('mode-',''));
  await p.click(`input[name="mode-${slot}"][value="feat"]`);
  await p.waitForTimeout(400);
  await p.selectOption(`[data-feat-choose="${slot}"]`,'alert');
  await p.waitForTimeout(400);
  const d=await p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:wizardDraft')));
  if(d.featChoices?.[slot]?.slug!=='alert') throw new Error('nicht gespeichert: '+JSON.stringify(d.featChoices));
  if(Object.keys(d.asiChoices?.[slot]||{}).length) throw new Error('ASI nicht geräumt: '+JSON.stringify(d.asiChoices[slot]));
  const txt=await p.textContent('.feat-text');
  if(!/Initiative/.test(txt)) throw new Error('Beschreibung fehlt: '+txt);
});

await step('ein Halbtalent fragt nach dem Attribut', async()=>{
  const slot=await p.$eval('.feat-pick',e=>e.dataset.featSlot);
  await p.selectOption(`[data-feat-choose="${slot}"]`,'observant');
  await p.waitForTimeout(400);
  if(!await p.$(`[data-feat-ability="${slot}"]`)) throw new Error('keine Attributsfrage');
  await p.selectOption(`[data-feat-ability="${slot}"]`,'wisdom');
  await p.waitForTimeout(400);
  const d=await p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:wizardDraft')));
  if(d.featChoices[slot].ability!=='wisdom') throw new Error(JSON.stringify(d.featChoices));
});

await step('ein Talent mit unerfüllter Voraussetzung ist nicht wählbar', async()=>{
  const slot=await p.$eval('.feat-pick',e=>e.dataset.featSlot);
  const gesperrt=await p.$$eval(`[data-feat-choose="${slot}"] option[disabled]`,e=>e.map(x=>x.textContent.trim()));
  if(!gesperrt.length) throw new Error('kein einziges Talent gesperrt');
  if(!gesperrt.some(t=>/setzt/.test(t))) throw new Error('keine Begründung: '+gesperrt.slice(0,3).join(' | '));
});

console.log('\nERRORS ('+errs.length+'):'); errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
