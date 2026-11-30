import { getAnimalDef, type GameState, type PublicBroadcast } from '@animal-monopoly/shared';
import { Crown, Swords } from 'lucide-react';
import { AnimalAvatar } from './AnimalAvatar';

interface PublicBroadcastOverlayProps {
  broadcast: PublicBroadcast | null;
  players: GameState['players'];
}

export function PublicBroadcastOverlay({ broadcast, players }: PublicBroadcastOverlayProps) {
  if (!broadcast) return null;

  // 1. 红星 VS 动物擂台决斗专属特效卡片（全场可见：谁跟谁打、骑什么动物、攻击力多少、谁赢了）
  if (broadcast.battleSummary) {
    const b = broadcast.battleSummary;
    const attacker = players.find((p) => p.id === b.attackerId);
    const defender = players.find((p) => p.id === b.defenderId);
    const atkDef = getAnimalDef(b.attackerAnimalId);
    const defDef = getAnimalDef(b.defenderAnimalId);
    const isTie = b.winnerId === null;
    const attackerWon = b.winnerId === b.attackerId;
    const defenderWon = b.winnerId === b.defenderId;

    return (
      <div className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-3 sm:top-20">
        <div className="animate-toll-shake relative w-full max-w-lg overflow-hidden rounded-3xl border-[3px] border-rose-400 bg-gradient-to-br from-rose-50/95 via-amber-50/95 to-white/95 px-4 py-3.5 shadow-2xl backdrop-blur-md sm:px-5 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-black text-white shadow-xs">
              <Swords className="h-3.5 w-3.5" /> {broadcast.title}
            </span>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-black text-amber-900">
              {isTie ? '🤝 平局无事发生' : '🏆 胜者夺走败者坐骑！'}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            {/* 进攻方 */}
            <div
              className={`flex min-w-0 flex-1 flex-col items-center rounded-2xl border-2 p-2 text-center ${
                attackerWon
                  ? 'border-amber-400 bg-amber-50/90 shadow-md'
                  : isTie
                    ? 'border-slate-200 bg-white/85'
                    : 'border-rose-200 bg-rose-50/50 opacity-85'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-full border-2 bg-white text-sm"
                  style={{ borderColor: attacker?.color ?? '#E11D48' }}
                >
                  {attacker?.avatarEmoji ?? broadcast.actorEmoji}
                </span>
                <span className="max-w-[85px] truncate text-xs font-black text-slate-900">
                  {attacker?.name ?? broadcast.actorName}
                </span>
                {attackerWon && <Crown className="h-4 w-4 shrink-0 text-amber-500" />}
              </div>
              <div className="mt-1.5 flex h-12 w-12 items-center justify-center rounded-xl border border-amber-200 bg-white">
                <AnimalAvatar animalId={atkDef.id} className="h-10 w-10" emojiClassName="text-2xl" />
              </div>
              <div className="mt-1 text-xs font-black text-slate-900">{atkDef.name}</div>
              <div className="mt-0.5 rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-black text-rose-700">
                ⚔️ 攻 {b.attackerPower}
              </div>
            </div>

            {/* 中间 VS */}
            <div className="flex shrink-0 flex-col items-center px-1">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-amber-500 text-sm font-black text-white shadow-lg">
                VS
              </div>
              <div className="mt-1 text-[10px] font-black text-rose-600">
                {isTie ? '平局' : attackerWon ? '胜 ▶' : '◀ 胜'}
              </div>
            </div>

            {/* 防守方 */}
            <div
              className={`flex min-w-0 flex-1 flex-col items-center rounded-2xl border-2 p-2 text-center ${
                defenderWon
                  ? 'border-amber-400 bg-amber-50/90 shadow-md'
                  : isTie
                    ? 'border-slate-200 bg-white/85'
                    : 'border-rose-200 bg-rose-50/50 opacity-85'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-full border-2 bg-white text-sm"
                  style={{ borderColor: defender?.color ?? '#2563EB' }}
                >
                  {defender?.avatarEmoji ?? '🐾'}
                </span>
                <span className="max-w-[85px] truncate text-xs font-black text-slate-900">
                  {defender?.name ?? '对手'}
                </span>
                {defenderWon && <Crown className="h-4 w-4 shrink-0 text-amber-500" />}
              </div>
              <div className="mt-1.5 flex h-12 w-12 items-center justify-center rounded-xl border border-amber-200 bg-white">
                <AnimalAvatar animalId={defDef.id} className="h-10 w-10" emojiClassName="text-2xl" />
              </div>
              <div className="mt-1 text-xs font-black text-slate-900">{defDef.name}</div>
              <div className="mt-0.5 rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-black text-sky-700">
                ⚔️ 攻 {b.defenderPower}
              </div>
            </div>
          </div>

          <div className="mt-2.5 rounded-xl bg-white/90 px-3 py-1.5 text-center text-xs font-extrabold text-slate-800 shadow-2xs">
            {broadcast.detail}
          </div>
        </div>
      </div>
    );
  }

  // 2. 其他全局大事播报（星辰夺取/强化/换乘、他人抽卡、进出监狱、走出转盘、破产等）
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
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[3px] bg-white text-xl shadow-sm"
            style={{ borderColor: broadcast.actorColor }}
          >
            {broadcast.actorEmoji}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-black text-slate-900">{broadcast.actorName}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-black text-white ${badgeBg}`}>
                {broadcast.title}
              </span>
            </div>
            <div className="mt-1 text-xs leading-snug font-bold text-slate-700">
              {broadcast.detail}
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
