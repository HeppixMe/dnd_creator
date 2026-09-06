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

await step('ohne Favoriten erklärt die Seite, wie man welche anlegt', async()=>{
  await p.goto(B+'#/compendium/favoriten',{waitUntil:'load'}); await p.waitForTimeout(300);
  const t=await p.locator('.page').innerText();
  if(!/Noch nichts gemerkt/.test(t)) throw new Error('kein Leerhinweis: '+t.slice(0,120));
  if(!/Zaubersprüche/.test(t)) throw new Error('keine Kategorien als Einstieg');
});

await step('der Stern in einer Liste legt einen Favoriten an', async()=>{
  await p.goto(B+'#/compendium/spells',{waitUntil:'load'}); await p.waitForTimeout(400);
  await p.locator('[data-fav]').first().click();
  await p.waitForTimeout(200);
  const n=await p.evaluate(()=>window.DND_STORE.list(window.DND_STORE.KEYS.favorites).length);
  if(n!==1) throw new Error('gespeicherte Favoriten: '+n);
});

await step('die Favoritenseite zeigt ihn, nach Kategorie gruppiert', async()=>{
  await p.evaluate(()=>{
    const key=window.DND_STORE.KEYS.favorites;
    localStorage.setItem(key, JSON.stringify(['spells:srd-fireball','monsters:srd-monster-goblin','items:srd-weapon-longsword','spells:srd-cure-wounds']));
  });
  await p.goto(B+'#/compendium/favoriten',{waitUntil:'load'}); await p.waitForTimeout(300);
  const t=await p.locator('.page').innerText();
  for(const n of ['Feuerball','Wunden heilen','Zaubersprüche'])
    if(!t.includes(n)) throw new Error(n+' fehlt: '+t.slice(0,200));
  const gruppen=await p.locator('.level-heading').count();
  if(gruppen<2) throw new Error('nur '+gruppen+' Gruppe(n)');
});

await step('ein Klick auf den Stern entfernt den Eintrag sofort', async()=>{
  const vorher=await p.locator('[data-unfav]').count();
  await p.locator('[data-unfav]').first().click();
  await p.waitForTimeout(200);
  const nachher=await p.locator('[data-unfav]').count();
  if(nachher!==vorher-1) throw new Error(vorher+' -> '+nachher);
});

await step('die Einträge verlinken auf ihre Detailseite', async()=>{
  const href=await p.locator('.compendium-card a').first().getAttribute('href');
  if(!/^#\/compendium\/(spells|monsters|items)\//.test(href||'')) throw new Error('Link: '+href);
  await p.locator('.compendium-card a').first().click();
  await p.waitForTimeout(400);
  if(!(await p.locator('h1').count())) throw new Error('keine Detailseite');
});

await step('verwaiste Favoriten werden übersprungen, nicht als Leerzeile gezeigt', async()=>{
  await p.evaluate(()=>localStorage.setItem(window.DND_STORE.KEYS.favorites,
    JSON.stringify(['spells:gibt-es-nicht','kaputt','spells:srd-fireball'])));
  await p.goto(B+'#/compendium/favoriten',{waitUntil:'load'}); await p.waitForTimeout(300);
  const n=await p.locator('[data-unfav]').count();
  if(n!==1) throw new Error(n+' Einträge statt 1');
});

await step('das Nachschlagen verlinkt die Favoritenseite mit Anzahl', async()=>{
  await p.goto(B+'#/compendium',{waitUntil:'load'}); await p.waitForTimeout(300);
  const t=await p.locator('.fav-card').innerText();
  if(!/Favoriten/.test(t)) throw new Error('keine Favoritenkarte');
  if(!/1 gemerkt/.test(t)) throw new Error('Anzahl fehlt: '+t.replace(/\s+/g,' '));
});

await step('mobil bricht die Seite nicht aus dem Rahmen', async()=>{
  const m=await b.newPage({viewport:{width:390,height:844}});
  await m.goto(B+'#/compendium/favoriten',{waitUntil:'load'}); await m.waitForTimeout(400);
  const over=await m.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  if(over>2) throw new Error(over+' px Überlauf');
  await m.close();
});

console.log(errs.length?('\nERRORS ('+errs.length+'):\n  '+errs.join('\n  ')):'\nalles grün');
await b.close();
