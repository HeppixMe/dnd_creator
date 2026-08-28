// Nachschlagen (frueher "Kompendium"): Übersicht, Listen mit Suche/Homebrew-Filter, Detailseiten,
// Favoriten, Vergleich (2 Einträge derselben Kategorie).
(function () {
  // Kategorien und Detail-Darstellung liegen gemeinsam in js/detail-render.js.
  const CATS = window.DND_DETAIL.CATEGORIES;
  const { escapeHtml, renderMarkdown } = window.DND_LIB;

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
    // Favoriten gehoeren zum Konto und werden mit abgeglichen - der
    // Zeitstempel entscheidet beim Zusammenfuehren, welche Liste die neuere
    // ist (siehe js/storage.js).
    window.DND_STORE.markFavoritesChanged();
  }

  window.DND_VIEWS.compendiumHome = {
    render(_params, root) {
      root.innerHTML = `
        <div class="page">
          <h1>Nachschlagen</h1>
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

      function visible() {
        return all.filter((x) => {
          if (hideHomebrew && x.isHomebrew) return false;
          return true;
        });
      }

      function filtered() {
        const pool = visible();
        if (!query.trim()) return pool;
        // Gemeinsame Suche: findet auch Treffer im Beschreibungstext und
        // sortiert Namenstreffer nach vorn.
        return window.DND_LIB
          .searchEntries(query, { extra: { [cat]: pool }, categories: [], limit: 0 })
          .map((h) => h.entry);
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
          ${window.DND_DETAIL.fields(cat, item)}
          <h2>Beschreibung</h2>
          <div class="note-body">${renderMarkdown(item.description || item.desc || "")}</div>
          ${item.story ? `<h2>Geschichte</h2><div class="note-body">${renderMarkdown(item.story)}</div>` : ""}
          ${cat === "classes" && item.featuresByLevel ? `<h2>Klassenmerkmale</h2><details class="feature-levels"><summary>Stufe 1–20 anzeigen</summary>${window.DND_DETAIL.featuresByLevelHtml(item.featuresByLevel)}</details>` : ""}
          ${subclasses.length ? `<h2>Unterklassen</h2><div class="card-grid">${subclasses.map((s) => `
            <a class="card" href="#/compendium/classes/${item.slug}/${s.slug}" style="color:inherit;text-decoration:none;">
              <strong>${escapeHtml(s.name)}${s.isHomebrew ? '<span class="badge">Homebrew</span>' : ""}</strong>
              <p class="hint">${escapeHtml((s.description || "").slice(0, 140))}${(s.description || "").length > 140 ? "…" : ""}</p>
            </a>`).join("")}</div>` : ""}
        </div>`;
      root.querySelector("#fav-btn").addEventListener("click", () => { toggleFav(cat, item.slug); window.DND_NAV.route(); });
    },
  };

  window.DND_VIEWS.compendiumSubclassDetail = {
    render(params, root) {
      const [classSlug, subSlug] = params;
      const cls = (window.DND_DATA.classes || []).find((c) => c.slug === classSlug);
      const sub = cls && (cls.subclasses || []).find((s) => s.slug === subSlug);
      if (!cls || !sub) {
        root.innerHTML = `<div class="page"><p class="error">Unterklasse nicht gefunden.</p><a href="#/compendium/classes">Zurück</a></div>`;
        return;
      }
      root.innerHTML = `
        <div class="page">
          <div class="detail-header">
            <h1>${escapeHtml(sub.name)}${sub.isHomebrew ? '<span class="badge">Homebrew</span>' : ""}</h1>
            <a class="button secondary" href="#/compendium/classes/${cls.slug}">Zurück zu ${escapeHtml(cls.name)}</a>
          </div>
          <p class="hint">Unterklasse von <a href="#/compendium/classes/${cls.slug}">${escapeHtml(cls.name)}</a> · Quelle: ${escapeHtml(sub.source || "SRD")}</p>
          <h2>Beschreibung</h2>
          <div class="note-body">${renderMarkdown(sub.description || "")}</div>
          ${sub.story ? `<h2>Geschichte</h2><div class="note-body">${renderMarkdown(sub.story)}</div>` : ""}
          <h2>Merkmale</h2>
          ${window.DND_DETAIL.featuresByLevelHtml(sub.featuresByLevel)}
        </div>`;
    },
  };
})();
