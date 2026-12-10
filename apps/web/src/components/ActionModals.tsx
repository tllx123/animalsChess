import { useEffect, useRef, useState } from 'react';
import {
  BANKRUPT_BUYBACK_MAX_PER_TURN,
  BIOME_ICONS,
  BIOME_SHORT_LABELS,
  BOSS_FACTION_META,
  BOSS_HUNT_DICE_MULTIPLIER,
  CHANCE_CARDS,
  CHANCE_MODE_LABELS,
  ECO_WEATHER_META,
  ECOSYSTEM_SYNERGY_THRESHOLD,
  LORD_TALENT_META,
  MAP_NODES,
  START_CORNERS,
  STRATEGY_CARD_META,
  STRATEGY_CHANCE_CARDS,
  TEAM_DUEL_ALLY_ATK_BONUS,
  TEAM_DUEL_ALLY_CASH_REWARD,
  TEAM_DUEL_CHANCE_CARDS,
  TEAM_DUEL_PAIR_BONUS,
  TEAM_META,
  TEAM_MODE_DEFAULT_WIN_ANIMALS,
  TEAM_REVIVE_COST,
  TEAM_ROLE_META,
  TEAM_SHARED_WALLET_REVIVE_COST,
  WORD_SETS,
  calcBankruptBuybackAnimalCap,
  calcEffectiveAnimalToll,
  calcWeatherTollAdjust,
  evaluateDebtSellOptions,
  evaluateTeamDuelSide,
  getAnimalDef,
  getBossAllianceTeamMeta,
  getOwnerEffectiveBiomeCounts,
  getOwnerPassiveDuelAttackBonus,
  getPendingActorId,
  getRankRewardList,
  getRankRewardScore,
  getTeamRankRewardList,
  getTeamRankRewardScore,
  getTerritoryColor,
  getTerritoryOwnerLabel,
  getWeatherDuelBonusBreakdown,
  groupRankingsByBossFaction,
  groupRankingsByTeam,
  resolveChanceWheelCategory,
  type ChanceCardDef,
  type ChanceWheelCategory,
  type GameActionPayload,
  type GameState,
  type LastStepResult,
  type RoomEmoteEvent,
  type TeamId,
} from '@animal-monopoly/shared';
import {
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Coins,
  Compass,
  Dices,
  GitFork,
  RotateCcw,
  Skull,
  Sparkles,
  Swords,
  Timer,
  Trophy,
} from 'lucide-react';
import { formatMatchDateTime, formatMatchDuration, resolveMatchDurationMs } from '../utils/matchTime';
import { AnimalCard } from './AnimalCard';
import { AnimalAvatar } from './AnimalAvatar';
import { DiceFace } from './DiceOverlay';
import { MatchReviewModal } from './MatchReviewCard';
import { PlayerAvatar } from './PlayerAvatar';
import { PlayerNameTag, getDisplayPlayerName } from '../utils/playerView';
import { useLockBodyScroll } from '../utils/useLockBodyScroll';
import { soundService } from '../services/sound';

/** 弹窗文案中内嵌的微型玩家头像与昵称标签（优先展示自定义头像） */
function InlinePlayerBadge({
  avatarEmoji,
  avatarImage,
  name,
  className = 'font-black text-slate-900',
  avatarClassName = 'h-4 w-4 border bg-white',
  emojiClassName = 'text-[11px]',
}: {
  avatarEmoji?: string | null;
  avatarImage?: string | null;
  name?: string | null;
  className?: string;
  avatarClassName?: string;
  emojiClassName?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-1 align-middle ${className}`}>
      <PlayerAvatar
        avatarEmoji={avatarEmoji}
        avatarImage={avatarImage}
        alt={name ?? ''}
        className={`${avatarClassName} shrink-0`}
        emojiClassName={emojiClassName}
      />
      <span>{name ?? ''}</span>
    </span>
  );
}

interface LotteryWheelSlot {
  icon: string;
  label: string;
  tone: string;
  categories: ChanceWheelCategory[];
}

const WHEEL_SLOT_BASE: LotteryWheelSlot[] = [
  { icon: '💰', label: '现金大奖', tone: 'from-amber-400 to-yellow-300 border-amber-500 text-amber-950', categories: ['cash'] },
  { icon: '🤑', label: '每人给你', tone: 'from-emerald-400 to-green-300 border-emerald-500 text-emerald-950', categories: ['all_give'] },
  { icon: '💸', label: '你给每人', tone: 'from-rose-400 to-pink-300 border-rose-500 text-rose-950', categories: ['you_give'] },
  { icon: '⚖️', label: '均贫劫富', tone: 'from-orange-300 to-amber-200 border-orange-500 text-orange-950', categories: ['wealth_balance'] },
  { icon: '🔄', label: '互换位置', tone: 'from-indigo-400 to-violet-300 border-indigo-500 text-indigo-950', categories: ['swap_pos'] },
  { icon: '🃏', label: '策略手卡', tone: 'from-violet-500 to-fuchsia-400 border-violet-600 text-white', categories: ['strategy'] },
  { icon: '🏅', label: '生肖斗兽', tone: 'from-orange-400 to-amber-300 border-orange-500 text-orange-950', categories: ['theme_bond'] },
  { icon: '🌿', label: '生态奇遇', tone: 'from-teal-400 to-emerald-300 border-teal-500 text-teal-950', categories: ['eco_synergy'] },
  { icon: '⭐', label: '五色星辰', tone: 'from-sky-400 to-blue-300 border-sky-500 text-sky-950', categories: ['star'] },
  { icon: '🎲', label: '额外再投', tone: 'from-cyan-400 to-teal-300 border-cyan-500 text-cyan-950', categories: ['extra_turn'] },
  { icon: '⚡', label: '罚金惩罚', tone: 'from-red-500 to-orange-400 border-red-600 text-white', categories: ['penalty'] },
  { icon: '🚔', label: '生态坐牢', tone: 'from-slate-600 to-slate-500 border-slate-700 text-white', categories: ['jail'] },
  { icon: '🌀', label: '魔鬼转盘', tone: 'from-fuchsia-500 to-rose-400 border-fuchsia-600 text-white', categories: ['loop_trap'] },
  { icon: '💀', label: '坐骑受损', tone: 'from-zinc-700 to-rose-500 border-zinc-800 text-white', categories: ['mount_hurt'] },
  { icon: '🎯', label: '点名狙击', tone: 'from-rose-400 to-amber-300 border-rose-500 text-rose-950', categories: ['target_snipe'] },
  { icon: '🐎', label: '互换坐骑', tone: 'from-yellow-400 to-lime-300 border-yellow-600 text-yellow-950', categories: ['swap_mount'] },
  { icon: '🛡️', label: '护符特权', tone: 'from-cyan-400 to-sky-300 border-cyan-500 text-cyan-950', categories: ['buff_privilege'] },
  { icon: '⚔️', label: '坐骑加攻', tone: 'from-orange-400 to-rose-300 border-orange-500 text-orange-950', categories: ['mount_atk'] },
  { icon: '✈️', label: '飞跃加速', tone: 'from-lime-400 to-green-300 border-lime-500 text-lime-950', categories: ['fly_boost'] },
  { icon: '📜', label: '幸运集字', tone: 'from-purple-400 to-fuchsia-300 border-purple-500 text-purple-950', categories: ['collect_word'] },
];

// 未开启策略手牌时去掉「策略手卡」，将「五色星辰」与「额外再投」合并成 5x6=18 格；开启后展示全 20 格 5x7 独立大类
function getLotteryWheelSlots(enableStrategyCards: boolean): LotteryWheelSlot[] {
  if (enableStrategyCards) {
    return WHEEL_SLOT_BASE;
  }
  return WHEEL_SLOT_BASE.flatMap((slot) => {
    if (slot.categories.includes('strategy')) return [];
    if (slot.categories.includes('cash')) {
      return [{ ...slot, categories: ['cash', 'strategy'] }];
    }
    if (slot.categories.includes('star')) {
      return [{ ...slot, label: '星辰再投', categories: ['star', 'extra_turn'] }];
    }
    if (slot.categories.includes('extra_turn')) return [];
    return [slot];
  });
}

function getPerimeterGridCoord(
  index: number,
  cols: number,
  rows: number
): { gridColumnStart: number; gridRowStart: number } {
  if (index < cols) {
    return { gridColumnStart: index + 1, gridRowStart: 1 };
  }
  const rightCount = rows - 2;
  if (index < cols + rightCount) {
    return { gridColumnStart: cols, gridRowStart: index - cols + 2 };
  }
  if (index < cols * 2 + rightCount) {
    const offset = index - (cols + rightCount);
    return { gridColumnStart: cols - offset, gridRowStart: rows };
  }
  const offset = index - (cols * 2 + rightCount);
  return { gridColumnStart: 1, gridRowStart: rows - 1 - offset };
}

function resolveWheelSlotByCard(card: ChanceCardDef, slots: LotteryWheelSlot[]): number {
  const category = resolveChanceWheelCategory(card);
  const idx = slots.findIndex((slot) => slot.categories.includes(category));
  return idx >= 0 ? idx : 0;
}

/** 计算指定动物在当前玩家狂暴状态、幽灵鼓舞、天赋职业与生态天气下的决斗实战总攻击力 */
function calcMountCombatPower(
  owned: GameState['players'][number]['animals'][number],
  owner: GameState['players'][number] | undefined,
  role: 'attacker' | 'defender',
  activeWeatherId: NonNullable<GameState['ecoWeather']>['currentId'] | null,
  config?: GameState['config']
) {
  const def = getAnimalDef(owned.animalId);
  const tempBoost =
    Math.max(0, owner?.tempAttackBoost ?? 0) +
    Math.max(0, owner?.ghostAttackBoost ?? 0) +
    getOwnerPassiveDuelAttackBonus(owner, config);
  const weather = getWeatherDuelBonusBreakdown(def.tags, role, activeWeatherId);
  const totalPower = Math.max(0, def.attack + owned.bonusAttack + tempBoost + weather.totalBonus);
  return { def, tempBoost, weather, totalPower };
}

/** 根据双方决斗总攻及是否开启拼点骰，返回胜负倾向徽章 */
function getDuelMatchupBadge(
  myAttack: number,
  targetAttack: number,
  duelDiceEnabled?: boolean,
  variant: 'compact' | 'detailed' = 'compact'
): { label: string; cls: string; canBeat: boolean } {
  const diff = myAttack - targetAttack;
  const isDetailed = variant === 'detailed';
  if (duelDiceEnabled) {
    // 双方各投 1 颗 D6（+50~+300），最大骰差为 250 且同分判平局，故需严格大于 250 才稳胜
    if (diff > 250) {
      return { label: '稳操胜券', cls: 'bg-emerald-100 text-emerald-700', canBeat: true };
    }
    if (diff > 0) {
      return {
        label: isDetailed ? '优势可拼(防爆冷)' : `优势 +${diff}`,
        cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
        canBeat: true,
      };
    }
    if (diff > -250) {
      return {
        label: isDetailed
          ? '🎲 可搏翻盘'
          : diff === 0
            ? '🎲 均势拼点'
            : `🎲 差${Math.abs(diff)}可翻盘`,
        cls: 'bg-amber-100 text-amber-800',
        canBeat: false,
      };
    }
    return {
      label: isDetailed ? '劣势较大' : `劣势 ${diff}`,
      cls: 'bg-rose-100 text-rose-700',
      canBeat: false,
    };
  }
  if (diff > 0) {
    return {
      label: isDetailed ? '可碾压获胜' : `碾压 +${diff}`,
      cls: 'bg-emerald-100 text-emerald-700',
      canBeat: true,
    };
  }
  if (diff === 0) {
    return {
      label: isDetailed ? '平局无事发生' : '平局',
      cls: 'bg-slate-100 text-slate-600',
      canBeat: false,
    };
  }
  return {
    label: isDetailed ? '战力劣势慎选' : `劣势 ${diff}`,
    cls: 'bg-rose-100 text-rose-700',
    canBeat: false,
  };
}

export interface DuelOutroState {
  seq: number;
  attackerId: string;
  attackerName: string;
  attackerEmoji: string;
  attackerAvatarImage?: string;
  attackerColor: string;
  attackerTeamId?: TeamId;
  attackerAnimalId: string;
  attackerBasePower: number;
  attackerDice: number;
  attackerDiceRerollFrom?: number;
  attackerDiceMult?: number;
  defenderId: string;
  defenderName: string;
  defenderEmoji: string;
  defenderAvatarImage?: string;
  defenderColor: string;
  defenderTeamId?: TeamId;
  defenderAnimalId: string;
  defenderBasePower: number;
  defenderDice: number;
  defenderDiceRerollFrom?: number;
  defenderDiceMult?: number;
  attackerPower?: number;
  defenderPower?: number;
  bondAssaultBonus?: number;
  teamBattle?: NonNullable<LastStepResult['battleSummary']>['teamBattle'];
}

/** 获取组队色实心标签/按钮配色（保证黄队白字同样高对比度清晰可读） */
function getTeamAccentPalette(teamId?: TeamId): {
  solidBg: string;
  gradient: string;
  text: string;
} | null {
  if (!teamId) return null;
  switch (teamId) {
    case 'red':
      return {
        solidBg: '#DC2626',
        gradient: 'linear-gradient(90deg, #DC2626, #EF4444)',
        text: '#FFFFFF',
      };
    case 'blue':
      return {
        solidBg: '#2563EB',
        gradient: 'linear-gradient(90deg, #1D4ED8, #3B82F6)',
        text: '#FFFFFF',
      };
    case 'yellow':
      return {
        solidBg: '#CA8A04',
        gradient: 'linear-gradient(90deg, #B45309, #D97706)',
        text: '#FFFFFF',
      };
    case 'green':
      return {
        solidBg: '#059669',
        gradient: 'linear-gradient(90deg, #047857, #10B981)',
        text: '#FFFFFF',
      };
    case 'purple':
      return {
        solidBg: '#7C3AED',
        gradient: 'linear-gradient(90deg, #6D28D9, #8B5CF6)',
        text: '#FFFFFF',
      };
    case 'orange':
      return {
        solidBg: '#EA580C',
        gradient: 'linear-gradient(90deg, #C2410C, #F97316)',
        text: '#FFFFFF',
      };
    case 'cyan':
      return {
        solidBg: '#0E7490',
        gradient: 'linear-gradient(90deg, #0E7490, #0891B2)',
        text: '#FFFFFF',
      };
    case 'pink':
      return {
        solidBg: '#DB2777',
        gradient: 'linear-gradient(90deg, #BE185D, #EC4899)',
        text: '#FFFFFF',
      };
  }
}

interface ActionModalsProps {
  game: GameState;
  mySlotId?: string | null;
  canControlCurrent: boolean;
  suppressModal?: boolean;
  suppressGameOver?: boolean;
  duelOutro?: DuelOutroState | null;
  onAction: (actorId: string, action: GameActionPayload) => void;
  onRestartToLobby?: () => void;
  isHost: boolean;
  recentDanmaku?: RoomEmoteEvent[];
  onRecommendPick?: (emoji: string, text: string) => void;
}

export function ActionModals({
  game,
  mySlotId = null,
  canControlCurrent,
  suppressModal = false,
  suppressGameOver = false,
  duelOutro = null,
  onAction,
  onRestartToLobby,
  isHost,
  recentDanmaku = [],
  onRecommendPick,
}: ActionModalsProps) {
  const currentPlayer = game.players[game.currentPlayerIndex];
  const pending = game.pendingAction;

  // 真人抽奖转盘演出控制：点击后先加速飞转，拿到结果后再精准减速停靠对应奖池格，闪光揭晓卡片
  const [drawSpinning, setDrawSpinning] = useState(false);
  const [activeSlotIdx, setActiveSlotIdx] = useState<number | null>(null);
  const [lockedSlotIdx, setLockedSlotIdx] = useState<number | null>(null);
  const [revealBurst, setRevealBurst] = useState(false);
  const [replaceStrategyIdx, setReplaceStrategyIdx] = useState<number | null>(null);
  const [recastDiscardIdx, setRecastDiscardIdx] = useState<number | null>(null);
  const [selectedDebtAnimalIds, setSelectedDebtAnimalIds] = useState<string[]>([]);
  const [selectedBuybackTileIds, setSelectedBuybackTileIds] = useState<string[]>([]);
  const [selectedBlackRidingId, setSelectedBlackRidingId] = useState<string | null>(null);
  const [blackIntelCollapsed, setBlackIntelCollapsed] = useState(false);
  const [expandedGameOverTeams, setExpandedGameOverTeams] = useState<Record<string, boolean>>({});
  const [showGameOverReview, setShowGameOverReview] = useState(false);
  const [redDuelFormat, setRedDuelFormat] = useState<'1v1' | '2v2'>('1v1');
  const [recommendedKey, setRecommendedKey] = useState<string | null>(null);
  const recommendTimerRef = useRef<number | null>(null);
  const spinTimersRef = useRef<number[]>([]);
  const targetSlotRef = useRef<number | null>(null);
  const resultSoundBadRef = useRef(false);
  const lastWatchedChanceKeyRef = useRef<string | null>(null);
  const drawSpinningRef = useRef(false);
  drawSpinningRef.current = drawSpinning;

  // 红星决斗（1v1 / 2v2）轮流拼点：内嵌立体骰子翻滚 ->（若触发赌神附体则重掷闪烁）-> 定格出点数动画状态
  const [duelRollAnim, setDuelRollAnim] = useState<{
    role: 'attacker' | 'attackerAlly' | 'defender' | 'defenderAlly';
    stage: 'rolling' | 'reroll_flash' | 'rerolling' | 'result';
    finalDice: number;
    rerolledFrom?: number;
  } | null>(null);
  const [duelRollingFace, setDuelRollingFace] = useState(1);
  const duelTimersRef = useRef<number[]>([]);
  const lastPlayedAtkDuelKeyRef = useRef<string | null>(null);
  const lastPlayedDefDuelSeqRef = useRef<number | null>(null);
  const lastTeamBattleKeyRef = useRef<string | null>(null);
  const lastPlayedTeamRollKeysRef = useRef<Set<string>>(new Set());

  const clearDuelTimers = () => {
    for (const id of duelTimersRef.current) {
      window.clearTimeout(id);
    }
    duelTimersRef.current = [];
  };

  const clearSpinTimers = () => {
    for (const id of spinTimersRef.current) {
      window.clearTimeout(id);
    }
    spinTimersRef.current = [];
  };

  const openingPickActorId =
    pending?.type === 'TEAM_ROLE_PICK' ||
    pending?.type === 'LORD_TALENT_PICK' ||
    pending?.type === 'ASTROLOGER_STEP_CHOICE'
      ? pending.playerId
      : '';

  useEffect(() => {
    setRecommendedKey(null);
    if (recommendTimerRef.current !== null) {
      window.clearTimeout(recommendTimerRef.current);
      recommendTimerRef.current = null;
    }
    return () => {
      if (recommendTimerRef.current !== null) {
        window.clearTimeout(recommendTimerRef.current);
        recommendTimerRef.current = null;
      }
    };
  }, [pending?.type, openingPickActorId]);

  const triggerRecommend = (key: string, emoji: string, name: string) => {
    if (!onRecommendPick) return;
    onRecommendPick(emoji, `推荐选【${name}】！`);
    setRecommendedKey(key);
    if (recommendTimerRef.current !== null) {
      window.clearTimeout(recommendTimerRef.current);
    }
    recommendTimerRef.current = window.setTimeout(() => {
      setRecommendedKey((prev) => (prev === key ? null : prev));
      recommendTimerRef.current = null;
    }, 1800);
  };

  const getRecommendersForName = (name: string): string[] => {
    const token = `推荐选【${name}】`;
    const names: string[] = [];
    for (const dm of recentDanmaku) {
      const content = dm.text || dm.label || '';
      if (content.includes(token) && dm.playerName && !names.includes(dm.playerName)) {
        names.push(dm.playerName);
      }
    }
    return names;
  };

  useEffect(() => {
    if (game.phase !== 'GAME_OVER') {
      setExpandedGameOverTeams({});
      setShowGameOverReview(false);
    }
  }, [game.phase]);

  const isGameOverOpen = Boolean(game.phase === 'GAME_OVER' && game.rankings && !suppressGameOver);
  useLockBodyScroll(isGameOverOpen);

  useEffect(() => {
    setReplaceStrategyIdx(null);
    setRecastDiscardIdx(null);
  }, [pending?.type, pending?.type === 'CHANCE_DISPLAY' ? pending.pendingStrategyCard : undefined]);

  useEffect(() => {
    setSelectedDebtAnimalIds([]);
    setSelectedBuybackTileIds([]);
  }, [pending?.type, currentPlayer?.id, currentPlayer?.animals.length, game.round]);

  useEffect(() => {
    setSelectedBlackRidingId(
      pending?.type === 'STAR_BLACK_SELECT' ? pending.currentRidingId : null
    );
    if (pending?.type !== 'STAR_BLACK_SELECT') {
      setBlackIntelCollapsed(false);
    }
  }, [
    pending?.type,
    pending?.type === 'STAR_BLACK_SELECT' ? pending.currentRidingId : null,
    currentPlayer?.id,
  ]);

  useEffect(() => {
    return () => {
      clearSpinTimers();
      clearDuelTimers();
    };
  }, []);

  useEffect(() => {
    if (duelRollAnim?.stage !== 'rolling' && duelRollAnim?.stage !== 'rerolling') return;
    const timer = window.setInterval(() => {
      setDuelRollingFace((prev) => ((prev + Math.floor(Math.random() * 5)) % 6) + 1);
    }, 70);
    return () => window.clearInterval(timer);
  }, [duelRollAnim?.stage, duelRollAnim?.role]);

  const startDuelRollSequence = (
    role: 'attacker' | 'attackerAlly' | 'defender' | 'defenderAlly',
    finalDice: number,
    rerolledFrom?: number,
    clearAfterMs?: number
  ) => {
    clearDuelTimers();
    setDuelRollAnim({ role, stage: 'rolling', finalDice, rerolledFrom });
    soundService.playDice();
    if (rerolledFrom !== undefined) {
      const tFlash = window.setTimeout(() => {
        setDuelRollAnim({ role, stage: 'reroll_flash', finalDice, rerolledFrom });
        soundService.playStar();
      }, 460);
      const tReroll = window.setTimeout(() => {
        setDuelRollAnim({ role, stage: 'rerolling', finalDice, rerolledFrom });
        soundService.playDice();
      }, 960);
      const tResult = window.setTimeout(() => {
        setDuelRollAnim({ role, stage: 'result', finalDice, rerolledFrom });
        soundService.playCoin();
      }, 1460);
      duelTimersRef.current.push(tFlash, tReroll, tResult);
      if (clearAfterMs !== undefined) {
        const tClear = window.setTimeout(() => {
          setDuelRollAnim(null);
        }, clearAfterMs + 850);
        duelTimersRef.current.push(tClear);
      }
      return;
    }

    const t1 = window.setTimeout(() => {
      setDuelRollAnim({ role, stage: 'result', finalDice });
      soundService.playCoin();
    }, 560);
    duelTimersRef.current.push(t1);
    if (clearAfterMs !== undefined) {
      const t2 = window.setTimeout(() => {
        setDuelRollAnim(null);
      }, clearAfterMs);
      duelTimersRef.current.push(t2);
    }
  };

  const duelPendingAtkDice =
    pending?.type === 'STAR_RED_DUEL_ROLL' ? pending.attackerDice : undefined;
  const duelPendingAtkRerollFrom =
    pending?.type === 'STAR_RED_DUEL_ROLL' ? pending.attackerDiceRerollFrom : undefined;
  const duelPendingAtkId =
    pending?.type === 'STAR_RED_DUEL_ROLL' ? pending.attackerId : undefined;
  const duelPendingDefId =
    pending?.type === 'STAR_RED_DUEL_ROLL' ? pending.defenderId : undefined;
  const teamDuelPendingKey =
    pending?.type === 'STAR_RED_TEAM_DUEL_ROLL'
      ? `${game.round}_${pending.attacker.playerId}_${pending.defender.playerId}`
      : null;
  const teamDuelAtkDice =
    pending?.type === 'STAR_RED_TEAM_DUEL_ROLL' ? pending.attackerDice : undefined;
  const teamDuelAtkRerollFrom =
    pending?.type === 'STAR_RED_TEAM_DUEL_ROLL' ? pending.attackerDiceRerollFrom : undefined;
  const teamDuelAtkAllyDice =
    pending?.type === 'STAR_RED_TEAM_DUEL_ROLL' ? pending.attackerAllyDice : undefined;
  const teamDuelAtkAllyRerollFrom =
    pending?.type === 'STAR_RED_TEAM_DUEL_ROLL' ? pending.attackerAllyDiceRerollFrom : undefined;
  const teamDuelDefDice =
    pending?.type === 'STAR_RED_TEAM_DUEL_ROLL' ? pending.defenderDice : undefined;
  const teamDuelDefRerollFrom =
    pending?.type === 'STAR_RED_TEAM_DUEL_ROLL' ? pending.defenderDiceRerollFrom : undefined;

  useEffect(() => {
    if (pending?.type === 'STAR_RED_SELECT') {
      if (pending.canTeamDuel) {
        setRedDuelFormat(pending.resolvedDuelFormat ?? '2v2');
      } else {
        setRedDuelFormat('1v1');
      }
    }
  }, [
    pending?.type,
    pending?.type === 'STAR_RED_SELECT' ? pending.canTeamDuel : false,
    pending?.type === 'STAR_RED_SELECT' ? pending.resolvedDuelFormat : undefined,
  ]);

  useEffect(() => {
    if (duelOutro) {
      lastTeamBattleKeyRef.current = null;
      lastPlayedTeamRollKeysRef.current.clear();
      if (lastPlayedDefDuelSeqRef.current !== duelOutro.seq) {
        lastPlayedDefDuelSeqRef.current = duelOutro.seq;
        const tb = duelOutro.teamBattle;
        const lastRole: 'defender' | 'defenderAlly' =
          tb?.defenderAllyAnimalId && tb.defenderAllyDice !== undefined
            ? 'defenderAlly'
            : 'defender';
        const lastDice =
          lastRole === 'defenderAlly'
            ? (tb?.defenderAllyDice ?? duelOutro.defenderDice)
            : duelOutro.defenderDice;
        const lastRerollFrom =
          lastRole === 'defenderAlly'
            ? tb?.defenderAllyDiceRerollFrom
            : duelOutro.defenderDiceRerollFrom;
        startDuelRollSequence(lastRole, lastDice, lastRerollFrom);
      }
      return;
    }

    if (suppressModal) {
      return;
    }

    if (pending?.type === 'STAR_RED_TEAM_DUEL_ROLL' && teamDuelPendingKey) {
      lastPlayedAtkDuelKeyRef.current = null;
      if (lastTeamBattleKeyRef.current !== teamDuelPendingKey) {
        lastTeamBattleKeyRef.current = teamDuelPendingKey;
        lastPlayedTeamRollKeysRef.current.clear();
        clearDuelTimers();
        setDuelRollAnim(null);
      }

      const rollSteps: Array<{
        role: 'attacker' | 'attackerAlly' | 'defender';
        dice: number | undefined;
        rerolledFrom?: number;
      }> = [
        { role: 'attacker', dice: teamDuelAtkDice, rerolledFrom: teamDuelAtkRerollFrom },
        { role: 'attackerAlly', dice: teamDuelAtkAllyDice, rerolledFrom: teamDuelAtkAllyRerollFrom },
        { role: 'defender', dice: teamDuelDefDice, rerolledFrom: teamDuelDefRerollFrom },
      ];
      const newRolls = rollSteps.filter(
        (s): s is { role: 'attacker' | 'attackerAlly' | 'defender'; dice: number; rerolledFrom?: number } =>
          s.dice !== undefined && !lastPlayedTeamRollKeysRef.current.has(s.role)
      );
      if (newRolls.length > 0) {
        const latest = newRolls[newRolls.length - 1];
        for (const r of newRolls) {
          lastPlayedTeamRollKeysRef.current.add(r.role);
        }
        startDuelRollSequence(latest.role, latest.dice, latest.rerolledFrom, 1080);
      }
      return;
    }

    lastTeamBattleKeyRef.current = null;
    lastPlayedTeamRollKeysRef.current.clear();

    if (pending?.type === 'STAR_RED_DUEL_ROLL') {
      if (duelPendingAtkDice !== undefined && duelPendingAtkId && duelPendingDefId) {
        const key = `${game.round}_${duelPendingAtkId}_${duelPendingDefId}_${duelPendingAtkDice}`;
        if (lastPlayedAtkDuelKeyRef.current !== key) {
          lastPlayedAtkDuelKeyRef.current = key;
          startDuelRollSequence('attacker', duelPendingAtkDice, duelPendingAtkRerollFrom, 1220);
        }
      } else {
        lastPlayedAtkDuelKeyRef.current = null;
        clearDuelTimers();
        setDuelRollAnim(null);
      }
      return;
    }

    lastPlayedAtkDuelKeyRef.current = null;
    clearDuelTimers();
    setDuelRollAnim(null);
  }, [
    duelOutro?.seq,
    suppressModal,
    pending?.type,
    duelPendingAtkDice,
    duelPendingAtkRerollFrom,
    duelPendingAtkId,
    duelPendingDefId,
    teamDuelPendingKey,
    teamDuelAtkDice,
    teamDuelAtkRerollFrom,
    teamDuelAtkAllyDice,
    teamDuelAtkAllyRerollFrom,
    teamDuelDefDice,
    teamDuelDefRerollFrom,
    game.round,
  ]);

  const enableStrategyCards = Boolean(game.config.strategyCards);
  const enableTeamDuel = Boolean(
    game.config.redStarTeamDuel && game.players.filter((p) => !p.bankrupt).length > 4
  );
  const wheelSlots = getLotteryWheelSlots(enableStrategyCards);
  const filteredBaseCards = enableTeamDuel
    ? [...CHANCE_CARDS, ...TEAM_DUEL_CHANCE_CARDS]
    : CHANCE_CARDS;
  const filteredStrategyCards = enableTeamDuel
    ? STRATEGY_CHANCE_CARDS
    : STRATEGY_CHANCE_CARDS.filter(
        (c) => !(c.effect.kind === 'gain_strategy_card' && c.effect.cardKind === 'team_duel_challenge')
      );
  const activePoolCount =
    (game.config.chanceCardMode === 'welfare'
      ? filteredBaseCards.filter((c) => !c.hardcoreOnly).length
      : filteredBaseCards.length) + (enableStrategyCards ? filteredStrategyCards.length : 0);

  const chanceDisplayCardId = pending?.type === 'CHANCE_DISPLAY' ? pending.card.id : '';
  const latestChanceLogId = game.logs[0]?.id ?? '';
  const isAIActor = Boolean(currentPlayer?.isAI || currentPlayer?.autoManaged);
  const watchedChanceKey =
    pending?.type === 'CHANCE_DISPLAY'
      ? `${currentPlayer?.id ?? ''}_${chanceDisplayCardId}_${latestChanceLogId}`
      : null;

  const runChanceWheelSpin = ({
    autoSendDraw,
    fastAI,
    startIndex = 0,
  }: {
    autoSendDraw: boolean;
    fastAI: boolean;
    startIndex?: number;
  }) => {
    if (!currentPlayer || drawSpinningRef.current) return;
    const slotCount = wheelSlots.length;
    const aiSpeed = game.config.aiSpeed ?? 1;
    // AI 抽奖比真人略微加快但保持节奏清晰：1x 约 1.05s，更高 AI 倍速略紧凑但不糊眼
    const aiScale =
      !fastAI
        ? 1
        : aiSpeed >= 3
          ? 0.56
          : aiSpeed === 2
            ? 0.64
            : aiSpeed === 1.5
              ? 0.72
              : 0.78;
    const scaleSpinMs = (ms: number, floor = 22) => Math.max(floor, Math.round(ms * aiScale));

    clearSpinTimers();
    drawSpinningRef.current = true;
    setDrawSpinning(true);
    setLockedSlotIdx(null);
    setRevealBurst(false);
    setActiveSlotIdx(startIndex);

    if (autoSendDraw) {
      // 提交服务器真抽卡
      const sendTimer = window.setTimeout(() => {
        onAction(currentPlayer.id, { type: 'CHANCE_DRAW' });
      }, 90);
      spinTimersRef.current.push(sendTimer);
    }

    const minLoops = fastAI ? 7 : slotCount;
    // 对 AI 观看模式已知目标格时，从目标往前倒推固定总步数，确保转盘耗时恒定(约0.7~0.95s)并把剩余>=1.3s留给抽中卡详情展示
    const fixedAISteps = 12;
    const effectiveStart =
      fastAI && !autoSendDraw && targetSlotRef.current !== null
        ? (targetSlotRef.current - fixedAISteps + slotCount * 4) % slotCount
        : startIndex;
    let current = effectiveStart;
    let stepsDone = 0;
    let decelerateQueue: number[] | null = null;
    setActiveSlotIdx(effectiveStart);

    const tickNext = () => {
      // 如果还没转满最低轮转步数，或服务端还没返回目标格，继续快速轮转
      if (stepsDone < minLoops || targetSlotRef.current === null) {
        current = (current + 1) % slotCount;
        stepsDone += 1;
        setActiveSlotIdx(current);
        soundService.playSpinTick(stepsDone);
        const gap = scaleSpinMs(fastAI ? 38 : stepsDone < 6 ? 45 : 52, 22);
        spinTimersRef.current.push(window.setTimeout(tickNext, gap));
        return;
      }

      // 已经拿到目标槽位且转满最低步数，计算剩余平滑减速步数精确停靠
      if (decelerateQueue === null) {
        const dist = (targetSlotRef.current - current + slotCount) % slotCount;
        const minTail = fastAI ? 3 : 4;
        const totalTail = fastAI ? dist : dist < minTail ? dist + slotCount : dist;
        decelerateQueue = Array.from({ length: totalTail }, (_, i) => {
          const left = totalTail - i;
          if (left === 1) return scaleSpinMs(fastAI ? 190 : 240, 105);
          if (left === 2) return scaleSpinMs(fastAI ? 145 : 180, 80);
          if (left === 3) return scaleSpinMs(fastAI ? 110 : 140, 60);
          if (left === 4) return scaleSpinMs(fastAI ? 82 : 110, 46);
          return scaleSpinMs(fastAI ? 60 : 72, 34);
        });
      }

      if (decelerateQueue.length > 0) {
        const gap = decelerateQueue.shift()!;
        current = (current + 1) % slotCount;
        stepsDone += 1;
        setActiveSlotIdx(current);
        soundService.playSpinTick(stepsDone);
        spinTimersRef.current.push(window.setTimeout(tickNext, gap));
        return;
      }

      // 精准停在目标格！锁定并闪烁后揭晓完整卡片
      setLockedSlotIdx(current);
      soundService.playCoin();
      const finishTimer = window.setTimeout(() => {
        drawSpinningRef.current = false;
        setDrawSpinning(false);
        setRevealBurst(true);
        if (resultSoundBadRef.current) {
          soundService.playLoseCoins();
        } else {
          soundService.playStar();
        }
      }, scaleSpinMs(fastAI ? 260 : 420, 160));
      spinTimersRef.current.push(finishTimer);
    };

    spinTimersRef.current.push(window.setTimeout(tickNext, scaleSpinMs(fastAI ? 40 : 60, 22)));
  };

  // 记录服务端返回卡面所属槽位，并在观战他人/AI 抽奖时于棋盘动画结束后自动同步播放转盘演出
  useEffect(() => {
    if (pending?.type === 'CHANCE_DISPLAY') {
      targetSlotRef.current = resolveWheelSlotByCard(pending.card, wheelSlots);
      resultSoundBadRef.current =
        pending.cashDelta < 0 || Boolean(pending.pendingGotoJail) || (pending.pendingMoveDelta ?? 0) < 0;

      if (
        !suppressModal &&
        !canControlCurrent &&
        watchedChanceKey &&
        lastWatchedChanceKeyRef.current !== watchedChanceKey
      ) {
        lastWatchedChanceKeyRef.current = watchedChanceKey;
        if (!drawSpinningRef.current) {
          runChanceWheelSpin({
            autoSendDraw: false,
            fastAI: isAIActor,
            startIndex: 0,
          });
        }
      } else if (canControlCurrent && watchedChanceKey) {
        lastWatchedChanceKeyRef.current = watchedChanceKey;
      }
      return;
    }

    targetSlotRef.current = null;
    resultSoundBadRef.current = false;

    if (pending?.type === 'CHANCE_DRAW') {
      if (!drawSpinningRef.current) {
        setLockedSlotIdx(null);
        setActiveSlotIdx(null);
        setRevealBurst(false);
      }
    } else {
      lastWatchedChanceKeyRef.current = null;
      clearSpinTimers();
      drawSpinningRef.current = false;
      setDrawSpinning(false);
      setActiveSlotIdx(null);
      setLockedSlotIdx(null);
      setRevealBurst(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending?.type, chanceDisplayCardId, watchedChanceKey, enableStrategyCards, suppressModal, canControlCurrent, isAIActor]);

  const triggerInteractiveChanceDraw = (startIndex = 0) => {
    if (!canControlCurrent) return;
    runChanceWheelSpin({
      autoSendDraw: true,
      fastAI: false,
      startIndex,
    });
  };

  // 终局结算弹窗（等待拼点、3D决斗/掠夺舞台、走步/飞行及资金提示动画全部播完后再弹出）
  if (game.phase === 'GAME_OVER' && game.rankings && !suppressGameOver) {
    const winner = game.rankings[0];
    const isFixedTeamOver = game.config.teamMode === 'fixed_2v2';
    const isBossHuntOver = game.config.teamMode === 'boss_hunt';
    const isRoundLimitOver = game.winReason === 'round_limit';
    const bossWinnerIsBoss =
      isBossHuntOver &&
      game.players.find((p) => p.id === winner?.playerId)?.factionRole === 'boss';
    const winnerTeamMeta =
      isFixedTeamOver && (game.winnerTeamId || winner?.teamId)
        ? TEAM_META[(game.winnerTeamId ?? winner?.teamId)!]
        : null;
    const winningEntries = winnerTeamMeta
      ? game.rankings.filter((r) => r.teamId === winnerTeamMeta.id)
      : winner
        ? [winner]
        : [];
    const teamTotalAnimals = winningEntries.reduce((s, r) => s + (r.bankrupt ? 0 : r.animalCount), 0);

    // 固定组队模式下按队伍归并（保留原始队伍排名顺序），默认收起队员明细
    const groupedTeams = isFixedTeamOver ? groupRankingsByTeam(game.rankings) : [];
    // 魔王围猎模式下按「大魔王」与「勇者讨伐联盟」两个阵营归并，默认收起队员与动物详情
    const groupedBossFactions = isBossHuntOver ? groupRankingsByBossFaction(game.rankings) : [];
    const bossAllianceCount = isBossHuntOver
      ? Math.max(2, game.players.filter((p) => p.factionRole === 'alliance').length)
      : 0;
    const bossWinReward = isBossHuntOver ? Math.min(8, bossAllianceCount + 3) : 0;
    const allyWinReward = isBossHuntOver ? Math.min(6, bossAllianceCount + 1) : 0;

    const rewardScopeCount = isFixedTeamOver
      ? groupedTeams.length || 2
      : game.players.length;
    const matchStartedAt = game.startedAt ?? null;
    const matchFinishedAt = game.finishedAt ?? null;
    const matchDurationText = formatMatchDuration(
      resolveMatchDurationMs(matchStartedAt, matchFinishedAt)
    );
    // 名次徽章配色：金 / 银 / 铜 / 普通
    const rankStyle = (rank: number) =>
      rank === 1
        ? { medal: 'from-yellow-300 via-amber-400 to-amber-600 text-white', ring: '#F59E0B', label: '🥇' }
        : rank === 2
          ? { medal: 'from-slate-200 via-slate-300 to-slate-500 text-white', ring: '#94A3B8', label: '🥈' }
          : rank === 3
            ? { medal: 'from-amber-200 via-orange-400 to-amber-700 text-white', ring: '#EA580C', label: '🥉' }
            : { medal: 'from-slate-100 to-slate-200 text-slate-600', ring: '#CBD5E1', label: '' };
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center overscroll-none bg-slate-950/70 p-2.5 backdrop-blur-sm sm:p-4">
        <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-amber-300 bg-[#FAF6ED] shadow-2xl sm:max-h-[90dvh] sm:rounded-3xl">
          {/* 顶部冠军横幅：手机端使用 dvh 与紧凑内边距，防止顶部标题超出屏幕视口 */}
          <div className="relative shrink-0 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-3.5 py-2.5 text-white sm:p-5">
            <div className="flex items-center gap-2.5 sm:flex-col sm:gap-2 sm:text-center">
              <div className="relative shrink-0">
                <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-white/25 shadow-inner ring-2 ring-white/60 sm:h-16 sm:w-16">
                  {winnerTeamMeta ? (
                    <span className="text-2xl sm:text-4xl">{winnerTeamMeta.emoji}</span>
                  ) : (
                    <PlayerAvatar
                      avatarEmoji={winner?.avatarEmoji ?? '🏆'}
                      avatarImage={winner?.avatarImage}
                      alt={winner?.playerName ?? '冠军'}
                      className="h-full w-full"
                      emojiClassName="text-2xl sm:text-4xl"
                    />
                  )}
                </div>
                <span className="absolute -right-1 -top-1.5 text-base drop-shadow sm:-top-2 sm:text-xl">👑</span>
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="flex items-center gap-1.5 text-[15px] font-black leading-tight sm:justify-center sm:text-2xl">
                  <Trophy className="h-4 w-4 shrink-0 sm:h-6 sm:w-6" />
                  <span className="truncate">
                    {isRoundLimitOver
                      ? isFixedTeamOver
                        ? '⏱️ 限时积分赛 · 2v2 终局结算'
                        : isBossHuntOver
                          ? bossWinnerIsBoss
                            ? '⏱️ 魔王围猎 · 大魔王守擂成功！'
                            : '⏱️ 魔王围猎 · 勇者限时讨伐成功！'
                          : '⏱️ 限时回合积分赛 · 终局结算'
                      : isFixedTeamOver
                        ? '动物大富翁 · 2v2 组队终局结算'
                        : isBossHuntOver
                          ? bossWinnerIsBoss
                            ? '👹 魔王围猎 · 魔王统治胜利！'
                            : '🛡️ 魔王围猎 · 勇者讨伐成功！'
                          : '动物大富翁 · 终局结算'}
                  </span>
                </h2>
                {winnerTeamMeta ? (
                  <p className="mt-0.5 text-[11px] font-semibold leading-snug text-amber-50 sm:text-sm">
                    🎉 恭喜 {winnerTeamMeta.emoji} <b>{winnerTeamMeta.name}</b>（
                    {winningEntries.map((m, idx) => (
                      <span key={m.playerId}>
                        {idx > 0 ? ' & ' : ''}
                        <PlayerNameTag
                          playerId={m.playerId}
                          playerName={m.playerName}
                          mySlotId={mySlotId}
                          variant="dark"
                          className="font-black text-white"
                        />
                      </span>
                    ))}
                    ）
                    {isRoundLimitOver
                      ? `在满 ${game.config.maxRounds} 轮后以全队综合积分 ${winningEntries.reduce(
                          (s, r) => s + (r.limitScore ?? r.totalAssets),
                          0
                        )} 分夺冠！`
                      : `以 ${teamTotalAnimals} 只动物夺得冠军！`}
                  </p>
                ) : isBossHuntOver ? (
                  <p className="mt-0.5 text-[11px] font-semibold leading-snug text-amber-50 sm:text-sm">
                    {isRoundLimitOver && bossWinnerIsBoss
                      ? `第 ${game.config.maxRounds} 轮回合已尽，勇者未能在限期内达成动物与破甲双达标，👑 大魔王 ${winner?.playerName ?? ''} 成功守擂获胜！`
                      : bossWinnerIsBoss
                        ? `👑 大魔王 ${winner?.playerName ?? ''} 成功守住霸主宝座（本局勇者累计破甲魔王 ${game.bossHuntState?.crackCount ?? 0} 次）！`
                        : `⚔️ 勇者联盟讨伐成功（破甲魔王 ${game.bossHuntState?.crackCount ?? 0}/${game.bossHuntState?.requiredCracks ?? 1} 次）！恭喜勇者阵营全员胜利！`}
                  </p>
                ) : (
                  <p className="mt-0.5 text-[11px] font-semibold leading-snug text-amber-50 sm:text-sm">
                    🎉 恭喜{' '}
                    <PlayerNameTag
                      playerId={winner?.playerId}
                      playerName={winner?.playerName}
                      mySlotId={mySlotId}
                      variant="dark"
                      className="font-black text-white"
                    />{' '}
                    {isRoundLimitOver
                      ? `在满 ${game.config.maxRounds} 轮后以综合积分 ${winner?.limitScore ?? winner?.totalAssets} 分夺冠！`
                      : `率先集齐 ${winner?.animalCount} 只动物夺冠！`}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2.5 sm:p-5">
            {(matchStartedAt || matchFinishedAt || matchDurationText) && (
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-amber-200/80 bg-white/90 px-2.5 py-1.5 text-[10.5px] font-semibold text-slate-600 shadow-2xs sm:mb-3 sm:px-3 sm:py-2 sm:text-xs">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {matchStartedAt && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
                      开始 {formatMatchDateTime(matchStartedAt)}
                    </span>
                  )}
                  {matchFinishedAt && (
                    <span className="inline-flex items-center gap-1">
                      {!matchStartedAt && <CalendarClock className="h-3.5 w-3.5 text-slate-400" />}
                      结束 {formatMatchDateTime(matchFinishedAt)}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span>共 {game.round} 轮</span>
                  {matchDurationText && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-extrabold text-amber-800">
                      <Timer className="h-3 w-3" />
                      时长 {matchDurationText}
                    </span>
                  )}
                </div>
              </div>
            )}
            <div className="mb-2.5 space-y-1 text-[10.5px] font-semibold text-slate-500 sm:mb-3 sm:space-y-1.5 sm:text-xs">
              <p className="leading-snug">
                {isBossHuntOver
                  ? isRoundLimitOver
                    ? `已达第 ${game.config.maxRounds} 轮限时上限（勇者破甲 ${game.bossHuntState?.crackCount ?? 0}/${game.bossHuntState?.requiredCracks ?? 1} 次 · 目标 ${game.bossHuntState?.animalGoal ?? 16} 只动物），点击阵营卡片可展开查看完整成员与动物详情`
                    : `魔王围猎 1v${bossAllianceCount} 按「大魔王」与「勇者讨伐联盟」阵营结算，点击卡片右侧按钮可展开查看详情`
                  : isRoundLimitOver
                    ? `已达第 ${game.config.maxRounds} 轮上限，按综合积分（资产 + 生态套装×400 + 拼字×300 + 决斗胜场×200）排名`
                    : isFixedTeamOver
                      ? `固定组队 2v2 除冠军队外按全队「现金 + 持有动物原价(攻击力)」总资产排名（本局 ${rewardScopeCount} 支队伍，目标 ${game.config.teamWinAnimalCount ?? TEAM_MODE_DEFAULT_WIN_ANIMALS} 只）`
                      : `其余玩家按「现金 + 持有动物原价(攻击力)」总资产排名（本局 ${game.players.length} 人）`}
              </p>
              <div className="flex flex-wrap gap-1">
                {isBossHuntOver ? (
                  <>
                    <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-800">
                      👹 魔王胜 +{bossWinReward} 积分
                    </span>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      🛡️ 勇者胜存活 +{allyWinReward} 积分（破产 +1）
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      败方阵营 +0
                    </span>
                  </>
                ) : (
                  <>
                    {(isFixedTeamOver
                      ? getTeamRankRewardList(rewardScopeCount)
                      : getRankRewardList(rewardScopeCount)
                    ).map(({ rank, score }) => (
                      <span
                        key={rank}
                        className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800"
                      >
                        {isFixedTeamOver ? `第${rank}队` : `第${rank}名`} +{score}
                      </span>
                    ))}
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {isFixedTeamOver ? '其余队 / 全队破产 +0' : '其余名次 / 破产 +0'}
                    </span>
                  </>
                )}
              </div>
            </div>

            {isBossHuntOver ? (
              <div className="space-y-2.5">
                {groupedBossFactions.map((faction) => {
                  const isBossFaction = faction.factionRole === 'boss';
                  const st = rankStyle(faction.rank);
                  const allianceMeta = !isBossFaction
                    ? getBossAllianceTeamMeta(faction.teamId ?? game.config.bossAllianceTeamColor)
                    : null;
                  const cardKey = `boss_faction_${faction.factionKey}`;
                  const isExpanded = Boolean(expandedGameOverTeams[cardKey]);
                  const bossMember = isBossFaction ? faction.members[0] : null;
                  const bossPlayer = bossMember
                    ? game.players.find((p) => p.id === bossMember.playerId)
                    : null;

                  return (
                    <div
                      key={faction.factionKey}
                      className={`rounded-2xl border-2 p-2.5 transition sm:p-3 ${
                        faction.isWinner
                          ? isBossFaction
                            ? 'border-purple-400 bg-gradient-to-br from-purple-50 to-fuchsia-50 shadow-[0_4px_14px_rgba(147,51,234,0.18)]'
                            : 'border-amber-400 bg-gradient-to-br from-amber-50 to-yellow-50 shadow-[0_4px_14px_rgba(245,158,11,0.18)]'
                          : faction.allBankrupt
                            ? 'border-slate-200 bg-slate-100 opacity-75'
                            : isBossFaction
                              ? 'border-purple-200/80 bg-white'
                              : 'border-amber-200/70 bg-white'
                      }`}
                    >
                      {/* 阵营汇总行 */}
                      <div className="flex items-center gap-2.5 sm:gap-3">
                        <div className="relative shrink-0">
                          <div
                            className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-[3px] bg-white text-xl shadow-2xs sm:h-12 sm:w-12 sm:text-2xl"
                            style={{
                              borderColor: isBossFaction
                                ? BOSS_FACTION_META.color
                                : (allianceMeta?.color ?? st.ring),
                            }}
                          >
                            {isBossFaction && bossMember ? (
                              <PlayerAvatar
                                avatarEmoji={bossMember.avatarEmoji}
                                avatarImage={bossMember.avatarImage}
                                alt={bossMember.playerName}
                                className="h-full w-full"
                                emojiClassName="text-xl sm:text-2xl"
                              />
                            ) : (
                              <span>{allianceMeta?.emoji ?? '🛡️'}</span>
                            )}
                          </div>
                          {isBossFaction && (
                            <span
                              className="absolute -left-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-purple-600 text-[11px] shadow ring-2 ring-white"
                              title="大魔王"
                            >
                              👹
                            </span>
                          )}
                          {!isBossFaction && (
                            <span
                              className="absolute -left-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full text-[11px] shadow ring-2 ring-white"
                              style={{
                                backgroundColor: allianceMeta?.color ?? '#2563EB',
                                color: allianceMeta?.solidTextColor ?? '#FFFFFF',
                              }}
                              title="勇者讨伐联盟"
                            >
                              🛡️
                            </span>
                          )}
                          <span
                            className={`absolute -bottom-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-br px-1 text-[10px] font-black shadow ring-2 ring-white ${st.medal}`}
                          >
                            {faction.rank}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-black text-slate-500">
                              {st.label && <span className="text-sm leading-none">{st.label}</span>}
                              {faction.isWinner ? '胜方阵营' : '败方阵营'}
                            </span>
                            {isBossFaction ? (
                              <span className="inline-flex items-center gap-1 rounded-md bg-purple-600 px-1.5 py-0.5 text-[10.5px] font-black text-white">
                                <span>👹</span>
                                <span>👑 大魔王</span>
                              </span>
                            ) : (
                              <span
                                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-black"
                                style={{
                                  backgroundColor: allianceMeta?.color ?? '#2563EB',
                                  color: allianceMeta?.solidTextColor ?? '#FFFFFF',
                                }}
                              >
                                <span>🛡️</span>
                                <span>勇者讨伐联盟 ({faction.members.length}人)</span>
                              </span>
                            )}
                            {faction.allBankrupt && (
                              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                {isBossFaction ? '魔王破产' : '全盟破产'}
                              </span>
                            )}
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-black text-slate-900">
                            {faction.members.map((m, idx) => (
                              <span key={m.playerId} className="inline-flex items-center gap-1">
                                {idx > 0 && <span className="text-slate-300">&</span>}
                                <PlayerAvatar
                                  avatarEmoji={m.avatarEmoji}
                                  avatarImage={m.avatarImage}
                                  alt={m.playerName}
                                  className="h-4 w-4 shrink-0 border bg-white"
                                  emojiClassName="text-[10px]"
                                />
                                <PlayerNameTag
                                  playerId={m.playerId}
                                  playerName={m.playerName}
                                  mySlotId={mySlotId}
                                  className="max-w-[90px] truncate text-xs font-black"
                                />
                                {m.isAI && (
                                  <span className="rounded bg-indigo-100 px-1 py-0.2 text-[9px] font-bold text-indigo-700">
                                    AI
                                  </span>
                                )}
                                {m.bankrupt && (
                                  <span className="rounded bg-rose-100 px-1 py-0.2 text-[9px] font-bold text-rose-700">
                                    破产
                                  </span>
                                )}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <div className="text-[10px] font-semibold text-slate-400">
                            {isBossFaction ? '魔王总资产' : '联盟总资产'}
                          </div>
                          <div className="text-lg font-black leading-tight text-amber-700 sm:text-xl">
                            {faction.totalAssets}
                          </div>
                        </div>
                      </div>

                      {/* 汇总数据条 + 点开查看详情按钮 */}
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-dashed border-amber-200/80 pt-2 text-[10.5px] font-semibold sm:text-[11px]">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="rounded-lg bg-emerald-50 px-2 py-0.5 font-extrabold text-emerald-700">
                            🐾 {isBossFaction ? '魔王' : '联盟'} {faction.totalAnimals} 只 · 折算{' '}
                            {faction.totalAnimalValue}
                          </span>
                          <span className="rounded-lg bg-sky-50 px-2 py-0.5 text-sky-700">
                            {!isBossFaction && game.config.teamEconomyMode === 'shared_wallet'
                              ? `🏦 联合金库 ${faction.totalCash}`
                              : `💰 现金 ${faction.totalCash}`}
                          </span>
                          {isBossFaction && game.bossHuntState && (
                            <span className="rounded-lg bg-purple-50 px-2 py-0.5 font-bold text-purple-700">
                              💥 被破甲 {game.bossHuntState.crackCount}/{game.bossHuntState.requiredCracks} 次
                            </span>
                          )}
                          {faction.scoreEarned > 0 && (
                            <span className="rounded-lg bg-gradient-to-r from-amber-400 to-orange-400 px-2 py-0.5 font-black text-white">
                              +{faction.scoreEarned} 积分{isBossFaction ? '' : '/人'}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedGameOverTeams((prev) => ({
                              ...prev,
                              [cardKey]: !prev[cardKey],
                            }))
                          }
                          className={`inline-flex shrink-0 items-center gap-0.5 rounded-lg border px-2 py-0.5 text-[10.5px] font-black transition active:scale-95 ${
                            isBossFaction
                              ? 'border-purple-300 bg-purple-50/90 text-purple-900 hover:bg-purple-100'
                              : 'border-amber-300 bg-amber-50/90 text-amber-900 hover:bg-amber-100'
                          }`}
                        >
                          <span>
                            {isExpanded
                              ? '收起详情'
                              : isBossFaction
                                ? '查看魔王详情'
                                : `查看勇者 (${faction.members.length})`}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>

                      {/* 展开后的阵营成员与动物阵容明细 */}
                      {isExpanded && (
                        <div className="mt-2 space-y-1.5 border-t border-amber-200/70 pt-2">
                          {faction.members.map((r) => {
                            const memberPlayer =
                              (isBossFaction ? bossPlayer : null) ??
                              game.players.find((p) => p.id === r.playerId);
                            const memberEarned = r.scoreEarned ?? 0;
                            const ridingAnimal = memberPlayer?.ridingAnimalId
                              ? memberPlayer.animals.find(
                                  (a) => a.instanceId === memberPlayer.ridingAnimalId
                                )
                              : memberPlayer?.animals[0];
                            const ridingName = ridingAnimal
                              ? getAnimalDef(ridingAnimal.animalId).name
                              : null;

                            return (
                              <div
                                key={r.playerId}
                                className={`rounded-xl border p-2 ${
                                  r.bankrupt
                                    ? 'border-slate-200 bg-slate-100/80 opacity-75'
                                    : isBossFaction
                                      ? 'border-purple-200/80 bg-white/95'
                                      : 'border-amber-200/70 bg-white/95'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex min-w-0 items-center gap-2">
                                    <PlayerAvatar
                                      avatarEmoji={r.avatarEmoji}
                                      avatarImage={r.avatarImage}
                                      alt={r.playerName}
                                      className="h-7 w-7 shrink-0 border bg-white"
                                      emojiClassName="text-sm"
                                    />
                                    <div className="flex min-w-0 flex-wrap items-center gap-1">
                                      <span className="text-[11px]">
                                        {isBossFaction ? '👹' : '🛡️'}
                                      </span>
                                      <PlayerNameTag
                                        playerId={r.playerId}
                                        playerName={r.playerName}
                                        mySlotId={mySlotId}
                                        className="truncate text-xs font-black text-slate-900"
                                      />
                                      {r.isAI && (
                                        <span className="shrink-0 rounded bg-indigo-100 px-1 py-0.2 text-[9px] font-bold text-indigo-700">
                                          AI
                                        </span>
                                      )}
                                      {r.bankrupt && (
                                        <span className="shrink-0 rounded bg-rose-100 px-1 py-0.2 text-[9px] font-bold text-rose-700">
                                          破产
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <div className="shrink-0 text-right">
                                    <span className="text-[10px] font-semibold text-slate-400">
                                      个人资产{' '}
                                    </span>
                                    <span className="text-sm font-black text-amber-700">
                                      {r.totalAssets}
                                    </span>
                                  </div>
                                </div>
                                <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px] font-semibold">
                                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">
                                    🐾 动物 {r.animalCount} 只 · 折算 {r.animalValue}
                                  </span>
                                  <span className="rounded bg-sky-50 px-1.5 py-0.5 text-sky-700">
                                    {!isBossFaction && game.config.teamEconomyMode === 'shared_wallet'
                                      ? faction.members.filter((m) => !m.bankrupt).length <= 1
                                        ? `🏦 联合金库 ${r.cash}`
                                        : `🏦 金库分摊 ${r.cash}`
                                      : `💰 现金 ${r.cash}`}
                                  </span>
                                  {ridingName && (
                                    <span className="rounded bg-purple-50 px-1.5 py-0.5 font-bold text-purple-700">
                                      {isBossFaction ? '👑 本命：' : '🐾 坐骑：'}
                                      {ridingName}
                                    </span>
                                  )}
                                  {memberEarned > 0 && (
                                    <span className="rounded bg-amber-500 px-1.5 py-0.5 font-black text-white">
                                      +{memberEarned} 积分
                                    </span>
                                  )}
                                  {r.totalScore !== undefined && (
                                    <span className="rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-800">
                                      历史总分 {r.totalScore}
                                    </span>
                                  )}
                                </div>
                                {memberPlayer && memberPlayer.animals.length > 0 && (
                                  <div className="mt-1.5 flex flex-wrap gap-1 border-t border-slate-100 pt-1.5">
                                    {memberPlayer.animals.map((a) => {
                                      const def = getAnimalDef(a.animalId);
                                      const effAtk = Math.max(0, def.attack + (a.bonusAttack ?? 0));
                                      const isStarterMount = a.tileId.startsWith('starter_boss_');
                                      return (
                                        <span
                                          key={a.instanceId}
                                          className={`inline-flex items-center gap-1 rounded-lg border px-1.5 py-0.5 text-[10px] font-bold ${
                                            isStarterMount
                                              ? 'border-purple-300 bg-purple-50 text-purple-900'
                                              : 'border-amber-200/80 bg-[#FAF6ED] text-slate-700'
                                          }`}
                                        >
                                          <span>{isStarterMount ? '👑' : def.emoji}</span>
                                          <span>{def.name}</span>
                                          <span className="text-rose-600">{effAtk}</span>
                                        </span>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : isFixedTeamOver ? (
              <div className="space-y-2.5">
                {groupedTeams.map((team) => {
                  const st = rankStyle(team.rank);
                  const teamMeta = team.teamId ? TEAM_META[team.teamId] : null;
                  const isExpanded = Boolean(expandedGameOverTeams[team.teamKey]);
                  const earned =
                    team.earnedPerMember ||
                    getTeamRankRewardScore(team.rank, rewardScopeCount, team.allBankrupt);

                  return (
                    <div
                      key={team.teamKey}
                      className={`rounded-2xl border-2 p-2.5 transition sm:p-3 ${
                        team.isWinner
                          ? 'border-amber-400 bg-gradient-to-br from-amber-50 to-yellow-50 shadow-[0_4px_14px_rgba(245,158,11,0.18)]'
                          : team.allBankrupt
                            ? 'border-slate-200 bg-slate-100 opacity-75'
                            : 'border-amber-200/70 bg-white'
                      }`}
                    >
                      {/* 队伍汇总行 */}
                      <div className="flex items-center gap-2.5 sm:gap-3">
                        <div className="relative shrink-0">
                          <div
                            className="flex h-11 w-11 items-center justify-center rounded-full border-[3px] bg-white text-xl shadow-2xs sm:h-12 sm:w-12 sm:text-2xl"
                            style={{ borderColor: st.ring }}
                          >
                            {teamMeta?.emoji ?? '🏆'}
                          </div>
                          <span
                            className={`absolute -bottom-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-br px-1 text-[10px] font-black shadow ring-2 ring-white ${st.medal}`}
                          >
                            {team.rank}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-black text-slate-500">
                              {st.label && <span className="text-sm leading-none">{st.label}</span>}
                              第 {team.rank} 队
                            </span>
                            {teamMeta && (
                              <span
                                className="inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.2 text-[10.5px] font-black"
                                style={{
                                  backgroundColor: teamMeta.badgeBg,
                                  borderColor: teamMeta.borderTint,
                                  color: teamMeta.textColor,
                                }}
                              >
                                {teamMeta.emoji} {teamMeta.name}
                              </span>
                            )}
                            {team.allBankrupt && (
                              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                全队破产
                              </span>
                            )}
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-black text-slate-900">
                            {team.members.map((m, idx) => (
                              <span key={m.playerId} className="inline-flex items-center gap-1">
                                {idx > 0 && <span className="text-slate-300">&</span>}
                                <PlayerAvatar
                                  avatarEmoji={m.avatarEmoji}
                                  avatarImage={m.avatarImage}
                                  alt={m.playerName}
                                  className="h-4 w-4 shrink-0 border bg-white"
                                  emojiClassName="text-[10px]"
                                />
                                <PlayerNameTag
                                  playerId={m.playerId}
                                  playerName={m.playerName}
                                  mySlotId={mySlotId}
                                  className="max-w-[80px] truncate text-xs font-black"
                                />
                                {m.isAI && (
                                  <span className="rounded bg-indigo-100 px-1 py-0.2 text-[9px] font-bold text-indigo-700">
                                    AI
                                  </span>
                                )}
                                {m.bankrupt && (
                                  <span className="rounded bg-rose-100 px-1 py-0.2 text-[9px] font-bold text-rose-700">
                                    破产
                                  </span>
                                )}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <div className="text-[10px] font-semibold text-slate-400">
                            {isRoundLimitOver ? '全队综合积分' : '全队总资产'}
                          </div>
                          <div className="text-lg font-black leading-tight text-amber-700 sm:text-xl">
                            {isRoundLimitOver
                              ? team.members.reduce((s, m) => s + (m.limitScore ?? 0), 0)
                              : team.totalAssets}
                          </div>
                        </div>
                      </div>

                      {/* 队伍汇总徽章 + 展开队员完整数据开关 */}
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-dashed border-amber-200/80 pt-2 text-[10.5px] font-semibold sm:text-[11px]">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="rounded-lg bg-emerald-50 px-2 py-0.5 font-extrabold text-emerald-700">
                            🐾 全队 {team.totalAnimals} 只 · 折算 {team.totalAnimalValue}
                          </span>
                          <span className="rounded-lg bg-sky-50 px-2 py-0.5 text-sky-700">
                            {game.config.teamEconomyMode === 'shared_wallet'
                              ? `🏦 联合金库 ${team.totalCash}`
                              : `💰 现金 ${team.totalCash}`}
                          </span>
                          {earned > 0 && (
                            <span className="rounded-lg bg-gradient-to-r from-amber-400 to-orange-400 px-2 py-0.5 font-black text-white">
                              +{earned} 积分/人
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedGameOverTeams((prev) => ({
                              ...prev,
                              [team.teamKey]: !prev[team.teamKey],
                            }))
                          }
                          className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-amber-300 bg-amber-50/90 px-2 py-0.5 text-[10.5px] font-black text-amber-900 transition hover:bg-amber-100 active:scale-95"
                        >
                          <span>{isExpanded ? '收起队员' : `查看队员 (${team.members.length})`}</span>
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>

                      {/* 展开后的队员个人完整数据明细 */}
                      {isExpanded && (
                        <div className="mt-2 space-y-1.5 border-t border-amber-200/70 pt-2">
                          {team.members.map((r) => {
                            const memberEarned =
                              r.scoreEarned ??
                              getTeamRankRewardScore(team.rank, rewardScopeCount, team.allBankrupt);
                            return (
                              <div
                                key={r.playerId}
                                className={`rounded-xl border p-2 ${
                                  r.bankrupt
                                    ? 'border-slate-200 bg-slate-100/80 opacity-75'
                                    : 'border-amber-200/70 bg-white/95'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex min-w-0 items-center gap-2">
                                    <PlayerAvatar
                                      avatarEmoji={r.avatarEmoji}
                                      avatarImage={r.avatarImage}
                                      alt={r.playerName}
                                      className="h-7 w-7 shrink-0 border bg-white"
                                      emojiClassName="text-sm"
                                    />
                                    <div className="flex min-w-0 items-center gap-1">
                                      <PlayerNameTag
                                        playerId={r.playerId}
                                        playerName={r.playerName}
                                        mySlotId={mySlotId}
                                        className="truncate text-xs font-black text-slate-900"
                                      />
                                      {r.isAI && (
                                        <span className="shrink-0 rounded bg-indigo-100 px-1 py-0.2 text-[9px] font-bold text-indigo-700">
                                          AI
                                        </span>
                                      )}
                                      {r.bankrupt && (
                                        <span className="shrink-0 rounded bg-rose-100 px-1 py-0.2 text-[9px] font-bold text-rose-700">
                                          破产
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <div className="shrink-0 text-right">
                                    <span className="text-[10px] font-semibold text-slate-400">
                                      {isRoundLimitOver ? '综合积分 ' : '个人资产 '}
                                    </span>
                                    <span className="text-sm font-black text-amber-700">
                                      {isRoundLimitOver ? (r.limitScore ?? r.totalAssets) : r.totalAssets}
                                    </span>
                                  </div>
                                </div>
                                {isRoundLimitOver && r.limitScoreBreakdown && !r.bankrupt && (
                                  <div className="mt-1 flex flex-wrap gap-1 text-[9.5px] font-bold text-indigo-700">
                                    <span className="rounded bg-indigo-50 px-1.5 py-0.2">
                                      资产 {r.limitScoreBreakdown.assets}
                                    </span>
                                    {r.limitScoreBreakdown.ecoSetsBonus > 0 && (
                                      <span className="rounded bg-teal-50 px-1.5 py-0.2 text-teal-700">
                                        生态 +{r.limitScoreBreakdown.ecoSetsBonus}
                                      </span>
                                    )}
                                    {r.limitScoreBreakdown.wordBonus > 0 && (
                                      <span className="rounded bg-purple-50 px-1.5 py-0.2 text-purple-700">
                                        拼字 +{r.limitScoreBreakdown.wordBonus}
                                      </span>
                                    )}
                                    {r.limitScoreBreakdown.duelBonus > 0 && (
                                      <span className="rounded bg-rose-50 px-1.5 py-0.2 text-rose-700">
                                        决斗 +{r.limitScoreBreakdown.duelBonus}
                                      </span>
                                    )}
                                  </div>
                                )}
                                <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px] font-semibold">
                                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">
                                    🐾 动物 {r.animalCount} 只 · 折算 {r.animalValue}
                                  </span>
                                  <span className="rounded bg-sky-50 px-1.5 py-0.5 text-sky-700">
                                    {game.config.teamEconomyMode === 'shared_wallet'
                                      ? team.members.filter((m) => !m.bankrupt).length <= 1
                                        ? `🏦 联合金库 ${r.cash}`
                                        : `🏦 金库分摊 ${r.cash}`
                                      : `💰 现金 ${r.cash}`}
                                  </span>
                                  {memberEarned > 0 && (
                                    <span className="rounded bg-amber-500 px-1.5 py-0.5 font-black text-white">
                                      +{memberEarned} 积分
                                    </span>
                                  )}
                                  {r.totalScore !== undefined && (
                                    <span className="rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-800">
                                      历史总分 {r.totalScore}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2.5">
                {game.rankings.map((r) => {
                  const st = rankStyle(r.rank);
                  const rPlayer = game.players.find((p) => p.id === r.playerId);
                  const rBossRole = isBossHuntOver ? rPlayer?.factionRole : undefined;
                  return (
                    <div
                      key={r.playerId}
                      className={`rounded-2xl border-2 p-2.5 sm:p-3 ${
                        r.isWinner
                          ? 'border-amber-400 bg-gradient-to-br from-amber-50 to-yellow-50 shadow-[0_4px_14px_rgba(245,158,11,0.18)]'
                          : r.bankrupt
                            ? 'border-slate-200 bg-slate-100 opacity-70'
                            : 'border-amber-200/70 bg-white'
                      }`}
                    >
                      {/* 第一行：头像（带名次角标） · 名称 · 总资产 */}
                      <div className="flex items-center gap-2.5 sm:gap-3">
                        <div className="relative shrink-0">
                          <div
                            className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-[3px] bg-white sm:h-12 sm:w-12"
                            style={{ borderColor: st.ring }}
                          >
                            <PlayerAvatar
                              avatarEmoji={r.avatarEmoji}
                              avatarImage={r.avatarImage}
                              alt={r.playerName}
                              className="h-full w-full"
                              emojiClassName="text-xl sm:text-2xl"
                            />
                          </div>
                          <span
                            className={`absolute -bottom-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-br px-1 text-[10px] font-black shadow ring-2 ring-white ${st.medal}`}
                          >
                            {r.rank}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400">
                            {st.label && <span className="text-sm leading-none">{st.label}</span>}
                            第 {r.rank} 名
                          </div>
                          <div className="flex min-w-0 items-center gap-1.5">
                            <PlayerNameTag
                              playerId={r.playerId}
                              playerName={r.playerName}
                              mySlotId={mySlotId}
                              className="truncate text-sm font-black text-slate-900 sm:text-base"
                            />
                            {rBossRole && (() => {
                              const aMeta =
                                rBossRole === 'alliance'
                                  ? getBossAllianceTeamMeta(rPlayer?.teamId ?? game.config.bossAllianceTeamColor)
                                  : null;
                              return (
                                <span
                                  className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-black"
                                  style={
                                    rBossRole === 'boss'
                                      ? {
                                          backgroundColor: BOSS_FACTION_META.color,
                                          color: BOSS_FACTION_META.solidTextColor,
                                        }
                                      : {
                                          backgroundColor: aMeta?.color ?? '#2563EB',
                                          color: aMeta?.solidTextColor ?? '#FFFFFF',
                                        }
                                  }
                                >
                                  {rBossRole === 'boss' ? '👑 魔王' : '🛡️ 勇者'}
                                </span>
                              );
                            })()}
                            {r.isAI && (
                              <span className="shrink-0 rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                                AI
                              </span>
                            )}
                            {r.bankrupt && (
                              <span className="shrink-0 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                破产
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <div className="text-[10px] font-semibold text-slate-400">
                            {isRoundLimitOver ? '综合积分' : '总资产'}
                          </div>
                          <div className="text-lg font-black leading-tight text-amber-700 sm:text-xl">
                            {isRoundLimitOver ? (r.limitScore ?? r.totalAssets) : r.totalAssets}
                          </div>
                        </div>
                      </div>

                      {isRoundLimitOver && r.limitScoreBreakdown && !r.bankrupt && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px] font-bold text-indigo-700">
                          <span className="rounded bg-indigo-50 px-1.5 py-0.5">
                            资产 {r.limitScoreBreakdown.assets}
                          </span>
                          {r.limitScoreBreakdown.ecoSetsBonus > 0 && (
                            <span className="rounded bg-teal-50 px-1.5 py-0.5 text-teal-700">
                              生态套装 +{r.limitScoreBreakdown.ecoSetsBonus}
                            </span>
                          )}
                          {r.limitScoreBreakdown.wordBonus > 0 && (
                            <span className="rounded bg-purple-50 px-1.5 py-0.5 text-purple-700">
                              拼字 +{r.limitScoreBreakdown.wordBonus}
                            </span>
                          )}
                          {r.limitScoreBreakdown.duelBonus > 0 && (
                            <span className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700">
                              决斗胜场 +{r.limitScoreBreakdown.duelBonus}
                            </span>
                          )}
                        </div>
                      )}

                      {(() => {
                        const earned =
                          r.scoreEarned ?? getRankRewardScore(r.rank, game.players.length, r.bankrupt);
                        return (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-dashed border-amber-200/80 pt-2 text-[10.5px] font-semibold sm:text-[11px]">
                            <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-emerald-700">
                              🐾 动物 {r.animalCount} 只 · 折算 {r.animalValue}
                            </span>
                            <span className="rounded-lg bg-sky-50 px-2 py-0.5 text-sky-700">
                              💰 现金 {r.cash}
                            </span>
                            {earned > 0 && (
                              <span className="rounded-lg bg-gradient-to-r from-amber-400 to-orange-400 px-2 py-0.5 font-black text-white">
                                +{earned} 积分
                              </span>
                            )}
                            {r.totalScore !== undefined && (
                              <span className="rounded-lg bg-amber-100 px-2 py-0.5 font-bold text-amber-800">
                                历史总分 {r.totalScore}
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-amber-200 bg-white/80 px-3 py-2.5 sm:px-6 sm:py-4">
            {typeof game.matchId === 'number' && game.matchId > 0 ? (
              <button
                type="button"
                onClick={() => setShowGameOverReview(true)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-300 bg-indigo-50 px-4 py-2 text-xs font-extrabold text-indigo-800 shadow-sm transition hover:bg-indigo-100 sm:w-auto sm:text-sm"
              >
                <Sparkles className="h-4 w-4 text-indigo-600" />
                <span>查看本局复盘与走势</span>
              </button>
            ) : (
              <span />
            )}

            {isHost && onRestartToLobby ? (
              <button
                onClick={onRestartToLobby}
                className="w-full rounded-xl bg-amber-500 px-6 py-2.5 text-xs font-extrabold text-white shadow hover:bg-amber-600 sm:w-auto sm:text-sm"
              >
                返回房间大厅再来一局
              </button>
            ) : (
              <span className="w-full text-center text-xs font-semibold text-slate-500 sm:w-auto">
                等待房主开启下一局...
              </span>
            )}
          </div>
        </div>
        {showGameOverReview && typeof game.matchId === 'number' && game.matchId > 0 && (
          <MatchReviewModal
            matchId={game.matchId}
            focusPlayerName={game.players.find((p) => p.id === mySlotId)?.name ?? null}
            onClose={() => setShowGameOverReview(false)}
          />
        )}
      </div>
    );
  }

  const hasActiveDuelModal =
    Boolean(duelOutro) ||
    (!suppressModal &&
      (pending?.type === 'STAR_RED_DUEL_ROLL' || pending?.type === 'STAR_RED_TEAM_DUEL_ROLL'));
  const hasActiveTeamDuelModal =
    Boolean(duelOutro?.teamBattle) ||
    (!duelOutro && !suppressModal && pending?.type === 'STAR_RED_TEAM_DUEL_ROLL');
  // 幸运抽奖转盘、结果揭晓与黑市拍卖对全房间玩家及观战者同步公开展示，仅当事人本人可点击操纵
  const hasActiveChanceModal =
    !suppressModal && (pending?.type === 'CHANCE_DRAW' || pending?.type === 'CHANCE_DISPLAY');
  const hasActiveAuctionModal = !suppressModal && pending?.type === 'ANIMAL_AUCTION';
  const hasActiveOpeningPickModal =
    !suppressModal &&
    (pending?.type === 'LORD_TALENT_PICK' ||
      pending?.type === 'TEAM_ROLE_PICK' ||
      pending?.type === 'ASTROLOGER_STEP_CHOICE');
  const isSharedLiveModal =
    hasActiveDuelModal || hasActiveChanceModal || hasActiveAuctionModal || hasActiveOpeningPickModal;

  if (!hasActiveDuelModal && (suppressModal || game.phase === 'GAME_OVER' || !pending || !currentPlayer)) return null;

  // 开局掷骰选角直接通过底部主按钮操作，不遮挡棋盘
  if (!hasActiveDuelModal && pending?.type === 'START_CORNER_ROLL') return null;

  // 若当前正在行动的是其他在线玩家或 AI，仅共享直播类弹窗（红星决斗、幸运大抽奖、黑市拍卖、开局天赋/职业挑选）面向所有人展示
  if (!isSharedLiveModal && !canControlCurrent) {
    return null;
  }

  const send = (action: GameActionPayload) =>
    onAction(getPendingActorId(game) ?? currentPlayer?.id ?? '', action);
  const isStarBlackModal = !hasActiveDuelModal && pending?.type === 'STAR_BLACK_SELECT';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-2 backdrop-blur-[2px] sm:p-4">
      <div
        className={`w-full rounded-2xl border-2 border-amber-300 bg-[#FAF6ED] shadow-2xl sm:rounded-3xl ${
          isStarBlackModal
            ? 'flex max-h-[92dvh] max-w-xl flex-col overflow-hidden sm:max-h-[90dvh] sm:max-w-2xl md:max-w-4xl lg:max-w-5xl'
            : `max-h-[94dvh] overflow-y-auto ${
                pending?.type === 'LORD_TALENT_PICK' ||
                pending?.type === 'TEAM_ROLE_PICK' ||
                pending?.type === 'ASTROLOGER_STEP_CHOICE'
                  ? 'max-w-2xl'
                  : pending?.type === 'STAR_RED_TEAM_PICK' ||
                      pending?.type === 'ANIMAL_AUCTION' ||
                      hasActiveTeamDuelModal
                    ? 'max-w-xl'
                    : 'max-w-lg'
              }`
        }`}
      >
        {/* 红星 2v2 双打拼点波动（四人依次投掷拼点骰界面，含立体骰子动画） */}
        {hasActiveTeamDuelModal && (() => {
          const tbData = duelOutro?.teamBattle
            ? {
                attacker: {
                  playerId: duelOutro.attackerId,
                  playerName: duelOutro.attackerName,
                  avatarEmoji: duelOutro.attackerEmoji,
                  avatarImage: duelOutro.attackerAvatarImage,
                  color: duelOutro.attackerColor,
                  animalId: duelOutro.attackerAnimalId,
                  basePower: duelOutro.attackerBasePower,
                  dice: duelOutro.attackerDice as number | undefined,
                  rerolledFrom: duelOutro.attackerDiceRerollFrom,
                },
                attackerAlly: duelOutro.teamBattle.attackerAllyId && duelOutro.teamBattle.attackerAllyAnimalId
                  ? {
                      playerId: duelOutro.teamBattle.attackerAllyId,
                      playerName: duelOutro.teamBattle.attackerAllyName ?? '队友',
                      avatarEmoji: duelOutro.teamBattle.attackerAllyEmoji ?? '🐾',
                      avatarImage: duelOutro.teamBattle.attackerAllyAvatarImage,
                      color: duelOutro.teamBattle.attackerAllyColor ?? '#EF4444',
                      animalId: duelOutro.teamBattle.attackerAllyAnimalId,
                      basePower: duelOutro.teamBattle.attackerAllyBasePower ?? 0,
                      dice: duelOutro.teamBattle.attackerAllyDice,
                      rerolledFrom: duelOutro.teamBattle.attackerAllyDiceRerollFrom,
                    }
                  : null,
                defender: {
                  playerId: duelOutro.defenderId,
                  playerName: duelOutro.defenderName,
                  avatarEmoji: duelOutro.defenderEmoji,
                  avatarImage: duelOutro.defenderAvatarImage,
                  color: duelOutro.defenderColor,
                  animalId: duelOutro.defenderAnimalId,
                  basePower: duelOutro.defenderBasePower,
                  dice: duelOutro.defenderDice as number | undefined,
                  rerolledFrom: duelOutro.defenderDiceRerollFrom,
                },
                defenderAlly: duelOutro.teamBattle.defenderAllyId && duelOutro.teamBattle.defenderAllyAnimalId
                  ? {
                      playerId: duelOutro.teamBattle.defenderAllyId,
                      playerName: duelOutro.teamBattle.defenderAllyName ?? '队友',
                      avatarEmoji: duelOutro.teamBattle.defenderAllyEmoji ?? '🐾',
                      avatarImage: duelOutro.teamBattle.defenderAllyAvatarImage,
                      color: duelOutro.teamBattle.defenderAllyColor ?? '#3B82F6',
                      animalId: duelOutro.teamBattle.defenderAllyAnimalId,
                      basePower: duelOutro.teamBattle.defenderAllyBasePower ?? 0,
                      dice: duelOutro.teamBattle.defenderAllyDice,
                      rerolledFrom: duelOutro.teamBattle.defenderAllyDiceRerollFrom,
                    }
                  : null,
                attackerSynergyBonus: duelOutro.teamBattle.attackerSynergyBonus,
                attackerSynergyLabels: duelOutro.teamBattle.attackerSynergyLabels,
                defenderSynergyBonus: duelOutro.teamBattle.defenderSynergyBonus,
                defenderSynergyLabels: duelOutro.teamBattle.defenderSynergyLabels,
                attackerMousePenalty: duelOutro.teamBattle.attackerMousePenalty ?? 0,
                defenderMousePenalty: duelOutro.teamBattle.defenderMousePenalty ?? 0,
                attackerTeamId:
                  duelOutro.teamBattle.attackerTeamId ??
                  duelOutro.attackerTeamId ??
                  (game.config.teamMode === 'fixed_2v2'
                    ? game.players.find((p) => p.id === duelOutro.attackerId)?.teamId
                    : undefined),
                defenderTeamId:
                  duelOutro.teamBattle.defenderTeamId ??
                  duelOutro.defenderTeamId ??
                  (game.config.teamMode === 'fixed_2v2'
                    ? game.players.find((p) => p.id === duelOutro.defenderId)?.teamId
                    : undefined),
                turnRole: duelOutro.teamBattle.defenderAllyAnimalId
                  ? ('defenderAlly' as const)
                  : ('defender' as const),
              }
            : pending?.type === 'STAR_RED_TEAM_DUEL_ROLL'
              ? {
                  attacker: {
                    ...pending.attacker,
                    animalId: pending.attacker.ridingAnimal.animalId,
                    dice: pending.attackerDice,
                    rerolledFrom: pending.attackerDiceRerollFrom,
                  },
                  attackerAlly: pending.attackerAlly
                    ? {
                        ...pending.attackerAlly,
                        animalId: pending.attackerAlly.ridingAnimal.animalId,
                        dice: pending.attackerAllyDice,
                        rerolledFrom: pending.attackerAllyDiceRerollFrom,
                      }
                    : null,
                  defender: {
                    ...pending.defender,
                    animalId: pending.defender.ridingAnimal.animalId,
                    dice: pending.defenderDice,
                    rerolledFrom: pending.defenderDiceRerollFrom,
                  },
                  defenderAlly: pending.defenderAlly
                    ? {
                        ...pending.defenderAlly,
                        animalId: pending.defenderAlly.ridingAnimal.animalId,
                        dice: undefined as number | undefined,
                        rerolledFrom: undefined as number | undefined,
                      }
                    : null,
                  attackerSynergyBonus: pending.attackerSynergyBonus,
                  attackerSynergyLabels: pending.attackerSynergyLabels,
                  defenderSynergyBonus: pending.defenderSynergyBonus,
                  defenderSynergyLabels: pending.defenderSynergyLabels,
                  attackerMousePenalty: pending.attackerMousePenalty,
                  defenderMousePenalty: pending.defenderMousePenalty,
                  attackerTeamId:
                    pending.attackerTeamId ??
                    pending.attacker.teamId ??
                    (game.config.teamMode === 'fixed_2v2'
                      ? game.players.find((p) => p.id === pending.attacker.playerId)?.teamId
                      : undefined),
                  defenderTeamId:
                    pending.defenderTeamId ??
                    pending.defender.teamId ??
                    (game.config.teamMode === 'fixed_2v2'
                      ? game.players.find((p) => p.id === pending.defender.playerId)?.teamId
                      : undefined),
                  turnRole: pending.turnRole,
                }
              : null;
          if (!tbData) return null;

          const getVisibleDice = (
            roleKey: 'attacker' | 'attackerAlly' | 'defender' | 'defenderAlly',
            rawDice: number | undefined
          ) =>
            duelRollAnim?.role === roleKey && duelRollAnim.stage !== 'result'
              ? undefined
              : rawDice;

          const atkVisibleDice = getVisibleDice('attacker', tbData.attacker.dice);
          const atkAllyVisibleDice = getVisibleDice('attackerAlly', tbData.attackerAlly?.dice);
          const defVisibleDice = getVisibleDice('defender', tbData.defender.dice);
          const defAllyVisibleDice = getVisibleDice('defenderAlly', tbData.defenderAlly?.dice);

          const atkPairBonus =
            atkVisibleDice !== undefined &&
            atkAllyVisibleDice !== undefined &&
            atkVisibleDice === atkAllyVisibleDice
              ? TEAM_DUEL_PAIR_BONUS
              : 0;
          const defPairBonus =
            defVisibleDice !== undefined &&
            defAllyVisibleDice !== undefined &&
            defVisibleDice === defAllyVisibleDice
              ? TEAM_DUEL_PAIR_BONUS
              : 0;

          const isBossHunt2v1 =
            game.config.teamMode === 'boss_hunt' &&
            Boolean(
              duelOutro?.teamBattle?.isBossHuntDuel ||
                (pending?.type === 'STAR_RED_TEAM_DUEL_ROLL' && pending.isBossHuntDuel)
            );
          const atkLeaderPlayer = game.players.find((p) => p.id === tbData.attacker.playerId);
          const defLeaderPlayer = game.players.find((p) => p.id === tbData.defender.playerId);
          const atkDiceMult =
            (duelOutro ? duelOutro.attackerDiceMult : undefined) ??
            (atkLeaderPlayer?.factionRole === 'boss' ? BOSS_HUNT_DICE_MULTIPLIER : 50);
          const defDiceMult =
            (duelOutro ? duelOutro.defenderDiceMult : undefined) ??
            (defLeaderPlayer?.factionRole === 'boss' ? BOSS_HUNT_DICE_MULTIPLIER : 50);

          const atkTotal =
            tbData.attacker.basePower +
            (tbData.attackerAlly?.basePower ?? 0) +
            tbData.attackerSynergyBonus -
            tbData.attackerMousePenalty +
            (atkVisibleDice ? atkVisibleDice * atkDiceMult : 0) +
            (atkAllyVisibleDice ? atkAllyVisibleDice * atkDiceMult : 0) +
            atkPairBonus;

          const defTotal =
            tbData.defender.basePower +
            (tbData.defenderAlly?.basePower ?? 0) +
            tbData.defenderSynergyBonus -
            tbData.defenderMousePenalty +
            (defVisibleDice ? defVisibleDice * defDiceMult : 0) +
            (defAllyVisibleDice ? defAllyVisibleDice * defDiceMult : 0) +
            defPairBonus;

          const lastDefVisible = tbData.defenderAlly ? defAllyVisibleDice : defVisibleDice;
          const outroResolved = Boolean(duelOutro && lastDefVisible !== undefined);
          const atkOutcome = outroResolved
            ? atkTotal > defTotal
              ? 'win'
              : atkTotal < defTotal
                ? 'lose'
                : 'tie'
            : null;
          const defOutcome = outroResolved
            ? defTotal > atkTotal
              ? 'win'
              : defTotal < atkTotal
                ? 'lose'
                : 'tie'
            : null;

          const roleActorMap = {
            attacker: tbData.attacker,
            attackerAlly: tbData.attackerAlly ?? tbData.attacker,
            defender: tbData.defender,
            defenderAlly: tbData.defenderAlly ?? tbData.defender,
          };
          const activeRoller = roleActorMap[tbData.turnRole];
          const animActor = duelRollAnim ? roleActorMap[duelRollAnim.role] : null;
          const lastRolledDice =
            defAllyVisibleDice ?? defVisibleDice ?? atkAllyVisibleDice ?? atkVisibleDice;
          const lastRolledActor =
            defAllyVisibleDice !== undefined
              ? tbData.defenderAlly
              : defVisibleDice !== undefined
                ? tbData.defender
                : atkAllyVisibleDice !== undefined
                  ? tbData.attackerAlly
                  : atkVisibleDice !== undefined
                    ? tbData.attacker
                    : null;

          const atkTeamMeta = tbData.attackerTeamId ? TEAM_META[tbData.attackerTeamId] : null;
          const defTeamMeta = tbData.defenderTeamId ? TEAM_META[tbData.defenderTeamId] : null;
          const activeTeamId =
            tbData.turnRole === 'attacker' || tbData.turnRole === 'attackerAlly'
              ? tbData.attackerTeamId
              : tbData.defenderTeamId;
          const animTeamId = duelRollAnim
            ? duelRollAnim.role === 'attacker' || duelRollAnim.role === 'attackerAlly'
              ? tbData.attackerTeamId
              : tbData.defenderTeamId
            : activeTeamId;
          const activeRollerTeamMeta = activeTeamId ? TEAM_META[activeTeamId] : null;
          const activeRollerPalette = getTeamAccentPalette(activeTeamId);
          const diceTrayTeamMeta = animTeamId ? TEAM_META[animTeamId] : null;
          const diceTrayPalette = getTeamAccentPalette(animTeamId);
          const lastRolledTeamId =
            defAllyVisibleDice !== undefined || defVisibleDice !== undefined
              ? tbData.defenderTeamId
              : atkAllyVisibleDice !== undefined || atkVisibleDice !== undefined
                ? tbData.attackerTeamId
                : undefined;
          const lastRolledTeamMeta = lastRolledTeamId ? TEAM_META[lastRolledTeamId] : null;

          return (
            <div className="p-3 sm:p-5">
              <div className="flex items-center justify-between gap-1.5">
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-black text-white shadow-sm sm:px-3 sm:py-1 sm:text-xs ${
                    isBossHunt2v1 ? 'bg-gradient-to-r from-purple-700 to-rose-600' : 'bg-rose-600'
                  }`}
                >
                  <Swords className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  {isBossHunt2v1 ? '魔王围猎 2v1 · 依次拼点' : '组队决斗 · 依次拼点'}
                </span>
                <span className="truncate rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 sm:px-2.5 sm:text-[11px]">
                  {isBossHunt2v1
                    ? `🎲 勇者×50(对子+${TEAM_DUEL_PAIR_BONUS}) · 魔王×${BOSS_HUNT_DICE_MULTIPLIER}`
                    : `🎲 点数×50 · 对子+${TEAM_DUEL_PAIR_BONUS}`}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-1 gap-1.5 sm:mt-3 sm:grid-cols-2 sm:gap-2.5">
                {[
                  {
                    title: isBossHunt2v1 ? '🛡️ 勇者讨伐阵营' : '🔥 进攻阵营',
                    sideLabel: isBossHunt2v1 ? '🛡️ 勇者' : '🔥 进攻',
                    tone: 'rose' as const,
                    diceMult: atkDiceMult,
                    teamMeta: atkTeamMeta,
                    outcome: atkOutcome,
                    members: [
                      {
                        ...tbData.attacker,
                        roleTag: '主将',
                        roleKey: 'attacker' as const,
                        visibleDice: atkVisibleDice,
                      },
                      ...(tbData.attackerAlly
                        ? [
                            {
                              ...tbData.attackerAlly,
                              roleTag: '副将',
                              roleKey: 'attackerAlly' as const,
                              visibleDice: atkAllyVisibleDice,
                            },
                          ]
                        : []),
                    ],
                    synergyLabels: tbData.attackerSynergyLabels,
                    mousePenalty: tbData.attackerMousePenalty,
                    pairBonus: atkPairBonus,
                    total: atkTotal,
                  },
                  {
                    title: isBossHunt2v1 ? '👑 魔王本尊阵营' : '🛡️ 防守阵营',
                    sideLabel: isBossHunt2v1 ? '👑 大魔王' : '🛡️ 防守',
                    tone: 'sky' as const,
                    diceMult: defDiceMult,
                    teamMeta: defTeamMeta,
                    outcome: defOutcome,
                    members: [
                      {
                        ...tbData.defender,
                        roleTag: isBossHunt2v1 ? '大魔王' : '主将',
                        roleKey: 'defender' as const,
                        visibleDice: defVisibleDice,
                      },
                      ...(tbData.defenderAlly
                        ? [
                            {
                              ...tbData.defenderAlly,
                              roleTag: '副将',
                              roleKey: 'defenderAlly' as const,
                              visibleDice: defAllyVisibleDice,
                            },
                          ]
                        : []),
                    ],
                    synergyLabels: tbData.defenderSynergyLabels,
                    mousePenalty: tbData.defenderMousePenalty,
                    pairBonus: defPairBonus,
                    total: defTotal,
                  },
                ].map((side) => {
                  const sidePalette = getTeamAccentPalette(side.teamMeta?.id);
                  return (
                  <div
                    key={side.title}
                    style={
                      side.teamMeta
                        ? {
                            borderColor: side.outcome === 'win' ? '#FBBF24' : side.teamMeta.color,
                            backgroundColor:
                              side.outcome === 'lose' ? 'rgba(241,245,249,0.9)' : side.teamMeta.bgTint,
                          }
                        : undefined
                    }
                    className={`rounded-xl border-2 p-2 transition-all sm:rounded-2xl sm:p-3 ${
                      side.outcome === 'win'
                        ? side.teamMeta
                          ? 'ring-2 ring-amber-300'
                          : 'border-amber-400 bg-gradient-to-b from-amber-50/90 to-yellow-50/70 ring-2 ring-amber-300'
                        : side.outcome === 'lose'
                          ? side.teamMeta
                            ? 'opacity-85'
                            : 'border-slate-300 bg-slate-100/80 opacity-80'
                          : side.teamMeta
                            ? ''
                            : side.tone === 'rose'
                              ? 'border-rose-200 bg-rose-50/60'
                              : 'border-sky-200 bg-sky-50/60'
                    }`}
                  >
                    {side.teamMeta && (
                      <div
                        className="mb-1.5 h-1.5 w-full rounded-full shadow-2xs"
                        style={{ backgroundColor: side.teamMeta.color }}
                      />
                    )}
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex flex-wrap items-center gap-1">
                        {side.teamMeta ? (
                          <span
                            className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10.5px] font-black shadow-2xs sm:text-xs"
                            style={{
                              backgroundColor: side.teamMeta.badgeBg,
                              borderColor: side.teamMeta.borderTint,
                              color: side.teamMeta.textColor,
                            }}
                          >
                            <span>{side.teamMeta.emoji}</span>
                            <span>{side.teamMeta.name}</span>
                            <span className="text-[9px] font-bold opacity-75">· {side.sideLabel}</span>
                          </span>
                        ) : (
                          <span
                            className={`text-[11px] font-black sm:text-xs ${
                              side.tone === 'rose' ? 'text-rose-700' : 'text-sky-700'
                            }`}
                          >
                            {side.title}
                          </span>
                        )}
                        {side.outcome === 'win' && (
                          <span className="rounded-full bg-amber-300 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                            👑胜出
                          </span>
                        )}
                        {side.outcome === 'lose' && (
                          <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[9px] font-black text-white">
                            战败
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-black text-amber-300 sm:text-[11px]">
                        总战力 {side.total}
                      </span>
                    </div>

                    <div
                      className={`mt-1.5 grid gap-1.5 sm:mt-2 ${
                        side.members.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                      }`}
                    >
                      {side.members.map((m) => {
                        const aDef = getAnimalDef(m.animalId);
                        const isAnimRollingThis =
                          duelRollAnim?.role === m.roleKey &&
                          duelRollAnim.stage !== 'result';
                        const isAnimResultThis =
                          duelRollAnim?.role === m.roleKey && duelRollAnim.stage === 'result';
                        const isRollingTurn =
                          !duelOutro && duelRollAnim === null && tbData.turnRole === m.roleKey;
                        return (
                          <div
                            key={m.playerId}
                            style={
                              side.teamMeta && !(isAnimRollingThis || isAnimResultThis || isRollingTurn)
                                ? { borderColor: side.teamMeta.borderTint }
                                : undefined
                            }
                            className={`flex flex-col rounded-lg border p-1.5 transition-all sm:rounded-xl sm:p-2 ${
                              isAnimRollingThis || isAnimResultThis || isRollingTurn
                                ? 'border-amber-500 bg-amber-50/90 ring-1 ring-amber-300 sm:ring-2'
                                : 'border-white bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex min-w-0 items-center gap-1 text-[10px] font-black text-slate-900 sm:text-[11px]">
                                <span
                                  className="flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-white sm:h-4.5 sm:w-4.5"
                                  style={{ borderColor: side.teamMeta ? side.teamMeta.color : m.color }}
                                >
                                  <PlayerAvatar
                                    avatarEmoji={m.avatarEmoji}
                                    avatarImage={m.avatarImage}
                                    alt={m.playerName}
                                    className="h-full w-full"
                                    emojiClassName="text-[9px] sm:text-[10px]"
                                  />
                                </span>
                                <PlayerNameTag
                                  playerId={m.playerId}
                                  playerName={m.playerName}
                                  mySlotId={mySlotId}
                                  className="truncate"
                                />
                              </div>
                              <span
                                className="shrink-0 rounded px-1 py-0.5 text-[8.5px] leading-none font-bold sm:text-[9px]"
                                style={
                                  side.teamMeta
                                    ? {
                                        backgroundColor: side.teamMeta.badgeBg,
                                        color: side.teamMeta.textColor,
                                      }
                                    : { backgroundColor: '#F1F5F9', color: '#64748B' }
                                }
                              >
                                {m.roleTag}
                              </span>
                            </div>

                            <div className="mt-1 flex items-center justify-center gap-1.5 sm:flex-col sm:gap-0.5 sm:text-center">
                              <AnimalAvatar
                                animalId={aDef.id}
                                className="h-7 w-7 shrink-0 sm:h-9 sm:w-9"
                                emojiClassName="text-xl sm:text-2xl"
                              />
                              <div className="min-w-0 leading-tight">
                                <div className="truncate text-[10px] font-extrabold text-slate-800 sm:text-[10.5px]">
                                  {aDef.name}
                                </div>
                                <div className="text-[9.5px] font-semibold text-slate-500 sm:text-[10px]">
                                  攻 {m.basePower}
                                </div>
                              </div>
                            </div>

                            <div className="mt-1 flex flex-col items-center gap-0.5">
                              {m.visibleDice !== undefined ? (
                                <>
                                  <div
                                    style={
                                      sidePalette
                                        ? { backgroundColor: sidePalette.solidBg, color: sidePalette.text }
                                        : undefined
                                    }
                                    className={`w-full rounded-md py-0.5 text-center text-[10px] font-black text-white sm:rounded-lg ${
                                      sidePalette ? '' : side.tone === 'rose' ? 'bg-rose-600' : 'bg-sky-600'
                                    }`}
                                  >
                                    🎲 {m.visibleDice} (+{m.visibleDice * side.diceMult})
                                  </div>
                                  {m.rerolledFrom !== undefined && (
                                    <span className="rounded bg-violet-100 px-1 py-0.2 text-[8.5px] font-black text-violet-700">
                                      🎲重掷({m.rerolledFrom}→{m.visibleDice})
                                    </span>
                                  )}
                                </>
                              ) : isAnimRollingThis ? (
                                <div
                                  className={`flex w-full animate-pulse items-center justify-center gap-1 rounded-md py-0.5 text-center text-[9.5px] font-black sm:rounded-lg sm:text-[10px] ${
                                    duelRollAnim?.stage === 'reroll_flash' || duelRollAnim?.stage === 'rerolling'
                                      ? 'bg-violet-200 text-violet-900'
                                      : 'bg-amber-200 text-amber-900'
                                  }`}
                                >
                                  <Dices className="h-3 w-3 animate-spin" />
                                  <span>
                                    {duelRollAnim?.stage === 'reroll_flash'
                                      ? '赌神重掷!'
                                      : duelRollAnim?.stage === 'rerolling'
                                        ? '重掷中...'
                                        : '扔骰中...'}
                                  </span>
                                </div>
                              ) : isRollingTurn ? (
                                <div
                                  style={
                                    side.teamMeta
                                      ? {
                                          backgroundColor: side.teamMeta.badgeBg,
                                          color: side.teamMeta.textColor,
                                          borderColor: side.teamMeta.borderTint,
                                        }
                                      : undefined
                                  }
                                  className={`w-full animate-pulse rounded-md py-0.5 text-center text-[9.5px] font-black sm:rounded-lg sm:text-[10px] ${
                                    side.teamMeta ? 'border' : 'bg-amber-100 text-amber-900'
                                  }`}
                                >
                                  轮到投骰
                                </div>
                              ) : (
                                <div className="w-full rounded-md bg-slate-100 py-0.5 text-center text-[9.5px] font-bold text-slate-400 sm:rounded-lg sm:text-[10px]">
                                  待投骰
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {(side.synergyLabels.length > 0 || side.mousePenalty > 0 || side.pairBonus > 0) && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {side.synergyLabels.map((lbl) => (
                          <span
                            key={lbl}
                            className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-800 sm:px-2 sm:text-[10px]"
                          >
                            {lbl}
                          </span>
                        ))}
                        {side.pairBonus > 0 && (
                          <span className="rounded-full bg-amber-200 px-1.5 py-0.5 text-[9px] font-black text-amber-900 sm:px-2 sm:text-[10px]">
                            ✨ 对子暴击 +{side.pairBonus}
                          </span>
                        )}
                        {side.mousePenalty > 0 && (
                          <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[9px] font-black text-rose-700 sm:px-2 sm:text-[10px]">
                            🐭 遭鼠象破防 -{side.mousePenalty}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>

              {/* 内嵌紧凑立体点阵骰台：真人与 AI 投骰均有真实翻滚 -> 定格动画 */}
              <div
                className="mt-2 flex items-center gap-3 rounded-xl border-2 border-amber-200 bg-white/95 px-3 py-2 shadow-inner sm:mt-3 sm:rounded-2xl sm:px-4 sm:py-2.5"
                style={
                  diceTrayTeamMeta
                    ? {
                        borderColor: diceTrayTeamMeta.color,
                        backgroundColor: diceTrayTeamMeta.bgTint,
                      }
                    : undefined
                }
              >
                <div className={duelRollAnim || lastRolledDice !== undefined ? 'shrink-0' : 'shrink-0 opacity-80'}>
                  <DiceFace
                    value={
                      duelRollAnim
                        ? duelRollAnim.stage === 'rolling' || duelRollAnim.stage === 'rerolling'
                          ? duelRollingFace
                          : duelRollAnim.stage === 'reroll_flash'
                            ? (duelRollAnim.rerolledFrom ?? 1)
                            : duelRollAnim.finalDice
                        : (lastRolledDice ?? 6)
                    }
                    rolling={duelRollAnim?.stage === 'rolling' || duelRollAnim?.stage === 'rerolling'}
                    size="sm"
                    accentColor={
                      duelRollAnim?.stage === 'reroll_flash' || duelRollAnim?.stage === 'rerolling'
                        ? '#7C3AED'
                        : diceTrayTeamMeta?.color
                    }
                  />
                </div>
                <div className="min-w-0 flex-1 text-[11px] font-extrabold leading-snug text-slate-700 sm:text-xs">
                  {duelRollAnim ? (
                    duelRollAnim.stage === 'reroll_flash' ? (
                      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-violet-100 px-2 py-1 font-black text-violet-800 animate-pulse">
                        <span>🎲 赌神附体！{animActor?.playerName} 掷出 {duelRollAnim.rerolledFrom} 点，触发免费重掷！</span>
                      </div>
                    ) : duelRollAnim.stage === 'rolling' || duelRollAnim.stage === 'rerolling' ? (
                      <div className="flex flex-wrap items-center gap-1 text-slate-700">
                        <span>🎲</span>
                        {diceTrayTeamMeta && (
                          <span
                            className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.2 text-[10px] font-black"
                            style={{
                              backgroundColor: diceTrayTeamMeta.badgeBg,
                              color: diceTrayTeamMeta.textColor,
                            }}
                          >
                            {diceTrayTeamMeta.emoji} {diceTrayTeamMeta.shortName}
                          </span>
                        )}
                        <b className="text-slate-900">{animActor?.playerName}</b>
                        <span>
                          {duelRollAnim.stage === 'rerolling'
                            ? '赌神附体免费重掷中...'
                            : '正在投掷拼点骰子...'}
                        </span>
                      </div>
                    ) : (
                      <div
                        className="flex flex-wrap items-center gap-1 font-black text-rose-600"
                        style={diceTrayTeamMeta ? { color: diceTrayTeamMeta.textColor } : undefined}
                      >
                        <span>🎲</span>
                        {diceTrayTeamMeta && (
                          <span
                            className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.2 text-[10px] font-black"
                            style={
                              diceTrayPalette
                                ? { backgroundColor: diceTrayPalette.solidBg, color: diceTrayPalette.text }
                                : undefined
                            }
                          >
                            {diceTrayTeamMeta.shortName}
                          </span>
                        )}
                        <span>
                          {animActor?.playerName} 掷出了 {duelRollAnim.finalDice} 点！（+
                          {duelRollAnim.finalDice *
                            (duelRollAnim.role === 'attacker' || duelRollAnim.role === 'attackerAlly'
                              ? atkDiceMult
                              : defDiceMult)}{' '}
                          战力）
                        </span>
                        {duelRollAnim.rerolledFrom !== undefined && (
                          <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-black text-violet-800">
                            🎲重掷({duelRollAnim.rerolledFrom}→{duelRollAnim.finalDice})
                          </span>
                        )}
                      </div>
                    )
                  ) : duelOutro ? (
                    <div className="font-black text-amber-900">
                      ⚔️ {isBossHunt2v1 ? '2v1' : '2v2'} 拼点已定！
                      {atkTeamMeta ? `${atkTeamMeta.shortName} ` : '攻 '}
                      {atkTotal} VS {defTeamMeta ? `${defTeamMeta.shortName} ` : '守 '}
                      {defTotal}
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      {lastRolledDice !== undefined && lastRolledActor && (
                        <div className="flex items-center gap-1 truncate text-[10px] font-bold text-slate-500">
                          <span>上一手</span>
                          {lastRolledTeamMeta && (
                            <span
                              className="rounded px-1 py-0.2 text-[9px] font-black"
                              style={{
                                backgroundColor: lastRolledTeamMeta.badgeBg,
                                color: lastRolledTeamMeta.textColor,
                              }}
                            >
                              {lastRolledTeamMeta.shortName}
                            </span>
                          )}
                          <span>
                            {lastRolledActor.playerName} 投出 <b className="text-rose-600">{lastRolledDice}</b> 点
                          </span>
                        </div>
                      )}
                      <div className="flex items-center gap-1 truncate">
                        <span>🎲 轮到</span>
                        {activeRollerTeamMeta && (
                          <span
                            className="inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.2 text-[10px] font-black"
                            style={{
                              backgroundColor: activeRollerTeamMeta.badgeBg,
                              color: activeRollerTeamMeta.textColor,
                            }}
                          >
                            {activeRollerTeamMeta.emoji} {activeRollerTeamMeta.shortName}
                          </span>
                        )}
                        <b className="truncate text-slate-900">{activeRoller.playerName}</b>
                        <span className="shrink-0">投掷拼点骰子</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-2 sm:mt-3">
                {duelOutro ? (
                  <div className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 py-2.5 text-[11px] font-black text-amber-900 sm:rounded-2xl sm:py-3 sm:text-xs">
                    {duelRollAnim?.stage === 'result'
                      ? '⚔️ 双方拼点已定！即将揭晓 3D 决斗胜负...'
                      : `🎲 ${animActor?.playerName ?? activeRoller.playerName} 正在掷出决胜骰子...`}
                  </div>
                ) : duelRollAnim !== null ? (
                  <div className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 py-2.5 text-[11px] font-extrabold text-amber-900 sm:rounded-2xl sm:py-3 sm:text-xs">
                    {duelRollAnim.stage !== 'result'
                      ? duelRollAnim.stage === 'reroll_flash' || duelRollAnim.stage === 'rerolling'
                        ? `🎲 ${animActor?.playerName ?? ''} 触发赌神附体免费重掷！`
                        : `🎲 ${diceTrayTeamMeta ? `[${diceTrayTeamMeta.shortName}] ` : ''}${animActor?.playerName ?? ''} 拼点骰子滚动中...`
                      : `✨ ${diceTrayTeamMeta ? `[${diceTrayTeamMeta.shortName}] ` : ''}${animActor?.playerName ?? ''} 投出 ${duelRollAnim.finalDice} 点，即将轮到下一位...`}
                  </div>
                ) : canControlCurrent ? (
                  <button
                    onClick={() => send({ type: 'STAR_RED_DUEL_ROLL' })}
                    style={
                      activeRollerPalette
                        ? { background: activeRollerPalette.gradient, color: activeRollerPalette.text }
                        : undefined
                    }
                    className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black text-white shadow-lg transition hover:brightness-105 active:scale-[0.99] sm:gap-2 sm:rounded-2xl sm:py-3.5 sm:text-sm ${
                      activeRollerPalette ? '' : 'bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500'
                    }`}
                  >
                    <Dices className="h-4 w-4 sm:h-5 sm:w-5" />
                    <span className="truncate">
                      {activeRollerTeamMeta ? `${activeRollerTeamMeta.emoji} ${activeRollerTeamMeta.shortName} · ` : ''}
                      轮到 {activeRoller.playerName} · 点击投掷拼点骰子！
                    </span>
                    <kbd className="hidden rounded bg-white/25 px-1.5 py-0.5 text-[10px] font-bold sm:inline">
                      空格
                    </kbd>
                  </button>
                ) : (
                  <div className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100 py-2.5 text-[11px] font-extrabold text-slate-600 sm:rounded-2xl sm:py-3 sm:text-xs">
                    <Dices className="h-3.5 w-3.5 animate-spin text-amber-600 sm:h-4 sm:w-4" />
                    <span className="truncate">
                      ⏳ 正在等待 {activeRollerTeamMeta ? `[${activeRollerTeamMeta.shortName}] ` : ''}
                      {activeRoller.playerName} 投掷拼点骰子...
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* 红星拼点波动（1v1 先攻方后守方轮流真掷骰动画界面） */}
        {hasActiveDuelModal && !hasActiveTeamDuelModal && (duelOutro || pending?.type === 'STAR_RED_DUEL_ROLL') && (() => {
          const d = duelOutro
            ? {
                attackerId: duelOutro.attackerId,
                attackerName: duelOutro.attackerName,
                attackerEmoji: duelOutro.attackerEmoji,
                attackerAvatarImage: duelOutro.attackerAvatarImage,
                attackerTeamId:
                  duelOutro.attackerTeamId ??
                  (game.config.teamMode === 'fixed_2v2'
                    ? game.players.find((p) => p.id === duelOutro.attackerId)?.teamId
                    : undefined),
                attackerAnimalId: duelOutro.attackerAnimalId,
                attackerBasePower: duelOutro.attackerBasePower,
                attackerDice: duelOutro.attackerDice as number | undefined,
                attackerDiceRerollFrom: duelOutro.attackerDiceRerollFrom,
                attackerDiceMult: duelOutro.attackerDiceMult,
                bondAssaultBonus: duelOutro.bondAssaultBonus,
                defenderId: duelOutro.defenderId,
                defenderName: duelOutro.defenderName,
                defenderEmoji: duelOutro.defenderEmoji,
                defenderAvatarImage: duelOutro.defenderAvatarImage,
                defenderTeamId:
                  duelOutro.defenderTeamId ??
                  (game.config.teamMode === 'fixed_2v2'
                    ? game.players.find((p) => p.id === duelOutro.defenderId)?.teamId
                    : undefined),
                defenderAnimalId: duelOutro.defenderAnimalId,
                defenderBasePower: duelOutro.defenderBasePower,
                defenderDice: duelOutro.defenderDice as number | undefined,
                defenderDiceRerollFrom: duelOutro.defenderDiceRerollFrom,
                defenderDiceMult: duelOutro.defenderDiceMult,
                turnRole: 'defender' as const,
              }
            : pending?.type === 'STAR_RED_DUEL_ROLL'
              ? {
                  attackerId: pending.attackerId,
                  attackerName: pending.attackerName,
                  attackerEmoji: pending.attackerEmoji,
                  attackerAvatarImage: pending.attackerAvatarImage,
                  attackerTeamId:
                    pending.attackerTeamId ??
                    (game.config.teamMode === 'fixed_2v2'
                      ? game.players.find((p) => p.id === pending.attackerId)?.teamId
                      : undefined),
                  attackerAnimalId: pending.attackerAnimal.animalId,
                  attackerBasePower: pending.attackerBasePower,
                  attackerDice: pending.attackerDice,
                  attackerDiceRerollFrom: pending.attackerDiceRerollFrom,
                  attackerDiceMult: pending.attackerDiceMult,
                  bondAssaultBonus: pending.bondAssaultBonus,
                  defenderId: pending.defenderId,
                  defenderName: pending.defenderName,
                  defenderEmoji: pending.defenderEmoji,
                  defenderAvatarImage: pending.defenderAvatarImage,
                  defenderTeamId:
                    pending.defenderTeamId ??
                    (game.config.teamMode === 'fixed_2v2'
                      ? game.players.find((p) => p.id === pending.defenderId)?.teamId
                      : undefined),
                  defenderAnimalId: pending.defenderAnimal.animalId,
                  defenderBasePower: pending.defenderBasePower,
                  defenderDice: undefined,
                  defenderDiceRerollFrom: undefined as number | undefined,
                  defenderDiceMult: pending.defenderDiceMult,
                  turnRole: pending.turnRole,
                }
              : null;
          if (!d) return null;

          const atkTeamMeta = d.attackerTeamId ? TEAM_META[d.attackerTeamId] : null;
          const defTeamMeta = d.defenderTeamId ? TEAM_META[d.defenderTeamId] : null;
          const atkPalette = getTeamAccentPalette(d.attackerTeamId);
          const defPalette = getTeamAccentPalette(d.defenderTeamId);
          const activeRollerTeamMeta = d.turnRole === 'attacker' ? atkTeamMeta : defTeamMeta;
          const activeRollerPalette = d.turnRole === 'attacker' ? atkPalette : defPalette;
          const animActorTeamMeta = duelRollAnim
            ? duelRollAnim.role === 'attacker'
              ? atkTeamMeta
              : defTeamMeta
            : activeRollerTeamMeta;
          const animActorPalette = duelRollAnim
            ? duelRollAnim.role === 'attacker'
              ? atkPalette
              : defPalette
            : activeRollerPalette;

          const atkPlayerObj = game.players.find((p) => p.id === d.attackerId);
          const defPlayerObj = game.players.find((p) => p.id === d.defenderId);
          const atkDiceMult =
            d.attackerDiceMult ??
            (atkPlayerObj?.factionRole === 'boss' ? BOSS_HUNT_DICE_MULTIPLIER : 50);
          const defDiceMult =
            d.defenderDiceMult ??
            (defPlayerObj?.factionRole === 'boss' ? BOSS_HUNT_DICE_MULTIPLIER : 50);
          const animDiceMult = duelRollAnim?.role === 'attacker' ? atkDiceMult : defDiceMult;

          const atkAnimalDef = getAnimalDef(d.attackerAnimalId);
          const defAnimalDef = getAnimalDef(d.defenderAnimalId);
          const atkDiceVisible =
            duelRollAnim?.role === 'attacker' && duelRollAnim.stage !== 'result'
              ? undefined
              : d.attackerDice;
          const defDiceVisible =
            duelRollAnim?.role === 'defender' && duelRollAnim.stage !== 'result'
              ? undefined
              : d.defenderDice;
          const atkTotal = d.attackerBasePower + (atkDiceVisible ? atkDiceVisible * atkDiceMult : 0);
          const defTotal = d.defenderBasePower + (defDiceVisible ? defDiceVisible * defDiceMult : 0);
          const outroResolved = Boolean(duelOutro && defDiceVisible !== undefined);
          const atkOutroOutcome = outroResolved
            ? atkTotal > defTotal
              ? 'win'
              : atkTotal < defTotal
                ? 'lose'
                : 'tie'
            : null;
          const defOutroOutcome = outroResolved
            ? defTotal > atkTotal
              ? 'win'
              : defTotal < atkTotal
                ? 'lose'
                : 'tie'
            : null;
          const isAtkTurn = !duelOutro && d.turnRole === 'attacker' && duelRollAnim === null;
          const activeRollerName = d.turnRole === 'attacker' ? d.attackerName : d.defenderName;
          const animActorName =
            duelRollAnim?.role === 'attacker' ? d.attackerName : d.defenderName;

          let defenderNeedHint: string | null = null;
          if (!duelOutro && d.turnRole === 'defender' && atkDiceVisible !== undefined && duelRollAnim === null) {
            const gap = atkTotal - d.defenderBasePower;
            const tieDice = gap >= 0 && gap % defDiceMult === 0 ? gap / defDiceMult : null;
            const winDice = Math.floor(gap / defDiceMult) + 1;
            if (winDice <= 1) {
              defenderNeedHint = '💪 守方只需投出 ≥ 1 点即可反超获胜！';
            } else if (winDice <= 6) {
              defenderNeedHint = `🔥 守方投出 ≥ ${winDice} 点（+${winDice * defDiceMult}）即可反杀！${
                tieDice && tieDice >= 1 && tieDice <= 6 ? `（投 ${tieDice} 点平局）` : ''
              }`;
            } else if (tieDice === 6) {
              defenderNeedHint = `⚖️ 守方投出 6 点（+${6 * defDiceMult}）可打成平局保全坐骑！`;
            } else {
              defenderNeedHint = '⚠️ 守方即使投出 6 点仍略逊一筹，放手一搏吧！';
            }
          }

          return (
            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-xs font-black text-white shadow-sm">
                  <Swords className="h-3.5 w-3.5" /> 红星决斗 · 轮流扔骰拼点
                </span>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800">
                  {atkDiceMult === defDiceMult
                    ? `🎲 点数 × ${atkDiceMult} 加入战力`
                    : `🎲 攻×${atkDiceMult} · 守×${defDiceMult}`}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-stretch gap-2.5">
                {/* 进攻方 */}
                <div
                  style={
                    atkTeamMeta && atkOutroOutcome !== 'lose'
                      ? {
                          borderColor: atkOutroOutcome === 'win' ? '#FBBF24' : atkTeamMeta.color,
                          backgroundColor: atkTeamMeta.bgTint,
                        }
                      : atkTeamMeta && atkOutroOutcome === 'lose'
                        ? { borderColor: atkTeamMeta.borderTint }
                        : undefined
                  }
                  className={`relative flex flex-col items-center overflow-hidden rounded-2xl border-2 p-3 text-center transition-all duration-300 ${
                    atkOutroOutcome === 'win'
                      ? atkTeamMeta
                        ? 'scale-[1.03] shadow-[0_8px_22px_rgba(251,191,36,0.45)] ring-2 ring-amber-300'
                        : 'scale-[1.03] border-amber-400 bg-gradient-to-b from-amber-50 via-yellow-50/70 to-amber-100/70 shadow-[0_8px_22px_rgba(251,191,36,0.45)] ring-2 ring-amber-300'
                      : atkOutroOutcome === 'lose'
                        ? 'scale-95 border-rose-400/70 bg-slate-200/80 grayscale-[75%] contrast-110'
                        : isAtkTurn || duelRollAnim?.role === 'attacker'
                          ? atkTeamMeta
                            ? 'ring-2 ring-amber-300/80'
                            : 'border-rose-500 bg-rose-50/70 ring-2 ring-rose-300/60'
                          : atkTeamMeta
                            ? ''
                            : 'border-slate-200 bg-white'
                  }`}
                >
                  {atkTeamMeta && (
                    <div
                      className="mb-1.5 h-1.5 w-full rounded-full"
                      style={{ backgroundColor: atkTeamMeta.color }}
                    />
                  )}
                  {atkOutroOutcome === 'win' && (
                    <span className="mb-1 inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 px-2 py-0.5 text-[10px] font-black text-slate-950 shadow">
                      👑 拼点胜出
                    </span>
                  )}
                  {atkOutroOutcome === 'lose' && (
                    <span className="mb-1 inline-flex items-center gap-0.5 rounded-full bg-rose-700 px-2 py-0.5 text-[10px] font-black text-white shadow">
                      💥 战败碎裂
                    </span>
                  )}
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-800">
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-white"
                      style={{ borderColor: atkTeamMeta ? atkTeamMeta.color : '#FDA4AF' }}
                    >
                      <PlayerAvatar
                        avatarEmoji={d.attackerEmoji}
                        avatarImage={d.attackerAvatarImage}
                        alt={d.attackerName}
                        className="h-full w-full"
                        emojiClassName="text-xs"
                      />
                    </span>
                    <PlayerNameTag
                      playerId={d.attackerId}
                      playerName={d.attackerName}
                      mySlotId={mySlotId}
                      className="max-w-[75px] truncate"
                    />
                  </div>
                  {atkTeamMeta ? (
                    <span
                      className="mt-1 inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-black"
                      style={{
                        backgroundColor: atkTeamMeta.badgeBg,
                        color: atkTeamMeta.textColor,
                      }}
                    >
                      {atkTeamMeta.emoji} {atkTeamMeta.shortName} · 进攻方
                    </span>
                  ) : (
                    <span className="mt-0.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                      进攻方
                    </span>
                  )}
                  <AnimalAvatar
                    animalId={atkAnimalDef.id}
                    className="mt-2 h-12 w-12"
                    emojiClassName="text-3xl"
                  />
                  <div className="mt-1 text-xs font-extrabold text-slate-900">{atkAnimalDef.name}</div>
                  <div className="mt-0.5 text-[11px] font-semibold text-slate-500">
                    基础攻 {d.attackerBasePower}
                  </div>
                  {d.bondAssaultBonus && d.bondAssaultBonus > 0 ? (
                    <span className="mt-1 inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 px-2 py-0.5 text-[9.5px] font-black text-white shadow-2xs">
                      ⚡ 联合突袭 +{d.bondAssaultBonus}
                    </span>
                  ) : null}
                  {atkDiceVisible !== undefined ? (
                    <div className="mt-2 flex flex-col items-center gap-1">
                      <div
                        style={atkPalette ? { backgroundColor: atkPalette.solidBg, color: atkPalette.text } : undefined}
                        className={`rounded-xl px-2.5 py-1 text-xs font-black text-white shadow-sm ${
                          atkPalette ? '' : 'bg-rose-600'
                        }`}
                      >
                        🎲 {atkDiceVisible} (+{atkDiceVisible * atkDiceMult}) → {atkTotal}
                      </div>
                      {d.attackerDiceRerollFrom !== undefined && (
                        <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[9.5px] font-black text-violet-800">
                          🎲重掷({d.attackerDiceRerollFrom}→{atkDiceVisible})
                        </span>
                      )}
                    </div>
                  ) : duelRollAnim?.role === 'attacker' ? (
                    <div
                      className={`mt-2 animate-pulse rounded-xl px-2.5 py-1 text-[11px] font-black ${
                        duelRollAnim.stage === 'reroll_flash' || duelRollAnim.stage === 'rerolling'
                          ? 'bg-violet-200 text-violet-900'
                          : 'bg-amber-200 text-amber-900'
                      }`}
                    >
                      {duelRollAnim.stage === 'reroll_flash'
                        ? '🎲 赌神重掷！'
                        : duelRollAnim.stage === 'rerolling'
                          ? '🎲 重掷中...'
                          : '🎲 扔骰中...'}
                    </div>
                  ) : (
                    <div className="mt-2 animate-pulse rounded-xl bg-amber-100 px-2.5 py-1 text-[11px] font-extrabold text-amber-800">
                      待投拼点骰...
                    </div>
                  )}
                </div>

                {/* VS 中隔 */}
                <div className="flex flex-col items-center justify-center px-0.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-amber-500 text-xs font-black text-white shadow-md">
                    VS
                  </div>
                </div>

                {/* 防守方 */}
                <div
                  style={
                    defTeamMeta && defOutroOutcome !== 'lose'
                      ? {
                          borderColor: defOutroOutcome === 'win' ? '#FBBF24' : defTeamMeta.color,
                          backgroundColor: defTeamMeta.bgTint,
                        }
                      : defTeamMeta && defOutroOutcome === 'lose'
                        ? { borderColor: defTeamMeta.borderTint }
                        : undefined
                  }
                  className={`relative flex flex-col items-center overflow-hidden rounded-2xl border-2 p-3 text-center transition-all duration-300 ${
                    defOutroOutcome === 'win'
                      ? defTeamMeta
                        ? 'scale-[1.03] shadow-[0_8px_22px_rgba(251,191,36,0.45)] ring-2 ring-amber-300'
                        : 'scale-[1.03] border-amber-400 bg-gradient-to-b from-amber-50 via-yellow-50/70 to-amber-100/70 shadow-[0_8px_22px_rgba(251,191,36,0.45)] ring-2 ring-amber-300'
                      : defOutroOutcome === 'lose'
                        ? 'scale-95 border-rose-400/70 bg-slate-200/80 grayscale-[75%] contrast-110'
                        : (!isAtkTurn && duelRollAnim === null) || duelRollAnim?.role === 'defender'
                          ? defTeamMeta
                            ? 'ring-2 ring-amber-300/80'
                            : 'border-sky-500 bg-sky-50/70 ring-2 ring-sky-300/60'
                          : defTeamMeta
                            ? 'opacity-90'
                            : 'border-slate-200 bg-white opacity-85'
                  }`}
                >
                  {defTeamMeta && (
                    <div
                      className="mb-1.5 h-1.5 w-full rounded-full"
                      style={{ backgroundColor: defTeamMeta.color }}
                    />
                  )}
                  {defOutroOutcome === 'win' && (
                    <span className="mb-1 inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 px-2 py-0.5 text-[10px] font-black text-slate-950 shadow">
                      👑 拼点胜出
                    </span>
                  )}
                  {defOutroOutcome === 'lose' && (
                    <span className="mb-1 inline-flex items-center gap-0.5 rounded-full bg-rose-700 px-2 py-0.5 text-[10px] font-black text-white shadow">
                      💥 战败碎裂
                    </span>
                  )}
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-800">
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-white"
                      style={{ borderColor: defTeamMeta ? defTeamMeta.color : '#7DD3FC' }}
                    >
                      <PlayerAvatar
                        avatarEmoji={d.defenderEmoji}
                        avatarImage={d.defenderAvatarImage}
                        alt={d.defenderName}
                        className="h-full w-full"
                        emojiClassName="text-xs"
                      />
                    </span>
                    <PlayerNameTag
                      playerId={d.defenderId}
                      playerName={d.defenderName}
                      mySlotId={mySlotId}
                      className="max-w-[75px] truncate"
                    />
                  </div>
                  {defTeamMeta ? (
                    <span
                      className="mt-1 inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-black"
                      style={{
                        backgroundColor: defTeamMeta.badgeBg,
                        color: defTeamMeta.textColor,
                      }}
                    >
                      {defTeamMeta.emoji} {defTeamMeta.shortName} · 防守方
                    </span>
                  ) : (
                    <span className="mt-0.5 rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-700">
                      防守方
                    </span>
                  )}
                  <AnimalAvatar
                    animalId={defAnimalDef.id}
                    className="mt-2 h-12 w-12"
                    emojiClassName="text-3xl"
                  />
                  <div className="mt-1 text-xs font-extrabold text-slate-900">{defAnimalDef.name}</div>
                  <div className="mt-0.5 text-[11px] font-semibold text-slate-500">
                    基础攻 {d.defenderBasePower}
                  </div>
                  {defDiceVisible !== undefined ? (
                    <div className="mt-2 flex flex-col items-center gap-1">
                      <div
                        style={defPalette ? { backgroundColor: defPalette.solidBg, color: defPalette.text } : undefined}
                        className={`rounded-xl px-2.5 py-1 text-xs font-black text-white shadow-sm ${
                          defPalette ? '' : 'bg-sky-600'
                        }`}
                      >
                        🎲 {defDiceVisible} (+{defDiceVisible * defDiceMult}) → {defTotal}
                      </div>
                      {d.defenderDiceRerollFrom !== undefined && (
                        <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[9.5px] font-black text-violet-800">
                          🎲重掷({d.defenderDiceRerollFrom}→{defDiceVisible})
                        </span>
                      )}
                    </div>
                  ) : duelRollAnim?.role === 'defender' ? (
                    <div
                      className={`mt-2 animate-pulse rounded-xl px-2.5 py-1 text-[11px] font-black ${
                        duelRollAnim.stage === 'reroll_flash' || duelRollAnim.stage === 'rerolling'
                          ? 'bg-violet-200 text-violet-900'
                          : 'bg-sky-200 text-sky-900'
                      }`}
                    >
                      {duelRollAnim.stage === 'reroll_flash'
                        ? '🎲 赌神重掷！'
                        : duelRollAnim.stage === 'rerolling'
                          ? '🎲 重掷中...'
                          : '🎲 扔骰中...'}
                    </div>
                  ) : !isAtkTurn && duelRollAnim === null ? (
                    <div className="mt-2 animate-pulse rounded-xl bg-sky-100 px-2.5 py-1 text-[11px] font-extrabold text-sky-800">
                      轮到应战投骰！
                    </div>
                  ) : (
                    <div className="mt-2 rounded-xl bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-400">
                      等待先手投完
                    </div>
                  )}
                </div>
              </div>

              {/* 立体点阵拼点骰台（真骰子翻滚 + 定格出点） */}
              <div
                className="mt-3.5 flex flex-col items-center justify-center rounded-2xl border-2 border-amber-200 bg-white/90 px-4 py-3.5 shadow-inner"
                style={
                  animActorTeamMeta
                    ? {
                        borderColor: animActorTeamMeta.color,
                        backgroundColor: animActorTeamMeta.bgTint,
                      }
                    : undefined
                }
              >
                {duelRollAnim ? (
                  <>
                    <DiceFace
                      value={
                        duelRollAnim.stage === 'rolling' || duelRollAnim.stage === 'rerolling'
                          ? duelRollingFace
                          : duelRollAnim.stage === 'reroll_flash'
                            ? (duelRollAnim.rerolledFrom ?? 1)
                            : duelRollAnim.finalDice
                      }
                      rolling={duelRollAnim.stage === 'rolling' || duelRollAnim.stage === 'rerolling'}
                      size="md"
                      accentColor={
                        duelRollAnim.stage === 'reroll_flash' || duelRollAnim.stage === 'rerolling'
                          ? '#7C3AED'
                          : animActorTeamMeta?.color
                      }
                    />
                    <div className="mt-3 text-center">
                      {duelRollAnim.stage === 'reroll_flash' ? (
                        <div className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-3 py-1 text-xs font-black text-violet-800 animate-pulse">
                          <span>🎲 赌神附体！{animActorName} 投出 {duelRollAnim.rerolledFrom} 点，触发免费重掷！</span>
                        </div>
                      ) : duelRollAnim.stage === 'rolling' || duelRollAnim.stage === 'rerolling' ? (
                        <div className="flex flex-wrap items-center justify-center gap-1 text-xs font-black text-slate-600">
                          {animActorTeamMeta && (
                            <span
                              className="rounded px-1.5 py-0.2 text-[10px] font-black"
                              style={{
                                backgroundColor: animActorTeamMeta.badgeBg,
                                color: animActorTeamMeta.textColor,
                              }}
                            >
                              {animActorTeamMeta.emoji} {animActorTeamMeta.shortName}
                            </span>
                          )}
                          <span>
                            {duelRollAnim.stage === 'rerolling'
                              ? `🎲 ${animActorName} 赌神附体免费重掷中...`
                              : `🎲 ${animActorName} 正在投掷拼点骰子...`}
                          </span>
                        </div>
                      ) : (
                        <div
                          className="flex flex-wrap items-center justify-center gap-1 text-sm font-black text-rose-600"
                          style={animActorTeamMeta ? { color: animActorTeamMeta.textColor } : undefined}
                        >
                          {animActorTeamMeta && animActorPalette && (
                            <span
                              className="rounded px-1.5 py-0.2 text-[10px] font-black"
                              style={{
                                backgroundColor: animActorPalette.solidBg,
                                color: animActorPalette.text,
                              }}
                            >
                              {animActorTeamMeta.shortName}
                            </span>
                          )}
                          <span>
                            🎲 {animActorName} 掷出了 {duelRollAnim.finalDice} 点！（+{duelRollAnim.finalDice * animDiceMult} 战力）
                          </span>
                          {duelRollAnim.rerolledFrom !== undefined && (
                            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10.5px] font-black text-violet-800">
                              🎲重掷({duelRollAnim.rerolledFrom}→{duelRollAnim.finalDice})
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <div className={atkDiceVisible !== undefined ? '' : 'opacity-85'}>
                      <DiceFace
                        value={atkDiceVisible ?? 6}
                        rolling={false}
                        size="sm"
                        accentColor={activeRollerTeamMeta?.color}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-center gap-1 text-center text-xs font-extrabold text-slate-600">
                      {atkDiceVisible !== undefined ? (
                        <>
                          <span>
                            {atkTeamMeta ? `[${atkTeamMeta.shortName}] ` : ''}
                            {d.attackerName} 已投 <b className="text-rose-600">{atkDiceVisible}</b> 点 · 🎲 轮到
                          </span>
                          {activeRollerTeamMeta && (
                            <span
                              className="rounded px-1.5 py-0.2 text-[10px] font-black"
                              style={{
                                backgroundColor: activeRollerTeamMeta.badgeBg,
                                color: activeRollerTeamMeta.textColor,
                              }}
                            >
                              {activeRollerTeamMeta.emoji} {activeRollerTeamMeta.shortName}
                            </span>
                          )}
                          <b className="text-slate-900">{activeRollerName}</b>
                          <span>投掷拼点骰子</span>
                        </>
                      ) : (
                        <>
                          <span>🎲 轮到</span>
                          {activeRollerTeamMeta && (
                            <span
                              className="rounded px-1.5 py-0.2 text-[10px] font-black"
                              style={{
                                backgroundColor: activeRollerTeamMeta.badgeBg,
                                color: activeRollerTeamMeta.textColor,
                              }}
                            >
                              {activeRollerTeamMeta.emoji} {activeRollerTeamMeta.shortName}
                            </span>
                          )}
                          <b className="text-slate-900">{activeRollerName}</b>
                          <span>投掷拼点骰子</span>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>

              {defenderNeedHint && (
                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs font-extrabold text-amber-900">
                  {defenderNeedHint}
                </div>
              )}

              <div className="mt-4">
                {duelOutro ? (
                  <div className="flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 py-3 text-xs font-black text-amber-900">
                    {duelRollAnim?.stage === 'result'
                      ? '⚔️ 双方拼点已定！即将揭晓 3D 决斗胜负...'
                      : `🎲 ${d.defenderName} 正在掷出决定胜负的骰子...`}
                  </div>
                ) : duelRollAnim !== null ? (
                  <div className="flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-200 bg-amber-50/80 py-3 text-xs font-extrabold text-amber-900">
                    {duelRollAnim.stage !== 'result'
                      ? duelRollAnim.stage === 'reroll_flash' || duelRollAnim.stage === 'rerolling'
                        ? `🎲 ${d.attackerName} 触发赌神附体免费重掷！`
                        : `🎲 ${d.attackerName} 拼点骰子滚动中...`
                      : `✨ ${d.attackerName} 投出 ${d.attackerDice} 点，即将轮到 ${d.defenderName}...`}
                  </div>
                ) : canControlCurrent ? (
                  <button
                    onClick={() => send({ type: 'STAR_RED_DUEL_ROLL' })}
                    style={
                      activeRollerPalette
                        ? { background: activeRollerPalette.gradient, color: activeRollerPalette.text }
                        : undefined
                    }
                    className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-black text-white shadow-lg transition hover:brightness-105 active:scale-[0.99] ${
                      activeRollerPalette ? '' : 'bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500'
                    }`}
                  >
                    <Dices className="h-5 w-5" />
                    <span>
                      {activeRollerTeamMeta ? `${activeRollerTeamMeta.emoji} ${activeRollerTeamMeta.shortName} · ` : ''}
                      轮到 {activeRollerName} · 点击投掷拼点骰子！
                    </span>
                    <kbd className="hidden rounded bg-white/25 px-1.5 py-0.5 text-[10px] font-bold sm:inline">
                      空格
                    </kbd>
                  </button>
                ) : (
                  <div className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-100 py-3 text-xs font-extrabold text-slate-600">
                    <Dices className="h-4 w-4 animate-spin text-amber-600" />
                    <span>
                      ⏳ 正在等待 {activeRollerTeamMeta ? `[${activeRollerTeamMeta.shortName}] ` : ''}
                      {activeRollerName} 投掷拼点骰子...
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {!duelOutro && pending && currentPlayer && (
          <>
        {/* -1. 魔王围猎：魔王回合前战术二选一（双骰狂飙 vs 暗影摸牌） */}
        {pending.type === 'BOSS_TURN_CHOICE' && (() => {
          const coreMount = currentPlayer.animals.find((a) => a.isBossCore) ?? currentPlayer.animals[0];
          const coreDef = coreMount ? getAnimalDef(coreMount.animalId) : null;
          return (
            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-purple-700 to-fuchsia-600 px-3 py-1 text-xs font-black text-white shadow-sm">
                  👑 大魔王回合抉择
                </span>
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold">
                  {Boolean(currentPlayer.bossTenacity) && (
                    <span className="rounded-full bg-fuchsia-100 px-2 py-0.5 text-fuchsia-800">
                      💠 韧性盾已充能
                    </span>
                  )}
                  {(currentPlayer.bossWeakenTurns ?? 0) > 0 && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-rose-800">
                      💔 破甲虚弱中(-250)
                    </span>
                  )}
                </div>
              </div>

              <h3 className="mt-3 text-lg font-black text-slate-900 sm:text-xl">
                选择本回合魔王行动战术
              </h3>
              <p className="mt-1 text-xs font-semibold text-slate-600">
                本命兽王：{coreDef ? `${coreDef.name}（攻 ${coreDef.attack + (coreMount?.bonusAttack ?? 0)}）` : '蓄势待发'} · 策略手牌 {pending.handCount}/{pending.handLimit} 张
              </p>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    send({ type: 'BOSS_TURN_CHOICE_DECISION', choice: 'double_dice' });
                  }}
                  className="group flex flex-col items-start rounded-2xl border-2 border-purple-400 bg-gradient-to-br from-purple-600 to-fuchsia-700 p-4 text-left text-white shadow-md transition hover:brightness-110 active:scale-[0.99]"
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-base font-black">🚀 魔步狂飙</span>
                    <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-black">
                      无冷却
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold leading-relaxed text-purple-100">
                    本回合投掷 <b>2 颗骰子</b> 移动（2~12 步），极速圈地与跨越勇者高租雷区！
                  </p>
                </button>

                <button
                  type="button"
                  disabled={!pending.canShadowDraw}
                  onClick={() => {
                    send({ type: 'BOSS_TURN_CHOICE_DECISION', choice: 'shadow_draw' });
                  }}
                  className={`flex flex-col items-start rounded-2xl border-2 p-4 text-left transition ${
                    pending.canShadowDraw
                      ? 'border-indigo-400 bg-gradient-to-br from-indigo-50 via-violet-50 to-purple-50 text-slate-900 shadow-sm hover:border-indigo-600 hover:bg-indigo-100/70'
                      : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-75'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-base font-black">🃏 暗影摸牌</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                        pending.canShadowDraw
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {pending.canShadowDraw ? '可发动' : '冷却/已满'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold leading-relaxed">
                    本回合改为 <b>单骰移动</b>，但立即额外抽取 <b>1 张策略卡</b>！
                  </p>
                  {pending.shadowDrawCooldownReason && (
                    <div className="mt-1.5 rounded-lg bg-rose-100/90 px-2 py-1 text-[10.5px] font-extrabold text-rose-700">
                      ⏳ {pending.shadowDrawCooldownReason}
                    </div>
                  )}
                  {pending.handFull && !pending.shadowDrawCooldownReason && (
                    <div className="mt-1.5 rounded-lg bg-amber-100 px-2 py-1 text-[10.5px] font-extrabold text-amber-800">
                      ⚠️ 手牌已满（{pending.handCount}/{pending.handLimit}），将跳过抽牌
                    </div>
                  )}
                </button>
              </div>
            </div>
          );
        })()}

        {/* 0. 幸运 5/6 点自选出发角 */}
        {pending.type === 'START_CORNER_PICK' && (
          <div className="p-6">
            <div className="flex items-center gap-2 text-amber-700">
              <Compass className="h-6 w-6" />
              <h3 className="text-xl font-black">🌟 幸运 {pending.diceValue} 点！自选出发角</h3>
            </div>
            <p className="mt-1 text-xs font-semibold text-slate-600">
              请从以下四个角落中选择一个作为你的专属出生起点（经过自家起点领 +{game.config.passStartBonus}，停在起点领 +{game.config.landStartBonus}）：
            </p>
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {START_CORNERS.map((c) => {
                const occupantsCount = game.players.filter(
                  (p, idx) => idx < game.currentPlayerIndex && p.homeCornerId === c.nodeId
                ).length;
                return (
                  <button
                    key={c.nodeId}
                    onClick={() => send({ type: 'PICK_START_CORNER', cornerNodeId: c.nodeId })}
                    className="flex flex-col items-start rounded-2xl border-2 border-amber-200 bg-white p-3.5 text-left transition hover:border-amber-500 hover:bg-amber-50/50"
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-xl">{c.emoji}</span>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-black text-white"
                        style={{ backgroundColor: c.color }}
                      >
                        已有 {occupantsCount} 人
                      </span>
                    </div>
                    <div className="mt-1.5 text-sm font-black text-slate-900">{c.name}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{c.description}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 0.5 狱中回合抉择（使用自有出狱券 / 500金币向其他玩家请求购买 / 坐牢等1回合） */}
        {pending.type === 'JAIL_TURN' && (() => {
          const declinedIds = pending.declinedSellerIds ?? [];
          const hasAnyAvailableSeller = pending.sellers.some(
            (s) => !declinedIds.includes(s.playerId)
          );
          const currentJailName =
            (game.mapNodes ?? MAP_NODES).find((n) => n.id === currentPlayer.position)?.name ??
            '生态监狱';
          return (
            <div className="p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-extrabold text-white">
                  ⛓️ {currentJailName} · 停赛中
                </span>
                <span className="text-xs font-bold text-slate-600">
                  现金 {currentPlayer.cash} · 余 {pending.jailTurnsLeft} 回合
                </span>
              </div>
              <h3 className="mt-3 flex items-center gap-2 text-xl font-black text-slate-900">
                <PlayerAvatar
                  avatarEmoji={currentPlayer.avatarEmoji}
                  avatarImage={currentPlayer.avatarImage}
                  alt={currentPlayer.name}
                  className="h-7 w-7 shrink-0 border-2 bg-white shadow-2xs"
                  emojiClassName="text-base"
                />
                <PlayerNameTag
                  playerId={currentPlayer.id}
                  playerName={currentPlayer.name}
                  mySlotId={mySlotId}
                />
                <span>正在坐牢</span>
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                原本需停止行动 <b>{pending.jailTurnsLeft}</b> 回合。若有【出狱券】，或向其他持券玩家出价购买（<b>{pending.cardPrice}</b> 金币，需对方同意），可立即重获自由并正常投骰前进！
              </p>

              {pending.lastDeclinedSellerName && (
                <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                  🚫 【{pending.lastDeclinedSellerName}】本回合拒绝出售出狱券，请改选其他持券玩家或等待 1 回合。
                </div>
              )}

              <div className="mt-4 space-y-2.5">
                {pending.hasOwnCard && (
                  <button
                    onClick={() => send({ type: 'JAIL_DECISION', choice: 'use_own' })}
                    className="flex w-full items-center justify-between rounded-2xl bg-emerald-600 px-4 py-3 text-left text-sm font-black text-white shadow-md hover:bg-emerald-700"
                  >
                    <span>🎫 使用自己的【出狱券】立即出狱</span>
                    <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">免费</span>
                  </button>
                )}

                {pending.sellers.length > 0 ? (
                  <div className="rounded-2xl border-2 border-amber-200 bg-white p-3.5">
                    <div className="mb-2 text-xs font-black text-amber-800">
                      🤝 以下玩家手中有【出狱券】，可向其请求出狱（同队队友支持 0 元免费保释）：
                    </div>
                    <div className="space-y-2">
                      {pending.sellers.map((s) => {
                        const isDeclined = declinedIds.includes(s.playerId);
                        const isMate = Boolean(s.isTeammate);
                        const canRequest = !isDeclined && (isMate || pending.canAffordBuy);
                        return (
                          <button
                            key={s.playerId}
                            disabled={!canRequest}
                            onClick={() =>
                              send({
                                type: 'JAIL_DECISION',
                                choice: 'buy_from_player',
                                sellerId: s.playerId,
                              })
                            }
                            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-extrabold transition ${
                              isDeclined
                                ? 'cursor-not-allowed border-rose-200 bg-rose-50/60 text-rose-400'
                                : isMate
                                  ? 'border-emerald-300 bg-emerald-50/80 text-emerald-950 hover:bg-emerald-100'
                                  : 'border-amber-300 bg-amber-50/70 text-amber-950 hover:bg-amber-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400'
                            }`}
                          >
                            <span className="flex items-center gap-1.5">
                              <PlayerAvatar
                                avatarEmoji={s.avatarEmoji}
                                avatarImage={s.avatarImage}
                                alt={s.playerName}
                                className="h-5 w-5 shrink-0 border bg-white"
                                emojiClassName="text-xs"
                              />
                              <span>
                                {isMate ? '🤝 向队友 ' : '向 '}
                                <PlayerNameTag playerId={s.playerId} playerName={s.playerName} mySlotId={mySlotId} />
                                {isMate
                                  ? ` 请求 0 元免费保释（余 ${s.cardCount} 张）`
                                  : ` 请求购买出狱券（余 ${s.cardCount} 张）`}
                              </span>
                            </span>
                            <span
                              className={`rounded-lg px-2 py-0.5 text-white ${
                                isDeclined
                                  ? 'bg-rose-400'
                                  : isMate
                                    ? 'bg-emerald-600'
                                    : pending.canAffordBuy
                                      ? 'bg-amber-500'
                                      : 'bg-slate-400'
                              }`}
                            >
                              {isDeclined
                                ? '已拒绝'
                                : isMate
                                  ? '0元保释'
                                  : pending.canAffordBuy
                                    ? `-${pending.cardPrice} 金币`
                                    : '金币不足'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {!hasAnyAvailableSeller && (
                      <div className="mt-2 text-center text-[11px] font-semibold text-rose-600">
                        所有持券玩家本回合均已拒绝请求，请选择等待 1 回合。
                      </div>
                    )}
                  </div>
                ) : (
                  !pending.hasOwnCard && (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-3 text-center text-xs text-slate-500">
                      当前场上暂无其他玩家持有【出狱券】可供购买或保释。
                    </div>
                  )
                )}

                <button
                  onClick={() => send({ type: 'JAIL_DECISION', choice: 'wait' })}
                  className="w-full rounded-2xl border border-slate-300 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  {pending.jailTurnsLeft <= 1
                    ? '⛓️ 服完最后 1 回合刑期（下回合自由）'
                    : `⛓️ 狱中停赛 1 回合（还剩 ${pending.jailTurnsLeft - 1} 回合）`}
                </button>
              </div>
            </div>
          );
        })()}

        {/* 0.6 出狱券交易/队友0元保释请求：被请求的持券玩家选择同意或拒绝 */}
        {pending.type === 'JAIL_PASS_OFFER' && (
          <div className="p-6">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-extrabold text-white ${
                  pending.isTeammate ? 'bg-emerald-600' : 'bg-amber-600'
                }`}
              >
                {pending.isTeammate ? '🤝 队友 0 元保释请求' : '🎫 出狱券购买请求'}
              </span>
              <span className="text-xs font-bold text-slate-600">
                {pending.isTeammate && pending.cardPrice === 0
                  ? `免费保释 · 你余 ${pending.sellerCardCount} 张`
                  : `出价 ${pending.cardPrice} 金币 · 你余 ${pending.sellerCardCount} 张`}
              </span>
            </div>
            <h3 className="mt-3 flex flex-wrap items-center gap-2 text-xl font-black text-slate-900">
              <PlayerAvatar
                avatarEmoji={pending.buyerEmoji}
                avatarImage={pending.buyerAvatarImage}
                alt={pending.buyerName}
                className="h-7 w-7 shrink-0 border bg-white"
                emojiClassName="text-base"
              />
              <PlayerNameTag
                playerId={pending.buyerId}
                playerName={pending.buyerName}
                mySlotId={mySlotId}
              />
              <span>{pending.isTeammate ? '请求队友免费保释出狱' : '想购买出狱券'}</span>
            </h3>
            <p className="mt-1.5 flex flex-wrap items-center gap-1 text-xs leading-relaxed text-slate-600">
              <PlayerNameTag playerId={pending.buyerId} playerName={pending.buyerName} mySlotId={mySlotId} />
              <span>
                {pending.isTeammate
                  ? `是你的同队队友，当前正在监狱（余 ${pending.jailTurnsLeft} 回合），请求`
                  : `当前还在监狱（余 ${pending.jailTurnsLeft} 回合），愿意出价`}
              </span>
              {pending.isTeammate && pending.cardPrice === 0 ? (
                <b className="text-emerald-700">0 元免费保释</b>
              ) : (
                <b className="text-amber-700">{pending.cardPrice} 金币</b>
              )}
              <span>向</span>
              <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                <PlayerAvatar
                  avatarEmoji={pending.sellerEmoji}
                  avatarImage={pending.sellerAvatarImage}
                  alt={pending.sellerName}
                  className="h-4 w-4 border bg-white"
                  emojiClassName="text-[11px]"
                />
                <PlayerNameTag playerId={pending.sellerId} playerName={pending.sellerName} mySlotId={mySlotId} />
              </span>
              <span>
                {pending.isTeammate
                  ? '使用 1 张出狱券将其保释出狱，本回合立即恢复自由行动。'
                  : '购买 1 张出狱券。你有权同意赚取金币或拒绝出售（拒绝后对方可继续向其他持券玩家请求）。'}
              </span>
            </p>

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                onClick={() => send({ type: 'JAIL_PASS_RESPONSE', accept: true })}
                className="rounded-2xl bg-emerald-600 py-3 text-sm font-black text-white shadow-md transition hover:bg-emerald-700"
              >
                {pending.isTeammate && pending.cardPrice === 0
                  ? '✅ 0 元免费保释队友出狱'
                  : `✅ 同意出售（+${pending.cardPrice} 金币）`}
              </button>
              <button
                onClick={() => send({ type: 'JAIL_PASS_RESPONSE', accept: false })}
                className="rounded-2xl border-2 border-rose-300 bg-rose-50 py-3 text-sm font-black text-rose-700 transition hover:bg-rose-100"
              >
                {pending.isTeammate ? '❌ 暂不出券' : '❌ 拒绝出售'}
              </button>
            </div>
          </div>
        )}

        {/* 0.65 合作拼字分红请求：受邀搭档决定同意拼字分钱或婉拒 */}
        {pending.type === 'WORD_COOP_OFFER' && (
          <div className="p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-extrabold text-white">
                🤝 合作拼字分红邀请
              </span>
              <span className="text-xs font-bold text-slate-600">
                {pending.setName} · {pending.perCharReward}/字
              </span>
            </div>
            <h3 className="mt-3 flex flex-wrap items-center gap-2 text-xl font-black text-slate-900">
              <PlayerAvatar
                avatarEmoji={pending.proposerEmoji}
                avatarImage={pending.proposerAvatarImage}
                alt={pending.proposerName}
                className="h-7 w-7 shrink-0 border bg-white"
                emojiClassName="text-base"
              />
              <PlayerNameTag
                playerId={pending.proposerId}
                playerName={pending.proposerName}
                mySlotId={mySlotId}
              />
              <span>邀请你合拼【{pending.setName}】</span>
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              双方字牌互补刚好凑齐一整套（总奖 <b className="text-amber-700">{pending.totalReward} 金币</b>
              ），按各自实际贡献字数分红，重叠多余的字将原样保留！
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-2xl bg-emerald-50 p-3 ring-1 ring-emerald-200">
                <div className="flex items-center justify-between text-xs font-black text-emerald-900">
                  <span>你出 {pending.partnerChars.length} 字</span>
                  <span className="text-emerald-700">可得 +{pending.partnerReward} 金币</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {pending.partnerChars.map((ch) => (
                    <span
                      key={ch}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-sm font-black text-white shadow-2xs"
                    >
                      {ch}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-amber-50 p-3 ring-1 ring-amber-200">
                <div className="flex items-center justify-between text-xs font-black text-amber-900">
                  <span>对方出 {pending.proposerChars.length} 字</span>
                  <span className="text-amber-700">可得 +{pending.proposerReward} 金币</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {pending.proposerChars.map((ch) => (
                    <span
                      key={ch}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500 text-sm font-black text-white shadow-2xs"
                    >
                      {ch}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                onClick={() => send({ type: 'WORD_COOP_RESPONSE', accept: true })}
                className="rounded-2xl bg-emerald-600 py-3 text-sm font-black text-white shadow-md transition hover:bg-emerald-700"
              >
                ✅ 同意拼字（+{pending.partnerReward} 金币）
              </button>
              <button
                onClick={() => send({ type: 'WORD_COOP_RESPONSE', accept: false })}
                className="rounded-2xl border-2 border-rose-300 bg-rose-50 py-3 text-sm font-black text-rose-700 transition hover:bg-rose-100"
              >
                ❌ 婉拒合作
              </button>
            </div>
          </div>
        )}

        {/* 0.66 无懈可击即时反制：受击目标或同队持卡队友选择打出【无懈可击】抵消或留牌放行 */}
        {pending.type === 'COUNTER_OFFER' && (() => {
          const responderId = pending.responderId ?? pending.targetId;
          const responderPlayer = game.players.find((p) => p.id === responderId);
          const nullifyCount = (responderPlayer?.strategyCards ?? []).filter(
            (k) => k === 'nullify'
          ).length;
          const isAllyRescue = Boolean(pending.isAllyRescue && responderId !== pending.targetId);
          return (
            <div className="p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-700">
                  <span className="text-2xl">🛡️</span>
                  <h3 className="text-xl font-black">
                    {isAllyRescue ? '队友遇险 · 是否替队友出无懈？' : '遭遇打击 · 是否打出无懈可击？'}
                  </h3>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-black text-emerald-800">
                  余 {nullifyCount} 张
                </span>
              </div>

              <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50/80 p-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-rose-300 bg-white">
                    <PlayerAvatar
                      avatarEmoji={pending.attackerEmoji}
                      avatarImage={pending.attackerAvatarImage}
                      alt={pending.attackerName}
                      className="h-full w-full"
                      emojiClassName="text-base"
                    />
                  </span>
                  <div className="min-w-0 text-xs font-bold text-slate-700">
                    <div>
                      <b className="text-rose-700">{pending.attackerName}</b> 对
                      {isAllyRescue ? (
                        <>
                          你的队友 <b className="text-indigo-700">{pending.targetName}</b>
                        </>
                      ) : (
                        '你'
                      )}
                      发动了 <b className="text-slate-900">{pending.actionTitle}</b>
                    </div>
                    <div className="mt-0.5 text-[11px] text-rose-700">
                      效果：{pending.actionEmoji} {pending.actionSummary}
                    </div>
                  </div>
                </div>
              </div>

              <p className="mt-3 text-xs font-semibold text-slate-600">
                {isAllyRescue
                  ? `队友 ${pending.targetName} 手头暂无无懈可击，你可以消耗自己 1 张【无懈可击】替队友彻底抵消此次打击；或选择留牌防身。`
                  : '你可以消耗手中 1 张【无懈可击】直接令对方的这张牌失效；或选择保留底牌，承受此次结算。'}
              </p>

              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={nullifyCount <= 0}
                  onClick={() => send({ type: 'COUNTER_RESPONSE', nullify: true })}
                  className="rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-3 text-sm font-black text-white shadow-md transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                >
                  {isAllyRescue ? '🛡️ 替队友打出无懈（抵消）' : '🛡️ 打出无懈可击（抵消）'}
                </button>
                <button
                  type="button"
                  onClick={() => send({ type: 'COUNTER_RESPONSE', nullify: false })}
                  className="rounded-2xl border-2 border-slate-300 bg-white py-3 text-sm font-black text-slate-700 transition hover:bg-slate-50"
                >
                  😤 留牌防身，放行结算
                </button>
              </div>
            </div>
          );
        })()}

        {/* 0.6 回合开始：破产抵债变卖动物限时回购（每回合限赎1只，且严禁超过赎回封顶线直接获胜） */}
        {pending.type === 'BUYBACK_PROMPT' && (() => {
          const buybackCap = calcBankruptBuybackAnimalCap(game.config.winAnimalCount);
          const selectedSet = new Set(selectedBuybackTileIds);
          const totalSelectedCost = pending.items.reduce(
            (sum, item) => (selectedSet.has(item.tileId) ? sum + item.buybackPrice : sum),
            0
          );
          const remainingCashAfter = currentPlayer.cash - totalSelectedCost;
          const canConfirmBuyback =
            selectedBuybackTileIds.length > 0 &&
            selectedBuybackTileIds.length <= BANKRUPT_BUYBACK_MAX_PER_TURN &&
            currentPlayer.animals.length + selectedBuybackTileIds.length <= buybackCap &&
            remainingCashAfter >= 0;

          const toggleSelectBuyback = (tileId: string) => {
            setSelectedBuybackTileIds((prev) => (prev.includes(tileId) ? [] : [tileId]));
          };

          return (
            <div className="p-4 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-700">
                  <RotateCcw className="h-5 w-5" />
                  <h3 className="text-lg font-black sm:text-xl">破产动物限时回购</h3>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-black text-emerald-800">
                  第 {pending.round} 轮 · 每回合限 {BANKRUPT_BUYBACK_MAX_PER_TURN} 只
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold text-slate-600">
                以下是你抵债卖出且尚未被他人买走的动物（每 2 轮上涨 5%，最多保留 8 轮）；每回合限赎 1 只，且仅当拥有动物 &lt; {buybackCap} 只（当前 {currentPlayer.animals.length}/{buybackCap}，{game.config.winAnimalCount} 只获胜，严禁靠赎回冲线）时可赎回。
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs font-bold">
                <span className="text-slate-700">当前现金：{currentPlayer.cash}</span>
                <span className="text-emerald-800">
                  {selectedBuybackTileIds.length > 0 ? (
                    <>
                      已选 <b className="text-sm">1</b> 只 · 需付{' '}
                      <b className="text-sm text-rose-600">{totalSelectedCost}</b> · 剩{' '}
                      <b className="text-sm">{Math.max(0, remainingCashAfter)}</b>
                    </>
                  ) : (
                    <>当前动物 {currentPlayer.animals.length}/{buybackCap} · 可选 1 只赎回</>
                  )}
                </span>
              </div>

              <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
                {pending.items.map((item) => {
                  const def = getAnimalDef(item.animalId);
                  const isSelected = selectedSet.has(item.tileId);
                  const canSelectThis = currentPlayer.cash >= item.buybackPrice;
                  return (
                    <button
                      key={item.tileId}
                      type="button"
                      disabled={!canSelectThis}
                      onClick={() => toggleSelectBuyback(item.tileId)}
                      className={`flex w-full items-center justify-between gap-2 rounded-2xl border p-2.5 text-left transition ${
                        isSelected
                          ? 'border-emerald-500 bg-emerald-50/90 shadow-xs ring-2 ring-emerald-400/50'
                          : canSelectThis
                            ? 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/40'
                            : 'cursor-not-allowed border-slate-100 bg-slate-50 opacity-55'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-black transition ${
                            isSelected
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-300 bg-white text-transparent'
                          }`}
                        >
                          ✓
                        </div>
                        <AnimalAvatar animalId={def.id} className="h-9 w-9 shrink-0" emojiClassName="text-2xl" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-black text-slate-900">{def.name}</span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                              {BIOME_ICONS[def.biome]} {BIOME_SHORT_LABELS[def.biome]}
                            </span>
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-black text-amber-800">
                              {item.ratePercent}%
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                item.remainingRounds <= 2
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-sky-100 text-sky-700'
                              }`}
                            >
                              余 {item.remainingRounds}/8 轮
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] font-semibold text-slate-500">
                            攻 {def.attack} · 防 {def.defense} · 原价 {item.basePrice}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <div
                          className={`rounded-xl px-2.5 py-1 text-xs font-black ${
                            isSelected
                              ? 'bg-emerald-600 text-white'
                              : canSelectThis
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          -{item.buybackPrice}
                        </div>
                        {!canSelectThis && (
                          <div className="mt-0.5 text-[10px] font-bold text-rose-500">余额不足</div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 space-y-2">
                <button
                  type="button"
                  disabled={!canConfirmBuyback}
                  onClick={() => {
                    soundService.playCoin();
                    send({
                      type: 'BANKRUPT_BUYBACK_DECISION',
                      tileIds: selectedBuybackTileIds,
                    });
                  }}
                  className="w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 py-3 text-sm font-black text-white shadow-md transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:bg-none disabled:text-slate-400 disabled:shadow-none"
                >
                  {canConfirmBuyback
                    ? `✅ 确认赎回所选动物（-${totalSelectedCost} 金币）`
                    : '请选择要赎回的 1 只动物'}
                </button>
                <button
                  type="button"
                  onClick={() => send({ type: 'BANKRUPT_BUYBACK_DECISION', tileIds: [] })}
                  className="w-full rounded-2xl border border-slate-300 bg-white py-2.5 text-xs font-extrabold text-slate-700 transition hover:bg-slate-50"
                >
                  🎲 暂不赎回，直接进入掷骰
                </button>
              </div>
            </div>
          );
        })()}

        {/* 1. 购买动物询问（支持自选使用半价驯兽券或原价留券；开启生态羁绊时给出凑套/截胡提醒） */}
        {pending.type === 'BUY_PROMPT' && (() => {
          const buyDef = getAnimalDef(pending.animalId);
          const synergyEnabled = Boolean(game.config.ecosystemSynergy);
          const myBiomeCount = synergyEnabled
            ? getOwnerEffectiveBiomeCounts(currentPlayer, game.players, game.config)[buyDef.biome]
            : 0;
          const rivalNearlyRipe = synergyEnabled
            ? game.players.filter(
                (p) =>
                  p.id !== currentPlayer.id &&
                  !p.bankrupt &&
                  !(
                    game.config.teamMode === 'fixed_2v2' &&
                    currentPlayer.teamId &&
                    p.teamId === currentPlayer.teamId
                  ) &&
                  !(
                    game.config.teamMode === 'boss_hunt' &&
                    currentPlayer.factionRole &&
                    p.factionRole === currentPlayer.factionRole
                  ) &&
                  getOwnerEffectiveBiomeCounts(p, game.players, game.config)[buyDef.biome] ===
                    ECOSYSTEM_SYNERGY_THRESHOLD - 1
              )
            : [];
          const afterBuyBiomeCount = synergyEnabled ? myBiomeCount + 1 : 0;
          const weatherBuyAdj = game.config.ecoWeather
            ? calcWeatherTollAdjust(buyDef.defense, buyDef.tags, game.ecoWeather?.currentId)
            : 0;
          const afterBuyTollInfo = calcEffectiveAnimalToll(
            buyDef.defense,
            afterBuyBiomeCount,
            game.config,
            0,
            weatherBuyAdj
          );
          const biomeTag = `${BIOME_ICONS[buyDef.biome]} ${BIOME_SHORT_LABELS[buyDef.biome]}`;
          return (
          <div className="p-6">
            <div className="mb-3 flex items-center justify-between">
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                🐾 发现无主动物栖息地
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
                <PlayerAvatar
                  avatarEmoji={currentPlayer.avatarEmoji}
                  avatarImage={currentPlayer.avatarImage}
                  alt={currentPlayer.name}
                  className="h-5 w-5 shrink-0 border bg-white"
                  emojiClassName="text-xs"
                />
                <PlayerNameTag
                  playerId={currentPlayer.id}
                  playerName={currentPlayer.name}
                  mySlotId={mySlotId}
                />
                <span>· 现金 {currentPlayer.cash}</span>
              </span>
            </div>

            <AnimalCard
              animalId={pending.animalId}
              effectiveDefense={afterBuyTollInfo.totalToll}
              synergyExtra={afterBuyTollInfo.synergyExtra}
              tollBoostExtra={afterBuyTollInfo.tollBoostExtra}
              weatherExtra={afterBuyTollInfo.weatherExtra}
              weatherLabel={
                game.config.ecoWeather && game.ecoWeather?.currentId
                  ? `${ECO_WEATHER_META[game.ecoWeather.currentId].emoji}${ECO_WEATHER_META[game.ecoWeather.currentId].shortTag}`
                  : undefined
              }
              tollMultiplier={game.config.tollMultiplier}
              showBiomeBadge={synergyEnabled}
            />

            {synergyEnabled && (
              <div className="mt-3 space-y-1.5 rounded-2xl border border-teal-200 bg-teal-50/90 p-2.5 text-xs font-bold text-teal-900">
                {myBiomeCount >= ECOSYSTEM_SYNERGY_THRESHOLD ? (
                  <div>
                    🔥 你已激活【{biomeTag} {ECOSYSTEM_SYNERGY_THRESHOLD}/{ECOSYSTEM_SYNERGY_THRESHOLD}】生态套装，收服后即享过路费 +20%（封顶+200）！
                  </div>
                ) : myBiomeCount === ECOSYSTEM_SYNERGY_THRESHOLD - 1 ? (
                  <div className="text-emerald-700">
                    ✨ 购入后即凑齐【{biomeTag} {ECOSYSTEM_SYNERGY_THRESHOLD}/{ECOSYSTEM_SYNERGY_THRESHOLD}】套装！名下该生态动物过路费 +20%（至多+200）！
                  </div>
                ) : (
                  <div>
                    🌿 【{biomeTag}】生态收集进度：{myBiomeCount}/{ECOSYSTEM_SYNERGY_THRESHOLD} → 购入后 {myBiomeCount + 1}/{ECOSYSTEM_SYNERGY_THRESHOLD}
                  </div>
                )}
                {rivalNearlyRipe.length > 0 && (
                  <div className="text-amber-800">
                    🎯 截胡提示：{rivalNearlyRipe.map((r) => r.name).join('、')} 已有 {ECOSYSTEM_SYNERGY_THRESHOLD - 1} 只【{biomeTag}】，买下可卡断其套装！
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 rounded-2xl bg-amber-100/70 p-3 text-xs leading-relaxed text-amber-950">
              {pending.fogDiscovered && (
                <div className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-teal-600 px-2.5 py-0.5 text-[11px] font-black text-white shadow-sm">
                  🌫️ 盲盒首探揭晓 · 享 8 折首购优惠！
                </div>
              )}
              {(pending.discountLabels?.length || pending.weatherDiscountLabel) && pending.originalPrice && (
                <div className="mb-1.5 flex flex-wrap gap-1">
                  {(pending.discountLabels?.length
                    ? pending.discountLabels
                    : [pending.weatherDiscountLabel!]
                  ).map((lbl, idx) => (
                    <span
                      key={`${lbl}-${idx}`}
                      className="inline-flex items-center rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-black text-white shadow-sm"
                    >
                      {lbl}
                    </span>
                  ))}
                </div>
              )}
              {pending.priceMarkupLabel && (
                <div className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-black text-white shadow-sm">
                  {pending.priceMarkupLabel}
                </div>
              )}
              {pending.hasHalfCoupon && pending.halfPrice !== undefined && (
                <div className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-black text-white shadow-sm">
                  🏷️ 持有 {pending.halfCouponCount ?? 1} 张半价驯兽券：可打 5 折（{pending.halfPrice} 金币）或保留券！
                </div>
              )}
              <div>
                💡 {pending.originalPrice ? '现价 ' : '原价 '}
                <b>{pending.price} 金币</b>
                {pending.originalPrice && (
                  <span className="ml-1 text-slate-400 line-through">{pending.originalPrice}</span>
                )}
                （攻击力价格）收服它！别人踩到该格需向你支付{' '}
                <b>{afterBuyTollInfo.totalToll} 金币</b>
                {afterBuyTollInfo.synergyExtra > 0
                  ? `（含生态套装 +${afterBuyTollInfo.synergyExtra}）`
                  : afterBuyTollInfo.weatherExtra !== 0
                    ? `（含天气${afterBuyTollInfo.weatherExtra > 0 ? `+${afterBuyTollInfo.weatherExtra}` : afterBuyTollInfo.weatherExtra}）`
                    : '（防守价）'}
                。
              </div>
              {currentPlayer.ridingAnimalId === null && (
                <div className="mt-1 font-bold text-emerald-700">
                  🐎 你当前没有骑行动物，购入后将自动骑行该动物！
                </div>
              )}
            </div>

            {pending.hasHalfCoupon && pending.halfPrice !== undefined ? (
              <div className="mt-5 space-y-2.5">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    disabled={currentPlayer.cash < pending.halfPrice}
                    onClick={() => send({ type: 'BUY_DECISION', buy: true, useHalfCoupon: true })}
                    className="rounded-2xl bg-emerald-600 px-3 py-3 text-xs font-extrabold text-white shadow-md hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300 sm:text-sm"
                  >
                    {currentPlayer.cash < pending.halfPrice
                      ? `半价亦不足 (${pending.halfPrice})`
                      : `🏷️ 用半价券收服 (-${pending.halfPrice})`}
                  </button>
                  <button
                    disabled={currentPlayer.cash < pending.price}
                    onClick={() => send({ type: 'BUY_DECISION', buy: true, useHalfCoupon: false })}
                    className="rounded-2xl border-2 border-amber-400 bg-amber-50 px-3 py-3 text-xs font-extrabold text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 sm:text-sm"
                  >
                    {currentPlayer.cash < pending.price
                      ? `${pending.originalPrice ? '现价' : '原价'}不足 (${pending.price})`
                      : `💰 ${
                          pending.originalPrice && pending.price < pending.originalPrice
                            ? '折后'
                            : pending.originalPrice && pending.price > pending.originalPrice
                              ? '含溢价'
                              : '原价'
                        }收服留券 (-${pending.price})`}
                  </button>
                </div>
                <button
                  onClick={() => send({ type: 'BUY_DECISION', buy: false })}
                  className="w-full rounded-2xl border border-slate-300 bg-white py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  暂不购买（不耗券）
                </button>
              </div>
            ) : (
              <div className="mt-5 flex gap-3">
                <button
                  onClick={() => send({ type: 'BUY_DECISION', buy: false })}
                  className="flex-1 rounded-2xl border border-slate-300 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  暂不购买
                </button>
                <button
                  disabled={currentPlayer.cash < pending.price}
                  onClick={() => send({ type: 'BUY_DECISION', buy: true, useHalfCoupon: false })}
                  className="flex-[1.5] rounded-2xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-md hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {currentPlayer.cash < pending.price
                    ? `金币不足（差 ${pending.price - currentPlayer.cash}）`
                    : `收服它 (-${pending.price} 金币)`}
                </button>
              </div>
            )}
          </div>
          );
        })()}

        {/* 1.5 踩中他人动物格过路费决策（可自选使用免路费护身符或自己付钱留券） */}
        {pending.type === 'TOLL_CHOICE' && (
          <div className="p-6">
            <div className="mb-3 flex items-center justify-between">
              <span className="rounded-full bg-cyan-100 px-3 py-1 text-xs font-extrabold text-cyan-800">
                🛡️ 过路费抵扣选择
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
                <PlayerAvatar
                  avatarEmoji={currentPlayer.avatarEmoji}
                  avatarImage={currentPlayer.avatarImage}
                  alt={currentPlayer.name}
                  className="h-5 w-5 shrink-0 border bg-white"
                  emojiClassName="text-xs"
                />
                <PlayerNameTag
                  playerId={currentPlayer.id}
                  playerName={currentPlayer.name}
                  mySlotId={mySlotId}
                />
                <span>· 现金 {currentPlayer.cash}</span>
              </span>
            </div>

            <AnimalCard
              animalId={pending.animalId}
              effectiveDefense={pending.toll}
              synergyExtra={pending.synergyExtra ?? 0}
              tollBoostExtra={pending.tollBoostExtra ?? 0}
              weatherExtra={pending.weatherExtra ?? 0}
              weatherLabel={
                game.config.ecoWeather && game.ecoWeather?.currentId
                  ? `${ECO_WEATHER_META[game.ecoWeather.currentId].emoji}${ECO_WEATHER_META[game.ecoWeather.currentId].shortTag}`
                  : undefined
              }
              tollMultiplier={game.config.tollMultiplier}
              showBiomeBadge={Boolean(game.config.ecosystemSynergy)}
            />

            <div className="mt-4 rounded-2xl border border-cyan-200 bg-cyan-50/80 p-3 text-xs leading-relaxed text-cyan-950">
              <div className="flex flex-wrap items-center gap-1">
                <span>踩中</span>
                <span className="inline-flex items-center gap-1 font-bold">
                  <PlayerAvatar
                    avatarEmoji={pending.ownerEmoji}
                    avatarImage={pending.ownerAvatarImage}
                    alt={pending.ownerName}
                    className="h-4 w-4 border bg-white"
                    emojiClassName="text-[11px]"
                  />
                  <PlayerNameTag
                    playerId={pending.ownerId}
                    playerName={pending.ownerName}
                    mySlotId={mySlotId}
                  />
                </span>
                <span>的【{getAnimalDef(pending.animalId).name}】，需支付过路费{' '}</span>
                <b className="text-rose-600">{pending.toll} 金币</b>
                {pending.synergyExtra && pending.synergyExtra > 0 ? (
                  <span className="ml-1 font-bold text-teal-700">
                    （含生态套装加成 +{pending.synergyExtra}）
                  </span>
                ) : null}
                {(() => {
                  const tempBoost =
                    pending.tempTollBoostExtra ??
                    (pending.passiveTollExtra ? 0 : (pending.tollBoostExtra ?? 0));
                  return (
                    <>
                      {tempBoost > 0 && (
                        <span className="ml-1 font-bold text-amber-700">
                          （含暴击印 +{tempBoost}）
                        </span>
                      )}
                      {pending.passiveTollExtra && pending.passiveTollExtra > 0 ? (
                        <span className="ml-1 font-bold text-amber-700">
                          （含{pending.passiveTollLabel ?? '✨ 被动收租'} +{pending.passiveTollExtra}）
                        </span>
                      ) : null}
                    </>
                  );
                })()}
                {pending.weatherExtra && pending.weatherExtra !== 0 ? (
                  <span
                    className={`ml-1 font-bold ${
                      pending.weatherExtra > 0 ? 'text-sky-700' : 'text-emerald-700'
                    }`}
                  >
                    （含天气{pending.weatherExtra > 0 ? `+${pending.weatherExtra}` : pending.weatherExtra}）
                  </span>
                ) : null}
                {pending.polarDiscount && pending.polarDiscount > 0 ? (
                  <span className="ml-1 font-bold text-sky-700">
                    （含❄️极地破冰 -{pending.polarDiscount}）
                  </span>
                ) : null}
                {pending.ghostDiscount && pending.ghostDiscount > 0 ? (
                  <span className="ml-1 font-bold text-indigo-700">
                    （含👻幽灵护盾 -{pending.ghostDiscount}）
                  </span>
                ) : null}
                {pending.guardianDiscount && pending.guardianDiscount > 0 ? (
                  <span className="ml-1 font-bold text-sky-700">
                    （含🛡️铁壁减免 -{pending.guardianDiscount}）
                  </span>
                ) : null}
                {pending.tinkerDiscount && pending.tinkerDiscount > 0 ? (
                  <span className="ml-1 font-bold text-orange-700">
                    （含⚙️拆台减免 -{pending.tinkerDiscount}）
                  </span>
                ) : null}
                {pending.fateBondHalf ? (
                  <span className="ml-1 font-bold text-amber-700">
                    （🤝福祸相依互踩已减半）
                  </span>
                ) : null}
                。
              </div>
              <div className="mt-1 font-bold text-cyan-800">
                🛡️ 你持有 <b>{pending.freeTollCount} 张</b>【免路费护身符】，可自由决定是否本次使用（留着可防更高额巨兽）。
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <button
                onClick={() => send({ type: 'TOLL_DECISION', useFreeToll: true })}
                className="flex w-full items-center justify-between rounded-2xl bg-cyan-600 px-4 py-3 text-sm font-black text-white shadow-md transition hover:bg-cyan-700"
              >
                <span>🛡️ 使用【免路费护身符】免单！</span>
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">
                  省 {pending.toll} 金币
                </span>
              </button>
              <button
                onClick={() => send({ type: 'TOLL_DECISION', useFreeToll: false })}
                className="w-full rounded-2xl border border-slate-300 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                {pending.canAffordPay
                  ? `💰 自付 ${pending.toll} 金币（保留护身符）`
                  : `💰 硬扛留券（现金不足，将进入变卖抵债）`}
              </button>
            </div>
          </div>
        )}

        {/* 2. 骰子岔路选择 */}
        {pending.type === 'FORK_CHOICE' && (
          <div className="p-6">
            <div className="flex items-center gap-2.5 text-amber-700">
              <GitFork className="h-6 w-6" />
              <h3 className="text-xl font-black">
                {pending.isPreMoveDirection || pending.remainingSteps <= 0
                  ? '命运岔路口！先投骰选方向'
                  : '命运岔路口！投骰决定路线'}
              </h3>
            </div>
            <p className="mt-1.5 text-xs font-semibold text-slate-600">
              {pending.isPreMoveDirection || pending.remainingSteps <= 0 ? (
                <>
                  你当前刚好位于岔路口，请先投掷<b className="text-amber-700">方向骰</b>决定前进路线（选定方向后再投步数骰子）：
                </>
              ) : (
                <>
                  你还有 <b className="text-amber-700">{pending.remainingSteps} 步</b> 待走，请投出命运岔路骰子：
                </>
              )}
            </p>

            <div className="mt-4 space-y-2.5">
              {pending.branches.map((b) => (
                <div
                  key={b.targetNodeId}
                  className="rounded-2xl border-2 border-amber-200 bg-white p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-900">{b.label}</span>
                    <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-black text-white">
                      投出 {b.diceValues.join(' / ')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{b.description}</p>
                </div>
              ))}
            </div>

            <button
              onClick={() => send({ type: 'ROLL_FORK_DICE' })}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 py-3.5 text-base font-black text-white shadow-lg hover:brightness-105"
            >
              <Dices className="h-5 w-5" />{' '}
              {pending.isPreMoveDirection || pending.remainingSteps <= 0
                ? '投骰选定前进方向！'
                : '投出岔路命运骰！'}
              <kbd className="hidden rounded bg-white/25 px-1.5 py-0.5 text-[10px] font-bold sm:inline">
                空格
              </kbd>
            </button>
          </div>
        )}

        {/* 2.5 蓝星/黄星雷达搜寻遇分岔路：投骰决定往哪条路找 */}
        {pending.type === 'STAR_SCAN_FORK' && (() => {
          const isBlue = pending.starColor === 'blue';
          const dirLabel = isBlue ? '向前' : '向后';
          const playerDirLabel = isBlue ? '前方' : '后方';
          return (
            <div className="p-6">
              <div className={`flex items-center gap-2.5 ${isBlue ? 'text-blue-600' : 'text-amber-600'}`}>
                <GitFork className="h-6 w-6" />
                <h3 className="text-xl font-black">
                  {isBlue ? '🔵 蓝星雷达遇岔路 · 投骰选路' : '🟡 黄星雷达遇岔路 · 投骰选路'}
                </h3>
              </div>

              <div
                className={`mt-2.5 rounded-2xl border px-3.5 py-2.5 text-xs font-bold ${
                  isBlue
                    ? 'border-blue-200 bg-blue-50/90 text-blue-950'
                    : 'border-amber-200 bg-amber-50/90 text-amber-950'
                }`}
              >
                {pending.stage === 'find_player' ? (
                  <span>
                    🔍 正在搜寻你{playerDirLabel}的最近玩家时遇到分岔路口，请投骰决定往哪条路线继续搜寻：
                  </span>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span>① 已锁定{playerDirLabel}玩家：</span>
                    {pending.refPlayerName && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 shadow-2xs">
                        <PlayerAvatar
                          avatarEmoji={pending.refPlayerEmoji ?? '👤'}
                          avatarImage={pending.refPlayerAvatarImage}
                          alt={pending.refPlayerName}
                          className="h-4 w-4 border bg-white"
                          emojiClassName="text-[11px]"
                        />
                        <PlayerNameTag
                          playerId={pending.refPlayerId ?? ''}
                          playerName={pending.refPlayerName}
                          mySlotId={mySlotId}
                        />
                      </span>
                    )}
                    <span>② 从其位置{dirLabel}搜寻最近动物时遇到分岔，请投骰决定路线：</span>
                  </div>
                )}
              </div>

              <div className="mt-4 space-y-2.5">
                {pending.branches.map((b) => (
                  <div
                    key={b.targetNodeId}
                    className={`rounded-2xl border-2 bg-white p-3.5 ${
                      isBlue ? 'border-blue-200' : 'border-amber-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-900">{b.label}</span>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-black text-white ${
                          isBlue ? 'bg-blue-600' : 'bg-amber-500'
                        }`}
                      >
                        投出 {b.diceValues.join(' / ')}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{b.description}</p>
                  </div>
                ))}
              </div>

              <button
                onClick={() => {
                  soundService.playDice();
                  send({ type: 'ROLL_STAR_SCAN_FORK' });
                }}
                className={`mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r py-3.5 text-base font-black text-white shadow-lg transition hover:brightness-105 ${
                  isBlue ? 'from-blue-600 to-indigo-600' : 'from-amber-500 to-orange-500'
                }`}
              >
                <Dices className="h-5 w-5" /> 投骰决定搜寻路线！
                <kbd className="hidden rounded bg-white/25 px-1.5 py-0.5 text-[10px] font-bold sm:inline">
                  空格
                </kbd>
              </button>
            </div>
          );
        })()}

        {/* 3. 红星战斗选对手 */}
        {pending.type === 'STAR_RED_SELECT' && (() => {
          if (pending.isFixedTeamMode && pending.teamCandidates) {
            const myTeam = pending.myTeamPreview;
            return (
              <div className="p-3 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 text-rose-600">
                    <Swords className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
                    <h3 className="text-sm font-black sm:text-lg">
                      红星 · 固定组队整队擂台
                    </h3>
                  </div>
                  <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-black text-indigo-800 sm:text-[11px]">
                    🤝 选择迎战敌队
                  </span>
                </div>

                {myTeam && (
                  <div
                    className="mt-2 rounded-xl border-2 p-2 sm:mt-3 sm:rounded-2xl sm:p-3"
                    style={{
                      borderColor: TEAM_META[myTeam.teamId].borderTint,
                      backgroundColor: TEAM_META[myTeam.teamId].bgTint,
                    }}
                  >
                    <div className="flex items-center justify-between text-[11px] font-black sm:text-xs">
                      <span style={{ color: TEAM_META[myTeam.teamId].textColor }}>
                        {myTeam.teamEmoji} 我方阵营：{myTeam.teamName}
                      </span>
                      <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] text-amber-300 sm:text-[11px]">
                        总基础战力 {myTeam.totalBasePower}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-slate-700 sm:text-[11px]">
                      {myTeam.fighters.map((f, fIdx) => {
                        const fDef = getAnimalDef(f.ridingAnimal.animalId);
                        return (
                          <span
                            key={f.playerId}
                            className="inline-flex items-center gap-1 rounded-md bg-white/90 px-1.5 py-0.5 sm:rounded-lg sm:px-2"
                          >
                            {fIdx === 0 ? '👑' : '🤝'} {f.playerName}({fDef.name} 攻{f.basePower})
                          </span>
                        );
                      })}
                      {myTeam.fighters.length === 1 && (
                        <span className="text-[10px] font-semibold text-amber-700">
                          （队友暂缺阵 · 单骑出战）
                        </span>
                      )}
                      {myTeam.synergyLabels.map((lb) => (
                        <span
                          key={lb}
                          className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-black text-amber-800 sm:px-2 sm:text-[10px]"
                        >
                          ✨ {lb}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <p className="mt-2 text-[11px] leading-snug text-slate-600 sm:text-xs">
                  请选择要挑战的<b>敌方队伍</b>！双方均满 2 人有坐骑时<b>只能进行 🤝 2v2 双打（不可单挑）</b>；仅当任一方只有 1 人有坐骑时才为{' '}
                  <b>⚔️ 1v1 单打</b>。
                </p>

                <div className="mt-2 max-h-[50dvh] space-y-2 overflow-y-auto pr-0.5 sm:mt-3">
                  {pending.teamCandidates.map((tc) => {
                    const myMountedCount = myTeam?.fighters.length ?? 1;
                    const enemyMountedCount = tc.fighters.length;
                    const is2v2Locked = myMountedCount >= 2 && enemyMountedCount >= 2;
                    const is1v1Fallback = !is2v2Locked;
                    const myPow = is1v1Fallback
                      ? pending.myAttack
                      : (myTeam?.totalBasePower ?? pending.myAttack);
                    const enemyPow = is1v1Fallback
                      ? (tc.fighters[0]?.basePower ?? tc.totalBasePower)
                      : tc.totalBasePower;
                    const diff = myPow - enemyPow;
                    const badge =
                      diff > 0
                        ? { text: `领先 +${diff}`, cls: 'bg-emerald-100 text-emerald-700' }
                        : diff === 0
                          ? { text: '势均力敌', cls: 'bg-amber-100 text-amber-700' }
                          : { text: `落后 ${diff}`, cls: 'bg-rose-100 text-rose-700' };
                    return (
                      <button
                        key={tc.teamId}
                        onClick={() =>
                          send({
                            type: 'STAR_RED_CHOOSE',
                            targetPlayerId: tc.fighters[0].playerId,
                            targetTeamId: tc.teamId,
                            duelFormat: is2v2Locked ? '2v2' : '1v1',
                          })
                        }
                        className="flex w-full flex-col gap-1.5 rounded-xl border-2 bg-white p-2.5 text-left transition hover:border-rose-500 hover:bg-rose-50/40 sm:gap-2 sm:rounded-2xl sm:p-3"
                        style={{ borderColor: TEAM_META[tc.teamId].borderTint }}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                            <span
                              className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-black sm:rounded-lg sm:px-2 sm:text-xs"
                              style={{
                                backgroundColor: TEAM_META[tc.teamId].badgeBg,
                                borderColor: TEAM_META[tc.teamId].borderTint,
                                color: TEAM_META[tc.teamId].textColor,
                              }}
                            >
                              {tc.teamEmoji} {tc.teamName}
                            </span>
                            {is2v2Locked ? (
                              <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[9.5px] font-black text-indigo-800 sm:text-[10px]">
                                🤝 仅可 2v2 双打
                              </span>
                            ) : (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-black text-amber-800 sm:text-[10px]">
                                ⚔️ 1v1 单打（{enemyMountedCount < 2 ? '对方仅1骑' : '我方仅1骑'}）
                              </span>
                            )}
                            <span className="text-[11px] font-extrabold text-slate-700 sm:text-xs">
                              {is1v1Fallback ? '主将战力' : '总战力'}{' '}
                              <b className="text-rose-600">{enemyPow}</b>
                            </span>
                          </div>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black sm:px-2.5 sm:text-[11px] ${badge.cls}`}>
                            {badge.text}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-slate-600 sm:text-[11px]">
                          {tc.fighters.map((f, fIdx) => {
                            const fDef = getAnimalDef(f.ridingAnimal.animalId);
                            return (
                              <span
                                key={f.playerId}
                                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 sm:rounded-lg sm:px-2"
                              >
                                <AnimalAvatar
                                  animalId={fDef.id}
                                  className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4"
                                  emojiClassName="text-[11px] sm:text-xs"
                                />
                                {fIdx === 0 ? '主将' : '副将'} {f.playerName} · {fDef.name}(攻{f.basePower})
                              </span>
                            );
                          })}
                          {tc.synergyLabels.map((lb) => (
                            <span
                              key={lb}
                              className="rounded-full bg-indigo-50 px-1.5 py-0.5 text-[9.5px] font-bold text-indigo-700 sm:px-2 sm:text-[10px]"
                            >
                              {lb}
                            </span>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          }

          const activeWeatherId = game.config.ecoWeather ? game.ecoWeather?.currentId : null;
          const activeWeatherMeta = activeWeatherId ? ECO_WEATHER_META[activeWeatherId] : null;
          const myDef = getAnimalDef(pending.myRidingAnimal.animalId);
          const myWeatherAtk = getWeatherDuelBonusBreakdown(
            myDef.tags,
            'attacker',
            activeWeatherId
          );
          const activeFormat: '1v1' | '2v2' = !pending.canTeamDuel
            ? '1v1'
            : pending.teamDuelMode === 'random'
              ? (pending.resolvedDuelFormat ?? '1v1')
              : redDuelFormat;
          const is2v2 = activeFormat === '2v2';

          return (
          <div className="p-4 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-rose-600">
                <Swords className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
                <h3 className="text-lg font-black sm:text-xl">
                  {is2v2 ? '红星 · 2v2 双打组队擂台' : '红星 · 动物擂台决斗'}
                </h3>
              </div>
              {pending.canTeamDuel && pending.teamDuelMode === 'random' && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-black text-amber-800">
                  🎲 系统随机锁定：{is2v2 ? '2v2 双打' : '1v1 单挑'}
                </span>
              )}
            </div>

            {pending.canTeamDuel && pending.teamDuelMode === 'player_choice' && (
              <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-2xl border border-rose-200 bg-rose-50/70 p-1.5">
                <button
                  type="button"
                  onClick={() => setRedDuelFormat('1v1')}
                  className={`rounded-xl py-2 text-xs font-black transition ${
                    !is2v2
                      ? 'bg-rose-600 text-white shadow'
                      : 'bg-white text-slate-700 hover:bg-rose-100/70'
                  }`}
                >
                  ⚔️ 1v1 单挑决斗
                  <div className={`text-[10px] font-medium ${!is2v2 ? 'text-rose-100' : 'text-slate-500'}`}>
                    直接单骑决胜负
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setRedDuelFormat('2v2')}
                  className={`rounded-xl py-2 text-xs font-black transition ${
                    is2v2
                      ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white shadow'
                      : 'bg-white text-slate-700 hover:bg-rose-100/70'
                  }`}
                >
                  🤝 2v2 双打组队
                  <div className={`text-[10px] font-medium ${is2v2 ? 'text-amber-50' : 'text-slate-500'}`}>
                    蛇形选队友 · 协同羁绊
                  </div>
                </button>
              </div>
            )}

            {pending.teamDuelFallbackReason && (
              <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800">
                ⚠️ {pending.teamDuelFallbackReason}
              </div>
            )}

            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              我方出战骑行：<b>{myDef.name}</b>（总攻{' '}
              <b className="text-rose-600">{pending.myAttack}</b>
              {myWeatherAtk.baseTagBonus !== 0 && activeWeatherMeta && (
                <span
                  className={`ml-1 font-bold ${
                    myWeatherAtk.baseTagBonus > 0 ? 'text-violet-700' : 'text-amber-700'
                  }`}
                >
                  · 含{activeWeatherMeta.shortTag}
                  {myWeatherAtk.baseTagBonus > 0
                    ? `+${myWeatherAtk.baseTagBonus}`
                    : myWeatherAtk.baseTagBonus}
                </span>
              )}
              ）。
              {is2v2 ? (
                <>
                  {' '}
                  请先点选<b>对方主将</b>！随后按「对方主将先挑队友 → 你再挑队友」蛇形组队；胜方主将夺兽（败方主将不赔钱），败方副将不掉兽但需赔付最多{' '}
                  <b>{TEAM_DUEL_ALLY_CASH_REWARD} 金币</b>（不足则全拿）且胜方副将坐骑永久 <b>+{TEAM_DUEL_ALLY_ATK_BONUS} 攻</b>。
                </>
              ) : game.config.redStarDuelDice ? (
                ' 🎲 已启用拼点波动：双方各额外投 1 颗 D6（×50 战力），差 < 250 皆可爆冷！'
              ) : (
                ' 胜者免费夺取败者骑行动物，攻击相同直接平局无事发生！'
              )}
            </p>

            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-0.5 sm:mt-4 sm:space-y-2.5 sm:pr-1">
              {pending.candidates.map((c) => {
                const targetDef = getAnimalDef(c.ridingAnimal.animalId);
                const targetPlayer = game.players.find((p) => p.id === c.playerId);
                const defWeather = getWeatherDuelBonusBreakdown(
                  targetDef.tags,
                  'defender',
                  activeWeatherId
                );
                const status = getDuelMatchupBadge(
                  pending.myAttack,
                  c.attack,
                  game.config.redStarDuelDice,
                  'detailed'
                );

                return (
                  <button
                    key={c.playerId}
                    onClick={() =>
                      send({
                        type: 'STAR_RED_CHOOSE',
                        targetPlayerId: c.playerId,
                        duelFormat: activeFormat,
                      })
                    }
                    className="flex w-full items-center gap-2.5 rounded-2xl border-2 border-rose-200 bg-white p-2.5 text-left transition hover:border-rose-500 hover:bg-rose-50/40 sm:gap-3 sm:p-3"
                  >
                    <AnimalAvatar
                      animalId={targetDef.id}
                      className="h-10 w-10 shrink-0 sm:h-11 sm:w-11"
                      emojiClassName="text-2xl sm:text-3xl"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5 text-xs font-extrabold text-slate-900 sm:text-sm">
                          <PlayerAvatar
                            avatarEmoji={targetPlayer?.avatarEmoji}
                            avatarImage={targetPlayer?.avatarImage}
                            alt={c.playerName}
                            className="h-4 w-4 shrink-0 border bg-white sm:h-5 sm:w-5"
                            emojiClassName="text-[11px] sm:text-xs"
                          />
                          <PlayerNameTag
                            playerId={c.playerId}
                            playerName={c.playerName}
                            mySlotId={mySlotId}
                            className="truncate"
                          />
                        </div>
                        <span
                          className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold sm:px-2.5 sm:py-1 sm:text-xs ${
                            is2v2 ? 'bg-amber-100 text-amber-800' : status.cls
                          }`}
                        >
                          {is2v2 ? '选为主将对手' : status.label}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold sm:text-xs">
                        <span className="text-slate-700">坐骑：{targetDef.name}</span>
                        <span className="text-rose-600">
                          ⚔️ 攻 {c.attack}
                          {c.ridingAnimal.bonusAttack > 0 && ` (含强化+${c.ridingAnimal.bonusAttack})`}
                          {c.ridingAnimal.bonusAttack < 0 && ` (含削弱${c.ridingAnimal.bonusAttack})`}
                          {defWeather.baseTagBonus !== 0 &&
                            activeWeatherMeta &&
                            ` (含${activeWeatherMeta.shortTag}${defWeather.baseTagBonus > 0 ? `+${defWeather.baseTagBonus}` : defWeather.baseTagBonus})`}
                        </span>
                        {defWeather.climbDefendBonus > 0 && (
                          <span
                            title="暗夜狩猎季【会爬树】：仅在被他人发起挑战迎战时额外获得 +100 攻击（已计入上方总攻）"
                            className="rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-black text-violet-800"
                          >
                            🌙 被挑战迎战+{defWeather.climbDefendBonus}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          );
        })()}

        {/* 3.5 红星 2v2 蛇形点将选队友 */}
        {pending.type === 'STAR_RED_TEAM_PICK' && (() => {
          const isDefPick = pending.pickRole === 'defender_ally';
          const pickingFighter = isDefPick ? pending.defender : pending.attacker;
          const enemyList = isDefPick
            ? [
                {
                  animalId: pending.attacker.ridingAnimal.animalId,
                  basePower: pending.attacker.basePower,
                },
              ]
            : [
                {
                  animalId: pending.defender.ridingAnimal.animalId,
                  basePower: pending.defender.basePower,
                },
                ...(pending.defenderAlly
                  ? [
                      {
                        animalId: pending.defenderAlly.ridingAnimal.animalId,
                        basePower: pending.defenderAlly.basePower,
                      },
                    ]
                  : []),
              ];
          const myMainAnimalDef = getAnimalDef(pickingFighter.ridingAnimal.animalId);

          return (
            <div className="p-3 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 text-rose-600">
                  <Swords className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
                  <h3 className="text-sm font-black sm:text-lg">🤝 2v2 双打 · 蛇形点将</h3>
                </div>
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-black text-rose-700 sm:text-[11px]">
                  {isDefPick ? '第1步：防守方挑队友' : '第2步：进攻方挑队友'}
                </span>
              </div>

              {/* 当前双打阵型预览 */}
              <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-xl border border-amber-200 bg-white/90 p-2 text-[10.5px] sm:mt-3 sm:gap-2 sm:rounded-2xl sm:p-2.5 sm:text-xs">
                <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-1.5 sm:rounded-xl sm:p-2">
                  <div className="text-[10px] font-black text-rose-700">🔥 进攻方</div>
                  <div className="mt-0.5 truncate font-extrabold text-slate-900">
                    主：{pending.attacker.playerName}（{getAnimalDef(pending.attacker.ridingAnimal.animalId).name}·{pending.attacker.basePower}）
                  </div>
                  <div className="mt-0.5 truncate text-[10px] font-bold text-rose-600 sm:text-[11px]">
                    副：{isDefPick ? '等待第2步挑选' : '👈 请你选搭档'}
                  </div>
                </div>
                <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-1.5 sm:rounded-xl sm:p-2">
                  <div className="text-[10px] font-black text-sky-700">🛡️ 防守方</div>
                  <div className="mt-0.5 truncate font-extrabold text-slate-900">
                    主：{pending.defender.playerName}（{getAnimalDef(pending.defender.ridingAnimal.animalId).name}·{pending.defender.basePower}）
                  </div>
                  <div className="mt-0.5 truncate text-[10px] font-bold text-sky-700 sm:text-[11px]">
                    副：
                    {pending.defenderAlly
                      ? `${pending.defenderAlly.playerName}（${getAnimalDef(pending.defenderAlly.ridingAnimal.animalId).name}·${pending.defenderAlly.basePower}）`
                      : '👈 请先挑助战'}
                  </div>
                </div>
              </div>

              <p className="mt-2 flex flex-wrap items-center gap-1 text-[11px] font-semibold leading-snug text-slate-600 sm:mt-2.5 sm:text-xs">
                <span>当前由</span>
                <InlinePlayerBadge
                  avatarEmoji={pickingFighter.avatarEmoji}
                  avatarImage={
                    pickingFighter.avatarImage ??
                    game.players.find((p) => p.id === pickingFighter.playerId)?.avatarImage
                  }
                  name={pickingFighter.playerName}
                />
                <span>
                  为「<b>{myMainAnimalDef.name}</b>（攻 {pickingFighter.basePower}）」挑助战（同生态 +150 · 共享标签 +100~150）：
                </span>
              </p>

              <div className="mt-2 max-h-[45dvh] space-y-1.5 overflow-y-auto pr-0.5 sm:mt-3 sm:space-y-2">
                {pending.candidates.map((c) => {
                  const allyDef = getAnimalDef(c.ridingAnimal.animalId);
                  const syn = evaluateTeamDuelSide(
                    pickingFighter.ridingAnimal.animalId,
                    c.ridingAnimal.animalId,
                    enemyList
                  );
                  const comboPower =
                    pickingFighter.basePower + c.basePower + syn.synergyBonus;

                  return (
                    <button
                      key={c.playerId}
                      onClick={() =>
                        send({ type: 'STAR_RED_TEAM_PICK_ALLY', allyPlayerId: c.playerId })
                      }
                      className="flex w-full items-center gap-2.5 rounded-2xl border-2 border-amber-200 bg-white p-2.5 text-left transition hover:border-rose-500 hover:bg-rose-50/40 sm:gap-3 sm:p-3"
                    >
                      <AnimalAvatar
                        animalId={allyDef.id}
                        className="h-10 w-10 shrink-0 sm:h-11 sm:w-11"
                        emojiClassName="text-2xl sm:text-3xl"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5 text-xs font-extrabold text-slate-900 sm:text-sm">
                            <PlayerAvatar
                              avatarEmoji={c.avatarEmoji}
                              avatarImage={c.avatarImage}
                              alt={c.playerName}
                              className="h-4 w-4 shrink-0 border bg-white sm:h-5 sm:w-5"
                              emojiClassName="text-[11px] sm:text-xs"
                            />
                            <PlayerNameTag
                              playerId={c.playerId}
                              playerName={c.playerName}
                              mySlotId={mySlotId}
                              className="truncate"
                            />
                          </div>
                          <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10.5px] font-black text-emerald-800">
                            合力战力 {comboPower}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                          <span className="text-slate-700">
                            坐骑：{allyDef.name}（攻 {c.basePower}）
                          </span>
                          {syn.synergyLabels.map((lbl) => (
                            <span
                              key={lbl}
                              className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-700 ring-1 ring-emerald-200"
                            >
                              {lbl}
                            </span>
                          ))}
                          {syn.enemyMousePenalty > 0 && (
                            <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-black text-rose-700">
                              🐭 鼠象破防敌象 -{syn.enemyMousePenalty}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* 4. 蓝星确认 */}
        {pending.type === 'STAR_BLUE_CONFIRM' && (
          <div className="p-6">
            <div className="flex items-center gap-2 text-blue-600">
              <Sparkles className="h-6 w-6" />
              <h3 className="text-xl font-black">
                {pending.isOwnAnimal ? '🔵 蓝星 · 已是己方领地' : '🔵 蓝星 · 疾风免费掠夺'}
              </h3>
            </div>
            {pending.starScan && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 rounded-2xl border border-blue-200 bg-blue-50/90 px-3 py-2 text-xs font-bold text-blue-900">
                <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 shadow-sm">
                  <span>① 前方玩家：</span>
                  <PlayerAvatar
                    avatarEmoji={pending.starScan.refPlayerEmoji}
                    avatarImage={pending.starScan.refPlayerAvatarImage}
                    alt={pending.starScan.refPlayerName}
                    className="h-4 w-4 border bg-white"
                    emojiClassName="text-[11px]"
                  />
                  <PlayerNameTag
                    playerId={pending.starScan.refPlayerId}
                    playerName={pending.starScan.refPlayerName}
                    mySlotId={mySlotId}
                  />
                </span>
                <span>➔</span>
                <span className="rounded-lg bg-white px-2 py-0.5 shadow-sm">
                  ② 向前搜寻 {Math.max(1, pending.starScan.animalSearchPath.length - 1)} 格
                </span>
                {pending.starScan.forkChoices?.map((fc, idx) => (
                  <span
                    key={`${fc.forkNodeId}_${idx}`}
                    className="rounded-lg bg-indigo-100 px-2 py-0.5 text-[11px] font-black text-indigo-800 shadow-2xs"
                  >
                    🎲 岔路{fc.diceValue}点→{fc.chosenLabel}
                  </span>
                ))}
                <span>➔</span>
                <span className="rounded-lg bg-blue-600 px-2 py-0.5 text-white shadow-sm">
                  ③ 锁定【{getAnimalDef(pending.animalId).name}】
                </span>
              </div>
            )}
            {pending.isOwnAnimal ? (
              <div className="mt-3 mb-3 rounded-2xl border-2 border-blue-300 bg-blue-50 px-3.5 py-2.5 text-xs leading-relaxed font-bold text-blue-950">
                <div className="font-black text-blue-700">🏠 该动物格子已归你所有！</div>
                <div className="mt-0.5 text-slate-700">
                  搜寻到的最近动物【{getAnimalDef(pending.animalId).name}】已经是你的领地了，规则不会跳过自己的格子再去寻找下一个动物，本次无事发生。
                </div>
              </div>
            ) : (
              <p className="mt-2.5 mb-3 text-xs font-medium text-slate-600">
                {pending.ownerId
                  ? `该动物目前归属于对手，点击下方按钮即可霸气免费夺为己有！`
                  : '该格是无主动物，点击下方按钮直接 0 元免费收服上车！'}
              </p>
            )}
            <AnimalCard
              animalId={pending.animalId}
              ownerBadge={
                pending.ownerId
                  ? (() => {
                      const o = game.players.find((p) => p.id === pending.ownerId);
                      return o
                        ? {
                            name: getTerritoryOwnerLabel(
                              o,
                              game.config.teamMode,
                              getDisplayPlayerName(o.id, o.name, mySlotId)
                            ),
                            color: getTerritoryColor(o, game.config.teamMode) ?? o.color,
                          }
                        : undefined;
                    })()
                  : undefined
              }
            />
            <button
              onClick={() => {
                soundService.playStar();
                send({ type: 'STAR_BLUE_CONFIRM' });
              }}
              className="mt-4 w-full rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 text-sm font-black text-white shadow-lg transition hover:brightness-110 active:scale-98"
            >
              {pending.isOwnAnimal
                ? '👌 已是己方动物 · 确认跳过'
                : pending.ownerId
                  ? `⚡ 立即免费强夺【${getAnimalDef(pending.animalId).name}】！`
                  : `🎁 立即免费收服【${getAnimalDef(pending.animalId).name}】！`}
            </button>
          </div>
        )}

        {/* 5. 黄星确认 */}
        {pending.type === 'STAR_YELLOW_CONFIRM' && (
          <div className="p-6">
            <div className="flex items-center gap-2 text-amber-600">
              <Coins className="h-6 w-6" />
              <h3 className="text-xl font-black">
                {pending.isOwnAnimal ? '🟡 黄星 · 已是己方领地' : '🟡 黄星 · 半价黄金契约'}
              </h3>
            </div>
            {pending.starScan && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 rounded-2xl border border-amber-200 bg-amber-50/90 px-3 py-2 text-xs font-bold text-amber-950">
                <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 shadow-sm">
                  <span>① 后方玩家：</span>
                  <PlayerAvatar
                    avatarEmoji={pending.starScan.refPlayerEmoji}
                    avatarImage={pending.starScan.refPlayerAvatarImage}
                    alt={pending.starScan.refPlayerName}
                    className="h-4 w-4 border bg-white"
                    emojiClassName="text-[11px]"
                  />
                  <PlayerNameTag
                    playerId={pending.starScan.refPlayerId}
                    playerName={pending.starScan.refPlayerName}
                    mySlotId={mySlotId}
                  />
                </span>
                <span>➔</span>
                <span className="rounded-lg bg-white px-2 py-0.5 shadow-sm">
                  ② 向后搜寻 {Math.max(1, pending.starScan.animalSearchPath.length - 1)} 格
                </span>
                {pending.starScan.forkChoices?.map((fc, idx) => (
                  <span
                    key={`${fc.forkNodeId}_${idx}`}
                    className="rounded-lg bg-amber-200/80 px-2 py-0.5 text-[11px] font-black text-amber-950 shadow-2xs"
                  >
                    🎲 岔路{fc.diceValue}点→{fc.chosenLabel}
                  </span>
                ))}
                <span>➔</span>
                <span className="rounded-lg bg-amber-500 px-2 py-0.5 text-white shadow-sm">
                  ③ 锁定【{getAnimalDef(pending.animalId).name}】
                </span>
              </div>
            )}
            {pending.isOwnAnimal ? (
              <div className="mt-3 mb-3 rounded-2xl border-2 border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed font-bold text-amber-950">
                <div className="font-black text-amber-700">🏠 该动物格子已归你所有！</div>
                <div className="mt-0.5 text-slate-700">
                  搜寻到的最近动物【{getAnimalDef(pending.animalId).name}】已经是你的领地了，规则不会跳过自己的格子再去购买下一个动物，本次无事发生。
                </div>
              </div>
            ) : (
              <p className="mt-2.5 mb-3 text-xs font-medium text-slate-600">
                {pending.ownerId
                  ? `只需支付半价 ${pending.halfPrice} 金币给原主人，即可强制夺走该动物！`
                  : `只需支付半价 ${pending.halfPrice} 金币即可收服这只无主动物！`}
              </p>
            )}
            <AnimalCard
              animalId={pending.animalId}
              ownerBadge={
                pending.ownerId
                  ? (() => {
                      const o = game.players.find((p) => p.id === pending.ownerId);
                      return o
                        ? {
                            name: getTerritoryOwnerLabel(
                              o,
                              game.config.teamMode,
                              getDisplayPlayerName(o.id, o.name, mySlotId)
                            ),
                            color: getTerritoryColor(o, game.config.teamMode) ?? o.color,
                          }
                        : undefined;
                    })()
                  : undefined
              }
            />
            <div className="mt-4 flex gap-3">
              {!pending.isOwnAnimal && (
                <button
                  onClick={() => send({ type: 'STAR_YELLOW_CONFIRM', accept: false })}
                  className="flex-1 rounded-2xl border border-slate-300 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  放弃机会
                </button>
              )}
              <button
                disabled={!pending.isOwnAnimal && !pending.canAfford}
                onClick={() => {
                  soundService.playCoin();
                  send({ type: 'STAR_YELLOW_CONFIRM', accept: !pending.isOwnAnimal });
                }}
                className="flex-[1.5] rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 py-3 text-sm font-black text-white shadow-lg transition hover:brightness-110 disabled:bg-slate-300 disabled:shadow-none"
              >
                {pending.isOwnAnimal
                  ? '👌 已是己方动物 · 确认跳过'
                  : pending.canAfford
                    ? `💰 支付半价 ${pending.halfPrice} ${pending.ownerId ? '强夺' : '买下'}！`
                    : `金币不足 ${pending.halfPrice}`}
              </button>
            </div>
          </div>
        )}

        {/* 6. 黑星换乘（先查看场上队友与对手骑行坐骑与实战战力，支持一键折叠收起，再比对选择并确认换骑） */}
        {pending.type === 'STAR_BLACK_SELECT' && (() => {
          const activeWeatherId = game.config.ecoWeather ? (game.ecoWeather?.currentId ?? null) : null;
          const activeWeatherMeta = activeWeatherId ? ECO_WEATHER_META[activeWeatherId] : null;
          const isFixedTeam = game.config.teamMode === 'fixed_2v2';
          const otherPlayers = game.players.filter((p) => p.id !== currentPlayer.id);
          const teammate =
            isFixedTeam && currentPlayer.teamId
              ? (otherPlayers.find((p) => p.teamId === currentPlayer.teamId) ?? null)
              : null;
          const enemies = teammate
            ? otherPlayers.filter((p) => p.id !== teammate.id)
            : otherPlayers;
          const orderedIntelPlayers = teammate ? [teammate, ...enemies] : enemies;

          const teammateRiding =
            teammate && !teammate.bankrupt && teammate.jailTurnsLeft === 0 && teammate.ridingAnimalId
              ? teammate.animals.find((a) => a.instanceId === teammate.ridingAnimalId)
              : undefined;

          // 统计红星决斗中真正可作为挑战目标的在场敌方有坐骑对手（排除同队队友）
          const activeMountedOpponents = enemies
            .filter((p) => !p.bankrupt && p.jailTurnsLeft === 0 && p.ridingAnimalId)
            .map((p) => {
              const riding = p.animals.find((a) => a.instanceId === p.ridingAnimalId);
              return riding
                ? calcMountCombatPower(riding, p, 'defender', activeWeatherId, game.config).totalPower
                : null;
            })
            .filter((pw): pw is number => pw !== null);

          const selectedAnimal =
            pending.animals.find((a) => a.instanceId === selectedBlackRidingId) ?? null;
          const selectedCombat = selectedAnimal
            ? calcMountCombatPower(selectedAnimal, currentPlayer, 'attacker', activeWeatherId, game.config)
            : null;
          const isKeepingCurrent = Boolean(
            selectedAnimal && selectedAnimal.instanceId === pending.currentRidingId
          );

          return (
            <div className="flex min-h-0 flex-1 flex-col">
              {/* 顶部固定 Header：保留完整标题、天气说明与规则提示 */}
              <div className="shrink-0 border-b border-amber-200/80 bg-[#FAF6ED] px-3.5 pt-3.5 pb-2.5 sm:px-5 sm:pt-4 sm:pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-black text-slate-900 sm:text-xl">
                    ⚫ 黑星 · 更换骑行坐骑
                  </h3>
                  {activeWeatherMeta && (
                    <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-black text-violet-800">
                      {activeWeatherMeta.emoji} {activeWeatherMeta.name}战力已计入
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-600 sm:text-xs sm:leading-relaxed">
                  {teammate
                    ? '可先对照下方队友与各敌方玩家的当前骑行动物，点选你的动物预览队友协同与对敌战力压制后再确认换骑：'
                    : '可先对照下方场上各玩家的当前骑行动物，点选你的动物预览战力压制效果后再确认换骑（将用于红星战斗与绿星 +200 强化）：'}
                </p>
              </div>

              {/* 中间自适应主体：手机端统一纵向滚动，大于手机端拆为左右分栏各自独立滚动 */}
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 py-2.5 sm:px-5 sm:py-3 md:flex md:flex-col md:overflow-hidden md:px-5 md:py-3.5">
                <div
                  className={
                    !blackIntelCollapsed
                      ? 'flex flex-col gap-2.5 sm:gap-3 md:grid md:min-h-0 md:flex-1 md:grid-cols-[minmax(270px,0.9fr)_minmax(0,1.45fr)] md:gap-4'
                      : 'flex flex-col gap-2.5 sm:gap-3 md:flex md:min-h-0 md:flex-1 md:flex-col md:gap-3'
                  }
                >
                  {/* 场上队友与各对手当前骑行动物情报区（支持点击右上角图标收起/展开） */}
                  <div
                    className={`flex flex-col rounded-2xl border border-slate-200 bg-slate-100/80 p-2.5 sm:p-3 ${
                      !blackIntelCollapsed ? 'md:min-h-0' : 'md:shrink-0'
                    }`}
                  >
                    <div className="shrink-0">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-black text-slate-700">
                        <span className="min-w-0 truncate">
                          🔭{' '}
                          {teammate
                            ? `场上队友与对手坐骑（队友1 + 对手${enemies.length}）`
                            : `场上对手当前骑行坐骑（${enemies.length} 位）`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setBlackIntelCollapsed((v) => !v)}
                          aria-expanded={!blackIntelCollapsed}
                          title={blackIntelCollapsed ? '展开场上坐骑情报' : '收起场上坐骑情报'}
                          className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-slate-300/80 bg-white px-2 py-0.5 text-[10.5px] font-extrabold text-slate-600 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900"
                        >
                          {blackIntelCollapsed ? (
                            <>
                              <span>展开</span>
                              <ChevronDown className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              <span>收起</span>
                              <ChevronUp className="h-3.5 w-3.5" />
                            </>
                          )}
                        </button>
                      </div>
                      {selectedCombat && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-black text-amber-900">
                            预览我方：{selectedCombat.def.name}（攻 {selectedCombat.totalPower}）
                          </span>
                        </div>
                      )}
                    </div>

                    {!blackIntelCollapsed && (
                      <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2 md:min-h-0 md:flex-1 md:grid-cols-1 md:content-start md:overflow-y-auto md:overscroll-contain md:pr-1">
                        {orderedIntelPlayers.map((opp) => {
                          const isMate = Boolean(teammate && opp.id === teammate.id);
                          const oppTeamMeta =
                            isFixedTeam && opp.teamId ? TEAM_META[opp.teamId] : null;
                          const oppRiding = opp.ridingAnimalId
                            ? opp.animals.find((a) => a.instanceId === opp.ridingAnimalId)
                            : undefined;
                          const oppCombat = oppRiding
                            ? calcMountCombatPower(oppRiding, opp, 'defender', activeWeatherId, game.config)
                            : null;
                          const mateSynergy =
                            isMate &&
                            selectedCombat &&
                            oppCombat &&
                            !opp.bankrupt &&
                            opp.jailTurnsLeft === 0
                              ? evaluateTeamDuelSide(selectedCombat.def.id, oppCombat.def.id, [])
                              : null;
                          const matchup =
                            !isMate &&
                            selectedCombat &&
                            oppCombat &&
                            !opp.bankrupt &&
                            opp.jailTurnsLeft === 0
                              ? getDuelMatchupBadge(
                                  selectedCombat.totalPower,
                                  oppCombat.totalPower,
                                  game.config.redStarDuelDice
                                )
                              : null;

                          return (
                            <div
                              key={opp.id}
                              className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 ${
                                opp.bankrupt
                                  ? 'border-slate-200 bg-slate-50/70 opacity-60'
                                  : isMate
                                    ? 'border-indigo-300 bg-indigo-50/70 shadow-2xs'
                                    : opp.jailTurnsLeft > 0
                                      ? 'border-amber-200/80 bg-amber-50/50'
                                      : 'border-white bg-white shadow-2xs'
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <span
                                  className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-white"
                                  style={{ borderColor: opp.color }}
                                >
                                  <PlayerAvatar
                                    avatarEmoji={opp.avatarEmoji}
                                    avatarImage={opp.avatarImage}
                                    alt={opp.name}
                                    className="h-full w-full"
                                    emojiClassName="text-xs"
                                  />
                                </span>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1 text-[11px] font-extrabold text-slate-900">
                                    <PlayerNameTag
                                      playerId={opp.id}
                                      playerName={opp.name}
                                      mySlotId={mySlotId}
                                      className="max-w-[88px] truncate md:max-w-[120px]"
                                    />
                                    {isMate && (
                                      <span className="shrink-0 rounded bg-indigo-600 px-1.5 py-0.2 text-[9px] font-black text-white">
                                        🤝 队友
                                      </span>
                                    )}
                                    {oppTeamMeta && (
                                      <span
                                        className="inline-flex shrink-0 items-center gap-0.5 rounded border px-1 py-0.2 text-[9px] font-black"
                                        style={{
                                          backgroundColor: oppTeamMeta.badgeBg,
                                          borderColor: oppTeamMeta.borderTint,
                                          color: oppTeamMeta.textColor,
                                        }}
                                      >
                                        {oppTeamMeta.emoji}
                                        {oppTeamMeta.shortName}
                                      </span>
                                    )}
                                    {opp.bankrupt ? (
                                      <span className="shrink-0 rounded bg-slate-200 px-1 text-[9px] font-bold text-slate-600">
                                        破产
                                      </span>
                                    ) : opp.jailTurnsLeft > 0 ? (
                                      <span className="shrink-0 rounded bg-amber-100 px-1 text-[9px] font-bold text-amber-800">
                                        ⛓️狱中{opp.jailTurnsLeft}
                                      </span>
                                    ) : null}
                                  </div>
                                  {oppCombat ? (
                                    <div className="mt-0.5 flex items-center gap-1 text-[10px] font-bold text-slate-600">
                                      <AnimalAvatar
                                        animalId={oppCombat.def.id}
                                        className="h-4 w-4 shrink-0"
                                        emojiClassName="text-xs"
                                      />
                                      <span className="truncate text-slate-800">{oppCombat.def.name}</span>
                                      <span className="shrink-0 text-rose-600">攻 {oppCombat.totalPower}</span>
                                      {oppCombat.weather.climbDefendBonus > 0 && (
                                        <span
                                          title="暗夜狩猎季【会爬树】迎战+100已计入"
                                          className="shrink-0 text-[9px] text-violet-700"
                                        >
                                          🌙+{oppCombat.weather.climbDefendBonus}
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="mt-0.5 text-[10px] font-semibold text-slate-400">
                                      {opp.bankrupt ? '已退场' : '未骑行动物'}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {isMate ? (
                                !opp.bankrupt && opp.jailTurnsLeft === 0 ? (
                                  mateSynergy && mateSynergy.synergyBonus > 0 ? (
                                    <span
                                      title={mateSynergy.synergyLabels.join(' / ')}
                                      className="shrink-0 whitespace-nowrap rounded-full bg-indigo-600 px-2 py-0.5 text-[9.5px] font-black text-white"
                                    >
                                      ✨ 协同+{mateSynergy.synergyBonus}
                                    </span>
                                  ) : (
                                    <span className="shrink-0 whitespace-nowrap rounded-full bg-indigo-100 px-2 py-0.5 text-[9.5px] font-black text-indigo-700">
                                      {oppCombat ? '🤝 同队搭档' : '待配坐骑'}
                                    </span>
                                  )
                                ) : null
                              ) : (
                                matchup && (
                                  <span
                                    className={`shrink-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-black ${matchup.cls}`}
                                  >
                                    {matchup.label}
                                  </span>
                                )
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* 我的动物选择列表（点选预览，底部确认） */}
                  <div className="flex flex-col md:min-h-0 md:flex-1">
                    <div className="flex shrink-0 flex-col gap-0.5 text-[11px] font-black text-slate-700 sm:flex-row sm:items-center sm:justify-between">
                      <span className="whitespace-nowrap">
                        🐎 选择我的出战坐骑（{pending.animals.length} 只可选）
                      </span>
                      {activeMountedOpponents.length > 0 && (
                        <span className="text-[10px] font-bold text-slate-500">
                          显示攻方实战战力与可胜在场对手数
                        </span>
                      )}
                    </div>
                    <div
                      className={`mt-2 grid grid-cols-1 gap-2 p-0.5 sm:grid-cols-2 ${
                        blackIntelCollapsed ? 'md:grid-cols-3' : 'md:grid-cols-2'
                      } md:min-h-0 md:flex-1 md:content-start md:overflow-y-auto md:overscroll-contain md:pr-1`}
                    >
                      {pending.animals.map((a) => {
                        const isRiding = a.instanceId === pending.currentRidingId;
                        const isSelected = a.instanceId === selectedBlackRidingId;
                        const selfCombat = calcMountCombatPower(
                          a,
                          currentPlayer,
                          'attacker',
                          activeWeatherId,
                          game.config
                        );
                        const beatCount = activeMountedOpponents.filter(
                          (oppPow) => selfCombat.totalPower > oppPow
                        ).length;
                        const mateSynergyEval = teammateRiding
                          ? evaluateTeamDuelSide(selfCombat.def.id, teammateRiding.animalId, [])
                          : null;
                        const specialAtkDelta = selfCombat.tempBoost + selfCombat.weather.totalBonus;
                        const hasSpecialAtkDelta = specialAtkDelta !== 0;

                        return (
                          <button
                            key={a.instanceId}
                            type="button"
                            onClick={() => setSelectedBlackRidingId(a.instanceId)}
                            className={`w-full cursor-pointer rounded-2xl border-2 p-1.5 text-left transition ${
                              isSelected
                                ? 'border-slate-900 bg-amber-50/95 shadow-md ring-2 ring-amber-400/50'
                                : isRiding
                                  ? 'border-amber-300/80 bg-white/85 hover:border-slate-400 hover:bg-white'
                                  : 'border-slate-200/80 bg-white/75 hover:border-slate-400 hover:bg-white'
                            }`}
                          >
                            <div className="mb-1 flex items-center justify-between gap-1 px-1 text-[10px] font-extrabold">
                              <div className="flex flex-wrap items-center gap-1">
                                <span className="text-rose-600">
                                  ⚔️ 攻 {selfCombat.totalPower}
                                </span>
                                {hasSpecialAtkDelta && (
                                  <span
                                    className={`rounded px-1 text-[9px] ${
                                      specialAtkDelta > 0
                                        ? 'bg-violet-100 text-violet-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {specialAtkDelta > 0
                                      ? `含加成+${specialAtkDelta}`
                                      : `缺水${specialAtkDelta}`}
                                  </span>
                                )}
                                {activeMountedOpponents.length > 0 && (
                                  <span
                                    className={`rounded-full px-1.5 py-0.5 ${
                                      beatCount === activeMountedOpponents.length
                                        ? 'bg-emerald-100 text-emerald-700'
                                        : beatCount > 0
                                          ? 'bg-amber-100 text-amber-800'
                                          : 'bg-slate-200 text-slate-600'
                                    }`}
                                  >
                                    可压制 {beatCount}/{activeMountedOpponents.length}
                                  </span>
                                )}
                                {mateSynergyEval && mateSynergyEval.synergyBonus > 0 && (
                                  <span
                                    title={mateSynergyEval.synergyLabels.join(' / ')}
                                    className="rounded-full bg-indigo-100 px-1.5 py-0.5 text-[9.5px] font-black text-indigo-700"
                                  >
                                    ✨ 协同+{mateSynergyEval.synergyBonus}
                                  </span>
                                )}
                              </div>
                              {isSelected && (
                                <span className="shrink-0 rounded-full bg-slate-900 px-1.5 py-0.5 text-[9px] font-black text-white">
                                  ✓ 已选中
                                </span>
                              )}
                            </div>
                            <AnimalCard
                              animalId={a.animalId}
                              bonusAttack={a.bonusAttack}
                              tempAttackBoost={selfCombat.tempBoost}
                              weatherAttackExtra={selfCombat.weather.totalBonus}
                              weatherAttackDefendExtra={
                                activeWeatherId
                                  ? getWeatherDuelBonusBreakdown(
                                      selfCombat.def.tags,
                                      'defender',
                                      activeWeatherId
                                    ).climbDefendBonus
                                  : 0
                              }
                              weatherLabel={
                                activeWeatherId
                                  ? `${ECO_WEATHER_META[activeWeatherId].emoji}${ECO_WEATHER_META[activeWeatherId].shortTag}`
                                  : undefined
                              }
                              isRiding={isRiding}
                              compact
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* 底部固定操作栏：始终位于滚动区域之外，确保任何尺寸下无需滚动即可点击 */}
              <div className="shrink-0 border-t border-amber-200/80 bg-[#F5EFE1] px-3.5 py-2.5 sm:px-5 sm:py-3">
                <div className="flex items-stretch gap-2 sm:gap-3">
                  <button
                    type="button"
                    disabled={!selectedAnimal}
                    onClick={() => {
                      if (!selectedAnimal) return;
                      soundService.playStar();
                      send({
                        type: 'STAR_BLACK_CHOOSE',
                        animalInstanceId: isKeepingCurrent ? null : selectedAnimal.instanceId,
                      });
                    }}
                    className="min-w-0 flex-1 rounded-xl bg-gradient-to-r from-slate-800 to-slate-950 px-3 py-2.5 text-xs leading-snug font-black text-white shadow-lg transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:bg-none disabled:text-slate-500 disabled:shadow-none sm:flex-[1.6] sm:rounded-2xl sm:px-4 sm:py-3 sm:text-sm"
                  >
                    {selectedAnimal && selectedCombat
                      ? isKeepingCurrent
                        ? `👌 维持骑行【${selectedCombat.def.name}】（攻 ${selectedCombat.totalPower}）`
                        : `🐎 确认改骑【${selectedCombat.def.name}】（攻 ${selectedCombat.totalPower}）`
                      : '请先点选上方 1 只动物'}
                  </button>
                  <button
                    type="button"
                    onClick={() => send({ type: 'STAR_BLACK_CHOOSE', animalInstanceId: null })}
                    className="shrink-0 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 active:scale-[0.99] sm:flex-1 sm:rounded-2xl sm:px-4 sm:py-3 sm:text-sm"
                  >
                    保持原样跳过
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* 7. 抽奖卡展示（全员可见：自己可互动抽奖，其余真人或 AI 抽奖实时同步转盘并标注身份） */}
        {(pending.type === 'CHANCE_DRAW' || (pending.type === 'CHANCE_DISPLAY' && drawSpinning)) && (
          <div className="relative overflow-hidden p-4 text-center sm:p-6">
            <div className="mb-2 flex flex-nowrap items-center justify-center gap-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-1 text-xs font-black whitespace-nowrap text-white shadow">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>{pending.type === 'CHANCE_DRAW' ? pending.tileName : '转盘开奖定格中'}</span>
              </div>
              {game.config.chanceCardMode && game.config.chanceCardMode !== 'classic' && (
                <span
                  className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] font-black whitespace-nowrap shadow-2xs ${
                    game.config.chanceCardMode === 'hardcore'
                      ? 'bg-rose-600 text-white'
                      : game.config.chanceCardMode === 'chaos'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-emerald-600 text-white'
                  }`}
                >
                  {CHANCE_MODE_LABELS[game.config.chanceCardMode].badge}
                </span>
              )}
            </div>
            <h3 className="text-xl font-black text-slate-900 sm:text-2xl">
              {lockedSlotIdx !== null && wheelSlots[lockedSlotIdx]
                ? `🎉 抽中【${wheelSlots[lockedSlotIdx].label}】！`
                : drawSpinning
                  ? '✨ 幸运转盘飞速转动中...'
                  : '🎰 幸运大抽奖（全随机奇遇互动）'}
            </h3>
            <p className="mt-1 text-xs font-semibold text-slate-500">
              {lockedSlotIdx !== null
                ? '正在拆开神秘卡面...'
                : drawSpinning
                  ? '祈祷好运降临（或让对手替你买单）！'
                  : enableStrategyCards
                    ? '涵盖现金红包、策略手卡、互换位置、生态奇遇、生肖斗兽等全部事件，点击抽奖！'
                    : '涵盖现金红包、互换位置、每人送收钱、生态奇遇等全部事件，点击中央或任意格抽奖！'}
            </p>

            {/* 5x6(18格) / 5x7(20格含策略手卡) 精细大类幸运抽奖大转盘 */}
            {(() => {
              const wheelCols = 5;
              const wheelRows = enableStrategyCards ? 7 : 6;
              return (
                <div
                  className={`mt-3 grid grid-cols-5 ${
                    enableStrategyCards ? 'grid-rows-7' : 'grid-rows-6'
                  } gap-1 rounded-3xl border-2 border-amber-300 bg-gradient-to-br from-amber-100/90 via-violet-100/80 to-rose-100/80 p-2 shadow-inner sm:gap-1.5 sm:p-2.5`}
                >
                  {wheelSlots.map((item, slotIdx) => {
                    const isWinner = lockedSlotIdx === slotIdx;
                    const isLit = drawSpinning && activeSlotIdx === slotIdx;
                    const coord = getPerimeterGridCoord(slotIdx, wheelCols, wheelRows);
                    return (
                      <button
                        key={item.label}
                        type="button"
                        disabled={drawSpinning || !canControlCurrent}
                        style={coord}
                        onClick={() => triggerInteractiveChanceDraw(slotIdx)}
                        className={`flex min-h-[42px] flex-col items-center justify-center rounded-xl border-2 bg-gradient-to-br px-0.5 py-1 transition-all duration-75 sm:min-h-[48px] sm:rounded-2xl sm:px-1 ${
                          item.tone
                        } ${
                          isWinner
                            ? 'z-20 scale-110 ring-4 ring-yellow-300 brightness-110 shadow-2xl animate-pulse'
                            : isLit
                              ? 'z-10 scale-105 ring-4 ring-amber-300 brightness-110 shadow-xl'
                              : drawSpinning
                                ? 'opacity-65'
                                : canControlCurrent
                                  ? 'cursor-pointer shadow hover:scale-[1.04]'
                                  : 'cursor-default opacity-90 shadow'
                        }`}
                      >
                        <span className="text-base leading-none sm:text-xl">{item.icon}</span>
                        <span className="mt-0.5 whitespace-nowrap text-[9.5px] font-black leading-tight sm:text-[11px]">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}

                  {/* 中央 3x4 / 3x5 点击抽奖核心按钮（他人/AI 抽奖时自动切换只读等待态） */}
                  <button
                    type="button"
                    disabled={drawSpinning || !canControlCurrent}
                    onClick={() => triggerInteractiveChanceDraw(0)}
                    className={`col-start-2 col-span-3 row-start-2 ${
                      enableStrategyCards ? 'row-span-5' : 'row-span-4'
                    } flex flex-col items-center justify-center rounded-2xl border-2 px-2 py-2 text-white shadow-xl transition-all ${
                      drawSpinning
                        ? 'cursor-wait border-amber-200 bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 scale-95'
                        : canControlCurrent
                          ? 'animate-pulse-ring cursor-pointer border-yellow-200 bg-gradient-to-br from-violet-600 via-fuchsia-600 to-amber-500 hover:scale-[1.02] active:scale-95'
                          : 'cursor-default border-slate-200 bg-gradient-to-br from-slate-600 via-indigo-600 to-violet-600 opacity-95'
                    }`}
                  >
                    <span className="text-3xl leading-none sm:text-4xl">
                      {lockedSlotIdx !== null && wheelSlots[lockedSlotIdx]
                        ? wheelSlots[lockedSlotIdx].icon
                        : drawSpinning
                          ? '🌀'
                          : isAIActor
                            ? '🤖'
                            : '🎰'}
                    </span>
                    <span className="mt-1.5 text-sm font-black tracking-wide sm:text-base">
                      {lockedSlotIdx !== null && wheelSlots[lockedSlotIdx]
                        ? wheelSlots[lockedSlotIdx].label
                        : drawSpinning
                          ? canControlCurrent
                            ? '高速开奖中...'
                            : `${currentPlayer.name} 开奖中...`
                          : canControlCurrent
                            ? '点击立即抽奖'
                            : isAIActor
                              ? 'AI 即将开启转盘...'
                              : `等待 ${currentPlayer.name} 抽奖`}
                    </span>
                    {!drawSpinning && (
                      <span className="mt-0.5 text-[10px] font-bold text-amber-100">
                        随机抽取 {activePoolCount} 张奇遇卡（{wheelSlots.length} 大类）
                      </span>
                    )}
                  </button>
                </div>
              );
            })()}

            {!drawSpinning && canControlCurrent && (
              <button
                onClick={() => triggerInteractiveChanceDraw(0)}
                className="mt-4 w-full rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-amber-500 py-3 text-sm font-black text-white shadow-lg transition hover:brightness-110 active:scale-98"
              >
                ✨ 点击启动转盘，揭晓你的本轮奇遇！
              </button>
            )}
            {!drawSpinning && !canControlCurrent && (
              <div className="mt-4 w-full rounded-2xl border border-slate-200 bg-white/90 py-2.5 text-xs font-extrabold text-slate-600 shadow-2xs">
                {isAIActor
                  ? `🤖 正在观看 ${currentPlayer.name} 抽奖（AI 快捷节奏）...`
                  : `⏳ 等待真实玩家【${currentPlayer.name}】启动抽奖转盘...`}
              </div>
            )}
          </div>
        )}

        {pending.type === 'CHANCE_DISPLAY' && !drawSpinning && (() => {
          const matchedWheelSlot = wheelSlots[resolveWheelSlotByCard(pending.card, wheelSlots)];
          const isStrategyChance = pending.card.effect.kind === 'gain_strategy_card';
          return (
          <div className={`relative overflow-hidden p-6 text-center ${revealBurst ? 'animate-chance-reveal' : ''}`}>
            {revealBurst && (
              <div className="animate-chance-burst pointer-events-none absolute inset-4 rounded-3xl border-4 border-amber-400/70 bg-gradient-to-tr from-amber-300/25 via-transparent to-fuchsia-300/25" />
            )}
            <div className="mb-3 flex flex-wrap items-center justify-center gap-1.5">
                <div
                  className={`inline-flex rounded-full px-3 py-0.5 text-xs font-extrabold ${
                    isStrategyChance
                      ? 'bg-violet-100 text-violet-800'
                      : pending.card.category === 'reward'
                        ? 'bg-emerald-100 text-emerald-800'
                        : pending.card.category === 'penalty'
                          ? 'bg-rose-100 text-rose-800'
                          : pending.card.category === 'collect'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-violet-100 text-violet-800'
                  }`}
                >
                  {isStrategyChance
                    ? '🃏 策略手牌卡'
                    : pending.card.category === 'reward'
                      ? '🎁 幸运大奖卡'
                      : pending.card.category === 'penalty'
                        ? '⚡ 突发事件卡'
                        : pending.card.category === 'collect'
                          ? '🀄 极稀有集字卡'
                          : '🤝 全场互动卡'}
                </div>
                {matchedWheelSlot && (
                  <div
                    className={`inline-flex items-center gap-1 rounded-full border bg-gradient-to-br px-3 py-0.5 text-xs font-black shadow-2xs ${matchedWheelSlot.tone}`}
                  >
                    <span>{matchedWheelSlot.icon}</span>
                    <span>{matchedWheelSlot.label}</span>
                  </div>
                )}
            </div>

            <h3 className="text-2xl font-black text-slate-900">{pending.card.title}</h3>
            {pending.card.effect.kind === 'gain_strategy_card' ? (() => {
              const stratMeta = STRATEGY_CARD_META[pending.card.effect.cardKind];
              return (
                <div className="mt-2.5 rounded-2xl border border-violet-200 bg-white p-4 shadow-inner">
                  <div className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-black text-violet-800">
                    <span>✨ 策略效果</span>
                    <span>·</span>
                    <span>{stratMeta.tierLabel}</span>
                  </div>
                  <p className="text-[15px] leading-relaxed font-black text-violet-950">
                    {stratMeta.description}
                  </p>
                  <p className="mt-2.5 border-t border-slate-100 pt-2 text-[11px] font-medium text-slate-500">
                    加入策略手牌栏，轮到你投骰前可随时使用（上限 3 张，满槽时可自选替换或放弃）
                  </p>
                </div>
              );
            })() : (
              <p className="mt-2 rounded-2xl bg-white p-4 text-sm font-bold leading-relaxed text-slate-800 shadow-inner">
                {pending.card.description}
              </p>
            )}

            {/* 若为集字卡，展示两组集字当前进度 */}
            {pending.card.category === 'collect' && (
              <div className="mt-3 space-y-2 rounded-2xl bg-amber-50 p-3 text-left">
                {WORD_SETS.map((ws) => {
                  const owned = currentPlayer.wordProgress[ws.id] ?? [];
                  return (
                    <div key={ws.id} className="flex items-center justify-between text-xs">
                      <span className="font-bold text-amber-900">
                        {ws.name} (奖{ws.reward})：
                      </span>
                      <div className="flex gap-1">
                        {ws.chars.map((ch) => {
                          const has = owned.includes(ch) || Boolean(pending.completedSetName?.includes(ws.name));
                          return (
                            <span
                              key={ch}
                              className={`flex h-6 w-6 items-center justify-center rounded-md font-black ${
                                has
                                  ? 'bg-amber-500 text-white shadow-sm'
                                  : 'bg-white text-slate-300 ring-1 ring-amber-200'
                              }`}
                            >
                              {ch}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 若为条件奖惩/按兽计费卡，展示命中的具体动物头像与名称 */}
            {pending.matchedAnimalsInfo && (
              <div
                className={`mt-3 rounded-2xl p-3 text-left ring-1 ${
                  pending.matchedAnimalsInfo.tone === 'good'
                    ? 'bg-emerald-50/90 text-emerald-900 ring-emerald-200'
                    : pending.matchedAnimalsInfo.tone === 'bad'
                      ? 'bg-rose-50/90 text-rose-900 ring-rose-200'
                      : 'bg-amber-50/90 text-amber-900 ring-amber-200'
                }`}
              >
                <div className="text-xs font-extrabold">{pending.matchedAnimalsInfo.label}</div>
                {pending.matchedAnimalsInfo.animalIds.length > 0 ? (
                  <div className="mt-2 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto pr-1">
                    {pending.matchedAnimalsInfo.animalIds.map((animalId, idx) => {
                      const def = getAnimalDef(animalId);
                      const ridingAnimalId = currentPlayer.animals.find(
                        (a) => a.instanceId === currentPlayer.ridingAnimalId,
                      )?.animalId;
                      const isRiding = ridingAnimalId === animalId;
                      return (
                        <span
                          key={`${animalId}-${idx}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-white/95 py-0.5 pl-1 pr-2.5 text-xs font-bold text-slate-800 shadow-xs ring-1 ring-black/5"
                        >
                          <AnimalAvatar
                            animalId={animalId}
                            className="h-5 w-5 shrink-0 rounded-full bg-slate-100"
                            emojiClassName="text-xs"
                          />
                          <span>{def?.name ?? animalId}</span>
                          {isRiding && (
                            <span className="rounded bg-amber-100 px-1 py-0.2 text-[10px] font-extrabold text-amber-700">
                              🐎 骑行
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-1 text-xs font-medium opacity-75">当前名下暂无符合条件的动物</div>
                )}
              </div>
            )}

            <div
              className={`mt-4 rounded-2xl p-3 text-sm font-extrabold ${
                pending.cashDelta > 0
                  ? 'bg-emerald-50 text-emerald-700 ring-2 ring-emerald-200'
                  : pending.cashDelta < 0
                    ? 'bg-rose-50 text-rose-700 ring-2 ring-rose-200'
                    : 'bg-slate-100 text-slate-700'
              }`}
            >
              {pending.outcomeText}
            </div>

            {!canControlCurrent ? (
              <div className="mt-5 w-full rounded-2xl border border-violet-200 bg-violet-50/90 py-3 text-xs font-extrabold text-violet-900">
                {isAIActor
                  ? `🤖 ${currentPlayer.name} 正在查看奇遇卡效果并即将继续...`
                  : `⏳ 等待真实玩家【${currentPlayer.name}】确认奇遇结果...`}
              </div>
            ) : pending.pendingStrategyCard ? (() => {
              const newMeta = STRATEGY_CARD_META[pending.pendingStrategyCard];
              const existingHand = currentPlayer.strategyCards ?? [];
              const selectedOldKind =
                replaceStrategyIdx !== null ? existingHand[replaceStrategyIdx] : undefined;
              const selectedOldMeta = selectedOldKind ? STRATEGY_CARD_META[selectedOldKind] : null;
              return (
                <div className="mt-3.5 space-y-2.5 text-left">
                  <div className="flex items-center justify-between text-xs font-extrabold text-violet-900">
                    <span>🎴 点击下方 1 张已有手牌进行替换：</span>
                    <span className="text-[11px] font-bold text-slate-500">
                      {selectedOldMeta ? `已选替换【${selectedOldMeta.name}】` : '未选择旧手牌'}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {existingHand.map((oldKind, idx) => {
                      const oldMeta = STRATEGY_CARD_META[oldKind];
                      const isPicked = replaceStrategyIdx === idx;
                      return (
                        <button
                          key={`${oldKind}-${idx}`}
                          type="button"
                          onClick={() => setReplaceStrategyIdx(isPicked ? null : idx)}
                          className={`flex w-full items-center justify-between gap-2 rounded-2xl border-2 px-3 py-2 text-left transition ${
                            isPicked
                              ? 'border-violet-600 bg-violet-50 ring-2 ring-violet-200'
                              : 'border-slate-200 bg-white hover:border-violet-300 hover:bg-violet-50/40'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-100/70 text-lg">
                              {oldMeta.emoji}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-xs font-black text-slate-900">
                                  {oldMeta.name}
                                </span>
                                <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.2 text-[10px] font-bold text-slate-600">
                                  {oldMeta.tierLabel}
                                </span>
                              </div>
                              <div className="truncate text-[11px] font-medium text-slate-500">
                                {oldMeta.shortHint}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${
                              isPicked
                                ? 'bg-violet-600 text-white'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {isPicked ? '将替换' : '选择'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={replaceStrategyIdx === null}
                      onClick={() => {
                        setRevealBurst(false);
                        send({ type: 'CHANCE_CONFIRM', replaceStrategyIndex: replaceStrategyIdx });
                      }}
                      className="w-full rounded-2xl bg-violet-600 py-3 text-sm font-extrabold text-white shadow transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                    >
                      {selectedOldMeta
                        ? `🔄 用【${newMeta.name}】替换【${selectedOldMeta.name}】`
                        : '请先点击上方 1 张旧手牌以替换'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRevealBurst(false);
                        send({ type: 'CHANCE_CONFIRM', replaceStrategyIndex: null });
                      }}
                      className="w-full rounded-2xl border border-slate-300 bg-white py-2.5 text-xs font-extrabold text-slate-600 transition hover:bg-slate-50"
                    >
                      放弃这张新卡（保留原手牌）
                    </button>
                  </div>
                </div>
              );
            })() : (
              <button
                onClick={() => {
                  setRevealBurst(false);
                  send({ type: 'CHANCE_CONFIRM' });
                }}
                className="mt-5 w-full rounded-2xl bg-violet-600 py-3 text-sm font-extrabold text-white shadow hover:bg-violet-700"
              >
                确认并继续
              </button>
            )}
          </div>
          );
        })()}

        {/* 7.5 强互动奇遇卡：主动点名狙击对手 */}
        {pending.type === 'CHANCE_TARGET_SELECT' && (() => {
          const myMount =
            pending.targetKind === 'swap_riding'
              ? currentPlayer.ridingAnimalId
                ? currentPlayer.animals.find((a) => a.instanceId === currentPlayer.ridingAnimalId)
                : currentPlayer.animals[0]
              : undefined;
          const myMountDef = myMount ? getAnimalDef(myMount.animalId) : null;

          return (
          <div className="p-4 sm:p-6">
            <div className="flex items-center gap-2 text-rose-600">
              <Swords className="h-6 w-6" />
              <h3 className="text-xl font-black">🎯 {pending.cardTitle}</h3>
            </div>
            <p className="mt-1 text-xs font-semibold text-slate-600">
              {pending.targetKind === 'swap_riding'
                ? '挑选一名拥有坐骑的对手，强行把你的骑行动物（含领地）与对方互换！'
                : pending.targetKind === 'send_loop'
                  ? '挑选一名场上对手，立即将他流放进【南境魔鬼转盘】内兜圈！'
                  : pending.targetKind === 'debuff_riding'
                    ? `挑选一名拥有坐骑的对手，使其当前骑行动物攻击力永久降低 ${pending.amount ?? 200}（保底 100）！`
                    : pending.targetKind === 'fate_bond'
                      ? '挑选一名对手签订 1 轮【福祸相依契约】：期间奇遇/宝箱/过路费盈亏一人一半（不够扣可一起破产），入魔鬼转盘更会拽着对方一起转！'
                      : `挑选一名场上对手，向其强行征收 ${pending.amount ?? 350} 金币赏金！`}
            </p>
            {myMount && myMountDef && (
              <div className="mt-2.5 flex items-center gap-2.5 rounded-2xl border border-fuchsia-200 bg-fuchsia-50/80 px-3 py-2 text-xs font-bold text-fuchsia-950">
                <AnimalAvatar
                  animalId={myMountDef.id}
                  className="h-8 w-8 shrink-0"
                  emojiClassName="text-xl"
                />
                <div className="min-w-0">
                  <div>
                    我方将被换出的坐骑：<span className="font-black">{myMountDef.name}</span>
                  </div>
                  <div className="text-[11px] font-semibold text-fuchsia-800">
                    攻 {myMountDef.attack + myMount.bonusAttack} · 防 {myMountDef.defense}
                  </div>
                </div>
              </div>
            )}
            <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto">
              {pending.candidates.map((c) => (
                <button
                  key={c.playerId}
                  onClick={() =>
                    send({ type: 'CHANCE_CHOOSE_TARGET', targetPlayerId: c.playerId })
                  }
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-amber-200 bg-white p-3 text-left transition hover:border-rose-400 hover:bg-rose-50/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-amber-50"
                      style={{ borderColor: c.color }}
                    >
                      <PlayerAvatar
                        avatarEmoji={c.avatarEmoji}
                        avatarImage={c.avatarImage}
                        alt={c.playerName}
                        className="h-full w-full"
                        emojiClassName="text-xl"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-black text-slate-900">
                        <PlayerNameTag
                          playerId={c.playerId}
                          playerName={c.playerName}
                          mySlotId={mySlotId}
                        />
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-500">
                        <span>现金 {c.cash} · 持有 {c.animalCount} 只动物</span>
                        {c.ridingAnimalName && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-1.5 py-0.5 font-bold text-rose-700">
                            {c.ridingAnimalId && (
                              <AnimalAvatar
                                animalId={c.ridingAnimalId}
                                className="h-4 w-4 shrink-0"
                                emojiClassName="text-xs"
                              />
                            )}
                            <span>
                              坐骑：{c.ridingAnimalName} ({c.ridingPower})
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-xl bg-rose-600 px-2.5 py-1.5 text-[11px] font-extrabold text-white shadow-xs sm:px-3 sm:text-xs">
                    {pending.targetKind === 'swap_riding'
                      ? '互换！'
                      : pending.targetKind === 'send_loop'
                        ? '送入转盘'
                        : pending.targetKind === 'debuff_riding'
                          ? '削弱坐骑'
                          : pending.targetKind === 'fate_bond'
                            ? '绑定契约'
                            : '点名收税'}
                  </span>
                </button>
              ))}
            </div>
          </div>
          );
        })()}

        {/* 8. 抵债变卖资产（多选勾选 + 15步身后踩中概率评估 + 凑齐欠款才可点绿色确认） */}
        {pending.type === 'DEBT_SETTLE' && (() => {
          const adviceList = evaluateDebtSellOptions(game, currentPlayer);
          const selectedSet = new Set(selectedDebtAnimalIds);
          const selectedRefund = adviceList.reduce(
            (sum, item) => (selectedSet.has(item.instanceId) ? sum + item.sellRefund : sum),
            0
          );
          const maxSellRefund = adviceList.reduce((sum, item) => sum + item.sellRefund, 0);
          const projectedCash = currentPlayer.cash + selectedRefund;
          const shortfall = Math.max(0, pending.amountOwed - projectedCash);
          const remainingAfterPay = Math.max(0, projectedCash - pending.amountOwed);
          const canConfirmSettle =
            selectedDebtAnimalIds.length > 0 && projectedCash >= pending.amountOwed;
          const canEverAfford = currentPlayer.cash + maxSellRefund >= pending.amountOwed;

          const toggleSelectAnimal = (instanceId: string) => {
            setSelectedDebtAnimalIds((prev) =>
              prev.includes(instanceId)
                ? prev.filter((id) => id !== instanceId)
                : [...prev, instanceId]
            );
          };

          const handleAutoPickRecommended = () => {
            const picked: string[] = [];
            let acc = currentPlayer.cash;
            for (const item of adviceList) {
              if (acc >= pending.amountOwed) break;
              picked.push(item.instanceId);
              acc += item.sellRefund;
            }
            setSelectedDebtAnimalIds(picked);
          };

          return (
          <div className="p-4 sm:p-6">
            <div className="flex items-center gap-2 text-rose-600">
              <Skull className="h-6 w-6" />
              <h3 className="text-xl font-black">现金不足 · 变卖动物抵债</h3>
            </div>
            <p className="mt-1 text-xs font-semibold text-slate-600">{pending.reason}</p>

            {/* 资金与已选汇总看板 */}
            <div className="mt-3 space-y-1.5 rounded-2xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-bold">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-700">当前现金：{currentPlayer.cash}</span>
                <span className="text-rose-700">
                  需偿还：<b className="text-sm">{pending.amountOwed}</b>（总缺口{' '}
                  {Math.max(0, pending.amountOwed - currentPlayer.cash)}）
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rose-200/70 pt-1.5">
                <span className="text-emerald-800">
                  已选 {selectedDebtAnimalIds.length} 只 · 预计变卖{' '}
                  <b className="text-emerald-700">+{selectedRefund}</b>
                </span>
                {canConfirmSettle ? (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-black text-emerald-800">
                    ✅ 已凑够还债（剩 {remainingAfterPay} 金币）
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-black text-amber-800">
                    还差 {shortfall} 金币
                  </span>
                )}
              </div>
            </div>

            {!canEverAfford && currentPlayer.animals.length > 0 && (
              <div className="mt-2.5 rounded-xl border border-rose-300 bg-rose-100/80 px-3 py-2 text-[11px] font-extrabold text-rose-800">
                {adviceList.length === 0 && currentPlayer.animals.some((a) => a.isBossCore)
                  ? '👑 本命兽王受霸体契约保护不可变卖；当前无其他可卖动物，现金不足将触发破产清盘！'
                  : `⚠️ 即使全部动物一起变卖（共可凑 ${currentPlayer.cash + maxSellRefund} 金币）仍不足偿还 ${pending.amountOwed}，只能点击下方宣布破产淘汰。`}
              </div>
            )}

            {/* 快捷筛选栏 */}
            {adviceList.length > 0 && (
              <div className="mt-3 flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-slate-500">
                  已按「15步内被踩概率与保留价值」由低到高排序：
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  {canEverAfford && (
                    <button
                      type="button"
                      onClick={handleAutoPickRecommended}
                      className="rounded-lg bg-emerald-100 px-2 py-1 font-extrabold text-emerald-800 transition hover:bg-emerald-200"
                    >
                      ✨ 按推荐选够
                    </button>
                  )}
                  {selectedDebtAnimalIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedDebtAnimalIds([])}
                      className="rounded-lg bg-slate-100 px-2 py-1 font-bold text-slate-600 transition hover:bg-slate-200"
                    >
                      清空
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="mt-2.5 max-h-64 space-y-2 overflow-y-auto pr-0.5">
              {adviceList.map((item) => {
                const isSelected = selectedSet.has(item.instanceId);
                const def = getAnimalDef(item.animalId);
                const tierCls =
                  item.tier === 'avoid_sell'
                    ? 'bg-rose-100 text-rose-800 border-rose-200'
                    : item.tier === 'neutral'
                      ? 'bg-amber-100 text-amber-800 border-amber-200'
                      : 'bg-emerald-100 text-emerald-800 border-emerald-200';
                const probTone =
                  item.hitProbabilityPct >= 30
                    ? 'text-rose-700'
                    : item.hitProbabilityPct >= 12
                      ? 'text-amber-700'
                      : 'text-emerald-700';

                return (
                  <button
                    key={item.instanceId}
                    type="button"
                    onClick={() => toggleSelectAnimal(item.instanceId)}
                    className={`flex w-full items-center justify-between gap-2.5 rounded-2xl border-2 p-2.5 text-left transition ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/75 ring-2 ring-emerald-200 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-amber-300 hover:bg-amber-50/30'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 text-xs font-black transition ${
                          isSelected
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white text-transparent'
                        }`}
                      >
                        ✓
                      </span>
                      <AnimalAvatar
                        animalId={item.animalId}
                        className="h-9 w-9 shrink-0"
                        emojiClassName="text-2xl"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="text-sm font-extrabold text-slate-900">{item.name}</span>
                          {item.isRiding && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                              🐎 骑行中
                            </span>
                          )}
                          <span
                            className={`rounded-full border px-1.5 py-0.2 text-[10px] font-black ${tierCls}`}
                          >
                            {item.tierLabel}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold">
                          <span className={probTone}>
                            {item.threatCount > 0 && item.nearestThreatSteps !== null
                              ? `🎯 15步内踩中率 ${item.hitProbabilityPct}%（身后${item.threatCount}人·最近${item.nearestThreatSteps}步）`
                              : '🕊️ 15步内踩中率 0%（身后无人）'}
                          </span>
                          <span className="text-sky-700">· 过路费 {item.effectiveToll}</span>
                          {item.expectedTollGain > 0 && (
                            <span className="text-indigo-700">· 期望收益 +{item.expectedTollGain}</span>
                          )}
                        </div>
                        {(item.breaksSynergy || item.weatherBoosted) && (
                          <div className="mt-0.5 flex flex-wrap gap-1.5 text-[10px] font-extrabold">
                            {item.breaksSynergy && (
                              <span className="text-rose-600">⚠️ 卖出将拆断同生态套装！</span>
                            )}
                            {item.weatherBoosted && (
                              <span className="text-sky-600">🌤️ 当前享受生态天气路费加成</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div
                        className={`rounded-xl px-2.5 py-1 text-xs font-extrabold ${
                          isSelected
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        +{item.sellRefund}
                      </div>
                      <div className="mt-0.5 text-[10px] font-medium text-slate-400">
                        原价 {def.attack}
                      </div>
                    </div>
                  </button>
                );
              })}
              {currentPlayer.animals.length === 0 && (
                <div className="rounded-2xl bg-slate-100 p-4 text-center text-xs text-slate-500">
                  名下已无任何动物可卖，请点击下方宣布破产淘汰。
                </div>
              )}
            </div>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                disabled={!canConfirmSettle}
                onClick={() => {
                  soundService.playCoin();
                  send({ type: 'DEBT_SELL_ANIMALS', animalInstanceIds: selectedDebtAnimalIds });
                }}
                className="w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 py-3 text-sm font-black text-white shadow-md transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:bg-none disabled:text-slate-400 disabled:shadow-none"
              >
                {canConfirmSettle
                  ? `✅ 确认变卖所选 ${selectedDebtAnimalIds.length} 只（+${selectedRefund}）并还债`
                  : selectedDebtAnimalIds.length === 0
                    ? `请先勾选要变卖的动物（还差 ${shortfall} 金币）`
                    : `金额不足还差 ${shortfall} 金币（需凑够 ${pending.amountOwed}）`}
              </button>

              <button
                type="button"
                onClick={() => send({ type: 'DEBT_DECLARE_BANKRUPT' })}
                className="w-full rounded-2xl border border-rose-300 bg-rose-50 py-2.5 text-xs font-extrabold text-rose-700 transition hover:bg-rose-100"
              >
                💀 无力偿还 · 宣布破产淘汰
              </button>
            </div>
          </div>
          );
        })()}

        {/* 固定组队 2v2：队友紧急输血救急询问弹窗 */}
        {pending?.type === 'TEAM_EMERGENCY_AID' && (() => {
          const halfMax = pending.maxAidAmount;
          const quarterAid = Math.min(pending.shortfall, Math.floor(halfMax * 0.5));
          return (
            <div className="max-h-[88dvh] overflow-y-auto p-4 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-rose-300 bg-rose-50 shadow-xs">
                  <PlayerAvatar
                    avatarEmoji={pending.debtorEmoji}
                    avatarImage={pending.debtorAvatarImage}
                    alt={pending.debtorName}
                    className="h-full w-full"
                    emojiClassName="text-2xl"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-black text-rose-700">
                    🆘 队友紧急输血救急
                  </div>
                  <h3 className="mt-1 text-base font-black text-slate-900 sm:text-lg">
                    队友 {pending.debtorName} 即将卖兽抵债！
                  </h3>
                </div>
              </div>

              <div className="mt-3 rounded-2xl border border-rose-200 bg-rose-50/80 p-3 text-xs font-semibold text-rose-900">
                <div>📄 欠款原因：{pending.reason}</div>
                <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] font-extrabold">
                  <span>需还：{pending.amountOwed}</span>
                  <span>· 队友现金：{pending.debtorCash}</span>
                  <span className="text-rose-600">· 缺口：{pending.shortfall} 金币</span>
                </div>
                <div className="mt-1 text-[11px] font-bold text-emerald-700">
                  💰 你当前现金 {pending.helperCash} 金币（本次最多可转出 50% 即 {halfMax} 金币）
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {pending.suggestedAidAmount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      soundService.playCoin();
                      send({ type: 'TEAM_EMERGENCY_AID_DECISION', amount: pending.suggestedAidAmount });
                    }}
                    className="w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-3 text-sm font-black text-white shadow-md transition hover:brightness-110 active:scale-[0.99]"
                  >
                    {pending.suggestedAidAmount >= pending.shortfall
                      ? `💸 补足缺口救队友（转出 ${pending.suggestedAidAmount} 金币）`
                      : `💸 倾力相助（转出上限 ${pending.suggestedAidAmount} 金币）`}
                  </button>
                )}

                {quarterAid > 0 && quarterAid < pending.suggestedAidAmount && (
                  <button
                    type="button"
                    onClick={() => {
                      soundService.playCoin();
                      send({ type: 'TEAM_EMERGENCY_AID_DECISION', amount: quarterAid });
                    }}
                    className="w-full rounded-2xl border-2 border-emerald-300 bg-emerald-50 py-2.5 text-xs font-black text-emerald-800 transition hover:bg-emerald-100"
                  >
                    🤝 部分援助（转出 {quarterAid} 金币）
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => send({ type: 'TEAM_EMERGENCY_AID_DECISION', amount: 0 })}
                  className="w-full rounded-2xl border border-slate-300 bg-white py-2.5 text-xs font-extrabold text-slate-600 transition hover:bg-slate-50"
                >
                  🙅 保留现金，暂不支援（队友自行变卖抵债）
                </button>
              </div>
            </div>
          );
        })()}

        {/* 固定组队 2v2：踩队友动物格触发「友军补给站」 */}
        {pending?.type === 'TEAM_ALLY_STATION' && (() => {
          const def = getAnimalDef(pending.animalId);
          return (
            <div className="max-h-[88dvh] overflow-y-auto p-4 sm:p-6">
              <div className="flex items-center gap-3">
                <AnimalAvatar
                  animalId={pending.animalId}
                  className="h-14 w-14 shrink-0 rounded-2xl border-2 border-emerald-300 bg-white p-1 shadow-xs"
                  emojiClassName="text-3xl"
                />
                <div className="min-w-0 flex-1">
                  <div className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-black text-emerald-800">
                    🏕️ 队友领地 · 友军补给站
                  </div>
                  <h3 className="mt-1 flex flex-wrap items-center gap-1.5 text-base font-black text-slate-900 sm:text-lg">
                    <span>踏入</span>
                    <InlinePlayerBadge
                      avatarEmoji={pending.ownerEmoji}
                      avatarImage={
                        pending.ownerAvatarImage ??
                        game.players.find((p) => p.id === pending.ownerId)?.avatarImage
                      }
                      name={pending.ownerName}
                      avatarClassName="h-5 w-5 border bg-white"
                      emojiClassName="text-xs"
                    />
                    <span>的【{def.name}】</span>
                  </h3>
                  <div className="mt-0.5 text-xs font-bold text-slate-500">
                    同队免缴过路费 · 该兽当前战力 {pending.animalPower}
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  disabled={!pending.canAffordTrain}
                  onClick={() => {
                    soundService.playCoin();
                    send({ type: 'TEAM_ALLY_STATION_DECISION', choice: 'train' });
                  }}
                  className="flex w-full items-center justify-between rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 px-4 py-3 text-left transition hover:border-amber-500 hover:brightness-98 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:bg-none disabled:opacity-60"
                >
                  <div>
                    <div className="text-sm font-black text-amber-900">
                      💪 联合特训（-{pending.trainCost} 金币）
                    </div>
                    <div className="text-[11px] font-semibold text-amber-700">
                      帮队友这只【{def.name}】永久 +{pending.trainAtkBonus} 攻击力
                    </div>
                  </div>
                  <span className="rounded-xl bg-amber-500 px-2.5 py-1 text-xs font-black text-white">
                    {pending.canAffordTrain ? `+${pending.trainAtkBonus}攻` : '现金不足'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!pending.canTransferMount}
                  onClick={() => {
                    soundService.playStar();
                    send({ type: 'TEAM_ALLY_STATION_DECISION', choice: 'transfer_mount' });
                  }}
                  className="flex w-full items-center justify-between rounded-2xl border-2 border-indigo-300 bg-indigo-50/80 px-4 py-3 text-left transition hover:border-indigo-500 hover:bg-indigo-100/70 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:opacity-60"
                >
                  <div>
                    <div className="text-sm font-black text-indigo-900">
                      🐎 队内借调坐骑（0 金币）
                    </div>
                    <div className="text-[11px] font-semibold text-indigo-700">
                      {pending.canTransferMount
                        ? `将队友这只闲置【${def.name}】直接调归你并设为坐骑！`
                        : '仅当你当前无坐骑、且队友拥有≥2只且非骑行主兽时可用'}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-xl bg-indigo-600 px-2.5 py-1 text-xs font-black text-white">
                    {pending.canTransferMount ? '立即借调' : '暂不可借'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundService.playCoin();
                    send({ type: 'TEAM_ALLY_STATION_DECISION', choice: 'supply' });
                  }}
                  className="flex w-full items-center justify-between rounded-2xl border-2 border-emerald-300 bg-emerald-50 px-4 py-3 text-left transition hover:border-emerald-500 hover:bg-emerald-100"
                >
                  <div>
                    <div className="text-sm font-black text-emerald-900">
                      🎒 友军补给（+{pending.supplyCashBonus} 金币）
                    </div>
                    <div className="text-[11px] font-semibold text-emerald-700">
                      在队友营地整备休整，免费领取军费补给
                    </div>
                  </div>
                  <span className="rounded-xl bg-emerald-600 px-2.5 py-1 text-xs font-black text-white">
                    +{pending.supplyCashBonus}金
                  </span>
                </button>
              </div>
            </div>
          );
        })()}

        {/* 固定组队 2v2：破产队友「幽灵军师」支援弹窗 */}
        {pending?.type === 'TEAM_GHOST_SUPPORT' && (
          <div className="max-h-[88dvh] overflow-y-auto p-4 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-purple-300 bg-purple-100 shadow-xs">
                <PlayerAvatar
                  avatarEmoji={pending.allyEmoji}
                  avatarImage={pending.allyAvatarImage}
                  alt={pending.allyName}
                  className="h-full w-full"
                  emojiClassName="text-2xl"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-black text-purple-800">
                  👻 幽灵军师 · 场外战术支援
                </div>
                <h3 className="mt-1 text-base font-black text-slate-900 sm:text-lg">
                  选择一项力量支援队友 {pending.allyName}！
                </h3>
                <div className="text-[11px] font-semibold text-slate-500">
                  即使破产淘汰也能持续辅佐队友，或等队友攒够{' '}
                  {game.config.teamEconomyMode === 'shared_wallet'
                    ? TEAM_SHARED_WALLET_REVIVE_COST
                    : TEAM_REVIVE_COST}{' '}
                  金币复活你重返赛场！
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => send({ type: 'TEAM_GHOST_SUPPORT_DECISION', choice: 'atk_boost' })}
                className="flex w-full items-center justify-between rounded-2xl border-2 border-violet-300 bg-violet-50 px-4 py-3 text-left transition hover:border-violet-500 hover:bg-violet-100"
              >
                <div>
                  <div className="text-sm font-black text-violet-900">
                    ⚡ 战意鼓舞（下场决斗 +{pending.atkBoost} 攻）
                  </div>
                  <div className="text-[11px] font-semibold text-violet-700">
                    为队友附加一次红星/战帖决斗临时攻击力加成
                  </div>
                </div>
                <span className="rounded-xl bg-violet-600 px-2.5 py-1 text-xs font-black text-white">
                  +{pending.atkBoost}攻
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundService.playCoin();
                  send({ type: 'TEAM_GHOST_SUPPORT_DECISION', choice: 'cash_grant' });
                }}
                className="flex w-full items-center justify-between rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-3 text-left transition hover:border-amber-500 hover:bg-amber-100"
              >
                <div>
                  <div className="text-sm font-black text-amber-900">
                    💰 补给筹款（+{pending.cashGrant} 金币）
                  </div>
                  <div className="text-[11px] font-semibold text-amber-700">
                    立即为存活队友输送军费，助其买兽或凑齐复活资金
                  </div>
                </div>
                <span className="rounded-xl bg-amber-500 px-2.5 py-1 text-xs font-black text-white">
                  +{pending.cashGrant}金
                </span>
              </button>

              <button
                type="button"
                onClick={() => send({ type: 'TEAM_GHOST_SUPPORT_DECISION', choice: 'toll_shield' })}
                className="flex w-full items-center justify-between rounded-2xl border-2 border-sky-300 bg-sky-50 px-4 py-3 text-left transition hover:border-sky-500 hover:bg-sky-100"
              >
                <div>
                  <div className="text-sm font-black text-sky-900">
                    🛡️ 护盾庇护（下次敌方过路费 -{pending.tollDiscountPercent}%）
                  </div>
                  <div className="text-[11px] font-semibold text-sky-700">
                    为队友加护盾，下次踩到敌方动物格自动减免 {pending.tollDiscountPercent}% 路费
                  </div>
                </div>
                <span className="rounded-xl bg-sky-600 px-2.5 py-1 text-xs font-black text-white">
                  -{pending.tollDiscountPercent}%费
                </span>
              </button>
            </div>
          </div>
        )}

        {/* P1-1. 固定组队双人职业分工选择 */}
        {pending?.type === 'TEAM_ROLE_PICK' && (() => {
          const teamMeta = TEAM_META[pending.teamId];
          const actor = game.players.find((p) => p.id === pending.playerId);
          return (
            <div className="p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="rounded-xl border px-2.5 py-1 text-xs font-black"
                    style={{
                      backgroundColor: teamMeta.badgeBg,
                      borderColor: teamMeta.borderTint,
                      color: teamMeta.textColor,
                    }}
                  >
                    {teamMeta.emoji} {teamMeta.name}
                  </span>
                  <h3 className="text-lg font-black text-slate-900 sm:text-xl">
                    选择你的队内专属职业
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  {!canControlCurrent && (
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-black text-indigo-700">
                      👀 同步围观
                    </span>
                  )}
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                    进度 {pending.pickedCount + 1}/{pending.totalPlayers}
                  </span>
                </div>
              </div>
              <p className="mt-1.5 flex flex-wrap items-center gap-1 text-xs font-semibold text-slate-600">
                {canControlCurrent ? (
                  <>
                    <span>请</span>
                    <InlinePlayerBadge
                      avatarEmoji={actor?.avatarEmoji}
                      avatarImage={actor?.avatarImage}
                      name={actor?.name}
                    />
                    <span>从本轮随机抽出的 {pending.availableRoles.length} 个职业中挑选 1 个（整局生效）：</span>
                  </>
                ) : actor?.isAI ? (
                  <>
                    <span>🤖 正在围观</span>
                    <InlinePlayerBadge
                      avatarEmoji={actor.avatarEmoji}
                      avatarImage={actor.avatarImage}
                      name={actor.name}
                    />
                    <span>从随机 {pending.availableRoles.length} 个职业中挑选分工...</span>
                  </>
                ) : (
                  <>
                    <span>正在围观</span>
                    <InlinePlayerBadge
                      avatarEmoji={actor?.avatarEmoji}
                      avatarImage={actor?.avatarImage}
                      name={actor?.name}
                    />
                    <span>从随机 {pending.availableRoles.length} 个职业中挑选分工，可点击卡片底部向 TA 推荐！</span>
                  </>
                )}
              </p>
              {pending.takenRoles.length > 0 && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-600">
                  <span>已剔除队友已选职业：</span>
                  {pending.takenRoles.map((rid) => {
                    const rm = TEAM_ROLE_META[rid];
                    return (
                      <span
                        key={rid}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10.5px] font-extrabold text-slate-600"
                      >
                        {rm.emoji} {rm.name}
                      </span>
                    );
                  })}
                </div>
              )}
              {recentDanmaku.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-200/80 bg-amber-50/75 px-2.5 py-1.5">
                  {recentDanmaku.map((dm) => (
                    <span
                      key={dm.id}
                      className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10.5px] font-bold text-slate-700 shadow-2xs"
                    >
                      <span>{dm.emote}</span>
                      <span className="text-amber-700">{dm.playerName}:</span>
                      <span>{dm.text || dm.label}</span>
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-4 grid max-h-[66dvh] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                {pending.availableRoles.map((roleId) => {
                  const role = TEAM_ROLE_META[roleId];
                  if (!role) return null;
                  const recommenders = getRecommendersForName(role.name);
                  const recKey = `role_${role.id}`;
                  const justRecommended = recommendedKey === recKey;
                  const cardClassName = `flex w-full flex-col items-stretch justify-between rounded-2xl border-2 p-3 text-left transition ${
                    canControlCurrent
                      ? 'border-indigo-200 bg-white hover:border-indigo-500 hover:bg-indigo-50/70 hover:shadow-md active:scale-[0.99]'
                      : 'border-indigo-200/90 bg-white'
                  }`;
                  const cardBody = (
                    <>
                      <div className="w-full">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-base font-black text-slate-900">
                            {role.emoji} {role.name}
                          </span>
                          <span
                            className="shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-black text-white"
                            style={{ backgroundColor: role.accentColor }}
                          >
                            {canControlCurrent ? '点击认领' : '可选职业'}
                          </span>
                        </div>
                        {recommenders.length > 0 && (
                          <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                            👍 {recommenders.join('、')} 推荐
                          </div>
                        )}
                        <div className="mt-1.5 text-[11px] font-extrabold text-emerald-700">
                          ✅ {role.prosText}
                        </div>
                        <div className="mt-0.5 text-[10.5px] font-semibold text-rose-600">
                          ⚖️ {role.consOrCostText}
                        </div>
                      </div>
                      <p className="mt-2 border-t border-slate-100 pt-1.5 text-[10.5px] leading-relaxed text-slate-500">
                        {role.description}
                      </p>
                    </>
                  );

                  if (canControlCurrent) {
                    return (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() => send({ type: 'PICK_TEAM_ROLE', roleId: role.id })}
                        className={cardClassName}
                      >
                        {cardBody}
                      </button>
                    );
                  }

                  return (
                    <div key={role.id} className={cardClassName}>
                      <div>{cardBody}</div>
                      {!actor?.isAI && onRecommendPick && (
                        <button
                          type="button"
                          onClick={() => triggerRecommend(recKey, role.emoji, role.name)}
                          className={`mt-2.5 w-full rounded-xl py-1.5 text-center text-xs font-black transition active:scale-[0.98] ${
                            justRecommended
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-indigo-100/90 text-indigo-800 hover:bg-indigo-600 hover:text-white'
                          }`}
                        >
                          {justRecommended ? '✓ 已发送推荐' : '👍 推荐选这个'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* P1-3. 占星祭司【星轨微调】：普通掷骰后 ±1 步三选一 */}
        {pending?.type === 'ASTROLOGER_STEP_CHOICE' && (() => {
          const actor = game.players.find((p) => p.id === pending.playerId);
          return (
            <div className="p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-xl bg-violet-100 px-2.5 py-1 text-xs font-black text-violet-800">
                    🔮 星轨微调
                  </span>
                  <h3 className="text-lg font-black text-slate-900 sm:text-xl">
                    选择本次最终前进路数
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  {!canControlCurrent && (
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-black text-indigo-700">
                      👀 同步围观
                    </span>
                  )}
                  <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-black text-violet-800">
                    原点数 {pending.baseSteps} 步
                  </span>
                </div>
              </div>
              <p className="mt-1.5 flex flex-wrap items-center gap-1 text-xs font-semibold text-slate-600">
                {canControlCurrent ? (
                  <>
                    <InlinePlayerBadge
                      avatarEmoji={actor?.avatarEmoji}
                      avatarImage={actor?.avatarImage}
                      name={actor?.name}
                    />
                    <span>
                      掷出了 <b>{pending.baseSteps}</b> 点，可微调步数后再前进（点击卡片立即出发）：
                    </span>
                  </>
                ) : actor?.isAI ? (
                  <>
                    <span>🤖 正在围观</span>
                    <InlinePlayerBadge
                      avatarEmoji={actor.avatarEmoji}
                      avatarImage={actor.avatarImage}
                      name={actor.name}
                    />
                    <span>选择【星轨微调】最终步数...</span>
                  </>
                ) : (
                  <>
                    <span>正在围观</span>
                    <InlinePlayerBadge
                      avatarEmoji={actor?.avatarEmoji}
                      avatarImage={actor?.avatarImage}
                      name={actor?.name}
                    />
                    <span>选择【星轨微调】步数，可点击底部推荐！</span>
                  </>
                )}
              </p>
              {recentDanmaku.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-200/80 bg-amber-50/75 px-2.5 py-1.5">
                  {recentDanmaku.map((dm) => (
                    <span
                      key={dm.id}
                      className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10.5px] font-bold text-slate-700 shadow-2xs"
                    >
                      <span>{dm.emote}</span>
                      <span className="text-amber-700">{dm.playerName}:</span>
                      <span>{dm.text || dm.label}</span>
                    </span>
                  ))}
                </div>
              )}
              <div
                className={`mt-4 grid grid-cols-1 gap-3 ${
                  pending.options.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
                }`}
              >
                {pending.options.map((opt) => {
                  const deltaTitle =
                    opt.delta === 0 ? '保持原步' : opt.delta > 0 ? '点数 +1' : '点数 -1';
                  const shortTile = opt.previewTileName.slice(0, 8);
                  const recName = `${opt.steps}步·${shortTile}`;
                  const recommenders = getRecommendersForName(recName);
                  const recKey = `astro_${opt.delta}`;
                  const justRecommended = recommendedKey === recKey;
                  const toneBadgeClass =
                    opt.previewTone === 'good'
                      ? 'bg-emerald-100 text-emerald-800'
                      : opt.previewTone === 'bad'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-slate-100 text-slate-700';

                  const cardBody = (
                    <div className="w-full">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-black text-violet-900">{deltaTitle}</span>
                        <span className="rounded-full bg-violet-600 px-2.5 py-0.5 text-xs font-black text-white">
                          走 {opt.steps} 步
                        </span>
                      </div>
                      <div className="mt-2.5 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5">
                        <div className="text-[10.5px] font-bold text-slate-400">预计落点</div>
                        <div className="mt-0.5 text-sm font-black text-slate-900">
                          {opt.previewTileName}
                        </div>
                        {opt.previewHint && (
                          <span
                            className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[10.5px] font-extrabold ${toneBadgeClass}`}
                          >
                            {opt.previewHint}
                          </span>
                        )}
                      </div>
                      {recommenders.length > 0 && (
                        <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                          👍 {recommenders.join('、')} 推荐
                        </div>
                      )}
                    </div>
                  );

                  if (canControlCurrent) {
                    return (
                      <button
                        key={opt.delta}
                        type="button"
                        onClick={() => send({ type: 'ASTROLOGER_STEP_DECISION', delta: opt.delta })}
                        className="group flex w-full flex-col items-stretch justify-between rounded-2xl border-2 border-violet-200 bg-white p-3.5 text-left transition hover:-translate-y-0.5 hover:border-violet-500 hover:bg-violet-50/70 hover:shadow-md active:scale-[0.98]"
                      >
                        {cardBody}
                        <div className="mt-3 w-full rounded-xl bg-violet-100 py-1.5 text-center text-xs font-black text-violet-900 transition group-hover:bg-violet-600 group-hover:text-white">
                          确认前进 {opt.steps} 步
                        </div>
                      </button>
                    );
                  }

                  return (
                    <div
                      key={opt.delta}
                      className="flex w-full flex-col items-stretch justify-between rounded-2xl border-2 border-violet-200/90 bg-white p-3.5 text-left"
                    >
                      {cardBody}
                      {!actor?.isAI && onRecommendPick && (
                        <button
                          type="button"
                          onClick={() => triggerRecommend(recKey, '🔮', recName)}
                          className={`mt-3 w-full rounded-xl py-1.5 text-center text-xs font-black transition active:scale-[0.98] ${
                            justRecommended
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-violet-100/90 text-violet-800 hover:bg-violet-600 hover:text-white'
                          }`}
                        >
                          {justRecommended ? '✓ 已发送推荐' : '👍 推荐选这个'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* 锦囊信使【运筹重铸】1 换 2 超出上限：从全部手牌中自选丢弃 1 张 */}
        {pending?.type === 'TEAM_COURIER_RECAST_DISCARD' && (() => {
          const actor = game.players.find((p) => p.id === pending.playerId);
          const recastFromMeta = STRATEGY_CARD_META[pending.recastFromKind];
          const keptCount = pending.keptCards.length;
          const pickedKind =
            recastDiscardIdx !== null ? pending.candidateCards[recastDiscardIdx] : undefined;
          const pickedMeta = pickedKind ? STRATEGY_CARD_META[pickedKind] : null;
          return (
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-cyan-600 to-indigo-600 px-3 py-1 text-xs font-black text-white shadow-sm">
                  🎒 运筹重铸 · 1 换 2 整理手牌
                </span>
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-black text-indigo-800">
                  {pending.candidateCards.length} 选 {pending.handLimit} 张保留
                </span>
              </div>

              <h3 className="mt-3 text-lg font-black text-slate-900 sm:text-xl">
                手牌已达 {pending.candidateCards.length}/{pending.handLimit} 张，请自选丢弃 1 张
              </h3>
              <p className="mt-1 flex flex-wrap items-center gap-1 text-xs font-semibold text-slate-600">
                <InlinePlayerBadge
                  avatarEmoji={pending.playerEmoji ?? actor?.avatarEmoji}
                  avatarImage={pending.playerAvatarImage ?? actor?.avatarImage}
                  name={pending.playerName ?? actor?.name}
                />
                <span>
                  弃置了【{recastFromMeta.emoji} {recastFromMeta.name}】并抽得 2 张新卡；
                  可从以下全部 {pending.candidateCards.length} 张牌（含原手牌与新抽牌）中任选 1 张丢弃：
                </span>
              </p>

              <div className="mt-3.5 space-y-2 text-left">
                {pending.candidateCards.map((kind, idx) => {
                  const meta = STRATEGY_CARD_META[kind];
                  const isNewDrawn = idx >= keptCount;
                  const isPicked = recastDiscardIdx === idx;
                  return (
                    <button
                      key={`${kind}-${idx}`}
                      type="button"
                      onClick={() => setRecastDiscardIdx(isPicked ? null : idx)}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-2xl border-2 px-3.5 py-2.5 text-left transition ${
                        isPicked
                          ? 'border-rose-500 bg-rose-50/90 ring-2 ring-rose-200'
                          : isNewDrawn
                            ? 'border-indigo-200 bg-indigo-50/50 hover:border-indigo-400 hover:bg-indigo-50'
                            : 'border-slate-200 bg-white hover:border-amber-300 hover:bg-amber-50/40'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xl ${
                            isPicked
                              ? 'bg-rose-100'
                              : isNewDrawn
                                ? 'bg-indigo-100/90'
                                : 'bg-slate-100'
                          }`}
                        >
                          {meta.emoji}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-sm font-black text-slate-900">
                              {meta.name}
                            </span>
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-black ${
                                isNewDrawn
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-slate-200/80 text-slate-600'
                              }`}
                            >
                              {isNewDrawn ? '✨ 新抽' : '原手牌'}
                            </span>
                            <span className="shrink-0 rounded bg-amber-100/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                              {meta.tierLabel}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-[11px] font-medium text-slate-600">
                            {meta.shortHint}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black ${
                          isPicked
                            ? 'bg-rose-600 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {isPicked ? '将丢弃' : '选此丢弃'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={recastDiscardIdx === null}
                onClick={() => {
                  if (recastDiscardIdx === null) return;
                  send({ type: 'TEAM_COURIER_RECAST_DISCARD', discardIndex: recastDiscardIdx });
                }}
                className="mt-4 w-full rounded-2xl bg-gradient-to-r from-rose-600 to-amber-600 py-3 text-sm font-black text-white shadow-md transition hover:brightness-105 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:bg-none disabled:text-slate-400 disabled:shadow-none"
              >
                {pickedMeta
                  ? `🗑️ 确认丢弃【${pickedMeta.name}】，保留剩余 ${pending.handLimit} 张`
                  : `请先点选上方 1 张要丢弃的手牌`}
              </button>
            </div>
          );
        })()}

        {/* P1-2. 开局领主天赋三选一 */}
        {pending?.type === 'LORD_TALENT_PICK' && (() => {
          const actor = game.players.find((p) => p.id === pending.playerId);
          return (
            <div className="p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-black text-amber-950 sm:text-xl">
                  🎯 觉醒开局领主天赋（3 选 1）
                </h3>
                <div className="flex items-center gap-1.5">
                  {!canControlCurrent && (
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-black text-indigo-700">
                      👀 同步围观
                    </span>
                  )}
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-black text-amber-800">
                    {pending.pickedCount + 1}/{pending.totalPlayers}
                  </span>
                </div>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-1 text-xs font-semibold text-slate-600">
                {canControlCurrent ? (
                  <>
                    <span>请</span>
                    <InlinePlayerBadge
                      avatarEmoji={actor?.avatarEmoji}
                      avatarImage={actor?.avatarImage}
                      name={actor?.name}
                    />
                    <span>从以下 3 个随机天赋中挑选 1 个作为本局常驻被动：</span>
                  </>
                ) : actor?.isAI ? (
                  <>
                    <span>🤖 正在围观</span>
                    <InlinePlayerBadge
                      avatarEmoji={actor.avatarEmoji}
                      avatarImage={actor.avatarImage}
                      name={actor.name}
                    />
                    <span>挑选本局领主天赋...</span>
                  </>
                ) : (
                  <>
                    <span>正在围观</span>
                    <InlinePlayerBadge
                      avatarEmoji={actor?.avatarEmoji}
                      avatarImage={actor?.avatarImage}
                      name={actor?.name}
                    />
                    <span>挑选领主天赋，可点击卡片底部向 TA 推荐！</span>
                  </>
                )}
              </p>
              {recentDanmaku.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-200/80 bg-amber-50/75 px-2.5 py-1.5">
                  {recentDanmaku.map((dm) => (
                    <span
                      key={dm.id}
                      className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10.5px] font-bold text-slate-700 shadow-2xs"
                    >
                      <span>{dm.emote}</span>
                      <span className="text-amber-700">{dm.playerName}:</span>
                      <span>{dm.text || dm.label}</span>
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {pending.options.map((tid) => {
                  const meta = LORD_TALENT_META[tid];
                  const recommenders = getRecommendersForName(meta.name);
                  const recKey = `talent_${tid}`;
                  const justRecommended = recommendedKey === recKey;
                  const cardBody = (
                    <div className="w-full">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl leading-none">{meta.emoji}</span>
                        <span className="text-base font-black text-slate-900">{meta.name}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span
                          className="inline-flex w-fit max-w-full items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10.5px] font-black text-white shadow-2xs"
                          style={{ backgroundColor: meta.accentColor }}
                        >
                          {meta.badgeText}
                        </span>
                        {recommenders.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                            👍 {recommenders.join('、')} 推荐
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed font-medium text-slate-600">
                        {meta.description}
                      </p>
                    </div>
                  );

                  if (canControlCurrent) {
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => send({ type: 'PICK_LORD_TALENT', talentId: tid })}
                        className="group flex w-full flex-col items-stretch justify-between rounded-2xl border-2 border-amber-200 bg-white p-3.5 text-left transition hover:-translate-y-0.5 hover:border-amber-500 hover:bg-amber-50/70 hover:shadow-md active:scale-[0.98]"
                      >
                        {cardBody}
                        <div className="mt-3 w-full rounded-xl bg-amber-100/90 py-1.5 text-center text-xs font-black text-amber-900 transition group-hover:bg-amber-500 group-hover:text-white">
                          选择该天赋
                        </div>
                      </button>
                    );
                  }

                  return (
                    <div
                      key={tid}
                      className="flex w-full flex-col items-stretch justify-between rounded-2xl border-2 border-amber-200/90 bg-white p-3.5 text-left"
                    >
                      {cardBody}
                      {!actor?.isAI && onRecommendPick && (
                        <button
                          type="button"
                          onClick={() => triggerRecommend(recKey, meta.emoji, meta.name)}
                          className={`mt-3 w-full rounded-xl py-1.5 text-center text-xs font-black transition active:scale-[0.98] ${
                            justRecommended
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100/90 text-amber-900 hover:bg-amber-500 hover:text-white'
                          }`}
                        >
                          {justRecommended ? '✓ 已发送推荐' : '👍 推荐选这个'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* P1-3. 黑市动物拍卖行 */}
        {pending?.type === 'ANIMAL_AUCTION' && (() => {
          const aucAnimal = getAnimalDef(pending.animalId);
          const curBidder = game.players.find((p) => p.id === pending.currentBidderId);
          const minBid =
            pending.currentBid > 0
              ? pending.currentBid + pending.minIncrement
              : pending.startPrice;
          const passedSet = new Set(pending.passedPlayerIds);
          const stepOptions =
            pending.currentBid > 0
              ? [minBid, minBid + 50, minBid + 150]
              : [pending.startPrice, pending.startPrice + 50, pending.startPrice + 150];
          const uniqueStepOptions = Array.from(new Set(stepOptions));

          return (
            <div className="p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-orange-600 px-3 py-1 text-xs font-black text-white shadow-xs">
                    🔨 黑市动物拍卖行
                  </span>
                  <span className="text-xs font-bold text-slate-600">
                    （{pending.initiatorName} 放弃购买）
                  </span>
                </div>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-black text-amber-900">
                  起拍 {pending.startPrice} · 原价 {pending.basePrice}
                </span>
              </div>

              <div className="mt-3">
                <AnimalCard
                  animalId={pending.animalId}
                  tollMultiplier={game.config.tollMultiplier}
                  showBiomeBadge={Boolean(game.config.ecosystemSynergy)}
                />
              </div>

              {/* 当前最高报价看板 */}
              <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-orange-200 bg-orange-50/80 p-3">
                <div>
                  <div className="text-[10.5px] font-bold text-orange-800">当前最高报价</div>
                  <div className="mt-0.5 text-xl font-black text-orange-600">
                    {pending.currentBid > 0 ? `${pending.currentBid} 金币` : '尚无人出价'}
                  </div>
                  <div className="flex flex-wrap items-center gap-1 text-[11px] font-bold text-slate-600">
                    {pending.highestBidderId ? (
                      <>
                        <span>领跑者：</span>
                        <InlinePlayerBadge
                          avatarEmoji={pending.highestBidderEmoji ?? ''}
                          avatarImage={
                            pending.highestBidderAvatarImage ??
                            game.players.find((p) => p.id === pending.highestBidderId)?.avatarImage
                          }
                          name={pending.highestBidderName ?? ''}
                          className="font-bold text-slate-700"
                        />
                      </>
                    ) : (
                      <span>首位起拍价：{pending.startPrice} 金币</span>
                    )}
                  </div>
                </div>
                <div className="border-l border-orange-200 pl-3">
                  <div className="text-[10.5px] font-bold text-slate-500">当前轮到报价</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-sm font-black text-slate-900">
                    {curBidder && (
                      <>
                        <PlayerAvatar
                          avatarEmoji={curBidder.avatarEmoji}
                          avatarImage={curBidder.avatarImage}
                          alt={curBidder.name}
                          className="h-5 w-5 border bg-white"
                          emojiClassName="text-xs"
                        />
                        <span>{curBidder.name}</span>
                      </>
                    )}
                  </div>
                  <div className="mt-0.5 text-[11px] font-bold text-emerald-700">
                    现金：{curBidder?.cash ?? 0} 金币
                  </div>
                </div>
              </div>

              {/* 各参与者竞拍/弃权状态胶囊 */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {pending.eligiblePlayerIds.map((pid) => {
                  const p = game.players.find((pl) => pl.id === pid);
                  if (!p) return null;
                  const isTurn = pid === pending.currentBidderId;
                  const isTop = pid === pending.highestBidderId;
                  const isPassed = passedSet.has(pid);
                  return (
                    <span
                      key={pid}
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-extrabold ${
                        isTurn
                          ? 'border-orange-500 bg-orange-500 text-white shadow-xs'
                          : isTop
                            ? 'border-emerald-400 bg-emerald-100 text-emerald-800'
                            : isPassed
                              ? 'border-slate-200 bg-slate-100 text-slate-400 line-through'
                              : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      <PlayerAvatar
                        avatarEmoji={p.avatarEmoji}
                        avatarImage={p.avatarImage}
                        alt={p.name}
                        className="h-4 w-4 shrink-0 border bg-white"
                        emojiClassName="text-[10px]"
                      />
                      <span>{p.name}</span>
                      {isTop ? ` (${pending.currentBid})` : isTurn ? ' · 出价中' : isPassed ? ' (弃)' : ''}
                    </span>
                  );
                })}
              </div>

              {canControlCurrent && curBidder ? (
                <div className="mt-4 space-y-2">
                  <div className="grid grid-cols-3 gap-2">
                    {uniqueStepOptions.map((amt) => {
                      const canAfford = curBidder.cash >= amt;
                      return (
                        <button
                          key={amt}
                          type="button"
                          disabled={!canAfford}
                          onClick={() => send({ type: 'AUCTION_ACTION', action: 'bid', amount: amt })}
                          className="rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 py-2.5 text-xs font-black text-white shadow-sm transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:bg-none disabled:text-slate-400 sm:text-sm"
                        >
                          {pending.currentBid > 0 ? `出价 ${amt}` : `起拍 ${amt}`}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => send({ type: 'AUCTION_ACTION', action: 'pass' })}
                    className="w-full rounded-2xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
                  >
                    放弃竞拍（退出本轮【{aucAnimal.name}】抢拍）
                  </button>
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-center text-xs font-extrabold text-amber-800">
                  <span>⏳ 等待</span>
                  <InlinePlayerBadge
                    avatarEmoji={curBidder?.avatarEmoji}
                    avatarImage={curBidder?.avatarImage}
                    name={curBidder?.name}
                    className="font-extrabold text-amber-950"
                  />
                  <span>决定是否加价竞拍...</span>
                </div>
              )}
            </div>
          );
        })()}
          </>
        )}
      </div>
    </div>
  );
}
