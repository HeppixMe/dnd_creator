import { PHP_BASE } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B=PHP_BASE + "/index.html";
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
const errs=[];
const step=async(l,fn)=>{try{await fn();console.log('  ok   '+l)}catch(e){console.log('  FAIL '+l+' :: '+String(e.message).split('\n').slice(0,3).join(' | '));errs.push(l)}};
const ctx=await b.newContext();
const p=await ctx.newPage();
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
// Die Negativ-Pruefungen loesen absichtlich 401/403/409 aus - das ist der
// Sinn der Sache und kein Defekt.
p.on('console',m=>{if(m.type()==='error'&&!/40[139]/.test(m.text()))errs.push('CONSOLE: '+m.text())});

const N='kto'+Date.now().toString(36);
const PW1='geheim12345';
const PW2='nochgeheimer99';

const registrieren=async(page,name,pw)=>{
  await page.goto(B); await page.waitForSelector('#auth-username, .auth-screen, form',{timeout:20000});
  const reg=await page.$('#show-register, [data-mode="register"]');
  if(reg) await reg.click();
  return page.evaluate(async([n,p])=>{
    const r=await fetch('api/register.php',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({username:n,password:p}),credentials:'same-origin'});
    return r.json();
  },[name,pw]);
};

await step('Konto anlegen und einen Charakter ablegen', async()=>{
  const r=await registrieren(p,N,PW1);
  if(!r.ok) throw new Error(JSON.stringify(r));
  await p.goto(B); await p.waitForTimeout(800);
  await p.evaluate(()=>{
    const c={id:'acc1',name:'Merkzettel',className:'fighter',targetLevel:1,
      classes:[{classSlug:'fighter',level:1,subclass:''}],
      abilities:{strength:15,dexterity:14,constitution:13,intelligence:12,wisdom:10,charisma:8},
      race:'human',background:'soldier',skillProficiencies:[],languages:[],inventory:[],
      knownSpellIds:[],notes:[],hp:{current:12,max:12,temp:0},currency:{},conditions:[],asiChoices:{},featChoices:{}};
    localStorage.setItem('dnd:characters',JSON.stringify([c]));
  });
  await p.goto(B+'#/settings'); await p.waitForSelector('#sync-now');
  await p.click('#sync-now'); await p.waitForTimeout(1500);
});

await step('die Einstellungen bieten beide Formulare an', async()=>{
  await p.goto(B+'#/settings'); await p.reload(); await p.waitForSelector('#form-password');
  if(!await p.$('#form-username')) throw new Error('kein Formular für den Benutzernamen');
});

await step('ein falsches aktuelles Passwort wird abgewiesen', async()=>{
  await p.fill('#pw-current','ganzfalsch1'); await p.fill('#pw-new',PW2); await p.fill('#pw-repeat',PW2);
  await p.click('#form-password button[type=submit]');
  await p.waitForFunction(()=>/stimmt nicht|fehl/i.test(document.querySelector('#pw-msg')?.textContent||''),{timeout:10000});
});

await step('zwei verschiedene neue Passwörter werden abgewiesen', async()=>{
  await p.fill('#pw-current',PW1); await p.fill('#pw-new',PW2); await p.fill('#pw-repeat',PW2+'x');
  await p.click('#form-password button[type=submit]');
  await p.waitForFunction(()=>/nicht überein/.test(document.querySelector('#pw-msg')?.textContent||''),{timeout:10000});
});

await step('mit richtigem Passwort klappt der Wechsel', async()=>{
  await p.fill('#pw-current',PW1); await p.fill('#pw-new',PW2); await p.fill('#pw-repeat',PW2);
  await p.click('#form-password button[type=submit]');
  await p.waitForFunction(()=>/geändert/.test(document.querySelector('#pw-msg')?.textContent||''),{timeout:10000});
});

await step('das alte Passwort gilt nicht mehr, das neue schon', async()=>{
  const r=await p.evaluate(async([n,alt,neu])=>{
    const versuch=async(pw)=>{
      const res=await fetch('api/login.php',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({username:n,password:pw}),credentials:'same-origin'});
      return res.status;
    };
    return {alt:await versuch(alt), neu:await versuch(neu)};
  },[N,PW1,PW2]);
  if(r.alt===200) throw new Error('das alte Passwort funktioniert noch');
  if(r.neu!==200) throw new Error('das neue Passwort funktioniert nicht: '+r.neu);
});

const N2=N+'neu';
await step('der Benutzername lässt sich ändern', async()=>{
  await p.goto(B+'#/settings'); await p.reload(); await p.waitForSelector('#form-username');
  await p.fill('#un-current',PW2); await p.fill('#un-new',N2);
  await p.click('#form-username button[type=submit]');
  await p.waitForFunction(()=>/geändert/.test(document.querySelector('#un-msg')?.textContent||''),{timeout:10000});
  const me=await p.evaluate(async()=>(await fetch('api/me.php',{credentials:'same-origin'})).json());
  if(me.username!==null && me.username===undefined) throw new Error(JSON.stringify(me));
});

await step('die Charaktere sind mitgewandert', async()=>{
  const r=await p.evaluate(async()=>(await fetch('api/sync.php',{credentials:'same-origin'})).json());
  const namen=(r.data?.characters||r.data||[]).map?.(c=>c.name) || [];
  if(!JSON.stringify(r).includes('Merkzettel')) throw new Error('Charakter weg: '+JSON.stringify(r).slice(0,200));
});

await step('anmelden geht nur noch mit dem neuen Namen', async()=>{
  const ctx2=await b.newContext(); const q=await ctx2.newPage();
  await q.goto(B);
  const r=await q.evaluate(async([alt,neu,pw])=>{
    const versuch=async(n)=>{
      const res=await fetch('api/login.php',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({username:n,password:pw}),credentials:'same-origin'});
      return res.status;
    };
    return {alt:await versuch(alt), neu:await versuch(neu)};
  },[N,N2,PW2]);
  await ctx2.close();
  if(r.alt===200) throw new Error('der alte Name funktioniert noch');
  if(r.neu!==200) throw new Error('der neue Name funktioniert nicht: '+r.neu);
});

await step('ein vergebener Name wird abgelehnt', async()=>{
  const ctx3=await b.newContext(); const q=await ctx3.newPage();
  const belegt='belegt'+Date.now().toString(36);
  await q.goto(B);
  await q.evaluate(async([n,p])=>fetch('api/register.php',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({username:n,password:p}),credentials:'same-origin'}),[belegt,PW1]);
  await ctx3.close();
  await p.goto(B+'#/settings'); await p.reload(); await p.waitForSelector('#form-username');
  await p.fill('#un-current',PW2); await p.fill('#un-new',belegt);
  await p.click('#form-username button[type=submit]');
  await p.waitForFunction(()=>/vergeben/.test(document.querySelector('#un-msg')?.textContent||''),{timeout:10000});
});

await step('kein horizontaler Overflow, auch mobil', async()=>{
  await p.setViewportSize({width:390,height:844});
  await p.goto(B+'#/settings'); await p.reload(); await p.waitForSelector('#form-password');
  const o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  if(o>2) throw new Error('überläuft um '+o+'px');
});

console.log('\nERRORS ('+errs.length+'):'); errs.forEach(e=>console.log('  '+e));
await b.close();
process.exit(errs.length?1:0);
