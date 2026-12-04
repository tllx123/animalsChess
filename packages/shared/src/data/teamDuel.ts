import { BIOME_ICONS, BIOME_SHORT_LABELS } from '../types.js';
import { getAnimalDef } from './animals/index.js';

export const TEAM_DUEL_MIN_ACTIVE_RIDING = 4;
export const TEAM_DUEL_PAIR_BONUS = 300;
export const TEAM_DUEL_ALLY_CASH_REWARD = 200;
export const TEAM_DUEL_ALLY_ATK_BONUS = 100;
export const BALANCE_DUEL_CASH_REWARD = 300;
export const BALANCE_DUEL_ATK_BONUS = 100;

/**
 * 福祸相依契约奇数金额精确拆分：
 * - 收益（如 11 块）：拉人发起方拿大头 ceil（6），被指定方拿 floor（5）
 * - 赔付/过路费（如 11 块）：拉人发起方少出 floor（5），被指定方出 ceil（6）
 * 偶数时双方严格相等（如 100 -> 50/50），且两人总额始终严格等于原金额。
 */
export function splitFateBondGain(totalAmount: number, role: 'initiator' | 'partner'): number {
  const safe = Math.max(0, Math.round(totalAmount));
  return role === 'initiator' ? Math.ceil(safe / 2) : Math.floor(safe / 2);
}

export function splitFateBondPay(totalAmount: number, role: 'initiator' | 'partner'): number {
  const safe = Math.max(0, Math.round(totalAmount));
  return role === 'initiator' ? Math.floor(safe / 2) : Math.ceil(safe / 2);
}

export interface TeamSynergyResult {
  synergyBonus: number;
  synergyLabels: string[];
  /** 本方小老鼠对敌方非洲象造成的减半削弱总额 */
  enemyMousePenalty: number;
}

/**
 * 计算 2v2 双打中单方阵容的协同羁绊加攻与鼠象奇袭破防：
 * 1. 同生态共鸣：两兽生态相同 +150
 * 2. 标签连携（按优先级最高取 1 项）：fly/swim/climb +150，douShouQi/zodiac +120，carnivore/herbivore/giant +100
 * 3. 鼠象奇袭：若本方含小老鼠(m_mouse)且敌方含非洲象(m_elephant)，使敌方非洲象基础贡献战力减半
 */
export function evaluateTeamDuelSide(
  myAnimalId1: string,
  myAnimalId2: string,
  enemies: Array<{ animalId: string; basePower: number }> = []
): TeamSynergyResult {
  const d1 = getAnimalDef(myAnimalId1);
  const d2 = getAnimalDef(myAnimalId2);
  let synergyBonus = 0;
  const synergyLabels: string[] = [];

  if (d1.biome === d2.biome) {
    synergyBonus += 150;
    synergyLabels.push(`${BIOME_ICONS[d1.biome]} ${BIOME_SHORT_LABELS[d1.biome]}共鸣 +150`);
  }

  const tags2 = new Set(d2.tags);
  const sharedTagRules: Array<{ tag: (typeof d1.tags)[number]; bonus: number; label: string }> = [
    { tag: 'fly', bonus: 150, label: '🦅 制空连携 +150' },
    { tag: 'swim', bonus: 150, label: '🌊 潜流连携 +150' },
    { tag: 'climb', bonus: 150, label: '🐒 攀跃连携 +150' },
    { tag: 'douShouQi', bonus: 120, label: '⚔️ 斗兽合击 +120' },
    { tag: 'zodiac', bonus: 120, label: '🐉 生肖合鸣 +120' },
    { tag: 'carnivore', bonus: 100, label: '🥩 猛兽突击 +100' },
    { tag: 'herbivore', bonus: 100, label: '🌿 草食阵线 +100' },
    { tag: 'giant', bonus: 100, label: '🏔️ 巨兽威压 +100' },
  ];

  for (const rule of sharedTagRules) {
    if (d1.tags.includes(rule.tag) && tags2.has(rule.tag)) {
      synergyBonus += rule.bonus;
      synergyLabels.push(rule.label);
      break;
    }
  }

  let enemyMousePenalty = 0;
  const hasMouse = myAnimalId1 === 'm_mouse' || myAnimalId2 === 'm_mouse';
  if (hasMouse) {
    for (const enemy of enemies) {
      if (enemy.animalId === 'm_elephant') {
        enemyMousePenalty += Math.floor(enemy.basePower / 2);
      }
    }
  }

  return {
    synergyBonus,
    synergyLabels,
    enemyMousePenalty,
  };
}
