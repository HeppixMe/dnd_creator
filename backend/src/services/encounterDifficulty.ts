// Standard 5e encounter-building math: XP thresholds per character level and
// the multi-monster XP multiplier. Widely reproduced game-balance numbers,
// not copyrighted prose - same tables used by many open encounter tools.
const XP_THRESHOLDS: Record<number, { easy: number; medium: number; hard: number; deadly: number }> = {
  1: { easy: 25, medium: 50, hard: 75, deadly: 100 },
  2: { easy: 50, medium: 100, hard: 150, deadly: 200 },
  3: { easy: 75, medium: 150, hard: 225, deadly: 400 },
  4: { easy: 125, medium: 250, hard: 375, deadly: 500 },
  5: { easy: 250, medium: 500, hard: 750, deadly: 1100 },
  6: { easy: 300, medium: 600, hard: 900, deadly: 1400 },
  7: { easy: 350, medium: 750, hard: 1100, deadly: 1700 },
  8: { easy: 450, medium: 900, hard: 1400, deadly: 2100 },
  9: { easy: 550, medium: 1100, hard: 1600, deadly: 2400 },
  10: { easy: 600, medium: 1200, hard: 1900, deadly: 2800 },
  11: { easy: 800, medium: 1600, hard: 2400, deadly: 3600 },
  12: { easy: 1000, medium: 2000, hard: 3000, deadly: 4500 },
  13: { easy: 1100, medium: 2200, hard: 3400, deadly: 5100 },
  14: { easy: 1250, medium: 2500, hard: 3800, deadly: 5700 },
  15: { easy: 1400, medium: 2800, hard: 4300, deadly: 6400 },
  16: { easy: 1600, medium: 3200, hard: 4800, deadly: 7200 },
  17: { easy: 2000, medium: 3900, hard: 5900, deadly: 8800 },
  18: { easy: 2100, medium: 4200, hard: 6300, deadly: 9500 },
  19: { easy: 2400, medium: 4900, hard: 7300, deadly: 10900 },
  20: { easy: 2800, medium: 5700, hard: 8500, deadly: 12700 },
};

function multiplierFor(monsterCount: number): number {
  if (monsterCount <= 1) return 1;
  if (monsterCount === 2) return 1.5;
  if (monsterCount <= 6) return 2;
  if (monsterCount <= 10) return 2.5;
  if (monsterCount <= 14) return 3;
  return 4;
}

export interface EncounterDifficultyResult {
  totalXp: number;
  adjustedXp: number;
  multiplier: number;
  partyThresholds: { easy: number; medium: number; hard: number; deadly: number };
  difficulty: "trivial" | "easy" | "medium" | "hard" | "deadly";
}

export function calculateEncounterDifficulty(partyLevels: number[], monsterXpValues: number[]): EncounterDifficultyResult {
  const partyThresholds = partyLevels.reduce(
    (acc, level) => {
      const t = XP_THRESHOLDS[Math.max(1, Math.min(20, level))];
      return { easy: acc.easy + t.easy, medium: acc.medium + t.medium, hard: acc.hard + t.hard, deadly: acc.deadly + t.deadly };
    },
    { easy: 0, medium: 0, hard: 0, deadly: 0 }
  );

  const totalXp = monsterXpValues.reduce((a, b) => a + b, 0);
  const multiplier = multiplierFor(monsterXpValues.length);
  const adjustedXp = Math.round(totalXp * multiplier);

  let difficulty: EncounterDifficultyResult["difficulty"] = "trivial";
  if (adjustedXp >= partyThresholds.deadly) difficulty = "deadly";
  else if (adjustedXp >= partyThresholds.hard) difficulty = "hard";
  else if (adjustedXp >= partyThresholds.medium) difficulty = "medium";
  else if (adjustedXp >= partyThresholds.easy) difficulty = "easy";

  return { totalXp, adjustedXp, multiplier, partyThresholds, difficulty };
}
