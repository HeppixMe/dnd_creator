// Persönlichkeitsmerkmal, Ideal, Bindung und Makel: Daten, der neue Schritt
// im Assistenten, der Weg auf den Bogen und das Zurückschreiben aus dem
// Bogen. Bis zu dieser Fassung fehlte die ganze Stufe der Erstellung.
import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";

const b = await chromium.launch(BROWSER);
const p = await b.newPage({viewport:{width:1400,height:950}});
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); }
  catch (e) { console.log('  FAIL ' + l + ' :: ' + String(e.message).split(String.fromCharCode(10)).slice(0,3).join(' | ')); errs.push(l); } };

await p.goto(B);
await p.waitForFunction(() => window.DND_PERSONA && window.DND_DATA?.backgrounds?.length);

// --- Daten ---------------------------------------------------------------
await step('jeder der 13 klassischen Hintergründe hat alle vier Tabellen', async () => {
  const r = await p.evaluate(() => {
    const soll = ['acolyte','charlatan','criminal','entertainer','folk-hero','guild-artisan','hermit',
      'noble','outlander','sage','sailor','soldier','urchin'];
    const fehler = [];
    for (const slug of soll) {
      const bg = window.DND_DATA.backgrounds.find((x) => x.slug === slug);
      if (!bg) { fehler.push(slug + ': Hintergrund fehlt'); continue; }
      if (!window.DND_PERSONA.hatEigene(slug)) { fehler.push(slug + ': keine eigene Tabelle'); continue; }
      if ((bg.personalityTraits || []).length !== 8) fehler.push(slug + ': ' + (bg.personalityTraits || []).length + ' Merkmale');
      for (const k of ['ideals','bonds','flaws']) {
        if ((bg[k] || []).length !== 6) fehler.push(slug + '.' + k + ': ' + (bg[k] || []).length);
      }
    }
    return fehler;
  });
  if (r.length) throw new Error(r.join(' | '));
});

await step('kein Eintrag ist leer oder doppelt', async () => {
  const r = await p.evaluate(() => {
    const fehler = [];
    for (const bg of window.DND_DATA.backgrounds) {
      for (const k of ['personalityTraits','ideals','bonds','flaws']) {
        const arr = bg[k];
        if (!Array.isArray(arr)) continue;
        if (arr.some((t) => !t || !t.trim())) fehler.push(bg.slug + '.' + k + ': leerer Eintrag');
        if (new Set(arr).size !== arr.length) fehler.push(bg.slug + '.' + k + ': doppelter Eintrag');
      }
    }
    return fehler;
  });
  if (r.length) throw new Error(r.join(' | '));
});

await step('jedes Ideal trägt einen Gesinnungsbezug', async () => {
  const r = await p.evaluate(() => {
    const erlaubt = /\((Rechtschaffen|Chaotisch|Gut|Böse|Neutral|Beliebig)\)$/;
    const fehler = [];
    for (const bg of window.DND_DATA.backgrounds) {
      for (const t of bg.ideals || []) if (!erlaubt.test(t.trim())) fehler.push(bg.slug + ': ' + t);
    }
    return fehler.slice(0, 5);
  });
  if (r.length) throw new Error(r.join(' | '));
});

await step('Hintergründe ohne eigene Tabelle bekommen die allgemeine', async () => {
  const r = await p.evaluate(() => {
    const ohne = window.DND_DATA.backgrounds.find((b) => !window.DND_PERSONA.hatEigene(b.slug));
    if (!ohne) return { keine: true };
    const t = window.DND_PERSONA.fuer(ohne.slug);
    return { slug: ohne.slug, traits: t.traits.length, ideals: t.ideals.length, bonds: t.bonds.length, flaws: t.flaws.length };
  });
  if (r.keine) throw new Error('kein Hintergrund ohne eigene Tabelle vorhanden - Test prüft nichts');
  if (r.traits !== 8 || r.ideals !== 6 || r.bonds !== 6 || r.flaws !== 6) throw new Error(JSON.stringify(r));
});

// --- Schritt im Assistenten ---------------------------------------------
await step('der Schritt "personality" steht im Ablauf vor der Übersicht', async () => {
  const r = await p.evaluate(() => {
    const d = window.DND_WIZARD.emptyDraft();
    d.className = 'fighter'; d.race = 'human'; d.targetLevel = 1;
    return window.DND_WIZARD.buildSteps(d);
  });
  const i = r.indexOf('personality'), j = r.indexOf('review');
  if (i < 0) throw new Error('Schritt fehlt: ' + r.join(','));
  if (!(i < j)) throw new Error('falsche Reihenfolge: ' + r.join(','));
});

await step('die Schnellerstellung füllt alle vier Angaben', async () => {
  const r = await p.evaluate(() => {
    const d = window.DND_WIZARD.emptyDraft();
    d.className = 'cleric'; d.race = 'dwarf-hill'; d.targetLevel = 1;
    window.DND_WIZARD.autoFill(d);
    return { t: d.personalityTrait, i: d.ideal, b: d.bond, f: d.flaw };
  });
  for (const [k, v] of Object.entries(r)) if (!v || !String(v).trim()) throw new Error('leer: ' + k);
});

await step('der Schritt zeigt die Tabellen des gewählten Hintergrunds', async () => {
  await p.goto(B);
  await p.evaluate(() => localStorage.clear());
  await p.goto(B + '#/characters/new');
  await p.waitForSelector('#w-continue', {timeout:20000});
  await p.getByRole('button', { name: /^Kämpfer/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByRole('button', { name: /^Mensch/ }).first().click().catch(() => {});
  await p.waitForTimeout(300);
  await p.click('#w-continue');
  await p.waitForTimeout(400);
  // Über den Entwurf direkt zum Schritt springen: der Weg dorthin führt sonst
  // durch acht Auswahlseiten, die diese Suite nicht prüft.
  await p.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('dnd:wizardDraft') || '{}');
    d.background = 'soldier';
    localStorage.setItem('dnd:wizardDraft', JSON.stringify(d));
  });
  // Neu laden statt neu navigieren: dieselbe Adresse loest im Hash-Router
  // kein Neuzeichnen aus. Seit v1.8.0 kommt der Assistent dabei an der
  // Stelle wieder hoch, an der man war - also direkt im Schrittfluss und
  // nicht mehr auf dem Startbildschirm.
  await p.reload();
  await p.waitForSelector('.wizard-page', {timeout:20000});
  await p.waitForTimeout(400);
  const weiter = await p.$('#w-continue');
  if (weiter) { await weiter.click(); await p.waitForTimeout(400); }
  // "Weiter" so lange, bis der Persönlichkeitsschritt da ist.
  for (let i = 0; i < 12 && !(await p.$('[data-persona="ideal"]')); i++) {
    const n = await p.$('#w-next');
    if (!n) break;
    await n.click(); await p.waitForTimeout(350);
  }
  if (!(await p.$('[data-persona="ideal"]'))) throw new Error('Schritt nicht erreicht');
  const anzahl = await p.$$eval('.persona-opt', (els) => els.length);
  if (anzahl !== 26) throw new Error('Vorschläge: ' + anzahl);
  const felder = await p.$$eval('[data-persona]', (els) => els.map((e) => e.dataset.persona).sort());
  if (felder.join(',') !== 'bond,flaw,ideal,personalityTrait') throw new Error(felder.join(','));
});

await step('ein Klick auf einen Vorschlag füllt das Feld', async () => {
  const text = await p.$eval('[data-pick="ideal"]', (e) => e.dataset.text);
  await p.click('[data-pick="ideal"]');
  await p.waitForTimeout(300);
  const wert = await p.$eval('[data-persona="ideal"]', (e) => e.value);
  if (wert !== text) throw new Error(wert + ' != ' + text);
  const gespeichert = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:wizardDraft') || '{}').ideal);
  if (gespeichert !== text) throw new Error('nicht gespeichert: ' + gespeichert);
});

await step('der Würfelknopf trifft immer einen Eintrag der Tabelle', async () => {
  const liste = await p.$$eval('[data-pick="flaw"]', (els) => els.map((e) => e.dataset.text));
  for (let i = 0; i < 5; i++) {
    await p.click('[data-wuerfel="flaw"]');
    await p.waitForTimeout(250);
    const wert = await p.$eval('[data-persona="flaw"]', (e) => e.value);
    if (!liste.includes(wert)) throw new Error('nicht aus der Tabelle: ' + wert);
  }
});

await step('freier Text bleibt stehen und wird gespeichert', async () => {
  await p.fill('[data-persona="bond"]', 'Mein Hund heißt Knopf.');
  await p.waitForTimeout(300);
  const gespeichert = await p.evaluate(() => JSON.parse(localStorage.getItem('dnd:wizardDraft') || '{}').bond);
  if (gespeichert !== 'Mein Hund heißt Knopf.') throw new Error(String(gespeichert));
});

// --- Bogen ---------------------------------------------------------------
await step('die vier Angaben stehen beschriftet im Bogen', async () => {
  await p.goto(B);
  const r = await p.evaluate(async () => {
    const c = { id:'pers1', name:'Prüfling', className:'fighter', classes:[{classSlug:'fighter',level:1,subclass:''}],
      abilities:{strength:15,dexterity:14,constitution:13,intelligence:12,wisdom:10,charisma:8},
      race:'human', background:'soldier', skillProficiencies:[], languages:['Gemeinsprache'],
      inventory:[], knownSpellIds:[], notes:[], hp:{current:12,max:12,temp:0},
      currency:{cp:0,sp:0,ep:0,gp:0,pp:0}, conditions:[],
      personalityTrait:'Ich stehe gerade, auch wenn niemand hinsieht.',
      ideal:'Pflicht. Ich tue, wozu ich mich verpflichtet habe. (Rechtschaffen)',
      bond:'Meine Einheit ist meine Familie, auch die Toten.',
      flaw:'Ich werde unruhig, wenn zu lange nichts geschieht.',
      backstory:'Zwölf Jahre an der Grenze.' };
    const bytes = await window.DND_SHEET.fillSheet(c);
    const doc = await PDFLib.PDFDocument.load(bytes);
    return doc.getForm().getTextField('BACKSTORY / PERSONALITY').getText() || '';
  });
  for (const s of ['Persönlichkeitsmerkmal: Ich stehe gerade', 'Ideal: Pflicht.',
                   'Bindung: Meine Einheit', 'Makel: Ich werde unruhig', 'Zwölf Jahre an der Grenze.']) {
    if (!r.includes(s)) throw new Error('fehlt im Feld: ' + s + ' :: ' + r.slice(0, 200));
  }
  // Die vier Angaben stehen vor der Geschichte.
  if (r.indexOf('Makel:') > r.indexOf('Zwölf Jahre')) throw new Error('falsche Reihenfolge im Feld');
});

await step('das Zurückschreiben trennt die Angaben wieder auf', async () => {
  const r = await p.evaluate(() => {
    const c = { background:'soldier', backstory:'', personalityTrait:'alt', ideal:'alt', bond:'alt', flaw:'alt' };
    const feature = window.DND_DATA.backgrounds.find((b) => b.slug === 'soldier')?.feature || '';
    const text = ['Persönlichkeitsmerkmal: A', 'Ideal: B', 'Bindung: C', 'Makel: D'].join('\n')
      + '\n\nMeine Geschichte.\n\n' + feature;
    window.DND_SHEETEDIT.zerlegeGeschichte(c, text);
    return c;
  });
  if (r.personalityTrait !== 'A' || r.ideal !== 'B' || r.bond !== 'C' || r.flaw !== 'D') throw new Error(JSON.stringify(r));
  if (r.backstory !== 'Meine Geschichte.') throw new Error('Geschichte: ' + JSON.stringify(r.backstory));
});

await step('das Nachschlagen zeigt die Tabellen beim Hintergrund', async () => {
  await p.goto(B + '#/compendium/backgrounds/soldier');
  await p.waitForTimeout(700);
  const txt = await p.textContent('body');
  for (const s of ['Persönlichkeitsmerkmale (W8)', 'Ideale (W6)', 'Bindungen (W6)', 'Makel (W6)']) {
    if (!txt.includes(s)) throw new Error('fehlt: ' + s);
  }
});

await step('kein horizontaler Overflow, auch mobil', async () => {
  await p.setViewportSize({width:390,height:844});
  await p.goto(B);
  await p.evaluate(() => localStorage.clear());
  await p.goto(B + '#/compendium/backgrounds/soldier');
  await p.waitForTimeout(700);
  const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (over > 1) throw new Error('Overflow: ' + over + 'px');
  await p.setViewportSize({width:1400,height:950});
});

await step('keine Konsolenfehler', async () => {
  const echte = errs.filter(e => e.startsWith('PAGEERROR') || e.startsWith('CONSOLE'));
  if (echte.length) throw new Error(echte.slice(0,2).join(' | '));
});

await b.close();
process.exit(errs.length ? 1 : 0);
