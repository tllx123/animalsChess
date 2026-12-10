import { useEffect, useState } from 'react';
import {
  BOSS_FACTION_META,
  BOSS_HUNT_DICE_MULTIPLIER,
  TEAM_META,
  getAnimalDef,
  getBossAllianceTeamMeta,
  type CashRaidSummary,
  type ControlEffectKind,
  type ControlEffectSummary,
  type GameConfig,
  type GameState,
  type KillMountSummary,
  type LastStepResult,
  type MountSwitchSummary,
  type NullifySummary,
  type PowerUpSummary,
  type PublicBroadcast,
  type StealAnimalSummary,
  type TeamId,
} from '@animal-monopoly/shared';
import { ArrowLeftRight, ArrowRight, Coins, Crown, Flame, Lock, Shield, Skull, Snowflake, Sparkles, Swords, TrendingDown, Zap } from 'lucide-react';
import { AnimalAvatar } from './AnimalAvatar';
import { PlayerAvatar } from './PlayerAvatar';
import { HighlightSelfText, PlayerNameTag } from '../utils/playerView';
import { TeamBondUltimateStage } from './TeamBondUltimateStage';

interface PublicBroadcastOverlayProps {
  broadcast: PublicBroadcast | null;
  players: GameState['players'];
  mySlotId?: string | null;
  teamMode?: GameConfig['teamMode'];
}

/** 3D 暗色战斗舞台上的队伍专属配色主题 */
function getTeam3DTheme(teamId?: TeamId) {
  if (!teamId) return null;
  const meta = TEAM_META[teamId];
  switch (teamId) {
    case 'red':
      return {
        meta,
        borderColor: '#F87171',
        glowColor: 'rgba(239,68,68,0.48)',
        cardGradient:
          'linear-gradient(180deg, rgba(185,28,28,0.52) 0%, rgba(15,23,42,0.92) 55%, rgba(69,10,10,0.94) 100%)',
        loserGradient:
          'linear-gradient(180deg, rgba(127,29,29,0.52) 0%, rgba(24,24,27,0.94) 60%, rgba(9,9,11,0.96) 100%)',
        pillBg: '#DC2626',
        pillText: '#FFFFFF',
      };
    case 'blue':
      return {
        meta,
        borderColor: '#60A5FA',
        glowColor: 'rgba(59,130,246,0.48)',
        cardGradient:
          'linear-gradient(180deg, rgba(29,78,216,0.52) 0%, rgba(15,23,42,0.92) 55%, rgba(23,37,84,0.94) 100%)',
        loserGradient:
          'linear-gradient(180deg, rgba(30,58,138,0.52) 0%, rgba(24,24,27,0.94) 60%, rgba(9,9,11,0.96) 100%)',
        pillBg: '#2563EB',
        pillText: '#FFFFFF',
      };
    case 'yellow':
      return {
        meta,
        borderColor: '#FACC15',
        glowColor: 'rgba(234,179,8,0.48)',
        cardGradient:
          'linear-gradient(180deg, rgba(161,98,7,0.52) 0%, rgba(15,23,42,0.92) 55%, rgba(66,32,6,0.94) 100%)',
        loserGradient:
          'linear-gradient(180deg, rgba(113,63,18,0.52) 0%, rgba(24,24,27,0.94) 60%, rgba(9,9,11,0.96) 100%)',
        pillBg: '#EAB308',
        pillText: '#422006',
      };
    case 'green':
      return {
        meta,
        borderColor: '#34D399',
        glowColor: 'rgba(16,185,129,0.48)',
        cardGradient:
          'linear-gradient(180deg, rgba(4,120,87,0.52) 0%, rgba(15,23,42,0.92) 55%, rgba(2,44,34,0.94) 100%)',
        loserGradient:
          'linear-gradient(180deg, rgba(6,78,59,0.52) 0%, rgba(24,24,27,0.94) 60%, rgba(9,9,11,0.96) 100%)',
        pillBg: '#10B981',
        pillText: '#FFFFFF',
      };
    case 'purple':
      return {
        meta,
        borderColor: '#A78BFA',
        glowColor: 'rgba(139,92,246,0.48)',
        cardGradient:
          'linear-gradient(180deg, rgba(109,40,217,0.52) 0%, rgba(15,23,42,0.92) 55%, rgba(46,16,101,0.94) 100%)',
        loserGradient:
          'linear-gradient(180deg, rgba(76,29,149,0.52) 0%, rgba(24,24,27,0.94) 60%, rgba(9,9,11,0.96) 100%)',
        pillBg: '#8B5CF6',
        pillText: '#FFFFFF',
      };
    case 'orange':
      return {
        meta,
        borderColor: '#FB923C',
        glowColor: 'rgba(249,115,22,0.48)',
        cardGradient:
          'linear-gradient(180deg, rgba(194,65,12,0.52) 0%, rgba(15,23,42,0.92) 55%, rgba(67,20,7,0.94) 100%)',
        loserGradient:
          'linear-gradient(180deg, rgba(124,45,18,0.52) 0%, rgba(24,24,27,0.94) 60%, rgba(9,9,11,0.96) 100%)',
        pillBg: '#F97316',
        pillText: '#FFFFFF',
      };
    case 'cyan':
      return {
        meta,
        borderColor: '#22D3EE',
        glowColor: 'rgba(8,145,178,0.48)',
        cardGradient:
          'linear-gradient(180deg, rgba(14,116,144,0.52) 0%, rgba(15,23,42,0.92) 55%, rgba(8,51,68,0.94) 100%)',
        loserGradient:
          'linear-gradient(180deg, rgba(22,78,99,0.52) 0%, rgba(24,24,27,0.94) 60%, rgba(9,9,11,0.96) 100%)',
        pillBg: '#0891B2',
        pillText: '#FFFFFF',
      };
    case 'pink':
      return {
        meta,
        borderColor: '#F472B6',
        glowColor: 'rgba(236,72,153,0.48)',
        cardGradient:
          'linear-gradient(180deg, rgba(190,24,93,0.52) 0%, rgba(15,23,42,0.92) 55%, rgba(80,7,36,0.94) 100%)',
        loserGradient:
          'linear-gradient(180deg, rgba(131,24,67,0.52) 0%, rgba(24,24,27,0.94) 60%, rgba(9,9,11,0.96) 100%)',
        pillBg: '#EC4899',
        pillText: '#FFFFFF',
      };
  }
}

/** 数值从初始值顺滑飙升到目标值的动画 Hook（用于 3D 觉醒加攻数值滚屏） */
function useAnimatedCounter(from: number, to: number, durationMs = 950) {
  const [value, setValue] = useState(from);

  useEffect(() => {
    setValue(from);
    if (from === to) return;

    let rafId = 0;
    const startDelay = 220;
    const startTs = performance.now() + startDelay;

    const tick = (now: number) => {
      if (now < startTs) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const progress = Math.min(1, (now - startTs) / durationMs);
      // 先快后缓的指数缓动，让末位数字跳动更有力量感
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(from + (to - from) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [from, to, durationMs]);

  return value;
}

const SHATTER_SHARDS = [
  { top: '14%', left: '14%', size: 18, tx: '-74px', ty: '-62px', rot: '-185deg', clip: 'polygon(12% 0%, 100% 24%, 48% 100%, 0% 68%)', delay: '0.73s' },
  { top: '10%', left: '72%', size: 17, tx: '68px', ty: '-66px', rot: '165deg', clip: 'polygon(0% 18%, 88% 0%, 100% 82%, 22% 100%)', delay: '0.74s' },
  { top: '42%', left: '8%', size: 22, tx: '-88px', ty: '-18px', rot: '-220deg', clip: 'polygon(0% 0%, 92% 30%, 62% 100%, 8% 76%)', delay: '0.74s' },
  { top: '38%', left: '82%', size: 20, tx: '84px', ty: '16px', rot: '205deg', clip: 'polygon(20% 0%, 100% 40%, 72% 100%, 0% 60%)', delay: '0.75s' },
  { top: '68%', left: '18%', size: 16, tx: '-58px', ty: '54px', rot: '-145deg', clip: 'polygon(10% 10%, 100% 0%, 70% 100%, 0% 72%)', delay: '0.76s' },
  { top: '72%', left: '68%', size: 18, tx: '64px', ty: '58px', rot: '190deg', clip: 'polygon(0% 28%, 85% 0%, 100% 90%, 28% 100%)', delay: '0.76s' },
  { top: '30%', left: '46%', size: 15, tx: '10px', ty: '-82px', rot: '250deg', clip: 'polygon(50% 0%, 100% 65%, 25% 100%, 0% 45%)', delay: '0.73s' },
  { top: '52%', left: '50%', size: 14, tx: '-16px', ty: '82px', rot: '-210deg', clip: 'polygon(0% 30%, 80% 0%, 100% 80%, 25% 100%)', delay: '0.75s' },
  { top: '24%', left: '28%', size: 11, tx: '-48px', ty: '-74px', rot: '-260deg', clip: 'polygon(50% 0%, 100% 50%, 30% 100%, 0% 35%)', delay: '0.75s' },
  { top: '26%', left: '64%', size: 12, tx: '54px', ty: '-70px', rot: '240deg', clip: 'polygon(15% 0%, 100% 35%, 65% 100%, 0% 70%)', delay: '0.77s' },
  { top: '58%', left: '34%', size: 12, tx: '-76px', ty: '36px', rot: '180deg', clip: 'polygon(0% 15%, 95% 25%, 55% 100%, 10% 75%)', delay: '0.77s' },
  { top: '56%', left: '60%', size: 11, tx: '76px', ty: '40px', rot: '-195deg', clip: 'polygon(25% 0%, 100% 55%, 50% 100%, 0% 50%)', delay: '0.78s' },
  { top: '8%', left: '48%', size: 10, tx: '-6px', ty: '-92px', rot: '310deg', clip: 'polygon(50% 0%, 100% 100%, 0% 85%)', delay: '0.74s' },
  { top: '82%', left: '44%', size: 13, tx: '18px', ty: '78px', rot: '-280deg', clip: 'polygon(20% 0%, 100% 25%, 70% 100%, 0% 60%)', delay: '0.76s' },
] as const;

/** 将败方整张卡片以爆心 (52%, 48%) 放射锯齿剖分为 8 块无缝大块碎片 */
const CARD_SHATTER_PIECES = [
  {
    clip: 'polygon(0% 0%, 48% 0%, 54% 22%, 52% 48%, 28% 26%)',
    px: '-54px',
    py: '-48px',
    pz: '34px',
    rx: '28deg',
    ry: '-32deg',
    rz: '-24deg',
    delay: '0s',
  },
  {
    clip: 'polygon(48% 0%, 100% 0%, 76% 24%, 52% 48%, 54% 22%)',
    px: '48px',
    py: '-54px',
    pz: '42px',
    rx: '24deg',
    ry: '34deg',
    rz: '22deg',
    delay: '0.015s',
  },
  {
    clip: 'polygon(100% 0%, 100% 50%, 78% 52%, 52% 48%, 76% 24%)',
    px: '76px',
    py: '-14px',
    pz: '28px',
    rx: '-18deg',
    ry: '42deg',
    rz: '30deg',
    delay: '0.025s',
  },
  {
    clip: 'polygon(100% 50%, 100% 100%, 74% 74%, 52% 48%, 78% 52%)',
    px: '66px',
    py: '44px',
    pz: '38px',
    rx: '-28deg',
    ry: '36deg',
    rz: '36deg',
    delay: '0.01s',
  },
  {
    clip: 'polygon(100% 100%, 50% 100%, 46% 76%, 52% 48%, 74% 74%)',
    px: '26px',
    py: '70px',
    pz: '20px',
    rx: '-36deg',
    ry: '18deg',
    rz: '24deg',
    delay: '0.03s',
  },
  {
    clip: 'polygon(50% 100%, 0% 100%, 24% 74%, 52% 48%, 46% 76%)',
    px: '-32px',
    py: '68px',
    pz: '46px',
    rx: '-34deg',
    ry: '-24deg',
    rz: '-28deg',
    delay: '0.02s',
  },
  {
    clip: 'polygon(0% 100%, 0% 50%, 26% 44%, 52% 48%, 24% 74%)',
    px: '-72px',
    py: '26px',
    pz: '24px',
    rx: '-20deg',
    ry: '-40deg',
    rz: '-32deg',
    delay: '0.005s',
  },
  {
    clip: 'polygon(0% 50%, 0% 0%, 28% 26%, 52% 48%, 26% 44%)',
    px: '-66px',
    py: '-18px',
    pz: '40px',
    rx: '18deg',
    ry: '-38deg',
    rz: '-20deg',
    delay: '0.02s',
  },
] as const;

const WINNER_SPARKLES = [
  { left: '12%', top: '22%', sx: '-14px', delay: '0.72s', size: 12 },
  { left: '84%', top: '18%', sx: '16px', delay: '0.88s', size: 13 },
  { left: '20%', top: '62%', sx: '-18px', delay: '1.04s', size: 10 },
  { left: '80%', top: '58%', sx: '18px', delay: '1.16s', size: 11 },
  { left: '48%', top: '10%', sx: '6px', delay: '0.96s', size: 14 },
  { left: '54%', top: '78%', sx: '-8px', delay: '1.24s', size: 10 },
] as const;

/** 战将卡内部内容与 SVG 裂痕层（供完整卡片与 8 块整卡碎裂切片复用，保持像素级一致） */
function FighterCardSurface({
  isLeft,
  isWinner,
  isLoser,
  teamId,
  player,
  fallbackPlayerId,
  fallbackName,
  fallbackEmoji,
  fallbackAvatarImage,
  defaultColor,
  animalDef,
  power,
  basePower,
  diceValue,
  diceMult = 50,
  bondAssaultBonus,
  mySlotId,
}: {
  isLeft: boolean;
  isWinner: boolean;
  isLoser: boolean;
  teamId?: TeamId;
  player?: GameState['players'][number];
  fallbackPlayerId: string;
  fallbackName: string;
  fallbackEmoji: string;
  fallbackAvatarImage?: string;
  defaultColor: string;
  animalDef: ReturnType<typeof getAnimalDef>;
  power: number;
  basePower?: number;
  diceValue?: number;
  diceMult?: number;
  bondAssaultBonus?: number;
  mySlotId: string | null;
}) {
  const teamTheme = getTeam3DTheme(teamId);
  return (
    <>
      {/* 胜方斜角金色流光横扫 */}
      {isWinner && (
        <div
          className="animate-battle-winner-shine pointer-events-none absolute inset-y-0 left-0 z-10 w-1/2"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(254,249,195,0.45) 50%, transparent 100%)',
          }}
        />
      )}

      {/* 败方高清 SVG 蜘蛛网碎裂纹层 + 撞击焦痕 */}
      {isLoser && (
        <>
          <div
            className="animate-battle-crack-flash pointer-events-none absolute inset-0 z-20"
            style={{
              background:
                'radial-gradient(circle at 52% 48%, rgba(251,113,133,0.4) 0%, rgba(15,23,42,0.42) 55%, rgba(0,0,0,0.68) 100%)',
            }}
          />
          <svg
            viewBox="0 0 160 200"
            className="animate-battle-crack-flash pointer-events-none absolute inset-0 z-20 h-full w-full"
            preserveAspectRatio="none"
          >
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path
                d="M83 96 L45 52 L0 0 M83 96 L86 44 L77 0 M83 96 L122 48 L160 0 M83 96 L125 104 L160 100 M83 96 L118 148 L160 200 M83 96 L74 152 L80 200 M83 96 L38 148 L0 200 M83 96 L42 88 L0 100"
                stroke="rgba(255,255,255,0.92)"
                strokeWidth="2.2"
              />
              <path
                d="M45 52 L86 44 L122 48 L125 104 L118 148 L74 152 L38 148 L42 88 Z"
                stroke="rgba(251,113,133,0.88)"
                strokeWidth="1.4"
              />
              <path
                d="M83 96 L64 16 M83 96 L146 66 M83 96 L104 188 M83 96 L16 138"
                stroke="rgba(255,255,255,0.55)"
                strokeWidth="1"
              />
            </g>
          </svg>
        </>
      )}

      {/* 玩家信息头部 */}
      {teamTheme && (
        <div
          className="relative z-10 mb-1.5 flex w-full items-center justify-center gap-1 rounded-md py-0.5 text-[9.5px] font-black shadow-sm"
          style={{
            backgroundColor: teamTheme.pillBg,
            color: teamTheme.pillText,
          }}
        >
          <span>{teamTheme.meta.emoji}</span>
          <span>{teamTheme.meta.name}</span>
        </div>
      )}
      <div className="relative z-10 flex items-center gap-1.5">
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-950 shadow-sm"
          style={{ borderColor: teamTheme ? teamTheme.borderColor : (player?.color ?? defaultColor) }}
        >
          <PlayerAvatar
            avatarEmoji={player?.avatarEmoji ?? fallbackEmoji}
            avatarImage={player?.avatarImage ?? fallbackAvatarImage}
            alt={player?.name ?? fallbackName}
            className="h-full w-full"
            emojiClassName="text-sm"
          />
        </span>
        <PlayerNameTag
          playerId={player?.id ?? fallbackPlayerId}
          playerName={player?.name ?? fallbackName}
          mySlotId={mySlotId}
          variant="dark"
          className="max-w-[82px] truncate text-xs font-black text-white"
        />
      </div>

      {/* 动物立绘底座 */}
      <div
        className={`relative z-10 mt-2 flex h-14 w-14 items-center justify-center rounded-2xl border shadow-[0_10px_22px_rgba(0,0,0,0.45)] sm:h-16 sm:w-16 ${
          isWinner
            ? 'border-amber-300 bg-gradient-to-b from-amber-50 via-white to-amber-100 ring-2 ring-amber-300/80 shadow-[0_0_24px_rgba(251,191,36,0.65)]'
            : isLoser
              ? 'border-rose-400/55 bg-gradient-to-b from-slate-200 to-slate-400'
              : isLeft
                ? 'border-amber-300/60 bg-gradient-to-b from-white to-amber-50'
                : 'border-sky-300/60 bg-gradient-to-b from-white to-sky-50'
        }`}
        style={{ transform: 'translateZ(10px)' }}
      >
        <AnimalAvatar animalId={animalDef.id} className="h-12 w-12 sm:h-13 sm:w-13" emojiClassName="text-3xl" />
      </div>

      <div className={`relative z-10 mt-1.5 text-xs font-black ${isWinner ? 'text-amber-200' : isLoser ? 'text-rose-200' : 'text-slate-100'}`}>
        {animalDef.name}
      </div>
      <div
        className={`relative z-10 mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-black ring-1 ${
          isWinner
            ? 'bg-amber-500/30 text-amber-100 ring-amber-300/70'
            : isLoser
              ? 'bg-rose-950/80 text-rose-200 ring-rose-500/50'
              : isLeft
                ? 'bg-rose-500/25 text-rose-200 ring-rose-400/50'
                : 'bg-sky-500/25 text-sky-200 ring-sky-400/50'
        }`}
      >
        <Flame className={`h-3 w-3 ${isWinner ? 'text-yellow-300' : isLoser ? 'text-rose-400' : 'text-amber-300'}`} /> 攻 {power}
      </div>
      {diceValue !== undefined && basePower !== undefined && (
        <div className="relative z-10 mt-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-100/90">
          {basePower} + 🎲{diceValue}(+{diceValue * diceMult})
        </div>
      )}
      {bondAssaultBonus && bondAssaultBonus > 0 ? (
        <div className="relative z-10 mt-1 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 px-2 py-0.5 text-[9.5px] font-black text-white shadow">
          ⚡ 联合突袭 +{bondAssaultBonus}
        </div>
      ) : null}
    </>
  );
}

/** 3D 兽王擂台单侧战将立体卡（统一承载胜方金光荣耀与败方整卡碎裂散开特效） */
function BattleFighterCard({
  side,
  teamId,
  player,
  fallbackPlayerId,
  fallbackName,
  fallbackEmoji,
  fallbackAvatarImage,
  defaultColor,
  animalId,
  power,
  basePower,
  diceValue,
  diceMult = 50,
  bondAssaultBonus,
  outcome,
  mySlotId = null,
}: {
  side: 'left' | 'right';
  teamId?: TeamId;
  player?: GameState['players'][number];
  fallbackPlayerId: string;
  fallbackName: string;
  fallbackEmoji: string;
  fallbackAvatarImage?: string;
  defaultColor: string;
  animalId: string;
  power: number;
  basePower?: number;
  diceValue?: number;
  diceMult?: number;
  bondAssaultBonus?: number;
  outcome: 'win' | 'lose' | 'tie';
  mySlotId?: string | null;
}) {
  const animalDef = getAnimalDef(animalId);
  const isWinner = outcome === 'win';
  const isLoser = outcome === 'lose';
  const isLeft = side === 'left';
  const teamTheme = getTeam3DTheme(teamId);

  const cardShellCls = isWinner
    ? teamTheme
      ? 'shadow-[0_18px_38px_rgba(251,191,36,0.48)] ring-2 ring-amber-300/75'
      : 'border-amber-300 bg-gradient-to-b from-amber-500/35 via-slate-900/90 to-amber-950/95 shadow-[0_18px_38px_rgba(251,191,36,0.48)] ring-2 ring-amber-300/65'
    : isLoser
      ? teamTheme
        ? 'shadow-[0_8px_22px_rgba(15,23,42,0.8)]'
        : 'border-rose-500/75 bg-gradient-to-b from-zinc-900/92 via-rose-950/80 to-zinc-950/95 shadow-[0_8px_22px_rgba(15,23,42,0.8)]'
      : teamTheme
        ? ''
        : 'border-slate-500/70 bg-slate-900/85';

  const cardShellStyle = teamTheme
    ? {
        borderColor: isWinner ? '#FCD34D' : teamTheme.borderColor,
        background: isLoser ? teamTheme.loserGradient : teamTheme.cardGradient,
        boxShadow: isWinner
          ? `0 18px 38px rgba(251,191,36,0.45), inset 0 0 24px ${teamTheme.glowColor}`
          : `0 10px 26px ${teamTheme.glowColor}`,
      }
    : undefined;

  const surfaceProps = {
    isLeft,
    isWinner,
    isLoser,
    teamId,
    player,
    fallbackPlayerId,
    fallbackName,
    fallbackEmoji,
    fallbackAvatarImage,
    defaultColor,
    animalDef,
    power,
    basePower,
    diceValue,
    diceMult,
    bondAssaultBonus,
    mySlotId,
  };

  return (
    <div
      className={`preserve-3d relative min-w-0 flex-1 ${
        isWinner ? 'animate-battle-winner-3d z-20' : isLoser ? 'animate-battle-loser-3d z-10' : ''
      }`}
    >
      {/* 胜方背后旋转神圣金光光轮 */}
      {isWinner && (
        <div
          className="animate-battle-winner-rays pointer-events-none absolute -inset-4 -z-10 rounded-full opacity-65 blur-md"
          style={{
            background:
              'conic-gradient(from 0deg, rgba(251,191,36,0.55) 0deg, transparent 45deg, rgba(253,224,71,0.5) 90deg, transparent 135deg, rgba(245,158,11,0.55) 180deg, transparent 225deg, rgba(254,240,138,0.5) 270deg, transparent 315deg, rgba(251,191,36,0.55) 360deg)',
          }}
        />
      )}

      {/* 胜方上升金星粒子 */}
      {isWinner &&
        WINNER_SPARKLES.map((sp, i) => (
          <span
            key={i}
            className="animate-battle-winner-star pointer-events-none absolute z-30 text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.95)]"
            style={{
              left: sp.left,
              top: sp.top,
              animationDelay: sp.delay,
              fontSize: `${sp.size}px`,
              ['--sx' as string]: sp.sx,
            }}
          >
            ✦
          </span>
        ))}

      {/* 败方四散炸飞的高光碎屑粒子 */}
      {isLoser &&
        SHATTER_SHARDS.map((shard, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="animate-battle-shard-fly pointer-events-none absolute z-30 border border-white/75 bg-gradient-to-br from-white/95 via-rose-300/90 to-rose-700/90 shadow-[0_0_12px_rgba(244,63,94,0.9)]"
            style={{
              top: shard.top,
              left: shard.left,
              width: `${shard.size}px`,
              height: `${shard.size}px`,
              clipPath: shard.clip,
              animationDelay: shard.delay,
              ['--tx' as string]: shard.tx,
              ['--ty' as string]: shard.ty,
              ['--rot' as string]: shard.rot,
            }}
          />
        ))}

      {/* 冲撞定位壳：完整卡片与 8 块碎裂切片共用同一定位与冲锋动画，确保碎裂切换零瞬移 */}
      <div className={`${isLeft ? 'animate-battle-left-3d' : 'animate-battle-right-3d'} preserve-3d relative`}>
        {/* 败方整卡崩解后原地显现的破损残痕底座，确保战报可读 */}
        {isLoser && (
          <div className="animate-battle-ruin-appear pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-rose-500/45 bg-slate-950/65 px-2.5 py-2.5 text-center">
            <div className="text-[11px] font-bold text-slate-400 line-through">
              {animalDef.name} · 攻 {power}
            </div>
            <div className="mt-1 text-[10px] font-semibold text-rose-300/70">
              战兽已被击碎夺走
            </div>
          </div>
        )}

        {/* 完整卡片体：败方在 0.74s 受击闪白后隐去，交由下方 8 块真实切片炸飞 */}
        <div
          style={cardShellStyle}
          className={`preserve-3d relative flex flex-col items-center overflow-hidden rounded-2xl border-2 px-2.5 py-2.5 text-center transition-all ${cardShellCls} ${
            isLoser ? 'animate-battle-card-shatter-hide' : ''
          }`}
        >
          <FighterCardSurface {...surfaceProps} />
        </div>

        {/* 败方整卡 8 块多边形切片层：严丝合缝接管完整卡面并向四周 3D 崩裂散开 */}
        {isLoser && (
          <div aria-hidden="true" className="preserve-3d pointer-events-none absolute inset-0 z-20">
            {CARD_SHATTER_PIECES.map((piece, idx) => (
              <div
                key={idx}
                className={`animate-battle-card-piece-shatter preserve-3d absolute inset-0 flex flex-col items-center overflow-hidden rounded-2xl border-2 px-2.5 py-2.5 text-center shadow-[0_8px_20px_rgba(244,63,94,0.45)] ${cardShellCls}`}
                style={{
                  ...(cardShellStyle ?? {}),
                  clipPath: piece.clip,
                  animationDelay: `calc(0.74s + ${piece.delay})`,
                  ['--px' as string]: piece.px,
                  ['--py' as string]: piece.py,
                  ['--pz' as string]: piece.pz,
                  ['--rx' as string]: piece.rx,
                  ['--ry' as string]: piece.ry,
                  ['--rz' as string]: piece.rz,
                }}
              >
                <FighterCardSurface {...surfaceProps} />
              </div>
            ))}
          </div>
        )}

        {/* 败方斜向震撼盖章：💥 击败碎裂 */}
        {isLoser && (
          <div className="animate-battle-defeat-stamp pointer-events-none absolute inset-x-2 top-[44%] z-30 flex items-center justify-center">
            <div className="rounded-lg border-2 border-rose-300/90 bg-gradient-to-r from-rose-700/95 via-red-700/95 to-zinc-900/95 px-2.5 py-1 text-xs font-black tracking-wider text-white shadow-[0_6px_20px_rgba(225,29,72,0.85)]">
              💥 击败碎裂
            </div>
          </div>
        )}
      </div>

      {/* 胜方荣耀金冠挂坠 */}
      {isWinner && (
        <div className="animate-battle-crown-slam pointer-events-none absolute -top-3.5 right-1 z-30 flex items-center gap-1 rounded-full border border-yellow-100 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 px-2.5 py-0.5 text-[11px] font-black text-slate-950 shadow-[0_6px_18px_rgba(251,191,36,0.85)]">
          <Crown className="h-3.5 w-3.5 fill-amber-900/20" /> 胜利制霸
        </div>
      )}
    </div>
  );
}

interface TeamSideSurfaceProps {
  isLeft: boolean;
  isWinner: boolean;
  isLoser: boolean;
  teamId?: TeamId;
  isBossHuntDuel?: boolean;
  bossAllianceTeamId?: TeamId;
  bossCracked?: boolean;
  bossCrackRewardSuppressed?: boolean;
  diceMult?: number;
  members: Array<{
    roleLabel: string;
    player?: GameState['players'][number];
    id: string;
    name: string;
    emoji: string;
    avatarImage?: string;
    def: ReturnType<typeof getAnimalDef>;
    basePower: number;
    dice?: number;
    isMainLoser: boolean;
  }>;
  totalPower: number;
  synergyLabels: string[];
  mousePenalty?: number;
  pairBonus?: number;
  allyRewardCash: number;
  allyBonusAttack: number;
  isBalanceExhibition: boolean;
  mySlotId: string | null;
}

/** 2v2 双打阵营卡内部内容与 SVG 裂痕层（供完整卡片与 8 块碎裂切片复用） */
function TeamSideSurface({
  isLeft,
  isWinner,
  isLoser,
  teamId,
  isBossHuntDuel = false,
  bossAllianceTeamId,
  bossCracked = false,
  bossCrackRewardSuppressed = false,
  diceMult = 50,
  members,
  totalPower,
  synergyLabels,
  mousePenalty,
  pairBonus,
  allyRewardCash,
  allyBonusAttack,
  isBalanceExhibition,
  mySlotId,
}: TeamSideSurfaceProps) {
  const teamTheme = getTeam3DTheme(teamId);
  return (
    <>
      {/* 胜方斜角金色流光横扫 */}
      {isWinner && (
        <div
          className="animate-battle-winner-shine pointer-events-none absolute inset-y-0 left-0 z-10 w-1/2"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(254,249,195,0.42) 50%, transparent 100%)',
          }}
        />
      )}

      {/* 败方高清 SVG 蜘蛛网碎裂纹层 + 撞击焦痕 */}
      {isLoser && (
        <>
          <div
            className="animate-battle-crack-flash pointer-events-none absolute inset-0 z-20"
            style={{
              background:
                'radial-gradient(circle at 52% 48%, rgba(251,113,133,0.4) 0%, rgba(15,23,42,0.42) 55%, rgba(0,0,0,0.68) 100%)',
            }}
          />
          <svg
            viewBox="0 0 240 180"
            className="animate-battle-crack-flash pointer-events-none absolute inset-0 z-20 h-full w-full"
            preserveAspectRatio="none"
          >
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path
                d="M122 88 L64 46 L0 0 M122 88 L126 38 L116 0 M122 88 L182 44 L240 0 M122 88 L188 94 L240 90 M122 88 L176 138 L240 180 M122 88 L110 142 L118 180 M122 88 L56 136 L0 180 M122 88 L58 80 L0 90"
                stroke="rgba(255,255,255,0.92)"
                strokeWidth="2.4"
              />
              <path
                d="M64 46 L126 38 L182 44 L188 94 L176 138 L110 142 L56 136 L58 80 Z"
                stroke="rgba(251,113,133,0.88)"
                strokeWidth="1.5"
              />
            </g>
          </svg>
        </>
      )}

      {/* 阵营顶部：队伍颜色标识 + 标题 + 总战力同排显示，避免手机端拉长 */}
      {teamTheme && (
        <div
          className="relative z-10 mb-1.5 h-1.5 w-full rounded-full shadow-sm"
          style={{ backgroundColor: teamTheme.borderColor }}
        />
      )}
      <div className="relative z-10 flex w-full items-center justify-between gap-2">
        {teamTheme ? (
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-black tracking-wide shadow-sm sm:text-xs"
            style={{
              backgroundColor: teamTheme.pillBg,
              color: teamTheme.pillText,
            }}
          >
            <span>{teamTheme.meta.emoji}</span>
            <span>{teamTheme.meta.name}</span>
            <span className="text-[9px] font-bold opacity-80">
              · {isLeft ? '进攻' : '防守'}
            </span>
          </span>
        ) : isBossHuntDuel ? (() => {
          const allianceMeta = isLeft ? getBossAllianceTeamMeta(bossAllianceTeamId) : null;
          return (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-black tracking-wide shadow-sm sm:text-xs"
              style={
                allianceMeta
                  ? { backgroundColor: allianceMeta.color, color: allianceMeta.solidTextColor }
                  : {
                      backgroundColor: BOSS_FACTION_META.color,
                      color: BOSS_FACTION_META.solidTextColor,
                    }
              }
            >
              {isLeft ? '🛡️ 勇者讨伐联盟' : '👑 大魔王本尊'}
            </span>
          );
        })() : (
          <span className="text-[11px] font-black tracking-wide text-amber-200 sm:text-xs">
            {isLeft ? '🔥 进攻双打队' : '🛡️ 防守双打队'}
          </span>
        )}
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/90 px-2.5 py-0.5 text-[11px] font-black text-amber-300 ring-1 ring-amber-400/45 sm:text-xs">
          ⚔️ 总战力 {totalPower}
        </span>
      </div>

      {/* 主将 & 副将并排卡：手机端宽幅双栏横向舒展，平板/桌面端保持双栏对峙 */}
      <div className={`relative z-10 mt-2 grid w-full gap-1.5 sm:gap-2 ${members.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {members.map((member) => (
          <div
            key={member.id}
            style={
              teamTheme && !member.isMainLoser
                ? { borderColor: `${teamTheme.borderColor}66` }
                : undefined
            }
            className={`flex flex-col justify-between rounded-xl border px-2 py-1.5 sm:px-2.5 sm:py-2 ${
              member.isMainLoser
                ? 'border-rose-400/55 bg-rose-950/45'
                : 'border-white/15 bg-white/10'
            }`}
          >
            {/* 成员名字与角色徽章同行 */}
            <div className="flex items-center justify-between gap-1">
              <div className="flex min-w-0 items-center gap-1">
                <span
                  className="flex h-4.5 w-4.5 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-900 sm:h-5 sm:w-5"
                  style={{ borderColor: teamTheme ? teamTheme.borderColor : 'rgba(255,255,255,0.35)' }}
                >
                  <PlayerAvatar
                    avatarEmoji={member.player?.avatarEmoji ?? member.emoji}
                    avatarImage={member.player?.avatarImage ?? member.avatarImage}
                    alt={member.player?.name ?? member.name}
                    className="h-full w-full"
                    emojiClassName="text-[10px]"
                  />
                </span>
                <PlayerNameTag
                  playerId={member.id}
                  playerName={member.player?.name ?? member.name}
                  mySlotId={mySlotId}
                  variant="dark"
                  className="truncate text-[10.5px] font-black sm:text-[11px]"
                />
              </div>
              <span
                className="shrink-0 rounded px-1 py-0.2 text-[9px] font-bold"
                style={
                  teamTheme
                    ? { backgroundColor: `${teamTheme.pillBg}CC`, color: teamTheme.pillText }
                    : { backgroundColor: 'rgba(255,255,255,0.15)', color: '#E2E8F0' }
                }
              >
                {member.roleLabel}
              </span>
            </div>

            {/* 手机端左图右文横排防挤；平板/桌面端大图标居中竖排 */}
            <div className="mt-1.5 flex items-center gap-2 text-left md:flex-col md:gap-1 md:text-center">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/95 shadow md:h-11 md:w-11">
                <AnimalAvatar
                  animalId={member.def.id}
                  className="h-8 w-8 md:h-9 md:w-9"
                  emojiClassName="text-xl md:text-2xl"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] font-black text-white sm:text-xs">
                  {member.def.name}
                </div>
                <div className="mt-0.5 text-[10px] font-bold whitespace-nowrap text-slate-300 sm:text-[10.5px]">
                  攻 {member.basePower}
                  {member.dice !== undefined && (
                    <span className="ml-1 text-amber-300">+{member.dice * diceMult}</span>
                  )}
                </div>
              </div>
            </div>

            {member.isMainLoser && (
              <div className="mt-1 rounded-md bg-rose-700/95 px-1.5 py-0.5 text-center text-[9.5px] font-black text-white">
                {isBossHuntDuel && !isLeft && bossCracked
                  ? '💔 破甲重创(-250攻)'
                  : isBossHuntDuel && isLeft
                    ? '⚔️ 败退(-250)'
                    : '💥 被夺走'}
              </div>
            )}
            {isWinner && isBossHuntDuel && isLeft && (
              <div className="mt-1 rounded-md bg-emerald-600/95 px-1.5 py-0.5 text-center text-[9.5px] font-black text-white whitespace-nowrap">
                {bossCrackRewardSuppressed
                  ? `⚔️+${allyBonusAttack} (本轮已领赏)`
                  : allyRewardCash > 0
                    ? `💰+${allyRewardCash} ⚔️+${allyBonusAttack}`
                    : `⚔️+${allyBonusAttack}`}
              </div>
            )}
            {isWinner && !isBossHuntDuel && (isBalanceExhibition || member.roleLabel === '副将') && (
              <div className="mt-1 rounded-md bg-emerald-600/95 px-1.5 py-0.5 text-center text-[9.5px] font-black text-white whitespace-nowrap">
                {allyRewardCash > 0 ? `💰+${allyRewardCash} ` : ''}⚔️+{allyBonusAttack}
              </div>
            )}
            {isLoser && !isBalanceExhibition && !isBossHuntDuel && member.roleLabel === '副将' && allyRewardCash > 0 && (
              <div className="mt-1 rounded-md bg-amber-700/95 px-1.5 py-0.5 text-center text-[9.5px] font-black text-white">
                💸 赔{allyRewardCash}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* 协同/克制/暴击标签 */}
      {(synergyLabels.length > 0 || Boolean(mousePenalty) || Boolean(pairBonus)) && (
        <div className="relative z-10 mt-1.5 flex flex-wrap items-center justify-center gap-1">
          {synergyLabels.map((lbl) => (
            <span
              key={lbl}
              className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[9.5px] font-black text-emerald-200 ring-1 ring-emerald-400/40"
            >
              {lbl}
            </span>
          ))}
          {pairBonus && (
            <span className="rounded-full bg-amber-400/25 px-2 py-0.5 text-[9.5px] font-black text-amber-200 ring-1 ring-amber-300/50">
              ✨ 对子暴击 +{pairBonus}
            </span>
          )}
          {mousePenalty && (
            <span className="rounded-full bg-rose-500/25 px-2 py-0.5 text-[9.5px] font-black text-rose-200 ring-1 ring-rose-400/50">
              🐭 遭鼠象破防 -{mousePenalty}
            </span>
          )}
        </div>
      )}
    </>
  );
}

/** 3D 2v2 双打兽王擂台单侧阵营立体卡（含胜方金光荣耀 + 败方整卡碎裂散开 8 碎片特效） */
function TeamBattleSideCard({
  side,
  teamId,
  mainPlayer,
  mainFallbackId,
  mainFallbackName,
  mainFallbackEmoji,
  mainFallbackAvatarImage,
  mainAnimalId,
  mainBasePower,
  mainDice,
  allyPlayer,
  allyFallbackId,
  allyFallbackName,
  allyFallbackEmoji,
  allyFallbackAvatarImage,
  allyAnimalId,
  allyBasePower,
  allyDice,
  totalPower,
  synergyLabels,
  mousePenalty,
  pairBonus,
  allyRewardCash = 0,
  allyBonusAttack = 100,
  isBalanceExhibition = false,
  isBossHuntDuel = false,
  bossAllianceTeamId,
  bossCracked = false,
  bossCrackRewardSuppressed = false,
  diceMult = 50,
  outcome,
  mySlotId,
}: {
  side: 'left' | 'right';
  teamId?: TeamId;
  mainPlayer?: GameState['players'][number];
  mainFallbackId: string;
  mainFallbackName: string;
  mainFallbackEmoji: string;
  mainFallbackAvatarImage?: string;
  mainAnimalId: string;
  mainBasePower: number;
  mainDice?: number;
  allyPlayer?: GameState['players'][number];
  allyFallbackId?: string;
  allyFallbackName?: string;
  allyFallbackEmoji?: string;
  allyFallbackAvatarImage?: string;
  allyAnimalId?: string;
  allyBasePower?: number;
  allyDice?: number;
  totalPower: number;
  synergyLabels: string[];
  mousePenalty?: number;
  pairBonus?: number;
  allyRewardCash?: number;
  allyBonusAttack?: number;
  isBalanceExhibition?: boolean;
  isBossHuntDuel?: boolean;
  bossAllianceTeamId?: TeamId;
  bossCracked?: boolean;
  bossCrackRewardSuppressed?: boolean;
  diceMult?: number;
  outcome: 'win' | 'lose' | 'tie';
  mySlotId?: string | null;
}) {
  const isLeft = side === 'left';
  const isWinner = outcome === 'win';
  const isLoser = outcome === 'lose';
  const teamTheme = getTeam3DTheme(teamId);
  const mainDef = getAnimalDef(mainAnimalId);
  const allyDef = allyAnimalId ? getAnimalDef(allyAnimalId) : null;

  const members = [
    {
      roleLabel: isBalanceExhibition ? '领跑/次席' : '主将',
      player: mainPlayer,
      id: mainFallbackId,
      name: mainFallbackName,
      emoji: mainFallbackEmoji,
      avatarImage: mainFallbackAvatarImage,
      def: mainDef,
      basePower: mainBasePower,
      dice: mainDice,
      isMainLoser: isLoser && !isBalanceExhibition,
    },
    ...(allyDef && allyFallbackId
      ? [
          {
            roleLabel: isBalanceExhibition ? '逆袭搭档' : '副将',
            player: allyPlayer,
            id: allyFallbackId,
            name: allyFallbackName ?? '队友',
            emoji: allyFallbackEmoji ?? '🐾',
            avatarImage: allyFallbackAvatarImage,
            def: allyDef,
            basePower: allyBasePower ?? 0,
            dice: allyDice,
            isMainLoser: false,
          },
        ]
      : []),
  ];

  const shellCls = isWinner
    ? teamTheme
      ? 'shadow-[0_14px_32px_rgba(251,191,36,0.44)] ring-2 ring-amber-300/75'
      : 'border-amber-300 bg-gradient-to-b from-amber-500/30 via-slate-900/92 to-amber-950/90 shadow-[0_14px_32px_rgba(251,191,36,0.44)] ring-2 ring-amber-300/65'
    : isLoser
      ? teamTheme
        ? 'shadow-[0_8px_22px_rgba(15,23,42,0.8)]'
        : 'border-rose-500/75 bg-gradient-to-b from-zinc-900/92 via-rose-950/82 to-zinc-950/95 shadow-[0_8px_22px_rgba(15,23,42,0.8)]'
      : teamTheme
        ? ''
        : isLeft
          ? 'border-rose-400/70 bg-gradient-to-b from-rose-950/75 via-slate-900/90 to-slate-950/90'
          : 'border-sky-400/70 bg-gradient-to-b from-sky-950/75 via-slate-900/90 to-slate-950/90';

  const shellStyle = teamTheme
    ? {
        borderColor: isWinner ? '#FCD34D' : teamTheme.borderColor,
        background: isLoser ? teamTheme.loserGradient : teamTheme.cardGradient,
        boxShadow: isWinner
          ? `0 14px 32px rgba(251,191,36,0.44), inset 0 0 22px ${teamTheme.glowColor}`
          : `0 10px 26px ${teamTheme.glowColor}`,
      }
    : undefined;

  const surfaceProps: TeamSideSurfaceProps = {
    isLeft,
    isWinner,
    isLoser,
    teamId,
    isBossHuntDuel,
    bossAllianceTeamId,
    bossCracked,
    bossCrackRewardSuppressed,
    diceMult,
    members,
    totalPower,
    synergyLabels,
    mousePenalty,
    pairBonus,
    allyRewardCash,
    allyBonusAttack,
    isBalanceExhibition,
    mySlotId: mySlotId ?? null,
  };

  return (
    <div
      className={`preserve-3d relative min-w-0 flex-1 ${
        isWinner ? 'animate-battle-winner-3d z-20' : isLoser ? 'animate-battle-loser-3d z-10' : ''
      }`}
    >
      {/* 胜方背后旋转神圣金光光轮 */}
      {isWinner && (
        <div
          className="animate-battle-winner-rays pointer-events-none absolute -inset-3 -z-10 rounded-full opacity-55 blur-md"
          style={{
            background:
              'conic-gradient(from 0deg, rgba(251,191,36,0.55) 0deg, transparent 45deg, rgba(253,224,71,0.5) 90deg, transparent 135deg, rgba(245,158,11,0.55) 180deg, transparent 225deg, rgba(254,240,138,0.5) 270deg, transparent 315deg, rgba(251,191,36,0.55) 360deg)',
          }}
        />
      )}

      {/* 胜方上升金星粒子 */}
      {isWinner &&
        WINNER_SPARKLES.map((sp, i) => (
          <span
            key={i}
            className="animate-battle-winner-star pointer-events-none absolute z-30 text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.95)]"
            style={{
              left: sp.left,
              top: sp.top,
              animationDelay: sp.delay,
              fontSize: `${sp.size}px`,
              ['--sx' as string]: sp.sx,
            }}
          >
            ✦
          </span>
        ))}

      {/* 败方四散炸飞的高光碎屑粒子 */}
      {isLoser &&
        SHATTER_SHARDS.map((shard, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="animate-battle-shard-fly pointer-events-none absolute z-30 border border-white/75 bg-gradient-to-br from-white/95 via-rose-300/90 to-rose-700/90 shadow-[0_0_12px_rgba(244,63,94,0.9)]"
            style={{
              top: shard.top,
              left: shard.left,
              width: `${shard.size}px`,
              height: `${shard.size}px`,
              clipPath: shard.clip,
              animationDelay: shard.delay,
              ['--tx' as string]: shard.tx,
              ['--ty' as string]: shard.ty,
              ['--rot' as string]: shard.rot,
            }}
          />
        ))}

      {/* 冲撞定位壳：完整卡片与 8 块碎裂切片共用同一定位与冲锋动画 */}
      <div className={`${isLeft ? 'animate-battle-left-3d' : 'animate-battle-right-3d'} preserve-3d relative`}>
        {/* 败方整卡崩解后原地显现的破损残痕底座，确保战报可读 */}
        {isLoser && (
          <div
            className="animate-battle-ruin-appear pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-rose-500/45 bg-slate-950/70 px-3 py-3 text-center"
            style={teamTheme ? { borderColor: `${teamTheme.borderColor}88` } : undefined}
          >
            <div className="text-xs font-extrabold text-slate-400 line-through">
              {teamTheme ? `${teamTheme.meta.emoji} ${teamTheme.meta.name}` : isLeft ? '🔥 进攻双打队' : '🛡️ 防守双打队'} · 总战力 {totalPower}
            </div>
            <div className="mt-1 text-[10.5px] font-semibold text-rose-300/75">
              阵营防线已被击碎夺走坐骑
            </div>
          </div>
        )}

        {/* 完整卡片体：败方在 0.74s 受击闪白后隐去，交由下方 8 块真实切片炸飞 */}
        <div
          style={shellStyle}
          className={`preserve-3d relative flex flex-col overflow-hidden rounded-2xl border-2 p-2.5 text-center transition-all sm:p-3 ${shellCls} ${
            isLoser ? 'animate-battle-card-shatter-hide' : ''
          }`}
        >
          <TeamSideSurface {...surfaceProps} />
        </div>

        {/* 败方整卡 8 块多边形切片层：严丝合缝接管完整卡面并向四周 3D 崩裂散开 */}
        {isLoser && (
          <div aria-hidden="true" className="preserve-3d pointer-events-none absolute inset-0 z-20">
            {CARD_SHATTER_PIECES.map((piece, idx) => (
              <div
                key={idx}
                className={`animate-battle-card-piece-shatter preserve-3d absolute inset-0 flex flex-col overflow-hidden rounded-2xl border-2 p-2.5 text-center shadow-[0_8px_20px_rgba(244,63,94,0.45)] sm:p-3 ${shellCls}`}
                style={{
                  ...(shellStyle ?? {}),
                  clipPath: piece.clip,
                  animationDelay: `calc(0.74s + ${piece.delay})`,
                  ['--px' as string]: piece.px,
                  ['--py' as string]: piece.py,
                  ['--pz' as string]: piece.pz,
                  ['--rx' as string]: piece.rx,
                  ['--ry' as string]: piece.ry,
                  ['--rz' as string]: piece.rz,
                }}
              >
                <TeamSideSurface {...surfaceProps} />
              </div>
            ))}
          </div>
        )}

        {/* 败方斜向震撼盖章：💥 击败碎裂 */}
        {isLoser && (
          <div className="animate-battle-defeat-stamp pointer-events-none absolute inset-x-2 top-[42%] z-30 flex items-center justify-center">
            <div className="rounded-lg border-2 border-rose-300/90 bg-gradient-to-r from-rose-700/95 via-red-700/95 to-zinc-900/95 px-3 py-1 text-xs font-black tracking-wider text-white shadow-[0_6px_20px_rgba(225,29,72,0.85)]">
              💥 击败碎裂
            </div>
          </div>
        )}
      </div>

      {isWinner && (
        <div className="animate-battle-crown-slam pointer-events-none absolute -top-3 right-1.5 z-30 flex items-center gap-1 rounded-full border border-yellow-100 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 px-2.5 py-0.5 text-[10.5px] font-black text-slate-950 shadow-[0_6px_18px_rgba(251,191,36,0.85)]">
          <Crown className="h-3 w-3 fill-amber-900/20" /> 双打制霸
        </div>
      )}
    </div>
  );
}

/** 3D 兽王擂台对决舞台 */
function BattleStage3D({
  broadcast,
  battle,
  players,
  mySlotId = null,
  teamMode,
}: {
  broadcast: PublicBroadcast;
  battle: NonNullable<LastStepResult['battleSummary']>;
  players: GameState['players'];
  mySlotId?: string | null;
  teamMode?: GameConfig['teamMode'];
}) {
  const attacker = players.find((p) => p.id === battle.attackerId);
  const defender = players.find((p) => p.id === battle.defenderId);
  const tb = battle.teamBattle;
  const isBossHunt = teamMode === 'boss_hunt' || Boolean(tb?.isBossHuntDuel);
  const isFixedTeam = teamMode === 'fixed_2v2' || Boolean(tb?.isFixedTeamDuel);
  const attackerTeamId = isBossHunt
    ? undefined
    : tb?.attackerTeamId ??
      battle.attackerTeamId ??
      (isFixedTeam ? attacker?.teamId : undefined);
  const defenderTeamId = isBossHunt
    ? undefined
    : tb?.defenderTeamId ??
      battle.defenderTeamId ??
      (isFixedTeam ? defender?.teamId : undefined);
  const atkDiceMult =
    battle.attackerDiceMult ??
    (attacker?.factionRole === 'boss' ? BOSS_HUNT_DICE_MULTIPLIER : 50);
  const defDiceMult =
    battle.defenderDiceMult ??
    (defender?.factionRole === 'boss' ? BOSS_HUNT_DICE_MULTIPLIER : 50);
  const atkTeamTheme = getTeam3DTheme(attackerTeamId);
  const defTeamTheme = getTeam3DTheme(defenderTeamId);
  const stageGlowBg =
    atkTeamTheme && defTeamTheme
      ? `linear-gradient(90deg, ${atkTeamTheme.glowColor} 0%, rgba(251,191,36,0.42) 50%, ${defTeamTheme.glowColor} 100%)`
      : 'radial-gradient(circle, rgba(251,191,36,0.55) 0%, rgba(244,63,94,0.38) 55%, transparent 75%)';
  const stageBgStyle =
    atkTeamTheme && defTeamTheme
      ? {
          background: `linear-gradient(135deg, ${atkTeamTheme.glowColor.replace('0.48', '0.26')} 0%, rgba(2,6,23,0.97) 50%, ${defTeamTheme.glowColor.replace('0.48', '0.26')} 100%)`,
        }
      : undefined;
  const isTie = battle.winnerId === null;
  const attackerWon = tb ? tb.winningSide === 'attacker' : battle.winnerId === battle.attackerId;
  const defenderWon = tb ? tb.winningSide === 'defender' : battle.winnerId === battle.defenderId;

  const atkOutcome: 'win' | 'lose' | 'tie' = isTie ? 'tie' : attackerWon ? 'win' : 'lose';
  const defOutcome: 'win' | 'lose' | 'tie' = isTie ? 'tie' : defenderWon ? 'win' : 'lose';

  if (tb) {
    const atkAlly = tb.attackerAllyId ? players.find((p) => p.id === tb.attackerAllyId) : undefined;
    const defAlly = tb.defenderAllyId ? players.find((p) => p.id === tb.defenderAllyId) : undefined;
    return (
      <div className="pointer-events-none fixed inset-x-0 top-10 z-50 flex justify-center px-2 sm:top-14 sm:px-3">
        <div
          className="animate-arena-enter-3d preserve-3d relative w-full max-w-[460px] overflow-hidden rounded-[26px] border-2 border-amber-400/80 bg-gradient-to-b from-slate-950/96 via-rose-950/92 to-slate-950/97 px-3 pt-3 pb-3.5 text-white shadow-[0_28px_75px_rgba(190,18,60,0.52)] backdrop-blur-xl sm:rounded-[28px] sm:px-5 sm:pt-4 sm:pb-5 md:max-w-[740px]"
          style={{ perspective: '1200px', ...(stageBgStyle ?? {}) }}
        >
          <div className="animate-battle-impact-shake preserve-3d relative">
            {/* 顶层聚光氛围灯 & 3D 舞台透视旋转光环底座 */}
            <div
              className="pointer-events-none absolute inset-x-10 -top-12 h-32 rounded-full opacity-60 blur-2xl"
              style={{
                background: stageGlowBg,
              }}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-8 flex justify-center opacity-45">
              <div className="animate-arena-spin-3d h-44 w-44 rounded-full border-2 border-dashed border-amber-400/60 shadow-[0_0_32px_rgba(245,158,11,0.42)]" />
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-12 flex justify-center">
              <div className="animate-battle-shockwave-3d h-36 w-36 rounded-full border-4 border-rose-400/90 shadow-[0_0_40px_rgba(251,113,133,0.95)]" />
            </div>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/60 bg-gradient-to-r from-rose-600 to-amber-600 px-2.5 py-0.5 text-[10.5px] font-black tracking-wide text-white shadow-md sm:px-3 sm:text-[11px]">
                <Swords className="h-3 w-3 sm:h-3.5 sm:w-3.5" />{' '}
                {tb.isBalanceExhibition
                  ? '🎭 3D 混双大乱斗'
                  : isBossHunt
                    ? '👹 3D 魔王围猎 2v1 讨伐'
                    : tb.isFixedTeamDuel
                      ? '🤝 3D 固定组队兽王擂台'
                      : '3D 2v2 双打兽王擂台'}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-black sm:px-2.5 sm:text-[11px] ${
                  isTie
                    ? 'border-slate-500/60 bg-slate-800/80 text-slate-200'
                    : 'border-amber-300/75 bg-amber-500/25 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.3)]'
                }`}
              >
                {isTie
                  ? '🤝 旗鼓相当 · 各自归位'
                  : tb.isBalanceExhibition
                    ? '🏆 胜队 +300 金币 · +100 攻'
                    : isBossHunt
                      ? attackerWon
                        ? tb.bossCrackRewardSuppressed
                          ? '⚔️ 勇者破甲！+100 攻（本轮赏金冷却）'
                          : `⚔️ 破甲成功！赏金 +${tb.bossCrackBountyTotal ?? 700} · +100 攻`
                        : '👑 魔王威压守擂成功！'
                      : '🏆 主将夺兽 · 副将获赏加攻！'}
              </span>
            </div>

            {/* 手机端上下分布（充分利用下方空间，文字头像不再窄挤）；平板及以上恢复左右横排对峙 */}
            <div
              className="preserve-3d relative z-10 mt-3 flex flex-col items-stretch justify-between gap-2 md:mt-4 md:flex-row md:items-center md:gap-2.5"
              style={{ perspective: '1100px' }}
            >
              <TeamBattleSideCard
                side="left"
                teamId={attackerTeamId}
                mainPlayer={attacker}
                mainFallbackId={battle.attackerId}
                mainFallbackName={broadcast.actorName}
                mainFallbackEmoji={broadcast.actorEmoji}
                mainFallbackAvatarImage={broadcast.actorAvatarImage}
                mainAnimalId={battle.attackerAnimalId}
                mainBasePower={battle.attackerBasePower ?? battle.attackerPower}
                mainDice={battle.attackerDice}
                allyPlayer={atkAlly}
                allyFallbackId={tb.attackerAllyId}
                allyFallbackName={tb.attackerAllyName}
                allyFallbackEmoji={tb.attackerAllyEmoji}
                allyFallbackAvatarImage={tb.attackerAllyAvatarImage}
                allyAnimalId={tb.attackerAllyAnimalId}
                allyBasePower={tb.attackerAllyBasePower}
                allyDice={tb.attackerAllyDice}
                totalPower={battle.attackerPower}
                synergyLabels={tb.attackerSynergyLabels}
                mousePenalty={tb.attackerMousePenalty}
                pairBonus={tb.attackerPairBonus}
                allyRewardCash={tb.allyRewardCash}
                allyBonusAttack={tb.allyBonusAttack}
                isBalanceExhibition={tb.isBalanceExhibition}
                isBossHuntDuel={isBossHunt}
                bossAllianceTeamId={tb?.attackerTeamId ?? attacker?.teamId}
                bossCracked={tb.bossCracked}
                bossCrackRewardSuppressed={tb.bossCrackRewardSuppressed}
                diceMult={atkDiceMult}
                outcome={atkOutcome}
                mySlotId={mySlotId}
              />

              {/* 中心 3D 爆发 VS 碰撞核 + 交叉斩击星芒 */}
              <div className="preserve-3d relative z-30 flex shrink-0 flex-row items-center justify-center gap-2 py-0.5 md:flex-col md:gap-0 md:px-0.5">
                <div className="animate-battle-slash-burst pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                  <div className="h-20 w-20 rounded-full bg-gradient-to-r from-amber-300/70 via-rose-400/70 to-amber-300/70 blur-md" />
                  <div className="absolute top-1/2 left-1/2 h-1.5 w-28 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-full bg-gradient-to-r from-transparent via-amber-100 to-transparent shadow-[0_0_16px_rgba(253,224,71,0.95)]" />
                  <div className="absolute top-1/2 left-1/2 h-1.5 w-28 -translate-x-1/2 -translate-y-1/2 -rotate-45 rounded-full bg-gradient-to-r from-transparent via-rose-200 to-transparent shadow-[0_0_16px_rgba(251,113,133,0.95)]" />
                </div>

                <div className="animate-battle-clash-3d relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-amber-100 bg-gradient-to-br from-rose-500 via-orange-500 to-amber-400 text-xs font-black text-white shadow-[0_0_24px_rgba(251,146,60,0.95)] md:h-12 md:w-12 md:text-sm">
                  VS
                </div>
                <div className="relative rounded-full bg-slate-900/95 px-2 py-0.5 text-[9.5px] font-black text-amber-300 ring-1 ring-amber-400/50 md:mt-1.5">
                  <span className="md:hidden">
                    {isTie ? '平局' : attackerWon ? '▲ 进攻方胜出' : '▼ 防守方胜出'}
                  </span>
                  <span className="hidden md:inline">
                    {isTie ? '平局' : attackerWon ? '胜出 ▶' : '◀ 胜出'}
                  </span>
                </div>
              </div>

              <TeamBattleSideCard
                side="right"
                teamId={defenderTeamId}
                mainPlayer={defender}
                mainFallbackId={battle.defenderId}
                mainFallbackName={isBossHunt ? '大魔王' : '防守主将'}
                mainFallbackEmoji={isBossHunt ? '👑' : '🐾'}
                mainAnimalId={battle.defenderAnimalId}
                mainBasePower={battle.defenderBasePower ?? battle.defenderPower}
                mainDice={battle.defenderDice}
                allyPlayer={defAlly}
                allyFallbackId={tb.defenderAllyId}
                allyFallbackName={tb.defenderAllyName}
                allyFallbackEmoji={tb.defenderAllyEmoji}
                allyFallbackAvatarImage={tb.defenderAllyAvatarImage}
                allyAnimalId={tb.defenderAllyAnimalId}
                allyBasePower={tb.defenderAllyBasePower}
                allyDice={tb.defenderAllyDice}
                totalPower={battle.defenderPower}
                synergyLabels={tb.defenderSynergyLabels}
                mousePenalty={tb.defenderMousePenalty}
                pairBonus={tb.defenderPairBonus}
                allyRewardCash={tb.allyRewardCash}
                allyBonusAttack={tb.allyBonusAttack}
                isBalanceExhibition={tb.isBalanceExhibition}
                isBossHuntDuel={isBossHunt}
                bossAllianceTeamId={tb?.attackerTeamId ?? attacker?.teamId}
                bossCracked={tb.bossCracked}
                bossCrackRewardSuppressed={tb.bossCrackRewardSuppressed}
                diceMult={defDiceMult}
                outcome={defOutcome}
                mySlotId={mySlotId}
              />
            </div>

            <div className="relative z-10 mt-2.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-center text-[11px] font-extrabold text-amber-100 backdrop-blur-xs sm:mt-3 sm:text-xs">
              <HighlightSelfText text={broadcast.detail} players={players} mySlotId={mySlotId} dark />
            </div>
            <BattlePassiveRewardsBar rewards={battle.passiveRewards} mySlotId={mySlotId} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-50 flex justify-center px-3 sm:top-16">
      <div
        className="animate-arena-enter-3d preserve-3d relative w-full max-w-[550px] overflow-hidden rounded-[28px] border-2 border-amber-400/80 bg-gradient-to-b from-slate-950/96 via-rose-950/92 to-slate-950/97 px-4 pt-3.5 pb-4 text-white shadow-[0_28px_75px_rgba(190,18,60,0.52)] backdrop-blur-xl sm:px-6 sm:pt-4 sm:pb-5"
        style={{ perspective: '1200px', ...(stageBgStyle ?? {}) }}
      >
        <div className="animate-battle-impact-shake preserve-3d relative">
          {/* 顶层聚光氛围灯 & 3D 舞台透视旋转光环底座 */}
          <div
            className="pointer-events-none absolute inset-x-10 -top-12 h-32 rounded-full opacity-60 blur-2xl"
            style={{
              background: stageGlowBg,
            }}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-8 flex justify-center opacity-55">
            <div className="animate-arena-spin-3d h-44 w-44 rounded-full border-2 border-dashed border-amber-400/60 shadow-[0_0_32px_rgba(245,158,11,0.42)]" />
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-10 flex justify-center">
            <div className="animate-battle-shockwave-3d h-36 w-36 rounded-full border-4 border-rose-400/90 shadow-[0_0_40px_rgba(251,113,133,0.95)]" />
          </div>

          {/* 顶部标题栏 */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/60 bg-gradient-to-r from-rose-600 to-amber-600 px-3 py-0.5 text-[11px] font-black tracking-wide text-white shadow-md">
              <Swords className="h-3.5 w-3.5" /> 3D 兽王擂台对决
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-black ${
                isTie
                  ? 'border-slate-500/60 bg-slate-800/80 text-slate-200'
                  : 'border-amber-300/75 bg-amber-500/25 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.3)]'
              }`}
            >
              {isTie ? '🤝 旗鼓相当 · 各自归位' : '🏆 击败对手 · 夺走战兽坐骑！'}
            </span>
          </div>

          {/* 3D 对撞主舞台 */}
          <div
            className="preserve-3d relative z-10 mt-5 flex items-center justify-between gap-2 px-1 sm:mt-6 sm:gap-3 sm:px-2"
            style={{ perspective: '1100px' }}
          >
            {/* 进攻方 3D 立牌 */}
            <BattleFighterCard
              side="left"
              teamId={attackerTeamId}
              player={attacker}
              fallbackPlayerId={battle.attackerId}
              fallbackName={broadcast.actorName}
              fallbackEmoji={broadcast.actorEmoji}
              fallbackAvatarImage={broadcast.actorAvatarImage}
              defaultColor="#F43F5E"
              animalId={battle.attackerAnimalId}
              power={battle.attackerPower}
              basePower={battle.attackerBasePower}
              diceValue={battle.attackerDice}
              diceMult={atkDiceMult}
              bondAssaultBonus={battle.bondAssaultBonus}
              outcome={atkOutcome}
              mySlotId={mySlotId}
            />

            {/* 中心 3D 爆发 VS 碰撞核 + 交叉斩击星芒 */}
            <div className="preserve-3d relative z-30 flex shrink-0 flex-col items-center px-0.5">
              {/* 对撞时刻十字斩击能量星芒 */}
              <div className="animate-battle-slash-burst pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                <div className="h-24 w-24 rounded-full bg-gradient-to-r from-amber-300/70 via-rose-400/70 to-amber-300/70 blur-md" />
                <div className="absolute top-1/2 left-1/2 h-1.5 w-32 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-full bg-gradient-to-r from-transparent via-amber-100 to-transparent shadow-[0_0_16px_rgba(253,224,71,0.95)]" />
                <div className="absolute top-1/2 left-1/2 h-1.5 w-32 -translate-x-1/2 -translate-y-1/2 -rotate-45 rounded-full bg-gradient-to-r from-transparent via-rose-200 to-transparent shadow-[0_0_16px_rgba(251,113,133,0.95)]" />
              </div>

              <div className="animate-battle-clash-3d relative flex h-12 w-12 items-center justify-center rounded-full border-2 border-amber-100 bg-gradient-to-br from-rose-500 via-orange-500 to-amber-400 text-sm font-black tracking-tight text-white shadow-[0_0_30px_rgba(251,146,60,0.95)] sm:h-14 sm:w-14 sm:text-base">
                VS
              </div>
              <div className="mt-1.5 rounded-full bg-slate-900/95 px-2.5 py-0.5 text-[10px] font-black text-amber-300 ring-1 ring-amber-400/50">
                {isTie ? '平局' : attackerWon ? '胜出 ▶' : '◀ 胜出'}
              </div>
            </div>

            {/* 防守方 3D 立牌 */}
            <BattleFighterCard
              side="right"
              teamId={defenderTeamId}
              player={defender}
              fallbackPlayerId={battle.defenderId}
              fallbackName="对手"
              fallbackEmoji="🐾"
              defaultColor="#38BDF8"
              animalId={battle.defenderAnimalId}
              power={battle.defenderPower}
              basePower={battle.defenderBasePower}
              diceValue={battle.defenderDice}
              diceMult={defDiceMult}
              outcome={defOutcome}
              mySlotId={mySlotId}
            />
          </div>

          {/* 底部战报摘要条 */}
          <div className="relative z-10 mt-4 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-center text-xs font-extrabold text-amber-100 backdrop-blur-xs">
            <HighlightSelfText text={broadcast.detail} players={players} mySlotId={mySlotId} dark />
          </div>
          <BattlePassiveRewardsBar rewards={battle.passiveRewards} mySlotId={mySlotId} />
        </div>
      </div>
    </div>
  );
}

function BattlePassiveRewardsBar({
  rewards,
  mySlotId,
}: {
  rewards?: NonNullable<LastStepResult['battleSummary']>['passiveRewards'];
  mySlotId: string | null;
}) {
  if (!rewards || rewards.length === 0) return null;
  return (
    <div className="relative z-10 mt-2 flex flex-wrap items-center justify-center gap-1.5">
      {rewards.map((rw, idx) => (
        <span
          key={`${rw.playerId}_${rw.badgeName}_${idx}`}
          style={{ borderColor: rw.accentColor }}
          className="inline-flex items-center gap-1 rounded-full border bg-slate-900/85 px-2.5 py-0.5 text-[10.5px] font-black text-amber-100 shadow-sm"
        >
          <span>{rw.emoji}</span>
          <span style={{ color: '#FDE68A' }}>{rw.badgeName}</span>
          <span className="text-slate-400">·</span>
          <PlayerNameTag
            playerId={rw.playerId}
            playerName={rw.playerName}
            mySlotId={mySlotId}
            variant="dark"
          />
          <span className="text-emerald-300">{rw.text}</span>
        </span>
      ))}
    </div>
  );
}

/** 3D 能量觉醒 / 暗伤削弱攻击力舞台（绿星/奇遇加攻 或 奇遇/狙击减攻） */
function PowerUpStage3D({
  broadcast,
  powerUp,
  players,
  mySlotId = null,
}: {
  broadcast: PublicBroadcast;
  powerUp: PowerUpSummary;
  players: GameState['players'];
  mySlotId?: string | null;
}) {
  const animatedPower = useAnimatedCounter(powerUp.prevPower, powerUp.newPower, 960);
  const isDebuff = powerUp.delta < 0;
  const victim = powerUp.targetPlayerId
    ? players.find((p) => p.id === powerUp.targetPlayerId)
    : undefined;
  const cardOwnerName = victim?.name ?? powerUp.targetPlayerName ?? broadcast.actorName;
  const cardOwnerId = victim?.id ?? powerUp.targetPlayerId ?? broadcast.actorId;
  const cardOwnerEmoji = victim?.avatarEmoji ?? broadcast.actorEmoji;
  const cardOwnerAvatarImg = victim?.avatarImage ?? broadcast.actorAvatarImage;
  const cardOwnerColor = victim?.color ?? broadcast.actorColor;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-50 flex justify-center px-3 sm:top-16">
      <div
        className={`animate-arena-enter-3d preserve-3d relative w-full max-w-[480px] overflow-hidden rounded-[28px] border-2 px-4 pt-3.5 pb-4 text-white backdrop-blur-xl sm:px-6 sm:pt-4 sm:pb-5 ${
          isDebuff
            ? 'border-rose-400/80 bg-gradient-to-b from-slate-950/95 via-rose-950/92 to-zinc-950/96 shadow-[0_24px_65px_rgba(244,63,94,0.45)]'
            : 'border-emerald-400/80 bg-gradient-to-b from-slate-950/95 via-emerald-950/92 to-slate-950/96 shadow-[0_24px_65px_rgba(16,185,129,0.42)]'
        }`}
        style={{ perspective: '1200px' }}
      >
        {/* 光柱 & 透视旋转底座 */}
        <div
          className="pointer-events-none absolute inset-x-16 top-6 bottom-6 opacity-45 blur-xl"
          style={{
            background: isDebuff
              ? 'linear-gradient(180deg, rgba(244,63,94,0.45) 0%, rgba(153,27,27,0.6) 60%, transparent 100%)'
              : 'linear-gradient(180deg, rgba(250,204,21,0.35) 0%, rgba(16,185,129,0.6) 60%, transparent 100%)',
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-7 flex justify-center opacity-70">
          <div
            className={`animate-power-altar-3d h-40 w-40 rounded-full border-[3px] ${
              isDebuff
                ? 'border-rose-400/70 shadow-[0_0_35px_rgba(244,63,94,0.65)]'
                : 'border-emerald-300/70 shadow-[0_0_35px_rgba(52,211,153,0.65)]'
            }`}
          />
        </div>

        {/* 漂浮星尘/暗伤粒子 */}
        {[15, 28, 42, 60, 74, 86].map((leftPct, idx) => (
          <span
            key={leftPct}
            className={`animate-power-spark-3d pointer-events-none absolute bottom-10 h-2 w-2 rounded-full ${
              isDebuff
                ? 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]'
                : 'bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.9)]'
            }`}
            style={{
              left: `${leftPct}%`,
              animationDelay: `${idx * 0.22}s`,
            }}
          />
        ))}

        {/* 顶栏 */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-950 shadow-sm"
              style={{ borderColor: cardOwnerColor }}
            >
              <PlayerAvatar
                avatarEmoji={cardOwnerEmoji}
                avatarImage={cardOwnerAvatarImg}
                alt={cardOwnerName}
                className="h-full w-full"
                emojiClassName="text-sm"
              />
            </span>
            <PlayerNameTag
              playerId={cardOwnerId}
              playerName={cardOwnerName}
              mySlotId={mySlotId}
              variant="dark"
              className={`text-xs font-black ${isDebuff ? 'text-rose-100' : 'text-emerald-100'}`}
            />
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 text-[11px] font-black text-white shadow-md ${
              isDebuff
                ? 'border-rose-300/60 bg-gradient-to-r from-rose-600 to-red-600'
                : 'border-emerald-300/60 bg-gradient-to-r from-emerald-600 to-teal-500'
            }`}
          >
            {isDebuff ? (
              <TrendingDown className="h-3.5 w-3.5 text-rose-100" />
            ) : (
              <Zap className="h-3.5 w-3.5 text-amber-200" />
            )}
            {isDebuff ? '3D 战力削弱' : '3D 战力觉醒'} · {powerUp.sourceLabel}
          </span>
        </div>

        {/* 3D 居中悬浮坐骑卡牌 + 战力数值滚屏 */}
        <div
          className="preserve-3d relative z-10 mt-4 flex items-center justify-center gap-4 sm:gap-6"
          style={{ perspective: '1000px' }}
        >
          <div
            className={`preserve-3d relative flex flex-col items-center rounded-2xl border-2 px-4 py-3 ${
              isDebuff
                ? 'animate-kill-shatter-3d border-rose-400/80 bg-gradient-to-b from-rose-500/20 via-slate-900/90 to-zinc-950/90 shadow-[0_16px_34px_rgba(244,63,94,0.4)]'
                : 'animate-power-card-3d border-emerald-300/80 bg-gradient-to-b from-emerald-500/20 via-slate-900/90 to-emerald-950/90 shadow-[0_16px_34px_rgba(16,185,129,0.4)]'
            }`}
          >
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-2xl border-2 bg-gradient-to-b shadow-[0_12px_25px_rgba(0,0,0,0.45)] sm:h-18 sm:w-18 ${
                isDebuff
                  ? 'border-rose-300/75 from-white to-rose-50'
                  : 'border-amber-300/75 from-white to-emerald-50'
              }`}
            >
              <AnimalAvatar
                animalId={powerUp.animalId}
                className="h-14 w-14 sm:h-15 sm:w-15"
                emojiClassName="text-4xl"
              />
            </div>
            <div className={`mt-1.5 text-xs font-black ${isDebuff ? 'text-rose-100' : 'text-amber-100'}`}>
              {powerUp.animalName}
            </div>
          </div>

          {/* 右侧 3D 数值变化面板 */}
          <div className="preserve-3d flex flex-col items-start">
            <div
              className={`animate-power-delta-3d inline-flex items-center gap-1 rounded-full border px-3 py-0.5 text-sm font-black ${
                isDebuff
                  ? 'border-rose-300/75 bg-gradient-to-r from-rose-600 to-red-500 text-white shadow-[0_0_24px_rgba(244,63,94,0.75)]'
                  : 'border-amber-300/75 bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.75)]'
              }`}
            >
              {isDebuff ? <TrendingDown className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
              {isDebuff ? `${powerUp.delta} 攻击力` : `+${powerUp.delta} 攻击力`}
            </div>

            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-xs font-bold text-slate-400 line-through">{powerUp.prevPower}</span>
              <span className={`text-xs font-black ${isDebuff ? 'text-rose-400' : 'text-emerald-300'}`}>
                ▶
              </span>
              <span
                className={`bg-gradient-to-r bg-clip-text text-3xl font-black tracking-tight text-transparent ${
                  isDebuff
                    ? 'from-rose-200 via-red-300 to-orange-200 drop-shadow-[0_4px_12px_rgba(244,63,94,0.55)]'
                    : 'from-emerald-200 via-amber-200 to-yellow-200 drop-shadow-[0_4px_12px_rgba(52,211,153,0.5)]'
                }`}
              >
                {animatedPower}
              </span>
            </div>
            <div className={`mt-0.5 text-[11px] font-bold ${isDebuff ? 'text-rose-200/90' : 'text-emerald-200/90'}`}>
              {isDebuff ? '当前总战力已永久削弱' : '当前总战力已永久进阶'}
            </div>
          </div>
        </div>

        {/* 底部详情条 */}
        <div
          className={`relative z-10 mt-3 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-center text-xs font-extrabold backdrop-blur-xs ${
            isDebuff ? 'text-rose-100' : 'text-emerald-100'
          }`}
        >
          <HighlightSelfText text={broadcast.detail} players={players} mySlotId={mySlotId} dark />
        </div>
      </div>
    </div>
  );
}

/** 3D 掠夺/强收动物大事件舞台（蓝星疾风掠夺 / 黄星半价强夺） */
function StealAnimalStage3D({
  broadcast,
  steal,
  players,
  mySlotId = null,
}: {
  broadcast: PublicBroadcast;
  steal: StealAnimalSummary;
  players: GameState['players'];
  mySlotId?: string | null;
}) {
  const isBlue = steal.starColor === 'blue';
  const isSwap = steal.starColor === 'swap';
  const hasVictim = Boolean(steal.victimId && steal.victimName);
  const victimPlayer = hasVictim ? players.find((p) => p.id === steal.victimId) : undefined;
  const gainerPlayer = players.find((p) => p.id === broadcast.actorId);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-50 flex justify-center px-3 sm:top-16">
      <div
        className={`animate-arena-enter-3d preserve-3d relative w-full max-w-[540px] overflow-hidden rounded-[28px] border-2 px-4 pt-3.5 pb-4 text-white backdrop-blur-xl sm:px-6 sm:pt-4 sm:pb-5 ${
          isSwap
            ? 'border-fuchsia-400/80 bg-gradient-to-b from-slate-950/95 via-fuchsia-950/92 to-slate-950/96 shadow-[0_26px_70px_rgba(217,70,239,0.45)]'
            : isBlue
              ? 'border-sky-400/80 bg-gradient-to-b from-slate-950/95 via-sky-950/92 to-slate-950/96 shadow-[0_26px_70px_rgba(14,165,233,0.45)]'
              : 'border-amber-400/80 bg-gradient-to-b from-slate-950/95 via-amber-950/92 to-slate-950/96 shadow-[0_26px_70px_rgba(245,158,11,0.45)]'
        }`}
        style={{ perspective: '1200px' }}
      >
        {/* 顶层光晕 & 3D 聚能旋环底座 */}
        <div
          className="pointer-events-none absolute inset-x-10 -top-12 h-32 rounded-full opacity-55 blur-2xl"
          style={{
            background: isSwap
              ? 'radial-gradient(circle, rgba(217,70,239,0.58) 0%, rgba(168,85,247,0.32) 55%, transparent 75%)'
              : isBlue
                ? 'radial-gradient(circle, rgba(56,189,248,0.6) 0%, rgba(99,102,241,0.3) 55%, transparent 75%)'
                : 'radial-gradient(circle, rgba(251,191,36,0.6) 0%, rgba(245,158,11,0.35) 55%, transparent 75%)',
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-7 flex justify-center opacity-55">
          <div
            className={`animate-arena-spin-3d h-44 w-44 rounded-full border-2 border-dashed ${
              isSwap
                ? 'border-fuchsia-300/60 shadow-[0_0_32px_rgba(217,70,239,0.4)]'
                : isBlue
                  ? 'border-sky-300/60 shadow-[0_0_32px_rgba(56,189,248,0.4)]'
                  : 'border-amber-300/60 shadow-[0_0_32px_rgba(251,191,36,0.4)]'
            }`}
          />
        </div>

        {/* 顶栏徽章 */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-black tracking-wide text-white shadow-md ${
              isSwap
                ? 'border-fuchsia-300/55 bg-gradient-to-r from-fuchsia-600 to-purple-600'
                : isBlue
                  ? 'border-sky-300/55 bg-gradient-to-r from-sky-600 to-indigo-600'
                  : 'border-amber-300/55 bg-gradient-to-r from-amber-500 to-orange-600'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            {isSwap ? '3D 坐骑掉包大作战' : hasVictim ? '3D 重大掠夺事件' : '3D 疾风奇遇收服'} · {steal.sourceLabel}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-black ${
              isSwap
                ? 'border-fuchsia-300/60 bg-fuchsia-500/25 text-fuchsia-200'
                : steal.paidPrice === 0
                  ? 'border-emerald-300/60 bg-emerald-500/25 text-emerald-200'
                  : 'border-amber-300/60 bg-amber-500/25 text-amber-200'
            }`}
          >
            {isSwap
              ? `🔀 换出【${steal.swappedAnimalName ?? '坐骑'}】`
              : steal.paidPrice === 0
                ? '⚡ 零成本强夺'
                : `💰 半价强买 ${steal.paidPrice}`}
          </span>
        </div>

        {/* 三段式 3D 舞台：互换坐骑展示双向交错动物对调，其余展示单向夺兽移主 */}
        {isSwap ? (
          <div
            className="preserve-3d relative z-10 mt-3.5 grid grid-cols-2 items-stretch gap-2 sm:mt-5 sm:grid-cols-[0.95fr_1.35fr_0.95fr] sm:items-center sm:gap-3"
            style={{ perspective: '1100px' }}
          >
            {/* 左侧：交换发起者（手机端第1列，桌面端第1列） */}
            <div className="order-1 relative flex min-w-0 flex-col items-center justify-center rounded-2xl border-2 border-fuchsia-300/75 bg-gradient-to-b from-fuchsia-500/20 via-slate-900/90 to-purple-950/90 px-2 py-2.5 text-center shadow-[0_12px_28px_rgba(217,70,239,0.28)] sm:py-3">
              <div className="absolute -top-2.5 left-2 flex items-center gap-0.5 rounded-full bg-gradient-to-r from-fuchsia-500 to-purple-500 px-2 py-0.5 text-[9.5px] font-black text-white shadow-md">
                <Sparkles className="h-2.5 w-2.5" /> 发起换骑
              </div>
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-950 shadow-md"
                style={{ borderColor: gainerPlayer?.color ?? broadcast.actorColor }}
              >
                <PlayerAvatar
                  avatarEmoji={gainerPlayer?.avatarEmoji ?? broadcast.actorEmoji}
                  avatarImage={gainerPlayer?.avatarImage ?? broadcast.actorAvatarImage}
                  alt={broadcast.actorName}
                  className="h-full w-full"
                  emojiClassName="text-lg"
                />
              </span>
              <PlayerNameTag
                playerId={broadcast.actorId}
                playerName={broadcast.actorName}
                mySlotId={mySlotId}
                variant="dark"
                className="mt-1.5 max-w-[100px] truncate text-xs font-black text-white"
              />
              <span className="mt-1 max-w-full truncate rounded-full bg-emerald-500/25 px-2 py-0.5 text-[9.5px] font-bold text-emerald-200">
                🎁 换得 {steal.animalName}
              </span>
            </div>

            {/* 中央：上下双向 3D 飞跃交换的双方动物卡（手机端跨满第二行，桌面端居中间列） */}
            <div className="preserve-3d relative col-span-2 order-3 flex min-w-0 flex-col items-center gap-1.5 px-0.5 sm:col-span-1 sm:order-2">
              {/* 上轨：发起者原有坐骑 ───▶ 飞向对方 */}
              <div className="animate-battle-left-3d flex w-full items-center justify-between gap-2 rounded-xl border border-fuchsia-300/70 bg-gradient-to-r from-fuchsia-950/90 via-slate-900/95 to-purple-950/90 px-2.5 py-1.5 shadow-[0_8px_20px_rgba(217,70,239,0.35)]">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-fuchsia-200/70 bg-white/95 shadow-sm sm:h-10 sm:w-10">
                  {steal.swappedAnimalId ? (
                    <AnimalAvatar
                      animalId={steal.swappedAnimalId}
                      className="h-7 w-7 sm:h-8 sm:w-8"
                      emojiClassName="text-xl"
                    />
                  ) : (
                    <span className="text-lg">🐾</span>
                  )}
                </div>
                <div className="min-w-0 flex-1 text-left leading-tight">
                  <div className="truncate text-[11px] font-black text-white">
                    {steal.swappedAnimalName ?? '原坐骑'}
                  </div>
                  {steal.swappedAnimalAttack !== undefined && (
                    <div className="text-[9.5px] font-bold text-fuchsia-200">
                      攻 {steal.swappedAnimalAttack} · 防 {steal.swappedAnimalDefense ?? '-'}
                    </div>
                  )}
                </div>
                <div className="animate-steal-beam flex shrink-0 items-center text-fuchsia-300">
                  <ArrowRight className="h-4 w-4" />
                </div>
              </div>

              {/* 中心对调标志 */}
              <div className="flex items-center gap-1 rounded-full border border-amber-300/60 bg-slate-950/90 px-2.5 py-0.5 text-[9.5px] font-black text-amber-300 shadow">
                <ArrowLeftRight className="h-3 w-3" /> 双向掉包
              </div>

              {/* 下轨：◀─── 对方原有坐骑 飞向发起者 */}
              <div className="animate-battle-right-3d flex w-full items-center justify-between gap-2 rounded-xl border border-amber-300/75 bg-gradient-to-r from-amber-950/90 via-slate-900/95 to-amber-950/90 px-2.5 py-1.5 shadow-[0_8px_20px_rgba(245,158,11,0.35)]">
                <div className="animate-steal-beam flex shrink-0 rotate-180 items-center text-amber-300">
                  <ArrowRight className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1 text-right leading-tight">
                  <div className="truncate text-[11px] font-black text-white">
                    {steal.animalName}
                  </div>
                  <div className="text-[9.5px] font-bold text-amber-200">
                    攻 {steal.animalAttack} · 防 {steal.animalDefense}
                  </div>
                </div>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-200/70 bg-white/95 shadow-sm sm:h-10 sm:w-10">
                  <AnimalAvatar
                    animalId={steal.animalId}
                    className="h-7 w-7 sm:h-8 sm:w-8"
                    emojiClassName="text-xl"
                  />
                </div>
              </div>
            </div>

            {/* 右侧：被互换对象（手机端第2列，桌面端第3列） */}
            <div className="order-2 relative flex min-w-0 flex-col items-center justify-center rounded-2xl border-2 border-amber-300/70 bg-gradient-to-b from-amber-500/20 via-slate-900/90 to-amber-950/90 px-2 py-2.5 text-center shadow-[0_12px_28px_rgba(245,158,11,0.28)] sm:order-3 sm:py-3">
              <div className="absolute -top-2.5 right-2 flex items-center gap-0.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 px-2 py-0.5 text-[9.5px] font-black text-slate-950 shadow-md">
                🔄 对调目标
              </div>
              {hasVictim ? (
                <>
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-950 shadow-md"
                    style={{ borderColor: victimPlayer?.color ?? steal.victimColor ?? '#F59E0B' }}
                  >
                    <PlayerAvatar
                      avatarEmoji={victimPlayer?.avatarEmoji ?? steal.victimEmoji}
                      avatarImage={victimPlayer?.avatarImage ?? steal.victimAvatarImage}
                      alt={steal.victimName}
                      className="h-full w-full"
                      emojiClassName="text-lg"
                    />
                  </span>
                  <PlayerNameTag
                    playerId={steal.victimId!}
                    playerName={steal.victimName!}
                    mySlotId={mySlotId}
                    variant="dark"
                    className="mt-1.5 max-w-[100px] truncate text-xs font-black text-white"
                  />
                  <span className="mt-1 max-w-full truncate rounded-full bg-fuchsia-500/25 px-2 py-0.5 text-[9.5px] font-bold text-fuchsia-200">
                    🔄 换得 {steal.swappedAnimalName ?? '新坐骑'}
                  </span>
                </>
              ) : (
                <div className="text-xs font-black text-amber-100">交换对象</div>
              )}
            </div>
          </div>
        ) : (
        <div
          className="preserve-3d relative z-10 mt-4 flex items-center justify-between gap-2 sm:mt-5 sm:gap-3"
          style={{ perspective: '1100px' }}
        >
          {/* 左侧：原主人（或野生领地） */}
          <div className="flex min-w-0 flex-1 flex-col items-center rounded-2xl border border-rose-400/35 bg-slate-900/80 px-2.5 py-3 text-center">
            {hasVictim ? (
              <>
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-950 opacity-85 shadow-sm"
                  style={{ borderColor: victimPlayer?.color ?? steal.victimColor ?? '#F43F5E' }}
                >
                  <PlayerAvatar
                    avatarEmoji={victimPlayer?.avatarEmoji ?? steal.victimEmoji}
                    avatarImage={victimPlayer?.avatarImage ?? steal.victimAvatarImage}
                    alt={steal.victimName}
                    className="h-full w-full"
                    emojiClassName="text-lg"
                  />
                </span>
                <PlayerNameTag
                  playerId={steal.victimId!}
                  playerName={steal.victimName!}
                  mySlotId={mySlotId}
                  variant="dark"
                  className="mt-1.5 max-w-[92px] truncate text-xs font-black text-rose-100"
                />
                <span className="mt-1 rounded-full bg-rose-500/25 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                  💔 痛失领地
                </span>
              </>
            ) : (
              <>
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-950/70 text-xl">
                  🌿
                </div>
                <div className="mt-1.5 text-xs font-black text-emerald-100">野生栖息地</div>
                <span className="mt-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                  无主待收服
                </span>
              </>
            )}
          </div>

          {/* 中央：飞跃夺取的 3D 动物卡 + 流光箭头 */}
          <div className="preserve-3d relative flex flex-col items-center px-1">
            <div className="animate-steal-beam mb-1 flex items-center gap-0.5 text-xs font-black text-amber-300">
              <span>⚡</span>
              <ArrowRight className="h-4 w-4" />
              <ArrowRight className="-ml-2 h-4 w-4" />
            </div>
            <div
              className={`animate-steal-dash-3d preserve-3d flex flex-col items-center rounded-2xl border-2 px-3.5 py-2.5 shadow-[0_14px_30px_rgba(0,0,0,0.5)] ${
                isBlue
                  ? 'border-sky-300/85 bg-gradient-to-b from-sky-500/25 via-slate-900/95 to-sky-950/95'
                  : 'border-amber-300/85 bg-gradient-to-b from-amber-500/25 via-slate-900/95 to-amber-950/95'
              }`}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200/70 bg-gradient-to-b from-white to-amber-50 shadow-md sm:h-16 sm:w-16">
                <AnimalAvatar
                  animalId={steal.animalId}
                  className="h-12 w-12 sm:h-13 sm:w-13"
                  emojiClassName="text-3xl"
                />
              </div>
              <div className="mt-1 text-xs font-black text-white">{steal.animalName}</div>
              <div className="mt-0.5 text-[10px] font-bold text-amber-200">
                攻 {steal.animalAttack} · 防 {steal.animalDefense}
              </div>
            </div>
          </div>

          {/* 右侧：新主人高亮光环 */}
          <div
            className={`relative flex min-w-0 flex-1 flex-col items-center rounded-2xl border-2 px-2.5 py-3 text-center ${
              isBlue
                ? 'border-sky-300/80 bg-gradient-to-b from-sky-500/25 via-slate-900/90 to-sky-950/90 shadow-[0_12px_28px_rgba(56,189,248,0.3)]'
                : 'border-amber-300/80 bg-gradient-to-b from-amber-500/25 via-slate-900/90 to-amber-950/90 shadow-[0_12px_28px_rgba(251,191,36,0.3)]'
            }`}
          >
            <div className="absolute -top-2.5 right-2 flex items-center gap-0.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 px-2 py-0.5 text-[10px] font-black text-slate-950 shadow-md">
              <Crown className="h-3 w-3" /> 新主人
            </div>
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-950 shadow-md"
              style={{ borderColor: gainerPlayer?.color ?? broadcast.actorColor }}
            >
              <PlayerAvatar
                avatarEmoji={gainerPlayer?.avatarEmoji ?? broadcast.actorEmoji}
                avatarImage={gainerPlayer?.avatarImage ?? broadcast.actorAvatarImage}
                alt={broadcast.actorName}
                className="h-full w-full"
                emojiClassName="text-lg"
              />
            </span>
            <PlayerNameTag
              playerId={broadcast.actorId}
              playerName={broadcast.actorName}
              mySlotId={mySlotId}
              variant="dark"
              className="mt-1.5 max-w-[92px] truncate text-xs font-black text-white"
            />
            <span className="mt-1 rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
              🏆 收入麾下
            </span>
          </div>
        </div>
        )}

        {/* 底部战报摘要条 */}
        <div className="relative z-10 mt-3.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-center text-xs font-extrabold text-amber-100 backdrop-blur-xs">
          <HighlightSelfText text={broadcast.detail} players={players} mySlotId={mySlotId} dark />
        </div>
      </div>
    </div>
  );
}

/** 3D 坐骑陨落（死动物）大事件舞台（断魂兽崖 / 奇遇灾厄致坐骑阵亡） */
function KillMountStage3D({
  broadcast,
  killMount,
  players,
  mySlotId = null,
}: {
  broadcast: PublicBroadcast;
  killMount: KillMountSummary;
  players: GameState['players'];
  mySlotId?: string | null;
}) {
  const hasVictim = Boolean(killMount.targetPlayerId && killMount.targetPlayerName);
  const victimId = killMount.targetPlayerId ?? broadcast.actorId;
  const victimName = killMount.targetPlayerName ?? broadcast.actorName;
  const victimEmoji = killMount.targetPlayerEmoji ?? broadcast.actorEmoji;
  const victimAvatar = killMount.targetPlayerAvatarImage ?? broadcast.actorAvatarImage;
  const victimColor = killMount.targetPlayerColor ?? broadcast.actorColor;
  const isRiding = killMount.isRiding !== false;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-50 flex justify-center px-3 sm:top-16">
      <div
        className="animate-arena-enter-3d preserve-3d relative w-full max-w-[490px] overflow-hidden rounded-[28px] border-2 border-rose-500/80 bg-gradient-to-b from-slate-950/96 via-rose-950/92 to-zinc-950/96 px-4 pt-3.5 pb-4 text-white shadow-[0_26px_70px_rgba(225,29,72,0.5)] backdrop-blur-xl sm:px-6 sm:pt-4 sm:pb-5"
        style={{ perspective: '1200px' }}
      >
        {/* 猩红裂隙聚光 & 警示法阵 */}
        <div
          className="pointer-events-none absolute inset-x-14 top-4 bottom-6 opacity-50 blur-2xl"
          style={{
            background:
              'radial-gradient(circle, rgba(244,63,94,0.55) 0%, rgba(127,29,29,0.45) 55%, transparent 80%)',
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-7 flex justify-center opacity-60">
          <div className="animate-power-altar-3d h-40 w-40 rounded-full border-[3px] border-dashed border-rose-500/70 shadow-[0_0_35px_rgba(244,63,94,0.6)]" />
        </div>

        {/* 顶栏高危警报 */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-950 shadow-sm"
              style={{ borderColor: victimColor }}
            >
              <PlayerAvatar
                avatarEmoji={victimEmoji}
                avatarImage={victimAvatar}
                alt={victimName}
                className="h-full w-full"
                emojiClassName="text-sm"
              />
            </span>
            <PlayerNameTag
              playerId={victimId}
              playerName={victimName}
              mySlotId={mySlotId}
              variant="dark"
              className="text-xs font-black text-rose-100"
            />
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/60 bg-gradient-to-r from-rose-600 to-red-700 px-3 py-0.5 text-[11px] font-black text-white shadow-md">
            <Skull className="h-3.5 w-3.5" /> {hasVictim ? `${broadcast.actorName} · ${killMount.sourceLabel}` : `3D 坐骑陨落 · ${killMount.sourceLabel}`}
          </span>
        </div>

        {/* 中心震裂坐骑卡 + 损失详情 */}
        <div
          className="preserve-3d relative z-10 mt-4 flex items-center justify-center gap-4 sm:gap-6"
          style={{ perspective: '1000px' }}
        >
          <div className="animate-kill-shatter-3d preserve-3d relative flex flex-col items-center rounded-2xl border-2 border-rose-400/75 bg-gradient-to-b from-rose-500/20 via-slate-900/90 to-zinc-950/95 px-4 py-3 shadow-[0_16px_34px_rgba(225,29,72,0.45)]">
            <span className="absolute -top-2.5 -right-2.5 z-20 rounded-full border border-rose-300 bg-rose-600 px-2 py-0.5 text-[10px] font-black text-white shadow-md">
              💀 阵亡
            </span>
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-rose-300/60 bg-gradient-to-b from-slate-100 to-rose-100 shadow-inner sm:h-18 sm:w-18">
              <AnimalAvatar
                animalId={killMount.animalId}
                className="h-14 w-14 sm:h-15 sm:w-15"
                emojiClassName="text-4xl"
              />
            </div>
            <div className="mt-1.5 text-xs font-black text-rose-100">{killMount.animalName}</div>
          </div>

          <div className="flex flex-col items-start">
            <div className="inline-flex items-center gap-1 rounded-full border border-rose-400/70 bg-rose-600/90 px-3 py-0.5 text-xs font-black text-white shadow-md">
              💀 {isRiding ? '骑行战兽阵亡' : '领地动物陨落'}
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-sm font-bold text-slate-400 line-through">
                攻 {killMount.prevPower}
              </span>
              <span className="text-xs font-black text-rose-400">▶</span>
              <span className="text-2xl font-black text-rose-400 drop-shadow-[0_2px_10px_rgba(244,63,94,0.6)]">
                0
              </span>
            </div>
            <div className="mt-1 text-[11px] font-bold text-rose-200/90">
              {killMount.returnedToWild
                ? '🐾 该动物领地已重返公海无主状态'
                : isRiding
                  ? '🐾 当前暂变为未骑行状态'
                  : '🐾 已从对手兽栏永久除名'}
            </div>
          </div>
        </div>

        {/* 底部详情条 */}
        <div className="relative z-10 mt-3.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-center text-xs font-extrabold text-rose-100 backdrop-blur-xs">
          <HighlightSelfText text={broadcast.detail} players={players} mySlotId={mySlotId} dark />
        </div>
      </div>
    </div>
  );
}

/** 3D 无懈可击 · 护盾反制抵消大舞台 */
function NullifyCounterStage3D({
  broadcast,
  nullify,
  players,
  mySlotId = null,
}: {
  broadcast: PublicBroadcast;
  nullify: NullifySummary;
  players: GameState['players'];
  mySlotId?: string | null;
}) {
  const attackerPlayer = players.find((p) => p.id === nullify.attackerId);
  const defenderPlayer = players.find((p) => p.id === broadcast.actorId);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-50 flex justify-center px-3 sm:top-16">
      <div
        className="animate-arena-enter-3d preserve-3d relative w-full max-w-[540px] overflow-hidden rounded-[28px] border-2 border-emerald-400/80 bg-gradient-to-b from-slate-950/96 via-teal-950/92 to-slate-950/96 px-4 pt-3.5 pb-4 text-white shadow-[0_26px_70px_rgba(16,185,129,0.48)] backdrop-blur-xl sm:px-6 sm:pt-4 sm:pb-5"
        style={{ perspective: '1200px' }}
      >
        <div
          className="pointer-events-none absolute inset-x-10 -top-12 h-32 rounded-full opacity-55 blur-2xl"
          style={{
            background:
              'radial-gradient(circle, rgba(52,211,153,0.58) 0%, rgba(20,184,166,0.34) 55%, transparent 75%)',
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-7 flex justify-center opacity-55">
          <div className="animate-arena-spin-3d h-44 w-44 rounded-full border-2 border-dashed border-emerald-300/60 shadow-[0_0_32px_rgba(52,211,153,0.45)]" />
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-10 flex justify-center">
          <div className="animate-battle-shockwave-3d h-36 w-36 rounded-full border-4 border-emerald-300/90 shadow-[0_0_40px_rgba(52,211,153,0.9)]" />
        </div>

        {/* 顶栏 */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/60 bg-gradient-to-r from-emerald-600 to-teal-600 px-3 py-0.5 text-[11px] font-black tracking-wide text-white shadow-md">
            <Shield className="h-3.5 w-3.5" /> 3D 无懈可击 · 绝对防御
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/60 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-black text-emerald-200">
            🛡️ 反制成功 · 攻击无效
          </span>
        </div>

        {/* 三段式弹反主舞台 */}
        <div
          className="preserve-3d relative z-10 mt-4 flex items-center justify-between gap-2 sm:mt-5 sm:gap-3"
          style={{ perspective: '1100px' }}
        >
          {/* 左侧：被弹碎的来袭攻击牌 */}
          <div className="animate-battle-loser-3d preserve-3d relative flex min-w-0 flex-1 flex-col items-center overflow-hidden rounded-2xl border-2 border-rose-500/55 bg-slate-900/85 px-2.5 py-3 text-center">
            <div className="flex items-center gap-1.5">
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-950"
                style={{ borderColor: attackerPlayer?.color ?? nullify.attackerColor }}
              >
                <PlayerAvatar
                  avatarEmoji={attackerPlayer?.avatarEmoji ?? nullify.attackerEmoji}
                  avatarImage={attackerPlayer?.avatarImage ?? nullify.attackerAvatarImage}
                  alt={nullify.attackerName}
                  className="h-full w-full"
                  emojiClassName="text-sm"
                />
              </span>
              <PlayerNameTag
                playerId={nullify.attackerId}
                playerName={nullify.attackerName}
                mySlotId={mySlotId}
                variant="dark"
                className="max-w-[76px] truncate text-xs font-black text-rose-100"
              />
            </div>
            <div className="mt-2 flex h-12 w-12 items-center justify-center rounded-xl border border-rose-400/50 bg-rose-950/70 text-2xl opacity-80">
              {nullify.actionEmoji}
            </div>
            <div className="mt-1.5 truncate text-xs font-black text-slate-400 line-through">
              {nullify.actionTitle}
            </div>
            <div className="animate-battle-defeat-stamp pointer-events-none absolute inset-x-2 top-[45%] z-20 flex justify-center">
              <span className="rounded-lg border border-rose-300/85 bg-rose-700/95 px-2 py-0.5 text-[10px] font-black text-white shadow-lg">
                ✖ 已失效
              </span>
            </div>
          </div>

          {/* 中央：3D 翡翠金盾弹反核 */}
          <div className="preserve-3d relative z-20 flex shrink-0 flex-col items-center px-1">
            <div className="animate-shield-deflect-3d flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500 text-white shadow-[0_0_32px_rgba(52,211,153,0.95)] sm:h-18 sm:w-18">
              <span className="text-3xl leading-none drop-shadow">🛡️</span>
            </div>
            <div className="mt-1.5 rounded-full bg-emerald-950/90 px-2.5 py-0.5 text-[10px] font-black text-emerald-200 ring-1 ring-emerald-400/55">
              ⚡ 弹反抵消
            </div>
          </div>

          {/* 右侧：亮出底牌反制的防御赢家 */}
          <div className="animate-battle-winner-3d preserve-3d relative flex min-w-0 flex-1 flex-col items-center overflow-hidden rounded-2xl border-2 border-emerald-300 bg-gradient-to-b from-emerald-500/30 via-slate-900/90 to-teal-950/95 px-2.5 py-3 text-center shadow-[0_14px_30px_rgba(16,185,129,0.38)]">
            <div
              className="animate-battle-winner-shine pointer-events-none absolute inset-y-0 left-0 z-10 w-1/2"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(167,243,208,0.42) 50%, transparent 100%)',
              }}
            />
            <span
              className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-950 shadow-md"
              style={{ borderColor: defenderPlayer?.color ?? broadcast.actorColor }}
            >
              <PlayerAvatar
                avatarEmoji={defenderPlayer?.avatarEmoji ?? broadcast.actorEmoji}
                avatarImage={defenderPlayer?.avatarImage ?? broadcast.actorAvatarImage}
                alt={broadcast.actorName}
                className="h-full w-full"
                emojiClassName="text-lg"
              />
            </span>
            <PlayerNameTag
              playerId={broadcast.actorId}
              playerName={broadcast.actorName}
              mySlotId={mySlotId}
              variant="dark"
              className="relative z-10 mt-1.5 max-w-[88px] truncate text-xs font-black text-white"
            />
            <span className="relative z-10 mt-1 rounded-full bg-emerald-500/30 px-2 py-0.5 text-[10px] font-black text-emerald-100 ring-1 ring-emerald-300/60">
              🛡️ 安然无恙
            </span>
          </div>
        </div>

        <div className="relative z-10 mt-3.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-center text-xs font-extrabold text-emerald-100 backdrop-blur-xs">
          <HighlightSelfText text={broadcast.detail} players={players} mySlotId={mySlotId} dark />
        </div>
      </div>
    </div>
  );
}

/** 3D 劫富掠夺令 / 点名征税 · 金库强夺大舞台 */
function CashRaidStage3D({
  broadcast,
  raid,
  players,
  mySlotId = null,
}: {
  broadcast: PublicBroadcast;
  raid: CashRaidSummary;
  players: GameState['players'];
  mySlotId?: string | null;
}) {
  const animatedAmt = useAnimatedCounter(0, raid.amount, 720);
  const victimPlayer = players.find((p) => p.id === raid.victimId);
  const raiderPlayer = players.find((p) => p.id === broadcast.actorId);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-50 flex justify-center px-3 sm:top-16">
      <div
        className="animate-arena-enter-3d preserve-3d relative w-full max-w-[540px] overflow-hidden rounded-[28px] border-2 border-amber-400/85 bg-gradient-to-b from-slate-950/96 via-amber-950/90 to-slate-950/96 px-4 pt-3.5 pb-4 text-white shadow-[0_26px_70px_rgba(245,158,11,0.48)] backdrop-blur-xl sm:px-6 sm:pt-4 sm:pb-5"
        style={{ perspective: '1200px' }}
      >
        <div
          className="pointer-events-none absolute inset-x-10 -top-12 h-32 rounded-full opacity-55 blur-2xl"
          style={{
            background:
              'radial-gradient(circle, rgba(251,191,36,0.62) 0%, rgba(245,158,11,0.35) 55%, transparent 75%)',
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-7 flex justify-center opacity-55">
          <div className="animate-arena-spin-3d h-44 w-44 rounded-full border-2 border-dashed border-amber-300/60 shadow-[0_0_32px_rgba(251,191,36,0.42)]" />
        </div>

        {/* 顶栏 */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-gradient-to-r from-amber-500 to-orange-600 px-3 py-0.5 text-[11px] font-black tracking-wide text-white shadow-md">
            <Coins className="h-3.5 w-3.5" /> 3D 强行掠夺金币 · {raid.sourceLabel}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-500/25 px-2.5 py-0.5 text-[11px] font-black text-amber-200">
            💸 资金强制划转
          </span>
        </div>

        {/* 三段式掠夺金流舞台 */}
        <div
          className="preserve-3d relative z-10 mt-4 flex items-center justify-between gap-2 sm:mt-5 sm:gap-3"
          style={{ perspective: '1100px' }}
        >
          {/* 左侧：失血被劫方 */}
          <div className="animate-battle-loser-3d preserve-3d flex min-w-0 flex-1 flex-col items-center rounded-2xl border border-rose-400/50 bg-slate-900/85 px-2.5 py-3 text-center">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-950 shadow-sm"
              style={{ borderColor: victimPlayer?.color ?? raid.victimColor }}
            >
              <PlayerAvatar
                avatarEmoji={victimPlayer?.avatarEmoji ?? raid.victimEmoji}
                avatarImage={victimPlayer?.avatarImage ?? raid.victimAvatarImage}
                alt={raid.victimName}
                className="h-full w-full"
                emojiClassName="text-lg"
              />
            </span>
            <PlayerNameTag
              playerId={raid.victimId}
              playerName={raid.victimName}
              mySlotId={mySlotId}
              variant="dark"
              className="mt-1.5 max-w-[88px] truncate text-xs font-black text-rose-100"
            />
            <span className="mt-1 rounded-full bg-rose-600/35 px-2 py-0.5 text-[11px] font-black text-rose-200 ring-1 ring-rose-400/50">
              -{raid.amount} 金币
            </span>
            <span className="mt-0.5 text-[10px] font-bold text-slate-400">
              余 {raid.victimCashAfter}
            </span>
          </div>

          {/* 中央：流光金流 + 动态滚动金额 */}
          <div className="preserve-3d relative flex shrink-0 flex-col items-center px-1">
            <div className="relative flex h-9 items-center gap-1">
              {[0, 0.25, 0.5].map((delay, idx) => (
                <span
                  key={idx}
                  className="animate-coin-stream-3d text-lg drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]"
                  style={{ animationDelay: `${delay}s` }}
                >
                  🪙
                </span>
              ))}
            </div>
            <div className="animate-power-delta-3d rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 px-3 py-1 text-base font-black text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.8)]">
              +{animatedAmt}
            </div>
            <div className="mt-1 text-[10px] font-black text-amber-200">▶ 资金入账 ▶</div>
          </div>

          {/* 右侧：掠夺暴富方 */}
          <div className="animate-battle-winner-3d preserve-3d relative flex min-w-0 flex-1 flex-col items-center overflow-hidden rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-amber-500/30 via-slate-900/90 to-amber-950/95 px-2.5 py-3 text-center shadow-[0_14px_30px_rgba(251,191,36,0.38)]">
            <div
              className="animate-battle-winner-shine pointer-events-none absolute inset-y-0 left-0 z-10 w-1/2"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(254,249,195,0.45) 50%, transparent 100%)',
              }}
            />
            <span
              className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-950 shadow-md"
              style={{ borderColor: raiderPlayer?.color ?? broadcast.actorColor }}
            >
              <PlayerAvatar
                avatarEmoji={raiderPlayer?.avatarEmoji ?? broadcast.actorEmoji}
                avatarImage={raiderPlayer?.avatarImage ?? broadcast.actorAvatarImage}
                alt={broadcast.actorName}
                className="h-full w-full"
                emojiClassName="text-lg"
              />
            </span>
            <PlayerNameTag
              playerId={broadcast.actorId}
              playerName={broadcast.actorName}
              mySlotId={mySlotId}
              variant="dark"
              className="relative z-10 mt-1.5 max-w-[88px] truncate text-xs font-black text-white"
            />
            <span className="relative z-10 mt-1 rounded-full bg-amber-500/30 px-2 py-0.5 text-[11px] font-black text-amber-100 ring-1 ring-amber-300/60">
              +{raid.amount} 进账
            </span>
            <span className="relative z-10 mt-0.5 text-[10px] font-bold text-amber-200/90">
              当前 {raid.raiderCashAfter}
            </span>
          </div>
        </div>

        <div className="relative z-10 mt-3.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-center text-xs font-extrabold text-amber-100 backdrop-blur-xs">
          <HighlightSelfText text={broadcast.detail} players={players} mySlotId={mySlotId} dark />
        </div>
      </div>
    </div>
  );
}

const CONTROL_STAGE_THEMES: Record<
  ControlEffectKind,
  {
    headerTitle: string;
    centerEmoji: string;
    centerBadge: string;
    outerCls: string;
    glowBg: string;
    ringCls: string;
    shockwaveCls: string;
    pillCls: string;
    centerOrbCls: string;
    targetStamp: string | null;
    targetBoxCls: string;
    detailCls: string;
  }
> = {
  slow_curse: {
    headerTitle: '3D 极寒冰封诅咒',
    centerEmoji: '🧊',
    centerBadge: '❄ 冻结减速',
    outerCls: 'border-cyan-400/80 bg-gradient-to-b from-slate-950/96 via-cyan-950/92 to-slate-950/96 shadow-[0_26px_70px_rgba(6,182,212,0.45)]',
    glowBg: 'radial-gradient(circle, rgba(34,211,238,0.58) 0%, rgba(14,116,144,0.34) 55%, transparent 75%)',
    ringCls: 'border-cyan-300/60 shadow-[0_0_32px_rgba(34,211,238,0.45)]',
    shockwaveCls: 'border-cyan-300/90 shadow-[0_0_40px_rgba(34,211,238,0.9)]',
    pillCls: 'border-cyan-300/60 bg-gradient-to-r from-cyan-600 to-sky-600',
    centerOrbCls: 'border-cyan-100 bg-gradient-to-br from-cyan-400 via-sky-500 to-blue-600 shadow-[0_0_32px_rgba(34,211,238,0.9)]',
    targetStamp: '🧊 冰封 ≤2步',
    targetBoxCls: 'animate-battle-loser-3d border-cyan-400/70 bg-gradient-to-b from-cyan-950/80 via-slate-900/90 to-slate-950/95',
    detailCls: 'text-cyan-100',
  },
  freeze_turn: {
    headerTitle: '3D 禁足锁链封印',
    centerEmoji: '🔒',
    centerBadge: '⛓ 强行禁动',
    outerCls: 'border-orange-400/80 bg-gradient-to-b from-slate-950/96 via-orange-950/92 to-zinc-950/96 shadow-[0_26px_70px_rgba(249,115,22,0.48)]',
    glowBg: 'radial-gradient(circle, rgba(251,146,60,0.58) 0%, rgba(225,29,72,0.34) 55%, transparent 75%)',
    ringCls: 'border-orange-300/60 shadow-[0_0_32px_rgba(249,115,22,0.45)]',
    shockwaveCls: 'border-orange-400/90 shadow-[0_0_40px_rgba(249,115,22,0.9)]',
    pillCls: 'border-orange-300/60 bg-gradient-to-r from-orange-600 to-rose-600',
    centerOrbCls: 'border-amber-100 bg-gradient-to-br from-orange-500 via-amber-500 to-red-600 shadow-[0_0_32px_rgba(249,115,22,0.95)]',
    targetStamp: '🔒 禁足停 1 轮',
    targetBoxCls: 'animate-battle-loser-3d border-orange-400/70 bg-gradient-to-b from-orange-950/80 via-zinc-900/90 to-zinc-950/95',
    detailCls: 'text-orange-100',
  },
  swap_position: {
    headerTitle: '3D 时空星轨换位',
    centerEmoji: '🔄',
    centerBadge: '⇄ 空间置换',
    outerCls: 'border-indigo-400/80 bg-gradient-to-b from-slate-950/96 via-indigo-950/92 to-slate-950/96 shadow-[0_26px_70px_rgba(99,102,241,0.48)]',
    glowBg: 'radial-gradient(circle, rgba(129,140,248,0.58) 0%, rgba(168,85,247,0.34) 55%, transparent 75%)',
    ringCls: 'border-indigo-300/60 shadow-[0_0_32px_rgba(129,140,248,0.45)]',
    shockwaveCls: 'border-indigo-300/90 shadow-[0_0_40px_rgba(129,140,248,0.9)]',
    pillCls: 'border-indigo-300/60 bg-gradient-to-r from-indigo-600 to-violet-600',
    centerOrbCls: 'border-indigo-100 bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-600 shadow-[0_0_32px_rgba(129,140,248,0.95)]',
    targetStamp: null,
    targetBoxCls: 'animate-battle-right-3d border-indigo-400/65 bg-slate-900/85',
    detailCls: 'text-indigo-100',
  },
  banish_loop: {
    headerTitle: '3D 深渊魔鬼放逐',
    centerEmoji: '😈',
    centerBadge: '🌀 打入转盘',
    outerCls: 'border-purple-400/80 bg-gradient-to-b from-slate-950/96 via-purple-950/92 to-rose-950/96 shadow-[0_26px_70px_rgba(168,85,247,0.5)]',
    glowBg: 'radial-gradient(circle, rgba(192,132,252,0.58) 0%, rgba(225,29,72,0.36) 55%, transparent 75%)',
    ringCls: 'border-purple-300/60 shadow-[0_0_32px_rgba(168,85,247,0.48)]',
    shockwaveCls: 'border-purple-400/90 shadow-[0_0_40px_rgba(192,132,252,0.92)]',
    pillCls: 'border-purple-300/60 bg-gradient-to-r from-purple-600 to-rose-600',
    centerOrbCls: 'border-purple-100 bg-gradient-to-br from-purple-500 via-fuchsia-600 to-rose-600 shadow-[0_0_32px_rgba(192,132,252,0.95)]',
    targetStamp: '😈 坠入魔鬼转盘',
    targetBoxCls: 'animate-battle-loser-3d border-purple-400/70 bg-gradient-to-b from-purple-950/80 via-slate-900/90 to-zinc-950/95',
    detailCls: 'text-purple-100',
  },
  fate_bond: {
    headerTitle: '3D 福祸相依契约缔结',
    centerEmoji: '🤝',
    centerBadge: '⚡ 命运绑定',
    outerCls: 'border-amber-400/80 bg-gradient-to-b from-slate-950/96 via-amber-950/90 to-rose-950/95 shadow-[0_26px_70px_rgba(245,158,11,0.45)]',
    glowBg: 'radial-gradient(circle, rgba(251,191,36,0.55) 0%, rgba(244,63,94,0.32) 55%, transparent 75%)',
    ringCls: 'border-amber-300/60 shadow-[0_0_32px_rgba(251,191,36,0.45)]',
    shockwaveCls: 'border-amber-300/90 shadow-[0_0_40px_rgba(251,191,36,0.9)]',
    pillCls: 'border-amber-300/60 bg-gradient-to-r from-amber-500 to-rose-500',
    centerOrbCls: 'border-amber-100 bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 shadow-[0_0_32px_rgba(251,191,36,0.95)]',
    targetStamp: '🤝 契约同进退',
    targetBoxCls: 'animate-battle-right-3d border-amber-400/70 bg-gradient-to-b from-amber-950/75 via-slate-900/90 to-slate-950/95',
    detailCls: 'text-amber-100',
  },
};

/** 3D 控场诅咒与空间位移大舞台（寒冰减速 / 禁足封锁 / 移形换影 / 放逐魔鬼转盘） */
function ControlEffectStage3D({
  broadcast,
  effect,
  players,
  mySlotId = null,
}: {
  broadcast: PublicBroadcast;
  effect: ControlEffectSummary;
  players: GameState['players'];
  mySlotId?: string | null;
}) {
  const theme = CONTROL_STAGE_THEMES[effect.kind];
  const actorPlayer = players.find((p) => p.id === broadcast.actorId);
  const targetPlayer = players.find((p) => p.id === effect.targetId);
  const isSwap = effect.kind === 'swap_position';

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-50 flex justify-center px-3 sm:top-16">
      <div
        className={`animate-arena-enter-3d preserve-3d relative w-full max-w-[540px] overflow-hidden rounded-[28px] border-2 px-4 pt-3.5 pb-4 text-white backdrop-blur-xl sm:px-6 sm:pt-4 sm:pb-5 ${theme.outerCls}`}
        style={{ perspective: '1200px' }}
      >
        <div
          className="pointer-events-none absolute inset-x-10 -top-12 h-32 rounded-full opacity-55 blur-2xl"
          style={{ background: theme.glowBg }}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-7 flex justify-center opacity-55">
          <div className={`animate-arena-spin-3d h-44 w-44 rounded-full border-2 border-dashed ${theme.ringCls}`} />
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-10 flex justify-center">
          <div className={`animate-battle-shockwave-3d h-36 w-36 rounded-full border-4 ${theme.shockwaveCls}`} />
        </div>

        {/* 顶栏 */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-black tracking-wide text-white shadow-md ${theme.pillCls}`}>
            {effect.kind === 'slow_curse' ? (
              <Snowflake className="h-3.5 w-3.5" />
            ) : effect.kind === 'freeze_turn' ? (
              <Lock className="h-3.5 w-3.5" />
            ) : effect.kind === 'swap_position' ? (
              <ArrowLeftRight className="h-3.5 w-3.5" />
            ) : (
              <Zap className="h-3.5 w-3.5" />
            )}
            {theme.headerTitle} · {effect.sourceLabel}
          </span>
          <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 text-[11px] font-black text-white/95">
            {effect.effectBadge}
          </span>
        </div>

        {/* 三段式施法主体与受击目标舞台 */}
        <div
          className="preserve-3d relative z-10 mt-4 flex items-center justify-between gap-2 sm:mt-5 sm:gap-3"
          style={{ perspective: '1100px' }}
        >
          {/* 左侧：施法发起者 */}
          <div className="animate-battle-left-3d preserve-3d relative flex min-w-0 flex-1 flex-col items-center rounded-2xl border-2 border-white/25 bg-slate-900/85 px-2.5 py-3 text-center shadow-lg">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-950 shadow-sm"
              style={{ borderColor: actorPlayer?.color ?? broadcast.actorColor }}
            >
              <PlayerAvatar
                avatarEmoji={actorPlayer?.avatarEmoji ?? broadcast.actorEmoji}
                avatarImage={actorPlayer?.avatarImage ?? broadcast.actorAvatarImage}
                alt={broadcast.actorName}
                className="h-full w-full"
                emojiClassName="text-lg"
              />
            </span>
            <PlayerNameTag
              playerId={broadcast.actorId}
              playerName={broadcast.actorName}
              mySlotId={mySlotId}
              variant="dark"
              className="mt-1.5 max-w-[88px] truncate text-xs font-black text-white"
            />
            <span className="mt-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-slate-200">
              {isSwap && effect.toTileName ? `📍 抵【${effect.toTileName}】` : '⚡ 精准发动'}
            </span>
          </div>

          {/* 中央：3D 核能咒印 / 时空传送门 */}
          <div className="preserve-3d relative z-20 flex shrink-0 flex-col items-center px-1">
            <div className={`animate-shield-deflect-3d flex h-16 w-16 items-center justify-center rounded-2xl border-2 text-white sm:h-18 sm:w-18 ${theme.centerOrbCls}`}>
              <span className="text-3xl leading-none drop-shadow">{theme.centerEmoji}</span>
            </div>
            <div className="mt-1.5 rounded-full bg-slate-950/90 px-2.5 py-0.5 text-[10px] font-black text-white/90 ring-1 ring-white/25">
              {theme.centerBadge}
            </div>
          </div>

          {/* 右侧：中招/互换对象 */}
          <div className={`preserve-3d relative flex min-w-0 flex-1 flex-col items-center overflow-hidden rounded-2xl border-2 px-2.5 py-3 text-center ${theme.targetBoxCls}`}>
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-950 shadow-md"
              style={{ borderColor: targetPlayer?.color ?? effect.targetColor }}
            >
              <PlayerAvatar
                avatarEmoji={targetPlayer?.avatarEmoji ?? effect.targetEmoji}
                avatarImage={targetPlayer?.avatarImage ?? effect.targetAvatarImage}
                alt={effect.targetName}
                className="h-full w-full"
                emojiClassName="text-lg"
              />
            </span>
            <PlayerNameTag
              playerId={effect.targetId}
              playerName={effect.targetName}
              mySlotId={mySlotId}
              variant="dark"
              className="mt-1.5 max-w-[88px] truncate text-xs font-black text-white"
            />
            <span className="mt-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200">
              {isSwap && effect.fromTileName
                ? `📍 抵【${effect.fromTileName}】`
                : effect.kind === 'banish_loop' && effect.fromTileName
                  ? `自【${effect.fromTileName}】流放`
                  : '🎯 已锁定命中'}
            </span>
            {theme.targetStamp && (
              <div className="animate-battle-defeat-stamp pointer-events-none absolute inset-x-1 top-[42%] z-20 flex justify-center">
                <span className="rounded-lg border border-white/75 bg-slate-950/90 px-2 py-0.5 text-[10px] font-black text-white shadow-lg">
                  {theme.targetStamp}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className={`relative z-10 mt-3.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-center text-xs font-extrabold backdrop-blur-xs ${theme.detailCls}`}>
          <HighlightSelfText text={broadcast.detail} players={players} mySlotId={mySlotId} dark />
        </div>
      </div>
    </div>
  );
}

interface BlackMountTierTheme {
  tier: 1 | 2 | 3 | 4;
  badgeText: string;
  tierName: string;
  tierSubText: string;
  shellCls: string;
  glowBg: string;
  ringCls: string;
  badgeCls: string;
  powerPillCls: string;
  cardCls: string;
  cardAnimCls: string;
  avatarFrameCls: string;
  powerGradientCls: string;
  detailCls: string;
  showShockwave: boolean;
  doubleShockwave: boolean;
  showShineSweep: boolean;
  showDivineRays: boolean;
  showCrown: boolean;
  sparkCount: number;
  sparkColorCls: string;
}

function resolveBlackMountTier(power: number): BlackMountTierTheme {
  if (power >= 1000) {
    return {
      tier: 4,
      badgeText: '👑 传说神兽降临',
      tierName: 'T4 · 巅峰传说',
      tierSubText: '天地变色 · 震慑全场',
      shellCls:
        'border-amber-300/90 bg-gradient-to-b from-slate-950/96 via-amber-950/92 to-slate-950/97 shadow-[0_28px_80px_rgba(251,191,36,0.58)]',
      glowBg:
        'radial-gradient(circle, rgba(251,191,36,0.72) 0%, rgba(245,158,11,0.36) 55%, transparent 78%)',
      ringCls: 'border-amber-300/75 shadow-[0_0_40px_rgba(251,191,36,0.55)]',
      badgeCls: 'border-amber-200/70 bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-500 text-slate-950',
      powerPillCls: 'border-amber-300/75 bg-amber-500/25 text-amber-200',
      cardCls:
        'border-amber-300 bg-gradient-to-b from-amber-500/35 via-slate-900/95 to-amber-950/95 shadow-[0_20px_42px_rgba(251,191,36,0.52)] ring-2 ring-amber-300/70',
      cardAnimCls: 'animate-mount-mythic-3d',
      avatarFrameCls: 'border-amber-300 bg-gradient-to-b from-amber-50 via-white to-amber-100 ring-2 ring-amber-300/80',
      powerGradientCls: 'from-amber-100 via-yellow-300 to-orange-200 drop-shadow-[0_4px_14px_rgba(251,191,36,0.7)]',
      detailCls: 'text-amber-100',
      showShockwave: true,
      doubleShockwave: true,
      showShineSweep: true,
      showDivineRays: true,
      showCrown: true,
      sparkCount: 6,
      sparkColorCls: 'text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.95)]',
    };
  }
  if (power >= 700) {
    return {
      tier: 3,
      badgeText: '🔥 巨兽威压觉醒',
      tierName: 'T3 · 狂怒巨兽',
      tierSubText: '重装轰鸣 · 强力压制',
      shellCls:
        'border-fuchsia-400/85 bg-gradient-to-b from-slate-950/96 via-purple-950/92 to-slate-950/96 shadow-[0_26px_72px_rgba(192,38,211,0.5)]',
      glowBg:
        'radial-gradient(circle, rgba(217,70,239,0.62) 0%, rgba(147,51,234,0.34) 55%, transparent 76%)',
      ringCls: 'border-fuchsia-300/70 shadow-[0_0_34px_rgba(217,70,239,0.45)]',
      badgeCls: 'border-fuchsia-300/65 bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white',
      powerPillCls: 'border-fuchsia-300/60 bg-fuchsia-500/25 text-fuchsia-100',
      cardCls:
        'border-fuchsia-300/90 bg-gradient-to-b from-fuchsia-500/30 via-slate-900/95 to-purple-950/95 shadow-[0_18px_36px_rgba(217,70,239,0.45)]',
      cardAnimCls: 'animate-mount-titan-3d',
      avatarFrameCls: 'border-fuchsia-300 bg-gradient-to-b from-white to-fuchsia-50',
      powerGradientCls: 'from-fuchsia-200 via-pink-200 to-amber-200 drop-shadow-[0_4px_12px_rgba(217,70,239,0.55)]',
      detailCls: 'text-fuchsia-100',
      showShockwave: true,
      doubleShockwave: false,
      showShineSweep: true,
      showDivineRays: false,
      showCrown: false,
      sparkCount: 4,
      sparkColorCls: 'text-fuchsia-300 drop-shadow-[0_0_6px_rgba(217,70,239,0.9)]',
    };
  }
  if (power >= 450) {
    return {
      tier: 2,
      badgeText: '⚔️ 精锐战兽出阵',
      tierName: 'T2 · 精锐战将',
      tierSubText: '战意凝锋 · 蓄势待发',
      shellCls:
        'border-sky-400/80 bg-gradient-to-b from-slate-950/95 via-sky-950/92 to-slate-950/96 shadow-[0_24px_64px_rgba(14,165,233,0.42)]',
      glowBg:
        'radial-gradient(circle, rgba(56,189,248,0.55) 0%, rgba(37,99,235,0.28) 55%, transparent 75%)',
      ringCls: 'border-sky-300/60 shadow-[0_0_26px_rgba(56,189,248,0.38)]',
      badgeCls: 'border-sky-300/60 bg-gradient-to-r from-sky-600 to-indigo-600 text-white',
      powerPillCls: 'border-sky-300/60 bg-sky-500/20 text-sky-100',
      cardCls:
        'border-sky-300/85 bg-gradient-to-b from-sky-500/25 via-slate-900/95 to-sky-950/95 shadow-[0_14px_28px_rgba(56,189,248,0.38)]',
      cardAnimCls: 'animate-mount-elite-3d',
      avatarFrameCls: 'border-sky-300 bg-gradient-to-b from-white to-sky-50',
      powerGradientCls: 'from-sky-200 via-cyan-200 to-white drop-shadow-[0_3px_10px_rgba(56,189,248,0.5)]',
      detailCls: 'text-sky-100',
      showShockwave: false,
      doubleShockwave: false,
      showShineSweep: false,
      showDivineRays: false,
      showCrown: false,
      sparkCount: 2,
      sparkColorCls: 'text-sky-300',
    };
  }
  return {
    tier: 1,
    badgeText: '🌿 轻骑换乘',
    tierName: 'T1 · 轻量巡游',
    tierSubText: '轻盈换装 · 稳步前行',
    shellCls:
      'border-teal-400/70 bg-gradient-to-b from-slate-950/95 via-slate-900/94 to-teal-950/92 shadow-[0_20px_50px_rgba(20,184,166,0.3)]',
    glowBg:
      'radial-gradient(circle, rgba(45,212,191,0.4) 0%, rgba(15,118,110,0.2) 55%, transparent 75%)',
    ringCls: 'border-teal-300/45',
    badgeCls: 'border-teal-300/50 bg-gradient-to-r from-teal-600 to-emerald-600 text-white',
    powerPillCls: 'border-teal-300/50 bg-teal-500/20 text-teal-100',
    cardCls:
      'border-teal-300/75 bg-gradient-to-b from-teal-500/18 via-slate-900/95 to-slate-950/95 shadow-[0_10px_22px_rgba(20,184,166,0.28)]',
    cardAnimCls: 'animate-mount-light-3d',
    avatarFrameCls: 'border-teal-300/80 bg-gradient-to-b from-white to-teal-50',
    powerGradientCls: 'from-teal-100 via-emerald-200 to-white',
    detailCls: 'text-teal-100',
    showShockwave: false,
    doubleShockwave: false,
    showShineSweep: false,
    showDivineRays: false,
    showCrown: false,
    sparkCount: 0,
    sparkColorCls: 'text-teal-200',
  };
}

/** 黑星换乘 3D 舞台：根据新坐骑实战攻击力呈献 T1~T4 逐级升级的 3D 特效与新旧坐骑对照 */
function BlackMountStage3D({
  broadcast,
  mount,
  players,
  mySlotId = null,
}: {
  broadcast: PublicBroadcast;
  mount: MountSwitchSummary;
  players: GameState['players'];
  mySlotId?: string | null;
}) {
  const actor = players.find((p) => p.id === broadcast.actorId);
  const theme = resolveBlackMountTier(mount.newPower);
  const newDef = getAnimalDef(mount.newAnimalId);
  const hasPrev = Boolean(mount.prevAnimalId && mount.prevAnimalName);
  const animatedNewPower = useAnimatedCounter(mount.prevPower ?? 0, mount.newPower, 900);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-50 flex justify-center px-3 sm:top-16">
      <div
        className={`animate-arena-enter-3d preserve-3d relative w-full max-w-[540px] overflow-hidden rounded-[28px] border-2 px-4 pt-3.5 pb-4 text-white backdrop-blur-xl sm:px-6 sm:pt-4 sm:pb-5 ${theme.shellCls}`}
        style={{ perspective: '1200px' }}
      >
        {/* 顶层聚光背景 */}
        <div
          className="pointer-events-none absolute inset-x-8 -top-12 h-32 rounded-full opacity-60 blur-2xl"
          style={{ background: theme.glowBg }}
        />

        {/* 旋转法阵星环 */}
        <div className="pointer-events-none absolute inset-x-0 bottom-7 flex justify-center opacity-50">
          <div
            className={`h-44 w-44 rounded-full border-2 border-dashed ${theme.ringCls} ${
              theme.tier >= 3 ? 'animate-power-altar-3d' : 'animate-arena-spin-3d'
            }`}
          />
        </div>

        {/* T3/T4 扩散冲击波 */}
        {theme.showShockwave && (
          <div className="pointer-events-none absolute inset-x-0 bottom-10 flex justify-center">
            <div
              className={`animate-battle-shockwave-3d h-36 w-36 rounded-full border-4 ${
                theme.tier === 4
                  ? 'border-amber-300/95 shadow-[0_0_46px_rgba(251,191,36,0.95)]'
                  : 'border-fuchsia-300/90 shadow-[0_0_36px_rgba(217,70,239,0.85)]'
              }`}
            />
          </div>
        )}
        {theme.doubleShockwave && (
          <div className="pointer-events-none absolute inset-x-0 bottom-10 flex justify-center">
            <div
              className="animate-battle-shockwave-3d h-44 w-44 rounded-full border-2 border-yellow-200/80"
              style={{ animationDelay: '0.18s' }}
            />
          </div>
        )}

        {/* 顶栏玩家与强度徽章 */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-950 shadow-sm"
              style={{ borderColor: actor?.color ?? broadcast.actorColor }}
            >
              <PlayerAvatar
                avatarEmoji={actor?.avatarEmoji ?? broadcast.actorEmoji}
                avatarImage={actor?.avatarImage ?? broadcast.actorAvatarImage}
                alt={actor?.name ?? broadcast.actorName}
                className="h-full w-full"
                emojiClassName="text-sm"
              />
            </span>
            <PlayerNameTag
              playerId={broadcast.actorId}
              playerName={actor?.name ?? broadcast.actorName}
              mySlotId={mySlotId}
              variant="dark"
              className="text-xs font-black text-white"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-black shadow-md ${theme.badgeCls}`}
            >
              {theme.badgeText}
            </span>
            <span
              className={`hidden rounded-full border px-2 py-0.5 text-[10px] font-black sm:inline-flex ${theme.powerPillCls}`}
            >
              {theme.tierName}
            </span>
          </div>
        </div>

        {/* 中央 3D 换乘舞台 */}
        <div
          className="preserve-3d relative z-10 mt-4 flex items-center justify-center gap-3 sm:gap-5"
          style={{ perspective: '1100px' }}
        >
          {/* 若存在旧坐骑：左侧旧坐骑退场对照 */}
          {hasPrev && mount.prevAnimalId && (
            <>
              <div className="animate-mount-old-exit-3d preserve-3d flex flex-col items-center rounded-2xl border border-slate-500/40 bg-slate-900/75 px-3 py-2 text-center">
                <span className="mb-1 rounded bg-slate-700/80 px-1.5 py-0.5 text-[9px] font-bold text-slate-300">
                  换下旧骑
                </span>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-500/50 bg-slate-200/90 sm:h-12 sm:w-12">
                  <AnimalAvatar
                    animalId={mount.prevAnimalId}
                    className="h-9 w-9 sm:h-10 sm:w-10"
                    emojiClassName="text-2xl"
                  />
                </div>
                <div className="mt-1 max-w-[74px] truncate text-[11px] font-bold text-slate-300">
                  {mount.prevAnimalName}
                </div>
                {mount.prevPower !== undefined && (
                  <div className="text-[10px] font-semibold text-slate-400 line-through">
                    攻 {mount.prevPower}
                  </div>
                )}
              </div>

              <div className="flex flex-col items-center">
                <div className="animate-steal-beam flex items-center gap-0.5 text-amber-300">
                  <ArrowRight className="h-4 w-4" />
                  {theme.tier >= 3 && <ArrowRight className="-ml-2 h-4 w-4" />}
                </div>
                <span className="mt-0.5 text-[9px] font-black text-slate-300">换乘</span>
              </div>
            </>
          )}

          {/* 新坐骑 3D 主卡（按强度应用不同入场动效、射线、流光、皇冠与粒子） */}
          <div className="preserve-3d relative">
            {theme.showDivineRays && (
              <div
                className="animate-battle-winner-rays pointer-events-none absolute -inset-6 -z-10 rounded-full opacity-75 blur-md"
                style={{
                  background:
                    'conic-gradient(from 0deg, rgba(251,191,36,0.6) 0deg, transparent 45deg, rgba(253,224,71,0.5) 90deg, transparent 135deg, rgba(245,158,11,0.6) 180deg, transparent 225deg, rgba(254,240,138,0.5) 270deg, transparent 315deg, rgba(251,191,36,0.6) 360deg)',
                }}
              />
            )}

            {theme.sparkCount > 0 &&
              WINNER_SPARKLES.slice(0, theme.sparkCount).map((sp, i) => (
                <span
                  key={i}
                  className={`animate-battle-winner-star pointer-events-none absolute z-30 ${theme.sparkColorCls}`}
                  style={{
                    left: sp.left,
                    top: sp.top,
                    animationDelay: sp.delay,
                    fontSize: `${sp.size}px`,
                    ['--sx' as string]: sp.sx,
                  }}
                >
                  ✦
                </span>
              ))}

            <div
              className={`${theme.cardAnimCls} preserve-3d relative flex flex-col items-center overflow-hidden rounded-2xl border-2 px-4 py-3 ${theme.cardCls}`}
            >
              {theme.showShineSweep && (
                <div
                  className="animate-battle-winner-shine pointer-events-none absolute inset-y-0 left-0 z-10 w-1/2"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.4) 50%, transparent 100%)',
                  }}
                />
              )}

              {theme.showCrown && (
                <div className="animate-battle-crown-slam relative z-20 mb-0.5 flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-300 to-yellow-200 px-2 py-0.5 text-[10px] font-black text-slate-950 shadow">
                  <Crown className="h-3 w-3" /> 神兽御驾
                </div>
              )}

              <div
                className={`relative z-10 flex h-15 w-15 items-center justify-center rounded-2xl border-2 shadow-[0_12px_24px_rgba(0,0,0,0.48)] sm:h-17 sm:w-17 ${theme.avatarFrameCls}`}
              >
                <AnimalAvatar
                  animalId={mount.newAnimalId}
                  className="h-13 w-13 sm:h-15 sm:w-15"
                  emojiClassName="text-4xl"
                />
              </div>
              <div className="relative z-10 mt-1.5 text-sm font-black text-white">
                {mount.newAnimalName}
              </div>
              <div className="relative z-10 text-[10px] font-bold text-slate-300">
                防 {newDef.defense} · {theme.tierSubText}
              </div>
            </div>
          </div>

          {/* 右侧 3D 战力数值跃升显示 */}
          <div className="flex flex-col items-start">
            <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-black ${theme.powerPillCls}`}>
              出战总攻
            </span>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <Swords className="h-4 w-4 text-rose-400" />
              <span
                className={`bg-gradient-to-r bg-clip-text text-3xl font-black tracking-tight text-transparent ${theme.powerGradientCls}`}
              >
                {animatedNewPower}
              </span>
            </div>
            {mount.prevPower !== undefined && mount.newPower !== mount.prevPower && (
              <div
                className={`mt-1 text-[11px] font-black ${
                  mount.newPower > mount.prevPower ? 'text-emerald-300' : 'text-amber-200'
                }`}
              >
                {mount.newPower > mount.prevPower
                  ? `▲ 较原坐骑 +${mount.newPower - mount.prevPower}`
                  : `▼ 较原坐骑 ${mount.newPower - mount.prevPower}`}
              </div>
            )}
          </div>
        </div>

        <div
          className={`relative z-10 mt-3 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-center text-xs font-extrabold backdrop-blur-xs ${theme.detailCls}`}
        >
          <HighlightSelfText text={broadcast.detail} players={players} mySlotId={mySlotId} dark />
        </div>
      </div>
    </div>
  );
}

export function PublicBroadcastOverlay({
  broadcast,
  players,
  mySlotId = null,
  teamMode,
}: PublicBroadcastOverlayProps) {
  if (!broadcast) return null;

  // 0. 固定组队 2v2 合体技全屏必杀技大舞台（优先级最高，确保充满全屏与三种差异化氛围）
  if (broadcast.teamBondUltimateSummary) {
    return (
      <TeamBondUltimateStage
        broadcast={broadcast}
        ultimate={broadcast.teamBondUltimateSummary}
        players={players}
        mySlotId={mySlotId}
      />
    );
  }

  // 1. 红星 VS 3D 动物擂台决斗专属舞台
  if (broadcast.battleSummary) {
    return (
      <BattleStage3D
        broadcast={broadcast}
        battle={broadcast.battleSummary}
        players={players}
        mySlotId={mySlotId}
        teamMode={teamMode}
      />
    );
  }

  // 2. 绿星 / 奇遇卡 3D 攻击力觉醒专属舞台
  if (broadcast.powerUpSummary) {
    return (
      <PowerUpStage3D
        broadcast={broadcast}
        powerUp={broadcast.powerUpSummary}
        players={players}
        mySlotId={mySlotId}
      />
    );
  }

  // 3. 蓝星 / 黄星 3D 掠夺/强收动物大事件舞台
  if (broadcast.stealAnimalSummary) {
    return (
      <StealAnimalStage3D
        broadcast={broadcast}
        steal={broadcast.stealAnimalSummary}
        players={players}
        mySlotId={mySlotId}
      />
    );
  }

  // 4. 断魂兽崖 / 奇遇灾厄 3D 坐骑陨落大事件舞台
  if (broadcast.killMountSummary) {
    return (
      <KillMountStage3D
        broadcast={broadcast}
        killMount={broadcast.killMountSummary}
        players={players}
        mySlotId={mySlotId}
      />
    );
  }

  // 5. 无懈可击 3D 护盾弹反大事件舞台
  if (broadcast.nullifySummary) {
    return (
      <NullifyCounterStage3D
        broadcast={broadcast}
        nullify={broadcast.nullifySummary}
        players={players}
        mySlotId={mySlotId}
      />
    );
  }

  // 6. 劫富掠夺令 / 点名征税 3D 金库掠夺大事件舞台
  if (broadcast.cashRaidSummary) {
    return (
      <CashRaidStage3D
        broadcast={broadcast}
        raid={broadcast.cashRaidSummary}
        players={players}
        mySlotId={mySlotId}
      />
    );
  }

  // 7. 寒冰减速 / 禁足封锁 / 移形换影 / 放逐魔鬼 3D 控场与位移大事件舞台
  if (broadcast.controlEffectSummary) {
    return (
      <ControlEffectStage3D
        broadcast={broadcast}
        effect={broadcast.controlEffectSummary}
        players={players}
        mySlotId={mySlotId}
      />
    );
  }

  // 8. 黑星换乘 3D 强度分级展示舞台（T1 轻骑 ~ T4 传说神兽逐级特效）
  if (broadcast.mountSwitchSummary) {
    return (
      <BlackMountStage3D
        broadcast={broadcast}
        mount={broadcast.mountSwitchSummary}
        players={players}
        mySlotId={mySlotId}
      />
    );
  }

  // 9. 其他全局大事播报（他人抽卡、进出监狱、走出转盘、破产等）
  const toneBorder =
    broadcast.tone === 'bad'
      ? 'border-rose-400 from-rose-50/95 via-white/95 to-amber-50/95'
      : broadcast.tone === 'good'
        ? 'border-emerald-400 from-emerald-50/95 via-white/95 to-amber-50/95'
        : broadcast.tone === 'chance'
          ? 'border-violet-400 from-violet-50/95 via-white/95 to-amber-50/95'
          : 'border-amber-300 from-amber-50/95 via-white/95 to-slate-50/95';

  const badgeBg =
    broadcast.tone === 'bad'
      ? 'bg-rose-600'
      : broadcast.tone === 'good'
        ? 'bg-emerald-600'
        : broadcast.tone === 'chance'
          ? 'bg-violet-600'
          : 'bg-slate-700';

  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-3 sm:top-20">
      <div
        className={`relative flex w-full max-w-md items-center justify-between gap-3 rounded-3xl border-[3px] bg-gradient-to-br px-4 py-3 shadow-2xl backdrop-blur-md ${toneBorder}`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] bg-white shadow-sm"
            style={{ borderColor: broadcast.actorColor }}
          >
            <PlayerAvatar
              avatarEmoji={broadcast.actorEmoji}
              avatarImage={broadcast.actorAvatarImage}
              alt={broadcast.actorName}
              className="h-full w-full"
              emojiClassName="text-xl"
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <PlayerNameTag
                playerId={broadcast.actorId}
                playerName={broadcast.actorName}
                mySlotId={mySlotId}
                className="text-xs font-black text-slate-900"
              />
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-black text-white ${badgeBg}`}>
                {broadcast.title}
              </span>
            </div>
            <div className="mt-1 text-xs leading-snug font-bold text-slate-700">
              <HighlightSelfText text={broadcast.detail} players={players} mySlotId={mySlotId} />
            </div>
          </div>
        </div>

        {broadcast.animalId && (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-200 bg-white shadow-xs">
            <AnimalAvatar
              animalId={broadcast.animalId}
              className="h-10 w-10"
              emojiClassName="text-2xl"
            />
          </div>
        )}
      </div>
    </div>
  );
}
