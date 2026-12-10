import { useEffect, useState } from 'react';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  BOSS_FACTION_META,
  TEAM_META,
  getBossAllianceTeamMeta,
  type GameConfig,
  type MapNode,
  type PlayerState,
  type SpecialMoveKind,
} from '@animal-monopoly/shared';
import { PlayerAvatar } from './PlayerAvatar';

export interface ActiveFlightMove {
  id: string;
  kind: SpecialMoveKind;
  playerId: string;
  fromNodeId: string;
  toNodeId: string;
  label?: string;
  partnerId?: string;
  partnerFromNodeId?: string;
  partnerToNodeId?: string;
  durationMs: number;
}

interface FlightEffectsLayerProps {
  moves: ActiveFlightMove[];
  players: PlayerState[];
  nodeMap: Record<string, MapNode>;
  mySlotId: string | null;
  teamMode?: GameConfig['teamMode'];
  is3D: boolean;
  yawDeg: number;
  tiltDeg: number;
}

const FLIGHT_STYLE: Record<
  SpecialMoveKind,
  { stroke: string; glow: string; badgeBg: string; ringColor: string }
> = {
  fly_animal: {
    stroke: '#0EA5E9',
    glow: 'rgba(14, 165, 233, 0.35)',
    badgeBg: 'from-sky-600 to-amber-500',
    ringColor: '#38BDF8',
  },
  trap_fly: {
    stroke: '#E11D48',
    glow: 'rgba(225, 29, 72, 0.35)',
    badgeBg: 'from-rose-600 to-orange-500',
    ringColor: '#FB7185',
  },
  devil_loop: {
    stroke: '#7C3AED',
    glow: 'rgba(124, 58, 237, 0.4)',
    badgeBg: 'from-purple-700 to-fuchsia-600',
    ringColor: '#A855F7',
  },
  goto_jail: {
    stroke: '#DC2626',
    glow: 'rgba(220, 38, 38, 0.38)',
    badgeBg: 'from-slate-800 to-rose-700',
    ringColor: '#EF4444',
  },
  swap: {
    stroke: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.35)',
    badgeBg: 'from-amber-500 to-violet-600',
    ringColor: '#FBBF24',
  },
};

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** 计算二次贝塞尔曲线在参数 t 上的点位，arcSign 控制弯曲方向（交换位置时两位错开避免重叠） */
function evalBezierArc(
  from: { x: number; y: number },
  to: { x: number; y: number },
  t: number,
  arcSign = 1
) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  const arcHeight = Math.min(280, Math.max(95, dist * 0.3));
  // 优先向屏幕上方弯曲；若指定方向为负（副棋子），则反向错开一条对称弧线
  const nx = dist > 1 ? -dy / dist : 0;
  const ny = dist > 1 ? dx / dist : -1;
  const upBias = ny > 0 && arcSign > 0 ? -1 : 1;
  const finalSign = arcSign * upBias;
  const cx = (from.x + to.x) / 2 + nx * arcHeight * 0.45 * finalSign;
  const cy = (from.y + to.y) / 2 - arcHeight * 0.65 * arcSign + ny * arcHeight * 0.2 * finalSign;

  const inv = 1 - t;
  const x = inv * inv * from.x + 2 * inv * t * cx + t * t * to.x;
  const y = inv * inv * from.y + 2 * inv * t * cy + t * t * to.y;
  return { x, y, cx, cy, dist };
}

export function FlightEffectsLayer({
  moves,
  players,
  nodeMap,
  mySlotId,
  teamMode,
  is3D,
  yawDeg,
  tiltDeg,
}: FlightEffectsLayerProps) {
  const [rawProgress, setRawProgress] = useState(0);

  const primaryDur = moves[0]?.durationMs ?? 1200;
  const moveSignature = moves.map((m) => m.id).join('|');

  useEffect(() => {
    setRawProgress(0);
    const startAt = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - startAt) / Math.max(400, primaryDur)));
      setRawProgress(p);
      if (p < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [moveSignature, primaryDur]);

  // 0~10% 起飞蓄力，10%~85% 抛物线飞行，85%~100% 落地稳停脉冲
  const flightT =
    rawProgress <= 0.1
      ? 0
      : rawProgress >= 0.85
        ? 1
        : easeInOutCubic((rawProgress - 0.1) / 0.75);
  const liftFactor = Math.sin(flightT * Math.PI); // 0 -> 1 -> 0
  const landingPulse = rawProgress > 0.8 ? (rawProgress - 0.8) / 0.2 : 0;

  return (
    <div className="pointer-events-none absolute inset-0 z-40" style={{ transformStyle: is3D ? 'preserve-3d' : 'flat' }}>
      {/* SVG 飞行光轨层 */}
      <svg
        viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      >
        {moves.map((m) => {
          const from = nodeMap[m.fromNodeId];
          const to = nodeMap[m.toNodeId];
          if (!from || !to) return null;
          const style = FLIGHT_STYLE[m.kind];
          const primaryArc = evalBezierArc(from, to, flightT, 1);
          const primaryPath = `M ${from.x} ${from.y} Q ${primaryArc.cx} ${primaryArc.cy} ${to.x} ${to.y}`;
          const partnerArc =
            m.kind === 'swap' && m.partnerFromNodeId && m.partnerToNodeId
              ? (() => {
                  const pf = nodeMap[m.partnerFromNodeId];
                  const pt = nodeMap[m.partnerToNodeId];
                  return pf && pt ? { pf, pt, arc: evalBezierArc(pf, pt, flightT, -1) } : null;
                })()
              : null;

          return (
            <g key={`svg_${m.id}`}>
              {/* 柔和外光晕轨迹 */}
              <path d={primaryPath} fill="none" stroke={style.glow} strokeWidth={22} strokeLinecap="round" />
              <path
                d={primaryPath}
                fill="none"
                stroke={style.stroke}
                strokeWidth={7}
                strokeDasharray="18 12"
                strokeDashoffset={-rawProgress * 240}
                strokeLinecap="round"
              />
              {partnerArc && (
                <>
                  <path
                    d={`M ${partnerArc.pf.x} ${partnerArc.pf.y} Q ${partnerArc.arc.cx} ${partnerArc.arc.cy} ${partnerArc.pt.x} ${partnerArc.pt.y}`}
                    fill="none"
                    stroke="rgba(139, 92, 246, 0.35)"
                    strokeWidth={20}
                    strokeLinecap="round"
                  />
                  <path
                    d={`M ${partnerArc.pf.x} ${partnerArc.pf.y} Q ${partnerArc.arc.cx} ${partnerArc.arc.cy} ${partnerArc.pt.x} ${partnerArc.pt.y}`}
                    fill="none"
                    stroke="#8B5CF6"
                    strokeWidth={7}
                    strokeDasharray="18 12"
                    strokeDashoffset={-rawProgress * 240}
                    strokeLinecap="round"
                  />
                </>
              )}

              {/* 起飞点与降落靶点脉冲光圈 */}
              <circle
                cx={from.x}
                cy={from.y}
                r={36 + rawProgress * 22}
                fill="none"
                stroke={style.ringColor}
                strokeWidth={4}
                opacity={Math.max(0, 0.85 - rawProgress * 0.85)}
              />
              <circle
                cx={to.x}
                cy={to.y}
                r={40 + landingPulse * 34}
                fill={style.glow}
                stroke={style.ringColor}
                strokeWidth={5}
                opacity={0.35 + (1 - landingPulse) * 0.5}
              />
              {partnerArc && (
                <circle
                  cx={partnerArc.pt.x}
                  cy={partnerArc.pt.y}
                  r={40 + landingPulse * 34}
                  fill="rgba(139, 92, 246, 0.25)"
                  stroke="#A855F7"
                  strokeWidth={5}
                  opacity={0.35 + (1 - landingPulse) * 0.5}
                />
              )}
            </g>
          );
        })}
      </svg>

      {/* 飞行中的真实棋子与跟随横幅 */}
      {moves.flatMap((m) => {
        const style = FLIGHT_STYLE[m.kind];
        const actors: Array<{
          key: string;
          player: PlayerState;
          fromId: string;
          toId: string;
          arcSign: number;
          showLabel: boolean;
        }> = [];
        const mainPlayer = players.find((p) => p.id === m.playerId);
        if (mainPlayer) {
          actors.push({
            key: `${m.id}_main`,
            player: mainPlayer,
            fromId: m.fromNodeId,
            toId: m.toNodeId,
            arcSign: 1,
            showLabel: true,
          });
        }
        if (m.kind === 'swap' && m.partnerId && m.partnerFromNodeId && m.partnerToNodeId) {
          const partner = players.find((p) => p.id === m.partnerId);
          if (partner) {
            actors.push({
              key: `${m.id}_partner`,
              player: partner,
              fromId: m.partnerFromNodeId,
              toId: m.partnerToNodeId,
              arcSign: -1,
              showLabel: false,
            });
          }
        }

        return actors.map((act) => {
          const from = nodeMap[act.fromId];
          const to = nodeMap[act.toId];
          if (!from || !to) return null;
          const pos = evalBezierArc(from, to, flightT, act.arcSign);
          const groundX = from.x + (to.x - from.x) * flightT;
          const groundY = from.y + (to.y - from.y) * flightT;
          const liftPx = Math.round(liftFactor * 72);
          const pieceScale = 1.12 + liftFactor * 0.34;
          const zPx = is3D ? 26 + liftPx * 0.85 : 0;

          return (
            <div key={act.key} style={{ transformStyle: is3D ? 'preserve-3d' : 'flat' }}>
              {/* 贴地移动投影阴影，体现真正腾空高度 */}
              <div
                className="pointer-events-none absolute rounded-full bg-slate-900/30 blur-[2px]"
                style={{
                  left: groundX,
                  top: groundY + 26,
                  width: 34 - liftFactor * 10,
                  height: 12 - liftFactor * 3,
                  opacity: 0.55 - liftFactor * 0.25,
                  transform: 'translate(-50%, -50%)',
                }}
              />

              {/* 腾空沿曲线飞行的棋子本体 */}
              <div
                className="pointer-events-none absolute z-50"
                style={{
                  left: pos.x,
                  top: pos.y + (is3D ? 0 : -liftPx),
                  width: 0,
                  height: 0,
                  transformStyle: is3D ? 'preserve-3d' : 'flat',
                }}
              >
                <div
                  className="pointer-events-none absolute bottom-0 left-0 flex flex-col items-center"
                  style={{
                    transformStyle: is3D ? 'preserve-3d' : 'flat',
                    transform: is3D
                      ? `translate3d(-50%, 0, ${zPx}px) rotateZ(${-yawDeg}deg) rotateX(${-tiltDeg}deg) scale(${pieceScale})`
                      : `translate(-50%, 0) scale(${pieceScale})`,
                    transformOrigin: 'bottom center',
                  }}
                >
                  {act.showLabel && m.label && (
                    <div
                      className={`mb-1.5 rounded-full border-2 border-white bg-gradient-to-r px-3 py-1 text-xs font-black whitespace-nowrap text-white shadow-xl ${style.badgeBg}`}
                    >
                      {m.label}
                    </div>
                  )}
                  {(() => {
                    const teamMeta =
                      teamMode === 'fixed_2v2' && act.player.teamId
                        ? TEAM_META[act.player.teamId]
                        : null;
                    const bossRole =
                      teamMode === 'boss_hunt' ? act.player.factionRole : undefined;
                    const bossAllianceMeta =
                      bossRole === 'alliance' ? getBossAllianceTeamMeta(act.player.teamId) : null;
                    const roleColor = teamMeta
                      ? teamMeta.color
                      : bossRole === 'boss'
                        ? BOSS_FACTION_META.color
                        : bossAllianceMeta
                          ? bossAllianceMeta.color
                          : null;
                    const borderCol = roleColor ?? act.player.color;
                    return (
                      <>
                        <div
                          style={{
                            borderColor: borderCol,
                            ...(roleColor
                              ? { boxShadow: `0 0 0 2px #ffffff, 0 0 0 4.5px ${roleColor}` }
                              : {}),
                          }}
                          className={`relative flex h-10 w-10 items-center justify-center border-[3px] shadow-2xl ring-4 ring-white/80 ${
                            act.player.isAI ? 'rounded-xl bg-slate-200' : 'rounded-full bg-white'
                          }`}
                        >
                          <PlayerAvatar
                            avatarEmoji={act.player.avatarEmoji}
                            avatarImage={act.player.avatarImage}
                            alt={act.player.name}
                            className={act.player.isAI ? 'h-full w-full rounded-[9px]' : 'h-full w-full'}
                            emojiClassName="text-xl"
                          />
                          {!act.player.isAI && (
                            <span
                              className="absolute -top-2 -left-2 flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-black text-white shadow ring-1 ring-white/80"
                              style={{
                                backgroundColor: act.player.color,
                              }}
                            >
                              {act.player.id === mySlotId ? '我' : '人'}
                            </span>
                          )}
                        </div>
                        {teamMeta && (
                          <span
                            className="relative z-10 -mt-1.5 inline-flex items-center justify-center rounded-full border-[1.5px] border-white px-1.5 py-[1px] text-[8.5px] leading-none font-black whitespace-nowrap shadow-md"
                            style={{
                              backgroundColor: teamMeta.color,
                              color: teamMeta.solidTextColor,
                            }}
                          >
                            {teamMeta.shortName}
                          </span>
                        )}
                        {!teamMeta && bossRole && (
                          <span
                            className="relative z-10 -mt-1.5 inline-flex items-center justify-center rounded-full border-[1.5px] border-white px-1.5 py-[1px] text-[8.5px] leading-none font-black whitespace-nowrap shadow-md"
                            style={{
                              backgroundColor:
                                bossRole === 'boss'
                                  ? BOSS_FACTION_META.color
                                  : (bossAllianceMeta?.color ?? '#2563EB'),
                              color:
                                bossRole === 'boss'
                                  ? BOSS_FACTION_META.solidTextColor
                                  : (bossAllianceMeta?.solidTextColor ?? '#FFFFFF'),
                            }}
                          >
                            {bossRole === 'boss' ? '👑魔王' : '🛡️勇者'}
                          </span>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          );
        });
      })}
    </div>
  );
}
