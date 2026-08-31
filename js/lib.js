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
  // Der schlichte Restwert (buf[0] % max) ist NICHT gleichverteilt: 2^32
  // laesst sich nicht ohne Rest durch 20 teilen, also kaemen die niedrigen
  // Augenzahlen minimal haeufiger. Verworfen wird deshalb alles oberhalb des
  // letzten vollen Vielfachen - im Mittel deutlich weniger als ein zweiter
  // Versuch je Wurf.
  function secureRandomInt(max) {
    const n = Math.max(1, Math.floor(max));
    const grenze = Math.floor(4294967296 / n) * n;
    const buf = new Uint32Array(1);
    let wert;
    do {
      crypto.getRandomValues(buf);
      wert = buf[0];
    } while (wert >= grenze);
    return wert % n;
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

  // Aktionen, Faehigkeiten, legendaere Aktionen und Reaktionen eines Monsters.
  const MONSTER_BLOECKE = ["actions", "specialAbilities", "legendaryActions", "reactions"];
  const monsterBloecke = (entry) => MONSTER_BLOECKE
    .flatMap((feld) => (Array.isArray(entry[feld]) ? entry[feld] : []));

  function searchableText(entry) {
    return [entry.description, entry.desc, entry.story, entry.feature,
      Array.isArray(entry.traits) ? entry.traits.join(" ") : "",
      Array.isArray(entry.skillProficiencies) ? entry.skillProficiencies.join(" ") : "",
      // Der Statblock ist bei Monstern der eigentliche Inhalt - wer den
      // Odem oder eine Faehigkeit sucht, meint die Kreatur, die sie hat.
      monsterBloecke(entry).map((a) => a.description || "").join(" ")]
      .filter(Boolean).join(" ");
  }

  // --- Deutsche Schreibweisen zusammenfuehren -----------------------------
  // Wer "Stroemungstritt" oder "Stromungstritt" tippt, meint
  // "Strömungstritt". Umlaute werden deshalb beidseitig auf denselben
  // Grundbuchstaben gebracht: erst die ausgeschriebene Form (ae -> a), dann
  // der Umlaut selbst (ä -> a). Dass dabei auch echte Vokalfolgen
  // zusammenfallen ("Feuer" -> "fer"), ist unschaedlich, solange es auf
  // beiden Seiten gleich passiert.
  const UMLAUT = [[/ä/g, "a"], [/ö/g, "o"], [/ü/g, "u"], [/ß/g, "ss"]];
  function fold(text) {
    let t = String(text || "").toLowerCase();
    t = t.replace(/ae/g, "a").replace(/oe/g, "o").replace(/ue/g, "u");
    for (const [muster, ersatz] of UMLAUT) t = t.replace(muster, ersatz);
    return t;
  }
  const wordsOf = (text) => fold(text).split(/[^a-z0-9]+/).filter((w) => w.length >= 2);

  // --- Was ein Eintrag ausser Name und Beschreibung noch hergibt ----------
  // Der Anlass: "Strömungstritt" ist ein Merkmal der Moenchs-Unterklasse
  // "Weg des wandernden Flusses". Gesucht wurde bisher nur in Name und
  // Beschreibung - das Merkmal stand nirgends im durchsuchten Text, der
  // Eintrag war ueber seinen Merkmalsnamen also gar nicht auffindbar.
  //
  // Die Liste wird je Eintrag einmal gebaut und im WeakMap behalten: die
  // Suche laeuft bei jedem Tastendruck ueber rund 1.300 Eintraege, und
  // Klassen haben bis zu 20 Stufen mal mehrere Merkmale.
  const KEYWORD_CACHE = new WeakMap();
  const LEER = { eigene: [], geerbte: [] };
  function keywordsOf(entry) {
    if (typeof entry !== "object" || entry === null) return LEER;
    const zwischenspeicher = KEYWORD_CACHE.get(entry);
    if (zwischenspeicher) return zwischenspeicher;

    const eigene = [];
    const geerbte = [];
    const merkmale = (byLevel, ziel) => {
      for (const liste of Object.values(byLevel || {})) {
        for (const f of liste || []) {
          const name = featureName(f);
          if (name) ziel.push(name);
        }
      }
    };
    merkmale(entry.featuresByLevel, eigene);
    for (const t of entry.traits || []) eigene.push(t);
    for (const a of entry.aliases || []) eigene.push(a);
    if (entry.school) eigene.push(entry.school);
    if (entry.category) eigene.push(entry.category);
    for (const p of entry.stats?.properties || []) eigene.push(p);
    for (const a of monsterBloecke(entry)) if (a.name) eigene.push(a.name);

    // Was einer Unterklasse oder einem Untervolk gehoert, zaehlt fuer die
    // Klasse bzw. das Stammvolk nur als geerbt: sucht jemand ein
    // Unterklassenmerkmal, will er die Unterklasse sehen, nicht die Klasse.
    for (const sub of entry.subclasses || []) {
      if (sub.name) geerbte.push(sub.name);
      merkmale(sub.featuresByLevel, geerbte);
    }
    for (const sub of entry.subraces || []) {
      if (sub.name) geerbte.push(sub.name);
      for (const t of sub.traits || []) geerbte.push(t);
    }

    const saubern = (arr) => [...new Set(arr.filter(Boolean).map(String))];
    const fertig = { eigene: saubern(eigene), geerbte: saubern(geerbte) };
    KEYWORD_CACHE.set(entry, fertig);
    return fertig;
  }

  // --- Aehnliche Woerter --------------------------------------------------
  // Deutsche Komposita verzeihen keine Tippfehler: "Strömungsschritt" und
  // "Strömungstritt" haben eine Editierdistanz von 3, sind aber offensichtlich
  // dasselbe gemeinte Wort. Der gemeinsame Wortanfang ist hier das
  // verlaesslichere Merkmal als die Distanz.
  const PREFIX_MIN = 6;
  // 0 = passt gar nicht, 1 = gleich. Der Wert entscheidet spaeter die
  // Reihenfolge: "Strömungstritt" steht naeher an "Strömungsschritt" als
  // "Sog der Strömung", und genau so sollen die Treffer auch stehen.
  function aehnlichkeit(a, b) {
    if (a === b) return 1;
    const laenger = Math.max(a.length, b.length);
    const kuerzer = Math.min(a.length, b.length);
    if (b.startsWith(a) || a.startsWith(b)) return kuerzer / laenger;
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    if (i >= PREFIX_MIN && i >= kuerzer / 2) return i / laenger;
    const d = editDistanceBis2(a, b);
    if (d <= 2 && kuerzer >= 5) return (laenger - d) / laenger;
    return 0;
  }

  // Levenshtein mit Abbruch bei 3 - mehr muss nicht ausgerechnet werden,
  // weil alles darueber ohnehin nicht mehr als Treffer zaehlt.
  function editDistanceBis2(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3;
    let vorher = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const jetzt = [i];
      let kleinste = i;
      for (let j = 1; j <= b.length; j++) {
        const kosten = a[i - 1] === b[j - 1] ? 0 : 1;
        jetzt[j] = Math.min(vorher[j] + 1, jetzt[j - 1] + 1, vorher[j - 1] + kosten);
        if (jetzt[j] < kleinste) kleinste = jetzt[j];
      }
      if (kleinste > 2) return 3;
      vorher = jetzt;
    }
    return vorher[b.length];
  }

  // Rangfolge, kleiner ist besser:
  //   0  Name stimmt genau
  //   1  Name beginnt so
  //   2  Name enthaelt es
  //   2.5 frueherer Name (siehe js/data-spell-names-de.js)
  //   3  ein Merkmal, Untervolk oder eine Unterklasse heisst so
  //   4  es steht irgendwo im Beschreibungstext
  //   5  aehnlich geschrieben - Tippfehler oder halb erinnertes Wort
  // null = kein Treffer. `warum` sagt, ueber welchen Begriff es gefunden
  // wurde, wenn der nicht der Name selbst ist.
  function scoreEntry(entry, q) {
    const name = String(entry.name || "").toLowerCase();
    if (name === q) return { rank: 0 };
    if (name.startsWith(q)) return { rank: 1 };
    if (name.includes(q)) return { rank: 2 };
    const alias = (entry.aliases || []).find((a) => String(a).toLowerCase().includes(q));
    if (alias) return { rank: 2.5, warum: `früher „${alias}“` };

    const { eigene, geerbte } = keywordsOf(entry);
    const eigenesWort = eigene.find((k) => k.toLowerCase().includes(q));
    if (eigenesWort) return { rank: 3, warum: eigenesWort };
    const geerbtesWort = geerbte.find((k) => k.toLowerCase().includes(q));
    if (geerbtesWort) return { rank: 3.5, warum: geerbtesWort };

    if (searchableText(entry).toLowerCase().includes(q)) return { rank: 4 };

    // Erst wenn nichts woertlich passt, wird nachsichtig verglichen - und
    // nur mit Namen und Stichworten, nicht mit ganzen Beschreibungsabsaetzen.
    // Der Rang liegt zwischen 5 und 6, je naeher dran, desto kleiner.
    const gesucht = wordsOf(q);
    if (!gesucht.length || q.length < 4) return null;
    const bewerte = (text) => {
      const worte = wordsOf(text);
      if (!worte.length) return 0;
      let summe = 0;
      for (const w of gesucht) {
        let beste = 0;
        for (const n of worte) beste = Math.max(beste, aehnlichkeit(w, n));
        if (!beste) return 0;              // ein Wort passt gar nicht -> kein Treffer
        summe += beste;
      }
      return summe / gesucht.length;
    };

    let beste = { rank: null };
    const pruefe = (text, aufschlag, warum) => {
      const mass = bewerte(text);
      if (!mass) return;
      const rank = 5 + aufschlag + (1 - mass);
      if (beste.rank === null || rank < beste.rank) beste = { rank, warum };
    };
    pruefe(name, 0, "");
    for (const k of eigene) pruefe(k, 0, k);
    // Geerbtes bekommt denselben Aufschlag wie oben, damit die Unterklasse
    // vor ihrer Klasse steht.
    for (const k of geerbte) pruefe(k, 0.5, k);
    return beste.rank === null ? null : beste;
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
        const treffer = scoreEntry(entry, q);
        if (!treffer) continue;
        hits.push({ category, entry, rank: treffer.rank, warum: treffer.warum || "",
          name: String(entry.name || "") });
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
