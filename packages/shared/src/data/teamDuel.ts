import { BIOME_ICONS, BIOME_SHORT_LABELS, TEAM_IDS, type TeamId } from '../types.js';
import { getAnimalDef } from './animals/index.js';

export const TEAM_DUEL_MIN_ACTIVE_RIDING = 4;
export const TEAM_DUEL_PAIR_BONUS = 300;
export const TEAM_DUEL_ALLY_CASH_REWARD = 200;
export const TEAM_DUEL_ALLY_ATK_BONUS = 100;
export const BALANCE_DUEL_CASH_REWARD = 300;
export const BALANCE_DUEL_ATK_BONUS = 100;
export const TEAM_MODE_DEFAULT_WIN_ANIMALS = 16;

// 组队增强包与悬赏通缉平衡常量
export const TEAM_ALLY_TRAIN_COST = 150;
export const TEAM_ALLY_TRAIN_ATK_BONUS = 100;
export const TEAM_ALLY_SUPPLY_CASH = 80;
export const TEAM_GHOST_ATK_BOOST = 120;
export const TEAM_GHOST_CASH_GRANT = 150;
export const TEAM_GHOST_TOLL_DISCOUNT_RATE = 0.25;
export const TEAM_REVIVE_COST = 1500;
export const TEAM_SHARED_WALLET_REVIVE_COST = 1000;
export const TEAM_REVIVE_START_CASH = 800;
export const TEAM_REVIVE_MAX_PER_PLAYER = 1;

export const BOUNTY_MIN_LEAD_FFA = 3;
export const BOUNTY_MIN_ANIMALS_FFA = 4;
export const BOUNTY_BASE_FFA = 200;
export const BOUNTY_STEP = 100;
export const BOUNTY_CAP_FFA = 800;

export const BOUNTY_MIN_LEAD_TEAM = 4;
export const BOUNTY_MIN_ANIMALS_TEAM = 6;
export const BOUNTY_BASE_TEAM = 300;
export const BOUNTY_CAP_TEAM = 1000;
export const BOUNTY_COOLDOWN_ROUNDS = 3;
export const BOUNTY_TOLL_THRESHOLD = 800;
export const BOUNTY_LIGHT_CLAIM_RATIO = 0.4;
export const BOUNTY_MIN_REMAINING = 100;

/** 根据总人数返回所需队伍数量（4人->2队，6人->3队，8人->4队） */
export function getRequiredTeamCount(playerCount: number): number {
  if (playerCount <= 4) return 2;
  if (playerCount <= 6) return 3;
  return 4;
}

/** 按人数获取活跃队伍 ID 列表 */
export function getActiveTeamIds(playerCount: number): TeamId[] {
  return TEAM_IDS.slice(0, getRequiredTeamCount(playerCount));
}

/** 校验固定 2v2 分队是否有效：总人数必须为 4/6/8，且每个用到的队伍恰有 2 人 */
export function validateFixed2v2Roster(
  slots: Array<{ teamId?: TeamId }>
): { ok: true; teamCount: number } | { ok: false; reason: string } {
  const n = slots.length;
  if (n < 4 || n > 8 || n % 2 !== 0) {
    return {
      ok: false,
      reason: `固定组队 2v2 需要 4 / 6 / 8 名玩家（当前 ${n} 人，可先添加或移除玩家凑成偶数）`,
    };
  }
  const requiredTeams = getRequiredTeamCount(n);
  const allowedSet = new Set<TeamId>(TEAM_IDS.slice(0, requiredTeams));
  const counts = new Map<TeamId, number>();
  for (const tid of allowedSet) counts.set(tid, 0);

  for (const s of slots) {
    if (!s.teamId || !allowedSet.has(s.teamId)) {
      return {
        ok: false,
        reason: '存在未分配或超出当前人数队伍数量的玩家，请先完成分队或点击「随机分队」',
      };
    }
    counts.set(s.teamId, (counts.get(s.teamId) ?? 0) + 1);
  }

  for (const [tid, c] of counts.entries()) {
    if (c !== 2) {
      return {
        ok: false,
        reason: `每支队伍需恰好 2 名玩家（当前 ${tid} 队有 ${c} 人），请调整分队或点击「随机分队」`,
      };
    }
  }
  return { ok: true, teamCount: requiredTeams };
}

/** 计算给定位置 idx 的默认平衡队伍（如 4人：蓝红蓝红；6人：蓝红黄蓝红黄） */
export function getDefaultBalancedTeamId(index: number, totalCount: number): TeamId {
  const teamCount = getRequiredTeamCount(Math.max(4, totalCount));
  return TEAM_IDS[index % teamCount];
}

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
