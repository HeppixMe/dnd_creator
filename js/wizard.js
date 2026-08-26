// Mehrstufige Charaktererstellung im Stil eines geführten Assistenten.
// Schritt 0 fragt nur Klasse + Volk und bietet "Automatisch erstellen" oder
// "Fortfahren"; danach folgt je ein eigener Bildschirm pro Entscheidung.
// Alle Auswahllisten sind scrollbar und blenden über das ⓘ-Symbol eine
// Buchseite mit den vollen Regeltexten ein.
(function () {
  const STORE = window.DND_STORE;
  const CKEY = STORE.KEYS.characters;
  const DRAFT_KEY = "dnd:wizardDraft";
  const { escapeHtml, renderMarkdown, generateNpcName, rollDie } = window.DND_LIB;

  const D = () => window.DND_DATA;
  const R = () => window.DND_RULES;

  const ABK = ["str", "dex", "con", "int", "wis", "cha"];
  const ABK2KEY = { str: "strength", dex: "dexterity", con: "constitution", int: "intelligence", wis: "wisdom", cha: "charisma" };

  function emptyDraft() {
    return {
      id: STORE.uid(),
      name: "", className: "", race: "", subclass: "", background: "",
      alignment: "", xp: 0, appearance: "", backstory: "",
      abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      abilityMethod: "array",
      rolledScores: null,
      maxLevel: 20, targetLevel: 1,
      skillProficiencies: [], languages: ["Gemeinsprache"],
      knownSpellIds: [], levelChoices: [], feats: [],
      inventory: [], currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
      hp: { current: null, max: null, temp: 0 },
      spellSlots: {}, conditions: [], notes: [], attunement: [],
      deathSaves: { successes: 0, failures: 0 }, inspiration: false,
      avatarEmoji: "🧝", createdAt: new Date().toISOString(),
    };
  }

  // ---------------------------------------------------------------- Picker
  // Wiederverwendbare Auswahlliste: scrollbar, mit ⓘ-Detailpanel.
  // opts: {items, selected (slug|slug[]), multi, max, detail(item)->html, onChange(next)}
  function pickerList(opts) {
    const id = "pick" + Math.random().toString(36).slice(2, 8);
    const multi = !!opts.multi;
    const selected = new Set(multi ? opts.selected || [] : opts.selected ? [opts.selected] : []);
    let openInfo = null;

    function html() {
      const list = opts.items.map((it) => {
        const on = selected.has(it.slug);
        const disabled = multi && opts.max && !on && selected.size >= opts.max;
        return `<li class="picker-item ${on ? "chosen" : ""} ${disabled ? "disabled" : ""}">
            <button type="button" class="picker-choose" data-slug="${escapeHtml(it.slug)}" ${disabled ? "disabled" : ""}
                    aria-pressed="${on}">
              <span class="picker-name">${escapeHtml(it.name)}</span>
              ${it.isHomebrew ? '<span class="badge">Homebrew</span>' : ""}
              ${opts.meta ? `<span class="picker-meta">${escapeHtml(opts.meta(it))}</span>` : ""}
            </button>
            <button type="button" class="picker-info" data-info="${escapeHtml(it.slug)}"
                    aria-label="Mehr über ${escapeHtml(it.name)}" title="Mehr Informationen">i</button>
          </li>`;
      }).join("");
      const info = openInfo ? opts.items.find((x) => x.slug === openInfo) : null;
      return `<div class="picker" id="${id}">
          <div class="picker-search-row">
            <input type="search" class="picker-search" placeholder="Suchen…" aria-label="Liste durchsuchen"/>
            ${multi && opts.max ? `<span class="picker-count">${selected.size} / ${opts.max}</span>` : ""}
          </div>
          <div class="picker-body">
            <ul class="picker-list">${list || '<li class="hint">Keine Einträge.</li>'}</ul>
            <aside class="picker-detail book-page ${info ? "" : "empty"}">
              ${info ? opts.detail(info) : '<p class="hint">Tippe auf das <strong>ⓘ</strong> neben einem Eintrag, um die Regeln dazu nachzuschlagen.</p>'}
            </aside>
          </div>
        </div>`;
    }

    function mount(root) {
      const el = root.querySelector("#" + id);
      el.querySelectorAll(".picker-choose").forEach((b) => b.addEventListener("click", () => {
        const slug = b.dataset.slug;
        if (multi) {
          if (selected.has(slug)) selected.delete(slug);
          else if (!opts.max || selected.size < opts.max) selected.add(slug);
          opts.onChange([...selected]);
        } else {
          selected.clear(); selected.add(slug);
          opts.onChange(slug);
        }
        rerender(root);
      }));
      el.querySelectorAll(".picker-info").forEach((b) => b.addEventListener("click", () => {
        openInfo = openInfo === b.dataset.info ? null : b.dataset.info;
        rerender(root);
      }));
      const search = el.querySelector(".picker-search");
      search.addEventListener("input", () => {
        const q = search.value.toLowerCase();
        el.querySelectorAll(".picker-item").forEach((li) => {
          const n = li.querySelector(".picker-name").textContent.toLowerCase();
          li.style.display = n.includes(q) ? "" : "none";
        });
      });
    }
    function rerender(root) {
      const old = root.querySelector("#" + id);
      const tmp = document.createElement("div");
      tmp.innerHTML = html();
      old.replaceWith(tmp.firstElementChild);
      mount(root);
    }
    return { html, mount };
  }

  // ------------------------------------------------------- Detail-Renderer
  const detail = {
    race: (r) => `<h3>${escapeHtml(r.name)}</h3>
      <p class="book-meta">${escapeHtml(r.size || "")} · Bewegungsrate ${r.speed ?? "?"} ft · ${escapeHtml(r.source || "")}</p>
      <p><strong>Attributsboni:</strong> ${Object.entries(r.abilityBonuses || {}).map(([k, v]) => {
        const a = R().ABILITIES.find((x) => x.key === k); return `${a ? a.de : k} ${v >= 0 ? "+" : ""}${v}`;
      }).join(", ") || "keine"}</p>
      <div class="note-body">${renderMarkdown(r.description || "")}</div>
      ${(r.traits || []).length ? `<h4>Merkmale</h4><ul>${r.traits.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>` : ""}
      ${r.attribution ? `<p class="hint">${escapeHtml(r.attribution)}</p>` : ""}`,

    class: (c) => {
      const ru = R().rulesFor(c.slug) || {};
      return `<h3>${escapeHtml(c.name)}</h3>
      <p class="book-meta">Trefferwürfel d${c.hitDie} · ${c.spellcasting ? "Zauberwirkend" : "Kein Zauberwirken"} · ${escapeHtml(c.source || "")}</p>
      <div class="note-body">${renderMarkdown(c.description || "")}</div>
      <p><strong>Rettungswürfe:</strong> ${(ru.savingThrows || []).map((k) => R().ABILITIES.find((a) => a.key === k)?.de || k).join(", ") || "–"}</p>
      <p><strong>Rüstung:</strong> ${(ru.armor || []).map((k) => R().ARMOR_LABELS[k]).join(", ") || "keine"}</p>
      <p><strong>Waffen:</strong> ${escapeHtml((ru.weapons || []).join(", ") || "–")}</p>
      <p><strong>Startausrüstung:</strong> ${escapeHtml((ru.equipment || []).join(", ") || "–")}</p>
      ${ru.isFallback ? '<p class="hint">Homebrew-Klasse: Übungen und Ausrüstung sind sinnvoll geschätzt.</p>' : ""}
      ${c.attribution ? `<p class="hint">${escapeHtml(c.attribution)}</p>` : ""}`;
    },

    subclass: (s) => `<h3>${escapeHtml(s.name)}</h3>
      <div class="note-body">${renderMarkdown(s.description || "")}</div>
      ${Object.entries(s.featuresByLevel || {}).map(([lvl, f]) => `<p><strong>Stufe ${lvl}:</strong> ${escapeHtml(f.join(", "))}</p>`).join("")}`,

    background: (b) => `<h3>${escapeHtml(b.name)}</h3>
      <p class="book-meta">${escapeHtml(b.source || "")}</p>
      <div class="note-body">${renderMarkdown(b.description || "")}</div>
      <p><strong>Fertigkeiten:</strong> ${escapeHtml((b.skillProficiencies || []).join(", ") || "–")}</p>
      <p><strong>Ausrüstung:</strong> ${escapeHtml((b.equipment || []).map((e) => `${e.quantity > 1 ? e.quantity + "× " : ""}${R().resolveItem(e.itemSlug).name}`).join(", ") || "–")}</p>
      ${b.feature ? `<p><strong>Merkmal:</strong> ${escapeHtml(b.feature)}</p>` : ""}
      ${b.attribution ? `<p class="hint">${escapeHtml(b.attribution)}</p>` : ""}`,

    spell: (s) => `<h3>${escapeHtml(s.name)}</h3>
      <p class="book-meta">${s.level === 0 ? "Zaubertrick" : `Grad ${s.level}`} · ${escapeHtml(s.school || "")}</p>
      <p><strong>Wirkzeit:</strong> ${escapeHtml(s.castingTime || "–")}<br/>
         <strong>Reichweite:</strong> ${escapeHtml(s.range || "–")}<br/>
         <strong>Komponenten:</strong> ${escapeHtml(s.components || "–")}<br/>
         <strong>Wirkungsdauer:</strong> ${escapeHtml(s.duration || "–")}</p>
      <div class="note-body">${renderMarkdown(s.description || "")}</div>
      ${s.attribution ? `<p class="hint">${escapeHtml(s.attribution)}</p>` : ""}`,

    item: (i) => `<h3>${escapeHtml(i.name)}</h3>
      <p class="book-meta">${escapeHtml(i.category || "")} · ${window.DND_LIB.rarityLabel(i.rarity || "common")} · ${escapeHtml(i.cost || "–")} · ${escapeHtml(i.weight || "–")}</p>
      <div class="note-body">${renderMarkdown(i.description || "")}</div>
      ${i.stats && Object.keys(i.stats).length ? `<h4>Werte</h4><ul>${Object.entries(i.stats).map(([k, v]) => `<li>${escapeHtml(k)}: ${escapeHtml(Array.isArray(v) ? v.join(", ") : String(v))}</li>`).join("")}</ul>` : ""}`,
  };

  // --------------------------------------------------------- Automatik
  // Standard-Array nach Klassenschwerpunkt verteilen.
  function autoAssignAbilities(draft) {
    const cls = D().classes.find((c) => c.slug === draft.className);
    const rules = R().rulesFor(draft.className) || {};
    // Reihenfolge: Hauptattribut, dann das Zauberattribut (bei Halbzauberern
    // wie dem Paladin ein anderes als das Hauptattribut), dann Konstitution,
    // danach die Rettungswurf-Attribute und zuletzt der Rest.
    const primary = cls?.primaryAbility || rules.caster?.ability || cls?.spellcastingAbility || "strength";
    const order = [primary, rules.caster?.ability, "constitution", ...(rules.savingThrows || []),
                   "dexterity", "wisdom", "charisma", "intelligence", "strength"].filter(Boolean);
    const seen = [];
    for (const k of order) if (!seen.includes(k)) seen.push(k);
    R().STANDARD_ARRAY.forEach((score, i) => {
      const key = seen[i];
      const abk = Object.keys(ABK2KEY).find((a) => ABK2KEY[a] === key);
      if (abk) draft.abilities[abk] = score;
    });
  }

  function autoFill(draft) {
    const rules = R().rulesFor(draft.className) || {};
    autoAssignAbilities(draft);
    if (!draft.background) draft.background = D().backgrounds[0]?.slug || "";
    const cls = D().classes.find((c) => c.slug === draft.className);
    if (!draft.subclass && (cls?.subclasses || []).length) draft.subclass = cls.subclasses[0].slug;
    // Fertigkeiten aus der Klassenauswahl auffüllen
    const choices = rules.skillChoices || { count: 2, from: [] };
    draft.skillProficiencies = (choices.from || []).slice(0, choices.count);
    // Sprachen
    draft.languages = ["Gemeinsprache", R().LANGUAGES[1]];
    // Ausrüstung: Klassen-Startpaket + Hintergrund
    draft.inventory = mergeInventory(classEquipment(draft.className), backgroundEquipment(draft.background));
    // Zauber auffüllen
    if (rules.caster) draft.knownSpellIds = autoSpells(draft);
    if (!draft.name) draft.name = generateNpcName(draft.race?.includes("elf") ? "elf" : draft.race?.includes("dwarf") ? "dwarf" : "human");
    if (!draft.alignment) draft.alignment = "Neutral";
    draft.targetLevel = draft.targetLevel || 1;
    return draft;
  }

  function backgroundEquipment(bgSlug) {
    const bg = D().backgrounds.find((b) => b.slug === bgSlug);
    return (bg?.equipment || []).map((e) => {
      const item = R().resolveItem(e.itemSlug);
      return { id: STORE.uid(), itemSlug: item.slug, name: item.name, quantity: e.quantity || 1, equipped: !!e.equipped };
    });
  }

  // Startausrüstung der Klasse – erst dadurch bekommen Kämpfertypen
  // überhaupt Rüstung und Waffen (und damit eine sinnvolle RK).
  function classEquipment(classSlug) {
    const rules = R().rulesFor(classSlug) || {};
    return (rules.startingItems || []).map(([slug, qty, equipped]) => {
      const item = R().resolveItem(slug);
      return { id: STORE.uid(), itemSlug: item.slug, name: item.name, quantity: qty || 1, equipped: !!equipped };
    });
  }

  function mergeInventory(...lists) {
    const out = [];
    for (const entry of lists.flat()) {
      const dup = out.find((x) => x.itemSlug === entry.itemSlug);
      if (dup) dup.quantity += entry.quantity;
      else out.push(entry);
    }
    return out;
  }

  function autoSpells(draft) {
    const rules = R().rulesFor(draft.className);
    if (!rules?.caster) return [];
    const lvl = draft.targetLevel || 1;
    const pool = D().spells.filter((s) => (s.classes || []).includes(draft.className));
    const cantrips = pool.filter((s) => s.level === 0).slice(0, R().cantripsFor(draft.className, lvl) || 2);
    const maxSlot = R().spellSlotsFor(draft.className, lvl).reduce((m, c, i) => (c > 0 ? i + 1 : m), 0);
    const known = R().spellsKnownFor(draft.className, lvl) ?? 6;
    const leveled = pool.filter((s) => s.level > 0 && s.level <= maxSlot).slice(0, known);
    return [...cantrips, ...leveled].map((s) => s.slug);
  }

  // ------------------------------------------------------------- Schritte
  function buildSteps(draft) {
    const rules = R().rulesFor(draft.className) || {};
    const cls = D().classes.find((c) => c.slug === draft.className);
    const steps = [];
    if ((cls?.subclasses || []).length) steps.push("subclass");
    steps.push("abilities", "background", "skills", "languages", "equipment");
    if (rules.caster) steps.push("spells");
    steps.push("details", "review");
    return steps;
  }

  // ------------------------------------------------------------- Ansicht
  window.DND_VIEWS.characterWizard = {
    render(params, root) {
      const existingId = params[0];
      let draft;
      if (existingId) {
        const found = STORE.get(CKEY, existingId);
        if (!found) { root.innerHTML = '<p class="error">Charakter nicht gefunden.</p>'; return; }
        draft = { ...emptyDraft(), ...JSON.parse(JSON.stringify(found)) };
      } else {
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch { saved = null; }
        draft = saved ? { ...emptyDraft(), ...saved } : emptyDraft();
      }
      let stepIndex = -1; // -1 = Startbildschirm

      const persist = () => { if (!existingId) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); };
      const save = () => {
        draft.hp.max = draft.hp.max ?? null;
        STORE.upsert(CKEY, draft);
        if (!existingId) localStorage.removeItem(DRAFT_KEY);
      };

      function frame(title, bodyHtml, opts = {}) {
        const steps = buildSteps(draft);
        const pct = stepIndex < 0 ? 0 : Math.round(((stepIndex + 1) / (steps.length + 1)) * 100);
        return `<div class="page wizard-page">
          <div class="wizard-head">
            <h1 class="ornate">${escapeHtml(title)}</h1>
            ${stepIndex >= 0 ? `<div class="wizard-progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
                 <div class="wizard-progress-bar" style="width:${pct}%"></div>
                 <span class="wizard-progress-label">Schritt ${stepIndex + 1} von ${steps.length}</span>
               </div>` : ""}
          </div>
          <div class="vine-divider" aria-hidden="true"></div>
          ${bodyHtml}
          <div class="vine-divider" aria-hidden="true"></div>
          <div class="wizard-nav">
            ${opts.hideBack ? "" : '<button type="button" class="button secondary" id="w-back">← Zurück</button>'}
            <span class="spacer"></span>
            ${opts.nav || ""}
          </div>
        </div>`;
      }

      function paint() {
        persist();
        if (stepIndex < 0) return paintStart();
        const steps = buildSteps(draft);
        if (stepIndex >= steps.length) stepIndex = steps.length - 1;
        const fn = STEP_RENDERERS[steps[stepIndex]];
        fn(draft, root, paint, { next, back, save });
      }
      function next() { stepIndex++; paint(); }
      function back() { stepIndex--; paint(); }

      // Für Schritt-Renderer sichtbar machen
      const ctx = { paint, next, back, save, frame, get stepIndex() { return stepIndex; } };

      function paintStart() {
        const races = D().races, classes = D().classes;
        const classPicker = pickerList({
          items: classes, selected: draft.className,
          meta: (c) => `d${c.hitDie}`,
          detail: detail.class,
          onChange: (slug) => { draft.className = slug; draft.subclass = ""; persist(); updateButtons(); },
        });
        const racePicker = pickerList({
          items: races, selected: draft.race,
          meta: (r) => r.size || "",
          detail: detail.race,
          onChange: (slug) => { draft.race = slug; persist(); updateButtons(); },
        });
        root.innerHTML = `<div class="page wizard-page">
          <div class="wizard-head"><h1 class="ornate">Neuer Charakter</h1></div>
          <p class="hint">Wähle zunächst nur <strong>Klasse</strong> und <strong>Volk</strong>. Alles Weitere kannst du danach Schritt für Schritt festlegen – oder automatisch erzeugen lassen.</p>
          <div class="vine-divider" aria-hidden="true"></div>
          <div class="start-grid">
            <section><h2>Klasse</h2>${classPicker.html()}</section>
            <section><h2>Volk</h2>${racePicker.html()}</section>
          </div>
          <div class="vine-divider" aria-hidden="true"></div>
          <div class="wizard-nav start-nav">
            <button type="button" class="button secondary" id="w-auto">✦ Automatisch erstellen</button>
            <button type="button" class="button" id="w-continue">Fortfahren →</button>
          </div>
          <p class="hint" id="w-start-hint"></p>
        </div>`;
        classPicker.mount(root); racePicker.mount(root);

        function updateButtons() {
          const ok = !!draft.className && !!draft.race;
          root.querySelector("#w-auto").disabled = !ok;
          root.querySelector("#w-continue").disabled = !ok;
          root.querySelector("#w-start-hint").textContent = ok ? "" : "Bitte Klasse und Volk wählen.";
        }
        updateButtons();

        root.querySelector("#w-auto").addEventListener("click", () => {
          autoFill(draft);
          save();
          location.hash = `#/characters/${draft.id}`;
        });
        root.querySelector("#w-continue").addEventListener("click", () => { stepIndex = 0; paint(); });
      }

      // ---- Einzelne Schritte ----
      const STEP_RENDERERS = {
        subclass(draft, root) {
          const cls = D().classes.find((c) => c.slug === draft.className);
          const subs = cls?.subclasses || [];
          const lvl = R().rulesFor(draft.className)?.subclassLevel || 3;
          const p = pickerList({
            items: subs, selected: draft.subclass, detail: detail.subclass,
            onChange: (slug) => { draft.subclass = slug; persist(); },
          });
          root.innerHTML = frame("Unterklasse", `
            <p class="hint">Deine Unterklasse steht ab Stufe ${lvl} zur Verfügung. Du kannst sie schon jetzt festlegen.</p>
            ${p.html()}`, { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });
          p.mount(root);
          wire(root);
        },

        abilities(draft, root) {
          const method = draft.abilityMethod || "array";
          const used = R().STANDARD_ARRAY.filter((v) => Object.values(draft.abilities).includes(v));
          const pbSpent = ABK.reduce((sum, a) => sum + (R().POINT_BUY_COSTS[draft.abilities[a]] ?? 0), 0);
          const race = D().races.find((r) => r.slug === draft.race);

          const rows = R().ABILITIES.map((a) => {
            const abk = Object.keys(ABK2KEY).find((k) => ABK2KEY[k] === a.key);
            const base = draft.abilities[abk];
            const bonus = race?.abilityBonuses?.[a.key] || 0;
            const total = base + bonus;
            let control;
            if (method === "array") {
              control = `<select data-ab="${abk}">
                  ${[...new Set([...R().STANDARD_ARRAY, base])].sort((x, y) => y - x).map((v) => `<option value="${v}" ${v === base ? "selected" : ""}>${v}</option>`).join("")}
                </select>`;
            } else if (method === "pointbuy") {
              control = `<div class="pb-row">
                  <button type="button" class="pb-btn" data-pb="${abk}" data-dir="-1" ${base <= 8 ? "disabled" : ""}>−</button>
                  <span class="pb-value">${base}</span>
                  <button type="button" class="pb-btn" data-pb="${abk}" data-dir="1" ${base >= 15 ? "disabled" : ""}>+</button>
                </div>`;
            } else {
              control = `<span class="pb-value">${base}</span>`;
            }
            return `<div class="ability-card">
                <div class="ability-name">${escapeHtml(a.de)}</div>
                ${control}
                <div class="ability-total">${total} <span class="hint">(${window.DND_LIB.abilityMod(total) >= 0 ? "+" : ""}${window.DND_LIB.abilityMod(total)})</span></div>
                ${bonus ? `<div class="hint">Volk ${bonus >= 0 ? "+" : ""}${bonus}</div>` : ""}
              </div>`;
          }).join("");

          root.innerHTML = frame("Attribute", `
            <div class="tab-row" role="tablist">
              ${[["array", "Standard-Array"], ["pointbuy", "Punktekauf"], ["roll", "Würfeln"]].map(([k, l]) =>
                `<button type="button" class="tab ${method === k ? "active" : ""}" data-method="${k}" role="tab" aria-selected="${method === k}">${l}</button>`).join("")}
            </div>
            ${method === "array" ? `<p class="hint">Verteile 15, 14, 13, 12, 10, 8 auf die Attribute. Vergeben: ${used.length}/6</p>` : ""}
            ${method === "pointbuy" ? `<p class="hint">27 Punkte. Verbraucht: <strong>${pbSpent}</strong> / ${R().POINT_BUY_BUDGET}${pbSpent > R().POINT_BUY_BUDGET ? ' <span class="error">– zu viel!</span>' : ""}</p>` : ""}
            ${method === "roll" ? `<p class="hint">4W6, niedrigsten Würfel streichen.</p><button type="button" class="button secondary" id="w-roll">🎲 Neu würfeln</button>` : ""}
            <div class="ability-grid-wizard">${rows}</div>
            <button type="button" class="button secondary" id="w-auto-ab">Für ${escapeHtml(D().classes.find((c) => c.slug === draft.className)?.name || "Klasse")} optimal verteilen</button>
          `, { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });

          root.querySelectorAll("[data-method]").forEach((b) => b.addEventListener("click", () => {
            draft.abilityMethod = b.dataset.method;
            if (b.dataset.method === "pointbuy") ABK.forEach((a) => { draft.abilities[a] = Math.max(8, Math.min(15, draft.abilities[a])); });
            persist(); paint();
          }));
          root.querySelectorAll("[data-ab]").forEach((sel) => sel.addEventListener("change", () => {
            draft.abilities[sel.dataset.ab] = Number(sel.value); persist(); paint();
          }));
          root.querySelectorAll("[data-pb]").forEach((b) => b.addEventListener("click", () => {
            const a = b.dataset.pb, dir = Number(b.dataset.dir);
            const nextVal = draft.abilities[a] + dir;
            if (nextVal < 8 || nextVal > 15) return;
            const cost = ABK.reduce((s, k) => s + (R().POINT_BUY_COSTS[k === a ? nextVal : draft.abilities[k]] ?? 0), 0);
            if (dir > 0 && cost > R().POINT_BUY_BUDGET) return;
            draft.abilities[a] = nextVal; persist(); paint();
          }));
          const rollBtn = root.querySelector("#w-roll");
          if (rollBtn) rollBtn.addEventListener("click", () => {
            ABK.forEach((a) => {
              const dice = [rollDie(6), rollDie(6), rollDie(6), rollDie(6)].sort((x, y) => y - x);
              draft.abilities[a] = dice[0] + dice[1] + dice[2];
            });
            persist(); paint();
          });
          root.querySelector("#w-auto-ab").addEventListener("click", () => { autoAssignAbilities(draft); draft.abilityMethod = "array"; persist(); paint(); });
          wire(root);
        },

        background(draft, root) {
          const p = pickerList({
            items: D().backgrounds, selected: draft.background, detail: detail.background,
            onChange: (slug) => {
              draft.background = slug;
              draft.inventory = mergeInventory(classEquipment(draft.className), backgroundEquipment(slug));
              persist();
            },
          });
          root.innerHTML = frame("Hintergrund", `
            <p class="hint">Der Hintergrund schenkt dir Fertigkeiten und Startausrüstung.</p>${p.html()}`,
            { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });
          p.mount(root); wire(root);
        },

        skills(draft, root) {
          const rules = R().rulesFor(draft.className) || {};
          const choices = rules.skillChoices || { count: 2, from: [] };
          const bg = D().backgrounds.find((b) => b.slug === draft.background);
          const fromBg = new Set();
          for (const s of bg?.skillProficiencies || []) { const h = R().skillByName(s); if (h) fromBg.add(h.key); }
          const options = R().SKILLS.filter((s) => (choices.from || []).includes(s.key) && !fromBg.has(s.key));
          const chosen = (draft.skillProficiencies || []).filter((k) => !fromBg.has(k));

          const p = pickerList({
            items: options.map((s) => ({ slug: s.key, name: s.de, ability: s.ability })),
            selected: chosen, multi: true, max: choices.count,
            meta: (s) => R().ABILITIES.find((a) => a.key === s.ability)?.abk || "",
            detail: (s) => `<h3>${escapeHtml(s.name)}</h3><p class="book-meta">Attribut: ${escapeHtml(R().ABILITIES.find((a) => a.key === s.ability)?.de || "")}</p>
                            <p>Bei einer Probe auf ${escapeHtml(s.name)} addierst du deinen Übungsbonus, wenn du darin geübt bist.</p>`,
            onChange: (list) => { draft.skillProficiencies = [...new Set([...list, ...fromBg])]; persist(); },
          });
          root.innerHTML = frame("Fertigkeiten", `
            ${fromBg.size ? `<p class="hint">Durch deinen Hintergrund bereits geübt: <strong>${[...fromBg].map((k) => R().SKILLS.find((s) => s.key === k).de).join(", ")}</strong></p>` : ""}
            <p class="hint">Wähle ${choices.count} weitere Fertigkeit(en) deiner Klasse.</p>
            ${p.html()}`, { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });
          p.mount(root); wire(root);
        },

        languages(draft, root) {
          const p = pickerList({
            items: R().LANGUAGES.map((l) => ({ slug: l, name: l })),
            selected: draft.languages, multi: true, max: 6,
            detail: (l) => `<h3>${escapeHtml(l.name)}</h3><p>Du kannst ${escapeHtml(l.name)} sprechen, lesen und schreiben.</p>`,
            onChange: (list) => { draft.languages = list; persist(); },
          });
          root.innerHTML = frame("Sprachen", `<p class="hint">Die meisten Charaktere beherrschen Gemeinsprache plus ein bis zwei weitere.</p>${p.html()}`,
            { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });
          p.mount(root); wire(root);
        },

        equipment(draft, root) {
          const rules = R().rulesFor(draft.className) || {};
          const inv = draft.inventory || [];
          const p = pickerList({
            items: D().items, selected: [], multi: true, max: 0,
            meta: (i) => i.category || "",
            detail: detail.item,
            onChange: (list) => {
              for (const slug of list) {
                if (inv.some((e) => e.itemSlug === slug)) continue;
                const item = R().resolveItem(slug);
                inv.push({ id: STORE.uid(), itemSlug: item.slug, name: item.name, quantity: 1, equipped: false });
              }
              draft.inventory = inv; persist(); paint();
            },
          });
          root.innerHTML = frame("Ausrüstung", `
            <p class="hint">Deine Klasse startet üblicherweise mit: <strong>${escapeHtml((rules.equipment || []).join(", ") || "–")}</strong></p>
            <h3>Getragen &amp; im Gepäck</h3>
            <ul class="equip-list">
              ${inv.length ? inv.map((e) => `<li>
                  <label class="checkbox-row"><input type="checkbox" data-eq="${e.id}" ${e.equipped ? "checked" : ""}/> angelegt</label>
                  <span>${escapeHtml(e.name)}</span>
                  <input type="number" min="1" value="${e.quantity}" data-qty="${e.id}" class="qty"/>
                  <button type="button" class="link-button" data-del="${e.id}">entfernen</button>
                </li>`).join("") : '<li class="hint">Noch nichts ausgewählt.</li>'}
            </ul>
            <h3>Hinzufügen</h3>
            ${p.html()}`, { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });
          p.mount(root);
          root.querySelectorAll("[data-eq]").forEach((c) => c.addEventListener("change", () => {
            const e = inv.find((x) => x.id === c.dataset.eq); e.equipped = c.checked; persist();
          }));
          root.querySelectorAll("[data-qty]").forEach((c) => c.addEventListener("change", () => {
            const e = inv.find((x) => x.id === c.dataset.qty); e.quantity = Math.max(1, Number(c.value) || 1); persist();
          }));
          root.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => {
            draft.inventory = inv.filter((x) => x.id !== b.dataset.del); persist(); paint();
          }));
          wire(root);
        },

        spells(draft, root) {
          const lvl = draft.targetLevel || 1;
          const slots = R().spellSlotsFor(draft.className, lvl);
          const maxSlot = slots.reduce((m, c, i) => (c > 0 ? i + 1 : m), 0);
          const maxCantrips = R().cantripsFor(draft.className, lvl) || 2;
          const maxKnown = R().spellsKnownFor(draft.className, lvl);
          const pool = D().spells.filter((s) => (s.classes || []).includes(draft.className) && (s.level === 0 || s.level <= maxSlot));
          const p = pickerList({
            items: pool, selected: draft.knownSpellIds, multi: true,
            meta: (s) => (s.level === 0 ? "Trick" : "Grad " + s.level),
            detail: detail.spell,
            onChange: (list) => { draft.knownSpellIds = list; persist(); paint(); },
          });
          const chosenCantrips = draft.knownSpellIds.filter((sl) => pool.find((s) => s.slug === sl)?.level === 0).length;
          const chosenLeveled = draft.knownSpellIds.length - chosenCantrips;
          root.innerHTML = frame("Zauber", `
            <p class="hint">Auf Stufe ${lvl}: <strong>${maxCantrips}</strong> Zaubertricks${maxKnown ? `, <strong>${maxKnown}</strong> bekannte Zauber` : ", vorbereitete Zauber nach Regelwerk"} · höchster Zaubergrad: ${maxSlot || "–"}</p>
            <p class="hint">Gewählt: ${chosenCantrips} Zaubertricks, ${chosenLeveled} Zauber
              ${chosenCantrips > maxCantrips ? '<span class="error"> – zu viele Zaubertricks</span>' : ""}
              ${maxKnown && chosenLeveled > maxKnown ? '<span class="error"> – zu viele Zauber</span>' : ""}</p>
            <button type="button" class="button secondary" id="w-auto-spells">Sinnvolle Auswahl vorschlagen</button>
            ${p.html()}`, { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });
          p.mount(root);
          root.querySelector("#w-auto-spells").addEventListener("click", () => { draft.knownSpellIds = autoSpells(draft); persist(); paint(); });
          wire(root);
        },

        details(draft, root) {
          root.innerHTML = frame("Aussehen & Persönlichkeit", `
            <div class="form">
              <label>Name <input id="f-name" value="${escapeHtml(draft.name)}" placeholder="Wie heißt dein Held?"/></label>
              <button type="button" class="button secondary" id="w-rand-name">🎲 Namen vorschlagen</button>
              <label>Gesinnung
                <select id="f-align">
                  <option value="">– wählen –</option>
                  ${R().ALIGNMENTS.map((a) => `<option ${draft.alignment === a ? "selected" : ""}>${a}</option>`).join("")}
                </select>
              </label>
              <label>Erfahrungspunkte <input type="number" min="0" id="f-xp" value="${draft.xp || 0}"/></label>
              <label>Aussehen <textarea id="f-app" rows="4" placeholder="Statur, Haar, Kleidung, auffällige Merkmale…">${escapeHtml(draft.appearance)}</textarea></label>
              <label>Hintergrundgeschichte &amp; Persönlichkeit <textarea id="f-story" rows="6" placeholder="Woher kommt dein Charakter? Was treibt ihn an?">${escapeHtml(draft.backstory)}</textarea></label>
            </div>`, { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });
          const bind = (sel, key, num) => root.querySelector(sel).addEventListener("input", (e) => {
            draft[key] = num ? Number(e.target.value) || 0 : e.target.value; persist();
          });
          bind("#f-name", "name"); bind("#f-align", "alignment"); bind("#f-xp", "xp", true);
          bind("#f-app", "appearance"); bind("#f-story", "backstory");
          root.querySelector("#f-align").addEventListener("change", (e) => { draft.alignment = e.target.value; persist(); });
          root.querySelector("#w-rand-name").addEventListener("click", () => {
            const r = draft.race || "";
            draft.name = generateNpcName(r.includes("elf") ? "elf" : r.includes("dwarf") ? "dwarf" : r.includes("orc") ? "orc" : "human");
            persist(); paint();
          });
          wire(root);
        },

        review(draft, root) {
          const cls = D().classes.find((c) => c.slug === draft.className);
          const race = D().races.find((r) => r.slug === draft.race);
          const bg = D().backgrounds.find((b) => b.slug === draft.background);
          root.innerHTML = frame("Zielstufe & Übersicht", `
            <p class="hint">Zum Schluss: Auf welcher Stufe soll dein Charakter ausgespielt werden? Der Bogen wird für diese Stufe erzeugt.</p>
            <label class="level-pick">Stufe
              <input type="range" min="1" max="20" value="${draft.targetLevel}" id="f-level"/>
              <output id="f-level-out">${draft.targetLevel}</output>
            </label>
            <div class="review-grid">
              <div><span class="hint">Name</span><strong>${escapeHtml(draft.name || "–")}</strong></div>
              <div><span class="hint">Klasse</span><strong>${escapeHtml(cls?.name || "–")}${draft.subclass ? " / " + escapeHtml((cls?.subclasses || []).find((s) => s.slug === draft.subclass)?.name || "") : ""}</strong></div>
              <div><span class="hint">Volk</span><strong>${escapeHtml(race?.name || "–")}</strong></div>
              <div><span class="hint">Hintergrund</span><strong>${escapeHtml(bg?.name || "–")}</strong></div>
              <div><span class="hint">Gesinnung</span><strong>${escapeHtml(draft.alignment || "–")}</strong></div>
              <div><span class="hint">Fertigkeiten</span><strong>${(draft.skillProficiencies || []).map((k) => R().SKILLS.find((s) => s.key === k)?.de).filter(Boolean).join(", ") || "–"}</strong></div>
              <div><span class="hint">Sprachen</span><strong>${escapeHtml((draft.languages || []).join(", ") || "–")}</strong></div>
              <div><span class="hint">Zauber</span><strong>${(draft.knownSpellIds || []).length || "–"}</strong></div>
              <div><span class="hint">Ausrüstung</span><strong>${(draft.inventory || []).length} Gegenstände</strong></div>
            </div>
            <p id="w-err" class="error"></p>`,
            { nav: '<button type="button" class="button" id="w-finish">✦ Charakterbogen erzeugen</button>' });

          const range = root.querySelector("#f-level");
          range.addEventListener("input", () => {
            draft.targetLevel = Number(range.value);
            root.querySelector("#f-level-out").textContent = draft.targetLevel;
            persist();
          });
          root.querySelector("#w-finish").addEventListener("click", () => {
            if (!draft.name.trim()) {
              root.querySelector("#w-err").textContent = "Bitte gib deinem Charakter einen Namen (Schritt „Aussehen & Persönlichkeit“).";
              return;
            }
            save();
            location.hash = `#/characters/${draft.id}`;
          });
          wire(root);
        },
      };

      function wire(root) {
        const b = root.querySelector("#w-back");
        if (b) b.addEventListener("click", () => { stepIndex--; paint(); });
        const n = root.querySelector("#w-next");
        if (n) n.addEventListener("click", () => { stepIndex++; paint(); });
      }

      paint();
    },
  };

  // Für Tests/Wiederverwendung
  window.DND_WIZARD = { autoFill, autoSpells, autoAssignAbilities, emptyDraft, backgroundEquipment, pickerList, detail };
})();
