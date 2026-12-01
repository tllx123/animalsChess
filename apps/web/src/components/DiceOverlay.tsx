import { useEffect, useState } from 'react';

export interface DiceAnimPayload {
  id: number;
  playerName: string;
  playerEmoji: string;
  playerColor: string;
  finalValue: number;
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
}: {
  value: number;
  rolling: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const pips = PIP_LAYOUT[value] ?? PIP_LAYOUT[1];
  const boxCls =
    size === 'sm'
      ? 'h-12 w-12 gap-1 rounded-xl border-2 p-1.5'
      : size === 'md'
        ? 'h-16 w-16 gap-1 rounded-2xl border-[3px] p-2.5'
        : 'h-20 w-20 gap-1.5 rounded-2xl border-4 p-3 sm:h-24 sm:w-24 sm:p-3.5';
  const bigPipCls =
    size === 'sm'
      ? 'h-3 w-3'
      : size === 'md'
        ? 'h-4 w-4'
        : 'h-5 w-5 sm:h-6 sm:w-6';
  const normalPipCls =
    size === 'sm'
      ? 'h-2 w-2'
      : size === 'md'
        ? 'h-2.5 w-2.5'
        : 'h-3.5 w-3.5 sm:h-4 sm:w-4';
  return (
    <div
      className={`grid grid-cols-3 grid-rows-3 border-amber-300 bg-gradient-to-br from-white via-amber-50 to-amber-100 shadow-2xl transition-transform ${boxCls} ${
        rolling ? 'animate-spin scale-95' : 'scale-110'
      }`}
      style={{
        animationDuration: rolling ? '260ms' : undefined,
        boxShadow: rolling
          ? '0 10px 25px rgba(245, 158, 11, 0.35)'
          : '0 8px 0 #D97706, 0 18px 35px rgba(217, 119, 6, 0.45)',
      }}
    >
      {Array.from({ length: 9 }, (_, idx) => {
        const active = pips.includes(idx);
        const isBigRed = value === 1 && idx === 4;
        return (
          <div key={idx} className="flex items-center justify-center">
            {active && (
              <span
                className={`rounded-full shadow-inner ${
                  isBigRed
                    ? `${bigPipCls} bg-rose-600`
                    : value === 4
                      ? `${normalPipCls} bg-rose-600`
                      : `${normalPipCls} bg-slate-800`
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function DiceOverlay({ anim }: { anim: DiceAnimPayload | null }) {
  const [rollingFace, setRollingFace] = useState(1);

  useEffect(() => {
    if (!anim || anim.stage !== 'rolling') return;
    const timer = setInterval(() => {
      setRollingFace((prev) => ((prev + Math.floor(Math.random() * 5)) % 6) + 1);
    }, 75);
    return () => clearInterval(timer);
  }, [anim?.id, anim?.stage]);

  if (!anim) return null;

  const displayVal = anim.stage === 'rolling' ? rollingFace : anim.finalValue;
  const kindLabel =
    anim.kind === 'start'
      ? '开局出发角掷骰'
      : anim.kind === 'fork'
        ? '命运岔路掷骰'
        : '前进掷骰';

  return (
    <div className="pointer-events-none absolute inset-x-0 top-11 z-30 flex justify-center px-3 sm:top-16 sm:px-4">
      <div className="flex flex-col items-center gap-2 rounded-3xl border-2 border-amber-300 bg-white/95 px-5 py-3.5 shadow-2xl backdrop-blur-md transition-all sm:gap-2.5 sm:px-6 sm:py-4">
        <div className="flex items-center gap-2 text-xs font-extrabold text-amber-800">
          <span
            className="flex h-6 w-6 items-center justify-center rounded-full border-2 bg-white text-sm"
            style={{ borderColor: anim.playerColor }}
          >
            {anim.playerEmoji}
          </span>
          <span>{anim.playerName}</span>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-900">
            {kindLabel}
          </span>
        </div>

        <DiceFace value={displayVal} rolling={anim.stage === 'rolling'} />

        <div className="text-center">
          {anim.stage === 'rolling' ? (
            <div className="text-sm font-black text-slate-600">骰子翻滚中...</div>
          ) : (
            <div className="space-y-0.5">
              <div className="text-lg font-black text-rose-600">
                🎲 掷出了 {anim.finalValue} 点！
              </div>
              {anim.subtitle && (
                <div className="text-xs font-bold text-emerald-700">{anim.subtitle}</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
