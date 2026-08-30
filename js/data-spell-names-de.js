// Zaubernamen nach dem offiziellen deutschen Systemreferenzdokument 5.1.
//
// Wizards of the Coast hat das SRD 5.1 am 26.07.2023 auf Deutsch unter
// CC-BY-4.0 veroeffentlicht. Die Namen in js/data.js stammen aus einer
// eigenen Uebersetzung und weichen bei 171 von 319 Zaubern davon ab -
// "Zerschmettern" statt "Zerbersten", "Zauberhand" statt "Magierhand",
// "Feuerstrahl" statt "Feuerpfeil". Wer am Tisch das deutsche Regelwerk
// aufschlaegt, findet den Zauber sonst nicht wieder.
//
// Abgeglichen gegen die maschinenlesbare Fassung unter
// https://openrpg.de/srd/5e/de/ (318 Zauber). Zugeordnet wurde ueber
// Grad, Reichweite, Wirkzeit und Komponenten, nicht ueber den Namen.
//
// Schluessel ist der Slug, nicht der Name: mehrere Umbenennungen bilden
// Ketten und Ringe (unser "Fluch" wird zu "Verderben", unser "Verderben" zu
// "Plage", unser "Fluch auferlegen" zu "Fluch"). Ueber Namen angewandt
// wuerden sie sich gegenseitig ueberschreiben.
//
// Der zweite Eintrag ist der bisherige Name. Er bleibt als Suchbegriff
// erhalten, damit niemand seinen Zauber verliert, nur weil er umbenannt wurde.
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.spells)) return;

  // slug: [offizieller Name, bisheriger Name]
  const NAMEN = {
    "srd-antipathy-sympathy": ["Antipathie/Sympathie", "Abneigung/Zuneigung"],
    "srd-contact-other-plane": ["Kontakt zu anderen Ebenen", "Andere Ebene kontaktieren"],
    "srd-antilife-shell": ["Schutzhülle gegen Lebendes", "Anti-Leben-Schale"],
    "srd-antimagic-field": ["Antimagisches Feld", "Antimagiefeld"],
    "srd-arcane-sword": ["Arkanes Schwert", "Arkane Klinge"],
    "srd-arcanists-magic-aura": ["Magische Aura des Arkanisten", "Arkane Magieaura"],
    "srd-astral-projection": ["Astrale Projektion", "Astralprojektion"],
    "srd-disintegrate": ["Auflösung", "Auflösen"],
    "srd-forbiddance": ["Zutritt verwehren", "Bann"],
    "srd-dispel-magic": ["Magie bannen", "Bannen"],
    "srd-barkskin": ["Rindenhaut", "Baumhaut"],
    "srd-tree-stride": ["Hölzerner Weg", "Baumschritt"],
    "srd-vicious-mockery": ["Gehässiger Spott", "Bissiger Spott"],
    "srd-seeming": ["Äußerlichkeiten", "Blendwerk"],
    "srd-blink": ["Flimmern", "Blinzeln"],
    "srd-call-lightning": ["Blitze herbeirufen", "Blitz rufen"],
    "srd-lightning-bolt": ["Blitz", "Blitzstrahl"],
    "srd-dispel-evil-and-good": ["Gutes und Böses bannen", "Bosheit und Güte bannen"],
    "srd-detect-evil-and-good": ["Gutes und Böses entdecken", "Bosheit und Güte entdecken"],
    "srd-branding-smite": ["Brandmarkendes Niederstrecken", "Brandmalender Hieb"],
    "srd-incendiary-cloud": ["Flammende Wolke", "Brennende Wolke"],
    "srd-eyebite": ["Böser Blick", "Bösblick"],
    "srd-druidcraft": ["Druidenkunst", "Druidenwerk"],
    "srd-planar-binding": ["Bindung der Ebenen", "Ebenenbindung"],
    "srd-planar-ally": ["Verbündeter aus den Ebenen", "Ebenenverbündeter"],
    "srd-expeditious-retreat": ["Rascher Rückzug", "Eiliger Rückzug"],
    "srd-calm-emotions": ["Gefühle besänftigen", "Emotionen beruhigen"],
    "srd-modify-memory": ["Erinnerung verändern", "Erinnerung ändern"],
    "srd-continual-flame": ["Dauerhafte Flamme", "Ewige Flamme"],
    "srd-fabricate": ["Verarbeitung", "Fabrizieren"],
    "srd-contingency": ["Notfall", "Fallschirmzauber"],
    "srd-color-spray": ["Sprühende Farben", "Farbenspiel"],
    "srd-conjure-fey": ["Feenwesen beschwören", "Fee beschwören"],
    "srd-fire-bolt": ["Feuerpfeil", "Feuerstrahl"],
    "srd-produce-flame": ["Flammen erzeugen", "Flamme erzeugen"],
    "srd-bane": ["Verderben", "Fluch"],
    "srd-bestow-curse": ["Fluch", "Fluch auferlegen"],
    "srd-remove-curse": ["Fluch brechen", "Fluch entfernen"],
    "srd-freezing-sphere": ["Frostsphäre", "Frostkugel"],
    "srd-enhance-ability": ["Attribut verbessern", "Fähigkeit verbessern"],
    "srd-guidance": ["Göttliche Führung", "Führung"],
    "srd-hideous-laughter": ["Fürchterlicher Lachanfall", "Fürchterliches Gelächter"],
    "srd-prestidigitation": ["Taschenspielerei", "Gaukelei"],
    "srd-detect-thoughts": ["Gedanken wahrnehmen", "Gedanken lesen"],
    "srd-mind-blank": ["Gedankenleere", "Geistesschild"],
    "srd-spiritual-weapon": ["Waffe des Glaubens", "Geistige Waffe"],
    "srd-polymorph": ["Verwandlung", "Gestaltwandel"],
    "srd-shapechange": ["Gestaltwandel", "Gestaltwechsel"],
    "srd-poison-spray": ["Gift versprühen", "Giftsprühnebel"],
    "srd-weird": ["Unheimliches Schicksal", "Grauen"],
    "srd-sleet-storm": ["Schneesturm", "Graupelsturm"],
    "srd-greater-restoration": ["Vollständige Genesung", "Große Wiederherstellung"],
    "srd-major-image": ["Mächtiges Trugbild", "Großes Trugbild"],
    "srd-greater-invisibility": ["Mächtige Unsichtbarkeit", "Größere Unsichtbarkeit"],
    "srd-sacred-flame": ["Heilige Flamme", "Heiliges Feuer"],
    "srd-clairvoyance": ["Hellsehen", "Hellsicht"],
    "srd-aid": ["Beistand", "Hilfe"],
    "srd-conjure-celestial": ["Celestisches Wesen beschwören", "Himmlisches Wesen beschwören"],
    "srd-hellish-rebuke": ["Höllischer Tadel", "Höllischer Verweis"],
    "srd-illusory-script": ["Illusionsschrift", "Illusorische Schrift"],
    "srd-mislead": ["Ablenkung", "Irreführen"],
    "srd-hunters-mark": ["Zeichen des Jägers", "Jägerzeichen"],
    "srd-chill-touch": ["Kalte Hand", "Kalte Berührung"],
    "srd-conjure-minor-elementals": ["Schwache Elementare beschwören", "Kleine Elementare beschwören"],
    "srd-tiny-hut": ["Winzige Hütte", "Kleine Hütte"],
    "srd-minor-illusion": ["Einfache Illusion", "Kleine Illusion"],
    "srd-lesser-restoration": ["Schwache Genesung", "Kleine Wiederherstellung"],
    "srd-commune": ["Heiliges Gespräch", "Kommunion"],
    "srd-counterspell": ["Gegenzauber", "Konterzauber"],
    "srd-forcecage": ["Energiekäfig", "Kraftkäfig"],
    "srd-wall-of-force": ["Energiewand", "Kraftwand"],
    "srd-locate-creature": ["Kreatur aufspüren", "Kreatur orten"],
    "srd-maze": ["Irrgarten", "Labyrinth"],
    "srd-longstrider": ["Lange Schritte", "Langschreiter"],
    "srd-legend-lore": ["Sagenkunde", "Legendenkunde"],
    "srd-guiding-bolt": ["Lenkendes Geschoss", "Leuchtender Bolzen"],
    "srd-levitate": ["Schweben", "Levitation"],
    "srd-power-word-stun": ["Wort der Macht: Betäubung", "Machtwort: Betäuben"],
    "srd-power-word-kill": ["Wort der Macht: Tod", "Machtwort: Töten"],
    "srd-magic-circle": ["Schutzkreis", "Magischer Kreis"],
    "srd-mass-heal": ["Massen-Heilung", "Massenheilung"],
    "srd-mass-suggestion": ["Massen-Einflüsterung", "Massenvorschlag"],
    "srd-mass-cure-wounds": ["Massen-Wunden heilen", "Massenwundenheilung"],
    "srd-commune-with-nature": ["Einswerden mit der Natur", "Mit der Natur verbinden"],
    "srd-purify-food-and-drink": ["Nahrung und Wasser reinigen", "Nahrung und Trank reinigen"],
    "srd-locate-object": ["Gegenstand aufspüren", "Objekt orten"],
    "srd-animate-objects": ["Gegenstände beleben", "Objekte beleben"],
    "srd-nondetection": ["Unauffindbarkeit", "Ortungsschutz"],
    "srd-gate": ["Tor", "Portal"],
    "srd-prismatic-wall": ["Regenbogenwand", "Prismatische Wand"],
    "srd-prismatic-spray": ["Regenbogenspiel", "Prismatisches Sprühen"],
    "srd-private-sanctum": ["Privates Heiligtum", "Privates Refugium"],
    "srd-programmed-illusion": ["Vorbestimmtes Trugbild", "Programmiertes Trugbild"],
    "srd-magnificent-mansion": ["Herrliches Herrenhaus", "Prächtiges Anwesen"],
    "srd-regenerate": ["Regeneration", "Regenerieren"],
    "srd-reincarnate": ["Wiedergeburt", "Reinkarnation"],
    "srd-giant-insect": ["Rieseninsekt", "Riesenungeziefer"],
    "srd-harm": ["Leid", "Schaden"],
    "srd-grease": ["Schmieren", "Schmierseife"],
    "srd-protection-from-evil-and-good": ["Schutz vor Gut und Böse", "Schutz vor Bosheit und Güte"],
    "srd-glyph-of-warding": ["Glyphe des Schutzes", "Schutzsymbol"],
    "srd-reverse-gravity": ["Schwerkraft umkehren", "Schwerkraftumkehr"],
    "srd-warding-bond": ["Schützendes Band", "Schützende Bindung"],
    "srd-bless": ["Segnen", "Segen"],
    "srd-alter-self": ["Gestalt verändern", "Selbst verändern"],
    "srd-sending": ["Verständigung", "Senden"],
    "srd-contagion": ["Ansteckung", "Seuche"],
    "srd-true-strike": ["Zielsicherer Schlag", "Sicherer Schlag"],
    "srd-scrying": ["Ausspähung", "Skrying"],
    "srd-instant-summons": ["Sofortige Beschwörung", "Sofortige Herbeirufung"],
    "srd-sunburst": ["Sonnenfeuer", "Sonnenausbruch"],
    "srd-mirror-image": ["Spiegelbilder", "Spiegelbild"],
    "srd-tongues": ["Zungen", "Sprachengabe"],
    "srd-jump": ["Springen", "Sprung"],
    "srd-pass-without-trace": ["Spurloses Gehen", "Spurlos"],
    "srd-ray-of-enfeeblement": ["Schwächestrahl", "Strahl der Schwäche"],
    "srd-silent-image": ["Lautloses Trugbild", "Stummes Trugbild"],
    "srd-teleport": ["Teleportieren", "Teleportation"],
    "srd-teleportation-circle": ["Kreis der Teleportation", "Teleportationskreis"],
    "srd-locate-animals-or-plants": ["Tiere oder Pflanzen aufspüren", "Tiere oder Pflanzen orten"],
    "srd-animal-shapes": ["Tierform", "Tiergestalten"],
    "srd-spare-the-dying": ["Verschonung der Sterbenden", "Tod abwenden"],
    "srd-finger-of-death": ["Finger des Todes", "Todesfinger"],
    "srd-animate-dead": ["Tote beleben", "Toten Belebung"],
    "srd-raise-dead": ["Tote erwecken", "Toten erwecken"],
    "srd-transport-via-plants": ["Pflanzentor", "Transport via Pflanzen"],
    "srd-faithful-hound": ["Treuer Hund", "Treuer Wachhund"],
    "srd-hallucinatory-terrain": ["Scheingelände", "Trugbildgelände"],
    "srd-simulacrum": ["Simulakrum", "Trugbildkopie"],
    "srd-mirage-arcane": ["Arkane Spiegelung", "Trugbildlandschaft"],
    "srd-phantom-steed": ["Geisterross", "Trugbildreittier"],
    "srd-phantasmal-killer": ["Tödliches Phantom", "Trugbildtöter"],
    "srd-eldritch-blast": ["Unheimlicher Strahl", "Unheilvolle Explosion"],
    "srd-see-invisibility": ["Unsichtbares sehen", "Unsichtbarkeit sehen"],
    "srd-vampiric-touch": ["Vampirgriff", "Vampirische Berührung"],
    "srd-feeblemind": ["Schwachsinn", "Verblödung"],
    "srd-blight": ["Plage", "Verderben"],
    "srd-disguise-self": ["Selbstverkleidung", "Verkleiden"],
    "srd-sequester": ["Verbergen", "Verwahrung"],
    "srd-delayed-blast-fireball": ["Spätzündender Feuerball", "Verzögerter Feuerball"],
    "srd-foresight": ["Voraussicht", "Vorahnung"],
    "srd-suggestion": ["Einflüsterung", "Vorschlag"],
    "srd-guards-and-wards": ["Wächter und Hüter", "Wachen und Bannkreise"],
    "srd-true-seeing": ["Wahrer Blick", "Wahre Sicht"],
    "srd-true-polymorph": ["Wahre Verwandlung", "Wahrer Gestaltwandel"],
    "srd-divination": ["Weissagung", "Wahrsagung"],
    "srd-conjure-woodland-beings": ["Wesen des Waldes beschwören", "Waldwesen beschwören"],
    "srd-passwall": ["Wände passieren", "Wanddurchquerung"],
    "srd-create-or-destroy-water": ["Wasser erschaffen oder zerstören", "Wasser erschaffen oder vernichten"],
    "srd-water-breathing": ["Wasser atmen", "Wasseratmung"],
    "srd-water-walk": ["Auf Wasser gehen", "Wasserwandeln"],
    "srd-hallow": ["Weihen", "Weihe"],
    "srd-augury": ["Vorahnung", "Weissagung"],
    "srd-control-weather": ["Wetterkontrolle", "Wetter kontrollieren"],
    "srd-resistance": ["Widerstand (Resistenz*)", "Widerstand"],
    "srd-resilient-sphere": ["Unverwüstliche Sphäre", "Widerstandsfähige Sphäre"],
    "srd-wind-wall": ["Windwall", "Windwand"],
    "srd-wind-walk": ["Windwandeln", "Windwandel"],
    "srd-healing-word": ["Heilendes Wort", "Wort der Heilung"],
    "srd-mass-healing-word": ["Massen-Heilendes Wort", "Wort der Massenheilung"],
    "srd-word-of-recall": ["Rückruf", "Wort der Rückkehr"],
    "srd-inflict-wounds": ["Wunden verursachen", "Wunden schlagen"],
    "srd-goodberry": ["Gute Beeren", "Wunderbeere"],
    "srd-guardian-of-faith": ["Hüter des Glaubens", "Wächter des Glaubens"],
    "srd-mage-hand": ["Magierhand", "Zauberhand"],
    "srd-mage-armor": ["Magierrüstung", "Zauberrüstung"],
    "srd-time-stop": ["Zeitstopp", "Zeit anhalten"],
    "srd-shatter": ["Zerbersten", "Zerschmettern"],
    "srd-sanctuary": ["Heiligtum", "Zufluchtsort"],
    "srd-glibness": ["Redegewandtheit", "Zungenfertigkeit"],
    "srd-etherealness": ["Ätherische Gestalten", "Ätherwandeln"],
  };

  // Die Zauberschulen heissen offiziell anders als bei uns. "Erkenntnismagie"
  // kommt im offiziellen Dokument genau einmal vor, "Erkenntnis" 28-mal -
  // wir folgen der haeufigen Schreibweise.
  const SCHULEN = { "Anzeigemagie": "Erkenntnis", "Bannmagie": "Bann" };

  for (const s of D.spells) {
    const eintrag = NAMEN[s.slug];
    if (eintrag) {
      s.name = eintrag[0];
      // Der alte Name wandert in die Suchbegriffe (siehe searchEntries).
      s.aliases = [...new Set([...(s.aliases || []), eintrag[1]])];
    }
    if (SCHULEN[s.school]) s.school = SCHULEN[s.school];
  }

  D.spellNameSource = "SRD 5.1 DE (Wizards of the Coast, CC-BY-4.0)";
})();
