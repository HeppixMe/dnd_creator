import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth, type AuthedRequest } from "../middleware/requireAuth.js";
import { HttpError } from "../middleware/errorHandler.js";

export const campaignsRouter = Router();
campaignsRouter.use(requireAuth);

async function loadOwnedCampaign(id: string, userId: string) {
  const campaign = await prisma.campaign.findUnique({ where: { id } });
  if (!campaign || campaign.userId !== userId) {
    throw new HttpError(404, "Kampagne nicht gefunden.");
  }
  return campaign;
}

campaignsRouter.get("/", async (req: AuthedRequest, res, next) => {
  try {
    const campaigns = await prisma.campaign.findMany({
      where: { userId: req.userId },
      orderBy: { updatedAt: "desc" },
      include: { _count: { select: { nodes: true, sessions: true, characters: true } } },
    });
    res.json(campaigns);
  } catch (err) {
    next(err);
  }
});

const campaignWriteSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(2000).optional(),
});

campaignsRouter.post("/", async (req: AuthedRequest, res, next) => {
  try {
    const body = campaignWriteSchema.parse(req.body);
    const campaign = await prisma.campaign.create({ data: { userId: req.userId!, ...body } });
    res.status(201).json(campaign);
  } catch (err) {
    next(err);
  }
});

campaignsRouter.get("/:id", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCampaign(req.params.id, req.userId!);
    const campaign = await prisma.campaign.findUnique({
      where: { id: req.params.id },
      include: {
        nodes: true,
        edges: true,
        sessions: { orderBy: { sessionDate: "desc" } },
        notes: { orderBy: { updatedAt: "desc" } },
      },
    });
    res.json(campaign);
  } catch (err) {
    next(err);
  }
});

campaignsRouter.put("/:id", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCampaign(req.params.id, req.userId!);
    const body = campaignWriteSchema.parse(req.body);
    const campaign = await prisma.campaign.update({ where: { id: req.params.id }, data: body });
    res.json(campaign);
  } catch (err) {
    next(err);
  }
});

campaignsRouter.delete("/:id", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCampaign(req.params.id, req.userId!);
    await prisma.campaign.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// --- Flow-graph nodes & edges ---
const nodeWriteSchema = z.object({
  type: z.enum(["STORY", "ENCOUNTER", "LEVEL_UP", "ITEM_DROP", "NOTE"]),
  title: z.string().min(1).max(120),
  description: z.string().max(2000).optional(),
  positionX: z.number(),
  positionY: z.number(),
  monsterSlugs: z.array(z.string()).max(50).optional(),
  itemSlug: z.string().optional(),
  levelTarget: z.number().int().min(1).max(20).optional(),
  linkedNoteId: z.string().uuid().nullable().optional(),
});

campaignsRouter.post("/:id/nodes", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCampaign(req.params.id, req.userId!);
    const body = nodeWriteSchema.parse(req.body);
    const node = await prisma.campaignNode.create({ data: { campaignId: req.params.id, ...body } });
    res.status(201).json(node);
  } catch (err) {
    next(err);
  }
});

async function loadOwnedNode(campaignId: string, nodeId: string, userId: string) {
  await loadOwnedCampaign(campaignId, userId);
  const node = await prisma.campaignNode.findUnique({ where: { id: nodeId } });
  if (!node || node.campaignId !== campaignId) {
    throw new HttpError(404, "Knoten nicht gefunden.");
  }
  return node;
}

campaignsRouter.put("/:id/nodes/:nodeId", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedNode(req.params.id, req.params.nodeId, req.userId!);
    const body = nodeWriteSchema.partial().parse(req.body);
    const node = await prisma.campaignNode.update({ where: { id: req.params.nodeId }, data: body });
    res.json(node);
  } catch (err) {
    next(err);
  }
});

campaignsRouter.delete("/:id/nodes/:nodeId", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedNode(req.params.id, req.params.nodeId, req.userId!);
    await prisma.campaignNode.delete({ where: { id: req.params.nodeId } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

const edgeWriteSchema = z.object({
  sourceNodeId: z.string().uuid(),
  targetNodeId: z.string().uuid(),
  label: z.string().max(60).optional(),
});

campaignsRouter.post("/:id/edges", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCampaign(req.params.id, req.userId!);
    const body = edgeWriteSchema.parse(req.body);
    // Both endpoints must belong to this campaign - otherwise a user could
    // link nodes across campaigns (harmless but nonsensical data).
    await loadOwnedNode(req.params.id, body.sourceNodeId, req.userId!);
    await loadOwnedNode(req.params.id, body.targetNodeId, req.userId!);
    const edge = await prisma.campaignEdge.create({ data: { campaignId: req.params.id, ...body } });
    res.status(201).json(edge);
  } catch (err) {
    next(err);
  }
});

campaignsRouter.delete("/:id/edges/:edgeId", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCampaign(req.params.id, req.userId!);
    const edge = await prisma.campaignEdge.findUnique({ where: { id: req.params.edgeId } });
    if (!edge || edge.campaignId !== req.params.id) {
      throw new HttpError(404, "Verbindung nicht gefunden.");
    }
    await prisma.campaignEdge.delete({ where: { id: req.params.edgeId } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// --- Sitzungsprotokoll ---
const sessionWriteSchema = z.object({
  sessionDate: z.coerce.date(),
  summary: z.string().min(1).max(5000),
});

campaignsRouter.post("/:id/sessions", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCampaign(req.params.id, req.userId!);
    const body = sessionWriteSchema.parse(req.body);
    const session = await prisma.campaignSession.create({ data: { campaignId: req.params.id, ...body } });
    res.status(201).json(session);
  } catch (err) {
    next(err);
  }
});

campaignsRouter.delete("/:id/sessions/:sessionId", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCampaign(req.params.id, req.userId!);
    const session = await prisma.campaignSession.findUnique({ where: { id: req.params.sessionId } });
    if (!session || session.campaignId !== req.params.id) {
      throw new HttpError(404, "Sitzungseintrag nicht gefunden.");
    }
    await prisma.campaignSession.delete({ where: { id: req.params.sessionId } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// --- Campaign-scoped DM notes (separate from per-character notes; can be
// linked to a flow-graph node via CampaignNode.linkedNoteId) ---
const campaignNoteWriteSchema = z.object({
  title: z.string().min(1).max(120),
  body: z.string().min(1).max(20000),
});

campaignsRouter.post("/:id/notes", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCampaign(req.params.id, req.userId!);
    const body = campaignNoteWriteSchema.parse(req.body);
    const note = await prisma.note.create({ data: { campaignId: req.params.id, ...body } });
    res.status(201).json(note);
  } catch (err) {
    next(err);
  }
});

async function loadOwnedCampaignNote(campaignId: string, noteId: string, userId: string) {
  await loadOwnedCampaign(campaignId, userId);
  const note = await prisma.note.findUnique({ where: { id: noteId } });
  if (!note || note.campaignId !== campaignId) {
    throw new HttpError(404, "Notiz nicht gefunden.");
  }
  return note;
}

campaignsRouter.put("/:id/notes/:noteId", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCampaignNote(req.params.id, req.params.noteId, req.userId!);
    const body = campaignNoteWriteSchema.parse(req.body);
    const note = await prisma.note.update({ where: { id: req.params.noteId }, data: body });
    res.json(note);
  } catch (err) {
    next(err);
  }
});

campaignsRouter.delete("/:id/notes/:noteId", async (req: AuthedRequest, res, next) => {
  try {
    await loadOwnedCampaignNote(req.params.id, req.params.noteId, req.userId!);
    await prisma.note.delete({ where: { id: req.params.noteId } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
