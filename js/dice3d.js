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
  // W10 als pentagonale Bipyramide: zwei Spitzen über einem Fünfeckring,
  // zehn Dreiecksflächen.
  //
  // Der echte W10 ist ein pentagonales Trapezoeder mit Drachenvierecken. Das
  // ist hier bewusst NICHT umgesetzt: seine Flächen sind stark gestreckt, und
  // gestreckte Vierecke reissen beim Rendern sichtbar auf, weil alle Flächen
  // im Layout auf demselben Punkt liegen und erst per matrix3d verschoben
  // werden. Dreiecksflächen sind davon nicht betroffen (siehe W8 und W20), und
  // die Bipyramide ist ebenso ein korrekter zehnseitiger Körper.
  function pentagonalBipyramid() {
    const H = 1.15;
    const v = [[0, 0, H], [0, 0, -H]];
    for (let k = 0; k < 5; k++) {
      const a = (k * 2 * Math.PI) / 5;
      v.push([Math.cos(a), Math.sin(a), 0]);
    }
    return v;
  }

  const SOLIDS = {
    4: tetrahedron, 6: cube, 8: octahedron,
    10: pentagonalBipyramid, 12: dodecahedron, 20: icosahedron,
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
      const ordered = pts
        .map((pt) => ({ pt, a: Math.atan2(dot(sub(pt, c), v), dot(sub(pt, c), u)) }))
        .sort((x, y) => x.a - y.a)
        .map((x) => x.pt);
      return { center: c, normal: nOut, u, v, points: ordered };
    });
  }

  // --- Fläche als CSS ----------------------------------------------------
  // matrix3d ist spaltenweise: u, v, n, Position.
  function faceCss(face, radius) {
    const { center, normal, u, v, points } = face;
    const local = points.map((p) => [dot(sub(p, center), u), dot(sub(p, center), v)]);
    const half = Math.max(...local.flat().map(Math.abs));
    const size = 2 * half * radius;
    const clip = local
      .map(([x, y]) => `${(((x / half) + 1) / 2 * 100).toFixed(3)}% ${(((y / half) + 1) / 2 * 100).toFixed(3)}%`)
      .join(", ");
    const c = scale(center, radius);
    const m = [
      u[0], u[1], u[2], 0,
      v[0], v[1], v[2], 0,
      normal[0], normal[1], normal[2], 0,
      c[0], c[1], c[2], 1,
    ];
    return { size, clip, matrix: `matrix3d(${m.map((x) => x.toFixed(6)).join(",")})` };
  }

  // Drehung, die eine Fläche zum Betrachter (+Z) dreht - so zeigt der Würfel
  // nach dem Wurf das tatsächlich gefallene Ergebnis.
  // Achse/Winkel derselben Drehung - fuer die Rechnung unten, die dieselbe
  // Drehung noch einmal als Matrix braucht.
  function faceUpAxisAngle(normal) {
    const z = [0, 0, 1];
    const d = Math.min(1, Math.max(-1, dot(normal, z)));
    const angle = Math.acos(d) * (180 / Math.PI);
    if (angle < EPS) return { ax: [1, 0, 0], angle: 0 };
    if (angle > 180 - EPS) return { ax: [1, 0, 0], angle: 180 };
    return { ax: norm(cross(normal, z)), angle };
  }

  function faceUpRotation(normal) {
    const { ax, angle } = faceUpAxisAngle(normal);
    return `rotate3d(${ax[0].toFixed(6)},${ax[1].toFixed(6)},${ax[2].toFixed(6)},${angle.toFixed(3)}deg)`;
  }

  // --- öffentliche API ---------------------------------------------------
  // Erzeugt einen Würfel als DOM-Element. `sides` ist 4/6/8/10/12/20 (W100
  // wird als zweiter W10 mit Zehnerbeschriftung gebaut).
  function create(sides, opts = {}) {
    const geoSides = sides === 100 ? 10 : sides;
    const radius = opts.radius || 26;
    const verts = SOLIDS[geoSides]();
    const faces = facesOf(verts);

    const el = document.createElement("div");
    el.className = "die3d";
    el.dataset.die = String(sides);
    el.style.setProperty("--die-size", Math.round(radius * 2.75) + "px");

    const body = document.createElement("div");
    body.className = "die3d-body";
    el.appendChild(body);

    // Beschriftung: 1..n, beim W100 in Zehnerschritten (00, 10, ... 90).
    const labels = faces.map((_, i) => (sides === 100 ? String(i * 10).padStart(2, "0") : String(i + 1)));

    faces.forEach((face, i) => {
      const css = faceCss(face, radius);
      const f = document.createElement("div");
      f.className = "die3d-face";
      f.style.width = css.size + "px";
      f.style.height = css.size + "px";
      f.style.marginLeft = -css.size / 2 + "px";
      f.style.marginTop = -css.size / 2 + "px";
      f.style.clipPath = `polygon(${css.clip})`;
      f.style.transform = css.matrix;
      const span = document.createElement("span");
      span.className = "die3d-label";
      span.textContent = labels[i];
      // Wie auf echten Wuerfeln: 6 und 9 bekommen einen Unterstrich. Der
      // Koerper liegt in beliebiger Drehung auf dem Tisch, und um 180 Grad
      // gedreht sieht eine 6 aus wie eine 9 - ohne den Strich waere die
      // markierte Zahl nicht eindeutig lesbar.
      if (span.textContent === "6" || span.textContent === "9") span.classList.add("ambiguous");
      f.appendChild(span);
      body.appendChild(f);
    });

    // Ruhelage: leicht gekippt, damit die Körperform erkennbar ist.
    const REST = "rotateX(-22deg) rotateY(18deg)";
    body.style.transform = REST;

    // Rückseiten selbst ausblenden statt über backface-visibility.
    //
    // Alle Flächen liegen im Layout auf demselben Punkt (left/top 50%) und
    // werden erst per matrix3d verschoben. Die Tiefensortierung von
    // preserve-3d greift damit nicht zuverlässig, und Rückseiten malen über
    // Vorderseiten - bei Oktaeder, Trapezoeder und Ikosaeder deutlich
    // sichtbar. Da der Körper konvex ist, genügt es, pro Bild nur die nach
    // vorn zeigenden Flächen einzublenden; die überlappen sich nie.
    const faceEls = [...body.children];
    function cull() {
      const m = new DOMMatrixReadOnly(getComputedStyle(body).transform);
      // Kamera sitzt auf der z-Achse im Abstand `perspective` über der Mitte.
      const persp = parseFloat(getComputedStyle(el).perspective);
      const camZ = Number.isFinite(persp) ? persp : Infinity;
      const rot = (v) => [
        m.m11 * v[0] + m.m21 * v[1] + m.m31 * v[2],
        m.m12 * v[0] + m.m22 * v[1] + m.m32 * v[2],
        m.m13 * v[0] + m.m23 * v[1] + m.m33 * v[2],
      ];
      for (let i = 0; i < faces.length; i++) {
        const n = rot(faces[i].normal);
        let visible;
        if (camZ === Infinity) {
          visible = n[2] > 0;                       // orthografisch
        } else {
          // Gegen die Blickrichtung zur Fläche prüfen, nicht gegen +Z: nahe
          // der Silhouette weicht beides ab und einzelne Flächen fielen
          // fälschlich weg (sichtbar als Loch im Körper).
          const c = rot(scale(faces[i].center, radius));
          const view = [-c[0], -c[1], camZ - c[2]];
          visible = n[0] * view[0] + n[1] * view[1] + n[2] * view[2] > 0;
        }
        faceEls[i].style.visibility = visible ? "visible" : "hidden";
      }
    }
    // Während einer Drehung jedes Bild neu bewerten.
    let cullTimer = null;
    function cullFor(ms) {
      cancelAnimationFrame(cullTimer);
      const until = performance.now() + ms;
      const tick = () => {
        cull();
        if (performance.now() < until) cullTimer = requestAnimationFrame(tick);
      };
      tick();
    }

    // Die gefallene Fläche hervorheben. Ohne das muss man bei einem W20 aus
    // zwanzig gleich aussehenden Dreiecken heraussuchen, welches nun gilt -
    // die Zahl steht zwar oben, geht zwischen den Nachbarflächen aber unter.
    // `-1` nimmt die Markierung wieder weg.
    // Kippung der Ruhelage. Als Konstanten, weil die Aufricht-Rechnung unten
    // exakt dieselbe Drehung noch einmal aufbauen muss.
    const TILT_X = -12, TILT_Y = 10;

    // Wie weit erscheint die Beschriftung der Flaeche `i` auf dem Bildschirm
    // verdreht, wenn der Koerper eingerastet ist? Die Flaeche liegt per
    // matrix3d in ihrer Ebene: die lokale x-Achse zeigt entlang `u`, die
    // lokale y-Achse entlang `v`. In CSS waechst y nach unten, "oben" auf der
    // Beschriftung ist also -v. Dieser Vektor wird durch dieselbe Drehung
    // geschickt, die auch der Koerper bekommt, und der Winkel seiner
    // Bildschirmprojektion gegenueber der Senkrechten abgelesen.
    //
    // Die Drehung des ganzen Elements (der Wuerfel liegt gedreht auf dem
    // Tisch) kommt oben drauf - sie steht im transform von `el` und wird
    // hier direkt abgelesen, damit die Physik nichts davon wissen muss.
    function labelScreenAngle(i) {
      const f = faces[i];
      const q = faceUpAxisAngle(f.normal);
      const m = new DOMMatrix()
        .rotateAxisAngle(1, 0, 0, TILT_X)
        .rotateAxisAngle(0, 1, 0, TILT_Y)
        .rotateAxisAngle(q.ax[0], q.ax[1], q.ax[2], q.angle);
      const up = m.transformPoint({ x: -f.v[0], y: -f.v[1], z: -f.v[2], w: 0 });
      const own = Math.atan2(up.x, -up.y) * (180 / Math.PI);

      let outer = 0;
      const t = getComputedStyle(el).transform;
      if (t && t !== "none") {
        const em = new DOMMatrixReadOnly(t);
        // Verschiebung und gleichmaessige Skalierung aendern den Winkel nicht.
        outer = Math.atan2(em.m12, em.m11) * (180 / Math.PI);
      }
      return own + outer;
    }

    function markTop(index) {
      for (let k = 0; k < faceEls.length; k++) faceEls[k].classList.toggle("is-top", k === index);
    }

    // Laeuft gerade die Wurfanimation? Solange sie laeuft, steht das Ergebnis
    // noch nicht - ein settle() von aussen wuerde die Zahl vorzeitig
    // aufdecken und die Animation mitten im Lauf abschneiden.
    let rolling = false;

    function settle(value) {
      const i = sides === 100
        ? Math.max(0, Math.min(faces.length - 1, Math.round(value / 10) % 10))
        : Math.max(0, Math.min(faces.length - 1, value - 1));
      // Zur Fläche drehen und dabei leicht kippen, damit es plastisch bleibt.
      // Die vorangestellte Drehung um die Blickachse richtet die Zahl auf:
      // ohne sie stünde sie in beliebigem Winkel - beim Wurf davor lag der
      // Körper ja auch in beliebiger Drehung auf dem Tisch. Ein Spieler dreht
      // den Würfel am Tisch genauso, um sein Ergebnis zu lesen.
      const upright = -labelScreenAngle(i);
      body.style.transform =
        `rotateZ(${upright.toFixed(2)}deg) rotateX(${TILT_X}deg) rotateY(${TILT_Y}deg) ${faceUpRotation(faces[i].normal)}`;
      markTop(i);
      // Kurzes Aufleuchten beim Landen. Die Klasse muss erst weg und nach
      // einem Reflow wieder dran, sonst startet die Animation beim zweiten
      // Wurf auf dieselbe Zahl gar nicht.
      el.classList.remove("just-landed");
      void el.offsetWidth;
      el.classList.add("just-landed");
      cullFor(420);
    }

    // Wurfanimation: mehrere volle Umdrehungen auf einer zufälligen Achse,
    // danach auf die Ergebnisfläche einrasten. Das Ergebnis wird NICHT hier
    // gewürfelt - es kommt von aussen, die Animation zeigt es nur.
    function roll(value, done) {
      const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) { settle(value); if (done) done(); return; }
      const ax = norm([Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1]);
      const turns = 720 + Math.floor(Math.random() * 540);
      // Waehrend des Wurfs steht noch kein Ergebnis fest - die Markierung des
      // vorigen Wurfs muss also weg, sonst leuchtet eine Flaeche mit, die
      // gerade gar nichts bedeutet.
      markTop(-1);
      el.classList.remove("just-landed");
      el.classList.add("rolling");
      rolling = true;
      body.style.transition = "none";
      body.style.transform = REST;
      // Reflow erzwingen, damit der Startzustand wirklich gesetzt ist.
      void body.offsetWidth;
      body.style.transition = "transform 900ms cubic-bezier(.17,.72,.3,1)";
      body.style.transform = `rotate3d(${ax.join(",")},${turns}deg)`;
      cullFor(950);
      setTimeout(() => {
        body.style.transition = "transform 380ms cubic-bezier(.2,.9,.3,1)";
        rolling = false;
        settle(value);
        el.classList.remove("rolling");
        if (done) done();
      }, 900);
    }

    function reset() {
      body.style.transition = "transform 320ms ease";
      body.style.transform = REST;
      markTop(-1);
      el.classList.remove("just-landed");
      cullFor(360);
    }

    // Einmal direkt kullen, damit der Körper schon vor der ersten Drehung
    // korrekt aussieht. requestAnimationFrame, weil das Element in diesem
    // Moment noch nicht im Dokument hängt und getComputedStyle sonst nichts
    // Brauchbares liefert.
    requestAnimationFrame(() => cull());

    // Nach aussen wird settle() waehrend einer laufenden Wurfanimation
    // ignoriert: der Aufrufer (die Physik) ruft es, wenn ein Wuerfel zur Ruhe
    // kommt - das kann waehrend der Animation passieren, wenn ein spaeter
    // geworfener Wuerfel den ersten noch einmal anstoesst.
    const settleIfIdle = (value) => { if (!rolling) settle(value); };

    return { el, roll, settle: settleIfIdle, reset, cull, markTop, isRolling: () => rolling, faceCount: faces.length };
  }

  return { create, faceCountFor: (s) => facesOf(SOLIDS[s === 100 ? 10 : s]()).length };
})();
