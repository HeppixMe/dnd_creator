import { describe, expect, it } from "vitest";
import { calculateEncounterDifficulty } from "../src/services/encounterDifficulty.js";

describe("calculateEncounterDifficulty", () => {
  it("rates a single weak monster against a level-1 party as trivial or easy", () => {
    const result = calculateEncounterDifficulty([1, 1, 1, 1], [10]);
    expect(result.difficulty).toBe("trivial");
  });

  it("applies the multi-monster XP multiplier", () => {
    const single = calculateEncounterDifficulty([5], [100]);
    const pair = calculateEncounterDifficulty([5], [100, 100]);
    expect(single.multiplier).toBe(1);
    expect(pair.multiplier).toBe(1.5);
    expect(pair.adjustedXp).toBe(300);
  });

  it("rates an overwhelming encounter as deadly", () => {
    const result = calculateEncounterDifficulty([1, 1, 1, 1], [500, 500, 500, 500]);
    expect(result.difficulty).toBe("deadly");
  });

  it("sums XP thresholds across the whole party", () => {
    const result = calculateEncounterDifficulty([3, 3, 3, 3], []);
    expect(result.partyThresholds.medium).toBe(600);
  });
});
