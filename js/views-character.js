// Charaktere: Dashboard, Detailansicht (mit Bogen-Vorschau), Play-Screen
// (Notizen links, Charakterbogen mittig, Würfel rechts), Inventar, Notizbuch,
// Gruppe. Die Erstellung selbst liegt in js/wizard.js.
(function () {
  const { escapeHtml, renderMarkdown, rollDie, downloadJson } = window.DND_LIB;
  const STORE = window.DND_STORE;
  const CKEY = STORE.KEYS.characters;
  const fmtMod = (m) => (m >= 0 ? `+${m}` : `${m}`);

  // --- Dashboard ---
  window.DND_VIEWS.dashboard = {
    render(_p, root) {
      const chars = STORE.list(CKEY);
      root.innerHTML = `
        <div class="page">
          <div class="detail-header">
            <h1 class="ornate">Meine Charaktere</h1>
            <a class="button" href="#/characters/new">✦ Neuer Charakter</a>
          </div>
          <div class="vine-divider" aria-hidden="true"></div>
          ${chars.length === 0 ? '<p class="hint">Noch keine Charaktere. Der Assistent führt dich Schritt für Schritt durch die Erstellung.</p>' : ""}
          <div class="card-grid">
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
        </div>`;
    },
  };

  // --- Detailansicht: Werte-Überblick + Bogen ---
  window.DND_VIEWS.characterDetail = {
    render(params, root) {
      const [id] = params;
      const character = STORE.get(CKEY, id);
      if (!character) { root.innerHTML = '<p class="error">Charakter nicht gefunden.</p>'; return; }
      const R = window.DND_RULES;
      const d = window.DND_SHEET.derive(character);
      const race = window.DND_DATA.races.find((r) => r.slug === character.race);
      const bg = window.DND_DATA.backgrounds.find((b) => b.slug === character.background);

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
            <a class="button secondary" href="#/characters/${id}/notebook">Notizbuch</a>
            <button class="button secondary danger" id="delete-char">Löschen</button>
          </div>
          <div class="stat-grid">
            <div><span class="hint">Stufe</span><strong>${d.level}</strong></div>
            <div><span class="hint">Übungsbonus</span><strong>${fmtMod(d.pb)}</strong></div>
            <div><span class="hint">Rüstungsklasse</span><strong>${d.ac}</strong></div>
            <div><span class="hint">Trefferpunkte</span><strong>${character.hp?.max ?? d.snapshot.hitPoints}</strong></div>
          </div>
          <div class="ability-grid">
            ${R.ABILITIES.map((a) => `<div class="card ability-stone">
                <div class="hint">${escapeHtml(a.de)}</div>
                <strong>${d.scores[a.key]}</strong>
                <div class="hint">${fmtMod(d.mod(a.key))}</div>
              </div>`).join("")}
          </div>
          <h2 class="ornate">Charakterbogen</h2>
          <div class="sheet-frame" id="sheet-frame"><p class="page-loading">Bogen wird erzeugt…</p></div>
        </div>`;

      renderSheetInto(root.querySelector("#sheet-frame"), character);
      root.querySelector("#dl-pdf").addEventListener("click", () => window.DND_SHEET.download(character));
      root.querySelector("#export-json").addEventListener("click", () => downloadJson(`${character.name || "charakter"}.json`, character));
      root.querySelector("#delete-char").addEventListener("click", () => {
        if (confirm("Charakter wirklich löschen?")) { STORE.remove(CKEY, id); location.hash = "#/"; }
      });
    },
  };

  // Erzeugt den befüllten Bogen und hängt ihn als PDF-Viewer ein.
  let lastUrl = null;
  async function renderSheetInto(container, character) {
    try {
      if (lastUrl) { URL.revokeObjectURL(lastUrl); lastUrl = null; }
      const url = await window.DND_SHEET.toBlobUrl(character);
      lastUrl = url;
      container.innerHTML = `<iframe class="sheet-embed" src="${url}#toolbar=1&view=FitH" title="Charakterbogen von ${escapeHtml(character.name)}"></iframe>`;
    } catch (err) {
      console.error(err);
      container.innerHTML = `<p class="error">Der Charakterbogen konnte nicht erzeugt werden: ${escapeHtml(String(err.message || err))}</p>`;
    }
  }

  // --- Play-Screen: Notizen | Bogen | Würfel ---
  window.DND_VIEWS.playScreen = {
    render(params, root) {
      const [id] = params;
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

      let diceOpen = localStorage.getItem("dnd:diceOpen") !== "0";
      let mobileTab = "sheet";
      let noteTab = "text";
      const save = () => STORE.upsert(CKEY, character);
      const totalHitDice = (d.entries || []).reduce((s, e) => s + e.level, 0);
      const pipsRow = (key, label, total, used) => `<div class="slot-row">
          <span class="slot-label">${escapeHtml(label)}</span>
          <div class="slot-pips">
            ${Array.from({ length: total }).map((_, i) => `<button type="button" class="slot-pip ${i < used ? "used" : ""}" data-slot-key="${key}" data-pip="${i}" aria-label="Platz ${i + 1} ${i < used ? "verbraucht" : "frei"}"></button>`).join("")}
          </div>
        </div>`;
      let refreshTimer = null;
      const refreshSheet = () => {
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => {
          const frame = root.querySelector("#play-sheet");
          if (frame) renderSheetInto(frame, character);
        }, 400);
      };

      function paint() {
        root.innerHTML = `
          <div class="play-shell">
            <header class="play-bar">
              <a class="play-back" href="#/characters/${id}" aria-label="Zurück zum Charakter">←</a>
              <img class="brand-mark" src="icon.svg" alt="" width="24" height="24"/>
              <h1 class="play-title">${escapeHtml(character.name)}</h1>
              <span class="play-bar-meta">${escapeHtml(d.classLine || "")} · Stufe ${d.level}</span>
            </header>
          <div class="play-layout ${diceOpen ? "" : "dice-collapsed"}" data-tab="${mobileTab}">
            <div class="play-tabbar" role="tablist">
              ${[["notes", "📓 Notizen"], ["sheet", "📜 Bogen"], ["inventory", "🎒 Inventar"], ["dice", "🎲 Würfel"]].map(([k, l]) =>
                `<button class="tab ${mobileTab === k ? "active" : ""}" data-mtab="${k}" role="tab" aria-selected="${mobileTab === k}">${l}</button>`).join("")}
            </div>

            <aside class="play-col play-notes" data-col="notes">
              <div class="col-head"><h2 class="ornate">Notizen</h2></div>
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
                        <button class="link-button" data-ndel="${n.id}">löschen</button></header>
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
                        <button class="link-button" data-ndel="${n.id}">löschen</button></header>
                      <img class="note-drawing" src="${n.drawing}" alt="${escapeHtml(n.title)}"/>
                    </article>`).join("") || '<p class="hint">Noch keine Zeichnungen.</p>'}
                </div>`}
            </aside>

            <section class="play-col play-sheet-col" data-col="sheet">
              <div class="col-head">
                <div class="hp-strip">
                  <button class="hp-btn" id="hp-minus" aria-label="Schaden">−</button>
                  <input type="number" id="hp-delta" value="1" min="1" aria-label="Wert"/>
                  <button class="hp-btn" id="hp-plus" aria-label="Heilung">+</button>
                  <span class="hp-display">${character.hp.current} / ${character.hp.max}${character.hp.temp ? ` (+${character.hp.temp})` : ""}</span>
                </div>
                <div class="rest-strip">
                  <button type="button" class="button secondary" id="rest-short">🏕 Kurze Rast</button>
                  <button type="button" class="button secondary" id="rest-long">🌙 Lange Rast</button>
                  <span class="hint hd-counter">Trefferwürfel
                    <button type="button" class="hd-btn" id="hd-minus" aria-label="Trefferwürfel zurückgeben">−</button>
                    ${character.spentHitDice || 0} / ${totalHitDice} verbraucht
                    <button type="button" class="hd-btn" id="hd-plus" aria-label="Trefferwürfel verbrauchen">+</button>
                  </span>
                </div>
                ${(d.castAbility || d.pact) ? `<div class="spell-slots-strip">
                  ${d.slots.map((total, i) => total > 0 ? pipsRow("n" + (i + 1), `Grad ${i + 1}`, total, character.spellSlots?.[i + 1] || 0) : "").join("")}
                  ${d.pact ? pipsRow("pact", `Pakt (Grad ${d.pact.level})`, d.pact.count, character.pactSlotsUsed || 0) : ""}
                </div>` : ""}
              </div>
              <div class="sheet-frame grow" id="play-sheet"><p class="page-loading">Bogen wird erzeugt…</p></div>
            </section>

            <aside class="play-col play-inventory" data-col="inventory">
              <div class="col-head"><h2 class="ornate">Inventar</h2></div>
              <div id="play-inv"></div>
            </aside>

            <aside class="play-col play-dice" data-col="dice">
              <div class="col-head">
                <h2 class="ornate">Würfel</h2>
                <button class="button secondary" id="dice-toggle" aria-expanded="${diceOpen}">${diceOpen ? "▸ Einklappen" : "◂ Ausklappen"}</button>
              </div>
              <div class="dice-panel">
                <div class="dice-grid">
                  ${[4, 6, 8, 10, 12, 20, 100].map((s) => `<button class="die-btn" data-die="${s}">d${s}</button>`).join("")}
                </div>
                <label class="hint">Modifikator <input type="number" id="dice-mod" value="0"/></label>
                <div class="dice-face" id="dice-face">–</div>
                <ul class="dice-history" id="dice-history"></ul>
              </div>
            </aside>
          </div>
          </div>`;

        renderSheetInto(root.querySelector("#play-sheet"), character);
        // Inventaränderungen wirken auf Rüstungsklasse und Ausrüstungsliste
        // des Bogens - deshalb den Bogen danach neu erzeugen.
        inventoryPanel(character, refreshSheet).mount(root.querySelector("#play-inv"));

        root.querySelectorAll("[data-mtab]").forEach((b) => b.addEventListener("click", () => { mobileTab = b.dataset.mtab; paint(); }));
        root.querySelectorAll("[data-ntab]").forEach((b) => b.addEventListener("click", () => { noteTab = b.dataset.ntab; paint(); }));
        root.querySelector("#dice-toggle").addEventListener("click", () => {
          diceOpen = !diceOpen; localStorage.setItem("dnd:diceOpen", diceOpen ? "1" : "0"); paint();
        });

        // Trefferpunkte
        const delta = () => Math.max(1, Number(root.querySelector("#hp-delta").value) || 1);
        root.querySelector("#hp-minus").addEventListener("click", () => {
          let rest = delta();
          if (character.hp.temp > 0) { const used = Math.min(character.hp.temp, rest); character.hp.temp -= used; rest -= used; }
          character.hp.current = Math.max(0, character.hp.current - rest);
          save(); paint();
        });
        root.querySelector("#hp-plus").addEventListener("click", () => {
          character.hp.current = Math.min(character.hp.max, character.hp.current + delta());
          save(); paint();
        });

        // Zauberplätze (inkl. separater Paktmagie) - Klick füllt/leert Plätze
        // bis zu diesem Kästchen, wie ein klassischer Slot-Tracker.
        root.querySelectorAll("[data-slot-key]").forEach((b) => b.addEventListener("click", () => {
          const key = b.dataset.slotKey, i = Number(b.dataset.pip);
          if (key === "pact") {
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

        // Rasten: kurze Rast erholt nur Paktmagie (5e-Sonderregel), lange
        // Rast heilt voll, erholt alle Zauberplätze und die Hälfte (mind. 1)
        // der Trefferwürfel. Beide setzen die Todesrettungswürfe zurück.
        root.querySelector("#rest-short").addEventListener("click", () => {
          if (d.pact) character.pactSlotsUsed = 0;
          character.deathSaves = { successes: 0, failures: 0 };
          save(); paint();
        });
        root.querySelector("#rest-long").addEventListener("click", () => {
          character.hp.current = character.hp.max;
          character.hp.temp = 0;
          character.spellSlots = {};
          if (d.pact) character.pactSlotsUsed = 0;
          const recover = Math.max(1, Math.floor(totalHitDice / 2));
          character.spentHitDice = Math.max(0, (character.spentHitDice || 0) - recover);
          character.deathSaves = { successes: 0, failures: 0 };
          save(); paint();
        });
        root.querySelector("#hd-minus").addEventListener("click", () => {
          character.spentHitDice = Math.max(0, (character.spentHitDice || 0) - 1); save(); paint();
        });
        root.querySelector("#hd-plus").addEventListener("click", () => {
          character.spentHitDice = Math.min(totalHitDice, (character.spentHitDice || 0) + 1); save(); paint();
        });

        // Würfel
        root.querySelectorAll("[data-die]").forEach((b) => b.addEventListener("click", () => {
          const sides = Number(b.dataset.die);
          const m = Number(root.querySelector("#dice-mod").value) || 0;
          const face = root.querySelector("#dice-face");
          face.classList.add("rolling");
          setTimeout(() => {
            const roll = rollDie(sides);
            face.classList.remove("rolling");
            face.textContent = roll + m;
            const li = document.createElement("li");
            li.textContent = `d${sides}${m ? (m > 0 ? "+" + m : m) : ""}: ${roll}${m ? " → " + (roll + m) : ""}`;
            root.querySelector("#dice-history").prepend(li);
          }, 280);
        }));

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
        refreshSheet();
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

  // --- Inventar ---------------------------------------------------------
  // Eine Implementierung für beide Orte: die eigenständige Inventarseite und
  // die Spalte im Spielen-Tab. `mount` hängt die Markup in einen beliebigen
  // Container und verdrahtet ihn; der Aufrufer entscheidet über den Rahmen.
  const kg = (n) => n.toFixed(1).replace(".", ",") + " kg";

  function inventoryPanel(character, onChange) {
    const R = window.DND_RULES;
    let query = "";

    // Die Tragkraft hängt am Stärkewert INKLUSIVE Volksbonus und
    // Attributssteigerungen - deshalb über derive() statt roher abilities.
    function load() {
      const d = window.DND_SHEET.derive(character);
      const cap = R.carryCapacity(d.scores.strength, d.race?.size);
      const carried = R.inventoryWeight(character.inventory);
      const level = carried > cap.heavilyEncumbered ? "over"
        : carried > cap.encumbered ? "heavy" : "ok";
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
        <input type="search" class="inv-search" placeholder="Gegenstand suchen…" value="${escapeHtml(query)}"/>
        ${matches.length ? `<ul class="search-results">${matches.map((i) => `<li><span>${escapeHtml(i.name)}</span><button class="button secondary" data-add="${escapeHtml(i.slug)}">+</button></li>`).join("")}</ul>` : ""}
        <ul class="equip-list">
          ${character.inventory.map((it) => {
            const item = R.resolveItem(it.itemSlug);
            const w = R.parseWeightKg(item?.weight) * Math.max(1, it.quantity || 1);
            return `<li>
              <label class="checkbox-row"><input type="checkbox" data-eq="${it.id}" ${it.equipped ? "checked" : ""}/> angelegt</label>
              <span>${escapeHtml(it.name)}</span>
              <span class="inv-weight hint">${w ? escapeHtml(kg(w)) : "–"}</span>
              <input type="number" min="1" class="qty" data-qty="${it.id}" value="${it.quantity}"/>
              <button class="link-button" data-remove="${it.id}">entfernen</button>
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
      container.querySelectorAll("[data-eq]").forEach((c) => c.addEventListener("change", () => {
        character.inventory.find((x) => x.id === c.dataset.eq).equipped = c.checked; save();
      }));
      container.querySelectorAll("[data-qty]").forEach((c) => c.addEventListener("change", () => {
        character.inventory.find((x) => x.id === c.dataset.qty).quantity = Math.max(1, Number(c.value) || 1);
        STORE.upsert(CKEY, character); repaint();
      }));
      container.querySelectorAll("[data-remove]").forEach((b) => b.addEventListener("click", () => {
        character.inventory = character.inventory.filter((x) => x.id !== b.dataset.remove);
        STORE.upsert(CKEY, character); repaint();
      }));
    }

    return { mount };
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
                    <span>${n.drawing ? "" : `<button class="link-button" data-edit="${n.id}">bearbeiten</button> · `}<button class="link-button" data-del="${n.id}">löschen</button></span>
                  </header>
                  ${n.drawing ? `<img class="note-drawing" src="${n.drawing}" alt="${escapeHtml(n.title)}"/>` : `<div class="note-body">${renderMarkdown(n.body || "")}</div>`}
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
  window.DND_VIEWS.party = {
    render(_p, root) {
      const chars = STORE.list(CKEY);
      root.innerHTML = `
        <div class="page">
          <h1 class="ornate">Gruppe</h1>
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
})();
