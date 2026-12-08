import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  TEAM_META,
  getAnimalDef,
  type PlayerState,
  type PublicBroadcast,
  type TeamBondUltimateMember,
  type TeamBondUltimateSummary,
  type TeamId,
} from '@animal-monopoly/shared';
import { Coins, Crosshair, Flame, Shield, ShieldCheck, Sparkles, Swords, Zap } from 'lucide-react';
import { AnimalAvatar } from './AnimalAvatar';
import { PlayerAvatar } from './PlayerAvatar';
import { HighlightSelfText, PlayerNameTag } from '../utils/playerView';

interface TeamBondUltimateStageProps {
  broadcast: PublicBroadcast;
  ultimate: TeamBondUltimateSummary;
  players: PlayerState[];
  mySlotId?: string | null;
}

/** 领地分红数字从 0 飙升至目标金额的动画 Hook */
function useDividendCounter(target: number, durationMs = 1050) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    setValue(0);
    if (target <= 0) return;

    let rafId = 0;
    const startDelay = 160;
    const startTs = performance.now() + startDelay;

    const tick = (now: number) => {
      if (now < startTs) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const progress = Math.min(1, (now - startTs) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return value;
}

/** 队伍专属徽章，严格保证黄队实心底色搭配深色文字 */
function TeamPillBadge({ teamId, prefix }: { teamId: TeamId; prefix?: string }) {
  const meta = TEAM_META[teamId];
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border-2 border-white/80 px-2.5 py-0.5 text-[11px] font-black shadow-md sm:px-3 sm:text-xs"
      style={{
        backgroundColor: meta.color,
        color: meta.id === 'yellow' ? '#422006' : '#FFFFFF',
      }}
    >
      <span>{meta.emoji}</span>
      <span>
        {prefix ? `${prefix} ` : ''}
        {meta.name}
      </span>
    </span>
  );
}

const ASSAULT_SPEED_LINES = [
  { top: '8%', delay: '0s', width: '34vw', height: '2px', color: 'rgba(253,224,71,0.75)' },
  { top: '16%', delay: '0.18s', width: '48vw', height: '3px', color: 'rgba(251,113,133,0.8)' },
  { top: '24%', delay: '0.35s', width: '28vw', height: '2px', color: 'rgba(255,255,255,0.7)' },
  { top: '34%', delay: '0.09s', width: '44vw', height: '2.5px', color: 'rgba(251,146,60,0.8)' },
  { top: '44%', delay: '0.26s', width: '52vw', height: '3px', color: 'rgba(254,240,138,0.85)' },
  { top: '55%', delay: '0.14s', width: '38vw', height: '2px', color: 'rgba(244,63,94,0.8)' },
  { top: '65%', delay: '0.41s', width: '46vw', height: '3px', color: 'rgba(251,191,36,0.75)' },
  { top: '76%', delay: '0.22s', width: '36vw', height: '2px', color: 'rgba(255,255,255,0.68)' },
  { top: '86%', delay: '0.05s', width: '42vw', height: '2.5px', color: 'rgba(251,113,133,0.75)' },
] as const;

const ASSAULT_EMBERS = [
  { left: '10%', top: '75%', ex: '110px', ey: '-190px', size: 8, delay: '0.1s' },
  { left: '18%', top: '82%', ex: '140px', ey: '-220px', size: 6, delay: '0.35s' },
  { left: '26%', top: '72%', ex: '85px', ey: '-170px', size: 9, delay: '0.2s' },
  { left: '38%', top: '85%', ex: '-70px', ey: '-210px', size: 7, delay: '0.45s' },
  { left: '48%', top: '78%', ex: '95px', ey: '-230px', size: 10, delay: '0.05s' },
  { left: '58%', top: '84%', ex: '-115px', ey: '-195px', size: 6, delay: '0.3s' },
  { left: '68%', top: '74%', ex: '-90px', ey: '-215px', size: 9, delay: '0.18s' },
  { left: '78%', top: '80%', ex: '-130px', ey: '-185px', size: 7, delay: '0.42s' },
  { left: '88%', top: '72%', ex: '-120px', ey: '-205px', size: 8, delay: '0.12s' },
  { left: '15%', top: '42%', ex: '150px', ey: '-120px', size: 6, delay: '0.52s' },
  { left: '84%', top: '44%', ex: '-150px', ey: '-130px', size: 6, delay: '0.55s' },
  { left: '52%', top: '52%', ex: '110px', ey: '-160px', size: 8, delay: '0.48s' },
] as const;

/** 🔥 1. 联合突袭：烈焰雷霆 · 裂空双斩 Cut-in 全屏舞台 */
function AssaultUltimateStage({
  broadcast,
  ultimate,
  players,
  mySlotId,
}: {
  broadcast: PublicBroadcast;
  ultimate: TeamBondUltimateSummary;
  players: PlayerState[];
  mySlotId?: string | null;
}) {
  const casterTeamMeta = TEAM_META[ultimate.teamId];
  const targetTeamId = ultimate.targetTeamId;
  const targetTeamMeta = targetTeamId ? TEAM_META[targetTeamId] : null;
  const leftMember: TeamBondUltimateMember | undefined = ultimate.members[0];
  const rightMember: TeamBondUltimateMember | undefined = ultimate.members[1];
  const leftAnimal = leftMember?.animalId ? getAnimalDef(leftMember.animalId) : null;
  const rightAnimal = rightMember?.animalId ? getAnimalDef(rightMember.animalId) : null;
  const targetMembers = ultimate.targetMembers ?? [];

  return (
    <div className="animate-ult-assault-shake relative flex h-full w-full flex-col items-center justify-between overflow-hidden bg-gradient-to-br from-[#23040a] via-[#120309] to-[#2c0b04] px-3 py-6 text-white sm:px-8 sm:py-8">
      {/* 全屏熔岩高热放射暗角与闪电暗幕 */}
      <div
        className="pointer-events-none absolute inset-0 opacity-85"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(249,115,22,0.34) 0%, rgba(225,29,72,0.28) 38%, rgba(15,4,8,0.92) 78%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          boxShadow: 'inset 0 0 120px rgba(244,63,94,0.85)',
        }}
      />

      {/* 高速动漫斜向速度线流 */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden -rotate-6">
        {ASSAULT_SPEED_LINES.map((line, i) => (
          <div
            key={i}
            className="animate-ult-speed-line absolute right-[-40vw] rounded-full blur-[0.5px]"
            style={{
              top: line.top,
              width: line.width,
              height: line.height,
              background: `linear-gradient(90deg, transparent 0%, ${line.color} 50%, transparent 100%)`,
              animationDelay: line.delay,
            }}
          />
        ))}
      </div>

      {/* 满屏斜飞炽焰火星 */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {ASSAULT_EMBERS.map((em, i) => (
          <span
            key={i}
            className="animate-ult-ember-fly absolute rounded-full bg-gradient-to-tr from-rose-500 via-amber-400 to-yellow-200 shadow-[0_0_12px_rgba(251,191,36,0.95)]"
            style={{
              left: em.left,
              top: em.top,
              width: `${em.size}px`,
              height: `${em.size}px`,
              animationDelay: em.delay,
              ['--ex' as string]: em.ex,
              ['--ey' as string]: em.ey,
            }}
          />
        ))}
      </div>

      {/* 横贯整个屏幕的对角线雷火刀光 SVG */}
      <svg
        viewBox="0 0 1200 700"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      >
        <defs>
          <linearGradient id="ultSlashMain" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FB7185" stopOpacity="0" />
            <stop offset="28%" stopColor="#FDE047" stopOpacity="1" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="72%" stopColor="#FB923C" stopOpacity="1" />
            <stop offset="100%" stopColor="#E11D48" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ultSlashCross" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F97316" stopOpacity="0" />
            <stop offset="45%" stopColor="#FEF08A" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="100%" stopColor="#F43F5E" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M -60 660 Q 560 360 1260 40"
          fill="none"
          stroke="url(#ultSlashMain)"
          strokeWidth="16"
          strokeLinecap="round"
          className="animate-ult-slash-diagonal drop-shadow-[0_0_24px_rgba(253,224,71,0.95)]"
        />
        <path
          d="M -40 120 Q 620 340 1240 580"
          fill="none"
          stroke="url(#ultSlashCross)"
          strokeWidth="10"
          strokeLinecap="round"
          className="animate-ult-slash-diagonal drop-shadow-[0_0_20px_rgba(251,113,133,0.95)]"
          style={{ animationDelay: '0.09s' }}
        />
      </svg>

      {/* 0.45s 瞬时全屏闪白爆破 */}
      <div className="animate-ult-flash-white pointer-events-none absolute inset-0 z-30 bg-white" />

      {/* 顶部合体技战报徽章 */}
      <div className="relative z-20 flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/70 bg-gradient-to-r from-rose-600 via-orange-600 to-amber-600 px-3.5 py-1 text-xs font-black tracking-wider text-white shadow-[0_0_22px_rgba(244,63,94,0.7)]">
          <Flame className="h-3.5 w-3.5 text-yellow-200" />
          羁绊合体技 · 100% 爆发
        </span>
        <TeamPillBadge teamId={ultimate.teamId} />
      </div>

      {/* 中上部：漫画双斜切 Cut-in 分镜条 + 中央烈焰必杀大字 */}
      <div className="relative z-20 my-auto flex w-full max-w-5xl flex-col items-center gap-4 sm:gap-6">
        {/* 双斜切平行四边形立绘冲击条 */}
        <div className="grid w-full grid-cols-1 items-center gap-3 sm:grid-cols-2 sm:gap-5">
          {/* 左侧主施法者 Cut-in */}
          {leftMember && (
            <div
              className="animate-ult-cutin-left relative flex items-center justify-between overflow-hidden rounded-2xl border-2 border-amber-300/80 bg-gradient-to-r from-rose-950/95 via-red-900/90 to-orange-950/90 px-4 py-3 shadow-[0_18px_45px_rgba(225,29,72,0.55)]"
              style={{
                clipPath: 'polygon(0% 0%, 96% 0%, 100% 100%, 4% 100%)',
                borderColor: casterTeamMeta.color,
              }}
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 bg-slate-950 shadow-lg sm:h-16 sm:w-16"
                  style={{ borderColor: casterTeamMeta.color }}
                >
                  <PlayerAvatar
                    avatarEmoji={leftMember.avatarEmoji}
                    avatarImage={leftMember.avatarImage}
                    alt={leftMember.name}
                    className="h-full w-full"
                    emojiClassName="text-3xl"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-black tracking-widest text-amber-300 uppercase">
                    主攻先锋 · STRIKER
                  </div>
                  <PlayerNameTag
                    playerId={leftMember.playerId}
                    playerName={leftMember.name}
                    mySlotId={mySlotId}
                    variant="dark"
                    className="block truncate text-base font-black text-white sm:text-lg"
                  />
                  {leftAnimal && (
                    <div className="mt-0.5 text-[11px] font-bold text-rose-200">
                      骑乘 {leftAnimal.name} · 攻 {leftAnimal.attack}
                    </div>
                  )}
                </div>
              </div>
              {leftMember.animalId && (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-amber-300/40 bg-black/35 sm:h-20 sm:w-20">
                  <AnimalAvatar
                    animalId={leftMember.animalId}
                    className="h-14 w-14 sm:h-16 sm:w-16"
                    emojiClassName="text-4xl"
                  />
                </div>
              )}
            </div>
          )}

          {/* 右侧队友 Cut-in（若独狼残阵则展示坐骑觉醒特写） */}
          {rightMember ? (
            <div
              className="animate-ult-cutin-right relative flex flex-row-reverse items-center justify-between overflow-hidden rounded-2xl border-2 border-amber-300/80 bg-gradient-to-l from-rose-950/95 via-orange-900/90 to-red-950/90 px-4 py-3 text-right shadow-[0_18px_45px_rgba(249,115,22,0.5)]"
              style={{
                clipPath: 'polygon(4% 0%, 100% 0%, 96% 100%, 0% 100%)',
                borderColor: casterTeamMeta.color,
              }}
            >
              <div className="flex min-w-0 flex-row-reverse items-center gap-3">
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 bg-slate-950 shadow-lg sm:h-16 sm:w-16"
                  style={{ borderColor: casterTeamMeta.color }}
                >
                  <PlayerAvatar
                    avatarEmoji={rightMember.avatarEmoji}
                    avatarImage={rightMember.avatarImage}
                    alt={rightMember.name}
                    className="h-full w-full"
                    emojiClassName="text-3xl"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-black tracking-widest text-amber-300 uppercase">
                    合击协防 · PARTNER
                  </div>
                  <PlayerNameTag
                    playerId={rightMember.playerId}
                    playerName={rightMember.name}
                    mySlotId={mySlotId}
                    variant="dark"
                    className="block truncate text-base font-black text-white sm:text-lg"
                  />
                  {rightAnimal && (
                    <div className="mt-0.5 text-[11px] font-bold text-amber-200">
                      骑乘 {rightAnimal.name} · 攻 {rightAnimal.attack}
                    </div>
                  )}
                </div>
              </div>
              {rightMember.animalId && (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-amber-300/40 bg-black/35 sm:h-20 sm:w-20">
                  <AnimalAvatar
                    animalId={rightMember.animalId}
                    className="h-14 w-14 sm:h-16 sm:w-16"
                    emojiClassName="text-4xl"
                  />
                </div>
              )}
            </div>
          ) : (
            <div
              className="animate-ult-cutin-right relative flex items-center justify-center gap-3 overflow-hidden rounded-2xl border-2 border-amber-400/70 bg-gradient-to-l from-amber-950/90 via-rose-950/90 to-slate-950/90 px-4 py-4 shadow-[0_18px_45px_rgba(249,115,22,0.45)]"
              style={{ clipPath: 'polygon(4% 0%, 100% 0%, 96% 100%, 0% 100%)' }}
            >
              <Zap className="h-7 w-7 text-amber-300" />
              <div className="text-left">
                <div className="text-xs font-black text-amber-200">孤狼破阵 · 1v1 强袭姿态</div>
                <div className="text-[11px] font-bold text-rose-200/90">
                  全力灌注！主将单骑斩阵 +{ultimate.assaultBonus ?? 120} 战力
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 中央震撼大字：联合突袭 */}
        <div className="flex flex-col items-center text-center">
          <div className="animate-ult-title-slam relative inline-flex flex-col items-center">
            <div className="text-[11px] font-black tracking-[0.42em] text-amber-300/95 uppercase sm:text-xs">
              UNITED ASSAULT · 炽焰雷霆强袭
            </div>
            <h2 className="mt-1 bg-gradient-to-b from-white via-amber-200 to-rose-500 bg-clip-text text-5xl font-black tracking-tight text-transparent drop-shadow-[0_8px_28px_rgba(244,63,94,0.85)] sm:text-7xl">
              联合突袭
            </h2>
          </div>

          <div className="animate-ult-subtitle-fade mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-amber-300 bg-gradient-to-r from-rose-600 via-orange-500 to-amber-500 px-4 py-1 text-sm font-black text-white shadow-[0_0_25px_rgba(251,146,60,0.8)] sm:text-base">
              <Swords className="h-4 w-4" />
              {ultimate.assaultFormat ?? '2v2'} 全队 +{ultimate.assaultBonus ?? 200} 战力！
            </span>
          </div>
        </div>
      </div>

      {/* 底部：红星锁敌条 */}
      <div className="animate-ult-subtitle-fade relative z-20 flex w-full max-w-2xl flex-col items-center gap-2">
        {targetTeamId && targetTeamMeta && (
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-rose-400/50 bg-black/55 px-4 py-2.5 backdrop-blur-md">
            <div className="flex items-center gap-1.5 text-xs font-black text-rose-200">
              <Crosshair className="animate-ult-lock-reticle h-4 w-4 text-rose-400" />
              <span>锁定敌阵</span>
              <TeamPillBadge teamId={targetTeamId} />
            </div>
            <div className="flex items-center gap-2.5">
              {targetMembers.map((tm) => (
                <div key={tm.playerId} className="flex items-center gap-1.5">
                  <div className="relative flex h-9 w-9 items-center justify-center">
                    <span className="animate-ult-lock-reticle pointer-events-none absolute -inset-1 rounded-full border-2 border-dashed border-rose-400/90" />
                    <div
                      className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-900"
                      style={{ borderColor: targetTeamMeta.color }}
                    >
                      <PlayerAvatar
                        avatarEmoji={tm.avatarEmoji}
                        avatarImage={tm.avatarImage}
                        alt={tm.name}
                        className="h-full w-full"
                        emojiClassName="text-base"
                      />
                    </div>
                  </div>
                  <PlayerNameTag
                    playerId={tm.playerId}
                    playerName={tm.name}
                    mySlotId={mySlotId}
                    variant="dark"
                    className="max-w-[76px] truncate text-xs font-black text-white"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
        <p className="text-center text-xs font-bold text-rose-100/85">
          <HighlightSelfText text={broadcast.detail} players={players} mySlotId={mySlotId} dark />
        </p>
      </div>
    </div>
  );
}

const AEGIS_PRISMS = [
  { left: '12%', top: '76%', px: '-24px', size: 12, delay: '0s' },
  { left: '22%', top: '82%', px: '18px', size: 9, delay: '0.35s' },
  { left: '34%', top: '74%', px: '-14px', size: 11, delay: '0.18s' },
  { left: '46%', top: '84%', px: '28px', size: 10, delay: '0.5s' },
  { left: '58%', top: '78%', px: '-20px', size: 13, delay: '0.12s' },
  { left: '70%', top: '80%', px: '22px', size: 9, delay: '0.42s' },
  { left: '82%', top: '72%', px: '-26px', size: 11, delay: '0.25s' },
  { left: '88%', top: '64%', px: '-18px', size: 8, delay: '0.6s' },
  { left: '8%', top: '62%', px: '20px', size: 10, delay: '0.48s' },
] as const;

/** 🛡️ 2. 绝对防线：星穹六边形 · 苍穹结界全屏展开舞台 */
function AegisUltimateStage({
  broadcast,
  ultimate,
  players,
  mySlotId,
}: {
  broadcast: PublicBroadcast;
  ultimate: TeamBondUltimateSummary;
  players: PlayerState[];
  mySlotId?: string | null;
}) {
  const casterTeamMeta = TEAM_META[ultimate.teamId];
  const m1 = ultimate.members[0];
  const m2 = ultimate.members[1];

  return (
    <div className="animate-ult-backdrop-in relative flex h-full w-full flex-col items-center justify-between overflow-hidden bg-gradient-to-b from-[#03132b] via-[#042341] to-[#021226] px-3 py-6 text-white sm:px-8 sm:py-8">
      {/* 全屏极光青蓝结界放射光晕 */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(56,189,248,0.34) 0%, rgba(34,211,238,0.16) 42%, rgba(2,18,38,0.92) 82%)',
        }}
      />
      {/* 屏幕四边能量力场内发光边框 */}
      <div
        className="pointer-events-none absolute inset-2 rounded-3xl border-2 border-cyan-300/45 sm:inset-4"
        style={{
          boxShadow: 'inset 0 0 60px rgba(56,189,248,0.38), 0 0 36px rgba(34,211,238,0.32)',
        }}
      />

      {/* 覆盖全屏的 SVG 六边形蜂巢护盾网格 */}
      <svg
        className="animate-ult-hex-wave pointer-events-none absolute inset-0 h-full w-full opacity-45"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="aegisHexGrid"
            width="64"
            height="56"
            patternUnits="userSpaceOnUse"
            patternTransform="scale(1.15)"
          >
            <path
              d="M16 0 L48 0 L64 28 L48 56 L16 56 L0 28 Z"
              fill="none"
              stroke="rgba(103,232,249,0.34)"
              strokeWidth="1.2"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#aegisHexGrid)" />
      </svg>

      {/* 自上而下全屏护盾扫描光幕 */}
      <div
        className="animate-ult-shield-scan pointer-events-none absolute inset-x-0 h-32 opacity-40"
        style={{
          background:
            'linear-gradient(180deg, transparent 0%, rgba(103,232,249,0.42) 50%, transparent 100%)',
        }}
      />

      {/* 三重全屏冰蓝力场冲击波 */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        {[0, 0.5, 1.0].map((delay, idx) => (
          <div
            key={idx}
            className="animate-ult-dome-shockwave absolute h-64 w-64 rounded-full border-2 border-cyan-300/80 shadow-[0_0_32px_rgba(34,211,238,0.65)]"
            style={{ animationDelay: `${delay}s` }}
          />
        ))}
      </div>

      {/* 极光浮游棱晶粒子 */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {AEGIS_PRISMS.map((pr, i) => (
          <span
            key={i}
            className="animate-ult-prism-float absolute rotate-45 border border-cyan-200/90 bg-cyan-300/60 shadow-[0_0_12px_rgba(103,232,249,0.9)]"
            style={{
              left: pr.left,
              top: pr.top,
              width: `${pr.size}px`,
              height: `${pr.size}px`,
              animationDelay: pr.delay,
              ['--px' as string]: pr.px,
            }}
          />
        ))}
      </div>

      {/* 顶部徽章 */}
      <div className="relative z-20 flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/75 bg-gradient-to-r from-sky-600 via-cyan-600 to-teal-600 px-3.5 py-1 text-xs font-black tracking-wider text-white shadow-[0_0_22px_rgba(34,211,238,0.65)]">
          <Shield className="h-3.5 w-3.5 text-cyan-100" />
          羁绊合体技 · 穹顶守护
        </span>
        <TeamPillBadge teamId={ultimate.teamId} />
      </div>

      {/* 舞台中心：3D 透视双层星轨法阵 + 巨型晶体圣盾 + 双人羁绊光桥 */}
      <div
        className="preserve-3d relative z-20 my-auto flex w-full max-w-4xl flex-col items-center"
        style={{ perspective: '1100px' }}
      >
        <div className="relative flex w-full items-center justify-center gap-3 sm:gap-8">
          {/* 3D 透视旋转星轨法阵底座 */}
          <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="animate-ult-rune-orbit h-64 w-64 rounded-full border-2 border-dashed border-cyan-300/55 shadow-[0_0_40px_rgba(34,211,238,0.4)] sm:h-80 sm:w-80" />
          </div>
          <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="animate-ult-rune-orbit-rev h-48 w-48 rounded-full border-2 border-sky-400/60 sm:h-60 sm:w-60" />
          </div>

          {/* 左侧队员 */}
          {m1 && (
            <div className="relative z-10 flex flex-col items-center">
              <div className="relative">
                <div className="absolute -inset-2 rounded-full border-2 border-cyan-300/75 bg-cyan-400/15 shadow-[0_0_24px_rgba(34,211,238,0.7)]" />
                <div
                  className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-[3px] bg-slate-950 shadow-xl sm:h-20 sm:w-20"
                  style={{ borderColor: casterTeamMeta.color }}
                >
                  <PlayerAvatar
                    avatarEmoji={m1.avatarEmoji}
                    avatarImage={m1.avatarImage}
                    alt={m1.name}
                    className="h-full w-full"
                    emojiClassName="text-3xl sm:text-4xl"
                  />
                </div>
              </div>
              <PlayerNameTag
                playerId={m1.playerId}
                playerName={m1.name}
                mySlotId={mySlotId}
                variant="dark"
                className="mt-2 max-w-[96px] truncate text-xs font-black text-cyan-100 sm:text-sm"
              />
            </div>
          )}

          {/* 中央双人青金光桥 + 3D 晶体巨盾 */}
          <div className="relative z-20 flex flex-col items-center">
            {m2 && (
              <div
                className="animate-ult-bond-link-flow pointer-events-none absolute top-1/2 left-1/2 -z-10 h-1.5 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-85 shadow-[0_0_16px_rgba(34,211,238,0.95)] sm:w-72"
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, rgba(34,211,238,0.2), #67E8F9, #FDE047, #67E8F9, rgba(34,211,238,0.2))',
                }}
              />
            )}
            <div className="animate-ult-shield-drop relative flex h-28 w-28 items-center justify-center sm:h-36 sm:w-36">
              <svg viewBox="0 0 120 132" className="h-full w-full drop-shadow-[0_0_28px_rgba(56,189,248,0.9)]">
                <defs>
                  <linearGradient id="aegisShieldOuter" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#E0F2FE" />
                    <stop offset="45%" stopColor="#38BDF8" />
                    <stop offset="100%" stopColor="#0284C7" />
                  </linearGradient>
                  <linearGradient id="aegisShieldInner" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#0C4A6E" stopOpacity="0.92" />
                    <stop offset="100%" stopColor="#082F49" stopOpacity="0.96" />
                  </linearGradient>
                </defs>
                <path
                  d="M60 6 L108 24 V64 C108 94 86 114 60 126 C34 114 12 94 12 64 V24 Z"
                  fill="url(#aegisShieldInner)"
                  stroke="url(#aegisShieldOuter)"
                  strokeWidth="5"
                />
                <path
                  d="M60 20 L94 33 V62 C94 85 78 100 60 110 C42 100 26 85 26 62 V33 Z"
                  fill="none"
                  stroke="#67E8F9"
                  strokeOpacity="0.7"
                  strokeWidth="2"
                />
                <path
                  d="M60 36 L67 55 L86 62 L67 69 L60 88 L53 69 L34 62 L53 55 Z"
                  fill="#E0F2FE"
                />
              </svg>
            </div>
          </div>

          {/* 右侧队友 */}
          {m2 && (
            <div className="relative z-10 flex flex-col items-center">
              <div className="relative">
                <div className="absolute -inset-2 rounded-full border-2 border-cyan-300/75 bg-cyan-400/15 shadow-[0_0_24px_rgba(34,211,238,0.7)]" />
                <div
                  className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-[3px] bg-slate-950 shadow-xl sm:h-20 sm:w-20"
                  style={{ borderColor: casterTeamMeta.color }}
                >
                  <PlayerAvatar
                    avatarEmoji={m2.avatarEmoji}
                    avatarImage={m2.avatarImage}
                    alt={m2.name}
                    className="h-full w-full"
                    emojiClassName="text-3xl sm:text-4xl"
                  />
                </div>
              </div>
              <PlayerNameTag
                playerId={m2.playerId}
                playerName={m2.name}
                mySlotId={mySlotId}
                variant="dark"
                className="mt-2 max-w-[96px] truncate text-xs font-black text-cyan-100 sm:text-sm"
              />
            </div>
          )}
        </div>

        {/* 晶莹冰蓝金属大字 */}
        <div className="animate-ult-title-slam mt-4 flex flex-col items-center text-center">
          <div className="text-[11px] font-black tracking-[0.42em] text-cyan-200/95 uppercase sm:text-xs">
            ABSOLUTE AEGIS · 星穹圣盾结界
          </div>
          <h2 className="mt-1 bg-gradient-to-b from-white via-cyan-200 to-sky-400 bg-clip-text text-5xl font-black tracking-tight text-transparent drop-shadow-[0_8px_28px_rgba(56,189,248,0.85)] sm:text-7xl">
            绝对防线
          </h2>
        </div>

        {/* 底部三枚晶盾特权铭牌 */}
        <div className="animate-ult-subtitle-fade mt-4 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-cyan-300/70 bg-cyan-950/75 px-3 py-1 text-xs font-black text-cyan-100 shadow-sm">
            <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" /> 0元免敌方过路费
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-sky-300/70 bg-sky-950/75 px-3 py-1 text-xs font-black text-sky-100 shadow-sm">
            🛡️ 免疫单点策略/奇遇狙击
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-teal-300/70 bg-teal-950/75 px-3 py-1 text-xs font-black text-teal-100 shadow-sm">
            ⚡ 免疫联合突袭 · {ultimate.aegisDurationLabel ?? '至下回合开始前'}
          </span>
        </div>
      </div>

      {/* 底部播报详情 */}
      <div className="animate-ult-subtitle-fade relative z-20 max-w-2xl rounded-2xl border border-cyan-300/35 bg-slate-950/60 px-4 py-2 text-center text-xs font-bold text-cyan-100 backdrop-blur-md">
        <HighlightSelfText text={broadcast.detail} players={players} mySlotId={mySlotId} dark />
      </div>
    </div>
  );
}

const DIVIDEND_RAIN_ITEMS = [
  { left: '5%', cx: '26px', delay: '0s', dur: '2.1s', icon: '🪙', size: 22 },
  { left: '11%', cx: '-18px', delay: '0.45s', dur: '2.4s', icon: '💎', size: 19 },
  { left: '17%', cx: '32px', delay: '0.2s', dur: '2.0s', icon: '🪙', size: 24 },
  { left: '23%', cx: '-24px', delay: '0.7s', dur: '2.3s', icon: '✦', size: 17 },
  { left: '29%', cx: '18px', delay: '0.12s', dur: '2.2s', icon: '🪙', size: 20 },
  { left: '35%', cx: '-30px', delay: '0.58s', dur: '2.5s', icon: '💎', size: 21 },
  { left: '42%', cx: '24px', delay: '0.32s', dur: '1.95s', icon: '🪙', size: 25 },
  { left: '49%', cx: '-16px', delay: '0.85s', dur: '2.15s', icon: '🪙', size: 22 },
  { left: '56%', cx: '28px', delay: '0.15s', dur: '2.35s', icon: '💎', size: 18 },
  { left: '63%', cx: '-22px', delay: '0.62s', dur: '2.05s', icon: '🪙', size: 24 },
  { left: '70%', cx: '20px', delay: '0.38s', dur: '2.25s', icon: '✦', size: 18 },
  { left: '77%', cx: '-28px', delay: '0.78s', dur: '2.1s', icon: '🪙', size: 21 },
  { left: '84%', cx: '16px', delay: '0.08s', dur: '2.45s', icon: '💎', size: 20 },
  { left: '91%', cx: '-20px', delay: '0.5s', dur: '2.0s', icon: '🪙', size: 23 },
  { left: '14%', cx: '12px', delay: '1.05s', dur: '2.1s', icon: '🪙', size: 19 },
  { left: '39%', cx: '-14px', delay: '1.2s', dur: '2.2s', icon: '✦', size: 16 },
  { left: '66%', cx: '22px', delay: '1.1s', dur: '2.0s', icon: '🪙', size: 22 },
  { left: '88%', cx: '-25px', delay: '0.95s', dur: '2.3s', icon: '🪙', size: 20 },
] as const;

const DIVIDEND_FOUNTAIN = [
  { left: '22%', fx: '-34px', delay: '0.1s', size: 8 },
  { left: '32%', fx: '-18px', delay: '0.35s', size: 10 },
  { left: '42%', fx: '-6px', delay: '0.05s', size: 9 },
  { left: '50%', fx: '8px', delay: '0.25s', size: 11 },
  { left: '58%', fx: '18px', delay: '0.45s', size: 8 },
  { left: '68%', fx: '32px', delay: '0.18s', size: 10 },
  { left: '78%', fx: '40px', delay: '0.52s', size: 7 },
] as const;

/** 💎 3. 领地分红：黄金盛世 · 漫天金雨财阀降临全屏舞台 */
function DividendUltimateStage({
  broadcast,
  ultimate,
  players,
  mySlotId,
}: {
  broadcast: PublicBroadcast;
  ultimate: TeamBondUltimateSummary;
  players: PlayerState[];
  mySlotId?: string | null;
}) {
  const casterTeamMeta = TEAM_META[ultimate.teamId];
  const totalAmount = ultimate.dividendTotal ?? 0;
  const animatedTotal = useDividendCounter(totalAmount, 1050);

  return (
    <div className="animate-ult-backdrop-in relative flex h-full w-full flex-col items-center justify-between overflow-hidden bg-gradient-to-br from-[#022118] via-[#06291c] to-[#261803] px-3 py-6 text-white sm:px-8 sm:py-8">
      {/* 帝王翡翠绿 + 流金放射光幕 */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(251,191,36,0.34) 0%, rgba(16,185,129,0.22) 45%, rgba(2,20,14,0.94) 84%)',
        }}
      />

      {/* 满屏缓慢旋转的 12 道帝王金圣光射线 */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-45">
        <div
          className="animate-ult-gold-rays h-[170vmax] w-[170vmax] shrink-0 rounded-full"
          style={{
            background:
              'repeating-conic-gradient(from 0deg, rgba(253,224,71,0.28) 0deg 10deg, transparent 10deg 30deg)',
          }}
        />
      </div>

      {/* 漫天金雨与翡翠钻石 3D 翻转飘落 */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {DIVIDEND_RAIN_ITEMS.map((item, i) => (
          <span
            key={i}
            className="animate-ult-coin-rain absolute -top-10 text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.9)]"
            style={{
              left: item.left,
              fontSize: `${item.size}px`,
              animationDelay: item.delay,
              animationDuration: item.dur,
              ['--cx' as string]: item.cx,
            }}
          >
            {item.icon}
          </span>
        ))}
      </div>

      {/* 底部向上喷涌的金色光柱粒子 */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 overflow-hidden">
        {DIVIDEND_FOUNTAIN.map((pt, i) => (
          <span
            key={i}
            className="animate-ult-gold-fountain absolute bottom-4 rounded-full bg-gradient-to-t from-amber-400 to-yellow-100 shadow-[0_0_14px_rgba(253,224,71,0.95)]"
            style={{
              left: pt.left,
              width: `${pt.size}px`,
              height: `${pt.size}px`,
              animationDelay: pt.delay,
              ['--fx' as string]: pt.fx,
            }}
          />
        ))}
      </div>

      {/* 顶部徽章 */}
      <div className="relative z-20 flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-500 px-3.5 py-1 text-xs font-black tracking-wider text-white shadow-[0_0_24px_rgba(251,191,36,0.55)]">
          <Sparkles className="h-3.5 w-3.5 text-yellow-200" />
          羁绊合体技 · 财富盛典
        </span>
        <TeamPillBadge teamId={ultimate.teamId} />
      </div>

      {/* 中央财富爆发舞台 */}
      <div className="relative z-20 my-auto flex w-full max-w-4xl flex-col items-center gap-4">
        {/* 上方：双人凯旋头像 + 资产筹码 */}
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
          {ultimate.members.map((m) => (
            <div
              key={m.playerId}
              className="flex items-center gap-2 rounded-2xl border border-amber-300/60 bg-emerald-950/75 px-3 py-1.5 shadow-lg backdrop-blur-md"
            >
              <div
                className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-950"
                style={{ borderColor: casterTeamMeta.color }}
              >
                <PlayerAvatar
                  avatarEmoji={m.avatarEmoji}
                  avatarImage={m.avatarImage}
                  alt={m.name}
                  className="h-full w-full"
                  emojiClassName="text-xl"
                />
              </div>
              <div className="text-left">
                <PlayerNameTag
                  playerId={m.playerId}
                  playerName={m.name}
                  mySlotId={mySlotId}
                  variant="dark"
                  className="block max-w-[92px] truncate text-xs font-black text-amber-100"
                />
                {m.cashDelta !== undefined && (
                  <div className="text-[11px] font-black text-emerald-300">
                    +{m.cashDelta.toLocaleString()} 金
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* 资产组成筹码 */}
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-black">
          <span className="rounded-full border border-emerald-400/60 bg-emerald-950/80 px-3 py-1 text-emerald-200">
            🐾 {ultimate.dividendAnimalCount ?? 0} 只动物
          </span>
          <span className="rounded-full border border-amber-300/60 bg-amber-950/70 px-3 py-1 text-amber-200">
            🌿 {ultimate.dividendEcoSetCount ?? 0} 套生态
          </span>
          {ultimate.dividendCapped && (
            <span className="rounded-full border border-yellow-300/80 bg-yellow-500/20 px-2.5 py-1 text-yellow-200">
              👑 触发 1,200 封顶
            </span>
          )}
          {ultimate.dividendIsSoloAdjusted && (
            <span className="rounded-full border border-amber-300/70 bg-amber-500/20 px-2.5 py-1 text-amber-200">
              🐺 独狼 70% 折算
            </span>
          )}
        </div>

        {/* 视觉正中：巨型飙升金币数字卡片 */}
        <div className="animate-ult-counter-burst relative overflow-hidden rounded-[30px] border-2 border-amber-300/90 bg-gradient-to-b from-amber-500/25 via-emerald-950/80 to-amber-950/85 px-7 py-4 text-center shadow-[0_0_55px_rgba(251,191,36,0.55)] backdrop-blur-md sm:px-12 sm:py-6">
          <div
            className="animate-ult-shine-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(254,249,195,0.45) 50%, transparent 100%)',
            }}
          />
          <div className="relative z-10 flex items-center justify-center gap-2 text-xs font-black tracking-[0.35em] text-amber-200 uppercase">
            <Coins className="h-4 w-4 text-yellow-300" />
            TERRITORY DIVIDEND · 即时到账
          </div>
          <div className="relative z-10 mt-1 bg-gradient-to-b from-yellow-100 via-amber-300 to-yellow-500 bg-clip-text text-5xl font-black tracking-tight text-transparent drop-shadow-[0_6px_22px_rgba(251,191,36,0.75)] sm:text-7xl">
            +{animatedTotal.toLocaleString()} <span className="text-3xl sm:text-5xl">金</span>
          </div>
          <div className="relative z-10 mt-2 text-lg font-black tracking-wider text-emerald-200 sm:text-2xl">
            领地分红
          </div>
        </div>
      </div>

      {/* 底部：入账去向说明 */}
      <div className="animate-ult-subtitle-fade relative z-20 flex flex-col items-center gap-1.5">
        <div className="rounded-full border border-amber-300/60 bg-amber-950/80 px-4 py-1 text-xs font-black text-amber-200 shadow">
          {ultimate.dividendIsSharedWallet
            ? `🏦 联合金库模式：全额 +${totalAmount.toLocaleString()} 金币注入队库`
            : ultimate.members.length >= 2
              ? `💰 队内均分入账：${ultimate.members.map((m) => `${m.name} +${m.cashDelta ?? 0}`).join(' / ')}`
              : `💰 独狼即时到账 +${totalAmount.toLocaleString()} 金币`}
        </div>
        <p className="max-w-2xl text-center text-xs font-bold text-emerald-100/85">
          <HighlightSelfText text={broadcast.detail} players={players} mySlotId={mySlotId} dark />
        </p>
      </div>
    </div>
  );
}

/** 固定组队 2v2 合体技全屏必杀技演出容器（Portal 到 body，完整播完后由定时器自动收起） */
export function TeamBondUltimateStage({
  broadcast,
  ultimate,
  players,
  mySlotId = null,
}: TeamBondUltimateStageProps) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] select-none"
      aria-label="合体技全屏演出"
    >
      {ultimate.kind === 'assault' ? (
        <AssaultUltimateStage
          broadcast={broadcast}
          ultimate={ultimate}
          players={players}
          mySlotId={mySlotId}
        />
      ) : ultimate.kind === 'aegis' ? (
        <AegisUltimateStage
          broadcast={broadcast}
          ultimate={ultimate}
          players={players}
          mySlotId={mySlotId}
        />
      ) : (
        <DividendUltimateStage
          broadcast={broadcast}
          ultimate={ultimate}
          players={players}
          mySlotId={mySlotId}
        />
      )}
    </div>,
    document.body
  );
}
