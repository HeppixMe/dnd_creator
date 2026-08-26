import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { HttpError } from "../middleware/errorHandler.js";
import type { AbilityScores } from "@dnd/shared";

const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

// Best-guess default priority order for each primary ability; the
// remaining scores fill the rest of the array in a sensible order.
const ABILITY_PRIORITY: Record<string, (keyof AbilityScores)[]> = {
  strength: ["strength", "constitution", "dexterity", "wisdom", "charisma", "intelligence"],
  dexterity: ["dexterity", "constitution", "wisdom", "intelligence", "charisma", "strength"],
  constitution: ["constitution", "strength", "dexterity", "wisdom", "charisma", "intelligence"],
  intelligence: ["intelligence", "dexterity", "constitution", "wisdom", "charisma", "strength"],
  wisdom: ["wisdom", "dexterity", "constitution", "charisma", "intelligence", "strength"],
  charisma: ["charisma", "dexterity", "constitution", "wisdom", "intelligence", "strength"],
};

function buildAbilityScores(primaryAbility: string): AbilityScores {
  const order = ABILITY_PRIORITY[primaryAbility] ?? ABILITY_PRIORITY.strength;
  const scores: Partial<AbilityScores> = {};
  order.forEach((ability, i) => {
    scores[ability] = STANDARD_ARRAY[i];
  });
  return scores as AbilityScores;
}

// Given only a class + race, fills in every other choice with sensible
// defaults so the user gets a complete, playable, fully-editable character
// in one click.
export async function quickCreateCharacter(userId: string, classId: string, raceId: string, name: string) {
  const [klass, race, background] = await Promise.all([
    prisma.class.findUnique({ where: { id: classId }, include: { subclasses: true } }),
    prisma.race.findUnique({ where: { id: raceId } }),
    prisma.background.findFirst({ orderBy: { name: "asc" } }),
  ]);

  if (!klass) throw new HttpError(404, "Klasse nicht gefunden.");
  if (!race) throw new HttpError(404, "Volk nicht gefunden.");
  if (!background) throw new HttpError(500, "Keine Hintergründe in der Datenbank vorhanden.");

  const abilityScores = buildAbilityScores(klass.primaryAbility);
  const defaultSubclass = klass.subclasses[0];

  let knownSpellIds: string[] = [];
  if (klass.spellcasting) {
    const spells = await prisma.spell.findMany({
      where: { classes: { has: klass.slug }, level: { lte: 1 } },
      take: 4,
    });
    knownSpellIds = spells.map((s) => s.slug);
  }

  return prisma.character.create({
    data: {
      userId,
      name,
      classId: klass.id,
      subclassId: defaultSubclass?.id,
      raceId: race.id,
      backgroundId: background.id,
      ...abilityScores,
      abilityMethod: "standardArray",
      skillProficiencies: background.skillProficiencies.slice(0, 2),
      knownSpellIds,
      levelChoices: [],
      equipment: background.equipment as Prisma.InputJsonValue,
      lastViewedLevel: 20,
    },
  });
}
