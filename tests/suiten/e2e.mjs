import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch(BROWSER);
const p=await b.newPage({viewport:{width:1400,height:950}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE: '+m.text()); });

const step=async(label,fn)=>{ try{ await fn(); console.log('  ok   '+label);}catch(e){ console.log('  FAIL '+label+' :: '+e.message.split('\n')[0]); errs.push('STEP '+label+': '+e.message.split('\n')[0]); } };

await p.goto(B); await p.waitForTimeout(700);

// ---------- AUTO PATH ----------
await step('open wizard', async()=>{ await p.click('a[href="#/characters/new"]'); await p.waitForSelector('.start-grid',{timeout:5000}); });
await step('start screen shows ONLY class + race', async()=>{
  const heads=await p.$$eval('.start-grid section h2',n=>n.map(x=>x.textContent.trim()));
  if(JSON.stringify(heads)!==JSON.stringify(['Klasse','Volk'])) throw new Error('headings='+JSON.stringify(heads));
  const btns=await p.$$eval('.start-nav button',n=>n.map(x=>x.textContent.trim()));
  if(btns.length!==2) throw new Error('expected 2 buttons, got '+JSON.stringify(btns));
});
await step('detail panel follows the selection (no separate info button)', async()=>{
  if (await p.$('.picker-info')) throw new Error('the old info button is still rendered');
  await p.click('.start-grid section:nth-child(1) .picker-choose');
  await p.waitForTimeout(250);
  const t=await p.textContent('.start-grid section:nth-child(1) .book-page');
  if(!t || /Wähle links einen Eintrag/.test(t)) throw new Error('detail did not follow the selection');
});
await step('pick class + race', async()=>{
  await p.click('.start-grid section:nth-child(1) .picker-choose');
  await p.click('.start-grid section:nth-child(2) .picker-choose');
  await p.waitForTimeout(200);
});
await step('auto-create -> character detail with PDF', async()=>{
  await p.click('#w-auto');
  await p.waitForSelector('.sheet-pages',{timeout:25000});
});
const autoUrl=p.url();
console.log('    auto character:',autoUrl.split('#')[1]);

// ---------- MANUAL PATH ----------
await p.goto(B+'#/characters/new'); await p.waitForTimeout(600);
await step('reset draft & pick again', async()=>{
  await p.evaluate(()=>localStorage.removeItem('dnd:wizardDraft'));
  await p.reload(); await p.waitForSelector('.start-grid');
  // choose Paladin (from the SRD extras) to exercise the new data
  const idx=await p.$$eval('.start-grid section:nth-child(1) .picker-name',ns=>ns.findIndex(n=>n.textContent.trim()==='Paladin'));
  if(idx<0) throw new Error('Paladin not listed');
  await p.click(`.start-grid section:nth-child(1) .picker-item:nth-child(${idx+1}) .picker-choose`);
  await p.click('.start-grid section:nth-child(2) .picker-choose');
  // Stufe 2: der Paladin ist Halbzauberer und bekommt seinen ersten Zauber
  // erst dort - auf Stufe 1 gaebe es (zu Recht) keinen Zauber-Schritt.
  await p.click('#w-lvl-plus'); await p.waitForTimeout(200);
});
await step('continue into step flow', async()=>{ await p.click('#w-continue'); await p.waitForSelector('.wizard-progress',{timeout:5000}); });

const seen=[];
for(let i=0;i<14;i++){
  const title=await p.textContent('.wizard-head .ornate');
  seen.push(title.trim());
  if(title.includes('Übersicht')) break;
  // Die Zauberschirme lassen erst weiter, wenn die Zahl der Stufe erfuellt
  // ist - "Optimal waehlen" fuellt sie.
  if(title.includes('Zauber')){ const o=await p.$('#w-optimize'); if(o){ await o.click(); await p.waitForTimeout(350); } }
  const nxt=await p.$('#w-next');
  if(!nxt) break;
  await nxt.click(); await p.waitForTimeout(350);
}
console.log('    steps visited:',seen.join(' → '));
await step('reached review step', async()=>{ if(!seen[seen.length-1].includes('Übersicht')) throw new Error('last='+seen[seen.length-1]); });
await step('all expected steps present', async()=>{
  for(const s of ['Unterklasse','Attribute','Hintergrund','Fertigkeiten','Sprachen','Ausrüstung','Zauber','Aussehen','Persönlichkeit'])
    if(!seen.some(x=>x.includes(s))) throw new Error('missing step: '+s);
});
await step('set level + finish', async()=>{
  await p.fill('#f-level','7');
  await p.$eval('#f-level',e=>e.dispatchEvent(new Event('input',{bubbles:true})));
  await p.click('#w-finish');
  await p.waitForTimeout(600);
  if(await p.$('#w-err') && (await p.textContent('#w-err')).trim()){ /* name missing -> expected */ }
});
await step('name required guard, then finish', async()=>{
  if(p.url().includes('/characters/')&&!p.url().includes('new')) return;
  // Zurueck bis zum Schritt mit dem Namensfeld - zwischen ihm und der
  // Uebersicht liegt seit v1.6.9 der Persoenlichkeitsschritt.
  for(let i=0;i<4 && !(await p.$('#f-name'));i++){
    const back=await p.$('#w-back'); if(!back) break;
    await back.click(); await p.waitForTimeout(300);
  }
  await p.fill('#f-name','Sylvaris Eichenherz');
  for(let i=0;i<4 && !(await p.$('#w-finish'));i++){
    const nxt=await p.$('#w-next'); if(!nxt) break;
    await nxt.click(); await p.waitForTimeout(350);
  }
  await p.click('#w-finish'); await p.waitForTimeout(600);
});
await step('manual character sheet renders', async()=>{ await p.waitForSelector('.sheet-pages',{timeout:25000}); });

// ---------- PLAY SCREEN ----------
await step('play screen columns', async()=>{
  await p.click('a[href$="/play"]');
  await p.waitForSelector('.play-layout',{timeout:8000});
  const cols=await p.$$eval('.play-col',n=>n.map(x=>x.dataset.col));
  const want=['notes','sheet','resources','inventory','lookup','dice'];
  if(JSON.stringify(cols)!==JSON.stringify(want)) throw new Error('cols='+JSON.stringify(cols));
  // Standard: "Werte" liegt unter den Notizen, teilt sich also deren Spur.
  // Deshalb nach Spalte UND Zeile pruefen statt auf streng steigendes x.
  const pos=await p.$$eval('.play-col',ns=>ns.map(n=>{const r=n.getBoundingClientRect();return {k:n.dataset.col,x:Math.round(r.x),y:Math.round(r.y)};}));
  const visual=[...pos].sort((a,b)=>(a.x-b.x)||(a.y-b.y)).map(e=>e.k);
  const wantVisual=['notes','resources','sheet','inventory','lookup','dice'];
  if(JSON.stringify(visual)!==JSON.stringify(wantVisual)) throw new Error('visual order wrong: '+JSON.stringify(visual));
  const notes=pos.find(e=>e.k==='notes'), res=pos.find(e=>e.k==='resources');
  if(notes.x!==res.x) throw new Error('Werte should share the Notizen column');
  if(!(res.y>notes.y)) throw new Error('Werte should sit below Notizen');
});
await step('sheet embedded in centre', async()=>{
  try { await p.waitForSelector('.play-sheet-col .sheet-pages',{timeout:25000}); }
  catch(e){
    const inner = await p.$eval('#play-sheet', el=>el.innerHTML).catch(()=>'(no #play-sheet)');
    const anywhere = await p.$$eval('.sheet-pages', els=>els.length);
    throw new Error(`no embed in the sheet column (elsewhere: ${anywhere}); #play-sheet = ${inner.slice(0,160)}`);
  }
});
await step('dice roll works', async()=>{
  // Auf den Verlaufseintrag warten statt auf eine feste Zeit: der Wuerfel
  // rollt seit der Schwung-Uebernahme unterschiedlich lange aus.
  await p.click('.die-slot[data-die="20"]');
  await p.waitForFunction(()=>document.querySelectorAll('#dice-history li').length>0,{timeout:20000});
  await p.waitForTimeout(400);
  const v=await p.textContent('#dice-sum');
  if(!/d20:\s*\d+/.test(v)) throw new Error('sum='+v.replace(/\s+/g,' '));
});
await step('HP damage/heal', async()=>{
  const before=await p.textContent('.hp-display');
  await p.click('#hp-minus'); await p.waitForTimeout(400);
  const after=await p.textContent('.hp-display');
  if(before===after) throw new Error('hp unchanged '+before);
});
await step('note saves', async()=>{
  await p.click('.play-notes [data-ntab="text"]'); await p.waitForTimeout(200);
  await p.fill('.play-notes input[name=title]','Testnotiz');
  await p.fill('.play-notes textarea[name=body]','**wichtig**');
  await p.click('.play-notes button[type=submit]'); await p.waitForTimeout(400);
  if(!(await p.textContent('.play-notes')).includes('Testnotiz')) throw new Error('note not listed');
});

// ---------- SETTINGS / COMPENDIUM / DM ----------
await step('no theme picker in settings', async()=>{
  await p.goto(B+'#/settings'); await p.waitForTimeout(500);
  if(await p.$('.theme-grid')) throw new Error('theme grid still present');
  const body=await p.textContent('.page');
  if(/Farbschema|Theme/i.test(body)) throw new Error('theme text still present');
});
await step('compendium still works', async()=>{
  await p.goto(B+'#/compendium/spells'); await p.waitForTimeout(700);
  await p.click('.compendium-card a'); await p.waitForTimeout(400);
});
await step('the DM area is gone (player-only tool)', async()=>{
  await p.goto(B+'#/dm'); await p.waitForTimeout(400);
  const t=await p.textContent('main');
  if(!/nicht gefunden/i.test(t)) throw new Error('#/dm still renders something: '+t.slice(0,120));
  const nav=await p.$$eval('.navbar-links a',n=>n.map(x=>x.textContent.trim()));
  if(nav.some(x=>/DM/i.test(x))) throw new Error('DM link still in the navbar: '+nav.join(','));
});
await step('party view', async()=>{ await p.goto(B+'#/party'); await p.waitForTimeout(500);
  if(!(await p.$('.party-table'))) throw new Error('no table'); });

await p.goto(B+'#/'); await p.waitForTimeout(400);
await p.screenshot({path:'shot_dashboard.png'});
await p.goto(B+'#/characters/new'); await p.waitForTimeout(700);
await p.screenshot({path:'shot_wizard.png'});

console.log('\nERRORS ('+errs.length+'):');
for(const e of errs) console.log('  '+e);
await b.close();
process.exit(errs.length?1:0);
