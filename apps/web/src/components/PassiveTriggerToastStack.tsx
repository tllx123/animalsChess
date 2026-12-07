import type { PassiveTriggerItem } from '@animal-monopoly/shared';
import { PlayerAvatar } from './PlayerAvatar';
import { PlayerNameTag } from '../utils/playerView';

export interface ActivePassiveToast extends PassiveTriggerItem {
  instanceId: string;
}

interface PassiveTriggerToastStackProps {
  items: ActivePassiveToast[];
  mySlotId: string | null;
  /** 移动端底部展开了棋盘格子详情卡时适当上移避让 */
  liftOnMobile?: boolean;
}

/**
 * 非阻塞被动触发微横幅队列：
 * - 桌面端固定于棋盘右上角（最多 3 条）
 * - 移动端位于棋盘底部安全区（最多 2 条单行紧凑药丸，不使用重度 backdrop-blur）
 */
export function PassiveTriggerToastStack({
  items,
  mySlotId,
  liftOnMobile = false,
}: PassiveTriggerToastStackProps) {
  if (items.length === 0) return null;

  // 桌面端最多展示最新 3 条，移动端通过 hidden/flex 控制只显示最新 2 条
  const visibleDesktop = items.slice(-3);
  const mobileMinIndex = Math.max(0, visibleDesktop.length - 2);

  return (
    <div
      className={`pointer-events-none absolute z-[35] flex flex-col gap-1.5 transition-[bottom] duration-200 ${
        liftOnMobile ? 'bottom-44' : 'bottom-3'
      } right-2.5 left-2.5 items-start sm:top-16 sm:right-3 sm:bottom-auto sm:left-auto sm:items-end`}
    >
      {visibleDesktop.map((item, idx) => {
        const showOnMobile = idx >= mobileMinIndex;
        return (
          <div
            key={item.instanceId}
            style={{ borderLeftColor: item.accentColor }}
            className={`animate-passive-toast-enter ${
              showOnMobile ? 'flex' : 'hidden sm:flex'
            } max-w-[88vw] items-center gap-1.5 overflow-hidden rounded-xl border border-white/15 border-l-4 bg-slate-900/92 px-2.5 py-1.5 text-white shadow-lg sm:max-w-[310px] sm:gap-2 sm:px-3 sm:py-2`}
          >
            <div
              className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-white sm:h-6 sm:w-6"
              style={{ borderColor: item.playerColor }}
            >
              <PlayerAvatar
                avatarEmoji={item.playerEmoji}
                avatarImage={item.playerAvatarImage}
                alt={item.playerName}
                className="h-full w-full"
                emojiClassName="text-xs"
              />
            </div>

            <div className="flex min-w-0 items-center gap-1 text-[11px] leading-tight sm:text-xs">
              <span className="shrink-0 font-black">
                <PlayerNameTag
                  playerId={item.playerId}
                  playerName={item.playerName}
                  mySlotId={mySlotId}
                  variant="dark"
                />
              </span>
              <span className="shrink-0 text-slate-400">·</span>
              <span
                className="inline-flex shrink-0 items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-black text-white"
                style={{ backgroundColor: item.accentColor }}
              >
                <span>{item.badgeEmoji}</span>
                <span>{item.badgeName}</span>
              </span>
              <span className="truncate font-bold text-amber-100">{item.effectText}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
