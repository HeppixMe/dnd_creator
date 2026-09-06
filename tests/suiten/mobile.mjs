import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
const errs=[]; p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text());});
const step=async(l,f)=>{try{await f();console.log('  ok   '+l);}catch(e){console.log('  FAIL '+l+' :: '+e.message.split('\n')[0]);errs.push(l+': '+e.message);}};

await p.goto(B); await p.waitForTimeout(600);
await step('create character quickly', async()=>{
  await p.goto(B+'#/characters/new');
  await p.evaluate(()=>localStorage.removeItem('dnd:wizardDraft'));
  await p.reload(); await p.waitForSelector('.start-grid');
  await p.click('.start-grid section:nth-child(1) .picker-choose');
  await p.click('.start-grid section:nth-child(2) .picker-choose');
  await p.click('#w-auto');
  await p.waitForSelector('.sheet-pages',{timeout:30000});
});
await step('play screen shows tab bar, not 3 columns', async()=>{
  await p.click('a[href$="/play"]'); await p.waitForSelector('.play-layout');
  const barVisible=await p.isVisible('.play-tabbar');
  if(!barVisible) throw new Error('tab bar hidden on mobile');
  const vis=await p.$$eval('.play-col',ns=>ns.filter(n=>getComputedStyle(n).display!=='none').map(n=>n.dataset.col));
  if(vis.length!==1) throw new Error('expected 1 visible column, got '+JSON.stringify(vis));
});
await step('switch to notes tab', async()=>{
  await p.click('[data-mtab="notes"]'); await p.waitForTimeout(300);
  const vis=await p.$$eval('.play-col',ns=>ns.filter(n=>getComputedStyle(n).display!=='none').map(n=>n.dataset.col));
  if(vis[0]!=='notes') throw new Error('visible='+JSON.stringify(vis));
});
await step('drawing canvas accepts strokes', async()=>{
  await p.click('[data-ntab="draw"]'); await p.waitForSelector('#draw-canvas');
  const before=await p.$eval('#draw-canvas',c=>c.toDataURL().length);
  const box=await p.$eval('#draw-canvas',c=>{const r=c.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height};});
  await p.mouse.move(box.x+30,box.y+40); await p.mouse.down();
  for(let i=0;i<12;i++){ await p.mouse.move(box.x+30+i*12, box.y+40+Math.sin(i)*25); }
  await p.mouse.up(); await p.waitForTimeout(250);
  const after=await p.$eval('#draw-canvas',c=>c.toDataURL().length);
  if(after===before) throw new Error('canvas unchanged after drawing');
});
await step('save drawing as note', async()=>{
  p.once('dialog',d=>d.accept('Mobile Skizze'));
  await p.click('#dr-save'); await p.waitForTimeout(500);
  if(!(await p.textContent('.play-notes')).includes('Mobile Skizze')) throw new Error('drawing note not listed');
  if(!(await p.$('.note-drawing'))) throw new Error('no drawing img');
});
await step('dice tab', async()=>{
  await p.click('[data-mtab="dice"]'); await p.waitForTimeout(250);
  await p.click('.die-slot[data-die="20"]');
  await p.waitForFunction(() => /\d/.test(document.querySelector('#dice-sum')?.textContent || ''), null, { timeout: 8000 });
  const v=await p.textContent('#dice-sum'); if(!/\d/.test(v)) throw new Error('sum='+v);
});
await step('no horizontal overflow', async()=>{
  const o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  if(o>2) throw new Error('page scrolls horizontally by '+o+'px');
});
await p.click('[data-mtab="sheet"]'); await p.waitForTimeout(1200);
await p.screenshot({path:'shot_mobile_play.png'});
await p.click('[data-mtab="notes"]'); await p.click('[data-ntab="draw"]'); await p.waitForTimeout(400);
await p.screenshot({path:'shot_mobile_draw.png'});
console.log('\nERRORS ('+errs.length+'):'); errs.forEach(e=>console.log('  '+e));
await b.close(); process.exit(errs.length?1:0);
