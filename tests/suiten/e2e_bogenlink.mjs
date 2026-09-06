import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:1600,height:1000}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+String(e.message).split('\n').slice(0,3).join(' | '));errs.push(l)}};

await p.goto(B,{waitUntil:'load'}); await p.waitForTimeout(300);
await p.evaluate(()=>{ localStorage.clear();
  window.DND_STORE.upsert(window.DND_STORE.KEYS.characters,{ id:'linktest', name:'Linkprobe', race:'elf-high',
    classes:[{classSlug:'wizard',subclass:'',level:5}],
    abilities:{str:10,dex:14,con:13,int:16,wis:11,cha:9},
    hp:{max:27,current:27,temp:0},
    inventory:[{id:'i1',itemSlug:'srd-weapon-quarterstaff',name:'Kampfstab',quantity:1,equipped:true}],
    knownSpellIds:['srd-fireball','srd-mage-armor'], currency:{gp:10} });
});
const warteAufBogen=()=>p.waitForFunction(()=>[...document.querySelectorAll('.sheet-pages input')].some(i=>(i.name||i.id)==='GP'),{timeout:40000});
const feld=(name)=>p.evaluate((n)=>{const e=[...document.querySelectorAll('.sheet-pages input, .sheet-pages textarea')].find(i=>(i.name||i.id)===n);return e?e.value:null;},name);

await step('der unbewaffnete Angriff steht in der Waffenliste', async()=>{
  await p.goto(B+'#/characters/linktest',{waitUntil:'load'});
  await warteAufBogen();
  const namen=[];
  for(let i=1;i<=6;i++){ const v=await feld(`NAME - WEAPON ${i}`); if(v) namen.push(v); }
  if(!namen.includes('Unbewaffneter Angriff')) throw new Error('fehlt: '+JSON.stringify(namen));
  const idx=namen.indexOf('Unbewaffneter Angriff')+1;
  const sch=await feld(`DAMAGE/TYPE - WEAPON ${idx}`);
  if(!/Wucht/.test(sch||'')) throw new Error('Schadensart: '+sch);
});

await step('er nutzt beim Mönch den Kampfkunstwürfel', async()=>{
  const r=await p.evaluate(()=>{
    const u=(lvl)=>window.DND_RULES.unarmedStrike({classes:[{classSlug:'monk',level:lvl}]},{strength:1,dexterity:3,pb:3});
    return { m1:u(1).damage, m5:u(5).damage, m11:u(11).damage, m17:u(17).damage,
      kein:window.DND_RULES.unarmedStrike({classes:[{classSlug:'fighter',level:5}]},{strength:3,dexterity:1,pb:3}) };
  });
  if(r.m1!=='1W4 Wucht +3'||r.m5!=='1W6 Wucht +3'||r.m11!=='1W8 Wucht +3'||r.m17!=='1W10 Wucht +3')
    throw new Error(JSON.stringify(r));
  if(r.kein.damage!=='1 Wucht +3') throw new Error('Nicht-Mönch: '+r.kein.damage);
  if(r.kein.attackBonus!==6) throw new Error('Angriffsbonus: '+r.kein.attackBonus);
});

await step('ein Klick im Bogen bietet den Weg ins Nachschlagen an', async()=>{
  await p.evaluate(()=>{
    const e=[...document.querySelectorAll('.sheet-pages input')].find(i=>(i.name||i.id)==='NAME - WEAPON 1');
    e.click();
  });
  await p.waitForSelector('#sheet-lookup-link a',{timeout:5000});
  const t=await p.locator('#sheet-lookup-link').innerText();
  if(!/Kampfstab/.test(t)) throw new Error('Verweis zeigt: '+t);
  const href=await p.locator('#sheet-lookup-link a').getAttribute('href');
  if(!/#\/compendium\/items\//.test(href||'')) throw new Error('Ziel: '+href);
});

await step('der Verweis führt tatsächlich auf die Seite', async()=>{
  await p.locator('#sheet-lookup-link a').click();
  await p.waitForTimeout(500);
  const h1=await p.locator('h1').first().innerText();
  if(!/Kampfstab/.test(h1)) throw new Error('gelandet bei: '+h1);
});

await step('auf der Spielfläche springt die Nachschlagen-Spalte mit', async()=>{
  await p.goto(B+'#/characters/linktest/play',{waitUntil:'load'});
  await warteAufBogen();
  await p.evaluate(()=>{
    const e=[...document.querySelectorAll('.sheet-pages input')]
      .find(i=>/^SPELL NAME/.test(i.name||'') && i.value);
    if(!e) throw new Error('kein befülltes Zauberfeld');
    e.click();
  });
  await p.waitForSelector('#play-lookup .lookup-detail',{timeout:5000});
  const t=await p.locator('#play-lookup .lookup-detail').innerText();
  if(!/Zauberrüstung|Feuerball|Magierrüstung/.test(t)) throw new Error('Spalte zeigt: '+t.slice(0,120));
});

await step('ein Klick auf ein leeres Feld ändert nichts', async()=>{
  const vorher=await p.locator('#play-lookup').innerText();
  await p.evaluate(()=>{
    const e=[...document.querySelectorAll('.sheet-pages input')].find(i=>(i.name||i.id)==='NAME - WEAPON 6');
    if(e) e.click();
  });
  await p.waitForTimeout(400);
  const nachher=await p.locator('#play-lookup').innerText();
  if(vorher!==nachher) throw new Error('Spalte hat sich verändert');
});

await step('Völker listen ihre Merkmale mit Beschreibung', async()=>{
  await p.goto(B+'#/compendium/races/elf-high',{waitUntil:'load'}); await p.waitForTimeout(400);
  const n=await p.locator('.feature-list dt').count();
  if(n<3) throw new Error('nur '+n+' Merkmale');
  const t=await p.locator('.page').innerText();
  if(!/Du siehst in Dunkelheit/.test(t)) throw new Error('Dunkelsicht ohne Text');
  if(!/vier Stunden/.test(t)) throw new Error('Trance ohne Text');
});

await step('Klassen listen Stufe 1 bis 20 ohne Aufklappen', async()=>{
  await p.goto(B+'#/compendium/classes/monk',{waitUntil:'load'}); await p.waitForTimeout(500);
  if(await p.locator('.feature-levels details, details.feature-levels').count()) throw new Error('noch hinter <details>');
  const stufen=await p.locator('.feature-level h5').allInnerTexts();
  if(stufen.length<10) throw new Error('nur '+stufen.length+' Stufen');
  const zahlen=stufen.map(s=>Number(s.replace(/\D/g,'')));
  for(let i=1;i<zahlen.length;i++) if(zahlen[i]<=zahlen[i-1]) throw new Error('nicht chronologisch: '+zahlen.join(','));
  const n=await p.locator('.feature-list dt').count();
  if(n<20) throw new Error('nur '+n+' Merkmale gelistet');
  console.log('       ('+stufen.length+' Stufen, '+n+' Merkmale)');
});

await step('mobil bricht nichts aus der Seite', async()=>{
  const m=await b.newPage({viewport:{width:390,height:844}});
  for(const h of ['#/compendium/classes/monk','#/compendium/races/elf-high']){
    await m.goto(B+h,{waitUntil:'load'}); await m.waitForTimeout(400);
    const o=await m.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
    if(o>2) throw new Error(h+': '+o+' px');
  }
  await m.close();
});

console.log(errs.length?('\nERRORS ('+errs.length+'):\n  '+errs.join('\n  ')):'\nalles grün');
await b.close();
