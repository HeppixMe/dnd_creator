import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth, type AuthedRequest } from "../middleware/requireAuth.js";

export const accountRouter = Router();
accountRouter.use(requireAuth);

// Full account backup: every character (including play-state) and every
// campaign (flow graph + sessions + notes) owned by the user, as one JSON
// document the client can download and later re-import.
accountRouter.get("/export", async (req: AuthedRequest, res, next) => {
  try {
    const [characters, campaigns] = await Promise.all([
      prisma.character.findMany({
        where: { userId: req.userId },
        include: { class: true, subclass: true, race: true, background: true, notes: true },
      }),
      prisma.campaign.findMany({
        where: { userId: req.userId },
        include: { nodes: true, edges: true, sessions: true, notes: true },
      }),
    ]);
    res.setHeader("Content-Disposition", 'attachment; filename="dnd-creator-backup.json"');
    res.json({ exportedAt: new Date().toISOString(), version: 1, characters, campaigns });
  } catch (err) {
    next(err);
  }
});

// Re-creates characters and campaigns from a previously exported backup,
// under the importing user's account. IDs are regenerated (never reused
// across accounts); cross-references (character.campaignId, node/edge/note
// links) are remapped to the new IDs so the graph stays consistent.
const importSchema = z.object({
  characters: z.array(z.record(z.string(), z.unknown())).max(200),
  campaigns: z.array(z.record(z.string(), z.unknown())).max(50),
});

accountRouter.post("/import", async (req: AuthedRequest, res, next) => {
  try {
    const body = importSchema.parse(req.body);
    const userId = req.userId!;

    const campaignIdMap = new Map<string, string>();
    let importedCampaigns = 0;
    let importedCharacters = 0;

    for (const c of body.campaigns) {
      const campaign = await prisma.campaign.create({
        data: { userId, name: String(c.name ?? "Importierte Kampagne"), description: (c.description as string) ?? null },
      });
      campaignIdMap.set(String(c.id), campaign.id);
      importedCampaigns++;

      const nodeIdMap = new Map<string, string>();
      const noteIdMap = new Map<string, string>();

      for (const n of (c.notes as Record<string, unknown>[] | undefined) ?? []) {
        const note = await prisma.note.create({
          data: { campaignId: campaign.id, title: String(n.title ?? "Notiz"), body: String(n.body ?? "") },
        });
        noteIdMap.set(String(n.id), note.id);
      }
      for (const n of (c.nodes as Record<string, unknown>[] | undefined) ?? []) {
        const node = await prisma.campaignNode.create({
          data: {
            campaignId: campaign.id,
            type: n.type as never,
            title: String(n.title ?? "Knoten"),
            description: (n.description as string) ?? null,
            positionX: Number(n.positionX ?? 0),
            positionY: Number(n.positionY ?? 0),
            monsterSlugs: (n.monsterSlugs as string[]) ?? [],
            itemSlug: (n.itemSlug as string) ?? null,
            levelTarget: (n.levelTarget as number) ?? null,
            linkedNoteId: n.linkedNoteId ? (noteIdMap.get(String(n.linkedNoteId)) ?? null) : null,
          },
        });
        nodeIdMap.set(String(n.id), node.id);
      }
      for (const e of (c.edges as Record<string, unknown>[] | undefined) ?? []) {
        const sourceId = nodeIdMap.get(String(e.sourceNodeId));
        const targetId = nodeIdMap.get(String(e.targetNodeId));
        if (!sourceId || !targetId) continue;
        await prisma.campaignEdge.create({
          data: { campaignId: campaign.id, sourceNodeId: sourceId, targetNodeId: targetId, label: (e.label as string) ?? null },
        });
      }
      for (const s of (c.sessions as Record<string, unknown>[] | undefined) ?? []) {
        await prisma.campaignSession.create({
          data: { campaignId: campaign.id, sessionDate: new Date(String(s.sessionDate)), summary: String(s.summary ?? "") },
        });
      }
    }

    for (const ch of body.characters) {
      const oldCampaignId = ch.campaignId ? String(ch.campaignId) : null;
      const character = await prisma.character.create({
        data: {
          userId,
          name: String(ch.name ?? "Importierter Charakter"),
          classId: String(ch.classId),
          subclassId: (ch.subclassId as string) ?? null,
          raceId: String(ch.raceId),
          backgroundId: String(ch.backgroundId),
          strength: Number(ch.strength ?? 10),
          dexterity: Number(ch.dexterity ?? 10),
          constitution: Number(ch.constitution ?? 10),
          intelligence: Number(ch.intelligence ?? 10),
          wisdom: Number(ch.wisdom ?? 10),
          charisma: Number(ch.charisma ?? 10),
          abilityMethod: String(ch.abilityMethod ?? "standardArray"),
          skillProficiencies: (ch.skillProficiencies as string[]) ?? [],
          levelChoices: (ch.levelChoices as object) ?? [],
          equipment: (ch.equipment as object) ?? [],
          knownSpellIds: (ch.knownSpellIds as string[]) ?? [],
          appearance: (ch.appearance as string) ?? null,
          backstory: (ch.backstory as string) ?? null,
          maxLevel: Number(ch.maxLevel ?? 20),
          lastViewedLevel: Number(ch.lastViewedLevel ?? 20),
          tags: (ch.tags as string[]) ?? [],
          campaignId: oldCampaignId ? (campaignIdMap.get(oldCampaignId) ?? null) : null,
        },
      });
      for (const n of (ch.notes as Record<string, unknown>[] | undefined) ?? []) {
        await prisma.note.create({
          data: { characterId: character.id, title: String(n.title ?? "Notiz"), body: String(n.body ?? "") },
        });
      }
      importedCharacters++;
    }

    res.status(201).json({ importedCharacters, importedCampaigns });
  } catch (err) {
    next(err);
  }
});
