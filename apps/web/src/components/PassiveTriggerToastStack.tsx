import type { PassiveTriggerItem } from '@animal-monopoly/shared';
import { PlayerAvatar } from './PlayerAvatar';
import { PlayerNameTag } from '../utils/playerView';

export interface ActivePassiveToast extends PassiveTriggerItem {
  instanceId: string;
}

interface PassiveTriggerToastStackProps {
  items: ActivePassiveToast[];
  mySlotId: string | null;
  /** 棋盘左下角展开了格子详情卡时自动避让 */
  liftOnMobile?: boolean;
  /** 左下角存在生态天气迷你铭牌时自动上移避让 */
  hasWeatherPill?: boolean;
}

/**
 * 非阻塞被动触发微横幅队列：
 * - 统一固定于棋盘左下角左对齐展示（桌面端最多 3 条，移动端最多 1 条单行紧凑胶囊）
 * - 自动避让左下角生态天气铭牌与格子详情浮窗，且高于中央遮罩与播报浮层避免被挡住
 */
export function PassiveTriggerToastStack({
  items,
  mySlotId,
  liftOnMobile = false,
  hasWeatherPill = false,
}: PassiveTriggerToastStackProps) {
  if (items.length === 0) return null;

  // 桌面端最多展示最新 3 条，移动端通过 hidden/flex 控制只显示最新 1 条以减少遮挡
  const visibleDesktop = items.slice(-3);
  const mobileMinIndex = Math.max(0, visibleDesktop.length - 1);
  const posClass = liftOnMobile
    ? 'bottom-44 left-2.5 right-2.5 sm:bottom-4 sm:left-[344px] sm:right-auto'
    : hasWeatherPill
      ? 'bottom-16 left-2.5 right-2.5 sm:bottom-[4.5rem] sm:left-3 sm:right-auto'
      : 'bottom-3 left-2.5 right-2.5 sm:bottom-3 sm:left-3 sm:right-auto';

  return (
    <div
      className={`pointer-events-none absolute z-[55] flex flex-col items-start gap-1.5 transition-[bottom,left] duration-200 ${posClass}`}
    >
      {visibleDesktop.map((item, idx) => {
        const showOnMobile = idx >= mobileMinIndex;
        const isBondChargeToast = item.sourceKind === 'team_bond' && item.sourceId === 'team_bond';
        return (
          <div
            key={item.instanceId}
            style={{ borderLeftColor: item.accentColor }}
            className={`animate-passive-toast-enter ${
              showOnMobile ? 'flex' : 'hidden sm:flex'
            } w-fit max-w-[84vw] items-center gap-1.5 overflow-hidden rounded-xl border border-white/15 border-l-4 bg-slate-900/92 px-2 py-1 text-white shadow-lg sm:max-w-[340px] sm:gap-2 sm:px-3 sm:py-2`}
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

            <div className="flex min-w-0 flex-nowrap items-center gap-1 text-[11px] leading-tight sm:flex-wrap sm:text-xs">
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
                <span className={isBondChargeToast ? 'hidden sm:inline' : ''}>{item.badgeName}</span>
              </span>
              <span className="min-w-0 truncate font-bold text-amber-100 sm:whitespace-normal sm:break-words">
                {item.effectText}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
