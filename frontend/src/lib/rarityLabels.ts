const RARITY_LABEL_DE: Record<string, string> = {
  common: "Gewöhnlich",
  uncommon: "Ungewöhnlich",
  rare: "Selten",
  "very rare": "Sehr selten",
  legendary: "Legendär",
  artifact: "Artefakt",
  varies: "Variiert",
};

export function rarityLabel(rarity: string): string {
  return RARITY_LABEL_DE[rarity] ?? rarity;
}
