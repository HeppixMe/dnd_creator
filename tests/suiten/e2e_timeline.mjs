import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const CID='tl1';
const CHAR={id:CID,name:'Zeitreisende',className:'fighter',subclass:'',targetLevel:4,
  classes:[{classSlug:'fighter',level:4,subclass:''}],
  abilities:{strength:15,dexterity:14,constitution:14,intelligence:13,wisdom:12,charisma:10},
  race:'human',background:'soldier',skillProficiencies:[],languages:[],inventory:[],
  knownSpellIds:[],notes:[],hp:{current:30,max:36,temp:0},currency:{},conditions:[],asiChoices:{}};
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:1300,height:1000}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+String(e.message).split(String.fromCharCode(10)).slice(0,3).join(' | '));errs.push(l)}};
const open=async()=>{ await p.goto(B); await p.evaluate(c=>{localStorage.clear();localStorage.setItem('dnd:characters',JSON.stringify([c]))},CHAR);
  await p.goto(B+'#/characters/'+CID+'/timeline'); await p.waitForSelector('.timeline'); };
const rows=()=>p.$$eval('.timeline-item .timeline-head',e=>e.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
const char=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:characters'))[0]);

await open();

await step('die Charakterseite verlinkt die Zeitleiste', async()=>{
  await p.goto(B+'#/characters/'+CID); await p.waitForSelector('a[href$="/timeline"]');
  const href=await p.$eval('a[href$="/timeline"]',e=>e.getAttribute('href'));
  if(href!==`#/characters/${CID}/timeline`) throw new Error(href);
  await p.click('a[href$="/timeline"]'); await p.waitForSelector('.timeline');
});

await step('sie zeigt eine Zeile je Stufe mit Klasse und Merkmalen', async()=>{
  const r=await rows();
  if(r.length!==4) throw new Error('erwartet 4 Zeilen, sind '+r.length);
  if(!/Kämpfer 1/.test(r[0])) throw new Error('Zeile 1: '+r[0]);
  if(!/Kampfstil/.test(r[0])) throw new Error('keine Merkmale auf Stufe 1: '+r[0]);
  if(!/Kämpfer 4/.test(r[3])) throw new Error('Zeile 4: '+r[3]);
});

await step('Unterklassen- und Steigerungsstufen sind markiert', async()=>{
  const r=await rows();
  if(!/Unterklasse/.test(r[2])) throw new Error('Stufe 3 ohne Unterklassen-Markierung: '+r[2]);
  if(!/Steigerung/.test(r[3])) throw new Error('Stufe 4 ohne Steigerungs-Markierung: '+r[3]);
});

await step('eine Stufe klappt auf und wieder zu', async()=>{
  await p.click('.timeline-item:nth-child(3) .timeline-head'); await p.waitForTimeout(250);
  if(!await p.$('.timeline-body')) throw new Error('nicht aufgeklappt');
  await p.click('.timeline-item:nth-child(3) .timeline-head'); await p.waitForTimeout(250);
  if(await p.$('.timeline-body')) throw new Error('nicht zugeklappt');
});

await step('die Unterklasse lässt sich in der Zeitleiste wählen', async()=>{
  await p.click('.timeline-item:nth-child(3) .timeline-head'); await p.waitForTimeout(250);
  const sel=await p.$('[data-tl-subclass]');
  if(!sel) throw new Error('keine Unterklassen-Auswahl auf Stufe 3');
  const opts=await p.$$eval('[data-tl-subclass] option',e=>e.map(x=>x.value).filter(Boolean));
  await p.selectOption('[data-tl-subclass]',opts[0]);
  await p.waitForTimeout(350);
  const c=await char();
  if(c.classes[0].subclass!==opts[0]) throw new Error('nicht gespeichert: '+JSON.stringify(c.classes));
  const r=await rows();
  if(!/Unterklasse: /.test(r[2])) throw new Error('Markierung nicht aktualisiert: '+r[2]);
});

await step('eine Attributssteigerung lässt sich verteilen', async()=>{
  await p.click('.timeline-item:nth-child(4) .timeline-head'); await p.waitForTimeout(250);
  if(!await p.$('.timeline-asi')) throw new Error('kein Steigerungs-Feld auf Stufe 4');
  await p.click('[data-asi-plus="strength"]'); await p.waitForTimeout(300);
  await p.click('.timeline-item:nth-child(4) .timeline-head').catch(()=>{});
  await p.waitForTimeout(200);
  let c=await char();
  if(c.asiChoices['fighter:4']?.strength!==1) throw new Error('nicht gespeichert: '+JSON.stringify(c.asiChoices));
  // Zweiter Punkt, dann ist Schluss
  if(!await p.$('.timeline-asi')) { await p.click('.timeline-item:nth-child(4) .timeline-head'); await p.waitForTimeout(250); }
  await p.click('[data-asi-plus="constitution"]'); await p.waitForTimeout(300);
  c=await char();
  const summe=Object.values(c.asiChoices['fighter:4']).reduce((a,x)=>a+x,0);
  if(summe!==2) throw new Error('Summe '+summe);
  const gesperrt=await p.$$eval('[data-asi-plus]',e=>e.every(x=>x.disabled));
  if(!gesperrt) throw new Error('dritter Punkt noch vergebbar');
});

await step('die Steigerung wirkt sich auf die Attributswerte aus', async()=>{
  const s=await p.evaluate(()=>{
    const c=JSON.parse(localStorage.getItem('dnd:characters'))[0];
    return window.DND_SHEET.derive(c).scores;
  });
  // Basis 15 + Mensch +1 + ASI +1 = 17
  if(s.strength!==17) throw new Error('Stärke '+s.strength);
  if(s.constitution!==16) throw new Error('Konstitution '+s.constitution);
});

await step('eine Stufe lässt sich anhängen und wieder entfernen', async()=>{
  await open();
  await p.click('#tl-add'); await p.waitForTimeout(350);
  let r=await rows();
  if(r.length!==5) throw new Error('nach Anhängen '+r.length+' Zeilen');
  let c=await char();
  if(c.targetLevel!==5) throw new Error('Stufe '+c.targetLevel);
  const hpNach=c.hp.max;
  await p.click('#tl-remove'); await p.waitForTimeout(350);
  r=await rows();
  if(r.length!==4) throw new Error('nach Entfernen '+r.length+' Zeilen');
  c=await char();
  if(c.hp.max>=hpNach) throw new Error(`Trefferpunkte nicht zurückgegangen: ${hpNach} -> ${c.hp.max}`);
});

await step('ein Quereinstieg lässt sich auf einer Stufe einrichten', async()=>{
  await open();
  await p.click('#tl-add'); await p.waitForTimeout(400);   // Stufe 5 - klappt direkt auf
  if(!await p.$('[data-tl-class]')){ await p.click('.timeline-item:nth-child(5) .timeline-head'); await p.waitForTimeout(300); }
  const sel=await p.$('[data-tl-class]');
  if(!sel) throw new Error('keine Klassenauswahl');
  const opts=await p.$$eval('[data-tl-class] option',e=>e.map(x=>({v:x.value,t:x.textContent.trim()})));
  const neu=opts.find(o=>/\(neu\)/.test(o.t));
  if(!neu) throw new Error('keine neue Klasse wählbar: '+JSON.stringify(opts.slice(0,5)));
  await p.selectOption('[data-tl-class]',neu.v);
  await p.waitForTimeout(400);
  const c=await char();
  if(c.classes.length!==2) throw new Error('kein Multiclass: '+JSON.stringify(c.classes));
  if(c.classes[0].classSlug!=='fighter') throw new Error('erste Klasse verändert');
  if(c.levelPath.join(',')!=='fighter,fighter,fighter,fighter,'+neu.v) throw new Error('Pfad: '+c.levelPath.join(','));
  const r=await rows();
  if(!/Quereinstieg/.test(r[4])) throw new Error('Stufe 5 nicht als Quereinstieg markiert: '+r[4]);
  console.log('       (Quereinstieg zu '+neu.t.replace(' (neu)','')+')');
});

await step('der Bogen übernimmt den Quereinstieg', async()=>{
  const line=await p.evaluate(()=>{
    const c=JSON.parse(localStorage.getItem('dnd:characters'))[0];
    return window.DND_SHEET.derive(c).classLine;
  });
  if(!/ \/ /.test(line)) throw new Error('Klassenzeile ohne zweite Klasse: '+line);
});

await step('unerfüllte Voraussetzungen werden gemeldet statt still zugelassen', async()=>{
  // Charakter mit schwachen Attributen: fast kein Quereinstieg erlaubt.
  await p.goto(B); await p.evaluate(()=>{
    const c={id:'schwach',name:'Schwächling',className:'fighter',targetLevel:2,
      classes:[{classSlug:'fighter',level:2,subclass:''}],
      abilities:{strength:8,dexterity:8,constitution:8,intelligence:8,wisdom:8,charisma:8},
      race:'human',background:'soldier',skillProficiencies:[],languages:[],inventory:[],
      knownSpellIds:[],notes:[],hp:{current:12,max:12,temp:0},currency:{},conditions:[],asiChoices:{}};
    localStorage.setItem('dnd:characters',JSON.stringify([c]));
  });
  await p.goto(B+'#/characters/schwach/timeline'); await p.waitForSelector('.timeline');
  await p.click('.timeline-item:nth-child(2) .timeline-head'); await p.waitForTimeout(250);
  const opts=await p.$$eval('[data-tl-class] option',e=>e.map(x=>x.textContent.trim()));
  const neue=opts.filter(t=>/\(neu\)/.test(t));
  if(neue.length) throw new Error('trotz Werten von 9 wählbar: '+neue.join(', '));
});

await step('ein alter Charakter ohne Stufenpfad funktioniert', async()=>{
  await p.goto(B); await p.evaluate(()=>{
    const c={id:'alt',name:'Altgedient',className:'rogue',subclass:'',targetLevel:3,
      abilities:{strength:10,dexterity:16,constitution:12,intelligence:12,wisdom:10,charisma:14},
      race:'human',background:'soldier',skillProficiencies:[],languages:[],inventory:[],
      knownSpellIds:[],notes:[],hp:{current:20,max:20,temp:0},currency:{},conditions:[]};
    localStorage.setItem('dnd:characters',JSON.stringify([c]));
  });
  await p.goto(B+'#/characters/alt/timeline'); await p.waitForSelector('.timeline');
  const r=await rows();
  if(r.length!==3) throw new Error(r.length+' Zeilen');
  if(!/Schurke 1/.test(r[0])) throw new Error(r[0]);
});

await step('kein horizontaler Overflow, auch mobil', async()=>{
  let o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  if(o>2) throw new Error('Desktop scrollt um '+o+'px');
  await p.setViewportSize({width:390,height:844}); await p.waitForTimeout(300);
  await p.click('.timeline-item:nth-child(2) .timeline-head').catch(()=>{});
  await p.waitForTimeout(250);
  o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  if(o>2) throw new Error('Mobil scrollt um '+o+'px');
  await p.setViewportSize({width:1300,height:1000});
});

console.log('\nERRORS ('+errs.length+'):');
errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
