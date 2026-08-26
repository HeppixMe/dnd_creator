// Charaktere: Dashboard, Wizard (Max-Level-Build), Detail/Stufen-Ansicht,
// Play-Screen (HP/Währung/Zauberplätze/Würfel), Inventar, Notizbuch, Gruppe.
(function () {
  const { escapeHtml, renderMarkdown, deriveLevelSnapshot, rollDie, downloadJson, classLabel, CONDITIONS } = window.DND_LIB;
  const STORE = window.DND_STORE;
  const CKEY = STORE.KEYS.characters;

  function abilityScore(scores, key) { return scores[key] ?? 10; }
  function mod(score) { return window.DND_LIB.abilityMod(score); }
  function fmtMod(m) { return m >= 0 ? `+${m}` : `${m}`; }

  function newCharacterDraft() {
    return {
      id: STORE.uid(),
      name: "",
      race: "", className: "", background: "",
      abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      maxLevel: 20, targetLevel: 1,
      knownSpellIds: [], levelChoices: [],
      inventory: [], currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
      hp: { current: null, max: null, temp: 0 },
      spellSlots: {}, conditions: [], notes: [], avatarEmoji: "🧙",
      createdAt: new Date().toISOString(),
    };
  }

  // --- Dashboard ---
  window.DND_VIEWS.dashboard = {
    render(_p, root) {
      const chars = STORE.list(CKEY);
      root.innerHTML = `
        <div class="page">
          <div class="detail-header">
            <h1>Meine Charaktere</h1>
            <a class="button" href="#/characters/new">+ Neuer Charakter</a>
          </div>
          ${chars.length === 0 ? '<p class="hint">Noch keine Charaktere. Leg mit "Neuer Charakter" los.</p>' : ""}
          <div class="card-grid">
            ${chars.map((c) => `
              <a class="card character-card" href="#/characters/${c.id}">
                <div class="character-heading">
                  <div class="character-avatar placeholder small">${c.avatarEmoji || "🧙"}</div>
                  <div><strong>${escapeHtml(c.name || "Unbenannt")}</strong><br><span class="hint">${classLabel(c.className)} · Stufe ${c.targetLevel}</span></div>
                </div>
              </a>`).join("")}
          </div>
        </div>`;
    },
  };

  // --- Wizard ---
  window.DND_VIEWS.characterWizard = {
    render(params, root) {
      const existingId = params[0];
      let draft = existingId ? STORE.get(CKEY, existingId) : newCharacterDraft();
      if (!draft) { root.innerHTML = `<p class="error">Charakter nicht gefunden.</p>`; return; }
      draft = JSON.parse(JSON.stringify(draft));
      const races = window.DND_DATA.races, classes = window.DND_DATA.classes, backgrounds = window.DND_DATA.backgrounds;

      function paint() {
        root.innerHTML = `
          <div class="page">
            <h1>${existingId ? "Charakter bearbeiten" : "Neuer Charakter"}</h1>
            <form class="form wizard" id="wizard-form">
              <fieldset>
                <legend>Grunddaten</legend>
                <label>Name <input name="name" value="${escapeHtml(draft.name)}" required/></label>
                <label>Volk <select name="race">${races.map((r) => `<option value="${r.slug}" ${draft.race === r.slug ? "selected" : ""}>${escapeHtml(r.name)}${r.isHomebrew ? " (Homebrew)" : ""}</option>`).join("")}</select></label>
                <label>Klasse <select name="className">${classes.map((c) => `<option value="${c.slug}" ${draft.className === c.slug ? "selected" : ""}>${escapeHtml(c.name)}${c.isHomebrew ? " (Homebrew)" : ""}</option>`).join("")}</select></label>
                <label>Hintergrund <select name="background">${backgrounds.map((b) => `<option value="${b.slug}" ${draft.background === b.slug ? "selected" : ""}>${escapeHtml(b.name)}${b.isHomebrew ? " (Homebrew)" : ""}</option>`).join("")}</select></label>
              </fieldset>
              <fieldset>
                <legend>Attribute (Standard-Array: 15,14,13,12,10,8)</legend>
                <div class="ability-grid">
                  ${["str", "dex", "con", "int", "wis", "cha"].map((a) => `
                    <label>${a.toUpperCase()} <input type="number" name="ab_${a}" min="1" max="30" value="${draft.abilities[a]}"/></label>
                  `).join("")}
                </div>
                <button type="button" class="button secondary" id="std-array">Standard-Array anwenden</button>
                <button type="button" class="button secondary" id="quick-create">Schnellerstellung (Defaults)</button>
              </fieldset>
              <fieldset>
                <legend>Zielstufe (Anzeige/Export)</legend>
                <label>Stufe <input type="number" name="targetLevel" min="1" max="20" value="${draft.targetLevel}"/></label>
                <p class="hint">Der Charakter wird intern immer als voll ausgebauter Stufe-20-Build gespeichert. Die Zielstufe bestimmt nur, was auf der Detailseite/Export sichtbar ist.</p>
              </fieldset>
              <div class="cta-row">
                <button type="submit" class="button">Speichern</button>
                <a class="button secondary" href="${existingId ? "#/characters/" + existingId : "#/"}">Abbrechen</a>
              </div>
            </form>
          </div>`;

        const form = root.querySelector("#wizard-form");
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          draft.name = fd.get("name").trim() || "Unbenannt";
          draft.race = fd.get("race"); draft.className = fd.get("className"); draft.background = fd.get("background");
          for (const a of ["str", "dex", "con", "int", "wis", "cha"]) draft.abilities[a] = Number(fd.get(`ab_${a}`)) || 10;
          draft.targetLevel = Math.max(1, Math.min(20, Number(fd.get("targetLevel")) || 1));
          STORE.upsert(CKEY, draft);
          location.hash = `#/characters/${draft.id}`;
        });
        root.querySelector("#std-array").addEventListener("click", () => {
          const order = ["str", "dex", "con", "int", "wis", "cha"];
          const values = [15, 14, 13, 12, 10, 8];
          order.forEach((a, i) => { draft.abilities[a] = values[i]; });
          paint();
        });
        root.querySelector("#quick-create").addEventListener("click", () => {
          if (!draft.race) draft.race = races[0]?.slug || "";
          if (!draft.className) draft.className = classes[0]?.slug || "";
          if (!draft.background) draft.background = backgrounds[0]?.slug || "";
          const order = ["str", "dex", "con", "int", "wis", "cha"];
          const values = [15, 14, 13, 12, 10, 8];
          order.forEach((a, i) => { draft.abilities[a] = values[i]; });
          if (!draft.name) draft.name = window.DND_LIB.generateNpcName("human");
          draft.targetLevel = draft.targetLevel || 1;
          paint();
        });
      }
      paint();
    },
  };

  // --- Character Detail ---
  window.DND_VIEWS.characterDetail = {
    render(params, root) {
      const [id] = params;
      const character = STORE.get(CKEY, id);
      if (!character) { root.innerHTML = `<p class="error">Charakter nicht gefunden.</p>`; return; }
      const classData = window.DND_DATA.classes.find((c) => c.slug === character.className);
      let level = character.targetLevel || 1;

      function paint() {
        const snap = deriveLevelSnapshot(character, classData, level);
        root.innerHTML = `
          <div class="page">
            <div class="character-heading">
              <div class="character-avatar placeholder">${character.avatarEmoji || "🧙"}</div>
              <div>
                <h1>${escapeHtml(character.name)}</h1>
                <p class="hint">${classLabel(character.className)} · ${escapeHtml((window.DND_DATA.races.find(r=>r.slug===character.race)||{}).name || "-")} · ${escapeHtml((window.DND_DATA.backgrounds.find(b=>b.slug===character.background)||{}).name || "-")}</p>
              </div>
            </div>
            <div class="level-controls">
              <label>Angezeigte Stufe <input type="number" id="level-input" min="1" max="${character.maxLevel}" value="${level}" style="width:5rem"/></label>
              <button class="button secondary" id="export-json">JSON exportieren</button>
              <button class="button secondary" id="export-print">Drucken / PDF</button>
              <a class="button secondary" href="#/characters/${id}/edit">Bearbeiten</a>
              <a class="button secondary" href="#/characters/${id}/play">Play-Screen</a>
              <a class="button secondary" href="#/characters/${id}/inventory">Inventar</a>
              <a class="button secondary" href="#/characters/${id}/notebook">Notizbuch</a>
              <button class="button secondary" id="delete-char" style="color:#ff8080">Löschen</button>
            </div>
            <div class="stat-grid">
              <div>Stufe<br>${snap.level}</div>
              <div>ÜB<br>${fmtMod(snap.proficiencyBonus)}</div>
              <div>TP<br>${snap.hitPoints}</div>
              <div>Trefferwürfel<br>d${classData?.hitDie ?? 8}</div>
            </div>
            <div class="ability-grid">
              ${["str", "dex", "con", "int", "wis", "cha"].map((a) => `<div class="card" style="text-align:center"><div class="hint">${a.toUpperCase()}</div><strong>${abilityScore(character.abilities, a)}</strong><div class="hint">${fmtMod(mod(abilityScore(character.abilities, a)))}</div></div>`).join("")}
            </div>
            <h2>Merkmale bis Stufe ${snap.level}</h2>
            <ul>${snap.features.length ? snap.features.map((f) => `<li>${escapeHtml(String(f))}</li>`).join("") : '<li class="hint">Keine gesonderten Merkmale hinterlegt.</li>'}</ul>
            <h2>Bekannte Zauber</h2>
            <ul>${snap.knownSpellSlugs.length ? snap.knownSpellSlugs.map((s) => { const sp = window.DND_DATA.spells.find(x => x.slug === s); return `<li>${sp ? escapeHtml(sp.name) : s}</li>`; }).join("") : '<li class="hint">Keine Zauber gewählt.</li>'}</ul>
          </div>`;

        root.querySelector("#level-input").addEventListener("change", (e) => { level = Math.max(1, Math.min(character.maxLevel, Number(e.target.value) || 1)); paint(); });
        root.querySelector("#export-json").addEventListener("click", () => downloadJson(`${character.name || "charakter"}-stufe${level}.json`, { ...character, snapshot: snap }));
        root.querySelector("#export-print").addEventListener("click", () => window.print());
        root.querySelector("#delete-char").addEventListener("click", () => {
          if (confirm("Charakter wirklich löschen?")) { STORE.remove(CKEY, id); location.hash = "#/"; }
        });
      }
      paint();
    },
  };

  // --- Play Screen ---
  window.DND_VIEWS.playScreen = {
    render(params, root) {
      const [id] = params;
      const character = STORE.get(CKEY, id);
      if (!character) { root.innerHTML = `<p class="error">Charakter nicht gefunden.</p>`; return; }
      character.hp.max = character.hp.max ?? deriveLevelSnapshot(character, window.DND_DATA.classes.find((c) => c.slug === character.className), character.targetLevel).hitPoints;
      character.hp.current = character.hp.current ?? character.hp.max;

      function save() { STORE.upsert(CKEY, character); }

      function paint() {
        root.innerHTML = `
          <div class="page">
            <div class="detail-header"><h1>Play-Screen: ${escapeHtml(character.name)}</h1><a class="button secondary" href="#/characters/${id}">Zurück</a></div>
            <div class="play-grid">
              <div class="play-card">
                <h2>Trefferpunkte</h2>
                <div class="hp-row"><span class="hp-display">${character.hp.current} / ${character.hp.max}</span>${character.hp.temp ? `<span class="hint">(+${character.hp.temp} temp)</span>` : ""}</div>
                <div class="damage-heal-row">
                  <input type="number" id="dmg-amount" min="0" value="1"/>
                  <button class="button secondary" id="dmg-btn">Schaden</button>
                  <button class="button secondary" id="heal-btn">Heilen</button>
                </div>
                <div class="short-rest-row"><label>Temp-TP <input type="number" id="temp-hp" value="${character.hp.temp || 0}" min="0"/></label>
                  <button class="button secondary" id="short-rest">Kurze Rast (volle TP)</button></div>
                <div class="tag-row" style="margin-top:.5rem">
                  ${CONDITIONS.map((c) => `<button class="condition-chip ${character.conditions.includes(c) ? "active" : ""}" data-cond="${c}">${c}</button>`).join("")}
                </div>
              </div>
              <div class="play-card">
                <h2>Währung</h2>
                <div class="currency-row">
                  ${["pp", "gp", "ep", "sp", "cp"].map((c) => `<label>${c.toUpperCase()} <input type="number" min="0" data-cur="${c}" value="${character.currency[c] || 0}"/></label>`).join("")}
                </div>
              </div>
              <div class="play-card">
                <h2>Würfel</h2>
                <div class="dice-roller">
                  <div class="dice-controls">
                    <select id="dice-sides">${[4, 6, 8, 10, 12, 20, 100].map((s) => `<option value="${s}">d${s}</option>`).join("")}</select>
                    <input type="number" id="dice-mod" value="0"/>
                    <button class="button" id="dice-roll">Würfeln</button>
                  </div>
                  <div class="dice-face" id="dice-face">-</div>
                  <ul class="dice-history" id="dice-history"></ul>
                </div>
              </div>
            </div>
          </div>`;

        root.querySelector("#dmg-btn").addEventListener("click", () => {
          const amt = Number(root.querySelector("#dmg-amount").value) || 0;
          let remaining = amt;
          if (character.hp.temp > 0) { const used = Math.min(character.hp.temp, remaining); character.hp.temp -= used; remaining -= used; }
          character.hp.current = Math.max(0, character.hp.current - remaining);
          save(); paint();
        });
        root.querySelector("#heal-btn").addEventListener("click", () => {
          const amt = Number(root.querySelector("#dmg-amount").value) || 0;
          character.hp.current = Math.min(character.hp.max, character.hp.current + amt);
          save(); paint();
        });
        root.querySelector("#temp-hp").addEventListener("change", (e) => { character.hp.temp = Math.max(0, Number(e.target.value) || 0); save(); });
        root.querySelector("#short-rest").addEventListener("click", () => { character.hp.current = character.hp.max; save(); paint(); });
        root.querySelectorAll("[data-cond]").forEach((btn) => btn.addEventListener("click", () => {
          const c = btn.dataset.cond;
          const idx = character.conditions.indexOf(c);
          if (idx >= 0) character.conditions.splice(idx, 1); else character.conditions.push(c);
          save(); paint();
        }));
        root.querySelectorAll("[data-cur]").forEach((inp) => inp.addEventListener("change", (e) => {
          character.currency[inp.dataset.cur] = Math.max(0, Number(e.target.value) || 0); save();
        }));
        root.querySelector("#dice-roll").addEventListener("click", () => {
          const sides = Number(root.querySelector("#dice-sides").value);
          const modVal = Number(root.querySelector("#dice-mod").value) || 0;
          const face = root.querySelector("#dice-face");
          face.classList.add("rolling");
          setTimeout(() => {
            const roll = rollDie(sides);
            face.classList.remove("rolling");
            face.textContent = roll + modVal;
            const hist = root.querySelector("#dice-history");
            const li = document.createElement("li");
            li.textContent = `d${sides}${modVal ? (modVal >= 0 ? "+" + modVal : modVal) : ""}: ${roll}${modVal ? " → " + (roll + modVal) : ""}`;
            hist.prepend(li);
          }, 300);
        });
      }
      paint();
    },
  };

  // --- Inventory ---
  window.DND_VIEWS.inventory = {
    render(params, root) {
      const [id] = params;
      const character = STORE.get(CKEY, id);
      if (!character) { root.innerHTML = `<p class="error">Charakter nicht gefunden.</p>`; return; }
      let query = "";

      function paint() {
        const matches = query ? window.DND_DATA.items.filter((i) => i.name.toLowerCase().includes(query.toLowerCase())).slice(0, 20) : [];
        root.innerHTML = `
          <div class="page">
            <div class="detail-header"><h1>Inventar: ${escapeHtml(character.name)}</h1><a class="button secondary" href="#/characters/${id}">Zurück</a></div>
            <div class="inventory-controls">
              <input type="search" id="item-search" placeholder="Gegenstand suchen..." value="${escapeHtml(query)}"/>
            </div>
            ${matches.length ? `<ul class="search-results">${matches.map((i) => `<li><span>${escapeHtml(i.name)}</span><button class="button secondary" data-add="${i.slug}">+ Hinzufügen</button></li>`).join("")}</ul>` : ""}
            <div class="card-grid">
              ${character.inventory.map((it) => `
                <div class="card inventory-card">
                  <strong>${escapeHtml(it.name)}</strong>
                  <div class="cta-row" style="margin:0">
                    <button class="button secondary" data-dec="${it.id}">-</button>
                    <span>${it.quantity}</span>
                    <button class="button secondary" data-inc="${it.id}">+</button>
                    <button class="button secondary" data-remove="${it.id}">Entfernen</button>
                  </div>
                </div>`).join("") || '<p class="hint">Inventar ist leer.</p>'}
            </div>
          </div>`;

        root.querySelector("#item-search").addEventListener("input", (e) => { query = e.target.value; paint(); });
        root.querySelectorAll("[data-add]").forEach((btn) => btn.addEventListener("click", () => {
          const item = window.DND_DATA.items.find((i) => i.slug === btn.dataset.add);
          const existing = character.inventory.find((it) => it.itemSlug === item.slug);
          if (existing) existing.quantity += 1;
          else character.inventory.push({ id: STORE.uid(), itemSlug: item.slug, name: item.name, quantity: 1 });
          STORE.upsert(CKEY, character); paint();
        }));
        root.querySelectorAll("[data-inc]").forEach((btn) => btn.addEventListener("click", () => {
          const it = character.inventory.find((x) => x.id === btn.dataset.inc); it.quantity += 1; STORE.upsert(CKEY, character); paint();
        }));
        root.querySelectorAll("[data-dec]").forEach((btn) => btn.addEventListener("click", () => {
          const it = character.inventory.find((x) => x.id === btn.dataset.dec); it.quantity = Math.max(1, it.quantity - 1); STORE.upsert(CKEY, character); paint();
        }));
        root.querySelectorAll("[data-remove]").forEach((btn) => btn.addEventListener("click", () => {
          character.inventory = character.inventory.filter((x) => x.id !== btn.dataset.remove); STORE.upsert(CKEY, character); paint();
        }));
      }
      paint();
    },
  };

  // --- Notebook ---
  window.DND_VIEWS.notebook = {
    render(params, root) {
      const [id] = params;
      const character = STORE.get(CKEY, id);
      if (!character) { root.innerHTML = `<p class="error">Charakter nicht gefunden.</p>`; return; }
      character.notes = character.notes || [];
      let editingId = null;

      function paint() {
        const editing = editingId ? character.notes.find((n) => n.id === editingId) : null;
        root.innerHTML = `
          <div class="page">
            <div class="detail-header"><h1>Notizbuch: ${escapeHtml(character.name)}</h1><a class="button secondary" href="#/characters/${id}">Zurück</a></div>
            <form class="form" id="note-form">
              <label>Titel <input name="title" value="${escapeHtml(editing?.title || "")}" required/></label>
              <label>Inhalt (Markdown: **fett**, *kursiv*, #Überschrift, - Liste) <textarea name="body" rows="6">${escapeHtml(editing?.body || "")}</textarea></label>
              <div class="cta-row">
                <button type="submit" class="button">${editing ? "Speichern" : "Notiz hinzufügen"}</button>
                ${editing ? '<button type="button" class="button secondary" id="cancel-edit">Abbrechen</button>' : ""}
              </div>
            </form>
            <div class="card-grid">
              ${character.notes.map((n) => `
                <div class="card">
                  <div class="detail-header"><strong>${escapeHtml(n.title)}</strong>
                    <span><button class="link-button" data-edit="${n.id}">Bearbeiten</button> · <button class="link-button" data-del="${n.id}">Löschen</button></span>
                  </div>
                  <div class="note-body">${renderMarkdown(n.body)}</div>
                </div>`).join("") || '<p class="hint">Noch keine Notizen.</p>'}
            </div>
          </div>`;

        root.querySelector("#note-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          if (editing) { editing.title = fd.get("title"); editing.body = fd.get("body"); editing.updatedAt = new Date().toISOString(); }
          else character.notes.push({ id: STORE.uid(), title: fd.get("title"), body: fd.get("body"), updatedAt: new Date().toISOString() });
          editingId = null;
          STORE.upsert(CKEY, character); paint();
        });
        const cancel = root.querySelector("#cancel-edit");
        if (cancel) cancel.addEventListener("click", () => { editingId = null; paint(); });
        root.querySelectorAll("[data-edit]").forEach((btn) => btn.addEventListener("click", () => { editingId = btn.dataset.edit; paint(); }));
        root.querySelectorAll("[data-del]").forEach((btn) => btn.addEventListener("click", () => {
          character.notes = character.notes.filter((n) => n.id !== btn.dataset.del); STORE.upsert(CKEY, character); paint();
        }));
      }
      paint();
    },
  };

  // --- Party ---
  window.DND_VIEWS.party = {
    render(_p, root) {
      const chars = STORE.list(CKEY);
      root.innerHTML = `
        <div class="page">
          <h1>Gruppe</h1>
          <p class="hint">Übersicht aller lokal gespeicherten Charaktere.</p>
          <div class="party-table-wrap">
            <table class="party-table">
              <thead><tr><th>Name</th><th>Klasse</th><th>Stufe</th><th>TP</th><th>Zustände</th></tr></thead>
              <tbody>
                ${chars.map((c) => `<tr>
                  <td><a href="#/characters/${c.id}">${escapeHtml(c.name)}</a></td>
                  <td>${classLabel(c.className)}</td>
                  <td>${c.targetLevel}</td>
                  <td>${c.hp?.current ?? "-"} / ${c.hp?.max ?? "-"}</td>
                  <td>${(c.conditions || []).join(", ") || "-"}</td>
                </tr>`).join("") || '<tr><td colspan="5" class="hint">Keine Charaktere.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>`;
    },
  };
})();
