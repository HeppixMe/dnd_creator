import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const CID='ui2-char';
const CHAR={id:CID,name:'Testheldin',className:'fighter',subclass:'',targetLevel:3,
  abilities:{strength:15,dexterity:14,constitution:13,intelligence:12,wisdom:10,charisma:8},
  race:'human',background:'soldier',skillProficiencies:['athletics'],languages:['Gemeinsprache'],
  inventory:[],knownSpellIds:[],notes:[],hp:{current:20,max:28,temp:0},
  currency:{cp:5,sp:4,ep:0,gp:27,pp:1},conditions:[]};
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:1500,height:950}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+e.message.split('\n')[0]);errs.push(l)}};

await p.goto(B);
await p.evaluate((c)=>{localStorage.clear();localStorage.setItem('dnd:characters',JSON.stringify([c]))},CHAR);

// ---------- Umbenennung ----------
await step('Topbar heißt Nachschlagen, kein Kompendium und kein Gruppe-Reiter', async()=>{
  await p.goto(B+'#/'); await p.waitForSelector('#nav-links a');
  const t=await p.textContent('#nav-links');
  if(/Kompendium/.test(t)) throw new Error('Kompendium steht noch da: '+t);
  if(!/Nachschlagen/.test(t)) throw new Error('Nachschlagen fehlt: '+t);
  if(/Gruppe/.test(t)) throw new Error('Gruppe-Reiter steht noch in der Topbar: '+t);
});
await step('die Nachschlagen-Seite selbst trägt die neue Überschrift', async()=>{
  await p.goto(B+'#/compendium'); await p.waitForSelector('.page h1');
  const h=await p.textContent('.page h1');
  if(h.trim()!=='Nachschlagen') throw new Error('h1='+h);
});

// ---------- Erweitert-Knopf ----------
await step('Dashboard hat einen Erweitert-Knopf zur Gruppenansicht', async()=>{
  await p.goto(B+'#/'); await p.waitForSelector('.dashboard-more');
  const href=await p.$eval('.dashboard-more a',e=>e.getAttribute('href'));
  if(href!=='#/party') throw new Error('href='+href);
  await p.click('.dashboard-more a');
  await p.waitForSelector('.party-table');
  const h=await p.textContent('.page h1');
  if(!/Gruppe/.test(h)) throw new Error('h1='+h);
});
await step('von der Gruppenansicht führt ein Weg zurück', async()=>{
  await p.click('.page a.linklike');
  await p.waitForSelector('.card-grid');
});

// ---------- Nachschlagen-Spalte: Filter listet sofort ----------
await p.goto(B+'#/characters/'+CID+'/play');
await p.waitForSelector('#play-lookup');
await step('ohne Filter und ohne Suche bleibt es beim Hinweis', async()=>{
  const n=await p.$$eval('#play-lookup .lookup-hit',e=>e.length);
  if(n!==0) throw new Error('unerwartet '+n+' Treffer');
  if(!await p.$('#play-lookup .hint')) throw new Error('Hinweis fehlt');
});
await step('Klick auf einen Filter zeigt sofort eine Liste', async()=>{
  await p.click('#play-lookup [data-lookup-cat="races"]');
  await p.waitForTimeout(200);
  const names=await p.$$eval('#play-lookup .lookup-hit strong',e=>e.map(x=>x.textContent.trim()));
  if(names.length<5) throw new Error('nur '+names.length+' Einträge');
  const sorted=[...names].sort((a,b)=>a.localeCompare(b,'de'));
  if(JSON.stringify(names)!==JSON.stringify(sorted)) throw new Error('nicht alphabetisch');
});
await step('auch Regeln und Unterklassen lassen sich so durchblättern', async()=>{
  for(const cat of ['rules','subclass','spells','items']){
    await p.click(`#play-lookup [data-lookup-cat="${cat}"]`); await p.waitForTimeout(150);
    const n=await p.$$eval('#play-lookup .lookup-hit',e=>e.length);
    if(n===0) throw new Error(cat+': leer');
  }
});
await step('eine lange Liste wird gedeckelt und sagt das auch', async()=>{
  await p.click('#play-lookup [data-lookup-cat="spells"]'); await p.waitForTimeout(200);
  const n=await p.$$eval('#play-lookup .lookup-hit',e=>e.length);
  if(n>60) throw new Error('nicht gedeckelt: '+n);
  const t=await p.textContent('#play-lookup');
  if(!/weitere/.test(t)) throw new Error('kein Hinweis auf weitere Einträge');
});
await step('ein Listeneintrag öffnet die Detailansicht', async()=>{
  await p.click('#play-lookup [data-lookup-cat="races"]'); await p.waitForTimeout(200);
  await p.click('#play-lookup .lookup-hit');
  await p.waitForSelector('#play-lookup .lookup-detail');
  await p.click('#lookup-back');
  await p.waitForSelector('#play-lookup .lookup-hit');
});
await step('Suchen funktioniert weiterhin', async()=>{
  await p.click('#play-lookup [data-lookup-cat="all"]'); await p.waitForTimeout(150);
  await p.fill('#lookup-search','Feuerball'); await p.waitForTimeout(300);
  const t=await p.textContent('#play-lookup');
  if(!/Feuerball/.test(t)) throw new Error('kein Treffer für Feuerball');
  await p.fill('#lookup-search',''); await p.waitForTimeout(200);
});

// ---------- Breite ziehen ----------
await step('im Anpassen-Modus erscheinen Breiten-Anfasser', async()=>{
  await p.click('#layout-toggle'); await p.waitForSelector('#layout-arrange');
  await p.click('#layout-arrange'); await p.waitForTimeout(300);
  // Seit dem Umbau auf flexibel/fest hat auch der Bogen eine einstellbare
  // Breite - also ein Anfasser je sichtbarer Spalte.
  const n=await p.$$eval('.col-resize',e=>e.length);
  if(n!==6) throw new Error('erwartet 6 Anfasser (je Spalte einer), sind '+n);
});
await step('ohne Anpassen-Modus gibt es keine Anfasser', async()=>{
  await p.click('#layout-arrange'); await p.waitForTimeout(300);
  if(await p.$('.col-resize')) throw new Error('Anfasser noch da');
  await p.click('#layout-arrange'); await p.waitForTimeout(300);
});
await step('Ziehen macht die Spalte breiter und speichert das', async()=>{
  const before=await p.$eval('.play-col[data-col="notes"]',e=>e.getBoundingClientRect().width);
  const h=await p.$('.col-resize[data-resize="notes"]');
  const r=await h.boundingBox();
  await p.mouse.move(r.x+r.width/2, r.y+40);
  await p.mouse.down();
  await p.mouse.move(r.x+r.width/2+120, r.y+40, {steps:12});
  await p.mouse.up();
  await p.waitForTimeout(400);
  const after=await p.$eval('.play-col[data-col="notes"]',e=>e.getBoundingClientRect().width);
  if(!(after>before+40)) throw new Error(`nicht breiter geworden: ${Math.round(before)} -> ${Math.round(after)}`);
  const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:playLayout')).widths.notes);
  if(!(saved>18)) throw new Error('nicht gespeichert: '+saved);
});
await step('die Breite überlebt einen Neuladen', async()=>{
  const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:playLayout')).widths.notes);
  await p.reload(); await p.waitForSelector('.play-col[data-col="notes"]');
  const again=await p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:playLayout')).widths.notes);
  if(again!==saved) throw new Error(saved+' -> '+again);
});
await step('Ziehen wird an der Obergrenze gestoppt', async()=>{
  await p.click('#layout-toggle'); await p.waitForSelector('#layout-arrange');
  await p.click('#layout-arrange'); await p.waitForTimeout(300);
  const h=await p.$('.col-resize[data-resize="dice"]');
  const r=await h.boundingBox();
  await p.mouse.move(r.x+r.width/2, r.y+40);
  await p.mouse.down();
  await p.mouse.move(r.x+900, r.y+40, {steps:10});
  await p.mouse.up();
  await p.waitForTimeout(400);
  const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:playLayout')).widths.dice);
  const max=await p.evaluate(()=>36);   // PLAY_COLUMNS: dice max
  if(saved!==max) throw new Error(`max ist ${max}, gespeichert `+saved);
});
await step('Verschieben per Griff geht weiterhin', async()=>{
  const order=()=>p.$$eval('.play-col',els=>els.filter(e=>e.style.display!=='none')
    .map(e=>[e.dataset.col,e.getBoundingClientRect().x]).sort((a,b)=>a[1]-b[1]).map(a=>a[0]));
  const before=await order();
  const g=await p.$('[data-grip="dice"]'); const gr=await g.boundingBox();
  const target=await p.$('.play-col[data-col="notes"]'); const tr=await target.boundingBox();
  await p.mouse.move(gr.x+gr.width/2, gr.y+gr.height/2);
  await p.mouse.down();
  await p.mouse.move(tr.x+8, tr.y+tr.height/2, {steps:12});
  await p.mouse.up();
  await p.waitForTimeout(400);
  const after=await order();
  if(JSON.stringify(before)===JSON.stringify(after)) throw new Error('Reihenfolge unverändert: '+after.join(','));
  if(after[0]!=='dice') throw new Error('dice sollte ganz links sein: '+after.join(','));
});
await step('kein horizontaler Overflow', async()=>{
  const o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  if(o>2) throw new Error('scrollt um '+o+'px');
});

console.log('\nERRORS ('+errs.length+'):');
errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
