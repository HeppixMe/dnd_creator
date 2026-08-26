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
            ${campaigns.map((c) => `<a class="card" href="#/dm/campaigns/${c.id}"><strong>${escapeHtml(c.name)}</strong><p class="hint">${(c.nodes || []).length} Knoten</p></a>`).join("") || '<p class="hint">Noch keine Kampagnen.</p>'}
          </div>
        </div>`;
    },
  };

  // --- Campaign flow-graph editor ---
  window.DND_VIEWS.campaignEditor = {
    render(params, root) {
      const existingId = params[0];
      let campaign = existingId ? STORE.get(CAMPKEY, existingId) : { id: STORE.uid(), name: "Neue Kampagne", nodes: [], edges: [] };
      if (!campaign) { root.innerHTML = `<p class="error">Kampagne nicht gefunden.</p>`; return; }
      let selectedNodeId = null;
      let linkingFrom = null;

      function save() { STORE.upsert(CAMPKEY, campaign); }

      function paint() {
        const selected = campaign.nodes.find((n) => n.id === selectedNodeId);
        root.innerHTML = `
          <div class="page campaign-editor-page">
            <div class="detail-header">
              <input id="camp-name" value="${escapeHtml(campaign.name)}" style="font-size:1.3rem;font-weight:bold;background:none;border:none;color:var(--text)"/>
              <div class="cta-row" style="margin:0">
                <button class="button secondary" id="add-node">+ Knoten</button>
                <button class="button secondary" id="export-camp">Exportieren</button>
                <a class="button secondary" href="#/dm">Zurück</a>
              </div>
            </div>
            <p class="hint">Knoten ziehen zum Verschieben. "Verbinden" klicken, dann Ziel-Knoten anklicken.</p>
            <div class="campaign-editor-layout">
              <div class="campaign-flow-canvas" id="canvas">
                <svg id="edge-layer" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;">
                  ${campaign.edges.map((e) => edgeSvg(e)).join("")}
                </svg>
                ${campaign.nodes.map((n) => `
                  <div class="flow-node ${n.id === selectedNodeId ? "selected" : ""}" data-node="${n.id}" style="left:${n.x}px;top:${n.y}px;border-color:${n.color || "#c0392b"}">
                    ${escapeHtml(n.title || "Unbenannt")}
                  </div>`).join("")}
              </div>
              <div class="campaign-node-panel">
                ${selected ? `
                  <label>Titel <input id="node-title" value="${escapeHtml(selected.title || "")}"/></label>
                  <label>Notiz <textarea id="node-body" rows="8">${escapeHtml(selected.body || "")}</textarea></label>
                  <label>Farbe <input type="color" id="node-color" value="${selected.color || "#c0392b"}"/></label>
                  <div class="cta-row">
                    <button class="button secondary" id="link-node">Verbinden</button>
                    <button class="button secondary" id="delete-node" style="color:#ff8080">Knoten löschen</button>
                  </div>
                  <div class="note-body">${renderMarkdown(selected.body || "")}</div>
                ` : '<p class="hint">Knoten auswählen, um ihn zu bearbeiten.</p>'}
              </div>
            </div>
          </div>`;

        function edgeSvg(e) {
          const a = campaign.nodes.find((n) => n.id === e.from);
          const b = campaign.nodes.find((n) => n.id === e.to);
          if (!a || !b) return "";
          return `<line x1="${a.x + 80}" y1="${a.y + 20}" x2="${b.x + 80}" y2="${b.y + 20}" stroke="#e6b95c" stroke-width="2"/>`;
        }

        root.querySelector("#camp-name").addEventListener("change", (e) => { campaign.name = e.target.value; save(); });
        root.querySelector("#add-node").addEventListener("click", () => {
          const id = STORE.uid();
          campaign.nodes.push({ id, title: "Neuer Knoten", body: "", x: 40, y: 40, color: "#c0392b" });
          selectedNodeId = id; save(); paint();
        });
        root.querySelector("#export-camp").addEventListener("click", () => downloadJson(`${campaign.name}.json`, campaign));

        const canvas = root.querySelector("#canvas");
        canvas.querySelectorAll(".flow-node").forEach((el) => {
          el.addEventListener("mousedown", (e) => {
            const nodeId = el.dataset.node;
            if (linkingFrom && linkingFrom !== nodeId) {
              campaign.edges.push({ id: STORE.uid(), from: linkingFrom, to: nodeId });
              linkingFrom = null; save(); paint(); return;
            }
            selectedNodeId = nodeId;
            const node = campaign.nodes.find((n) => n.id === nodeId);
            const startX = e.clientX, startY = e.clientY;
            const origX = node.x, origY = node.y;
            let moved = false;
            function onMove(ev) {
              moved = true;
              node.x = Math.max(0, origX + (ev.clientX - startX));
              node.y = Math.max(0, origY + (ev.clientY - startY));
              el.style.left = node.x + "px"; el.style.top = node.y + "px";
              const svg = root.querySelector("#edge-layer");
              if (svg) svg.innerHTML = campaign.edges.map(edgeSvg).join("");
            }
            function onUp() {
              document.removeEventListener("mousemove", onMove);
              document.removeEventListener("mouseup", onUp);
              if (moved) save();
              paint();
            }
            document.addEventListener("mousemove", onMove);
            document.addEventListener("mouseup", onUp);
          });
        });

        if (selected) {
          root.querySelector("#node-title").addEventListener("change", (e) => { selected.title = e.target.value; save(); paint(); });
          root.querySelector("#node-body").addEventListener("change", (e) => { selected.body = e.target.value; save(); paint(); });
          root.querySelector("#node-color").addEventListener("change", (e) => { selected.color = e.target.value; save(); paint(); });
          root.querySelector("#link-node").addEventListener("click", () => { linkingFrom = selected.id; });
          root.querySelector("#delete-node").addEventListener("click", () => {
            campaign.nodes = campaign.nodes.filter((n) => n.id !== selected.id);
            campaign.edges = campaign.edges.filter((e) => e.from !== selected.id && e.to !== selected.id);
            selectedNodeId = null; save(); paint();
          });
        }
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
