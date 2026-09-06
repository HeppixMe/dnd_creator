import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p=await b.newPage({viewport:{width:1400,height:1000}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE: '+m.text()); });
const step=async(label,fn)=>{ try{ await fn(); console.log('  ok   '+label);}catch(e){ console.log('  FAIL '+label+' :: '+e.message.split('\n')[0]); errs.push(label+': '+e.message); } };

await p.goto(B); await p.waitForTimeout(400);
await step('inject old-schema character (no classes[])', async()=>{
  await p.evaluate(() => {
    const KEY = window.DND_STORE.KEYS.characters;
    const old = {
      id: 'legacy1', name: 'Alter Held', className: 'fighter', subclass: 'champion',
      race: 'human', background: 'soldier', targetLevel: 6, maxLevel: 20,
      alignment: 'Rechtschaffen Gut', xp: 0,
      abilities: { str: 16, dex: 12, con: 14, int: 8, wis: 10, cha: 10 },
      skillProficiencies: ['athletics', 'intimidation'], languages: ['Gemeinsprache'],
      knownSpellIds: [], levelChoices: [], feats: [],
      inventory: [{ id: 'i1', itemSlug: 'srd-weapon-longsword', name: 'Langschwert', quantity: 1, equipped: true }],
      currency: { cp: 0, sp: 0, ep: 0, gp: 10, pp: 0 },
      hp: { current: 50, max: 50, temp: 0 }, spellSlots: {}, conditions: [], notes: [], attunement: [],
      deathSaves: { successes: 0, failures: 0 }, inspiration: false, avatarEmoji: '🛡️',
      createdAt: new Date().toISOString(),
    };
    window.DND_STORE.upsert(KEY, old);
  });
});
await step('dashboard shows legacy char with classLine', async()=>{
  await p.goto(B+'#/'); await p.waitForTimeout(400);
  const t = await p.textContent('.page');
  if (!/Kämpfer · Stufe 6/.test(t)) throw new Error('dashboard text: '+t.slice(0,300));
});
await step('detail view renders sheet', async()=>{
  await p.goto(B+'#/characters/legacy1'); await p.waitForTimeout(400);
  await p.waitForSelector('.sheet-pages', {timeout:20000});
  const t = await p.textContent('.page');
  if (!/Kämpfer/.test(t)) throw new Error('detail: '+t.slice(0,300));
});
await step('edit in wizard reconstructs draft correctly (start screen pre-selected, then Attribute step shows Kämpfer)', async()=>{
  await p.goto(B+'#/characters/legacy1/edit'); await p.waitForTimeout(400);
  // Editing always starts at the class+race picker (pre-existing behaviour,
  // unrelated to multiclassing) with the current values pre-selected.
  const chosen = await p.$$eval('.start-grid section:nth-child(1) .picker-item.chosen .picker-name', ns=>ns.map(n=>n.textContent.trim()));
  if (!chosen.includes('Kämpfer')) throw new Error('class not pre-selected: '+JSON.stringify(chosen));
  await p.click('#w-continue'); await p.waitForTimeout(300);
  const t = await p.textContent('.wizard-head .ornate');
  if (!t.includes('Attribute')) throw new Error('at '+t);
  // Der Knopf traegt jetzt auf jedem Schritt dieselbe kurze Beschriftung;
  // die Klasse steht im Tooltip.
  const btnTitle = await p.getAttribute('#w-optimize', 'title');
  if (!btnTitle.includes('Kämpfer')) throw new Error('button title: '+btnTitle);
});
await step('party table shows legacy char', async()=>{
  await p.goto(B+'#/party'); await p.waitForTimeout(400);
  const t = await p.textContent('.party-table');
  if (!/Kämpfer/.test(t) || !/6/.test(t)) throw new Error('party: '+t);
});
await step('classLine matches old name exactly (no level suffix)', async()=>{
  const info = await p.evaluate(() => {
    const c = window.DND_STORE.get(window.DND_STORE.KEYS.characters, 'legacy1');
    return window.DND_SHEET.derive(c).classLine;
  });
  if (info !== 'Kämpfer') throw new Error('classLine='+info);
});

console.log('\nERRORS ('+errs.length+'):');
errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
