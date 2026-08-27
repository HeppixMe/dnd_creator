// Kompendium: Übersicht, Listen mit Suche/Homebrew-Filter, Detailseiten,
// Favoriten, Vergleich (2 Einträge derselben Kategorie).
(function () {
  const CATS = [
    { key: "races", label: "Völker" },
    { key: "classes", label: "Klassen" },
    { key: "backgrounds", label: "Hintergründe" },
    { key: "spells", label: "Zaubersprüche" },
    { key: "items", label: "Gegenstände" },
    { key: "monsters", label: "Monster" },
  ];
  const { escapeHtml, renderMarkdown, rarityLabel } = window.DND_LIB;

  const STAT_LABELS = {
    damage: "Schaden", damageType: "Schadensart", properties: "Eigenschaften", special: "Besonderheit",
    range: "Reichweite", armorClass: "Rüstungsklasse", type: "Typ", dexBonus: "Geschicklichkeitsbonus",
    dexBonusMax: "Geschicklichkeitsbonus (max.)", stealthDisadvantage: "Nachteil bei Heimlichkeit",
    twoHandedDamage: "Schaden (zweihändig)", strengthRequirement: "Stärke-Voraussetzung",
    grantsProficiency: "Gewährt Übung", damageBonus: "Schadensbonus", attachesTo: "Passend für",
    charges: "Aufladungen", spells: "Zauber", armorClassBonus: "RK-Bonus",
  };
  function statLabel(key) { return STAT_LABELS[key] || key; }
  function statValue(v) {
    if (typeof v === "boolean") return v ? "Ja" : "Nein";
    return Array.isArray(v) ? v.join(", ") : String(v);
  }

  function favKey(cat, id) { return `${cat}:${id}`; }
  function isFav(cat, id) {
    return window.DND_STORE.list(window.DND_STORE.KEYS.favorites).includes(favKey(cat, id));
  }
  function toggleFav(cat, id) {
    const key = window.DND_STORE.KEYS.favorites;
    const all = window.DND_STORE.list(key);
    const fk = favKey(cat, id);
    const idx = all.indexOf(fk);
    if (idx >= 0) all.splice(idx, 1); else all.push(fk);
    localStorage.setItem(key, JSON.stringify(all));
  }

  window.DND_VIEWS.compendiumHome = {
    render(_params, root) {
      root.innerHTML = `
        <div class="page">
          <h1>Kompendium</h1>
          <p class="hint">SRD-Regelinhalte plus klar markierte Homebrew-Ergänzungen.</p>
          <div class="card-grid">
            ${CATS.map((c) => `<a class="card" href="#/compendium/${c.key}"><h3>${c.label}</h3><p class="hint">${window.DND_DATA[c.key].length} Einträge</p></a>`).join("")}
          </div>
        </div>`;
    },
  };

  window.DND_VIEWS.compendiumList = {
    render(params, root) {
      const [cat] = params;
      const catInfo = CATS.find((c) => c.key === cat);
      const all = window.DND_DATA[cat] || [];
      let query = "";
      let hideHomebrew = false;
      let compareIds = [];

      function filtered() {
        return all.filter((x) => {
          if (hideHomebrew && x.isHomebrew) return false;
          if (query && !x.name.toLowerCase().includes(query.toLowerCase())) return false;
          return true;
        });
      }

      function cardHtml(x) {
        return `<div class="card compendium-card">
          <a href="#/compendium/${cat}/${x.slug}" style="color:inherit;text-decoration:none;">
            <strong>${escapeHtml(x.name)}</strong>${x.isHomebrew ? '<span class="badge">Homebrew</span>' : ""}
          </a>
          <div class="tag-row">
            <button class="favorite-star ${isFav(cat, x.slug) ? "active" : ""}" data-fav="${x.slug}" title="Favorit" aria-label="Favorit umschalten">★</button>
            <label class="hint"><input type="checkbox" data-compare="${x.slug}" ${compareIds.includes(x.slug) ? "checked" : ""}/> Vergleichen</label>
          </div>
        </div>`;
      }

      function renderCompare() {
        if (compareIds.length !== 2) return "";
        const [a, b] = compareIds.map((id) => all.find((x) => x.slug === id)).filter(Boolean);
        if (!a || !b) return "";
        const keys = Array.from(new Set([...Object.keys(a), ...Object.keys(b)])).filter(
          (k) => !["id", "slug", "isHomebrew", "source", "subclasses", "description", "story", "attribution"].includes(k)
            && typeof a[k] !== "object" && typeof b[k] !== "object"
        );
        return `<div class="compare-panel">
          <div class="detail-header"><h3>Vergleich</h3><button class="button secondary" id="compare-clear">Schließen</button></div>
          <div class="compare-grid">
            <div class="compare-column"><h4>${escapeHtml(a.name)}</h4>${keys.map((k) => `<p><strong>${escapeHtml(k)}:</strong> ${escapeHtml(String(a[k] ?? "-"))}</p>`).join("")}</div>
            <div class="compare-column"><h4>${escapeHtml(b.name)}</h4>${keys.map((k) => `<p><strong>${escapeHtml(k)}:</strong> ${escapeHtml(String(b[k] ?? "-"))}</p>`).join("")}</div>
          </div>
        </div>`;
      }

      function paint() {
        const list = filtered();
        root.innerHTML = `
          <div class="page">
            <div class="detail-header">
              <h1>${catInfo ? catInfo.label : cat}</h1>
              <a class="button secondary" href="#/compendium">Zurück</a>
            </div>
            <div class="compendium-controls">
              <input type="search" id="c-search" placeholder="Suchen..." value="${escapeHtml(query)}" style="max-width:16rem"/>
              <label class="checkbox-row"><input type="checkbox" id="c-hide-homebrew" ${hideHomebrew ? "checked" : ""}/> Homebrew ausblenden</label>
              <span class="hint">${list.length} von ${all.length}</span>
            </div>
            ${renderCompare()}
            <div class="card-grid">${list.map(cardHtml).join("") || '<p class="hint">Keine Treffer.</p>'}</div>
          </div>`;

        root.querySelector("#c-search").addEventListener("input", (e) => { query = e.target.value; paint(); });
        root.querySelector("#c-hide-homebrew").addEventListener("change", (e) => { hideHomebrew = e.target.checked; paint(); });
        root.querySelectorAll("[data-fav]").forEach((btn) => btn.addEventListener("click", () => { toggleFav(cat, btn.dataset.fav); paint(); }));
        root.querySelectorAll("[data-compare]").forEach((cb) => cb.addEventListener("change", () => {
          const id = cb.dataset.compare;
          if (cb.checked) {
            compareIds.push(id);
            if (compareIds.length > 2) compareIds.shift();
          } else {
            compareIds = compareIds.filter((x) => x !== id);
          }
          paint();
        }));
        const clearBtn = root.querySelector("#compare-clear");
        if (clearBtn) clearBtn.addEventListener("click", () => { compareIds = []; paint(); });
      }
      paint();
    },
  };

  function detailFields(cat, x) {
    switch (cat) {
      case "spells":
        return `<div class="stat-grid">
          <div>Grad<br>${x.level === 0 ? "Zaubertrick" : x.level}</div>
          <div>Schule<br>${escapeHtml(x.school || "-")}</div>
          <div>Wirkzeit<br>${escapeHtml(x.castingTime || "-")}</div>
          <div>Reichweite<br>${escapeHtml(x.range || "-")}</div>
          <div>Komponenten<br>${escapeHtml(x.components || "-")}</div>
          <div>Wirkungsdauer<br>${escapeHtml(x.duration || "-")}</div>
        </div>`;
      case "items":
        return `<div class="stat-grid">
          <div>Kategorie<br>${escapeHtml(x.category || "-")}</div>
          <div>Seltenheit<br>${rarityLabel(x.rarity || "common")}</div>
          <div>Gewicht<br>${escapeHtml(x.weight || "-")}</div>
          <div>Preis<br>${escapeHtml(x.cost || "-")}</div>
        </div>
        ${x.stats && Object.keys(x.stats).length ? `<div class="stat-grid">${Object.entries(x.stats).map(([k, v]) => `<div>${escapeHtml(statLabel(k))}<br>${escapeHtml(statValue(v))}</div>`).join("")}</div>` : ""}`;
      case "monsters":
        return `<div class="stat-grid">
          <div>HG<br>${x.challengeRating ?? "-"}</div>
          <div>TP<br>${x.hitPoints ?? "-"}</div>
          <div>RK<br>${x.armorClass ?? "-"}</div>
          <div>Typ<br>${escapeHtml(x.type || "-")}</div>
          <div>Größe<br>${escapeHtml(x.size || "-")}</div>
          <div>Bewegung<br>${escapeHtml(x.speed || "-")}</div>
        </div>
        <div class="ability-grid compact">
          ${["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"].map((k) => `<div>${k.slice(0, 3).toUpperCase()}<br>${x[k] ?? "-"}</div>`).join("")}
        </div>
        ${(x.actions || []).length ? `<h3>Aktionen</h3>${x.actions.map((a) => `<p><strong>${escapeHtml(a.name)}.</strong> ${escapeHtml(a.description || "")}</p>`).join("")}` : ""}
        ${(x.legendaryActions || []).length ? `<h3>Legendäre Aktionen</h3>${x.legendaryActions.map((a) => `<p><strong>${escapeHtml(a.name)}.</strong> ${escapeHtml(a.description || "")}</p>`).join("")}` : ""}
        ${(x.specialAbilities || []).length ? `<h3>Besondere Fähigkeiten</h3>${x.specialAbilities.map((a) => `<p><strong>${escapeHtml(a.name)}.</strong> ${escapeHtml(a.description || "")}</p>`).join("")}` : ""}`;
      case "classes":
        return `<div class="stat-grid">
          <div>Trefferwürfel<br>d${x.hitDie ?? 8}</div>
          <div>Hauptattribut<br>${escapeHtml(x.primaryAbility || "-")}</div>
          <div>Zauberwirkend<br>${x.spellcasting ? "Ja" : "Nein"}</div>
        </div>`;
      case "races":
        return Object.keys(x.abilityBonuses || {}).length || x.speed
          ? `<div class="stat-grid">
              <div>Größe<br>${escapeHtml(x.size || "-")}</div>
              <div>Bewegungsrate<br>${x.speed ?? "-"} ft</div>
            </div>`
          : "";
      default:
        return "";
    }
  }

  window.DND_VIEWS.compendiumDetail = {
    render(params, root) {
      const [cat, slug] = params;
      const catInfo = CATS.find((c) => c.key === cat);
      const item = (window.DND_DATA[cat] || []).find((x) => x.slug === slug);
      if (!item) {
        root.innerHTML = `<div class="page"><p class="error">Eintrag nicht gefunden.</p><a href="#/compendium/${cat}">Zurück</a></div>`;
        return;
      }
      const subclasses = cat === "classes" ? item.subclasses || [] : [];
      root.innerHTML = `
        <div class="page">
          <div class="detail-header">
            <h1>${escapeHtml(item.name)}${item.isHomebrew ? '<span class="badge">Homebrew</span>' : ""}</h1>
            <div class="cta-row">
              <button class="favorite-star ${isFav(cat, item.slug) ? "active" : ""}" id="fav-btn">★ Favorit</button>
              <a class="button secondary" href="#/compendium/${cat}">Zurück</a>
            </div>
          </div>
          <p class="hint">${catInfo ? catInfo.label : cat} · Quelle: ${escapeHtml(item.source || "SRD")}${item.attribution ? " · " + escapeHtml(item.attribution) : ""}</p>
          ${detailFields(cat, item)}
          <h2>Beschreibung</h2>
          <div class="note-body">${renderMarkdown(item.description || item.desc || "")}</div>
          ${item.story ? `<h2>Geschichte</h2><div class="note-body">${renderMarkdown(item.story)}</div>` : ""}
          ${subclasses.length ? `<h2>Unterklassen</h2><div class="card-grid">${subclasses.map((s) => `<div class="card"><strong>${escapeHtml(s.name)}</strong><p class="hint">${escapeHtml((s.description || "").slice(0, 140))}</p></div>`).join("")}</div>` : ""}
        </div>`;
      root.querySelector("#fav-btn").addEventListener("click", () => { toggleFav(cat, item.slug); window.DND_NAV.route(); });
    },
  };
})();
