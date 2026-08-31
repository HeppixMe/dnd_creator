// Konkrete Werte zu den Hintergruenden, die js/data.js nicht mitbringt.
//
// Nachgeprueft: von 28 Hintergruenden fuehrt KEINER Werkzeug-Uebungen,
// zusaetzliche Sprachen oder ein Startgeld - obwohl jeder Hintergrund im
// Regelwerk genau diese drei Angaben hat. Ohne sie steht auf der
// Detailseite eine Haelfte der Ausstattung nicht da.
//
// Fuer die vier SRD-Hintergruende sind es die Werte des Regelwerks (nackte
// Angaben, keine uebernommene Prosa). Die 24 Homebrew-Hintergruende sind
// eigene Ergaenzungen im ueblichen Rahmen: zwei Werkzeug-/Sprachposten und
// ein Startgeld zwischen 10 und 25 Goldmuenzen.
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.backgrounds)) return;

  // slug: [Werkzeug-Uebungen, zusaetzliche Sprachen, Startgeld]
  const WERTE = {
    // --- SRD -------------------------------------------------------------
    "acolyte":   [[], 2, "15 GM"],
    "criminal":  [["Ein Glücksspielset nach Wahl", "Diebeswerkzeug"], 0, "15 GM"],
    "sage":      [[], 2, "10 GM"],
    "soldier":   [["Ein Glücksspielset nach Wahl", "Landfahrzeuge"], 0, "10 GM"],

    // --- Homebrew --------------------------------------------------------
    "homebrew-guild-artisan-plus":  [["Ein Handwerkszeug nach Wahl"], 1, "15 GM"],
    "homebrew-urban-scavenger":     [["Diebeswerkzeug"], 0, "10 GM"],
    "homebrew-chef":                [["Kochgeschirr", "Brauerzeug"], 0, "15 GM"],
    "homebrew-wandering-chronicler":[["Ein Musikinstrument nach Wahl", "Kalligraphiebedarf"], 2, "12 GM"],
    "homebrew-retired-adventurer":  [["Ein Handwerkszeug nach Wahl", "Landfahrzeuge"], 1, "25 GM"],
    "homebrew-guild-spy":           [["Verkleidungsset", "Fälscherwerkzeug"], 1, "15 GM"],
    "homebrew-urban-bounty-hunter": [["Ein Glücksspielset nach Wahl", "Diebeswerkzeug"], 0, "20 GM"],
    "homebrew-privateer":           [["Navigationsinstrumente", "Wasserfahrzeuge"], 1, "15 GM"],
    "homebrew-guild-merchant":      [["Ein Handwerkszeug nach Wahl", "Landfahrzeuge"], 1, "25 GM"],
    "homebrew-beggar":              [["Ein Glücksspielset nach Wahl"], 1, "5 GM"],
    "homebrew-gladiator":           [["Ein Musikinstrument oder eine ungewöhnliche Waffe nach Wahl"], 0, "15 GM"],
    "homebrew-herbalist-bg":        [["Kräuterkundeausrüstung", "Alchemistenausrüstung"], 1, "12 GM"],
    "homebrew-monster-hunter":      [["Kräuterkundeausrüstung", "Ein Handwerkszeug nach Wahl"], 1, "20 GM"],
    "homebrew-circus-performer":    [["Ein Musikinstrument nach Wahl", "Verkleidungsset"], 1, "15 GM"],
    "homebrew-shipwreck-survivor":  [["Navigationsinstrumente", "Wasserfahrzeuge"], 1, "5 GM"],
    "homebrew-cult-survivor":       [["Verkleidungsset"], 2, "10 GM"],
    "homebrew-miner":               [["Zimmermannswerkzeug", "Landfahrzeuge"], 1, "15 GM"],
    "homebrew-adventuring-society": [["Ein Handwerkszeug nach Wahl"], 2, "25 GM"],
    "homebrew-reformed-cultist":    [["Kalligraphiebedarf"], 2, "10 GM"],
    "homebrew-grave-robber":        [["Diebeswerkzeug", "Zimmermannswerkzeug"], 1, "15 GM"],
    "homebrew-court-jester":        [["Ein Musikinstrument nach Wahl", "Verkleidungsset"], 1, "15 GM"],
    "homebrew-apprentice-mage":     [["Kalligraphiebedarf", "Alchemistenausrüstung"], 2, "10 GM"],
    "homebrew-refugee":             [["Ein Handwerkszeug nach Wahl"], 2, "5 GM"],
    "homebrew-beast-tamer-bg":      [["Kräuterkundeausrüstung", "Landfahrzeuge"], 1, "12 GM"],
  };

  // Fuer alles, was hier fehlt (spaeter dazukommende Hintergruende), bleibt
  // der Eintrag unveraendert statt eine ausgedachte Zeile zu bekommen.
  for (const b of D.backgrounds) {
    const w = WERTE[b.slug];
    if (!w) continue;
    const [tools, langs, gold] = w;
    if (!b.toolProficiencies) b.toolProficiencies = tools;
    if (b.extraLanguages == null) b.extraLanguages = langs;
    if (!b.startingGold) b.startingGold = gold;
  }
})();
