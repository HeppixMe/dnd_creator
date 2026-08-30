// Gemeinsamer Detail-Renderer fuer Kompendium, Assistent und die
// Nachschlagen-Spalte im Spielbereich.
//
// Vor dieser Datei gab es zwei fast identische Renderer - das `detail`-Objekt
// in wizard.js und `detailFields` in views-compendium.js - mit byte-gleichen
// STAT_LABELS/statLabel/statValue. Beide waren modul-privat, also musste jede
// dritte Stelle wieder kopieren. Hier liegt beides einmal.
//
// Es gibt bewusst ZWEI Darstellungsformen, weil die Aufrufer verschieden sind:
//   panel.<kategorie>(x)  vollstaendige Panel-Darstellung inklusive Titel,
//                         wie sie der Assistent und die Nachschlagen-Spalte
//                         in einer schmalen Spalte brauchen
//   fields(kategorie, x)  nur die Kennzahlen-Raster, weil die Kompendium-
//                         Detailseite Titel, Beschreibung und Geschichte
//                         selbst rendert
window.DND_DETAIL = (function () {
  const { escapeHtml, renderMarkdown, rarityLabel } = window.DND_LIB;
  const R = () => window.DND_RULES;

  // Kategorien einmal beschrieben. `key` ist der DND_DATA-Schluessel (Plural),
  // `singular` der im Assistenten benutzte Name.
  const CATEGORIES = [
    { key: "races", singular: "race", label: "Völker", icon: "🧝" },
    { key: "classes", singular: "class", label: "Klassen", icon: "⚔️" },
    { key: "backgrounds", singular: "background", label: "Hintergründe", icon: "📜" },
    { key: "spells", singular: "spell", label: "Zaubersprüche", icon: "✨" },
    { key: "items", singular: "item", label: "Gegenstände", icon: "🎒" },
    { key: "monsters", singular: "monster", label: "Monster", icon: "🐉" },
    { key: "feats", singular: "feat", label: "Talente", icon: "🏅" },
  ];

  function category(cat) {
    return CATEGORIES.find((c) => c.key === cat || c.singular === cat) || null;
  }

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

  const ABILITY_KEYS = ["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"];

  // `featuresByLevel` traegt entweder blanke Namen (["Kampfstil"]) oder
  // { name, text }-Objekte mit vollem Regeltext. Diese Darstellung zeigt
  // beides: Name immer, Text nur wenn vorhanden.
  const { featureName, featureText } = window.DND_LIB;
  function featuresByLevelHtml(featuresByLevel) {
    const entries = Object.entries(featuresByLevel || {}).sort((a, b) => Number(a[0]) - Number(b[0]));
    return entries.map(([lvl, feats]) => `
      <div class="feature-level">
        <h5>Stufe ${escapeHtml(lvl)}</h5>
        ${feats.map((f) => {
          const name = featureName(f);
          const text = featureText(f);
          return text
            ? `<p><strong>${escapeHtml(name)}.</strong> ${renderMarkdown(text)}</p>`
            : `<p><strong>${escapeHtml(name)}</strong></p>`;
        }).join("")}
      </div>`).join("");
  }

  // ------------------------------------------------------------- Panelform
  const storyBlock = (x) => (x.story ? `<h4>Geschichte</h4><div class="note-body">${renderMarkdown(x.story)}</div>` : "");
  const attributionBlock = (x) => (x.attribution ? `<p class="hint">${escapeHtml(x.attribution)}</p>` : "");

  // Untervoelker eines Stammvolks bzw. Geschwister eines Untervolks. Beide
  // Richtungen, damit man von jeder Seite aus zum Rest kommt.
  function subraceListHtml(r) {
    if (Array.isArray(r.subraces) && r.subraces.length) {
      return `<h4>Untervölker</h4><ul class="subrace-list">${r.subraces.map((s) => `
        <li><a href="#/compendium/races/${encodeURIComponent(r.slug)}/${encodeURIComponent(s.slug)}">${escapeHtml(s.name)}</a>
          <span class="hint">${escapeHtml(abilitySummary(s))}</span></li>`).join("")}</ul>`;
    }
    if (!r.parentRace) return "";
    const parent = (window.DND_DATA.races || []).find((x) => x.slug === r.parentRace);
    if (!parent) return "";
    const others = (parent.subraces || []).filter((s) => s.slug !== r.slug);
    return `<p class="hint">Untervolk von <a href="#/compendium/races/${encodeURIComponent(parent.slug)}">${escapeHtml(parent.name)}</a>${
      others.length ? ` · weitere: ${others.map((s) => `<a href="#/compendium/races/${encodeURIComponent(parent.slug)}/${encodeURIComponent(s.slug)}">${escapeHtml(s.name)}</a>`).join(", ")}` : ""}</p>`;
  }

  const abilitySummary = (x) => Object.entries(x.abilityBonuses || {}).map(([k, v]) => {
    const a = R().ABILITIES.find((y) => y.key === k); return `${a ? a.abk : k} ${v >= 0 ? "+" : ""}${v}`;
  }).join(", ") || "keine Boni";

  const panel = {
    race: (r) => `<h3>${escapeHtml(r.name)}</h3>
      <p class="book-meta">${escapeHtml(r.size || "")} · Bewegungsrate ${R().speedText(r.speed)} · ${escapeHtml(r.source || "")}</p>
      ${r.isParentRace
        ? '<p class="hint">Stammvolk – bei der Charaktererstellung wählst du direkt eines der Untervölker.</p>'
        : `<p><strong>Attributsboni:</strong> ${Object.entries(r.abilityBonuses || {}).map(([k, v]) => {
            const a = R().ABILITIES.find((x) => x.key === k); return `${a ? a.de : k} ${v >= 0 ? "+" : ""}${v}`;
          }).join(", ") || "keine"}</p>`}
      <div class="note-body">${renderMarkdown(r.description || "")}</div>
      ${(r.traits || []).length ? `<h4>${r.isParentRace ? "Allen Untervölkern gemeinsam" : "Merkmale"}</h4><ul>${r.traits.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>` : ""}
      ${subraceListHtml(r)}
      ${storyBlock(r)}
      ${attributionBlock(r)}`,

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
      <h4>Klassenmerkmale</h4>
      ${featuresByLevelHtml(c.featuresByLevel)}
      ${storyBlock(c)}
      ${attributionBlock(c)}`;
    },

    subrace: (s) => `<h3>${escapeHtml(s.name)}${s.isHomebrew ? '<span class="badge">Homebrew</span>' : ""}</h3>
      <p class="book-meta">${escapeHtml(s.parentRaceName ? `Untervolk · ${s.parentRaceName}` : (s.source || ""))}</p>
      <p><strong>Attributsboni:</strong> ${Object.entries(s.abilityBonuses || {}).map(([k, v]) => {
        const a = R().ABILITIES.find((x) => x.key === k); return `${a ? a.de : k} ${v >= 0 ? "+" : ""}${v}`;
      }).join(", ") || "keine"}</p>
      <div class="note-body">${renderMarkdown(s.description || "")}</div>
      ${(s.traits || []).length ? `<h4>Merkmale</h4><ul>${s.traits.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>` : ""}
      ${storyBlock(s)}`,

    subclass: (s) => `<h3>${escapeHtml(s.name)}${s.isHomebrew ? '<span class="badge">Homebrew</span>' : ""}</h3>
      <p class="book-meta">${escapeHtml(s.source || "")}</p>
      <div class="note-body">${renderMarkdown(s.description || "")}</div>
      <h4>Merkmale</h4>
      ${featuresByLevelHtml(s.featuresByLevel)}
      ${storyBlock(s)}`,

    background: (b) => `<h3>${escapeHtml(b.name)}</h3>
      <p class="book-meta">${escapeHtml(b.source || "")}</p>
      <div class="note-body">${renderMarkdown(b.description || "")}</div>
      <p><strong>Fertigkeiten:</strong> ${escapeHtml((b.skillProficiencies || []).join(", ") || "–")}</p>
      <p><strong>Ausrüstung:</strong> ${escapeHtml((b.equipment || []).map((e) => `${e.quantity > 1 ? e.quantity + "× " : ""}${R().resolveItem(e.itemSlug).name}`).join(", ") || "–")}</p>
      ${b.feature ? `<p><strong>Merkmal:</strong> ${escapeHtml(b.feature)}</p>` : ""}
      ${storyBlock(b)}
      ${attributionBlock(b)}`,

    spell: (s) => `<h3>${escapeHtml(s.name)}</h3>
      <p class="book-meta">${s.level === 0 ? "Zaubertrick" : `Grad ${s.level}`} · ${escapeHtml(s.school || "")}</p>
      <p><strong>Wirkzeit:</strong> ${escapeHtml(s.castingTime || "–")}<br/>
         <strong>Reichweite:</strong> ${escapeHtml(s.range || "–")}<br/>
         <strong>Komponenten:</strong> ${escapeHtml(s.components || "–")}<br/>
         <strong>Wirkungsdauer:</strong> ${escapeHtml(s.duration || "–")}</p>
      <div class="note-body">${renderMarkdown(s.description || "")}</div>
      ${storyBlock(s)}
      ${attributionBlock(s)}`,

    item: (i) => `<h3>${escapeHtml(i.name)}</h3>
      <p class="book-meta">${escapeHtml(i.category || "")} · ${rarityLabel(i.rarity || "common")} · ${escapeHtml(i.cost || "–")} · ${escapeHtml(i.weight || "–")}</p>
      <div class="note-body">${renderMarkdown(i.description || "")}</div>
      ${i.stats && Object.keys(i.stats).length ? `<h4>Werte</h4><ul>${Object.entries(i.stats).map(([k, v]) => `<li>${escapeHtml(statLabel(k))}: ${escapeHtml(statValue(v))}</li>`).join("")}</ul>` : ""}
      ${storyBlock(i)}`,

    // Regeleintraege (Zustaende, Waffeneigenschaften, Kurzregeln) kommen nicht
    // aus DND_DATA, sondern aus data-rules-text.js.
    rule: (x) => `<h3>${escapeHtml(x.name)}</h3>
      <p class="book-meta">${escapeHtml(x.groupLabel || "Regel")}${x.source ? " · " + escapeHtml(x.source) : ""}</p>
      <div class="note-body">${renderMarkdown(x.description || "")}</div>`,

    monster: (m) => `<h3>${escapeHtml(m.name)}</h3>
      <p class="book-meta">${escapeHtml(m.size || "")} ${escapeHtml(m.type || "")} · HG ${m.challengeRating ?? "?"}</p>
      <p><strong>RK:</strong> ${m.armorClass ?? "–"} · <strong>TP:</strong> ${m.hitPoints ?? "–"} · <strong>Bewegung:</strong> ${escapeHtml(m.speed || "–")}</p>
      <div class="note-body">${renderMarkdown(m.description || "")}</div>`,
  };

  // Panel fuer einen Eintrag, egal ob die Kategorie im Singular oder Plural
  // benannt wurde. Unbekannte Kategorien fallen auf eine schlichte
  // Name-plus-Beschreibung-Darstellung zurueck statt zu werfen.
  function render(cat, x) {
    if (!x) return "";
    const info = category(cat);
    const fn = panel[info ? info.singular : cat];
    if (fn) return fn(x);
    return `<h3>${escapeHtml(x.name || "")}</h3>
      <div class="note-body">${renderMarkdown(x.description || "")}</div>`;
  }

  // ---------------------------------------------------- Kennzahlen-Raster
  function fields(cat, x) {
    switch (category(cat)?.key) {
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
          ${ABILITY_KEYS.map((k) => `<div>${k.slice(0, 3).toUpperCase()}<br>${x[k] ?? "-"}</div>`).join("")}
        </div>
        ${(x.actions || []).length ? `<h3>Aktionen</h3>${x.actions.map((a) => `<p><strong>${escapeHtml(a.name)}.</strong> ${escapeHtml(a.description || "")}</p>`).join("")}` : ""}
        ${(x.legendaryActions || []).length ? `<h3>Legendäre Aktionen</h3>${x.legendaryActions.map((a) => `<p><strong>${escapeHtml(a.name)}.</strong> ${escapeHtml(a.description || "")}</p>`).join("")}` : ""}
        ${(x.specialAbilities || []).length ? `<h3>Besondere Fähigkeiten</h3>${x.specialAbilities.map((a) => `<p><strong>${escapeHtml(a.name)}.</strong> ${escapeHtml(a.description || "")}</p>`).join("")}` : ""}`;
      case "classes": {
        const ru = R().rulesFor(x.slug) || {};
        return `<div class="stat-grid">
          <div>Trefferwürfel<br>d${x.hitDie ?? 8}</div>
          <div>Hauptattribut<br>${escapeHtml(x.primaryAbility || "-")}</div>
          <div>Zauberwirkend<br>${x.spellcasting ? "Ja" : "Nein"}</div>
          <div>Rettungswürfe<br>${(ru.savingThrows || []).map((k) => R().ABILITIES.find((a) => a.key === k)?.de || k).join(", ") || "-"}</div>
          <div>Übungen (Rüstung)<br>${(ru.armor || []).map((k) => R().ARMOR_LABELS[k]).join(", ") || "keine"}</div>
          <div>Startausrüstung<br>${escapeHtml((ru.equipment || []).join(", ") || "-")}</div>
          <div>Unterklasse ab Stufe<br>${ru.subclassLevel ?? "-"}</div>
        </div>`;
      }
      case "feats": {
        const bonus = x.ability
          ? x.ability.choices.map((k) => R().ABILITIES.find((a) => a.key === k)?.de || k).join(" oder ") + " +1"
          : "–";
        return `<div class="stat-grid">
          <div>Voraussetzung<br>${escapeHtml(x.prereq?.text || "keine")}</div>
          <div>Attributsbonus<br>${escapeHtml(bonus)}</div>
        </div>`;
      }
      case "races":
        return Object.keys(x.abilityBonuses || {}).length || x.speed
          ? `<div class="stat-grid">
              <div>Größe<br>${escapeHtml(x.size || "-")}</div>
              <div>Bewegungsrate<br>${R().speedText(x.speed)}</div>
            </div>`
          : "";
      default:
        return "";
    }
  }

  return { CATEGORIES, category, statLabel, statValue, panel, render, fields, featuresByLevelHtml };
})();
