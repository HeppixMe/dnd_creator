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

  // ---------------------------------------------- Xanathar / Tasha
  // Unterklassenzauber der Bücher. Domänen-, Eid- und Zirkelzauber stehen als
  // "immer", die erweiterten Listen der Hexenmeister als "erweitert" (wie oben).
  "forge-domain": {
    klasse: "cleric", art: "immer", quelle: "Domänenzauber",
    nachStufe: {
      1: ["srd-identify","phb-searing-smite"],
      3: ["srd-heat-metal","srd-magic-weapon"],
      5: ["phb-elemental-weapon","srd-protection-from-energy"],
      7: ["srd-fabricate","srd-wall-of-fire"],
      9: ["srd-animate-objects","srd-creation"],
    },
  },
  "grave-domain": {
    klasse: "cleric", art: "immer", quelle: "Domänenzauber",
    nachStufe: {
      1: ["srd-bane","srd-false-life"],
      3: ["srd-gentle-repose","srd-ray-of-enfeeblement"],
      5: ["srd-revivify","srd-vampiric-touch"],
      7: ["srd-blight","srd-death-ward"],
      9: ["srd-antilife-shell","srd-raise-dead"],
    },
  },
  "order-domain": {
    klasse: "cleric", art: "immer", quelle: "Domänenzauber",
    nachStufe: {
      1: ["srd-command","srd-heroism"],
      3: ["srd-hold-person","srd-zone-of-truth"],
      5: ["srd-mass-healing-word","srd-slow"],
      7: ["srd-compulsion","srd-locate-creature"],
      9: ["srd-commune","srd-dominate-person"],
    },
  },
  "circle-of-wildfire": {
    klasse: "druid", art: "immer", quelle: "Zirkelzauber",
    nachStufe: {
      2: ["srd-burning-hands","srd-cure-wounds"],
      3: ["srd-flaming-sphere","srd-scorching-ray"],
      5: ["srd-plant-growth","srd-revivify"],
      7: ["phb-aura-of-life","srd-fire-shield"],
      9: ["srd-flame-strike","srd-mass-cure-wounds"],
    },
  },
  "oath-of-conquest": {
    klasse: "paladin", art: "immer", quelle: "Eidzauber",
    nachStufe: {
      3: ["phb-armor-of-agathys","srd-command"],
      5: ["srd-hold-person","srd-spiritual-weapon"],
      9: ["srd-bestow-curse","srd-fear"],
      13: ["srd-dominate-beast","srd-stoneskin"],
      17: ["srd-cloudkill","srd-dominate-person"],
    },
  },
  "oath-of-redemption": {
    klasse: "paladin", art: "immer", quelle: "Eidzauber",
    nachStufe: {
      3: ["srd-sanctuary","srd-sleep"],
      5: ["srd-calm-emotions","srd-hold-person"],
      9: ["srd-counterspell","srd-hypnotic-pattern"],
      13: ["srd-resilient-sphere","srd-stoneskin"],
      17: ["srd-hold-monster","srd-wall-of-force"],
    },
  },
  "oath-of-glory": {
    klasse: "paladin", art: "immer", quelle: "Eidzauber",
    nachStufe: {
      3: ["srd-guiding-bolt","srd-heroism"],
      5: ["srd-enhance-ability","srd-magic-weapon"],
      9: ["srd-haste","srd-protection-from-energy"],
      13: ["srd-compulsion","srd-freedom-of-movement"],
      17: ["srd-commune","srd-flame-strike"],
    },
  },
  "gloom-stalker": {
    klasse: "ranger", art: "immer", quelle: "Zusatzzauber",
    nachStufe: {
      3: ["srd-disguise-self"],
      5: ["srd-rope-trick"],
      9: ["srd-fear"],
      13: ["srd-greater-invisibility"],
      17: ["srd-seeming"],
    },
  },
  "fey-wanderer": {
    klasse: "ranger", art: "immer", quelle: "Zusatzzauber",
    nachStufe: {
      3: ["srd-charm-person"],
      5: ["srd-misty-step"],
      9: ["srd-dispel-magic"],
      13: ["srd-dimension-door"],
      17: ["srd-mislead"],
    },
  },
  "the-celestial": {
    klasse: "warlock", art: "erweitert", quelle: "Erweiterte Zauberliste",
    nachGrad: {
      1: ["srd-cure-wounds","srd-guiding-bolt"],
      2: ["srd-flaming-sphere","srd-lesser-restoration"],
      3: ["srd-daylight","srd-revivify"],
      4: ["srd-guardian-of-faith","srd-wall-of-fire"],
      5: ["srd-flame-strike","srd-greater-restoration"],
    },
  },
  "the-hexblade": {
    klasse: "warlock", art: "erweitert", quelle: "Erweiterte Zauberliste",
    nachGrad: {
      1: ["srd-shield","phb-wrathful-smite"],
      2: ["srd-blur","srd-branding-smite"],
      3: ["srd-blink","phb-elemental-weapon"],
      4: ["srd-phantasmal-killer","phb-staggering-smite"],
      5: ["phb-banishing-smite","srd-cone-of-cold"],
    },
  },
  "the-fathomless": {
    klasse: "warlock", art: "erweitert", quelle: "Erweiterte Zauberliste",
    nachGrad: {
      1: ["srd-create-or-destroy-water","srd-thunderwave"],
      2: ["srd-gust-of-wind","srd-silence"],
      3: ["srd-lightning-bolt","srd-sleet-storm"],
      4: ["srd-control-water","tce-summon-elemental"],
      5: ["srd-arcane-hand","srd-cone-of-cold"],
    },
  },
  "alchemist": {
    klasse: "artificer", art: "immer", quelle: "Unterklassenzauber",
    nachStufe: {
      3: ["srd-healing-word","phb-ray-of-sickness"],
      5: ["srd-flaming-sphere","srd-acid-arrow"],
      9: ["srd-gaseous-form","srd-mass-healing-word"],
      13: ["srd-blight","srd-death-ward"],
      17: ["srd-cloudkill","srd-raise-dead"],
    },
  },
  "armorer": {
    klasse: "artificer", art: "immer", quelle: "Unterklassenzauber",
    nachStufe: {
      3: ["srd-magic-missile","srd-thunderwave"],
      5: ["srd-mirror-image","srd-shatter"],
      9: ["srd-hypnotic-pattern","srd-lightning-bolt"],
      13: ["srd-fire-shield","srd-greater-invisibility"],
      17: ["srd-passwall","srd-wall-of-force"],
    },
  },
  "artillerist": {
    klasse: "artificer", art: "immer", quelle: "Unterklassenzauber",
    nachStufe: {
      3: ["srd-shield","srd-thunderwave"],
      5: ["srd-scorching-ray","srd-shatter"],
      9: ["srd-fireball","srd-wind-wall"],
      13: ["srd-ice-storm","srd-wall-of-fire"],
      17: ["srd-cone-of-cold","srd-wall-of-force"],
    },
  },
  "battle-smith": {
    klasse: "artificer", art: "immer", quelle: "Unterklassenzauber",
    nachStufe: {
      3: ["srd-heroism","srd-shield"],
      5: ["srd-branding-smite","srd-warding-bond"],
      9: ["xge-aura-of-vitality","phb-conjure-barrage"],
      13: ["phb-aura-of-purity","srd-fire-shield"],
      17: ["phb-banishing-smite","srd-mass-cure-wounds"],
    },
  },
  "aberrant-mind": {
    klasse: "sorcerer", art: "immer", quelle: "Zusatzzauber",
    nachStufe: {
      1: ["phb-arms-of-hadar","phb-dissonant-whispers","tce-mind-sliver"],
      3: ["srd-calm-emotions","srd-detect-thoughts"],
      5: ["phb-hunger-of-hadar","srd-sending"],
      7: ["srd-black-tentacles","tce-summon-aberration"],
      9: ["srd-telepathic-bond","srd-telekinesis"],
    },
  },
  "clockwork-soul": {
    klasse: "sorcerer", art: "immer", quelle: "Zusatzzauber",
    nachStufe: {
      1: ["srd-alarm","srd-protection-from-evil-and-good"],
      3: ["srd-aid","srd-lesser-restoration"],
      5: ["srd-dispel-magic","srd-protection-from-energy"],
      7: ["srd-freedom-of-movement","tce-summon-construct"],
      9: ["srd-greater-restoration","srd-wall-of-force"],
    },
  },

  // ---------------------------------------------- Nachtrag Xanathar / Tasha
  "peace-domain": {
    klasse: "cleric", art: "immer", quelle: "Domänenzauber",
    nachStufe: {
      1: ["srd-heroism","srd-sanctuary"],
      3: ["srd-aid","srd-warding-bond"],
      5: ["srd-beacon-of-hope","srd-sending"],
      7: ["phb-aura-of-purity","srd-resilient-sphere"],
      9: ["srd-greater-restoration","srd-telepathic-bond"],
    },
  },
  "twilight-domain": {
    klasse: "cleric", art: "immer", quelle: "Domänenzauber",
    nachStufe: {
      1: ["srd-faerie-fire","srd-sleep"],
      3: ["srd-moonbeam","srd-see-invisibility"],
      5: ["xge-aura-of-vitality","srd-tiny-hut"],
      7: ["phb-aura-of-life","srd-greater-invisibility"],
      9: ["phb-circle-of-power","srd-mislead"],
    },
  },
  "circle-of-spores": {
    klasse: "druid", art: "immer", quelle: "Zirkelzauber",
    nachStufe: {
      2: ["srd-chill-touch"],
      3: ["srd-blindness-deafness","srd-gentle-repose"],
      5: ["srd-animate-dead","srd-gaseous-form"],
      7: ["srd-blight","srd-confusion"],
      9: ["srd-cloudkill","srd-contagion"],
    },
  },
  "horizon-walker": {
    klasse: "ranger", art: "immer", quelle: "Zusatzzauber",
    nachStufe: {
      3: ["srd-protection-from-evil-and-good"],
      5: ["srd-misty-step"],
      9: ["srd-haste"],
      13: ["srd-banishment"],
      17: ["srd-teleportation-circle"],
    },
  },
  "monster-slayer": {
    klasse: "ranger", art: "immer", quelle: "Zusatzzauber",
    nachStufe: {
      3: ["srd-protection-from-evil-and-good"],
      5: ["srd-zone-of-truth"],
      9: ["srd-magic-circle"],
      13: ["srd-banishment"],
      17: ["srd-hold-monster"],
    },
  },
  "swarmkeeper": {
    klasse: "ranger", art: "immer", quelle: "Zusatzzauber",
    nachStufe: {
      3: ["srd-faerie-fire"],
      5: ["srd-web"],
      9: ["srd-gaseous-form"],
      13: ["srd-arcane-eye"],
      17: ["srd-insect-plague"],
    },
  },
  "oath-of-the-watchers": {
    klasse: "paladin", art: "immer", quelle: "Eidzauber",
    nachStufe: {
      3: ["srd-alarm","srd-detect-magic"],
      5: ["srd-moonbeam","srd-see-invisibility"],
      9: ["srd-counterspell","srd-nondetection"],
      13: ["phb-aura-of-purity","srd-banishment"],
      17: ["srd-hold-monster","srd-scrying"],
    },
  },
};

// Göttliche Seele: die Zauberliste des Klerikers kommt zu der des Zauberers
// hinzu. Statt jeden Zauber einzeln aufzuzählen wird sie aus dem Bestand
// gebildet - so bleibt sie richtig, wenn Kleriker-Zauber dazukommen.
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.spells)) return;
  const nachGrad = {};
  for (const sp of D.spells) {
    if (!(sp.level >= 1) || !(sp.classes || []).includes("cleric")) continue;
    (nachGrad[sp.level] = nachGrad[sp.level] || []).push(sp.slug);
  }
  window.DND_SUBCLASS_SPELLS["divine-soul"] = {
    klasse: "sorcerer", art: "erweitert", quelle: "Erweiterte Zauberliste", nachGrad,
  };
})();
