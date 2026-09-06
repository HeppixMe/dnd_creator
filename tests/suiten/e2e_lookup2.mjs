import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:1400,height:950}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+e.message.split('\n')[0]);errs.push(l)}};
await p.goto(B); await p.evaluate(()=>localStorage.clear());

// ---------- Untervölker ----------
await step('Stammvölker existieren mit ihren Untervölkern', async()=>{
  const r=await p.evaluate(()=>{
    const races=window.DND_DATA.races;
    const parents=races.filter(x=>x.isParentRace);
    return parents.map(x=>({slug:x.slug,name:x.name,subs:(x.subraces||[]).map(s=>s.slug)}));
  });
  if(r.length!==4) throw new Error('erwartet 4 Stammvölker, sind '+r.length+': '+JSON.stringify(r.map(x=>x.slug)));
  const zwerg=r.find(x=>x.slug==='dwarf');
  if(!zwerg||zwerg.subs.length!==2) throw new Error('Zwerg: '+JSON.stringify(zwerg));
  console.log('       ('+r.map(x=>x.name+': '+x.subs.length).join(', ')+')');
});

await step('Untervölker kennen ihr Stammvolk', async()=>{
  const r=await p.evaluate(()=>window.DND_DATA.races.filter(x=>x.parentRace).map(x=>x.slug+'->'+x.parentRace));
  if(r.length!==9) throw new Error('erwartet 9 Untervölker, sind '+r.length+': '+r.join(', '));
});

await step('die Volksseite listet die Untervölker und verlinkt sie', async()=>{
  await p.goto(B+'#/compendium/races/dwarf'); await p.waitForSelector('.page');
  const t=await p.textContent('.page');
  if(!/Untervölker/.test(t)) throw new Error('keine Untervölker-Überschrift');
  if(!/Bergzwerg/.test(t)||!/Hügelzwerg/.test(t)) throw new Error('Untervölker fehlen');
  if(!/Stammvolk/.test(t)) throw new Error('kein Hinweis, dass man ein Untervolk wählt');
  await p.click('.card-grid a[href*="/races/dwarf/"]');
  await p.waitForSelector('.book-page');
  const d=await p.textContent('.book-page');
  if(!/Untervolk · Zwerg/.test(d)) throw new Error('Detailseite ohne Zuordnung: '+d.slice(0,150));
  if(!/Attributsboni/.test(d)) throw new Error('keine Attributsboni auf der Untervolk-Seite');
});

await step('von einem Untervolk führt der Weg zurück und zum Geschwister', async()=>{
  await p.goto(B+'#/compendium/races/dwarf-hill'); await p.waitForSelector('.page');
  const t=await p.textContent('.page');
  if(!/Untervolk von/.test(t)) throw new Error('kein Verweis aufs Stammvolk: '+t.slice(0,200));
  if(!/Bergzwerg/.test(t)) throw new Error('kein Verweis aufs Geschwister');
});

await step('Stammvölker sind bei der Charaktererstellung nicht wählbar', async()=>{
  await p.goto(B+'#/characters/new'); await p.waitForSelector('.start-grid');
  const namen=await p.$$eval('.start-grid section:nth-child(2) .picker-name',e=>e.map(x=>x.textContent.trim()));
  for(const bad of ['Zwerg','Elf','Halbling','Gnom']){
    if(namen.includes(bad)) throw new Error(`"${bad}" steht in der Auswahl`);
  }
  if(!namen.includes('Bergzwerg')) throw new Error('Bergzwerg fehlt in der Auswahl');
});

// ---------- Universelle Suche ----------
await step('das Nachschlagen hat eine Suchleiste über alles', async()=>{
  await p.goto(B+'#/compendium'); await p.waitForSelector('#all-search');
  const ph=await p.getAttribute('#all-search','placeholder');
  if(!/Alles durchsuchen/.test(ph)) throw new Error('Platzhalter: '+ph);
});

await step('sie findet Zauber, Gegenstände, Monster, Völker und Regeln', async()=>{
  const proben=[['Feuerball','Zaubersprüche'],['Zwerg','Völker'],['Bergzwerg','Untervolk']];
  for(const [q,erw] of proben){
    await p.fill('#all-search',q); await p.waitForTimeout(350);
    const t=await p.textContent('.search-results').catch(()=>'');
    if(!t) throw new Error(q+': keine Trefferliste');
    if(!t.includes(erw)) throw new Error(`${q}: erwartet Kategorie "${erw}", bekam: ${t.replace(/\s+/g,' ').slice(0,180)}`);
  }
});

await step('sie findet auch Monster (die in der Spielspalte fehlen)', async()=>{
  const name=await p.evaluate(()=>window.DND_DATA.monsters[0].name);
  await p.fill('#all-search',name.slice(0,6)); await p.waitForTimeout(350);
  const t=await p.textContent('.search-results');
  if(!/Monster/.test(t)) throw new Error('keine Monster: '+t.replace(/\s+/g,' ').slice(0,180));
});

await step('ein Treffer führt auf die passende Seite', async()=>{
  await p.fill('#all-search','Feuerball'); await p.waitForTimeout(350);
  await p.click('.search-hit');
  await p.waitForSelector('.page h1, .book-page');
  const t=await p.textContent('.page');
  if(!/Feuerball/.test(t)) throw new Error('falsche Seite: '+t.slice(0,120));
});

await step('eine Unterklasse aus der Suche führt auf ihre Seite', async()=>{
  await p.goto(B+'#/compendium'); await p.waitForSelector('#all-search');
  const sub=await p.evaluate(()=>{
    const c=window.DND_DATA.classes.find(x=>(x.subclasses||[]).length);
    return c.subclasses[0].name;
  });
  await p.fill('#all-search',sub); await p.waitForTimeout(400);
  const treffer=await p.$$eval('.search-hit',e=>e.map(x=>({href:x.getAttribute('href'),text:x.textContent.replace(/\s+/g,' ').trim()})));
  const ziel=treffer.find(x=>/Unterklasse/.test(x.text));
  if(!ziel) throw new Error('kein Unterklassen-Treffer für '+sub+': '+JSON.stringify(treffer.slice(0,4)));
  if(!/^#\/compendium\/classes\/[^/]+\/[^/]+$/.test(ziel.href)) throw new Error('falscher Link: '+ziel.href);
  await p.click(`.search-hit[href="${ziel.href}"]`);
  await p.waitForSelector('.detail-header h1');
  const t=await p.textContent('.page');
  if(!t.includes(sub)) throw new Error('falsche Seite für '+sub);
  if(!/Unterklasse von/.test(t)) throw new Error('keine Zuordnung zur Klasse');
});

await step('eine Regel klappt direkt in der Suche auf', async()=>{
  await p.goto(B+'#/compendium'); await p.waitForSelector('#all-search');
  const regel=await p.evaluate(()=>window.DND_RULES_TEXT.all[0].name);
  await p.fill('#all-search',regel); await p.waitForTimeout(400);
  const btn=await p.$('.search-hit[data-rule]');
  if(!btn) throw new Error('Regel "'+regel+'" nicht als Treffer');
  await btn.click(); await p.waitForTimeout(250);
  if(!await p.$('#rule-back')) throw new Error('Regel nicht aufgeklappt');
  await p.click('#rule-back'); await p.waitForTimeout(200);
  if(await p.$('#rule-back')) throw new Error('Regel nicht wieder zugeklappt');
});

await step('Tippen behält den Fokus im Suchfeld', async()=>{
  await p.goto(B+'#/compendium'); await p.reload(); await p.waitForSelector('#all-search');
  await p.click('#all-search');
  await p.keyboard.type('Feuer', {delay:60});
  const v=await p.$eval('#all-search',e=>({val:e.value, fokus:document.activeElement===e}));
  if(v.val!=='Feuer') throw new Error('Eingabe verloren: '+v.val);
  if(!v.fokus) throw new Error('Fokus verloren');
});

await step('kein horizontaler Overflow', async()=>{
  const o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  if(o>2) throw new Error('scrollt um '+o+'px');
});

console.log('\nERRORS ('+errs.length+'):');
errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
