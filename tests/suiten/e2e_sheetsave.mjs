import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const CID='ss1';
const CHAR={id:CID,name:'Bogenheld',className:'fighter',subclass:'',targetLevel:3,
  classes:[{classSlug:'fighter',level:3,subclass:''}],
  abilities:{strength:15,dexterity:14,constitution:13,intelligence:10,wisdom:12,charisma:8},
  race:'human',background:'soldier',skillProficiencies:[],languages:[],inventory:[],
  knownSpellIds:[],notes:[],hp:{current:20,max:28,temp:0},currency:{cp:0,sp:0,ep:0,gp:5,pp:0},conditions:[]};
const b=await chromium.launch(BROWSER);
const p=await b.newPage({viewport:{width:1300,height:1000}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+String(e.message).split(String.fromCharCode(10)).slice(0,3).join(' | '));errs.push(l)}};
const char=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:characters'))[0]);
const feld=(n)=>`.annotationLayer [name="${n}"]`;
const open=async()=>{ await p.goto(B); await p.evaluate(c=>{localStorage.clear();localStorage.setItem('dnd:characters',JSON.stringify([c]))},CHAR);
  await p.goto(B+'#/characters/'+CID); await p.waitForSelector('.sheet-pages[data-ready="1"]',{timeout:30000}); };
const setzen=async(name,wert)=>{ await p.fill(feld(name),String(wert)); await p.dispatchEvent(feld(name),'change'); };

await open();

await step('der Bogen ist ein Formular, kein iframe mehr', async()=>{
  if(await p.$('iframe.sheet-embed')) throw new Error('noch ein iframe');
  const n=await p.$$eval('.annotationLayer input, .annotationLayer textarea',e=>e.length);
  if(n<300) throw new Error('nur '+n+' Eingabefelder');
  const seiten=await p.$$eval('.sheet-page',e=>e.length);
  if(seiten!==2) throw new Error(seiten+' Seiten');
  // Je Seite zwei Ebenen: das gerasterte Seitenbild und die Zeichenebene
  // aus js/sheet-ink.js.
  const flaechen=await p.$$eval('.sheet-page canvas',e=>e.length);
  if(flaechen!==4) throw new Error(flaechen+' Zeichenflächen auf 2 Seiten');
  const tinte=await p.$$eval('.sheet-page canvas.sheet-ink',e=>e.length);
  if(tinte!==2) throw new Error(tinte+' Zeichenebenen');
});

await step('statt "Bogen bearbeiten" gibt es "Speichern"', async()=>{
  if(await p.$('#toggle-editor')) throw new Error('Bearbeiten-Knopf noch da');
  const t=await p.textContent('#sheet-save');
  if(!/Speichern/.test(t)) throw new Error('Knopfaufschrift: '+t);
});

await step('der Bogen zeigt die Werte des Charakters', async()=>{
  const v=await p.evaluate(()=>{
    const q=(n)=>document.querySelector(`.annotationLayer [name="${n}"]`)?.value;
    return {Name:q('Name'), Level:q('Level'), MaxHP:q('Max HP'), GP:q('GP')};
  });
  if(v.Name!=='Bogenheld') throw new Error('Name: '+v.Name);
  if(v.Level!=='3') throw new Error('Stufe: '+v.Level);
  if(v.MaxHP!=='28') throw new Error('Max TP: '+v.MaxHP);
  if(v.GP!=='5') throw new Error('Gold: '+v.GP);
});

await step('ohne Änderung meldet Speichern "Nichts geändert"', async()=>{
  await p.click('#sheet-save'); await p.waitForTimeout(400);
  const t=await p.textContent('#sheet-status');
  if(!/Nichts geändert/.test(t)) throw new Error('Status: '+t);
});

await step('ein freier Wert im Bogen wandert in den Charakter', async()=>{
  await setzen('Name','Umbenannt');
  await setzen('XP Points','2700');
  await setzen('GP','120');
  await p.click('#sheet-save');
  await p.waitForSelector('.sheet-pages[data-ready="1"]',{timeout:30000});
  const c=await char();
  if(c.name!=='Umbenannt') throw new Error('Name: '+c.name);
  if(c.xp!==2700) throw new Error('EP: '+c.xp);
  if(c.currency.gp!==120) throw new Error('Gold: '+c.currency.gp);
});

await step('der neu gezeichnete Bogen zeigt die gespeicherten Werte', async()=>{
  const v=await p.evaluate(()=>{
    const q=(n)=>document.querySelector(`.annotationLayer [name="${n}"]`)?.value;
    return {Name:q('Name'), GP:q('GP')};
  });
  if(v.Name!=='Umbenannt') throw new Error('Name: '+v.Name);
  if(v.GP!=='120') throw new Error('Gold: '+v.GP);
});

await step('Stufe 7 im Bogen löst einen echten Stufenaufstieg aus', async()=>{
  await open();
  const vorher=await char();
  await setzen('Level','7');
  await p.click('#sheet-save');
  await p.waitForSelector('.sheet-pages[data-ready="1"]',{timeout:30000});
  const c=await char();
  if(c.targetLevel!==7) throw new Error('Stufe: '+c.targetLevel);
  if(!(c.hp.max>vorher.hp.max)) throw new Error(`Trefferpunkte: ${vorher.hp.max} -> ${c.hp.max}`);
  const pb=await p.evaluate(()=>window.DND_SHEET.derive(JSON.parse(localStorage.getItem('dnd:characters'))[0]).pb);
  if(pb!==3) throw new Error('Übungsbonus: '+pb);
  const imBogen=await p.$eval(feld('PROF BONUS'),e=>e.value);
  if(imBogen!=='+3') throw new Error('Bogen zeigt Übungsbonus '+imBogen);
});

await step('ein abgeleiteter Wert löst die Rückfrage aus', async()=>{
  await open();
  await setzen('Armor Class','21');
  await p.click('#sheet-save'); await p.waitForTimeout(500);
  const dlg=await p.$('.sheet-save-dialog');
  if(!dlg) throw new Error('keine Rückfrage');
  const t=await p.textContent('.sheet-save-dialog');
  if(!/unzulässig/.test(t)) throw new Error('Text: '+t.slice(0,150));
  if(!/Rüstungsklasse/.test(t)) throw new Error('Feld nicht benannt');
  if(!/12 → 21/.test(t)) throw new Error('alter/neuer Wert fehlen: '+t.slice(0,200));
  const c=await char();
  if(c.overrides?.ac) throw new Error('vorschnell gespeichert');
});

await step('"Alle verwerfen" lässt den Regelwert stehen', async()=>{
  await p.click('#save-discard');
  await p.waitForSelector('.sheet-pages[data-ready="1"]',{timeout:30000});
  const c=await char();
  if(c.overrides?.ac) throw new Error('trotzdem gespeichert: '+JSON.stringify(c.overrides));
  const v=await p.$eval(feld('Armor Class'),e=>e.value);
  if(v!=='12') throw new Error('Bogen zeigt '+v);
});

await step('ankreuzen und übernehmen speichert die Abweichung', async()=>{
  await setzen('Armor Class','21');
  await p.click('#sheet-save'); await p.waitForTimeout(500);
  await p.check('[data-keep="0"]');
  await p.click('#save-apply');
  await p.waitForSelector('.sheet-pages[data-ready="1"]',{timeout:30000});
  const c=await char();
  if(c.overrides?.ac!==21) throw new Error('nicht gespeichert: '+JSON.stringify(c.overrides));
  const v=await p.$eval(feld('Armor Class'),e=>e.value);
  if(v!=='21') throw new Error('Bogen zeigt '+v);
});

await step('ein Attributswert im Bogen fragt ebenfalls nach', async()=>{
  await open();
  await setzen('STR SCORE','20');
  await p.click('#sheet-save'); await p.waitForTimeout(500);
  const t=await p.textContent('.sheet-save-dialog');
  if(!/Stärke/.test(t)) throw new Error('Text: '+t.slice(0,150));
  await p.check('[data-keep="0"]');
  await p.click('#save-apply');
  await p.waitForSelector('.sheet-pages[data-ready="1"]',{timeout:30000});
  const s=await p.evaluate(()=>{
    const c=JSON.parse(localStorage.getItem('dnd:characters'))[0];
    const d=window.DND_SHEET.derive(c);
    return {wert:d.scores.strength, mod:d.mod('strength')};
  });
  if(s.wert!==20) throw new Error('Wert '+s.wert);
  if(s.mod!==5) throw new Error('Modifikator zieht nicht mit: '+s.mod);
  const imBogen=await p.$eval(feld('STR MOD'),e=>e.value);
  if(imBogen!=='+5') throw new Error('Bogen zeigt Modifikator '+imBogen);
});

await step('berechnete Felder werden gemeldet, nicht verschluckt', async()=>{
  await open();
  await setzen('EQUIPMENT','Ein magisches Schwert');
  await p.click('#sheet-save'); await p.waitForTimeout(500);
  const t=await p.textContent('.sheet-save-dialog');
  if(!/Nicht übertragbar/.test(t)) throw new Error('Text: '+t.slice(0,200));
  if(!/Inventar/.test(t)) throw new Error('kein Hinweis wohin: '+t.slice(0,200));
});

await step('freie und unzulässige Änderungen zusammen', async()=>{
  await open();
  await setzen('Name','Doppeltest');
  await setzen('Armor Class','19');
  await p.click('#sheet-save'); await p.waitForTimeout(500);
  const t=await p.textContent('.sheet-save-dialog');
  if(!/Änderung übernommen/.test(t)) throw new Error('freie Änderung nicht gemeldet: '+t.slice(0,200));
  const c=await char();
  if(c.name!=='Doppeltest') throw new Error('freie Änderung nicht gespeichert');
  await p.click('#save-discard');
  await p.waitForSelector('.sheet-pages[data-ready="1"]',{timeout:30000});
});

await step('auch die Spielfläche hat einen Speichern-Knopf', async()=>{
  await p.goto(B+'#/characters/'+CID+'/play');
  await p.waitForSelector('#play-sheet .sheet-pages[data-ready="1"]',{timeout:30000});
  if(!await p.$('#play-sheet-save')) throw new Error('kein Knopf');
  await p.fill('#play-sheet '+feld('Max HP'),'44');
  await p.dispatchEvent('#play-sheet '+feld('Max HP'),'change');
  await p.click('#play-sheet-save');
  await p.waitForTimeout(1200);
  const c=await char();
  if(c.hp.max!==44) throw new Error('Max TP: '+c.hp.max);
});

await step('kein horizontaler Overflow, auch mobil', async()=>{
  await p.goto(B+'#/characters/'+CID); await p.waitForSelector('.sheet-page canvas',{timeout:25000});
  let o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  if(o>2) throw new Error('Desktop '+o+'px');
  await p.setViewportSize({width:390,height:844});
  await p.goto(B+'#/'); await p.goto(B+'#/characters/'+CID);
  await p.waitForSelector('.sheet-pages[data-ready="1"]',{timeout:30000});
  o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  if(o>2) throw new Error('Mobil '+o+'px');
  await p.setViewportSize({width:1300,height:1000});
});

console.log('\nERRORS ('+errs.length+'):');
errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
