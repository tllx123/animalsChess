import {
  BOUNTY_TOLL_THRESHOLD,
  TEAM_META,
  type BountyState,
  type GameConfig,
  type PlayerState,
} from '@animal-monopoly/shared';
import { Crosshair, Crown, Siren } from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar';
import { PlayerNameTag } from '../utils/playerView';

interface BountyWantedOverlayProps {
  bounty: BountyState | null;
  players: PlayerState[];
  mySlotId?: string | null;
  teamMode?: GameConfig['teamMode'];
  onDismiss?: () => void;
}

/** 全图悬赏通缉令首次挂出时的 3D 登场动画浮层 */
export function BountyWantedOverlay({
  bounty,
  players,
  mySlotId = null,
  teamMode,
  onDismiss,
}: BountyWantedOverlayProps) {
  if (!bounty || bounty.reward <= 0) return null;

  const isFixedTeam = teamMode === 'fixed_2v2' && Boolean(bounty.targetTeamId);
  const teamMeta = isFixedTeam && bounty.targetTeamId ? TEAM_META[bounty.targetTeamId] : null;

  const targetPlayers = isFixedTeam
    ? players.filter((p) => !p.bankrupt && p.teamId === bounty.targetTeamId)
    : players.filter((p) => !p.bankrupt && p.id === bounty.targetPlayerId);

  const singleTarget = !isFixedTeam ? targetPlayers[0] ?? null : null;
  const isMeTargeted = Boolean(
    mySlotId && targetPlayers.some((p) => p.id === mySlotId)
  );

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-50 flex justify-center px-3 sm:top-16">
      <div
        role="button"
        tabIndex={0}
        onClick={() => onDismiss?.()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onDismiss?.();
          }
        }}
        title="点击可跳过"
        className="animate-bounty-poster-slam preserve-3d pointer-events-auto relative w-full max-w-[460px] cursor-pointer overflow-hidden rounded-[26px] border-2 border-rose-500/90 bg-gradient-to-br from-[#23060c]/96 via-[#140a12]/96 to-[#2c1206]/96 px-4 pt-3.5 pb-3.5 text-white shadow-[0_24px_60px_rgba(225,29,72,0.52)] backdrop-blur-xl sm:px-5 sm:pt-4 sm:pb-4"
        style={{ perspective: '1200px' }}
      >
        {/* 暗红背景光晕与雷达扫描靶环 */}
        <div
          className="pointer-events-none absolute -top-12 inset-x-8 h-32 rounded-full opacity-60 blur-2xl"
          style={{
            background:
              'radial-gradient(circle, rgba(244,63,94,0.75) 0%, rgba(245,158,11,0.35) 48%, transparent 78%)',
          }}
        />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-20">
          <div className="animate-bounty-crosshair-spin h-52 w-52 rounded-full border border-dashed border-rose-400" />
        </div>

        {/* 右上角倾斜「通缉 WANTED」红章 */}
        <div className="animate-bounty-stamp-slam pointer-events-none absolute top-9 right-3 z-20 rounded-xl border-[3px] border-rose-400 bg-rose-950/90 px-2.5 py-1 text-center shadow-[0_6px_18px_rgba(225,29,72,0.65)] sm:top-10 sm:right-4">
          <div className="text-[11px] font-black tracking-wider text-rose-200 sm:text-xs">
            🎯 通缉 WANTED
          </div>
        </div>

        {/* 顶部警戒横幅 */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/70 bg-rose-600/90 px-2.5 py-0.5 text-[11px] font-black tracking-wide text-white shadow">
            <span className="h-2 w-2 animate-ping rounded-full bg-amber-300" />
            <Siren className="h-3.5 w-3.5 text-amber-200" />
            🚨 全图悬赏通缉令 · WANTED
          </span>
          <span className="rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-bold text-rose-100/90">
            点击可跳过
          </span>
        </div>

        {/* 目标展示区：区分 FFA 与 固定组队 2v2 */}
        <div className="relative z-10 mt-3.5 flex flex-col items-center">
          {isFixedTeam && teamMeta ? (
            <>
              <div className="flex items-center gap-1.5">
                <span
                  className="inline-flex items-center gap-1 rounded-full border-2 border-white/90 px-3 py-0.5 text-xs font-black shadow-md"
                  style={{
                    backgroundColor: teamMeta.color,
                    color: teamMeta.id === 'yellow' ? '#422006' : '#FFFFFF',
                  }}
                >
                  <span>{teamMeta.emoji}</span>
                  <span>{teamMeta.name}</span>
                </span>
                <span className="rounded-full border border-rose-400/50 bg-rose-950/80 px-2 py-0.5 text-[10px] font-black text-rose-200">
                  全队挂牌通缉
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-4 sm:gap-6">
                {targetPlayers.map((tp) => (
                  <div key={tp.id} className="flex flex-col items-center">
                    <div className="relative flex h-16 w-16 items-center justify-center sm:h-18 sm:w-18">
                      <span className="animate-bounty-radar-ping pointer-events-none absolute inset-0 rounded-full border-2 border-rose-400" />
                      <svg
                        viewBox="0 0 100 100"
                        className="animate-bounty-crosshair-spin pointer-events-none absolute -inset-2 h-[calc(100%+16px)] w-[calc(100%+16px)] text-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.85)]"
                      >
                        <circle
                          cx="50"
                          cy="50"
                          r="42"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeDasharray="10 7"
                        />
                        <line x1="50" y1="2" x2="50" y2="16" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                        <line x1="50" y1="84" x2="50" y2="98" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                        <line x1="2" y1="50" x2="16" y2="50" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                        <line x1="84" y1="50" x2="98" y2="50" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                      </svg>
                      <div
                        className="relative z-10 flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border-[3px] bg-slate-900 shadow-lg sm:h-16 sm:w-16"
                        style={{ borderColor: teamMeta.color }}
                      >
                        <PlayerAvatar
                          avatarEmoji={tp.avatarEmoji}
                          avatarImage={tp.avatarImage}
                          alt={tp.name}
                          className="h-full w-full"
                          emojiClassName="text-2xl sm:text-3xl"
                        />
                      </div>
                    </div>
                    <PlayerNameTag
                      playerId={tp.id}
                      playerName={tp.name}
                      mySlotId={mySlotId}
                      variant="dark"
                      className="mt-2 max-w-[112px] truncate text-xs font-black text-white sm:text-sm"
                    />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="relative flex h-20 w-20 items-center justify-center sm:h-24 sm:w-24">
                <span className="animate-bounty-radar-ping pointer-events-none absolute inset-0 rounded-full border-2 border-rose-400" />
                <span
                  className="animate-bounty-radar-ping pointer-events-none absolute inset-1 rounded-full border border-amber-300"
                  style={{ animationDelay: '0.45s' }}
                />
                <svg
                  viewBox="0 0 100 100"
                  className="animate-bounty-crosshair-spin pointer-events-none absolute -inset-2.5 h-[calc(100%+20px)] w-[calc(100%+20px)] text-rose-400 drop-shadow-[0_0_10px_rgba(244,63,94,0.9)]"
                >
                  <circle
                    cx="50"
                    cy="50"
                    r="43"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeDasharray="12 7"
                  />
                  <line x1="50" y1="1" x2="50" y2="17" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                  <line x1="50" y1="83" x2="50" y2="99" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                  <line x1="1" y1="50" x2="17" y2="50" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                  <line x1="83" y1="50" x2="99" y2="50" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                </svg>
                <div
                  className="relative z-10 flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-[3px] bg-slate-900 shadow-2xl sm:h-20 sm:w-20"
                  style={{ borderColor: singleTarget?.color ?? '#FB7185' }}
                >
                  {singleTarget ? (
                    <PlayerAvatar
                      avatarEmoji={singleTarget.avatarEmoji}
                      avatarImage={singleTarget.avatarImage}
                      alt={singleTarget.name}
                      className="h-full w-full"
                      emojiClassName="text-3xl sm:text-4xl"
                    />
                  ) : (
                    <Crosshair className="h-8 w-8 text-rose-400" />
                  )}
                </div>
              </div>

              <div className="mt-2.5 flex items-center gap-1.5">
                {singleTarget ? (
                  <PlayerNameTag
                    playerId={singleTarget.id}
                    playerName={singleTarget.name}
                    mySlotId={mySlotId}
                    variant="dark"
                    className="text-base font-black tracking-wide text-white sm:text-lg"
                  />
                ) : (
                  <span className="text-base font-black tracking-wide text-white sm:text-lg">
                    {bounty.targetLabel}
                  </span>
                )}
              </div>
            </>
          )}

          {isMeTargeted && (
            <div className="mt-2 rounded-full border border-amber-300/80 bg-gradient-to-r from-rose-600/95 to-orange-600/95 px-3 py-0.5 text-[11px] font-black text-amber-100 shadow-md">
              {isFixedTeam
                ? '⚠️ 你们队伍已被全图通缉！严防全场围剿！'
                : '⚠️ 你已被全图通缉！严防全场围剿！'}
            </div>
          )}
        </div>

        {/* 原因与赏金区 */}
        <div className="relative z-10 mt-3 flex flex-col items-center gap-2 rounded-2xl border border-rose-400/35 bg-black/35 px-3 py-2.5 text-center">
          {bounty.targetAnimalCount !== undefined && bounty.leadCount !== undefined && (
            <div className="text-[11px] font-bold text-rose-100/95 sm:text-xs">
              强势领跑 · 拥有{' '}
              <span className="font-black text-amber-300">{bounty.targetAnimalCount}</span> 只动物 · 领先{' '}
              <span className="font-black text-amber-300">{bounty.leadCount}</span> 只
            </div>
          )}

          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-500 via-rose-600 to-amber-500 px-3.5 py-1 text-xs font-black text-white shadow-[0_4px_16px_rgba(245,158,11,0.4)] sm:text-sm">
            <Crown className="h-4 w-4 text-amber-200" />
            <span>悬赏赏金 💰{bounty.reward} 金币</span>
          </div>

          <div className="text-[10px] leading-relaxed font-semibold text-rose-100/80 sm:text-[11px]">
            决斗击败 / 断魂暗箭 / ≥{BOUNTY_TOLL_THRESHOLD}高额路费独吞全额 · 其他控场/狙击分走 40%
          </div>
        </div>
      </div>
    </div>
  );
}
