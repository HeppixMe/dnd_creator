// Der Spielen-Bildschirm: Trefferpunkte, Trefferwürfel und das Ausgeben
// eines Würfels, Todesrettungswürfe, Inspiration, Zustände, Rasten,
// Zauberplätze und das Zurückschreiben der Kästchen aus dem Bogen.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";

const b = await chromium.launch(BROWSER);
const p = await b.newPage({viewport:{width:1600,height:1000}});
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); }
  catch (e) { console.log('  FAIL ' + l + ' :: ' + String(e.message).split(String.fromCharCode(10)).slice(0,3).join(' | ')); errs.push(l); } };

const KAEMPFER = {
  id:'sb1', name:'Prüfkämpfer', className:'fighter', classes:[{classSlug:'fighter',level:5,subclass:''}],
  abilities:{strength:14,dexterity:12,constitution:14,intelligence:10,wisdom:10,charisma:10},
  race:'human', background:'soldier', skillProficiencies:[], languages:['Gemeinsprache'],
  inventory:[], knownSpellIds:[], notes:[], hp:{current:10,max:44,temp:0},
  currency:{cp:0,sp:0,ep:0,gp:0,pp:0}, conditions:[], spentHitDice:0,
  deathSaves:{successes:0,failures:0}, inspiration:false };

const anlegen = async (c) => {
  await p.goto(B);
  await p.evaluate((x) => window.DND_STORE.upsert('dnd:characters', x), c);
  await p.goto(B + '#/characters/' + c.id + '/play');
  await p.waitForSelector('.play-layout', {timeout:20000});
  await p.waitForTimeout(1200);
};
const lies = (id) => p.evaluate((x) => {
  const c = window.DND_STORE.get('dnd:characters', x);
  return { hp:c.hp, spent:c.spentHitDice, ds:c.deathSaves, insp:c.inspiration,
           cond:c.conditions, slots:c.spellSlots, pakt:c.pactSlotsUsed };
}, id);

await anlegen(KAEMPFER);

// --- Trefferpunkte -------------------------------------------------------
await step('Schaden zehrt erst die temporären Trefferpunkte auf', async () => {
  await p.fill('#hp-temp', '5'); await p.dispatchEvent('#hp-temp', 'change'); await p.waitForTimeout(300);
  await p.fill('#hp-delta', '8'); await p.click('#hp-minus'); await p.waitForTimeout(300);
  const c = await lies('sb1');
  if (c.hp.temp !== 0 || c.hp.current !== 7) throw new Error(JSON.stringify(c.hp));
});

await step('Heilung geht nicht über das Maximum hinaus', async () => {
  await p.fill('#hp-delta', '999'); await p.click('#hp-plus'); await p.waitForTimeout(300);
  const c = await lies('sb1');
  if (c.hp.current !== 44) throw new Error(String(c.hp.current));
});

// --- Trefferwürfel ausgeben ---------------------------------------------
await step('ein ausgegebener Trefferwürfel heilt und wird gezählt', async () => {
  await p.fill('#hp-delta', '30'); await p.click('#hp-minus'); await p.waitForTimeout(300);
  const vorher = (await lies('sb1'));
  await p.click('#hd-spend'); await p.waitForTimeout(400);
  const c = await lies('sb1');
  if (c.spent !== (vorher.spent || 0) + 1) throw new Error('Zähler: ' + c.spent);
  const geheilt = c.hp.current - vorher.hp.current;
  // W10 + KON 2 -> zwischen 3 und 12.
  if (geheilt < 3 || geheilt > 12) throw new Error('geheilt: ' + geheilt);
  const text = await p.textContent('.hd-roll');
  if (!/W10: \d+ \+ 2 \(KON\) = \d+ TP geheilt\./.test(text.trim())) throw new Error('Meldung: ' + text.trim());
});

await step('sind alle Trefferwürfel verbraucht, ist der Knopf gesperrt', async () => {
  await p.evaluate(() => {
    const c = window.DND_STORE.get('dnd:characters', 'sb1');
    c.spentHitDice = 5; window.DND_STORE.upsert('dnd:characters', c);
  });
  await p.reload(); await p.waitForSelector('.play-layout', {timeout:20000}); await p.waitForTimeout(1000);
  if (!(await p.$eval('#hd-spend', (e) => e.disabled))) throw new Error('Knopf nicht gesperrt');
});

// --- Todesrettungswürfe --------------------------------------------------
await step('der Block erscheint erst bei 0 Trefferpunkten', async () => {
  if (await p.$('.res-death')) throw new Error('Block schon über 0 TP sichtbar');
  await p.fill('#hp-delta', '999'); await p.click('#hp-minus'); await p.waitForTimeout(400);
  if (!(await p.$('.res-death'))) throw new Error('Block fehlt bei 0 TP');
});

await step('Erfolge und Fehlschläge lassen sich setzen und wieder abwählen', async () => {
  const erf = await p.$$('[data-death="erfolge"]');
  await erf[1].click(); await p.waitForTimeout(300);
  if ((await lies('sb1')).ds.successes !== 2) throw new Error('nicht 2');
  const erf2 = await p.$$('[data-death="erfolge"]');
  await erf2[1].click(); await p.waitForTimeout(300);
  if ((await lies('sb1')).ds.successes !== 1) throw new Error('nicht auf 1 zurück');
});

await step('drei Fehlschläge werden als Tod ausgewiesen, drei Erfolge als stabil', async () => {
  const feh = await p.$$('[data-death="fehler"]');
  await feh[2].click(); await p.waitForTimeout(300);
  if (!(await p.textContent('.res-death')).includes('Tot.')) throw new Error('kein Todeshinweis');
  await p.click('#ds-reset'); await p.waitForTimeout(300);
  const erf = await p.$$('[data-death="erfolge"]');
  await erf[2].click(); await p.waitForTimeout(300);
  if (!(await p.textContent('.res-death')).includes('Stabil.')) throw new Error('kein Stabil-Hinweis');
  const c = await lies('sb1');
  if (c.ds.successes !== 3 || c.ds.failures !== 0) throw new Error(JSON.stringify(c.ds));
});

// --- Inspiration und Zustände -------------------------------------------
await step('Inspiration lässt sich umschalten und wird gespeichert', async () => {
  await p.click('#insp-toggle'); await p.waitForTimeout(300);
  if ((await lies('sb1')).insp !== true) throw new Error('nicht gesetzt');
  await p.click('#insp-toggle'); await p.waitForTimeout(300);
  if ((await lies('sb1')).insp !== false) throw new Error('nicht zurückgesetzt');
});

await step('alle fünfzehn Zustände des Regelwerks stehen zur Wahl', async () => {
  const n = await p.$$eval('[data-cond]', (els) => els.length);
  if (n !== 15) throw new Error('Zustände: ' + n);
});

await step('ein Zustand wird gespeichert und im Nachschlagen aufgeschlagen', async () => {
  await p.click('[data-cond="Vergiftet"]'); await p.waitForTimeout(500);
  if (!(await lies('sb1')).cond.includes('Vergiftet')) throw new Error('nicht gespeichert');
  const lu = await p.textContent('#play-lookup');
  if (!lu.includes('Vergiftet')) throw new Error('nicht im Nachschlagen');
  await p.click('[data-cond="Vergiftet"]'); await p.waitForTimeout(400);
  if ((await lies('sb1')).cond.includes('Vergiftet')) throw new Error('nicht abwählbar');
});

await step('Erschöpfung trägt ihren Grad, und eine lange Rast senkt ihn um eins', async () => {
  await p.click('[data-cond="Erschöpfung"]'); await p.waitForTimeout(500);
  if (!(await p.$('#exh-level'))) throw new Error('keine Gradauswahl');
  await p.selectOption('#exh-level', '3'); await p.waitForTimeout(500);
  if ((await lies('sb1')).cond.join() !== 'Erschöpfung 3') throw new Error((await lies('sb1')).cond.join());
  await p.click('#rest-long'); await p.waitForTimeout(500);
  if ((await lies('sb1')).cond.join() !== 'Erschöpfung 2') throw new Error('nach Rast: ' + (await lies('sb1')).cond.join());
  await p.selectOption('#exh-level', '1'); await p.waitForTimeout(500);
  await p.click('#rest-long'); await p.waitForTimeout(500);
  if ((await lies('sb1')).cond.length) throw new Error('Grad 1 nicht entfernt: ' + (await lies('sb1')).cond.join());
});

// --- Rasten --------------------------------------------------------------
await step('die lange Rast heilt voll, leert die Plätze und gibt Trefferwürfel zurück', async () => {
  await p.evaluate(() => {
    const c = window.DND_STORE.get('dnd:characters', 'sb1');
    c.hp = { current: 3, max: 44, temp: 4 }; c.spentHitDice = 5;
    c.deathSaves = { successes: 2, failures: 1 };
    window.DND_STORE.upsert('dnd:characters', c);
  });
  await p.reload(); await p.waitForSelector('.play-layout', {timeout:20000}); await p.waitForTimeout(1000);
  await p.click('#rest-long'); await p.waitForTimeout(400);
  const c = await lies('sb1');
  // Stufe 5: die Hälfte von 5, abgerundet, ist 2 - also 5-2 = 3 bleiben verbraucht.
  if (c.hp.current !== 44 || c.hp.temp !== 0) throw new Error(JSON.stringify(c.hp));
  if (c.spent !== 3) throw new Error('Trefferwürfel: ' + c.spent);
  if (c.ds.successes || c.ds.failures) throw new Error('Todesrettungswürfe nicht zurückgesetzt');
});

await step('die kurze Rast holt die Paktmagie des Hexenmeisters zurück', async () => {
  await anlegen({ ...KAEMPFER, id:'sb2', name:'Pakt', className:'warlock',
    classes:[{classSlug:'warlock',level:3,subclass:''}], hp:{current:20,max:20,temp:0},
    spellSlots:{ 2: 2 } });
  const c0 = await lies('sb2');
  if (!c0.slots || c0.slots['2'] !== 2) throw new Error('Ausgangslage: ' + JSON.stringify(c0.slots));
  await p.click('#rest-short'); await p.waitForTimeout(400);
  const c = await lies('sb2');
  if (Object.keys(c.slots || {}).length) throw new Error('Plätze nicht erholt: ' + JSON.stringify(c.slots));
});

// --- Zauberplätze --------------------------------------------------------
await step('ein Kleriker auf Stufe 5 hat 4/3/2 Plätze, und die Kästchen greifen', async () => {
  await anlegen({ ...KAEMPFER, id:'sb3', name:'Kleriker', className:'cleric',
    classes:[{classSlug:'cleric',level:5,subclass:''}],
    abilities:{strength:10,dexterity:12,constitution:14,intelligence:10,wisdom:16,charisma:10},
    hp:{current:38,max:38,temp:0}, spellSlots:{} });
  const zahl = async (k) => (await p.$$(`[data-slot-key="${k}"]`)).length;
  const n = [await zahl('n1'), await zahl('n2'), await zahl('n3'), await zahl('n4')];
  if (n.join() !== '4,3,2,0') throw new Error('Plätze: ' + n.join());
  const pips = await p.$$('[data-slot-key="n2"]');
  await pips[1].click(); await p.waitForTimeout(300);
  if ((await lies('sb3')).slots['2'] !== 2) throw new Error('nicht 2 verbraucht');
});

// --- Bogen ---------------------------------------------------------------
await step('Kästchen für Inspiration und Todesrettungswürfe wandern aus dem Bogen zurück', async () => {
  await anlegen({ ...KAEMPFER, id:'sb4', name:'Bogen', hp:{current:0,max:28,temp:0} });
  await p.waitForSelector('.play-sheet-col .sheet-pages', {timeout:30000});
  // Der Bogen wird nach dem Zeichnen noch einmal ersetzt; erst wenn dieselbe
  // Formularebene zwei Sekunden lang stehen bleibt, ueberleben gesetzte
  // Kaestchen bis zum Speichern. Unter Last schlug ein fester Wartewert fehl.
  await p.waitForFunction(() => {
    const l = document.querySelector('#play-sheet .annotationLayer');
    if (!l) return false;
    if (window.__lage !== l) { window.__lage = l; window.__seit = Date.now(); return false; }
    return Date.now() - window.__seit > 2000;
  }, {timeout:40000});
  const gesetzt = await p.evaluate(() => {
    const setz = (n) => { const el = [...document.querySelectorAll('#play-sheet .annotationLayer input')].find((i) => i.name === n); if (!el) return false; el.checked = true; return el.checked; };
    return [setz('SUCCESS CTR chk'), setz('FAILURE LEFT chk'), setz('Check Box1')];
  });
  if (gesetzt.some((x) => !x)) throw new Error('Kästchen nicht setzbar: ' + JSON.stringify(gesetzt));
  await p.click('#play-sheet-save'); await p.waitForTimeout(1500);
  const c = await lies('sb4');
  if (c.ds.successes !== 2 || c.ds.failures !== 1) throw new Error('Rettungswürfe: ' + JSON.stringify(c.ds));
  if (c.insp !== true) throw new Error('Inspiration nicht übernommen');
  const status = (await p.textContent('#play-sheet-status')).trim();
  if (status !== 'Gespeichert.') throw new Error('Statustext: ' + JSON.stringify(status));
});

await step('kein horizontaler Overflow, auch mobil', async () => {
  await p.setViewportSize({width:390,height:844});
  await p.waitForTimeout(700);
  const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (over > 1) throw new Error('Overflow: ' + over + 'px');
  await p.setViewportSize({width:1600,height:1000});
});

await step('keine Konsolenfehler', async () => {
  const echte = errs.filter(e => e.startsWith('PAGEERROR') || e.startsWith('CONSOLE'));
  if (echte.length) throw new Error(echte.slice(0,2).join(' | '));
});

await b.close();
process.exit(errs.length ? 1 : 0);
