import type { Character, Class } from "@prisma/client";
import { PROFICIENCY_BONUS_BY_LEVEL, type EquipmentEntry, type LevelChoice } from "@dnd/shared";

export interface CharacterLevelSnapshot {
  level: number;
  proficiencyBonus: number;
  hitPoints: number;
  features: string[];
  knownSpellSlugs: string[];
  equipment: EquipmentEntry[];
}

function abilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

// Derives what the character looks like at an arbitrary level <= their
// stored max build, by filtering the level-tagged choices down to that
// level. The build itself never changes - this is a read-only projection.
export function deriveLevelSnapshot(
  character: Pick<
    Character,
    "levelChoices" | "equipment" | "knownSpellIds" | "constitution" | "maxLevel"
  >,
  klass: Pick<Class, "hitDie" | "featuresByLevel">,
  targetLevel: number
): CharacterLevelSnapshot {
  const level = Math.max(1, Math.min(targetLevel, character.maxLevel));
  const conMod = abilityModifier(character.constitution);

  // Average hit-die progression (standard non-rolled assumption): max die
  // at level 1, then average roll (rounded up) per additional level.
  const avgDieRoll = Math.ceil((klass.hitDie + 1) / 2);
  const hitPoints = klass.hitDie + conMod + (level - 1) * (avgDieRoll + conMod);

  const levelChoices = (character.levelChoices as unknown as LevelChoice[]) ?? [];
  const choicesUpToLevel = levelChoices.filter((c) => c.level <= level);

  const classFeaturesByLevel = (klass.featuresByLevel as Record<string, string[]>) ?? {};
  const classFeatures = Object.entries(classFeaturesByLevel)
    .filter(([lvl]) => Number(lvl) <= level)
    .flatMap(([, features]) => features);

  const chosenFeatures = choicesUpToLevel
    .filter((c) => c.type === "subclassFeature" || c.type === "feat" || c.type === "asi")
    .map((c) => c.detail);

  const spellsLearnedByLevel = new Set(
    choicesUpToLevel.filter((c) => c.type === "spellLearned" && c.spellSlug).map((c) => c.spellSlug as string)
  );
  const knownSpellSlugs = character.knownSpellIds.filter(
    (slug) => spellsLearnedByLevel.size === 0 || spellsLearnedByLevel.has(slug)
  );

  const equipment = (character.equipment as unknown as EquipmentEntry[]) ?? [];

  return {
    level,
    proficiencyBonus: PROFICIENCY_BONUS_BY_LEVEL[level] ?? 2,
    hitPoints,
    features: [...classFeatures, ...chosenFeatures],
    knownSpellSlugs,
    equipment,
  };
}
