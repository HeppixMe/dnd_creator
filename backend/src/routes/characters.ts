import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth, type AuthedRequest } from "../middleware/requireAuth.js";
import { HttpError } from "../middleware/errorHandler.js";
import { quickCreateCharacter } from "../services/quickCreate.js";
import { deriveLevelSnapshot } from "../services/characterLeveling.js";
import { renderCharacterPdf } from "../services/characterPdf.js";

export const charactersRouter = Router();
charactersRouter.use(requireAuth);

// Ensures the character belongs to the requesting user before any read or
// write - the single choke point that prevents IDOR across characters.
async function loadOwnedCharacter(id: string, userId: string) {
  const character = await prisma.character.findUnique({
    where: { id },
    include: { class: true, subclass: true, race: true, background: true },
  });
  if (!character || character.userId !== userId) {
    throw new HttpError(404, "Charakter nicht gefunden.");
  }
  return character;
}

charactersRouter.get("/", async (req: AuthedRequest, res, next) => {
  try {
    const characters = await prisma.character.findMany({
      where: { userId: req.userId },
      include: { class: true, race: true, background: true },
      orderBy: { updatedAt: "desc" },
    });
    res.json(characters);
  } catch (err) {
    next(err);
  }
});

charactersRouter.get("/:id", async (req: AuthedRequest, res, next) => {
  try {
    const character = await loadOwnedCharacter(req.params.id, req.userId!);
    res.json(character);
  } catch (err) {
    next(err);
  }
});

const quickCreateSchema = z.object({
  name: z.string().min(1).max(80),
  classId: z.string().uuid(),
  raceId: z.string().uuid(),
});

charactersRouter.post("/quick-create", async (req: AuthedRequest, res, next) => {
  try {
    const body = quickCreateSchema.parse(req.body);
    const character = await quickCreateCharacter(req.userId!, body.classId, body.raceId, body.name);
    res.status(201).json(character);
  } catch (err) {
    next(err);
  }
});

const abilityScoresSchema = z.object({
  strength: z.number().int().min(1).max(30),
  dexterity: z.number().int().min(1).max(30),
  constitution: z.number().int().min(1).max(30),
  intelligence: z.number().int().min(1).max(30),
  wisdom: z.number().int().min(1).max(30),
  charisma: z.number().int().min(1).max(30),
});

const levelChoiceSchema = z.object({
  level: z.number().int().min(1).max(20),
  type: z.enum(["asi", "feat", "subclassFeature", "spellLearned", "note"]),
  detail: z.string().max(500),
  spellSlug: z.string().optional(),
  featSlug: z.string().optional(),
});

const equipmentEntrySchema = z.object({
  itemSlug: z.string(),
  quantity: z.number().int().min(1).max(999),
  equipped: z.boolean(),
});

const characterWriteSchema = z.object({
  name: z.string().min(1).max(80),
  classId: z.string().uuid(),
  subclassId: z.string().uuid().nullable().optional(),
  raceId: z.string().uuid(),
  backgroundId: z.string().uuid(),
  abilityScores: abilityScoresSchema,
  abilityMethod: z.enum(["standardArray", "pointBuy", "rolled"]),
  skillProficiencies: z.array(z.string()).max(20),
  levelChoices: z.array(levelChoiceSchema).max(200),
  equipment: z.array(equipmentEntrySchema).max(200),
  knownSpellIds: z.array(z.string()).max(200),
  appearance: z.string().max(2000).optional(),
  backstory: z.string().max(5000).optional(),
});

charactersRouter.post("/", async (req: AuthedRequest, res, next) => {
  try {
    const body = characterWriteSchema.parse(req.body);
    const character = await prisma.character.create({
      data: {
        userId: req.userId!,
        name: body.name,
        classId: body.classId,
        subclassId: body.subclassId ?? undefined,
        raceId: body.raceId,
        backgroundId: body.backgroundId,
        ...body.abilityScores,
        abilityMethod: body.abilityMethod,
        skillProficiencies: body.skillProficiencies,
        levelChoices: body.levelChoices,
        equipment: body.equipment,
        knownSpellIds: body.knownSpellIds,
        appearance: body.appearance,
        backstory: body.backstory,
      },
    });
    res.status(201).json(character);
  } catch (err) {
    next(err);
  }
});

charactersRouter.put("/:id", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCharacter(req.params.id, req.userId!);
    const body = characterWriteSchema.parse(req.body);
    const updated = await prisma.character.update({
      where: { id: req.params.id },
      data: {
        name: body.name,
        classId: body.classId,
        subclassId: body.subclassId ?? null,
        raceId: body.raceId,
        backgroundId: body.backgroundId,
        ...body.abilityScores,
        abilityMethod: body.abilityMethod,
        skillProficiencies: body.skillProficiencies,
        levelChoices: body.levelChoices,
        equipment: body.equipment,
        knownSpellIds: body.knownSpellIds,
        appearance: body.appearance,
        backstory: body.backstory,
      },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

charactersRouter.delete("/:id", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCharacter(req.params.id, req.userId!);
    await prisma.character.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

const levelParamSchema = z.coerce.number().int().min(1).max(20);

charactersRouter.get("/:id/level/:level", async (req: AuthedRequest, res, next) => {
  try {
    const character = await loadOwnedCharacter(req.params.id, req.userId!);
    const level = levelParamSchema.parse(req.params.level);
    const snapshot = deriveLevelSnapshot(character, character.class, level);
    res.json({ character, snapshot });
  } catch (err) {
    next(err);
  }
});

charactersRouter.get("/:id/export/:level", async (req: AuthedRequest, res, next) => {
  try {
    const character = await loadOwnedCharacter(req.params.id, req.userId!);
    const level = levelParamSchema.parse(req.params.level);
    const format = req.query.format === "json" ? "json" : "pdf";
    const snapshot = deriveLevelSnapshot(character, character.class, level);

    if (format === "json") {
      res.setHeader("Content-Disposition", `attachment; filename="${character.name}-level-${level}.json"`);
      res.json({ character, snapshot });
      return;
    }

    const pdfBytes = await renderCharacterPdf(character, snapshot);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${character.name}-level-${level}.pdf"`);
    res.send(Buffer.from(pdfBytes));
  } catch (err) {
    next(err);
  }
});
