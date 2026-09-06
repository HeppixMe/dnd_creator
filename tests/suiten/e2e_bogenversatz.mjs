// Sitzt jeder Wert in seinem Kasten - auch wenn der Bogen klein gezeichnet ist?
//
// Der Fehler dahinter: die Eingabefelder der Formularebene stehen je in einer
// Textzeile ihres <section>-Kastens. Ohne `vertical-align: top` richtet der
// Browser sie an der Grundlinie dieser Zeile aus, und die Zeile ist so hoch
// wie die geerbte Schrift der Seite. Gross gezeichnet ist das Feld hoeher als
// die Zeile und nichts faellt auf; klein - wie im Spielen-Tab, wo der Bogen in
// einer schmalen Spalte steht - schob die Grundlinie jeden Wert um gut ein
// Dutzend Bildpunkte nach unten, aus seinem Kasten heraus.
import { BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";
const CID = 'bv1';
const CHAR = {id:CID,name:'Bogenheld',className:'fighter',subclass:'',targetLevel:3,
  classes:[{classSlug:'fighter',level:3,subclass:''}],
  abilities:{strength:15,dexterity:14,constitution:13,intelligence:10,wisdom:12,charisma:8},
  race:'human',background:'soldier',skillProficiencies:[],languages:[],inventory:[],
  knownSpellIds:[],notes:[],hp:{current:20,max:28,temp:0},currency:{cp:0,sp:0,ep:0,gp:5,pp:0},conditions:[]};

const b = await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const p = await b.newPage({viewport:{width:1500,height:950}});
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); }
  catch (e) { console.log('  FAIL ' + l + ' :: ' + String(e.message).split(String.fromCharCode(10)).slice(0,3).join(' | ')); errs.push(l); } };

await p.goto(B);
await p.evaluate(c => { localStorage.clear(); localStorage.setItem('dnd:characters', JSON.stringify([c])); }, CHAR);

// Groesster senkrechter Versatz zwischen einem Feld und seinem Kasten, ueber
// alle Seiten des Bogens.
const versatz = () => p.evaluate(() => {
  let max = 0, feld = null, n = 0;
  for (const el of document.querySelectorAll('.annotationLayer input, .annotationLayer textarea, .annotationLayer select')) {
    const sec = el.closest('section'); if (!sec) continue;
    n++;
    const dy = el.getBoundingClientRect().top - sec.getBoundingClientRect().top;
    if (Math.abs(dy) > Math.abs(max)) { max = dy; feld = el.name; }
  }
  return { max: +max.toFixed(2), feld, n };
});

const oeffnen = async (hash) => { await p.goto(B + hash); await p.waitForSelector('.sheet-pages[data-ready="1"]', {timeout:60000}); };

await oeffnen('#/characters/' + CID);
await step('gross gezeichnet sitzt jeder Wert in seinem Kasten', async () => {
  const v = await versatz();
  if (v.n < 300) throw new Error('nur ' + v.n + ' Felder gefunden');
  if (Math.abs(v.max) > 0.5) throw new Error(v.feld + ' um ' + v.max + 'px versetzt');
});

await oeffnen('#/characters/' + CID + '/play');
await step('klein gezeichnet ebenso (Spielen-Tab)', async () => {
  const v = await versatz();
  if (v.n < 300) throw new Error('nur ' + v.n + ' Felder gefunden');
  if (Math.abs(v.max) > 0.5) throw new Error(v.feld + ' um ' + v.max + 'px versetzt');
});

await step('der Bogen steht dort wirklich klein in der Spalte', async () => {
  const w = await p.$eval('.sheet-page', e => e.getBoundingClientRect().width);
  if (w > 500) throw new Error('Bogenbreite ' + Math.round(w) + 'px - nicht der schmale Fall');
});

await step('die Werte bleiben innerhalb der Seite', async () => {
  const raus = await p.evaluate(() => {
    const wrap = document.querySelector('.sheet-page');
    const wr = wrap.getBoundingClientRect();
    const treffer = [];
    for (const el of wrap.querySelectorAll('.annotationLayer input')) {
      const r = el.getBoundingClientRect();
      if (r.top < wr.top - 0.5 || r.bottom > wr.bottom + 0.5) treffer.push(el.name);
    }
    return treffer;
  });
  if (raus.length) throw new Error(raus.length + ' Felder ragen heraus: ' + raus.slice(0,5).join(', '));
});

await step('keine Konsolenfehler', async () => {
  const echte = errs.filter(e => e.startsWith('PAGEERROR') || e.startsWith('CONSOLE'));
  if (echte.length) throw new Error(echte.slice(0,2).join(' | '));
});

await b.close();
process.exit(errs.length ? 1 : 0);
