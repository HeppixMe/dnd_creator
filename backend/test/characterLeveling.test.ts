import { describe, expect, it } from "vitest";
import { deriveLevelSnapshot } from "../src/services/characterLeveling.js";

const baseClass = {
  hitDie: 10,
  featuresByLevel: {
    "1": ["Kampfstil"],
    "5": ["Extra-Angriff"],
    "10": ["Meisterhafte Verteidigung"],
  },
};

const baseCharacter = {
  levelChoices: [
    { level: 1, type: "subclassFeature" as const, detail: "Champion gewählt" },
    { level: 8, type: "asi" as const, detail: "+2 Stärke" },
  ],
  equipment: [],
  knownSpellIds: ["fire-bolt", "shield"],
  constitution: 14,
  maxLevel: 20,
};

describe("deriveLevelSnapshot", () => {
  it("only includes features unlocked at or below the requested level", () => {
    const snapshot = deriveLevelSnapshot(baseCharacter, baseClass, 5);

    expect(snapshot.level).toBe(5);
    expect(snapshot.features).toContain("Kampfstil");
    expect(snapshot.features).toContain("Extra-Angriff");
    expect(snapshot.features).not.toContain("Meisterhafte Verteidigung");
  });

  it("excludes level-tagged choices made after the requested level", () => {
    const snapshot = deriveLevelSnapshot(baseCharacter, baseClass, 5);

    expect(snapshot.features).not.toContain("+2 Stärke");
  });

  it("includes higher-level choices once the requested level reaches them", () => {
    const snapshot = deriveLevelSnapshot(baseCharacter, baseClass, 10);

    expect(snapshot.features).toContain("Meisterhafte Verteidigung");
    expect(snapshot.features).toContain("+2 Stärke");
  });

  it("clamps the requested level to the character's max level", () => {
    const snapshot = deriveLevelSnapshot(baseCharacter, baseClass, 999);
    expect(snapshot.level).toBe(20);
  });

  it("computes proficiency bonus per the standard 5e progression", () => {
    expect(deriveLevelSnapshot(baseCharacter, baseClass, 1).proficiencyBonus).toBe(2);
    expect(deriveLevelSnapshot(baseCharacter, baseClass, 5).proficiencyBonus).toBe(3);
    expect(deriveLevelSnapshot(baseCharacter, baseClass, 17).proficiencyBonus).toBe(6);
  });
});
