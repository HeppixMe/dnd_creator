// Echte 3D-Würfelkörper aus CSS-Flächen.
//
// Statt für jeden Körper von Hand Transformationen zu schreiben, wird hier aus
// den Eckpunkten gerechnet: die Seitenflächen ergeben sich aus der konvexen
// Hülle, und jede Fläche bekommt eine matrix3d, die ein flaches <div> exakt in
// ihre Ebene legt. Die Form der Fläche selbst kommt aus einem clip-path, der
// aus den auf die Ebene projizierten Ecken gebaut wird.
//
// Damit sind Tetraeder (W4), Würfel (W6), Oktaeder (W8), Bipyramide (W10),
// Dodekaeder (W12) und Ikosaeder (W20) alle mit demselben Code korrekt - keine
// Näherungen, keine Fremdbibliothek.
window.DND_DICE3D = (function () {
  const PHI = (1 + Math.sqrt(5)) / 2;
  const EPS = 1e-6;

  // --- kleine Vektorhilfen ---------------------------------------------
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

  // --- Eckpunkte der sechs Körper ---------------------------------------
  function tetrahedron() {
    return [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
  }
  function cube() {
    const v = [];
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) v.push([x, y, z]);
    return v;
  }
  function octahedron() {
    return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  }
  function icosahedron() {
    const v = [];
    for (const a of [-1, 1]) for (const b of [-PHI, PHI]) {
      v.push([0, a, b], [a, b, 0], [b, 0, a]);
    }
    return v;
  }
  function dodecahedron() {
    const v = cube();
    const i = 1 / PHI;
    for (const a of [-i, i]) for (const b of [-PHI, PHI]) {
      v.push([0, a, b], [a, b, 0], [b, 0, a]);
    }
    return v;
  }
  // W10 als pentagonales Trapezoeder: zwei Spitzen, dazwischen ein Zickzack-
  // Ring aus zehn Ecken, zehn Drachenvierecke - wie der echte Würfel. Anders
  // als bei der Bipyramide liegt jeder Fläche eine parallele gegenüber, der
  // Körper kommt also auf einer Fläche zur Ruhe und zeigt oben die
  // gegenüberliegende. (Bei der Bipyramide war oben keine Fläche waagerecht.)
  //
  // Damit die vier Ecken eines Drachens in einer Ebene liegen, muss der
  // Ringversatz z0 = H * (1 - cos36) / (1 + cos36) sein.
  function trapezohedron() {
    const H = 1.0, c = Math.cos(Math.PI / 5);
    const z0 = H * (1 - c) / (1 + c);
    const v = [[0, 0, H], [0, 0, -H]];
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5;
      v.push([Math.cos(a), Math.sin(a), k % 2 ? -z0 : z0]);
    }
    return v;
  }

  const SOLIDS = {
    4: tetrahedron, 6: cube, 8: octahedron,
    10: trapezohedron, 12: dodecahedron, 20: icosahedron,
  };

  // --- Seitenflächen aus der konvexen Hülle ------------------------------
  // Für jedes Eckpunkt-Tripel die Ebene bilden und prüfen, ob alle anderen
  // Punkte auf einer Seite liegen. Ist das der Fall, ist es eine Seitenfläche;
  // alle Punkte in dieser Ebene gehören dazu. Bei höchstens 20 Ecken ist der
  // Aufwand vernachlässigbar und wir sparen uns fehleranfällige Tabellen.
  function facesOf(verts) {
    const seen = new Map();
    const n = verts.length;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
      const nrm = cross(sub(verts[j], verts[i]), sub(verts[k], verts[i]));
      if (len(nrm) < EPS) continue;                 // kollinear
      const u = norm(nrm);
      const d = dot(u, verts[i]);
      let pos = 0, neg = 0;
      const on = [];
      for (let m = 0; m < n; m++) {
        const s = dot(u, verts[m]) - d;
        if (s > EPS) pos++; else if (s < -EPS) neg++; else on.push(m);
      }
      if (pos && neg) continue;                     // keine Stützebene
      // Über die Eckpunktmenge deduplizieren, nicht über die Normale: dieselbe
      // Fläche wird von mehreren Tripeln gefunden, und eine gerundete Normale
      // unterscheidet "-0.0000" von "0.0000" - das erzeugte Doppeleinträge.
      const key = on.slice().sort((x, y) => x - y).join(",");
      // Nach aussen orientieren, damit die sichtbare Seite stimmt.
      if (!seen.has(key)) seen.set(key, { normal: neg ? u : scale(u, -1), idx: on });
    }

    return [...seen.values()].map(({ normal, idx }) => {
      const pts = idx.map((m) => verts[m]);
      const c = scale(pts.reduce(add, [0, 0, 0]), 1 / pts.length);
      const nOut = dot(normal, c) < 0 ? scale(normal, -1) : normal;
      // Orthonormale Basis in der Ebene, um die Ecken zu sortieren.
      const u = norm(sub(pts[0], c));
      const v = cross(nOut, u);
      const sorted = pts
        .map((pt, n) => ({ pt, vi: idx[n], a: Math.atan2(dot(sub(pt, c), v), dot(sub(pt, c), u)) }))
        .sort((x, y) => x.a - y.a);
      // `idx`: Nummern der Eckpunkte in derselben Reihenfolge wie `points`.
      return { center: c, normal: nOut, u, v, points: sorted.map((x) => x.pt), idx: sorted.map((x) => x.vi) };
    });
  }

  // --- Körper aufbereiten --------------------------------------------------
  // Umkugelradius je Körper in Einheiten von `radius`. Die rohen Eckpunkte
  // haben je nach Körper ganz verschiedene Größe (Oktaeder 1, Ikosaeder 1,9) -
  // ohne Angleichung wäre der W8 winzig neben dem W20. Hier wird so skaliert,
  // dass alle Würfel ähnlich viel Platz brauchen, wie echte Würfel auch.
  const SIZE = { 4: 1.62, 6: 1.5, 8: 1.52, 10: 1.55, 12: 1.56, 20: 1.72 };

  // Eine Fläche als Polygon in ihrer Ebene: Ecken, Flächenschwerpunkt und
  // Inkreisradius (für die Schriftgröße) in Pixeln.
  function localPolygon(face, k) {
    const { center, u, v, points } = face;
    const pts = points.map((p) => [dot(sub(p, center), u) * k, dot(sub(p, center), v) * k]);
    // Flächenschwerpunkt (Mittelwert der Ecken wäre beim Drachen zu weit zur Spitze).
    let A = 0, cx = 0, cy = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
      const w = x0 * y1 - x1 * y0;
      A += w; cx += (x0 + x1) * w; cy += (y0 + y1) * w;
    }
    A /= 2;
    if (Math.abs(A) > EPS) { cx /= 6 * A; cy /= 6 * A; } else { cx = 0; cy = 0; }
    let inr = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
      const ex = x1 - x0, ey = y1 - y0, el = Math.hypot(ex, ey) || 1;
      inr = Math.min(inr, Math.abs((cx - x0) * ey - (cy - y0) * ex) / el);
    }
    return { pts, cx, cy, inr };
  }

  // Jede Fläche ist ein <div>, das nur so groß ist wie das Begrenzungsrechteck
  // ihres Vielecks (nicht ein großes Quadrat um den Mittelpunkt): Chrome sortiert
  // die Ebenen eines preserve-3d-Körpers nach den ungeschnittenen Rechtecken
  // und teilt sich überlappende an der Schnittlinie. Mit großen Quadraten
  // fielen dabei Teile gültiger Flächen weg - beim W10 und W20 fehlten Spitzen
  // und es klafften Löcher, je größer das Quadrat, desto größer das Loch.
  function faceCss(face, k) {
    const { center, normal, u, v } = face;
    const poly = localPolygon(face, k);
    const xs = poly.pts.map((p) => p[0]), ys = poly.pts.map((p) => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const w = maxX - minX, h = maxY - minY;
    const mx = (minX + maxX) / 2, my = (minY + maxY) / 2;     // Mitte des Rechtecks
    const pctX = (x) => ((x - minX) / w) * 100;
    const pctY = (y) => ((y - minY) / h) * 100;
    const clipOf = (s) => poly.pts
      .map(([x, y]) => `${pctX(poly.cx + (x - poly.cx) * s).toFixed(3)}% ${pctY(poly.cy + (y - poly.cy) * s).toFixed(3)}%`)
      .join(", ");
    // Das Rechteck sitzt um (mx, my) neben dem Flächenmittelpunkt: die
    // Verschiebung geht in die Matrix ein.
    const c = add(scale(center, k), add(scale(u, mx), scale(v, my)));
    const m = [
      u[0], u[1], u[2], 0,
      v[0], v[1], v[2], 0,
      normal[0], normal[1], normal[2], 0,
      c[0], c[1], c[2], 1,
    ];
    return {
      w, h, poly, pctX, pctY,
      clip: clipOf(1), clipInset: clipOf(0.86),
      matrix: `matrix3d(${m.map((x) => x.toFixed(6)).join(",")})`,
    };
  }

  // Gegenüberliegende Flächen paaren (alle außer W4 sind punktsymmetrisch),
  // damit - wie auf echten Würfeln - gegenüber Zahlen stehen, die zusammen
  // n+1 ergeben. Die Reihenfolge der Paare wechselt Nachbarn durch, sodass
  // nicht 1, 2, 3 nebeneinander liegen.
  function labelOrder(faces, n) {
    const label = new Array(faces.length).fill(0);
    if (n === 4) { for (let i = 0; i < 4; i++) label[i] = i + 1; return label; }
    const used = new Set();
    const order = [];
    for (let i = 0; i < faces.length; i++) {
      if (used.has(i)) continue;
      let opp = -1;
      for (let j = 0; j < faces.length; j++) {
        if (j !== i && !used.has(j) && dot(faces[i].normal, faces[j].normal) < -1 + 1e-4) { opp = j; break; }
      }
      used.add(i);
      if (opp >= 0) used.add(opp);
      order.push([i, opp]);
    }
    // Paare mit einer Schrittweite durchnummerieren, die zur Paarzahl teilerfremd
    // ist - so liegen aufeinanderfolgende Zahlen nicht nebeneinander.
    const half = order.length;
    const gcd = (x, y) => (y ? gcd(y, x % y) : x);
    let stride = 3;
    while (gcd(stride, half) !== 1) stride++;
    order.forEach(([a, b], idx) => {
      const k = (idx * stride) % half;
      label[a] = k + 1;
      if (b >= 0) label[b] = n - k;
    });
    return label;
  }

  // Geometrie eines Würfels in Pixeln. `radius` ist der Größenparameter der
  // Darstellung (wie bisher), `C` der daraus folgende Umkugelradius - ihn
  // braucht die Physik.
  const solidCache = new Map();
  function solid(sides, radius) {
    const key = sides + "/" + radius;
    if (solidCache.has(key)) return solidCache.get(key);
    const geo = sides === 100 ? 10 : sides;
    const raw = SOLIDS[geo]();
    const rawC = Math.max(...raw.map(len));
    const k = (radius * SIZE[geo]) / rawC;
    const faces = facesOf(raw);
    const s = {
      sides, geo, k, faces,
      verts: raw.map((p) => scale(p, k)),
      rawVerts: raw,
      C: radius * SIZE[geo],
      // Ebenen im Körperraum (Normale, Abstand vom Mittelpunkt) - die Physik
      // prüft damit, ob ein Eckpunkt im anderen Körper steckt.
      planes: faces.map((f) => ({ n: f.normal, d: dot(f.normal, f.center) * k })),
      labels: labelOrder(faces, geo),
    };
    solidCache.set(key, s);
    return s;
  }

  // --- Lage <-> Ergebnis -------------------------------------------------
  // Matrizen zeilenweise (m[3*zeile+spalte]), wie in dice-physik.js.
  const mmul = (a, b) => {
    const r = new Array(9);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      r[3 * i + j] = a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j];
    }
    return r;
  };
  const rotXm = (deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
  const rotYm = (deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
  const rotZm = (rad) => { const c = Math.cos(rad), s = Math.sin(rad); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
  const mapv = (m, v) => [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
  // Drehung um eine Achse (Rodrigues).
  function axisMat(ax, rad) {
    const [x, y, z] = ax, c = Math.cos(rad), s = Math.sin(rad), t = 1 - c;
    return [
      t * x * x + c, t * x * y - s * z, t * x * z + s * y,
      t * x * y + s * z, t * y * y + c, t * y * z - s * x,
      t * x * z - s * y, t * y * z + s * x, t * z * z + c,
    ];
  }
  // Drehung, die die Fläche `i` zum Betrachter (+z) dreht.
  function faceUpMat(sol, i) {
    const n = sol.faces[i].normal, z = [0, 0, 1];
    const d = Math.min(1, Math.max(-1, dot(n, z)));
    if (d > 1 - EPS) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
    if (d < -1 + EPS) return axisMat([1, 0, 0], Math.PI);
    return axisMat(norm(cross(n, z)), Math.acos(d));
  }

  // Welche Fläche zeigt bei Lage `R` nach oben (zum Betrachter)?
  function topFaceIndex(sol, R) {
    let best = 0, bz = -2;
    for (let i = 0; i < sol.faces.length; i++) {
      const n = sol.faces[i].normal;
      const z = R[6] * n[0] + R[7] * n[1] + R[8] * n[2];
      if (z > bz) { bz = z; best = i; }
    }
    return best;
  }
  // W4: nicht die Fläche, sondern die Ecke zeigt nach oben. Ecke j gehört zu
  // Zahl j+1 und liegt der Fläche j gegenüber.
  function topVertexIndex(sol, R) {
    let best = 0, bz = -Infinity;
    for (let j = 0; j < sol.rawVerts.length; j++) {
      const v = sol.rawVerts[j];
      const z = R[6] * v[0] + R[7] * v[1] + R[8] * v[2];
      if (z > bz) { bz = z; best = j; }
    }
    return best;
  }
  // Der gewürfelte Wert zu einer Lage.
  function valueOf(sol, R) {
    if (sol.sides === 4) return topVertexIndex(sol, R) + 1;
    const i = topFaceIndex(sol, R);
    return sol.sides === 100 ? (sol.labels[i] - 1) * 10 % 100 : sol.labels[i];
  }
  // Beschriftung zu einer Fläche (W100: Zehnerstellen 00..90).
  const labelText = (sol, i) => (sol.sides === 100
    ? String(((sol.labels[i] - 1) * 10) % 100).padStart(2, "0")
    : String(sol.labels[i]));

  // Welche Fläche trägt den Wert?
  function faceForValue(sol, value) {
    const want = sol.sides === 100 ? Math.round(value / 10) % 10 + 1 : value;
    const i = sol.labels.indexOf(want);
    return i < 0 ? 0 : i;
  }

  // Drehung um die Hochachse, die die Beschriftung oben aufrecht stellt.
  // (Ein Spieler dreht den Würfel am Tisch genauso, um die Zahl zu lesen.)
  function uprightYaw(sol, R, i) {
    if (sol.sides === 4) return 0;
    const up = mapv(R, scale(sol.faces[i].v, -1));
    if (Math.hypot(up[0], up[1]) < 1e-6) return 0;
    return -Math.PI / 2 - Math.atan2(up[1], up[0]);
  }

  // --- Licht ---------------------------------------------------------------
  const LIGHT = norm([-0.45, -0.6, 0.66]);
  const HALF = norm(add(LIGHT, [0, 0, 1]));

  // --- öffentliche API ---------------------------------------------------
  // Erzeugt einen Würfel als DOM-Element. `sides` ist 4/6/8/10/12/20 (W100
  // wird als zweiter W10 mit Zehnerbeschriftung gebaut).
  //
  // Der Körper hat keine eigene Bewegung: wer ihn bewegt (die Physik in
  // dice-physik.js), ruft pose(R, z) mit Drehmatrix und Höhe über dem Tisch.
  // Beleuchtung, Schatten und das Ausblenden der Rückseiten folgen daraus.
  function create(sides, opts = {}) {
    const radius = opts.radius || 26;
    const sol = solid(sides, radius);
    const faces = sol.faces;

    const el = document.createElement("div");
    el.className = "die3d";
    el.dataset.die = String(sides);
    el.style.setProperty("--die-size", Math.round(radius * 2.75) + "px");
    // Kamera über der Würfelmitte. Ein fester Faktor je Größe, damit große
    // Körper nicht stärker verzerren als kleine.
    const persp = Math.round(radius * 2.75 * 7);
    el.style.perspective = persp + "px";

    // Schatten auf dem Tisch: weicher Fleck, der mit der Höhe wandert, größer
    // und blasser wird.
    const shadow = document.createElement("div");
    shadow.className = "die3d-shadow";
    const sd = Math.round(sol.C * 2.1);
    shadow.style.width = sd + "px";
    shadow.style.height = sd + "px";
    shadow.style.marginLeft = -sd / 2 + "px";
    shadow.style.marginTop = -sd / 2 + "px";
    el.appendChild(shadow);

    const body = document.createElement("div");
    body.className = "die3d-body";
    el.appendChild(body);

    faces.forEach((face, i) => {
      const css = faceCss(face, sol.k);
      const f = document.createElement("div");
      f.className = "die3d-face";
      f.style.width = css.w + "px";
      f.style.height = css.h + "px";
      f.style.marginLeft = -css.w / 2 + "px";
      f.style.marginTop = -css.h / 2 + "px";
      f.style.clipPath = `polygon(${css.clip})`;
      f.style.transform = css.matrix;
      // Innenfläche etwas kleiner: der Rand drumherum ist die abgeschrägte
      // Kante und fängt das Licht anders als die Fläche.
      const inset = document.createElement("div");
      inset.className = "die3d-inset";
      inset.style.clipPath = `polygon(${css.clipInset})`;
      f.appendChild(inset);

      const put = (text, px, py, fontPx, rotDeg, cls) => {
        const span = document.createElement("span");
        span.className = "die3d-label" + (cls ? " " + cls : "");
        span.textContent = text;
        span.style.left = css.pctX(px).toFixed(2) + "%";
        span.style.top = css.pctY(py).toFixed(2) + "%";
        span.style.fontSize = fontPx.toFixed(1) + "px";
        span.style.transform = `translate(-50%,-50%) rotate(${rotDeg.toFixed(1)}deg)`;
        // Wie auf echten Wuerfeln: 6 und 9 bekommen einen Unterstrich - der
        // Koerper liegt in beliebiger Drehung auf dem Tisch, und um 180 Grad
        // gedreht sieht eine 6 aus wie eine 9.
        if (text === "6" || text === "9") span.classList.add("ambiguous");
        inset.appendChild(span);
        return span;
      };

      if (sides === 4) {
        // W4: an jeder Ecke der Fläche steht die Zahl dieser Ecke, mit dem
        // Fuß zur Flächenmitte. Gelesen wird die Zahl an der obersten Ecke.
        face.idx.forEach((vi, n) => {
          const [x, y] = css.poly.pts[n];
          const px = css.poly.cx + (x - css.poly.cx) * 0.62, py = css.poly.cy + (y - css.poly.cy) * 0.62;
          const rot = Math.atan2(x - css.poly.cx, -(y - css.poly.cy)) * 180 / Math.PI;
          const lab = put(String(vi + 1), px, py, css.poly.inr * 0.62, rot);
          lab.dataset.vertex = String(vi);
        });
      } else {
        const text = labelText(sol, i);
        const small = text.length > 1 ? 0.82 : 1;
        put(text, css.poly.cx, css.poly.cy, css.poly.inr * 1.12 * small, 0);
      }
      body.appendChild(f);
    });
    const faceEls = [...body.children];
    const lit = new Array(faces.length).fill(-1);

    // Rückseiten selbst ausblenden statt über backface-visibility.
    //
    // Alle Flächen liegen im Layout auf demselben Punkt (left/top 50%) und
    // werden erst per matrix3d verschoben. Die Tiefensortierung von
    // preserve-3d greift damit nicht zuverlässig, und Rückseiten malen über
    // Vorderseiten. Da der Körper konvex ist, genügt es, pro Bild nur die nach
    // vorn zeigenden Flächen einzublenden; die überlappen sich nie. Geprüft
    // wird gegen die Blickrichtung zur Fläche, nicht gegen +Z: nahe der
    // Silhouette weicht beides ab, und einzelne Flächen fielen fälschlich weg.
    function cullAndLight(R, z) {
      for (let i = 0; i < faces.length; i++) {
        const f = faces[i];
        const n = mapv(R, f.normal);
        const c = mapv(R, scale(f.center, sol.k));
        const view = [-c[0], -c[1], persp - (c[2] + z)];
        const visible = n[0] * view[0] + n[1] * view[1] + n[2] * view[2] > 0;
        const fe = faceEls[i];
        if (visible !== (fe.style.visibility !== "hidden")) fe.style.visibility = visible ? "visible" : "hidden";
        if (!visible) continue;
        // Beleuchtung: Streulicht dunkelt ab, Glanzlicht hellt auf.
        const lam = Math.max(0, dot(n, LIGHT));
        const sh = Math.min(0.62, Math.max(0, (0.98 - lam) * 0.7));
        const gl = Math.pow(Math.max(0, dot(n, HALF)), 30) * 0.5;
        const key = Math.round(sh * 100) * 1000 + Math.round(gl * 100);
        if (key !== lit[i]) {
          lit[i] = key;
          fe.style.setProperty("--sh", sh.toFixed(3));
          fe.style.setProperty("--gl", gl.toFixed(3));
        }
      }
    }

    let curR = null, curZ = 0;
    // Lage setzen: R zeilenweise, z = Höhe des Mittelpunkts über dem Tisch.
    function pose(R, z = 0, lift = 0) {
      curR = R; curZ = z;
      const h = z + lift;                       // dargestellte Höhe
      body.style.transform =
        `matrix3d(${R[0].toFixed(5)},${R[3].toFixed(5)},${R[6].toFixed(5)},0,` +
        `${R[1].toFixed(5)},${R[4].toFixed(5)},${R[7].toFixed(5)},0,` +
        `${R[2].toFixed(5)},${R[5].toFixed(5)},${R[8].toFixed(5)},0,0,0,${h.toFixed(2)},1)`;
      cullAndLight(R, h);
      // Schatten: Lichtrichtung von links oben - er fällt nach rechts unten.
      // Auf dem Tisch ein enger dunkler Kontaktfleck, in der Luft ein weiter,
      // blasser, versetzter Fleck.
      const hh = Math.max(0, h - sol.C * 0.6);
      const spread = 1 + hh / (sol.C * 2.4);
      shadow.style.transform =
        `translate(${(sol.C * 0.1 + h * 0.34).toFixed(1)}px,${(sol.C * 0.14 + h * 0.46).toFixed(1)}px) scale(${spread.toFixed(3)})`;
      shadow.style.opacity = (0.95 / (1 + hh / (sol.C * 1.6))).toFixed(3);
    }

    // Ruhelage der Leiste: leicht gekippt, damit die Körperform erkennbar ist.
    const REST = mmul(rotXm(-22), rotYm(18));
    pose(REST, 0);

    // Die gefallene Fläche hervorheben. Ohne das muss man bei einem W20 aus
    // zwanzig gleich aussehenden Dreiecken heraussuchen, welches nun gilt.
    // `-1` nimmt die Markierung wieder weg. Beim W4 zählt die Ecke: markiert
    // werden alle Zahlen, die diese Ecke zeigen.
    function markTop(index) {
      if (sides === 4) {
        const vi = index >= 0 ? index : -1;
        body.querySelectorAll(".die3d-label").forEach((l) => l.classList.toggle("is-top-label", Number(l.dataset.vertex) === vi));
        return;
      }
      for (let k = 0; k < faceEls.length; k++) faceEls[k].classList.toggle("is-top", k === index);
    }

    // Ergebnis einer Lage ablesen und merken.
    const readValue = (R) => valueOf(sol, R);
    const topMark = (R) => (sides === 4 ? topVertexIndex(sol, R) : topFaceIndex(sol, R));

    // Ohne Physik direkt so hinlegen, dass `value` oben liegt (reduzierte
    // Bewegung, Zurücksetzen). Aufrecht gedreht, damit die Zahl lesbar ist.
    function showValue(value) {
      const i = faceForValue(sol, value);
      let R = faceUpMat(sol, i);
      if (sides === 4) {
        // Ecke `value-1` nach oben: die Fläche gegenüber nach unten.
        R = mmul(faceUpMat(sol, value - 1), [1, 0, 0, 0, -1, 0, 0, 0, -1]);
      }
      R = mmul(rotZm(uprightYaw(sol, R, i)), R);
      pose(R, 0);
      markTop(sides === 4 ? value - 1 : i);
      return R;
    }

    function reset() {
      pose(REST, 0);
      markTop(-1);
    }

    return {
      el, pose, showValue, reset, markTop, readValue, topMark, solid: sol,
      uprightYaw: (R) => (sides === 4 ? 0 : uprightYaw(sol, R, topFaceIndex(sol, R))),
      currentPose: () => ({ R: curR, z: curZ }),
      faceCount: faces.length,
    };
  }

  return {
    create, solid, valueOf, topFaceIndex, faceForValue, faceUpMat, uprightYaw,
    mmul, rotZm, rotXm, rotYm,
    faceCountFor: (s) => facesOf(SOLIDS[s === 100 ? 10 : s]()).length,
  };
})();
