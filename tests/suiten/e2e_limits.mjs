import { BASE, shot } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1400, height: 950 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); } catch (e) { console.log('  FAIL ' + l + ' :: ' + e.message.split('\n')[0]); errs.push(l); } };

async function build(clsName, raceQuery) {
  await p.goto(B);
  await p.evaluate(() => localStorage.clear());
  await p.goto(B + '#/characters/new');
  await p.waitForSelector('.start-grid');
  await p.fill('.start-grid section:nth-child(1) .picker-search', clsName);
  await p.waitForTimeout(200);
  await p.click('.start-grid section:nth-child(1) .picker-item:not([style*="none"]) .picker-choose');
  await p.fill('.start-grid section:nth-child(2) .picker-search', raceQuery);
  await p.waitForTimeout(200);
  await p.click('.start-grid section:nth-child(2) .picker-item:not([style*="none"]) .picker-choose');
  await p.waitForTimeout(200);
  const btns = await p.$$('.start-nav button'); await btns[btns.length - 1].click();
  await p.waitForSelector('.wizard-nav');
}
const title = () => p.textContent('.wizard-head h1');
async function goTo(re) {
  for (let i = 0; i < 12; i++) {
    if (re.test(await title())) return true;
    const n = await p.$('#w-next'); if (!n) break;
    await n.click(); await p.waitForTimeout(320);
  }
  return re.test(await title());
}
const draft = () => p.evaluate(() => JSON.parse(localStorage.getItem('dnd:wizardDraft')));

// Nach einem Reload startet der Assistent wieder auf dem Auswahlschirm -
// der Entwurf bleibt erhalten, es muss nur einmal "Weiter" geklickt werden.
async function resume() {
  await p.reload();
  await p.waitForSelector('.wizard-head');
  if (await p.$('.start-grid')) {
    const btns = await p.$$('.start-nav button'); await btns[btns.length - 1].click();
  }
  await p.waitForSelector('.wizard-nav');
}

// ---------- SPRACHEN ----------
await step('Zwerg: feste Sprachen, keine freie Wahl', async () => {
  await build('Kämpfer', 'Bergzwerg');
  if (!await goTo(/Sprachen/)) throw new Error('Schritt nicht erreicht');
  const t = await p.textContent('.wizard-page');
  if (!/Zwergisch/.test(t)) throw new Error('Zwergisch fehlt');
  if (!/stehen dir .* nicht zu/.test(t)) throw new Error('freie Wahl trotz 0 Kontingent: ' + t.slice(0, 200));
  const d = await draft();
  if (JSON.stringify(d.languages) !== JSON.stringify(['Gemeinsprache', 'Zwergisch'])) throw new Error(JSON.stringify(d.languages));
});

await step('Mensch: genau eine freie Sprache, Auswahl gedeckelt', async () => {
  await build('Kämpfer', 'Mensch');
  if (!await goTo(/Sprachen/)) throw new Error('Schritt nicht erreicht');
  const cnt = await p.textContent('.picker-count');
  if (!/\/ 1$/.test(cnt.trim())) throw new Error('Kontingent: ' + cnt);
  const names = await p.$$eval('.picker-item .picker-name', els => els.slice(0, 2).map(e => e.textContent.trim()));
  for (const n of names) {
    await p.click(`.picker-item:has(.picker-name:text-is("${n}")) .picker-choose`);
    await p.waitForTimeout(250);   // die zweite darf nicht mehr greifen
  }
  const d = await draft();
  if (d.languages.length !== 2) throw new Error('zu viele: ' + JSON.stringify(d.languages));
  if (!d.languages.includes('Gemeinsprache')) throw new Error('Gemeinsprache fehlt');
});

await step('Gelehrter (Hintergrund) erhöht das Kontingent', async () => {
  // Hintergrund auf "Gelehrter" setzen und zurück zu den Sprachen
  await p.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('dnd:wizardDraft'));
    d.background = 'sage'; d.languages = ['Gemeinsprache'];
    localStorage.setItem('dnd:wizardDraft', JSON.stringify(d));
  });
  await resume();
  if (!await goTo(/Sprachen/)) throw new Error('Schritt nicht erreicht');
  const cnt = await p.textContent('.picker-count');
  if (!/\/ 3$/.test(cnt.trim())) throw new Error('erwartet 3 (1 Mensch + 2 Gelehrter), ist: ' + cnt);
});

// ---------- AUSRÜSTUNG ----------
await step('nur gewöhnliche Ausrüstung wählbar, keine magischen Gegenstände', async () => {
  await build('Kämpfer', 'Mensch');
  if (!await goTo(/Ausrüstung/)) throw new Error('Schritt nicht erreicht');
  const shown = await p.$$eval('.picker-item .picker-name', els => els.map(e => e.textContent.trim()));
  const total = await p.evaluate(() => window.DND_DATA.items.length);
  if (shown.length >= total) throw new Error('nicht gefiltert: ' + shown.length + ' von ' + total);
  const bad = await p.evaluate((names) => {
    const byName = Object.fromEntries(window.DND_DATA.items.map(i => [i.name, i]));
    return names.filter(n => byName[n] && !window.DND_RULES.isStarterItem(byName[n]));
  }, shown);
  if (bad.length) throw new Error('nicht erlaubte Gegenstände in der Liste: ' + bad.slice(0, 5).join(', '));
});

await step('mit Startgold gilt ein Budget und zu Teures wird abgelehnt', async () => {
  await p.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('dnd:wizardDraft'));
    d.useStartingGold = true; d.startingGoldRolled = 12; d.inventory = [];
    localStorage.setItem('dnd:wizardDraft', JSON.stringify(d));
  });
  await resume();
  if (!await goTo(/Ausrüstung/)) throw new Error('Schritt nicht erreicht');
  const t = await p.textContent('.wizard-page');
  if (!/übrig/.test(t)) throw new Error('kein Budget angezeigt');
  // Etwas Teures suchen und anklicken
  await p.fill('.picker-search', 'Handarmbrust');   // 75 GM
  await p.waitForTimeout(250);
  const hit = await p.$('.picker-item:not([style*="none"]) .picker-choose');
  if (!hit) throw new Error('Handarmbrust nicht gefunden');
  await hit.click(); await p.waitForTimeout(300);
  const after = await p.textContent('.wizard-page');
  if (!/kostet/.test(after)) throw new Error('keine Ablehnung angezeigt');
  const d = await draft();
  if ((d.inventory || []).some(e => /Armbrust/.test(e.name))) throw new Error('trotzdem gekauft');
});

// ---------- PERSÖNLICHE ANGABEN ----------
await step('Felder für Geschlecht, Alter, Größe usw. vorhanden und gespeichert', async () => {
  await build('Kämpfer', 'Mensch');
  if (!await goTo(/Aussehen/)) throw new Error('Schritt nicht erreicht');
  for (const id of ['f-gender', 'f-age', 'f-height', 'f-weight', 'f-eyes', 'f-hair', 'f-skin']) {
    if (!await p.$('#' + id)) throw new Error('Feld fehlt: ' + id);
  }
  await p.fill('#f-gender', 'weiblich');
  await p.fill('#f-age', '27');
  await p.fill('#f-hair', 'dunkelbraun');
  await p.waitForTimeout(300);
  const d = await draft();
  if (d.gender !== 'weiblich' || d.age !== '27' || d.hair !== 'dunkelbraun') throw new Error(JSON.stringify({g:d.gender,a:d.age,h:d.hair}));
});

await step('die Angaben landen im Aussehen-Feld des Bogens', async () => {
  const val = await p.evaluate(async () => {
    const d = JSON.parse(localStorage.getItem('dnd:wizardDraft'));
    const bytes = await window.DND_SHEET.fillSheet(d);
    const doc = await window.PDFLib.PDFDocument.load(bytes);
    return doc.getForm().getTextField('APPEARANCE').getText();
  });
  if (!/Geschlecht: weiblich/.test(val)) throw new Error('im PDF: ' + val);
  if (!/Alter: 27/.test(val) || !/Haare: dunkelbraun/.test(val)) throw new Error('im PDF: ' + val);
});

// ---------- LEVEL-SLIDER ----------
await step('Übersicht hat einen Stufen-Schieberegler', async () => {
  const id = await p.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('dnd:wizardDraft'));
    d.name = 'Reglerheld'; d.targetLevel = 3;
    localStorage.setItem('dnd:characters', JSON.stringify([d]));
    return d.id;
  });
  await p.goto(B + '#/characters/' + id);
  await p.reload();
  await p.waitForSelector('#level-range');
  const max = await p.$eval('#level-range', el => el.max);
  if (max !== '20') throw new Error('max=' + max);
});

await step('Regler ändert Stufe, Übungsbonus und Trefferpunkte', async () => {
  const before = await p.evaluate(() => {
    const c = JSON.parse(localStorage.getItem('dnd:characters'))[0];
    return { lvl: window.DND_RULES.totalLevel(c), hp: c.hp?.max };
  });
  await p.$eval('#level-range', el => { el.value = '10'; el.dispatchEvent(new Event('change', { bubbles: true })); });
  await p.waitForTimeout(600);
  const after = await p.evaluate(() => {
    const c = JSON.parse(localStorage.getItem('dnd:characters'))[0];
    const d = window.DND_SHEET.derive(c);
    return { lvl: window.DND_RULES.totalLevel(c), hp: c.hp?.max, pb: d.pb, cur: c.hp?.current };
  });
  if (after.lvl !== 10) throw new Error('Stufe: ' + after.lvl);
  if (after.pb !== 4) throw new Error('Übungsbonus auf Stufe 10 sollte 4 sein, ist ' + after.pb);
  if (!(after.hp > before.hp)) throw new Error(`TP nicht gestiegen: ${before.hp} -> ${after.hp}`);
  if (after.cur > after.hp) throw new Error('aktuelle TP über Maximum');
});

await step('Regler kann die Stufe auch wieder senken', async () => {
  await p.$eval('#level-range', el => { el.value = '2'; el.dispatchEvent(new Event('change', { bubbles: true })); });
  await p.waitForTimeout(600);
  const a = await p.evaluate(() => {
    const c = JSON.parse(localStorage.getItem('dnd:characters'))[0];
    return { lvl: window.DND_RULES.totalLevel(c), hp: c.hp?.max, cur: c.hp?.current };
  });
  if (a.lvl !== 2) throw new Error('Stufe: ' + a.lvl);
  if (a.cur > a.hp) throw new Error(`aktuelle TP ${a.cur} über Maximum ${a.hp}`);
  if (a.cur < 0) throw new Error('negative TP');
});

await step('bei Multiklassen kann die erste Klasse nicht unter Stufe 1 fallen', async () => {
  const id = await p.evaluate(() => {
    const c = JSON.parse(localStorage.getItem('dnd:characters'))[0];
    c.classes = [{ classSlug: c.className, level: 3, subclass: c.subclass || '' },
                 { classSlug: 'wizard', level: 2, subclass: '' }];
    c.targetLevel = 5;
    localStorage.setItem('dnd:characters', JSON.stringify([c]));
    return c.id;
  });
  await p.goto(B + '#/characters/' + id);
  await p.reload();
  await p.waitForSelector('#level-range');
  const min = await p.$eval('#level-range', el => Number(el.min));
  if (min !== 3) throw new Error('min sollte 3 sein (2 Magier + 1), ist ' + min);
  const note = await p.textContent('#level-slider-note');
  if (!/übrigen Klassen bleiben/.test(note)) throw new Error('kein Multiklassen-Hinweis');
});

await step('kein horizontaler Overflow', async () => {
  const o = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
  if (o) throw new Error('Seite läuft über');
});

await p.screenshot({ path: shot("limits.png") });
await b.close();
console.log('\nERRORS (' + errs.length + '):');
errs.forEach(e => console.log('  ' + e));
process.exit(errs.length ? 1 : 0);
