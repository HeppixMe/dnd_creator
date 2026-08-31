// Ergänzt das Kompendium um SRD-Kerninhalte, die in js/data.js fehlen:
// sechs der zwölf Grundklassen und häufig gespielte Völker. Ohne sie liessen
// sich Klassiker wie Paladin oder Barbar gar nicht erstellen, obwohl
// js/rules.js die Regeltabellen dafür bereits vollständig mitbringt.
// Quelle: 5e SRD (OGL/CC-BY-4.0), Texte sinngemäß auf Deutsch zusammengefasst.
(function () {
  const D = window.DND_DATA;
  if (!D) return;

  const srd = (o) => ({ ...o, id: o.slug, isHomebrew: false, source: "SRD" });
  const sub = (classSlug, o) => ({ ...o, id: o.slug, classSlug, isHomebrew: false, source: "SRD" });

  const CLASSES = [
    srd({
      slug: "barbarian", name: "Barbar",
      description: "Wilde Krieger, die im Kampfrausch übermenschliche Zähigkeit entfalten.",
      hitDie: 12, primaryAbility: "strength",
      savingThrowProficiencies: ["strength", "constitution"], spellcasting: false,
      featuresByLevel: { 1: ["Kampfrausch", "Ungepanzerte Verteidigung"], 2: ["Rücksichtsloser Angriff", "Gefahreninstinkt"], 3: ["Pfad des Primitiven"], 5: ["Zusätzlicher Angriff", "Schneller Ansturm"] },
      subclasses: [sub("barbarian", {
        slug: "path-of-the-berserker", name: "Pfad des Berserkers",
        description: "Kanalisiert den Kampfrausch in ungebremste Raserei.",
        featuresByLevel: { 3: ["Raserei"], 6: ["Geistlose Wut"] },
      })],
    }),
    srd({
      slug: "druid", name: "Druide",
      description: "Hüter des Gleichgewichts, die Naturmagie wirken und Tiergestalt annehmen.",
      hitDie: 8, primaryAbility: "wisdom", spellcastingAbility: "wisdom",
      savingThrowProficiencies: ["intelligence", "wisdom"], spellcasting: true,
      featuresByLevel: { 1: ["Druidisch", "Zauberwirken"], 2: ["Wilde Gestalt", "Druidenzirkel"], 5: ["Zauber des 3. Grades"] },
      subclasses: [sub("druid", {
        slug: "circle-of-the-land", name: "Zirkel des Landes",
        description: "Druiden, die ihre Magie aus einer bestimmten Landschaft schöpfen.",
        featuresByLevel: { 2: ["Bonus-Zaubertrick", "Natürliche Erholung"], 3: ["Zirkelzauber"] },
      })],
    }),
    srd({
      slug: "monk", name: "Mönch",
      description: "Disziplinierte Kämpfer, die die Energie des Ki durch ihren Körper lenken.",
      hitDie: 8, primaryAbility: "dexterity",
      savingThrowProficiencies: ["strength", "dexterity"], spellcasting: false,
      featuresByLevel: { 1: ["Ungepanzerte Verteidigung", "Kampfkunst"], 2: ["Ki", "Ungepanzerte Bewegung"], 3: ["Klosterttradition", "Geschosse ablenken"], 5: ["Zusätzlicher Angriff", "Betäubender Schlag"] },
      subclasses: [sub("monk", {
        slug: "way-of-the-open-hand", name: "Weg der offenen Hand",
        description: "Meister des unbewaffneten Kampfes.",
        featuresByLevel: { 3: ["Technik der offenen Hand"], 6: ["Heilende Ruhe"] },
      })],
    }),
    srd({
      slug: "paladin", name: "Paladin",
      description: "Heilige Krieger, die durch einen Eid gebunden sind und göttliche Macht führen.",
      hitDie: 10, primaryAbility: "strength", spellcastingAbility: "charisma",
      savingThrowProficiencies: ["wisdom", "charisma"], spellcasting: true,
      featuresByLevel: { 1: ["Göttliches Gespür", "Handauflegen"], 2: ["Kampfstil", "Zauberwirken", "Göttliches Zuschlagen"], 3: ["Göttliche Gesundheit", "Heiliger Eid"], 5: ["Zusätzlicher Angriff"] },
      subclasses: [sub("paladin", {
        slug: "oath-of-devotion", name: "Eid der Hingabe",
        description: "Bindet den Paladin an die Ideale von Gerechtigkeit und Ehre.",
        featuresByLevel: { 3: ["Kanalisierte Göttlichkeit: Heilige Waffe"], 7: ["Aura der Hingabe"] },
      })],
    }),
    srd({
      slug: "sorcerer", name: "Zauberer",
      description: "Angeborene Magiebegabung, gespeist aus Blutlinie statt Studium.",
      hitDie: 6, primaryAbility: "charisma", spellcastingAbility: "charisma",
      savingThrowProficiencies: ["constitution", "charisma"], spellcasting: true,
      featuresByLevel: { 1: ["Zauberwirken", "Ursprung der Zauberkraft"], 2: ["Quelle der Magie"], 3: ["Metamagie"], 5: ["Zauber des 3. Grades"] },
      subclasses: [sub("sorcerer", {
        slug: "draconic-bloodline", name: "Drachenblütige Blutlinie",
        description: "Magie aus dem Erbe uralter Drachen.",
        featuresByLevel: { 1: ["Drachenahn", "Drachenzähigkeit"], 6: ["Elementare Affinität"] },
      })],
    }),
    srd({
      slug: "warlock", name: "Hexenmeister",
      description: "Magier, die ihre Macht aus einem Pakt mit einem übernatürlichen Patron ziehen.",
      hitDie: 8, primaryAbility: "charisma", spellcastingAbility: "charisma",
      savingThrowProficiencies: ["wisdom", "charisma"], spellcasting: true,
      featuresByLevel: { 1: ["Jenseitiger Patron", "Paktmagie"], 2: ["Schauerliche Anrufungen"], 3: ["Paktgabe"], 5: ["Zauber des 3. Grades"] },
      subclasses: [sub("warlock", {
        slug: "the-fiend", name: "Der Unhold",
        description: "Ein Pakt mit einem Wesen aus den Unteren Ebenen.",
        featuresByLevel: { 1: ["Dunkler Segen"], 6: ["Dunkles Glück"] },
      })],
    }),
  ];

  const RACES = [
    srd({ slug: "elf-wood", name: "Waldelf", description: "Elfen der tiefen Wälder – flink, wachsam und mit der Natur verbunden.", abilityBonuses: { dexterity: 2, wisdom: 1 }, speed: 35, size: "Mittelgroß", traits: ["Dunkelsicht 18m", "Feenblut (Vorteil gegen Bezauberung)", "Trance statt Schlaf", "Maskierung in der Wildnis"] }),
    srd({ slug: "dwarf-mountain", name: "Bergzwerg", description: "Zähe Zwerge der Hochgebirge, geübt im Umgang mit Rüstung.", abilityBonuses: { constitution: 2, strength: 2 }, speed: 25, size: "Mittelgroß", traits: ["Dunkelsicht 18m", "Zwergenzähigkeit (+1 TP pro Stufe)", "Zwergische Rüstungsübung", "Steinkundig"] }),
    srd({ slug: "half-elf", name: "Halbelf", description: "Zwischen zwei Welten – charismatisch und vielseitig.", abilityBonuses: { charisma: 2 }, speed: 30, size: "Mittelgroß", traits: ["Dunkelsicht 18m", "Feenblut (Vorteil gegen Bezauberung)", "Zwei Attribute nach Wahl +1", "Zwei Fertigkeiten nach Wahl"] }),
    srd({ slug: "half-orc", name: "Halbork", description: "Kraftvolle Grenzgänger mit orkischem Erbe.", abilityBonuses: { strength: 2, constitution: 1 }, speed: 30, size: "Mittelgroß", traits: ["Dunkelsicht 18m", "Bedrohliches Auftreten", "Unerbittliche Zähigkeit", "Wilde Angriffe"] }),
    srd({ slug: "gnome-rock", name: "Felsgnom", description: "Erfinderische Tüftler mit wachem Verstand.", abilityBonuses: { intelligence: 2, constitution: 1 }, speed: 25, size: "Klein", traits: ["Dunkelsicht 18m", "Gnomische List (Vorteil gegen Magie auf INT/WEI/CHA)", "Erfindergeist", "Bastler"] }),
    srd({ slug: "halfling-stout", name: "Stämmiger Halbling", description: "Robuste Halblinge mit zwergischem Einschlag.", abilityBonuses: { dexterity: 2, constitution: 1 }, speed: 25, size: "Klein", traits: ["Glücklich", "Tapfer", "Halblingflinkheit", "Widerstandsfähigkeit gegen Gift"] }),
  ];

  const has = (list, slug) => list.some((x) => x.slug === slug);
  for (const c of CLASSES) if (!has(D.classes, c.slug)) D.classes.push(c);
  for (const r of RACES) if (!has(D.races, r.slug)) D.races.push(r);

  // Grundregel-Inhalte zuerst, danach Homebrew – sonst stünden die eben
  // ergänzten Kernklassen hinter 28 Homebrew-Einträgen.
  const srdFirst = (a, b) => (a.isHomebrew === b.isHomebrew ? a.name.localeCompare(b.name, "de") : a.isHomebrew ? 1 : -1);
  D.classes.sort(srdFirst);
  D.races.sort(srdFirst);
  D.backgrounds.sort(srdFirst);

  // Die neuen Klassen in die Zauberlisten eintragen, damit der Assistent für
  // sie überhaupt Zauber anbieten kann. Zuordnung nach SRD-Klassenlisten.
  const SPELL_CLASS_MAP = {
    druid: ["cleric"],        // Naturzauber überschneiden sich stark mit Klerikerlisten dieses Datensatzes
    paladin: ["cleric"],
    warlock: ["wizard"],
    sorcerer: ["wizard"],
  };
  // Halbzauberer erreichen nie den 6. Grad. Die Liste einfach ganz zu
  // uebernehmen, trug dem Paladin sonst Zauber wie "Wahre Auferstehung"
  // (9. Grad) ein - im Assistenten faellt das durch die Gradgrenze nicht auf,
  // im Nachschlagen stand es aber schwarz auf weiss da.
  const MAX_GRAD = { paladin: 5, ranger: 5 };
  for (const spell of D.spells) {
    const cl = spell.classes || [];
    for (const [target, sources] of Object.entries(SPELL_CLASS_MAP)) {
      if (cl.includes(target)) continue;
      if (spell.level > (MAX_GRAD[target] ?? 9)) continue;
      if (sources.some((s) => cl.includes(s))) cl.push(target);
    }
    spell.classes = cl;
  }
})();
