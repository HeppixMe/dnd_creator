// Die Würfelphysik als Physik: ohne Browser, direkt gegen js/dice-physik.js.
//
// Geprüft wird, was eine echte Simulation ausmacht und eine Animation nicht
// leistet: Schwerkraft, Rückprall mit Energieverlust, Reibung, Ruhe, und vor
// allem Fairness - das Ergebnis eines Wurfs ist die Fläche, auf der der
// Körper liegen bleibt, also muss jede Fläche gleich oft vorkommen.
globalThis.window = globalThis;
await import("../../js/dice3d.js");
await import("../../js/dice-physik.js");
const D = window.DND_DICE3D, P = window.DND_DICE_PHYSICS;

const fehler = [];
const schritt = (name, fn) => {
  try { fn(); console.log("  ok   " + name); }
  catch (e) { console.log("  FAIL " + name + " :: " + e.message); fehler.push(name); }
};

// Reproduzierbarer Zufall, damit ein Lauf nicht von Glück abhängt.
function lcg(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

function werfen(sol, rnd, welt) {
  const b = P.createBody(sol, {});
  b.x = 300 + rnd() * 800; b.y = 150 + rnd() * 200; b.z = sol.C * 2.6;
  b.q = P.randomQuat(rnd); b.R = P.quatToMat(b.q);
  const a = rnd() * Math.PI * 2, sp = 520 + rnd() * 380;
  b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.vz = 150;
  b.wx = (rnd() - 0.5) * 40; b.wy = (rnd() - 0.5) * 40; b.wz = (rnd() - 0.5) * 40;
  welt.add(b);
  return b;
}

schritt("Schwerkraft: ein losgelassener Würfel fällt und prallt kleiner zurück", () => {
  const sol = D.solid(6, 33);
  const w = P.createWorld({ W: 1400, H: 800, random: lcg(1) });
  const b = P.createBody(sol, {});
  b.x = 700; b.y = 400; b.z = 300; w.add(b);
  const z0 = b.z;
  for (let i = 0; i < 12; i++) w.step(1 / 60);   // 0,2 s: ½ g t² ≈ 58 px
  if (!(b.z < z0 - 30)) throw new Error("Würfel fällt nicht: z=" + b.z.toFixed(1));
  if (!(b.vz < 0)) throw new Error("keine Fallgeschwindigkeit");
  // Höhe der aufeinanderfolgenden Scheitel muss sinken (Energieverlust).
  const scheitel = [];
  let prev = b.z, aufwaerts = false;
  for (let i = 0; i < 60 * 4; i++) {
    w.step(1 / 60);
    if (b.vz > 0) aufwaerts = true;
    if (aufwaerts && b.vz <= 0) { scheitel.push(b.z); aufwaerts = false; }
  }
  if (scheitel.length < 1) throw new Error("kein Rückprall beobachtet");
  if (!(scheitel[0] < z0 * 0.6)) throw new Error("springt zu hoch zurück: " + scheitel[0].toFixed(0) + " von " + z0);
  for (let i = 1; i < scheitel.length; i++) {
    if (!(scheitel[i] <= scheitel[i - 1] + 1)) throw new Error("Scheitel steigt wieder: " + scheitel.map((x) => x.toFixed(0)).join(","));
  }
});

schritt("Reibung: ein rutschender Würfel wird langsamer und bleibt liegen", () => {
  const sol = D.solid(6, 33);
  const w = P.createWorld({ W: 4000, H: 800, random: lcg(2) });
  const b = P.createBody(sol, {});
  b.x = 100; b.y = 400; b.z = P.restHeight(sol, 0) + 0.5; b.vx = 700; w.add(b);
  let v0 = null;
  for (let i = 0; i < 60 * 10 && !b.asleep; i++) { w.step(1 / 60); if (i === 6) v0 = Math.hypot(b.vx, b.vy); }
  if (!b.asleep) throw new Error("kommt nicht zur Ruhe");
  if (!(v0 < 700)) throw new Error("bremst nicht: " + v0);
  if (!(b.x > 100)) throw new Error("ist nicht gerutscht");
});

schritt("Wände: ein Würfel verlässt die Spielfläche nie", () => {
  const sol = D.solid(8, 33), rnd = lcg(3);
  const w = P.createWorld({ W: 500, H: 400, random: rnd });
  const b = werfen(sol, rnd, w); b.x = 250; b.y = 200; b.vx = 2400; b.vy = -2000;
  for (let i = 0; i < 60 * 6; i++) {
    w.step(1 / 60);
    if (b.x < -1 || b.x > 501 || b.y < -1 || b.y > 401) throw new Error(`draußen: ${b.x.toFixed(0)}/${b.y.toFixed(0)}`);
  }
});

schritt("zwei Würfel durchdringen sich nicht (auch nicht gleich ausgerichtet)", () => {
  const sol = D.solid(6, 33), rnd = lcg(4);
  let kaputt = 0;
  for (let n = 0; n < 60; n++) {
    const w = P.createWorld({ W: 1400, H: 800, random: rnd });
    const mk = (x) => { const b = P.createBody(sol, {}); b.x = x; b.y = 400; b.q = P.randomQuat(rnd); b.R = P.quatToMat(b.q); b.z = sol.C * 1.2; return w.add(b); };
    const A = mk(400), B = mk(700);
    A.vx = 300 + rnd() * 500; A.vz = 100;
    for (let i = 0; i < 60 * 8 && w.anyAwake(); i++) w.step(1 / 60);
    if (Math.hypot(A.x - B.x, A.y - B.y) < 30) kaputt++;
  }
  if (kaputt) throw new Error(kaputt + " von 60 Paaren stecken ineinander");
});

// Fairness: je Körper 1500 Würfe, Chi-Quadrat gegen Gleichverteilung. Die
// Schranke ist der 99,9-%-Wert - eine faire Simulation überschreitet sie in
// einem von tausend Läufen, ein verzerrter Körper praktisch immer.
const CHI_999 = { 3: 16.27, 5: 20.52, 7: 24.32, 9: 27.88, 11: 31.26, 19: 43.82 };
const STUFEN = { 4: 4, 6: 6, 8: 8, 10: 10, 12: 12, 20: 20, 100: 10 };
for (const [sides, n] of Object.entries(STUFEN)) {
  schritt(`Fairness W${sides}: alle ${n} Ergebnisse gleich häufig, jeder Wurf kommt zur Ruhe`, () => {
    const sol = D.solid(Number(sides), 33), rnd = lcg(100 + Number(sides));
    const zaehler = new Map();
    const WURF = 1500;
    for (let k = 0; k < WURF; k++) {
      const w = P.createWorld({ W: 1400, H: 800, random: rnd });
      const b = werfen(sol, rnd, w);
      for (let t = 0; t < 60 * 14 && !b.asleep; t++) w.step(1 / 60);
      if (!b.asleep) throw new Error("Wurf " + k + " kam nicht zur Ruhe");
      const v = D.valueOf(sol, b.R);
      zaehler.set(v, (zaehler.get(v) || 0) + 1);
    }
    if (zaehler.size !== n) throw new Error(`nur ${zaehler.size} verschiedene Ergebnisse statt ${n}`);
    const erw = WURF / n;
    let chi = 0;
    for (const c of zaehler.values()) chi += (c - erw) ** 2 / erw;
    const grenze = CHI_999[n - 1];
    if (!(chi < grenze)) throw new Error(`Chi² ${chi.toFixed(1)} über ${grenze} - Verteilung verzerrt: ` +
      [...zaehler.entries()].sort((a, b) => a[0] - b[0]).map(([k, c]) => k + ":" + c).join(" "));
  });
}

schritt("gegenüberliegende Flächen ergeben zusammen n+1 (wie auf echten Würfeln)", () => {
  for (const n of [6, 8, 10, 12, 20]) {
    const sol = D.solid(n, 33);
    sol.faces.forEach((f, i) => {
      const j = sol.faces.findIndex((g) => g.normal[0] * f.normal[0] + g.normal[1] * f.normal[1] + g.normal[2] * f.normal[2] < -0.9999);
      if (j < 0) throw new Error(`W${n}: Fläche ${i} hat keine Gegenfläche`);
      if (sol.labels[i] + sol.labels[j] !== n + 1) throw new Error(`W${n}: ${sol.labels[i]} + ${sol.labels[j]} ≠ ${n + 1}`);
    });
    if (new Set(sol.labels).size !== n) throw new Error(`W${n}: Zahlen nicht eindeutig`);
  }
});

console.log("\nERRORS (" + fehler.length + "):");
fehler.forEach((e) => console.log("  " + e));
process.exit(fehler.length ? 1 : 0);
