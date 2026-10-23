// Talente aus den Regelwerken, die das SRD 5.1 nicht enthaelt.
//
// Nachgeprueft ueber die offene SRD-Schnittstelle: /feats kennt genau EIN
// Talent (Grappler). Alles andere, was am Spieltisch als Talent gewaehlt wird,
// steht im Spielerhandbuch oder in den spaeteren Baenden - hier in Tashas
// Kessel voller Alles.
//
// Es gilt deshalb der Rahmen aus CLAUDE.md: Name, Attributswahl und Mechanik
// sind uebernommen (Spielmechanik ist nicht schutzfaehig), die Prosa ist
// eigene Arbeit.
//
// Zum Umfang: die beiden Zauber stehen als Text da und nicht als Eintrag im
// Zaubervorrat. Das ist dieselbe Linie wie bei den SRD-Talenten "Magiebegabt",
// "Ritualwirker" und "Zauberschuetze" - auch sie nennen ihre Zauber nur im
// Regeltext. Ein eigener Mechanismus fuer talentgewaehrte Zauber waere eine
// eigene Aufgabe und wuerde alle vier betreffen, nicht nur dieses.
//
// js/data.js bleibt unangetastet (auto-generiert, "do not hand-edit").
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.feats)) return;

  const TALENTE = [
    {
      slug: "fey-touched",
      name: "Feenberührt",
      // Intelligenz, Weisheit oder Charisma +1 - dasselbe Schema wie bei den
      // Halbtalenten in js/data-feats.js.
      ability: { choices: ["intelligence", "wisdom", "charisma"] },
      prereq: null,
      text: "Ein Weg hat dich einmal durch die Feenwildnis geführt, und etwas davon ist "
        + "an dir hängengeblieben: Du stehst einen Schritt neben der Wirklichkeit und "
        + "nutzt diesen Schritt. Intelligenz, Weisheit oder Charisma +1 (bis Höchstwert 20). "
        + "Du lernst Nebelschritt und dazu einen Zauber des 1. Grades nach Wahl aus der "
        + "Schule der Erkenntnis oder der Verzauberung. Jeden der beiden darfst du einmal "
        + "je langer Rast ohne Zauberplatz wirken, darüber hinaus auch mit einem passenden "
        + "Zauberplatz. Zauberattribut ist das Attribut, das dieses Talent erhöht hat.",
      source: "Tasha's Cauldron of Everything",
    },
  ];

  let hinzugefuegt = 0;
  for (const t of TALENTE) {
    if (D.feats.some((f) => f.slug === t.slug)) continue;
    D.feats.push({ ...t });
    hinzugefuegt++;
  }
  D.buchTalenteErgaenzt = hinzugefuegt;
})();
