import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

export const compendiumRouter = Router();

const listQuerySchema = z.object({
  includeHomebrew: z.enum(["true", "false"]).default("true"),
  search: z.string().max(100).optional(),
});

function homebrewFilter(includeHomebrew: string) {
  return includeHomebrew === "false" ? { isHomebrew: false } : {};
}

compendiumRouter.get("/races", async (req, res, next) => {
  try {
    const q = listQuerySchema.parse(req.query);
    const races = await prisma.race.findMany({
      where: {
        ...homebrewFilter(q.includeHomebrew),
        ...(q.search ? { name: { contains: q.search, mode: "insensitive" } } : {}),
      },
      orderBy: { name: "asc" },
    });
    res.json(races);
  } catch (err) {
    next(err);
  }
});

compendiumRouter.get("/classes", async (req, res, next) => {
  try {
    const q = listQuerySchema.parse(req.query);
    const classes = await prisma.class.findMany({
      where: {
        ...homebrewFilter(q.includeHomebrew),
        ...(q.search ? { name: { contains: q.search, mode: "insensitive" } } : {}),
      },
      include: { subclasses: true },
      orderBy: { name: "asc" },
    });
    res.json(classes);
  } catch (err) {
    next(err);
  }
});

compendiumRouter.get("/backgrounds", async (req, res, next) => {
  try {
    const q = listQuerySchema.parse(req.query);
    const backgrounds = await prisma.background.findMany({
      where: {
        ...homebrewFilter(q.includeHomebrew),
        ...(q.search ? { name: { contains: q.search, mode: "insensitive" } } : {}),
      },
      orderBy: { name: "asc" },
    });
    res.json(backgrounds);
  } catch (err) {
    next(err);
  }
});

const spellQuerySchema = listQuerySchema.extend({
  level: z.coerce.number().int().min(0).max(9).optional(),
  klass: z.string().optional(),
});

compendiumRouter.get("/spells", async (req, res, next) => {
  try {
    const q = spellQuerySchema.parse(req.query);
    const spells = await prisma.spell.findMany({
      where: {
        ...homebrewFilter(q.includeHomebrew),
        ...(q.search ? { name: { contains: q.search, mode: "insensitive" } } : {}),
        ...(q.level !== undefined ? { level: q.level } : {}),
        ...(q.klass ? { classes: { has: q.klass } } : {}),
      },
      orderBy: [{ level: "asc" }, { name: "asc" }],
    });
    res.json(spells);
  } catch (err) {
    next(err);
  }
});

const itemQuerySchema = listQuerySchema.extend({
  category: z.string().optional(),
});

compendiumRouter.get("/items", async (req, res, next) => {
  try {
    const q = itemQuerySchema.parse(req.query);
    const items = await prisma.item.findMany({
      where: {
        ...homebrewFilter(q.includeHomebrew),
        ...(q.search ? { name: { contains: q.search, mode: "insensitive" } } : {}),
        ...(q.category ? { category: q.category } : {}),
      },
      orderBy: { name: "asc" },
    });
    res.json(items);
  } catch (err) {
    next(err);
  }
});

const monsterQuerySchema = listQuerySchema.extend({
  challengeRating: z.string().optional(),
  type: z.string().optional(),
});

compendiumRouter.get("/monsters", async (req, res, next) => {
  try {
    const q = monsterQuerySchema.parse(req.query);
    const monsters = await prisma.monster.findMany({
      where: {
        ...homebrewFilter(q.includeHomebrew),
        ...(q.search ? { name: { contains: q.search, mode: "insensitive" } } : {}),
        ...(q.challengeRating ? { challengeRating: q.challengeRating } : {}),
        ...(q.type ? { type: q.type } : {}),
      },
      orderBy: { name: "asc" },
    });
    res.json(monsters);
  } catch (err) {
    next(err);
  }
});

compendiumRouter.get("/monsters/:slug", async (req, res, next) => {
  try {
    const monster = await prisma.monster.findUnique({ where: { slug: req.params.slug } });
    if (!monster) {
      res.status(404).json({ error: "Monster nicht gefunden." });
      return;
    }
    res.json(monster);
  } catch (err) {
    next(err);
  }
});
