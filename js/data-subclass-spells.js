// Erweiterte Zauberlisten der Unterklassen.
//
// Warum es diese Datei gibt: Der Zaubervorrat wurde an jeder Stelle hart über
// das Feld `classes` des Zaubers gefiltert. Bei Feuerball steht da
// ["sorcerer","wizard"] - ein Hexenmeister mit dem Unhold bekam ihn also nie
// zu Gesicht, obwohl der Patron ihm genau diesen Zauber gibt. Dasselbe fehlte
// bei allen Götterdomänen (Domänenzauber), allen Heiligen Eiden (Eidzauber)
// und beim Zirkel des Landes (Zirkelzauber).
//
// Zwei Arten, und sie verhalten sich unterschiedlich:
//
//   art: "erweitert"  Die Zauber kommen zur Zauberliste der Klasse hinzu
//                     (Jenseitiger Patron). Sie sind WÄHLBAR und zählen wie
//                     eigene Zauber gegen die Zahl bekannter Zauber.
//                     Verfügbar, sobald der Charakter den Grad wirken kann.
//   art: "immer"      Domänen-, Eid- und Zirkelzauber. Sie sind STETS
//                     vorbereitet, zählen nicht gegen die Zahl vorbereiteter
//                     Zauber und sind nicht abwählbar. Verfügbar ab der
//                     Klassenstufe, die sie gewährt.
//
// `nachGrad` ist nach Zaubergrad gegliedert (Patron), `nachStufe` nach
// Klassenstufe (Domäne, Eid), `nachWahl` zusätzlich nach einer getroffenen
// Wahl - beim Zirkel des Landes entscheidet die Landschaft.
//
// Quelle: SRD 5.1 (CC-BY-4.0) für die Zusammenstellungen der SRD-Unterklassen;
// die Listen der Homebrew-Unterklassen sind eigene Zusammenstellungen aus
// demselben Zauberbestand.
window.DND_SUBCLASS_SPELLS = {
  // ---------------------------------------------------- Hexenmeister
  "the-fiend": {
    klasse: "warlock", art: "erweitert", quelle: "Erweiterte Zauberliste",
    nachGrad: {
      1: ["srd-burning-hands", "srd-command"],
      2: ["srd-blindness-deafness", "srd-scorching-ray"],
      3: ["srd-fireball", "srd-stinking-cloud"],
      4: ["srd-fire-shield", "srd-wall-of-fire"],
      5: ["srd-flame-strike", "srd-hallow"],
    },
  },
  "the-archfey": {
    klasse: "warlock", art: "erweitert", quelle: "Erweiterte Zauberliste",
    nachGrad: {
      1: ["srd-faerie-fire", "srd-sleep"],
      2: ["srd-calm-emotions", "phb-phantasmal-force"],
      3: ["srd-blink", "srd-plant-growth"],
      4: ["srd-dominate-beast", "srd-greater-invisibility"],
      5: ["srd-dominate-person", "srd-seeming"],
    },
  },
  "the-drowned-god": {
    klasse: "warlock", art: "erweitert", quelle: "Erweiterte Zauberliste",
    nachGrad: {
      1: ["srd-fog-cloud", "srd-create-or-destroy-water"],
      2: ["srd-darkness", "srd-hold-person"],
      3: ["srd-water-breathing", "srd-water-walk"],
      4: ["srd-control-water", "srd-blight"],
      5: ["srd-cone-of-cold", "srd-insect-plague"],
    },
  },
  "the-clockwork-choir": {
    klasse: "warlock", art: "erweitert", quelle: "Erweiterte Zauberliste",
    nachGrad: {
      1: ["srd-alarm", "srd-shield"],
      2: ["srd-knock", "srd-see-invisibility"],
      3: ["srd-dispel-magic", "srd-haste"],
      4: ["srd-freedom-of-movement", "srd-stoneskin"],
      5: ["srd-hold-monster", "srd-legend-lore"],
    },
  },

  // -------------------------------------------------------- Kleriker
  "life-domain": {
    klasse: "cleric", art: "immer", quelle: "Domänenzauber",
    nachStufe: {
      1: ["srd-bless", "srd-cure-wounds"],
      3: ["srd-lesser-restoration", "srd-spiritual-weapon"],
      5: ["srd-beacon-of-hope", "srd-revivify"],
      7: ["srd-death-ward", "srd-guardian-of-faith"],
      9: ["srd-mass-cure-wounds", "srd-raise-dead"],
    },
  },
  "light-domain": {
    klasse: "cleric", art: "immer", quelle: "Domänenzauber",
    nachStufe: {
      1: ["srd-burning-hands", "srd-faerie-fire"],
      3: ["srd-flaming-sphere", "srd-scorching-ray"],
      5: ["srd-daylight", "srd-fireball"],
      7: ["srd-guardian-of-faith", "srd-wall-of-fire"],
      9: ["srd-flame-strike", "srd-scrying"],
    },
  },
  "domain-of-thresholds": {
    klasse: "cleric", art: "immer", quelle: "Domänenzauber",
    nachStufe: {
      1: ["srd-alarm", "srd-sanctuary"],
      3: ["srd-arcane-lock", "srd-knock"],
      5: ["srd-magic-circle", "srd-protection-from-energy"],
      7: ["srd-banishment", "srd-death-ward"],
      9: ["srd-hallow", "srd-planar-binding"],
    },
  },
  "tempest-domain-folk": {
    klasse: "cleric", art: "immer", quelle: "Domänenzauber",
    nachStufe: {
      1: ["srd-expeditious-retreat", "srd-longstrider"],
      3: ["srd-pass-without-trace", "srd-find-traps"],
      5: ["srd-water-walk", "srd-wind-wall"],
      7: ["srd-freedom-of-movement", "srd-locate-creature"],
      9: ["srd-commune", "srd-teleportation-circle"],
    },
  },

  // --------------------------------------------------------- Paladin
  "oath-of-devotion": {
    klasse: "paladin", art: "immer", quelle: "Eidzauber",
    nachStufe: {
      3: ["srd-protection-from-evil-and-good", "srd-sanctuary"],
      5: ["srd-lesser-restoration", "srd-zone-of-truth"],
      9: ["srd-beacon-of-hope", "srd-dispel-magic"],
      13: ["srd-freedom-of-movement", "srd-guardian-of-faith"],
      17: ["srd-commune", "srd-flame-strike"],
    },
  },
  "oath-of-vengeance": {
    klasse: "paladin", art: "immer", quelle: "Eidzauber",
    nachStufe: {
      3: ["srd-bane", "srd-hunters-mark"],
      5: ["srd-hold-person", "srd-misty-step"],
      9: ["srd-haste", "srd-protection-from-energy"],
      13: ["srd-banishment", "srd-dimension-door"],
      17: ["srd-hold-monster", "srd-scrying"],
    },
  },
  "oath-of-the-lantern": {
    klasse: "paladin", art: "immer", quelle: "Eidzauber",
    nachStufe: {
      3: ["srd-guiding-bolt", "srd-protection-from-evil-and-good"],
      5: ["srd-lesser-restoration", "srd-magic-weapon"],
      9: ["srd-daylight", "srd-remove-curse"],
      13: ["srd-death-ward", "srd-guardian-of-faith"],
      17: ["srd-flame-strike", "srd-greater-restoration"],
    },
  },
  "oath-of-the-open-road": {
    klasse: "paladin", art: "immer", quelle: "Eidzauber",
    nachStufe: {
      3: ["srd-longstrider", "srd-expeditious-retreat"],
      5: ["srd-misty-step", "srd-pass-without-trace"],
      9: ["srd-haste", "srd-protection-from-energy"],
      13: ["srd-dimension-door", "srd-freedom-of-movement"],
      17: ["srd-commune", "srd-teleportation-circle"],
    },
  },

  // ---------------------------------------------------------- Druide
  // Der Zirkel des Landes bekommt seine Zauber nach der gewählten Landschaft.
  // Ohne Wahl gibt es keine - das ist richtig so: im Regelwerk entscheidet
  // man sich auf Stufe 3 für eine Landschaft.
  "circle-of-the-land": {
    klasse: "druid", art: "immer", quelle: "Zirkelzauber",
    wahl: "Landschaft des Zirkels",
    nachWahl: {
      "Arktis": {
        3: ["srd-hold-person", "srd-spike-growth"],
        5: ["srd-sleet-storm", "srd-slow"],
        7: ["srd-freedom-of-movement", "srd-ice-storm"],
        9: ["srd-commune-with-nature", "srd-cone-of-cold"],
      },
      "Küste": {
        3: ["srd-mirror-image", "srd-misty-step"],
        5: ["srd-water-breathing", "srd-water-walk"],
        7: ["srd-control-water", "srd-freedom-of-movement"],
        9: ["srd-conjure-elemental", "srd-scrying"],
      },
      "Wüste": {
        3: ["srd-blur", "srd-silence"],
        5: ["srd-create-food-and-water", "srd-protection-from-energy"],
        7: ["srd-blight", "srd-hallucinatory-terrain"],
        9: ["srd-insect-plague", "srd-wall-of-stone"],
      },
      "Wald": {
        3: ["srd-barkskin", "srd-spider-climb"],
        5: ["srd-call-lightning", "srd-plant-growth"],
        7: ["srd-divination", "srd-freedom-of-movement"],
        9: ["srd-commune-with-nature", "srd-tree-stride"],
      },
      "Grasland": {
        3: ["srd-invisibility", "srd-pass-without-trace"],
        5: ["srd-daylight", "srd-haste"],
        7: ["srd-divination", "srd-freedom-of-movement"],
        9: ["srd-dream", "srd-insect-plague"],
      },
      "Berge": {
        3: ["srd-spider-climb", "srd-spike-growth"],
        5: ["srd-lightning-bolt", "srd-meld-into-stone"],
        7: ["srd-stone-shape", "srd-stoneskin"],
        9: ["srd-passwall", "srd-wall-of-stone"],
      },
      "Sumpf": {
        3: ["srd-darkness", "srd-acid-arrow"],
        5: ["srd-water-walk", "srd-stinking-cloud"],
        7: ["srd-freedom-of-movement", "srd-locate-creature"],
        9: ["srd-insect-plague", "srd-scrying"],
      },
      "Unterreich": {
        3: ["srd-spider-climb", "srd-web"],
        5: ["srd-gaseous-form", "srd-stinking-cloud"],
        7: ["srd-greater-invisibility", "srd-stone-shape"],
        9: ["srd-cloudkill", "srd-insect-plague"],
      },
    },
  },
  "circle-of-the-moon": {
    klasse: "druid", art: "immer", quelle: "Zirkelzauber",
    nachStufe: {
      3: ["srd-moonbeam", "srd-barkskin"],
      5: ["srd-call-lightning", "srd-conjure-animals"],
      7: ["srd-polymorph", "srd-stoneskin"],
      9: ["srd-insect-plague", "srd-tree-stride"],
    },
  },
  "circle-of-ash": {
    klasse: "druid", art: "immer", quelle: "Zirkelzauber",
    nachStufe: {
      2: ["srd-burning-hands", "srd-create-or-destroy-water"],
      5: ["srd-flaming-sphere", "srd-scorching-ray"],
      7: ["srd-fireball", "srd-plant-growth"],
      9: ["srd-wall-of-fire", "srd-blight"],
    },
  },
  "circle-of-the-deep-roots": {
    klasse: "druid", art: "immer", quelle: "Zirkelzauber",
    nachStufe: {
      2: ["srd-entangle", "srd-goodberry"],
      5: ["srd-spike-growth", "srd-barkskin"],
      7: ["srd-plant-growth", "srd-protection-from-poison"],
      9: ["srd-blight", "srd-stoneskin"],
    },
  },
};
