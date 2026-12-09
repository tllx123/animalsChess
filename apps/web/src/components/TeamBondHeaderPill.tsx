import { useEffect, useRef, useState } from 'react';
import { TEAM_BOND_MAX_ENERGY, TEAM_META, type TeamId } from '@animal-monopoly/shared';
import { Clock, Flame, Zap } from 'lucide-react';

interface TeamBondHeaderPillProps {
  teamId: TeamId;
  energy: number;
  cooldownUntilRound: number;
  currentRound: number;
  canCastNow: boolean;
  disabled?: boolean;
  onClick: () => void;
}

/**
 * 顶部控制栏己方队伍羁绊能量胶囊：
 * - 与「第X轮」「设置」保持一致的暖琥珀圆角胶囊语言，采用整格液态充能填充背景
 * - 同队伍数值变化时触发闪动脉冲、高光扫光、平滑滚动百分比与 +X% 增量角标
 */
export function TeamBondHeaderPill({
  teamId,
  energy,
  cooldownUntilRound,
  currentRound,
  canCastNow,
  disabled,
  onClick,
}: TeamBondHeaderPillProps) {
  const [displayEnergy, setDisplayEnergy] = useState<number>(energy);
  const [flashState, setFlashState] = useState<{ delta: number; key: number } | null>(null);

  const prevTeamIdRef = useRef<TeamId>(teamId);
  const prevEnergyRef = useRef<number>(energy);
  const displayEnergyRef = useRef<number>(energy);
  const rafRef = useRef<number | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flashKeyRef = useRef<number>(1);

  displayEnergyRef.current = displayEnergy;

  useEffect(() => {
    if (prevTeamIdRef.current !== teamId) {
      prevTeamIdRef.current = teamId;
      prevEnergyRef.current = energy;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      setDisplayEnergy(energy);
      setFlashState(null);
      return;
    }

    const prevTarget = prevEnergyRef.current;
    if (prevTarget === energy) return;

    const delta = energy - prevTarget;
    prevEnergyRef.current = energy;

    const startVal = displayEnergyRef.current;
    const endVal = energy;
    const durationMs = 560;
    const startTime = performance.now();

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = Math.round(startVal + (endVal - startVal) * eased);
      setDisplayEnergy(nextVal);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        setDisplayEnergy(endVal);
      }
    };
    rafRef.current = requestAnimationFrame(step);

    flashKeyRef.current += 1;
    setFlashState({ delta, key: flashKeyRef.current });
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => {
      setFlashState(null);
      flashTimerRef.current = null;
    }, 1750);
  }, [teamId, energy]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  const teamMeta = TEAM_META[teamId];
  const inCooldown = currentRound < cooldownUntilRound;
  const clampedPct = Math.max(0, Math.min(100, displayEnergy));
  const isFull = energy >= TEAM_BOND_MAX_ENERGY;
  const isFlashing = flashState !== null;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      title={
        canCastNow
          ? `${teamMeta.name}羁绊能量已满 100%！点击立即释放合体技`
          : inCooldown
            ? `${teamMeta.name}合体技冷却中（第 ${cooldownUntilRound} 轮恢复），点击查看详情`
            : `${teamMeta.name}羁绊能量 ${energy}% / ${TEAM_BOND_MAX_ENERGY}%（点击查看详情与充能途径）`
      }
      className={`relative inline-flex shrink-0 items-center gap-1 overflow-hidden rounded-lg px-2 py-0.5 text-[11px] font-black whitespace-nowrap transition active:scale-95 disabled:opacity-60 sm:px-2.5 sm:text-xs ${
        canCastNow
          ? 'animate-pulse bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white shadow-sm ring-1 ring-amber-300'
          : inCooldown
            ? 'bg-amber-50/90 text-amber-800/80 ring-1 ring-amber-200/90 hover:bg-amber-100/70'
            : isFlashing
              ? 'animate-bond-pill-flash bg-amber-50 text-amber-950 ring-1 ring-amber-400'
              : 'bg-amber-50/95 text-amber-900 ring-1 ring-amber-300/85 hover:bg-amber-100/80'
      }`}
    >
      {/* 整格背景充能液位条（暖琥珀渐变填充，与页面奶油底无缝融合） */}
      {!canCastNow && clampedPct > 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-amber-200/80 via-amber-300/70 to-orange-300/75"
          style={{ width: `${clampedPct}%` }}
        />
      )}

      {/* 充能变化高光扫光 */}
      {isFlashing && !canCastNow && (
        <span
          key={`shine_${flashState.key}`}
          className="animate-bond-pill-shine pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-transparent via-white/80 to-transparent"
        />
      )}

      {/* 己方队色小圆点标识（精致对齐，替代突兀大 Emoji） */}
      <span
        aria-hidden="true"
        className="relative z-10 h-2 w-2 shrink-0 rounded-full ring-1 ring-black/15"
        style={{ backgroundColor: teamMeta.color }}
      />

      {/* 图标 + 凝练文案 */}
      <span className="relative z-10 inline-flex items-center gap-0.5 leading-tight">
        {canCastNow ? (
          <Flame className="h-3 w-3 shrink-0 text-yellow-200" />
        ) : inCooldown ? (
          <Clock className="h-3 w-3 shrink-0 text-amber-700/75" />
        ) : (
          <Zap
            className={`h-3 w-3 shrink-0 ${
              isFull ? 'fill-orange-500 text-orange-600' : 'fill-amber-500 text-amber-600'
            }`}
          />
        )}
        <span className="tabular-nums">
          {canCastNow
            ? '合体技'
            : inCooldown
              ? `冷却 ${clampedPct}%`
              : `羁绊 ${clampedPct}%`}
        </span>
      </span>

      {/* 充能增量跳动小徽章 */}
      {flashState && flashState.delta > 0 && (
        <span
          key={`delta_${flashState.key}`}
          className="relative z-10 rounded bg-gradient-to-r from-amber-500 to-orange-500 px-1 py-0 text-[9.5px] leading-tight font-black text-white shadow-2xs tabular-nums"
        >
          +{flashState.delta}%
        </span>
      )}
    </button>
  );
}
