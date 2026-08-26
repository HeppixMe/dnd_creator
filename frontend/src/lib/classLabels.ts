// Spell/item `classes` arrays store the real D&D class slug regardless of
// whether that class exists yet in this app's Class table (e.g. sorcerer,
// warlock, druid, paladin, monk, barbarian aren't playable here yet) - this
// keeps the data correct while still giving the UI a German label to show.
const CLASS_LABEL_DE: Record<string, string> = {
  barbarian: "Barbar",
  bard: "Barde",
  cleric: "Kleriker",
  druid: "Druide",
  fighter: "Kämpfer",
  monk: "Mönch",
  paladin: "Paladin",
  ranger: "Waldläufer",
  rogue: "Schurke",
  sorcerer: "Zauberer",
  warlock: "Hexenmeister",
  wizard: "Magier",
};

export function classLabel(slug: string): string {
  return CLASS_LABEL_DE[slug] ?? slug;
}
