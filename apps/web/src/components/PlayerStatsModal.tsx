import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ACHIEVEMENT_DEFS,
  ANIMALS,
  BOSS_FACTION_META,
  TEAM_META,
  getBossAllianceTeamMeta,
  getRankRewardList,
  getTeamRankRewardList,
  groupRankingsByBossFaction,
  groupRankingsByTeam,
  type MatchDetailRecord,
  type MatchHighlightsPage,
  type MatchPlayerDetail,
  type PlayerDexProgress,
  type PlayerHistoryRecord,
  type PlayerMatchSummary,
} from '@animal-monopoly/shared';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Crown,
  Flame,
  History,
  ScrollText,
  Sparkles,
  Timer,
  TrendingUp,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { RankCrownBadge } from './RankCrownBadge';
import { AnimalAvatar } from './AnimalAvatar';
import { PlayerAvatar } from './PlayerAvatar';
import { MatchAttributionSection, RoundHighlightsPreview } from './MatchReviewCard';
import { MatchTimelineChart } from './MatchTimelineChart';
import {
  RichGameLogRow,
  parseHighlightLogEntry,
  type LogActorSource,
} from '../utils/playerView';
import { formatMatchDateTime, formatMatchDuration, resolveMatchDurationMs } from '../utils/matchTime';
import { useLockBodyScroll } from '../utils/useLockBodyScroll';

interface PlayerStatsModalProps {
  playerName: string | null;
  onClose: () => void;
}

/** 渲染单局详情中的单个参战玩家完整数据与动物阵容卡 */
function MatchPlayerDetailCard({
  p,
  targetPlayerName,
  nested = false,
}: {
  p: MatchPlayerDetail;
  targetPlayerName: string;
  nested?: boolean;
}) {
  const isTarget = p.playerName === targetPlayerName;
  return (
    <div
      className={`rounded-2xl border-2 ${nested ? 'p-3' : 'p-3.5 sm:p-4'} ${
        isTarget
          ? 'border-amber-400 bg-amber-50/75 shadow-sm'
          : p.isWinner
            ? 'border-amber-200 bg-white'
            : 'border-slate-200/80 bg-white'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          {!nested && <RankCrownBadge rank={p.rank} />}
          <div
            className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-white ${
              nested ? 'h-8 w-8' : 'h-10 w-10'
            }`}
            style={{ borderColor: p.color }}
          >
            <PlayerAvatar
              avatarEmoji={p.avatarEmoji}
              avatarImage={p.avatarImage}
              alt={p.playerName}
              className="h-full w-full"
              emojiClassName={nested ? 'text-base' : 'text-xl'}
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-sm font-black text-slate-900">
              <span className="truncate">{p.playerName}</span>
              {p.factionRole && (() => {
                const aMeta =
                  p.factionRole === 'alliance'
                    ? getBossAllianceTeamMeta(p.teamId ?? 'blue')
                    : null;
                return (
                  <span
                    className="rounded px-1.5 py-0.5 text-[10px] font-black"
                    style={
                      p.factionRole === 'boss'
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
                    {p.factionRole === 'boss' ? '👹 魔王' : '🛡️ 勇者'}
                  </span>
                );
              })()}
              {p.isAI && (
                <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                  AI
                </span>
              )}
              {isTarget && (
                <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-black text-white">
                  当前查看
                </span>
              )}
              {(p.scoreEarned ?? 0) > 0 && (
                <span className="rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-2 py-0.5 text-[10px] font-black text-white">
                  +{p.scoreEarned} 积分
                </span>
              )}
              {p.bankrupt && (
                <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                  破产
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-medium text-slate-500">
              <span>现金 {p.cash}</span>
              <span>动物折算 {p.animalValue}</span>
              <span>持有 {p.animalCount} 只</span>
              {p.ridingAnimalName && (
                <span className="inline-flex items-center gap-0.5 font-bold text-emerald-700">
                  <Sparkles className="h-3 w-3" /> 坐骑：{p.ridingAnimalName}
                </span>
              )}
              {(p.completedWordSets ?? 0) > 0 && (
                <span className="font-bold text-violet-700">
                  集字 {p.completedWordSets} 套
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <div className="text-[11px] font-semibold text-slate-400">
            {nested ? '个人资产' : '总资产'}
          </div>
          <div className="text-base font-black text-amber-700 sm:text-lg">{p.totalAssets}</div>
        </div>
      </div>

      {/* 该玩家本局终局携带的所有动物军团 */}
      {p.animals && p.animals.length > 0 && (
        <div className="mt-2.5 border-t border-amber-200/50 pt-2">
          <div className="mb-1.5 text-[10px] font-extrabold tracking-wide text-slate-400">
            本局持有动物阵容（{p.animals.length} 只）
          </div>
          <div className="flex flex-wrap gap-1.5">
            {p.animals.map((a, i) => (
              <div
                key={`${a.animalId}_${i}`}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-200/80 bg-[#FAF6ED] px-2 py-1 text-[11px]"
              >
                <AnimalAvatar
                  animalId={a.animalId}
                  className="h-5 w-5"
                  emojiClassName="text-sm"
                />
                <span className="font-bold text-slate-800">{a.name}</span>
                <span className="inline-flex items-center gap-0.5 font-black text-rose-600">
                  <Flame className="h-2.5 w-2.5" />
                  {a.attack + a.bonusAttack}
                </span>
                {a.bonusAttack !== 0 && (
                  <span
                    className={`text-[10px] font-black ${
                      a.bonusAttack > 0 ? 'text-emerald-600' : 'text-rose-500'
                    }`}
                  >
                    ({a.bonusAttack > 0 ? `+${a.bonusAttack}` : a.bonusAttack})
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function PlayerStatsModal({ playerName, onClose }: PlayerStatsModalProps) {
  useLockBodyScroll(Boolean(playerName));
  const [loadingList, setLoadingList] = useState(false);
  const [history, setHistory] = useState<PlayerHistoryRecord | null>(null);
  const [matches, setMatches] = useState<PlayerMatchSummary[]>([]);
  const [dex, setDex] = useState<PlayerDexProgress | null>(null);

  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [matchDetail, setMatchDetail] = useState<MatchDetailRecord | null>(null);
  const [highlightsItems, setHighlightsItems] = useState<string[]>([]);
  const [highlightsTotal, setHighlightsTotal] = useState(0);
  const [hasMoreHighlights, setHasMoreHighlights] = useState(false);
  const [loadingMoreHighlights, setLoadingMoreHighlights] = useState(false);
  const [highlightsError, setHighlightsError] = useState<string | null>(null);
  const [expandedTeamKeys, setExpandedTeamKeys] = useState<Record<string, boolean>>({});
  const [selectedRound, setSelectedRound] = useState<number | null>(null);
  const [detailTab, setDetailTab] = useState<'roster' | 'attribution' | 'timeline' | 'logs'>('roster');
  const [errorText, setErrorText] = useState<string | null>(null);
  const detailReqSeqRef = useRef(0);
  const roundReqSeqRef = useRef(0);
  const highlightsSectionRef = useRef<HTMLDivElement | null>(null);

  /** 归档战报只保留了纯文本，这里用本局参战玩家快照反推当事人，以便统一渲染自定义头像 */
  const detailLogPlayers = useMemo<LogActorSource[]>(
    () =>
      (matchDetail?.players ?? []).map((p) => ({
        id: p.playerId,
        name: p.playerName,
        avatarEmoji: p.avatarEmoji,
        avatarImage: p.avatarImage,
      })),
    [matchDetail]
  );

  const resetMatchDetailState = () => {
    detailReqSeqRef.current += 1;
    roundReqSeqRef.current += 1;
    setSelectedMatchId(null);
    setMatchDetail(null);
    setHighlightsItems([]);
    setHighlightsTotal(0);
    setHasMoreHighlights(false);
    setLoadingMoreHighlights(false);
    setHighlightsError(null);
    setExpandedTeamKeys({});
    setSelectedRound(null);
    setDetailTab('roster');
    setErrorText(null);
  };

  useEffect(() => {
    if (!playerName) {
      setHistory(null);
      setMatches([]);
      setDex(null);
      resetMatchDetailState();
      return;
    }

    let cancelled = false;
    resetMatchDetailState();
    setLoadingList(true);

    fetch(`/api/players/${encodeURIComponent(playerName)}/matches`)
      .then(async (res) => {
        if (!res.ok) throw new Error('拉取历史对局失败');
        return (await res.json()) as {
          history: PlayerHistoryRecord | null;
          matches: PlayerMatchSummary[];
          dex?: PlayerDexProgress | null;
        };
      })
      .then((data) => {
        if (cancelled) return;
        setHistory(data.history);
        setMatches(data.matches ?? []);
        setDex(data.dex ?? null);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorText(err instanceof Error ? err.message : '加载对局数据失败');
      })
      .finally(() => {
        if (!cancelled) setLoadingList(false);
      });

    return () => {
      cancelled = true;
    };
  }, [playerName]);

  const openMatchDetail = (matchId: number) => {
    const reqSeq = detailReqSeqRef.current + 1;
    detailReqSeqRef.current = reqSeq;
    roundReqSeqRef.current += 1;
    setSelectedMatchId(matchId);
    setMatchDetail(null);
    setHighlightsItems([]);
    setHighlightsTotal(0);
    setHasMoreHighlights(false);
    setLoadingMoreHighlights(false);
    setHighlightsError(null);
    setExpandedTeamKeys({});
    setSelectedRound(null);
    setDetailTab('roster');
    setErrorText(null);
    setLoadingDetail(true);

    fetch(`/api/matches/${matchId}?highlightsLimit=20`)
      .then(async (res) => {
        if (!res.ok) throw new Error('未找到该局详细战报');
        return (await res.json()) as { match: MatchDetailRecord };
      })
      .then((data) => {
        if (reqSeq !== detailReqSeqRef.current) return;
        const initialHighlights = data.match.highlights ?? [];
        const total = data.match.highlightsTotal ?? initialHighlights.length;
        setMatchDetail(data.match);
        setHighlightsItems(initialHighlights);
        setHighlightsTotal(total);
        setHasMoreHighlights(
          Boolean(data.match.hasMoreHighlights ?? total > initialHighlights.length)
        );
      })
      .catch((err) => {
        if (reqSeq !== detailReqSeqRef.current) return;
        setErrorText(err instanceof Error ? err.message : '加载单局详情失败');
      })
      .finally(() => {
        if (reqSeq !== detailReqSeqRef.current) return;
        setLoadingDetail(false);
      });
  };

  const handleSelectRound = (round: number | null) => {
    const roundSeq = ++roundReqSeqRef.current;
    setSelectedRound(round);
    if (!selectedMatchId || !matchDetail) return;
    if (round === null) {
      const initial = matchDetail.highlights ?? [];
      const total = matchDetail.highlightsTotal ?? initial.length;
      setLoadingMoreHighlights(false);
      setHighlightsItems(initial);
      setHighlightsTotal(total);
      setHasMoreHighlights(Boolean(matchDetail.hasMoreHighlights ?? total > initial.length));
      setHighlightsError(null);
      return;
    }

    const reqSeq = detailReqSeqRef.current;
    setLoadingMoreHighlights(true);
    setHighlightsError(null);
    fetch(`/api/matches/${selectedMatchId}/highlights?round=${round}&limit=100`)
      .then(async (res) => {
        if (!res.ok) throw new Error('按轮次查询战报失败');
        return (await res.json()) as MatchHighlightsPage;
      })
      .then((page) => {
        if (reqSeq !== detailReqSeqRef.current || roundSeq !== roundReqSeqRef.current) return;
        setHighlightsItems(page.items ?? []);
        setHighlightsTotal(page.total ?? 0);
        setHasMoreHighlights(Boolean(page.hasMore));
        highlightsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      })
      .catch((err) => {
        if (reqSeq !== detailReqSeqRef.current || roundSeq !== roundReqSeqRef.current) return;
        setHighlightsError(err instanceof Error ? err.message : '按轮次查询战报失败');
      })
      .finally(() => {
        if (reqSeq !== detailReqSeqRef.current || roundSeq !== roundReqSeqRef.current) return;
        setLoadingMoreHighlights(false);
      });
  };

  const loadMoreHighlights = () => {
    if (!selectedMatchId || !hasMoreHighlights || loadingMoreHighlights) return;
    const reqSeq = detailReqSeqRef.current;
    const roundSeq = roundReqSeqRef.current;
    const offset = highlightsItems.length;
    setLoadingMoreHighlights(true);
    setHighlightsError(null);

    const roundQuery = selectedRound !== null ? `&round=${selectedRound}` : '';
    fetch(`/api/matches/${selectedMatchId}/highlights?offset=${offset}&limit=20${roundQuery}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('加载更多战报失败');
        return (await res.json()) as MatchHighlightsPage;
      })
      .then((page) => {
        if (reqSeq !== detailReqSeqRef.current || roundSeq !== roundReqSeqRef.current) return;
        setHighlightsItems((prev) => [...prev, ...(page.items ?? [])]);
        setHighlightsTotal(page.total);
        setHasMoreHighlights(Boolean(page.hasMore));
      })
      .catch((err) => {
        if (reqSeq !== detailReqSeqRef.current || roundSeq !== roundReqSeqRef.current) return;
        setHighlightsError(err instanceof Error ? err.message : '加载更多战报失败');
      })
      .finally(() => {
        if (reqSeq !== detailReqSeqRef.current || roundSeq !== roundReqSeqRef.current) return;
        setLoadingMoreHighlights(false);
      });
  };

  if (!playerName) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overscroll-none bg-slate-950/65 p-3 backdrop-blur-xs sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border-2 border-amber-300 bg-[#FAF6ED] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 弹窗顶栏 */}
        <div className="flex shrink-0 items-center justify-between gap-2 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-3.5 py-2.5 text-white sm:gap-3 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            {selectedMatchId ? (
              <button
                onClick={resetMatchDetailState}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-white/20 px-2.5 py-1.5 text-xs font-black text-white transition hover:bg-white/30"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">返回</span>
                <span className="hidden sm:inline">返回列表</span>
              </button>
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/20 sm:h-9 sm:w-9">
                <History className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-base font-black sm:text-lg">
                  {selectedMatchId
                    ? `对局详单 #${matchDetail?.roomId ?? selectedMatchId}`
                    : `${playerName} · 历史战绩`}
                </h2>
                {!selectedMatchId && history?.isAI && (
                  <span className="shrink-0 rounded bg-white/25 px-1.5 py-0.5 text-[10px] font-black text-white">
                    AI 选手
                  </span>
                )}
              </div>
              <p className="hidden text-[11px] font-semibold text-amber-100 sm:block">
                {selectedMatchId
                  ? '查看本局所有参战玩家名次、最终资产、携带动物详情与关键战报'
                  : '点击任意一局可进入查看当场详细结算数据与全员动物阵容'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="shrink-0 rounded-xl bg-white/15 p-1.5 text-white transition hover:bg-white/25"
            title="关闭"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 主体内容区 */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-5">
          {errorText && (
            <div className="mb-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
              {errorText}
            </div>
          )}

          {!selectedMatchId ? (
            /* 一级：玩家战绩总览 + 每一局历史列表 */
            <>
              {history && (
                <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                  <div className="rounded-2xl border border-amber-200 bg-white p-3 text-center shadow-2xs">
                    <div className="text-[11px] font-bold text-slate-400">历史总积分</div>
                    <div className="mt-0.5 text-2xl font-black text-amber-600">{history.totalScore}</div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-2xs">
                    <div className="text-[11px] font-bold text-slate-400">总对局数</div>
                    <div className="mt-0.5 text-xl font-black text-slate-800">{history.gamesPlayed}</div>
                  </div>
                  <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-3 text-center">
                    <div className="text-[11px] font-bold text-amber-700">👑 金冠 (第1)</div>
                    <div className="mt-0.5 text-xl font-black text-amber-800">{history.firstCount}</div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-center">
                    <div className="text-[11px] font-bold text-slate-500">🥈 银冠 (第2)</div>
                    <div className="mt-0.5 text-xl font-black text-slate-700">{history.secondCount}</div>
                  </div>
                  <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-3 text-center">
                    <div className="text-[11px] font-bold text-orange-700">🥉 铜冠 / 第4</div>
                    <div className="mt-0.5 text-xl font-black text-orange-800">
                      {history.thirdCount} / {history.fourthCount}
                    </div>
                  </div>
                </div>
              )}

              {dex && (
                <div className="mb-4 rounded-2xl border border-amber-200 bg-white p-3.5 shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-slate-800">
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="h-4 w-4 text-amber-500" />
                      图鉴收集进度：
                      <span className="text-amber-700">
                        {dex.collectedAnimalIds.length} / {ANIMALS.length} 种
                      </span>
                      {dex.wonRidingAnimalIds.length > 0 && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">
                          👑 骑行夺冠 {dex.wonRidingAnimalIds.length}
                        </span>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-amber-800">
                      <Award className="h-3.5 w-3.5 text-amber-500" />
                      荣誉勋章 {dex.achievements.length}/{ACHIEVEMENT_DEFS.length}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {ACHIEVEMENT_DEFS.map((ach) => {
                      const unlocked = dex.achievements.includes(ach.id);
                      return (
                        <span
                          key={ach.id}
                          title={`${ach.title}：${ach.desc}`}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                            unlocked
                              ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-white shadow-2xs'
                              : 'border border-slate-200 bg-slate-50 text-slate-400 opacity-70'
                          }`}
                        >
                          <span>{ach.emoji}</span>
                          <span>{ach.title}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {loadingList ? (
                <div className="py-12 text-center text-sm font-bold text-slate-500">
                  正在从 SQLite 读取历史对局记录...
                </div>
              ) : matches.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-amber-200 bg-white/70 px-4 py-12 text-center">
                  <Trophy className="mx-auto h-9 w-9 text-amber-300" />
                  <div className="mt-2 text-sm font-black text-slate-700">暂无每局明细记录</div>
                  <div className="mt-1 text-xs text-slate-400">
                    完成新的对局后，这里会自动列出每一次游戏的详细数据！
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {matches.map((m) => {
                    const durationText = formatMatchDuration(
                      resolveMatchDurationMs(m.startedAt, m.finishedAt, m.durationMs)
                    );
                    return (
                    <button
                      key={m.matchId}
                      onClick={() => openMatchDetail(m.matchId)}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-amber-200/70 bg-white p-3.5 text-left transition hover:border-amber-400 hover:bg-amber-50/40 hover:shadow-sm"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <RankCrownBadge rank={m.rank} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-black text-slate-900">
                              房间 #{m.roomId}
                            </span>
                            {m.teamMode === 'fixed_2v2' && (
                              <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-black text-indigo-700">
                                🤝 固定组队
                              </span>
                            )}
                            {m.teamMode === 'boss_hunt' && (
                              <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-black text-purple-800">
                                👹 魔王围猎
                              </span>
                            )}
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                              第 {m.roundCount} 轮 · {m.playerCount}人局
                            </span>
                            {m.scoreEarned > 0 && (
                              <span className="rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-2 py-0.5 text-[10px] font-black text-white">
                                +{m.scoreEarned} 积分
                              </span>
                            )}
                            {m.bankrupt && (
                              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                破产
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <Crown className="h-3 w-3 text-amber-500" /> 胜者：{m.winnerName ?? '-'}
                            </span>
                            <span>持有 {m.animalCount} 兽 · 现金 {m.cash}</span>
                            <span className="inline-flex items-center gap-1 text-slate-400">
                              <CalendarClock className="h-3 w-3" />{' '}
                              {m.startedAt
                                ? `开始 ${formatMatchDateTime(m.startedAt)} · 结束 ${formatMatchDateTime(m.finishedAt)}`
                                : `结束 ${formatMatchDateTime(m.finishedAt)}`}
                            </span>
                            {durationText && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/90 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                                <Timer className="h-3 w-3 text-amber-600" /> 时长 {durationText}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <div className="text-right">
                          <div className="text-sm font-black text-amber-700">{m.totalAssets}</div>
                          <div className="text-[10px] font-semibold text-slate-400">总资产</div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      </div>
                    </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : loadingDetail ? (
            <div className="py-14 text-center text-sm font-bold text-slate-500">
              正在加载单局详细数据...
            </div>
          ) : matchDetail ? (() => {
            const isFixedTeamDetail = matchDetail.teamMode === 'fixed_2v2';
            const isBossHuntDetail = matchDetail.teamMode === 'boss_hunt';
            const groupedTeams = isFixedTeamDetail
              ? groupRankingsByTeam(matchDetail.players)
              : [];
            const groupedBossFactions = isBossHuntDetail
              ? groupRankingsByBossFaction(matchDetail.players)
              : [];
            const championTeam = groupedTeams[0];
            const championTeamMeta =
              championTeam?.teamId ? TEAM_META[championTeam.teamId] : null;
            const bossChampionFaction = isBossHuntDetail ? groupedBossFactions[0] : null;
            const bossAllianceGroup = isBossHuntDetail
              ? groupedBossFactions.find((f) => f.factionRole === 'alliance')
              : null;
            const bossAllianceMeta = isBossHuntDetail
              ? getBossAllianceTeamMeta(bossAllianceGroup?.teamId ?? 'blue')
              : null;
            const bossAllyCount = isBossHuntDetail
              ? Math.max(2, bossAllianceGroup?.members.length ?? Math.max(2, matchDetail.playerCount - 1))
              : 0;
            const bossWinScore = isBossHuntDetail ? Math.min(8, bossAllyCount + 3) : 0;
            const allyWinScore = isBossHuntDetail ? Math.min(6, bossAllyCount + 1) : 0;
            const rewardScopeCount = isFixedTeamDetail
              ? groupedTeams.length || Math.max(2, Math.round(matchDetail.playerCount / 2))
              : matchDetail.playerCount;
            const rewardList = isFixedTeamDetail
              ? getTeamRankRewardList(rewardScopeCount)
              : getRankRewardList(rewardScopeCount);
            const detailDurationText = formatMatchDuration(
              resolveMatchDurationMs(
                matchDetail.startedAt,
                matchDetail.finishedAt,
                matchDetail.durationMs
              )
            );
            return (
              /* 二级：单局详细数据 */
              <div className="space-y-4">
                {/* 本局概览条（含本局按人数/队数对应的积分规则与起止时长） */}
                <div className="space-y-2.5 rounded-2xl border border-amber-200 bg-white px-3.5 py-3 text-xs shadow-2xs sm:px-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 font-bold text-slate-700 sm:gap-3">
                      {isFixedTeamDetail && (
                        <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-black text-indigo-700">
                          🤝 固定组队 2v2
                        </span>
                      )}
                      {isBossHuntDetail && (
                        <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-black text-purple-800">
                          👹 魔王围猎 1v{bossAllyCount}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-amber-700">
                        <Crown className="h-4 w-4" />{' '}
                        {championTeamMeta
                          ? `冠军队伍：${championTeamMeta.emoji} ${championTeamMeta.name}`
                          : isBossHuntDetail
                            ? bossChampionFaction?.factionRole === 'boss'
                              ? `魔王胜出：👹 ${bossChampionFaction.members[0]?.playerName ?? matchDetail.winnerName ?? '-'}`
                              : `勇者胜出：${bossAllianceMeta?.emoji ?? '🛡️'} 勇者讨伐联盟`
                            : `本局冠军：${matchDetail.winnerName ?? '-'}`}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-slate-400" />{' '}
                        {isFixedTeamDetail
                          ? `${groupedTeams.length} 支队伍 (${matchDetail.playerCount} 人)`
                          : isBossHuntDetail
                            ? `2 大阵营 (1魔王 vs ${bossAllyCount}勇者)`
                            : `${matchDetail.playerCount} 名选手`}{' '}
                        · 共 {matchDetail.roundCount} 轮
                      </span>
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                        目标：{isFixedTeamDetail ? '全队' : isBossHuntDetail ? '勇者' : ''}集齐{' '}
                        {matchDetail.winAnimalCount} 只动物{isBossHuntDetail ? '并破甲' : ''}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
                      开始：
                      <span className={matchDetail.startedAt ? 'text-slate-700' : 'text-slate-400'}>
                        {matchDetail.startedAt ? formatMatchDateTime(matchDetail.startedAt) : '旧局未记录'}
                      </span>
                    </span>
                    <span>
                      结束：<span className="text-slate-700">{formatMatchDateTime(matchDetail.finishedAt)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Timer className="h-3.5 w-3.5 text-amber-600" />
                      对局时长：
                      {detailDurationText ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-black text-amber-800">
                          {detailDurationText}
                        </span>
                      ) : (
                        <span className="text-slate-400">旧局未记录</span>
                      )}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-dashed border-amber-200/80 pt-2 text-[11px]">
                    {isBossHuntDetail ? (
                      <>
                        <span className="font-extrabold text-slate-600">
                          👹 积分规则（1v{bossAllyCount} 阵营结算）：
                        </span>
                        <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10.5px] font-black text-purple-800">
                          👹 魔王胜 +{bossWinScore}
                        </span>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-black text-amber-800">
                          🛡️ 勇者胜存活 +{allyWinScore}（破产 +1）
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-bold text-slate-500">
                          败方阵营 +0
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-extrabold text-slate-600">
                          🏅 积分规则（{isFixedTeamDetail ? `${rewardScopeCount} 队 / ${matchDetail.playerCount} 人 · 同队共享` : `${rewardScopeCount} 人局`}）：
                        </span>
                        {rewardList.map(({ rank, score }) => (
                          <span
                            key={rank}
                            className="rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-black text-amber-800"
                          >
                            {isFixedTeamDetail ? `第${rank}队` : `第${rank}名`} +{score}
                          </span>
                        ))}
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-bold text-slate-500">
                          {isFixedTeamDetail ? '其余队 / 全队破产 +0' : '其余名次 / 破产 +0'}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* 单局详单顶层分段 Tab 栏：等宽单行不折行，贴合暖金主题 */}
                {(() => {
                  const hasAttribution = Boolean(matchDetail.attribution && matchDetail.attribution.length > 0);
                  const hasTimeline = Boolean(matchDetail.timeline && matchDetail.timeline.length > 0);
                  const totalLogs = matchDetail.highlightsTotal ?? highlightsTotal;
                  const detailTabs: Array<{
                    key: 'roster' | 'attribution' | 'timeline' | 'logs';
                    shortLabel: string;
                    fullLabel: string;
                    icon: typeof Users;
                  }> = [
                    { key: 'roster', shortLabel: '阵容', fullLabel: '阵容明细', icon: Users },
                    ...(hasAttribution
                      ? [{ key: 'attribution' as const, shortLabel: '复盘', fullLabel: '因果复盘', icon: Sparkles }]
                      : []),
                    ...(hasTimeline
                      ? [{ key: 'timeline' as const, shortLabel: '走势', fullLabel: '走势曲线', icon: TrendingUp }]
                      : []),
                    { key: 'logs', shortLabel: '战报', fullLabel: `战报 (${totalLogs})`, icon: ScrollText },
                  ];
                  const gridColsClass =
                    detailTabs.length === 4
                      ? 'grid-cols-4'
                      : detailTabs.length === 3
                        ? 'grid-cols-3'
                        : 'grid-cols-2';
                  return (
                    <div
                      className={`grid ${gridColsClass} gap-1 rounded-xl border border-amber-200/80 bg-amber-100/60 p-1 text-[11px] font-extrabold shadow-2xs sm:text-xs`}
                    >
                      {detailTabs.map((tab) => {
                        const Icon = tab.icon;
                        const active = detailTab === tab.key;
                        return (
                          <button
                            key={tab.key}
                            type="button"
                            onClick={() => setDetailTab(tab.key)}
                            className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1 py-1.5 transition sm:gap-1.5 sm:px-2.5 ${
                              active
                                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm'
                                : 'text-amber-900/75 hover:bg-white/70 hover:text-amber-950'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5 shrink-0" />
                            <span className="sm:hidden">{tab.shortLabel}</span>
                            <span className="hidden tabular-nums sm:inline">{tab.fullLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* Tab 1：全员 / 分队 / 魔王围猎阵营排名与动物阵容明细 */}
                {detailTab === 'roster' && (isBossHuntDetail ? (
                  <div className="space-y-3">
                    {groupedBossFactions.map((faction) => {
                      const isBossFaction = faction.factionRole === 'boss';
                      const hasTargetMember = faction.members.some(
                        (m) => m.playerName === playerName
                      );
                      const cardKey = `boss_${faction.factionKey}`;
                      const isExpanded = Boolean(expandedTeamKeys[cardKey]);
                      const bossMember = isBossFaction ? faction.members[0] : null;
                      return (
                        <div
                          key={faction.factionKey}
                          className={`rounded-2xl border-2 p-3 transition sm:p-4 ${
                            hasTargetMember
                              ? isBossFaction
                                ? 'border-purple-400 bg-purple-50/75 shadow-sm'
                                : 'border-amber-400 bg-amber-50/75 shadow-sm'
                              : faction.isWinner
                                ? isBossFaction
                                  ? 'border-purple-300 bg-white'
                                  : 'border-amber-200 bg-white'
                                : faction.allBankrupt
                                  ? 'border-slate-200 bg-slate-100/80 opacity-80'
                                  : 'border-slate-200/80 bg-white'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2.5">
                            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                              <RankCrownBadge rank={faction.rank} />
                              {isBossFaction && bossMember ? (
                                <div className="relative shrink-0">
                                  <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-purple-600 bg-white">
                                    <PlayerAvatar
                                      avatarEmoji={bossMember.avatarEmoji}
                                      avatarImage={bossMember.avatarImage}
                                      alt={bossMember.playerName}
                                      className="h-full w-full"
                                      emojiClassName="text-xl"
                                    />
                                  </div>
                                  <span
                                    className="absolute -left-1 -top-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-purple-600 text-[10px] shadow ring-1 ring-white"
                                    title="大魔王"
                                  >
                                    👹
                                  </span>
                                </div>
                              ) : (
                                <div
                                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 bg-white text-lg shadow-2xs"
                                  style={{
                                    borderColor: bossAllianceMeta?.color ?? '#2563EB',
                                  }}
                                >
                                  🛡️
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs font-black text-slate-500">
                                    {faction.isWinner ? '胜方阵营' : '败方阵营'}
                                  </span>
                                  {isBossFaction ? (
                                    <span className="inline-flex items-center gap-1 rounded-md bg-purple-600 px-2 py-0.5 text-[11px] font-black text-white">
                                      <span>👹</span>
                                      <span>👑 大魔王</span>
                                    </span>
                                  ) : (
                                    <span
                                      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-black"
                                      style={{
                                        backgroundColor: bossAllianceMeta?.color ?? '#2563EB',
                                        color: bossAllianceMeta?.solidTextColor ?? '#FFFFFF',
                                      }}
                                    >
                                      <span>🛡️</span>
                                      <span>勇者讨伐联盟 ({faction.members.length}人)</span>
                                    </span>
                                  )}
                                  {hasTargetMember && (
                                    <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-black text-white">
                                      {isBossFaction ? '当前查看' : '所在阵营'}
                                    </span>
                                  )}
                                  {faction.allBankrupt && (
                                    <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                      {isBossFaction ? '魔王破产' : '全盟破产'}
                                    </span>
                                  )}
                                </div>

                                {/* 成员头像与昵称一行摘要 */}
                                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-black text-slate-900">
                                  {faction.members.map((m, idx) => (
                                    <span
                                      key={m.playerId}
                                      className="inline-flex items-center gap-1"
                                    >
                                      {idx > 0 && <span className="text-slate-300">&</span>}
                                      <PlayerAvatar
                                        avatarEmoji={m.avatarEmoji}
                                        avatarImage={m.avatarImage}
                                        alt={m.playerName}
                                        className="h-4 w-4 shrink-0 border bg-white"
                                        emojiClassName="text-[10px]"
                                      />
                                      <span
                                        className={`max-w-[90px] truncate ${
                                          m.playerName === playerName ? 'text-amber-700' : ''
                                        }`}
                                      >
                                        {m.playerName}
                                      </span>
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
                            </div>

                            <div className="shrink-0 text-right">
                              <div className="text-[11px] font-semibold text-slate-400">
                                {isBossFaction ? '魔王总资产' : '联盟总资产'}
                              </div>
                              <div className="text-lg font-black text-amber-700">
                                {faction.totalAssets}
                              </div>
                            </div>
                          </div>

                          {/* 汇总数据条 + 点开查看详情开关 */}
                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-amber-200/80 pt-2 text-[11px] font-semibold">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-lg bg-emerald-50 px-2 py-0.5 font-extrabold text-emerald-700">
                                🐾 {isBossFaction ? '魔王' : '联盟'} {faction.totalAnimals} 只 · 折算{' '}
                                {faction.totalAnimalValue}
                              </span>
                              <span className="rounded-lg bg-sky-50 px-2 py-0.5 text-sky-700">
                                💰 现金 {faction.totalCash}
                              </span>
                              {faction.scoreEarned > 0 && (
                                <span className="rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-2 py-0.5 text-[10px] font-black text-white">
                                  +{faction.scoreEarned} 积分{isBossFaction ? '' : '/人'}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedTeamKeys((prev) => ({
                                  ...prev,
                                  [cardKey]: !prev[cardKey],
                                }))
                              }
                              className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-black transition active:scale-95 ${
                                isBossFaction
                                  ? 'border-purple-300 bg-purple-50 text-purple-900 hover:bg-purple-100'
                                  : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                              }`}
                            >
                              <span>
                                {isExpanded
                                  ? '收起详情'
                                  : isBossFaction
                                    ? '查看魔王详情'
                                    : `查看勇者详情 (${faction.members.length})`}
                              </span>
                              {isExpanded ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>

                          {/* 点开后查看魔王/勇者完整数据及动物阵容 */}
                          {isExpanded && (
                            <div className="mt-2.5 space-y-2 border-t border-amber-200/70 pt-2.5">
                              {faction.members.map((p) => (
                                <MatchPlayerDetailCard
                                  key={p.playerId}
                                  p={p}
                                  targetPlayerName={playerName}
                                  nested
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : isFixedTeamDetail ? (
                  <div className="space-y-3">
                    {groupedTeams.map((team) => {
                      const teamMeta = team.teamId ? TEAM_META[team.teamId] : null;
                      const hasTargetMember = team.members.some(
                        (m) => m.playerName === playerName
                      );
                      const isExpanded = Boolean(expandedTeamKeys[team.teamKey]);
                      return (
                        <div
                          key={team.teamKey}
                          className={`rounded-2xl border-2 p-3 transition sm:p-4 ${
                            hasTargetMember
                              ? 'border-amber-400 bg-amber-50/75 shadow-sm'
                              : team.isWinner
                                ? 'border-amber-200 bg-white'
                                : team.allBankrupt
                                  ? 'border-slate-200 bg-slate-100/80 opacity-80'
                                  : 'border-slate-200/80 bg-white'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2.5">
                            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                              <RankCrownBadge rank={team.rank} />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs font-black text-slate-500">
                                    第 {team.rank} 队
                                  </span>
                                  {teamMeta && (
                                    <span
                                      className="inline-flex items-center gap-0.5 rounded-md border px-2 py-0.5 text-[11px] font-black"
                                      style={{
                                        backgroundColor: teamMeta.badgeBg,
                                        borderColor: teamMeta.borderTint,
                                        color: teamMeta.textColor,
                                      }}
                                    >
                                      {teamMeta.emoji} {teamMeta.name}
                                    </span>
                                  )}
                                  {hasTargetMember && (
                                    <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-black text-white">
                                      所在队伍
                                    </span>
                                  )}
                                  {team.allBankrupt && (
                                    <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                      全队破产
                                    </span>
                                  )}
                                </div>

                                {/* 队员头像与昵称一行摘要 */}
                                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-black text-slate-900">
                                  {team.members.map((m, idx) => (
                                    <span
                                      key={m.playerId}
                                      className="inline-flex items-center gap-1"
                                    >
                                      {idx > 0 && <span className="text-slate-300">&</span>}
                                      <PlayerAvatar
                                        avatarEmoji={m.avatarEmoji}
                                        avatarImage={m.avatarImage}
                                        alt={m.playerName}
                                        className="h-4 w-4 shrink-0 border bg-white"
                                        emojiClassName="text-[10px]"
                                      />
                                      <span
                                        className={`max-w-[90px] truncate ${
                                          m.playerName === playerName ? 'text-amber-700' : ''
                                        }`}
                                      >
                                        {m.playerName}
                                      </span>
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
                            </div>

                            <div className="shrink-0 text-right">
                              <div className="text-[11px] font-semibold text-slate-400">
                                全队总资产
                              </div>
                              <div className="text-lg font-black text-amber-700">
                                {team.totalAssets}
                              </div>
                            </div>
                          </div>

                          {/* 汇总数据条 + 展开详情开关 */}
                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-amber-200/80 pt-2 text-[11px] font-semibold">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-lg bg-emerald-50 px-2 py-0.5 font-extrabold text-emerald-700">
                                🐾 全队 {team.totalAnimals} 只 · 折算 {team.totalAnimalValue}
                              </span>
                              <span className="rounded-lg bg-sky-50 px-2 py-0.5 text-sky-700">
                                💰 现金 {team.totalCash}
                              </span>
                              {team.earnedPerMember > 0 && (
                                <span className="rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-2 py-0.5 text-[10px] font-black text-white">
                                  +{team.earnedPerMember} 积分/人
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedTeamKeys((prev) => ({
                                  ...prev,
                                  [team.teamKey]: !prev[team.teamKey],
                                }))
                              }
                              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-black text-amber-900 transition hover:bg-amber-100 active:scale-95"
                            >
                              <span>
                                {isExpanded
                                  ? '收起队员详情'
                                  : `查看队员详情 (${team.members.length})`}
                              </span>
                              {isExpanded ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>

                          {/* 点开后查看各队员完整数据及动物阵容 */}
                          {isExpanded && (
                            <div className="mt-2.5 space-y-2 border-t border-amber-200/70 pt-2.5">
                              {team.members.map((p) => (
                                <MatchPlayerDetailCard
                                  key={p.playerId}
                                  p={p}
                                  targetPlayerName={playerName}
                                  nested
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {matchDetail.players.map((p) => (
                      <MatchPlayerDetailCard
                        key={p.playerId}
                        p={p}
                        targetPlayerName={playerName}
                      />
                    ))}
                  </div>
                ))}

                {/* Tab 2：P3 因果复盘（历史 37 局与新局均可直接切换查看） */}
                {detailTab === 'attribution' && (
                  <MatchAttributionSection
                    matchDetail={matchDetail}
                    focusPlayerName={playerName}
                    selectedRound={selectedRound}
                    onClearRound={() => handleSelectRound(null)}
                  />
                )}

                {/* Tab 3：P4 手写 SVG 走势曲线（仅含采样数据的新局显示） */}
                {detailTab === 'timeline' && matchDetail.timeline && matchDetail.timeline.length > 0 && (
                  <div className="space-y-3">
                    <div className="rounded-2xl border border-indigo-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
                      <MatchTimelineChart
                        timeline={matchDetail.timeline}
                        teamMode={matchDetail.teamMode}
                        winAnimalCount={matchDetail.winAnimalCount}
                        players={matchDetail.players}
                        selectedRound={selectedRound}
                        onSelectRound={(r) => handleSelectRound(selectedRound === r ? null : r)}
                      />
                    </div>
                    {selectedRound !== null && (
                      <RoundHighlightsPreview
                        round={selectedRound}
                        items={highlightsItems}
                        total={highlightsTotal}
                        loading={loadingMoreHighlights}
                        players={detailLogPlayers}
                        goLogsLabel="去终局战报查看"
                        onGoLogs={() => setDetailTab('logs')}
                        onClear={() => handleSelectRound(null)}
                      />
                    )}
                  </div>
                )}

                {/* Tab 4：关键战报回放摘录（支持滚动下拉加载更多及按轮次筛选） */}
                {detailTab === 'logs' && (highlightsItems.length > 0 || selectedRound !== null) && (
                  <div
                    ref={highlightsSectionRef}
                    className="rounded-2xl border border-amber-200/80 bg-white p-4"
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-black text-slate-800">
                        <ScrollText className="h-4 w-4 text-amber-600" />
                        <span>
                          {selectedRound !== null
                            ? `第 ${selectedRound} 轮战报摘录`
                            : '本局终局战报摘录'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400">
                        <span>
                          {hasMoreHighlights
                            ? `已加载 ${highlightsItems.length} / ${highlightsTotal} 条`
                            : `共 ${highlightsTotal} 条`}
                        </span>
                        {selectedRound !== null && (
                          <button
                            type="button"
                            onClick={() => handleSelectRound(null)}
                            className="rounded-md bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold text-amber-800 hover:bg-amber-100"
                          >
                            返回全部战报
                          </button>
                        )}
                      </div>
                    </div>
                    <div
                      onScroll={(e) => {
                        const el = e.currentTarget;
                        if (el.scrollHeight - el.scrollTop - el.clientHeight <= 36) {
                          loadMoreHighlights();
                        }
                      }}
                      className="max-h-60 space-y-1 overflow-y-auto overscroll-contain pr-1 text-[11px] leading-relaxed text-slate-600 sm:max-h-72"
                    >
                      {highlightsItems.length === 0 && !loadingMoreHighlights ? (
                        <div className="py-3 text-center text-[11px] font-semibold text-slate-400">
                          第 {selectedRound} 轮暂无归档战报
                        </div>
                      ) : (
                        highlightsItems.map((line, i) => (
                          <RichGameLogRow
                            key={i}
                            log={parseHighlightLogEntry(line, i)}
                            players={detailLogPlayers}
                            mySlotId={null}
                          />
                        ))
                      )}

                      <div className="pt-1.5 text-center">
                        {loadingMoreHighlights ? (
                          <div className="rounded-lg bg-amber-50/70 py-1.5 text-[11px] font-bold text-amber-700">
                            正在加载更多战报...
                          </div>
                        ) : highlightsError ? (
                          <button
                            type="button"
                            onClick={loadMoreHighlights}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-700 transition hover:bg-rose-100"
                          >
                            {highlightsError}，点击重试
                          </button>
                        ) : hasMoreHighlights ? (
                          <button
                            type="button"
                            onClick={loadMoreHighlights}
                            className="w-full rounded-lg border border-amber-200/80 bg-amber-50/70 py-1.5 text-[11px] font-bold text-amber-800 transition hover:bg-amber-100"
                          >
                            继续下拉或点击加载更多（剩余{' '}
                            {Math.max(0, highlightsTotal - highlightsItems.length)} 条）
                          </button>
                        ) : (
                          <div className="py-1 text-[10.5px] font-semibold text-slate-400">
                            已加载全部 {highlightsTotal} 条战报
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })() : null}
        </div>
      </div>
    </div>
  );
}
