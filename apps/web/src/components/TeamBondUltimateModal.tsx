import { useMemo, useState } from 'react';
import {
  TEAM_BOND_AEGIS_EMPTY_REFUND,
  TEAM_BOND_ASSAULT_FAIL_REFUND,
  TEAM_BOND_COOLDOWN_ROUNDS,
  TEAM_BOND_DIVIDEND_CAP,
  TEAM_BOND_DIVIDEND_SOLO_CAP,
  TEAM_BOND_DIVIDEND_SOLO_MIN,
  TEAM_BOND_EMERGENCY_AID_MIN_AMOUNT,
  TEAM_BOND_GAIN_ALLY_BAIL,
  TEAM_BOND_GAIN_ALLY_NULLIFY,
  TEAM_BOND_GAIN_ALLY_STATION_EXTRA,
  TEAM_BOND_GAIN_ALLY_TILE,
  TEAM_BOND_GAIN_BUY_ANIMAL,
  TEAM_BOND_GAIN_BUY_ECO_SYNERGY,
  TEAM_BOND_GAIN_CHANCE_SETTLE,
  TEAM_BOND_GAIN_CHANCE_WORD,
  TEAM_BOND_GAIN_DUEL_JOIN,
  TEAM_BOND_GAIN_DUEL_PAIR,
  TEAM_BOND_GAIN_DUEL_WIN,
  TEAM_BOND_GAIN_EMERGENCY_AID,
  TEAM_BOND_GAIN_GHOST_SUPPORT,
  TEAM_BOND_GAIN_LAND_START,
  TEAM_BOND_GAIN_PASS_START,
  TEAM_BOND_GAIN_REVIVE,
  TEAM_BOND_GAIN_ROLE_ASSIST,
  TEAM_BOND_GAIN_ROUND_SOLO,
  TEAM_BOND_GAIN_ROUND_SYNC,
  TEAM_BOND_GAIN_STAR_BLACK,
  TEAM_BOND_GAIN_STAR_CLAIM,
  TEAM_BOND_GAIN_STAR_GREEN,
  TEAM_BOND_GAIN_STAR_STEAL,
  TEAM_BOND_GAIN_STRATEGY_CARD,
  TEAM_BOND_GAIN_TOLL_VICTIM,
  TEAM_BOND_GAIN_TOLL_VICTIM_HIGH,
  TEAM_BOND_GAIN_UNDER_ATTACK,
  TEAM_BOND_GAIN_WORD_COOP,
  TEAM_BOND_GAIN_WORD_SOLO,
  TEAM_BOND_MAX_ENERGY,
  TEAM_BOND_ROUND_GAIN_CAP,
  TEAM_BOND_TOLL_VICTIM_HIGH_MIN,
  TEAM_BOND_TOLL_VICTIM_MIN,
  TEAM_META,
  calcTeamBondDividend,
  getTeamBondAssaultCandidates,
  isTeamAegisActive,
  type GameState,
  type PlayerState,
  type TeamBondUltimateKind,
  type TeamId,
} from '@animal-monopoly/shared';
import { Coins, Flame, Shield, Sparkles, Swords, X, Zap } from 'lucide-react';

interface TeamBondUltimateModalProps {
  open: boolean;
  game: GameState;
  player: PlayerState;
  disabled?: boolean;
  previewOnlyReason?: string;
  onClose: () => void;
  onCast: (kind: TeamBondUltimateKind, targetTeamId?: TeamId) => void;
}

export function TeamBondUltimateModal({
  open,
  game,
  player,
  disabled,
  previewOnlyReason,
  onClose,
  onCast,
}: TeamBondUltimateModalProps) {
  const teamId = player.teamId;
  const teamMeta = teamId ? TEAM_META[teamId] : null;
  const bondState = teamId ? game.teamBondStates?.[teamId] : undefined;
  const energy = bondState?.energy ?? 0;
  const cooldownUntil = bondState?.cooldownUntilRound ?? 0;
  const inCooldown = game.round < cooldownUntil;
  const aegisAlreadyActive = isTeamAegisActive(game, teamId);

  const assaultCandidates = useMemo(
    () => (teamId ? getTeamBondAssaultCandidates(game, teamId) : []),
    [game, teamId]
  );
  const validAssaultTargets = useMemo(
    () => assaultCandidates.filter((c) => c.canTarget),
    [assaultCandidates]
  );
  const [selectedTargetTeamId, setSelectedTargetTeamId] = useState<TeamId | undefined>(
    () => validAssaultTargets[0]?.teamId
  );

  const dividendInfo = useMemo(
    () => (teamId ? calcTeamBondDividend(teamId, game.players) : null),
    [teamId, game.players]
  );

  if (!open || !teamId || !teamMeta || !dividendInfo) return null;

  const activeAssaultTarget =
    validAssaultTargets.find((c) => c.teamId === selectedTargetTeamId) ?? validAssaultTargets[0];
  const canCastBase =
    !disabled &&
    !player.bankrupt &&
    player.jailTurnsLeft === 0 &&
    !player.pendingForkBranch &&
    energy >= TEAM_BOND_MAX_ENERGY &&
    !inCooldown;

  const isSharedWallet = game.config.teamEconomyMode === 'shared_wallet';
  const allyAlive = game.players.find(
    (p) => p.id !== player.id && p.teamId === teamId && !p.bankrupt
  );
  const myShare = Math.ceil(dividendInfo.totalAmount / 2);
  const allyShare = Math.floor(dividendInfo.totalAmount / 2);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border-2 border-amber-300 bg-[#FAF6ED] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部 */}
        <div className="flex shrink-0 items-center justify-between bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-4 py-3 text-white sm:px-5 sm:py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 shrink-0 text-yellow-200" />
              <h3 className="truncate text-base font-black sm:text-lg">
                组队羁绊合体技 · 三选一爆发
              </h3>
              <span
                className="shrink-0 rounded-full border border-white/40 px-2 py-0.5 text-[10px] font-black shadow-2xs"
                style={{
                  backgroundColor: teamMeta.badgeBg,
                  color: teamMeta.textColor,
                }}
              >
                {teamMeta.emoji} {teamMeta.name}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] font-semibold text-amber-100">
              当前能量 {energy}/{TEAM_BOND_MAX_ENERGY}% · 释放后清零且全队进入 1 轮充能冷却（投骰前不消耗本回合行动）
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-white/15 p-1.5 text-white transition hover:bg-white/25"
            aria-label="关闭"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 主体三选一卡片 */}
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3.5 sm:p-4">
          {previewOnlyReason && (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-extrabold text-indigo-800">
              💡 {previewOnlyReason}
            </div>
          )}
          {inCooldown && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-900">
              ⏳ 羁绊合体技处于 1 轮冷却中，将于第 {cooldownUntil} 轮恢复充能与释放。
            </div>
          )}

          {/* 1. 联合突袭 */}
          <div className="rounded-2xl border-2 border-rose-200 bg-gradient-to-br from-rose-50/90 to-orange-50/70 p-3.5 shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-sm font-black text-rose-950">
                    <Flame className="h-4 w-4 text-rose-600" />
                    联合突袭
                  </span>
                  <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-black text-white">
                    {activeAssaultTarget
                      ? `${activeAssaultTarget.format} · 我方+${activeAssaultTarget.bonus}战力`
                      : '2v2 +200 / 1v1 +120'}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed font-semibold text-rose-900/90">
                  立刻对选定敌队发起整队红星决斗（打完仍可正常掷骰）：不可被【无懈可击】抵消，胜出抢夺敌方主将坐骑；若平局或战败返还{' '}
                  <span className="font-black text-rose-700">{TEAM_BOND_ASSAULT_FAIL_REFUND}%</span>{' '}
                  能量。
                </p>
              </div>
              <button
                type="button"
                disabled={!canCastBase || !activeAssaultTarget}
                onClick={() => {
                  if (!activeAssaultTarget) return;
                  onClose();
                  onCast('assault', activeAssaultTarget.teamId);
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-gradient-to-r from-rose-600 to-orange-600 px-3.5 py-2 text-xs font-black text-white shadow-sm transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:bg-none disabled:text-slate-400"
              >
                <Swords className="h-3.5 w-3.5" />
                发动突袭
              </button>
            </div>

            {assaultCandidates.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {assaultCandidates.map((cand) => {
                  const eMeta = TEAM_META[cand.teamId];
                  const isSelected = activeAssaultTarget?.teamId === cand.teamId;
                  return (
                    <button
                      key={cand.teamId}
                      type="button"
                      disabled={!cand.canTarget}
                      onClick={() => setSelectedTargetTeamId(cand.teamId)}
                      title={cand.disabledReason}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-black transition ${
                        !cand.canTarget
                          ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                          : isSelected
                            ? 'border-rose-600 bg-white text-slate-900 ring-2 ring-rose-300'
                            : 'border-rose-200 bg-white/80 text-slate-700 hover:bg-white'
                      }`}
                    >
                      <span>{eMeta.emoji}</span>
                      <span style={{ color: cand.canTarget ? eMeta.textColor : undefined }}>
                        {eMeta.name}
                      </span>
                      <span className="rounded bg-slate-100 px-1 text-[9.5px] font-bold text-slate-600">
                        {cand.canTarget
                          ? `${cand.format} · +${cand.bonus}攻`
                          : cand.disabledReason}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. 绝对防线 */}
          <div className="rounded-2xl border-2 border-sky-200 bg-gradient-to-br from-sky-50/90 to-cyan-50/70 p-3.5 shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-sm font-black text-sky-950">
                    <Shield className="h-4 w-4 text-sky-600" />
                    绝对防线
                  </span>
                  <span className="rounded-full bg-sky-600 px-2 py-0.5 text-[10px] font-black text-white">
                    完整 1 轮全队护盾
                  </span>
                  {aegisAlreadyActive && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                      🛡️ 当前已激活
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed font-semibold text-sky-900/90">
                  持续至你下回合开始前：全队踩敌方动物 <span className="font-black text-sky-700">0 元免路费</span>（不消耗护身符），并免疫敌方单点策略卡、奇遇狙击、战术干扰与联合突袭；若全程 0 次拦截自动返还{' '}
                  <span className="font-black text-sky-700">{TEAM_BOND_AEGIS_EMPTY_REFUND}%</span> 能量！
                </p>
              </div>
              <button
                type="button"
                disabled={!canCastBase || aegisAlreadyActive}
                onClick={() => {
                  onClose();
                  onCast('aegis');
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 px-3.5 py-2 text-xs font-black text-white shadow-sm transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:bg-none disabled:text-slate-400"
              >
                <Shield className="h-3.5 w-3.5" />
                {aegisAlreadyActive ? '已激活' : '展开防线'}
              </button>
            </div>
          </div>

          {/* 3. 领地分红 */}
          <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50/90 to-teal-50/70 p-3.5 shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-sm font-black text-emerald-950">
                    <Sparkles className="h-4 w-4 text-emerald-600" />
                    领地分红
                  </span>
                  <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-black text-white">
                    预计立刻到账 +{dividendInfo.totalAmount} 金
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed font-semibold text-emerald-900/90">
                  按全队存活成员合并资产实时派发：底薪 200 + {dividendInfo.animalCount} 只动物(
                  {dividendInfo.animalCount * 50}) + {dividendInfo.ecoSetCount} 套生态(
                  {dividendInfo.ecoSetCount * 150})
                  {dividendInfo.rawAmount > TEAM_BOND_DIVIDEND_CAP
                    ? ` → 触发 ${TEAM_BOND_DIVIDEND_CAP} 金封顶`
                    : `（上限 ${TEAM_BOND_DIVIDEND_CAP} 金）`}
                  {dividendInfo.isSoloAdjusted
                    ? `（独狼按 70% 折算，保底 ${TEAM_BOND_DIVIDEND_SOLO_MIN} 封顶 ${TEAM_BOND_DIVIDEND_SOLO_CAP}）`
                    : ''}。
                </p>
                <div className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-white/85 px-2 py-0.5 text-[10.5px] font-black text-emerald-800 ring-1 ring-emerald-200">
                  <Coins className="h-3 w-3 text-amber-600" />
                  {isSharedWallet
                    ? `🏦 联合金库模式：全额 +${dividendInfo.totalAmount} 金直接注入队库`
                    : allyAlive
                      ? `分账预览：${player.name} +${myShare} 金 / ${allyAlive.name} +${allyShare} 金`
                      : `独狼领取：+${dividendInfo.totalAmount} 金`}
                </div>
              </div>
              <button
                type="button"
                disabled={!canCastBase || dividendInfo.totalAmount <= 0}
                onClick={() => {
                  onClose();
                  onCast('dividend');
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2 text-xs font-black text-white shadow-sm transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:bg-none disabled:text-slate-400"
              >
                <Coins className="h-3.5 w-3.5" />
                领取分红
              </button>
            </div>
          </div>

          {/* 充能触发规则详表 */}
          <div className="space-y-1.5 rounded-2xl border border-amber-200/90 bg-amber-50/75 px-3.5 py-2.5 text-[10.5px] leading-relaxed font-semibold text-amber-950/90">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="font-black text-amber-900">⚡ 羁绊充能触发全解</span>
              <span className="rounded bg-amber-200/70 px-1.5 py-0.5 text-[9.5px] font-black text-amber-900">
                单轮常规上限 {TEAM_BOND_ROUND_GAIN_CAP}% · 放招后冷却 {TEAM_BOND_COOLDOWN_ROUNDS} 轮
              </span>
            </div>
            <ul className="space-y-1 text-[10.5px] text-amber-950/90">
              <li>
                <span className="font-black text-amber-900">• 轮次与日常推进：</span>
                每大轮结束推进时 2 人均自由在场 +{TEAM_BOND_GAIN_ROUND_SYNC}%（仅 1 人自由 +{TEAM_BOND_GAIN_ROUND_SOLO}%）；经过/停靠自家起点 +{TEAM_BOND_GAIN_PASS_START}%/+{TEAM_BOND_GAIN_LAND_START}%；买兽/拍卖成交 +{TEAM_BOND_GAIN_BUY_ANIMAL}%（若队友已拥有同生态动物升级为 +{TEAM_BOND_GAIN_BUY_ECO_SYNERGY}%）。
              </li>
              <li>
                <span className="font-black text-amber-900">• 五色星格建功：</span>
                <b>黑星须实际改骑新坐骑才触发 +{TEAM_BOND_GAIN_STAR_BLACK}%</b>（维持原坐骑/放弃不触发，每人每轮限 1 次）；绿星强化坐骑 +{TEAM_BOND_GAIN_STAR_GREEN}%；蓝/黄星收服无主动物 +{TEAM_BOND_GAIN_STAR_CLAIM}%、夺取敌方动物 +{TEAM_BOND_GAIN_STAR_STEAL}%；红星决斗参战 +{TEAM_BOND_GAIN_DUEL_JOIN}%、胜出再 +{TEAM_BOND_GAIN_DUEL_WIN}%、2v2 拼点出对子额外 +{TEAM_BOND_GAIN_DUEL_PAIR}%。
              </li>
              <li>
                <span className="font-black text-amber-900">• 策略奇遇与互助：</span>
                主动策略卡生效（未被无懈抵消）+{TEAM_BOND_GAIN_STRATEGY_CARD}%；奇遇抽得单张字牌 +{TEAM_BOND_GAIN_CHANCE_WORD}%、普通奇遇确认 +{TEAM_BOND_GAIN_CHANCE_SETTLE}%、单人凑齐字牌 +{TEAM_BOND_GAIN_WORD_SOLO}%、联合拼字成功 +{TEAM_BOND_GAIN_WORD_COOP}%；踩中队友领地 +{TEAM_BOND_GAIN_ALLY_TILE}%（每轮每人限 1 次）+ 补给站任意互动再 +{TEAM_BOND_GAIN_ALLY_STATION_EXTRA}%（限 1 次）；职业互助/幽灵应援 +{TEAM_BOND_GAIN_ROLE_ASSIST}%~+{TEAM_BOND_GAIN_GHOST_SUPPORT}%；紧急输血（≥{TEAM_BOND_EMERGENCY_AID_MIN_AMOUNT}金）+{TEAM_BOND_GAIN_EMERGENCY_AID}%；代出无懈/0元保释 +{TEAM_BOND_GAIN_ALLY_NULLIFY}%/+{TEAM_BOND_GAIN_ALLY_BAIL}%；付金复活队友 +{TEAM_BOND_GAIN_REVIVE}%（可突破单轮上限）。
              </li>
              <li>
                <span className="font-black text-amber-900">• 逆境共振与限制：</span>
                向敌方实付路费 ≥{TEAM_BOND_TOLL_VICTIM_MIN} 金 +{TEAM_BOND_GAIN_TOLL_VICTIM}%（≥{TEAM_BOND_TOLL_VICTIM_HIGH_MIN} 金升级为 +{TEAM_BOND_GAIN_TOLL_VICTIM_HIGH}%）；遭敌方星格掠夺/单点策略/奇遇狙击命中 +{TEAM_BOND_GAIN_UNDER_ATTACK}%。注意：放招当轮处于 {TEAM_BOND_COOLDOWN_ROUNDS} 轮冷却期内不接收常规充能（仅返能可计入）。真人与 AI 同队时，只要真人队友存活且未托管，AI 不会抢放合体技，发动主动权归真人玩家所有。
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
