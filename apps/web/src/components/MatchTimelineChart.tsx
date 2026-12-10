import { useEffect, useMemo, useState } from 'react';
import {
  PLAYER_COLOR_OPTIONS,
  TEAM_META,
  getBossAllianceTeamMeta,
  getBossHuntScaleConfig,
  getTerritoryColor,
  type MatchPlayerDetail,
  type TeamId,
  type TimelineSample,
} from '@animal-monopoly/shared';

export interface MatchTimelineChartProps {
  timeline?: TimelineSample[];
  teamMode?: 'ffa' | 'fixed_2v2' | 'boss_hunt';
  winAnimalCount: number;
  players: MatchPlayerDetail[];
  selectedRound: number | null;
  onSelectRound?: (round: number) => void;
}

type ChartViewTab = 'assets' | 'progress' | 'extra';

interface ChartSeries {
  id: string;
  label: string;
  color: string;
  solidTextColor: string;
  points: Array<{
    round: number;
    ts: number;
    value: number;
    rawLabel: string;
  }>;
}

function formatTimeHm(ts: number): string {
  if (!Number.isFinite(ts) || ts <= 0) return '--:--';
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function formatAxisVal(v: number, isPercent: boolean): string {
  if (isPercent) return `${Math.round(v)}%`;
  const abs = Math.abs(v);
  if (abs >= 10000) return `${(v / 1000).toFixed(1)}k`;
  return String(Math.round(v));
}

export function MatchTimelineChart({
  timeline,
  teamMode = 'ffa',
  winAnimalCount,
  players,
  selectedRound,
  onSelectRound,
}: MatchTimelineChartProps) {
  const [viewTab, setViewTab] = useState<ChartViewTab>('assets');
  const [hiddenIds, setHiddenIds] = useState<Record<string, boolean>>({});
  const [hoverRound, setHoverRound] = useState<number | null>(null);

  const sortedSamples = useMemo(() => {
    if (!timeline || timeline.length === 0) return [];
    return [...timeline].sort((a, b) => a.round - b.round);
  }, [timeline]);

  const hasBondEnergy = useMemo(
    () =>
      teamMode === 'fixed_2v2' &&
      sortedSamples.some((s) =>
        s.subjects.some((sub) => typeof sub.extra?.bondEnergy === 'number')
      ),
    [sortedSamples, teamMode]
  );

  const tabOptions = useMemo<Array<{ key: ChartViewTab; label: string }>>(() => {
    if (teamMode === 'fixed_2v2') {
      const tabs: Array<{ key: ChartViewTab; label: string }> = [
        { key: 'assets', label: '总资产' },
        { key: 'progress', label: '集兽进度' },
      ];
      if (hasBondEnergy) {
        tabs.push({ key: 'extra', label: '羁绊能量' });
      }
      return tabs;
    }
    if (teamMode === 'boss_hunt') {
      return [
        { key: 'assets', label: '阵营资产' },
        { key: 'progress', label: '胜负赛跑' },
        { key: 'extra', label: '破甲进度' },
      ];
    }
    return [
      { key: 'assets', label: '经济差' },
      { key: 'progress', label: '集兽进度' },
    ];
  }, [teamMode, hasBondEnergy]);

  useEffect(() => {
    if (!tabOptions.some((t) => t.key === viewTab)) {
      setViewTab('assets');
    }
  }, [tabOptions, viewTab]);

  // 切换指标子 Tab 时重置隐藏图例状态，避免新 Tab 被旧图例误隐藏
  useEffect(() => {
    setHiddenIds({});
  }, [viewTab, teamMode]);

  const seriesList = useMemo<ChartSeries[]>(() => {
    if (sortedSamples.length === 0) return [];
    const safeGoal = Math.max(1, winAnimalCount || 10);

    if (teamMode === 'fixed_2v2') {
      const teamOrder: TeamId[] = [];
      for (const s of sortedSamples) {
        for (const sub of s.subjects) {
          if (sub.kind === 'team' && sub.subject in TEAM_META) {
            const tid = sub.subject as TeamId;
            if (!teamOrder.includes(tid)) teamOrder.push(tid);
          }
        }
      }

      return teamOrder.map((tid) => {
        const meta = TEAM_META[tid];
        return {
          id: `team:${tid}`,
          label: meta.name,
          color: meta.color,
          solidTextColor: meta.solidTextColor ?? '#FFFFFF',
          points: sortedSamples.map((s) => {
            const found = s.subjects.find((sub) => sub.kind === 'team' && sub.subject === tid);
            if (viewTab === 'progress') {
              const animals = found?.animals ?? 0;
              const pct = Math.min(100, Math.round((animals / safeGoal) * 100));
              return {
                round: s.round,
                ts: s.ts,
                value: pct,
                rawLabel: `${pct}% (${animals}/${safeGoal}只)`,
              };
            }
            if (viewTab === 'extra') {
              const energy = Math.min(100, Math.max(0, Math.round(found?.extra?.bondEnergy ?? 0)));
              return {
                round: s.round,
                ts: s.ts,
                value: energy,
                rawLabel: `${energy}%`,
              };
            }
            const val = found?.assets ?? 0;
            return {
              round: s.round,
              ts: s.ts,
              value: val,
              rawLabel: `${Math.round(val)}`,
            };
          }),
        };
      });
    }

    if (teamMode === 'boss_hunt') {
      const allySamplePlayer = players.find((p) => p.factionRole === 'alliance');
      const allyMeta = getBossAllianceTeamMeta(allySamplePlayer?.teamId ?? 'blue');
      const bossColor =
        getTerritoryColor({ factionRole: 'boss', color: '#9333EA' }, 'boss_hunt') ?? '#9333EA';
      const allyCount = Math.max(1, players.filter((p) => p.factionRole === 'alliance').length);
      const reqCracks = Math.max(1, getBossHuntScaleConfig(players.length).requiredBossCracks);

      if (viewTab === 'extra') {
        return [
          {
            id: 'boss_crack',
            label: '勇者破甲',
            color: allyMeta.color,
            solidTextColor: allyMeta.solidTextColor,
            points: sortedSamples.map((s) => {
              const found = s.subjects.find(
                (sub) => sub.kind === 'faction' && sub.subject === 'alliance'
              );
              const cracks = found?.extra?.crackCount ?? 0;
              const pct = Math.min(100, Math.round((cracks / reqCracks) * 100));
              return {
                round: s.round,
                ts: s.ts,
                value: pct,
                rawLabel: `${pct}% (${cracks}/${reqCracks}次)`,
              };
            }),
          },
        ];
      }

      if (viewTab === 'progress') {
        return [
          {
            id: 'boss_prog:alliance_animals',
            label: '勇者集兽',
            color: allyMeta.color,
            solidTextColor: allyMeta.solidTextColor,
            points: sortedSamples.map((s) => {
              const found = s.subjects.find(
                (sub) => sub.kind === 'faction' && sub.subject === 'alliance'
              );
              const animals = found?.animals ?? 0;
              const pct = Math.min(100, Math.round((animals / safeGoal) * 100));
              return {
                round: s.round,
                ts: s.ts,
                value: pct,
                rawLabel: `${pct}% (${animals}/${safeGoal}只)`,
              };
            }),
          },
          {
            id: 'boss_prog:boss_elim',
            label: '魔王淘汰',
            color: bossColor,
            solidTextColor: '#FFFFFF',
            points: sortedSamples.map((s) => {
              const found = s.subjects.find(
                (sub) => sub.kind === 'faction' && sub.subject === 'boss'
              );
              const bankruptAllies = found?.extra?.bankruptAllies ?? 0;
              const pct = Math.min(100, Math.round((bankruptAllies / allyCount) * 100));
              return {
                round: s.round,
                ts: s.ts,
                value: pct,
                rawLabel: `${pct}% (${bankruptAllies}/${allyCount}人)`,
              };
            }),
          },
        ];
      }

      return [
        {
          id: 'faction:boss',
          label: '大魔王',
          color: bossColor,
          solidTextColor: '#FFFFFF',
          points: sortedSamples.map((s) => {
            const found = s.subjects.find((sub) => sub.kind === 'faction' && sub.subject === 'boss');
            const val = found?.assets ?? 0;
            return {
              round: s.round,
              ts: s.ts,
              value: val,
              rawLabel: `${Math.round(val)}`,
            };
          }),
        },
        {
          id: 'faction:alliance',
          label: '勇者联盟',
          color: allyMeta.color,
          solidTextColor: allyMeta.solidTextColor,
          points: sortedSamples.map((s) => {
            const found = s.subjects.find(
              (sub) => sub.kind === 'faction' && sub.subject === 'alliance'
            );
            const val = found?.assets ?? 0;
            return {
              round: s.round,
              ts: s.ts,
              value: val,
              rawLabel: `${Math.round(val)}`,
            };
          }),
        },
      ];
    }

    // ffa 个人混战
    const subjectNames: string[] = [];
    for (const p of players) {
      const n = p.playerName.trim();
      if (n && !subjectNames.includes(n)) subjectNames.push(n);
    }
    for (const s of sortedSamples) {
      for (const sub of s.subjects) {
        if (sub.kind === 'player' && !subjectNames.includes(sub.subject)) {
          subjectNames.push(sub.subject);
        }
      }
    }

    return subjectNames.map((name, idx) => {
      const pMeta = players.find((p) => p.playerName.trim() === name);
      const fallbackColor = PLAYER_COLOR_OPTIONS[idx % PLAYER_COLOR_OPTIONS.length];
      const color = pMeta?.color ?? fallbackColor.color;
      const colorOpt = PLAYER_COLOR_OPTIONS.find((o) => o.color === color);
      const solidTextColor = colorOpt?.solidTextColor ?? '#FFFFFF';

      return {
        id: `player:${name}`,
        label: name,
        color,
        solidTextColor,
        points: sortedSamples.map((s) => {
          const found = s.subjects.find((sub) => sub.kind === 'player' && sub.subject === name);
          if (viewTab === 'progress') {
            const animals = found?.animals ?? 0;
            const pct = Math.min(100, Math.round((animals / safeGoal) * 100));
            return {
              round: s.round,
              ts: s.ts,
              value: pct,
              rawLabel: `${pct}% (${animals}/${safeGoal}只)`,
            };
          }
          const avg =
            s.subjects.length > 0
              ? s.subjects.reduce((sum, sub) => sum + sub.assets, 0) / s.subjects.length
              : 0;
          const diff = Math.round((found?.assets ?? 0) - avg);
          return {
            round: s.round,
            ts: s.ts,
            value: diff,
            rawLabel: `${diff >= 0 ? `+${diff}` : diff} (${Math.round(found?.assets ?? 0)})`,
          };
        }),
      };
    });
  }, [sortedSamples, teamMode, winAnimalCount, players, viewTab]);

  if (sortedSamples.length === 0) return null;

  const isPercent = viewTab === 'progress' || viewTab === 'extra';
  const visibleSeries = seriesList.filter((s) => !hiddenIds[s.id]);
  const activeForScale = visibleSeries.length > 0 ? visibleSeries : seriesList;

  let minVal = isPercent ? 0 : Infinity;
  let maxVal = isPercent ? 100 : -Infinity;
  if (!isPercent) {
    for (const ser of activeForScale) {
      for (const pt of ser.points) {
        if (pt.value < minVal) minVal = pt.value;
        if (pt.value > maxVal) maxVal = pt.value;
      }
    }
    if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) {
      minVal = 0;
      maxVal = 100;
    }
    if (teamMode === 'ffa') {
      minVal = Math.min(minVal, 0);
      maxVal = Math.max(maxVal, 0);
    }
    if (minVal === maxVal) {
      const pad = Math.max(100, Math.abs(minVal) * 0.1);
      minVal -= pad;
      maxVal += pad;
    } else {
      const span = maxVal - minVal;
      minVal -= span * 0.05;
      maxVal += span * 0.05;
    }
  }

  const W = 640;
  const H = 210;
  const padL = 48;
  const padR = 14;
  const padT = 14;
  const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const roundCount = sortedSamples.length;
  const xAtIdx = (idx: number) =>
    roundCount <= 1 ? padL + plotW / 2 : padL + (idx / (roundCount - 1)) * plotW;
  const yAtVal = (val: number) => {
    const ratio = (val - minVal) / Math.max(1e-6, maxVal - minVal);
    return padT + plotH - ratio * plotH;
  };

  const yTicks = isPercent
    ? [0, 25, 50, 75, 100]
    : [minVal, (minVal + maxVal) / 2, maxVal];
  const zeroY = !isPercent && minVal <= 0 && maxVal >= 0 ? yAtVal(0) : null;

  const activeRound = hoverRound ?? selectedRound ?? sortedSamples[sortedSamples.length - 1].round;
  const activeIdx = Math.max(
    0,
    sortedSamples.findIndex((s) => s.round === activeRound)
  );
  const activeSample = sortedSamples[activeIdx] ?? sortedSamples[sortedSamples.length - 1];

  const handlePointerRound = (clientX: number, rect: DOMRect) => {
    if (roundCount <= 1 || rect.width <= 0) return sortedSamples[0]?.round ?? 1;
    const svgX = ((clientX - rect.left) / rect.width) * W;
    const ratio = Math.max(0, Math.min(1, (svgX - padL) / plotW));
    const idx = Math.round(ratio * (roundCount - 1));
    return sortedSamples[idx]?.round ?? sortedSamples[0].round;
  };

  const xTickStep = Math.max(1, Math.ceil(roundCount / 6));

  return (
    <div className="space-y-2.5">
      {/* 顶部工具栏：指标分段子 Tab + 轮次/时间 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/90 p-0.5 text-[11px] font-bold">
          {tabOptions.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setViewTab(tab.key)}
              className={`whitespace-nowrap rounded-lg px-2.5 py-1 transition ${
                viewTab === tab.key
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 tabular-nums">
          <span className="text-slate-800">第 {activeSample.round} 轮</span>
          <span>·</span>
          <span>{formatTimeHm(activeSample.ts)}</span>
        </div>
      </div>

      {/* 紧凑主体实时数值条（移动端每行稳排 2 个） */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-[11px] sm:flex sm:flex-wrap sm:items-center sm:gap-x-4">
        {visibleSeries.map((ser) => {
          const pt = ser.points[activeIdx];
          if (!pt) return null;
          return (
            <div key={ser.id} className="flex min-w-0 items-center gap-1.5 font-bold tabular-nums">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: ser.color }}
              />
              <span className="truncate text-slate-600">{ser.label}</span>
              <span className="shrink-0 text-slate-900">{pt.rawLabel}</span>
            </div>
          );
        })}
      </div>

      {/* 手写响应式 SVG 折线图 */}
      <div className="w-full overflow-hidden rounded-xl border border-slate-200/70 bg-white">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-44 w-full select-none sm:h-52"
          onMouseMove={(e) => {
            const r = handlePointerRound(e.clientX, e.currentTarget.getBoundingClientRect());
            setHoverRound(r);
          }}
          onMouseLeave={() => setHoverRound(null)}
          onClick={(e) => {
            const r = handlePointerRound(e.clientX, e.currentTarget.getBoundingClientRect());
            onSelectRound?.(r);
          }}
        >
          {yTicks.map((tv, idx) => {
            const y = yAtVal(tv);
            return (
              <g key={idx}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={padL - 6}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-semibold tabular-nums"
                >
                  {formatAxisVal(tv, isPercent)}
                </text>
              </g>
            );
          })}

          {zeroY !== null && (
            <line
              x1={padL}
              y1={zeroY}
              x2={W - padR}
              y2={zeroY}
              stroke="#475569"
              strokeWidth={teamMode === 'ffa' ? '1.8' : '1'}
              strokeDasharray={teamMode === 'ffa' ? undefined : '3 3'}
            />
          )}

          {sortedSamples.map((s, idx) => {
            if (idx % xTickStep !== 0 && idx !== roundCount - 1) return null;
            const x = xAtIdx(idx);
            return (
              <text
                key={s.round}
                x={x}
                y={H - 6}
                textAnchor="middle"
                className="fill-slate-400 text-[10px] font-semibold tabular-nums"
              >
                R{s.round}
              </text>
            );
          })}

          {selectedRound !== null && (() => {
            const selIdx = sortedSamples.findIndex((s) => s.round === selectedRound);
            if (selIdx < 0) return null;
            const sx = xAtIdx(selIdx);
            return (
              <line
                x1={sx}
                y1={padT}
                x2={sx}
                y2={padT + plotH}
                stroke="#4f46e5"
                strokeWidth="1.6"
                strokeDasharray="4 2"
              />
            );
          })()}

          {hoverRound !== null && (
            <line
              x1={xAtIdx(activeIdx)}
              y1={padT}
              x2={xAtIdx(activeIdx)}
              y2={padT + plotH}
              stroke="#94a3b8"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          )}

          {visibleSeries.map((ser) => {
            const coords = ser.points.map((pt, idx) => `${xAtIdx(idx)},${yAtVal(pt.value)}`).join(' ');
            return (
              <g key={ser.id}>
                {ser.points.length > 1 && (
                  <polyline
                    fill="none"
                    stroke={ser.color}
                    strokeWidth="2.3"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={coords}
                  />
                )}
                {ser.points.map((pt, idx) => {
                  const isFocus = pt.round === activeSample.round || pt.round === selectedRound;
                  if (ser.points.length > 18 && !isFocus) return null;
                  return (
                    <circle
                      key={pt.round}
                      cx={xAtIdx(idx)}
                      cy={yAtVal(pt.value)}
                      r={isFocus ? 4.2 : 2.5}
                      fill={ser.color}
                      stroke="#ffffff"
                      strokeWidth="1.2"
                    />
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      {/* 底部图例显隐按钮 + 联动提示 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {seriesList.map((ser) => {
            const isHidden = Boolean(hiddenIds[ser.id]);
            return (
              <button
                key={ser.id}
                type="button"
                onClick={() =>
                  setHiddenIds((prev) => ({
                    ...prev,
                    [ser.id]: !prev[ser.id],
                  }))
                }
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition ${
                  isHidden
                    ? 'border-slate-200 bg-slate-100 text-slate-400 line-through'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: ser.color }}
                />
                <span>{ser.label}</span>
              </button>
            );
          })}
        </div>
        {onSelectRound && (
          <span className="text-[10px] font-semibold text-slate-400">
            点击曲线节点可查看当轮战报
          </span>
        )}
      </div>
    </div>
  );
}
