import type { StrategyCardKind } from '../types.js';

export type StrategyCardTargetType =
  | 'remote_num'
  | 'opponent_riding'
  | 'opponent_with_animal'
  | 'opponent_any'
  | 'opponent_non_jail'
  | 'opponent_non_jail_non_loop'
  | 'passive_counter'
  | 'none';

export interface StrategyCardMeta {
  kind: StrategyCardKind;
  name: string;
  emoji: string;
  tierLabel: '常用战术' | '强力对抗' | '稀有王牌';
  category: 'reward' | 'interact';
  poolCount: number;
  shortHint: string;
  description: string;
  targetType: StrategyCardTargetType;
  badgeColor: string;
}

export const STRATEGY_CARD_LIST: StrategyCardMeta[] = [
  {
    kind: 'odd_dice',
    name: '单数幸运骰',
    emoji: '🎯',
    tierLabel: '常用战术',
    category: 'reward',
    poolCount: 2,
    shortHint: '本回合掷骰必出单数 (1/3/5)',
    description: '使用后锁定本次普通掷骰命运，必定投出单数点数（1、3 或 5 点），精准踩奇遇或闯极地岔路！',
    targetType: 'none',
    badgeColor: 'sky',
  },
  {
    kind: 'even_dice',
    name: '双数幸运骰',
    emoji: '💠',
    tierLabel: '常用战术',
    category: 'reward',
    poolCount: 2,
    shortHint: '本回合掷骰必出双数 (2/4/6)',
    description: '使用后锁定本次普通掷骰命运，必定投出双数点数（2、4 或 6 点），稳步推进或避开单数雷区！',
    targetType: 'none',
    badgeColor: 'indigo',
  },
  {
    kind: 'double_dice',
    name: '双骰狂飙卡',
    emoji: '🚀',
    tierLabel: '常用战术',
    category: 'reward',
    poolCount: 4,
    shortHint: '本回合投 2 颗骰走 2~12 步',
    description: '使用后本回合改为同时投掷 2 颗骰子并将点数相加，高速跨越对手满级雷区！',
    targetType: 'none',
    badgeColor: 'amber',
  },
  {
    kind: 'power_rage',
    name: '临时狂暴药水',
    emoji: '🧪',
    tierLabel: '常用战术',
    category: 'reward',
    poolCount: 4,
    shortHint: '1 轮内决斗战力 +250',
    description: '使用后持续至你下回合开始前，当前骑行动物在红星决斗中临时 +250 战力（攻防均生效）！',
    targetType: 'none',
    badgeColor: 'rose',
  },
  {
    kind: 'toll_boost',
    name: '领地暴击印',
    emoji: '💎',
    tierLabel: '常用战术',
    category: 'reward',
    poolCount: 4,
    shortHint: '1 轮内收租过路费 +50%',
    description: '使用后持续至你下回合开始前，其他玩家踩中你的任何动物过路费提高 50%！',
    targetType: 'none',
    badgeColor: 'violet',
  },
  {
    kind: 'duel_challenge',
    name: '擂台战帖卡',
    emoji: '⚔️',
    tierLabel: '强力对抗',
    category: 'interact',
    poolCount: 4,
    shortHint: '主动选人立刻打一架',
    description: '投骰前点名一名拥有坐骑的对手，立即发起一次红星动物决斗（打完仍可继续本回合掷骰）！',
    targetType: 'opponent_riding',
    badgeColor: 'rose',
  },
  {
    kind: 'slow_curse',
    name: '寒冰拖步咒',
    emoji: '🧊',
    tierLabel: '强力对抗',
    category: 'interact',
    poolCount: 3,
    shortHint: '限对手下次移动最多 2 步',
    description: '施放给一名对手，使其下一次移动步数强制封顶最多走 2 步，把他定在你的高价领地前！',
    targetType: 'opponent_any',
    badgeColor: 'cyan',
  },
  {
    kind: 'freeze_turn',
    name: '禁足封锁令',
    emoji: '🔒',
    tierLabel: '强力对抗',
    category: 'interact',
    poolCount: 3,
    shortHint: '限制指定对手停赛 1 回合',
    description: '点名锁定一名活跃对手，强制剥夺并跳过其下 1 个完整行动回合，强力阻截领跑者冲线获胜！',
    targetType: 'opponent_non_jail',
    badgeColor: 'orange',
  },
  {
    kind: 'remote_dice',
    name: '遥控命运骰',
    emoji: '🎲',
    tierLabel: '稀有王牌',
    category: 'reward',
    poolCount: 2,
    shortHint: '自选走 1~6 步立即出发',
    description: '极稀有王牌！不靠随机直接指定本次走的步数（1~6 任选）并立即出发行进！',
    targetType: 'remote_num',
    badgeColor: 'emerald',
  },
  {
    kind: 'swap_position',
    name: '移形换影卡',
    emoji: '🔄',
    tierLabel: '稀有王牌',
    category: 'interact',
    poolCount: 2,
    shortHint: '与对手互换位置后继续掷骰',
    description: '极稀有王牌！立即与一名未入狱的对手互换棋盘位置，随后你继续本回合掷骰！',
    targetType: 'opponent_non_jail',
    badgeColor: 'indigo',
  },
  {
    kind: 'nullify',
    name: '无懈可击',
    emoji: '🛡️',
    tierLabel: '强力对抗',
    category: 'interact',
    poolCount: 3,
    shortHint: '被动反制抵消对手攻击/狙击',
    description: '持牌防身王牌！当对手对你使用单点策略攻击卡或奇遇狙击卡时，自动弹窗询问打出，直接令对方卡牌失效！',
    targetType: 'passive_counter',
    badgeColor: 'emerald',
  },
  {
    kind: 'cash_raid',
    name: '劫富掠夺令',
    emoji: '💰',
    tierLabel: '强力对抗',
    category: 'interact',
    poolCount: 3,
    shortHint: '抢夺对手 20% 现金（200~600）',
    description: '点名一名活跃对手，直接劫走其当前现金的 20%（最低 200、封顶 600；不足 200 则有多少抢多少）！',
    targetType: 'opponent_any',
    badgeColor: 'amber',
  },
  {
    kind: 'cull_animal',
    name: '断魂暗箭',
    emoji: '💀',
    tierLabel: '稀有王牌',
    category: 'interact',
    poolCount: 2,
    shortHint: '随机处死对手 1 只动物（含骑行）',
    description: '极稀有杀手锏！锁定一名拥有动物的活跃对手，随机击杀其 1 只动物（含骑行动物），对应领地恢复无主并触发碎裂阵亡特效！',
    targetType: 'opponent_with_animal',
    badgeColor: 'rose',
  },
  {
    kind: 'banish_loop',
    name: '放逐魔鬼卡',
    emoji: '😈',
    tierLabel: '稀有王牌',
    category: 'interact',
    poolCount: 2,
    shortHint: '直接将对手传送进魔鬼转盘',
    description: '极稀有王牌！锁定一名未入狱且未在转盘内的活跃对手，直接空投放逐进南境魔鬼转盘内绕圈！',
    targetType: 'opponent_non_jail_non_loop',
    badgeColor: 'purple',
  },
  {
    kind: 'swap_mount',
    name: '坐骑掉包卡',
    emoji: '🔀',
    tierLabel: '稀有王牌',
    category: 'interact',
    poolCount: 1,
    shortHint: '双方互换当前骑行动物',
    description: '孤品王牌！双方均拥有骑行动物时发动，强行用你的当前坐骑互换走对手的强力骑行战兽（对应领地归属同步互换）！',
    targetType: 'opponent_riding',
    badgeColor: 'fuchsia',
  },
  {
    kind: 'team_duel_challenge',
    name: '双打战帖卡',
    emoji: '🤝',
    tierLabel: '强力对抗',
    category: 'interact',
    poolCount: 2,
    shortHint: '拉队友打一场 2v2 双打擂台',
    description: '仅开启「红星双打组队」且场上活跃持坐骑玩家 ≥ 4 人时可用！投骰前指定主对手，按蛇形点将组队展开 2v2 红星决斗（打完仍可继续掷骰）！',
    targetType: 'opponent_riding',
    badgeColor: 'rose',
  },
];

export const STRATEGY_CARD_META: Record<StrategyCardKind, StrategyCardMeta> = Object.fromEntries(
  STRATEGY_CARD_LIST.map((m) => [m.kind, m])
) as Record<StrategyCardKind, StrategyCardMeta>;
