import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth, type AuthedRequest } from "../middleware/requireAuth.js";

export const favoritesRouter = Router();
favoritesRouter.use(requireAuth);

const CATEGORIES = ["race", "class", "background", "spell", "item", "monster"] as [string, ...string[]];

favoritesRouter.get("/", async (req: AuthedRequest, res, next) => {
  try {
    const favorites = await prisma.favorite.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: "desc" },
    });
    res.json(favorites);
  } catch (err) {
    next(err);
  }
});

const addSchema = z.object({
  category: z.enum(CATEGORIES),
  slug: z.string().min(1).max(120),
});

favoritesRouter.post("/", async (req: AuthedRequest, res, next) => {
  try {
    const body = addSchema.parse(req.body);
    const favorite = await prisma.favorite.upsert({
      where: { userId_category_slug: { userId: req.userId!, category: body.category, slug: body.slug } },
      update: {},
      create: { userId: req.userId!, category: body.category, slug: body.slug },
    });
    res.status(201).json(favorite);
  } catch (err) {
    next(err);
  }
});

favoritesRouter.delete("/:category/:slug", async (req: AuthedRequest, res, next) => {
  try {
    await prisma.favorite.deleteMany({
      where: { userId: req.userId, category: req.params.category, slug: req.params.slug },
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
