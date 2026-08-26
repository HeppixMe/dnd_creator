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
      include: { class: true, subclass: true, race: true, background: true },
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
      include: { class: true, subclass: true, race: true, background: true },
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

// Duplicates a character as a fresh, independent record (own id, "reset"
// play-state) - useful for trying out a build variant without losing the
// original.
charactersRouter.post("/:id/clone", async (req: AuthedRequest, res, next) => {
  try {
    const original = await loadOwnedCharacter(req.params.id, req.userId!);
    const cloned = await prisma.character.create({
      data: {
        userId: req.userId!,
        name: `${original.name} (Kopie)`,
        classId: original.classId,
        subclassId: original.subclassId,
        raceId: original.raceId,
        backgroundId: original.backgroundId,
        strength: original.strength,
        dexterity: original.dexterity,
        constitution: original.constitution,
        intelligence: original.intelligence,
        wisdom: original.wisdom,
        charisma: original.charisma,
        abilityMethod: original.abilityMethod,
        skillProficiencies: original.skillProficiencies,
        levelChoices: original.levelChoices as object,
        equipment: original.equipment as object,
        knownSpellIds: original.knownSpellIds,
        appearance: original.appearance,
        backstory: original.backstory,
        maxLevel: original.maxLevel,
        lastViewedLevel: original.lastViewedLevel,
        tags: original.tags,
      },
      include: { class: true, subclass: true, race: true, background: true },
    });
    res.status(201).json(cloned);
  } catch (err) {
    next(err);
  }
});

// --- Tags & campaign assignment (organizing characters on the dashboard) ---
const organizeSchema = z.object({
  tags: z.array(z.string().max(30)).max(20).optional(),
  campaignId: z.string().uuid().nullable().optional(),
});

charactersRouter.patch("/:id/organize", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCharacter(req.params.id, req.userId!);
    const body = organizeSchema.parse(req.body);
    if (body.campaignId) {
      const campaign = await prisma.campaign.findUnique({ where: { id: body.campaignId } });
      if (!campaign || campaign.userId !== req.userId) {
        throw new HttpError(404, "Kampagne nicht gefunden.");
      }
    }
    const updated = await prisma.character.update({
      where: { id: req.params.id },
      data: body,
      include: { class: true, subclass: true, race: true, background: true },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// --- Avatar (small base64 image, stored inline - no file storage service
// is configured in this environment) ---
const avatarSchema = z.object({
  avatarDataUrl: z
    .string()
    .max(400_000) // ~300KB decoded, generous for a small portrait
    .regex(/^data:image\/(png|jpeg|webp);base64,/)
    .nullable(),
});

charactersRouter.patch("/:id/avatar", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCharacter(req.params.id, req.userId!);
    const body = avatarSchema.parse(req.body);
    const updated = await prisma.character.update({
      where: { id: req.params.id },
      data: { avatarDataUrl: body.avatarDataUrl },
      include: { class: true, subclass: true, race: true, background: true },
    });
    res.json(updated);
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

// --- Beutel (inventory) ---
// Replaces the full equipment list in one call; the frontend always sends
// the complete, current array back (simpler than diffing add/remove ops
// server-side, and the payload is small).
charactersRouter.put("/:id/inventory", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCharacter(req.params.id, req.userId!);
    const equipment = z.array(equipmentEntrySchema).max(500).parse(req.body.equipment);
    const updated = await prisma.character.update({
      where: { id: req.params.id },
      data: { equipment },
      include: { class: true, subclass: true, race: true, background: true },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// --- Spielbereich: Vitalwerte, Währung, Zustände, Zauberslots ---
const vitalsSchema = z.object({
  currentHitPoints: z.number().int().min(0).max(9999).nullable().optional(),
  temporaryHitPoints: z.number().int().min(0).max(9999).optional(),
  hitDiceRemaining: z.number().int().min(0).max(20).nullable().optional(),
  conditions: z.array(z.string().max(40)).max(20).optional(),
  currencyCp: z.number().int().min(0).max(1_000_000).optional(),
  currencySp: z.number().int().min(0).max(1_000_000).optional(),
  currencyEp: z.number().int().min(0).max(1_000_000).optional(),
  currencyGp: z.number().int().min(0).max(1_000_000).optional(),
  currencyPp: z.number().int().min(0).max(1_000_000).optional(),
  spellSlotsMax: z.record(z.string(), z.number().int().min(0).max(20)).optional(),
  spellSlotsUsed: z.record(z.string(), z.number().int().min(0).max(20)).optional(),
  concentratingOn: z.string().max(120).nullable().optional(),
});

charactersRouter.patch("/:id/vitals", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCharacter(req.params.id, req.userId!);
    const body = vitalsSchema.parse(req.body);
    const updated = await prisma.character.update({
      where: { id: req.params.id },
      data: body,
      include: { class: true, subclass: true, race: true, background: true },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// Long rest: full HP, half of max hit dice recovered (min 1), all spell
// slots reset, conditions cleared - standard 5e rest rules.
charactersRouter.post("/:id/rest/long", async (req: AuthedRequest, res, next) => {
  try {
    const character = await loadOwnedCharacter(req.params.id, req.userId!);
    const snapshot = deriveLevelSnapshot(character, character.class, character.lastViewedLevel);
    const maxHitDice = snapshot.level;
    const recovered = Math.max(1, Math.floor(maxHitDice / 2));
    const spellSlotsMax = (character.spellSlotsMax as Record<string, number>) ?? {};

    const updated = await prisma.character.update({
      where: { id: req.params.id },
      data: {
        currentHitPoints: snapshot.hitPoints,
        temporaryHitPoints: 0,
        hitDiceRemaining: Math.min(maxHitDice, (character.hitDiceRemaining ?? maxHitDice) + recovered),
        spellSlotsUsed: {},
        conditions: [],
      },
      include: { class: true, subclass: true, race: true, background: true },
    });
    res.json({ ...updated, spellSlotsMax });
  } catch (err) {
    next(err);
  }
});

// Short rest: spend hit dice to heal (each die = hitDie + CON mod, min 0),
// no automatic slot recovery (that's class-specific and out of scope here).
const shortRestSchema = z.object({ hitDiceToSpend: z.number().int().min(0).max(20) });

charactersRouter.post("/:id/rest/short", async (req: AuthedRequest, res, next) => {
  try {
    const character = await loadOwnedCharacter(req.params.id, req.userId!);
    const { hitDiceToSpend } = shortRestSchema.parse(req.body);
    const available = character.hitDiceRemaining ?? character.lastViewedLevel;
    const toSpend = Math.min(hitDiceToSpend, available);
    const conMod = Math.floor((character.constitution - 10) / 2);
    let healed = 0;
    for (let i = 0; i < toSpend; i++) {
      healed += Math.max(1, Math.ceil((character.class.hitDie + 1) / 2) + conMod);
    }
    const snapshot = deriveLevelSnapshot(character, character.class, character.lastViewedLevel);
    const newCurrent = Math.min(snapshot.hitPoints, (character.currentHitPoints ?? snapshot.hitPoints) + healed);

    const updated = await prisma.character.update({
      where: { id: req.params.id },
      data: {
        currentHitPoints: newCurrent,
        hitDiceRemaining: available - toSpend,
      },
      include: { class: true, subclass: true, race: true, background: true },
    });
    res.json({ ...updated, healed });
  } catch (err) {
    next(err);
  }
});

// --- Notizbuch ---
const noteSchema = z.object({ title: z.string().min(1).max(120), body: z.string().max(10_000) });

charactersRouter.get("/:id/notes", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCharacter(req.params.id, req.userId!);
    const notes = await prisma.note.findMany({
      where: { characterId: req.params.id },
      orderBy: { updatedAt: "desc" },
    });
    res.json(notes);
  } catch (err) {
    next(err);
  }
});

charactersRouter.post("/:id/notes", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCharacter(req.params.id, req.userId!);
    const body = noteSchema.parse(req.body);
    const note = await prisma.note.create({ data: { characterId: req.params.id, ...body } });
    res.status(201).json(note);
  } catch (err) {
    next(err);
  }
});

async function loadOwnedNote(characterId: string, noteId: string, userId: string) {
  await loadOwnedCharacter(characterId, userId);
  const note = await prisma.note.findUnique({ where: { id: noteId } });
  if (!note || note.characterId !== characterId) {
    throw new HttpError(404, "Notiz nicht gefunden.");
  }
  return note;
}

charactersRouter.put("/:id/notes/:noteId", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedNote(req.params.id, req.params.noteId, req.userId!);
    const body = noteSchema.parse(req.body);
    const note = await prisma.note.update({ where: { id: req.params.noteId }, data: body });
    res.json(note);
  } catch (err) {
    next(err);
  }
});

charactersRouter.delete("/:id/notes/:noteId", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedNote(req.params.id, req.params.noteId, req.userId!);
    await prisma.note.delete({ where: { id: req.params.noteId } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
