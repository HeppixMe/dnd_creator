// Voelker aus den Regelwerken, die das SRD 5.1 nicht enthaelt.
//
// Das SRD fuehrt den Menschen nur in der Grundfassung (+1 auf alle sechs
// Attribute) und kennt weder Untervoelker noch die Variante. Nachgeprueft
// ueber die offene SRD-Schnittstelle: /races/human hat keine `subraces`, und
// /feats kennt genau EIN Talent (Grappler) - Talente sind ganz ueberwiegend
// Inhalt des Spielerhandbuchs.
//
// Deshalb gilt hier der Rahmen aus CLAUDE.md: Name und Mechanik sind
// uebernommen (Spielmechanik ist nicht schutzfaehig), die Prosa ist eigene
// Arbeit. Die Variante selbst ist eine optionale Regel - sie steht nur zur
// Verfuegung, wenn die Spielleitung Talente zulaesst.
//
// js/data.js bleibt unangetastet (auto-generiert, "do not hand-edit").
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.races)) return;

  const VOELKER = [
    {
      slug: "human-variant",
      name: "Mensch (Variante)",
      beschreibung: "Dieselbe Herkunft wie jeder andere Mensch, nur ein anderer Weg dorthin: "
        + "Wer als Kind schon wusste, was er einmal können wollte, übt früh und einseitig. "
        + "Statt der breiten Begabung, die Menschen nachgesagt wird, bringt diese Variante zwei "
        + "ausgeprägte Stärken mit, eine Fertigkeit aus der eigenen Übung - und ein Talent, das "
        + "andere erst Jahre später erwerben.",
      // Keine festen Attributsboni: beide +1 sind frei waehlbar. Die Wahl
      // selbst steht in js/rules.js (RACE_ABILITY_CHOICES), damit sie
      // dieselbe Mechanik benutzt wie beim Halbelf.
      abilityBonuses: {},
      speed: 30,
      size: "Mittelgroß",
      traits: [
        "Zwei Attribute nach Wahl +1",
        "Eine Fertigkeit nach Wahl",
        "Ein Talent nach Wahl",
      ],
      attribution: "Mensch (Variante) nach dem Spielerhandbuch - eine optionale Regel, die nur "
        + "gilt, wenn die Spielleitung Talente zulässt. Name und Mechanik sind übernommen "
        + "(Spielmechanik ist nicht schutzfähig), der beschreibende Text ist eigene Arbeit.",
    },
    {
      slug: "elf-shadar-kai",
      name: "Schattenelf (Shadar-kai)",
      parent: "elf",
      beschreibung: "Elfen, die vor langer Zeit an die Schattenlande gebunden wurden und seither im "
        + "Zwielicht zwischen den Welten leben. Ihre Haut ist aschfahl, ihr Blick ruhig und ihre "
        + "Haltung die von Wesen, die den Tod täglich vor Augen haben. Wer so lebt, spürt Schmerz "
        + "und Verlust früher und tiefer als andere - und lernt, beides in Entschlossenheit zu "
        + "verwandeln. Im Notfall tritt ein Schattenelf für einen Atemzug aus der Welt heraus und "
        + "an anderer Stelle wieder hinein.",
      abilityBonuses: { dexterity: 2, wisdom: 1 },
      speed: 30,
      size: "Mittelgroß",
      traits: [
        "Dunkelsicht 18m",
        "Scharfe Sinne (Übung in Wahrnehmung)",
        "Feenblut (Vorteil gegen Bezauberung)",
        "Trance statt Schlaf",
        "Nekrotische Resistenz",
        "Segen der Rabenkönigin",
      ],
      source: "MToF",
      attribution: "Schattenelf (Shadar-kai) nach Mordenkainens Compendium der Feinde (Untervolk des Elfen). "
        + "Name und Mechanik sind übernommen (Spielmechanik ist nicht schutzfähig), der beschreibende "
        + "Text ist eigene Arbeit.",
    },
  ];

  let hinzugefuegt = 0;
  for (const v of VOELKER) {
    if (D.races.some((r) => r.slug === v.slug)) continue;
    D.races.push({
      slug: v.slug,
      id: v.slug,
      name: v.name,
      description: v.beschreibung,
      // Grundtext fuer js/data-enrich.js - ohne das Feld wuerde der Text beim
      // ersten Durchgang ueberschrieben.
      _basis: v.beschreibung,
      abilityBonuses: v.abilityBonuses,
      speed: v.speed,
      size: v.size,
      traits: v.traits,
      attribution: v.attribution,
      // Kein Homebrew: das steht so im Regelwerk.
      isHomebrew: false,
      source: v.source || "PHB",
    });
    hinzugefuegt++;
    // Untervolk: dieselbe Verknuepfung wie in js/data-races-extra.js, damit
    // die Detailseite des Elfen es mitfuehrt (die Datei laedt vorher).
    if (v.parent) {
      const eltern = D.races.find((r) => r.slug === v.parent);
      const neuesVolk = D.races[D.races.length - 1];
      if (eltern) {
        neuesVolk.parentRace = eltern.slug;
        neuesVolk.parentRaceName = eltern.name;
        if (Array.isArray(eltern.subraces)) eltern.subraces.push(neuesVolk);
      }
    }
  }
  D.buchVoelkerErgaenzt = hinzugefuegt;
})();
