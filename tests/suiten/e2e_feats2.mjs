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

await step('Nachschlagen führt Talente als eigene Kategorie', async()=>{
  await p.goto(B+'#/compendium'); await p.waitForSelector('.card-grid, .cat-grid');
  const t=await p.textContent('.page');
  if(!/Talente/.test(t)) throw new Error('keine Kachel "Talente"');
});

await step('die Talentliste zeigt alle Einträge', async()=>{
  await p.goto(B+'#/compendium/feats'); await p.waitForSelector('.compendium-card');
  const n=await p.$$eval('.compendium-card',e=>e.length);
  if(n<40) throw new Error('nur '+n+' Talente gelistet');
});

await step('ein Talent lässt sich aufschlagen, mit Voraussetzung', async()=>{
  await p.goto(B+'#/compendium/feats/grappler'); await p.waitForSelector('.book-page, .page');
  const t=await p.textContent('.page');
  if(!/Ringer/.test(t)) throw new Error('Name fehlt');
  if(!/Stärke 13/.test(t)) throw new Error('Voraussetzung fehlt: '+t.replace(/\s+/g,' ').slice(0,240));
});

await step('die universelle Suche findet Talente auch über den Text', async()=>{
  const r=await p.evaluate(()=>({
    name:window.DND_LIB.searchEntries('Wachsam').map(h=>h.entry.slug),
    text:window.DND_LIB.searchEntries('Glückspunkte').map(h=>h.entry.slug),
  }));
  if(!r.name.includes('alert')) throw new Error('Namenssuche: '+JSON.stringify(r.name));
  if(!r.text.includes('lucky')) throw new Error('Textsuche: '+JSON.stringify(r.text));
});

console.log('\nERRORS ('+errs.length+'):'); errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
