// SRD-Regeltabellen (OGL/CC-BY-4.0), die js/data.js nicht mitbringt:
// Fertigkeits-/Attributzuordnung, Klassen-Übungen, Startausrüstung,
// Zauberplätze, Punktekauf. Deutsche Bezeichnungen entsprechen den
// Beschriftungen des Charakterbogens; `pdf` ist der AcroForm-Feldname.
window.DND_RULES = (function () {
  const ABILITIES = [
    { key: "strength", abk: "STR", de: "Stärke" },
    { key: "dexterity", abk: "DEX", de: "Geschicklichkeit" },
    { key: "constitution", abk: "CON", de: "Konstitution" },
    { key: "intelligence", abk: "INT", de: "Intelligenz" },
    { key: "wisdom", abk: "WIS", de: "Weisheit" },
    { key: "charisma", abk: "CHA", de: "Charisma" },
  ];

  // `aliases` fängt die uneinheitliche Benennung in data.js ab
  // (Hintergründe sagen "Ideengeschichte", Monster "Nachforschung").
  const SKILLS = [
    { key: "athletics", de: "Athletik", pdf: "ATHLETICS", ability: "strength", aliases: [] },
    { key: "acrobatics", de: "Akrobatik", pdf: "ACROBATICS", ability: "dexterity", aliases: [] },
    { key: "sleightOfHand", de: "Fingerfertigkeit", pdf: "SLEIGHT OF HAND", ability: "dexterity", aliases: ["Fingerfertigkeit"] },
    { key: "stealth", de: "Heimlichkeit", pdf: "STEALTH", ability: "dexterity", aliases: ["Verstohlenheit"] },
    { key: "arcana", de: "Arkane Kunde", pdf: "ARCANA", ability: "intelligence", aliases: ["Arkanes Wissen", "Arkane Kunde"] },
    { key: "history", de: "Geschichte", pdf: "HISTORY", ability: "intelligence", aliases: [] },
    { key: "investigation", de: "Nachforschungen", pdf: "INVESTIGATION", ability: "intelligence", aliases: ["Nachforschung", "Ideengeschichte", "Untersuchung"] },
    { key: "nature", de: "Naturkunde", pdf: "NATURE", ability: "intelligence", aliases: ["Natur"] },
    { key: "religion", de: "Religion", pdf: "RELIGION", ability: "intelligence", aliases: [] },
    { key: "animalHandling", de: "Mit Tieren umgehen", pdf: "ANIMAL HANDLING", ability: "wisdom", aliases: ["Tierumgang", "Umgang mit Tieren"] },
    { key: "insight", de: "Motiv erkennen", pdf: "INSIGHT", ability: "wisdom", aliases: ["Einsicht", "Motiverkennung"] },
    { key: "medicine", de: "Heilkunde", pdf: "MEDICINE", ability: "wisdom", aliases: ["Medizin"] },
    { key: "perception", de: "Wahrnehmung", pdf: "PERCEPTION", ability: "wisdom", aliases: [] },
    { key: "survival", de: "Überlebenskunst", pdf: "SURVIVAL", ability: "wisdom", aliases: ["Überleben"] },
    { key: "deception", de: "Täuschen", pdf: "DECEPTION", ability: "charisma", aliases: ["Täuschung"] },
    { key: "intimidation", de: "Einschüchtern", pdf: "INTIMIDATE", ability: "charisma", aliases: ["Einschüchterung"] },
    { key: "performance", de: "Auftreten", pdf: "PERFORMANCE", ability: "charisma", aliases: ["Darbietung"] },
    { key: "persuasion", de: "Überzeugen", pdf: "PERSUASION", ability: "charisma", aliases: ["Überzeugung"] },
  ];

  // Normalisiert einen beliebigen deutschen Fertigkeitsnamen auf einen key.
  function skillByName(name) {
    if (!name) return null;
    const n = String(name).trim().toLowerCase();
    return SKILLS.find((s) => s.de.toLowerCase() === n || s.key.toLowerCase() === n || s.aliases.some((a) => a.toLowerCase() === n)) || null;
  }

  const LANGUAGES = [
    "Gemeinsprache", "Zwergisch", "Elfisch", "Riesisch", "Gnomisch", "Goblinisch",
    "Halblingisch", "Orkisch", "Abyssisch", "Himmlisch", "Drakonisch", "Tiefensprache",
    "Infernalisch", "Primordial", "Sylvanisch", "Unterreich",
  ];

  // Reihenfolge ist bewusst zeilenweise gut -> neutral -> boese und
  // spaltenweise rechtschaffen -> neutral -> chaotisch: so ergibt sich im
  // Assistenten das vertraute 3x3-Raster.
  const ALIGNMENTS = [
    "Rechtschaffen Gut", "Neutral Gut", "Chaotisch Gut",
    "Rechtschaffen Neutral", "Neutral", "Chaotisch Neutral",
    "Rechtschaffen Böse", "Neutral Böse", "Chaotisch Böse",
  ];

  // Ein Satz je Gesinnung - genug, um sich bei der Auswahl zu entscheiden,
  // ohne das Regelwerk aufzuschlagen.
  const ALIGNMENT_INFO = {
    "Rechtschaffen Gut": "Tut das Richtige, wie Gesetz und Gemeinschaft es erwarten – verlässlich, ehrenhaft, bereit zu eigenen Opfern.",
    "Neutral Gut": "Hilft, wo Hilfe nötig ist, und richtet sich dabei weder nach Vorschriften noch gegen sie.",
    "Chaotisch Gut": "Folgt dem eigenen Gewissen und stellt sich Regeln entgegen, wenn sie Menschen im Weg stehen.",
    "Rechtschaffen Neutral": "Handelt nach Gesetz, Tradition oder einem persönlichen Kodex – Ordnung zählt mehr als Gut und Böse.",
    "Neutral": "Hält sich aus moralischen Grundsatzfragen heraus und tut, was die Lage gerade verlangt.",
    "Chaotisch Neutral": "Folgt den eigenen Launen und stellt die persönliche Freiheit über alles andere.",
    "Rechtschaffen Böse": "Nimmt sich rücksichtslos, was es will – aber innerhalb von Ordnung, Tradition oder eigenem Kodex.",
    "Neutral Böse": "Nimmt sich, was es will, ohne Mitgefühl und ohne sich an Regeln gebunden zu fühlen.",
    "Chaotisch Böse": "Handelt aus Gier, Hass oder Blutdurst, gewalttätig und ohne jede Berechenbarkeit.",
  };

  // --- Sprachen: was ein Charakter tatsaechlich beherrscht ----------------
  // js/data.js bringt zu Voelkern und Hintergruenden KEINE Sprachangaben mit
  // (nachgeprueft: 0 von 38 Voelkern, 0 von 28 Hintergruenden). Ohne diese
  // Tabelle liesse sich "was darf ich waehlen" gar nicht bestimmen - der
  // Assistent liess deshalb bisher sechs beliebige Sprachen zu.
  //
  // `fixed` sind die vom Volk gesetzten Sprachen, `choices` die Zahl der
  // freien Zusatzsprachen (SRD: nur Mensch und Halbelf bringen eine mit).
  // Alter, Koerpergroesse und Gewicht je Volk.
  //
  // Die Datensaetze in js/data.js fuehren dazu nichts (nur `size` als Wort),
  // deshalb hier eine eigene Tabelle. Die Werte folgen den Angaben des SRD zu
  // Reife, Lebenserwartung und Statur - das sind nackte Zahlen, keine
  // uebernommene Prosa. `typ` ist der uebliche Mittelwert, `min`/`max` die
  // Spanne, in der sich Angehoerige des Volks ueblicherweise bewegen; sie sind
  // ein Anhaltspunkt, keine Vorschrift - die Felder bleiben frei beschreibbar.
  const RACE_PHYSIQUE = {
    "human":              { age: [16, 30, 90],    height: [1.55, 1.75, 1.95], weight: [55, 75, 100] },
    "half-elf":           { age: [20, 40, 180],   height: [1.55, 1.75, 1.90], weight: [50, 70, 90] },
    "elf-high":           { age: [100, 200, 750], height: [1.55, 1.75, 1.90], weight: [45, 60, 80] },
    "elf-wood":           { age: [100, 200, 750], height: [1.55, 1.75, 1.90], weight: [45, 62, 80] },
    "elf-drow":           { age: [100, 200, 750], height: [1.45, 1.65, 1.80], weight: [40, 55, 72] },
    "elf-shadar-kai":     { age: [100, 200, 750], height: [1.55, 1.75, 1.90], weight: [45, 60, 80] },
    "dwarf-hill":         { age: [50, 150, 350],  height: [1.20, 1.35, 1.50], weight: [55, 70, 90] },
    "dwarf-mountain":     { age: [50, 150, 350],  height: [1.25, 1.40, 1.55], weight: [60, 80, 100] },
    "halfling-lightfoot": { age: [20, 45, 150],   height: [0.85, 0.92, 1.00], weight: [15, 18, 22] },
    "halfling-stout":     { age: [20, 45, 150],   height: [0.85, 0.94, 1.00], weight: [17, 21, 26] },
    "gnome-rock":         { age: [40, 120, 500],  height: [0.90, 1.00, 1.10], weight: [16, 19, 23] },
    "gnome-forest":       { age: [40, 120, 500],  height: [0.88, 0.98, 1.08], weight: [15, 18, 22] },
    "half-orc":           { age: [14, 25, 75],    height: [1.75, 1.90, 2.05], weight: [80, 105, 130] },
    "dragonborn":         { age: [15, 30, 80],    height: [1.80, 1.90, 2.05], weight: [110, 135, 170] },
    "tiefling":           { age: [18, 32, 100],   height: [1.55, 1.75, 1.95], weight: [55, 75, 100] },
  };

  // Fuer Voelker ohne eigenen Eintrag (alle Homebrew-Voelker) bleibt die
  // Groessenklasse aus dem Datensatz als grober Anhaltspunkt. Ehrlicher als
  // gar keine Angabe und ehrlicher, als eine erfundene Zeile so aussehen zu
  // lassen, als stuende sie in den Regeln - `source` sagt, woher es kommt.
  const SIZE_PHYSIQUE = {
    "Winzig":     { age: [12, 30, 80],   height: [0.55, 0.70, 0.90], weight: [7, 11, 16] },
    "Klein":      { age: [20, 50, 200],  height: [0.85, 1.00, 1.20], weight: [15, 22, 32] },
    "Mittelgroß": { age: [16, 35, 120],  height: [1.50, 1.72, 1.95], weight: [50, 72, 105] },
    "Groß":       { age: [16, 35, 120],  height: [1.90, 2.15, 2.45], weight: [120, 175, 250] },
  };

  function physiqueFor(raceSlug) {
    const exact = RACE_PHYSIQUE[raceSlug];
    if (exact) return { ...exact, source: "race" };
    const race = (window.DND_DATA?.races || []).find((r) => r.slug === raceSlug);
    const bySize = SIZE_PHYSIQUE[race?.size || "Mittelgroß"] || SIZE_PHYSIQUE["Mittelgroß"];
    return { ...bySize, source: "size" };
  }

  const RACE_LANGUAGES = {
    "human": { fixed: ["Gemeinsprache"], choices: 1 },
    "human-variant": { fixed: ["Gemeinsprache"], choices: 1 },
    "half-elf": { fixed: ["Gemeinsprache", "Elfisch"], choices: 1 },
    "dwarf-hill": { fixed: ["Gemeinsprache", "Zwergisch"], choices: 0 },
    "dwarf-mountain": { fixed: ["Gemeinsprache", "Zwergisch"], choices: 0 },
    "elf-high": { fixed: ["Gemeinsprache", "Elfisch"], choices: 1 },
    "elf-wood": { fixed: ["Gemeinsprache", "Elfisch"], choices: 0 },
    "elf-drow": { fixed: ["Gemeinsprache", "Elfisch"], choices: 0 },
    "elf-shadar-kai": { fixed: ["Gemeinsprache", "Elfisch"], choices: 0 },
    "halfling-lightfoot": { fixed: ["Gemeinsprache", "Halblingisch"], choices: 0 },
    "halfling-stout": { fixed: ["Gemeinsprache", "Halblingisch"], choices: 0 },
    "gnome-rock": { fixed: ["Gemeinsprache", "Gnomisch"], choices: 0 },
    "gnome-forest": { fixed: ["Gemeinsprache", "Gnomisch"], choices: 0 },
    "half-orc": { fixed: ["Gemeinsprache", "Orkisch"], choices: 0 },
    "dragonborn": { fixed: ["Gemeinsprache", "Drakonisch"], choices: 0 },
    "tiefling": { fixed: ["Gemeinsprache", "Infernalisch"], choices: 0 },
  };
  // Homebrew-Voelker (26 Stueck) stehen nicht in der Tabelle. Statt sie
  // sprachlos zu lassen: Gemeinsprache plus eine freie Wahl - die uebliche
  // Ausstattung, wenn nichts anderes festgelegt ist.
  const RACE_LANGUAGE_FALLBACK = { fixed: ["Gemeinsprache"], choices: 1 };

  // Volksmerkmale, die keine Prosa, sondern Zahlen sind. Sie standen bisher
  // nur als Merkmalstext am Volk und wirkten deshalb nirgends: ein Halbelf
  // bekam seine beiden freien +1 nie, ein Huegelzwerg seine zusaetzlichen
  // Trefferpunkte nicht.
  //
  // RACE_ABILITY_CHOICES: wie viele Attribute das Volk frei um wie viel
  // steigert. Die im Volk bereits fest vergebenen Attribute sind ausgenommen
  // (SRD-Halbelf: "zwei ANDERE Attribute nach Wahl").
  //
  // Der Mensch (Variante) hat gar keine festen Boni - dort sind beide +1 frei,
  // und `fest` bleibt leer.
  const RACE_ABILITY_CHOICES = {
    "half-elf": { count: 2, amount: 1 },
    "human-variant": { count: 2, amount: 1 },
  };
  // Zusaetzliche frei waehlbare Fertigkeitsuebungen aus dem Volk.
  const RACE_SKILL_CHOICES = { "half-elf": 2, "human-variant": 1 };
  // Voelker, die schon auf Stufe 1 ein Talent mitbringen. Der Slot heisst
  // nicht "Klasse:Stufe" wie die Steigerungsslots, sondern traegt den
  // Vorsatz "race:" - er haengt am Volk, nicht an einer Klassenstufe, und
  // bleibt deshalb auch bestehen, wenn die Stufe sinkt.
  const RACE_FEAT_SLOT = { "human-variant": "race:human-variant" };
  // Trefferpunkte je Charakterstufe obendrauf (Zwergenzaehigkeit).
  const RACE_HP_PER_LEVEL = { "dwarf-hill": 1 };
  // Waffen- und Ruestungsuebungen aus dem Volk (Elfen-Waffentraining,
  // Zwergische Kampfausbildung, Zwergische Ruestungsuebung des Bergzwergs,
  // Drow-Waffentraining). Sie standen nur als Merkmalstext im Bestand; der
  // Bogen kannte nur die Uebungen der Klassen. Ein Hochelf-Magier hatte mit
  // dem Langbogen deshalb keinen Uebungsbonus und den Vermerk "nicht geuebt".
  // Die Namen sind die der Waffen im Bestand - so prueft sie weaponProficient().
  const ZWERGENWAFFEN = ["Streitaxt", "Wurfaxt", "Leichter Hammer", "Kriegshammer"];
  const ELFENWAFFEN = ["Langschwert", "Kurzschwert", "Kurzbogen", "Langbogen"];
  const RACE_PROFS = {
    "dwarf-hill": { weapons: ZWERGENWAFFEN },
    "dwarf-mountain": { weapons: ZWERGENWAFFEN, armor: ["light", "medium"] },
    "elf-high": { weapons: ELFENWAFFEN },
    "elf-wood": { weapons: ELFENWAFFEN },
    "elf-drow": { weapons: ["Rapier", "Kurzschwert", "Handarmbrust"] },
  };
  function raceProficiencies(raceSlug) {
    const p = RACE_PROFS[raceSlug] || {};
    return { weapons: [...(p.weapons || [])], armor: [...(p.armor || [])] };
  }
  // Und je KLASSENstufe der Unterklasse: Drachenzaehigkeit der
  // Drachenbluetigen Blutlinie hebt das Trefferpunktemaximum um 1 je
  // Zaubererstufe. Das stand bisher nur im Merkmalstext - gerechnet wurde es
  // nirgends, ein drachenbluetiger Zauberer stand also um seine ganze
  // Zaubererstufe zu niedrig da. Die Rueckseite des Merkmals, die
  // Ruestungsklasse 13 + GE, rechnet armorClass() schon.
  const SUBCLASS_HP_PER_LEVEL = { "draconic-bloodline": 1 };

  function raceAbilityChoiceFor(raceSlug) { return RACE_ABILITY_CHOICES[raceSlug] || null; }
  function raceSkillChoicesFor(raceSlug) { return RACE_SKILL_CHOICES[raceSlug] || 0; }
  // Der Talent-Slot des Volkes, oder null. Der Schluessel haengt am Volk:
  // wechselt jemand das Volk, passt der alte Schluessel nicht mehr und die
  // Wahl faellt beim Lesen heraus - genau wie eine Steigerung, deren Stufe
  // nicht mehr erreicht ist.
  function raceFeatSlotFor(raceSlug) { return RACE_FEAT_SLOT[raceSlug] || null; }
  function raceHpPerLevel(raceSlug) { return RACE_HP_PER_LEVEL[raceSlug] || 0; }
  function subclassHpPerLevel(subclassSlug) { return SUBCLASS_HP_PER_LEVEL[subclassSlug] || 0; }

  // --- Trefferpunkte an EINER Stelle --------------------------------------
  //
  // Neben Trefferwuerfel und Konstitution gibt es drei Quellen, und sie
  // haengen an verschiedenen Bezugsgroessen:
  //
  //   Talent "Robust"     +2 je CHARAKTERstufe
  //   Zwergenzaehigkeit   +1 je CHARAKTERstufe (Huegelzwerg)
  //   Drachenzaehigkeit   +1 je KLASSENstufe der Unterklasse
  //
  // Gerechnet wurde das an drei Stellen getrennt - und die liefen
  // auseinander: der Bogen zaehlte Talent und Volk, die Charakterseite nur
  // das Talent, die Drachenzaehigkeit keiner. Ein Huegelzwerg-Kaempfer auf
  // Stufe 5 hatte damit 49 Trefferpunkte im PDF und 44 in der Ansicht.
  // Deshalb steht die Rechnung jetzt hier, und die Aufrufer rufen nur noch.
  function extraHpFor(character, entries) {
    const liste = entries || classEntries(character);
    const stufen = liste.reduce((s, e) => s + e.level, 0);
    let n = 0;
    n += featHpPerLevel(character?.featChoices, slotKeysFor(liste, character?.race)) * stufen;
    n += raceHpPerLevel(character?.race) * stufen;
    // Die Unterklasse zaehlt mit IHRER Stufe, nicht mit der Gesamtstufe: ein
    // Zauberer 5 / Kaempfer 5 bekommt fuenf Punkte, nicht zehn.
    for (const e of liste) n += subclassHpPerLevel(e.subclass) * e.level;
    // Angelegte Gegenstaende mit TP je Stufe (Berserkeraxt: +1 je Stufe,
    // solange man auf sie eingestimmt ist). Die App fuehrt die Einstimmung
    // nicht als eigenen Schalter - "angelegt" steht dafuer.
    for (const entry of character?.inventory || []) {
      if (!entry?.equipped) continue;
      n += (Number(resolveItem(entry.itemSlug)?.stats?.hpPerLevel) || 0) * stufen;
    }
    return n;
  }
  function maxHpFor(character, entries, conMod) {
    const liste = entries || classEntries(character);
    return hitPointsFor(liste, conMod) + extraHpFor(character, liste);
  }

  // Feste Volksboni plus die frei gewaehlten. `chosen` ist eine Liste von
  // Attributsschluesseln; Doppelte, bereits fest vergebene und ueberzaehlige
  // Eintraege werden stillschweigend verworfen, damit ein manipulierter
  // Datensatz keine Fantasiewerte erzeugt.
  function raceAbilityTotals(race, chosen) {
    const out = { ...(race?.abilityBonuses || {}) };
    const spec = raceAbilityChoiceFor(race?.slug);
    if (!spec) return out;
    const fest = new Set(Object.keys(race?.abilityBonuses || {}));
    const gesehen = new Set();
    for (const key of chosen || []) {
      if (!key || fest.has(key) || gesehen.has(key)) continue;
      if (gesehen.size >= spec.count) break;
      gesehen.add(key);
      out[key] = (out[key] || 0) + spec.amount;
    }
    return out;
  }

  // Hintergruende, die im SRD zusaetzliche Sprachen gewaehren.
  const BACKGROUND_LANGUAGE_CHOICES = {
    "acolyte": 2, "sage": 2, "noble": 1, "guild-artisan": 1, "hermit": 1, "outlander": 1,
  };

  // Was darf dieser Charakter an Sprachen? Liefert die festen Sprachen und
  // die Zahl der frei waehlbaren, aufgeschluesselt nach Herkunft.
  function languageAllowance(raceSlug, backgroundSlug) {
    const race = RACE_LANGUAGES[raceSlug] || RACE_LANGUAGE_FALLBACK;
    const fromBackground = BACKGROUND_LANGUAGE_CHOICES[backgroundSlug] || 0;
    return {
      fixed: [...race.fixed],
      fromRace: race.choices,
      fromBackground,
      choices: race.choices + fromBackground,
    };
  }

  const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];
  const POINT_BUY_COSTS = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
  const POINT_BUY_BUDGET = 27;

  // Zauberplätze pro Zauberer-Typ und Charakterstufe (SRD).
  const FULL = [
    [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2],
    [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1],
    [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
    [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1],
    [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
  ];
  const HALF = [
    [], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2],
    [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 2],
    [4, 3, 3, 3, 1], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2],
  ];
  const THIRD = [
    [], [], [2], [3], [3], [3], [4, 2], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3],
    [4, 3, 2], [4, 3, 2], [4, 3, 2], [4, 3, 3], [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1],
  ];
  // Hexenmeister: eigener Pakt-Magie-Fortschritt (Plätze/höchster Grad).
  const WARLOCK = [
    [1, 1], [2, 1], [2, 2], [2, 2], [2, 3], [2, 3], [2, 4], [2, 4], [2, 5], [2, 5],
    [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [4, 5], [4, 5], [4, 5], [4, 5],
  ];
  // Artifizier (Tasha): Halbzauberer, aber schon ab Stufe 1 mit Plätzen.
  const ARTIFICER = [
    [2], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2],
    [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 2],
    [4, 3, 3, 3, 1], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2],
  ];
  const SPELL_SLOTS = { full: FULL, half: HALF, third: THIRD, warlock: WARLOCK, artificer: ARTIFICER };

  // Zaubertricks pro Stufe (Index = Stufe-1) für die Vollzauberer-Klassen.
  const CANTRIPS = {
    bard: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    cleric: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    druid: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    sorcerer: [4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6],
    warlock: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    artificer: [2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4],
    wizard: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
  };

  // "Bekannte" Zauber für Klassen mit fester Liste (Barde/Zauberer/Hexenmeister/
  // Waldläufer). Kleriker/Druide/Paladin bereiten stattdessen vor, Magier lernt
  // ins Zauberbuch – das wird über `prepares` gesteuert.
  const SPELLS_KNOWN = {
    bard: [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
    sorcerer: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15],
    warlock: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
    ranger: [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
  };

  const SIMPLE_WEAPONS = "Einfache Waffen";
  const MARTIAL_WEAPONS = "Kriegswaffen";

  // Pro SRD-Kernklasse: Übungen, Fertigkeitsauswahl, Startausrüstung,
  // Unterklassen-Stufe und Zauberwirken.
  const CLASS_RULES = {
    barbarian: {
      savingThrows: ["strength", "constitution"],
      armor: ["light", "medium", "shield"],
      weapons: [SIMPLE_WEAPONS, MARTIAL_WEAPONS], tools: [],
      skillChoices: { count: 2, from: ["animalHandling", "athletics", "intimidation", "nature", "perception", "survival"] },
      equipment: ["Streitaxt", "Zwei Handäxte", "Vier Speere", "Abenteurerpaket"],
      startingItems: [['srd-weapon-battleaxe',1,true],['srd-weapon-handaxe',2,false],['srd-weapon-javelin',4,false]],
      subclassLevel: 3, caster: null,
    },
    bard: {
      savingThrows: ["dexterity", "charisma"],
      armor: ["light"], weapons: [SIMPLE_WEAPONS, "Handarmbrust", "Langschwert", "Rapier", "Kurzschwert"],
      tools: ["Drei Musikinstrumente nach Wahl"],
      skillChoices: { count: 3, from: SKILLS.map((s) => s.key) },
      equipment: ["Rapier", "Diplomatenpaket", "Lederrüstung", "Dolch", "Musikinstrument"],
      startingItems: [['srd-weapon-rapier',1,true],['srd-armor-leather-armor',1,true],['srd-weapon-dagger',1,false]],
      subclassLevel: 3, caster: { type: "full", ability: "charisma", prepares: false },
    },
    cleric: {
      savingThrows: ["wisdom", "charisma"],
      armor: ["light", "medium", "shield"], weapons: [SIMPLE_WEAPONS], tools: [],
      skillChoices: { count: 2, from: ["history", "insight", "medicine", "persuasion", "religion"] },
      equipment: ["Streitkolben", "Schuppenpanzer", "Schild", "Leichte Armbrust und 20 Bolzen", "Priesterpaket", "Heiliges Symbol"],
      startingItems: [['srd-weapon-mace',1,true],['srd-armor-scale-mail',1,true],['srd-armor-shield',1,true],['holy-symbol',1,false]],
      subclassLevel: 1, caster: { type: "full", ability: "wisdom", prepares: true },
    },
    druid: {
      savingThrows: ["intelligence", "wisdom"],
      armor: ["light", "medium", "shield"],
      // Die Namen muessen die der Gegenstaende sein, sonst findet die
      // Uebungspruefung die Waffe nicht wieder (frueher stand hier "Keule",
      // der Gegenstand heisst "Knüppel").
      weapons: ["Knüppel", "Dolch", "Wurfpfeil", "Wurfspieß", "Streitkolben", "Kampfstab", "Krummsäbel", "Sichel", "Speer", "Schleuder"],
      tools: ["Kräuterkundeausrüstung"],
      skillChoices: { count: 2, from: ["arcana", "animalHandling", "insight", "medicine", "nature", "perception", "religion", "survival"] },
      equipment: ["Holzschild", "Krummsäbel", "Lederrüstung", "Entdeckerpaket", "Druidischer Fokus"],
      startingItems: [['srd-weapon-scimitar',1,true],['srd-armor-leather-armor',1,true],['srd-armor-shield',1,true]],
      subclassLevel: 2, caster: { type: "full", ability: "wisdom", prepares: true },
    },
    fighter: {
      savingThrows: ["strength", "constitution"],
      armor: ["light", "medium", "heavy", "shield"], weapons: [SIMPLE_WEAPONS, MARTIAL_WEAPONS], tools: [],
      skillChoices: { count: 2, from: ["acrobatics", "animalHandling", "athletics", "history", "insight", "intimidation", "perception", "survival"] },
      equipment: ["Kettenpanzer", "Kriegswaffe und Schild", "Leichte Armbrust und 20 Bolzen", "Abenteurerpaket"],
      startingItems: [['srd-armor-chain-mail',1,true],['srd-weapon-longsword',1,true],['srd-armor-shield',1,true],['srd-weapon-light-crossbow',1,false]],
      subclassLevel: 3, caster: null,
    },
    monk: {
      savingThrows: ["strength", "dexterity"],
      armor: [], weapons: [SIMPLE_WEAPONS, "Kurzschwert"],
      tools: ["Ein Handwerkszeug oder Musikinstrument nach Wahl"],
      skillChoices: { count: 2, from: ["acrobatics", "athletics", "history", "insight", "religion", "stealth"] },
      equipment: ["Kurzschwert", "Abenteurerpaket", "10 Wurfpfeile"],
      startingItems: [['srd-weapon-shortsword',1,true],['srd-weapon-dart',10,false]],
      subclassLevel: 3, caster: null,
    },
    paladin: {
      savingThrows: ["wisdom", "charisma"],
      armor: ["light", "medium", "heavy", "shield"], weapons: [SIMPLE_WEAPONS, MARTIAL_WEAPONS], tools: [],
      skillChoices: { count: 2, from: ["athletics", "insight", "intimidation", "medicine", "persuasion", "religion"] },
      equipment: ["Kriegswaffe und Schild", "Fünf Wurfspieße", "Priesterpaket", "Kettenpanzer", "Heiliges Symbol"],
      startingItems: [['srd-armor-chain-mail',1,true],['srd-weapon-longsword',1,true],['srd-armor-shield',1,true],['srd-weapon-javelin',5,false],['holy-symbol',1,false]],
      subclassLevel: 3, caster: { type: "half", ability: "charisma", prepares: true },
    },
    ranger: {
      savingThrows: ["strength", "dexterity"],
      armor: ["light", "medium", "shield"], weapons: [SIMPLE_WEAPONS, MARTIAL_WEAPONS], tools: [],
      skillChoices: { count: 3, from: ["animalHandling", "athletics", "insight", "investigation", "nature", "perception", "stealth", "survival"] },
      equipment: ["Schuppenpanzer", "Zwei Kurzschwerter", "Entdeckerpaket", "Langbogen und 20 Pfeile"],
      startingItems: [['srd-armor-scale-mail',1,true],['srd-weapon-shortsword',2,true],['srd-weapon-longbow',1,false]],
      subclassLevel: 3, caster: { type: "half", ability: "wisdom", prepares: false },
    },
    rogue: {
      savingThrows: ["dexterity", "intelligence"],
      armor: ["light"], weapons: [SIMPLE_WEAPONS, "Handarmbrust", "Langschwert", "Rapier", "Kurzschwert"],
      tools: ["Diebeswerkzeug"],
      skillChoices: { count: 4, from: ["acrobatics", "athletics", "deception", "insight", "intimidation", "investigation", "perception", "performance", "persuasion", "sleightOfHand", "stealth"] },
      equipment: ["Rapier", "Kurzbogen und 20 Pfeile", "Einbrecherpaket", "Lederrüstung", "Zwei Dolche", "Diebeswerkzeug"],
      startingItems: [['srd-weapon-rapier',1,true],['srd-armor-leather-armor',1,true],['srd-weapon-shortbow',1,false],['srd-weapon-dagger',2,false]],
      subclassLevel: 3, caster: null,
    },
    sorcerer: {
      savingThrows: ["constitution", "charisma"],
      armor: [], weapons: ["Dolch", "Wurfpfeil", "Schleuder", "Kampfstab", "Leichte Armbrust"], tools: [],
      skillChoices: { count: 2, from: ["arcana", "deception", "insight", "intimidation", "persuasion", "religion"] },
      equipment: ["Leichte Armbrust und 20 Bolzen", "Komponentenbeutel", "Entdeckerpaket", "Zwei Dolche"],
      startingItems: [['srd-weapon-light-crossbow',1,false],['srd-weapon-dagger',2,true]],
      subclassLevel: 1, caster: { type: "full", ability: "charisma", prepares: false },
    },
    artificer: {
      savingThrows: ["constitution", "intelligence"],
      armor: ["light", "medium", "shield"], weapons: [SIMPLE_WEAPONS], tools: ["Diebeswerkzeug", "Handwerkszeug"],
      skillChoices: { count: 2, from: ["arcana", "history", "investigation", "medicine", "nature", "perception", "sleightOfHand"] },
      equipment: ["Zwei einfache Waffen", "Leichte Armbrust und 20 Bolzen", "Beschlagene Lederrüstung oder Schuppenpanzer", "Diebeswerkzeug", "Dungeon-Ausrüstung"],
      startingItems: [['srd-armor-studded-leather-armor',1,true],['srd-weapon-crossbow-light',1,false],['srd-weapon-dagger',2,false],['srd-tool-thieves-tools',1,false]],
      subclassLevel: 3, caster: { type: "artificer", ability: "intelligence", prepares: true },
    },
    warlock: {
      savingThrows: ["wisdom", "charisma"],
      armor: ["light"], weapons: [SIMPLE_WEAPONS], tools: [],
      skillChoices: { count: 2, from: ["arcana", "deception", "history", "intimidation", "investigation", "nature", "religion"] },
      equipment: ["Leichte Armbrust und 20 Bolzen", "Komponentenbeutel", "Gelehrtenpaket", "Lederrüstung", "Einfache Waffe", "Zwei Dolche"],
      startingItems: [['srd-armor-leather-armor',1,true],['srd-weapon-light-crossbow',1,false],['srd-weapon-dagger',2,true]],
      subclassLevel: 1, caster: { type: "warlock", ability: "charisma", prepares: false },
    },
    wizard: {
      savingThrows: ["intelligence", "wisdom"],
      armor: [], weapons: ["Dolch", "Wurfpfeil", "Schleuder", "Kampfstab", "Leichte Armbrust"], tools: [],
      skillChoices: { count: 2, from: ["arcana", "history", "insight", "investigation", "medicine", "religion"] },
      equipment: ["Kampfstab", "Komponentenbeutel", "Gelehrtenpaket", "Zauberbuch"],
      startingItems: [['srd-weapon-quarterstaff',1,true],['srd-gear-wand',1,false]],
      subclassLevel: 2, caster: { type: "full", ability: "intelligence", prepares: true },
    },
  };

  const ARMOR_LABELS = { light: "Leichte", medium: "Mittlere", heavy: "Schwere", shield: "Schilde" };

  // --- Multiklassen (SRD/PHB-Regeln) ------------------------------------
  // Mindestwerte, um eine Klasse per Multiklassen aufzunehmen. Jede
  // Untergruppe ist eine ODER-Bedingung (mind. ein Attribut >= 13), alle
  // Untergruppen zusammen sind UND-verknüpft (Mönch/Waldläufer/Paladin
  // brauchen zwei getrennte Attribute, Kämpfer eines von zweien).
  const MULTICLASS_PREREQ = {
    artificer: [["intelligence"]],
    barbarian: [["strength"]],
    bard: [["charisma"]],
    cleric: [["wisdom"]],
    druid: [["wisdom"]],
    fighter: [["strength", "dexterity"]],
    monk: [["dexterity"], ["wisdom"]],
    paladin: [["strength"], ["charisma"]],
    ranger: [["dexterity"], ["wisdom"]],
    rogue: [["dexterity"]],
    sorcerer: [["charisma"]],
    warlock: [["charisma"]],
    wizard: [["intelligence"]],
  };

  // Beim Multiklassen gewährte (reduzierte) Übungen – nicht die vollen
  // Startübungen der Klasse. Schwere Rüstung wird nie gewährt.
  const MULTICLASS_PROFS = {
    artificer: { armor: ["light", "medium", "shield"], weapons: [], tools: ["Diebeswerkzeug", "Handwerkszeug"] },
    barbarian: { armor: ["shield"], weapons: [SIMPLE_WEAPONS, MARTIAL_WEAPONS], tools: [] },
    bard: { armor: ["light"], weapons: [], tools: ["Ein Musikinstrument nach Wahl"], skillChoices: { count: 1, from: SKILLS.map((s) => s.key) } },
    cleric: { armor: ["light", "medium", "shield"], weapons: [], tools: [] },
    druid: { armor: ["light", "medium", "shield"], weapons: [], tools: [] },
    fighter: { armor: ["light", "medium", "shield"], weapons: [SIMPLE_WEAPONS, MARTIAL_WEAPONS], tools: [] },
    monk: { armor: [], weapons: [SIMPLE_WEAPONS, "Kurzschwert"], tools: [] },
    paladin: { armor: ["light", "medium", "shield"], weapons: [SIMPLE_WEAPONS, MARTIAL_WEAPONS], tools: [] },
    ranger: { armor: ["light", "medium", "shield"], weapons: [SIMPLE_WEAPONS, MARTIAL_WEAPONS], tools: [], skillChoices: { count: 1, from: ["animalHandling", "athletics", "insight", "investigation", "nature", "perception", "stealth", "survival"] } },
    rogue: { armor: ["light"], weapons: [], tools: ["Diebeswerkzeug"], skillChoices: { count: 1, from: ["acrobatics", "athletics", "deception", "insight", "intimidation", "investigation", "perception", "performance", "persuasion", "sleightOfHand", "stealth"] } },
    sorcerer: { armor: [], weapons: [], tools: [] },
    warlock: { armor: ["light"], weapons: [SIMPLE_WEAPONS], tools: [] },
    wizard: { armor: [], weapons: [], tools: [] },
  };

  // Startgold statt Startpaket (PHB-Variante), nur für die erste Klasse.
  const STARTING_GOLD = {
    artificer: { dice: 5, sides: 4, mult: 10 },
    barbarian: { dice: 2, sides: 4, mult: 10 },
    bard: { dice: 5, sides: 4, mult: 10 },
    cleric: { dice: 5, sides: 4, mult: 10 },
    druid: { dice: 2, sides: 4, mult: 10 },
    fighter: { dice: 5, sides: 4, mult: 10 },
    monk: { dice: 5, sides: 4, mult: 1 },
    paladin: { dice: 5, sides: 4, mult: 10 },
    ranger: { dice: 5, sides: 4, mult: 10 },
    rogue: { dice: 4, sides: 4, mult: 10 },
    sorcerer: { dice: 3, sides: 4, mult: 10 },
    warlock: { dice: 4, sides: 4, mult: 10 },
    wizard: { dice: 4, sides: 4, mult: 10 },
  };

  // Liest die Klassenliste eines Charakters – neu als `classes[]`, sonst
  // (rückwärtskompatibel zu älteren gespeicherten Charakteren) aus den
  // einzelnen Feldern `className`/`subclass`/`targetLevel` abgeleitet.
  function classEntries(character) {
    if (Array.isArray(character?.classes) && character.classes.length) {
      return character.classes.map((e) => ({
        classSlug: e.classSlug, subclass: e.subclass || "", level: Math.max(1, Math.min(20, e.level || 1)),
      }));
    }
    if (character?.className) {
      return [{ classSlug: character.className, subclass: character.subclass || "", level: Math.max(1, Math.min(20, character.targetLevel || 1)) }];
    }
    return [];
  }
  // Die Gesamtstufe ist bei 20 gedeckelt. Damit alles Weitere (Trefferpunkte,
  // Merkmale, Zauberplaetze) zu dieser Zahl passt, muessen die Klassenstufen
  // selbst gekappt werden - sonst rechnete hitPointsFor() bei einem
  // beschaedigten Datensatz (10/10/10) mit 30 Stufen, waehrend auf dem Bogen
  // 20 stuenden.
  function cappedEntries(character) {
    const entries = classEntries(character);
    let rest = 20;
    const out = [];
    for (const e of entries) {
      if (rest <= 0) break;
      const level = Math.min(e.level, rest);
      rest -= level;
      out.push({ ...e, level });
    }
    return out;
  }
  function totalLevel(character) {
    const entries = classEntries(character);
    if (!entries.length) return 1;
    return Math.max(1, Math.min(20, entries.reduce((sum, e) => sum + e.level, 0)));
  }
  function hitDieFor(classSlug) {
    const cls = (window.DND_DATA?.classes || []).find((c) => c.slug === classSlug);
    return cls?.hitDie || 8;
  }

  // Prüft die Attributs-Mindestwerte für eine einzelne Klasse (Homebrew ohne
  // Eintrag gilt als erfüllt – dafür gibt es keine belastbare Regel).
  function meetsMulticlassPrereq(scores, classSlug) {
    const groups = MULTICLASS_PREREQ[classSlug];
    if (!groups) return { ok: true, missing: [] };
    const missing = groups.filter((group) => !group.some((k) => (scores?.[k] || 0) >= 13));
    return { ok: missing.length === 0, missing };
  }
  function prereqLabel(groups) {
    return groups.map((g) => g.map((k) => `${ABILITIES.find((a) => a.key === k)?.de} 13`).join(" oder ")).join(" und ");
  }

  // Kann `classSlug` per Multiklassen hinzugefügt werden? Prüft sowohl die
  // neue als auch alle bereits gewählten Klassen (beide Seiten brauchen die
  // Mindestwerte), plus die Gesamtstufen-Obergrenze von 20.
  function multiclassEligibility(character, scores, classSlug) {
    const entries = classEntries(character);
    if (entries.some((e) => e.classSlug === classSlug)) return { ok: false, reason: "Bereits gewählt." };
    if (totalLevel(character) >= 20) return { ok: false, reason: "Maximale Gesamtstufe (20) erreicht." };
    if (entries.length === 0) return { ok: true, reason: null }; // erste Klasse: keine Voraussetzung
    const own = meetsMulticlassPrereq(scores, classSlug);
    if (!own.ok) return { ok: false, reason: `Benötigt ${prereqLabel(own.missing)}.` };
    for (const e of entries) {
      const existing = meetsMulticlassPrereq(scores, e.classSlug);
      if (!existing.ok) {
        const name = (window.DND_DATA?.classes || []).find((c) => c.slug === e.classSlug)?.name || e.classSlug;
        return { ok: false, reason: `${name} erfüllt die Mindestwerte (${prereqLabel(existing.missing)}) nicht mehr.` };
      }
    }
    return { ok: true, reason: null };
  }

  // Trefferpunkte über alle Klassenstufen: erste Stufe der ersten Klasse
  // voll, alle weiteren Stufen (jeder Klasse) im Mittelwert.
  function hitPointsFor(entries, conMod) {
    if (!entries.length) return 0;
    let total = 0;
    entries.forEach((e, idx) => {
      const hitDie = hitDieFor(e.classSlug);
      const avg = Math.floor(hitDie / 2) + 1;
      // Mindestens 1 TP je Stufe - und zwar JE STUFE, wie es auch der
      // Stufenaufstieg rechnet. Vorher stand hier nur eine Untergrenze fuer
      // die Summe, und beide Wege kamen bei KON -4 auf verschiedene Maxima.
      for (let lvl = 1; lvl <= e.level; lvl++) total += Math.max(1, (idx === 0 && lvl === 1 ? hitDie : avg) + conMod);
    });
    return total;
  }

  // --- Attributswerte: Obergrenze und Klassenboni --------------------------
  // Steigerungen und Talente heben einen Wert nie ueber 20. Die eine Ausnahme
  // im SRD ist der "Primale Champion" des Barbaren auf Stufe 20: Staerke und
  // Konstitution steigen um 4, bis hoechstens 24. Er stand bisher nur als
  // Merkmalstext im Bestand; gerechnet wurde mit der Kappe bei 20.
  const PRIMALER_CHAMPION = new Set(["strength", "constitution"]);
  function finalAbilityScore(key, base, steigerung, entries) {
    let wert = Math.min(20, base + (steigerung || 0));
    const barbar = (entries || []).find((e) => e.classSlug === "barbarian");
    if (barbar && barbar.level >= 20 && PRIMALER_CHAMPION.has(key)) wert = Math.min(24, wert + 4);
    return wert;
  }

  // Kombinierte Zaubererstufe (SRD-Multiklassen-Tabelle): volle Zauberer
  // zählen ihre Stufe voll, halbe/drittel-Zauberer gerundet ab. Der
  // Hexenmeister zählt NICHT mit – seine Paktmagie ist eigenständig.
  function casterLevelOf(entries) {
    let total = 0;
    for (const e of entries) {
      const r = rulesFor(e.classSlug);
      if (!r?.caster || r.caster.type === "warlock") continue;
      if (r.caster.type === "full") total += e.level;
      else if (r.caster.type === "half") total += Math.floor(e.level / 2);
      else if (r.caster.type === "third") total += Math.floor(e.level / 3);
      else if (r.caster.type === "artificer") total += Math.ceil(e.level / 2);
    }
    return Math.max(0, Math.min(20, total));
  }
  function multiclassSpellSlots(entries) {
    const lvl = casterLevelOf(entries);
    if (lvl <= 0) return new Array(9).fill(0);
    const row = FULL[lvl - 1] || [];
    return Array.from({ length: 9 }, (_, i) => row[i] || 0);
  }
  // Pakt-Magie-Plätze des Hexenmeisters (separat von den übrigen Zauberplätzen).
  function pactSlots(entries) {
    const wl = entries.find((e) => e.classSlug === "warlock");
    if (!wl) return null;
    const [count, maxLevel] = WARLOCK[Math.max(1, Math.min(20, wl.level)) - 1];
    return { count, level: maxLevel };
  }

  // --- Stufenpfad ---------------------------------------------------------
  // `classes[]` sagt nur, WIE VIELE Stufen je Klasse - nicht, in welcher
  // REIHENFOLGE sie genommen wurden. Fuer eine Zeitleiste ("auf Stufe 5 kam
  // die zweite Klasse dazu") reicht das nicht. `levelPath` ist deshalb eine
  // Liste mit einem Klassen-Slug JE CHARAKTERSTUFE: Index 0 ist Stufe 1.
  //
  // Alte Charaktere haben das Feld nicht. Fuer sie wird die naheliegendste
  // Reihenfolge angenommen - erst die erste Klasse ganz durch, dann die
  // zweite - was fuer einen einklassigen Charakter ohnehin exakt stimmt.
  function levelPathOf(character) {
    const entries = classEntries(character);
    const total = entries.reduce((s, e) => s + e.level, 0);
    const stored = Array.isArray(character?.levelPath) ? character.levelPath : null;

    // Gespeicherten Pfad nur uebernehmen, wenn er zu `classes[]` passt -
    // sonst zeigt die Zeitleiste etwas anderes an als der Bogen.
    if (stored && stored.length === total) {
      const counts = {};
      for (const slug of stored) counts[slug] = (counts[slug] || 0) + 1;
      const matches = entries.every((e) => counts[e.classSlug] === e.level)
        && Object.keys(counts).length === entries.length;
      if (matches) return [...stored];
    }
    return entries.flatMap((e) => new Array(e.level).fill(e.classSlug));
  }

  // Aus einem Stufenpfad wieder `classes[]` machen - in der Reihenfolge des
  // ersten Auftretens, damit die erste Klasse die erste bleibt (sie bestimmt
  // Trefferpunkte auf Stufe 1 und die Startausruestung).
  function entriesFromPath(path, previous) {
    const order = [];
    const counts = new Map();
    for (const slug of path) {
      if (!counts.has(slug)) { counts.set(slug, 0); order.push(slug); }
      counts.set(slug, counts.get(slug) + 1);
    }
    return order.map((slug) => ({
      classSlug: slug,
      level: counts.get(slug),
      subclass: (previous || []).find((e) => e.classSlug === slug)?.subclass || "",
    }));
  }

  // Was auf einer bestimmten Charakterstufe passiert. `path` ist der
  // Stufenpfad, `index` die 0-basierte Position darin.
  function levelEvent(path, index, character) {
    const slug = path[index];
    const classLevel = path.slice(0, index + 1).filter((s) => s === slug).length;
    const cls = (window.DND_DATA?.classes || []).find((c) => c.slug === slug);
    const ru = rulesFor(slug) || {};
    const entries = classEntries(character);
    const subclass = entries.find((e) => e.classSlug === slug)?.subclass || "";
    const sub = (cls?.subclasses || []).find((x) => x.slug === subclass);

    const featuresOf = (owner) => {
      const raw = (owner?.featuresByLevel || {})[String(classLevel)] || [];
      return raw.map((f) => (typeof f === "string" ? f : f?.name)).filter(Boolean);
    };

    return {
      level: index + 1,
      classSlug: slug,
      className: cls?.name || slug,
      classLevel,
      isNewClass: classLevel === 1 && index > 0,      // Quereinstieg auf dieser Stufe
      isFirstLevel: index === 0,
      asi: asiLevelsFor(slug).includes(classLevel),
      asiKey: `${slug}:${classLevel}`,
      subclassDue: ru.subclassLevel != null && classLevel === ru.subclassLevel,
      subclass, subclassName: sub?.name || "",
      hitDie: hitDieFor(slug),
      features: [...featuresOf(cls), ...featuresOf(sub)],
      spellLevelUp: maxSpellLevelFor(slug, classLevel) > maxSpellLevelFor(slug, classLevel - 1)
        ? maxSpellLevelFor(slug, classLevel) : 0,
    };
  }

  // --- Attributssteigerungen (ASI) ----------------------------------------
  // Stufen, auf denen eine Klasse eine Attributssteigerung (oder ein Talent -
  // Talente sind in dieser App bewusst nicht umgesetzt) gewährt. Kämpfer und
  // Schurke bekommen zusätzliche gegenüber der Standardprogression. Die
  // Stufe bezieht sich immer auf die KLASSENSTUFE, nicht die Gesamtstufe -
  // beim Multiklassen zählt jede Klasse ihre eigene Progression.
  const ASI_LEVELS_DEFAULT = [4, 8, 12, 16, 19];
  const ASI_LEVELS = {
    fighter: [4, 6, 8, 12, 14, 16, 19],
    rogue: [4, 8, 10, 12, 16, 19],
  };
  function asiLevelsFor(classSlug) { return ASI_LEVELS[classSlug] || ASI_LEVELS_DEFAULT; }

  // Alle fälligen ASI-Gelegenheiten für die aktuellen Klasseneinträge eines
  // Charakters, mit stabilem `key` (Klasse:Stufe) zur Zuordnung der Wahl.
  function asiSlotsFor(entries) {
    const slots = [];
    for (const e of entries || []) {
      for (const lvl of asiLevelsFor(e.classSlug)) {
        if (lvl <= e.level) slots.push({ classSlug: e.classSlug, level: lvl, key: `${e.classSlug}:${lvl}` });
      }
    }
    return slots;
  }

  // Die Slot-Schluessel, die ein Charakter auf seinen JETZIGEN Klassenstufen
  // tatsaechlich hat.
  //
  // Das ist der Filter, an dem alles Weitere haengt: `asiChoices` und
  // `featChoices` bleiben beim Absenken der Stufe absichtlich stehen (wer den
  // Regler wieder hochzieht, will seine Wahl zurueck). Gewirkt haben sie
  // trotzdem weiter - ein von Stufe 20 auf 4 gesenkter Magier behielt alle
  // fuenf Steigerungen, also zehn Attributspunkte, und alle Talente. Deshalb
  // wird beim LESEN gefiltert statt beim Schreiben geloescht.
  //
  // `raceSlug` kommt dazu, seit ein Volk ein Talent auf Stufe 1 mitbringen
  // kann (Mensch in der Variante). Ohne den zweiten Parameter verhaelt sich
  // die Funktion wie bisher - Aufrufer ohne Volksbezug bleiben gueltig.
  const slotKeysFor = (entries, raceSlug) => {
    const keys = new Set(asiSlotsFor(entries).map((s) => s.key));
    const volk = raceFeatSlotFor(raceSlug);
    if (volk) keys.add(volk);
    return keys;
  };

  // Nur die Eintraege behalten, deren Slot es auf dieser Stufe gibt. Ohne
  // `erlaubt` bleibt alles stehen - so verhalten sich Aufrufer unveraendert,
  // die den Stufenbezug gar nicht haben (etwa der Assistent, dessen Entwurf
  // ohnehin immer zur eingestellten Stufe passt).
  function nurGueltige(choices, erlaubt) {
    if (!erlaubt) return choices || {};
    const out = {};
    for (const [key, wert] of Object.entries(choices || {})) {
      if (erlaubt.has(key)) out[key] = wert;
    }
    return out;
  }

  // `asiChoices` ist eine flache Map slotKey -> {abilityKey: delta, ...}
  // (z. B. {"fighter:4":{strength:2}, "fighter:8":{strength:1,constitution:1}}).
  // Summiert alle Boni über alle Slots hinweg pro Attribut.
  function asiBonusTotals(asiChoices, erlaubt) {
    const totals = {};
    for (const delta of Object.values(nurGueltige(asiChoices, erlaubt))) {
      for (const [k, v] of Object.entries(delta || {})) totals[k] = (totals[k] || 0) + v;
    }
    return totals;
  }

  // --- Einheiten -----------------------------------------------------------
  // Die App rechnet und zeigt ausschliesslich in metrischen Einheiten.
  //
  // Die Daten sind fast durchweg schon so: Gewichte in kg, Zauberreichweiten
  // und Monsterbewegung in Metern. Einzige Ausnahme war die Bewegungsrate der
  // Voelker - die steht in den Datensaetzen als blanke Zahl in Fuss (30, 25,
  // ...) und wurde auch so angezeigt. Umgerechnet wird nach der Umrechnung
  // der deutschen Ausgabe: 5 Fuss = 1,5 Meter, also 0,3 m je Fuss. Damit
  // ergibt 30 -> 9 m und 25 -> 7,5 m, passend zu den Monsterwerten, die schon
  // in Metern in den Daten stehen.
  const M_PER_FOOT = 0.3;
  const metersFromFeet = (feet) => {
    const n = Number(feet);
    return Number.isFinite(n) ? Math.round(n * M_PER_FOOT * 10) / 10 : null;
  };

  // "9 m", "7,5 m" - deutsches Dezimalkomma, ganze Zahlen ohne Nachkommastelle.
  function formatMeters(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return "";
    const text = Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".", ",");
    return `${text} m`;
  }

  // Bewegungsrate eines Volkes (Datenwert in Fuss) als fertiger Text.
  const speedText = (feet) => {
    const m = metersFromFeet(feet);
    return m == null ? "–" : formatMeters(m);
  };

  // Umgekehrt: aus "9 m", "9m" oder "9" die blosse Zahl holen. Der
  // Speichern-Knopf des Bogens braucht das, wenn jemand die Bewegungsrate
  // im Bogen ueberschreibt - dort steht die Einheit mit im Feld.
  function numberFromMeters(value) {
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    const m = String(value ?? "").replace(",", ".").match(/-?\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : null;
  }

  // --- Talente (Feats) ----------------------------------------------------
  // Jede Steigerungsstufe ist eine Gabelung: entweder Attributspunkte oder ein
  // Talent. `featChoices` hat denselben Slotschluessel wie `asiChoices`:
  //   { "fighter:4": { slug: "resilient", ability: "constitution" } }
  // `ability` steht nur bei Halbtalenten, die +1 auf ein Attribut geben.

  // Die +1 der Halbtalente, aufsummiert wie asiBonusTotals.
  function featBonusTotals(featChoices, erlaubt) {
    const totals = {};
    for (const pick of Object.values(nurGueltige(featChoices, erlaubt))) {
      if (!pick || !pick.ability) continue;
      totals[pick.ability] = (totals[pick.ability] || 0) + 1;
    }
    return totals;
  }

  // Extra-Trefferpunkte je Charakterstufe (heute nur "Robust": +2).
  function featHpPerLevel(featChoices, erlaubt) {
    let n = 0;
    for (const pick of Object.values(nurGueltige(featChoices, erlaubt))) {
      const feat = window.DND_DATA?.featBySlug?.(pick?.slug);
      if (feat?.hpPerLevel) n += feat.hpPerLevel;
    }
    return n;
  }

  // Die gewaehlten Talente als Datensaetze, in Slotreihenfolge.
  function featsOf(featChoices, erlaubt) {
    return Object.entries(nurGueltige(featChoices, erlaubt))
      .map(([key, pick]) => {
        const feat = window.DND_DATA?.featBySlug?.(pick?.slug);
        return feat ? { key, feat, ability: pick.ability || null } : null;
      })
      .filter(Boolean);
  }

  // Erfuellt der Charakter die Voraussetzung? `scores` sind die abgeleiteten
  // Attributswerte (inkl. Volk und bisheriger Steigerungen), `armor` die
  // Ruestungsuebungen, `caster` ob ueberhaupt gezaubert wird. Ohne
  // Voraussetzung ist immer alles erfuellt.
  function featAllowed(feat, ctx) {
    const p = feat?.prereq;
    if (!p) return true;
    const scores = ctx?.scores || {};
    if (p.abilities) {
      const haupt = Object.entries(p.abilities).every(([k, min]) => (scores[k] || 0) >= min);
      // `orAbilities` ist die zweite Haelfte eines "A oder B" (Ritualwirker).
      const alternativ = p.orAbilities
        && Object.entries(p.orAbilities).every(([k, min]) => (scores[k] || 0) >= min);
      if (!haupt && !alternativ) return false;
    }
    if (p.armor && !(ctx?.armor || []).includes(p.armor)) return false;
    if (p.caster && !ctx?.caster) return false;
    return true;
  }

  // Startausruestung fuer Klassen ohne handgepflegte Tabelle.
  //
  // Ohne sie stand jede der 28 Homebrew-Klassen nach der Erstellung mit
  // leerem Inventar da: keine Ruestung (also Ruestungsklasse 10), keine
  // Waffe, kein Geld. Abgeleitet wird aus demselben Trefferwuerfel, aus dem
  // rulesFor() schon die Ruestungs- und Waffenuebungen ableitet - wer
  // mittlere Ruestung tragen darf, bekommt auch welche.
  function fallbackStartingItems(hitDie) {
    if (hitDie >= 10) {
      return [["srd-armor-scale-mail", 1, true], ["srd-armor-shield", 1, true],
              ["srd-weapon-longsword", 1, true], ["srd-weapon-light-crossbow", 1, false]];
    }
    if (hitDie >= 8) {
      return [["srd-armor-leather-armor", 1, true], ["srd-weapon-quarterstaff", 1, true],
              ["srd-weapon-light-crossbow", 1, false], ["srd-weapon-dagger", 2, false]];
    }
    return [["srd-armor-leather-armor", 1, true], ["srd-weapon-quarterstaff", 1, true],
            ["srd-weapon-dagger", 2, false]];
  }

  // Startgold nach demselben Muster. Die SRD-Klassen stehen in
  // STARTING_GOLD; fuer alle anderen richtet sich der Betrag danach, wie
  // teuer die abgeleitete Ausruestung ausfaellt.
  function startingGoldFor(classSlug) {
    if (STARTING_GOLD[classSlug]) return STARTING_GOLD[classSlug];
    const cls = (window.DND_DATA?.classes || []).find((c) => c.slug === classSlug);
    if (!cls) return null;
    return (cls.hitDie || 8) >= 10
      ? { dice: 5, sides: 4, mult: 10 }
      : { dice: 4, sides: 4, mult: 10 };
  }

  // Fallback für Homebrew-Klassen ohne handgepflegte Tabelle: aus data.js
  // ableiten, damit nichts leer bleibt.
  function rulesFor(classSlug) {
    if (CLASS_RULES[classSlug]) return CLASS_RULES[classSlug];
    const cls = (window.DND_DATA?.classes || []).find((c) => c.slug === classSlug);
    if (!cls) return null;
    const ability = cls.spellcastingAbility || "charisma";
    return {
      savingThrows: cls.savingThrowProficiencies || [],
      armor: cls.hitDie >= 10 ? ["light", "medium", "shield"] : ["light"],
      weapons: cls.hitDie >= 10 ? [SIMPLE_WEAPONS, MARTIAL_WEAPONS] : [SIMPLE_WEAPONS],
      tools: [],
      // Eine Klasse darf ihre eigenen Fertigkeitswahlen mitbringen; ohne das
      // steht die ganze Liste offen, was bei einer gepflegten Klasse zu viel
      // ist.
      skillChoices: cls.skillChoices || { count: 2, from: SKILLS.map((s) => s.key) },
      equipment: ["Abenteurerpaket"],
      startingItems: fallbackStartingItems(cls.hitDie || 8),
      // Hier stand fest "3" - fuer JEDE Klasse ausserhalb der zwoelf oben,
      // auch fuer die 28 Homebrew-Klassen, die gar keine Unterklassen haben.
      // Die Zeitleiste meldete daraufhin auf Stufe 3 "Unterklasse offen", und
      // die Auswahl daneben bot nur "- noch offen -" an: eine Sackgasse, die
      // sich nicht schliessen liess. Ohne Unterklassen steht jetzt auch keine
      // Unterklassenstufe im Weg.
      subclassLevel: cls.subclassLevel != null
        ? cls.subclassLevel
        : ((cls.subclasses || []).length ? 3 : null),
      caster: cls.spellcasting ? { type: "full", ability, prepares: false } : null,
      isFallback: true,
    };
  }

  // --- Unbewaffneter Angriff ---------------------------------------------
  // Den hat jeder Charakter immer, ohne ihn im Inventar zu fuehren - er stand
  // deshalb auf keinem Bogen. Normal 1 + Staerkemodifikator Wuchtschaden.
  //
  // Der Moench ist der Sonderfall: seine Kampfkunst ersetzt die 1 durch einen
  // Wuerfel, der mit der Moenchsstufe waechst, und laesst ihn Geschicklichkeit
  // statt Staerke nehmen. Bei Multiklassen zaehlt nur die Moenchsstufe.
  const MARTIAL_ARTS_DIE = [4, 4, 4, 4, 6, 6, 6, 6, 6, 6, 8, 8, 8, 8, 8, 8, 10, 10, 10, 10];

  // --- Stufenabhaengige Klassenwerte -------------------------------------
  //
  // Merkmale wie "Hinterhaeltiger Angriff" oder "Kampfrausch" tragen ihren
  // eigentlichen Wert in einer Tabelle, die je Klassenstufe waechst. Im
  // Bestand stand nur der Merkmalsname - der Schaden des Hinterhaeltigen
  // Angriffs, also die Zahl, um die es einem Schurken im Kampf ueberhaupt
  // geht, fehlte damit vollstaendig.
  //
  // Diese Tabelle liefert zu Klasse und Stufe die konkreten Werte. Sie
  // erscheinen im Nachschlagen als Stufenreihe und auf dem Bogen direkt
  // hinter dem Merkmalsnamen.
  // Ab welcher Stufe es das Merkmal ueberhaupt gibt. Ohne diese Schranke
  // behauptete die Wertetabelle im Nachschlagen, ein Kaempfer habe "ab Stufe 1
  // zwei Angriffe" - den Extra-Angriff bekommt er erst auf Stufe 5. Auf dem
  // Bogen fiel das nicht auf, weil dort nur Merkmale beschriftet werden, die
  // der Charakter wirklich hat.
  const AB_STUFE = {
    "Extra-Angriff": 5,
    "Quelle der Magie": 2,
    "Kanalisiere Göttlichkeit": 2,
  };
  const abStufe = (merkmal, l) => l >= (AB_STUFE[merkmal] || 1);

  const STUFENWERTE = {
    rogue: (l) => ({
      "Hinterhältiger Angriff": `${Math.ceil(l / 2)}W6`,
    }),
    barbarian: (l) => ({
      "Kampfrausch": `${l >= 20 ? "beliebig oft" : `${l >= 17 ? 6 : l >= 12 ? 5 : l >= 6 ? 4 : l >= 3 ? 3 : 2}×`} je lange Rast, `
        + `Schadensbonus +${l >= 16 ? 4 : l >= 9 ? 3 : 2}`,
    }),
    monk: (l) => ({
      "Kampfkunst": `1W${MARTIAL_ARTS_DIE[Math.max(1, Math.min(20, l)) - 1]}`,
      "Ki": `${l} Ki-Punkt${l === 1 ? "" : "e"}`,
    }),
    bard: (l) => ({
      "Bardische Inspiration": `1W${l >= 15 ? 12 : l >= 10 ? 10 : l >= 5 ? 8 : 6}`,
    }),
    fighter: (l) => ({
      "Extra-Angriff": abStufe("Extra-Angriff", l) ? `${l >= 20 ? 4 : l >= 11 ? 3 : 2} Angriffe` : null,
    }),
    sorcerer: (l) => ({
      "Quelle der Magie": abStufe("Quelle der Magie", l) ? `${l} Zauberpunkte` : null,
    }),
    warlock: (l) => {
      const [plaetze, grad] = WARLOCK[Math.max(1, Math.min(20, l)) - 1];
      return { "Paktmagie": `${plaetze} Plätze vom ${grad}. Grad` };
    },
    cleric: (l) => ({
      "Kanalisiere Göttlichkeit": abStufe("Kanalisiere Göttlichkeit", l)
        ? `${l >= 18 ? 3 : l >= 6 ? 2 : 1}× je Rast` : null,
    }),
    paladin: (l) => ({ "Handauflegen": `${l * 5} Trefferpunkte Vorrat` }),
  };

  // --- Zauberpunkte und Metamagie -----------------------------------------
  //
  // Quelle der Magie gibt dem Zauberer ab Stufe 2 so viele Zauberpunkte, wie
  // seine Zaubererstufe hoch ist. Die Zahl stand bisher nur als Text in
  // STUFENWERTE ("5 Zauberpunkte") - abzaehlen liess sie sich nicht, und
  // welche Metamagie man sich davon gerade leisten kann, stand nirgends.
  function sorceryPointsFor(entries) {
    const e = (entries || []).find((x) => x.classSlug === "sorcerer");
    if (!e || !abStufe("Quelle der Magie", e.level)) return 0;
    return e.level;
  }

  // Die gewaehlten Metamagien mit ihren Kosten. Gelesen ueber die Slots von
  // js/choicepick.js - dieselbe Quelle, aus der der Auswahldialog liest, und
  // damit faellt eine Wahl, die es nicht mehr gibt, hier genauso heraus.
  //
  // Der gespeicherte Wert ist der DEUTSCHE Name; bei englischer Oberflaeche
  // tragen die Regeltexte den englischen. Gesucht wird deshalb ueber `_de`.
  function metamagicOf(character) {
    const CP = window.DND_CHOICEPICK;
    const RT = window.DND_RULES_TEXT;
    if (!CP || !RT) return [];
    const namen = [];
    for (const slot of CP.slotsFor(character)) {
      if (slot.merkmal !== "Metamagie") continue;
      for (const n of slot.gewaehlt) if (!namen.includes(n)) namen.push(n);
    }
    return namen.map((n) => {
      const e = (RT.metamagie || []).find((x) => ((x._de && x._de.name) || x.name) === n);
      return e
        ? { name: e.name, slug: e.slug, kosten: e.kosten ?? null, kurz: e.kurz }
        : { name: n, slug: null, kosten: null, kurz: "" };
    });
  }

  // Alle stufenabhaengigen Werte eines Charakters, ueber alle seine Klassen.
  // Ergebnis: { "Hinterhältiger Angriff": "3W6", ... }
  // ------------------------------------------------- Uebungsbonus je Probe
  // Der Uebungsbonus geht nicht in jede Fertigkeitsprobe gleich ein:
  // Fachkenntnis verdoppelt ihn, Vielseitigkeit und Bemerkenswerter Athlet
  // geben die Haelfte dort, wo man NICHT geuebt ist. Bisher rechnete der
  // Bogen ueberall stur mit dem einfachen Bonus - die Fachkenntnis liess
  // sich also waehlen (js/choicepick.js bietet sie dem Schurken auf Stufe 1
  // und 6 und dem Barden auf 3 und 10 an), wirkte aber auf keine Zahl.

  // Die Fertigkeiten, auf denen Fachkenntnis liegt. Gespeichert sind die
  // deutschen Namen aus der Auswahl; "Diebeswerkzeug" ist keine Fertigkeit
  // und wird hier uebergangen (siehe expertiseTools).
  function expertiseSkills(character) {
    const out = new Set();
    for (const [key, wahl] of Object.entries(character?.featureChoices || {})) {
      if (!/:Fachkenntnis(\b|:)/.test(key)) continue;
      for (const name of wahl || []) {
        const hit = skillByName(name);
        if (hit) out.add(hit.key);
      }
    }
    return out;
  }
  // Werkzeuge mit Fachkenntnis - beim Schurken das Diebeswerkzeug.
  function expertiseTools(character) {
    const out = new Set();
    for (const [key, wahl] of Object.entries(character?.featureChoices || {})) {
      if (!/:Fachkenntnis(\b|:)/.test(key)) continue;
      for (const name of wahl || []) if (!skillByName(name)) out.add(name);
    }
    return out;
  }

  // Halber Uebungsbonus auf Proben ohne Uebung. Barde ab Stufe 2 auf alle
  // (abgerundet), Champion ab Stufe 7 auf Staerke, Geschicklichkeit und
  // Konstitution (aufgerundet) - die Rundung geht im Regelwerk tatsaechlich
  // in verschiedene Richtungen.
  const ATHLET_ABILITIES = new Set(["strength", "dexterity", "constitution"]);
  function halfProficiencyFor(character, skillKey) {
    const entries = classEntries(character);
    const skill = SKILLS.find((s) => s.key === skillKey);
    let best = 0;
    for (const e of entries) {
      if (e.classSlug === "bard" && e.level >= 2) best = Math.max(best, 1);
      if (e.classSlug === "fighter" && e.subclass === "champion" && e.level >= 7
          && skill && ATHLET_ABILITIES.has(skill.ability)) best = Math.max(best, 2);
    }
    return best;   // 0 = keiner, 1 = abgerundet, 2 = aufgerundet
  }

  // Der Anteil des Uebungsbonus, der in eine Fertigkeitsprobe eingeht, schon
  // auf eine ganze Zahl gebracht. `profs` ist die Menge der geuebten
  // Fertigkeiten (Klasse + Hintergrund + Volk), wie sie derive() bildet.
  function skillProficiencyBonus(character, skillKey, pb, profs) {
    if (expertiseSkills(character).has(skillKey)) return pb * 2;
    if (profs && profs.has(skillKey)) return pb;
    const halb = halfProficiencyFor(character, skillKey);
    if (halb === 1) return Math.floor(pb / 2);
    if (halb === 2) return Math.ceil(pb / 2);
    return 0;
  }

  // Initiative: ein Geschicklichkeitswurf. Dazu kommen "Wachsam" (+5) und
  // der halbe Uebungsbonus aus Vielseitigkeit (Barde, abgerundet) bzw.
  // Bemerkenswerter Athlet (Champion, aufgerundet) - beide gelten fuer jede
  // Attributsprobe ohne Uebung, die Initiative eingeschlossen. Bisher stand
  // auf dem Bogen nur der GE-Modifikator.
  function initiativeBonus(character, dexMod, pb, featSlugs) {
    let n = Number(dexMod) || 0;
    if ((featSlugs || []).includes("alert")) n += 5;
    let halb = 0;
    for (const e of classEntries(character)) {
      if (e.classSlug === "bard" && e.level >= 2) halb = Math.max(halb, 1);
      if (e.classSlug === "fighter" && e.subclass === "champion" && e.level >= 7) halb = Math.max(halb, 2);
    }
    if (halb === 1) n += Math.floor(pb / 2);
    if (halb === 2) n += Math.ceil(pb / 2);
    return n;
  }

  function classScaling(entries) {
    const out = {};
    for (const e of entries || []) {
      const bau = STUFENWERTE[e.classSlug];
      if (!bau) continue;
      // `null` heisst: dieses Merkmal gibt es auf dieser Stufe noch nicht.
      for (const [merkmal, wert] of Object.entries(bau(Math.max(1, Math.min(20, Number(e.level) || 1))))) {
        if (wert != null) out[merkmal] = wert;
      }
    }
    return out;
  }

  // Die ganze Reihe von Stufe 1 bis 20 - fuer die Detailseite im
  // Nachschlagen, wo man wissen will, wie es weitergeht.
  function scalingTable(classSlug, merkmal) {
    const bau = STUFENWERTE[classSlug];
    if (!bau) return [];
    const reihe = [];
    let letzter = null;
    for (let l = 1; l <= 20; l++) {
      const wert = bau(l)[merkmal];
      if (wert == null || wert === letzter) continue;
      reihe.push({ level: l, wert });
      letzter = wert;
    }
    return reihe;
  }

  function martialArtsDie(monkLevel) {
    const l = Math.max(1, Math.min(20, Number(monkLevel) || 0));
    return monkLevel ? MARTIAL_ARTS_DIE[l - 1] : null;
  }

  // `mods` sind die fertigen Modifikatoren des Charakters plus Uebungsbonus -
  // die rechnet der Aufrufer bereits aus, und sie hier ein zweites Mal
  // herzuleiten hiesse, Talente und Steigerungen doppelt zu pflegen.
  function unarmedStrike(character, mods) {
    const entries = classEntries(character);
    const monk = entries.find((e) => e.classSlug === "monk");
    // Kampfkunst nur ohne Ruestung und Schild (mods.ohneRuestung === false
    // schaltet sie ab; fehlt die Angabe, bleibt es beim Bisherigen).
    const die = mods?.ohneRuestung === false ? null : martialArtsDie(monk?.level);
    const str = Number(mods?.strength) || 0;
    const dex = Number(mods?.dexterity) || 0;
    const pb = Number(mods?.pb) || 2;
    // Kampfkunst erlaubt Geschicklichkeit, erzwingt sie aber nicht.
    const mod = die ? Math.max(str, dex) : str;
    // Talent "Kneipenschlaeger": der unbewaffnete Schlag macht 1W4. Der
    // Kampfkunstwuerfel ist nie kleiner und gewinnt.
    const schaden = die ? `1W${die}` : mods?.kneipenschlaeger ? "1W4" : "1";
    return {
      name: "Unbewaffneter Angriff",
      attackBonus: mod + pb,
      damage: `${schaden} Wucht${mod ? ` ${mod >= 0 ? "+" : ""}${mod}` : ""}`,
      note: die ? "Kampfkunst, Geschicklichkeit erlaubt" : mods?.kneipenschlaeger ? "Kneipenschläger" : "immer verfügbar",
      martialArts: !!die,
    };
  }

  // Die Ruestungsklasse.
  //
  // Sie stand bisher mitten in derive() im Bogen und liess drei Regeln aus:
  //  * Ungepanzerte Verteidigung - Barbar 10 + GE + KO, Moench 10 + GE + WE
  //    (der Moench aber nur ohne Schild), Drachenzaehigkeit des drachen-
  //    bluetigen Zauberers 13 + GE. Alle drei stehen als Merkmalstext im
  //    Bestand, gerechnet wurde keiner: ein Barbar mit Konstitution 16 stand
  //    drei Punkte zu niedrig da.
  //  * Kampfstil "Verteidigung": +1, solange man Ruestung traegt.
  //  * Und sie nahm das Beste aus "getragene Ruestung" und "10 + GE". Nach
  //    den Regeln gilt in Ruestung ausschliesslich deren Wert: wer einen
  //    Ringpanzer (14, ohne Geschicklichkeit) traegt und Geschicklichkeit 20
  //    hat, hat 14 - nicht 15.
  //
  // `ctx`: { mods: {dexterity, constitution, wisdom}, entries, kampfstile,
  //          schildBonus }  - `schildBonus` kommt aus der Schildpruefung des
  // Aufrufers (angelegt? Hand frei?) und ist 0, wenn kein Schild zaehlt.
  function armorClass(character, ctx = {}) {
    const dex = Number(ctx.mods?.dexterity) || 0;
    const con = Number(ctx.mods?.constitution) || 0;
    const wis = Number(ctx.mods?.wisdom) || 0;
    const entries = ctx.entries || classEntries(character);
    const kampfstile = ctx.kampfstile || [];
    const schildBonus = Number(ctx.schildBonus) || 0;
    const inv = character?.inventory || [];
    const teile = [];

    // Getragene Ruestung - die beste, falls jemand mehrere angelegt hat.
    let ruestung = null;
    for (const entry of inv) {
      const item = resolveItem(entry.itemSlug);
      const st = item?.stats || {};
      if (!entry.equipped || st.type === "schild" || !st.armorClass) continue;
      const wert = st.armorClass + (st.dexBonus ? Math.min(dex, st.dexBonusMax ?? 99) : 0);
      if (!ruestung || wert > ruestung.wert) ruestung = { item, wert };
    }

    let basis;
    if (ruestung) {
      basis = ruestung.wert;
      teile.push(`${ruestung.item.name} ${ruestung.wert}`);
    } else {
      // Ohne Ruestung: die beste der ungepanzerten Rechnungen.
      const kandidaten = [{ wert: 10 + dex, text: `ohne Rüstung 10 + GE ${10 + dex}` }];
      const hat = (slug) => entries.some((e) => e.classSlug === slug);
      if (hat("barbarian")) kandidaten.push({ wert: 10 + dex + con, text: `Ungepanzerte Verteidigung (Barbar) ${10 + dex + con}` });
      // Der Moench darf dabei kein Schild fuehren.
      if (hat("monk") && !schildBonus) kandidaten.push({ wert: 10 + dex + wis, text: `Ungepanzerte Verteidigung (Mönch) ${10 + dex + wis}` });
      if (entries.some((e) => e.classSlug === "sorcerer" && e.subclass === "draconic-bloodline")) {
        kandidaten.push({ wert: 13 + dex, text: `Drachenzähigkeit 13 + GE ${13 + dex}` });
      }
      const beste = kandidaten.reduce((a, b) => (b.wert > a.wert ? b : a));
      basis = beste.wert;
      teile.push(beste.text);
    }

    let wert = basis;
    if (schildBonus) { wert += schildBonus; teile.push(`Schild +${schildBonus}`); }
    // Kampfstil "Verteidigung": +1, aber nur in Ruestung.
    if (ruestung && kampfstile.includes("Verteidigung")) { wert += 1; teile.push("Verteidigung +1"); }
    // Magische Boni (Ring des Schutzes, "Rüstung +1") kommen obendrauf.
    for (const entry of inv) {
      const item = resolveItem(entry.itemSlug);
      const bonus = Number(item?.stats?.acBonus) || 0;
      if (entry.equipped && bonus) { wert += bonus; teile.push(`${item.name} +${bonus}`); }
    }
    return { wert, teile, ruestung: ruestung?.item || null };
  }

  // Schwere Ruestung, fuer die die Staerke nicht reicht, kostet Bewegung.
  //
  // Die Voraussetzung steht als `strengthRequirement` im Datensatz und wurde
  // bisher nur in der Beschreibung angezeigt, nie gerechnet: ein Zauberer mit
  // Staerke 8 im Kettenpanzer stand mit voller Bewegungsrate auf dem Bogen.
  // Nach den Regeln sind es 10 Fuss weniger - hier metrisch 3 m.
  const BEWEGUNGSABZUG_M = 3;
  function armorSpeedPenalty(character, strengthScore) {
    const staerke = Number(strengthScore);
    for (const entry of character?.inventory || []) {
      const st = resolveItem(entry.itemSlug)?.stats || {};
      if (!entry.equipped || !st.strengthRequirement) continue;
      if (Number.isFinite(staerke) && staerke >= st.strengthRequirement) continue;
      return { abzug: BEWEGUNGSABZUG_M, verlangt: st.strengthRequirement };
    }
    return { abzug: 0, verlangt: null };
  }

  // Welche Waffe ist einfach, welche eine Kriegswaffe (SRD 5.1).
  //
  // Der Uebungsbonus zaehlt nur, wenn man mit der Waffe geuebt ist - der
  // Bogen rechnete ihn bisher bei jeder Waffe mit, auch beim Magier mit dem
  // Grossschwert. Geprueft wird ueber den Slug, nicht ueber den Namen: die
  // Uebungslisten der Klassen nennen Namen, und ein Tippfehler oder eine
  // umbenannte Waffe haette die Pruefung stillschweigend verfehlt.
  const EINFACHE_WAFFEN = new Set([
    "srd-weapon-club", "srd-weapon-dagger", "srd-weapon-greatclub", "srd-weapon-handaxe",
    "srd-weapon-javelin", "srd-weapon-light-hammer", "srd-weapon-mace", "srd-weapon-quarterstaff",
    "srd-weapon-sickle", "srd-weapon-spear",
    "srd-weapon-crossbow-light", "srd-weapon-dart", "srd-weapon-shortbow", "srd-weapon-sling",
  ]);
  const KRIEGSWAFFEN = new Set([
    "srd-weapon-battleaxe", "srd-weapon-flail", "srd-weapon-glaive", "srd-weapon-greataxe",
    "srd-weapon-greatsword", "srd-weapon-halberd", "srd-weapon-lance", "srd-weapon-longsword",
    "srd-weapon-maul", "srd-weapon-morningstar", "srd-weapon-pike", "srd-weapon-rapier",
    "srd-weapon-scimitar", "srd-weapon-shortsword", "srd-weapon-trident", "srd-weapon-war-pick",
    "srd-weapon-warhammer", "srd-weapon-whip", "srd-weapon-net",
    "srd-weapon-blowgun", "srd-weapon-crossbow-hand", "srd-weapon-crossbow-heavy", "srd-weapon-longbow",
  ]);

  // "einfach", "kriegs" - oder null fuer magische und eigene Waffen, deren
  // Grundtyp nicht im Datensatz steht. Bei null wird NICHT gewarnt: eine
  // falsche Warnung waere schlimmer als eine fehlende.
  function weaponClass(item) {
    const slug = item?.slug || item?.id;
    if (EINFACHE_WAFFEN.has(slug)) return "einfach";
    if (KRIEGSWAFFEN.has(slug)) return "kriegs";
    return null;
  }

  // Ist der Charakter mit dieser Waffe geuebt? `uebungen` ist die Liste aus
  // den Klassen: "Einfache Waffen", "Kriegswaffen" oder einzelne Waffennamen.
  function weaponProficient(item, uebungen) {
    const liste = uebungen || [];
    if (!liste.length) return null;
    // Bei englischer Oberflaeche traegt die Waffe ihren englischen Namen; die
    // Uebungslisten fuehren die deutschen.
    if (liste.includes(item?.name) || (item?._de?.name && liste.includes(item._de.name))) return true;
    const art = weaponClass(item);
    if (art === "einfach") return liste.includes(SIMPLE_WEAPONS);
    if (art === "kriegs") return liste.includes(MARTIAL_WEAPONS);
    return null;
  }

  // Der Angriffsbonus einer Monsteraktion.
  //
  // Im Bestand steht bei allen 538 Angriffen nur der Schaden - "Krummsaebel.
  // Waffenangriff (Nahkampfangriff): 1W6+2 Hiebschaden." Die Zahl, die man am
  // Tisch zuerst braucht, fehlt. Sie steht aber implizit da: das SRD baut
  // jeden Monsterangriff aus demselben Attributsmodifikator fuer Angriff und
  // Schaden plus dem Uebungsbonus des Herausforderungsgrads. Der
  // Schadensbonus im Text IST dieser Modifikator, also:
  //
  //     Angriffsbonus = Schadensbonus + Uebungsbonus(HG)
  //
  // Nachgerechnet an Goblin (+4), Ork (+5), Wolf (+4), Zombie (+3), Skelett
  // (+4), Buergerlicher (+2), Oger (+6), Troll (+7) und dem ausgewachsenen
  // schwarzen Drachen (+11) - alle stimmen mit dem SRD ueberein.
  //
  // Reichweite und Entfernung lassen sich so NICHT herleiten und werden
  // deshalb auch nicht behauptet.
  function monsterAttackBonus(action, monster) {
    // Steht der Wert des SRD am Angriff (js/data-monster-korrekturen-de.js),
    // gilt er. Die Herleitung unten trifft in rund neun von zehn Faellen;
    // Zauberangriffe, Schwaerme und manche Tiere weichen ab.
    if (Number.isFinite(action?.attackBonus)) return action.attackBonus;
    const text = String(action?.description || "");
    if (!/Waffenangriff|Zauberangriff/i.test(text)) return null;
    // Erster Schadenswurf der Aktion: "1W6+2", "2W10+6", "1W4".
    const wurf = text.match(/\d*W\d+\s*([+−-]\s*\d+)?/);
    if (!wurf) return null;
    const mod = wurf[1] ? Number(wurf[1].replace(/\s|−/g, (c) => (c === "−" ? "-" : ""))) : 0;
    const pb = proficiencyBonusForCr(monster?.challengeRating);
    if (pb == null) return null;
    return mod + pb;
  }

  // Eine Waffenzeile des Bogens: Angriffsbonus, Schaden, Notizen.
  //
  // Hier stand der Schaden bisher nur halb richtig:
  //  * Vielseitige Waffen (Langschwert, Kampfstab, Streitaxt ...) haben zwei
  //    Schadenswuerfel - beidhaendig gefuehrt den groesseren. Der Datensatz
  //    kennt ihn als `twoHandedDamage`, der Bogen zeigte ihn nie.
  //  * Kampfkunst gilt fuer Moenchswaffen, nicht nur fuer den unbewaffneten
  //    Angriff: ein Moench der 11. Stufe schlaegt mit dem Kampfstab 1W8 statt
  //    1W6 und darf dabei Geschicklichkeit nehmen. Der Bogen rechnete stur
  //    mit Staerke und dem Waffenwuerfel.
  //
  // `ctx`: { mods: {strength, dexterity}, pb, monkLevel, kampfstile: [] }
  const WUERFEL = (s) => {
    const t = String(s || "").match(/^(\d*)W(\d+)$/i);
    return t ? { anzahl: Number(t[1] || 1), seiten: Number(t[2]) } : null;
  };
  // Groesser heisst: hoeherer Durchschnitt. 2W6 (7) schlaegt 1W10 (5,5).
  const wuerfelSchnitt = (s) => {
    const w = WUERFEL(s);
    return w ? w.anzahl * (w.seiten + 1) / 2 : 0;
  };

  const FERNKAMPF_OHNE_MUNITION = new Set(["srd-weapon-dart", "srd-weapon-net"]);
  function weaponLine(item, ctx = {}) {
    const st = item?.stats || {};
    const props = st.properties || [];
    const str = Number(ctx.mods?.strength) || 0;
    const dex = Number(ctx.mods?.dexterity) || 0;
    const pb = Number(ctx.pb) || 2;
    const kampfstile = ctx.kampfstile || [];

    // Fernkampfwaffe: alles mit "Munition" - und die beiden Fernkampfwaffen
    // ohne Munition, Wurfpfeil und Netz. Ohne sie bekam der Wurfpfeil das +2
    // des Kampfstils "Bogenschiessen" nicht.
    const fernkampf = props.includes("Munition") || FERNKAMPF_OHNE_MUNITION.has(item?.slug || item?.id);
    const finesse = props.includes("Finesse");
    const moenchswaffe = props.includes("Mönchswaffe");
    // Kampfkunst gilt nur ohne Ruestung und ohne Schild. `ohneRuestung`
    // fehlt bei Aufrufern, die es nicht wissen - dann bleibt es beim Bisherigen.
    const kampfkunst = moenchswaffe && ctx.ohneRuestung !== false ? martialArtsDie(ctx.monkLevel) : null;

    // Welches Attribut zaehlt:
    //  * Finesse-Waffen und Moenchswaffen mit Kampfkunst das bessere von beidem
    //    (der Wurfpfeil ist Finesse UND Fernkampfwaffe).
    //  * Uebrige Fernkampfwaffen immer Geschicklichkeit.
    //  * Alles Uebrige Staerke, Wurfwaffen eingeschlossen (die Wurfaxt fliegt
    //    mit Kraft, nicht mit Fingerspitzengefuehl).
    const abilityMod = (finesse || kampfkunst) ? Math.max(str, dex)
      : fernkampf ? dex
      : str;
    // Der Bonus einer magischen Waffe zaehlt auf Angriff UND Schaden.
    const magie = Number(st.magicBonus) || 0;
    const schadensMod = abilityMod + magie;

    // Wuerfel: Kampfkunst ersetzt den Waffenwuerfel, wenn sie besser ist
    // ("du darfst" - also nimmt man den groesseren).
    const notizen = [...props];
    let wuerfel = st.damage || "";
    let zweihand = st.twoHandedDamage || "";
    if (kampfkunst && wuerfelSchnitt(`1W${kampfkunst}`) > wuerfelSchnitt(wuerfel)) {
      wuerfel = `1W${kampfkunst}`;
      if (zweihand && wuerfelSchnitt(`1W${kampfkunst}`) >= wuerfelSchnitt(zweihand)) zweihand = "";
      notizen.push("Kampfkunst");
    }
    const wuerfelText = wuerfel && zweihand ? `${wuerfel}/${zweihand}` : wuerfel;

    // Kampfstil Duellieren: +2 Schaden, aber nur einhaendig und ohne zweite
    // Waffe - das kann der Bogen nicht wissen, deshalb steht es als Hinweis
    // in der Notizspalte statt stillschweigend im Schaden.
    if (kampfstile.includes("Duellieren") && !props.includes("Zweihändig") && !fernkampf) {
      notizen.push("Duellieren: +2 einhändig");
    }
    // Bogenschießen dagegen ist bedingungslos: +2 auf Fernkampfangriffe.
    const stilAngriff = (kampfstile.includes("Bogenschießen") && fernkampf) ? 2 : 0;
    if (stilAngriff) notizen.push("Bogenschießen: +2");

    // Der Uebungsbonus zaehlt nur bei Waffen, mit denen man geuebt ist.
    // `null` heisst "nicht entscheidbar" (magische und eigene Waffen ohne
    // Grundtyp im Datensatz) - dann bleibt es beim Uebungsbonus und es wird
    // nichts behauptet.
    const geuebt = weaponProficient(item, ctx.uebungen);
    if (geuebt === false) notizen.push("nicht geübt");

    // Ohne Schadenswuerfel (Netz) gibt es auch keinen Schaden - ein blosses
    // "+3" las sich, als richte das Netz drei Punkte an.
    const damage = wuerfelText
      ? [wuerfelText, st.damageType].filter(Boolean).join(" ")
        + (schadensMod ? ` ${schadensMod >= 0 ? "+" : ""}${schadensMod}` : "")
        + (st.bonusDamage ? ` + ${st.bonusDamage}` : "")
      : (st.bonusDamage || "");
    return {
      name: item?.name || "",
      attackBonus: abilityMod + (geuebt === false ? 0 : pb) + magie + stilAngriff,
      proficient: geuebt,
      damage,
      note: notizen.join(", "),
    };
  }

  // --- Konkrete Zahlen, die sich aus den Regeln ergeben -------------------
  // Der Uebungsbonus haengt beim Charakter an der Gesamtstufe, beim Monster
  // am Herausforderungsgrad. Beide Formeln stehen im SRD; hier stehen sie
  // einmal, statt an jeder Anzeigestelle neu gerechnet zu werden.
  function proficiencyBonus(level) {
    const n = Number(level);
    if (!Number.isFinite(n) || n < 1) return 2;
    return 2 + Math.floor((Math.min(n, 20) - 1) / 4);
  }

  // HG kommt als String und kann ein Bruch sein ("1/8"). Bis HG 4 ist der
  // Uebungsbonus 2, danach steigt er wie bei einem Charakter derselben Stufe.
  function crToNumber(cr) {
    if (cr == null) return null;
    const t = String(cr).trim();
    if (t.includes("/")) {
      const [a, b] = t.split("/").map(Number);
      return Number.isFinite(a) && Number.isFinite(b) && b ? a / b : null;
    }
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  }
  function proficiencyBonusForCr(cr) {
    const n = crToNumber(cr);
    if (n == null) return null;
    return n < 5 ? 2 : 2 + Math.floor((Math.ceil(n) - 1) / 4);
  }

  const mod = (score) => Math.floor((Number(score) - 10) / 2);
  const signed = (n) => (n >= 0 ? `+${n}` : String(n));

  // Zauberrettungswurf-SG und Zauberangriffsbonus einer Klasse. `abilityMod`
  // darf fehlen - dann kommt die Formel statt einer Zahl zurueck, denn ohne
  // Charakter gibt es keinen konkreten Wert, und eine erfundene Zahl waere
  // schlechter als die Formel.
  function spellcastingNumbers(classSlug, level, abilityMod, subclass) {
    const k = casterKontext(classSlug, subclass, level == null ? 1 : level);
    const ru = k.caster ? { caster: k.caster } : null;
    if (!ru || !ru.caster) return null;
    const ability = ABILITIES.find((a) => a.key === ru.caster.ability);
    const abk = ability ? ability.abk : ru.caster.ability;
    if (abilityMod == null || level == null) {
      return {
        ability: ability ? ability.de : ru.caster.ability, abk,
        saveDc: `8 + Übungsbonus + ${abk}-Modifikator`,
        attack: `Übungsbonus + ${abk}-Modifikator`,
        prepares: !!ru.caster.prepares,
      };
    }
    const pb = proficiencyBonus(level);
    return {
      ability: ability ? ability.de : ru.caster.ability, abk,
      saveDc: String(8 + pb + abilityMod),
      attack: signed(pb + abilityMod),
      prepares: !!ru.caster.prepares,
    };
  }

  // Mystische Arkana des Hexenmeisters: Zauber der Grade 6 bis 9, je einmal
  // pro lange Rast - sie laufen NICHT ueber die Paktplaetze, tauchen also in
  // WARLOCK[] nicht auf. Ohne diese Tabelle waere ein Hexenmeister auf Grad 5
  // gedeckelt, obwohl er bis Stufe 20 sehr wohl an Grad 9 kommt.
  const ARCANUM_LEVELS = { 6: 11, 7: 13, 8: 15, 9: 17 };

  // Hoechster Zaubergrad, den eine Klasse auf dieser Stufe wirken kann.
  // 0 = noch gar keine Zauberplaetze (nur Zaubertricks).
  function maxSpellLevelFor(classSlug, level, subclass) {
    if (!(Number(level) >= 1)) return 0;
    const fromSlots = spellSlotsFor(classSlug, level, subclass).reduce((m, count, i) => (count > 0 ? i + 1 : m), 0);
    if (classSlug !== "warlock") return fromSlots;
    const fromArcanum = Object.entries(ARCANUM_LEVELS)
      .reduce((m, [grade, need]) => (level >= need ? Math.max(m, Number(grade)) : m), 0);
    return Math.max(fromSlots, fromArcanum);
  }

  // Ab welcher Klassenstufe steht ein Zaubergrad zur Verfuegung? Gibt null
  // zurueck, wenn die Klasse ihn bis Stufe 20 nie erreicht. Wird gebraucht,
  // um in der Auswahl "ab Stufe 9" an einen noch nicht wirkbaren Zauber zu
  // schreiben, statt ihn stillschweigend wegzulassen.
  function levelForSpellLevel(classSlug, spellLevel) {
    if (!spellLevel) return 1;                       // Zaubertricks ab Stufe 1
    for (let lvl = 1; lvl <= 20; lvl++) {
      if (maxSpellLevelFor(classSlug, lvl) >= spellLevel) return lvl;
    }
    return null;
  }

  // Als WAS zaubert diese Klassenstufe?
  //
  // Normalerweise bringt die Klasse das Zauberwirken mit. Es gibt aber
  // Unterklassen, die es erst gewaehren - der Orden der ruchlosen Seele des
  // Bluthexers schliesst einen Pakt (js/data-subclass-casting.js). Dann gilt
  // nicht die Klassenstufe, sondern ihr Teil davon: ein Bluthexer auf Stufe 9
  // zaubert wie ein Hexenmeister auf Stufe 3.
  //
  // Alle Tabellenfunktionen gehen durch hier. Wer `subclass` nicht mitgibt,
  // bekommt das Verhalten von vorher - deshalb mussten die zwanzig
  // Aufrufstellen nicht alle angefasst werden, sondern nur die, die einen
  // Charakter in der Hand haben.
  function casterKontext(classSlug, subclass, level) {
    const r = rulesFor(classSlug);
    const n = Number(level);
    const stufe = Number.isFinite(n) ? n : 0;
    if (r?.caster) return { caster: r.caster, stufe, liste: classSlug };
    const t = (window.DND_SUBCLASS_CASTING || {})[subclass];
    if (!t || t.klasse !== classSlug) return { caster: null, stufe, liste: classSlug };
    if (stufe < (t.ab || 1)) return { caster: null, stufe: 0, liste: t.liste || classSlug };
    return {
      caster: t.caster,
      stufe: Math.max(1, Math.floor(stufe / (t.stufenteiler || 1))),
      liste: t.liste || classSlug,
      tricksWie: t.tricksWie, bekanntWie: t.bekanntWie,
    };
  }
  // Die Zauberliste, aus der eine Klassenstufe waehlt (beim Orden der
  // ruchlosen Seele die des Hexenmeisters).
  function spellListFor(classSlug, subclass) {
    return casterKontext(classSlug, subclass, 1).liste || classSlug;
  }

  function spellSlotsFor(classSlug, level, subclass) {
    const k = casterKontext(classSlug, subclass, level);
    const r = k.caster ? { caster: k.caster } : null;
    if (!r || !r.caster) return [];
    level = k.stufe;
    // Stufe 0 heisst "diese Klasse ist noch gar nicht dabei" und muss leer
    // bleiben. Wurde sie frueher auf 1 hochgeklemmt, meldete die Zeitleiste
    // auf Stufe 1 keinen neuen Zaubergrad - sie verglich Stufe 1 mit einer
    // Stufe 0, die dieselben Plaetze auswies.
    const n = Number(level);
    if (!Number.isFinite(n) || n < 1) return new Array(9).fill(0);
    const lvl = Math.max(1, Math.min(20, n));
    if (r.caster.type === "warlock") {
      const [count, maxLevel] = WARLOCK[lvl - 1];
      const arr = new Array(9).fill(0);
      arr[maxLevel - 1] = count;
      return arr;
    }
    const table = SPELL_SLOTS[r.caster.type] || FULL;
    const row = table[lvl - 1] || [];
    return Array.from({ length: 9 }, (_, i) => row[i] || 0);
  }

  // Homebrew-Zauberklassen leihen sich die Fortschrittstabelle einer
  // SRD-Klasse (js/data-class-spelllists.js). Ohne das hatten vierzehn
  // Klassen null Zaubertricks und keine Obergrenze fuer bekannte Zauber.
  function geliehen(classSlug, feld) {
    const t = (window.DND_CLASS_CASTING || {})[classSlug];
    return t && t[feld] ? t[feld] : null;
  }
  function cantripsFor(classSlug, level, subclass) {
    const k = casterKontext(classSlug, subclass, level);
    const t = CANTRIPS[classSlug] || CANTRIPS[geliehen(classSlug, "tricksWie")] || CANTRIPS[k.tricksWie];
    if (!t || !k.caster) return t ? t[Math.max(1, Math.min(20, k.stufe)) - 1] : 0;
    return t[Math.max(1, Math.min(20, k.stufe)) - 1];
  }
  // Für Klassen mit fester "bekannte Zauber"-Liste kommt die Zahl aus der
  // Tabelle. Für Klassen, die stattdessen täglich vorbereiten (prepares:
  // true - Kleriker/Druide/Paladin/Magier), gilt PHB-Regel Attributsmod +
  // Klassenstufe (mind. 1) - dafür muss `abilityMod` mitgegeben werden.
  // Ohne `abilityMod` bleibt der Rückgabewert wie bisher `null`
  // ("vorbereitete Zauber nach Regelwerk", keine erzwungene Obergrenze).
  function spellsKnownFor(classSlug, level, abilityMod, subclass) {
    const k = casterKontext(classSlug, subclass, level);
    const t = SPELLS_KNOWN[classSlug] || SPELLS_KNOWN[geliehen(classSlug, "bekanntWie")] || SPELLS_KNOWN[k.bekanntWie];
    if (t) return t[Math.max(1, Math.min(20, k.stufe)) - 1];
    const r = rulesFor(classSlug);
    if (r?.caster?.prepares && typeof abilityMod === "number") {
      const lvl = Math.max(1, Math.min(20, level));
      // Halbzauberer (Paladin) bereiten Attributsmodifikator + HALBE
      // Klassenstufe vor, nicht die volle - sonst duerfte ein Paladin auf
      // Stufe 20 mit Charisma +5 fuenfundzwanzig statt fuenfzehn Zauber
      // vorbereiten.
      const stufenanteil = (r.caster.type === "half" || r.caster.type === "artificer") ? Math.floor(lvl / 2) : lvl;
      return Math.max(1, abilityMod + stufenanteil);
    }
    return null;
  }

  // --- Was eine einzelne Klassenstufe an Zaubern bringt ---------------------
  //
  // Die Zauberwahl im Assistenten lief frueher ueber EINEN Schirm mit dem
  // ganzen Vorrat bis Stufe 20. Gewaehlt wird aber je Klassenstufe, und nur
  // so laesst sich sagen, was auf welcher Stufe dazukam. `spellGainFor`
  // beantwortet genau das fuer eine Stufe: wie viele Zaubertricks und wie
  // viele Zauber neu dazukommen, welcher Grad jetzt hoechstens geht und
  // welche Grade neu hinzukommen.
  //
  // `zauber === null` heisst "keine feste Zahl": Kleriker, Druide und Paladin
  // greifen auf die ganze Klassenliste zu. Der Magier hat sein Zauberbuch,
  // alle uebrigen die Spalte "bekannte Zauber" ihrer Klassentabelle.
  function spellGainFor(classSlug, level, subclass) {
    const lvl = Math.max(1, Math.min(20, Number(level) || 1));
    const vorher = lvl - 1;
    const trickeJetzt = cantripsFor(classSlug, lvl, subclass) || 0;
    const trickeVor = vorher >= 1 ? (cantripsFor(classSlug, vorher, subclass) || 0) : 0;
    const buchJetzt = spellbookSizeFor(classSlug, lvl);
    let zauber = null;
    if (buchJetzt != null) {
      const buchVor = vorher >= 1 ? spellbookSizeFor(classSlug, vorher) : 0;
      zauber = Math.max(0, buchJetzt - (buchVor || 0));
    } else {
      const jetzt = spellsKnownFor(classSlug, lvl, undefined, subclass);
      if (jetzt != null) {
        const vor = vorher >= 1 ? (spellsKnownFor(classSlug, vorher, undefined, subclass) || 0) : 0;
        zauber = Math.max(0, jetzt - vor);
      }
    }
    const grad = maxSpellLevelFor(classSlug, lvl, subclass) || 0;
    const gradVor = vorher >= 1 ? (maxSpellLevelFor(classSlug, vorher, subclass) || 0) : 0;
    return {
      classSlug, subclass: subclass || "", level: lvl,
      tricks: Math.max(0, trickeJetzt - trickeVor),
      zauber,
      maxGrad: grad,
      neueGrade: Array.from({ length: Math.max(0, grad - gradVor) }, (_, i) => gradVor + 1 + i),
    };
  }

  // Alle Klassenstufen, auf denen es ueberhaupt etwas zu waehlen gibt - in der
  // Reihenfolge, in der der Assistent sie zeigt. Stufen ohne neuen Trick,
  // ohne neuen Zauber und ohne neuen Grad fallen weg: ein leerer Schirm waere
  // nur ein Klick ohne Inhalt.
  function spellPlanFor(entries) {
    const out = [];
    for (const e of entries || []) {
      if (!casterKontext(e.classSlug, e.subclass, e.level).caster) continue;
      for (let lvl = 1; lvl <= Math.min(20, e.level); lvl++) {
        const g = spellGainFor(e.classSlug, lvl, e.subclass);
        const etwas = g.tricks > 0 || (g.zauber == null ? g.neueGrade.length > 0 : g.zauber > 0);
        if (etwas) out.push(g);
      }
    }
    return out;
  }

  // --- Zauberwahl je Klassenstufe -----------------------------------------
  //
  // Gewaehlt wird je KLASSENSTUFE, nicht in einem Topf: die Auswahl liegt
  // unter `spellPicks["wizard:3"]`. Nur so laesst sich sagen, was auf welcher
  // Stufe dazukam - und nur so stimmt die Zahl, die im Kasten des Schirms
  // steht. `knownSpellIds` bleibt die Vereinigung; alles andere im Projekt
  // liest dieses Feld (Bogen, Vorbereiten-Dialog, Abgleich).
  //
  // Dieselbe Buchfuehrung brauchen zwei Stellen: der Assistent bei der
  // Erstellung und der Stufenaufstieg. Sie steht deshalb hier und nicht in
  // einer der beiden Ansichten.
  const spellPicksKey = (classSlug, level) => `${classSlug}:${level}`;
  function spellPicksOf(obj, classSlug, level) {
    return [...((((obj || {}).spellPicks || {})[spellPicksKey(classSlug, level)]) || [])];
  }
  function spellGradeOf(slug) {
    const s = (window.DND_DATA?.spells || []).find((x) => x.slug === slug);
    return s ? s.level : 0;
  }
  function rebuildKnownSpells(obj) {
    const out = [];
    for (const liste of Object.values(obj.spellPicks || {})) {
      for (const slug of liste) if (!out.includes(slug)) out.push(slug);
    }
    // Was die Umstellung nicht unterbringen konnte, bleibt im Vorrat statt
    // still zu verschwinden - der Schirm zeigt es abgeblendet an.
    for (const slug of obj.spellPicksRest || []) if (!out.includes(slug)) out.push(slug);
    obj.knownSpellIds = out;
  }
  function setSpellPicks(obj, classSlug, level, liste) {
    obj.spellPicks = { ...(obj.spellPicks || {}) };
    const key = spellPicksKey(classSlug, level);
    const sauber = [...new Set(liste)];
    if (sauber.length) obj.spellPicks[key] = sauber;
    else delete obj.spellPicks[key];
    rebuildKnownSpells(obj);
  }
  // Charaktere und Entwuerfe aus der Zeit vor der stufenweisen Wahl haben nur
  // `knownSpellIds`. Die Zauber werden deshalb einmalig auf die Stufen
  // verteilt: Zaubertricks in die Trick-Kontingente, Zauber in die erste
  // Stufe, deren Grad reicht und die noch Platz hat. Was nirgends passt,
  // bleibt als Rest liegen und steht abgeblendet da - weggeworfen wird
  // nichts.
  function migrateSpellPicks(obj, entries) {
    if (obj.spellPicks) return;
    obj.spellPicks = {};
    const rest = [...(obj.knownSpellIds || [])];
    const nimm = (pruefen) => {
      const i = rest.findIndex(pruefen);
      return i < 0 ? null : rest.splice(i, 1)[0];
    };
    for (const g of spellPlanFor(entries)) {
      const liste = [];
      for (let i = 0; i < g.tricks; i++) {
        const slug = nimm((sl) => spellGradeOf(sl) === 0);
        if (slug) liste.push(slug); else break;
      }
      const platz = g.zauber == null ? rest.length : g.zauber;
      for (let i = 0; i < platz; i++) {
        const slug = nimm((sl) => { const gr = spellGradeOf(sl); return gr > 0 && gr <= g.maxGrad; });
        if (slug) liste.push(slug); else break;
      }
      if (liste.length) obj.spellPicks[spellPicksKey(g.classSlug, g.level)] = liste;
    }
    obj.spellPicksRest = rest;
    rebuildKnownSpells(obj);
  }

  // --- Zauberbuch des Magiers ---------------------------------------------
  //
  // Der Magier ist der einzige Vorbereiter mit einer echten Obergrenze fuer
  // seinen Vorrat. Kleriker, Druide und Paladin greifen auf die gesamte
  // Klassenliste zu und bereiten daraus taeglich vor - ihr Vorrat ist
  // unbegrenzt. Der Magier dagegen kann nur vorbereiten, was in seinem
  // Zauberbuch steht, und das fuellt sich nach PHB so:
  //
  //   Stufe 1              sechs Zauber des 1. Grades
  //   je weitere Stufe     zwei Zauber freier Wahl
  //
  // Dazu kommen abgeschriebene Schriftrollen und gefundene Zauberbuecher -
  // die sind Spielverlauf und keine Regelzahl, deshalb stehen sie hier nicht.
  // Das sind also 6 + 2 * (Stufe - 1): auf Stufe 5 vierzehn Zauber, von denen
  // ein Magier mit Intelligenz 16 acht vorbereiten darf. Vorher kannte die
  // App nur die Vorbereitungszahl und nannte sie "bekannte Zauber" - beim
  // Magier das falsche Wort und eine zu kleine Zahl.
  const SPELLBOOK = {
    wizard: { start: 6, jeStufe: 2 },
  };
  function spellbookSizeFor(classSlug, level) {
    const t = SPELLBOOK[classSlug] || SPELLBOOK[geliehen(classSlug, "bekanntWie")];
    if (!t) return null;
    const lvl = Math.max(1, Math.min(20, level || 1));
    return t.start + t.jeStufe * (lvl - 1);
  }

  // Einzelne von Hintergründen referenzierte Gegenstände fehlen im
  // Kompendium – damit die Ausrüstungsliste nicht Einträge verschluckt,
  // gibt es hier lesbare Ersatznamen.
  const ITEM_NAME_FALLBACK = {
    "holy-symbol": "Heiliges Symbol",
  };

  // Hintergründe verweisen auf Kurz-Slugs ("shortsword"), das Item-Kompendium
  // nutzt Präfixe ("srd-weapon-shortsword") – hier zusammenführen. Findet sich
  // nichts, wird ein Platzhalter mit lesbarem Namen erzeugt statt null.
  // --- Zaubervorrat und was davon gerade gilt -----------------------------
  //
  // Das Modell hat zwei Ebenen, und die auseinanderzuhalten ist der ganze
  // Punkt:
  //
  //   VORRAT      `character.knownSpellIds` - alles, was im Assistenten
  //               ausgewaehlt wurde. Bewusst der gesamte Zaubervorrat der
  //               Klasse bis Stufe 20, damit sich ein Charakter im Voraus
  //               planen laesst. Diese Liste aendert sich beim Auf- und
  //               Absteigen NICHT.
  //   BEREIT      `character.preparedSpellIds` - die Teilmenge, die auf der
  //               JETZIGEN Stufe tatsaechlich zur Verfuegung steht. Sie ist
  //               durch zwei Dinge begrenzt: die Zahl der Zauber, die die
  //               Klasse auf dieser Stufe kennt bzw. vorbereiten darf, und
  //               den hoechsten Zaubergrad, fuer den es ueberhaupt einen
  //               Platz gibt.
  //
  // Frueher gab es nur den Vorrat: der Bogen nahm daraus stumm die ersten
  // wirkbaren Zauber, und wer eine Stufe hoch- oder runterging, sah nirgends,
  // was sich dadurch an seiner Auswahl aendert. Genau das macht diese
  // Funktion sichtbar.
  // --------------------------------------------- Zauber aus fremden Listen
  // Drei Merkmale geben Zugriff auf Zauber ANDERER Klassen. Sie gelten als
  // Zauber der eigenen Klasse und zaehlen nicht gegen deren Kontingent:
  //
  //   Pakt des Buches (Hexenmeister ab 3)      drei Zaubertricks, jede Liste
  //   Buch der Uralten Geheimnisse (Anrufung)  zwei Rituale des 1. Grades
  //   Magische Geheimnisse (Barde 10/14/18)    je zwei Zauber, jede Liste
  //
  // Bisher gab es dafuer nur den Merkmalstext. Der Zaubervorrat filterte
  // ueberall hart auf die eigene Klassenliste - ein Hexenmeister mit dem
  // Pakt des Buches bekam also nie einen fremden Zaubertrick zu Gesicht, und
  // selbst ein von Hand eingetragener waere in spellSelection wieder
  // herausgefallen.
  function hatMerkmalswahl(character, name) {
    for (const wahl of Object.values(character?.featureChoices || {})) {
      if (Array.isArray(wahl) ? wahl.includes(name) : wahl === name) return true;
    }
    return false;
  }

  // Die offenen Gewaehrungen eines Charakters - was er waehlen darf, woher
  // es kommt und welche Zauber dafuer in Frage kommen.
  function extraSpellGrants(character) {
    const out = [];
    for (const e of cappedEntries(character)) {
      if (e.classSlug === "warlock") {
        if (e.level >= 3 && hatMerkmalswahl(character, "Pakt des Buches")) {
          out.push({
            key: "warlock:buch", classSlug: "warlock", anzahl: 3,
            label: "Buch der Schatten", quelle: "Pakt des Buches",
            hinweis: "Drei Zaubertricks aus der Liste einer beliebigen Klasse. Sie gelten als Zaubertricks des Hexenmeisters und zählen nicht gegen deine eigenen.",
            passt: (sp) => sp.level === 0,
          });
        }
        if (e.level >= 2 && hatMerkmalswahl(character, "Buch der Uralten Geheimnisse")) {
          out.push({
            key: "warlock:rituale", classSlug: "warlock", anzahl: 2,
            label: "Uralte Geheimnisse", quelle: "Schauerliche Anrufung",
            hinweis: "Zwei Rituale des 1. Grades aus der Liste einer beliebigen Klasse. Du wirkst sie ausschließlich als Ritual, nicht über Zauberplätze.",
            passt: (sp) => sp.level === 1 && !!sp.mechanics?.rit,
          });
        }
      }
      if (e.classSlug === "bard") {
        const maxGrad = maxSpellLevelFor("bard", e.level) || 0;
        for (const stufe of [10, 14, 18]) {
          if (e.level < stufe) continue;
          out.push({
            key: `bard:geheimnisse:${stufe}`, classSlug: "bard", anzahl: 2,
            label: `Magische Geheimnisse (Stufe ${stufe})`, quelle: "Magische Geheimnisse",
            hinweis: `Zwei Zauber aus der Liste einer beliebigen Klasse, bis Grad ${maxGrad}. Sie gelten als Bardenzauber und zählen nicht gegen die Zahl bekannter Zauber.`,
            passt: (sp) => sp.level <= maxGrad,
          });
        }
      }
    }
    return out;
  }

  // --- Erweiterte Zauberlisten der Unterklassen ---------------------------
  //
  // Der Jenseitige Patron gibt dem Hexenmeister Zauber, die seine Klasse
  // sonst nicht kennt (der Unhold etwa Feuerball); Domaenen, Eide und
  // Zirkel geben Zauber, die STETS vorbereitet sind. Beides stand nirgends:
  // der Vorrat wurde ueberall hart auf `spell.classes` gefiltert, und bei
  // Feuerball steht da nur Zauberer und Magier. Die Listen liegen in
  // js/data-subclass-spells.js.
  //
  // Welche Wahl getroffen wurde (die Landschaft des Zirkels), steht in
  // `featureChoices` - unter einem Schluessel, der Klasse und Stufe enthaelt,
  // deshalb wird ueber die Werte gesucht.
  function merkmalsWahlAus(character, moeglich) {
    for (const wahl of Object.values(character?.featureChoices || {})) {
      for (const w of Array.isArray(wahl) ? wahl : [wahl]) {
        if (w && Object.prototype.hasOwnProperty.call(moeglich, w)) return w;
      }
    }
    return null;
  }

  function subclassSpellSets(character) {
    const tabelle = window.DND_SUBCLASS_SPELLS || {};
    const out = [];
    for (const e of cappedEntries(character)) {
      const eintrag = tabelle[e.subclass];
      if (!eintrag || eintrag.klasse !== e.classSlug) continue;
      const slugs = new Set();
      const sammle = (von, grenze) => {
        for (const [schwelle, liste] of Object.entries(von || {})) {
          if (Number(schwelle) <= grenze) for (const sl of liste) slugs.add(sl);
        }
      };
      // Patronzauber: verfuegbar, sobald der Grad wirkbar ist.
      sammle(eintrag.nachGrad, maxSpellLevelFor(e.classSlug, e.level) || 0);
      // Domaenen-, Eid- und Zirkelzauber: ab der Klassenstufe.
      sammle(eintrag.nachStufe, e.level);
      if (eintrag.nachWahl) {
        const wahl = merkmalsWahlAus(character, eintrag.nachWahl);
        if (wahl) sammle(eintrag.nachWahl[wahl], e.level);
      }
      if (!slugs.size) continue;
      out.push({ classSlug: e.classSlug, subclass: e.subclass, art: eintrag.art, quelle: eintrag.quelle, slugs });
    }
    return out;
  }

  // Die Slugs, die eine Klasse ueber ihre Unterklasse zusaetzlich WAEHLEN
  // darf (Patronzauber). Der Assistent braucht das fuer seine Auswahlliste.
  function expandedSpellSlugs(character, classSlug) {
    const out = new Set();
    for (const satz of subclassSpellSets(character)) {
      if (satz.art !== "erweitert" || (classSlug && satz.classSlug !== classSlug)) continue;
      for (const sl of satz.slugs) out.add(sl);
    }
    return out;
  }

  // Die Zauber, die ohne Vorbereitung dauerhaft gelten (Domaene, Eid, Zirkel).
  function alwaysPreparedSpells(character, classSlug) {
    const alle = window.DND_DATA?.spells || [];
    const out = [];
    for (const satz of subclassSpellSets(character)) {
      if (satz.art !== "immer" || (classSlug && satz.classSlug !== classSlug)) continue;
      for (const sl of satz.slugs) {
        const sp = alle.find((x) => x.slug === sl);
        if (sp && !out.some((x) => x.slug === sp.slug)) out.push(sp);
      }
    }
    return out.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, "de"));
  }

  // Was tatsaechlich gewaehlt ist, auf das Erlaubte begrenzt: ein von Hand
  // veraenderter Datensatz soll weder Fantasiezauber noch mehr als die
  // zustehende Zahl einschleusen.
  function extraSpellsFor(character, grant) {
    const alle = window.DND_DATA?.spells || [];
    const out = [];
    for (const slug of (character?.extraSpells || {})[grant.key] || []) {
      if (out.length >= grant.anzahl) break;
      const sp = alle.find((x) => x.slug === slug);
      if (sp && grant.passt(sp) && !out.some((x) => x.slug === sp.slug)) out.push(sp);
    }
    return out;
  }

  function spellSelection(character, mods) {
    const D = window.DND_DATA;
    if (!D) return [];
    const entries = cappedEntries(character);
    const vorrat = new Set(character?.knownSpellIds || []);
    // Kein `preparedSpellIds` am Charakter (aelterer Datensatz): dann gilt
    // weiterhin, was der Bogen bisher tat - alles Wirkbare aus dem Vorrat.
    const bereitGesetzt = Array.isArray(character?.preparedSpellIds);
    const bereit = new Set(bereitGesetzt ? character.preparedSpellIds : []);

    return entries.map((e) => {
      // Zauberwirken kann auch von der Unterklasse kommen (Orden der
      // ruchlosen Seele) - dann zaubert die Klasse mit einem Teil ihrer Stufe.
      const kontext = casterKontext(e.classSlug, e.subclass, e.level);
      const ru = kontext.caster ? { caster: kontext.caster } : rulesFor(e.classSlug);
      if (!ru?.caster) return null;
      const cls = (D.classes || []).find((c) => c.slug === e.classSlug);
      const abilityMod = typeof mods?.[ru.caster.ability] === "number" ? mods[ru.caster.ability] : undefined;

      const maxGrad = maxSpellLevelFor(e.classSlug, e.level, e.subclass);
      const maxTricks = cantripsFor(e.classSlug, e.level, e.subclass) || 0;
      const maxZauber = spellsKnownFor(e.classSlug, e.level, abilityMod, e.subclass);
      // Aus welcher Liste darf diese Klassenstufe waehlen?
      const listenSlug = spellListFor(e.classSlug, e.subclass);

      // Die Unterklasse kann die Klassenliste erweitern (Patronzauber) - was
      // dort steht, gehoert in den Vorrat, auch wenn `spell.classes` die
      // Klasse nicht nennt.
      const erweitert = expandedSpellSlugs(character, e.classSlug);
      const pool = (D.spells || [])
        .filter((sp) => vorrat.has(sp.slug)
          && ((sp.classes || []).includes(listenSlug) || (sp.classes || []).includes(e.classSlug) || erweitert.has(sp.slug)))
        .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, "de"));

      const wirkbar = (sp) => sp.level === 0 || sp.level <= maxGrad;
      const istBereit = (sp) => (bereitGesetzt ? bereit.has(sp.slug) : wirkbar(sp));

      const tricks = pool.filter((sp) => sp.level === 0);
      const zauber = pool.filter((sp) => sp.level > 0);

      // Zauber aus fremden Listen. Sie stehen nicht im Vorrat der Klasse und
      // gehen deshalb an den Kappen vorbei - genau so, wie das Regelwerk es
      // sagt ("zaehlen nicht gegen die Zahl bekannter Zauber").
      const grants = extraSpellGrants(character).filter((g) => g.classSlug === e.classSlug);
      // Domaenen-, Eid- und Zirkelzauber zaehlen genauso nicht gegen die
      // Kappen: sie sind stets vorbereitet, nicht gewaehlt.
      const immer = alwaysPreparedSpells(character, e.classSlug);
      const extra = [...grants.flatMap((g) => extraSpellsFor(character, g)), ...immer]
        .filter((sp, i, a) => a.findIndex((x) => x.slug === sp.slug) === i)
        .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, "de"));

      return {
        grants, extra, immer,
        erweitert,
        extraTricks: extra.filter((sp) => sp.level === 0),
        extraZauber: extra.filter((sp) => sp.level > 0),
        classSlug: e.classSlug,
        subclass: e.subclass || "",
        className: cls?.name || e.classSlug,
        classLevel: e.level,
        // Hat der Charakter ueberhaupt eine eigene Auswahl getroffen?
        eigeneAuswahl: bereitGesetzt,
        // "vorbereitet" beim Kleriker, "bekannt" beim Barden - die Anzeige
        // soll das Wort benutzen, das am Spieltisch faellt.
        bereitet: !!ru.caster.prepares,
        ability: ru.caster.ability,
        maxSpellLevel: maxGrad,
        maxCantrips: maxTricks,
        maxKnown: maxZauber,
        // Obergrenze des VORRATS - nur der Magier hat eine (sein Zauberbuch).
        // Bei allen anderen bleibt sie null: Kleriker und Druide greifen auf
        // die ganze Klassenliste zu, Barde und Zauberer haben die Grenze
        // schon in `maxKnown`.
        maxVorrat: spellbookSizeFor(e.classSlug, e.level),
        pool,
        tricks,
        zauber,
        // Was jetzt gilt.
        bereitTricks: tricks.filter(istBereit),
        bereitZauber: zauber.filter((sp) => istBereit(sp) && wirkbar(sp)),
        // Im Vorrat, aber auf dieser Stufe (noch) nicht wirkbar - kein Fehler,
        // sondern die Vormerkung fuer spaeter.
        nochNicht: zauber.filter((sp) => !wirkbar(sp)),
        // Angehakt, obwohl der Grad nicht reicht: passiert beim Absteigen.
        ueberGrad: zauber.filter((sp) => istBereit(sp) && !wirkbar(sp)),
        wirkbar,
        istBereit,
      };
    }).filter(Boolean).map((a) => ({
      ...a,
      zuVieleTricks: Math.max(0, a.bereitTricks.length - a.maxCantrips),
      zuVieleZauber: a.maxKnown == null ? 0 : Math.max(0, a.bereitZauber.length - a.maxKnown),
      freieTricks: Math.max(0, a.maxCantrips - a.bereitTricks.length),
      freieZauber: a.maxKnown == null ? null : Math.max(0, a.maxKnown - a.bereitZauber.length),
    }));
  }

  // Eine regelkonforme Vorauswahl aus dem Vorrat: erst Zaubertricks, dann die
  // wirkbaren Zauber nach Grad absteigend (die staerksten zuerst), jeweils bis
  // die Kappe voll ist. Das ist der Vorschlag, den der Assistent setzt und den
  // der Auswahl-Dialog als "Vorschlag einsetzen" anbietet.
  function suggestPrepared(character, mods) {
    const out = [];
    for (const a of spellSelection(character, mods)) {
      out.push(...a.tricks.slice(0, a.maxCantrips).map((sp) => sp.slug));
      const wirkbare = a.zauber.filter(a.wirkbar).sort((x, y) => y.level - x.level || x.name.localeCompare(y.name, "de"));
      const grenze = a.maxKnown == null ? wirkbare.length : a.maxKnown;
      out.push(...wirkbare.slice(0, grenze).map((sp) => sp.slug));
    }
    return [...new Set(out)];
  }

  // Die Zauber, die auf dem Bogen und im Spiel tatsaechlich zaehlen.
  function activeSpells(character, mods) {
    const out = [];
    for (const a of spellSelection(character, mods)) {
      // Ohne eigene Auswahl (aelterer Datensatz) bleibt es beim bisherigen
      // Verhalten: alles Wirkbare aus dem Vorrat kommt auf den Bogen, ohne
      // Kappe. Die Kappe gilt erst, wenn jemand selbst vorbereitet hat -
      // sonst verschwaenden Zauber vom Bogen, die dort bisher standen.
      // Zauber aus fremden Listen gelten immer - sie sind weder vorbereitet
      // noch abwaehlbar, sondern gehoeren dem Charakter dauerhaft.
      out.push(...(a.extra || []));
      if (!a.eigeneAuswahl) {
        out.push(...a.bereitTricks, ...a.bereitZauber);
        continue;
      }
      out.push(...a.bereitTricks.slice(0, a.maxCantrips));
      out.push(...(a.maxKnown == null ? a.bereitZauber : a.bereitZauber.slice(0, a.maxKnown)));
    }
    // Ein Zauber, den zwei Klassen fuehren, steht nur einmal auf dem Bogen.
    const gesehen = new Set();
    return out.filter((sp) => (gesehen.has(sp.slug) ? false : (gesehen.add(sp.slug), true)))
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, "de"));
  }

  function resolveItem(slug) {
    const items = window.DND_DATA?.items || [];
    const hit =
      items.find((i) => i.slug === slug) ||
      items.find((i) => i.slug.endsWith("-" + slug)) ||
      items.find((i) => i.slug.replace(/^srd-(weapon|armor|gear|tool)-/, "") === slug);
    if (hit) return hit;
    const name =
      ITEM_NAME_FALLBACK[slug] ||
      slug.replace(/^srd-(weapon|armor|gear|tool|magic)-/, "").replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
    return { slug, id: slug, name, category: "Ausrüstung", rarity: "common", cost: "-", weight: "-", description: "", stats: {}, isPlaceholder: true };
  }

  // --- Traglast -------------------------------------------------------------
  // Gewichte stehen in den Daten als Text mit deutschem Dezimalkomma
  // ("1,8 kg") und "-" für gewichtslose Einträge.
  function parseWeightKg(value) {
    if (typeof value === "number") return Number.isFinite(value) ? value : 0;
    if (!value) return 0;
    const m = String(value).replace(",", ".").match(/-?\d+(\.\d+)?/);
    return m ? Math.max(0, parseFloat(m[0])) : 0;
  }

  // Größenmodifikator auf die Tragkraft (PHB): winzige Kreaturen tragen die
  // Hälfte, große das Doppelte usw.
  const SIZE_CARRY_FACTOR = {
    "Winzig": 0.5, "Klein": 1, "Mittelgroß": 1, "Groß": 2, "Riesig": 4, "Gigantisch": 8,
  };

  // Tragkraft nach deutscher Ausgabe: Stärkewert × 7,5 kg. Die Schwellen für
  // "belastet" (×2,5) und "stark belastet" (×5) stammen aus der optionalen
  // Belastungsregel und werden hier immer mitgeliefert - die Anzeige
  // entscheidet, ob sie genutzt werden.
  function carryCapacity(strScore, size) {
    const f = SIZE_CARRY_FACTOR[size] ?? 1;
    const str = Math.max(1, strScore || 1);
    return {
      max: str * 7.5 * f,
      encumbered: str * 2.5 * f,
      heavilyEncumbered: str * 5 * f,
    };
  }

  // Belastung: was das getragene Gewicht die Bewegungsrate kostet.
  //
  // Die Traglastanzeige im Inventar warnt seit jeher "belastet - Bewegung
  // -3 m" bzw. "stark belastet - Bewegung -6 m". Auf dem Bogen stand daneben
  // unveraendert die volle Bewegungsrate: zwei Anzeigen, die einander
  // widersprachen. Die Zahl ist gerechnet, also gilt sie auch.
  //
  // (Das ist die Belastungsvariante des SRD - 5 bzw. 10 Fuss weniger. Die App
  // rechnet sie ohnehin schon aus und zeigt sie an; sie hier wegzulassen
  // hiesse nur, sie halb anzuwenden.)
  function encumbrance(character, strScore, size) {
    const cap = carryCapacity(strScore, size);
    const getragen = inventoryWeight(character?.inventory);
    if (getragen > cap.heavilyEncumbered) return { stufe: "stark", abzug: 6, getragen, cap };
    if (getragen > cap.encumbered) return { stufe: "leicht", abzug: 3, getragen, cap };
    return { stufe: null, abzug: 0, getragen, cap };
  }

  // --- Was darf bei der Erstellung ueberhaupt gekauft werden? -------------
  // Magische Gegenstaende vergibt die Spielleitung, sie sind keine Wahl bei
  // der Charaktererstellung. Uebrig bleibt gewoehnliche, kaeufliche Ausruestung.
  const MUNDANE_CATEGORIES = ["Waffe", "Rüstung", "Werkzeug", "Ausrüstung", "Munition"];
  function isStarterItem(item) {
    if (!item) return false;
    // "common" allein genuegt nicht: auch Traenke und Ringe koennen common sein.
    return (item.rarity || "common") === "common" && MUNDANE_CATEGORIES.includes(item.category);
  }

  // Preisangaben stehen als Text da ("10 GM", "1 SM", "-"). Fuer die
  // Budgetrechnung in Goldmuenzen umrechnen; unbepreistes gilt als 0.
  const COIN_IN_GP = { KM: 0.01, SM: 0.1, EM: 0.5, GM: 1, PM: 10 };
  function itemCostGp(item) {
    const m = /([\d.,]+)\s*(KM|SM|EM|GM|PM)/i.exec(item?.cost || "");
    if (!m) return 0;
    const value = parseFloat(m[1].replace(/\./g, "").replace(",", "."));
    if (!Number.isFinite(value)) return 0;
    return value * (COIN_IN_GP[m[2].toUpperCase()] ?? 0);
  }

  // Summe aller getragenen Gegenstände. `resolveItem` liefert nie null, für
  // unbekannte Slugs kommt ein Platzhalter mit weight "-" zurück -> 0 kg.
  function inventoryWeight(inventory) {
    let total = 0;
    for (const entry of inventory || []) {
      const item = resolveItem(entry.itemSlug);
      total += parseWeightKg(item?.weight) * Math.max(1, entry.quantity || 1);
    }
    return total;
  }

  return {
    ABILITIES, SKILLS, LANGUAGES, ALIGNMENTS, ALIGNMENT_INFO, languageAllowance,
    RACE_PHYSIQUE, physiqueFor,
    STANDARD_ARRAY, POINT_BUY_COSTS, POINT_BUY_BUDGET,
    raceAbilityChoiceFor, raceSkillChoicesFor, raceHpPerLevel, raceProficiencies, initiativeBonus, raceAbilityTotals, raceFeatSlotFor,
    subclassHpPerLevel, extraHpFor, maxHpFor,
    CLASS_RULES, SPELL_SLOTS, ARMOR_LABELS, RACE_LANGUAGES, RACE_LANGUAGE_FALLBACK, BACKGROUND_LANGUAGE_CHOICES,
    MULTICLASS_PREREQ, MULTICLASS_PROFS, STARTING_GOLD,
    skillByName, rulesFor, spellSlotsFor,
    proficiencyBonus, proficiencyBonusForCr, crToNumber, spellcastingNumbers, abilityMod: mod, signed,
    unarmedStrike, martialArtsDie, weaponLine, weaponClass, weaponProficient, armorClass, armorSpeedPenalty, monsterAttackBonus,
    classScaling, scalingTable, STUFENWERTE,
    expertiseSkills, expertiseTools, halfProficiencyFor, skillProficiencyBonus,
    cantripsFor, spellsKnownFor, spellbookSizeFor, spellGainFor, spellPlanFor, resolveItem,
    spellPicksKey, spellPicksOf, spellGradeOf, rebuildKnownSpells, setSpellPicks, migrateSpellPicks,
    spellSelection, suggestPrepared, activeSpells,
    extraSpellGrants, extraSpellsFor, hatMerkmalswahl,
    subclassSpellSets, expandedSpellSlugs, alwaysPreparedSpells,
    casterKontext, spellListFor,
    maxSpellLevelFor, levelForSpellLevel,
    isStarterItem, itemCostGp,
    classEntries, cappedEntries, totalLevel, hitDieFor,
    levelPathOf, entriesFromPath, levelEvent,
    meetsMulticlassPrereq, prereqLabel, multiclassEligibility,
    hitPointsFor, finalAbilityScore, casterLevelOf, multiclassSpellSlots, pactSlots,
    sorceryPointsFor, metamagicOf,
    ASI_LEVELS_DEFAULT, asiLevelsFor, asiSlotsFor, slotKeysFor, asiBonusTotals, startingGoldFor,
    featBonusTotals, featHpPerLevel, featsOf, featAllowed,
    M_PER_FOOT, metersFromFeet, formatMeters, speedText, numberFromMeters,
    parseWeightKg, carryCapacity, inventoryWeight, encumbrance,
  };
})();
