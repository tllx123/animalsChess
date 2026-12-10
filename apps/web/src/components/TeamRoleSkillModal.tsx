import { useEffect, useMemo, useState } from 'react';
import {
  STRATEGY_CARD_META,
  TEAM_ASTROLOGER_SKILL_COOLDOWN,
  TEAM_BOND_GAIN_ROLE_ASSIST,
  TEAM_COURIER_SKILL_COOLDOWN,
  TEAM_META,
  TEAM_ROLE_META,
  TEAM_SCOUT_SKILL_COOLDOWN,
  TEAM_TINKER_SKILL_COOLDOWN,
  TINKER_BOUNTY_CASH,
  TINKER_TOLL_SABOTAGE_MAX_DISCOUNT,
  TINKER_TOLL_SABOTAGE_RATE,
  getAnimalDef,
  getPlayerStrategyHandLimit,
  isTeamAegisActive,
  type GameActionPayload,
  type GameState,
  type PlayerState,
} from '@animal-monopoly/shared';
import { ArrowRight, RefreshCw, Sparkles, X } from 'lucide-react';
import { AnimalAvatar } from './AnimalAvatar';
import { PlayerAvatar } from './PlayerAvatar';

export type TeamRoleSkillAction = Extract<
  GameActionPayload,
  | { type: 'TEAM_SCOUT_SKILL' }
  | { type: 'TEAM_COURIER_SKILL' }
  | { type: 'TEAM_TINKER_SKILL' }
  | { type: 'TEAM_ASTROLOGER_SKILL' }
>;

interface TeamRoleSkillModalProps {
  open: boolean;
  game: GameState;
  player: PlayerState;
  disabled?: boolean;
  previewOnlyReason?: string;
  onClose: () => void;
  onCast: (action: TeamRoleSkillAction) => void;
}

/** 获取玩家当前骑乘（或首位）动物 ID，用于在主动技卡片中展示实体动物插画 */
function getPlayerShowcaseAnimalId(p?: PlayerState | null): string | null {
  if (!p || p.animals.length === 0) return null;
  if (p.ridingAnimalId) {
    const riding = p.animals.find((a) => a.instanceId === p.ridingAnimalId);
    if (riding) return riding.animalId;
  }
  return p.animals[0]?.animalId ?? null;
}

/** 固定组队 2v2 职业主动技双框弹窗（对齐魔王前置选择样式，可随时关闭暂不发动） */
export function TeamRoleSkillModal({
  open,
  game,
  player,
  disabled: rawDisabled,
  previewOnlyReason,
  onClose,
  onCast,
}: TeamRoleSkillModalProps) {
  const disabled = Boolean(rawDisabled || previewOnlyReason);
  const roleId = player.teamRole;
  const roleMeta = roleId ? TEAM_ROLE_META[roleId] : undefined;
  const teamMeta = player.teamId ? TEAM_META[player.teamId] : undefined;

  const [selectedCardIdx, setSelectedCardIdx] = useState(0);
  const [selectedEnemyId, setSelectedEnemyId] = useState<string>('');

  const hand = player.strategyCards ?? [];
  const handLimit = getPlayerStrategyHandLimit(player);

  const ally = useMemo(
    () =>
      game.players.find(
        (p) =>
          p.id !== player.id &&
          Boolean(player.teamId && p.teamId === player.teamId)
      ),
    [game.players, player.id, player.teamId]
  );

  const enemies = useMemo(
    () =>
      game.players.filter(
        (p) =>
          p.id !== player.id &&
          !p.bankrupt &&
          p.jailTurnsLeft === 0 &&
          (!player.teamId || p.teamId !== player.teamId)
      ),
    [game.players, player.id, player.teamId]
  );

  // 弹窗打开或手牌/敌方列表变化时自动对齐默认选中索引
  useEffect(() => {
    if (!open) return;
    setSelectedCardIdx((prev) => (hand.length > 0 ? Math.min(prev, hand.length - 1) : 0));
    setSelectedEnemyId((prev) => {
      if (prev && enemies.some((e) => e.id === prev)) return prev;
      const firstUnprotected = enemies.find((e) => !isTeamAegisActive(game, e.teamId));
      return firstUnprotected?.id ?? enemies[0]?.id ?? '';
    });
  }, [open, hand.length, enemies, game]);

  if (!open || !roleId || !roleMeta) return null;
  if (roleId !== 'scout' && roleId !== 'courier' && roleId !== 'tinker' && roleId !== 'astrologer') {
    return null;
  }

  const readyRound =
    roleId === 'scout'
      ? (player.scoutSkillReadyRound ?? 1)
      : roleId === 'courier'
        ? (player.courierSkillReadyRound ?? 1)
        : roleId === 'tinker'
          ? (player.tinkerSkillReadyRound ?? 1)
          : (player.astrologerSkillReadyRound ?? 1);
  const cooldownRounds =
    roleId === 'astrologer'
      ? TEAM_ASTROLOGER_SKILL_COOLDOWN
      : roleId === 'courier'
        ? TEAM_COURIER_SKILL_COOLDOWN
        : roleId === 'tinker'
          ? TEAM_TINKER_SKILL_COOLDOWN
          : TEAM_SCOUT_SKILL_COOLDOWN;
  const isReady = game.round >= readyRound;
  const bondEnabled = Boolean(game.config.teamBondUltimate);

  const skillTitle =
    roleId === 'scout'
      ? '疾风神行'
      : roleId === 'courier'
        ? '锦囊调度'
        : roleId === 'tinker'
          ? '战术干扰'
          : '星轨微调';

  const statusPillText = !isReady
    ? `⏳ 第 ${readyRound} 轮就绪`
    : roleId === 'courier' && hand.length === 0
      ? '⚠️ 暂无策略手牌'
      : '✅ 本回合可发动';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border-2 border-indigo-200 bg-[#FAF6ED] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 弹窗头部 */}
        <div className="shrink-0 p-4 pb-3 sm:p-5 sm:pb-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-black text-white shadow-sm sm:px-3 sm:text-xs"
                style={{ backgroundColor: roleMeta.accentColor }}
              >
                {roleMeta.emoji} {roleMeta.name} · 主动技
              </span>
              {teamMeta && (
                <span
                  className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-black sm:text-[10.5px]"
                  style={{
                    backgroundColor: teamMeta.badgeBg,
                    borderColor: teamMeta.borderTint,
                    color: teamMeta.textColor,
                  }}
                >
                  {teamMeta.emoji} {teamMeta.name}
                </span>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span
                className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-black sm:px-2.5 sm:text-[11px] ${
                  isReady && !(roleId === 'courier' && hand.length === 0)
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {statusPillText}
              </span>
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 rounded-xl bg-slate-200/70 p-1.5 text-slate-600 transition hover:bg-slate-300/80"
                aria-label="关闭弹窗"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <h3 className="mt-2.5 text-lg font-black text-slate-900 sm:text-xl">
            选择发动【{skillTitle}】方式
          </h3>
          <p className="mt-0.5 text-xs font-semibold text-slate-600">
            冷却 {cooldownRounds} 轮 · 投骰前发动不消耗本回合掷骰行动，关闭弹窗即暂不发动。
          </p>
          {previewOnlyReason && (
            <div className="mt-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-[11px] font-black text-amber-800">
              ⏳ {previewOnlyReason}
            </div>
          )}
        </div>

        {/* 主体区域 */}
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-4 sm:px-5 sm:pb-5">
          {/* 1) 锦囊信使：锦囊调度（军令传策 vs 运筹重铸） */}
          {roleId === 'courier' && (() => {
            const safeIdx = hand.length > 0 ? Math.min(selectedCardIdx, hand.length - 1) : 0;
            const selectedKind = hand[safeIdx];
            const selectedMeta = selectedKind ? STRATEGY_CARD_META[selectedKind] : null;
            const allyHandCount = ally?.strategyCards?.length ?? 0;
            const allyLimit = ally ? getPlayerStrategyHandLimit(ally) : 3;
            const allyCanReceive = Boolean(ally && !ally.bankrupt && allyHandCount < allyLimit);
            const canTransfer = !disabled && isReady && hand.length > 0 && allyCanReceive;
            const canRecast = !disabled && isReady && hand.length > 0;
            const transferBlockReason = !isReady
              ? `冷却中，第 ${readyRound} 轮恢复可用`
              : hand.length === 0
                ? '当前手牌 0 张，需持有至少 1 张策略卡才可传牌'
                : !ally || ally.bankrupt
                  ? '暂无存活队友可接收策略卡'
                  : allyHandCount >= allyLimit
                    ? `队友 ${ally.name} 手牌已满（${allyHandCount}/${allyLimit} 张）`
                    : null;
            const recastBlockReason = !isReady
              ? `冷却中，第 ${readyRound} 轮恢复可用`
              : hand.length === 0
                ? '当前手牌 0 张，需持有至少 1 张策略卡才可重铸'
                : null;
            const myAnimalId = getPlayerShowcaseAnimalId(player);

            return (
              <>
                {hand.length > 0 ? (
                  <div className="rounded-2xl border border-cyan-200 bg-white/90 p-2.5">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-black text-cyan-900">
                      <span>第一步：点选要调度的策略手牌（当前 {hand.length}/{handLimit} 张）</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {hand.map((kind, idx) => {
                        const meta = STRATEGY_CARD_META[kind];
                        const isSel = idx === safeIdx;
                        return (
                          <button
                            key={`${kind}_${idx}`}
                            type="button"
                            onClick={() => setSelectedCardIdx(idx)}
                            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-black transition ${
                              isSel
                                ? 'border-cyan-600 bg-cyan-600 text-white shadow-sm'
                                : 'border-cyan-200 bg-cyan-50/70 text-slate-800 hover:bg-cyan-100'
                            }`}
                          >
                            <span>{meta.emoji}</span>
                            <span>{meta.name}</span>
                          </button>
                        );
                      })}
                    </div>
                    {selectedMeta && (
                      <div className="mt-1.5 text-[11px] font-semibold text-slate-600">
                        当前选中：{selectedMeta.emoji} <b>{selectedMeta.name}</b> — {selectedMeta.shortHint}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-extrabold text-amber-900">
                    ⚠️ 当前策略手牌为 0/{handLimit} 张。技能冷却虽已结束，但【军令传策】与【运筹重铸】都需要从现有手牌中选 1 张牌作为调度底牌。
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {/* 框 1：军令传策 */}
                  <button
                    type="button"
                    disabled={!canTransfer}
                    onClick={() => {
                      if (!canTransfer || !ally) return;
                      onClose();
                      onCast({
                        type: 'TEAM_COURIER_SKILL',
                        mode: 'transfer',
                        cardIndex: safeIdx,
                        targetPlayerId: ally.id,
                      });
                    }}
                    className={`flex flex-col items-stretch rounded-2xl border-2 p-4 text-left transition ${
                      canTransfer
                        ? 'border-cyan-400 bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-md hover:brightness-110 active:scale-[0.99]'
                        : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-85'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-base font-black">📤 军令传策</span>
                      <span
                        className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-black ${
                          canTransfer ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        {canTransfer
                          ? bondEnabled
                            ? `可发动 · 羁绊+${TEAM_BOND_GAIN_ROLE_ASSIST}%`
                            : '可发动'
                          : '暂不可用'}
                      </span>
                    </div>

                    {/* 图片展示区：玩家与队友头像 + 卡牌流转图 */}
                    <div
                      className={`mt-2.5 flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 ${
                        canTransfer ? 'bg-white/15 ring-1 ring-white/25' : 'bg-white/80 ring-1 ring-slate-200'
                      }`}
                    >
                      <div className="flex flex-col items-center">
                        <PlayerAvatar
                          avatarEmoji={player.avatarEmoji}
                          avatarImage={player.avatarImage}
                          alt={player.name}
                          className="h-10 w-10 border-2 border-white/80 bg-white shadow-xs"
                          emojiClassName="text-lg"
                        />
                        <span className="mt-0.5 text-[10px] font-bold">我 +1新卡</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <span className="text-lg leading-none">{selectedMeta?.emoji ?? '🃏'}</span>
                        <ArrowRight className="mt-0.5 h-4 w-4" />
                      </div>
                      <div className="flex flex-col items-center">
                        {ally ? (
                          <PlayerAvatar
                            avatarEmoji={ally.avatarEmoji}
                            avatarImage={ally.avatarImage}
                            alt={ally.name}
                            className="h-10 w-10 border-2 border-white/80 bg-white shadow-xs"
                            emojiClassName="text-lg"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-base">
                            🤝
                          </div>
                        )}
                        <span className="mt-0.5 max-w-[72px] truncate text-[10px] font-bold">
                          {ally ? ally.name : '队友'}
                        </span>
                      </div>
                    </div>

                    <p
                      className={`mt-2.5 text-xs leading-relaxed font-semibold ${
                        canTransfer ? 'text-cyan-50' : 'text-slate-500'
                      }`}
                    >
                      将选中的{' '}
                      <b>{selectedMeta ? `【${selectedMeta.name}】` : '1 张策略卡'}</b>{' '}
                      传给队友 {ally ? ally.name : ''}，并自己立刻补抽 <b>1 张全新策略卡</b>！
                    </p>
                    {transferBlockReason && (
                      <div className="mt-2 rounded-lg bg-rose-100/90 px-2 py-1 text-[10.5px] font-extrabold text-rose-700">
                        ⏳ {transferBlockReason}
                      </div>
                    )}
                  </button>

                  {/* 框 2：运筹重铸 */}
                  <button
                    type="button"
                    disabled={!canRecast}
                    onClick={() => {
                      if (!canRecast) return;
                      onClose();
                      onCast({
                        type: 'TEAM_COURIER_SKILL',
                        mode: 'recast',
                        cardIndex: safeIdx,
                      });
                    }}
                    className={`flex flex-col items-stretch rounded-2xl border-2 p-4 text-left transition ${
                      canRecast
                        ? 'border-indigo-400 bg-gradient-to-br from-indigo-50 via-violet-50 to-sky-50 text-slate-900 shadow-sm hover:border-indigo-600 hover:bg-indigo-100/70 active:scale-[0.99]'
                        : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-85'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-base font-black">🔄 运筹重铸 · 1换2</span>
                      <span
                        className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-black ${
                          canRecast ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        {canRecast ? '可发动' : '暂不可用'}
                      </span>
                    </div>

                    {/* 图片展示区：玩家与坐骑图 + 卡牌重铸图 */}
                    <div
                      className={`mt-2.5 flex items-center justify-center gap-2.5 rounded-xl px-3 py-2.5 ${
                        canRecast ? 'bg-white ring-1 ring-indigo-200' : 'bg-white/80 ring-1 ring-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        <PlayerAvatar
                          avatarEmoji={player.avatarEmoji}
                          avatarImage={player.avatarImage}
                          alt={player.name}
                          className="h-10 w-10 border-2 border-indigo-200 bg-white shadow-xs"
                          emojiClassName="text-lg"
                        />
                        {myAnimalId && (
                          <AnimalAvatar
                            animalId={myAnimalId}
                            className="h-10 w-10 rounded-xl border border-indigo-100 bg-indigo-50/70"
                            emojiClassName="text-xl"
                          />
                        )}
                      </div>
                      <RefreshCw
                        className={`h-4 w-4 ${canRecast ? 'text-indigo-600' : 'text-slate-400'}`}
                      />
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-200 bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-xs">
                        <Sparkles className="h-5 w-5" />
                      </div>
                    </div>

                    <p
                      className={`mt-2.5 text-xs leading-relaxed font-semibold ${
                        canRecast ? 'text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      弃置选中的{' '}
                      <b>{selectedMeta ? `【${selectedMeta.name}】` : '1 张策略卡'}</b>
                      ，重抽 <b>2 张与原卡不同</b> 的新卡！
                      {hand.length >= handLimit
                        ? `（当前已满 ${hand.length}/${handLimit} 张，抽后可从全部 ${hand.length + 1} 张中自选丢弃 1 张）`
                        : '（未超上限直接净赚 +1 张手牌）'}
                    </p>
                    {recastBlockReason && (
                      <div className="mt-2 rounded-lg bg-rose-100/90 px-2 py-1 text-[10.5px] font-extrabold text-rose-700">
                        ⏳ {recastBlockReason}
                      </div>
                    )}
                  </button>
                </div>
              </>
            );
          })()}

          {/* 2) 机关巧匠：战术干扰（迟滞绊马 vs 拆台掩护） */}
          {roleId === 'tinker' && (() => {
            const targetEnemy = enemies.find((e) => e.id === selectedEnemyId) ?? enemies[0];
            const aegisProtected = targetEnemy ? isTeamAegisActive(game, targetEnemy.teamId) : false;
            const alreadySlowed = Boolean(targetEnemy?.tinkerSlowByPlayerId);
            const alreadySabotaged = Boolean(targetEnemy?.tinkerTollSabotage);
            const canSlow =
              !disabled && isReady && Boolean(targetEnemy) && !aegisProtected && !alreadySlowed;
            const canSabotage =
              !disabled && isReady && Boolean(targetEnemy) && !aegisProtected && !alreadySabotaged;

            const slowBlockReason = !isReady
              ? `冷却中，第 ${readyRound} 轮恢复可用`
              : !targetEnemy
                ? '场上暂无可干扰的存活未入狱敌方'
                : aegisProtected
                  ? `${targetEnemy.name} 处于【绝对防线】庇护中，免疫干扰`
                  : alreadySlowed
                    ? `${targetEnemy.name} 身上已挂有【迟滞绊马】`
                    : null;
            const sabotageBlockReason = !isReady
              ? `冷却中，第 ${readyRound} 轮恢复可用`
              : !targetEnemy
                ? '场上暂无可干扰的存活未入狱敌方'
                : aegisProtected
                  ? `${targetEnemy.name} 处于【绝对防线】庇护中，免疫干扰`
                  : alreadySabotaged
                    ? `${targetEnemy.name} 身上已挂有【拆台掩护】`
                    : null;

            const enemyAnimalId = getPlayerShowcaseAnimalId(targetEnemy);
            const enemyAnimalDef = enemyAnimalId ? getAnimalDef(enemyAnimalId) : null;
            const pct = Math.round(TINKER_TOLL_SABOTAGE_RATE * 100);

            return (
              <>
                {enemies.length > 0 ? (
                  <div className="rounded-2xl border border-orange-200 bg-white/90 p-2.5">
                    <div className="mb-1.5 text-[11px] font-black text-orange-900">
                      第一步：选择要干扰的敌方玩家
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {enemies.map((e) => {
                        const isSel = targetEnemy?.id === e.id;
                        const eTeam = e.teamId ? TEAM_META[e.teamId] : null;
                        const eAegis = isTeamAegisActive(game, e.teamId);
                        return (
                          <button
                            key={e.id}
                            type="button"
                            onClick={() => setSelectedEnemyId(e.id)}
                            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-black transition ${
                              isSel
                                ? 'border-orange-600 bg-orange-600 text-white shadow-sm'
                                : 'border-orange-200 bg-orange-50/70 text-slate-800 hover:bg-orange-100'
                            }`}
                          >
                            <PlayerAvatar
                              avatarEmoji={e.avatarEmoji}
                              avatarImage={e.avatarImage}
                              alt={e.name}
                              className="h-5 w-5 border border-white/80 bg-white"
                              emojiClassName="text-xs"
                            />
                            <span>
                              {eTeam ? `${eTeam.emoji}` : ''} {e.name}
                            </span>
                            <span
                              className={`rounded px-1 text-[10px] ${
                                isSel ? 'bg-white/20 text-white' : 'bg-white text-orange-700'
                              }`}
                            >
                              {eAegis ? '🛡️防线' : `兽${e.animals.length}只`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-extrabold text-amber-900">
                    ⚠️ 当前敌方全员处于坐牢或破产状态，暂无可干扰目标。
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {/* 框 1：迟滞绊马 */}
                  <button
                    type="button"
                    disabled={!canSlow}
                    onClick={() => {
                      if (!canSlow || !targetEnemy) return;
                      onClose();
                      onCast({
                        type: 'TEAM_TINKER_SKILL',
                        mode: 'slow',
                        targetPlayerId: targetEnemy.id,
                      });
                    }}
                    className={`flex flex-col items-stretch rounded-2xl border-2 p-4 text-left transition ${
                      canSlow
                        ? 'border-orange-400 bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-md hover:brightness-110 active:scale-[0.99]'
                        : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-85'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-base font-black">🐌 迟滞绊马</span>
                      <span
                        className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-black ${
                          canSlow ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        {canSlow ? '可发动' : '暂不可用'}
                      </span>
                    </div>

                    <div
                      className={`mt-2.5 flex items-center justify-center gap-2.5 rounded-xl px-3 py-2.5 ${
                        canSlow ? 'bg-white/15 ring-1 ring-white/25' : 'bg-white/80 ring-1 ring-slate-200'
                      }`}
                    >
                      {targetEnemy && (
                        <PlayerAvatar
                          avatarEmoji={targetEnemy.avatarEmoji}
                          avatarImage={targetEnemy.avatarImage}
                          alt={targetEnemy.name}
                          className="h-11 w-11 border-2 border-white/80 bg-white shadow-xs"
                          emojiClassName="text-xl"
                        />
                      )}
                      {enemyAnimalId && (
                        <AnimalAvatar
                          animalId={enemyAnimalId}
                          className="h-11 w-11 rounded-xl border border-white/60 bg-white/90"
                          emojiClassName="text-2xl"
                        />
                      )}
                      <span className="rounded-lg bg-black/20 px-2 py-1 text-[11px] font-black">
                        🎲🎲 取小
                      </span>
                    </div>

                    <p
                      className={`mt-2.5 text-xs leading-relaxed font-semibold ${
                        canSlow ? 'text-orange-50' : 'text-slate-500'
                      }`}
                    >
                      令 {targetEnemy ? targetEnemy.name : '敌方'} 下次普通掷骰变为{' '}
                      <b>投 2 颗取较小值</b> 前进（与疾风神行抵消），触发结算时你额外获{' '}
                      <b>+{TINKER_BOUNTY_CASH} 金</b> 赏金！
                    </p>
                    {slowBlockReason && (
                      <div className="mt-2 rounded-lg bg-rose-100/90 px-2 py-1 text-[10.5px] font-extrabold text-rose-700">
                        ⏳ {slowBlockReason}
                      </div>
                    )}
                  </button>

                  {/* 框 2：拆台掩护 */}
                  <button
                    type="button"
                    disabled={!canSabotage}
                    onClick={() => {
                      if (!canSabotage || !targetEnemy) return;
                      onClose();
                      onCast({
                        type: 'TEAM_TINKER_SKILL',
                        mode: 'sabotage',
                        targetPlayerId: targetEnemy.id,
                      });
                    }}
                    className={`flex flex-col items-stretch rounded-2xl border-2 p-4 text-left transition ${
                      canSabotage
                        ? 'border-amber-400 bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 text-slate-900 shadow-sm hover:border-orange-500 hover:bg-orange-100/70 active:scale-[0.99]'
                        : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-85'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-base font-black">🚧 拆台掩护</span>
                      <span
                        className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-black ${
                          canSabotage ? 'bg-orange-600 text-white' : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        {canSabotage ? '可发动' : '暂不可用'}
                      </span>
                    </div>

                    <div
                      className={`mt-2.5 flex items-center justify-center gap-2.5 rounded-xl px-3 py-2.5 ${
                        canSabotage ? 'bg-white ring-1 ring-orange-200' : 'bg-white/80 ring-1 ring-slate-200'
                      }`}
                    >
                      {targetEnemy && (
                        <PlayerAvatar
                          avatarEmoji={targetEnemy.avatarEmoji}
                          avatarImage={targetEnemy.avatarImage}
                          alt={targetEnemy.name}
                          className="h-11 w-11 border-2 border-orange-200 bg-white shadow-xs"
                          emojiClassName="text-xl"
                        />
                      )}
                      {enemyAnimalId ? (
                        <AnimalAvatar
                          animalId={enemyAnimalId}
                          className="h-11 w-11 rounded-xl border border-orange-200 bg-orange-50"
                          emojiClassName="text-2xl"
                        />
                      ) : (
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-200 bg-orange-50 text-xl">
                          🐾
                        </div>
                      )}
                      <span
                        className={`rounded-lg px-2 py-1 text-[11px] font-black ${
                          canSabotage ? 'bg-orange-100 text-orange-800' : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        路费-{pct}%
                      </span>
                    </div>

                    <p
                      className={`mt-2.5 text-xs leading-relaxed font-semibold ${
                        canSabotage ? 'text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      令 {targetEnemy ? targetEnemy.name : '敌方'}
                      {enemyAnimalDef ? `（含${enemyAnimalDef.name}等）` : ''} 1 轮内过路费{' '}
                      <b>-{pct}%</b>（单次上限减 {TINKER_TOLL_SABOTAGE_MAX_DISCOUNT} 金）；队友踩中时你获{' '}
                      <b>+{TINKER_BOUNTY_CASH} 金</b> 赏金！
                    </p>
                    {sabotageBlockReason && (
                      <div className="mt-2 rounded-lg bg-rose-100/90 px-2 py-1 text-[10.5px] font-extrabold text-rose-700">
                        ⏳ {sabotageBlockReason}
                      </div>
                    )}
                  </button>
                </div>
              </>
            );
          })()}

          {/* 3) 疾风斥候 / 占星祭司：自己 vs 队友双框 */}
          {(roleId === 'scout' || roleId === 'astrologer') && (() => {
            const isScout = roleId === 'scout';
            const selfAlready = isScout
              ? Boolean(player.scoutDiceBoost)
              : Boolean(player.astrologerStepAdjust);
            const selfCanCast = !disabled && isReady && !player.bankrupt && player.jailTurnsLeft === 0 && !selfAlready;
            const selfBlockReason = !isReady
              ? `冷却中，第 ${readyRound} 轮恢复可用`
              : selfAlready
                ? `自己身上已挂有【${skillTitle}】增益`
                : null;

            const allyAlready = ally
              ? isScout
                ? Boolean(ally.scoutDiceBoost)
                : Boolean(ally.astrologerStepAdjust)
              : false;
            const allyCanCast =
              !disabled &&
              isReady &&
              Boolean(ally) &&
              !ally!.bankrupt &&
              ally!.jailTurnsLeft === 0 &&
              !allyAlready;
            const allyBlockReason = !isReady
              ? `冷却中，第 ${readyRound} 轮恢复可用`
              : !ally
                ? '暂无可选择的同队队友'
                : ally.bankrupt
                  ? `队友 ${ally.name} 已破产`
                  : ally.jailTurnsLeft > 0
                    ? `队友 ${ally.name} 正在坐牢，暂不可接受增益`
                    : allyAlready
                      ? `队友 ${ally.name} 身上已挂有【${skillTitle}】增益`
                      : null;

            const selfAnimalId = getPlayerShowcaseAnimalId(player);
            const allyAnimalId = getPlayerShowcaseAnimalId(ally);

            return (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {/* 框 1：对自己发动 */}
                <button
                  type="button"
                  disabled={!selfCanCast}
                  onClick={() => {
                    if (!selfCanCast) return;
                    onClose();
                    onCast(
                      isScout
                        ? { type: 'TEAM_SCOUT_SKILL', targetPlayerId: player.id }
                        : { type: 'TEAM_ASTROLOGER_SKILL', targetPlayerId: player.id }
                    );
                  }}
                  className={`flex flex-col items-stretch rounded-2xl border-2 p-4 text-left transition ${
                    selfCanCast
                      ? isScout
                        ? 'border-emerald-400 bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md hover:brightness-110 active:scale-[0.99]'
                        : 'border-violet-400 bg-gradient-to-br from-violet-600 to-purple-700 text-white shadow-md hover:brightness-110 active:scale-[0.99]'
                      : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-85'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-base font-black">
                      {isScout ? '🏃 自己发动' : '🔮 自己发动'}
                    </span>
                    <span
                      className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-black ${
                        selfCanCast ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {selfCanCast ? '本回合立刻生效' : '暂不可用'}
                    </span>
                  </div>

                  <div
                    className={`mt-2.5 flex items-center justify-center gap-2.5 rounded-xl px-3 py-2.5 ${
                      selfCanCast ? 'bg-white/15 ring-1 ring-white/25' : 'bg-white/80 ring-1 ring-slate-200'
                    }`}
                  >
                    <PlayerAvatar
                      avatarEmoji={player.avatarEmoji}
                      avatarImage={player.avatarImage}
                      alt={player.name}
                      className="h-11 w-11 border-2 border-white/80 bg-white shadow-xs"
                      emojiClassName="text-xl"
                    />
                    {selfAnimalId && (
                      <AnimalAvatar
                        animalId={selfAnimalId}
                        className="h-11 w-11 rounded-xl border border-white/60 bg-white/90"
                        emojiClassName="text-2xl"
                      />
                    )}
                    <span className="rounded-lg bg-black/20 px-2 py-1 text-[11px] font-black">
                      {isScout ? '双骰取大+1' : '步数 ±1 步'}
                    </span>
                  </div>

                  <p
                    className={`mt-2.5 text-xs leading-relaxed font-semibold ${
                      selfCanCast ? 'text-white/95' : 'text-slate-500'
                    }`}
                  >
                    {isScout
                      ? '本回合自己普通掷骰变为投 2 颗骰子取大再 +1 步，快速抢地或跨过敌方雷区！'
                      : '本回合自己普通掷骰后可在 -1 / 原点数 / +1 步中三选一，精准落点！'}
                  </p>
                  {selfBlockReason && (
                    <div className="mt-2 rounded-lg bg-rose-100/90 px-2 py-1 text-[10.5px] font-extrabold text-rose-700">
                      ⏳ {selfBlockReason}
                    </div>
                  )}
                </button>

                {/* 框 2：对队友发动 */}
                <button
                  type="button"
                  disabled={!allyCanCast}
                  onClick={() => {
                    if (!allyCanCast || !ally) return;
                    onClose();
                    onCast(
                      isScout
                        ? { type: 'TEAM_SCOUT_SKILL', targetPlayerId: ally.id }
                        : { type: 'TEAM_ASTROLOGER_SKILL', targetPlayerId: ally.id }
                    );
                  }}
                  className={`flex flex-col items-stretch rounded-2xl border-2 p-4 text-left transition ${
                    allyCanCast
                      ? isScout
                        ? 'border-emerald-300 bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 text-slate-900 shadow-sm hover:border-emerald-500 hover:bg-emerald-100/70 active:scale-[0.99]'
                        : 'border-violet-300 bg-gradient-to-br from-violet-50 via-fuchsia-50 to-indigo-50 text-slate-900 shadow-sm hover:border-violet-500 hover:bg-violet-100/70 active:scale-[0.99]'
                      : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-85'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="truncate text-base font-black">
                      🤝 赋予队友
                    </span>
                    <span
                      className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-black ${
                        allyCanCast
                          ? isScout
                            ? 'bg-emerald-600 text-white'
                            : 'bg-violet-600 text-white'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {allyCanCast
                        ? bondEnabled
                          ? `可发动 · 羁绊+${TEAM_BOND_GAIN_ROLE_ASSIST}%`
                          : '可发动'
                        : '暂不可用'}
                    </span>
                  </div>

                  <div
                    className={`mt-2.5 flex items-center justify-center gap-2.5 rounded-xl px-3 py-2.5 ${
                      allyCanCast
                        ? isScout
                          ? 'bg-white ring-1 ring-emerald-200'
                          : 'bg-white ring-1 ring-violet-200'
                        : 'bg-white/80 ring-1 ring-slate-200'
                    }`}
                  >
                    {ally ? (
                      <PlayerAvatar
                        avatarEmoji={ally.avatarEmoji}
                        avatarImage={ally.avatarImage}
                        alt={ally.name}
                        className="h-11 w-11 border-2 border-indigo-200 bg-white shadow-xs"
                        emojiClassName="text-xl"
                      />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-200 text-lg">
                        🤝
                      </div>
                    )}
                    {allyAnimalId && (
                      <AnimalAvatar
                        animalId={allyAnimalId}
                        className="h-11 w-11 rounded-xl border border-indigo-100 bg-indigo-50/70"
                        emojiClassName="text-2xl"
                      />
                    )}
                    <span
                      className={`rounded-lg px-2 py-1 text-[11px] font-black ${
                        allyCanCast
                          ? isScout
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-violet-100 text-violet-800'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {ally ? ally.name : '队友'}
                    </span>
                  </div>

                  <p
                    className={`mt-2.5 text-xs leading-relaxed font-semibold ${
                      allyCanCast ? 'text-slate-700' : 'text-slate-500'
                    }`}
                  >
                    {isScout
                      ? `为队友 ${ally ? ally.name : ''} 赋予【疾风神行】：对方下次普通掷骰投 2 颗取大再 +1 步！`
                      : `为队友 ${ally ? ally.name : ''} 赋予【星轨微调】：对方下次普通掷骰后可 ±1 步三选一！`}
                  </p>
                  {allyBlockReason && (
                    <div className="mt-2 rounded-lg bg-rose-100/90 px-2 py-1 text-[10.5px] font-extrabold text-rose-700">
                      ⏳ {allyBlockReason}
                    </div>
                  )}
                </button>
              </div>
            );
          })()}
        </div>

        {/* 底部关闭提示条 */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-amber-200/80 bg-white/75 px-4 py-2.5 sm:px-5">
          <span className="text-[11px] font-semibold text-slate-500">
            不想这回合发动？可直接关闭，冷却不会消耗
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-black text-slate-700 transition hover:bg-slate-100 active:scale-95"
          >
            暂不发动
          </button>
        </div>
      </div>
    </div>
  );
}
