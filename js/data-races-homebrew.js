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
      beschreibung: "Ein Volk baumbewohnender Affenwesen mit langen Armen, wachen Augen und einem "
        + "Greifschwanz, der ihnen eine dritte Hand ersetzt. Simianer wachsen in den Kronendächern "
        + "warmer Wälder auf, wo der Boden als gefährlich und das Geäst als Zuhause gilt. Sie gelten "
        + "als neugierig bis zur Unvorsichtigkeit, lernen durch Nachahmen schneller als durch "
        + "Unterweisung und halten lautes Gelächter für ein völlig angemessenes Mittel der "
        + "Auseinandersetzung.",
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
