import { describe, expect, it } from "vitest";
import { filterCompendiumItems } from "./useHomebrewFilter";

const items = [
  { name: "Mensch", isHomebrew: false },
  { name: "Kobold (Homebrew)", isHomebrew: true },
  { name: "Hochelf", isHomebrew: false },
];

describe("filterCompendiumItems", () => {
  it("keeps only official entries when showHomebrew is false", () => {
    const result = filterCompendiumItems(items, false, "");
    expect(result).toHaveLength(2);
    expect(result.every((r) => !r.isHomebrew)).toBe(true);
  });

  it("keeps everything when showHomebrew is true", () => {
    const result = filterCompendiumItems(items, true, "");
    expect(result).toHaveLength(3);
  });

  it("filters by case-insensitive name search", () => {
    const result = filterCompendiumItems(items, true, "hoch");
    expect(result).toEqual([{ name: "Hochelf", isHomebrew: false }]);
  });

  it("combines the homebrew toggle and search filter", () => {
    const result = filterCompendiumItems(items, false, "kobold");
    expect(result).toHaveLength(0);
  });

  it("handles an undefined item list", () => {
    expect(filterCompendiumItems(undefined, true, "")).toEqual([]);
  });
});
