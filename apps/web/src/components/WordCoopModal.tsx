import {
  WORD_SETS,
  getAvailableWordCoopOptions,
  type GameActionPayload,
  type GameState,
  type PlayerState,
} from '@animal-monopoly/shared';
import { X } from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar';
import { PlayerNameTag } from '../utils/playerView';

interface WordCoopModalProps {
  open: boolean;
  game: GameState;
  player: PlayerState;
  mySlotId?: string | null;
  canProposeNow?: boolean;
  waitReason?: string;
  disabled?: boolean;
  onClose: () => void;
  onPropose: (action: Extract<GameActionPayload, { type: 'WORD_COOP_PROPOSE' }>) => void;
}

export function WordCoopModal({
  open,
  game,
  player,
  mySlotId,
  canProposeNow = true,
  waitReason,
  disabled,
  onClose,
  onPropose,
}: WordCoopModalProps) {
  if (!open) return null;

  const options = getAvailableWordCoopOptions(player, game.players);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-3xl border-2 border-amber-300 bg-[#FAF6ED] p-4 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-0.5 text-[11px] font-black text-white">
              🤝 合作拼字分红
            </span>
            <h3 className="mt-2 text-lg font-black text-slate-900 sm:text-xl">
              挑选拼字搭档（按贡献字数分账）
            </h3>
            <p className="mt-1 text-xs font-semibold text-slate-600">
              「动物大富翁」每字 <b className="text-amber-700">+300</b>，「森林之王」每字{' '}
              <b className="text-amber-700">+250</b>；双方重叠多余的字将原样保留，需对方点头同意！
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
            aria-label="关闭拼字选择弹窗"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 自己当前集字总览 */}
        <div className="mt-3 space-y-1.5 rounded-2xl border border-amber-200 bg-amber-50/70 p-3">
          <div className="text-[11px] font-extrabold text-amber-900">你当前的集字进度</div>
          {WORD_SETS.map((ws) => {
            const owned = player.wordProgress[ws.id] ?? [];
            return (
              <div key={ws.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-700">
                  {ws.name} ({Math.round(ws.reward / ws.chars.length)}/字)
                </span>
                <div className="flex gap-1">
                  {ws.chars.map((ch) => (
                    <span
                      key={ch}
                      className={`flex h-6 w-6 items-center justify-center rounded-md text-xs font-black ${
                        owned.includes(ch)
                          ? 'bg-amber-500 text-white shadow-2xs'
                          : 'bg-white text-slate-300 ring-1 ring-amber-200'
                      }`}
                    >
                      {ch}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* 可合拼搭档列表 */}
        <div className="mt-4 space-y-2.5">
          {!canProposeNow && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-800">
              ⏳ {waitReason ?? '仅可在自己回合「投骰前」向搭档发起拼字合作邀请'}
            </div>
          )}
          {options.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-7 text-center text-xs leading-relaxed font-bold text-slate-500">
              暂未找到能与你互补凑齐整套字牌的合作搭档
              <div className="mt-1 text-[11px] font-semibold text-slate-400">
                当你与任意对手的字牌合起来能凑齐「动物大富翁」或「森林之王」时，即可在此发起拼字分红！
              </div>
            </div>
          ) : (
            options.map((opt) => (
              <div
                key={`${opt.setId}_${opt.partnerId}`}
                className={`rounded-2xl border p-3.5 transition ${
                  opt.declinedThisTurn
                    ? 'border-slate-200 bg-slate-100/70 opacity-65'
                    : 'border-amber-200 bg-white shadow-sm hover:border-amber-400'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <PlayerAvatar
                      avatarEmoji={opt.partnerEmoji}
                      avatarImage={opt.partnerAvatarImage}
                      alt={opt.partnerName}
                      className="h-8 w-8 shrink-0 border bg-white"
                      emojiClassName="text-base"
                    />
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-black text-slate-900">
                        <PlayerNameTag
                          playerId={opt.partnerId}
                          playerName={opt.partnerName}
                          mySlotId={mySlotId}
                        />
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                          {opt.setName}
                        </span>
                      </div>
                      <div className="text-[11px] font-semibold text-slate-500">
                        总奖金 {opt.totalReward}（每字 {opt.perCharReward} 金币）
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={disabled || !canProposeNow || opt.declinedThisTurn}
                    onClick={() => {
                      onClose();
                      onPropose({
                        type: 'WORD_COOP_PROPOSE',
                        targetPlayerId: opt.partnerId,
                        setId: opt.setId,
                      });
                    }}
                    className={`rounded-xl px-3.5 py-2 text-xs font-black transition ${
                      opt.declinedThisTurn || !canProposeNow
                        ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                        : 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-sm hover:brightness-105 active:scale-95 disabled:opacity-60'
                    }`}
                  >
                    {opt.declinedThisTurn
                      ? '本回合已婉拒'
                      : !canProposeNow
                        ? '待投骰前发起'
                        : `🤝 发起拼字 (+${opt.proposerReward})`}
                  </button>
                </div>

                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-xl bg-emerald-50/90 px-2.5 py-2 ring-1 ring-emerald-200">
                    <div className="flex items-center justify-between text-[11px] font-extrabold text-emerald-900">
                      <span>你出 {opt.proposerChars.length} 字</span>
                      <span className="text-emerald-700">分 +{opt.proposerReward}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {opt.proposerChars.map((ch) => (
                        <span
                          key={ch}
                          className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-600 text-xs font-black text-white"
                        >
                          {ch}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl bg-amber-50/90 px-2.5 py-2 ring-1 ring-amber-200">
                    <div className="flex items-center justify-between text-[11px] font-extrabold text-amber-900">
                      <span>对方出 {opt.partnerChars.length} 字</span>
                      <span className="text-amber-700">分 +{opt.partnerReward}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {opt.partnerChars.map((ch) => (
                        <span
                          key={ch}
                          className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500 text-xs font-black text-white"
                        >
                          {ch}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
