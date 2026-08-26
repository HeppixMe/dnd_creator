import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import { races, classes, backgrounds } from "./srdData.js";

const prisma = new PrismaClient();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

function readJson<T>(...segments: string[]): T[] {
  const p = path.join(__dirname, ...segments);
  return JSON.parse(fs.readFileSync(p, "utf-8"));
}

function readHomebrewJson<T>(file: string): T[] {
  return readJson<T>("homebrewSeed", file);
}

// Generated from the freely-licensed 5e SRD (spell/item names, mechanics,
// and structure fetched from the open dnd5eapi.co SRD API; German name and
// description text translated by hand) - not authored inline like the
// smaller races/classes/backgrounds lists, since spells/items run into the
// hundreds. See srdSpellsGenerated.json / srdItemsGenerated.json.
interface SrdSpell {
  slug: string; name: string; level: number; school: string; castingTime: string;
  range: string; components: string; duration: string; description: string; classes: string[];
}
interface SrdItem {
  slug: string; name: string; category: string; rarity: string;
  cost: string; weight: string; description: string; stats: Record<string, unknown>;
}
interface SrdMonster {
  slug: string; name: string; size: string; type: string; alignment: string;
  armorClass: number; armorClassDetail: string | null; hitPoints: number; hitDice: string; speed: string;
  strength: number; dexterity: number; constitution: number; intelligence: number; wisdom: number; charisma: number;
  savingThrows: Record<string, number>; skills: Record<string, number>;
  damageVulnerabilities: string[]; damageResistances: string[]; damageImmunities: string[];
  conditionImmunities: string[]; senses: string; languages: string; challengeRating: string; xp: number;
  specialAbilities: { name: string; description: string }[];
  actions: { name: string; description: string }[];
  legendaryActions: { name: string; description: string }[];
}
const spells = readJson<SrdSpell>("srdSpellsGenerated.json");
const items = readJson<SrdItem>("srdItemsGenerated.json");
const monsters = readJson<SrdMonster>("srdMonstersGenerated.json");

async function seedRaces() {
  await prisma.race.deleteMany({ where: { source: "SRD", slug: { notIn: races.map((r) => r.slug) } } });
  for (const r of races) {
    await prisma.race.upsert({
      where: { slug: r.slug },
      update: { ...r, source: "SRD", isHomebrew: false },
      create: { ...r, source: "SRD", isHomebrew: false },
    });
  }
  for (const r of readHomebrewJson<typeof races[number] & { attribution: string }>("races.json")) {
    await prisma.race.upsert({
      where: { slug: r.slug },
      update: { ...r, source: "HOMEBREW", isHomebrew: true },
      create: { ...r, source: "HOMEBREW", isHomebrew: true },
    });
  }
}

async function seedBackgrounds() {
  await prisma.background.deleteMany({ where: { source: "SRD", slug: { notIn: backgrounds.map((b) => b.slug) } } });
  for (const b of backgrounds) {
    await prisma.background.upsert({
      where: { slug: b.slug },
      update: { ...b, source: "SRD", isHomebrew: false },
      create: { ...b, source: "SRD", isHomebrew: false },
    });
  }
  for (const b of readHomebrewJson<typeof backgrounds[number] & { attribution: string }>("backgrounds.json")) {
    await prisma.background.upsert({
      where: { slug: b.slug },
      update: { ...b, source: "HOMEBREW", isHomebrew: true },
      create: { ...b, source: "HOMEBREW", isHomebrew: true },
    });
  }
}

async function seedSpells() {
  // Upsert never removes rows that dropped out of the source data (e.g. the
  // hand-picked SRD subset that preceded the full generated list) - without
  // this, stale SRD spells would linger in the DB forever.
  await prisma.spell.deleteMany({ where: { source: "SRD", slug: { notIn: spells.map((s) => s.slug) } } });
  for (const s of spells) {
    await prisma.spell.upsert({
      where: { slug: s.slug },
      update: { ...s, source: "SRD", isHomebrew: false },
      create: { ...s, source: "SRD", isHomebrew: false },
    });
  }
  for (const s of readHomebrewJson<typeof spells[number] & { attribution: string }>("spells.json")) {
    await prisma.spell.upsert({
      where: { slug: s.slug },
      update: { ...s, source: "HOMEBREW", isHomebrew: true },
      create: { ...s, source: "HOMEBREW", isHomebrew: true },
    });
  }
}

async function seedItems() {
  await prisma.item.deleteMany({ where: { source: "SRD", slug: { notIn: items.map((i) => i.slug) } } });
  for (const i of items) {
    await prisma.item.upsert({
      where: { slug: i.slug },
      update: { ...i, source: "SRD", isHomebrew: false },
      create: { ...i, source: "SRD", isHomebrew: false },
    });
  }
  for (const i of readHomebrewJson<typeof items[number] & { attribution: string }>("items.json")) {
    await prisma.item.upsert({
      where: { slug: i.slug },
      update: { ...i, source: "HOMEBREW", isHomebrew: true },
      create: { ...i, source: "HOMEBREW", isHomebrew: true },
    });
  }
}

async function seedClasses() {
  for (const c of classes) {
    const { subclasses, ...classData } = c;
    const created = await prisma.class.upsert({
      where: { slug: c.slug },
      update: { ...classData, source: "SRD", isHomebrew: false },
      create: { ...classData, source: "SRD", isHomebrew: false },
    });
    for (const sc of subclasses) {
      await prisma.subclass.upsert({
        where: { slug: sc.slug },
        update: { ...sc, classId: created.id, source: "SRD", isHomebrew: false },
        create: { ...sc, classId: created.id, source: "SRD", isHomebrew: false },
      });
    }
  }

  type HomebrewClass = Omit<typeof classes[number], "subclasses"> & {
    attribution: string;
    subclasses: unknown[];
  };
  for (const c of readHomebrewJson<HomebrewClass>("classes.json")) {
    const { subclasses, ...classData } = c;
    await prisma.class.upsert({
      where: { slug: c.slug },
      update: { ...classData, source: "HOMEBREW", isHomebrew: true },
      create: { ...classData, source: "HOMEBREW", isHomebrew: true },
    });
  }
}

async function seedMonsters() {
  await prisma.monster.deleteMany({ where: { source: "SRD", slug: { notIn: monsters.map((m) => m.slug) } } });
  for (const m of monsters) {
    await prisma.monster.upsert({
      where: { slug: m.slug },
      update: { ...m, source: "SRD", isHomebrew: false },
      create: { ...m, source: "SRD", isHomebrew: false },
    });
  }
}

async function main() {
  console.log("Seeding SRD + curated homebrew data...");
  await seedRaces();
  await seedBackgrounds();
  await seedSpells();
  await seedItems();
  await seedClasses();
  await seedMonsters();
  console.log("Seed complete.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
