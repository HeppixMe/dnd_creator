// Zauberlisten der Homebrew-Zauberklassen.
//
// Warum es diese Datei gibt: Vierzehn Homebrew-Klassen sind Zauberwirker -
// sie bekommen Zauberplätze nach der vollen Tabelle, und der Assistent führt
// sie durch den Zauber-Schritt. Nur stand in `spell.classes` keiner ihrer
// Slugs: der Vorrat war LEER. Wer eine Hexe oder einen Magus spielte, kam in
// den Zauber-Schritt und fand nichts zum Auswählen, hatte aber neun
// Zaubergrade an Plätzen. Dazu gab es für sie keine Zahl an Zaubertricks
// (0) und keine an bekannten Zaubern (unbegrenzt).
//
// Diese Datei schreibt beides nach:
//   * `von` + `schulen` + `dazu` / `ohne`  ergeben die Liste. Zusammengestellt
//     wird aus dem vorhandenen Bestand - die Mechanik der Zauber bleibt, wie
//     sie ist, es geht nur darum, WER sie wirken darf.
//   * `tricksWie` / `bekanntWie` leihen die Fortschrittstabelle einer
//     SRD-Klasse. Eigene Tabellen zu erfinden hiesse, Zahlen ohne Quelle in
//     die Regeln zu schreiben; geliehen ist nachvollziehbar.
//
// Die Zuordnung ist eine Setzung - diese Klassen sind Community-Homebrew ohne
// amtliche Zauberliste. Sie folgt dem, was die Klasse beschreibt: der
// Nekromant bekommt die Nekromantie, der Former Stein und Erde, der Schamane
// Natur und Heilung.
(function () {
  const D = window.DND_DATA;
  if (!D) return;

  // Schulen, wie sie im Bestand heissen: Hervorrufung, Beschwörung, Bann,
  // Verwandlung, Verzauberung, Nekromantie, Erkenntnis, Illusion.
  const LISTEN = {
    "homebrew-artificer-basic": {
      von: ["wizard"], schulen: ["Verwandlung", "Bann", "Hervorrufung", "Erkenntnis"], tricksWie: "wizard", bekanntWie: "bard",
      dazu: ["srd-cure-wounds", "srd-faerie-fire", "srd-identify", "srd-magic-weapon", "srd-arcane-lock"],
    },
    "homebrew-summoner": {
      von: ["wizard", "druid"], schulen: ["Beschwörung"],
      tricksWie: "warlock", bekanntWie: "sorcerer",
      dazu: ["srd-find-familiar", "srd-unseen-servant", "srd-planar-binding", "srd-magic-circle", "srd-dominate-beast"],
    },
    "homebrew-bloodrager": {
      von: ["sorcerer"], schulen: ["Hervorrufung", "Verwandlung"],
      tricksWie: "warlock", bekanntWie: "ranger",
      dazu: ["srd-shield", "srd-false-life", "srd-blur", "srd-haste", "srd-fire-shield"],
    },
    "homebrew-chronomancer": {
      // Zeit und Vorhersehen: dazu die Erkenntniszauber des Magiers.
      von: ["wizard"], schulen: ["Erkenntnis"],
      tricksWie: "wizard", bekanntWie: "sorcerer",
      // Zeit: beschleunigen, verlangsamen, vorhersehen, zurueckholen.
      dazu: ["srd-expeditious-retreat", "srd-blur", "srd-blink", "srd-haste", "srd-slow",
        "srd-hold-person", "srd-hold-monster", "srd-sleep", "srd-alter-self",
        "srd-mirror-image", "srd-misty-step", "srd-dimension-door", "srd-teleport",
        "srd-contingency", "srd-foresight", "srd-time-stop", "srd-gentle-repose",
        "srd-divination", "srd-augury", "srd-legend-lore", "srd-feather-fall",
        "srd-guidance", "srd-true-strike", "srd-message", "srd-prestidigitation",
        "srd-greater-invisibility", "srd-banishment", "srd-plane-shift", "srd-wish",
        // Grad 8 fehlte sonst ganz - und ein Chronomant auf Stufe 17 haette
        // einen Platz ohne Zauber dafuer gehabt.
        "srd-maze", "srd-demiplane", "srd-mind-blank"],
    },
    "homebrew-elementalist": {
      von: ["wizard", "druid", "sorcerer"], schulen: ["Hervorrufung", "Beschwörung"],
      tricksWie: "sorcerer", bekanntWie: "sorcerer",
      dazu: ["xge-absorb-elements", "srd-protection-from-energy", "srd-stoneskin", "srd-control-water"],
    },
    "homebrew-sculptor": {
      // Erde, Stein und Formen - dazu die Verwandlungen des Druiden, sonst
      // waere die Liste kuerzer als die Zahl der bekannten Zauber.
      von: ["druid"], schulen: ["Verwandlung", "Beschwörung"],
      tricksWie: "druid", bekanntWie: "ranger",
      // Stein und Erde.
      // Noch nicht im Bestand und deshalb hier nicht als Slug: Aufbrechende
      // Erde, Stein verwandeln, Magischer Stein, Sandwall. Ein Slug ohne
      // Zauber dahinter faellt unten still heraus - lieber ein Kommentar, der
      // sagt, was fehlt.
      dazu: ["xge-mold-earth", "xge-earth-tremor", "srd-meld-into-stone", "srd-stone-shape",
        "srd-spike-growth", "srd-wall-of-stone", "srd-move-earth",
        "srd-passwall", "srd-stoneskin",
        "srd-shatter", "srd-blade-barrier",
        "xge-maximilians-earthen-grasp", "srd-guidance", "srd-resistance", "srd-shield-of-faith",
        "srd-barkskin", "srd-entangle", "srd-grease"],
    },
    "homebrew-witch": {
      von: ["warlock", "druid"], schulen: ["Verzauberung", "Nekromantie", "Illusion", "Bann", "Erkenntnis"],
      tricksWie: "warlock", bekanntWie: "warlock",
      dazu: ["srd-find-familiar", "srd-bestow-curse", "phb-hex", "srd-bane",
        "srd-blindness-deafness", "srd-contagion", "srd-geas", "srd-eyebite"],
    },
    "homebrew-magus": {
      von: ["wizard"], tricksWie: "wizard", bekanntWie: "bard",
      ohne: ["srd-wish", "srd-time-stop", "srd-true-polymorph", "srd-shapechange"],
    },
    "homebrew-mystic-gish": {
      von: ["wizard"], schulen: ["Verzauberung", "Erkenntnis", "Illusion"],
      tricksWie: "wizard", bekanntWie: "sorcerer",
      dazu: ["srd-telekinesis", "srd-detect-thoughts", "srd-mind-blank", "srd-shield",
        "phb-blade-ward", "srd-levitate", "srd-feather-fall", "srd-haste"],
    },
    "homebrew-necromancer-class": {
      von: ["wizard", "cleric"], schulen: ["Nekromantie"],
      tricksWie: "wizard", bekanntWie: "bard",
      dazu: ["srd-chill-touch", "srd-spare-the-dying", "srd-gentle-repose", "srd-magic-circle",
        "srd-speak-with-dead", "srd-contagion", "srd-cloudkill", "srd-dispel-magic",
        "srd-mage-armor", "srd-shield", "srd-darkness", "srd-fear"],
    },
    "homebrew-occultist": {
      von: ["warlock"], tricksWie: "warlock", bekanntWie: "warlock",
      // Rituale sind das Thema der Klasse: alles mit Ritual-Vermerk kommt dazu.
      dazuRitual: true,
      dazu: ["srd-find-familiar", "srd-augury", "srd-divination", "srd-commune",
        "srd-magic-circle", "srd-planar-binding", "srd-contact-other-plane"],
    },
    "homebrew-runekeeper": {
      von: ["wizard", "cleric"], schulen: ["Bann", "Verwandlung"],
      tricksWie: "druid", bekanntWie: "bard",
      dazu: ["srd-magic-weapon", "srd-shield-of-faith", "srd-arcane-lock", "srd-glyph-of-warding",
        "srd-symbol", "srd-guards-and-wards", "srd-forbiddance", "srd-mage-armor"],
    },
    "homebrew-shaman": {
      von: ["druid", "cleric"], tricksWie: "druid", bekanntWie: "bard",
    },
    "homebrew-spellblade": {
      von: ["wizard", "sorcerer"], schulen: ["Hervorrufung", "Bann", "Verwandlung"],
      tricksWie: "warlock", bekanntWie: "warlock",
      dazu: ["srd-shield", "srd-mage-armor", "srd-magic-weapon", "srd-blur",
        "srd-misty-step", "srd-haste", "srd-greater-invisibility"],
    },
  };

  // Die Liste einer Klasse auf den Bestand anwenden: der Slug kommt in das
  // `classes`-Feld der passenden Zauber. Mehr ist nicht nötig - der ganze
  // Rest des Projekts fragt genau dieses Feld.
  const spells = D.spells || [];
  const nachSlug = new Map(spells.map((s) => [s.slug, s]));
  let gesetzt = 0;
  for (const [slug, regel] of Object.entries(LISTEN)) {
    const treffer = new Set();
    for (const sp of spells) {
      const vonKlasse = (regel.von || []).some((k) => (sp.classes || []).includes(k));
      if (!vonKlasse) continue;
      if (regel.schulen && !regel.schulen.includes(sp.school)) continue;
      if (regel.maxGrad != null && sp.level > regel.maxGrad) continue;
      treffer.add(sp.slug);
    }
    if (regel.dazuRitual) {
      for (const sp of spells) if (sp.mechanics?.rit) treffer.add(sp.slug);
    }
    for (const s of regel.dazu || []) if (nachSlug.has(s)) treffer.add(s);
    for (const s of regel.ohne || []) treffer.delete(s);
    for (const s of treffer) {
      const sp = nachSlug.get(s);
      if (!sp) continue;
      sp.classes = sp.classes || [];
      if (!sp.classes.includes(slug)) { sp.classes.push(slug); gesetzt++; }
    }
  }

  // Die Fortschrittstabellen: js/rules.js liest sie hier, wenn es die Klasse
  // nicht selbst kennt.
  const borgen = {};
  for (const [slug, regel] of Object.entries(LISTEN)) {
    borgen[slug] = { tricksWie: regel.tricksWie || null, bekanntWie: regel.bekanntWie || null };
  }
  window.DND_CLASS_CASTING = borgen;
  window.DND_CLASS_SPELLLISTS = LISTEN;
  window.DND_CLASS_SPELLLISTS_COUNT = gesetzt;
})();
