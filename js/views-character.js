// Charaktere: Dashboard, Detailansicht (mit Bogen-Vorschau), Play-Screen
// (Notizen links, Charakterbogen mittig, Würfel rechts), Inventar, Notizbuch,
// Gruppe. Die Erstellung selbst liegt in js/wizard.js.
(function () {
  const { escapeHtml, renderMarkdown, rollDie, downloadJson } = window.DND_LIB;

  // Eine Zeichnung ist immer eine data:-URL aus dem eigenen <canvas>. Aus einem
  // importierten oder abgeglichenen Charakter kann dort aber alles Moegliche
  // stehen - und der Wert landet unescapiert in einem src-Attribut. Mit
  // 'x" onerror="..."' liess sich so beim blossen Anzeigen der Notiz Code im
  // Kontext der App ausfuehren (nachgewiesen im Notizbuch und im
  // Spielen-Bildschirm). Deshalb: nur echte Bild-Daten-URLs durchlassen,
  // alles andere verwerfen.
  const BILD_DATEN_URL = /^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);base64,[A-Za-z0-9+/=\s]*$/i;
  const sicheresBild = (wert) => (typeof wert === "string" && BILD_DATEN_URL.test(wert) ? wert : "");
  const STORE = window.DND_STORE;
  const CKEY = STORE.KEYS.characters;
  const fmtMod = (m) => (m >= 0 ? `+${m}` : `${m}`);

  // --- Dashboard ---
  // Wann der Entwurf zuletzt angefasst wurde, in Worten. Eine Uhrzeit sagt
  // hier weniger als "vor 10 Minuten" - es geht nur darum, ob das eben war
  // oder vor Wochen.
  function vorWieLange(iso) {
    const t = Date.parse(iso || "");
    if (!Number.isFinite(t)) return "";
    const min = Math.floor((Date.now() - t) / 60000);
    if (min < 1) return "gerade eben";
    if (min < 60) return `vor ${min} Minute${min === 1 ? "" : "n"}`;
    const std = Math.floor(min / 60);
    if (std < 24) return `vor ${std} Stunde${std === 1 ? "" : "n"}`;
    const tage = Math.floor(std / 24);
    return `vor ${tage} Tag${tage === 1 ? "" : "en"}`;
  }

  // Die Karte für eine unterbrochene Erstellung. Der Entwurf lag bisher
  // unsichtbar im Speicher: wer die Seite verliess, fand bei seinen
  // Charakteren nichts davon und musste erraten, dass "Neuer Charakter" ihn
  // zurückbringt.
  function entwurfKarteHtml(info) {
    if (!info) return "";
    const zeile = [info.klasse, info.volk].filter(Boolean).join(" · ");
    const stand = info.schritte
      ? (info.schritt ? `Schritt ${info.schritt} von ${info.schritte}` : "am Anfang")
      : "am Anfang";
    return `
      <div class="card character-card draft-card">
        <a class="draft-link" href="#/characters/new">
          <div class="character-heading">
            <div class="character-avatar placeholder small">✎</div>
            <div><strong>${escapeHtml(info.name || "Unbenannter Entwurf")}</strong><br>
              <span class="hint">${escapeHtml(zeile || "noch nichts gewählt")}${zeile ? ` · Stufe ${info.stufe}` : ""}</span></div>
          </div>
          <p class="hint draft-state"><span class="draft-badge">Unfertig</span> ${escapeHtml(stand)}${
            info.geaendert ? ` · ${escapeHtml(vorWieLange(info.geaendert))}` : ""}</p>
        </a>
        <div class="cta-row draft-actions">
          <a class="button" href="#/characters/new">▸ Fortsetzen</a>
          <button type="button" class="link-button" id="draft-discard">verwerfen</button>
        </div>
      </div>`;
  }

  window.DND_VIEWS.dashboard = {
    render(_p, root) {
      const chars = STORE.list(CKEY);
      const entwurf = window.DND_WIZARD?.entwurfInfo?.() || null;
      root.innerHTML = `
        <div class="page">
          <div class="detail-header">
            <h1 class="ornate">Meine Charaktere</h1>
            <a class="button" href="#/characters/new">${entwurf ? "▸ Erstellung fortsetzen" : "✦ Neuer Charakter"}</a>
          </div>
          <div class="vine-divider" aria-hidden="true"></div>
          ${chars.length === 0 && !entwurf ? '<p class="hint">Noch keine Charaktere. Der Assistent führt dich Schritt für Schritt durch die Erstellung.</p>' : ""}
          <div class="card-grid">
            ${entwurfKarteHtml(entwurf)}
            ${chars.map((c) => {
              const d = window.DND_SHEET.derive(c);
              return `
              <a class="card character-card" href="#/characters/${c.id}">
                <div class="character-heading">
                  <div class="character-avatar placeholder small">${c.avatarEmoji || "🧝"}</div>
                  <div><strong>${escapeHtml(c.name || "Unbenannt")}</strong><br>
                    <span class="hint">${escapeHtml(d.classLine)} · Stufe ${d.level}</span></div>
                </div>
              </a>`;
            }).join("")}
          </div>
          <div class="cta-row dashboard-more">
            <a class="button secondary" href="#/party">▸ Erweitert: Gruppenübersicht</a>
          </div>
        </div>`;

      const verwerfen = root.querySelector("#draft-discard");
      if (verwerfen) verwerfen.addEventListener("click", () => {
        if (!confirm("Die unfertige Erstellung verwerfen? Das lässt sich nicht rückgängig machen.")) return;
        window.DND_WIZARD.verwirfEntwurf();
        window.DND_VIEWS.dashboard.render(_p, root);
      });
    },
  };

  // --- Detailansicht: Werte-Überblick + Bogen ---
  // --- Stufen-Schieberegler auf der Uebersicht ---------------------------
  // Die Stufe steckt in `classes[]`; `className/subclass/targetLevel` sind
  // nur Spiegelfelder. Der Regler aendert immer die ERSTE Klasse - bei
  // Multiklassen waere sonst unklar, welche Klasse steigen soll.
  const primaryClassName = (d) =>
    window.DND_DATA.classes.find((c) => c.slug === d.entries[0]?.classSlug)?.name || d.entries[0]?.classSlug || "";

  // Unter diese Gesamtstufe kann der Regler nicht: die erste Klasse muss
  // mindestens Stufe 1 behalten, die uebrigen bleiben unangetastet.
  function levelMin(character, d) {
    const entries = d.entries || [];
    if (entries.length <= 1) return 1;
    return entries.slice(1).reduce((s, e) => s + e.level, 0) + 1;
  }

  // Faellige, aber noch nicht vergebene Steigerungen.
  //
  // Der Stufenregler und das Stufenfeld im Bogen heben die Stufe, ohne nach
  // einer Steigerung zu fragen - der gefuehrte Stufenaufstieg tut das, aber
  // niemand muss ihn benutzen. Bisher fiel die Steigerung dabei einfach unter
  // den Tisch: sie stand nirgends und wirkte nirgends. Deshalb sammeln wir
  // die offenen Slots ein und zeigen sie auf der Charakterseite an.
  function openAsiSlots(character) {
    const R = window.DND_RULES;
    return R.asiSlotsFor(R.classEntries(character)).filter((slot) => {
      const asi = (character.asiChoices || {})[slot.key];
      const feat = (character.featChoices || {})[slot.key];
      if (feat?.slug) return false;
      return Object.values(asi || {}).reduce((sum, v) => sum + v, 0) < 2;
    });
  }

  function applyLevel(character, wanted) {
    const R = window.DND_RULES;
    const entries = R.classEntries(character).map((e) => ({ ...e }));
    if (!entries.length) return;
    const others = entries.slice(1).reduce((s, e) => s + e.level, 0);
    const next = Math.max(1, Math.min(20 - others, wanted - others));
    if (next === entries[0].level) return;
    entries[0].level = next;

    const before = character.hp?.max ?? 0;
    character.classes = entries;
    character.className = entries[0].classSlug;
    character.subclass = entries[0].subclass || "";
    character.targetLevel = entries.reduce((s, e) => s + e.level, 0);

    // Trefferpunkte neu aus den Durchschnittswerten - beim Absenken liesse
    // sich ein frueherer Wuerfelwurf ohnehin nicht rueckrechnen, und so ist
    // das Ergebnis in beide Richtungen dasselbe.
    const conMod = window.DND_SHEET.derive(character).mod("constitution");
    // Dieselbe Rechnung wie auf dem Bogen - "Robust", Zwergenzaehigkeit und
    // Drachenzaehigkeit wachsen mit. Hier stand vorher nur das Talent, der
    // Bogen rechnete auch das Volk: ein Huegelzwerg hatte zwei verschiedene
    // Maxima.
    const max = R.maxHpFor(character, entries, conMod);
    character.hp = character.hp || { current: max, max, temp: 0 };
    character.hp.max = max;
    // Aktuelle TP um dieselbe Differenz mitziehen, wie es der gefuehrte
    // Stufenaufstieg tut - und nie ueber das neue Maximum hinaus.
    const delta = max - before;
    character.hp.current = Math.max(0, Math.min(max, (character.hp.current ?? max) + delta));
  }

  window.DND_VIEWS.characterDetail = {
    // async, weil der Bogen mit pdf.js gerendert wird und der Speichern-Knopf
    // den Stand beim Rendern braucht.
    async render(params, root) {
      const [id] = params;
      const character = STORE.get(CKEY, id);
      if (!character) { root.innerHTML = '<p class="error">Charakter nicht gefunden.</p>'; return; }
      const R = window.DND_RULES;
      const d = window.DND_SHEET.derive(character);
      const race = window.DND_DATA.races.find((r) => r.slug === character.race);
      const bg = window.DND_DATA.backgrounds.find((b) => b.slug === character.background);
      const offen = openAsiSlots(character);
      const classNameOf = (slug) => window.DND_DATA.classes.find((c) => c.slug === slug)?.name || slug;

      root.innerHTML = `
        <div class="page">
          <div class="character-heading">
            <div class="character-avatar placeholder">${character.avatarEmoji || "🧝"}</div>
            <div>
              <h1 class="ornate">${escapeHtml(character.name)}</h1>
              <p class="hint">${escapeHtml(d.classLine)} · ${escapeHtml(race?.name || "–")} · ${escapeHtml(bg?.name || "–")} · Stufe ${d.level}</p>
            </div>
          </div>
          <div class="vine-divider" aria-hidden="true"></div>
          <div class="level-controls">
            <a class="button" href="#/characters/${id}/play">▶ Spielen</a>
            <button class="button secondary" id="dl-pdf">⬇ Charakterbogen (PDF)</button>
            <button class="button secondary" id="export-json">JSON</button>
            <a class="button secondary" href="#/characters/${id}/edit">Bearbeiten</a>
            <a class="button secondary" href="#/characters/${id}/inventory">Inventar</a>
            <a class="button secondary" href="#/characters/${id}/timeline">Zeitleiste</a>
            <a class="button secondary" href="#/characters/${id}/notebook">Notizbuch</a>
            <button class="button secondary danger" id="delete-char">Löschen</button>
          </div>
          <div class="stat-grid">
            <div><span class="hint">Stufe</span><strong>${d.level}</strong></div>
            <div><span class="hint">Übungsbonus</span><strong>${fmtMod(d.pb)}</strong></div>
            <div><span class="hint">Rüstungsklasse</span><strong>${d.ac}</strong></div>
            <div><span class="hint">Trefferpunkte</span><strong>${character.hp?.max ?? d.snapshot.hitPoints}</strong></div>
          </div>
          <div class="level-slider">
            <label for="level-range">Stufe schnell ändern
              <output id="level-out">${d.level}</output>
            </label>
            <input type="range" id="level-range" min="${levelMin(character, d)}" max="20" step="1" value="${d.level}"
                   aria-describedby="level-slider-note"/>
            <p class="hint" id="level-slider-note">
              ${d.entries.length > 1
                ? `Ändert die Stufe von <strong>${escapeHtml(primaryClassName(d))}</strong>; die übrigen Klassen bleiben unberührt.`
                : "Trefferpunkte werden dabei mit den Durchschnittswerten neu berechnet."}
              Für Unterklasse, gewürfelte Trefferpunkte und Attributssteigerungen führt der Knopf
              <strong>Stufenaufstieg</strong> im Spielen-Bildschirm Schritt für Schritt durch.
            </p>
          </div>
          <div class="ability-grid">
            ${R.ABILITIES.map((a) => `<div class="card ability-stone">
                <div class="hint">${escapeHtml(a.de)}</div>
                <strong>${d.scores[a.key]}</strong>
                <div class="hint">${fmtMod(d.mod(a.key))}</div>
              </div>`).join("")}
          </div>
          ${offen.length ? `<div class="asi-open" role="status">
            <strong>${offen.length} ${offen.length === 1 ? "Steigerung ist" : "Steigerungen sind"} noch offen.</strong>
            <p class="hint">Auf ${escapeHtml(offen.map((o) => `${classNameOf(o.classSlug)} ${o.level}`).join(", "))}
              darfst du Attributspunkte verteilen oder ein Talent nehmen. Solange das offen ist,
              fehlen die Punkte auch auf dem Bogen.</p>
            <a class="button" href="#/characters/${escapeHtml(id)}/timeline">In der Zeitleiste nachholen</a>
          </div>` : ""}
          ${spellBlockHtml(character)}
          ${d.chosenFeats.length ? `<div class="feat-summary">
            <span class="hint">Talente</span>
            <ul>${d.chosenFeats.map((f) => `<li><strong>${escapeHtml(f.feat.name)}</strong>${
              f.ability ? ` <span class="hint">(${escapeHtml(R.ABILITIES.find((a) => a.key === f.ability)?.de || f.ability)} +1)</span>` : ""
            }</li>`).join("")}</ul>
          </div>` : ""}
          <div class="detail-header">
            <h2 class="ornate">Charakterbogen</h2>
            <div class="cta-row">
              <span class="hint sheet-status" id="sheet-status" role="status"></span>
              <button type="button" class="button" id="sheet-save">💾 Speichern</button>
            </div>
          </div>
          <p class="hint">Du kannst direkt in den Bogen schreiben. „Speichern“ vergleicht ihn mit
            dem geladenen Stand und trägt die Änderungen in den Charakter ein.
            Ein Klick auf ein Merkmal, eine Waffe oder einen Zauber blendet hier
            den Weg ins Nachschlagen ein.</p>
          <div id="sheet-lookup-link" aria-live="polite"></div>
          <div id="sheet-save-out"></div>
          <div class="sheet-frame" id="sheet-frame"><p class="page-loading">Bogen wird erzeugt…</p></div>
        </div>`;

      // Stufen-Schieberegler: schnelle Korrektur, ohne den gefuehrten
      // Stufenaufstieg zu ersetzen. Waehrend des Ziehens nur die Anzeige
      // mitlaufen lassen; geschrieben wird erst beim Loslassen, sonst
      // entstuenden auf dem Weg von 3 nach 12 neun gespeicherte Zwischenstufen.
      const range = root.querySelector("#level-range");
      const out = root.querySelector("#level-out");
      if (range) {
        range.addEventListener("input", () => { out.textContent = range.value; });
        range.addEventListener("change", () => {
          applyLevel(character, Number(range.value));
          STORE.upsert(CKEY, character);
          window.DND_VIEWS.characterDetail.render(params, root);
        });
      }

      const frame = root.querySelector("#sheet-frame");
      const status = root.querySelector("#sheet-status");
      const saveOut = root.querySelector("#sheet-save-out");
      // Vor den Knoepfen deklariert: der Herunterladen-Knopf greift darauf zu
      // und koennte gedrueckt werden, bevor der Bogen fertig ist.
      let handle = null;
      // `handle` haelt den Stand beim Rendern - dagegen wird beim Speichern
      // verglichen. Nach jedem Speichern wird der Bogen neu erzeugt, damit
      // abgeleitete Werte (Trefferpunkte nach einem Stufenaufstieg) sofort
      // richtig dastehen; der Vergleichsstand wandert dabei mit.
      // Herunterladen nimmt mit, was gerade im Bogen steht - auch was noch
      // nicht gespeichert ist. Die Felder bleiben Formularfelder, die Datei
      // laesst sich also weiter ausfuellen.
      root.querySelector("#dl-pdf").addEventListener("click", () =>
        window.DND_SHEET.download(character, { values: handle ? handle.readFields() : undefined }));
      root.querySelector("#export-json").addEventListener("click", () => downloadJson(`${character.name || "charakter"}.json`, character));
      const prepOpen = root.querySelector("#prep-open");
      if (prepOpen) prepOpen.addEventListener("click", () =>
        spellPrepareDialog(character, () => window.DND_NAV.route()));
      root.querySelector("#delete-char").addEventListener("click", () => {
        if (confirm("Charakter wirklich löschen?")) { STORE.remove(CKEY, id); location.hash = "#/"; }
      });

      // Den Knopf vor dem Warten greifen: waehrend der Bogen entsteht, kann
      // die Ansicht laengst weitergeblaettert und `root` neu befuellt sein.
      const saveBtn = root.querySelector("#sheet-save");

      // Klick auf ein Bogenfeld: hier gibt es keine Nachschlagen-Spalte, also
      // bietet ein Verweis den Sprung an, statt die Seite unter der
      // schreibenden Hand zu wechseln.
      const linkBox = root.querySelector("#sheet-lookup-link");
      frame.addEventListener("click", (ev) => {
        const el = ev.target.closest(".annotationLayer input, .annotationLayer textarea");
        if (!el || !linkBox || el.type === "checkbox" || el.type === "radio") return;
        setTimeout(() => {
          const hit = lookupByName(sheetLineAt(el));
          if (!hit) { linkBox.innerHTML = ""; return; }
          const href = compendiumHref(hit);
          linkBox.innerHTML = href
            ? `<p class="sheet-lookup"><a class="button secondary" href="${href}">🔍 ${escapeHtml(hit.entry.name)} im Nachschlagen öffnen</a></p>`
            : `<p class="sheet-lookup hint">${escapeHtml(hit.entry.name)} – ${escapeHtml(hit.entry.groupLabel || "Regel")}: im Spielen-Bildschirm in der Nachschlagen-Spalte zu finden.</p>`;
        }, 0);
      });

      handle = await renderSheetInto(frame, character);
      // Striche gehoeren zum Charakter und werden sofort gespeichert - sie
      // sind nichts, was man erst noch "uebernehmen" muesste.
      let inkHandle = attachInk(frame, character, () => STORE.upsert(CKEY, character));
      if (!saveBtn) return;

      saveBtn.addEventListener("click", async () => {
        saveOut.innerHTML = "";
        if (!handle) { status.textContent = "Der Bogen ist noch nicht geladen."; return; }
        const ergebnis = diffSheet(character, handle.baseline, handle.readFields());
        const anzahl = ergebnis.uebernommen.length + ergebnis.rueckfragen.length + ergebnis.abgelehnt.length;
        if (!anzahl) { status.textContent = "Nichts geändert."; return; }

        // Die zulaessigen Aenderungen sofort sichern, auch wenn daneben noch
        // eine Rueckfrage offen ist: der Kasten meldet sie als uebernommen,
        // und wer die Seite dann verlaesst, haette sie sonst verloren.
        for (const change of ergebnis.uebernommen) change.apply();
        STORE.upsert(CKEY, character);

        const fertig = () => {
          STORE.upsert(CKEY, character);
          status.textContent = "Gespeichert.";
          // Die Seite neu zeichnen: Attributsraster, Stufenregler und Bogen
          // haengen alle am Charakter.
          window.DND_VIEWS.characterDetail.render(params, root);
        };

        if (ergebnis.rueckfragen.length || ergebnis.abgelehnt.length) {
          saveOut.appendChild(sheetSaveDialog(ergebnis, fertig));
          status.textContent = ergebnis.uebernommen.length ? "Teilweise gespeichert." : "";
          // Nur Hinweise, nichts zu entscheiden - dann ist es schon erledigt
          // und der Bogen wird neu gezeichnet.
          if (!ergebnis.rueckfragen.length) {
            handle = await renderSheetInto(frame, character);
            if (inkHandle) inkHandle.destroy();
            inkHandle = attachInk(frame, character, () => STORE.upsert(CKEY, character));
          }
          return;
        }
        fertig();
      });

    },
  };

  // Erzeugt den befüllten Bogen und rendert ihn als bedienbares Formular.
  //
  // Frueher hing hier ein <iframe> mit dem eingebauten PDF-Betrachter des
  // Browsers. Der ist ein eigenes Dokument: was dort getippt wurde, war von
  // dieser Seite aus nicht lesbar, ein "Speichern" also unmoeglich. Seit
  // js/sheet-view.js zeichnen wir den Bogen selbst - die Formularfelder sind
  // damit echte Eingabefelder in dieser Seite. Nebenbei verschwinden die
  // graue Umrandung und die blaue Feldmarkierung des Betrachters.
  //
  // Rueckgabe ist der Griff auf die Ansicht (Vergleichsstand + Auslesen) oder
  // null, wenn der Bogen nicht erzeugt werden konnte.
  async function renderSheetInto(container, character, opts) {
    try {
      container.innerHTML = '<p class="page-loading">Bogen wird erzeugt…</p>';
      return await window.DND_SHEETVIEW.render(container, character, opts);
    } catch (err) {
      console.error(err);
      container.innerHTML = `<p class="error">Der Charakterbogen konnte nicht erzeugt werden: ${escapeHtml(String(err.message || err))}</p>`;
      return null;
    }
  }

  // Zeichenebene an einen gerenderten Bogen haengen (js/sheet-ink.js).
  //
  // Sie muss NACH dem Bogen kommen und bei jedem Neuzeichnen neu: die Seiten,
  // auf denen sie liegt, sind dann andere Knoten. Ein vorheriger Griff wird
  // deshalb vorher aufgeloest, sonst bliebe seine Leiste stehen.
  function attachInk(container, character, onChange) {
    if (!window.DND_INK || !container) return null;
    try {
      return window.DND_INK.attach(container, character, { onChange });
    } catch (err) {
      // Zeichnen ist Beiwerk - ohne es bleibt der Bogen bedienbar.
      console.error(err);
      return null;
    }
  }

  // --- Play-Screen: Notizen | Bogen | Würfel ---
  window.DND_VIEWS.playScreen = {
    render(params, root) {
      const [id] = params;
      const R = window.DND_RULES;
      const character = STORE.get(CKEY, id);
      if (!character) { root.innerHTML = '<p class="error">Charakter nicht gefunden.</p>'; return; }
      const d = window.DND_SHEET.derive(character);
      character.hp = character.hp || {};
      if (character.hp.max == null) character.hp.max = d.snapshot.hitPoints;
      if (character.hp.current == null) character.hp.current = character.hp.max;
      character.notes = character.notes || [];

      // Der Spielen-Tab nutzt den ganzen Bildschirm und blendet die globale
      // Topbar aus; stattdessen trägt er eine eigene schlanke Leiste. Beide
      // Klassen setzt app.js route() bei jedem Seitenwechsel zurück.
      document.body.classList.add("full-bleed", "immersive");

      let layout = loadLayout();
      let layoutOpen = false;
      // "Anpassen": Spalten per Ziehen umsortieren, stapeln und in der Breite
      // ziehen. `winResizeHandler` haelt den Listener der Breiten-Anfasser
      // fest, damit jedes paint() den vorigen wieder abmelden kann.
      let arrangeMode = false;
      let winResizeHandler = null;
      const visibleCols = () => flatOrder(layout).filter((k) => !layout.hidden.includes(k));
      let mobileTab = "sheet";
      // Was nach dem naechsten Neuzeichnen in der Nachschlagen-Spalte stehen
      // soll. paint() baut die Spalte neu auf - ein showByName() davor oder
      // danach traefe die alte bzw. eine noch nicht bestueckte Ansicht.
      let nachschlagen = "";
      // Rueckmeldung unter dem Bogen. Sie muss ein paint() ueberleben:
      // "Gespeichert." wurde bisher gesetzt und im selben Wimpernschlag vom
      // folgenden Neuzeichnen wieder entfernt - der Knopf quittierte also nie.
      let bogenMeldung = "";
      let noteTab = "text";
      const save = () => STORE.upsert(CKEY, character);
      const totalHitDice = (d.entries || []).reduce((s, e) => s + e.level, 0);
      // Welche Trefferwuerfel stehen zur Verfuegung? Bei einer Klasse genau
      // einer; bei Multiklassen so viele Sorten, wie Klassen im Spiel sind.
      // `spentHitDice` zaehlt sie gemeinsam - deshalb waehlt man beim
      // Ausgeben die Sorte, statt sie zu erraten.
      const hitDiceArten = [...new Set((d.entries || []).map((e) => R.hitDieFor(e.classSlug)))].sort((a, b) => b - a);
      // Zauberpunkte und die gewaehlten Metamagien. Bisher stand in der
      // Werte-Spalte nur "5 Zauberpunkte" als Text, und was man sich davon
      // leisten kann, musste man im Kopf behalten.
      const zauberpunkte = R.sorceryPointsFor(d.entries || []);
      const metamagienJetzt = () => (zauberpunkte ? R.metamagicOf(character) : []);
      const freiJetzt = () => Math.max(0, zauberpunkte - (character.sorceryPointsUsed || 0));
      // Ergebnis des letzten Trefferwuerfels - lebt nur bis zum naechsten
      // paint(), wie der Hinweis im Ausruestungsschritt des Assistenten.
      let hdMeldung = "";
      const deathRow = (key, label, wert) => `<div class="slot-row">
          <span class="slot-label">${escapeHtml(label)}</span>
          <div class="slot-pips">
            ${[0, 1, 2].map((i) => `<button type="button" class="slot-pip death-pip ${i < wert ? "used" : ""}"
                data-death="${key}" data-pip="${i}"
                aria-label="${escapeHtml(label)} ${i + 1} ${i < wert ? "gesetzt" : "offen"}"></button>`).join("")}
          </div>
        </div>`;
      const pipsRow = (key, label, total, used) => `<div class="slot-row">
          <span class="slot-label">${escapeHtml(label)}</span>
          <div class="slot-pips">
            ${Array.from({ length: total }).map((_, i) => `<button type="button" class="slot-pip ${i < used ? "used" : ""}" data-slot-key="${key}" data-pip="${i}" aria-label="Platz ${i + 1} ${i < used ? "verbraucht" : "frei"}"></button>`).join("")}
          </div>
        </div>`;
      // Ziehgriff - nur im Anpassen-Modus sichtbar, damit er beim normalen
      // Spielen nicht im Weg ist.
      const grip = (key) => (arrangeMode
        ? `<button type="button" class="col-grip" data-grip="${key}" aria-label="${escapeHtml(PLAY_COLUMNS.find((c) => c.key === key)?.label || key)} verschieben" title="Verschieben">⣿</button>`
        : "");

      // Griff auf die Bogenansicht - haelt den Stand beim Rendern, gegen den
      // "Speichern" vergleicht.
      let sheetHandle = null;
      // Griff auf die Zeichenebene - jedes paint() baut den Bogen neu auf und
      // muss den vorigen vorher aufloesen.
      let inkHandle = null;
      // Hat jemand im Bogen etwas geaendert, das noch nicht gespeichert ist?
      const sheetDirty = () => {
        if (!sheetHandle) return false;
        const jetzt = sheetHandle.readFields();
        return Object.keys(jetzt).some((k) => String(jetzt[k] ?? "") !== String(sheetHandle.baseline[k] ?? ""));
      };

      let refreshTimer = null;
      const refreshSheet = () => {
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(async () => {
          const frame = root.querySelector("#play-sheet");
          if (!frame) return;
          // Nicht neu zeichnen, solange ungespeicherte Eingaben im Bogen
          // stehen - das Neuzeichnen wuerde sie wegwerfen.
          if (sheetDirty()) {
            const st = root.querySelector("#play-sheet-status");
            if (st) st.textContent = "Ungespeicherte Änderungen im Bogen.";
            return;
          }
          sheetHandle = await renderSheetInto(frame, character);
          if (inkHandle) inkHandle.destroy();
          inkHandle = attachInk(frame, character, save);
        }, 400);
      };

      function paint() {
        // Der alte Griff zeigt gleich ins Leere - vergessen, bevor der Inhalt
        // ausgetauscht wird, damit ein noch laufender refreshSheet() nicht
        // gegen einen abgeloesten Bogen vergleicht.
        clearTimeout(refreshTimer);
        sheetHandle = null;
        root.innerHTML = `
          <div class="play-shell">
            <header class="play-bar">
              <a class="play-back" href="#/characters/${id}" aria-label="Zurück zum Charakter">←</a>
              <img class="brand-mark" src="icon.svg" alt="" width="24" height="24"/>
              <h1 class="play-title">${escapeHtml(character.name)}</h1>
              <span class="play-bar-meta">${escapeHtml(d.classLine || "")} · Stufe ${d.level}</span>
              <span class="spacer"></span>
              <button type="button" class="button secondary" id="layout-toggle" aria-expanded="${layoutOpen}">⚙ Ansicht</button>
            </header>
            ${layoutOpen ? `<div class="layout-panel">
              <p class="hint">Spalten ein- und ausblenden und zwischen flexibler und fester Breite umschalten.
                Flexibel heißt: die Spalte teilt sich den freien Platz mit den anderen und passt sich dem Bildschirm an.
                Die Einstellung gehört zu deinem Konto und gilt für alle Charaktere.</p>
              <ul class="layout-list">
                ${flatOrder(layout).map((key) => {
                  const col = colDef(key);
                  const on = !layout.hidden.includes(key);
                  const mode = modeOf(layout, key);
                  return `<li class="layout-row">
                    <label class="checkbox-row"><input type="checkbox" data-col-show="${key}" ${on ? "checked" : ""}/> ${col.icon} ${escapeHtml(col.label)}</label>
                    <div class="layout-mode" role="group" aria-label="Breite von ${escapeHtml(col.label)}">
                      <button type="button" class="tab ${mode === "flex" ? "active" : ""}" data-col-mode="${key}" data-mode="flex"
                              aria-pressed="${mode === "flex"}" ${on ? "" : "disabled"}>flexibel</button>
                      <button type="button" class="tab ${mode === "fixed" ? "active" : ""}" data-col-mode="${key}" data-mode="fixed"
                              aria-pressed="${mode === "fixed"}" ${on ? "" : "disabled"}>fest${mode === "fixed" ? ` · ${widthOf(layout, key)} rem` : ""}</button>
                    </div>
                  </li>`;
                }).join("")}
              </ul>
              <div class="cta-row">
                <button type="button" class="button ${arrangeMode ? "" : "secondary"}" id="layout-arrange" aria-pressed="${arrangeMode}">
                  ${arrangeMode ? "✓ Fertig" : "✥ Anpassen"}
                </button>
                <button type="button" class="button secondary" id="layout-reset">Zurücksetzen</button>
              </div>
              <p class="hint">${arrangeMode
                ? "Ziehe eine Spalte am Griff ⣿ auf eine andere Position. Über der Mitte einer Spalte legst du sie darüber oder darunter – am linken oder rechten Rand wird daraus eine eigene Spalte. An der senkrechten Leiste ziehst du die Breite (die Spalte wird dadurch auf „fest“ gestellt), an der waagerechten zwischen zwei gestapelten Flächen die Höhe."
                : "Mit „Anpassen“ lassen sich die Spalten frei verschieben, übereinander stapeln und in Breite und Höhe ziehen."}</p>
            </div>` : ""}
          <div class="play-layout ${arrangeMode ? "arranging" : ""}" data-tab="${mobileTab}"
               style="grid-template-columns:${gridTemplate(layout)};grid-template-rows:${gridRows()}">
            <div class="play-tabbar" role="tablist">
              ${visibleCols().map((k) => {
                const col = PLAY_COLUMNS.find((c) => c.key === k);
                return `<button class="tab ${mobileTab === k ? "active" : ""}" data-mtab="${k}" role="tab" aria-selected="${mobileTab === k}">${col.icon} ${escapeHtml(col.label)}</button>`;
              }).join("")}
            </div>
            ${arrangeMode ? '<div class="drop-hint" id="drop-hint" hidden></div>' : ""}

            <aside class="play-col play-notes" data-col="notes" style="${colStyle(layout, "notes")}">
              <div class="col-head">${grip("notes")}<h2 class="ornate">Notizen</h2></div>
              <div class="tab-row">
                <button class="tab ${noteTab === "text" ? "active" : ""}" data-ntab="text">Text</button>
                <button class="tab ${noteTab === "draw" ? "active" : ""}" data-ntab="draw">Zeichnen</button>
              </div>
              ${noteTab === "text" ? `
                <form class="form" id="note-form">
                  <input name="title" placeholder="Titel" required/>
                  <textarea name="body" rows="4" placeholder="Markdown: **fett**, *kursiv*, # Überschrift, - Liste"></textarea>
                  <button class="button" type="submit">Notiz sichern</button>
                </form>
                <div class="note-stack">
                  ${character.notes.filter((n) => !n.drawing).map((n) => `
                    <article class="note-card">
                      <header><strong>${escapeHtml(n.title)}</strong>
                        <button class="link-button" data-ndel="${escapeHtml(n.id)}">löschen</button></header>
                      <div class="note-body">${renderMarkdown(n.body || "")}</div>
                    </article>`).join("") || '<p class="hint">Noch keine Notizen.</p>'}
                </div>` : `
                <div class="draw-tools">
                  <input type="color" id="dr-color" value="#2f5d3a" aria-label="Farbe"/>
                  <input type="range" id="dr-size" min="1" max="24" value="3" aria-label="Strichstärke"/>
                  <button class="tab" id="dr-erase" aria-pressed="false">Radierer</button>
                  <button class="button secondary" id="dr-clear">Leeren</button>
                  <button class="button" id="dr-save">Sichern</button>
                </div>
                <canvas id="draw-canvas" class="draw-canvas" width="600" height="800"
                        aria-label="Zeichenfläche – mit Finger oder Stift malen"></canvas>
                <div class="note-stack">
                  ${character.notes.filter((n) => n.drawing).map((n) => `
                    <article class="note-card">
                      <header><strong>${escapeHtml(n.title)}</strong>
                        <button class="link-button" data-ndel="${escapeHtml(n.id)}">löschen</button></header>
                      <img class="note-drawing" src="${sicheresBild(n.drawing)}" alt="${escapeHtml(n.title)}"/>
                    </article>`).join("") || '<p class="hint">Noch keine Zeichnungen.</p>'}
                </div>`}
            </aside>

            <section class="play-col play-sheet-col" data-col="sheet" style="${colStyle(layout, 'sheet')}">
              ${arrangeMode ? `<div class="col-head">${grip("sheet")}<h2 class="ornate">Bogen</h2></div>` : ""}
              <div class="sheet-frame grow" id="play-sheet"><p class="page-loading">Bogen wird erzeugt…</p></div>
              <div id="play-sheet-out"></div>
              ${openAsiSlots(character).length ? `<p class="asi-open compact" role="status">
                <strong>${openAsiSlots(character).length} Steigerung${openAsiSlots(character).length === 1 ? "" : "en"} offen</strong> –
                <a href="#/characters/${escapeHtml(character.id)}/timeline">in der Zeitleiste nachholen</a>
              </p>` : ""}
              <div class="levelup-strip">
                <button type="button" class="button secondary" id="play-sheet-save">💾 Bogen speichern</button>
                <span class="hint sheet-status" id="play-sheet-status" role="status"></span>
                <span class="spacer"></span>
                <button type="button" class="button" id="levelup"${d.level >= 20 ? " disabled" : ""}>
                  ⬆ Stufenaufstieg${d.level >= 20 ? " (Stufe 20 erreicht)" : ` auf ${d.level + 1}`}
                </button>
              </div>
            </section>

            <aside class="play-col play-resources" data-col="resources" style="${colStyle(layout, "resources")}">
              <div class="col-head">${grip("resources")}<h2 class="ornate">Werte</h2></div>
              <div class="res-panel">
                <section class="res-block">
                  <h3>Trefferpunkte</h3>
                  <div class="hp-strip">
                    <button class="hp-btn hp-damage" id="hp-minus" aria-label="Schaden">−</button>
                    <input type="number" id="hp-delta" value="1" min="1" aria-label="Wert"/>
                    <button class="hp-btn hp-heal" id="hp-plus" aria-label="Heilung">+</button>
                    <span class="hp-display">${character.hp.current} / ${character.hp.max}${character.hp.temp ? ` (+${character.hp.temp})` : ""}</span>
                  </div>
                  <label class="res-field">Temporäre TP
                    <input type="number" min="0" id="hp-temp" value="${Number(character.hp.temp) || 0}"/>
                  </label>
                  <span class="hint hd-counter">Trefferwürfel
                    <button type="button" class="hd-btn" id="hd-minus" aria-label="Trefferwürfel zurückgeben">−</button>
                    ${character.spentHitDice || 0} / ${totalHitDice} verbraucht
                    <button type="button" class="hd-btn" id="hd-plus" aria-label="Trefferwürfel verbrauchen">+</button>
                  </span>
                  <div class="hd-spend">
                    ${hitDiceArten.length > 1 ? `<select id="hd-art" aria-label="Welcher Trefferwürfel">
                      ${hitDiceArten.map((w) => `<option value="${w}">W${w}</option>`).join("")}
                    </select>` : ""}
                    <button type="button" class="button secondary" id="hd-spend"
                      ${(character.spentHitDice || 0) >= totalHitDice ? "disabled title=\"Alle Trefferwürfel sind verbraucht\"" : ""}>
                      🎲 Trefferwürfel ausgeben${hitDiceArten.length === 1 ? ` (W${hitDiceArten[0]})` : ""}
                    </button>
                    ${hdMeldung ? `<span class="hint hd-roll" role="status">${escapeHtml(hdMeldung)}</span>` : ""}
                  </div>
                  <p class="hint">Bei einer kurzen Rast darfst du beliebig viele Trefferwürfel ausgeben; jeder heilt
                    den Wurf plus deinen Konstitutionsmodifikator (mindestens 0).</p>
                </section>

                ${character.hp.current === 0 ? `<section class="res-block res-death">
                  <h3>Todesrettungswürfe</h3>
                  <p class="hint">Du bist auf 0 Trefferpunkten und kampfunfähig. Zu Beginn jedes deiner Züge
                    würfelst du W20: ab 10 ein Erfolg, darunter ein Fehlschlag. Eine 1 zählt doppelt,
                    eine 20 bringt dich sofort mit 1 Trefferpunkt zurück. Jeder Treffer, den du auf
                    0 Trefferpunkten einsteckst, ist ein weiterer Fehlschlag (aus nächster Nähe zwei).</p>
                  ${deathRow("erfolge", "Erfolge", character.deathSaves?.successes || 0)}
                  ${deathRow("fehler", "Fehlschläge", character.deathSaves?.failures || 0)}
                  <p class="hint">${(character.deathSaves?.successes || 0) >= 3
                      ? "<strong>Stabil.</strong> Du würfelst nicht mehr und wachst nach W4 Stunden mit 1 Trefferpunkt auf."
                      : (character.deathSaves?.failures || 0) >= 3
                        ? "<strong>Tot.</strong>"
                        : "Drei Erfolge stabilisieren dich, drei Fehlschläge bedeuten den Tod."}</p>
                  <button type="button" class="link-button" id="ds-reset">Zurücksetzen</button>
                </section>` : ""}

                <section class="res-block">
                  <h3>Zustand</h3>
                  <label class="checkbox-row insp-row">
                    <input type="checkbox" id="insp-toggle" ${character.inspiration ? "checked" : ""}/>
                    ✨ Inspiration
                  </label>
                  <div class="cond-grid">
                    ${ZUSTAENDE().map((z) => `<button type="button"
                        class="cond-chip${hatZustand(character, z.name) ? " on" : ""}"
                        data-cond="${escapeHtml(z.name)}"
                        aria-pressed="${hatZustand(character, z.name)}">${escapeHtml(z.name)}</button>`).join("")}
                  </div>
                  ${hatZustand(character, "Erschöpfung") ? `<label class="res-field">Grad der Erschöpfung
                    <select id="exh-level">
                      ${[1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${erschoepfungsGrad(character) === n ? "selected" : ""}>${n}</option>`).join("")}
                    </select>
                  </label>` : ""}
                  <p class="hint">Ein Klick auf einen Zustand schlägt seine Regel in der Spalte „Nachschlagen“ auf.</p>
                </section>

                ${(d.castAbility || d.pact) ? `<section class="res-block">
                  <h3>Zauberplätze</h3>
                  <div class="spell-slots-strip">
                    ${d.slots.map((total, i) => total > 0 ? pipsRow("n" + (i + 1), `Grad ${i + 1}`, total, character.spellSlots?.[i + 1] || 0) : "").join("")}
                    ${d.pact ? pipsRow("pact", `Pakt (Grad ${d.pact.level})`, d.pact.count, character.pactSlotsUsed || 0) : ""}
                  </div>
                  ${playSpellLine(character)}
                </section>` : ""}

                ${zauberpunkte ? `<section class="res-block">
                  <h3>Zauberpunkte</h3>
                  <div class="spell-slots-strip">
                    ${pipsRow("sp", "Punkte", zauberpunkte, character.sorceryPointsUsed || 0)}
                  </div>
                  <p class="hint">Quelle der Magie: so viele Punkte wie Zaubererstufen, zurück nach einer langen Rast.</p>
                  ${(() => {
                    const metamagien = metamagienJetzt();
                    const frei = freiJetzt();
                    return metamagien.length ? `<h4 class="mm-head">Metamagie</h4>
                    <ul class="mm-list">
                      ${metamagien.map((m) => {
                        // "grad" heisst: so viel wie der Grad des Zaubers -
                        // das weiss nur, wer gerade zaubert. Dafuer gibt es
                        // keinen Knopf, nur den Hinweis.
                        const variabel = m.kosten === "grad";
                        const preis = variabel ? "Grad" : `${m.kosten} P`;
                        const reicht = variabel || (m.kosten != null && m.kosten <= frei);
                        return `<li class="mm-row${reicht ? "" : " zu-teuer"}">
                          <button type="button" class="link-button mm-name" data-mm-name="${escapeHtml(m.name)}"
                                  title="Regel nachschlagen">${escapeHtml(m.name)}</button>
                          <span class="mm-preis">${escapeHtml(preis)}</span>
                          ${variabel || m.kosten == null ? "" : `<button type="button" class="mm-spend"
                             data-mm-kosten="${m.kosten}" ${reicht ? "" : "disabled"}
                             aria-label="${escapeHtml(m.name)} einsetzen">einsetzen</button>`}
                        </li>`;
                      }).join("")}
                    </ul>
                    <p class="hint"><strong>${frei === 1 ? "1 Punkt frei" : `${frei} Punkte frei`}</strong></p>
                    <p class="hint">„Einsetzen“ bucht die Kosten ab. Ein Klick auf den Namen schlägt die Regel in der Spalte „Nachschlagen“ auf.</p>`
                    : '<p class="hint">Noch keine Metamagie gewählt – im Assistenten unter „Wahlen“.</p>';
                  })()}
                </section>` : ""}

                <section class="res-block">
                  <h3>Geld</h3>
                  <div class="coin-grid">
                    ${COINS.map((c) => `<label class="coin-field" title="${escapeHtml(c.label)}">
                        <span class="coin-abk ${c.cls}">${escapeHtml(c.abk)}</span>
                        <input type="number" min="0" data-coin="${c.key}" value="${Number(character.currency?.[c.key]) || 0}" aria-label="${escapeHtml(c.label)}"/>
                      </label>`).join("")}
                  </div>
                  <p class="hint">Gesamtwert: <strong id="coin-total">${totalGold(character.currency)} GM</strong></p>
                </section>

                <section class="res-block">
                  <h3>Rasten</h3>
                  <div class="rest-strip">
                    <button type="button" class="button secondary" id="rest-short">🏕 Kurze Rast</button>
                    <button type="button" class="button secondary" id="rest-long">🌙 Lange Rast</button>
                  </div>
                </section>
              </div>
            </aside>

            <aside class="play-col play-inventory" data-col="inventory" style="${colStyle(layout, "inventory")}">
              <div class="col-head">${grip("inventory")}<h2 class="ornate">Inventar</h2></div>
              <div id="play-inv"></div>
            </aside>

            <aside class="play-col play-lookup" data-col="lookup" style="${colStyle(layout, "lookup")}">
              <div class="col-head">${grip("lookup")}<h2 class="ornate">Nachschlagen</h2></div>
              <div id="play-lookup"></div>
            </aside>

            <aside class="play-col play-dice" data-col="dice" style="${colStyle(layout, "dice")}">
              <div class="col-head">
                ${grip("dice")}<h2 class="ornate">Würfel</h2>
              </div>
              <div class="dice-panel">
                <p class="dice-hint hint" id="dice-hint">Würfel antippen oder auf die Spielfläche ziehen. Nach der Landung lassen sie sich wieder aufheben und neu werfen.</p>
                <div class="dice-rail" id="dice-rail" aria-label="Würfel – antippen oder auf die Spielfläche ziehen"></div>
                <div class="dice-bowl" id="dice-bowl">
                  <div class="dice-bowl-floor" id="dice-bowl-floor"></div>
                </div>
                <div class="dice-sum-row">
                  <label class="hint">Modifikator <input type="number" id="dice-mod" value="0"/></label>
                  <span class="dice-sum" id="dice-sum">–</span>
                  <button type="button" class="button secondary" id="dice-clear">Leeren</button>
                </div>
                <ul class="dice-history" id="dice-history"></ul>
              </div>
            </aside>
          </div>
          </div>`;

        const sheetBox = root.querySelector("#play-sheet");
        renderSheetInto(sheetBox, character).then((h) => {
          sheetHandle = h;
          if (inkHandle) inkHandle.destroy();
          inkHandle = attachInk(sheetBox, character, save);
        });

        // Speichern direkt an der Spielflaeche: was im Bogen steht, wandert in
        // den Charakter - ohne Umweg ueber ein eigenes Menue.
        const playSave = root.querySelector("#play-sheet-save");
        const playStatus = root.querySelector("#play-sheet-status");
        if (playStatus && bogenMeldung) { playStatus.textContent = bogenMeldung; bogenMeldung = ""; }
        const playOut = root.querySelector("#play-sheet-out");
        if (playSave) playSave.addEventListener("click", async () => {
          playOut.innerHTML = "";
          if (!sheetHandle) { playStatus.textContent = "Der Bogen ist noch nicht geladen."; return; }
          const ergebnis = diffSheet(character, sheetHandle.baseline, sheetHandle.readFields());
          const anzahl = ergebnis.uebernommen.length + ergebnis.rueckfragen.length + ergebnis.abgelehnt.length;
          if (!anzahl) { playStatus.textContent = "Nichts geändert."; return; }
          for (const change of ergebnis.uebernommen) change.apply();
          save();   // Zulaessiges sofort sichern, auch bei offener Rueckfrage
          const fertig = () => { save(); bogenMeldung = "Gespeichert."; paint(); };
          if (ergebnis.rueckfragen.length || ergebnis.abgelehnt.length) {
            playOut.appendChild(sheetSaveDialog(ergebnis, fertig));
            playStatus.textContent = ergebnis.uebernommen.length ? "Teilweise gespeichert." : "";
            return;
          }
          fertig();
        });
        // Inventaränderungen wirken auf Rüstungsklasse und Ausrüstungsliste
        // des Bogens - deshalb den Bogen danach neu erzeugen.
        inventoryPanel(character, refreshSheet).mount(root.querySelector("#play-inv"));
        const lookup = lookupPanel();
        lookup.mount(root.querySelector("#play-lookup"));
        if (nachschlagen) { lookup.showByName(nachschlagen); nachschlagen = ""; }

        // Ein Klick auf ein Bogenfeld schlaegt den Eintrag in der
        // Nachschlagen-Spalte auf. Bewusst kein Sprung auf eine andere Seite:
        // die Felder sind beschreibbar, und wer gerade tippt, will nicht
        // weggerissen werden. Die Spalte daneben zu wechseln stoert nicht.
        const sheetFrame = root.querySelector("#play-sheet");
        if (sheetFrame) sheetFrame.addEventListener("click", (ev) => {
          const el = ev.target.closest(".annotationLayer input, .annotationLayer textarea");
          if (!el || el.type === "checkbox" || el.type === "radio") return;
          // Die Auswahl steht erst nach dem Klick fest, deshalb ein Tick warten.
          setTimeout(() => lookup.showByName(sheetLineAt(el)), 0);
        });

        root.querySelectorAll("[data-mtab]").forEach((b) => b.addEventListener("click", () => { mobileTab = b.dataset.mtab; paint(); }));
        root.querySelector("#layout-toggle").addEventListener("click", () => { layoutOpen = !layoutOpen; paint(); });
        root.querySelectorAll("[data-col-show]").forEach((c) => c.addEventListener("change", () => {
          const key = c.dataset.colShow;
          const hidden = new Set(layout.hidden);
          if (c.checked) hidden.delete(key); else hidden.add(key);
          // Mindestens eine Spalte muss sichtbar bleiben.
          if (hidden.size >= flatOrder(layout).length) return;
          layout = { ...layout, hidden: [...hidden] };
          if (!visibleCols().includes(mobileTab)) mobileTab = visibleCols()[0];
          saveLayout(layout); paint();
        }));
        const arrangeBtn = root.querySelector("#layout-arrange");
        if (arrangeBtn) arrangeBtn.addEventListener("click", () => { arrangeMode = !arrangeMode; paint(); });
        if (arrangeMode) {
          setupArrange();
        } else if (winResizeHandler) {
          window.removeEventListener("resize", winResizeHandler);
          winResizeHandler = null;
        }
        // Flexibel/fest je Spalte. Die Regler von frueher sind weg - die Breite
        // stellt man im Anpassen-Modus direkt an der Spalte ein, das ist
        // unmittelbarer als eine Zahl in einem Menue daneben.
        root.querySelectorAll("[data-col-mode]").forEach((b) => b.addEventListener("click", () => {
          const key = b.dataset.colMode;
          if (modeOf(layout, key) === b.dataset.mode) return;
          layout = { ...layout, modes: { ...layout.modes, [key]: b.dataset.mode } };
          saveLayout(layout); paint();
        }));
        // Existiert nur, solange das Ansichtsmenü offen ist.
        const layoutReset = root.querySelector("#layout-reset");
        if (layoutReset) layoutReset.addEventListener("click", () => {
          layout = defaultLayout(); saveLayout(layout); mobileTab = "sheet"; paint();
        });
        root.querySelectorAll("[data-ntab]").forEach((b) => b.addEventListener("click", () => { noteTab = b.dataset.ntab; paint(); }));

        // Trefferpunkte
        const delta = () => Math.max(1, Number(root.querySelector("#hp-delta").value) || 1);
        root.querySelector("#hp-minus").addEventListener("click", () => {
          let rest = delta();
          if (character.hp.temp > 0) { const used = Math.min(character.hp.temp, rest); character.hp.temp -= used; rest -= used; }
          character.hp.current = Math.max(0, character.hp.current - rest);
          save(); paint();
        });
        root.querySelector("#hp-plus").addEventListener("click", () => {
          // Wer aus 0 Trefferpunkten geheilt wird, ist wieder bei Bewusstsein;
          // die gesammelten Todesrettungswuerfe verfallen.
          if (character.hp.current <= 0) character.deathSaves = { successes: 0, failures: 0 };
          character.hp.current = Math.min(character.hp.max, character.hp.current + delta());
          save(); paint();
        });
        root.querySelector("#hp-temp").addEventListener("change", (e) => {
          character.hp.temp = Math.max(0, Number(e.target.value) || 0);
          save(); paint();
        });

        // Geld - bis hierher wurde die Waehrung des Charakters nirgends
        // angezeigt, obwohl der Assistent sie (inkl. gewuerfeltem Startgold)
        // laengst befuellt hat.
        // Kein paint() und kein Neuzeichnen des Bogens: beides hat die
        // Eingabe unbrauchbar gemacht. paint() baut die Spielflaeche neu auf
        // und nimmt dem Feld den Fokus, das Neuzeichnen des Bogens dauerte
        // gemessene 5,7 Sekunden - fuer den Nutzer sah das aus, als landete
        // das Gold gar nicht im Bogen. Stattdessen wandert der Wert direkt in
        // das passende Muenzfeld der Bogenansicht.
        root.querySelectorAll("[data-coin]").forEach((inp) => inp.addEventListener("input", () => {
          const key = inp.dataset.coin;
          character.currency = { ...(character.currency || {}) };
          character.currency[key] = Math.max(0, Number(inp.value) || 0);
          save();
          if (sheetHandle) sheetHandle.setFields({ [key.toUpperCase()]: character.currency[key] || "" });
          const total = root.querySelector("#coin-total");
          if (total) total.textContent = `${totalGold(character.currency)} GM`;
        }));

        // Zauberplätze (inkl. separater Paktmagie) - Klick füllt/leert Plätze
        // bis zu diesem Kästchen, wie ein klassischer Slot-Tracker.
        root.querySelectorAll("[data-slot-key]").forEach((b) => b.addEventListener("click", () => {
          const key = b.dataset.slotKey, i = Number(b.dataset.pip);
          if (key === "sp") {
            const used = character.sorceryPointsUsed || 0;
            character.sorceryPointsUsed = i < used ? i : i + 1;
          } else if (key === "pact") {
            const used = character.pactSlotsUsed || 0;
            character.pactSlotsUsed = i < used ? i : i + 1;
          } else {
            const lvl = Number(key.slice(1));
            character.spellSlots = character.spellSlots || {};
            const used = character.spellSlots[lvl] || 0;
            character.spellSlots[lvl] = i < used ? i : i + 1;
          }
          save(); paint();
        }));

        // Metamagie einsetzen: die Kosten abbuchen. Mehr kann die App nicht
        // tun - was der Zauber dann anders macht, entscheidet der Tisch.
        root.querySelectorAll("[data-mm-kosten]").forEach((b) => b.addEventListener("click", () => {
          const kosten = Number(b.dataset.mmKosten) || 0;
          const genutzt = character.sorceryPointsUsed || 0;
          if (kosten <= 0 || genutzt + kosten > zauberpunkte) return;
          character.sorceryPointsUsed = genutzt + kosten;
          save(); paint();
        }));
        // Ein Klick auf den Namen schlaegt die Regel in der Nachschlagen-Spalte
        // auf - derselbe Weg wie bei den Zustaenden.
        root.querySelectorAll("[data-mm-name]").forEach((b) => b.addEventListener("click", () => {
          nachschlagen = b.dataset.mmName;
          paint();
        }));

        // Rasten: kurze Rast erholt nur Paktmagie (5e-Sonderregel), lange
        // Rast heilt voll, erholt alle Zauberplätze und die Hälfte (mind. 1)
        // der Trefferwürfel. Die lange Rast heilt voll und setzt damit auch die Todesrettungswürfe zurück.
        root.querySelector("#rest-short").addEventListener("click", () => {
          // Paktmagie kommt nach einer kurzen Rast zurueck. Bei einem
          // Hexenmeister OHNE zweite Klasse stehen seine Paktplaetze nicht in
          // `pactSlotsUsed`, sondern - weil er nur diese eine Sorte hat -
          // direkt in `spellSlots`. Die Zeile darunter fragte nur `d.pact` ab,
          // das es genau dann nicht gibt: der haeufigste Fall, der reine
          // Hexenmeister, bekam bei der kurzen Rast gar nichts zurueck.
          const nurHexenmeister = d.entries.length === 1 && d.entries[0].classSlug === "warlock";
          if (nurHexenmeister) character.spellSlots = {};
          if (d.pact) character.pactSlotsUsed = 0;
          // Die Todesrettungswuerfe bleiben: zurueckgesetzt werden sie nach
          // den Regeln, sobald man Trefferpunkte zurueckerhaelt oder
          // stabilisiert ist - nicht durch eine Rast.
          save(); paint();
        });
        root.querySelector("#rest-long").addEventListener("click", () => {
          character.hp.current = character.hp.max;
          character.hp.temp = 0;
          character.spellSlots = {};
          if (d.pact) character.pactSlotsUsed = 0;
          // Zauberpunkte kommen nach einer langen Rast zurueck.
          character.sorceryPointsUsed = 0;
          const recover = Math.max(1, Math.floor(totalHitDice / 2));
          character.spentHitDice = Math.max(0, (character.spentHitDice || 0) - recover);
          character.deathSaves = { successes: 0, failures: 0 };
          // Eine lange Rast senkt die Erschoepfung um eine Stufe.
          if (hatZustand(character, "Erschöpfung")) {
            const grad = erschoepfungsGrad(character) - 1;
            setzeZustand(character, "Erschöpfung", grad >= 1, grad);
          }
          save(); paint();
        });
        // Trefferwuerfel ausgeben - die eigentliche Mechanik der kurzen Rast.
        // Bisher liess sich der Zaehler nur hoch- und runterklicken; geheilt
        // hat das nichts, man musste den Wurf im Kopf machen und das Ergebnis
        // von Hand ins Trefferpunktfeld tippen.
        const hdSpend = root.querySelector("#hd-spend");
        if (hdSpend) hdSpend.addEventListener("click", () => {
          if ((character.spentHitDice || 0) >= totalHitDice) return;
          const artSel = root.querySelector("#hd-art");
          const wuerfel = Number(artSel?.value) || hitDiceArten[0];
          const wurf = 1 + Math.floor(Math.random() * wuerfel);
          const konMod = d.mod("constitution");
          // "mindestens 0": ein negativer Konstitutionsmodifikator kann den
          // Wurf aufzehren, aber niemals Schaden verursachen.
          const heilung = Math.max(0, wurf + konMod);
          character.spentHitDice = (character.spentHitDice || 0) + 1;
          character.hp.current = Math.min(character.hp.max, character.hp.current + heilung);
          hdMeldung = `W${wuerfel}: ${wurf} ${konMod < 0 ? "−" : "+"} ${Math.abs(konMod)} (KON) = ${heilung} TP geheilt.`;
          save(); paint();
        });

        // Todesrettungswuerfe. Sie standen bisher nur im Bogen - und liessen
        // sich dort nicht speichern, weil das Zurueckschreiben sie fuer
        // abgeleitet hielt. Berechnet wird daran nichts.
        root.querySelectorAll("[data-death]").forEach((b) => b.addEventListener("click", () => {
          const feld = b.dataset.death === "erfolge" ? "successes" : "failures";
          const i = Number(b.dataset.pip);
          const ds = { successes: 0, failures: 0, ...(character.deathSaves || {}) };
          ds[feld] = i < ds[feld] ? i : i + 1;
          character.deathSaves = ds;
          save(); paint();
        }));
        const dsReset = root.querySelector("#ds-reset");
        if (dsReset) dsReset.addEventListener("click", () => {
          character.deathSaves = { successes: 0, failures: 0 }; save(); paint();
        });

        // Inspiration und Zustaende - beide Felder gab es im Datensatz und im
        // Bogen, gesetzt hat sie nichts.
        root.querySelector("#insp-toggle").addEventListener("change", (e) => {
          character.inspiration = e.target.checked; save(); paint();
        });
        root.querySelectorAll("[data-cond]").forEach((b) => b.addEventListener("click", () => {
          const name = b.dataset.cond;
          setzeZustand(character, name, !hatZustand(character, name), erschoepfungsGrad(character));
          nachschlagen = name;
          save(); paint();
        }));
        const exh = root.querySelector("#exh-level");
        if (exh) exh.addEventListener("change", () => {
          setzeZustand(character, "Erschöpfung", true, Number(exh.value) || 1); save(); paint();
        });

        root.querySelector("#hd-minus").addEventListener("click", () => {
          character.spentHitDice = Math.max(0, (character.spentHitDice || 0) - 1); save(); paint();
        });
        const lu = root.querySelector("#levelup");
        if (lu && !lu.disabled) lu.addEventListener("click", () => levelUpDialog(character, () => location.reload()));
        root.querySelector("#hd-plus").addEventListener("click", () => {
          character.spentHitDice = Math.min(totalHitDice, (character.spentHitDice || 0) + 1); save(); paint();
        });

        const playPrep = root.querySelector("#play-prep");
        if (playPrep) playPrep.addEventListener("click", () =>
          spellPrepareDialog(character, () => { save(); paint(); }));

        setupDiceBowl(root);

        // Notizen
        const nf = root.querySelector("#note-form");
        if (nf) nf.addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(nf);
          character.notes.push({ id: STORE.uid(), title: fd.get("title"), body: fd.get("body"), updatedAt: new Date().toISOString() });
          save(); paint();
        });
        root.querySelectorAll("[data-ndel]").forEach((b) => b.addEventListener("click", () => {
          character.notes = character.notes.filter((n) => n.id !== b.dataset.ndel); save(); paint();
        }));

        if (noteTab === "draw") setupCanvas(root, character, save, paint);
        // Frueher stand hier noch ein refreshSheet(). Das war doppelt - paint()
        // ruft oben bereits renderSheetInto() - und schlimmer: der Aufruf lief
        // 400 ms verzoegert, also erst NACH dem Austausch des Inhalts. Zu dem
        // Zeitpunkt zeigte `sheetHandle` noch auf den alten, aus dem Dokument
        // genommenen Bogen; abgeloeste Knoten liefern ihre Werte weiterhin, und
        // so hielt sheetDirty() die gerade gespeicherten Aenderungen des alten
        // Bogens fuer ungespeichert. Direkt nach "Speichern" stand deshalb
        // "Ungespeicherte Änderungen im Bogen." unter dem Bogen. Fuer das
        // Inventar bleibt refreshSheet() erhalten - dort zeichnet sich die
        // Spalte selbst neu, ohne paint().
      }

      // --- Spalten per Ziehen umsortieren und stapeln ---------------------
      // Pointer-Events (nicht HTML5-Drag&Drop), damit Finger und Stift genauso
      // funktionieren wie die Maus - dasselbe Muster wie die Zeichenflaeche und
      // die Wuerfel.
      //
      // Wohin fallen gelassen wird, entscheidet die Zeigerposition ueber der
      // Ziel-Spalte: an ihrem linken/rechten Rand entsteht eine eigene neue
      // Spalte daneben, in ihrer Mitte wird darueber oder darunter gestapelt.
      function setupArrange() {
        const grid = root.querySelector(".play-layout");
        const hintEl = root.querySelector("#drop-hint");
        if (!grid) return;

        // Wo wuerde ein Fallenlassen an dieser Stelle landen?
        function dropTargetAt(clientX, clientY) {
          const cols = [...grid.querySelectorAll(".play-col")].filter((el) => el.style.display !== "none");
          for (const el of cols) {
            const r = el.getBoundingClientRect();
            if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) continue;
            const key = el.dataset.col;
            const edge = Math.min(r.width * 0.25, 60);
            if (clientX < r.left + edge) return { mode: "newStackBefore", key, r };
            if (clientX > r.right - edge) return { mode: "newStackAfter", key, r };
            return clientY < r.top + r.height / 2
              ? { mode: "stackAbove", key, r }
              : { mode: "stackBelow", key, r };
          }
          return null;
        }

        function showHint(t) {
          if (!hintEl) return;
          if (!t) { hintEl.hidden = true; return; }
          const gr = grid.getBoundingClientRect();
          const s = hintEl.style;
          hintEl.hidden = false;
          const sx = grid.scrollLeft, sy = grid.scrollTop;
          if (t.mode === "newStackBefore" || t.mode === "newStackAfter") {
            s.left = (t.mode === "newStackBefore" ? t.r.left : t.r.right) - gr.left + sx - 2 + "px";
            s.top = t.r.top - gr.top + sy + "px";
            s.width = "4px";
            s.height = t.r.height + "px";
          } else {
            s.left = t.r.left - gr.left + sx + "px";
            s.top = (t.mode === "stackAbove" ? t.r.top : t.r.bottom - 4) - gr.top + sy + "px";
            s.width = t.r.width + "px";
            s.height = "4px";
          }
        }

        // Die neue Anordnung berechnen: Quelle ueberall herausnehmen, dann am
        // Ziel wieder einsetzen. Leer gewordene Stapel fallen erst ganz am
        // Schluss weg - sonst verschoeben sie mitten in der Rechnung die Indizes.
        function moveColumn(srcKey, target) {
          if (!target || target.key === srcKey) return null;
          const stacks = layout.stacks.map((s) => s.filter((k) => k !== srcKey));
          const si = stacks.findIndex((s) => s.includes(target.key));
          if (si < 0) return null;
          if (target.mode === "stackAbove" || target.mode === "stackBelow") {
            const at = stacks[si].indexOf(target.key) + (target.mode === "stackBelow" ? 1 : 0);
            stacks[si].splice(at, 0, srcKey);
          } else {
            stacks.splice(si + (target.mode === "newStackAfter" ? 1 : 0), 0, [srcKey]);
          }
          const cleaned = stacks.filter((s) => s.length);
          return cleaned.length ? { ...layout, stacks: cleaned } : null;
        }

        // --- Breite und Hoehe ziehen -----------------------------------
        // Statt Zahlenregler in einem Menue nebenan wird direkt an der Flaeche
        // gezogen. Senkrecht an der rechten Kante = Breite (die Spalte gilt
        // danach als "fest" - genau das sagt man ja, wenn man eine Breite
        // einstellt). Waagerecht zwischen zwei gestapelten Flaechen = deren
        // Hoehenverhaeltnis.
        const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

        // Die Anfasser haengen am Raster, nicht in den Spalten: die Spalten
        // scrollen intern, ein Kind darin wuerde beim Scrollen mitwandern.
        // Ueber den Rasterrahmen platziert bleiben sie stehen - dieselbe
        // Technik wie bei der Ablage-Markierung.
        const colRect = (key) => grid.querySelector(`.play-col[data-col="${key}"]`)?.getBoundingClientRect();

        function placeResizers() {
          const gr = grid.getBoundingClientRect();
          // Feste Spalten koennen das Raster breiter machen als das Fenster;
          // dann scrollt es zur Seite. Absolut positionierte Kinder liegen im
          // gescrollten Inhalt, die aus Rechtecken gelesenen Abstaende aber im
          // Sichtbereich - die Rollung muss also dazugerechnet werden.
          const sx = grid.scrollLeft, sy = grid.scrollTop;
          for (const h of grid.querySelectorAll(".col-resize")) {
            const r = colRect(h.dataset.resize);
            if (!r) { h.hidden = true; continue; }
            h.hidden = false;
            h.style.left = r.right - gr.left + sx - 5 + "px";
            h.style.top = r.top - gr.top + sy + "px";
            h.style.height = r.height + "px";
          }
          for (const h of grid.querySelectorAll(".row-resize")) {
            const above = colRect(h.dataset.rowAbove);
            const below = colRect(h.dataset.rowBelow);
            if (!above || !below) { h.hidden = true; continue; }
            h.hidden = false;
            h.style.left = above.left - gr.left + sx + "px";
            h.style.top = (above.bottom + below.top) / 2 - gr.top + sy - 5 + "px";
            h.style.width = above.width + "px";
          }
        }

        for (const el of grid.querySelectorAll(".play-col")) {
          const key = el.dataset.col;
          const col = colDef(key);
          if (!col || layout.hidden.includes(key)) continue;
          const handle = document.createElement("div");
          handle.className = "col-resize";
          handle.dataset.resize = key;
          handle.setAttribute("role", "separator");
          handle.setAttribute("aria-orientation", "vertical");
          handle.setAttribute("aria-label", `Breite von ${col.label} ändern`);
          handle.title = "Breite ziehen (stellt die Spalte auf feste Breite)";
          grid.appendChild(handle);
        }

        // Waagerechte Anfasser: einer je Naht zwischen zwei sichtbaren
        // Flaechen desselben Stapels.
        for (const stack of visibleStacks(layout)) {
          for (let i = 0; i < stack.length - 1; i++) {
            const handle = document.createElement("div");
            handle.className = "row-resize";
            handle.dataset.rowAbove = stack[i];
            handle.dataset.rowBelow = stack[i + 1];
            handle.setAttribute("role", "separator");
            handle.setAttribute("aria-orientation", "horizontal");
            handle.setAttribute("aria-label", `Höhe von ${colDef(stack[i])?.label} und ${colDef(stack[i + 1])?.label} ändern`);
            handle.title = "Höhe ziehen";
            grid.appendChild(handle);
          }
        }
        placeResizers();
        // Solange der Anpassen-Modus laeuft, muessen die Anfasser einer
        // Fenstergroessenaenderung folgen.
        if (winResizeHandler) window.removeEventListener("resize", winResizeHandler);
        winResizeHandler = () => placeResizers();
        window.addEventListener("resize", winResizeHandler);

        grid.querySelectorAll("[data-resize]").forEach((handle) => {
          handle.addEventListener("pointerdown", (e) => {
            if (e.button != null && e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();   // nicht zugleich als Verschieben gelten
            const key = handle.dataset.resize;
            // Ein Stapel ist EINE Rasterspur - die breiteste enthaltene Spalte
            // bestimmt sie (siehe gridTemplate). Damit das Ziehen exakt wirkt,
            // wandern alle Spalten des Stapels gemeinsam auf die neue Breite
            // und zugleich auf "fest".
            const stack = layout.stacks.find((st) => st.includes(key)) || [key];
            const keys = stack.filter((k) => !layout.hidden.includes(k));
            if (!keys.length) return;
            const cols = keys.map((k) => colDef(k));
            const min = Math.max(...cols.map((c) => c.min));
            const max = Math.min(...cols.map((c) => c.max));
            const startX = e.clientX;
            // Ausgangsbreite ist das, was gerade zu sehen ist - bei einer
            // flexiblen Spalte also ihre tatsaechliche Breite, nicht der
            // gespeicherte Vorgabewert. Sonst spraenge sie beim ersten Ziehen.
            const shown = (colRect(key)?.width || 0) / remPx();
            const startW = Math.min(max, Math.max(min, shown || Math.max(...keys.map((k) => widthOf(layout, k)))));
            const px = remPx();
            handle.setPointerCapture(e.pointerId);
            handle.classList.add("dragging");

            const apply = (clientX) => {
              const next = Math.round(Math.min(max, Math.max(min, startW + (clientX - startX) / px)));
              const widths = { ...layout.widths };
              const modes = { ...layout.modes };
              for (const k of keys) { widths[k] = next; modes[k] = "fixed"; }
              layout = { ...layout, widths, modes };
              // Live nachziehen statt neu rendern - ein paint() mitten im
              // Ziehen wuerde den Anfasser unter dem Finger wegnehmen.
              grid.style.gridTemplateColumns = gridTemplate(layout);
              placeResizers();
            };
            const onMove = (ev) => apply(ev.clientX);
            const onUp = (ev) => {
              handle.removeEventListener("pointermove", onMove);
              handle.removeEventListener("pointerup", onUp);
              handle.removeEventListener("pointercancel", onUp);
              handle.classList.remove("dragging");
              apply(ev.clientX ?? startX);
              saveLayout(layout);
              paint();   // Regler und Zahlenwerte im Ansichtsmenue nachziehen
            };
            handle.addEventListener("pointermove", onMove);
            handle.addEventListener("pointerup", onUp);
            handle.addEventListener("pointercancel", onUp);
          });
        });

        grid.querySelectorAll(".row-resize").forEach((handle) => {
          handle.addEventListener("pointerdown", (e) => {
            if (e.button != null && e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();
            const above = handle.dataset.rowAbove, below = handle.dataset.rowBelow;
            const ra = colRect(above), rb = colRect(below);
            if (!ra || !rb) return;
            // Die beiden Flaechen teilen sich zusammen eine feste Hoehe. Ihre
            // Gewichte werden so verschoben, dass ihre Summe gleich bleibt -
            // dann ruehrt das Ziehen die uebrigen Stapel nicht an.
            const wa = rowWeightOf(layout, above), wb = rowWeightOf(layout, below);
            const sum = wa + wb;
            const spanPx = ra.height + rb.height;
            const startY = e.clientY;
            handle.setPointerCapture(e.pointerId);
            handle.classList.add("dragging");

            const apply = (clientY) => {
              const share = (ra.height + (clientY - startY)) / spanPx;
              // Nie ganz auf null: eine zugezogene Flaeche liesse sich nicht
              // wieder aufziehen.
              const clamped = Math.min(0.85, Math.max(0.15, share));
              layout = { ...layout, rows: { ...layout.rows, [above]: sum * clamped, [below]: sum * (1 - clamped) } };
              for (const [key, p] of stackPlacement(layout)) {
                const el = grid.querySelector(`.play-col[data-col="${key}"]`);
                if (el) el.style.gridRow = `${p.start} / ${p.end}`;
              }
              placeResizers();
            };
            const onMove = (ev) => apply(ev.clientY);
            const onUp = (ev) => {
              handle.removeEventListener("pointermove", onMove);
              handle.removeEventListener("pointerup", onUp);
              handle.removeEventListener("pointercancel", onUp);
              handle.classList.remove("dragging");
              apply(ev.clientY ?? startY);
              saveLayout(layout);
              paint();
            };
            handle.addEventListener("pointermove", onMove);
            handle.addEventListener("pointerup", onUp);
            handle.addEventListener("pointercancel", onUp);
          });
        });

        grid.querySelectorAll("[data-grip]").forEach((handle) => {
          handle.addEventListener("pointerdown", (e) => {
            if (e.button != null && e.button !== 0) return;
            e.preventDefault();
            const srcKey = handle.dataset.grip;
            const srcEl = handle.closest(".play-col");
            handle.setPointerCapture(e.pointerId);
            srcEl.classList.add("dragging");
            let target = null;
            const onMove = (ev) => {
              target = dropTargetAt(ev.clientX, ev.clientY);
              if (target && target.key === srcKey) target = null;
              showHint(target);
            };
            const onUp = () => {
              handle.removeEventListener("pointermove", onMove);
              handle.removeEventListener("pointerup", onUp);
              handle.removeEventListener("pointercancel", onUp);
              srcEl.classList.remove("dragging");
              showHint(null);
              const next = moveColumn(srcKey, target);
              if (next) { layout = next; saveLayout(layout); }
              paint();
            };
            handle.addEventListener("pointermove", onMove);
            handle.addEventListener("pointerup", onUp);
            handle.addEventListener("pointercancel", onUp);
          });
        });
      }

      paint();
    },
  };

  // Zeichenfläche mit Pointer-Events – funktioniert mit Finger, Stift und Maus.
  function setupCanvas(root, character, save, paint) {
    const canvas = root.querySelector("#draw-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#faf6ea";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    let drawing = false, erasing = false, last = null;

    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
    };
    const start = (e) => {
      e.preventDefault();
      drawing = true; last = pos(e);
      canvas.setPointerCapture(e.pointerId);
    };
    const move = (e) => {
      if (!drawing) return;
      e.preventDefault();
      const p = pos(e);
      ctx.strokeStyle = erasing ? "#faf6ea" : root.querySelector("#dr-color").value;
      ctx.lineWidth = Number(root.querySelector("#dr-size").value) * (erasing ? 3 : 1);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      last = p;
    };
    const end = () => { drawing = false; last = null; };
    canvas.addEventListener("pointerdown", start);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);

    root.querySelector("#dr-erase").addEventListener("click", (e) => {
      erasing = !erasing;
      e.currentTarget.classList.toggle("active", erasing);
      e.currentTarget.setAttribute("aria-pressed", String(erasing));
    });
    root.querySelector("#dr-clear").addEventListener("click", () => {
      ctx.fillStyle = "#faf6ea"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    });
    root.querySelector("#dr-save").addEventListener("click", () => {
      const title = prompt("Titel der Zeichnung:", "Skizze");
      if (title == null) return;
      character.notes.push({ id: STORE.uid(), title: title || "Skizze", drawing: canvas.toDataURL("image/png"), updatedAt: new Date().toISOString() });
      save(); paint();
    });
  }

  // --- Würfelschale ------------------------------------------------------
  // Die Würfel liegen als echte 3D-Körper (js/dice3d.js) auf einer Leiste über
  // der Schale. Ein Klick wirft sie hinein, ebenso das Hineinziehen.
  //
  // Physik-Modell: eine echte Starrkörper-Simulation (js/dice-physik.js). Der
  // Würfel fällt unter Schwerkraft auf den Tisch (die Spielfläche, von oben
  // betrachtet), federt zurück, rollt und rutscht mit Reibung, prallt an den
  // Rändern ab und stößt andere Würfel an - und das Ergebnis ist schlicht die
  // Fläche, auf der er liegen bleibt. Es wird NICHT vorab gewürfelt und die
  // Animation zeigt es nicht nur an: bis der Würfel ruht, steht es nicht fest.
  // Ein gemeinsamer rAF-Loop simuliert alle Würfel, damit sie sich gegenseitig
  // anstoßen können, und schläft ein, sobald alle liegen.
  //
  // Nach dem Liegenbleiben bleiben sie anfassbar: ein ruhender Würfel lässt
  // sich aufheben (Zeiger trägt ihn 1:1, er schwebt über dem Tisch) und beim
  // Loslassen entweder nur ablegen (kleine Bewegung, Wert bleibt) oder erneut
  // werfen (deutlicher Schwung, neues Würfeln).
  // Solange ein Würfel in der Hand ist (aus der Leiste gezogen oder vom Tisch
  // aufgehoben), ist alles andere gesperrt: kein Scrollen (Rad, Touch, Tasten),
  // keine Klicks, kein Hover. Mehrere Würfel können gleichzeitig gehalten
  // werden (Mehrfinger), darum zählt ein Zähler statt eines Schalters.
  //
  // Gezählt wird nach Zeiger-Nummer. Die Sperre setzt pointer-events: none auf
  // den ganzen Body - kommt das Loslassen dann nicht beim Würfel an (Zeigerfang
  // schlägt fehl, Berührung wird vom Browser abgebrochen, Fenster verliert den
  // Fokus), bliebe die Seite für immer tot. Darum hört zusätzlich das Fenster
  // zu und gibt jeden Zeiger frei, der losgelassen oder abgebrochen wird.
  const inHand = new Set();
  const blockScroll = (e) => { if (e.cancelable) e.preventDefault(); };
  const SCROLL_KEYS = new Set([" ", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"]);
  const blockKeys = (e) => { if (SCROLL_KEYS.has(e.key)) e.preventDefault(); };
  const loslassen = (e) => wuerfelInHand(false, e.pointerId);
  const allesFrei = () => { inHand.clear(); sperreAus(); };
  function sperreAn() {
    document.body.classList.add("wuerfel-in-hand");
    window.addEventListener("wheel", blockScroll, { passive: false });
    window.addEventListener("touchmove", blockScroll, { passive: false });
    window.addEventListener("keydown", blockKeys, true);
    // Auffangnetz im Bubble-Phase: läuft NACH den Handlern am Würfel.
    window.addEventListener("pointerup", loslassen);
    window.addEventListener("pointercancel", loslassen);
    window.addEventListener("blur", allesFrei);
    document.addEventListener("visibilitychange", allesFrei);
  }
  function sperreAus() {
    document.body.classList.remove("wuerfel-in-hand");
    window.removeEventListener("wheel", blockScroll);
    window.removeEventListener("touchmove", blockScroll);
    window.removeEventListener("keydown", blockKeys, true);
    window.removeEventListener("pointerup", loslassen);
    window.removeEventListener("pointercancel", loslassen);
    window.removeEventListener("blur", allesFrei);
    document.removeEventListener("visibilitychange", allesFrei);
  }
  function wuerfelInHand(an, id) {
    const vorher = inHand.size;
    if (an) inHand.add(id); else inHand.delete(id);
    if (!vorher && inHand.size) sperreAn();
    else if (vorher && !inHand.size) sperreAus();
  }

  const DICE_SIDES = [4, 6, 8, 10, 12, 20, 100];
  // Groesse der Wuerfel. Der geworfene Koerper ist deutlich groesser als der
  // in der Leiste: auf der Spielflaeche soll man die gefallene Zahl aus
  // Sitzabstand lesen koennen, in der schmalen Spalte muessen dagegen sieben
  // Koerper nebeneinander passen.
  const THROWN_RADIUS = 33;
  const RAIL_RADIUS = 23;
  // Ab dieser Loslass-Geschwindigkeit gilt ein Wuerfel als geworfen (und wird
  // damit neu gewuerfelt) statt nur umgelegt.
  const THROW_SPEED = 450;       // px/s
  // Wie hoch ein aufgehobener Wuerfel ueber dem Tisch schwebt (in Umkugelradien).
  const HOLD_HEIGHT = 1.15;

  function rollValue(sides) {
    // W100 wird als Zehnerstelle geworfen (00-90), passend zur Beschriftung.
    return sides === 100 ? (rollDie(10) - 1) * 10 : rollDie(sides);
  }

  // Wie schnell war der Zeiger beim Loslassen? Ueber ein kurzes Zeitfenster
  // gemittelt, nicht ueber die letzten zwei Ereignisse.
  //
  // Der naheliegende Weg - "letzte Zeigerposition gegen die Position beim
  // Loslassen" - liefert praktisch immer null: zwischen dem letzten
  // pointermove und dem pointerup bewegt sich der Zeiger nicht mehr. Der
  // Wuerfel blieb damit exakt dort liegen, wo man ihn losliess, statt
  // weiterzufliegen. Deshalb eine kurze Spur mitschreiben und die
  // Geschwindigkeit ueber deren Zeitspanne bilden.
  const FLING_WINDOW_MS = 100;
  const FLING_MIN_SPAN_MS = 25;   // kuerzere Beobachtung ergibt keinen Wert
  const FLING_MAX_SPEED = 2400;   // px/s - deckelt Ausreisser einzelner Frames
  function createVelocityTracker() {
    const samples = [];
    return {
      add(x, y) {
        const t = performance.now();
        samples.push({ x, y, t });
        // Aelteres wegwerfen, aber nie so viel, dass keine brauchbare
        // Zeitbasis uebrig bleibt: der letzte Punkt ist der beim Loslassen und
        // liegt auf derselben Stelle wie der davor. Wuerde blind bis auf zwei
        // Punkte gekuerzt, blieben genau diese beiden stehen - Weg null, also
        // Geschwindigkeit null, und der Wuerfel bliebe kleben. Das trifft
        // jedes Geraet, dessen Zeigerereignisse langsamer als das Fenster
        // eintreffen.
        while (samples.length > 2
               && t - samples[1].t >= FLING_MIN_SPAN_MS
               && t - samples[0].t > FLING_WINDOW_MS) samples.shift();
      },
      velocity() {
        if (samples.length < 2) return { vx: 0, vy: 0, speed: 0 };
        const a = samples[0], b = samples[samples.length - 1];
        const spanMs = b.t - a.t;
        // Bewusst KEINE Untergrenze fuer die Zeitspanne: eine solche Klammer
        // wuerde aus zwei dicht beieinander liegenden Punkten eine erfundene
        // Geschwindigkeit machen (ein gemaechliches Umlegen kam so auf
        // mehrere tausend px/s und galt faelschlich als Wurf). Ist zu kurz
        // beobachtet worden, gibt es schlicht keine belastbare Aussage.
        if (spanMs < FLING_MIN_SPAN_MS) return { vx: 0, vy: 0, speed: 0 };
        const dt = spanMs / 1000;
        const cap = (v) => Math.max(-FLING_MAX_SPEED, Math.min(FLING_MAX_SPEED, v));
        const vx = cap((b.x - a.x) / dt), vy = cap((b.y - a.y) / dt);
        return { vx, vy, speed: Math.hypot(vx, vy) };
      },
    };
  }

  function setupDiceBowl(root) {
    const rail = root.querySelector("#dice-rail");
    const bowl = root.querySelector("#dice-bowl");
    const floor = root.querySelector("#dice-bowl-floor");
    const hint = root.querySelector("#dice-hint");
    const sumEl = root.querySelector("#dice-sum");
    const history = root.querySelector("#dice-history");
    const modInput = root.querySelector("#dice-mod");
    if (!rail || !bowl) return;

    const PHYS = window.DND_DICE_PHYSICS;
    const D3 = window.DND_DICE3D;
    const world = PHYS.createWorld({ W: 1000, H: 700 });
    // { sides, value (null solange er rollt), die, body, reveal, lift, remain, onSettled }
    const inBowl = [];

    function updateSum() {
      const mod = Number(modInput.value) || 0;
      // Nur Würfel, die schon liegen - ein noch rollender hat kein Ergebnis.
      const done = inBowl.filter((d) => d.value != null);
      if (!inBowl.length) { sumEl.textContent = mod ? fmtMod(mod) : "–"; if (hint) hint.style.display = ""; return; }
      if (hint) hint.style.display = "none";
      if (!done.length) { sumEl.textContent = mod ? fmtMod(mod) : "–"; return; }
      const raw = done.reduce((s, d) => s + d.value, 0);
      const parts = done.map((d) => `d${d.sides}: ${d.value}`).join(" · ");
      sumEl.innerHTML = `<strong>${raw + mod}</strong> <span class="hint">${escapeHtml(parts)}${mod ? " " + fmtMod(mod) : ""}</span>`;
    }

    // Matrix -> Quaternion (für den Fall, dass eine Lage ohne Physik gesetzt wurde).
    function quatFromMat(m) {
      const t = m[0] + m[4] + m[8];
      let q;
      if (t > 0) {
        const r = Math.sqrt(1 + t) * 2;
        q = [r / 4, (m[7] - m[5]) / r, (m[2] - m[6]) / r, (m[3] - m[1]) / r];
      } else if (m[0] > m[4] && m[0] > m[8]) {
        const r = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2;
        q = [(m[7] - m[5]) / r, r / 4, (m[1] + m[3]) / r, (m[2] + m[6]) / r];
      } else if (m[4] > m[8]) {
        const r = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2;
        q = [(m[2] - m[6]) / r, (m[1] + m[3]) / r, r / 4, (m[5] + m[7]) / r];
      } else {
        const r = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2;
        q = [(m[3] - m[1]) / r, (m[2] + m[6]) / r, (m[5] + m[7]) / r, r / 4];
      }
      const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
      return q.map((x) => x / l);
    }

    // Anzeige eines Würfels aus seinem Körper in der Simulation.
    function render(entry) {
      const b = entry.body;
      let R = b.R;
      // Das Aufrichten nach dem Liegenbleiben (siehe settleEntry) ist in der
      // Lage schon enthalten; `remain` blendet es als Drehung aus, die auf 0
      // abklingt - so dreht sich der Würfel sichtbar die letzten Grad zurecht.
      if (entry.remain) R = D3.mmul(D3.rotZm(-entry.remain), R);
      entry.die.el.style.left = b.x + "px";
      entry.die.el.style.top = b.y + "px";
      entry.die.pose(R, b.z, entry.lift);
    }

    // Ein Würfel ist zur Ruhe gekommen: Ergebnis ablesen, Zahl aufrichten.
    function settleEntry(entry) {
      const b = entry.body, die = entry.die;
      b.justSlept = false;
      entry.value = die.readValue(b.R);
      // Die Zahl für den Leser aufrichten: eine Drehung um die Hochachse, die
      // am Ergebnis nichts ändert (die Fläche bleibt oben).
      const yaw = die.uprightYaw(b.R);
      const turn = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      if (Math.abs(turn) > 0.02) {
        const c = Math.cos(turn / 2), s = Math.sin(turn / 2), [w, x, y, z] = b.q;
        b.q = [c * w - s * z, c * x - s * y, c * y + s * x, c * z + s * w];
        b.R = PHYS.quatToMat(b.q);
        entry.remain = (entry.remain || 0) + turn;
      }
      die.markTop(die.topMark(b.R));
      die.el.classList.remove("just-landed");
      void die.el.offsetWidth;
      die.el.classList.add("just-landed");
      if (entry.reveal) {
        entry.reveal = false;
        entry.onSettled();
      } else updateSum();
    }

    // Nur für die reduzierte-Bewegung-Variante: einmalige, weiche Trennung
    // beim sofortigen Platzieren ohne jede Animation.
    function separateOnPlacement(entry) {
      const b = entry.body;
      for (const other of inBowl) {
        if (other === entry) continue;
        const ob = other.body;
        const dx = b.x - ob.x, dy = b.y - ob.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const minDist = b.C + ob.C;
        if (dist < minDist) {
          const push = (minDist - dist) / 2;
          const nx = dx / dist, ny = dy / dist;
          b.x += nx * push; b.y += ny * push;
          ob.x -= nx * push; ob.y -= ny * push;
          render(other);
        }
      }
    }

    // Gemeinsamer Loop für alle Würfel in der Schale: läuft nur, solange
    // mindestens einer in Bewegung ist oder gerade festgehalten wird, und
    // schläft danach wieder ein (kein Dauer-rAF im Leerlauf).
    let simRunning = false, lastTick = 0;
    function startSim() {
      if (simRunning) return;
      simRunning = true;
      lastTick = performance.now();
      requestAnimationFrame(tick);
    }

    function tick(now) {
      // Nur gegen einen einzelnen Riesensprung absichern (z.B. nach einem
      // ausgesetzten Tab) - die Welt rechnet selbst in festen Schritten und
      // holt Rückstand begrenzt auf.
      const dt = Math.min(0.5, Math.max(0, (now - lastTick) / 1000));
      lastTick = now;
      const fr = floor.getBoundingClientRect();
      world.setBounds(fr.width, fr.height);
      world.step(dt);

      let busy = world.anyAwake();
      for (const e of inBowl) {
        const b = e.body;
        // Zuerst ablesen: das Aufrichten startet eine Drehung, und ob der Loop
        // weiterläuft, muss danach entschieden werden.
        if (b.justSlept && !e.held) settleEntry(e);
        if (e.held) {
          // Der Würfel steigt in der Hand sanft auf Haltehöhe.
          e.hold += (1 - e.hold) * Math.min(1, dt * 14);
          b.z = PHYS.restHeight(b.solid, PHYS.bottomFace(b).index) + e.hold * b.C * HOLD_HEIGHT;
          busy = true;
        } else if (e.lift > 0.3) {
          // Beim Ablegen sinkt die dargestellte Höhe ab.
          e.lift *= Math.max(0, 1 - dt * 16);
          busy = true;
        } else e.lift = 0;
        if (e.remain) {
          e.remain *= Math.max(0, 1 - dt * 9);
          if (Math.abs(e.remain) < 0.004) e.remain = 0;
          busy = true;
        }
        render(e);
      }
      if (busy) requestAnimationFrame(tick); else simRunning = false;
    }

    // Ein ruhender Würfel lässt sich wieder aufheben: der Zeiger trägt ihn
    // 1:1, er schwebt dabei über dem Tisch; beim Loslassen entscheidet der
    // Schwung, ob er nur abgelegt (Wert bleibt) oder neu geworfen wird (wie
    // ein echtes Aufnehmen-und-nochmal-Würfeln).
    function wirePickup(entry) {
      entry.die.el.addEventListener("pointerdown", (e) => {
        const b = entry.body;
        if (!b.asleep || entry.held) return;
        if (e.button != null && e.button !== 0) return;
        e.stopPropagation();
        entry.held = true;
        wuerfelInHand(true, e.pointerId);
        b.held = true;
        entry.hold = 0;
        entry.die.el.classList.add("held");
        // Solange der Wuerfel in der Hand ist, gilt sein Ergebnis nicht - die
        // goldene Markierung muss weg. Wird er nur abgelegt statt geworfen,
        // kommt sie beim Liegenbleiben zurueck.
        entry.die.markTop(-1);
        try { entry.die.el.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ }
        const startClient = { x: e.clientX, y: e.clientY };
        const track = createVelocityTracker();
        track.add(e.clientX, e.clientY);
        const onMove = (ev) => {
          const fr = floor.getBoundingClientRect();
          b.x = Math.max(b.C, Math.min(fr.width - b.C, ev.clientX - fr.left));
          b.y = Math.max(b.C, Math.min(fr.height - b.C, ev.clientY - fr.top));
          track.add(ev.clientX, ev.clientY);
          startSim();
        };
        const onUp = (ev) => {
          // Mehrfinger: nur der Zeiger, der den Würfel hält, beendet das Halten.
          if (ev.pointerId !== e.pointerId) return;
          entry.die.el.removeEventListener("pointermove", onMove);
          entry.die.el.removeEventListener("pointerup", onUp);
          entry.die.el.removeEventListener("pointercancel", onUp);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onUp);
          entry.die.el.classList.remove("held");
          entry.held = false;
          wuerfelInHand(false, ev.pointerId);
          b.held = false;

          track.add(ev.clientX, ev.clientY);
          const { vx, vy, speed } = track.velocity();
          const movedTotal = Math.hypot(ev.clientX - startClient.x, ev.clientY - startClient.y);
          const restH = PHYS.restHeight(b.solid, PHYS.bottomFace(b).index);
          world.wake(b);
          b.kicks = 0;
          if (speed > THROW_SPEED && movedTotal > 10) {
            // Geworfen: der Schwung des Zeigers geht in den Körper über, dazu
            // ein Dreh, der von Wurfrichtung und Tempo abhängt. Was dabei
            // herauskommt, entscheidet allein die Simulation.
            entry.value = null;
            entry.reveal = true;
            entry.lift = 0;
            launch(b, vx, vy, b.z);
            updateSum();
          } else {
            // Abgelegt: flach auf den Tisch, ohne Schwung. Die Höhe sinkt
            // nur in der Darstellung ab (lift), die Lage bleibt dieselbe -
            // und damit auch die oben liegende Zahl.
            entry.lift = Math.max(0, b.z - restH);
            b.z = restH + 0.5;
            b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0;
            b.sleepT = 0;
          }
          startSim();
        };
        entry.die.el.addEventListener("pointermove", onMove);
        entry.die.el.addEventListener("pointerup", onUp);
        entry.die.el.addEventListener("pointercancel", onUp);
        // Auffangnetz: kommt das Loslassen nicht am Würfel an, beendet es das Fenster.
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);
      });
    }

    // Einen Körper mit Schwung abwerfen: Geschwindigkeit aus der Geste, ein
    // Dreh aus dem Abrollen in Flugrichtung plus zufälligem Trudeln.
    function launch(b, vx, vy, z0) {
      const speed = Math.hypot(vx, vy);
      b.z = z0;
      b.vx = vx; b.vy = vy;
      b.vz = 120 + speed * 0.1;
      // Abrollen: Drehachse waagerecht und senkrecht zur Flugrichtung.
      const k = (speed / b.C) * (0.5 + Math.random() * 0.5);
      const ux = speed ? -vy / speed : 0, uy = speed ? vx / speed : 0;
      const tumble = () => (Math.random() - 0.5) * (10 + speed * 0.012);
      b.wx = ux * k + tumble();
      b.wy = uy * k + tumble();
      b.wz = tumble();
      b.asleep = false; b.sleepT = 0; b.awakeT = 0; b.kicks = 0;
    }

    function throwDie(sides, opts) {
      const die = D3.create(sides, { radius: THROWN_RADIUS });
      die.el.classList.add("in-bowl");
      floor.appendChild(die.el);
      const floorRect = floor.getBoundingClientRect();
      world.setBounds(floorRect.width, floorRect.height);
      const body = PHYS.createBody(die.solid, {});
      body.q = PHYS.randomQuat(Math.random);
      body.R = PHYS.quatToMat(body.q);
      const entry = {
        sides, value: null, die, body, reveal: true, lift: 0, remain: 0, hold: 0, held: false,
      };
      entry.onSettled = () => {
        updateSum();
        const mod = Number(modInput.value) || 0;
        const li = document.createElement("li");
        li.textContent = `d${entry.sides}${mod ? fmtMod(mod) : ""}: ${entry.value}${mod ? " → " + (entry.value + mod) : ""}`;
        history.prepend(li);
        while (history.children.length > 40) history.lastElementChild.remove();
      };
      inBowl.push(entry);
      world.add(body);
      wirePickup(entry);
      if (hint) hint.style.display = "none";

      const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) {
        // Keine Flugphase - sofort an einer freien Stelle liegend, das
        // Ergebnis aus einem gewöhnlichen Zufallswurf.
        body.x = floorRect.width * (0.18 + Math.random() * 0.58);
        body.y = floorRect.height * (0.26 + Math.random() * 0.44);
        separateOnPlacement(entry);
        const value = rollValue(sides);
        const R = die.showValue(value);
        body.q = quatFromMat(R); body.R = R;
        body.z = PHYS.restHeight(body.solid, PHYS.bottomFace(body).index);
        body.asleep = true;
        entry.value = value; entry.reveal = false;
        render(entry);
        entry.onSettled();
        return;
      }

      // Startpunkt/-geschwindigkeit: entweder vom Ziehen übernommen (opts),
      // oder ein zufälliger Schwung in eine zufällige Richtung, wenn nur
      // angetippt wurde.
      let vx, vy;
      if (opts?.x != null) {
        body.x = opts.x - floorRect.left;
        body.y = opts.y - floorRect.top;
        vx = opts.vx ?? 0; vy = opts.vy ?? 0;
        // Wer fast nur loslässt, lässt den Würfel aus der Hand fallen.
      } else {
        body.x = floorRect.width * (0.2 + Math.random() * 0.6);
        body.y = floorRect.height * (0.15 + Math.random() * 0.2);
        // Auf einen Punkt im Spielfeld werfen statt in eine beliebige
        // Richtung - sonst prallt jeder dritte Wurf sofort an den Rand.
        const tx = floorRect.width * (0.2 + Math.random() * 0.6) - body.x;
        const ty = floorRect.height * (0.4 + Math.random() * 0.45) - body.y;
        const sp = 620 + Math.random() * 360, dl = Math.hypot(tx, ty) || 1;
        vx = tx / dl * sp; vy = ty / dl * sp;
      }
      body.x = Math.max(body.C, Math.min(floorRect.width - body.C, body.x));
      body.y = Math.max(body.C, Math.min(floorRect.height - body.C, body.y));
      launch(body, vx, vy, body.C * 2.6);
      render(entry);
      startSim();
    }

    // Leiste aufbauen: je ein Körper pro Würfeltyp.
    for (const sides of DICE_SIDES) {
      const slot = document.createElement("div");
      slot.className = "die-slot";
      slot.dataset.die = String(sides);
      slot.setAttribute("role", "button");
      slot.setAttribute("tabindex", "0");
      slot.setAttribute("aria-label", `W${sides} werfen`);

      const die = window.DND_DICE3D.create(sides, { radius: RAIL_RADIUS });
      slot.appendChild(die.el);
      const cap = document.createElement("span");
      cap.className = "die-slot-label";
      cap.textContent = "W" + sides;
      slot.appendChild(cap);
      rail.appendChild(slot);

      // Ein Klick UND ein Ziehen lösen beide letztlich ein "pointerup" aus,
      // gefolgt vom nativen "click"-Ereignis (setPointerCapture unterdrückt
      // das nicht). Jetzt, wo die Schale den ganzen Bildschirm abdeckt, wäre
      // "over" bei jedem Klick ebenfalls wahr - ohne echte Bewegung würde
      // das sonst zu einem doppelten Wurf führen (einmal übers Ziehen, einmal
      // über den Klick). `moved` unterscheidet beides: nur eine tatsächliche
      // Zeigerbewegung löst über den Zieh-Pfad aus, ein reiner Klick bleibt
      // beim click-Handler.
      let suppressClick = false;
      const fire = () => {
        if (suppressClick) { suppressClick = false; return; }
        throwDie(sides);
      };
      slot.addEventListener("click", fire);
      slot.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fire(); }
      });

      // Ziehen: der Würfel folgt dem Zeiger; über der Schale losgelassen wird
      // geworfen. Gleiche Technik wie die Zeichenfläche (setPointerCapture),
      // damit Finger, Stift und Maus identisch funktionieren.
      let dragging = false, ghost = null, startPos = null;
      // Zeigerspur, um beim Loslassen den echten Schwung in den Wurf zu
      // uebernehmen (siehe createVelocityTracker).
      let track = null;
      slot.addEventListener("pointerdown", (e) => {
        if (e.button != null && e.button !== 0) return;
        dragging = true;
        wuerfelInHand(true, e.pointerId);
        if (ghost) { ghost.remove(); ghost = null; }
        startPos = { x: e.clientX, y: e.clientY };
        track = createVelocityTracker();
        track.add(e.clientX, e.clientY);
        try { slot.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ }
        ghost = window.DND_DICE3D.create(sides, { radius: RAIL_RADIUS }).el;
        ghost.className += " die-ghost";
        document.body.appendChild(ghost);
        moveGhost(e);
      });
      const moveGhost = (e) => {
        if (!ghost) return;
        ghost.style.left = e.clientX + "px";
        ghost.style.top = e.clientY + "px";
        const r = bowl.getBoundingClientRect();
        const over = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        bowl.classList.toggle("drop-target", over);
        if (track) track.add(e.clientX, e.clientY);
      };
      slot.addEventListener("pointermove", (e) => { if (dragging) moveGhost(e); });
      const endDrag = (e) => {
        if (!dragging) return;
        dragging = false;
        wuerfelInHand(false, e.pointerId);
        const r = bowl.getBoundingClientRect();
        const over = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        const moved = startPos && Math.hypot(e.clientX - startPos.x, e.clientY - startPos.y) > 10;
        if (ghost) { ghost.remove(); ghost = null; }
        bowl.classList.remove("drop-target");
        // Nur werfen, wenn wirklich gezogen (nicht nur angetippt) und über
        // der Schale losgelassen wurde - ein reiner Klick löst schon über
        // den click-Handler aus, sonst würfe man doppelt.
        if (over && moved) {
          // Der Schwung der Wurfbewegung geht in den Wuerfel ueber; ein
          // langsames Hinlegen laesst ihn entsprechend sanft ausrollen.
          track.add(e.clientX, e.clientY);
          const { vx, vy } = track.velocity();
          throwDie(sides, { x: e.clientX, y: e.clientY, vx, vy });
          suppressClick = true;
        }
      };
      const abbrechen = (e) => {
        if (!dragging) return;
        wuerfelInHand(false, e.pointerId);
        dragging = false;
        if (ghost) { ghost.remove(); ghost = null; }
        bowl.classList.remove("drop-target");
      };
      slot.addEventListener("pointerup", endDrag);
      slot.addEventListener("pointercancel", abbrechen);
      // Auffangnetz: kommt das Loslassen nicht am Schlitz an, räumt das Fenster auf.
      window.addEventListener("pointerup", endDrag);
      window.addEventListener("pointercancel", abbrechen);
    }

    modInput.addEventListener("input", updateSum);
    root.querySelector("#dice-clear").addEventListener("click", () => {
      inBowl.splice(0, inBowl.length);
      world.clear();
      floor.innerHTML = "";
      updateSum();
    });
    updateSum();
  }

  // --- Spielfläche personalisieren --------------------------------------
  // Welche Spalten sichtbar sind, in welcher Reihenfolge und wie breit -
  // frei einstellbar und dauerhaft gespeichert - als schlichter
  // localStorage-Schlüssel, nicht über STORE, da es keine Liste mit ids ist.
  // `width` ist die Breite, die eine Spalte bekommt, SOBALD sie auf "fest"
  // steht - im Normalfall (flexibel) teilt sie sich den Platz mit den anderen.
  // `flexMin` ist die Untergrenze der flexiblen Spur: der Bogen braucht spürbar
  // mehr, sonst wird er von vielen schmalen Nachbarn zusammengedrückt.
  const PLAY_COLUMNS = [
    { key: "notes", label: "Notizen", icon: "📓", width: 18, min: 12, max: 40, flexMin: 12 },
    { key: "sheet", label: "Bogen", icon: "📜", width: 34, min: 20, max: 60, flexMin: 20 },
    { key: "resources", label: "Werte", icon: "❤️", width: 17, min: 13, max: 40, flexMin: 13 },
    { key: "inventory", label: "Inventar", icon: "🎒", width: 17, min: 12, max: 40, flexMin: 12 },
    { key: "lookup", label: "Nachschlagen", icon: "🔎", width: 16, min: 12, max: 40, flexMin: 12 },
    { key: "dice", label: "Würfel", icon: "🎲", width: 14, min: 10, max: 36, flexMin: 10 },
  ];
  const colDef = (key) => PLAY_COLUMNS.find((c) => c.key === key);

  // Zustaende: die fuenfzehn aus dem Regelwerk, mit Text - sie lagen schon in
  // js/data-rules-text.js, waren aber nirgends setzbar. `character.conditions`
  // gab es ebenfalls schon (die Gruppenansicht liest es), nur schrieb es
  // niemand. Gespeichert wird der Name; Erschoepfung traegt ihren Grad
  // dahinter ("Erschöpfung 3"), weil sie als einzige Stufen hat.
  const ZUSTAENDE = () => window.DND_RULES_TEXT?.conditions || [];
  const hatZustand = (c, name) => (c.conditions || []).some((x) => x === name || x.startsWith(name + " "));
  const erschoepfungsGrad = (c) => {
    const eintrag = (c.conditions || []).find((x) => x.startsWith("Erschöpfung"));
    const n = Number(String(eintrag || "").split(" ")[1]);
    return Number.isFinite(n) && n >= 1 ? Math.min(6, n) : 1;
  };
  const setzeZustand = (c, name, an, grad) => {
    const ohne = (c.conditions || []).filter((x) => x !== name && !x.startsWith(name + " "));
    c.conditions = an ? [...ohne, name === "Erschöpfung" ? `Erschöpfung ${grad || 1}` : name] : ohne;
  };

  // Münzen in der Reihenfolge, in der Spieler sie notieren (klein -> gross).
  // `rate` ist der Wert in Goldmünzen, fuer die Gesamtsumme.
  const COINS = [
    { key: "cp", abk: "KM", label: "Kupfermünzen", cls: "coin-cp", rate: 0.01 },
    { key: "sp", abk: "SM", label: "Silbermünzen", cls: "coin-sp", rate: 0.1 },
    { key: "ep", abk: "EM", label: "Elektrummünzen", cls: "coin-ep", rate: 0.5 },
    { key: "gp", abk: "GM", label: "Goldmünzen", cls: "coin-gp", rate: 1 },
    { key: "pp", abk: "PM", label: "Platinmünzen", cls: "coin-pp", rate: 10 },
  ];
  // Auf zwei Nachkommastellen, aber ohne unnoetige Nullen ("12" statt "12,00")
  // und mit Komma als Dezimaltrennzeichen - der Rest der Oberflaeche ist
  // ebenfalls durchgehend deutsch.
  function totalGold(currency) {
    const sum = COINS.reduce((s, c) => s + (Number(currency?.[c.key]) || 0) * c.rate, 0);
    return (Math.round(sum * 100) / 100).toLocaleString("de-DE", { maximumFractionDigits: 2 });
  }


  // Anordnung als Liste von *Stapeln*: jeder Stapel ist eine Rasterspalte, die
  // eine oder mehrere Spalten untereinander enthaelt. `[["notes"],["sheet"]]`
  // sind also zwei nebeneinander, `[["notes","dice"]]` zwei uebereinander.
  //
  // Vorher war das eine flache `order`-Liste (eine Spalte je Eintrag). Alte
  // gespeicherte Anordnungen werden beim Laden in die Stapelform ueberfuehrt,
  // damit niemand seine Einstellung verliert.
  // Standard: "Werte" liegt unter den Notizen statt als sechste Spur daneben.
  // Sechs Spalten nebeneinander passen auf keinen ueblichen Bildschirm - alle
  // wuerden dauerhaft gequetscht und der Breitenregler haette keinen Spielraum
  // mehr. Gestapelt bleibt es bei fuenf Spuren (wie vor der neuen Spalte), und
  // die Stapel-Funktion zeigt sich gleich beim ersten Oeffnen.
  // Jede Spalte ist entweder flexibel (teilt sich den freien Platz) oder fest
  // (behaelt ihre Breite in rem). Standard ist flexibel - so passt sich die
  // Flaeche von selbst an den Bildschirm an, und wer eine Spalte festnageln
  // will, tut es bewusst.
  const defaultLayout = () => ({
    stacks: [["notes", "resources"], ["sheet"], ["inventory"], ["lookup"], ["dice"]],
    hidden: [],
    modes: {},    // leer = alles flexibel
    widths: Object.fromEntries(PLAY_COLUMNS.map((c) => [c.key, c.width])),
    rows: {},     // leer = gleiche Hoehenanteile innerhalb eines Stapels
  });

  const modeOf = (layout, key) => (layout.modes?.[key] === "fixed" ? "fixed" : "flex");
  const widthOf = (layout, key) => layout.widths?.[key] || colDef(key)?.width || 16;
  // Hoehenanteil innerhalb des Stapels. 1 = gleicher Anteil wie die anderen.
  const rowWeightOf = (layout, key) => {
    const w = Number(layout.rows?.[key]);
    return Number.isFinite(w) && w > 0.05 ? w : 1;
  };
  // Feinheit des Zeilenrasters. Alle Spalten liegen im selben Gitter, also
  // braucht es genug Zeilen, damit sich unterschiedlich geteilte Stapel
  // nebeneinander ausdruecken lassen - 48 sind rund 2 % Schrittweite.
  const ROW_UNITS = 48;

  function loadLayout() {
    const raw = STORE.readPlayLayout();
    const def = defaultLayout();
    if (!raw || typeof raw !== "object") return def;
    const known = PLAY_COLUMNS.map((c) => c.key);

    // Stapelform lesen - oder aus der alten flachen `order` erzeugen.
    let stacks = Array.isArray(raw.stacks)
      ? raw.stacks.map((s) => (Array.isArray(s) ? s.filter((k) => known.includes(k)) : [])).filter((s) => s.length)
      : (Array.isArray(raw.order) ? raw.order.filter((k) => known.includes(k)).map((k) => [k]) : []);

    // Doppelte Eintraege koennen eine Spalte sonst zweimal rendern.
    const seen = new Set();
    stacks = stacks.map((s) => s.filter((k) => (seen.has(k) ? false : (seen.add(k), true)))).filter((s) => s.length);
    // Liess sich aus dem Gespeicherten gar nichts Brauchbares lesen (leer oder
    // nur unbekannte Schluessel), ist es kaputt - dann die Standardanordnung
    // nehmen, statt aus dem Nichts lauter Einzelspalten zu bauen.
    if (!seen.size) return def;
    // Neu hinzugekommene Spalten (z. B. "resources") anhaengen, statt sie zu
    // verschlucken - eine aeltere Anordnung kennt sie noch nicht.
    for (const k of known) if (!seen.has(k)) stacks.push([k]);

    let hidden = (Array.isArray(raw.hidden) ? raw.hidden : []).filter((k) => known.includes(k));
    if (hidden.length >= known.length) hidden = [];   // niemals alles ausblenden

    // Nur bekannte Schluessel uebernehmen, damit eine alte oder von Hand
    // veraenderte Anordnung keine Geisterspalten ins Raster traegt.
    const pickKnown = (obj, keep) => Object.fromEntries(
      Object.entries(obj || {}).filter(([k, v]) => known.includes(k) && keep(v)));

    return {
      stacks, hidden,
      modes: pickKnown(raw.modes, (v) => v === "fixed" || v === "flex"),
      widths: { ...def.widths, ...pickKnown(raw.widths, (v) => Number.isFinite(Number(v))) },
      rows: pickKnown(raw.rows, (v) => Number.isFinite(Number(v)) && Number(v) > 0),
    };
  }
  // Ueber den Store, damit die Anordnung am Konto haengt und auf jedes Geraet
  // wandert (siehe js/storage.js und js/sync.js).
  const saveLayout = (l) => STORE.savePlayLayout(l);

  // Die flache Reihenfolge (fuer Tabs auf dem Handy und fuer alles, was nur
  // "welche Spalten in welcher Reihenfolge" wissen muss).
  const flatOrder = (layout) => layout.stacks.flat();
  // Nur Stapel, in denen mindestens eine Spalte sichtbar ist - ein Stapel aus
  // lauter ausgeblendeten Spalten darf keine leere Rasterspur hinterlassen.
  const visibleStacks = (layout) =>
    layout.stacks.map((s) => s.filter((k) => !layout.hidden.includes(k))).filter((s) => s.length);

  // Spuren für grid-template-columns aus der Konfiguration bauen. Der Bogen
  // ist immer die flexible Spur, alles andere hat eine feste Breite. Bei einem
  // Stapel gibt die breiteste enthaltene Spalte den Ton an.
  // Ein Stapel ist EINE Rasterspur. Steht auch nur eine seiner Spalten auf
  // "fest", ist die ganze Spur fest (die breiteste feste gibt den Ton an) -
  // zwei verschiedene Breiten uebereinander gibt das Raster nicht her.
  function gridTemplate(layout) {
    return visibleStacks(layout)
      .map((stack) => {
        const fixed = stack.filter((k) => modeOf(layout, k) === "fixed");
        // Fest heisst fest: die Spur behaelt ihre rem-Breite, auch wenn das
        // Fenster schrumpft. Frueher stand hier `minmax(0, Xrem)`, damit nichts
        // ueberlaufen kann - dann war "fest" aber nur eine Obergrenze und die
        // Spalte wurde bei schmalem Fenster doch schmaler. Ueberlaufen kann
        // jetzt stattdessen die Spielflaeche selbst zur Seite scrollen
        // (overflow-x an .play-layout), die Seite bleibt davon unberuehrt.
        if (fixed.length) return `${Math.max(...fixed.map((k) => widthOf(layout, k)))}rem`;
        // Flexibel: gleicher Anteil am freien Platz, aber mit Untergrenze -
        // der Bogen ist die Hauptsache und darf nicht zusammengedrueckt werden.
        const min = Math.max(...stack.map((k) => colDef(k)?.flexMin || 12));
        return `minmax(${min}rem, 1fr)`;
      })
      .join(" ");
  }

  // Zeilenraster des gesamten Gitters. Die Aufteilung innerhalb eines Stapels
  // steckt in den Zeilenbereichen der einzelnen Spalten (siehe stackPlacement).
  const gridRows = () => `repeat(${ROW_UNITS}, minmax(0, 1fr))`;

  // Wie tief der tiefste Stapel ist - so viele Rasterzeilen braucht das Gitter.

  // Wo jede Spalte im Raster sitzt: Spur (= ihr Stapel) und Zeilenbereich.
  // Ein Stapel mit nur einer Spalte spannt alle Zeilen, zwei teilen sie sich.
  // Das ersetzt ein zusaetzliches Wrapper-Element pro Stapel - auf dem Handy
  // wird `.play-layout` ohnehin zu `display:block`, wodurch die Platzierung
  // wirkungslos wird und die bestehende Tab-Logik unveraendert weiterlaeuft.
  function stackPlacement(layout) {
    const map = new Map();
    visibleStacks(layout).forEach((stack, col) => {
      const weights = stack.map((k) => rowWeightOf(layout, k));
      const total = weights.reduce((a, b) => a + b, 0) || 1;
      let acc = 0;
      // Das Ende der vorigen Flaeche ist der Anfang der naechsten. Frueher
      // wurde beides unabhaengig aus `acc` gerundet; wenn dabei ein sehr
      // kleines Gewicht auf dieselbe Rasterzeile fiel, hob das Math.max
      // unten nur das ENDE an, waehrend die naechste Flaeche weiterhin bei
      // der ungehobenen Zeile begann - beide lagen dann eine Zeile
      // uebereinander. Ueber die Anfasser ist das nicht erreichbar (sie
      // klemmen jeden Anteil auf 0,15..0,85), wohl aber ueber eine von Hand
      // veraenderte oder abgeglichene Anordnung: loadLayout laesst in `rows`
      // jede positive Zahl durch.
      // Zugleich darf das Nachschieben den Stapel nicht laenger machen als
      // das Raster: je noch folgender Flaeche bleibt eine Zeile reserviert.
      let letztesEnde = 1;
      stack.forEach((key, i) => {
        const uebrigNachher = stack.length - 1 - i;
        const start = Math.min(
          Math.max(letztesEnde, Math.round((acc / total) * ROW_UNITS) + 1),
          ROW_UNITS - uebrigNachher,
        );
        acc += weights[i];
        // Mindestens eine Rasterzeile hoch, sonst verschwaende eine sehr klein
        // gezogene Flaeche komplett und liesse sich nie wieder aufziehen.
        const end = Math.min(
          Math.max(start + 1, Math.round((acc / total) * ROW_UNITS) + 1),
          ROW_UNITS + 1 - uebrigNachher,
        );
        letztesEnde = end;
        map.set(key, { col: col + 1, start, end });
      });
    });
    return map;
  }

  // Inline-Stil einer Spalte: Rasterplatz plus das Ausblenden.
  function colStyle(layout, key) {
    if (layout.hidden.includes(key)) return "display:none";
    const p = stackPlacement(layout).get(key);
    if (!p) return "display:none";
    return `grid-column:${p.col};grid-row:${p.start} / ${p.end}`;
  }

  // --- Zauber vorbereiten -------------------------------------------------
  //
  // Der Assistent laesst den gesamten Zaubervorrat der Klasse bis Stufe 20
  // waehlen. Welche davon auf der JETZIGEN Stufe zur Verfuegung stehen, ist
  // eine zweite, eigene Entscheidung - und die trifft dieser Dialog.
  //
  // Er zeigt bewusst auch, was NICHT geht und warum: ein Zauber, dessen Grad
  // die Stufe noch nicht hergibt, bleibt sichtbar und traegt "ab Stufe X".
  // Frueher verschwanden solche Zauber wortlos vom Bogen.
  function spellPrepareDialog(character, onDone) {
    const R = window.DND_RULES;
    const d = window.DND_SHEET.derive(character);
    const mods = { intelligence: d.mod("intelligence"), wisdom: d.mod("wisdom"), charisma: d.mod("charisma") };
    const gruppen = R.spellSelection(character, mods);
    if (!gruppen.length) return null;

    // Arbeitskopie: erst beim Sichern wandert sie an den Charakter.
    let bereit = new Set(Array.isArray(character.preparedSpellIds)
      ? character.preparedSpellIds
      : gruppen.flatMap((g) => [...g.bereitTricks, ...g.bereitZauber].map((sp) => sp.slug)));

    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";

    const zaehler = (g) => {
      const tricks = g.tricks.filter((sp) => bereit.has(sp.slug)).length;
      const zauber = g.zauber.filter((sp) => bereit.has(sp.slug) && g.wirkbar(sp)).length;
      const spaeter = g.zauber.filter((sp) => bereit.has(sp.slug) && !g.wirkbar(sp)).length;
      return { tricks, zauber, spaeter };
    };

    function zeile(g, sp) {
      const an = bereit.has(sp.slug);
      const geht = g.wirkbar(sp);
      const z = zaehler(g);
      // Voll heisst voll - aber nur fuer das, was noch dazukommen soll.
      const vollTricks = sp.level === 0 && !an && z.tricks >= g.maxCantrips;
      const vollZauber = sp.level > 0 && geht && !an && g.maxKnown != null && z.zauber >= g.maxKnown;
      const gesperrt = !geht || vollTricks || vollZauber;
      const grund = !geht
        ? `ab Stufe ${R.levelForSpellLevel(g.classSlug, sp.level) ?? "–"}`
        : vollTricks ? "Zaubertricks voll"
        : vollZauber ? "Kontingent voll"
        : "";
      return `<label class="prep-row ${an ? "on" : ""} ${gesperrt && !an ? "locked" : ""}">
          <input type="checkbox" data-prep="${escapeHtml(sp.slug)}" data-cls="${escapeHtml(g.classSlug)}"
                 ${an ? "checked" : ""} ${gesperrt && !an ? "disabled" : ""}/>
          <span class="prep-name">${escapeHtml(sp.name)}</span>
          <span class="prep-lvl hint">${sp.level === 0 ? "Trick" : "Grad " + sp.level}</span>
          ${grund ? `<span class="prep-why hint">${escapeHtml(grund)}</span>` : ""}
        </label>`;
    }

    function gruppeHtml(g) {
      const z = zaehler(g);
      const wort = g.bereitet ? "vorbereitet" : "bekannt";
      const tricksFehler = z.tricks > g.maxCantrips;
      const zauberFehler = g.maxKnown != null && z.zauber > g.maxKnown;
      return `
        <section class="prep-group" data-group="${escapeHtml(g.classSlug)}">
          <h3>${escapeHtml(g.className)} <span class="hint">Stufe ${g.classLevel}</span></h3>
          <p class="prep-caps">
            <span class="${tricksFehler ? "error" : ""}">Zaubertricks <strong>${z.tricks}</strong> / ${g.maxCantrips}</span> ·
            <span class="${zauberFehler ? "error" : ""}">${wort} <strong>${z.zauber}</strong> / ${g.maxKnown == null ? "–" : g.maxKnown}</span> ·
            <span class="hint">höchster Grad jetzt: ${g.maxSpellLevel || "–"}</span>
          </p>
          ${g.maxVorrat != null ? `<p class="hint">Dein Zauberbuch fasst auf dieser Stufe ${g.maxVorrat} Zauber.</p>` : ""}
          <p class="hint">Aus deinem Vorrat von ${g.pool.length} ${g.pool.length === 1 ? "Zauber" : "Zaubern"}.
            ${g.nochNicht.length ? `${g.nochNicht.length} davon ${g.nochNicht.length === 1 ? "ist" : "sind"} für höhere Stufen vorgemerkt und hier gesperrt.` : ""}
            ${z.spaeter ? `<span class="warn">${z.spaeter} angehakte ${z.spaeter === 1 ? "Zauber liegt" : "Zauber liegen"} über deinem jetzigen Grad – beim Absteigen stehengeblieben.</span>` : ""}</p>
          ${(g.extra || []).length ? `<p class="hint prep-extra">Dauerhaft dabei, ohne Vorbereitung und ohne gegen die Zahlen oben zu zählen:
            <strong>${g.extra.map((sp) => escapeHtml(sp.name)).join(", ")}</strong>
            – aus fremden Listen (${g.grants.map((x) => escapeHtml(x.quelle)).filter((v, i, a) => a.indexOf(v) === i).join(", ")}).</p>` : ""}
          ${g.pool.length ? `<div class="prep-list">${g.pool.map((sp) => zeile(g, sp)).join("")}</div>`
            : '<p class="hint">Für diese Klasse ist noch kein Zauber im Vorrat. Im Assistenten unter „Zauber" auswählen.</p>'}
          <div class="cta-row">
            <button type="button" class="button secondary" data-suggest="${escapeHtml(g.classSlug)}">Vorschlag einsetzen</button>
            <button type="button" class="button secondary" data-clear="${escapeHtml(g.classSlug)}">Alle abwählen</button>
          </div>
        </section>`;
    }

    function paint() {
      overlay.innerHTML = `
        <div class="modal prep-modal" role="dialog" aria-modal="true" aria-label="Zauber vorbereiten">
          <div class="modal-head">
            <h2 class="ornate">Zauber vorbereiten</h2>
            <button type="button" class="link-button" id="prep-close">schließen</button>
          </div>
          <p class="hint">Dein Vorrat steht fest – hier entscheidest du, was davon auf dieser Stufe
            zur Verfügung steht. Nur das Vorbereitete landet auf dem Charakterbogen.</p>
          ${gruppen.map(gruppeHtml).join('<div class="vine-divider" aria-hidden="true"></div>')}
          <div class="cta-row modal-foot">
            <button type="button" class="button" id="prep-save">Übernehmen</button>
            <button type="button" class="button secondary" id="prep-cancel">Abbrechen</button>
          </div>
        </div>`;
      wire();
    }

    function wire() {
      overlay.querySelectorAll("[data-prep]").forEach((cb) => cb.addEventListener("change", () => {
        const slug = cb.dataset.prep;
        if (cb.checked) bereit.add(slug); else bereit.delete(slug);
        paint();
      }));
      overlay.querySelectorAll("[data-suggest]").forEach((b) => b.addEventListener("click", () => {
        const g = gruppen.find((x) => x.classSlug === b.dataset.suggest);
        for (const sp of g.pool) bereit.delete(sp.slug);
        const vorschlag = R.suggestPrepared({ ...character, classes: [{ classSlug: g.classSlug, subclass: "", level: g.classLevel }] }, mods);
        for (const slug of vorschlag) bereit.add(slug);
        paint();
      }));
      overlay.querySelectorAll("[data-clear]").forEach((b) => b.addEventListener("click", () => {
        const g = gruppen.find((x) => x.classSlug === b.dataset.clear);
        for (const sp of g.pool) bereit.delete(sp.slug);
        paint();
      }));
      const zu = () => { overlay.remove(); };
      overlay.querySelector("#prep-close").addEventListener("click", zu);
      overlay.querySelector("#prep-cancel").addEventListener("click", zu);
      overlay.querySelector("#prep-save").addEventListener("click", () => {
        character.preparedSpellIds = [...bereit];
        STORE.upsert(CKEY, character);
        overlay.remove();
        if (onDone) onDone();
      });
    }

    paint();
    document.body.appendChild(overlay);
    return overlay;
  }

  // Der Zauberblock auf der Charakterseite. Er beantwortet die drei Fragen,
  // die man nach einem Stufenwechsel hat: Was habe ich im Vorrat? Was davon
  // gilt gerade? Und warum nicht mehr?
  function spellBlockHtml(character) {
    const st = spellStatus(character);
    if (!st) return "";
    const zeilen = st.gruppen.map((g) => {
      const wort = g.bereitet ? "vorbereitet" : "bekannt";
      const tricks = g.bereitTricks.length, zauber = g.bereitZauber.length;
      const probleme = [];
      if (g.zuVieleTricks) probleme.push(`${g.zuVieleTricks} ${g.zuVieleTricks === 1 ? "Zaubertrick zu viel" : "Zaubertricks zu viel"}`);
      if (g.zuVieleZauber) probleme.push(`${g.zuVieleZauber} ${g.zuVieleZauber === 1 ? "Zauber zu viel" : "Zauber zu viel"}`);
      if (g.ueberGrad.length) probleme.push(`${g.ueberGrad.length} über dem jetzigen Grad`);
      const frei = [];
      if (g.freieTricks > 0) frei.push(`${g.freieTricks} ${g.freieTricks === 1 ? "Zaubertrick" : "Zaubertricks"} frei`);
      if (g.freieZauber != null && g.freieZauber > 0) frei.push(`${g.freieZauber} ${g.freieZauber === 1 ? "Platz" : "Plätze"} frei`);
      return `<li>
          <strong>${escapeHtml(g.className)}</strong> <span class="hint">Stufe ${g.classLevel}</span><br>
          <span class="hint">Vorrat ${g.pool.length} · Zaubertricks ${tricks}/${g.maxCantrips} · ${escapeHtml(wort)} ${zauber}/${g.maxKnown == null ? "–" : g.maxKnown} · höchster Grad ${g.maxSpellLevel || "–"}</span>
          ${g.nochNicht.length ? `<br><span class="hint">${g.nochNicht.length} aus dem Vorrat ${g.nochNicht.length === 1 ? "ist" : "sind"} für höhere Stufen vorgemerkt</span>` : ""}
          ${probleme.length ? `<br><span class="error">${escapeHtml(probleme.join(" · "))}</span>` : ""}
          ${frei.length ? `<br><span class="warn">${escapeHtml(frei.join(" · "))}${probleme.length ? " – bitte neu vorbereiten" : ""}</span>` : ""}
        </li>`;
    }).join("");
    return `<div class="spell-summary">
        <div class="detail-header"><h2 class="ornate">Zauber</h2>
          <button type="button" class="button secondary" id="prep-open">✦ Zauber vorbereiten</button></div>
        <p class="hint">Im Assistenten wählst du Stufe für Stufe. Was davon auf dieser
          Stufe zur Verfügung steht – und damit auf dem Bogen landet – entscheidest du hier.</p>
        <ul class="spell-summary-list">${zeilen}</ul>
        ${st.gesetzt ? "" : '<p class="hint">Noch nichts eigens vorbereitet – es gilt automatisch alles Wirkbare aus dem Vorrat.</p>'}
      </div>`;
  }

  // Dieselbe Auskunft, nur knapp - im Spielen-Bildschirm ist der Platz eng.
  function playSpellLine(character) {
    const st = spellStatus(character);
    if (!st) return "";
    const teile = st.gruppen.map((g) => {
      const probleme = (g.zuVieleTricks || g.zuVieleZauber || g.ueberGrad.length);
      const frei = g.freieTricks + (g.freieZauber || 0);
      return `<span class="${probleme ? "error" : frei ? "warn" : "hint"}">${escapeHtml(g.className)}
        ${g.bereitTricks.length}/${g.maxCantrips} Tricks · ${g.bereitZauber.length}/${g.maxKnown == null ? "–" : g.maxKnown}
        ${escapeHtml(g.bereitet ? "vorb." : "bek.")}${(g.extra || []).length ? ` · +${g.extra.length} dauerhaft dabei` : ""}${probleme ? " – zu viel" : frei ? " – frei" : ""}</span>`;
    }).join(" · ");
    return `<p class="spell-prep-line">${teile}
      <button type="button" class="link-button" id="play-prep">Zauber vorbereiten</button></p>`;
  }

  // Eine Zeile Klartext fuer die Charakterseite und den Spielen-Bildschirm:
  // wie viel vom Vorrat gerade gilt, und woran es gegebenenfalls klemmt.
  function spellStatus(character) {
    const R = window.DND_RULES;
    const d = window.DND_SHEET.derive(character);
    const gruppen = R.spellSelection(character, {
      intelligence: d.mod("intelligence"), wisdom: d.mod("wisdom"), charisma: d.mod("charisma"),
    });
    if (!gruppen.length) return null;
    const offen = gruppen.some((g) => g.zuVieleTricks || g.zuVieleZauber || g.ueberGrad.length
      || g.freieTricks > 0 || (g.freieZauber != null && g.freieZauber > 0));
    return { gruppen, offen, gesetzt: Array.isArray(character.preparedSpellIds) };
  }

  // --- Stufenaufstieg ----------------------------------------------------
  // Führt genau durch die Entscheidungen, die auf der NEUEN Stufe anfallen:
  // Klasse, Trefferpunkte, ggf. Attributssteigerung, Unterklasse und neue
  // Zauber. Schreibt in `classes[]` plus die Spiegelfelder, bleibt also mit
  // dem bestehenden Datenmodell kompatibel.
  function levelUpDialog(character, onDone) {
    const R = window.DND_RULES, D = window.DND_DATA;
    const entries = R.classEntries(character).map((e) => ({ ...e }));
    const before = window.DND_SHEET.derive(character);
    if (before.level >= 20) return;

    const state = {
      classSlug: entries[0]?.classSlug || character.className,
      hpMode: "average",
      hpRoll: null,
      asi: {},
      asiMode: "single",
      // Der Talent-Waehler arbeitet auf einem Objekt mit `featChoices`. Statt
      // ihm den halbfertigen Charakter zu geben, bekommt er diese Huelle -
      // uebernommen wird erst beim Bestaetigen.
      featBox: { featChoices: {} },
      subclass: "",
      spells: [],
      // Merkmalswahlen, die erst auf der NEUEN Stufe aufgehen (Kampfstil,
      // Metamagie, Anrufungen ...). Uebernommen wird beim Bestaetigen.
      featureChoices: {},
    };
    const FP = window.DND_FEATPICK;
    const featDraft = () => state.featBox;
    const featCtx = () => FP.context(character);

    // Der Entwurf des Charakters NACH dem Aufstieg - daraus leiten sich alle
    // Folgefragen ab (ASI fällig? Unterklasse erreicht? mehr Zauber?).
    function projected() {
      const next = entries.map((e) => ({ ...e }));
      const hit = next.find((e) => e.classSlug === state.classSlug);
      if (hit) hit.level += 1;
      else next.push({ classSlug: state.classSlug, subclass: "", level: 1 });
      return next;
    }
    const classLevelAfter = () => projected().find((e) => e.classSlug === state.classSlug).level;

    // Welche Merkmalswahlen mit dem Aufstieg dazukommen. Vergleich der Wahlen
    // VOR und NACH dem Aufstieg.
    //
    // Getrennt gehalten, und zwar aus einem Grund: NEU aufgegangene Wahlen
    // sind Pflicht (ohne Kampfstil kein Kaempfer der Stufe 1), aber eine
    // Wahl, die schon vorher offen stand - etwa bei einem aelteren
    // Charakter, der vor dieser Funktion angelegt wurde - darf den Aufstieg
    // nicht blockieren. Sie wird angeboten, mehr nicht.
    const CP = () => window.DND_CHOICEPICK;
    function alleWahlen() {
      if (!CP()) return { neu: [], alt: [] };
      const nachher = { ...character, classes: projected(),
        featureChoices: { ...(character.featureChoices || {}), ...state.featureChoices } };
      const vorherKeys = new Set(CP().slotsFor({ ...character, classes: entries }).map((x) => x.key));
      const alle = CP().slotsFor(nachher);
      return {
        neu: alle.filter((x) => !vorherKeys.has(x.key)),
        alt: alle.filter((x) => vorherKeys.has(x.key) && x.offen > 0),
      };
    }
    const neueWahlen = () => alleWahlen().neu;
    const wahlSlots = () => { const a = alleWahlen(); return [...a.neu, ...a.alt]; };
    const hitDie = () => R.hitDieFor(state.classSlug);
    const conMod = () => before.mod("constitution");
    const hpGain = () => {
      const base = state.hpMode === "roll" && state.hpRoll ? state.hpRoll : Math.floor(hitDie() / 2) + 1;
      return Math.max(1, base + conMod());
    };
    const asiDue = () => R.asiLevelsFor(state.classSlug).includes(classLevelAfter());
    const asiKey = () => `${state.classSlug}:${classLevelAfter()}`;
    // Was an Zuschlaegen je Stufe dazukommt - dieselbe Rechnung wie in
    // apply(), damit die Anzeige nicht weniger verspricht, als der Aufstieg
    // dann gibt. "Robust" (+2 je Charakterstufe), Zwergenzaehigkeit (+1) und
    // Drachenzaehigkeit (+1 je Zaubererstufe).
    // Der Charakter, wie er nach dem Aufstieg dasteht - mit Steigerung oder
    // Talent dieser Stufe.
    const nachherCharakter = () => {
      const next = projected();
      if (state.subclass) {
        const hit = next.find((e) => e.classSlug === state.classSlug);
        if (hit) hit.subclass = state.subclass;
      }
      const nachher = { ...character, classes: next };
      if (asiDue() && state.asiMode === "feat") {
        nachher.featChoices = { ...(character.featChoices || {}), [asiKey()]: state.featBox.featChoices[asiKey()] };
      } else if (asiDue()) {
        nachher.asiChoices = { ...(character.asiChoices || {}), [asiKey()]: state.asi };
      }
      return nachher;
    };
    const extraDelta = () => {
      const nachher = nachherCharakter();
      return R.extraHpFor(nachher, nachher.classes) - R.extraHpFor(character, entries);
    };
    // Steigt der Konstitutionsmodifikator (Steigerung, "Zäh",
    // "Widerstandsfähig", Primaler Champion), steigt das Maximum RUECKWIRKEND
    // um die Differenz je Stufe. Bisher zaehlte nur der alte Modifikator fuer
    // die neue Stufe - es fehlte 1 TP je Stufe.
    const konDelta = (nachher) => {
      const d = window.DND_SHEET.derive(nachher);
      return (d.mod("constitution") - conMod()) * d.level;
    };
    const hpTotalGain = () => hpGain() + extraDelta() + konDelta(nachherCharakter());
    const subclassDue = () => {
      const cls = D.classes.find((c) => c.slug === state.classSlug);
      if (!(cls?.subclasses || []).length) return false;
      const need = R.rulesFor(state.classSlug)?.subclassLevel || 3;
      const cur = entries.find((e) => e.classSlug === state.classSlug);
      return classLevelAfter() >= need && !(cur?.subclass);
    };
    // Was der Aufstieg an der Zauberauswahl aendert. Bewusst als
    // Vorher/Nachher, denn genau das ist die Frage, die man beim Aufsteigen
    // hat: wie viel darf ich jetzt mehr, und reicht der Grad fuer die Zauber,
    // die ich mir vorgemerkt habe?
    // Die Unterklasse der aufsteigenden Klasse - sie kann das Zauberwirken
    // mitbringen (Orden der ruchlosen Seele).
    const unterklasseJetzt = () => (entries.find((e) => e.classSlug === state.classSlug)?.subclass) || "";
    function spellDelta() {
      const lv = classLevelAfter();
      const uk = unterklasseJetzt();
      const kontext = R.casterKontext(state.classSlug, uk, lv);
      const caster = kontext.caster || R.rulesFor(state.classSlug)?.caster;
      if (!caster) return null;
      const vor = Math.max(1, lv - 1);
      const abilityMod = before.mod(caster.ability);
      const neuIstErsteStufe = lv === 1;
      return {
        wort: caster.prepares ? "vorbereitet" : "bekannt",
        tricksVor: neuIstErsteStufe ? 0 : R.cantripsFor(state.classSlug, vor, uk) || 0,
        tricksNach: R.cantripsFor(state.classSlug, lv, uk) || 0,
        zauberVor: neuIstErsteStufe ? 0 : R.spellsKnownFor(state.classSlug, vor, abilityMod, uk),
        zauberNach: R.spellsKnownFor(state.classSlug, lv, abilityMod, uk),
        gradVor: neuIstErsteStufe ? 0 : R.maxSpellLevelFor(state.classSlug, vor, uk),
        gradNach: R.maxSpellLevelFor(state.classSlug, lv, uk),
      };
    }

    // Was GENAU auf dieser Klassenstufe dazukommt - dieselbe Rechnung wie
    // im Assistenten, damit Erstellung und Aufstieg nicht auseinanderlaufen.
    function gewinnJetzt() {
      const lv = classLevelAfter();
      const uk = unterklasseJetzt();
      const kontext = R.casterKontext(state.classSlug, uk, lv);
      const caster = kontext.caster || R.rulesFor(state.classSlug)?.caster;
      if (!caster) return null;
      return R.spellGainFor(state.classSlug, lv, uk);
    }
    const gewaehltTricks = () => state.spells.filter((sl) => R.spellGradeOf(sl) === 0).length;
    // Auf welcher Stufe ein Zauber schon gewaehlt wurde - fuer den Hinweis
    // am ausgegrauten Eintrag.
    function frueherGewaehlt() {
      const karte = new Map();
      for (const [key, liste] of Object.entries(character.spellPicks || {})) {
        const [cs, lvl] = key.split(":");
        if (cs !== state.classSlug) continue;
        for (const slug of liste) karte.set(slug, Number(lvl));
      }
      return karte;
    }
    // Ein Kasten je Grad, wie im Assistenten: Zaubertricks nur, wenn hier
    // welche dazukommen, dann Grad 1 bis zum hoechsten wirkbaren.
    function zauberKasten(g) {
      const uk = unterklasseJetzt();
      const erweitert = R.expandedSpellSlugs(character, state.classSlug);
      const listenSlug = R.spellListFor(state.classSlug, uk);
      const gehoert = (sp) => (sp.classes || []).includes(listenSlug)
        || (sp.classes || []).includes(state.classSlug) || erweitert.has(sp.slug);
      const frueher = frueherGewaehlt();
      const imVorrat = new Set(character.knownSpellIds || []);
      const tricks = gewaehltTricks();
      const zauber = state.spells.length - tricks;
      const trickVoll = g.tricks > 0 && tricks >= g.tricks;
      const zauberVoll = g.zauber != null && zauber >= g.zauber;
      const grade = [];
      if (g.tricks > 0) grade.push(0);
      for (let i = 1; i <= g.maxGrad; i++) grade.push(i);
      return grade.map((grad) => ({
        grad,
        voll: grad === 0 ? trickVoll : zauberVoll,
        frueher, imVorrat,
        liste: D.spells.filter((sp) => sp.level === grad && gehoert(sp))
          .sort((a, b) => a.name.localeCompare(b.name, "de")),
      }));
    }
    // Was noch fehlt, als ganzer Satz - genau so steht er in der Fehlerzeile.
    function zauberOffen() {
      const g = gewinnJetzt();
      if (!g) return null;
      const tricks = gewaehltTricks();
      const zauber = state.spells.length - tricks;
      if (g.tricks > 0 && tricks < g.tricks) {
        const fehlt = g.tricks - tricks;
        return fehlt === 1 ? "Bitte wähle noch einen Zaubertrick." : `Bitte wähle noch ${fehlt} Zaubertricks.`;
      }
      if (g.zauber != null && zauber < g.zauber) {
        const fehlt = g.zauber - zauber;
        return fehlt === 1 ? "Bitte wähle noch einen Zauber." : `Bitte wähle noch ${fehlt} Zauber.`;
      }
      return null;
    }

    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    document.body.appendChild(overlay);
    const close = () => { overlay.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);

    function render() {
      const scores = before.scores;
      // Wie im Assistenten: nicht nur der jetzige Wert, sondern auch, was
      // daraus wird. "Stärke (18)" allein liest sich, als bliebe es bei 18.
      const asiZeile = (a, plus) => scores[a.key] >= 20
        ? `${a.de} (${scores[a.key]} – bereits 20)`
        : `${a.de} (${scores[a.key]} → ${Math.min(20, scores[a.key] + plus)})`;
      const candidates = D.classes
        .map((c) => ({ cls: c, elig: R.multiclassEligibility(character, scores, c.slug) }))
        .filter((x) => x.elig.ok);
      const own = entries.map((e) => ({
        slug: e.classSlug,
        name: D.classes.find((c) => c.slug === e.classSlug)?.name || e.classSlug,
        level: e.level,
      }));
      const gewinn = gewinnJetzt();
      // Nur ein Schirm je Stufe: hier steht, was DIESE Stufe bringt.
      const zeigeZauber = !!gewinn && (gewinn.tricks > 0 || gewinn.zauber == null || gewinn.zauber > 0);
      const kasten = zeigeZauber ? zauberKasten(gewinn) : [];

      overlay.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true" aria-label="Stufenaufstieg">
          <div class="modal-head">
            <h2 class="ornate">Stufenaufstieg auf ${before.level + 1}</h2>
            <button type="button" class="link-button" id="lu-close">schließen</button>
          </div>

          <h3>1. Welche Klasse steigt auf?</h3>
          <div class="lu-classes">
            ${own.map((o) => `<label class="lu-choice">
                <input type="radio" name="lu-class" value="${escapeHtml(o.slug)}" ${state.classSlug === o.slug ? "checked" : ""}/>
                ${escapeHtml(o.name)} <span class="hint">Stufe ${o.level} → ${o.level + 1}</span>
              </label>`).join("")}
            ${candidates.length ? `<details class="lu-multi">
              <summary>Neue Klasse beginnen (Multiklassen)</summary>
              ${candidates.map((c) => `<label class="lu-choice">
                  <input type="radio" name="lu-class" value="${escapeHtml(c.cls.slug)}" ${state.classSlug === c.cls.slug ? "checked" : ""}/>
                  ${escapeHtml(c.cls.name)} <span class="hint">neu, Stufe 1</span>
                </label>`).join("")}
            </details>` : ""}
          </div>

          <h3>2. Trefferpunkte</h3>
          <div class="lu-hp">
            <label class="lu-choice"><input type="radio" name="lu-hp" value="average" ${state.hpMode === "average" ? "checked" : ""}/>
              Mittelwert nehmen <span class="hint">${Math.floor(hitDie() / 2) + 1} + ${conMod()} KON</span></label>
            <label class="lu-choice"><input type="radio" name="lu-hp" value="roll" ${state.hpMode === "roll" ? "checked" : ""}/>
              Würfeln <span class="hint">1W${hitDie()} + ${conMod()} KON</span></label>
            ${state.hpMode === "roll" ? `<div class="lu-roll">
                <button type="button" class="button secondary" id="lu-roll">🎲 W${hitDie()} werfen</button>
                ${state.hpRoll ? `<strong>${state.hpRoll}</strong> gewürfelt` : '<span class="hint">noch nicht gewürfelt</span>'}
              </div>` : ""}
            <p class="hint">Ergebnis: <strong>+${hpTotalGain()} TP</strong> (neues Maximum ${character.hp.max + hpTotalGain()})</p>
          </div>

          ${asiDue() ? `<h3>3. Attributssteigerung oder Talent</h3>
            <div class="lu-asi">
              <div class="asi-mode-row">
                <label><input type="radio" name="lu-asi-mode" value="single" ${state.asiMode === "single" ? "checked" : ""}/> +2 auf ein Attribut</label>
                <label><input type="radio" name="lu-asi-mode" value="double" ${state.asiMode === "double" ? "checked" : ""}/> +1 auf zwei Attribute</label>
                <label><input type="radio" name="lu-asi-mode" value="feat" ${state.asiMode === "feat" ? "checked" : ""}/> stattdessen ein Talent</label>
              </div>
              ${state.asiMode === "feat" ? FP.html(asiKey(), featDraft(), featCtx()) : ""}
              ${state.asiMode === "single" ? `
                <select id="lu-asi-single">
                  <option value="">– wählen –</option>
                  ${R.ABILITIES.map((a) => `<option value="${a.key}" ${state.asi[a.key] === 2 ? "selected" : ""} ${scores[a.key] >= 20 ? "disabled" : ""}>${escapeHtml(asiZeile(a, 2))}</option>`).join("")}
                </select>` : ""}
              ${state.asiMode === "double" ? `
                <div class="asi-double-row">
                  ${R.ABILITIES.map((a) => `<label class="checkbox-row"><input type="checkbox" data-lu-asi="${a.key}" ${state.asi[a.key] === 1 ? "checked" : ""} ${scores[a.key] >= 20 ? "disabled" : ""}/> ${escapeHtml(asiZeile(a, 1))}</label>`).join("")}
                </div>` : ""}
            </div>` : ""}

          ${subclassDue() ? `<h3>${asiDue() ? 4 : 3}. Unterklasse</h3>
            <select id="lu-subclass">
              <option value="">– wählen –</option>
              ${(D.classes.find((c) => c.slug === state.classSlug)?.subclasses || []).map((s) =>
                `<option value="${escapeHtml(s.slug)}" ${state.subclass === s.slug ? "selected" : ""}>${escapeHtml(s.name)}</option>`).join("")}
            </select>` : ""}

          ${(() => {
            const sd = spellDelta();
            if (!sd) return "";
            const zeile = (label, a, b) => {
              const anders = String(a) !== String(b);
              return `<li>${escapeHtml(label)}: <strong>${a}</strong>${anders ? ` → <strong class="warn">${b}</strong>` : ' <span class="hint">(unverändert)</span>'}</li>`;
            };
            return `<h3>Zauberauswahl auf der neuen Stufe</h3>
              <ul class="lu-spelldelta">
                ${zeile("Zaubertricks", sd.tricksVor, sd.tricksNach)}
                ${zeile(sd.wort === "vorbereitet" ? "Vorbereitete Zauber" : "Bekannte Zauber", sd.zauberVor ?? "–", sd.zauberNach ?? "–")}
                ${zeile("Höchster Zaubergrad", sd.gradVor || "–", sd.gradNach || "–")}
              </ul>
              <p class="hint">Was auf dieser Stufe dazukommt, wählst du gleich hier. Direkt nach dem
                Übernehmen kannst du aus dem Vorrat auswählen, was zur Verfügung stehen soll.</p>`;
          })()}

          ${(() => {
            const { neu, alt } = alleWahlen();
            const wahlen = [...neu, ...alt];
            if (!wahlen.length) return "";
            const istNeu = new Set(neu.map((x) => x.key));
            return `<h3>Wahlen${alt.length ? "" : " auf dieser Stufe"}</h3>
              ${alt.length ? '<p class="hint">Was noch offen war, kannst du hier gleich mit erledigen – nötig ist nur, was mit dieser Stufe neu dazukommt.</p>' : ""}
              ${wahlen.map((slot) => `<div class="kit-group">
                <div class="kit-label">${escapeHtml(slot.merkmal)}
                  <span class="hint">${slot.gewaehlt.length}/${slot.anzahl}${istNeu.has(slot.key) ? "" : ` · noch offen von Stufe ${slot.level}`}</span></div>
                ${slot.hinweis ? `<p class="hint">${escapeHtml(slot.hinweis)}</p>` : ""}
                <div class="kit-options">
                  ${slot.optionen.map((name) => {
                    const an = slot.gewaehlt.includes(name);
                    const voll = !an && slot.gewaehlt.length >= slot.anzahl;
                    return `<label class="kit-opt${an ? " active" : ""}" title="${escapeHtml(slot.beschreibungen[name] || "")}">
                      <input type="checkbox" data-lu-merkmal="${escapeHtml(slot.key)}" value="${escapeHtml(name)}"
                        ${an ? "checked" : ""} ${voll ? "disabled" : ""}/>
                      <span>${escapeHtml(name)}</span></label>`;
                  }).join("")}
                </div>
              </div>`).join("")}`;
          })()}

          ${zeigeZauber ? `<h3>Neue Zauber auf dieser Stufe</h3>
            <p class="hint spell-budget">${gewinn.tricks > 0
              ? `<span>Zaubertricks <strong>${gewaehltTricks()}</strong> / ${gewinn.tricks}</span> · ` : ""}${gewinn.zauber == null
              ? `<span>Zauber <strong>${state.spells.length - gewaehltTricks()}</strong> – aus der ganzen Klassenliste, ohne Obergrenze</span>`
              : `<span>Zauber <strong>${state.spells.length - gewaehltTricks()}</strong> / ${gewinn.zauber}</span>`}</p>
            <div class="spell-boxes">
              ${kasten.map((k) => `
                <section class="spell-box" data-grad="${k.grad}">
                  <h4>${k.grad === 0 ? "Zaubertricks" : `Grad ${k.grad}`}
                    <span class="spell-box-count">gewählt: ${state.spells.filter((sl) => R.spellGradeOf(sl) === k.grad).length}</span></h4>
                  ${k.liste.length ? `<ul class="spell-box-list">
                    ${k.liste.map((sp) => {
                      const an = state.spells.includes(sp.slug);
                      const stufe = k.frueher.get(sp.slug);
                      const schon = !an && stufe == null && k.imVorrat.has(sp.slug);
                      const gesperrt = !an && (stufe != null || schon || k.voll);
                      const grund = stufe != null ? `schon auf Stufe ${stufe} gewählt`
                        : schon ? "schon im Vorrat"
                        : k.voll ? "die Zahl dieser Stufe ist voll"
                        : "";
                      return `<li class="spell-row${an ? " on" : ""}${gesperrt ? " locked" : ""}">
                        <label>
                          <input type="checkbox" data-lu-spell="${escapeHtml(sp.slug)}"
                                 ${an ? "checked" : ""} ${gesperrt ? "disabled" : ""}/>
                          <span class="spell-row-name">${escapeHtml(sp.name)}</span>
                        </label>
                        ${grund ? `<span class="spell-row-why hint">${escapeHtml(grund)}</span>` : ""}
                      </li>`;
                    }).join("")}
                  </ul>` : '<p class="hint">Für diesen Grad führt die Klasse keinen Zauber.</p>'}
                </section>`).join("")}
            </div>` : ""}

          <p id="lu-err" class="error"></p>
          <div class="modal-nav">
            <button type="button" class="button secondary" id="lu-cancel">Abbrechen</button>
            <button type="button" class="button" id="lu-apply">✓ Stufe ${before.level + 1} übernehmen</button>
          </div>
        </div>`;

      const $ = (sel) => overlay.querySelector(sel);
      overlay.querySelectorAll('[name="lu-class"]').forEach((r) => r.addEventListener("change", (e) => {
        state.classSlug = e.target.value;
        state.asi = {}; state.featBox = { featChoices: {} };
        state.subclass = ""; state.spells = []; state.hpRoll = null;
        render();
      }));
      overlay.querySelectorAll('[name="lu-hp"]').forEach((r) => r.addEventListener("change", (e) => {
        state.hpMode = e.target.value; render();
      }));
      const rollBtn = $("#lu-roll");
      if (rollBtn) rollBtn.addEventListener("click", () => { state.hpRoll = rollDie(hitDie()); render(); });
      overlay.querySelectorAll('[name="lu-asi-mode"]').forEach((r) => r.addEventListener("change", (e) => {
        state.asiMode = e.target.value;
        state.asi = {}; state.featBox = { featChoices: {} };
        render();
      }));
      if (asiDue() && state.asiMode === "feat") FP.wire(overlay, asiKey(), state.featBox, render);
      const single = $("#lu-asi-single");
      if (single) single.addEventListener("change", (e) => {
        state.asi = e.target.value ? { [e.target.value]: 2 } : {}; render();
      });
      overlay.querySelectorAll("[data-lu-asi]").forEach((c) => c.addEventListener("change", () => {
        const picked = Array.from(overlay.querySelectorAll("[data-lu-asi]:checked")).map((el) => el.dataset.luAsi).slice(0, 2);
        state.asi = {};
        picked.forEach((k) => { state.asi[k] = 1; });
        render();
      }));
      const sub = $("#lu-subclass");
      if (sub) sub.addEventListener("change", (e) => { state.subclass = e.target.value; });
      overlay.querySelectorAll("[data-lu-merkmal]").forEach((c) => c.addEventListener("change", () => {
        const key = c.dataset.luMerkmal;
        const slot = wahlSlots().find((x) => x.key === key);
        if (!slot) return;
        const liste = slot.gewaehlt.filter((n) => n !== c.value);
        if (c.checked && liste.length < slot.anzahl) liste.push(c.value);
        state.featureChoices = { ...state.featureChoices, [key]: liste };
        render();
      }));
      overlay.querySelectorAll("[data-lu-spell]").forEach((c) => c.addEventListener("change", () => {
        state.spells = Array.from(overlay.querySelectorAll("[data-lu-spell]:checked")).map((el) => el.dataset.luSpell);
        render();
      }));
      $("#lu-close").addEventListener("click", close);
      $("#lu-cancel").addEventListener("click", close);
      $("#lu-apply").addEventListener("click", apply);
    }

    function apply() {
      const err = overlay.querySelector("#lu-err");
      if (state.hpMode === "roll" && !state.hpRoll) { err.textContent = "Bitte würfle zuerst die Trefferpunkte aus."; return; }
      if (asiDue() && state.asiMode === "feat") {
        const fehlt = FP.problem(asiKey(), state.featBox);
        if (fehlt) { err.textContent = fehlt; return; }
      } else {
        if (asiDue() && Object.keys(state.asi).length === 0) { err.textContent = "Bitte verteile deine Attributssteigerung."; return; }
        if (asiDue() && state.asiMode === "double" && Object.keys(state.asi).length !== 2) { err.textContent = "Bitte wähle genau zwei Attribute."; return; }
      }
      if (subclassDue() && !state.subclass) { err.textContent = "Bitte wähle eine Unterklasse."; return; }
      const offeneWahl = neueWahlen().find((x) => x.gewaehlt.length < x.anzahl);
      if (offeneWahl) { err.textContent = `Bitte wähle noch ${offeneWahl.anzahl - offeneWahl.gewaehlt.length}× ${offeneWahl.merkmal}.`; return; }
      // Zuletzt die Zauber: nichts halb Gewähltes übernehmen.
      const offeneZauber = zauberOffen();
      if (offeneZauber) { err.textContent = offeneZauber; return; }

      // Der Stand VOR dem Aufstieg, noch unveraendert: daraus wird unten die
      // Differenz der Zuschlaege gerechnet. `character` wird gleich
      // ueberschrieben, die flache Kopie genuegt - die Mutationen ersetzen
      // die Objekte, sie aendern sie nicht an Ort und Stelle.
      const vorher = { ...character };
      const extraVor = R.extraHpFor(vorher, entries);

      const next = projected();
      if (state.subclass) {
        const hit = next.find((e) => e.classSlug === state.classSlug);
        if (hit) hit.subclass = state.subclass;
      }
      character.classes = next;
      // Spiegelfelder für Abwärtskompatibilität mitschreiben (erste Klasse,
      // Gesamtstufe) - genau wie der Assistent es beim Speichern tut.
      character.className = next[0].classSlug;
      character.subclass = next[0].subclass || "";
      character.targetLevel = next.reduce((s, e) => s + e.level, 0);
      if (Object.keys(state.featureChoices).length) {
        character.featureChoices = { ...(character.featureChoices || {}), ...state.featureChoices };
      }

      if (asiDue()) {
        // Entweder Attributspunkte oder Talent - nie beides an einem Slot.
        if (state.asiMode === "feat") {
          character.featChoices = { ...(character.featChoices || {}), [asiKey()]: state.featBox.featChoices[asiKey()] };
          const asi = { ...(character.asiChoices || {}) };
          delete asi[asiKey()];
          character.asiChoices = asi;
        } else {
          character.asiChoices = { ...(character.asiChoices || {}), [asiKey()]: state.asi };
          const feats = { ...(character.featChoices || {}) };
          delete feats[asiKey()];
          character.featChoices = feats;
        }
      }
      if (state.spells.length) {
        // Unter der Klassenstufe buchen, nicht in einen Topf: nur so weiss
        // ein spaeterer Schirm, was schon auf einer frueheren Stufe gewaehlt
        // wurde. `knownSpellIds` bleibt die Vereinigung.
        R.migrateSpellPicks(character, entries);
        R.setSpellPicks(character, state.classSlug, classLevelAfter(),
          [...R.spellPicksOf(character, state.classSlug, classLevelAfter()), ...state.spells]);
      }
      // Neu erlernte Zauber gehoeren erst einmal in den Vorrat. Ob sie auch
      // gleich zur Verfuegung stehen, entscheidet der Vorbereiten-Dialog
      // unten - vorbelegt sind sie, damit niemand sie zweimal anhaken muss.
      if (state.spells.length && Array.isArray(character.preparedSpellIds)) {
        character.preparedSpellIds = [...new Set([...character.preparedSpellIds, ...state.spells])];
      }
      // Alles, was je Stufe obendraufkommt, waechst mit: "Robust" (+2 je
      // Charakterstufe), Zwergenzaehigkeit (+1 je Charakterstufe) und
      // Drachenzaehigkeit (+1 je Zaubererstufe). Gerechnet als Differenz der
      // Zuschlaege vor und nach dem Aufstieg - damit deckt derselbe Ausdruck
      // auch den rueckwirkenden Sprung ab, wenn "Robust" gerade JETZT
      // gewaehlt wird (+2 fuer JEDE Stufe, nicht nur die neue).
      //
      // Vorher stand hier nur dieser eine Sonderfall. Wer "Robust" schon
      // hatte, wer Huegelzwerg war oder wer die Drachenbluetige Blutlinie
      // fuehrte, bekam beim Aufstieg zu wenig - und das Maximum lief
      // auseinander mit dem, was der Bogen rechnet.
      const gain = hpGain() + (R.extraHpFor(character, next) - extraVor) + konDelta(character);
      character.hp.max = (character.hp.max || 0) + gain;
      character.hp.current = (character.hp.current || 0) + gain;

      STORE.upsert(CKEY, character);
      close();
      // Direkt im Anschluss vorbereiten: die Kappen sind gerade gewachsen
      // (oder der Zaubergrad), und das ist der Moment, in dem man die Auswahl
      // treffen will - nicht drei Klicks spaeter.
      const casterNachher = R.spellSelection(character, {
        intelligence: 0, wisdom: 0, charisma: 0,
      }).length > 0;
      if (casterNachher && (character.knownSpellIds || []).length) {
        spellPrepareDialog(character, onDone);
        return;
      }
      if (onDone) onDone();
    }

    render();
  }

  // --- Inventar ---------------------------------------------------------
  // Eine Implementierung für beide Orte: die eigenständige Inventarseite und
  // die Spalte im Spielen-Tab. `mount` hängt die Markup in einen beliebigen
  // Container und verdrahtet ihn; der Aufrufer entscheidet über den Rahmen.
  const kg = (n) => n.toFixed(1).replace(".", ",") + " kg";

  // Was das Schild gerade macht - und warum es womoeglich nichts bringt.
  // Ohne diesen Hinweis wundert man sich nur, dass die Ruestungsklasse nicht
  // steigt (oder frueher: dass sie stieg, obwohl das Schild im Rucksack lag).
  function shieldNote(character) {
    const d = window.DND_SHEET.derive(character);
    const sh = d.shield;
    if (!sh || !sh.vorhanden) return "";
    const zeilen = [...(sh.probleme || []), ...(sh.hinweise || [])];
    if (sh.counts && !zeilen.length) {
      return `<p class="shield-note ok">Schild angelegt: <strong>+${sh.bonus} Rüstungsklasse</strong>.</p>`;
    }
    return `<div class="shield-note ${sh.counts ? "warn" : "off"}">
      <strong>${sh.counts
        ? `Schild angelegt: +${sh.bonus} Rüstungsklasse`
        : "Das Schild zählt gerade nicht"}</strong>
      <ul>${zeilen.map((z) => `<li>${escapeHtml(z)}</li>`).join("")}</ul>
    </div>`;
  }

  // Was die angelegte Ruestung gerade kostet. Die Staerke-Voraussetzung
  // schwerer Ruestung stand bisher nur in der Gegenstandsbeschreibung; dass
  // sie die Bewegungsrate drueckt, sah man nirgends.
  function armorNote(character) {
    const d = window.DND_SHEET.derive(character);
    const ab = d.bewegungsabzug;
    if (!ab || !ab.abzug) return "";
    return `<p class="shield-note warn"><strong>Zu schwach für diese Rüstung:</strong>
      sie verlangt Stärke ${ab.verlangt} – die Bewegungsrate sinkt um
      ${escapeHtml(window.DND_RULES.formatMeters(ab.abzug))}.</p>`;
  }

  function inventoryPanel(character, onChange) {
    const R = window.DND_RULES;
    let query = "";

    // Die Tragkraft hängt am Stärkewert INKLUSIVE Volksbonus und
    // Attributssteigerungen - deshalb über derive() statt roher abilities.
    function load() {
      const d = window.DND_SHEET.derive(character);
      // Dieselbe Rechnung wie auf dem Bogen (R.encumbrance) - vorher stand sie
      // hier ein zweites Mal, und die Bewegungsrate auf dem Bogen wusste
      // nichts davon.
      const bel = R.encumbrance(character, d.scores.strength, d.race?.size);
      const cap = bel.cap;
      const carried = bel.getragen;
      const level = bel.stufe === "stark" ? "over" : bel.stufe === "leicht" ? "heavy" : "ok";
      return { cap, carried, level };
    }

    function html() {
      const { cap, carried, level } = load();
      const pct = Math.min(100, cap.max ? (carried / cap.max) * 100 : 0);
      const matches = query
        ? window.DND_DATA.items.filter((i) => i.name.toLowerCase().includes(query.toLowerCase())).slice(0, 20)
        : [];
      const note = level === "over"
        ? '<span class="error">stark belastet – Bewegung −6 m, Nachteil auf Angriffe und Rettungswürfe</span>'
        : level === "heavy"
          ? '<span class="warn">belastet – Bewegung −3 m</span>'
          : `<span class="hint">noch ${escapeHtml(kg(Math.max(0, cap.max - carried)))} frei</span>`;

      return `
        <div class="carry">
          <div class="carry-head">
            <span class="carry-value">${escapeHtml(kg(carried))} <span class="hint">/ ${escapeHtml(kg(cap.max))}</span></span>
            ${note}
          </div>
          <div class="carry-bar" role="img" aria-label="Traglast ${escapeHtml(kg(carried))} von ${escapeHtml(kg(cap.max))}">
            <div class="carry-fill ${level}" style="width:${pct.toFixed(1)}%"></div>
            <span class="carry-tick" style="left:${((cap.encumbered / cap.max) * 100).toFixed(1)}%" title="belastet"></span>
            <span class="carry-tick" style="left:${((cap.heavilyEncumbered / cap.max) * 100).toFixed(1)}%" title="stark belastet"></span>
          </div>
        </div>
        ${shieldNote(character)}
        ${armorNote(character)}
        <input type="search" class="inv-search" placeholder="Gegenstand suchen…" value="${escapeHtml(query)}"/>
        ${matches.length ? `<ul class="search-results">${matches.map((i) => `<li><span>${escapeHtml(i.name)}</span><button class="button secondary" data-add="${escapeHtml(i.slug)}">+</button></li>`).join("")}</ul>` : ""}
        <ul class="equip-list">
          ${character.inventory.map((it) => {
            const item = R.resolveItem(it.itemSlug);
            const w = R.parseWeightKg(item?.weight) * Math.max(1, it.quantity || 1);
            return `<li>
              <label class="checkbox-row"><input type="checkbox" data-eq="${escapeHtml(it.id)}" ${it.equipped ? "checked" : ""}/> angelegt</label>
              <span>${escapeHtml(it.name || item?.name || it.itemSlug || "")}</span>
              <span class="inv-weight hint">${w ? escapeHtml(kg(w)) : "–"}</span>
              <span class="qty-stepper">
                <button type="button" class="qty-btn" data-qty-dec="${escapeHtml(it.id)}" aria-label="Menge verringern">−</button>
                <input type="number" min="1" class="qty" data-qty="${escapeHtml(it.id)}" value="${Number(it.quantity) || 1}"/>
                <button type="button" class="qty-btn" data-qty-inc="${escapeHtml(it.id)}" aria-label="Menge erhöhen">+</button>
              </span>
              <button class="link-button" data-remove="${escapeHtml(it.id)}">entfernen</button>
            </li>`;
          }).join("") || '<li class="hint">Inventar ist leer.</li>'}
        </ul>`;
    }

    function mount(container) {
      container.innerHTML = html();
      const save = () => { STORE.upsert(CKEY, character); if (onChange) onChange(); };
      const repaint = () => { mount(container); if (onChange) onChange(); };

      const search = container.querySelector(".inv-search");
      search.addEventListener("input", (e) => {
        query = e.target.value;
        mount(container);
        // Fokus und Cursor beim Tippen halten - sonst bricht die Eingabe ab.
        const s = container.querySelector(".inv-search");
        s.focus(); s.setSelectionRange(s.value.length, s.value.length);
      });
      container.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => {
        const item = window.DND_RULES.resolveItem(b.dataset.add);
        const ex = character.inventory.find((x) => x.itemSlug === item.slug);
        if (ex) ex.quantity += 1;
        else character.inventory.push({ id: STORE.uid(), itemSlug: item.slug, name: item.name, quantity: 1, equipped: false });
        STORE.upsert(CKEY, character); repaint();
      }));
      // Anlegen und Ablegen zeichnet die Spalte neu: Schild- und
      // Ruestungshinweis haengen daran. Vorher wurde nur gespeichert - der
      // Hinweis behauptete danach weiter, das Schild liege im Gepaeck,
      // waehrend der Bogen daneben laengst die hoehere Ruestungsklasse zeigte.
      container.querySelectorAll("[data-eq]").forEach((c) => c.addEventListener("change", () => {
        const id = c.dataset.eq;
        character.inventory.find((x) => x.id === id).equipped = c.checked;
        STORE.upsert(CKEY, character);
        repaint();
        // Der Fokus soll auf dem gerade umgeschalteten Kaestchen bleiben.
        container.querySelector(`[data-eq="${CSS.escape(id)}"]`)?.focus();
      }));
      container.querySelectorAll("[data-qty]").forEach((c) => c.addEventListener("change", () => {
        character.inventory.find((x) => x.id === c.dataset.qty).quantity = Math.max(1, Number(c.value) || 1);
        STORE.upsert(CKEY, character); repaint();
      }));
      const step = (id, delta) => {
        const entry = character.inventory.find((x) => x.id === id);
        entry.quantity = Math.max(1, (entry.quantity || 1) + delta);
        STORE.upsert(CKEY, character); repaint();
      };
      container.querySelectorAll("[data-qty-dec]").forEach((b) => b.addEventListener("click", () => step(b.dataset.qtyDec, -1)));
      container.querySelectorAll("[data-qty-inc]").forEach((b) => b.addEventListener("click", () => step(b.dataset.qtyInc, 1)));
      container.querySelectorAll("[data-remove]").forEach((b) => b.addEventListener("click", () => {
        character.inventory = character.inventory.filter((x) => x.id !== b.dataset.remove);
        STORE.upsert(CKEY, character); repaint();
      }));
    }

    return { mount };
  }

  // --- Nachschlagen-Spalte ------------------------------------------------
  // Eine Suche fuer Zauber, Klassen, Voelker, Hintergruende, Gegenstaende und
  // Regeln (Zustaende, Waffeneigenschaften, Kurzregeln) direkt im Spielen-Tab.
  // Monster sind absichtlich ausgeschlossen - nicht nur ausgeblendet, sondern
  // gar nicht erst Teil des durchsuchten Bestands (siehe LOOKUP_CHIPS unten,
  // "monsters" taucht dort nicht auf).
  const LOOKUP_CHIPS = [
    { key: "all", label: "Alles" },
    ...window.DND_DETAIL.CATEGORIES.filter((c) => c.key !== "monsters").map((c) => ({ key: c.key, label: c.label })),
    { key: "subclass", label: "Unterklassen" },
    { key: "rules", label: "Regeln" },
  ];

  // Unterklassen liegen nicht als eigene DND_DATA-Kategorie vor, sondern
  // verschachtelt unter classes[].subclasses - fuer die Suche einmal flach
  // ziehen, sonst waeren sie hier nicht auffindbar.
  function allSubclasses() {
    return (window.DND_DATA.classes || []).flatMap((c) => (c.subclasses || [])
      .map((s) => ({ ...s, parentClass: c.name, parentClassSlug: c.slug })));
  }

  // Wie viele Eintraege eine Kategorie-Liste ohne Suchbegriff hoechstens
  // zeigt - die Zauberliste allein hat mehrere hundert Eintraege, und die
  // schmale Spalte soll nicht zur endlosen Rolle werden.
  const BROWSE_LIMIT = 60;

  function lookupPanel() {
    let query = "";
    let activeCat = "all";
    let openHit = null; // { category, entry } - Detailansicht in der Spalte
    let currentHits = [];

    // Bestand einer einzelnen Kategorie - fuer die Liste ohne Suchbegriff.
    function browseSet(cat) {
      if (cat === "rules") return window.DND_RULES_TEXT.all;
      if (cat === "subclass") return allSubclasses();
      return window.DND_DATA[cat] || [];
    }

    // Ohne Suchbegriff, aber mit gewaehltem Filter: einfach den Bestand der
    // Kategorie alphabetisch auflisten. Vorher blieb die Spalte in diesem Fall
    // leer, obwohl der Filter genau die Liste meint, die man sehen will.
    function browse(cat) {
      const all = browseSet(cat)
        .map((entry) => ({ category: cat, entry, name: String(entry.name || "") }))
        .sort((a, b) => a.name.localeCompare(b.name, "de"));
      return { hits: all.slice(0, BROWSE_LIMIT), total: all.length };
    }

    function results() {
      if (!query.trim()) return [];
      if (activeCat === "rules") {
        return window.DND_LIB.searchEntries(query, { categories: [], extra: { rules: window.DND_RULES_TEXT.all }, limit: 30 });
      }
      if (activeCat === "subclass") {
        return window.DND_LIB.searchEntries(query, { categories: [], extra: { subclass: allSubclasses() }, limit: 30 });
      }
      if (activeCat === "all") {
        // categories weggelassen -> Standardmenge ohne Monster; Regeln und
        // Unterklassen kommen als zusaetzliche Kategorien dazu.
        return window.DND_LIB.searchEntries(query, { extra: { rules: window.DND_RULES_TEXT.all, subclass: allSubclasses() }, limit: 30 });
      }
      return window.DND_LIB.searchEntries(query, { categories: [activeCat], limit: 30 });
    }

    // Der zuletzt eingehaengte Behaelter - damit showByName() neu zeichnen
    // kann, ohne dass der Aufrufer ihn noch einmal durchreichen muss.
    let host = null;

    function catLabel(cat) {
      const info = window.DND_DETAIL.category(cat);
      if (info) return info.label;
      if (cat === "rules") return "Regel";
      if (cat === "subclass") return "Unterklasse";
      return cat;
    }

    function renderDetail() {
      const { category, entry } = openHit;
      const html = category === "rules" ? window.DND_DETAIL.panel.rule(entry) : window.DND_DETAIL.render(category, entry);
      return `<div class="lookup-detail">
        <button type="button" class="button secondary lookup-back" id="lookup-back">← Zur Liste</button>
        <div class="book-page">${html}</div>
      </div>`;
    }

    function html() {
      if (openHit) return renderDetail();
      let truncated = 0;
      if (!query.trim() && activeCat !== "all") {
        const b = browse(activeCat);
        currentHits = b.hits;
        truncated = b.total - b.hits.length;
      } else {
        currentHits = results();
      }
      const emptyNote = !query.trim() && activeCat === "all"
        ? '<p class="hint">Zauber, Klassenmerkmale, Völker, Hintergründe, Gegenstände und Regeln nachschlagen – ohne Gegner. Tippe etwas ein oder wähle oben eine Kategorie.</p>'
        : '<p class="hint">Keine Treffer.</p>';
      return `
        <input type="search" class="inv-search" id="lookup-search" placeholder="Zauber, Klassen, Regeln…" value="${escapeHtml(query)}"/>
        <div class="lookup-chips" role="tablist">
          ${LOOKUP_CHIPS.map((c) => `<button type="button" class="tab ${activeCat === c.key ? "active" : ""}" data-lookup-cat="${c.key}">${escapeHtml(c.label)}</button>`).join("")}
        </div>
        ${currentHits.length
          ? `<ul class="lookup-results">${currentHits.map((h, i) => `
              <li><button type="button" class="lookup-hit" data-lookup-open="${i}">
                <strong>${escapeHtml(h.entry.name || "")}</strong>
                <span class="hint">${escapeHtml(h.category === "rules" ? (h.entry.groupLabel || "Regel") : catLabel(h.category))}${
                  h.warum ? ` · ${h.warum.startsWith("früher") ? "" : "Merkmal: "}${escapeHtml(h.warum)}` : ""}</span>
              </button></li>`).join("")}</ul>
            ${truncated > 0 ? `<p class="hint">… und ${truncated} weitere. Zum Eingrenzen oben etwas eintippen.</p>` : ""}`
          : emptyNote}`;
    }

    function mount(container) {
      host = container;
      container.innerHTML = html();
      if (openHit) {
        container.querySelector("#lookup-back").addEventListener("click", () => { openHit = null; mount(container); });
        return;
      }
      const search = container.querySelector("#lookup-search");
      search.addEventListener("input", (e) => {
        query = e.target.value;
        mount(container);
        const s = container.querySelector("#lookup-search");
        if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
      });
      container.querySelectorAll("[data-lookup-cat]").forEach((b) => b.addEventListener("click", () => {
        activeCat = b.dataset.lookupCat; mount(container);
      }));
      container.querySelectorAll("[data-lookup-open]").forEach((b) => b.addEventListener("click", () => {
        const hit = currentHits[Number(b.dataset.lookupOpen)];
        if (hit) { openHit = { category: hit.category, entry: hit.entry }; mount(container); }
      }));
    }

    // Einen Eintrag anhand seines Namens oeffnen - so springt ein Klick im
    // Charakterbogen in diese Spalte. Nur eindeutige Treffer zaehlen: bei
    // Rang 0 (exakt) und 1 (Namensanfang) weiss man, was gemeint ist, ab
    // Rang 2 (irgendwo im Namen) waere es Raten.
    function showByName(text) {
      const hit = lookupByName(text);
      if (!hit || !host) return false;
      openHit = { category: hit.category, entry: hit.entry };
      mount(host);
      return true;
    }

    return { mount, showByName };
  }

  // Findet den Eintrag, den eine Zeile aus dem Charakterbogen meint.
  // Ausserhalb von lookupPanel, weil auch die Detailseite ihn braucht.
  function lookupByName(text) {
    const q = cleanSheetLabel(text);
    if (q.length < 3) return null;
    const treffer = window.DND_LIB.searchEntries(q, {
      categories: ["spells", "items", "monsters", "feats", "classes", "races", "backgrounds"],
      extra: { rules: window.DND_RULES_TEXT.all, subclass: allSubclasses() },
      limit: 5,
    });
    const genau = treffer.find((h) => h.rank <= 1);
    return genau || null;
  }

  // Adresse der Nachschlagen-Seite eines Treffers. Regeln haben keine eigene
  // Seite (sie klappen nur in der Spalte auf) - dafuer gibt es null.
  function compendiumHref(hit) {
    const { category, entry } = hit;
    if (category === "rules") return null;
    if (category === "subclass") {
      if (!entry.parentClassSlug) return null;
      return `#/compendium/classes/${encodeURIComponent(entry.parentClassSlug)}/${encodeURIComponent(entry.slug)}`;
    }
    return `#/compendium/${category}/${encodeURIComponent(entry.slug)}`;
  }

  // Bogenfelder tragen Beiwerk, das kein Eintragsname ist: Mengenangaben
  // ("3x Fackel"), das gewaehlte Attribut hinter einem Talent
  // ("Schauspieler (Charisma +1)") und Wuerfelangaben hinter Waffen.
  function cleanSheetLabel(text) {
    return String(text || "")
      .replace(/^\s*\d+\s*[x×]\s*/i, "")
      .replace(/\s*\([^)]*\)\s*$/, "")
      .replace(/\s*[–-]\s*\d+W\d+.*$/i, "")
      .trim();
  }

  // Die Zeile, auf die geklickt wurde. Mehrzeilige Felder ("Merkmale und
  // Eigenschaften") enthalten einen Eintrag je Zeile - ohne diese Auswahl
  // wuerde der ganze Block als ein Name gesucht.
  function sheetLineAt(el) {
    const wert = String(el.value ?? "");
    if (!wert.includes("\n")) return wert;
    const pos = el.selectionStart == null ? 0 : el.selectionStart;
    let start = 0;
    for (const zeile of wert.split("\n")) {
      const ende = start + zeile.length;
      if (pos <= ende) return zeile;
      start = ende + 1;
    }
    return wert.split("\n")[0];
  }

  window.DND_VIEWS.inventory = {

    render(params, root) {
      const [id] = params;
      const character = STORE.get(CKEY, id);
      if (!character) { root.innerHTML = '<p class="error">Charakter nicht gefunden.</p>'; return; }
      character.inventory = character.inventory || [];
      root.innerHTML = `
        <div class="page">
          <div class="detail-header"><h1 class="ornate">Inventar: ${escapeHtml(character.name)}</h1>
            <a class="button secondary" href="#/characters/${id}">Zurück</a></div>
          <div class="vine-divider" aria-hidden="true"></div>
          <div id="inv-panel"></div>
        </div>`;
      inventoryPanel(character).mount(root.querySelector("#inv-panel"));
    },
  };

  // --- Notizbuch ---
  window.DND_VIEWS.notebook = {
    render(params, root) {
      const [id] = params;
      const character = STORE.get(CKEY, id);
      if (!character) { root.innerHTML = '<p class="error">Charakter nicht gefunden.</p>'; return; }
      character.notes = character.notes || [];
      let editingId = null;

      function paint() {
        const editing = editingId ? character.notes.find((n) => n.id === editingId) : null;
        root.innerHTML = `
          <div class="page">
            <div class="detail-header"><h1 class="ornate">Notizbuch: ${escapeHtml(character.name)}</h1>
              <a class="button secondary" href="#/characters/${id}">Zurück</a></div>
            <div class="vine-divider" aria-hidden="true"></div>
            <form class="form" id="note-form">
              <label>Titel <input name="title" value="${escapeHtml(editing?.title || "")}" required/></label>
              <label>Inhalt <textarea name="body" rows="6">${escapeHtml(editing?.body || "")}</textarea></label>
              <div class="cta-row">
                <button type="submit" class="button">${editing ? "Speichern" : "Notiz hinzufügen"}</button>
                ${editing ? '<button type="button" class="button secondary" id="cancel-edit">Abbrechen</button>' : ""}
              </div>
            </form>
            <div class="card-grid">
              ${character.notes.map((n) => `<article class="card note-card">
                  <header><strong>${escapeHtml(n.title)}</strong>
                    <span>${n.drawing ? "" : `<button class="link-button" data-edit="${escapeHtml(n.id)}">bearbeiten</button> · `}<button class="link-button" data-del="${escapeHtml(n.id)}">löschen</button></span>
                  </header>
                  ${n.drawing ? `<img class="note-drawing" src="${sicheresBild(n.drawing)}" alt="${escapeHtml(n.title)}"/>` : `<div class="note-body">${renderMarkdown(n.body || "")}</div>`}
                </article>`).join("") || '<p class="hint">Noch keine Notizen.</p>'}
            </div>
          </div>`;
        root.querySelector("#note-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          if (editing) { editing.title = fd.get("title"); editing.body = fd.get("body"); }
          else character.notes.push({ id: STORE.uid(), title: fd.get("title"), body: fd.get("body"), updatedAt: new Date().toISOString() });
          editingId = null; STORE.upsert(CKEY, character); paint();
        });
        const c = root.querySelector("#cancel-edit");
        if (c) c.addEventListener("click", () => { editingId = null; paint(); });
        root.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => { editingId = b.dataset.edit; paint(); }));
        root.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => {
          character.notes = character.notes.filter((n) => n.id !== b.dataset.del); STORE.upsert(CKEY, character); paint();
        }));
      }
      paint();
    },
  };

  // --- Gruppe ---


  // --- Bogen speichern ----------------------------------------------------
  // Der Bogen wird von js/sheet-view.js selbst gerendert; seine Formularfelder
  // sind echte Eingabefelder in dieser Seite. Der Speichern-Knopf liest sie
  // aus, vergleicht sie mit dem Stand beim Oeffnen und traegt die Unterschiede
  // in den Charakter ein.
  //
  // Drei Sorten von Feldern:
  //   frei       Name, Stufe, Trefferpunkte, Erfahrung, Geld - echte
  //              Eigenschaften des Charakters, werden direkt uebernommen.
  //   abgeleitet Ruestungsklasse, Uebungsbonus, Attributswerte, Initiative,
  //              Zauber-SG ... - ergeben sich aus den Regeln. Sie loesen die
  //              Rueckfrage aus: behalten (als markierte Abweichung) oder
  //              verwerfen.
  //   berechnet  Ausruestungsliste, Zauberzeilen, Merkmale - stehen als
  //              zusammengesetzter Text auf dem Bogen und lassen sich nicht
  //              sinnvoll zurueckrechnen. Aenderungen daran werden gemeldet,
  //              nicht stillschweigend verschluckt.

  // Feldname im PDF -> Bedeutung. `set` bekommt den eingetippten Text.
  const SHEET_FIELD_MAP = {
    "Name": { label: "Name", set: (c, v) => { c.name = v.trim(); } },
    "XP Points": { label: "Erfahrungspunkte", set: (c, v) => { c.xp = Math.max(0, Number(v) || 0); } },
    "Alignment": { label: "Gesinnung", set: (c, v) => { c.alignment = v.trim(); } },
    "Current HP": { label: "Aktuelle Trefferpunkte", set: (c, v) => {
      c.hp = c.hp || { current: 0, max: 0, temp: 0 };
      c.hp.current = Math.max(0, Math.min(c.hp.max ?? Infinity, Number(v) || 0));
    } },
    "Max HP": { label: "Maximale Trefferpunkte", set: (c, v) => {
      c.hp = c.hp || { current: 0, max: 0, temp: 0 };
      c.hp.max = Math.max(1, Number(v) || 1);
      c.hp.current = Math.min(c.hp.current ?? c.hp.max, c.hp.max);
    } },
    "Temp HP": { label: "Temporäre Trefferpunkte", set: (c, v) => {
      c.hp = c.hp || {}; c.hp.temp = Math.max(0, Number(v) || 0);
    } },
    // Die Stufe ist kein blosses Feld: sie loest einen echten Stufenaufstieg
    // aus, damit Trefferpunkte, Uebungsbonus und Merkmale mitziehen.
    "Level": { label: "Stufe", set: (c, v) => { applyLevel(c, Math.max(1, Math.min(20, Number(v) || 1))); } },
    "CP": { label: "Kupfermünzen", set: (c, v) => setCoin(c, "cp", v) },
    "SP": { label: "Silbermünzen", set: (c, v) => setCoin(c, "sp", v) },
    "EP": { label: "Elektrummünzen", set: (c, v) => setCoin(c, "ep", v) },
    "GP": { label: "Goldmünzen", set: (c, v) => setCoin(c, "gp", v) },
    "PP": { label: "Platinmünzen", set: (c, v) => setCoin(c, "pp", v) },
    "BACKSTORY / PERSONALITY": { label: "Hintergrundgeschichte", set: (c, v) => zerlegeGeschichte(c, v) },
    // Inspiration und die Todesrettungswuerfe. Sie standen im Bogen, liessen
    // sich dort aber nicht speichern: ohne Eintrag hier landeten sie in der
    // Ablehnungsliste mit der Begruendung "wird aus anderen Angaben
    // berechnet" - was nicht stimmt, berechnet wird an ihnen nichts.
    "Check Box1": { label: "Inspiration", set: (c, v) => { c.inspiration = wahr(v); } },
    ...deathSaveFelder(),
  };
  // Kaestchen kommen aus dem Bogen als echtes true/false, gehen aber durch
  // String() der gemeinsamen Uebernahme - beides muss hier ankommen.
  const wahr = (v) => v === true || v === "true";
  // Drei Kaestchen je Zeile. Ein Haken setzt den Zaehler auf mindestens
  // seine Position, ein entfernter Haken deckelt ihn darauf.
  function deathSaveFelder() {
    const zeilen = [
      ["successes", "Todesrettungswurf – Erfolg", ["SUCCESS LEFT L chk", "SUCCESS CTR chk", "SUCCESS RIGHT chk"]],
      ["failures", "Todesrettungswurf – Fehlschlag", ["FAILURE LEFT chk", "FAILURE CTR chk", "FAILURE RIGHT chk"]],
    ];
    const out = {};
    for (const [key, label, felder] of zeilen) {
      felder.forEach((name, i) => {
        out[name] = { label: `${label} ${i + 1}`, set: (c, v) => {
          const ds = { successes: 0, failures: 0, ...(c.deathSaves || {}) };
          ds[key] = wahr(v) ? Math.max(ds[key], i + 1) : Math.min(ds[key], i);
          c.deathSaves = ds;
        } };
      });
    }
    return out;
  }
  // Das Feld "BACKSTORY / PERSONALITY" der deutschen Vorlage traegt drei
  // Dinge zugleich: die vier kurzen Angaben (Merkmal/Ideal/Bindung/Makel),
  // die Geschichte und das Merkmal des Hintergrunds - der Bogen hat dafuer
  // keine getrennten Kaesten. Beim Zurueckschreiben muss das wieder
  // auseinandergenommen werden; sonst landete alles im Feld `backstory` und
  // stuende beim naechsten Erzeugen ein zweites Mal darin.
  const PERSONA_FELDER = {
    "Persönlichkeitsmerkmal": "personalityTrait",
    "Ideal": "ideal",
    "Bindung": "bond",
    "Makel": "flaw",
  };
  const zerlegeGeschichte = (c, v) => {
    const feature = (window.DND_DATA?.backgrounds || []).find((b) => b.slug === c.background)?.feature || "";
    const rest = [];
    // Bearbeitete Angaben uebernehmen; nicht mehr vorhandene leeren, damit
    // ein geloeschter Makel auch geloescht bleibt.
    const gefunden = {};
    for (const block of String(v == null ? "" : v).split(/\n\s*\n/)) {
      if (feature && block.trim() === feature.trim()) continue;
      const zeilen = block.split("\n");
      const uebrig = [];
      for (const zeile of zeilen) {
        const m = zeile.match(/^\s*(Persönlichkeitsmerkmal|Ideal|Bindung|Makel):\s*(.*)$/);
        if (m) gefunden[PERSONA_FELDER[m[1]]] = m[2].trim();
        else uebrig.push(zeile);
      }
      const b = uebrig.join("\n").trim();
      if (b) rest.push(b);
    }
    for (const key of Object.values(PERSONA_FELDER)) {
      if (gefunden[key] !== undefined) c[key] = gefunden[key];
      else if (c[key]) c[key] = "";
    }
    c.backstory = rest.join("\n\n");
  };

  const setCoin = (c, key, v) => {
    c.currency = { ...(c.currency || {}) };
    c.currency[key] = Math.max(0, Number(v) || 0);
  };

  // Abgeleitete Felder: Feldname -> Ueberschreibungsschluessel und Begruendung.
  const SHEET_DERIVED_MAP = {
    "Armor Class": { key: "ac", label: "Rüstungsklasse", why: "ergibt sich aus Rüstung, Schild und Geschicklichkeit" },
    "PROF BONUS": { key: "pb", label: "Übungsbonus", why: "ergibt sich aus der Gesamtstufe" },
    "init": { key: "initiative", label: "Initiative", why: "ist der Geschicklichkeitsmodifikator" },
    "SPEED": { key: "speed", label: "Bewegungsrate", why: "kommt vom Volk" },
    "PASSIVE PERCEPTION": { key: "passivePerception", label: "Passive Wahrnehmung", why: "ist 10 + Wahrnehmung" },
    "SPELL SAVE DC": { key: "spellSaveDc", label: "Zauber-Rettungswurf-SG", why: "ist 8 + Übungsbonus + Zauberattribut" },
    "SPELL ATTACK BONUS": { key: "spellAttack", label: "Zauber-Angriffsbonus", why: "ist Übungsbonus + Zauberattribut" },
  };
  // Attributswerte heissen "STR SCORE" ... - eigener Zweig, weil sie unter
  // overrides.scores landen.
  const scoreFieldFor = (name) => {
    const m = /^([A-Z]{3}) SCORE$/.exec(name);
    if (!m) return null;
    const ability = window.DND_RULES.ABILITIES.find((a) => a.abk === m[1]);
    return ability ? { abilityKey: ability.key, label: ability.de } : null;
  };

  // Alles, was aus mehreren Angaben zusammengesetzt wird und sich nicht
  // eindeutig zurueckrechnen laesst.
  const SHEET_COMPUTED = {
    "EQUIPMENT": "Ausrüstung – bearbeite sie im Inventar",
    "LANGUAGES": "Sprachen – kommen aus Volk und Hintergrund",
    "CLASS FEATURES 1": "Klassenmerkmale – ergeben sich aus Klasse und Stufe",
    "CLASS FEATURES 2": "Klassenmerkmale – ergeben sich aus Klasse und Stufe",
    "SPECIES TRAITS": "Volksmerkmale – kommen vom Volk",
    "APPEARANCE": "Aussehen – bearbeite es im Assistenten",
    "Class": "Klasse – ändere sie in der Zeitleiste",
    "Subclass": "Unterklasse – ändere sie in der Zeitleiste",
    "Species": "Volk – ändere es im Assistenten",
    "Background": "Hintergrund – ändere ihn im Assistenten",
    "Max HD": "Trefferwürfel – ergeben sich aus Klasse und Stufe",
    "WEAPON PROF": "Waffenübungen – ergeben sich aus der Klasse",
    "TOOL PROF": "Werkzeugübungen – ergeben sich aus Klasse und Hintergrund",
    "SIZE": "Größe – kommt vom Volk",
    "FEATS": "Talente – wähle sie an einer Steigerungsstufe in der Zeitleiste",
  };

  // Die eingetippten Werte mit dem Stand beim Oeffnen vergleichen und in drei
  // Toepfe sortieren.
  function diffSheet(character, baseline, current) {
    const uebernommen = [];
    const rueckfragen = [];
    const abgelehnt = [];
    const norm = (v) => String(v ?? "").trim();

    // Die Tabellen unten sind auf die Feldnamen der deutschen Vorlage
    // geschrieben. Im englischen Bogen heissen die Felder anders - deshalb
    // erst uebersetzen, nachgeschlagen wird mit dem kanonischen Namen.
    // `field` selbst bleibt der angezeigte Name: damit wird markiert und
    // zurueckgeschrieben.
    const kanonisch = (f) => (window.DND_SHEET?.kanonischerFeldname ? window.DND_SHEET.kanonischerFeldname(f) : f);

    for (const [field, value] of Object.entries(current)) {
      if (norm(value) === norm(baseline[field])) continue;
      const k = kanonisch(field);

      const frei = SHEET_FIELD_MAP[k];
      if (frei) { uebernommen.push({ field, label: frei.label, value, apply: () => frei.set(character, String(value)) }); continue; }

      const abgeleitet = SHEET_DERIVED_MAP[k];
      if (abgeleitet) {
        // Bei der Bewegungsrate steht die Einheit mit im Feld ("9 m") -
        // numberFromMeters holt die blosse Zahl heraus, alles andere ist
        // ohnehin eine reine Zahl.
        const zahl = window.DND_RULES.numberFromMeters(value);
        if (zahl == null || !Number.isFinite(zahl)) { abgelehnt.push({ field, label: abgeleitet.label, grund: "keine Zahl" }); continue; }
        rueckfragen.push({
          field, label: abgeleitet.label, why: abgeleitet.why, value: zahl,
          previous: baseline[field],
          apply: () => { character.overrides = { ...(character.overrides || {}), [abgeleitet.key]: zahl }; },
          clear: () => { const o = { ...(character.overrides || {}) }; delete o[abgeleitet.key]; character.overrides = o; },
        });
        continue;
      }

      const score = scoreFieldFor(k);
      if (score) {
        const zahl = Number(value);
        if (!Number.isFinite(zahl)) { abgelehnt.push({ field, label: score.label, grund: "keine Zahl" }); continue; }
        rueckfragen.push({
          field, label: score.label, why: "ergibt sich aus Grundwert, Volk und Steigerungen", value: zahl,
          previous: baseline[field],
          apply: () => {
            const o = { ...(character.overrides || {}) };
            o.scores = { ...(o.scores || {}), [score.abilityKey]: zahl };
            character.overrides = o;
          },
          clear: () => {
            const o = { ...(character.overrides || {}) };
            o.scores = { ...(o.scores || {}) };
            delete o.scores[score.abilityKey];
            character.overrides = o;
          },
        });
        continue;
      }

      abgelehnt.push({ field, label: field, grund: SHEET_COMPUTED[k] || "dieses Feld wird aus anderen Angaben berechnet" });
    }
    // Die Reihenfolge, in der die Aenderungen angewendet werden, darf nicht
    // die des PDF-Formulars sein - dort steht "Current HP" (Feld 61) vor
    // "Max HP" (Feld 65). Wer beide zugleich hochsetzt (20/10 -> 40/35),
    // bekam die aktuellen Trefferpunkte gegen das ALTE Maximum geklemmt und
    // landete bei 20 statt 35. Also erst das Strukturelle (die Stufe rechnet
    // die Trefferpunkte neu), dann das Maximum, dann alles, was sich daran
    // misst.
    uebernommen.sort((a, b) => anwendungsRang(kanonisch(a.field)) - anwendungsRang(kanonisch(b.field)));
    return { uebernommen, rueckfragen, abgelehnt };
  }

  // Kleinere Zahl = frueher anwenden.
  const ANWENDUNGS_RANG = { "Level": 0, "Max HP": 1, "Current HP": 2, "Temp HP": 2 };
  const anwendungsRang = (field) => ANWENDUNGS_RANG[field] ?? 3;

  // Die Rueckfrage bei unzulaessigen Aenderungen. Eine Uebersicht statt eines
  // blockierenden confirm()-Fensters je Feld: wer drei Werte geaendert hat,
  // will sie zusammen sehen und einzeln entscheiden koennen.
  function sheetSaveDialog(ergebnis, onDone) {
    const box = document.createElement("div");
    box.className = "sheet-save-dialog";
    box.setAttribute("role", "alertdialog");
    box.setAttribute("aria-live", "assertive");

    const behalten = new Set();
    function paint() {
      box.innerHTML = `
        ${ergebnis.uebernommen.length ? `<p class="hint">
          <strong>${ergebnis.uebernommen.length}</strong> Änderung${ergebnis.uebernommen.length === 1 ? "" : "en"} übernommen:
          ${escapeHtml(ergebnis.uebernommen.map((x) => x.label).join(", "))}.</p>` : ""}

        ${ergebnis.rueckfragen.length ? `
          <strong>Diese Änderung${ergebnis.rueckfragen.length === 1 ? " ist" : "en sind"} unzulässig.</strong>
          <p class="hint">Solche Werte ergeben sich aus den Regeln. Du kannst sie trotzdem behalten –
            sie gelten dann als bewusste Abweichung und werden im Bogen markiert.</p>
          <ul class="save-conflicts">
            ${ergebnis.rueckfragen.map((r, i) => `<li>
              <label class="checkbox-row">
                <input type="checkbox" data-keep="${i}" ${behalten.has(i) ? "checked" : ""}/>
                <span><strong>${escapeHtml(r.label)}</strong>: ${escapeHtml(String(r.previous))} → ${escapeHtml(String(r.value))}
                  <span class="hint">${escapeHtml(r.why)}</span></span>
              </label></li>`).join("")}
          </ul>` : ""}

        ${ergebnis.abgelehnt.length ? `
          <p class="hint">Nicht übertragbar:
            ${ergebnis.abgelehnt.map((a) => `<strong>${escapeHtml(a.label)}</strong> (${escapeHtml(a.grund)})`).join(", ")}.</p>` : ""}

        <div class="cta-row">
          <button type="button" class="button" id="save-apply">
            ${ergebnis.rueckfragen.length ? "Auswahl übernehmen" : "Verstanden"}</button>
          ${ergebnis.rueckfragen.length ? '<button type="button" class="button secondary" id="save-discard">Alle verwerfen</button>' : ""}
        </div>`;

      box.querySelectorAll("[data-keep]").forEach((cb) => cb.addEventListener("change", () => {
        const i = Number(cb.dataset.keep);
        if (cb.checked) behalten.add(i); else behalten.delete(i);
      }));
      box.querySelector("#save-apply").addEventListener("click", () => {
        ergebnis.rueckfragen.forEach((r, i) => (behalten.has(i) ? r.apply() : r.clear()));
        onDone(true);
      });
      const discard = box.querySelector("#save-discard");
      if (discard) discard.addEventListener("click", () => {
        ergebnis.rueckfragen.forEach((r) => r.clear());
        onDone(true);
      });
    }
    paint();
    return box;
  }

  // --- Zeitleiste ---------------------------------------------------------
  // Zeigt Stufe fuer Stufe, was mit dem Charakter passiert - und laesst genau
  // die Entscheidungen dort auch aendern, die auf der jeweiligen Stufe
  // anfallen: welche Klasse die Stufe bekommt (also auch ein Quereinstieg in
  // eine zweite Klasse), welche Unterklasse gewaehlt wird und wie eine
  // Attributssteigerung verteilt wird.
  //
  // Grundlage ist `levelPath` (ein Klassen-Slug je Charakterstufe, siehe
  // js/rules.js). `classes[]` wird daraus abgeleitet, nicht umgekehrt - so
  // bleibt genau eine Wahrheit, und der Bogen aendert sich mit.
  window.DND_VIEWS.timeline = {
    render(params, root) {
      const [id] = params;
      const character = STORE.get(CKEY, id);
      if (!character) {
        root.innerHTML = '<div class="page"><p class="error">Charakter nicht gefunden.</p></div>';
        return;
      }
      const R = window.DND_RULES, D = window.DND_DATA;
      const save = () => STORE.upsert(CKEY, character);

      // Offener Bearbeitungsbereich: null oder { level, tab }.
      let open = null;
      let note = "";

      // Aus dem Pfad wieder Klassenliste + Spiegelfelder + Trefferpunkte
      // machen. Genau eine Stelle, damit kein Zustand auseinanderlaeuft.
      function applyPath(path) {
        const entries = R.entriesFromPath(path, R.classEntries(character));
        const beforeMax = character.hp?.max ?? 0;
        character.levelPath = path;
        character.className = entries[0].classSlug;
        character.targetLevel = entries.reduce((sum, e) => sum + e.level, 0);
        // Eine Unterklasse, deren Klasse ihre Unterklassenstufe nicht mehr
        // erreicht, muss weg. Sonst behaelt ein Magier, der von Stufe 2 auf 1
        // schrumpft, still seine Arkane Tradition - und sie waere beim
        // naechsten Aufstieg wieder da, ohne dass jemand sie gewaehlt hat.
        const verloren = [];
        for (const e of entries) {
          const ru = R.rulesFor(e.classSlug) || {};
          if (!e.subclass || ru.subclassLevel == null || e.level >= ru.subclassLevel) continue;
          const cls = D.classes.find((c) => c.slug === e.classSlug);
          const subName = (cls?.subclasses || []).find((x) => x.slug === e.subclass)?.name || e.subclass;
          verloren.push(`Unterklasse ${subName} (${cls?.name || e.classSlug} erreicht Stufe ${ru.subclassLevel} nicht mehr)`);
          e.subclass = "";
        }
        character.classes = entries;
        character.subclass = entries[0].subclass || "";
        const conMod = window.DND_SHEET.derive(character).mod("constitution");
        const max = R.maxHpFor(character, entries, conMod);
        character.hp = character.hp || { current: max, max, temp: 0 };
        character.hp.max = max;
        // Aktuelle TP um dieselbe Differenz mitziehen wie beim Stufenaufstieg.
        character.hp.current = Math.max(0, Math.min(max, (character.hp.current ?? max) + (max - beforeMax)));
        // Attributssteigerungen, die es nach dem Umbau nicht mehr gibt,
        // muessen weg - sonst wirkte ein Bonus einer Stufe, die der Charakter
        // gar nicht mehr hat. Weggeworfen wurde das schon vorher; neu ist,
        // dass es gesagt wird. Stillschweigend zwei Attributspunkte zu
        // verlieren, weil man eine Stufe umgestellt hat, ist keine gute Art.
        const valid = new Set(R.asiSlotsFor(entries).map((s) => s.key));
        const abk = (k) => R.ABILITIES.find((a) => a.key === k)?.abk || k;
        for (const key of Object.keys(character.asiChoices || {})) {
          if (valid.has(key)) continue;
          const punkte = Object.entries(character.asiChoices[key] || {})
            .map(([k, v]) => `${abk(k)} +${v}`).join(", ");
          if (punkte) verloren.push(`Steigerung ${punkte} (Stufe ${key} gibt es nicht mehr)`);
          delete character.asiChoices[key];
        }
        // Talente haengen an denselben Slots und muessen mit.
        for (const key of Object.keys(character.featChoices || {})) {
          if (valid.has(key)) continue;
          const talent = D.featBySlug?.(character.featChoices[key]?.slug)?.name || character.featChoices[key]?.slug;
          if (talent) verloren.push(`Talent ${talent} (Stufe ${key} gibt es nicht mehr)`);
          delete character.featChoices[key];
        }
        save();
        return verloren;
      }
      // Meldung aus applyPath() an die Hinweiszeile - eine Stelle, damit jeder
      // Aufrufer dieselbe Formulierung benutzt.
      const meldeVerlust = (verloren) => (verloren.length
        ? "Entfallen, weil es die Stufe nicht mehr gibt: " + verloren.join("; ") + "."
        : "");

      // Darf `slug` als (weitere) Klasse dazukommen? Beim Quereinstieg gelten
      // die Attributs-Mindestwerte fuer BEIDE Seiten - die bisherige erste
      // Klasse und die neue.
      function multiclassProblem(path, index, slug) {
        if (path[index] === slug) return null;
        const next = [...path];
        next[index] = slug;
        const klassen = [...new Set(next)];
        // Bleibt es bei einer einzigen Klasse, ist das kein Quereinstieg -
        // und fuer die erste Klasse eines Charakters kennt das Regelwerk
        // keine Mindestwerte. Frueher wurden sie trotzdem verlangt: ein
        // Magier mit Intelligenz 11 liess sich auf Stufe 1 gar nicht
        // einstellen, obwohl ein solcher Charakter voellig regelkonform ist.
        if (klassen.length < 2) return null;
        const scores = window.DND_SHEET.derive(character).scores;
        const name = (sl) => D.classes.find((c) => c.slug === sl)?.name || sl;
        // Beim Quereinstieg muss JEDE beteiligte Klasse ihre Mindestwerte
        // erfuellen, nicht nur die neue und nicht nur die erste - geprueft
        // wurde bisher nur gegen path[0].
        // prereqLabel() erwartet die FEHLENDEN Gruppen aus
        // meetsMulticlassPrereq, nicht den Klassen-Slug.
        for (const k of klassen) {
          const check = R.meetsMulticlassPrereq(scores, k);
          if (check.ok) continue;
          return k === slug
            ? `${name(k)} verlangt ${R.prereqLabel(check.missing)}.`
            : `Für einen Quereinstieg muss auch ${name(k)} ${R.prereqLabel(check.missing)} erfüllen.`;
        }
        return null;
      }

      function paint() {
        const path = R.levelPathOf(character);
        const d = window.DND_SHEET.derive(character);
        const events = path.map((_, i) => R.levelEvent(path, i, character));
        const known = new Set(path);

        root.innerHTML = `
          <div class="page">
            <div class="detail-header">
              <h1 class="ornate">Zeitleiste</h1>
              <div class="cta-row">
                <a class="button secondary" href="#/characters/${id}">← ${escapeHtml(character.name)}</a>
              </div>
            </div>
            <p class="hint">Stufe für Stufe: was der Charakter wann bekommt. Klicke auf eine Stufe,
              um sie zu ändern – welche Klasse sie zählt (auch ein Quereinstieg in eine zweite Klasse),
              die Unterklasse und die Verteilung einer Attributssteigerung.</p>
            ${note ? `<p class="hint timeline-note" role="status">${escapeHtml(note)}</p>` : ""}
            <div class="vine-divider" aria-hidden="true"></div>

            <ol class="timeline">
              ${events.map((e) => timelineRow(e, path)).join("")}
            </ol>

            <div class="cta-row timeline-actions">
              <button type="button" class="button" id="tl-add" ${path.length >= 20 ? "disabled" : ""}>
                + Stufe ${Math.min(20, path.length + 1)} anhängen</button>
              <button type="button" class="button secondary" id="tl-remove" ${path.length <= 1 ? "disabled" : ""}>
                − Letzte Stufe entfernen</button>
            </div>
            <p class="hint">Gesamtstufe ${d.level} · ${escapeHtml(d.classLine || "")} · Trefferpunkte ${character.hp?.max ?? "–"}</p>
          </div>`;

        wire(path, events, known);
      }

      function timelineRow(e, path) {
        const isOpen = open && open.level === e.level;
        const featPick = (character.featChoices || {})[e.asiKey];
        const asiPicked = character.asiChoices?.[e.asiKey] || {};
        const asiText = featPick
          ? (window.DND_DATA.featBySlug(featPick.slug)?.name || featPick.slug)
          : Object.entries(asiPicked)
              .map(([k, v]) => `${R.ABILITIES.find((a) => a.key === k)?.abk || k} +${v}`).join(", ");
        const marks = [
          e.isFirstLevel ? "Start" : "",
          e.isNewClass ? "Quereinstieg" : "",
          e.subclassDue ? (e.subclassName ? `Unterklasse: ${e.subclassName}` : "Unterklasse offen") : "",
          e.asi ? (asiText ? `Steigerung: ${asiText}` : "Steigerung offen") : "",
          e.spellLevelUp ? `Zaubergrad ${e.spellLevelUp}` : "",
        ].filter(Boolean);

        return `<li class="timeline-item ${isOpen ? "open" : ""} ${e.isNewClass ? "is-switch" : ""}">
          <button type="button" class="timeline-head" data-level="${e.level}" aria-expanded="${!!isOpen}">
            <span class="timeline-level">${e.level}</span>
            <span class="timeline-main">
              <strong>${escapeHtml(e.className)} ${e.classLevel}</strong>
              ${e.features.length ? `<span class="hint">${escapeHtml(e.features.join(" · "))}</span>` : '<span class="hint">keine neuen Merkmale</span>'}
            </span>
            ${marks.length ? `<span class="timeline-marks">${marks.map((m) => `<span class="timeline-mark">${escapeHtml(m)}</span>`).join("")}</span>` : ""}
          </button>
          ${isOpen ? timelineEditor(e, path) : ""}
        </li>`;
      }

      function timelineEditor(e, path) {
        const cls = D.classes.find((c) => c.slug === e.classSlug);
        const subs = cls?.subclasses || [];
        // Nur Klassen anbieten, die der Charakter schon hat, plus alle, deren
        // Voraussetzungen er erfuellt - eine Liste mit 40 unmoeglichen
        // Eintraegen hilft niemandem.
        const options = D.classes
          .map((c) => ({ c, problem: multiclassProblem(path, e.level - 1, c.slug) }))
          .filter((o) => !o.problem || path.includes(o.c.slug));

        return `<div class="timeline-body">
          <label class="timeline-field">Diese Stufe zählt für
            <select data-tl-class="${e.level}">
              ${options.map((o) => `<option value="${o.c.slug}" ${o.c.slug === e.classSlug ? "selected" : ""}>
                ${escapeHtml(o.c.name)}${path.includes(o.c.slug) ? "" : " (neu)"}</option>`).join("")}
            </select>
          </label>
          ${e.subclassDue ? `<label class="timeline-field">Unterklasse
            <select data-tl-subclass="${e.classSlug}">
              <option value="">– noch offen –</option>
              ${subs.map((sub) => `<option value="${sub.slug}" ${sub.slug === e.subclass ? "selected" : ""}>${escapeHtml(sub.name)}</option>`).join("")}
            </select>
          </label>` : ""}
          ${e.asi ? asiEditor(e) : ""}
          ${e.features.length ? `<div class="timeline-feats"><h4>Neu auf dieser Stufe</h4>
            <ul>${e.features.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul></div>` : ""}
        </div>`;
      }

      // Attributssteigerung oder Talent - dieselbe Gabelung wie im gefuehrten
      // Stufenaufstieg und im Assistenten.
      function asiEditor(e) {
        const FP = window.DND_FEATPICK;
        const istTalent = FP.modeOf(character, e.asiKey) === "feat";
        const kopf = `<div class="asi-mode-row">
            <label><input type="radio" name="tl-mode-${e.asiKey}" value="asi" ${istTalent ? "" : "checked"}/> Attributspunkte</label>
            <label><input type="radio" name="tl-mode-${e.asiKey}" value="feat" ${istTalent ? "checked" : ""}/> Talent</label>
          </div>`;
        if (istTalent) {
          return `<fieldset class="timeline-asi">
            <legend>Steigerung: Talent</legend>
            ${kopf}
            ${FP.html(e.asiKey, character, FP.context(character))}
          </fieldset>`;
        }
        const picked = character.asiChoices?.[e.asiKey] || {};
        const total = Object.values(picked).reduce((s, v) => s + v, 0);
        const scores = window.DND_SHEET.derive(character).scores;
        return `<fieldset class="timeline-asi">
          <legend>Attributssteigerung (2 Punkte)</legend>
          ${kopf}
          <p class="hint">Vergeben: ${total} von 2. Kein Attribut über 20.</p>
          <div class="asi-grid">
            ${R.ABILITIES.map((a) => {
              const v = picked[a.key] || 0;
              const atCap = (scores[a.key] || 0) - v >= 20;
              return `<div class="asi-row">
                <span>${escapeHtml(a.de)} <span class="hint">${scores[a.key] ?? "–"}</span></span>
                <span class="qty-stepper">
                  <button type="button" data-asi-minus="${a.key}" ${v <= 0 ? "disabled" : ""}>−</button>
                  <output>+${v}</output>
                  <button type="button" data-asi-plus="${a.key}" ${total >= 2 || atCap ? "disabled" : ""}>+</button>
                </span>
              </div>`;
            }).join("")}
          </div>
        </fieldset>`;
      }

      function wire(path, events) {
        root.querySelectorAll("[data-level]").forEach((btn) => btn.addEventListener("click", () => {
          const lvl = Number(btn.dataset.level);
          open = open && open.level === lvl ? null : { level: lvl };
          note = "";
          paint();
        }));

        const classSel = root.querySelector("[data-tl-class]");
        if (classSel) classSel.addEventListener("change", () => {
          const index = Number(classSel.dataset.tlClass) - 1;
          const slug = classSel.value;
          const problem = multiclassProblem(path, index, slug);
          if (problem) { note = problem; paint(); return; }
          const next = [...path];
          next[index] = slug;
          // Stufe 1 bestimmt die erste Klasse; wird sie getauscht, aendert
          // sich damit auch, welche Klasse Trefferpunkte und Startausruestung
          // stellt. Das ist gewollt und wird unten gemeldet.
          const verlust = meldeVerlust(applyPath(next));
          const hinweis = index === 0
            ? "Stufe 1 geändert – die erste Klasse bestimmt Trefferwürfel und Startausrüstung."
            : "";
          note = [hinweis, verlust].filter(Boolean).join(" ");
          open = null;
          paint();
        });

        const subSel = root.querySelector("[data-tl-subclass]");
        if (subSel) subSel.addEventListener("change", () => {
          const slug = subSel.dataset.tlSubclass;
          const entries = R.classEntries(character).map((x) => ({ ...x }));
          const hit = entries.find((x) => x.classSlug === slug);
          if (hit) hit.subclass = subSel.value;
          character.classes = entries;
          if (entries[0].classSlug === slug) character.subclass = subSel.value;
          save();
          paint();
        });

        const bump = (key, delta) => {
          const e = events.find((x) => x.level === open?.level);
          if (!e) return;
          const choices = { ...(character.asiChoices || {}) };
          const slot = { ...(choices[e.asiKey] || {}) };
          const next = (slot[key] || 0) + delta;
          if (next <= 0) delete slot[key]; else slot[key] = next;
          choices[e.asiKey] = slot;
          character.asiChoices = choices;
          save();
          paint();
        };
        root.querySelectorAll("[data-asi-plus]").forEach((b) => b.addEventListener("click", () => bump(b.dataset.asiPlus, 1)));
        root.querySelectorAll("[data-asi-minus]").forEach((b) => b.addEventListener("click", () => bump(b.dataset.asiMinus, -1)));

        // Umschalten zwischen Attributspunkten und Talent, und die Auswahl
        // des Talents selbst.
        const offen = events.find((x) => x.level === open?.level);
        if (offen?.asiKey) {
          const FP = window.DND_FEATPICK;
          root.querySelectorAll(`[name="tl-mode-${offen.asiKey}"]`).forEach((r) => r.addEventListener("change", (ev) => {
            FP.setMode(character, offen.asiKey, ev.target.value);
            save(); paint();
          }));
          FP.wire(root, offen.asiKey, character, () => { save(); paint(); });
        }

        const add = root.querySelector("#tl-add");
        if (add) add.addEventListener("click", () => {
          if (path.length >= 20) return;
          // Neue Stufe geht an die zuletzt gespielte Klasse - das ist der
          // Normalfall; umstellen laesst sie sich danach in der Zeile selbst.
          note = meldeVerlust(applyPath([...path, path[path.length - 1]]));
          open = { level: path.length + 1 };
          paint();
        });
        const remove = root.querySelector("#tl-remove");
        if (remove) remove.addEventListener("click", () => {
          if (path.length <= 1) return;
          note = meldeVerlust(applyPath(path.slice(0, -1)));
          open = null;
          paint();
        });
      }

      paint();
    },
  };

  window.DND_VIEWS.party = {
    render(_p, root) {
      const chars = STORE.list(CKEY);
      root.innerHTML = `
        <div class="page">
          <p><a class="linklike" href="#/">← Zurück zu meinen Charakteren</a></p>
          <h1 class="ornate">Gruppe</h1>
          <p class="hint">Alle Charaktere dieses Kontos nebeneinander – Trefferpunkte, Rüstungsklasse und Zustände auf einen Blick.</p>
          <div class="vine-divider" aria-hidden="true"></div>
          <div class="party-table-wrap">
            <table class="party-table">
              <thead><tr><th>Name</th><th>Klasse</th><th>Stufe</th><th>TP</th><th>RK</th><th>Zustände</th></tr></thead>
              <tbody>
                ${chars.map((c) => {
                  const d = window.DND_SHEET.derive(c);
                  return `<tr>
                    <td><a href="#/characters/${c.id}">${escapeHtml(c.name)}</a></td>
                    <td>${escapeHtml(d.classLine)}</td>
                    <td>${d.level}</td>
                    <td>${c.hp?.current ?? "–"} / ${c.hp?.max ?? d.snapshot.hitPoints}</td>
                    <td>${d.ac}</td>
                    <td>${escapeHtml((c.conditions || []).join(", ") || "–")}</td>
                  </tr>`;
                }).join("") || '<tr><td colspan="6" class="hint">Keine Charaktere.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>`;
    },
  };

  // Fuer Tests: die Umkehrfunktion des Bogenfelds, die sonst nur ueber ein
  // gerendertes PDF erreichbar waere.
  window.DND_SHEETEDIT = { zerlegeGeschichte };
})();
