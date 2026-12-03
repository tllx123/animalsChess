import { useEffect, useState } from 'react';
import {
  getAnimalDef,
  type GameState,
  type KillMountSummary,
  type LastStepResult,
  type PowerUpSummary,
  type PublicBroadcast,
  type StealAnimalSummary,
} from '@animal-monopoly/shared';
import { ArrowRight, Crown, Flame, Skull, Sparkles, Swords, TrendingDown, Zap } from 'lucide-react';
import { AnimalAvatar } from './AnimalAvatar';
import { PlayerAvatar } from './PlayerAvatar';
import { HighlightSelfText, PlayerNameTag } from '../utils/playerView';

interface PublicBroadcastOverlayProps {
  broadcast: PublicBroadcast | null;
  players: GameState['players'];
  mySlotId?: string | null;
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

/** 3D 兽王擂台对决舞台 */
function BattleStage3D({
  broadcast,
  battle,
  players,
  mySlotId = null,
}: {
  broadcast: PublicBroadcast;
  battle: NonNullable<LastStepResult['battleSummary']>;
  players: GameState['players'];
  mySlotId?: string | null;
}) {
  const attacker = players.find((p) => p.id === battle.attackerId);
  const defender = players.find((p) => p.id === battle.defenderId);
  const atkDef = getAnimalDef(battle.attackerAnimalId);
  const defDef = getAnimalDef(battle.defenderAnimalId);
  const isTie = battle.winnerId === null;
  const attackerWon = battle.winnerId === battle.attackerId;
  const defenderWon = battle.winnerId === battle.defenderId;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-50 flex justify-center px-3 sm:top-16">
      <div
        className="animate-arena-enter-3d preserve-3d relative w-full max-w-[540px] overflow-hidden rounded-[28px] border-2 border-amber-400/75 bg-gradient-to-b from-slate-950/95 via-rose-950/92 to-slate-950/96 px-4 pt-3.5 pb-4 text-white shadow-[0_26px_70px_rgba(190,18,60,0.45)] backdrop-blur-xl sm:px-6 sm:pt-4 sm:pb-5"
        style={{ perspective: '1200px' }}
      >
        {/* 顶层聚光氛围灯 & 3D 舞台透视旋转光环底座 */}
        <div
          className="pointer-events-none absolute inset-x-10 -top-12 h-32 rounded-full opacity-55 blur-2xl"
          style={{
            background:
              'radial-gradient(circle, rgba(251,191,36,0.55) 0%, rgba(244,63,94,0.35) 55%, transparent 75%)',
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-8 flex justify-center opacity-50">
          <div className="animate-arena-spin-3d h-44 w-44 rounded-full border-2 border-dashed border-amber-400/55 shadow-[0_0_32px_rgba(245,158,11,0.38)]" />
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-10 flex justify-center">
          <div className="animate-battle-shockwave-3d h-36 w-36 rounded-full border-4 border-rose-400/90 shadow-[0_0_40px_rgba(251,113,133,0.9)]" />
        </div>

        {/* 顶部标题栏 */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/50 bg-gradient-to-r from-rose-600 to-amber-600 px-3 py-0.5 text-[11px] font-black tracking-wide text-white shadow-md">
            <Swords className="h-3.5 w-3.5" /> 3D 兽王擂台对决
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-black ${
              isTie
                ? 'border-slate-500/60 bg-slate-800/80 text-slate-200'
                : 'border-amber-300/60 bg-amber-500/20 text-amber-200'
            }`}
          >
            {isTie ? '🤝 旗鼓相当 · 各自归位' : '🏆 胜者夺走败者坐骑！'}
          </span>
        </div>

        {/* 3D 对撞主舞台 */}
        <div
          className="preserve-3d relative z-10 mt-5 flex items-center justify-between gap-2 px-1.5 sm:mt-6 sm:gap-3 sm:px-2.5"
          style={{ perspective: '1100px' }}
        >
          {/* 进攻方 3D 立牌 */}
          <div className={`preserve-3d min-w-0 flex-1 ${attackerWon ? 'animate-battle-winner-3d' : defenderWon ? 'animate-battle-loser-3d' : ''}`}>
            <div
              className={`animate-battle-left-3d preserve-3d relative flex flex-col items-center rounded-2xl border-2 px-2.5 py-2.5 text-center transition-all ${
                attackerWon
                  ? 'border-amber-300 bg-gradient-to-b from-amber-500/25 via-slate-900/90 to-amber-950/90 shadow-[0_14px_30px_rgba(251,191,36,0.35)]'
                  : isTie
                    ? 'border-slate-500/70 bg-slate-900/85'
                    : 'border-rose-500/45 bg-slate-900/75'
              }`}
            >
              {attackerWon && (
                <div className="absolute -top-2.5 right-2 z-20 flex items-center gap-0.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 px-2 py-0.5 text-[10px] font-black text-slate-950 shadow-lg">
                  <Crown className="h-3 w-3" /> 胜者
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-950 shadow-sm"
                  style={{ borderColor: attacker?.color ?? '#F43F5E' }}
                >
                  <PlayerAvatar
                    avatarEmoji={attacker?.avatarEmoji ?? broadcast.actorEmoji}
                    avatarImage={attacker?.avatarImage ?? broadcast.actorAvatarImage}
                    alt={attacker?.name ?? broadcast.actorName}
                    className="h-full w-full"
                    emojiClassName="text-sm"
                  />
                </span>
                <PlayerNameTag
                  playerId={attacker?.id ?? battle.attackerId}
                  playerName={attacker?.name ?? broadcast.actorName}
                  mySlotId={mySlotId}
                  variant="dark"
                  className="max-w-[82px] truncate text-xs font-black text-white"
                />
              </div>

              <div
                className="mt-2 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/60 bg-gradient-to-b from-white to-amber-50 shadow-[0_10px_22px_rgba(0,0,0,0.45)] sm:h-16 sm:w-16"
                style={{ transform: 'translateZ(10px)' }}
              >
                <AnimalAvatar animalId={atkDef.id} className="h-12 w-12 sm:h-13 sm:w-13" emojiClassName="text-3xl" />
              </div>

              <div className="mt-1.5 text-xs font-black text-amber-100">{atkDef.name}</div>
              <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-rose-500/25 px-2.5 py-0.5 text-[11px] font-black text-rose-200 ring-1 ring-rose-400/50">
                <Flame className="h-3 w-3 text-amber-300" /> 攻 {battle.attackerPower}
              </div>
              {battle.attackerDice !== undefined && battle.attackerBasePower !== undefined && (
                <div className="mt-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                  {battle.attackerBasePower} + 🎲{battle.attackerDice}(+{battle.attackerDice * 50})
                </div>
              )}
            </div>
          </div>

          {/* 中心 3D 爆发 VS 碰撞核 */}
          <div className="preserve-3d relative z-20 flex shrink-0 flex-col items-center px-0.5">
            <div className="animate-battle-clash-3d flex h-12 w-12 items-center justify-center rounded-full border-2 border-amber-200 bg-gradient-to-br from-rose-500 via-orange-500 to-amber-400 text-sm font-black tracking-tight text-white shadow-[0_0_28px_rgba(251,146,60,0.9)] sm:h-14 sm:w-14 sm:text-base">
              VS
            </div>
            <div className="mt-1.5 rounded-full bg-slate-900/90 px-2 py-0.5 text-[10px] font-black text-amber-300 ring-1 ring-amber-400/40">
              {isTie ? '平局' : attackerWon ? '胜 ▶' : '◀ 胜'}
            </div>
          </div>

          {/* 防守方 3D 立牌 */}
          <div className={`preserve-3d min-w-0 flex-1 ${defenderWon ? 'animate-battle-winner-3d' : attackerWon ? 'animate-battle-loser-3d' : ''}`}>
            <div
              className={`animate-battle-right-3d preserve-3d relative flex flex-col items-center rounded-2xl border-2 px-2.5 py-2.5 text-center transition-all ${
                defenderWon
                  ? 'border-amber-300 bg-gradient-to-b from-amber-500/25 via-slate-900/90 to-amber-950/90 shadow-[0_14px_30px_rgba(251,191,36,0.35)]'
                  : isTie
                    ? 'border-slate-500/70 bg-slate-900/85'
                    : 'border-sky-500/45 bg-slate-900/75'
              }`}
            >
              {defenderWon && (
                <div className="absolute -top-2.5 right-2 z-20 flex items-center gap-0.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 px-2 py-0.5 text-[10px] font-black text-slate-950 shadow-lg">
                  <Crown className="h-3 w-3" /> 胜者
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-slate-950 shadow-sm"
                  style={{ borderColor: defender?.color ?? '#38BDF8' }}
                >
                  <PlayerAvatar
                    avatarEmoji={defender?.avatarEmoji ?? '🐾'}
                    avatarImage={defender?.avatarImage}
                    alt={defender?.name ?? '对手'}
                    className="h-full w-full"
                    emojiClassName="text-sm"
                  />
                </span>
                <PlayerNameTag
                  playerId={defender?.id ?? battle.defenderId}
                  playerName={defender?.name ?? '对手'}
                  mySlotId={mySlotId}
                  variant="dark"
                  className="max-w-[82px] truncate text-xs font-black text-white"
                />
              </div>

              <div
                className="mt-2 flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-300/60 bg-gradient-to-b from-white to-sky-50 shadow-[0_10px_22px_rgba(0,0,0,0.45)] sm:h-16 sm:w-16"
                style={{ transform: 'translateZ(10px)' }}
              >
                <AnimalAvatar animalId={defDef.id} className="h-12 w-12 sm:h-13 sm:w-13" emojiClassName="text-3xl" />
              </div>

              <div className="mt-1.5 text-xs font-black text-sky-100">{defDef.name}</div>
              <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-sky-500/25 px-2.5 py-0.5 text-[11px] font-black text-sky-200 ring-1 ring-sky-400/50">
                <Flame className="h-3 w-3 text-sky-300" /> 攻 {battle.defenderPower}
              </div>
              {battle.defenderDice !== undefined && battle.defenderBasePower !== undefined && (
                <div className="mt-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">
                  {battle.defenderBasePower} + 🎲{battle.defenderDice}(+{battle.defenderDice * 50})
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 底部战报摘要条 */}
        <div className="relative z-10 mt-4 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-center text-xs font-extrabold text-amber-100 backdrop-blur-xs">
          <HighlightSelfText text={broadcast.detail} players={players} mySlotId={mySlotId} dark />
        </div>
      </div>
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
  const hasVictim = Boolean(steal.victimId && steal.victimName);
  const victimPlayer = hasVictim ? players.find((p) => p.id === steal.victimId) : undefined;
  const gainerPlayer = players.find((p) => p.id === broadcast.actorId);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-50 flex justify-center px-3 sm:top-16">
      <div
        className={`animate-arena-enter-3d preserve-3d relative w-full max-w-[540px] overflow-hidden rounded-[28px] border-2 px-4 pt-3.5 pb-4 text-white backdrop-blur-xl sm:px-6 sm:pt-4 sm:pb-5 ${
          isBlue
            ? 'border-sky-400/80 bg-gradient-to-b from-slate-950/95 via-sky-950/92 to-slate-950/96 shadow-[0_26px_70px_rgba(14,165,233,0.45)]'
            : 'border-amber-400/80 bg-gradient-to-b from-slate-950/95 via-amber-950/92 to-slate-950/96 shadow-[0_26px_70px_rgba(245,158,11,0.45)]'
        }`}
        style={{ perspective: '1200px' }}
      >
        {/* 顶层光晕 & 3D 聚能旋环底座 */}
        <div
          className="pointer-events-none absolute inset-x-10 -top-12 h-32 rounded-full opacity-55 blur-2xl"
          style={{
            background: isBlue
              ? 'radial-gradient(circle, rgba(56,189,248,0.6) 0%, rgba(99,102,241,0.3) 55%, transparent 75%)'
              : 'radial-gradient(circle, rgba(251,191,36,0.6) 0%, rgba(245,158,11,0.35) 55%, transparent 75%)',
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-7 flex justify-center opacity-55">
          <div
            className={`animate-arena-spin-3d h-44 w-44 rounded-full border-2 border-dashed ${
              isBlue
                ? 'border-sky-300/60 shadow-[0_0_32px_rgba(56,189,248,0.4)]'
                : 'border-amber-300/60 shadow-[0_0_32px_rgba(251,191,36,0.4)]'
            }`}
          />
        </div>

        {/* 顶栏徽章 */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-black tracking-wide text-white shadow-md ${
              isBlue
                ? 'border-sky-300/55 bg-gradient-to-r from-sky-600 to-indigo-600'
                : 'border-amber-300/55 bg-gradient-to-r from-amber-500 to-orange-600'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            {hasVictim ? '3D 重大掠夺事件' : '3D 疾风奇遇收服'} · {steal.sourceLabel}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-black ${
              steal.paidPrice === 0
                ? 'border-emerald-300/60 bg-emerald-500/25 text-emerald-200'
                : 'border-amber-300/60 bg-amber-500/25 text-amber-200'
            }`}
          >
            {steal.paidPrice === 0 ? '⚡ 零成本强夺' : `💰 半价强买 ${steal.paidPrice}`}
          </span>
        </div>

        {/* 三段式 3D 夺兽移主主舞台 */}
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
              style={{ borderColor: broadcast.actorColor }}
            >
              <PlayerAvatar
                avatarEmoji={broadcast.actorEmoji}
                avatarImage={broadcast.actorAvatarImage}
                alt={broadcast.actorName}
                className="h-full w-full"
                emojiClassName="text-sm"
              />
            </span>
            <PlayerNameTag
              playerId={broadcast.actorId}
              playerName={broadcast.actorName}
              mySlotId={mySlotId}
              variant="dark"
              className="text-xs font-black text-rose-100"
            />
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/60 bg-gradient-to-r from-rose-600 to-red-700 px-3 py-0.5 text-[11px] font-black text-white shadow-md">
            <Skull className="h-3.5 w-3.5" /> 3D 坐骑陨落 · {killMount.sourceLabel}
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
              💀 骑行战兽失去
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
                : '🐾 当前暂变为未骑行状态'}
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

export function PublicBroadcastOverlay({
  broadcast,
  players,
  mySlotId = null,
}: PublicBroadcastOverlayProps) {
  if (!broadcast) return null;

  // 1. 红星 VS 3D 动物擂台决斗专属舞台
  if (broadcast.battleSummary) {
    return (
      <BattleStage3D
        broadcast={broadcast}
        battle={broadcast.battleSummary}
        players={players}
        mySlotId={mySlotId}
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

  // 5. 其他全局大事播报（黑星换乘、他人抽卡、进出监狱、走出转盘、破产等）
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
