// Starrkörper-Physik für die Würfel.
//
// Eine echte, kleine 3D-Simulation statt einer Animation mit vorab festgelegtem
// Ergebnis: Schwerkraft, Aufprall mit Rückfederung, Coulomb-Reibung, Drehimpuls,
// Wand- und Würfel-Würfel-Kollisionen. Das Ergebnis eines Wurfs ergibt sich
// allein daraus, auf welcher Fläche der Körper liegen bleibt.
//
// Koordinaten (alle in Bildschirm-Pixeln, wie die Darstellung sie braucht):
//   x nach rechts, y nach unten, z zum Betrachter hin. Der Tisch ist die
//   Ebene z = 0, die Schwerkraft zieht nach -z. Die Wände sind die Ränder der
//   Spielfläche (0..W, 0..H).
//
// Modell: Einheitsmasse, kugelförmiger Trägheitstensor (isotrop - dadurch
// braucht es keine Drehung des Tensors), Kontakte aus Eckpunkt gegen Ebene
// (Tisch, Wände) bzw. Eckpunkt in konvexem Körper (Würfel gegen Würfel).
// Gelöst werden sie mit sequentiellen Impulsen und festem Zeitschritt.
//
// Die Datei kennt kein DOM und lädt deshalb auch unter Node - die Fairness-
// Prüfung in den Tests nutzt genau denselben Code wie die Seite.
(function (root) {
  // --- Naturkonstanten der Simulation ------------------------------------
  const GRAVITY = 2900;        // px/s^2 - Zeitlupe gegenüber 1 g, damit man dem Wurf folgen kann
  const STEP = 1 / 240;        // s - fester Zeitschritt
  const ITER = 9;              // Löser-Durchläufe je Zeitschritt
  const SLOP = 0.4;            // px Eindringtiefe, die ignoriert wird (gegen Zittern)
  const CORRECT = 0.55;        // Anteil der Eindringung, der je Schritt herausgeschoben wird
  const REST_THRESHOLD = 70;   // px/s - darunter gibt es keinen Rückprall (Ruhekontakt)
  const MU_TABLE = 0.42;       // Reibung Würfel/Tisch (Filz)
  const E_TABLE = 0.46;        // Rückfederung auf dem Tisch
  const MU_WALL = 0.25;
  const E_WALL = 0.55;         // der Rand ist hart
  const MU_DIE = 0.3;
  const E_DIE = 0.42;
  const LIN_DAMP = 0.06;       // 1/s - Luftwiderstand
  const ANG_DAMP = 0.12;
  const CONTACT_ANG_DAMP = 1.6; // 1/s - zusätzliche Rollreibung bei Tischkontakt
  const CONTACT_LIN_DAMP = 0.25;
  const SLEEP_SPEED = 16;      // px/s
  const SLEEP_SPIN = 0.9;      // rad/s
  const SLEEP_TIME = 0.22;     // s
  const FLAT_COS = Math.cos(4.5 * Math.PI / 180);

  // --- Vektor- und Matrixhilfen ------------------------------------------
  // Matrizen zeilenweise: m[3*zeile + spalte].
  function quatToMat(q) {
    const [w, x, y, z] = q;
    return [
      1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y),
      2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
      2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y),
    ];
  }
  function quatNormalize(q) {
    const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
    q[0] /= l; q[1] /= l; q[2] /= l; q[3] /= l;
  }
  function randomQuat(rand) {
    // Gleichverteilte Drehung (Shoemake) - sonst sind manche Lagen häufiger.
    const u1 = rand(), u2 = rand() * 2 * Math.PI, u3 = rand() * 2 * Math.PI;
    const a = Math.sqrt(1 - u1), b = Math.sqrt(u1);
    return [b * Math.cos(u3), a * Math.sin(u2), a * Math.cos(u2), b * Math.sin(u3)];
  }
  const mulV = (m, v) => [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
  const mulVT = (m, v) => [   // transponierte Matrix (= Umkehrung der Drehung)
    m[0] * v[0] + m[3] * v[1] + m[6] * v[2],
    m[1] * v[0] + m[4] * v[1] + m[7] * v[2],
    m[2] * v[0] + m[5] * v[1] + m[8] * v[2],
  ];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];

  // Stützpunkte für Würfel-gegen-Würfel: Ecken, Flächenmitten und Kantenmitten.
  // Nur mit Ecken allein gäbe es keinen Kontakt, wenn zwei gleich ausgerichtete
  // Körper nebeneinander überlappen - ihre Ecken liegen dann genau auf der
  // Fläche des anderen, nie darin. Eine Flächenmitte liegt dagegen mittendrin.
  function samplePoints(solid) {
    if (solid._samples) return solid._samples;
    const pts = solid.verts.map((v) => v.slice());
    for (const f of solid.faces) {
      const k = solid.k;
      pts.push([f.center[0] * k, f.center[1] * k, f.center[2] * k]);
      for (let i = 0; i < f.points.length; i++) {
        const a = f.points[i], b = f.points[(i + 1) % f.points.length];
        pts.push([(a[0] + b[0]) / 2 * k, (a[1] + b[1]) / 2 * k, (a[2] + b[2]) / 2 * k]);
      }
    }
    return (solid._samples = pts);
  }

  // --- Körper ------------------------------------------------------------
  // `solid` kommt aus DND_DICE3D.solid(): { verts, planes, C, faces }.
  function createBody(solid, opts = {}) {
    const C = solid.C;
    const b = {
      solid, C,
      x: 0, y: 0, z: C, q: [1, 0, 0, 0], R: null,
      vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0,
      invI: 1 / (0.3 * C * C),            // Einheitsmasse, I ~ 0,3 m C^2
      asleep: false, held: false, sleepT: 0, kicks: 0,
      wv: solid.verts.map(() => [0, 0, 0]),
      ws: samplePoints(solid).map(() => [0, 0, 0]),
      ...opts,
    };
    b.R = quatToMat(b.q);
    return b;
  }

  // Wie hoch liegt der Schwerpunkt, wenn der Körper flach auf Fläche `i` ruht?
  const restHeight = (solid, i) => solid.planes[i].d;

  // Die unterste Fläche (Normale am stärksten nach -z) und wie flach sie liegt.
  function bottomFace(body) {
    const pl = body.solid.planes, R = body.R;
    let best = -1, bz = 2;
    for (let i = 0; i < pl.length; i++) {
      const n = pl[i].n;
      const nz = R[6] * n[0] + R[7] * n[1] + R[8] * n[2];
      if (nz < bz) { bz = nz; best = i; }
    }
    return { index: best, cos: -bz };
  }

  function isFlat(body) {
    const f = bottomFace(body);
    return f.cos >= FLAT_COS && body.z <= restHeight(body.solid, f.index) + 2.5;
  }

  function updateWorldVerts(b) {
    const R = b.R, vs = b.solid.verts;
    for (let i = 0; i < vs.length; i++) {
      const v = vs[i], w = b.wv[i];
      w[0] = b.x + R[0] * v[0] + R[1] * v[1] + R[2] * v[2];
      w[1] = b.y + R[3] * v[0] + R[4] * v[1] + R[5] * v[2];
      w[2] = b.z + R[6] * v[0] + R[7] * v[1] + R[8] * v[2];
    }
  }
  // Die Stützpunkte nur berechnen, wenn ein anderer Würfel in der Nähe ist.
  function updateSamples(b) {
    const R = b.R, ps = samplePoints(b.solid);
    for (let i = 0; i < ps.length; i++) {
      const v = ps[i], w = b.ws[i];
      w[0] = b.x + R[0] * v[0] + R[1] * v[1] + R[2] * v[2];
      w[1] = b.y + R[3] * v[0] + R[4] * v[1] + R[5] * v[2];
      w[2] = b.z + R[6] * v[0] + R[7] * v[1] + R[8] * v[2];
    }
  }

  // --- Welt --------------------------------------------------------------
  function createWorld(opts = {}) {
    const rand = opts.random || Math.random;
    const world = { W: opts.W || 800, H: opts.H || 600, bodies: [], time: 0 };
    let acc = 0;

    world.add = (b) => { world.bodies.push(b); return b; };
    world.remove = (b) => {
      const i = world.bodies.indexOf(b);
      if (i >= 0) world.bodies.splice(i, 1);
    };
    world.clear = () => { world.bodies.length = 0; };
    world.setBounds = (W, H) => { world.W = W; world.H = H; };
    world.wake = (b) => { if (b.asleep) b.awakeT = 0; b.asleep = false; b.sleepT = 0; };

    // Kontakte sammeln ----------------------------------------------------
    function contactsFor(contacts) {
      const { W, H, bodies } = world;
      for (const b of bodies) {
        if (b.held || b.asleep) continue;
        for (let i = 0; i < b.wv.length; i++) {
          const p = b.wv[i];
          const r = [p[0] - b.x, p[1] - b.y, p[2] - b.z];
          if (p[2] < 0) contacts.push({ a: b, b: null, n: [0, 0, 1], ra: r, depth: -p[2], e: E_TABLE, mu: MU_TABLE, floor: true });
          if (p[0] < 0) contacts.push({ a: b, b: null, n: [1, 0, 0], ra: r, depth: -p[0], e: E_WALL, mu: MU_WALL });
          else if (p[0] > W) contacts.push({ a: b, b: null, n: [-1, 0, 0], ra: r, depth: p[0] - W, e: E_WALL, mu: MU_WALL });
          if (p[1] < 0) contacts.push({ a: b, b: null, n: [0, 1, 0], ra: r, depth: -p[1], e: E_WALL, mu: MU_WALL });
          else if (p[1] > H) contacts.push({ a: b, b: null, n: [0, -1, 0], ra: r, depth: p[1] - H, e: E_WALL, mu: MU_WALL });
        }
      }
      // Würfel gegen Würfel: Eckpunkte des einen im konvexen Körper des anderen.
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const A = bodies[i], B = bodies[j];
          if (A.held || B.held) continue;
          if (A.asleep && B.asleep) continue;
          const dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z;
          const reach = A.C + B.C;
          if (dx * dx + dy * dy + dz * dz > reach * reach) continue;
          updateSamples(A); updateSamples(B);
          const before = contacts.length;
          vertsInside(A, B, contacts);
          vertsInside(B, A, contacts);
          // Wer von einem noch bewegten Körper angestoßen wird, schläft nicht
          // mehr. Ein Körper, der selbst fast ruht, weckt den Nachbarn nicht -
          // sonst weckten zwei dicht liegende Würfel sich ewig gegenseitig.
          if (contacts.length > before) {
            const fast = (q) => !q.asleep && Math.hypot(q.vx, q.vy, q.vz) > SLEEP_SPEED * 2;
            if (A.asleep && fast(B)) world.wake(A);
            else if (B.asleep && fast(A)) world.wake(B);
          }
        }
      }
    }

    // Eckpunkte von `own` im Körper `host` -> Kontakte mit der Normalen des
    // am wenigsten durchstoßenen Flächenpaars (zeigt aus `host` heraus).
    function vertsInside(own, host, contacts) {
      const planes = host.solid.planes;
      for (let i = 0; i < own.ws.length; i++) {
        const p = own.ws[i];
        const loc = mulVT(host.R, [p[0] - host.x, p[1] - host.y, p[2] - host.z]);
        let maxS = -Infinity, face = -1;
        for (let k = 0; k < planes.length; k++) {
          const s = dot(planes[k].n, loc) - planes[k].d;
          if (s > maxS) { maxS = s; face = k; if (s >= 0) break; }
        }
        if (maxS >= 0) continue;                 // außerhalb
        contacts.push({
          a: own, b: host,
          n: mulV(host.R, planes[face].n),
          ra: [p[0] - own.x, p[1] - own.y, p[2] - own.z],
          rb: [p[0] - host.x, p[1] - host.y, p[2] - host.z],
          depth: -maxS, e: E_DIE, mu: MU_DIE,
        });
      }
    }

    // Relativgeschwindigkeit am Kontaktpunkt (a gegen b).
    function relVel(c) {
      const a = c.a, b = c.b;
      const w = [a.wx, a.wy, a.wz];
      const va = cross(w, c.ra);
      let vx = a.vx + va[0], vy = a.vy + va[1], vz = a.vz + va[2];
      if (b) {
        const vb = cross([b.wx, b.wy, b.wz], c.rb);
        vx -= b.vx + vb[0]; vy -= b.vy + vb[1]; vz -= b.vz + vb[2];
      }
      return [vx, vy, vz];
    }

    function applyImpulse(c, j, dir) {   // j * dir wirkt auf a, -j * dir auf b
      const a = c.a, b = c.b;
      const px = j * dir[0], py = j * dir[1], pz = j * dir[2];
      a.vx += px; a.vy += py; a.vz += pz;
      const ta = cross(c.ra, [px, py, pz]);
      a.wx += ta[0] * a.invI; a.wy += ta[1] * a.invI; a.wz += ta[2] * a.invI;
      if (b) {
        b.vx -= px; b.vy -= py; b.vz -= pz;
        const tb = cross(c.rb, [px, py, pz]);
        b.wx -= tb[0] * b.invI; b.wy -= tb[1] * b.invI; b.wz -= tb[2] * b.invI;
      }
    }

    function effMass(c, dir) {
      const ca = cross(c.ra, dir);
      let k = 1 + dot(ca, ca) * c.a.invI;
      if (c.b) { const cb = cross(c.rb, dir); k += 1 + dot(cb, cb) * c.b.invI; }
      return 1 / k;
    }

    function solve(contacts) {
      for (const c of contacts) {
        const n = c.n;
        // Zwei Tangenten senkrecht zur Normalen.
        const ref = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
        let t1 = cross(n, ref);
        const l = Math.hypot(t1[0], t1[1], t1[2]); t1 = [t1[0] / l, t1[1] / l, t1[2] / l];
        const t2 = cross(n, t1);
        c.t1 = t1; c.t2 = t2;
        c.mn = effMass(c, n); c.m1 = effMass(c, t1); c.m2 = effMass(c, t2);
        const vn0 = dot(relVel(c), n);
        c.bounce = vn0 < -REST_THRESHOLD ? -c.e * vn0 : 0;
        c.jn = 0; c.j1 = 0; c.j2 = 0;
      }
      for (let it = 0; it < ITER; it++) {
        for (const c of contacts) {
          const n = c.n;
          // Normalimpuls
          let vn = dot(relVel(c), n);
          let dj = c.mn * (-vn + c.bounce);
          const nj = Math.max(0, c.jn + dj);
          dj = nj - c.jn; c.jn = nj;
          if (dj) applyImpulse(c, dj, n);
          // Reibung (Coulomb, je Tangente begrenzt)
          const lim = c.mu * c.jn;
          const v = relVel(c);
          let d1 = -dot(v, c.t1) * c.m1;
          const n1 = Math.max(-lim, Math.min(lim, c.j1 + d1));
          d1 = n1 - c.j1; c.j1 = n1;
          if (d1) applyImpulse(c, d1, c.t1);
          const v2 = relVel(c);
          let d2 = -dot(v2, c.t2) * c.m2;
          const n2 = Math.max(-lim, Math.min(lim, c.j2 + d2));
          d2 = n2 - c.j2; c.j2 = n2;
          if (d2) applyImpulse(c, d2, c.t2);
        }
      }
      // Eindringung herausschieben (nur Lage, ohne Geschwindigkeit zu ändern).
      for (const c of contacts) {
        const push = Math.max(0, c.depth - SLOP) * CORRECT;
        if (!push) continue;
        const share = c.b ? 0.5 : 1;
        c.a.x += c.n[0] * push * share; c.a.y += c.n[1] * push * share; c.a.z += c.n[2] * push * share;
        if (c.b) { c.b.x -= c.n[0] * push * share; c.b.y -= c.n[1] * push * share; c.b.z -= c.n[2] * push * share; }
      }
    }

    // Ein Zeitschritt ----------------------------------------------------
    function substep(dt) {
      const bodies = world.bodies;
      for (const b of bodies) {
        if (b.held || b.asleep) continue;
        b.vz -= GRAVITY * dt;
        const ld = Math.max(0, 1 - LIN_DAMP * dt), ad = Math.max(0, 1 - ANG_DAMP * dt);
        b.vx *= ld; b.vy *= ld; b.vz *= ld; b.wx *= ad; b.wy *= ad; b.wz *= ad;
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        // q += 0,5 * dt * (0, w) * q
        const [qw, qx, qy, qz] = b.q;
        const hx = 0.5 * dt;
        b.q[0] += hx * (-b.wx * qx - b.wy * qy - b.wz * qz);
        b.q[1] += hx * (b.wx * qw + b.wy * qz - b.wz * qy);
        b.q[2] += hx * (b.wy * qw + b.wz * qx - b.wx * qz);
        b.q[3] += hx * (b.wz * qw + b.wx * qy - b.wy * qx);
        quatNormalize(b.q);
        b.R = quatToMat(b.q);
        // Mittelpunkt notfalls in die Spielfläche zurückholen (Fenster verkleinert).
        if (b.x < 0) b.x = 0; else if (b.x > world.W) b.x = world.W;
        if (b.y < 0) b.y = 0; else if (b.y > world.H) b.y = world.H;
      }
      for (const b of bodies) updateWorldVerts(b);
      const contacts = [];
      contactsFor(contacts);
      // Rollreibung: ein Körper, der auf dem Tisch aufliegt, verliert
      // zusätzlich an Schwung (Filz, Verformung beim Abrollen über die Kante).
      const touching = new Set();
      for (const c of contacts) if (c.floor) touching.add(c.a);
      for (const b of touching) {
        const ad = Math.max(0, 1 - CONTACT_ANG_DAMP * dt), ld = Math.max(0, 1 - CONTACT_LIN_DAMP * dt);
        b.wx *= ad; b.wy *= ad; b.wz *= ad; b.vx *= ld; b.vy *= ld;
      }
      if (contacts.length) solve(contacts);
      // Ein schlafender Körper behält keinen Impuls aus einer Berührung zurück.
      for (const b of bodies) if (b.asleep) { b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; }
    }

    // Ruhe erkennen -------------------------------------------------------
    function judgeSleep(dt) {
      for (const b of world.bodies) {
        if (b.held || b.asleep) { b.awakeT = 0; continue; }
        // Notbremse: wer nach 10 s noch zittert (verkeilt an einem Nachbarn),
        // bleibt liegen, damit die Simulation nicht endlos weiterläuft.
        b.awakeT = (b.awakeT || 0) + dt;
        if (b.awakeT > 10) {
          b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0;
          b.asleep = true; b.justSlept = true; b.awakeT = 0;
          continue;
        }
        const speed = Math.hypot(b.vx, b.vy, b.vz), spin = Math.hypot(b.wx, b.wy, b.wz);
        if (speed < SLEEP_SPEED && spin < SLEEP_SPIN) {
          b.sleepT += dt;
          if (b.sleepT >= SLEEP_TIME) {
            if (isFlat(b)) {
              b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0;
              b.asleep = true;
              b.justSlept = true;
            } else if (b.sleepT > 0.5) {
              if (b.kicks >= 8) {
                // Der Würfel lässt sich nicht lösen (verkeilt): liegen lassen,
                // das Ergebnis wird aus der Lage gelesen.
                b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0;
                b.asleep = true; b.justSlept = true;
              } else {
                // Verkantet oder auf einem anderen Würfel: ein Stups, wie ihn
                // ein Spieler dem Würfel gäbe - von dem Würfel weg, auf dem er
                // liegt, sonst in eine zufällige Richtung.
                b.kicks++; b.sleepT = 0;
                let ang = rand() * 2 * Math.PI;
                let nearest = null, nd = Infinity;
                for (const o of world.bodies) {
                  if (o === b) continue;
                  const d = Math.hypot(o.x - b.x, o.y - b.y);
                  if (d < (o.C + b.C) && d < nd) { nd = d; nearest = o; }
                }
                if (nearest) ang = Math.atan2(b.y - nearest.y, b.x - nearest.x) + (rand() - 0.5) * 0.8;
                b.vx += Math.cos(ang) * 380; b.vy += Math.sin(ang) * 380; b.vz += 480;
                b.wx += (rand() - 0.5) * 9; b.wy += (rand() - 0.5) * 9; b.wz += (rand() - 0.5) * 9;
              }
            }
          }
        } else b.sleepT = 0;
      }
    }

    // Öffentlich: um `dt` Sekunden voranschreiten (in festen Schritten).
    world.step = (dt, maxSteps = 90) => {
      acc += Math.min(dt, 0.5);
      let n = 0;
      while (acc >= STEP && n < maxSteps) {
        substep(STEP);
        acc -= STEP; n++; world.time += STEP;
      }
      if (n >= maxSteps) acc = 0;           // aufholen aufgeben statt zu stauen
      judgeSleep(n * STEP);
    };
    world.anyAwake = () => world.bodies.some((b) => b.held || !b.asleep);
    return world;
  }

  root.DND_DICE_PHYSICS = {
    createWorld, createBody, quatToMat, randomQuat, bottomFace, isFlat, restHeight,
    updateWorldVerts, GRAVITY, STEP,
  };
})(typeof window !== "undefined" ? window : globalThis);
