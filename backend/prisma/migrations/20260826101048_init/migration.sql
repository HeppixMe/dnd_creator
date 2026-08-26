-- CreateEnum
CREATE TYPE "ContentSource" AS ENUM ('SRD', 'HOMEBREW');

-- CreateEnum
CREATE TYPE "OAuthProvider" AS ENUM ('GOOGLE', 'APPLE');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "displayName" TEXT NOT NULL,
    "oauthProvider" "OAuthProvider",
    "oauthId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RefreshToken" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "event" TEXT NOT NULL,
    "ip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Character" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "subclassId" TEXT,
    "raceId" TEXT NOT NULL,
    "backgroundId" TEXT NOT NULL,
    "maxLevel" INTEGER NOT NULL DEFAULT 20,
    "strength" INTEGER NOT NULL DEFAULT 10,
    "dexterity" INTEGER NOT NULL DEFAULT 10,
    "constitution" INTEGER NOT NULL DEFAULT 10,
    "intelligence" INTEGER NOT NULL DEFAULT 10,
    "wisdom" INTEGER NOT NULL DEFAULT 10,
    "charisma" INTEGER NOT NULL DEFAULT 10,
    "abilityMethod" TEXT NOT NULL DEFAULT 'standardArray',
    "skillProficiencies" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "levelChoices" JSONB NOT NULL DEFAULT '[]',
    "equipment" JSONB NOT NULL DEFAULT '[]',
    "knownSpellIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "appearance" TEXT,
    "backstory" TEXT,
    "lastViewedLevel" INTEGER NOT NULL DEFAULT 20,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Character_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Race" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "source" "ContentSource" NOT NULL DEFAULT 'SRD',
    "isHomebrew" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT NOT NULL,
    "abilityBonuses" JSONB NOT NULL DEFAULT '{}',
    "speed" INTEGER NOT NULL DEFAULT 30,
    "size" TEXT NOT NULL DEFAULT 'Medium',
    "traits" JSONB NOT NULL DEFAULT '[]',
    "imageUrl" TEXT,
    "attribution" TEXT,

    CONSTRAINT "Race_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Class" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "source" "ContentSource" NOT NULL DEFAULT 'SRD',
    "isHomebrew" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT NOT NULL,
    "hitDie" INTEGER NOT NULL DEFAULT 8,
    "primaryAbility" TEXT NOT NULL,
    "savingThrowProficiencies" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "spellcasting" BOOLEAN NOT NULL DEFAULT false,
    "spellcastingAbility" TEXT,
    "featuresByLevel" JSONB NOT NULL DEFAULT '{}',
    "imageUrl" TEXT,
    "attribution" TEXT,

    CONSTRAINT "Class_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subclass" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "source" "ContentSource" NOT NULL DEFAULT 'SRD',
    "isHomebrew" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT NOT NULL,
    "featuresByLevel" JSONB NOT NULL DEFAULT '{}',
    "imageUrl" TEXT,
    "attribution" TEXT,

    CONSTRAINT "Subclass_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Background" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "source" "ContentSource" NOT NULL DEFAULT 'SRD',
    "isHomebrew" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT NOT NULL,
    "skillProficiencies" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "equipment" JSONB NOT NULL DEFAULT '[]',
    "feature" TEXT NOT NULL,
    "imageUrl" TEXT,
    "attribution" TEXT,

    CONSTRAINT "Background_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Spell" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "source" "ContentSource" NOT NULL DEFAULT 'SRD',
    "isHomebrew" BOOLEAN NOT NULL DEFAULT false,
    "level" INTEGER NOT NULL,
    "school" TEXT NOT NULL,
    "castingTime" TEXT NOT NULL,
    "range" TEXT NOT NULL,
    "components" TEXT NOT NULL,
    "duration" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "classes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "imageUrl" TEXT,
    "attribution" TEXT,

    CONSTRAINT "Spell_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Item" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "source" "ContentSource" NOT NULL DEFAULT 'SRD',
    "isHomebrew" BOOLEAN NOT NULL DEFAULT false,
    "category" TEXT NOT NULL,
    "rarity" TEXT NOT NULL DEFAULT 'common',
    "cost" TEXT,
    "weight" TEXT,
    "description" TEXT NOT NULL,
    "stats" JSONB NOT NULL DEFAULT '{}',
    "imageUrl" TEXT,
    "attribution" TEXT,

    CONSTRAINT "Item_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_oauthProvider_oauthId_key" ON "User"("oauthProvider", "oauthId");

-- CreateIndex
CREATE UNIQUE INDEX "RefreshToken_tokenHash_key" ON "RefreshToken"("tokenHash");

-- CreateIndex
CREATE INDEX "RefreshToken_userId_idx" ON "RefreshToken"("userId");

-- CreateIndex
CREATE INDEX "AuditLog_userId_idx" ON "AuditLog"("userId");

-- CreateIndex
CREATE INDEX "Character_userId_idx" ON "Character"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Race_slug_key" ON "Race"("slug");

-- CreateIndex
CREATE INDEX "Race_isHomebrew_idx" ON "Race"("isHomebrew");

-- CreateIndex
CREATE UNIQUE INDEX "Class_slug_key" ON "Class"("slug");

-- CreateIndex
CREATE INDEX "Class_isHomebrew_idx" ON "Class"("isHomebrew");

-- CreateIndex
CREATE UNIQUE INDEX "Subclass_slug_key" ON "Subclass"("slug");

-- CreateIndex
CREATE INDEX "Subclass_classId_idx" ON "Subclass"("classId");

-- CreateIndex
CREATE INDEX "Subclass_isHomebrew_idx" ON "Subclass"("isHomebrew");

-- CreateIndex
CREATE UNIQUE INDEX "Background_slug_key" ON "Background"("slug");

-- CreateIndex
CREATE INDEX "Background_isHomebrew_idx" ON "Background"("isHomebrew");

-- CreateIndex
CREATE UNIQUE INDEX "Spell_slug_key" ON "Spell"("slug");

-- CreateIndex
CREATE INDEX "Spell_isHomebrew_idx" ON "Spell"("isHomebrew");

-- CreateIndex
CREATE INDEX "Spell_level_idx" ON "Spell"("level");

-- CreateIndex
CREATE UNIQUE INDEX "Item_slug_key" ON "Item"("slug");

-- CreateIndex
CREATE INDEX "Item_isHomebrew_idx" ON "Item"("isHomebrew");

-- CreateIndex
CREATE INDEX "Item_category_idx" ON "Item"("category");

-- AddForeignKey
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Character" ADD CONSTRAINT "Character_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Character" ADD CONSTRAINT "Character_classId_fkey" FOREIGN KEY ("classId") REFERENCES "Class"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Character" ADD CONSTRAINT "Character_subclassId_fkey" FOREIGN KEY ("subclassId") REFERENCES "Subclass"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Character" ADD CONSTRAINT "Character_raceId_fkey" FOREIGN KEY ("raceId") REFERENCES "Race"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Character" ADD CONSTRAINT "Character_backgroundId_fkey" FOREIGN KEY ("backgroundId") REFERENCES "Background"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subclass" ADD CONSTRAINT "Subclass_classId_fkey" FOREIGN KEY ("classId") REFERENCES "Class"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
