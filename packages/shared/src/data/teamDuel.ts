import {
  BIOME_ICONS,
  BIOME_SHORT_LABELS,
  ECOSYSTEM_SYNERGY_THRESHOLD,
  TEAM_IDS,
  TEAM_META,
  sanitizeTeamColors,
  type GameState,
  type PlayerState,
  type TeamId,
} from '../types.js';
import { getAnimalDef, getPlayerBiomeCounts } from './animals/index.js';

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

// 固定组队「羁绊能量槽 & 合体技」平衡常量
export const TEAM_BOND_MAX_ENERGY = 100;
export const TEAM_BOND_ROUND_GAIN_CAP = 60;
export const TEAM_BOND_COOLDOWN_ROUNDS = 1;

export const TEAM_BOND_GAIN_ALLY_TILE = 15;
export const TEAM_BOND_GAIN_ALLY_STATION_EXTRA = 5;
export const TEAM_BOND_GAIN_DUEL_JOIN = 10;
export const TEAM_BOND_GAIN_DUEL_WIN = 10;
export const TEAM_BOND_GAIN_DUEL_PAIR = 25;
export const TEAM_BOND_GAIN_ALLY_NULLIFY = 30;
export const TEAM_BOND_GAIN_ALLY_BAIL = 30;
export const TEAM_BOND_GAIN_WORD_COOP = 35;
export const TEAM_BOND_GAIN_WORD_SOLO = 15;
export const TEAM_BOND_GAIN_EMERGENCY_AID = 20;
export const TEAM_BOND_EMERGENCY_AID_MIN_AMOUNT = 200;
export const TEAM_BOND_GAIN_GHOST_SUPPORT = 10;
export const TEAM_BOND_GAIN_REVIVE = 40;
export const TEAM_BOND_GAIN_ROLE_ASSIST = 10;

// 新增高频充能途径：加速前中期节奏（3~5 轮即可稳定激活合体技）
export const TEAM_BOND_GAIN_ROUND_SYNC = 10;
export const TEAM_BOND_GAIN_ROUND_SOLO = 5;
export const TEAM_BOND_GAIN_BUY_ANIMAL = 8;
export const TEAM_BOND_GAIN_BUY_ECO_SYNERGY = 14;
export const TEAM_BOND_GAIN_PASS_START = 8;
export const TEAM_BOND_GAIN_LAND_START = 12;
export const TEAM_BOND_GAIN_STAR_GREEN = 10;
export const TEAM_BOND_GAIN_STAR_CLAIM = 8;
export const TEAM_BOND_GAIN_STAR_STEAL = 12;
export const TEAM_BOND_GAIN_STAR_BLACK = 8;
export const TEAM_BOND_GAIN_STRATEGY_CARD = 8;
export const TEAM_BOND_GAIN_CHANCE_WORD = 8;
export const TEAM_BOND_GAIN_CHANCE_SETTLE = 5;
export const TEAM_BOND_TOLL_VICTIM_MIN = 150;
export const TEAM_BOND_TOLL_VICTIM_HIGH_MIN = 400;
export const TEAM_BOND_GAIN_TOLL_VICTIM = 8;
export const TEAM_BOND_GAIN_TOLL_VICTIM_HIGH = 15;
export const TEAM_BOND_GAIN_UNDER_ATTACK = 8;

export const TEAM_BOND_ASSAULT_BONUS_2V2 = 200;
export const TEAM_BOND_ASSAULT_BONUS_1V1 = 120;
export const TEAM_BOND_ASSAULT_FAIL_REFUND = 35;
export const TEAM_BOND_AEGIS_EMPTY_REFUND = 30;

export const TEAM_BOND_DIVIDEND_BASE = 200;
export const TEAM_BOND_DIVIDEND_PER_ANIMAL = 50;
export const TEAM_BOND_DIVIDEND_PER_ECO_SET = 150;
export const TEAM_BOND_DIVIDEND_CAP = 1000;
export const TEAM_BOND_DIVIDEND_SOLO_RATE = 0.7;
export const TEAM_BOND_DIVIDEND_SOLO_MIN = 300;
export const TEAM_BOND_DIVIDEND_SOLO_CAP = 700;

/** 根据总人数返回所需队伍数量（4人->2队，6人->3队，8人->4队） */
export function getRequiredTeamCount(playerCount: number): number {
  if (playerCount <= 4) return 2;
  if (playerCount <= 6) return 3;
  return 4;
}

/** 按人数获取活跃队伍 ID 列表（支持房主自定义队伍颜色顺序） */
export function getActiveTeamIds(playerCount: number, teamColors?: TeamId[] | null): TeamId[] {
  const palette = sanitizeTeamColors(teamColors);
  return palette.slice(0, getRequiredTeamCount(playerCount));
}

/** 校验固定 2v2 分队是否有效：总人数必须为 4/6/8，且恰好分成 requiredTeams 支不同颜色的队伍，每队 2 人 */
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
  const validTeamSet = new Set<TeamId>(TEAM_IDS);
  const counts = new Map<TeamId, number>();

  for (const s of slots) {
    if (!s.teamId || !validTeamSet.has(s.teamId)) {
      return {
        ok: false,
        reason: '存在未分配或非法的队伍玩家，请先完成分队或点击「随机分队」',
      };
    }
    counts.set(s.teamId, (counts.get(s.teamId) ?? 0) + 1);
  }

  if (counts.size !== requiredTeams) {
    return {
      ok: false,
      reason: `当前 ${n} 人需组成 ${requiredTeams} 支队伍（目前有 ${counts.size} 支），请调整分队或点击「随机分队」`,
    };
  }

  for (const [tid, c] of counts.entries()) {
    if (c !== 2) {
      const teamLabel = TEAM_META[tid]?.shortName ?? `${tid}队`;
      return {
        ok: false,
        reason: `每支队伍需恰好 2 名玩家（当前${teamLabel}有 ${c} 人），请调整分队或点击「随机分队」`,
      };
    }
  }
  return { ok: true, teamCount: requiredTeams };
}

/** 计算给定位置 idx 的默认平衡队伍（如 4人：蓝红蓝红；6人：蓝红黄蓝红黄，支持自定义队色顺序） */
export function getDefaultBalancedTeamId(
  index: number,
  totalCount: number,
  teamColors?: TeamId[] | null
): TeamId {
  const activeTeams = getActiveTeamIds(Math.max(4, totalCount), teamColors);
  return activeTeams[index % activeTeams.length];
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

/** 判断指定队伍当前是否开启了合体技【绝对防线】护盾 */
export function isTeamAegisActive(
  state: Pick<GameState, 'config' | 'teamBondStates'>,
  teamId?: TeamId | null
): boolean {
  if (state.config.teamMode !== 'fixed_2v2' || !state.config.teamBondUltimate || !teamId) {
    return false;
  }
  return Boolean(state.teamBondStates?.[teamId]?.aegisActive);
}

export interface TeamBondDividendBreakdown {
  totalAmount: number;
  rawAmount: number;
  animalCount: number;
  ecoSetCount: number;
  aliveCount: number;
  isSoloAdjusted: boolean;
}

/**
 * 计算组队合体技【领地分红】精确到账金额（供服务端结算与前端预览共用）：
 * - 合并同队存活队员的所有动物（无论房间是否启用生态羁绊，均按同生态每 3 只计 1 套）
 * - 基础公式：min(1000, 200 + 50 * 动物数 + 150 * 生态套数)
 * - 独狼存活 1 人时按 70% 折算（保底 300、封顶 700）
 */
export function calcTeamBondDividend(
  teamId: TeamId,
  players: Array<Pick<PlayerState, 'teamId' | 'bankrupt' | 'animals'>>
): TeamBondDividendBreakdown {
  const aliveMembers = players.filter((p) => !p.bankrupt && p.teamId === teamId);
  const aliveCount = aliveMembers.length;
  const mergedAnimals = aliveMembers.flatMap((p) => p.animals);
  const animalCount = mergedAnimals.length;
  const biomeCounts = getPlayerBiomeCounts(mergedAnimals);
  const ecoSetCount = Object.values(biomeCounts).reduce(
    (sum, cnt) => sum + Math.floor(cnt / ECOSYSTEM_SYNERGY_THRESHOLD),
    0
  );
  const rawAmount =
    TEAM_BOND_DIVIDEND_BASE +
    TEAM_BOND_DIVIDEND_PER_ANIMAL * animalCount +
    TEAM_BOND_DIVIDEND_PER_ECO_SET * ecoSetCount;
  const cappedTeamAmount = Math.min(TEAM_BOND_DIVIDEND_CAP, rawAmount);
  if (aliveCount <= 1) {
    const soloAmount = Math.min(
      TEAM_BOND_DIVIDEND_SOLO_CAP,
      Math.max(TEAM_BOND_DIVIDEND_SOLO_MIN, Math.round(cappedTeamAmount * TEAM_BOND_DIVIDEND_SOLO_RATE))
    );
    return {
      totalAmount: aliveCount === 0 ? 0 : soloAmount,
      rawAmount,
      animalCount,
      ecoSetCount,
      aliveCount,
      isSoloAdjusted: true,
    };
  }
  return {
    totalAmount: cappedTeamAmount,
    rawAmount,
    animalCount,
    ecoSetCount,
    aliveCount,
    isSoloAdjusted: false,
  };
}

export interface TeamBondAssaultCandidate {
  teamId: TeamId;
  mountedCount: number;
  isAegisProtected: boolean;
  canTarget: boolean;
  format: '2v2' | '1v1';
  bonus: number;
  disabledReason?: string;
}

/**
 * 枚举【联合突袭】可选敌方队伍及其出战规格：
 * - 我方或敌方在场持坐骑人数任一 < 2 时按 1v1 残阵结算（+120），双方均 >= 2 时按 2v2 结算（+200）
 * - 处于【绝对防线】庇护中的敌队不可被锁定
 */
export function getTeamBondAssaultCandidates(
  state: Pick<GameState, 'config' | 'players' | 'teamBondStates'>,
  attackerTeamId: TeamId
): TeamBondAssaultCandidate[] {
  const isMountedActive = (p: PlayerState) =>
    !p.bankrupt && p.jailTurnsLeft === 0 && p.ridingAnimalId !== null;
  const myMountedCount = state.players.filter(
    (p) => p.teamId === attackerTeamId && isMountedActive(p)
  ).length;

  const enemyTeamIds: TeamId[] = [];
  for (const p of state.players) {
    if (p.teamId && p.teamId !== attackerTeamId && !enemyTeamIds.includes(p.teamId)) {
      enemyTeamIds.push(p.teamId);
    }
  }

  return enemyTeamIds
    .filter((tid) => state.players.some((p) => p.teamId === tid && !p.bankrupt))
    .map((tid) => {
      const mountedCount = state.players.filter(
        (p) => p.teamId === tid && isMountedActive(p)
      ).length;
      const isAegisProtected = isTeamAegisActive(state, tid);
      const format: '2v2' | '1v1' = myMountedCount >= 2 && mountedCount >= 2 ? '2v2' : '1v1';
      const bonus = format === '2v2' ? TEAM_BOND_ASSAULT_BONUS_2V2 : TEAM_BOND_ASSAULT_BONUS_1V1;
      let canTarget = true;
      let disabledReason: string | undefined;
      if (myMountedCount === 0) {
        canTarget = false;
        disabledReason = '我方当前无在场骑行动物';
      } else if (isAegisProtected) {
        canTarget = false;
        disabledReason = '🛡️ 绝对防线庇护中';
      } else if (mountedCount === 0) {
        canTarget = false;
        disabledReason = '敌队当前无在场坐骑';
      }
      return {
        teamId: tid,
        mountedCount,
        isAegisProtected,
        canTarget,
        format,
        bonus,
        disabledReason,
      };
    });
}
