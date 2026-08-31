// Namen der magischen Gegenstände nach dem offiziellen deutschen
// Systemreferenzdokument 5.1.
//
// Dieselbe Quelle wie bei Zaubern und Monstern (Wizards of the Coast,
// CC-BY-4.0, maschinenlesbar unter https://openrpg.de/srd/5e/de/, 240
// Gegenstände) - aber ausdrücklich NICHT dasselbe Verfahren.
//
// Bei Zaubern und Monstern liess sich über Spielwerte zuordnen (Grad,
// Reichweite, Trefferpunkte). Magische Gegenstände haben dafür zu wenig
// harte Zahlen: übrig bleiben Art und Seltenheit, und die teilen sich
// Dutzende Einträge. Ein Abgleich über Namensähnlichkeit paarte deshalb
// nachweislich falsch - "Streitkolben des Schreckens" landete bei
// "Streitkolben des Niederstreckens" (das ist Mace of Smiting), richtig
// ist "Streitkolben des Terrors".
//
// Zugeordnet wurde deshalb über den englischen Slug, den unsere Datensätze
// ohnehin tragen ("srd-magic-mace-of-terror"), gegen die offizielle Liste
// nach Art gruppiert - Ring zu Ring, Stab zu Stab, Waffe zu Waffe.
//
// Nicht übernommen wurden die Sammeleinträge des offiziellen Dokuments
// ("Rüstung, +1, +2 oder +3", "Waffe, +1, +2 oder +3", "Zauberstab des
// Kriegsmagiers, +1, +2 oder +3"): wir führen die Stufen als eigene
// Gegenstände, das ist im Inventar brauchbarer als ein Sammelname. Ebenso
// bleiben unsere Varianten ohne offizielles Gegenstück unverändert - etwa
// "Ring der Säureresistenz", den das Regelwerk unter "Ring des
// Widerstands" zusammenfasst.
//
// Der zweite Eintrag ist der bisherige Name; er bleibt als Suchbegriff
// erhalten (siehe searchEntries in js/lib.js).
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.items)) return;

  // slug: [offizieller Name, bisheriger Name]
  const NAMEN = {
    "srd-magic-adamantine-armor": ["Adamantrüstung", "Adamant-Rüstung"],
    "srd-magic-periapt-of-health": ["Anhänger der Gesundheit", "Amulett der Gesundheit (Krankheitsschutz)"],
    "srd-magic-periapt-of-wound-closure": ["Anhänger der Wundheilung", "Amulett des Wundverschlusses"],
    "srd-magic-amulet-of-proof-against-detection-and-location": ["Amulett des Schutzes gegen Ortung und Ausspähung", "Amulett gegen Entdeckung und Ortung"],
    "srd-magic-bracers-of-archery": ["Armschienen des Bogenschützen", "Armschienen der Bogenschützen"],
    "srd-magic-eyes-of-charming": ["Augen der Bezauberung", "Augen des Bezauberns"],
    "srd-magic-broom-of-flying": ["Flugbesen", "Besen des Fliegens"],
    "srd-magic-bag-of-tricks": ["Trickbeutel", "Beutel der Tricks"],
    "srd-magic-goggles-of-night": ["Nachtbrille", "Brille der Nacht"],
    "srd-magic-brooch-of-shielding": ["Brosche des Abschirmens", "Brosche der Abschirmung"],
    "srd-magic-dimensional-shackles": ["Dimensionsfesseln", "Dimensionale Fesseln"],
    "srd-magic-dagger-of-venom": ["Dolch des Gifts", "Dolch des Giftes"],
    "srd-magic-iron-bands-of-binding": ["Eisenbänder des Bindens", "Eiserne Fesselbänder"],
    "srd-magic-elven-chain": ["Elfenrüstung", "Elfenkette"],
    "srd-magic-folding-boat": ["Faltboot", "Faltbares Boot"],
    "srd-magic-figurine-of-wondrous-power": ["Figur der wundersamen Kraft", "Figur der wundersamen Macht"],
    "srd-magic-eversmoking-bottle": ["Rauchflasche", "Flasche des ewigen Rauchs"],
    "srd-magic-wings-of-flying": ["Zauberflügel", "Flügel des Fliegens"],
    "srd-magic-frost-brand": ["Frostbrand", "Frostklinge"],
    "srd-magic-potion-of-poison": ["Trank des Gifts", "Gifttrank"],
    "srd-magic-chime-of-opening": ["Glocke des Öffnens", "Glockenspiel des Öffnens"],
    "srd-magic-belt-of-dwarvenkind": ["Zwergengürtel", "Gürtel des Zwergenvolkes"],
    "srd-magic-hammer-of-thunderbolts": ["Hammer des Blitzschlags", "Hammer der Donnerkeile"],
    "srd-magic-gauntlets-of-ogre-power": ["Panzerhandschuhe der Ogerkraft", "Handschuhe der Ogermacht"],
    "srd-magic-helm-of-brilliance": ["Helm der Pracht", "Helm des Glanzes"],
    "srd-magic-helm-of-comprehending-languages": ["Helm des Sprachenverstehens", "Helm des Sprachverständnisses"],
    "srd-magic-horn-of-blasting": ["Horn der Sprengung", "Horn des Sprengens"],
    "srd-magic-ioun-stone": ["Ionenstein", "Ioun-Stein"],
    "srd-magic-gem-of-brightness": ["Edelstein der Helligkeit", "Juwel des Lichtglanzes"],
    "srd-magic-gem-of-seeing": ["Edelstein des Sehens", "Juwel des Sehens"],
    "srd-magic-deck-of-many-things": ["Schicksalskarten", "Kartenspiel der vielen Dinge"],
    "srd-magic-luck-blade": ["Glücksklinge", "Klinge des Glücks"],
    "srd-magic-bead-of-force": ["Perle der Kraft", "Kraftperle"],
    "srd-magic-scimitar-of-speed": ["Krummsäbel der Geschwindigkeit", "Krummsäbel der Schnelligkeit"],
    "srd-magic-lantern-of-revealing": ["Laterne der Enttarnung", "Laterne der Enthüllung"],
    "srd-magic-sovereign-glue": ["Ewiger Leim", "Meisterkleber"],
    "srd-magic-mithral-armor": ["Mithralrüstung", "Mithrilrüstung"],
    "srd-magic-slippers-of-spider-climbing": ["Schuhe des Spinnenkletterns", "Pantoffeln des Spinnenkletterns"],
    "srd-magic-plate-armor-of-etherealness": ["Ritterrüstung der Körperlosigkeit", "Plattenrüstung der Ätherwandlung"],
    "srd-magic-handy-haversack": ["Praktischer Rucksack", "Praktischer Ranzen"],
    "srd-magic-ring-of-evasion": ["Ring des Ausweichens", "Ring der Ausweichkunst"],
    "srd-magic-ring-of-djinni-summoning": ["Ring der Dschinni-Beschwörung", "Ring der Dschinn-Beschwörung"],
    "srd-magic-ring-of-elemental-command": ["Ring der Elementar-Herrschaft", "Ring der Elementarherrschaft"],
    "srd-magic-ring-of-resistance": ["Ring des Widerstands", "Ring der Resistenz"],
    "srd-magic-ring-of-x-ray-vision": ["Ring des Röntgenblicks", "Ring der Röntgensicht"],
    "srd-magic-ring-of-spell-storing": ["Ring des Zauberspeichers", "Ring der Zauberspeicherung"],
    "srd-magic-ring-of-spell-turning": ["Ring des Zauberwendens", "Ring der Zauberumkehr"],
    "srd-magic-ring-of-mind-shielding": ["Ring der Gedankenabschirmung", "Ring des Geistesschutzes"],
    "srd-magic-ring-of-animal-influence": ["Ring des Tierumgangs", "Ring des Tiereinflusses"],
    "srd-magic-ring-of-water-walking": ["Ring des Wasserlaufens", "Ring des Wasserwandelns"],
    "srd-magic-robe-of-the-archmagi": ["Robe des Erzmagiers", "Robe der Erzmagier"],
    "srd-magic-robe-of-useful-items": ["Robe der nützlichen Dinge", "Robe der nützlichen Gegenstände"],
    "srd-magic-nine-lives-stealer": ["Dieb der neun Leben", "Räuber der neun Leben"],
    "srd-magic-armor-of-resistance": ["Rüstung des Widerstands", "Rüstung der Resistenz"],
    "srd-magic-bag-of-holding": ["Nimmervoller Beutel", "Sack der Verwahrung"],
    "srd-magic-bag-of-devouring": ["Fraßbeutel", "Sack des Verschlingens"],
    "srd-magic-spell-scroll": ["Zauberschriftrolle", "Schriftrolle mit Zauberspruch"],
    "srd-magic-sword-of-life-stealing": ["Schwert des Lebensentzugs", "Schwert des Lebensraubs"],
    "srd-magic-rope-of-entanglement": ["Fesselseil", "Seil der Verstrickung"],
    "srd-magic-instant-fortress": ["Flotte Festung", "Sofortfestung"],
    "srd-magic-javelin-of-lightning": ["Wurfspeer des Blitzes", "Speer des Blitzes"],
    "srd-magic-sphere-of-annihilation": ["Sphäre des Nichts", "Sphäre der Vernichtung"],
    "srd-magic-mirror-of-life-trapping": ["Seelenspiegel", "Spiegel der Lebensfalle"],
    "srd-magic-staff-of-the-magi": ["Stab des Magus", "Stab der Magier"],
    "srd-magic-staff-of-the-woodlands": ["Stab der Waldlande", "Stab der Wälder"],
    "srd-magic-staff-of-swarming-insects": ["Stab der Insektenschwärme", "Stab der schwärmenden Insekten"],
    "srd-magic-staff-of-charming": ["Stab der Bezauberung", "Stab des Bezauberns"],
    "srd-magic-staff-of-frost": ["Stab des Frosts", "Stab des Frostes"],
    "srd-magic-staff-of-withering": ["Stab der Verkümmerung", "Stab des Verdorrens"],
    "srd-magic-staff-of-striking": ["Stab des Schlagens", "Stab des Zuschlagens"],
    "srd-magic-staff-of-thunder-and-lightning": ["Stab des Blitzes und Donners", "Stab von Donner und Blitz"],
    "srd-magic-stone-of-good-luck-luckstone": ["Stein des Glücks (Glücksstein)", "Stein des Glücks"],
    "srd-magic-boots-of-levitation": ["Stiefel des Schwebens", "Stiefel der Levitation"],
    "srd-magic-boots-of-elvenkind": ["Stiefel der Elfen", "Stiefel des Elfenvolkes"],
    "srd-magic-circlet-of-blasting": ["Diadem des Versengens", "Stirnreif des Sprengens"],
    "srd-magic-mace-of-disruption": ["Streitkolben des Zusammenbruchs", "Streitkolben der Zerschlagung"],
    "srd-magic-mace-of-terror": ["Streitkolben des Terrors", "Streitkolben des Schreckens"],
    "srd-magic-mace-of-smiting": ["Streitkolben des Niederstreckens", "Streitkolben des Zerschmetterns"],
    "srd-magic-potion-of-gaseous-form": ["Trank der gasförmigen Gestalt", "Trank der Gasförmigkeit"],
    "srd-magic-potion-of-clairvoyance": ["Trank des Hellsehens", "Trank der Hellsicht"],
    "srd-magic-potion-of-resistance": ["Trank des Widerstands", "Trank der Resistenz"],
    "srd-magic-cloak-of-arachnida": ["Umhang der Spinnentiere", "Umhang der Spinnen"],
    "srd-magic-cloak-of-displacement": ["Umhang der Verlagerung", "Umhang der Verschiebung"],
    "srd-magic-cloak-of-elvenkind": ["Elfenumhang", "Umhang des Elfenvolkes"],
    "srd-magic-cape-of-the-mountebank": ["Umhang des Scharlatans", "Umhang des Marktschreiers"],
    "srd-magic-immovable-rod": ["Unbewegliches Zepter", "Unbeweglicher Stab"],
    "srd-magic-universal-solvent": ["Universelles Lösungsmittel", "Universallösungsmittel"],
    "srd-magic-glamoured-studded-leather-armor": ["Verzaubertes beschlagenes Leder", "Verzauberte Beschlagene Lederrüstung"],
    "srd-magic-vorpal-sword": ["Henkersschwert", "Vorpal-Schwert"],
    "srd-magic-spellguard-shield": ["Zauberabwehrschild", "Zauberschutzschild"],
    "srd-magic-wand-of-lightning-bolts": ["Zauberstab der Blitzschläge", "Zauberstab der Blitzstrahlen"],
    "srd-magic-wand-of-enemy-detection": ["Zauberstab der Feindeslokalisierung", "Zauberstab der Feindentdeckung"],
    "srd-magic-wand-of-fear": ["Zauberstab der Angst", "Zauberstab der Furcht"],
    "srd-magic-wand-of-magic-detection": ["Zauberstab der Magieerkennung", "Zauberstab der Magieentdeckung"],
    "srd-magic-wand-of-magic-missiles": ["Zauberstab der magischen Geschosse", "Zauberstab der Magischen Geschosse"],
    "srd-magic-wand-of-polymorph": ["Zauberstab der Verwandlung", "Zauberstab des Gestaltwandels"],
    "srd-magic-rod-of-lordly-might": ["Zepter der herrschaftlichen Macht", "Zepter der Herrschermacht"],
    "srd-magic-dwarven-plate": ["Zwergische Ritterrüstung", "Zwergenplatte"],
    "srd-magic-dwarven-thrower": ["Zwergischer Wurfhammer", "Zwergenwerfer"],
    "srd-magic-oil-of-etherealness": ["Öl der Körperlosigkeit", "Öl der Ätherwandlung"],

    // Kein magischer Gegenstand, aber derselbe Anlass: "Rute" und "Stab"
    // hiessen beide "Stab", also zeigte die Ausruestungsliste denselben
    // Namen zweimal mit verschiedenem Preis. Das Regelwerk nennt den
    // Zauberfokus Rod "Zepter" - passend zu den Zepter-Gegenstaenden oben.
    "srd-gear-rod": ["Zepter", "Stab"],
  };

  for (const item of D.items) {
    const eintrag = NAMEN[item.slug];
    if (!eintrag || item.name !== eintrag[1]) continue;
    item.name = eintrag[0];
    item.aliases = [...new Set([...(item.aliases || []), eintrag[1]])];
  }
})();
