import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:1300,height:1100}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE: '+m.text()); });
const step=async(label,fn)=>{ try{ await fn(); console.log('  ok   '+label);}catch(e){ console.log('  FAIL '+label+' :: '+e.message.split('\n')[0]); errs.push(label+': '+e.message); } };

async function checkDetail(cat, slug, label) {
  await p.goto(`${B}#/compendium/${cat}/${slug}`); await p.waitForTimeout(400);
  const h2s = await p.$$eval('h2', ns => ns.map(n => n.textContent.trim()));
  await step(`${label}: has Beschreibung + Geschichte headings`, async () => {
    if (!h2s.includes('Beschreibung')) throw new Error('h2s='+JSON.stringify(h2s));
    if (!h2s.includes('Geschichte')) throw new Error('no Geschichte, h2s='+JSON.stringify(h2s));
  });
  const bodyText = await p.textContent('.page');
  return bodyText;
}

await checkDetail('races', 'dwarf-mountain', 'race');
await checkDetail('classes', 'cleric', 'class');
await checkDetail('backgrounds', 'acolyte', 'background');
await checkDetail('spells', 'srd-fireball', 'spell');

await step('item detail: stat-grid shows real category (not dash)', async () => {
  const t = await checkDetail('items', 'srd-weapon-longsword', 'item-weapon');
  if (!/Kategorie/.test(t) || !/Waffe/.test(t)) throw new Error('category missing/wrong: '+t.slice(0,400));
  if (!/Preis[\s\S]*15 GM/.test(t)) throw new Error('price missing: '+t.slice(0,400));
});

await step('armor detail: proficiency list correct (Kämpfer/Paladin for plate)', async () => {
  await p.goto(B+'#/compendium/items/srd-armor-plate-armor'); await p.waitForTimeout(400);
  const t = await p.textContent('.page');
  if (!/Kämpfer/.test(t) || !/Paladin/.test(t)) throw new Error('missing proficiency classes: '+t.slice(0,600));
  if (/Zauberer|Magier/.test(t.split('Übung damit')[1] || '')) throw new Error('wrongly includes non-armored class');
});

await step('monster detail: full stat block + actions rendered', async () => {
  await p.goto(B+'#/compendium/monsters/srd-monster-adult-bronze-dragon'); await p.waitForTimeout(400);
  const t = await p.textContent('.page');
  if (!/Typ[\s\S]*Drache/.test(t)) throw new Error('type missing');
  if (!/Größe[\s\S]*Riesig/.test(t)) throw new Error('size missing');
  const h3s = await p.$$eval('h3', ns => ns.map(n => n.textContent.trim()));
  if (!h3s.includes('Aktionen')) throw new Error('no Aktionen h3, h3s='+JSON.stringify(h3s));
  if (!h3s.includes('Legendäre Aktionen')) throw new Error('no legendary actions h3');
  if (!/Biss/.test(t)) throw new Error('action content missing');
});

await step('compare panel excludes long description/story text', async () => {
  await p.goto(B+'#/compendium/spells'); await p.waitForTimeout(500);
  const count = await p.locator('[data-compare]').count();
  if (count < 2) throw new Error('not enough spells to compare');
  await p.locator('[data-compare]').nth(0).click(); await p.waitForTimeout(150);
  await p.locator('[data-compare]').nth(1).click(); await p.waitForTimeout(300);
  const panelText = await p.textContent('.compare-panel');
  if (panelText.length > 2000) throw new Error('compare panel too verbose, len='+panelText.length);
  if (/story|Geschichte:/.test(panelText)) throw new Error('story leaked into compare: '+panelText.slice(0,200));
});

await step('selecting a race shows its Geschichte section in the detail panel', async () => {
  await p.goto(B+'#/characters/new'); await p.waitForTimeout(400);
  await p.evaluate(()=>localStorage.removeItem('dnd:wizardDraft'));
  await p.reload(); await p.waitForSelector('.start-grid');
  await p.click('.start-grid section:nth-child(2) .picker-choose');
  await p.waitForTimeout(250);
  const t = await p.textContent('.start-grid section:nth-child(2) .book-page');
  if (!/Geschichte/.test(t)) throw new Error('no Geschichte in book-page: '+t.slice(0,200));
});

console.log('\nERRORS ('+errs.length+'):');
errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
