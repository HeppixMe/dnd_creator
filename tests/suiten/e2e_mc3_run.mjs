import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const b=await chromium.launch(BROWSER);
const p=await b.newPage({viewport:{width:1400,height:1100}});
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE: '+m.text()); });
const step=async(label,fn)=>{ try{ await fn(); console.log('  ok   '+label);}catch(e){ console.log('  FAIL '+label+' :: '+e.message.split('\n')[0]); errs.push('STEP '+label+': '+e.message.split('\n')[0]); } };

// Klickt "Weiter", bis der gewünschte Schritt erreicht ist. Damit ist der Test
// unabhängig davon, wie viele bedingte Schritte (ASI, Unterklasse, Zauber)
// gerade im Fluss liegen.
async function goTo(fragment, max = 14) {
  for (let i = 0; i < max; i++) {
    const t = (await p.textContent('.wizard-head .ornate')).trim();
    if (t.includes(fragment)) return t;
    // Die Zauberschirme lassen erst weiter, wenn die Zahl der Stufe steht.
    if (t.includes('Zauber')) {
      const o = await p.$('#w-optimize');
      if (o) { await o.click(); await p.waitForTimeout(250); }
    }
    await p.click('#w-next'); await p.waitForTimeout(180);
  }
  throw new Error('nie bei "' + fragment + '" angekommen, zuletzt: ' + (await p.textContent('.wizard-head .ornate')).trim());
}

await p.goto(B+'#/characters/new'); await p.waitForTimeout(400);
await p.evaluate(()=>localStorage.removeItem('dnd:wizardDraft'));
await p.reload(); await p.waitForSelector('.start-grid');

await step('pick Magier + Mensch', async()=>{
  const ci = await p.$$eval('.start-grid section:nth-child(1) .picker-name', ns=>ns.findIndex(n=>n.textContent.trim()==='Magier'));
  await p.click(`.start-grid section:nth-child(1) .picker-item:nth-child(${ci+1}) .picker-choose`);
  const ri = await p.$$eval('.start-grid section:nth-child(2) .picker-name', ns=>ns.findIndex(n=>n.textContent.trim()==='Mensch'));
  await p.click(`.start-grid section:nth-child(2) .picker-item:nth-child(${ri+1}) .picker-choose`);
  await p.click('#w-continue');
  await p.waitForSelector('.wizard-progress');
});

await step('abilities: auto-distribute for wizard (INT high), then bump WIS via point buy', async()=>{
  await p.click('#w-optimize'); await p.waitForTimeout(150); // standard array optimal for wizard
  await p.click('[data-method="pointbuy"]'); await p.waitForTimeout(150);
  // read current WIS value, bump to >=13 via + buttons if needed
  const wisCard = await p.locator('.ability-card', { hasText: 'Weisheit' });
  let val = parseInt(await wisCard.locator('.pb-value').textContent());
  let guard = 0;
  while (val < 13 && guard < 10) {
    await wisCard.locator('.pb-btn[data-dir="1"]').click();
    await p.waitForTimeout(100);
    val = parseInt(await wisCard.locator('.pb-value').textContent());
    guard++;
  }
  if (val < 13) throw new Error('could not raise WIS to 13, stuck at '+val);
});

await step('go to Erweitert, add Kleriker', async()=>{
  await p.click('#w-advanced'); await p.waitForTimeout(200);
  const t = await p.textContent('.wizard-head .ornate');
  if (!t.includes('Erweitert')) throw new Error('at '+t);
  const names = await p.$$eval('h3 + .picker .picker-name, .picker .picker-name', ns=>ns.map(n=>n.textContent.trim()));
  if (!names.includes('Kleriker')) throw new Error('Kleriker not in eligible list: '+JSON.stringify(names));
  const idx = await p.$$eval('.picker .picker-name', ns=>ns.findIndex(n=>n.textContent.trim()==='Kleriker'));
  await p.click(`.picker .picker-item:nth-child(${idx+1}) .picker-choose`);
  await p.waitForTimeout(200);
});
await step('mc-row for cleric appeared with level 1', async()=>{
  const rows = await p.$$eval('.mc-row .mc-name', ns=>ns.map(n=>n.textContent.trim()));
  if (!rows.some(r=>r.includes('Kleriker'))) throw new Error('rows='+JSON.stringify(rows));
});
await step('bump cleric to level 3 via stepper', async()=>{
  const clericRow = p.locator('.mc-row', { hasText: 'Kleriker' });
  for (let i=0;i<2;i++) { await clericRow.locator('.pb-btn[data-dir="1"]').click(); await p.waitForTimeout(120); }
  const val = await clericRow.locator('.pb-value').textContent();
  if (val.trim() !== '3') throw new Error('cleric level='+val);
});
await step('bump wizard(primary) to level 5', async()=>{
  const primaryRow = p.locator('.mc-row', { hasText: '(erste Klasse)' });
  for (let i=0;i<4;i++) { await primaryRow.locator('.pb-btn[data-dir="1"]').click(); await p.waitForTimeout(120); }
  const val = await primaryRow.locator('.pb-value').textContent();
  if (val.trim() !== '5') throw new Error('primary level='+val);
});
await step('toggle starting gold on', async()=>{
  await p.click('#f-gold'); await p.waitForTimeout(200);
  const t = await p.textContent('.page');
  if (!/Ausgewürfelt/.test(t)) throw new Error('gold not applied');
});
await step('next -> Unterklasse shows both classes', async()=>{
  await p.click('#w-next'); await p.waitForTimeout(200);   // Abstecher beenden -> Attribute
  await goTo('Unterklasse');
  const h3s = await p.$$eval('h3', ns=>ns.map(n=>n.textContent.trim()));
  if (!h3s.includes('Magier') || !h3s.includes('Kleriker')) throw new Error('h3s='+JSON.stringify(h3s));
});
await step('pick subclasses for both', async()=>{
  const count = await p.locator('.picker').count();
  for (let i=0;i<count;i++) {
    await p.locator('.picker').nth(i).locator('.picker-choose').first().click();
    await p.waitForTimeout(150);
  }
});
await step('next -> Hintergrund', async()=>{
  await goTo('Hintergrund');
  await p.click('.picker-choose'); await p.waitForTimeout(150);
});
await step('next -> Fertigkeiten', async()=>{ await goTo('Fertigkeiten'); });
await step('next -> Sprachen', async()=>{ await goTo('Sprachen'); });
await step('next -> Ausrüstung shows gold message', async()=>{
  await goTo('Ausrüstung');
  const t = await p.textContent('.page');
  if (!/Startkapital/.test(t)) throw new Error('gold message missing on equipment step');
});
await step('next -> Zauber: ein Schirm je Klassenstufe, beide Klassen kommen vor', async()=>{
  await goTo('Zauber');
  // Statt eines Schirms mit zwei Abschnitten gibt es jetzt einen Schirm je
  // Klassenstufe: 5 Magier- und 3 Klerikerstufen, aber nur die Stufen, auf
  // denen etwas zu waehlen ist (der Kleriker waehlt nur auf Stufe 1).
  const plan = await p.evaluate(()=>window.DND_RULES.spellPlanFor(
    [{classSlug:'wizard',level:5,subclass:''},{classSlug:'cleric',level:3,subclass:''}])
    .map(g=>g.classSlug+':'+g.level));
  const magier = plan.filter(k=>k.startsWith('wizard:')).length;
  const kleriker = plan.filter(k=>k.startsWith('cleric:')).length;
  if (magier !== 5) throw new Error('Magierschirme: '+plan.join(', '));
  if (!kleriker) throw new Error('kein Klerikerschirm: '+plan.join(', '));
  const h3 = (await p.textContent('.wizard-page h3')).trim();
  if (!h3.includes('Magier')) throw new Error('erster Schirm: '+h3);
  if (!(await p.$('.spell-box'))) throw new Error('keine Gradkästen auf dem Schirm');
});
await step('alle Zauberschirme durchlaufen, beide Klassen buchen getrennt', async()=>{
  // Jeden Schirm optimal fuellen und weitergehen, bis die Zauber durch sind.
  for (let i=0; i<12; i++) {
    const t = (await p.textContent('.wizard-head .ornate')).trim();
    if (!t.includes('Zauber')) break;
    const o = await p.$('#w-optimize');
    if (o) { await o.click(); await p.waitForTimeout(250); }
    await p.click('#w-next'); await p.waitForTimeout(220);
  }
  const picks = await p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:wizardDraft')).spellPicks||{});
  const keys = Object.keys(picks);
  if (!keys.some(k=>k.startsWith('wizard:'))) throw new Error('keine Magierzauber: '+keys.join(', '));
  if (!keys.some(k=>k.startsWith('cleric:'))) throw new Error('keine Klerikerzauber: '+keys.join(', '));
  // Kein Zauber darf zweimal gebucht sein.
  const alle = Object.values(picks).flat();
  if (alle.length !== new Set(alle).size) throw new Error('doppelt gebucht: '+alle.length+' zu '+new Set(alle).size);
});
await step('next -> Aussehen, fill name', async()=>{
  await goTo('Aussehen');
  const t = await p.textContent('.wizard-head .ornate');
  if (!t.includes('Aussehen')) throw new Error('at '+t);
  await p.fill('#f-name', 'Doppelgängerin');
});
await step('next -> Übersicht shows multiclass summary, no slider', async()=>{
  await goTo('Übersicht');
  const t = await p.textContent('.wizard-head .ornate');
  if (!t.includes('Übersicht')) throw new Error('at '+t);
  if (await p.$('#f-level')) throw new Error('slider should be hidden for multiclass');
  const body = await p.textContent('.page');
  if (!/Magier 5 \/ Kleriker 3/.test(body)) throw new Error('summary missing: '+body.slice(0,300));
  if (!/Gesamtstufe 8/.test(body)) throw new Error('total level missing');
});
await step('finish -> sheet renders with combined class line', async()=>{
  await p.click('#w-finish');
  await p.waitForSelector('.sheet-pages', {timeout:30000});
  const id = p.url().split('/characters/')[1];
  const info = await p.evaluate((id) => {
    const c = window.DND_STORE.get(window.DND_STORE.KEYS.characters, id);
    const d = window.DND_SHEET.derive(c);
    return { classLine: d.classLine, level: d.level, hasClasses: Array.isArray(c.classes), classesLen: c.classes?.length, gp: c.currency.gp };
  }, id);
  if (info.classLine !== 'Magier 5 / Kleriker 3') throw new Error('classLine='+info.classLine);
  if (info.level !== 8) throw new Error('level='+info.level);
  if (!info.hasClasses || info.classesLen !== 2) throw new Error('classes='+JSON.stringify(info));
  if (!(info.gp > 0)) throw new Error('starting gold not applied, gp='+info.gp);
});

console.log('\nMulticlass-flow ERRORS ('+errs.length+'):');
errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
