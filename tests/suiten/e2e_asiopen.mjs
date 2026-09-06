import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const CID='ao1';
const CHAR={id:CID,name:'Offenherz',className:'fighter',subclass:'champion',targetLevel:3,
  classes:[{classSlug:'fighter',level:3,subclass:'champion'}],
  abilities:{strength:15,dexterity:14,constitution:13,intelligence:12,wisdom:10,charisma:8},
  race:'human',background:'soldier',skillProficiencies:[],languages:[],inventory:[],
  knownSpellIds:[],notes:[],hp:{current:28,max:28,temp:0},currency:{},conditions:[],
  asiChoices:{},featChoices:{}};
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:1400,height:1000}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+String(e.message).split('\n').slice(0,3).join(' | '));errs.push(l)}};
const load=async()=>{await p.goto(B);
  await p.evaluate(c=>{localStorage.clear();localStorage.setItem('dnd:characters',JSON.stringify([c]))},CHAR);};
const char=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:characters'))[0]);

await load();

await step('auf Stufe 3 ist nichts offen', async()=>{
  await p.goto(B+'#/characters/'+CID); await p.waitForSelector('.ability-grid');
  if(await p.$('.asi-open')) throw new Error('Hinweis erscheint zu früh');
});

await step('der Stufenregler auf 8 meldet drei offene Steigerungen', async()=>{
  await p.evaluate(()=>{const r=document.querySelector('#level-range');r.value='8';
    r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}));});
  await p.waitForTimeout(1200);
  await p.waitForSelector('.asi-open',{timeout:10000});
  const t=await p.textContent('.asi-open');
  if(!/3 Steigerungen sind noch offen/.test(t)) throw new Error(t.replace(/\s+/g,' ').slice(0,160));
  if(!/Kämpfer 4/.test(t)) throw new Error('Slots nicht benannt: '+t.replace(/\s+/g,' ').slice(0,200));
});

await step('der Hinweis führt in die Zeitleiste', async()=>{
  await p.click('.asi-open a.button');
  await p.waitForSelector('.timeline');
});

await step('dort lässt sich die Steigerung vergeben und sie wirkt im Bogen', async()=>{
  await p.click('.timeline-item:nth-child(4) .timeline-head');
  await p.waitForSelector('.timeline-asi');
  await p.click('[data-asi-plus="strength"]'); await p.waitForTimeout(300);
  await p.click('[data-asi-plus="strength"]'); await p.waitForTimeout(300);
  const c=await char();
  if(c.asiChoices['fighter:4']?.strength!==2) throw new Error(JSON.stringify(c.asiChoices));
  const str=await p.evaluate(()=>window.DND_SHEET.derive(JSON.parse(localStorage.getItem('dnd:characters'))[0]).scores.strength);
  if(str!==18) throw new Error('Stärke '+str+', erwartet 18');
});

await step('die Zeitleiste bietet stattdessen ein Talent an', async()=>{
  await p.waitForSelector(`[name="tl-mode-fighter:6"], .timeline-item`);
  await p.click('.timeline-item:nth-child(6) .timeline-head');
  await p.waitForSelector('.timeline-asi');
  const modes=await p.$$eval('.timeline-asi .asi-mode-row label',e=>e.map(x=>x.textContent.trim()));
  if(!modes.some(m=>/Talent/.test(m))) throw new Error('keine Talent-Option: '+modes.join(' | '));
  await p.click('[name="tl-mode-fighter:6"][value="feat"]'); await p.waitForTimeout(400);
  await p.selectOption('[data-feat-choose="fighter:6"]','tough'); await p.waitForTimeout(400);
  const c=await char();
  if(c.featChoices['fighter:6']?.slug!=='tough') throw new Error(JSON.stringify(c.featChoices));
});

await step('das Talent steht danach in der Zeile und auf der Charakterseite', async()=>{
  const zeile=await p.textContent('.timeline-item:nth-child(6)');
  if(!/Robust/.test(zeile)) throw new Error('Zeile: '+zeile.replace(/\s+/g,' ').slice(0,160));
  await p.goto(B+'#/characters/'+CID); await p.waitForSelector('.ability-grid');
  const t=await p.textContent('.feat-summary');
  if(!/Robust/.test(t)) throw new Error('Übersicht: '+t);
});

await step('nach beiden Wahlen ist nur noch eine Steigerung offen', async()=>{
  const t=await p.textContent('.asi-open');
  if(!/1 Steigerung ist noch offen/.test(t)) throw new Error(t.replace(/\s+/g,' ').slice(0,160));
});

await step('der geführte Stufenaufstieg bietet Talente an', async()=>{
  await p.goto(B+'#/characters/'+CID+'/play'); await p.waitForSelector('#levelup');
  await p.evaluate(()=>{const c=JSON.parse(localStorage.getItem('dnd:characters'))[0];
    c.classes=[{classSlug:'fighter',level:11,subclass:'champion'}];c.targetLevel=11;
    localStorage.setItem('dnd:characters',JSON.stringify([c]));});
  await p.reload(); await p.waitForSelector('#levelup');
  await p.click('#levelup'); await p.waitForSelector('.lu-asi');
  const modes=await p.$$eval('.lu-asi .asi-mode-row label',e=>e.map(x=>x.textContent.trim()));
  if(!modes.some(m=>/Talent/.test(m))) throw new Error('keine Talent-Option: '+modes.join(' | '));
  await p.click('[name="lu-asi-mode"][value="feat"]'); await p.waitForTimeout(400);
  await p.selectOption('[data-feat-choose="fighter:12"]','alert'); await p.waitForTimeout(400);
  await p.click('#lu-apply'); await p.waitForTimeout(900);
  const c=await char();
  if(c.featChoices['fighter:12']?.slug!=='alert') throw new Error('nicht übernommen: '+JSON.stringify(c.featChoices));
  if(c.targetLevel!==12) throw new Error('Stufe '+c.targetLevel);
});

await step('kein horizontaler Overflow, auch mobil', async()=>{
  await p.setViewportSize({width:390,height:844});
  for(const url of ['#/characters/'+CID,'#/characters/'+CID+'/timeline']){
    await p.goto(B+url); await p.waitForTimeout(900);
    const o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
    if(o>2) throw new Error(url+' überläuft um '+o+'px');
  }
  await p.setViewportSize({width:1400,height:1000});
});

console.log('\nERRORS ('+errs.length+'):'); errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
