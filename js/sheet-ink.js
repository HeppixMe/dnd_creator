// In den Charakterbogen hineinmalen - mit dem Apple Pencil, der Maus oder
// dem Finger.
//
// Warum eine eigene Ebene:
// js/sheet-view.js rastert jede Bogenseite auf ein <canvas> und legt darueber
// die Formularebene von pdf.js. Beides wird bei jedem Neuzeichnen verworfen.
// Striche gehoeren also NICHT dorthin, sondern auf eine dritte Ebene, und
// ihre Punkte werden in PDF-PUNKTEN gespeichert, nicht in Bildschirmpunkten:
// nur dann liegt ein Strich nach einem Neuzeichnen mit anderem Maszstab,
// nach einem Fensterwechsel oder auf einem anderen Geraet wieder an
// derselben Stelle auf dem Bogen.
//
// Was vom Apple Pencil kommt und was nicht:
// Pointer Events trennen die Eingabearten (`pointerType`). Zwei Dinge sind
// daran wichtig und beide aus der Praxis:
//
//   * HANDBALLENERKENNUNG. Wer mit dem Pencil schreibt, legt die Hand auf.
//     Ohne Trennung malt der Handballen mit. Sobald also EIN Stift gesehen
//     wurde, zeichnen Beruehrungen nicht mehr - der Finger bleibt nur auf
//     Geraeten ohne Stift ein Malwerkzeug.
//   * `touch-action: none`. Fehlt das, rollt Safari die Seite, statt den
//     Strich zu zeichnen. Deshalb nimmt die Ebene Zeiger nur an, solange der
//     Zeichenmodus laeuft - sonst liegt sie durchsichtig und unbeteiligt
//     ueber dem Bogen, und die Formularfelder darunter bleiben bedienbar.
//
// Der Druck (`e.pressure`) steuert die Strichbreite. Der Pencil liefert
// echte Werte, Maus und Finger melden 0,5 - deshalb ist die Breite nie ganz
// vom Druck abhaengig, sonst waere ein Mausstrich halb so breit wie gewollt.
// `getCoalescedEvents()` holt die Zwischenpunkte, die der Pencil mit 120 Hz
// liefert, aber nur gesammelt ausliefert; ohne sie wird eine schnelle Kurve
// eckig.
//
// Gespeichert wird am Charakter unter `ink`, je Seite:
//
//   character.ink = { "1": [ { farbe, breite, punkte: [[x, y, druck], ...] } ] }
//
// Dieselbe Form liest js/sheet-pdf.js, um die Striche in die
// herunterladbare Datei zu malen.
window.DND_INK = (function () {
  // Vier Farben genuegen und halten die Leiste schmal: Tinte, Rot fuer
  // Anmerkungen, Blau und Gruen. Bleistiftgrau waere auf dem Bogen zu blass.
  const FARBEN = [
    { key: "tinte", de: "Tinte", css: "#1b1b1f" },
    { key: "rot", de: "Rot", css: "#b3261e" },
    { key: "blau", de: "Blau", css: "#1a54a8" },
    { key: "gruen", de: "Grün", css: "#1d6b3a" },
  ];
  const BREITEN = [
    { key: "fein", de: "fein", pt: 0.8 },
    { key: "mittel", de: "mittel", pt: 1.6 },
    { key: "breit", de: "breit", pt: 3.2 },
  ];
  const farbeVon = (key) => (FARBEN.find((f) => f.key === key) || FARBEN[0]);
  const breiteVon = (key) => (BREITEN.find((b) => b.key === key) || BREITEN[1]);

  // Punkte unter diesem Abstand (in PDF-Punkten) bringen nichts: sie machen
  // den Datensatz gross, ohne den Strich zu aendern.
  const MIN_ABSTAND = 0.75;
  // Radius des Radierers in PDF-Punkten.
  const RADIER_RADIUS = 6;

  const rund = (n) => Math.round(n * 10) / 10;

  function striche(character, seite) {
    const alle = character.ink || {};
    return alle[String(seite)] || [];
  }
  function setzeStriche(character, seite, liste) {
    character.ink = character.ink || {};
    if (liste.length) character.ink[String(seite)] = liste;
    else delete character.ink[String(seite)];
    // Ein leeres Objekt ist kein Zustand, den der Charakter tragen muss.
    if (!Object.keys(character.ink).length) delete character.ink;
  }
  function anzahl(character) {
    return Object.values(character.ink || {}).reduce((s, l) => s + l.length, 0);
  }

  // Einen Strich auf einen 2D-Kontext zeichnen. `scale` rechnet PDF-Punkte in
  // Bildschirmpunkte, `dpr` auf Bildpunkte.
  function maleStrich(ctx, strich, scale, dpr) {
    const p = strich.punkte;
    if (!p.length) return;
    const f = scale * dpr;
    ctx.strokeStyle = farbeVon(strich.farbe).css;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const grund = breiteVon(strich.breite).pt;
    if (p.length === 1) {
      // Ein einzelner Tipp ist ein Punkt, kein Strich.
      ctx.fillStyle = farbeVon(strich.farbe).css;
      ctx.beginPath();
      ctx.arc(p[0][0] * f, p[0][1] * f, (grund * druckBreite(p[0][2]) * f) / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    // Segmentweise, weil die Breite mit dem Druck wechselt - ein einziger
    // Pfad kann nur eine Breite tragen.
    for (let i = 1; i < p.length; i++) {
      ctx.beginPath();
      ctx.lineWidth = grund * druckBreite((p[i - 1][2] + p[i][2]) / 2) * f;
      ctx.moveTo(p[i - 1][0] * f, p[i - 1][1] * f);
      ctx.lineTo(p[i][0] * f, p[i][1] * f);
      ctx.stroke();
    }
  }
  // Maus und Finger melden 0,5 - voll vom Druck abhaengig waere ihr Strich
  // also nur halb so breit wie eingestellt.
  function druckBreite(druck) {
    const d = typeof druck === "number" && druck > 0 ? druck : 0.5;
    return 0.45 + 0.75 * d;
  }

  function attach(container, character, opts = {}) {
    const holder = container.querySelector(".sheet-pages");
    if (!holder) return null;
    const seiten = [...holder.querySelectorAll(".sheet-page")];
    if (!seiten.length) return null;

    const state = {
      aktiv: false,
      werkzeug: "stift",
      farbe: "tinte",
      breite: "mittel",
      // Sobald ein Stift gesehen wurde, zeichnen Beruehrungen nicht mehr.
      stiftGesehen: false,
    };
    // Reihenfolge der gezeichneten Striche ueber alle Seiten - fuer
    // "Zurueck". Ein Stapel je Seite koennte die Reihenfolge nicht halten.
    const verlauf = [];
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const flaechen = [];

    for (let i = 0; i < seiten.length; i++) {
      const wrap = seiten[i];
      const seite = i + 1;
      const scale = Number(wrap.style.getPropertyValue("--scale-factor")) || 1;
      const breitePx = wrap.clientWidth || parseFloat(wrap.style.width) || 0;
      const hoehePx = wrap.clientHeight || parseFloat(wrap.style.height) || 0;
      const canvas = document.createElement("canvas");
      canvas.className = "sheet-ink";
      canvas.width = Math.round(breitePx * dpr);
      canvas.height = Math.round(hoehePx * dpr);
      canvas.style.width = `${Math.round(breitePx)}px`;
      canvas.style.height = `${Math.round(hoehePx)}px`;
      canvas.dataset.seite = String(seite);
      wrap.appendChild(canvas);
      const flaeche = { seite, canvas, ctx: canvas.getContext("2d"), scale };
      flaechen.push(flaeche);
      zeichneNeu(flaeche);
      verdrahte(flaeche);
    }

    function zeichneNeu(flaeche) {
      const { ctx, canvas, scale, seite } = flaeche;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const s of striche(character, seite)) maleStrich(ctx, s, scale, dpr);
    }
    const alleNeu = () => flaechen.forEach(zeichneNeu);

    // Bildschirmpunkt -> PDF-Punkt. Ueber die Lage des Elements gerechnet,
    // nicht ueber offsetX/offsetY: letztere beziehen sich beim Zeichnen mit
    // Zeigererfassung auf wechselnde Elemente.
    function punktVon(flaeche, e) {
      const r = flaeche.canvas.getBoundingClientRect();
      const sx = r.width ? flaeche.canvas.width / dpr / r.width : 1;
      const sy = r.height ? flaeche.canvas.height / dpr / r.height : 1;
      return [
        rund(((e.clientX - r.left) * sx) / flaeche.scale),
        rund(((e.clientY - r.top) * sy) / flaeche.scale),
        Math.round((typeof e.pressure === "number" ? e.pressure : 0.5) * 100) / 100,
      ];
    }

    function darfZeichnen(e) {
      if (!state.aktiv) return false;
      if (e.pointerType === "pen") { state.stiftGesehen = true; return true; }
      // Handballenerkennung: wo ein Stift im Spiel ist, malt die Hand nicht.
      if (e.pointerType === "touch") return !state.stiftGesehen;
      return true;
    }

    function verdrahte(flaeche) {
      let laufend = null;
      const { canvas } = flaeche;

      canvas.addEventListener("pointerdown", (e) => {
        if (!darfZeichnen(e)) return;
        // Der Radiergummi am Pencil kommt als Taste 5 bzw. als
        // `pointerType: "eraser"`.
        const radiert = state.werkzeug === "radierer" || e.pointerType === "eraser" || e.button === 5;
        e.preventDefault();
        try { canvas.setPointerCapture(e.pointerId); } catch { /* unbekannte Zeigerkennung */ }
        if (radiert) { laufend = { radierer: true }; radiere(flaeche, punktVon(flaeche, e)); return; }
        laufend = {
          farbe: state.farbe, breite: state.breite,
          punkte: [punktVon(flaeche, e)],
        };
        const liste = [...striche(character, flaeche.seite), laufend];
        setzeStriche(character, flaeche.seite, liste);
        verlauf.push({ seite: flaeche.seite, strich: laufend });
        zeichneNeu(flaeche);
      });

      canvas.addEventListener("pointermove", (e) => {
        if (!laufend) return;
        e.preventDefault();
        // Die Zwischenpunkte des Pencils kommen gesammelt; ohne sie wird eine
        // schnelle Kurve eckig.
        const rohe = typeof e.getCoalescedEvents === "function" && e.getCoalescedEvents().length
          ? e.getCoalescedEvents() : [e];
        if (laufend.radierer) {
          for (const r of rohe) radiere(flaeche, punktVon(flaeche, r));
          return;
        }
        let neu = false;
        for (const r of rohe) {
          const pt = punktVon(flaeche, r);
          const letzt = laufend.punkte[laufend.punkte.length - 1];
          const dx = pt[0] - letzt[0], dy = pt[1] - letzt[1];
          if (dx * dx + dy * dy < MIN_ABSTAND * MIN_ABSTAND) continue;
          laufend.punkte.push(pt);
          neu = true;
        }
        if (neu) zeichneNeu(flaeche);
      });

      const ende = (e) => {
        if (!laufend) return;
        try { canvas.releasePointerCapture(e.pointerId); } catch { /* schon weg */ }
        laufend = null;
        melde();
      };
      canvas.addEventListener("pointerup", ende);
      canvas.addEventListener("pointercancel", ende);
      canvas.addEventListener("pointerleave", (e) => { if (laufend) ende(e); });
    }

    // Radieren nimmt ganze Striche weg, nicht Teile davon. Teilweise zu
    // radieren hiesse, Striche zu zerschneiden und neu zu nummerieren - fuer
    // Anmerkungen auf einem Bogen ist das mehr Umstand als Nutzen.
    function radiere(flaeche, pt) {
      const liste = striche(character, flaeche.seite);
      const bleibt = liste.filter((s) => !trifft(s, pt));
      if (bleibt.length === liste.length) return;
      for (const s of liste) {
        if (bleibt.includes(s)) continue;
        const i = verlauf.findIndex((v) => v.strich === s);
        if (i >= 0) verlauf.splice(i, 1);
      }
      setzeStriche(character, flaeche.seite, bleibt);
      zeichneNeu(flaeche);
      melde();
    }
    function trifft(strich, pt) {
      for (const p of strich.punkte) {
        const dx = p[0] - pt[0], dy = p[1] - pt[1];
        if (dx * dx + dy * dy <= RADIER_RADIUS * RADIER_RADIUS) return true;
      }
      return false;
    }

    let meldeTimer = null;
    function melde() {
      // Die Zahl in der Leiste sofort nachziehen - sie zaehlt, was man gerade
      // gemalt hat, und stand sonst bis zum naechsten Klick auf der alten
      // Zahl.
      frischeLeiste();
      // Gespeichert wird gesammelt: ein Strich loest sonst bei jedem
      // Loslassen ein Speichern aus, und beim Schreiben entstehen viele
      // kurze Striche in Folge.
      if (meldeTimer) clearTimeout(meldeTimer);
      meldeTimer = setTimeout(() => { meldeTimer = null; if (opts.onChange) opts.onChange(); }, 400);
    }

    // --- Leiste ------------------------------------------------------------
    const bar = document.createElement("div");
    bar.className = "ink-bar";
    bar.innerHTML = `
      <button type="button" class="button secondary" data-ink="an">✏️ Zeichnen</button>
      <span class="ink-tools" hidden>
        <span class="ink-group" role="group" aria-label="Farbe">
          ${FARBEN.map((f) => `<button type="button" class="ink-farbe" data-ink-farbe="${f.key}"
             style="--ink-farbe: ${f.css}" title="${f.de}" aria-label="${f.de}"></button>`).join("")}
        </span>
        <span class="ink-group" role="group" aria-label="Strichbreite">
          ${BREITEN.map((b) => `<button type="button" class="ink-breite" data-ink-breite="${b.key}"
             title="${b.de}" aria-label="${b.de}">${b.de}</button>`).join("")}
        </span>
        <button type="button" class="ink-werkzeug" data-ink-werkzeug="radierer" title="Radierer">🩹 Radierer</button>
        <button type="button" class="link-button" data-ink="zurueck">↶ Zurück</button>
        <button type="button" class="link-button" data-ink="leeren">Alles löschen</button>
        <span class="hint ink-zahl"></span>
      </span>`;
    container.insertBefore(bar, holder);

    const tools = bar.querySelector(".ink-tools");
    const anKnopf = bar.querySelector('[data-ink="an"]');
    const zahl = bar.querySelector(".ink-zahl");

    function frischeLeiste() {
      anKnopf.classList.toggle("chosen", state.aktiv);
      anKnopf.setAttribute("aria-pressed", String(state.aktiv));
      tools.hidden = !state.aktiv;
      holder.classList.toggle("ink-aktiv", state.aktiv);
      for (const el of bar.querySelectorAll("[data-ink-farbe]")) {
        el.classList.toggle("chosen", el.dataset.inkFarbe === state.farbe && state.werkzeug === "stift");
      }
      for (const el of bar.querySelectorAll("[data-ink-breite]")) {
        el.classList.toggle("chosen", el.dataset.inkBreite === state.breite);
      }
      bar.querySelector('[data-ink-werkzeug="radierer"]')
        .classList.toggle("chosen", state.werkzeug === "radierer");
      const n = anzahl(character);
      zahl.textContent = n === 1 ? "1 Strich" : `${n} Striche`;
      zahl.hidden = !n;
    }

    bar.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.ink === "an") { state.aktiv = !state.aktiv; frischeLeiste(); return; }
      if (b.dataset.inkFarbe) { state.farbe = b.dataset.inkFarbe; state.werkzeug = "stift"; frischeLeiste(); return; }
      if (b.dataset.inkBreite) { state.breite = b.dataset.inkBreite; frischeLeiste(); return; }
      if (b.dataset.inkWerkzeug === "radierer") {
        state.werkzeug = state.werkzeug === "radierer" ? "stift" : "radierer";
        frischeLeiste();
        return;
      }
      if (b.dataset.ink === "zurueck") {
        const letzt = verlauf.pop();
        if (!letzt) return;
        const liste = striche(character, letzt.seite).filter((s) => s !== letzt.strich);
        setzeStriche(character, letzt.seite, liste);
        alleNeu(); frischeLeiste(); melde();
        return;
      }
      if (b.dataset.ink === "leeren") {
        if (!anzahl(character)) return;
        delete character.ink;
        verlauf.length = 0;
        alleNeu(); frischeLeiste(); melde();
      }
    });
    frischeLeiste();

    return {
      bar,
      anzahl: () => anzahl(character),
      aktiv: () => state.aktiv,
      zeichneNeu: alleNeu,
      destroy() {
        if (meldeTimer) clearTimeout(meldeTimer);
        bar.remove();
        for (const f of flaechen) f.canvas.remove();
      },
    };
  }

  return { attach, FARBEN, BREITEN, farbeVon, breiteVon, druckBreite, anzahl, striche };
})();
