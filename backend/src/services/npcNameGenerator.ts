// Simple syllable-combination name generator - original wordlists, not
// drawn from any copyrighted source, loosely grouped by common fantasy
// "flavor" so results feel appropriate to a chosen ancestry.
const SYLLABLES: Record<string, { first: string[]; last: string[] }> = {
  human: {
    first: ["Al", "Ben", "Cor", "Da", "El", "Fen", "Gar", "Hal", "Io", "Jor", "Kel", "Lyr", "Mor", "Nia", "Os", "Per", "Quin", "Ro", "Syl", "Tam"],
    last: ["bright", "wood", "ford", "stone", "hart", "wick", "vale", "shaw", "field", "moor", "burn", "gate", "ley", "combe", "thorn"],
  },
  elf: {
    first: ["Ael", "Cael", "Dor", "Eä", "Fael", "Ith", "Lae", "Nym", "Ori", "Syl", "Thal", "Val", "Yl", "Zeph"],
    last: ["driel", "wyn", "iel", "aris", "endil", "ithas", "orin", "aelis", "ondra", "avaris"],
  },
  dwarf: {
    first: ["Bal", "Dur", "Grim", "Ka", "Mor", "Nor", "Or", "Thrain", "Ur", "Vor"],
    last: ["akin", "ingrad", "irsson", "adin", "unbar", "ondor", "iker", "aldur"],
  },
  orc: {
    first: ["Grak", "Kur", "Mog", "Nak", "Rog", "Thok", "Ugh", "Vor", "Zug"],
    last: ["nash", "dor", "grum", "shak", "tûr", "gob", "ruk"],
  },
};

export type NpcAncestry = keyof typeof SYLLABLES;

export function generateNpcName(ancestry: NpcAncestry = "human"): string {
  const pool = SYLLABLES[ancestry] ?? SYLLABLES.human;
  const first = pool.first[Math.floor(Math.random() * pool.first.length)];
  const last = pool.last[Math.floor(Math.random() * pool.last.length)];
  return `${first}${last}`;
}

export const NPC_ANCESTRIES = Object.keys(SYLLABLES) as NpcAncestry[];
