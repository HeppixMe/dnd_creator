import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { Character, Class, Race, Background, Subclass } from "@prisma/client";
import type { CharacterLevelSnapshot } from "./characterLeveling.js";

type FullCharacter = Character & {
  class: Class;
  subclass: Subclass | null;
  race: Race;
  background: Background;
};

export async function renderCharacterPdf(character: FullCharacter, snapshot: CharacterLevelSnapshot): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([612, 792]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let y = 740;
  const left = 50;
  const lineHeight = 18;

  const drawLine = (text: string, options?: { bold?: boolean; size?: number }) => {
    page.drawText(text, {
      x: left,
      y,
      size: options?.size ?? 12,
      font: options?.bold ? bold : font,
      color: rgb(0.1, 0.1, 0.1),
    });
    y -= lineHeight;
  };

  drawLine(character.name, { bold: true, size: 22 });
  drawLine(`${character.race.name} - ${character.class.name}${character.subclass ? ` (${character.subclass.name})` : ""} - Stufe ${snapshot.level}`);
  drawLine(`Hintergrund: ${character.background.name}`);
  y -= 8;

  drawLine("Attributswerte", { bold: true, size: 14 });
  const abilities: [string, number][] = [
    ["Stärke", character.strength],
    ["Geschicklichkeit", character.dexterity],
    ["Konstitution", character.constitution],
    ["Intelligenz", character.intelligence],
    ["Weisheit", character.wisdom],
    ["Charisma", character.charisma],
  ];
  for (const [label, score] of abilities) {
    const mod = Math.floor((score - 10) / 2);
    drawLine(`${label}: ${score} (${mod >= 0 ? "+" : ""}${mod})`);
  }
  y -= 8;

  drawLine(`Übungsbonus: +${snapshot.proficiencyBonus}`);
  drawLine(`Trefferpunkte: ${snapshot.hitPoints}`);
  y -= 8;

  drawLine("Fähigkeiten & Merkmale", { bold: true, size: 14 });
  for (const feature of snapshot.features.slice(0, 20)) {
    drawLine(`- ${feature}`.slice(0, 95));
    if (y < 100) break;
  }

  if (snapshot.knownSpellSlugs.length > 0 && y > 100) {
    y -= 8;
    drawLine("Bekannte Zaubersprüche", { bold: true, size: 14 });
    for (const spell of snapshot.knownSpellSlugs.slice(0, 15)) {
      drawLine(`- ${spell}`);
      if (y < 60) break;
    }
  }

  return doc.save();
}
