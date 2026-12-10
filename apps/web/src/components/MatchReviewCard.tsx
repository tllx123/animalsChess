import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  MatchDetailRecord,
  MatchHighlightsPage,
} from '@animal-monopoly/shared';
import {
  ChevronDown,
  ChevronUp,
  ScrollText,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { MatchTimelineChart } from './MatchTimelineChart';
import { PlayerAvatar } from './PlayerAvatar';
import {
  RichGameLogRow,
  parseHighlightLogEntry,
  type LogActorSource,
} from '../utils/playerView';
import { useLockBodyScroll } from '../utils/useLockBodyScroll';

export interface MatchAttributionSectionProps {
  matchDetail: MatchDetailRecord;
  focusPlayerName: string | null;
  selectedRound?: number | null;
  onClearRound?: () => void;
}

function lineMatchesRound(line: string, round: number | null | undefined): boolean {
  if (round === null || round === undefined) return false;
  const m = line.match(/^\s*\[第\s*(\d+)\s*轮\]/);
  return m ? Number(m[1]) === round : false;
}

/**
 * P3 因果归因诊断独立区块（供历史详单Tab与结算弹窗Tab共用，无冗余套娃边框）
 */
export function MatchAttributionSection({
  matchDetail,
  focusPlayerName,
  selectedRound = null,
  onClearRound,
}: MatchAttributionSectionProps) {
  const [showAllAttributions, setShowAllAttributions] = useState(false);
  const [expandedEvidenceKeys, setExpandedEvidenceKeys] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setShowAllAttributions(false);
    setExpandedEvidenceKeys({});
  }, [matchDetail.id]);

  const detailLogPlayers = useMemo<LogActorSource[]>(
    () =>
      (matchDetail.players ?? []).map((p) => ({
        id: p.playerId,
        name: p.playerName,
        avatarEmoji: p.avatarEmoji,
        avatarImage: p.avatarImage,
      })),
    [matchDetail.players]
  );

  const attributions = matchDetail.attribution ?? [];
  if (attributions.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200/80 bg-white p-6 text-center text-xs font-semibold text-slate-400">
        本局暂无因果复盘数据
      </div>
    );
  }

  const ledgerMap = matchDetail.ledger ?? {};
  const isEstimated =
    Object.keys(ledgerMap).length > 0 &&
    Object.values(ledgerMap).every((l) => l.source === 'parsed');
  const targetClean = (focusPlayerName ?? '').trim();

  const ordered = [...attributions].sort((a, b) => {
    if (targetClean) {
      if (a.playerName === targetClean && b.playerName !== targetClean) return -1;
      if (b.playerName === targetClean && a.playerName !== targetClean) return 1;
    }
    return 0;
  });
  const visibleList = showAllAttributions ? ordered : ordered.slice(0, 1);

  return (
    <div className="space-y-3">
      {/* 精简控制条：左估算/定位状态，右切换本人/全员 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {isEstimated && (
            <span
              title="历史对局无引擎精确记账，由战报文本估算得出"
              className="rounded-full border border-amber-300/80 bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold text-amber-800"
            >
              历史文本估算
            </span>
          )}
          {selectedRound !== null && selectedRound !== undefined && onClearRound && (
            <button
              type="button"
              onClick={onClearRound}
              className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10.5px] font-bold text-white transition hover:bg-indigo-700"
            >
              <span>已高亮第 {selectedRound} 轮依据</span>
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {ordered.length > 1 && (
          <button
            type="button"
            onClick={() => setShowAllAttributions((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-50"
          >
            <span>{showAllAttributions ? '仅看本人' : `查看全员 (${ordered.length})`}</span>
            {showAllAttributions ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>

      {/* 归因玩家卡列表 */}
      <div className="space-y-2.5">
        {visibleList.map((attr) => {
          const pSnapshot = matchDetail.players.find(
            (p) => p.playerName.trim() === attr.playerName
          );
          const l = ledgerMap[attr.playerName];
          const netToll = (l?.tollReceived ?? 0) - (l?.tollPaidOut ?? 0);

          return (
            <div
              key={attr.playerName}
              className="rounded-xl border border-indigo-100 bg-white p-3 shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div
                    className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-white"
                    style={{ borderColor: pSnapshot?.color ?? '#c7d2fe' }}
                  >
                    <PlayerAvatar
                      avatarEmoji={pSnapshot?.avatarEmoji ?? '🐾'}
                      avatarImage={pSnapshot?.avatarImage}
                      alt={attr.playerName}
                      className="h-full w-full"
                      emojiClassName="text-sm"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-800">
                    <span className="truncate">{attr.playerName}</span>
                    {pSnapshot && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.2 text-[10px] font-bold text-slate-600 tabular-nums">
                        第 {pSnapshot.rank} 名
                      </span>
                    )}
                  </div>
                </div>

                {l && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold tabular-nums">
                    <span className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700">
                      付租 {l.tollPaidOut}
                    </span>
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">
                      收租 {l.tollReceived}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 ${
                        netToll >= 0
                          ? 'bg-sky-50 text-sky-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      净流 {netToll >= 0 ? `+${netToll}` : netToll}
                    </span>
                    {l.source === 'engine' && (l.duelWin > 0 || l.duelLoss > 0) && (
                      <span className="rounded bg-violet-50 px-1.5 py-0.5 text-violet-700">
                        决斗 {l.duelWin}胜{l.duelLoss}负
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-2.5 space-y-1.5 text-[11.5px] leading-relaxed text-slate-700">
                {attr.reasons.map((r, idx) => {
                  const evKey = `${attr.playerName}::${r.factor}::${idx}`;
                  const hasSelectedRoundEvidence =
                    selectedRound !== null &&
                    selectedRound !== undefined &&
                    r.evidence.some((line) => lineMatchesRound(line, selectedRound));
                  const evOpen = Boolean(expandedEvidenceKeys[evKey] || hasSelectedRoundEvidence);

                  return (
                    <div key={evKey} className="rounded-lg bg-slate-50/90 px-2.5 py-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold">{r.text}</span>
                        {r.evidence.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedEvidenceKeys((prev) => ({
                                ...prev,
                                [evKey]: !evOpen,
                              }))
                            }
                            className="inline-flex shrink-0 items-center gap-0.5 text-[10.5px] font-bold text-indigo-600 hover:underline"
                          >
                            <span>{evOpen ? '收起依据' : `依据 (${r.evidence.length})`}</span>
                            {evOpen ? (
                              <ChevronUp className="h-3 w-3" />
                            ) : (
                              <ChevronDown className="h-3 w-3" />
                            )}
                          </button>
                        )}
                      </div>
                      {evOpen && r.evidence.length > 0 && (
                        <div className="mt-1.5 space-y-1 border-t border-slate-200/70 pt-1.5">
                          {r.evidence.map((line, li) => {
                            const hit = lineMatchesRound(line, selectedRound);
                            return (
                              <div
                                key={li}
                                className={
                                  hit
                                    ? 'rounded-md bg-indigo-50/90 ring-1 ring-indigo-300'
                                    : undefined
                                }
                              >
                                <RichGameLogRow
                                  log={parseHighlightLogEntry(line, li)}
                                  players={detailLogPlayers}
                                  mySlotId={null}
                                />
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
                <div className="pt-0.5 text-[11px] font-bold text-indigo-900/90">
                  💡 结论：{attr.summary}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** 兼容导出：在单一卡片内组合走势图与因果复盘（需同时平铺展示时可用） */
export function MatchReviewCard({
  matchDetail,
  focusPlayerName,
  selectedRound,
  onSelectRound,
}: {
  matchDetail: MatchDetailRecord;
  focusPlayerName: string | null;
  selectedRound: number | null;
  onSelectRound?: (round: number | null) => void;
}) {
  const hasTimeline = Boolean(matchDetail.timeline && matchDetail.timeline.length > 0);
  const hasAttribution = Boolean(matchDetail.attribution && matchDetail.attribution.length > 0);
  if (!hasTimeline && !hasAttribution) return null;

  return (
    <div className="space-y-4 rounded-2xl border border-indigo-200/80 bg-gradient-to-b from-indigo-50/40 to-white p-4">
      {hasTimeline && (
        <MatchTimelineChart
          timeline={matchDetail.timeline}
          teamMode={matchDetail.teamMode}
          winAnimalCount={matchDetail.winAnimalCount}
          players={matchDetail.players}
          selectedRound={selectedRound}
          onSelectRound={
            onSelectRound
              ? (r) => onSelectRound(selectedRound === r ? null : r)
              : undefined
          }
        />
      )}
      {hasAttribution && (
        <MatchAttributionSection
          matchDetail={matchDetail}
          focusPlayerName={focusPlayerName}
          selectedRound={selectedRound}
          onClearRound={onSelectRound ? () => onSelectRound(null) : undefined}
        />
      )}
    </div>
  );
}

type ReviewModalTab = 'timeline' | 'attribution' | 'logs';

/** 走势曲线选中轮次后紧贴展示的该轮战报速览卡片（复盘弹窗与历史详单共用） */
export function RoundHighlightsPreview({
  round,
  items,
  total,
  loading,
  players,
  goLogsLabel,
  onGoLogs,
  onClear,
}: {
  round: number;
  items: string[];
  total: number;
  loading: boolean;
  players: LogActorSource[];
  goLogsLabel: string;
  onGoLogs: () => void;
  onClear: () => void;
}) {
  return (
    <div className="rounded-2xl border border-indigo-200/80 bg-white p-3.5 shadow-2xs">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-black text-indigo-900">
          <ScrollText className="h-4 w-4 text-indigo-600" />
          <span>第 {round} 轮战报速览 ({total} 条)</span>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-bold">
          <button
            type="button"
            onClick={onGoLogs}
            className="text-indigo-600 hover:underline"
          >
            {goLogsLabel}
          </button>
          <button
            type="button"
            onClick={onClear}
            className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600 hover:bg-slate-200"
          >
            清除
          </button>
        </div>
      </div>
      {loading ? (
        <div className="py-3 text-center text-[11px] font-bold text-indigo-600">
          正在加载第 {round} 轮战报...
        </div>
      ) : items.length === 0 ? (
        <div className="py-2 text-center text-[11px] font-semibold text-slate-400">
          第 {round} 轮暂无归档战报
        </div>
      ) : (
        <div className="max-h-44 space-y-1 overflow-y-auto overscroll-contain pr-1 text-[11px] leading-relaxed text-slate-600">
          {items.map((line, i) => (
            <RichGameLogRow
              key={i}
              log={parseHighlightLogEntry(line, i)}
              players={players}
              mySlotId={null}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * 结算页直达本局复盘与走势弹窗（顶层 3-Tab 分流：走势曲线 / 因果复盘 / 本局战报）
 */
export function MatchReviewModal({
  matchId,
  focusPlayerName,
  onClose,
}: {
  matchId: number;
  focusPlayerName: string | null;
  onClose: () => void;
}) {
  useLockBodyScroll(true);
  const [loading, setLoading] = useState(true);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [matchDetail, setMatchDetail] = useState<MatchDetailRecord | null>(null);
  const [activeTab, setActiveTab] = useState<ReviewModalTab>('timeline');
  const [selectedRound, setSelectedRound] = useState<number | null>(null);
  const [highlightsItems, setHighlightsItems] = useState<string[]>([]);
  const [highlightsTotal, setHighlightsTotal] = useState(0);
  const [loadingRoundLogs, setLoadingRoundLogs] = useState(false);
  const roundReqSeqRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    roundReqSeqRef.current += 1;
    setLoading(true);
    setErrorText(null);
    setSelectedRound(null);
    setLoadingRoundLogs(false);

    fetch(`/api/matches/${matchId}?highlightsLimit=20`)
      .then(async (res) => {
        if (!res.ok) throw new Error('拉取本局复盘详情失败');
        return (await res.json()) as { match: MatchDetailRecord };
      })
      .then((data) => {
        if (cancelled) return;
        setMatchDetail(data.match);
        setHighlightsItems(data.match.highlights ?? []);
        setHighlightsTotal(data.match.highlightsTotal ?? data.match.highlights?.length ?? 0);
        const hasTimeline = Boolean(data.match.timeline && data.match.timeline.length > 0);
        setActiveTab(hasTimeline ? 'timeline' : 'attribution');
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorText(err instanceof Error ? err.message : '加载复盘数据失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [matchId]);

  const handleSelectRound = (round: number | null) => {
    const reqSeq = ++roundReqSeqRef.current;
    setSelectedRound(round);
    if (!matchDetail) return;
    if (round === null) {
      setLoadingRoundLogs(false);
      setHighlightsItems(matchDetail.highlights ?? []);
      setHighlightsTotal(
        matchDetail.highlightsTotal ?? matchDetail.highlights?.length ?? 0
      );
      return;
    }

    setLoadingRoundLogs(true);
    fetch(`/api/matches/${matchId}/highlights?round=${round}&limit=100`)
      .then(async (res) => {
        if (!res.ok) throw new Error('按轮次查询战报失败');
        return (await res.json()) as MatchHighlightsPage;
      })
      .then((page) => {
        if (reqSeq !== roundReqSeqRef.current) return;
        setHighlightsItems(page.items ?? []);
        setHighlightsTotal(page.total ?? 0);
      })
      .catch(() => {
        if (reqSeq !== roundReqSeqRef.current) return;
        const fallback = (matchDetail.highlights ?? []).filter((l) =>
          lineMatchesRound(l, round)
        );
        setHighlightsItems(fallback);
        setHighlightsTotal(fallback.length);
      })
      .finally(() => {
        if (reqSeq !== roundReqSeqRef.current) return;
        setLoadingRoundLogs(false);
      });
  };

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

  const hasTimeline = Boolean(matchDetail?.timeline && matchDetail.timeline.length > 0);
  const fullHighlightsCount =
    matchDetail?.highlightsTotal ?? matchDetail?.highlights?.length ?? 0;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center overscroll-none bg-slate-950/75 p-2.5 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-2 border-indigo-300 bg-[#FAF6ED] shadow-2xl sm:rounded-3xl">
        {/* 顶栏 */}
        <div className="flex shrink-0 items-center justify-between border-b border-indigo-200/80 bg-white/95 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-black text-slate-900">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <span>
              本局复盘与走势 {matchDetail ? `#${matchDetail.roomId}` : `#${matchId}`}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            aria-label="关闭复盘弹窗"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 顶层单行分段 Tab 栏 */}
        {!loading && !errorText && matchDetail && (
          <div className="shrink-0 border-b border-amber-200/70 bg-white/80 px-3.5 py-2 sm:px-5">
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200/90 bg-slate-100/90 p-1 text-xs font-extrabold">
              {hasTimeline && (
                <button
                  type="button"
                  onClick={() => setActiveTab('timeline')}
                  className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 transition ${
                    activeTab === 'timeline'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                  <span>走势曲线</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('attribution')}
                className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 transition ${
                  activeTab === 'attribution'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                } ${!hasTimeline ? 'col-span-1' : ''}`}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>因果复盘</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('logs')}
                className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 transition ${
                  activeTab === 'logs'
                    ? 'bg-white text-amber-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                } ${!hasTimeline ? 'col-span-2' : ''}`}
              >
                <ScrollText className="h-3.5 w-3.5 shrink-0" />
                <span className="tabular-nums">本局战报 ({fullHighlightsCount})</span>
              </button>
            </div>
          </div>
        )}

        {/* 主内容区（按 Tab 互斥渲染） */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-5">
          {loading ? (
            <div className="py-12 text-center text-sm font-bold text-slate-500">
              正在生成走势图与因果复盘...
            </div>
          ) : errorText || !matchDetail ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-center text-xs font-bold text-rose-700">
              {errorText ?? '暂无本局复盘数据'}
            </div>
          ) : activeTab === 'timeline' && hasTimeline ? (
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

              {/* 选中轮次后紧贴展示该轮战报速览 */}
              {selectedRound !== null && (
                <RoundHighlightsPreview
                  round={selectedRound}
                  items={highlightsItems}
                  total={highlightsTotal}
                  loading={loadingRoundLogs}
                  players={detailLogPlayers}
                  goLogsLabel="去战报页查看"
                  onGoLogs={() => setActiveTab('logs')}
                  onClear={() => handleSelectRound(null)}
                />
              )}
            </div>
          ) : activeTab === 'attribution' ? (
            <MatchAttributionSection
              matchDetail={matchDetail}
              focusPlayerName={focusPlayerName}
              selectedRound={selectedRound}
              onClearRound={() => handleSelectRound(null)}
            />
          ) : (
            <div className="rounded-2xl border border-amber-200/80 bg-white p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-black text-slate-800">
                  <ScrollText className="h-4 w-4 text-amber-600" />
                  <span>
                    {selectedRound !== null
                      ? `第 ${selectedRound} 轮战报摘录`
                      : '本局战报摘录'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400">
                  <span className="tabular-nums">共 {highlightsTotal} 条</span>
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
              {loadingRoundLogs ? (
                <div className="py-4 text-center text-[11px] font-bold text-indigo-600">
                  正在加载第 {selectedRound} 轮战报...
                </div>
              ) : highlightsItems.length === 0 ? (
                <div className="py-3 text-center text-[11px] font-semibold text-slate-400">
                  {selectedRound !== null
                    ? `第 ${selectedRound} 轮暂无归档战报`
                    : '暂无战报摘录'}
                </div>
              ) : (
                <div className="max-h-[56dvh] space-y-1 overflow-y-auto overscroll-contain pr-1 text-[11px] leading-relaxed text-slate-600">
                  {highlightsItems.map((line, i) => (
                    <RichGameLogRow
                      key={i}
                      log={parseHighlightLogEntry(line, i)}
                      players={detailLogPlayers}
                      mySlotId={null}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
