// Auswahllisten: was genau man waehlen darf.
//
// Viele Zauber und Klassenmerkmale sagen "waehle ein Tier", "waehle einen
// Kampfstil", "waehle zwei Manoever" - und nennen die Auswahl nirgends. Diese
// Datei fuehrt zu jedem solchen Fall die konkreten Moeglichkeiten auf.
//
// Wo die Auswahl aus Kreaturen besteht, wird sie NICHT abgeschrieben, sondern
// aus dem vorhandenen Monsterbestand gefiltert (97 Bestien mit HG). So bleibt
// die Liste automatisch richtig, jeder Eintrag ist anklickbar, und es gibt
// keine zweite Wahrheit neben js/data.js.
window.DND_CHOICES = (function () {
  const data = () => window.DND_DATA || {};
  const cr = (x) => window.DND_RULES.crToNumber(x.challengeRating);

  const GROESSEN = ["Winzig", "Klein", "Mittelgroß", "Groß", "Riesig", "Gigantisch"];
  const groesseIndex = (x) => GROESSEN.indexOf(x.size);

  // Kreaturen nach Typ, Herausforderungsgrad und Groesse. `typ` ist ein
  // regulaerer Ausdruck, weil der Datensatz "Bestie" und "Schwarm winziger
  // Bestien" getrennt fuehrt.
  function kreaturen({ typ, maxHg, maxGroesse, nur }) {
    let list = (data().monsters || []).filter((m) => typ.test(m.type || ""));
    if (maxHg != null) list = list.filter((m) => { const c = cr(m); return c != null && c <= maxHg; });
    if (maxGroesse) list = list.filter((m) => groesseIndex(m) >= 0 && groesseIndex(m) <= GROESSEN.indexOf(maxGroesse));
    if (nur) list = list.filter((m) => nur.includes(m.slug));
    return list.sort((a, b) => (cr(a) - cr(b)) || a.name.localeCompare(b.name, "de"));
  }

  const BESTIE = /Bestie/;

  // Die Formen des Vertrauten sind im Regelwerk eine feste Liste, kein
  // HG-Filter - deshalb hier namentlich, ueber die Slugs des Bestands.
  const VERTRAUTER_FORMEN = [
    "srd-monster-bat", "srd-monster-cat", "srd-monster-crab", "srd-monster-frog",
    "srd-monster-hawk", "srd-monster-lizard", "srd-monster-octopus", "srd-monster-owl",
    "srd-monster-poisonous-snake", "srd-monster-quipper", "srd-monster-rat",
    "srd-monster-raven", "srd-monster-sea-horse", "srd-monster-spider", "srd-monster-weasel",
  ];
  const REITTIER_FORMEN = [
    "srd-monster-warhorse", "srd-monster-pony", "srd-monster-camel",
    "srd-monster-elk", "srd-monster-mastiff",
  ];

  // ---------------------------------------------------------------- Zauber
  // Jeder Eintrag: Titel, erklaerender Satz, dazu entweder eine
  // Kreaturenauswahl (`kreaturen`) oder eine Aufzaehlung (`punkte`).
  const ZAUBER = {
    "srd-find-familiar": {
      titel: "Mögliche Gestalten",
      hinweis: "Der Vertraute nimmt eine dieser Gestalten an; du legst sie beim Wirken fest. Mit einem Pakt der Kette kommen weitere hinzu.",
      kreaturen: () => kreaturen({ typ: BESTIE, nur: VERTRAUTER_FORMEN }),
    },
    "srd-find-steed": {
      titel: "Mögliche Reittiere",
      hinweis: "Das Reittier hat die Werte der gewählten Gestalt, gilt aber als himmlisches Wesen, Feenwesen oder Unhold.",
      kreaturen: () => kreaturen({ typ: BESTIE, nur: REITTIER_FORMEN }),
    },
    "srd-conjure-animals": {
      titel: "Wählbare Tiere",
      hinweis: "Ein Tier mit HG 2, zwei mit HG 1, vier mit HG 1/2 oder acht mit HG 1/4. Die Spielleitung wählt aus, welche erscheinen.",
      kreaturen: () => kreaturen({ typ: BESTIE, maxHg: 2 }),
    },
    "srd-conjure-woodland-beings": {
      titel: "Wählbare Feenwesen",
      hinweis: "Ein Wesen mit HG 2, zwei mit HG 1, vier mit HG 1/2 oder acht mit HG 1/4.",
      kreaturen: () => kreaturen({ typ: /Fee/, maxHg: 2 }),
    },
    "srd-conjure-minor-elementals": {
      titel: "Wählbare Elementare",
      hinweis: "Ein Elementar mit HG 2, zwei mit HG 1, vier mit HG 1/2 oder acht mit HG 1/4.",
      kreaturen: () => kreaturen({ typ: /Elementar/, maxHg: 2 }),
    },
    "srd-conjure-elemental": {
      titel: "Wählbare Elementare",
      hinweis: "Ein Elementar mit HG höchstens 5; je Grad über dem 5. steigt der Höchst-HG um 1.",
      kreaturen: () => kreaturen({ typ: /Elementar/, maxHg: 5 }),
    },
    "srd-conjure-fey": {
      titel: "Wählbare Feenwesen",
      hinweis: "Ein Feenwesen mit HG höchstens 6; je Grad über dem 6. steigt der Höchst-HG um 1.",
      kreaturen: () => kreaturen({ typ: /Fee/, maxHg: 6 }),
    },
    "srd-conjure-celestial": {
      titel: "Wählbare himmlische Wesen",
      hinweis: "Ein himmlisches Wesen mit HG höchstens 4, ab Grad 9 höchstens 5.",
      kreaturen: () => kreaturen({ typ: /Himmlischer/, maxHg: 4 }),
    },
    "srd-polymorph": {
      titel: "Mögliche Tiergestalten",
      hinweis: "Ein Tier, dessen HG höchstens so hoch ist wie die Stufe bzw. der HG des Ziels. Hier alle Tiere bis HG 8.",
      kreaturen: () => kreaturen({ typ: BESTIE, maxHg: 8 }),
    },
    "srd-animal-shapes": {
      titel: "Mögliche Tiergestalten",
      hinweis: "Jedes Ziel wird zu einem Tier mit HG höchstens 4 und höchstens Großer Größe.",
      kreaturen: () => kreaturen({ typ: BESTIE, maxHg: 4, maxGroesse: "Groß" }),
    },
    "srd-giant-insect": {
      titel: "Mögliche Ergebnisse",
      hinweis: "Aus zehn Tausendfüßlern, drei Spinnen, fünf Wespen oder einem Skorpion wird die entsprechende Riesenform.",
      kreaturen: () => kreaturen({ typ: BESTIE, nur: [
        "srd-monster-giant-centipede", "srd-monster-giant-spider",
        "srd-monster-giant-wasp", "srd-monster-giant-scorpion"] }),
    },
  };

  // ------------------------------------------------------- Klassenmerkmale
  // Aufzaehlungen mit eigener, kurzer Beschreibung. Namen und Mechanik sind
  // uebernommen, die Saetze selbst geschrieben.
  const MERKMALE = {
    "Wilde Gestalt": {
      titel: "Wählbare Tiergestalten",
      hinweis: "Stufe 2: HG 1/4, weder Schwimm- noch Flugbewegungsrate. Stufe 4: HG 1/2, keine Flugbewegungsrate. Stufe 8: HG 1. Zweimal je Rast, für Stunden gleich der halben Druidenstufe. Der Zirkel des Mondes hebt die Grenze auf HG 1 ab Stufe 2 und auf ein Drittel der Stufe ab Stufe 6.",
      kreaturen: () => kreaturen({ typ: BESTIE, maxHg: 1 }),
    },
    "Tiergefährte": {
      titel: "Wählbare Gefährten",
      hinweis: "Ein Tier mit HG höchstens 1/4, höchstens Mittelgroßer Größe. Es erhält Boni aus deinem Übungsbonus.",
      kreaturen: () => kreaturen({ typ: BESTIE, maxHg: 0.25, maxGroesse: "Mittelgroß" }),
    },
    "Kampfstil": {
      titel: "Wählbare Kampfstile",
      hinweis: "Einer davon; keiner lässt sich zweimal nehmen.",
      punkte: [
        ["Bogenschießen", "+2 auf Angriffswürfe mit Fernkampfwaffen."],
        ["Duellieren", "+2 Schaden, wenn du eine einhändige Waffe führst und sonst nichts."],
        ["Kampf mit großen Waffen", "Würfelst du bei einer beidhändig geführten Waffe eine 1 oder 2 auf einen Schadenswürfel, darfst du ihn neu würfeln."],
        ["Schutz", "Als Reaktion gibst du einem Angriff auf einen Verbündeten in 1,5 m Nachteil – Schild nötig."],
        ["Verteidigung", "+1 Rüstungsklasse, solange du eine Rüstung trägst."],
        ["Zweiwaffenkampf", "Beim Angriff mit der zweiten Waffe zählt der Attributsmodifikator auf den Schaden."],
      ],
    },
    "Metamagie": {
      titel: "Wählbare Metamagien",
      hinweis: "Zwei auf Stufe 3, je eine weitere auf Stufe 10 und 17. Je Zauber nur eine, außer die Regel sagt es anders.",
      punkte: [
        ["Achtsamer Zauber", "1 Zauberpunkt: bis zu deinem Charismamodifikator viele Kreaturen bleiben verschont."],
        ["Beschleunigter Zauber", "2 Zauberpunkte: eine Aktion wird zur Bonusaktion."],
        ["Ferner Zauber", "1 Zauberpunkt: Reichweite verdoppelt, Berührung wird zu 9 m."],
        ["Gestreckter Zauber", "1 Zauberpunkt: Wirkungsdauer verdoppelt, höchstens 24 Stunden."],
        ["Machtvoller Zauber", "1 Zauberpunkt: neu würfeln, was auf Schadenswürfeln eine 1 oder 2 zeigt."],
        ["Sorgfältiger Zauber", "3 Zauberpunkte: ein Ziel darf seinen Rettungswurf mit Vorteil würfeln."],
        ["Subtiler Zauber", "1 Zauberpunkt: keine verbalen oder gestischen Komponenten."],
        ["Verstärkter Zauber", "2 Zauberpunkte: ein Ziel würfelt seinen Rettungswurf mit Nachteil."],
        ["Verdoppelter Zauber", "Zauberpunkte gleich dem Grad (Zaubertrick: 1): ein zweites Ziel in 9 m Abstand."],
      ],
    },
    "Schauerliche Anrufungen": {
      titel: "Wählbare Anrufungen",
      hinweis: "Zwei auf Stufe 2, danach bis zu acht insgesamt. Manche setzen eine Stufe oder eine Paktgabe voraus; beim Aufstieg darfst du eine tauschen.",
      punkte: [
        ["Agonisierende Explosion", "Dein Charismamodifikator zählt auf den Schaden der Unheilvollen Explosion. (Zaubertrick nötig)"],
        ["Blick des Zwei-Geister", "Du siehst durch die Augen deines Vertrauten. (Pakt der Kette)"],
        ["Buch der Uralten Geheimnisse", "Zwei Rituale des 1. Grades aus jeder Liste. (Pakt des Buches)"],
        ["Der Dunkelheit Umhang", "Unsichtbarkeit einmal je lange Rast ohne Zauberplatz."],
        ["Dämonensicht", "Du siehst 36 m weit im Dunkeln, auch in magischer Finsternis."],
        ["Durstige Klinge", "Zusätzlicher Angriff, wenn du mit deiner Paktwaffe angreifst. (Stufe 5, Pakt der Klinge)"],
        ["Fesselnde Explosion", "Die Unheilvolle Explosion stößt das Ziel 3 m zurück. (Zaubertrick nötig)"],
        ["Maske vieler Gestalten", "Verkleiden beliebig oft ohne Zauberplatz."],
        ["Stimme des Kettenmeisters", "Du sprichst telepathisch mit deinem Vertrauten auf 30 m. (Pakt der Kette)"],
        ["Teufelsblick", "Dunkelsicht auf 36 m."],
        ["Wörter des Grauens", "Person bezaubern einmal je lange Rast ohne Zauberplatz."],
        ["Ein Blick in den Abgrund", "Du liest jede Schrift und siehst Magie beliebig oft. (Pakt des Buches)"],
      ],
    },
    "Paktgabe": {
      titel: "Wählbare Paktgaben",
      hinweis: "Genau eine auf Stufe 3.",
      punkte: [
        ["Pakt der Kette", "Ein Vertrauter, dazu wählbar als Imp, Pseudodrache, Quasit oder Sprite."],
        ["Pakt der Klinge", "Du erschaffst in einer Aktion eine Paktwaffe deiner Wahl und bist in ihr geübt."],
        ["Pakt des Buches", "Ein Buch der Schatten mit drei Zaubertricks aus beliebigen Listen."],
      ],
    },
    "Magische Geheimnisse": {
      titel: "Woraus du wählen darfst",
      hinweis: "Zwei Zauber aus JEDER Klassenliste, bis zu dem Grad, für den du Zauberplätze hast. Sie zählen als Bardenzauber und nicht gegen die Zahl bekannter Zauber.",
      punkte: [],
    },
    "Favorisierter Feind": {
      titel: "Wählbare Feindarten",
      hinweis: "Eine Art auf Stufe 1, je eine weitere auf Stufe 6 und 14. Dazu eine Sprache dieser Art.",
      punkte: [
        ["Aberrationen, Fieser, Drachen, Elementare, Feen, Himmlische, Konstrukte, Monstrositäten, Pflanzen, Riesen, Schleime, Untote", "je als eigene Art wählbar"],
        ["Bestien", "eine eigene Art"],
        ["Zwei humanoide Völker", "zählen zusammen als eine Wahl"],
      ],
    },
  };

  MERKMALE["Untote vertreiben"] = {
    titel: "Ab welchem Herausforderungsgrad vernichtet statt vertrieben wird",
    hinweis: "Untote unter der Grenze werden bei misslungenem Rettungswurf sofort vernichtet; alle anderen fliehen eine Minute lang.",
    punkte: [
      ["Stufe 2", "nur vertreiben, keine Vernichtung"],
      ["Stufe 5", "Herausforderungsgrad 1/2 oder niedriger"],
      ["Stufe 8", "Herausforderungsgrad 1 oder niedriger"],
      ["Stufe 11", "Herausforderungsgrad 2 oder niedriger"],
      ["Stufe 14", "Herausforderungsgrad 3 oder niedriger"],
      ["Stufe 17", "Herausforderungsgrad 4 oder niedriger"],
    ],
  };
  MERKMALE["Untote vertreiben (verbessert)"] = MERKMALE["Untote vertreiben"];

  // Die zehn drachischen Abstammungen: Schadensart, Form und Rettungswurf.
  // Reine Tabellendaten, ohne uebernommene Prosa.
  MERKMALE["Odemwaffe"] = {
    titel: "Abstammung, Schadensart und Form",
    hinweis: "Die Abstammung legst du bei der Erschaffung fest. Sie bestimmt zugleich, gegen welche Schadensart du resistent bist. Schaden 2W6, ab Stufe 6 3W6, ab Stufe 11 4W6, ab Stufe 16 5W6; halber Schaden bei bestandenem Rettungswurf; einmal je Rast.",
    punkte: [
      ["Blau", "Blitz · Linie 1,5 × 9 m · Geschicklichkeit"],
      ["Bronze", "Blitz · Linie 1,5 × 9 m · Geschicklichkeit"],
      ["Gold", "Feuer · Kegel 4,5 m · Geschicklichkeit"],
      ["Grün", "Gift · Kegel 4,5 m · Konstitution"],
      ["Kupfer", "Säure · Linie 1,5 × 9 m · Geschicklichkeit"],
      ["Messing", "Feuer · Linie 1,5 × 9 m · Geschicklichkeit"],
      ["Rot", "Feuer · Kegel 4,5 m · Geschicklichkeit"],
      ["Schwarz", "Säure · Linie 1,5 × 9 m · Geschicklichkeit"],
      ["Silber", "Kälte · Kegel 4,5 m · Konstitution"],
      ["Weiß", "Kälte · Kegel 4,5 m · Konstitution"],
    ],
  };

  // Manoever des Kampfmeisters - der Datensatz nennt mehrere
  // Manoever-Merkmale, alle greifen auf dieselbe Liste zu.
  const MANOEVER = {
    titel: "Wählbare Manöver",
    hinweis: "Jedes kostet einen Überlegenheitswürfel; der SG ist 8 + Übungsbonus + Stärke- oder Geschicklichkeitsmodifikator.",
    punkte: [
      ["Ablenkender Hieb", "Der Würfel zählt als Schadensminderung für einen Verbündeten."],
      ["Angriff aus der Bewegung", "Ein zweiter Angriff, wenn dein erster trifft."],
      ["Ausweichmanöver", "Der Würfel zählt auf einen Rettungswurf gegen einen Flächeneffekt."],
      ["Drohender Angriff", "Das Ziel wird verängstigt, wenn es einen Weisheitsrettungswurf verfehlt."],
      ["Entwaffnender Angriff", "Das Ziel lässt bei verfehltem Stärkerettungswurf einen Gegenstand fallen."],
      ["Fintenangriff", "Vorteil auf deinen nächsten Angriff gegen dieses Ziel."],
      ["Kampfbefehl", "Ein Verbündeter greift sofort als Reaktion an."],
      ["Kontern", "Als Reaktion greifst du an, wenn ein Gegner dich verfehlt."],
      ["Manöverkundig", "Du erkennst Stärke, Geschicklichkeit und Klassenstufe eines Gegners."],
      ["Niederwerfender Angriff", "Das Ziel fällt bei verfehltem Stärkerettungswurf hin."],
      ["Präziser Angriff", "Der Würfel zählt auf den Angriffswurf."],
      ["Rangieren", "Ein Verbündeter bewegt sich als Reaktion die halbe Bewegungsrate."],
      ["Schutzangriff", "Angriffe auf andere als dich haben Nachteil."],
      ["Wuchtiger Angriff", "Das Ziel wird bei verfehltem Stärkerettungswurf 4,5 m zurückgestoßen."],
      ["Zermürbender Angriff", "Der Würfel wird von der Bewegungsrate des Ziels abgezogen."],
    ],
  };
  for (const name of ["Manöver", "Anführer-Manöver", "Feldmanöver", "Kombinationsmanöver",
    "Meisterhafte Manöver", "Verbesserte Kombinationsmanöver", "Kampfüberlegenheit"]) {
    MERKMALE[name] = MANOEVER;
  }
  // "Zusätzlicher Kampfstil" greift auf dieselbe Kampfstilliste zu.
  MERKMALE["Zusätzlicher Kampfstil"] = MERKMALE["Kampfstil"];
  MERKMALE["Magische Geheimnisse (weitere)"] = MERKMALE["Magische Geheimnisse"];
  MERKMALE["Zusätzliche magische Geheimnisse"] = MERKMALE["Magische Geheimnisse"];

  // Fachkenntnis und Erkundeter Lebensraum fehlten als Auswahlliste - beide
  // sind echte Entscheidungen des Regelwerks, standen aber nirgends.
  MERKMALE["Fachkenntnis"] = {
    titel: "Worauf du Fachkenntnis legen darfst",
    hinweis: "Zwei Fertigkeiten, in denen du bereits geübt bist – dort zählt dein Übungsbonus doppelt. Der Schurke darf statt einer Fertigkeit auch das Diebeswerkzeug wählen.",
    punkte: [],
    fertigkeiten: true,
  };
  MERKMALE["Fachkenntnis (weitere)"] = MERKMALE["Fachkenntnis"];
  MERKMALE["Erkundeter Lebensraum"] = {
    titel: "Wählbare Lebensräume",
    hinweis: "Je einer auf Stufe 1, 6 und 10. In ihm verlierst du dich nicht, bist beim Reisen wachsam und findest doppelt so viel Nahrung.",
    punkte: [
      ["Arktis", ""], ["Berge", ""], ["Grasland", ""], ["Küste", ""],
      ["Sumpf", ""], ["Unterreich", ""], ["Wald", ""], ["Wüste", ""],
    ],
  };
  MERKMALE["Naturkundiger"] = MERKMALE["Erkundeter Lebensraum"];
  MERKMALE["Landschaft des Zirkels"] = {
    titel: "Wählbare Landschaften",
    hinweis: "Die Landschaft bestimmt, welche Zirkelzauber du auf den Stufen 3, 5, 7 und 9 dazubekommst.",
    punkte: [
      ["Arktis", "Stufe 3: Eissturm, Spinnenklettern"],
      ["Berge", "Stufe 3: Spinnenklettern, Steinformung"],
      ["Grasland", "Stufe 3: Person unsichtbar machen, Tierbotschaft"],
      ["Küste", "Stufe 3: Nebelwolke, Zerbersten"],
      ["Sumpf", "Stufe 3: Dunkelheit, Säurepfeil von Melf"],
      ["Unterreich", "Stufe 3: Netz, Spinnenklettern"],
      ["Wald", "Stufe 3: Baumgestalt, Mondstrahl"],
      ["Wüste", "Stufe 3: Blindheit/Taubheit, Unschädlichkeit"],
    ],
  };

  // `kreaturen` wird erst hier ausgewertet, damit die Monsterliste beim Laden
  // dieser Datei noch nicht vollstaendig sein muss.
  function aufloesen(eintrag) {
    if (!eintrag) return null;
    const monster = eintrag.kreaturen ? eintrag.kreaturen() : [];
    if (eintrag.kreaturen && !monster.length) return null;   // nichts zu zeigen
    return { titel: eintrag.titel, hinweis: eintrag.hinweis, monster, punkte: eintrag.punkte || [] };
  }

  const forSpell = (slug) => aufloesen(ZAUBER[slug]);
  const forFeature = (name) => aufloesen(MERKMALE[String(name || "").trim()]);

  return { forSpell, forFeature, ZAUBER, MERKMALE, kreaturen };
})();
