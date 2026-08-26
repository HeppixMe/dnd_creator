-- CreateEnum
CREATE TYPE "CampaignNodeType" AS ENUM ('STORY', 'ENCOUNTER', 'LEVEL_UP', 'ITEM_DROP', 'NOTE');

-- AlterTable
ALTER TABLE "Character" ADD COLUMN     "conditions" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "currencyCp" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "currencyEp" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "currencyGp" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "currencyPp" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "currencySp" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "currentHitPoints" INTEGER,
ADD COLUMN     "hitDiceRemaining" INTEGER,
ADD COLUMN     "spellSlotsMax" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "spellSlotsUsed" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "temporaryHitPoints" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "Note" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Note_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Monster" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "source" "ContentSource" NOT NULL DEFAULT 'SRD',
    "isHomebrew" BOOLEAN NOT NULL DEFAULT false,
    "size" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "alignment" TEXT NOT NULL,
    "armorClass" INTEGER NOT NULL,
    "armorClassDetail" TEXT,
    "hitPoints" INTEGER NOT NULL,
    "hitDice" TEXT NOT NULL,
    "speed" TEXT NOT NULL,
    "strength" INTEGER NOT NULL,
    "dexterity" INTEGER NOT NULL,
    "constitution" INTEGER NOT NULL,
    "intelligence" INTEGER NOT NULL,
    "wisdom" INTEGER NOT NULL,
    "charisma" INTEGER NOT NULL,
    "savingThrows" JSONB NOT NULL DEFAULT '{}',
    "skills" JSONB NOT NULL DEFAULT '{}',
    "damageVulnerabilities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "damageResistances" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "damageImmunities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "conditionImmunities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "senses" TEXT NOT NULL,
    "languages" TEXT NOT NULL,
    "challengeRating" TEXT NOT NULL,
    "xp" INTEGER NOT NULL,
    "specialAbilities" JSONB NOT NULL DEFAULT '[]',
    "actions" JSONB NOT NULL DEFAULT '[]',
    "legendaryActions" JSONB NOT NULL DEFAULT '[]',
    "imageUrl" TEXT,
    "attribution" TEXT,

    CONSTRAINT "Monster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Campaign" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignNode" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "type" "CampaignNodeType" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "positionX" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "positionY" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "monsterSlugs" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "itemSlug" TEXT,
    "levelTarget" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CampaignNode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignEdge" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "sourceNodeId" TEXT NOT NULL,
    "targetNodeId" TEXT NOT NULL,
    "label" TEXT,

    CONSTRAINT "CampaignEdge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignSession" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "sessionDate" TIMESTAMP(3) NOT NULL,
    "summary" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CampaignSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Note_characterId_idx" ON "Note"("characterId");

-- CreateIndex
CREATE UNIQUE INDEX "Monster_slug_key" ON "Monster"("slug");

-- CreateIndex
CREATE INDEX "Monster_isHomebrew_idx" ON "Monster"("isHomebrew");

-- CreateIndex
CREATE INDEX "Monster_challengeRating_idx" ON "Monster"("challengeRating");

-- CreateIndex
CREATE INDEX "Monster_type_idx" ON "Monster"("type");

-- CreateIndex
CREATE INDEX "Campaign_userId_idx" ON "Campaign"("userId");

-- CreateIndex
CREATE INDEX "CampaignNode_campaignId_idx" ON "CampaignNode"("campaignId");

-- CreateIndex
CREATE INDEX "CampaignEdge_campaignId_idx" ON "CampaignEdge"("campaignId");

-- CreateIndex
CREATE INDEX "CampaignSession_campaignId_idx" ON "CampaignSession"("campaignId");

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignNode" ADD CONSTRAINT "CampaignNode_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignEdge" ADD CONSTRAINT "CampaignEdge_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignEdge" ADD CONSTRAINT "CampaignEdge_sourceNodeId_fkey" FOREIGN KEY ("sourceNodeId") REFERENCES "CampaignNode"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignEdge" ADD CONSTRAINT "CampaignEdge_targetNodeId_fkey" FOREIGN KEY ("targetNodeId") REFERENCES "CampaignNode"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignSession" ADD CONSTRAINT "CampaignSession_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
