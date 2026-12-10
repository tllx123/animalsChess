// 共享核心领域模型、地图结构、动物图鉴与 Socket 协议定义

export type AnimalTag =
  | 'douShouQi'   // 斗兽棋成员
  | 'zodiac'      // 十二生肖
  | 'climb'       // 会爬树
  | 'swim'        // 会游水
  | 'fly'         // 会飞翔
  | 'carnivore'   // 肉食动物
  | 'herbivore'   // 草食动物
  | 'omnivore'    // 杂食动物
  | 'polar'       // 极地耐寒
  | 'desert'      // 沙漠耐旱
  | 'nocturnal'   // 夜行动物
  | 'venom'       // 有毒生物
  | 'giant'       // 巨型生物
  | 'fast'        // 疾速生物
  | 'endangered'; // 珍稀保护

export type AnimalCategory = 'mammal' | 'bird' | 'aquatic' | 'reptile' | 'insect';
export type BiomeType = 'forest' | 'savanna' | 'ocean' | 'polar' | 'mountain' | 'wetland';
export type RarityType = 'common' | 'rare' | 'epic' | 'legendary';

export interface AnimalDef {
  id: string;
  name: string;
  englishName: string;
  category: AnimalCategory;
  biome: BiomeType;
  rarity: RarityType;
  attack: number;   // 购买价格 & 战斗基础攻击力
  defense: number;  // 他人踩到时的过路费
  tags: AnimalTag[];
  emoji: string;
  image?: string;   // 专属 AI 绘本风透明头像路径
  imageWebp?: string; // 同头像的 WebP 版本（体积约为 PNG 的 1/5，用于 <picture> 首选源）
  description: string;
}

export interface OwnedAnimal {
  instanceId: string;
  animalId: string;
  tileId: string;       // 对应的地图格子 ID
  bonusAttack: number;  // 绿星叠加攻击力 (+200/次)
  acquiredRound: number;
  /** 魔王围猎模式下魔王的随身本命兽王标记（不可变卖、不可抢夺、免疫掉包与致死） */
  isBossCore?: boolean;
}

export type StarColor = 'red' | 'green' | 'blue' | 'yellow' | 'black';

export type TileType =
  | 'start'
  | 'animal'
  | 'chance'
  | 'star'
  | 'fork'
  | 'jail'       // 监狱所在格（普通路过为探监）
  | 'goto_jail'  // 入狱陷阱：踩到立马坐牢 3 回合
  | 'boost'      // 加速陷阱：强制前进 N 步
  | 'slip'       // 滑坡陷阱：强制后退 N 步
  | 'tax'        // 生态税收 / 意外宝箱格
  | 'loop_exit'  // 转盘出口：仅当刚好停在此格时才能脱离转盘出去
  | 'cross_blank'// 十字起点无事件空地：需踩中十字出口才能离开
  | 'trap_fly'   // 断魂飞跃陷阱：踩中沿着地图箭头直飞指定格（如死动物格）
  | 'kill_mount'; // 断魂兽崖：踩中直接导致当前骑行动物阵亡（未骑行无事发生）

export interface ForkBranch {
  label: string;
  diceValues: number[]; // 投出这些点数走该分支
  targetNodeId: string;
  description: string;
}

export interface MapNode {
  id: string;
  index: number;
  type: TileType;
  biome: BiomeType;
  name: string;
  x: number; // 画布逻辑坐标
  y: number; // 画布逻辑坐标
  next: string[]; // 正常情况只有 1 个后续节点；fork 节点有 2 个分支
  prev: string[]; // 前驱节点，用于黄星反向 BFS 与后退陷阱查找
  starColor?: StarColor;
  forkBranches?: ForkBranch[];
  stepDelta?: number; // boost/slip 格子的强制步数（正为前进，负为后退）
  cashDelta?: number; // tax/宝箱格的固定金币增减
  loopExitTargetId?: string; // loop_exit 格子出圈后落地的主线节点 ID
  flyTargetNodeId?: string;  // trap_fly 陷阱格触发后飞跃直达的目标节点 ID
}

export type LordTalentId =
  | 'eco_tycoon'
  | 'duel_gambler'
  | 'jail_breaker'
  | 'estate_broker'
  | 'hunter_instinct'
  | 'fortune_traveler';

export type TeamRoleId =
  | 'vanguard'
  | 'tycoon'
  | 'strategist'
  | 'scout'
  | 'guardian'
  | 'tamer'
  | 'courier'
  | 'tinker'
  | 'astrologer';

export interface BoardTileState {
  nodeId: string;
  animalId?: string;
  ownerId: string | null;
  /** 盲盒迷雾探险模式：是否尚未被第一位玩家踩中揭晓 */
  fogHidden?: boolean;
}

export type ChanceCategory = 'reward' | 'penalty' | 'collect' | 'interact';

export type ChanceCardMode = 'classic' | 'hardcore' | 'chaos' | 'welfare';

export type StrategyCardKind =
  | 'odd_dice'       // 单数幸运骰（必出 1/3/5 点）
  | 'even_dice'      // 双数幸运骰（必出 2/4/6 点）
  | 'double_dice'    // 双骰狂飙卡（2~12 步）
  | 'remote_dice'    // 遥控命运骰（自选 1~6 步）
  | 'power_rage'     // 临时狂暴药水（1 轮内决斗 +250 战力）
  | 'toll_boost'     // 领地暴击印（1 轮内过路费 +50%）
  | 'duel_challenge' // 擂台战帖卡（主动发起红星决斗）
  | 'slow_curse'     // 寒冰拖步咒（限对手下次移动最多 2 步）
  | 'freeze_turn'    // 禁足封锁令（强制限制指定对手停赛 1 回合）
  | 'swap_position'  // 移形换影卡（与对手互换位置）
  | 'cull_animal'    // 断魂暗箭（指定对手随机死 1 只动物含骑行，触发碎裂阵亡特效）
  | 'nullify'        // 无懈可击（抵消对手对你打出的策略攻击卡或奇遇狙击）
  | 'cash_raid'      // 劫富掠夺令（抢夺指定对手 20% 现金，保底 200 / 封顶 600）
  | 'banish_loop'    // 放逐魔鬼卡（将指定对手直接传送进南境魔鬼转盘）
  | 'swap_mount'     // 坐骑掉包卡（双方互换当前骑行动物）
  | 'team_duel_challenge'; // 双打战帖卡（2v2 蛇形组队红星决斗）

export const STRATEGY_HAND_LIMIT = 3;
/** @deprecated 当前手牌满槽已改为支持玩家自选替换或放弃，保留常量仅作旧引用兼容 */
export const STRATEGY_OVERFLOW_CASH = 200;

export type ChanceTargetKind =
  | 'swap_riding'
  | 'send_loop'
  | 'steal_cash'
  | 'debuff_riding'
  | 'fate_bond';

export type ChanceEffect =
  | { kind: 'bonus_if_has_tag'; tag: AnimalTag; amount: number }
  | { kind: 'bonus_if_tag_count'; tag: AnimalTag; minCount: number; amount: number; fallbackAmount?: number }
  | { kind: 'bonus_if_riding_tag'; tag: AnimalTag; amount: number; fallbackAmount?: number }
  | { kind: 'bonus_if_all_tags'; tags: AnimalTag[]; amount: number; fallbackAmount?: number }
  | { kind: 'bonus_per_unique_biome'; amountPerBiome: number; maxCap?: number }
  | {
      kind: 'bonus_if_price_tier';
      tier: 'high' | 'low' | 'contrast';
      minHighPrice?: number;
      maxLowPrice?: number;
      minCount?: number;
      amount: number;
      fallbackAmount?: number;
    }
  | { kind: 'bonus_weather_or_biome'; mode: 'cash' | 'buff_attack'; amount: number; fallbackAmount: number }
  | {
      kind: 'bonus_catch_up';
      mode: 'animal_lag' | 'cash_lag';
      rewardAmount: number;
      fallbackAmount: number;
      bonusHalfCoupon?: boolean;
    }
  | {
      kind: 'bonus_dice_gamble';
      perPoint?: number;
      critSixBonus?: number;
      highMinDice?: number;
      highAmount?: number;
      lowAmount?: number;
    }
  | { kind: 'buff_riding_attack'; amount: number; requiredTag?: AnimalTag }
  | { kind: 'bonus_per_tag'; tag: AnimalTag; amountPerAnimal: number; maxCap?: number }
  | { kind: 'bonus_per_animal'; amountPerAnimal: number; maxCap?: number }
  | { kind: 'bonus_if_has_category'; category: AnimalCategory; amount: number }
  | { kind: 'bonus_flat'; amount: number }
  | { kind: 'penalty_if_missing_tag'; tag: AnimalTag; amount: number }
  | { kind: 'penalty_if_missing_any_tag'; tags: AnimalTag[]; amount: number }
  | { kind: 'penalty_monoculture'; minAnimals: number; amount: number }
  | { kind: 'penalty_per_animal'; amountPerAnimal: number }
  | { kind: 'penalty_flat'; amount: number }
  | { kind: 'penalty_cash_percent'; percent: number; minAmount?: number }
  | { kind: 'debuff_riding_attack'; amount: number }
  | { kind: 'debuff_opponent_riding_target'; amount: number }
  | { kind: 'self_to_loop' }
  | { kind: 'collect_word'; setId: string; char?: string }
  | { kind: 'collect_word_multi'; setId?: string; count: number }
  | { kind: 'collect_word_all_sets'; countPerSet?: number }
  | { kind: 'each_player_gives_you'; amount: number }
  | { kind: 'you_give_each_player'; amount: number }
  | { kind: 'steal_from_richest'; amount: number }
  | { kind: 'all_players_bonus'; amount: number }
  | { kind: 'swap_position_random' }
  | { kind: 'goto_jail' }
  | { kind: 'gain_jail_card' }
  | { kind: 'move_steps'; delta: number }
  | { kind: 'fly_to_animal'; cornerNodeId?: string; cornerLabel: string; maxPrice: number }
  | { kind: 'redistribute_wealth'; mode: 'average_all' | 'tax_richest_to_poor'; shareRate?: number }
  | { kind: 'swap_riding_random' }
  | { kind: 'swap_riding_target' }
  | { kind: 'send_opponent_loop'; targetMode: 'richest' | 'random' }
  | { kind: 'send_opponent_loop_target' }
  | { kind: 'steal_cash_target'; amount: number }
  | { kind: 'escape_loop_or_boost'; boostSteps: number }
  | { kind: 'extra_turn' }
  | { kind: 'gain_buff_charge'; buff: 'free_toll' | 'half_price_buy'; count: number }
  | { kind: 'kill_riding_animal' }
  | { kind: 'trigger_star'; starColor: StarColor }
  | { kind: 'gain_strategy_card'; cardKind: StrategyCardKind }
  | { kind: 'balance_team_duel' }
  | { kind: 'fate_bond_target' };

export interface WordSetDef {
  id: string;
  name: string;
  chars: string[];
  reward: number;
}

export interface ChanceCardDef {
  id: string;
  title: string;
  category: ChanceCategory;
  description: string;
  effect: ChanceEffect;
  /** 高压惩罚危机卡标记（经典/混乱/困难卡池均包含，困难模式中显著提升抽取权重） */
  hardcoreOnly?: boolean;
  /** 是否仅在开启「策略手牌槽」模式后进入奇遇卡池 */
  strategyPoolOnly?: boolean;
  /** 是否仅在开启「红星双打组队」且场上活跃玩家 > 4 人时进入奇遇卡池 */
  teamDuelPoolOnly?: boolean;
}

export type AIPersonality = 'hunter' | 'hoarder' | 'steady';

export const AI_PERSONALITY_META: Record<
  AIPersonality,
  { label: string; emoji: string; badge: string; desc: string }
> = {
  hunter: {
    label: '猎杀型',
    emoji: '⚔️',
    badge: '⚔️ 猎杀',
    desc: '好战激进，热衷购买高攻坐骑与发起红星决斗，留存出狱券卡对手',
  },
  hoarder: {
    label: '囤地型',
    emoji: '🐾',
    badge: '🐾 囤兽',
    desc: '见空地就积极抢购，热衷凑齐生态套装与快速抢占版图',
  },
  steady: {
    label: '稳健型',
    emoji: '🛡️',
    badge: '🛡️ 稳健',
    desc: '严控现金安全垫，精打细算使用半价/免路费券与暴击收租',
  },
};

export type AchievementId =
  | 'first_win'
  | 'dex_30'
  | 'dex_80'
  | 'dex_all'
  | 'champ_5'
  | 'red_duel_king'
  | 'loop_survivor'
  | 'word_collector';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  emoji: string;
  desc: string;
  tier: 'bronze' | 'silver' | 'gold' | 'legend';
}

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  { id: 'first_win', title: '初露锋芒', emoji: '🌟', desc: '首次在对局中夺得第 1 名', tier: 'bronze' },
  { id: 'dex_30', title: '图鉴探索者', emoji: '📖', desc: '累计收集并点亮 30 种不同动物', tier: 'bronze' },
  { id: 'dex_80', title: '百兽收藏家', emoji: '🦁', desc: '累计收集并点亮 80 种不同动物', tier: 'silver' },
  { id: 'dex_all', title: '全图鉴大宗师', emoji: '👑', desc: '集齐全部 124 种动物大百科图鉴', tier: 'legend' },
  { id: 'champ_5', title: '常胜将军', emoji: '🏆', desc: '累计获得 5 次第 1 名冠军', tier: 'gold' },
  { id: 'red_duel_king', title: '红星连胜王', emoji: '⚔️', desc: '累计在红星决斗中赢下 5 场对决', tier: 'silver' },
  { id: 'loop_survivor', title: '魔鬼转盘老司机', emoji: '😈', desc: '曾掉入南境魔鬼转盘并最终逆转夺冠', tier: 'gold' },
  { id: 'word_collector', title: '集字幸运星', emoji: '🀄', desc: '累计凑齐至少 1 次完整主题字牌套装', tier: 'silver' },
];

export interface PlayerDexProgress {
  name: string;
  collectedAnimalIds: string[];
  wonRidingAnimalIds: string[];
  achievements: AchievementId[];
  redDuelWins: number;
  loopWinCount: number;
  wordSetCount: number;
  updatedAt: number;
}

export type TeamId =
  | 'blue'
  | 'red'
  | 'yellow'
  | 'green'
  | 'purple'
  | 'orange'
  | 'cyan'
  | 'pink';

export const TEAM_IDS: TeamId[] = [
  'blue',
  'red',
  'yellow',
  'green',
  'purple',
  'orange',
  'cyan',
  'pink',
];

/** 默认按人数截取的 4 队基础颜色顺序（保持与传统蓝红黄绿兼容） */
export const DEFAULT_TEAM_COLOR_ORDER: TeamId[] = ['blue', 'red', 'yellow', 'green'];

/** 魔王围猎下勇者联盟可选色（剔除紫魅队以与大魔王暗紫阵营区隔） */
export const BOSS_ALLIANCE_TEAM_IDS: TeamId[] = TEAM_IDS.filter((id) => id !== 'purple');

export interface TeamMeta {
  id: TeamId;
  name: string;
  shortName: string;
  emoji: string;
  color: string;
  /** 高对比度浅色徽章底色，保证各队圆点图标与文字均清晰可见 */
  badgeBg: string;
  /** 高对比度文字色（用于白底或浅色徽章） */
  textColor: string;
  /** 实心队伍底色（color）上的高对比度文字色（黄队用深棕字，其余用白字） */
  solidTextColor: string;
  bgTint: string;
  borderTint: string;
}

export const TEAM_META: Record<TeamId, TeamMeta> = {
  blue: {
    id: 'blue',
    name: '苍穹队',
    shortName: '蓝队',
    emoji: '🔵',
    color: '#3B82F6',
    badgeBg: '#EFF6FF',
    textColor: '#1D4ED8',
    solidTextColor: '#FFFFFF',
    bgTint: 'rgba(59,130,246,0.14)',
    borderTint: 'rgba(59,130,246,0.45)',
  },
  red: {
    id: 'red',
    name: '红炎队',
    shortName: '红队',
    emoji: '🔴',
    color: '#EF4444',
    badgeBg: '#FEF2F2',
    textColor: '#B91C1C',
    solidTextColor: '#FFFFFF',
    bgTint: 'rgba(239,68,68,0.14)',
    borderTint: 'rgba(239,68,68,0.45)',
  },
  yellow: {
    id: 'yellow',
    name: '金耀队',
    shortName: '黄队',
    emoji: '🟡',
    color: '#EAB308',
    badgeBg: '#FEFCE8',
    textColor: '#A16207',
    solidTextColor: '#422006',
    bgTint: 'rgba(234,179,8,0.14)',
    borderTint: 'rgba(234,179,8,0.45)',
  },
  green: {
    id: 'green',
    name: '翠林队',
    shortName: '绿队',
    emoji: '🟢',
    color: '#10B981',
    badgeBg: '#ECFDF5',
    textColor: '#047857',
    solidTextColor: '#FFFFFF',
    bgTint: 'rgba(16,185,129,0.14)',
    borderTint: 'rgba(16,185,129,0.45)',
  },
  purple: {
    id: 'purple',
    name: '紫魅队',
    shortName: '紫队',
    emoji: '🟣',
    color: '#8B5CF6',
    badgeBg: '#F5F3FF',
    textColor: '#6D28D9',
    solidTextColor: '#FFFFFF',
    bgTint: 'rgba(139,92,246,0.14)',
    borderTint: 'rgba(139,92,246,0.45)',
  },
  orange: {
    id: 'orange',
    name: '烈阳队',
    shortName: '橙队',
    emoji: '🟠',
    color: '#F97316',
    badgeBg: '#FFF7ED',
    textColor: '#C2410C',
    solidTextColor: '#FFFFFF',
    bgTint: 'rgba(249,115,22,0.14)',
    borderTint: 'rgba(249,115,22,0.45)',
  },
  cyan: {
    id: 'cyan',
    name: '冰川队',
    shortName: '青队',
    emoji: '💠',
    color: '#0891B2',
    badgeBg: '#ECFEFF',
    textColor: '#0E7490',
    solidTextColor: '#FFFFFF',
    bgTint: 'rgba(8,145,178,0.14)',
    borderTint: 'rgba(8,145,178,0.45)',
  },
  pink: {
    id: 'pink',
    name: '樱岚队',
    shortName: '粉队',
    emoji: '🌸',
    color: '#EC4899',
    badgeBg: '#FDF2F8',
    textColor: '#BE185D',
    solidTextColor: '#FFFFFF',
    bgTint: 'rgba(236,72,153,0.14)',
    borderTint: 'rgba(236,72,153,0.45)',
  },
};

/** 魔王围猎模式下「大魔王」阵营专属视觉配色与标识元数据（独立于 2v2 的 TeamId 枚举，严禁并入 TEAM_META） */
export const BOSS_FACTION_META = {
  name: '大魔王',
  shortName: '魔王',
  emoji: '👑',
  color: '#9333EA',
  badgeBg: '#FAF5FF',
  textColor: '#7E22CE',
  solidTextColor: '#FFFFFF',
  bgTint: 'rgba(147,51,234,0.14)',
  borderTint: 'rgba(147,51,234,0.45)',
} as const;

const TEAM_ID_SET = new Set<TeamId>(TEAM_IDS);

/**
 * 规范化固定组队 2v2 的 4 席队伍配色顺序（去重并保证始终为 4 个互不重复的合法 TeamId）
 */
export function sanitizeTeamColors(
  raw?: TeamId[] | null,
  fallback?: TeamId[] | null
): TeamId[] {
  const result: TeamId[] = [];
  const appendFrom = (list?: TeamId[] | null) => {
    if (!Array.isArray(list)) return;
    for (const item of list) {
      if (TEAM_ID_SET.has(item) && !result.includes(item)) {
        result.push(item);
        if (result.length >= 4) return;
      }
    }
  };
  appendFrom(raw);
  if (result.length < 4) appendFrom(fallback);
  if (result.length < 4) appendFrom(DEFAULT_TEAM_COLOR_ORDER);
  if (result.length < 4) appendFrom(TEAM_IDS);
  return result.slice(0, 4);
}

export interface PlayerState {
  id: string;
  name: string;
  avatarEmoji: string;
  /** 玩家上传的自定义静态头像 DataURL（可选，展示优先于 avatarEmoji） */
  avatarImage?: string;
  color: string;
  /** 固定组队 2v2 模式下的所属队伍（魔王围猎下勇者统一使用 'blue' 以复用联盟共享钱包） */
  teamId?: TeamId;
  /** 魔王围猎赛制下的阵营角色：boss（大魔王） / alliance（勇者讨伐联盟） */
  factionRole?: 'boss' | 'alliance';
  /** 魔王霸体韧性护盾：true 表示当前可抵挡 1 次控制/流放/坐牢 */
  bossTenacity?: boolean;
  /** 下次自动刷新魔王霸体韧性的大轮次 */
  bossTenacityNextRound?: number;
  /** 魔王被破甲后剩余的虚弱回合数（>0 时本命兽王决斗攻击力 -250） */
  bossWeakenTurns?: number;
  /** 魔王上一次选择「暗影摸牌」的大轮次（冷却间隔 1 轮） */
  bossLastDrawRound?: number;
  isAI: boolean;
  isLocalHuman: boolean; // 是否为房主本机热座操作玩家
  ownerSocketId: string | null;
  cash: number;
  homeCornerId: string; // 开局掷骰决定的所属出发角 MapNode id
  position: string; // 当前所在 MapNode id
  animals: OwnedAnimal[];
  ridingAnimalId: string | null; // 当前骑行的 OwnedAnimal.instanceId，失去后置空
  wordProgress: Record<string, string[]>; // setId -> 已收集字列表
  completedWordSets: number;
  jailTurnsLeft: number;  // >0 表示坐牢中，剩余停止回合数（默认 3）
  jailFreeCards: number;  // 持有的出狱券数量
  freeTollCharges?: number;     // 免过路费护身符次数
  halfPriceBuyCharges?: number; // 半价购动物优惠券次数
  strategyCards?: StrategyCardKind[]; // 策略手牌列表（上限 3 张）
  usedStrategyCardThisTurn?: boolean; // 本回合投骰前是否已使用过主动策略卡
  pendingRollModifier?: { kind: 'odd_dice' } | { kind: 'even_dice' } | { kind: 'double_dice' };
  /** 刚好停在岔路口时，第一次投骰子选定的前进分支（第二次投步数骰子按此方向前进） */
  pendingForkBranch?: {
    forkNodeId: string;
    targetNodeId: string;
    label: string;
    diceValue: number;
  };
  tempAttackBoost?: number;     // 临时狂暴战力加成（持续到自己下回合开始）
  tempTollBoostRate?: number;   // 临时过路费增幅倍率（如 0.5 表示 +50%，持续到自己下回合开始）
  /** 幽灵军师「战意鼓舞」赋予的下一次红星/2v2决斗临时加攻（单次决斗后消耗清零） */
  ghostAttackBoost?: number;
  /** 幽灵军师「护盾庇护」赋予的下一次敌方领地过路费减免比例（如 0.25，踩中敌方领地结算时消耗清零） */
  ghostTollDiscountRate?: number;
  /** 固定组队模式下已被队友付金复活次数（单局每人上限 1 次） */
  revivedCount?: number;
  /** 开局领主天赋三选一获得的常驻被动 */
  lordTalent?: LordTalentId;
  /** 固定组队双人职业分工所选职业 */
  teamRole?: TeamRoleId;
  /** 铁壁卫士：最近一次触发队友高额过路费保险补贴的回合号（每大轮限 1 次） */
  guardianAidUsedRound?: number;
  /** 疾风斥候主动技【疾风神行】下次可用大轮次 */
  scoutSkillReadyRound?: number;
  /** 固定组队【锦囊信使】主动技「锦囊调度」下次可用大轮数（冷却 3 轮） */
  courierSkillReadyRound?: number;
  /** 固定组队【军师策士】第 4 轮起每 4 大轮自动补给下次可用大轮数 */
  strategistSupplyReadyRound?: number;
  /** 疾风斥候【疾风神行】赋予的下次普通掷骰双骰择优 +1 步增益 */
  scoutDiceBoost?: boolean;
  /** 机关巧匠主动技【战术干扰】下次可用大轮次（冷却 3 轮） */
  tinkerSkillReadyRound?: number;
  /** 受敌方机关巧匠【迟滞绊马】影响，记录施法者 ID（下次普通掷骰双骰取小） */
  tinkerSlowByPlayerId?: string;
  /** 受敌方机关巧匠【拆台掩护】影响（1 轮内自身名下动物收取过路费降低） */
  tinkerTollSabotage?: {
    casterId: string;
    rate: number;
    maxDiscount: number;
  };
  /** 占星祭司主动技【星轨微调】下次可用大轮次（冷却 4 轮） */
  astrologerSkillReadyRound?: number;
  /** 占星祭司【星轨微调】增益：下次普通掷骰后可 ±1 步三选一 */
  astrologerStepAdjust?: boolean;
  tempSlowCurse?: boolean;      // 是否中寒冰拖步咒（下次移动最多走 2 步）
  skipTurnsLeft?: number;       // >0 表示被【禁足封锁令】限制，下一次轮到该玩家时跳过并扣减 1 回合
  declinedWordCoopTargets?: string[]; // 本回合已拒绝过拼字合作的 `${setId}:${partnerId}` 冷却列表
  /** 福祸相依契约绑定（持续至发起者下一次行动开始前） */
  fateBond?: {
    partnerId: string;
    partnerName: string;
    role: 'initiator' | 'partner';
    ownerPlayerId: string;
  };
  aiPersonality?: AIPersonality; // AI 人格性格（猎杀/囤地/稳健）
  stats?: {
    acquiredAnimalIds?: string[]; // 本局曾经拥有过的动物 ID（供图鉴收集度结算）
    redDuelWins?: number;         // 本局红星/战帖决斗胜场
    enteredDevilLoop?: boolean;   // 本局是否曾进入过南境魔鬼转盘
  };
  bankrupt: boolean;
  bankruptOrder: number | null; // 淘汰顺序（越晚淘汰越大）
  /** 开启“破产回购动物”时，抵债变卖保留的待赎回动物权益列表 */
  bankruptBuybacks?: BankruptBuybackOffer[];
  connected: boolean;
  autoManaged?: boolean; // 是否处于 AI 托管状态（手动开启或超时触发）
}

export interface BankruptBuybackOffer {
  tileId: string;
  animalId: string;
  soldRound: number;
  expiresAtRound: number;
}

export interface BankruptBuybackPromptItem {
  tileId: string;
  animalId: string;
  basePrice: number;
  rate: number;
  ratePercent: number;
  buybackPrice: number;
  soldRound: number;
  expiresAtRound: number;
  remainingRounds: number;
  canAfford: boolean;
}

export const BANKRUPT_BUYBACK_MAX_ROUNDS = 8;
export const BANKRUPT_BUYBACK_MAX_PER_TURN = 1;

/**
 * 计算指定获胜动物数下允许通过「破产回购」持有的动物数上限（严格禁止靠赎回直接凑齐冲线）：
 * - 公式：max(1, min(winAnimalCount - 2, floor(winAnimalCount * 0.75)))
 * - 例：15 只获胜 -> 上限 11 只；10 只获胜 -> 上限 7 只；8 只获胜 -> 上限 6 只
 * - 拥有动物数量 >= 该上限时不再触发赎回，最多只能通过赎回达到该上限。
 */
export function calcBankruptBuybackAnimalCap(winAnimalCount: number): number {
  return Math.max(1, Math.min(winAnimalCount - 2, Math.floor(winAnimalCount * 0.75)));
}

/**
 * 计算破产抵债变卖动物在指定大轮次下的赎回报价（按市场原价 120% 起，每 2 轮 +5%，最多保留 8 轮）：
 * - 第 1~2 轮：120%
 * - 第 3~4 轮：125%
 * - 第 5~6 轮：130%
 * - 第 7~8 轮：135%
 * - 超过第 8 轮返回 null 表示已过期失效
 */
export function calcBankruptBuybackQuote(
  basePrice: number,
  soldRound: number,
  currentRound: number
): {
  elapsedRounds: number;
  remainingRounds: number;
  rate: number;
  ratePercent: number;
  buybackPrice: number;
} | null {
  const elapsedRounds = currentRound - soldRound;
  if (elapsedRounds < 1 || elapsedRounds > BANKRUPT_BUYBACK_MAX_ROUNDS) {
    return null;
  }
  const step = Math.floor((elapsedRounds - 1) / 2);
  const ratePercent = 120 + step * 5;
  const rate = ratePercent / 100;
  return {
    elapsedRounds,
    remainingRounds: BANKRUPT_BUYBACK_MAX_ROUNDS - elapsedRounds + 1,
    rate,
    ratePercent,
    buybackPrice: Math.round(basePrice * rate),
  };
}

export type TurnPhase =
  | 'START_CORNER_ROLL'  // 开局阶段：依次投骰决定从哪个角出发
  | 'START_CORNER_PICK'  // 开局投出 5/6 点：自由任选一个出发角
  | 'TEAM_ROLE_PICK'     // 开局固定组队双人职业分工选择
  | 'LORD_TALENT_PICK'   // 开局领主天赋三选一
  | 'BOSS_TURN_CHOICE'   // 魔王围猎：魔王回合前战术二选一（双骰狂飙 vs 暗影摸牌）
  | 'JAIL_TURN'          // 坐牢回合决策：用自有券 / 花500买别人券 / 蹲牢停1回合
  | 'JAIL_PASS_OFFER'    // 购买出狱券请求等待卖家同意或拒绝
  | 'WORD_COOP_OFFER'    // 集字合作拼字请求等待搭档同意或拒绝
  | 'COUNTER_OFFER'      // 对手打出单点攻击/狙击卡：等待持有【无懈可击】的目标回应是否抵消
  | 'BUYBACK_PROMPT'     // 回合开始前：破产抵债卖出动物回购决策
  | 'WAIT_ROLL'          // 等待投骰子
  | 'ASTROLOGER_STEP_CHOICE' // 占星祭司星轨微调：普通掷骰后自选 -1 / 原点数 / +1 步
  | 'FORK_CHOICE'        // 遇到骰子岔路，等待投岔路骰子
  | 'STAR_SCAN_FORK'     // 蓝星/黄星搜寻途中遇到分岔路口，等待投骰决定路线
  | 'BUY_PROMPT'         // 走到无主动物格，询问是否购买（含半价券自选）
  | 'ANIMAL_AUCTION'     // 黑市动物拍卖行：放弃购买后全场轮流竞价抢拍
  | 'TOLL_CHOICE'        // 踩到他人动物且持有免路费券，自选免交或原价付钱留券
  | 'STAR_RED_SELECT'    // 红星：选择战斗对手
  | 'STAR_RED_DUEL_ROLL' // 红星拼点波动：攻守双方轮流投掷拼点骰子
  | 'STAR_RED_TEAM_PICK' // 红星双打：2v2 蛇形点将选择队友
  | 'STAR_RED_TEAM_DUEL_ROLL' // 红星双打拼点：2v2 四位选手轮流投掷拼点骰子
  | 'STAR_BLUE_CONFIRM'  // 蓝星：确认免费夺取前方最近动物
  | 'STAR_YELLOW_CONFIRM'// 黄星：确认半价购买/夺取后方最近动物
  | 'STAR_BLACK_SELECT'  // 黑星：选择更换骑行动物
  | 'CHANCE_DRAW'        // 踩到抽奖格，等待玩家亲自点击抽奖并触发开奖动画
  | 'CHANCE_DISPLAY'     // 展示抽奖卡结果，等待确认继续
  | 'CHANCE_TARGET_SELECT'// 强互动奇遇卡：主动选择一位对手作为狙击目标
  | 'TEAM_EMERGENCY_AID' // 固定组队 2v2：队友欠款即将卖兽/破产时询问是否紧急输血救急
  | 'TEAM_ALLY_STATION'  // 固定组队 2v2：踩到队友动物格触发友军补给站（特训/借骑/补给）
  | 'TEAM_GHOST_SUPPORT' // 固定组队 2v2：破产队友作为幽灵军师向存活队友提供战术支援
  | 'TEAM_COURIER_RECAST_DISCARD' // 固定组队【锦囊信使】运筹重铸 1 换 2 超出上限：自选丢弃 1 张
  | 'DEBT_SETTLE'        // 资金不足，卖动物抵债或宣布破产
  | 'GAME_OVER';         // 游戏结束

export interface PendingBuy {
  type: 'BUY_PROMPT';
  playerId: string;
  tileId: string;
  animalId: string;
  /** 动物实付购买价格（若触发天气/迷雾/天赋/职业折扣则为折后价） */
  price: number;
  /** 动物原本价格（触发折扣或溢价时提供，用于前端原价对比） */
  originalPrice?: number;
  /** 天气折扣标签说明（如“🌾 丰收季 85 折”） */
  weatherDiscountLabel?: string;
  /** 合并折扣标签明细（天气/盲盒首探/生态大亨/领地大亨） */
  discountLabels?: string[];
  /** 是否刚刚踩开迷雾盲盒首探翻牌 */
  fogDiscovered?: boolean;
  /** 破阵先锋等购买溢价标签 */
  priceMarkupLabel?: string;
  /** 持有半价券时的折后价 */
  halfPrice?: number;
  hasHalfCoupon?: boolean;
  halfCouponCount?: number;
}

export interface PendingTeamRolePick {
  type: 'TEAM_ROLE_PICK';
  playerId: string;
  teamId: TeamId;
  takenRoles: TeamRoleId[];
  availableRoles: TeamRoleId[];
  pickedCount: number;
  totalPlayers: number;
}

export interface PendingLordTalentPick {
  type: 'LORD_TALENT_PICK';
  playerId: string;
  options: LordTalentId[];
  pickedCount: number;
  totalPlayers: number;
}

export interface PendingAnimalAuction {
  type: 'ANIMAL_AUCTION';
  tileId: string;
  animalId: string;
  initiatorId: string;
  initiatorName: string;
  basePrice: number;
  startPrice: number;
  minIncrement: number;
  currentBid: number;
  highestBidderId: string | null;
  highestBidderName?: string;
  highestBidderEmoji?: string;
  highestBidderAvatarImage?: string;
  eligiblePlayerIds: string[];
  passedPlayerIds: string[];
  currentBidderId: string;
  bidHistory: Array<{ playerId: string; playerName: string; amount: number }>;
}

export interface PendingTollChoice {
  type: 'TOLL_CHOICE';
  playerId: string;
  tileId: string;
  animalId: string;
  ownerId: string;
  ownerName: string;
  ownerEmoji: string;
  ownerAvatarImage?: string;
  toll: number;
  synergyExtra?: number;
  tollBoostExtra?: number;
  /** 仅由临时策略卡暴击印带来的加价 */
  tempTollBoostExtra?: number;
  /** 仅由地产中介/领地大亨常驻被动带来的加价 */
  passiveTollExtra?: number;
  /** 过路费主动选择面板展示用的被动来源标签（如 💼 地产中介） */
  passiveTollLabel?: string;
  weatherExtra?: number;
  /** 极地暴雪季骑行【极地】动物破冰减免的过路费金额 */
  polarDiscount?: number;
  /** 幽灵军师「护盾庇护」减免的过路费金额 */
  ghostDiscount?: number;
  /** 铁壁卫士减免的过路费金额 */
  guardianDiscount?: number;
  /** 机关巧匠【拆台掩护】减免的过路费金额及施法者 ID */
  tinkerDiscount?: number;
  tinkerCasterId?: string;
  /** 福祸相依契约：互踩搭档动物格直接减半 */
  fateBondHalf?: boolean;
  freeTollCount: number;
  canAffordPay: boolean;
}

export interface AstrologerStepOption {
  delta: -1 | 0 | 1;
  steps: number;
  previewNodeId?: string;
  previewTileName: string;
  previewHint?: string;
  previewTone?: 'good' | 'bad' | 'neutral';
}

export interface PendingAstrologerStepChoice {
  type: 'ASTROLOGER_STEP_CHOICE';
  playerId: string;
  baseSteps: number;
  diceValue: number;
  diceValues?: number[];
  diceSubtitle?: string;
  options: AstrologerStepOption[];
}

export interface PendingFork {
  type: 'FORK_CHOICE';
  playerId: string;
  forkNodeId: string;
  remainingSteps: number;
  branches: ForkBranch[];
  /** 是否为刚好站在岔路口时先投骰选方向（不消耗步数） */
  isPreMoveDirection?: boolean;
}

export interface StarScanForkChoice {
  forkNodeId: string;
  stage: 'find_player' | 'find_animal';
  diceValue: number;
  chosenLabel: string;
  targetNodeId: string;
}

export interface StarScanCursor {
  stage: 'find_player' | 'find_animal';
  currentNodeId: string;
  path: string[];
  visited: string[];
  backtrackStack: Array<{
    forkNodeId: string;
    remainingTargets: string[];
    pathLen: number;
  }>;
  playerSearchPath?: string[];
  refPlayerId?: string;
}

export interface PendingStarScanFork {
  type: 'STAR_SCAN_FORK';
  playerId: string;
  starColor: 'blue' | 'yellow';
  direction: 'forward' | 'backward';
  stage: 'find_player' | 'find_animal';
  forkNodeId: string;
  branches: ForkBranch[];
  refPlayerId?: string;
  refPlayerName?: string;
  refPlayerEmoji?: string;
  refPlayerAvatarImage?: string;
  refPlayerColor?: string;
  refPlayerPos?: string;
  playerSearchPath?: string[];
  animalSearchPathSoFar?: string[];
  cursor: StarScanCursor;
  forkHistory?: StarScanForkChoice[];
  fromChanceCard?: boolean;
}

export interface TeamDuelTeamCandidate {
  teamId: TeamId;
  teamName: string;
  teamEmoji: string;
  teamColor: string;
  fighters: TeamDuelFighter[];
  totalBasePower: number;
  synergyBonus: number;
  synergyLabels: string[];
}

export interface PendingStarRed {
  type: 'STAR_RED_SELECT';
  playerId: string;
  myRidingAnimal: OwnedAnimal;
  myAttack: number;
  /** 是否满足开启 2v2 双打的条件（已开启配置且场上活跃持坐骑玩家 >= 4） */
  canTeamDuel?: boolean;
  /** 开启双打但当前持坐骑玩家不足 4 人时的降级提示 */
  teamDuelFallbackReason?: string;
  /** 大厅配置的红星双打触发方式 */
  teamDuelMode?: 'player_choice' | 'random';
  /** 随机抽取模式锁定的本场对决类型 */
  resolvedDuelFormat?: '1v1' | '2v2';
  /** 固定组队 2v2 模式：直接整队对战，仅需选敌队 */
  isFixedTeamMode?: boolean;
  /** 固定组队 2v2 己方出战阵容预览 */
  myTeamPreview?: TeamDuelTeamCandidate;
  /** 固定组队 2v2 可迎战的敌方队伍列表 */
  teamCandidates?: TeamDuelTeamCandidate[];
  candidates: Array<{
    playerId: string;
    playerName: string;
    ridingAnimal: OwnedAnimal;
    attack: number;
  }>;
}

export interface TeamDuelFighter {
  playerId: string;
  playerName: string;
  avatarEmoji: string;
  avatarImage?: string;
  color: string;
  /** 固定组队模式下的所属队伍 */
  teamId?: TeamId;
  /** 固定组队职业分工（用于 2v2 驯兽导师 +80 协同加成计算） */
  teamRole?: TeamRoleId;
  ridingAnimal: OwnedAnimal;
  basePower: number;
}

export interface PendingStarRedTeamPick {
  type: 'STAR_RED_TEAM_PICK';
  pickRole: 'defender_ally' | 'attacker_ally';
  attacker: TeamDuelFighter;
  defender: TeamDuelFighter;
  defenderAlly: TeamDuelFighter | null;
  candidates: TeamDuelFighter[];
  resumeWaitRollAfterDuel?: boolean;
}

export interface PendingStarRedTeamDuelRoll {
  type: 'STAR_RED_TEAM_DUEL_ROLL';
  attacker: TeamDuelFighter;
  attackerAlly: TeamDuelFighter | null;
  defender: TeamDuelFighter;
  defenderAlly: TeamDuelFighter | null;
  attackerSynergyBonus: number;
  attackerSynergyLabels: string[];
  defenderSynergyBonus: number;
  defenderSynergyLabels: string[];
  /** 敌方小老鼠对我方非洲象造成的减半扣除战力 */
  attackerMousePenalty: number;
  /** 我方小老鼠对敌方非洲象造成的减半扣除战力 */
  defenderMousePenalty: number;
  turnRole: 'attacker' | 'attackerAlly' | 'defender' | 'defenderAlly';
  attackerDice?: number;
  attackerDiceRerollFrom?: number;
  attackerAllyDice?: number;
  attackerAllyDiceRerollFrom?: number;
  defenderDice?: number;
  defenderDiceRerollFrom?: number;
  resumeWaitRollAfterDuel?: boolean;
  /** 强弱平衡混双表演赛标记：胜队每人获 +300 金币与坐骑 +100 攻，不夺兽不扣钱 */
  isBalanceExhibition?: boolean;
  /** 固定组队 2v2 模式整队红星/战帖对决标记 */
  isFixedTeamDuel?: boolean;
  attackerTeamId?: TeamId;
  defenderTeamId?: TeamId;
  /** 组队合体技「联合突袭」额外战力加成 */
  bondAssaultBonus?: number;
  /** 魔王围猎 2v1 围殴标记 */
  isBossHuntDuel?: boolean;
  /** 魔王围猎固有威压加攻 */
  bossPressureAtk?: number;
}

export interface PendingStarRedDuelRoll {
  type: 'STAR_RED_DUEL_ROLL';
  attackerId: string;
  attackerName: string;
  attackerEmoji: string;
  attackerAvatarImage?: string;
  attackerColor: string;
  attackerTeamId?: TeamId;
  attackerAnimal: OwnedAnimal;
  attackerBasePower: number;
  defenderId: string;
  defenderName: string;
  defenderEmoji: string;
  defenderAvatarImage?: string;
  defenderColor: string;
  defenderTeamId?: TeamId;
  defenderAnimal: OwnedAnimal;
  defenderBasePower: number;
  /** 当前轮到哪一方投掷拼点骰子（先攻方，后守方） */
  turnRole: 'attacker' | 'defender';
  attackerDice?: number;
  attackerDiceRerollFrom?: number;
  /** 若由主动策略卡「擂台战帖」发起，决斗完是否返回当前玩家 WAIT_ROLL 继续投骰 */
  resumeWaitRollAfterDuel?: boolean;
  /** 组队合体技「联合突袭」1v1 残阵兜底战力加成 */
  bondAssaultBonus?: number;
  /** 攻方拼点骰倍率（默认 50，魔王为 100） */
  attackerDiceMult?: number;
  /** 守方拼点骰倍率（默认 50，魔王为 100） */
  defenderDiceMult?: number;
}

export interface StarScanPlan {
  starColor: 'blue' | 'yellow';
  refPlayerId: string;
  refPlayerName: string;
  refPlayerEmoji: string;
  refPlayerAvatarImage?: string;
  refPlayerColor: string;
  refPlayerPos: string;
  playerSearchPath: string[]; // 从己方格一格格扫向目标前/后方玩家的路径
  animalSearchPath: string[]; // 从前/后方玩家格一格格往前/后找到目标动物的路径
  targetTileId: string;
  animalId: string;
  ownerId: string | null;
  /** 蓝星/黄星搜寻过程中在分岔路口掷骰决定的路线记录 */
  forkChoices?: StarScanForkChoice[];
}

export interface PendingStarBlue {
  type: 'STAR_BLUE_CONFIRM';
  playerId: string;
  targetTileId: string;
  animalId: string;
  ownerId: string | null; // null=无主，自己=己方无事发生，别人=强夺
  isOwnAnimal: boolean;
  starScan?: StarScanPlan;
}

export interface PendingStarYellow {
  type: 'STAR_YELLOW_CONFIRM';
  playerId: string;
  targetTileId: string;
  animalId: string;
  ownerId: string | null;
  halfPrice: number;
  isOwnAnimal: boolean;
  canAfford: boolean;
  starScan?: StarScanPlan;
}

export interface PendingStarBlack {
  type: 'STAR_BLACK_SELECT';
  playerId: string;
  animals: OwnedAnimal[];
  currentRidingId: string | null;
}

export interface PendingChanceDraw {
  type: 'CHANCE_DRAW';
  playerId: string;
  tileId: string;
  tileName: string;
}

export interface PendingChance {
  type: 'CHANCE_DISPLAY';
  playerId: string;
  card: ChanceCardDef;
  outcomeText: string;
  cashDelta: number;
  collectedChar?: string;
  completedSetName?: string;
  completedSetReward?: number;
  needsDebtSettle?: boolean;
  splitCreditorIds?: string[];
  pendingGotoJail?: boolean;
  pendingMoveDelta?: number;
  pendingStarColor?: StarColor;
  pendingFlyToTileId?: string;
  pendingSwapRandomTargetId?: string;
  pendingSendLoopTargetId?: string;
  pendingExtraTurn?: boolean;
  /** 确认后立即触发「强弱平衡大乱斗（混双擂台）」 */
  pendingBalanceTeamDuel?: boolean;
  /** 抽中惩罚时，因【福祸相依契约】产生的并发欠债队列 */
  pendingExtraDebts?: PendingDebt[];
  /** 确认后进入指定对手狙击选择阶段 */
  pendingTargetKind?: ChanceTargetKind;
  pendingTargetAmount?: number;
  /** 本次抽卡直接触发了坐骑加攻（用于确认关闭卡面后展示 3D 加攻舞台） */
  powerUpSummary?: PowerUpSummary;
  /** 本次抽卡直接触发了坐骑阵亡（用于确认关闭卡面后展示 3D 陨落舞台） */
  killMountSummary?: KillMountSummary;
  /** 本次抽卡触发了劫富掠夺（用于确认关闭卡面后展示 3D 金库强夺舞台） */
  cashRaidSummary?: CashRaidSummary;
  /** 本次抽卡触发了随机互换坐骑（用于确认关闭卡面后展示 3D 坐骑掉包舞台） */
  stealAnimalSummary?: StealAnimalSummary;
  /** 满 3 张策略手牌时抽中待决定的新策略卡（玩家可自选替换或放弃） */
  pendingStrategyCard?: StrategyCardKind;
  /** 条件奖励/缺失惩罚/按兽计费卡涉及到的具体动物明细，供抽卡面板直观列出 */
  matchedAnimalsInfo?: {
    label: string;
    animalIds: string[];
    tone: 'good' | 'bad' | 'neutral';
  };
}

export interface PendingChanceTargetSelect {
  type: 'CHANCE_TARGET_SELECT';
  playerId: string;
  cardTitle: string;
  targetKind: ChanceTargetKind;
  amount?: number;
  candidates: Array<{
    playerId: string;
    playerName: string;
    avatarEmoji: string;
    avatarImage?: string;
    color: string;
    cash: number;
    animalCount: number;
    ridingAnimalId: string | null;
    ridingAnimalName: string | null;
    ridingPower: number;
  }>;
}

export interface PendingDebt {
  type: 'DEBT_SETTLE';
  playerId: string;
  amountOwed: number;
  creditorId: string | null; // null 表示欠银行
  splitCreditorIds?: string[]; // 群发请客抵债时的收款人列表
  reason: string;
  /** 金秋丰收祭收租触发抵债时记录的主人银行补贴，还清债务后一并补发 */
  ownerHarvestSubsidy?: number;
  subsidyAnimalName?: string;
  /** 是否已向队友询问过紧急输血（防止同一笔债务反复弹窗） */
  emergencyAidAsked?: boolean;
  /** 债务对应的账本类别（过路费欠债延迟清偿/破产时用于精确计入 tollPaidOut / tollReceived） */
  ledgerKind?: 'toll' | 'other';
}

export interface PendingTeamEmergencyAid {
  type: 'TEAM_EMERGENCY_AID';
  debtorId: string;
  debtorName: string;
  debtorEmoji: string;
  debtorAvatarImage?: string;
  helperId: string;
  helperName: string;
  helperEmoji: string;
  helperCash: number;
  debtorCash: number;
  amountOwed: number;
  shortfall: number;
  maxAidAmount: number;
  suggestedAidAmount: number;
  reason: string;
  originalDebt: PendingDebt;
}

export interface PendingTeamAllyStation {
  type: 'TEAM_ALLY_STATION';
  playerId: string;
  ownerId: string;
  ownerName: string;
  ownerEmoji: string;
  ownerAvatarImage?: string;
  tileId: string;
  animalId: string;
  animalInstanceId: string;
  animalPower: number;
  trainCost: number;
  trainAtkBonus: number;
  canAffordTrain: boolean;
  canTransferMount: boolean;
  supplyCashBonus: number;
}

export interface PendingTeamGhostSupport {
  type: 'TEAM_GHOST_SUPPORT';
  ghostPlayerId: string;
  allyPlayerId: string;
  allyName: string;
  allyEmoji: string;
  allyAvatarImage?: string;
  atkBoost: number;
  cashGrant: number;
  tollDiscountPercent: number;
}

export interface PendingBossTurnChoice {
  type: 'BOSS_TURN_CHOICE';
  playerId: string;
  canShadowDraw: boolean;
  shadowDrawCooldownReason?: string;
  handCount: number;
  handLimit: number;
  handFull: boolean;
}

export interface PendingTeamCourierRecastDiscard {
  type: 'TEAM_COURIER_RECAST_DISCARD';
  playerId: string;
  playerName: string;
  playerEmoji: string;
  playerAvatarImage?: string;
  /** 本次运筹重铸弃置的原始策略卡 */
  recastFromKind: StrategyCardKind;
  /** 保留的原手牌 */
  keptCards: StrategyCardKind[];
  /** 本次重铸新抽到的 2 张策略卡 */
  drawnCards: StrategyCardKind[];
  /** 合并后的候选全手牌（keptCards + drawnCards），玩家可从全部牌中任选 1 张丢弃 */
  candidateCards: StrategyCardKind[];
  /** 当前策略手牌上限（最终丢弃后保留的张数） */
  handLimit: number;
}

export interface PendingStartCornerRoll {
  type: 'START_CORNER_ROLL';
  playerId: string;
}

export interface PendingStartCornerPick {
  type: 'START_CORNER_PICK';
  playerId: string;
  diceValue: number;
}

export interface PendingJailTurn {
  type: 'JAIL_TURN';
  playerId: string;
  jailTurnsLeft: number;
  hasOwnCard: boolean;
  cardPrice: number;
  sellers: Array<{
    playerId: string;
    playerName: string;
    avatarEmoji: string;
    avatarImage?: string;
    cardCount: number;
    /** 固定组队模式下若为同队队友，则支持 0 元保释出狱 */
    isTeammate?: boolean;
    price?: number;
  }>;
  canAffordBuy: boolean;
  /** 本回合已拒绝过购买请求且不可再选的持券玩家 ID 列表 */
  declinedSellerIds?: string[];
  /** 若刚被某个卖家拒绝，记录其昵称供界面醒目提示改选他人 */
  lastDeclinedSellerName?: string;
}

export interface PendingJailPassOffer {
  type: 'JAIL_PASS_OFFER';
  buyerId: string;
  buyerName: string;
  buyerEmoji: string;
  buyerAvatarImage?: string;
  sellerId: string;
  sellerName: string;
  sellerEmoji: string;
  sellerAvatarImage?: string;
  cardPrice: number;
  /** 是否为同队队友发起的 0 元保释请求 */
  isTeammate?: boolean;
  jailTurnsLeft: number;
  sellerCardCount: number;
  declinedSellerIds: string[];
}

export interface PendingWordCoopOffer {
  type: 'WORD_COOP_OFFER';
  proposerId: string;
  proposerName: string;
  proposerEmoji: string;
  proposerAvatarImage?: string;
  partnerId: string;
  partnerName: string;
  partnerEmoji: string;
  partnerAvatarImage?: string;
  setId: string;
  setName: string;
  totalReward: number;
  perCharReward: number;
  proposerChars: string[];
  partnerChars: string[];
  proposerReward: number;
  partnerReward: number;
}

export interface PendingBankruptBuyback {
  type: 'BUYBACK_PROMPT';
  playerId: string;
  round: number;
  items: BankruptBuybackPromptItem[];
}

export interface PendingCounterOffer {
  type: 'COUNTER_OFFER';
  sourceKind: 'strategy_card' | 'chance_target';
  attackerId: string;
  attackerName: string;
  attackerEmoji: string;
  attackerAvatarImage?: string;
  targetId: string;
  targetName: string;
  targetEmoji: string;
  targetAvatarImage?: string;
  /** 实际拥有【无懈可击】并需要作出响应的玩家 ID（受击者本人优先，否则为持有无懈的同队队友） */
  responderId?: string;
  /** 是否为同队队友代为打出无懈可击挡刀 */
  isAllyRescue?: boolean;
  actionTitle: string;
  actionEmoji: string;
  actionSummary: string;
  cardKind?: StrategyCardKind;
  chanceTargetKind?: ChanceTargetKind;
  chanceCardTitle?: string;
  chanceAmount?: number;
}

export type PendingAction =
  | PendingStartCornerRoll
  | PendingStartCornerPick
  | PendingTeamRolePick
  | PendingLordTalentPick
  | PendingBossTurnChoice
  | PendingJailTurn
  | PendingJailPassOffer
  | PendingWordCoopOffer
  | PendingCounterOffer
  | PendingBankruptBuyback
  | PendingBuy
  | PendingAnimalAuction
  | PendingTollChoice
  | PendingAstrologerStepChoice
  | PendingFork
  | PendingStarScanFork
  | PendingStarRed
  | PendingStarRedDuelRoll
  | PendingStarRedTeamPick
  | PendingStarRedTeamDuelRoll
  | PendingStarBlue
  | PendingStarYellow
  | PendingStarBlack
  | PendingChanceDraw
  | PendingChance
  | PendingChanceTargetSelect
  | PendingTeamEmergencyAid
  | PendingTeamAllyStation
  | PendingTeamGhostSupport
  | PendingTeamCourierRecastDiscard
  | PendingDebt;

export interface GameLogEntry {
  id: string;
  round: number;
  timestamp: number;
  type: 'move' | 'buy' | 'toll' | 'star' | 'chance' | 'battle' | 'debt' | 'win' | 'system';
  /** 面向全场的第三人称文案（用“他”指代当事人） */
  message: string;
  /** 当事玩家 ID（存在时，当事人本人视角改看 selfMessage） */
  actorId?: string;
  /** 当事玩家本人视角的第二人称文案（用“你”） */
  selfMessage?: string;
}

export interface RankingEntry {
  rank: number;
  playerId: string;
  playerName: string;
  avatarEmoji: string;
  avatarImage?: string;
  color: string;
  /** 固定组队 2v2 模式下的所属队伍 */
  teamId?: TeamId;
  /** 魔王围猎模式下的阵营角色 */
  factionRole?: 'boss' | 'alliance';
  animalCount: number;
  cash: number;
  animalValue: number;
  totalAssets: number;
  isWinner: boolean;
  bankrupt: boolean;
  isAI?: boolean;
  /** 本局按名次获得的成长积分（第1名10分，第2名5分，第3名2分，第4名1分，其余不计分） */
  scoreEarned?: number;
  /** 计入成长榜后的最新历史总积分 */
  totalScore?: number;
  /** 限时回合积分赛终局综合积分 */
  limitScore?: number;
  /** 限时回合积分赛终局积分分项拆解 */
  limitScoreBreakdown?: {
    assets: number;
    ecoSetsBonus: number;
    wordBonus: number;
    duelBonus: number;
  };
}

/** 玩家按名字统计的成长历史战绩 */
export interface PlayerHistoryRecord {
  name: string;
  isAI?: boolean;
  avatarEmoji?: string | null;
  avatarImage?: string | null;
  totalScore: number;
  gamesPlayed: number;
  firstCount: number;
  secondCount: number;
  thirdCount: number;
  fourthCount: number;
  lastScoreGain: number;
  updatedAt: number;
}

const ANIMAL_NAME_AVATAR_HINTS: Array<{ keywords: string[]; emoji: string }> = [
  { keywords: ['熊猫', '大熊猫'], emoji: '🐼' },
  { keywords: ['狐狸', '狐'], emoji: '🦊' },
  { keywords: ['雄狮', '狮子', '狮'], emoji: '🦁' },
  { keywords: ['鲸灵', '鲸鱼', '鲸'], emoji: '🐳' },
  { keywords: ['雪鸮', '猫头鹰', '鸮'], emoji: '🦉' },
  { keywords: ['猎豹', '豹'], emoji: '🐆' },
  { keywords: ['螳螂'], emoji: '🦗' },
  { keywords: ['猛虎', '老虎', '虎'], emoji: '🐯' },
  { keywords: ['青蛙', '蛙'], emoji: '🐸' },
  { keywords: ['独角兽'], emoji: '🦄' },
  { keywords: ['龙'], emoji: '🐉' },
  { keywords: ['狼'], emoji: '🐺' },
  { keywords: ['熊'], emoji: '🐻' },
  { keywords: ['猫', '喵'], emoji: '🐱' },
  { keywords: ['狗', '犬', '汪'], emoji: '🐶' },
  { keywords: ['兔'], emoji: '🐰' },
  { keywords: ['鹰'], emoji: '🦅' },
  { keywords: ['企鹅'], emoji: '🐧' },
];

/** 根据玩家/AI名称关键词推断匹配的动物 Emoji 头像 */
export function resolveAnimalAvatarByName(name: string, fallbackEmoji = '🐾'): string {
  for (const rule of ANIMAL_NAME_AVATAR_HINTS) {
    if (rule.keywords.some((kw) => name.includes(kw))) {
      return rule.emoji;
    }
  }
  return fallbackEmoji;
}

/** 排行榜时间筛选范围 */
export type LeaderboardPeriod =
  | 'all'
  | 'today'
  | 'yesterday'
  | 'last3d'
  | 'last7d'
  | 'thisWeek'
  | 'thisMonth';

/** 排行榜排序维度 */
export type LeaderboardSortBy = 'score' | 'wins' | 'winRate' | 'avgScore' | 'games';

/** 排行榜赛制筛选范围 */
export type LeaderboardTeamMode = 'all' | 'ffa' | 'fixed_2v2' | 'boss_hunt';

/** 排行榜赛制筛选展示选项 */
export const LEADERBOARD_TEAM_MODE_OPTIONS: Array<{
  value: LeaderboardTeamMode;
  label: string;
}> = [
  { value: 'all', label: '全部' },
  { value: 'ffa', label: '个人混战' },
  { value: 'fixed_2v2', label: '固定组队' },
  { value: 'boss_hunt', label: '魔王围猎' },
];

/** 排行榜时间筛选展示选项 */
export const LEADERBOARD_PERIOD_OPTIONS: Array<{
  value: LeaderboardPeriod;
  label: string;
  scoreLabel: string;
}> = [
  { value: 'all', label: '全部时间', scoreLabel: '总积分' },
  { value: 'today', label: '今天', scoreLabel: '今日积分' },
  { value: 'yesterday', label: '昨天', scoreLabel: '昨日积分' },
  { value: 'last3d', label: '近三天', scoreLabel: '近3天积分' },
  { value: 'last7d', label: '近七天', scoreLabel: '近7天积分' },
  { value: 'thisWeek', label: '本周', scoreLabel: '本周积分' },
  { value: 'thisMonth', label: '本月', scoreLabel: '本月积分' },
];

/** 排行榜排序维度展示选项 */
export const LEADERBOARD_SORT_OPTIONS: Array<{
  value: LeaderboardSortBy;
  label: string;
}> = [
  { value: 'score', label: '按积分' },
  { value: 'wins', label: '按冠数' },
  { value: 'winRate', label: '按胜率' },
  { value: 'avgScore', label: '按场均' },
  { value: 'games', label: '按场次' },
];

/** 根据客户端 IP 记住的玩家个人资料 */
export interface PlayerProfileInfo {
  ip: string;
  nickname: string | null;
  avatarEmoji: string | null;
  avatarImage?: string | null;
  history: PlayerHistoryRecord | null;
  dex?: PlayerDexProgress | null;
}

/** 终局按开局玩家人数 (2~8) 动态结算的名次积分表（数组下标 0 对应第 1 名，未上榜及破产淘汰均计 0 分） */
export const RANK_SCORE_BY_PLAYERS: Record<number, number[]> = {
  2: [2],
  3: [4, 1],
  4: [5, 2, 1],
  5: [6, 3, 1],
  6: [8, 4, 2, 1],
  7: [9, 5, 2, 1],
  8: [10, 6, 3, 2, 1],
};

/** 固定组队 2v2 模式按参赛队伍数（2 / 3 / 4 队）对应的每名队员名次积分 */
export const TEAM_RANK_SCORE_BY_TEAMS: Record<number, number[]> = {
  2: [3],       // 4 人局（2 队）：第 1 队每人 +3，第 2 队 +0
  3: [6, 3],    // 6 人局（3 队）：第 1 队每人 +6，第 2 队每人 +3，第 3 队 +0
  4: [8, 4, 1], // 8 人局（4 队）：第 1 队每人 +8，第 2 队每人 +4，第 3 队每人 +1，第 4 队 +0
};

/** 默认最高档位（8 人满员局）名次积分映射，保留用于兼容引用 */
export const RANK_SCORE_REWARDS: Record<number, number> = {
  1: 10,
  2: 6,
  3: 3,
  4: 2,
  5: 1,
};

export function getRankRewardList(playerCount: number): Array<{ rank: number; score: number }> {
  const clamped = Math.max(2, Math.min(8, Math.round(playerCount)));
  const arr = RANK_SCORE_BY_PLAYERS[clamped] ?? RANK_SCORE_BY_PLAYERS[8];
  return arr.map((score, idx) => ({ rank: idx + 1, score }));
}

export function getRankRewardScore(
  rank: number,
  playerCount = 8,
  bankrupt = false
): number {
  if (bankrupt || rank < 1) return 0;
  const clamped = Math.max(2, Math.min(8, Math.round(playerCount)));
  const arr = RANK_SCORE_BY_PLAYERS[clamped] ?? RANK_SCORE_BY_PLAYERS[8];
  return arr[rank - 1] ?? 0;
}

export function getTeamRankRewardList(teamCount: number): Array<{ rank: number; score: number }> {
  const clamped = Math.max(2, Math.min(4, Math.round(teamCount)));
  const arr = TEAM_RANK_SCORE_BY_TEAMS[clamped] ?? TEAM_RANK_SCORE_BY_TEAMS[4];
  return arr.map((score, idx) => ({ rank: idx + 1, score }));
}

export function getTeamRankRewardScore(
  teamRank: number,
  teamCount = 4,
  allBankrupt = false
): number {
  if (allBankrupt || teamRank < 1) return 0;
  const clamped = Math.max(2, Math.min(4, Math.round(teamCount)));
  const arr = TEAM_RANK_SCORE_BY_TEAMS[clamped] ?? TEAM_RANK_SCORE_BY_TEAMS[4];
  return arr[teamRank - 1] ?? 0;
}

/** 单局结束时玩家所持有的单只动物快照 */
export interface MatchAnimalSnapshot {
  animalId: string;
  name: string;
  attack: number;
  defense: number;
  bonusAttack: number;
}

/** 单局详情中的每位玩家完整数据 */
export interface MatchPlayerDetail extends RankingEntry {
  ridingAnimalName?: string | null;
  animals?: MatchAnimalSnapshot[];
  completedWordSets?: number;
  jailFreeCards?: number;
  aiPersonality?: AIPersonality;
}

/** 账本数据来源：engine=引擎精确累计 / parsed=历史战报文本估算 */
export type LedgerSource = 'engine' | 'parsed';

/** 单局单人结构化账本（因果归因的数据基础） */
export interface MatchPlayerLedger {
  source: LedgerSource;
  /** 付给对手的过路费/防守费合计（含福祸相依分摊与延迟抵债/破产实付） */
  tollPaidOut: number;
  /** 从对手收到的过路费合计（不含银行发放的丰收祭补贴） */
  tollReceived: number;
  duelWin: number;
  duelLoss: number;
  /** 买兽（含常规购兽、拍卖成交、破产回购）支出 */
  animalSpend: number;
  /** 变卖抵债退现及向对手出售动物所得 */
  animalIncome: number;
  /** 因决斗战败丢坐骑、坐骑掉包卡净战力差及毁兽/夺兽损失的动物战力合计 */
  animalLostPower: number;
  /** 生态套收租触发次数 */
  ecoSetHits: number;
  /** 字牌成组收益 */
  wordBonus: number;
  /** 其他现金净流（奇遇、银行补贴、掠夺金币、保释等未归入上述现金项的收支净额） */
  otherCashNet: number;
}

/** 账本因子名（不含 source），用于累加与归因的类型收口 */
export type LedgerFactor = Exclude<keyof MatchPlayerLedger, 'source'>;

/** 单条归因结论 */
export interface MatchAttribution {
  playerName: string;
  /** 主因（按影响绝对值降序，最多 2 条） */
  reasons: Array<{
    factor: LedgerFactor;
    /** 模板文案，已渲染好 */
    text: string;
    /** 与基准值之差（正数=你更好） */
    delta: number;
    /** 原始战报行，供点击回看 */
    evidence: string[];
  }>;
  /** 一句话结论 */
  summary: string;
}

/** 对局走势单轮主体采样 */
export interface TimelineSubjectSample {
  kind: 'player' | 'team' | 'faction';
  /** 玩家名 / teamId / 'alliance' | 'boss' */
  subject: string;
  assets: number;
  animals: number;
  /** 模式特有：{ bondEnergy } / { crackCount } / { bankruptAllies } */
  extra?: Record<string, number>;
}

/** 对局走势单轮采样快照 */
export interface TimelineSample {
  round: number;
  ts: number;
  subjects: TimelineSubjectSample[];
}

/** 玩家历史对局列表中的单局摘要 */
export interface PlayerMatchSummary {
  matchId: number;
  roomId: string;
  roundCount: number;
  playerCount: number;
  teamMode?: 'ffa' | 'fixed_2v2' | 'boss_hunt';
  winnerName: string | null;
  /** 本局开始时间戳（ms，旧局可能无记录） */
  startedAt?: number | null;
  finishedAt: number;
  /** 本局对局时长（ms，旧局可能无记录） */
  durationMs?: number | null;
  rank: number;
  isAI: boolean;
  scoreEarned: number;
  totalAssets: number;
  animalCount: number;
  cash: number;
  isWinner: boolean;
  bankrupt: boolean;
}

/** 单局完整战报详情 */
export interface MatchDetailRecord {
  id: number;
  roomId: string;
  roundCount: number;
  winAnimalCount: number;
  playerCount: number;
  teamMode?: 'ffa' | 'fixed_2v2' | 'boss_hunt';
  winnerName: string | null;
  /** 本局开始时间戳（ms，旧局可能无记录） */
  startedAt?: number | null;
  finishedAt: number;
  /** 本局对局时长（ms，旧局可能无记录） */
  durationMs?: number | null;
  players: MatchPlayerDetail[];
  highlights: string[];
  /** 本局战报总条数 */
  highlightsTotal?: number;
  /** 是否还有更多未加载的战报记录 */
  hasMoreHighlights?: boolean;
  /** 本局逐玩家结构化账本（key 为 playerName） */
  ledger?: Record<string, MatchPlayerLedger>;
  /** 因果归因结论列表 */
  attribution?: MatchAttribution[];
  /** 逐轮走势采样 */
  timeline?: TimelineSample[];
}

/** 单局战报分页查询响应 */
export interface MatchHighlightsPage {
  matchId: number;
  items: string[];
  total: number;
  offset: number;
  limit: number;
  hasMore: boolean;
  /** 按指定轮次过滤时返回该轮次号 */
  round?: number | null;
}

/** 固定组队 2v2 经济模式（三选一） */
export type TeamEconomyMode = 'separate' | 'emergency_aid' | 'shared_wallet';

/** 固定组队 2v2 经济模式元数据 */
export const TEAM_ECONOMY_MODE_META: Record<
  TeamEconomyMode,
  {
    label: string;
    shortLabel: string;
    badge: string;
    desc: string;
  }
> = {
  separate: {
    label: '💰 各自核算',
    shortLabel: '各自核算',
    badge: '默认',
    desc: '各自管理现金，独立买卖、付租与抵债，风险自担。',
  },
  emergency_aid: {
    label: '🆘 紧急输血',
    shortLabel: '紧急输血',
    badge: '推荐',
    desc: '平时各自管钱；当队友现金不足即将卖兽或破产时，弹窗向在场队友求助，可转出至多 50% 现金救急。',
  },
  shared_wallet: {
    label: '🏦 联合金库',
    shortLabel: '联合金库',
    badge: '共享',
    desc: '开局以 2 倍初始资金合并为队伍共享金库，全队共用同一资金池；比例扣款按存活人数折算人均，缺钱由当前欠债人卖兽抵债或个人破产，存活队友继续使用队库。',
  },
};

export interface GameConfig {
  startingCash: number;
  winAnimalCount: number;
  passStartBonus: number;
  landStartBonus: number;
  sellRefundRate: number; // 默认 0.6
  randomStartCorner?: boolean; // 默认 true：开局掷骰选四个出发角
  randomTurnOrder?: boolean;   // 默认 true：开局随机打乱玩家行动顺序
  dynamicMap?: boolean;        // 默认 true：除南境转盘外，每局随机打乱地形生态与飞跃陷阱位置
  jailTurns?: number;          // 默认 3 回合
  jailCardPrice?: number;      // 向玩家购买出狱券价格，默认 500
  boardAnimalCount?: number;   // 场上投放的动物数量（30 ~ 90），默认 90
  tollMultiplier?: number;     // 过路费倍率（0.5 / 1 / 1.5 / 2），默认 1
  startWithFreeAnimal?: boolean;// 开局赠送 1 只初级坐骑，默认 false
  crossStartLoop?: boolean;    // 默认 true：在西南起点前接入 4 格无事件「十字起点」小转盘
  homeTileBonus?: boolean;     // 默认 false：踩到自家动物领地是否获得微小正反馈（+100金币且该动物攻+50）
  aiSpeed?: 1 | 1.5 | 2 | 3;   // 默认 1：AI 行动与动画倍速（1x / 1.5x / 2x / 3x）
  turnTimeoutSeconds?: number; // 默认 0（不限时）：真人回合行动倒计时秒数（0 / 30 / 45 / 60）
  chanceCardMode?: ChanceCardMode; // 抽奖卡模式：经典 / 困难炼狱 / 混乱互动 / 福利淘金
  ecosystemSynergy?: boolean;  // 默认 false：启用生态套装羁绊（同生态凑3只，过路费+20%上限+200）
  redStarDuelDice?: boolean;   // 默认 false：启用红星决斗拼点波动（双方各投D6×50战力）
  redStarTeamDuel?: boolean;   // 默认 false：启用红星双打组队擂台（2v2，仅 >4 人局生效，与固定组队模式互斥）
  redStarTeamMode?: 'player_choice' | 'random'; // 默认 'player_choice'：玩家自选或系统随机决定单挑/双打
  teamMode?: 'ffa' | 'fixed_2v2' | 'boss_hunt'; // 默认 'ffa'：个人混战；'fixed_2v2' 为 4/6/8 人固定 2v2 组队赛；'boss_hunt' 为 3~6 人魔王围猎
  teamWinAnimalCount?: number; // 固定组队 2v2 模式下的全队获胜目标动物数（默认 16，房主可自设 6~40）
  strategyCards?: boolean;     // 默认 false：启用策略手牌槽（奇遇可获得主动策略卡，每回合投骰前限用1张）
  ecoWeather?: boolean;        // 默认 false：启用全图周期「生态天气/季度事件」（每5轮换季，盘活15种生物标签）
  ecoWeatherRandom?: boolean;  // 默认 true：换季时随机抽取新天气；设为 false 则按 暴雪→烈日→丰收→季风→狩猎 固定顺序轮换
  bankruptBuyback?: boolean;   // 默认 false：启用“破产回购动物”（抵债卖出的动物保留8轮回购权，120%起每2轮+5%，每回合限1只且封顶不可靠赎回获胜）
  enableCashEffectAnim?: boolean; // 默认 false：扣款与过路费弹窗内是否开启天降金币雨/震动特效（弹窗本身始终显示）
  /** 限时回合上限：0 为不限回合（默认），15 / 20 / 30 轮到点按综合积分决出冠军 */
  maxRounds?: number;
  /** 默认 false：启用「悬赏通缉」反滚雪球模式 */
  bountyHunt?: boolean;
  /** 默认 false：固定组队 2v2 同队共享生态套装羁绊 */
  teamSharedSynergy?: boolean;
  /** 固定组队 2v2 经济模式：separate（各自核算）/ emergency_aid（紧急输血）/ shared_wallet（联合金库） */
  teamEconomyMode?: TeamEconomyMode;
  /** 默认 false：固定组队 2v2 踩到队友动物格触发友军补给站（特训/借调坐骑/补给） */
  teamAllyStation?: boolean;
  /** 默认 false：固定组队 2v2 破产队友化为幽灵军师支援且存活队友可付金复活 */
  teamReviveOrGhost?: boolean;
  /** 默认 false：固定组队 2v2 启用羁绊能量槽与三选一合体技 */
  teamBondUltimate?: boolean;
  /** 默认 false：开局领主天赋三选一（轻量肉鸽常驻被动） */
  lordTalents?: boolean;
  /** 默认 false：固定组队 2v2 队内双人职业分工（先锋/大亨/策士/斥候） */
  teamRoles?: boolean;
  /** 默认 false：黑市动物拍卖行（放弃购买无主动物后全场竞价） */
  animalAuction?: boolean;
  /** 默认 false：盲盒迷雾探险（开局隐藏无主动物真容，首探翻牌享 8 折） */
  fogExploration?: boolean;
  /** 魔王围猎专属：默认 true，勇者开局配发 1 只低阶初始坐骑（220~360 攻） */
  bossStarterMounts?: boolean;
  /** 魔王围猎专属：默认 true，破产勇者回合自动幽灵祝福盟友且 1v2 支持付金复活 1 次 */
  bossGhostSupport?: boolean;
  /** 魔王围猎专属：默认 true，魔王高攻霸体防护（锁本命兽王/同轮限破甲1次/25%减租封顶900） */
  bossArmorShield?: boolean;
  /** 固定组队 2v2 模式下自定义各队颜色顺序（长度 4、互不重复，默认 ['blue','red','yellow','green']） */
  teamColors?: TeamId[];
  /** 魔王围猎专属：勇者联盟队色（默认 'blue'，可选蓝/红/黄/绿/橙/青/粉，与魔王暗紫区分） */
  bossAllianceTeamColor?: TeamId;
}

/** 悬赏通缉模式局内状态 */
export interface BountyState {
  targetPlayerId: string | null;
  targetTeamId: TeamId | null;
  targetLabel: string;
  reward: number;
  startedRound: number;
  lastAccruedRound: number;
  cooldownUntilRound?: number;
  /** 每次新挂出通缉令时递增的全局序号，驱动前端一次性登场动画 */
  issuedSeq?: number;
  /** 挂出通缉令时目标拥有的动物总数 */
  targetAnimalCount?: number;
  /** 挂出通缉令时领先第二名的动物数 */
  leadCount?: number;
}

export type EcoWeatherId = 'blizzard' | 'drought' | 'harvest' | 'monsoon' | 'night_hunt';

export interface HuntingStarMutation {
  nodeId: string;
  newStarColor: 'red' | 'black';
  originalType: TileType;
  originalName: string;
  order: number;
}

export interface WeatherTileMutation {
  nodeId: string;
  originalType: TileType;
  originalName: string;
  order: number;
}

export interface EcoWeatherState {
  currentId: EcoWeatherId;
  startedRound: number;
  nextSwitchRound: number;
  cycleIndex: number;
  history: EcoWeatherId[];
  /** 暗夜狩猎季期间全图临时异变的星格清单（换季后即刻还原） */
  huntingMutations?: HuntingStarMutation[];
  /** 刚结束暗夜狩猎季切走时记录刚刚被还原的格位列表（供前端播放整体还原动画） */
  lastExitedMutations?: HuntingStarMutation[];
  /** 每次进入或退出暗夜狩猎季自增，用于驱动前端一次性变身/恢复演出 */
  mutationSeq?: number;
  /** 狂风季风季期间全图临时异变为顺风奇遇格的清单（换季后即刻还原） */
  monsoonMutations?: WeatherTileMutation[];
  /** 刚结束狂风季风季切走时记录刚刚被还原的格位列表 */
  lastExitedMonsoonMutations?: WeatherTileMutation[];
  /** 每次进入或退出狂风季风季自增 */
  monsoonMutationSeq?: number;
}

/** 全局默认对局配置（供建房初始化、持久化兜底与重置默认复用） */
export const DEFAULT_GAME_CONFIG: GameConfig = {
  startingCash: 3000,
  winAnimalCount: 10,
  passStartBonus: 500,
  landStartBonus: 800,
  sellRefundRate: 0.6,
  randomStartCorner: true,
  randomTurnOrder: true,
  dynamicMap: true,
  jailTurns: 3,
  jailCardPrice: 500,
  boardAnimalCount: 90,
  tollMultiplier: 1,
  startWithFreeAnimal: false,
  crossStartLoop: true,
  homeTileBonus: false,
  aiSpeed: 1,
  turnTimeoutSeconds: 0,
  chanceCardMode: 'classic',
  ecosystemSynergy: false,
  redStarDuelDice: false,
  redStarTeamDuel: false,
  redStarTeamMode: 'player_choice',
  teamMode: 'ffa',
  teamColors: [...DEFAULT_TEAM_COLOR_ORDER],
  teamWinAnimalCount: 16,
  strategyCards: false,
  ecoWeather: false,
  ecoWeatherRandom: true,
  bankruptBuyback: false,
  enableCashEffectAnim: false,
  maxRounds: 0,
  bountyHunt: false,
  teamSharedSynergy: false,
  teamEconomyMode: 'separate',
  teamAllyStation: false,
  teamReviveOrGhost: false,
  teamBondUltimate: false,
  lordTalents: false,
  teamRoles: false,
  animalAuction: false,
  fogExploration: false,
  bossStarterMounts: true,
  bossGhostSupport: true,
  bossArmorShield: true,
  bossAllianceTeamColor: 'blue',
};

const VALID_CHANCE_MODES = new Set<ChanceCardMode>(['classic', 'hardcore', 'chaos', 'welfare']);
const VALID_TOLL_MULTIPLIERS = new Set([0.5, 1, 1.5, 2]);
const VALID_AI_SPEEDS = new Set([1, 1.5, 2, 3]);
const VALID_TIMEOUTS = new Set([0, 30, 45, 60]);
const VALID_MAX_ROUNDS = new Set([0, 15, 18, 20, 22, 24, 30]);
/** 魔王围猎模式下允许的限时轮数档位（禁止选择不限轮数） */
export const BOSS_HUNT_VALID_MAX_ROUNDS = [18, 20, 22, 24, 30] as const;
const VALID_BOSS_HUNT_MAX_ROUNDS = new Set<number>(BOSS_HUNT_VALID_MAX_ROUNDS);
const VALID_TEAM_ECONOMY_MODES = new Set<TeamEconomyMode>([
  'separate',
  'emergency_aid',
  'shared_wallet',
]);

/** 对任意局部对局配置补丁做范围约束与类型兜底 */
export function sanitizeGameConfig(
  patch?: Partial<GameConfig> | null,
  base: GameConfig = DEFAULT_GAME_CONFIG
): GameConfig {
  const src = patch ?? {};
  const startingCashRaw = Number(src.startingCash ?? base.startingCash);
  const winAnimalRaw = Number(src.winAnimalCount ?? base.winAnimalCount);
  const teamWinAnimalRaw = Number(src.teamWinAnimalCount ?? base.teamWinAnimalCount ?? 16);
  const boardAnimalRaw = Number(src.boardAnimalCount ?? base.boardAnimalCount ?? 90);
  const jailTurnsRaw = Number(src.jailTurns ?? base.jailTurns ?? 3);
  const nextTollMult = Number(src.tollMultiplier ?? base.tollMultiplier ?? 1);
  const nextMode = (src.chanceCardMode ?? base.chanceCardMode ?? 'classic') as ChanceCardMode;
  const nextSpeed = Number(src.aiSpeed ?? base.aiSpeed ?? 1);
  const nextTimeout = Number(src.turnTimeoutSeconds ?? base.turnTimeoutSeconds ?? 0);
  const nextMaxRounds = Number(src.maxRounds ?? base.maxRounds ?? 0);
  const rawTeamMode = src.teamMode ?? base.teamMode;
  const nextTeamMode: GameConfig['teamMode'] =
    rawTeamMode === 'fixed_2v2' || rawTeamMode === 'boss_hunt' ? rawTeamMode : 'ffa';
  const isBossHunt = nextTeamMode === 'boss_hunt';
  const isFixedTeam = nextTeamMode === 'fixed_2v2';
  // 魔王围猎禁止选择不限轮数，必须从 18/20/22/24/30 轮中选择（切入时默认 20 轮，由房间再按人数对齐推荐值；切出时若未显式指定则归位 0 不限）
  const sanitizedMaxRounds = isBossHunt
    ? src.teamMode === 'boss_hunt' && base.teamMode !== 'boss_hunt' && src.maxRounds === undefined
      ? 20
      : VALID_BOSS_HUNT_MAX_ROUNDS.has(nextMaxRounds)
        ? nextMaxRounds
        : 20
    : base.teamMode === 'boss_hunt' && src.teamMode && src.teamMode !== 'boss_hunt' && src.maxRounds === undefined
      ? 0
      : VALID_MAX_ROUNDS.has(nextMaxRounds)
        ? nextMaxRounds
        : 0;
  const rawTeamEconomyMode = (src.teamEconomyMode ?? base.teamEconomyMode ?? 'separate') as TeamEconomyMode;
  // 从其他赛制切入魔王围猎时默认启用紧急输血；切回混战时归位各自核算
  const nextTeamEconomyMode: TeamEconomyMode = isBossHunt
    ? src.teamMode === 'boss_hunt' && base.teamMode !== 'boss_hunt' && !src.teamEconomyMode
      ? 'emergency_aid'
      : VALID_TEAM_ECONOMY_MODES.has(rawTeamEconomyMode)
        ? rawTeamEconomyMode
        : 'emergency_aid'
    : isFixedTeam && VALID_TEAM_ECONOMY_MODES.has(rawTeamEconomyMode)
      ? rawTeamEconomyMode
      : 'separate';
  const nextEcosystemSynergy = Boolean(src.ecosystemSynergy ?? base.ecosystemSynergy ?? false);
  const nextTeamRoles =
    isFixedTeam
      ? Boolean(src.teamRoles ?? base.teamRoles ?? false)
      : false;
  const nextTeamBondUltimate =
    isFixedTeam
      ? Boolean(src.teamBondUltimate ?? base.teamBondUltimate ?? false)
      : false;
  // 固定 2v2 开启队内双人职业分工或处于魔王围猎赛制时，自动关闭开局领主天赋三选一
  const nextLordTalents =
    isBossHunt || (isFixedTeam && nextTeamRoles)
      ? false
      : Boolean(src.lordTalents ?? base.lordTalents ?? false);
  const minBoardAnimals = isBossHunt ? 60 : 30;

  const sanitized: GameConfig = {
    ...base,
    ...src,
    startingCash: Number.isFinite(startingCashRaw)
      ? Math.max(1000, Math.min(15000, Math.round(startingCashRaw)))
      : DEFAULT_GAME_CONFIG.startingCash,
    winAnimalCount: Number.isFinite(winAnimalRaw)
      ? Math.max(3, Math.min(25, Math.round(winAnimalRaw)))
      : DEFAULT_GAME_CONFIG.winAnimalCount,
    teamMode: nextTeamMode,
    teamWinAnimalCount: Number.isFinite(teamWinAnimalRaw)
      ? Math.max(6, Math.min(40, Math.round(teamWinAnimalRaw)))
      : (DEFAULT_GAME_CONFIG.teamWinAnimalCount ?? 16),
    boardAnimalCount: Number.isFinite(boardAnimalRaw)
      ? Math.max(minBoardAnimals, Math.min(90, Math.round(boardAnimalRaw)))
      : 90,
    jailTurns: Number.isFinite(jailTurnsRaw)
      ? Math.max(1, Math.min(5, Math.round(jailTurnsRaw)))
      : 3,
    tollMultiplier: VALID_TOLL_MULTIPLIERS.has(nextTollMult) ? nextTollMult : 1,
    chanceCardMode: VALID_CHANCE_MODES.has(nextMode) ? nextMode : 'classic',
    randomStartCorner: (src.randomStartCorner ?? base.randomStartCorner ?? true) !== false,
    randomTurnOrder: (src.randomTurnOrder ?? base.randomTurnOrder ?? true) !== false,
    dynamicMap: (src.dynamicMap ?? base.dynamicMap ?? true) !== false,
    crossStartLoop: (src.crossStartLoop ?? base.crossStartLoop ?? true) !== false,
    startWithFreeAnimal: Boolean(src.startWithFreeAnimal ?? base.startWithFreeAnimal ?? false),
    homeTileBonus: Boolean(src.homeTileBonus ?? base.homeTileBonus ?? false),
    ecosystemSynergy: nextEcosystemSynergy,
    redStarDuelDice: Boolean(src.redStarDuelDice ?? base.redStarDuelDice ?? false),
    // 固定组队 2v2 与魔王围猎下默认直接按阵营对战，与混战红星双打开关互斥
    redStarTeamDuel:
      isFixedTeam || isBossHunt
        ? false
        : Boolean(src.redStarTeamDuel ?? base.redStarTeamDuel ?? false),
    redStarTeamMode:
      (src.redStarTeamMode ?? base.redStarTeamMode) === 'random' ? 'random' : 'player_choice',
    // 魔王围猎依赖魔王回合暗影摸牌与战术博弈，默认强制开启策略手牌
    strategyCards: isBossHunt ? true : Boolean(src.strategyCards ?? base.strategyCards ?? false),
    ecoWeather: Boolean(src.ecoWeather ?? base.ecoWeather ?? false),
    ecoWeatherRandom: (src.ecoWeatherRandom ?? base.ecoWeatherRandom ?? true) !== false,
    bankruptBuyback: Boolean(src.bankruptBuyback ?? base.bankruptBuyback ?? false),
    enableCashEffectAnim: Boolean(
      src.enableCashEffectAnim ?? base.enableCashEffectAnim ?? false
    ),
    maxRounds: sanitizedMaxRounds,
    // 魔王围猎自动关闭悬赏通缉，避免单 Boss 常驻通缉送钱
    bountyHunt: isBossHunt ? false : Boolean(src.bountyHunt ?? base.bountyHunt ?? false),
    // 共享生态套装羁绊依赖生态套装总开关，总开关关闭时同步关闭避免误导界面
    teamSharedSynergy: nextEcosystemSynergy
      ? Boolean(src.teamSharedSynergy ?? base.teamSharedSynergy ?? false)
      : false,
    teamEconomyMode: nextTeamEconomyMode,
    teamAllyStation: isFixedTeam ? Boolean(src.teamAllyStation ?? base.teamAllyStation ?? false) : false,
    teamReviveOrGhost: Boolean(src.teamReviveOrGhost ?? base.teamReviveOrGhost ?? false),
    teamBondUltimate: nextTeamBondUltimate,
    lordTalents: nextLordTalents,
    teamRoles: nextTeamRoles,
    animalAuction: Boolean(src.animalAuction ?? base.animalAuction ?? false),
    fogExploration: Boolean(src.fogExploration ?? base.fogExploration ?? false),
    bossStarterMounts: (src.bossStarterMounts ?? base.bossStarterMounts ?? true) !== false,
    bossGhostSupport: (src.bossGhostSupport ?? base.bossGhostSupport ?? true) !== false,
    bossArmorShield: (src.bossArmorShield ?? base.bossArmorShield ?? true) !== false,
    bossAllianceTeamColor: TEAM_IDS.includes(
      (src.bossAllianceTeamColor ?? base.bossAllianceTeamColor ?? 'blue') as TeamId
    )
      ? ((src.bossAllianceTeamColor ?? base.bossAllianceTeamColor ?? 'blue') as TeamId)
      : 'blue',
    teamColors: sanitizeTeamColors(src.teamColors, base.teamColors),
    aiSpeed: (VALID_AI_SPEEDS.has(nextSpeed) ? nextSpeed : 1) as 1 | 1.5 | 2 | 3,
    turnTimeoutSeconds: VALID_TIMEOUTS.has(nextTimeout) ? nextTimeout : 0,
  };
  delete (sanitized as unknown as Record<string, unknown>).teamEmergencyAid;
  return sanitized;
}

export const CHANCE_MODE_LABELS: Record<
  ChanceCardMode,
  { name: string; badge: string; desc: string }
> = {
  classic: { name: '经典均衡', badge: '🎲 经典', desc: '奖励、互动、惩罚分布均衡' },
  hardcore: { name: '困难炼狱', badge: '😈 困难罚多', desc: '罚税/坐监/降攻/换回转盘等高压惩罚占比暴增' },
  chaos: { name: '混乱大乱斗', badge: '🎭 高能互动', desc: '换坐骑/送进转盘/劫首富/红星卡大幅翻倍' },
  welfare: { name: '淘金福利', badge: '💰 轻松爽玩', desc: '高额赏金/集字/加攻大幅提升，几乎无恶性惩罚' },
};

export interface GameConfigPreset {
  id: string;
  label: string;
  desc: string;
  patch: Partial<GameConfig>;
}

export const GAME_CONFIG_PRESETS: GameConfigPreset[] = [
  {
    id: 'standard',
    label: '⚖️ 标准竞技',
    desc: '经典均衡配置，90只动物全图探索',
    patch: {
      startingCash: 3000,
      winAnimalCount: 10,
      boardAnimalCount: 85,
      tollMultiplier: 1,
      jailTurns: 3,
      startWithFreeAnimal: false,
      chanceCardMode: 'classic',
    },
  },
  {
    id: 'blitz',
    label: '⚡ 极速爽局',
    desc: '高资金+送初始坐骑+6只即胜，快速节奏',
    patch: {
      startingCash: 4500,
      winAnimalCount: 6,
      boardAnimalCount: 70,
      tollMultiplier: 1,
      jailTurns: 2,
      startWithFreeAnimal: true,
      chanceCardMode: 'welfare',
    },
  },
  {
    id: 'hardcore',
    label: '🔥 炼狱高压',
    desc: '1.5倍路费+低启动金+困难高惩罚抽奖池',
    patch: {
      startingCash: 2200,
      winAnimalCount: 10,
      boardAnimalCount: 65,
      tollMultiplier: 1.5,
      jailTurns: 4,
      startWithFreeAnimal: false,
      chanceCardMode: 'hardcore',
    },
  },
  {
    id: 'chaos',
    label: '🎭 混乱互殴',
    desc: '开局直接配坐骑+90动物+高能互动抽奖卡',
    patch: {
      startingCash: 3500,
      winAnimalCount: 12,
      boardAnimalCount: 90,
      tollMultiplier: 1.5,
      jailTurns: 3,
      startWithFreeAnimal: true,
      chanceCardMode: 'chaos',
    },
  },
  {
    id: 'timed_sprint',
    label: '⏱️ 20轮积分冲刺',
    desc: '限20轮综合积分定胜负+悬赏通缉+策略手牌+生态天气',
    patch: {
      startingCash: 3500,
      maxRounds: 20,
      bountyHunt: true,
      ecosystemSynergy: true,
      strategyCards: true,
      ecoWeather: true,
      redStarDuelDice: true,
    },
  },
  {
    id: 'team_tactics',
    label: '🤝 2v2战术全开',
    desc: '固定2v2全增强包+双人职业分工+悬赏通缉',
    patch: {
      teamMode: 'fixed_2v2',
      startingCash: 3500,
      teamWinAnimalCount: 16,
      ecosystemSynergy: true,
      teamSharedSynergy: true,
      teamEconomyMode: 'emergency_aid',
      teamAllyStation: true,
      teamReviveOrGhost: true,
      teamRoles: true,
      lordTalents: false,
      bountyHunt: true,
      redStarDuelDice: true,
      strategyCards: true,
    },
  },
  {
    id: 'rogue_auction',
    label: '🎭 肉鸽盲盒拍卖',
    desc: '领主天赋3选1+黑市拍卖行+盲盒迷雾+生态羁绊+策略卡',
    patch: {
      startingCash: 3500,
      winAnimalCount: 10,
      lordTalents: true,
      animalAuction: true,
      fogExploration: true,
      ecosystemSynergy: true,
      strategyCards: true,
      redStarDuelDice: true,
    },
  },
];

export interface RoomEmoteEvent {
  id: string;
  playerId: string;
  playerName: string;
  avatarImage?: string;
  emote: string;
  label: string;
  text?: string;
  isSpectator?: boolean;
  timestamp: number;
}

export const ROOM_EMOTES: Array<{ emote: string; label: string }> = [
  { emote: '👏', label: '漂亮！' },
  { emote: '😈', label: '哈哈踩雷' },
  { emote: '🔥', label: '来单挑啊' },
  { emote: '😭', label: '放我一马' },
  { emote: '💸', label: '破产边缘' },
  { emote: '🎉', label: '欧皇降临' },
];

export const ROOM_QUICK_CHATS: string[] = [
  // 第 1 批：对局战况与热梗
  '手气绝了！',
  '别踩我蓝鲸！',
  '这波要翻盘！',
  '稳住别进转盘',
  '红星来战！',
  '大佬求放过',
  // 第 2 批：策略博弈与防御
  '收手吧全踩满了！',
  '免路费护身符在手',
  '留张单双骰防一手',
  '敢不敢再掷一次？',
  '生态羁绊已凑齐！',
  '欢迎光临小动物园',
  // 第 3 批：五色星辰与生态天气
  '蓝星给我冲！',
  '半价黄星真香！',
  '进监狱冷静一下~',
  '暴雪天走不动啦',
  '丰收季过路费起飞',
  '坐骑神力觉醒！',
  // 第 4 批：催促与搞怪调侃
  '快投骰子别犹豫！',
  '这把全靠AI带飞',
  '差点就破产了！',
  '借你吉言买大兽',
  '魔鬼转盘出不去啦',
  '下轮一定赢回来',
];

export interface TollPassiveTag {
  emoji: string;
  label: string;
  accentColor: string;
  tone: 'boost' | 'discount';
}

export interface TollEvent {
  payerId: string;
  payerName: string;
  payerEmoji: string;
  payerAvatarImage?: string;
  payerColor: string;
  ownerId: string;
  ownerName: string;
  ownerEmoji: string;
  ownerAvatarImage?: string;
  ownerColor: string;
  animalId: string;
  animalName: string;
  tileName: string;
  amount: number;
  /** 触发的天赋/团队职业过路费修正标签 */
  passiveTags?: TollPassiveTag[];
}

export type SpecialMoveKind =
  | 'fly_animal'   // ✈️ 直飞指定动物/主线格
  | 'trap_fly'     // 🌀 机关/出口凌空飞跃
  | 'devil_loop'   // 😈 送进南境魔鬼转盘
  | 'goto_jail'    // 🚔 押送入狱
  | 'swap';        // 🔄 双人互换位置

export interface SpecialMoveVisual {
  kind: SpecialMoveKind;
  playerId: string;
  fromNodeId: string;
  toNodeId: string;
  label?: string;
  partnerId?: string;
  partnerFromNodeId?: string;
  partnerToNodeId?: string;
}

export interface LastStepResult {
  actionSeq?: number; // 递增序列号，方便前端识别每次新的投骰/移动动画
  dicePlayerId?: string;
  diceValue?: number;
  diceValues?: number[];
  diceSubtitle?: string;
  forkDiceValue?: number;
  startCornerDiceValue?: number;
  chosenCornerId?: string;
  pathTaken?: string[];
  specialMoves?: SpecialMoveVisual[];
  starScan?: StarScanPlan;
  tollEvent?: TollEvent;
  battleSummary?: {
    attackerId: string;
    defenderId: string;
    attackerTeamId?: TeamId;
    defenderTeamId?: TeamId;
    attackerAnimalId: string;
    defenderAnimalId: string;
    attackerPower: number;
    defenderPower: number;
    winnerId: string | null; // null 表示平局无事发生
    attackerBasePower?: number;
    defenderBasePower?: number;
    attackerDice?: number;
    attackerDiceRerollFrom?: number;
    attackerDiceMult?: number;
    defenderDice?: number;
    defenderDiceRerollFrom?: number;
    defenderDiceMult?: number;
    bondAssaultBonus?: number;
    passiveRewards?: BattlePassiveReward[];
    teamBattle?: {
      attackerAllyId?: string;
      attackerAllyName?: string;
      attackerAllyEmoji?: string;
      attackerAllyAvatarImage?: string;
      attackerAllyColor?: string;
      attackerAllyAnimalId?: string;
      attackerAllyBasePower?: number;
      attackerAllyDice?: number;
      attackerAllyDiceRerollFrom?: number;
      defenderAllyId?: string;
      defenderAllyName?: string;
      defenderAllyEmoji?: string;
      defenderAllyAvatarImage?: string;
      defenderAllyColor?: string;
      defenderAllyAnimalId?: string;
      defenderAllyBasePower?: number;
      defenderAllyDice?: number;
      defenderAllyDiceRerollFrom?: number;
      attackerSynergyBonus: number;
      attackerSynergyLabels: string[];
      defenderSynergyBonus: number;
      defenderSynergyLabels: string[];
      attackerMousePenalty?: number;
      defenderMousePenalty?: number;
      attackerPairBonus?: number;
      defenderPairBonus?: number;
      winningSide: 'attacker' | 'defender' | null;
      allyRewardCash?: number;
      allyBonusAttack?: number;
      isBalanceExhibition?: boolean;
      isFixedTeamDuel?: boolean;
      attackerTeamId?: TeamId;
      defenderTeamId?: TeamId;
      bondAssaultBonus?: number;
      /** 魔王围猎 2v1 决斗专属标识 */
      isBossHuntDuel?: boolean;
      bossPressureAtk?: number;
      bossCracked?: boolean;
      bossCrackBountyTotal?: number;
      bossCrackRewardSuppressed?: boolean;
    };
  };
  floatingNotice?: {
    id: string;
    text: string;
    tone: 'good' | 'bad' | 'neutral' | 'gold';
    /** 按玩家 ID 区分的多视角飘字提示（未匹配时回退上面的默认 text / tone） */
    variants?: Array<{
      playerId: string;
      text: string;
      tone: 'good' | 'bad' | 'neutral' | 'gold';
    }>;
  };
}

export interface CashChangeItem {
  id: string;
  playerId: string;
  playerName: string;
  playerEmoji: string;
  playerAvatarImage?: string;
  playerColor: string;
  delta: number; // 正为进账，负为扣费
  balanceAfter: number;
  reason: string;
}

export interface RecentCashChanges {
  seq: number;
  linkedActionSeq?: number; // 若由投骰/位移步骤同时产生，关联对应的 actionSeq 以便前端走完再扣钱
  items: CashChangeItem[];
}

export type TeamBondUltimateKind = 'assault' | 'aegis' | 'dividend';

export interface TeamBondTeamState {
  /** 当前羁绊能量（0 ~ 100） */
  energy: number;
  /** 最近累计常规充能的大轮次（用于每大轮常规软上限） */
  roundGainRound?: number;
  /** 本大轮已累计常规充能值 */
  roundGainTotal?: number;
  /** 每名队员最近一次触发「互踩队友领地」充能的大轮次（每人每轮限 1 次） */
  allyTileGainByPlayer?: Record<string, number>;
  /** 每名队员最近一次触发「友军补给站额外充能」的大轮次（每人每轮限 1 次） */
  allyStationGainByPlayer?: Record<string, number>;
  /** 每名队员最近一次触发「黑星换乘」充能的大轮次（每人每轮限 1 次） */
  blackStarGainByPlayer?: Record<string, number>;
  /** 本队最近一次触发「紧急输血」充能的大轮次（每轮限 1 次） */
  emergencyAidGainRound?: number;
  /** 释放合体技后冷却截止大轮次（state.round < cooldownUntilRound 时不可释放且不接收常规充能） */
  cooldownUntilRound?: number;
  /** 【绝对防线】是否处于激活状态 */
  aegisActive?: boolean;
  /** 开启【绝对防线】的释放者 ID（持续至该玩家下一次回合开始前解除） */
  aegisOwnerPlayerId?: string;
  /** 本次【绝对防线】期间实际拦下敌方过路费/单点策略卡/狙击/干扰/突袭的次数 */
  aegisBlockedCount?: number;
}

export type PassiveTriggerSourceKind = 'lord_talent' | 'team_role' | 'team_bond';

export interface PassiveTriggerItem {
  id: string;
  sourceKind: PassiveTriggerSourceKind;
  sourceId: LordTalentId | TeamRoleId | 'team_bond' | TeamBondUltimateKind;
  playerId: string;
  playerName: string;
  playerEmoji: string;
  playerAvatarImage?: string;
  playerColor: string;
  targetPlayerId?: string;
  targetPlayerName?: string;
  badgeEmoji: string;
  badgeName: string;
  accentColor: string;
  effectText: string;
  /** toast：显示在非阻塞微横幅流并点亮徽章；inline_only：已在主弹窗原位展示，仅点亮玩家栏徽章 */
  displayMode: 'toast' | 'inline_only';
  /** 仅羁绊充能使用：所属队伍 ID、本次充能增量、充能后总能量及来源作用域 */
  teamId?: TeamId;
  bondDelta?: number;
  bondEnergyAfter?: number;
  bondScope?: 'action' | 'round_sync';
}

export interface RecentPassiveTriggers {
  seq: number;
  linkedActionSeq?: number;
  items: PassiveTriggerItem[];
}

export interface BattlePassiveReward {
  playerId: string;
  playerName: string;
  emoji: string;
  badgeName: string;
  accentColor: string;
  text: string;
}

export interface PowerUpSummary {
  animalId: string;
  animalName: string;
  delta: number;
  prevPower: number;
  newPower: number;
  sourceLabel: string;
  /** 若由他人指定狙击削弱，标注受击玩家 */
  targetPlayerId?: string;
  targetPlayerName?: string;
}

export interface StealAnimalSummary {
  starColor: 'blue' | 'yellow' | 'swap';
  animalId: string;
  animalName: string;
  animalAttack: number;
  animalDefense: number;
  victimId?: string;
  victimName?: string;
  victimEmoji?: string;
  victimAvatarImage?: string;
  victimColor?: string;
  paidPrice: number;
  sourceLabel: string;
  swappedAnimalId?: string;
  swappedAnimalName?: string;
  swappedAnimalAttack?: number;
  swappedAnimalDefense?: number;
}

export interface KillMountSummary {
  animalId: string;
  animalName: string;
  prevPower: number;
  sourceLabel: string;
  returnedToWild: boolean;
  isRiding?: boolean;
  targetPlayerId?: string;
  targetPlayerName?: string;
  targetPlayerEmoji?: string;
  targetPlayerAvatarImage?: string;
  targetPlayerColor?: string;
}

export interface NullifySummary {
  attackerId: string;
  attackerName: string;
  attackerEmoji: string;
  attackerAvatarImage?: string;
  attackerColor: string;
  actionTitle: string;
  actionEmoji: string;
  actionSummary: string;
}

export interface CashRaidSummary {
  victimId: string;
  victimName: string;
  victimEmoji: string;
  victimAvatarImage?: string;
  victimColor: string;
  amount: number;
  victimCashAfter: number;
  raiderCashAfter: number;
  sourceLabel: string;
}

export type ControlEffectKind =
  | 'slow_curse'
  | 'freeze_turn'
  | 'swap_position'
  | 'banish_loop'
  | 'fate_bond';

export interface ControlEffectSummary {
  kind: ControlEffectKind;
  targetId: string;
  targetName: string;
  targetEmoji: string;
  targetAvatarImage?: string;
  targetColor: string;
  sourceLabel: string;
  effectBadge: string;
  fromTileName?: string;
  toTileName?: string;
}

export interface MountSwitchSummary {
  newAnimalId: string;
  newAnimalName: string;
  newPower: number;
  prevAnimalId?: string;
  prevAnimalName?: string;
  prevPower?: number;
  sourceLabel: string;
}

export interface TeamBondUltimateMember {
  playerId: string;
  name: string;
  avatarEmoji: string;
  avatarImage?: string;
  color: string;
  animalId?: string;
  cashDelta?: number;
}

export interface TeamBondUltimateSummary {
  kind: TeamBondUltimateKind;
  teamId: TeamId;
  /** 施法队成员（主施法者排第 1，存活队友排第 2） */
  members: TeamBondUltimateMember[];
  /** 联合突袭专属字段 */
  targetTeamId?: TeamId;
  targetMembers?: TeamBondUltimateMember[];
  assaultFormat?: '2v2' | '1v1';
  assaultBonus?: number;
  /** 绝对防线专属字段 */
  aegisDurationLabel?: string;
  /** 领地分红专属字段 */
  dividendTotal?: number;
  dividendAnimalCount?: number;
  dividendEcoSetCount?: number;
  dividendIsSharedWallet?: boolean;
  dividendIsSoloAdjusted?: boolean;
  dividendCapped?: boolean;
}

export interface PublicBroadcast {
  seq: number;
  linkedActionSeq?: number;
  actorId: string;
  actorName: string;
  actorEmoji: string;
  actorAvatarImage?: string;
  actorColor: string;
  title: string;
  /** 面向全场的第三人称文案（用“他”指代当事人） */
  detail: string;
  /** 当事玩家本人视角的第二人称文案（用“你”），缺省时直接使用 detail */
  selfDetail?: string;
  tone: 'battle' | 'good' | 'bad' | 'chance' | 'neutral';
  animalId?: string;
  /** 可选受众限定：若指定，仅列表内玩家展示该条公共播报；缺省则全员可见 */
  audiencePlayerIds?: string[];
  battleSummary?: LastStepResult['battleSummary'];
  powerUpSummary?: PowerUpSummary;
  stealAnimalSummary?: StealAnimalSummary;
  killMountSummary?: KillMountSummary;
  nullifySummary?: NullifySummary;
  cashRaidSummary?: CashRaidSummary;
  controlEffectSummary?: ControlEffectSummary;
  mountSwitchSummary?: MountSwitchSummary;
  teamBondUltimateSummary?: TeamBondUltimateSummary;
}

export interface BossHuntRuntimeState {
  /** 勇者联盟已成功破甲击败魔王的累计次数 */
  crackCount: number;
  /** 上一次触发破甲赏金的大轮次（同一大轮内至多触发 1 次破甲吐赏金） */
  lastCrackRound: number;
  /** 合围夺冠所需的最低破甲次数 */
  requiredCracks: number;
  /** 勇者联盟合围夺冠所需的合计动物数 */
  animalGoal: number;
  /** 本局 2v1 决斗中魔王享有的固有威压加攻 */
  pressureAtk: number;
}

export interface GameState {
  roomId: string;
  round: number;
  currentPlayerIndex: number;
  phase: TurnPhase;
  config: GameConfig;
  players: PlayerState[];
  /** 固定组队 2v2 联合金库模式下每队的实时共享资金池（魔王围猎共享金库亦复用 'blue' 池） */
  teamWallets?: Partial<Record<TeamId, number>>;
  /** 固定组队 2v2 羁绊能量槽与合体技状态 */
  teamBondStates?: Partial<Record<TeamId, TeamBondTeamState>>;
  /** 魔王围猎模式局内进度与破甲状态 */
  bossHuntState?: BossHuntRuntimeState;
  mapNodes?: MapNode[]; // 每局动态生成的棋盘节点拓扑（为空时兜底使用全局 MAP_NODES）
  board: Record<string, BoardTileState>; // nodeId -> tile state
  pendingAction: PendingAction | null;
  /** 并发抵债队列（如福祸相依契约导致两人同时现金不足时排队清算） */
  pendingDebtQueue?: PendingDebt[];
  lastStep: LastStepResult | null;
  recentCashChanges?: RecentCashChanges | null;
  recentPassiveTriggers?: RecentPassiveTriggers | null;
  publicBroadcast?: PublicBroadcast | null;
  logs: GameLogEntry[];
  rankings: RankingEntry[] | null;
  winnerId: string | null;
  /** 固定组队 2v2 模式获胜队伍 ID */
  winnerTeamId?: TeamId | null;
  /** 获胜结束原因：凑齐动物数 / 全员淘汰 / 限时回合积分赛到点 */
  winReason?: 'animal_count' | 'elimination' | 'round_limit';
  /** 悬赏通缉状态 */
  bounty?: BountyState | null;
  ecoWeather?: EcoWeatherState;
  turnDeadlineAt?: number | null; // 当前真人回合行动截止时间戳（ms），0/null 表示无倒计时
  /** 本局开始时间戳（ms） */
  startedAt?: number;
  /** 本局结束时间戳（ms，进入 GAME_OVER 时记录） */
  finishedAt?: number;
  /** 本局逐玩家结构化账本（key 为 playerId），随房间快照持久化，进行中广播裁剪 */
  ledgerByPlayer?: Record<string, MatchPlayerLedger>;
  /** 逐轮走势采样，随房间快照持久化，进行中广播裁剪 */
  timeline?: TimelineSample[];
  /** 终局落库后回填的 match_history.id */
  matchId?: number;
}

export interface LobbyPlayerSlot {
  id: string;
  name: string;
  avatarEmoji: string;
  /** 玩家上传的自定义静态头像 DataURL（可选，展示优先于 avatarEmoji） */
  avatarImage?: string;
  color: string;
  /** 固定组队 2v2 模式下的大厅分队 */
  teamId?: TeamId;
  /** 魔王围猎模式下是否被指定为大魔王 */
  isBoss?: boolean;
  isAI: boolean;
  isLocalHuman: boolean;
  aiPersonality?: AIPersonality;
  socketId: string | null;
  ready: boolean;
  connected: boolean;
}

export interface SpectatorInfo {
  id: string;
  name: string;
  avatarEmoji: string;
  avatarImage?: string;
}

/** 个人混战(ffa)下真人玩家之间请求互换代表色的待确认状态 */
export interface ColorSwapRequest {
  id: string;
  requesterSlotId: string;
  requesterName: string;
  requesterEmoji: string;
  requesterAvatarImage?: string;
  /** 本次需要变更颜色的原玩家槽位（本人或房主代AI/本地玩家发起时为该槽位） */
  sourceSlotId: string;
  sourceSlotName: string;
  sourceColor: string;
  /** 当前占用目标颜色的真人玩家槽位（需该玩家确认同意） */
  targetSlotId: string;
  targetSlotName: string;
  targetColor: string;
  createdAt: number;
}

export interface RoomState {
  roomId: string;
  hostSlotId: string;
  status: 'lobby' | 'playing' | 'finished';
  config: GameConfig;
  slots: LobbyPlayerSlot[];
  spectators?: SpectatorInfo[];
  /** 个人混战模式下等待目标真人玩家确认的颜色互换请求队列 */
  pendingColorSwaps?: ColorSwapRequest[];
  game: GameState | null;
}

export type GameActionPayload =
  | { type: 'ROLL_START_CORNER' }
  | { type: 'PICK_START_CORNER'; cornerNodeId: string }
  | { type: 'JAIL_DECISION'; choice: 'use_own' | 'buy_from_player' | 'wait'; sellerId?: string }
  | { type: 'JAIL_PASS_RESPONSE'; accept: boolean }
  | { type: 'WORD_COOP_PROPOSE'; targetPlayerId: string; setId: string }
  | { type: 'WORD_COOP_RESPONSE'; accept: boolean }
  | { type: 'COUNTER_RESPONSE'; nullify: boolean }
  | { type: 'BANKRUPT_BUYBACK_DECISION'; tileIds: string[] }
  | { type: 'ROLL_DICE' }
  | {
      type: 'USE_STRATEGY_CARD';
      cardKind: StrategyCardKind;
      remoteSteps?: number;
      targetPlayerId?: string;
      duelFormat?: '1v1' | '2v2';
    }
  | { type: 'ROLL_FORK_DICE' }
  | { type: 'ROLL_STAR_SCAN_FORK' }
  | { type: 'BUY_DECISION'; buy: boolean; useHalfCoupon?: boolean }
  | { type: 'TOLL_DECISION'; useFreeToll: boolean }
  | { type: 'STAR_RED_CHOOSE'; targetPlayerId: string; duelFormat?: '1v1' | '2v2'; targetTeamId?: TeamId }
  | { type: 'STAR_RED_TEAM_PICK_ALLY'; allyPlayerId: string }
  | { type: 'STAR_RED_DUEL_ROLL' }
  | { type: 'STAR_BLUE_CONFIRM' }
  | { type: 'STAR_YELLOW_CONFIRM'; accept: boolean }
  | { type: 'STAR_BLACK_CHOOSE'; animalInstanceId: string | null }
  | { type: 'CHANCE_DRAW' }
  | { type: 'CHANCE_CONFIRM'; replaceStrategyIndex?: number | null }
  | { type: 'CHANCE_CHOOSE_TARGET'; targetPlayerId: string }
  | { type: 'DEBT_SELL_ANIMAL'; animalInstanceId: string }
  | { type: 'DEBT_SELL_ANIMALS'; animalInstanceIds: string[] }
  | { type: 'DEBT_DECLARE_BANKRUPT' }
  | { type: 'TEAM_EMERGENCY_AID_DECISION'; amount: number }
  | { type: 'TEAM_ALLY_STATION_DECISION'; choice: 'train' | 'transfer_mount' | 'supply' }
  | { type: 'TEAM_GHOST_SUPPORT_DECISION'; choice: 'atk_boost' | 'cash_grant' | 'toll_shield' }
  | { type: 'TEAM_REVIVE_ALLY' }
  | { type: 'PICK_TEAM_ROLE'; roleId: TeamRoleId }
  | { type: 'PICK_LORD_TALENT'; talentId: LordTalentId }
  | { type: 'AUCTION_ACTION'; action: 'bid' | 'pass'; amount?: number }
  | { type: 'TEAM_SCOUT_SKILL'; targetPlayerId: string }
  | { type: 'TEAM_COURIER_SKILL'; mode: 'transfer' | 'recast'; cardIndex: number; targetPlayerId?: string }
  | { type: 'TEAM_COURIER_RECAST_DISCARD'; discardIndex: number }
  | { type: 'TEAM_TINKER_SKILL'; mode: 'slow' | 'sabotage'; targetPlayerId: string }
  | { type: 'TEAM_ASTROLOGER_SKILL'; targetPlayerId: string }
  | { type: 'ASTROLOGER_STEP_DECISION'; delta: -1 | 0 | 1 }
  | { type: 'USE_TEAM_BOND_ULTIMATE'; kind: TeamBondUltimateKind; targetTeamId?: TeamId }
  | { type: 'BOSS_TURN_CHOICE_DECISION'; choice: 'double_dice' | 'shadow_draw' };

export const TAG_LABELS: Record<AnimalTag, string> = {
  douShouQi: '斗兽棋',
  zodiac: '十二生肖',
  climb: '会爬树',
  swim: '会游水',
  fly: '会飞翔',
  carnivore: '肉食',
  herbivore: '草食',
  omnivore: '杂食',
  polar: '极地',
  desert: '沙漠',
  nocturnal: '夜行',
  venom: '有毒',
  giant: '巨型',
  fast: '疾速',
  endangered: '珍稀',
};

export const CATEGORY_LABELS: Record<AnimalCategory, string> = {
  mammal: '哺乳动物',
  bird: '飞禽鸟类',
  aquatic: '海洋水生',
  reptile: '爬行两栖',
  insect: '奇趣昆虫',
};

export const BIOME_LABELS: Record<BiomeType, string> = {
  forest: '翠绿森林',
  savanna: '辽阔草原',
  ocean: '蔚蓝深海',
  polar: '极地冰原',
  mountain: '险峻山地',
  wetland: '秘境湿地',
};

export const BIOME_SHORT_LABELS: Record<BiomeType, string> = {
  forest: '森林',
  savanna: '草原',
  ocean: '海洋',
  polar: '极地',
  mountain: '山地',
  wetland: '湿地',
};

export const BIOME_ICONS: Record<BiomeType, string> = {
  forest: '🌲',
  savanna: '🌾',
  ocean: '🌊',
  polar: '❄️',
  mountain: '⛰️',
  wetland: '🪷',
};

export const ECOSYSTEM_SYNERGY_THRESHOLD = 3;
export const ECOSYSTEM_SYNERGY_MAX_EXTRA = 200;

export const RARITY_LABELS: Record<RarityType, string> = {
  common: '常见',
  rare: '稀有',
  epic: '史诗',
  legendary: '传说',
};

export const STAR_LABELS: Record<StarColor, { name: string; desc: string }> = {
  red: { name: '红星 · 动物擂台', desc: '挑选一名玩家进行骑行动物攻击力比拼，胜者免费夺取对方骑行动物，平局则无事发生' },
  green: { name: '绿星 · 狂野强化', desc: '正在骑行的动物攻击力永久 +200' },
  blue: { name: '蓝星 · 疾风掠夺', desc: '先锁定你前方最近的一位玩家，再从其位置向前一格格搜寻最近动物，免费收服或强夺！' },
  yellow: { name: '黄星 · 黄金契约', desc: '先锁定你后方最近的一位玩家，再从其位置向后一格格搜寻最近动物，半价购买或强夺！' },
  black: { name: '黑星 · 更换坐骑', desc: '从已拥有的动物中更换一只作为当前骑行动物' },
};

// 统一按入场顺位分配高对比度 12 色（前 8 色顺位不变：蓝/红/黄/绿/橙/粉/紫/黑，后 4 色扩展青/青柠/灰/棕供个人混战自由挑选）
export const PLAYER_COLORS = [
  '#2563EB', // 1 深蓝
  '#DC2626', // 2 正红
  '#EAB308', // 3 明黄
  '#16A34A', // 4 翠绿
  '#F97316', // 5 活力橙
  '#EC4899', // 6 樱花粉
  '#7C3AED', // 7 宝石紫
  '#111827', // 8 玄铁黑
  '#0891B2', // 9 冰川青
  '#84CC16', // 10 青柠绿
  '#64748B', // 11 岩石灰
  '#78350F', // 12 咖啡棕
];

/** 个人混战可选代表色元信息（带名称与对比度文字色，供大厅选色面板使用） */
export const PLAYER_COLOR_OPTIONS: Array<{
  color: string;
  name: string;
  solidTextColor: string;
}> = [
  { color: '#2563EB', name: '深蓝', solidTextColor: '#FFFFFF' },
  { color: '#DC2626', name: '正红', solidTextColor: '#FFFFFF' },
  { color: '#EAB308', name: '明黄', solidTextColor: '#FFFFFF' },
  { color: '#16A34A', name: '翠绿', solidTextColor: '#FFFFFF' },
  { color: '#F97316', name: '活力橙', solidTextColor: '#FFFFFF' },
  { color: '#EC4899', name: '樱花粉', solidTextColor: '#FFFFFF' },
  { color: '#7C3AED', name: '宝石紫', solidTextColor: '#FFFFFF' },
  { color: '#111827', name: '玄铁黑', solidTextColor: '#FFFFFF' },
  { color: '#0891B2', name: '冰川青', solidTextColor: '#FFFFFF' },
  { color: '#84CC16', name: '青柠绿', solidTextColor: '#FFFFFF' },
  { color: '#64748B', name: '岩石灰', solidTextColor: '#FFFFFF' },
  { color: '#78350F', name: '咖啡棕', solidTextColor: '#FFFFFF' },
];

// 兼容旧导出名，与主色板保持一致以确保真人/AI混排同样色相分明
export const HUMAN_COLORS = PLAYER_COLORS;
export const AI_COLORS = PLAYER_COLORS;

export const PLAYER_AVATARS = ['🦊', '🐼', '🦁', '🐸', '🦉', '🐳', '🐯', '🦄'];

/**
 * 获取当前阶段真正需要做出交互决策的玩家 ID（绝大多数阶段为 currentPlayer，
 * 但在出狱券交易询价阶段为被请求的持券卖家）。
 */
export function getPendingActorId(game: Pick<GameState, 'phase' | 'pendingAction' | 'players' | 'currentPlayerIndex'>): string | null {
  if (game.phase === 'TEAM_ROLE_PICK' && game.pendingAction?.type === 'TEAM_ROLE_PICK') {
    return game.pendingAction.playerId;
  }
  if (game.phase === 'LORD_TALENT_PICK' && game.pendingAction?.type === 'LORD_TALENT_PICK') {
    return game.pendingAction.playerId;
  }
  if (game.phase === 'BOSS_TURN_CHOICE' && game.pendingAction?.type === 'BOSS_TURN_CHOICE') {
    return game.pendingAction.playerId;
  }
  if (game.phase === 'ANIMAL_AUCTION' && game.pendingAction?.type === 'ANIMAL_AUCTION') {
    return game.pendingAction.currentBidderId;
  }
  if (game.phase === 'JAIL_PASS_OFFER' && game.pendingAction?.type === 'JAIL_PASS_OFFER') {
    return game.pendingAction.sellerId;
  }
  if (game.phase === 'WORD_COOP_OFFER' && game.pendingAction?.type === 'WORD_COOP_OFFER') {
    return game.pendingAction.partnerId;
  }
  if (game.phase === 'COUNTER_OFFER' && game.pendingAction?.type === 'COUNTER_OFFER') {
    return game.pendingAction.responderId ?? game.pendingAction.targetId;
  }
  if (game.phase === 'STAR_RED_DUEL_ROLL' && game.pendingAction?.type === 'STAR_RED_DUEL_ROLL') {
    return game.pendingAction.turnRole === 'attacker'
      ? game.pendingAction.attackerId
      : game.pendingAction.defenderId;
  }
  if (game.phase === 'STAR_RED_TEAM_PICK' && game.pendingAction?.type === 'STAR_RED_TEAM_PICK') {
    return game.pendingAction.pickRole === 'defender_ally'
      ? game.pendingAction.defender.playerId
      : game.pendingAction.attacker.playerId;
  }
  if (
    game.phase === 'STAR_RED_TEAM_DUEL_ROLL' &&
    game.pendingAction?.type === 'STAR_RED_TEAM_DUEL_ROLL'
  ) {
    switch (game.pendingAction.turnRole) {
      case 'attacker':
        return game.pendingAction.attacker.playerId;
      case 'attackerAlly':
        return game.pendingAction.attackerAlly?.playerId ?? game.pendingAction.attacker.playerId;
      case 'defender':
        return game.pendingAction.defender.playerId;
      case 'defenderAlly':
        return game.pendingAction.defenderAlly?.playerId ?? game.pendingAction.defender.playerId;
    }
  }
  if (game.phase === 'ASTROLOGER_STEP_CHOICE' && game.pendingAction?.type === 'ASTROLOGER_STEP_CHOICE') {
    return game.pendingAction.playerId;
  }
  if (game.phase === 'FORK_CHOICE' && game.pendingAction?.type === 'FORK_CHOICE') {
    return game.pendingAction.playerId;
  }
  if (game.phase === 'STAR_SCAN_FORK' && game.pendingAction?.type === 'STAR_SCAN_FORK') {
    return game.pendingAction.playerId;
  }
  if (game.phase === 'TEAM_EMERGENCY_AID' && game.pendingAction?.type === 'TEAM_EMERGENCY_AID') {
    return game.pendingAction.helperId;
  }
  if (game.phase === 'TEAM_ALLY_STATION' && game.pendingAction?.type === 'TEAM_ALLY_STATION') {
    return game.pendingAction.playerId;
  }
  if (game.phase === 'TEAM_GHOST_SUPPORT' && game.pendingAction?.type === 'TEAM_GHOST_SUPPORT') {
    return game.pendingAction.ghostPlayerId;
  }
  if (
    game.phase === 'TEAM_COURIER_RECAST_DISCARD' &&
    game.pendingAction?.type === 'TEAM_COURIER_RECAST_DISCARD'
  ) {
    return game.pendingAction.playerId;
  }
  if (game.phase === 'DEBT_SETTLE' && game.pendingAction?.type === 'DEBT_SETTLE') {
    return game.pendingAction.playerId;
  }
  return game.players[game.currentPlayerIndex]?.id ?? null;
}

/**
 * 获取动物领地展示颜色：
 * 固定组队（fixed_2v2）模式下优先使用所属队伍颜色；
 * 魔王围猎（boss_hunt）模式下魔王统一使用暗紫（BOSS_FACTION_META.color / #9333EA）、勇者使用所选联盟队色（默认苍蓝）；
 * 个人混战模式下沿用玩家棋子颜色。
 */
export function getTerritoryColor(
  owner: Pick<PlayerState, 'color' | 'teamId' | 'factionRole'> | null | undefined,
  teamMode?: GameConfig['teamMode']
): string | undefined {
  if (!owner) return undefined;
  if (teamMode === 'boss_hunt') {
    if (owner.factionRole === 'boss') return BOSS_FACTION_META.color;
    if (owner.factionRole === 'alliance') {
      return owner.teamId ? (TEAM_META[owner.teamId]?.color ?? '#2563EB') : '#2563EB';
    }
  }
  if (teamMode === 'fixed_2v2' && owner.teamId) {
    return TEAM_META[owner.teamId]?.color ?? owner.color;
  }
  return owner.color;
}

/**
 * 拼接动物领地归属展示文案：
 * 固定组队模式下在名字前附带队伍徽章与简称；
 * 魔王围猎模式下在名字前附带魔王/勇者阵营徽章；
 * 个人混战模式下直接返回玩家展示名。
 */
export function getTerritoryOwnerLabel(
  owner: Pick<PlayerState, 'teamId' | 'factionRole'> | null | undefined,
  teamMode: GameConfig['teamMode'] | undefined,
  displayName: string
): string {
  if (teamMode === 'boss_hunt' && owner?.factionRole) {
    return owner.factionRole === 'boss' ? `👑魔王 · ${displayName}` : `🛡️勇者 · ${displayName}`;
  }
  if (teamMode === 'fixed_2v2' && owner?.teamId) {
    const meta = TEAM_META[owner.teamId];
    if (meta) return `${meta.emoji}${meta.shortName} · ${displayName}`;
  }
  return displayName;
}

export interface GroupedTeamRanking<T extends RankingEntry = RankingEntry> {
  teamKey: string;
  teamId: TeamId | null;
  rank: number;
  isWinner: boolean;
  allBankrupt: boolean;
  members: T[];
  totalAnimals: number;
  totalAnimalValue: number;
  totalCash: number;
  totalAssets: number;
  earnedPerMember: number;
}

/**
 * 将固定组队模式的终局/历史结算条目按队伍归并汇总并按名次排序，
 * 供局内终局结算弹窗与大厅历史战绩详单共用。
 */
export function groupRankingsByTeam<T extends RankingEntry>(
  rankings: T[]
): Array<GroupedTeamRanking<T>> {
  const map = new Map<string, GroupedTeamRanking<T>>();
  for (const r of rankings) {
    const key = r.teamId ?? `solo_${r.playerId}`;
    let group = map.get(key);
    if (!group) {
      group = {
        teamKey: key,
        teamId: r.teamId ?? null,
        rank: r.rank,
        isWinner: Boolean(r.isWinner),
        allBankrupt: true,
        members: [],
        totalAnimals: 0,
        totalAnimalValue: 0,
        totalCash: 0,
        totalAssets: 0,
        earnedPerMember: r.scoreEarned ?? 0,
      };
      map.set(key, group);
    }
    group.members.push(r);
    group.rank = Math.min(group.rank, r.rank);
    if (r.isWinner) group.isWinner = true;
    if (!r.bankrupt) {
      group.allBankrupt = false;
      group.totalAnimals += r.animalCount;
    }
    group.totalAnimalValue += r.animalValue;
    group.totalCash += r.cash;
    group.totalAssets += r.totalAssets;
    if ((r.scoreEarned ?? 0) > group.earnedPerMember) {
      group.earnedPerMember = r.scoreEarned ?? 0;
    }
  }
  return Array.from(map.values()).sort((a, b) => a.rank - b.rank);
}

export interface GroupedBossFactionRanking<T extends RankingEntry = RankingEntry> {
  factionKey: 'boss' | 'alliance';
  factionRole: 'boss' | 'alliance';
  /** 勇者联盟使用的队伍色 ID；大魔王为 null */
  teamId: TeamId | null;
  rank: number;
  isWinner: boolean;
  allBankrupt: boolean;
  members: T[];
  totalAnimals: number;
  totalAnimalValue: number;
  totalCash: number;
  totalAssets: number;
  scoreEarned: number;
}

/**
 * 将魔王围猎（boss_hunt）的终局/历史结算条目按「大魔王」与「勇者讨伐联盟」两个阵营归并汇总，
 * 供局内终局结算弹窗与大厅历史战绩详单共用。
 */
export function groupRankingsByBossFaction<T extends RankingEntry>(
  rankings: T[]
): Array<GroupedBossFactionRanking<T>> {
  const map = new Map<'boss' | 'alliance', GroupedBossFactionRanking<T>>();
  for (const r of rankings) {
    const role: 'boss' | 'alliance' = r.factionRole ?? (r.teamId ? 'alliance' : 'boss');
    let group = map.get(role);
    if (!group) {
      group = {
        factionKey: role,
        factionRole: role,
        teamId: role === 'alliance' ? (r.teamId ?? 'blue') : null,
        rank: r.rank,
        isWinner: Boolean(r.isWinner),
        allBankrupt: true,
        members: [],
        totalAnimals: 0,
        totalAnimalValue: 0,
        totalCash: 0,
        totalAssets: 0,
        scoreEarned: r.scoreEarned ?? 0,
      };
      map.set(role, group);
    }
    group.members.push(r);
    group.rank = Math.min(group.rank, r.rank);
    if (r.isWinner) group.isWinner = true;
    if (role === 'alliance' && !group.teamId && r.teamId) {
      group.teamId = r.teamId;
    }
    if (!r.bankrupt) {
      group.allBankrupt = false;
      group.totalAnimals += r.animalCount;
    }
    group.totalAnimalValue += r.animalValue;
    group.totalCash += r.cash;
    group.totalAssets += r.totalAssets;
    if ((r.scoreEarned ?? 0) > group.scoreEarned) {
      group.scoreEarned = r.scoreEarned ?? 0;
    }
  }
  return Array.from(map.values()).sort((a, b) => a.rank - b.rank);
}
