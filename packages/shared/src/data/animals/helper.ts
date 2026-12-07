import type { AnimalCategory, AnimalDef, AnimalTag, BiomeType, RarityType } from '../../types.js';

export type CompactAnimalTuple = [
  id: string,
  name: string,
  englishName: string,
  biome: BiomeType,
  rarity: RarityType,
  attack: number,
  tags: AnimalTag[],
  emoji: string,
  description: string
];

/**
 * 统一防御过路费计算：
 * - attack > 400 时：attack - 200（如 600->400，450->250）
 * - attack <= 400 且 > 50 时：Math.floor(attack / 2)（如 400->200，300->150，200->100，100->50）
 * - attack <= 50 时：0（如 50->0）
 */
export function calcDefense(attack: number): number {
  if (attack <= 50) return 0;
  if (attack <= 400) return Math.floor(attack / 2);
  return attack - 200;
}

export function buildAnimals(category: AnimalCategory, rows: CompactAnimalTuple[]): AnimalDef[] {
  return rows.map(([id, name, englishName, biome, rarity, attack, tags, emoji, description]) => ({
    id,
    name,
    englishName,
    category,
    biome,
    rarity,
    attack,
    defense: calcDefense(attack),
    tags,
    emoji,
    image: `/animals/${id}.png`,
    imageWebp: `/animals/${id}.webp`,
    description,
  }));
}
