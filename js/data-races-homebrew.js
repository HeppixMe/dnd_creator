// Homebrew-Voelker, die dieses Projekt selbst entwirft.
//
// Die 26 Homebrew-Voelker aus js/data.js sind dort auto-generiert und duerfen
// nicht von Hand angefasst werden. Was hier dazukommt, ist eigene Arbeit und
// steht deshalb in einer eigenen Overlay-Datei - nach dem Muster von
// js/data-races-extra.js, das die Stammvoelker nachtraegt.
//
// Bewegungsraten stehen wie ueberall bei den Voelkern in FUSS (js/rules.js
// rechnet sie in Meter um): 30 Fuss = 9 m, ein Vielfaches von 1,5 m.
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.races)) return;

  const VOELKER = [
    {
      slug: "homebrew-simian",
      name: "Simianer (Homebrew)",
      // Eigene Prosa. js/data-enrich.js haengt daran automatisch Statur,
      // Bewegungsrate, Attributsboni und die Merkmalsliste an - deshalb steht
      // hier nur der Teil, den kein Generator schreiben kann.
      // Die Beschreibung bleibt bewusst bei Lebensraum, Handwerk und Ordnung
      // dieses Volkes und verzichtet auf Verhaltensbilder wie "nachahmend",
      // "albern" oder "unvorsichtig". Beim Affenvolk der Hadozee hat Wizards
      // of the Coast 2022 genau dafuer eine Entschuldigung veroeffentlichen
      // muessen: affenartige Wesen mit solchen Zuschreibungen stehen in einer
      // langen, rassistischen Bildtradition. Das Motiv selbst ist unbedenklich,
      // die Zuschreibungen sind es nicht.
      beschreibung: "Ein Volk baumbewohnender Affenwesen mit langen Armen, wachen Augen und einem "
        + "Greifschwanz, der ihnen eine dritte Hand ersetzt. Simianer bauen ihre Städte in die "
        + "Kronendächer warmer Wälder: Hängebrücken, Plattformen und Seilzüge über Hunderte von "
        + "Metern, erhalten von Baumeistern, deren Handwerk über Generationen weitergegeben wird. "
        + "Wer dort oben lebt, misst Entfernungen in Sprüngen statt in Schritten und hält einen "
        + "sicheren Knoten für wichtiger als ein sicheres Wort.",
      abilityBonuses: { dexterity: 2, strength: 1 },
      speed: 30,
      size: "Mittelgroß",
      traits: [
        // Dieser Merkmalsname steht schon in js/data-features-extra.js und
        // bringt seinen Text mit.
        "Klettern = Gehgeschwindigkeit",
        "Greifschwanz",
        "Trittsicher",
        "Übung in Akrobatik",
      ],
      attribution: "Eigener Homebrew-Entwurf dieses Projekts. Das Motiv eines spielbaren Affenvolkes "
        + "ist im Rollenspiel verbreitet; Name, Werte und Merkmale sind hier eigene Arbeit.",
    },
  ];

  let hinzugefuegt = 0;
  for (const v of VOELKER) {
    // Nicht doppelt anlegen: die Datei darf zweimal geladen werden, ohne dass
    // das Volk zweimal in der Liste steht.
    if (D.races.some((r) => r.slug === v.slug)) continue;
    D.races.push({
      slug: v.slug,
      id: v.slug,
      name: v.name,
      description: v.beschreibung,
      // `_basis` ist der Grundtext, aus dem js/data-enrich.js die vollstaendige
      // Beschreibung baut - und beim Sprachwechsel neu zusammensetzt. Ohne das
      // Feld wuerde der Text beim ersten Durchgang ueberschrieben.
      _basis: v.beschreibung,
      abilityBonuses: v.abilityBonuses,
      speed: v.speed,
      size: v.size,
      traits: v.traits,
      attribution: v.attribution,
      isHomebrew: true,
      source: "HOMEBREW",
    });
    hinzugefuegt++;
  }
  D.homebrewVoelkerErgaenzt = hinzugefuegt;
})();
