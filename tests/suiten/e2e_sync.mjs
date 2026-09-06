import { BASE, PHP_BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=PHP_BASE + "/index.html";
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const errs=[];
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+e.message.slice(0,300).replace(/\n/g,' | '));errs.push(l)}};

// Jedes "Gerät" ist ein eigener Browser-Kontext: eigener localStorage,
// eigene Cookies - genau wie zwei echte Geräte.
async function device(name){
  const ctx=await b.newContext({viewport:{width:1300,height:900}});
  const p=await ctx.newPage();
  p.on('pageerror',e=>errs.push(name+' PAGEERROR: '+e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/favicon|sw\.js/.test(m.text()))errs.push(name+' CONSOLE: '+m.text())});
  return {ctx,p};
}
const U='syncuser'+Math.floor(Math.random()*1e6);
const PW='geheim12345';

async function signUp(p){
  await p.goto(B); await p.waitForSelector('#auth-form');
  if(!/Konto anlegen/.test(await p.textContent('.auth-card h1'))) { await p.click('#auth-switch'); await p.waitForTimeout(250); }
  await p.fill('#auth-user',U); await p.fill('#auth-pass',PW);
  await p.click('#auth-form button[type=submit]');
  await p.waitForSelector('.dashboard-more',{timeout:10000});
}
async function signIn(p){
  await p.goto(B); await p.waitForSelector('#auth-form');
  if(/Konto anlegen/.test(await p.textContent('.auth-card h1'))) { await p.click('#auth-switch'); await p.waitForTimeout(200); }
  await p.fill('#auth-user',U); await p.fill('#auth-pass',PW);
  await p.click('#auth-form button[type=submit]');
  await p.waitForSelector('.dashboard-more',{timeout:10000});
}
const chars=(p)=>p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:characters')||'[]').map(c=>c.name).sort());
async function addChar(p,name,extra={}){
  await p.evaluate(({name,extra})=>{
    const S=window.DND_STORE;
    S.upsert(S.KEYS.characters, Object.assign({
      id:name.toLowerCase(), name, className:'fighter', targetLevel:1,
      abilities:{strength:15,dexterity:14,constitution:13,intelligence:12,wisdom:10,charisma:8},
      race:'human', background:'soldier', skillProficiencies:[], languages:[],
      inventory:[], knownSpellIds:[], notes:[], hp:{current:10,max:10,temp:0},
      currency:{cp:0,sp:0,ep:0,gp:0,pp:0}, conditions:[],
    }, extra));
  },{name,extra});
  await p.waitForTimeout(2200);   // Debounce + Upload
}

const A=await device('A');
const C=await device('B');

await step('Konto anlegen und einen Charakter erstellen', async()=>{
  await signUp(A.p);
  await addChar(A.p,'Alpha');
  const s=await A.p.evaluate(()=>window.DND_SYNC.state);
  if(s.status!=='ok') throw new Error('Status: '+JSON.stringify(s));
});

await step('zweites Gerät sieht den Charakter nach dem Anmelden', async()=>{
  await signIn(C.p);
  await C.p.waitForTimeout(1500);
  const list=await chars(C.p);
  if(JSON.stringify(list)!==JSON.stringify(['Alpha'])) throw new Error('B sieht: '+JSON.stringify(list));
  await C.p.goto(B+'#/'); await C.p.waitForSelector('.card-grid');
  if(!/Alpha/.test(await C.p.textContent('.card-grid'))) throw new Error('nicht im Dashboard sichtbar');
});

await step('beide Geräte behalten ihre eigenen neuen Charaktere', async()=>{
  await addChar(C.p,'Beta');
  await addChar(A.p,'Gamma');
  await A.p.evaluate(()=>window.DND_SYNC.syncNow()); await A.p.waitForTimeout(1200);
  await C.p.evaluate(()=>window.DND_SYNC.syncNow()); await C.p.waitForTimeout(1200);
  await A.p.evaluate(()=>window.DND_SYNC.syncNow()); await A.p.waitForTimeout(1200);
  const a=await chars(A.p), c=await chars(C.p);
  const want=JSON.stringify(['Alpha','Beta','Gamma']);
  if(JSON.stringify(a)!==want) throw new Error('A: '+JSON.stringify(a));
  if(JSON.stringify(c)!==want) throw new Error('B: '+JSON.stringify(c));
});

await step('die zuletzt bearbeitete Fassung gewinnt', async()=>{
  await A.p.evaluate(()=>{const S=window.DND_STORE;const c=S.get(S.KEYS.characters,'alpha');c.hp.current=3;S.upsert(S.KEYS.characters,c)});
  await A.p.waitForTimeout(2200);
  await C.p.evaluate(()=>window.DND_SYNC.syncNow()); await C.p.waitForTimeout(1200);
  const hp=await C.p.evaluate(()=>window.DND_STORE.get('dnd:characters','alpha').hp.current);
  if(hp!==3) throw new Error('B hat hp='+hp);
});

await step('eine Löschung wandert mit und kommt nicht zurück', async()=>{
  await C.p.evaluate(()=>window.DND_STORE.remove('dnd:characters','beta'));
  await C.p.waitForTimeout(2200);
  await A.p.evaluate(()=>window.DND_SYNC.syncNow()); await A.p.waitForTimeout(1200);
  let a=await chars(A.p);
  if(a.includes('Beta')) throw new Error('A hat Beta noch: '+JSON.stringify(a));
  // Und der Grabstein hält auch dem nächsten Durchlauf stand.
  await C.p.evaluate(()=>window.DND_SYNC.syncNow()); await C.p.waitForTimeout(1000);
  await A.p.evaluate(()=>window.DND_SYNC.syncNow()); await A.p.waitForTimeout(1000);
  a=await chars(A.p);
  if(a.includes('Beta')) throw new Error('Beta ist wieder aufgetaucht: '+JSON.stringify(a));
});

await step('die Anordnung der Spielfläche wandert mit dem Konto', async()=>{
  // Auf Gerät A eine Spalte auf feste Breite stellen ...
  await A.p.goto(B+'#/'); await A.p.waitForSelector('.card-grid a');
  const id=await A.p.$eval('.card-grid a',e=>e.getAttribute('href').split('/').pop());
  await A.p.goto(B+'#/characters/'+id+'/play'); await A.p.waitForSelector('.play-layout');
  await A.p.click('#layout-toggle'); await A.p.waitForSelector('[data-col-mode]');
  await A.p.click('[data-col-mode="lookup"][data-mode="fixed"]');
  await A.p.waitForTimeout(2500);
  const wanted=await A.p.evaluate(()=>JSON.parse(localStorage.getItem('dnd:playLayout')).modes.lookup);
  if(wanted!=='fixed') throw new Error('A hat nicht gespeichert');
  // ... und auf Gerät B muss sie danach ebenfalls fest sein.
  await C.p.evaluate(()=>window.DND_SYNC.syncNow()); await C.p.waitForTimeout(1200);
  const got=await C.p.evaluate(()=>(JSON.parse(localStorage.getItem('dnd:playLayout')||'{}').modes||{}).lookup);
  if(got!=='fixed') throw new Error('B sieht: '+got);
});

await step('Abmelden räumt das Gerät und Anmelden holt alles zurück', async()=>{
  await C.p.goto(B+'#/'); await C.p.waitForSelector('#nav-logout');
  await C.p.click('#nav-logout');
  await C.p.waitForSelector('#auth-form',{timeout:10000});
  const left=await chars(C.p);
  if(left.length) throw new Error('nach dem Abmelden noch da: '+JSON.stringify(left));
  await signIn(C.p); await C.p.waitForTimeout(1500);
  const back=await chars(C.p);
  if(JSON.stringify(back)!==JSON.stringify(['Alpha','Gamma'])) throw new Error('zurück: '+JSON.stringify(back));
});

await step('ein anderes Konto erbt die Charaktere nicht', async()=>{
  const U2='syncuser'+Math.floor(Math.random()*1e6);
  await C.p.goto(B+'#/'); await C.p.waitForSelector('#nav-logout');
  await C.p.click('#nav-logout'); await C.p.waitForSelector('#auth-form',{timeout:10000});
  if(!/Konto anlegen/.test(await C.p.textContent('.auth-card h1'))) await C.p.click('#auth-switch');
  await C.p.waitForTimeout(200);
  await C.p.fill('#auth-user',U2); await C.p.fill('#auth-pass',PW);
  await C.p.click('#auth-form button[type=submit]');
  await C.p.waitForSelector('.dashboard-more',{timeout:10000});
  await C.p.waitForTimeout(1500);
  const list=await chars(C.p);
  if(list.length) throw new Error('fremdes Konto sieht: '+JSON.stringify(list));
});

await step('Einstellungen zeigen den Abgleich-Status', async()=>{
  await A.p.goto(B+'#/settings'); await A.p.waitForSelector('.sync-status');
  const t=await A.p.textContent('.page');
  if(!/Abgeglichen|abgeglichen/.test(t)) throw new Error('kein Status: '+t.slice(0,200));
  if(!await A.p.$('#sync-now')) throw new Error('Knopf fehlt');
});

await step('ohne Anmeldung funktioniert die App weiter rein lokal', async()=>{
  const D=await device('C');
  await D.p.goto(BASE + "/index.html");
  await D.p.waitForSelector('.card-grid, .page');
  if(await D.p.$('#auth-form')) throw new Error('Anmeldeschranke auf reinem Statik-Server');
  const active=await D.p.evaluate(()=>window.DND_SYNC.isActive());
  if(active) throw new Error('Abgleich läuft ohne Backend');
  await D.ctx.close();
});

console.log('\nERRORS ('+errs.length+'):');
errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
