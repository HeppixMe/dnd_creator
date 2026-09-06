import { BASE, shot } from "../helfer/umgebung.mjs";
import { chromium } from 'playwright';
const B = BASE + "/index.html";
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1500, height: 1000 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text()); });
const step = async (l, fn) => { try { await fn(); console.log('  ok   ' + l); } catch (e) { console.log('  FAIL ' + l + ' :: ' + e.message.split('\n')[0]); errs.push(l + ': ' + e.message.split('\n')[0]); } };

// Fuehrt eine Wurf-Geste aus und wartet, bis das Ergebnis wirklich steht.
//
// Ein fester Timeout ist hier unzuverlaessig: erst laeuft die Physik (variabel
// lang), danach die ~1,3s lange Aufdeck-Drehung aus dice3d.js. Verlaesslich ist
// der Verlaufseintrag - den schreibt genau der Callback, der nach der Drehung
// feuert. Danach bleibt nur die 380ms-Einrast-Transition, dafuer der Nachschlag.
// Zieh-Geste direkt in der Seite erzeugen, mit dem Takt eines echten Zeigers.
//
// Playwrights `mouse.*` geht je Schritt ueber die Debug-Verbindung und braucht
// in dieser Umgebung ein Vielfaches eines Bildwechsels. Zwischen der letzten
// Bewegung und dem Loslassen liegt dadurch immer eine lange Pause - fachlich
// also "erst angehalten, dann losgelassen", womit kein Wurf mehr entsteht.
// Deshalb die Ereignisse hier mit realistischem Abstand (~60 Hz) selbst
// erzeugen; das laeuft durch dieselben Handler wie eine echte Maus.
async function flingInPage(page, { dx, dy, steps = 8, frameMs = 16, holdBeforeRelease = 0, index = 0 }) {
  return page.evaluate(async ({ dx, dy, steps, frameMs, holdBeforeRelease, index }) => {
    const el = document.querySelectorAll('#dice-bowl-floor .die3d')[index];
    const r = el.getBoundingClientRect();
    let x = r.x + r.width / 2, y = r.y + r.height / 2;
    const fire = (type, cx, cy) => el.dispatchEvent(new PointerEvent(type, {
      pointerId: 1, isPrimary: true, bubbles: true, cancelable: true,
      clientX: cx, clientY: cy, button: 0, buttons: type === 'pointerup' ? 0 : 1,
    }));
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    fire('pointerdown', x, y);
    for (let i = 1; i <= steps; i++) {
      await wait(frameMs);
      fire('pointermove', x + (dx * i) / steps, y + (dy * i) / steps);
    }
    if (holdBeforeRelease) await wait(holdBeforeRelease);
    fire('pointerup', x + dx, y + dy);
    // Position direkt nach dem Loslassen - noch in derselben Ausfuehrung,
    // also ohne die Verzoegerung eines Rueckwegs, waehrend der der Wuerfel
    // schon weiterfliegen wuerde.
    return { x: parseFloat(el.style.left), y: parseFloat(el.style.top) };
  }, { dx, dy, steps, frameMs, holdBeforeRelease, index });
}
const dieBox = (page) => page.$eval('#dice-bowl-floor .die3d', (el) => {
  const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
});
const diePos = (page) => page.$eval('#dice-bowl-floor .die3d', (el) => ({ x: parseFloat(el.style.left), y: parseFloat(el.style.top) }));
// Warten, bis die dargestellte Position steht. Waehrend des Ziehens laeuft die
// interne Position der Darstellung voraus; ein fester Timeout trifft in dieser
// gedrosselten Umgebung nicht zuverlaessig ein Bild.
async function stableDiePos(page, tries = 40) {
  // Erst auf echte Bilder warten, nicht nur auf Zeit: in dieser gedrosselten
  // Umgebung koennen zwischen zwei Abfragen null Bilder liegen - zwei gleiche
  // Messwerte hiessen dann nur "noch nichts gezeichnet", nicht "steht still".
  const twoFrames = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await twoFrames();
  let prev = await diePos(page);
  for (let i = 0; i < tries; i++) {
    await twoFrames();
    await page.waitForTimeout(60);
    const now = await diePos(page);
    if (now.x === prev.x && now.y === prev.y) return now;
    prev = now;
  }
  return prev;
}

async function throwAndSettle(page, action, timeout = 20000) {
  const before = await page.$$eval('#dice-history li', els => els.length);
  await action();
  await page.waitForFunction((n) => document.querySelectorAll('#dice-history li').length > n, before, { timeout });
  await page.waitForTimeout(500);
}

// Frischer, ruhender Wuerfel - damit keine Geste vom Ergebnis der vorherigen
// abhaengt (Position, Restbewegung oder ein noch gehaltener Wuerfel).
async function freshDie(page, sides = 20) {
  await page.click('#dice-clear');
  await page.waitForTimeout(300);
  await throwAndSettle(page, () => page.click(`.die-slot[data-die="${sides}"]`));
  await page.waitForFunction(() => {
    const el = document.querySelector('#dice-bowl-floor .die3d');
    return el && !el.classList.contains('held');
  }, undefined, { timeout: 10000 });
}
// Wurfrichtung weg vom naechsten Rand, damit die Geste im Fenster bleibt.
async function safeThrowVector(page, dist = 240) {
  const { x, w } = await page.$eval('#dice-bowl-floor .die3d', (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, w: window.innerWidth };
  });
  return { dx: x > w / 2 ? -dist : dist, dy: 40 };
}

const CID = 'dice-char';
const CHAR = {
  id: CID, name: 'Würfelheld', className: 'fighter', subclass: 'champion', targetLevel: 3,
  race: 'human', background: 'soldier', abilities: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 10 },
  inventory: [], knownSpellIds: [], notes: [], conditions: [],
  hp: { current: 28, max: 28, temp: 0 }, spellSlots: {}, asiChoices: {},
};
async function open() {
  await p.goto(B);
  await p.evaluate(c => { localStorage.setItem('dnd:characters', JSON.stringify([c])); localStorage.removeItem('dnd:playLayout'); }, CHAR);
  await p.goto(B + '#/characters/' + CID + '/play');
  await p.waitForSelector('.dice-bowl', { timeout: 8000 });
  await p.waitForTimeout(500);
}

await step('all seven dice sit on the rail as real solids', async () => {
  await open();
  const slots = await p.$$eval('.die-slot', els => els.map(e => e.dataset.die));
  if (slots.join(',') !== '4,6,8,10,12,20,100') throw new Error('rail=' + slots.join(','));
});
await step('each solid has exactly the right number of faces', async () => {
  const want = { 4: 4, 6: 6, 8: 8, 10: 10, 12: 12, 20: 20, 100: 10 };
  for (const [sides, n] of Object.entries(want)) {
    const got = await p.$$eval(`.die-slot[data-die="${sides}"] .die3d-face`, els => els.length);
    if (got !== n) throw new Error(`W${sides} has ${got} faces, expected ${n}`);
  }
});
await step('faces are placed in 3D (each has its own matrix3d)', async () => {
  const transforms = await p.$$eval('.die-slot[data-die="20"] .die3d-face',
    els => [...new Set(els.map(e => e.style.transform))].length);
  if (transforms !== 20) throw new Error('expected 20 distinct face transforms, got ' + transforms);
});
await step('back faces are culled: about half of each solid is visible', async () => {
  for (const [sides, total] of [[6, 6], [8, 8], [12, 12], [20, 20]]) {
    const vis = await p.$$eval(`.die-slot[data-die="${sides}"] .die3d-face`,
      els => els.filter(e => e.style.visibility !== 'hidden').length);
    if (vis === 0 || vis > total / 2 + 1) throw new Error(`W${sides}: ${vis} of ${total} visible — culling looks wrong`);
  }
});
await step('bowl starts empty with a hint in the dice column (not centered over the board)', async () => {
  if (await p.$$eval('#dice-bowl-floor .die3d', e => e.length)) throw new Error('bowl not empty');
  if (await p.$('#dice-bowl-hint')) throw new Error('old centered bowl hint element still present');
  const h = await p.textContent('#dice-hint');
  if (!/antippen/.test(h)) throw new Error('hint=' + h);
  const inPanel = await p.$eval('#dice-hint', (el) => !!el.closest('.dice-panel'));
  if (!inPanel) throw new Error('hint is not inside the dice column');
});
await step('clicking a die throws it into the bowl', async () => {
  await throwAndSettle(p, () => p.click('.die-slot[data-die="20"]'));
  const n = await p.$$eval('#dice-bowl-floor .die3d', e => e.length);
  if (n !== 1) throw new Error('dice in bowl=' + n);
  const sum = await p.textContent('#dice-sum');
  const m = sum.match(/d20:\s*(\d+)/);
  if (!m) throw new Error('no result shown: ' + sum.replace(/\s+/g, ' '));
  const v = Number(m[1]);
  if (v < 1 || v > 20) throw new Error('d20 rolled ' + v);
});
await step('the history records the roll', async () => {
  const items = await p.$$eval('#dice-history li', els => els.map(e => e.textContent));
  if (!items.length || !/^d20:/.test(items[0])) throw new Error('history=' + JSON.stringify(items));
});
await step('the landed die shows the rolled face toward the viewer', async () => {
  const shown = await p.evaluate(() => {
    const die = document.querySelector('#dice-bowl-floor .die3d');
    const m = new DOMMatrixReadOnly(getComputedStyle(die.querySelector('.die3d-body')).transform);
    let best = null, bestZ = -2;
    die.querySelectorAll('.die3d-face').forEach((f) => {
      const fm = new DOMMatrixReadOnly(f.style.transform);
      // Flächennormale = dritte Spalte, dann Körperdrehung anwenden
      const n = [fm.m31, fm.m32, fm.m33];
      const z = m.m13 * n[0] + m.m23 * n[1] + m.m33 * n[2];
      if (z > bestZ) { bestZ = z; best = f.textContent.trim(); }
    });
    return best;
  });
  const sum = await p.textContent('#dice-sum');
  const rolled = sum.match(/d20:\s*(\d+)/)[1];
  if (shown !== rolled) throw new Error(`face toward viewer is ${shown}, rolled ${rolled}`);
});
await step('several dice accumulate and the sum adds up', async () => {
  await throwAndSettle(p, () => p.click('.die-slot[data-die="6"]'));
  await throwAndSettle(p, () => p.click('.die-slot[data-die="8"]'));
  const n = await p.$$eval('#dice-bowl-floor .die3d', e => e.length);
  if (n !== 3) throw new Error('dice in bowl=' + n);
  const txt = (await p.textContent('#dice-sum')).replace(/\s+/g, ' ');
  const parts = [...txt.matchAll(/d(\d+):\s*(\d+)/g)].map(m => Number(m[2]));
  const total = Number(txt.match(/^\s*(\d+)/)[1]);
  const expect = parts.reduce((a, x) => a + x, 0);
  if (total !== expect) throw new Error(`shown ${total}, parts sum to ${expect} (${txt})`);
});
await step('the modifier is added to the total', async () => {
  const before = Number((await p.textContent('#dice-sum')).trim().match(/^(\d+)/)[1]);
  await p.fill('#dice-mod', '5');
  await p.waitForTimeout(250);
  const after = Number((await p.textContent('#dice-sum')).trim().match(/^(\d+)/)[1]);
  if (after !== before + 5) throw new Error(`${before} + 5 should be ${before + 5}, got ${after}`);
});
await step('clearing empties the bowl', async () => {
  await p.click('#dice-clear'); await p.waitForTimeout(300);
  const n = await p.$$eval('#dice-bowl-floor .die3d', e => e.length);
  if (n !== 0) throw new Error('still ' + n + ' dice');
});
await step('dragging a die into the bowl throws it', async () => {
  await p.fill('#dice-mod', '0');
  const from = await p.$eval('.die-slot[data-die="12"]', el => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  const to = await p.$eval('#dice-bowl', el => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await p.mouse.move(from.x, from.y);
  await p.mouse.down();
  await throwAndSettle(p, async () => {
    await p.mouse.move(to.x, to.y, { steps: 12 });
    await p.mouse.up();
  });
  const n = await p.$$eval('#dice-bowl-floor .die3d', e => e.length);
  if (n < 1) throw new Error('drag did not throw a die');
  const txt = await p.textContent('#dice-sum');
  if (!/d12:/.test(txt)) throw new Error('d12 not in result: ' + txt.replace(/\s+/g, ' '));
});
await step('no stray drag ghost is left behind', async () => {
  const ghosts = await p.$$eval('.die-ghost', e => e.length);
  if (ghosts) throw new Error(ghosts + ' ghost elements left in the DOM');
});
await step('rolls stay in range over many throws', async () => {
  const seen = { 4: [], 20: [] };
  for (const sides of [4, 20]) {
    for (let i = 0; i < 12; i++) {
      const v = await p.evaluate((s) => {
        // rollDie direkt prüfen - die Animation ist hier nicht der Punkt
        return window.DND_LIB.rollDie(s);
      }, sides);
      seen[sides].push(v);
    }
  }
  for (const [s, vals] of Object.entries(seen)) {
    const bad = vals.filter(v => v < 1 || v > Number(s));
    if (bad.length) throw new Error(`W${s} produced out-of-range: ${bad}`);
  }
});
await step('a landed die can be picked up again and dragged (physics object, not static)', async () => {
  await freshDie(p);
  const before = await diePos(p);
  await throwAndSettle(p, async () => flingInPage(p, await safeThrowVector(p, 220)));
  const after = await diePos(p);
  if (Math.hypot(after.x - before.x, after.y - before.y) < 5) throw new Error('die did not move after pickup+drag');
});

await step('released while moving, the die keeps flying instead of stopping dead', async () => {
  await freshDie(p);
  let atRelease = null;
  await throwAndSettle(p, async () => { atRelease = await flingInPage(p, await safeThrowVector(p, 260)); });
  const settled = await diePos(p);
  const carried = Math.hypot(settled.x - atRelease.x, settled.y - atRelease.y);
  if (carried < 12) throw new Error(`die stopped dead on release, carried only ${carried.toFixed(0)}px`);
});

await step('released at rest, the die stays put and keeps its value', async () => {
  await freshDie(p);
  const valueBefore = (await p.textContent('#dice-sum')).match(/d20:\s*(\d+)/)[1];
  const histBefore = await p.$$eval('#dice-history li', els => els.length);
  // Schieben und vor dem Loslassen kurz innehalten - das ist Hinlegen.
  await flingInPage(p, { dx: 90, dy: 0, steps: 6, frameMs: 40, holdBeforeRelease: 200 });
  // Kurz warten, bis das naechste Bild die Position auch ins DOM geschrieben
  // hat: waehrend des Ziehens laeuft die Position der Darstellung voraus, ein
  // sofortiges Ablesen liefert sonst den Stand des vorigen Bildes.
  const atRelease = await stableDiePos(p);
  await p.waitForTimeout(900);
  const settled = await diePos(p);
  const carried = Math.hypot(settled.x - atRelease.x, settled.y - atRelease.y);
  if (carried > 12) throw new Error(`die drifted ${carried.toFixed(0)}px after being set down gently`);
  const valueAfter = (await p.textContent('#dice-sum')).match(/d20:\s*(\d+)/)[1];
  if (valueAfter !== valueBefore) throw new Error(`value changed when setting the die down: ${valueBefore} -> ${valueAfter}`);
  const histAfter = await p.$$eval('#dice-history li', els => els.length);
  if (histAfter !== histBefore) throw new Error('setting the die down wrote a history entry');
});

await step('a small pickup nudge keeps the same value (no reroll, no new history entry)', async () => {
  const valueBefore = (await p.textContent('#dice-sum')).match(/d20:\s*(\d+)/)[1];
  const histCountBefore = await p.$$eval('#dice-history li', els => els.length);
  const box = await p.$eval('#dice-bowl-floor .die3d', (el) => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await p.mouse.move(box.x, box.y);
  await p.mouse.down();
  await p.mouse.move(box.x + 3, box.y + 2, { steps: 2 });
  await p.mouse.up();
  await p.waitForTimeout(600);
  const valueAfter = (await p.textContent('#dice-sum')).match(/d20:\s*(\d+)/)[1];
  const histCountAfter = await p.$$eval('#dice-history li', els => els.length);
  if (valueAfter !== valueBefore) throw new Error(`value changed from a tiny nudge: ${valueBefore} -> ${valueAfter}`);
  if (histCountAfter !== histCountBefore) throw new Error(`history grew from a tiny nudge: ${histCountBefore} -> ${histCountAfter}`);
});

await step('a fast fling of a landed die re-throws it (new value, new history entry)', async () => {
  await freshDie(p);
  const histCountBefore2 = await p.$$eval('#dice-history li', els => els.length);
  await throwAndSettle(p, async () => flingInPage(p, await safeThrowVector(p, 240)));
  const histCountAfter = await p.$$eval('#dice-history li', els => els.length);
  if (histCountAfter !== histCountBefore2 + 1) throw new Error(`fling did not re-throw the die (history ${histCountBefore2} -> ${histCountAfter})`);
});

await step('two dice pushed into each other separate instead of overlapping', async () => {
  await p.click('#dice-clear'); await p.waitForTimeout(300);
  await throwAndSettle(p, () => p.click('.die-slot[data-die="6"]'));
  await throwAndSettle(p, () => p.click('.die-slot[data-die="6"]'));
  const dice = await p.$$('#dice-bowl-floor .die3d');
  if (dice.length !== 2) throw new Error('expected 2 dice, got ' + dice.length);
  const posA = await dice[0].evaluate((el) => ({ x: parseFloat(el.style.left), y: parseFloat(el.style.top) }));
  const targetBox = await dice[1].boundingBox();
  const srcBox = await dice[0].boundingBox();
  await flingInPage(p, {
    index: 0,
    dx: (targetBox.x + targetBox.width / 2) - (srcBox.x + srcBox.width / 2),
    dy: (targetBox.y + targetBox.height / 2) - (srcBox.y + srcBox.height / 2),
  });
  await p.waitForTimeout(3000);
  const [posA2, posB2] = await Promise.all(dice.map((d) => d.evaluate((el) => ({ x: parseFloat(el.style.left), y: parseFloat(el.style.top) }))));
  const dist = Math.hypot(posA2.x - posB2.x, posA2.y - posB2.y);
  if (dist < 55) throw new Error(`dice ended up overlapping, distance=${dist}`);
});

await step('reduced motion still lands on a valid face', async () => {
  const p2 = await b.newPage({ viewport: { width: 1200, height: 900 } });
  await p2.emulateMedia({ reducedMotion: 'reduce' });
  await p2.goto(B);
  await p2.evaluate(c => { localStorage.setItem('dnd:characters', JSON.stringify([c])); localStorage.removeItem('dnd:playLayout'); }, CHAR);
  await p2.goto(B + '#/characters/' + CID + '/play');
  await p2.waitForSelector('.dice-bowl'); await p2.waitForTimeout(400);
  await p2.click('.die-slot[data-die="20"]');
  await p2.waitForTimeout(400);   // deutlich kürzer als die Animation
  const txt = await p2.textContent('#dice-sum');
  if (!/d20:\s*\d+/.test(txt)) throw new Error('no immediate result with reduced motion: ' + txt.replace(/\s+/g, ' '));
  await p2.close();
});

await p.screenshot({ path: shot("dice_bowl.png") });

const m = await b.newPage({ viewport: { width: 390, height: 844 } });
m.on('pageerror', e => errs.push('M-PAGEERROR: ' + e.message));
m.on('console', x => { if (x.type() === 'error') errs.push('M-CONSOLE: ' + x.text()); });
await step('mobile: bowl works and does not overflow', async () => {
  await m.goto(B);
  await m.evaluate(c => { localStorage.setItem('dnd:characters', JSON.stringify([c])); localStorage.removeItem('dnd:playLayout'); }, CHAR);
  await m.goto(B + '#/characters/' + CID + '/play');
  await m.waitForSelector('.play-tabbar'); await m.waitForTimeout(400);
  await m.click('[data-mtab="dice"]'); await m.waitForTimeout(400);
  await throwAndSettle(m, () => m.click('.die-slot[data-die="6"]'));
  const n = await m.$$eval('#dice-bowl-floor .die3d', e => e.length);
  if (n !== 1) throw new Error('mobile roll failed, dice=' + n);
  const o = await m.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
  if (o) throw new Error('mobile horizontal overflow');
});
await m.screenshot({ path: shot("dice_mobile.png"), fullPage: true });

await b.close();
console.log('\nERRORS (' + errs.length + '):');
errs.forEach(e => console.log('  ' + e));
process.exit(errs.length ? 1 : 0);
