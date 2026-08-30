window.DND_LIB = (function () {
  // --- Stufen-Snapshot: aus dem immer vollständigen Max-Level-Build wird
  // abgeleitet, was auf einer gewählten Stufe sichtbar ist. ---
  function proficiencyBonus(level) {
    if (level >= 17) return 6;
    if (level >= 13) return 5;
    if (level >= 9) return 4;
    if (level >= 5) return 3;
    return 2;
  }
  function abilityMod(score) {
    return Math.floor((score - 10) / 2);
  }
  // --- Klassenmerkmale ---------------------------------------------------
  // `featuresByLevel` kennt zwei Formen, damit bestehende Daten gültig
  // bleiben und neue Einträge einen Beschreibungstext tragen können:
  //   alt: { "1": ["Kampfstil", "Zweiter Atem"] }
  //   neu: { "1": [{ name: "Kampfstil", text: "..." }, ...] }
  // Alles, was Merkmale liest, geht über diese beiden Helfer.
  const featureName = (f) => (typeof f === "string" ? f : f?.name || "");
  const featureText = (f) => (typeof f === "string" ? "" : f?.text || "");

  function deriveLevelSnapshot(character, classData, requestedLevel) {
    const level = Math.max(1, Math.min(character.maxLevel ?? 20, requestedLevel));
    const conMod = abilityMod(character.constitution);
    const hitDie = classData?.hitDie ?? 8;
    let hitPoints = hitDie + conMod;
    for (let l = 2; l <= level; l++) hitPoints += Math.floor(hitDie / 2) + 1 + conMod;
    hitPoints = Math.max(level, hitPoints); // never below 1 hp/level

    const features = [];
    const featuresByLevel = classData?.featuresByLevel ?? {};
    for (const [lvl, feats] of Object.entries(featuresByLevel)) {
      if (Number(lvl) <= level) features.push(...feats.map(featureName));
    }
    for (const choice of character.levelChoices ?? []) {
      if (choice.level <= level) features.push(choice.detail);
    }

    const knownSpellSlugs = (character.knownSpellIds ?? []).filter((slug) => {
      const spell = window.DND_DATA.spells.find((s) => s.slug === slug);
      // Ohne Grad-Zuordnung pro Charakter (vereinfachtes Modell) werden alle
      // bekannten Zauber bis zur gewählten Stufe gezeigt, sobald deren
      // Zaubergrad theoretisch verfügbar wäre (Grad*2-1 <= Stufe, grobe
      // Faustregel für Vollzauberer).
      if (!spell) return true;
      return spell.level === 0 || spell.level * 2 - 1 <= level;
    });

    return { level, proficiencyBonus: proficiencyBonus(level), hitPoints, features, knownSpellSlugs };
  }

  // Merkmale über eine oder mehrere Klassen (Multiklassen) hinweg: pro
  // Klasseneintrag werden sowohl die Klassen- als auch die
  // Unterklassen-Merkmale bis zur jeweiligen Klassenstufe gesammelt. Vorher
  // (Einzelklassen-Pfad in deriveLevelSnapshot) landeten Unterklassen-
  // Merkmale nie auf dem Bogen - das wird hier mit erledigt.
  function deriveFeatures(entries, levelChoices) {
    const features = [];
    for (const entry of entries || []) {
      const cls = window.DND_DATA.classes.find((c) => c.slug === entry.classSlug);
      if (!cls) continue;
      for (const [lvl, feats] of Object.entries(cls.featuresByLevel || {})) {
        if (Number(lvl) <= entry.level) features.push(...feats.map(featureName));
      }
      const sub = (cls.subclasses || []).find((s) => s.slug === entry.subclass);
      if (sub) {
        for (const [lvl, feats] of Object.entries(sub.featuresByLevel || {})) {
          if (Number(lvl) <= entry.level) features.push(...feats.map(featureName));
        }
      }
    }
    for (const choice of levelChoices ?? []) {
      const totalLevel = (entries || []).reduce((s, e) => s + e.level, 0);
      if (choice.level <= totalLevel) features.push(choice.detail);
    }
    return features;
  }

  // --- Encounter-Schwierigkeit: Standard-5e-EP-Schwellenwerte + Multiplikator. ---
  const XP_THRESHOLDS = {
    1: { easy: 25, medium: 50, hard: 75, deadly: 100 },
    2: { easy: 50, medium: 100, hard: 150, deadly: 200 },
    3: { easy: 75, medium: 150, hard: 225, deadly: 400 },
    4: { easy: 125, medium: 250, hard: 375, deadly: 500 },
    5: { easy: 250, medium: 500, hard: 750, deadly: 1100 },
    6: { easy: 300, medium: 600, hard: 900, deadly: 1400 },
    7: { easy: 350, medium: 750, hard: 1100, deadly: 1700 },
    8: { easy: 450, medium: 900, hard: 1400, deadly: 2100 },
    9: { easy: 550, medium: 1100, hard: 1600, deadly: 2400 },
    10: { easy: 600, medium: 1200, hard: 1900, deadly: 2800 },
    11: { easy: 800, medium: 1600, hard: 2400, deadly: 3600 },
    12: { easy: 1000, medium: 2000, hard: 3000, deadly: 4500 },
    13: { easy: 1100, medium: 2200, hard: 3400, deadly: 5100 },
    14: { easy: 1250, medium: 2500, hard: 3800, deadly: 5700 },
    15: { easy: 1400, medium: 2800, hard: 4300, deadly: 6400 },
    16: { easy: 1600, medium: 3200, hard: 4800, deadly: 7200 },
    17: { easy: 2000, medium: 3900, hard: 5900, deadly: 8800 },
    18: { easy: 2100, medium: 4200, hard: 6300, deadly: 9500 },
    19: { easy: 2400, medium: 4900, hard: 7300, deadly: 10900 },
    20: { easy: 2800, medium: 5700, hard: 8500, deadly: 12700 },
  };
  function multiplierFor(count) {
    if (count <= 1) return 1;
    if (count === 2) return 1.5;
    if (count <= 6) return 2;
    if (count <= 10) return 2.5;
    if (count <= 14) return 3;
    return 4;
  }
  function calculateEncounterDifficulty(partyLevels, monsterXpValues) {
    const partyThresholds = partyLevels.reduce(
      (acc, level) => {
        const t = XP_THRESHOLDS[Math.max(1, Math.min(20, level))];
        return { easy: acc.easy + t.easy, medium: acc.medium + t.medium, hard: acc.hard + t.hard, deadly: acc.deadly + t.deadly };
      },
      { easy: 0, medium: 0, hard: 0, deadly: 0 }
    );
    const totalXp = monsterXpValues.reduce((a, b) => a + b, 0);
    const multiplier = multiplierFor(monsterXpValues.length);
    const adjustedXp = Math.round(totalXp * multiplier);
    let difficulty = "trivial";
    if (adjustedXp >= partyThresholds.deadly) difficulty = "deadly";
    else if (adjustedXp >= partyThresholds.hard) difficulty = "hard";
    else if (adjustedXp >= partyThresholds.medium) difficulty = "medium";
    else if (adjustedXp >= partyThresholds.easy) difficulty = "easy";
    return { totalXp, adjustedXp, multiplier, partyThresholds, difficulty };
  }

  // --- Zufalls-NPC-Namen (frei erfunden, silbenbasiert) ---
  const SYLLABLES = {
    human: { first: ["Ar", "Bel", "Cor", "Dan", "El", "Fen", "Gar", "Hal", "Ir", "Jor", "Kel", "Lor", "Mar", "Nor", "Os"], last: ["an", "ard", "el", "en", "ic", "in", "on", "or", "us", "wyn"] },
    elf: { first: ["Ael", "Cal", "Eä", "Fael", "Il", "La", "Myr", "Sil", "Thal", "Ver"], last: ["adan", "adriel", "ion", "las", "riel", "wen", "yth"] },
    dwarf: { first: ["Bal", "Dur", "Grim", "Kaz", "Nor", "Tho", "Ur", "Vor", "Brom", "Gim"], last: ["gar", "grim", "in", "li", "nir", "rik", "und"] },
    orc: { first: ["Gor", "Grosh", "Mog", "Rok", "Thak", "Ugra", "Zog", "Krag", "Mur", "Snar"], last: ["ash", "dun", "gul", "nak", "rok", "thok", "uk"] },
  };
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function generateNpcName(ancestry) {
    const s = SYLLABLES[ancestry] ?? SYLLABLES.human;
    return pick(s.first) + pick(s.last);
  }

  // --- Bedingungen (5e-Standardliste) ---
  const CONDITIONS = [
    "Geblendet", "Bezaubert", "Taub", "Erschöpfung", "Verängstigt", "Gepackt",
    "Handlungsunfähig", "Unsichtbar", "Paralysiert", "Versteinert", "Vergiftet",
    "Liegend", "Festgesetzt", "Betäubt", "Bewusstlos",
  ];

  // --- Minimaler, sicherer Markdown-Renderer (nur ** * # -, HTML wird escaped) ---
  function escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function renderInline(text) {
    return text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>");
  }
  function renderMarkdown(source) {
    const lines = escapeHtml(source || "").split(/\r?\n/);
    const html = [];
    let listOpen = false;
    let paragraph = [];
    const flush = () => {
      if (paragraph.length) {
        html.push(`<p>${renderInline(paragraph.join(" "))}</p>`);
        paragraph = [];
      }
    };
    const closeList = () => {
      if (listOpen) {
        html.push("</ul>");
        listOpen = false;
      }
    };
    for (const line of lines) {
      const heading = line.match(/^(#{1,3})\s+(.*)$/);
      const item = line.match(/^[-*]\s+(.*)$/);
      if (heading) {
        flush();
        closeList();
        const level = heading[1].length + 2;
        html.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
      } else if (item) {
        flush();
        if (!listOpen) {
          html.push("<ul>");
          listOpen = true;
        }
        html.push(`<li>${renderInline(item[1])}</li>`);
      } else if (line.trim() === "") {
        flush();
        closeList();
      } else {
        paragraph.push(line);
      }
    }
    flush();
    closeList();
    return html.join("\n");
  }

  // --- Würfeln: kryptografisch fair ---
  function secureRandomInt(max) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % max;
  }
  function rollDie(sides) {
    return secureRandomInt(sides) + 1;
  }

  function rarityLabel(rarity) {
    const map = { common: "Gewöhnlich", uncommon: "Ungewöhnlich", rare: "Selten", "very rare": "Sehr selten", legendary: "Legendär", artifact: "Artefakt" };
    return map[rarity] || rarity;
  }
  function classLabel(slug) {
    const c = window.DND_DATA.classes.find((c) => c.slug === slug);
    return c ? c.name : slug;
  }

  // ------------------------------------------------------------- Suche
  // Eine Suche fuer alle Aufrufer. Vorher lag dieselbe Filterschleife in vier
  // Dateien, jede nur ueber `.name` - wer eine Regel oder einen Zauber am
  // Beschreibungstext suchte, fand nichts.
  //
  // opts.categories  Liste von DND_DATA-Schluesseln; Standard sind alle ausser
  //                  "monsters" (die Nachschlagen-Spalte im Spiel soll keine
  //                  Gegner zeigen, deshalb ist Ausschluss der Standard)
  // opts.extra       zusaetzliche Kategorien als { key: eintraege[] }, damit
  //                  Regeltexte mitgesucht werden koennen, die nicht in
  //                  DND_DATA stehen
  // opts.limit       Hoechstzahl der Treffer (Standard 40)
  // opts.includeHomebrew  false blendet Homebrew aus (Standard true)
  const SEARCH_DEFAULT_CATEGORIES = ["races", "classes", "backgrounds", "spells", "items", "feats"];

  function searchableText(entry) {
    return [entry.description, entry.desc, entry.story, entry.feature,
      Array.isArray(entry.traits) ? entry.traits.join(" ") : "",
      Array.isArray(entry.skillProficiencies) ? entry.skillProficiencies.join(" ") : ""]
      .filter(Boolean).join(" ");
  }

  // Rangfolge: exakter Name (0) vor Namenspraefix (1) vor Name enthaelt (2)
  // vor Treffer nur in der Beschreibung (3). null = kein Treffer.
  function scoreEntry(entry, q) {
    const name = String(entry.name || "").toLowerCase();
    if (name === q) return 0;
    if (name.startsWith(q)) return 1;
    if (name.includes(q)) return 2;
    // Frueher benutzte Namen (siehe js/data-spell-names-de.js): wer den
    // Zauber unter dem alten Namen sucht, soll ihn trotzdem finden - aber
    // erst hinter den echten Namenstreffern.
    const alias = (entry.aliases || []).some((a) => String(a).toLowerCase().includes(q));
    if (alias) return 2.5;
    if (searchableText(entry).toLowerCase().includes(q)) return 3;
    return null;
  }

  function searchEntries(query, opts) {
    const o = opts || {};
    const q = String(query || "").trim().toLowerCase();
    if (!q) return [];
    const limit = o.limit == null ? 40 : o.limit;
    const includeHomebrew = o.includeHomebrew !== false;
    const sets = {};
    for (const key of o.categories || SEARCH_DEFAULT_CATEGORIES) {
      sets[key] = (window.DND_DATA && window.DND_DATA[key]) || [];
    }
    Object.assign(sets, o.extra || {});

    const hits = [];
    for (const [category, entries] of Object.entries(sets)) {
      for (const entry of entries || []) {
        if (!includeHomebrew && entry.isHomebrew) continue;
        const rank = scoreEntry(entry, q);
        if (rank === null) continue;
        hits.push({ category, entry, rank, name: String(entry.name || "") });
      }
    }
    hits.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, "de"));
    return limit > 0 ? hits.slice(0, limit) : hits;
  }

  function downloadJson(filename, data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return {
    proficiencyBonus, abilityMod, deriveLevelSnapshot, deriveFeatures,
    featureName, featureText,
    calculateEncounterDifficulty,
    generateNpcName,
    CONDITIONS,
    renderMarkdown, escapeHtml,
    rollDie, secureRandomInt,
    rarityLabel, classLabel,
    searchEntries,
    downloadJson,
  };
})();
