// Der Charakterbogen als bedienbares Formular.
//
// Vorher hing der Bogen als <iframe> mit dem eingebauten PDF-Betrachter des
// Browsers in der Seite. Der ist ein eigenes Dokument ohne Schnittstelle:
// was dort in ein Feld getippt wurde, konnte diese Seite nicht lesen. Damit
// war "im Bogen aendern und speichern" schlicht nicht moeglich.
//
// Deshalb rendert diese Datei den Bogen selbst - mit pdf.js:
//   * die Seite kommt als Bild auf ein <canvas>,
//   * darueber legt pdf.js seine Formularebene, in der jedes Feld des
//     PDF-Formulars ein echtes <input> im DOM dieser Seite ist.
// Damit laesst sich hineinschreiben UND wieder auslesen; genau das braucht
// der Speichern-Knopf.
//
// pdf.js liegt als Kopie unter vendor/ (kein Build, keine Fremdquelle zur
// Laufzeit - dieselbe Abmachung wie bei pdf-lib).
window.DND_SHEETVIEW = (function () {
  const LIB_SRC = "vendor/pdf.min.js";
  const WORKER_SRC = "vendor/pdf.worker.min.js";

  let libPromise = null;
  function ensureLib() {
    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER_SRC;
      return Promise.resolve(window.pdfjsLib);
    }
    if (!libPromise) {
      libPromise = new Promise((resolve, reject) => {
        const tag = document.createElement("script");
        tag.src = LIB_SRC;
        tag.onload = () => {
          if (!window.pdfjsLib) { reject(new Error("pdf.js konnte nicht geladen werden.")); return; }
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER_SRC;
          resolve(window.pdfjsLib);
        };
        tag.onerror = () => reject(new Error(`${LIB_SRC} nicht gefunden.`));
        document.head.appendChild(tag);
      });
    }
    return libPromise;
  }

  // pdf.js verlangt beim Rendern der Formularebene einen Link-Dienst und eine
  // Uebersetzungsschicht. Der Bogen enthaelt keine Verweise und keine Texte
  // aus pdf.js, deshalb genuegen hier Attrappen.
  const linkServiceStub = {
    externalLinkTarget: 0, externalLinkRel: "", eventBus: null,
    getDestinationHash: () => "#", getAnchorUrl: () => "#",
    addLinkAttributes() {}, isPageVisible: () => true,
    executeNamedAction() {}, executeSetOCGState() {}, cachePageRef() {},
  };
  const l10nStub = {
    get: async (key, args, fallback) => fallback || key,
    getLanguage: () => "de", getDirection: () => "ltr", translate() {},
  };

  // Alle Formularfelder der Ansicht als { Feldname: Wert }. Kaestchen liefern
  // true/false, alles andere den Text.
  function readFields(root) {
    const out = {};
    for (const el of root.querySelectorAll(".annotationLayer input, .annotationLayer textarea, .annotationLayer select")) {
      const name = el.name;
      if (!name) continue;
      out[name] = el.type === "checkbox" || el.type === "radio" ? el.checked : String(el.value ?? "");
    }
    return out;
  }

  // Einzelne Felder der bereits gerenderten Ansicht setzen, ohne den Bogen
  // neu zu zeichnen. Neuzeichnen heisst PDF neu fuellen, neu rastern und die
  // Formularebene neu aufbauen - das dauert Sekunden und wirft den Fokus aus
  // dem Eingabefeld, in dem gerade getippt wird.
  function writeFields(root, values) {
    const gesetzt = {};
    for (const el of root.querySelectorAll(".annotationLayer input, .annotationLayer textarea, .annotationLayer select")) {
      if (!el.name || !(el.name in values)) continue;
      const v = values[el.name];
      if (el.type === "checkbox" || el.type === "radio") { el.checked = !!v; gesetzt[el.name] = !!v; }
      else { el.value = v == null ? "" : String(v); gesetzt[el.name] = el.value; }
    }
    return gesetzt;
  }

  // Bogen erzeugen und in `container` rendern.
  //
  // `scale` richtet sich nach der verfuegbaren Breite: der Bogen soll den
  // Rahmen ausfuellen, ohne dass man waagerecht rollen muss.
  async function render(container, character, opts = {}) {
    const lib = await ensureLib();
    const bytes = await window.DND_SHEET.fillSheet(character);
    // pdf.js uebernimmt den Puffer (transferable) und macht ihn damit
    // unbrauchbar - fuer eigene Zwecke deshalb eine Kopie uebergeben.
    const doc = await lib.getDocument({ data: bytes.slice() }).promise;

    container.innerHTML = "";
    const holder = document.createElement("div");
    holder.className = "sheet-pages";
    // Die Seiten entstehen nacheinander. `data-ready` sagt, wann alle da sind -
    // vorher waeren ausgelesene Felder unvollstaendig (Muenzen und Zauber
    // stehen auf Seite 2).
    holder.dataset.pages = String(doc.numPages);
    holder.dataset.ready = "0";
    container.appendChild(holder);

    const first = await doc.getPage(1);
    const natural = first.getViewport({ scale: 1 });
    const available = Math.max(240, (opts.width || container.clientWidth || 800) - 4);
    const scale = Math.min(3, Math.max(0.4, available / natural.width));
    // Auf hochaufloesenden Bildschirmen mehr Bildpunkte zeichnen, sonst wirkt
    // der Bogen unscharf.
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    for (let n = 1; n <= doc.numPages; n++) {
      const page = n === 1 ? first : await doc.getPage(n);
      const viewport = page.getViewport({ scale });

      const wrap = document.createElement("div");
      wrap.className = "sheet-page";
      wrap.style.width = `${Math.round(viewport.width)}px`;
      wrap.style.height = `${Math.round(viewport.height)}px`;
      // pdf.js rechnet Schriftgroessen und Feldmasse in der Formularebene als
      // `calc(<pdf-punkte> * var(--scale-factor))`. Ohne die Variable ist die
      // Rechnung ungueltig und die Felder bekommen eine Schriftgroesse, die
      // nichts mit dem Bogen zu tun hat.
      wrap.style.setProperty("--scale-factor", String(scale));
      holder.appendChild(wrap);

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width * dpr);
      canvas.height = Math.round(viewport.height * dpr);
      canvas.style.width = `${Math.round(viewport.width)}px`;
      canvas.style.height = `${Math.round(viewport.height)}px`;
      wrap.appendChild(canvas);
      await page.render({
        canvasContext: canvas.getContext("2d"),
        viewport,
        transform: dpr === 1 ? null : [dpr, 0, 0, dpr, 0, 0],
        // `ENABLE_FORMS` heisst hier: alles zeichnen AUSSER den interaktiven
        // Formularfeldern - die kommen gleich als echte Eingabefelder in die
        // Ebene darueber. Ohne das stuende jeder Wert doppelt da, einmal
        // gemalt und einmal im Feld, leicht gegeneinander versetzt.
        // (`ENABLE` dagegen malt die Felder mit - richtig fuer eine reine
        // Ansicht ohne Eingabeebene.)
        annotationMode: opts.readOnly ? lib.AnnotationMode.ENABLE : lib.AnnotationMode.ENABLE_FORMS,
      }).promise;

      const layer = document.createElement("div");
      layer.className = "annotationLayer";
      wrap.appendChild(layer);
      const annotations = await page.getAnnotations({ intent: "display" });
      // `dontFlip`: die Formularebene rechnet in Bildschirm-, nicht in
      // PDF-Koordinaten.
      const vp = viewport.clone({ dontFlip: true });
      const annotationLayer = new lib.AnnotationLayer({
        div: layer, accessibilityManager: null, annotationCanvasMap: null,
        l10n: l10nStub, page, viewport: vp,
      });
      await annotationLayer.render({
        viewport: vp, div: layer, annotations, page,
        renderForms: !opts.readOnly,
        annotationStorage: doc.annotationStorage,
        linkService: linkServiceStub,
        downloadManager: null, imageResourcesPath: "", enableScripting: false,
      });
      if (opts.readOnly) layer.classList.add("is-readonly");
    }

    holder.dataset.ready = "1";

    const handle = {
      // Stand beim Rendern - Grundlage fuer den Vergleich beim Speichern.
      baseline: readFields(container),
      readFields: () => readFields(container),
      // Aendert der Charakter sich anderswo (Geld, Trefferpunkte), wandert der
      // neue Wert direkt in das Feld UND in die Grundlage: er ist ja keine
      // ungespeicherte Eingabe im Bogen, sondern schon gespeichert.
      setFields(values) {
        const gesetzt = writeFields(container, values);
        Object.assign(handle.baseline, gesetzt);
        return gesetzt;
      },
      pages: doc.numPages,
      destroy() { try { doc.destroy(); } catch { /* schon zu */ } },
    };
    return handle;
  }

  return { render, ensureLib, readFields, writeFields };
})();
