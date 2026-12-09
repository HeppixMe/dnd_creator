import { BASE, BROWSER } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=BASE + "/index.html";
const CID='bigdice';
const CHAR={id:CID,name:'Würfeltest',className:'fighter',targetLevel:3,
  abilities:{strength:15,dexterity:14,constitution:13,intelligence:12,wisdom:10,charisma:8},
  race:'human',background:'soldier',skillProficiencies:[],languages:[],
  inventory:[],knownSpellIds:[],notes:[],hp:{current:20,max:28,temp:0},
  currency:{cp:0,sp:0,ep:0,gp:0,pp:0},conditions:[]};
const b=await chromium.launch(BROWSER);
const errs=[];
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+e.message.split('\n')[0]);errs.push(l)}};

async function open(ctxOpts={}){
  const ctx=await b.newContext(Object.assign({viewport:{width:1500,height:950}},ctxOpts));
  const p=await ctx.newPage();
  p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
  p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text())});
  await p.goto(B);
  await p.evaluate(c=>{localStorage.clear();localStorage.setItem('dnd:characters',JSON.stringify([c]));localStorage.removeItem('dnd:playLayout')},CHAR);
  await p.goto(B+'#/characters/'+CID+'/play');
  await p.waitForSelector('.dice-bowl',{state:'attached'});
  return {ctx,p};
}
// Fertig, sobald je Würfel eine Ergebnisfläche markiert ist. Beim W4 zählt die
// oberste Ecke: dort tragen die Zahlen an dieser Ecke `is-top-label`.
const settled=(p,n)=>p.waitForFunction((n)=>
  [...document.querySelectorAll('#dice-bowl-floor .die3d')]
    .filter(e=>e.querySelector('.die3d-face.is-top, .is-top-label')).length>=n,n,{timeout:15000});

const {p}=await open();

await step('geworfene Würfel sind deutlich größer als die in der Leiste', async()=>{
  await p.click('.die-slot[data-die="20"]');
  await settled(p,1);
  const thrown=await p.$eval('#dice-bowl-floor .die3d',e=>parseFloat(getComputedStyle(e).getPropertyValue('--die-size')));
  const rail=await p.$eval('#dice-rail .die3d',e=>parseFloat(getComputedStyle(e).getPropertyValue('--die-size')));
  if(!(thrown>=90)) throw new Error('geworfen nur '+thrown+'px');
  if(!(rail>=60)) throw new Error('Leiste nur '+rail+'px');
  if(!(thrown>rail*1.4)) throw new Error(`kein klarer Unterschied: ${thrown} vs ${rail}`);
});

await step('genau eine Fläche ist als Ergebnis markiert und zeigt den Wurf', async()=>{
  await p.click('#dice-clear'); await p.waitForTimeout(200);
  for(const d of [4,6,8,10,12,20,100]){ await p.click(`.die-slot[data-die="${d}"]`); await p.waitForTimeout(300); }
  await settled(p,7);
  // Nicht nur einmal abtasten: die Ruecken-Ausblendung wird waehrend der
  // Einrast-Drehung Bild fuer Bild neu bewertet, und ein von einem spaeteren
  // Wuerfel angestossener Koerper dreht sich danach noch einmal nach.
  await p.waitForFunction(() => {
    const dice = [...document.querySelectorAll('#dice-bowl-floor .die3d')];
    return dice.length === 7 && dice.every((e) => {
      if (e.dataset.die === '4') return e.querySelector('.is-top-label');
      const t = e.querySelector('.die3d-face.is-top');
      return t && getComputedStyle(t).visibility === 'visible';
    });
  }, null, { timeout: 8000 });
  // Beim W4 steht das Ergebnis an der obersten Ecke: dieselbe Zahl auf den
  // drei oberen Flächen, markiert über `is-top-label`.
  const info=await p.$$eval('#dice-bowl-floor .die3d',els=>els.map(e=>{
    if(e.dataset.die==='4'){
      const ls=[...e.querySelectorAll('.is-top-label')];
      return {die:'4',tops:new Set(ls.map(l=>l.textContent)).size,label:ls[0]?.textContent,visible:'visible',n:ls.length};
    }
    return {
      die:e.dataset.die,
      tops:e.querySelectorAll('.die3d-face.is-top').length,
      label:e.querySelector('.die3d-face.is-top')?.textContent,
      visible:e.querySelector('.die3d-face.is-top')?getComputedStyle(e.querySelector('.die3d-face.is-top')).visibility:null,
    };
  }));
  if(info.length!==7) throw new Error('nur '+info.length+' Würfel');
  for(const i of info){
    if(i.tops!==1) throw new Error(`W${i.die}: ${i.tops} markierte Flächen/Zahlen`);
    if(i.visible!=='visible') throw new Error(`W${i.die}: markierte Fläche nicht sichtbar`);
  }
  // Die markierte Zahl muss die aus der Summenzeile sein.
  const sum=await p.textContent('#dice-sum');
  for(const i of info){
    // Beim W100 ist die Beschriftung zweistellig ("00", "70"), die Summenzeile
    // nennt die Zahl ohne fuehrende Null - vor dem Vergleich also angleichen.
    const zahl=String(Number(i.label));
    const want=new RegExp(`d${i.die}: ${zahl}(\\D|$)`);
    if(!want.test(sum)) throw new Error(`W${i.die}: markiert "${i.label}", Summenzeile sagt: ${sum.replace(/\s+/g,' ')}`);
  }
});

// Winkel der Beschriftung auf dem Bildschirm, in Grad gegenüber der
// Waagerechten. Zwei 1x1-Sonden im lokalen System der Beschriftung: ein Punkt
// hat auch unter Drehung dieselbe Mitte wie sein Rechteck, die Verbindung
// beider Punkte liefert also den tatsächlich gerenderten Winkel.
const labelTilts=(page)=>page.evaluate(()=>{
  const out=[];
  for(const e of document.querySelectorAll('#dice-bowl-floor .die3d')){
    const s=e.querySelector('.die3d-face.is-top .die3d-label');
    if(!s) continue;
    const mk=(left)=>{const d=document.createElement('i');
      d.style.cssText='position:absolute;left:'+left+'px;top:0;width:1px;height:1px;';
      s.appendChild(d); const r=d.getBoundingClientRect(); s.removeChild(d);
      return {x:r.x+r.width/2,y:r.y+r.height/2};};
    const prev=s.style.position; s.style.position='relative';
    const p1=mk(0), p2=mk(20);
    s.style.position=prev;
    out.push({die:e.dataset.die, val:s.textContent,
              tilt:Math.round(Math.atan2(p2.y-p1.y,p2.x-p1.x)*180/Math.PI*10)/10});
  }
  return out;
});

// Warten, bis wirklich nichts mehr rollt: ein von einem spaeteren Wuerfel
// angestossener Koerper dreht sich noch nach und richtet seine Zahl erst
// beim endgueltigen Liegenbleiben wieder auf.
// Wichtig: die GERECHNETE Drehung des Koerpers mitnehmen. Die Inline-Angabe
// steht schon am Ziel, waehrend die Einrast-Animation noch laeuft - wer nur
// sie prueft, misst mitten in der Drehung.
const waitStill=(page)=>page.waitForFunction((tok)=>{
  const dice=[...document.querySelectorAll('#dice-bowl-floor .die3d')];
  if(!dice.length) return false;
  // Die Einrast-Drehung ist eine CSS-Transition. Ihre Zwischenwerte
  // unterscheiden sich gegen Ende nur noch um Bruchteile, weshalb die reine
  // Vergleichspruefung darin zu frueh zuschlagen konnte - unter Last blieb
  // der Wuerfel dann messbar schief stehen (gesehen: W8 um 6,5 Grad). Der
  // Browser weiss selbst, ob noch etwas laeuft.
  //
  // Nur der KOERPER zaehlt: an der Huelle haengt zusaetzlich die
  // Landeanimation "die-landed", und weil die Wuerfel zeitversetzt landen,
  // laeuft fast immer irgendeine davon - auf "nirgends mehr eine Animation"
  // zu warten lief deshalb in die Zeitueberschreitung. Auf den Winkel der
  // Beschriftung wirkt sie ohnehin nicht.
  for(const e of dice){
    const body=e.querySelector('.die3d-body');
    if(body&&typeof body.getAnimations==='function'
       &&body.getAnimations().some(a=>a.playState==='running'||a.playState==='pending')) return false;
  }
  const pos=dice.map(e=>e.style.left+'|'+e.style.top+'|'+e.style.transform
      +'|'+getComputedStyle(e.querySelector('.die3d-body')).transform).join(';');
  // Zaehler je Aufruf, nicht global: sonst zaehlt ein frueherer Aufruf mit
  // und die Prüfung ist sofort "stabil".
  const st=window.__stable&&window.__stable.tok===tok?window.__stable:(window.__stable={tok});
  if(st.pos===pos){ st.n=(st.n||0)+1; } else { st.pos=pos; st.n=0; }
  return st.n>=12;   // ~12 Prüfungen (600 ms) ohne jede Änderung
},Math.random(),{timeout:20000,polling:50});

// Ruhe plus ein Sicherheitsabstand: die Einrast-Drehung laeuft als
// CSS-Transition weiter, deren Zwischenwerte sich gegen Ende nur noch
// winzig unterscheiden - die Stabilitaetspruefung allein kann darin zu
// frueh zuschlagen.
const waitSettled=async(page)=>{ await waitStill(page); await page.waitForTimeout(600); };

await step('die Zahl der gefallenen Fläche steht aufrecht', async()=>{
  await waitSettled(p);
  const bad=(await labelTilts(p)).filter(x=>Math.abs(x.tilt)>6);
  if(bad.length) throw new Error('schief: '+bad.map(x=>`W${x.die}=${x.val} um ${x.tilt}°`).join(', '));
});

await step('aufrecht bleibt es über viele Würfe und alle Körper', async()=>{
  let worst=0;
  for(const d of [4,6,8,10,12,20,100]){
    for(let i=0;i<2;i++){
      await p.click('#dice-clear'); await p.waitForTimeout(150);
      await p.click(`.die-slot[data-die="${d}"]`);
      await settled(p,1);
      await waitSettled(p);
      for(const x of await labelTilts(p)){
        worst=Math.max(worst,Math.abs(x.tilt));
        if(Math.abs(x.tilt)>6) throw new Error(`W${x.die}=${x.val} um ${x.tilt}° verdreht`);
      }
    }
  }
  console.log('       (größte Schieflage über 14 Würfe: ' + worst + '°)');
});

await step('die markierte Fläche hebt sich farblich ab', async()=>{
  const c=await p.$$eval('#dice-bowl-floor .die3d',els=>{
    const e=els[0];
    const top=getComputedStyle(e.querySelector('.die3d-face.is-top'));
    const other=getComputedStyle([...e.querySelectorAll('.die3d-face:not(.is-top)')][0]);
    return {top:top.backgroundImage, other:other.backgroundImage,
            // Die Hervorhebung vergrößert die Zahl per scale() (die Schriftgröße
            // bleibt, damit die Zahl nicht im Flächenzuschnitt springt).
            topSize:new DOMMatrixReadOnly(getComputedStyle(e.querySelector('.die3d-face.is-top .die3d-label')).transform).a,
            otherSize:new DOMMatrixReadOnly(getComputedStyle(e.querySelector('.die3d-face:not(.is-top) .die3d-label')).transform).a};
  });
  if(c.top===c.other) throw new Error('gleiche Farbe wie die übrigen Flächen');
  if(!(c.topSize>c.otherSize)) throw new Error(`Zahl nicht größer: ${c.topSize} vs ${c.otherSize}`);
});

await step('ein neuer Wurf nimmt die alte Markierung weg', async()=>{
  await p.click('#dice-clear'); await p.waitForTimeout(200);
  await p.click('.die-slot[data-die="20"]');
  await settled(p,1);
  const before=await p.$eval('#dice-bowl-floor .die3d-face.is-top',e=>e.textContent);
  const h0=await p.$$eval('#dice-history li',e=>e.length);

  // Der Wurf wird aus der Zeigergeschwindigkeit beim Loslassen abgeleitet.
  // Playwrights mouse.move kommt hier nur alle paar hundert Millisekunden
  // durch (der Physik-Loop haelt den Hauptthread besetzt), womit selbst eine
  // weite Bewegung als gemaechliches Verschieben gilt. Deshalb die Ereignisse
  // direkt und mit kontrollierten Abstaenden ausloesen - so ist die gepruefte
  // Geschwindigkeit die, die gemeint ist, statt eine zufaellige.
  const cleared = await p.evaluate(async () => {
    const el = document.querySelector('#dice-bowl-floor .die3d');
    const r = el.getBoundingClientRect();
    const x = r.x + r.width / 2, y = r.y + r.height / 2;
    const fire = (type, cx, cy) => el.dispatchEvent(new PointerEvent(type, {
      bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1,
      clientX: cx, clientY: cy,
    }));
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    fire('pointerdown', x, y);
    await wait(120);
    fire('pointermove', x + 20, y + 10);
    await wait(120);
    fire('pointermove', x + 40, y + 20);
    // Grosser Schritt kurz vor dem Loslassen = echte Wurfgeschwindigkeit.
    await wait(40);
    fire('pointermove', x + 340, y + 150);
    const marks = document.querySelectorAll('#dice-bowl-floor .die3d-face.is-top').length;
    fire('pointerup', x + 340, y + 150);
    return marks;
  });
  if(cleared!==0) throw new Error('alte Markierung bleibt während des Wurfs stehen');

  await settled(p,1);
  const after=await p.$eval('#dice-bowl-floor .die3d-face.is-top',e=>e.textContent);
  const sum=await p.textContent('#dice-sum');
  if(!new RegExp(`d20: ${after}(\\D|$)`).test(sum)) throw new Error(`nach dem zweiten Wurf: markiert ${after}, Summe ${sum.replace(/\s+/g,' ')}`);
  // Es muss wirklich neu gewuerfelt worden sein (sonst pruefte der Test nur
  // ein Verschieben): der Verlauf bekommt je Wurf genau einen Eintrag.
  const h1=await p.$$eval('#dice-history li',e=>e.length);
  if(h1-h0!==1) throw new Error('kein neuer Wurf im Verlauf: '+h0+' -> '+h1);
  console.log('       (erster Wurf ' + before + ', zweiter ' + after + ')');
});

await step('nur verschieben ändert das Ergebnis nicht und markiert es weiter', async()=>{
  await p.click('#dice-clear'); await p.waitForTimeout(200);
  await p.click('.die-slot[data-die="20"]');
  await settled(p,1);
  const before=await p.$eval('#dice-bowl-floor .die3d-face.is-top',e=>e.textContent);
  const box=await p.$eval('#dice-bowl-floor .die3d',e=>{const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}});
  // Langsam ziehen und stehend loslassen: das ist Verschieben, kein Wurf.
  await p.mouse.move(box.x,box.y); await p.mouse.down();
  for(let i=1;i<=10;i++){ await p.mouse.move(box.x+i*12,box.y+i*6); await p.waitForTimeout(60); }
  await p.waitForTimeout(400);
  await p.mouse.up();
  await settled(p,1);
  const after=await p.$eval('#dice-bowl-floor .die3d-face.is-top',e=>e.textContent);
  if(after!==before) throw new Error(`Wert hat sich beim Verschieben geändert: ${before} -> ${after}`);
  const n=await p.$$eval('#dice-bowl-floor .die3d-face.is-top',e=>e.length);
  if(n!==1) throw new Error(n+' markierte Flächen');
});

await step('die Würfel bleiben im Bild', async()=>{
  const out=await p.evaluate(()=>{
    const bad=[];
    for(const e of document.querySelectorAll('#dice-bowl-floor .die3d')){
      const r=e.getBoundingClientRect();
      if(r.left<-8||r.top<-8||r.right>innerWidth+8||r.bottom>innerHeight+8) bad.push(e.dataset.die);
    }
    return bad;
  });
  if(out.length) throw new Error('ragen aus dem Bild: W'+out.join(', W'));
  const o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  if(o>2) throw new Error('horizontaler Overflow '+o+'px');
});

await step('mit reduzierter Bewegung wird die Fläche ebenfalls markiert', async()=>{
  const {ctx,p:q}=await open({reducedMotion:'reduce'});
  await q.click('.die-slot[data-die="12"]');
  await q.waitForTimeout(1200);
  const n=await q.$$eval('#dice-bowl-floor .die3d-face.is-top',e=>e.length);
  if(n!==1) throw new Error(n+' markierte Flächen');
  const anim=await q.$eval('#dice-bowl-floor .die3d',e=>getComputedStyle(e).animationName);
  if(anim!=='none') throw new Error('Pulsieren trotz reduzierter Bewegung: '+anim);
  await ctx.close();
});

await step('mobil passen die größeren Würfel noch in die Spalte', async()=>{
  const {ctx,p:m}=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await m.click('[data-mtab="dice"]'); await m.waitForTimeout(250);
  await m.click('.die-slot[data-die="20"]');
  await m.waitForFunction(()=>document.querySelectorAll('#dice-bowl-floor .die3d-face.is-top').length>0,null,{timeout:12000});
  const o=await m.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  if(o>2) throw new Error('horizontaler Overflow '+o+'px');
  await ctx.close();
});

console.log('\nERRORS ('+errs.length+'):');
errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
