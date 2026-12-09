import { TEAM_META, type CashChangeItem, type PassiveTriggerItem, type TollEvent } from '@animal-monopoly/shared';
import { X } from 'lucide-react';
import { AnimalAvatar } from './AnimalAvatar';
import { PlayerAvatar } from './PlayerAvatar';
import { PlayerNameTag } from '../utils/playerView';

interface TollEffectOverlayProps {
  event: TollEvent | null;
  lossItems?: CashChangeItem[];
  /** 同帧合并展示的羁绊充能微胶囊（仅开启固定组队合体技时传入） */
  bondNotices?: PassiveTriggerItem[];
  mySlotId: string | null;
  /** 是否在弹窗内播放天降金币雨与抖动特效（默认关闭，仅显示干净弹窗） */
  enableEffectAnim?: boolean;
  onClose?: () => void;
}

const FALLING_COINS = [
  { left: '8%', delay: '0s', emoji: '💸' },
  { left: '22%', delay: '0.25s', emoji: '🪙' },
  { left: '38%', delay: '0.1s', emoji: '💸' },
  { left: '62%', delay: '0.3s', emoji: '🪙' },
  { left: '78%', delay: '0.15s', emoji: '💸' },
  { left: '90%', delay: '0.4s', emoji: '🪙' },
];

/** 财务提示卡底部合并展示的羁绊充能微胶囊列表（供进账卡与过路费/扣款卡复用） */
export function BondChargeNoticeList({
  notices,
  className = 'mt-2',
  pillClassName = 'bg-amber-50/95 text-[10.5px]',
}: {
  notices: PassiveTriggerItem[];
  className?: string;
  pillClassName?: string;
}) {
  if (notices.length === 0) return null;
  return (
    <div className={`relative flex flex-wrap items-center gap-1 border-t border-amber-200/75 pt-1.5 ${className}`}>
      {notices.map((bn) => (
        <span
          key={bn.id}
          className={`inline-flex max-w-full items-center gap-1 rounded-lg px-2 py-0.5 font-black text-amber-900 ring-1 ring-amber-300/80 ${pillClassName}`}
        >
          <span className="shrink-0">⚡</span>
          <span className="truncate">
            {bn.teamId && TEAM_META[bn.teamId] ? `[${TEAM_META[bn.teamId].shortName}] ` : ''}
            {bn.effectText}
          </span>
        </span>
      ))}
    </div>
  );
}

export function TollEffectOverlay({
  event,
  lossItems = [],
  bondNotices = [],
  mySlotId,
  enableEffectAnim = false,
  onClose,
}: TollEffectOverlayProps) {
  if (!event && lossItems.length === 0) return null;

  // 1. 专属场景：踩到他人动物赔付过路费（含双方大头像 + 被踩动物立绘）
  if (event) {
    const isMePaying = event.payerId === mySlotId;
    const isMeEarning = event.ownerId === mySlotId;

    return (
      <div className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-3 sm:top-20">
        <div
          className={`animate-toll-shake pointer-events-auto relative w-full max-w-md overflow-hidden rounded-3xl border-[3px] px-4 py-3.5 shadow-2xl backdrop-blur-md sm:px-5 sm:py-4 ${
            isMeEarning
              ? 'border-emerald-400 bg-gradient-to-br from-emerald-50/95 via-white/95 to-amber-50/95'
              : 'border-rose-400 bg-gradient-to-br from-rose-50/95 via-white/95 to-amber-50/95'
          }`}
        >
          {enableEffectAnim && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {FALLING_COINS.map((c, idx) => (
                <span
                  key={idx}
                  className="animate-coin-fall absolute top-1 text-lg opacity-85 sm:text-xl"
                  style={{ left: c.left, animationDelay: c.delay }}
                >
                  {c.emoji}
                </span>
              ))}
            </div>
          )}

          <div className="relative flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-black text-white shadow-xs ${
                isMeEarning ? 'bg-emerald-600' : 'bg-rose-600'
              }`}
            >
              {isMeEarning ? '🤑 收取过路费进账！' : isMePaying ? '😭 惨踩别人地盘 · 亏钱啦！' : '💸 过路费赔付现场'}
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-extrabold text-slate-600">
                误入【{event.animalName}】领地
              </span>
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full p-0.5 text-slate-400 hover:bg-black/5 hover:text-slate-600"
                  title="关闭"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="relative mt-3 flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 flex-col items-center text-center">
              <div className="relative">
                <div
                  className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-[3px] bg-white shadow-md sm:h-12 sm:w-12"
                  style={{ borderColor: event.payerColor }}
                >
                  <PlayerAvatar
                    avatarEmoji={event.payerEmoji}
                    avatarImage={event.payerAvatarImage}
                    alt={event.payerName}
                    className="h-full w-full"
                    emojiClassName="text-xl"
                  />
                </div>
                <span className="absolute -top-1.5 -right-2 rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-black text-white shadow">
                  付
                </span>
              </div>
              <div className="mt-1 w-full truncate text-xs font-black text-slate-900">
                <PlayerNameTag
                  playerId={event.payerId}
                  playerName={event.payerName}
                  mySlotId={mySlotId}
                />
              </div>
              <div className="mt-0.5 rounded-lg bg-rose-100 px-2 py-0.5 text-sm font-black text-rose-600">
                -{event.amount} 💸
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-center px-1">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-amber-300 bg-white shadow-md sm:h-14 sm:w-14">
                <AnimalAvatar
                  animalId={event.animalId}
                  className="h-10 w-10 sm:h-11 sm:w-11"
                  emojiClassName="text-2xl"
                />
              </div>
              <div className="mt-1 text-[11px] font-black text-amber-900">
                【{event.animalName}】
              </div>
              <div className="mt-0.5 flex items-center gap-1 text-xs font-black text-rose-500">
                <span className="animate-coin-fly inline-block">💸 ──▶</span>
              </div>
            </div>

            <div className="flex min-w-0 flex-1 flex-col items-center text-center">
              <div className="relative">
                <div
                  className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-[3px] bg-white shadow-md sm:h-12 sm:w-12"
                  style={{ borderColor: event.ownerColor }}
                >
                  <PlayerAvatar
                    avatarEmoji={event.ownerEmoji}
                    avatarImage={event.ownerAvatarImage}
                    alt={event.ownerName}
                    className="h-full w-full"
                    emojiClassName="text-xl"
                  />
                </div>
                <span className="absolute -top-1.5 -right-2 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-black text-white shadow">
                  收
                </span>
              </div>
              <div className="mt-1 w-full truncate text-xs font-black text-slate-900">
                <PlayerNameTag
                  playerId={event.ownerId}
                  playerName={event.ownerName}
                  mySlotId={mySlotId}
                />
              </div>
              <div className="mt-0.5 rounded-lg bg-emerald-100 px-2 py-0.5 text-sm font-black text-emerald-700">
                +{event.amount} 🪙
              </div>
            </div>
          </div>

          {event.passiveTags && event.passiveTags.length > 0 && (
            <div className="relative mt-2.5 flex flex-wrap items-center justify-center gap-1.5 border-t border-slate-200/70 pt-2">
              {event.passiveTags.map((tag, idx) => (
                <span
                  key={`${tag.label}_${idx}`}
                  style={{ borderColor: tag.accentColor, color: tag.accentColor }}
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-black shadow-2xs ${
                    tag.tone === 'boost' ? 'bg-amber-50/90' : 'bg-sky-50/90'
                  }`}
                >
                  <span>{tag.emoji}</span>
                  <span>{tag.label}</span>
                </span>
              ))}
            </div>
          )}
          <BondChargeNoticeList notices={bondNotices} />
        </div>
      </div>
    );
  }

  // 2. 通用场景：任意其他扣钱（踩-300陷阱、买动物、买出狱券、奇遇卡罚金、发红包、还债等）
  const primaryLoss = lossItems[0];
  const isMe = primaryLoss.playerId === mySlotId;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-3 sm:top-20">
      <div
        className="animate-toll-shake pointer-events-auto relative w-full max-w-md overflow-hidden rounded-3xl border-[3px] border-rose-400 bg-gradient-to-br from-rose-50/95 via-white/95 to-amber-50/95 px-4 py-3.5 shadow-2xl backdrop-blur-md sm:px-5 sm:py-4"
      >
        {enableEffectAnim && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {FALLING_COINS.map((c, idx) => (
              <span
                key={idx}
                className="animate-coin-fall absolute top-1 text-lg opacity-85 sm:text-xl"
                style={{ left: c.left, animationDelay: c.delay }}
              >
                {c.emoji}
              </span>
            ))}
          </div>
        )}

        <div className="relative flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-black text-white shadow-xs">
            {isMe ? '😭 荷包大出血 · 扣钱提示！' : '💸 金币扣款提示'}
          </span>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-extrabold text-rose-700">
              共 {lossItems.length} 笔支出
            </span>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-0.5 text-slate-400 hover:bg-black/5 hover:text-slate-600"
                title="关闭"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="relative mt-2.5 space-y-2">
          {lossItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2.5 rounded-2xl border border-rose-200/80 bg-white/90 px-3 py-2 shadow-2xs"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-white shadow-xs"
                  style={{ borderColor: item.playerColor }}
                >
                  <PlayerAvatar
                    avatarEmoji={item.playerEmoji}
                    avatarImage={item.playerAvatarImage}
                    alt={item.playerName}
                    className="h-full w-full"
                    emojiClassName="text-lg"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-black break-words text-slate-900">
                    <PlayerNameTag
                      playerId={item.playerId}
                      playerName={item.playerName}
                      mySlotId={mySlotId}
                    />
                  </div>
                  <div className="mt-0.5 text-[11px] leading-snug font-bold break-words text-rose-700">
                    原因：{item.reason}
                  </div>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="rounded-lg bg-rose-100 px-2 py-0.5 text-sm font-black text-rose-600">
                  {item.delta} 💸
                </div>
                <div className="mt-0.5 text-[10px] font-semibold text-slate-400">
                  余额 {item.balanceAfter}
                </div>
              </div>
            </div>
          ))}
        </div>
        <BondChargeNoticeList notices={bondNotices} />
      </div>
    </div>
  );
}
