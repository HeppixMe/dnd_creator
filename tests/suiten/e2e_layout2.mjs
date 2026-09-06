import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const CID='lay2';
const CHAR={id:CID,name:'Layouttest',className:'fighter',targetLevel:3,
  abilities:{strength:15,dexterity:14,constitution:13,intelligence:12,wisdom:10,charisma:8},
  race:'human',background:'soldier',skillProficiencies:[],languages:[],inventory:[],
  knownSpellIds:[],notes:[],hp:{current:20,max:28,temp:0},currency:{},conditions:[]};
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:1500,height:950}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+e.message.split('\n')[0]);errs.push(l)}};
const open=async()=>{ await p.goto(B); await p.evaluate(c=>{localStorage.clear();localStorage.setItem('dnd:characters',JSON.stringify([c]))},CHAR);
  await p.goto(B+'#/characters/'+CID+'/play'); await p.waitForSelector('.play-layout'); };
const arrange=async()=>{ if(!await p.$('#layout-arrange')) await p.click('#layout-toggle');
  await p.waitForSelector('#layout-arrange');
  if((await p.getAttribute('#layout-arrange','aria-pressed'))!=='true'){ await p.click('#layout-arrange'); await p.waitForTimeout(350); }
  // Das offene Ansichtsmenü schiebt die Spielfläche nach unten; die Anfasser
  // lägen dann unter dem Fensterrand. Der Anpassen-Modus bleibt beim
  // Zuklappen erhalten.
  if(await p.$('.layout-panel')){ await p.click('#layout-toggle'); await p.waitForTimeout(300); } };
const tracks=()=>p.$eval('.play-layout',e=>getComputedStyle(e).gridTemplateColumns);
const w=(k)=>p.$eval(`.play-col[data-col="${k}"]`,e=>Math.round(e.getBoundingClientRect().width));
const h=(k)=>p.$eval(`.play-col[data-col="${k}"]`,e=>Math.round(e.getBoundingClientRect().height));

await open();

await step('Standard ist flexibel: keine feste rem-Spur außer der eingeklappten Würfelspalte', async()=>{
  const mode=await p.evaluate(()=>{
    const l=JSON.parse(localStorage.getItem('dnd:playLayout')||'null');
    return l?l.modes:null;
  });
  if(mode && Object.values(mode).some(v=>v==='fixed')) throw new Error('feste Spalten im Standard: '+JSON.stringify(mode));
  const t=await tracks();
  console.log('       ('+t+')');
});

await step('das Ansichtsmenü hat keine Regler mehr, dafür flexibel/fest je Spalte', async()=>{
  await p.click('#layout-toggle'); await p.waitForSelector('.layout-panel');
  if(await p.$('.layout-panel input[type="range"]')) throw new Error('Regler noch da');
  const modes=await p.$$eval('[data-col-mode]',e=>e.length);
  if(modes!==12) throw new Error('erwartet 12 Knöpfe (6 Spalten x 2), sind '+modes);
  const aktiv=await p.$$eval('[data-col-mode][data-mode="flex"].active',e=>e.length);
  if(aktiv!==6) throw new Error('nicht alle 6 auf flexibel: '+aktiv);
});

await step('auf "fest" umschalten macht die Spur fest', async()=>{
  await p.click('[data-col-mode="notes"][data-mode="fixed"]'); await p.waitForTimeout(350);
  const l=await p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:playLayout')));
  if(l.modes.notes!=='fixed') throw new Error('nicht gespeichert: '+JSON.stringify(l.modes));
  const t=await tracks();
  const width=await w('notes');
  const rem=await p.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).fontSize));
  if(Math.abs(width-l.widths.notes*rem)>3) throw new Error(`Breite ${width}px passt nicht zu ${l.widths.notes} rem`);
  console.log('       ('+t+')');
});

await step('der Bogen lässt sich ebenfalls festnageln', async()=>{
  await p.click('[data-col-mode="sheet"][data-mode="fixed"]'); await p.waitForTimeout(350);
  const l=await p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:playLayout')));
  if(l.modes.sheet!=='fixed') throw new Error('Bogen nicht fest');
  await p.click('[data-col-mode="sheet"][data-mode="flex"]'); await p.waitForTimeout(350);
  const l2=await p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:playLayout')));
  if(l2.modes.sheet!=='flex') throw new Error('Bogen nicht zurück auf flexibel');
});

await step('flexible Spalten teilen sich den Platz und folgen dem Fenster', async()=>{
  await open();
  const vorher=await w('inventory');
  await p.setViewportSize({width:1200,height:950}); await p.waitForTimeout(300);
  const schmaler=await w('inventory');
  await p.setViewportSize({width:1500,height:950}); await p.waitForTimeout(300);
  const wieder=await w('inventory');
  if(!(schmaler<vorher-20)) throw new Error(`flexibel? ${vorher} -> ${schmaler}`);
  if(Math.abs(wieder-vorher)>4) throw new Error(`nicht zurück: ${vorher} -> ${wieder}`);
});

await step('eine feste Spalte bleibt bei kleinerem Fenster gleich breit', async()=>{
  await p.click('#layout-toggle'); await p.waitForSelector('.layout-panel');
  await p.click('[data-col-mode="dice"][data-mode="fixed"]'); await p.waitForTimeout(350);
  const vorher=await w('dice');
  await p.setViewportSize({width:1200,height:950}); await p.waitForTimeout(300);
  const nachher=await w('dice');
  await p.setViewportSize({width:1500,height:950}); await p.waitForTimeout(300);
  if(Math.abs(nachher-vorher)>3) throw new Error(`${vorher} -> ${nachher}`);
});

await step('Breite ziehen stellt die Spalte auf fest', async()=>{
  await open(); await arrange();
  const vorher=await w('notes');
  const box=await p.$eval('.col-resize[data-resize="notes"]',e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+60}});
  await p.mouse.move(box.x,box.y); await p.mouse.down();
  await p.mouse.move(box.x+120,box.y,{steps:10}); await p.mouse.up();
  await p.waitForTimeout(400);
  const nachher=await w('notes');
  if(!(nachher>vorher+50)) throw new Error(`${vorher} -> ${nachher}`);
  const l=await p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:playLayout')));
  if(l.modes.notes!=='fixed') throw new Error('nicht auf fest gestellt: '+JSON.stringify(l.modes));
});

await step('gestapelte Flächen haben einen waagerechten Anfasser', async()=>{
  await open(); await arrange();
  const n=await p.$$eval('.row-resize',e=>e.length);
  if(n!==1) throw new Error('erwartet 1 (Notizen über Werte), sind '+n);
  const d=await p.$eval('.row-resize',e=>({above:e.dataset.rowAbove,below:e.dataset.rowBelow}));
  if(d.above!=='notes'||d.below!=='resources') throw new Error(JSON.stringify(d));
});

await step('die Höhe zweier gestapelter Flächen lässt sich ziehen', async()=>{
  const hoNotes=await h('notes'), hoRes=await h('resources');
  const box=await p.$eval('.row-resize',e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});
  await p.mouse.move(box.x,box.y); await p.mouse.down();
  await p.mouse.move(box.x,box.y+160,{steps:10}); await p.mouse.up();
  await p.waitForTimeout(400);
  const hnNotes=await h('notes'), hnRes=await h('resources');
  if(!(hnNotes>hoNotes+80)) throw new Error(`Notizen ${hoNotes} -> ${hnNotes}`);
  if(!(hnRes<hoRes-80)) throw new Error(`Werte ${hoRes} -> ${hnRes}`);
  if(Math.abs((hnNotes+hnRes)-(hoNotes+hoRes))>12) throw new Error('Gesamthöhe verändert');
  const l=await p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:playLayout')));
  if(!l.rows||!l.rows.notes) throw new Error('nicht gespeichert: '+JSON.stringify(l.rows));
});

await step('die Höhe überlebt einen Neuladen', async()=>{
  const vorher=await h('notes');
  await p.reload(); await p.waitForSelector('.play-col[data-col="notes"]');
  const nachher=await h('notes');
  if(Math.abs(nachher-vorher)>6) throw new Error(`${vorher} -> ${nachher}`);
});

await step('Zurücksetzen stellt alles auf flexibel', async()=>{
  await p.click('#layout-toggle'); await p.waitForSelector('#layout-reset');
  await p.click('#layout-reset'); await p.waitForTimeout(350);
  const l=await p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:playLayout')));
  if(Object.values(l.modes||{}).some(v=>v==='fixed')) throw new Error('noch feste Spalten');
  if(Object.keys(l.rows||{}).length) throw new Error('noch Höhenanteile');
});

await step('kein horizontaler Overflow', async()=>{
  const o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  if(o>2) throw new Error('scrollt um '+o+'px');
});

console.log('\nERRORS ('+errs.length+'):');
errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
