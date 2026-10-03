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

  // Alles, was die universelle Suche durchsucht - die sechs Datenkategorien
  // plus das, was verschachtelt liegt und sonst unauffindbar waere.
  function searchAll(query) {
    const extra = {
      subclass: (window.DND_DATA.classes || []).flatMap((c) => (c.subclasses || []).map((x) => ({ ...x, parentClass: c }))),
      subrace: (window.DND_DATA.races || []).flatMap((r) => (r.subraces || []).map((x) => ({ ...x, parentRace: r }))),
      rules: (window.DND_RULES_TEXT && window.DND_RULES_TEXT.all) || [],
    };
    return window.DND_LIB.searchEntries(query, {
      categories: CATS.map((c) => c.key),     // inkl. Monster, anders als in der Spielspalte
      extra, limit: 80,
    });
  }

  function hitLink(hit) {
    const { category, entry } = hit;
    if (category === "subclass") return `#/compendium/classes/${entry.parentClass.slug}/${entry.slug}`;
    if (category === "subrace") return `#/compendium/races/${entry.parentRace.slug}/${entry.slug}`;
    if (category === "rules") return "";
    return `#/compendium/${category}/${entry.slug}`;
  }

  function hitKind(hit) {
    if (hit.category === "subclass") return `Unterklasse · ${hit.entry.parentClass.name}`;
    if (hit.category === "subrace") return `Untervolk · ${hit.entry.parentRace.name}`;
    if (hit.category === "rules") return hit.entry.groupLabel || "Regel";
    return window.DND_DETAIL.category(hit.category)?.label || hit.category;
  }

  // Favoriten stehen als "<kategorie>:<slug>" im Speicher. Eintraege, deren
  // Kategorie oder Slug es nicht mehr gibt (geloeschtes Homebrew, umbenannter
  // Datensatz), werden beim Anzeigen uebersprungen statt als Leerzeile zu
  // erscheinen - geloescht wird nichts, damit ein spaeter wieder auftauchender
  // Eintrag seinen Stern behaelt.
  function favEntries() {
    const out = [];
    for (const key of window.DND_STORE.list(window.DND_STORE.KEYS.favorites)) {
      const trenner = String(key).indexOf(":");
      if (trenner < 0) continue;
      const cat = key.slice(0, trenner), slug = key.slice(trenner + 1);
      const entry = (window.DND_DATA[cat] || []).find((x) => x.slug === slug);
      if (entry) out.push({ cat, entry });
    }
    return out;
  }
  const favCount = () => favEntries().length;

  window.DND_VIEWS.compendiumHome = {
    render(_params, root) {
      // Eine Suche ueber alles, statt erst eine Kategorie waehlen zu muessen:
      // wer "Feuerball" sucht, weiss selten vorher, ob das ein Zauber, ein
      // Gegenstand oder eine Regel ist.
      let query = "";
      let openRule = null;

      function paint() {
        const hits = query.trim().length >= 2 ? searchAll(query) : [];
        root.innerHTML = `
        <div class="page">
          <h1>Nachschlagen</h1>
          <p class="hint">SRD-Regelinhalte plus klar markierte Homebrew-Ergänzungen.</p>
          <label class="lookup-all">
            <span class="visually-hidden">Alles durchsuchen</span>
            <input type="search" id="all-search" class="inv-search" autocomplete="off"
                   placeholder="Alles durchsuchen: Zauber, Völker, Gegenstände, Monster, Regeln …"
                   value="${escapeHtml(query)}"/>
          </label>
          ${openRule ? `<div class="card book-page">
              <button type="button" class="button secondary" id="rule-back">← Zurück zur Suche</button>
              ${window.DND_DETAIL.panel.rule(openRule)}
            </div>` : ""}
          ${query.trim().length >= 2 ? (hits.length ? `
            <p class="hint">${hits.length} Treffer${hits.length >= 80 ? " (mehr vorhanden – Suche eingrenzen)" : ""}</p>
            <ul class="search-results">
              ${hits.map((hit, i) => {
                const href = hitLink(hit);
                const inner = `<strong>${escapeHtml(hit.entry.name || "")}</strong>
                   <span class="hint">${escapeHtml(hitKind(hit))}${
                     hit.warum ? ` · ${hit.warum.startsWith("früher") ? "" : "Merkmal: "}${escapeHtml(hit.warum)}` : ""}</span>`;
                return `<li>${href
                  ? `<a class="search-hit" href="${href}">${inner}</a>`
                  : `<button type="button" class="search-hit" data-rule="${i}">${inner}</button>`}</li>`;
              }).join("")}
            </ul>` : '<p class="hint">Keine Treffer.</p>') : ""}
          <div class="card-grid">
            <a class="card fav-card" href="#/compendium/favoriten"><h3>★ Favoriten</h3>
              <p class="hint">${favCount()} gemerkt</p></a>
            ${CATS.map((c) => `<a class="card" href="#/compendium/${c.key}"><h3>${c.label}</h3><p class="hint">${window.DND_DATA[c.key].length} Einträge</p></a>`).join("")}
          </div>
        </div>`;

        const box = root.querySelector("#all-search");
        box.addEventListener("input", (e) => {
          query = e.target.value;
          openRule = null;
          paint();
          // Nach dem Neuzeichnen ist das Feld ein anderes - Fokus und
          // Schreibmarke muessen zurueck ans Ende, sonst tippt es sich nicht.
          const b = root.querySelector("#all-search");
          b.focus(); b.setSelectionRange(b.value.length, b.value.length);
        });
        // Regeln haben keine eigene Seite - sie klappen hier auf.
        root.querySelectorAll("[data-rule]").forEach((btn) => btn.addEventListener("click", () => {
          openRule = hits[Number(btn.dataset.rule)].entry;
          paint();
          window.scrollTo(0, 0);
        }));
        const back = root.querySelector("#rule-back");
        if (back) back.addEventListener("click", () => { openRule = null; paint(); });
      }

      paint();
    },
  };

  // Eigene Seite fuer alles Gemerkte: bisher liessen sich Eintraege zwar mit
  // einem Stern versehen, aber nirgends gesammelt wiederfinden.
  window.DND_VIEWS.compendiumFavorites = {
    render(_params, root) {
      function paint() {
        const alle = favEntries();
        const nachKat = new Map();
        for (const f of alle) {
          if (!nachKat.has(f.cat)) nachKat.set(f.cat, []);
          nachKat.get(f.cat).push(f.entry);
        }
        // Reihenfolge der Kategorien wie im Nachschlagen, nicht wie zufaellig
        // gemerkt - so steht die Seite bei jedem Besuch gleich da.
        const gruppen = CATS.filter((c) => nachKat.has(c.key));
        root.innerHTML = `
          <div class="page">
            <div class="detail-header">
              <h1>★ Favoriten</h1>
              <a class="button secondary" href="#/compendium">Zurück</a>
            </div>
            ${alle.length ? `<p class="hint">${alle.length} Eintrag${alle.length === 1 ? "" : "e"} gemerkt.</p>` : ""}
            ${alle.length ? gruppen.map((c) => `
              <section class="level-section">
                <h2 class="level-heading">${escapeHtml(c.icon)} ${escapeHtml(c.label)}
                  <span class="hint">${nachKat.get(c.key).length}</span></h2>
                <div class="card-grid">
                  ${nachKat.get(c.key).map((x) => `<div class="card compendium-card">
                    <a href="#/compendium/${c.key}/${encodeURIComponent(x.slug)}" style="color:inherit;text-decoration:none;">
                      <strong>${escapeHtml(x.name)}</strong>${x.isHomebrew ? '<span class="badge">Homebrew</span>' : ""}
                    </a>
                    <div class="tag-row">
                      <button class="favorite-star active" data-unfav="${escapeHtml(c.key)}:${escapeHtml(x.slug)}"
                              title="Aus den Favoriten entfernen" aria-label="Aus den Favoriten entfernen">★</button>
                    </div>
                  </div>`).join("")}
                </div>
              </section>`).join("") : `
              <p class="hint">Noch nichts gemerkt. Der Stern auf jeder Detailseite und in jeder Liste legt
                einen Eintrag hier ab.</p>
              <div class="card-grid">
                ${CATS.map((c) => `<a class="card" href="#/compendium/${c.key}"><h3>${c.label}</h3></a>`).join("")}
              </div>`}
          </div>`;

        root.querySelectorAll("[data-unfav]").forEach((btn) => btn.addEventListener("click", () => {
          const key = btn.dataset.unfav;
          const trenner = key.indexOf(":");
          toggleFav(key.slice(0, trenner), key.slice(trenner + 1));
          paint();
        }));
      }
      paint();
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

      // Zauber nach Grad in Abschnitte gliedern. Bei ueber 400 Eintraegen ist
      // eine einzige Kartenflaeche nicht zu ueberblicken, und der Grad ist die
      // Ordnung, in der man Zauber tatsaechlich sucht. Alle anderen Kategorien
      // bleiben eine einfache Liste.
      function listHtml(list) {
        if (!list.length) return '<p class="hint">Keine Treffer.</p>';
        if (cat !== "spells") return `<div class="card-grid">${list.map(cardHtml).join("")}</div>`;
        const byLevel = new Map();
        for (const x of list) {
          const lvl = Number(x.level) || 0;
          if (!byLevel.has(lvl)) byLevel.set(lvl, []);
          byLevel.get(lvl).push(x);
        }
        return [...byLevel.keys()].sort((a, b) => a - b).map((lvl) => `
          <section class="level-section">
            <h2 class="level-heading">${lvl === 0 ? "Zaubertricks" : `Grad ${lvl}`}
              <span class="hint">${byLevel.get(lvl).length}</span></h2>
            <div class="card-grid">${byLevel.get(lvl).map(cardHtml).join("")}</div>
          </section>`).join("");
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

      // Der Rahmen (Überschrift, Suchfeld, Filter) wird EINMAL gebaut, die
      // Trefferliste danach für sich.
      //
      // Vorher zeichnete jeder Tastendruck die ganze Seite neu - samt
      // Suchfeld. Das Feld war danach ein anderes Element, der Fokus lag
      // wieder im Nichts, und man konnte nur einen Buchstaben auf einmal
      // eingeben. Solange die Eingabe selbst stehen bleibt, gibt es das
      // Problem gar nicht erst: Fokus, Schreibmarke, Textauswahl und die
      // Zeichenzusammensetzung mobiler Tastaturen bleiben unangetastet.
      function paintBody() {
        const list = filtered();
        const body = root.querySelector("#c-body");
        if (!body) return;
        body.innerHTML = renderCompare() + listHtml(list);
        const zaehler = root.querySelector("#c-count");
        if (zaehler) zaehler.textContent = `${list.length} von ${all.length}`;
        wireBody();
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
              <span class="hint" id="c-count">${list.length} von ${all.length}</span>
            </div>
            <div id="c-body">${renderCompare()}${listHtml(list)}</div>
          </div>`;

        root.querySelector("#c-search").addEventListener("input", (e) => { query = e.target.value; paintBody(); });
        root.querySelector("#c-hide-homebrew").addEventListener("change", (e) => { hideHomebrew = e.target.checked; paintBody(); });
        wireBody();
      }

      // Alles, was in der Trefferliste hängt, muss nach jedem paintBody() neu
      // verdrahtet werden - die Elemente darin sind dann neu.
      function wireBody() {
        root.querySelectorAll("[data-fav]").forEach((btn) => btn.addEventListener("click", () => { toggleFav(cat, btn.dataset.fav); paintBody(); }));
        root.querySelectorAll("[data-compare]").forEach((cb) => cb.addEventListener("change", () => {
          const id = cb.dataset.compare;
          if (cb.checked) {
            compareIds.push(id);
            if (compareIds.length > 2) compareIds.shift();
          } else {
            compareIds = compareIds.filter((x) => x !== id);
          }
          paintBody();
        }));
        const clearBtn = root.querySelector("#compare-clear");
        if (clearBtn) clearBtn.addEventListener("click", () => { compareIds = []; paintBody(); });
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
      // Voelker haben seit js/data-races-extra.js dieselbe Ebene wie Klassen:
      // ein Stammvolk mit Untervoelkern.
      const subraces = cat === "races" ? item.subraces || [] : [];
      const parentRace = cat === "races" && item.parentRace
        ? (window.DND_DATA.races || []).find((r) => r.slug === item.parentRace) : null;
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
          ${item.isParentRace ? '<p class="hint">Stammvolk – bei der Charaktererstellung wählst du direkt eines der Untervölker.</p>' : ""}
          ${parentRace ? `<p class="hint">Untervolk von <a href="#/compendium/races/${escapeHtml(parentRace.slug)}">${escapeHtml(parentRace.name)}</a>${
            (parentRace.subraces || []).filter((x) => x.slug !== item.slug).length
              ? " · weitere: " + (parentRace.subraces || []).filter((x) => x.slug !== item.slug)
                  .map((x) => `<a href="#/compendium/races/${escapeHtml(parentRace.slug)}/${escapeHtml(x.slug)}">${escapeHtml(x.name)}</a>`).join(", ")
              : ""}</p>` : ""}
          ${window.DND_DETAIL.fields(cat, item)}
          <h2>Beschreibung</h2>
          <div class="note-body">${renderMarkdown(item.description || item.desc || "")}</div>
          ${item.story ? `<h2>Geschichte</h2><div class="note-body">${renderMarkdown(item.story)}</div>` : ""}
          ${cat === "classes" && item.featuresByLevel ? `<h2>Klassenmerkmale Stufe 1–20</h2>
            <div class="feature-levels">${window.DND_DETAIL.featuresByLevelHtml(item.featuresByLevel)}</div>
            <p class="hint">Merkmale der Unterklasse stehen auf deren eigener Seite.</p>` : ""}
          ${subraces.length ? `<h2>Untervölker</h2><div class="card-grid">${subraces.map((sr) => `
            <a class="card" href="#/compendium/races/${item.slug}/${sr.slug}" style="color:inherit;text-decoration:none;">
              <strong>${escapeHtml(sr.name)}${sr.isHomebrew ? '<span class="badge">Homebrew</span>' : ""}</strong>
              <p class="hint">${escapeHtml((sr.description || "").slice(0, 140))}${(sr.description || "").length > 140 ? "…" : ""}</p>
            </a>`).join("")}</div>` : ""}
          ${subclasses.length ? `<h2>Unterklassen</h2><div class="card-grid">${subclasses.map((s) => `
            <a class="card" href="#/compendium/classes/${item.slug}/${s.slug}" style="color:inherit;text-decoration:none;">
              <strong>${escapeHtml(s.name)}${s.isHomebrew ? '<span class="badge">Homebrew</span>' : ""}</strong>
              <p class="hint">${escapeHtml((s.description || "").slice(0, 140))}${(s.description || "").length > 140 ? "…" : ""}</p>
            </a>`).join("")}</div>` : ""}
        </div>`;
      root.querySelector("#fav-btn").addEventListener("click", () => { toggleFav(cat, item.slug); window.DND_NAV.route(); });
    },
  };

  window.DND_VIEWS.compendiumSubraceDetail = {
    render(params, root) {
      const [raceSlug, subSlug] = params;
      const race = (window.DND_DATA.races || []).find((r) => r.slug === raceSlug);
      const sub = (race?.subraces || []).find((s) => s.slug === subSlug);
      if (!sub) {
        root.innerHTML = `<div class="page"><p class="error">Untervolk nicht gefunden.</p>
          <p><a href="#/compendium/races">Zurück zu den Völkern</a></p></div>`;
        return;
      }
      root.innerHTML = `<div class="page">
        <p><a class="linklike" href="#/compendium/races/${encodeURIComponent(race.slug)}">← ${escapeHtml(race.name)}</a></p>
        <div class="book-page">${window.DND_DETAIL.panel.subrace(sub)}</div>
      </div>`;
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
          ${window.DND_DETAIL.subclassSpellsHtml(sub)}
          <h2>Merkmale</h2>
          ${window.DND_DETAIL.featuresByLevelHtml(sub.featuresByLevel)}
        </div>`;
    },
  };
})();
