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
      // Multiklassen (wizard-intern; wird beim Speichern in `classes[]`
      // zusammengeführt): weitere Klassen neben className/subclass/targetLevel.
      multiclass: [], useStartingGold: false, startingGoldRolled: 0,
      // Attributssteigerungen: flache Map "klasse:stufe" -> {attribut: delta}.
      asiChoices: {},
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
      // Ein onChange-Handler kann vor uns bereits paint() aufgerufen und
      // damit den gesamten Schritt (inkl. dieses Pickers) neu gerendert
      // haben - dann existiert unser alter Knoten nicht mehr, nichts zu tun.
      if (!old) return;
      const tmp = document.createElement("div");
      tmp.innerHTML = html();
      old.replaceWith(tmp.firstElementChild);
      mount(root);
    }
    return { html, mount };
  }

  // ------------------------------------------------------- Detail-Renderer
  const storyBlock = (x) => (x.story ? `<h4>Geschichte</h4><div class="note-body">${renderMarkdown(x.story)}</div>` : "");

  const STAT_LABELS = {
    damage: "Schaden", damageType: "Schadensart", properties: "Eigenschaften", special: "Besonderheit",
    range: "Reichweite", armorClass: "Rüstungsklasse", type: "Typ", dexBonus: "Geschicklichkeitsbonus",
    dexBonusMax: "Geschicklichkeitsbonus (max.)", stealthDisadvantage: "Nachteil bei Heimlichkeit",
    twoHandedDamage: "Schaden (zweihändig)", strengthRequirement: "Stärke-Voraussetzung",
    grantsProficiency: "Gewährt Übung", damageBonus: "Schadensbonus", attachesTo: "Passend für",
    charges: "Aufladungen", spells: "Zauber", armorClassBonus: "RK-Bonus",
  };
  const statLabel = (key) => STAT_LABELS[key] || key;
  const statValue = (v) => (typeof v === "boolean" ? (v ? "Ja" : "Nein") : Array.isArray(v) ? v.join(", ") : String(v));

  const detail = {
    race: (r) => `<h3>${escapeHtml(r.name)}</h3>
      <p class="book-meta">${escapeHtml(r.size || "")} · Bewegungsrate ${r.speed ?? "?"} ft · ${escapeHtml(r.source || "")}</p>
      <p><strong>Attributsboni:</strong> ${Object.entries(r.abilityBonuses || {}).map(([k, v]) => {
        const a = R().ABILITIES.find((x) => x.key === k); return `${a ? a.de : k} ${v >= 0 ? "+" : ""}${v}`;
      }).join(", ") || "keine"}</p>
      <div class="note-body">${renderMarkdown(r.description || "")}</div>
      ${(r.traits || []).length ? `<h4>Merkmale</h4><ul>${r.traits.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>` : ""}
      ${storyBlock(r)}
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
      ${storyBlock(c)}
      ${c.attribution ? `<p class="hint">${escapeHtml(c.attribution)}</p>` : ""}`;
    },

    subclass: (s) => `<h3>${escapeHtml(s.name)}</h3>
      <div class="note-body">${renderMarkdown(s.description || "")}</div>
      ${Object.entries(s.featuresByLevel || {}).map(([lvl, f]) => `<p><strong>Stufe ${lvl}:</strong> ${escapeHtml(f.join(", "))}</p>`).join("")}
      ${storyBlock(s)}`,

    background: (b) => `<h3>${escapeHtml(b.name)}</h3>
      <p class="book-meta">${escapeHtml(b.source || "")}</p>
      <div class="note-body">${renderMarkdown(b.description || "")}</div>
      <p><strong>Fertigkeiten:</strong> ${escapeHtml((b.skillProficiencies || []).join(", ") || "–")}</p>
      <p><strong>Ausrüstung:</strong> ${escapeHtml((b.equipment || []).map((e) => `${e.quantity > 1 ? e.quantity + "× " : ""}${R().resolveItem(e.itemSlug).name}`).join(", ") || "–")}</p>
      ${b.feature ? `<p><strong>Merkmal:</strong> ${escapeHtml(b.feature)}</p>` : ""}
      ${storyBlock(b)}
      ${b.attribution ? `<p class="hint">${escapeHtml(b.attribution)}</p>` : ""}`,

    spell: (s) => `<h3>${escapeHtml(s.name)}</h3>
      <p class="book-meta">${s.level === 0 ? "Zaubertrick" : `Grad ${s.level}`} · ${escapeHtml(s.school || "")}</p>
      <p><strong>Wirkzeit:</strong> ${escapeHtml(s.castingTime || "–")}<br/>
         <strong>Reichweite:</strong> ${escapeHtml(s.range || "–")}<br/>
         <strong>Komponenten:</strong> ${escapeHtml(s.components || "–")}<br/>
         <strong>Wirkungsdauer:</strong> ${escapeHtml(s.duration || "–")}</p>
      <div class="note-body">${renderMarkdown(s.description || "")}</div>
      ${storyBlock(s)}
      ${s.attribution ? `<p class="hint">${escapeHtml(s.attribution)}</p>` : ""}`,

    item: (i) => `<h3>${escapeHtml(i.name)}</h3>
      <p class="book-meta">${escapeHtml(i.category || "")} · ${window.DND_LIB.rarityLabel(i.rarity || "common")} · ${escapeHtml(i.cost || "–")} · ${escapeHtml(i.weight || "–")}</p>
      <div class="note-body">${renderMarkdown(i.description || "")}</div>
      ${i.stats && Object.keys(i.stats).length ? `<h4>Werte</h4><ul>${Object.entries(i.stats).map(([k, v]) => `<li>${escapeHtml(statLabel(k))}: ${escapeHtml(statValue(v))}</li>`).join("")}</ul>` : ""}
      ${storyBlock(i)}`,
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

  // --- Erweitert: Startgold statt Startpaket (nur für die erste Klasse) ---
  function rollStartingGold(classSlug) {
    const g = R().STARTING_GOLD[classSlug];
    if (!g) return 0;
    let total = 0;
    for (let i = 0; i < g.dice; i++) total += rollDie(g.sides);
    return total * g.mult;
  }
  function applyStartingGold(draft, on) {
    const starterSlugs = new Set(classEquipment(draft.className).map((e) => e.itemSlug));
    if (on) {
      draft.inventory = (draft.inventory || []).filter((e) => !starterSlugs.has(e.itemSlug));
      draft.startingGoldRolled = rollStartingGold(draft.className);
      draft.currency.gp = (draft.currency.gp || 0) + draft.startingGoldRolled;
      draft.useStartingGold = true;
    } else {
      draft.currency.gp = Math.max(0, (draft.currency.gp || 0) - (draft.startingGoldRolled || 0));
      draft.startingGoldRolled = 0;
      draft.useStartingGold = false;
      draft.inventory = mergeInventory(draft.inventory || [], classEquipment(draft.className));
    }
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
  // Attribute zuerst (der Erweitert-Schritt braucht sie für die
  // Multiklassen-Voraussetzungen), danach optional Erweitert, danach je
  // nach gewählten Klassen Unterklasse(n) und Zauber.
  // Klasseneinträge des Entwurfs im selben Format wie R().classEntries()
  // auf einem gespeicherten Charakter - für ASI-Fälligkeit, Zauber-Sektionen
  // usw. während des Assistenten (vor dem eigentlichen Speichern).
  function draftClassEntries(draft) {
    return [
      { classSlug: draft.className, subclass: draft.subclass, level: draft.targetLevel },
      ...(draft.multiclass || []).map((m) => ({ classSlug: m.classSlug, subclass: m.subclass, level: m.level })),
    ];
  }

  // Aktuelle Attributswerte des Entwurfs: Basis + Volksbonus + bereits
  // gewählte ASI-Boni, gedeckelt bei 20 (wie in sheet-pdf.js derive()).
  function draftScores(draft) {
    const race = D().races.find((r) => r.slug === draft.race);
    const asiBonus = R().asiBonusTotals(draft.asiChoices);
    const scores = {};
    for (const a of R().ABILITIES) {
      const abk = Object.keys(ABK2KEY).find((k) => ABK2KEY[k] === a.key);
      const base = (draft.abilities[abk] || 10) + (race?.abilityBonuses?.[a.key] || 0);
      scores[a.key] = Math.min(20, base + (asiBonus[a.key] || 0));
    }
    return scores;
  }

  function buildSteps(draft) {
    const classSlugs = [draft.className, ...(draft.multiclass || []).map((m) => m.classSlug)];
    const anySubclasses = classSlugs.some((slug) => (D().classes.find((c) => c.slug === slug)?.subclasses || []).length);
    const anyCaster = classSlugs.some((slug) => !!(R().rulesFor(slug) || {}).caster);
    const anyAsi = R().asiSlotsFor(draftClassEntries(draft)).length > 0;
    // "advanced" gehört bewusst NICHT zum Standardfluss - der Schritt ist nur
    // über den Knopf im Attribute-Schritt erreichbar (siehe goDetour).
    const steps = ["abilities"];
    if (anyAsi) steps.push("asi");
    if (anySubclasses) steps.push("subclass");
    steps.push("background", "skills", "languages", "equipment");
    if (anyCaster) steps.push("spells");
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
        // Ein gespeicherter Multiklassen-Charakter trägt seine Klassen in
        // `classes[]`; für den Assistenten wird daraus wieder die erste
        // Klasse (className/subclass/targetLevel) + `multiclass[]` gebaut.
        if (Array.isArray(draft.classes) && draft.classes.length) {
          const [primary, ...rest] = draft.classes;
          draft.className = primary.classSlug;
          draft.subclass = primary.subclass || "";
          draft.targetLevel = primary.level;
          draft.multiclass = rest.map((e) => ({ classSlug: e.classSlug, subclass: e.subclass || "", level: e.level }));
        } else {
          draft.multiclass = draft.multiclass || [];
        }
      } else {
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch { saved = null; }
        draft = saved ? { ...emptyDraft(), ...saved } : emptyDraft();
      }
      let stepKey = null;   // null = Startbildschirm, sonst Schlüssel des Schritts
      let detour = null;    // Abstecher außerhalb des Hauptflusses ("advanced")
      let lastIdx = 0;      // letzte gültige Position, nur als Rückfallebene
      // Nur UI-Zustand, nicht Teil des Entwurfs: welcher ASI-Modus (single/
      // double) gerade je Slot gewählt ist, bevor ein Attribut ausgewählt
      // wurde (sonst ließe sich aus einem leeren `{}` der Modus nicht mehr
      // ablesen).
      const asiMode = {};

      const persist = () => { if (!existingId) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); };
      const save = () => {
        draft.hp.max = draft.hp.max ?? null;
        // Multiklassen final in `classes[]` zusammenführen; className/
        // subclass/targetLevel bleiben als rückwärtskompatibler Spiegel
        // erhalten (erste Klasse bzw. Gesamtstufe) - siehe DND_RULES.classEntries.
        if ((draft.multiclass || []).length) {
          draft.classes = [
            { classSlug: draft.className, subclass: draft.subclass || "", level: draft.targetLevel },
            ...draft.multiclass.map((m) => ({ classSlug: m.classSlug, subclass: m.subclass || "", level: m.level })),
          ];
          draft.targetLevel = draft.classes.reduce((sum, e) => sum + e.level, 0);
        } else {
          delete draft.classes;
        }
        delete draft.multiclass;
        STORE.upsert(CKEY, draft);
        if (!existingId) localStorage.removeItem(DRAFT_KEY);
      };

      function frame(title, bodyHtml, opts = {}) {
        const steps = buildSteps(draft);
        const idx = detour ? -1 : steps.indexOf(stepKey);
        const pct = idx < 0 ? 0 : Math.round(((idx + 1) / (steps.length + 1)) * 100);
        return `<div class="page wizard-page">
          <div class="wizard-head">
            <h1 class="ornate">${escapeHtml(title)}</h1>
            ${idx >= 0 ? `<div class="wizard-progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
                 <div class="wizard-progress-bar" style="width:${pct}%"></div>
                 <span class="wizard-progress-label">Schritt ${idx + 1} von ${steps.length}</span>
               </div>` : ""}
            ${detour ? '<span class="wizard-progress-label">Optionaler Abstecher – dein Fortschritt bleibt erhalten.</span>' : ""}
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

      // Die Schrittliste wird bei JEDEM Rendern neu berechnet und enthält je
      // nach Entwurf unterschiedlich viele Einträge (ASI, Unterklasse und
      // Zauber kommen und gehen). Ein reiner Zahlenindex zeigt danach auf
      // einen ANDEREN Schritt - deshalb merken wir uns den Schlüsselnamen und
      // nutzen die Position nur als Rückfallebene, falls der Schritt wegfällt.
      function resolveStep(steps) {
        const i = steps.indexOf(stepKey);
        if (i >= 0) { lastIdx = i; return stepKey; }
        lastIdx = Math.max(0, Math.min(lastIdx, steps.length - 1));
        stepKey = steps[lastIdx];
        return stepKey;
      }

      function paint() {
        persist();
        if (!detour && stepKey === null) return paintStart();
        const steps = buildSteps(draft);
        const key = detour || resolveStep(steps);
        STEP_RENDERERS[key](draft, root, paint, { next, back, save });
      }
      function next() {
        // Ein Abstecher (Erweitert) endet und führt zum Ausgangsschritt zurück.
        if (detour) { detour = null; paint(); return; }
        const steps = buildSteps(draft);
        const i = steps.indexOf(resolveStep(steps));
        stepKey = steps[Math.min(i + 1, steps.length - 1)];
        paint();
      }
      function back() {
        if (detour) { detour = null; paint(); return; }
        const steps = buildSteps(draft);
        const i = steps.indexOf(resolveStep(steps));
        stepKey = i <= 0 ? null : steps[i - 1];
        paint();
      }
      function goDetour(key) { detour = key; paint(); }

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
        root.querySelector("#w-continue").addEventListener("click", () => { stepKey = buildSteps(draft)[0]; paint(); });
      }

      // ---- Einzelne Schritte ----
      const STEP_RENDERERS = {
        // Bündelt alle optionalen Einstellungen (Multiklassen, Startgold).
        // Immer erreichbar, aber vollständig überspringbar - nichts hier ist
        // Pflicht für einen gültigen Charakter.
        advanced(draft, root) {
          // Aktuelle Attributswerte (inkl. Volksboni) für die Multiklassen-
          // Voraussetzungsprüfung.
          const race = D().races.find((r) => r.slug === draft.race);
          const scores = {};
          for (const a of R().ABILITIES) {
            const abk = Object.keys(ABK2KEY).find((k) => ABK2KEY[k] === a.key);
            scores[a.key] = draft.abilities[abk] + (race?.abilityBonuses?.[a.key] || 0);
          }
          const pseudoCharacter = {
            classes: [
              { classSlug: draft.className, subclass: draft.subclass, level: draft.targetLevel },
              ...draft.multiclass.map((m) => ({ classSlug: m.classSlug, subclass: m.subclass, level: m.level })),
            ],
          };
          const totalNow = () => draft.targetLevel + draft.multiclass.reduce((s, m) => s + m.level, 0);
          const primaryCls = D().classes.find((c) => c.slug === draft.className);

          const addedSlugs = new Set(draft.multiclass.map((m) => m.classSlug));
          const candidates = D().classes
            .filter((c) => c.slug !== draft.className && !addedSlugs.has(c.slug))
            .map((c) => ({ cls: c, elig: R().multiclassEligibility(pseudoCharacter, scores, c.slug) }));
          const eligible = candidates.filter((x) => x.elig.ok).map((x) => x.cls);
          const blocked = candidates.filter((x) => !x.elig.ok);

          const addPicker = pickerList({
            items: eligible, selected: [], multi: false,
            meta: (c) => `d${c.hitDie}`,
            detail: detail.class,
            onChange: (slug) => { draft.multiclass.push({ classSlug: slug, subclass: "", level: 1 }); persist(); paint(); },
          });

          const levelRow = (name, level, canDec, canInc, tag) => `<div class="mc-row">
              <span class="mc-name">${escapeHtml(name)}${tag ? ` <span class="hint">${tag}</span>` : ""}</span>
              <div class="mc-stepper">
                <button type="button" class="pb-btn" data-mclvl="${tag ? "primary" : ""}" data-dir="-1" ${canDec ? "" : "disabled"}>−</button>
                <span class="pb-value">${level}</span>
                <button type="button" class="pb-btn" data-mclvl="${tag ? "primary" : ""}" data-dir="1" ${canInc ? "" : "disabled"}>+</button>
              </div>
            </div>`;

          const rules = R().rulesFor(draft.className) || {};
          root.innerHTML = frame("Erweitert", `
            <p class="hint">Optionale Einstellungen - nichts hier ist Pflicht. Deine Änderungen wirken sofort; „Übernehmen und zurück" bringt dich wieder zu den Attributen.</p>

            <h2>Stufe &amp; Multiklassen</h2>
            <p class="hint">Verteile deine Stufen auf mehrere Klassen (5e-Regel: du brauchst mindestens 13 im geforderten Attribut deiner aktuellen <em>und</em> deiner neuen Klasse). Auch ohne Multiklassen kannst du hier die Stufe deines Charakters für Attributssteigerungen und Zauberauswahl setzen.</p>
            <div class="mc-list">
              ${levelRow(primaryCls?.name || draft.className, draft.targetLevel, draft.targetLevel > 1, totalNow() < 20, "(erste Klasse)")}
              ${draft.multiclass.map((m, i) => {
                const cls = D().classes.find((c) => c.slug === m.classSlug);
                return `<div class="mc-row">
                    <span class="mc-name">${escapeHtml(cls?.name || m.classSlug)}</span>
                    <div class="mc-stepper">
                      <button type="button" class="pb-btn" data-mclvl="${i}" data-dir="-1" ${m.level > 1 ? "" : "disabled"}>−</button>
                      <span class="pb-value">${m.level}</span>
                      <button type="button" class="pb-btn" data-mclvl="${i}" data-dir="1" ${totalNow() < 20 ? "" : "disabled"}>+</button>
                    </div>
                    <button type="button" class="link-button" data-mcremove="${i}">entfernen</button>
                  </div>`;
              }).join("")}
            </div>
            ${draft.multiclass.length ? `<p class="hint">Gesamtstufe: <strong>${totalNow()}</strong> / 20</p>` : ""}
            <h3>Klasse hinzufügen</h3>
            ${addPicker.html()}
            ${blocked.length ? `
              <h4>Nicht verfügbar</h4>
              <ul class="mc-blocked">
                ${blocked.map((x) => `<li><span class="mc-name">${escapeHtml(x.cls.name)}</span> — <span class="hint">${escapeHtml(x.elig.reason)}</span></li>`).join("")}
              </ul>` : ""}

            <h2>Startgold statt Ausrüstung</h2>
            <p class="hint">Statt des Startpakets deiner ersten Klasse (${escapeHtml((rules.equipment || []).join(", ") || "–")}) würfelst du Gold aus und kaufst dir deine Ausrüstung frei zusammen.</p>
            <label class="checkbox-row"><input type="checkbox" id="f-gold" ${draft.useStartingGold ? "checked" : ""}/> Startgold verwenden</label>
            ${draft.useStartingGold ? `
              <p class="hint">Ausgewürfelt: <strong>${draft.startingGoldRolled || 0} GM</strong></p>
              <button type="button" class="button secondary" id="w-reroll-gold">🎲 Neu würfeln</button>
            ` : ""}
          `, { hideBack: true, nav: '<button type="button" class="button" id="w-next">✓ Übernehmen und zurück</button>' });

          addPicker.mount(root);
          root.querySelectorAll("[data-mclvl]").forEach((b) => b.addEventListener("click", () => {
            const key = b.dataset.mclvl, dir = Number(b.dataset.dir);
            if (key === "primary") {
              const next = draft.targetLevel + dir;
              if (next < 1 || totalNow() + dir > 20) return;
              draft.targetLevel = next;
            } else {
              const m = draft.multiclass[Number(key)];
              const next = m.level + dir;
              if (next < 1 || totalNow() + dir > 20) return;
              m.level = next;
            }
            persist(); paint();
          }));
          root.querySelectorAll("[data-mcremove]").forEach((b) => b.addEventListener("click", () => {
            draft.multiclass.splice(Number(b.dataset.mcremove), 1); persist(); paint();
          }));
          root.querySelector("#f-gold").addEventListener("change", (e) => { applyStartingGold(draft, e.target.checked); persist(); paint(); });
          const reroll = root.querySelector("#w-reroll-gold");
          if (reroll) reroll.addEventListener("click", () => {
            draft.currency.gp = Math.max(0, (draft.currency.gp || 0) - (draft.startingGoldRolled || 0));
            draft.startingGoldRolled = rollStartingGold(draft.className);
            draft.currency.gp += draft.startingGoldRolled;
            persist(); paint();
          });
          wire(root);
        },

        // Attributssteigerungen (ASI): ein Abschnitt pro fälligem Slot
        // (Klasse:Stufe), mit Wahl zwischen +2/ein Attribut und +1/zwei
        // Attribute. Kein Attribut kann über 20 steigen.
        asi(draft, root) {
          const slots = R().asiSlotsFor(draftClassEntries(draft));
          const classNameFor = (slug) => D().classes.find((c) => c.slug === slug)?.name || slug;

          function scoresWithout(slotKey) {
            const copy = { ...draft, asiChoices: { ...draft.asiChoices } };
            delete copy.asiChoices[slotKey];
            return draftScores(copy);
          }

          root.innerHTML = frame("Attributssteigerungen", `
            <p class="hint">Auf bestimmten Klassenstufen darfst du deine Attribute verbessern: entweder +2 auf ein Attribut oder +1 auf zwei verschiedene Attribute. Kein Attribut kann so über 20 steigen.</p>
            ${slots.map((slot) => {
              const choice = draft.asiChoices[slot.key] || {};
              const chosenKeys = Object.keys(choice);
              if (!asiMode[slot.key]) asiMode[slot.key] = chosenKeys.length === 2 ? "double" : "single";
              const mode = asiMode[slot.key];
              const base = scoresWithout(slot.key);
              return `<div class="mc-row asi-slot">
                <div class="asi-slot-head"><span class="mc-name">${escapeHtml(classNameFor(slot.classSlug))} Stufe ${slot.level}</span></div>
                <div class="asi-mode-row">
                  <label><input type="radio" name="mode-${slot.key}" value="single" ${mode === "single" ? "checked" : ""}/> +2 auf ein Attribut</label>
                  <label><input type="radio" name="mode-${slot.key}" value="double" ${mode === "double" ? "checked" : ""}/> +1 auf zwei Attribute</label>
                </div>
                ${mode === "single" ? `
                  <select data-asi-single="${slot.key}">
                    <option value="">– wählen –</option>
                    ${R().ABILITIES.map((a) => `<option value="${a.key}" ${chosenKeys[0] === a.key ? "selected" : ""} ${base[a.key] >= 20 && chosenKeys[0] !== a.key ? "disabled" : ""}>${a.de} (${base[a.key]}${base[a.key] >= 20 ? " – bereits 20" : ""})</option>`).join("")}
                  </select>` : ""}
                ${mode === "double" ? `
                  <div class="asi-double-row">
                    ${R().ABILITIES.map((a) => `<label class="checkbox-row"><input type="checkbox" data-asi-double="${slot.key}" value="${a.key}" ${chosenKeys.includes(a.key) ? "checked" : ""} ${(base[a.key] >= 20 || (chosenKeys.length >= 2 && !chosenKeys.includes(a.key))) ? "disabled" : ""}/> ${a.de} (${base[a.key]})</label>`).join("")}
                  </div>` : ""}
              </div>`;
            }).join("")}
          `, { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });

          slots.forEach((slot) => {
            root.querySelectorAll(`input[name="mode-${slot.key}"]`).forEach((r) => r.addEventListener("change", (e) => {
              asiMode[slot.key] = e.target.value;
              draft.asiChoices[slot.key] = {};
              persist(); paint();
            }));
            const single = root.querySelector(`[data-asi-single="${slot.key}"]`);
            if (single) single.addEventListener("change", (e) => {
              draft.asiChoices[slot.key] = e.target.value ? { [e.target.value]: 2 } : {};
              persist(); paint();
            });
            root.querySelectorAll(`[data-asi-double="${slot.key}"]`).forEach((cb) => cb.addEventListener("change", () => {
              const checked = Array.from(root.querySelectorAll(`[data-asi-double="${slot.key}"]:checked`)).map((el) => el.value).slice(0, 2);
              const obj = {};
              checked.forEach((k) => { obj[k] = 1; });
              draft.asiChoices[slot.key] = obj;
              persist(); paint();
            }));
          });
          wire(root);
        },

        subclass(draft, root) {
          // Bei Multiklassen bekommt jede Klasse mit eigenen Unterklassen
          // einen eigenen Abschnitt.
          const classRefs = [
            { slug: draft.className, get: () => draft.subclass, set: (v) => { draft.subclass = v; } },
            ...draft.multiclass.map((m) => ({ slug: m.classSlug, get: () => m.subclass, set: (v) => { m.subclass = v; } })),
          ];
          const sections = classRefs.map((ref) => {
            const cls = D().classes.find((c) => c.slug === ref.slug);
            const subs = cls?.subclasses || [];
            if (!subs.length) return null;
            const lvl = R().rulesFor(ref.slug)?.subclassLevel || 3;
            const picker = pickerList({
              items: subs, selected: ref.get(), detail: detail.subclass,
              onChange: (slug) => { ref.set(slug); persist(); },
            });
            return { cls, lvl, picker };
          }).filter(Boolean);

          root.innerHTML = frame("Unterklasse", sections.map((s) => `
              <h3>${escapeHtml(s.cls.name)}</h3>
              <p class="hint">Ab Stufe ${s.lvl} verfügbar. Du kannst sie schon jetzt festlegen.</p>
              ${s.picker.html()}
            `).join('<div class="vine-divider" aria-hidden="true"></div>'),
            { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });
          sections.forEach((s) => s.picker.mount(root));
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
          `, { nav: '<button type="button" class="button secondary" id="w-advanced">⚙ Erweiterte Optionen</button><button type="button" class="button" id="w-next">Weiter →</button>' });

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
          const mcSkillKeys = () => draft.multiclass.map((m) => m.skillProficiency).filter(Boolean);
          const options = R().SKILLS.filter((s) => (choices.from || []).includes(s.key) && !fromBg.has(s.key));
          const primaryChosen = (draft.skillProficiencies || []).filter((k) => !fromBg.has(k) && !mcSkillKeys().includes(k));

          const syncFlat = () => { draft.skillProficiencies = [...new Set([...primaryChosen, ...fromBg, ...mcSkillKeys()])]; };

          const primaryPicker = pickerList({
            items: options.map((s) => ({ slug: s.key, name: s.de, ability: s.ability })),
            selected: primaryChosen, multi: true, max: choices.count,
            meta: (s) => R().ABILITIES.find((a) => a.key === s.ability)?.abk || "",
            detail: (s) => `<h3>${escapeHtml(s.name)}</h3><p class="book-meta">Attribut: ${escapeHtml(R().ABILITIES.find((a) => a.key === s.ability)?.de || "")}</p>
                            <p>Bei einer Probe auf ${escapeHtml(s.name)} addierst du deinen Übungsbonus, wenn du darin geübt bist.</p>`,
            onChange: (list) => { primaryChosen.length = 0; primaryChosen.push(...list); syncFlat(); persist(); },
          });

          // Multiklassen-Fertigkeit: Barde/Waldläufer/Schurke gewähren beim
          // Quereinstieg eine zusätzliche Fertigkeit aus ihrer eigenen Liste.
          const mcSections = draft.multiclass.map((m, i) => {
            const mc = R().MULTICLASS_PROFS[m.classSlug];
            if (!mc?.skillChoices) return null;
            const cls = D().classes.find((c) => c.slug === m.classSlug);
            const taken = new Set([...fromBg, ...primaryChosen, ...mcSkillKeys().filter((k) => k !== m.skillProficiency)]);
            const opts = mc.skillChoices.from.filter((k) => !taken.has(k));
            const picker = pickerList({
              items: opts.map((k) => { const s = R().SKILLS.find((x) => x.key === k); return { slug: k, name: s.de }; }),
              selected: m.skillProficiency || "", multi: false,
              detail: (s) => `<h3>${escapeHtml(s.name)}</h3>`,
              onChange: (slug) => { m.skillProficiency = slug; syncFlat(); persist(); },
            });
            return { cls, picker };
          }).filter(Boolean);

          root.innerHTML = frame("Fertigkeiten", `
            ${fromBg.size ? `<p class="hint">Durch deinen Hintergrund bereits geübt: <strong>${[...fromBg].map((k) => R().SKILLS.find((s) => s.key === k).de).join(", ")}</strong></p>` : ""}
            <p class="hint">Wähle ${choices.count} weitere Fertigkeit(en) deiner ersten Klasse (${escapeHtml(D().classes.find((c) => c.slug === draft.className)?.name || "")}).</p>
            ${primaryPicker.html()}
            ${mcSections.map((s) => `<h3>${escapeHtml(s.cls?.name || "")} (Multiklassen-Fertigkeit)</h3>${s.picker.html()}`).join("")}
          `, { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });
          primaryPicker.mount(root);
          mcSections.forEach((s) => s.picker.mount(root));
          wire(root);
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
            ${draft.useStartingGold
              ? `<p class="hint">Du hast <strong>${draft.startingGoldRolled || 0} GM</strong> Startkapital statt eines Startpakets gewürfelt (Schritt „Erweitert"). Kaufe dir unten deine Ausrüstung zusammen.</p>`
              : `<p class="hint">Deine Klasse startet üblicherweise mit: <strong>${escapeHtml((rules.equipment || []).join(", ") || "–")}</strong></p>`}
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
          // Bei Multiklassen bekommt jede zauberwirkende Klasse einen
          // eigenen Abschnitt mit ihren eigenen Limits (Zauber/Zaubertricks
          // richten sich immer nach der Stufe der jeweiligen Klasse).
          const classRefs = [
            { slug: draft.className, level: draft.targetLevel },
            ...draft.multiclass.map((m) => ({ slug: m.classSlug, level: m.level })),
          ];
          const casterRefs = classRefs.filter((r) => !!(R().rulesFor(r.slug) || {}).caster);

          const scores = draftScores(draft);
          const sections = casterRefs.map((ref) => {
            const slots = R().spellSlotsFor(ref.slug, ref.level);
            const maxSlot = slots.reduce((m, c, i) => (c > 0 ? i + 1 : m), 0);
            const maxCantrips = R().cantripsFor(ref.slug, ref.level) || 0;
            const casterAbility = (R().rulesFor(ref.slug) || {}).caster?.ability;
            const abilityMod = casterAbility ? window.DND_LIB.abilityMod(scores[casterAbility]) : undefined;
            const maxKnown = R().spellsKnownFor(ref.slug, ref.level, abilityMod);
            const pool = D().spells.filter((s) => (s.classes || []).includes(ref.slug) && (s.level === 0 || s.level <= maxSlot));
            const poolSlugs = new Set(pool.map((s) => s.slug));
            const chosen = (draft.knownSpellIds || []).filter((sl) => poolSlugs.has(sl));
            const picker = pickerList({
              items: pool, selected: chosen, multi: true,
              meta: (s) => (s.level === 0 ? "Trick" : "Grad " + s.level),
              detail: detail.spell,
              onChange: (list) => {
                draft.knownSpellIds = [...(draft.knownSpellIds || []).filter((sl) => !poolSlugs.has(sl)), ...list];
                persist(); paint();
              },
            });
            const cls = D().classes.find((c) => c.slug === ref.slug);
            const chosenCantrips = chosen.filter((sl) => pool.find((s) => s.slug === sl)?.level === 0).length;
            const chosenLeveled = chosen.length - chosenCantrips;
            return { ref, cls, maxSlot, maxCantrips, maxKnown, chosenCantrips, chosenLeveled, picker };
          });

          root.innerHTML = frame("Zauber", sections.map((s) => `
              <h3>${escapeHtml(s.cls?.name || s.ref.slug)} (Stufe ${s.ref.level})</h3>
              <p class="hint"><strong>${s.maxCantrips}</strong> Zaubertricks${s.maxKnown ? `, <strong>${s.maxKnown}</strong> bekannte Zauber` : ", vorbereitete Zauber nach Regelwerk"} · höchster Zaubergrad: ${s.maxSlot || "–"}</p>
              <p class="hint">Gewählt: ${s.chosenCantrips} Zaubertricks, ${s.chosenLeveled} Zauber
                ${s.chosenCantrips > s.maxCantrips ? '<span class="error"> – zu viele Zaubertricks</span>' : ""}
                ${s.maxKnown && s.chosenLeveled > s.maxKnown ? '<span class="error"> – zu viele Zauber</span>' : ""}</p>
              ${sections.length === 1 ? '<button type="button" class="button secondary" id="w-auto-spells">Sinnvolle Auswahl vorschlagen</button>' : ""}
              ${s.picker.html()}
            `).join('<div class="vine-divider" aria-hidden="true"></div>'),
            { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });
          sections.forEach((s) => s.picker.mount(root));
          const autoBtn = root.querySelector("#w-auto-spells");
          if (autoBtn) autoBtn.addEventListener("click", () => { draft.knownSpellIds = autoSpells(draft); persist(); paint(); });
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
          const isMulti = draft.multiclass.length > 0;
          const totalLvl = draft.targetLevel + draft.multiclass.reduce((s, m) => s + m.level, 0);
          const classLabel = isMulti
            ? [{ slug: draft.className, level: draft.targetLevel }, ...draft.multiclass.map((m) => ({ slug: m.classSlug, level: m.level }))]
                .map((e) => `${(D().classes.find((c) => c.slug === e.slug) || {}).name || e.slug} ${e.level}`).join(" / ")
            : `${cls?.name || "–"}${draft.subclass ? " / " + ((cls?.subclasses || []).find((s) => s.slug === draft.subclass)?.name || "") : ""}`;

          root.innerHTML = frame("Zielstufe & Übersicht", `
            ${isMulti
              ? `<p class="hint"><strong>${escapeHtml(classLabel)}</strong> · Gesamtstufe ${totalLvl}. Die Stufenverteilung kannst du im Schritt „Erweitert" ändern.</p>`
              : `<p class="hint">Zum Schluss: Auf welcher Stufe soll dein Charakter ausgespielt werden? Der Bogen wird für diese Stufe erzeugt.</p>
                 <label class="level-pick">Stufe
                   <input type="range" min="1" max="20" value="${draft.targetLevel}" id="f-level"/>
                   <output id="f-level-out">${draft.targetLevel}</output>
                 </label>`}
            <div class="review-grid">
              <div><span class="hint">Name</span><strong>${escapeHtml(draft.name || "–")}</strong></div>
              <div><span class="hint">Klasse</span><strong>${escapeHtml(classLabel)}</strong></div>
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
          if (range) range.addEventListener("input", () => {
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
        if (b) b.addEventListener("click", back);
        const n = root.querySelector("#w-next");
        if (n) n.addEventListener("click", next);
        const skip = root.querySelector("#w-skip");
        if (skip) skip.addEventListener("click", next);
        // Abstecher zu den erweiterten Optionen; kehrt danach hierher zurück.
        const adv = root.querySelector("#w-advanced");
        if (adv) adv.addEventListener("click", () => goDetour("advanced"));
      }

      paint();
    },
  };

  // Für Tests/Wiederverwendung
  window.DND_WIZARD = {
    autoFill, autoSpells, autoAssignAbilities, emptyDraft, backgroundEquipment, classEquipment, mergeInventory,
    pickerList, detail, buildSteps, rollStartingGold, applyStartingGold,
  };
})();
