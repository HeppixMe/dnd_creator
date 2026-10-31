// Reichweiten: falsch gerundete Fussangaben richtigstellen.
//
// Der Bestand ist metrisch, die Quelle (SRD 5.1) imperial. Gerechnet wird mit
// 5 Fuss = 1,5 m, also ist JEDE Entfernung ein Vielfaches von 1,5 m. Ein
// Durchgang ueber alle 446 Zauber findet genau eine Reichweite, die sich nicht
// daran haelt:
//
//   srd-word-of-recall  "Rückruf"   "2 m"   statt   "1,5 m"
//
// Gegen die offene SRD-Schnittstelle geprueft: /spells/word-of-recall nennt
// "5 feet". "2 m" ist also ein auf ganze Meter gerundetes 5 Fuss - auf dem
// Spielraster ein Feld zu weit. Dieselbe Fehlerart stand bei 19 Monstern in
// der Bewegungsrate (js/data-monster-bewegung-de.js).
//
// Die englische Tabelle hatte es die ganze Zeit richtig ("5 feet"): deutsche
// und englische Oberflaeche zeigten verschiedene Reichweiten fuer denselben
// Zauber.
//
// Die Datei laeuft vor js/data-enrich.js - der baut die Beschreibung aus
// `range` zusammen, sonst stuende "Reichweite 2 m" weiter im Text.
//
// js/data.js bleibt unangetastet (auto-generiert, "do not hand-edit").
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.spells)) return;

  const REICHWEITEN = {
    "srd-word-of-recall": "1,5 m",
  };

  let geaendert = 0;
  for (const sp of D.spells) {
    const soll = REICHWEITEN[sp.slug];
    if (!soll || sp.range === soll) continue;
    sp.range = soll;
    geaendert++;
  }
  D.zauberreichweitenKorrigiert = geaendert;
})();
