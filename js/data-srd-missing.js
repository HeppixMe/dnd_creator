// Inhalte des SRD 5.1, die im Datensatz fehlten oder falsch zugeordnet waren.
//
// Beim Abgleich des Erstellungsprozesses gegen das SRD kamen drei Luecken
// heraus:
//
//   1. Von den dreizehn SRD-Hintergruenden waren nur vier vorhanden
//      (Akolyth, Soldat, Verbrecher, Weiser). Wer Adliger, Seemann oder
//      Volksheld spielen wollte, fand nur Homebrew - und js/rules.js
//      verwies in BACKGROUND_LANGUAGE_CHOICES bereits auf vier Slugs
//      ("guild-artisan", "hermit", "noble", "outlander"), die es gar nicht
//      gab. Die Sprachtabelle lief also ins Leere.
//   2. Zwei SRD-Untervoelker fehlten: Dunkelelf und Waldgnom.
//   3. Drei Volksmerkmale standen beim falschen Untervolk oder fehlten:
//      der BERGzwerg trug die Zwergenzaehigkeit des HUEGELzwergs, dem
//      Huegelzwerg fehlte im Gegenzug die allen Zwergen gemeinsame
//      Steinkunde, und beiden Halblingen fehlte die Halblingflinkheit.
//
// Wird VOR js/data-races-extra.js geladen, damit die beiden neuen
// Untervoelker dort noch ihrem Stammvolk zugeordnet werden koennen.
// js/data.js bleibt unangetastet (auto-generiert).
//
// Quelle der Werte: SRD 5.1 (CC-BY-4.0). Die Beschreibungstexte sind
// eigene Formulierungen.
(function () {
  const D = window.DND_DATA;
  if (!D) return;

  const srd = (o) => ({ ...o, id: o.slug, isHomebrew: false, source: "SRD" });
  const byId = (list, slug) => list.find((x) => x.slug === slug) || null;

  // ------------------------------------------------------------ Untervoelker
  const NEUE_VOELKER = [
    srd({
      slug: "elf-drow", name: "Dunkelelf",
      description: "Elfen des Unterreichs. Generationen ohne Sonne haben ihnen einen Blick geschenkt, "
        + "der auch im tiefsten Stollen noch trägt – und eine Empfindlichkeit gegen das Tageslicht, "
        + "die sie an der Oberfläche teuer bezahlen.",
      abilityBonuses: { dexterity: 2, charisma: 1 }, speed: 30, size: "Mittelgroß",
      traits: [
        "Überlegene Dunkelsicht 36 m",
        "Feenblut (Vorteil gegen Bezauberung, kein magischer Schlaf)",
        "Trance statt Schlaf",
        "Sonnenempfindlichkeit: Nachteil bei Angriffen und Sichtproben im hellen Sonnenlicht",
        "Dunkelelfenmagie: Tanzende Lichter; ab Stufe 3 Feenfeuer, ab Stufe 5 Dunkelheit (je einmal pro langer Rast)",
        "Übung mit Rapier, Kurzschwert und Handarmbrust",
      ],
    }),
    srd({
      slug: "gnome-forest", name: "Waldgnom",
      description: "Zurückgezogene Gnome der alten Wälder. Sie verstecken sich lieber, als zu streiten, "
        + "sprechen mit dem Getier ihres Reviers und lenken Verfolger mit kleinen Trugbildern in die Irre.",
      abilityBonuses: { intelligence: 2, dexterity: 1 }, speed: 25, size: "Klein",
      traits: [
        "Dunkelsicht 18 m",
        "Gnomische List (Vorteil bei INT-, WEI- und CHA-Rettungswürfen gegen Magie)",
        "Naturbegabter Illusionist: du beherrschst den Zaubertrick Kleinere Illusion (Intelligenz)",
        "Mit Tieren sprechen: du kannst kleinen Tieren einfache Gedanken mitteilen",
      ],
    }),
  ];
  for (const r of NEUE_VOELKER) if (!byId(D.races, r.slug)) D.races.push(r);

  // ---------------------------------------------------- Merkmalskorrekturen
  // [slug, zu entfernen, zu ergaenzen]
  const KORREKTUREN = [
    // Zwergenzaehigkeit (+1 TP je Stufe) ist ein Merkmal des HUEGELzwergs.
    // Der Bergzwerg bekommt stattdessen die zwergische Ruestungsuebung, die
    // er ohnehin schon gelistet hatte.
    ["dwarf-mountain", ["Zwergenzähigkeit (+1 TP pro Stufe)"], []],
    // Steinkunde haben ALLE Zwerge; beim Huegelzwerg fehlte sie.
    ["dwarf-hill", [], ["Steinkundig"]],
    // Halblingflinkheit (durch den Raum groesserer Wesen bewegen) haben beide
    // Halblinge; beim Leichtfuss fehlte sie.
    ["halfling-lightfoot", [], ["Halblingflinkheit"]],
  ];
  for (const [slug, weg, dazu] of KORREKTUREN) {
    const r = byId(D.races, slug);
    if (!r || !Array.isArray(r.traits)) continue;
    r.traits = r.traits.filter((t) => !weg.includes(t));
    for (const t of dazu) if (!r.traits.includes(t)) r.traits.push(t);
  }

  // ---------------------------------------------------- Ausruestungsstuecke
  // Kleinteile aus den SRD-Hintergrundlisten, die es im Bestand noch nicht
  // gab. Ohne sie liesse sich die Startausruestung eines Hintergrunds nicht
  // vollstaendig abbilden - und bei Scharlatan, Gaukler und Soldat auch die
  // WAHL nicht, die das Regelwerk dort vorsieht.
  const NEUE_ITEMS = [
    ["srd-gear-prayer-book", "Gebetsbuch", "Ausrüstung", "Eine Sammlung von Gebeten und Litaneien des eigenen Glaubens.", "1 GM", 2.2],
    ["srd-gear-prayer-wheel", "Gebetsmühle", "Ausrüstung", "Eine drehbare Trommel mit eingeschriebenen Gebeten; jede Umdrehung gilt als gesprochenes Gebet.", "1 GM", 2.2],
    ["srd-gear-insignia-of-rank", "Rangabzeichen", "Ausrüstung", "Das Abzeichen deines Dienstgrads. Wer die Ordnung kennt, liest daran deine Stellung ab.", "-", 0],
    ["srd-gear-trophy", "Trophäe", "Ausrüstung", "Ein Andenken an einen überstandenen Kampf oder eine erlegte Kreatur.", "-", 0.2],
    ["srd-gear-lucky-charm", "Glücksbringer", "Ausrüstung", "Ein Talisman, den du seit Jahren bei dir trägst – ein Hasenfuß, ein Stein mit Loch, eine gebogene Münze.", "-", 0],
    ["srd-gear-letter-of-introduction", "Empfehlungsschreiben", "Ausrüstung", "Ein gesiegeltes Schreiben deiner Gilde, das dich bei Handelspartnern und Behörden ausweist.", "-", 0],
    ["srd-gear-scroll-of-pedigree", "Ahnenurkunde", "Ausrüstung", "Eine beglaubigte Rolle, die deine Abstammung über mehrere Generationen belegt.", "-", 0],
    ["srd-gear-favor-of-an-admirer", "Andenken eines Verehrers", "Ausrüstung", "Ein Brief, eine Locke oder ein Schmuckstück – jemand im Publikum hat es dir dagelassen.", "-", 0],
    ["srd-gear-colleague-letter", "Brief eines toten Kollegen", "Ausrüstung", "Ein Schreiben mit einer Frage, die dein Kollege nicht mehr beantworten konnte.", "-", 0],
    ["srd-gear-city-map", "Stadtplan deiner Heimatstadt", "Ausrüstung", "Selbst gezeichnet, mit Wegen darauf, die in keinem amtlichen Plan stehen.", "-", 0],
    ["srd-gear-pet-mouse", "Zahme Maus", "Ausrüstung", "Ein kleines Tier, das dir seit Jahren folgt und in jede Tasche passt.", "-", 0],
    ["srd-gear-token-of-parents", "Andenken deiner Eltern", "Ausrüstung", "Das Einzige, was dir von ihnen geblieben ist.", "-", 0],
    ["srd-gear-weighted-dice", "Gezinkte Würfel", "Ausrüstung", "Ein Würfelsatz, der zuverlässig zu selten die Eins zeigt.", "-", 0],
    ["srd-gear-marked-cards", "Gezinktes Kartenspiel", "Ausrüstung", "Ein Spiel, dessen Rückseiten dir mehr verraten als deinen Mitspielern.", "-", 0],
    ["srd-gear-colored-bottles", "Zehn Fläschchen mit gefärbtem Wasser", "Ausrüstung", "Sieht aus wie kostbare Elixiere. Ist es nicht.", "-", 0.5],
  ];
  for (const [slug, name, category, description, cost, weight] of NEUE_ITEMS) {
    if (byId(D.items || [], slug)) continue;
    (D.items = D.items || []).push(srd({
      slug, name, category, description, cost, weight,
      rarity: "Gewöhnlich", stats: {},
    }));
  }

  // ------------------------------------------------------------ Hintergruende
  // [slug, Name, Beschreibung, Fertigkeiten, Werkzeuge, zusaetzl. Sprachen,
  //  Startgeld, Merkmal, Ausruestung]
  const NEUE_HINTERGRUENDE = [
    ["charlatan", "Scharlatan",
     "Du lebst davon, dass Menschen glauben wollen, was du ihnen erzählst.",
     ["Täuschen", "Fingerfertigkeit"], ["Verkleidungsset", "Fälscherset"], 0, "15 GM",
     "Falsche Identität: Du hast eine zweite, gut eingeübte Identität samt Papieren.",
     [["srd-gear-clothes-fine", 1, false], ["srd-gear-disguise-kit", 1, false], ["srd-gear-forgery-kit", 1, false]]],
    ["entertainer", "Gaukler",
     "Bühne, Marktplatz oder Schankraum – du lebst vom Applaus und weißt, wie man ein Publikum hält.",
     ["Akrobatik", "Auftreten"], ["Verkleidungsset", "Ein Musikinstrument nach Wahl"], 0, "15 GM",
     "Beliebt bei den Massen: Nach einem Auftritt findest du Unterschlupf bei einfachen Leuten.",
     [["srd-tool-lute", 1, false], ["srd-gear-clothes-costume", 1, false], ["srd-gear-disguise-kit", 1, false]]],
    ["folk-hero", "Volksheld",
     "Du stammst aus einfachen Verhältnissen und hast dort einmal etwas getan, das man sich noch erzählt.",
     ["Mit Tieren umgehen", "Überlebenskunst"], ["Ein Handwerkszeug nach Wahl", "Landfahrzeuge"], 0, "10 GM",
     "Rustikale Gastfreundschaft: Einfache Leute nehmen dich auf und decken dich, wenn es sein muss.",
     [["srd-tool-smiths-tools", 1, false], ["srd-gear-shovel", 1, false], ["srd-gear-clothes-common", 1, false]]],
    ["guild-artisan", "Gildenhandwerker",
     "Du hast ein Handwerk gelernt und gehörst einer Gilde an, die dafür einsteht.",
     ["Motiv erkennen", "Überzeugen"], ["Ein Handwerkszeug nach Wahl"], 1, "15 GM",
     "Gildenmitgliedschaft: Die Gilde gewährt Unterkunft, Verpflegung und Rückhalt bei Behörden.",
     [["srd-tool-smiths-tools", 1, false], ["srd-gear-clothes-travelers", 1, false]]],
    ["hermit", "Einsiedler",
     "Du hast lange abseits der Menschen gelebt und dabei etwas gefunden, das nur du kennst.",
     ["Heilkunde", "Religion"], ["Kräuterkundeset"], 1, "5 GM",
     "Entdeckung: In deiner Abgeschiedenheit hast du eine Wahrheit gefunden, die andere umtreiben würde.",
     [["srd-gear-herbalism-kit", 1, false], ["srd-gear-bedroll", 1, false], ["srd-gear-clothes-common", 1, false]]],
    ["noble", "Adliger",
     "Name, Wappen und Vermögen öffnen dir Türen, die anderen verschlossen bleiben.",
     ["Geschichte", "Überzeugen"], ["Ein Glücksspielset nach Wahl"], 1, "25 GM",
     "Vorrecht der Geburt: Man gewährt dir Audienz, wo andere abgewiesen werden.",
     [["srd-gear-clothes-fine", 1, false], ["srd-tool-dice-set", 1, false], ["srd-gear-signet-ring", 1, false]]],
    ["outlander", "Fremdling",
     "Du bist in der Wildnis aufgewachsen, fernab von Mauern, Märkten und Stadtwachen.",
     ["Athletik", "Überlebenskunst"], ["Ein Musikinstrument nach Wahl"], 1, "10 GM",
     "Wanderer: Du findest immer den Weg und kannst täglich Nahrung und Wasser für fünf Personen beschaffen.",
     [["srd-gear-staff", 1, false], ["srd-gear-hunting-trap", 1, false], ["srd-gear-clothes-travelers", 1, false]]],
    ["sailor", "Seemann",
     "Jahre an Deck haben dir Seile, Wetter und den Umgang mit rauer Mannschaft beigebracht.",
     ["Athletik", "Wahrnehmung"], ["Navigatorenwerkzeug", "Wasserfahrzeuge"], 0, "10 GM",
     "Schiffspassage: Du findest für dich und deine Gefährten eine kostenlose Überfahrt – gegen Mitarbeit.",
     [["srd-gear-rope-hempen-50-feet", 1, false], ["srd-gear-clothes-common", 1, false]]],
    ["urchin", "Straßenkind",
     "Du bist ohne Eltern in den Gassen groß geworden und kennst die Stadt von unten.",
     ["Fingerfertigkeit", "Heimlichkeit"], ["Verkleidungsset", "Diebeswerkzeug"], 0, "10 GM",
     "Stadtgeheimnisse: Du kennst Wege durch die Stadt, die andere doppelt so lange gehen lassen.",
     [["srd-gear-clothes-common", 1, false], ["srd-tool-thieves-tools", 1, false], ["srd-gear-disguise-kit", 1, false]]],
  ];

  // Nur Gegenstaende eintragen, die es im Kompendium wirklich gibt - sonst
  // stuende im Beutel ein Platzhalter.
  const kennt = new Set((D.items || []).map((i) => i.slug));
  for (const [slug, name, description, sk, tools, langs, gold, feature, gear] of NEUE_HINTERGRUENDE) {
    if (byId(D.backgrounds, slug)) continue;
    D.backgrounds.push(srd({
      slug, name, description,
      skillProficiencies: sk,
      toolProficiencies: tools,
      extraLanguages: langs,
      startingGold: gold,
      feature,
      equipment: gear.filter(([s]) => kennt.has(s))
        .map(([itemSlug, quantity, equipped]) => ({ itemSlug, quantity, equipped })),
    }));
  }

  // Der Wurfspieß hieß im Bestand "Speer (Wurf-)" - eine Notschreibweise, die
  // sich nirgends gut liest: nicht in der Waffenliste des Druiden, nicht im
  // Beutel, nicht auf dem Bogen. Der alte Name bleibt als Suchbegriff
  // erhalten, damit ihn findet, wer ihn eingibt.
  const WURFSPIESS = (D.items || []).find((i) => i.slug === "srd-weapon-javelin");
  if (WURFSPIESS && WURFSPIESS.name === "Speer (Wurf-)") {
    WURFSPIESS.aliases = [...new Set([...(WURFSPIESS.aliases || []), WURFSPIESS.name])];
    WURFSPIESS.name = "Wurfspieß";
  }

  // Reihenfolge wie in js/data-srd-extra.js: SRD zuerst, dann Homebrew.
  const srdFirst = (a, b) => (a.isHomebrew === b.isHomebrew ? a.name.localeCompare(b.name, "de") : a.isHomebrew ? 1 : -1);
  D.races.sort(srdFirst);
  D.backgrounds.sort(srdFirst);
})();
