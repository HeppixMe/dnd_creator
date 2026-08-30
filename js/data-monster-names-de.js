// Monsternamen nach dem offiziellen deutschen Systemreferenzdokument 5.1.
//
// Dieselbe Quelle und dasselbe Verfahren wie bei js/data-spell-names-de.js:
// Wizards of the Coast, CC-BY-4.0, maschinenlesbar unter
// https://openrpg.de/srd/5e/de/ (317 Kreaturen). Zugeordnet wurde ueber
// Herausforderungsgrad, Ruestungsklasse und Trefferpunkte, nicht ueber den
// Namen; mehrdeutige Gruppen zusaetzlich ueber Namensaehnlichkeit.
//
// Der Bestand hatte etliche gar nicht uebersetzte Namen ("Bugbear", "Imp",
// "Mimic", "Roper", "Stirge", "Treant", "Wraith") und eigene Erfindungen
// ("Hörnerdevil" statt "Hornteufel"). Wer die Kreatur im deutschen
// Regelwerk nachschlaegt, findet sie jetzt unter demselben Namen.
//
// Nicht uebernommen wurden: Eintraege, bei denen die offizielle Fassung eine
// Variantenzeile in den Namen gezogen hat, und unsere praeziseren Namen der
// Lykanthropen-Formen ("Werbär (Menschenform)" statt nur "Werbär") - wir
// fuehren die drei Formen als eigene Statblocks, das Original nicht.
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.monsters)) return;

  // slug: [offizieller Name, bisheriger Name]
  const NAMEN = {
    "srd-monster-noble": ["Adeliger", "Adliger"],
    "srd-monster-nightmare": ["Nachtmahr", "Alptraum"],
    "srd-monster-adult-blue-dragon": ["Ausgewachsener blauer Drache", "Ausgewachsener Blauer Drache"],
    "srd-monster-adult-bronze-dragon": ["Ausgewachsener Bronzedrache", "Ausgewachsener Bronzener Drache"],
    "srd-monster-adult-gold-dragon": ["Ausgewachsener Golddrache", "Ausgewachsener Goldener Drache"],
    "srd-monster-adult-green-dragon": ["Ausgewachsener grüner Drache", "Ausgewachsener Grüner Drache"],
    "srd-monster-adult-copper-dragon": ["Ausgewachsener Kupferdrache", "Ausgewachsener Kupferner Drache"],
    "srd-monster-adult-brass-dragon": ["Ausgewachsener Messingdrache", "Ausgewachsener Messingener Drache"],
    "srd-monster-adult-red-dragon": ["Ausgewachsener roter Drache", "Ausgewachsener Roter Drache"],
    "srd-monster-adult-black-dragon": ["Ausgewachsener schwarzer Drache", "Ausgewachsener Schwarzer Drache"],
    "srd-monster-adult-silver-dragon": ["Ausgewachsener Silberdrache", "Ausgewachsener Silberner Drache"],
    "srd-monster-adult-white-dragon": ["Ausgewachsener weißer Drache", "Ausgewachsener Weißer Drache"],
    "srd-monster-bearded-devil": ["Bartteufel", "Bartdevil"],
    "srd-monster-blue-dragon-wyrmling": ["Blauer Drachennestling", "Blauer Drache (Wyrmling)"],
    "srd-monster-blink-dog": ["Flimmerhund", "Blinzelhund"],
    "srd-monster-bronze-dragon-wyrmling": ["Bronzedrachennestling", "Bronzener Drache (Wyrmling)"],
    "srd-monster-bugbear": ["Grottenschrat", "Bugbear"],
    "srd-monster-bulette": ["Landhai", "Bulette"],
    "srd-monster-steam-mephit": ["Dampf-Mephit", "Dampfmephit"],
    "srd-monster-drider": ["Drinne", "Drider"],
    "srd-monster-drow": ["Drow (Elf)", "Drow"],
    "srd-monster-djinni": ["Dschinni", "Dschinn"],
    "srd-monster-darkmantle": ["Düstermantel", "Dunkelmantel"],
    "srd-monster-lizard": ["Eidechse", "Echse"],
    "srd-monster-efreeti": ["Ifriti", "Efreet"],
    "srd-monster-ice-devil": ["Eisteufel", "Eisdevil"],
    "srd-monster-ice-mephit": ["Eis-Mephit", "Eismephit"],
    "srd-monster-erinyes": ["Erinnye", "Erinys"],
    "srd-monster-awakened-tree": ["Erwachter Baum", "Erweckter Baum"],
    "srd-monster-awakened-shrub": ["Erwachter Busch", "Erweckter Strauch"],
    "srd-monster-ettercap": ["Atterkopp", "Ettercap"],
    "srd-monster-sprite": ["Feengeist", "Fee"],
    "srd-monster-gargoyle": ["Gargyl", "Gargyle"],
    "srd-monster-gibbering-mouther": ["Plapperndes Hundertmaul", "Geifermaul"],
    "srd-monster-spirit-naga": ["Geisternaga", "Geister-Naga"],
    "srd-monster-specter": ["Schreckgespenst", "Gespenst"],
    "srd-monster-ghast": ["Grul", "Ghast"],
    "srd-monster-gold-dragon-wyrmling": ["Golddrachennestling", "Goldener Drache (Wyrmling)"],
    "srd-monster-gray-ooze": ["Grauschlick", "Grauer Schleim"],
    "srd-monster-dire-wolf": ["Schreckenswolf", "Grimmwolf"],
    "srd-monster-green-hag": ["Grüne Vettel", "Grüne Hexe"],
    "srd-monster-green-dragon-wyrmling": ["Grüner Drachennestling", "Grüner Drache (Wyrmling)"],
    "srd-monster-half-red-dragon-veteran": ["Halbroter Drachenveteran", "Halbroter-Drachen-Veteran"],
    "srd-monster-hippogriff": ["Pferdegreif", "Hippogreif"],
    "srd-monster-pit-fiend": ["Höllenschlundteufel", "Höllenfürst"],
    "srd-monster-horned-devil": ["Hornteufel", "Hörnerdevil"],
    "srd-monster-imp": ["Teufelchen", "Imp"],
    "srd-monster-young-blue-dragon": ["Junger blauer Drache", "Junger Blauer Drache"],
    "srd-monster-young-bronze-dragon": ["Junger Bronzedrache", "Junger Bronzener Drache"],
    "srd-monster-young-gold-dragon": ["Junger Golddrache", "Junger Goldener Drache"],
    "srd-monster-young-green-dragon": ["Junger grüner Drache", "Junger Grüner Drache"],
    "srd-monster-young-copper-dragon": ["Junger Kupferdrache", "Junger Kupferner Drache"],
    "srd-monster-young-brass-dragon": ["Junger Messingdrache", "Junger Messingener Drache"],
    "srd-monster-young-red-dragon": ["Junger roter Drache", "Junger Roter Drache"],
    "srd-monster-young-black-dragon": ["Junger schwarzer Drache", "Junger Schwarzer Drache"],
    "srd-monster-young-silver-dragon": ["Junger Silberdrache", "Junger Silberner Drache"],
    "srd-monster-young-white-dragon": ["Junger weißer Drache", "Junger Weißer Drache"],
    "srd-monster-hunter-shark": ["Jagdhai", "Jägerhai"],
    "srd-monster-chain-devil": ["Kettenteufel", "Kettendevil"],
    "srd-monster-bone-devil": ["Knochenteufel", "Knochendevil"],
    "srd-monster-cockatrice": ["Schreckhahn", "Kokatrice"],
    "srd-monster-copper-dragon-wyrmling": ["Kupferdrachennestling", "Kupferner Drache (Wyrmling)"],
    "srd-monster-magma-mephit": ["Magma-Mephit", "Magmamephit"],
    "srd-monster-merrow": ["Seeoger", "Merrow"],
    "srd-monster-brass-dragon-wyrmling": ["Messingdrachennestling", "Messingener Drache (Wyrmling)"],
    "srd-monster-mimic": ["Mimik", "Mimic"],
    "srd-monster-night-hag": ["Nachtvettel", "Nachthexe"],
    "srd-monster-ochre-jelly": ["Ockergallerte", "Ockergallert"],
    "srd-monster-ogre-zombie": ["Ogerzombie", "Oger-Zombie"],
    "srd-monster-plesiosaurus": ["Plesiosaurier", "Plesiosaurus"],
    "srd-monster-swarm-of-quippers": ["Quippernschwarm", "Quipperschwarm"],
    "srd-monster-giant-lizard": ["Rieseneidechse", "Riesenechse"],
    "srd-monster-giant-octopus": ["Riesenoktopus", "Riesenkrake"],
    "srd-monster-giant-owl": ["Rieseneule", "Riesenuhu"],
    "srd-monster-roc": ["Roch", "Roc"],
    "srd-monster-roper": ["Seiler", "Roper"],
    "srd-monster-rust-monster": ["Rostmonster", "Rostungeheuer"],
    "srd-monster-red-dragon-wyrmling": ["Roter Drachennestling", "Roter Drache (Wyrmling)"],
    "srd-monster-shrieker": ["Kreischer", "Schreipilz"],
    "srd-monster-black-dragon-wyrmling": ["Schwarzer Drachennestling", "Schwarzer Drache (Wyrmling)"],
    "srd-monster-black-pudding": ["Schwarzer Blob", "Schwarzer Schleim"],
    "srd-monster-killer-whale": ["Killerwal", "Schwertwal"],
    "srd-monster-sea-hag": ["Seevettel", "Seehexe"],
    "srd-monster-silver-dragon-wyrmling": ["Silberdrachennestling", "Silberner Drache (Wyrmling)"],
    "srd-monster-barbed-devil": ["Klingenteufel", "Stacheldevil"],
    "srd-monster-dust-mephit": ["Staub-Mephit", "Staubmephit"],
    "srd-monster-stirge": ["Blutmücke", "Stirge"],
    "srd-monster-shambling-mound": ["Modernder Schlurfer", "Sumpfschlurfer"],
    "srd-monster-tarrasque": ["Tarraske", "Tarrasque"],
    "srd-monster-deep-gnome-svirfneblin": ["Gnom, Tiefengnom (Svirfneblin)", "Tiefengnom (Svirfneblin)"],
    "srd-monster-treant": ["Baumhirte", "Treant"],
    "srd-monster-cloaker": ["Mantler", "Umhangschrecken"],
    "srd-monster-invisible-stalker": ["Unsichtbarer Pirscher", "Unsichtbarer Verfolger"],
    "srd-monster-ancient-blue-dragon": ["Uralter blauer Drache", "Uralter Blauer Drache"],
    "srd-monster-ancient-bronze-dragon": ["Uralter Bronzedrache", "Uralter Bronzener Drache"],
    "srd-monster-ancient-gold-dragon": ["Uralter Golddrache", "Uralter Goldener Drache"],
    "srd-monster-ancient-green-dragon": ["Uralter grüner Drache", "Uralter Grüner Drache"],
    "srd-monster-ancient-copper-dragon": ["Uralter Kupferdrache", "Uralter Kupferner Drache"],
    "srd-monster-ancient-brass-dragon": ["Uralter Messingdrache", "Uralter Messingener Drache"],
    "srd-monster-ancient-red-dragon": ["Uralter roter Drache", "Uralter Roter Drache"],
    "srd-monster-ancient-black-dragon": ["Uralter schwarzer Drache", "Uralter Schwarzer Drache"],
    "srd-monster-ancient-silver-dragon": ["Uralter Silberdrache", "Uralter Silberner Drache"],
    "srd-monster-ancient-white-dragon": ["Uralter weißer Drache", "Uralter Weißer Drache"],
    "srd-monster-white-dragon-wyrmling": ["Weißer Drachennestling", "Weißer Drache (Wyrmling)"],
    "srd-monster-wight": ["Gruftschrecken", "Wiht"],
    "srd-monster-wraith": ["Todesalb", "Wraith"],
    "srd-monster-guardian-naga": ["Wächternaga", "Wächter-Naga"],
  };

  for (const m of D.monsters) {
    const eintrag = NAMEN[m.slug];
    if (!eintrag) continue;
    m.name = eintrag[0];
    m.aliases = [...new Set([...(m.aliases || []), eintrag[1]])];
  }
})();
