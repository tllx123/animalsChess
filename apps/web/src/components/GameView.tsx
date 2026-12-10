import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AI_PERSONALITY_META,
  BIOME_ICONS,
  BIOME_LABELS,
  BIOME_SHORT_LABELS,
  BOSS_FACTION_META,
  BOUNTY_TOLL_THRESHOLD,
  CHANCE_MODE_LABELS,
  ECO_WEATHER_LIST,
  ECO_WEATHER_META,
  ECOSYSTEM_SYNERGY_THRESHOLD,
  LORD_TALENT_META,
  MAP_NODE_MAP,
  ROOM_EMOTES,
  ROOM_QUICK_CHATS,
  STAR_LABELS,
  START_CORNER_MAP,
  STRATEGY_CARD_META,
  TAG_LABELS,
  TEAM_BOND_MAX_ENERGY,
  TEAM_META,
  TEAM_MODE_DEFAULT_WIN_ANIMALS,
  TEAM_REVIVE_COST,
  TEAM_REVIVE_MAX_PER_PLAYER,
  TEAM_SHARED_WALLET_REVIVE_COST,
  TEAM_ROLE_META,
  WORD_SETS,
  calcBankruptBuybackAnimalCap,
  calcBankruptBuybackQuote,
  calcEffectiveAnimalToll,
  calcWeatherDuelPowerBonus,
  calcWeatherMoveDelta,
  calcWeatherTollAdjust,
  getAnimalDef,
  getAvailableWordCoopOptions,
  getBossAllianceTeamMeta,
  getOwnerEffectiveBiomeCounts,
  getOwnerPassiveDuelAttackBonus,
  getOwnerPassiveTollConfig,
  getPendingActorId,
  getPlayerStrategyHandLimit,
  getSequentialNextEcoWeatherId,
  getTerritoryColor,
  getTerritoryOwnerLabel,
  getWeatherDuelBonusBreakdown,
  hasWeatherWindImmunity,
  isTeamAegisActive,
  type BiomeType,
  type BountyState,
  type CashChangeItem,
  type GameActionPayload,
  type GameLogEntry,
  type GameState,
  type PassiveTriggerItem,
  type PlayerState,
  type PublicBroadcast,
  type RoomEmoteEvent,
  type RoomState,
  type SpecialMoveVisual,
  type StarScanPlan,
  type TeamId,
  type TollEvent,
} from '@animal-monopoly/shared';
import {
  BookOpen,
  Bot,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Compass,
  Dices,
  Eye,
  History,
  LogOut,
  MapPin,
  PawPrint,
  Send,
  Settings,
  Sparkles,
  Swords,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { BoardCanvas, type ActiveFlightMove, type StarScanUiState } from './BoardCanvas';
import { AnimalCard } from './AnimalCard';
import { AnimalAvatar } from './AnimalAvatar';
import type { DuelOutroState } from './ActionModals';
import { DiceOverlay, type DiceAnimPayload } from './DiceOverlay';
import { BondChargeNoticeList, TollEffectOverlay } from './TollEffectOverlay';
import {
  PassiveTriggerToastStack,
  type ActivePassiveToast,
} from './PassiveTriggerToastStack';
import { BountyWantedOverlay } from './BountyWantedOverlay';
import { TeamBondHeaderPill } from './TeamBondHeaderPill';
import { PlayerAvatar } from './PlayerAvatar';
import {
  HighlightSelfText,
  PlayerNameTag,
  RichGameLogRow,
  getDisplayPlayerName,
} from '../utils/playerView';
import { soundService } from '../services/sound';
import { socketService } from '../services/socket';

// 局内重型互动弹窗、3D 大事件舞台与策略/拼字弹窗采用按需懒加载，拆分 GameView 主 chunk
const ActionModals = lazy(() =>
  import('./ActionModals').then((m) => ({ default: m.ActionModals }))
);
const PublicBroadcastOverlay = lazy(() =>
  import('./PublicBroadcastOverlay').then((m) => ({ default: m.PublicBroadcastOverlay }))
);
const StrategyCardModal = lazy(() =>
  import('./StrategyCardModal').then((m) => ({ default: m.StrategyCardModal }))
);
const TeamBondUltimateModal = lazy(() =>
  import('./TeamBondUltimateModal').then((m) => ({ default: m.TeamBondUltimateModal }))
);
const TeamRoleSkillModal = lazy(() =>
  import('./TeamRoleSkillModal').then((m) => ({ default: m.TeamRoleSkillModal }))
);
const WordCoopModal = lazy(() =>
  import('./WordCoopModal').then((m) => ({ default: m.WordCoopModal }))
);

function isBigStageBroadcast(b?: PublicBroadcast | null): boolean {
  return Boolean(
    b &&
      (b.teamBondUltimateSummary ||
        b.battleSummary ||
        b.powerUpSummary ||
        b.stealAnimalSummary ||
        b.killMountSummary ||
        b.nullifySummary ||
        b.cashRaidSummary ||
        b.controlEffectSummary ||
        b.mountSwitchSummary)
  );
}

/** 固定组队 2v2 职业主动技就绪与可发动条件计算（战况卡片、卡组面板与自动弹窗共用） */
function getTeamRoleSkillStatus(game: GameState, targetPlayer?: PlayerState | null) {
  if (game.config.teamMode !== 'fixed_2v2' || !game.config.teamRoles || !targetPlayer || targetPlayer.bankrupt) {
    return null;
  }
  const roleId = targetPlayer.teamRole;
  if (roleId !== 'scout' && roleId !== 'courier' && roleId !== 'tinker' && roleId !== 'astrologer') {
    return null;
  }
  if (roleId === 'courier' && !game.config.strategyCards) {
    return null;
  }

  const readyRound =
    roleId === 'scout'
      ? (targetPlayer.scoutSkillReadyRound ?? 1)
      : roleId === 'courier'
        ? (targetPlayer.courierSkillReadyRound ?? 1)
        : roleId === 'tinker'
          ? (targetPlayer.tinkerSkillReadyRound ?? 1)
          : (targetPlayer.astrologerSkillReadyRound ?? 1);
  const isReady = game.round >= readyRound;

  const hasRequirement =
    roleId === 'courier'
      ? (targetPlayer.strategyCards?.length ?? 0) > 0
      : roleId === 'tinker'
        ? game.players.some(
            (p) =>
              !p.bankrupt &&
              p.jailTurnsLeft === 0 &&
              p.id !== targetPlayer.id &&
              (!targetPlayer.teamId || p.teamId !== targetPlayer.teamId) &&
              !isTeamAegisActive(game, p.teamId) &&
              (!p.tinkerSlowByPlayerId || !p.tinkerTollSabotage)
          )
        : game.players.some(
            (p) =>
              !p.bankrupt &&
              p.jailTurnsLeft === 0 &&
              (roleId === 'scout' ? !p.scoutDiceBoost : !p.astrologerStepAdjust) &&
              (p.id === targetPlayer.id || (targetPlayer.teamId && p.teamId === targetPlayer.teamId))
          );

  const canCast = isReady && hasRequirement;
  const meta =
    roleId === 'scout'
      ? {
          label: '疾风神行',
          emoji: '🏃',
          readyCls: 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:brightness-110',
          deckRingCls: 'text-emerald-700 ring-emerald-200',
          tip: '疾风神行：为自己或队友赋予下次普通掷骰双骰择优 +1 步（冷却 3 轮）',
          missingReason: '已有增益',
          deckWaitReqText: '⚠️ 【疾风神行】已就绪，己方成员均已挂增益或不可选',
          deckReadyText: '✅ 【疾风神行】已就绪（投骰前可发动）',
        }
      : roleId === 'courier'
        ? {
            label: '锦囊调度',
            emoji: '🎒',
            readyCls: 'bg-gradient-to-r from-cyan-500 to-sky-600 text-white hover:brightness-110',
            deckRingCls: 'text-cyan-700 ring-cyan-200',
            tip: '锦囊调度：选 1 张手牌传给队友并自抽 1 张，或弃 1 张重抽新卡（冷却 3 轮）',
            missingReason: '缺策略手牌',
            deckWaitReqText: '⚠️ 【锦囊调度】冷却已毕，但暂无策略手牌（需≥1张才可发动）',
            deckReadyText: '✅ 【锦囊调度】已就绪（投骰前可发动）',
          }
        : roleId === 'tinker'
          ? {
              label: '战术干扰',
              emoji: '⚙️',
              readyCls: 'bg-gradient-to-r from-orange-500 to-amber-600 text-white hover:brightness-110',
              deckRingCls: 'text-orange-700 ring-orange-200',
              tip: '战术干扰：对敌方施放迟滞绊马(双骰取小)或拆台掩护(1轮内路费-25%)（冷却 3 轮）',
              missingReason: '无可用目标',
              deckWaitReqText: '⚠️ 【战术干扰】已就绪，敌方暂无可干扰目标',
              deckReadyText: '✅ 【战术干扰】已就绪（投骰前可干扰敌方）',
            }
          : {
              label: '星轨微调',
              emoji: '🔮',
              readyCls: 'bg-gradient-to-r from-violet-500 to-purple-600 text-white hover:brightness-110',
              deckRingCls: 'text-violet-700 ring-violet-200',
              tip: '星轨微调：为自己或队友赋予下次普通掷骰后 ±1 步三选一（冷却 4 轮）',
              missingReason: '已有增益',
              deckWaitReqText: '⚠️ 【星轨微调】已就绪，己方成员均已挂增益或不可选',
              deckReadyText: '✅ 【星轨微调】已就绪（投骰前可发动）',
            };

  return {
    roleId,
    readyRound,
    isReady,
    hasRequirement,
    canCast,
    ...meta,
  };
}

interface GameViewProps {
  room: RoomState;
  game: GameState;
  mySlotId: string | null;
  isSpectator?: boolean;
  spectatorIdentity?: {
    id: string;
    name: string;
    avatar: string;
    avatarImage?: string | null;
  } | null;
  muted: boolean;
  onToggleMute: () => void;
  onAction: (actorId: string, action: GameActionPayload) => Promise<boolean> | void;
  onSetAISpeed?: (aiSpeed: 1 | 1.5 | 2 | 3) => void;
  onToggleAuto?: (playerId?: string, enabled?: boolean) => void;
  onRestartToLobby: () => void;
  onLeaveRoom: () => void;
  onDisbandRoom?: () => void;
  onOpenDex: () => void;
}

export function GameView({
  room,
  game,
  mySlotId,
  isSpectator = false,
  spectatorIdentity = null,
  muted,
  onToggleMute,
  onAction,
  onSetAISpeed,
  onToggleAuto,
  onRestartToLobby,
  onLeaveRoom,
  onDisbandRoom,
  onOpenDex,
}: GameViewProps) {
  const [confirmDisband, setConfirmDisband] = useState(false);
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);
  const [rightTab, setRightTab] = useState<'players' | 'deck' | 'logs'>('players');
  const [mobilePanelMode, setMobilePanelMode] = useState<'collapsed' | 'compact' | 'expanded'>('compact');
  const [inspectPlayerId, setInspectPlayerId] = useState<string | null>(null);
  const [inspectTileId, setInspectTileId] = useState<string | null>(null);
  const [teamRoleSkillModalPlayerId, setTeamRoleSkillModalPlayerId] = useState<string | null>(null);
  const [teamBondModalOpen, setTeamBondModalOpen] = useState(false);
  const autoPromptedRoleSkillKeyRef = useRef<string | null>(null);
  const prevSkillTurnActiveRef = useRef(false);

  useEffect(() => {
    if (game.phase === 'GAME_OVER') {
      setTeamBondModalOpen(false);
      setTeamRoleSkillModalPlayerId(null);
      autoPromptedRoleSkillKeyRef.current = null;
    }
  }, [game.phase]);
  const [focusTarget, setFocusTarget] = useState<{ nodeId: string; seq: number } | null>(null);
  const focusSeqRef = useRef(1);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activeEmotes, setActiveEmotes] = useState<Record<string, { id: string; emote: string; label: string }>>({});
  const [danmakuList, setDanmakuList] = useState<RoomEmoteEvent[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [emoteMenuOpen, setEmoteMenuOpen] = useState(false);
  const [quickChatPage, setQuickChatPage] = useState(0);
  const emoteTimersRef = useRef<Record<string, number>>({});
  const danmakuTimersRef = useRef<number[]>([]);

  const handleLocateTile = (tileId: string, openInspect = true) => {
    if (!tileId) return;
    focusSeqRef.current += 1;
    setFocusTarget({ nodeId: tileId, seq: focusSeqRef.current });
    if (openInspect) {
      setInspectTileId(tileId);
    } else {
      setInspectTileId(null);
    }
  };

  useEffect(() => {
    const offEmote = socketService.onEmote((ev: RoomEmoteEvent) => {
      if (!ev.playerId) return;
      soundService.playCoin();
      const bubbleText = ev.text || ev.label;
      if (!ev.isSpectator) {
        setActiveEmotes((prev) => ({
          ...prev,
          [ev.playerId]: { id: ev.id, emote: ev.emote, label: bubbleText },
        }));
        if (emoteTimersRef.current[ev.playerId]) {
          window.clearTimeout(emoteTimersRef.current[ev.playerId]);
        }
        emoteTimersRef.current[ev.playerId] = window.setTimeout(() => {
          setActiveEmotes((prev) => {
            const next = { ...prev };
            delete next[ev.playerId];
            return next;
          });
        }, 3600);
      }

      // 快捷表情、文字弹幕及观战席发言均进入棋盘左上角轻飘弹幕队列（最多保留 3 条，3.8 秒自动淡出）
      if (ev.text || ev.label || ev.isSpectator) {
        setDanmakuList((prev) => [...prev.slice(-2), ev]);
        const tid = window.setTimeout(() => {
          setDanmakuList((prev) => prev.filter((item) => item.id !== ev.id));
        }, 3800);
        danmakuTimersRef.current.push(tid);
      }
    });
    return () => {
      offEmote();
      for (const tid of Object.values(emoteTimersRef.current)) {
        window.clearTimeout(tid);
      }
      for (const tid of danmakuTimersRef.current) {
        window.clearTimeout(tid);
      }
      danmakuTimersRef.current = [];
    };
  }, []);

  const handleSendEmote = (emote: string, label: string, customText?: string) => {
    const cleanText = customText?.trim().slice(0, 24);
    if (isSpectator && spectatorIdentity) {
      socketService.sendEmote({
        playerId: spectatorIdentity.id,
        playerName: spectatorIdentity.name,
        ...(spectatorIdentity.avatarImage
          ? { avatarImage: spectatorIdentity.avatarImage }
          : {}),
        emote,
        label: cleanText || label,
        text: cleanText || label,
        isSpectator: true,
      });
      setEmoteMenuOpen(false);
      setChatInput('');
      return;
    }
    const me =
      (mySlotId ? game.players.find((p) => p.id === mySlotId) : null) ??
      game.players.find((p) => !p.isAI) ??
      currentPlayer;
    if (!me) return;
    socketService.sendEmote({
      playerId: me.id,
      playerName: me.name,
      ...(me.avatarImage ? { avatarImage: me.avatarImage } : {}),
      emote,
      label: cleanText || label,
      text: cleanText,
      isSpectator: false,
    });
    setEmoteMenuOpen(false);
    setChatInput('');
  };
  const panelScrollRef = useRef<HTMLDivElement | null>(null);

  // 骰子翻滚动画 + 逐格慢速走棋动画状态（使用串行队列，保证前一位完全走完再播放下一位）
  const [diceAnim, setDiceAnim] = useState<DiceAnimPayload | null>(null);
  const [visualPositions, setVisualPositions] = useState<Record<string, string>>({});
  const [visualCashMap, setVisualCashMap] = useState<Record<string, number>>({});
  const [visualBondEnergyMap, setVisualBondEnergyMap] = useState<Partial<Record<TeamId, number>>>({});
  const [cashBannerItems, setCashBannerItems] = useState<CashChangeItem[]>([]);
  const [bondBannerNotices, setBondBannerNotices] = useState<PassiveTriggerItem[]>([]);
  const [activeTollEvent, setActiveTollEvent] = useState<TollEvent | null>(null);
  const [lossOverlayItems, setLossOverlayItems] = useState<CashChangeItem[]>([]);
  const [bondLossNotices, setBondLossNotices] = useState<PassiveTriggerItem[]>([]);
  const [activePassiveToasts, setActivePassiveToasts] = useState<ActivePassiveToast[]>([]);
  const [highlightedPassivePlayers, setHighlightedPassivePlayers] = useState<
    Record<string, { sourceKind: PassiveTriggerItem['sourceKind']; sourceId: PassiveTriggerItem['sourceId'] }>
  >({});
  const [bondPulseByTeam, setBondPulseByTeam] = useState<
    Partial<Record<TeamId, { delta: number; energyAfter: number; key: string }>>
  >({});
  const [activeBroadcast, setActiveBroadcast] = useState<PublicBroadcast | null>(null);
  const [activeBountyReveal, setActiveBountyReveal] = useState<BountyState | null>(null);
  const [bountySpotlight, setBountySpotlight] = useState<{
    seq: number;
    playerIds: string[];
    focusNodeId?: string;
  } | null>(null);
  const [duelOutro, setDuelOutro] = useState<DuelOutroState | null>(null);
  const duelOutroTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [strategyModalOpen, setStrategyModalOpen] = useState(false);
  const [wordCoopModalOpen, setWordCoopModalOpen] = useState(false);
  const [weatherModalOpen, setWeatherModalOpen] = useState(false);
  const [expandedSummaryTeams, setExpandedSummaryTeams] = useState<Record<string, boolean>>({});
  const [enableCashEffectAnim, setEnableCashEffectAnim] = useState<boolean>(() =>
    Boolean(game.config.enableCashEffectAnim)
  );

  useEffect(() => {
    setEnableCashEffectAnim(Boolean(game.config.enableCashEffectAnim));
  }, [game.roomId, game.config.enableCashEffectAnim]);

  // 对局首屏稳定后静默预取 3D 大事件舞台，避免首次触发播报动画时等待网络拉取
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void import('./PublicBroadcastOverlay').catch(() => {});
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);
  const [playerCashBadges, setPlayerCashBadges] = useState<
    Record<string, { delta: number; reason: string }>
  >({});
  const [activeStepNodeId, setActiveStepNodeId] = useState<string | null>(null);
  const [stepDurationMs, setStepDurationMs] = useState<number>(460);
  const [animActorId, setAnimActorId] = useState<string | null>(null);
  const [stepProgress, setStepProgress] = useState<{ current: number; total: number } | null>(null);
  const [starScanUi, setStarScanUi] = useState<StarScanUiState | null>(null);
  const [activeFlightMoves, setActiveFlightMoves] = useState<ActiveFlightMove[] | null>(null);
  const [flightFocusNodeId, setFlightFocusNodeId] = useState<string | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [weatherCinematicLabel, setWeatherCinematicLabel] = useState<string | null>(null);
  const [completedWeatherCycle, setCompletedWeatherCycle] = useState<number>(0);
  const [frozenLogs, setFrozenLogs] = useState<GameLogEntry[] | null>(null);
  const lastSeqRef = useRef<number>(game.lastStep?.actionSeq ?? 0);
  const lastCashSeqRef = useRef<number>(game.recentCashChanges?.seq ?? 0);
  const lastPassiveSeqRef = useRef<number>(game.recentPassiveTriggers?.seq ?? 0);
  const lastBroadcastSeqRef = useRef<number>(game.publicBroadcast?.seq ?? 0);
  const lastBountyIssuedSeqRef = useRef<number>(game.bounty?.issuedSeq ?? 0);
  const pendingBountyRef = useRef<BountyState | null>(null);
  const bountyRevealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bountySpotlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bountyLocateIdxRef = useRef<number>(0);
  const bountySpotlightSeqRef = useRef<number>(1);
  const lastReceivedLogIdRef = useRef<string | null>(game.logs[0]?.id ?? null);
  const lastVisibleLogsRef = useRef<GameLogEntry[]>(game.logs);
  const frozenLogsRef = useRef<GameLogEntry[] | null>(null);
  const deferredLogsRef = useRef<GameLogEntry[]>([]);
  const animTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lossOverlayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const broadcastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPostUltimateBroadcastRef = useRef<PublicBroadcast | null>(null);
  const badgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 被动提示条的消失计时器（按 instanceId 记录；仅在无互动弹窗遮挡时才开始计时）
  const passiveToastTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const passiveBadgeTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const bondPulseTimersRef = useRef<Partial<Record<TeamId, ReturnType<typeof setTimeout>>>>({});
  const isPlayingRef = useRef<boolean>(false);
  const isBigStagePlayingRef = useRef<boolean>(false);
  const phaseRef = useRef(game.phase);
  phaseRef.current = game.phase;
  const gameRef = useRef(game);
  gameRef.current = game;
  const actionLockRef = useRef(false);
  const submittedStateLockRef = useRef<{
    phase: string;
    seq: number;
    playerIdx: number;
  } | null>(null);
  const [isActionPending, setIsActionPending] = useState(false);

  const dispatchAction = useCallback(
    async (actorId: string, action: GameActionPayload) => {
      if (actionLockRef.current) return;
      const g = gameRef.current;
      const lock = submittedStateLockRef.current;
      if (
        lock &&
        lock.phase === g.phase &&
        lock.seq === (g.lastStep?.actionSeq ?? 0) &&
        lock.playerIdx === g.currentPlayerIndex
      ) {
        return;
      }
      if (
        (isPlayingRef.current || isBigStagePlayingRef.current) &&
        (action.type === 'ROLL_DICE' ||
          action.type === 'ROLL_START_CORNER' ||
          action.type === 'ROLL_FORK_DICE')
      ) {
        return;
      }
      actionLockRef.current = true;
      setIsActionPending(true);
      const isRollAction =
        action.type === 'ROLL_DICE' ||
        action.type === 'ROLL_START_CORNER' ||
        action.type === 'ROLL_FORK_DICE';
      if (isRollAction) {
        submittedStateLockRef.current = {
          phase: g.phase,
          seq: g.lastStep?.actionSeq ?? 0,
          playerIdx: g.currentPlayerIndex,
        };
      }
      try {
        const res = await onAction(actorId, action);
        if (res === false) {
          submittedStateLockRef.current = null;
        }
      } catch {
        submittedStateLockRef.current = null;
      } finally {
        actionLockRef.current = false;
        setIsActionPending(false);
      }
    },
    [onAction]
  );

  const mergeLogsUnique = (incoming: GameLogEntry[], base: GameLogEntry[]): GameLogEntry[] => {
    if (incoming.length === 0) return base;
    const seen = new Set(incoming.map((l) => l.id));
    return [...incoming, ...base.filter((l) => !seen.has(l.id))].slice(0, 120);
  };

  const isTeamBondEnabledFor = (g: GameState) =>
    g.config.teamMode === 'fixed_2v2' && Boolean(g.config.teamBondUltimate);

  const extractTeamBondChargeItems = (
    items: PassiveTriggerItem[] | undefined,
    relatedCashItems?: CashChangeItem[],
    relatedTollEvent?: TollEvent
  ): PassiveTriggerItem[] => {
    const curGame = gameRef.current;
    if (!items || items.length === 0 || !isTeamBondEnabledFor(curGame)) return [];
    const actionBonds = items.filter(
      (it) =>
        it.sourceKind === 'team_bond' &&
        it.sourceId === 'team_bond' &&
        it.bondScope !== 'round_sync'
    );
    if (actionBonds.length === 0) return [];

    // 仅保留当前财务卡片主体（付款方/进账方）所在队伍的行动充能，排除别队与全局轮次结算
    const focusTeamIds = new Set<TeamId>();
    if (relatedTollEvent) {
      const payer = curGame.players.find((p) => p.id === relatedTollEvent.payerId);
      if (payer?.teamId) focusTeamIds.add(payer.teamId);
    } else if (relatedCashItems && relatedCashItems.length > 0) {
      const nonDebt = relatedCashItems.filter(
        (i) => !i.reason.startsWith('折价变卖') && i.reason !== '还清债务'
      );
      const myItems = mySlotId ? nonDebt.filter((i) => i.playerId === mySlotId) : [];
      const myNet = myItems.reduce((s, i) => s + i.delta, 0);
      const lossList = nonDebt.filter((i) => i.delta < 0);
      const gainList = nonDebt.filter((i) => i.delta > 0);
      const focusItems =
        myNet > 0
          ? myItems.filter((i) => i.delta > 0)
          : myNet < 0
            ? myItems.filter((i) => i.delta < 0)
            : lossList.length > 0
              ? lossList
              : gainList;
      for (const ci of focusItems) {
        const pl = curGame.players.find((p) => p.id === ci.playerId);
        if (pl?.teamId) focusTeamIds.add(pl.teamId);
      }
    }

    if (focusTeamIds.size === 0) return [];
    return actionBonds.filter((it) => it.teamId && focusTeamIds.has(it.teamId));
  };

  const flushDeferredFeedback = () => {
    if (deferredLogsRef.current.length > 0) {
      const pendingLogs = deferredLogsRef.current;
      deferredLogsRef.current = [];
      const merged = mergeLogsUnique(pendingLogs, lastVisibleLogsRef.current);
      lastVisibleLogsRef.current = merged;
    }
    if (animQueueRef.current.length === 0 && !isPlayingRef.current) {
      lastVisibleLogsRef.current = gameRef.current.logs;
      frozenLogsRef.current = null;
      setFrozenLogs(null);
    }
    const pendingBroadcast = deferredBroadcastRef.current;
    deferredBroadcastRef.current = null;
    if (pendingBroadcast) {
      showPublicBroadcast(pendingBroadcast);
    }
    const holdingBigStage =
      isBigStagePlayingRef.current ||
      Boolean(pendingBroadcast && isBigStageBroadcast(pendingBroadcast));
    let embeddedBondIds: Set<string> | undefined;
    if (!holdingBigStage) {
      setVisualCashMap({});
      setVisualBondEnergyMap({});
      if (deferredCashRef.current.length > 0) {
        const pendingItems = deferredCashRef.current;
        deferredCashRef.current = [];
        const inlineBonds = extractTeamBondChargeItems(
          deferredPassiveTriggersRef.current,
          pendingItems
        );
        if (inlineBonds.length > 0) {
          embeddedBondIds = new Set(inlineBonds.map((b) => b.id));
        }
        showCashFeedback(pendingItems, false, inlineBonds);
      }
      if (deferredPassiveTriggersRef.current.length > 0) {
        const pendingPassives = deferredPassiveTriggersRef.current;
        deferredPassiveTriggersRef.current = [];
        emitPassiveTriggers(pendingPassives, embeddedBondIds);
      }
    }
  };
  const currentPlayingRef = useRef<{
    seq: number;
    cashItems?: CashChangeItem[];
    passiveTriggers?: PassiveTriggerItem[];
    tollEvent?: TollEvent;
    broadcast?: PublicBroadcast;
    pendingLogs?: GameLogEntry[];
  } | null>(null);
  const deferredCashRef = useRef<CashChangeItem[]>([]);
  const deferredPassiveTriggersRef = useRef<PassiveTriggerItem[]>([]);
  const deferredExtraGainRef = useRef<CashChangeItem[]>([]);
  const deferredBroadcastRef = useRef<PublicBroadcast | null>(null);
  const animQueueRef = useRef<
    Array<{
      seq: number;
      actorId: string;
      actorName: string;
      actorEmoji: string;
      actorAvatarImage?: string;
      actorColor: string;
      finalVal?: number;
      diceValues?: number[];
      kind: DiceAnimPayload['kind'];
      subtitle?: string;
      path: string[];
      chosenCornerId?: string;
      specialMoves?: SpecialMoveVisual[];
      starScan?: StarScanPlan;
      cashItems?: CashChangeItem[];
      passiveTriggers?: PassiveTriggerItem[];
      tollEvent?: TollEvent;
      broadcast?: PublicBroadcast;
      pendingLogs?: GameLogEntry[];
    }>
  >([]);

  const emitPassiveTriggers = (items: PassiveTriggerItem[], embeddedBondIds?: Set<string>) => {
    if (!items || items.length === 0) return;
    const teamBondOn = isTeamBondEnabledFor(gameRef.current);
    const badgeOwners = new Map<
      string,
      { sourceKind: PassiveTriggerItem['sourceKind']; sourceId: PassiveTriggerItem['sourceId'] }
    >();
    const teamDeltaMap = new Map<TeamId, { delta: number; energyAfter: number; lastId: string }>();
    for (const it of items) {
      if (it.sourceKind === 'team_bond' && !teamBondOn) continue;
      badgeOwners.set(it.playerId, { sourceKind: it.sourceKind, sourceId: it.sourceId });
      if (it.sourceKind === 'team_bond' && it.sourceId === 'team_bond' && it.teamId && it.bondDelta) {
        const prevEntry = teamDeltaMap.get(it.teamId);
        teamDeltaMap.set(it.teamId, {
          delta: (prevEntry?.delta ?? 0) + it.bondDelta,
          energyAfter: it.bondEnergyAfter ?? prevEntry?.energyAfter ?? 0,
          lastId: it.id,
        });
      }
    }
    for (const [tid, info] of teamDeltaMap.entries()) {
      const pulseKey = `${info.lastId}_${Date.now()}`;
      setBondPulseByTeam((prev) => ({
        ...prev,
        [tid]: { delta: info.delta, energyAfter: info.energyAfter, key: pulseKey },
      }));
      const oldPulseTimer = bondPulseTimersRef.current[tid];
      if (oldPulseTimer) clearTimeout(oldPulseTimer);
      bondPulseTimersRef.current[tid] = setTimeout(() => {
        delete bondPulseTimersRef.current[tid];
        setBondPulseByTeam((prev) => {
          if (!prev[tid] || prev[tid]?.key !== pulseKey) return prev;
          const copy = { ...prev };
          delete copy[tid];
          return copy;
        });
      }, 1800);
    }
    if (badgeOwners.size > 0) {
      setHighlightedPassivePlayers((prev) => {
        const next = { ...prev };
        for (const [pid, meta] of badgeOwners.entries()) {
          next[pid] = meta;
        }
        return next;
      });
      for (const pid of badgeOwners.keys()) {
        const oldTimer = passiveBadgeTimersRef.current[pid];
        if (oldTimer) clearTimeout(oldTimer);
        passiveBadgeTimersRef.current[pid] = setTimeout(() => {
          delete passiveBadgeTimersRef.current[pid];
          setHighlightedPassivePlayers((prev) => {
            if (!(pid in prev)) return prev;
            const copy = { ...prev };
            delete copy[pid];
            return copy;
          });
        }, 1600);
      }
    }

    const toastItems = items.filter((it) => {
      if (it.displayMode !== 'toast') return false;
      if (it.sourceKind === 'team_bond') {
        if (!teamBondOn) return false;
        // 已被同帧扣款/进账/过路费卡二合一内嵌的充能（且未满 100%）不再重复弹左下角 Toast
        if (
          it.sourceId === 'team_bond' &&
          embeddedBondIds?.has(it.id) &&
          (it.bondEnergyAfter ?? 0) < TEAM_BOND_MAX_ENERGY
        ) {
          return false;
        }
      }
      return true;
    });
    if (toastItems.length === 0) return;

    const prepared: ActivePassiveToast[] = toastItems.map((it) => ({
      ...it,
      instanceId: `${it.id}_${Math.random().toString(36).slice(2, 6)}`,
    }));
    // 消失计时交由下方 effect 统一调度：有互动弹窗时先挂起，待弹窗关闭回到棋盘后再展示并计时
    setActivePassiveToasts((prev) => [...prev, ...prepared].slice(-3));
  };

  const clearAnimTimers = () => {
    animTimersRef.current.forEach((t) => clearTimeout(t));
    animTimersRef.current = [];
  };

  const showTollEffect = (event: TollEvent, inlineBondItems: PassiveTriggerItem[] = []) => {
    if (tollTimerRef.current) clearTimeout(tollTimerRef.current);
    if (lossOverlayTimerRef.current) clearTimeout(lossOverlayTimerRef.current);
    setLossOverlayItems([]);
    setBondBannerNotices([]);
    setBondLossNotices(isTeamBondEnabledFor(gameRef.current) ? inlineBondItems : []);
    setActiveTollEvent(event);
    if (event.ownerId === mySlotId) {
      soundService.playCoin();
    } else {
      soundService.playLoseCoins();
    }
    tollTimerRef.current = setTimeout(() => {
      setActiveTollEvent(null);
      setBondLossNotices([]);
    }, 3000);
  };

  const showCashBannerFor = (
    list: CashChangeItem[],
    durationMs: number,
    inlineBondItems: PassiveTriggerItem[] = []
  ) => {
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    setCashBannerItems(list);
    setBondBannerNotices(isTeamBondEnabledFor(gameRef.current) ? inlineBondItems : []);
    soundService.playCoin();
    bannerTimerRef.current = setTimeout(() => {
      setCashBannerItems([]);
      setBondBannerNotices([]);
    }, durationMs);
  };

  const showCashFeedback = (
    items: CashChangeItem[],
    hasToll = false,
    inlineBondItems: PassiveTriggerItem[] = []
  ) => {
    if (!items || items.length === 0) return;
    if (badgeTimerRef.current) clearTimeout(badgeTimerRef.current);

    const summary: Record<string, { delta: number; reason: string }> = {};
    for (const it of items) {
      if (!summary[it.playerId]) {
        summary[it.playerId] = { delta: it.delta, reason: it.reason };
      } else {
        summary[it.playerId].delta += it.delta;
        summary[it.playerId].reason = `${summary[it.playerId].reason} / ${it.reason}`;
      }
    }
    setPlayerCashBadges(summary);
    badgeTimerRef.current = setTimeout(() => {
      setPlayerCashBadges({});
    }, 3200);

    // 抵债变卖与还债内部分录由专属公共播报呈现，不误触发绿色“恭喜进账”大横幅
    const nonDebtItems = items.filter(
      (i) => !i.reason.startsWith('折价变卖') && i.reason !== '还清债务'
    );
    const lossList = nonDebtItems.filter((i) => i.delta < 0);
    const gainList = nonDebtItems.filter((i) => i.delta > 0);
    const myItems = mySlotId ? nonDebtItems.filter((i) => i.playerId === mySlotId) : [];
    const myNet = myItems.reduce((sum, i) => sum + i.delta, 0);
    const safeBondItems = isTeamBondEnabledFor(gameRef.current) ? inlineBondItems : [];

    if (hasToll) {
      if (safeBondItems.length > 0) {
        setBondLossNotices((prev) => (prev.length > 0 ? prev : safeBondItems));
      }
      // 同一步路过起点领补贴又踩他人领地付过路费时，先记录起点补贴，待过路费卡片收起后顺延提示
      const extraGains = myItems.filter((i) => i.delta > 0 && !i.reason.includes('过路费'));
      if (extraGains.length > 0) {
        deferredExtraGainRef.current = extraGains;
      }
      return;
    }

    if (myNet > 0) {
      if (lossOverlayTimerRef.current) clearTimeout(lossOverlayTimerRef.current);
      if (tollTimerRef.current) clearTimeout(tollTimerRef.current);
      setActiveTollEvent(null);
      setLossOverlayItems([]);
      setBondLossNotices([]);
      const myGains = myItems.filter((i) => i.delta > 0);
      showCashBannerFor(myGains.length > 0 ? myGains : gainList, 2500, safeBondItems);
    } else if (myNet < 0 || lossList.length > 0) {
      if (lossOverlayTimerRef.current) clearTimeout(lossOverlayTimerRef.current);
      if (tollTimerRef.current) clearTimeout(tollTimerRef.current);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      setActiveTollEvent(null);
      setCashBannerItems([]);
      setBondBannerNotices([]);
      const myLosses = myItems.filter((i) => i.delta < 0);
      setLossOverlayItems(myNet < 0 && myLosses.length > 0 ? myLosses : lossList);
      setBondLossNotices(safeBondItems);
      soundService.playLoseCoins();
      lossOverlayTimerRef.current = setTimeout(() => {
        setLossOverlayItems([]);
        setBondLossNotices([]);
      }, 2400);
    } else if (gainList.length > 0) {
      setBondLossNotices([]);
      showCashBannerFor(gainList, 2500, safeBondItems);
    }
  };

  const clearActiveBroadcastAndDuel = () => {
    if (broadcastTimerRef.current) {
      clearTimeout(broadcastTimerRef.current);
      broadcastTimerRef.current = null;
    }
    if (duelOutroTimerRef.current) {
      clearTimeout(duelOutroTimerRef.current);
      duelOutroTimerRef.current = null;
    }
    pendingPostUltimateBroadcastRef.current = null;
    isBigStagePlayingRef.current = false;
    setDuelOutro(null);
    setActiveBroadcast(null);
  };

  const dismissBountyReveal = useCallback(() => {
    if (bountyRevealTimerRef.current) {
      clearTimeout(bountyRevealTimerRef.current);
      bountyRevealTimerRef.current = null;
    }
    if (bountySpotlightTimerRef.current) {
      clearTimeout(bountySpotlightTimerRef.current);
      bountySpotlightTimerRef.current = null;
    }
    setActiveBountyReveal(null);
    setBountySpotlight(null);
  }, []);

  const presentBroadcastNow = (b: PublicBroadcast) => {
    if (broadcastTimerRef.current) clearTimeout(broadcastTimerRef.current);
    if (isBigStageBroadcast(b)) {
      isBigStagePlayingRef.current = true;
    }
    setActiveBroadcast(b);
    if (b.teamBondUltimateSummary) {
      if (b.teamBondUltimateSummary.kind === 'assault') {
        soundService.playUltimateAssault();
      } else if (b.teamBondUltimateSummary.kind === 'aegis') {
        soundService.playUltimateAegis();
      } else {
        soundService.playUltimateDividend();
      }
    } else if (b.battleSummary) {
      const bs = b.battleSummary;
      if (bs.winnerId === null) {
        soundService.playStar();
      } else {
        const tb = bs.teamBattle;
        const myPlayerObj = mySlotId
          ? gameRef.current.players.find((p) => p.id === mySlotId)
          : undefined;
        const winTeamId =
          tb?.isFixedTeamDuel && tb.winningSide
            ? tb.winningSide === 'attacker'
              ? tb.attackerTeamId
              : tb.defenderTeamId
            : undefined;
        const onWinningSide = tb
          ? tb.winningSide === 'attacker'
            ? mySlotId === bs.attackerId ||
              mySlotId === tb.attackerAllyId ||
              Boolean(winTeamId && myPlayerObj?.teamId === winTeamId)
            : mySlotId === bs.defenderId ||
              mySlotId === tb.defenderAllyId ||
              Boolean(winTeamId && myPlayerObj?.teamId === winTeamId)
          : bs.winnerId === mySlotId;
        const participated = Boolean(
          mySlotId &&
            (bs.attackerId === mySlotId ||
              bs.defenderId === mySlotId ||
              tb?.attackerAllyId === mySlotId ||
              tb?.defenderAllyId === mySlotId ||
              Boolean(
                tb?.isFixedTeamDuel &&
                  myPlayerObj?.teamId &&
                  (myPlayerObj.teamId === tb.attackerTeamId ||
                    myPlayerObj.teamId === tb.defenderTeamId)
              ))
        );
        const isMyDefeat = participated && !onWinningSide;
        if (isMyDefeat) {
          soundService.playBattleDefeat();
        } else {
          soundService.playBattleVictory();
        }
      }
    } else if (b.killMountSummary || (b.powerUpSummary && b.powerUpSummary.delta < 0)) {
      soundService.playLoseCoins();
    } else if (b.cashRaidSummary) {
      soundService.playCoin();
    } else if (isBigStageBroadcast(b)) {
      soundService.playStar();
    }
  };

  const showPublicBroadcast = (b: PublicBroadcast) => {
    // 若同时带有合体技全屏秀与决斗结果（如无拼点联合突袭），先播合体技大招，再无缝切入 3D 决斗结果舞台
    if (b.teamBondUltimateSummary && b.battleSummary) {
      pendingPostUltimateBroadcastRef.current = {
        ...b,
        teamBondUltimateSummary: undefined,
      };
      presentBroadcastNow({
        ...b,
        battleSummary: undefined,
      });
      return;
    }
    const bs = b.battleSummary;
    if (
      bs &&
      bs.defenderDice !== undefined &&
      bs.attackerDice !== undefined &&
      bs.attackerBasePower !== undefined &&
      bs.defenderBasePower !== undefined
    ) {
      if (duelOutroTimerRef.current) clearTimeout(duelOutroTimerRef.current);
      isBigStagePlayingRef.current = true;
      const latestPlayers = gameRef.current.players;
      const atk = latestPlayers.find((p) => p.id === bs.attackerId);
      const def = latestPlayers.find((p) => p.id === bs.defenderId);
      setDuelOutro({
        seq: b.seq,
        attackerId: bs.attackerId,
        attackerName: atk?.name ?? b.actorName,
        attackerEmoji: atk?.avatarEmoji ?? b.actorEmoji,
        attackerAvatarImage: atk?.avatarImage ?? b.actorAvatarImage,
        attackerColor: atk?.color ?? '#E11D48',
        attackerTeamId:
          bs.attackerTeamId ??
          bs.teamBattle?.attackerTeamId ??
          (gameRef.current.config.teamMode === 'fixed_2v2' ? atk?.teamId : undefined),
        attackerAnimalId: bs.attackerAnimalId,
        attackerBasePower: bs.attackerBasePower,
        attackerDice: bs.attackerDice,
        defenderId: bs.defenderId,
        defenderName: def?.name ?? '防守方',
        defenderEmoji: def?.avatarEmoji ?? '🐾',
        defenderAvatarImage: def?.avatarImage,
        defenderColor: def?.color ?? '#2563EB',
        defenderTeamId:
          bs.defenderTeamId ??
          bs.teamBattle?.defenderTeamId ??
          (gameRef.current.config.teamMode === 'fixed_2v2' ? def?.teamId : undefined),
        defenderAnimalId: bs.defenderAnimalId,
        defenderBasePower: bs.defenderBasePower,
        defenderDice: bs.defenderDice,
        attackerDiceRerollFrom: bs.attackerDiceRerollFrom,
        attackerDiceMult: bs.attackerDiceMult,
        defenderDiceRerollFrom: bs.defenderDiceRerollFrom,
        defenderDiceMult: bs.defenderDiceMult,
        attackerPower: bs.attackerPower,
        defenderPower: bs.defenderPower,
        bondAssaultBonus: bs.bondAssaultBonus,
        teamBattle: bs.teamBattle,
      });
      // 先在拼点台播完守方真骰子翻滚 + 定格对比（若最后投骰者触发了赌神重掷则延长演出时间），再拉起 3D 决斗结果大舞台
      const lastRolledHasReroll = bs.teamBattle?.defenderAllyAnimalId
        ? bs.teamBattle.defenderAllyDiceRerollFrom !== undefined
        : bs.defenderDiceRerollFrom !== undefined;
      duelOutroTimerRef.current = setTimeout(() => {
        setDuelOutro(null);
        duelOutroTimerRef.current = null;
        presentBroadcastNow(b);
      }, lastRolledHasReroll ? 2250 : 1480);
      return;
    }
    presentBroadcastNow(b);
  };

  const dismissActiveBroadcast = () => {
    if (broadcastTimerRef.current) {
      clearTimeout(broadcastTimerRef.current);
      broadcastTimerRef.current = null;
    }
    const chained = pendingPostUltimateBroadcastRef.current;
    if (chained) {
      pendingPostUltimateBroadcastRef.current = null;
      showPublicBroadcast(chained);
      return;
    }
    isBigStagePlayingRef.current = false;
    setActiveBroadcast(null);
  };

  // 组件卸载时统一清理定时器与队列
  useEffect(() => {
    return () => {
      clearAnimTimers();
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      if (tollTimerRef.current) clearTimeout(tollTimerRef.current);
      if (lossOverlayTimerRef.current) clearTimeout(lossOverlayTimerRef.current);
      if (broadcastTimerRef.current) clearTimeout(broadcastTimerRef.current);
      if (duelOutroTimerRef.current) clearTimeout(duelOutroTimerRef.current);
      if (badgeTimerRef.current) clearTimeout(badgeTimerRef.current);
      if (bountyRevealTimerRef.current) clearTimeout(bountyRevealTimerRef.current);
      if (bountySpotlightTimerRef.current) clearTimeout(bountySpotlightTimerRef.current);
      for (const pt of passiveToastTimersRef.current.values()) clearTimeout(pt);
      passiveToastTimersRef.current.clear();
      for (const bt of Object.values(passiveBadgeTimersRef.current)) clearTimeout(bt);
      passiveBadgeTimersRef.current = {};
      for (const bpt of Object.values(bondPulseTimersRef.current)) {
        if (bpt) clearTimeout(bpt);
      }
      bondPulseTimersRef.current = {};
      pendingBountyRef.current = null;
      animQueueRef.current = [];
      deferredCashRef.current = [];
      deferredPassiveTriggersRef.current = [];
      deferredBroadcastRef.current = null;
      pendingPostUltimateBroadcastRef.current = null;
      deferredLogsRef.current = [];
      frozenLogsRef.current = null;
      currentPlayingRef.current = null;
      isPlayingRef.current = false;
      submittedStateLockRef.current = null;
      actionLockRef.current = false;
    };
  }, []);

  const playNextInQueue = () => {
    clearAnimTimers();
    const item = animQueueRef.current.shift();
    if (!item) {
      isPlayingRef.current = false;
      currentPlayingRef.current = null;
      setDiceAnim(null);
      setVisualPositions({});
      setActiveStepNodeId(null);
      setAnimActorId(null);
      setStepProgress(null);
      setStarScanUi(null);
      setActiveFlightMoves(null);
      setFlightFocusNodeId(null);
      setIsAnimating(false);
      const stillInChance =
        phaseRef.current === 'CHANCE_DRAW' || phaseRef.current === 'CHANCE_DISPLAY';
      if (!stillInChance) {
        flushDeferredFeedback();
      }
      return;
    }

    isPlayingRef.current = true;
    currentPlayingRef.current = item;
    setIsAnimating(true);
    setAnimActorId(item.actorId);
    const timers = animTimersRef.current;

    // 当正在演出 AI / 托管玩家动作时，同步按房主设定的 AI 倍速缩减步进延时
    const latestGame = gameRef.current;
    const actorObj = latestGame.players.find((p) => p.id === item.actorId);
    const aiSpeed = latestGame.config.aiSpeed ?? 1;
    const speedFactor =
      actorObj && (actorObj.isAI || actorObj.autoManaged)
        ? aiSpeed === 3
          ? 0.34
          : aiSpeed === 2
            ? 0.58
            : aiSpeed === 1.5
              ? 0.72
              : 1
        : 1;
    const scaleMs = (ms: number, floor = 60) => Math.max(floor, Math.round(ms * speedFactor));

    const finishCurrentItem = () => {
      const finishedCash = item.cashItems ?? currentPlayingRef.current?.cashItems;
      const finishedPassives = item.passiveTriggers ?? currentPlayingRef.current?.passiveTriggers;
      const finishedToll = item.tollEvent ?? currentPlayingRef.current?.tollEvent;
      const finishedBroadcast = item.broadcast ?? currentPlayingRef.current?.broadcast;
      const finishedLogs = item.pendingLogs ?? currentPlayingRef.current?.pendingLogs;
      currentPlayingRef.current = null;
      setDiceAnim(null);
      setActiveStepNodeId(null);
      setStepProgress(null);
      setStarScanUi(null);
      setActiveFlightMoves(null);
      setFlightFocusNodeId(null);

      // 棋子走步落地后再同步释放这一步产生的战况日志，避免半路提前剧透结果
      if (finishedLogs && finishedLogs.length > 0) {
        const merged = mergeLogsUnique(finishedLogs, lastVisibleLogsRef.current);
        lastVisibleLogsRef.current = merged;
        if (animQueueRef.current.length > 0) {
          frozenLogsRef.current = merged;
          setFrozenLogs(merged);
        } else {
          frozenLogsRef.current = null;
          setFrozenLogs(null);
        }
      } else if (animQueueRef.current.length === 0) {
        lastVisibleLogsRef.current = gameRef.current.logs;
        frozenLogsRef.current = null;
        setFrozenLogs(null);
      }

      const finishedBondItems = extractTeamBondChargeItems(
        finishedPassives,
        finishedCash,
        finishedToll
      );

      if (finishedToll) {
        showTollEffect(finishedToll, finishedBondItems);
      }

      if (finishedBroadcast) {
        showPublicBroadcast(finishedBroadcast);
      }

      const willPlayBigStageAfterStep =
        Boolean(finishedBroadcast && isBigStageBroadcast(finishedBroadcast)) ||
        isBigStagePlayingRef.current;

      let embeddedBondIds: Set<string> | undefined;
      if (finishedToll && finishedBondItems.length > 0) {
        embeddedBondIds = new Set(finishedBondItems.map((b) => b.id));
      }

      // 棋子走完落地，若本步同时触发了 3D 大舞台播报（如擂台/掠夺），先保留资金锁待 3D 舞台关闭后再弹扣款/进账提示
      if (finishedCash && finishedCash.length > 0) {
        if (willPlayBigStageAfterStep && !finishedToll) {
          deferredCashRef.current.push(...finishedCash);
        } else {
          setVisualCashMap((prev) => {
            const copy = { ...prev };
            const curGame = gameRef.current;
            const sharedWalletActive =
              (curGame.config.teamMode === 'fixed_2v2' || curGame.config.teamMode === 'boss_hunt') &&
              curGame.config.teamEconomyMode === 'shared_wallet';
            const clearedIds = new Set<string>();
            for (const c of finishedCash) {
              clearedIds.add(c.playerId);
              if (sharedWalletActive) {
                const actor = curGame.players.find((x) => x.id === c.playerId);
                if (actor?.teamId && actor.factionRole !== 'boss') {
                  for (const m of curGame.players) {
                    if (m.teamId === actor.teamId && m.factionRole !== 'boss' && !m.bankrupt) {
                      clearedIds.add(m.id);
                    }
                  }
                }
              }
            }
            for (const pid of clearedIds) {
              const sameTeamIds = new Set<string>([pid]);
              if (sharedWalletActive) {
                const target = curGame.players.find((x) => x.id === pid);
                if (target?.teamId && target.factionRole !== 'boss') {
                  for (const m of curGame.players) {
                    if (m.teamId === target.teamId && m.factionRole !== 'boss' && !m.bankrupt) {
                      sameTeamIds.add(m.id);
                    }
                  }
                }
              }
              let matchingChange: CashChangeItem | undefined;
              for (let idx = finishedCash.length - 1; idx >= 0; idx--) {
                const candidate = finishedCash[idx];
                if (sameTeamIds.has(candidate.playerId)) {
                  matchingChange = candidate;
                  break;
                }
              }
              const stillQueued = animQueueRef.current.some((q) =>
                q.cashItems?.some((qi) => sameTeamIds.has(qi.playerId))
              );
              if (stillQueued && matchingChange) {
                copy[pid] = matchingChange.balanceAfter;
              } else {
                delete copy[pid];
              }
            }
            return copy;
          });
          if (finishedBondItems.length > 0) {
            embeddedBondIds = new Set(finishedBondItems.map((b) => b.id));
          }
          showCashFeedback(finishedCash, Boolean(finishedToll), finishedBondItems);
        }
      }

      if (finishedPassives && finishedPassives.length > 0) {
        if (willPlayBigStageAfterStep) {
          deferredPassiveTriggersRef.current.push(...finishedPassives);
        } else {
          const teamIdsToClear = new Set<TeamId>();
          for (const pt of finishedPassives) {
            if (pt.sourceKind === 'team_bond' && pt.teamId) {
              teamIdsToClear.add(pt.teamId);
            }
          }
          if (teamIdsToClear.size > 0) {
            setVisualBondEnergyMap((prev) => {
              const copy = { ...prev };
              for (const tid of teamIdsToClear) {
                delete copy[tid];
              }
              return copy;
            });
          }
          emitPassiveTriggers(finishedPassives, embeddedBondIds);
        }
      }

      const involvedIds = new Set<string>([item.actorId]);
      if (item.specialMoves) {
        for (const sm of item.specialMoves) {
          involvedIds.add(sm.playerId);
          if (sm.partnerId) involvedIds.add(sm.partnerId);
        }
      }
      setVisualPositions((prev) => {
        const copy = { ...prev };
        for (const pid of involvedIds) {
          const nextForPid = animQueueRef.current.find(
            (q) =>
              q.actorId === pid ||
              q.specialMoves?.some((sm) => sm.playerId === pid || sm.partnerId === pid)
          );
          if (nextForPid) {
            const matchedSm = nextForPid.specialMoves?.find(
              (sm) => sm.playerId === pid || sm.partnerId === pid
            );
            const nextStart =
              nextForPid.actorId === pid
                ? nextForPid.kind === 'start'
                  ? 'n_start'
                  : nextForPid.path[0] ?? matchedSm?.fromNodeId
                : matchedSm?.playerId === pid
                  ? matchedSm.fromNodeId
                  : matchedSm?.partnerFromNodeId;
            if (nextStart) {
              copy[pid] = nextStart;
              continue;
            }
          }
          delete copy[pid];
        }
        return copy;
      });
      if (animQueueRef.current.length > 0) {
        timers.push(setTimeout(() => playNextInQueue(), scaleMs(450, 120)));
      } else {
        playNextInQueue();
      }
    };

    const runStarScanThenFinish = (plan: StarScanPlan) => {
      const dirLabel = plan.starColor === 'blue' ? '前方' : '后方';
      const starBadge = plan.starColor === 'blue' ? '🔵 蓝星雷达' : '🟡 黄星雷达';
      const totalAnimalSteps = Math.max(1, plan.animalSearchPath.length - 1);
      const aDef = getAnimalDef(plan.animalId);
      let elapsed = 0;

      // 阶段 1：一格格亮光扫寻前面/后面的最近玩家，并高光锁定该玩家
      const pPath = plan.playerSearchPath.length > 0 ? plan.playerSearchPath : [plan.refPlayerPos];
      pPath.forEach((nid, idx) => {
        timers.push(
          setTimeout(() => {
            const isFound = idx === pPath.length - 1;
            if (isFound) soundService.playCoin();
            setStarScanUi({
              starColor: plan.starColor,
              stage: 'find_player',
              refPlayerId: plan.refPlayerId,
              refPlayerName: plan.refPlayerName,
              refPlayerEmoji: plan.refPlayerEmoji,
              refPlayerAvatarImage: plan.refPlayerAvatarImage,
              refPlayerPos: plan.refPlayerPos,
              litNodeIds: pPath.slice(0, idx + 1),
              headNodeId: nid,
              targetTileId: plan.targetTileId,
              animalId: plan.animalId,
              stepIdx: 0,
              totalAnimalSteps,
              bannerText: isFound
                ? `${starBadge}：已锁定你${dirLabel}的玩家【${
                    plan.refPlayerId === mySlotId ? '我' : plan.refPlayerName
                  }】！准备从位置向${dirLabel}找动物...`
                : `${starBadge}：正在搜寻你${dirLabel}的玩家...`,
            });
          }, elapsed)
        );
        elapsed += 140;
      });
      elapsed += 650;

      // 阶段 2：从基准玩家当前格起，一格一格往前/后寻找动物
      const aPath = plan.animalSearchPath;
      for (let i = 1; i < aPath.length; i++) {
        const nid = aPath[i];
        const litSlice = aPath.slice(0, i + 1);
        const stepNo = i;
        timers.push(
          setTimeout(() => {
            soundService.playSpinTick(stepNo);
            setStarScanUi({
              starColor: plan.starColor,
              stage: 'scan_animals',
              refPlayerId: plan.refPlayerId,
              refPlayerName: plan.refPlayerName,
              refPlayerEmoji: plan.refPlayerEmoji,
              refPlayerAvatarImage: plan.refPlayerAvatarImage,
              refPlayerPos: plan.refPlayerPos,
              litNodeIds: litSlice,
              headNodeId: nid,
              targetTileId: plan.targetTileId,
              animalId: plan.animalId,
              stepIdx: stepNo,
              totalAnimalSteps,
              bannerText: `🔍 从【${
                plan.refPlayerId === mySlotId ? '我' : plan.refPlayerName
              }】向${dirLabel}搜寻：第 ${stepNo} / ${totalAnimalSteps} 格`,
            });
          }, elapsed)
        );
        elapsed += 250;
      }

      // 阶段 3：扫中终点动物格，爆裂高亮锁定 950ms 再出互动弹窗
      timers.push(
        setTimeout(() => {
          soundService.playStar();
          setStarScanUi({
            starColor: plan.starColor,
            stage: 'locked',
            refPlayerId: plan.refPlayerId,
            refPlayerName: plan.refPlayerName,
            refPlayerEmoji: plan.refPlayerEmoji,
            refPlayerAvatarImage: plan.refPlayerAvatarImage,
            refPlayerPos: plan.refPlayerPos,
            litNodeIds: aPath,
            headNodeId: plan.targetTileId,
            targetTileId: plan.targetTileId,
            animalId: plan.animalId,
            stepIdx: totalAnimalSteps,
            totalAnimalSteps,
            bannerText: `🎯 第 ${totalAnimalSteps} 格锁定【${aDef.name}】（攻 ${aDef.attack}）！`,
          });
        }, elapsed)
      );
      timers.push(setTimeout(finishCurrentItem, elapsed + 950));
    };

    const completeAfterMoves = () => {
      if (item.starScan) {
        runStarScanThenFinish(item.starScan);
      } else {
        finishCurrentItem();
      }
    };

    const specialMoves = item.specialMoves ?? [];
    const runSpecialMovesThen = (idx: number, done: () => void) => {
      if (idx >= specialMoves.length) {
        done();
        return;
      }
      const sm = specialMoves[idx];
      // 先把镜头给到起飞/换位起点棋子停留看清，再开启 >=2s 的抛物线飞行，最后落地停稳
      const preFocusWait = Math.max(650, scaleMs(900, 650));
      const flyDur = Math.max(2100, scaleMs(sm.kind === 'swap' ? 2550 : 2350, 2100));
      const settleWait = Math.max(380, scaleMs(520, 380));

      setVisualPositions((prev) => ({
        ...prev,
        [sm.playerId]: sm.fromNodeId,
        ...(sm.partnerId && sm.partnerFromNodeId ? { [sm.partnerId]: sm.partnerFromNodeId } : {}),
      }));
      setActiveStepNodeId(sm.fromNodeId);
      setFlightFocusNodeId(sm.fromNodeId);

      // 阶段 1：先给镜头到它（起点聚焦停留） -> 阶段 2：开启 >=2s 抛物线飞行并缓缓跟拍飞向落点
      timers.push(
        setTimeout(() => {
          soundService.playStar();
          setActiveFlightMoves([
            {
              id: `${item.seq}_fly_${idx}`,
              kind: sm.kind,
              playerId: sm.playerId,
              fromNodeId: sm.fromNodeId,
              toNodeId: sm.toNodeId,
              label: sm.label,
              partnerId: sm.partnerId,
              partnerFromNodeId: sm.partnerFromNodeId,
              partnerToNodeId: sm.partnerToNodeId,
              durationMs: flyDur,
            },
          ]);
          timers.push(
            setTimeout(() => {
              setFlightFocusNodeId(sm.toNodeId);
            }, 340)
          );
          // 阶段 3：飞行结束落地停稳后再切下一步或下一人
          timers.push(
            setTimeout(() => {
              setActiveFlightMoves(null);
              setVisualPositions((prev) => ({
                ...prev,
                [sm.playerId]: sm.toNodeId,
                ...(sm.partnerId && sm.partnerToNodeId
                  ? { [sm.partnerId]: sm.partnerToNodeId }
                  : {}),
              }));
              setActiveStepNodeId(sm.toNodeId);
              soundService.playCoin();
              timers.push(
                setTimeout(() => runSpecialMovesThen(idx + 1, done), settleWait)
              );
            }, flyDur)
          );
        }, preFocusWait)
      );
    };

    const completeMovementOrScan = () => {
      if (specialMoves.length > 0) {
        runSpecialMovesThen(0, completeAfterMoves);
      } else {
        completeAfterMoves();
      }
    };

    // 从 pathTaken 中剥离末尾与 specialMoves 重合的直接跳转段，使前半段先走格、到达起飞格再腾空飞跃
    const walkPath = [...item.path];
    if (specialMoves.length > 0 && walkPath.length >= 2) {
      for (let idx = specialMoves.length - 1; idx >= 0; idx--) {
        const sm = specialMoves[idx];
        if (
          walkPath.length >= 2 &&
          walkPath[walkPath.length - 1] === sm.toNodeId &&
          walkPath[walkPath.length - 2] === sm.fromNodeId
        ) {
          walkPath.pop();
        }
      }
    }

    // 初始化所有涉及 specialMoves 棋子的视觉起点，防止开飞前先闪烁到终点
    if (specialMoves.length > 0) {
      setVisualPositions((prev) => {
        const next = { ...prev };
        for (const sm of specialMoves) {
          if (sm.playerId !== item.actorId || walkPath.length <= 1) {
            next[sm.playerId] = sm.fromNodeId;
          }
          if (sm.partnerId && sm.partnerFromNodeId) {
            next[sm.partnerId] = sm.partnerFromNodeId;
          }
        }
        return next;
      });
    }

    // 抽卡/机关纯位移或仅星辰扫描（无骰子点数）
    if (!item.finalVal) {
      if (walkPath.length <= 1) {
        completeMovementOrScan();
        return;
      }
      const startNode = walkPath[0];
      if (startNode) {
        setVisualPositions((prev) => ({ ...prev, [item.actorId]: startNode }));
        setActiveStepNodeId(startNode);
      }
      setStepProgress({ current: 0, total: walkPath.length - 1 });
      const stepDelay = scaleMs(440, 230);
      setStepDurationMs(stepDelay);
      const stepOffset = scaleMs(140, 60);
      for (let i = 1; i < walkPath.length; i++) {
        const nodeId = walkPath[i];
        timers.push(
          setTimeout(() => {
            setVisualPositions((prev) => ({ ...prev, [item.actorId]: nodeId }));
            setActiveStepNodeId(nodeId);
            setStepProgress({ current: i, total: walkPath.length - 1 });
            soundService.playDice();
          }, stepOffset + (i - 1) * stepDelay)
        );
      }
      const endAt =
        stepOffset +
        (walkPath.length - 1) * stepDelay +
        (specialMoves.length > 0 ? scaleMs(180, 60) : scaleMs(650, 180));
      timers.push(setTimeout(completeMovementOrScan, endAt));
      return;
    }

    // 掷骰流程：滚骰 -> 清晰定格 -> 隐藏骰子 -> 明快走步 -> 落脚停稳（随 AI 倍速自适应缩放）
    const initNode = item.kind === 'start' ? 'n_start' : walkPath[0];
    if (initNode) {
      setVisualPositions((prev) => ({ ...prev, [item.actorId]: initNode }));
      if (item.kind !== 'start') setActiveStepNodeId(initNode);
    }
    setStepProgress(null);

    const actorTeamId =
      gameRef.current.config.teamMode === 'fixed_2v2'
        ? gameRef.current.players.find((pl) => pl.id === item.actorId)?.teamId
        : undefined;
    setDiceAnim({
      id: item.seq,
      playerId: item.actorId,
      playerName: item.actorName,
      playerEmoji: item.actorEmoji,
      playerAvatarImage: item.actorAvatarImage,
      playerColor: item.actorColor,
      ...(actorTeamId ? { playerTeamId: actorTeamId } : {}),
      finalValue: item.finalVal,
      diceValues: item.diceValues,
      kind: item.kind,
      stage: 'rolling',
      subtitle: item.subtitle,
    });
    soundService.playDice();

    const rollResultAt = scaleMs(680, 220);
    // 骰子定格亮出最终点数
    timers.push(
      setTimeout(() => {
        setDiceAnim((prev) => (prev && prev.id === item.seq ? { ...prev, stage: 'result' } : prev));
        if (item.kind === 'start' && item.chosenCornerId) {
          const cid = item.chosenCornerId;
          setVisualPositions((prev) => ({ ...prev, [item.actorId]: cid }));
          setActiveStepNodeId(cid);
        }
      }, rollResultAt)
    );

    if (walkPath.length > 1) {
      // 开始走步之前收起骰子弹窗，手机端完全不遮棋盘
      const hideDiceAt = scaleMs(1300, 420);
      const moveStart = scaleMs(1340, 440);
      const stepDelay = scaleMs(460, 240);
      setStepDurationMs(stepDelay);
      timers.push(
        setTimeout(() => {
          setDiceAnim(null);
          setStepProgress({ current: 0, total: walkPath.length - 1 });
        }, hideDiceAt)
      );

      for (let i = 1; i < walkPath.length; i++) {
        const nodeId = walkPath[i];
        timers.push(
          setTimeout(() => {
            setVisualPositions((prev) => ({ ...prev, [item.actorId]: nodeId }));
            setActiveStepNodeId(nodeId);
            setStepProgress({ current: i, total: walkPath.length - 1 });
            soundService.playDice();
          }, moveStart + (i - 1) * stepDelay)
        );
      }

      const endAt =
        moveStart +
        (walkPath.length - 1) * stepDelay +
        (specialMoves.length > 0 ? scaleMs(200, 60) : scaleMs(750, 200));
      timers.push(setTimeout(completeMovementOrScan, endAt));
    } else {
      timers.push(
        setTimeout(() => {
          setDiceAnim(null);
          completeMovementOrScan();
        }, scaleMs(1900, 520))
      );
    }
  };

  useEffect(() => {
    if (panelScrollRef.current) {
      panelScrollRef.current.scrollTop = 0;
    }
  }, [rightTab, inspectPlayerId]);

  // 监听后端每次新的骰子/移动动作、资金变动与全局战斗/大事播报（使用 useLayoutEffect 确保首帧绘制前已锁定起点，不闪到目标点）
  const currentActionSeq = game.lastStep?.actionSeq ?? 0;
  const currentCashSeq = game.recentCashChanges?.seq ?? 0;
  const currentPassiveSeq = game.recentPassiveTriggers?.seq ?? 0;
  const currentBroadcastSeq = game.publicBroadcast?.seq ?? 0;
  useLayoutEffect(() => {
    const lock = submittedStateLockRef.current;
    if (
      lock &&
      (lock.phase !== game.phase ||
        lock.seq !== currentActionSeq ||
        lock.playerIdx !== game.currentPlayerIndex)
    ) {
      submittedStateLockRef.current = null;
    }

    let newlyEnqueued: (typeof animQueueRef.current)[number] | null = null;

    const step = game.lastStep;
    if (step && currentActionSeq && currentActionSeq !== lastSeqRef.current) {
      const finalVal = step.diceValue ?? step.forkDiceValue ?? step.startCornerDiceValue;
      const path = step.pathTaken ?? [];
      const actor = game.players.find((p) => p.id === step.dicePlayerId);
      lastSeqRef.current = currentActionSeq;

      const hasSpecialMoves = Boolean(step.specialMoves && step.specialMoves.length > 0);
      if (actor && (finalVal || path.length > 1 || step.starScan || hasSpecialMoves)) {
        const kind: DiceAnimPayload['kind'] = step.startCornerDiceValue
          ? 'start'
          : step.forkDiceValue
            ? 'fork'
            : 'move';

        const subtitle =
          step.diceSubtitle ??
          (kind === 'start'
            ? step.chosenCornerId
              ? `降落【${START_CORNER_MAP[step.chosenCornerId]?.name ?? ''}】出发！`
              : '幸运高点！请自由挑选一个出发角'
            : undefined);

        const startNode = kind === 'start' ? 'n_start' : path[0];
        if (isPlayingRef.current) {
          setVisualPositions((prev) => {
            const next = { ...prev };
            if (step.specialMoves) {
              for (const sm of step.specialMoves) {
                if (next[sm.playerId] === undefined) next[sm.playerId] = sm.fromNodeId;
                if (sm.partnerId && sm.partnerFromNodeId && next[sm.partnerId] === undefined) {
                  next[sm.partnerId] = sm.partnerFromNodeId;
                }
              }
            }
            if (startNode && next[actor.id] === undefined) {
              next[actor.id] = startNode;
            }
            return next;
          });
        }

        newlyEnqueued = {
          seq: currentActionSeq,
          actorId: actor.id,
          actorName: actor.name,
          actorEmoji: actor.avatarEmoji,
          actorAvatarImage: actor.avatarImage,
          actorColor: actor.color,
          finalVal,
          diceValues: step.diceValues,
          kind,
          subtitle,
          path,
          chosenCornerId: step.chosenCornerId,
          specialMoves: step.specialMoves,
          starScan: step.starScan,
          tollEvent: step.tollEvent,
        };
        animQueueRef.current.push(newlyEnqueued);
      }
    }

    const inChanceModal = game.phase === 'CHANCE_DRAW' || game.phase === 'CHANCE_DISPLAY';
    if (inChanceModal) {
      // 进入抽卡阶段立即彻底注销上一手残留的 3D 播报/拼点定时器，防止出抽卡窗后旧战斗动画死灰复燃
      clearActiveBroadcastAndDuel();
    } else if (newlyEnqueued && (newlyEnqueued.specialMoves?.length || newlyEnqueued.starScan)) {
      // 触发棋盘大飞跃/换位/雷达扫描时同步收起过时播报，避免旧 3D 舞台压在新飞跃动画上方
      clearActiveBroadcastAndDuel();
    }
    const lockVisualCash = (items: CashChangeItem[]) => {
      const sharedWalletActive =
        (game.config.teamMode === 'fixed_2v2' || game.config.teamMode === 'boss_hunt') &&
        game.config.teamEconomyMode === 'shared_wallet';
      const netByPlayer: Record<string, number> = {};
      for (const it of items) {
        netByPlayer[it.playerId] = (netByPlayer[it.playerId] ?? 0) + it.delta;
        if (sharedWalletActive) {
          const actor = game.players.find((x) => x.id === it.playerId);
          if (actor?.teamId && actor.factionRole !== 'boss') {
            for (const m of game.players) {
              if (m.id !== it.playerId && m.teamId === actor.teamId && m.factionRole !== 'boss' && !m.bankrupt) {
                netByPlayer[m.id] = (netByPlayer[m.id] ?? 0) + it.delta;
              }
            }
          }
        }
      }
      setVisualCashMap((prev) => {
        const next = { ...prev };
        for (const [pid, net] of Object.entries(netByPlayer)) {
          if (next[pid] === undefined) {
            const p = game.players.find((x) => x.id === pid);
            if (p) next[pid] = p.cash - net;
          }
        }
        return next;
      });
    };

    const lockVisualBondEnergy = (items: PassiveTriggerItem[]) => {
      if (!isTeamBondEnabledFor(game)) return;
      const deltaByTeam = new Map<TeamId, number>();
      for (const it of items) {
        if (it.sourceKind === 'team_bond' && it.sourceId === 'team_bond' && it.teamId && it.bondDelta) {
          deltaByTeam.set(it.teamId, (deltaByTeam.get(it.teamId) ?? 0) + it.bondDelta);
        }
      }
      if (deltaByTeam.size === 0) return;
      setVisualBondEnergyMap((prev) => {
        const next = { ...prev };
        for (const [tid, totalDelta] of deltaByTeam.entries()) {
          if (next[tid] === undefined) {
            const curEnergy = game.teamBondStates?.[tid]?.energy ?? 0;
            next[tid] = Math.max(0, curEnergy - totalDelta);
          }
        }
        return next;
      });
    };

    const broadcast = game.publicBroadcast;
    let willShowBigStageNow = false;
    if (broadcast && currentBroadcastSeq && currentBroadcastSeq !== lastBroadcastSeqRef.current) {
      lastBroadcastSeqRef.current = currentBroadcastSeq;
      // 新播报到达时彻底清理尚未消失的旧舞台/拼点及未展示的旧暂存播报，
      // 避免新动作需要先播放飞行动画（如送首富飞进魔鬼转盘）时屏幕上还留着或重放之前的打斗 3D 动画
      deferredBroadcastRef.current = null;
      clearActiveBroadcastAndDuel();
      const isAllowedAudience =
        !broadcast.audiencePlayerIds ||
        (mySlotId !== null && broadcast.audiencePlayerIds.includes(mySlotId)) ||
        (isHost &&
          broadcast.audiencePlayerIds.some((aid) =>
            game.players.some((p) => p.id === aid && p.isLocalHuman)
          ));
      if (isAllowedAudience) {
        const linkedSeq = broadcast.linkedActionSeq;
        const targetAnim =
          (linkedSeq && newlyEnqueued?.seq === linkedSeq ? newlyEnqueued : null) ??
          (linkedSeq ? animQueueRef.current.find((q) => q.seq === linkedSeq) : null) ??
          (linkedSeq && currentPlayingRef.current?.seq === linkedSeq ? currentPlayingRef.current : null);

        if (targetAnim) {
          targetAnim.broadcast = broadcast;
        } else if (isPlayingRef.current || animQueueRef.current.length > 0 || inChanceModal) {
          deferredBroadcastRef.current = broadcast;
        } else {
          willShowBigStageNow = isBigStageBroadcast(broadcast);
          showPublicBroadcast(broadcast);
        }
      }
    }

    const passiveTriggers = game.recentPassiveTriggers;
    const hasNewPassives = Boolean(
      passiveTriggers && currentPassiveSeq && currentPassiveSeq !== lastPassiveSeqRef.current
    );
    const framePassives = hasNewPassives ? passiveTriggers!.items : [];
    let frameEmbeddedBondIds: Set<string> | undefined;

    const cashChanges = game.recentCashChanges;
    if (cashChanges && currentCashSeq && currentCashSeq !== lastCashSeqRef.current) {
      lastCashSeqRef.current = currentCashSeq;
      const items = cashChanges.items;
      if (items.length > 0) {
        const linkedSeq = cashChanges.linkedActionSeq;
        const targetAnim =
          (linkedSeq && newlyEnqueued?.seq === linkedSeq ? newlyEnqueued : null) ??
          (linkedSeq ? animQueueRef.current.find((q) => q.seq === linkedSeq) : null) ??
          (linkedSeq && currentPlayingRef.current?.seq === linkedSeq ? currentPlayingRef.current : null);

        const isBigStageActive = isBigStagePlayingRef.current || willShowBigStageNow;
        if (targetAnim) {
          // 绑定到走步动画上：走步过程中暂锁旧余额，落脚停稳后再同步余额与弹出明细
          targetAnim.cashItems = items;
          lockVisualCash(items);
        } else if (
          isPlayingRef.current ||
          animQueueRef.current.length > 0 ||
          inChanceModal ||
          isBigStageActive
        ) {
          // 若走步未完、抽卡中或正在/即将播 3D 大舞台，先暂存扣款/进账并锁旧余额，待舞台关闭后弹出
          deferredCashRef.current.push(...items);
          if (inChanceModal || isBigStageActive) lockVisualCash(items);
        } else {
          const isDeferredTollDecision = Boolean(
            step?.tollEvent && linkedSeq && step.actionSeq === linkedSeq
          );
          const canEmbedSameFrame =
            framePassives.length > 0 &&
            passiveTriggers?.linkedActionSeq === linkedSeq;
          const inlineBonds = canEmbedSameFrame
            ? extractTeamBondChargeItems(
                framePassives,
                items,
                isDeferredTollDecision ? step?.tollEvent : undefined
              )
            : [];
          if (inlineBonds.length > 0) {
            frameEmbeddedBondIds = new Set(inlineBonds.map((b) => b.id));
          }
          if (isDeferredTollDecision && step?.tollEvent) {
            showTollEffect(step.tollEvent, inlineBonds);
          }
          showCashFeedback(items, isDeferredTollDecision, inlineBonds);
        }
      }
    }

    if (hasNewPassives && passiveTriggers) {
      lastPassiveSeqRef.current = currentPassiveSeq;
      const passiveItems = passiveTriggers.items;
      if (passiveItems.length > 0) {
        const linkedSeq = passiveTriggers.linkedActionSeq;
        const targetAnim =
          (linkedSeq && newlyEnqueued?.seq === linkedSeq ? newlyEnqueued : null) ??
          (linkedSeq ? animQueueRef.current.find((q) => q.seq === linkedSeq) : null) ??
          (linkedSeq && currentPlayingRef.current?.seq === linkedSeq ? currentPlayingRef.current : null);
        const isBigStageForPassives = isBigStagePlayingRef.current || willShowBigStageNow;

        if (targetAnim) {
          targetAnim.passiveTriggers = passiveItems;
          lockVisualBondEnergy(passiveItems);
        } else if (
          isPlayingRef.current ||
          animQueueRef.current.length > 0 ||
          inChanceModal ||
          isBigStageForPassives
        ) {
          deferredPassiveTriggersRef.current.push(...passiveItems);
          if (inChanceModal || isBigStageForPassives) {
            lockVisualBondEnergy(passiveItems);
          }
        } else {
          emitPassiveTriggers(passiveItems, frameEmbeddedBondIds);
        }
      }
    }

    // 捕获悬赏通缉首次挂单序号，交由下方排期 effect 在走步与 3D 播报舞台之后登场
    const curBounty = game.bounty;
    const curBountySeq =
      game.config.bountyHunt && curBounty && curBounty.reward > 0 ? (curBounty.issuedSeq ?? 0) : 0;
    if (curBountySeq > 0 && curBountySeq !== lastBountyIssuedSeqRef.current) {
      lastBountyIssuedSeqRef.current = curBountySeq;
      pendingBountyRef.current = curBounty ?? null;
    } else if (!game.config.bountyHunt || !curBounty || curBounty.reward <= 0) {
      pendingBountyRef.current = null;
    }

    // 捕获本帧新增战况日志：若有走步动画或处于抽奖开奖中，则延后至棋子落脚停稳后再展示
    const prevLogId = lastReceivedLogIdRef.current;
    const latestLogs = game.logs;
    let deltaLogs: GameLogEntry[] = [];
    if (latestLogs.length > 0) {
      if (!prevLogId) {
        deltaLogs = latestLogs;
      } else {
        const prevIdx = latestLogs.findIndex((l) => l.id === prevLogId);
        if (prevIdx === -1) {
          // 局数重置或完整替换，直接重建基线
          lastVisibleLogsRef.current = latestLogs;
          deferredLogsRef.current = [];
          frozenLogsRef.current = null;
          setFrozenLogs(null);
        } else if (prevIdx > 0) {
          deltaLogs = latestLogs.slice(0, prevIdx);
        }
      }
      lastReceivedLogIdRef.current = latestLogs[0].id;
    } else if (prevLogId) {
      lastReceivedLogIdRef.current = null;
      lastVisibleLogsRef.current = [];
      deferredLogsRef.current = [];
      frozenLogsRef.current = null;
      setFrozenLogs(null);
    }

    if (deltaLogs.length > 0) {
      const logHolder =
        newlyEnqueued ??
        (animQueueRef.current.length > 0
          ? animQueueRef.current[animQueueRef.current.length - 1]
          : null) ??
        currentPlayingRef.current;

      if (logHolder) {
        logHolder.pendingLogs = mergeLogsUnique(deltaLogs, logHolder.pendingLogs ?? []);
        if (frozenLogsRef.current === null) {
          frozenLogsRef.current = lastVisibleLogsRef.current;
          setFrozenLogs(lastVisibleLogsRef.current);
        }
      } else if (isPlayingRef.current || animQueueRef.current.length > 0 || inChanceModal) {
        deferredLogsRef.current = mergeLogsUnique(deltaLogs, deferredLogsRef.current);
        if (frozenLogsRef.current === null) {
          frozenLogsRef.current = lastVisibleLogsRef.current;
          setFrozenLogs(lastVisibleLogsRef.current);
        }
      } else {
        const nextVisible = mergeLogsUnique(deltaLogs, lastVisibleLogsRef.current);
        lastVisibleLogsRef.current = nextVisible;
        frozenLogsRef.current = null;
        setFrozenLogs(null);
      }
    }

    if (newlyEnqueued && !isPlayingRef.current) {
      playNextInQueue();
    } else if (
      !inChanceModal &&
      !newlyEnqueued &&
      !isPlayingRef.current &&
      animQueueRef.current.length === 0 &&
      !isBigStagePlayingRef.current &&
      !willShowBigStageNow
    ) {
      if (
        deferredCashRef.current.length > 0 ||
        deferredPassiveTriggersRef.current.length > 0 ||
        deferredBroadcastRef.current ||
        deferredLogsRef.current.length > 0 ||
        frozenLogsRef.current !== null
      ) {
        flushDeferredFeedback();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    currentActionSeq,
    currentCashSeq,
    currentPassiveSeq,
    currentBroadcastSeq,
    game.phase,
    game.currentPlayerIndex,
    game.logs[0]?.id,
    game.logs.length,
  ]);

  // 渲染期同步计算未完成/未入队动画的锁定起点，保证新状态到达第 0 帧也不先把棋子画到终点再瞬移回来
  const pendingStep = game.lastStep;
  const hasPendingStep = Boolean(
    pendingStep?.actionSeq &&
      pendingStep.actionSeq !== lastSeqRef.current &&
      pendingStep.dicePlayerId &&
      ((pendingStep.diceValue ?? pendingStep.forkDiceValue ?? pendingStep.startCornerDiceValue) ||
        (pendingStep.pathTaken && pendingStep.pathTaken.length > 1) ||
        pendingStep.starScan ||
        (pendingStep.specialMoves && pendingStep.specialMoves.length > 0))
  );
  const effectiveVisualPositions: Record<string, string> = { ...visualPositions };
  for (const q of animQueueRef.current) {
    if (!effectiveVisualPositions[q.actorId]) {
      const qStart = q.kind === 'start' ? 'n_start' : q.path[0] ?? q.starScan?.refPlayerPos;
      if (qStart) effectiveVisualPositions[q.actorId] = qStart;
    }
    if (q.specialMoves) {
      for (const sm of q.specialMoves) {
        if (!effectiveVisualPositions[sm.playerId]) {
          effectiveVisualPositions[sm.playerId] = sm.fromNodeId;
        }
        if (sm.partnerId && sm.partnerFromNodeId && !effectiveVisualPositions[sm.partnerId]) {
          effectiveVisualPositions[sm.partnerId] = sm.partnerFromNodeId;
        }
      }
    }
  }
  if (hasPendingStep && pendingStep?.dicePlayerId) {
    if (!effectiveVisualPositions[pendingStep.dicePlayerId]) {
      const pStart = pendingStep.startCornerDiceValue
        ? 'n_start'
        : pendingStep.pathTaken?.[0] ?? pendingStep.starScan?.refPlayerPos;
      if (pStart) effectiveVisualPositions[pendingStep.dicePlayerId] = pStart;
    }
    if (pendingStep.specialMoves) {
      for (const sm of pendingStep.specialMoves) {
        if (!effectiveVisualPositions[sm.playerId]) {
          effectiveVisualPositions[sm.playerId] = sm.fromNodeId;
        }
        if (sm.partnerId && sm.partnerFromNodeId && !effectiveVisualPositions[sm.partnerId]) {
          effectiveVisualPositions[sm.partnerId] = sm.partnerFromNodeId;
        }
      }
    }
  }
  const effectiveAnimActorId =
    animActorId ?? (hasPendingStep ? pendingStep?.dicePlayerId ?? null : null);
  const isStepAnimating = isAnimating || hasPendingStep;
  const isBigStagePlaying =
    Boolean(duelOutro) ||
    Boolean(
      activeBroadcast &&
        game.phase !== 'CHANCE_DRAW' &&
        game.phase !== 'CHANCE_DISPLAY' &&
        isBigStageBroadcast(activeBroadcast)
    );
  isBigStagePlayingRef.current = isBigStagePlaying;
  const activeWeatherCycle =
    game.config.ecoWeather && game.ecoWeather ? game.ecoWeather.cycleIndex : 0;
  const isWeatherCinematicPending =
    activeWeatherCycle > 0 && completedWeatherCycle !== activeWeatherCycle;
  const effectiveIsAnimating =
    isStepAnimating ||
    weatherCinematicLabel !== null ||
    isWeatherCinematicPending ||
    isBigStagePlaying ||
    Boolean(activeBountyReveal);
  const hasPendingBroadcast = Boolean(
    game.publicBroadcast?.seq && game.publicBroadcast.seq !== lastBroadcastSeqRef.current
  );
  const hasPendingCash = Boolean(
    game.recentCashChanges?.seq && game.recentCashChanges.seq !== lastCashSeqRef.current
  );
  const hasActiveFeedbackOverlay =
    Boolean(activeBroadcast) ||
    Boolean(activeBountyReveal) ||
    Boolean(activeTollEvent) ||
    lossOverlayItems.length > 0 ||
    cashBannerItems.length > 0;
  const suppressGameOverModal =
    effectiveIsAnimating ||
    hasPendingBroadcast ||
    hasPendingCash ||
    hasActiveFeedbackOverlay ||
    Boolean(deferredBroadcastRef.current) ||
    Boolean(pendingBountyRef.current) ||
    deferredCashRef.current.length > 0;

  const visibleLogs = frozenLogs ?? (hasPendingStep ? lastVisibleLogsRef.current : game.logs);

  const currentPlayer = game.players[game.currentPlayerIndex];
  const pendingActorId = getPendingActorId(game);
  const pendingActor =
    (pendingActorId ? game.players.find((p) => p.id === pendingActorId) : null) ?? currentPlayer;
  const displayActor =
    (effectiveAnimActorId ? game.players.find((p) => p.id === effectiveAnimActorId) : null) ??
    currentPlayer;
  const isHost = mySlotId === room.hostSlotId;
  const myPlayer = mySlotId ? game.players.find((p) => p.id === mySlotId) : null;

  // 当前行动玩家在 WAIT_ROLL 阶段可主动发起的合作拼字列表（未在本回合被拒绝过）
  const activeWordCoopOptions = useMemo(() => {
    if (!currentPlayer || currentPlayer.bankrupt || currentPlayer.jailTurnsLeft > 0) return [];
    return getAvailableWordCoopOptions(currentPlayer, game.players).filter(
      (opt) => !opt.declinedThisTurn
    );
  }, [currentPlayer, game.players]);

  // 当前客户端是否可以操作正在行动的玩家（自己 OR 本地热座玩家且自己是房主；TEAM_GHOST_SUPPORT 放行幽灵军师以便解除托管）
  const canOperateCurrent = useMemo(() => {
    const allowBankruptGhost = game.phase === 'TEAM_GHOST_SUPPORT';
    if (isSpectator || !currentPlayer || currentPlayer.isAI || (currentPlayer.bankrupt && !allowBankruptGhost)) {
      return false;
    }
    if (currentPlayer.id === mySlotId) return true;
    if (currentPlayer.isLocalHuman && isHost) return true;
    return false;
  }, [isSpectator, currentPlayer, mySlotId, isHost, game.phase]);

  // 当前客户端是否可以响应当前决策弹窗（如 JAIL_PASS_OFFER 阶段需由被请求的卖家回应，TEAM_GHOST_SUPPORT 放行已破产的幽灵军师）
  const canOperatePendingActor = useMemo(() => {
    const allowBankruptGhost = game.phase === 'TEAM_GHOST_SUPPORT';
    if (isSpectator || !pendingActor || pendingActor.isAI || (pendingActor.bankrupt && !allowBankruptGhost)) {
      return false;
    }
    if (pendingActor.id === mySlotId) return true;
    if (pendingActor.isLocalHuman && isHost) return true;
    return false;
  }, [isSpectator, pendingActor, mySlotId, isHost, game.phase]);

  // 固定组队 2v2 开启合体技时，解析当前己方队伍羁绊充能与释放就绪状态（联机固定己方，热座多人跟随可操作玩家）
  const ownTeamBondSummary = useMemo(() => {
    if (game.config.teamMode !== 'fixed_2v2' || !game.config.teamBondUltimate || isSpectator) {
      return null;
    }
    const localHumanCount = game.players.filter((pl) => pl.isLocalHuman && !pl.bankrupt).length;
    const owner =
      localHumanCount > 1 && canOperateCurrent && currentPlayer
        ? currentPlayer
        : myPlayer ?? currentPlayer;
    if (!owner?.teamId) return null;
    const teamAlive = game.players.some((pl) => pl.teamId === owner.teamId && !pl.bankrupt);
    if (!teamAlive) return null;
    const tb = game.teamBondStates?.[owner.teamId];
    const energy = visualBondEnergyMap[owner.teamId] ?? tb?.energy ?? 0;
    const cooldownUntilRound = tb?.cooldownUntilRound ?? 0;
    const inCooldown = game.round < cooldownUntilRound;
    const canCastNow =
      !owner.bankrupt &&
      owner.jailTurnsLeft === 0 &&
      game.phase === 'WAIT_ROLL' &&
      canOperateCurrent &&
      currentPlayer?.id === owner.id &&
      !currentPlayer?.pendingForkBranch &&
      energy >= TEAM_BOND_MAX_ENERGY &&
      !inCooldown;
    return {
      teamId: owner.teamId,
      energy,
      cooldownUntilRound,
      canCastNow,
    };
  }, [
    game.config.teamMode,
    game.config.teamBondUltimate,
    game.players,
    game.teamBondStates,
    game.round,
    game.phase,
    isSpectator,
    canOperateCurrent,
    currentPlayer,
    myPlayer,
    visualBondEnergyMap,
  ]);

  // 当前是否有全屏互动弹窗遮挡棋盘（与 ActionModals / 策略卡弹窗的展示条件保持一致）
  const isBlockingModalVisible = (() => {
    if (duelOutro) return true;
    if (game.phase === 'GAME_OVER') return true;
    if (strategyModalOpen && game.config.strategyCards && game.phase === 'WAIT_ROLL' && canOperateCurrent) {
      return true;
    }
    if (effectiveIsAnimating) return false;
    const pa = game.pendingAction;
    if (!pa || pa.type === 'START_CORNER_ROLL') return false;
    const isSharedLive =
      pa.type === 'STAR_RED_DUEL_ROLL' ||
      pa.type === 'STAR_RED_TEAM_DUEL_ROLL' ||
      pa.type === 'CHANCE_DRAW' ||
      pa.type === 'CHANCE_DISPLAY' ||
      pa.type === 'ANIMAL_AUCTION' ||
      pa.type === 'LORD_TALENT_PICK' ||
      pa.type === 'TEAM_ROLE_PICK' ||
      pa.type === 'ASTROLOGER_STEP_CHOICE';
    return isSharedLive || canOperatePendingActor;
  })();

  // 羁绊能量 / 天赋等被动提示条：弹窗期间保持挂起不计时，关闭回到棋盘后才展示并开始倒计时
  useEffect(() => {
    if (isBlockingModalVisible) {
      for (const t of passiveToastTimersRef.current.values()) clearTimeout(t);
      passiveToastTimersRef.current.clear();
      return;
    }
    const isCompactViewport = typeof window !== 'undefined' && window.innerWidth < 640;
    const toastDurationMs = isCompactViewport ? 1800 : 2400;
    for (const toast of activePassiveToasts) {
      if (passiveToastTimersRef.current.has(toast.instanceId)) continue;
      const t = setTimeout(() => {
        passiveToastTimersRef.current.delete(toast.instanceId);
        setActivePassiveToasts((prev) => prev.filter((x) => x.instanceId !== toast.instanceId));
      }, toastDurationMs);
      passiveToastTimersRef.current.set(toast.instanceId, t);
    }
  }, [activePassiveToasts, isBlockingModalVisible]);

  const visibleBroadcast = useMemo(() => {
    if (!activeBroadcast) return null;
    if (game.phase === 'CHANCE_DISPLAY' || game.phase === 'CHANCE_DRAW') {
      return null;
    }
    const canRender =
      isBigStageBroadcast(activeBroadcast) ||
      (!activeTollEvent && lossOverlayItems.length === 0 && cashBannerItems.length === 0);
    if (!canRender) return null;
    // 当事人本人视角展示第二人称“你”，其余玩家展示第三人称“他”
    return activeBroadcast.actorId === mySlotId && activeBroadcast.selfDetail
      ? { ...activeBroadcast, detail: activeBroadcast.selfDetail }
      : activeBroadcast;
  }, [
    activeBroadcast,
    game.phase,
    activeTollEvent,
    lossOverlayItems.length,
    cashBannerItems.length,
    mySlotId,
  ]);

  useEffect(() => {
    if (!activeBroadcast) return;
    if (broadcastTimerRef.current) clearTimeout(broadcastTimerRef.current);
    const has3DStage = isBigStageBroadcast(activeBroadcast);
    const hasTeamUltimate = Boolean(activeBroadcast.teamBondUltimateSummary);
    const hasChainedBattle = Boolean(pendingPostUltimateBroadcastRef.current);
    const durationMs = hasTeamUltimate
      ? hasChainedBattle
        ? 3100
        : 3500
      : has3DStage
        ? 3800
        : 2600;
    broadcastTimerRef.current = setTimeout(() => {
      dismissActiveBroadcast();
    }, durationMs);
    return () => {
      if (broadcastTimerRef.current) clearTimeout(broadcastTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBroadcast?.seq, activeBroadcast?.teamBondUltimateSummary?.kind]);

  // 当 3D 擂台等大舞台演出关闭且走步动画全部结束时，再统一释放暂存的扣款/进账提示
  useEffect(() => {
    const inChance = game.phase === 'CHANCE_DRAW' || game.phase === 'CHANCE_DISPLAY';
    if (
      !isBigStagePlaying &&
      !isStepAnimating &&
      !inChance &&
      (deferredCashRef.current.length > 0 || deferredPassiveTriggersRef.current.length > 0)
    ) {
      flushDeferredFeedback();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBigStagePlaying, isStepAnimating, game.phase]);

  useEffect(() => {
    if (activeTollEvent || lossOverlayItems.length > 0) return;
    if (deferredExtraGainRef.current.length > 0) {
      const extraGains = deferredExtraGainRef.current;
      deferredExtraGainRef.current = [];
      showCashBannerFor(extraGains, 2200);
    }
  }, [activeTollEvent, lossOverlayItems.length]);

  // 当通缉解除时立即关闭仍悬停中的通缉令与雷达聚光
  useEffect(() => {
    if (!game.config.bountyHunt || !game.bounty || game.bounty.reward <= 0) {
      pendingBountyRef.current = null;
      if (activeBountyReveal || bountySpotlight) {
        dismissBountyReveal();
      }
    }
  }, [game.config.bountyHunt, game.bounty?.reward, activeBountyReveal, bountySpotlight, dismissBountyReveal]);

  // 悬赏通缉首次挂出时，待走步/大舞台/抽卡/扣款提示让路后，播放全图通缉令动画并把镜头锁定到目标棋子
  useEffect(() => {
    const pending = pendingBountyRef.current;
    if (!pending) return;
    const inChance = game.phase === 'CHANCE_DRAW' || game.phase === 'CHANCE_DISPLAY';
    if (
      isStepAnimating ||
      isBigStagePlaying ||
      weatherCinematicLabel !== null ||
      inChance ||
      Boolean(activeTollEvent) ||
      lossOverlayItems.length > 0 ||
      game.phase === 'GAME_OVER'
    ) {
      return;
    }
    pendingBountyRef.current = null;
    if (bountyRevealTimerRef.current) clearTimeout(bountyRevealTimerRef.current);
    if (bountySpotlightTimerRef.current) clearTimeout(bountySpotlightTimerRef.current);

    const isFixedTeam = game.config.teamMode === 'fixed_2v2' && Boolean(pending.targetTeamId);
    const targets = game.players.filter(
      (p) =>
        !p.bankrupt &&
        (isFixedTeam ? p.teamId === pending.targetTeamId : p.id === pending.targetPlayerId)
    );
    const firstTarget = targets[0];
    const focusNodeId = firstTarget
      ? (effectiveVisualPositions[firstTarget.id] ?? firstTarget.position)
      : undefined;

    setActiveBountyReveal(pending);
    if (targets.length > 0) {
      bountySpotlightSeqRef.current += 1;
      setBountySpotlight({
        seq: bountySpotlightSeqRef.current,
        playerIds: targets.map((t) => t.id),
        focusNodeId,
      });
    }
    soundService.playBountyWanted();

    bountyRevealTimerRef.current = setTimeout(() => {
      bountyRevealTimerRef.current = null;
      setActiveBountyReveal(null);
    }, 3300);
    bountySpotlightTimerRef.current = setTimeout(() => {
      bountySpotlightTimerRef.current = null;
      setBountySpotlight(null);
    }, 3300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isStepAnimating,
    isBigStagePlaying,
    weatherCinematicLabel,
    game.phase,
    activeTollEvent,
    lossOverlayItems.length,
    game.bounty?.issuedSeq,
  ]);

  const handleLocateBountyTarget = () => {
    const bounty = game.bounty;
    if (!game.config.bountyHunt || !bounty || bounty.reward <= 0) return;
    const isFixedTeam = game.config.teamMode === 'fixed_2v2' && Boolean(bounty.targetTeamId);
    const targets = game.players.filter(
      (p) =>
        !p.bankrupt &&
        (isFixedTeam ? p.teamId === bounty.targetTeamId : p.id === bounty.targetPlayerId)
    );
    if (targets.length === 0) return;
    const idx = bountyLocateIdxRef.current % targets.length;
    bountyLocateIdxRef.current = idx + 1;
    const target = targets[idx];
    const nodeId = effectiveVisualPositions[target.id] ?? target.position;
    if (nodeId) {
      focusSeqRef.current += 1;
      setFocusTarget({ nodeId, seq: focusSeqRef.current });
      setInspectTileId(null);
    }
    if (bountySpotlightTimerRef.current) clearTimeout(bountySpotlightTimerRef.current);
    bountySpotlightSeqRef.current += 1;
    setBountySpotlight({
      seq: bountySpotlightSeqRef.current,
      playerIds: targets.map((t) => t.id),
    });
    bountySpotlightTimerRef.current = setTimeout(() => {
      bountySpotlightTimerRef.current = null;
      setBountySpotlight(null);
    }, 2600);
  };

  // 倒计时刷新 tick（仅当存在回合截止时间戳时每秒更新一次）
  useEffect(() => {
    if (!game.turnDeadlineAt) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [game.turnDeadlineAt]);

  const turnRemainingSec = game.turnDeadlineAt
    ? Math.max(0, Math.ceil((game.turnDeadlineAt - nowMs) / 1000))
    : null;

  // 空格键快捷操作主回合按钮（避免误买或误挑决斗目标，仅触发投骰 / 确认类低风险主动作）
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (
        effectiveIsAnimating ||
        isActionPending ||
        Boolean(duelOutro) ||
        strategyModalOpen ||
        Boolean(teamRoleSkillModalPlayerId)
      ) {
        return;
      }
      if (game.phase === 'STAR_RED_DUEL_ROLL' || game.phase === 'STAR_RED_TEAM_DUEL_ROLL') {
        if (canOperatePendingActor && pendingActor && !pendingActor.autoManaged) {
          e.preventDefault();
          void dispatchAction(pendingActor.id, { type: 'STAR_RED_DUEL_ROLL' });
        }
        return;
      }
      if (!canOperateCurrent || !currentPlayer || currentPlayer.autoManaged) {
        return;
      }
      if (game.phase === 'WAIT_ROLL') {
        e.preventDefault();
        void dispatchAction(currentPlayer.id, { type: 'ROLL_DICE' });
      } else if (game.phase === 'START_CORNER_ROLL') {
        e.preventDefault();
        void dispatchAction(currentPlayer.id, { type: 'ROLL_START_CORNER' });
      } else if (game.phase === 'FORK_CHOICE') {
        e.preventDefault();
        void dispatchAction(currentPlayer.id, { type: 'ROLL_FORK_DICE' });
      } else if (game.phase === 'STAR_SCAN_FORK') {
        e.preventDefault();
        void dispatchAction(currentPlayer.id, { type: 'ROLL_STAR_SCAN_FORK' });
      } else if (game.phase === 'STAR_BLUE_CONFIRM') {
        e.preventDefault();
        void dispatchAction(currentPlayer.id, { type: 'STAR_BLUE_CONFIRM' });
      } else if (
        game.phase === 'CHANCE_DISPLAY' &&
        !(game.pendingAction?.type === 'CHANCE_DISPLAY' && game.pendingAction.pendingStrategyCard)
      ) {
        e.preventDefault();
        void dispatchAction(currentPlayer.id, { type: 'CHANCE_CONFIRM' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    effectiveIsAnimating,
    isActionPending,
    canOperateCurrent,
    canOperatePendingActor,
    currentPlayer,
    pendingActor,
    duelOutro,
    strategyModalOpen,
    teamRoleSkillModalPlayerId,
    game.phase,
    dispatchAction,
  ]);

  useEffect(() => {
    if (!canOperateCurrent || game.phase !== 'WAIT_ROLL') {
      setStrategyModalOpen(false);
    }
  }, [canOperateCurrent, game.phase]);

  // 我方投骰前阶段结束时自动收起该角色的发动弹窗，但不打断非自己回合打开的预览弹窗
  useEffect(() => {
    const isSkillTurnActive = Boolean(
      game.phase === 'WAIT_ROLL' && canOperateCurrent && currentPlayer && !currentPlayer.autoManaged
    );
    if (prevSkillTurnActiveRef.current && !isSkillTurnActive && currentPlayer?.id === teamRoleSkillModalPlayerId) {
      setTeamRoleSkillModalPlayerId(null);
    }
    prevSkillTurnActiveRef.current = isSkillTurnActive;
  }, [game.phase, canOperateCurrent, currentPlayer, teamRoleSkillModalPlayerId]);

  // 固定组队 2v2：轮到己方可行动 WAIT_ROLL 且职业主动技满足发动条件时，自动弹出双框发动询问弹窗（每回合一次）
  useEffect(() => {
    if (game.config.teamMode !== 'fixed_2v2' || !game.config.teamRoles) return;
    if (game.phase !== 'WAIT_ROLL' || !canOperateCurrent || !currentPlayer) return;
    if (currentPlayer.bankrupt || currentPlayer.autoManaged) return;
    if (
      effectiveIsAnimating ||
      hasPendingBroadcast ||
      hasPendingCash ||
      hasActiveFeedbackOverlay ||
      isActionPending ||
      Boolean(duelOutro) ||
      strategyModalOpen ||
      teamBondModalOpen ||
      wordCoopModalOpen ||
      weatherModalOpen ||
      Boolean(teamRoleSkillModalPlayerId)
    ) {
      return;
    }

    const status = getTeamRoleSkillStatus(game, currentPlayer);
    if (!status?.canCast) return;

    const turnKey = `${game.round}:${game.currentPlayerIndex}:${currentPlayer.id}`;
    if (autoPromptedRoleSkillKeyRef.current === turnKey) return;
    autoPromptedRoleSkillKeyRef.current = turnKey;
    setTeamRoleSkillModalPlayerId(currentPlayer.id);
  }, [
    game,
    canOperateCurrent,
    currentPlayer,
    effectiveIsAnimating,
    hasPendingBroadcast,
    hasPendingCash,
    hasActiveFeedbackOverlay,
    isActionPending,
    duelOutro,
    strategyModalOpen,
    teamBondModalOpen,
    wordCoopModalOpen,
    weatherModalOpen,
    teamRoleSkillModalPlayerId,
  ]);

  // 右侧“动物卡组”支持查看主动选中的玩家，未选中时优先展示当前客户端自己或正在行动的本地人类玩家
  const deckTargetPlayer = useMemo(() => {
    if (inspectPlayerId) {
      const picked = game.players.find((p) => p.id === inspectPlayerId);
      if (picked) return picked;
    }
    if (canOperateCurrent && currentPlayer) return currentPlayer;
    return game.players.find((p) => p.id === mySlotId) ?? currentPlayer;
  }, [inspectPlayerId, canOperateCurrent, currentPlayer, game.players, mySlotId]);

  const activeNodeMap = useMemo(
    () => (game.mapNodes ? Object.fromEntries(game.mapNodes.map((n) => [n.id, n])) : MAP_NODE_MAP),
    [game.mapNodes]
  );

  const inspectTileInfo = useMemo(() => {
    if (!inspectTileId) return null;
    const node = activeNodeMap[inspectTileId];
    const tile = game.board[inspectTileId];
    if (!node) return null;
    const owner = tile?.ownerId ? game.players.find((p) => p.id === tile.ownerId) : null;
    return { node, tile, owner };
  }, [inspectTileId, activeNodeMap, game.board, game.players]);

  return (
    <div className="flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#F6F1E6]">
      {/* 顶部控制条（手机端精简展示状态与设置按钮，桌面端保留完整工具栏） */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-amber-200 bg-white/95 px-2.5 py-1.5 shadow-xs sm:gap-3 sm:px-4 sm:py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden sm:flex-initial sm:gap-3 sm:overflow-visible">
          <span className="shrink-0 text-xl sm:text-2xl">🦁</span>
          <div className="flex min-w-0 items-center gap-1 overflow-hidden sm:gap-2 sm:overflow-visible">
            <span className="hidden truncate text-sm font-black whitespace-nowrap text-slate-900 sm:inline sm:text-base">
              动物大富翁
            </span>
            {(() => {
              const maxR = game.config.maxRounds ?? 0;
              const isNearEnd = maxR > 0 && game.round > 0 && maxR - game.round <= 2;
              return (
                <span
                  className={`shrink-0 rounded-lg px-1.5 py-0.5 text-[11px] font-black whitespace-nowrap sm:px-2 sm:text-xs ${
                    isNearEnd
                      ? 'animate-pulse bg-rose-600 text-white'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                  title={
                    maxR > 0
                      ? game.config.teamMode === 'boss_hunt'
                        ? `魔王围猎限时守擂：满 ${maxR} 轮勇者未破产魔王且未达成「动物+破甲」双达标则魔王胜`
                        : `限时回合积分赛：满 ${maxR} 轮按综合积分决出冠军`
                      : undefined
                  }
                >
                  {game.round === 0
                    ? '选角阶段'
                    : maxR > 0
                      ? `⏱️ 第${game.round}/${maxR}轮`
                      : `第${game.round}轮`}
                </span>
              );
            })()}
            {ownTeamBondSummary && (
              <TeamBondHeaderPill
                teamId={ownTeamBondSummary.teamId}
                energy={ownTeamBondSummary.energy}
                cooldownUntilRound={ownTeamBondSummary.cooldownUntilRound}
                currentRound={game.round}
                canCastNow={ownTeamBondSummary.canCastNow}
                disabled={isActionPending}
                onClick={() => setTeamBondModalOpen(true)}
              />
            )}
            {game.config.teamMode === 'boss_hunt' && game.bossHuntState && (() => {
              const allianceMeta = getBossAllianceTeamMeta(game.config);
              const allianceTotal = game.players
                .filter((pl) => pl.factionRole === 'alliance' && !pl.bankrupt)
                .reduce((s, pl) => s + pl.animals.length, 0);
              return (
                <span
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-purple-300 bg-gradient-to-r from-purple-100 via-fuchsia-50 to-slate-100 px-1.5 py-0.5 text-[10.5px] font-black whitespace-nowrap text-purple-950 shadow-2xs sm:px-2 sm:text-xs"
                  title={`魔王围猎 1vN：魔王固有威压 +${game.bossHuntState.pressureAtk}；勇者联盟须在 ${game.config.maxRounds || 20} 轮内破甲魔王 ≥${game.bossHuntState.requiredCracks}次 且合计集齐 ${game.bossHuntState.animalGoal} 只动物（或讨伐魔王破产），到期未双达标则魔王胜`}
                >
                  <span>👹</span>
                  <span>
                    破甲{game.bossHuntState.crackCount}/{game.bossHuntState.requiredCracks}
                  </span>
                  <span className="text-purple-400">·</span>
                  <span style={{ color: allianceMeta.textColor }}>
                    🛡️{allianceTotal}/{game.bossHuntState.animalGoal}只
                  </span>
                </span>
              );
            })()}
            {game.config.bountyHunt && game.bounty && game.bounty.reward > 0 && (
              <button
                type="button"
                onClick={handleLocateBountyTarget}
                className="animate-pulse inline-flex min-w-0 shrink items-center gap-1 rounded-lg border border-rose-400 bg-rose-50 px-1.5 py-0.5 text-[11px] font-black whitespace-nowrap text-rose-700 shadow-xs transition hover:bg-rose-100 active:scale-95 sm:shrink-0 sm:px-2 sm:text-xs"
                title={`悬赏通缉：决斗击败 / 断魂暗箭 / ≥${BOUNTY_TOLL_THRESHOLD}高额路费独吞全额 ${game.bounty.reward} 金币赏金，其他控制/狙击分走 40%！（点击立即在棋盘定位通缉目标）`}
              >
                <span className="shrink-0">👑</span>
                <span className="min-w-0 max-w-[76px] truncate sm:max-w-[140px]">
                  <span className="hidden sm:inline">通缉 </span>
                  {game.bounty.targetLabel}
                </span>
                <span className="shrink-0 rounded bg-rose-600 px-1 py-0.2 text-[10px] text-white">
                  💰{game.bounty.reward}
                </span>
              </button>
            )}
            {game.config.ecoWeather && game.ecoWeather && (() => {
              const meta = ECO_WEATHER_META[game.ecoWeather.currentId];
              const leftRounds = Math.max(1, game.ecoWeather.nextSwitchRound - Math.max(1, game.round));
              const isRandomWeather = game.config.ecoWeatherRandom !== false;
              const nextMeta = !isRandomWeather
                ? ECO_WEATHER_META[getSequentialNextEcoWeatherId(game.ecoWeather.currentId)]
                : null;
              return (
                <button
                  type="button"
                  onClick={() => setWeatherModalOpen(true)}
                  title={`${meta.name}：${meta.summary}${nextMeta ? `（下季预告：${nextMeta.name}）` : ''}（点击查看详情）`}
                  className={`hidden shrink-0 items-center gap-1 rounded-lg border px-1.5 py-0.5 text-[11px] font-black whitespace-nowrap transition hover:brightness-95 active:scale-95 sm:inline-flex sm:px-2 sm:text-xs ${meta.badgeClass}`}
                >
                  <span>{meta.emoji}</span>
                  <span>{meta.shortTag}</span>
                  <span className="text-[10px] opacity-80">·余{leftRounds}轮</span>
                  {nextMeta && (
                    <span className="hidden text-[10px] opacity-75 md:inline">
                      →{nextMeta.emoji}
                    </span>
                  )}
                </button>
              );
            })()}
            <span className="hidden rounded-lg bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-600 sm:inline sm:px-2 sm:text-xs">
              #{room.roomId}
            </span>
            {game.config.chanceCardMode && game.config.chanceCardMode !== 'classic' && (
              <span
                className={`hidden rounded-lg px-2 py-0.5 text-[11px] font-black sm:inline ${
                  game.config.chanceCardMode === 'hardcore'
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-indigo-100 text-indigo-700'
                }`}
              >
                {CHANCE_MODE_LABELS[game.config.chanceCardMode].badge}
              </span>
            )}
            {(game.config.tollMultiplier ?? 1) !== 1 && (
              <span className="hidden rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-black text-amber-700 sm:inline">
                路费 {game.config.tollMultiplier}x
              </span>
            )}
          </div>
        </div>

        {/* 桌面端中间回合状态指示（手机端由底部操纵栏承担，避免撑高Header） */}
        <div className="hidden items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50/70 px-3.5 py-1.5 md:flex">
          <PlayerAvatar
            avatarEmoji={currentPlayer?.avatarEmoji}
            avatarImage={currentPlayer?.avatarImage}
            alt={currentPlayer?.name}
            className="h-7 w-7 border bg-white"
            emojiClassName="text-lg"
          />
          <div className="text-xs">
            <PlayerNameTag
              playerId={currentPlayer?.id}
              playerName={currentPlayer?.name}
              mySlotId={mySlotId}
              className="font-black text-slate-900"
            />
            <span className="ml-1.5 text-slate-600">
              {currentPlayer?.isAI
                ? '（AI 思考中...）'
                : currentPlayer?.autoManaged
                  ? '（AI 托管代打中）'
                  : canOperateCurrent
                    ? '（轮到你行动！）'
                    : '（行动中）'}
            </span>
          </div>
          {turnRemainingSec !== null && game.phase !== 'GAME_OVER' && (
            <span
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-black ${
                turnRemainingSec <= 10
                  ? 'animate-pulse bg-rose-600 text-white'
                  : 'bg-amber-200/80 text-amber-900'
              }`}
            >
              <Clock className="h-3 w-3" /> {turnRemainingSec}s
            </span>
          )}
          {game.lastStep?.diceValue && (
            <span className="ml-1 rounded-lg bg-amber-500 px-2 py-0.5 text-xs font-black text-white">
              🎲 {game.lastStep.diceValue}
            </span>
          )}
        </div>

        {/* 手机端右上角精简区：状态微标 + 侧滑设置按钮 */}
        <div className="flex shrink-0 items-center gap-1 sm:hidden">
          {(isSpectator || (room.spectators?.length ?? 0) > 0) && (
            <span className="inline-flex items-center gap-0.5 rounded-lg border border-indigo-200 bg-indigo-50 px-1.5 py-1 text-[10px] font-black text-indigo-700">
              <Eye className="h-3 w-3" />
              <span>{room.spectators?.length ?? 1}</span>
            </span>
          )}
          {myPlayer?.autoManaged && (
            <span className="inline-flex items-center gap-0.5 rounded-lg bg-blue-600 px-1.5 py-1 text-[10px] font-black text-white">
              <Bot className="h-3 w-3" /> 托管
            </span>
          )}
          <button
            type="button"
            onClick={() => setMobileSettingsOpen(true)}
            aria-label="打开游戏设置"
            className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-2 py-1 text-[11px] font-black text-amber-900 shadow-2xs active:scale-95"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>设置</span>
          </button>
        </div>

        {/* 桌面端完整快捷控制栏 */}
        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          {/* 观战状态 / 观战人数 */}
          {(isSpectator || (room.spectators?.length ?? 0) > 0) && (
            <span
              className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-black text-indigo-700"
              title={
                room.spectators && room.spectators.length > 0
                  ? `观战席：${room.spectators.map((s) => s.name).join('、')}`
                  : '观战模式'
              }
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{isSpectator ? `观战中 (${room.spectators?.length ?? 1})` : `观战 ${room.spectators?.length}`}</span>
            </span>
          )}
          {/* AI 倍速快捷切换 */}
          {onSetAISpeed && (
            <button
              type="button"
              disabled={!isHost}
              onClick={() => {
                const cur = game.config.aiSpeed ?? 1;
                const nxt = (cur === 1 ? 1.5 : cur === 1.5 ? 2 : cur === 2 ? 3 : 1) as
                  | 1
                  | 1.5
                  | 2
                  | 3;
                onSetAISpeed(nxt);
              }}
              title={isHost ? '点击切换 AI 行动倍速 (1x / 1.5x / 2x / 3x)' : '当前 AI 倍速'}
              className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1.5 text-xs font-black transition ${
                (game.config.aiSpeed ?? 1) > 1
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              } ${!isHost ? 'cursor-default opacity-80' : ''}`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>AI {game.config.aiSpeed ?? 1}x</span>
            </button>
          )}
          {/* 本人开启/取消 AI 托管 */}
          {onToggleAuto && myPlayer && !myPlayer.isAI && !myPlayer.bankrupt && (
            <button
              type="button"
              onClick={() => onToggleAuto(myPlayer.id)}
              title="切换当前角色 AI 自动托管"
              className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1.5 text-xs font-black transition ${
                myPlayer.autoManaged
                  ? 'border-blue-500 bg-blue-600 text-white shadow-xs hover:bg-blue-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              <span>{myPlayer.autoManaged ? '托管中' : '托管'}</span>
            </button>
          )}
          <button
            onClick={onOpenDex}
            className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>图鉴</span>
          </button>
          <button
            onClick={() => setEnableCashEffectAnim((v) => !v)}
            title={enableCashEffectAnim ? '已开启落币特效（点击关闭）' : '已关闭落币特效（点击开启）'}
            className={`rounded-xl border p-1.5 transition ${
              enableCashEffectAnim
                ? 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100'
                : 'border-slate-200 bg-white text-slate-400 hover:bg-slate-50'
            }`}
          >
            <Sparkles className="h-4 w-4" />
          </button>
          <button
            onClick={onToggleMute}
            title={muted ? '开启音效' : '静音'}
            className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          {room.hostSlotId === mySlotId && onDisbandRoom && (
            <button
              onClick={() => {
                if (!confirmDisband) {
                  setConfirmDisband(true);
                  window.setTimeout(() => setConfirmDisband(false), 3200);
                  return;
                }
                setConfirmDisband(false);
                onDisbandRoom();
              }}
              title="解散整个房间"
              className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1.5 text-xs font-extrabold transition ${
                confirmDisband
                  ? 'border-rose-600 bg-rose-600 text-white'
                  : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
              }`}
            >
              <X className="h-3.5 w-3.5" />
              <span>{confirmDisband ? '确认解散?' : '解散'}</span>
            </button>
          )}
          <button
            onClick={onLeaveRoom}
            title={isSpectator ? '退出观战返回大厅' : '退出对局'}
            className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* 手机端右侧滑出设置抽屉 */}
      <div
        className={`fixed inset-0 z-50 sm:hidden ${
          mobileSettingsOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        {/* 半透明背景遮罩 */}
        <div
          onClick={() => setMobileSettingsOpen(false)}
          className={`absolute inset-0 bg-slate-950/45 backdrop-blur-[1px] transition-opacity duration-200 ${
            mobileSettingsOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {/* 侧滑面板 */}
        <aside
          className={`absolute top-0 right-0 flex h-full w-[82vw] max-w-xs flex-col border-l border-amber-200 bg-[#FAF6ED] shadow-2xl transition-transform duration-200 ease-out ${
            mobileSettingsOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between border-b border-amber-200 bg-white px-4 py-3.5">
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-amber-600" />
              <span className="text-sm font-black text-slate-900">游戏设置与菜单</span>
            </div>
            <button
              type="button"
              onClick={() => setMobileSettingsOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="关闭设置"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
            {/* 房间与玩法状态卡 */}
            <div className="rounded-2xl border border-amber-200/80 bg-white p-3 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-black text-slate-800">
                <span>房间 #{room.roomId}</span>
                <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] text-amber-800">
                  {game.round === 0
                    ? '选角阶段'
                    : (game.config.maxRounds ?? 0) > 0
                      ? `⏱️ 第 ${game.round}/${game.config.maxRounds} 轮`
                      : `第 ${game.round} 轮`}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">
                  {game.config.teamMode === 'boss_hunt' && game.bossHuntState
                    ? `👹 破甲 ${game.bossHuntState.crackCount}/${game.bossHuntState.requiredCracks} · 勇者目标 ${game.bossHuntState.animalGoal} 只`
                    : game.config.teamMode === 'fixed_2v2'
                      ? `🤝 全队目标 ${game.config.teamWinAnimalCount ?? TEAM_MODE_DEFAULT_WIN_ANIMALS} 只动物`
                      : `获胜目标 ${game.config.winAnimalCount} 只动物`}
                </span>
                {game.config.ecoWeather && game.ecoWeather && (() => {
                  const meta = ECO_WEATHER_META[game.ecoWeather.currentId];
                  const leftRounds = Math.max(1, game.ecoWeather.nextSwitchRound - Math.max(1, game.round));
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileSettingsOpen(false);
                        setWeatherModalOpen(true);
                      }}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-black transition active:scale-95 ${meta.badgeClass}`}
                    >
                      <span>{meta.emoji}</span>
                      <span>{meta.shortTag}</span>
                      <span className="text-[10px] opacity-80">·余{leftRounds}轮</span>
                    </button>
                  );
                })()}
                {game.config.chanceCardMode && game.config.chanceCardMode !== 'classic' && (
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-indigo-700">
                    {CHANCE_MODE_LABELS[game.config.chanceCardMode].badge}
                  </span>
                )}
                {(game.config.tollMultiplier ?? 1) !== 1 && (
                  <span className="rounded-md bg-amber-50 px-2 py-0.5 text-amber-700">
                    路费 {game.config.tollMultiplier}x
                  </span>
                )}
              </div>
            </div>

            {/* AI 行动倍速 */}
            {onSetAISpeed && (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black text-slate-800">
                    <Zap className="h-3.5 w-3.5 text-indigo-600" /> AI 行动倍速
                  </span>
                  {!isHost && (
                    <span className="text-[10px] font-semibold text-slate-400">仅房主可调</span>
                  )}
                </div>
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {([1, 1.5, 2, 3] as const).map((sp) => {
                    const active = (game.config.aiSpeed ?? 1) === sp;
                    return (
                      <button
                        key={sp}
                        type="button"
                        disabled={!isHost}
                        onClick={() => onSetAISpeed(sp)}
                        className={`rounded-xl py-1.5 text-xs font-black transition ${
                          active
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-60'
                        }`}
                      >
                        {sp}x
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 常用开关列表 */}
            <div className="space-y-2">
              {onToggleAuto && myPlayer && !myPlayer.isAI && !myPlayer.bankrupt && (
                <button
                  type="button"
                  onClick={() => onToggleAuto(myPlayer.id)}
                  className="flex w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-3.5 py-3 text-left shadow-2xs transition active:scale-98"
                >
                  <div className="flex items-center gap-2.5">
                    <Bot
                      className={`h-4 w-4 ${
                        myPlayer.autoManaged ? 'text-blue-600' : 'text-slate-500'
                      }`}
                    />
                    <div>
                      <div className="text-xs font-black text-slate-900">AI 自动托管</div>
                      <div className="text-[10px] font-medium text-slate-500">
                        临时离开时交由 AI 代打行动
                      </div>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-black ${
                      myPlayer.autoManaged
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {myPlayer.autoManaged ? '托管中' : '未开启'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setEnableCashEffectAnim((v) => !v)}
                className="flex w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-3.5 py-3 text-left shadow-2xs transition active:scale-98"
              >
                <div className="flex items-center gap-2.5">
                  <Sparkles
                    className={`h-4 w-4 ${
                      enableCashEffectAnim ? 'text-amber-500' : 'text-slate-400'
                    }`}
                  />
                  <div>
                    <div className="text-xs font-black text-slate-900">落币雨特效动画</div>
                    <div className="text-[10px] font-medium text-slate-500">
                      扣款与过路费弹窗内的掉落装饰
                    </div>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-black ${
                    enableCashEffectAnim
                      ? 'bg-amber-500 text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {enableCashEffectAnim ? '已开启' : '已关闭'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                className="flex w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-3.5 py-3 text-left shadow-2xs transition active:scale-98"
              >
                <div className="flex items-center gap-2.5">
                  {muted ? (
                    <VolumeX className="h-4 w-4 text-slate-400" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-emerald-600" />
                  )}
                  <div>
                    <div className="text-xs font-black text-slate-900">游戏音效</div>
                    <div className="text-[10px] font-medium text-slate-500">
                      掷骰、金币结算与事件提示音
                    </div>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-black ${
                    !muted ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {muted ? '已静音' : '开启中'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileSettingsOpen(false);
                  onOpenDex();
                }}
                className="flex w-full items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/70 px-3.5 py-3 text-left shadow-2xs transition hover:bg-amber-100 active:scale-98"
              >
                <div className="flex items-center gap-2.5">
                  <BookOpen className="h-4 w-4 text-amber-700" />
                  <div>
                    <div className="text-xs font-black text-amber-950">动物图鉴百科</div>
                    <div className="text-[10px] font-medium text-amber-800/80">
                      查看全部动物属性、生态与个人收集度
                    </div>
                  </div>
                </div>
                <span className="text-xs font-black text-amber-700">查看 ›</span>
              </button>
            </div>
          </div>

          {/* 底部危险操作区：解散 / 退出 */}
          <div className="space-y-2 border-t border-amber-200 bg-white p-4">
            {room.hostSlotId === mySlotId && onDisbandRoom && (
              <button
                type="button"
                onClick={() => {
                  if (!confirmDisband) {
                    setConfirmDisband(true);
                    window.setTimeout(() => setConfirmDisband(false), 3200);
                    return;
                  }
                  setConfirmDisband(false);
                  setMobileSettingsOpen(false);
                  onDisbandRoom();
                }}
                className={`flex w-full items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-black transition ${
                  confirmDisband
                    ? 'border-rose-600 bg-rose-600 text-white'
                    : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                }`}
              >
                <X className="h-3.5 w-3.5" />
                <span>{confirmDisband ? '再次点击确认解散房间' : '解散整个房间'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileSettingsOpen(false);
                onLeaveRoom();
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-black text-slate-700 hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{isSpectator ? '退出观战返回大厅' : '退出当前对局'}</span>
            </button>
          </div>
        </aside>
      </div>

      {/* 主体：左/上大地图 + 右/下可折叠信息面板 */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-hidden p-2 sm:gap-3 sm:p-3 lg:flex-row">
        {/* 左侧棋盘画布 + 底部掷骰条 */}
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-hidden sm:gap-2.5">
          <div className="relative min-h-[220px] min-w-0 flex-1 overflow-hidden">
            <BoardCanvas
              game={game}
              mySlotId={mySlotId}
              visualPositions={effectiveVisualPositions}
              activeStepNodeId={activeStepNodeId}
              stepDurationMs={stepDurationMs}
              focusPlayerId={effectiveAnimActorId}
              focusTarget={focusTarget}
              bountySpotlight={bountySpotlight}
              starScanUi={starScanUi}
              activeFlightMoves={activeFlightMoves}
              flightFocusNodeId={flightFocusNodeId}
              activeEmotes={activeEmotes}
              isAnimBlocking={effectiveIsAnimating || Boolean(duelOutro)}
              isStepAnimBlocking={isStepAnimating || Boolean(duelOutro)}
              onWeatherCinematicChange={setWeatherCinematicLabel}
              onWeatherCinematicFinish={setCompletedWeatherCycle}
              suppressNotice={
                effectiveIsAnimating ||
                Boolean(duelOutro) ||
                cashBannerItems.length > 0 ||
                Boolean(activeTollEvent) ||
                lossOverlayItems.length > 0 ||
                Boolean(visibleBroadcast)
              }
              onSelectTile={(id) => setInspectTileId(id)}
              onOpenWeatherModal={() => setWeatherModalOpen(true)}
            />
            {/* 棋盘上方轻量文字气泡/观战弹幕飘带 */}
            {danmakuList.length > 0 && (
              <div className="pointer-events-none absolute top-13 left-2 z-20 flex max-w-[75%] flex-col gap-1 sm:top-14">
                {danmakuList.map((dm) => (
                  <div
                    key={dm.id}
                    className="inline-flex w-fit max-w-full items-center gap-1.5 rounded-full border border-amber-200/90 bg-white/90 px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-md backdrop-blur-sm"
                  >
                    {dm.avatarImage && (
                      <PlayerAvatar
                        avatarImage={dm.avatarImage}
                        alt={dm.playerName}
                        className="h-4 w-4 shrink-0 border border-amber-300 bg-white"
                      />
                    )}
                    <span className="shrink-0 text-sm">{dm.emote}</span>
                    {dm.isSpectator && (
                      <span className="shrink-0 rounded bg-indigo-100 px-1 py-0.2 text-[9px] font-black text-indigo-700">
                        观战
                      </span>
                    )}
                    <span className="shrink-0 font-black text-amber-800">
                      {dm.playerId === (isSpectator ? spectatorIdentity?.id : mySlotId) ? (
                        <span className="rounded bg-blue-700 px-1 py-0.2 text-white">我</span>
                      ) : (
                        dm.playerName
                      )}
                      ：
                    </span>
                    <span className="truncate">{dm.text || dm.label}</span>
                  </div>
                ))}
              </div>
            )}
            {starScanUi && (
              <div className="pointer-events-none absolute inset-x-2 top-11 z-40 flex justify-center sm:top-14">
                <div
                  className={`flex items-center gap-2 rounded-2xl border-2 px-4 py-2 text-xs font-black text-white shadow-2xl backdrop-blur-md sm:text-sm ${
                    starScanUi.starColor === 'blue'
                      ? 'border-sky-300 bg-gradient-to-r from-blue-600/95 via-sky-600/95 to-indigo-600/95'
                      : 'border-yellow-200 bg-gradient-to-r from-amber-500/95 via-orange-500/95 to-yellow-600/95'
                  }`}
                >
                  <span className="animate-pulse text-base">
                    {starScanUi.stage === 'locked' ? '🎯' : starScanUi.stage === 'find_player' ? '👤' : '🔍'}
                  </span>
                  {starScanUi.stage !== 'locked' && (
                    <PlayerAvatar
                      avatarEmoji={starScanUi.refPlayerEmoji}
                      avatarImage={starScanUi.refPlayerAvatarImage}
                      alt={starScanUi.refPlayerName}
                      className="h-5 w-5 shrink-0 border border-white/80 bg-white"
                      emojiClassName="text-xs"
                    />
                  )}
                  <span>
                    <HighlightSelfText
                      text={starScanUi.bannerText}
                      players={game.players}
                      mySlotId={mySlotId}
                      dark
                    />
                  </span>
                </div>
              </div>
            )}
            <DiceOverlay anim={diceAnim} mySlotId={mySlotId} />
            <TollEffectOverlay
              event={activeTollEvent}
              lossItems={lossOverlayItems}
              bondNotices={isTeamBondEnabledFor(game) ? bondLossNotices : []}
              mySlotId={mySlotId}
              enableEffectAnim={enableCashEffectAnim}
              onClose={() => {
                if (tollTimerRef.current) clearTimeout(tollTimerRef.current);
                if (lossOverlayTimerRef.current) clearTimeout(lossOverlayTimerRef.current);
                setActiveTollEvent(null);
                setLossOverlayItems([]);
                setBondLossNotices([]);
              }}
            />
            {visibleBroadcast && (
              <Suspense fallback={null}>
                <PublicBroadcastOverlay
                  key={`${visibleBroadcast.seq}-${visibleBroadcast.teamBondUltimateSummary ? 'ult' : 'main'}`}
                  broadcast={visibleBroadcast}
                  players={game.players}
                  mySlotId={mySlotId}
                  teamMode={game.config.teamMode}
                />
              </Suspense>
            )}
            <BountyWantedOverlay
              key={activeBountyReveal?.issuedSeq ?? 0}
              bounty={activeBountyReveal}
              players={game.players}
              mySlotId={mySlotId}
              teamMode={game.config.teamMode}
              onDismiss={dismissBountyReveal}
            />
            <PassiveTriggerToastStack
              items={isBlockingModalVisible ? [] : activePassiveToasts}
              mySlotId={mySlotId}
              liftOnMobile={Boolean(inspectTileId)}
              hasWeatherPill={Boolean(game.config.ecoWeather && game.ecoWeather)}
            />

            {/* 棋子落脚后展示清晰金币进账明细 */}
            {cashBannerItems.length > 0 &&
              !diceAnim &&
              !activeTollEvent &&
              lossOverlayItems.length === 0 &&
              !isBigStageBroadcast(activeBroadcast) && (
              <div className="pointer-events-none absolute inset-x-2 top-11 z-40 flex justify-center sm:top-14">
                <div
                  className={`w-full max-w-md rounded-2xl border-2 bg-white/95 px-3.5 py-2 shadow-2xl backdrop-blur-md ${
                    cashBannerItems.some((c) => c.playerId === mySlotId && c.delta > 0)
                      ? 'border-emerald-400 bg-gradient-to-br from-emerald-50/95 via-white/95 to-amber-50/90'
                      : 'border-amber-300'
                  }`}
                >
                  <div
                    className={`mb-1 flex items-center gap-1.5 text-[11px] font-black ${
                      cashBannerItems.some((c) => c.playerId === mySlotId && c.delta > 0)
                        ? 'text-emerald-700'
                        : 'text-amber-800'
                    }`}
                  >
                    <Coins
                      className={`h-3.5 w-3.5 ${
                        cashBannerItems.some((c) => c.playerId === mySlotId && c.delta > 0)
                          ? 'text-emerald-600'
                          : 'text-amber-600'
                      }`}
                    />
                    {cashBannerItems.some((c) => c.playerId === mySlotId && c.delta > 0)
                      ? '🎉 恭喜进账 · 金币入账明细'
                      : '💰 金币进账明细'}
                  </div>
                  <div className="space-y-1">
                    {cashBannerItems.map((item) => (
                      <div key={item.id} className="flex items-start justify-between gap-2 text-xs">
                        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-0.5 font-bold text-slate-800">
                          <PlayerAvatar
                            avatarEmoji={item.playerEmoji}
                            avatarImage={item.playerAvatarImage}
                            alt={item.playerName}
                            className="h-4 w-4 shrink-0 border border-amber-200 bg-white"
                            emojiClassName="text-xs"
                          />
                          <PlayerNameTag
                            playerId={item.playerId}
                            playerName={item.playerName}
                            mySlotId={mySlotId}
                            className="shrink-0"
                          />
                          <span className="font-semibold break-words text-slate-500">· {item.reason}</span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span
                            className={`font-black ${
                              item.delta >= 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {item.delta >= 0 ? `+${item.delta}` : item.delta}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-400">
                            (余{item.balanceAfter})
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  {isTeamBondEnabledFor(game) && (
                    <BondChargeNoticeList
                      notices={bondBannerNotices}
                      className="mt-1.5"
                      pillClassName="bg-amber-50 text-[10px]"
                    />
                  )}
                </div>
              </div>
            )}

            {/* 点击格子查看详情悬浮窗 */}
            {inspectTileInfo && (
              <div className="absolute inset-x-2 bottom-2 z-30 rounded-2xl border-2 border-amber-300 bg-white/95 p-3 shadow-2xl backdrop-blur sm:inset-x-auto sm:bottom-4 sm:left-4 sm:w-80">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-black text-slate-500">{inspectTileInfo.node.name}</span>
                  <button
                    onClick={() => setInspectTileId(null)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {inspectTileInfo.node.type === 'animal' && inspectTileInfo.tile?.animalId ? (() => {
                  const inspectDef = getAnimalDef(inspectTileInfo.tile.animalId);
                  if (
                    game.config.fogExploration &&
                    inspectTileInfo.tile.fogHidden &&
                    !inspectTileInfo.owner
                  ) {
                    return (
                      <div className="space-y-2 rounded-2xl border-2 border-dashed border-teal-300 bg-teal-50/75 p-4 text-center">
                        <div className="flex items-center justify-center gap-2 text-2xl">
                          <span>{BIOME_ICONS[inspectDef.biome]}</span>
                          <span className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-dashed border-teal-500 bg-white text-xl font-black text-teal-700 shadow-inner">
                            ?
                          </span>
                        </div>
                        <div className="text-sm font-black text-teal-950">
                          神秘{BIOME_LABELS[inspectDef.biome]}盲盒
                        </div>
                        <p className="text-[11px] leading-relaxed font-semibold text-teal-800">
                          迷雾尚未揭开！首位踩中该格的玩家将自动翻牌揭晓具体动物，并立享 <b>8 折首探购买优惠</b>。
                        </p>
                      </div>
                    );
                  }
                  const ownerBiomeCnt =
                    inspectTileInfo.owner && game.config.ecosystemSynergy
                      ? getOwnerEffectiveBiomeCounts(inspectTileInfo.owner, game.players, game.config)[
                          inspectDef.biome
                        ]
                      : 0;
                  const activeWeatherId = game.config.ecoWeather
                    ? (game.ecoWeather?.currentId ?? null)
                    : null;
                  const inspectOwned = inspectTileInfo.owner?.animals.find(
                    (a) => a.tileId === inspectTileInfo.node.id
                  );
                  const inspectWeatherAtk = activeWeatherId
                    ? getWeatherDuelBonusBreakdown(inspectDef.tags, 'attacker', activeWeatherId)
                    : { totalBonus: 0, baseTagBonus: 0, climbDefendBonus: 0 };
                  const inspectWeatherDef = activeWeatherId
                    ? getWeatherDuelBonusBreakdown(inspectDef.tags, 'defender', activeWeatherId)
                    : { totalBonus: 0, baseTagBonus: 0, climbDefendBonus: 0 };
                  const weatherAdj = activeWeatherId
                    ? calcWeatherTollAdjust(
                        inspectDef.defense,
                        inspectDef.tags,
                        activeWeatherId
                      )
                    : 0;
                  const inspectPassiveToll = getOwnerPassiveTollConfig(inspectTileInfo.owner);
                  const inspectToll = calcEffectiveAnimalToll(
                    inspectDef.defense,
                    ownerBiomeCnt,
                    game.config,
                    inspectTileInfo.owner?.tempTollBoostRate ?? 0,
                    weatherAdj,
                    inspectPassiveToll.rate,
                    inspectPassiveToll.maxExtra
                  );
                  const weatherLabel =
                    activeWeatherId
                      ? `${ECO_WEATHER_META[activeWeatherId].emoji}${ECO_WEATHER_META[activeWeatherId].shortTag}`
                      : undefined;
                  return (
                    <>
                      {inspectTileInfo.owner && inspectTileInfo.owner.jailTurnsLeft > 0 && (
                        <div className="mb-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-extrabold text-emerald-800">
                          ⛓️ 领地主人【
                          {getDisplayPlayerName(
                            inspectTileInfo.owner.id,
                            inspectTileInfo.owner.name,
                            mySlotId
                          )}
                          】当前正在监狱服刑，他人踩中该格免收过路费！
                        </div>
                      )}
                      <AnimalCard
                        animalId={inspectTileInfo.tile.animalId}
                        bonusAttack={inspectOwned?.bonusAttack ?? 0}
                        tempAttackBoost={
                          Math.max(0, inspectTileInfo.owner?.tempAttackBoost ?? 0) +
                          Math.max(0, inspectTileInfo.owner?.ghostAttackBoost ?? 0) +
                          getOwnerPassiveDuelAttackBonus(inspectTileInfo.owner, game.config)
                        }
                        weatherAttackExtra={inspectWeatherAtk.totalBonus}
                        weatherAttackDefendExtra={inspectWeatherDef.climbDefendBonus}
                        effectiveDefense={inspectToll.totalToll}
                        synergyExtra={inspectToll.synergyExtra}
                        tollBoostExtra={inspectToll.tollBoostExtra}
                        weatherExtra={inspectToll.weatherExtra}
                        weatherLabel={weatherLabel}
                        tollMultiplier={game.config.tollMultiplier}
                        showBiomeBadge={Boolean(game.config.ecosystemSynergy)}
                        ownerBadge={
                          inspectTileInfo.owner
                            ? {
                                name: getTerritoryOwnerLabel(
                                  inspectTileInfo.owner,
                                  game.config.teamMode,
                                  getDisplayPlayerName(
                                    inspectTileInfo.owner.id,
                                    inspectTileInfo.owner.name,
                                    mySlotId
                                  )
                                ),
                                color:
                                  getTerritoryColor(inspectTileInfo.owner, game.config.teamMode) ??
                                  inspectTileInfo.owner.color,
                              }
                            : undefined
                        }
                      />
                    </>
                  );
                })() : inspectTileInfo.node.type === 'star' && inspectTileInfo.node.starColor ? (
                  <div className="text-xs leading-relaxed text-slate-700">
                    <div className="font-extrabold text-slate-900">
                      {STAR_LABELS[inspectTileInfo.node.starColor].name}
                    </div>
                    <p className="mt-1">{STAR_LABELS[inspectTileInfo.node.starColor].desc}</p>
                  </div>
                ) : (
                  <div className="text-xs text-slate-600">
                    {inspectTileInfo.node.type === 'fork'
                      ? '经过或从此格出发时，将投掷命运骰子决定接下来的支线方向。'
                      : inspectTileInfo.node.type === 'chance'
                        ? '踩到此格抽取一张幸运抽奖卡（现金大奖 / 生肖斗兽棋赏金 / 惩罚 / 出狱券 / 步数机关 / 极稀有集字）。'
                        : inspectTileInfo.node.type === 'jail'
                          ? `${inspectTileInfo.node.name}：正常路过此格平安无事；若刚好踩停在此格，将就地入狱停赛 ${game.config.jailTurns ?? 3} 回合（可使用或 ${game.config.jailCardPrice ?? 500} 金币购买出狱券）。全图设有北境、南境两座收容监狱。`
                          : inspectTileInfo.node.type === 'goto_jail'
                            ? `警报！踩到此格立即随机押送飞往北境或南境收容监狱，停赛 ${game.config.jailTurns ?? 3} 回合！`
                            : inspectTileInfo.node.type === 'boost'
                              ? `疾风机关：踩中后立即顺路向前加速 ${inspectTileInfo.node.stepDelta ?? 2} 格！`
                              : inspectTileInfo.node.type === 'slip'
                                ? `沼泽陷阱：踩中后滑倒后退 ${Math.abs(inspectTileInfo.node.stepDelta ?? -2)} 格！`
                                  : inspectTileInfo.node.type === 'loop_exit'
                                    ? '转盘唯一出口！只有恰好停在此格时才能脱离转盘回到主线；若路过未停下则需继续留在转盘中绕圈。'
                                    : inspectTileInfo.node.type === 'cross_blank'
                                      ? '十字起点空白安全格：内部 4 格均无任何事件，必须掷出恰好停在【十字起点 · 出口】的点数才能脱离！'
                                      : inspectTileInfo.node.type === 'trap_fly'
                                      ? '致命飞跃陷阱！踩中此格将沿着地图红色虚线箭头直接飞往【断魂兽崖(死坐骑)】！'
                                      : inspectTileInfo.node.type === 'kill_mount'
                                        ? '断魂兽崖：踩中此格时当前骑行的动物将不幸阵亡并恢复无主（未骑行则平安无事）。'
                                        : inspectTileInfo.node.type === 'tax'
                                      ? (inspectTileInfo.node.cashDelta ?? 0) >= 0
                                        ? `宝藏格：停在此格可直接拾获 +${inspectTileInfo.node.cashDelta} 金币！`
                                        : `陷阱扣费格：踩中此格需失去 ${Math.abs(inspectTileInfo.node.cashDelta ?? 0)} 金币。`
                                      : `经过起点奖励 +${game.config.passStartBonus}，停留起点奖励 +${game.config.landStartBonus} 金币！`}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 底部行动操控台（手机端自适应防挤压，确保头像与按钮均可完整展示） */}
          <div className="relative flex flex-wrap shrink-0 items-center justify-between gap-x-2 gap-y-1.5 rounded-2xl border border-amber-200 bg-white px-2.5 py-2 shadow-sm sm:flex-nowrap sm:gap-3 sm:px-4 sm:py-2.5">
            <div className="flex min-w-[116px] flex-1 items-center gap-1.5 sm:min-w-0 sm:gap-3">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-amber-50 sm:h-10 sm:w-10"
                style={{ borderColor: displayActor?.color }}
              >
                <PlayerAvatar
                  avatarEmoji={displayActor?.avatarEmoji}
                  avatarImage={displayActor?.avatarImage}
                  alt={displayActor?.name}
                  className="h-full w-full"
                  emojiClassName="text-base sm:text-xl"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1 truncate text-xs font-black text-slate-900 sm:gap-1.5 sm:text-sm">
                  <PlayerNameTag
                    playerId={displayActor?.id}
                    playerName={displayActor?.name}
                    mySlotId={mySlotId}
                    className="truncate"
                  />
                  {displayActor && displayActor.jailFreeCards > 0 && (
                    <span className="shrink-0 rounded bg-emerald-100 px-1 py-0.5 text-[9px] font-bold text-emerald-800 sm:text-[10px]" title="出狱券">
                      🎫×{displayActor.jailFreeCards}
                    </span>
                  )}
                  {displayActor && (displayActor.freeTollCharges ?? 0) > 0 && (
                    <span className="shrink-0 rounded bg-cyan-100 px-1 py-0.5 text-[9px] font-bold text-cyan-800 sm:text-[10px]" title="免路费护身符">
                      🛡️×{displayActor.freeTollCharges}
                    </span>
                  )}
                  {displayActor && (displayActor.halfPriceBuyCharges ?? 0) > 0 && (
                    <span className="shrink-0 rounded bg-amber-100 px-1 py-0.5 text-[9px] font-bold text-amber-800 sm:text-[10px]" title="半价驯兽券">
                      🏷️×{displayActor.halfPriceBuyCharges}
                    </span>
                  )}
                  {game.lastStep?.diceValue && (
                    <span className="shrink-0 rounded bg-amber-500 px-1 py-0.5 text-[9px] font-black text-white sm:hidden">
                      🎲{game.lastStep.diceValue}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 truncate text-[10px] text-slate-500 sm:text-xs">
                  <span className="truncate">
                    {activeNodeMap[(displayActor ? effectiveVisualPositions[displayActor.id] : undefined) ?? displayActor?.position ?? 'n_start']?.name}
                  </span>
                  {game.config.ecoWeather && game.ecoWeather && displayActor && (() => {
                    const riding = displayActor.ridingAnimalId
                      ? displayActor.animals.find((a) => a.instanceId === displayActor.ridingAnimalId)
                      : null;
                    const rDef = riding ? getAnimalDef(riding.animalId) : null;
                    const rTags = rDef ? rDef.tags : [];
                    const wId = game.ecoWeather.currentId;
                    const wMeta = ECO_WEATHER_META[wId];
                    const mv = calcWeatherMoveDelta(rTags, 6, wId);
                    const atkB = rDef ? calcWeatherDuelPowerBonus(rTags, 'attacker', wId) : 0;
                    const defBreak = rDef
                      ? getWeatherDuelBonusBreakdown(rTags, 'defender', wId)
                      : { totalBonus: 0, baseTagBonus: 0, climbDefendBonus: 0 };
                    const tollB = rDef ? calcWeatherTollAdjust(rDef.defense, rTags, wId) : 0;
                    let pill: { text: string; cls: string } | null = null;
                    if (wId === 'blizzard' && rTags.includes('polar')) {
                      pill = { text: '❄️破冰免阻·路费-15%', cls: 'bg-sky-100 text-sky-800' };
                    } else if (wId === 'blizzard' && rTags.includes('endangered')) {
                      pill = { text: '🛡️免疫暴雪', cls: 'bg-cyan-100 text-cyan-800' };
                    } else if (mv.delta < 0) {
                      pill = { text: '❄️深雪≤4步', cls: 'bg-sky-100 text-sky-800' };
                    } else if (hasWeatherWindImmunity(rTags, wId)) {
                      pill = { text: '🌊风行免阻·摸牌+80', cls: 'bg-teal-100 text-teal-800' };
                    } else if (atkB > 0 && defBreak.climbDefendBonus > 0) {
                      pill = {
                        text: `${wMeta.emoji}+${atkB}攻/被挑战+${atkB + defBreak.climbDefendBonus}`,
                        cls: 'bg-violet-100 text-violet-800',
                      };
                    } else if (atkB > 0) {
                      pill = { text: `${wMeta.emoji}+${atkB}攻`, cls: 'bg-violet-100 text-violet-800' };
                    } else if (atkB < 0) {
                      pill = { text: `💧缺水路费-20%·决斗${atkB}`, cls: 'bg-amber-100 text-amber-800' };
                    } else if (defBreak.climbDefendBonus > 0) {
                      pill = {
                        text: `${wMeta.emoji}被挑战+${defBreak.climbDefendBonus}攻`,
                        cls: 'bg-violet-100 text-violet-800',
                      };
                    } else if (tollB < 0) {
                      pill = { text: '💧路费-20%', cls: 'bg-amber-100 text-amber-800' };
                    }
                    if (!pill) return null;
                    return (
                      <button
                        type="button"
                        onClick={() => setWeatherModalOpen(true)}
                        className={`shrink-0 rounded px-1 py-0.2 text-[9px] font-black whitespace-nowrap sm:text-[10px] ${pill.cls}`}
                        title="当前坐骑受生态天气影响效果（点击查看天气详情）"
                      >
                        {pill.text}
                      </button>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* 第一行右侧：倒计时与快捷表情入口（手机端固定齐平于第一行右端，不再掉到第二行孤立） */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {!isSpectator &&
                turnRemainingSec !== null &&
                game.phase !== 'GAME_OVER' &&
                !currentPlayer?.autoManaged && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-black md:hidden ${
                      turnRemainingSec <= 10
                        ? 'animate-pulse bg-rose-600 text-white'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    <Clock className="h-3 w-3" /> {turnRemainingSec}s
                  </span>
                )}

              <div>
                <button
                  type="button"
                  onClick={() => setEmoteMenuOpen((v) => !v)}
                  title="发送棋盘互动表情气泡"
                  className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 text-xs font-extrabold text-amber-900 transition hover:bg-amber-100 sm:py-2"
                >
                  <span>💬</span>
                  <span className="hidden sm:inline">表情</span>
                </button>
                {emoteMenuOpen && (
                  <div className="absolute inset-x-0 bottom-full mb-2 z-40 w-full space-y-2 rounded-2xl border-2 border-amber-300 bg-white/95 p-2.5 shadow-2xl backdrop-blur-md sm:left-auto sm:right-0 sm:w-72">
                    <div className="grid grid-cols-2 gap-1.5">
                      {ROOM_EMOTES.map((em) => (
                        <button
                          key={em.label}
                          type="button"
                          onClick={() => handleSendEmote(em.emote, em.label)}
                          className="flex items-center gap-1.5 rounded-xl bg-amber-50/70 px-2 py-1.5 text-left text-[11px] font-black text-slate-800 transition hover:bg-amber-100"
                        >
                          <span className="text-sm">{em.emote}</span>
                          <span className="truncate">{em.label}</span>
                        </button>
                      ))}
                    </div>
                    <div className="border-t border-slate-100 pt-1.5">
                      {(() => {
                        const pageSize = 6;
                        const totalPages = Math.max(1, Math.ceil(ROOM_QUICK_CHATS.length / pageSize));
                        const curPage = quickChatPage % totalPages;
                        const visiblePhrases = ROOM_QUICK_CHATS.slice(
                          curPage * pageSize,
                          curPage * pageSize + pageSize
                        );
                        return (
                          <>
                            <div className="mb-1.5 flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold text-slate-400">快捷文字气泡：</span>
                              <button
                                type="button"
                                onClick={() => setQuickChatPage((p) => (p + 1) % totalPages)}
                                className="inline-flex items-center gap-0.5 rounded-md bg-amber-100/80 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800 transition hover:bg-amber-200 active:scale-95"
                              >
                                🔄 换一批 ({curPage + 1}/{totalPages})
                              </button>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {visiblePhrases.map((phrase) => (
                                <button
                                  key={phrase}
                                  type="button"
                                  onClick={() => handleSendEmote('💬', phrase, phrase)}
                                  className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 transition hover:bg-amber-100 hover:text-amber-900"
                                >
                                  {phrase}
                                </button>
                              ))}
                            </div>
                          </>
                        );
                      })()}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const trimmed = chatInput.trim();
                        if (!trimmed) return;
                        handleSendEmote(isSpectator ? '👁️' : '💬', trimmed, trimmed);
                      }}
                      className="flex items-center gap-1.5 border-t border-slate-100 pt-1.5"
                    >
                      <input
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        maxLength={24}
                        placeholder="输入短气泡弹幕 (限24字)..."
                        className="min-w-0 flex-1 rounded-xl border border-amber-200 bg-amber-50/40 px-2.5 py-1 text-[11px] font-bold outline-none focus:border-amber-500"
                      />
                      <button
                        type="submit"
                        disabled={!chatInput.trim()}
                        className="inline-flex shrink-0 items-center justify-center rounded-xl bg-amber-500 p-1.5 text-white hover:bg-amber-600 disabled:opacity-40"
                        title="发送气泡"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>

            {/* 第二行（手机端全宽独占，桌面端同行右侧）：主行动按钮或状态提示条 */}
            <div className="flex w-full items-center justify-end gap-1.5 sm:w-auto sm:shrink-0 sm:gap-2">
              {isSpectator ? (
                <div className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[11px] font-extrabold text-indigo-700 sm:w-auto sm:px-4 sm:py-2 sm:text-xs">
                  <Eye className="h-3.5 w-3.5" /> 观战旁观中 · 点下方可查阵容/发气泡
                </div>
              ) : effectiveIsAnimating ? (
                <div className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-black text-amber-800 sm:w-auto sm:px-4 sm:py-2">
                  <Dices className="h-4 w-4 animate-spin" />{' '}
                  {weatherCinematicLabel
                    ? weatherCinematicLabel
                    : activeFlightMoves?.[0]?.label
                      ? activeFlightMoves[0].label
                      : stepProgress
                        ? `走步 ${stepProgress.current}/${stepProgress.total}`
                        : isBigStagePlaying
                          ? duelOutro
                            ? '拼点对决演出中...'
                            : activeBroadcast?.title
                              ? `${activeBroadcast.title} 展示中...`
                              : '3D 特效展示中...'
                          : isWeatherCinematicPending && game.ecoWeather
                            ? `${ECO_WEATHER_META[game.ecoWeather.currentId].emoji} ${ECO_WEATHER_META[game.ecoWeather.currentId].name}降临中...`
                            : '动画演出中...'}
                </div>
              ) : currentPlayer?.autoManaged && canOperateCurrent && onToggleAuto ? (
                <button
                  type="button"
                  onClick={() => onToggleAuto(currentPlayer.id, false)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-black text-white shadow-md transition hover:bg-blue-700 sm:w-auto sm:rounded-2xl sm:px-5 sm:py-2.5 sm:text-sm"
                >
                  <Bot className="h-4 w-4" /> 托管中 · 点此恢复手动
                </button>
              ) : game.phase === 'START_CORNER_ROLL' && canOperateCurrent && currentPlayer ? (
                <button
                  disabled={isActionPending}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    void dispatchAction(currentPlayer.id, { type: 'ROLL_START_CORNER' });
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-xs font-black text-white shadow-md transition hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:gap-2 sm:rounded-2xl sm:px-6 sm:py-2.5 sm:text-sm"
                >
                  <Compass className="h-4 w-4 sm:h-5 sm:w-5" />{' '}
                  {isActionPending ? '投掷中...' : '投骰选出发角！'}
                  <kbd className="hidden rounded bg-white/25 px-1.5 py-0.5 text-[10px] font-bold sm:inline">空格</kbd>
                </button>
              ) : game.phase === 'WAIT_ROLL' && canOperateCurrent && currentPlayer ? (
                <div className="flex w-full flex-wrap items-center justify-end gap-1.5 sm:w-auto sm:flex-nowrap sm:gap-2">
                  {currentPlayer.pendingForkBranch?.forkNodeId === currentPlayer.position && (
                    <span className="hidden rounded-lg border border-amber-300 bg-amber-100 px-2.5 py-1 text-[11px] font-black text-amber-900 sm:inline">
                      🧭 已定路线：{currentPlayer.pendingForkBranch.label}
                    </span>
                  )}
                  {(() => {
                    const isBoss1v2Revive =
                      game.config.teamMode === 'boss_hunt' &&
                      game.config.bossGhostSupport !== false &&
                      currentPlayer.factionRole === 'alliance' &&
                      game.players.filter((pl) => pl.factionRole === 'alliance').length === 2;
                    const revivableAlly =
                      ((game.config.teamMode === 'fixed_2v2' &&
                        game.config.teamReviveOrGhost &&
                        currentPlayer.teamId) ||
                        isBoss1v2Revive)
                        ? game.players.find(
                            (m) =>
                              m.id !== currentPlayer.id &&
                              (game.config.teamMode === 'boss_hunt'
                                ? m.factionRole === 'alliance'
                                : m.teamId === currentPlayer.teamId) &&
                              m.bankrupt &&
                              (m.revivedCount ?? 0) < TEAM_REVIVE_MAX_PER_PLAYER
                          )
                        : undefined;
                    if (!revivableAlly) return null;
                    const isSharedWallet =
                      (game.config.teamMode === 'fixed_2v2' ||
                        game.config.teamMode === 'boss_hunt') &&
                      game.config.teamEconomyMode === 'shared_wallet';
                    const reviveCost = isSharedWallet
                      ? TEAM_SHARED_WALLET_REVIVE_COST
                      : TEAM_REVIVE_COST;
                    const canAffordRevive = currentPlayer.cash >= reviveCost;
                    return (
                      <button
                        type="button"
                        disabled={isActionPending || !canAffordRevive}
                        onClick={() => void dispatchAction(currentPlayer.id, { type: 'TEAM_REVIVE_ALLY' })}
                        title={
                          canAffordRevive
                            ? isSharedWallet
                              ? `从联合金库实扣 ${reviveCost} 金币复活队友 ${revivableAlly.name}（复活后共用队库）`
                              : `花费 ${reviveCost} 金币复活队友 ${revivableAlly.name}（携带 800 金币重返战场）`
                            : `需要 ${reviveCost} 金币才可复活队友 ${revivableAlly.name}`
                        }
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border-2 border-rose-300 bg-gradient-to-r from-rose-500 to-pink-600 px-2.5 py-1.5 text-[11.5px] font-black text-white shadow-sm transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:bg-none disabled:text-slate-400 sm:rounded-2xl sm:px-3.5 sm:py-2.5 sm:text-xs"
                      >
                        <span>❤️ 复活队友</span>
                        <span className="rounded bg-black/15 px-1 py-0.2 text-[10px]">
                          -{reviveCost}
                        </span>
                      </button>
                    );
                  })()}
                  {game.config.strategyCards && (() => {
                    const handCount = currentPlayer.strategyCards?.length ?? 0;
                    const handLimit = getPlayerStrategyHandLimit(currentPlayer);
                    const usedTurn = Boolean(currentPlayer.usedStrategyCardThisTurn);
                    const mod = currentPlayer.pendingRollModifier;
                    return (
                      <>
                        {(mod || currentPlayer.tempSlowCurse) && (
                          <span className="hidden rounded-lg bg-violet-100 px-2 py-1 text-[11px] font-black text-violet-800 sm:inline">
                            {mod?.kind === 'double_dice'
                              ? '🚀 双骰待投'
                              : mod?.kind === 'odd_dice'
                                ? '🎯 必出单数'
                                : mod?.kind === 'even_dice'
                                  ? '💠 必出双数'
                                  : ''}
                            {currentPlayer.tempSlowCurse ? ' 🧊限≤2步' : ''}
                          </span>
                        )}
                        <button
                          type="button"
                          disabled={isActionPending}
                          onClick={() => setStrategyModalOpen(true)}
                          className={`inline-flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-xl border-2 px-2.5 py-2 text-[11.5px] font-black shadow-sm transition active:scale-95 disabled:opacity-60 sm:flex-initial sm:rounded-2xl sm:px-4 sm:py-2.5 sm:text-sm ${
                            handCount > 0 && !usedTurn
                              ? 'border-violet-400 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white hover:brightness-110'
                              : 'border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100'
                          }`}
                          title="查看与使用策略手牌（每回合投骰前限用1张）"
                        >
                          <Sparkles className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                          <span>策略手牌</span>
                          <span
                            className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                              handCount > 0 && !usedTurn
                                ? 'bg-white/25 text-white'
                                : 'bg-violet-200/80 text-violet-800'
                            }`}
                          >
                            {handCount}/{handLimit}
                          </span>
                        </button>
                      </>
                    );
                  })()}
                  <button
                    disabled={isActionPending}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      void dispatchAction(currentPlayer.id, { type: 'ROLL_DICE' });
                    }}
                    className="inline-flex flex-[1.15] items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-3 py-2 text-[11.5px] font-black text-white shadow-md transition hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-initial sm:gap-2 sm:rounded-2xl sm:px-6 sm:py-2.5 sm:text-sm"
                  >
                    <Dices className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />{' '}
                    {isActionPending
                      ? '投掷中...'
                      : currentPlayer.pendingRollModifier?.kind === 'double_dice'
                        ? '双骰投掷！'
                        : currentPlayer.pendingRollModifier?.kind === 'odd_dice'
                          ? '单数投掷！'
                          : currentPlayer.pendingRollModifier?.kind === 'even_dice'
                            ? '双数投掷！'
                            : '投掷骰子！'}
                    <kbd className="hidden rounded bg-white/25 px-1.5 py-0.5 text-[10px] font-bold sm:inline">空格</kbd>
                  </button>
                </div>
              ) : (
                <div className="w-full rounded-xl bg-slate-100 px-3 py-1.5 text-center text-[11px] leading-snug font-bold text-slate-600 break-words sm:w-auto sm:px-4 sm:py-2 sm:text-left sm:text-xs">
                  {(() => {
                    const pending = game.pendingAction;
                    const actorLabel = currentPlayer?.isAI ? `🤖 ${currentPlayer.name}` : currentPlayer?.name ?? '玩家';
                    if (game.phase === 'TEAM_COURIER_RECAST_DISCARD') {
                      return pendingActor?.isAI
                        ? `🎒 ${pendingActor.name} 正在运筹重铸筛选手牌`
                        : `🎒 等 ${pendingActor?.name} 运筹重铸丢弃 1 张手牌`;
                    }
                    if (game.phase === 'BOSS_TURN_CHOICE') {
                      return pendingActor?.isAI
                        ? `👑 ${pendingActor.name} 正在抉择魔步狂飙或暗影摸牌`
                        : `👑 等 ${pendingActor?.name} 选择魔王本回合战术`;
                    }
                    if (game.phase === 'TEAM_ROLE_PICK') {
                      return pendingActor?.isAI
                        ? `🛡️ ${pendingActor.name} 认领队内职业中`
                        : `🛡️ 等 ${pendingActor?.name} 选择队内职业`;
                    }
                    if (game.phase === 'LORD_TALENT_PICK') {
                      return pendingActor?.isAI
                        ? `🎯 ${pendingActor.name} 挑选领主天赋中`
                        : `🎯 等 ${pendingActor?.name} 选择领主天赋`;
                    }
                    if (game.phase === 'ASTROLOGER_STEP_CHOICE') {
                      return pendingActor?.isAI
                        ? `🔮 ${pendingActor.name} 星轨微调抉择中`
                        : `🔮 等 ${pendingActor?.name} 选择星轨微调步数`;
                    }
                    if (game.phase === 'ANIMAL_AUCTION' && pending?.type === 'ANIMAL_AUCTION') {
                      const aucAnimal = getAnimalDef(pending.animalId).name;
                      const priceTag =
                        pending.currentBid > 0
                          ? `当前 ${pending.currentBid}`
                          : `起拍 ${pending.startPrice}`;
                      return `🔨 黑市拍卖【${aucAnimal}】（${priceTag}）：等 ${pendingActor?.name} 报价`;
                    }
                    if (game.phase === 'JAIL_PASS_OFFER') {
                      return pendingActor?.isAI
                        ? `🤖 ${pendingActor.name} 考虑出售出狱券`
                        : `⏳ 等 ${pendingActor?.name} 回应出狱券`;
                    }
                    if (game.phase === 'WORD_COOP_OFFER') {
                      return pendingActor?.isAI
                        ? `🤖 ${pendingActor.name} 考虑拼字合作`
                        : `⏳ 等 ${pendingActor?.name} 回应拼字合作`;
                    }
                    if (game.phase === 'COUNTER_OFFER') {
                      return pendingActor?.isAI
                        ? `🤖 ${pendingActor.name} 考虑打出【无懈可击】`
                        : `🛡️ 等 ${pendingActor?.name} 回应无懈可击`;
                    }
                    if (game.phase === 'TEAM_EMERGENCY_AID') {
                      return pendingActor?.isAI
                        ? `🤖 ${pendingActor.name} 考虑紧急输血救援`
                        : `🆘 等 ${pendingActor?.name} 决定是否输血`;
                    }
                    if (game.phase === 'TEAM_ALLY_STATION') {
                      return `🏕️ ${actorLabel} 正在友军补给站选择支援`;
                    }
                    if (game.phase === 'TEAM_GHOST_SUPPORT') {
                      return pendingActor?.isAI
                        ? `👻 ${pendingActor.name}（幽灵军师）辅助队友中`
                        : `👻 等 ${pendingActor?.name} 发动幽灵军师支援`;
                    }
                    if (game.phase === 'STAR_RED_DUEL_ROLL') {
                      return `🎲 拼点中：等 ${pendingActor?.name} 投骰`;
                    }
                    if (game.phase === 'STAR_RED_TEAM_PICK') {
                      return `🤝 双打点将：等 ${pendingActor?.name} 选队友`;
                    }
                    if (game.phase === 'STAR_RED_TEAM_DUEL_ROLL') {
                      return `🎲 2v2 拼点中：等 ${pendingActor?.name} 投骰`;
                    }
                    if (pending?.type === 'BUY_PROMPT') {
                      return `${actorLabel} 考虑收服【${getAnimalDef(pending.animalId).name}】`;
                    }
                    if (pending?.type === 'CHANCE_DISPLAY') {
                      return pending.pendingStrategyCard
                        ? `${actorLabel} 考虑是否替换策略手牌`
                        : `${actorLabel} 查看【${pending.card.title}】`;
                    }
                    if (pending?.type === 'CHANCE_TARGET_SELECT') {
                      return `${actorLabel} 选【${pending.cardTitle}】目标`;
                    }
                    if (pending?.type === 'STAR_RED_SELECT') {
                      return `${actorLabel} 挑选红星决斗对手`;
                    }
                    if (pending?.type === 'STAR_BLUE_CONFIRM') {
                      return pending.isOwnAnimal
                        ? `${actorLabel} 蓝星命中己方【${getAnimalDef(pending.animalId).name}】`
                        : `${actorLabel} 蓝星收服【${getAnimalDef(pending.animalId).name}】`;
                    }
                    if (pending?.type === 'STAR_YELLOW_CONFIRM') {
                      return pending.isOwnAnimal
                        ? `${actorLabel} 黄星命中己方【${getAnimalDef(pending.animalId).name}】`
                        : `${actorLabel} 考虑黄星【${getAnimalDef(pending.animalId).name}】`;
                    }
                    if (pending?.type === 'STAR_SCAN_FORK' || game.phase === 'STAR_SCAN_FORK') {
                      return `等 ${actorLabel} 投星辰岔路骰`;
                    }
                    if (pending?.type === 'STAR_BLACK_SELECT') {
                      return `${actorLabel} 黑星换乘坐骑`;
                    }
                    if (pending?.type === 'DEBT_SETTLE') {
                      return `${actorLabel} 卖兽抵债(欠${pending.amountOwed})`;
                    }
                    if (currentPlayer?.autoManaged) {
                      return `${currentPlayer.name} 托管代打中`;
                    }
                    if (game.phase === 'START_CORNER_ROLL') {
                      return `等 ${actorLabel} 选角`;
                    }
                    if (game.phase === 'JAIL_TURN') {
                      return `${actorLabel} 狱中抉择`;
                    }
                    if (game.phase === 'BUYBACK_PROMPT') {
                      return `${actorLabel} 考虑回购破产动物`;
                    }
                    if (game.phase === 'TOLL_CHOICE') {
                      return `等 ${actorLabel} 选是否免路费`;
                    }
                    if (game.phase === 'FORK_CHOICE') {
                      return `等 ${actorLabel} 投岔路骰`;
                    }
                    if (game.phase === 'CHANCE_DRAW') {
                      return `${actorLabel} 抽奇遇卡中`;
                    }
                    if (game.phase === 'GAME_OVER') {
                      return '🏆 胜负已分，终局结算马上揭晓...';
                    }
                    if (game.phase === 'WAIT_ROLL') {
                      return currentPlayer?.isAI ? `${actorLabel} 准备投骰` : `等 ${actorLabel} 投骰`;
                    }
                    return `${actorLabel} 处理中`;
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 右侧/移动端底部可折叠面板：玩家榜单 / 卡组 / 战报 */}
        <aside
          className={`flex w-full shrink-0 flex-col overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm transition-all sm:rounded-3xl lg:h-auto lg:w-96 ${
            mobilePanelMode === 'collapsed'
              ? 'h-11'
              : mobilePanelMode === 'expanded'
                ? 'h-72'
                : 'h-36'
          }`}
        >
          <div className="flex shrink-0 items-center border-b border-slate-100 bg-amber-50/50 p-1 sm:p-1.5">
            <div className="grid flex-1 grid-cols-3">
              <button
                onClick={() => {
                  setRightTab('players');
                  if (mobilePanelMode === 'collapsed') setMobilePanelMode('compact');
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-extrabold transition sm:py-2 sm:text-xs ${
                  rightTab === 'players' ? 'bg-white text-amber-800 shadow-xs' : 'text-slate-500'
                }`}
              >
                <Users className="h-3.5 w-3.5" /> 战况({game.players.length})
              </button>
              <button
                onClick={() => {
                  setRightTab('deck');
                  if (mobilePanelMode === 'collapsed') setMobilePanelMode('compact');
                }}
                className={`relative inline-flex items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-extrabold transition sm:py-2 sm:text-xs ${
                  rightTab === 'deck' ? 'bg-white text-amber-800 shadow-xs' : 'text-slate-500'
                }`}
              >
                <PawPrint className="h-3.5 w-3.5" /> 卡组
                {game.phase === 'WAIT_ROLL' &&
                  canOperateCurrent &&
                  activeWordCoopOptions.length > 0 && (
                    <span
                      className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500 px-1.5 py-0 text-[9px] font-black text-white shadow-2xs"
                      title="有可合作的拼字搭档，切到卡组点击「拼字」发起"
                    >
                      🤝{activeWordCoopOptions.length}
                    </span>
                  )}
              </button>
              <button
                onClick={() => {
                  setRightTab('logs');
                  if (mobilePanelMode === 'collapsed') setMobilePanelMode('compact');
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-extrabold transition sm:py-2 sm:text-xs ${
                  rightTab === 'logs' ? 'bg-white text-amber-800 shadow-xs' : 'text-slate-500'
                }`}
              >
                <History className="h-3.5 w-3.5" /> 战报
              </button>
            </div>
            {/* 移动端折叠/半屏展开切换按钮 */}
            <button
              onClick={() =>
                setMobilePanelMode((m) =>
                  m === 'compact' ? 'expanded' : m === 'expanded' ? 'collapsed' : 'compact'
                )
              }
              title="切换底部面板高度"
              className="ml-1 inline-flex items-center justify-center rounded-xl bg-amber-100/80 px-2 py-1.5 text-[11px] font-bold text-amber-900 lg:hidden"
            >
              {mobilePanelMode === 'expanded' ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </button>
          </div>

          <div ref={panelScrollRef} className="flex-1 overflow-y-auto p-3">
            {rightTab === 'players' && (
              <div className="space-y-2.5">
                {(() => {
                  const isTeamMode = game.config.teamMode === 'fixed_2v2';
                  const isBossHuntMode = game.config.teamMode === 'boss_hunt';
                  const isSharedWallet =
                    (isTeamMode || isBossHuntMode) &&
                    game.config.teamEconomyMode === 'shared_wallet';
                  const goal = isTeamMode
                    ? (game.config.teamWinAnimalCount ?? TEAM_MODE_DEFAULT_WIN_ANIMALS)
                    : isBossHuntMode
                      ? (game.bossHuntState?.animalGoal ?? 16)
                      : game.config.winAnimalCount;

                  interface SummaryMemberRow {
                    id: string;
                    name: string;
                    avatarEmoji: string;
                    avatarImage?: string | null;
                    cash: number;
                    animals: number;
                    bankrupt: boolean;
                    isSelf: boolean;
                  }

                  interface SummaryRow {
                    key: string;
                    label: string;
                    subLabel?: string;
                    labelColor?: string;
                    accentColor: string;
                    borderColor?: string;
                    cash: number;
                    animals: number;
                    eliminated: boolean;
                    eliminatedLabel: string;
                    isSelf?: boolean;
                    tooltip?: string;
                    teamBondEnergy?: number;
                    teamAegisActive?: boolean;
                    members?: SummaryMemberRow[];
                    onClick?: () => void;
                  }

                  let rows: SummaryRow[] = [];
                  if (isTeamMode) {
                    const teamOrder: TeamId[] = [];
                    for (const pl of game.players) {
                      if (pl.teamId && !teamOrder.includes(pl.teamId)) teamOrder.push(pl.teamId);
                    }
                    rows = teamOrder
                      .map((tid) => {
                        const meta = TEAM_META[tid];
                        const members = game.players.filter((pl) => pl.teamId === tid);
                        const activeAnimals = members.reduce(
                          (s, m) => s + (m.bankrupt ? 0 : m.animals.length),
                          0
                        );
                        const teamCash = isSharedWallet
                          ? (() => {
                              const aliveMember = members.find((m) => !m.bankrupt);
                              if (!aliveMember) return 0;
                              return (
                                visualCashMap[aliveMember.id] ??
                                game.teamWallets?.[tid] ??
                                aliveMember.cash
                              );
                            })()
                          : members.reduce((s, m) => s + (visualCashMap[m.id] ?? m.cash), 0);
                        const allEliminated = members.every((m) => m.bankrupt);
                        const isSelfTeam = Boolean(
                          mySlotId && members.some((m) => m.id === mySlotId)
                        );
                        const detailTip = isSharedWallet
                          ? `🏦 联合金库余额 ${teamCash} · ${members
                              .map((m) => `${m.name}: 🐾${m.bankrupt ? '破产' : `${m.animals.length}只`}`)
                              .join(' | ')}`
                          : members
                              .map(
                                (m) =>
                                  `${m.name}: 💰${visualCashMap[m.id] ?? m.cash} · 🐾${m.bankrupt ? '破产' : `${m.animals.length}只`}`
                              )
                              .join(' | ');
                        const memberRows: SummaryMemberRow[] = members.map((m) => ({
                          id: m.id,
                          name: m.name,
                          avatarEmoji: m.avatarEmoji,
                          avatarImage: m.avatarImage,
                          cash: isSharedWallet
                            ? m.bankrupt
                              ? 0
                              : teamCash
                            : (visualCashMap[m.id] ?? m.cash),
                          animals: m.bankrupt ? 0 : m.animals.length,
                          bankrupt: Boolean(m.bankrupt),
                          isSelf: m.id === mySlotId,
                        }));
                        const tb =
                          game.config.teamBondUltimate ? game.teamBondStates?.[tid] : undefined;
                        return {
                          key: tid,
                          label: `${meta.emoji} ${meta.name}`,
                          subLabel: `(${members.map((m) => m.name).join(' & ')})`,
                          labelColor: meta.textColor,
                          accentColor: meta.color,
                          borderColor: meta.borderTint,
                          cash: teamCash,
                          animals: activeAnimals,
                          eliminated: allEliminated,
                          eliminatedLabel: '全灭',
                          isSelf: isSelfTeam,
                          teamBondEnergy: game.config.teamBondUltimate
                            ? (visualBondEnergyMap[tid] ?? tb?.energy ?? 0)
                            : undefined,
                          teamAegisActive: isTeamAegisActive(game, tid),
                          members: memberRows,
                          tooltip: `点击展开/收起：${meta.name}队员明细（${detailTip}）`,
                          onClick: () =>
                            setExpandedSummaryTeams((prev) => ({
                              ...prev,
                              [tid]: !prev[tid],
                            })),
                        };
                      })
                      .sort((a, b) => {
                        if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
                        if (b.animals !== a.animals) return b.animals - a.animals;
                        return b.cash - a.cash;
                      });
                  } else if (isBossHuntMode) {
                    const allianceMeta = getBossAllianceTeamMeta(game.config);
                    const bossPl = game.players.find((pl) => pl.factionRole === 'boss');
                    const allianceMembers = game.players.filter(
                      (pl) => pl.factionRole === 'alliance'
                    );
                    const allianceAnimals = allianceMembers.reduce(
                      (s, m) => s + (m.bankrupt ? 0 : m.animals.length),
                      0
                    );
                    const allianceCash = isSharedWallet
                      ? (() => {
                          const aliveMember = allianceMembers.find((m) => !m.bankrupt);
                          if (!aliveMember) return 0;
                          return (
                            visualCashMap[aliveMember.id] ??
                            game.teamWallets?.[allianceMeta.id] ??
                            aliveMember.cash
                          );
                        })()
                      : allianceMembers.reduce(
                          (s, m) => s + (m.bankrupt ? 0 : (visualCashMap[m.id] ?? m.cash)),
                          0
                        );
                    const allAllianceElim = allianceMembers.every((m) => m.bankrupt);
                    rows = [
                      ...(bossPl
                        ? [
                            {
                              key: 'boss',
                              label: `👑 大魔王 · ${bossPl.name}`,
                              subLabel: bossPl.bossTenacity ? '💠韧性盾' : undefined,
                              labelColor: '#6B21A8',
                              accentColor: BOSS_FACTION_META.color,
                              borderColor: '#C084FC',
                              cash: visualCashMap[bossPl.id] ?? bossPl.cash,
                              animals: bossPl.bankrupt ? 0 : bossPl.animals.length,
                              eliminated: Boolean(bossPl.bankrupt),
                              eliminatedLabel: '讨伐成功',
                              isSelf: bossPl.id === mySlotId,
                              tooltip: `点击查看大魔王【${bossPl.name}】完整卡组（威压 +${game.bossHuntState?.pressureAtk ?? 0}）`,
                              onClick: () => {
                                setInspectPlayerId(bossPl.id);
                                setRightTab('deck');
                                setMobilePanelMode('expanded');
                              },
                            },
                          ]
                        : []),
                      {
                        key: 'alliance',
                        label: `🛡️ 勇者联盟 (${allianceMembers.filter((m) => !m.bankrupt).length}/${allianceMembers.length})`,
                        subLabel: `破甲 ${game.bossHuntState?.crackCount ?? 0}/${game.bossHuntState?.requiredCracks ?? 1}`,
                        labelColor: allianceMeta.textColor,
                        accentColor: allianceMeta.color,
                        borderColor: allianceMeta.borderTint,
                        cash: allianceCash,
                        animals: allianceAnimals,
                        eliminated: allAllianceElim,
                        eliminatedLabel: '全灭',
                        isSelf: Boolean(mySlotId && allianceMembers.some((m) => m.id === mySlotId)),
                        members: allianceMembers.map((m) => ({
                          id: m.id,
                          name: m.name,
                          avatarEmoji: m.avatarEmoji,
                          avatarImage: m.avatarImage,
                          cash: isSharedWallet
                            ? m.bankrupt
                              ? 0
                              : allianceCash
                            : (visualCashMap[m.id] ?? m.cash),
                          animals: m.bankrupt ? 0 : m.animals.length,
                          bankrupt: Boolean(m.bankrupt),
                          isSelf: m.id === mySlotId,
                        })),
                        tooltip: '点击展开/收起勇者联盟队员明细',
                        onClick: () =>
                          setExpandedSummaryTeams((prev) => ({
                            ...prev,
                            alliance: !prev.alliance,
                          })),
                      },
                    ];
                  } else {
                    rows = game.players
                      .map((pl, idx) => {
                        const cash = visualCashMap[pl.id] ?? pl.cash;
                        const animals = pl.bankrupt ? 0 : pl.animals.length;
                        return {
                          key: pl.id,
                          idx,
                          label: pl.name,
                          accentColor: pl.color,
                          borderColor: pl.id === mySlotId ? '#93c5fd' : '#e2e8f0',
                          cash,
                          animals,
                          eliminated: Boolean(pl.bankrupt),
                          eliminatedLabel: '破产',
                          isSelf: pl.id === mySlotId,
                          tooltip: `点击查看【${pl.name}】完整卡组（资金 ${cash} · 动物 ${pl.animals.length}/${goal} 只）`,
                          onClick: () => {
                            setInspectPlayerId(pl.id);
                            setRightTab('deck');
                            setMobilePanelMode('expanded');
                          },
                        };
                      })
                      .sort((a, b) => {
                        if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
                        if (b.animals !== a.animals) return b.animals - a.animals;
                        if (b.cash !== a.cash) return b.cash - a.cash;
                        return a.idx - b.idx;
                      });
                  }

                  const aliveCount = game.players.filter((pl) => !pl.bankrupt).length;
                  const allTeamsExpanded =
                    (isTeamMode || isBossHuntMode) &&
                    rows.length > 0 &&
                    rows.every((r) => Boolean(expandedSummaryTeams[r.key]));

                  return (
                    <div
                      className={`rounded-2xl border p-2.5 ${
                        isTeamMode
                          ? 'border-indigo-200 bg-indigo-50/75'
                          : isBossHuntMode
                            ? 'border-purple-200 bg-gradient-to-br from-purple-50/85 via-fuchsia-50/50 to-blue-50/75'
                            : 'border-amber-200/90 bg-amber-50/70'
                      }`}
                    >
                      <div
                        className={`mb-1.5 flex items-center justify-between gap-1.5 text-[11px] font-black ${
                          isTeamMode
                            ? 'text-indigo-900'
                            : isBossHuntMode
                              ? 'text-purple-950'
                              : 'text-amber-900'
                        }`}
                      >
                        <span className="min-w-0 truncate">
                          {isTeamMode
                            ? `🤝 固定组队 · 目标 ${goal} 只`
                            : isBossHuntMode
                              ? `👹 魔王围猎 · 破甲${game.bossHuntState?.crackCount ?? 0}/${game.bossHuntState?.requiredCracks ?? 1} · 勇者目标 ${goal} 只`
                              : `🏆 个人混战 · 目标 ${goal} 只动物`}
                        </span>
                        {isTeamMode ? (
                          <div className="flex shrink-0 items-center gap-1">
                            {game.config.teamBondUltimate &&
                              !isSpectator &&
                              (() => {
                                const bondOwner =
                                  (game.phase === 'WAIT_ROLL' && canOperateCurrent
                                    ? currentPlayer
                                    : myPlayer) ?? currentPlayer;
                                if (!bondOwner || bondOwner.bankrupt || !bondOwner.teamId) {
                                  return null;
                                }
                                const tb = game.teamBondStates?.[bondOwner.teamId];
                                const energy = visualBondEnergyMap[bondOwner.teamId] ?? tb?.energy ?? 0;
                                const cooldownUntil = tb?.cooldownUntilRound ?? 0;
                                const inCooldown = game.round < cooldownUntil;
                                const bondPulse = bondPulseByTeam[bondOwner.teamId];
                                const canCastBondNow =
                                  game.phase === 'WAIT_ROLL' &&
                                  canOperateCurrent &&
                                  currentPlayer?.id === bondOwner.id &&
                                  !currentPlayer?.pendingForkBranch &&
                                  energy >= TEAM_BOND_MAX_ENERGY &&
                                  !inCooldown;
                                return (
                                  <button
                                    type="button"
                                    disabled={isActionPending}
                                    onClick={() => setTeamBondModalOpen(true)}
                                    title={
                                      canCastBondNow
                                        ? '羁绊能量已满 100%！点击释放三选一全队合体技'
                                        : inCooldown
                                          ? `合体技冷却中（第 ${cooldownUntil} 轮恢复），点击查看详情`
                                          : `全队羁绊能量 ${energy}% / ${TEAM_BOND_MAX_ENERGY}%（点击查看或发动合体技）`
                                    }
                                    className={`relative inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-black transition active:scale-95 disabled:opacity-60 ${
                                      canCastBondNow
                                        ? 'animate-pulse border-amber-300 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white shadow-2xs'
                                        : inCooldown
                                          ? 'border-slate-200 bg-white/85 text-slate-500 hover:bg-white'
                                          : bondPulse
                                            ? 'border-amber-400 bg-amber-100 text-amber-900 ring-2 ring-amber-400/75 shadow-xs'
                                            : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                    }`}
                                  >
                                    {bondPulse && (
                                      <span
                                        key={bondPulse.key}
                                        className="animate-bond-delta-float pointer-events-none absolute -top-4 right-0 z-20 rounded-full bg-amber-500 px-1.5 py-0.2 text-[9px] font-black whitespace-nowrap text-white shadow-sm ring-1 ring-white"
                                      >
                                        +{bondPulse.delta}%
                                      </span>
                                    )}
                                    <span>⚡</span>
                                    <span>
                                      {canCastBondNow
                                        ? '合体技'
                                        : inCooldown
                                          ? `冷却${cooldownUntil}轮`
                                          : `羁绊${energy}%`}
                                    </span>
                                  </button>
                                );
                              })()}
                            <button
                              type="button"
                              onClick={() => {
                                const nextState = !allTeamsExpanded;
                                const nextMap: Record<string, boolean> = {};
                                for (const r of rows) {
                                  nextMap[r.key] = nextState;
                                }
                                setExpandedSummaryTeams(nextMap);
                              }}
                              title={allTeamsExpanded ? '全部收起队员明细' : '全部展开查看各队队员动物数与资金'}
                              className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-indigo-200 bg-white/85 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 transition hover:bg-white"
                            >
                              {allTeamsExpanded ? (
                                <>
                                  <span>收起明细</span>
                                  <ChevronUp className="h-3 w-3" />
                                </>
                              ) : (
                                <>
                                  <span>队员明细</span>
                                  <ChevronDown className="h-3 w-3" />
                                </>
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            存活 {aliveCount}/{game.players.length}
                          </span>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        {rows.map((row) => {
                          const pct = row.eliminated
                            ? 0
                            : Math.min(100, Math.round((row.animals / Math.max(1, goal)) * 100));
                          const isTeamExpanded = Boolean(
                            (isTeamMode || isBossHuntMode) && expandedSummaryTeams[row.key]
                          );
                          return (
                            <div
                              key={row.key}
                              onClick={row.onClick}
                              title={row.tooltip}
                              className={`rounded-xl border bg-white/95 px-2.5 py-1.5 transition ${
                                row.onClick ? 'cursor-pointer hover:brightness-[0.99] hover:shadow-xs' : ''
                              } ${row.eliminated ? 'opacity-55' : ''} ${
                                row.isSelf ? 'ring-1 ring-blue-300/80' : ''
                              }`}
                              style={{ borderColor: row.borderColor }}
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
                                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                                  {!isTeamMode && !isBossHuntMode && (
                                    <span
                                      className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10"
                                      style={{ backgroundColor: row.accentColor }}
                                    />
                                  )}
                                  <span
                                    className="truncate"
                                    style={row.labelColor ? { color: row.labelColor } : undefined}
                                  >
                                    <span className={row.labelColor ? '' : 'text-slate-800'}>
                                      {row.label}
                                    </span>
                                    {row.subLabel && (
                                      <span className="ml-1 font-bold text-slate-500">
                                        {row.subLabel}
                                      </span>
                                    )}
                                  </span>
                                  {row.isSelf && !isTeamMode && !isBossHuntMode && (
                                    <span className="shrink-0 rounded bg-blue-100 px-1 py-0 text-[9px] font-black text-blue-700">
                                      我
                                    </span>
                                  )}
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  <span
                                    title={isSharedWallet ? '联合金库共享余额' : '现金余额'}
                                    className="inline-flex items-center gap-0.5 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-black text-amber-700"
                                  >
                                    {isSharedWallet && row.key !== 'boss' ? <span>🏦</span> : <Coins className="h-2.5 w-2.5" />}
                                    {row.cash}
                                  </span>
                                  <span className="min-w-[42px] text-right font-black text-slate-800">
                                    {row.eliminated
                                      ? row.eliminatedLabel
                                      : row.key === 'boss'
                                        ? `${row.animals} 只`
                                        : `${row.animals}/${goal} 只`}
                                  </span>
                                  {(isTeamMode || isBossHuntMode) && row.members && (
                                    <span
                                      aria-label={isTeamExpanded ? '收起队员明细' : '展开队员明细'}
                                      className="inline-flex h-4 w-4 items-center justify-center rounded text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                    >
                                      {isTeamExpanded ? (
                                        <ChevronUp className="h-3.5 w-3.5" />
                                      ) : (
                                        <ChevronDown className="h-3.5 w-3.5" />
                                      )}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className="h-full rounded-full transition-all"
                                  style={{ width: `${pct}%`, backgroundColor: row.accentColor }}
                                />
                              </div>
                              {isTeamMode &&
                                game.config.teamBondUltimate &&
                                row.teamBondEnergy !== undefined &&
                                !row.eliminated && (() => {
                                  const rowPulse = bondPulseByTeam[row.key as TeamId];
                                  return (
                                    <div className="mt-1 flex items-center gap-1.5 text-[9.5px] font-black">
                                      <span
                                        className={`shrink-0 ${
                                          row.teamBondEnergy >= TEAM_BOND_MAX_ENERGY
                                            ? 'text-orange-600'
                                            : rowPulse
                                              ? 'text-amber-600'
                                              : 'text-amber-700'
                                        }`}
                                      >
                                        ⚡{row.teamBondEnergy}%
                                      </span>
                                      {rowPulse && (
                                        <span
                                          key={rowPulse.key}
                                          className="shrink-0 rounded-full bg-amber-500 px-1 py-0 text-[8.5px] font-black text-white shadow-2xs"
                                        >
                                          +{rowPulse.delta}%
                                        </span>
                                      )}
                                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-amber-100">
                                        <div
                                          className={`h-full rounded-full transition-all ${
                                            row.teamBondEnergy >= TEAM_BOND_MAX_ENERGY
                                              ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                                              : rowPulse
                                                ? 'bg-amber-500'
                                                : 'bg-amber-400'
                                          }`}
                                          style={{ width: `${Math.min(100, row.teamBondEnergy)}%` }}
                                        />
                                      </div>
                                      {row.teamAegisActive && (
                                        <span className="shrink-0 rounded-full bg-sky-100 px-1.5 py-0.2 text-[9px] font-black text-sky-700 ring-1 ring-sky-300">
                                          🛡️防线中
                                        </span>
                                      )}
                                    </div>
                                  );
                                })()}
                              {isTeamExpanded && row.members && (
                                <div className="mt-1.5 space-y-1 border-t border-slate-100 pt-1.5">
                                  {row.members.map((m) => (
                                    <div
                                      key={m.id}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setInspectPlayerId(m.id);
                                        setRightTab('deck');
                                        setMobilePanelMode('expanded');
                                      }}
                                      title={`点击查看【${m.name}】完整卡组`}
                                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1 text-[10px] font-bold transition hover:bg-slate-50 ${
                                        m.bankrupt ? 'bg-slate-50/70 opacity-60' : 'bg-slate-50/40'
                                      }`}
                                    >
                                      <div className="flex min-w-0 flex-1 items-center gap-1.5">
                                        <div className="h-4 w-4 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-white">
                                          <PlayerAvatar
                                            avatarEmoji={m.avatarEmoji}
                                            avatarImage={m.avatarImage}
                                            alt={m.name}
                                            className="h-full w-full"
                                            emojiClassName="text-[10px]"
                                          />
                                        </div>
                                        <span className="truncate text-slate-700">{m.name}</span>
                                        {m.isSelf && (
                                          <span className="shrink-0 rounded bg-blue-100 px-1 py-0 text-[9px] font-black text-blue-700">
                                            我
                                          </span>
                                        )}
                                        {m.bankrupt && (
                                          <span className="shrink-0 rounded bg-slate-600 px-1 py-0 text-[9px] font-bold text-white">
                                            破产
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex shrink-0 items-center gap-2">
                                        <span className="inline-flex items-center gap-0.5 text-amber-700">
                                          {isSharedWallet ? (
                                            <span className="rounded bg-amber-100 px-1 py-0 text-[9px] font-black text-amber-800">
                                              {m.bankrupt ? '🏦 0' : '🏦 共用队库'}
                                            </span>
                                          ) : (
                                            <>
                                              <Coins className="h-2.5 w-2.5" />
                                              {m.cash}
                                            </>
                                          )}
                                        </span>
                                        <span className="min-w-[34px] text-right text-emerald-700">
                                          🐾 {m.animals} 只
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
                {game.players.map((p, idx) => {
                  const isTurn = idx === game.currentPlayerIndex;
                  const riding = p.animals.find((a) => a.instanceId === p.ridingAnimalId);
                  const ridingDef = riding ? getAnimalDef(riding.animalId) : null;
                  const ridingPower = riding && ridingDef ? ridingDef.attack + riding.bonusAttack : 0;
                  const biomeCounts = game.config.ecosystemSynergy
                    ? getOwnerEffectiveBiomeCounts(p, game.players, game.config)
                    : null;
                  const notableBiomes = biomeCounts
                    ? (Object.entries(biomeCounts) as Array<[BiomeType, number]>).filter(
                        ([, cnt]) => cnt >= ECOSYSTEM_SYNERGY_THRESHOLD - 1
                      )
                    : [];

                  return (
                    <div
                      key={p.id}
                      onClick={() => {
                        setInspectPlayerId(p.id);
                        setRightTab('deck');
                        setMobilePanelMode('expanded');
                      }}
                      title="点击查看该玩家的完整动物卡组与集字进度"
                      className={`cursor-pointer rounded-2xl border-2 p-3 transition hover:border-amber-400 hover:shadow-md ${
                        p.bankrupt
                          ? 'border-slate-200 bg-slate-100 opacity-55'
                          : p.id === mySlotId
                            ? isTurn
                              ? 'border-blue-600 bg-blue-50/85 ring-2 ring-blue-300 shadow-sm'
                              : 'border-blue-400 bg-blue-50/60'
                            : isTurn
                              ? 'border-amber-400 bg-amber-50/70 shadow-sm'
                              : 'border-slate-100 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden border-2 ${
                              p.isAI ? 'rounded-xl bg-slate-200' : 'rounded-full bg-white'
                            }`}
                            style={{ borderColor: p.color }}
                          >
                            <PlayerAvatar
                              avatarEmoji={p.avatarEmoji}
                              avatarImage={p.avatarImage}
                              alt={p.name}
                              className={p.isAI ? 'h-full w-full rounded-[9px]' : 'h-full w-full'}
                              emojiClassName="text-lg"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5 text-sm font-black text-slate-900">
                              <PlayerNameTag
                                playerId={p.id}
                                playerName={p.name}
                                mySlotId={mySlotId}
                              />
                              {game.config.teamMode === 'fixed_2v2' && p.teamId && (
                                <span
                                  className="inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-black shadow-2xs"
                                  style={{
                                    backgroundColor: TEAM_META[p.teamId].badgeBg,
                                    borderColor: TEAM_META[p.teamId].borderTint,
                                    color: TEAM_META[p.teamId].textColor,
                                  }}
                                >
                                  <span>{TEAM_META[p.teamId].emoji}</span>
                                  <span>{TEAM_META[p.teamId].shortName}</span>
                                </span>
                              )}
                              {game.config.teamMode === 'boss_hunt' && p.factionRole && (() => {
                                const allianceMeta =
                                  p.factionRole === 'alliance'
                                    ? getBossAllianceTeamMeta(p.teamId ?? game.config.bossAllianceTeamColor)
                                    : null;
                                return (
                                  <span
                                    className="inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-black shadow-2xs"
                                    style={
                                      p.factionRole === 'boss'
                                        ? {
                                            borderColor: '#A855F7',
                                            backgroundColor: BOSS_FACTION_META.color,
                                            color: BOSS_FACTION_META.solidTextColor,
                                          }
                                        : {
                                            borderColor: allianceMeta?.borderTint,
                                            backgroundColor: allianceMeta?.color ?? '#2563EB',
                                            color: allianceMeta?.solidTextColor ?? '#FFFFFF',
                                          }
                                    }
                                  >
                                    <span>{p.factionRole === 'boss' ? '👑' : '🛡️'}</span>
                                    <span>{p.factionRole === 'boss' ? '大魔王' : '勇者'}</span>
                                  </span>
                                );
                              })()}
                              {p.bankrupt && (
                                <span className="rounded bg-slate-600 px-1.5 py-0.5 text-[10px] text-white">
                                  破产
                                </span>
                              )}
                              {!p.isAI && p.autoManaged && !p.bankrupt && (
                                <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] text-white">
                                  🤖托管
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500">
                              <span className="inline-flex items-center gap-0.5 font-bold text-amber-700">
                                <Coins className="h-3 w-3" /> {visualCashMap[p.id] ?? p.cash}
                                {(game.config.teamMode === 'fixed_2v2' ||
                                  (game.config.teamMode === 'boss_hunt' &&
                                    p.factionRole === 'alliance')) &&
                                  game.config.teamEconomyMode === 'shared_wallet' &&
                                  !p.bankrupt && (
                                    <span
                                      title="联合金库模式：联盟共享此资金池"
                                      className="ml-0.5 rounded bg-amber-100 px-1 py-0 text-[9px] font-black text-amber-800"
                                    >
                                      🏦金库
                                    </span>
                                  )}
                              </span>
                              <span>·</span>
                              <span className="font-bold text-emerald-700">
                                🐾{' '}
                                {game.config.teamMode === 'boss_hunt'
                                  ? `${p.animals.length} 只`
                                  : `${p.animals.length}/${game.config.winAnimalCount}`}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          {riding && ridingDef ? (
                            <div className="rounded-xl bg-white px-2.5 py-1 text-right shadow-2xs">
                              <div className="flex items-center justify-end gap-1 text-xs font-bold text-slate-800">
                                <AnimalAvatar animalId={ridingDef.id} className="h-4 w-4" emojiClassName="text-xs" />
                                <span>{ridingDef.name}</span>
                                {riding.isBossCore && (
                                  <span
                                    title="魔王本命随身兽王：不占棋盘格子、免疫掉包/秒杀/被夺"
                                    className="rounded bg-purple-100 px-1 py-0 text-[9px] font-black text-purple-800"
                                  >
                                    👑本命
                                  </span>
                                )}
                              </div>
                              <div className="inline-flex items-center gap-0.5 text-[11px] font-black text-rose-600">
                                <Swords className="h-3 w-3" /> {ridingPower}
                              </div>
                            </div>
                          ) : (
                            <div className="rounded-xl bg-slate-200/70 px-2 py-1 text-[11px] font-semibold text-slate-500">
                              未骑行
                            </div>
                          )}
                          {!p.bankrupt && (
                            <span
                              role="button"
                              tabIndex={0}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleLocateTile(effectiveVisualPositions[p.id] ?? p.position, false);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleLocateTile(effectiveVisualPositions[p.id] ?? p.position, false);
                                }
                              }}
                              title={`在棋盘定位【${p.name}】当前位置`}
                              aria-label={`定位 ${p.name} 位置`}
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-amber-600 transition hover:scale-110 hover:bg-amber-100 hover:text-amber-800"
                            >
                              <MapPin className="h-4 w-4" />
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 全宽状态、特权、职业与生态套装徽章区（避免被右侧坐骑栏挤压成多行竖列） */}
                      <div className="mt-2 flex flex-wrap items-center gap-1 empty:hidden">
                        {p.id === mySlotId ? (
                          <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                            己方视角
                          </span>
                        ) : p.isAI ? (
                          <span className="rounded bg-slate-600 px-1.5 py-0.5 text-[10px] text-white">
                            🤖 AI
                          </span>
                        ) : (
                          <span
                            className="rounded px-1.5 py-0.5 text-[10px] text-white"
                            style={{ backgroundColor: p.color }}
                          >
                            真人
                          </span>
                        )}
                        {p.id !== mySlotId && p.isAI && p.aiPersonality && (
                          <span
                            className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800"
                            title={AI_PERSONALITY_META[p.aiPersonality].desc}
                          >
                            {AI_PERSONALITY_META[p.aiPersonality].badge}
                          </span>
                        )}
                        {START_CORNER_MAP[p.homeCornerId] && game.round >= 1 && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                            {START_CORNER_MAP[p.homeCornerId].emoji}
                            {START_CORNER_MAP[p.homeCornerId].shortName}
                          </span>
                        )}
                        {game.config.teamMode === 'boss_hunt' &&
                          p.factionRole === 'boss' &&
                          !p.bankrupt &&
                          Boolean(p.bossTenacity) && (
                            <span
                              className="rounded bg-fuchsia-100 px-1.5 py-0.5 text-[10px] font-black text-fuchsia-800"
                              title="魔王霸体韧性盾已充能（每3轮刷新，自动抵消单次禁足/回起点/奇遇坐牢）"
                            >
                              💠韧性盾
                            </span>
                          )}
                        {game.config.teamMode === 'boss_hunt' &&
                          p.factionRole === 'boss' &&
                          !p.bankrupt &&
                          (p.bossWeakenTurns ?? 0) > 0 && (
                            <span
                              className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-black text-rose-800"
                              title="魔王本命兽王当前处于破甲虚弱状态（战力 -250，持续至魔王下回合结束）"
                            >
                              💔破甲虚弱-250
                            </span>
                          )}
                        {p.jailTurnsLeft > 0 && (
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-white">
                            ⛓️狱{p.jailTurnsLeft}轮
                          </span>
                        )}
                        {p.jailFreeCards > 0 && (
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800" title="出狱券（坐牢自用或500金币售予他人）">
                            🎫出狱×{p.jailFreeCards}
                          </span>
                        )}
                        {(p.freeTollCharges ?? 0) > 0 && (
                          <span className="rounded bg-cyan-100 px-1.5 py-0.5 text-[10px] font-bold text-cyan-800" title="免路费护身符（踩他人动物自选免缴）">
                            🛡️免路费×{p.freeTollCharges}
                          </span>
                        )}
                        {(p.halfPriceBuyCharges ?? 0) > 0 && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800" title="半价驯兽券（买无主动物自选5折）">
                            🏷️半价×{p.halfPriceBuyCharges}
                          </span>
                        )}
                        {game.config.strategyCards && (p.strategyCards?.length ?? 0) > 0 && (
                          <span
                            className="rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-800"
                            title={
                              p.id === mySlotId || p.isLocalHuman
                                ? `持有策略手牌：${(p.strategyCards ?? [])
                                    .map((k) => STRATEGY_CARD_META[k]?.name ?? k)
                                    .join('、')}`
                                : `持有 ${p.strategyCards?.length ?? 0} 张隐藏策略手牌`
                            }
                          >
                            🃏手牌×{p.strategyCards?.length}
                          </span>
                        )}
                        {(p.tempAttackBoost ?? 0) > 0 && (
                          <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700" title="临时狂暴药水生效中（下回合开始前决斗战力+250）">
                            🧪攻+{p.tempAttackBoost}
                          </span>
                        )}
                        {p.teamRole && TEAM_ROLE_META[p.teamRole] && (
                          <span
                            className={`rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-black text-indigo-800 transition-transform ${
                              highlightedPassivePlayers[p.id]?.sourceKind === 'team_role' &&
                              highlightedPassivePlayers[p.id]?.sourceId === p.teamRole
                                ? 'animate-passive-badge-pulse ring-2 ring-amber-400'
                                : ''
                            }`}
                            title={`队内职业【${TEAM_ROLE_META[p.teamRole].name}】：${TEAM_ROLE_META[p.teamRole].description}`}
                          >
                            {TEAM_ROLE_META[p.teamRole].emoji}
                            {TEAM_ROLE_META[p.teamRole].badgeText}
                          </span>
                        )}
                        {p.lordTalent && LORD_TALENT_META[p.lordTalent] && (
                          <span
                            className={`rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-black text-amber-900 transition-transform ${
                              highlightedPassivePlayers[p.id]?.sourceKind === 'lord_talent' &&
                              highlightedPassivePlayers[p.id]?.sourceId === p.lordTalent
                                ? 'animate-passive-badge-pulse ring-2 ring-amber-400'
                                : ''
                            }`}
                            title={`领主天赋【${LORD_TALENT_META[p.lordTalent].name}】：${LORD_TALENT_META[p.lordTalent].description}`}
                          >
                            {LORD_TALENT_META[p.lordTalent].emoji}
                            {LORD_TALENT_META[p.lordTalent].name}
                          </span>
                        )}
                        {p.scoutDiceBoost && (
                          <span
                            className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800"
                            title="疾风神行生效中：下次普通掷骰双骰择优 +1 步"
                          >
                            🏃疾风+1
                          </span>
                        )}
                        {p.tinkerSlowByPlayerId && (
                          <span
                            className="rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-orange-800"
                            title="受敌方机关巧匠【迟滞绊马】影响：下次普通掷骰投 2 颗取小"
                          >
                            ⚙️迟滞取小
                          </span>
                        )}
                        {p.tinkerTollSabotage && (
                          <span
                            className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800"
                            title="受敌方机关巧匠【拆台掩护】影响：1 轮内名下动物收取过路费降低 25%"
                          >
                            ⚙️路费-25%
                          </span>
                        )}
                        {p.astrologerStepAdjust && (
                          <span
                            className="rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-800"
                            title="占星祭司【星轨微调】生效中：下次普通掷骰后可 ±1 步三选一"
                          >
                            🔮星轨±1
                          </span>
                        )}
                        {(p.ghostAttackBoost ?? 0) > 0 && (
                          <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-800" title="幽灵军师战意鼓舞（下场决斗战力加成）">
                            👻攻+{p.ghostAttackBoost}
                          </span>
                        )}
                        {(p.ghostTollDiscountRate ?? 0) > 0 && (
                          <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800" title="幽灵军师护盾庇护（下次踩敌方领地过路费减免）">
                            👻路费-{Math.round((p.ghostTollDiscountRate ?? 0) * 100)}%
                          </span>
                        )}
                        {p.bankrupt &&
                          ((game.config.teamMode === 'fixed_2v2' && game.config.teamReviveOrGhost) ||
                            (game.config.teamMode === 'boss_hunt' &&
                              game.config.bossGhostSupport !== false &&
                              p.factionRole === 'alliance')) &&
                          game.players.some(
                            (m) =>
                              m.id !== p.id &&
                              (game.config.teamMode === 'boss_hunt'
                                ? m.factionRole === 'alliance'
                                : m.teamId === p.teamId) &&
                              !m.bankrupt
                          ) && (
                            <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold text-purple-800" title="破产期间每轮化为幽灵助战存活队友">
                              👻{game.config.teamMode === 'boss_hunt' ? '幽灵祝福' : '幽灵军师'}
                            </span>
                          )}
                        {!p.bankrupt &&
                          game.config.bountyHunt &&
                          game.bounty &&
                          game.bounty.reward > 0 &&
                          (game.config.teamMode === 'fixed_2v2'
                            ? game.bounty.targetTeamId && p.teamId === game.bounty.targetTeamId
                            : game.bounty.targetPlayerId === p.id) && (
                            <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-black text-white" title="悬赏通缉目标">
                              🎯通缉 💰{game.bounty.reward}
                            </span>
                          )}
                        {(p.tempTollBoostRate ?? 0) > 0 && (
                          <span className="rounded bg-fuchsia-100 px-1.5 py-0.5 text-[10px] font-bold text-fuchsia-700" title="领地暴击印生效中（下回合开始前过路费+50%）">
                            💎路费+{Math.round((p.tempTollBoostRate ?? 0) * 100)}%
                          </span>
                        )}
                        {p.tempSlowCurse && (
                          <span className="rounded bg-cyan-100 px-1.5 py-0.5 text-[10px] font-bold text-cyan-800" title="寒冰拖步咒：下次移动最多走2步">
                            🧊限≤2步
                          </span>
                        )}
                        {(p.skipTurnsLeft ?? 0) > 0 && (
                          <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-orange-800" title="禁足封锁令生效中：下一次轮到其行动时将强制跳过 1 回合">
                            🔒下轮禁足
                          </span>
                        )}
                        {p.fateBond && (
                          <span
                            className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 ring-1 ring-amber-300"
                            title={`福祸相依契约生效中：与 ${p.fateBond.partnerName} 盈亏一人一半，入魔鬼转盘同进退`}
                          >
                            🤝契约:{p.fateBond.partnerName}
                          </span>
                        )}
                        {notableBiomes.map(([biome, cnt]) => {
                          const active = cnt >= ECOSYSTEM_SYNERGY_THRESHOLD;
                          return (
                            <span
                              key={biome}
                              title={
                                active
                                  ? `${BIOME_SHORT_LABELS[biome]}套装已激活：该生态动物过路费 +20%（上限+200）`
                                  : `${BIOME_SHORT_LABELS[biome]}生态差 ${ECOSYSTEM_SYNERGY_THRESHOLD - cnt} 只激活 +20% 路费`
                              }
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                active
                                  ? 'bg-teal-600 text-white shadow-2xs'
                                  : 'bg-teal-50 text-teal-800 ring-1 ring-teal-200'
                              }`}
                            >
                              {BIOME_ICONS[biome]}
                              {BIOME_SHORT_LABELS[biome]} {cnt}/{ECOSYSTEM_SYNERGY_THRESHOLD}
                              {active ? ' (+20%)' : ''}
                            </span>
                          );
                        })}
                      </div>

                      {/* 最近金币变动完整明细条（移出头部避免挤压布局，且不限制字数完整折行展示） */}
                      {playerCashBadges[p.id] && (
                        <div
                          className={`mt-2 rounded-xl border px-2.5 py-1 text-[11px] leading-snug font-black break-words ${
                            playerCashBadges[p.id].delta >= 0
                              ? 'border-emerald-200 bg-emerald-50/90 text-emerald-700'
                              : 'border-rose-200 bg-rose-50/90 text-rose-700'
                          }`}
                        >
                          {playerCashBadges[p.id].delta >= 0 ? '📈 ' : '💸 '}
                          {playerCashBadges[p.id].delta >= 0
                            ? `+${playerCashBadges[p.id].delta}`
                            : playerCashBadges[p.id].delta}{' '}
                          {playerCashBadges[p.id].reason}
                        </div>
                      )}

                      {/* 本地可控玩家的职业主动技紧凑入口（移入战况卡片释放上方操作栏空间） */}
                      {!p.bankrupt &&
                        !isSpectator &&
                        (p.id === mySlotId || (p.isLocalHuman && isHost)) &&
                        (() => {
                          const skillStatus = getTeamRoleSkillStatus(game, p);
                          if (!skillStatus) return null;
                          const isTurnSkillReady =
                            game.phase === 'WAIT_ROLL' &&
                            canOperateCurrent &&
                            currentPlayer?.id === p.id &&
                            !effectiveIsAnimating &&
                            !p.autoManaged;
                          const canFireNow = isTurnSkillReady && skillStatus.canCast;
                          return (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setTeamRoleSkillModalPlayerId(p.id);
                              }}
                              title={skillStatus.tip}
                              className={`mt-2 flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-left transition active:scale-[0.99] ${
                                canFireNow
                                  ? 'border-indigo-300 bg-gradient-to-r from-indigo-50/95 via-white to-sky-50/90 shadow-xs hover:border-indigo-400'
                                  : !skillStatus.isReady || !skillStatus.hasRequirement
                                    ? 'border-slate-200 bg-white/80 hover:border-slate-300'
                                    : 'border-indigo-200/80 bg-white/85 hover:border-indigo-300'
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-1.5 text-[11px]">
                                <span className="shrink-0 text-sm leading-none">{skillStatus.emoji}</span>
                                <span className="shrink-0 font-black text-slate-900">
                                  {skillStatus.label}
                                </span>
                                <span
                                  className={`truncate text-[10.5px] font-bold ${
                                    canFireNow
                                      ? 'text-emerald-700'
                                      : !skillStatus.isReady
                                        ? 'text-slate-500'
                                        : !skillStatus.hasRequirement
                                          ? 'text-amber-700'
                                          : 'text-slate-500'
                                  }`}
                                >
                                  {canFireNow
                                    ? '· 本回合可发动'
                                    : !skillStatus.isReady
                                      ? `· 第${skillStatus.readyRound}轮就绪`
                                      : !skillStatus.hasRequirement
                                        ? `· ${skillStatus.missingReason}`
                                        : '· 待回合发动'}
                                </span>
                              </div>
                              <span
                                className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-0.5 text-[10.5px] font-black shadow-2xs ${
                                  canFireNow
                                    ? skillStatus.readyCls
                                    : 'border border-slate-200 bg-slate-100 text-slate-700'
                                }`}
                              >
                                {canFireNow ? '⚡ 发动' : '查看'}
                              </span>
                            </button>
                          );
                        })()}

                      {/* 直接展示拥有的动物小标签，点单个动物徽章可在棋盘一键高亮定位 */}
                      {p.animals.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1 border-t border-slate-200/60 pt-2">
                          {p.animals.map((a) => {
                            const def = getAnimalDef(a.animalId);
                            const isR = a.instanceId === p.ridingAnimalId;
                            const biomeCountForP = biomeCounts ? biomeCounts[def.biome] : 0;
                            const biomeSetActive = biomeCountForP >= ECOSYSTEM_SYNERGY_THRESHOLD;
                            const weatherAdj = game.config.ecoWeather
                              ? calcWeatherTollAdjust(
                                  def.defense,
                                  def.tags,
                                  game.ecoWeather?.currentId
                                )
                              : 0;
                            const tollMeta = calcEffectiveAnimalToll(
                              def.defense,
                              biomeCountForP,
                              game.config,
                              p.tempTollBoostRate ?? 0,
                              weatherAdj
                            );
                            return (
                              <button
                                key={a.instanceId}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleLocateTile(a.tileId);
                                }}
                                title={
                                  game.config.ecosystemSynergy
                                    ? `${BIOME_SHORT_LABELS[def.biome]}生态 · 过路费 ${tollMeta.totalToll}${
                                        tollMeta.synergyExtra > 0 ? `（含套装+${tollMeta.synergyExtra}）` : ''
                                      } · 点击定位【${def.name}】`
                                    : `点击在棋盘高亮定位【${def.name}】`
                                }
                                className={`inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11px] font-bold transition hover:scale-105 hover:ring-fuchsia-400 ${
                                  isR
                                    ? 'bg-amber-100 text-amber-900 ring-1 ring-amber-400'
                                    : biomeSetActive
                                      ? 'bg-teal-50 text-teal-900 ring-1 ring-teal-400'
                                      : 'bg-white text-slate-700 ring-1 ring-slate-200'
                                }`}
                              >
                                {game.config.ecosystemSynergy && (
                                  <span className="text-[10px]" aria-label={BIOME_SHORT_LABELS[def.biome]}>
                                    {BIOME_ICONS[def.biome]}
                                  </span>
                                )}
                                <AnimalAvatar animalId={def.id} className="h-3.5 w-3.5" emojiClassName="text-[11px]" />
                                {def.name}
                                {a.bonusAttack !== 0 && (
                                  <span
                                    className={`text-[10px] ${
                                      a.bonusAttack > 0 ? 'text-emerald-600' : 'text-rose-600'
                                    }`}
                                  >
                                    {a.bonusAttack > 0 ? `+${a.bonusAttack}` : a.bonusAttack}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                          <span className="ml-auto text-[10px] font-bold text-amber-700">详情 ›</span>
                        </div>
                      )}

                      {game.config.bankruptBuyback &&
                        !p.bankrupt &&
                        (p.bankruptBuybacks?.length ?? 0) > 0 &&
                        (() => {
                          const activeBuybacks = (p.bankruptBuybacks ?? []).filter((offer) => {
                            const tile = game.board[offer.tileId];
                            return (
                              tile &&
                              tile.ownerId === null &&
                              tile.animalId === offer.animalId &&
                              game.round <= offer.expiresAtRound
                            );
                          });
                          if (activeBuybacks.length === 0) return null;
                          const buybackCap = calcBankruptBuybackAnimalCap(game.config.winAnimalCount);
                          const pausedByCap = p.animals.length >= buybackCap;
                          return (
                            <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-dashed border-emerald-200 pt-1.5">
                              <span className="text-[10px] font-black text-emerald-700">🔄 待回购:</span>
                              {pausedByCap && (
                                <span
                                  className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500"
                                  title={`当前已拥有 ${p.animals.length} 只（已达赎回上限 ${buybackCap} 只），暂不触发赎回`}
                                >
                                  已达{buybackCap}只暂停
                                </span>
                              )}
                              {activeBuybacks.map((offer) => {
                                const def = getAnimalDef(offer.animalId);
                                const quote = calcBankruptBuybackQuote(
                                  def.attack,
                                  offer.soldRound,
                                  Math.max(game.round, offer.soldRound + 1)
                                );
                                const isNextRoundStart = game.round <= offer.soldRound;
                                const remRounds = quote?.remainingRounds ?? 8;
                                return (
                                  <button
                                    key={offer.tileId}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleLocateTile(offer.tileId);
                                    }}
                                    title={
                                      isNextRoundStart
                                        ? `下轮起可按 120% (${quote?.buybackPrice ?? Math.round(def.attack * 1.2)}) 回购【${def.name}】，点此定位`
                                        : `当前回购价 ${quote?.buybackPrice} (${quote?.ratePercent}%) · 剩余 ${remRounds} 轮，点此定位`
                                    }
                                    className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50/80 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 transition hover:bg-emerald-100"
                                  >
                                    <AnimalAvatar
                                      animalId={def.id}
                                      className="h-3 w-3"
                                      emojiClassName="text-[10px]"
                                    />
                                    <span>{def.name}</span>
                                    <span className="text-emerald-600">
                                      {isNextRoundStart
                                        ? `下轮120%`
                                        : `${quote?.ratePercent}%·余${remRounds}轮`}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          );
                        })()}
                    </div>
                  );
                })}
              </div>
            )}

            {rightTab === 'deck' && deckTargetPlayer && (
              <div className="space-y-3">
                {/* 玩家切换栏，随时切换查看自己或对手动物 */}
                <div className="flex flex-wrap gap-1.5">
                  {game.players.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setInspectPlayerId(p.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold transition ${
                        deckTargetPlayer.id === p.id
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <PlayerAvatar
                        avatarEmoji={p.avatarEmoji}
                        avatarImage={p.avatarImage}
                        alt={p.name}
                        className="h-4 w-4 shrink-0 border border-white/60 bg-white"
                        emojiClassName="text-xs"
                      />
                      <span
                        className={
                          p.id === mySlotId
                            ? deckTargetPlayer.id === p.id
                              ? 'font-black text-white'
                              : 'font-black text-slate-800'
                            : ''
                        }
                      >
                        {p.id === mySlotId ? '我' : p.name}
                      </span>
                      <span className="opacity-80">{p.animals.length}</span>
                    </button>
                  ))}
                </div>
                {/* 领主天赋 & 队内职业分工专属卡片（开启对应模式时在卡组面板清晰展示完整效果） */}
                {game.config.lordTalents && (() => {
                  const talentMeta = deckTargetPlayer.lordTalent
                    ? LORD_TALENT_META[deckTargetPlayer.lordTalent]
                    : null;
                  return talentMeta ? (
                    <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/90 to-yellow-50/70 p-3 shadow-2xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-black text-amber-950">
                          <span className="text-base leading-none">{talentMeta.emoji}</span>
                          <span>领主天赋 · {talentMeta.name}</span>
                        </div>
                        <span
                          className="shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-black text-white shadow-2xs"
                          style={{ backgroundColor: talentMeta.accentColor }}
                        >
                          {talentMeta.badgeText}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed font-medium text-amber-900/90">
                        {talentMeta.description}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-amber-200 bg-amber-50/50 px-3 py-2 text-[11px] font-bold text-amber-700">
                      🎯 开局尚未觉醒领主天赋
                    </div>
                  );
                })()}
                {game.config.teamMode === 'fixed_2v2' &&
                  game.config.teamRoles &&
                  (() => {
                    const roleMeta = deckTargetPlayer.teamRole
                      ? TEAM_ROLE_META[deckTargetPlayer.teamRole]
                      : null;
                    const activeSkillStatus = getTeamRoleSkillStatus(game, deckTargetPlayer);
                    const canOpenSkillPanel =
                      !isSpectator &&
                      !deckTargetPlayer.bankrupt &&
                      (deckTargetPlayer.id === mySlotId || (deckTargetPlayer.isLocalHuman && isHost));
                    const canCastSkillInDeck =
                      canOpenSkillPanel &&
                      game.phase === 'WAIT_ROLL' &&
                      canOperateCurrent &&
                      currentPlayer?.id === deckTargetPlayer.id &&
                      !effectiveIsAnimating &&
                      !deckTargetPlayer.autoManaged &&
                      Boolean(activeSkillStatus?.canCast);
                    return roleMeta ? (
                      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/90 to-sky-50/70 p-3 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs font-black text-indigo-950">
                            <span className="text-base leading-none">{roleMeta.emoji}</span>
                            <span>队内职业 · {roleMeta.name}</span>
                          </div>
                          <span
                            className="shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-black text-white shadow-2xs"
                            style={{ backgroundColor: roleMeta.accentColor }}
                          >
                            {roleMeta.badgeText}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11px] leading-relaxed font-medium text-indigo-900/90">
                          {roleMeta.description}
                        </p>
                        {activeSkillStatus && (
                          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                            <div
                              className={`inline-flex items-center gap-1 rounded-lg bg-white/85 px-2 py-0.5 text-[10.5px] font-black ring-1 ${
                                activeSkillStatus.isReady && !activeSkillStatus.hasRequirement
                                  ? 'text-amber-700 ring-amber-200'
                                  : activeSkillStatus.deckRingCls
                              }`}
                            >
                              {!activeSkillStatus.isReady
                                ? `⏳ 【${activeSkillStatus.label}】冷却中（第 ${activeSkillStatus.readyRound} 轮就绪）`
                                : !activeSkillStatus.hasRequirement
                                  ? activeSkillStatus.deckWaitReqText
                                  : activeSkillStatus.deckReadyText}
                            </div>
                            {canOpenSkillPanel && (
                              <button
                                type="button"
                                onClick={() => setTeamRoleSkillModalPlayerId(deckTargetPlayer.id)}
                                className={`shrink-0 rounded-lg px-2.5 py-0.5 text-[10.5px] font-black shadow-2xs transition active:scale-95 ${
                                  canCastSkillInDeck
                                    ? activeSkillStatus.readyCls
                                    : 'border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50'
                                }`}
                              >
                                {canCastSkillInDeck ? '⚡ 立即发动' : '查看详情'}
                              </button>
                            )}
                          </div>
                        )}
                        {deckTargetPlayer.teamRole === 'guardian' && (
                          <div className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-white/85 px-2 py-0.5 text-[10.5px] font-black text-sky-700 ring-1 ring-sky-200">
                            {game.round > 0 && (deckTargetPlayer.guardianAidUsedRound ?? 0) >= game.round
                              ? '⏳ 本轮队友过路费保险已触发'
                              : '✅ 本轮队友保险就绪（队友实付≥300金补+100）'}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/50 px-3 py-2 text-[11px] font-bold text-indigo-700">
                        🛡️ 开局尚未认领队内职业
                      </div>
                    );
                  })()}
                {/* 持有特权道具券一览（出狱券 / 免路费护身符 / 半价驯兽券） */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs">
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-800">
                    <span>🎒</span>
                    <PlayerAvatar
                      avatarEmoji={deckTargetPlayer.avatarEmoji}
                      avatarImage={deckTargetPlayer.avatarImage}
                      alt={deckTargetPlayer.name}
                      className="h-4 w-4 shrink-0 border bg-white"
                      emojiClassName="text-xs"
                    />
                    <PlayerNameTag
                      playerId={deckTargetPlayer.id}
                      playerName={deckTargetPlayer.name}
                      mySlotId={mySlotId}
                    />
                    <span>的持有道具券</span>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    <div
                      className={`rounded-xl p-2 text-center ring-1 ${
                        deckTargetPlayer.jailFreeCards > 0
                          ? 'bg-emerald-50 text-emerald-900 ring-emerald-200'
                          : 'bg-slate-50 text-slate-400 ring-slate-200/70'
                      }`}
                      title="入狱时免费出狱，或别人出狱时决定是否 500 金币售出"
                    >
                      <div className="text-xs font-extrabold">🎫 出狱券</div>
                      <div className="mt-0.5 text-sm font-black">×{deckTargetPlayer.jailFreeCards}</div>
                    </div>
                    <div
                      className={`rounded-xl p-2 text-center ring-1 ${
                        (deckTargetPlayer.freeTollCharges ?? 0) > 0
                          ? 'bg-cyan-50 text-cyan-900 ring-cyan-200'
                          : 'bg-slate-50 text-slate-400 ring-slate-200/70'
                      }`}
                      title="踩到别人动物且需交费时，自选是否消耗 1 张免单"
                    >
                      <div className="text-xs font-extrabold">🛡️ 免路费</div>
                      <div className="mt-0.5 text-sm font-black">
                        ×{deckTargetPlayer.freeTollCharges ?? 0}
                      </div>
                    </div>
                    <div
                      className={`rounded-xl p-2 text-center ring-1 ${
                        (deckTargetPlayer.halfPriceBuyCharges ?? 0) > 0
                          ? 'bg-amber-50 text-amber-900 ring-amber-200'
                          : 'bg-slate-50 text-slate-400 ring-slate-200/70'
                      }`}
                      title="购买无主动物时，自选打 5 折使用或原价买下保留"
                    >
                      <div className="text-xs font-extrabold">🏷️ 半价券</div>
                      <div className="mt-0.5 text-sm font-black">
                        ×{deckTargetPlayer.halfPriceBuyCharges ?? 0}
                      </div>
                    </div>
                  </div>
                </div>

                {game.config.strategyCards && (
                  <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-3">
                    <div className="flex items-center justify-between text-xs font-black text-violet-900">
                      <span>
                        🃏 策略手牌槽 ({deckTargetPlayer.strategyCards?.length ?? 0}/
                        {getPlayerStrategyHandLimit(deckTargetPlayer)})
                      </span>
                      <span className="text-[10px] font-bold text-violet-600">
                        {deckTargetPlayer.usedStrategyCardThisTurn ? '本回合已使用' : '投骰前可用1张'}
                      </span>
                    </div>
                    {(deckTargetPlayer.strategyCards?.length ?? 0) === 0 ? (
                      <div className="mt-1.5 text-[11px] font-medium text-slate-400">
                        暂无策略手牌
                      </div>
                    ) : deckTargetPlayer.id === mySlotId || deckTargetPlayer.isLocalHuman ? (
                      <div className="mt-2 space-y-1.5">
                        {(deckTargetPlayer.strategyCards ?? []).map((kind, i) => {
                          const meta = STRATEGY_CARD_META[kind];
                          return (
                            <div
                              key={`${kind}-${i}`}
                              className="flex items-center justify-between rounded-xl bg-white px-2.5 py-1.5 text-xs ring-1 ring-violet-200/80"
                            >
                              <span className="font-black text-slate-800">
                                {meta.emoji} {meta.name}
                              </span>
                              <span className="text-[10px] font-semibold text-violet-700">
                                {meta.shortHint}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="mt-1.5 text-[11px] font-semibold text-violet-700">
                        🔒 对手手牌保密（共持有 {deckTargetPlayer.strategyCards?.length} 张）
                      </div>
                    )}
                  </div>
                )}

                {game.config.ecosystemSynergy && (() => {
                  const targetBiomes = getOwnerEffectiveBiomeCounts(
                    deckTargetPlayer,
                    game.players,
                    game.config
                  );
                  const biomeOrder: BiomeType[] = ['forest', 'savanna', 'ocean', 'polar', 'mountain', 'wetland'];
                  return (
                    <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-3">
                      <div className="flex items-center justify-between text-xs font-black text-teal-900">
                        <span>🌿 生态套装羁绊（凑齐 {ECOSYSTEM_SYNERGY_THRESHOLD} 只）</span>
                        <span className="rounded bg-teal-600 px-1.5 py-0.5 text-[10px] text-white">
                          路费 +20% (顶+200)
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-1.5">
                        {biomeOrder.map((b) => {
                          const cnt = targetBiomes[b];
                          const active = cnt >= ECOSYSTEM_SYNERGY_THRESHOLD;
                          return (
                            <div
                              key={b}
                              className={`rounded-xl px-2 py-1.5 text-center text-[11px] font-bold ring-1 ${
                                active
                                  ? 'bg-teal-600 text-white ring-teal-700 shadow-2xs'
                                  : cnt > 0
                                    ? 'bg-white text-teal-900 ring-teal-300'
                                    : 'bg-white/60 text-slate-400 ring-slate-200/80'
                              }`}
                            >
                              <div>
                                {BIOME_ICONS[b]} {BIOME_SHORT_LABELS[b]}
                              </div>
                              <div className="mt-0.5 text-xs font-black">
                                {cnt}/{ECOSYSTEM_SYNERGY_THRESHOLD}
                                {active ? ' ✓' : ''}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                <div className="rounded-2xl bg-amber-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5 text-xs font-black text-amber-900">
                      <PlayerAvatar
                        avatarEmoji={deckTargetPlayer.avatarEmoji}
                        avatarImage={deckTargetPlayer.avatarImage}
                        alt={deckTargetPlayer.name}
                        className="h-4 w-4 shrink-0 border bg-white"
                        emojiClassName="text-xs"
                      />
                      <PlayerNameTag
                        playerId={deckTargetPlayer.id}
                        playerName={deckTargetPlayer.name}
                        mySlotId={mySlotId}
                      />
                      <span>的集字进度</span>
                    </div>
                    {!isSpectator &&
                      (deckTargetPlayer.id === mySlotId ||
                        (deckTargetPlayer.isLocalHuman && isHost)) && (() => {
                        const isMyTurnReady =
                          deckTargetPlayer.id === currentPlayer?.id &&
                          game.phase === 'WAIT_ROLL' &&
                          canOperateCurrent &&
                          currentPlayer.jailTurnsLeft === 0;
                        const canHighlightCoop = isMyTurnReady && activeWordCoopOptions.length > 0;
                        return (
                          <button
                            type="button"
                            disabled={isActionPending || effectiveIsAnimating}
                            onClick={() => setWordCoopModalOpen(true)}
                            title={
                              canHighlightCoop
                                ? '场上有玩家与你字牌互补，点击发起拼字合作分红'
                                : '查看合作拼字分红规则与当前可凑套搭档'
                            }
                            className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[10px] leading-tight font-extrabold transition disabled:opacity-60 ${
                              canHighlightCoop
                                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-2xs ring-1 ring-emerald-300/80 hover:brightness-105 active:scale-95'
                                : 'border border-amber-300/80 bg-white/80 text-amber-800 hover:bg-amber-100/80 active:scale-95'
                            }`}
                          >
                            <span className="text-[11px] leading-none">🤝</span>
                            <span>拼字</span>
                            {canHighlightCoop && (
                              <span className="rounded-full bg-white/25 px-1 text-[9px] font-black text-white">
                                {activeWordCoopOptions.length}
                              </span>
                            )}
                          </button>
                        );
                      })()}
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {WORD_SETS.map((ws) => {
                      const owned = deckTargetPlayer.wordProgress[ws.id] ?? [];
                      return (
                        <div key={ws.id} className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700">
                            {ws.name} (奖{ws.reward})
                          </span>
                          <div className="flex gap-1">
                            {ws.chars.map((c) => (
                              <span
                                key={c}
                                className={`flex h-5 w-5 items-center justify-center rounded font-black ${
                                  owned.includes(c)
                                    ? 'bg-amber-500 text-white'
                                    : 'bg-white text-slate-300'
                                }`}
                              >
                                {c}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {(() => {
                  const activeWeatherId = game.config.ecoWeather
                    ? (game.ecoWeather?.currentId ?? null)
                    : null;
                  const weatherLabel = activeWeatherId
                    ? `${ECO_WEATHER_META[activeWeatherId].emoji}${ECO_WEATHER_META[activeWeatherId].shortTag}`
                    : undefined;
                  const tempRageBoost = Math.max(0, deckTargetPlayer.tempAttackBoost ?? 0);
                  const ghostAtkBoost = Math.max(0, deckTargetPlayer.ghostAttackBoost ?? 0);
                  const passiveAtkBoost = getOwnerPassiveDuelAttackBonus(deckTargetPlayer, game.config);
                  const tempAttackBoost = tempRageBoost + ghostAtkBoost + passiveAtkBoost;
                  const deckAttackBreakdowns = deckTargetPlayer.animals.map((a) => {
                    const def = getAnimalDef(a.animalId);
                    const weatherAtk = activeWeatherId
                      ? getWeatherDuelBonusBreakdown(def.tags, 'attacker', activeWeatherId)
                      : { totalBonus: 0, baseTagBonus: 0, climbDefendBonus: 0 };
                    const weatherDef = activeWeatherId
                      ? getWeatherDuelBonusBreakdown(def.tags, 'defender', activeWeatherId)
                      : { totalBonus: 0, baseTagBonus: 0, climbDefendBonus: 0 };
                    return { a, def, weatherAtk, weatherDef };
                  });

                  const weatherPosCount = deckAttackBreakdowns.filter(
                    (item) => item.weatherAtk.totalBonus > 0
                  ).length;
                  const weatherNegCount = deckAttackBreakdowns.filter(
                    (item) => item.weatherAtk.totalBonus < 0
                  ).length;
                  const weatherClimbCount = deckAttackBreakdowns.filter(
                    (item) => item.weatherDef.climbDefendBonus > 0
                  ).length;
                  const permBoostCount = deckTargetPlayer.animals.filter(
                    (a) => a.bonusAttack !== 0
                  ).length;

                  const weatherAtkRuleText =
                    activeWeatherId === 'blizzard'
                      ? `❄️ 暴雪季：极地/巨型 攻+120${
                          deckTargetPlayer.animals.length > 0 ? `（${weatherPosCount}只生效）` : ''
                        }`
                      : activeWeatherId === 'drought'
                        ? `☀️ 烈日季：沙漠/有毒 攻+150 · 游水 攻-80${
                            deckTargetPlayer.animals.length > 0
                              ? `（${weatherPosCount}增/${weatherNegCount}减）`
                              : ''
                          }`
                        : activeWeatherId === 'night_hunt'
                          ? `🌙 狩猎季：肉食/夜行/斗兽棋 攻+130 · 爬树迎战 +100${
                              deckTargetPlayer.animals.length > 0
                                ? `（${weatherPosCount}只出战+${weatherClimbCount}只迎战）`
                                : ''
                            }`
                          : null;

                  const hasDeckAttackFactors =
                    Boolean(weatherAtkRuleText) ||
                    tempAttackBoost !== 0 ||
                    tempRageBoost > 0 ||
                    ghostAtkBoost > 0 ||
                    passiveAtkBoost !== 0 ||
                    permBoostCount > 0;

                  return (
                    <>
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-slate-600">
                          <span>
                            已拥有动物 ({deckTargetPlayer.animals.length}/{game.config.winAnimalCount})
                          </span>
                          {hasDeckAttackFactors && (
                            <span className="text-[10px] font-bold text-slate-400">
                              下方攻击力已计入实时加成
                            </span>
                          )}
                        </div>

                        {hasDeckAttackFactors && (
                          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/90 px-2.5 py-2">
                            <span className="text-[10px] font-black text-slate-500">
                              ⚔️ 战力修正因素：
                            </span>
                            {weatherAtkRuleText && (
                              <span
                                title={
                                  activeWeatherId
                                    ? ECO_WEATHER_META[activeWeatherId].summary
                                    : undefined
                                }
                                className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                                  activeWeatherId === 'blizzard'
                                    ? 'bg-sky-100 text-sky-800 ring-1 ring-sky-200'
                                    : activeWeatherId === 'drought'
                                      ? 'bg-amber-100 text-amber-900 ring-1 ring-amber-200'
                                      : 'bg-violet-100 text-violet-800 ring-1 ring-violet-200'
                                }`}
                              >
                                {weatherAtkRuleText}
                              </span>
                            )}
                            {tempRageBoost > 0 && (
                              <span
                                title="使用狂暴药水带来的临时决斗攻击力加成，持续至下次回合开始前"
                                className="inline-flex items-center rounded-md bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-800 ring-1 ring-rose-200"
                              >
                                🧪 狂暴药水：全动物攻 +{tempRageBoost}（下回合前有效）
                              </span>
                            )}
                            {ghostAtkBoost > 0 && (
                              <span
                                title="幽灵军师战意鼓舞：下场红星/2v2决斗临时加攻"
                                className="inline-flex items-center rounded-md bg-violet-100 px-2 py-0.5 text-[10px] font-extrabold text-violet-800 ring-1 ring-violet-200"
                              >
                                👻 幽灵鼓舞：下场决斗攻 +{ghostAtkBoost}
                              </span>
                            )}
                            {passiveAtkBoost !== 0 && (
                              <span
                                title="当前职业分工/领主天赋带来的常驻决斗战力修正"
                                className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-extrabold ring-1 ${
                                  passiveAtkBoost > 0
                                    ? 'bg-rose-100 text-rose-800 ring-rose-200'
                                    : 'bg-amber-100 text-amber-900 ring-amber-200'
                                }`}
                              >
                                ⚔️ 天赋/职业修正：决斗攻 {passiveAtkBoost > 0 ? `+${passiveAtkBoost}` : passiveAtkBoost}
                              </span>
                            )}
                            {permBoostCount > 0 && (
                              <span
                                title="通过绿星、奇遇或决斗等获得的单只动物永久攻击力变化"
                                className="inline-flex items-center rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 ring-1 ring-emerald-200"
                              >
                                🌟 永久强化：{permBoostCount} 只已改攻
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {deckTargetPlayer.animals.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
                          尚未收服动物，快投骰子去占领栖息地吧！
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {deckAttackBreakdowns.map(({ a, def, weatherAtk, weatherDef }) => {
                            const ownerBiomeCnt = game.config.ecosystemSynergy
                              ? getOwnerEffectiveBiomeCounts(deckTargetPlayer, game.players, game.config)[
                                  def.biome
                                ]
                              : 0;
                            const weatherAdj = activeWeatherId
                              ? calcWeatherTollAdjust(def.defense, def.tags, activeWeatherId)
                              : 0;
                            const deckPassiveToll = getOwnerPassiveTollConfig(deckTargetPlayer);
                            const tollInfo = calcEffectiveAnimalToll(
                              def.defense,
                              ownerBiomeCnt,
                              game.config,
                              deckTargetPlayer.tempTollBoostRate ?? 0,
                              weatherAdj,
                              deckPassiveToll.rate,
                              deckPassiveToll.maxExtra
                            );
                            return (
                              <div
                                key={a.instanceId}
                                onClick={() => handleLocateTile(a.tileId)}
                                title="点击在棋盘高亮定位该动物位置"
                                className="cursor-pointer rounded-2xl transition hover:ring-2 hover:ring-fuchsia-400"
                              >
                                <AnimalCard
                                  compact
                                  animalId={a.animalId}
                                  bonusAttack={a.bonusAttack}
                                  tempAttackBoost={tempAttackBoost}
                                  weatherAttackExtra={weatherAtk.totalBonus}
                                  weatherAttackDefendExtra={weatherDef.climbDefendBonus}
                                  effectiveDefense={tollInfo.totalToll}
                                  synergyExtra={tollInfo.synergyExtra}
                                  tollBoostExtra={tollInfo.tollBoostExtra}
                                  weatherExtra={tollInfo.weatherExtra}
                                  weatherLabel={weatherLabel}
                                  tollMultiplier={game.config.tollMultiplier}
                                  isRiding={a.instanceId === deckTargetPlayer.ridingAnimalId}
                                  showBiomeBadge={Boolean(game.config.ecosystemSynergy)}
                                />
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}

            {rightTab === 'logs' && (
              <div className="space-y-2">
                {visibleLogs.map((log) => (
                  <RichGameLogRow
                    key={log.id}
                    log={log}
                    players={game.players}
                    mySlotId={mySlotId}
                  />
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* 局内所有互动弹窗 & 终局结算 */}
      <Suspense fallback={null}>
        <ActionModals
          game={game}
          mySlotId={mySlotId}
          canControlCurrent={canOperatePendingActor}
          suppressModal={effectiveIsAnimating}
          suppressGameOver={suppressGameOverModal}
          duelOutro={duelOutro}
          onAction={dispatchAction}
          isHost={isHost}
          onRestartToLobby={onRestartToLobby}
          recentDanmaku={danmakuList}
          onRecommendPick={(emoji, text) => handleSendEmote(emoji, text, text)}
        />
      </Suspense>

      {/* 投骰前主动策略手牌使用弹窗 */}
      {game.config.strategyCards &&
        currentPlayer &&
        strategyModalOpen &&
        game.phase === 'WAIT_ROLL' &&
        canOperateCurrent &&
        !effectiveIsAnimating && (
          <Suspense fallback={null}>
            <StrategyCardModal
              open
              game={game}
              player={currentPlayer}
              disabled={isActionPending || effectiveIsAnimating}
              onClose={() => setStrategyModalOpen(false)}
              onUseCard={(act) => {
                setStrategyModalOpen(false);
                void dispatchAction(currentPlayer.id, act);
              }}
            />
          </Suspense>
        )}

      {/* 固定组队 2v2：职业主动技双框弹窗（战况/卡组随时可预览，满足发动条件回合自动弹出） */}
      {game.config.teamMode === 'fixed_2v2' &&
        game.config.teamRoles &&
        teamRoleSkillModalPlayerId &&
        !effectiveIsAnimating &&
        (() => {
          const skillTargetPlayer = game.players.find((p) => p.id === teamRoleSkillModalPlayerId);
          if (!skillTargetPlayer || skillTargetPlayer.bankrupt) return null;
          const canCastTurn =
            !isSpectator &&
            game.phase === 'WAIT_ROLL' &&
            canOperateCurrent &&
            skillTargetPlayer.id === currentPlayer?.id &&
            !skillTargetPlayer.autoManaged;
          const previewReason = !canCastTurn
            ? '当前仅预览技能详情，请等待轮到你回合「投骰前」再发动'
            : undefined;
          return (
            <Suspense fallback={null}>
              <TeamRoleSkillModal
                open
                game={game}
                player={skillTargetPlayer}
                disabled={isActionPending || effectiveIsAnimating || !canCastTurn}
                previewOnlyReason={previewReason}
                onClose={() => setTeamRoleSkillModalPlayerId(null)}
                onCast={(act) => {
                  setTeamRoleSkillModalPlayerId(null);
                  void dispatchAction(skillTargetPlayer.id, act);
                }}
              />
            </Suspense>
          );
        })()}

      {/* 固定组队 2v2：羁绊合体技三选一弹窗（战况组队面板随时可预览，轮到己方投骰前可发动） */}
      {game.config.teamMode === 'fixed_2v2' &&
        game.config.teamBondUltimate &&
        teamBondModalOpen &&
        !effectiveIsAnimating &&
        (() => {
          const bondViewer =
            (game.phase === 'WAIT_ROLL' && canOperateCurrent ? currentPlayer : myPlayer) ??
            currentPlayer;
          if (!bondViewer || bondViewer.bankrupt || !bondViewer.teamId) return null;
          const canCastTurn =
            !isSpectator &&
            game.phase === 'WAIT_ROLL' &&
            canOperateCurrent &&
            bondViewer.id === currentPlayer?.id;
          const isAllyAITurn =
            !canCastTurn &&
            game.phase === 'WAIT_ROLL' &&
            !bondViewer.isAI &&
            !bondViewer.autoManaged &&
            Boolean(bondViewer.teamId) &&
            currentPlayer?.id !== bondViewer.id &&
            currentPlayer?.teamId === bondViewer.teamId &&
            Boolean(currentPlayer?.isAI);
          const previewReason = !canCastTurn
            ? isAllyAITurn
              ? 'AI 队友不会抢放合体技，发动主动权保留给你，请等待轮到你回合「投骰前」亲自发动'
              : '当前仅预览合体技效果，请等待轮到你回合「投骰前」再发动'
            : bondViewer.pendingForkBranch
              ? '站在岔路口选完前进方向后，或下回合投骰前可发动合体技'
              : undefined;
          return (
            <Suspense fallback={null}>
              <TeamBondUltimateModal
                open
                game={game}
                player={bondViewer}
                disabled={isActionPending || effectiveIsAnimating || !canCastTurn}
                previewOnlyReason={previewReason}
                onClose={() => setTeamBondModalOpen(false)}
                onCast={(kind, targetTeamId) => {
                  if (!canCastTurn) return;
                  setTeamBondModalOpen(false);
                  void dispatchAction(bondViewer.id, {
                    type: 'USE_TEAM_BOND_ULTIMATE',
                    kind,
                    targetTeamId,
                  });
                }}
              />
            </Suspense>
          );
        })()}

      {/* 手动点选的集字合作弹窗（查看自己集字进度时随时可预览，投骰前可发起） */}
      {wordCoopModalOpen &&
        !effectiveIsAnimating &&
        (() => {
          const coopViewer =
            (deckTargetPlayer &&
            (deckTargetPlayer.id === mySlotId || (deckTargetPlayer.isLocalHuman && isHost))
              ? deckTargetPlayer
              : myPlayer) ?? currentPlayer;
          if (!coopViewer) return null;
          const canProposeNow =
            !isSpectator &&
            coopViewer.id === currentPlayer?.id &&
            game.phase === 'WAIT_ROLL' &&
            canOperateCurrent &&
            coopViewer.jailTurnsLeft === 0;
          const waitReason =
            coopViewer.jailTurnsLeft > 0
              ? '坐牢期间暂不可发起拼字合作'
              : coopViewer.id !== currentPlayer?.id || game.phase !== 'WAIT_ROLL'
                ? '请等待轮到你回合「投骰前」再发起拼字合作'
                : undefined;
          return (
            <Suspense fallback={null}>
              <WordCoopModal
                open
                game={game}
                player={coopViewer}
                mySlotId={mySlotId}
                canProposeNow={canProposeNow}
                waitReason={waitReason}
                disabled={isActionPending || effectiveIsAnimating}
                onClose={() => setWordCoopModalOpen(false)}
                onPropose={(act) => {
                  setWordCoopModalOpen(false);
                  void dispatchAction(coopViewer.id, act);
                }}
              />
            </Suspense>
          );
        })()}

      {/* 生态天气 / 季度详情弹窗 */}
      {weatherModalOpen && game.config.ecoWeather && game.ecoWeather && (() => {
        const curWeather = ECO_WEATHER_META[game.ecoWeather.currentId];
        const leftRounds = Math.max(1, game.ecoWeather.nextSwitchRound - Math.max(1, game.round));
        const isRandomWeather = game.config.ecoWeatherRandom !== false;
        const nextPreviewWeather = !isRandomWeather
          ? ECO_WEATHER_META[getSequentialNextEcoWeatherId(game.ecoWeather.currentId)]
          : null;
        const viewerPlayer =
          (mySlotId ? game.players.find((p) => p.id === mySlotId) : null) ?? currentPlayer;
        const matchedMyAnimals = (viewerPlayer?.animals ?? []).filter((a) => {
          const tags = getAnimalDef(a.animalId).tags;
          return (
            curWeather.benefitedTags.some((t) => tags.includes(t)) ||
            curWeather.suppressedTags.some((t) => tags.includes(t))
          );
        });
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-xs sm:p-4"
            onClick={() => setWeatherModalOpen(false)}
          >
            <div
              className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border-2 border-sky-300 bg-[#FAF6ED] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className={`border-b bg-gradient-to-br px-5 py-4 ${curWeather.panelBgClass}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-3xl">{curWeather.emoji}</span>
                    <div>
                      <h3 className="text-lg font-black text-slate-900">{curWeather.name}</h3>
                      <p className="text-[11px] font-bold text-slate-600">
                        第 {game.ecoWeather.startedRound}~{game.ecoWeather.nextSwitchRound - 1} 轮生效 · 距下次换季剩 {leftRounds} 轮
                        {nextPreviewWeather && ` · 下季预告：${nextPreviewWeather.emoji} ${nextPreviewWeather.name}`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWeatherModalOpen(false)}
                    aria-label="关闭天气详情"
                    title="关闭"
                    className="shrink-0 rounded-xl p-1 text-slate-400 transition hover:bg-white/70 hover:text-slate-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <ul className="mt-3 space-y-1 text-xs font-bold text-slate-700">
                  {curWeather.effects.map((line) => (
                    <li key={line}>• {line}</li>
                  ))}
                </ul>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {curWeather.benefitedTags.map((t) => (
                    <span
                      key={t}
                      className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800"
                    >
                      ✨ {TAG_LABELS[t]}
                    </span>
                  ))}
                  {curWeather.suppressedTags.map((t) => (
                    <span
                      key={t}
                      className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-black text-rose-800"
                    >
                      ⚠️ {TAG_LABELS[t]}
                    </span>
                  ))}
                </div>
              </div>

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
                {viewerPlayer && (
                  <div className="rounded-2xl border border-amber-200 bg-white p-3">
                    <div className="text-xs font-black text-slate-800">
                      🐾 {viewerPlayer.id === mySlotId ? '我方' : viewerPlayer.name} 当前受本季影响动物（{matchedMyAnimals.length} 只）
                    </div>
                    {matchedMyAnimals.length === 0 ? (
                      <div className="mt-1.5 text-[11px] font-medium text-slate-400">
                        暂无直接命中本季核心标签的动物，可留意棋盘机会捡漏！
                      </div>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {matchedMyAnimals.map((a) => {
                          const def = getAnimalDef(a.animalId);
                          const hitSuppressed =
                            curWeather.suppressedTags.some((t) => def.tags.includes(t)) &&
                            !curWeather.benefitedTags.some((t) => def.tags.includes(t));
                          return (
                            <span
                              key={a.instanceId}
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                hitSuppressed
                                  ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                                  : 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                              }`}
                            >
                              {def.name}
                              {a.instanceId === viewerPlayer.ridingAnimalId ? ' 🐎' : ''}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <div className="mb-2 text-xs font-black text-slate-700">
                    🌦️ 全图 5 大生态季度轮换表（每 5 轮{isRandomWeather ? '随机切换' : '按以下固定顺序轮换'}）
                  </div>
                  <div className="space-y-2">
                    {ECO_WEATHER_LIST.map((w) => {
                      const active = w.id === curWeather.id;
                      const isNextPreview = nextPreviewWeather?.id === w.id;
                      return (
                        <div
                          key={w.id}
                          className={`rounded-2xl border p-2.5 ${
                            active
                              ? 'border-sky-400 bg-sky-50/70 ring-1 ring-sky-300'
                              : isNextPreview
                                ? 'border-amber-300 bg-amber-50/40'
                                : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-black text-slate-900">
                            <span>
                              {w.emoji} {w.name}
                            </span>
                            {active ? (
                              <span className="rounded-full bg-sky-600 px-2 py-0.5 text-[10px] text-white">
                                当前生效
                              </span>
                            ) : isNextPreview ? (
                              <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] text-white">
                                下季预告
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-0.5 text-[11px] font-medium text-slate-600">{w.summary}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
