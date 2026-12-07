import {
  ECOSYSTEM_SYNERGY_MAX_EXTRA,
  ECOSYSTEM_SYNERGY_THRESHOLD,
  type AnimalDef,
  type BiomeType,
  type GameConfig,
  type OwnedAnimal,
  type PlayerState,
} from '../../types.js';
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

/** 统计玩家名下各生态地形拥有的动物数量 */
export function getPlayerBiomeCounts(animals: OwnedAnimal[]): Record<BiomeType, number> {
  const counts: Record<BiomeType, number> = {
    forest: 0,
    savanna: 0,
    ocean: 0,
    polar: 0,
    mountain: 0,
    wetland: 0,
  };
  for (const owned of animals) {
    const def = ANIMAL_MAP[owned.animalId];
    if (def) {
      counts[def.biome] += 1;
    }
  }
  return counts;
}

/**
 * 统计领地主人当前实际生效的各生态数量：
 * 固定组队模式下若启用了「共享生态套装羁绊」，则合并同队未破产队友的动物一起计数。
 */
export function getOwnerEffectiveBiomeCounts(
  owner: Pick<PlayerState, 'id' | 'teamId' | 'animals' | 'bankrupt'>,
  players: Array<Pick<PlayerState, 'id' | 'teamId' | 'animals' | 'bankrupt'>>,
  config?: Pick<GameConfig, 'teamMode' | 'teamSharedSynergy'>
): Record<BiomeType, number> {
  if (config?.teamMode === 'fixed_2v2' && config?.teamSharedSynergy && owner.teamId) {
    const merged: OwnedAnimal[] = [];
    for (const p of players) {
      if (!p.bankrupt && p.teamId === owner.teamId) {
        merged.push(...p.animals);
      }
    }
    return getPlayerBiomeCounts(merged);
  }
  return getPlayerBiomeCounts(owner.animals);
}

/** 计算单只动物因同生态 3 只套装带来的额外基础过路费（+20%，封顶 +200，跨标签不叠加） */
export function calcEcosystemExtraToll(
  baseDefense: number,
  ownerBiomeCount: number,
  enabled?: boolean
): number {
  if (!enabled || ownerBiomeCount < ECOSYSTEM_SYNERGY_THRESHOLD || baseDefense <= 0) {
    return 0;
  }
  return Math.min(ECOSYSTEM_SYNERGY_MAX_EXTRA, Math.round(baseDefense * 0.2));
}

/** 计算单只动物在当前房间规则、主人同生态持有数、临时领地暴击印、常驻天赋/职业增益及生态天气下的实际生效过路费 */
export function calcEffectiveAnimalToll(
  baseDefense: number,
  ownerBiomeCount: number,
  config?: Pick<GameConfig, 'ecosystemSynergy' | 'tollMultiplier'>,
  ownerTollBoostRate = 0,
  weatherAdjustToll = 0,
  passiveTollBoostRate = 0,
  passiveTollMaxExtra = 200
): {
  totalToll: number;
  synergyExtra: number;
  synergyActive: boolean;
  tollBoostExtra: number;
  tollBoostActive: boolean;
  /** 仅由临时策略卡暴击印带来的加价 */
  tempTollBoostExtra: number;
  /** 仅由地产中介/领地大亨等常驻被动带来的加价 */
  passiveTollExtra: number;
  weatherExtra: number;
} {
  const synergyBaseExtra = calcEcosystemExtraToll(
    baseDefense,
    ownerBiomeCount,
    config?.ecosystemSynergy
  );
  const mult = config?.tollMultiplier ?? 1;
  const boostFactor = 1 + Math.max(0, ownerTollBoostRate);
  const baseScaled = Math.max(0, Math.round((baseDefense + synergyBaseExtra) * mult));
  const synergyExtra = Math.round(synergyBaseExtra * mult);
  const tempScaled = Math.max(
    0,
    Math.round((baseDefense + synergyBaseExtra) * mult * boostFactor)
  );
  const tempTollBoostExtra = Math.max(0, tempScaled - baseScaled);
  const passiveExtra =
    passiveTollBoostRate > 0 && passiveTollMaxExtra > 0
      ? Math.min(passiveTollMaxExtra, Math.round(baseScaled * passiveTollBoostRate))
      : 0;
  const preWeatherToll = tempScaled + passiveExtra;
  const tollBoostExtra = Math.max(0, preWeatherToll - baseScaled);
  // 天气正加成直接加在末层且严格封顶 +150，不与倍率/暴击印连乘；负向减免不使总路费低于保底 10
  const cappedWeather =
    weatherAdjustToll > 0
      ? Math.min(150, weatherAdjustToll)
      : Math.round(weatherAdjustToll * mult);
  const totalToll =
    cappedWeather >= 0
      ? preWeatherToll + cappedWeather
      : Math.max(Math.min(10, baseDefense), preWeatherToll + cappedWeather);
  const weatherExtra = totalToll - preWeatherToll;
  return {
    totalToll,
    synergyExtra,
    synergyActive: synergyBaseExtra > 0,
    tollBoostExtra,
    tollBoostActive: tollBoostExtra > 0,
    tempTollBoostExtra,
    passiveTollExtra: passiveExtra,
    weatherExtra,
  };
}
