import type { StrategyCardKind } from '../types.js';

export type StrategyCardTargetType =
  | 'remote_num'
  | 'opponent_riding'
  | 'opponent_any'
  | 'opponent_non_jail'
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
];

export const STRATEGY_CARD_META: Record<StrategyCardKind, StrategyCardMeta> = Object.fromEntries(
  STRATEGY_CARD_LIST.map((m) => [m.kind, m])
) as Record<StrategyCardKind, StrategyCardMeta>;
