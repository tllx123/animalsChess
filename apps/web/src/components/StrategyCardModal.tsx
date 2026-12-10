import { useEffect, useState } from 'react';
import {
  BOSS_FACTION_META,
  BOSS_HUNT_CASH_RAID_CAP,
  MAP_NODE_MAP,
  STRATEGY_CARD_META,
  TEAM_DUEL_MIN_ACTIVE_RIDING,
  TEAM_META,
  calcWeatherDuelPowerBonus,
  getAnimalDef,
  getBossAllianceTeamMeta,
  getOwnerPassiveDuelAttackBonus,
  getPlayerStrategyHandLimit,
  getWeatherDuelBonusBreakdown,
  isTeamAegisActive,
  type GameActionPayload,
  type GameState,
  type PlayerState,
  type StrategyCardKind,
  type TeamId,
} from '@animal-monopoly/shared';
import { Sparkles, Swords, X } from 'lucide-react';
import { AnimalAvatar } from './AnimalAvatar';
import { PlayerAvatar } from './PlayerAvatar';

interface StrategyCardModalProps {
  open: boolean;
  game: GameState;
  player: PlayerState;
  disabled?: boolean;
  onClose: () => void;
  onUseCard: (action: Extract<GameActionPayload, { type: 'USE_STRATEGY_CARD' }>) => void;
}

export function StrategyCardModal({
  open,
  game,
  player,
  disabled,
  onClose,
  onUseCard,
}: StrategyCardModalProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [remoteNum, setRemoteNum] = useState<number>(3);
  const [targetId, setTargetId] = useState<string>('');

  useEffect(() => {
    if (!open) {
      setSelectedIdx(null);
      setTargetId('');
    }
  }, [open]);

  if (!open) return null;

  const hand = player.strategyCards ?? [];
  const handLimit = getPlayerStrategyHandLimit(player);
  const usedThisTurn = Boolean(player.usedStrategyCardThisTurn);
  const nodeMap = new Map(
    (game.mapNodes ?? Object.values(MAP_NODE_MAP)).map((n) => [n.id, n])
  );

  const weatherId = game.config.ecoWeather ? game.ecoWeather?.currentId : null;
  const myRiding = player.ridingAnimalId
    ? player.animals.find((a) => a.instanceId === player.ridingAnimalId)
    : undefined;
  const myRidingDef = myRiding ? getAnimalDef(myRiding.animalId) : null;
  const myEffectivePower =
    myRiding && myRidingDef
      ? myRidingDef.attack +
        myRiding.bonusAttack +
        (player.tempAttackBoost ?? 0) +
        (player.ghostAttackBoost ?? 0) +
        getOwnerPassiveDuelAttackBonus(player, game.config) +
        calcWeatherDuelPowerBonus(myRidingDef.tags, 'attacker', weatherId)
      : 0;

  const getCandidatesFor = (kind: StrategyCardKind) => {
    const isFixedTeam = game.config.teamMode === 'fixed_2v2';
    const isBossHunt = game.config.teamMode === 'boss_hunt';
    const others = game.players.filter(
      (p) =>
        p.id !== player.id &&
        !p.bankrupt &&
        p.jailTurnsLeft === 0 &&
        !(isFixedTeam && player.teamId && p.teamId && player.teamId === p.teamId) &&
        !(isBossHunt && player.factionRole && p.factionRole === player.factionRole) &&
        !isTeamAegisActive(game, p.teamId)
    );
    if (kind === 'swap_mount') {
      // 魔王本命兽王免疫【坐骑掉包卡】
      return others.filter((p) => p.ridingAnimalId !== null && !(isBossHunt && p.factionRole === 'boss'));
    }
    if (kind === 'duel_challenge' || kind === 'team_duel_challenge') {
      return others.filter((p) => p.ridingAnimalId !== null);
    }
    if (kind === 'cull_animal') {
      return others.filter((p) => p.animals.length > 0);
    }
    if (kind === 'banish_loop') {
      return others.filter((p) => !p.position.startsWith('branch_c2_'));
    }
    if (kind === 'cash_raid') {
      return others.filter((p) => p.cash > 0);
    }
    if (kind === 'freeze_turn') {
      return others.filter((p) => (p.skipTurnsLeft ?? 0) === 0);
    }
    return others;
  };

  const getTierCls = (tier: string) => {
    if (tier === '稀有王牌') return 'bg-gradient-to-r from-amber-500 to-rose-500 text-white';
    if (tier === '强力对抗') return 'bg-rose-100 text-rose-700';
    return 'bg-sky-100 text-sky-700';
  };

  const handleSelectCard = (idx: number, kind: StrategyCardKind) => {
    if (selectedIdx === idx) {
      setSelectedIdx(null);
      return;
    }
    setSelectedIdx(idx);
    const cands = getCandidatesFor(kind);
    setTargetId(cands[0]?.id ?? '');
  };

  const getTeamMountedCount = (teamId?: TeamId) =>
    teamId
      ? game.players.filter(
          (p) =>
            p.teamId === teamId &&
            !p.bankrupt &&
            p.jailTurnsLeft === 0 &&
            p.ridingAnimalId !== null
        ).length
      : 0;
  const isFixedTeamMode = game.config.teamMode === 'fixed_2v2';
  const isBossHuntMode = game.config.teamMode === 'boss_hunt';
  const myTeamMountedCount = isFixedTeamMode ? getTeamMountedCount(player.teamId) : 0;
  const allianceMountedCount = isBossHuntMode
    ? game.players.filter(
        (p) =>
          p.factionRole === 'alliance' &&
          !p.bankrupt &&
          p.jailTurnsLeft === 0 &&
          p.ridingAnimalId !== null
      ).length
    : 0;

  const submitDirect = (kind: StrategyCardKind) => {
    onClose();
    onUseCard({ type: 'USE_STRATEGY_CARD', cardKind: kind });
  };

  const submitConfigured = (kind: StrategyCardKind) => {
    if (kind === 'remote_dice') {
      onClose();
      onUseCard({ type: 'USE_STRATEGY_CARD', cardKind: kind, remoteSteps: remoteNum });
      return;
    }
    if (!targetId) return;
    let duelFormat: '1v1' | '2v2' | undefined;
    if (isFixedTeamMode && (kind === 'duel_challenge' || kind === 'team_duel_challenge')) {
      const targetPlayer = game.players.find((p) => p.id === targetId);
      const targetMountedCount = getTeamMountedCount(targetPlayer?.teamId);
      duelFormat = myTeamMountedCount >= 2 && targetMountedCount >= 2 ? '2v2' : '1v1';
    }
    onClose();
    onUseCard({
      type: 'USE_STRATEGY_CARD',
      cardKind: kind,
      targetPlayerId: targetId,
      ...(duelFormat ? { duelFormat } : {}),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border-2 border-violet-300 bg-[#FAF6ED] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部 */}
        <div className="flex shrink-0 items-center justify-between bg-gradient-to-r from-violet-600 via-fuchsia-600 to-indigo-600 px-3.5 py-2.5 text-white sm:px-5 sm:py-3.5">
          <div>
            <h3 className="flex items-center gap-1.5 text-sm font-black sm:gap-2 sm:text-lg">
              <Sparkles className="h-4 w-4 text-amber-200 sm:h-5 sm:w-5" />
              策略手牌槽 ({hand.length} / {handLimit})
            </h3>
            <p className="mt-0.5 text-[10px] font-medium text-violet-100 sm:text-[11px]">
              每回合投骰前限用 1 张（上限 {handLimit} 张，满槽抽卡时可自选替换或放弃）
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

        {/* 内容区 */}
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3 sm:space-y-2.5 sm:p-4">
          {usedThisTurn && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-extrabold text-amber-800">
              ⏳ 本回合已使用过 1 张主动策略卡，请点击「投掷骰子」继续行动！
            </div>
          )}

          {hand.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-violet-200 bg-white/70 py-10 text-center">
              <div className="text-3xl">🃏</div>
              <div className="mt-2 text-sm font-black text-slate-700">当前手牌空空如也</div>
              <p className="mt-1 text-xs text-slate-500">
                踩到奇遇抽奖格有机会抽中 16 种战术策略卡！
              </p>
            </div>
          ) : (
            hand.map((kind, idx) => {
              const meta = STRATEGY_CARD_META[kind];
              const isExpanded = selectedIdx === idx;
              const candidates = getCandidatesFor(kind);
              const duelNoMount =
                (kind === 'duel_challenge' || kind === 'team_duel_challenge' || kind === 'swap_mount') &&
                !myRiding;
              const activeMountCount = game.players.filter(
                (p) => !p.bankrupt && p.jailTurnsLeft === 0 && p.ridingAnimalId !== null
              ).length;
              const isFixedTeam = game.config.teamMode === 'fixed_2v2';
              const teamDuelBlocked =
                kind === 'team_duel_challenge' &&
                !isFixedTeam &&
                !(isBossHuntMode && allianceMountedCount >= 2) &&
                (!game.config.redStarTeamDuel || activeMountCount < TEAM_DUEL_MIN_ACTIVE_RIDING);
              const isPassiveCounter = meta.targetType === 'passive_counter';
              const noTarget =
                (meta.targetType === 'opponent_any' ||
                  meta.targetType === 'opponent_non_jail' ||
                  meta.targetType === 'opponent_non_jail_non_loop' ||
                  meta.targetType === 'opponent_with_animal' ||
                  meta.targetType === 'opponent_riding') &&
                candidates.length === 0;
              const cardBlocked = Boolean(
                disabled || usedThisTurn || duelNoMount || teamDuelBlocked || noTarget || isPassiveCounter
              );

              return (
                <div
                  key={`${kind}-${idx}`}
                  className={`rounded-2xl border-2 bg-white p-2.5 shadow-xs transition sm:p-3 ${
                    isExpanded ? 'border-violet-500 ring-2 ring-violet-200' : 'border-violet-200/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2 sm:gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-lg ring-1 ring-violet-200 sm:h-10 sm:w-10 sm:text-2xl">
                        {meta.emoji}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                          <span className="text-xs font-black text-slate-900 sm:text-sm">{meta.name}</span>
                          <span
                            className={`rounded-full px-1.5 py-0.2 text-[9px] font-extrabold sm:px-2 sm:py-0.5 sm:text-[10px] ${getTierCls(
                              meta.tierLabel
                            )}`}
                          >
                            {meta.tierLabel}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-snug font-bold text-slate-800 sm:mt-1 sm:text-xs sm:leading-relaxed">
                          {meta.description}
                        </p>
                      </div>
                    </div>

                    {meta.targetType === 'passive_counter' ? (
                      <span
                        className="shrink-0 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 sm:px-3 sm:py-1.5 sm:text-xs"
                        title="被动防御卡：对手对你发动攻击或狙击时自动弹窗抵消"
                      >
                        🛡️ 持牌防身
                      </span>
                    ) : meta.targetType === 'none' ? (
                      <button
                        type="button"
                        disabled={cardBlocked}
                        onClick={() => submitDirect(kind)}
                        className="shrink-0 rounded-xl bg-violet-600 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-xs transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 sm:px-3 sm:py-1.5 sm:text-xs"
                      >
                        使用
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={cardBlocked}
                        onClick={() => handleSelectCard(idx, kind)}
                        className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold shadow-xs transition disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 ${
                          isExpanded
                            ? 'bg-slate-700 text-white'
                            : 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white hover:brightness-110'
                        }`}
                      >
                        {duelNoMount
                          ? '需先骑行'
                          : teamDuelBlocked
                            ? '需4人持骑'
                            : noTarget
                              ? '暂无目标'
                              : isExpanded
                                ? '收起'
                                : '选择发动'}
                      </button>
                    )}
                  </div>

                  {/* 参数选择区 */}
                  {isExpanded && !cardBlocked && (
                    <div className="mt-3 space-y-2.5 rounded-xl border border-violet-100 bg-violet-50/70 p-2.5">

                      {kind === 'remote_dice' && (
                        <>
                          <div className="text-[11px] font-bold text-emerald-900">
                            选择本次要前进的精准步数（确认后直接出发）：
                          </div>
                          <div className="grid grid-cols-6 gap-1.5">
                            {[1, 2, 3, 4, 5, 6].map((num) => (
                              <button
                                key={num}
                                type="button"
                                onClick={() => setRemoteNum(num)}
                                className={`rounded-xl border-2 py-2 text-sm font-black transition ${
                                  remoteNum === num
                                    ? 'border-emerald-600 bg-emerald-600 text-white shadow'
                                    : 'border-emerald-200 bg-white text-slate-700 hover:bg-emerald-50'
                                }`}
                              >
                                {num}
                              </button>
                            ))}
                          </div>
                        </>
                      )}

                      {(meta.targetType === 'opponent_any' ||
                        meta.targetType === 'opponent_non_jail' ||
                        meta.targetType === 'opponent_non_jail_non_loop' ||
                        meta.targetType === 'opponent_with_animal' ||
                        meta.targetType === 'opponent_riding') && (
                        <>
                          <div className="flex items-center justify-between text-[11px] font-bold text-rose-900">
                            <span>选择目标对手：</span>
                            {(kind === 'duel_challenge' || kind === 'team_duel_challenge' || kind === 'swap_mount') && myRidingDef && (
                              <span className="inline-flex items-center gap-1 text-amber-800">
                                <Swords className="h-3.5 w-3.5" /> 我方：{myRidingDef.name} (
                                {myEffectivePower})
                              </span>
                            )}
                          </div>
                          <div className="space-y-1.5">
                            {candidates.map((c) => {
                              const cMount = c.ridingAnimalId
                                ? c.animals.find((a) => a.instanceId === c.ridingAnimalId)
                                : undefined;
                              const cDef = cMount ? getAnimalDef(cMount.animalId) : null;
                              const defWeather = cDef
                                ? getWeatherDuelBonusBreakdown(cDef.tags, 'defender', weatherId)
                                : { totalBonus: 0, baseTagBonus: 0, climbDefendBonus: 0 };
                              const cPower =
                                cMount && cDef
                                  ? cDef.attack +
                                    cMount.bonusAttack +
                                    (c.tempAttackBoost ?? 0) +
                                    defWeather.totalBonus
                                  : 0;
                              const posName = nodeMap.get(c.position)?.name ?? c.position;
                              const selected = targetId === c.id;
                              const cTeamMeta =
                                isFixedTeamMode && c.teamId ? TEAM_META[c.teamId] : null;
                              const cBossRole = isBossHuntMode ? c.factionRole : undefined;
                              const isDuelCard =
                                kind === 'duel_challenge' || kind === 'team_duel_challenge';
                              const cTeamMountedCount =
                                isFixedTeamMode && isDuelCard ? getTeamMountedCount(c.teamId) : 0;
                              const cCan2v2 =
                                isFixedTeamMode &&
                                isDuelCard &&
                                myTeamMountedCount >= 2 &&
                                cTeamMountedCount >= 2;
                              const cBoss2v1 =
                                isBossHuntMode &&
                                isDuelCard &&
                                player.factionRole === 'alliance' &&
                                allianceMountedCount >= 2;
                              return (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => setTargetId(c.id)}
                                  className={`flex w-full items-center justify-between gap-2 rounded-xl border-2 px-2.5 py-2 text-left text-xs transition ${
                                    selected
                                      ? 'border-violet-600 bg-white ring-2 ring-violet-300'
                                      : 'border-slate-200 bg-white/80 hover:border-violet-300'
                                  }`}
                                >
                                  <div className="flex min-w-0 items-center gap-2">
                                    <span
                                      className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-white"
                                      style={{ borderColor: cTeamMeta ? cTeamMeta.color : c.color }}
                                    >
                                      <PlayerAvatar
                                        avatarEmoji={c.avatarEmoji}
                                        avatarImage={c.avatarImage}
                                        alt={c.name}
                                        className="h-full w-full"
                                        emojiClassName="text-base"
                                      />
                                    </span>
                                    <div className="min-w-0">
                                      <div className="flex flex-wrap items-center gap-1 font-black text-slate-900">
                                        {cTeamMeta && (
                                          <span
                                            className="inline-flex items-center gap-0.5 rounded border px-1 py-0.2 text-[9px] font-black"
                                            style={{
                                              backgroundColor: cTeamMeta.badgeBg,
                                              borderColor: cTeamMeta.borderTint,
                                              color: cTeamMeta.textColor,
                                            }}
                                          >
                                            {cTeamMeta.emoji} {cTeamMeta.shortName}
                                          </span>
                                        )}
                                        {cBossRole && (() => {
                                          const aMeta =
                                            cBossRole === 'alliance'
                                              ? getBossAllianceTeamMeta(c.teamId ?? game.config.bossAllianceTeamColor)
                                              : null;
                                          return (
                                            <span
                                              className="inline-flex items-center gap-0.5 rounded border px-1 py-0.2 text-[9px] font-black"
                                              style={
                                                cBossRole === 'boss'
                                                  ? {
                                                      borderColor: '#A855F7',
                                                      backgroundColor: BOSS_FACTION_META.color,
                                                      color: BOSS_FACTION_META.solidTextColor,
                                                    }
                                                  : {
                                                      borderColor: aMeta?.borderTint,
                                                      backgroundColor: aMeta?.color ?? '#2563EB',
                                                      color: aMeta?.solidTextColor ?? '#FFFFFF',
                                                    }
                                              }
                                            >
                                              {cBossRole === 'boss' ? '👑魔王' : '🛡️勇者'}
                                            </span>
                                          );
                                        })()}
                                        <span className="truncate">{c.name}</span>
                                        {isFixedTeamMode && isDuelCard && (
                                          <span
                                            className={`rounded px-1 py-0.2 text-[9px] font-black ${
                                              cCan2v2
                                                ? 'bg-indigo-100 text-indigo-800'
                                                : 'bg-amber-100 text-amber-800'
                                            }`}
                                          >
                                            {cCan2v2 ? '🤝 只能2v2双打' : '⚔️ 1v1单打'}
                                          </span>
                                        )}
                                        {isBossHuntMode && isDuelCard && cBossRole === 'boss' && (
                                          <span className="rounded bg-purple-100 px-1 py-0.2 text-[9px] font-black text-purple-900">
                                            {cBoss2v1 ? '⚔️ 自动集结盟友2v1讨伐' : '⚔️ 1v1单挑魔王'}
                                          </span>
                                        )}
                                        {cBossRole === 'boss' &&
                                          (kind === 'freeze_turn' || kind === 'banish_loop') &&
                                          Boolean(c.bossTenacity) && (
                                            <span className="rounded bg-fuchsia-100 px-1 py-0.2 text-[9px] font-black text-fuchsia-900">
                                              💠 有霸体盾(此卡先破盾)
                                            </span>
                                          )}
                                        {cBossRole === 'boss' &&
                                          kind === 'cull_animal' &&
                                          c.animals.length === 1 &&
                                          c.animals[0]?.isBossCore && (
                                            <span className="rounded bg-amber-100 px-1 py-0.2 text-[9px] font-black text-amber-900">
                                              🛡️ 本命兽王免疫秒杀(虚弱-200+赔300金)
                                            </span>
                                          )}
                                        {game.config.winAnimalCount - c.animals.length <= 2 && (
                                          <span className="rounded bg-rose-100 px-1 py-0.2 text-[10px] font-black text-rose-700">
                                            ⚠️ 差{Math.max(1, game.config.winAnimalCount - c.animals.length)}只赢
                                          </span>
                                        )}
                                        {c.tempSlowCurse && (
                                          <span className="rounded bg-cyan-100 px-1 py-0.2 text-[10px] text-cyan-800">
                                            🧊已减速
                                          </span>
                                        )}
                                      </div>
                                      <div className="truncate text-[10px] font-medium text-slate-500">
                                        {(kind === 'duel_challenge' || kind === 'team_duel_challenge' || kind === 'swap_mount') && cDef ? (
                                          <span className="inline-flex flex-wrap items-center gap-1 font-bold text-rose-700">
                                            <AnimalAvatar
                                              animalId={cDef.id}
                                              className="h-3.5 w-3.5"
                                              emojiClassName="text-[10px]"
                                            />
                                            <span>
                                              {cDef.name} (战力 {cPower}
                                              {defWeather.baseTagBonus > 0 ? ` · 含天气+${defWeather.baseTagBonus}` : ''})
                                            </span>
                                            {defWeather.climbDefendBonus > 0 && (
                                              <span className="rounded bg-violet-100 px-1 py-0.2 text-[9.5px] font-black text-violet-800">
                                                🌙 被挑战迎战+{defWeather.climbDefendBonus}
                                              </span>
                                            )}
                                          </span>
                                        ) : kind === 'cash_raid' ? (
                                          <span className="font-bold text-amber-700">
                                            现金 {c.cash} · 可掠夺{' '}
                                            {Math.min(
                                              c.cash,
                                              cBossRole === 'boss' ? BOSS_HUNT_CASH_RAID_CAP : 600,
                                              Math.max(200, Math.round(c.cash * 0.2))
                                            )}{' '}
                                            金币{cBossRole === 'boss' ? ' (魔王封顶300)' : ''}
                                          </span>
                                        ) : (
                                          <span>
                                            位于【{posName}】 · 动物 {c.animals.length} 只
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  <span
                                    className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-black ${
                                      selected
                                        ? 'bg-violet-600 text-white'
                                        : 'bg-slate-100 text-slate-500'
                                    }`}
                                  >
                                    {selected ? '已选' : '选择'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </>
                      )}

                      {isFixedTeamMode &&
                        (kind === 'duel_challenge' || kind === 'team_duel_challenge') &&
                        (() => {
                          const picked = candidates.find((c) => c.id === targetId);
                          if (!picked || !picked.teamId) return null;
                          const pickedTeamMeta = TEAM_META[picked.teamId];
                          const pickedMounted = getTeamMountedCount(picked.teamId);
                          const is2v2Locked = myTeamMountedCount >= 2 && pickedMounted >= 2;
                          return (
                            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5">
                              <button
                                type="button"
                                disabled={is2v2Locked}
                                className={`rounded-lg px-2 py-1.5 text-[11px] font-black transition ${
                                  !is2v2Locked
                                    ? 'bg-amber-500 text-white shadow-xs'
                                    : 'cursor-not-allowed bg-slate-100 text-slate-400'
                                }`}
                              >
                                ⚔️ 1v1 单打
                                <div className="text-[9.5px] font-medium">
                                  {is2v2Locked
                                    ? '🚫 满足双打不可单挑'
                                    : pickedMounted < 2
                                      ? `${pickedTeamMeta.shortName}仅1骑可单打`
                                      : '我方仅1骑可单打'}
                                </div>
                              </button>
                              <button
                                type="button"
                                disabled={!is2v2Locked}
                                className={`rounded-lg px-2 py-1.5 text-[11px] font-black transition ${
                                  is2v2Locked
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'cursor-not-allowed bg-slate-100 text-slate-400'
                                }`}
                              >
                                🤝 2v2 双打
                                <div className="text-[9.5px] font-medium">
                                  {is2v2Locked ? '双方满2骑锁定双打' : '需双方均满2骑'}
                                </div>
                              </button>
                            </div>
                          );
                        })()}

                      <button
                        type="button"
                        onClick={() => submitConfigured(kind)}
                        className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-2 text-xs font-black text-white shadow hover:brightness-110"
                      >
                        {kind === 'remote_dice'
                          ? `🎲 确定走 ${remoteNum} 步并立即出发`
                          : kind === 'freeze_turn'
                            ? '🔒 确认封锁并限制其 1 回合'
                            : kind === 'cull_animal'
                              ? '💀 确认射出断魂暗箭（随机斩杀 1 只动物）'
                              : kind === 'cash_raid'
                                ? '💰 确认发动劫富掠夺令'
                                : kind === 'banish_loop'
                                  ? '😈 确认放逐进南境魔鬼转盘'
                                  : kind === 'swap_mount'
                                    ? '🔀 确认强行掉包互换坐骑'
                                    : isFixedTeamMode &&
                                        (kind === 'duel_challenge' || kind === 'team_duel_challenge')
                                      ? (() => {
                                          const picked = candidates.find((c) => c.id === targetId);
                                          const pickedMeta =
                                            picked?.teamId ? TEAM_META[picked.teamId] : null;
                                          const can2v2 =
                                            picked?.teamId &&
                                            myTeamMountedCount >= 2 &&
                                            getTeamMountedCount(picked.teamId) >= 2;
                                          return can2v2
                                            ? `🤝 确认向【${pickedMeta?.name ?? '敌队'}】发起 2v2 双打`
                                            : `⚔️ 确认向【${pickedMeta?.shortName ?? ''}${picked?.name ?? '对手'}】发起 1v1 单打`;
                                        })()
                                      : kind === 'team_duel_challenge'
                                        ? '🤝 确认发起 2v2 双打蛇形点将'
                                        : '✨ 确认对该对手发动'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
