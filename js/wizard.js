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
  const FP = () => window.DND_FEATPICK;

  const ABK = ["str", "dex", "con", "int", "wis", "cha"];
  const ABK2KEY = { str: "strength", dex: "dexterity", con: "constitution", int: "intelligence", wis: "wisdom", cha: "charisma" };

  function emptyDraft() {
    return {
      id: STORE.uid(),
      name: "", className: "", race: "", subclass: "", background: "",
      alignment: "", xp: 0, appearance: "", backstory: "",
      // Die vier Angaben aus Schritt 4 der Erstellung ("Beschreibe deinen
      // Charakter"): Persoenlichkeitsmerkmal, Ideal, Bindung, Makel.
      personalityTrait: "", ideal: "", bond: "", flaw: "",
      // Persoenliche Angaben (freier Text, alle optional).
      gender: "", age: "", height: "", weight: "", eyes: "", hair: "", skin: "",
      abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      abilityMethod: "array",
      rolledScores: null,
      maxLevel: 20, targetLevel: 1,
      skillProficiencies: [], languages: ["Gemeinsprache"],
      // Volksboni nach Wahl (SRD-Halbelf: zwei Attribute +1) und die
      // zusaetzlichen Fertigkeiten, die manche Voelker gewaehren.
      raceAbilityChoices: [], raceSkillProficiencies: [],
      // `knownSpellIds` ist der VORRAT (alles, was der Assistent auswaehlen
      // laesst - der gesamte Zaubervorrat der Klasse bis Stufe 20).
      // `preparedSpellIds` ist die Teilmenge, die auf der aktuellen Stufe
      // wirklich zur Verfuegung steht; sie wird beim Speichern gesetzt und
      // spaeter ueber "Zauber vorbereiten" gepflegt.
      knownSpellIds: [], preparedSpellIds: [], levelChoices: [], feats: [],
      // Zauber aus FREMDEN Listen, die ein Merkmal gewaehrt (Pakt des
      // Buches, Magische Geheimnisse ...) - je Gewaehrung eine Liste.
      // Sie stehen getrennt, weil sie nicht gegen das Kontingent der Klasse
      // zaehlen; siehe DND_RULES.extraSpellGrants.
      extraSpells: {},
      // Multiklassen (wizard-intern; wird beim Speichern in `classes[]`
      // zusammengeführt): weitere Klassen neben className/subclass/targetLevel.
      multiclass: [], useStartingGold: false, startingGoldRolled: 0,
      // Attributssteigerungen: flache Map "klasse:stufe" -> {attribut: delta}.
      asiChoices: {},
      featChoices: {},
      // Startausruestung: welche Option je Wahlzeile des Regelwerks gewaehlt
      // ist, getrennt nach Klasse und Hintergrund (siehe js/startkit.js).
      startKit: { class: {}, background: {} },
      // Getroffene Wahlen: Merkmale (Kampfstil, Metamagie ...), Übungen nach
      // Wahl und die Drachenabstammung - siehe js/choicepick.js.
      featureChoices: {}, toolChoices: {}, draconicAncestry: "",
      inventory: [], currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
      hp: { current: null, max: null, temp: 0 },
      spellSlots: {}, conditions: [], notes: [], attunement: [],
      deathSaves: { successes: 0, failures: 0 }, inspiration: false,
      avatarEmoji: "🧝", createdAt: new Date().toISOString(),
    };
  }

  // ---------------------------------------------------------------- Picker
  // Wiederverwendbare Auswahlliste mit Detailpanel.
  //
  // Das Panel zeigt immer den Eintrag, der gerade *ausgewaehlt* ist - es gibt
  // keinen separaten ⓘ-Knopf mehr. Wer etwas anwaehlt, will in aller Regel
  // auch wissen, was es tut; der zusaetzliche Knopf war ein zweiter Weg zum
  // selben Ziel und liess die Liste zudem zwischen "angeklickt" und
  // "nachgeschlagen" auseinanderlaufen. Bei Mehrfachauswahl steht der zuletzt
  // angetippte Eintrag im Panel (auch beim Abwaehlen - dann sieht man noch,
  // was man gerade entfernt hat).
  // Manche Schritte rendern sich in ihrem onChange komplett neu (paint()), weil
  // sie ausser der Liste noch Zaehler o. ae. aktualisieren. Dabei entsteht ein
  // frischer Picker - der angezeigte Eintrag ginge also genau in dem Moment
  // verloren, in dem er gerade angeklickt wurde. Solche Schritte geben deshalb
  // einen `stateKey` mit, unter dem der gezeigte Eintrag den Neuaufbau
  // ueberlebt.
  const PICKER_SHOWN = new Map();
  // Rollposition und Sucheingabe je Picker. Der Schritt baut sich nach jeder
  // Auswahl komplett neu auf (paint()), damit Zaehler und Hinweise stimmen -
  // dabei entsteht auch ein neuer Picker. Ohne diese Karten faenge die Liste
  // danach jedes Mal wieder ganz oben an.
  const PICKER_SCROLL = new Map();
  const PICKER_QUERY = new Map();

  // opts: {items, selected (slug|slug[]), multi, max, detail(item)->html,
  //        onChange(next), stateKey?}
  function pickerList(opts) {
    const id = "pick" + Math.random().toString(36).slice(2, 8);
    const multi = !!opts.multi;
    const selected = new Set(multi ? opts.selected || [] : opts.selected ? [opts.selected] : []);
    // Vorbelegung: was der Schritt zuletzt gezeigt hat (falls er sich neu
    // aufgebaut hat), sonst das bereits Gewaehlte - so bleibt das Panel beim
    // Zurueckkehren auf einen Schritt nicht unnoetig leer.
    let shown = (opts.stateKey && PICKER_SHOWN.get(opts.stateKey))
      || (multi ? (opts.selected || [])[0] || null : opts.selected || null);
    const setShown = (slug) => {
      shown = slug;
      if (opts.stateKey) PICKER_SHOWN.set(opts.stateKey, slug);
    };

    // Ueber einen Neuaufbau hinweg festhalten: wie weit die Liste gerollt ist
    // und was in der Suche steht. Beides gehoert zur Sitzung des Nutzers, nicht
    // zum Inhalt - ein Klick auf einen Eintrag darf es nicht zuruecksetzen.
    // Ohne `stateKey` gibt es nichts, woran sich das haengen liesse; dann
    // haelt es wenigstens ueber die Neuaufbauten dieses einen Pickers.
    let scrollTop = (opts.stateKey && PICKER_SCROLL.get(opts.stateKey)) || 0;
    let query = (opts.stateKey && PICKER_QUERY.get(opts.stateKey)) || "";
    const setScroll = (v) => { scrollTop = v; if (opts.stateKey) PICKER_SCROLL.set(opts.stateKey, v); };
    const setQuery = (v) => { query = v; if (opts.stateKey) PICKER_QUERY.set(opts.stateKey, v); };

    // Eintraege optional in Abschnitte gliedern (`groupBy`). Bei den Zaubern
    // sind das die Grade: eine Liste aus 221 Zaubern ohne Zwischenueberschrift
    // ist nicht zu ueberblicken, und "Grad 3" ist die Ordnung, in der man
    // Zauber tatsaechlich sucht.
    function grouped() {
      if (!opts.groupBy) return [{ key: null, label: null, items: opts.items }];
      const map = new Map();
      for (const it of opts.items) {
        const key = opts.groupBy.key(it);
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(it);
      }
      const keys = [...map.keys()].sort(opts.groupBy.order || ((a, b) => String(a).localeCompare(String(b), "de")));
      return keys.map((key) => ({ key, label: opts.groupBy.label(key, map.get(key)), items: map.get(key) }));
    }

    function itemHtml(it) {
      const on = selected.has(it.slug);
      const disabled = multi && opts.max && !on && selected.size >= opts.max;
      // Bei erreichtem Maximum bleibt der Eintrag voll bedienbar - der Klick
      // zeigt weiterhin seinen Regeltext, er wird nur nicht zusaetzlich
      // ausgewaehlt. Deshalb bewusst WEDER `disabled` noch `aria-disabled`:
      // beides wuerde ihn als "tot" ankuendigen bzw. den Klick verschlucken,
      // obwohl Nachschlagen ausdruecklich noch geht. Dass nichts mehr
      // dazukommt, sagen die Zaehleranzeige ("4 / 4"), die Abblendung und
      // der Tooltip.
      const capHint = disabled ? ` – Höchstzahl erreicht, Auswahl unverändert` : "";
      return `<li class="picker-item ${on ? "chosen" : ""} ${it.slug === shown ? "shown" : ""} ${disabled ? "disabled" : ""}">
          <button type="button" class="picker-choose" data-slug="${escapeHtml(it.slug)}"
                  aria-pressed="${on}" title="${escapeHtml(it.name + capHint)}">
            <span class="picker-name">${escapeHtml(it.name)}</span>
            ${it.isHomebrew ? '<span class="badge">Homebrew</span>' : ""}
            ${opts.meta ? `<span class="picker-meta">${escapeHtml(opts.meta(it))}</span>` : ""}
          </button>
        </li>`;
    }

    function html() {
      const list = grouped().map((g) => (g.label == null
        ? g.items.map(itemHtml).join("")
        : `<li class="picker-group" data-group="${escapeHtml(String(g.key))}"><span>${escapeHtml(g.label)}</span></li>`
          + g.items.map(itemHtml).join(""))).join("");
      const info = shown ? opts.items.find((x) => x.slug === shown) : null;
      return `<div class="picker" id="${id}">
          <div class="picker-search-row">
            <input type="search" class="picker-search" placeholder="Suchen…" aria-label="Liste durchsuchen"/>
            ${multi && opts.max ? `<span class="picker-count">${selected.size} / ${opts.max}</span>` : ""}
          </div>
          <div class="picker-body">
            <ul class="picker-list">${list || '<li class="hint">Keine Einträge.</li>'}</ul>
            <aside class="picker-detail book-page ${info ? "" : "empty"}">
              ${info ? opts.detail(info) : '<p class="hint">Wähle links einen Eintrag – die Regeln dazu erscheinen hier.</p>'}
            </aside>
          </div>
        </div>`;
    }

    function mount(root) {
      const el = root.querySelector("#" + id);
      el.querySelectorAll(".picker-choose").forEach((b) => b.addEventListener("click", () => {
        const slug = b.dataset.slug;
        // Auch ein bereits deaktivierter (max erreichter) Eintrag darf im
        // Panel gezeigt werden - nur auswaehlen laesst er sich nicht. Deshalb
        // steht das Setzen von `shown` vor der Auswahl-Logik.
        setShown(slug);
        if (multi) {
          if (selected.has(slug)) selected.delete(slug);
          else if (!opts.max || selected.size < opts.max) selected.add(slug);
          else {
            // Maximum erreicht: nur nachschlagen, nichts aendert sich. Ohne
            // dieses `return` liefe ein onChange mit unveraenderter Auswahl -
            // in Schritten, die daraufhin neu rendern, waere das ein sichtbares
            // Flackern voellig ohne Wirkung.
            rerender(root);
            return;
          }
          opts.onChange([...selected]);
        } else {
          selected.clear(); selected.add(slug);
          opts.onChange(slug);
        }
        rerender(root);
      }));
      const search = el.querySelector(".picker-search");
      search.value = query;
      applyFilter(el);
      search.addEventListener("input", () => { setQuery(search.value); applyFilter(el); });

      // Die Liste faengt nach einem Neuaufbau sonst wieder ganz oben an. Wer
      // bei Grad 5 einen Zauber angehakt hat, will genau dort weitermachen -
      // deshalb die Rollposition merken und zurueckgeben.
      const list = el.querySelector(".picker-list");
      if (list) {
        list.scrollTop = scrollTop;
        list.addEventListener("scroll", () => { setScroll(list.scrollTop); }, { passive: true });
      }
    }

    // Sucheingabe und Abschnittsueberschriften: ein Eintrag bleibt sichtbar,
    // wenn sein Name passt; eine Ueberschrift nur, wenn darunter noch etwas
    // steht - sonst stuenden bei einer Suche lauter leere "Grad 7"-Zeilen da.
    function applyFilter(el) {
      const q = query.trim().toLowerCase();
      el.querySelectorAll(".picker-item").forEach((li) => {
        const n = li.querySelector(".picker-name").textContent.toLowerCase();
        li.style.display = !q || n.includes(q) ? "" : "none";
      });
      el.querySelectorAll(".picker-group").forEach((head) => {
        let any = false;
        for (let n = head.nextElementSibling; n && !n.classList.contains("picker-group"); n = n.nextElementSibling) {
          if (n.classList.contains("picker-item") && n.style.display !== "none") { any = true; break; }
        }
        head.style.display = any ? "" : "none";
      });
    }

    function rerender(root) {
      const old = root.querySelector("#" + id);
      // Ein onChange-Handler kann vor uns bereits paint() aufgerufen und
      // damit den gesamten Schritt (inkl. dieses Pickers) neu gerendert
      // haben - dann existiert unser alter Knoten nicht mehr, nichts zu tun.
      if (!old) return;
      const list = old.querySelector(".picker-list");
      if (list) setScroll(list.scrollTop);
      const tmp = document.createElement("div");
      tmp.innerHTML = html();
      old.replaceWith(tmp.firstElementChild);
      mount(root);
    }
    return { html, mount };
  }

  // ------------------------------------------------------- Detail-Renderer
  // Liegt seit der Zusammenlegung in js/detail-render.js, damit Kompendium,
  // Assistent und die Nachschlagen-Spalte dieselbe Darstellung zeigen.
  const detail = window.DND_DETAIL.panel;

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

  // Dieselbe Rangfolge wie autoAssignAbilities, aber als Liste - die
  // Optimierer der einzelnen Schritte brauchen sie, um "wichtig fuer diese
  // Klasse" zu bewerten.
  function abilityPriority(draft) {
    const cls = D().classes.find((c) => c.slug === draft.className);
    const rules = R().rulesFor(draft.className) || {};
    const primary = cls?.primaryAbility || rules.caster?.ability || cls?.spellcastingAbility || "strength";
    const order = [primary, rules.caster?.ability, "constitution", ...(rules.savingThrows || []),
                   "dexterity", "wisdom", "charisma", "intelligence", "strength"].filter(Boolean);
    const seen = [];
    for (const k of order) if (!seen.includes(k)) seen.push(k);
    return seen;
  }

  // Punktekauf optimal ausreizen: die 27 Punkte der Reihe nach in die
  // wichtigsten Attribute stecken, solange sie bezahlbar sind. 15/15/15 ist
  // nicht finanzierbar, deshalb wird schrittweise erhoeht statt fest verteilt -
  // so bleibt das Ergebnis auch dann gueltig, wenn sich die Kostentabelle
  // aendert.
  function optimizePointBuy(draft) {
    const prio = abilityPriority(draft);
    const keyToAbk = (key) => Object.keys(ABK2KEY).find((a) => ABK2KEY[a] === key);
    ABK.forEach((a) => { draft.abilities[a] = 8; });
    const spend = () => ABK.reduce((s, a) => s + (R().POINT_BUY_COSTS[draft.abilities[a]] ?? 0), 0);
    let progress = true;
    while (progress) {
      progress = false;
      for (const key of prio) {
        const abk = keyToAbk(key);
        if (!abk) continue;
        const cur = draft.abilities[abk];
        if (cur >= 15) continue;
        draft.abilities[abk] = cur + 1;
        if (spend() > R().POINT_BUY_BUDGET) { draft.abilities[abk] = cur; continue; }
        progress = true;
      }
    }
  }

  // Gewuerfelte Werte optimal zuordnen: hoechster Wurf auf das wichtigste
  // Attribut. Die Wuerfe selbst bleiben unangetastet - nur ihre Zuordnung
  // wird verbessert.
  function optimizeRolled(draft) {
    const prio = abilityPriority(draft);
    const values = ABK.map((a) => draft.abilities[a]).sort((x, y) => y - x);
    prio.forEach((key, i) => {
      const abk = Object.keys(ABK2KEY).find((a) => ABK2KEY[a] === key);
      if (abk && i < values.length) draft.abilities[abk] = values[i];
    });
  }

  // Freie Volksboni (SRD-Halbelf) auf die wichtigsten Attribute legen, die
  // das Volk nicht ohnehin schon steigert.
  function optimizeRaceAbilityChoices(draft) {
    const spec = R().raceAbilityChoiceFor(draft.race);
    if (!spec) { draft.raceAbilityChoices = []; return; }
    const race = D().races.find((r) => r.slug === draft.race);
    const fest = new Set(Object.keys(race?.abilityBonuses || {}));
    draft.raceAbilityChoices = abilityPriority(draft).filter((k) => !fest.has(k)).slice(0, spec.count);
  }

  // Attribute je nach aktiver Methode optimal setzen.
  function optimizeAbilities(draft) {
    const method = draft.abilityMethod || "array";
    if (method === "pointbuy") optimizePointBuy(draft);
    else if (method === "roll") optimizeRolled(draft);
    else autoAssignAbilities(draft);
    optimizeRaceAbilityChoices(draft);
  }

  // Attributssteigerungen: erst das wichtigste Attribut auf 20 bringen,
  // danach das naechste - der Standardrat fuer so gut wie jeden Build.
  function optimizeAsi(draft) {
    const slots = R().asiSlotsFor(draftClassEntries(draft));
    const prio = abilityPriority(draft);
    draft.asiChoices = {};
    for (const slot of slots) {
      // Ein bewusst gewaehltes Talent ist eine Entscheidung des Nutzers - die
      // Automatik verteilt nur die Slots, die noch offen sind.
      if ((draft.featChoices || {})[slot.key]) continue;
      const scores = draftScores(draft);
      // +2 auf das wichtigste Attribut, das dadurch nicht ueber 20 geht.
      const target = prio.find((k) => (scores[k] ?? 0) <= 18);
      if (target) { draft.asiChoices[slot.key] = { [target]: 2 }; continue; }
      // Kein Platz mehr fuer +2? Dann zwei einzelne +1 verteilen.
      const singles = prio.filter((k) => (scores[k] ?? 0) <= 19).slice(0, 2);
      if (singles.length) {
        const obj = {};
        singles.forEach((k) => { obj[k] = 1; });
        draft.asiChoices[slot.key] = obj;
      }
    }
  }

  // Unterklasse: die erste offizielle (nicht-Homebrew) je Klasse, sonst die
  // erste ueberhaupt. Eine "beste" Unterklasse gibt es nicht - offiziell zuerst
  // ist die konservative, erwartbare Wahl.
  function optimizeSubclass(draft) {
    const pick = (slug) => {
      const subs = D().classes.find((c) => c.slug === slug)?.subclasses || [];
      if (!subs.length) return null;
      return (subs.find((s) => !s.isHomebrew) || subs[0]).slug;
    };
    const primary = pick(draft.className);
    if (primary) draft.subclass = primary;
    (draft.multiclass || []).forEach((m) => {
      const s = pick(m.classSlug);
      if (s) m.subclass = s;
    });
  }

  // Hintergrund: der erste, der eine Fertigkeit mitbringt, die die Klasse
  // selbst nicht anbietet - so ueberschneiden sich Hintergrund und Klasse
  // moeglichst wenig und der Charakter kann mehr Dinge.
  function optimizeBackground(draft) {
    const classFrom = new Set((R().rulesFor(draft.className)?.skillChoices?.from) || []);
    const score = (bg) => {
      const keys = (bg.skillProficiencies || []).map((s) => R().skillByName(s)?.key).filter(Boolean);
      return keys.filter((k) => !classFrom.has(k)).length;
    };
    const best = [...D().backgrounds].sort((a, b) => score(b) - score(a))[0];
    if (best) {
      draft.background = best.slug;
      draft.inventory = mergeInventory(classEquipment(draft.className, kitSelection(draft, "class")), backgroundEquipment(best.slug, kitSelection({ ...draft, background: best.slug }, "background")));
      applyBackgroundGold(draft);
    }
  }

  // Fertigkeiten: die aus der Klassenliste bevorzugen, deren Attribut fuer
  // diese Klasse am wichtigsten ist - der Uebungsbonus wirkt dort auf den
  // ohnehin hoechsten Wert.
  function optimizeSkills(draft) {
    const rules = R().rulesFor(draft.className) || {};
    const choices = rules.skillChoices || { count: 2, from: [] };
    const prio = abilityPriority(draft);
    const bg = D().backgrounds.find((b) => b.slug === draft.background);
    const fromBg = new Set();
    for (const s of bg?.skillProficiencies || []) { const h = R().skillByName(s); if (h) fromBg.add(h.key); }
    const ranked = R().SKILLS
      .filter((s) => (choices.from || []).includes(s.key) && !fromBg.has(s.key))
      .sort((a, b) => {
        const ia = prio.indexOf(a.ability), ib = prio.indexOf(b.ability);
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      })
      .slice(0, choices.count)
      .map((s) => s.key);
    // Volksfertigkeiten (SRD-Halbelf): aus der ganzen Liste, was noch frei ist.
    const raceCount = R().raceSkillChoicesFor(draft.race);
    const belegt = new Set([...ranked, ...fromBg]);
    const vomVolk = raceCount
      ? R().SKILLS.filter((s) => !belegt.has(s.key))
          .sort((a, b) => {
            const ia = prio.indexOf(a.ability), ib = prio.indexOf(b.ability);
            return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
          })
          .slice(0, raceCount).map((s) => s.key)
      : [];
    draft.raceSkillProficiencies = vomVolk;
    draft.skillProficiencies = [...new Set([...ranked, ...fromBg, ...vomVolk])];
  }

  // Sprachen: die vom Volk gesetzten plus so viele freie, wie tatsaechlich
  // zustehen - nicht einfach die naechsten aus der Liste.
  function optimizeLanguages(draft) {
    const allow = R().languageAllowance(draft.race, draft.background);
    const extra = R().LANGUAGES.filter((l) => !allow.fixed.includes(l)).slice(0, allow.choices);
    draft.languages = [...new Set([...allow.fixed, ...extra])];
  }

  // Ausruestung: das Startpaket der Klasse plus das des Hintergrunds.
  function optimizeEquipment(draft) {
    draft.inventory = mergeInventory(classEquipment(draft.className, kitSelection(draft, "class")), backgroundEquipment(draft.background, kitSelection(draft, "background")));
    draft.startKitApplied = { class: true, background: true };
    applyBackgroundGold(draft);
  }

  // --- Volkstypische Koerpermasse ------------------------------------------
  // Zahlen in lesbaren Text, in denselben Einheiten, die auch in den Feldern
  // stehen sollen.
  const fmtHeight = (m) => `${m.toFixed(2).replace(".", ",")} m`;
  const fmtWeight = (kg) => `${Math.round(kg)} kg`;
  const fmtAge = (y) => String(Math.round(y));

  const PHYSIQUE_FIELDS = {
    age: { label: "Alter", fmt: fmtAge, unit: "Jahre" },
    height: { label: "Körpergröße", fmt: fmtHeight, unit: "" },
    weight: { label: "Gewicht", fmt: fmtWeight, unit: "" },
  };

  // Woher die typischen Werte stammen - offen gesagt, statt eine Schaetzung
  // wie eine Regelangabe aussehen zu lassen.
  function physiqueSourceNote(draft) {
    const race = D().races.find((r) => r.slug === draft.race);
    const name = race?.name || "deinem Volk";
    return R().physiqueFor(draft.race).source === "race"
      ? `Die Spannen stammen aus den Angaben zu ${name}.`
      : `Für ${name} gibt es keine eigenen Angaben – die Spannen sind aus der Größenklasse „${race?.size || "Mittelgroß"}" geschätzt.`;
  }

  // Hinweiszeile unter einem Feld: "typisch 1,75 m (1,55–1,95 m)".
  function physiqueHint(draft, key) {
    const p = R().physiqueFor(draft.race);
    const [min, typ, max] = p[key];
    const f = PHYSIQUE_FIELDS[key];
    const range = `${f.fmt(min)} – ${f.fmt(max)}`;
    return `typisch ${f.fmt(typ)}${f.unit ? " " + f.unit : ""} (${range})`;
  }

  // Ein Wert aus der Spanne, mit Schwerpunkt um den typischen Wert: zwei
  // Zufallszahlen gemittelt liegen deutlich haeufiger in der Mitte als am
  // Rand, was der Wirklichkeit naeher kommt als eine flache Gleichverteilung.
  function rollPhysique(draft, key) {
    const [min, typ, max] = R().physiqueFor(draft.race)[key];
    const r = (Math.random() + Math.random()) / 2;          // 0..1, Mitte bevorzugt
    const v = r < 0.5 ? min + (typ - min) * (r * 2) : typ + (max - typ) * ((r - 0.5) * 2);
    return PHYSIQUE_FIELDS[key].fmt(v);
  }

  const EYE_COLORS = ["haselnussbraun", "graublau", "bernsteinfarben", "dunkelbraun", "grün", "stahlgrau", "tiefschwarz"];
  const HAIR_COLORS = ["dunkelbraun", "rotblond", "pechschwarz", "aschgrau", "kupferrot", "weizenblond", "silbrig"];
  const SKIN_TONES = ["hell", "sonnengebräunt", "olivfarben", "dunkel", "bronzefarben", "blass"];
  const GENDERS = ["weiblich", "männlich", "nichtbinär"];
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  // Aussehen/Persoenlichkeit: nur die Felder fuellen, die noch leer sind -
  // hier steckt die eigene Idee des Spielers drin, die nichts ueberschreiben darf.
  //
  // Vorher fuellte der Knopf nur Name und Gesinnung. Waren die beiden schon
  // gesetzt - und der Name ist es meistens, weil man ihn als Erstes eintippt -
  // passierte sichtbar gar nichts, und der Knopf wirkte kaputt. Jetzt deckt er
  // den ganzen Schritt ab; die Koerpermasse kommen aus der Spanne des Volks.
  function optimizeDetails(draft) {
    if (!draft.name) {
      const r = draft.race || "";
      draft.name = generateNpcName(r.includes("elf") ? "elf" : r.includes("dwarf") ? "dwarf" : r.includes("orc") ? "orc" : "human");
    }
    if (!draft.alignment) draft.alignment = "Neutral";
    if (!draft.gender) draft.gender = pick(GENDERS);
    for (const key of ["age", "height", "weight"]) {
      if (!draft[key]) draft[key] = rollPhysique(draft, key);
    }
    if (!draft.eyes) draft.eyes = pick(EYE_COLORS);
    if (!draft.hair) draft.hair = pick(HAIR_COLORS);
    if (!draft.skin) draft.skin = pick(SKIN_TONES);
  }

  // Ueberlebt einen paint()-Durchlauf, um eine abgelehnte Kaufaktion zu
  // melden - der Schritt rendert sich beim Hinzufuegen komplett neu.
  let equipNote = "";

  // Text unter dem Gesinnungsraster, solange nichts ueberfahren wird.
  function alignInfoText(draft) {
    if (!draft.alignment) return "Fahre über eine Gesinnung, um zu sehen, wofür sie steht.";
    return R().ALIGNMENT_INFO[draft.alignment] || "";
  }

  // Was der Knopf je Schritt tut. Schritte ohne Eintrag bekommen keinen Knopf
  // (etwa die Uebersicht - dort gibt es nichts zu verteilen).
  // Wahlen automatisch fuellen: der Reihe nach das erste, was noch frei ist.
  // Eine "beste" Metamagie gibt es nicht - die Automatik soll nur keinen
  // halbfertigen Charakter hinterlassen.
  function optimizeChoices(draft) {
    if (!CP()) return;
    const c0 = wahlCharakter(draft);
    const drache = CP().ancestrySlot(c0);
    if (drache && !drache.gewaehlt) draft.draconicAncestry = drache.optionen[0]?.name || "";
    draft.featureChoices = { ...(draft.featureChoices || {}) };
    // Nach jeder Wahl neu rechnen: was hier faellt, ist anderswo vergeben.
    for (let runde = 0; runde < 40; runde++) {
      const c = wahlCharakter(draft);
      const slot = CP().slotsFor(c).find((s2) => s2.offen > 0);
      if (!slot) break;
      const belegt = CP().bereitsVergeben(c, slot);
      const frei = slot.optionen.find((n) => !belegt.has(n) && !slot.gewaehlt.includes(n));
      if (!frei) break;
      draft.featureChoices[slot.key] = [...slot.gewaehlt, frei];
    }
    draft.toolChoices = { ...(draft.toolChoices || {}) };
    for (const w of CP().toolSlots(wahlCharakter(draft))) {
      if (w.gewaehlt) continue;
      const belegt = new Set(Object.values(draft.toolChoices));
      draft.toolChoices[w.key] = (w.optionen.find((i) => !belegt.has(i.slug)) || w.optionen[0]).slug;
    }
  }

  // Was einen Schritt festhaelt. Der Weiter-Knopf bleibt stehen und heisst
  // weiter #w-next - er weigert sich nur und nennt den Grund.
  const STEP_GUARDS = {
    spells: (draft, args) => {
      const [classSlug, stufeRoh] = args || [];
      const eintrag = draftClassEntries(draft).find((e) => e.classSlug === classSlug);
      if (!eintrag) return null;
      return spellSchirmOffen(draft, classSlug, Number(stufeRoh) || 1, eintrag.subclass);
    },
  };

  const STEP_OPTIMIZERS = {
    choices: { label: "Alles wählen", run: optimizeChoices },
    abilities: { label: "Optimal verteilen", run: optimizeAbilities },
    asi: { label: "Optimal verteilen", run: optimizeAsi },
    subclass: { label: "Optimal wählen", run: optimizeSubclass },
    background: { label: "Optimal wählen", run: optimizeBackground },
    skills: { label: "Optimal wählen", run: optimizeSkills },
    languages: { label: "Optimal wählen", run: optimizeLanguages },
    // Bei gewuerfeltem Startgold bleibt die Ausruestung bewusst dem Spieler -
    // ein automatischer Einkauf waere eine Geldausgabe hinter seinem Ruecken.
    equipment: { label: "Startausrüstung einpacken", run: optimizeEquipment, available: (d) => !d.useStartingGold },
    // Fuellt genau DIESEN Stufenschirm - nicht den ganzen Vorrat.
    spells: { label: "Optimal wählen", run: (draft, args) => {
      const [classSlug, stufeRoh] = args || [];
      const eintrag = draftClassEntries(draft).find((e) => e.classSlug === classSlug);
      if (!eintrag) return;
      autoSpellsLevel(draft, R().spellGainFor(classSlug, Number(stufeRoh) || 1, eintrag.subclass));
      optimizeExtraSpells(draft);
    } },
    details: { label: "Vorschlag einfügen", run: optimizeDetails },
    // Wuerfelt alle vier leeren Angaben auf einmal aus - der Knopf am
    // einzelnen Feld wuerfelt nur dieses eine.
    personality: { label: "Alles würfeln", run: (draft) => optimizePersona(draft) },
  };

  function autoFill(draft) {
    const rules = R().rulesFor(draft.className) || {};
    autoAssignAbilities(draft);
    optimizeRaceAbilityChoices(draft);
    if (!draft.background) draft.background = D().backgrounds[0]?.slug || "";
    const cls = D().classes.find((c) => c.slug === draft.className);
    if (!draft.subclass && (cls?.subclasses || []).length) draft.subclass = cls.subclasses[0].slug;
    // Fertigkeiten aus der Klassenauswahl auffüllen
    const choices = rules.skillChoices || { count: 2, from: [] };
    draft.skillProficiencies = (choices.from || []).slice(0, choices.count);
    optimizeSkills(draft);
    // Sprachen: genau das Kontingent aus Volk und Hintergrund.
    optimizeLanguages(draft);
    // Ausrüstung: Klassen-Startpaket + Hintergrund
    draft.inventory = mergeInventory(classEquipment(draft.className, kitSelection(draft, "class")), backgroundEquipment(draft.background, kitSelection(draft, "background")));
    draft.startKitApplied = { class: true, background: true };
    applyBackgroundGold(draft);
    // Zauber auffüllen
    if (rules.caster) autoSpells(draft);
    optimizeExtraSpells(draft);
    if (!draft.name) draft.name = generateNpcName(draft.race?.includes("elf") ? "elf" : draft.race?.includes("dwarf") ? "dwarf" : "human");
    if (!draft.alignment) draft.alignment = "Neutral";
    draft.targetLevel = draft.targetLevel || 1;
    // Wer auf Stufe 8 anfaengt, hat zwei Attributssteigerungen offen. Die
    // Automatik soll einen fertigen Charakter liefern, keinen mit Hausaufgaben.
    if (R().asiSlotsFor(draftClassEntries(draft)).length) optimizeAsi(draft);
    optimizeChoices(draft);
    // Persoenlichkeitsmerkmal, Ideal, Bindung und Makel: die Automatik soll
    // einen vollstaendigen Charakter liefern, und diese vier gehoeren dazu.
    optimizePersona(draft);
    return draft;
  }

  // Die Zauber aus fremden Listen auffuellen, die ein Merkmal gewaehrt.
  // Schon Gewaehltes bleibt stehen; aufgefuellt wird mit dem, was zuerst
  // passt - eine Empfehlung waere hier Geschmackssache.
  function optimizeExtraSpells(draft) {
    const c = wahlCharakter(draft);
    const grants = R().extraSpellGrants(c);
    if (!grants.length) return;
    const naechste = { ...(draft.extraSpells || {}) };
    for (const g of grants) {
      const vorrat = D().spells.filter((sp) => g.passt(sp));
      const bisher = (naechste[g.key] || []).filter((sl) => vorrat.some((sp) => sp.slug === sl));
      for (const sp of vorrat) {
        if (bisher.length >= g.anzahl) break;
        if (!bisher.includes(sp.slug)) bisher.push(sp.slug);
      }
      naechste[g.key] = bisher;
    }
    draft.extraSpells = naechste;
  }

  // Je einen Vorschlag aus den Tabellen des Hintergrunds ziehen. Schon
  // Ausgefuelltes bleibt stehen.
  function optimizePersona(draft) {
    const P = window.DND_PERSONA;
    if (!P) return;
    const t = P.fuer(draft.background);
    const paare = [["personalityTrait", t.traits], ["ideal", t.ideals], ["bond", t.bonds], ["flaw", t.flaws]];
    for (const [key, liste] of paare) {
      if (draft[key] || !(liste || []).length) continue;
      draft[key] = liste[Math.floor(Math.random() * liste.length)];
    }
  }

  const KIT = () => window.DND_STARTKIT;

  // Aus [slug, Menge, angelegt] echte Beutel-Eintraege machen. Ein Slug, den
  // es nicht (mehr) gibt, darf nicht den ganzen Schritt mitreissen - dann
  // fehlt eben dieser eine Gegenstand.
  function toEntries(list, kitSource) {
    return (list || []).map(([slug, qty, equipped]) => {
      const item = R().resolveItem(slug);
      if (!item) return null;
      return {
        id: STORE.uid(), itemSlug: item.slug, name: item.name,
        quantity: qty || 1, equipped: !!equipped,
        // Merkzettel: was aus einem Startbausatz kommt, wird beim Umwaehlen
        // ersetzt - selbst gekaufte Sachen bleiben unangetastet.
        ...(kitSource ? { kit: kitSource } : {}),
      };
    }).filter(Boolean);
  }

  // Startausruestung des Hintergrunds - inklusive seiner Wahlmoeglichkeiten
  // (Instrument, Handwerkszeug, Gluecksspielset, Werkzeug der Masche).
  function backgroundEquipment(bgSlug, selection) {
    const kit = KIT()?.forBackground(bgSlug);
    if (kit) return toEntries(KIT().buildItems(kit, selection), "background");
    // Homebrew-Hintergrund ohne Bausatz: die schlichte Liste am Eintrag.
    const bg = D().backgrounds.find((b) => b.slug === bgSlug);
    return toEntries((bg?.equipment || []).map((e) => [e.itemSlug, e.quantity || 1, !!e.equipped]), "background");
  }

  // Startausrüstung der Klasse – erst dadurch bekommen Kämpfertypen
  // überhaupt Rüstung und Waffen (und damit eine sinnvolle RK).
  function classEquipment(classSlug, selection) {
    const kit = KIT()?.forClass(classSlug);
    if (kit) return toEntries(KIT().buildItems(kit, selection), "class");
    // Homebrew-Klasse ohne Bausatz: der Fallback aus js/rules.js.
    const rules = R().rulesFor(classSlug) || {};
    return toEntries(rules.startingItems, "class");
  }

  // Die im Entwurf gespeicherte Wahl je Bausatz, aufgefuellt mit der
  // Vorbelegung - so hat auch ein Entwurf ohne `startKit` eine gueltige
  // Ausruestung.
  function kitSelection(draft, art) {
    const kit = art === "class" ? KIT()?.forClass(draft.className) : KIT()?.forBackground(draft.background);
    if (!kit) return null;
    const gespeichert = (draft.startKit || {})[art] || {};
    return { ...KIT().defaultSelection(kit), ...gespeichert };
  }

  // Das Startgeld des Hintergrunds ("Beutel mit 15 GM") stand bisher nur als
  // Text auf der Detailseite und landete nie im Geldbeutel. Beim Wechsel wird
  // der alte Betrag wieder abgezogen, damit sich nichts aufsummiert.
  function applyBackgroundGold(draft) {
    const bg = D().backgrounds.find((b) => b.slug === draft.background);
    const betrag = Number(String(bg?.startingGold || "").match(/\d+/)?.[0]) || 0;
    draft.currency = draft.currency || {};
    const vorher = Number(draft.backgroundGoldApplied) || 0;
    draft.currency.gp = Math.max(0, (Number(draft.currency.gp) || 0) - vorher + betrag);
    draft.backgroundGoldApplied = betrag;
  }

  // Beutel neu aufbauen: alles aus Startbausaetzen raus, aus der aktuellen
  // Wahl neu rein, selbst gekaufte Sachen bleiben unangetastet.
  //
  // Bewusst BEIDE Bausaetze zusammen, auch wenn nur einer umgewaehlt wurde:
  // Klasse und Hintergrund koennen denselben Gegenstand gewaehren (ein
  // Kleriker mit Akolyth-Hintergrund bekommt zweimal ein heiliges Symbol).
  // Getrennt aufgebaut stuenden zwei gleiche Zeilen im Beutel; zusammen wird
  // daraus eine Zeile mit Menge 2 - beides ist da, aber nur einmal gelistet.
  function rebuildKit(draft, art) {
    const gekauft = (draft.inventory || []).filter((e) => !e.kit);
    const ausKlasse = draft.useStartingGold ? [] : classEquipment(draft.className, kitSelection(draft, "class"));
    const ausHintergrund = backgroundEquipment(draft.background, kitSelection(draft, "background"));
    draft.inventory = mergeInventory(gekauft, mergeInventory(ausKlasse, ausHintergrund));
    if (art === "background") applyBackgroundGold(draft);
  }

  function mergeInventory(...lists) {
    const out = [];
    for (const entry of lists.flat()) {
      // Nur Gleiches mit Gleichem: ein selbst gekaufter Dolch und einer aus
      // dem Startbausatz bleiben getrennte Zeilen. Sonst verschmilzt beim
      // Umwaehlen der gekaufte mit dem Bausatz-Dolch und verschwindet mit ihm.
      // Selbst Gekauftes bleibt vom Bausatz getrennt (sonst verschwindet es
      // beim Umwaehlen mit); Bausatz-Zeilen verschmelzen untereinander.
      const dup = out.find((x) => x.itemSlug === entry.itemSlug && !!x.kit === !!entry.kit);
      if (dup) dup.quantity += entry.quantity;
      else out.push(entry);
    }
    return out;
  }

  // --- Erweitert: Startgold statt Startpaket (nur für die erste Klasse) ---
  function rollStartingGold(classSlug) {
    // startingGoldFor statt STARTING_GOLD direkt: die Tabelle kennt nur die
    // zwoelf SRD-Klassen, und fuer alle uebrigen kam bisher 0 heraus - die
    // Wahl "Gold statt Ausruestung" tat dann schlicht nichts.
    const g = R().startingGoldFor(classSlug);
    if (!g) return 0;
    let total = 0;
    for (let i = 0; i < g.dice; i++) total += rollDie(g.sides);
    return total * g.mult;
  }
  function applyStartingGold(draft, on) {
    const starterSlugs = new Set(classEquipment(draft.className, kitSelection(draft, "class")).map((e) => e.itemSlug));
    if (on) {
      draft.inventory = (draft.inventory || []).filter((e) => !starterSlugs.has(e.itemSlug));
      draft.startingGoldRolled = rollStartingGold(draft.className);
      draft.currency.gp = (draft.currency.gp || 0) + draft.startingGoldRolled;
      draft.useStartingGold = true;
    } else {
      draft.currency.gp = Math.max(0, (draft.currency.gp || 0) - (draft.startingGoldRolled || 0));
      draft.startingGoldRolled = 0;
      draft.useStartingGold = false;
      draft.inventory = mergeInventory(draft.inventory || [], classEquipment(draft.className, kitSelection(draft, "class")));
    }
  }

  // Fuellt EINEN Stufenschirm: erst die Zaubertricks, dann die Zauber vom
  // hoechsten Grad abwaerts - wer waehlen laesst, soll das Neueste bekommen.
  function autoSpellsLevel(draft, g) {
    const eintrag = draftClassEntries(draft).find((e) => e.classSlug === g.classSlug) || {};
    const erweitert = R().expandedSpellSlugs(wahlCharakter(draft), g.classSlug);
    const listenSlug = R().spellListFor(g.classSlug, eintrag.subclass);
    const gehoert = (sp) => (sp.classes || []).includes(listenSlug)
      || (sp.classes || []).includes(g.classSlug) || erweitert.has(sp.slug);
    // Was auf ANDEREN Stufen derselben Klasse schon liegt, darf hier nicht
    // noch einmal auftauchen.
    const schon = new Set();
    let eigeneZahl = 0;
    for (const [key, liste] of Object.entries(draft.spellPicks || {})) {
      if (key === spellKey(g.classSlug, g.level)) { eigeneZahl = liste.length; continue; }
      // Auch die ANDEREN Klassen: derselbe Zauber zweimal gewaehlt waere ein
      // verschenkter Platz, denn der Vorrat kennt ihn nur einmal.
      for (const sl of liste) schon.add(sl);
    }
    for (const sl of draft.spellPicksRest || []) schon.add(sl);
    const frei = (grad) => D().spells
      .filter((sp) => sp.level === grad && gehoert(sp) && !schon.has(sp.slug))
      .sort((a, b) => a.name.localeCompare(b.name, "de"));

    const out = [];
    for (const sp of frei(0).slice(0, g.tricks)) out.push(sp.slug);
    let platz = g.zauber;
    if (platz == null) {
      // Ohne Obergrenze: bis zu der Zahl auffuellen, die auf dieser Stufe
      // vorbereitbar waere (mit einem mittleren Attributsmodifikator), minus
      // was auf frueheren Stufen schon gewaehlt wurde.
      const ziel = R().spellsKnownFor(g.classSlug, g.level, 3, eintrag.subclass) || 0;
      platz = Math.max(0, ziel - schon.size - eigeneZahl);
    }
    if (platz > 0) {
      const kandidaten = [];
      for (let grad = g.maxGrad; grad >= 1; grad--) kandidaten.push(...frei(grad));
      for (const sp of kandidaten.slice(0, platz)) out.push(sp.slug);
    }
    setPicks(draft, g.classSlug, g.level, [...picksOf(draft, g.classSlug, g.level), ...out]);
  }
  function autoSpells(draft) {
    draft.spellPicks = {};
    draft.spellPicksRest = [];
    for (const g of spellPlan(draft)) autoSpellsLevel(draft, g);
    rebuildKnown(draft);
    return draft.knownSpellIds;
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
    const raceBonus = R().raceAbilityTotals(race, draft.raceAbilityChoices);
    // Nur Steigerungen von Stufen, die der Entwurf auch hat - wie im Bogen.
    // Ohne den Filter zeigte der Assistent nach dem Absenken der Stufe noch
    // Punkte an, die auf dem fertigen Bogen fehlten.
    const slots = R().slotKeysFor(draftClassEntries(draft), draft.race);
    const asiBonus = R().asiBonusTotals(draft.asiChoices, slots);
    // Halbtalente geben ebenfalls +1 - sonst zeigte der Assistent andere
    // Werte als der fertige Bogen.
    //
    // Gefiltert wird dabei ueber die gueltigen Slots: seit das VOLK einen
    // Talent-Slot mitbringen kann, traegt der Entwurf nach einem Volkswechsel
    // womoeglich einen Schluessel, den es nicht mehr gibt - dessen +1 darf
    // nicht weiterwirken.
    const featBonus = R().featBonusTotals(draft.featChoices, slots);
    const scores = {};
    for (const a of R().ABILITIES) {
      const abk = Object.keys(ABK2KEY).find((k) => ABK2KEY[k] === a.key);
      const base = (draft.abilities[abk] || 10) + (raceBonus[a.key] || 0);
      scores[a.key] = R().finalAbilityScore(a.key, base, (asiBonus[a.key] || 0) + (featBonus[a.key] || 0), draftClassEntries(draft));
    }
    return scores;
  }

  const CP = () => window.DND_CHOICEPICK;

  // Der Assistent arbeitet auf einem Entwurf mit className/targetLevel, die
  // Auswahlebene auf einem Charakter mit classes[]. Diese Bruecke baut die
  // Form, die CP() erwartet.
  function wahlCharakter(draft) {
    return { ...draft, classes: draftClassEntries(draft).map((e) => ({ ...e })) };
  }
  function hatWahlen(draft) {
    if (!CP()) return false;
    const c = wahlCharakter(draft);
    return CP().slotsFor(c).length > 0 || CP().toolSlots(c).length > 0 || !!CP().ancestrySlot(c);
  }

  // --- Zauberwahl, Stufe fuer Stufe: die Daten am Entwurf ----------------
  //
  // Gewaehlt wird je KLASSENSTUFE, nicht in einem Topf. Deshalb liegt die
  // Auswahl unter `draft.spellPicks["wizard:3"]`. Nur so laesst sich sagen,
  // was auf welcher Stufe dazukam - und nur so stimmt die Zahl, die oben im
  // Kasten steht.
  //
  // `draft.knownSpellIds` bleibt die Vereinigung. Alles andere im Projekt
  // liest dieses Feld: der Bogen, der Vorbereiten-Dialog, der Abgleich. Die
  // Buchfuehrung selbst steht in js/rules.js - der Stufenaufstieg braucht
  // dieselbe.
  const spellKey = (classSlug, level) => R().spellPicksKey(classSlug, level);
  const spellPlan = (draft) => R().spellPlanFor(draftClassEntries(draft));
  const picksOf = (draft, classSlug, level) => R().spellPicksOf(draft, classSlug, level);
  const gradVon = (slug) => R().spellGradeOf(slug);
  const rebuildKnown = (draft) => R().rebuildKnownSpells(draft);
  const setPicks = (draft, classSlug, level, liste) => R().setSpellPicks(draft, classSlug, level, liste);
  const migratePicks = (draft) => R().migrateSpellPicks(draft, draftClassEntries(draft));
  // Wie weit jeder Kasten gerollt war. Ein Klick zeichnet den Schirm neu;
  // ohne diesen Stand spraenge der Kasten dabei an den Anfang zurueck - bei
  // Grad 1 mit ueber zwanzig Zaubern verliert man so jedes Mal die Stelle.
  const rollStand = new Map();
  // Die Zauber aus fremden Listen (Pakt des Buches, Magische Geheimnisse)
  // haengen an der Klasse, nicht an einer Stufe - sie stehen deshalb auf dem
  // letzten Schirm dieser Klasse.
  function letzterSchirm(draft, classSlug, level) {
    const eigene = spellPlan(draft).filter((g) => g.classSlug === classSlug);
    return !eigene.length || eigene[eigene.length - 1].level === level;
  }
  // Was auf diesem Schirm noch fehlt - als ganzer Satz, denn genau so steht
  // er neben dem Weiter-Knopf. Vorbereiter ohne Obergrenze halten nie auf.
  function spellSchirmOffen(draft, classSlug, level, subclass) {
    const g = R().spellGainFor(classSlug, level, subclass);
    const eigene = picksOf(draft, classSlug, level);
    const tricks = eigene.filter((sl) => gradVon(sl) === 0).length;
    const zauber = eigene.length - tricks;
    if (g.tricks > 0 && tricks < g.tricks) {
      const fehlt = g.tricks - tricks;
      return fehlt === 1 ? "Es fehlt noch ein Zaubertrick." : `Es fehlen noch ${fehlt} Zaubertricks.`;
    }
    if (g.zauber != null && zauber < g.zauber) {
      const fehlt = g.zauber - zauber;
      return fehlt === 1 ? "Es fehlt noch ein Zauber." : `Es fehlen noch ${fehlt} Zauber.`;
    }
    return null;
  }

  function buildSteps(draft) {
    const classSlugs = [draft.className, ...(draft.multiclass || []).map((m) => m.classSlug)];
    const anySubclasses = classSlugs.some((slug) => (D().classes.find((c) => c.slug === slug)?.subclasses || []).length);
    const casterRefs = [
      { slug: draft.className, level: draft.targetLevel, subclass: draft.subclass || "" },
      ...(draft.multiclass || []).map((m) => ({ slug: m.classSlug, level: m.level, subclass: m.subclass || "" })),
    ];
    const anyCaster = casterRefs.some((r) => !!R().casterKontext(r.slug, r.subclass, r.level).caster);
    // Der Schritt erscheint auch dann, wenn die Klasse noch keine Steigerung
    // faellig hat, das VOLK aber ein Talent mitbringt (Mensch in der
    // Variante bekommt es schon auf Stufe 1).
    const anyAsi = R().asiSlotsFor(draftClassEntries(draft)).length > 0
      || !!R().raceFeatSlotFor(draft.race);
    // "advanced" gehört bewusst NICHT zum Standardfluss - der Schritt ist nur
    // über den Knopf im Attribute-Schritt erreichbar (siehe goDetour).
    const steps = ["abilities"];
    if (anyAsi) steps.push("asi");
    if (anySubclasses) steps.push("subclass");
    steps.push("background", "skills", "languages", "equipment");
    // Merkmalswahlen (Kampfstil, Metamagie, Anrufungen ...), Uebungen nach
    // Wahl und die Drachenabstammung - nur, wenn es wirklich etwas zu
    // waehlen gibt.
    if (hatWahlen(draft)) steps.push("choices");
    // Ein Schirm je Klassenstufe, auf der es etwas zu waehlen gibt - statt
    // eines Schirms mit dem ganzen Vorrat bis Stufe 20. Der Schluessel traegt
    // Klasse und Stufe ("spells:wizard:3"); paint() spaltet ihn auf.
    if (anyCaster) {
      for (const g of R().spellPlanFor(draftClassEntries(draft))) {
        steps.push(`spells:${g.classSlug}:${g.level}`);
      }
    }
    steps.push("details", "personality", "review");
    return steps;
  }

  // ------------------------------------------------- Unfertige Erstellung
  // Der Entwurf liegt im localStorage und ueberlebt damit das Schliessen des
  // Fensters - das tat er auch vorher schon. Neu ist, dass er nicht mehr
  // unsichtbar dort liegt: die Uebersicht zeigt ihn als eigene Karte und
  // fuehrt an die Stelle zurueck, an der man aufgehoert hat.
  //
  // "Leer" heisst: weder Klasse noch Volk noch Name. Ein blosses Oeffnen des
  // Assistenten schreibt sonst schon einen Entwurf (die Stufe wird beim
  // Aufbau des Startbildschirms einmal gesetzt), und in der Uebersicht
  // stuende eine Karte ohne jeden Inhalt.
  function istLeererEntwurf(d) {
    return !d || (!d.className && !d.race && !String(d.name || "").trim());
  }
  function ladeEntwurf() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch { saved = null; }
    return istLeererEntwurf(saved) ? null : saved;
  }
  function verwirfEntwurf() { localStorage.removeItem(DRAFT_KEY); }

  // Was die Uebersicht ueber den Entwurf wissen muss - fertig aufbereitet,
  // damit sie weder den Schluessel noch die Form des Entwurfs kennen muss.
  function entwurfInfo() {
    const d = ladeEntwurf();
    if (!d) return null;
    let schritte = [];
    // buildSteps() greift auf Regeln und Daten zu; ein aelterer oder von Hand
    // veraenderter Entwurf darf die Uebersicht nicht mitreissen.
    try { if (d.className) schritte = buildSteps(d); } catch { schritte = []; }
    const idx = schritte.indexOf(d.wizardStep);
    return {
      name: String(d.name || "").trim(),
      klasse: D().classes.find((c) => c.slug === d.className)?.name || "",
      volk: D().races.find((r) => r.slug === d.race)?.name || "",
      stufe: d.targetLevel || 1,
      // 0 = noch auf dem Startbildschirm (Klasse/Volk/Stufe).
      schritt: idx >= 0 ? idx + 1 : 0,
      schritte: schritte.length,
      geaendert: d.wizardUpdatedAt || "",
    };
  }

  // ------------------------------------------------------------- Ansicht
  window.DND_VIEWS.characterWizard = {
    render(params, root) {
      const existingId = params[0];
      let draft;
      let fortsetzenBei = null;
      // Der gespeicherte Stand vor dem Bearbeiten - gegen ihn wird beim
      // Speichern die Aenderung der Trefferpunkte gerechnet.
      let original = null;
      if (existingId) {
        const found = STORE.get(CKEY, existingId);
        if (!found) { root.innerHTML = '<p class="error">Charakter nicht gefunden.</p>'; return; }
        original = JSON.parse(JSON.stringify(found));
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
        const saved = ladeEntwurf();
        draft = saved ? { ...emptyDraft(), ...saved } : emptyDraft();
        // Die beiden Merkzettel gehoeren zum Assistenten, nicht zum Charakter.
        fortsetzenBei = draft.wizardStep || null;
        delete draft.wizardStep;
        delete draft.wizardUpdatedAt;
      }
      // Wo die unterbrochene Erstellung weiterging. null = Startbildschirm.
      let stepKey = fortsetzenBei;   // null = Startbildschirm, sonst Schlüssel des Schritts
      let detour = null;    // Abstecher außerhalb des Hauptflusses ("advanced")
      let lastIdx = 0;      // letzte gültige Position, nur als Rückfallebene
      // Nur UI-Zustand, nicht Teil des Entwurfs: welcher ASI-Modus (single/
      // double) gerade je Slot gewählt ist, bevor ein Attribut ausgewählt
      // wurde (sonst ließe sich aus einem leeren `{}` der Modus nicht mehr
      // ablesen).
      const asiMode = {};

      // Der Entwurf wird bei jeder Aenderung UND bei jedem Neuzeichnen
      // gesichert; so steht im Speicher auch, an welcher Stelle man war.
      // `wizardStep`/`wizardUpdatedAt` liegen nur im gespeicherten Abbild,
      // nicht im Entwurf selbst - sonst landeten sie ueber save() im
      // fertigen Charakter.
      const persist = () => {
        if (existingId) return;
        if (istLeererEntwurf(draft)) { verwirfEntwurf(); return; }
        localStorage.setItem(DRAFT_KEY, JSON.stringify({
          ...draft, wizardStep: stepKey, wizardUpdatedAt: new Date().toISOString(),
        }));
      };
      const save = () => {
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
        // Trefferpunkte festschreiben, statt sie offen zu lassen: seit die
        // Stufe am Anfang gewaehlt wird, kann ein neuer Charakter auf Stufe 12
        // beginnen - und der Spielen-Bildschirm rechnet mit hp.current, nicht
        // mit einem hergeleiteten Wert.
        //
        // Erst NACH dem Zusammenfuehren der Klassen: vorher kannte derive()
        // nur die erste Klasse, und ein Kaempfer 3 / Magier 2 startete mit
        // den Trefferpunkten eines Kaempfers 3.
        draft.hp = draft.hp || { current: null, max: null, temp: 0 };
        const maxNeu = window.DND_SHEET.derive(draft).snapshot.hitPoints;
        if (draft.hp.max == null) {
          draft.hp.max = maxNeu;
          draft.hp.current = draft.hp.current ?? maxNeu;
          draft.hp.temp = draft.hp.temp || 0;
        } else if (original) {
          // Beim Bearbeiten blieb das alte Maximum bisher einfach stehen -
          // auch wenn Konstitution, Volk, Klasse oder Stufe sich geaendert
          // hatten. Uebernommen wird die DIFFERENZ der Regelwerte, damit
          // gewuerfelte Trefferpunkte erhalten bleiben.
          const maxAlt = window.DND_SHEET.derive(original).snapshot.hitPoints;
          const delta = maxNeu - maxAlt;
          if (delta) {
            draft.hp.max = Math.max(1, draft.hp.max + delta);
            draft.hp.current = Math.max(0, Math.min(draft.hp.max, (draft.hp.current ?? draft.hp.max) + delta));
          }
        }
        // Vorauswahl fuer die Startstufe: alles Wirkbare aus dem Vorrat, bis
        // die Kappen voll sind. Ohne das startet ein Zauberkundiger mit einem
        // leeren Bogen, obwohl er im Assistenten gerade Zauber gewaehlt hat.
        if ((draft.knownSpellIds || []).length) {
          const d = window.DND_SHEET.derive(draft);
          draft.preparedSpellIds = R().suggestPrepared(draft, {
            intelligence: d.mod("intelligence"), wisdom: d.mod("wisdom"), charisma: d.mod("charisma"),
          });
        }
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
            ${optimizeButtonHtml()}
            <span class="spacer"></span>
            ${opts.nav || ""}
          </div>
        </div>`;
      }

      // Der "Optimal ..."-Knopf steht auf jedem Schritt an derselben Stelle in
      // der Fussleiste, statt je Schritt an einer anderen Stelle im Inhalt -
      // so ist er ueberall dort, wo man ihn nach dem ersten Mal erwartet.
      function optimizeButtonHtml() {
        const opt = detour ? null : STEP_OPTIMIZERS[String(stepKey || "").split(":")[0]];
        // Kein Knopf, wo er nichts tun koennte - besser als ein Knopf, der
        // beim Druecken sichtbar nichts bewirkt.
        if (!opt || (opt.available && !opt.available(draft))) return "";
        return `<button type="button" class="button secondary wizard-optimize" id="w-optimize"
                        title="Diesen Schritt sinnvoll für ${escapeHtml(className(draft) || "deine Klasse")} ausfüllen">✦ ${escapeHtml(opt.label)}</button>`;
      }
      function className(d) {
        return D().classes.find((c) => c.slug === d.className)?.name || "";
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
        // "spells:wizard:3" -> Renderer "spells" mit ["wizard", "3"].
        const [basis, ...rest] = String(key).split(":");
        STEP_RENDERERS[basis](draft, root, paint, { next, back, save }, rest);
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
        // Stammvoelker (Zwerg, Elf, Halbling, Gnom aus js/data-races-extra.js)
        // sind zum Nachschlagen da, aber keine gueltige Wahl: in 5e waehlt man
        // immer ein Untervolk, das erst die Attributsboni mitbringt.
        const races = D().races.filter((r) => !r.isParentRace), classes = D().classes;
        const classPicker = pickerList({
          items: classes, selected: draft.className,
          meta: (c) => `d${c.hitDie}`,
          detail: detail.class,
          onChange: (slug) => {
            draft.className = slug; draft.subclass = "";
            // Die Startausruestungswahl gehoert zur alten Klasse.
            draft.startKit = { ...(draft.startKit || {}), class: {} };
            rebuildKit(draft, "class");
            persist(); updateButtons();
          },
        });
        const racePicker = pickerList({
          items: races, selected: draft.race,
          meta: (r) => r.size || "",
          detail: detail.race,
          onChange: (slug) => {
            draft.race = slug;
            // Volksgebundene Wahlen gehoeren zum alten Volk und waeren jetzt
            // Phantomboni - beim Wechsel abraeumen.
            draft.raceAbilityChoices = [];
            draft.skillProficiencies = (draft.skillProficiencies || []).filter((k) => !(draft.raceSkillProficiencies || []).includes(k));
            draft.raceSkillProficiencies = [];
            persist(); updateButtons();
          },
        });
        root.innerHTML = `<div class="page wizard-page">
          <div class="wizard-head"><h1 class="ornate">Neuer Charakter</h1></div>
          <p class="hint">Wähle <strong>Klasse</strong>, <strong>Volk</strong> und die <strong>Stufe</strong>, auf der du anfangen willst. Alles Weitere kannst du danach Schritt für Schritt festlegen – oder automatisch erzeugen lassen.</p>
          <div class="vine-divider" aria-hidden="true"></div>
          <div class="start-grid">
            <section><h2>Klasse</h2>${classPicker.html()}</section>
            <section><h2>Volk</h2>${racePicker.html()}</section>
          </div>
          <div class="vine-divider" aria-hidden="true"></div>
          <section class="start-level">
            <h2>Stufe</h2>
            <div class="level-picker">
              <button type="button" class="qty-btn" id="w-lvl-minus" aria-label="Stufe verringern">−</button>
              <output id="w-lvl-out" class="level-value">${draft.targetLevel || 1}</output>
              <button type="button" class="qty-btn" id="w-lvl-plus" aria-label="Stufe erhöhen">+</button>
              <input type="range" id="w-lvl-range" min="1" max="20" step="1"
                     value="${draft.targetLevel || 1}" aria-label="Stufe"/>
            </div>
            <p class="hint" id="w-lvl-hint"></p>
          </section>
          <div class="vine-divider" aria-hidden="true"></div>
          <div class="wizard-nav start-nav">
            <button type="button" class="button secondary" id="w-auto">✦ Automatisch erstellen</button>
            <button type="button" class="button" id="w-continue">Fortfahren →</button>
          </div>
          <p class="hint" id="w-start-hint"></p>
        </div>`;
        classPicker.mount(root); racePicker.mount(root);

        // Die Stufe steht ganz am Anfang, weil sie ALLES danach bestimmt: wie
        // viele Trefferpunkte es gibt, welche Klassenmerkmale schon da sind,
        // ob eine Unterklasse ansteht, wie viele Attributssteigerungen faellig
        // sind und wie gross das Zauberkontingent ausfaellt. Frueher fing der
        // Assistent immer bei Stufe 1 an, und wer einen Charakter fuer eine
        // laufende Runde bauen wollte, musste ihn hinterher hochziehen.
        function setLevel(n) {
          draft.targetLevel = Math.max(1, Math.min(20, Number(n) || 1));
          root.querySelector("#w-lvl-out").textContent = draft.targetLevel;
          root.querySelector("#w-lvl-range").value = draft.targetLevel;
          root.querySelector("#w-lvl-minus").disabled = draft.targetLevel <= 1;
          root.querySelector("#w-lvl-plus").disabled = draft.targetLevel >= 20;
          persist();
          updateLevelHint();
        }
        function updateLevelHint() {
          const el = root.querySelector("#w-lvl-hint");
          const lvl = draft.targetLevel || 1;
          if (!draft.className) {
            el.textContent = "Der Charakter wird direkt für diese Stufe erstellt.";
            return;
          }
          const ru = R().rulesFor(draft.className) || {};
          const teile = [`Trefferpunkte, Merkmale und Ausrüstung für Stufe ${lvl}`];
          const asi = R().asiLevelsFor(draft.className).filter((l) => l <= lvl).length;
          if (asi) teile.push(`${asi} ${asi === 1 ? "Attributssteigerung" : "Attributssteigerungen"}`);
          if (ru.subclassLevel != null && lvl >= ru.subclassLevel) teile.push("Unterklasse wählbar");
          if (ru.caster) {
            const grad = R().maxSpellLevelFor(draft.className, lvl);
            teile.push(grad ? `Zauber bis Grad ${grad}` : "noch keine Zauberplätze");
          }
          el.textContent = teile.join(" · ") + ".";
        }
        root.querySelector("#w-lvl-range").addEventListener("input", (e) => setLevel(e.target.value));
        root.querySelector("#w-lvl-minus").addEventListener("click", () => setLevel((draft.targetLevel || 1) - 1));
        root.querySelector("#w-lvl-plus").addEventListener("click", () => setLevel((draft.targetLevel || 1) + 1));

        function updateButtons() {
          const ok = !!draft.className && !!draft.race;
          root.querySelector("#w-auto").disabled = !ok;
          root.querySelector("#w-continue").disabled = !ok;
          root.querySelector("#w-start-hint").textContent = ok ? "" : "Bitte Klasse und Volk wählen.";
          updateLevelHint();
        }
        setLevel(draft.targetLevel || 1);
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
            scores[a.key] = draft.abilities[abk] + (R().raceAbilityTotals(race, draft.raceAbilityChoices)[a.key] || 0);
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
            items: eligible, selected: [], multi: false, stateKey: "advanced-multiclass",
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
          const klassenSlots = R().asiSlotsFor(draftClassEntries(draft));
          // Der Talent-Slot des Volkes steht vorn: er gilt ab Stufe 1 und
          // bietet NUR ein Talent - die beiden +1 des Menschen in der
          // Variante sind Attributswahl des Volkes und stehen im
          // Attribute-Schritt, nicht hier.
          const volkSlotKey = R().raceFeatSlotFor(draft.race);
          const volk = D().races.find((r) => r.slug === draft.race);
          const slots = [
            ...(volkSlotKey ? [{ key: volkSlotKey, nurTalent: true, titel: `${volk?.name || draft.race} – Talent auf Stufe 1` }] : []),
            ...klassenSlots,
          ];
          const classNameFor = (slug) => D().classes.find((c) => c.slug === slug)?.name || slug;

          function scoresWithout(slotKey) {
            const copy = {
              ...draft,
              asiChoices: { ...draft.asiChoices },
              featChoices: { ...(draft.featChoices || {}) },
            };
            delete copy.asiChoices[slotKey];
            delete copy.featChoices[slotKey];
            return draftScores(copy);
          }

          // Zusammenhang fuer die Talent-Voraussetzungen: der Entwurf hat eine
          // andere Form als ein gespeicherter Charakter, deshalb von Hand.
          const featCtx = FP().fromParts(
            draftScores(draft),
            (R().rulesFor(draft.className) || {}).armor || [],
            !!(R().rulesFor(draft.className) || {}).caster);

          root.innerHTML = frame("Attributssteigerungen und Talente", `
            <p class="hint">Auf bestimmten Klassenstufen darfst du deine Attribute verbessern – entweder +2 auf ein Attribut oder +1 auf zwei verschiedene – oder stattdessen ein <strong>Talent</strong> nehmen. Kein Attribut kann so über 20 steigen.</p>
            ${volkSlotKey ? `<p class="hint">Dein Volk bringt zusätzlich ein Talent mit, das schon auf Stufe 1 gilt – unabhängig von den Steigerungsstufen deiner Klasse. Die beiden freien Attributspunkte des Volkes vergibst du im Schritt <em>Attribute</em>.</p>` : ""}
            ${slots.map((slot) => {
              const choice = draft.asiChoices[slot.key] || {};
              const chosenKeys = Object.keys(choice);
              // Der Modus haelt sich in `asiMode`. Beim ersten Aufbau ergibt
              // er sich aus dem, was schon gewaehlt ist - ein eingetragenes
              // Talent gewinnt, sonst entscheidet die Zahl der Attribute.
              if (!asiMode[slot.key]) {
                asiMode[slot.key] = FP().modeOf(draft, slot.key) === "feat"
                  ? "feat" : (chosenKeys.length === 2 ? "double" : "single");
              }
              // Der Volks-Slot kennt nur das Talent - es gibt dort nichts
              // umzuschalten.
              const mode = slot.nurTalent ? "feat" : asiMode[slot.key];
              const base = scoresWithout(slot.key);
              // Jede Zeile zeigt den Stand OHNE diese Steigerung. Nur die Zahl
              // hinzuschreiben las sich falsch: wer Staerke zweimal steigerte,
              // sah in der zweiten Zeile weiterhin "18" - naemlich den Wert
              // vor dieser Wahl - und vermisste die 20. Deshalb steht jetzt
              // beides da: was du hast und was daraus wird.
              const bis20 = (k, plus) => Math.min(20, (base[k] || 0) + plus);
              const zeile = (a, plus) => base[a.key] >= 20
                ? `${a.de} (${base[a.key]} – bereits 20)`
                : `${a.de} (${base[a.key]} → ${bis20(a.key, plus)})`;
              return `<div class="mc-row asi-slot">
                <div class="asi-slot-head"><span class="mc-name">${escapeHtml(slot.nurTalent
                  ? slot.titel : `${classNameFor(slot.classSlug)} Stufe ${slot.level}`)}</span></div>
                ${slot.nurTalent ? "" : `<div class="asi-mode-row">
                  <label><input type="radio" name="mode-${slot.key}" value="single" ${mode === "single" ? "checked" : ""}/> +2 auf ein Attribut</label>
                  <label><input type="radio" name="mode-${slot.key}" value="double" ${mode === "double" ? "checked" : ""}/> +1 auf zwei Attribute</label>
                  <label><input type="radio" name="mode-${slot.key}" value="feat" ${mode === "feat" ? "checked" : ""}/> stattdessen ein Talent</label>
                </div>`}
                ${mode === "feat" ? FP().html(slot.key, draft, featCtx) : ""}
                ${mode === "single" ? `
                  <select data-asi-single="${slot.key}">
                    <option value="">– wählen –</option>
                    ${R().ABILITIES.map((a) => `<option value="${a.key}" ${chosenKeys[0] === a.key ? "selected" : ""} ${base[a.key] >= 20 && chosenKeys[0] !== a.key ? "disabled" : ""}>${escapeHtml(zeile(a, 2))}</option>`).join("")}
                  </select>` : ""}
                ${mode === "double" ? `
                  <div class="asi-double-row">
                    ${R().ABILITIES.map((a) => `<label class="checkbox-row"><input type="checkbox" data-asi-double="${slot.key}" value="${a.key}" ${chosenKeys.includes(a.key) ? "checked" : ""} ${(base[a.key] >= 20 || (chosenKeys.length >= 2 && !chosenKeys.includes(a.key))) ? "disabled" : ""}/> ${escapeHtml(zeile(a, 1))}</label>`).join("")}
                  </div>` : ""}
              </div>`;
            }).join("")}
          `, { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });

          slots.forEach((slot) => {
            if (slot.nurTalent) {
              FP().wire(root, slot.key, draft, () => { persist(); paint(); });
              return;
            }
            root.querySelectorAll(`input[name="mode-${slot.key}"]`).forEach((r) => r.addEventListener("change", (e) => {
              // Ein Slot traegt entweder Attributspunkte oder ein Talent -
              // setMode raeumt die jeweils andere Wahl weg.
              FP().setMode(draft, slot.key, e.target.value === "feat" ? "feat" : "asi");
              asiMode[slot.key] = e.target.value;
              if (e.target.value !== "feat") draft.asiChoices[slot.key] = {};
              persist(); paint();
            }));
            FP().wire(root, slot.key, draft, () => { persist(); paint(); });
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
          // Das Standard-Array ist eine VERTEILUNG der sechs Werte 15, 14, 13,
          // 12, 10, 8 - nicht eine Liste, aus der man sechsmal denselben
          // nehmen darf. Der Entwurf startet aber mit sechsmal 10; ohne diese
          // Zeile stand der Schritt von Anfang an auf einer Verteilung, die es
          // nicht gibt, und man konnte sie auch nie herstellen.
          if (method === "array") {
            const soll = [...R().STANDARD_ARRAY].sort((x, y) => y - x);
            const ist = ABK.map((a) => draft.abilities[a]).sort((x, y) => y - x);
            if (ist.join(",") !== soll.join(",")) {
              const reihenfolge = [...ABK].sort((x, y) => draft.abilities[y] - draft.abilities[x]);
              reihenfolge.forEach((a, i) => { draft.abilities[a] = soll[i]; });
              persist();
            }
          }
          const used = R().STANDARD_ARRAY.filter((v) => Object.values(draft.abilities).includes(v));
          const pbSpent = ABK.reduce((sum, a) => sum + (R().POINT_BUY_COSTS[draft.abilities[a]] ?? 0), 0);
          const race = D().races.find((r) => r.slug === draft.race);
          const ueberBudget = method === "pointbuy" && pbSpent > R().POINT_BUY_BUDGET;
          // Voelker mit freier Attributswahl (SRD: Halbelf). Die Auswahl steht
          // in draft.raceAbilityChoices und wird hier direkt mitgerechnet.
          const wahl = R().raceAbilityChoiceFor(draft.race);
          const fest = new Set(Object.keys(race?.abilityBonuses || {}));
          const gewaehlt = (draft.raceAbilityChoices || []).filter((k) => !fest.has(k)).slice(0, wahl?.count || 0);
          const raceBonus = R().raceAbilityTotals(race, gewaehlt);

          const rows = R().ABILITIES.map((a) => {
            const abk = Object.keys(ABK2KEY).find((k) => ABK2KEY[k] === a.key);
            const base = draft.abilities[abk];
            const bonus = raceBonus[a.key] || 0;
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
            ${wahl ? `<div class="race-choice">
              <h3>Volksbonus nach Wahl</h3>
              <p class="hint">${escapeHtml(race?.name || "Dein Volk")} steigert ${wahl.count} weitere Attribute um je ${wahl.amount}. Gewählt: <strong>${gewaehlt.length}/${wahl.count}</strong></p>
              <div class="race-choice-grid">
                ${R().ABILITIES.filter((a) => !fest.has(a.key)).map((a) => `
                  <label class="race-choice-opt${gewaehlt.includes(a.key) ? " active" : ""}">
                    <input type="checkbox" data-race-ab="${a.key}" ${gewaehlt.includes(a.key) ? "checked" : ""}
                      ${!gewaehlt.includes(a.key) && gewaehlt.length >= wahl.count ? "disabled" : ""}/>
                    <span>${escapeHtml(a.de)} +${wahl.amount}</span>
                  </label>`).join("")}
              </div>
            </div>` : ""}
          `, { nav: `<button type="button" class="button secondary" id="w-advanced">⚙ Erweiterte Optionen</button>`
            // Ueber dem Punktebudget ging es bisher trotz roter Warnung weiter -
            // heraus kam ein Charakter, den die Regeln nicht hergeben.
            + `<button type="button" class="button" id="w-next"${ueberBudget ? " disabled title=\"Erst das Punktebudget einhalten\"" : ""}>Weiter →</button>` });

          root.querySelectorAll("[data-race-ab]").forEach((box) => box.addEventListener("change", () => {
            const key = box.dataset.raceAb;
            const liste = gewaehlt.filter((k) => k !== key);
            if (box.checked && liste.length < wahl.count) liste.push(key);
            draft.raceAbilityChoices = liste;
            persist(); paint();
          }));

          root.querySelectorAll("[data-method]").forEach((b) => b.addEventListener("click", () => {
            draft.abilityMethod = b.dataset.method;
            if (b.dataset.method === "pointbuy") ABK.forEach((a) => { draft.abilities[a] = Math.max(8, Math.min(15, draft.abilities[a])); });
            // Beim Wechsel auf das Standard-Array die sechs Werte gleich
            // regelgerecht verteilen: der hoechste bisherige Wert bekommt die
            // 15, der zweithoechste die 14 und so weiter. Sonst startete man
            // (etwa nach dem Wuerfeln) mit sechs Werten, die gar nicht aus dem
            // Array stammen.
            if (b.dataset.method === "array") {
              const reihenfolge = [...ABK].sort((x, y) => draft.abilities[y] - draft.abilities[x]);
              const werte = [...R().STANDARD_ARRAY].sort((x, y) => y - x);
              reihenfolge.forEach((a, i) => { draft.abilities[a] = werte[i]; });
            }
            persist(); paint();
          }));
          // Das Standard-Array wird VERTEILT, nicht ausgewaehlt: jeder der
          // sechs Werte kommt genau einmal vor. Vorher liess jede Zeile jeden
          // Wert zu - sechsmal 15 war moeglich und niemand hielt einen davon
          // ab. Jetzt tauschen die beiden betroffenen Zeilen ihre Werte, so
          // bleibt die Verteilung immer gueltig.
          root.querySelectorAll("[data-ab]").forEach((sel) => sel.addEventListener("change", () => {
            const abk = sel.dataset.ab;
            const neuerWert = Number(sel.value);
            const alterWert = draft.abilities[abk];
            const tauschPartner = ABK.find((a) => a !== abk && draft.abilities[a] === neuerWert);
            if (tauschPartner) draft.abilities[tauschPartner] = alterWert;
            draft.abilities[abk] = neuerWert;
            persist(); paint();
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
          wire(root);
        },

        background(draft, root) {
          const p = pickerList({
            items: D().backgrounds, selected: draft.background, detail: detail.background,
            onChange: (slug) => {
              draft.background = slug;
              // Die alte Ausruestungswahl gehoert zum alten Hintergrund.
              draft.startKit = { ...(draft.startKit || {}), background: {} };
              rebuildKit(draft, "background");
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
          // Volksfertigkeiten (SRD-Halbelf: zwei nach Wahl aus der ganzen
          // Liste). Sie sind eine eigene Ebene und zaehlen nicht gegen das
          // Kontingent der Klasse.
          const raceCount = R().raceSkillChoicesFor(draft.race);
          const raceChosen = (draft.raceSkillProficiencies || []).filter((k) => !fromBg.has(k)).slice(0, raceCount);
          const options = R().SKILLS.filter((s) => (choices.from || []).includes(s.key) && !fromBg.has(s.key) && !raceChosen.includes(s.key));
          const primaryChosen = (draft.skillProficiencies || [])
            .filter((k) => !fromBg.has(k) && !mcSkillKeys().includes(k) && !raceChosen.includes(k));

          const syncFlat = () => {
            draft.raceSkillProficiencies = [...raceChosen];
            draft.skillProficiencies = [...new Set([...primaryChosen, ...fromBg, ...mcSkillKeys(), ...raceChosen])];
          };
          syncFlat();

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

          const raceName = D().races.find((r) => r.slug === draft.race)?.name || "Dein Volk";
          const racePicker = raceCount ? pickerList({
            items: R().SKILLS.filter((s) => !fromBg.has(s.key) && !primaryChosen.includes(s.key))
              .map((s) => ({ slug: s.key, name: s.de, ability: s.ability })),
            selected: raceChosen, multi: true, max: raceCount,
            meta: (s) => R().ABILITIES.find((a) => a.key === s.ability)?.abk || "",
            detail: (s) => `<h3>${escapeHtml(s.name)}</h3><p class="book-meta">Attribut: ${escapeHtml(R().ABILITIES.find((a) => a.key === s.ability)?.de || "")}</p>
                            <p>Bei einer Probe auf ${escapeHtml(s.name)} addierst du deinen Übungsbonus, wenn du darin geübt bist.</p>`,
            onChange: (list) => { raceChosen.length = 0; raceChosen.push(...list); syncFlat(); persist(); },
          }) : null;

          root.innerHTML = frame("Fertigkeiten", `
            ${fromBg.size ? `<p class="hint">Durch deinen Hintergrund bereits geübt: <strong>${[...fromBg].map((k) => R().SKILLS.find((s) => s.key === k).de).join(", ")}</strong></p>` : ""}
            <p class="hint">Wähle ${choices.count} weitere Fertigkeit(en) deiner ersten Klasse (${escapeHtml(D().classes.find((c) => c.slug === draft.className)?.name || "")}).</p>
            ${primaryPicker.html()}
            ${racePicker ? `<div class="vine-divider" aria-hidden="true"></div>
              <h3>${escapeHtml(raceName)}: Fertigkeiten nach Wahl</h3>
              <p class="hint">Dein Volk gewährt ${raceCount} weitere Fertigkeit(en) – frei aus der ganzen Liste. Gewählt: <strong>${raceChosen.length}/${raceCount}</strong></p>
              ${racePicker.html()}` : ""}
            ${mcSections.map((s) => `<h3>${escapeHtml(s.cls?.name || "")} (Multiklassen-Fertigkeit)</h3>${s.picker.html()}`).join("")}
          `, { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });
          primaryPicker.mount(root);
          if (racePicker) racePicker.mount(root);
          mcSections.forEach((s) => s.picker.mount(root));
          wire(root);
        },

        languages(draft, root) {
          // Sprachen sind kein freier Wunschzettel: Volk und Hintergrund geben
          // vor, welche feststehen und wie viele frei dazukommen. Vorher liess
          // der Schritt sechs beliebige zu.
          const allow = R().languageAllowance(draft.race, draft.background);
          const fixed = new Set(allow.fixed);
          // Nur die frei gewaehlten zaehlen gegen das Kontingent - die festen
          // sind gesetzt und lassen sich nicht abwaehlen.
          const chosen = (draft.languages || []).filter((l) => !fixed.has(l));

          const syncFlat = () => { draft.languages = [...new Set([...allow.fixed, ...chosen])]; };
          // Falls Volk/Hintergrund nachtraeglich geaendert wurden, koennen mehr
          // freie Sprachen gespeichert sein, als jetzt noch erlaubt sind.
          if (chosen.length > allow.choices) chosen.length = allow.choices;
          syncFlat();
          // Die festen Sprachen gehoeren auch dann in den Entwurf, wenn hier
          // nie etwas angeklickt wird - sonst fehlt Zwergisch spaeter im Bogen.
          persist();

          const race = D().races.find((r) => r.slug === draft.race);
          const bg = D().backgrounds.find((b) => b.slug === draft.background);
          const p = pickerList({
            items: R().LANGUAGES.filter((l) => !fixed.has(l)).map((l) => ({ slug: l, name: l })),
            selected: chosen, multi: true, max: allow.choices,
            detail: (l) => `<h3>${escapeHtml(l.name)}</h3><p>Du kannst ${escapeHtml(l.name)} sprechen, lesen und schreiben.</p>`,
            onChange: (list) => { chosen.length = 0; chosen.push(...list); syncFlat(); persist(); },
          });

          const herkunft = [
            allow.fromRace ? `${allow.fromRace} durch ${escapeHtml(race?.name || "dein Volk")}` : "",
            allow.fromBackground ? `${allow.fromBackground} durch ${escapeHtml(bg?.name || "deinen Hintergrund")}` : "",
          ].filter(Boolean).join(" und ");

          root.innerHTML = frame("Sprachen", `
            <p class="hint">Fest durch ${escapeHtml(race?.name || "dein Volk")}:
              <strong>${allow.fixed.map(escapeHtml).join(", ")}</strong></p>
            ${allow.choices
              ? `<p class="hint">Dazu darfst du <strong>${allow.choices}</strong> weitere frei wählen (${herkunft}).</p>${p.html()}`
              : `<p class="hint">Weitere Sprachen stehen dir bei dieser Kombination aus Volk und Hintergrund nicht zu.</p>`}
          `, { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });
          if (allow.choices) p.mount(root);
          wire(root);
        },

        equipment(draft, root) {
          // Hinweis, wenn ein Kauf am Budget gescheitert ist. Nur bis zum
          // naechsten Rendern - danach ist er gelesen und verschwindet.
          const note = equipNote; equipNote = "";

          // Beim ersten Betreten die Startausruestung einmal einpacken - mit
          // der Vorbelegung, die dann hier umgewaehlt werden kann. Danach nie
          // wieder von selbst: wer etwas herausnimmt, soll es nicht beim
          // naechsten Schrittwechsel wieder im Beutel finden.
          draft.startKitApplied = draft.startKitApplied || {};
          for (const art of ["class", "background"]) {
            if (draft.startKitApplied[art]) continue;
            draft.startKitApplied[art] = true;
            rebuildKit(draft, art);
            persist();
          }
          const inv = draft.inventory || [];

          // Nur gewoehnliche, kaeufliche Ausruestung ist hier waehlbar.
          // Magische Gegenstaende (Traenke, Ringe, Staebe, Wundersames) vergibt
          // die Spielleitung im Spiel - bei der Erstellung waren sie bisher
          // frei anklickbar, bis hin zu legendaeren Sachen.
          const buyable = D().items.filter(R().isStarterItem);

          // Mit gewuerfeltem Startgold gilt ein echtes Budget. Was aus einem
          // Startbausatz kommt (Klasse oder Hintergrund), ist geschenkt und
          // zaehlt nicht dagegen - erkennbar am `kit`-Merkzettel.
          const spent = inv
            .filter((e) => !e.kit)
            .reduce((sum, e) => sum + R().itemCostGp(R().resolveItem(e.itemSlug)) * (e.quantity || 1), 0);
          const budget = draft.useStartingGold ? (draft.startingGoldRolled || 0) : 0;
          const left = Math.round((budget - spent) * 100) / 100;

          const p = pickerList({
            items: buyable, selected: [], multi: true, max: 0, stateKey: "equipment-add",
            meta: (i) => `${i.category || ""}${i.cost && i.cost !== "-" ? " · " + i.cost : ""}`,
            detail: detail.item,
            onChange: (list) => {
              for (const slug of list) {
                if (inv.some((e) => e.itemSlug === slug)) continue;
                const item = R().resolveItem(slug);
                // Was man sich nicht leisten kann, wandert auch nicht ins
                // Gepaeck - sonst waere das Startgold nur Zierde.
                if (draft.useStartingGold && R().itemCostGp(item) > left) {
                  equipNote = `${item.name} kostet ${item.cost} – du hast noch ${left} GM.`;
                  continue;
                }
                inv.push({ id: STORE.uid(), itemSlug: item.slug, name: item.name, quantity: 1, equipped: false });
              }
              draft.inventory = inv; persist(); paint();
            },
          });
          // ---- Startausruestung mit den Wahlmoeglichkeiten des Regelwerks ----
          // Je Zeile der SRD-Liste eine Gruppe; wo das Regelwerk "eine
          // beliebige Kriegswaffe" sagt, kommt eine zweite Auswahl dazu.
          const kitSections = [
            { art: "class", titel: D().classes.find((c) => c.slug === draft.className)?.name || "Klasse",
              kit: KIT()?.forClass(draft.className) },
            { art: "background", titel: D().backgrounds.find((b) => b.slug === draft.background)?.name || "Hintergrund",
              kit: KIT()?.forBackground(draft.background) },
          ].filter((x) => x.kit && (x.kit.groups || []).length);

          const kitHtml = (sec) => {
            // Mit gewuerfeltem Startgold gibt es kein Klassen-Startpaket mehr.
            if (sec.art === "class" && draft.useStartingGold) return "";
            const sel = kitSelection(draft, sec.art);
            return `<h3>Startausrüstung – ${escapeHtml(sec.titel)}</h3>
              ${sec.kit.groups.map((grp) => {
                const gew = sel[grp.id] || {};
                const idx = Number.isInteger(gew.option) ? gew.option : 0;
                const opt = grp.options[idx] || grp.options[0];
                const auswahl = opt?.pick ? KIT().groupItems(opt.pick) : [];
                // Mehrfachwahl ("zwei Kriegswaffen") bekommt zwei getrennte
                // Felder - im Regelwerk sind das zwei eigene Entscheidungen.
                const gewItems = opt?.pick ? KIT().filledPicks(opt, gew.items) : [];
                return `<div class="kit-group">
                  <div class="kit-label">${escapeHtml(grp.label)}</div>
                  <div class="kit-options">
                    ${grp.options.map((o, i) => `
                      <label class="kit-opt${i === idx ? " active" : ""}">
                        <input type="radio" name="kit-${escapeHtml(sec.art)}-${escapeHtml(grp.id)}"
                          data-kit="${escapeHtml(sec.art)}" data-grp="${escapeHtml(grp.id)}" data-opt="${i}"
                          ${i === idx ? "checked" : ""} ${grp.options.length === 1 ? "disabled" : ""}/>
                        <span>${escapeHtml(o.label)}</span>
                      </label>`).join("")}
                  </div>
                  ${auswahl.length ? `<div class="kit-picks">
                    ${gewItems.map((slug, n) => `<label class="kit-pick">${gewItems.length > 1 ? `${n + 1}.` : "Welche?"}
                      <select data-kit-item="${escapeHtml(sec.art)}" data-grp="${escapeHtml(grp.id)}" data-slot="${n}">
                        ${auswahl.map((it) => `<option value="${escapeHtml(it.slug)}" ${it.slug === slug ? "selected" : ""}>${escapeHtml(it.name)}</option>`).join("")}
                      </select></label>`).join("")}
                  </div>` : ""}
                </div>`;
              }).join("")}`;
          };

          root.innerHTML = frame("Ausrüstung", `
            ${draft.useStartingGold
              ? `<p class="hint">Du hast <strong>${draft.startingGoldRolled || 0} GM</strong> Startkapital statt eines Startpakets gewürfelt (Schritt „Erweitert").
                   Ausgegeben: <strong>${Math.round(spent * 100) / 100} GM</strong> · übrig: <strong>${left} GM</strong></p>
                 ${note ? `<p class="error" role="alert">${escapeHtml(note)}</p>` : ""}`
              : `<p class="hint">Klasse und Hintergrund geben dir eine Startausrüstung. Wo das Regelwerk dir die Wahl lässt, wählst du hier selbst.</p>
                 <p class="hint">Das Regelwerk erlaubt stattdessen auch, Startgold zu würfeln und alles selbst zu kaufen. Das stellst du im Schritt „Erweitert" um (Knopf im Schritt „Attribute").</p>`}
            ${kitSections.map(kitHtml).join('<div class="vine-divider" aria-hidden="true"></div>')}
            <p class="hint">Darunter kaufst du gewöhnliche Ausrüstung dazu. Magische Gegenstände bekommst du im Spiel von der Spielleitung, nicht bei der Erstellung.</p>
            <h3>Getragen &amp; im Gepäck</h3>
            <ul class="equip-list">
              ${inv.length ? inv.map((e) => `<li>
                  <label class="checkbox-row"><input type="checkbox" data-eq="${escapeHtml(e.id)}" ${e.equipped ? "checked" : ""}/> angelegt</label>
                  <span>${escapeHtml(e.name)}${e.kit ? ` <span class="kit-tag">${e.kit === "class" ? "Klasse" : "Hintergrund"}</span>` : ""}</span>
                  <input type="number" min="1" value="${Number(e.quantity) || 1}" data-qty="${escapeHtml(e.id)}" class="qty"/>
                  <button type="button" class="link-button" data-del="${escapeHtml(e.id)}">entfernen</button>
                </li>`).join("") : '<li class="hint">Noch nichts ausgewählt.</li>'}
            </ul>
            <h3>Hinzufügen</h3>
            ${p.html()}`, { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });
          p.mount(root);
          const setKit = (art, grp, wert) => {
            const bisher = (draft.startKit || {})[art] || {};
            draft.startKit = { ...(draft.startKit || {}), [art]: { ...bisher, [grp]: { ...(bisher[grp] || {}), ...wert } } };
            rebuildKit(draft, art); persist(); paint();
          };
          root.querySelectorAll("[data-kit]").forEach((r) => r.addEventListener("change", () => {
            // Andere Option gewaehlt: die Gegenstandswahl der alten Option
            // gilt nicht mehr - sie kam aus einer anderen Warengruppe.
            setKit(r.dataset.kit, r.dataset.grp, { option: Number(r.dataset.opt), items: [] });
          }));
          root.querySelectorAll("[data-kit-item]").forEach((sel) => sel.addEventListener("change", () => {
            const art = sel.dataset.kitItem, grp = sel.dataset.grp;
            const stand = ((draft.startKit || {})[art] || {})[grp] || {};
            const kit = art === "class" ? KIT().forClass(draft.className) : KIT().forBackground(draft.background);
            const g = (kit?.groups || []).find((x) => x.id === grp);
            const opt = g?.options[Number.isInteger(stand.option) ? stand.option : 0] || g?.options[0];
            const items = KIT().filledPicks(opt, stand.items);
            items[Number(sel.dataset.slot) || 0] = sel.value;
            setKit(art, grp, { items });
          }));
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

        // Merkmalswahlen, Uebungen nach Wahl und die Drachenabstammung.
        // Bis hierher stand auf dem Bogen "Kampfstil" - nicht, welcher.
        choices(draft, root) {
          const c = wahlCharakter(draft);
          const merkmale = CP().slotsFor(c);
          const werkzeuge = CP().toolSlots(c);
          const drache = CP().ancestrySlot(c);
          const klassenName = (slug) => D().classes.find((x) => x.slug === slug)?.name || slug;

          const offen = merkmale.reduce((n, s2) => n + s2.offen, 0)
            + werkzeuge.filter((w) => !w.gewaehlt).length + (drache && !drache.gewaehlt ? 1 : 0);

          const merkmalBlock = (slot) => `
            <div class="kit-group">
              <div class="kit-label">${escapeHtml(klassenName(slot.classSlug))} · Stufe ${slot.level} · ${escapeHtml(slot.merkmal)}
                <span class="hint">${slot.gewaehlt.length}/${slot.anzahl}</span></div>
              ${slot.hinweis ? `<p class="hint">${escapeHtml(slot.hinweis)}</p>` : ""}
              <div class="kit-options">
                ${slot.optionen.map((name) => {
                  const an = slot.gewaehlt.includes(name);
                  const weg = !an && CP().bereitsVergeben(c, slot).has(name);
                  const voll = !an && slot.gewaehlt.length >= slot.anzahl;
                  const text = slot.beschreibungen[name] || "";
                  return `<label class="kit-opt${an ? " active" : ""}" ${text ? `title="${escapeHtml(text)}"` : ""}>
                    <input type="checkbox" data-merkmal="${escapeHtml(slot.key)}" value="${escapeHtml(name)}"
                      ${an ? "checked" : ""} ${weg || voll ? "disabled" : ""}/>
                    <span>${escapeHtml(name)}${weg ? " (schon gewählt)" : ""}</span>
                  </label>`;
                }).join("")}
              </div>
            </div>`;

          const werkzeugBlock = (w) => `
            <div class="kit-group">
              <div class="kit-label">${w.herkunft === "class" ? "Klasse" : "Hintergrund"}: ${escapeHtml(w.text)}</div>
              <label class="kit-pick">Welche?
                <select data-werkzeug="${escapeHtml(w.key)}">
                  <option value="">– bitte wählen –</option>
                  ${w.optionen.map((it) => `<option value="${escapeHtml(it.slug)}" ${it.slug === w.gewaehlt ? "selected" : ""}>${escapeHtml(it.name)}</option>`).join("")}
                </select>
              </label>
            </div>`;

          root.innerHTML = frame("Wahlen", `
            <p class="hint">Was das Regelwerk dich wählen lässt – Kampfstil, Metamagie, Übungen und mehr.
              ${offen ? `Noch offen: <strong>${offen}</strong>` : "Alles gewählt."}</p>
            ${drache ? `<h3>Drachenabstammung</h3>
              <p class="hint">${escapeHtml(drache.hinweis)}</p>
              <div class="kit-group"><div class="kit-options">
                ${drache.optionen.map((o) => `<label class="kit-opt${o.name === drache.gewaehlt ? " active" : ""}" title="${escapeHtml(o.text)}">
                  <input type="radio" name="drache" data-drache value="${escapeHtml(o.name)}" ${o.name === drache.gewaehlt ? "checked" : ""}/>
                  <span>${escapeHtml(o.name)} <span class="hint">${escapeHtml(o.text)}</span></span></label>`).join("")}
              </div></div>` : ""}
            ${merkmale.length ? `<h3>Klassenmerkmale</h3>${merkmale.map(merkmalBlock).join("")}` : ""}
            ${werkzeuge.length ? `<h3>Übungen nach Wahl</h3>${werkzeuge.map(werkzeugBlock).join("")}` : ""}
          `, { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });

          root.querySelectorAll("[data-merkmal]").forEach((box) => box.addEventListener("change", () => {
            const key = box.dataset.merkmal;
            const slot = merkmale.find((s2) => s2.key === key);
            const liste = (draft.featureChoices?.[key] || slot.gewaehlt).filter((n) => n !== box.value);
            if (box.checked && liste.length < slot.anzahl) liste.push(box.value);
            draft.featureChoices = { ...(draft.featureChoices || {}), [key]: liste };
            persist(); paint();
          }));
          root.querySelectorAll("[data-werkzeug]").forEach((sel) => sel.addEventListener("change", () => {
            draft.toolChoices = { ...(draft.toolChoices || {}), [sel.dataset.werkzeug]: sel.value };
            persist(); paint();
          }));
          root.querySelectorAll("[data-drache]").forEach((r) => r.addEventListener("change", () => {
            draft.draconicAncestry = r.value; persist(); paint();
          }));
          wire(root);
        },

        spells(draft, root, paint, nav, args) {
          migratePicks(draft);
          const [classSlug, stufeRoh] = args || [];
          const stufe = Number(stufeRoh) || 1;
          const eintrag = draftClassEntries(draft).find((e) => e.classSlug === classSlug);
          if (!eintrag) {
            root.innerHTML = frame("Zauber",
              '<p class="hint">Diese Klasse gehört nicht mehr zum Charakter.</p>',
              { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });
            wire(root);
            return;
          }
          const gewinn = R().spellGainFor(classSlug, stufe, eintrag.subclass);
          const cls = D().classes.find((c) => c.slug === classSlug);

          // Woraus diese Klasse waehlen darf. Die Unterklasse kann die Liste
          // erweitern (Patronzauber) oder das Zauberwirken erst mitbringen -
          // dann gilt ihre Liste.
          const erweitert = R().expandedSpellSlugs(wahlCharakter(draft), classSlug);
          const listenSlug = R().spellListFor(classSlug, eintrag.subclass);
          const gehoert = (sp) => (sp.classes || []).includes(listenSlug)
            || (sp.classes || []).includes(classSlug) || erweitert.has(sp.slug);

          const eigene = picksOf(draft, classSlug, stufe);
          // Auf welcher Stufe wurde ein Zauber gewaehlt, wenn nicht hier?
          const fremdeStufe = new Map();
          for (const g of spellPlan(draft)) {
            if (g.classSlug !== classSlug || g.level === stufe) continue;
            for (const slug of picksOf(draft, classSlug, g.level)) fremdeStufe.set(slug, g.level);
          }
          const alteReste = new Set(draft.spellPicksRest || []);
          // Was ueber eine ANDERE Klasse schon im Vorrat liegt, ist hier
          // nichts mehr wert - sichtbar, aber nicht waehlbar.
          const andereKlasse = new Set();
          for (const [key, liste] of Object.entries(draft.spellPicks || {})) {
            if (key.startsWith(`${classSlug}:`)) continue;
            for (const sl of liste) andereKlasse.add(sl);
          }

          const gewaehltTricks = eigene.filter((sl) => gradVon(sl) === 0).length;
          const gewaehltZauber = eigene.length - gewaehltTricks;
          const trickVoll = gewinn.tricks > 0 && gewaehltTricks >= gewinn.tricks;
          const zauberVoll = gewinn.zauber != null && gewaehltZauber >= gewinn.zauber;

          // Ein Kasten je Grad. Zaubertricks nur, wenn auf dieser Stufe
          // welche dazukommen - sonst waere der Kasten eine leere Zusage.
          const grade = [];
          if (gewinn.tricks > 0) grade.push(0);
          for (let g = 1; g <= gewinn.maxGrad; g++) grade.push(g);
          const kasten = grade.map((grad) => ({
            grad,
            liste: D().spells.filter((sp) => sp.level === grad && gehoert(sp))
              .sort((a, b) => a.name.localeCompare(b.name, "de")),
            anzahl: eigene.filter((sl) => gradVon(sl) === grad).length,
            voll: grad === 0 ? trickVoll : zauberVoll,
          }));

          const budget = [];
          if (gewinn.tricks > 0) {
            budget.push(`<span class="${gewaehltTricks > gewinn.tricks ? "error" : ""}">Zaubertricks <strong>${gewaehltTricks}</strong> / ${gewinn.tricks}</span>`);
          }
          if (gewinn.zauber == null) {
            budget.push(`<span>Zauber <strong>${gewaehltZauber}</strong> – aus der ganzen Klassenliste, ohne Obergrenze</span>`);
          } else {
            budget.push(`<span class="${gewaehltZauber > gewinn.zauber ? "error" : ""}">Zauber <strong>${gewaehltZauber}</strong> / ${gewinn.zauber}</span>`);
          }

          // Keine zusammengesetzten Saetze mit Zahlen: die Sprachschicht
          // kann "Neu auf dieser Stufe: zwei Zauber." nicht nachschlagen.
          // Die Zahlen stehen in der Budget-Zeile, hier nur die neuen Grade.
          const neuTeile = [];
          if (gewinn.neueGrade.length) {
            neuTeile.push("<span>Neu wirkbar:</span> "
              + gewinn.neueGrade.map((g) => `<span>Grad ${g}</span>`).join(", "));
          }
          if (gewinn.zauber == null) {
            neuTeile.push("<span>Auf dieser Stufe kommt keine feste Zahl dazu.</span>");
          }
          const neuSatz = neuTeile.join(" · ");

          // Zauber aus FREMDEN Listen (Pakt des Buches, Buch der Uralten
          // Geheimnisse, Magische Geheimnisse). Sie haengen an der Klasse,
          // nicht an einer Stufe, und stehen deshalb auf deren letztem
          // Schirm.
          const extras = letzterSchirm(draft, classSlug, stufe)
            ? R().extraSpellGrants(wahlCharakter(draft))
              .filter((g) => g.classSlug === classSlug)
              .map((g) => {
                const vorrat = D().spells.filter((sp) => g.passt(sp));
                const gewaehlt = ((draft.extraSpells || {})[g.key] || [])
                  .filter((sl) => vorrat.some((sp) => sp.slug === sl));
                const picker = pickerList({
                  items: vorrat, selected: gewaehlt, multi: true, max: g.anzahl,
                  stateKey: `extra-${g.key}`,
                  groupBy: {
                    key: (sp) => sp.level,
                    order: (a, b) => a - b,
                    label: (lvl, items) => (lvl === 0 ? "Zaubertricks" : `Grad ${lvl}`) + ` (${items.length})`,
                  },
                  meta: (sp) => (sp.classes || [])
                    .map((sl) => D().classes.find((c) => c.slug === sl)?.name || sl).join(", "),
                  detail: detail.spell,
                  onChange: (list) => {
                    draft.extraSpells = { ...(draft.extraSpells || {}), [g.key]: list };
                    persist(); paint();
                  },
                });
                return { g, picker, gewaehlt };
              })
            : [];

          const offen = spellSchirmOffen(draft, classSlug, stufe, eintrag.subclass);

          root.innerHTML = frame("Zauber", `
              <h3>${escapeHtml(cls?.name || classSlug)} · Stufe ${stufe}</h3>
              ${neuSatz ? `<p class="hint">${neuSatz}</p>` : ""}
              <p class="hint spell-budget">${budget.join(" · ")}</p>
              <p class="hint">Hier stehen nur die Zauber, die auf dieser Stufe wählbar sind. Die Stufen danach wählst du beim Stufenaufstieg.</p>
              <div class="spell-boxes">
                ${kasten.map((k) => `
                  <section class="spell-box" data-grad="${k.grad}">
                    <h4>${k.grad === 0 ? "Zaubertricks" : `Grad ${k.grad}`}
                      <span class="spell-box-count">gewählt: ${k.anzahl}</span></h4>
                    ${k.liste.length ? `<ul class="spell-box-list">
                      ${k.liste.map((sp) => {
                        const an = eigene.includes(sp.slug);
                        const frueher = fremdeStufe.get(sp.slug);
                        const fremd = !an && frueher == null && andereKlasse.has(sp.slug);
                        const alt = !an && frueher == null && !fremd && alteReste.has(sp.slug);
                        const gesperrt = !an && (frueher != null || fremd || alt || k.voll);
                        const grund = frueher != null ? `schon auf Stufe ${frueher} gewählt`
                          : fremd ? "schon über eine andere Klasse gewählt"
                          : alt ? "aus einem früheren Entwurf"
                          : k.voll ? "die Zahl dieser Stufe ist voll"
                          : "";
                        return `<li class="spell-row${an ? " on" : ""}${gesperrt ? " locked" : ""}">
                          <label>
                            <input type="checkbox" data-zauber="${escapeHtml(sp.slug)}"
                                   ${an ? "checked" : ""} ${gesperrt ? "disabled" : ""}/>
                            <span class="spell-row-name">${escapeHtml(sp.name)}</span>
                          </label>
                          ${grund ? `<span class="spell-row-why hint">${escapeHtml(grund)}</span>` : ""}
                          <button type="button" class="link-button spell-row-info"
                                  data-zauber-info="${escapeHtml(sp.slug)}"
                                  aria-label="${escapeHtml(sp.name)} nachschlagen" title="Regel nachschlagen">?</button>
                        </li>`;
                      }).join("")}
                    </ul>` : '<p class="hint">Für diesen Grad führt die Klasse keinen Zauber.</p>'}
                  </section>`).join("")}
              </div>
              <div class="spell-detail book-page" id="spell-detail">
                <p class="hint">Ein Klick auf „?“ zeigt hier die Regeln zum Zauber.</p>
              </div>
              ${extras.map((x) => `
                <div class="vine-divider" aria-hidden="true"></div>
                <h4>${escapeHtml(x.g.label)} <span class="hint">(${escapeHtml(x.g.quelle)})</span></h4>
                <p class="hint">${escapeHtml(x.g.hinweis)}</p>
                <p class="hint">Gewählt: <strong>${x.gewaehlt.length}/${x.g.anzahl}</strong></p>
                ${x.picker.html()}`).join("")}
            `, {
              nav: `<button type="button" class="button" id="w-next">Weiter →</button>
                    <span class="hint spell-offen" id="spell-offen" role="status">${offen ? escapeHtml(offen) : ""}</span>`,
            });

          root.querySelectorAll("[data-zauber]").forEach((box) => box.addEventListener("change", () => {
            const slug = box.dataset.zauber;
            const liste = picksOf(draft, classSlug, stufe);
            setPicks(draft, classSlug, stufe,
              box.checked ? [...liste, slug] : liste.filter((x) => x !== slug));
            persist(); paint();
          }));
          root.querySelectorAll("[data-zauber-info]").forEach((b) => b.addEventListener("click", () => {
            const sp = D().spells.find((x) => x.slug === b.dataset.zauberInfo);
            const ziel = root.querySelector("#spell-detail");
            if (sp && ziel) ziel.innerHTML = detail.spell(sp);
          }));
          extras.forEach((x) => x.picker.mount(root));
          // Jeden Kasten wieder dorthin rollen, wo er vor dem Klick stand -
          // sonst sprang Grad 1 bei jedem Haken an den Anfang zurueck.
          root.querySelectorAll(".spell-box-list").forEach((liste) => {
            const schluessel = `${classSlug}:${stufe}:${liste.closest(".spell-box")?.dataset.grad}`;
            const stand = rollStand.get(schluessel);
            if (stand) liste.scrollTop = stand;
            liste.addEventListener("scroll", () => rollStand.set(schluessel, liste.scrollTop));
          });
          wire(root);
        },

        details(draft, root) {
          root.innerHTML = frame("Name & Aussehen", `
            <div class="form">
              <label>Name <input id="f-name" value="${escapeHtml(draft.name)}" placeholder="Wie heißt dein Held?"/></label>
              <button type="button" class="button secondary" id="w-rand-name">🎲 Namen vorschlagen</button>
              <fieldset class="align-field">
                <legend>Gesinnung</legend>
                <div class="align-grid" role="radiogroup" aria-label="Gesinnung">
                  ${R().ALIGNMENTS.map((a) => `
                    <button type="button" class="align-btn ${draft.alignment === a ? "chosen" : ""}"
                            data-align="${escapeHtml(a)}" role="radio"
                            aria-checked="${draft.alignment === a}"
                            title="${escapeHtml(R().ALIGNMENT_INFO[a] || "")}">${escapeHtml(a)}</button>`).join("")}
                </div>
                <p class="hint align-info" id="align-info" aria-live="polite">${escapeHtml(alignInfoText(draft))}</p>
              </fieldset>
              <label>Erfahrungspunkte <input type="number" min="0" id="f-xp" value="${draft.xp || 0}"/></label>
              <fieldset class="trait-field">
                <legend>Persönliche Angaben</legend>
                <div class="trait-grid">
                  <label>Geschlecht <input id="f-gender" value="${escapeHtml(draft.gender || "")}" placeholder="frei eintragen"/></label>
                  <label>Alter <input id="f-age" value="${escapeHtml(draft.age || "")}" placeholder="z. B. 27"/>
                    <span class="hint trait-typical">${escapeHtml(physiqueHint(draft, "age"))}</span></label>
                  <label>Körpergröße <input id="f-height" value="${escapeHtml(draft.height || "")}" placeholder="z. B. 1,74 m"/>
                    <span class="hint trait-typical">${escapeHtml(physiqueHint(draft, "height"))}</span></label>
                  <label>Gewicht <input id="f-weight" value="${escapeHtml(draft.weight || "")}" placeholder="z. B. 68 kg"/>
                    <span class="hint trait-typical">${escapeHtml(physiqueHint(draft, "weight"))}</span></label>
                  <label>Augen <input id="f-eyes" value="${escapeHtml(draft.eyes || "")}" placeholder="z. B. grau"/></label>
                  <label>Haare <input id="f-hair" value="${escapeHtml(draft.hair || "")}" placeholder="z. B. dunkelbraun"/></label>
                  <label>Haut <input id="f-skin" value="${escapeHtml(draft.skin || "")}" placeholder="z. B. sonnengebräunt"/></label>
                </div>
                <p class="hint">${escapeHtml(physiqueSourceNote(draft))}
                  Freie Textfelder – der Bogen hat dafür keine eigenen Kästchen, die Angaben erscheinen oben im Abschnitt „Aussehen".</p>
              </fieldset>
              <label>Aussehen <textarea id="f-app" rows="4" placeholder="Statur, Kleidung, auffällige Merkmale…">${escapeHtml(draft.appearance)}</textarea></label>
            </div>`, { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });
          const bind = (sel, key, num) => root.querySelector(sel).addEventListener("input", (e) => {
            draft[key] = num ? Number(e.target.value) || 0 : e.target.value; persist();
          });
          bind("#f-name", "name"); bind("#f-xp", "xp", true);
          bind("#f-app", "appearance");
          // Persoenliche Angaben - alle als freier Text, damit auch
          // ungewoehnliche Angaben moeglich bleiben.
          ["gender", "age", "height", "weight", "eyes", "hair", "skin"]
            .forEach((k) => bind("#f-" + k, k));

          // Gesinnung: neun Knoepfe im 3x3-Raster statt eines Auswahlmenues.
          // Die Erklaerung steht als `title` am Knopf (native Kurzinfo) UND in
          // einer Zeile darunter, die beim Ueberfahren und beim Tastaturfokus
          // sofort umschaltet - `title` erscheint erst nach einer Sekunde und
          // gar nicht auf Touch-Geraeten.
          const infoEl = root.querySelector("#align-info");
          const alignBtns = [...root.querySelectorAll("[data-align]")];
          const showInfo = (text) => { infoEl.textContent = text; };
          alignBtns.forEach((btn) => {
            const value = btn.dataset.align;
            const describe = () => showInfo(R().ALIGNMENT_INFO[value] || "");
            btn.addEventListener("mouseenter", describe);
            btn.addEventListener("focus", describe);
            // Beim Verlassen zurueck auf die gewaehlte Gesinnung, damit die
            // Zeile nicht leer zurueckbleibt.
            btn.addEventListener("mouseleave", () => showInfo(alignInfoText(draft)));
            btn.addEventListener("blur", () => showInfo(alignInfoText(draft)));
            btn.addEventListener("click", () => {
              // Nochmal auf dieselbe Gesinnung klicken hebt die Wahl wieder auf -
              // sonst liesse sich ein versehentlicher Klick nicht ruecknehmen.
              draft.alignment = draft.alignment === value ? "" : value;
              persist();
              alignBtns.forEach((b) => {
                const on = b.dataset.align === draft.alignment;
                b.classList.toggle("chosen", on);
                b.setAttribute("aria-checked", String(on));
              });
              showInfo(alignInfoText(draft));
            });
          });
          root.querySelector("#w-rand-name").addEventListener("click", () => {
            const r = draft.race || "";
            draft.name = generateNpcName(r.includes("elf") ? "elf" : r.includes("dwarf") ? "dwarf" : r.includes("orc") ? "orc" : "human");
            persist(); paint();
          });
          wire(root);
        },

        // Schritt 4 des Regelwerks, der bisher ganz fehlte: die vier Angaben
        // Persoenlichkeitsmerkmal, Ideal, Bindung und Makel. Jede hat im
        // Regelwerk eine Anregungstabelle je Hintergrund (W8 bzw. W6) - die
        // steht hier als anklickbare Liste, und der Wuerfelknopf greift
        // wahllos hinein. Frei eintragen geht genauso; das Textfeld ist die
        // Wahrheit, die Liste nur Vorschlag.
        personality(draft, root) {
          const P = window.DND_PERSONA;
          const bg = D().backgrounds.find((b) => b.slug === draft.background);
          const t = P ? P.fuer(draft.background) : { traits: [], ideals: [], bonds: [], flaws: [] };
          const eigen = !!(P && P.hatEigene(draft.background));

          const felder = [
            { key: "personalityTrait", titel: "Persönlichkeitsmerkmal", liste: t.traits,
              hilfe: "Wie tritt dein Charakter auf? Eine Eigenart, die am Tisch sichtbar wird." },
            { key: "ideal", titel: "Ideal", liste: t.ideals,
              hilfe: "Woran glaubt dein Charakter? Der Gesinnungsbezug in Klammern ist nur ein Hinweis." },
            { key: "bond", titel: "Bindung", liste: t.bonds,
              hilfe: "Was oder wen lässt dein Charakter nicht im Stich?" },
            { key: "flaw", titel: "Makel", liste: t.flaws,
              hilfe: "Was bringt deinen Charakter zuverlässig in Schwierigkeiten?" },
          ];

          root.innerHTML = frame("Persönlichkeit", `
            <p class="hint">Vier Angaben gehören zu jedem Charakter: ein Persönlichkeitsmerkmal,
              ein Ideal, eine Bindung und ein Makel. ${eigen
                ? `Die Vorschläge stammen von deinem Hintergrund <strong>${escapeHtml(bg?.name || "")}</strong>.`
                : "Für diesen Hintergrund gibt es keine eigene Tabelle – die Vorschläge sind allgemein gehalten."}
              Du darfst alles auch frei eintragen.</p>
            <div class="form persona-form">
              ${felder.map((f) => `
                <fieldset class="persona-field">
                  <legend>${escapeHtml(f.titel)}</legend>
                  <p class="hint">${escapeHtml(f.hilfe)}</p>
                  <label class="persona-input">
                    <textarea id="p-${escapeHtml(f.key)}" rows="2" data-persona="${escapeHtml(f.key)}"
                      placeholder="Frei eintragen oder unten auswählen">${escapeHtml(draft[f.key] || "")}</textarea>
                  </label>
                  <button type="button" class="button secondary" data-wuerfel="${escapeHtml(f.key)}">🎲 Vorschlag würfeln</button>
                  <ul class="persona-list">
                    ${f.liste.map((text) => `<li>
                      <button type="button" class="persona-opt${draft[f.key] === text ? " chosen" : ""}"
                        data-pick="${escapeHtml(f.key)}" data-text="${escapeHtml(text)}">${escapeHtml(text)}</button>
                    </li>`).join("")}
                  </ul>
                </fieldset>`).join("")}
              <label>Hintergrundgeschichte <textarea id="f-story" rows="6"
                placeholder="Woher kommt dein Charakter? Was treibt ihn an?">${escapeHtml(draft.backstory)}</textarea></label>
            </div>`, { nav: '<button type="button" class="button" id="w-next">Weiter →</button>' });

          root.querySelectorAll("[data-persona]").forEach((el) => el.addEventListener("input", () => {
            draft[el.dataset.persona] = el.value;
            persist();
            // Die Markierung in der Liste nachziehen, ohne neu zu zeichnen -
            // ein paint() bei jedem Tastendruck wuerde den Fokus verlieren.
            root.querySelectorAll(`[data-pick="${el.dataset.persona}"]`).forEach((b) => {
              b.classList.toggle("chosen", b.dataset.text === el.value);
            });
          }));
          root.querySelectorAll("[data-pick]").forEach((b) => b.addEventListener("click", () => {
            draft[b.dataset.pick] = b.dataset.text; persist(); paint();
          }));
          root.querySelectorAll("[data-wuerfel]").forEach((b) => b.addEventListener("click", () => {
            const f = felder.find((x) => x.key === b.dataset.wuerfel);
            if (!f || !f.liste.length) return;
            draft[f.key] = f.liste[Math.floor(Math.random() * f.liste.length)];
            persist(); paint();
          }));
          root.querySelector("#f-story").addEventListener("input", (e) => {
            draft.backstory = e.target.value; persist();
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
              <div><span class="hint">Persönlichkeitsmerkmal</span><strong>${escapeHtml(draft.personalityTrait || "–")}</strong></div>
              <div><span class="hint">Ideal</span><strong>${escapeHtml(draft.ideal || "–")}</strong></div>
              <div><span class="hint">Bindung</span><strong>${escapeHtml(draft.bond || "–")}</strong></div>
              <div><span class="hint">Makel</span><strong>${escapeHtml(draft.flaw || "–")}</strong></div>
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
              root.querySelector("#w-err").textContent = "Bitte gib deinem Charakter einen Namen (Schritt „Name & Aussehen“).";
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
        // Weiter geht es nur, wenn der Schritt nichts offen hat. Der Grund
        // steht dann neben dem Knopf (bei der Zauberwahl in #spell-offen).
        if (n) n.addEventListener("click", () => {
          const [basis, ...rest] = String(stepKey || "").split(":");
          const grund = STEP_GUARDS[basis] ? STEP_GUARDS[basis](draft, rest) : null;
          if (grund) {
            const meldung = root.querySelector("#spell-offen");
            if (meldung) { meldung.textContent = grund; meldung.classList.add("error"); }
            return;
          }
          next();
        });
        const skip = root.querySelector("#w-skip");
        if (skip) skip.addEventListener("click", next);
        // Abstecher zu den erweiterten Optionen; kehrt danach hierher zurück.
        const adv = root.querySelector("#w-advanced");
        if (adv) adv.addEventListener("click", () => goDetour("advanced"));
        // "Optimal ..." - fuellt genau diesen Schritt sinnvoll aus.
        const optBtn = root.querySelector("#w-optimize");
        if (optBtn) optBtn.addEventListener("click", () => {
          const [basis, ...rest] = String(stepKey || "").split(":");
          const opt = STEP_OPTIMIZERS[basis];
          if (!opt) return;
          opt.run(draft, rest);
          persist();
          paint();
        });
      }

      paint();
    },
  };

  // Für Tests/Wiederverwendung
  window.DND_WIZARD = {
    autoFill, autoSpells, autoAssignAbilities, emptyDraft, backgroundEquipment, classEquipment, mergeInventory,
    pickerList, detail, buildSteps, rollStartingGold, applyStartingGold,
    ladeEntwurf, verwirfEntwurf, entwurfInfo,
  };
})();
