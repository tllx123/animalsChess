import { useEffect, useState } from 'react';
import { TEAM_META, type TeamId } from '@animal-monopoly/shared';
import { PlayerAvatar } from './PlayerAvatar';
import { PlayerNameTag } from '../utils/playerView';

export interface DiceAnimPayload {
  id: number;
  playerId?: string;
  playerName: string;
  playerEmoji: string;
  playerAvatarImage?: string;
  playerColor: string;
  playerTeamId?: TeamId;
  finalValue: number;
  diceValues?: number[];
  kind: 'move' | 'fork' | 'start';
  stage: 'rolling' | 'result';
  subtitle?: string;
}

// 真实骰子 1-6 点阵坐标（3×3 宫格索引 0..8）
const PIP_LAYOUT: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export function DiceFace({
  value,
  rolling,
  size = 'lg',
  accentColor,
}: {
  value: number;
  rolling: boolean;
  size?: 'sm' | 'md' | 'lg';
  accentColor?: string;
}) {
  const pips = PIP_LAYOUT[value] ?? PIP_LAYOUT[1];
  // 注意：点子尺寸必须 ≤ 3×3 宫格单元尺寸，否则 flex 子项会被横向压缩成椭圆
  // sm：48 - 边框4 - 内边距12 - 间距8 = 24 → 单元 8px
  // md：64 - 边框6 - 内边距20 - 间距8 = 30 → 单元 10px
  // lg：80 - 边框8 - 内边距24 - 间距12 = 36 → 单元 12px；sm 断点 96 - 8 - 28 - 12 = 48 → 单元 16px
  const boxCls =
    size === 'sm'
      ? 'h-12 w-12 gap-1 rounded-xl border-2 p-1.5'
      : size === 'md'
        ? 'h-16 w-16 gap-1 rounded-2xl border-[3px] p-2.5'
        : 'h-20 w-20 gap-1.5 rounded-2xl border-4 p-3 sm:h-24 sm:w-24 sm:p-3.5';
  // 「1」点为单独居中的大红点，不受宫格单元尺寸限制
  const bigPipCls =
    size === 'sm'
      ? 'h-4 w-4'
      : size === 'md'
        ? 'h-5 w-5'
        : 'h-7 w-7 sm:h-9 sm:w-9';
  const normalPipCls =
    size === 'sm'
      ? 'h-2 w-2'
      : size === 'md'
        ? 'h-2.5 w-2.5'
        : 'h-3 w-3 sm:h-4 sm:w-4';
  return (
    <div
      className={`relative grid grid-cols-3 grid-rows-3 border-amber-300 bg-gradient-to-br from-white via-amber-50 to-amber-100 shadow-2xl transition-transform ${boxCls} ${
        rolling ? 'animate-spin scale-95' : 'scale-110'
      }`}
      style={{
        animationDuration: rolling ? '260ms' : undefined,
        ...(accentColor ? { borderColor: accentColor } : {}),
        boxShadow: rolling
          ? `0 10px 25px ${accentColor ? `${accentColor}55` : 'rgba(245, 158, 11, 0.35)'}`
          : accentColor
            ? `0 8px 0 ${accentColor}, 0 18px 35px ${accentColor}55`
            : '0 8px 0 #D97706, 0 18px 35px rgba(217, 119, 6, 0.45)',
      }}
    >
      {value === 1 ? (
        <span className="absolute inset-0 flex items-center justify-center">
          <span
            className={`aspect-square shrink-0 rounded-full bg-rose-600 shadow-inner ${bigPipCls}`}
          />
        </span>
      ) : (
        Array.from({ length: 9 }, (_, idx) => {
          const active = pips.includes(idx);
          return (
            <div key={idx} className="flex min-h-0 min-w-0 items-center justify-center">
              {active && (
                <span
                  className={`aspect-square shrink-0 rounded-full shadow-inner ${normalPipCls} ${
                    value === 4 ? 'bg-rose-600' : 'bg-slate-800'
                  }`}
                />
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

export function DiceOverlay({
  anim,
  mySlotId = null,
}: {
  anim: DiceAnimPayload | null;
  mySlotId?: string | null;
}) {
  const [rollingFace, setRollingFace] = useState(1);
  const [rollingFace2, setRollingFace2] = useState(4);

  useEffect(() => {
    if (!anim || anim.stage !== 'rolling') return;
    const timer = setInterval(() => {
      setRollingFace((prev) => ((prev + Math.floor(Math.random() * 5)) % 6) + 1);
      setRollingFace2((prev) => ((prev + Math.floor(Math.random() * 5)) % 6) + 1);
    }, 75);
    return () => clearInterval(timer);
  }, [anim?.id, anim?.stage]);

  if (!anim) return null;

  const isDouble = Boolean(anim.diceValues && anim.diceValues.length >= 2);
  const displayVal1 =
    anim.stage === 'rolling'
      ? rollingFace
      : (anim.diceValues?.[0] ?? Math.min(6, Math.max(1, anim.finalValue)));
  const displayVal2 = anim.stage === 'rolling' ? rollingFace2 : (anim.diceValues?.[1] ?? 1);
  const teamMeta = anim.playerTeamId ? TEAM_META[anim.playerTeamId] : null;
  const kindLabel =
    anim.kind === 'start'
      ? '开局出发角掷骰'
      : anim.kind === 'fork'
        ? '命运岔路掷骰'
        : isDouble
          ? '双骰狂飙掷骰'
          : '前进掷骰';

  return (
    <div className="pointer-events-none absolute inset-x-0 top-11 z-30 flex justify-center px-3 sm:top-16 sm:px-4">
      <div
        className="flex flex-col items-center gap-2 rounded-3xl border-2 border-amber-300 bg-white/95 px-5 py-3.5 shadow-2xl backdrop-blur-md transition-all sm:gap-2.5 sm:px-6 sm:py-4"
        style={teamMeta ? { borderColor: teamMeta.color } : undefined}
      >
        <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs font-extrabold text-amber-800 sm:gap-2">
          <span
            className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-white"
            style={{ borderColor: teamMeta ? teamMeta.color : anim.playerColor }}
          >
            <PlayerAvatar
              avatarEmoji={anim.playerEmoji}
              avatarImage={anim.playerAvatarImage}
              alt={anim.playerName}
              className="h-full w-full"
              emojiClassName="text-sm"
            />
          </span>
          {teamMeta && (
            <span
              className="inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.2 text-[10px] font-black"
              style={{
                backgroundColor: teamMeta.badgeBg,
                borderColor: teamMeta.borderTint,
                color: teamMeta.textColor,
              }}
            >
              {teamMeta.emoji} {teamMeta.shortName}
            </span>
          )}
          <PlayerNameTag
            playerId={anim.playerId}
            playerName={anim.playerName}
            mySlotId={mySlotId}
          />
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-900">
            {kindLabel}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <DiceFace
            value={displayVal1}
            rolling={anim.stage === 'rolling'}
            accentColor={teamMeta?.color}
          />
          {isDouble && (
            <DiceFace
              value={displayVal2}
              rolling={anim.stage === 'rolling'}
              accentColor={teamMeta?.color}
            />
          )}
        </div>

        <div className="text-center">
          {anim.stage === 'rolling' ? (
            <div className="text-sm font-black text-slate-600">
              {isDouble ? '双骰飞速翻滚中...' : '骰子翻滚中...'}
            </div>
          ) : (
            <div className="space-y-0.5">
              <div className="text-lg font-black text-rose-600">
                {isDouble
                  ? `🎲 双骰合计 ${anim.finalValue} 点！`
                  : `🎲 掷出了 ${anim.finalValue} 点！`}
              </div>
              {anim.subtitle && (
                <div className="mt-1 flex flex-wrap items-center justify-center gap-1">
                  {anim.subtitle.split(' · ').map((part, idx) => {
                    const isWeatherSlow = part.includes('阻滞') || part.includes('暴雪') && part.includes('-1');
                    const isWeatherBoost =
                      part.includes('极地') || part.includes('季风') || part.includes('顺风');
                    if (isWeatherSlow) {
                      return (
                        <span
                          key={idx}
                          className="inline-flex items-center rounded-full border border-sky-300 bg-sky-100 px-2.5 py-0.5 text-[11px] font-black text-sky-900 shadow-2xs"
                        >
                          {part}
                        </span>
                      );
                    }
                    if (isWeatherBoost) {
                      return (
                        <span
                          key={idx}
                          className="inline-flex items-center rounded-full border border-teal-300 bg-teal-100 px-2.5 py-0.5 text-[11px] font-black text-teal-900 shadow-2xs"
                        >
                          {part}
                        </span>
                      );
                    }
                    return (
                      <span key={idx} className="text-xs font-bold text-emerald-700">
                        {idx > 0 ? `· ${part}` : part}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
