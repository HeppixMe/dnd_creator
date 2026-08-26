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
  spellcastingAbility?: string | null;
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

  currentHitPoints?: number | null;
  temporaryHitPoints: number;
  hitDiceRemaining?: number | null;
  conditions: string[];
  currencyCp: number;
  currencySp: number;
  currencyEp: number;
  currencyGp: number;
  currencyPp: number;
  spellSlotsMax: Record<string, number>;
  spellSlotsUsed: Record<string, number>;
  concentratingOn?: string | null;

  avatarDataUrl?: string | null;
  tags: string[];
  campaignId?: string | null;
}

export interface Note {
  id: string;
  characterId?: string | null;
  campaignId?: string | null;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface Favorite {
  id: string;
  userId: string;
  category: "race" | "class" | "background" | "spell" | "item" | "monster";
  slug: string;
  createdAt: string;
}

export interface EncounterTemplate {
  id: string;
  userId: string;
  name: string;
  partyLevels: number[];
  monsterSlugs: string[];
  createdAt: string;
}

export interface SharedCharacterLink {
  id: string;
  token: string;
  characterId: string;
  createdAt: string;
  revokedAt?: string | null;
}

export interface Monster {
  id: string;
  slug: string;
  name: string;
  isHomebrew: boolean;
  size: string;
  type: string;
  alignment: string;
  armorClass: number;
  armorClassDetail?: string | null;
  hitPoints: number;
  hitDice: string;
  speed: string;
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
  savingThrows: Record<string, number>;
  skills: Record<string, number>;
  damageVulnerabilities: string[];
  damageResistances: string[];
  damageImmunities: string[];
  conditionImmunities: string[];
  senses: string;
  languages: string;
  challengeRating: string;
  xp: number;
  specialAbilities: { name: string; description: string }[];
  actions: { name: string; description: string }[];
  legendaryActions: { name: string; description: string }[];
  imageUrl?: string | null;
}

export type CampaignNodeType = "STORY" | "ENCOUNTER" | "LEVEL_UP" | "ITEM_DROP" | "NOTE";

export interface CampaignNode {
  id: string;
  campaignId: string;
  type: CampaignNodeType;
  title: string;
  description?: string | null;
  positionX: number;
  positionY: number;
  monsterSlugs: string[];
  itemSlug?: string | null;
  levelTarget?: number | null;
  linkedNoteId?: string | null;
}

export interface CampaignEdge {
  id: string;
  campaignId: string;
  sourceNodeId: string;
  targetNodeId: string;
  label?: string | null;
}

export interface CampaignSession {
  id: string;
  campaignId: string;
  sessionDate: string;
  summary: string;
}

export interface Campaign {
  id: string;
  userId: string;
  name: string;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
  nodes?: CampaignNode[];
  edges?: CampaignEdge[];
  sessions?: CampaignSession[];
  notes?: Note[];
  _count?: { nodes: number; sessions: number; characters: number };
}
