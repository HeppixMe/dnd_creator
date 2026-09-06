// Untervoelker als eigene Ebene ueber den vorhandenen Volks-Eintraegen.
//
// Ausgangslage: js/data.js fuehrt Bergzwerg, Huegelzwerg, Hochelf, Waldelf,
// Leichtfuss- und Staemmigen Halbling sowie den Felsgnom als sechs voellig
// unabhaengige Eintraege. Dass sie paarweise zusammengehoeren und sich ein
// gemeinsames Volk teilen, war nirgends abgebildet - wer "Zwerg" nachschlug,
// fand nichts, und der Zusammenhang zwischen den beiden Zwergen war unsichtbar.
//
// Diese Overlay-Datei legt die fehlende Ebene an: vier Stammvoelker (Zwerg,
// Elf, Halbling, Gnom) mit den Merkmalen, die ALLEN ihren Untervoelkern
// gemeinsam sind, und einer `subraces`-Liste, die auf die bereits vorhandenen
// Eintraege zeigt. Aufbau bewusst wie bei den Unterklassen in
// js/data-classes-extra.js: `parent.subraces[]`, damit Nachschlagen beides
// gleich darstellen kann.
//
// WICHTIG: Stammvoelker sind `isParentRace: true` und damit KEINE waehlbare
// Wahl bei der Charaktererstellung - in 5e waehlt man immer ein Untervolk.
// Der Assistent blendet sie deshalb aus (siehe js/wizard.js), im Nachschlagen
// sind sie sichtbar.
//
// data.js selbst bleibt unangetastet (auto-generiert, "do not hand-edit").
(function () {
  const D = window.DND_DATA;
  if (!D || !Array.isArray(D.races)) return;

  const byId = (slug) => D.races.find((r) => r.slug === slug) || null;

  // Gemeinsame Merkmale der Stammvoelker. Attributsboni stehen bewusst NICHT
  // hier: sie unterscheiden sich je Untervolk und wuerden sonst doppelt
  // gezaehlt wirken. Der Text nennt sie beim jeweiligen Untervolk.
  const PARENTS = [
    {
      slug: "dwarf", name: "Zwerg", size: "Mittelgroß", speed: 25,
      description: "Kleinwüchsig, breitschultrig und zäh. Zwerge leben in Hallen aus Stein, "
        + "messen Zeit in Generationen und halten an Sippe, Handwerk und alten Fehden gleichermaßen fest. "
        + "Jeder Zwerg gehört einem Untervolk an, das seine Herkunft und seine Anlagen prägt.",
      common: ["+2 Konstitution", "Dunkelsicht 18 m", "Zwergische Zähigkeit gegen Gift",
               "Übung mit zwergischen Waffen", "Steinkunde", "Sprachen: Gemeinsprache und Zwergisch"],
      subraceSlugs: ["dwarf-hill", "dwarf-mountain"],
    },
    {
      slug: "elf", name: "Elf", size: "Mittelgroß", speed: 30,
      description: "Schlank, langlebig und von einer Anmut, die Menschen fremd bleibt. Elfen zählen "
        + "Jahrhunderte, wo andere Jahrzehnte zählen, und finden ihre Ruhe in einer wachen Trance "
        + "statt im Schlaf. Das Untervolk entscheidet, ob ein Elf aus Wald, Hof oder Dunkel stammt.",
      common: ["+2 Geschicklichkeit", "Dunkelsicht 18 m", "Feenblut: Vorteil gegen Bezauberung, kein Zauberschlaf",
               "Trance: vier Stunden Ruhe genügen", "Geschärfte Sinne (Wahrnehmung)",
               "Sprachen: Gemeinsprache und Elfisch"],
      subraceSlugs: ["elf-high", "elf-wood", "elf-drow"],
    },
    {
      slug: "halfling", name: "Halbling", size: "Klein", speed: 25,
      description: "Klein, unaufgeregt und erstaunlich schwer aus der Fassung zu bringen. Halblinge "
        + "richten sich häuslich ein, wo andere nur durchreisen, und kommen mit einer Mischung aus "
        + "Glück und Gelassenheit durch Gefahren, an denen Größere scheitern.",
      common: ["+2 Geschicklichkeit", "Glücklich: eine 1 beim Angriff, Attributswurf oder Rettungswurf darf neu gewürfelt werden",
               "Tapfer: Vorteil gegen Furcht", "Halblingflinkheit: durch den Raum größerer Wesen bewegen",
               "Sprachen: Gemeinsprache und Halblingisch"],
      subraceSlugs: ["halfling-lightfoot", "halfling-stout"],
    },
    {
      slug: "gnome", name: "Gnom", size: "Klein", speed: 25,
      description: "Neugierig bis zur Unvorsichtigkeit und mit einem Kopf voller Einfälle. Gnome "
        + "verbringen ihr langes Leben damit, Dinge auseinanderzunehmen, um zu sehen, wie sie "
        + "funktionieren - und bauen sie meist wieder zusammen.",
      common: ["+2 Intelligenz", "Dunkelsicht 18 m",
               "Gnomische List: Vorteil bei INT-, WEI- und CHA-Rettungswürfen gegen Magie",
               "Sprachen: Gemeinsprache und Gnomisch"],
      subraceSlugs: ["gnome-rock", "gnome-forest"],
    },
  ];

  for (const p of PARENTS) {
    const subs = p.subraceSlugs.map(byId).filter(Boolean);
    if (!subs.length) continue;

    // Rueckverweis auf jedem Untervolk: die Detailseite eines Untervolks kann
    // damit auf sein Stammvolk und seine Geschwister zeigen.
    for (const sub of subs) {
      sub.parentRace = p.slug;
      sub.parentRaceName = p.name;
    }

    if (byId(p.slug)) continue;               // schon vorhanden - nichts doppeln
    D.races.push({
      slug: p.slug,
      id: p.slug,
      name: p.name,
      description: p.description,
      abilityBonuses: {},
      speed: p.speed,
      size: p.size,
      traits: p.common,
      isParentRace: true,
      subraces: subs,
      isHomebrew: false,
      source: "SRD",
      // Damit die Beschreibung von data-enrich.js nicht ueberschrieben wird
      // (dieselbe Abmachung wie bei den Klassen-Overlays).
      textSource: "manual",
    });
  }
})();
