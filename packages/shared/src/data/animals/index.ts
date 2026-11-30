import type { AnimalDef } from '../../types.js';
import { calcDefense } from './helper.js';
import { MAMMALS } from './mammals.js';
import { BIRDS } from './birds.js';
import { AQUATICS } from './aquatic.js';
import { REPTILES } from './reptiles.js';
import { INSECTS } from './insects.js';

export { calcDefense };

export const ANIMALS: AnimalDef[] = [
  ...MAMMALS,
  ...BIRDS,
  ...AQUATICS,
  ...REPTILES,
  ...INSECTS,
];

export const ANIMAL_MAP: Record<string, AnimalDef> = Object.fromEntries(
  ANIMALS.map((a) => [a.id, a])
);

export function getAnimalDef(animalId: string): AnimalDef {
  const found = ANIMAL_MAP[animalId];
  if (!found) {
    throw new Error(`Unknown animal id: ${animalId}`);
  }
  return found;
}
