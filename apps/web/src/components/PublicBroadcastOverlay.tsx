import { useEffect, useState } from 'react';
import {
  getAnimalDef,
  type GameState,
  type LastStepResult,
  type PowerUpSummary,
  type PublicBroadcast,
} from '@animal-monopoly/shared';
import { Crown, Flame, Sparkles, Swords, Zap } from 'lucide-react';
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

/** 3D 能量觉醒加攻击力舞台（绿星强化 / 奇遇卡神力加攻） */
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

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-50 flex justify-center px-3 sm:top-16">
      <div
        className="animate-arena-enter-3d preserve-3d relative w-full max-w-[480px] overflow-hidden rounded-[28px] border-2 border-emerald-400/80 bg-gradient-to-b from-slate-950/95 via-emerald-950/92 to-slate-950/96 px-4 pt-3.5 pb-4 text-white shadow-[0_24px_65px_rgba(16,185,129,0.42)] backdrop-blur-xl sm:px-6 sm:pt-4 sm:pb-5"
        style={{ perspective: '1200px' }}
      >
        {/* 翡翠金光聚能柱 & 透视旋转底座 */}
        <div
          className="pointer-events-none absolute inset-x-16 top-6 bottom-6 opacity-45 blur-xl"
          style={{
            background:
              'linear-gradient(180deg, rgba(250,204,21,0.35) 0%, rgba(16,185,129,0.6) 60%, transparent 100%)',
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-7 flex justify-center opacity-70">
          <div className="animate-power-altar-3d h-40 w-40 rounded-full border-[3px] border-emerald-300/70 shadow-[0_0_35px_rgba(52,211,153,0.65)]" />
        </div>

        {/* 漂浮升空星尘粒子 */}
        {[15, 28, 42, 60, 74, 86].map((leftPct, idx) => (
          <span
            key={leftPct}
            className="animate-power-spark-3d pointer-events-none absolute bottom-10 h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.9)]"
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
              className="text-xs font-black text-emerald-100"
            />
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/60 bg-gradient-to-r from-emerald-600 to-teal-500 px-3 py-0.5 text-[11px] font-black text-white shadow-md">
            <Zap className="h-3.5 w-3.5 text-amber-200" /> 3D 战力觉醒 · {powerUp.sourceLabel}
          </span>
        </div>

        {/* 3D 居中悬浮坐骑卡牌 + 飙升战力读数 */}
        <div
          className="preserve-3d relative z-10 mt-4 flex items-center justify-center gap-4 sm:gap-6"
          style={{ perspective: '1000px' }}
        >
          <div className="animate-power-card-3d preserve-3d relative flex flex-col items-center rounded-2xl border-2 border-emerald-300/80 bg-gradient-to-b from-emerald-500/20 via-slate-900/90 to-emerald-950/90 px-4 py-3 shadow-[0_16px_34px_rgba(16,185,129,0.4)]">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-amber-300/75 bg-gradient-to-b from-white to-emerald-50 shadow-[0_12px_25px_rgba(0,0,0,0.45)] sm:h-18 sm:w-18">
              <AnimalAvatar
                animalId={powerUp.animalId}
                className="h-14 w-14 sm:h-15 sm:w-15"
                emojiClassName="text-4xl"
              />
            </div>
            <div className="mt-1.5 text-xs font-black text-amber-100">{powerUp.animalName}</div>
          </div>

          {/* 右侧 3D 数值进化面板 */}
          <div className="preserve-3d flex flex-col items-start">
            <div className="animate-power-delta-3d inline-flex items-center gap-1 rounded-full border border-amber-300/75 bg-gradient-to-r from-amber-400 to-yellow-300 px-3 py-0.5 text-sm font-black text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.75)]">
              <Sparkles className="h-3.5 w-3.5" /> +{powerUp.delta} 攻击力
            </div>

            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-xs font-bold text-slate-400 line-through">{powerUp.prevPower}</span>
              <span className="text-xs font-black text-emerald-300">▶</span>
              <span className="bg-gradient-to-r from-emerald-200 via-amber-200 to-yellow-200 bg-clip-text text-3xl font-black tracking-tight text-transparent drop-shadow-[0_4px_12px_rgba(52,211,153,0.5)]">
                {animatedPower}
              </span>
            </div>
            <div className="mt-0.5 text-[11px] font-bold text-emerald-200/90">
              当前总战力已永久进阶
            </div>
          </div>
        </div>

        {/* 底部详情条 */}
        <div className="relative z-10 mt-3 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-center text-xs font-extrabold text-emerald-100 backdrop-blur-xs">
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

  // 3. 其他全局大事播报（星辰夺取/换乘、他人抽卡、进出监狱、走出转盘、破产等）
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
