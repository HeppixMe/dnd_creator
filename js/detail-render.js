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

  // Konkrete Werte werden ueberall als dieselbe Begriffsliste dargestellt.
  // Zeilen ohne Wert fallen raus, damit kein Eintrag eine Wand aus "–" wird.
  // Werte duerfen HTML enthalten (Links), Beschriftungen nie - deshalb wird
  // nur die Beschriftung hier maskiert; Werte maskiert der Aufrufer.
  function valueList(rows) {
    const kept = (rows || []).filter(([, v]) => v != null && v !== "" && v !== "–");
    if (!kept.length) return "";
    return `<dl class="value-list">${kept
      .map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${v}</dd>`).join("")}</dl>`;
  }
  const list = (arr) => (Array.isArray(arr) && arr.length ? escapeHtml(arr.join(", ")) : "");
  // { "Konstitution": 10 } -> "Konstitution +10"
  const bonusMap = (obj) => Object.entries(obj || {})
    .map(([k, v]) => `${escapeHtml(k)} ${R().signed(Number(v))}`).join(", ");

  // `featuresByLevel` traegt entweder blanke Namen (["Kampfstil"]) oder
  // { name, text }-Objekte mit vollem Regeltext. Diese Darstellung zeigt
  // beides: Name immer, Text nur wenn vorhanden.
  const { featureName, featureText } = window.DND_LIB;
  function featuresByLevelHtml(featuresByLevel) {
    const entries = Object.entries(featuresByLevel || {}).sort((a, b) => Number(a[0]) - Number(b[0]));
    return entries.map(([lvl, feats]) => `
      <div class="feature-level">
        <h5>Stufe ${escapeHtml(lvl)}</h5>
        <dl class="feature-list">${feats.map((f) => {
          const name = featureName(f);
          const text = featureText(f);
          return `<dt>${escapeHtml(name)}</dt>
            <dd>${text ? renderMarkdown(text) : '<span class="hint">Ohne eigenen Regeltext im Datensatz.</span>'}${featureChoices(name)}</dd>`;
        }).join("")}</dl>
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

  // Monster bringen in js/data.js weit mehr konkrete Werte mit, als frueher
  // angezeigt wurde: Rettungswuerfe, Fertigkeiten, Sinne, Sprachen und die
  // vier Schadens-/Zustandslisten standen ungenutzt im Datensatz. Der
  // Uebungsbonus steht dort NICHT - er folgt aber zwingend aus dem HG und
  // wird deshalb hier gerechnet statt weggelassen.
  // Zahlen mit Tausendertrennung.
  //
  // Die Oberflächenschicht (js/i18n.js) kann diese Zahlen nicht übersetzen:
  // sie sieht an "8.400" nicht, ob der Punkt ein Tausendertrenner oder ein
  // Dezimalpunkt ist - und "8.400" liest sich auf Englisch als acht Komma
  // vier. Deshalb entscheidet hier die Sprache.
  const zahlLang = (n) => Number(n).toLocaleString(window.DND_I18N?.istEnglisch?.() ? "en-US" : "de-DE");

  function monsterValuesHtml(m) {
    const pb = R().proficiencyBonusForCr(m.challengeRating);
    return valueList([
      ["Rüstungsklasse", m.armorClass == null ? "" : escapeHtml(String(m.armorClass)) + (m.armorClassDetail ? ` (${escapeHtml(m.armorClassDetail)})` : "")],
      ["Trefferpunkte", m.hitPoints == null ? "" : escapeHtml(String(m.hitPoints)) + (m.hitDice ? ` (${escapeHtml(m.hitDice)})` : "")],
      ["Bewegungsrate", escapeHtml(m.speed || "")],
      ["Rettungswürfe", bonusMap(m.savingThrows)],
      ["Fertigkeiten", bonusMap(m.skills)],
      ["Schadensverwundbarkeiten", list(m.damageVulnerabilities)],
      ["Schadensresistenzen", list(m.damageResistances)],
      ["Schadensimmunitäten", list(m.damageImmunities)],
      ["Zustandsimmunitäten", list(m.conditionImmunities)],
      ["Sinne", escapeHtml(m.senses || "")],
      ["Sprachen", escapeHtml(m.languages || "")],
      ["Herausforderungsgrad", m.challengeRating == null ? "" : `${escapeHtml(String(m.challengeRating))}${m.xp ? ` (${zahlLang(m.xp)} EP)` : ""}`],
      ["Übungsbonus", pb == null ? "" : R().signed(pb)],
    ]);
  }

  // Attributswert und der daraus folgende Modifikator - der Modifikator ist
  // die Zahl, die man beim Wuerfeln tatsaechlich braucht.
  function abilityGridHtml(m) {
    if (!ABILITY_KEYS.some((k) => m[k] != null)) return "";
    return `<div class="ability-grid compact">${ABILITY_KEYS.map((k) => {
      const a = R().ABILITIES.find((x) => x.key === k);
      const score = m[k];
      return `<div>${escapeHtml(a ? a.abk : k)}<br>${score == null ? "–" : `${score} (${R().signed(R().abilityMod(score))})`}</div>`;
    }).join("")}</div>`;
  }

  // Bei Angriffen steht der Angriffsbonus vorneweg - im Bestand fehlt er,
  // herleiten laesst er sich aber (siehe R().monsterAttackBonus).
  const namedBlock = (title, arr, h, monster) => (Array.isArray(arr) && arr.length
    ? `<${h}>${title}</${h}>${arr.map((a) => {
      // Nennt die Beschreibung den Angriffsbonus schon selbst (das englische
      // SRD immer: "+9 to hit"), steht er nicht noch einmal davor.
      const nenntBonus = /\bto hit\b|auf den Angriffswurf/.test(String(a.description || ""));
      const bonus = monster && !nenntBonus ? R().monsterAttackBonus(a, monster) : null;
      // Viele Beschreibungen wiederholen den Namen der Aktion ("Krummsäbel.
      // Waffenangriff ..."), der eine Zeile weiter oben schon fett steht.
      const name = String(a.name || "");
      let text = String(a.description || "");
      if (name && text.startsWith(name + ".")) text = text.slice(name.length + 1).trimStart();
      return `<div class="stat-action">
        <strong>${escapeHtml(name)}.</strong>${bonus == null ? "" : ` <span class="attack-bonus">${R().signed(bonus)} auf den Angriff</span>,`} ${renderMarkdown(text)}
      </div>`;
    }).join("")}`
    : "");
  // Die Ueberschriftsebene haengt vom Aufrufer ab: im Panel steht der Name
  // des Monsters als h3, auf der Detailseite als h1 mit h2-Abschnitten -
  // ein festes h4 waere in einem der beiden Faelle eine Ebene daneben.
  const monsterBlocksHtml = (m, h = "h4") => namedBlock("Besondere Fähigkeiten", m.specialAbilities, h, m)
    + namedBlock("Aktionen", m.actions, h, m)
    + namedBlock("Reaktionen", m.reactions, h, m)
    + namedBlock("Legendäre Aktionen", m.legendaryActions, h, m);

  const skillNames = (keys) => (keys || []).map((k) => R().SKILLS.find((x) => x.key === k)?.de || k);
  const abilityNames = (keys) => (keys || []).map((k) => R().ABILITIES.find((x) => x.key === k)?.de || k);

  // Alles, was eine Klasse an harten Zahlen mitbringt. Die Zauberwerte
  // kommen als Formel, weil ohne Charakter kein Uebungsbonus und kein
  // Attributsmodifikator feststeht - eine ausgedachte Zahl waere falsch.
  function classValuesHtml(c) {
    const ru = R().rulesFor(c.slug) || {};
    const sc = R().spellcastingNumbers(c.slug, null, null);
    const gold = R().STARTING_GOLD[c.slug];
    const sk = ru.skillChoices || {};
    return valueList([
      ["Trefferwürfel", `1W${c.hitDie ?? 8} pro Klassenstufe`],
      ["Trefferpunkte (Stufe 1)", `${c.hitDie ?? 8} + Konstitutionsmodifikator`],
      ["Trefferpunkte je weiterer Stufe", `1W${c.hitDie ?? 8} (oder ${Math.floor((c.hitDie ?? 8) / 2) + 1}) + Konstitutionsmodifikator`],
      ["Rettungswurf-Übungen", escapeHtml(abilityNames(ru.savingThrows).join(", "))],
      ["Rüstungs-Übungen", (ru.armor || []).map((k) => R().ARMOR_LABELS[k]).join(", ") || "keine"],
      ["Waffen-Übungen", list(ru.weapons)],
      ["Werkzeug-Übungen", list(ru.tools) || "keine"],
      ["Fertigkeiten", sk.count ? `${sk.count} aus: ${escapeHtml(skillNames(sk.from).join(", "))}` : ""],
      // Die echten Wahlmoeglichkeiten des Regelwerks (js/startkit.js); nur
      // wenn es fuer diese Klasse keinen Bausatz gibt, bleibt die alte
      // flache Liste stehen.
      ["Startausrüstung", (() => {
        const zeilen = window.DND_STARTKIT?.summary("class", c.slug) || [];
        return zeilen.length
          ? `<ul class="kit-summary">${zeilen.map((z) => `<li>${escapeHtml(z)}</li>`).join("")}</ul>`
          : list(ru.equipment);
      })()],
      ["Startgold statt Ausrüstung", gold ? `${gold.dice}W${gold.sides}${gold.mult > 1 ? ` × ${gold.mult}` : ""} GM (Ø ${Math.round(gold.dice * (gold.sides + 1) / 2 * gold.mult)} GM)` : ""],
      ["Unterklasse ab Stufe", ru.subclassLevel == null ? "" : String(ru.subclassLevel)],
      ["Attributssteigerungen auf Stufe", R().asiLevelsFor(c.slug).join(", ")],
      ["Zauberattribut", sc ? escapeHtml(sc.ability) : "kein Zauberwirken"],
      ["Zauberrettungswurf-SG", sc ? escapeHtml(sc.saveDc) : ""],
      ["Zauberangriffsbonus", sc ? escapeHtml(sc.attack) : ""],
      ["Zauber", sc ? (sc.prepares ? "werden täglich vorbereitet" : "fest bekannt") : ""],
    ]);
  }

  // Zauberplaetze und Zaubertricks Stufe fuer Stufe. Ohne diese Tabelle
  // steht in der Klassenbeschreibung nirgends, wie viele Plaetze man
  // wann hat - genau die Zahl, die man beim Aufstieg sucht.
  // Merkmale, deren Wert mit der Stufe waechst - Hinterhaeltiger Angriff,
  // Kampfrausch, Kampfkunst und so weiter. Im Bestand stand nur der Name;
  // die Zahl, um die es geht, fehlte. Hier steht die ganze Reihe.
  function scalingTableHtml(classSlug) {
    const werte = R().STUFENWERTE?.[classSlug];
    if (!werte) return "";
    const merkmale = Object.keys(werte(1));
    const bloecke = merkmale.map((merkmal) => {
      const reihe = R().scalingTable(classSlug, merkmal);
      // Unter zwei Stufen gibt es nichts zu zeigen; ueber zehn waechst der
      // Wert linear mit der Stufe (Ki-Punkte, Handauflegen, Zauberpunkte) -
      // eine zwanzigzeilige Tabelle sagt da weniger als der Merkmalstext.
      if (reihe.length < 2 || reihe.length > 10) return "";
      return `<h4>${escapeHtml(merkmal)} nach Stufe</h4>
        <div class="table-scroll"><table class="slot-table">
          <thead><tr><th>ab Stufe</th><th>Wert</th></tr></thead>
          <tbody>${reihe.map((z) => `<tr><td>${z.level}</td><td>${escapeHtml(z.wert)}</td></tr>`).join("")}</tbody>
        </table></div>`;
    }).filter(Boolean);
    return bloecke.join("");
  }

  function slotTableHtml(classSlug) {
    const ru = R().rulesFor(classSlug);
    if (!ru || !ru.caster) return "";
    const rows = [];
    for (let lvl = 1; lvl <= 20; lvl++) {
      const slots = R().spellSlotsFor(classSlug, lvl);
      if (!slots.some((n) => n > 0)) continue;
      rows.push({ lvl, cantrips: R().cantripsFor(classSlug, lvl), slots });
    }
    if (!rows.length) return "";
    const maxGrad = rows.reduce((m, r) => Math.max(m, r.slots.reduce((n, c, i) => (c > 0 ? i + 1 : n), 0)), 0);
    return `<details class="value-table"><summary>Zauberplätze Stufe 1–20</summary>
      <div class="table-scroll"><table>
        <thead><tr><th>Stufe</th><th>Tricks</th>${
          Array.from({ length: maxGrad }, (_, i) => `<th>${i + 1}.</th>`).join("")}</tr></thead>
        <tbody>${rows.map((r) => `<tr><td>${r.lvl}</td><td>${r.cantrips || "–"}</td>${
          Array.from({ length: maxGrad }, (_, i) => `<td>${r.slots[i] || "–"}</td>`).join("")}</tr>`).join("")}</tbody>
      </table></div></details>`;
  }

  function raceValuesHtml(r) {
    const lang = R().RACE_LANGUAGES[r.slug] || R().RACE_LANGUAGE_FALLBACK;
    const ph = R().physiqueFor(r.slug);
    // Koerpergroessen brauchen zwei Nachkommastellen: formatMeters rundet auf
    // eine, und "1,8 m" statt "1,75 m" laesst die Spanne 1,55-1,95 zu einer
    // einzigen Zahl zusammenfallen.
    const m = (v) => `${Number(v).toFixed(2).replace(".", ",")} m`;
    return valueList([
      ["Größenklasse", escapeHtml(r.size || "")],
      ["Bewegungsrate", R().speedText(r.speed)],
      ["Attributsboni", Object.entries(r.abilityBonuses || {}).map(([k, v]) => {
        const a = R().ABILITIES.find((x) => x.key === k); return `${escapeHtml(a ? a.de : k)} ${R().signed(Number(v))}`;
      }).join(", ") || "keine"],
      ["Sprachen", `${escapeHtml(lang.fixed.join(", "))}${lang.choices ? ` + ${lang.choices} nach Wahl` : ""}`],
      ["Alter", `Ø ${ph.age[1]} Jahre (${ph.age[0]} – ${ph.age[2]})`],
      ["Körpergröße", `Ø ${m(ph.height[1])} (${m(ph.height[0])} – ${m(ph.height[2])})`],
      ["Gewicht", `Ø ${ph.weight[1]} kg (${ph.weight[0]} – ${ph.weight[2]} kg)`],
    ]) + (ph.source === "size"
      ? '<p class="hint">Alter, Größe und Gewicht sind aus der Größenklasse abgeleitet – dieses Volk hat keine eigenen Angaben im Regelwerk.</p>'
      : "");
  }

  // Erweiterte Zauberliste einer Unterklasse (Patron-, Domaenen-, Eid- und
  // Zirkelzauber). Sie stand bisher nirgends - wer beim Unhold nachsah, fand
  // kein Wort davon, dass er Feuerball bekommt.
  // Bringt die Unterklasse das Zauberwirken erst mit (Orden der ruchlosen
  // Seele), steht das nirgends an der Klasse - also hier.
  function subclassCastingHtml(s) {
    const t = (window.DND_SUBCLASS_CASTING || {})[s.slug];
    if (!t) return "";
    const alsKlasse = (window.DND_DATA.classes || []).find((c) => c.slug === t.liste);
    const teiler = t.stufenteiler || 1;
    const R2 = R();
    const zeilen = [3, 5, 9, 13, 17, 20]
      .filter((lvl) => lvl >= (t.ab || 1))
      .map((lvl) => {
        const plaetze = R2.spellSlotsFor(t.klasse, lvl, s.slug);
        const grad = R2.maxSpellLevelFor(t.klasse, lvl, s.slug);
        const zahl = plaetze[grad - 1] || 0;
        const bekannt = R2.spellsKnownFor(t.klasse, lvl, undefined, s.slug);
        // Ohne `abilityMod` liefert spellsKnownFor nur die Zahl aus der
        // Klassentabelle (Barde/Zauberer/Hexenmeister/Waldlaeufer) und sonst
        // null. Vorher stand dort fest eine 3 - bei einem vorbereitenden
        // Zauberwirker haette das eine erfundene "bekannte Zauber"-Zahl
        // ergeben, denn ein Vorbereiter kennt mehr, als er vorbereitet.
        const bekanntTeil = bekannt == null ? "" : ` · ${bekannt} bekannte Zauber`;
        return [`Stufe ${lvl}`, grad ? `${zahl} ${zahl === 1 ? "Platz" : "Plätze"} vom ${grad}. Grad · ${R2.cantripsFor(t.klasse, lvl, s.slug)} Zaubertricks${bekanntTeil}` : "noch kein Zauberwirken"];
      });
    const attribut = ABILITIES_DE(t.caster?.ability);
    return `<h4>Zauberwirken</h4>
      <p class="hint">${escapeHtml(`Diese Unterklasse bringt das Zauberwirken selbst mit: ab Stufe ${t.ab || 1}, mit einem Teil der Klassenstufe (geteilt durch ${teiler}) und aus der Zauberliste der Klasse ${alsKlasse ? alsKlasse.name : t.liste}. Zauberattribut ist ${attribut}.`)}</p>
      ${valueList(zeilen)}`;
  }
  const ABILITIES_DE = (key) => (R().ABILITIES.find((a) => a.key === key) || {}).de || key || "";

  function subclassSpellsHtml(s) {
    const tabelle = window.DND_SUBCLASS_SPELLS || {};
    const eintrag = tabelle[s.slug];
    if (!eintrag) return subclassCastingHtml(s);
    const name = (slug) => (window.DND_DATA.spells || []).find((sp) => sp.slug === slug)?.name || slug;
    const liste = (slugs) => slugs.map((sl) => escapeHtml(name(sl))).join(", ");
    const zeilen = [];
    if (eintrag.nachGrad) {
      for (const [grad, slugs] of Object.entries(eintrag.nachGrad)) zeilen.push([`Grad ${grad}`, liste(slugs)]);
    }
    if (eintrag.nachStufe) {
      for (const [stufe, slugs] of Object.entries(eintrag.nachStufe)) zeilen.push([`Stufe ${stufe}`, liste(slugs)]);
    }
    if (eintrag.nachWahl) {
      for (const [wahl, tab] of Object.entries(eintrag.nachWahl)) {
        const teile = Object.entries(tab).map(([stufe, slugs]) => `Stufe ${stufe}: ${liste(slugs)}`);
        zeilen.push([wahl, teile.join("; ")]);
      }
    }
    if (!zeilen.length) return subclassCastingHtml(s);
    const hinweis = eintrag.art === "immer"
      ? "Diese Zauber sind stets vorbereitet und zählen nicht gegen die Zahl der vorbereiteten Zauber."
      : "Diese Zauber kommen zur Zauberliste der Klasse hinzu und sind wie eigene Zauber wählbar.";
    return `<h4>${escapeHtml(eintrag.quelle || "Erweiterte Zauberliste")}</h4>
      <p class="hint">${escapeHtml(hinweis)}</p>
      ${valueList(zeilen)}
      ${subclassCastingHtml(s)}`;
  }

  function backgroundValuesHtml(b) {
    const extraLang = R().BACKGROUND_LANGUAGE_CHOICES[b.slug] || 0;
    return valueList([
      ["Fertigkeits-Übungen", list(b.skillProficiencies)],
      ["Werkzeug-Übungen", list(b.toolProficiencies) || "keine"],
      ["Zusätzliche Sprachen", (() => { const n = b.extraLanguages != null ? b.extraLanguages : extraLang;
        return n ? `${n} nach Wahl` : "keine"; })()],
      ["Ausrüstung", (() => {
        const zeilen = window.DND_STARTKIT?.summary("background", b.slug) || [];
        return zeilen.length
          ? `<ul class="kit-summary">${zeilen.map((z) => `<li>${escapeHtml(z)}</li>`).join("")}</ul>`
          : escapeHtml((b.equipment || []).map((e) => `${e.quantity > 1 ? e.quantity + "× " : ""}${R().resolveItem(e.itemSlug)?.name || e.itemSlug}`).join(", "));
      })()],
      ["Startgeld", escapeHtml(b.startingGold || "")],
      ["Merkmal", escapeHtml(b.feature || "")],
    ]) + personaHtml(b);
  }

  // Die vier Anregungstabellen des Hintergrunds. Sie stehen nicht in der
  // Wertetabelle darueber, weil es je acht bzw. sechs ganze Saetze sind -
  // als Wertezeile waere das eine Textwand.
  function personaHtml(b) {
    const bloecke = [
      ["Persönlichkeitsmerkmale", b.personalityTraits],
      ["Ideale", b.ideals],
      ["Bindungen", b.bonds],
      ["Makel", b.flaws],
    ].filter(([, arr]) => Array.isArray(arr) && arr.length);
    if (!bloecke.length) return "";
    return bloecke.map(([titel, arr]) => `<h4>${escapeHtml(titel)} (W${arr.length})</h4>
      <ol class="persona-table">${arr.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ol>`).join("");
  }

  function featValuesHtml(f) {
    return valueList([
      ["Voraussetzung", escapeHtml(f.prereq?.text || "keine")],
      ["Attributsbonus", f.ability
        ? escapeHtml(abilityNames(f.ability.choices).join(" oder ")) + " +1 (bis Höchstwert 20)"
        : "keiner"],
      ["Trefferpunkte", f.hpPerLevel ? `+${f.hpPerLevel} je Charakterstufe` : ""],
    ]);
  }

  const RW_NAME = { STR: "Stärke", DEX: "Geschicklichkeit", KON: "Konstitution",
    INT: "Intelligenz", WEI: "Weisheit", CHA: "Charisma" };
  const ANGRIFF = { fern: "Fernkampf-Zauberangriff", nah: "Nahkampf-Zauberangriff" };

  // Zauberwerte aus js/data-spell-mechanics.js. Konzentration steht in
  // `duration` und wird von dort gelesen, damit es nur eine Quelle gibt.
  function spellValuesHtml(sp) {
    const m = sp.mechanics || {};
    // Die Dauer kann englisch sein (js/i18n-spells-en.js stellt sie um) -
    // beide Schreibweisen zaehlen, sonst verschwindet die Konzentration beim
    // Sprachwechsel.
    const konz = /Konzentration|Concentration/i.test(sp.duration || "");
    const klassen = (sp.classes || [])
      .map((k) => (window.DND_DATA.classes || []).find((c) => c.slug === k)?.name || k);
    return valueList([
      ["Wirkzeit", escapeHtml(sp.castingTime || "")],
      ["Reichweite", escapeHtml(sp.range || "")],
      ["Komponenten", escapeHtml(sp.components || "")],
      // Welches Material - "V, S, M" allein sagt einem am Spieltisch nichts.
      // Kostbare und verbrauchte Komponenten stehen hervorgehoben dabei, weil
      // genau die den Unterschied machen: ohne sie geht der Zauber nicht.
      ["Materialkomponente", sp.material
        ? `${escapeHtml(sp.material)}${sp.materialWert ? ` <strong>(${zahlLang(sp.materialWert)} GM)</strong>` : ""}`
          + `${sp.materialVerbraucht ? ' <span class="warn">– wird verbraucht</span>' : ""}`
        : ""],
      ["Wirkungsdauer", escapeHtml(sp.duration || "")],
      ["Konzentration", konz ? "ja" : "nein"],
      ["Ritual", m.rit ? "ja" : "nein"],
      ["Rettungswurf", m.rw ? escapeHtml(RW_NAME[m.rw] || m.rw) + (m.ok ? ` – bei Erfolg ${escapeHtml(m.ok)}` : "") : ""],
      ["Angriffswurf", m.an ? escapeHtml(ANGRIFF[m.an] || m.an) : ""],
      ["Schaden", escapeHtml(m.sch || "")],
      ["Heilung", escapeHtml(m.hl || "")],
      ["Wirkungsbereich", escapeHtml(m.ber || "")],
      ["Auf höheren Graden", escapeHtml(m.hg || "")],
      ["Klassen", escapeHtml(klassen.join(", "))],
    ]);
  }

  // Auswahllisten aus js/data-choices.js: "welche Tiere darf ich nehmen",
  // "welche Kampfstile gibt es". Kreaturen werden verlinkt, damit man von
  // der Auswahl direkt zum Statblock kommt.
  function choicesHtml(auswahl) {
    if (!auswahl) return "";
    const mons = auswahl.monster.length
      ? `<ul class="choice-list">${auswahl.monster.map((m) => `<li>
          <a href="#/compendium/monsters/${encodeURIComponent(m.slug)}">${escapeHtml(m.name)}</a>
          <span class="hint">HG ${escapeHtml(String(m.challengeRating ?? "?"))} · ${escapeHtml(m.size || "")}</span></li>`).join("")}</ul>`
      : "";
    const pkt = auswahl.punkte.length
      ? `<ul class="choice-list">${auswahl.punkte.map(([n, t]) => `<li>
          <strong>${escapeHtml(n)}</strong> <span class="hint">${escapeHtml(t)}</span></li>`).join("")}</ul>`
      : "";
    if (!mons && !pkt && !auswahl.hinweis) return "";
    return `<h4>${escapeHtml(auswahl.titel)}</h4>
      ${auswahl.hinweis ? `<p class="hint">${escapeHtml(auswahl.hinweis)}</p>` : ""}
      ${mons}${pkt}`;
  }
  const C = () => window.DND_CHOICES;
  const spellChoices = (sp) => (C() ? choicesHtml(C().forSpell(sp.slug)) : "");
  const featureChoices = (name) => (C() ? choicesHtml(C().forFeature(name)) : "");

  // Volksmerkmale stehen im Datensatz als blosse Namen ("Odemwaffe"). Wo es
  // dazu einen Text oder eine Wertetabelle gibt, haengt sie direkt darunter -
  // sonst muesste man raten, welchen Schaden der Odem eigentlich macht.
  function traitsHtml(r) {
    const traits = r.traits || [];
    if (!traits.length) return "";
    // Merkmale des Volks stehen im Datensatz als blosse Namen. Der Text kommt
    // aus js/data-features-extra.js; die Odemwaffe bringt ihren eigenen mit.
    const text = (t) => (t === "Odemwaffe" && r.odemwaffe?.text)
      || (window.DND_DATA.merkmalsText ? window.DND_DATA.merkmalsText(t) : "");
    return `<h4>${r.isParentRace ? "Allen Untervölkern gemeinsam" : "Merkmale"}</h4>
      <dl class="feature-list">${traits.map((t) => `
        <dt>${escapeHtml(t)}</dt>
        <dd>${text(t) ? renderMarkdown(text(t)) : ""}${featureChoices(t)}</dd>`).join("")}</dl>`;
  }

  const panel = {
    race: (r) => `<h3>${escapeHtml(r.name)}</h3>
      <p class="book-meta">${escapeHtml(r.size || "")} · Bewegungsrate ${R().speedText(r.speed)} · ${escapeHtml(r.source || "")}</p>
      ${r.isParentRace
        ? '<p class="hint">Stammvolk – bei der Charaktererstellung wählst du direkt eines der Untervölker.</p>'
        : raceValuesHtml(r)}
      <div class="note-body">${renderMarkdown(r.description || "")}</div>
      ${traitsHtml(r)}
      ${subraceListHtml(r)}
      ${storyBlock(r)}
      ${attributionBlock(r)}`,

    class: (c) => {
      const ru = R().rulesFor(c.slug) || {};
      return `<h3>${escapeHtml(c.name)}</h3>
      <p class="book-meta">Trefferwürfel d${c.hitDie} · ${c.spellcasting ? "Zauberwirkend" : "Kein Zauberwirken"} · ${escapeHtml(c.source || "")}</p>
      <div class="note-body">${renderMarkdown(c.description || "")}</div>
      ${classValuesHtml(c)}
      ${scalingTableHtml(c.slug)}
      ${slotTableHtml(c.slug)}
      ${ru.isFallback ? '<p class="hint">Homebrew-Klasse: Übungen und Ausrüstung sind sinnvoll geschätzt.</p>' : ""}
      <h4>Klassenmerkmale</h4>
      ${featuresByLevelHtml(c.featuresByLevel)}
      ${storyBlock(c)}
      ${attributionBlock(c)}`;
    },

    subrace: (s) => `<h3>${escapeHtml(s.name)}${s.isHomebrew ? '<span class="badge">Homebrew</span>' : ""}</h3>
      <p class="book-meta">${escapeHtml(s.parentRaceName ? `Untervolk · ${s.parentRaceName}` : (s.source || ""))}</p>
      ${raceValuesHtml(s)}
      <div class="note-body">${renderMarkdown(s.description || "")}</div>
      ${traitsHtml(s)}
      ${storyBlock(s)}`,

    subclass: (s) => `<h3>${escapeHtml(s.name)}${s.isHomebrew ? '<span class="badge">Homebrew</span>' : ""}</h3>
      <p class="book-meta">${escapeHtml(s.source || "")}</p>
      <div class="note-body">${renderMarkdown(s.description || "")}</div>
      ${subclassSpellsHtml(s)}
      <h4>Merkmale</h4>
      ${featuresByLevelHtml(s.featuresByLevel)}
      ${storyBlock(s)}`,

    background: (b) => `<h3>${escapeHtml(b.name)}</h3>
      <p class="book-meta">${escapeHtml(b.source || "")}</p>
      <div class="note-body">${renderMarkdown(b.description || "")}</div>
      ${backgroundValuesHtml(b)}
      ${storyBlock(b)}
      ${attributionBlock(b)}`,

    spell: (s) => `<h3>${escapeHtml(s.name)}</h3>
      <p class="book-meta">${s.level === 0 ? "Zaubertrick" : `Grad ${s.level}`} · ${escapeHtml(s.school || "")}</p>
      <div class="note-body">${renderMarkdown(s.description || "")}</div>
      ${spellValuesHtml(s)}
      ${spellChoices(s)}
      ${storyBlock(s)}
      ${attributionBlock(s)}`,

    item: (i) => `<h3>${escapeHtml(i.name)}</h3>
      <p class="book-meta">${escapeHtml(i.category || "")} · ${rarityLabel(i.rarity || "common")} · ${escapeHtml(i.cost || "–")} · ${escapeHtml(i.weight || "–")}</p>
      <div class="note-body">${renderMarkdown(i.description || "")}</div>
      ${i.stats && Object.keys(i.stats).length ? `<h4>Werte</h4><ul>${Object.entries(i.stats).map(([k, v]) => `<li>${escapeHtml(statLabel(k))}: ${escapeHtml(statValue(v))}</li>`).join("")}</ul>` : ""}
      ${storyBlock(i)}`,

    feat: (f) => `<h3>${escapeHtml(f.name)}</h3>
      <p class="book-meta">Talent${f.source ? " · " + escapeHtml(f.source) : ""}</p>
      <div class="note-body">${renderMarkdown(f.text || f.description || "")}</div>
      ${featValuesHtml(f)}`,

    // Regeleintraege (Zustaende, Waffeneigenschaften, Kurzregeln) kommen nicht
    // aus DND_DATA, sondern aus data-rules-text.js.
    rule: (x) => `<h3>${escapeHtml(x.name)}</h3>
      <p class="book-meta">${escapeHtml(x.groupLabel || "Regel")}${x.source ? " · " + escapeHtml(x.source) : ""}</p>
      <div class="note-body">${renderMarkdown(x.description || "")}</div>`,

    monster: (m) => `<h3>${escapeHtml(m.name)}</h3>
      <p class="book-meta">${escapeHtml(m.size || "")} ${escapeHtml(m.type || "")}${m.alignment ? ", " + escapeHtml(m.alignment) : ""} · HG ${m.challengeRating ?? "?"}</p>
      ${monsterValuesHtml(m)}
      ${abilityGridHtml(m)}
      <div class="note-body">${renderMarkdown(m.description || "")}</div>
      ${monsterBlocksHtml(m)}`,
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
        </div>
        ${spellValuesHtml(x)}
        ${spellChoices(x)}`;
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
          <div>EP<br>${x.xp ? zahlLang(x.xp) : "-"}</div>
          <div>Größe<br>${escapeHtml(x.size || "-")}</div>
          <div>Typ<br>${escapeHtml(x.type || "-")}</div>
          <div>Gesinnung<br>${escapeHtml(x.alignment || "-")}</div>
          <div>Übungsbonus<br>${(() => { const pb = R().proficiencyBonusForCr(x.challengeRating); return pb == null ? "-" : R().signed(pb); })()}</div>
        </div>
        ${monsterValuesHtml(x)}
        ${abilityGridHtml(x)}
        ${monsterBlocksHtml(x, "h3")}`;
      case "classes": {
        return `<div class="stat-grid">
          <div>Trefferwürfel<br>d${x.hitDie ?? 8}</div>
          <div>Hauptattribut<br>${escapeHtml(abilityNames([x.primaryAbility])[0] || "-")}</div>
          <div>Zauberwirkend<br>${x.spellcasting ? "Ja" : "Nein"}</div>
          <div>Unterklassen<br>${(x.subclasses || []).length || "-"}</div>
        </div>
        ${classValuesHtml(x)}
        ${scalingTableHtml(x.slug)}
        ${slotTableHtml(x.slug)}`;
      }
      case "feats":
        return featValuesHtml(x);
      case "races":
        return raceValuesHtml(x) + traitsHtml(x);
      case "backgrounds":
        return backgroundValuesHtml(x);
      default:
        return "";
    }
  }

  return { CATEGORIES, category, statLabel, statValue, panel, render, fields, featuresByLevelHtml,
           subclassSpellsHtml };
})();
