export interface Race {
  id: string;
  slug: string;
  name: string;
  isHomebrew: boolean;
  description: string;
  speed: number;
  size: string;
  traits: string[];
  imageUrl?: string | null;
  attribution?: string | null;
}

export interface Subclass {
  id: string;
  slug: string;
  name: string;
  isHomebrew: boolean;
  description: string;
}

export interface ClassEntry {
  id: string;
  slug: string;
  name: string;
  isHomebrew: boolean;
  description: string;
  hitDie: number;
  primaryAbility: string;
  spellcasting: boolean;
  subclasses: Subclass[];
  imageUrl?: string | null;
}

export interface Background {
  id: string;
  slug: string;
  name: string;
  isHomebrew: boolean;
  description: string;
  skillProficiencies: string[];
  feature: string;
  imageUrl?: string | null;
}

export interface Spell {
  id: string;
  slug: string;
  name: string;
  isHomebrew: boolean;
  level: number;
  school: string;
  castingTime: string;
  range: string;
  components: string;
  duration: string;
  description: string;
  classes: string[];
  imageUrl?: string | null;
}

export interface Item {
  id: string;
  slug: string;
  name: string;
  isHomebrew: boolean;
  category: string;
  rarity: string;
  cost?: string | null;
  weight?: string | null;
  description: string;
  imageUrl?: string | null;
}

export interface Character {
  id: string;
  name: string;
  classId: string;
  class: ClassEntry;
  subclassId?: string | null;
  subclass?: Subclass | null;
  raceId: string;
  race: Race;
  backgroundId: string;
  background: Background;
  maxLevel: number;
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
  abilityMethod: string;
  skillProficiencies: string[];
  levelChoices: unknown[];
  equipment: { itemSlug: string; quantity: number; equipped: boolean }[];
  knownSpellIds: string[];
  appearance?: string | null;
  backstory?: string | null;
  lastViewedLevel: number;
}
