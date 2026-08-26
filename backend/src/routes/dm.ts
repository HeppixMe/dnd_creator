import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth, type AuthedRequest } from "../middleware/requireAuth.js";
import { calculateEncounterDifficulty } from "../services/encounterDifficulty.js";
import { generateNpcName, NPC_ANCESTRIES, type NpcAncestry } from "../services/npcNameGenerator.js";

export const dmRouter = Router();
dmRouter.use(requireAuth);

const difficultySchema = z.object({
  partyLevels: z.array(z.number().int().min(1).max(20)).min(1).max(12),
  monsterSlugs: z.array(z.string()).min(1).max(30),
});

dmRouter.post("/encounter-difficulty", async (req, res, next) => {
  try {
    const body = difficultySchema.parse(req.body);
    const monsters = await prisma.monster.findMany({ where: { slug: { in: body.monsterSlugs } } });
    const xpBySlug = new Map(monsters.map((m) => [m.slug, m.xp]));
    const monsterXpValues = body.monsterSlugs.map((slug) => xpBySlug.get(slug) ?? 0);
    const result = calculateEncounterDifficulty(body.partyLevels, monsterXpValues);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

const npcNameQuerySchema = z.object({
  ancestry: z.enum(NPC_ANCESTRIES as [NpcAncestry, ...NpcAncestry[]]).default("human"),
  count: z.coerce.number().int().min(1).max(20).default(1),
});

dmRouter.get("/random-npc-names", (req, res, next) => {
  try {
    const q = npcNameQuerySchema.parse(req.query);
    const names = Array.from({ length: q.count }, () => generateNpcName(q.ancestry));
    res.json({ names });
  } catch (err) {
    next(err);
  }
});

const randomLootQuerySchema = z.object({
  rarity: z.string().optional(),
  count: z.coerce.number().int().min(1).max(10).default(1),
});

dmRouter.get("/random-loot", async (req, res, next) => {
  try {
    const q = randomLootQuerySchema.parse(req.query);
    const pool = await prisma.item.findMany({ where: q.rarity ? { rarity: q.rarity } : {} });
    if (pool.length === 0) {
      res.json({ items: [] });
      return;
    }
    const items = Array.from({ length: q.count }, () => pool[Math.floor(Math.random() * pool.length)]);
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

const randomEncounterQuerySchema = z.object({
  challengeRating: z.string().optional(),
  type: z.string().optional(),
  count: z.coerce.number().int().min(1).max(10).default(1),
});

// --- Encounter templates: reusable monster groups for the builder ---

dmRouter.get("/encounter-templates", async (req: AuthedRequest, res, next) => {
  try {
    const templates = await prisma.encounterTemplate.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: "desc" },
    });
    res.json(templates);
  } catch (err) {
    next(err);
  }
});

const templateWriteSchema = z.object({
  name: z.string().min(1).max(80),
  partyLevels: z.array(z.number().int().min(1).max(20)).min(1).max(12),
  monsterSlugs: z.array(z.string()).min(1).max(30),
});

dmRouter.post("/encounter-templates", async (req: AuthedRequest, res, next) => {
  try {
    const body = templateWriteSchema.parse(req.body);
    const template = await prisma.encounterTemplate.create({ data: { ...body, userId: req.userId! } });
    res.status(201).json(template);
  } catch (err) {
    next(err);
  }
});

dmRouter.delete("/encounter-templates/:id", async (req: AuthedRequest, res, next) => {
  try {
    await prisma.encounterTemplate.deleteMany({ where: { id: req.params.id, userId: req.userId } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

dmRouter.get("/random-encounter", async (req, res, next) => {
  try {
    const q = randomEncounterQuerySchema.parse(req.query);
    const pool = await prisma.monster.findMany({
      where: {
        ...(q.challengeRating ? { challengeRating: q.challengeRating } : {}),
        ...(q.type ? { type: q.type } : {}),
      },
    });
    if (pool.length === 0) {
      res.json({ monsters: [] });
      return;
    }
    const monsters = Array.from({ length: q.count }, () => pool[Math.floor(Math.random() * pool.length)]);
    res.json({ monsters });
  } catch (err) {
    next(err);
  }
});
