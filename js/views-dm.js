// DM-Bereich: Kampagnen-Liste, handgebauter Flow-Graph-Editor (Drag&Drop +
// SVG-Kanten, kein React Flow nötig), Encounter-Builder, Zufallsgeneratoren.
(function () {
  const { escapeHtml, renderMarkdown, calculateEncounterDifficulty, generateNpcName, downloadJson, rollDie } = window.DND_LIB;
  const STORE = window.DND_STORE;
  const CAMPKEY = STORE.KEYS.campaigns;
  const ENCKEY = STORE.KEYS.encounterTemplates;

  window.DND_VIEWS.dmHome = {
    render(_p, root) {
      const campaigns = STORE.list(CAMPKEY);
      root.innerHTML = `
        <div class="page">
          <h1>DM-Bereich</h1>
          <div class="cta-row">
            <a class="button" href="#/dm/campaigns/new">+ Neue Kampagne</a>
            <a class="button secondary" href="#/dm/encounter-builder">Encounter-Builder</a>
            <a class="button secondary" href="#/dm/random-generators">Zufallsgeneratoren</a>
          </div>
          <h2>Kampagnen</h2>
          <div class="card-grid">
            ${campaigns.map((c) => `<a class="card" href="#/dm/campaigns/${c.id}"><strong>${escapeHtml(c.name)}</strong><p class="hint">${(c.board?.cards ?? c.nodes ?? []).length} Karten</p></a>`).join("") || '<p class="hint">Noch keine Kampagnen.</p>'}
          </div>
        </div>`;
    },
  };

  // --- Kampagnen-Leinwand --------------------------------------------------
  // Freie, pan-/zoombare Fläche statt eines festen Flow-Graphen: Freihand-
  // Striche, Linien und Karten liegen alle in denselben Weltkoordinaten und
  // wandern gemeinsam mit `board.view` (x/y/zoom), das eine einzige
  // CSS-transform auf `#dm-world` treibt - Striche und Karten brauchen daher
  // keine getrennte Zoom-Logik.
  //
  // Alte Kampagnen (`{id, name, nodes, edges}`, vor diesem Umbau) werden beim
  // ersten Öffnen einmalig nach `board` migriert, statt zwei Datenformen
  // parallel zu unterstützen - der Aufrufer schreibt das Ergebnis sofort
  // zurück (nicht erst bei der nächsten Bearbeitung), damit der Speicher nie
  // in einem halb migrierten Zustand hängen bleibt.
  function migrateCampaign(c) {
    if (c.board) return c;
    const cards = (c.nodes || []).map((n) => ({
      id: n.id, type: "note", x: n.x || 40, y: n.y || 40, w: 200, h: 120,
      title: n.title || "", body: n.body || "", color: n.color || "#c0392b",
    }));
    const links = (c.edges || []).map((e) => ({ id: e.id, from: e.from, to: e.to }));
    c.board = { cards, links, strokes: [], lines: [], view: { x: 40, y: 40, zoom: 1 } };
    delete c.nodes; delete c.edges;
    return c;
  }

  const TOOLS = [
    { key: "select", label: "Auswahl", icon: "⛶" },
    { key: "pen", label: "Zeichnen", icon: "✏️" },
    { key: "line", label: "Linie", icon: "／" },
    { key: "note", label: "Notiz", icon: "🗒" },
  ];

  window.DND_VIEWS.campaignEditor = {
    render(params, root) {
      const existingId = params[0];
      if (!existingId || existingId === "new") {
        // Sofort auf die echte ID umleiten, damit ein Neuladen (oder ein
        // Lesezeichen) dieselbe Kampagne wiederfindet, statt bei jedem
        // Aufruf von "new" eine weitere leere Kampagne anzulegen.
        const fresh = { id: STORE.uid(), name: "Neue Kampagne", board: { cards: [], links: [], strokes: [], lines: [], view: { x: 40, y: 40, zoom: 1 } } };
        STORE.upsert(CAMPKEY, fresh);
        location.hash = `#/dm/campaigns/${fresh.id}`;
        return;
      }
      let campaign = STORE.get(CAMPKEY, existingId);
      if (!campaign) { root.innerHTML = `<p class="error">Kampagne nicht gefunden.</p>`; return; }
      const hadNoBoard = !campaign.board;
      campaign = migrateCampaign(campaign);
      // Migration sofort schreiben statt auf die nächste Nutzeraktion zu
      // warten - sonst bliebe der Speicher bei einer Kampagne, die nur
      // angeschaut und nie bearbeitet wird, dauerhaft im alten Schema.
      if (hadNoBoard) STORE.upsert(CAMPKEY, campaign);
      const board = campaign.board;

      let activeTool = "select";
      let selectedCardId = null;

      function save() { STORE.upsert(CAMPKEY, campaign); }
      // Fürs Zoomen (viele Radereignisse pro Geste) statt bei jedem Tick zu
      // schreiben: kurz warten, ob noch mehr kommen.
      let saveTimer = null;
      function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); }

      // Bildschirm- zu Weltkoordinaten: die Umkehrung der CSS-transform auf
      // #dm-world (translate(view.x,view.y) scale(view.zoom)).
      function toWorld(clientX, clientY, canvasEl) {
        const r = canvasEl.getBoundingClientRect();
        return {
          x: (clientX - r.left - board.view.x) / board.view.zoom,
          y: (clientY - r.top - board.view.y) / board.view.zoom,
        };
      }

      function strokePath(pts) {
        if (!pts.length) return "";
        return "M " + pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" L ");
      }

      function paint() {
        const selected = board.cards.find((c) => c.id === selectedCardId);
        root.innerHTML = `
          <div class="page dm-editor-page">
            <div class="detail-header">
              <input id="camp-name" class="dm-title-input" value="${escapeHtml(campaign.name)}"/>
              <div class="cta-row" style="margin:0">
                <button class="button secondary" id="export-camp">Exportieren</button>
                <a class="button secondary" href="#/dm">Zurück</a>
              </div>
            </div>
            <div class="dm-editor-layout">
              <div class="dm-toolbar" role="toolbar" aria-label="Werkzeuge">
                ${TOOLS.map((t) => `<button type="button" class="dm-tool ${activeTool === t.key ? "active" : ""}" data-tool="${t.key}" title="${escapeHtml(t.label)}" aria-pressed="${activeTool === t.key}">${t.icon}</button>`).join("")}
              </div>
              <div class="dm-canvas" id="dm-canvas">
                <div class="dm-world" id="dm-world" style="transform:translate(${board.view.x}px,${board.view.y}px) scale(${board.view.zoom})">
                  <svg class="dm-strokes" overflow="visible">
                    ${board.lines.map((l) => `<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" stroke="#e6b95c" stroke-width="${2 / board.view.zoom}"/>`).join("")}
                    ${board.strokes.map((s) => `<path d="${strokePath(s.points)}" fill="none" stroke="${s.color}" stroke-width="${s.width / board.view.zoom}" stroke-linecap="round" stroke-linejoin="round"/>`).join("")}
                  </svg>
                  ${board.cards.map((c) => `
                    <div class="dm-card ${c.id === selectedCardId ? "selected" : ""}" data-card="${c.id}"
                         style="left:${c.x}px;top:${c.y}px;width:${c.w}px;min-height:${c.h}px;border-color:${c.color}">
                      <strong>${escapeHtml(c.title || "Unbenannt")}</strong>
                      ${c.body ? `<p>${escapeHtml(c.body.slice(0, 140))}</p>` : ""}
                    </div>`).join("")}
                </div>
              </div>
              <div class="dm-side-panel">
                ${selected ? `
                  <label>Titel <input id="card-title" value="${escapeHtml(selected.title || "")}"/></label>
                  <label>Notiz <textarea id="card-body" rows="8">${escapeHtml(selected.body || "")}</textarea></label>
                  <label>Farbe <input type="color" id="card-color" value="${selected.color || "#c0392b"}"/></label>
                  <button class="button secondary" id="delete-card" style="color:#ff8080">Karte löschen</button>
                  <div class="note-body">${renderMarkdown(selected.body || "")}</div>
                ` : `<p class="hint">Werkzeug wählen: <strong>Auswahl</strong> zum Verschieben/Zoomen (Mausrad), <strong>Zeichnen</strong> für Freihandlinien, <strong>Linie</strong> für gerade Verbindungen, <strong>Notiz</strong> um eine Karte zu platzieren.</p>`}
              </div>
            </div>
          </div>`;

        root.querySelector("#camp-name").addEventListener("change", (e) => { campaign.name = e.target.value; save(); });
        root.querySelector("#export-camp").addEventListener("click", () => downloadJson(`${campaign.name}.json`, campaign));
        root.querySelectorAll("[data-tool]").forEach((btn) => btn.addEventListener("click", () => {
          activeTool = btn.dataset.tool; selectedCardId = null; paint();
        }));

        if (selected) {
          root.querySelector("#card-title").addEventListener("change", (e) => { selected.title = e.target.value; save(); paint(); });
          root.querySelector("#card-body").addEventListener("change", (e) => { selected.body = e.target.value; save(); paint(); });
          root.querySelector("#card-color").addEventListener("change", (e) => { selected.color = e.target.value; save(); paint(); });
          root.querySelector("#delete-card").addEventListener("click", () => {
            board.cards = board.cards.filter((c) => c.id !== selected.id);
            board.links = board.links.filter((l) => l.from !== selected.id && l.to !== selected.id);
            selectedCardId = null; save(); paint();
          });
        }

        setupCanvasInteraction();
      }

      function setupCanvasInteraction() {
        const canvas = root.querySelector("#dm-canvas");
        const world = root.querySelector("#dm-world");

        // Karten: Ziehen im Auswahl-Werkzeug verschiebt sie in Weltkoordinaten
        // (Bildschirmdelta durch den aktuellen Zoom geteilt, sonst laufen sie
        // beim Herauszoomen schneller als der Zeiger).
        canvas.querySelectorAll(".dm-card").forEach((el) => {
          el.addEventListener("pointerdown", (e) => {
            const cardId = el.dataset.card;
            selectedCardId = cardId;
            if (activeTool !== "select") { paint(); return; }
            e.stopPropagation();
            el.setPointerCapture(e.pointerId);
            const card = board.cards.find((c) => c.id === cardId);
            const startX = e.clientX, startY = e.clientY;
            const origX = card.x, origY = card.y;
            let moved = false;
            const onMove = (ev) => {
              moved = true;
              card.x = origX + (ev.clientX - startX) / board.view.zoom;
              card.y = origY + (ev.clientY - startY) / board.view.zoom;
              el.style.left = card.x + "px"; el.style.top = card.y + "px";
            };
            const onUp = () => {
              el.removeEventListener("pointermove", onMove);
              el.removeEventListener("pointerup", onUp);
              if (moved) save();
              paint();
            };
            el.addEventListener("pointermove", onMove);
            el.addEventListener("pointerup", onUp);
          });
        });

        // Leere Fläche: je nach Werkzeug schwenken, zeichnen, eine Linie
        // ziehen oder eine Notiz platzieren.
        canvas.addEventListener("pointerdown", (e) => {
          if (e.target.closest(".dm-card")) return;
          canvas.setPointerCapture(e.pointerId);

          if (activeTool === "note") {
            const p = toWorld(e.clientX, e.clientY, canvas);
            const id = STORE.uid();
            board.cards.push({ id, type: "note", x: p.x - 100, y: p.y - 20, w: 200, h: 120, title: "Neue Notiz", body: "", color: "#c0392b" });
            selectedCardId = id; activeTool = "select"; save(); paint();
            return;
          }

          if (activeTool === "pen") {
            const start = toWorld(e.clientX, e.clientY, canvas);
            const stroke = { id: STORE.uid(), color: "#e6cf85", width: 3, points: [start] };
            board.strokes.push(stroke);
            const svg = world.querySelector(".dm-strokes");
            const onMove = (ev) => {
              stroke.points.push(toWorld(ev.clientX, ev.clientY, canvas));
              if (svg) svg.innerHTML = board.lines.map((l) => `<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" stroke="#e6b95c" stroke-width="${2 / board.view.zoom}"/>`).join("")
                + board.strokes.map((s) => `<path d="${strokePath(s.points)}" fill="none" stroke="${s.color}" stroke-width="${s.width / board.view.zoom}" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
            };
            const onUp = () => {
              canvas.removeEventListener("pointermove", onMove);
              canvas.removeEventListener("pointerup", onUp);
              save();
            };
            canvas.addEventListener("pointermove", onMove);
            canvas.addEventListener("pointerup", onUp);
            return;
          }

          if (activeTool === "line") {
            const start = toWorld(e.clientX, e.clientY, canvas);
            const line = { id: STORE.uid(), x1: start.x, y1: start.y, x2: start.x, y2: start.y };
            board.lines.push(line);
            const svg = world.querySelector(".dm-strokes");
            const redraw = () => {
              if (svg) svg.innerHTML = board.lines.map((l) => `<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" stroke="#e6b95c" stroke-width="${2 / board.view.zoom}"/>`).join("")
                + board.strokes.map((s) => `<path d="${strokePath(s.points)}" fill="none" stroke="${s.color}" stroke-width="${s.width / board.view.zoom}" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
            };
            const onMove = (ev) => {
              const p = toWorld(ev.clientX, ev.clientY, canvas);
              line.x2 = p.x; line.y2 = p.y; redraw();
            };
            const onUp = () => {
              canvas.removeEventListener("pointermove", onMove);
              canvas.removeEventListener("pointerup", onUp);
              // Winzige Linien (Klick ohne Ziehen) wieder verwerfen.
              if (Math.hypot(line.x2 - line.x1, line.y2 - line.y1) < 4) {
                board.lines = board.lines.filter((l) => l.id !== line.id); redraw();
              }
              save();
            };
            canvas.addEventListener("pointermove", onMove);
            canvas.addEventListener("pointerup", onUp);
            return;
          }

          // Auswahl-Werkzeug auf leerer Fläche: schwenken (pan).
          selectedCardId = null;
          const startX = e.clientX, startY = e.clientY;
          const origX = board.view.x, origY = board.view.y;
          let moved = false;
          const onMove = (ev) => {
            moved = true;
            board.view.x = origX + (ev.clientX - startX);
            board.view.y = origY + (ev.clientY - startY);
            world.style.transform = `translate(${board.view.x}px,${board.view.y}px) scale(${board.view.zoom})`;
          };
          const onUp = () => {
            canvas.removeEventListener("pointermove", onMove);
            canvas.removeEventListener("pointerup", onUp);
            if (moved) { save(); } else { paint(); }
          };
          canvas.addEventListener("pointermove", onMove);
          canvas.addEventListener("pointerup", onUp);
        });

        // Zoom um den Zeiger herum, damit der Punkt unter der Maus stehen bleibt.
        canvas.addEventListener("wheel", (e) => {
          e.preventDefault();
          const r = canvas.getBoundingClientRect();
          const mx = e.clientX - r.left, my = e.clientY - r.top;
          const before = { x: (mx - board.view.x) / board.view.zoom, y: (my - board.view.y) / board.view.zoom };
          const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
          board.view.zoom = Math.max(0.35, Math.min(2.5, board.view.zoom * factor));
          board.view.x = mx - before.x * board.view.zoom;
          board.view.y = my - before.y * board.view.zoom;
          world.style.transform = `translate(${board.view.x}px,${board.view.y}px) scale(${board.view.zoom})`;
          scheduleSave();
        }, { passive: false });
      }

      paint();
    },
  };

  // --- Encounter builder ---
  window.DND_VIEWS.encounterBuilder = {
    render(_p, root) {
      let partyLevels = [1, 1, 1, 1];
      let selectedMonsters = [];
      let query = "";

      function paint() {
        const matches = query ? window.DND_DATA.monsters.filter((m) => m.name.toLowerCase().includes(query.toLowerCase())).slice(0, 15) : [];
        const xpValues = selectedMonsters.flatMap((s) => {
          const xp = window.DND_DATA.monsters.find((m) => m.slug === s.slug)?.xp || 0;
          return Array(s.qty).fill(xp);
        });
        const result = calculateEncounterDifficulty(partyLevels, xpValues);
        root.innerHTML = `
          <div class="page">
            <div class="detail-header"><h1>Encounter-Builder</h1><a class="button secondary" href="#/dm">Zurück</a></div>
            <div class="form">
              <label>Gruppengröße & Stufen (kommagetrennt) <input id="party-levels" value="${partyLevels.join(",")}"/></label>
              <label>Monster suchen <input type="search" id="monster-search" value="${escapeHtml(query)}"/></label>
            </div>
            ${matches.length ? `<ul class="search-results">${matches.map((m) => `<li><span>${escapeHtml(m.name)} (HW ${m.challengeRating ?? "?"})</span><button class="button secondary" data-add="${m.slug}">+ Hinzufügen</button></li>`).join("")}</ul>` : ""}
            <h2>Ausgewählte Monster</h2>
            <ul class="search-results">
              ${selectedMonsters.map((s) => `<li><span>${escapeHtml(s.name)} × <input type="number" min="1" data-qty="${s.slug}" value="${s.qty}" style="width:3.5rem"/></span><button class="button secondary" data-remove="${s.slug}">Entfernen</button></li>`).join("") || '<li class="hint">Keine Monster gewählt.</li>'}
            </ul>
            <div class="stat-grid">
              <div>Gesamt-EP<br>${result.totalXp}</div>
              <div>Angepasste EP<br>${result.adjustedXp}</div>
              <div>Multiplikator<br>×${result.multiplier}</div>
              <div>Schwierigkeit<br>${result.difficulty}</div>
            </div>
            <button class="button secondary" id="save-template">Als Vorlage speichern</button>
          </div>`;

        root.querySelector("#party-levels").addEventListener("change", (e) => {
          partyLevels = e.target.value.split(",").map((x) => Math.max(1, Math.min(20, Number(x.trim()) || 1)));
          paint();
        });
        root.querySelector("#monster-search").addEventListener("input", (e) => { query = e.target.value; paint(); });
        root.querySelectorAll("[data-add]").forEach((btn) => btn.addEventListener("click", () => {
          const m = window.DND_DATA.monsters.find((x) => x.slug === btn.dataset.add);
          const existing = selectedMonsters.find((s) => s.slug === m.slug);
          if (existing) existing.qty += 1; else selectedMonsters.push({ slug: m.slug, name: m.name, qty: 1 });
          paint();
        }));
        root.querySelectorAll("[data-remove]").forEach((btn) => btn.addEventListener("click", () => {
          selectedMonsters = selectedMonsters.filter((s) => s.slug !== btn.dataset.remove); paint();
        }));
        root.querySelectorAll("[data-qty]").forEach((inp) => inp.addEventListener("change", (e) => {
          const s = selectedMonsters.find((x) => x.slug === inp.dataset.qty); s.qty = Math.max(1, Number(e.target.value) || 1); paint();
        }));
        root.querySelector("#save-template").addEventListener("click", () => {
          STORE.upsert(ENCKEY, { id: STORE.uid(), name: `Encounter ${new Date().toLocaleDateString("de-DE")}`, partyLevels, monsters: selectedMonsters, result });
          alert("Vorlage gespeichert.");
        });
      }
      paint();
    },
  };

  // --- Random generators ---
  window.DND_VIEWS.randomGenerators = {
    render(_p, root) {
      const ancestries = ["human", "elf", "dwarf", "orc"];
      const tavernAdj = ["Tanzende", "Trunkene", "Goldene", "Verlorene", "Wilde", "Schlafende", "Schweigende"];
      const tavernNoun = ["Drache", "Krug", "Anker", "Greif", "Kessel", "Rabe", "Eiche"];
      const questHooks = [
        "Ein Händler bittet um Eskorte durch einen verfluchten Wald.",
        "In den Kanälen der Stadt verschwinden nachts Kinder.",
        "Ein altes Grab wurde geöffnet - und etwas ist herausgekommen.",
        "Eine Adelsfamilie bietet Gold für ein gestohlenes Familienerbstück.",
        "Ein Dorf wird von unheimlichen Lichtern im Sumpf heimgesucht.",
      ];

      function paint() {
        root.innerHTML = `
          <div class="page">
            <div class="detail-header"><h1>Zufallsgeneratoren</h1><a class="button secondary" href="#/dm">Zurück</a></div>
            <div class="play-grid">
              <div class="play-card">
                <h2>NPC-Name</h2>
                <label>Abstammung <select id="npc-ancestry">${ancestries.map((a) => `<option value="${a}">${a}</option>`).join("")}</select></label>
                <button class="button" id="npc-roll">Generieren</button>
                <p id="npc-result" class="hint" style="font-size:1.2rem"></p>
              </div>
              <div class="play-card">
                <h2>Tavernenname</h2>
                <button class="button" id="tavern-roll">Generieren</button>
                <p id="tavern-result" class="hint" style="font-size:1.2rem"></p>
              </div>
              <div class="play-card">
                <h2>Abenteuerhaken</h2>
                <button class="button" id="hook-roll">Generieren</button>
                <p id="hook-result" class="hint"></p>
              </div>
            </div>
          </div>`;
        root.querySelector("#npc-roll").addEventListener("click", () => {
          const a = root.querySelector("#npc-ancestry").value;
          root.querySelector("#npc-result").textContent = generateNpcName(a);
        });
        root.querySelector("#tavern-roll").addEventListener("click", () => {
          root.querySelector("#tavern-result").textContent = `Zum ${tavernAdj[rollDie(tavernAdj.length) - 1]} ${tavernNoun[rollDie(tavernNoun.length) - 1]}`;
        });
        root.querySelector("#hook-roll").addEventListener("click", () => {
          root.querySelector("#hook-result").textContent = questHooks[rollDie(questHooks.length) - 1];
        });
      }
      paint();
    },
  };
})();
