// Startausruestung mit den echten Wahlmoeglichkeiten des SRD 5.1.
//
// Vorher stand in js/rules.js je Klasse eine feste `startingItems`-Liste: die
// Oder-Wahlen des Regelwerks ("(a) eine Grossaxt oder (b) eine beliebige
// Kriegsnahkampfwaffe") waren zu jeweils EINER Variante aufgeloest. Ein
// Barbar bekam immer die Streitaxt, ein Kaempfer immer Langschwert und
// Kettenpanzer. Das war bequem, aber es war nicht die Regel.
//
// Diese Datei bildet die Wahlen ab, wie sie im SRD stehen:
//
//   GRUPPE   eine Zeile der Startausruestungsliste ("(a) ... oder (b) ...").
//            Genau eine Option je Gruppe.
//   OPTION   entweder feste Gegenstaende (`items`) oder eine offene Wahl aus
//            einer Warengruppe (`pick`, etwa "eine beliebige Kriegswaffe") -
//            dann kommt eine zweite Auswahl dazu.
//   FEST     was es ohne Wahl obendrauf gibt.
//
// Die Warengruppen (`pick`) stehen in ITEM_GROUPS. Die Waffenlisten sind die
// des SRD; der Datensatz selbst fuehrt bei Waffen keine Kategorie mit
// ("einfach"/"Kriegswaffe", "Nahkampf"/"Fernkampf"), deshalb hier.
//
// `equipped: true` heisst "am Koerper" - Ruestung, Schild und die Hauptwaffe.
(function () {
  const S = {};

  // ------------------------------------------------------------ Warengruppen
  const SIMPLE_MELEE = [
    "srd-weapon-club", "srd-weapon-dagger", "srd-weapon-greatclub", "srd-weapon-handaxe",
    "srd-weapon-javelin", "srd-weapon-light-hammer", "srd-weapon-mace", "srd-weapon-quarterstaff",
    "srd-weapon-sickle", "srd-weapon-spear",
  ];
  const SIMPLE_RANGED = [
    "srd-weapon-crossbow-light", "srd-weapon-dart", "srd-weapon-shortbow", "srd-weapon-sling",
  ];
  const MARTIAL_MELEE = [
    "srd-weapon-battleaxe", "srd-weapon-flail", "srd-weapon-glaive", "srd-weapon-greataxe",
    "srd-weapon-greatsword", "srd-weapon-halberd", "srd-weapon-lance", "srd-weapon-longsword",
    "srd-weapon-maul", "srd-weapon-morningstar", "srd-weapon-pike", "srd-weapon-rapier",
    "srd-weapon-scimitar", "srd-weapon-shortsword", "srd-weapon-trident", "srd-weapon-war-pick",
    "srd-weapon-warhammer", "srd-weapon-whip",
  ];
  const MARTIAL_RANGED = [
    "srd-weapon-blowgun", "srd-weapon-crossbow-hand", "srd-weapon-crossbow-heavy",
    "srd-weapon-longbow", "srd-weapon-net",
  ];

  const ITEM_GROUPS = {
    simple: { label: "einfache Waffe", slugs: [...SIMPLE_MELEE, ...SIMPLE_RANGED] },
    simpleMelee: { label: "einfache Nahkampfwaffe", slugs: SIMPLE_MELEE },
    martial: { label: "Kriegswaffe", slugs: [...MARTIAL_MELEE, ...MARTIAL_RANGED] },
    martialMelee: { label: "Kriegsnahkampfwaffe", slugs: MARTIAL_MELEE },
    instrument: {
      label: "Musikinstrument",
      slugs: ["srd-tool-bagpipes", "srd-tool-drum", "srd-tool-dulcimer", "srd-tool-flute",
              "srd-tool-lute", "srd-tool-lyre", "srd-tool-pan-flute", "srd-tool-shawm", "srd-tool-viol"],
    },
    artisan: {
      label: "Handwerkszeug",
      slugs: ["srd-tool-alchemists-supplies", "srd-tool-brewers-supplies", "srd-tool-calligraphers-supplies",
              "srd-tool-carpenters-tools", "srd-tool-cartographers-tools", "srd-tool-cobblers-tools",
              "srd-tool-cooks-utensils", "srd-tool-glassblowers-tools", "srd-tool-jewelers-tools",
              "srd-tool-leatherworkers-tools", "srd-tool-masons-tools", "srd-tool-painters-supplies",
              "srd-tool-potters-tools", "srd-tool-smiths-tools", "srd-tool-tinkers-tools",
              "srd-tool-weavers-tools", "srd-tool-woodcarvers-tools"],
    },
    gaming: { label: "Glücksspielset", slugs: ["srd-tool-dice-set", "srd-tool-playing-card-set"] },
    arcaneFocus: {
      label: "arkaner Fokus",
      slugs: ["srd-gear-crystal", "srd-gear-orb", "srd-gear-rod", "srd-gear-staff", "srd-gear-wand"],
    },
    druidicFocus: {
      label: "druidischer Fokus",
      slugs: ["srd-gear-sprig-of-mistletoe", "srd-gear-totem", "srd-gear-wooden-staff", "srd-gear-yew-wand"],
    },
    holySymbol: {
      label: "heiliges Symbol",
      slugs: ["srd-gear-amulet", "srd-gear-emblem", "srd-gear-reliquary"],
    },
  };

  // ------------------------------------------------------- Kurzschreibweisen
  // g(id, label, ...optionen) - eine Zeile der Startausruestungsliste
  const g = (id, label, ...options) => ({ id, label, options });
  // o(label, items)      - feste Gegenstaende
  const o = (label, items) => ({ label, items });
  // pick(label, gruppe)  - offene Wahl, zweite Auswahl noetig
  const pick = (label, group, opts = {}) => ({ label, pick: group, ...opts });

  const BOLZEN = ["srd-gear-crossbow-bolt", 20, false];
  const PFEILE = ["srd-gear-arrow", 20, false];
  const KOECHER = ["srd-gear-quiver", 1, false];

  // --------------------------------------------------------------- Klassen
  const CLASS_KITS = {
    barbarian: {
      groups: [
        g("waffe1", "Hauptwaffe",
          o("Großaxt", [["srd-weapon-greataxe", 1, true]]),
          pick("Eine beliebige Kriegsnahkampfwaffe", "martialMelee", { equipped: true })),
        g("waffe2", "Zweitwaffe",
          o("Zwei Wurfäxte", [["srd-weapon-handaxe", 2, false]]),
          pick("Eine beliebige einfache Waffe", "simple")),
      ],
      fixed: [["srd-gear-explorers-pack", 1, false], ["srd-weapon-javelin", 4, false]],
    },
    bard: {
      groups: [
        g("waffe", "Waffe",
          o("Rapier", [["srd-weapon-rapier", 1, true]]),
          o("Langschwert", [["srd-weapon-longsword", 1, true]]),
          pick("Eine beliebige einfache Waffe", "simple", { equipped: true })),
        g("paket", "Ausrüstungspaket",
          o("Diplomatenausrüstung", [["srd-gear-diplomats-pack", 1, false]]),
          o("Entertainer-Ausrüstung", [["srd-gear-entertainers-pack", 1, false]])),
        g("instrument", "Instrument",
          o("Laute", [["srd-tool-lute", 1, false]]),
          pick("Ein anderes Musikinstrument", "instrument")),
      ],
      fixed: [["srd-armor-leather-armor", 1, true], ["srd-weapon-dagger", 1, false]],
    },
    cleric: {
      groups: [
        g("waffe", "Waffe",
          o("Streitkolben", [["srd-weapon-mace", 1, true]]),
          o("Kriegshammer (nur mit Übung)", [["srd-weapon-warhammer", 1, true]])),
        g("ruestung", "Rüstung",
          o("Schuppenpanzer", [["srd-armor-scale-mail", 1, true]]),
          o("Lederrüstung", [["srd-armor-leather-armor", 1, true]]),
          o("Kettenpanzer (nur mit Übung)", [["srd-armor-chain-mail", 1, true]])),
        g("fern", "Fernkampf",
          o("Leichte Armbrust und 20 Bolzen", [["srd-weapon-crossbow-light", 1, false], BOLZEN]),
          pick("Eine beliebige einfache Waffe", "simple")),
        g("paket", "Ausrüstungspaket",
          o("Priesterausrüstung", [["srd-gear-priests-pack", 1, false]]),
          o("Entdeckerausrüstung", [["srd-gear-explorers-pack", 1, false]])),
        g("symbol", "Heiliges Symbol", pick("Ein heiliges Symbol deiner Gottheit", "holySymbol")),
      ],
      fixed: [["srd-armor-shield", 1, true]],
    },
    druid: {
      groups: [
        g("schild", "Schild oder Waffe",
          o("Holzschild", [["srd-armor-shield", 1, true]]),
          pick("Eine beliebige einfache Waffe", "simple")),
        g("waffe", "Nahkampfwaffe",
          o("Krummsäbel", [["srd-weapon-scimitar", 1, true]]),
          pick("Eine beliebige einfache Nahkampfwaffe", "simpleMelee", { equipped: true })),
        g("fokus", "Druidischer Fokus", pick("Ein druidischer Fokus", "druidicFocus")),
      ],
      fixed: [["srd-armor-leather-armor", 1, true], ["srd-gear-explorers-pack", 1, false]],
    },
    fighter: {
      groups: [
        g("ruestung", "Rüstung",
          o("Kettenpanzer", [["srd-armor-chain-mail", 1, true]]),
          o("Lederrüstung, Langbogen und 20 Pfeile",
            [["srd-armor-leather-armor", 1, true], ["srd-weapon-longbow", 1, false], PFEILE, KOECHER])),
        g("waffe", "Bewaffnung",
          pick("Eine Kriegswaffe und ein Schild", "martial",
               { equipped: true, plus: [["srd-armor-shield", 1, true]] }),
          pick("Zwei Kriegswaffen", "martial", { equipped: true, count: 2 })),
        g("fern", "Fernkampf",
          o("Leichte Armbrust und 20 Bolzen", [["srd-weapon-crossbow-light", 1, false], BOLZEN]),
          o("Zwei Wurfäxte", [["srd-weapon-handaxe", 2, false]])),
        g("paket", "Ausrüstungspaket",
          o("Dungeon-Ausrüstung", [["srd-gear-dungeoneers-pack", 1, false]]),
          o("Entdeckerausrüstung", [["srd-gear-explorers-pack", 1, false]])),
      ],
      fixed: [],
    },
    monk: {
      groups: [
        g("waffe", "Waffe",
          o("Kurzschwert", [["srd-weapon-shortsword", 1, true]]),
          pick("Eine beliebige einfache Waffe", "simple", { equipped: true })),
        g("paket", "Ausrüstungspaket",
          o("Dungeon-Ausrüstung", [["srd-gear-dungeoneers-pack", 1, false]]),
          o("Entdeckerausrüstung", [["srd-gear-explorers-pack", 1, false]])),
      ],
      fixed: [["srd-weapon-dart", 10, false]],
    },
    paladin: {
      groups: [
        g("waffe", "Bewaffnung",
          pick("Eine Kriegswaffe und ein Schild", "martial",
               { equipped: true, plus: [["srd-armor-shield", 1, true]] }),
          pick("Zwei Kriegswaffen", "martial", { equipped: true, count: 2 })),
        g("wurf", "Wurfwaffe oder Nahkampfwaffe",
          o("Fünf Wurfspieße", [["srd-weapon-javelin", 5, false]]),
          pick("Eine beliebige einfache Nahkampfwaffe", "simpleMelee")),
        g("paket", "Ausrüstungspaket",
          o("Priesterausrüstung", [["srd-gear-priests-pack", 1, false]]),
          o("Entdeckerausrüstung", [["srd-gear-explorers-pack", 1, false]])),
        g("symbol", "Heiliges Symbol", pick("Ein heiliges Symbol", "holySymbol")),
      ],
      fixed: [["srd-armor-chain-mail", 1, true]],
    },
    ranger: {
      groups: [
        g("ruestung", "Rüstung",
          o("Schuppenpanzer", [["srd-armor-scale-mail", 1, true]]),
          o("Lederrüstung", [["srd-armor-leather-armor", 1, true]])),
        g("waffe", "Nahkampfwaffen",
          o("Zwei Kurzschwerter", [["srd-weapon-shortsword", 2, true]]),
          pick("Zwei einfache Nahkampfwaffen", "simpleMelee", { equipped: true, count: 2 })),
        g("paket", "Ausrüstungspaket",
          o("Dungeon-Ausrüstung", [["srd-gear-dungeoneers-pack", 1, false]]),
          o("Entdeckerausrüstung", [["srd-gear-explorers-pack", 1, false]])),
      ],
      fixed: [["srd-weapon-longbow", 1, false], PFEILE, KOECHER],
    },
    rogue: {
      groups: [
        g("waffe1", "Hauptwaffe",
          o("Rapier", [["srd-weapon-rapier", 1, true]]),
          o("Kurzschwert", [["srd-weapon-shortsword", 1, true]])),
        g("waffe2", "Zweitwaffe",
          o("Kurzbogen und 20 Pfeile", [["srd-weapon-shortbow", 1, false], PFEILE, KOECHER]),
          o("Kurzschwert", [["srd-weapon-shortsword", 1, false]])),
        g("paket", "Ausrüstungspaket",
          o("Einbrecherausrüstung", [["srd-gear-burglars-pack", 1, false]]),
          o("Dungeon-Ausrüstung", [["srd-gear-dungeoneers-pack", 1, false]]),
          o("Entdeckerausrüstung", [["srd-gear-explorers-pack", 1, false]])),
      ],
      fixed: [["srd-armor-leather-armor", 1, true], ["srd-weapon-dagger", 2, false],
              ["srd-tool-thieves-tools", 1, false]],
    },
    sorcerer: {
      groups: [
        g("waffe", "Waffe",
          o("Leichte Armbrust und 20 Bolzen", [["srd-weapon-crossbow-light", 1, false], BOLZEN]),
          pick("Eine beliebige einfache Waffe", "simple", { equipped: true })),
        g("fokus", "Zauberfokus",
          o("Komponentenbeutel", [["srd-gear-component-pouch", 1, false]]),
          pick("Ein arkaner Fokus", "arcaneFocus")),
        g("paket", "Ausrüstungspaket",
          o("Dungeon-Ausrüstung", [["srd-gear-dungeoneers-pack", 1, false]]),
          o("Entdeckerausrüstung", [["srd-gear-explorers-pack", 1, false]])),
      ],
      fixed: [["srd-weapon-dagger", 2, false]],
    },
    warlock: {
      groups: [
        g("waffe", "Waffe",
          o("Leichte Armbrust und 20 Bolzen", [["srd-weapon-crossbow-light", 1, false], BOLZEN]),
          pick("Eine beliebige einfache Waffe", "simple", { equipped: true })),
        g("fokus", "Zauberfokus",
          o("Komponentenbeutel", [["srd-gear-component-pouch", 1, false]]),
          pick("Ein arkaner Fokus", "arcaneFocus")),
        g("paket", "Ausrüstungspaket",
          o("Gelehrtenausrüstung", [["srd-gear-scholars-pack", 1, false]]),
          o("Dungeon-Ausrüstung", [["srd-gear-dungeoneers-pack", 1, false]])),
        g("zweitwaffe", "Zweite Waffe", pick("Eine beliebige einfache Waffe", "simple")),
      ],
      fixed: [["srd-armor-leather-armor", 1, true], ["srd-weapon-dagger", 2, false]],
    },
    wizard: {
      groups: [
        g("waffe", "Waffe",
          o("Kampfstab", [["srd-weapon-quarterstaff", 1, true]]),
          o("Dolch", [["srd-weapon-dagger", 1, true]])),
        g("fokus", "Zauberfokus",
          o("Komponentenbeutel", [["srd-gear-component-pouch", 1, false]]),
          pick("Ein arkaner Fokus", "arcaneFocus")),
        g("paket", "Ausrüstungspaket",
          o("Gelehrtenausrüstung", [["srd-gear-scholars-pack", 1, false]]),
          o("Entdeckerausrüstung", [["srd-gear-explorers-pack", 1, false]])),
      ],
      fixed: [["srd-gear-spellbook", 1, false]],
    },
  };

  // ---------------------------------------------------------- Hintergruende
  const BACKGROUND_KITS = {
    acolyte: {
      groups: [
        g("symbol", "Heiliges Symbol", pick("Ein heiliges Symbol", "holySymbol")),
        g("andacht", "Andachtsgegenstand",
          o("Gebetsbuch", [["srd-gear-prayer-book", 1, false]]),
          o("Gebetsmühle", [["srd-gear-prayer-wheel", 1, false]])),
      ],
      fixed: [["srd-gear-block-of-incense", 5, false], ["srd-gear-vestments", 1, false],
              ["srd-gear-clothes-common", 1, false], ["srd-gear-pouch", 1, false]],
    },
    charlatan: {
      groups: [
        g("masche", "Werkzeug deiner Masche",
          o("Zehn Fläschchen mit gefärbtem Wasser", [["srd-gear-colored-bottles", 1, false]]),
          o("Gezinkte Würfel", [["srd-gear-weighted-dice", 1, false]]),
          o("Gezinktes Kartenspiel", [["srd-gear-marked-cards", 1, false]]),
          o("Siegelring eines erfundenen Herzogs", [["srd-gear-signet-ring", 1, false]])),
      ],
      fixed: [["srd-gear-clothes-fine", 1, false], ["srd-gear-disguise-kit", 1, false],
              ["srd-gear-pouch", 1, false]],
    },
    criminal: {
      groups: [],
      fixed: [["srd-gear-crowbar", 1, false], ["srd-gear-clothes-common", 1, false],
              ["srd-gear-pouch", 1, false]],
    },
    entertainer: {
      groups: [g("instrument", "Instrument", pick("Ein Musikinstrument deiner Wahl", "instrument"))],
      fixed: [["srd-gear-favor-of-an-admirer", 1, false], ["srd-gear-clothes-costume", 1, false],
              ["srd-gear-pouch", 1, false]],
    },
    "folk-hero": {
      groups: [g("werkzeug", "Handwerkszeug", pick("Ein Handwerkszeug deiner Wahl", "artisan"))],
      fixed: [["srd-gear-shovel", 1, false], ["srd-gear-pot-iron", 1, false],
              ["srd-gear-clothes-common", 1, false], ["srd-gear-pouch", 1, false]],
    },
    "guild-artisan": {
      groups: [g("werkzeug", "Handwerkszeug", pick("Ein Handwerkszeug deiner Wahl", "artisan"))],
      fixed: [["srd-gear-letter-of-introduction", 1, false], ["srd-gear-clothes-travelers", 1, false],
              ["srd-gear-pouch", 1, false]],
    },
    hermit: {
      groups: [],
      fixed: [["srd-gear-case-map-or-scroll", 1, false], ["srd-gear-blanket", 1, false],
              ["srd-gear-clothes-common", 1, false], ["srd-gear-herbalism-kit", 1, false],
              ["srd-gear-pouch", 1, false]],
    },
    noble: {
      groups: [g("spiel", "Glücksspielset", pick("Ein Glücksspielset deiner Wahl", "gaming"))],
      fixed: [["srd-gear-clothes-fine", 1, false], ["srd-gear-signet-ring", 1, false],
              ["srd-gear-scroll-of-pedigree", 1, false], ["srd-gear-pouch", 1, false]],
    },
    outlander: {
      groups: [g("instrument", "Instrument", pick("Ein Musikinstrument deiner Wahl", "instrument"))],
      fixed: [["srd-gear-staff", 1, false], ["srd-gear-hunting-trap", 1, false],
              ["srd-gear-trophy", 1, false], ["srd-gear-clothes-travelers", 1, false],
              ["srd-gear-pouch", 1, false]],
    },
    sage: {
      groups: [],
      fixed: [["srd-gear-ink-1-ounce-bottle", 1, false], ["srd-gear-ink-pen", 1, false],
              ["srd-gear-small-knife", 1, false], ["srd-gear-colleague-letter", 1, false],
              ["srd-gear-clothes-common", 1, false], ["srd-gear-pouch", 1, false]],
    },
    sailor: {
      groups: [],
      fixed: [["srd-weapon-club", 1, false], ["srd-gear-rope-silk-50-feet", 1, false],
              ["srd-gear-lucky-charm", 1, false], ["srd-gear-clothes-common", 1, false],
              ["srd-gear-pouch", 1, false]],
    },
    soldier: {
      groups: [
        g("spiel", "Spielset",
          o("Würfelset aus Knochen", [["srd-tool-dice-set", 1, false]]),
          o("Kartenspiel", [["srd-tool-playing-card-set", 1, false]])),
      ],
      fixed: [["srd-gear-insignia-of-rank", 1, false], ["srd-gear-trophy", 1, false],
              ["srd-gear-clothes-common", 1, false], ["srd-gear-pouch", 1, false]],
    },
    urchin: {
      groups: [],
      fixed: [["srd-gear-small-knife", 1, false], ["srd-gear-city-map", 1, false],
              ["srd-gear-pet-mouse", 1, false], ["srd-gear-token-of-parents", 1, false],
              ["srd-gear-clothes-common", 1, false], ["srd-gear-pouch", 1, false]],
    },
  };

  // ---------------------------------------------------------- Vorbelegung
  // Ohne Vorgabe stuende in jeder offenen Wahl der alphabetisch erste
  // Gegenstand der Warengruppe - beim Kaempfer also das Blasrohr. Das
  // Regelwerk sagt dazu nichts, aber eine brauchbare Vorbelegung schon: es
  // ist die Waffe, die der Assistent vor der Umstellung fest eingetragen
  // hatte. Umwaehlbar bleibt alles.
  const VORBELEGUNG = {
    "class:barbarian:waffe1": "srd-weapon-battleaxe",
    "class:barbarian:waffe2": "srd-weapon-handaxe",
    "class:bard:waffe": "srd-weapon-dagger",
    "class:bard:instrument": "srd-tool-lyre",
    "class:cleric:fern": "srd-weapon-sling",
    "class:cleric:symbol": "srd-gear-amulet",
    "class:druid:schild": "srd-weapon-club",
    "class:druid:waffe": "srd-weapon-spear",
    "class:druid:fokus": "srd-gear-sprig-of-mistletoe",
    "class:fighter:waffe": "srd-weapon-longsword",
    "class:monk:waffe": "srd-weapon-quarterstaff",
    "class:paladin:waffe": "srd-weapon-longsword",
    "class:paladin:wurf": "srd-weapon-spear",
    "class:paladin:symbol": "srd-gear-amulet",
    "class:ranger:waffe": "srd-weapon-handaxe",
    "class:rogue:waffe1": "",
    "class:sorcerer:waffe": "srd-weapon-dagger",
    "class:sorcerer:fokus": "srd-gear-crystal",
    "class:warlock:waffe": "srd-weapon-dagger",
    "class:warlock:fokus": "srd-gear-crystal",
    "class:warlock:zweitwaffe": "srd-weapon-quarterstaff",
    "class:wizard:fokus": "srd-gear-crystal",
    "background:acolyte:symbol": "srd-gear-amulet",
    "background:entertainer:instrument": "srd-tool-lute",
    "background:folk-hero:werkzeug": "srd-tool-smiths-tools",
    "background:guild-artisan:werkzeug": "srd-tool-smiths-tools",
    "background:noble:spiel": "srd-tool-dice-set",
    "background:outlander:instrument": "srd-tool-flute",
  };
  for (const [art, kits] of [["class", CLASS_KITS], ["background", BACKGROUND_KITS]]) {
    for (const [slug, kit] of Object.entries(kits)) {
      for (const grp of kit.groups || []) {
        const wunsch = VORBELEGUNG[`${art}:${slug}:${grp.id}`];
        if (!wunsch) continue;
        for (const opt of grp.options) if (opt.pick) opt.vorbelegt = wunsch;
      }
    }
  }

  // ------------------------------------------------------------- Zugriff
  const R = () => window.DND_RULES;
  const D = () => window.DND_DATA;

  function forClass(slug) { return CLASS_KITS[slug] || null; }
  function forBackground(slug) { return BACKGROUND_KITS[slug] || null; }
  function groupItems(name) {
    const grp = ITEM_GROUPS[name];
    if (!grp) return [];
    return grp.slugs
      .map((s) => R()?.resolveItem(s))
      .filter(Boolean)
      .sort((a, b) => a.name.localeCompare(b.name, "de"));
  }
  function groupLabel(name) { return ITEM_GROUPS[name]?.label || ""; }

  // Wie viele getrennte Wahlen diese Option hat. "Zwei Kriegswaffen" sind im
  // Regelwerk zwei EIGENE Wahlen - Langschwert plus Kurzschwert ist ebenso
  // erlaubt wie zweimal dasselbe. Deshalb `count`, nicht `quantity`.
  function optionCount(option) { return Math.max(1, Number(option?.count) || 1); }

  // Was diese Option in den Beutel legt. Bei einer offenen Wahl (`pick`)
  // entscheiden die Slugs in `chosen`; ohne Wahl bleibt die Option leer,
  // damit nichts Ausgedachtes im Gepaeck landet.
  function optionItems(option, chosen) {
    if (!option) return [];
    if (!option.pick) return option.items || [];
    const erlaubt = ITEM_GROUPS[option.pick]?.slugs || [];
    const liste = (Array.isArray(chosen) ? chosen : [chosen]).slice(0, optionCount(option));
    const out = [];
    for (const slug of liste) {
      const item = slug && R()?.resolveItem(slug);
      if (!item || !erlaubt.includes(item.slug)) continue;
      // Zweimal dasselbe gewaehlt? Dann eine Zeile mit Menge 2.
      const dup = out.find((e) => e[0] === item.slug);
      if (dup) dup[1] += 1;
      else out.push([item.slug, 1, !!option.equipped]);
    }
    return [...out, ...(option.plus || [])];
  }

  // Erste Option jeder Gruppe, bei offener Wahl der erste Gegenstand der
  // Warengruppe. Das ist die Vorbelegung - und genau das, was der Assistent
  // vor dieser Datei fest eingebaut hatte.
  function defaultSelection(kit) {
    const sel = {};
    for (const grp of kit?.groups || []) {
      const first = grp.options[0];
      sel[grp.id] = { option: 0, items: first?.pick ? filledPicks(first, []) : [] };
    }
    return sel;
  }

  // Die gewaehlten Slugs einer offenen Wahl, aufgefuellt auf die noetige
  // Anzahl - fehlt eine Angabe, gilt der erste Gegenstand der Warengruppe.
  function filledPicks(option, gewaehlt) {
    const liste0 = groupItems(option.pick);
    const erst = (option.vorbelegt && liste0.some((i) => i.slug === option.vorbelegt))
      ? option.vorbelegt : (liste0[0]?.slug || "");
    const liste = Array.isArray(gewaehlt) ? gewaehlt : (gewaehlt ? [gewaehlt] : []);
    return Array.from({ length: optionCount(option) }, (_, i) => liste[i] || erst);
  }

  // Aus Bausatz + Auswahl die Gegenstandsliste bauen. `selection` darf
  // lueckenhaft sein - fehlende Gruppen fallen auf die erste Option zurueck.
  function buildItems(kit, selection) {
    if (!kit) return [];
    const out = [...(kit.fixed || [])];
    for (const grp of kit.groups || []) {
      const s = selection?.[grp.id] || {};
      const idx = Number.isInteger(s.option) ? s.option : 0;
      const option = grp.options[idx] || grp.options[0];
      out.push(...optionItems(option, option?.pick ? filledPicks(option, s.items) : []));
    }
    return out;
  }

  // Lesbare Zusammenfassung fuer die Detailseiten im Nachschlagen: je
  // Wahlzeile eine Zeile mit den Alternativen, danach das Feste.
  function summary(art, slug) {
    const kit = art === "class" ? forClass(slug) : forBackground(slug);
    if (!kit) return [];
    const namen = (liste) => liste
      .map(([s2, q]) => `${q > 1 ? q + "× " : ""}${R()?.resolveItem(s2)?.name || s2}`)
      .join(", ");
    const zeilen = (kit.groups || []).map((grp) => {
      const alt = grp.options.map((opt) => {
        if (!opt.pick) return opt.label;
        const zusatz = (opt.plus || []).length ? ` (dazu ${namen(opt.plus)})` : "";
        return `${opt.label}${zusatz}`;
      }).join(" oder ");
      return `${grp.label}: ${alt}`;
    });
    if ((kit.fixed || []).length) zeilen.push(`Immer dabei: ${namen(kit.fixed)}`);
    return zeilen;
  }

  Object.assign(S, {
    summary,
    ITEM_GROUPS, CLASS_KITS, BACKGROUND_KITS,
    forClass, forBackground, groupItems, groupLabel, optionItems, optionCount,
    filledPicks, defaultSelection, buildItems, VORBELEGUNG,
  });
  window.DND_STARTKIT = S;
})();
