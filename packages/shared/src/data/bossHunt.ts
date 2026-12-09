import { TEAM_META, type GameConfig, type PlayerState, type TeamId, type TeamMeta } from '../types.js';

export const BOSS_HUNT_MIN_PLAYERS = 3;
export const BOSS_HUNT_MAX_PLAYERS = 6;
export const BOSS_HUNT_MIN_BOARD_ANIMALS = 60;
export const BOSS_HUNT_HAND_LIMIT = 4;

/** 魔王经过起点额外加成（+50%） */
export const BOSS_HUNT_PASS_START_MULTIPLIER = 1.5;
/** 魔王支付勇者过路费霸体减免比例（25%）与单次最高上限（900） */
export const BOSS_HUNT_TOLL_DISCOUNT_RATE = 0.25;
export const BOSS_HUNT_TOLL_CAP = 900;

/** 魔王霸体韧性护盾自动刷新间隔（大轮数） */
export const BOSS_HUNT_SHIELD_REFRESH_ROUNDS = 3;
/** 魔王破甲虚弱单次削弱攻击力 */
export const BOSS_HUNT_WEAKEN_PENALTY = 250;
/** 魔王受到【断魂暗箭】且仅剩本命兽王时的替代削弱与赔款 */
export const BOSS_HUNT_CULL_FALLBACK_WEAKEN = 200;
export const BOSS_HUNT_CULL_FALLBACK_CASH = 300;
/** 策略卡【劫富掠夺令】对魔王的掠夺封顶 */
export const BOSS_HUNT_CASH_RAID_CAP = 300;

/** 勇者破甲魔王时，每位参战勇者分摊的屠魔赏金基数与永久加攻 */
export const BOSS_HUNT_CRACK_BOUNTY_PER_ALLY = 350;
export const BOSS_HUNT_CRACK_ALLY_ATK_BONUS = 100;

/** 魔王主动 1v1 击溃独苗勇者时的重创罚金与本命兽王加攻 */
export const BOSS_HUNT_BOSS_HUNT_FINE = 250;
export const BOSS_HUNT_BOSS_HUNT_ATK_BONUS = 50;

/** 勇者蓝/黄星锁定魔王高阶动物（>=700）时的霸体破甲代偿赏金 */
export const BOSS_HUNT_STAR_HIGH_ANIMAL_THRESHOLD = 700;
export const BOSS_HUNT_STAR_COMPENSATION_CASH = 350;

/** 魔王拼点单骰倍率（D6 × 100） */
export const BOSS_HUNT_DICE_MULTIPLIER = 100;

/** 魔王开局随机随身兽王池（1140 ~ 1250 档位，避开非洲象与蓝鲸） */
export const BOSS_HUNT_MOUNT_POOL = [
  'm_lion',       // 狮子 1250
  'm_hippo',      // 河马 1220
  'm_rhino',      // 犀牛 1200
  'm_tiger',      // 老虎 1180
  'm_polar_bear', // 北极熊 1140
] as const;

export interface BossHuntScaleConfig {
  allianceCount: number;
  /** 魔王初始资金基础倍率 */
  bossCashMult: number;
  /** 勇者开启联合金库时，魔王初始资金额外补偿倍率 */
  bossSharedWalletBonusMult: number;
  /** 2v1 红星决斗时魔王固有威压加攻 */
  bossPressureAtk: number;
  /** 勇者联盟获胜所需动物总数 */
  allianceAnimalGoal: number;
  /** 勇者联盟合围夺冠前需至少破甲击败魔王的次数 */
  requiredBossCracks: number;
  /** 建议限时回合数 */
  recommendedMaxRounds: number;
}

export const BOSS_HUNT_SCALE_BY_ALLIANCE_COUNT: Record<number, BossHuntScaleConfig> = {
  2: {
    allianceCount: 2,
    bossCashMult: 1.6,
    bossSharedWalletBonusMult: 0.4,
    bossPressureAtk: 150,
    allianceAnimalGoal: 12,
    requiredBossCracks: 1,
    recommendedMaxRounds: 18,
  },
  3: {
    allianceCount: 3,
    bossCashMult: 2.0,
    bossSharedWalletBonusMult: 0.4,
    bossPressureAtk: 250,
    allianceAnimalGoal: 16,
    requiredBossCracks: 1,
    recommendedMaxRounds: 20,
  },
  4: {
    allianceCount: 4,
    bossCashMult: 2.3,
    bossSharedWalletBonusMult: 0.4,
    bossPressureAtk: 350,
    allianceAnimalGoal: 20,
    requiredBossCracks: 2,
    recommendedMaxRounds: 22,
  },
  5: {
    allianceCount: 5,
    bossCashMult: 2.6,
    bossSharedWalletBonusMult: 0.4,
    bossPressureAtk: 450,
    allianceAnimalGoal: 24,
    requiredBossCracks: 2,
    recommendedMaxRounds: 24,
  },
};

/** 根据勇者人数（2~5）返回对应的魔王围猎动态平衡配置 */
export function getBossHuntScaleConfig(allianceCount: number): BossHuntScaleConfig {
  const clamped = Math.max(2, Math.min(5, Math.round(allianceCount)));
  return BOSS_HUNT_SCALE_BY_ALLIANCE_COUNT[clamped] ?? BOSS_HUNT_SCALE_BY_ALLIANCE_COUNT[3];
}

/** 计算魔王实际开局初始资金（含勇者联合金库模式补偿） */
export function calcBossStartingCash(
  baseStartingCash: number,
  allianceCount: number,
  isSharedWallet: boolean
): number {
  const scale = getBossHuntScaleConfig(allianceCount);
  const mult = scale.bossCashMult + (isSharedWallet ? scale.bossSharedWalletBonusMult : 0);
  return Math.round(baseStartingCash * mult);
}

/** 判断玩家是否属于魔王阵营 */
export function isBossPlayer(player?: Pick<PlayerState, 'factionRole'> | null): boolean {
  return player?.factionRole === 'boss';
}

/** 判断玩家是否属于勇者联盟 */
export function isAlliancePlayer(player?: Pick<PlayerState, 'factionRole'> | null): boolean {
  return player?.factionRole === 'alliance';
}

/** 校验魔王围猎模式的房间玩家槽配置（3~6人，恰好 1 名魔王） */
export function validateBossHuntRoster(
  slots: Array<{ id: string; isBoss?: boolean }>
): { ok: true; bossSlotId: string; allianceCount: number } | { ok: false; reason: string } {
  const total = slots.length;
  if (total < BOSS_HUNT_MIN_PLAYERS || total > BOSS_HUNT_MAX_PLAYERS) {
    return {
      ok: false,
      reason: `魔王围猎需要 ${BOSS_HUNT_MIN_PLAYERS} ~ ${BOSS_HUNT_MAX_PLAYERS} 名玩家（当前 ${total} 人）`,
    };
  }
  const bossSlots = slots.filter((s) => Boolean(s.isBoss));
  if (bossSlots.length !== 1) {
    return {
      ok: false,
      reason:
        bossSlots.length === 0
          ? '请先指定 1 名玩家或 AI 担任「👑 大魔王」'
          : `魔王只能有 1 位（当前指定了 ${bossSlots.length} 位），请调整后开局`,
    };
  }
  return {
    ok: true,
    bossSlotId: bossSlots[0].id,
    allianceCount: total - 1,
  };
}

/** 获取魔王围猎下勇者联盟的队伍配色（默认 'blue'，统一处理实心底色与黄队深字高对比度） */
export function getBossAllianceTeamMeta(
  configOrColor?: Pick<GameConfig, 'bossAllianceTeamColor'> | TeamId | null
): TeamMeta & { solidTextColor: string } {
  const tid: TeamId =
    typeof configOrColor === 'string'
      ? configOrColor
      : (configOrColor?.bossAllianceTeamColor ?? 'blue');
  const meta = TEAM_META[tid] ?? TEAM_META.blue;
  return {
    ...meta,
    solidTextColor: meta.solidTextColor ?? (meta.id === 'yellow' ? '#422006' : '#FFFFFF'),
  };
}

/** 获取魔王围猎对局下的阵营展示标签（供日志与 UI 共用） */
export function getBossHuntFactionLabel(
  config?: Pick<GameConfig, 'teamMode'> | null,
  player?: Pick<PlayerState, 'factionRole'> | null
): string | null {
  if (config?.teamMode !== 'boss_hunt' || !player?.factionRole) return null;
  return player.factionRole === 'boss' ? '👑 魔王' : '🛡️ 勇者';
}
