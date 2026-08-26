import crypto from "node:crypto";
import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth, type AuthedRequest } from "../middleware/requireAuth.js";
import { HttpError } from "../middleware/errorHandler.js";
import { deriveLevelSnapshot } from "../services/characterLeveling.js";

export const sharesRouter = Router();

async function loadOwnedCharacter(id: string, userId: string) {
  const character = await prisma.character.findUnique({ where: { id } });
  if (!character || character.userId !== userId) {
    throw new HttpError(404, "Charakter nicht gefunden.");
  }
  return character;
}

// Create/replace this character's share link (auth required - only the
// owner can mint one).
sharesRouter.post("/characters/:id/share", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCharacter(req.params.id, req.userId!);
    await prisma.sharedCharacterLink.updateMany({
      where: { characterId: req.params.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    const token = crypto.randomBytes(24).toString("hex");
    const link = await prisma.sharedCharacterLink.create({
      data: { token, characterId: req.params.id },
    });
    res.status(201).json(link);
  } catch (err) {
    next(err);
  }
});

sharesRouter.get("/characters/:id/share", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCharacter(req.params.id, req.userId!);
    const link = await prisma.sharedCharacterLink.findFirst({
      where: { characterId: req.params.id, revokedAt: null },
      orderBy: { createdAt: "desc" },
    });
    res.json(link ?? null);
  } catch (err) {
    next(err);
  }
});

sharesRouter.delete("/characters/:id/share", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCharacter(req.params.id, req.userId!);
    await prisma.sharedCharacterLink.updateMany({
      where: { characterId: req.params.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// Public, unauthenticated read of a character sheet via its share token -
// this is the whole point of the feature, so intentionally not behind
// requireAuth. Only ever returns a level snapshot, never the live
// play-state (HP/currency/notes), so a shared link can't leak session data
// beyond the build itself.
sharesRouter.get("/shared/:token", async (req, res, next) => {
  try {
    const link = await prisma.sharedCharacterLink.findUnique({ where: { token: req.params.token } });
    if (!link || link.revokedAt) {
      throw new HttpError(404, "Link ungültig oder widerrufen.");
    }
    const character = await prisma.character.findUnique({
      where: { id: link.characterId },
      include: { class: true, subclass: true, race: true, background: true },
    });
    if (!character) {
      throw new HttpError(404, "Charakter nicht gefunden.");
    }
    const snapshot = deriveLevelSnapshot(character, character.class, character.lastViewedLevel);
    res.json({
      name: character.name,
      class: character.class,
      subclass: character.subclass,
      race: character.race,
      background: character.background,
      strength: character.strength,
      dexterity: character.dexterity,
      constitution: character.constitution,
      intelligence: character.intelligence,
      wisdom: character.wisdom,
      charisma: character.charisma,
      appearance: character.appearance,
      backstory: character.backstory,
      avatarDataUrl: character.avatarDataUrl,
      lastViewedLevel: character.lastViewedLevel,
      snapshot,
    });
  } catch (err) {
    next(err);
  }
});
