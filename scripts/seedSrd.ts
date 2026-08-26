import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import { races, classes, backgrounds, spells, items } from "./srdData.js";

const prisma = new PrismaClient();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

function readHomebrewJson<T>(file: string): T[] {
  const p = path.join(__dirname, "homebrewSeed", file);
  return JSON.parse(fs.readFileSync(p, "utf-8"));
}

async function seedRaces() {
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

async function main() {
  console.log("Seeding SRD + curated homebrew data...");
  await seedRaces();
  await seedBackgrounds();
  await seedSpells();
  await seedItems();
  await seedClasses();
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
