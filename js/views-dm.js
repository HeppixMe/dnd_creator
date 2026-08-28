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
    const links = (c.edges || []).map((e) => ({ id: e.id, from: e.from, fromSide: "e", to: e.to, toSide: "w" }));
    c.board = { cards, links, strokes: [], lines: [], arrows: [], view: { x: 40, y: 40, zoom: 1 } };
    delete c.nodes; delete c.edges;
    return c;
  }
  // Kampagnen, die schon einmal mit dieser (oder einer früheren) Version der
  // Leinwand gespeichert wurden, aber ein neueres Feld noch nicht kennen
  // (z. B. `arrows`, erst mit den Verbindungspunkten dazugekommen) -
  // fehlende Arrays defensiv ergänzen statt beim Lesen abzustürzen.
  function normalizeBoard(board) {
    board.links = board.links || [];
    board.strokes = board.strokes || [];
    board.lines = board.lines || [];
    board.arrows = board.arrows || [];
    board.view = board.view || { x: 40, y: 40, zoom: 1 };
    return board;
  }

  const TOOLS = [
    { key: "select", label: "Auswahl", icon: "⛶" },
    { key: "pen", label: "Zeichnen", icon: "✏️" },
    { key: "line", label: "Linie", icon: "／" },
    { key: "note", label: "Notiz", icon: "🗒" },
    { key: "enemy", label: "Gegner", icon: "🗡" },
    { key: "npc", label: "NPC", icon: "🧑" },
    { key: "item", label: "Gegenstand", icon: "🎒" },
    { key: "encounter", label: "Encounter", icon: "⚔️" },
  ];

  // Neue Karten je Werkzeug: gemeinsame Grundwerte, der Aufrufer ergänzt nur
  // Position und id. So bleibt der Platzierungscode im Pointerdown-Handler
  // ein einziger Zweig statt eines je Werkzeug.
  const TYPE_COLOR = { note: "#c0392b", enemy: "#8b2e2e", npc: "#2e5e8b", item: "#8b7a2e", encounter: "#5e2e8b" };
  const PLACE_TOOLS = {
    note: () => ({ type: "note", w: 200, h: 120, title: "Neue Notiz", body: "" }),
    enemy: () => ({ type: "enemy", w: 200, h: 100, monsterSlug: null }),
    npc: () => ({ type: "npc", w: 200, h: 130, name: "Neuer NPC", job: "", notes: "", inventory: [] }),
    item: () => ({ type: "item", w: 200, h: 100, name: "Neuer Gegenstand", description: "" }),
    encounter: () => ({ type: "encounter", w: 240, h: 140, partyLevels: [1, 1, 1, 1], monsters: [] }),
  };

  function monsterBySlug(slug) {
    return slug ? window.DND_DATA.monsters.find((m) => m.slug === slug) : null;
  }

  // Titel/Untertitel je Kartentyp fuer die kompakte Kartendarstellung auf der
  // Leinwand (das volle Statblatt steht im Seitenpanel, nicht auf der Karte).
  function cardDisplay(c) {
    switch (c.type) {
      case "enemy": {
        const m = monsterBySlug(c.monsterSlug);
        return { title: m ? m.name : "Gegner (kein Monster gewählt)", sub: m ? `HG ${m.challengeRating ?? "?"}` : "" };
      }
      case "npc":
        return { title: c.name || "Unbenannter NPC", sub: c.job || "" };
      case "item":
        return { title: c.name || "Gegenstand", sub: c.description ? c.description.slice(0, 80) : "" };
      case "encounter": {
        const total = (c.monsters || []).reduce((n, m) => n + m.qty, 0);
        return { title: "Encounter", sub: total ? `${total} Monster` : "leer" };
      }
      default:
        return { title: c.title || "Unbenannt", sub: c.body ? c.body.slice(0, 140) : "" };
    }
  }

  // --- Verbindungen: vier Punkte je Karte, orthogonale Route um andere
  // Karten herum (Rasterbasiertes A*) --------------------------------------
  const SIDES = ["n", "e", "s", "w"];
  function sidePoint(card, side) {
    switch (side) {
      case "n": return { x: card.x + card.w / 2, y: card.y };
      case "s": return { x: card.x + card.w / 2, y: card.y + card.h };
      case "w": return { x: card.x, y: card.y + card.h / 2 };
      default: return { x: card.x + card.w, y: card.y + card.h / 2 };
    }
  }
  // Für eine Zielkarte die Seite wählen, die am besten zum Startpunkt zeigt.
  function bestSide(fromPoint, card) {
    const cx = card.x + card.w / 2, cy = card.y + card.h / 2;
    const dx = fromPoint.x - cx, dy = fromPoint.y - cy;
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "e" : "w";
    return dy > 0 ? "s" : "n";
  }
  function simplifyPath(pts) {
    if (pts.length < 3) return pts;
    const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = out[out.length - 1], b = pts[i], c = pts[i + 1];
      const colinear = (a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y);
      if (!colinear) out.push(b);
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  // Kleines Raster-A* zwischen zwei Weltpunkten, das die Bounding-Boxen
  // anderer Karten meidet - keine echte Vielflächner- oder Kontinuums-
  // Pfadplanung, aber genug für "die Linie weicht einer dazwischen-
  // geschobenen Karte aus". Bei sehr weit auseinanderliegenden Punkten
  // (Raster würde zu groß) fällt die Funktion auf eine gerade Linie zurück,
  // statt beliebig lange zu rechnen.
  function routeOrthogonal(start, end, obstacles) {
    const CELL = 18, PAD = 50;
    const minX = Math.min(start.x, end.x) - PAD, minY = Math.min(start.y, end.y) - PAD;
    const maxX = Math.max(start.x, end.x) + PAD, maxY = Math.max(start.y, end.y) + PAD;
    const cols = Math.max(2, Math.ceil((maxX - minX) / CELL));
    const rows = Math.max(2, Math.ceil((maxY - minY) / CELL));
    if (cols * rows > 4000) return simplifyPath([start, end]);

    const blocked = new Uint8Array(cols * rows);
    const idx = (cx, cy) => cy * cols + cx;
    const clamp = (v, max) => Math.max(0, Math.min(max, v));
    for (const ob of obstacles) {
      const x0 = clamp(Math.floor((ob.x - minX) / CELL), cols - 1);
      const x1 = clamp(Math.ceil((ob.x + ob.w - minX) / CELL), cols - 1);
      const y0 = clamp(Math.floor((ob.y - minY) / CELL), rows - 1);
      const y1 = clamp(Math.ceil((ob.y + ob.h - minY) / CELL), rows - 1);
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) blocked[idx(cx, cy)] = 1;
    }
    const toCell = (p) => ({ cx: clamp(Math.round((p.x - minX) / CELL), cols - 1), cy: clamp(Math.round((p.y - minY) / CELL), rows - 1) });
    const s = toCell(start), e = toCell(end);
    const startI = idx(s.cx, s.cy), endI = idx(e.cx, e.cy);
    blocked[startI] = 0; blocked[endI] = 0;

    const gScore = new Float32Array(cols * rows).fill(Infinity);
    const fScore = new Float32Array(cols * rows).fill(Infinity);
    const cameFrom = new Int32Array(cols * rows).fill(-1);
    const open = new Set([startI]);
    const h = (i) => { const cx = i % cols, cy = (i - cx) / cols; return Math.abs(cx - e.cx) + Math.abs(cy - e.cy); };
    gScore[startI] = 0; fScore[startI] = h(startI);

    while (open.size) {
      let current = -1, best = Infinity;
      for (const i of open) if (fScore[i] < best) { best = fScore[i]; current = i; }
      if (current === endI) break;
      open.delete(current);
      const cx = current % cols, cy = (current - cx) / cols;
      const neighbors = [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]];
      for (const [nx, ny] of neighbors) {
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const ni = idx(nx, ny);
        if (blocked[ni]) continue;
        const tentative = gScore[current] + 1;
        if (tentative < gScore[ni]) {
          cameFrom[ni] = current; gScore[ni] = tentative; fScore[ni] = tentative + h(ni);
          open.add(ni);
        }
      }
    }
    if (cameFrom[endI] === -1 && startI !== endI) return simplifyPath([start, end]);
    const cellPts = [];
    let cur = endI;
    while (cur !== -1) {
      const cx = cur % cols, cy = (cur - cx) / cols;
      cellPts.push({ x: minX + cx * CELL, y: minY + cy * CELL });
      if (cur === startI) break;
      cur = cameFrom[cur];
    }
    cellPts.reverse();
    cellPts[0] = start; cellPts[cellPts.length - 1] = end;
    return simplifyPath(cellPts);
  }

  window.DND_VIEWS.campaignEditor = {
    render(params, root) {
      const existingId = params[0];
      if (!existingId || existingId === "new") {
        // Sofort auf die echte ID umleiten, damit ein Neuladen (oder ein
        // Lesezeichen) dieselbe Kampagne wiederfindet, statt bei jedem
        // Aufruf von "new" eine weitere leere Kampagne anzulegen.
        const fresh = { id: STORE.uid(), name: "Neue Kampagne", board: { cards: [], links: [], strokes: [], lines: [], arrows: [], view: { x: 40, y: 40, zoom: 1 } } };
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
      const board = normalizeBoard(campaign.board);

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

      // Alle Verbindungen zwischen Karten neu routen (andere Karten werden
      // als Hindernisse übergeben) - wird bei jedem paint() aufgerufen, nicht
      // während des Ziehens einer Karte (siehe Kommentar dort).
      function routedLinks() {
        return board.links.map((l) => {
          const a = board.cards.find((c) => c.id === l.from);
          const b = board.cards.find((c) => c.id === l.to);
          if (!a || !b) return null;
          const start = sidePoint(a, l.fromSide);
          const end = sidePoint(b, l.toSide);
          const obstacles = board.cards.filter((c) => c.id !== a.id && c.id !== b.id);
          return { path: routeOrthogonal(start, end, obstacles) };
        }).filter(Boolean);
      }

      function svgContent(previewLine) {
        const w = 2 / board.view.zoom;
        const lines = board.lines.map((l) => `<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" stroke="#e6b95c" stroke-width="${w}"/>`).join("");
        const arrows = board.arrows.map((a) => `<line x1="${a.x1}" y1="${a.y1}" x2="${a.x2}" y2="${a.y2}" stroke="#e6cf85" stroke-width="${w}" marker-end="url(#dm-arrowhead)"/>`).join("");
        const links = routedLinks().map((l) => `<polyline points="${l.path.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}" fill="none" stroke="#e6cf85" stroke-width="${w}" marker-end="url(#dm-arrowhead)"/>`).join("");
        const strokes = board.strokes.map((s) => `<path d="${strokePath(s.points)}" fill="none" stroke="${s.color}" stroke-width="${s.width / board.view.zoom}" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
        const preview = previewLine ? `<line x1="${previewLine.x1}" y1="${previewLine.y1}" x2="${previewLine.x2}" y2="${previewLine.y2}" stroke="#e6cf85" stroke-width="${w}" stroke-dasharray="${6 / board.view.zoom}" marker-end="url(#dm-arrowhead)"/>` : "";
        return `<defs><marker id="dm-arrowhead" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#e6cf85"/></marker></defs>${lines}${arrows}${links}${strokes}${preview}`;
      }

      // Stacklands-artige weiche Kollision: überlappende Karten schieben sich
      // gegenseitig entlang der Achse mit der geringsten Überlappung
      // auseinander, Bild für Bild, bis Ruhe eintritt (oder ein Sicherheits-
      // limit erreicht ist) - läuft nach jedem Verschieben/Erzeugen einer
      // Karte, nicht nur beim ersten Platzieren.
      function settleCards() {
        let iterations = 0;
        function step() {
          let moved = false;
          for (let i = 0; i < board.cards.length; i++) {
            for (let j = i + 1; j < board.cards.length; j++) {
              const a = board.cards[i], b = board.cards[j];
              const dx = (a.x + a.w / 2) - (b.x + b.w / 2);
              const dy = (a.y + a.h / 2) - (b.y + b.h / 2);
              const overlapX = (a.w + b.w) / 2 - Math.abs(dx);
              const overlapY = (a.h + b.h) / 2 - Math.abs(dy);
              if (overlapX > 0 && overlapY > 0) {
                moved = true;
                if (overlapX < overlapY) {
                  const push = overlapX / 2 + 1;
                  const dir = dx === 0 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(dx);
                  a.x += dir * push; b.x -= dir * push;
                } else {
                  const push = overlapY / 2 + 1;
                  const dir = dy === 0 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(dy);
                  a.y += dir * push; b.y -= dir * push;
                }
              }
            }
          }
          iterations++;
          if (moved && iterations < 80) {
            for (const c of board.cards) {
              const el = root.querySelector(`.dm-card[data-card="${c.id}"]`);
              if (el) { el.style.left = c.x + "px"; el.style.top = c.y + "px"; }
            }
            const svg = root.querySelector(".dm-strokes");
            if (svg) svg.innerHTML = svgContent();
            requestAnimationFrame(step);
          } else {
            save(); paint();
          }
        }
        requestAnimationFrame(step);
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
                  <svg class="dm-strokes" overflow="visible">${svgContent()}</svg>
                  ${board.cards.map((c) => {
                    const disp = cardDisplay(c);
                    return `
                    <div class="dm-card dm-card-${c.type || "note"} ${c.id === selectedCardId ? "selected" : ""}" data-card="${c.id}"
                         style="left:${c.x}px;top:${c.y}px;width:${c.w}px;min-height:${c.h}px;border-color:${c.color}">
                      <strong>${escapeHtml(disp.title)}</strong>
                      ${disp.sub ? `<p>${escapeHtml(disp.sub)}</p>` : ""}
                      ${SIDES.map((s) => `<span class="dm-handle dm-handle-${s}" data-handle="${c.id}:${s}" title="Verbinden"></span>`).join("")}
                    </div>`;
                  }).join("")}
                </div>
              </div>
              <div class="dm-side-panel">
                ${sidePanelHtml(selected)}
              </div>
            </div>
          </div>`;

        root.querySelector("#camp-name").addEventListener("change", (e) => { campaign.name = e.target.value; save(); });
        root.querySelector("#export-camp").addEventListener("click", () => downloadJson(`${campaign.name}.json`, campaign));
        root.querySelectorAll("[data-tool]").forEach((btn) => btn.addEventListener("click", () => {
          activeTool = btn.dataset.tool; selectedCardId = null; paint();
        }));

        wireSidePanel(selected);
        setupCanvasInteraction();
      }

      // ------------------------------------------------------- Seitenpanel
      // Je Kartentyp ein eigenes Formular; das volle Statblatt (Gegner, NPC-
      // Basiswerte) kommt von window.DND_DETAIL, damit es nicht ein zweites
      // Mal geschrieben werden muss.
      function sidePanelHtml(selected) {
        if (!selected) {
          return `<p class="hint">Werkzeug wählen: <strong>Auswahl</strong> zum Verschieben/Zoomen (Mausrad), <strong>Zeichnen</strong> für Freihandlinien, <strong>Linie</strong> für gerade Verbindungen, <strong>Notiz/Gegner/NPC/Gegenstand/Encounter</strong> um eine Karte zu platzieren.</p>`;
        }
        const deleteBtn = `<button class="button secondary" id="delete-card" style="color:#ff8080">Karte löschen</button>`;
        switch (selected.type) {
          case "enemy": {
            const m = monsterBySlug(selected.monsterSlug);
            return `
              <label>Monster suchen <input type="search" id="enemy-search" placeholder="Name…" autocomplete="off"/></label>
              <div id="enemy-search-results"></div>
              ${m ? `<div class="note-body">${window.DND_DETAIL.panel.monster(m)}</div>` : `<p class="hint">Noch kein Monster gewählt.</p>`}
              ${deleteBtn}`;
          }
          case "npc":
            return `
              <label>Name <input id="npc-name" value="${escapeHtml(selected.name || "")}"/></label>
              <label>Beruf <input id="npc-job" value="${escapeHtml(selected.job || "")}"/></label>
              <label>Notizen <textarea id="npc-notes" rows="4">${escapeHtml(selected.notes || "")}</textarea></label>
              <label>Inventar
                <div class="cta-row" style="margin:.3rem 0">
                  <input id="npc-item-input" placeholder="Gegenstand…" style="flex:1" autocomplete="off"/>
                  <button type="button" class="button secondary" id="npc-item-add">+</button>
                </div>
              </label>
              <ul class="search-results">
                ${(selected.inventory || []).map((it, i) => `<li><span>${escapeHtml(it)}</span><button class="button secondary" data-npc-item-remove="${i}">Entfernen</button></li>`).join("") || '<li class="hint">Leer.</li>'}
              </ul>
              <p class="hint">Basis-Statblatt „Bürgerlicher" (Beruf ist Beschreibung/Rollenspiel, nicht Kampfwerte):</p>
              <div class="note-body">${window.DND_DETAIL.panel.monster(monsterBySlug("srd-monster-commoner") || {})}</div>
              ${deleteBtn}`;
          case "item":
            return `
              <label>Name <input id="item-name" value="${escapeHtml(selected.name || "")}"/></label>
              <label>Beschreibung <textarea id="item-desc" rows="6">${escapeHtml(selected.description || "")}</textarea></label>
              <label>Farbe <input type="color" id="card-color" value="${selected.color || "#8b7a2e"}"/></label>
              ${deleteBtn}`;
          case "encounter": {
            const xpValues = (selected.monsters || []).flatMap((s) => {
              const xp = monsterBySlug(s.slug)?.xp || 0;
              return Array(s.qty).fill(xp);
            });
            const result = calculateEncounterDifficulty(selected.partyLevels || [1, 1, 1, 1], xpValues);
            const templates = STORE.list(ENCKEY);
            return `
              <label>Gruppenstufen (kommagetrennt) <input id="enc-levels" value="${(selected.partyLevels || [1, 1, 1, 1]).join(",")}"/></label>
              <label>Monster suchen <input type="search" id="enc-search" placeholder="Name…" autocomplete="off"/></label>
              <div id="enc-search-results"></div>
              <ul class="search-results">
                ${(selected.monsters || []).map((s) => `<li><span>${escapeHtml(s.name)} × <input type="number" min="1" data-enc-qty="${s.slug}" value="${s.qty}" style="width:3.5rem"/></span><button class="button secondary" data-enc-remove="${s.slug}">Entfernen</button></li>`).join("") || '<li class="hint">Keine Monster gewählt.</li>'}
              </ul>
              <div class="stat-grid">
                <div>Gesamt-EP<br>${result.totalXp}</div>
                <div>Angepasste EP<br>${result.adjustedXp}</div>
                <div>Multiplikator<br>×${result.multiplier}</div>
                <div>Schwierigkeit<br>${result.difficulty}</div>
              </div>
              <div class="cta-row">
                <button class="button secondary" id="enc-save-template">Als Vorlage speichern</button>
              </div>
              ${templates.length ? `
              <label>Vorlage laden
                <select id="enc-load-template">
                  <option value="">– wählen –</option>
                  ${templates.map((t) => `<option value="${t.id}">${escapeHtml(t.name)}</option>`).join("")}
                </select>
              </label>` : ""}
              ${deleteBtn}`;
          }
          default:
            return `
              <label>Titel <input id="card-title" value="${escapeHtml(selected.title || "")}"/></label>
              <label>Notiz <textarea id="card-body" rows="8">${escapeHtml(selected.body || "")}</textarea></label>
              <label>Farbe <input type="color" id="card-color" value="${selected.color || "#c0392b"}"/></label>
              ${deleteBtn}
              <div class="note-body">${renderMarkdown(selected.body || "")}</div>`;
        }
      }

      function wireSidePanel(selected) {
        if (!selected) return;
        const del = root.querySelector("#delete-card");
        if (del) del.addEventListener("click", () => {
          board.cards = board.cards.filter((c) => c.id !== selected.id);
          board.links = board.links.filter((l) => l.from !== selected.id && l.to !== selected.id);
          selectedCardId = null; save(); paint();
        });
        const colorInp = root.querySelector("#card-color");
        if (colorInp) colorInp.addEventListener("change", (e) => { selected.color = e.target.value; save(); paint(); });

        switch (selected.type) {
          case "enemy": {
            const search = root.querySelector("#enemy-search");
            const results = root.querySelector("#enemy-search-results");
            search.addEventListener("input", (e) => {
              const q = e.target.value.trim().toLowerCase();
              const matches = q ? window.DND_DATA.monsters.filter((m) => m.name.toLowerCase().includes(q)).slice(0, 10) : [];
              results.innerHTML = matches.length ? `<ul class="search-results">${matches.map((m) => `<li><span>${escapeHtml(m.name)} (HG ${m.challengeRating ?? "?"})</span><button class="button secondary" data-pick-monster="${m.slug}">Wählen</button></li>`).join("")}</ul>` : "";
              results.querySelectorAll("[data-pick-monster]").forEach((btn) => btn.addEventListener("click", () => {
                selected.monsterSlug = btn.dataset.pickMonster; save(); paint();
              }));
            });
            break;
          }
          case "npc": {
            root.querySelector("#npc-name").addEventListener("change", (e) => { selected.name = e.target.value; save(); paint(); });
            root.querySelector("#npc-job").addEventListener("change", (e) => { selected.job = e.target.value; save(); paint(); });
            root.querySelector("#npc-notes").addEventListener("change", (e) => { selected.notes = e.target.value; save(); });
            root.querySelector("#npc-item-add").addEventListener("click", () => {
              const inp = root.querySelector("#npc-item-input");
              const v = inp.value.trim();
              if (v) { selected.inventory = selected.inventory || []; selected.inventory.push(v); save(); paint(); }
            });
            root.querySelectorAll("[data-npc-item-remove]").forEach((btn) => btn.addEventListener("click", () => {
              selected.inventory.splice(Number(btn.dataset.npcItemRemove), 1); save(); paint();
            }));
            break;
          }
          case "item": {
            root.querySelector("#item-name").addEventListener("change", (e) => { selected.name = e.target.value; save(); paint(); });
            root.querySelector("#item-desc").addEventListener("change", (e) => { selected.description = e.target.value; save(); paint(); });
            break;
          }
          case "encounter": {
            root.querySelector("#enc-levels").addEventListener("change", (e) => {
              selected.partyLevels = e.target.value.split(",").map((x) => Math.max(1, Math.min(20, Number(x.trim()) || 1)));
              save(); paint();
            });
            const search = root.querySelector("#enc-search");
            const results = root.querySelector("#enc-search-results");
            search.addEventListener("input", (e) => {
              const q = e.target.value.trim().toLowerCase();
              const matches = q ? window.DND_DATA.monsters.filter((m) => m.name.toLowerCase().includes(q)).slice(0, 10) : [];
              results.innerHTML = matches.length ? `<ul class="search-results">${matches.map((m) => `<li><span>${escapeHtml(m.name)}</span><button class="button secondary" data-enc-add="${m.slug}">+ Hinzufügen</button></li>`).join("")}</ul>` : "";
              results.querySelectorAll("[data-enc-add]").forEach((btn) => btn.addEventListener("click", () => {
                const m = window.DND_DATA.monsters.find((x) => x.slug === btn.dataset.encAdd);
                selected.monsters = selected.monsters || [];
                const existing = selected.monsters.find((s) => s.slug === m.slug);
                if (existing) existing.qty += 1; else selected.monsters.push({ slug: m.slug, name: m.name, qty: 1 });
                save(); paint();
              }));
            });
            root.querySelectorAll("[data-enc-qty]").forEach((inp) => inp.addEventListener("change", (e) => {
              const s = selected.monsters.find((x) => x.slug === inp.dataset.encQty); s.qty = Math.max(1, Number(e.target.value) || 1); save(); paint();
            }));
            root.querySelectorAll("[data-enc-remove]").forEach((btn) => btn.addEventListener("click", () => {
              selected.monsters = selected.monsters.filter((s) => s.slug !== btn.dataset.encRemove); save(); paint();
            }));
            root.querySelector("#enc-save-template").addEventListener("click", () => {
              const xpValues = (selected.monsters || []).flatMap((s) => { const xp = monsterBySlug(s.slug)?.xp || 0; return Array(s.qty).fill(xp); });
              const result = calculateEncounterDifficulty(selected.partyLevels || [1, 1, 1, 1], xpValues);
              STORE.upsert(ENCKEY, { id: STORE.uid(), name: `Encounter ${new Date().toLocaleDateString("de-DE")}`, partyLevels: selected.partyLevels, monsters: selected.monsters, result });
              paint();
            });
            const loadSel = root.querySelector("#enc-load-template");
            if (loadSel) loadSel.addEventListener("change", (e) => {
              if (!e.target.value) return;
              const t = STORE.get(ENCKEY, e.target.value);
              if (t) { selected.partyLevels = t.partyLevels; selected.monsters = t.monsters; save(); paint(); }
            });
            break;
          }
          default: {
            const title = root.querySelector("#card-title");
            const body = root.querySelector("#card-body");
            if (title) title.addEventListener("change", (e) => { selected.title = e.target.value; save(); paint(); });
            if (body) body.addEventListener("change", (e) => { selected.body = e.target.value; save(); paint(); });
          }
        }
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
              if (moved) settleCards(); else paint();
            };
            el.addEventListener("pointermove", onMove);
            el.addEventListener("pointerup", onUp);
          });
        });

        // Verbindungspunkte: von einem der vier Punkte ziehen und auf einer
        // anderen Karte loslassen verbindet beide (mit orthogonaler Route);
        // Loslassen auf freier Fläche hinterlässt stattdessen einen
        // feststehenden Pfeil zum Loslasspunkt.
        canvas.querySelectorAll(".dm-handle").forEach((handle) => {
          handle.addEventListener("pointerdown", (e) => {
            e.stopPropagation();
            const [cardId, side] = handle.dataset.handle.split(":");
            const fromCard = board.cards.find((c) => c.id === cardId);
            const start = sidePoint(fromCard, side);
            const svg = world.querySelector(".dm-strokes");
            canvas.setPointerCapture(e.pointerId);
            let endWorld = start;
            const onMove = (ev) => {
              endWorld = toWorld(ev.clientX, ev.clientY, canvas);
              if (svg) svg.innerHTML = svgContent({ x1: start.x, y1: start.y, x2: endWorld.x, y2: endWorld.y });
            };
            const onUp = (ev) => {
              canvas.removeEventListener("pointermove", onMove);
              canvas.removeEventListener("pointerup", onUp);
              const targetEl = document.elementFromPoint(ev.clientX, ev.clientY)?.closest(".dm-card");
              const targetCard = targetEl ? board.cards.find((c) => c.id === targetEl.dataset.card) : null;
              if (targetCard && targetCard.id !== fromCard.id) {
                board.links.push({ id: STORE.uid(), from: fromCard.id, fromSide: side, to: targetCard.id, toSide: bestSide(start, targetCard) });
              } else if (Math.hypot(endWorld.x - start.x, endWorld.y - start.y) > 6) {
                board.arrows.push({ id: STORE.uid(), x1: start.x, y1: start.y, x2: endWorld.x, y2: endWorld.y });
              }
              save(); paint();
            };
            canvas.addEventListener("pointermove", onMove);
            canvas.addEventListener("pointerup", onUp);
          });
        });

        // Leere Fläche: je nach Werkzeug schwenken, zeichnen, eine Linie
        // ziehen oder eine Notiz platzieren.
        canvas.addEventListener("pointerdown", (e) => {
          if (e.target.closest(".dm-card")) return;
          canvas.setPointerCapture(e.pointerId);

          if (PLACE_TOOLS[activeTool]) {
            const p = toWorld(e.clientX, e.clientY, canvas);
            const id = STORE.uid();
            const base = PLACE_TOOLS[activeTool]();
            board.cards.push({ id, x: p.x - base.w / 2, y: p.y - base.h / 2, color: TYPE_COLOR[base.type], ...base });
            selectedCardId = id; activeTool = "select"; settleCards();
            return;
          }

          if (activeTool === "pen") {
            const start = toWorld(e.clientX, e.clientY, canvas);
            const stroke = { id: STORE.uid(), color: "#e6cf85", width: 3, points: [start] };
            board.strokes.push(stroke);
            const svg = world.querySelector(".dm-strokes");
            const onMove = (ev) => {
              stroke.points.push(toWorld(ev.clientX, ev.clientY, canvas));
              if (svg) svg.innerHTML = svgContent();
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
            const redraw = () => { if (svg) svg.innerHTML = svgContent(); };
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
