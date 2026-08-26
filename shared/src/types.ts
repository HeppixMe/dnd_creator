export type AbilityScores = {
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
};

export type LevelChoice = {
  level: number;
  type: "asi" | "feat" | "subclassFeature" | "spellLearned" | "note";
  detail: string;
  spellSlug?: string;
  featSlug?: string;
};

export type EquipmentEntry = {
  itemSlug: string;
  quantity: number;
  equipped: boolean;
};

export type CharacterLevelSnapshot = {
  level: number;
  proficiencyBonus: number;
  hitPoints: number;
  features: string[];
  knownSpellSlugs: string[];
  equipment: EquipmentEntry[];
};

export const PROFICIENCY_BONUS_BY_LEVEL: Record<number, number> = {
  1: 2, 2: 2, 3: 2, 4: 2,
  5: 3, 6: 3, 7: 3, 8: 3,
  9: 4, 10: 4, 11: 4, 12: 4,
  13: 5, 14: 5, 15: 5, 16: 5,
  17: 6, 18: 6, 19: 6, 20: 6,
};
