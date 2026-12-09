// Spielwerte für die magischen Waffen, Rüstungen und Schilde des Bestands.
//
// Warum es diese Datei gibt: die magischen Ausrüstungsstücke standen zwar
// alle im Nachschlagen, hatten aber ein leeres `stats`-Objekt. Das hatte zwei
// sichtbare Folgen:
//
//  * Eine magische Waffe im Inventar landete zwar auf dem Charakterbogen,
//    aber mit LEEREM Schadensfeld - und ihr Bonus zählte weder auf den
//    Angriff noch auf den Schaden. Eine "Waffe +3" war mechanisch dasselbe
//    wie ein Stück Holz.
//  * Eine magische Rüstung wurde beim Berechnen der Rüstungsklasse komplett
//    übergangen (derive() überspringt alles ohne `armorClass`). Wer die
//    "Rüstung der Unverwundbarkeit" anlegte, stand weiterhin bei RK 10.
//
// Die Werte hier sind reine Spielmechanik (nicht schutzfähig) nach SRD 5.1,
// das unter CC-BY-4.0 steht. Beschreibungstexte werden NICHT angefasst - die
// stehen schon in den Datensätzen.
//
// Felder:
//   damage/damageType/properties  wie bei den gewöhnlichen Waffen
//   magicBonus                    zählt auf Angriff UND Schaden (js/sheet-pdf.js)
//   bonusDamage                   Zusatzschaden als Text, z. B. "2W6 Feuer"
//   armorClass/type               für Rüstungen und Schilde
//   acBonus                       Aufschlag auf die getragene Rüstung
(function () {
  const D = window.DND_DATA;
  if (!D) return;

  // Grundwerte der Waffentypen, auf denen die magischen Stücke aufbauen.
  const LANGSCHWERT = { damage: "1W8", damageType: "Hiebschaden", properties: ["Vielseitig"], twoHandedDamage: "1W10" };
  const KURZSCHWERT = { damage: "1W6", damageType: "Stichschaden", properties: ["Finesse", "Leicht", "Mönchswaffe"] };
  const KRUMMSAEBEL = { damage: "1W6", damageType: "Hiebschaden", properties: ["Finesse", "Leicht"] };
  const GROSSSCHWERT = { damage: "2W6", damageType: "Hiebschaden", properties: ["Schwer", "Zweihändig"] };
  const STREITKOLBEN = { damage: "1W6", damageType: "Wuchtschaden", properties: [] };
  const KRIEGSHAMMER = { damage: "1W8", damageType: "Wuchtschaden", properties: ["Vielseitig"], twoHandedDamage: "1W10" };
  const FAUSTHAMMER = { damage: "2W6", damageType: "Wuchtschaden", properties: ["Schwer", "Zweihändig"] };
  const STREITAXT = { damage: "1W8", damageType: "Hiebschaden", properties: ["Vielseitig"], twoHandedDamage: "1W10" };
  const DOLCH = { damage: "1W4", damageType: "Stichschaden", properties: ["Finesse", "Leicht", "Wurfwaffe", "Mönchswaffe"] };
  const LANGBOGEN = { damage: "1W8", damageType: "Stichschaden", properties: ["Munition", "Schwer", "Zweihändig"] };
  const WURFSPEER = { damage: "1W6", damageType: "Stichschaden", properties: ["Wurfwaffe"] };
  const DREIZACK = { damage: "1W6", damageType: "Stichschaden", properties: ["Wurfwaffe", "Vielseitig"], twoHandedDamage: "1W8" };

  // slug -> Werte. Die Grundwaffe steht jeweils dabei, damit nachvollziehbar
  // ist, worauf sich der Schaden bezieht.
  const WAFFEN = {
    // Die generischen Bonuswaffen: Grundwaffe ist Auslegungssache, deshalb
    // das Langschwert als verbreitetster Fall - der Bonus ist der Punkt.
    "srd-magic-weapon-plus1": { ...LANGSCHWERT, magicBonus: 1 },
    "srd-magic-weapon-plus2": { ...LANGSCHWERT, magicBonus: 2 },
    "srd-magic-weapon-plus3": { ...LANGSCHWERT, magicBonus: 3 },

    "srd-magic-berserker-axe": { ...STREITAXT, magicBonus: 1, hpPerLevel: 1 },
    "srd-magic-dagger-of-venom": { ...DOLCH, magicBonus: 1, bonusDamage: "Gift (2W10, Rettungswurf KON SG 15)" },
    // Das Tanzende Schwert hat im SRD keinen Angriffs- und Schadensbonus.
    "srd-magic-dancing-sword": { ...LANGSCHWERT },
    "srd-magic-defender": { ...LANGSCHWERT, magicBonus: 3 },
    "srd-magic-dragon-slayer": { ...LANGSCHWERT, magicBonus: 1, bonusDamage: "3W6 gegen Drachen" },
    "srd-magic-dwarven-thrower": { ...KRIEGSHAMMER, properties: ["Vielseitig", "Wurfwaffe"], magicBonus: 3, bonusDamage: "1W8 geworfen (2W8 gegen Riesen)" },
    "srd-magic-flame-tongue": { ...LANGSCHWERT, bonusDamage: "2W6 Feuer (entzündet)" },
    "srd-magic-frost-brand": { ...LANGSCHWERT, bonusDamage: "1W6 Kälte" },
    "srd-magic-giant-slayer": { ...LANGSCHWERT, magicBonus: 1, bonusDamage: "2W6 gegen Riesen" },
    // Im SRD ein Fausthammer (2W6, schwer, zweihaendig), kein Kriegshammer.
    "srd-magic-hammer-of-thunderbolts": { ...FAUSTHAMMER, magicBonus: 1 },
    "srd-magic-holy-avenger": { ...LANGSCHWERT, magicBonus: 3, bonusDamage: "2W10 gleißend gegen Unheilige" },
    "srd-magic-javelin-of-lightning": { ...WURFSPEER, bonusDamage: "4W6 Blitz (geworfen)" },
    "srd-magic-luck-blade": { ...LANGSCHWERT, magicBonus: 1 },
    "srd-magic-mace-of-disruption": { ...STREITKOLBEN, bonusDamage: "2W6 gleißend gegen Untote und Unholde" },
    // +1, gegen Konstrukte +3; bei einer 20 zusaetzlich 2W6 (Konstrukte 4W6).
    "srd-magic-mace-of-smiting": { ...STREITKOLBEN, magicBonus: 1, bonusDamage: "gegen Konstrukte +3 statt +1; bei einer natürlichen 20 2W6 Wucht (Konstrukte 4W6)" },
    "srd-magic-mace-of-terror": { ...STREITKOLBEN },
    "srd-magic-nine-lives-stealer": { ...LANGSCHWERT, magicBonus: 2 },
    "srd-magic-oathbow": { ...LANGBOGEN, bonusDamage: "3W6 gegen den geschworenen Feind" },
    "srd-magic-scimitar-of-speed": { ...KRUMMSAEBEL, magicBonus: 2 },
    "srd-magic-sun-blade": { ...LANGSCHWERT, properties: ["Vielseitig", "Finesse"], damage: "1W8", damageType: "gleißender Schaden", magicBonus: 2, bonusDamage: "1W8 gegen Untote" },
    "srd-magic-sword-of-life-stealing": { ...LANGSCHWERT, bonusDamage: "3W6 nekrotisch bei einer natürlichen 20" },
    "srd-magic-sword-of-sharpness": { ...GROSSSCHWERT, bonusDamage: "4W6 bei einer natürlichen 20" },
    "srd-magic-sword-of-wounding": { ...LANGSCHWERT, bonusDamage: "1W4 anhaltende Blutung je Runde" },
    "srd-magic-trident-of-fish-command": { ...DREIZACK },
    "srd-magic-vicious-weapon": { ...LANGSCHWERT, bonusDamage: "2W6 bei einer natürlichen 20" },
    "srd-magic-vorpal-sword": { ...GROSSSCHWERT, magicBonus: 3 },
    "homebrew-blazing-bowstring": { ...LANGBOGEN, bonusDamage: "1W6 Feuer" },
  };

  // Rüstungen: die benannten Stücke haben eine echte Grundrüstung, die
  // generischen "+N" liegen als Aufschlag auf dem, was ohnehin getragen wird.
  const RUESTUNGEN = {
    "srd-magic-armor-plus1": { acBonus: 1 },
    "srd-magic-armor-plus2": { acBonus: 2 },
    "srd-magic-armor-plus3": { acBonus: 3 },
    "srd-magic-armor-of-invulnerability": { armorClass: 18, type: "schwer", strengthRequirement: 15, stealthDisadvantage: true },
    "srd-magic-armor-of-resistance": { armorClass: 16, type: "schwer", strengthRequirement: 13, stealthDisadvantage: true },
    "srd-magic-armor-of-vulnerability": { armorClass: 18, type: "schwer", strengthRequirement: 15, stealthDisadvantage: true },
    "srd-magic-adamantine-armor": { armorClass: 16, type: "schwer", strengthRequirement: 13, stealthDisadvantage: true },
    "srd-magic-demon-armor": { armorClass: 18, type: "schwer", strengthRequirement: 15, stealthDisadvantage: true, acBonus: 1 },
    "srd-magic-dragon-scale-mail": { armorClass: 14, type: "mittel", dexBonus: true, dexBonusMax: 2, acBonus: 1 },
    "srd-magic-dwarven-plate": { armorClass: 18, type: "schwer", strengthRequirement: 15, stealthDisadvantage: true, acBonus: 2 },
    // Elfenrüstung ist im SRD ein Kettenhemd - also mittlere Rüstung mit
    // gedeckeltem Geschicklichkeitsbonus, nicht leichte mit ungedeckeltem.
    // Als "leicht" gab sie einem Schurken mit Geschicklichkeit 20 zwei Punkte
    // Rüstungsklasse zu viel. (Ihre Besonderheit ist eine andere: man gilt
    // auch ohne Übung mit mittlerer Rüstung als geübt.)
    "srd-magic-elven-chain": { armorClass: 13, type: "mittel", dexBonus: true, dexBonusMax: 2, acBonus: 1 },
    "srd-magic-glamoured-studded-leather-armor": { armorClass: 12, type: "leicht", dexBonus: true, acBonus: 1 },
    "srd-magic-mithral-armor": { armorClass: 16, type: "schwer" },
    "srd-magic-plate-armor-of-etherealness": { armorClass: 18, type: "schwer", strengthRequirement: 15 },
    // Schilde: `armorClass` ist beim Typ "schild" der Aufschlag, nicht die
    // Gesamt-Rüstungsklasse (siehe shieldCheck in js/sheet-pdf.js).
    "srd-magic-animated-shield": { armorClass: 2, type: "schild" },
    "srd-magic-arrow-catching-shield": { armorClass: 2, type: "schild" },
    "srd-magic-shield-of-missile-attraction": { armorClass: 2, type: "schild" },
    "srd-magic-spellguard-shield": { armorClass: 2, type: "schild" },
    "homebrew-shield-of-the-bulwark": { armorClass: 3, type: "schild" },
  };

  let gesetzt = 0;
  for (const item of D.items || []) {
    const werte = WAFFEN[item.slug] || RUESTUNGEN[item.slug];
    if (!werte) continue;
    // Vorhandene Werte gewinnen - dieses Overlay füllt nur Lücken.
    item.stats = { ...werte, ...(item.stats || {}) };
    gesetzt++;
  }
  D._magicStatsCount = gesetzt;
})();
