import { Crown } from 'lucide-react';

interface RankCrownBadgeProps {
  rank: number;
  size?: 'sm' | 'md';
}

/**
 * 排名冠冕徽章：
 * - 第 1 名：金冠
 * - 第 2 名：银冠
 * - 第 3 名：铜冠
 * - 第 4 名及以后：不带 # 的纯数字排名
 */
export function RankCrownBadge({ rank, size = 'md' }: RankCrownBadgeProps) {
  const boxCls = size === 'sm' ? 'h-8 w-8 rounded-xl' : 'h-10 w-10 rounded-xl';
  const iconCls = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const numCls = size === 'sm' ? 'text-xs' : 'text-sm';

  if (rank === 1) {
    return (
      <div
        title="第 1 名 · 金冠"
        className={`${boxCls} relative flex shrink-0 flex-col items-center justify-center border border-amber-300 bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-600 text-white shadow-[0_4px_12px_rgba(245,158,11,0.45)]`}
      >
        <Crown className={`${iconCls} fill-yellow-100 text-white drop-shadow-xs`} />
      </div>
    );
  }

  if (rank === 2) {
    return (
      <div
        title="第 2 名 · 银冠"
        className={`${boxCls} relative flex shrink-0 flex-col items-center justify-center border border-slate-200 bg-gradient-to-br from-slate-100 via-slate-300 to-slate-500 text-white shadow-[0_4px_12px_rgba(148,163,184,0.45)]`}
      >
        <Crown className={`${iconCls} fill-white text-slate-50 drop-shadow-xs`} />
      </div>
    );
  }

  if (rank === 3) {
    return (
      <div
        title="第 3 名 · 铜冠"
        className={`${boxCls} relative flex shrink-0 flex-col items-center justify-center border border-orange-300 bg-gradient-to-br from-amber-200 via-orange-400 to-amber-800 text-white shadow-[0_4px_12px_rgba(194,65,12,0.4)]`}
      >
        <Crown className={`${iconCls} fill-orange-100 text-white drop-shadow-xs`} />
      </div>
    );
  }

  return (
    <div
      title={`第 ${rank} 名`}
      className={`${boxCls} ${numCls} flex shrink-0 items-center justify-center border border-slate-200 bg-slate-100 font-black text-slate-600`}
    >
      {rank}
    </div>
  );
}
