import {
  ANIMALS,
  BALANCE_DUEL_ATK_BONUS,
  BALANCE_DUEL_CASH_REWARD,
  BANKRUPT_BUYBACK_MAX_PER_TURN,
  BANKRUPT_BUYBACK_MAX_ROUNDS,
  BIOME_SHORT_LABELS,
  BOSS_HUNT_BOSS_HUNT_ATK_BONUS,
  BOSS_HUNT_BOSS_HUNT_FINE,
  BOSS_HUNT_CASH_RAID_CAP,
  BOSS_HUNT_CRACK_ALLY_ATK_BONUS,
  BOSS_HUNT_CRACK_BOUNTY_PER_ALLY,
  BOSS_HUNT_CULL_FALLBACK_CASH,
  BOSS_HUNT_CULL_FALLBACK_WEAKEN,
  BOSS_HUNT_DICE_MULTIPLIER,
  BOSS_HUNT_MOUNT_POOL,
  BOSS_HUNT_PASS_START_MULTIPLIER,
  BOSS_HUNT_SHIELD_REFRESH_ROUNDS,
  BOSS_HUNT_STAR_COMPENSATION_CASH,
  BOSS_HUNT_STAR_HIGH_ANIMAL_THRESHOLD,
  BOSS_HUNT_TOLL_CAP,
  BOSS_HUNT_TOLL_DISCOUNT_RATE,
  BOSS_HUNT_WEAKEN_PENALTY,
  BOUNTY_BASE_FFA,
  BOUNTY_BASE_TEAM,
  BOUNTY_CAP_FFA,
  BOUNTY_CAP_TEAM,
  BOUNTY_COOLDOWN_ROUNDS,
  BOUNTY_LIGHT_CLAIM_RATIO,
  BOUNTY_MIN_ANIMALS_FFA,
  BOUNTY_MIN_ANIMALS_TEAM,
  BOUNTY_MIN_LEAD_FFA,
  BOUNTY_MIN_LEAD_TEAM,
  BOUNTY_MIN_REMAINING,
  BOUNTY_STEP,
  BOUNTY_TOLL_THRESHOLD,
  CATEGORY_LABELS,
  CHANCE_CARDS,
  DEFAULT_GAME_CONFIG,
  ECOSYSTEM_SYNERGY_THRESHOLD,
  ECO_WEATHER_META,
  ECO_WEATHER_SWITCH_INTERVAL,
  JAIL_NODE_ID,
  getJailNodeIds,
  MAP_NODES,
  MONSOON_DRAW_BONUS,
  START_CORNERS,
  START_CORNER_MAP,
  AUCTION_MIN_INCREMENT,
  FORTUNE_TRAVELER_PENALTY_REDUCTION,
  FORTUNE_TRAVELER_START_BONUS,
  GUARDIAN_ALLY_INSURANCE_CASH,
  GUARDIAN_ALLY_TOLL_THRESHOLD,
  GUARDIAN_START_PENALTY,
  GUARDIAN_TOLL_DISCOUNT_MAX,
  GUARDIAN_TOLL_DISCOUNT_RATE,
  HUNTER_INSTINCT_ATK_BONUS,
  HUNTER_INSTINCT_REWARD_CASH,
  JAIL_BREAKER_FALLBACK_CASH,
  LORD_TALENT_LIST,
  LORD_TALENT_META,
  SCOUT_START_BONUS,
  STRATEGIST_ALLY_NULLIFY_BONUS_CASH,
  STRATEGIST_FIRST_SUPPLY_ROUND,
  STRATEGIST_SUPPLY_COOLDOWN,
  STRATEGY_CARD_LIST,
  STRATEGY_CARD_META,
  TAG_LABELS,
  TAMER_2V2_SYNERGY_BONUS,
  TAMER_ALLY_ATK_BONUS,
  TAMER_ALLY_FALLBACK_CASH,
  TEAM_ALLY_SUPPLY_CASH,
  TEAM_ALLY_TRAIN_ATK_BONUS,
  TEAM_ALLY_TRAIN_COST,
  TEAM_ASTROLOGER_SKILL_COOLDOWN,
  ASTROLOGER_STAR_ALLY_CASH,
  TEAM_DUEL_ALLY_ATK_BONUS,
  TEAM_DUEL_ALLY_CASH_REWARD,
  TEAM_DUEL_MIN_ACTIVE_RIDING,
  TEAM_DUEL_PAIR_BONUS,
  TEAM_GHOST_ATK_BOOST,
  TEAM_GHOST_CASH_GRANT,
  TEAM_GHOST_TOLL_DISCOUNT_RATE,
  TEAM_IDS,
  TEAM_META,
  TEAM_MODE_DEFAULT_WIN_ANIMALS,
  TEAM_REVIVE_COST,
  TEAM_REVIVE_MAX_PER_PLAYER,
  TEAM_REVIVE_START_CASH,
  TEAM_SHARED_WALLET_REVIVE_COST,
  TEAM_ROLE_LIST,
  TEAM_ROLE_META,
  TEAM_ROLE_PICK_POOL_SIZE,
  TEAM_COURIER_SKILL_COOLDOWN,
  TEAM_SCOUT_SKILL_COOLDOWN,
  TEAM_TINKER_SKILL_COOLDOWN,
  TINKER_BOUNTY_CASH,
  TINKER_TOLL_SABOTAGE_MAX_DISCOUNT,
  TINKER_TOLL_SABOTAGE_RATE,
  TEAM_TYCOON_ALLY_SUPPLY,
  TEAM_BOND_AEGIS_EMPTY_REFUND,
  TEAM_BOND_ASSAULT_BONUS_1V1,
  TEAM_BOND_ASSAULT_BONUS_2V2,
  TEAM_BOND_ASSAULT_FAIL_REFUND,
  TEAM_BOND_COOLDOWN_ROUNDS,
  TEAM_BOND_DIVIDEND_CAP,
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
  VANGUARD_WIN_CASH_BONUS,
  VANGUARD_BUY_MARKUP,
  WORD_SETS,
  WORD_SET_MAP,
  buildMapNodes,
  calcAuctionStartPrice,
  calcBankruptBuybackAnimalCap,
  calcBankruptBuybackQuote,
  calcBossStartingCash,
  calcDiscountedBuyPrice,
  calcEffectiveAnimalToll,
  calcTeamBondDividend,
  calcWeatherBuyDiscountPrice,
  calcWeatherDuelPowerBonus,
  calcWeatherMoveDelta,
  calcWeatherPassStartBonus,
  calcWeatherPayerTollDiscount,
  calcWeatherTollAdjust,
  calcWeatherTollOwnerSubsidy,
  evaluateTeamDuelSide,
  evaluateWordCoopPlan,
  findStarTargetFromNeighborPlayer,
  generateDynamicMapNodes,
  getActiveTeamIds,
  getAnimalDef,
  getBossHuntScaleConfig,
  getMapNode,
  getOwnerEffectiveBiomeCounts,
  getOwnerPassiveDuelAttackBonus,
  getOwnerPassiveTollConfig,
  getPendingActorId,
  getPlayerBiomeCounts,
  getPlayerSellRefundRate,
  getPlayerStrategyHandLimit,
  getRankRewardScore,
  getSequentialNextEcoWeatherId,
  getTeamBondAssaultCandidates,
  getTeamRankRewardScore,
  hasWeatherSlipImmunity,
  hasWeatherWindImmunity,
  isTeamAegisActive,
  isTeamRoleSelectable,
  pickChanceCardByMode,
  pickNextEcoWeatherId,
  splitFateBondGain,
  splitFateBondPay,
  stepStarScan,
  type AnimalDef,
  type AnimalTag,
  type AstrologerStepOption,
  type BankruptBuybackOffer,
  type BankruptBuybackPromptItem,
  type BattlePassiveReward,
  type BoardTileState,
  type BossHuntRuntimeState,
  type BountyState,
  type CashChangeItem,
  type ChanceCardDef,
  type ChanceTargetKind,
  type EcoWeatherId,
  type GameActionPayload,
  type GameConfig,
  type GameLogEntry,
  type GameState,
  type HuntingStarMutation,
  type LastStepResult,
  type LedgerFactor,
  type LobbyPlayerSlot,
  type LordTalentId,
  type MapNode,
  type MatchPlayerLedger,
  type OwnedAnimal,
  type PassiveTriggerItem,
  type PassiveTriggerSourceKind,
  type PendingChance,
  type PendingDebt,
  type PlayerState,
  type PublicBroadcast,
  type RankingEntry,
  type StarScanCursor,
  type StarScanForkChoice,
  type StarScanPlan,
  type StarScanStepResult,
  type TeamDuelFighter,
  type TeamDuelTeamCandidate,
  type TeamBondTeamState,
  type TeamBondUltimateKind,
  type TeamBondUltimateMember,
  type TeamBondUltimateSummary,
  type TeamId,
  type TeamRoleId,
  type TollPassiveTag,
  type SpecialMoveVisual,
  type StrategyCardKind,
  type TimelineSample,
  type TimelineSubjectSample,
  type WeatherTileMutation,
} from '@animal-monopoly/shared';

export { DEFAULT_GAME_CONFIG };

function shuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export class GameEngine {
  private rng: () => number;
  private seqCounter = 1;
  private currentActionState: GameState | null = null;
  private turnCashItems: CashChangeItem[] = [];
  private turnPassiveTriggers: PassiveTriggerItem[] = [];
  private turnBroadcast: Omit<PublicBroadcast, 'seq' | 'linkedActionSeq'> | null = null;

  constructor(rng: () => number = Math.random) {
    this.rng = rng;
  }

  private recordPassiveTrigger(
    player: PlayerState,
    sourceKind: PassiveTriggerSourceKind,
    sourceId: LordTalentId | TeamRoleId | 'team_bond' | TeamBondUltimateKind,
    effectText: string,
    displayMode: 'toast' | 'inline_only' = 'toast',
    target?: PlayerState,
    extra?: Pick<PassiveTriggerItem, 'teamId' | 'bondDelta' | 'bondEnergyAfter' | 'bondScope'>
  ): void {
    const teamBondMetaMap: Record<
      'team_bond' | TeamBondUltimateKind,
      { emoji: string; name: string; accentColor: string }
    > = {
      team_bond: { emoji: '⚡', name: '羁绊能量', accentColor: '#F59E0B' },
      assault: { emoji: '🔥', name: '联合突袭', accentColor: '#EF4444' },
      aegis: { emoji: '🛡️', name: '绝对防线', accentColor: '#0EA5E9' },
      dividend: { emoji: '💎', name: '领地分红', accentColor: '#10B981' },
    };
    const meta =
      sourceKind === 'lord_talent'
        ? LORD_TALENT_META[sourceId as LordTalentId]
        : sourceKind === 'team_bond'
          ? teamBondMetaMap[sourceId as 'team_bond' | TeamBondUltimateKind]
          : TEAM_ROLE_META[sourceId as TeamRoleId];
    this.turnPassiveTriggers.push({
      id: uid('pt'),
      sourceKind,
      sourceId,
      playerId: player.id,
      playerName: player.name,
      playerEmoji: player.avatarEmoji,
      playerAvatarImage: player.avatarImage,
      playerColor: player.color,
      ...(target ? { targetPlayerId: target.id, targetPlayerName: target.name } : {}),
      badgeEmoji: meta?.emoji ?? '✨',
      badgeName: meta?.name ?? sourceId,
      accentColor: meta?.accentColor ?? '#F59E0B',
      effectText,
      displayMode,
      ...(extra ?? {}),
    });
  }

  private nextSeq(): number {
    this.seqCounter += 1;
    return this.seqCounter;
  }

  /** 获取当前内部序列号游标（用于服务重启持久化） */
  public getSeqCounter(): number {
    return this.seqCounter;
  }

  /** 将内部序列号抬高至不低于指定基线（用于服务重启恢复，防止客户端动画/播报 seq 回退） */
  public syncSeqFloor(floor: number): void {
    if (Number.isFinite(floor) && floor > this.seqCounter) {
      this.seqCounter = Math.floor(floor);
    }
  }

  /** 将面向当事人的第二人称文案转换为面向全场的第三人称（“你”→“他”） */
  private toThirdPerson(text: string): string {
    return text.replace(/你们/g, '他们').replace(/你/g, '他');
  }

  /** 当前是否处于「固定组队 2v2」赛制 */
  private isFixedTeamMode(state: GameState): boolean {
    return state.config.teamMode === 'fixed_2v2';
  }

  /** 当前是否处于「魔王围猎」赛制 */
  private isBossHuntMode(state: GameState): boolean {
    return state.config.teamMode === 'boss_hunt';
  }

  /** 魔王围猎是否开启高攻霸体防护（锁本命兽王/同轮限破甲1次/25%减租封顶900） */
  private isBossShieldEnabled(state: GameState): boolean {
    return this.isBossHuntMode(state) && state.config.bossArmorShield !== false;
  }

  /** 获取本局大魔王玩家 */
  private getBossPlayer(state: GameState): PlayerState | null {
    if (!this.isBossHuntMode(state)) return null;
    return state.players.find((p) => p.factionRole === 'boss') ?? null;
  }

  /** 获取本局魔王围猎模式下勇者联盟所选队伍色 ID（默认 'blue'） */
  private getBossAllianceTeamId(state: GameState): TeamId {
    return state.config.bossAllianceTeamColor ?? 'blue';
  }

  private isSharedWalletMode(state: GameState): boolean {
    return (
      (this.isFixedTeamMode(state) || this.isBossHuntMode(state)) &&
      state.config.teamEconomyMode === 'shared_wallet'
    );
  }

  private isEmergencyAidMode(state: GameState): boolean {
    return (
      (this.isFixedTeamMode(state) || this.isBossHuntMode(state)) &&
      state.config.teamEconomyMode === 'emergency_aid'
    );
  }

  private isTeamBondEnabled(state: GameState): boolean {
    return this.isFixedTeamMode(state) && Boolean(state.config.teamBondUltimate);
  }

  private getOrInitTeamBondState(state: GameState, teamId: TeamId): TeamBondTeamState {
    if (!state.teamBondStates) {
      state.teamBondStates = {};
    }
    let tb = state.teamBondStates[teamId];
    if (!tb) {
      tb = { energy: 0 };
      state.teamBondStates[teamId] = tb;
    }
    return tb;
  }

  /**
   * 为指定队伍累积（或返还）羁绊能量：
   * - 非返还能受「释放冷却期内不接收充能」与「单大轮上限 60 点」约束（复活队友可绕过单轮上限）
   * - 总能量封顶 100
   * - 分级展示：仅满 100% 就绪、高额团队救场/配合或返能触发左下角 toast，其余高频充能走 inline_only 轻提示
   */
  private addTeamBondEnergy(
    state: GameState,
    teamId: TeamId | undefined | null,
    amount: number,
    reason: string,
    actorPlayer?: PlayerState,
    options?: {
      bypassRoundCap?: boolean;
      bypassCooldown?: boolean;
      isRefund?: boolean;
      isHighlight?: boolean;
      bondScope?: 'action' | 'round_sync';
    }
  ): number {
    if (!this.isTeamBondEnabled(state) || !teamId || amount <= 0) {
      return 0;
    }
    const aliveMember = state.players.find((p) => !p.bankrupt && p.teamId === teamId);
    if (!aliveMember) {
      return 0;
    }
    const tb = this.getOrInitTeamBondState(state, teamId);
    if (!options?.bypassCooldown && state.round < (tb.cooldownUntilRound ?? 0)) {
      return 0;
    }
    if (tb.energy >= TEAM_BOND_MAX_ENERGY) {
      return 0;
    }
    if (tb.roundGainRound !== state.round) {
      tb.roundGainRound = state.round;
      tb.roundGainTotal = 0;
    }
    const roomLeft = TEAM_BOND_MAX_ENERGY - tb.energy;
    let delta = Math.min(amount, roomLeft);
    if (!options?.bypassRoundCap) {
      const capLeft = Math.max(0, TEAM_BOND_ROUND_GAIN_CAP - (tb.roundGainTotal ?? 0));
      delta = Math.min(delta, capLeft);
      if (delta <= 0) {
        return 0;
      }
      tb.roundGainTotal = (tb.roundGainTotal ?? 0) + delta;
    }
    if (delta <= 0) {
      return 0;
    }
    tb.energy = Math.min(TEAM_BOND_MAX_ENERGY, tb.energy + delta);
    const teamName = TEAM_META[teamId]?.name ?? teamId;
    const readyHint = tb.energy >= TEAM_BOND_MAX_ENERGY ? '（⚡ 合体技已充能就绪！）' : '';
    this.addLog(
      state,
      'system',
      `⚡ [${teamName}] ${reason}：羁绊能量 +${delta}%（当前 ${tb.energy}%）${readyHint}`
    );
    const displayPlayer = actorPlayer && !actorPlayer.bankrupt ? actorPlayer : aliveMember;
    const shouldToast =
      tb.energy >= TEAM_BOND_MAX_ENERGY ||
      Boolean(options?.isHighlight) ||
      Boolean(options?.isRefund);
    this.recordPassiveTrigger(
      displayPlayer,
      'team_bond',
      'team_bond',
      `${reason} +${delta}% (${tb.energy}%)${tb.energy >= TEAM_BOND_MAX_ENERGY ? ' ⚡满槽!' : ''}`,
      shouldToast ? 'toast' : 'inline_only',
      undefined,
      {
        teamId,
        bondDelta: delta,
        bondEnergyAfter: tb.energy,
        ...(options?.bondScope ? { bondScope: options.bondScope } : {}),
      }
    );
    return delta;
  }

  /** 购买或拍得动物时充能：若队友名下已有同生态动物，升级为「同生态呼应」 */
  private grantTeamBondForAnimalAcquire(
    state: GameState,
    buyer: PlayerState,
    animalId: string,
    verbLabel: string
  ): void {
    if (!this.isTeamBondEnabled(state) || !buyer.teamId) return;
    const def = getAnimalDef(animalId);
    const ally = this.getTeammate(state, buyer, true);
    const hasEcoSynergy = Boolean(
      ally?.animals.some((a) => getAnimalDef(a.animalId).biome === def.biome)
    );
    const amount = hasEcoSynergy ? TEAM_BOND_GAIN_BUY_ECO_SYNERGY : TEAM_BOND_GAIN_BUY_ANIMAL;
    const reason = hasEcoSynergy
      ? `${verbLabel}【${def.name}】同生态呼应`
      : `${verbLabel}【${def.name}】扩土`;
    this.addTeamBondEnergy(state, buyer.teamId, amount, reason, buyer);
  }

  /** 遭受敌方星格掠夺、策略打击或奇遇狙击时，触发受害方「逆境共振」 */
  private grantTeamBondForVictimHit(
    state: GameState,
    attacker: PlayerState,
    victim: PlayerState | null | undefined,
    reason: string
  ): void {
    if (
      !this.isTeamBondEnabled(state) ||
      !victim ||
      victim.bankrupt ||
      !victim.teamId ||
      this.isTeammate(state, attacker, victim)
    ) {
      return;
    }
    this.addTeamBondEnergy(state, victim.teamId, TEAM_BOND_GAIN_UNDER_ATTACK, reason, victim);
  }

  /** 向敌方实付或承担较高过路费时，触发「同仇敌忾」受挫充能 */
  private grantTeamBondForTollVictim(
    state: GameState,
    payer: PlayerState,
    owner: PlayerState,
    toll: number
  ): void {
    if (
      !this.isTeamBondEnabled(state) ||
      !payer.teamId ||
      payer.bankrupt ||
      this.isTeammate(state, payer, owner) ||
      toll < TEAM_BOND_TOLL_VICTIM_MIN
    ) {
      return;
    }
    const isHigh = toll >= TEAM_BOND_TOLL_VICTIM_HIGH_MIN;
    const amount = isHigh ? TEAM_BOND_GAIN_TOLL_VICTIM_HIGH : TEAM_BOND_GAIN_TOLL_VICTIM;
    const reason = isHigh ? `重租受创共振(${toll}金)` : `敌地承租共鸣(${toll}金)`;
    this.addTeamBondEnergy(state, payer.teamId, amount, reason, payer);
  }

  /** 友军补给站互动额外充能（每名队员每大轮限 1 次） */
  private grantTeamBondForAllyStationExtra(
    state: GameState,
    player: PlayerState,
    reason: string
  ): void {
    if (!this.isTeamBondEnabled(state) || !player.teamId) return;
    const tb = this.getOrInitTeamBondState(state, player.teamId);
    if (!tb.allyStationGainByPlayer) tb.allyStationGainByPlayer = {};
    if (tb.allyStationGainByPlayer[player.id] === state.round) return;
    tb.allyStationGainByPlayer[player.id] = state.round;
    this.addTeamBondEnergy(state, player.teamId, TEAM_BOND_GAIN_ALLY_STATION_EXTRA, reason, player);
  }

  /** 大轮结束推进前结算全队轮次默契共振 */
  private grantTeamBondRoundSync(state: GameState): void {
    if (!this.isTeamBondEnabled(state)) return;
    for (const tid of TEAM_IDS) {
      const aliveMembers = state.players.filter((p) => !p.bankrupt && p.teamId === tid);
      if (aliveMembers.length === 0) continue;
      const freeMembers = aliveMembers.filter((p) => p.jailTurnsLeft === 0);
      if (freeMembers.length >= 2) {
        this.addTeamBondEnergy(
          state,
          tid,
          TEAM_BOND_GAIN_ROUND_SYNC,
          '轮次默契同行',
          freeMembers[0],
          { bondScope: 'round_sync' }
        );
      } else if (freeMembers.length === 1) {
        this.addTeamBondEnergy(
          state,
          tid,
          TEAM_BOND_GAIN_ROUND_SOLO,
          '坚守战线共鸣',
          freeMembers[0],
          { bondScope: 'round_sync' }
        );
      }
    }
  }

  /** 记录【绝对防线】护盾成功拦截一次敌方威胁 */
  private recordTeamAegisBlock(
    state: GameState,
    teamId: TeamId,
    reason: string,
    defender?: PlayerState
  ): void {
    if (!this.isTeamBondEnabled(state)) return;
    const tb = this.getOrInitTeamBondState(state, teamId);
    if (!tb.aegisActive) return;
    tb.aegisBlockedCount = (tb.aegisBlockedCount ?? 0) + 1;
    const displayPlayer =
      defender && !defender.bankrupt
        ? defender
        : state.players.find((p) => !p.bankrupt && p.teamId === teamId);
    if (displayPlayer) {
      this.recordPassiveTrigger(displayPlayer, 'team_bond', 'aegis', `绝对防线拦截：${reason}`, 'toast');
    }
  }

  /** 在【绝对防线】释放者下次行动开始前（或破产时）解除防线，若全程空防则返还 30% 能量 */
  private expireTeamAegisIfNeeded(
    state: GameState,
    ownerPlayer: PlayerState,
    isBankruptClear = false
  ): void {
    if (!this.isTeamBondEnabled(state) || !ownerPlayer.teamId) return;
    const tb = state.teamBondStates?.[ownerPlayer.teamId];
    if (!tb?.aegisActive || tb.aegisOwnerPlayerId !== ownerPlayer.id) return;

    const blockedCount = tb.aegisBlockedCount ?? 0;
    tb.aegisActive = false;
    tb.aegisOwnerPlayerId = undefined;
    tb.aegisBlockedCount = 0;

    const teamName = TEAM_META[ownerPlayer.teamId]?.name ?? ownerPlayer.teamId;
    this.addLog(
      state,
      'system',
      `🛡️ [${teamName}] 的【绝对防线】持续 1 轮已结束（本轮共拦截 ${blockedCount} 次敌方威胁）。`
    );
    if (!isBankruptClear && blockedCount === 0) {
      this.addTeamBondEnergy(
        state,
        ownerPlayer.teamId,
        TEAM_BOND_AEGIS_EMPTY_REFUND,
        '🛡️ 绝对防线空防返能',
        ownerPlayer,
        { bypassRoundCap: true, bypassCooldown: true, isRefund: true }
      );
    }
  }

  private getTeamActiveMemberCount(state: GameState, teamId?: TeamId | null): number {
    if (!teamId) return 1;
    const count = state.players.filter((p) => p.teamId === teamId && !p.bankrupt).length;
    return Math.max(1, count);
  }

  /** 按比例扣款或首富比较使用的现金基数（联合金库模式下按存活队员人均折算） */
  private getEffectiveCashForRatio(state: GameState, player: PlayerState): number {
    if (this.isSharedWalletMode(state) && player.teamId) {
      const wallet = state.teamWallets?.[player.teamId] ?? player.cash;
      return Math.floor(wallet / this.getTeamActiveMemberCount(state, player.teamId));
    }
    return player.cash;
  }

  /** 终局/积分排名统计时单名玩家对应的现金份额（联合金库仅平摊队库，防止全队总资产翻倍） */
  private getSettlementCashShare(state: GameState, player: PlayerState): number {
    if (!this.isSharedWalletMode(state) || !player.teamId) {
      return player.cash;
    }
    if (player.bankrupt) return 0;
    const wallet = state.teamWallets?.[player.teamId] ?? player.cash;
    const activeMembers = state.players.filter((p) => p.teamId === player.teamId && !p.bankrupt);
    if (activeMembers.length <= 1) {
      return activeMembers[0]?.id === player.id ? wallet : 0;
    }
    const idx = activeMembers.findIndex((p) => p.id === player.id);
    if (idx < 0) return 0;
    const base = Math.floor(wallet / activeMembers.length);
    const rem = wallet - base * activeMembers.length;
    return base + (idx < rem ? 1 : 0);
  }

  /** 判断两名玩家在组队或魔王围猎联盟中是否为队友 */
  private isTeammate(state: GameState, a: PlayerState, b: PlayerState): boolean {
    if (a.id === b.id) return false;
    if (this.isFixedTeamMode(state)) {
      return Boolean(a.teamId && b.teamId && a.teamId === b.teamId);
    }
    if (this.isBossHuntMode(state)) {
      return a.factionRole === 'alliance' && b.factionRole === 'alliance';
    }
    return false;
  }

  /** 查找同阵营全部队友列表（activeOnly 为 true 时过滤已破产队友） */
  private getAllTeammates(
    state: GameState,
    player: PlayerState,
    activeOnly = false
  ): PlayerState[] {
    return state.players.filter(
      (p) => this.isTeammate(state, player, p) && (!activeOnly || !p.bankrupt)
    );
  }

  /** 查找代表性同队队友（魔王围猎有多名勇者时优先取现金最多的活跃盟友） */
  private getTeammate(
    state: GameState,
    player: PlayerState,
    activeOnly = false
  ): PlayerState | null {
    const mates = this.getAllTeammates(state, player, activeOnly);
    if (mates.length === 0) return null;
    if (mates.length === 1) return mates[0];
    return [...mates].sort((a, b) => b.cash - a.cash)[0];
  }

  /** 获取当前场上未破产、未坐牢的非同队敌方玩家列表 */
  private getActiveOpponents(state: GameState, player: PlayerState): PlayerState[] {
    return state.players.filter(
      (p) => p.id !== player.id && this.isActiveOnBoard(p) && !this.isTeammate(state, player, p)
    );
  }

  /** 查找能够为目标玩家打出【无懈可击】的响应者（目标本人优先，其次活跃同队队友/勇者盟友） */
  private findNullifyResponder(
    state: GameState,
    target: PlayerState
  ): { responder: PlayerState; isAllyRescue: boolean } | null {
    if (target.strategyCards?.includes('nullify')) {
      return { responder: target, isAllyRescue: false };
    }
    const mates = this.getAllTeammates(state, target, true);
    const ally = mates.find((p) => p.strategyCards?.includes('nullify'));
    if (ally) {
      return { responder: ally, isAllyRescue: true };
    }
    return null;
  }

  /** 尝试消耗魔王 1 层「霸体韧性」抵挡单次控制/流放/坐牢 */
  private tryConsumeBossTenacity(
    state: GameState,
    boss: PlayerState,
    controlName: string,
    attacker?: PlayerState
  ): boolean {
    if (!this.isBossHuntMode(state) || boss.factionRole !== 'boss' || !boss.bossTenacity) {
      return false;
    }
    boss.bossTenacity = false;
    boss.bossTenacityNextRound = state.round + BOSS_HUNT_SHIELD_REFRESH_ROUNDS;
    const byText = attacker ? `${attacker.avatarEmoji} ${attacker.name} 发动的` : '';
    this.addLog(
      state,
      'chance',
      `🛡️ 【魔王霸体韧性】碎裂抵消！${boss.avatarEmoji} ${boss.name} 免疫了${byText}${controlName}（第 ${boss.bossTenacityNextRound} 轮自动重充能）！`
    );
    this.setBroadcast(
      boss,
      '🛡️ 魔王霸体韧性破盾！',
      `${boss.name} 消耗 1 层霸体韧性护盾，硬抗抵消了${byText}${controlName}（第 ${boss.bossTenacityNextRound} 轮刷新）！`,
      'good'
    );
    return true;
  }

  /** 获取玩家在红星拼点中的单骰战力倍率（魔王单骰 D6×100，其余 D6×50） */
  private getDuelDiceMultiplier(state: GameState, player: PlayerState): number {
    if (this.isBossHuntMode(state) && player.factionRole === 'boss') {
      return BOSS_HUNT_DICE_MULTIPLIER;
    }
    return 50;
  }

  /** 构造当前狱中玩家可询问的所有持【出狱券】玩家列表（固定组队下队友标为 0 元免费保释） */
  private buildJailSellers(
    state: GameState,
    prisoner: PlayerState,
    cardPrice: number
  ) {
    return state.players
      .filter((p) => p.id !== prisoner.id && !p.bankrupt && p.jailFreeCards > 0)
      .map((p) => {
        const teammate = this.isTeammate(state, prisoner, p);
        return {
          playerId: p.id,
          playerName: p.name,
          avatarEmoji: p.avatarEmoji,
          avatarImage: p.avatarImage,
          cardCount: p.jailFreeCards,
          isTeammate: teammate || undefined,
          price: teammate ? 0 : cardPrice,
        };
      });
  }

  /** 计算单方（1 人或 2 人）对敌方阵营的协同加攻与鼠象破防 */
  private evaluateSideSynergy(
    fighters: TeamDuelFighter[],
    enemies: TeamDuelFighter[]
  ): { synergyBonus: number; synergyLabels: string[]; enemyMousePenalty: number } {
    const enemyInputs = enemies.map((e) => ({
      animalId: e.ridingAnimal.animalId,
      basePower: e.basePower,
    }));
    if (fighters.length >= 2) {
      const res = evaluateTeamDuelSide(
        fighters[0].ridingAnimal.animalId,
        fighters[1].ridingAnimal.animalId,
        enemyInputs
      );
      if (fighters.some((f) => f.teamRole === 'tamer')) {
        return {
          ...res,
          synergyBonus: res.synergyBonus + TAMER_2V2_SYNERGY_BONUS,
          synergyLabels: [...res.synergyLabels, `🐾 驯兽导师协同 +${TAMER_2V2_SYNERGY_BONUS}`],
        };
      }
      return res;
    }
    const solo = fighters[0];
    let enemyMousePenalty = 0;
    if (solo && solo.ridingAnimal.animalId === 'm_mouse') {
      for (const e of enemyInputs) {
        if (e.animalId === 'm_elephant') {
          enemyMousePenalty += Math.floor(e.basePower / 2);
        }
      }
    }
    return {
      synergyBonus: 0,
      synergyLabels: [],
      enemyMousePenalty,
    };
  }

  /** 固定组队模式下，提取己方出战预览与所有可迎战的敌方队伍候选列表 */
  private buildTeamCandidatesForStarRed(
    state: GameState,
    attacker: PlayerState,
    weatherId?: EcoWeatherId | null
  ): {
    myTeamPreview: TeamDuelTeamCandidate;
    teamCandidates: TeamDuelTeamCandidate[];
  } {
    const myTeamId = attacker.teamId ?? TEAM_IDS[0];
    const buildTeamFighters = (teamId: TeamId, preferredFirstId?: string): TeamDuelFighter[] => {
      const members = state.players
        .filter((p) => p.teamId === teamId && this.isActiveOnBoard(p) && p.ridingAnimalId !== null)
        .sort((a, b) => {
          if (preferredFirstId) {
            if (a.id === preferredFirstId) return -1;
            if (b.id === preferredFirstId) return 1;
          }
          const aRiding = a.animals.find((x) => x.instanceId === a.ridingAnimalId);
          const bRiding = b.animals.find((x) => x.instanceId === b.ridingAnimalId);
          const aPow = aRiding
            ? this.getEffectiveAnimalPower(
                aRiding,
                a,
                weatherId,
                teamId === myTeamId ? 'attacker' : 'defender',
                state.config
              )
            : 0;
          const bPow = bRiding
            ? this.getEffectiveAnimalPower(
                bRiding,
                b,
                weatherId,
                teamId === myTeamId ? 'attacker' : 'defender',
                state.config
              )
            : 0;
          return bPow - aPow;
        });
      return members.map((m) =>
        this.buildTeamDuelFighter(state, m, teamId === myTeamId ? 'attacker' : 'defender')
      );
    };

    const myFighters = buildTeamFighters(myTeamId, attacker.id);
    const myEval = this.evaluateSideSynergy(myFighters, []);
    const myMeta = TEAM_META[myTeamId];
    const myTeamPreview: TeamDuelTeamCandidate = {
      teamId: myTeamId,
      teamName: myMeta.name,
      teamEmoji: myMeta.emoji,
      teamColor: myMeta.color,
      fighters: myFighters,
      totalBasePower:
        myFighters.reduce((s, f) => s + f.basePower, 0) + myEval.synergyBonus,
      synergyBonus: myEval.synergyBonus,
      synergyLabels: myEval.synergyLabels,
    };

    const teamCandidates: TeamDuelTeamCandidate[] = [];
    const seenTeams = new Set<TeamId>();
    for (const p of state.players) {
      if (!p.teamId || p.teamId === myTeamId || seenTeams.has(p.teamId)) continue;
      seenTeams.add(p.teamId);
      const fighters = buildTeamFighters(p.teamId);
      if (fighters.length === 0) continue;
      const evalRes = this.evaluateSideSynergy(fighters, myFighters);
      const meta = TEAM_META[p.teamId];
      teamCandidates.push({
        teamId: p.teamId,
        teamName: meta.name,
        teamEmoji: meta.emoji,
        teamColor: meta.color,
        fighters,
        totalBasePower:
          fighters.reduce((s, f) => s + f.basePower, 0) + evalRes.synergyBonus,
        synergyBonus: evalRes.synergyBonus,
        synergyLabels: evalRes.synergyLabels,
      });
    }

    return { myTeamPreview, teamCandidates };
  }

  /** 为玩家挑选字牌：在固定组队/魔王围猎联盟下优先从“队友并集仍欠缺”的字符中抽取 */
  private pickMissingWordChar(
    state: GameState,
    player: PlayerState,
    setDef: (typeof WORD_SETS)[number]
  ): string {
    const myOwned = player.wordProgress[setDef.id] ?? [];
    const allies = this.getAllTeammates(state, player, true);
    const allyChars = allies.flatMap((a) => a.wordProgress[setDef.id] ?? []);
    const combined = new Set([...myOwned, ...allyChars]);
    const missing = setDef.chars.filter((c) => !combined.has(c));
    const fallbackMissing = setDef.chars.filter((c) => !myOwned.includes(c));
    const pool =
      missing.length > 0 ? missing : fallbackMissing.length > 0 ? fallbackMissing : setDef.chars;
    return pool[Math.floor(this.rng() * pool.length)];
  }

  /** 录入一张字牌并判定个人/队伍共享凑齐发奖（固定组队与魔王围猎联盟实时合并，凑齐后分账或注入联合金库） */
  private applyCollectedWordChar(
    state: GameState,
    player: PlayerState,
    setDef: (typeof WORD_SETS)[number],
    char: string,
    fateBondNotes: string[]
  ): {
    completed: boolean;
    playerReward: number;
    allyReward: number;
    allyName?: string;
    sharedProgressCount: number;
  } {
    const owned = [...(player.wordProgress[setDef.id] ?? [])];
    if (!owned.includes(char)) {
      owned.push(char);
    }
    player.wordProgress[setDef.id] = owned;

    const allies = this.getAllTeammates(state, player, true);
    const allyChars = allies.flatMap((a) => a.wordProgress[setDef.id] ?? []);
    const union = new Set([...owned, ...allyChars]);

    if (setDef.chars.every((c) => union.has(c))) {
      // 魔王围猎多勇者共享拼字分支
      if (this.isBossHuntMode(state) && allies.length > 0) {
        const needed = new Set(setDef.chars);
        const contributors: PlayerState[] = [];
        const participants = [player, ...allies];
        for (const member of participants) {
          const arr = [...(member.wordProgress[setDef.id] ?? [])];
          const nextArr: string[] = [];
          let used = 0;
          for (const c of arr) {
            if (needed.has(c)) {
              needed.delete(c);
              used += 1;
            } else {
              nextArr.push(c);
            }
          }
          member.wordProgress[setDef.id] = nextArr;
          if (used > 0) {
            contributors.push(member);
          }
        }

        const rewardReceivers = contributors.length > 0 ? contributors : [player];
        if (this.isSharedWalletMode(state)) {
          this.grantChanceReward(
            state,
            player,
            setDef.reward,
            `勇者联盟合集【${setDef.name}】字牌大奖（注入联合金库）`,
            fateBondNotes,
            'wordBonus'
          );
          for (const r of rewardReceivers) r.completedWordSets += 1;
          this.addLog(
            state,
            'chance',
            `🤝 联盟字牌共享立功！${rewardReceivers.map((r) => r.name).join('、')} 联手集齐【${setDef.name}】，全额 +${setDef.reward} 金币注入联盟金库！`
          );
          return {
            completed: true,
            playerReward: setDef.reward,
            allyReward: 0,
            allyName: allies[0]?.name,
            sharedProgressCount: 0,
          };
        }

        const count = rewardReceivers.length;
        const baseShare = Math.floor(setDef.reward / count);
        const rem = setDef.reward - baseShare * count;
        let playerShare = 0;
        let firstAllyShare = 0;
        rewardReceivers.forEach((r, idx) => {
          const share = baseShare + (idx === 0 ? rem : 0);
          r.completedWordSets += 1;
          if (r.id === player.id) playerShare = share;
          else if (firstAllyShare === 0) firstAllyShare = share;
          if (share > 0) {
            this.grantChanceReward(
              state,
              r,
              share,
              `联盟共享集齐【${setDef.name}】字牌奖金`,
              fateBondNotes,
              'wordBonus'
            );
          }
        });
        this.addLog(
          state,
          'chance',
          `🤝 联盟字牌共享立功！${rewardReceivers.map((r) => r.name).join('、')} 联手集齐【${setDef.name}】，平分 ${setDef.reward} 金币！`
        );
        return {
          completed: true,
          playerReward: playerShare,
          allyReward: firstAllyShare,
          allyName: rewardReceivers.find((r) => r.id !== player.id)?.name,
          sharedProgressCount: 0,
        };
      }

      const ally = allies[0] ?? null;
      const allyOwned = ally ? [...(ally.wordProgress[setDef.id] ?? [])] : [];
      if (ally) {
        // 消耗凑齐一套所需的字符：触发者先出已持有的字，缺口由队友补齐，保留多余重复字
        const needed = new Set(setDef.chars);
        const nextMy: string[] = [];
        let playerUsedCount = 0;
        for (const c of owned) {
          if (needed.has(c)) {
            needed.delete(c);
            playerUsedCount += 1;
          } else nextMy.push(c);
        }
        const nextAlly: string[] = [];
        let allyUsedCount = 0;
        for (const c of allyOwned) {
          if (needed.has(c)) {
            needed.delete(c);
            allyUsedCount += 1;
          } else nextAlly.push(c);
        }
        player.wordProgress[setDef.id] = nextMy;
        ally.wordProgress[setDef.id] = nextAlly;

        const isCoopWordSuccess = playerUsedCount > 0 && allyUsedCount > 0;
        const wordBondGain = isCoopWordSuccess ? TEAM_BOND_GAIN_WORD_COOP : TEAM_BOND_GAIN_WORD_SOLO;
        const wordBondReason = isCoopWordSuccess ? '联合拼字成功' : '同队字牌凑齐';

        if (this.isSharedWalletMode(state)) {
          this.grantChanceReward(
            state,
            player,
            setDef.reward,
            `与队友 ${ally.name} 合集【${setDef.name}】字牌大奖（注入联合金库）`,
            fateBondNotes,
            'wordBonus'
          );
          player.completedWordSets += 1;
          ally.completedWordSets += 1;
          this.addLog(
            state,
            'chance',
            `🤝 字牌共享立功！${player.name} 与队友 ${ally.name} 联手集齐【${setDef.name}】，全额 +${setDef.reward} 金币注入联合金库！`
          );
          this.addTeamBondEnergy(state, player.teamId, wordBondGain, wordBondReason, player, {
            isHighlight: isCoopWordSuccess,
          });
          return {
            completed: true,
            playerReward: setDef.reward,
            allyReward: 0,
            allyName: ally.name,
            sharedProgressCount: 0,
          };
        }

        const myShare = Math.ceil(setDef.reward / 2);
        const allyShare = Math.floor(setDef.reward / 2);
        this.grantChanceReward(
          state,
          player,
          myShare,
          `与队友 ${ally.name} 共享集齐【${setDef.name}】字牌奖金`,
          fateBondNotes,
          'wordBonus'
        );
        if (allyShare > 0) {
          this.grantChanceReward(
            state,
            ally,
            allyShare,
            `与队友 ${player.name} 共享集齐【${setDef.name}】字牌奖金`,
            fateBondNotes,
            'wordBonus'
          );
        }
        player.completedWordSets += 1;
        ally.completedWordSets += 1;
        this.addLog(
          state,
          'chance',
          `🤝 字牌共享立功！${player.name} 与队友 ${ally.name} 联手集齐【${setDef.name}】，平分 ${setDef.reward} 金币（各获 +${myShare}${allyShare !== myShare ? `/+${allyShare}` : ''} 金币）！`
        );
        this.addTeamBondEnergy(state, player.teamId, wordBondGain, wordBondReason, player, {
          isHighlight: isCoopWordSuccess,
        });
        return {
          completed: true,
          playerReward: myShare,
          allyReward: allyShare,
          allyName: ally.name,
          sharedProgressCount: 0,
        };
      }

      // 单人/队友已破产：独享全额奖金
      this.grantChanceReward(
        state,
        player,
        setDef.reward,
        `集齐【${setDef.name}】字牌大奖`,
        fateBondNotes,
        'wordBonus'
      );
      player.wordProgress[setDef.id] = [];
      player.completedWordSets += 1;
      if (this.isFixedTeamMode(state) && player.teamId) {
        this.addTeamBondEnergy(state, player.teamId, TEAM_BOND_GAIN_WORD_SOLO, '字牌凑齐', player);
      }
      return {
        completed: true,
        playerReward: setDef.reward,
        allyReward: 0,
        sharedProgressCount: 0,
      };
    }

    return {
      completed: false,
      playerReward: 0,
      allyReward: 0,
      allyName: allies[0]?.name,
      sharedProgressCount: setDef.chars.filter((c) => union.has(c)).length,
    };
  }

  private setBroadcast(
    player: PlayerState,
    title: string,
    detail: string,
    tone: PublicBroadcast['tone'],
    extra?: {
      animalId?: string;
      audiencePlayerIds?: string[];
      battleSummary?: LastStepResult['battleSummary'];
      powerUpSummary?: PublicBroadcast['powerUpSummary'];
      stealAnimalSummary?: PublicBroadcast['stealAnimalSummary'];
      killMountSummary?: PublicBroadcast['killMountSummary'];
      nullifySummary?: PublicBroadcast['nullifySummary'];
      cashRaidSummary?: PublicBroadcast['cashRaidSummary'];
      controlEffectSummary?: PublicBroadcast['controlEffectSummary'];
      mountSwitchSummary?: PublicBroadcast['mountSwitchSummary'];
      teamBondUltimateSummary?: PublicBroadcast['teamBondUltimateSummary'];
    }
  ): void {
    // 全场看到“他”，当事人本人视角保留“你”
    const publicDetail = this.toThirdPerson(detail);
    this.turnBroadcast = {
      actorId: player.id,
      actorName: player.name,
      actorEmoji: player.avatarEmoji,
      actorAvatarImage: player.avatarImage,
      actorColor: player.color,
      title,
      detail: publicDetail,
      selfDetail: publicDetail !== detail ? detail : undefined,
      tone,
      animalId: extra?.animalId,
      audiencePlayerIds: extra?.audiencePlayerIds,
      battleSummary: extra?.battleSummary,
      powerUpSummary: extra?.powerUpSummary,
      stealAnimalSummary: extra?.stealAnimalSummary,
      killMountSummary: extra?.killMountSummary,
      nullifySummary: extra?.nullifySummary,
      cashRaidSummary: extra?.cashRaidSummary,
      controlEffectSummary: extra?.controlEffectSummary,
      mountSwitchSummary: extra?.mountSwitchSummary,
      teamBondUltimateSummary: extra?.teamBondUltimateSummary,
    };
  }

  private createEngineEmptyLedger(): MatchPlayerLedger {
    return {
      source: 'engine',
      tollPaidOut: 0,
      tollReceived: 0,
      duelWin: 0,
      duelLoss: 0,
      animalSpend: 0,
      animalIncome: 0,
      animalLostPower: 0,
      ecoSetHits: 0,
      wordBonus: 0,
      otherCashNet: 0,
    };
  }

  private accrueLedger(
    state: GameState | null,
    playerId: string,
    factor: LedgerFactor,
    amount: number
  ): void {
    if (!state || !Number.isFinite(amount) || amount === 0) return;
    if (!state.ledgerByPlayer) state.ledgerByPlayer = {};
    const cur = state.ledgerByPlayer[playerId] ?? this.createEngineEmptyLedger();
    state.ledgerByPlayer[playerId] = { ...cur, [factor]: cur[factor] + amount };
  }

  private findOwnedTileAnimalPower(
    owner: PlayerState | null,
    tileId: string
  ): number {
    if (!owner) return 0;
    const owned = owner.animals.find((a) => a.tileId === tileId);
    return owned ? this.getAnimalPower(owned) : 0;
  }

  private changeCash(
    player: PlayerState,
    delta: number,
    reason: string,
    ledgerTag?: { kind: LedgerFactor; amount?: number }
  ): void {
    if (delta === 0) return;
    const state = this.currentActionState;
    if (state && this.isSharedWalletMode(state) && player.teamId) {
      if (!state.teamWallets) state.teamWallets = {};
      const prevWallet = state.teamWallets[player.teamId] ?? player.cash;
      const nextWallet = prevWallet + delta;
      state.teamWallets[player.teamId] = nextWallet;
      for (const member of state.players) {
        if (member.teamId !== player.teamId) continue;
        if (!member.bankrupt || member.id === player.id) {
          member.cash = nextWallet;
        }
      }
    } else {
      player.cash += delta;
    }
    if (ledgerTag) {
      const amt =
        ledgerTag.amount !== undefined
          ? ledgerTag.amount
          : ledgerTag.kind === 'otherCashNet'
            ? delta
            : Math.abs(delta);
      this.accrueLedger(state, player.id, ledgerTag.kind, amt);
    } else {
      this.accrueLedger(state, player.id, 'otherCashNet', delta);
    }
    this.turnCashItems.push({
      id: uid('cash'),
      playerId: player.id,
      playerName: player.name,
      playerEmoji: player.avatarEmoji,
      playerAvatarImage: player.avatarImage,
      playerColor: player.color,
      delta,
      balanceAfter: player.cash,
      reason,
    });
  }

  public createInitialGameState(
    roomId: string,
    slots: LobbyPlayerSlot[],
    config: GameConfig = DEFAULT_GAME_CONFIG
  ): GameState {
    const useDynamicMap = config.dynamicMap !== false;
    const useCrossLoop = config.crossStartLoop !== false;
    let mapNodes: MapNode[] | undefined = useDynamicMap
      ? generateDynamicMapNodes(this.rng, { crossStartLoop: useCrossLoop })
      : useCrossLoop
        ? undefined
        : buildMapNodes({ crossStartLoop: false });

    // 按局内配置的投放动物数（30 ~ 90）裁剪多余动物格为趣味事件格
    const rawAnimalTarget = config.boardAnimalCount ?? 90;
    const targetAnimalCount = Math.max(30, Math.min(90, Math.round(rawAnimalTarget)));
    const sourceNodes = mapNodes ?? MAP_NODES;
    const allAnimalNodes = sourceNodes.filter((n) => n.type === 'animal');
    if (targetAnimalCount < allAnimalNodes.length) {
      const cloned = sourceNodes.map((n) => ({
        ...n,
        next: [...n.next],
        prev: [...n.prev],
      }));
      const shuffledIds = shuffle(
        allAnimalNodes.map((n) => n.id),
        this.rng
      );
      const excessIds = shuffledIds.slice(targetAnimalCount);
      excessIds.forEach((nodeId, idx) => {
        const node = cloned.find((n) => n.id === nodeId);
        if (!node) return;
        if (idx % 2 === 0) {
          node.type = 'chance';
          node.name = '荒野奇遇';
        } else {
          node.type = 'tax';
          node.name = '生态宝箱(+200)';
          node.cashDelta = 200;
        }
      });
      mapNodes = cloned;
    }

    // 固定组队 2v2 模式下，在地图非动物核心事件格中均匀额外增设 3 个【黑星换乘】，提高队友装备/轮换骑乘概率
    if (config.teamMode === 'fixed_2v2') {
      const baseNodes = (mapNodes ?? MAP_NODES).map((n) => ({
        ...n,
        next: [...n.next],
        prev: [...n.prev],
      }));
      const blackCoords = baseNodes
        .filter((n) => n.type === 'star' && n.starColor === 'black')
        .map((n) => ({ x: n.x, y: n.y }));
      const convertPool = baseNodes.filter(
        (n) =>
          !n.id.startsWith('branch_c2_') &&
          !n.id.startsWith('cross_loop_') &&
          n.id !== 'n_diamond_west' &&
          n.id !== 'n_diamond_east' &&
          (n.type === 'chance' || n.type === 'tax' || n.type === 'boost' || n.type === 'slip')
      );
      const extraBlackNeeded = 3;
      const pickedSet = new Set<string>();
      for (let step = 0; step < extraBlackNeeded; step++) {
        let bestNode: MapNode | null = null;
        let bestMinDist = -1;
        for (const cand of convertPool) {
          if (pickedSet.has(cand.id)) continue;
          const minDist =
            blackCoords.length > 0
              ? Math.min(...blackCoords.map((b) => Math.hypot(cand.x - b.x, cand.y - b.y)))
              : 9999;
          if (minDist > bestMinDist) {
            bestMinDist = minDist;
            bestNode = cand;
          }
        }
        if (!bestNode) break;
        pickedSet.add(bestNode.id);
        blackCoords.push({ x: bestNode.x, y: bestNode.y });
        bestNode.type = 'star';
        bestNode.starColor = 'black';
        bestNode.name = '黑星·组队换乘';
        delete bestNode.cashDelta;
        delete bestNode.stepDelta;
      }
      if (pickedSet.size > 0) {
        mapNodes = baseNodes;
      }
    }

    const board = this.generateBoardTiles(mapNodes);
    if (config.fogExploration) {
      for (const tile of Object.values(board)) {
        if (tile.animalId) {
          tile.fogHidden = true;
        }
      }
    }
    const useCornerRoll = config.randomStartCorner !== false;
    const useRandomOrder = config.randomTurnOrder !== false;
    const isTeamMode = config.teamMode === 'fixed_2v2';
    const isBossHunt = config.teamMode === 'boss_hunt';

    let orderedSlots = [...slots];
    let bossSlotId: string | null = null;
    if (isBossHunt) {
      const bossSlot = slots.find((s) => Boolean(s.isBoss)) ?? slots[0];
      bossSlotId = bossSlot.id;
      const allianceSlots = slots.filter((s) => s.id !== bossSlotId);
      const orderedAlliance = useRandomOrder ? shuffle(allianceSlots, this.rng) : allianceSlots;
      // 魔王围猎固定让大魔王排第 1 位先手，避免首轮好地被群起扫空
      orderedSlots = [bossSlot, ...orderedAlliance];
    } else if (useRandomOrder) {
      orderedSlots = shuffle(slots, this.rng);
    }

    const allianceCount = isBossHunt ? Math.max(2, orderedSlots.length - 1) : 0;
    const bossScale = isBossHunt ? getBossHuntScaleConfig(allianceCount) : null;
    const isSharedWallet =
      (isTeamMode || isBossHunt) && config.teamEconomyMode === 'shared_wallet';
    const teamWallets: Partial<Record<TeamId, number>> | undefined = isSharedWallet ? {} : undefined;
    const teamBondStates: Partial<Record<TeamId, TeamBondTeamState>> | undefined =
      isTeamMode && config.teamBondUltimate ? {} : undefined;
    if (teamBondStates) {
      for (const slot of orderedSlots) {
        if (slot.teamId && !teamBondStates[slot.teamId]) {
          teamBondStates[slot.teamId] = { energy: 0 };
        }
      }
    }
    const allianceTeamId: TeamId = config.bossAllianceTeamColor ?? 'blue';
    if (isSharedWallet && teamWallets) {
      if (isBossHunt) {
        teamWallets[allianceTeamId] = config.startingCash * allianceCount;
      } else {
        const teamCounts = new Map<TeamId, number>();
        for (const slot of orderedSlots) {
          if (!slot.teamId) continue;
          teamCounts.set(slot.teamId, (teamCounts.get(slot.teamId) ?? 0) + 1);
        }
        for (const [tid, count] of teamCounts.entries()) {
          teamWallets[tid] = config.startingCash * count;
        }
      }
    }

    const players: PlayerState[] = orderedSlots.map((slot) => {
      const isBossSlot = isBossHunt && slot.id === bossSlotId;
      const factionRole: PlayerState['factionRole'] = isBossHunt
        ? isBossSlot
          ? 'boss'
          : 'alliance'
        : undefined;
      const teamId = isTeamMode
        ? slot.teamId
        : isBossHunt && !isBossSlot
          ? allianceTeamId
          : undefined;
      const startCash = isBossHunt
        ? isBossSlot
          ? calcBossStartingCash(config.startingCash, allianceCount, isSharedWallet)
          : isSharedWallet
            ? (teamWallets?.[allianceTeamId] ?? config.startingCash * allianceCount)
            : config.startingCash
        : isSharedWallet && slot.teamId && teamWallets
          ? (teamWallets[slot.teamId] ?? config.startingCash * 2)
          : config.startingCash;

      return {
        id: slot.id,
        name: slot.name,
        avatarEmoji: slot.avatarEmoji,
        avatarImage: slot.avatarImage,
        color: slot.color,
        ...(teamId ? { teamId } : {}),
        ...(factionRole ? { factionRole } : {}),
        ...(isBossSlot
          ? {
              bossTenacity: true,
              bossWeakenTurns: 0,
            }
          : {}),
        isAI: slot.isAI,
        isLocalHuman: slot.isLocalHuman,
        ownerSocketId: slot.socketId,
        cash: startCash,
      homeCornerId: 'n_start',
      position: 'n_start',
      jailTurnsLeft: 0,
      jailFreeCards: 0,
      freeTollCharges: 0,
      halfPriceBuyCharges: 0,
      strategyCards: [],
      usedStrategyCardThisTurn: false,
      tempAttackBoost: 0,
      tempTollBoostRate: 0,
      ghostAttackBoost: 0,
      ghostTollDiscountRate: 0,
      revivedCount: 0,
      tempSlowCurse: false,
      skipTurnsLeft: 0,
      aiPersonality: slot.aiPersonality,
      stats: {
        acquiredAnimalIds: [],
        redDuelWins: 0,
        enteredDevilLoop: false,
      },
      animals: [],
      ridingAnimalId: null,
      wordProgress: {},
      completedWordSets: 0,
      bankrupt: false,
      bankruptOrder: null,
      connected: slot.connected,
      };
    });

    // 魔王围猎开局：为大魔王配发不占棋盘格的随身本命兽王（1140~1250 档）；勇者若开启初始坐骑则配发低阶坐骑
    if (isBossHunt) {
      const bossPlayer = players.find((p) => p.factionRole === 'boss');
      if (bossPlayer) {
        const pool = [...BOSS_HUNT_MOUNT_POOL];
        const chosenId = pool[Math.floor(this.rng() * pool.length)] ?? pool[0];
        const instanceId = uid('boss_mount');
        bossPlayer.animals.push({
          instanceId,
          animalId: chosenId,
          tileId: `starter_boss_${bossPlayer.id}`,
          bonusAttack: 0,
          acquiredRound: 0,
          isBossCore: true,
        });
        bossPlayer.ridingAnimalId = instanceId;
        this.recordAcquiredAnimal(bossPlayer, chosenId);
      }
      if (config.bossStarterMounts !== false || config.startWithFreeAnimal) {
        const alliancePlayers = players.filter((p) => p.factionRole === 'alliance');
        const usedBoardAnimalIds = new Set(
          Object.values(board)
            .map((t) => t.animalId)
            .filter((id): id is string => Boolean(id))
        );
        const isStarterCandidate = (a: AnimalDef) => a.attack >= 220 && a.attack <= 360;
        const starterPool = shuffle(
          ANIMALS.filter((a) => !usedBoardAnimalIds.has(a.id) && isStarterCandidate(a)),
          this.rng
        );
        const fallbackPool = shuffle(ANIMALS.filter(isStarterCandidate), this.rng);
        const pickList =
          starterPool.length >= alliancePlayers.length
            ? starterPool
            : [...starterPool, ...fallbackPool];
        alliancePlayers.forEach((p, idx) => {
          const chosen = pickList[idx % pickList.length];
          if (!chosen) return;
          const instanceId = uid('starter');
          p.animals.push({
            instanceId,
            animalId: chosen.id,
            tileId: `starter_${p.id}`,
            bonusAttack: 0,
            acquiredRound: 0,
          });
          p.ridingAnimalId = instanceId;
          this.recordAcquiredAnimal(p, chosen.id);
        });
      }
    } else if (config.startWithFreeAnimal) {
      // 若开启「开局自带初始坐骑」，从棋盘未登场的低阶亲民动物池（战力 220 ~ 360）为每位玩家配发 1 只随身坐骑
      const usedBoardAnimalIds = new Set(
        Object.values(board)
          .map((t) => t.animalId)
          .filter((id): id is string => Boolean(id))
      );
      const isStarterCandidate = (a: AnimalDef) => a.attack >= 220 && a.attack <= 360;
      const starterPool = shuffle(
        ANIMALS.filter((a) => !usedBoardAnimalIds.has(a.id) && isStarterCandidate(a)),
        this.rng
      );
      const fallbackPool = shuffle(
        ANIMALS.filter(isStarterCandidate),
        this.rng
      );
      const pickList = starterPool.length >= players.length ? starterPool : [...starterPool, ...fallbackPool];
      players.forEach((p, idx) => {
        const chosen = pickList[idx % pickList.length];
        if (!chosen) return;
        const instanceId = uid('starter');
        p.animals.push({
          instanceId,
          animalId: chosen.id,
          tileId: `starter_${p.id}`,
          bonusAttack: 0,
          acquiredRound: 0,
        });
        p.ridingAnimalId = instanceId;
        this.recordAcquiredAnimal(p, chosen.id);
      });
    }

    const bossHuntState: BossHuntRuntimeState | undefined =
      isBossHunt && bossScale
        ? {
            crackCount: 0,
            lastCrackRound: 0,
            requiredCracks: bossScale.requiredBossCracks,
            animalGoal: bossScale.allianceAnimalGoal,
            pressureAtk: bossScale.bossPressureAtk,
          }
        : undefined;

    const state: GameState = {
      roomId,
      round: 0,
      currentPlayerIndex: 0,
      phase: useCornerRoll ? 'START_CORNER_ROLL' : 'WAIT_ROLL',
      config: { ...config },
      players,
      ...(teamWallets ? { teamWallets } : {}),
      ...(teamBondStates ? { teamBondStates } : {}),
      ...(bossHuntState ? { bossHuntState } : {}),
      mapNodes,
      board,
      pendingAction: useCornerRoll
        ? { type: 'START_CORNER_ROLL', playerId: players[0].id }
        : null,
      lastStep: null,
      recentCashChanges: null,
      recentPassiveTriggers: null,
      publicBroadcast: null,
      logs: [],
      rankings: null,
      winnerId: null,
      winnerTeamId: null,
      bounty: null,
      startedAt: Date.now(),
    };

    const teamTargetAnimals = config.teamWinAnimalCount ?? TEAM_MODE_DEFAULT_WIN_ANIMALS;
    const orderPreview = players
      .map((p, idx) => {
        const badge = isTeamMode && p.teamId
          ? `[${TEAM_META[p.teamId].shortName}]`
          : isBossHunt && p.factionRole
            ? p.factionRole === 'boss'
              ? '[👑魔王]'
              : '[🛡️勇者]'
            : '';
        return `${idx + 1}.${badge}${p.avatarEmoji}${p.name}`;
      })
      .join(' → ');
    const roundLimitSuffix =
      (config.maxRounds ?? 0) > 0
        ? isBossHunt
          ? `（限时 ${config.maxRounds} 轮内完成，超时未达标则魔王守擂胜）`
          : `（限时 ${config.maxRounds} 轮积分赛）`
        : '';
    const economyHint = isSharedWallet
      ? isBossHunt
        ? `（🏦 联盟联合金库：勇者共享初始资金 ${config.startingCash * allianceCount} 金币）`
        : `（🏦 联合金库模式：每队初始共享资金池 ${config.startingCash * 2} 金币）`
      : '';
    const goalText = isBossHunt && bossScale
      ? `👹 魔王围猎（1v${allianceCount}）开启！魔王威压 +${bossScale.bossPressureAtk}，勇者需破甲魔王 ≥ ${bossScale.requiredBossCracks} 次并合计集齐 ${bossScale.allianceAnimalGoal} 只动物（或讨伐魔王破产）夺冠${economyHint}${roundLimitSuffix}！`
      : isTeamMode
        ? `固定组队 2v2 开启！全队合计集齐 ${teamTargetAnimals} 只动物即刻夺冠${economyHint}${roundLimitSuffix}！`
        : `集齐 ${config.winAnimalCount} 只动物即刻获胜${roundLimitSuffix}！`;
    this.addLog(
      state,
      'system',
      useCornerRoll
        ? `动物大富翁开局！${useRandomOrder ? `随机行动顺序：${orderPreview}。` : ''}${isTeamMode ? `${goalText}` : ''}请先投掷骰子决定从四个角中的哪一个出发（1=西南 / 2=西北 / 3=东北 / 4=东南 / 5~6=自选）！`
        : `动物大富翁开局！${useRandomOrder ? `随机行动顺序：${orderPreview}。` : ''}${goalText}`
    );

    if (state.config.ecoWeather && !state.ecoWeather) {
      this.initOrSwitchEcoWeather(state, true);
    }

    if (!useCornerRoll) {
      return this.enterPostCornerOpeningOrStart(state);
    }

    return state;
  }

  /**
   * 按地图生态区域从 229 种动物池中不重复抽取铺设动物格
   */
  private generateBoardTiles(mapNodes?: MapNode[]): Record<string, BoardTileState> {
    const board: Record<string, BoardTileState> = {};
    const usedAnimalIds = new Set<string>();
    const shuffledPool = shuffle(ANIMALS, this.rng);

    for (const node of mapNodes ?? MAP_NODES) {
      if (node.type !== 'animal') {
        board[node.id] = { nodeId: node.id, ownerId: null };
        continue;
      }

      // 优先选择同生态区域尚未上场的动物
      let chosen = shuffledPool.find((a) => a.biome === node.biome && !usedAnimalIds.has(a.id));
      if (!chosen) {
        chosen = shuffledPool.find((a) => !usedAnimalIds.has(a.id));
      }
      if (!chosen) {
        throw new Error('Animal pool exhausted while building board');
      }

      usedAnimalIds.add(chosen.id);
      board[node.id] = {
        nodeId: node.id,
        animalId: chosen.id,
        ownerId: null,
      };
    }

    return board;
  }

  public applyAction(state: GameState, actorPlayerId: string, action: GameActionPayload): GameState {
    if (state.phase === 'GAME_OVER') {
      throw new Error('游戏已结束');
    }

    const expectedActorId = getPendingActorId(state);
    const activeActor = state.players.find((p) => p.id === expectedActorId);
    if (!activeActor || activeActor.id !== actorPlayerId) {
      throw new Error('当前不是你的回合');
    }

    // 清除上一手瞬时战斗摘要与本回合资金/被动触发/播报池
    state.lastStep = null;
    this.turnCashItems = [];
    this.turnPassiveTriggers = [];
    this.turnBroadcast = null;

    let resultState: GameState;
    this.currentActionState = state;
    try {
      resultState = this.dispatchAction(state, activeActor, action);
    } finally {
      this.currentActionState = null;
    }
    if (this.turnCashItems.length > 0) {
      resultState.recentCashChanges = {
        seq: this.nextSeq(),
        linkedActionSeq: resultState.lastStep?.actionSeq,
        items: [...this.turnCashItems],
      };
    }
    if (this.turnPassiveTriggers.length > 0) {
      resultState.recentPassiveTriggers = {
        seq: this.nextSeq(),
        linkedActionSeq: resultState.lastStep?.actionSeq,
        items: [...this.turnPassiveTriggers],
      };
    }
    const broadcastPayload = this.turnBroadcast as Omit<PublicBroadcast, 'seq' | 'linkedActionSeq'> | null;
    if (broadcastPayload) {
      resultState.publicBroadcast = {
        ...broadcastPayload,
        seq: this.nextSeq(),
        linkedActionSeq: resultState.lastStep?.actionSeq,
      };
    }
    this.turnCashItems = [];
    this.turnPassiveTriggers = [];
    this.turnBroadcast = null;
    return resultState;
  }

  private dispatchAction(state: GameState, currentPlayer: PlayerState, action: GameActionPayload): GameState {
    switch (action.type) {
      case 'ROLL_START_CORNER':
        return this.handleRollStartCorner(state, currentPlayer);
      case 'PICK_START_CORNER':
        return this.handlePickStartCorner(state, currentPlayer, action.cornerNodeId);
      case 'ROLL_DICE':
        return this.handleRollDice(state, currentPlayer);
      case 'ASTROLOGER_STEP_DECISION':
        return this.handleAstrologerStepDecision(state, currentPlayer, action.delta);
      case 'USE_STRATEGY_CARD':
        return this.handleUseStrategyCard(state, currentPlayer, action);
      case 'JAIL_DECISION':
        return this.handleJailDecision(state, currentPlayer, action.choice, action.sellerId);
      case 'JAIL_PASS_RESPONSE':
        return this.handleJailPassResponse(state, currentPlayer, action.accept);
      case 'WORD_COOP_PROPOSE':
        return this.handleWordCoopPropose(state, currentPlayer, action.targetPlayerId, action.setId);
      case 'WORD_COOP_RESPONSE':
        return this.handleWordCoopResponse(state, currentPlayer, action.accept);
      case 'COUNTER_RESPONSE':
        return this.handleCounterResponse(state, currentPlayer, action.nullify);
      case 'BANKRUPT_BUYBACK_DECISION':
        return this.handleBankruptBuybackDecision(state, currentPlayer, action.tileIds);
      case 'ROLL_FORK_DICE':
        return this.handleRollForkDice(state, currentPlayer);
      case 'ROLL_STAR_SCAN_FORK':
        return this.handleRollStarScanFork(state, currentPlayer);
      case 'BUY_DECISION':
        return this.handleBuyDecision(state, currentPlayer, action.buy, action.useHalfCoupon);
      case 'TOLL_DECISION':
        return this.handleTollDecision(state, currentPlayer, action.useFreeToll);
      case 'STAR_RED_CHOOSE':
        return this.handleStarRedChoose(
          state,
          currentPlayer,
          action.targetPlayerId,
          action.duelFormat,
          action.targetTeamId
        );
      case 'STAR_RED_TEAM_PICK_ALLY':
        return this.handleStarRedTeamPickAlly(state, currentPlayer, action.allyPlayerId);
      case 'STAR_RED_DUEL_ROLL':
        return this.handleStarRedDuelRoll(state, currentPlayer);
      case 'STAR_BLUE_CONFIRM':
        return this.handleStarBlueConfirm(state, currentPlayer);
      case 'STAR_YELLOW_CONFIRM':
        return this.handleStarYellowConfirm(state, currentPlayer, action.accept);
      case 'STAR_BLACK_CHOOSE':
        return this.handleStarBlackChoose(state, currentPlayer, action.animalInstanceId);
      case 'CHANCE_DRAW':
        return this.handleChanceDraw(state, currentPlayer);
      case 'CHANCE_CONFIRM':
        return this.handleChanceConfirm(state, currentPlayer, action.replaceStrategyIndex);
      case 'CHANCE_CHOOSE_TARGET':
        return this.handleChanceChooseTarget(state, currentPlayer, action.targetPlayerId);
      case 'DEBT_SELL_ANIMAL':
        return this.handleDebtSellAnimal(state, currentPlayer, action.animalInstanceId);
      case 'DEBT_SELL_ANIMALS':
        return this.handleDebtSellAnimals(state, currentPlayer, action.animalInstanceIds);
      case 'DEBT_DECLARE_BANKRUPT':
        return this.handleDeclareBankrupt(state, currentPlayer);
      case 'TEAM_EMERGENCY_AID_DECISION':
        return this.handleTeamEmergencyAidDecision(state, currentPlayer, action.amount);
      case 'TEAM_ALLY_STATION_DECISION':
        return this.handleTeamAllyStationDecision(state, currentPlayer, action.choice);
      case 'TEAM_GHOST_SUPPORT_DECISION':
        return this.handleTeamGhostSupportDecision(state, currentPlayer, action.choice);
      case 'TEAM_REVIVE_ALLY':
        return this.handleTeamReviveAlly(state, currentPlayer);
      case 'PICK_TEAM_ROLE':
        return this.handlePickTeamRole(state, currentPlayer, action.roleId);
      case 'PICK_LORD_TALENT':
        return this.handlePickLordTalent(state, currentPlayer, action.talentId);
      case 'AUCTION_ACTION':
        return this.handleAuctionAction(state, currentPlayer, action.action, action.amount);
      case 'TEAM_SCOUT_SKILL':
        return this.handleTeamScoutSkill(state, currentPlayer, action.targetPlayerId);
      case 'TEAM_COURIER_SKILL':
        return this.handleTeamCourierSkill(
          state,
          currentPlayer,
          action.mode,
          action.cardIndex,
          action.targetPlayerId
        );
      case 'TEAM_COURIER_RECAST_DISCARD':
        return this.handleTeamCourierRecastDiscard(state, currentPlayer, action.discardIndex);
      case 'TEAM_TINKER_SKILL':
        return this.handleTeamTinkerSkill(
          state,
          currentPlayer,
          action.mode,
          action.targetPlayerId
        );
      case 'TEAM_ASTROLOGER_SKILL':
        return this.handleTeamAstrologerSkill(state, currentPlayer, action.targetPlayerId);
      case 'USE_TEAM_BOND_ULTIMATE':
        return this.handleUseTeamBondUltimate(state, currentPlayer, action.kind, action.targetTeamId);
      case 'BOSS_TURN_CHOICE_DECISION':
        return this.handleBossTurnChoiceDecision(state, currentPlayer, action.choice);
      default:
        throw new Error('未知操作类型');
    }
  }

  private rollD6(): number {
    return Math.floor(this.rng() * 6) + 1;
  }

  private handleRollStartCorner(state: GameState, player: PlayerState): GameState {
    if (state.phase !== 'START_CORNER_ROLL') {
      throw new Error('当前不在开局选角掷骰阶段');
    }

    const dice = this.rollD6();
    if (dice <= 4) {
      const corner = START_CORNERS[dice - 1];
      player.homeCornerId = corner.nodeId;
      player.position = corner.nodeId;
      state.lastStep = {
        actionSeq: this.nextSeq(),
        dicePlayerId: player.id,
        startCornerDiceValue: dice,
        chosenCornerId: corner.nodeId,
        floatingNotice: {
          id: uid('notice'),
          text: `${player.name} 掷出 ${dice} 点 → ${corner.shortName}出发！`,
          tone: 'gold',
        },
      };
      this.addLog(
        state,
        'move',
        `🎲 ${player.avatarEmoji} ${player.name} 开局掷出 ${dice} 点，决定从【${corner.name}】出发！`
      );
      return this.advanceStartCornerTurn(state);
    }

    // 5 或 6 点可自由任选 4 个出发角
    state.phase = 'START_CORNER_PICK';
    state.pendingAction = {
      type: 'START_CORNER_PICK',
      playerId: player.id,
      diceValue: dice,
    };
    state.lastStep = {
      actionSeq: this.nextSeq(),
      dicePlayerId: player.id,
      startCornerDiceValue: dice,
      floatingNotice: {
        id: uid('notice'),
        text: `${player.name} 掷出幸运 ${dice} 点！可自选出发角`,
        tone: 'gold',
      },
    };
    this.addLog(
      state,
      'move',
      `🌟 ${player.avatarEmoji} ${player.name} 掷出幸运 ${dice} 点，可自由选择任意出发角！`
    );
    return state;
  }

  private handlePickStartCorner(state: GameState, player: PlayerState, cornerNodeId: string): GameState {
    if (state.phase !== 'START_CORNER_PICK' || state.pendingAction?.type !== 'START_CORNER_PICK') {
      throw new Error('当前不在自选出发角阶段');
    }
    const corner = START_CORNER_MAP[cornerNodeId];
    if (!corner) {
      throw new Error('无效的出发角节点');
    }

    player.homeCornerId = corner.nodeId;
    player.position = corner.nodeId;
    state.pendingAction = null;
    state.lastStep = {
      actionSeq: this.nextSeq(),
      dicePlayerId: player.id,
      chosenCornerId: corner.nodeId,
      floatingNotice: {
        id: uid('notice'),
        text: `${player.name} 选定【${corner.shortName}】出发！`,
        tone: 'good',
      },
    };
    this.addLog(
      state,
      'move',
      `${player.avatarEmoji} ${player.name} 选定从【${corner.name}】出发！`
    );
    return this.advanceStartCornerTurn(state);
  }

  private advanceStartCornerTurn(state: GameState): GameState {
    const nextIdx = state.currentPlayerIndex + 1;
    if (nextIdx < state.players.length) {
      state.currentPlayerIndex = nextIdx;
      state.phase = 'START_CORNER_ROLL';
      state.pendingAction = {
        type: 'START_CORNER_ROLL',
        playerId: state.players[nextIdx].id,
      };
      return state;
    }

    // 全部玩家已确定出发角，进入职业分工/领主天赋选择或正式开局第 1 回合
    this.addLog(state, 'system', `🏁 全体玩家落位四大角！`);
    return this.enterPostCornerOpeningOrStart(state);
  }

  private handleUseStrategyCard(
    state: GameState,
    player: PlayerState,
    action: Extract<GameActionPayload, { type: 'USE_STRATEGY_CARD' }>
  ): GameState {
    if (!state.config.strategyCards) {
      throw new Error('当前房间未开启策略手牌模式');
    }
    if (state.phase !== 'WAIT_ROLL') {
      throw new Error('当前阶段不可使用主动策略卡，请在投骰前使用');
    }
    if (player.usedStrategyCardThisTurn) {
      throw new Error('本回合已使用过 1 张主动策略卡，每回合限用 1 张');
    }
    const hand = player.strategyCards ?? [];
    const cardIdx = hand.indexOf(action.cardKind);
    if (cardIdx === -1) {
      throw new Error('你当前未持有该策略卡');
    }

    const meta = STRATEGY_CARD_META[action.cardKind];
    if (!meta) {
      throw new Error('未知策略卡类型');
    }

    // 按卡片类型提前校验参数，避免校验失败却误扣卡牌
    if (action.cardKind === 'odd_dice' || action.cardKind === 'even_dice') {
      const isOdd = action.cardKind === 'odd_dice';
      hand.splice(cardIdx, 1);
      player.strategyCards = hand;
      player.usedStrategyCardThisTurn = true;
      player.pendingRollModifier = { kind: action.cardKind };
      const poolText = isOdd ? '单数 (1 / 3 / 5)' : '双数 (2 / 4 / 6)';
      this.addLog(
        state,
        'chance',
        `${meta.emoji} ${player.avatarEmoji} ${player.name} 使用策略卡【${meta.name}】：本次掷骰必出${poolText}点！`
      );
      this.setBroadcast(
        player,
        `${meta.emoji} ${meta.name} 已就绪`,
        `你激活了【${meta.name}】，本次掷骰结果必为${poolText}点！`,
        'chance'
      );
      this.addTeamBondEnergy(state, player.teamId, TEAM_BOND_GAIN_STRATEGY_CARD, `奇谋策应【${meta.name}】`, player);
      return state;
    }

    if (action.cardKind === 'double_dice') {
      hand.splice(cardIdx, 1);
      player.strategyCards = hand;
      player.usedStrategyCardThisTurn = true;
      player.pendingRollModifier = { kind: 'double_dice' };
      this.addLog(
        state,
        'chance',
        `🚀 ${player.avatarEmoji} ${player.name} 使用策略卡【${meta.name}】：本次将同时投掷 2 颗骰子！`
      );
      this.setBroadcast(
        player,
        `🚀 ${meta.name} 已激活`,
        '你启动了双骰狂飙，本次行动将掷 2 颗骰子走 2~12 步！',
        'chance'
      );
      this.addTeamBondEnergy(state, player.teamId, TEAM_BOND_GAIN_STRATEGY_CARD, `奇谋策应【${meta.name}】`, player);
      return state;
    }

    if (action.cardKind === 'power_rage') {
      hand.splice(cardIdx, 1);
      player.strategyCards = hand;
      player.usedStrategyCardThisTurn = true;
      player.tempAttackBoost = (player.tempAttackBoost ?? 0) + 250;
      this.addLog(
        state,
        'chance',
        `🧪 ${player.avatarEmoji} ${player.name} 饮下【${meta.name}】：下回合开始前骑行动物决斗战力临时 +250！`
      );
      this.setBroadcast(
        player,
        `🧪 ${meta.name} 生效！`,
        '你在下回合开始前所有骑行动物决斗战力临时 +250！',
        'good'
      );
      this.addTeamBondEnergy(state, player.teamId, TEAM_BOND_GAIN_STRATEGY_CARD, `奇谋策应【${meta.name}】`, player);
      return state;
    }

    if (action.cardKind === 'toll_boost') {
      hand.splice(cardIdx, 1);
      player.strategyCards = hand;
      player.usedStrategyCardThisTurn = true;
      player.tempTollBoostRate = (player.tempTollBoostRate ?? 0) + 0.5;
      this.addLog(
        state,
        'chance',
        `💎 ${player.avatarEmoji} ${player.name} 拍出【${meta.name}】：下回合开始前名下所有动物过路费 +50%！`
      );
      this.setBroadcast(
        player,
        `💎 ${meta.name} 开启！`,
        '你在下回合开始前所有领地过路费暴涨 50%！',
        'good'
      );
      this.addTeamBondEnergy(state, player.teamId, TEAM_BOND_GAIN_STRATEGY_CARD, `奇谋策应【${meta.name}】`, player);
      return state;
    }

    if (action.cardKind === 'remote_dice') {
      const steps = action.remoteSteps;
      if (typeof steps !== 'number' || !Number.isInteger(steps) || steps < 1 || steps > 6) {
        throw new Error('遥控命运骰必须选择 1~6 之间的整数步数');
      }
      hand.splice(cardIdx, 1);
      player.strategyCards = hand;
      player.usedStrategyCardThisTurn = true;
      player.pendingRollModifier = undefined;

      let actualSteps = steps;
      let subtitle = `🎲 遥控命运骰 · 精准锁定走 ${steps} 步`;
      if (player.tempSlowCurse) {
        player.tempSlowCurse = false;
        const activeWeatherId = state.config.ecoWeather ? (state.ecoWeather?.currentId ?? null) : null;
        const ridingInfo = this.getPlayerRidingInfo(player);
        if (hasWeatherWindImmunity(ridingInfo.tags, activeWeatherId)) {
          subtitle = `🍃 风行免阻！免疫寒冰拖步，遥控锁定走 ${steps} 步`;
          this.addLog(
            state,
            'move',
            `🍃 ${player.avatarEmoji} ${player.name} 骑行【${ridingInfo.def?.name ?? '坐骑'}】乘季风免疫寒冰减速，精准遥控前行 ${steps} 步！`
          );
        } else {
          actualSteps = Math.min(steps, 2);
          subtitle = `🧊 寒冰减速生效！遥控 ${steps} 步被限制为 ${actualSteps} 步`;
        }
      }

      this.addLog(
        state,
        'chance',
        `🎲 ${player.avatarEmoji} ${player.name} 使用策略卡【${meta.name}】，精准操控前行 ${actualSteps} 步！`
      );
      this.addTeamBondEnergy(state, player.teamId, TEAM_BOND_GAIN_STRATEGY_CARD, `奇谋策应【${meta.name}】`, player);
      const nextState = this.startMoveFromWaitRoll(state, player, actualSteps, steps, [steps], subtitle);
      if (!this.turnBroadcast && this.turnCashItems.length === 0) {
        this.setBroadcast(
          player,
          `🎮 ${meta.name}`,
          `你精准遥控前进了 ${actualSteps} 步！`,
          'chance'
        );
      }
      return nextState;
    }

    if (action.cardKind === 'nullify') {
      throw new Error('【无懈可击】为被动防御反制卡，仅在对手对你发动指定攻击或狙击时弹出使用');
    }

    if (
      action.cardKind === 'slow_curse' ||
      action.cardKind === 'freeze_turn' ||
      action.cardKind === 'swap_position' ||
      action.cardKind === 'duel_challenge' ||
      action.cardKind === 'team_duel_challenge' ||
      action.cardKind === 'cash_raid' ||
      action.cardKind === 'cull_animal' ||
      action.cardKind === 'banish_loop' ||
      action.cardKind === 'swap_mount'
    ) {
      if (!action.targetPlayerId) {
        throw new Error(`请选择【${meta.name}】的目标对手`);
      }
      const target = this.getPlayer(state, action.targetPlayerId);
      if (target.id === player.id || !this.isActiveOnBoard(target)) {
        throw new Error(`请选择活跃且未处于监狱停赛中的对手施放【${meta.name}】`);
      }
      if (this.isTeammate(state, player, target)) {
        throw new Error(`不能对同队队友施放【${meta.name}】`);
      }
      if (isTeamAegisActive(state, target.teamId)) {
        throw new Error(`${target.name} 正处于【绝对防线】庇护中，免疫敌方单点策略卡！`);
      }

      if (action.cardKind === 'freeze_turn' && (target.skipTurnsLeft ?? 0) > 0) {
        throw new Error('该对手已被禁足封锁，无法重复叠加');
      }
      if (action.cardKind === 'banish_loop' && target.position.startsWith('branch_c2_')) {
        throw new Error('该对手已经在南境魔鬼转盘中，无需重复放逐');
      }
      if (action.cardKind === 'cash_raid' && target.cash <= 0) {
        throw new Error('该对手当前身无分文，无法掠夺现金');
      }
      if (action.cardKind === 'cull_animal' && target.animals.length === 0) {
        throw new Error('该对手名下没有任何动物，无法发动断魂暗箭');
      }
      if (action.cardKind === 'team_duel_challenge' && !this.isFixedTeamMode(state)) {
        if (!state.config.redStarTeamDuel) {
          throw new Error('当前对局未开启【红星双打组队】模式，无法使用双打战帖卡');
        }
        if (this.getTeamDuelAvailablePlayers(state).length < TEAM_DUEL_MIN_ACTIVE_RIDING) {
          throw new Error(
            `当前场上活跃且拥有骑行动物的玩家不足 ${TEAM_DUEL_MIN_ACTIVE_RIDING} 人，暂无法发动双打战帖`
          );
        }
      }
      if (
        action.cardKind === 'duel_challenge' ||
        action.cardKind === 'team_duel_challenge' ||
        action.cardKind === 'swap_mount'
      ) {
        const myAnimal = player.ridingAnimalId
          ? player.animals.find((a) => a.instanceId === player.ridingAnimalId)
          : undefined;
        if (!myAnimal) {
          throw new Error(`你当前没有骑行任何动物，无法发动【${meta.name}】`);
        }
        const targetAnimal = target.ridingAnimalId
          ? target.animals.find((a) => a.instanceId === target.ridingAnimalId)
          : undefined;
        if (!targetAnimal) {
          throw new Error(`目标玩家当前没有骑行动物，无法对其发动【${meta.name}】`);
        }
        if (action.cardKind === 'swap_mount' && targetAnimal.isBossCore) {
          throw new Error('魔王本命兽王受霸体庇护，免疫【坐骑掉包卡】！');
        }
        if (
          this.isFixedTeamMode(state) &&
          (action.cardKind === 'duel_challenge' || action.cardKind === 'team_duel_challenge')
        ) {
          this.assertFixedTeamDuelFormat(
            this.countTeamMountedFighters(state, player.teamId),
            this.countTeamMountedFighters(state, target.teamId),
            action.duelFormat
          );
        }
      }

      hand.splice(cardIdx, 1);
      player.strategyCards = hand;
      player.usedStrategyCardThisTurn = true;

      const nullifyPick = this.findNullifyResponder(state, target);
      if (nullifyPick) {
        state.phase = 'COUNTER_OFFER';
        state.pendingAction = {
          type: 'COUNTER_OFFER',
          sourceKind: 'strategy_card',
          attackerId: player.id,
          attackerName: player.name,
          attackerEmoji: player.avatarEmoji,
          attackerAvatarImage: player.avatarImage,
          targetId: target.id,
          targetName: target.name,
          targetEmoji: target.avatarEmoji,
          targetAvatarImage: target.avatarImage,
          responderId: nullifyPick.responder.id,
          isAllyRescue: nullifyPick.isAllyRescue || undefined,
          actionTitle: `${meta.emoji} ${meta.name}`,
          actionEmoji: meta.emoji,
          actionSummary: meta.shortHint,
          cardKind: action.cardKind,
        };
        this.addLog(
          state,
          'chance',
          nullifyPick.isAllyRescue
            ? `🛡️ ${player.avatarEmoji} ${player.name} 锁定 ${target.avatarEmoji} ${target.name} 发动【${meta.name}】，等待同队队友 ${nullifyPick.responder.avatarEmoji} ${nullifyPick.responder.name} 决定是否代出【无懈可击】护航...`
            : `🛡️ ${player.avatarEmoji} ${player.name} 锁定 ${target.avatarEmoji} ${target.name} 发动【${meta.name}】，等待对方决定是否打出【无懈可击】...`
        );
        return state;
      }

      return this.executeTargetedStrategyCard(state, player, action.cardKind, target);
    }

    throw new Error('暂不支持的策略卡类型');
  }

  /** 正式结算已被指定的单点攻击/控制策略卡（直放或目标放弃无懈可击后进入此统一入口） */
  private executeTargetedStrategyCard(
    state: GameState,
    player: PlayerState,
    cardKind: StrategyCardKind,
    target: PlayerState
  ): GameState {
    const meta = STRATEGY_CARD_META[cardKind];
    const isDuelChallenge = cardKind === 'duel_challenge' || cardKind === 'team_duel_challenge';
    if (meta) {
      this.addTeamBondEnergy(
        state,
        player.teamId,
        TEAM_BOND_GAIN_STRATEGY_CARD,
        isDuelChallenge ? `战帖奇谋【${meta.name}】` : `奇谋命中【${meta.name}】`,
        player
      );
      if (!isDuelChallenge) {
        this.grantTeamBondForVictimHit(state, player, target, `遭策略【${meta.name}】打击共振`);
      }
    }

    if (cardKind === 'slow_curse') {
      target.tempSlowCurse = true;
      this.addLog(
        state,
        'chance',
        `🧊 ${player.avatarEmoji} ${player.name} 对 ${target.avatarEmoji} ${target.name} 施放【${meta.name}】：对方下一次移动最多走 2 步！`
      );
      this.setBroadcast(
        player,
        `🧊 ${meta.name} 命中！`,
        `${player.name} 冻结了 ${target.name}，其下一次移动步数封顶最多 2 步！`,
        'chance',
        {
          controlEffectSummary: {
            kind: 'slow_curse',
            targetId: target.id,
            targetName: target.name,
            targetEmoji: target.avatarEmoji,
            targetAvatarImage: target.avatarImage,
            targetColor: target.color,
            sourceLabel: meta.name,
            effectBadge: '🧊 下次移动 ≤2 步',
          },
        }
      );
      return state;
    }

    if (cardKind === 'freeze_turn') {
      if (this.tryConsumeBossTenacity(state, target, `【${meta.name}】`, player)) {
        return state;
      }
      target.skipTurnsLeft = 1;
      this.claimBountyIfApplicable(state, target, [player], `使用【${meta.name}】冻结`, 'light');
      this.addLog(
        state,
        'chance',
        `🔒 ${player.avatarEmoji} ${player.name} 对 ${target.avatarEmoji} ${target.name} 施放【${meta.name}】：对方下回合将被限制行动并强制跳过！`
      );
      this.setBroadcast(
        player,
        `🔒 ${meta.name} 锁定！`,
        `你对 ${target.name} 施放了【${meta.name}】，对方下回合将被限制停赛 1 回合！`,
        'chance',
        {
          controlEffectSummary: {
            kind: 'freeze_turn',
            targetId: target.id,
            targetName: target.name,
            targetEmoji: target.avatarEmoji,
            targetAvatarImage: target.avatarImage,
            targetColor: target.color,
            sourceLabel: meta.name,
            effectBadge: '🔒 下回合强制跳过',
          },
        }
      );
      return state;
    }

    if (cardKind === 'swap_position') {
      const myPos = player.position;
      const targetPos = target.position;
      const myPrevTileName = this.getStateNode(state, myPos).name;
      player.position = targetPos;
      target.position = myPos;
      const newTileName = this.getStateNode(state, player.position).name;
      state.lastStep = {
        actionSeq: this.nextSeq(),
        dicePlayerId: player.id,
        pathTaken: [myPos, targetPos],
        specialMoves: [
          {
            kind: 'swap',
            playerId: player.id,
            fromNodeId: myPos,
            toNodeId: targetPos,
            partnerId: target.id,
            partnerFromNodeId: targetPos,
            partnerToNodeId: myPos,
            label: `🔄 ${player.name} ↔ ${target.name} 互换位置`,
          },
        ],
      };
      this.addLog(
        state,
        'chance',
        `🔄 ${player.avatarEmoji} ${player.name} 发动【${meta.name}】，与 ${target.avatarEmoji} ${target.name} 互换位置来到【${newTileName}】！`
      );
      this.setBroadcast(
        player,
        `🔄 ${meta.name}！`,
        `${player.name} 与 ${target.name} 互换了位置（当前位于【${newTileName}】），准备继续投骰！`,
        'chance',
        {
          controlEffectSummary: {
            kind: 'swap_position',
            targetId: target.id,
            targetName: target.name,
            targetEmoji: target.avatarEmoji,
            targetAvatarImage: target.avatarImage,
            targetColor: target.color,
            sourceLabel: meta.name,
            effectBadge: '🔄 棋盘位置互换',
            fromTileName: myPrevTileName,
            toTileName: newTileName,
          },
        }
      );
      player.pendingForkBranch = undefined;
      return this.enterWaitRollOrFork(state, player);
    }

    if (cardKind === 'duel_challenge' || cardKind === 'team_duel_challenge') {
      const myAnimal = player.animals.find((a) => a.instanceId === player.ridingAnimalId);
      const targetAnimal = target.animals.find((a) => a.instanceId === target.ridingAnimalId);
      if (!myAnimal || !targetAnimal) {
        return state;
      }
      if (this.isBossHuntMode(state)) {
        if (player.factionRole === 'alliance' && target.factionRole === 'boss') {
          this.addLog(
            state,
            'battle',
            `⚔️ ${player.avatarEmoji} ${player.name} 祭出主动策略卡【${meta.name}】，集结盟友向大魔王 ${target.name} 发起讨伐挑战！`
          );
          return this.startBossHuntAllianceAttack(state, player, target, true);
        }
        this.addLog(
          state,
          'battle',
          `👑 ${player.avatarEmoji} ${player.name} 祭出主动策略卡【${meta.name}】，向 ${target.avatarEmoji} ${target.name} 发起 1v1 魔王猎杀！`
        );
        return this.initiateRedDuelBetween(state, player, myAnimal, target, targetAnimal, true);
      }
      if (this.isFixedTeamMode(state) && target.teamId) {
        const is2v2 =
          this.countTeamMountedFighters(state, player.teamId) >= 2 &&
          this.countTeamMountedFighters(state, target.teamId) >= 2;
        this.addLog(
          state,
          'battle',
          is2v2
            ? `🤝 ${player.avatarEmoji} ${player.name} 祭出主动策略卡【${meta.name}】，向 ${TEAM_META[target.teamId].name}（主将 ${target.name}）发起 2v2 整队双打挑战！`
            : `⚔️ ${player.avatarEmoji} ${player.name} 祭出主动策略卡【${meta.name}】，向 ${TEAM_META[target.teamId].name}（${target.name}）发起 1v1 主将单挑！`
        );
        return this.startFixedTeamRedDuel(state, player, target.teamId, true, target.id);
      }
      if (cardKind === 'team_duel_challenge') {
        this.addLog(
          state,
          'battle',
          `🤝 ${player.avatarEmoji} ${player.name} 祭出主动策略卡【${meta.name}】，向 ${target.avatarEmoji} ${target.name} 发起 2v2 双打擂台挑战！`
        );
        return this.initiateTeamRedDuelPick(state, player, target, true);
      }
      this.addLog(
        state,
        'battle',
        `⚔️ ${player.avatarEmoji} ${player.name} 祭出主动策略卡【${meta.name}】，向 ${target.avatarEmoji} ${target.name} 发起擂台单挑！`
      );
      const duelState = this.initiateRedDuelBetween(state, player, myAnimal, target, targetAnimal, true);
      if (duelState.phase === 'STAR_RED_DUEL_ROLL' && !this.turnBroadcast) {
        this.setBroadcast(
          player,
          `⚔️ ${meta.name}！`,
          `你向 ${target.name} 发起了擂台单挑，请双方投掷拼点骰！`,
          'battle'
        );
      }
      return duelState;
    }

    if (cardKind === 'cash_raid') {
      const ratioBase = this.getEffectiveCashForRatio(state, target);
      const rawSteal = Math.min(600, Math.max(200, Math.round(ratioBase * 0.2)));
      const cappedSteal =
        this.isBossHuntMode(state) && target.factionRole === 'boss'
          ? Math.min(BOSS_HUNT_CASH_RAID_CAP, rawSteal)
          : rawSteal;
      const actualSteal = Math.min(target.cash, cappedSteal);
      if (actualSteal > 0) {
        this.changeCash(target, -actualSteal, `遭 ${player.name} 发动【${meta.name}】掠夺`);
        this.changeCash(player, actualSteal, `对 ${target.name} 发动【${meta.name}】掠夺`);
        this.claimBountyIfApplicable(state, target, [player], `使用【${meta.name}】掠夺`, 'light');
      }
      this.addLog(
        state,
        'chance',
        `💰 ${player.avatarEmoji} ${player.name} 对 ${target.avatarEmoji} ${target.name} 发动【${meta.name}】，强行掠夺 ${actualSteal} 金币！`
      );
      this.setBroadcast(
        player,
        `💰 ${meta.name} 命中！`,
        `你对 ${target.name} 发动【${meta.name}】，劫走了对方 ${actualSteal} 金币！`,
        'chance',
        actualSteal > 0
          ? {
              cashRaidSummary: {
                victimId: target.id,
                victimName: target.name,
                victimEmoji: target.avatarEmoji,
                victimAvatarImage: target.avatarImage,
                victimColor: target.color,
                amount: actualSteal,
                victimCashAfter: target.cash,
                raiderCashAfter: player.cash,
                sourceLabel: meta.name,
              },
            }
          : undefined
      );
      return state;
    }

    if (cardKind === 'banish_loop') {
      if (this.tryConsumeBossTenacity(state, target, `【${meta.name}】`, player)) {
        return state;
      }
      const prevPos = target.position;
      target.position = 'branch_c2_1';
      this.markEnteredDevilLoop(target);
      this.appendSpecialMove(
        state,
        {
          kind: 'devil_loop',
          playerId: target.id,
          fromNodeId: prevPos,
          toNodeId: 'branch_c2_1',
          label: `😈 ${target.name} 被放逐进魔鬼转盘！`,
        },
        true
      );
      this.pullFateBondPartnerToDevilLoop(state, target, '被放逐进南境魔鬼转盘');
      this.claimBountyIfApplicable(state, target, [player], `使用【${meta.name}】放逐进魔鬼转盘`, 'light');
      this.addLog(
        state,
        'chance',
        `😈 ${player.avatarEmoji} ${player.name} 祭出【${meta.name}】，将 ${target.avatarEmoji} ${target.name} 直接空投进【南境魔鬼转盘】！`
      );
      this.setBroadcast(
        player,
        `😈 ${meta.name}！`,
        `你发动【${meta.name}】把 ${target.name} 放逐进南境魔鬼转盘绕圈！`,
        'bad',
        {
          controlEffectSummary: {
            kind: 'banish_loop',
            targetId: target.id,
            targetName: target.name,
            targetEmoji: target.avatarEmoji,
            targetAvatarImage: target.avatarImage,
            targetColor: target.color,
            sourceLabel: meta.name,
            effectBadge: '😈 直坠南境魔鬼转盘',
            fromTileName: this.getStateNode(state, prevPos).name,
            toTileName: '南境魔鬼转盘',
          },
        }
      );
      return state;
    }

    if (cardKind === 'cull_animal') {
      if (target.animals.length === 0) return state;
      if (this.isBossHuntMode(state) && target.factionRole === 'boss') {
        const nonCoreIndices: number[] = [];
        target.animals.forEach((a, i) => {
          if (!a.isBossCore) nonCoreIndices.push(i);
        });
        if (nonCoreIndices.length === 0) {
          const bossCore = target.animals.find((a) => a.isBossCore) ?? target.animals[0];
          const bossDef = getAnimalDef(bossCore.animalId);
          const prevPower = this.getAnimalPower(bossCore);
          const minBonus = Math.max(400, Math.round(bossDef.attack * 0.5)) - bossDef.attack;
          bossCore.bonusAttack = Math.max(minBonus, bossCore.bonusAttack - BOSS_HUNT_CULL_FALLBACK_WEAKEN);
          const newPower = this.getAnimalPower(bossCore);
          const paidCash = Math.min(target.cash, BOSS_HUNT_CULL_FALLBACK_CASH);
          if (paidCash > 0) {
            this.changeCash(target, -paidCash, `遭 ${player.name}【${meta.name}】破甲赔款`);
            this.changeCash(player, paidCash, `对魔王发动【${meta.name}】获破甲赏金`);
          }
          this.addLog(
            state,
            'chance',
            `💀 ${player.avatarEmoji} ${player.name} 射出【${meta.name}】！魔王本命兽王【${bossDef.name}】触发霸体护体免死，改为永久虚弱（攻 ${prevPower}→${newPower}）并赔付 ${paidCash} 金币！`
          );
          this.setBroadcast(
            player,
            `💀 ${meta.name} · 魔王霸体免死！`,
            `魔王【${bossDef.name}】受霸体保护免于阵亡，攻击力降为 ${newPower} 并向你赔付 ${paidCash} 金币！`,
            'chance',
            {
              animalId: bossDef.id,
              powerUpSummary: {
                animalId: bossDef.id,
                animalName: bossDef.name,
                delta: newPower - prevPower,
                prevPower,
                newPower,
                sourceLabel: `${meta.name}（霸体免死）`,
                targetPlayerId: target.id,
                targetPlayerName: target.name,
              },
            }
          );
          return state;
        }
        const pickIdx = nonCoreIndices[Math.floor(this.rng() * nonCoreIndices.length)];
        const [removed] = target.animals.splice(pickIdx, 1);
        const wasRiding = target.ridingAnimalId === removed.instanceId;
        if (wasRiding) {
          const core = target.animals.find((a) => a.isBossCore);
          target.ridingAnimalId = core?.instanceId ?? null;
        }
        const prevPower = this.getAnimalPower(removed);
        this.accrueLedger(state, target.id, 'animalLostPower', prevPower);
        const deadDef = getAnimalDef(removed.animalId);
        let returnedToWild = false;
        if (state.board[removed.tileId]?.ownerId === target.id) {
          state.board[removed.tileId].ownerId = null;
          returnedToWild = true;
        }
        this.addLog(
          state,
          'chance',
          `💀 ${player.avatarEmoji} ${player.name} 射出【${meta.name}】！魔王领地动物【${deadDef.name}】应声阵亡${returnedToWild ? '，对应领地恢复无主' : ''}！`
        );
        this.setBroadcast(
          player,
          `💀 ${meta.name} 狙杀领地动物！`,
          `你射出【${meta.name}】，击杀了魔王的普通领地动物【${deadDef.name}】${returnedToWild ? '（领地恢复无主）' : ''}！`,
          'bad',
          {
            animalId: deadDef.id,
            killMountSummary: {
              animalId: deadDef.id,
              animalName: deadDef.name,
              prevPower,
              sourceLabel: meta.name,
              returnedToWild,
              isRiding: wasRiding,
              targetPlayerId: target.id,
              targetPlayerName: target.name,
              targetPlayerEmoji: target.avatarEmoji,
              targetPlayerAvatarImage: target.avatarImage,
              targetPlayerColor: target.color,
            },
          }
        );
        return state;
      }
      this.claimBountyIfApplicable(state, target, [player], `使用【${meta.name}】狙杀动物`);
      const pickIdx = Math.floor(this.rng() * target.animals.length);
      const [removed] = target.animals.splice(pickIdx, 1);
      const wasRiding = target.ridingAnimalId === removed.instanceId;
      if (wasRiding) {
        target.ridingAnimalId = null;
      }
      const prevPower = this.getAnimalPower(removed);
      this.accrueLedger(state, target.id, 'animalLostPower', prevPower);
      const deadDef = getAnimalDef(removed.animalId);
      let returnedToWild = false;
      if (state.board[removed.tileId]?.ownerId === target.id) {
        state.board[removed.tileId].ownerId = null;
        returnedToWild = true;
      }
      this.refreshBountyState(state, false);
      this.addLog(
        state,
        'chance',
        `💀 ${player.avatarEmoji} ${player.name} 射出【${meta.name}】！${target.avatarEmoji} ${target.name} 的${wasRiding ? '骑行战兽' : '领地动物'}【${deadDef.name}】不幸阵亡${returnedToWild ? '，对应领地恢复无主' : ''}！`
      );
      this.setBroadcast(
        player,
        `💀 ${meta.name} 绝杀！`,
        `你射出【${meta.name}】，击杀了 ${target.name} 的【${deadDef.name}】${returnedToWild ? '（领地恢复无主）' : ''}！`,
        'bad',
        {
          animalId: deadDef.id,
          killMountSummary: {
            animalId: deadDef.id,
            animalName: deadDef.name,
            prevPower,
            sourceLabel: meta.name,
            returnedToWild,
            isRiding: wasRiding,
            targetPlayerId: target.id,
            targetPlayerName: target.name,
            targetPlayerEmoji: target.avatarEmoji,
            targetPlayerAvatarImage: target.avatarImage,
            targetPlayerColor: target.color,
          },
        }
      );
      return state;
    }

    if (cardKind === 'swap_mount') {
      const myAnimal = player.animals.find((a) => a.instanceId === player.ridingAnimalId);
      const targetAnimal = target.animals.find((a) => a.instanceId === target.ridingAnimalId);
      if (!myAnimal || !targetAnimal) return state;
      const myDef = getAnimalDef(myAnimal.animalId);
      const tgtDef = getAnimalDef(targetAnimal.animalId);
      const summary = this.buildSwapStealSummary(myAnimal, target, targetAnimal, meta.name);
      this.swapPlayerMounts(state, player, myAnimal, target, targetAnimal);
      this.claimBountyIfApplicable(state, target, [player], `使用【${meta.name}】互换坐骑`, 'light');
      this.addLog(
        state,
        'chance',
        `🔀 ${player.avatarEmoji} ${player.name} 发动【${meta.name}】，用【${myDef.name}】强行掉包换走了 ${target.avatarEmoji} ${target.name} 的骑行神兽【${tgtDef.name}】！`
      );
      this.setBroadcast(
        player,
        `🔀 ${meta.name}！`,
        `你用【${myDef.name}】强行掉包换走了 ${target.name} 的【${tgtDef.name}】！`,
        'chance',
        {
          animalId: tgtDef.id,
          stealAnimalSummary: summary,
        }
      );
      return state;
    }

    throw new Error('暂不支持的策略卡类型');
  }

  /** 目标玩家（或固定组队下持无懈的队友）对单点攻击/狙击响应【无懈可击】 */
  private handleCounterResponse(state: GameState, player: PlayerState, nullify: boolean): GameState {
    if (state.phase !== 'COUNTER_OFFER' || state.pendingAction?.type !== 'COUNTER_OFFER') {
      throw new Error('当前不在无懈可击反制响应阶段');
    }
    const pending = state.pendingAction;
    const expectedResponderId = pending.responderId ?? pending.targetId;
    if (player.id !== expectedResponderId) {
      throw new Error(
        pending.isAllyRescue
          ? '当前等待队友决定是否代打【无懈可击】'
          : '只能由受击目标本人决定是否打出无懈可击'
      );
    }
    const attacker = this.getPlayer(state, pending.attackerId);
    const victim = this.getPlayer(state, pending.targetId);
    const isAllyRescue = Boolean(pending.isAllyRescue && player.id !== victim.id);

    if (nullify) {
      const hand = [...(player.strategyCards ?? [])];
      const idx = hand.indexOf('nullify');
      if (idx === -1) {
        throw new Error('你手头没有【无懈可击】策略卡');
      }
      hand.splice(idx, 1);
      player.strategyCards = hand;
      state.pendingAction = null;

      this.addLog(
        state,
        'chance',
        isAllyRescue
          ? `🛡️ 队友护航【无懈可击】！${player.avatarEmoji} ${player.name} 替队友 ${victim.avatarEmoji} ${victim.name} 挡下一劫，彻底抵消了 ${attacker.avatarEmoji} ${attacker.name} 的【${pending.actionTitle}】！`
          : `🛡️ 【无懈可击】生效！${player.avatarEmoji} ${player.name} 亮出底牌反制成功，彻底抵消了 ${attacker.avatarEmoji} ${attacker.name} 的【${pending.actionTitle}】！`
      );
      this.setBroadcast(
        player,
        isAllyRescue ? '🛡️ 队友护航 · 无懈可击！' : '🛡️ 无懈可击 · 反制成功！',
        isAllyRescue
          ? `${player.name} 挺身而出打出【无懈可击】，替队友 ${victim.name} 挡下了 ${attacker.name} 的【${pending.actionTitle}】！`
          : `你打出【无懈可击】，直接无效化了 ${attacker.name} 对你发动的【${pending.actionTitle}】！`,
        'good',
        {
          nullifySummary: {
            attackerId: attacker.id,
            attackerName: attacker.name,
            attackerEmoji: attacker.avatarEmoji,
            attackerAvatarImage: attacker.avatarImage,
            attackerColor: attacker.color,
            actionTitle: pending.actionTitle,
            actionEmoji: pending.actionEmoji,
            actionSummary: pending.actionSummary,
          },
        }
      );

      // 军师策士：成功打出【无懈可击】挡刀后，若手牌未满则自动反抽 1 张策略卡；替队友挡刀再奖 +80 金币
      if (isAllyRescue && player.teamId) {
        this.addTeamBondEnergy(
          state,
          player.teamId,
          TEAM_BOND_GAIN_ALLY_NULLIFY,
          `代出无懈可击护航 ${victim.name}`,
          player,
          { isHighlight: true }
        );
      }
      if (player.teamRole === 'strategist' && state.config.strategyCards) {
        const limit = getPlayerStrategyHandLimit(player);
        const curHand = [...(player.strategyCards ?? [])];
        let drewCard = false;
        if (curHand.length < limit) {
          const drawn = this.pickRandomStrategyCardKind(state);
          curHand.push(drawn);
          player.strategyCards = curHand;
          drewCard = true;
        }
        if (isAllyRescue) {
          this.changeCash(player, STRATEGIST_ALLY_NULLIFY_BONUS_CASH, '🃏 军师策士替队友挡刀赏金');
        }
        if (drewCard || isAllyRescue) {
          const logParts: string[] = [];
          if (drewCard) logParts.push(`反抽 1 张策略卡（${curHand.length}/${limit}）`);
          if (isAllyRescue) logParts.push(`额外获得 +${STRATEGIST_ALLY_NULLIFY_BONUS_CASH} 金币`);
          this.addLog(
            state,
            'chance',
            `🃏 军师策士触发！${player.avatarEmoji} ${player.name} ${isAllyRescue ? '替队友挡刀' : '反制护身'}后${logParts.join('，')}！`
          );
          // 对外提示严禁泄露具体抽到的卡名
          const triggerText = drewCard
            ? isAllyRescue
              ? `挡刀反抽 1张策略卡 +${STRATEGIST_ALLY_NULLIFY_BONUS_CASH}金`
              : '挡刀反抽 1张策略卡'
            : `替队友挡刀 +${STRATEGIST_ALLY_NULLIFY_BONUS_CASH}金`;
          this.recordPassiveTrigger(
            player,
            'team_role',
            'strategist',
            triggerText,
            'toast',
            isAllyRescue ? victim : undefined
          );
        }
      }

      if (pending.sourceKind === 'strategy_card') {
        state.phase = 'WAIT_ROLL';
        return state;
      }
      return this.endTurn(state);
    }

    state.pendingAction = null;
    this.addLog(
      state,
      'chance',
      isAllyRescue
        ? `😮 ${player.avatarEmoji} ${player.name} 保留了【无懈可击】，未代队友 ${victim.name} 抵消【${pending.actionTitle}】。`
        : `😮 ${player.avatarEmoji} ${player.name} 选择保留手牌，放行【${pending.actionTitle}】结算。`
    );

    if (pending.sourceKind === 'strategy_card' && pending.cardKind) {
      state.phase = 'WAIT_ROLL';
      return this.executeTargetedStrategyCard(state, attacker, pending.cardKind, victim);
    }

    if (pending.sourceKind === 'chance_target' && pending.chanceTargetKind) {
      this.executeChanceTargetEffect(
        state,
        attacker,
        victim,
        pending.chanceTargetKind,
        pending.chanceCardTitle ?? '奇遇狙击',
        pending.chanceAmount
      );
      return this.endTurn(state);
    }

    state.phase = 'WAIT_ROLL';
    return state;
  }

  /** 进入等待投骰阶段：若当前刚好站在分叉路口且尚未选定方向，则先进入 FORK_CHOICE 投骰选方向 */
  private enterWaitRollOrFork(state: GameState, player: PlayerState): GameState {
    const currNode = this.getStateNode(state, player.position);
    if (
      currNode.type === 'fork' &&
      currNode.forkBranches &&
      currNode.forkBranches.length > 0 &&
      player.pendingForkBranch?.forkNodeId !== currNode.id
    ) {
      player.pendingForkBranch = undefined;
      state.phase = 'FORK_CHOICE';
      state.pendingAction = {
        type: 'FORK_CHOICE',
        playerId: player.id,
        forkNodeId: currNode.id,
        remainingSteps: 0,
        branches: currNode.forkBranches,
        isPreMoveDirection: true,
      };
      return state;
    }
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    return state;
  }

  private handleRollDice(state: GameState, player: PlayerState): GameState {
    if (state.phase !== 'WAIT_ROLL') {
      throw new Error('当前阶段不可投骰子');
    }

    // 刚好站在分叉路口且尚未选定方向时，第一次扔骰子只投方向骰（不消耗步数及步数策略卡）
    const standingNode = this.getStateNode(state, player.position);
    if (
      standingNode.type === 'fork' &&
      standingNode.forkBranches &&
      standingNode.forkBranches.length > 0 &&
      player.pendingForkBranch?.forkNodeId !== standingNode.id
    ) {
      const forkDice = this.rollD6();
      const chosenBranch =
        standingNode.forkBranches.find((b) => b.diceValues.includes(forkDice)) ??
        standingNode.forkBranches[0];
      player.pendingForkBranch = {
        forkNodeId: standingNode.id,
        targetNodeId: chosenBranch.targetNodeId,
        label: chosenBranch.label,
        diceValue: forkDice,
      };
      this.addLog(
        state,
        'move',
        `🧭 ${player.avatarEmoji} ${player.name} 站在岔路口首次投骰出 ${forkDice} 点，先选定方向【${chosenBranch.label}】，接下来可投掷步数骰子！`
      );
      state.lastStep = {
        actionSeq: this.nextSeq(),
        dicePlayerId: player.id,
        forkDiceValue: forkDice,
        diceSubtitle: `选定方向：【${chosenBranch.label}】`,
        pathTaken: [standingNode.id],
      };
      state.phase = 'WAIT_ROLL';
      state.pendingAction = null;
      return state;
    }

    const mod = player.pendingRollModifier;
    player.pendingRollModifier = undefined;
    const hasScoutBoost = Boolean(player.scoutDiceBoost);
    const tinkerSlowCasterId = player.tinkerSlowByPlayerId;

    let diceDisplay = 1;
    let diceValues: number[] | undefined;
    let steps = 1;
    const notes: string[] = [];

    if (mod?.kind === 'double_dice') {
      const d1 = this.rollD6();
      const d2 = this.rollD6();
      diceValues = [d1, d2];
      steps = d1 + d2;
      diceDisplay = steps;
      notes.push(`🚀 双骰狂飙 ${d1}+${d2}=${steps}步`);
      this.addLog(state, 'move', `🚀 ${player.avatarEmoji} ${player.name} 发动双骰狂飙投出 ${d1} + ${d2} = ${steps} 点！`);
    } else if (mod?.kind === 'odd_dice' || mod?.kind === 'even_dice') {
      const pool = mod.kind === 'odd_dice' ? [1, 3, 5] : [2, 4, 6];
      const raw = pool[Math.floor(this.rng() * pool.length)];
      diceValues = [raw];
      diceDisplay = raw;
      steps = raw;
      const meta = STRATEGY_CARD_META[mod.kind];
      notes.push(`${meta.emoji} ${meta.name} ${raw}步`);
      this.addLog(
        state,
        'move',
        `${meta.emoji} ${player.avatarEmoji} ${player.name} 凭【${meta.name}】投出了 ${raw} 点`
      );
    } else if (hasScoutBoost && tinkerSlowCasterId) {
      player.scoutDiceBoost = false;
      player.tinkerSlowByPlayerId = undefined;
      const raw = this.rollD6();
      diceValues = [raw];
      diceDisplay = raw;
      steps = raw;
      notes.push(`🏃⚙️ 疾风与迟滞抵消 ${raw}步`);
      this.addLog(
        state,
        'move',
        `⚙️ ${player.avatarEmoji} ${player.name} 身上的【疾风神行】与【迟滞绊马】互相抵消，改投单骰出 ${raw} 点！`
      );
      this.grantTinkerBounty(state, tinkerSlowCasterId, player, '迟滞绊马抵消');
    } else if (tinkerSlowCasterId) {
      player.tinkerSlowByPlayerId = undefined;
      const d1 = this.rollD6();
      const d2 = this.rollD6();
      const worst = Math.min(d1, d2);
      diceValues = [d1, d2];
      diceDisplay = worst;
      steps = worst;
      notes.push(`⚙️ 迟滞绊马 ${d1}/${d2}取${worst}步`);
      this.addLog(
        state,
        'move',
        `⚙️ 迟滞绊马生效！${player.avatarEmoji} ${player.name} 投出 ${d1} 与 ${d2} 点，取较小值前进 ${steps} 步！`
      );
      this.recordPassiveTrigger(player, 'team_role', 'tinker', `迟滞绊马 ${d1}/${d2}取${worst}步`, 'toast');
      this.grantTinkerBounty(state, tinkerSlowCasterId, player, '迟滞绊马生效');
    } else if (hasScoutBoost) {
      player.scoutDiceBoost = false;
      const d1 = this.rollD6();
      const d2 = this.rollD6();
      const best = Math.max(d1, d2);
      diceValues = [d1, d2];
      diceDisplay = best;
      steps = best + 1;
      notes.push(`🏃 疾风神行 ${d1}/${d2}取${best}+1=${steps}步`);
      this.addLog(
        state,
        'move',
        `🏃 疾风神行生效！${player.avatarEmoji} ${player.name} 投出 ${d1} 与 ${d2} 点，择优 ${best} + 1 = 前进 ${steps} 步！`
      );
      this.recordPassiveTrigger(player, 'team_role', 'scout', `疾风神行 ${d1}/${d2}取${best}+1=${steps}步`, 'toast');
    } else {
      const raw = this.rollD6();
      diceValues = [raw];
      diceDisplay = raw;
      steps = raw;
      this.addLog(state, 'move', `${player.avatarEmoji} ${player.name} 投出了 ${raw} 点`);
    }

    const activeWeatherId = state.config.ecoWeather ? (state.ecoWeather?.currentId ?? null) : null;
    const ridingInfo = this.getPlayerRidingInfo(player);

    if (player.tempSlowCurse) {
      player.tempSlowCurse = false;
      if (hasWeatherWindImmunity(ridingInfo.tags, activeWeatherId)) {
        notes.push('🍃 风行免阻（免疫寒冰减速）');
        this.addLog(
          state,
          'move',
          `🍃 ${player.avatarEmoji} ${player.name} 骑行【${ridingInfo.def?.name ?? '坐骑'}】在狂风季风季免疫【寒冰拖步咒】减速！`
        );
      } else {
        const before = steps;
        steps = Math.min(steps, 2);
        notes.push(`🧊 寒冰减速！限走 ${steps} 步（原 ${before}）`);
        this.addLog(
          state,
          'move',
          `🧊 ${player.avatarEmoji} ${player.name} 受【寒冰拖步咒】影响，本回合仅能移动 ${steps} 步！`
        );
      }
    }

    if (activeWeatherId) {
      const wMove = calcWeatherMoveDelta(
        ridingInfo.tags,
        diceDisplay,
        activeWeatherId,
        mod?.kind === 'double_dice'
      );
      if (wMove.delta !== 0) {
        steps = Math.max(1, steps + wMove.delta);
        if (wMove.reason) notes.push(wMove.reason);
        this.addLog(
          state,
          'move',
          `${wMove.reason}：${player.avatarEmoji} ${player.name} 本次实际移动 ${steps} 步！`
        );
      }
    }

    const subtitle = notes.length > 0 ? notes.join(' · ') : undefined;

    if (!mod && player.astrologerStepAdjust) {
      player.astrologerStepAdjust = false;
      const options = this.buildAstrologerStepOptions(state, player, steps);
      state.phase = 'ASTROLOGER_STEP_CHOICE';
      state.pendingAction = {
        type: 'ASTROLOGER_STEP_CHOICE',
        playerId: player.id,
        baseSteps: steps,
        diceValue: diceDisplay,
        diceValues,
        diceSubtitle: subtitle,
        options,
      };
      state.lastStep = {
        actionSeq: this.nextSeq(),
        dicePlayerId: player.id,
        diceValue: diceDisplay,
        diceValues,
        diceSubtitle: [subtitle, '🔮 星轨微调待抉择'].filter(Boolean).join(' · '),
        pathTaken: [player.position],
      };
      this.addLog(
        state,
        'chance',
        `🔮 【星轨微调】触发！${player.avatarEmoji} ${player.name} 本次基础步数为 ${steps} 步，请在 ${options.map((o) => `${o.steps}步`).join(' / ')} 中选择最终落点！`
      );
      return state;
    }

    return this.startMoveFromWaitRoll(state, player, steps, diceDisplay, diceValues, subtitle);
  }

  private buildAstrologerStepOptions(
    state: GameState,
    player: PlayerState,
    baseSteps: number
  ): AstrologerStepOption[] {
    const deltas: Array<-1 | 0 | 1> = baseSteps > 1 ? [-1, 0, 1] : [0, 1];
    const currentNode = this.getStateNode(state, player.position);
    const chosenForkTarget =
      player.pendingForkBranch?.forkNodeId === currentNode.id
        ? player.pendingForkBranch.targetNodeId
        : undefined;

    return deltas.map((delta) => {
      const optSteps = Math.max(1, baseSteps + delta);
      let cursor = player.position;
      let nextForced = chosenForkTarget;
      let stoppedAtFork = false;
      for (let i = 0; i < optSteps; i++) {
        const node = this.getStateNode(state, cursor);
        if (nextForced) {
          cursor = nextForced;
          nextForced = undefined;
          continue;
        }
        if (node.type === 'fork' && node.forkBranches && node.forkBranches.length > 0) {
          stoppedAtFork = true;
          break;
        }
        const nextId = node.next[0];
        if (!nextId) break;
        cursor = nextId;
      }

      if (stoppedAtFork) {
        return {
          delta,
          steps: optSteps,
          previewNodeId: cursor,
          previewTileName: '途经岔路口',
          previewHint: '需先投方向骰',
          previewTone: 'neutral',
        };
      }

      const targetNode = this.getStateNode(state, cursor);
      let previewHint: string | undefined;
      let previewTone: 'good' | 'bad' | 'neutral' = 'neutral';

      if (targetNode.id === player.homeCornerId) {
        previewHint = '自家起点领补给';
        previewTone = 'good';
      } else if (targetNode.type === 'star' && targetNode.starColor) {
        const starNames: Record<string, string> = {
          red: '红星决斗',
          green: '绿星+200攻',
          blue: '蓝星掠夺',
          yellow: '黄星半价抢兽',
          black: '黑星换乘',
        };
        previewHint = starNames[targetNode.starColor] ?? '五色星格';
        previewTone = 'good';
      } else if (targetNode.type === 'chance') {
        previewHint = '奇遇抽奖格';
        previewTone = 'neutral';
      } else if (targetNode.type === 'goto_jail' || targetNode.type === 'kill_mount') {
        previewHint = targetNode.type === 'goto_jail' ? '入狱陷阱' : '坐骑阵亡危机';
        previewTone = 'bad';
      } else if (targetNode.type === 'tax') {
        const cashDelta = targetNode.cashDelta ?? 0;
        previewHint = cashDelta >= 0 ? `宝箱+${cashDelta}金` : `税款${cashDelta}金`;
        previewTone = cashDelta >= 0 ? 'good' : 'bad';
      } else if (targetNode.type === 'animal') {
        const tileState = state.board[targetNode.id];
        if (tileState?.fogHidden && state.config.fogExploration) {
          previewHint = '迷雾盲盒未翻开';
          previewTone = 'neutral';
        } else if (!tileState?.ownerId && tileState?.animalId) {
          const def = getAnimalDef(tileState.animalId);
          previewHint = `无主·可购 ${def.attack}金`;
          previewTone = 'good';
        } else if (tileState?.ownerId === player.id) {
          previewHint = '自家动物·安全';
          previewTone = 'good';
        } else if (tileState?.ownerId && tileState.animalId) {
          const owner = state.players.find((p) => p.id === tileState.ownerId);
          const isAlly = Boolean(owner && this.isTeammate(state, player, owner));
          if (isAlly) {
            previewHint = `队友${owner?.name ?? ''}·免租`;
            previewTone = 'good';
          } else {
            const def = getAnimalDef(tileState.animalId);
            previewHint = `敌方${owner?.name ?? ''}·防${def.defense}`;
            previewTone = 'bad';
          }
        }
      } else if (targetNode.type === 'slip' || targetNode.type === 'trap_fly') {
        previewHint = '特殊机关格';
        previewTone = 'bad';
      } else if (targetNode.type === 'boost') {
        previewHint = `加速+${targetNode.stepDelta ?? 0}步`;
        previewTone = 'good';
      } else if (targetNode.type === 'loop_exit') {
        previewHint = '脱离转盘出口';
        previewTone = 'good';
      }

      return {
        delta,
        steps: optSteps,
        previewNodeId: targetNode.id,
        previewTileName: targetNode.name,
        previewHint,
        previewTone,
      };
    });
  }

  private handleAstrologerStepDecision(
    state: GameState,
    player: PlayerState,
    delta: -1 | 0 | 1
  ): GameState {
    if (
      state.phase !== 'ASTROLOGER_STEP_CHOICE' ||
      state.pendingAction?.type !== 'ASTROLOGER_STEP_CHOICE'
    ) {
      throw new Error('当前不在星轨微调抉择阶段');
    }
    const pending = state.pendingAction;
    if (player.id !== pending.playerId) {
      throw new Error('当前不是你进行星轨微调抉择');
    }
    const chosen = pending.options.find((o) => o.delta === delta);
    if (!chosen) {
      throw new Error('无效的星轨微调步数选项');
    }

    state.pendingAction = null;
    const deltaLabel = delta === 0 ? '保持原步数' : delta > 0 ? '+1 步' : '-1 步';
    const adjustNote = `🔮 星轨微调(${deltaLabel}→${chosen.steps}步)`;
    const mergedSubtitle = [pending.diceSubtitle, adjustNote].filter(Boolean).join(' · ');

    this.addLog(
      state,
      'move',
      `🔮 ${player.avatarEmoji} ${player.name} 发动【星轨微调】选择 ${deltaLabel}，最终前进 ${chosen.steps} 步！`
    );
    this.recordPassiveTrigger(
      player,
      'team_role',
      'astrologer',
      `星轨微调 ${deltaLabel}→${chosen.steps}步`,
      'toast'
    );

    return this.startMoveFromWaitRoll(
      state,
      player,
      chosen.steps,
      undefined,
      undefined,
      mergedSubtitle
    );
  }

  private startMoveFromWaitRoll(
    state: GameState,
    player: PlayerState,
    steps: number,
    diceValue?: number,
    diceValues?: number[],
    diceSubtitle?: string
  ): GameState {
    const currentNode = this.getStateNode(state, player.position);
    const chosenForkTarget =
      player.pendingForkBranch?.forkNodeId === currentNode.id
        ? player.pendingForkBranch.targetNodeId
        : undefined;
    player.pendingForkBranch = undefined;

    if (
      !chosenForkTarget &&
      currentNode.type === 'fork' &&
      currentNode.forkBranches &&
      currentNode.forkBranches.length > 0
    ) {
      // 兜底：若直接触发移动时停在岔路口且未选方向，先投命运岔路骰
      state.phase = 'FORK_CHOICE';
      state.pendingAction = {
        type: 'FORK_CHOICE',
        playerId: player.id,
        forkNodeId: currentNode.id,
        remainingSteps: steps,
        branches: currentNode.forkBranches,
      };
      state.lastStep = {
        actionSeq: this.nextSeq(),
        dicePlayerId: player.id,
        diceValue,
        diceValues,
        diceSubtitle,
        pathTaken: [player.position],
      };
      return state;
    }

    return this.advanceSteps(
      state,
      player,
      steps,
      diceValue,
      [player.position],
      undefined,
      0,
      diceValues,
      diceSubtitle,
      chosenForkTarget
    );
  }

  private handleRollForkDice(state: GameState, player: PlayerState): GameState {
    if (state.phase !== 'FORK_CHOICE' || state.pendingAction?.type !== 'FORK_CHOICE') {
      throw new Error('当前不在岔路口抉择阶段');
    }

    const pending = state.pendingAction;
    const forkDice = this.rollD6();
    const chosenBranch =
      pending.branches.find((b) => b.diceValues.includes(forkDice)) ?? pending.branches[0];

    if (pending.isPreMoveDirection || pending.remainingSteps <= 0) {
      player.pendingForkBranch = {
        forkNodeId: pending.forkNodeId,
        targetNodeId: chosenBranch.targetNodeId,
        label: chosenBranch.label,
        diceValue: forkDice,
      };
      state.pendingAction = null;
      state.phase = 'WAIT_ROLL';
      state.lastStep = {
        actionSeq: this.nextSeq(),
        dicePlayerId: player.id,
        forkDiceValue: forkDice,
        diceSubtitle: `选定前进方向：【${chosenBranch.label}】`,
        pathTaken: [pending.forkNodeId],
      };
      this.addLog(
        state,
        'move',
        `🧭 ${player.avatarEmoji} ${player.name} 站在岔路口首次投骰出 ${forkDice} 点，选定前进方向【${chosenBranch.label}】，请继续投掷步数骰子！`
      );
      return state;
    }

    this.addLog(
      state,
      'move',
      `${player.avatarEmoji} ${player.name} 岔路命运骰投出 ${forkDice} 点，进入【${chosenBranch.label}】！`
    );

    // 进入所选分支的首格并消耗 1 步
    const firstNodeId = chosenBranch.targetNodeId;
    player.position = firstNodeId;
    const pathTaken = [pending.forkNodeId, firstNodeId];
    const remaining = pending.remainingSteps - 1;

    state.pendingAction = null;

    if (remaining <= 0) {
      state.lastStep = {
        actionSeq: this.nextSeq(),
        dicePlayerId: player.id,
        forkDiceValue: forkDice,
        pathTaken,
      };
      return this.resolveLandingTile(state, player);
    }

    return this.advanceSteps(state, player, remaining, undefined, pathTaken, forkDice);
  }

  private advanceSteps(
    state: GameState,
    player: PlayerState,
    steps: number,
    diceValue?: number,
    initialPath: string[] = [player.position],
    forkDiceValue?: number,
    trapDepth = 0,
    diceValues?: number[],
    diceSubtitle?: string,
    forcedFirstNextId?: string
  ): GameState {
    let remaining = steps;
    const pathTaken = [...initialPath];
    let enteredDevilLoopThisMove = false;
    let nextForced = forcedFirstNextId;

    while (remaining > 0) {
      const currNode = this.getStateNode(state, player.position);
      let nextNodeId: string | undefined;
      if (nextForced) {
        nextNodeId = nextForced;
        nextForced = undefined;
      } else {
        if (currNode.type === 'fork' && currNode.forkBranches && currNode.forkBranches.length > 0) {
          // 途中遇到岔路口，暂停并请求玩家投岔路骰子
          state.phase = 'FORK_CHOICE';
          state.pendingAction = {
            type: 'FORK_CHOICE',
            playerId: player.id,
            forkNodeId: currNode.id,
            remainingSteps: remaining,
            branches: currNode.forkBranches,
          };
          state.lastStep = {
            actionSeq: this.nextSeq(),
            dicePlayerId: player.id,
            diceValue,
            diceValues,
            diceSubtitle,
            forkDiceValue,
            pathTaken,
          };
          if (enteredDevilLoopThisMove) {
            this.pullFateBondPartnerToDevilLoop(state, player, '走入南境魔鬼转盘');
          }
          return state;
        }
        nextNodeId = currNode.next[0];
      }

      if (!nextNodeId) {
        throw new Error(`Node ${currNode.id} has no next node`);
      }

      const wasInLoop = player.position.startsWith('branch_c2_');
      player.position = nextNodeId;
      pathTaken.push(nextNodeId);
      remaining -= 1;
      if (nextNodeId.startsWith('branch_c2_')) {
        this.markEnteredDevilLoop(player);
        if (!wasInLoop && nextNodeId === 'branch_c2_1') {
          enteredDevilLoopThisMove = true;
        }
      }

      if (nextNodeId === player.homeCornerId) {
        const activeWeatherId = state.config.ecoWeather ? (state.ecoWeather?.currentId ?? null) : null;
        const harvestBonus = activeWeatherId
          ? calcWeatherPassStartBonus(
              player.animals.map((a) => getAnimalDef(a.animalId).tags),
              activeWeatherId
            )
          : 0;
        const ridingInfo = this.getPlayerRidingInfo(player);
        const monsoonStartBonus =
          !state.config.strategyCards && hasWeatherWindImmunity(ridingInfo.tags, activeWeatherId)
            ? MONSOON_DRAW_BONUS
            : 0;
        const extraTags: string[] = [];
        if (harvestBonus > 0) extraTags.push(`🌾丰收补贴+${harvestBonus}`);
        if (monsoonStartBonus > 0) extraTags.push(`🌊季风风行+${monsoonStartBonus}`);
        const talentStartBonus =
          player.lordTalent === 'fortune_traveler' ? FORTUNE_TRAVELER_START_BONUS : 0;
        const scoutStartBonus = player.teamRole === 'scout' ? SCOUT_START_BONUS : 0;
        const guardianStartPenalty = player.teamRole === 'guardian' ? GUARDIAN_START_PENALTY : 0;
        if (talentStartBonus > 0) {
          extraTags.push(`🧭顺风旅人+${talentStartBonus}`);
          this.recordPassiveTrigger(player, 'lord_talent', 'fortune_traveler', `起点额外 +${talentStartBonus}金`, 'toast');
        }
        if (scoutStartBonus > 0) {
          extraTags.push(`🏃疾风斥候+${scoutStartBonus}`);
          this.recordPassiveTrigger(player, 'team_role', 'scout', `起点额外 +${scoutStartBonus}金`, 'toast');
        }
        if (guardianStartPenalty > 0) {
          extraTags.push(`🛡️铁壁卫士-${guardianStartPenalty}`);
          this.recordPassiveTrigger(player, 'team_role', 'guardian', `重装守备 起点-${guardianStartPenalty}金`, 'toast');
        }
        const isBossStart = this.isBossHuntMode(state) && player.factionRole === 'boss';
        const basePassBonus = isBossStart
          ? Math.round(state.config.passStartBonus * BOSS_HUNT_PASS_START_MULTIPLIER)
          : state.config.passStartBonus;
        const baseLandBonus = isBossStart
          ? Math.round(state.config.landStartBonus * BOSS_HUNT_PASS_START_MULTIPLIER)
          : state.config.landStartBonus;
        if (isBossStart) {
          extraTags.push('👑魔王+50%');
        }
        const harvestTag = extraTags.length > 0 ? `（含${extraTags.join('·')}）` : '';
        const weatherBonus =
          harvestBonus +
          monsoonStartBonus +
          talentStartBonus +
          scoutStartBonus -
          guardianStartPenalty;
        if (remaining > 0) {
          const totalBonus = Math.max(0, basePassBonus + weatherBonus);
          this.changeCash(player, totalBonus, `经过自家起点补贴${harvestTag}`);
          this.addLog(
            state,
            'move',
            `${player.avatarEmoji} ${player.name} 经过自家起点，领取补贴 +${totalBonus} 金币${harvestTag}！`
          );
          this.addTeamBondEnergy(state, player.teamId, TEAM_BOND_GAIN_PASS_START, '经过起点共振', player);
        } else {
          const totalBonus = Math.max(0, baseLandBonus + weatherBonus);
          this.changeCash(player, totalBonus, `停靠自家起点大奖${harvestTag}`);
          this.addLog(
            state,
            'move',
            `${player.avatarEmoji} ${player.name} 刚好停在自家起点，获得大奖 +${totalBonus} 金币${harvestTag}！`
          );
          this.addTeamBondEnergy(state, player.teamId, TEAM_BOND_GAIN_LAND_START, '停靠起点共振', player);
        }
      }
    }

    state.lastStep = {
      actionSeq: this.nextSeq(),
      dicePlayerId: player.id,
      diceValue,
      diceValues,
      diceSubtitle,
      forkDiceValue,
      pathTaken,
    };
    if (enteredDevilLoopThisMove) {
      this.pullFateBondPartnerToDevilLoop(state, player, '走入南境魔鬼转盘');
    }

    return this.resolveLandingTile(state, player, trapDepth);
  }

  /**
   * 沿前置路径后退指定步数（用于踩到滑倒陷阱或后退抽奖卡）
   */
  private retreatSteps(
    state: GameState,
    player: PlayerState,
    steps: number,
    initialPath: string[] = [player.position],
    trapDepth = 0
  ): GameState {
    let remaining = steps;
    const pathTaken = [...initialPath];

    while (remaining > 0) {
      const currNode = this.getStateNode(state, player.position);
      const prevNodeId = currNode.prev[0];
      if (!prevNodeId) {
        break;
      }
      player.position = prevNodeId;
      pathTaken.push(prevNodeId);
      remaining -= 1;
    }

    state.lastStep = {
      actionSeq: this.nextSeq(),
      dicePlayerId: player.id,
      diceValue: state.lastStep?.dicePlayerId === player.id ? state.lastStep.diceValue : undefined,
      forkDiceValue: state.lastStep?.dicePlayerId === player.id ? state.lastStep.forkDiceValue : undefined,
      pathTaken,
    };

    return this.resolveLandingTile(state, player, trapDepth);
  }

  private resolveLandingTile(state: GameState, player: PlayerState, trapDepth = 0): GameState {
    const node = this.getStateNode(state, player.position);
    const tile = state.board[node.id];

    if (node.type === 'start' || node.type === 'fork') {
      // 刚好停在起点或岔路口上，结束本回合
      if (node.type === 'fork') {
        this.addLog(state, 'move', `${player.avatarEmoji} ${player.name} 停在岔路口，下回合投骰前将决定路线。`);
      }
      return this.endTurn(state);
    }

    // 路过监狱格时在移动循环中不会触发落地，平安无事；但刚好踩中停在监狱格则就地入狱坐牢
    if (node.type === 'jail' || node.type === 'goto_jail') {
      const reason = node.type === 'jail' ? `刚好踩中【${node.name}】` : `踩到【${node.name}】`;
      this.sendPlayerToJail(
        state,
        player,
        reason,
        false,
        node.type === 'jail' ? node.id : undefined
      );
      return this.endTurn(state);
    }

    if (node.type === 'boost' || node.type === 'slip') {
      const delta = node.stepDelta ?? (node.type === 'boost' ? 2 : -2);
      if (trapDepth >= 2) {
        this.addLog(state, 'move', `${player.avatarEmoji} ${player.name} 停在【${node.name}】，本轮位移机关已达上限。`);
        return this.endTurn(state);
      }
      if (delta > 0) {
        this.addLog(state, 'move', `🚀 ${player.avatarEmoji} ${player.name} 触发【${node.name}】，疾风加速前进 ${delta} 格！`);
        this.setActorFloatingNotice(state, player, `${node.name} +${delta}格！`, 'good', `${player.name} 触发${node.name} +${delta}格`);
        const currentPath = state.lastStep?.pathTaken ?? [player.position];
        return this.advanceSteps(
          state,
          player,
          delta,
          state.lastStep?.diceValue,
          currentPath,
          state.lastStep?.forkDiceValue,
          trapDepth + 1
        );
      }
      const activeWeatherId = state.config.ecoWeather ? (state.ecoWeather?.currentId ?? null) : null;
      const ridingInfo = this.getPlayerRidingInfo(player);
      if (hasWeatherSlipImmunity(ridingInfo.tags, activeWeatherId)) {
        const immuneTag = activeWeatherId === 'blizzard' ? '❄️ 暴雪破冰' : '🍃 季风风行';
        this.addLog(
          state,
          'move',
          `${immuneTag}！${player.avatarEmoji} ${player.name} 骑行【${ridingInfo.def?.name ?? '坐骑'}】平稳掠过【${node.name}】，免疫滑坡后退！`
        );
        this.setActorFloatingNotice(
          state,
          player,
          `${immuneTag}：免疫滑坡！`,
          'good',
          `${player.name} ${immuneTag}免疫${node.name}`
        );
        return this.endTurn(state);
      }
      const rawBackSteps = Math.abs(delta);
      const backSteps =
        player.lordTalent === 'jail_breaker' ? Math.max(0, rawBackSteps - 1) : rawBackSteps;
      const slipReduceNote =
        player.lordTalent === 'jail_breaker' && backSteps < rawBackSteps
          ? '（🗝️ 越狱惯犯少退 1 格）'
          : '';
      if (backSteps === 0) {
        this.recordPassiveTrigger(player, 'lord_talent', 'jail_breaker', '滑倒免退（少退1格）', 'toast');
        this.addLog(
          state,
          'move',
          `🗝️ ${player.avatarEmoji} ${player.name} 误入【${node.name}】，凭【越狱惯犯】少退 1 格成功稳住脚步免退！`
        );
        this.setActorFloatingNotice(
          state,
          player,
          `🗝️ 越狱惯犯免疫 1 格滑坡！`,
          'good',
          `${player.name} 凭越狱惯犯稳住脚步`
        );
        return this.endTurn(state);
      }
      if (player.lordTalent === 'jail_breaker' && backSteps < rawBackSteps) {
        this.recordPassiveTrigger(player, 'lord_talent', 'jail_breaker', '滑倒少退 1格', 'toast');
      }
      this.addLog(state, 'move', `🕳️ ${player.avatarEmoji} ${player.name} 误入【${node.name}】，滑倒后退 ${backSteps} 格${slipReduceNote}！`);
      this.setActorFloatingNotice(state, player, `${node.name} -${backSteps}格！`, 'bad', `${player.name} 触发${node.name} -${backSteps}格`);
      const currentPath = state.lastStep?.pathTaken ?? [player.position];
      return this.retreatSteps(state, player, backSteps, currentPath, trapDepth + 1);
    }

    if (node.type === 'cross_blank') {
      this.addLog(
        state,
        'move',
        `➕ ${player.avatarEmoji} ${player.name} 停在【${node.name}】（空白安全格无事发生，需恰好踩中十字出口才可脱离）！`
      );
      this.setActorFloatingNotice(state, player, '受困十字起点：需踩中出口！', 'neutral', `${player.name} 受困十字起点`);
      return this.endTurn(state);
    }

    if (node.type === 'loop_exit' && node.loopExitTargetId) {
      const isCrossExit = node.id.startsWith('cross_loop_');
      const loopLabel = isCrossExit ? '十字起点' : '魔鬼转盘';
      const targetNode = this.getStateNode(state, node.loopExitTargetId);
      player.position = node.loopExitTargetId;
      if (state.lastStep?.pathTaken) {
        const last = state.lastStep.pathTaken[state.lastStep.pathTaken.length - 1];
        if (last !== node.loopExitTargetId) {
          state.lastStep.pathTaken.push(node.loopExitTargetId);
        }
      }
      this.appendSpecialMove(state, {
        kind: 'trap_fly',
        playerId: player.id,
        fromNodeId: node.id,
        toNodeId: node.loopExitTargetId,
        label: `🚪 脱离${loopLabel}飞抵【${targetNode.name}】`,
      });
      this.addLog(
        state,
        'move',
        `🚪 ${player.avatarEmoji} ${player.name} 恰好踩中【${node.name}】，成功脱离${loopLabel}回到主线！`
      );
      this.setActorFloatingNotice(state, player, `精准踩中出口！走出${loopLabel}！`, 'gold', `${player.name} 走出${loopLabel}`);
      return this.endTurn(state);
    }

    if (node.type === 'trap_fly' && node.flyTargetNodeId) {
      if (trapDepth >= 2) {
        return this.endTurn(state);
      }
      const targetNode = this.getStateNode(state, node.flyTargetNodeId);
      player.position = node.flyTargetNodeId;
      if (state.lastStep?.pathTaken) {
        state.lastStep.pathTaken.push(node.flyTargetNodeId);
      }
      this.appendSpecialMove(state, {
        kind: 'trap_fly',
        playerId: player.id,
        fromNodeId: node.id,
        toNodeId: node.flyTargetNodeId,
        label: `🌀 凌空飞抵【${targetNode.name}】`,
      });
      this.addLog(
        state,
        'chance',
        `🌀 ${player.avatarEmoji} ${player.name} 踩中【${node.name}】，沿红色箭头凌空飞抵【${targetNode.name}】！`
      );
      return this.resolveLandingTile(state, player, trapDepth + 1);
    }

    if (node.type === 'kill_mount') {
      const deadInfo = this.killPlayerRidingAnimal(state, player);
      if (deadInfo) {
        const { def: deadDef, prevPower, returnedToWild } = deadInfo;
        this.addLog(
          state,
          'chance',
          `💀 ${player.avatarEmoji} ${player.name} 落入【${node.name}】，当前骑行动物【${deadDef.name}】不幸阵亡，领地恢复无主！`
        );
        this.setBroadcast(
          player,
          '💀 坐骑不幸阵亡！',
          `你踏入【${node.name}】，骑行动物【${deadDef.name}】阵亡（领地恢复无主）！`,
          'bad',
          {
            animalId: deadDef.id,
            killMountSummary: {
              animalId: deadDef.id,
              animalName: deadDef.name,
              prevPower,
              sourceLabel: node.name,
              returnedToWild,
            },
          }
        );
      } else {
        this.addLog(
          state,
          'move',
          `💀 ${player.avatarEmoji} ${player.name} 踏入【${node.name}】，因暂未骑行动物，平安逃过一劫！`
        );
        this.setActorFloatingNotice(state, player, '未骑行动物 · 逃过死劫', 'neutral', `${player.name} 未骑行逃过死劫`);
      }
      return this.endTurn(state);
    }

    if (node.type === 'tax') {
      const cashDelta = node.cashDelta ?? 0;
      const rawBond = this.getFateBondPartner(state, player);
      const bond =
        rawBond && !(this.isSharedWalletMode(state) && this.isTeammate(state, player, rawBond.partner))
          ? rawBond
          : null;
      if (bond && cashDelta !== 0) {
        if (cashDelta > 0) {
          const myGain = splitFateBondGain(cashDelta, bond.role);
          const partnerGain = cashDelta - myGain;
          if (myGain > 0) {
            this.changeCash(player, myGain, `拾获【${node.name}】（福祸相依平分）`);
          }
          if (partnerGain > 0) {
            this.changeCash(
              bond.partner,
              partnerGain,
              `🤝 福祸相依分享 ${player.name} 拾获的【${node.name}】`
            );
          }
          this.addLog(
            state,
            'chance',
            `🤝 ${player.avatarEmoji} ${player.name} 在【${node.name}】拾获 +${cashDelta} 金币，与契约搭档 ${bond.partner.name} 平分（各得 ${myGain} / ${partnerGain}）！`
          );
          return this.endTurn(state);
        }

        const owe = -cashDelta;
        const myOwe = splitFateBondPay(owe, bond.role);
        const partnerOwe = owe - myOwe;
        const debts: PendingDebt[] = [];
        if (myOwe > 0) {
          if (player.cash >= myOwe) {
            this.changeCash(player, -myOwe, `踩中【${node.name}】（福祸相依分摊）`);
          } else {
            debts.push({
              type: 'DEBT_SETTLE',
              playerId: player.id,
              amountOwed: myOwe,
              creditorId: null,
              reason: `踩中【${node.name}】福祸相依需分摊 ${myOwe} 金币`,
            });
          }
        }
        if (partnerOwe > 0) {
          if (bond.partner.cash >= partnerOwe) {
            this.changeCash(
              bond.partner,
              -partnerOwe,
              `🤝 福祸相依替 ${player.name} 分摊【${node.name}】`
            );
          } else {
            debts.push({
              type: 'DEBT_SETTLE',
              playerId: bond.partner.id,
              amountOwed: partnerOwe,
              creditorId: null,
              reason: `🤝 福祸相依替 ${player.name} 分摊【${node.name}】需扣除 ${partnerOwe} 金币`,
            });
          }
        }
        this.addLog(
          state,
          debts.length > 0 ? 'debt' : 'toll',
          `🤝 ${player.avatarEmoji} ${player.name} 踩中【${node.name}】损失 ${owe} 金币，与契约搭档 ${bond.partner.name} 一人一半（${myOwe} / ${partnerOwe}）${
            debts.length > 0 ? '，现金不足者需变卖抵债！' : '。'
          }`
        );
        return this.enqueueDebtsAndSettle(state, debts);
      }

      if (cashDelta >= 0) {
        this.changeCash(player, cashDelta, `拾获【${node.name}】`);
        this.addLog(state, 'chance', `💰 ${player.avatarEmoji} ${player.name} 在【${node.name}】拾获宝藏 +${cashDelta} 金币！`);
        return this.endTurn(state);
      }
      const rawOwe = -cashDelta;
      const owe =
        player.lordTalent === 'fortune_traveler'
          ? Math.max(1, Math.ceil(rawOwe * (1 - FORTUNE_TRAVELER_PENALTY_REDUCTION)))
          : rawOwe;
      const reducedNote =
        owe < rawOwe
          ? `（🧭 顺风旅人减免 ${Math.round(FORTUNE_TRAVELER_PENALTY_REDUCTION * 100)}%，实扣 ${owe}）`
          : '';
      if (owe < rawOwe) {
        this.recordPassiveTrigger(
          player,
          'lord_talent',
          'fortune_traveler',
          `陷阱减伤20% 省${rawOwe - owe}金`,
          'toast'
        );
      }
      if (player.cash >= owe) {
        this.changeCash(player, -owe, `踩中【${node.name}】`);
        this.addLog(state, 'toll', `💸 ${player.avatarEmoji} ${player.name} 踩中【${node.name}】，失去 ${owe} 金币${reducedNote}。`);
        return this.endTurn(state);
      }
      this.addLog(state, 'debt', `${player.avatarEmoji} ${player.name} 现金不足以承担【${node.name}】的 ${owe} 金币损失${reducedNote}，需变卖动物抵债！`);
      return this.enterDebtOrEmergencyAid(state, {
        type: 'DEBT_SETTLE',
        playerId: player.id,
        amountOwed: owe,
        creditorId: null,
        reason: `踩中【${node.name}】需扣除 ${owe} 金币`,
      });
    }

    if (node.type === 'animal' && tile.animalId) {
      const animal = getAnimalDef(tile.animalId);
      if (tile.ownerId === null) {
        let isFogDiscovery = false;
        if (state.config.fogExploration && tile.fogHidden) {
          tile.fogHidden = false;
          isFogDiscovery = true;
          this.addLog(
            state,
            'move',
            `🌫️ 盲盒揭晓！${player.avatarEmoji} ${player.name} 首位探明【${animal.name}】（原价 ${animal.attack}），首探立享 8 折！`
          );
          this.setActorFloatingNotice(
            state,
            player,
            `🌫️ 首探翻牌【${animal.name}】8折！`,
            'good',
            `${player.name} 翻开盲盒【${animal.name}】`
          );
        }
        const couponCount = player.halfPriceBuyCharges ?? 0;
        const hasHalfCoupon = couponCount > 0;
        const discountInfo = state.config.ecoWeather
          ? calcWeatherBuyDiscountPrice(animal.attack, animal.tags, state.ecoWeather?.currentId)
          : { finalPrice: animal.attack, discountSaved: 0, discountLabel: undefined };
        const priceCalc = calcDiscountedBuyPrice(animal.attack, {
          weatherPrice: discountInfo.finalPrice,
          weatherDiscountLabel: discountInfo.discountLabel,
          isFogDiscovery,
          lordTalent: player.lordTalent,
          teamRole: player.teamRole,
        });
        state.phase = 'BUY_PROMPT';
        state.pendingAction = {
          type: 'BUY_PROMPT',
          playerId: player.id,
          tileId: node.id,
          animalId: animal.id,
          price: priceCalc.finalPrice,
          ...(priceCalc.changed ? { originalPrice: priceCalc.originalPrice } : {}),
          ...(discountInfo.discountSaved > 0
            ? { weatherDiscountLabel: discountInfo.discountLabel }
            : {}),
          ...(priceCalc.discountLabels.length > 0
            ? { discountLabels: priceCalc.discountLabels }
            : {}),
          ...(isFogDiscovery ? { fogDiscovered: true } : {}),
          ...(priceCalc.markupLabel ? { priceMarkupLabel: priceCalc.markupLabel } : {}),
          halfPrice: hasHalfCoupon ? Math.floor(animal.attack * 0.5) : undefined,
          hasHalfCoupon: hasHalfCoupon || undefined,
          halfCouponCount: hasHalfCoupon ? couponCount : undefined,
        };
        return state;
      }

      if (tile.ownerId === player.id) {
        if (state.config.homeTileBonus === true) {
          this.changeCash(player, 100, `巡视自家领地【${animal.name}】补贴（攻+50）`);
          const owned = player.animals.find((a) => a.tileId === node.id);
          let mountedNotice = '';
          if (owned) {
            owned.bonusAttack += 50;
            if (!player.ridingAnimalId) {
              player.ridingAnimalId = owned.instanceId;
              mountedNotice = '（已自动骑乘）';
            }
          }
          this.addLog(
            state,
            'move',
            `🏠 ${player.avatarEmoji} ${player.name} 巡视自家领地【${animal.name}】，领取巡游补贴 +100 金币，且该动物攻击 +50${mountedNotice}！`
          );
          return this.endTurn(state);
        }
        this.addLog(state, 'move', `${player.avatarEmoji} ${player.name} 来到了自家领地【${animal.name}】，安心休憩。`);
        this.setActorFloatingNotice(state, player, `自家领地：${animal.name}`, 'neutral', `${player.name} 路过自家【${animal.name}】`);
        return this.endTurn(state);
      }

      // 他人动物：固定组队下若为同队队友，免缴过路费并友好休憩（领地大亨发放补给；若启用友军补给站则进入互动选项）
      const owner = this.getPlayer(state, tile.ownerId);
      if (this.isTeammate(state, player, owner)) {
        if (this.isTeamBondEnabled(state) && !owner.bankrupt && player.teamId) {
          const tb = this.getOrInitTeamBondState(state, player.teamId);
          if (!tb.allyTileGainByPlayer) tb.allyTileGainByPlayer = {};
          if (tb.allyTileGainByPlayer[player.id] !== state.round) {
            tb.allyTileGainByPlayer[player.id] = state.round;
            this.addTeamBondEnergy(
              state,
              player.teamId,
              TEAM_BOND_GAIN_ALLY_TILE,
              `互踩队友(${owner.name})领地`,
              player
            );
          }
        }
        if (owner.teamRole === 'tycoon' && !owner.bankrupt && owner.jailTurnsLeft === 0) {
          this.changeCash(
            player,
            TEAM_TYCOON_ALLY_SUPPLY,
            `💰 领地大亨队友（${owner.name}）领地补给`
          );
          this.addLog(
            state,
            'toll',
            `💰 领地大亨补给！${player.avatarEmoji} ${player.name} 踏入队友 ${owner.avatarEmoji} ${owner.name} 的领地，银行额外发放 +${TEAM_TYCOON_ALLY_SUPPLY} 金币！`
          );
          this.recordPassiveTrigger(
            owner,
            'team_role',
            'tycoon',
            `领地补给队友 +${TEAM_TYCOON_ALLY_SUPPLY}金`,
            'toast',
            player
          );
        }
        if (state.config.teamAllyStation && !owner.bankrupt && owner.jailTurnsLeft === 0) {
          const owned = owner.animals.find((a) => a.tileId === node.id);
          if (owned) {
            const canTransferMount =
              !player.ridingAnimalId &&
              owner.animals.length >= 2 &&
              owner.ridingAnimalId !== owned.instanceId;
            state.phase = 'TEAM_ALLY_STATION';
            state.pendingAction = {
              type: 'TEAM_ALLY_STATION',
              playerId: player.id,
              ownerId: owner.id,
              ownerName: owner.name,
              ownerEmoji: owner.avatarEmoji,
              ownerAvatarImage: owner.avatarImage,
              tileId: node.id,
              animalId: animal.id,
              animalInstanceId: owned.instanceId,
              animalPower: this.getAnimalPower(owned),
              trainCost: TEAM_ALLY_TRAIN_COST,
              trainAtkBonus: TEAM_ALLY_TRAIN_ATK_BONUS,
              canAffordTrain: player.cash >= TEAM_ALLY_TRAIN_COST,
              canTransferMount,
              supplyCashBonus: TEAM_ALLY_SUPPLY_CASH,
            };
            this.addLog(
              state,
              'toll',
              `🏕️ ${player.avatarEmoji} ${player.name} 踏入队友 ${owner.avatarEmoji} ${owner.name} 的【${animal.name}】友军补给站！`
            );
            return state;
          }
        }
        this.addLog(
          state,
          'toll',
          `🤝 ${player.avatarEmoji} ${player.name} 路过队友 ${owner.avatarEmoji} ${owner.name} 的【${animal.name}】，同队领地免缴过路费！`
        );
        this.setActorFloatingNotice(
          state,
          player,
          `队友领地 · 免缴过路费！`,
          'good',
          `${player.name} 探望队友 ${owner.name} 的【${animal.name}】（免路费）`
        );
        return this.endTurn(state);
      }

      // 若领地主人正在监狱服刑，视为暂离场上，免收一切过路费
      if (owner.jailTurnsLeft > 0) {
        this.addLog(
          state,
          'toll',
          `⛓️ ${player.avatarEmoji} ${player.name} 踏入 ${owner.name} 的【${animal.name}】，但对方正在监狱服刑，免缴过路费！`
        );
        this.setActorFloatingNotice(
          state,
          player,
          `主人狱中服刑 · 免缴过路费！`,
          'good',
          `${player.name} 踏入 ${owner.name} 的【${animal.name}】（对方在狱·免路费）`
        );
        return this.endTurn(state);
      }
      if (isTeamAegisActive(state, player.teamId)) {
        this.recordTeamAegisBlock(
          state,
          player.teamId!,
          `免缴 ${owner.name}（${animal.name}）过路费`,
          player
        );
        this.addLog(
          state,
          'toll',
          `🛡️ 【绝对防线】生效！${player.avatarEmoji} ${player.name} 踏入 ${owner.name} 的【${animal.name}】，全队防线护盾挡下全部过路费！`
        );
        this.setActorFloatingNotice(
          state,
          player,
          `🛡️ 绝对防线 · 免疫过路费！`,
          'good',
          `${player.name} 触发【绝对防线】免缴 ${owner.name} 过路费`
        );
        return this.endTurn(state);
      }
      const activeWeatherId = state.config.ecoWeather ? (state.ecoWeather?.currentId ?? null) : null;
      const ownerBiomeCount = state.config.ecosystemSynergy
        ? getOwnerEffectiveBiomeCounts(owner, state.players, state.config)[animal.biome]
        : 0;
      const weatherAdjust = activeWeatherId
        ? calcWeatherTollAdjust(animal.defense, animal.tags, activeWeatherId)
        : 0;
      const passiveToll = getOwnerPassiveTollConfig(owner);
      const {
        totalToll: rawToll,
        synergyExtra,
        tollBoostExtra,
        tempTollBoostExtra,
        passiveTollExtra,
        weatherExtra,
      } = calcEffectiveAnimalToll(
        animal.defense,
        ownerBiomeCount,
        state.config,
        owner.tempTollBoostRate ?? 0,
        weatherAdjust,
        passiveToll.rate,
        passiveToll.maxExtra
      );
      const passiveTollLabel =
        passiveTollExtra > 0
          ? owner.lordTalent === 'estate_broker'
            ? '💼 地产中介'
            : owner.teamRole === 'tycoon'
              ? '💰 领地大亨'
              : '✨ 被动收租'
          : undefined;
      const payerRidingInfo = this.getPlayerRidingInfo(player);
      const polarDiscount = activeWeatherId
        ? calcWeatherPayerTollDiscount(rawToll, payerRidingInfo.tags, activeWeatherId)
        : 0;
      const afterPolar = Math.max(0, rawToll - polarDiscount);
      const ghostDiscount =
        (player.ghostTollDiscountRate ?? 0) > 0 && afterPolar > 0
          ? Math.round(afterPolar * (player.ghostTollDiscountRate ?? 0))
          : 0;
      const afterGhost = Math.max(0, afterPolar - ghostDiscount);
      const guardianDiscount =
        player.teamRole === 'guardian' && afterGhost > 0
          ? Math.min(GUARDIAN_TOLL_DISCOUNT_MAX, Math.round(afterGhost * GUARDIAN_TOLL_DISCOUNT_RATE))
          : 0;
      const afterGuardian = Math.max(0, afterGhost - guardianDiscount);
      const sabotage = owner.tinkerTollSabotage;
      const tinkerDiscount =
        sabotage && afterGuardian > 0
          ? Math.min(sabotage.maxDiscount, Math.round(afterGuardian * sabotage.rate))
          : 0;
      const tinkerCasterId = tinkerDiscount > 0 ? sabotage?.casterId : undefined;
      const afterTinker = Math.max(0, afterGuardian - tinkerDiscount);
      let baseToll = afterTinker;
      if (
        this.isBossShieldEnabled(state) &&
        player.factionRole === 'boss' &&
        owner.factionRole === 'alliance' &&
        afterTinker > 0
      ) {
        const discounted = Math.round(afterTinker * (1 - BOSS_HUNT_TOLL_DISCOUNT_RATE));
        baseToll = Math.min(BOSS_HUNT_TOLL_CAP, Math.max(0, discounted));
      }
      const bossTollReduced = Math.max(0, afterTinker - baseToll);
      const rawBond = this.getFateBondPartner(state, player);
      const bond =
        rawBond && !(this.isSharedWalletMode(state) && this.isTeammate(state, player, rawBond.partner))
          ? rawBond
          : null;
      const fateBondHalf = Boolean(bond && bond.partner.id === owner.id && baseToll > 0);
      const toll = fateBondHalf && bond ? splitFateBondPay(baseToll, bond.role) : baseToll;
      const freeTollCount = player.freeTollCharges ?? 0;
      if (toll > 0 && freeTollCount > 0) {
        state.phase = 'TOLL_CHOICE';
        state.pendingAction = {
          type: 'TOLL_CHOICE',
          playerId: player.id,
          tileId: node.id,
          animalId: animal.id,
          ownerId: owner.id,
          ownerName: owner.name,
          ownerEmoji: owner.avatarEmoji,
          ownerAvatarImage: owner.avatarImage,
          toll,
          synergyExtra: synergyExtra > 0 ? synergyExtra : undefined,
          tollBoostExtra: tollBoostExtra > 0 ? tollBoostExtra : undefined,
          tempTollBoostExtra: tempTollBoostExtra > 0 ? tempTollBoostExtra : undefined,
          passiveTollExtra: passiveTollExtra > 0 ? passiveTollExtra : undefined,
          passiveTollLabel,
          weatherExtra: weatherExtra !== 0 ? weatherExtra : undefined,
          polarDiscount: polarDiscount > 0 ? polarDiscount : undefined,
          ghostDiscount: ghostDiscount > 0 ? ghostDiscount : undefined,
          guardianDiscount: guardianDiscount > 0 ? guardianDiscount : undefined,
          tinkerDiscount: tinkerDiscount > 0 ? tinkerDiscount : undefined,
          tinkerCasterId,
          fateBondHalf: fateBondHalf || undefined,
          freeTollCount,
          canAffordPay: player.cash >= toll,
        };
        return state;
      }
      if (ghostDiscount > 0) {
        player.ghostTollDiscountRate = 0;
      }
      return this.settleAnimalToll(
        state,
        player,
        owner,
        node,
        animal,
        toll,
        synergyExtra,
        tollBoostExtra,
        weatherExtra,
        polarDiscount,
        fateBondHalf,
        ghostDiscount,
        guardianDiscount,
        tempTollBoostExtra,
        passiveTollExtra,
        tinkerDiscount,
        tinkerCasterId,
        bossTollReduced
      );
    }

    if (node.type === 'star' && node.starColor) {
      return this.resolveStarTile(state, player, node.starColor);
    }

    if (node.type === 'chance') {
      state.phase = 'CHANCE_DRAW';
      state.pendingAction = {
        type: 'CHANCE_DRAW',
        playerId: player.id,
        tileId: node.id,
        tileName: node.name,
      };
      this.addLog(state, 'chance', `🎴 ${player.avatarEmoji} ${player.name} 来到了【${node.name}】，等待点击抽奖！`);
      return state;
    }

    return this.endTurn(state);
  }

  /** 构造过路费弹窗内展示的天赋/团队职业标签 */
  private buildTollPassiveTags(
    owner: PlayerState,
    payer: PlayerState,
    passiveTollExtra: number,
    guardianDiscount: number,
    tinkerDiscount = 0
  ): TollPassiveTag[] {
    const tags: TollPassiveTag[] = [];
    if (passiveTollExtra > 0) {
      if (owner.lordTalent === 'estate_broker') {
        const meta = LORD_TALENT_META.estate_broker;
        tags.push({
          emoji: meta.emoji,
          label: `${meta.name} +${passiveTollExtra}`,
          accentColor: meta.accentColor,
          tone: 'boost',
        });
      } else if (owner.teamRole === 'tycoon') {
        const meta = TEAM_ROLE_META.tycoon;
        tags.push({
          emoji: meta.emoji,
          label: `${meta.name} +${passiveTollExtra}`,
          accentColor: meta.accentColor,
          tone: 'boost',
        });
      }
    }
    if (guardianDiscount > 0 && payer.teamRole === 'guardian') {
      const meta = TEAM_ROLE_META.guardian;
      tags.push({
        emoji: meta.emoji,
        label: `铁壁减免 -${guardianDiscount}`,
        accentColor: meta.accentColor,
        tone: 'discount',
      });
    }
    if (tinkerDiscount > 0) {
      const meta = TEAM_ROLE_META.tinker;
      tags.push({
        emoji: meta.emoji,
        label: `拆台减免 -${tinkerDiscount}`,
        accentColor: meta.accentColor,
        tone: 'discount',
      });
    }
    return tags;
  }

  /** 记录过路费结算时触发的主人收租增幅与踩坑方减免 */
  private recordTollPassiveTriggers(
    owner: PlayerState,
    payer: PlayerState,
    passiveTollExtra: number,
    guardianDiscount: number,
    displayMode: 'toast' | 'inline_only'
  ): void {
    if (passiveTollExtra > 0) {
      if (owner.lordTalent === 'estate_broker') {
        this.recordPassiveTrigger(
          owner,
          'lord_talent',
          'estate_broker',
          `收租+10% 额外+${passiveTollExtra}金`,
          displayMode,
          payer
        );
      } else if (owner.teamRole === 'tycoon') {
        this.recordPassiveTrigger(
          owner,
          'team_role',
          'tycoon',
          `收租+10% 额外+${passiveTollExtra}金`,
          displayMode,
          payer
        );
      }
    }
    if (guardianDiscount > 0 && payer.teamRole === 'guardian') {
      this.recordPassiveTrigger(
        payer,
        'team_role',
        'guardian',
        `铁壁减免15% 省${guardianDiscount}金`,
        displayMode,
        owner
      );
    }
  }

  /** 统一结算踩中他人动物格的过路费（付现或进入抵债） */
  private settleAnimalToll(
    state: GameState,
    player: PlayerState,
    owner: PlayerState,
    node: MapNode,
    animal: AnimalDef,
    toll: number,
    synergyExtra = 0,
    tollBoostExtra = 0,
    weatherExtra = 0,
    polarDiscount = 0,
    fateBondSelfHalf = false,
    ghostDiscount = 0,
    guardianDiscount = 0,
    tempTollBoostExtra?: number,
    passiveTollExtra = 0,
    tinkerDiscount = 0,
    tinkerCasterId?: string,
    bossTollReduced = 0
  ): GameState {
    const actualTempBoost =
      tempTollBoostExtra !== undefined
        ? tempTollBoostExtra
        : Math.max(0, tollBoostExtra - passiveTollExtra);
    const passiveTags = this.buildTollPassiveTags(
      owner,
      player,
      passiveTollExtra,
      guardianDiscount,
      tinkerDiscount
    );
    const extraParts: string[] = [];
    if (synergyExtra > 0) extraParts.push(`${BIOME_SHORT_LABELS[animal.biome]}套装+${synergyExtra}`);
    if (actualTempBoost > 0) extraParts.push(`暴击印+${actualTempBoost}`);
    if (passiveTollExtra > 0) {
      if (owner.lordTalent === 'estate_broker') {
        extraParts.push(`💼地产中介+${passiveTollExtra}`);
      } else if (owner.teamRole === 'tycoon') {
        extraParts.push(`💰领地大亨+${passiveTollExtra}`);
      } else {
        extraParts.push(`收租增益+${passiveTollExtra}`);
      }
    }
    if (weatherExtra > 0) extraParts.push(`天气+${weatherExtra}`);
    else if (weatherExtra < 0) extraParts.push(`天气${weatherExtra}`);
    if (polarDiscount > 0) extraParts.push(`极地破冰-${polarDiscount}`);
    if (ghostDiscount > 0) extraParts.push(`👻幽灵护盾-${ghostDiscount}`);
    if (guardianDiscount > 0) extraParts.push(`🛡️铁壁减免-${guardianDiscount}`);
    if (tinkerDiscount > 0) extraParts.push(`⚙️拆台掩护-${tinkerDiscount}`);
    if (bossTollReduced > 0) extraParts.push(`👑魔王霸体减租-${bossTollReduced}`);
    if (fateBondSelfHalf) extraParts.push('🤝福祸相依减半');
    const synergyTag = extraParts.length > 0 ? `（含${extraParts.join('·')}）` : '';
    const activeWeatherId = state.config.ecoWeather ? (state.ecoWeather?.currentId ?? null) : null;
    const ownerHarvestSubsidy =
      toll > 0 && activeWeatherId ? calcWeatherTollOwnerSubsidy(animal.tags, activeWeatherId) : 0;
    if (synergyExtra > 0 && toll > 0) {
      this.accrueLedger(state, owner.id, 'ecoSetHits', 1);
    }

    // 若踩坑玩家处于【福祸相依契约】中且动物主人不是搭档本人，过路费由双方一人一半承担（联合金库下同队搭档不拆账）
    const rawBond = this.getFateBondPartner(state, player);
    const bond =
      rawBond && !(this.isSharedWalletMode(state) && this.isTeammate(state, player, rawBond.partner))
        ? rawBond
        : null;
    if (!fateBondSelfHalf && bond && bond.partner.id !== owner.id && toll > 0) {
      const myShare = splitFateBondPay(toll, bond.role);
      const partnerShare = toll - myShare;
      const debts: PendingDebt[] = [];
      let paidImmediate = 0;

      if (myShare > 0) {
        if (player.cash >= myShare) {
          this.changeCash(
            player,
            -myShare,
            `踩中 ${owner.name} 的【${animal.name}】过路费（福祸相依分摊）${synergyTag}`,
            { kind: 'tollPaidOut' }
          );
          paidImmediate += myShare;
        } else {
          debts.push({
            type: 'DEBT_SETTLE',
            playerId: player.id,
            amountOwed: myShare,
            creditorId: owner.id,
            reason: `踩到 ${owner.name} 的【${animal.name}】福祸相依需分摊 ${myShare} 金币${synergyTag}`,
            ledgerKind: 'toll',
          });
        }
      }

      if (partnerShare > 0) {
        if (bond.partner.cash >= partnerShare) {
          this.changeCash(
            bond.partner,
            -partnerShare,
            `🤝 福祸相依替 ${player.name} 分摊【${animal.name}】过路费`,
            { kind: 'tollPaidOut' }
          );
          paidImmediate += partnerShare;
        } else {
          debts.push({
            type: 'DEBT_SETTLE',
            playerId: bond.partner.id,
            amountOwed: partnerShare,
            creditorId: owner.id,
            reason: `🤝 福祸相依替 ${player.name} 分摊 ${owner.name} 的【${animal.name}】过路费 ${partnerShare} 金币`,
            ledgerKind: 'toll',
          });
        }
      }

      if (paidImmediate > 0) {
        this.changeCash(
          owner,
          paidImmediate,
          `收取 ${player.name} & ${bond.partner.name} 分摊过路费（${animal.name}）`,
          { kind: 'tollReceived' }
        );
      }

      if (ownerHarvestSubsidy > 0) {
        if (debts.length === 0) {
          this.changeCash(owner, ownerHarvestSubsidy, `🌾 丰收祭收租银行补贴（${animal.name}）`);
        } else {
          debts[0].ownerHarvestSubsidy = ownerHarvestSubsidy;
          debts[0].subsidyAnimalName = animal.name;
        }
      }

      if (debts.length === 0) {
        state.lastStep = {
          ...state.lastStep,
          tollEvent: {
            payerId: player.id,
            payerName: player.name,
            payerEmoji: player.avatarEmoji,
            payerAvatarImage: player.avatarImage,
            payerColor: player.color,
            ownerId: owner.id,
            ownerName: owner.name,
            ownerEmoji: owner.avatarEmoji,
            ownerAvatarImage: owner.avatarImage,
            ownerColor: owner.color,
            animalId: animal.id,
            animalName: animal.name,
            tileName: node.name,
            amount: toll,
            ...(passiveTags.length > 0 ? { passiveTags } : {}),
          },
        };
      }
      this.recordTollPassiveTriggers(
        owner,
        player,
        passiveTollExtra,
        guardianDiscount,
        debts.length === 0 ? 'inline_only' : 'toast'
      );

      const subsidyNote = ownerHarvestSubsidy > 0 && debts.length === 0 ? `（银行另补主人🌾+${ownerHarvestSubsidy}）` : '';
      this.addLog(
        state,
        debts.length > 0 ? 'debt' : 'toll',
        `🤝 ${player.avatarEmoji} ${player.name} 踏入 ${owner.name} 的【${animal.name}】（过路费 ${toll}），与契约搭档 ${bond.partner.name} 一人一半（${myShare} / ${partnerShare}）${synergyTag}${subsidyNote}${
          debts.length > 0 ? '，现金不足者进入抵债！' : '。'
        }`
      );
      if (player.cash >= 0 && myShare > 0 && debts.every((d) => d.playerId !== player.id)) {
        this.triggerGuardianAllyInsuranceIfApplicable(state, player, owner, myShare);
      }
      if (tinkerDiscount > 0 && tinkerCasterId) {
        this.grantTinkerSabotageBountyIfAlly(state, tinkerCasterId, player);
      }
      this.grantTeamBondForTollVictim(state, player, owner, toll);
      return this.enqueueDebtsAndSettle(state, debts);
    }

    if (player.cash >= toll) {
      this.changeCash(player, -toll, `踩中 ${owner.name} 的【${animal.name}】过路费${synergyTag}`, {
        kind: 'tollPaidOut',
      });
      this.changeCash(
        owner,
        toll,
        `收取 ${player.name} 过路费（${animal.name}${synergyExtra > 0 ? '·生态加成' : ''}）`,
        { kind: 'tollReceived' }
      );
      if (ownerHarvestSubsidy > 0) {
        this.changeCash(owner, ownerHarvestSubsidy, `🌾 丰收祭收租银行补贴（${animal.name}）`);
      }
      if (toll >= BOUNTY_TOLL_THRESHOLD && !this.isTeammate(state, player, owner)) {
        this.claimBountyIfApplicable(state, player, [owner], `收取高额过路费 ${toll} 金币`);
      }
      if (toll > 0) {
        state.lastStep = {
          ...state.lastStep,
          tollEvent: {
            payerId: player.id,
            payerName: player.name,
            payerEmoji: player.avatarEmoji,
            payerAvatarImage: player.avatarImage,
            payerColor: player.color,
            ownerId: owner.id,
            ownerName: owner.name,
            ownerEmoji: owner.avatarEmoji,
            ownerAvatarImage: owner.avatarImage,
            ownerColor: owner.color,
            animalId: animal.id,
            animalName: animal.name,
            tileName: node.name,
            amount: toll,
            ...(passiveTags.length > 0 ? { passiveTags } : {}),
          },
        };
      }
      this.recordTollPassiveTriggers(
        owner,
        player,
        passiveTollExtra,
        guardianDiscount,
        toll > 0 ? 'inline_only' : 'toast'
      );
      const subsidyNote = ownerHarvestSubsidy > 0 ? `（银行另补主人🌾+${ownerHarvestSubsidy}）` : '';
      this.addLog(
        state,
        'toll',
        `${player.avatarEmoji} ${player.name} 踏入 ${owner.name} 的【${animal.name}】，支付防守费 ${toll} 金币${synergyTag}${subsidyNote}。`
      );
      this.triggerGuardianAllyInsuranceIfApplicable(state, player, owner, toll);
      if (tinkerDiscount > 0 && tinkerCasterId) {
        this.grantTinkerSabotageBountyIfAlly(state, tinkerCasterId, player);
      }
      this.grantTeamBondForTollVictim(state, player, owner, toll);
      if (toll === 0) {
        this.setActorFloatingNotice(state, player, `${animal.name} 过路费 0 金币`, 'neutral', `${player.name} 过路费 0 金币`);
      }
      return this.endTurn(state);
    }

    this.recordTollPassiveTriggers(owner, player, passiveTollExtra, guardianDiscount, 'toast');
    if (tinkerDiscount > 0 && tinkerCasterId) {
      this.grantTinkerSabotageBountyIfAlly(state, tinkerCasterId, player);
    }
    this.grantTeamBondForTollVictim(state, player, owner, toll);
    this.addLog(
      state,
      'debt',
      `${player.avatarEmoji} ${player.name} 现金不足以支付 ${toll} 金币过路费${synergyTag}，需变卖动物抵债！`
    );
    return this.enterDebtOrEmergencyAid(state, {
      type: 'DEBT_SETTLE',
      playerId: player.id,
      amountOwed: toll,
      creditorId: owner.id,
      reason: `踩到 ${owner.name} 的【${animal.name}】需支付防守过路费 ${toll} 金币${synergyTag}`,
      ledgerKind: 'toll',
      ...(ownerHarvestSubsidy > 0
        ? { ownerHarvestSubsidy, subsidyAnimalName: animal.name }
        : {}),
    });
  }

  private handleTollDecision(
    state: GameState,
    player: PlayerState,
    useFreeToll: boolean
  ): GameState {
    if (state.phase !== 'TOLL_CHOICE' || state.pendingAction?.type !== 'TOLL_CHOICE') {
      throw new Error('当前不在免路费使用决策阶段');
    }

    const pending = state.pendingAction;
    const owner = this.getPlayer(state, pending.ownerId);
    const node = this.getStateNode(state, pending.tileId);
    const animal = getAnimalDef(pending.animalId);
    state.pendingAction = null;

    if (useFreeToll) {
      if ((player.freeTollCharges ?? 0) <= 0) {
        throw new Error('你当前没有可用的免路费护身符');
      }
      player.freeTollCharges = (player.freeTollCharges ?? 1) - 1;
      this.addLog(
        state,
        'chance',
        `🛡️ ${player.avatarEmoji} ${player.name} 使用【免路费护身符】，踩中 ${owner.name} 的【${animal.name}】免缴 ${pending.toll} 金币过路费！`
      );
      this.setBroadcast(
        player,
        '🛡️ 免路费护身符生效！',
        `你主动抵消了应付给 ${owner.name} 的 ${pending.toll} 金币过路费！`,
        'good',
        { animalId: animal.id }
      );
      return this.endTurn(state);
    }

    // 保留护身符，自掏腰包支付本次过路费（此时才正式消耗幽灵护盾）
    if (pending.ghostDiscount && pending.ghostDiscount > 0) {
      player.ghostTollDiscountRate = 0;
    }
    return this.settleAnimalToll(
      state,
      player,
      owner,
      node,
      animal,
      pending.toll,
      pending.synergyExtra ?? 0,
      pending.tollBoostExtra ?? 0,
      pending.weatherExtra ?? 0,
      pending.polarDiscount ?? 0,
      Boolean(pending.fateBondHalf),
      pending.ghostDiscount ?? 0,
      pending.guardianDiscount ?? 0,
      pending.tempTollBoostExtra,
      pending.passiveTollExtra ?? 0,
      pending.tinkerDiscount ?? 0,
      pending.tinkerCasterId
    );
  }

  private handleBuyDecision(
    state: GameState,
    player: PlayerState,
    buy: boolean,
    useHalfCoupon = false
  ): GameState {
    if (state.phase !== 'BUY_PROMPT' || state.pendingAction?.type !== 'BUY_PROMPT') {
      throw new Error('当前不在购买动物阶段');
    }

    const pending = state.pendingAction;
    const animal = getAnimalDef(pending.animalId);
    state.pendingAction = null;

    if (!buy) {
      if (state.config.animalAuction) {
        return this.maybeStartAnimalAuction(state, player, pending.tileId, pending.animalId);
      }
      this.addLog(state, 'buy', `${player.avatarEmoji} ${player.name} 放弃购买【${animal.name}】。`);
      this.setActorFloatingNotice(state, player, `放弃购买 ${animal.name}`, 'neutral', `${player.name} 放弃购买【${animal.name}】`);
      return this.endTurn(state);
    }

    const willUseCoupon = Boolean(useHalfCoupon);
    if (willUseCoupon && (player.halfPriceBuyCharges ?? 0) <= 0) {
      throw new Error('你当前没有可用的半价驯兽券');
    }

    const actualPrice = willUseCoupon
      ? (pending.halfPrice ?? Math.floor((pending.originalPrice ?? pending.price) * 0.5))
      : pending.price;

    if (player.cash < actualPrice) {
      throw new Error('金币不足，无法购买该动物');
    }

    const hasCombinedDiscount = Boolean(!willUseCoupon && pending.originalPrice && pending.price < pending.originalPrice);
    const hasMarkupOnly = Boolean(!willUseCoupon && pending.originalPrice && pending.price > pending.originalPrice);
    const labelSummary = pending.discountLabels?.length
      ? pending.discountLabels.join('·')
      : pending.weatherDiscountLabel;
    const reasonTag = willUseCoupon
      ? '(半价券)'
      : hasCombinedDiscount && labelSummary
        ? `(${labelSummary})`
        : hasMarkupOnly && pending.priceMarkupLabel
          ? `(${pending.priceMarkupLabel})`
          : '';
    this.changeCash(player, -actualPrice, `收服【${animal.name}】${reasonTag}`, {
      kind: 'animalSpend',
    });
    if (willUseCoupon && (player.halfPriceBuyCharges ?? 0) > 0) {
      player.halfPriceBuyCharges = (player.halfPriceBuyCharges ?? 1) - 1;
    }
    this.grantAnimalToPlayer(state, pending.tileId, player.id);
    this.grantTeamBondForAnimalAcquire(state, player, animal.id, '收服');

    const buyDesc = willUseCoupon
      ? '（使用半价券五折！）'
      : hasCombinedDiscount && labelSummary
        ? `（${labelSummary}，原价 ${pending.originalPrice}！）`
        : hasMarkupOnly && pending.priceMarkupLabel
          ? `（${pending.priceMarkupLabel}，原价 ${pending.originalPrice}）`
          : '';
    this.addLog(
      state,
      'buy',
      `${player.avatarEmoji} ${player.name} 花费 ${actualPrice} 金币${buyDesc}购得【${animal.name}】${
        player.animals.length === 1 ? '（默认设为骑行动物！）' : ''
      }`
    );
    // 付费购买时已有 changeCash 扣款卡片完整展示玩家名、金额与“收服【动物】”，仅在 0 元免单时补充飘字
    if (actualPrice === 0) {
      this.setActorFloatingNotice(state, player, `免费购得 ${animal.name}`, 'good', `${player.name} 免费购得 ${animal.name}`);
    }

    if (!willUseCoupon && pending.originalPrice) {
      const onlySingleLabel = (pending.discountLabels?.length ?? 0) === 1;
      if (player.lordTalent === 'eco_tycoon' && actualPrice < pending.originalPrice) {
        const saved = pending.originalPrice - actualPrice;
        this.recordPassiveTrigger(
          player,
          'lord_talent',
          'eco_tycoon',
          onlySingleLabel ? `购兽9折 省${saved}金` : `购兽9折 折后${actualPrice}金`,
          'toast'
        );
      } else if (player.teamRole === 'tycoon' && actualPrice < pending.originalPrice) {
        const saved = pending.originalPrice - actualPrice;
        this.recordPassiveTrigger(
          player,
          'team_role',
          'tycoon',
          onlySingleLabel ? `购兽9折 省${saved}金` : `购兽9折 折后${actualPrice}金`,
          'toast'
        );
      }
      if (player.teamRole === 'vanguard') {
        const markup = hasMarkupOnly
          ? actualPrice - pending.originalPrice
          : Math.max(0, actualPrice - Math.round(actualPrice / VANGUARD_BUY_MARKUP));
        if (markup > 0) {
          this.recordPassiveTrigger(
            player,
            'team_role',
            'vanguard',
            `购兽溢价 +${markup}金`,
            'toast'
          );
        }
      }
    }

    if (this.checkWinAndFinish(state)) {
      return state;
    }
    return this.endTurn(state);
  }

  private resolveStarTile(
    state: GameState,
    player: PlayerState,
    color: string,
    fromChanceCard = false
  ): GameState {
    if (
      !fromChanceCard &&
      this.isFixedTeamMode(state) &&
      state.config.teamRoles &&
      player.teamRole === 'astrologer'
    ) {
      const ally = this.getTeammate(state, player, true);
      if (ally) {
        this.changeCash(ally, ASTROLOGER_STAR_ALLY_CASH, '🔮 占星祭司【星辉微光】队友补贴');
        this.addLog(
          state,
          'star',
          `🔮 占星祭司【星辉微光】！${player.avatarEmoji} ${player.name} 踩中五色星格，同队队友 ${ally.avatarEmoji} ${ally.name} 获得 +${ASTROLOGER_STAR_ALLY_CASH} 金币！`
        );
        this.recordPassiveTrigger(
          player,
          'team_role',
          'astrologer',
          `星辉微光 队友+${ASTROLOGER_STAR_ALLY_CASH}金`,
          'toast',
          ally
        );
      }
    }

    switch (color) {
      case 'green': {
        if (!player.ridingAnimalId) {
          this.addLog(
            state,
            'star',
            `${player.avatarEmoji} ${player.name} ${fromChanceCard ? '触发绿星卡' : '踩到绿星'}，但当前未骑行任何动物，强化无效。`
          );
          this.setBroadcast(
            player,
            '🟢 绿星祝福 · 未骑行无效',
            fromChanceCard
              ? '你触发了绿星卡，但当前未骑行任何动物，无法进行 +200 攻击力强化。'
              : '你踏入绿星，但当前未骑行任何动物，本次强化无效。',
            'neutral'
          );
          return this.endTurn(state);
        }
        const riding = player.animals.find((a) => a.instanceId === player.ridingAnimalId);
        if (!riding) {
          player.ridingAnimalId = null;
          this.addLog(
            state,
            'star',
            `${player.avatarEmoji} ${player.name} ${fromChanceCard ? '触发绿星卡' : '踩到绿星'}，但当前未骑行有效动物，强化无效。`
          );
          this.setBroadcast(
            player,
            '🟢 绿星祝福 · 未骑行无效',
            '你当前未骑行任何动物，本次绿星强化无效。',
            'neutral'
          );
          return this.endTurn(state);
        }
        const def = getAnimalDef(riding.animalId);
        const prevPower = this.getAnimalPower(riding);
        riding.bonusAttack += 200;
        const newPower = this.getAnimalPower(riding);
        this.addLog(
          state,
          'star',
          `${player.avatarEmoji} ${player.name} 触发绿星祝福！骑行的【${def.name}】攻击力 +200（当前 ${newPower}）！`
        );
        this.setBroadcast(
          player,
          '🟢 绿星力量强化！',
          `你骑行的【${def.name}】攻击力永久 +200（当前 ${newPower}）`,
          'good',
          {
            animalId: riding.animalId,
            powerUpSummary: {
              animalId: riding.animalId,
              animalName: def.name,
              delta: 200,
              prevPower,
              newPower,
              sourceLabel: '绿星祝福',
            },
          }
        );
        this.grantTamerAllyBonus(state, player, '绿星强化');
        this.addTeamBondEnergy(
          state,
          player.teamId,
          TEAM_BOND_GAIN_STAR_GREEN,
          `绿星强化【${def.name}】`,
          player
        );
        return this.endTurn(state);
      }

      case 'black': {
        if (this.isBossShieldEnabled(state) && player.factionRole === 'boss') {
          const bossCore =
            player.animals.find((a) => a.isBossCore) ??
            player.animals.find((a) => a.instanceId === player.ridingAnimalId);
          if (bossCore) {
            const def = getAnimalDef(bossCore.animalId);
            const prevPower = this.getAnimalPower(bossCore);
            const shieldRestored = !player.bossTenacity;
            const atkDelta = shieldRestored ? 50 : 100;
            bossCore.bonusAttack += atkDelta;
            if (shieldRestored) {
              player.bossTenacity = true;
              player.bossTenacityNextRound = undefined;
            }
            const newPower = this.getAnimalPower(bossCore);
            this.addLog(
              state,
              'star',
              `⚫👑 魔王黑星觉醒！${player.avatarEmoji} ${player.name} 锁定本命兽王【${def.name}】不换乘，改为攻击力永久 +${atkDelta}（${newPower}）${
                shieldRestored ? '并瞬间重充能【霸体韧性护盾】' : ''
              }！`
            );
            this.setBroadcast(
              player,
              '⚫👑 魔王黑星觉醒！',
              `本命兽王【${def.name}】攻击力永久 +${atkDelta}（${newPower}）${
                shieldRestored ? '，且【霸体韧性护盾】立即就绪' : ''
              }！`,
              'good',
              {
                animalId: bossCore.animalId,
                powerUpSummary: {
                  animalId: bossCore.animalId,
                  animalName: def.name,
                  delta: atkDelta,
                  prevPower,
                  newPower,
                  sourceLabel: shieldRestored ? '魔王黑星 · 韧性重充' : '魔王黑星 · 兽王觉醒',
                },
              }
            );
            return this.endTurn(state);
          }
        }
        if (player.animals.length === 0) {
          this.addLog(
            state,
            'star',
            `${player.avatarEmoji} ${player.name} ${fromChanceCard ? '触发黑星卡' : '踩到黑星'}，但名下暂无动物可骑行。`
          );
          this.setBroadcast(
            player,
            '⚫ 黑星换乘 · 暂无坐骑',
            fromChanceCard
              ? '你触发了黑星换乘卡，但名下暂无动物可骑行，本次跳过换乘。'
              : '你踏入黑星，但名下暂无动物可骑行，本次跳过换乘。',
            'neutral'
          );
          return this.endTurn(state);
        }
        state.phase = 'STAR_BLACK_SELECT';
        state.pendingAction = {
          type: 'STAR_BLACK_SELECT',
          playerId: player.id,
          animals: [...player.animals],
          currentRidingId: player.ridingAnimalId,
        };
        return state;
      }

      case 'red': {
        if (!player.ridingAnimalId) {
          this.addLog(
            state,
            'star',
            `${player.avatarEmoji} ${player.name} ${fromChanceCard ? '触发红星卡' : '踩到红星'}，但当前未骑行动物，不满足战斗条件，无法发起决斗！`
          );
          this.setBroadcast(
            player,
            '🔴 红星决斗 · 未骑行无法战斗',
            fromChanceCard
              ? '你触发了红星卡，但当前未骑行任何动物，不满足战斗条件，跳过决斗。'
              : '你踏入红星，但当前未骑行任何动物，不满足战斗条件，跳过决斗。',
            'neutral'
          );
          return this.endTurn(state);
        }
        const myRiding = player.animals.find((a) => a.instanceId === player.ridingAnimalId);
        if (!myRiding) {
          player.ridingAnimalId = null;
          this.addLog(
            state,
            'star',
            `${player.avatarEmoji} ${player.name} ${fromChanceCard ? '触发红星卡' : '踩到红星'}，但当前未骑行有效动物，无法发起决斗！`
          );
          this.setBroadcast(
            player,
            '🔴 红星决斗 · 未骑行无法战斗',
            '你当前未骑行任何动物，不满足战斗条件，跳过决斗。',
            'neutral'
          );
          return this.endTurn(state);
        }

        const weatherId = state.config.ecoWeather ? state.ecoWeather?.currentId : null;
        if (this.isBossHuntMode(state)) {
          if (player.factionRole === 'alliance') {
            const boss = this.getBossPlayer(state);
            if (!boss || !this.isActiveOnBoard(boss) || !boss.ridingAnimalId) {
              this.addLog(
                state,
                'star',
                `${player.avatarEmoji} ${player.name} ${fromChanceCard ? '触发红星卡' : '踩到红星'}，但大魔王当前不在可战状态，跳过战斗。`
              );
              this.setBroadcast(
                player,
                '🔴 红星决斗 · 魔王暂不可战',
                '大魔王当前不在场或未骑行坐骑，跳过本场讨伐决斗。',
                'neutral'
              );
              return this.endTurn(state);
            }
            this.addLog(
              state,
              'battle',
              `🔴⚔️ ${player.avatarEmoji} ${player.name} 触发红星擂台，自动集结最强盟友共同讨伐大魔王 ${boss.name}！`
            );
            return this.startBossHuntAllianceAttack(state, player, boss, false);
          }
          // 魔王主动踩红星：列举所有活跃且持有坐骑的勇者进行 1v1 猎杀
          const bossTargets = state.players
            .filter(
              (p) =>
                p.factionRole === 'alliance' &&
                this.isActiveOnBoard(p) &&
                p.ridingAnimalId !== null
            )
            .map((p) => {
              const pRiding = p.animals.find((a) => a.instanceId === p.ridingAnimalId)!;
              return {
                playerId: p.id,
                playerName: p.name,
                ridingAnimal: pRiding,
                attack: this.getEffectiveAnimalPower(pRiding, p, weatherId, 'defender', state.config),
              };
            });
          if (bossTargets.length === 0) {
            this.addLog(
              state,
              'star',
              `👑 ${player.avatarEmoji} ${player.name} 踩到红星，但所有勇者均暂无可战坐骑，跳过猎杀。`
            );
            this.setBroadcast(
              player,
              '🔴 魔王红星 · 暂无猎杀目标',
              '所有在场勇者当前均未骑行坐骑，本次跳过猎杀。',
              'neutral'
            );
            return this.endTurn(state);
          }
          if (bossTargets.length === 1) {
            const sole = this.getPlayer(state, bossTargets[0].playerId);
            const soleAnimal = bossTargets[0].ridingAnimal;
            this.addLog(
              state,
              'battle',
              `🔴👑 大魔王 ${player.name} 踩中红星，直接向唯一在场持坐骑勇者 ${sole.name} 发起 1v1 猎杀！`
            );
            return this.initiateRedDuelBetween(state, player, myRiding, sole, soleAnimal, false);
          }
          state.phase = 'STAR_RED_SELECT';
          state.pendingAction = {
            type: 'STAR_RED_SELECT',
            playerId: player.id,
            myRidingAnimal: myRiding,
            myAttack: this.getEffectiveAnimalPower(myRiding, player, weatherId, 'attacker', state.config),
            candidates: bossTargets,
          };
          return state;
        }
        if (this.isFixedTeamMode(state)) {
          const { myTeamPreview, teamCandidates } = this.buildTeamCandidatesForStarRed(
            state,
            player,
            weatherId
          );
          if (teamCandidates.length === 0) {
            this.addLog(
              state,
              'star',
              `${player.avatarEmoji} ${player.name} ${fromChanceCard ? '触发红星卡' : '踩到红星'}，但所有敌方队伍均暂无可出战的骑行动物，跳过战斗。`
            );
            this.setBroadcast(
              player,
              '🔴 红星决斗 · 暂无可战敌队',
              fromChanceCard
                ? '你触发了红星卡，但所有敌方队伍均暂无骑行动物，不满足战斗条件，跳过决斗。'
                : '你踏入红星，但所有敌方队伍均暂无骑行动物，跳过决斗。',
              'neutral'
            );
            return this.endTurn(state);
          }

          // 固定组队模式下，若只有 1 支可挑战的敌队（如标准 2v2 对局），直接开战无需多余弹窗选人
          if (teamCandidates.length === 1) {
            const soleEnemy = teamCandidates[0];
            this.addLog(
              state,
              'battle',
              `🔴 ${player.avatarEmoji} ${player.name} 踩到红星，直接迎战唯一敌方阵营【${soleEnemy.teamEmoji} ${soleEnemy.teamName}】！`
            );
            return this.startFixedTeamRedDuel(state, player, soleEnemy.teamId, false);
          }

          // 超过 2 支队伍时，只让发起方选择要迎战的敌方队伍
          state.phase = 'STAR_RED_SELECT';
          state.pendingAction = {
            type: 'STAR_RED_SELECT',
            playerId: player.id,
            myRidingAnimal: myRiding,
            myAttack: this.getEffectiveAnimalPower(myRiding, player, weatherId, 'attacker', state.config),
            isFixedTeamMode: true,
            myTeamPreview,
            teamCandidates,
            candidates: teamCandidates.map((tc) => ({
              playerId: tc.fighters[0].playerId,
              playerName: `${tc.teamEmoji} ${tc.teamName} (${tc.fighters.map((f) => f.playerName).join(' & ')})`,
              ridingAnimal: tc.fighters[0].ridingAnimal,
              attack: tc.totalBasePower,
            })),
          };
          return state;
        }

        const candidates = state.players
          .filter((p) => p.id !== player.id && this.isActiveOnBoard(p) && p.ridingAnimalId !== null)
          .map((p) => {
            const pRiding = p.animals.find((a) => a.instanceId === p.ridingAnimalId)!;
            return {
              playerId: p.id,
              playerName: p.name,
              ridingAnimal: pRiding,
              attack: this.getEffectiveAnimalPower(pRiding, p, weatherId, 'defender', state.config),
            };
          });

        if (candidates.length === 0) {
          this.addLog(
            state,
            'star',
            `${player.avatarEmoji} ${player.name} ${fromChanceCard ? '触发红星卡' : '踩到红星'}，但其他玩家均无骑行动物，不满足战斗条件，跳过战斗。`
          );
          this.setBroadcast(
            player,
            '🔴 红星决斗 · 暂无可战对手',
            fromChanceCard
              ? '你触发了红星卡，但其他在场对手均未骑行动物，不满足战斗条件，跳过决斗。'
              : '你踏入红星，但其他在场对手均未骑行动物，跳过决斗。',
            'neutral'
          );
          return this.endTurn(state);
        }

        const teamDuelEnabled = Boolean(state.config.redStarTeamDuel);
        const activeMountCount = this.getTeamDuelAvailablePlayers(state).length;
        const canTeamDuel = teamDuelEnabled && activeMountCount >= TEAM_DUEL_MIN_ACTIVE_RIDING;
        const teamDuelFallbackReason =
          teamDuelEnabled && !canTeamDuel
            ? `当前活跃且拥有骑行动物的玩家不足 ${TEAM_DUEL_MIN_ACTIVE_RIDING} 人（仅 ${activeMountCount} 人），本场自动转为 1v1 单挑`
            : undefined;
        const teamDuelMode = state.config.redStarTeamMode === 'random' ? 'random' : 'player_choice';
        let resolvedDuelFormat: '1v1' | '2v2' | undefined;

        if (canTeamDuel && teamDuelMode === 'random') {
          resolvedDuelFormat = this.rng() < 0.5 ? '2v2' : '1v1';
          this.addLog(
            state,
            'battle',
            `🎲 红星命运抽签：${player.avatarEmoji} ${player.name} 抽中【${
              resolvedDuelFormat === '2v2' ? '🤝 2v2 双打组队擂台' : '⚔️ 1v1 单挑决斗'
            }】！`
          );
        } else if (teamDuelFallbackReason) {
          this.addLog(state, 'star', `🔴 ${teamDuelFallbackReason}。`);
        }

        state.phase = 'STAR_RED_SELECT';
        state.pendingAction = {
          type: 'STAR_RED_SELECT',
          playerId: player.id,
          myRidingAnimal: myRiding,
          myAttack: this.getEffectiveAnimalPower(myRiding, player, weatherId, 'attacker', state.config),
          canTeamDuel: canTeamDuel || undefined,
          teamDuelFallbackReason,
          teamDuelMode: canTeamDuel ? teamDuelMode : undefined,
          resolvedDuelFormat,
          candidates,
        };
        return state;
      }

      case 'blue':
      case 'yellow': {
        const starColor = color;
        const direction = starColor === 'blue' ? 'forward' : 'backward';
        const scanResult = stepStarScan({
          board: state.board,
          players: state.players,
          actorPlayerId: player.id,
          direction,
          starColor,
          mapNodes: state.mapNodes,
        });
        return this.applyStarScanStepResult(
          state,
          player,
          starColor,
          direction,
          scanResult,
          fromChanceCard
        );
      }

      default:
        return this.endTurn(state);
    }
  }

  /** 处理蓝星/黄星分步搜寻结果：遇到分岔暂停投骰，锁定动物后进入确认弹窗 */
  private applyStarScanStepResult(
    state: GameState,
    player: PlayerState,
    starColor: 'blue' | 'yellow',
    direction: 'forward' | 'backward',
    scanResult: StarScanStepResult,
    fromChanceCard: boolean,
    forkHistory: StarScanForkChoice[] = [],
    lastForkDiceValue?: number,
    lastForkNote?: string
  ): GameState {
    const starEmoji = starColor === 'blue' ? '🔵' : '🟡';
    const starLabel = starColor === 'blue' ? '蓝星' : '黄星';
    const dirLabel = direction === 'forward' ? '向前' : '向后';
    const playerDirLabel = direction === 'forward' ? '前方' : '后方';

    if (scanResult.status === 'none') {
      this.addLog(
        state,
        'star',
        `${starEmoji} ${player.avatarEmoji} ${player.name} 触发${starLabel}，但棋盘上暂无可锁定的有效动物格，本次跳过。`
      );
      this.setBroadcast(
        player,
        `${starEmoji} ${starLabel} · 暂无可锁定动物`,
        `你触发了${starLabel}，但当前场上暂无可锁定的有效动物格。`,
        'neutral'
      );
      return this.endTurn(state);
    }

    if (scanResult.status === 'need_fork') {
      if (lastForkDiceValue !== undefined) {
        state.lastStep = {
          actionSeq: this.nextSeq(),
          dicePlayerId: player.id,
          forkDiceValue: lastForkDiceValue,
          diceSubtitle: lastForkNote,
          pathTaken: [player.position],
        };
      }
      const forkNode = this.getStateNode(state, scanResult.forkNodeId);
      const stageDesc =
        scanResult.stage === 'find_player'
          ? `正在搜寻${playerDirLabel}玩家`
          : `已锁定【${scanResult.refPlayer?.name ?? ''}】，正在${dirLabel}找动物`;
      this.addLog(
        state,
        'star',
        `${starEmoji} ${player.avatarEmoji} ${player.name} ${starLabel}搜寻（${stageDesc}）遇到分岔路口【${forkNode.name}】，等待投骰决定路线！`
      );
      state.phase = 'STAR_SCAN_FORK';
      state.pendingAction = {
        type: 'STAR_SCAN_FORK',
        playerId: player.id,
        starColor,
        direction,
        stage: scanResult.stage,
        forkNodeId: scanResult.forkNodeId,
        branches: scanResult.branches,
        ...(scanResult.refPlayer
          ? {
              refPlayerId: scanResult.refPlayer.id,
              refPlayerName: scanResult.refPlayer.name,
              refPlayerEmoji: scanResult.refPlayer.avatarEmoji,
              refPlayerAvatarImage: scanResult.refPlayer.avatarImage,
              refPlayerColor: scanResult.refPlayer.color,
              refPlayerPos: scanResult.refPlayer.position,
            }
          : {}),
        playerSearchPath: scanResult.playerSearchPath,
        animalSearchPathSoFar: scanResult.animalSearchPathSoFar,
        cursor: scanResult.cursor,
        forkHistory: forkHistory.length > 0 ? forkHistory : undefined,
        fromChanceCard: fromChanceCard || undefined,
      };
      return state;
    }

    const scanPlan: StarScanPlan = {
      ...scanResult.plan,
      ...(forkHistory.length > 0 ? { forkChoices: forkHistory } : {}),
    };
    const tile = state.board[scanPlan.targetTileId];
    const animal = getAnimalDef(tile.animalId!);
    const isOwnAnimal = tile.ownerId === player.id;

    if (lastForkDiceValue !== undefined) {
      state.lastStep = {
        actionSeq: this.nextSeq(),
        dicePlayerId: player.id,
        forkDiceValue: lastForkDiceValue,
        diceSubtitle: lastForkNote,
        pathTaken: [player.position],
        starScan: scanPlan,
      };
    } else if (fromChanceCard) {
      state.lastStep = {
        actionSeq: this.nextSeq(),
        dicePlayerId: player.id,
        starScan: scanPlan,
      };
    } else {
      state.lastStep = {
        ...(state.lastStep ?? {}),
        actionSeq: state.lastStep?.actionSeq ?? this.nextSeq(),
        dicePlayerId: state.lastStep?.dicePlayerId ?? player.id,
        starScan: scanPlan,
      };
    }

    const ownNote = isOwnAnimal ? '（该动物已归自己所有，提示跳过不继续寻找）' : '';
    this.addLog(
      state,
      'star',
      `${starEmoji} ${player.avatarEmoji} ${player.name} 触发${starLabel}：先锁定${playerDirLabel}玩家【${scanPlan.refPlayerName}】，从其位置${dirLabel}第 ${Math.max(1, scanPlan.animalSearchPath.length - 1)} 格发现【${animal.name}】${ownNote}！`
    );

    if (starColor === 'blue') {
      state.phase = 'STAR_BLUE_CONFIRM';
      state.pendingAction = {
        type: 'STAR_BLUE_CONFIRM',
        playerId: player.id,
        targetTileId: scanPlan.targetTileId,
        animalId: animal.id,
        ownerId: tile.ownerId,
        isOwnAnimal,
        starScan: scanPlan,
      };
      return state;
    }

    const halfPrice = Math.floor(animal.attack / 2);
    state.phase = 'STAR_YELLOW_CONFIRM';
    state.pendingAction = {
      type: 'STAR_YELLOW_CONFIRM',
      playerId: player.id,
      targetTileId: scanPlan.targetTileId,
      animalId: animal.id,
      ownerId: tile.ownerId,
      halfPrice,
      isOwnAnimal,
      canAfford: player.cash >= halfPrice,
      starScan: scanPlan,
    };
    return state;
  }

  private handleRollStarScanFork(state: GameState, player: PlayerState): GameState {
    if (state.phase !== 'STAR_SCAN_FORK' || state.pendingAction?.type !== 'STAR_SCAN_FORK') {
      throw new Error('当前不在星辰搜寻岔路口投骰阶段');
    }

    const pending = state.pendingAction;
    const forkDice = this.rollD6();
    const chosenBranch =
      pending.branches.find((b) => b.diceValues.includes(forkDice)) ?? pending.branches[0];

    const starEmoji = pending.starColor === 'blue' ? '🔵' : '🟡';
    const starLabel = pending.starColor === 'blue' ? '蓝星' : '黄星';
    this.addLog(
      state,
      'star',
      `${starEmoji} ${player.avatarEmoji} ${player.name} ${starLabel}搜寻岔路骰投出 ${forkDice} 点，决定沿【${chosenBranch.label}】继续寻找！`
    );

    const nextHistory: StarScanForkChoice[] = [
      ...(pending.forkHistory ?? []),
      {
        forkNodeId: pending.forkNodeId,
        stage: pending.stage,
        diceValue: forkDice,
        chosenLabel: chosenBranch.label,
        targetNodeId: chosenBranch.targetNodeId,
      },
    ];

    state.pendingAction = null;
    const scanResult = stepStarScan({
      board: state.board,
      players: state.players,
      actorPlayerId: player.id,
      direction: pending.direction,
      starColor: pending.starColor,
      mapNodes: state.mapNodes,
      cursor: pending.cursor,
      chosenTargetNodeId: chosenBranch.targetNodeId,
    });

    return this.applyStarScanStepResult(
      state,
      player,
      pending.starColor,
      pending.direction,
      scanResult,
      Boolean(pending.fromChanceCard),
      nextHistory,
      forkDice,
      `${starEmoji} ${starLabel}搜寻选路：【${chosenBranch.label}】`
    );
  }

  /** 统计固定组队中某支队伍当前在场且拥有骑行动物的人数 */
  private countTeamMountedFighters(state: GameState, teamId?: TeamId): number {
    if (!teamId) return 0;
    return state.players.filter(
      (p) => p.teamId === teamId && this.isActiveOnBoard(p) && p.ridingAnimalId !== null
    ).length;
  }

  /** 校验固定组队模式下传入的单/双打格式是否合法：双方均满足 2 人有坐骑时禁止单挑，任一方不足 2 人时仅可单打 */
  private assertFixedTeamDuelFormat(
    myMountedCount: number,
    enemyMountedCount: number,
    duelFormat?: '1v1' | '2v2'
  ): boolean {
    const can2v2 = myMountedCount >= 2 && enemyMountedCount >= 2;
    if (can2v2 && duelFormat === '1v1') {
      throw new Error('双方队伍均满足 2v2 双打条件，不可选择单挑，只能进行双打');
    }
    if (!can2v2 && duelFormat === '2v2') {
      throw new Error('当前双方出战人数不足以开启 2v2 双打，仅可进行 1v1 主将单挑');
    }
    return can2v2;
  }

  private getTeamDuelAvailablePlayers(state: GameState): PlayerState[] {
    return state.players.filter((p) => this.isActiveOnBoard(p) && p.ridingAnimalId !== null);
  }

  private buildTeamDuelFighter(
    state: GameState,
    player: PlayerState,
    role: 'attacker' | 'defender'
  ): TeamDuelFighter {
    const ridingAnimal = player.animals.find((a) => a.instanceId === player.ridingAnimalId);
    if (!ridingAnimal) {
      throw new Error(`玩家 ${player.name} 当前没有骑行动物`);
    }
    const weatherId = state.config.ecoWeather ? state.ecoWeather?.currentId : null;
    return {
      playerId: player.id,
      playerName: player.name,
      avatarEmoji: player.avatarEmoji,
      avatarImage: player.avatarImage,
      color: player.color,
      ...(this.isFixedTeamMode(state) && player.teamId ? { teamId: player.teamId } : {}),
      ...(this.isFixedTeamMode(state) && player.teamRole ? { teamRole: player.teamRole } : {}),
      ridingAnimal,
      basePower: this.getEffectiveAnimalPower(ridingAnimal, player, weatherId, role, state.config),
    };
  }

  private handleStarRedChoose(
    state: GameState,
    player: PlayerState,
    targetPlayerId: string,
    duelFormat?: '1v1' | '2v2',
    targetTeamId?: TeamId
  ): GameState {
    if (state.phase !== 'STAR_RED_SELECT' || state.pendingAction?.type !== 'STAR_RED_SELECT') {
      throw new Error('当前不在红星选择对手阶段');
    }

    const pending = state.pendingAction;
    if (pending.isFixedTeamMode) {
      const teamPick =
        (targetTeamId
          ? pending.teamCandidates?.find((tc) => tc.teamId === targetTeamId)
          : undefined) ??
        pending.teamCandidates?.find((tc) =>
          tc.fighters.some((f) => f.playerId === targetPlayerId)
        );
      if (!teamPick) {
        throw new Error('请选择有效的敌方队伍');
      }
      const myMounted = pending.myTeamPreview?.fighters.length ?? this.countTeamMountedFighters(state, player.teamId);
      this.assertFixedTeamDuelFormat(myMounted, teamPick.fighters.length, duelFormat);
      this.addLog(
        state,
        'battle',
        `🔴 ${player.avatarEmoji} ${player.name} 锁定迎战敌方阵营【${teamPick.teamEmoji} ${teamPick.teamName}】！`
      );
      return this.startFixedTeamRedDuel(
        state,
        player,
        teamPick.teamId,
        false,
        teamPick.fighters[0]?.playerId
      );
    }

    const candidate = pending.candidates.find((c) => c.playerId === targetPlayerId);
    if (!candidate) {
      throw new Error('无效的战斗目标');
    }

    const targetPlayer = this.getPlayer(state, targetPlayerId);
    let finalFormat: '1v1' | '2v2' = '1v1';
    if (pending.canTeamDuel) {
      if (pending.teamDuelMode === 'random') {
        finalFormat = pending.resolvedDuelFormat === '2v2' ? '2v2' : '1v1';
      } else {
        finalFormat = duelFormat === '2v2' ? '2v2' : '1v1';
      }
    }

    if (finalFormat === '2v2') {
      return this.initiateTeamRedDuelPick(state, player, targetPlayer, false);
    }

    return this.initiateRedDuelBetween(
      state,
      player,
      pending.myRidingAnimal,
      targetPlayer,
      candidate.ridingAnimal,
      false,
      pending.myAttack,
      candidate.attack
    );
  }

  /** 发起 2v2 红星双打蛇形点将：主对手先选搭档，再由发起方选搭档 */
  private initiateTeamRedDuelPick(
    state: GameState,
    attacker: PlayerState,
    defender: PlayerState,
    resumeWaitRollAfterDuel: boolean
  ): GameState {
    const allyPool = this.getTeamDuelAvailablePlayers(state).filter(
      (p) => p.id !== attacker.id && p.id !== defender.id
    );
    if (allyPool.length < 2) {
      const myAnimal = attacker.animals.find((a) => a.instanceId === attacker.ridingAnimalId);
      const targetAnimal = defender.animals.find((a) => a.instanceId === defender.ridingAnimalId);
      if (!myAnimal || !targetAnimal) {
        return resumeWaitRollAfterDuel ? ((state.phase = 'WAIT_ROLL'), (state.pendingAction = null), state) : this.endTurn(state);
      }
      return this.initiateRedDuelBetween(state, attacker, myAnimal, defender, targetAnimal, resumeWaitRollAfterDuel);
    }

    const attackerFighter = this.buildTeamDuelFighter(state, attacker, 'attacker');
    const defenderFighter = this.buildTeamDuelFighter(state, defender, 'defender');
    const candidates = allyPool.map((p) => this.buildTeamDuelFighter(state, p, 'defender'));

    state.phase = 'STAR_RED_TEAM_PICK';
    state.pendingAction = {
      type: 'STAR_RED_TEAM_PICK',
      pickRole: 'defender_ally',
      attacker: attackerFighter,
      defender: defenderFighter,
      defenderAlly: null,
      candidates,
      resumeWaitRollAfterDuel: resumeWaitRollAfterDuel || undefined,
    };
    this.addLog(
      state,
      'battle',
      `🤝 ${attacker.avatarEmoji} ${attacker.name} 向 ${defender.avatarEmoji} ${defender.name} 发起【2v2 双打擂台】，先由防守方 ${defender.name} 挑选助战搭档！`
    );
    return state;
  }

  private handleStarRedTeamPickAlly(state: GameState, actor: PlayerState, allyPlayerId: string): GameState {
    if (state.phase !== 'STAR_RED_TEAM_PICK' || state.pendingAction?.type !== 'STAR_RED_TEAM_PICK') {
      throw new Error('当前不在红星双打选择队友阶段');
    }

    const pending = state.pendingAction;
    if (pending.pickRole === 'defender_ally') {
      if (actor.id !== pending.defender.playerId) {
        throw new Error('当前轮到防守方主将挑选助战搭档');
      }
      const picked = pending.candidates.find((c) => c.playerId === allyPlayerId);
      if (!picked) {
        throw new Error('无效的搭档目标');
      }
      const remaining = pending.candidates.filter((c) => c.playerId !== allyPlayerId);
      if (remaining.length === 1) {
        const lastPlayer = this.getPlayer(state, remaining[0].playerId);
        const attackerAlly = this.buildTeamDuelFighter(state, lastPlayer, 'attacker');
        this.addLog(
          state,
          'battle',
          `🤝 防守方 ${pending.defender.playerName} 选定 ${picked.playerName} 助战，${attackerAlly.playerName} 自动加入进攻方，2v2 阵容集结完毕！`
        );
        return this.startTeamRedDuel(
          state,
          pending.attacker,
          attackerAlly,
          pending.defender,
          picked,
          Boolean(pending.resumeWaitRollAfterDuel)
        );
      }

      const nextCandidates = remaining.map((c) =>
        this.buildTeamDuelFighter(state, this.getPlayer(state, c.playerId), 'attacker')
      );
      pending.pickRole = 'attacker_ally';
      pending.defenderAlly = picked;
      pending.candidates = nextCandidates;
      this.addLog(
        state,
        'battle',
        `🤝 ${pending.defender.playerName} 选定 ${picked.playerName} 助战！现在轮到进攻方 ${pending.attacker.playerName} 挑选搭档！`
      );
      return state;
    }

    if (actor.id !== pending.attacker.playerId) {
      throw new Error('当前轮到进攻方主将挑选助战搭档');
    }
    const picked = pending.candidates.find((c) => c.playerId === allyPlayerId);
    if (!picked || !pending.defenderAlly) {
      throw new Error('无效的搭档目标');
    }
    this.addLog(
      state,
      'battle',
      `🤝 ${pending.attacker.playerName} 选定 ${picked.playerName} 携手出战，2v2 双打擂台正式开战！`
    );
    return this.startTeamRedDuel(
      state,
      pending.attacker,
      picked,
      pending.defender,
      pending.defenderAlly,
      Boolean(pending.resumeWaitRollAfterDuel)
    );
  }

  /** 固定组队 2v2 模式：集结我方与指定敌方阵营直接开启整队决斗（自动适配 2v2 与 1 人残阵兜底） */
  private startFixedTeamRedDuel(
    state: GameState,
    attacker: PlayerState,
    defenderTeamId: TeamId,
    resumeWaitRollAfterDuel: boolean,
    preferredDefenderId?: string,
    bondAssaultBonus?: number
  ): GameState {
    const weatherId = state.config.ecoWeather ? state.ecoWeather?.currentId : null;
    const myTeamId = attacker.teamId ?? TEAM_IDS[0];
    const myMembers = state.players
      .filter((p) => p.teamId === myTeamId && this.isActiveOnBoard(p) && p.ridingAnimalId !== null)
      .sort((a, b) => (a.id === attacker.id ? -1 : b.id === attacker.id ? 1 : 0));
    const enemyMembers = state.players
      .filter((p) => p.teamId === defenderTeamId && this.isActiveOnBoard(p) && p.ridingAnimalId !== null)
      .sort((a, b) => {
        if (preferredDefenderId) {
          if (a.id === preferredDefenderId) return -1;
          if (b.id === preferredDefenderId) return 1;
        }
        const aRiding = a.animals.find((x) => x.instanceId === a.ridingAnimalId);
        const bRiding = b.animals.find((x) => x.instanceId === b.ridingAnimalId);
        const aPow = aRiding ? this.getEffectiveAnimalPower(aRiding, a, weatherId, 'defender', state.config) : 0;
        const bPow = bRiding ? this.getEffectiveAnimalPower(bRiding, b, weatherId, 'defender', state.config) : 0;
        return bPow - aPow;
      });

    if (myMembers.length === 0 || enemyMembers.length === 0) {
      if (resumeWaitRollAfterDuel) {
        state.phase = 'WAIT_ROLL';
        state.pendingAction = null;
        return state;
      }
      return this.endTurn(state);
    }

    // 固定组队下若任一方不足 2 人持有可战骑行动物（队友未买/坐牢/破产），直接按 1v1 主将单挑开打
    if (myMembers.length < 2 || enemyMembers.length < 2) {
      const atkMain = myMembers[0];
      const defMain = enemyMembers[0];
      const atkAnimal = atkMain.animals.find((a) => a.instanceId === atkMain.ridingAnimalId);
      const defAnimal = defMain.animals.find((a) => a.instanceId === defMain.ridingAnimalId);
      if (!atkAnimal || !defAnimal) {
        if (resumeWaitRollAfterDuel) {
          state.phase = 'WAIT_ROLL';
          state.pendingAction = null;
          return state;
        }
        return this.endTurn(state);
      }
      this.addLog(
        state,
        'battle',
        `⚔️ 固定组队出战人数不足双人（我方 ${myMembers.length} 人 vs ${TEAM_META[defenderTeamId].name} ${enemyMembers.length} 人），直接按【${atkMain.name} VS ${defMain.name}】1v1 主将单挑结算！`
      );
      const singleAssaultBonus = bondAssaultBonus ? TEAM_BOND_ASSAULT_BONUS_1V1 : 0;
      const explicitAtkPower =
        singleAssaultBonus > 0
          ? this.getEffectiveAnimalPower(atkAnimal, atkMain, weatherId, 'attacker', state.config) +
            singleAssaultBonus
          : undefined;
      return this.initiateRedDuelBetween(
        state,
        atkMain,
        atkAnimal,
        defMain,
        defAnimal,
        resumeWaitRollAfterDuel,
        explicitAtkPower,
        undefined,
        singleAssaultBonus || undefined
      );
    }

    const atkFighters = myMembers.map((m) => this.buildTeamDuelFighter(state, m, 'attacker'));
    const defFighters = enemyMembers.map((m) => this.buildTeamDuelFighter(state, m, 'defender'));

    return this.startTeamRedDuel(
      state,
      atkFighters[0],
      atkFighters[1] ?? null,
      defFighters[0],
      defFighters[1] ?? null,
      resumeWaitRollAfterDuel,
      false,
      {
        isFixedTeamDuel: true,
        attackerTeamId: myTeamId,
        defenderTeamId,
        ...(bondAssaultBonus ? { bondAssaultBonus: TEAM_BOND_ASSAULT_BONUS_2V2 } : {}),
      }
    );
  }

  /** 魔王围猎：勇者踩红星或战帖卡时，自动匹配协同+战力综合最高的盟友组成 2v1（仅 1 人有坐骑则 1v1）围殴魔王 */
  private startBossHuntAllianceAttack(
    state: GameState,
    attacker: PlayerState,
    boss: PlayerState,
    resumeWaitRollAfterDuel: boolean
  ): GameState {
    const attackerFighter = this.buildTeamDuelFighter(state, attacker, 'attacker');
    const bossFighter = this.buildTeamDuelFighter(state, boss, 'defender');
    const allyPool = state.players.filter(
      (p) =>
        p.id !== attacker.id &&
        p.factionRole === 'alliance' &&
        this.isActiveOnBoard(p) &&
        p.ridingAnimalId !== null
    );

    let bestAlly: TeamDuelFighter | null = null;
    let bestScore = -Infinity;
    for (const cand of allyPool) {
      const f = this.buildTeamDuelFighter(state, cand, 'attacker');
      const syn = this.evaluateSideSynergy([attackerFighter, f], [bossFighter]);
      const score = f.basePower + syn.synergyBonus + syn.enemyMousePenalty;
      if (score > bestScore) {
        bestScore = score;
        bestAlly = f;
      }
    }

    const pressureAtk = state.bossHuntState?.pressureAtk ?? 250;
    return this.startTeamRedDuel(
      state,
      attackerFighter,
      bestAlly,
      bossFighter,
      null,
      resumeWaitRollAfterDuel,
      false,
      {
        isBossHuntDuel: true,
        bossPressureAtk: pressureAtk,
      }
    );
  }

  private startTeamRedDuel(
    state: GameState,
    attacker: TeamDuelFighter,
    attackerAlly: TeamDuelFighter | null,
    defender: TeamDuelFighter,
    defenderAlly: TeamDuelFighter | null,
    resumeWaitRollAfterDuel: boolean,
    isBalanceExhibition = false,
    fixedMeta?: {
      isFixedTeamDuel?: boolean;
      attackerTeamId?: TeamId;
      defenderTeamId?: TeamId;
      bondAssaultBonus?: number;
      isBossHuntDuel?: boolean;
      bossPressureAtk?: number;
    }
  ): GameState {
    const atkFighters = attackerAlly ? [attacker, attackerAlly] : [attacker];
    const defFighters = defenderAlly ? [defender, defenderAlly] : [defender];
    const atkEval = this.evaluateSideSynergy(atkFighters, defFighters);
    const defEval = this.evaluateSideSynergy(defFighters, atkFighters);

    const assaultBonus = fixedMeta?.bondAssaultBonus ?? 0;
    const bossPressureAtk = fixedMeta?.isBossHuntDuel ? (fixedMeta.bossPressureAtk ?? 0) : 0;
    const attackerSynergyBonus = atkEval.synergyBonus + assaultBonus;
    const attackerSynergyLabels =
      assaultBonus > 0
        ? [...atkEval.synergyLabels, `⚡ 联合突袭 +${assaultBonus}`]
        : atkEval.synergyLabels;
    const defenderSynergyBonus = defEval.synergyBonus + bossPressureAtk;
    const defenderSynergyLabels =
      bossPressureAtk > 0
        ? [...defEval.synergyLabels, `👑 魔王威压 +${bossPressureAtk}`]
        : defEval.synergyLabels;
    const attackerMousePenalty = defEval.enemyMousePenalty;
    const defenderMousePenalty = atkEval.enemyMousePenalty;

    if (state.config.redStarDuelDice) {
      state.phase = 'STAR_RED_TEAM_DUEL_ROLL';
      state.pendingAction = {
        type: 'STAR_RED_TEAM_DUEL_ROLL',
        attacker,
        attackerAlly,
        defender,
        defenderAlly,
        attackerSynergyBonus,
        attackerSynergyLabels,
        defenderSynergyBonus,
        defenderSynergyLabels,
        attackerMousePenalty,
        defenderMousePenalty,
        turnRole: 'attacker',
        resumeWaitRollAfterDuel: resumeWaitRollAfterDuel || undefined,
        isBalanceExhibition: isBalanceExhibition || undefined,
        ...(fixedMeta?.isFixedTeamDuel
          ? {
              isFixedTeamDuel: true,
              attackerTeamId: fixedMeta.attackerTeamId,
              defenderTeamId: fixedMeta.defenderTeamId,
              ...(assaultBonus > 0 ? { bondAssaultBonus: assaultBonus } : {}),
            }
          : {}),
        ...(fixedMeta?.isBossHuntDuel
          ? {
              isBossHuntDuel: true,
              bossPressureAtk,
            }
          : {}),
      };
      const atkLabel = attackerAlly ? `${attacker.playerName} & ${attackerAlly.playerName}` : attacker.playerName;
      const defLabel = defenderAlly ? `${defender.playerName} & ${defenderAlly.playerName}` : defender.playerName;
      const modeTitle = isBalanceExhibition
        ? '混双大乱斗拼点开启'
        : fixedMeta?.isBossHuntDuel
          ? attackerAlly
            ? '魔王围猎 2v1 拼点开启'
            : '魔王围猎 1v1 拼点开启'
          : fixedMeta?.isFixedTeamDuel
            ? '固定组队红星拼点开启'
            : '2v2 双打拼点开启';
      this.addLog(
        state,
        'battle',
        `🎲 ${modeTitle}：【${atkLabel}】VS【${defLabel}】，请出战选手依次投掷拼点骰！`
      );
      return state;
    }

    state.pendingAction = null;
    return this.resolveTeamRedBattleOutcome(
      state,
      attacker,
      attackerAlly,
      defender,
      defenderAlly,
      attackerSynergyBonus,
      attackerSynergyLabels,
      defenderSynergyBonus,
      defenderSynergyLabels,
      attackerMousePenalty,
      defenderMousePenalty,
      undefined,
      undefined,
      undefined,
      undefined,
      resumeWaitRollAfterDuel,
      isBalanceExhibition,
      fixedMeta
    );
  }

  /** 统一发起红星决斗（供红星选人与主动策略卡「擂台战帖」共用） */
  private initiateRedDuelBetween(
    state: GameState,
    player: PlayerState,
    myAnimal: OwnedAnimal,
    targetPlayer: PlayerState,
    targetAnimal: OwnedAnimal,
    resumeWaitRollAfterDuel: boolean,
    explicitMyPower?: number,
    explicitTargetPower?: number,
    bondAssaultBonus?: number
  ): GameState {
    const weatherId = state.config.ecoWeather ? state.ecoWeather?.currentId : null;
    const myBasePower =
      explicitMyPower ?? this.getEffectiveAnimalPower(myAnimal, player, weatherId, 'attacker', state.config);
    const targetBasePower =
      explicitTargetPower ??
      this.getEffectiveAnimalPower(targetAnimal, targetPlayer, weatherId, 'defender', state.config);

    // 若开启红星拼点波动，进入攻守双方轮流投掷拼点骰阶段
    if (state.config.redStarDuelDice) {
      const isFixedTeam = this.isFixedTeamMode(state);
      const attackerDiceMult = this.getDuelDiceMultiplier(state, player);
      const defenderDiceMult = this.getDuelDiceMultiplier(state, targetPlayer);
      state.phase = 'STAR_RED_DUEL_ROLL';
      state.pendingAction = {
        type: 'STAR_RED_DUEL_ROLL',
        attackerId: player.id,
        attackerName: player.name,
        attackerEmoji: player.avatarEmoji,
        attackerAvatarImage: player.avatarImage,
        attackerColor: player.color,
        ...(isFixedTeam && player.teamId ? { attackerTeamId: player.teamId } : {}),
        attackerAnimal: myAnimal,
        attackerBasePower: myBasePower,
        defenderId: targetPlayer.id,
        defenderName: targetPlayer.name,
        defenderEmoji: targetPlayer.avatarEmoji,
        defenderAvatarImage: targetPlayer.avatarImage,
        defenderColor: targetPlayer.color,
        ...(isFixedTeam && targetPlayer.teamId ? { defenderTeamId: targetPlayer.teamId } : {}),
        defenderAnimal: targetAnimal,
        defenderBasePower: targetBasePower,
        turnRole: 'attacker',
        resumeWaitRollAfterDuel: resumeWaitRollAfterDuel || undefined,
        ...(bondAssaultBonus ? { bondAssaultBonus } : {}),
        ...(attackerDiceMult !== 50 ? { attackerDiceMult } : {}),
        ...(defenderDiceMult !== 50 ? { defenderDiceMult } : {}),
      };
      this.addLog(
        state,
        'battle',
        `⚔️ ${player.avatarEmoji} ${player.name} 锁定 ${targetPlayer.avatarEmoji} ${targetPlayer.name} 展开红星拼点决斗，请双方轮流投掷拼点骰子！`
      );
      return state;
    }

    state.pendingAction = null;
    return this.resolveStarRedBattleOutcome(
      state,
      player,
      targetPlayer,
      myAnimal,
      targetAnimal,
      myBasePower,
      targetBasePower,
      undefined,
      undefined,
      resumeWaitRollAfterDuel,
      undefined,
      bondAssaultBonus
    );
  }

  private handleStarRedDuelRoll(state: GameState, actor: PlayerState): GameState {
    if (
      state.phase === 'STAR_RED_TEAM_DUEL_ROLL' &&
      state.pendingAction?.type === 'STAR_RED_TEAM_DUEL_ROLL'
    ) {
      return this.handleStarRedTeamDuelRoll(state, actor);
    }

    if (state.phase !== 'STAR_RED_DUEL_ROLL' || state.pendingAction?.type !== 'STAR_RED_DUEL_ROLL') {
      throw new Error('当前不在红星决斗拼点阶段');
    }

    const pending = state.pendingAction;
    if (pending.turnRole === 'attacker') {
      if (actor.id !== pending.attackerId) {
        throw new Error('当前轮到进攻方投掷拼点骰');
      }
      const atkRoll = this.rollDuelDiceWithTalent(state, actor);
      const attackerDice = atkRoll.dice;
      pending.attackerDice = attackerDice;
      if (atkRoll.rerolledFrom !== undefined) {
        pending.attackerDiceRerollFrom = atkRoll.rerolledFrom;
      }
      pending.turnRole = 'defender';
      const atkMult = pending.attackerDiceMult ?? this.getDuelDiceMultiplier(state, actor);
      const curPower = pending.attackerBasePower + attackerDice * atkMult;
      this.addLog(
        state,
        'battle',
        `🎲 红星拼点：${pending.attackerEmoji} ${pending.attackerName} 投出 ${attackerDice} 点（+${attackerDice * atkMult}），总战力达到 ${curPower}，等待 ${pending.defenderName} 应战投骰！`
      );
      this.setBroadcast(
        actor,
        '🎲 红星拼点中',
        `你投出 ${attackerDice} 点（战力 ${curPower}），等待 ${pending.defenderName} 应战投骰！`,
        'battle'
      );
      return state;
    }

    if (actor.id !== pending.defenderId) {
      throw new Error('当前轮到防守方投掷拼点骰');
    }
    const defRoll = this.rollDuelDiceWithTalent(state, actor);
    const defenderDice = defRoll.dice;
    const attacker = this.getPlayer(state, pending.attackerId);
    const attackerDice = pending.attackerDice ?? this.rollD6();
    const attackerDiceRerollFrom = pending.attackerDiceRerollFrom;
    const defenderDiceRerollFrom = defRoll.rerolledFrom;
    const resumeWaitRoll = Boolean(pending.resumeWaitRollAfterDuel);
    const bondAssaultBonus = pending.bondAssaultBonus;
    state.pendingAction = null;

    return this.resolveStarRedBattleOutcome(
      state,
      attacker,
      actor,
      pending.attackerAnimal,
      pending.defenderAnimal,
      pending.attackerBasePower,
      pending.defenderBasePower,
      attackerDice,
      defenderDice,
      resumeWaitRoll,
      { attackerDiceRerollFrom, defenderDiceRerollFrom },
      bondAssaultBonus
    );
  }

  private applySingleDuelTeamBondEnergy(
    state: GameState,
    attacker: PlayerState,
    defender: PlayerState,
    winnerId: string | null,
    bondAssaultBonus?: number
  ): void {
    if (!this.isTeamBondEnabled(state)) return;
    if (attacker.teamId && defender.teamId && attacker.teamId !== defender.teamId) {
      this.addTeamBondEnergy(state, attacker.teamId, TEAM_BOND_GAIN_DUEL_JOIN, '红星决斗参战', attacker);
      this.addTeamBondEnergy(state, defender.teamId, TEAM_BOND_GAIN_DUEL_JOIN, '红星决斗参战', defender);
      if (winnerId === attacker.id) {
        this.addTeamBondEnergy(state, attacker.teamId, TEAM_BOND_GAIN_DUEL_WIN, '红星决斗胜出', attacker);
      } else if (winnerId === defender.id) {
        this.addTeamBondEnergy(state, defender.teamId, TEAM_BOND_GAIN_DUEL_WIN, '红星决斗胜出', defender);
      }
    }
    if (bondAssaultBonus && winnerId !== attacker.id && attacker.teamId) {
      this.addTeamBondEnergy(
        state,
        attacker.teamId,
        TEAM_BOND_ASSAULT_FAIL_REFUND,
        '🔥 联合突袭失利返能',
        attacker,
        { bypassRoundCap: true, bypassCooldown: true, isRefund: true }
      );
    }
  }

  /** 魔王围猎：勇者击破魔王时的统一破甲重创结算（不夺兽王，同大轮限 1 次赔赏+虚弱，参战勇者均永久+100攻） */
  private applyBossCrackOutcome(
    state: GameState,
    boss: PlayerState,
    hunters: PlayerState[]
  ): {
    crackedFirstTimeThisRound: boolean;
    bountyTotal: number;
    atkBonus: number;
  } {
    for (const h of hunters) {
      h.stats = h.stats ?? {};
      h.stats.redDuelWins = (h.stats.redDuelWins ?? 0) + 1;
      const mount = h.animals.find((a) => a.instanceId === h.ridingAnimalId);
      if (mount) {
        mount.bonusAttack += BOSS_HUNT_CRACK_ALLY_ATK_BONUS;
      }
    }

    const canTriggerCrackReward =
      !this.isBossShieldEnabled(state) ||
      !state.bossHuntState ||
      state.bossHuntState.lastCrackRound < state.round;

    let bountyTotal = 0;
    if (canTriggerCrackReward) {
      if (state.bossHuntState) {
        state.bossHuntState.crackCount += 1;
        state.bossHuntState.lastCrackRound = state.round;
      }
      boss.bossWeakenTurns = 1;
      const rawBounty = BOSS_HUNT_CRACK_BOUNTY_PER_ALLY * hunters.length;
      bountyTotal = Math.min(boss.cash, rawBounty);
      if (bountyTotal > 0) {
        this.changeCash(boss, -bountyTotal, '👑 魔王破甲重创赔付屠魔赏金');
        if (this.isSharedWalletMode(state)) {
          this.changeCash(hunters[0], bountyTotal, '⚔️ 破甲魔王屠魔赏金（注入联盟金库）');
        } else {
          const base = Math.floor(bountyTotal / hunters.length);
          const rem = bountyTotal - base * hunters.length;
          hunters.forEach((h, idx) => {
            const share = base + (idx === 0 ? rem : 0);
            if (share > 0) {
              this.changeCash(h, share, '⚔️ 破甲魔王屠魔赏金');
            }
          });
        }
      }
    }

    return {
      crackedFirstTimeThisRound: canTriggerCrackReward,
      bountyTotal,
      atkBonus: BOSS_HUNT_CRACK_ALLY_ATK_BONUS,
    };
  }

  /** 魔王围猎：魔王战胜勇者时处理坐骑夺取（仅剩 1 只坐骑时改为重创罚金+兽王加攻，避免勇者开局失骑彻底退场） */
  private applyBossVictoryOverAlliance(
    state: GameState,
    boss: PlayerState,
    loser: PlayerState,
    loserAnimal: OwnedAnimal
  ): { stolen: boolean; fine: number; atkBonus: number } {
    if (this.isBossShieldEnabled(state) && loser.animals.length <= 1) {
      const fine = Math.min(loser.cash, BOSS_HUNT_BOSS_HUNT_FINE);
      if (fine > 0) {
        this.changeCash(loser, -fine, `遭大魔王 ${boss.name} 击溃赔付重创罚金`);
        this.changeCash(boss, fine, `击溃勇者 ${loser.name} 掠夺重创罚金`);
      }
      const bossMount =
        boss.animals.find((a) => a.isBossCore) ??
        boss.animals.find((a) => a.instanceId === boss.ridingAnimalId);
      if (bossMount) {
        bossMount.bonusAttack += BOSS_HUNT_BOSS_HUNT_ATK_BONUS;
      }
      boss.stats = boss.stats ?? {};
      boss.stats.redDuelWins = (boss.stats.redDuelWins ?? 0) + 1;
      return { stolen: false, fine, atkBonus: BOSS_HUNT_BOSS_HUNT_ATK_BONUS };
    }
    this.transferDuelAnimalToWinner(state, boss, loser, loserAnimal);
    return { stolen: true, fine: 0, atkBonus: 0 };
  }

  /** 统一结算红星决斗（支持纯基础攻对比或攻守双拼点后战力对比） */
  private resolveStarRedBattleOutcome(
    state: GameState,
    player: PlayerState,
    targetPlayer: PlayerState,
    myAnimal: OwnedAnimal,
    targetAnimal: OwnedAnimal,
    myBasePower: number,
    targetBasePower: number,
    attackerDice?: number,
    defenderDice?: number,
    resumeWaitRollAfterDuel = false,
    rerollMeta?: {
      attackerDiceRerollFrom?: number;
      defenderDiceRerollFrom?: number;
    },
    bondAssaultBonus?: number
  ): GameState {
    const myDef = getAnimalDef(myAnimal.animalId);
    const targetDef = getAnimalDef(targetAnimal.animalId);
    const useDuelDice = attackerDice !== undefined && defenderDice !== undefined;
    const atkMult = this.getDuelDiceMultiplier(state, player);
    const defMult = this.getDuelDiceMultiplier(state, targetPlayer);
    const myPower = myBasePower + (attackerDice ? attackerDice * atkMult : 0);
    const targetPower = targetBasePower + (defenderDice ? defenderDice * defMult : 0);
    const diceDetail = useDuelDice
      ? `（拼点 ${player.name}🎲${attackerDice}=+${attackerDice * atkMult} vs ${targetPlayer.name}🎲${defenderDice}=+${defenderDice * defMult}）`
      : '';

    const isFixedTeam = this.isFixedTeamMode(state);
    const fixedTeamFields = {
      ...(isFixedTeam && player.teamId ? { attackerTeamId: player.teamId } : {}),
      ...(isFixedTeam && targetPlayer.teamId ? { defenderTeamId: targetPlayer.teamId } : {}),
    };
    // 本场单挑决斗已进入结算，消耗双方身上的幽灵军师战意鼓舞
    player.ghostAttackBoost = 0;
    targetPlayer.ghostAttackBoost = 0;

    if (myPower === targetPower) {
      // 攻击力相同直接平局，无事发生
      const summary = {
        attackerId: player.id,
        defenderId: targetPlayer.id,
        ...fixedTeamFields,
        attackerAnimalId: myAnimal.animalId,
        defenderAnimalId: targetAnimal.animalId,
        attackerPower: myPower,
        defenderPower: targetPower,
        winnerId: null,
        attackerBasePower: useDuelDice ? myBasePower : undefined,
        defenderBasePower: useDuelDice ? targetBasePower : undefined,
        attackerDice,
        ...(rerollMeta?.attackerDiceRerollFrom !== undefined
          ? { attackerDiceRerollFrom: rerollMeta.attackerDiceRerollFrom }
          : {}),
        ...(atkMult !== 50 ? { attackerDiceMult: atkMult } : {}),
        defenderDice,
        ...(rerollMeta?.defenderDiceRerollFrom !== undefined
          ? { defenderDiceRerollFrom: rerollMeta.defenderDiceRerollFrom }
          : {}),
        ...(defMult !== 50 ? { defenderDiceMult: defMult } : {}),
        ...(bondAssaultBonus ? { bondAssaultBonus } : {}),
      };
      state.lastStep = {
        ...state.lastStep,
        battleSummary: summary,
      };
      this.setBroadcast(
        player,
        '⚔️ 红星动物擂台决斗',
        `${player.name}【${myDef.name}(${myPower})】VS ${targetPlayer.name}【${targetDef.name}(${targetPower})】${diceDetail} 势均力敌打成平手！`,
        'battle',
        { battleSummary: summary }
      );
      this.addLog(
        state,
        'battle',
        `⚔️ 红星决斗：${player.name}【${myDef.name}(${myPower})】VS ${targetPlayer.name}【${targetDef.name}(${targetPower})】${diceDetail} —— 势均力敌平局，无事发生！`
      );
      this.applySingleDuelTeamBondEnergy(state, player, targetPlayer, null, bondAssaultBonus);
      if (resumeWaitRollAfterDuel) {
        state.phase = 'WAIT_ROLL';
        state.pendingAction = null;
        return state;
      }
      return this.endTurn(state);
    }

    const winner = myPower > targetPower ? player : targetPlayer;
    const loser = myPower > targetPower ? targetPlayer : player;
    const loserAnimal = myPower > targetPower ? targetAnimal : myAnimal;
    const loserDef = getAnimalDef(loserAnimal.animalId);
    const loserAnimalPower = this.getAnimalPower(loserAnimal);

    this.accrueLedger(state, winner.id, 'duelWin', 1);
    this.accrueLedger(state, loser.id, 'duelLoss', 1);

    let customHeadline: string | null = null;
    let customDetail: string | null = null;
    if (this.isBossHuntMode(state) && loser.factionRole === 'boss') {
      const crackRes = this.applyBossCrackOutcome(state, loser, [winner]);
      customHeadline = '⚔️ 勇者单骑破甲大魔王！';
      customDetail = crackRes.crackedFirstTimeThisRound
        ? `${winner.name} 奇迹击败大魔王 ${loser.name}${diceDetail}！触发破甲重创（魔王赔赏 ${crackRes.bountyTotal} 金币且兽王虚弱 -${BOSS_HUNT_WEAKEN_PENALTY}），${winner.name} 坐骑永久 +${crackRes.atkBonus} 攻！`
        : `${winner.name} 再度击败虚弱期大魔王 ${loser.name}${diceDetail}！${winner.name} 坐骑永久 +${crackRes.atkBonus} 攻（本轮破甲赏金已领）！`;
    } else if (this.isBossHuntMode(state) && winner.factionRole === 'boss') {
      const punish = this.applyBossVictoryOverAlliance(state, winner, loser, loserAnimal);
      if (punish.stolen) {
        this.accrueLedger(state, loser.id, 'animalLostPower', loserAnimalPower);
      } else {
        customHeadline = '👑 大魔王猎杀胜出！';
        customDetail = `${winner.name} 击败 ${loser.name}${diceDetail}！勇者仅剩独苗坐骑免遭剥夺，改为赔付 ${punish.fine} 金币且魔王兽王永久 +${punish.atkBonus} 攻！`;
      }
    } else {
      this.claimBountyIfApplicable(state, loser, [winner], '红星决斗击败');
      this.transferDuelAnimalToWinner(state, winner, loser, loserAnimal);
      this.accrueLedger(state, loser.id, 'animalLostPower', loserAnimalPower);
    }
    const passiveRewards = this.applyDuelWinTalentAndRoleRewards(state, [winner]);

    const summary = {
      attackerId: player.id,
      defenderId: targetPlayer.id,
      ...fixedTeamFields,
      attackerAnimalId: myAnimal.animalId,
      defenderAnimalId: targetAnimal.animalId,
      attackerPower: myPower,
      defenderPower: targetPower,
      winnerId: winner.id,
      attackerBasePower: useDuelDice ? myBasePower : undefined,
      defenderBasePower: useDuelDice ? targetBasePower : undefined,
      attackerDice,
      ...(rerollMeta?.attackerDiceRerollFrom !== undefined
        ? { attackerDiceRerollFrom: rerollMeta.attackerDiceRerollFrom }
        : {}),
      ...(atkMult !== 50 ? { attackerDiceMult: atkMult } : {}),
      defenderDice,
      ...(rerollMeta?.defenderDiceRerollFrom !== undefined
        ? { defenderDiceRerollFrom: rerollMeta.defenderDiceRerollFrom }
        : {}),
      ...(defMult !== 50 ? { defenderDiceMult: defMult } : {}),
      ...(bondAssaultBonus ? { bondAssaultBonus } : {}),
      ...(passiveRewards.length > 0 ? { passiveRewards } : {}),
    };
    state.lastStep = {
      ...state.lastStep,
      battleSummary: summary,
    };
    this.setBroadcast(
      player,
      customHeadline ?? '⚔️ 红星动物擂台决斗',
      customDetail ?? `${winner.name} 胜出${diceDetail}！从 ${loser.name} 手中夺走【${loserDef.name}】！`,
      'battle',
      { battleSummary: summary }
    );

    this.addLog(
      state,
      'battle',
      customDetail
        ? `⚔️ 红星决斗：${customDetail}`
        : `⚔️ 红星决斗：${player.name}【${myDef.name}(${myPower})】VS ${targetPlayer.name}【${targetDef.name}(${targetPower})】${diceDetail} —— ${winner.name} 获胜，免费夺走了 ${loser.name} 的【${loserDef.name}】！`
    );
    this.applySingleDuelTeamBondEnergy(state, player, targetPlayer, winner.id, bondAssaultBonus);

    if (this.checkWinAndFinish(state)) {
      return state;
    }
    if (resumeWaitRollAfterDuel) {
      state.phase = 'WAIT_ROLL';
      state.pendingAction = null;
      return state;
    }
    return this.endTurn(state);
  }

  private applyFixedTeamDuelBondEnergy(
    state: GameState,
    atkPlayer: PlayerState,
    defPlayer: PlayerState,
    winningSide: 'attacker' | 'defender' | null,
    attackerPairBonus: number,
    defenderPairBonus: number,
    fixedMeta?: {
      isFixedTeamDuel?: boolean;
      attackerTeamId?: TeamId;
      defenderTeamId?: TeamId;
      bondAssaultBonus?: number;
    }
  ): void {
    if (!this.isTeamBondEnabled(state) || !fixedMeta?.isFixedTeamDuel) return;
    const atkTeam = fixedMeta.attackerTeamId ?? atkPlayer.teamId;
    const defTeam = fixedMeta.defenderTeamId ?? defPlayer.teamId;
    if (atkTeam) {
      this.addTeamBondEnergy(state, atkTeam, TEAM_BOND_GAIN_DUEL_JOIN, '2v2 决斗参战', atkPlayer);
      if (winningSide === 'attacker') {
        this.addTeamBondEnergy(state, atkTeam, TEAM_BOND_GAIN_DUEL_WIN, '2v2 决斗胜出', atkPlayer);
      }
      if (attackerPairBonus > 0) {
        this.addTeamBondEnergy(state, atkTeam, TEAM_BOND_GAIN_DUEL_PAIR, '2v2 拼点出对子', atkPlayer, {
          isHighlight: true,
        });
      }
      if (fixedMeta.bondAssaultBonus && winningSide !== 'attacker') {
        this.addTeamBondEnergy(
          state,
          atkTeam,
          TEAM_BOND_ASSAULT_FAIL_REFUND,
          '🔥 联合突袭失利返能',
          atkPlayer,
          { bypassRoundCap: true, bypassCooldown: true, isRefund: true }
        );
      }
    }
    if (defTeam && defTeam !== atkTeam) {
      this.addTeamBondEnergy(state, defTeam, TEAM_BOND_GAIN_DUEL_JOIN, '2v2 决斗参战', defPlayer);
      if (winningSide === 'defender') {
        this.addTeamBondEnergy(state, defTeam, TEAM_BOND_GAIN_DUEL_WIN, '2v2 决斗胜出', defPlayer);
      }
      if (defenderPairBonus > 0) {
        this.addTeamBondEnergy(state, defTeam, TEAM_BOND_GAIN_DUEL_PAIR, '2v2 拼点出对子', defPlayer, {
          isHighlight: true,
        });
      }
    }
  }

  private transferDuelAnimalToWinner(
    state: GameState,
    winner: PlayerState,
    loser: PlayerState,
    loserAnimal: OwnedAnimal
  ): void {
    if (state.board[loserAnimal.tileId]?.animalId) {
      this.grantAnimalToPlayer(state, loserAnimal.tileId, winner.id);
    } else {
      const idx = loser.animals.findIndex((a) => a.instanceId === loserAnimal.instanceId);
      if (idx !== -1) {
        const [removed] = loser.animals.splice(idx, 1);
        if (loser.ridingAnimalId === removed.instanceId) {
          loser.ridingAnimalId = null;
        }
        winner.animals.push(removed);
        if (winner.ridingAnimalId === null) {
          winner.ridingAnimalId = removed.instanceId;
        }
        this.recordAcquiredAnimal(winner, removed.animalId);
      }
    }
    winner.stats = winner.stats ?? {};
    winner.stats.redDuelWins = (winner.stats.redDuelWins ?? 0) + 1;
  }

  private handleStarRedTeamDuelRoll(state: GameState, actor: PlayerState): GameState {
    if (
      state.phase !== 'STAR_RED_TEAM_DUEL_ROLL' ||
      state.pendingAction?.type !== 'STAR_RED_TEAM_DUEL_ROLL'
    ) {
      throw new Error('当前不在红星双打拼点阶段');
    }

    const pending = state.pendingAction;
    const fixedMeta =
      pending.isFixedTeamDuel || pending.isBossHuntDuel
        ? {
            isFixedTeamDuel: pending.isFixedTeamDuel,
            attackerTeamId: pending.attackerTeamId,
            defenderTeamId: pending.defenderTeamId,
            ...(pending.bondAssaultBonus ? { bondAssaultBonus: pending.bondAssaultBonus } : {}),
            ...(pending.isBossHuntDuel ? { isBossHuntDuel: true } : {}),
            ...(pending.bossPressureAtk !== undefined
              ? { bossPressureAtk: pending.bossPressureAtk }
              : {}),
          }
        : undefined;

    if (pending.turnRole === 'attacker') {
      if (actor.id !== pending.attacker.playerId) {
        throw new Error('当前轮到进攻主将投掷拼点骰');
      }
      const roll = this.rollDuelDiceWithTalent(state, actor);
      const dice = roll.dice;
      pending.attackerDice = dice;
      if (roll.rerolledFrom !== undefined) {
        pending.attackerDiceRerollFrom = roll.rerolledFrom;
      }
      if (pending.attackerAlly) {
        pending.turnRole = 'attackerAlly';
        this.addLog(
          state,
          'battle',
          `🎲 组队拼点：进攻主将 ${pending.attacker.avatarEmoji} ${pending.attacker.playerName} 投出 ${dice} 点（+${dice * 50}），轮到队友 ${pending.attackerAlly.playerName} 投骰！`
        );
      } else {
        pending.turnRole = 'defender';
        this.addLog(
          state,
          'battle',
          `🎲 组队拼点：进攻方 ${pending.attacker.avatarEmoji} ${pending.attacker.playerName}（单骑出战）投出 ${dice} 点（+${dice * 50}），轮到防守主将 ${pending.defender.playerName} 应战！`
        );
      }
      return state;
    }

    if (pending.turnRole === 'attackerAlly') {
      if (!pending.attackerAlly || actor.id !== pending.attackerAlly.playerId) {
        throw new Error('当前轮到进攻副将投掷拼点骰');
      }
      const roll = this.rollDuelDiceWithTalent(state, actor);
      const dice = roll.dice;
      pending.attackerAllyDice = dice;
      if (roll.rerolledFrom !== undefined) {
        pending.attackerAllyDiceRerollFrom = roll.rerolledFrom;
      }
      pending.turnRole = 'defender';
      const pairHit = pending.attackerDice === dice;
      this.addLog(
        state,
        'battle',
        `🎲 组队拼点：进攻副将 ${pending.attackerAlly.avatarEmoji} ${pending.attackerAlly.playerName} 投出 ${dice} 点（+${dice * 50}）${
          pairHit ? ` ✨ 触发【心有灵犀对子暴击】额外 +${TEAM_DUEL_PAIR_BONUS}！` : ''
        }，轮到防守主将 ${pending.defender.playerName} 应战！`
      );
      return state;
    }

    if (pending.turnRole === 'defender') {
      if (actor.id !== pending.defender.playerId) {
        throw new Error('当前轮到防守主将投掷拼点骰');
      }
      const roll = this.rollDuelDiceWithTalent(state, actor);
      const dice = roll.dice;
      pending.defenderDice = dice;
      if (roll.rerolledFrom !== undefined) {
        pending.defenderDiceRerollFrom = roll.rerolledFrom;
      }
      if (pending.defenderAlly) {
        pending.turnRole = 'defenderAlly';
        this.addLog(
          state,
          'battle',
          `🎲 组队拼点：防守主将 ${pending.defender.avatarEmoji} ${pending.defender.playerName} 投出 ${dice} 点（+${dice * this.getDuelDiceMultiplier(state, actor)}），轮到队友 ${pending.defenderAlly.playerName} 投出决胜骰！`
        );
        return state;
      }

      // 防守方为 1 人残阵（无副将）：防守主将投完直接结算！
      const attackerDice = pending.attackerDice ?? this.rollD6();
      const attackerAllyDice = pending.attackerAlly
        ? (pending.attackerAllyDice ?? this.rollD6())
        : undefined;
      const resumeWaitRoll = Boolean(pending.resumeWaitRollAfterDuel);
      const isBalanceExhibition = Boolean(pending.isBalanceExhibition);
      const rerollMeta = {
        attackerDiceRerollFrom: pending.attackerDiceRerollFrom,
        attackerAllyDiceRerollFrom: pending.attackerAllyDiceRerollFrom,
        defenderDiceRerollFrom: pending.defenderDiceRerollFrom,
      };
      state.pendingAction = null;

      return this.resolveTeamRedBattleOutcome(
        state,
        pending.attacker,
        pending.attackerAlly,
        pending.defender,
        null,
        pending.attackerSynergyBonus,
        pending.attackerSynergyLabels,
        pending.defenderSynergyBonus,
        pending.defenderSynergyLabels,
        pending.attackerMousePenalty,
        pending.defenderMousePenalty,
        attackerDice,
        attackerAllyDice,
        dice,
        undefined,
        resumeWaitRoll,
        isBalanceExhibition,
        fixedMeta,
        rerollMeta
      );
    }

    if (!pending.defenderAlly || actor.id !== pending.defenderAlly.playerId) {
      throw new Error('当前轮到防守副将投掷拼点骰');
    }
    const defAllyRoll = this.rollDuelDiceWithTalent(state, actor);
    const defenderAllyDice = defAllyRoll.dice;
    const attackerDice = pending.attackerDice ?? this.rollD6();
    const attackerAllyDice = pending.attackerAlly
      ? (pending.attackerAllyDice ?? this.rollD6())
      : undefined;
    const defenderDice = pending.defenderDice ?? this.rollD6();
    const resumeWaitRoll = Boolean(pending.resumeWaitRollAfterDuel);
    const isBalanceExhibition = Boolean(pending.isBalanceExhibition);
    const rerollMeta = {
      attackerDiceRerollFrom: pending.attackerDiceRerollFrom,
      attackerAllyDiceRerollFrom: pending.attackerAllyDiceRerollFrom,
      defenderDiceRerollFrom: pending.defenderDiceRerollFrom,
      defenderAllyDiceRerollFrom: defAllyRoll.rerolledFrom,
    };
    state.pendingAction = null;

    return this.resolveTeamRedBattleOutcome(
      state,
      pending.attacker,
      pending.attackerAlly,
      pending.defender,
      pending.defenderAlly,
      pending.attackerSynergyBonus,
      pending.attackerSynergyLabels,
      pending.defenderSynergyBonus,
      pending.defenderSynergyLabels,
      pending.attackerMousePenalty,
      pending.defenderMousePenalty,
      attackerDice,
      attackerAllyDice,
      defenderDice,
      defenderAllyDice,
      resumeWaitRoll,
      isBalanceExhibition,
      fixedMeta,
      rerollMeta
    );
  }

  private resolveTeamRedBattleOutcome(
    state: GameState,
    attackerFighter: TeamDuelFighter,
    attackerAllyFighter: TeamDuelFighter | null,
    defenderFighter: TeamDuelFighter,
    defenderAllyFighter: TeamDuelFighter | null,
    attackerSynergyBonus: number,
    attackerSynergyLabels: string[],
    defenderSynergyBonus: number,
    defenderSynergyLabels: string[],
    attackerMousePenalty: number,
    defenderMousePenalty: number,
    attackerDice?: number,
    attackerAllyDice?: number,
    defenderDice?: number,
    defenderAllyDice?: number,
    resumeWaitRollAfterDuel = false,
    isBalanceExhibition = false,
    fixedMeta?: {
      isFixedTeamDuel?: boolean;
      attackerTeamId?: TeamId;
      defenderTeamId?: TeamId;
      bondAssaultBonus?: number;
      isBossHuntDuel?: boolean;
      bossPressureAtk?: number;
    },
    rerollMeta?: {
      attackerDiceRerollFrom?: number;
      attackerAllyDiceRerollFrom?: number;
      defenderDiceRerollFrom?: number;
      defenderAllyDiceRerollFrom?: number;
    }
  ): GameState {
    const atkPlayer = this.getPlayer(state, attackerFighter.playerId);
    const atkAllyPlayer = attackerAllyFighter
      ? this.getPlayer(state, attackerAllyFighter.playerId)
      : null;
    const defPlayer = this.getPlayer(state, defenderFighter.playerId);
    const defAllyPlayer = defenderAllyFighter
      ? this.getPlayer(state, defenderAllyFighter.playerId)
      : null;

    const useDuelDice =
      attackerDice !== undefined &&
      defenderDice !== undefined &&
      (!attackerAllyFighter || attackerAllyDice !== undefined) &&
      (!defenderAllyFighter || defenderAllyDice !== undefined);

    const attackerPairBonus =
      useDuelDice && attackerAllyFighter && attackerDice === attackerAllyDice
        ? TEAM_DUEL_PAIR_BONUS
        : 0;
    const defenderPairBonus =
      useDuelDice && defenderAllyFighter && defenderDice === defenderAllyDice
        ? TEAM_DUEL_PAIR_BONUS
        : 0;

    const atkMult = this.getDuelDiceMultiplier(state, atkPlayer);
    const defMult = this.getDuelDiceMultiplier(state, defPlayer);

    const atkPower =
      attackerFighter.basePower +
      (attackerAllyFighter?.basePower ?? 0) +
      attackerSynergyBonus -
      attackerMousePenalty +
      (useDuelDice
        ? ((attackerDice ?? 0) + (attackerAllyFighter ? (attackerAllyDice ?? 0) : 0)) * atkMult +
          attackerPairBonus
        : 0);

    const defPower =
      defenderFighter.basePower +
      (defenderAllyFighter?.basePower ?? 0) +
      defenderSynergyBonus -
      defenderMousePenalty +
      (useDuelDice
        ? ((defenderDice ?? 0) + (defenderAllyFighter ? (defenderAllyDice ?? 0) : 0)) * defMult +
          defenderPairBonus
        : 0);

    const atkMainDef = getAnimalDef(attackerFighter.ridingAnimal.animalId);
    const atkAllyDef = attackerAllyFighter
      ? getAnimalDef(attackerAllyFighter.ridingAnimal.animalId)
      : null;
    const defMainDef = getAnimalDef(defenderFighter.ridingAnimal.animalId);
    const defAllyDef = defenderAllyFighter
      ? getAnimalDef(defenderAllyFighter.ridingAnimal.animalId)
      : null;

    const winningSide: 'attacker' | 'defender' | null =
      atkPower === defPower ? null : atkPower > defPower ? 'attacker' : 'defender';
    // 2v2 决斗进入结算，消耗本场所有参战队员的幽灵军师战意鼓舞
    atkPlayer.ghostAttackBoost = 0;
    if (atkAllyPlayer) atkAllyPlayer.ghostAttackBoost = 0;
    defPlayer.ghostAttackBoost = 0;
    if (defAllyPlayer) defAllyPlayer.ghostAttackBoost = 0;

    const teamBattlePayload = {
      ...(attackerAllyFighter
        ? {
            attackerAllyId: attackerAllyFighter.playerId,
            attackerAllyName: attackerAllyFighter.playerName,
            attackerAllyEmoji: attackerAllyFighter.avatarEmoji,
            attackerAllyAvatarImage: attackerAllyFighter.avatarImage,
            attackerAllyColor: attackerAllyFighter.color,
            attackerAllyAnimalId: attackerAllyFighter.ridingAnimal.animalId,
            attackerAllyBasePower: attackerAllyFighter.basePower,
            attackerAllyDice,
            ...(rerollMeta?.attackerAllyDiceRerollFrom !== undefined
              ? { attackerAllyDiceRerollFrom: rerollMeta.attackerAllyDiceRerollFrom }
              : {}),
          }
        : {}),
      ...(defenderAllyFighter
        ? {
            defenderAllyId: defenderAllyFighter.playerId,
            defenderAllyName: defenderAllyFighter.playerName,
            defenderAllyEmoji: defenderAllyFighter.avatarEmoji,
            defenderAllyAvatarImage: defenderAllyFighter.avatarImage,
            defenderAllyColor: defenderAllyFighter.color,
            defenderAllyAnimalId: defenderAllyFighter.ridingAnimal.animalId,
            defenderAllyBasePower: defenderAllyFighter.basePower,
            defenderAllyDice,
            ...(rerollMeta?.defenderAllyDiceRerollFrom !== undefined
              ? { defenderAllyDiceRerollFrom: rerollMeta.defenderAllyDiceRerollFrom }
              : {}),
          }
        : {}),
      attackerSynergyBonus,
      attackerSynergyLabels,
      defenderSynergyBonus,
      defenderSynergyLabels,
      attackerMousePenalty: attackerMousePenalty || undefined,
      defenderMousePenalty: defenderMousePenalty || undefined,
      attackerPairBonus: attackerPairBonus || undefined,
      defenderPairBonus: defenderPairBonus || undefined,
      winningSide,
      allyRewardCash: winningSide
        ? isBalanceExhibition
          ? BALANCE_DUEL_CASH_REWARD
          : TEAM_DUEL_ALLY_CASH_REWARD
        : undefined,
      allyBonusAttack: winningSide
        ? isBalanceExhibition
          ? BALANCE_DUEL_ATK_BONUS
          : TEAM_DUEL_ALLY_ATK_BONUS
        : undefined,
      isBalanceExhibition: isBalanceExhibition || undefined,
      isFixedTeamDuel: fixedMeta?.isFixedTeamDuel || undefined,
      attackerTeamId: fixedMeta?.attackerTeamId,
      defenderTeamId: fixedMeta?.defenderTeamId,
      ...(fixedMeta?.bondAssaultBonus ? { bondAssaultBonus: fixedMeta.bondAssaultBonus } : {}),
      ...(fixedMeta?.isBossHuntDuel ? { isBossHuntDuel: true } : {}),
      ...(fixedMeta?.bossPressureAtk !== undefined
        ? { bossPressureAtk: fixedMeta.bossPressureAtk }
        : {}),
    };

    const atkSideLabel =
      atkAllyPlayer && atkAllyDef
        ? `${atkPlayer.name}(${atkMainDef.name}) & ${atkAllyPlayer.name}(${atkAllyDef.name})`
        : `${atkPlayer.name}(${atkMainDef.name})`;
    const defSideLabel =
      defAllyPlayer && defAllyDef
        ? `${defPlayer.name}(${defMainDef.name}) & ${defAllyPlayer.name}(${defAllyDef.name})`
        : `${defPlayer.name}(${defMainDef.name})`;
    const battleHeadline = isBalanceExhibition
      ? '🎭 强弱平衡混双大乱斗'
      : fixedMeta?.isBossHuntDuel
        ? attackerAllyFighter
          ? '👹 魔王围猎 · 2v1 联合讨伐'
          : '👹 魔王围猎 · 红星讨伐'
        : fixedMeta?.isFixedTeamDuel
          ? '🤝 组队红星擂台'
          : '🤝 2v2 双打红星擂台';

    if (winningSide === null) {
      const summary = {
        attackerId: atkPlayer.id,
        defenderId: defPlayer.id,
        attackerAnimalId: attackerFighter.ridingAnimal.animalId,
        defenderAnimalId: defenderFighter.ridingAnimal.animalId,
        attackerPower: atkPower,
        defenderPower: defPower,
        winnerId: null,
        attackerBasePower: attackerFighter.basePower,
        defenderBasePower: defenderFighter.basePower,
        attackerDice,
        ...(rerollMeta?.attackerDiceRerollFrom !== undefined
          ? { attackerDiceRerollFrom: rerollMeta.attackerDiceRerollFrom }
          : {}),
        ...(atkMult !== 50 ? { attackerDiceMult: atkMult } : {}),
        defenderDice,
        ...(rerollMeta?.defenderDiceRerollFrom !== undefined
          ? { defenderDiceRerollFrom: rerollMeta.defenderDiceRerollFrom }
          : {}),
        ...(defMult !== 50 ? { defenderDiceMult: defMult } : {}),
        teamBattle: teamBattlePayload,
      };
      state.lastStep = {
        ...state.lastStep,
        battleSummary: summary,
      };
      const detail = `【${atkSideLabel}】(${atkPower}) VS 【${defSideLabel}】(${defPower}) 势均力敌打成平局！`;
      this.setBroadcast(atkPlayer, battleHeadline, detail, 'battle', {
        battleSummary: summary,
      });
      this.addLog(state, 'battle', `${battleHeadline}：${detail}`);
      this.applyFixedTeamDuelBondEnergy(
        state,
        atkPlayer,
        defPlayer,
        null,
        attackerPairBonus,
        defenderPairBonus,
        fixedMeta
      );
      if (resumeWaitRollAfterDuel) {
        state.phase = 'WAIT_ROLL';
        state.pendingAction = null;
        return state;
      }
      return this.endTurn(state);
    }

    const winMain = winningSide === 'attacker' ? atkPlayer : defPlayer;
    const winAlly = winningSide === 'attacker' ? atkAllyPlayer : defAllyPlayer;
    const winMainFighter = winningSide === 'attacker' ? attackerFighter : defenderFighter;
    const winAllyFighter =
      winningSide === 'attacker' ? attackerAllyFighter : defenderAllyFighter;
    const loseMain = winningSide === 'attacker' ? defPlayer : atkPlayer;
    const loseAlly = winningSide === 'attacker' ? defAllyPlayer : atkAllyPlayer;
    const loseMainAnimal =
      winningSide === 'attacker' ? defenderFighter.ridingAnimal : attackerFighter.ridingAnimal;
    const loseMainAnimalDef = getAnimalDef(loseMainAnimal.animalId);
    const loseMainAnimalPower = this.getAnimalPower(loseMainAnimal);

    if (!isBalanceExhibition) {
      this.accrueLedger(state, winMain.id, 'duelWin', 1);
      if (winAlly) this.accrueLedger(state, winAlly.id, 'duelWin', 1);
      this.accrueLedger(state, loseMain.id, 'duelLoss', 1);
      if (loseAlly) this.accrueLedger(state, loseAlly.id, 'duelLoss', 1);
    }

    if (isBalanceExhibition) {
      // 强弱平衡大乱斗：表演嘉奖制，胜队每人获 +300 金币与坐骑 +100 攻，不夺兽不扣钱
      this.changeCash(winMain, BALANCE_DUEL_CASH_REWARD, '🎭 强弱平衡大乱斗获胜嘉奖');
      if (winAlly) {
        this.changeCash(winAlly, BALANCE_DUEL_CASH_REWARD, '🎭 强弱平衡大乱斗获胜嘉奖');
      }
      const winMainMount = winMain.animals.find(
        (a) => a.instanceId === winMainFighter.ridingAnimal.instanceId
      );
      if (winMainMount) winMainMount.bonusAttack += BALANCE_DUEL_ATK_BONUS;
      if (winAlly && winAllyFighter) {
        const winAllyMount = winAlly.animals.find(
          (a) => a.instanceId === winAllyFighter.ridingAnimal.instanceId
        );
        if (winAllyMount) winAllyMount.bonusAttack += BALANCE_DUEL_ATK_BONUS;
      }

      const summary = {
        attackerId: atkPlayer.id,
        defenderId: defPlayer.id,
        attackerAnimalId: attackerFighter.ridingAnimal.animalId,
        defenderAnimalId: defenderFighter.ridingAnimal.animalId,
        attackerPower: atkPower,
        defenderPower: defPower,
        winnerId: winMain.id,
        attackerBasePower: attackerFighter.basePower,
        defenderBasePower: defenderFighter.basePower,
        attackerDice,
        ...(rerollMeta?.attackerDiceRerollFrom !== undefined
          ? { attackerDiceRerollFrom: rerollMeta.attackerDiceRerollFrom }
          : {}),
        defenderDice,
        ...(rerollMeta?.defenderDiceRerollFrom !== undefined
          ? { defenderDiceRerollFrom: rerollMeta.defenderDiceRerollFrom }
          : {}),
        teamBattle: teamBattlePayload,
      };
      state.lastStep = {
        ...state.lastStep,
        battleSummary: summary,
      };
      const winTeamNames = winAlly ? `${winMain.name} & ${winAlly.name}` : winMain.name;
      const detail = `【${winTeamNames}】胜出（${atkPower} vs ${defPower}）！均获得 +${BALANCE_DUEL_CASH_REWARD} 金币且当前坐骑永久 +${BALANCE_DUEL_ATK_BONUS} 攻！`;
      this.setBroadcast(atkPlayer, '🎭 强弱平衡混双大乱斗', detail, 'battle', {
        battleSummary: summary,
      });
      this.addLog(state, 'battle', `🎭 混双大乱斗：${detail}`);
      return this.endTurn(state);
    }

    // 魔王围猎 2v1 专属胜利/破甲结算分支
    if (fixedMeta?.isBossHuntDuel && this.isBossHuntMode(state)) {
      const hunters = winAlly ? [winMain, winAlly] : [winMain];
      const isAllianceVictory = winningSide === 'attacker' && defPlayer.factionRole === 'boss';
      if (isAllianceVictory) {
        const crackRes = this.applyBossCrackOutcome(state, defPlayer, hunters);
        const finalTeamBattlePayload = {
          ...teamBattlePayload,
          allyRewardCash: crackRes.bountyTotal,
          allyBonusAttack: crackRes.atkBonus,
          bossCracked: true,
          bossCrackBountyTotal: crackRes.bountyTotal,
          bossCrackRewardSuppressed: !crackRes.crackedFirstTimeThisRound,
        };
        const summary = {
          attackerId: atkPlayer.id,
          defenderId: defPlayer.id,
          attackerAnimalId: attackerFighter.ridingAnimal.animalId,
          defenderAnimalId: defenderFighter.ridingAnimal.animalId,
          attackerPower: atkPower,
          defenderPower: defPower,
          winnerId: winMain.id,
          attackerBasePower: attackerFighter.basePower,
          defenderBasePower: defenderFighter.basePower,
          attackerDice,
          ...(rerollMeta?.attackerDiceRerollFrom !== undefined
            ? { attackerDiceRerollFrom: rerollMeta.attackerDiceRerollFrom }
            : {}),
          ...(atkMult !== 50 ? { attackerDiceMult: atkMult } : {}),
          defenderDice,
          ...(rerollMeta?.defenderDiceRerollFrom !== undefined
            ? { defenderDiceRerollFrom: rerollMeta.defenderDiceRerollFrom }
            : {}),
          ...(defMult !== 50 ? { defenderDiceMult: defMult } : {}),
          teamBattle: finalTeamBattlePayload,
        };
        state.lastStep = { ...state.lastStep, battleSummary: summary };
        const winNames = winAlly ? `${winMain.name} & ${winAlly.name}` : `${winMain.name}（单骑）`;
        const detail = crackRes.crackedFirstTimeThisRound
          ? `⚔️ ${winNames} 合力击败大魔王 ${defPlayer.name}（${atkPower} vs ${defPower}）！触发【破甲重创】：魔王赔赏 ${crackRes.bountyTotal} 金币且兽王虚弱 -${BOSS_HUNT_WEAKEN_PENALTY}，参战勇者坐骑均永久 +${crackRes.atkBonus} 攻！`
          : `⚔️ ${winNames} 击败大魔王 ${defPlayer.name}（${atkPower} vs ${defPower}）！参战勇者坐骑均永久 +${crackRes.atkBonus} 攻（本大轮已触发过破甲赏金，不再重复赔付）！`;
        this.setBroadcast(atkPlayer, '⚔️ 勇者破甲大魔王！', detail, 'battle', {
          battleSummary: summary,
        });
        this.addLog(state, 'battle', `${battleHeadline}：${detail}`);
        if (this.checkWinAndFinish(state)) return state;
        if (resumeWaitRollAfterDuel) {
          state.phase = 'WAIT_ROLL';
          state.pendingAction = null;
          return state;
        }
        return this.endTurn(state);
      }

      // 魔王守擂胜出：击败主将（仅剩 1 兽改为罚金+加攻），向败方副将追加最多 200 助战赔款
      const punish = this.applyBossVictoryOverAlliance(state, winMain, loseMain, loseMainAnimal);
      if (punish.stolen) {
        this.accrueLedger(state, loseMain.id, 'animalLostPower', loseMainAnimalPower);
      }
      const allyPay = loseAlly
        ? Math.max(0, Math.min(loseAlly.cash, TEAM_DUEL_ALLY_CASH_REWARD))
        : 0;
      if (allyPay > 0 && loseAlly && !this.isSharedWalletMode(state)) {
        this.changeCash(loseAlly, -allyPay, `讨伐失利向魔王 ${winMain.name} 赔付赏金`);
        this.changeCash(winMain, allyPay, `讨伐防守获胜赏金（来自 ${loseAlly.name}）`);
      }
      const totalBossGain = punish.fine + (this.isSharedWalletMode(state) ? 0 : allyPay);
      const finalTeamBattlePayload = {
        ...teamBattlePayload,
        allyRewardCash: totalBossGain,
        allyBonusAttack: punish.atkBonus || undefined,
      };
      const summary = {
        attackerId: atkPlayer.id,
        defenderId: defPlayer.id,
        attackerAnimalId: attackerFighter.ridingAnimal.animalId,
        defenderAnimalId: defenderFighter.ridingAnimal.animalId,
        attackerPower: atkPower,
        defenderPower: defPower,
        winnerId: winMain.id,
        attackerBasePower: attackerFighter.basePower,
        defenderBasePower: defenderFighter.basePower,
        attackerDice,
        ...(rerollMeta?.attackerDiceRerollFrom !== undefined
          ? { attackerDiceRerollFrom: rerollMeta.attackerDiceRerollFrom }
          : {}),
        ...(atkMult !== 50 ? { attackerDiceMult: atkMult } : {}),
        defenderDice,
        ...(rerollMeta?.defenderDiceRerollFrom !== undefined
          ? { defenderDiceRerollFrom: rerollMeta.defenderDiceRerollFrom }
          : {}),
        ...(defMult !== 50 ? { defenderDiceMult: defMult } : {}),
        teamBattle: finalTeamBattlePayload,
      };
      state.lastStep = { ...state.lastStep, battleSummary: summary };
      const detail = punish.stolen
        ? `👑 大魔王 ${winMain.name} 顶住围攻（${defPower} vs ${atkPower}）！夺走 ${loseMain.name} 的【${loseMainAnimalDef.name}】${
            totalBossGain > 0 ? `并收缴 ${totalBossGain} 金币` : ''
          }！`
        : `👑 大魔王 ${winMain.name} 顶住围攻（${defPower} vs ${atkPower}）！${loseMain.name} 独苗坐骑免遭剥夺，合计赔付 ${totalBossGain} 金币且魔王兽王永久 +${punish.atkBonus} 攻！`;
      this.setBroadcast(atkPlayer, '👑 大魔王守擂反杀！', detail, 'battle', {
        battleSummary: summary,
      });
      this.addLog(state, 'battle', `${battleHeadline}：${detail}`);
      if (this.checkWinAndFinish(state)) return state;
      if (resumeWaitRollAfterDuel) {
        state.phase = 'WAIT_ROLL';
        state.pendingAction = null;
        return state;
      }
      return this.endTurn(state);
    }

    // 1. 先检查并兑现悬赏通缉赏金，再由胜方主将夺走败方主将坐骑
    const hunters = winAlly ? [winMain, winAlly] : [winMain];
    this.claimBountyIfApplicable(state, loseMain, hunters, '2v2 决斗击败');
    this.transferDuelAnimalToWinner(state, winMain, loseMain, loseMainAnimal);
    this.accrueLedger(state, loseMain.id, 'animalLostPower', loseMainAnimalPower);

    // 2. 若败方有副将：败方副将独自承担最多 200 金币赏金（优先给胜方助战队友，若胜方为孤胆单人则给胜方主将）
    const cashBeneficiary = winAlly ?? winMain;
    const allyPay = loseAlly
      ? Math.max(0, Math.min(loseAlly.cash, TEAM_DUEL_ALLY_CASH_REWARD))
      : 0;
    if (allyPay > 0 && loseAlly) {
      this.changeCash(
        loseAlly,
        -allyPay,
        `组队决斗战败向 ${cashBeneficiary.name} 赔付助战赏金`
      );
      this.changeCash(
        cashBeneficiary,
        allyPay,
        `组队决斗获胜赏金（来自 ${loseAlly.name}）`
      );
    }

    // 3. 若胜方有出战队友：助战队友当前骑行坐骑永久 +100 攻
    if (winAlly && winAllyFighter) {
      const winAllyMount = winAlly.animals.find(
        (a) => a.instanceId === winAllyFighter.ridingAnimal.instanceId
      );
      if (winAllyMount) {
        winAllyMount.bonusAttack += TEAM_DUEL_ALLY_ATK_BONUS;
      }
    }
    const passiveRewards = this.applyDuelWinTalentAndRoleRewards(state, hunters);

    const finalTeamBattlePayload = {
      ...teamBattlePayload,
      allyRewardCash: allyPay,
    };

    const summary = {
      attackerId: atkPlayer.id,
      defenderId: defPlayer.id,
      attackerAnimalId: attackerFighter.ridingAnimal.animalId,
      defenderAnimalId: defenderFighter.ridingAnimal.animalId,
      attackerPower: atkPower,
      defenderPower: defPower,
      winnerId: winMain.id,
      attackerBasePower: attackerFighter.basePower,
      defenderBasePower: defenderFighter.basePower,
      attackerDice,
      ...(rerollMeta?.attackerDiceRerollFrom !== undefined
        ? { attackerDiceRerollFrom: rerollMeta.attackerDiceRerollFrom }
        : {}),
      defenderDice,
      ...(rerollMeta?.defenderDiceRerollFrom !== undefined
        ? { defenderDiceRerollFrom: rerollMeta.defenderDiceRerollFrom }
        : {}),
      ...(passiveRewards.length > 0 ? { passiveRewards } : {}),
      teamBattle: finalTeamBattlePayload,
    };
    state.lastStep = {
      ...state.lastStep,
      battleSummary: summary,
    };

    const winNames = winAlly ? `${winMain.name} & ${winAlly.name}` : `${winMain.name}（单骑）`;
    const allyPart =
      winAlly && winAllyFighter
        ? `，助战 ${winAlly.name} ${
            allyPay > 0 && loseAlly ? `获得 ${loseAlly.name} 赔付的 +${allyPay} 金币且` : ''
          }【${getAnimalDef(winAllyFighter.ridingAnimal.animalId).name}】攻+${TEAM_DUEL_ALLY_ATK_BONUS}`
        : allyPay > 0 && loseAlly
          ? `，并获 ${loseAlly.name} 赔付 +${allyPay} 金币`
          : '';
    const detail = `${winNames} 胜出（${atkPower} vs ${defPower}）！${winMain.name} 夺走 ${loseMain.name} 的【${loseMainAnimalDef.name}】${allyPart}！`;
    this.setBroadcast(atkPlayer, battleHeadline, detail, 'battle', {
      battleSummary: summary,
    });
    this.addLog(state, 'battle', `${battleHeadline}：${detail}`);
    this.applyFixedTeamDuelBondEnergy(
      state,
      atkPlayer,
      defPlayer,
      winningSide,
      attackerPairBonus,
      defenderPairBonus,
      fixedMeta
    );

    if (this.checkWinAndFinish(state)) {
      return state;
    }
    if (resumeWaitRollAfterDuel) {
      state.phase = 'WAIT_ROLL';
      state.pendingAction = null;
      return state;
    }
    return this.endTurn(state);
  }

  private handleStarBlueConfirm(state: GameState, player: PlayerState): GameState {
    if (state.phase !== 'STAR_BLUE_CONFIRM' || state.pendingAction?.type !== 'STAR_BLUE_CONFIRM') {
      throw new Error('当前不在蓝星确认阶段');
    }

    const pending = state.pendingAction;
    const animal = getAnimalDef(pending.animalId);
    state.pendingAction = null;

    if (pending.isOwnAnimal) {
      this.addLog(
        state,
        'star',
        `🔷 ${player.avatarEmoji} ${player.name} 触发蓝星，但前方最近动物【${animal.name}】已归自己所有，不跳过继续强夺，本次无事发生。`
      );
      this.setBroadcast(
        player,
        '🔵 蓝星 · 已是己方领地',
        `你触发蓝星搜寻到的最近动物【${animal.name}】已归自己所有，未跳过继续抢夺，本次无事发生。`,
        'neutral',
        { animalId: animal.id }
      );
      return this.endTurn(state);
    }

    const blueOwner = pending.ownerId ? this.getPlayer(state, pending.ownerId) : null;
    if (blueOwner && !this.isActiveOnBoard(blueOwner)) {
      this.addLog(
        state,
        'star',
        `🔷 ${player.avatarEmoji} ${player.name} 触发蓝星，但【${animal.name}】主人当前处于监狱服刑，免受强夺影响。`
      );
      return this.endTurn(state);
    }

    if (
      this.isBossShieldEnabled(state) &&
      player.factionRole === 'alliance' &&
      blueOwner?.factionRole === 'boss' &&
      animal.attack >= BOSS_HUNT_STAR_HIGH_ANIMAL_THRESHOLD
    ) {
      const comp = Math.min(blueOwner.cash, BOSS_HUNT_STAR_COMPENSATION_CASH);
      if (comp > 0) {
        this.changeCash(blueOwner, -comp, `🔵 蓝星破甲高阶领地【${animal.name}】霸体代偿`);
        this.changeCash(player, comp, `🔵 蓝星破甲魔王领地【${animal.name}】获赏金`);
      }
      this.addLog(
        state,
        'star',
        `🔷🛡️ 魔王霸体护地！${player.avatarEmoji} ${player.name} 蓝星锁定魔王高阶动物【${animal.name}】，受霸体保护免于被夺，改为由魔王赔付 ${comp} 金币破甲赏金！`
      );
      this.setBroadcast(
        player,
        '🔵🛡️ 蓝星破甲 · 魔王护地代偿',
        `魔王高阶领地【${animal.name}】免疫直接夺取，改为向你赔付 +${comp} 金币赏金！`,
        'chance',
        { animalId: animal.id }
      );
      return this.endTurn(state);
    }

    const oldOwnerName = blueOwner ? blueOwner.name : null;
    const isStealFromEnemy = Boolean(blueOwner && blueOwner.id !== player.id);
    if (isStealFromEnemy && blueOwner) {
      const lostPower = this.findOwnedTileAnimalPower(blueOwner, pending.targetTileId);
      if (lostPower > 0) {
        this.accrueLedger(state, blueOwner.id, 'animalLostPower', lostPower);
      }
    }
    this.grantAnimalToPlayer(state, pending.targetTileId, player.id);
    this.addTeamBondEnergy(
      state,
      player.teamId,
      isStealFromEnemy ? TEAM_BOND_GAIN_STAR_STEAL : TEAM_BOND_GAIN_STAR_CLAIM,
      isStealFromEnemy ? `蓝星破敌夺取【${animal.name}】` : `蓝星收服【${animal.name}】`,
      player
    );
    if (isStealFromEnemy) {
      this.grantTeamBondForVictimHit(state, player, blueOwner, `蓝星失地共振【${animal.name}】`);
    }

    this.addLog(
      state,
      'star',
      `🔷 ${player.avatarEmoji} ${player.name} 触发蓝星疾风！${
        oldOwnerName ? `从 ${oldOwnerName} 手中免费夺取了` : '免费收服了前方最近的'
      }【${animal.name}】！`
    );
    this.setBroadcast(
      player,
      oldOwnerName ? '🔵 蓝星疾风掠夺！' : '🔵 蓝星免费收服！',
      oldOwnerName ? `你从 ${oldOwnerName} 手中免费夺取了【${animal.name}】` : `你免费收服前方最近的【${animal.name}】`,
      'good',
      {
        animalId: animal.id,
        stealAnimalSummary: {
          starColor: 'blue',
          animalId: animal.id,
          animalName: animal.name,
          animalAttack: animal.attack,
          animalDefense: animal.defense,
          victimId: blueOwner?.id,
          victimName: blueOwner?.name,
          victimEmoji: blueOwner?.avatarEmoji,
          victimAvatarImage: blueOwner?.avatarImage,
          victimColor: blueOwner?.color,
          paidPrice: 0,
          sourceLabel: oldOwnerName ? '蓝星 · 疾风强夺' : '蓝星 · 疾风收服',
        },
      }
    );

    if (this.checkWinAndFinish(state)) {
      return state;
    }
    return this.endTurn(state);
  }

  private handleStarYellowConfirm(state: GameState, player: PlayerState, accept: boolean): GameState {
    if (state.phase !== 'STAR_YELLOW_CONFIRM' || state.pendingAction?.type !== 'STAR_YELLOW_CONFIRM') {
      throw new Error('当前不在黄星确认阶段');
    }

    const pending = state.pendingAction;
    const animal = getAnimalDef(pending.animalId);
    state.pendingAction = null;

    if (pending.isOwnAnimal) {
      this.addLog(
        state,
        'star',
        `⭐ ${player.avatarEmoji} ${player.name} 触发黄星，但后方最近动物【${animal.name}】已归自己所有，不跳过继续购买，本次无事发生。`
      );
      this.setBroadcast(
        player,
        '🟡 黄星 · 已是己方领地',
        `你触发黄星搜寻到的最近动物【${animal.name}】已归自己所有，未跳过继续购买，本次无事发生。`,
        'neutral',
        { animalId: animal.id }
      );
      return this.endTurn(state);
    }

    const yellowOwner = pending.ownerId ? this.getPlayer(state, pending.ownerId) : null;
    if (yellowOwner && !this.isActiveOnBoard(yellowOwner)) {
      this.addLog(
        state,
        'star',
        `⭐ ${player.avatarEmoji} ${player.name} 触发黄星，但【${animal.name}】主人当前处于监狱服刑，免受强夺影响。`
      );
      return this.endTurn(state);
    }

    if (
      accept &&
      this.isBossShieldEnabled(state) &&
      player.factionRole === 'alliance' &&
      yellowOwner?.factionRole === 'boss' &&
      animal.attack >= BOSS_HUNT_STAR_HIGH_ANIMAL_THRESHOLD
    ) {
      const comp = Math.min(yellowOwner.cash, BOSS_HUNT_STAR_COMPENSATION_CASH);
      if (comp > 0) {
        this.changeCash(yellowOwner, -comp, `🟡 黄星破甲高阶领地【${animal.name}】霸体代偿`);
        this.changeCash(player, comp, `🟡 黄星破甲魔王领地【${animal.name}】获赏金`);
      }
      this.addLog(
        state,
        'star',
        `⭐🛡️ 魔王霸体护地！${player.avatarEmoji} ${player.name} 黄星锁定魔王高阶动物【${animal.name}】，受霸体保护免于强夺，改为由魔王赔付 ${comp} 金币赏金！`
      );
      this.setBroadcast(
        player,
        '🟡🛡️ 黄星破甲 · 魔王护地代偿',
        `魔王高阶领地【${animal.name}】免疫半价强夺，改为直接向你赔付 +${comp} 金币赏金！`,
        'chance',
        { animalId: animal.id }
      );
      return this.endTurn(state);
    }

    if (!accept || !pending.canAfford) {
      this.addLog(
        state,
        'star',
        `⭐ ${player.avatarEmoji} ${player.name} ${
          pending.canAfford ? '放弃了' : '因金币不足错过了'
        }黄星半价契约【${animal.name}】。`
      );
      this.setActorFloatingNotice(
        state,
        player,
        pending.canAfford ? `放弃黄星契约 ${animal.name}` : `无力购入黄星 ${animal.name}`,
        'neutral',
        `${player.name} ${pending.canAfford ? '放弃了' : '错过了'}黄星【${animal.name}】`
      );
      return this.endTurn(state);
    }

    this.changeCash(
      player,
      -pending.halfPrice,
      `黄星半价收服【${animal.name}】`,
      { kind: 'animalSpend' }
    );
    let oldOwnerName: string | null = null;
    if (yellowOwner) {
      this.changeCash(
        yellowOwner,
        pending.halfPrice,
        `黄星强夺赔款（${animal.name}）`,
        { kind: 'animalIncome' }
      );
      oldOwnerName = yellowOwner.name;
    }

    const isStealFromEnemy = Boolean(yellowOwner && yellowOwner.id !== player.id);
    if (isStealFromEnemy && yellowOwner) {
      const lostPower = this.findOwnedTileAnimalPower(yellowOwner, pending.targetTileId);
      if (lostPower > 0) {
        this.accrueLedger(state, yellowOwner.id, 'animalLostPower', lostPower);
      }
    }
    this.grantAnimalToPlayer(state, pending.targetTileId, player.id);
    this.addTeamBondEnergy(
      state,
      player.teamId,
      isStealFromEnemy ? TEAM_BOND_GAIN_STAR_STEAL : TEAM_BOND_GAIN_STAR_CLAIM,
      isStealFromEnemy ? `黄星强夺【${animal.name}】` : `黄星契约收服【${animal.name}】`,
      player
    );
    if (isStealFromEnemy) {
      this.grantTeamBondForVictimHit(state, player, yellowOwner, `黄星失地共振【${animal.name}】`);
    }

    this.addLog(
      state,
      'star',
      `⭐ ${player.avatarEmoji} ${player.name} 触发黄星契约！支付半价 ${pending.halfPrice} 金币${
        oldOwnerName ? `给 ${oldOwnerName} 并强行夺取了` : '买下了后方最近的'
      }【${animal.name}】！`
    );
    this.setBroadcast(
      player,
      oldOwnerName ? '🟡 黄星半价掠夺！' : '🟡 黄星半价契约！',
      `你花 ${pending.halfPrice} 金币${oldOwnerName ? `从 ${oldOwnerName} 夺得` : '买下'}【${animal.name}】`,
      'good',
      {
        animalId: animal.id,
        stealAnimalSummary: {
          starColor: 'yellow',
          animalId: animal.id,
          animalName: animal.name,
          animalAttack: animal.attack,
          animalDefense: animal.defense,
          victimId: yellowOwner?.id,
          victimName: yellowOwner?.name,
          victimEmoji: yellowOwner?.avatarEmoji,
          victimAvatarImage: yellowOwner?.avatarImage,
          victimColor: yellowOwner?.color,
          paidPrice: pending.halfPrice,
          sourceLabel: oldOwnerName ? '黄星 · 黄金强夺' : '黄星 · 半价契约',
        },
      }
    );

    if (this.checkWinAndFinish(state)) {
      return state;
    }
    return this.endTurn(state);
  }

  private handleStarBlackChoose(
    state: GameState,
    player: PlayerState,
    animalInstanceId: string | null
  ): GameState {
    if (state.phase !== 'STAR_BLACK_SELECT' || state.pendingAction?.type !== 'STAR_BLACK_SELECT') {
      throw new Error('当前不在黑星换乘阶段');
    }

    state.pendingAction = null;
    let chosen: OwnedAnimal | undefined;
    if (animalInstanceId) {
      chosen = player.animals.find((a) => a.instanceId === animalInstanceId);
      if (!chosen) {
        throw new Error('你并不拥有该动物');
      }
    }
    if (!chosen || chosen.instanceId === player.ridingAnimalId) {
      const weatherId = state.config.ecoWeather ? (state.ecoWeather?.currentId ?? null) : null;
      const currRiding = player.ridingAnimalId
        ? player.animals.find((a) => a.instanceId === player.ridingAnimalId)
        : undefined;
      const currDef = currRiding ? getAnimalDef(currRiding.animalId) : null;
      const currPower = currRiding
        ? this.getEffectiveAnimalPower(currRiding, player, weatherId, 'attacker', state.config)
        : 0;
      this.addLog(
        state,
        'star',
        currDef
          ? `⚫ ${player.avatarEmoji} ${player.name} 黑星未更换坐骑，继续保持骑行【${currDef.name}】（攻 ${currPower}）。`
          : `⚫ ${player.avatarEmoji} ${player.name} 放弃黑星换乘，当前保持未骑行状态。`
      );
      this.setBroadcast(
        player,
        currDef ? '⚫ 黑星换乘 · 保持原坐骑' : '⚫ 黑星换乘 · 未换坐骑',
        currDef
          ? `你决定不更换坐骑，继续骑行【${currDef.name}】（实战攻 ${currPower}）。`
          : '你放弃本次黑星换乘机会，当前仍保持未骑行状态。',
        'neutral',
        currRiding ? { animalId: currRiding.animalId } : undefined
      );
      return this.endTurn(state);
    }
    const prevRiding = player.ridingAnimalId
      ? player.animals.find((a) => a.instanceId === player.ridingAnimalId)
      : undefined;
    const weatherId = state.config.ecoWeather ? (state.ecoWeather?.currentId ?? null) : null;
    const newPower = this.getEffectiveAnimalPower(chosen, player, weatherId, 'attacker', state.config);
    const prevDef = prevRiding ? getAnimalDef(prevRiding.animalId) : null;
    const prevPower = prevRiding
      ? this.getEffectiveAnimalPower(prevRiding, player, weatherId, 'attacker', state.config)
      : undefined;

    player.ridingAnimalId = chosen.instanceId;
    if (this.isTeamBondEnabled(state) && player.teamId && (!prevRiding || prevRiding.instanceId !== chosen.instanceId)) {
      const tb = this.getOrInitTeamBondState(state, player.teamId);
      if (!tb.blackStarGainByPlayer) tb.blackStarGainByPlayer = {};
      if (tb.blackStarGainByPlayer[player.id] !== state.round) {
        const gained = this.addTeamBondEnergy(
          state,
          player.teamId,
          TEAM_BOND_GAIN_STAR_BLACK,
          `黑星换将出阵【${getAnimalDef(chosen.animalId).name}】`,
          player
        );
        if (gained > 0) {
          tb.blackStarGainByPlayer[player.id] = state.round;
        }
      }
    }
    const def = getAnimalDef(chosen.animalId);
    const tierBadge =
      newPower >= 1000
        ? '👑 传说神兽降临'
        : newPower >= 700
          ? '🔥 巨兽威压觉醒'
          : newPower >= 450
            ? '⚔️ 精锐战兽出阵'
            : '⚫ 黑星更换坐骑';
    this.addLog(
      state,
      'star',
      `⚫ ${player.avatarEmoji} ${player.name} 触发黑星换乘，改骑【${def.name}】（攻 ${newPower}）！`
    );
    this.setBroadcast(
      player,
      tierBadge,
      prevDef
        ? `你从【${prevDef.name}】改骑【${def.name}】（实战攻 ${newPower}）`
        : `你跨上了新坐骑【${def.name}】（实战攻 ${newPower}）`,
      newPower >= 700 ? 'good' : 'neutral',
      {
        animalId: chosen.animalId,
        mountSwitchSummary: {
          newAnimalId: chosen.animalId,
          newAnimalName: def.name,
          newPower,
          prevAnimalId: prevRiding?.animalId,
          prevAnimalName: prevDef?.name,
          prevPower,
          sourceLabel: '黑星换乘',
        },
      }
    );
    return this.endTurn(state);
  }

  private handleChanceDraw(state: GameState, player: PlayerState): GameState {
    if (state.phase !== 'CHANCE_DRAW' || state.pendingAction?.type !== 'CHANCE_DRAW') {
      throw new Error('当前不在点击抽奖阶段');
    }
    state.pendingAction = null;
    return this.resolveChanceTile(state, player);
  }

  private resolveChanceTile(state: GameState, player: PlayerState): GameState {
    const mode = state.config.chanceCardMode ?? 'classic';
    const activeWeatherId = state.config.ecoWeather ? (state.ecoWeather?.currentId ?? null) : null;
    const card: ChanceCardDef = pickChanceCardByMode(
      mode,
      this.rng,
      Boolean(state.config.strategyCards),
      activeWeatherId,
      Boolean(state.config.redStarTeamDuel && state.players.filter((p) => !p.bankrupt).length > 4),
      this.isFixedTeamMode(state),
      this.isBossHuntMode(state)
    );
    let outcomeText = '';
    let cashDelta = 0;
    let cashLossAlreadyApplied = false;
    let collectedChar: string | undefined;
    let completedSetName: string | undefined;
    let completedSetReward: number | undefined;
    let needsDebtSettle = false;
    let splitCreditorIds: string[] | undefined;
    let pendingFlyToTileId: string | undefined;
    let pendingSwapRandomTargetId: string | undefined;
    let pendingSendLoopTargetId: string | undefined;
    let pendingExtraTurn: boolean | undefined;
    let overrideMoveDelta: number | undefined;
    let pendingPowerUp: PublicBroadcast['powerUpSummary'];
    let pendingKillMount: PublicBroadcast['killMountSummary'];
    let pendingCashRaid: PublicBroadcast['cashRaidSummary'];
    let pendingStealAnimal: PublicBroadcast['stealAnimalSummary'];
    let pendingTargetKind: ChanceTargetKind | undefined;
    let pendingTargetAmount: number | undefined;
    let pendingStrategyCard: StrategyCardKind | undefined;
    let pendingBalanceTeamDuel: boolean | undefined;
    let pendingExtraDebts: PendingDebt[] | undefined;
    let matchedAnimalsInfo: PendingChance['matchedAnimalsInfo'];
    const fateBondNotes: string[] = [];

    const formatNamesPreview = (ids: string[]) => {
      const names = ids.slice(0, 4).map((id) => getAnimalDef(id).name);
      return ids.length > 4 ? `${names.join('、')} 等 ${ids.length} 只` : names.join('、');
    };

    const eff = card.effect;

    switch (eff.kind) {
      case 'bonus_if_has_tag': {
        const matchedIds = player.animals
          .filter((a) => getAnimalDef(a.animalId).tags.includes(eff.tag))
          .map((a) => a.animalId);
        const tagLabel = TAG_LABELS[eff.tag] ?? eff.tag;
        if (matchedIds.length > 0) {
          this.grantChanceReward(state, player, eff.amount, `奇遇卡【${card.title}】`, fateBondNotes);
          cashDelta = eff.amount;
          matchedAnimalsInfo = {
            label: `✅ 符合【${tagLabel}】条件的动物（共 ${matchedIds.length} 只）`,
            animalIds: matchedIds,
            tone: 'good',
          };
          outcomeText = `条件达成！拥有【${tagLabel}】动物（${formatNamesPreview(matchedIds)}），获得 +${eff.amount} 金币！`;
        } else {
          matchedAnimalsInfo = {
            label: `❌ 你当前名下暂无【${tagLabel}】标签动物`,
            animalIds: [],
            tone: 'bad',
          };
          outcomeText = `暂未拥有【${tagLabel}】标签的动物，未能领奖。`;
        }
        break;
      }

      case 'bonus_if_tag_count': {
        const matchedIds = player.animals
          .filter((a) => getAnimalDef(a.animalId).tags.includes(eff.tag))
          .map((a) => a.animalId);
        const count = matchedIds.length;
        const tagLabel = TAG_LABELS[eff.tag] ?? eff.tag;
        if (count >= eff.minCount) {
          this.grantChanceReward(state, player, eff.amount, `奇遇卡【${card.title}】`, fateBondNotes);
          cashDelta = eff.amount;
          matchedAnimalsInfo = {
            label: `✅ 已集齐【${tagLabel}】动物（${count}/${eff.minCount}）`,
            animalIds: matchedIds,
            tone: 'good',
          };
          outcomeText = `已拥有 ${count} 只【${tagLabel}】动物（${formatNamesPreview(matchedIds)}），狂揽 +${eff.amount} 金币！`;
        } else if (eff.fallbackAmount && eff.fallbackAmount > 0) {
          this.grantChanceReward(state, player, eff.fallbackAmount, `奇遇卡【${card.title}】安慰奖`, fateBondNotes);
          cashDelta = eff.fallbackAmount;
          matchedAnimalsInfo = {
            label:
              count > 0
                ? `📋 当前仅持有 ${count}/${eff.minCount} 只【${tagLabel}】动物`
                : `❌ 名下暂无【${tagLabel}】动物（需 ${eff.minCount} 只）`,
            animalIds: matchedIds,
            tone: count > 0 ? 'neutral' : 'bad',
          };
          outcomeText = `当前仅 ${count}/${eff.minCount} 只【${tagLabel}】动物，发放安慰奖 +${eff.fallbackAmount} 金币！`;
        } else {
          matchedAnimalsInfo = {
            label: `📋 当前仅持有 ${count}/${eff.minCount} 只【${tagLabel}】动物`,
            animalIds: matchedIds,
            tone: count > 0 ? 'neutral' : 'bad',
          };
          outcomeText = `当前仅 ${count}/${eff.minCount} 只【${tagLabel}】动物，未达标。`;
        }
        break;
      }

      case 'bonus_if_riding_tag': {
        const riding = player.ridingAnimalId
          ? player.animals.find((a) => a.instanceId === player.ridingAnimalId)
          : undefined;
        const tagLabel = TAG_LABELS[eff.tag] ?? eff.tag;
        const matched = riding ? getAnimalDef(riding.animalId).tags.includes(eff.tag) : false;
        if (riding && matched) {
          const rDef = getAnimalDef(riding.animalId);
          this.grantChanceReward(state, player, eff.amount, `奇遇卡【${card.title}】`, fateBondNotes);
          cashDelta = eff.amount;
          matchedAnimalsInfo = {
            label: `🐎 当前骑行符合【${tagLabel}】条件`,
            animalIds: [riding.animalId],
            tone: 'good',
          };
          outcomeText = `正在骑行【${tagLabel}】成员「${rDef.name}」，荣获 +${eff.amount} 金币赏金！`;
        } else if (eff.fallbackAmount && eff.fallbackAmount > 0) {
          this.grantChanceReward(state, player, eff.fallbackAmount, `奇遇卡【${card.title}】补贴`, fateBondNotes);
          cashDelta = eff.fallbackAmount;
          matchedAnimalsInfo = riding
            ? {
                label: `🐎 当前骑行坐骑（不含【${tagLabel}】标签）`,
                animalIds: [riding.animalId],
                tone: 'neutral',
              }
            : {
                label: `❌ 当前未骑行任何动物（需骑行【${tagLabel}】）`,
                animalIds: [],
                tone: 'bad',
              };
          outcomeText = riding
            ? `当前坐骑不属于【${tagLabel}】，改发探险补贴 +${eff.fallbackAmount} 金币！`
            : `暂未骑行【${tagLabel}】动物，发放鼓励补贴 +${eff.fallbackAmount} 金币！`;
        } else {
          matchedAnimalsInfo = riding
            ? {
                label: `🐎 当前骑行坐骑（不含【${tagLabel}】标签）`,
                animalIds: [riding.animalId],
                tone: 'bad',
              }
            : {
                label: `❌ 当前未骑行【${tagLabel}】动物`,
                animalIds: [],
                tone: 'bad',
              };
          outcomeText = `当前未骑行【${tagLabel}】动物，未能领奖。`;
        }
        break;
      }

      case 'bonus_if_all_tags': {
        const tagLabels = eff.tags.map((t) => TAG_LABELS[t] ?? t);
        const matchedIds: string[] = [];
        const hasEachTag = eff.tags.every((t) => {
          const hit = player.animals.filter((a) => getAnimalDef(a.animalId).tags.includes(t));
          for (const a of hit) {
            if (!matchedIds.includes(a.animalId)) matchedIds.push(a.animalId);
          }
          return hit.length > 0;
        });
        if (hasEachTag) {
          this.grantChanceReward(state, player, eff.amount, `奇遇卡【${card.title}】`, fateBondNotes);
          cashDelta = eff.amount;
          matchedAnimalsInfo = {
            label: `✅ 已凑齐【${tagLabels.join(' + ')}】全能编队（${matchedIds.length} 只代表）`,
            animalIds: matchedIds,
            tone: 'good',
          };
          outcomeText = `双栖联动达成！拥有【${tagLabels.join(' + ')}】动物（${formatNamesPreview(matchedIds)}），荣获 +${eff.amount} 金币！`;
        } else if (eff.fallbackAmount && eff.fallbackAmount > 0) {
          this.grantChanceReward(state, player, eff.fallbackAmount, `奇遇卡【${card.title}】鼓励奖`, fateBondNotes);
          cashDelta = eff.fallbackAmount;
          matchedAnimalsInfo = {
            label: `📋 尚未凑齐【${tagLabels.join(' + ')}】`,
            animalIds: matchedIds,
            tone: matchedIds.length > 0 ? 'neutral' : 'bad',
          };
          outcomeText = `暂未凑齐【${tagLabels.join(' + ')}】组合，发放鼓励奖 +${eff.fallbackAmount} 金币！`;
        } else {
          matchedAnimalsInfo = {
            label: `❌ 尚未凑齐【${tagLabels.join(' + ')}】`,
            animalIds: matchedIds,
            tone: 'bad',
          };
          outcomeText = `暂未凑齐【${tagLabels.join(' + ')}】组合，未能领奖。`;
        }
        break;
      }

      case 'bonus_per_unique_biome': {
        const biomeCounts = getPlayerBiomeCounts(player.animals);
        const activeBiomes = (Object.entries(biomeCounts) as Array<[keyof typeof biomeCounts, number]>)
          .filter(([, cnt]) => cnt > 0)
          .map(([b]) => b);
        const count = activeBiomes.length;
        const raw = count * eff.amountPerBiome;
        const total = eff.maxCap ? Math.min(raw, eff.maxCap) : raw;
        if (total > 0) {
          this.grantChanceReward(state, player, total, `奇遇卡【${card.title}】`, fateBondNotes);
          cashDelta = total;
          const biomeNames = activeBiomes.map((b) => BIOME_SHORT_LABELS[b] ?? b).join('·');
          // 每个已解锁生态取代表动物用于展示
          const repIds: string[] = [];
          for (const b of activeBiomes) {
            const first = player.animals.find((a) => getAnimalDef(a.animalId).biome === b);
            if (first) repIds.push(first.animalId);
          }
          matchedAnimalsInfo = {
            label: `🌿 已解锁 ${count} 种生态地形（${biomeNames}）`,
            animalIds: repIds,
            tone: 'good',
          };
          outcomeText = `生物多样性达标！集齐 ${count} 种生态地形（${biomeNames}），获赏 +${total} 金币！`;
        } else {
          matchedAnimalsInfo = {
            label: '📋 名下暂无任何生态动物',
            animalIds: [],
            tone: 'neutral',
          };
          outcomeText = '名下暂无动物，本次未能领到生态多样性奖。';
        }
        break;
      }

      case 'bonus_if_price_tier': {
        const minHigh = eff.minHighPrice ?? 800;
        const maxLow = eff.maxLowPrice ?? 380;
        const minCnt = eff.minCount ?? 1;
        const highAnimals = player.animals.filter((a) => getAnimalDef(a.animalId).attack >= minHigh);
        const lowAnimals = player.animals.filter((a) => getAnimalDef(a.animalId).attack <= maxLow);
        let matched = false;
        let showIds: string[] = [];
        let tierDesc = '';
        if (eff.tier === 'high') {
          matched = highAnimals.length >= minCnt;
          showIds = highAnimals.map((a) => a.animalId);
          tierDesc = `高阶强兽（战力 ≥${minHigh}，需 ${minCnt} 只）`;
        } else if (eff.tier === 'low') {
          matched = lowAnimals.length >= minCnt;
          showIds = lowAnimals.map((a) => a.animalId);
          tierDesc = `亲民萌宠（战力 ≤${maxLow}，需 ${minCnt} 只）`;
        } else {
          matched = highAnimals.length >= 1 && lowAnimals.length >= 1;
          showIds = [
            ...(highAnimals[0] ? [highAnimals[0].animalId] : []),
            ...(lowAnimals[0] ? [lowAnimals[0].animalId] : []),
          ];
          tierDesc = `强弱反差组合（≥${minHigh} 与 ≤${maxLow} 各 1 只）`;
        }

        if (matched) {
          this.grantChanceReward(state, player, eff.amount, `奇遇卡【${card.title}】`, fateBondNotes);
          cashDelta = eff.amount;
          matchedAnimalsInfo = {
            label: `✅ 达成【${tierDesc}】`,
            animalIds: showIds,
            tone: 'good',
          };
          outcomeText = `阵容构筑达标！拥有${tierDesc}（${formatNamesPreview(showIds)}），荣获 +${eff.amount} 金币！`;
        } else if (eff.fallbackAmount && eff.fallbackAmount > 0) {
          this.grantChanceReward(state, player, eff.fallbackAmount, `奇遇卡【${card.title}】补贴`, fateBondNotes);
          cashDelta = eff.fallbackAmount;
          matchedAnimalsInfo = {
            label: `📋 未达标【${tierDesc}】`,
            animalIds: showIds,
            tone: showIds.length > 0 ? 'neutral' : 'bad',
          };
          outcomeText = `暂未满足${tierDesc}，改发鼓励补贴 +${eff.fallbackAmount} 金币！`;
        } else {
          matchedAnimalsInfo = {
            label: `❌ 未达标【${tierDesc}】`,
            animalIds: showIds,
            tone: 'bad',
          };
          outcomeText = `暂未满足${tierDesc}，未能领奖。`;
        }
        break;
      }

      case 'bonus_weather_or_biome': {
        const curNode = this.getStateNode(state, player.position);
        const weatherMeta = activeWeatherId ? ECO_WEATHER_META[activeWeatherId] : null;
        const matchedIds = weatherMeta
          ? player.animals
              .filter((a) =>
                getAnimalDef(a.animalId).tags.some((t) => weatherMeta.benefitedTags.includes(t))
              )
              .map((a) => a.animalId)
          : player.animals
              .filter((a) => getAnimalDef(a.animalId).biome === curNode.biome)
              .map((a) => a.animalId);
        const envLabel = weatherMeta
          ? `${weatherMeta.emoji} ${weatherMeta.name}受益标签`
          : `🌍 当前所在【${BIOME_SHORT_LABELS[curNode.biome] ?? curNode.biome}】地形`;

        if (eff.mode === 'cash') {
          if (matchedIds.length > 0) {
            this.grantChanceReward(state, player, eff.amount, `奇遇卡【${card.title}】`, fateBondNotes);
            cashDelta = eff.amount;
            matchedAnimalsInfo = {
              label: `✅ 契合${envLabel}的动物（${matchedIds.length} 只）`,
              animalIds: matchedIds,
              tone: 'good',
            };
            outcomeText = `天时地利大顺！拥有契合${envLabel}的动物（${formatNamesPreview(matchedIds)}），获赏 +${eff.amount} 金币！`;
          } else {
            this.grantChanceReward(state, player, eff.fallbackAmount, `奇遇卡【${card.title}】补贴`, fateBondNotes);
            cashDelta = eff.fallbackAmount;
            matchedAnimalsInfo = {
              label: `📋 暂无契合${envLabel}的动物`,
              animalIds: [],
              tone: 'neutral',
            };
            outcomeText = `暂无契合${envLabel}的动物，发放探险补贴 +${eff.fallbackAmount} 金币！`;
          }
        } else {
          const riding = player.ridingAnimalId
            ? player.animals.find((a) => a.instanceId === player.ridingAnimalId)
            : undefined;
          const rDef = riding ? getAnimalDef(riding.animalId) : null;
          if (matchedIds.length > 0 && riding && rDef) {
            const prevPower = this.getAnimalPower(riding);
            riding.bonusAttack += eff.amount;
            const newPower = this.getAnimalPower(riding);
            pendingPowerUp = {
              animalId: riding.animalId,
              animalName: rDef.name,
              delta: eff.amount,
              prevPower,
              newPower,
              sourceLabel: card.title,
            };
            matchedAnimalsInfo = {
              label: `⚔️ 契合${envLabel}，强化当前坐骑`,
              animalIds: [riding.animalId],
              tone: 'good',
            };
            outcomeText = `顺应${envLabel}！当前坐骑【${rDef.name}】攻击力永久 +${eff.amount}（当前战力 ${newPower}）！`;
          } else {
            this.grantChanceReward(state, player, eff.fallbackAmount, `奇遇卡【${card.title}】补贴`, fateBondNotes);
            cashDelta = eff.fallbackAmount;
            matchedAnimalsInfo = riding
              ? {
                  label: `📋 未同时满足${envLabel}与骑行条件`,
                  animalIds: [riding.animalId],
                  tone: 'neutral',
                }
              : {
                  label: `📋 暂未满足强化条件（${envLabel}）`,
                  animalIds: [],
                  tone: 'neutral',
                };
            outcomeText = `暂未满足${envLabel}御兽强化条件，改发 +${eff.fallbackAmount} 金币战备补助！`;
          }
        }
        break;
      }

      case 'bonus_catch_up': {
        const activePlayers = state.players.filter((p) => !p.bankrupt);
        if (eff.mode === 'animal_lag') {
          const maxAnimals = Math.max(0, ...activePlayers.map((p) => p.animals.length));
          const avgAnimals =
            activePlayers.length > 0
              ? activePlayers.reduce((s, p) => s + p.animals.length, 0) / activePlayers.length
              : 0;
          const isLagging = player.animals.length < maxAnimals && player.animals.length <= avgAnimals;
          if (isLagging) {
            this.grantChanceReward(state, player, eff.rewardAmount, `奇遇卡【${card.title}】`, fateBondNotes);
            cashDelta = eff.rewardAmount;
            if (eff.bonusHalfCoupon) {
              player.halfPriceBuyCharges = (player.halfPriceBuyCharges ?? 0) + 1;
            }
            outcomeText = eff.bonusHalfCoupon
              ? `后起之秀！触发驯兽追赶扶持，获得 1 张【半价驯兽券】+ ${eff.rewardAmount} 金币！`
              : `触发追赶扶持，获发 +${eff.rewardAmount} 金币！`;
          } else {
            this.grantChanceReward(state, player, eff.fallbackAmount, `奇遇卡【${card.title}】分红`, fateBondNotes);
            cashDelta = eff.fallbackAmount;
            outcomeText = `你当前阵容已领先或齐平均值，获发巡馆分红 +${eff.fallbackAmount} 金币！`;
          }
        } else {
          const avgCash =
            activePlayers.length > 0
              ? activePlayers.reduce((s, p) => s + p.cash, 0) / activePlayers.length
              : 0;
          if (player.cash < avgCash) {
            this.grantChanceReward(state, player, eff.rewardAmount, `奇遇卡【${card.title}】`, fateBondNotes);
            cashDelta = eff.rewardAmount;
            outcomeText = `雪中送炭！你当前现金低于全场均值，立刻获拨 +${eff.rewardAmount} 金币周转金！`;
          } else {
            this.grantChanceReward(state, player, eff.fallbackAmount, `奇遇卡【${card.title}】红利`, fateBondNotes);
            cashDelta = eff.fallbackAmount;
            outcomeText = `你当前现金高于全场均值，获发稳健经营红利 +${eff.fallbackAmount} 金币！`;
          }
        }
        break;
      }

      case 'bonus_dice_gamble': {
        const dice = Math.min(6, Math.max(1, Math.floor(this.rng() * 6) + 1));
        let gain = 0;
        if (eff.perPoint) {
          const crit = dice === 6 ? (eff.critSixBonus ?? 0) : 0;
          gain = dice * eff.perPoint + crit;
          this.grantChanceReward(state, player, gain, `奇遇卡【${card.title}】`, fateBondNotes);
          cashDelta = gain;
          outcomeText =
            crit > 0
              ? `🎲 命运骰狂飙掷出 6 点大暴击！狂揽 +${gain} 金币（含满点暴击 +${crit}）！`
              : `🎲 命运骰掷出 ${dice} 点，立即获得 +${gain} 金币奖金！`;
        } else {
          const highMin = eff.highMinDice ?? 4;
          const isHigh = dice >= highMin;
          gain = isHigh ? (eff.highAmount ?? 900) : (eff.lowAmount ?? 200);
          this.grantChanceReward(state, player, gain, `奇遇卡【${card.title}】`, fateBondNotes);
          cashDelta = gain;
          outcomeText = isHigh
            ? `🎲 幸运开箱掷出 ${dice} 点（≥${highMin}）！恭喜开启大奖 +${gain} 金币！`
            : `🎲 开箱掷出 ${dice} 点，获得保底鼓励红包 +${gain} 金币！`;
        }
        break;
      }

      case 'buff_riding_attack': {
        const riding = player.ridingAnimalId
          ? player.animals.find((a) => a.instanceId === player.ridingAnimalId)
          : undefined;
        const rDef = riding ? getAnimalDef(riding.animalId) : null;
        const tagOk = !eff.requiredTag || (rDef ? rDef.tags.includes(eff.requiredTag) : false);
        if (riding && rDef && tagOk) {
          const prevPower = this.getAnimalPower(riding);
          riding.bonusAttack += eff.amount;
          const newPower = this.getAnimalPower(riding);
          pendingPowerUp = {
            animalId: riding.animalId,
            animalName: rDef.name,
            delta: eff.amount,
            prevPower,
            newPower,
            sourceLabel: card.title,
          };
          matchedAnimalsInfo = {
            label: `⚔️ 本次强化的当前坐骑`,
            animalIds: [riding.animalId],
            tone: 'good',
          };
          outcomeText = `【${rDef.name}】获得神力灌注！攻击力永久 +${eff.amount}（当前战力 ${newPower}）！`;
        } else {
          const fallback = 200;
          this.grantChanceReward(state, player, fallback, `奇遇卡【${card.title}】补助`, fateBondNotes);
          cashDelta = fallback;
          const reqName = eff.requiredTag ? `【${TAG_LABELS[eff.requiredTag] ?? eff.requiredTag}】` : '';
          matchedAnimalsInfo = riding
            ? {
                label: `🐎 当前坐骑未满足${reqName}条件`,
                animalIds: [riding.animalId],
                tone: 'neutral',
              }
            : {
                label: `❌ 当前未骑行任何坐骑`,
                animalIds: [],
                tone: 'neutral',
              };
          outcomeText = riding
            ? `当前坐骑不符合${reqName}强化条件，改发 +${fallback} 金币补助！`
            : `当前未骑行动物，改发 +${fallback} 金币强化基金！`;
        }
        break;
      }

      case 'bonus_per_tag': {
        const matchedIds = player.animals
          .filter((a) => getAnimalDef(a.animalId).tags.includes(eff.tag))
          .map((a) => a.animalId);
        const count = matchedIds.length;
        const tagLabel = TAG_LABELS[eff.tag] ?? eff.tag;
        const raw = count * eff.amountPerAnimal;
        const total = eff.maxCap ? Math.min(raw, eff.maxCap) : raw;
        if (total > 0) {
          this.grantChanceReward(state, player, total, `奇遇卡【${card.title}】`, fateBondNotes);
          cashDelta = total;
          matchedAnimalsInfo = {
            label: `💰 符合【${tagLabel}】的发奖动物（共 ${count} 只）`,
            animalIds: matchedIds,
            tone: 'good',
          };
          outcomeText = `共拥有 ${count} 只【${tagLabel}】动物（${formatNamesPreview(matchedIds)}），获得 +${total} 金币！`;
        } else {
          matchedAnimalsInfo = {
            label: `❌ 你当前名下暂无【${tagLabel}】动物`,
            animalIds: [],
            tone: 'bad',
          };
          outcomeText = `名下暂无【${tagLabel}】标签动物，奖励为 0。`;
        }
        break;
      }

      case 'bonus_per_animal': {
        const count = player.animals.length;
        const raw = count * eff.amountPerAnimal;
        const total = eff.maxCap ? Math.min(raw, eff.maxCap) : raw;
        if (total > 0) {
          this.grantChanceReward(state, player, total, `奇遇卡【${card.title}】`, fateBondNotes);
          cashDelta = total;
          matchedAnimalsInfo = {
            label: `🎁 旗下参与分红的动物（共 ${count} 只）`,
            animalIds: player.animals.map((a) => a.animalId),
            tone: 'good',
          };
          outcomeText = `名下共 ${count} 只动物，发放分红 +${total} 金币！`;
        } else {
          matchedAnimalsInfo = {
            label: '📋 当前名下暂无动物',
            animalIds: [],
            tone: 'neutral',
          };
          outcomeText = '当前名下暂无动物，未领到分红。';
        }
        break;
      }

      case 'bonus_if_has_category': {
        const matchedIds = player.animals
          .filter((a) => getAnimalDef(a.animalId).category === eff.category)
          .map((a) => a.animalId);
        const catLabel = CATEGORY_LABELS[eff.category] ?? eff.category;
        if (matchedIds.length > 0) {
          this.grantChanceReward(state, player, eff.amount, `奇遇卡【${card.title}】`, fateBondNotes);
          cashDelta = eff.amount;
          matchedAnimalsInfo = {
            label: `✅ 符合【${catLabel}】分类的动物（共 ${matchedIds.length} 只）`,
            animalIds: matchedIds,
            tone: 'good',
          };
          outcomeText = `图鉴达标！拥有【${catLabel}】（${formatNamesPreview(matchedIds)}），获得 +${eff.amount} 金币！`;
        } else {
          matchedAnimalsInfo = {
            label: `❌ 你当前名下暂无【${catLabel}】动物`,
            animalIds: [],
            tone: 'bad',
          };
          outcomeText = `名下暂无【${catLabel}】动物，无事发生。`;
        }
        break;
      }

      case 'bonus_flat': {
        this.grantChanceReward(state, player, eff.amount, `奇遇卡【${card.title}】`, fateBondNotes);
        cashDelta = eff.amount;
        outcomeText = `获得意外之喜 +${eff.amount} 金币！`;
        break;
      }

      case 'penalty_if_missing_tag': {
        const matchedIds = player.animals
          .filter((a) => getAnimalDef(a.animalId).tags.includes(eff.tag))
          .map((a) => a.animalId);
        const tagLabel = TAG_LABELS[eff.tag] ?? eff.tag;
        if (matchedIds.length > 0) {
          matchedAnimalsInfo = {
            label: `🛡️ 助你成功化解危机的【${tagLabel}】动物（${matchedIds.length} 只）`,
            animalIds: matchedIds,
            tone: 'good',
          };
          outcomeText = `凭借【${tagLabel}】动物（${formatNamesPreview(matchedIds)}）的帮助成功化解危机，免于罚款！`;
        } else {
          cashDelta = -eff.amount;
          matchedAnimalsInfo = {
            label:
              player.animals.length > 0
                ? `❌ 名下 ${player.animals.length} 只动物均不含【${tagLabel}】，无法抵御`
                : `❌ 你尚未收服任何【${tagLabel}】动物`,
            animalIds: player.animals.map((a) => a.animalId),
            tone: 'bad',
          };
          outcomeText = `缺少【${tagLabel}】能力动物，需扣除 ${eff.amount} 金币！`;
        }
        break;
      }

      case 'penalty_if_missing_any_tag': {
        const matchedIds = player.animals
          .filter((a) => {
            const tags = getAnimalDef(a.animalId).tags;
            return eff.tags.some((t) => tags.includes(t));
          })
          .map((a) => a.animalId);
        const tagLabels = eff.tags.map((t) => TAG_LABELS[t] ?? t).join(' / ');
        if (matchedIds.length > 0) {
          matchedAnimalsInfo = {
            label: `🛡️ 助你化解危机的【${tagLabels}】动物（${matchedIds.length} 只）`,
            animalIds: matchedIds,
            tone: 'good',
          };
          outcomeText = `凭借【${tagLabels}】动物（${formatNamesPreview(matchedIds)}）的帮助成功脱险，免于罚款！`;
        } else {
          cashDelta = -eff.amount;
          matchedAnimalsInfo = {
            label:
              player.animals.length > 0
                ? `❌ 名下动物均不含【${tagLabels}】，无法抵御`
                : `❌ 你尚未收服任何【${tagLabels}】动物`,
            animalIds: player.animals.map((a) => a.animalId),
            tone: 'bad',
          };
          outcomeText = `缺少【${tagLabels}】任意能力动物，需扣除 ${eff.amount} 金币！`;
        }
        break;
      }

      case 'penalty_monoculture': {
        const total = player.animals.length;
        if (total < eff.minAnimals) {
          matchedAnimalsInfo = {
            label: `🛡️ 名下动物不足 ${eff.minAnimals} 只，免缴生态调节费`,
            animalIds: player.animals.map((a) => a.animalId),
            tone: 'good',
          };
          outcomeText = `目前名下仅 ${total} 只动物，结构尚轻，免缴生态平衡调节费！`;
        } else {
          const biomeCounts = getPlayerBiomeCounts(player.animals);
          const entries = (Object.entries(biomeCounts) as Array<[keyof typeof biomeCounts, number]>)
            .sort((a, b) => b[1] - a[1]);
          const [topBiome, topCount] = entries[0];
          if (topCount * 2 > total) {
            cashDelta = -eff.amount;
            const bName = BIOME_SHORT_LABELS[topBiome] ?? topBiome;
            matchedAnimalsInfo = {
              label: `⚠️ 【${bName}】生态过度集中（${topCount}/${total} 只）`,
              animalIds: player.animals
                .filter((a) => getAnimalDef(a.animalId).biome === topBiome)
                .map((a) => a.animalId),
              tone: 'bad',
            };
            outcomeText = `旗下 ${total} 只动物中有 ${topCount} 只集中在【${bName}】生态，缴纳生态平衡调节费 ${eff.amount} 金币！`;
          } else {
            matchedAnimalsInfo = {
              label: `🌿 各生态均衡发展，成功免缴调节费`,
              animalIds: [],
              tone: 'good',
            };
            outcomeText = '你的动物园生态分布均衡多元，顺利通过环保审查，免缴调节费！';
          }
        }
        break;
      }

      case 'penalty_per_animal': {
        const cost = player.animals.length * eff.amountPerAnimal;
        if (cost > 0) {
          cashDelta = -cost;
          matchedAnimalsInfo = {
            label: `💸 需按只缴费的旗下动物（共 ${player.animals.length} 只）`,
            animalIds: player.animals.map((a) => a.animalId),
            tone: 'bad',
          };
          outcomeText = `共饲养 ${player.animals.length} 只动物，需缴纳 ${cost} 金币费用！`;
        } else {
          matchedAnimalsInfo = {
            label: '🛡️ 名下暂无动物，免缴任何费用',
            animalIds: [],
            tone: 'good',
          };
          outcomeText = '你还没有动物，免缴任何费用！';
        }
        break;
      }

      case 'penalty_flat': {
        cashDelta = -eff.amount;
        outcomeText = `需缴纳 ${eff.amount} 金币罚金！`;
        break;
      }

      case 'penalty_cash_percent': {
        const ratioBase = this.getEffectiveCashForRatio(state, player);
        const raw = Math.floor((ratioBase * eff.percent) / 100);
        const owe = Math.max(eff.minAmount ?? 150, raw);
        cashDelta = -owe;
        outcomeText = this.isSharedWalletMode(state)
          ? `遭遇重税风暴！按队库人均基数（${ratioBase}）的 ${eff.percent}% 缴纳 ${owe} 金币重税！`
          : `遭遇重税风暴！需按当前现金 ${eff.percent}% 缴纳 ${owe} 金币重税！`;
        break;
      }

      case 'debuff_riding_attack': {
        const riding = player.ridingAnimalId
          ? player.animals.find((a) => a.instanceId === player.ridingAnimalId)
          : undefined;
        const rDef = riding ? getAnimalDef(riding.animalId) : null;
        if (riding && rDef) {
          const prevPow = this.getAnimalPower(riding);
          const actualDrop = Math.max(0, Math.min(eff.amount, prevPow - 100));
          riding.bonusAttack -= actualDrop;
          const nextPow = this.getAnimalPower(riding);
          if (actualDrop > 0) {
            pendingPowerUp = {
              animalId: riding.animalId,
              animalName: rDef.name,
              delta: -actualDrop,
              prevPower: prevPow,
              newPower: nextPow,
              sourceLabel: card.title,
            };
          }
          matchedAnimalsInfo = {
            label: '🐎 受影响的当前骑行动物',
            animalIds: [riding.animalId],
            tone: 'bad',
          };
          outcomeText =
            actualDrop > 0
              ? `糟糕！【${rDef.name}】受到暗伤，攻击力永久 -${actualDrop}（当前战力 ${nextPow}）！`
              : `【${rDef.name}】战力已处于保底线 ${nextPow}，险险保住最后力量！`;
        } else {
          cashDelta = -200;
          matchedAnimalsInfo = {
            label: '📋 当前未骑行任何动物',
            animalIds: [],
            tone: 'bad',
          };
          outcomeText = '当前未骑行动物，改缴 200 金币应急医疗费！';
        }
        break;
      }

      case 'self_to_loop': {
        pendingFlyToTileId = 'branch_c2_1';
        outcomeText = '😈 时空裂隙开启！确认后你将直接堕入【南境魔鬼转盘】内兜圈！';
        break;
      }

      case 'collect_word': {
        const setDef = WORD_SET_MAP[eff.setId];
        const char = eff.char ?? this.pickMissingWordChar(state, player, setDef);
        collectedChar = char;
        const res = this.applyCollectedWordChar(state, player, setDef, char, fateBondNotes);
        if (res.completed) {
          cashDelta = res.playerReward;
          completedSetName = setDef.name;
          completedSetReward = res.playerReward;
          outcomeText = res.allyName
            ? `抽中「${char}」字，与队友 ${res.allyName} 共享集齐【${setDef.name}】！奖金平分，你获得 +${res.playerReward} 金币（队友同步 +${res.allyReward}）！`
            : `抽中「${char}」字，成功集齐【${setDef.name}】全部字牌！立即狂揽 +${res.playerReward} 金币！`;
        } else {
          const teamNote = res.allyName ? '（队内共享进度）' : '';
          outcomeText = `抽中字牌「${char}」！当前【${setDef.name}】进度${teamNote}：${res.sharedProgressCount}/${setDef.chars.length}`;
        }
        break;
      }

      case 'collect_word_multi': {
        // 若未指定 setId，智能锁定当前剩余缺口最少且有进度的套装（固定组队下按队内共享并集计算）
        const allyForWord = this.getTeammate(state, player, true);
        const countOwnedShared = (setId: string) => {
          const myArr = player.wordProgress[setId] ?? [];
          if (!allyForWord) return myArr.length;
          const allyArr = allyForWord.wordProgress[setId] ?? [];
          return new Set([...myArr, ...allyArr]).size;
        };
        const targetSetDef = eff.setId
          ? WORD_SET_MAP[eff.setId]
          : [...WORD_SETS].sort((a, b) => {
              const ownedA = countOwnedShared(a.id);
              const ownedB = countOwnedShared(b.id);
              const missA = a.chars.length - ownedA;
              const missB = b.chars.length - ownedB;
              if (missA !== missB) return missA - missB;
              if (ownedA !== ownedB) return ownedB - ownedA;
              return b.reward - a.reward;
            })[0];
        const drawnChars: string[] = [];
        let totalPlayerReward = 0;
        let totalAllyReward = 0;
        let lastSharedCount = countOwnedShared(targetSetDef.id);
        let sharedAllyName: string | undefined;

        for (let i = 0; i < eff.count; i++) {
          const char = this.pickMissingWordChar(state, player, targetSetDef);
          drawnChars.push(char);
          const res = this.applyCollectedWordChar(state, player, targetSetDef, char, fateBondNotes);
          lastSharedCount = res.sharedProgressCount;
          if (res.allyName) sharedAllyName = res.allyName;
          if (res.completed) {
            totalPlayerReward += res.playerReward;
            totalAllyReward += res.allyReward;
            completedSetName = targetSetDef.name;
            completedSetReward = (completedSetReward ?? 0) + res.playerReward;
          }
        }
        collectedChar = drawnChars.join('、');
        cashDelta = totalPlayerReward;
        if (totalPlayerReward > 0) {
          outcomeText = sharedAllyName
            ? `连抽「${drawnChars.join('」「')}」字牌并与队友 ${sharedAllyName} 共享集齐【${targetSetDef.name}】！平分奖金你获 +${totalPlayerReward} 金币（队友同步 +${totalAllyReward}）！`
            : `连抽「${drawnChars.join('」「')}」字牌并成功集齐【${targetSetDef.name}】！狂揽 +${totalPlayerReward} 金币！`;
        } else {
          const teamNote = sharedAllyName ? '（队内共享进度）' : '';
          outcomeText = `连抽字牌「${drawnChars.join('」「')}」！当前【${targetSetDef.name}】进度${teamNote}：${lastSharedCount}/${targetSetDef.chars.length}`;
        }
        break;
      }

      case 'collect_word_all_sets': {
        const countPerSet = Math.max(1, eff.countPerSet ?? 1);
        const drawnSummary: string[] = [];
        const completedNames: string[] = [];
        let totalPlayerReward = 0;
        let totalAllyReward = 0;
        let sharedAllyName: string | undefined;

        for (const ws of WORD_SETS) {
          const setDrawn: string[] = [];
          let lastCount = 0;
          for (let i = 0; i < countPerSet; i++) {
            const char = this.pickMissingWordChar(state, player, ws);
            setDrawn.push(char);
            const res = this.applyCollectedWordChar(state, player, ws, char, fateBondNotes);
            lastCount = res.sharedProgressCount;
            if (res.allyName) sharedAllyName = res.allyName;
            if (res.completed) {
              totalPlayerReward += res.playerReward;
              totalAllyReward += res.allyReward;
              completedNames.push(ws.name);
              completedSetReward = (completedSetReward ?? 0) + res.playerReward;
            }
          }
          drawnSummary.push(`${ws.name}「${setDrawn.join('')}」(${lastCount}/${ws.chars.length})`);
        }

        collectedChar = drawnSummary.join(' · ');
        cashDelta = totalPlayerReward;
        if (completedNames.length > 0) {
          completedSetName = completedNames.join(' & ');
          outcomeText = sharedAllyName
            ? `双线聚字！${drawnSummary.join('，')}，与队友 ${sharedAllyName} 共享集齐【${completedSetName}】平分奖金你获 +${totalPlayerReward} 金币（队友同步 +${totalAllyReward}）！`
            : `双线聚字！${drawnSummary.join('，')}，成功集齐【${completedSetName}】狂揽 +${totalPlayerReward} 金币！`;
        } else {
          outcomeText = `双线聚字！获得 ${drawnSummary.join('、')}！`;
        }
        break;
      }

      case 'each_player_gives_you': {
        const isShared = this.isSharedWalletMode(state);
        const others = state.players.filter(
          (p) =>
            p.id !== player.id &&
            this.isActiveOnBoard(p) &&
            (!isShared || !this.isTeammate(state, player, p))
        );
        let gained = 0;
        for (const other of others) {
          const paid = Math.min(other.cash, eff.amount);
          this.changeCash(other, -paid, `随份子给 ${player.name}（${card.title}）`);
          this.changeCash(player, paid, `收到 ${other.name} 礼金（${card.title}）`);
          gained += paid;
        }
        cashDelta = gained;
        outcomeText =
          others.length > 0
            ? `${isShared ? '其他队伍 ' : '其他 '}${others.length} 位在场${isShared ? '对手' : '玩家'}为你送上礼金，共收到 +${gained} 金币！`
            : '场上暂无其他活跃对手。';
        break;
      }

      case 'you_give_each_player': {
        const isShared = this.isSharedWalletMode(state);
        const others = state.players.filter(
          (p) =>
            p.id !== player.id &&
            this.isActiveOnBoard(p) &&
            (!isShared || !this.isTeammate(state, player, p))
        );
        const totalNeed = others.length * eff.amount;
        if (others.length === 0) {
          outcomeText = '场上暂无其他活跃玩家。';
        } else if (player.cash >= totalNeed) {
          this.changeCash(player, -totalNeed, `请客派发红包（${card.title}）`);
          for (const other of others) {
            this.changeCash(other, eff.amount, `收到 ${player.name} 红包（${card.title}）`);
          }
          cashDelta = -totalNeed;
          cashLossAlreadyApplied = true;
          outcomeText = `已向其他 ${others.length} 位在场${isShared ? '对手' : '玩家'}各支付 ${eff.amount} 金币（共 -${totalNeed}）。`;
        } else {
          cashDelta = -totalNeed;
          cashLossAlreadyApplied = true;
          needsDebtSettle = true;
          splitCreditorIds = others.map((o) => o.id);
          outcomeText = `需支付其他 ${others.length} 位在场${isShared ? '对手' : '玩家'}共 ${totalNeed} 金币（当前现金不足，确认后需变卖抵债）！`;
        }
        break;
      }

      case 'steal_from_richest': {
        const isShared = this.isSharedWalletMode(state);
        const others = state.players.filter(
          (p) =>
            p.id !== player.id &&
            this.isActiveOnBoard(p) &&
            (!isShared || !this.isTeammate(state, player, p))
        );
        const myEffective = this.getEffectiveCashForRatio(state, player);
        const maxEffective = Math.max(0, ...others.map((o) => this.getEffectiveCashForRatio(state, o)));
        const richest = others.find((o) => this.getEffectiveCashForRatio(state, o) === maxEffective);
        if (!richest || myEffective >= maxEffective) {
          outcomeText = isShared
            ? '你所在队伍的人均现金已居首位（或无人超过你），未征收资金。'
            : '你已经是场上首富（或无人现金超过你），未征收资金。';
        } else {
          const taken = Math.min(richest.cash, eff.amount);
          this.changeCash(richest, -taken, `被 ${player.name} 征收资金（${card.title}）`);
          this.changeCash(player, taken, `向首富 ${richest.name} 征税（${card.title}）`);
          cashDelta = taken;
          outcomeText = `向${isShared ? '人均现金最多队的 ' : '现金最多的 '}${richest.name} 征收了 ${taken} 金币！`;
          if (taken > 0) {
            pendingCashRaid = {
              victimId: richest.id,
              victimName: richest.name,
              victimEmoji: richest.avatarEmoji,
              victimAvatarImage: richest.avatarImage,
              victimColor: richest.color,
              amount: taken,
              victimCashAfter: richest.cash,
              raiderCashAfter: player.cash,
              sourceLabel: card.title,
            };
          }
        }
        break;
      }

      case 'all_players_bonus': {
        for (const p of state.players) {
          if (this.isActiveOnBoard(p)) this.changeCash(p, eff.amount, `奇遇卡【${card.title}】`);
        }
        cashDelta = eff.amount;
        outcomeText = `全员普惠！所有在场未入狱玩家每人获得 +${eff.amount} 金币！`;
        break;
      }

      case 'swap_position_random': {
        const others = this.getActiveOpponents(state, player);
        if (others.length === 0) {
          outcomeText = '场上暂无可换位对手。';
        } else {
          const target = others[Math.floor(this.rng() * others.length)];
          pendingSwapRandomTargetId = target.id;
          const targetTileName = this.getStateNode(state, target.position).name;
          outcomeText = `时空置换就绪！确认后将与 ${target.name} 互换位置（对方当前位于【${targetTileName}】）！`;
        }
        break;
      }

      case 'goto_jail': {
        const rawTurns = state.config.jailTurns ?? 3;
        const turns =
          player.lordTalent === 'jail_breaker' ? Math.max(1, rawTurns - 1) : rawTurns;
        outcomeText =
          turns < rawTurns
            ? `不妙！你将被随机押送至【北境/南境收容监狱】，停止行动 ${turns} 回合（🗝️ 越狱惯犯减刑 1 轮）！`
            : `不妙！你将被随机押送至【北境/南境收容监狱】，停止行动 ${turns} 回合！`;
        break;
      }

      case 'gain_jail_card': {
        player.jailFreeCards += 1;
        outcomeText = `幸运！获得 1 张【出狱券】（当前持有 ${player.jailFreeCards} 张），被关或他人在狱时可使用或出售 500 金币！`;
        break;
      }

      case 'move_steps': {
        outcomeText =
          eff.delta > 0
            ? `精力充沛！确认后立即向前疾行 ${eff.delta} 格！`
            : `脚下一滑！确认后将后退 ${Math.abs(eff.delta)} 格！`;
        break;
      }

      case 'trigger_star': {
        const starDescMap: Record<string, string> = {
          red: '🔴 红星擂台（挑对手动物决斗）',
          green: '🟢 绿星祝福（骑行动物攻击 +200）',
          blue: '🔵 蓝星疾风（免费收服或夺取前方最近 1 只）',
          yellow: '🟡 黄星契约（半价购入或夺取后方最近 1 只）',
          black: '⚫ 黑星换乘（自由更换骑行坐骑）',
        };
        outcomeText = `星辰之力降临！确认后立即触发【${starDescMap[eff.starColor] ?? eff.starColor}】！`;
        break;
      }

      case 'fly_to_animal': {
        const allAnimalTiles = (state.mapNodes ?? MAP_NODES).filter(
          (n) => n.type === 'animal' && state.board[n.id]?.animalId
        );
        const preferred = allAnimalTiles.filter((n) => {
          const def = getAnimalDef(state.board[n.id].animalId!);
          return def.attack <= eff.maxPrice && n.id !== player.position;
        });
        const candidates =
          preferred.length > 0
            ? preferred
            : allAnimalTiles.filter((n) => n.id !== player.position);

        let targetNode = candidates[0];
        if (eff.cornerNodeId && candidates.length > 0) {
          const corner = this.getStateNode(state, eff.cornerNodeId);
          const sorted = [...candidates].sort((a, b) => {
            const da = Math.hypot(a.x - corner.x, a.y - corner.y);
            const db = Math.hypot(b.x - corner.x, b.y - corner.y);
            return da - db;
          });
          const topPool = sorted.slice(0, Math.min(2, sorted.length));
          targetNode = topPool[Math.floor(this.rng() * topPool.length)];
        } else if (candidates.length > 0) {
          targetNode = candidates[Math.floor(this.rng() * candidates.length)];
        }

        if (targetNode) {
          pendingFlyToTileId = targetNode.id;
          const tileState = state.board[targetNode.id];
          const aDef = getAnimalDef(tileState.animalId!);
          const owner = tileState.ownerId
            ? state.players.find((p) => p.id === tileState.ownerId)
            : null;
          if (!owner) {
            outcomeText = `✈️ 专机锁定【${eff.cornerLabel}】的「${aDef.name}」（价格 ${aDef.attack} · 无主空地）！确认后直飞落地可立即购买！`;
          } else if (owner.id === player.id) {
            outcomeText = `✈️ 专机锁定【${eff.cornerLabel}】自家「${aDef.name}」！确认后直飞回巢休息！`;
          } else if (owner.jailTurnsLeft > 0) {
            outcomeText = `✈️ 专机锁定【${eff.cornerLabel}】的「${aDef.name}」（归属 ${owner.name} · 对方狱中免过路费）！确认后直飞落地免缴路费！`;
          } else {
            outcomeText = `✈️ 专机锁定【${eff.cornerLabel}】的「${aDef.name}」（归属 ${owner.name} · 过路费 ${aDef.defense}）！确认后直飞落地并支付过路费！`;
          }
        } else {
          outcomeText = '暂无可直飞的动物格，本轮平安度过。';
        }
        break;
      }

      case 'redistribute_wealth': {
        cashLossAlreadyApplied = true;
        const activePlayers = state.players.filter((p) => this.isActiveOnBoard(p));
        if (activePlayers.length <= 1) {
          outcomeText = '场上仅余一名活跃玩家，无需重新分配现金。';
          break;
        }
        if (this.isSharedWalletMode(state)) {
          // 联合金库模式下按队伍真实资金池汇总，避免将双人同步余额重复加倍
          const teamBuckets = new Map<
            TeamId,
            {
              teamId: TeamId;
              rep: PlayerState;
              members: PlayerState[];
              wallet: number;
              perCapita: number;
            }
          >();
          for (const p of activePlayers) {
            const tid = p.teamId ?? TEAM_IDS[0];
            const existing = teamBuckets.get(tid);
            if (!existing) {
              const wallet = state.teamWallets?.[tid] ?? p.cash;
              teamBuckets.set(tid, {
                teamId: tid,
                rep: p,
                members: [p],
                wallet,
                perCapita: wallet,
              });
            } else {
              if (p.id === player.id) existing.rep = p;
              existing.members.push(p);
            }
          }
          for (const b of teamBuckets.values()) {
            b.perCapita = Math.floor(b.wallet / Math.max(1, b.members.length));
          }
          const teams = [...teamBuckets.values()];
          if (eff.mode === 'average_all') {
            const totalRealCash = teams.reduce((sum, t) => sum + t.wallet, 0);
            const perCapita = Math.floor(totalRealCash / activePlayers.length);
            const rem = totalRealCash - perCapita * activePlayers.length;
            for (const t of teams) {
              const isActorTeam = t.teamId === player.teamId;
              const targetWallet = perCapita * t.members.length + (isActorTeam ? rem : 0);
              const diff = targetWallet - t.wallet;
              if (diff !== 0) {
                this.changeCash(t.rep, diff, `共同富裕洗牌（${card.title}）`);
              }
              if (isActorTeam) cashDelta = diff;
            }
            outcomeText = `均贫富完成！全场真实资金按人均约 ${perCapita} 金币重新分配给各队联合金库！`;
          } else {
            const sortedTeams = [...teams].sort((a, b) => b.perCapita - a.perCapita);
            const richestTeam = sortedTeams[0];
            const globalAvg =
              teams.reduce((sum, t) => sum + t.wallet, 0) / Math.max(1, activePlayers.length);
            const otherTeams = teams.filter((t) => t.teamId !== richestTeam.teamId);
            const poorTeams = otherTeams.filter((t) => t.perCapita < globalAvg);
            const targetTeams = poorTeams.length > 0 ? poorTeams : otherTeams;
            const shareRate = eff.shareRate ?? 0.3;
            const takeTotal = Math.floor(richestTeam.perCapita * shareRate);
            if (takeTotal <= 0 || targetTeams.length === 0) {
              outcomeText = '首富队人均资金过少，未能触发慈善分红。';
            } else {
              const perTeam = Math.floor(takeTotal / targetTeams.length);
              const actualOut = perTeam * targetTeams.length;
              if (actualOut > 0) {
                this.changeCash(
                  richestTeam.rep,
                  -actualOut,
                  `首富队慈善分红（${card.title}）`
                );
                for (const t of targetTeams) {
                  this.changeCash(
                    t.rep,
                    perTeam,
                    `收到 ${TEAM_META[richestTeam.teamId].name} 慈善分红`
                  );
                  if (t.teamId === player.teamId) cashDelta = perTeam;
                }
                if (richestTeam.teamId === player.teamId) cashDelta = -actualOut;
                outcomeText = `首富队 ${TEAM_META[richestTeam.teamId].name} 从队库捐出 ${actualOut} 金币，${targetTeams.length} 支队伍金库各获 +${perTeam} 金币！`;
              } else {
                outcomeText = '捐款金额过小，未产生资金变动。';
              }
            }
          }
        } else if (eff.mode === 'average_all') {
          const totalCash = activePlayers.reduce((sum, p) => sum + p.cash, 0);
          const avg = Math.floor(totalCash / activePlayers.length);
          const rem = totalCash - avg * activePlayers.length;
          for (const p of activePlayers) {
            const target = avg + (p.id === player.id ? rem : 0);
            const diff = target - p.cash;
            if (diff !== 0) {
              this.changeCash(p, diff, `共同富裕洗牌（${card.title}）`);
            }
            if (p.id === player.id) cashDelta = diff;
          }
          outcomeText = `均贫富完成！全场 ${activePlayers.length} 位玩家现金重分，每人基础约 ${avg} 金币！`;
        } else {
          const sortedRich = [...activePlayers].sort((a, b) => b.cash - a.cash);
          const richest = sortedRich[0];
          const avg = activePlayers.reduce((s, p) => s + p.cash, 0) / activePlayers.length;
          const poorList = activePlayers.filter((p) => p.id !== richest.id && p.cash < avg);
          const targets = poorList.length > 0 ? poorList : activePlayers.filter((p) => p.id !== richest.id);
          const shareRate = eff.shareRate ?? 0.3;
          const takeTotal = Math.floor(richest.cash * shareRate);
          if (takeTotal <= 0 || targets.length === 0) {
            outcomeText = '首富囊中空空，未能触发慈善分红。';
          } else {
            const per = Math.floor(takeTotal / targets.length);
            const actualOut = per * targets.length;
            if (actualOut > 0) {
              this.changeCash(richest, -actualOut, `首富慈善分红（${card.title}）`);
              for (const t of targets) {
                this.changeCash(t, per, `收到 ${richest.name} 慈善分红`);
                if (t.id === player.id) cashDelta = per;
              }
              if (richest.id === player.id) cashDelta = -actualOut;
              outcomeText = `首富 ${richest.name} 捐出 ${actualOut} 金币，${targets.length} 位玩家每人获分 +${per} 金币！`;
            } else {
              outcomeText = '捐款金额过小，未产生资金变动。';
            }
          }
        }
        break;
      }

      case 'swap_riding_random': {
        const myMount = player.ridingAnimalId
          ? player.animals.find((a) => a.instanceId === player.ridingAnimalId)
          : player.animals[0];
        const candidates = this.getActiveOpponents(state, player).filter((p) => {
          const mount = p.ridingAnimalId
            ? p.animals.find((a) => a.instanceId === p.ridingAnimalId)
            : p.animals[0];
          return Boolean(mount && !mount.isBossCore);
        });
        if (!myMount || myMount.isBossCore || candidates.length === 0) {
          const bonus = 300;
          this.grantChanceReward(state, player, bonus, `坐骑互换补贴（${card.title}）`, fateBondNotes);
          cashDelta = bonus;
          outcomeText = !myMount
            ? `你当前名下还没有可交换的动物，改发 +${bonus} 金币驯兽补助！`
            : `场上其他在场对手暂无坐骑可换，改发 +${bonus} 金币补贴！`;
          break;
        }
        const target = candidates[Math.floor(this.rng() * candidates.length)];
        const targetMount = target.ridingAnimalId
          ? target.animals.find((a) => a.instanceId === target.ridingAnimalId)!
          : target.animals[0];

        pendingStealAnimal = this.buildSwapStealSummary(myMount, target, targetMount, card.title);
        this.swapPlayerMounts(state, player, myMount, target, targetMount);

        const myDef = getAnimalDef(myMount.animalId);
        const tgtDef = getAnimalDef(targetMount.animalId);
        outcomeText = `顺手牵羊成功！你用「${myDef.name}」换走了 ${target.name} 的「${tgtDef.name}」（含领地一并交换）！`;
        break;
      }

      case 'swap_riding_target': {
        const myMount = player.ridingAnimalId
          ? player.animals.find((a) => a.instanceId === player.ridingAnimalId)
          : player.animals[0];
        const candidates = this.getActiveOpponents(state, player).filter((p) => {
          const mount = p.ridingAnimalId
            ? p.animals.find((a) => a.instanceId === p.ridingAnimalId)
            : p.animals[0];
          return Boolean(mount && !mount.isBossCore);
        });
        if (!myMount || myMount.isBossCore || candidates.length === 0) {
          const bonus = 300;
          this.grantChanceReward(state, player, bonus, `指定换乘补贴（${card.title}）`, fateBondNotes);
          cashDelta = bonus;
          outcomeText = !myMount
            ? `你当前没有可交换的动物，改发 +${bonus} 金币驯兽补助！`
            : `其他在场对手暂无坐骑可换，改发 +${bonus} 金币补贴！`;
        } else {
          pendingTargetKind = 'swap_riding';
          outcomeText = '🎯 精准点名生效！确认后可亲手选择一位对手，强行交换彼此的骑行动物！';
        }
        break;
      }

      case 'send_opponent_loop_target': {
        const others = this.getActiveOpponents(state, player);
        if (others.length === 0) {
          outcomeText = '场上暂无其他活跃对手。';
        } else {
          pendingTargetKind = 'send_loop';
          outcomeText = '🎯 魔鬼指针就绪！确认后亲自挑选一位对手，将其直接流放进【南境魔鬼转盘】！';
        }
        break;
      }

      case 'steal_cash_target': {
        const others = this.getActiveOpponents(state, player);
        if (others.length === 0) {
          outcomeText = '场上暂无其他活跃对手。';
        } else {
          pendingTargetKind = 'steal_cash';
          pendingTargetAmount = eff.amount;
          outcomeText = `🎯 赏金追缴授权！确认后亲自点名一位对手，向其收取 ${eff.amount} 金币！`;
        }
        break;
      }

      case 'debuff_opponent_riding_target': {
        const candidates = this.getActiveOpponents(state, player).filter((p) =>
          p.ridingAnimalId ? p.animals.some((a) => a.instanceId === p.ridingAnimalId) : p.animals.length > 0
        );
        if (candidates.length === 0) {
          outcomeText = '场上其他在场对手当前均未骑行动物，本次战术削弱未能命中。';
        } else {
          pendingTargetKind = 'debuff_riding';
          pendingTargetAmount = eff.amount;
          outcomeText = `🎯 战术削弱就绪！确认后亲自挑选一位有坐骑的对手，使其骑行动物攻击力永久 -${eff.amount}（保底 100）！`;
        }
        break;
      }

      case 'send_opponent_loop': {
        const others = this.getActiveOpponents(state, player);
        if (others.length === 0) {
          outcomeText = '场上暂无其他活跃对手。';
          break;
        }
        const target =
          eff.targetMode === 'richest'
            ? [...others].sort((a, b) => b.cash - a.cash)[0]
            : others[Math.floor(this.rng() * others.length)];
        if (this.tryConsumeBossTenacity(state, target, `奇遇卡【${card.title}】`, player)) {
          outcomeText = `🛡️ 大魔王 ${target.name} 消耗 1 层【霸体韧性】硬抗抵消了流放魔鬼转盘！`;
          break;
        }
        pendingSendLoopTargetId = target.id;
        outcomeText = `😈 恶作剧命中！确认后将把 ${target.name} 直接飞送进【南境魔鬼转盘】入口处兜圈！`;
        break;
      }

      case 'escape_loop_or_boost': {
        if (player.position.startsWith('branch_c2_')) {
          pendingFlyToTileId = 'seg_return_1';
          outcomeText = '🚁 紧急直升机空降！确认后立即飞离【魔鬼转盘】并直落主线【seg_return_1】！';
        } else {
          overrideMoveDelta = eff.boostSteps;
          outcomeText = `🚁 未在转盘受困，直升机顺风助推！确认后立即前进 ${eff.boostSteps} 步！`;
        }
        break;
      }

      case 'extra_turn': {
        pendingExtraTurn = true;
        outcomeText = '🎲 能量满满！确认后保留你的回合，立即额外再掷一次骰子行动！';
        break;
      }

      case 'gain_buff_charge': {
        if (eff.buff === 'free_toll') {
          player.freeTollCharges = (player.freeTollCharges ?? 0) + eff.count;
          outcomeText = `🛡️ 获得 ${eff.count} 张【免路费护身符】（当前 ${player.freeTollCharges} 张）！踩到别人动物时可自由选择抵扣或留券！`;
        } else {
          player.halfPriceBuyCharges = (player.halfPriceBuyCharges ?? 0) + eff.count;
          outcomeText = `🏷️ 获得 ${eff.count} 张【半价驯兽券】（当前 ${player.halfPriceBuyCharges} 张）！买无主动物时可自由选择打五折或原价留券！`;
        }
        break;
      }

      case 'kill_riding_animal': {
        const deadInfo = this.killPlayerRidingAnimal(state, player);
        if (deadInfo) {
          const { def: deadDef, prevPower, returnedToWild } = deadInfo;
          outcomeText = `💀 噩耗传来！你的骑行动物【${deadDef.name}】不幸阵亡，对应格子已恢复为无主状态！`;
          pendingKillMount = {
            animalId: deadDef.id,
            animalName: deadDef.name,
            prevPower,
            sourceLabel: card.title,
            returnedToWild,
          };
        } else {
          outcomeText = '😅 虚惊一场！你当前没有骑行动物，本次完全无事发生！';
        }
        break;
      }

      case 'gain_strategy_card': {
        const meta = STRATEGY_CARD_META[eff.cardKind];
        const hand = [...(player.strategyCards ?? [])];
        const handLimit = getPlayerStrategyHandLimit(player);
        if (hand.length >= handLimit) {
          pendingStrategyCard = eff.cardKind;
          outcomeText = `🃏 手牌已满 ${handLimit} 张！请选择替换手牌中的 1 张，或直接放弃这张【${meta.emoji} ${meta.name}】！`;
        } else {
          hand.push(eff.cardKind);
          player.strategyCards = hand;
          outcomeText = `🃏 获得策略卡【${meta.emoji} ${meta.name}】（当前手牌 ${hand.length}/${handLimit}）！轮到你投骰前可随时打开手牌栏使用！`;
        }
        const ridingInfo = this.getPlayerRidingInfo(player);
        if (hasWeatherWindImmunity(ridingInfo.tags, activeWeatherId)) {
          this.grantChanceReward(state, player, MONSOON_DRAW_BONUS, '🌊 季风风行摸牌赏金', fateBondNotes);
          cashDelta += MONSOON_DRAW_BONUS;
          outcomeText += ` 🌊 季风风行赏金：骑行【${ridingInfo.def?.name ?? '坐骑'}】顺风额外 +${MONSOON_DRAW_BONUS} 金币！`;
        }
        break;
      }

      case 'balance_team_duel': {
        pendingBalanceTeamDuel = true;
        outcomeText = `🎭 混双大乱斗触发！确认后系统将按总资产配对【第1名 + 倒数第1名】VS【第2名 + 倒数第2名】决斗（不夺兽，胜队每人 +${BALANCE_DUEL_CASH_REWARD} 金币且坐骑 +${BALANCE_DUEL_ATK_BONUS} 攻）！`;
        break;
      }

      case 'fate_bond_target': {
        const others = this.getActiveOpponents(state, player);
        if (others.length === 0) {
          outcomeText = '场上暂无其他活跃对手，契约未能签订。';
        } else {
          pendingTargetKind = 'fate_bond';
          outcomeText =
            '🤝 福祸相依契约已起草！确认后亲自指定一名对手绑定 1 轮契约，盈亏一人一半（不够一起破产），入魔鬼转盘一起转！';
        }
        break;
      }
    }

    // 狂风季风季未开启策略手牌模式时，骑行【飞翔/疾速】踩奇遇抽奖给予 +80 顺风赏金兜底
    if (!state.config.strategyCards && activeWeatherId === 'monsoon') {
      const ridingInfo = this.getPlayerRidingInfo(player);
      if (hasWeatherWindImmunity(ridingInfo.tags, activeWeatherId)) {
        this.grantChanceReward(state, player, MONSOON_DRAW_BONUS, '🌊 季风风行奇遇赏金', fateBondNotes);
        if (cashDelta >= 0) {
          cashDelta += MONSOON_DRAW_BONUS;
        }
        outcomeText += ` 🌊 季风风行赏金：骑行【${ridingInfo.def?.name ?? '坐骑'}】顺风额外 +${MONSOON_DRAW_BONUS} 金币！`;
      }
    }

    if (fateBondNotes.length > 0) {
      outcomeText += ` ${fateBondNotes.join(' ')}`;
    }

    // 针对惩罚类的负数 cashDelta，若处于【福祸相依契约】则一人一半扣款（各自不足各自抵债），否则按单人常规处理
    if (cashDelta < 0 && !cashLossAlreadyApplied) {
      const rawOwe = -cashDelta;
      const isPercentPenalty = card.effect.kind === 'penalty_cash_percent';
      const owe =
        !isPercentPenalty && player.lordTalent === 'fortune_traveler'
          ? Math.max(1, Math.ceil(rawOwe * (1 - FORTUNE_TRAVELER_PENALTY_REDUCTION)))
          : rawOwe;
      if (owe < rawOwe) {
        cashDelta = -owe;
        outcomeText += `（🧭 顺风旅人减免 ${Math.round(FORTUNE_TRAVELER_PENALTY_REDUCTION * 100)}%，实扣 ${owe}）`;
        this.recordPassiveTrigger(
          player,
          'lord_talent',
          'fortune_traveler',
          `奇遇减伤20% 省${rawOwe - owe}金`,
          'toast'
        );
      }
      const rawBond = this.getFateBondPartner(state, player);
      const bond =
        rawBond && !(this.isSharedWalletMode(state) && this.isTeammate(state, player, rawBond.partner))
          ? rawBond
          : null;
      if (bond) {
        const myOwe = splitFateBondPay(owe, bond.role);
        const partnerOwe = owe - myOwe;
        const debts: PendingDebt[] = [];
        if (myOwe > 0) {
          if (player.cash >= myOwe) {
            this.changeCash(player, -myOwe, `奇遇卡【${card.title}】罚金（福祸相依分摊）`);
          } else {
            needsDebtSettle = true;
            debts.push({
              type: 'DEBT_SETTLE',
              playerId: player.id,
              amountOwed: myOwe,
              creditorId: null,
              reason: `奇遇卡【${card.title}】福祸相依分摊需支付 ${myOwe} 金币`,
            });
          }
        }
        if (partnerOwe > 0) {
          if (bond.partner.cash >= partnerOwe) {
            this.changeCash(
              bond.partner,
              -partnerOwe,
              `🤝 福祸相依替 ${player.name} 分摊奇遇罚金（${card.title}）`
            );
          } else {
            debts.push({
              type: 'DEBT_SETTLE',
              playerId: bond.partner.id,
              amountOwed: partnerOwe,
              creditorId: null,
              reason: `🤝 福祸相依替 ${player.name} 分摊【${card.title}】需支付 ${partnerOwe} 金币`,
            });
          }
        }
        if (debts.length > 0) {
          pendingExtraDebts = debts;
        }
        outcomeText += `（🤝 福祸相依与 ${bond.partner.name} 一人一半：你 ${myOwe} / ${bond.partner.name} ${partnerOwe}${
          debts.length > 0 ? '，现金不足者需抵债' : ''
        }）`;
      } else if (player.cash >= owe) {
        this.changeCash(player, -owe, `奇遇卡【${card.title}】罚金`);
      } else {
        needsDebtSettle = true;
      }
    }

    const pendingGotoJail = card.effect.kind === 'goto_jail' ? true : undefined;
    const pendingMoveDelta =
      overrideMoveDelta ?? (card.effect.kind === 'move_steps' ? card.effect.delta : undefined);
    const pendingStarColor = card.effect.kind === 'trigger_star' ? card.effect.starColor : undefined;

    state.phase = 'CHANCE_DISPLAY';
    state.pendingAction = {
      type: 'CHANCE_DISPLAY',
      playerId: player.id,
      card,
      outcomeText,
      cashDelta,
      collectedChar,
      completedSetName,
      completedSetReward,
      needsDebtSettle,
      splitCreditorIds,
      pendingGotoJail,
      pendingMoveDelta,
      pendingStarColor,
      pendingFlyToTileId,
      pendingSwapRandomTargetId,
      pendingSendLoopTargetId,
      pendingExtraTurn,
      pendingBalanceTeamDuel,
      pendingExtraDebts,
      pendingTargetKind,
      pendingTargetAmount,
      powerUpSummary: pendingPowerUp,
      killMountSummary: pendingKillMount,
      cashRaidSummary: pendingCashRaid,
      stealAnimalSummary: pendingStealAnimal,
      pendingStrategyCard,
      matchedAnimalsInfo,
    };

    this.addLog(
      state,
      'chance',
      `🃏 ${player.avatarEmoji} ${player.name} 抽中【${card.title}】：${outcomeText}`,
      player.id
    );
    this.setBroadcast(
      player,
      `🃏 抽中奇遇卡【${card.title}】`,
      outcomeText,
      pendingKillMount || (pendingPowerUp && pendingPowerUp.delta < 0) ? 'bad' : 'chance',
      {
        animalId: pendingPowerUp?.animalId ?? pendingKillMount?.animalId,
        powerUpSummary: pendingPowerUp,
        killMountSummary: pendingKillMount,
      }
    );
    return state;
  }

  private handleChanceConfirm(
    state: GameState,
    player: PlayerState,
    replaceStrategyIndex?: number | null
  ): GameState {
    if (state.phase !== 'CHANCE_DISPLAY' || state.pendingAction?.type !== 'CHANCE_DISPLAY') {
      throw new Error('当前不在抽奖卡展示阶段');
    }

    const pending = state.pendingAction;

    if (pending.pendingStrategyCard) {
      const newKind = pending.pendingStrategyCard;
      const newMeta = STRATEGY_CARD_META[newKind];
      const hand = [...(player.strategyCards ?? [])];
      if (typeof replaceStrategyIndex === 'number') {
        if (
          !Number.isInteger(replaceStrategyIndex) ||
          replaceStrategyIndex < 0 ||
          replaceStrategyIndex >= hand.length
        ) {
          throw new Error('无效的策略手牌替换槽位');
        }
        const oldKind = hand[replaceStrategyIndex];
        const oldMeta = STRATEGY_CARD_META[oldKind];
        hand[replaceStrategyIndex] = newKind;
        player.strategyCards = hand;
        this.addLog(
          state,
          'chance',
          `🔄 ${player.avatarEmoji} ${player.name} 用新抽中的【${newMeta.emoji} ${newMeta.name}】替换了原手牌【${oldMeta.emoji} ${oldMeta.name}】！`,
          player.id
        );
        this.setBroadcast(
          player,
          '🔄 替换策略手牌',
          `你用新抽中的【${newMeta.name}】替换了【${oldMeta.name}】！`,
          'chance'
        );
      } else {
        const handLimit = getPlayerStrategyHandLimit(player);
        this.addLog(
          state,
          'chance',
          `🃏 ${player.avatarEmoji} ${player.name} 手牌已满（${hand.length}/${handLimit}），放弃了新抽中的【${newMeta.emoji} ${newMeta.name}】，保留原有手牌。`,
          player.id
        );
        this.setActorFloatingNotice(
          state,
          player,
          `放弃新策略卡 ${newMeta.name}`,
          'neutral',
          `${player.name} 保留原策略手牌`
        );
      }
    }

    state.pendingAction = null;

    if (!pending.completedSetName && !pending.pendingStarColor) {
      if (pending.collectedChar) {
        this.addTeamBondEnergy(
          state,
          player.teamId,
          TEAM_BOND_GAIN_CHANCE_WORD,
          '奇遇集字共振',
          player
        );
      } else {
        this.addTeamBondEnergy(
          state,
          player.teamId,
          TEAM_BOND_GAIN_CHANCE_SETTLE,
          `奇遇见闻【${pending.card.title}】`,
          player
        );
      }
    }

    if (pending.pendingExtraDebts && pending.pendingExtraDebts.length > 0) {
      return this.enqueueDebtsAndSettle(state, pending.pendingExtraDebts);
    }

    if (pending.needsDebtSettle && pending.cashDelta < 0) {
      const owe = -pending.cashDelta;
      return this.enterDebtOrEmergencyAid(state, {
        type: 'DEBT_SETTLE',
        playerId: player.id,
        amountOwed: owe,
        creditorId: null,
        splitCreditorIds: pending.splitCreditorIds,
        reason: `抽奖卡【${pending.card.title}】需支付 ${owe} 金币`,
      });
    }

    if (pending.pendingBalanceTeamDuel) {
      return this.initiateBalanceTeamDuel(state, player);
    }

    if (pending.pendingGotoJail) {
      this.sendPlayerToJail(state, player, `抽中抽奖卡【${pending.card.title}】`, true);
      return this.endTurn(state);
    }

    if (pending.pendingMoveDelta && pending.pendingMoveDelta !== 0) {
      if (pending.pendingMoveDelta > 0) {
        return this.advanceSteps(state, player, pending.pendingMoveDelta, undefined, [player.position], undefined, 0);
      }
      return this.retreatSteps(state, player, Math.abs(pending.pendingMoveDelta), [player.position], 0);
    }

    if (pending.pendingStarColor) {
      return this.resolveStarTile(state, player, pending.pendingStarColor, true);
    }

    if (pending.pendingFlyToTileId) {
      const prevPos = player.position;
      const destId = pending.pendingFlyToTileId;
      const destNodeName = this.getStateNode(state, destId).name;
      const isDevilLoop = destId === 'branch_c2_1';
      player.position = destId;
      if (isDevilLoop) {
        this.markEnteredDevilLoop(player);
      }
      state.lastStep = {
        actionSeq: this.nextSeq(),
        dicePlayerId: player.id,
        pathTaken: [prevPos, destId],
        specialMoves: [
          {
            kind: isDevilLoop ? 'devil_loop' : 'fly_animal',
            playerId: player.id,
            fromNodeId: prevPos,
            toNodeId: destId,
            label: isDevilLoop ? '😈 堕入南境魔鬼转盘！' : `✈️ 飞往【${destNodeName}】`,
          },
        ],
        floatingNotice: {
          id: uid('notice'),
          text: isDevilLoop
            ? `😈 ${player.name} 飞入【${destNodeName}】！`
            : `✈️ ${player.name} 直飞【${destNodeName}】！`,
          tone: isDevilLoop ? 'bad' : 'neutral',
          variants: [
            {
              playerId: player.id,
              text: isDevilLoop ? `😈 飞入【${destNodeName}】！` : `✈️ 直飞【${destNodeName}】！`,
              tone: isDevilLoop ? 'bad' : 'gold',
            },
          ],
        },
      };
      if (isDevilLoop) {
        this.pullFateBondPartnerToDevilLoop(state, player, '堕入南境魔鬼转盘');
      }
      return this.resolveLandingTile(state, player);
    }

    if (pending.pendingSwapRandomTargetId) {
      const target = state.players.find(
        (p) => p.id === pending.pendingSwapRandomTargetId && this.isActiveOnBoard(p)
      );
      if (target && target.id !== player.id) {
        const myPos = player.position;
        const targetPos = target.position;
        const myPrevTileName = this.getStateNode(state, myPos).name;
        player.position = targetPos;
        target.position = myPos;
        const newTileName = this.getStateNode(state, player.position).name;
        this.appendSpecialMove(
          state,
          {
            kind: 'swap',
            playerId: player.id,
            fromNodeId: myPos,
            toNodeId: targetPos,
            partnerId: target.id,
            partnerFromNodeId: targetPos,
            partnerToNodeId: myPos,
            label: `🔄 ${player.name} ↔ ${target.name} 互换位置`,
          },
          true
        );
        this.setBroadcast(
          player,
          `🔄 ${pending.card.title}`,
          `你与 ${target.name} 互换了位置（当前位于【${newTileName}】）！`,
          'chance',
          {
            controlEffectSummary: {
              kind: 'swap_position',
              targetId: target.id,
              targetName: target.name,
              targetEmoji: target.avatarEmoji,
              targetAvatarImage: target.avatarImage,
              targetColor: target.color,
              sourceLabel: pending.card.title,
              effectBadge: '🔄 棋盘位置互换',
              fromTileName: myPrevTileName,
              toTileName: newTileName,
            },
          }
        );
      }
    }

    if (pending.pendingSendLoopTargetId) {
      const target = state.players.find(
        (p) => p.id === pending.pendingSendLoopTargetId && this.isActiveOnBoard(p)
      );
      if (target) {
        const prevPos = target.position;
        target.position = 'branch_c2_1';
        this.markEnteredDevilLoop(target);
        this.appendSpecialMove(
          state,
          {
            kind: 'devil_loop',
            playerId: target.id,
            fromNodeId: prevPos,
            toNodeId: 'branch_c2_1',
            label: `😈 ${target.name} 飞入南境魔鬼转盘！`,
          },
          true
        );
        this.pullFateBondPartnerToDevilLoop(state, target, '被送进南境魔鬼转盘');
        this.setBroadcast(
          player,
          `😈 ${pending.card.title}`,
          `${player.name} 将 ${target.name} 直接飞送进南境魔鬼转盘入口！`,
          'bad',
          {
            controlEffectSummary: {
              kind: 'banish_loop',
              targetId: target.id,
              targetName: target.name,
              targetEmoji: target.avatarEmoji,
              targetAvatarImage: target.avatarImage,
              targetColor: target.color,
              sourceLabel: pending.card.title,
              effectBadge: '😈 直坠南境魔鬼转盘',
              fromTileName: this.getStateNode(state, prevPos).name,
              toTileName: '南境魔鬼转盘',
            },
          }
        );
      }
    }

    if (pending.pendingTargetKind) {
      const targetKind = pending.pendingTargetKind;
      const rawTargets = this.getActiveOpponents(state, player).filter((p) => {
        if (targetKind === 'swap_riding' || targetKind === 'debuff_riding') {
          return p.ridingAnimalId
            ? p.animals.some((a) => a.instanceId === p.ridingAnimalId)
            : p.animals.length > 0;
        }
        return true;
      });
      const blockedTeams = new Set<TeamId>();
      const eligibleTargets = rawTargets.filter((p) => {
        if (p.teamId && isTeamAegisActive(state, p.teamId)) {
          blockedTeams.add(p.teamId);
          return false;
        }
        return true;
      });
      for (const tid of blockedTeams) {
        const defender = rawTargets.find((p) => p.teamId === tid);
        this.recordTeamAegisBlock(state, tid, `免疫奇遇【${pending.card.title}】`, defender);
        this.addLog(
          state,
          'chance',
          `🛡️ [${TEAM_META[tid].name}] 正处于【绝对防线】庇护中，免疫了 ${player.name} 的奇遇【${pending.card.title}】锁定！`
        );
      }
      const candidates = eligibleTargets.map((p) => {
        const mount = p.ridingAnimalId
          ? p.animals.find((a) => a.instanceId === p.ridingAnimalId)
          : p.animals[0];
        const mDef = mount ? getAnimalDef(mount.animalId) : null;
        return {
          playerId: p.id,
          playerName: p.name,
          avatarEmoji: p.avatarEmoji,
          avatarImage: p.avatarImage,
          color: p.color,
          cash: p.cash,
          animalCount: p.animals.length,
          ridingAnimalId: mount?.animalId ?? null,
          ridingAnimalName: mDef?.name ?? null,
          ridingPower: mount ? this.getAnimalPower(mount) : 0,
        };
      });

      if (candidates.length > 0) {
        state.phase = 'CHANCE_TARGET_SELECT';
        state.pendingAction = {
          type: 'CHANCE_TARGET_SELECT',
          playerId: player.id,
          cardTitle: pending.card.title,
          targetKind,
          amount: pending.pendingTargetAmount,
          candidates,
        };
        return state;
      }
    }

    if (pending.pendingExtraTurn) {
      state.phase = 'WAIT_ROLL';
      state.pendingAction = null;
      player.usedStrategyCardThisTurn = false;
      this.addLog(state, 'chance', `🎲 ${player.avatarEmoji} ${player.name} 发动额外回合卡，继续掷骰行动！`);
      this.setActorFloatingNotice(state, player, '额外回合！再掷一次！', 'gold', `${player.name} 获得额外回合`);
      return state;
    }

    // 若抽中直接强化/削弱坐骑攻击力的奇遇卡，确认关闭弹窗时面向全桌补发高能 3D 播报（同时适配 AI 与本地热座视角）
    if (pending.powerUpSummary) {
      const pu = pending.powerUpSummary;
      const isDebuff = pu.delta < 0;
      this.setBroadcast(
        player,
        `${isDebuff ? '💥' : '⚡'} ${pu.sourceLabel}`,
        isDebuff
          ? `你的【${pu.animalName}】受到暗伤！攻击力 ${pu.delta}（当前 ${pu.newPower}）`
          : `你的【${pu.animalName}】神力觉醒！攻击力永久 +${pu.delta}（当前 ${pu.newPower}）`,
        isDebuff ? 'bad' : 'good',
        {
          animalId: pu.animalId,
          powerUpSummary: pu,
        }
      );
    }

    if (pending.killMountSummary) {
      const km = pending.killMountSummary;
      this.setBroadcast(
        player,
        `💀 坐骑不幸阵亡！`,
        `【${km.sourceLabel}】生效，你的骑行动物【${km.animalName}】不幸阵亡（领地恢复无主）！`,
        'bad',
        {
          animalId: km.animalId,
          killMountSummary: km,
        }
      );
    }

    if (pending.cashRaidSummary) {
      const cr = pending.cashRaidSummary;
      this.setBroadcast(
        player,
        `💰 ${cr.sourceLabel}`,
        `你向现金最多的 ${cr.victimName} 强行征收了 ${cr.amount} 金币！`,
        'chance',
        { cashRaidSummary: cr }
      );
    }

    if (pending.stealAnimalSummary) {
      const sa = pending.stealAnimalSummary;
      this.setBroadcast(
        player,
        `🔀 ${sa.sourceLabel}`,
        `你用【${sa.swappedAnimalName ?? '坐骑'}】换走了 ${sa.victimName ?? '对手'} 的【${sa.animalName}】！`,
        'chance',
        {
          animalId: sa.animalId,
          stealAnimalSummary: sa,
        }
      );
    }

    return this.endTurn(state);
  }

  /** 构建坐骑互换双向 3D 舞台所需的双方坐骑汇总数据 */
  private buildSwapStealSummary(
    myMount: OwnedAnimal,
    target: PlayerState,
    targetMount: OwnedAnimal,
    sourceLabel: string
  ): NonNullable<PublicBroadcast['stealAnimalSummary']> {
    const myDef = getAnimalDef(myMount.animalId);
    const tgtDef = getAnimalDef(targetMount.animalId);
    return {
      starColor: 'swap',
      animalId: tgtDef.id,
      animalName: tgtDef.name,
      animalAttack: this.getAnimalPower(targetMount),
      animalDefense: tgtDef.defense,
      victimId: target.id,
      victimName: target.name,
      victimEmoji: target.avatarEmoji,
      victimAvatarImage: target.avatarImage,
      victimColor: target.color,
      paidPrice: 0,
      sourceLabel,
      swappedAnimalId: myDef.id,
      swappedAnimalName: myDef.name,
      swappedAnimalAttack: this.getAnimalPower(myMount),
      swappedAnimalDefense: myDef.defense,
    };
  }

  /** 对调两位玩家的坐骑与关联地块所有权（兼容无地块的初始随身动物） */
  private swapPlayerMounts(
    state: GameState,
    p1: PlayerState,
    mount1: OwnedAnimal,
    p2: PlayerState,
    mount2: OwnedAnimal
  ): void {
    const p1Power = this.getAnimalPower(mount1);
    const p2Power = this.getAnimalPower(mount2);
    if (p2Power > p1Power) {
      this.accrueLedger(state, p2.id, 'animalLostPower', p2Power - p1Power);
    } else if (p1Power > p2Power) {
      this.accrueLedger(state, p1.id, 'animalLostPower', p1Power - p2Power);
    }
    const idx1 = p1.animals.findIndex((a) => a.instanceId === mount1.instanceId);
    const idx2 = p2.animals.findIndex((a) => a.instanceId === mount2.instanceId);
    p1.animals.splice(idx1, 1, mount2);
    p2.animals.splice(idx2, 1, mount1);
    p1.ridingAnimalId = mount2.instanceId;
    p2.ridingAnimalId = mount1.instanceId;
    if (state.board[mount1.tileId]) state.board[mount1.tileId].ownerId = p2.id;
    if (state.board[mount2.tileId]) state.board[mount2.tileId].ownerId = p1.id;
    this.recordAcquiredAnimal(p1, mount2.animalId);
    this.recordAcquiredAnimal(p2, mount1.animalId);
  }

  private handleChanceChooseTarget(
    state: GameState,
    player: PlayerState,
    targetPlayerId: string
  ): GameState {
    if (state.phase !== 'CHANCE_TARGET_SELECT' || state.pendingAction?.type !== 'CHANCE_TARGET_SELECT') {
      throw new Error('当前不在奇遇卡指定目标阶段');
    }

    const pending = state.pendingAction;
    const valid = pending.candidates.some((c) => c.playerId === targetPlayerId);
    if (!valid) {
      throw new Error('请选择有效的目标对手');
    }

    const target = this.getPlayer(state, targetPlayerId);
    if (isTeamAegisActive(state, target.teamId)) {
      throw new Error(`${target.name} 正处于【绝对防线】庇护中，免疫奇遇单点锁定！`);
    }
    state.pendingAction = null;

    const nullifyPick = this.findNullifyResponder(state, target);
    if (nullifyPick) {
      const summaryMap: Record<ChanceTargetKind, { emoji: string; summary: string }> = {
        swap_riding: { emoji: '🔀', summary: '强行互换你的骑行动物' },
        send_loop: { emoji: '😈', summary: '直接放逐你进入南境魔鬼转盘' },
        steal_cash: { emoji: '💸', summary: `向你强行征收 ${pending.amount ?? 350} 金币` },
        debuff_riding: { emoji: '💥', summary: `削弱你坐骑攻击力 -${pending.amount ?? 200}` },
        fate_bond: { emoji: '🤝', summary: '与你签订 1 轮福祸相依契约（盈亏共担、转盘同进退）' },
      };
      const info = summaryMap[pending.targetKind];
      state.phase = 'COUNTER_OFFER';
      state.pendingAction = {
        type: 'COUNTER_OFFER',
        sourceKind: 'chance_target',
        attackerId: player.id,
        attackerName: player.name,
        attackerEmoji: player.avatarEmoji,
        attackerAvatarImage: player.avatarImage,
        targetId: target.id,
        targetName: target.name,
        targetEmoji: target.avatarEmoji,
        targetAvatarImage: target.avatarImage,
        responderId: nullifyPick.responder.id,
        isAllyRescue: nullifyPick.isAllyRescue || undefined,
        actionTitle: pending.cardTitle,
        actionEmoji: info.emoji,
        actionSummary: info.summary,
        chanceTargetKind: pending.targetKind,
        chanceCardTitle: pending.cardTitle,
        chanceAmount: pending.amount,
      };
      this.addLog(
        state,
        'chance',
        nullifyPick.isAllyRescue
          ? `🛡️ ${player.avatarEmoji} ${player.name} 锁定 ${target.avatarEmoji} ${target.name} 发动【${pending.cardTitle}】，等待同队队友 ${nullifyPick.responder.avatarEmoji} ${nullifyPick.responder.name} 决定是否代出【无懈可击】护航...`
          : `🛡️ ${player.avatarEmoji} ${player.name} 锁定 ${target.avatarEmoji} ${target.name} 发动【${pending.cardTitle}】，等待对方决定是否打出【无懈可击】...`
      );
      return state;
    }

    this.executeChanceTargetEffect(
      state,
      player,
      target,
      pending.targetKind,
      pending.cardTitle,
      pending.amount
    );
    return this.endTurn(state);
  }

  private executeChanceTargetEffect(
    state: GameState,
    player: PlayerState,
    target: PlayerState,
    targetKind: ChanceTargetKind,
    cardTitle: string,
    amount?: number
  ): void {
    if (targetKind === 'swap_riding') {
      const myMount = player.ridingAnimalId
        ? player.animals.find((a) => a.instanceId === player.ridingAnimalId)
        : player.animals[0];
      const tgtMount = target.ridingAnimalId
        ? target.animals.find((a) => a.instanceId === target.ridingAnimalId)
        : target.animals[0];

      if (myMount && tgtMount) {
        const myDef = getAnimalDef(myMount.animalId);
        const tgtDef = getAnimalDef(tgtMount.animalId);
        const summary = this.buildSwapStealSummary(myMount, target, tgtMount, cardTitle);
        this.swapPlayerMounts(state, player, myMount, target, tgtMount);
        this.claimBountyIfApplicable(state, target, [player], `使用【${cardTitle}】互换坐骑`, 'light');
        this.addLog(
          state,
          'chance',
          `🔀 ${player.avatarEmoji} ${player.name} 点名【${target.name}】强行互换坐骑！用【${myDef.name}】换走了对方的【${tgtDef.name}】！`
        );
        this.setBroadcast(
          player,
          `🔀 ${cardTitle}`,
          `你用【${myDef.name}】强行换走了 ${target.name} 的【${tgtDef.name}】！`,
          'chance',
          {
            animalId: tgtDef.id,
            stealAnimalSummary: summary,
          }
        );
      }
    } else if (targetKind === 'send_loop') {
      if (this.tryConsumeBossTenacity(state, target, `奇遇卡【${cardTitle}】`, player)) {
        return;
      }
      const prevPos = target.position;
      target.position = 'branch_c2_1';
      this.markEnteredDevilLoop(target);
      this.appendSpecialMove(
        state,
        {
          kind: 'devil_loop',
          playerId: target.id,
          fromNodeId: prevPos,
          toNodeId: 'branch_c2_1',
          label: `😈 ${target.name} 被放逐进魔鬼转盘！`,
        },
        true
      );
      this.pullFateBondPartnerToDevilLoop(state, target, '被放逐进南境魔鬼转盘');
      this.claimBountyIfApplicable(state, target, [player], `使用【${cardTitle}】放逐进魔鬼转盘`, 'light');
      this.addLog(
        state,
        'chance',
        `🎯 ${player.avatarEmoji} ${player.name} 发动【${cardTitle}】，把 ${target.name} 直接送进【南境魔鬼转盘】！`
      );
      this.setBroadcast(
        player,
        `😈 精准放逐进魔鬼转盘！`,
        `${player.name} 将 ${target.name} 直接打入了南境魔鬼转盘入口！`,
        'bad',
        {
          controlEffectSummary: {
            kind: 'banish_loop',
            targetId: target.id,
            targetName: target.name,
            targetEmoji: target.avatarEmoji,
            targetAvatarImage: target.avatarImage,
            targetColor: target.color,
            sourceLabel: cardTitle,
            effectBadge: '😈 直坠南境魔鬼转盘',
            fromTileName: this.getStateNode(state, prevPos).name,
            toTileName: '南境魔鬼转盘',
          },
        }
      );
    } else if (targetKind === 'steal_cash') {
      const stealAmt = amount ?? 350;
      const taken = Math.min(target.cash, stealAmt);
      if (taken > 0) {
        this.changeCash(target, -taken, `被 ${player.name} 点名收取（${cardTitle}）`);
        this.changeCash(player, taken, `点名向 ${target.name} 征收（${cardTitle}）`);
        this.claimBountyIfApplicable(state, target, [player], `使用【${cardTitle}】征收`, 'light');
        this.setBroadcast(
          player,
          `💰 ${cardTitle}`,
          `你锁定 ${target.name} 强行征收了 ${taken} 金币！`,
          'chance',
          {
            cashRaidSummary: {
              victimId: target.id,
              victimName: target.name,
              victimEmoji: target.avatarEmoji,
              victimAvatarImage: target.avatarImage,
              victimColor: target.color,
              amount: taken,
              victimCashAfter: target.cash,
              raiderCashAfter: player.cash,
              sourceLabel: cardTitle,
            },
          }
        );
      } else {
        this.setActorFloatingNotice(state, player, `向 ${target.name} 征税 0 金币`, 'neutral', `${player.name} 向 ${target.name} 征税（对方空手）`);
      }
      this.addLog(
        state,
        'chance',
        `🎯 ${player.avatarEmoji} ${player.name} 锁定 ${target.name} 征收了 ${taken} 金币！`
      );
    } else if (targetKind === 'debuff_riding') {
      const tgtMount = target.ridingAnimalId
        ? target.animals.find((a) => a.instanceId === target.ridingAnimalId)
        : target.animals[0];
      if (tgtMount) {
        const tgtDef = getAnimalDef(tgtMount.animalId);
        const prevPow = this.getAnimalPower(tgtMount);
        const actualDrop = Math.max(0, Math.min(amount ?? 200, prevPow - 100));
        tgtMount.bonusAttack -= actualDrop;
        const nextPow = this.getAnimalPower(tgtMount);
        this.addLog(
          state,
          'chance',
          `🎯 ${player.avatarEmoji} ${player.name} 锁定 ${target.name} 发动【${cardTitle}】，【${tgtDef.name}】攻击力 -${actualDrop}（当前 ${nextPow}）！`
        );
        this.setBroadcast(
          player,
          `💥 ${cardTitle}`,
          `${player.name} 削弱了 ${target.name} 的【${tgtDef.name}】攻击力 -${actualDrop}（当前战力 ${nextPow}）！`,
          'bad',
          {
            animalId: tgtDef.id,
            powerUpSummary:
              actualDrop > 0
                ? {
                    animalId: tgtDef.id,
                    animalName: tgtDef.name,
                    delta: -actualDrop,
                    prevPower: prevPow,
                    newPower: nextPow,
                    sourceLabel: cardTitle,
                    targetPlayerId: target.id,
                    targetPlayerName: target.name,
                  }
                : undefined,
          }
        );
      }
    } else if (targetKind === 'fate_bond') {
      this.clearPlayerFateBond(state, player, false);
      this.clearPlayerFateBond(state, target, false);
      player.fateBond = {
        partnerId: target.id,
        partnerName: target.name,
        role: 'initiator',
        ownerPlayerId: player.id,
      };
      target.fateBond = {
        partnerId: player.id,
        partnerName: player.name,
        role: 'partner',
        ownerPlayerId: player.id,
      };
      this.addLog(
        state,
        'chance',
        `🤝 ${player.avatarEmoji} ${player.name} 与 ${target.avatarEmoji} ${target.name} 签订【福祸相依契约】（持续至 ${player.name} 下回合开始）：奇遇/宝箱/过路费盈亏一人一半，入魔鬼转盘一起转！`
      );
      this.setBroadcast(
        player,
        `🤝 ${cardTitle} 缔结！`,
        `${player.name} 与 ${target.name} 绑定 1 轮【福祸相依契约】：有福同享、踩雷破产共担、魔鬼转盘同进退！`,
        'chance',
        {
          controlEffectSummary: {
            kind: 'fate_bond',
            targetId: target.id,
            targetName: target.name,
            targetEmoji: target.avatarEmoji,
            targetAvatarImage: target.avatarImage,
            targetColor: target.color,
            sourceLabel: cardTitle,
            effectBadge: '🤝 福祸相依 1 轮契约',
          },
        }
      );
    }
    if (targetKind !== 'fate_bond') {
      this.grantTeamBondForVictimHit(state, player, target, `奇遇【${cardTitle}】受袭共振`);
    }
  }

  private handleDebtSellAnimal(state: GameState, player: PlayerState, animalInstanceId: string): GameState {
    return this.handleDebtSellAnimals(state, player, [animalInstanceId]);
  }

  private handleDebtSellAnimals(
    state: GameState,
    player: PlayerState,
    animalInstanceIds: string[]
  ): GameState {
    if (state.phase !== 'DEBT_SETTLE' || state.pendingAction?.type !== 'DEBT_SETTLE') {
      throw new Error('当前不在抵债阶段');
    }

    const uniqueIds = Array.from(new Set(animalInstanceIds));
    if (uniqueIds.length === 0) {
      throw new Error('请至少选择 1 只动物进行变卖');
    }

    const sellRate = getPlayerSellRefundRate(player, state.config);
    const baseSellRate = state.config.sellRefundRate;
    const soldList: Array<{ ownedIndex: number; def: AnimalDef; refund: number; baseRefund: number }> = [];
    for (const id of uniqueIds) {
      const idx = player.animals.findIndex((a) => a.instanceId === id);
      if (idx === -1) {
        throw new Error('未找到该动物');
      }
      const owned = player.animals[idx];
      if (owned.isBossCore) {
        throw new Error('魔王本命兽王受霸体庇护，不可变卖抵债！');
      }
      const def = getAnimalDef(owned.animalId);
      const refund = Math.floor(def.attack * sellRate);
      const baseRefund = Math.floor(def.attack * baseSellRate);
      soldList.push({ ownedIndex: idx, def, refund, baseRefund });
    }

    let totalRefund = 0;
    const totalBaseRefund = soldList.reduce((sum, s) => sum + s.baseRefund, 0);
    const soldNames: string[] = [];
    let lastAnimalId = soldList[soldList.length - 1].def.id;
    for (const id of uniqueIds) {
      const idx = player.animals.findIndex((a) => a.instanceId === id);
      if (idx === -1) continue;
      const owned = player.animals[idx];
      if (owned.isBossCore) {
        throw new Error('魔王本命兽王受霸体庇护，不可变卖抵债！');
      }
      const def = getAnimalDef(owned.animalId);
      const refund = Math.floor(def.attack * sellRate);

      player.animals.splice(idx, 1);
      if (player.ridingAnimalId === owned.instanceId) {
        // 失去骑行动物不自动切换，置为空
        player.ridingAnimalId = null;
      }
      if (state.board[owned.tileId]) {
        state.board[owned.tileId].ownerId = null;
      }
      if (state.config.bankruptBuyback) {
        const list = (player.bankruptBuybacks ?? []).filter((b) => b.tileId !== owned.tileId);
        list.push({
          tileId: owned.tileId,
          animalId: owned.animalId,
          soldRound: state.round,
          expiresAtRound: state.round + BANKRUPT_BUYBACK_MAX_ROUNDS,
        });
        player.bankruptBuybacks = list;
      }

      this.changeCash(player, refund, `折价变卖【${def.name}】`, { kind: 'animalIncome' });
      totalRefund += refund;
      soldNames.push(def.name);
      lastAnimalId = def.id;
    }

    const soldSummaryText =
      soldNames.length === 1
        ? `【${soldNames[0]}】`
        : `${soldNames.length} 只动物（${soldNames.map((n) => `【${n}】`).join('、')}）`;

    this.addLog(
      state,
      'debt',
      `💸 ${player.avatarEmoji} ${player.name} 折价变卖了${soldSummaryText}，收回 ${totalRefund} 金币（当前现金 ${player.cash}）。`
    );
    if (player.lordTalent === 'estate_broker' && sellRate > baseSellRate) {
      const extraRefund = totalRefund - totalBaseRefund;
      if (extraRefund > 0) {
        this.recordPassiveTrigger(
          player,
          'lord_talent',
          'estate_broker',
          `80%折现多卖 +${extraRefund}金`,
          'toast'
        );
      }
    } else if (player.teamRole === 'tamer' && sellRate < baseSellRate) {
      this.recordPassiveTrigger(player, 'team_role', 'tamer', '惜兽折现 -10%', 'toast');
    }

    const pending = state.pendingAction;
    if (player.cash >= pending.amountOwed) {
      const isTollDebt = Boolean(pending.ledgerKind === 'toll' && pending.creditorId);
      this.changeCash(
        player,
        -pending.amountOwed,
        `还清债务`,
        isTollDebt ? { kind: 'tollPaidOut' } : undefined
      );
      if (pending.creditorId) {
        const creditor = this.getPlayer(state, pending.creditorId);
        this.changeCash(
          creditor,
          pending.amountOwed,
          `收回 ${player.name} 欠款`,
          isTollDebt ? { kind: 'tollReceived' } : undefined
        );
        if (pending.ownerHarvestSubsidy && pending.ownerHarvestSubsidy > 0) {
          this.changeCash(
            creditor,
            pending.ownerHarvestSubsidy,
            `🌾 丰收祭收租银行补贴（${pending.subsidyAnimalName ?? '丰收动物'}）`
          );
        }
        if (
          pending.amountOwed >= BOUNTY_TOLL_THRESHOLD &&
          pending.reason.includes('过路费') &&
          !this.isTeammate(state, player, creditor)
        ) {
          this.claimBountyIfApplicable(state, player, [creditor], `收取高额过路费 ${pending.amountOwed} 金币`);
        }
      } else if (pending.splitCreditorIds && pending.splitCreditorIds.length > 0) {
        const each = Math.floor(pending.amountOwed / pending.splitCreditorIds.length);
        for (const cid of pending.splitCreditorIds) {
          const c = state.players.find((p) => p.id === cid && !p.bankrupt);
          if (c) this.changeCash(c, each, `收回 ${player.name} 欠款`);
        }
      }
      this.addLog(
        state,
        'debt',
        `${player.avatarEmoji} ${player.name} 凑齐并还清了 ${pending.amountOwed} 金币债务！`
      );
      this.setBroadcast(
        player,
        '✅ 还清全部债务！',
        `你变卖${soldSummaryText}后凑足资金，已还清 ${pending.amountOwed} 金币欠款！`,
        'good',
        { animalId: lastAnimalId }
      );
      state.pendingAction = null;
      this.refreshBountyState(state, false);
      return this.continueAfterDebtResolved(state);
    }

    this.refreshBountyState(state, false);
    this.setBroadcast(
      player,
      '💸 变卖动物抵债',
      `你折价变卖了${soldSummaryText}收回 ${totalRefund} 金币（当前 ${player.cash} / 需还 ${pending.amountOwed}）`,
      'bad',
      { animalId: lastAnimalId }
    );
    return state;
  }

  private handleDeclareBankrupt(state: GameState, player: PlayerState): GameState {
    if (state.phase !== 'DEBT_SETTLE' || state.pendingAction?.type !== 'DEBT_SETTLE') {
      throw new Error('当前不在抵债阶段');
    }

    const pending = state.pendingAction;
    // 清空名下残余动物返还公海
    for (const owned of player.animals) {
      if (state.board[owned.tileId]) {
        state.board[owned.tileId].ownerId = null;
      }
    }
    player.animals = [];
    player.ridingAnimalId = null;
    player.bankruptBuybacks = undefined;

    const isTollBankrupt = Boolean(pending.ledgerKind === 'toll' && pending.creditorId);
    if (pending.creditorId && player.cash > 0) {
      const creditor = this.getPlayer(state, pending.creditorId);
      const give = player.cash;
      this.changeCash(
        creditor,
        give,
        `${player.name} 破产清算转交余款`,
        isTollBankrupt ? { kind: 'tollReceived' } : undefined
      );
    } else if (pending.splitCreditorIds && pending.splitCreditorIds.length > 0 && player.cash > 0) {
      const receivers = pending.splitCreditorIds
        .map((cid) => state.players.find((p) => p.id === cid && !p.bankrupt))
        .filter((p): p is PlayerState => Boolean(p));
      if (receivers.length > 0) {
        const each = Math.floor(player.cash / receivers.length);
        for (const r of receivers) this.changeCash(r, each, `${player.name} 破产清算分账`);
      }
    }
    if (player.cash > 0) {
      this.changeCash(
        player,
        -player.cash,
        '破产清算归零',
        isTollBankrupt ? { kind: 'tollPaidOut' } : undefined
      );
    }
    player.bankrupt = true;
    if (this.isSharedWalletMode(state)) {
      player.cash = 0;
    }
    this.expireTeamAegisIfNeeded(state, player, true);
    this.clearPlayerFateBond(state, player, false);
    const alreadyBankruptCount = state.players.filter((p) => p.bankrupt).length;
    player.bankruptOrder = alreadyBankruptCount;

    state.pendingAction = null;
    this.addLog(state, 'debt', `💀 ${player.avatarEmoji} ${player.name} 资不抵债，遗憾破产淘汰！`);
    this.setBroadcast(player, '💀 破产淘汰', '你资不抵债清空资产，遗憾退出角逐！', 'bad');
    this.refreshBountyState(state, false);

    return this.continueAfterDebtResolved(state);
  }

  /** 清理玩家现有的福祸相依契约及其搭档侧引用 */
  private clearPlayerFateBond(state: GameState, player: PlayerState, logExpiry = false): void {
    const bond = player.fateBond;
    if (!bond) return;
    const partner = state.players.find((p) => p.id === bond.partnerId);
    if (partner && partner.fateBond?.partnerId === player.id) {
      partner.fateBond = undefined;
    }
    player.fateBond = undefined;
    if (logExpiry && partner) {
      this.addLog(
        state,
        'chance',
        `🤝 【福祸相依契约】到期：${player.name} 与 ${partner.name} 的契约已自动解除！`
      );
    }
  }

  /** 获取处于活跃非坐牢状态的福祸相依契约搭档 */
  private getFateBondPartner(
    state: GameState,
    player: PlayerState
  ): { partner: PlayerState; role: 'initiator' | 'partner' } | null {
    const bond = player.fateBond;
    if (!bond) return null;
    const partner = state.players.find((p) => p.id === bond.partnerId);
    if (!partner || partner.bankrupt) {
      this.clearPlayerFateBond(state, player, false);
      return null;
    }
    if (partner.jailTurnsLeft > 0) {
      return null;
    }
    return { partner, role: bond.role };
  }

  /** 契约期间一方进入南境魔鬼转盘时，将未入狱且未在转盘内的搭档一并拽入 */
  private pullFateBondPartnerToDevilLoop(
    state: GameState,
    victim: PlayerState,
    reasonLabel: string
  ): void {
    const bond = this.getFateBondPartner(state, victim);
    if (!bond || bond.partner.position.startsWith('branch_c2_')) {
      return;
    }
    const partner = bond.partner;
    const prevPos = partner.position;
    partner.position = 'branch_c2_1';
    this.markEnteredDevilLoop(partner);
    this.appendSpecialMove(
      state,
      {
        kind: 'devil_loop',
        playerId: partner.id,
        fromNodeId: prevPos,
        toNodeId: 'branch_c2_1',
        label: `🤝 福祸相依！${partner.name} 被一起拽入魔鬼转盘！`,
      },
      true
    );
    this.addLog(
      state,
      'chance',
      `🤝 【福祸相依契约】拉人入圈！${victim.avatarEmoji} ${victim.name} ${reasonLabel}，契约搭档 ${partner.avatarEmoji} ${partner.name} 被一并拽入【南境魔鬼转盘】！`
    );
  }

  /** 奇遇奖励统一结算入口（支持福祸相依契约按 11->6/5 规则五五平分） */
  private grantChanceReward(
    state: GameState,
    player: PlayerState,
    amount: number,
    reason: string,
    fateBondNotes: string[],
    ledgerKind?: LedgerFactor
  ): void {
    if (amount <= 0) return;
    const tag = ledgerKind ? { kind: ledgerKind } : undefined;
    const rawBond = this.getFateBondPartner(state, player);
    const bond =
      rawBond && !(this.isSharedWalletMode(state) && this.isTeammate(state, player, rawBond.partner))
        ? rawBond
        : null;
    if (!bond) {
      this.changeCash(player, amount, reason, tag);
      return;
    }
    const myShare = splitFateBondGain(amount, bond.role);
    const partnerShare = amount - myShare;
    if (myShare > 0) {
      this.changeCash(player, myShare, `${reason}（福祸相依平分）`, tag);
    }
    if (partnerShare > 0) {
      this.changeCash(bond.partner, partnerShare, `🤝 福祸相依分享 ${player.name} 的${reason}`, tag);
    }
    fateBondNotes.push(
      `（🤝 福祸相依平分：${player.name} +${myShare}，${bond.partner.name} +${partnerShare}）`
    );
  }

  /** 将零笔、一笔或多笔并发债务推入抵债状态机 */
  private enqueueDebtsAndSettle(state: GameState, debts: PendingDebt[]): GameState {
    if (debts.length === 0) {
      return this.endTurn(state);
    }
    const [first, ...rest] = debts;
    state.pendingDebtQueue = rest.length > 0 ? [...(state.pendingDebtQueue ?? []), ...rest] : state.pendingDebtQueue;
    return this.enterDebtOrEmergencyAid(state, first);
  }

  /** 抵债或破产完成后继续消化队列中的下一笔并发债务，队列空则终局检查或换手 */
  private continueAfterDebtResolved(state: GameState): GameState {
    if (this.checkWinAndFinish(state)) {
      state.pendingDebtQueue = undefined;
      return state;
    }
    while (state.pendingDebtQueue && state.pendingDebtQueue.length > 0) {
      const nextDebt = state.pendingDebtQueue.shift()!;
      const debtor = state.players.find((p) => p.id === nextDebt.playerId);
      if (!debtor || debtor.bankrupt) {
        continue;
      }
      if (debtor.cash >= nextDebt.amountOwed) {
        const isTollDebt = Boolean(nextDebt.ledgerKind === 'toll' && nextDebt.creditorId);
        this.changeCash(
          debtor,
          -nextDebt.amountOwed,
          '还清债务',
          isTollDebt ? { kind: 'tollPaidOut' } : undefined
        );
        if (nextDebt.creditorId) {
          const creditor = this.getPlayer(state, nextDebt.creditorId);
          this.changeCash(
            creditor,
            nextDebt.amountOwed,
            `收回 ${debtor.name} 欠款`,
            isTollDebt ? { kind: 'tollReceived' } : undefined
          );
          if (nextDebt.ownerHarvestSubsidy && nextDebt.ownerHarvestSubsidy > 0) {
            this.changeCash(
              creditor,
              nextDebt.ownerHarvestSubsidy,
              `🌾 丰收祭收租银行补贴（${nextDebt.subsidyAnimalName ?? '丰收动物'}）`
            );
          }
          if (
            nextDebt.amountOwed >= BOUNTY_TOLL_THRESHOLD &&
            nextDebt.reason.includes('过路费') &&
            !this.isTeammate(state, debtor, creditor)
          ) {
            this.claimBountyIfApplicable(state, debtor, [creditor], `收取高额过路费 ${nextDebt.amountOwed} 金币`);
          }
        }
        continue;
      }
      return this.enterDebtOrEmergencyAid(state, nextDebt);
    }
    state.pendingDebtQueue = undefined;
    return this.endTurn(state);
  }

  /** 发起「强弱平衡大乱斗」混双表演擂台：总资产第1+倒数第1 VS 第2+倒数第2 */
  private initiateBalanceTeamDuel(state: GameState, triggerPlayer: PlayerState): GameState {
    const calcAssets = (p: PlayerState) =>
      p.cash + p.animals.reduce((sum, a) => sum + getAnimalDef(a.animalId).attack, 0);

    const eligible = this.getTeamDuelAvailablePlayers(state).sort(
      (a, b) => calcAssets(b) - calcAssets(a) || b.cash - a.cash
    );

    if (eligible.length < TEAM_DUEL_MIN_ACTIVE_RIDING) {
      const activeNonJail = state.players
        .filter((p) => this.isActiveOnBoard(p))
        .sort((a, b) => calcAssets(a) - calcAssets(b));
      const recipients = activeNonJail.slice(0, Math.min(2, activeNonJail.length));
      for (const r of recipients) {
        this.changeCash(r, 200, '🎭 强弱平衡大乱斗（人数不足补贴）');
      }
      this.addLog(
        state,
        'chance',
        `🎭 强弱平衡大乱斗：当前持坐骑玩家不足 4 人，改向资产靠后的 ${recipients.map((r) => r.name).join('、')} 各发放 +200 金币均衡补贴！`
      );
      return this.endTurn(state);
    }

    const pRank1 = eligible[0];
    const pRankLast = eligible[eligible.length - 1];
    const pRank2 = eligible[1];
    const pRankSecondLast = eligible[eligible.length - 2];

    const f1 = this.buildTeamDuelFighter(state, pRank1, 'attacker');
    const fLast = this.buildTeamDuelFighter(state, pRankLast, 'attacker');
    const f2 = this.buildTeamDuelFighter(state, pRank2, 'defender');
    const fSecondLast = this.buildTeamDuelFighter(state, pRankSecondLast, 'defender');

    this.addLog(
      state,
      'battle',
      `🎭 ${triggerPlayer.name} 引发【强弱平衡混双大乱斗】！第1名 ${pRank1.name} & 倒数第1 ${pRankLast.name} VS 第2名 ${pRank2.name} & 倒数第2 ${pRankSecondLast.name}！`
    );

    return this.startTeamRedDuel(state, f1, fLast, f2, fSecondLast, false, true);
  }

  /**
   * 公共动物所有权转移逻辑：
   * 1. 若原主失去的是正在骑行的动物，原主骑行状态置空（不自动切换）
   * 2. 新主若当前没有骑行动物，默认设为骑行该新动物
   */
  private grantAnimalToPlayer(state: GameState, tileId: string, newOwnerId: string): OwnedAnimal {
    const tile = state.board[tileId];
    if (!tile || !tile.animalId) {
      throw new Error(`Tile ${tileId} is not an animal tile`);
    }

    const newOwner = this.getPlayer(state, newOwnerId);
    let bonusAttack = 0;

    if (tile.ownerId) {
      const oldOwner = this.getPlayer(state, tile.ownerId);
      const oldIdx = oldOwner.animals.findIndex((a) => a.tileId === tileId);
      if (oldIdx !== -1) {
        const [removed] = oldOwner.animals.splice(oldIdx, 1);
        bonusAttack = removed.bonusAttack;
        if (oldOwner.ridingAnimalId === removed.instanceId) {
          oldOwner.ridingAnimalId = null;
        }
      }
    }

    // 该动物格位已产生新归属（他人抢买/夺取/原主购回/赎回），同步作废所有玩家对该格的破产回购权
    for (const p of state.players) {
      if (p.bankruptBuybacks?.some((b) => b.tileId === tileId)) {
        const nextOffers = p.bankruptBuybacks.filter((b) => b.tileId !== tileId);
        p.bankruptBuybacks = nextOffers.length > 0 ? nextOffers : undefined;
      }
    }

    const newInstance: OwnedAnimal = {
      instanceId: uid('ani'),
      animalId: tile.animalId,
      tileId,
      bonusAttack,
      acquiredRound: state.round,
    };

    newOwner.animals.push(newInstance);
    tile.ownerId = newOwnerId;
    tile.fogHidden = false;

    if (newOwner.ridingAnimalId === null) {
      newOwner.ridingAnimalId = newInstance.instanceId;
    }
    this.recordAcquiredAnimal(newOwner, tile.animalId);
    this.refreshBountyState(state, false);

    return newInstance;
  }

  private recordAcquiredAnimal(player: PlayerState, animalId: string): void {
    player.stats = player.stats ?? {};
    const list = player.stats.acquiredAnimalIds ?? [];
    if (!list.includes(animalId)) {
      list.push(animalId);
    }
    player.stats.acquiredAnimalIds = list;
  }

  private markEnteredDevilLoop(player: PlayerState): void {
    player.stats = player.stats ?? {};
    player.stats.enteredDevilLoop = true;
  }

  /** 获取玩家当前骑行动物的定义与标签列表 */
  private getPlayerRidingInfo(player: PlayerState): { def?: AnimalDef; tags: AnimalTag[] } {
    const riding = player.ridingAnimalId
      ? player.animals.find((a) => a.instanceId === player.ridingAnimalId)
      : undefined;
    if (!riding) return { def: undefined, tags: [] };
    const def = getAnimalDef(riding.animalId);
    return { def, tags: def.tags };
  }

  public getAnimalPower(owned: OwnedAnimal): number {
    return getAnimalDef(owned.animalId).attack + owned.bonusAttack;
  }

  /** 获取动物在决斗中的即时有效战力（含玩家临时狂暴药水加成、幽灵军师战意鼓舞、领主天赋/组队职业及当前生态天气决斗加成） */
  public getEffectiveAnimalPower(
    owned: OwnedAnimal,
    owner?: PlayerState,
    weatherId?: EcoWeatherId | null,
    role: 'attacker' | 'defender' = 'attacker',
    config?: Pick<GameConfig, 'redStarDuelDice'> | null
  ): number {
    const def = getAnimalDef(owned.animalId);
    const weatherBonus = weatherId ? calcWeatherDuelPowerBonus(def.tags, role, weatherId) : 0;
    const passiveBonus = getOwnerPassiveDuelAttackBonus(owner, config);
    const bossWeakenPenalty =
      owner?.factionRole === 'boss' && (owner.bossWeakenTurns ?? 0) > 0 && owned.isBossCore
        ? BOSS_HUNT_WEAKEN_PENALTY
        : 0;
    return Math.max(
      100,
      this.getAnimalPower(owned) -
        bossWeakenPenalty +
        Math.max(0, owner?.tempAttackBoost ?? 0) +
        Math.max(0, owner?.ghostAttackBoost ?? 0) +
        passiveBonus +
        weatherBonus
    );
  }

  /** 确保 state.mapNodes 为当前对局独立可写副本，避免污染全局共享 MAP_NODES */
  private ensureMutableMapNodes(state: GameState): MapNode[] {
    if (!state.mapNodes || state.mapNodes === MAP_NODES) {
      state.mapNodes = MAP_NODES.map((n) => ({
        ...n,
        next: [...n.next],
        prev: [...n.prev],
      }));
    }
    return state.mapNodes;
  }

  /** 将生态天气期间临时异变的格子（星格或顺风奇遇格）恢复为原本格子类型与名称 */
  private restoreTileMutations<T extends WeatherTileMutation>(
    state: GameState,
    mutations: T[]
  ): T[] {
    if (!mutations.length) return [];
    const nodes = this.ensureMutableMapNodes(state);
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const restored: T[] = [];

    for (const mut of mutations) {
      const node = nodeMap.get(mut.nodeId);
      if (node) {
        node.type = mut.originalType;
        node.name = mut.originalName;
        delete node.starColor;
      }
      restored.push({ ...mut });
    }
    return restored;
  }

  /** 进入狂风季风季时：随机挑选 5 个非核心的陷阱/加速/负面税格，临时异变为顺风奇遇格 */
  private applyMonsoonChanceMutations(state: GameState): WeatherTileMutation[] {
    const nodes = this.ensureMutableMapNodes(state);
    const excludedIds = new Set(['n_diamond_west', 'n_diamond_east']);

    const candidates = nodes.filter(
      (n) =>
        (n.type === 'slip' || n.type === 'boost' || (n.type === 'tax' && (n.cashDelta ?? 0) < 0)) &&
        !n.id.startsWith('branch_c2_') &&
        !n.id.startsWith('cross_loop_') &&
        !excludedIds.has(n.id)
    );
    if (!candidates.length) return [];

    const total = Math.min(5, candidates.length);
    const picked = shuffle(candidates, this.rng).slice(0, total);
    const mutations: WeatherTileMutation[] = [];

    picked.forEach((node, idx) => {
      const originalType = node.type;
      const originalName = node.name;
      node.type = 'chance';
      node.name = '顺风奇遇 · 狂风';
      delete node.starColor;

      mutations.push({
        nodeId: node.id,
        originalType,
        originalName,
        order: idx,
      });
    });

    return mutations;
  }

  /** 进入暗夜狩猎季时：随机挑选 9 个非动物非核心格，临时异变为 6 红星 + 3 黑星 */
  private applyHuntingStarMutations(state: GameState): HuntingStarMutation[] {
    const nodes = this.ensureMutableMapNodes(state);
    const mutableTypes = new Set(['chance', 'tax', 'boost', 'slip']);
    const excludedIds = new Set(['n_diamond_west', 'n_diamond_east']);

    const candidates = nodes.filter(
      (n) =>
        mutableTypes.has(n.type) &&
        !n.id.startsWith('branch_c2_') &&
        !n.id.startsWith('cross_loop_') &&
        !excludedIds.has(n.id)
    );
    if (!candidates.length) return [];

    const total = Math.min(9, candidates.length);
    const redTarget = Math.min(6, total);
    const picked = shuffle(candidates, this.rng).slice(0, total);
    const mutations: HuntingStarMutation[] = [];

    picked.forEach((node, idx) => {
      const originalType = node.type;
      const originalName = node.name;
      const newStarColor: 'red' | 'black' = idx < redTarget ? 'red' : 'black';

      node.type = 'star';
      node.starColor = newStarColor;
      node.name = newStarColor === 'red' ? '暗夜血月·红星' : '暗夜影袭·黑星';

      mutations.push({
        nodeId: node.id,
        newStarColor,
        originalType,
        originalName,
        order: idx,
      });
    });

    return mutations;
  }

  /** 初始化或每 5 轮切换全图周期生态天气/季度事件 */
  private initOrSwitchEcoWeather(state: GameState, isInitial: boolean): void {
    if (!state.config.ecoWeather) return;
    const isRandom = state.config.ecoWeatherRandom !== false;
    const prevId = state.ecoWeather?.currentId ?? null;
    const prevMutations = state.ecoWeather?.huntingMutations ?? [];
    const prevSeq = state.ecoWeather?.mutationSeq ?? 0;
    const prevMonsoonMutations = state.ecoWeather?.monsoonMutations ?? [];
    const prevMonsoonSeq = state.ecoWeather?.monsoonMutationSeq ?? 0;

    // 换季先清理并还原上一轮暗夜狩猎季与狂风季风季留下的临时异变格
    const restoredMutations =
      prevMutations.length > 0 ? this.restoreTileMutations(state, prevMutations) : [];
    const restoredMonsoonMutations =
      prevMonsoonMutations.length > 0 ? this.restoreTileMutations(state, prevMonsoonMutations) : [];

    const nextId = pickNextEcoWeatherId(prevId, this.rng, isRandom);
    const meta = ECO_WEATHER_META[nextId];
    const startRound = Math.max(1, state.round);
    const nextSwitchRound = startRound + ECO_WEATHER_SWITCH_INTERVAL;
    const prevCycle = state.ecoWeather?.cycleIndex ?? 0;

    let huntingMutations: HuntingStarMutation[] | undefined;
    let lastExitedMutations: HuntingStarMutation[] | undefined;
    let mutationSeq = prevSeq;

    if (nextId === 'night_hunt') {
      huntingMutations = this.applyHuntingStarMutations(state);
      mutationSeq = prevSeq + 1;
    } else if (prevId === 'night_hunt' && restoredMutations.length > 0) {
      lastExitedMutations = restoredMutations;
      mutationSeq = prevSeq + 1;
    }

    let monsoonMutations: WeatherTileMutation[] | undefined;
    let lastExitedMonsoonMutations: WeatherTileMutation[] | undefined;
    let monsoonMutationSeq = prevMonsoonSeq;

    if (nextId === 'monsoon') {
      monsoonMutations = this.applyMonsoonChanceMutations(state);
      monsoonMutationSeq = prevMonsoonSeq + 1;
    } else if (prevId === 'monsoon' && restoredMonsoonMutations.length > 0) {
      lastExitedMonsoonMutations = restoredMonsoonMutations;
      monsoonMutationSeq = prevMonsoonSeq + 1;
    }

    state.ecoWeather = {
      currentId: nextId,
      startedRound: startRound,
      nextSwitchRound,
      cycleIndex: isInitial ? 1 : prevCycle + 1,
      history: [...(state.ecoWeather?.history ?? []), nextId].slice(-8),
      ...(huntingMutations ? { huntingMutations } : {}),
      ...(lastExitedMutations ? { lastExitedMutations } : {}),
      ...(mutationSeq > 0 ? { mutationSeq } : {}),
      ...(monsoonMutations ? { monsoonMutations } : {}),
      ...(lastExitedMonsoonMutations ? { lastExitedMonsoonMutations } : {}),
      ...(monsoonMutationSeq > 0 ? { monsoonMutationSeq } : {}),
    };

    const previewMeta = !isRandom ? ECO_WEATHER_META[getSequentialNextEcoWeatherId(nextId)] : null;
    const previewSuffix = previewMeta ? `｜下季预告：${previewMeta.emoji}${previewMeta.shortTag}` : '';
    const mutationParts: string[] = [];
    if (nextId === 'night_hunt' && huntingMutations?.length) {
      mutationParts.push(`棋盘 ${huntingMutations.length} 处格子正陆续化为血月红星与影袭黑星！`);
    } else if (restoredMutations.length > 0) {
      mutationParts.push('暗夜星格已全部恢复原貌！');
    }
    if (nextId === 'monsoon' && monsoonMutations?.length) {
      mutationParts.push(`棋盘 ${monsoonMutations.length} 处格位化为顺风奇遇格！`);
    } else if (restoredMonsoonMutations.length > 0) {
      mutationParts.push('顺风奇遇格已恢复原貌！');
    }
    const mutationSuffix = mutationParts.length > 0 ? `（${mutationParts.join('')}）` : '';
    this.addLog(
      state,
      'system',
      `${meta.emoji} ${isInitial ? '初始生态季降临' : `第 ${startRound} 轮换季`}：【${meta.name}】开启！${meta.summary}（持续至第 ${nextSwitchRound - 1} 轮${previewSuffix}）${mutationSuffix}`
    );
  }

  private checkWinAndFinish(state: GameState): boolean {
    if (this.isBossHuntMode(state)) {
      const boss = this.getBossPlayer(state);
      const allies = state.players.filter((p) => p.factionRole === 'alliance');
      const aliveAllies = allies.filter((p) => !p.bankrupt);
      const allianceAnimals = aliveAllies.reduce((sum, p) => sum + p.animals.length, 0);
      const bossState = state.bossHuntState;
      const goal = bossState?.animalGoal ?? 16;
      const reqCracks = bossState?.requiredCracks ?? 1;
      const crackCount = bossState?.crackCount ?? 0;

      let winningFaction: 'boss' | 'alliance' | null = null;
      let winReason: 'animal_count' | 'elimination' = 'elimination';
      if (boss && boss.bankrupt) {
        winningFaction = 'alliance';
        winReason = 'elimination';
      } else if (aliveAllies.length === 0) {
        winningFaction = 'boss';
        winReason = 'elimination';
      } else if (allianceAnimals >= goal && crackCount >= reqCracks) {
        winningFaction = 'alliance';
        winReason = 'animal_count';
      }

      if (!winningFaction || !boss) {
        return false;
      }

      const leader =
        winningFaction === 'boss'
          ? boss
          : ([...aliveAllies].sort(
              (a, b) => b.animals.length - a.animals.length || b.cash - a.cash
            )[0] ?? allies[0]);

      state.phase = 'GAME_OVER';
      state.finishedAt = Math.max(Date.now(), state.startedAt ?? 0);
      state.pendingAction = null;
      state.winnerId = leader.id;
      const allianceWinnerTeamId = winningFaction === 'alliance' ? this.getBossAllianceTeamId(state) : null;
      state.winnerTeamId = allianceWinnerTeamId;
      state.winReason = winReason;
      state.rankings = this.computeRankings(
        state,
        leader.id,
        allianceWinnerTeamId,
        winningFaction
      );

      this.addLog(
        state,
        'win',
        winningFaction === 'boss'
          ? `👑 大魔王 ${boss.avatarEmoji}${boss.name} 击溃全部讨伐勇者，霸业永固夺得胜利！`
          : winReason === 'elimination'
            ? `⚔️ 勇者联盟成功讨伐破产大魔王 ${boss.name}，全盟夺得魔王围猎胜利！`
            : `⚔️ 勇者联盟破甲魔王 ${crackCount} 次并集齐 ${allianceAnimals} 只动物，成功合围夺冠！`
      );
      this.captureTimelineSample(state);
      return true;
    }

    if (this.isFixedTeamMode(state)) {
      const teamGoal = state.config.teamWinAnimalCount ?? TEAM_MODE_DEFAULT_WIN_ANIMALS;
      const currentTeamId = state.players[state.currentPlayerIndex]?.teamId;
      const teamStats = new Map<
        TeamId,
        {
          teamId: TeamId;
          members: PlayerState[];
          activeMembers: PlayerState[];
          animalCount: number;
          totalAssets: number;
        }
      >();
      for (const p of state.players) {
        if (!p.teamId) continue;
        let bucket = teamStats.get(p.teamId);
        if (!bucket) {
          bucket = {
            teamId: p.teamId,
            members: [],
            activeMembers: [],
            animalCount: 0,
            totalAssets: 0,
          };
          teamStats.set(p.teamId, bucket);
        }
        bucket.members.push(p);
        if (!p.bankrupt) {
          bucket.activeMembers.push(p);
          bucket.animalCount += p.animals.length;
          bucket.totalAssets +=
            this.getSettlementCashShare(state, p) +
            p.animals.reduce((sum, a) => sum + getAnimalDef(a.animalId).attack, 0);
        }
      }

      const goalWinners = [...teamStats.values()].filter(
        (t) => t.activeMembers.length > 0 && t.animalCount >= teamGoal
      );
      const survivingTeams = [...teamStats.values()].filter((t) => t.activeMembers.length > 0);

      let winningBucket: (typeof goalWinners)[number] | undefined;
      let winByElimination = false;
      if (goalWinners.length > 0) {
        goalWinners.sort((a, b) => {
          if (a.teamId === currentTeamId && b.teamId !== currentTeamId) return -1;
          if (b.teamId === currentTeamId && a.teamId !== currentTeamId) return 1;
          if (b.animalCount !== a.animalCount) return b.animalCount - a.animalCount;
          return b.totalAssets - a.totalAssets;
        });
        winningBucket = goalWinners[0];
      } else if (survivingTeams.length === 1) {
        winningBucket = survivingTeams[0];
        winByElimination = true;
      }

      if (!winningBucket) {
        return false;
      }

      const leader =
        [...winningBucket.activeMembers].sort(
          (a, b) => b.animals.length - a.animals.length || b.cash - a.cash
        )[0] ?? winningBucket.members[0];

      state.phase = 'GAME_OVER';
      state.finishedAt = Math.max(Date.now(), state.startedAt ?? 0);
      state.pendingAction = null;
      state.winnerId = leader.id;
      state.winnerTeamId = winningBucket.teamId;
      state.winReason = winByElimination ? 'elimination' : 'animal_count';
      state.rankings = this.computeRankings(state, leader.id, winningBucket.teamId);

      const meta = TEAM_META[winningBucket.teamId];
      const names = winningBucket.members.map((m) => `${m.avatarEmoji}${m.name}`).join(' & ');
      this.addLog(
        state,
        'win',
        winByElimination
          ? `🏆 恭喜 ${meta.emoji} ${meta.name}（${names}）成为全场唯一幸存队伍，夺得本局 2v2 组队总冠军！`
          : `🏆 恭喜 ${meta.emoji} ${meta.name}（${names}）全队集齐 ${winningBucket.animalCount} 只动物，夺得本局 2v2 组队总冠军！`
      );
      this.captureTimelineSample(state);
      return true;
    }

    const winnerByCount = state.players.find(
      (p) => !p.bankrupt && p.animals.length >= state.config.winAnimalCount
    );
    const activePlayers = state.players.filter((p) => !p.bankrupt);

    let winner: PlayerState | undefined = winnerByCount;
    if (!winner && activePlayers.length === 1) {
      winner = activePlayers[0];
    }

    if (!winner) {
      return false;
    }

    state.phase = 'GAME_OVER';
    state.finishedAt = Math.max(Date.now(), state.startedAt ?? 0);
    state.pendingAction = null;
    state.winnerId = winner.id;
    state.winnerTeamId = null;
    state.winReason = winnerByCount ? 'animal_count' : 'elimination';
    state.rankings = this.computeRankings(state, winner.id);

    this.addLog(
      state,
      'win',
      `🏆 恭喜 ${winner.avatarEmoji} ${winner.name} 集齐 ${winner.animals.length} 只动物夺得本局大富翁冠军！`
    );
    this.captureTimelineSample(state);
    return true;
  }

  private computeRankings(
    state: GameState,
    winnerId: string,
    winnerTeamId?: TeamId | null,
    bossHuntWinnerFaction?: 'boss' | 'alliance' | null
  ): RankingEntry[] {
    if (this.isBossHuntMode(state)) {
      const boss = this.getBossPlayer(state);
      const allies = state.players.filter((p) => p.factionRole === 'alliance');
      const allianceCount = Math.max(2, allies.length);
      const resolvedWinnerFaction =
        bossHuntWinnerFaction ?? (boss && boss.id === winnerId ? 'boss' : 'alliance');
      const bossScore = Math.min(8, allianceCount + 3);
      const allyWinScore = Math.min(6, allianceCount + 1);

      const buildEntry = (p: PlayerState, isWinFaction: boolean, rank: number, scoreEarned: number): RankingEntry => {
        const animalValue = p.animals.reduce((sum, a) => sum + getAnimalDef(a.animalId).attack, 0);
        const cashShare = this.getSettlementCashShare(state, p);
        return {
          rank,
          playerId: p.id,
          playerName: p.name,
          avatarEmoji: p.avatarEmoji,
          avatarImage: p.avatarImage,
          color: p.color,
          ...(p.teamId ? { teamId: p.teamId } : {}),
          ...(p.factionRole ? { factionRole: p.factionRole } : {}),
          animalCount: p.animals.length,
          cash: cashShare,
          animalValue,
          totalAssets: cashShare + animalValue,
          isWinner: isWinFaction,
          bankrupt: p.bankrupt,
          isAI: p.isAI,
          scoreEarned,
        };
      };

      const sortedAllies = [...allies].sort((a, b) => {
        if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
        if (a.bankrupt && b.bankrupt) return (b.bankruptOrder ?? 0) - (a.bankruptOrder ?? 0);
        if (b.animals.length !== a.animals.length) return b.animals.length - a.animals.length;
        return b.cash - a.cash;
      });

      const result: RankingEntry[] = [];
      if (resolvedWinnerFaction === 'boss') {
        if (boss) result.push(buildEntry(boss, true, 1, bossScore));
        for (const a of sortedAllies) {
          result.push(buildEntry(a, false, 2, 0));
        }
      } else {
        for (const a of sortedAllies) {
          result.push(buildEntry(a, true, 1, a.bankrupt ? 1 : allyWinScore));
        }
        if (boss) result.push(buildEntry(boss, false, 2, 0));
      }
      return result;
    }

    if (this.isFixedTeamMode(state)) {
      const teamBuckets = new Map<
        TeamId,
        {
          teamId: TeamId;
          isWinningTeam: boolean;
          hasActive: boolean;
          maxBankruptOrder: number;
          totalAnimals: number;
          totalAssets: number;
          members: Array<{
            player: PlayerState;
            animalValue: number;
            totalAssets: number;
            cashShare: number;
          }>;
        }
      >();

      for (const p of state.players) {
        const tid = p.teamId ?? TEAM_IDS[0];
        const animalValue = p.animals.reduce((sum, a) => sum + getAnimalDef(a.animalId).attack, 0);
        const cashShare = this.getSettlementCashShare(state, p);
        const totalAssets = cashShare + animalValue;
        let bucket = teamBuckets.get(tid);
        if (!bucket) {
          bucket = {
            teamId: tid,
            isWinningTeam: tid === winnerTeamId,
            hasActive: false,
            maxBankruptOrder: 0,
            totalAnimals: 0,
            totalAssets: 0,
            members: [],
          };
          teamBuckets.set(tid, bucket);
        }
        if (!p.bankrupt) bucket.hasActive = true;
        bucket.maxBankruptOrder = Math.max(bucket.maxBankruptOrder, p.bankruptOrder ?? 0);
        bucket.totalAnimals += p.animals.length;
        bucket.totalAssets += totalAssets;
        bucket.members.push({ player: p, animalValue, totalAssets, cashShare });
      }

      const sortedTeams = [...teamBuckets.values()].sort((a, b) => {
        if (a.isWinningTeam !== b.isWinningTeam) return a.isWinningTeam ? -1 : 1;
        if (a.hasActive !== b.hasActive) return a.hasActive ? -1 : 1;
        if (!a.hasActive && !b.hasActive && b.maxBankruptOrder !== a.maxBankruptOrder) {
          return b.maxBankruptOrder - a.maxBankruptOrder;
        }
        if (b.totalAssets !== a.totalAssets) return b.totalAssets - a.totalAssets;
        return b.totalAnimals - a.totalAnimals;
      });

      const teamCount = sortedTeams.length;
      const result: RankingEntry[] = [];
      sortedTeams.forEach((team, teamIdx) => {
        const teamRank = teamIdx + 1;
        // 若该队已双双破产（且非获胜队），整队得 0 分；否则共享对应组队名次分
        const teamScore = getTeamRankRewardScore(
          teamRank,
          teamCount,
          !(team.hasActive || team.isWinningTeam)
        );
        const sortedMembers = [...team.members].sort((x, y) => {
          if (x.player.bankrupt !== y.player.bankrupt) return x.player.bankrupt ? 1 : -1;
          if (y.totalAssets !== x.totalAssets) return y.totalAssets - x.totalAssets;
          return y.player.animals.length - x.player.animals.length;
        });
        for (const m of sortedMembers) {
          result.push({
            rank: teamRank,
            playerId: m.player.id,
            playerName: m.player.name,
            avatarEmoji: m.player.avatarEmoji,
            avatarImage: m.player.avatarImage,
            color: m.player.color,
            teamId: team.teamId,
            animalCount: m.player.animals.length,
            cash: m.cashShare,
            animalValue: m.animalValue,
            totalAssets: m.totalAssets,
            isWinner: team.isWinningTeam,
            bankrupt: m.player.bankrupt,
            isAI: m.player.isAI,
            scoreEarned: teamScore,
          });
        }
      });
      return result;
    }

    const entries = state.players.map((p) => {
      const animalValue = p.animals.reduce((sum, a) => sum + getAnimalDef(a.animalId).attack, 0);
      return {
        rank: 0,
        playerId: p.id,
        playerName: p.name,
        avatarEmoji: p.avatarEmoji,
        avatarImage: p.avatarImage,
        color: p.color,
        animalCount: p.animals.length,
        cash: p.cash,
        animalValue,
        totalAssets: p.cash + animalValue,
        isWinner: p.id === winnerId,
        bankrupt: p.bankrupt,
        isAI: p.isAI,
        bankruptOrder: p.bankruptOrder ?? 0,
      };
    });

    entries.sort((a, b) => {
      if (a.isWinner !== b.isWinner) return a.isWinner ? -1 : 1;
      if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
      if (a.bankrupt && b.bankrupt) return b.bankruptOrder - a.bankruptOrder;
      if (b.totalAssets !== a.totalAssets) return b.totalAssets - a.totalAssets;
      return b.animalCount - a.animalCount;
    });

    const playerCount = state.players.length;
    return entries.map((e, idx) => {
      const rank = idx + 1;
      return {
        rank,
        playerId: e.playerId,
        playerName: e.playerName,
        avatarEmoji: e.avatarEmoji,
        avatarImage: e.avatarImage,
        color: e.color,
        animalCount: e.animalCount,
        cash: e.cash,
        animalValue: e.animalValue,
        totalAssets: e.totalAssets,
        isWinner: e.isWinner,
        bankrupt: e.bankrupt,
        isAI: e.isAI,
        scoreEarned: getRankRewardScore(rank, playerCount, e.bankrupt),
      };
    });
  }

  private endTurn(state: GameState): GameState {
    if (this.checkWinAndFinish(state)) {
      return state;
    }

    const leavingPlayer = state.players[state.currentPlayerIndex];
    if (
      this.isBossHuntMode(state) &&
      leavingPlayer?.factionRole === 'boss' &&
      (leavingPlayer.bossWeakenTurns ?? 0) > 0
    ) {
      leavingPlayer.bossWeakenTurns = Math.max(0, (leavingPlayer.bossWeakenTurns ?? 0) - 1);
      if (leavingPlayer.bossWeakenTurns === 0) {
        this.addLog(state, 'system', `👑 ${leavingPlayer.name} 的破甲虚弱期结束，本命兽王恢复巅峰战力！`);
      }
    }

    const total = state.players.length;
    let nextIdx = state.currentPlayerIndex;
    let nextPlayer: PlayerState | null = null;
    const maxSteps = total * 2 + 1;

    for (let step = 0; step < maxSteps; step++) {
      nextIdx = (nextIdx + 1) % total;
      if (nextIdx === 0) {
        if ((state.config.maxRounds ?? 0) > 0 && state.round >= (state.config.maxRounds ?? 0)) {
          return this.finishByRoundLimit(state);
        }
        this.grantTeamBondRoundSync(state);
        this.captureTimelineSample(state);
        state.round += 1;
        if (this.isBossHuntMode(state)) {
          const boss = this.getBossPlayer(state);
          if (
            boss &&
            !boss.bankrupt &&
            !boss.bossTenacity &&
            boss.bossTenacityNextRound !== undefined &&
            state.round >= boss.bossTenacityNextRound
          ) {
            boss.bossTenacity = true;
            boss.bossTenacityNextRound = undefined;
            this.addLog(
              state,
              'system',
              `🛡️ 魔王霸体韧性充能就绪！${boss.avatarEmoji} ${boss.name} 重新获得 1 层控制抗性盾！`
            );
          }
        }
        if (
          state.config.ecoWeather &&
          (!state.ecoWeather || state.round >= state.ecoWeather.nextSwitchRound)
        ) {
          this.initOrSwitchEcoWeather(state, !state.ecoWeather);
        }
        this.refreshBountyState(state, true);
      }

      const candidate = state.players[nextIdx];
      // 施法者经过完整 1 轮再次轮转到自己时，清除其上轮施放的【拆台掩护】（不受破产/坐牢/禁足影响）
      for (const p of state.players) {
        if (p.tinkerTollSabotage?.casterId === candidate.id) {
          p.tinkerTollSabotage = undefined;
        }
      }
      if (candidate.bankrupt) {
        if (
          this.isBossHuntMode(state) &&
          state.config.bossGhostSupport !== false &&
          candidate.factionRole === 'alliance' &&
          step < total
        ) {
          const aliveAllies = state.players.filter(
            (p) => !p.bankrupt && p.factionRole === 'alliance' && p.id !== candidate.id
          );
          if (aliveAllies.length > 0) {
            const targetAlly = aliveAllies[Math.floor(this.rng() * aliveAllies.length)];
            const grantAtk = this.rng() < 0.5;
            if (grantAtk) {
              targetAlly.ghostAttackBoost = TEAM_GHOST_ATK_BOOST;
              this.addLog(
                state,
                'chance',
                `👻⚔️ 幽灵助威！破产勇者 ${candidate.name} 为 ${targetAlly.name} 施加【战意鼓舞】，下场决斗战力 +${TEAM_GHOST_ATK_BOOST}！`
              );
              this.setActorFloatingNotice(
                state,
                targetAlly,
                `👻 幽灵助威：战力 +${TEAM_GHOST_ATK_BOOST}`,
                'good',
                `${candidate.name} 的幽灵为 ${targetAlly.name} 施加 +${TEAM_GHOST_ATK_BOOST} 战意`
              );
            } else {
              targetAlly.ghostTollDiscountRate = TEAM_GHOST_TOLL_DISCOUNT_RATE;
              const pct = Math.round(TEAM_GHOST_TOLL_DISCOUNT_RATE * 100);
              this.addLog(
                state,
                'chance',
                `👻🛡️ 幽灵助威！破产勇者 ${candidate.name} 为 ${targetAlly.name} 施加【护盾庇护】，下次过路费 -${pct}%！`
              );
              this.setActorFloatingNotice(
                state,
                targetAlly,
                `👻 幽灵护盾：下次路费 -${pct}%`,
                'good',
                `${candidate.name} 的幽灵为 ${targetAlly.name} 施加 -${pct}% 护盾`
              );
            }
          }
          continue;
        }
        if (
          this.isFixedTeamMode(state) &&
          state.config.teamReviveOrGhost &&
          step < total
        ) {
          const aliveAlly = this.getTeammate(state, candidate, true);
          if (aliveAlly) {
            state.currentPlayerIndex = nextIdx;
            state.phase = 'TEAM_GHOST_SUPPORT';
            state.pendingAction = {
              type: 'TEAM_GHOST_SUPPORT',
              ghostPlayerId: candidate.id,
              allyPlayerId: aliveAlly.id,
              allyName: aliveAlly.name,
              allyEmoji: aliveAlly.avatarEmoji,
              allyAvatarImage: aliveAlly.avatarImage,
              atkBoost: TEAM_GHOST_ATK_BOOST,
              cashGrant: TEAM_GHOST_CASH_GRANT,
              tollDiscountPercent: Math.round(TEAM_GHOST_TOLL_DISCOUNT_RATE * 100),
            };
            return state;
          }
        }
        continue;
      }

      // 新回合开始：恢复本回合手牌使用额度，并结算上一轮开启的 1 轮制临时增益与福祸相依契约
      candidate.usedStrategyCardThisTurn = false;
      candidate.pendingRollModifier = undefined;
      candidate.pendingForkBranch = undefined;
      candidate.tempAttackBoost = 0;
      candidate.tempTollBoostRate = 0;
      candidate.declinedWordCoopTargets = undefined;
      this.expireTeamAegisIfNeeded(state, candidate, false);
      if (candidate.fateBond?.ownerPlayerId === candidate.id) {
        this.clearPlayerFateBond(state, candidate, true);
      }

      // 若中【禁足封锁令】，直接消耗 1 层封锁并跳过其本回合行动（防止其掷骰或冲线获胜）
      if ((candidate.skipTurnsLeft ?? 0) > 0 && step < total) {
        candidate.skipTurnsLeft = Math.max(0, (candidate.skipTurnsLeft ?? 0) - 1);
        this.addLog(
          state,
          'chance',
          `🔒 【禁足封锁令】生效！${candidate.avatarEmoji} ${candidate.name} 本回合被限制行动，强制跳过！`
        );
        // 若本手已有 3D 大舞台或核心播报，勿覆写，仅追加日志留痕
        if (!this.turnBroadcast) {
          this.setBroadcast(
            candidate,
            '🔒 禁足封锁生效！',
            '你因【禁足封锁令】被限制行动，本回合强制跳过！',
            'bad'
          );
        }
        continue;
      }

      candidate.skipTurnsLeft = 0;
      nextPlayer = candidate;
      break;
    }

    if (!nextPlayer) {
      nextPlayer = state.players[nextIdx];
      nextPlayer.skipTurnsLeft = 0;
    }

    state.currentPlayerIndex = nextIdx;
    if (nextPlayer.jailTurnsLeft > 0) {
      const cardPrice = state.config.jailCardPrice ?? 500;
      const sellers = this.buildJailSellers(state, nextPlayer, cardPrice);
      state.phase = 'JAIL_TURN';
      state.pendingAction = {
        type: 'JAIL_TURN',
        playerId: nextPlayer.id,
        jailTurnsLeft: nextPlayer.jailTurnsLeft,
        hasOwnCard: nextPlayer.jailFreeCards > 0,
        cardPrice,
        sellers,
        canAffordBuy:
          nextPlayer.cash >= cardPrice || sellers.some((s) => Boolean(s.isTeammate)),
      };
      return state;
    }

    return this.enterWaitRollOrBuyback(state, nextPlayer);
  }

  /**
   * 玩家即将开始正常掷骰回合前：清理已过期或已被买走的回购权，
   * 若存在仍在有效期内（最多 8 个全局大轮次）且当前至少买得起 1 只的可回购动物，则进入 BUYBACK_PROMPT。
   */
  private enterWaitRollOrBuyback(state: GameState, player: PlayerState): GameState {
    if (!state.config.bankruptBuyback || !player.bankruptBuybacks?.length) {
      if (!state.config.bankruptBuyback && player.bankruptBuybacks) {
        player.bankruptBuybacks = undefined;
      }
      return this.enterBossTurnChoiceOrFork(state, player);
    }

    const keptOffers: BankruptBuybackOffer[] = [];
    const promptItems: BankruptBuybackPromptItem[] = [];

    for (const offer of player.bankruptBuybacks) {
      const tile = state.board[offer.tileId];
      // 已被其他人购买或夺走，或格子无动物，回购权立即作废
      if (!tile || tile.ownerId !== null || tile.animalId !== offer.animalId) {
        continue;
      }
      // 超过 8 个全局大轮次（即 currentRound > soldRound + 8），过期清除
      if (state.round > offer.expiresAtRound) {
        continue;
      }

      keptOffers.push(offer);

      // 与卖出发生在同一全局大轮次（如 extra_turn）不弹出，保留待后续大轮次开始触发
      if (state.round <= offer.soldRound) {
        continue;
      }

      const def = getAnimalDef(offer.animalId);
      const quote = calcBankruptBuybackQuote(def.attack, offer.soldRound, state.round);
      if (!quote) continue;

      promptItems.push({
        tileId: offer.tileId,
        animalId: offer.animalId,
        basePrice: def.attack,
        rate: quote.rate,
        ratePercent: quote.ratePercent,
        buybackPrice: quote.buybackPrice,
        soldRound: offer.soldRound,
        expiresAtRound: offer.expiresAtRound,
        remainingRounds: quote.remainingRounds,
        canAfford: player.cash >= quote.buybackPrice,
      });
    }

    player.bankruptBuybacks = keptOffers.length > 0 ? keptOffers : undefined;

    // 防止玩家通过蹲坑攒钱原地赎回直接凑齐胜利：达到赎回动物数上限时静默跳过，不触发弹窗（但保留未过期权益）
    const buybackCap = calcBankruptBuybackAnimalCap(state.config.winAnimalCount);
    if (player.animals.length >= buybackCap) {
      return this.enterBossTurnChoiceOrFork(state, player);
    }

    if (promptItems.length > 0 && promptItems.some((item) => item.canAfford)) {
      state.phase = 'BUYBACK_PROMPT';
      state.pendingAction = {
        type: 'BUYBACK_PROMPT',
        playerId: player.id,
        round: state.round,
        items: promptItems,
      };
      return state;
    }

    return this.enterBossTurnChoiceOrFork(state, player);
  }

  /** 固定组队【军师策士】：第 4 轮起每 4 大轮回合开始自动补牌（无无懈必补无懈，已有补随机卡；满 4 张保留就绪待命） */
  private applyStrategistPeriodicSupply(state: GameState, player: PlayerState): void {
    if (
      !this.isFixedTeamMode(state) ||
      !state.config.teamRoles ||
      !state.config.strategyCards ||
      player.teamRole !== 'strategist' ||
      player.bankrupt ||
      player.jailTurnsLeft > 0
    ) {
      return;
    }
    const readyRound = player.strategistSupplyReadyRound ?? STRATEGIST_FIRST_SUPPLY_ROUND;
    if (state.round < readyRound) return;

    const hand = [...(player.strategyCards ?? [])];
    const limit = getPlayerStrategyHandLimit(player);
    // 满上限时保留就绪待命（不补牌不耗冷却，也不发金币），待腾出空位后的下一个自己正常回合立即补发
    if (hand.length >= limit) {
      return;
    }

    const needsNullify = !hand.includes('nullify');
    const drawn: StrategyCardKind = needsNullify
      ? 'nullify'
      : this.pickRandomStrategyCardKind(state);
    hand.push(drawn);
    player.strategyCards = hand;
    player.strategistSupplyReadyRound = state.round + STRATEGIST_SUPPLY_COOLDOWN;

    this.addLog(
      state,
      'chance',
      needsNullify
        ? `🃏 军师策士筹谋触发！${player.avatarEmoji} ${player.name} 手中暂无防身牌，补领 1 张【🛡️ 无懈可击】（${hand.length}/${limit}，下次第 ${player.strategistSupplyReadyRound} 轮）！`
        : `🃏 军师策士筹谋触发！${player.avatarEmoji} ${player.name} 自动补抽 1 张策略卡（${hand.length}/${limit}，下次第 ${player.strategistSupplyReadyRound} 轮）！`
    );
    this.recordPassiveTrigger(
      player,
      'team_role',
      'strategist',
      needsNullify ? '筹谋补领 无懈可击' : '筹谋补抽 1张策略卡',
      'toast'
    );
  }

  /** 魔王围猎：若当前行动者是大魔王，回合前弹出战术二选一（魔步狂飙双骰 vs 暗影摸牌） */
  private enterBossTurnChoiceOrFork(state: GameState, player: PlayerState): GameState {
    this.applyStrategistPeriodicSupply(state, player);
    if (this.isBossHuntMode(state) && player.factionRole === 'boss') {
      const hand = player.strategyCards ?? [];
      const handLimit = getPlayerStrategyHandLimit(player);
      const handFull = hand.length >= handLimit;
      const onCooldown =
        player.bossLastDrawRound !== undefined && state.round - player.bossLastDrawRound < 2;
      const canShadowDraw = !handFull && !onCooldown;
      const shadowDrawCooldownReason = handFull
        ? `手牌已满 ${handLimit} 张，请先打出或使用魔步狂飙`
        : onCooldown
          ? `暗影摸牌冷却中（需间隔 1 轮，第 ${(player.bossLastDrawRound ?? state.round) + 2} 轮可用）`
          : undefined;
      state.phase = 'BOSS_TURN_CHOICE';
      state.pendingAction = {
        type: 'BOSS_TURN_CHOICE',
        playerId: player.id,
        canShadowDraw,
        shadowDrawCooldownReason,
        handCount: hand.length,
        handLimit,
        handFull,
      };
      return state;
    }
    return this.enterWaitRollOrFork(state, player);
  }

  private handleBossTurnChoiceDecision(
    state: GameState,
    player: PlayerState,
    choice: 'double_dice' | 'shadow_draw'
  ): GameState {
    if (state.phase !== 'BOSS_TURN_CHOICE' || state.pendingAction?.type !== 'BOSS_TURN_CHOICE') {
      throw new Error('当前不在魔王回合二选一阶段');
    }
    const pending = state.pendingAction;
    if (choice === 'shadow_draw') {
      if (!pending.canShadowDraw) {
        throw new Error(pending.shadowDrawCooldownReason || '当前不可选择暗影摸牌');
      }
      const drawn = this.pickRandomStrategyCardKind(state);
      const meta = STRATEGY_CARD_META[drawn];
      player.strategyCards = [...(player.strategyCards ?? []), drawn];
      player.bossLastDrawRound = state.round;
      state.pendingAction = null;
      this.addLog(
        state,
        'chance',
        `🃏👑 魔王暗影摸牌！${player.avatarEmoji} ${player.name} 舍弃双骰，额外抽取了 1 张【${meta.emoji} ${meta.name}】（手牌 ${player.strategyCards.length}/${pending.handLimit}）！`
      );
      this.setBroadcast(
        player,
        '🃏👑 魔王 · 暗影摸牌！',
        `${player.name} 额外摸取了 1 张【${meta.emoji} ${meta.name}】，随后将进行单骰移动！`,
        'chance'
      );
      return this.enterWaitRollOrFork(state, player);
    }

    player.pendingRollModifier = { kind: 'double_dice' };
    state.pendingAction = null;
    this.addLog(
      state,
      'chance',
      `🚀👑 魔王魔步狂飙！${player.avatarEmoji} ${player.name} 选择本回合投掷 2 颗骰子高速进军！`
    );
    this.setBroadcast(
      player,
      '🚀👑 魔王 · 魔步狂飙！',
      `${player.name} 激活了双骰狂飙，本回合将投掷 2 颗骰子！`,
      'chance'
    );
    return this.enterWaitRollOrFork(state, player);
  }

  private handleBankruptBuybackDecision(
    state: GameState,
    player: PlayerState,
    tileIds: string[]
  ): GameState {
    if (state.phase !== 'BUYBACK_PROMPT' || state.pendingAction?.type !== 'BUYBACK_PROMPT') {
      throw new Error('当前不在破产回购阶段');
    }

    const pending = state.pendingAction;
    const uniqueTileIds = Array.from(new Set(tileIds));

    if (uniqueTileIds.length === 0) {
      return this.enterBossTurnChoiceOrFork(state, player);
    }

    if (uniqueTileIds.length > BANKRUPT_BUYBACK_MAX_PER_TURN) {
      throw new Error(`每回合最多只能赎回 ${BANKRUPT_BUYBACK_MAX_PER_TURN} 只动物`);
    }

    const buybackCap = calcBankruptBuybackAnimalCap(state.config.winAnimalCount);
    if (
      player.animals.length >= buybackCap ||
      player.animals.length + uniqueTileIds.length > buybackCap
    ) {
      throw new Error(
        `已有 ≥ ${buybackCap} 只动物时不可再触发赎回（最多通过赎回达到 ${buybackCap} 只，不可靠赎回获胜）`
      );
    }

    const itemByTile = new Map(pending.items.map((item) => [item.tileId, item]));
    const selectedItems: BankruptBuybackPromptItem[] = [];
    let totalCost = 0;

    for (const tileId of uniqueTileIds) {
      const item = itemByTile.get(tileId);
      if (!item) {
        throw new Error('所选动物不在当前可回购列表中');
      }
      const tile = state.board[tileId];
      if (!tile || tile.ownerId !== null || tile.animalId !== item.animalId) {
        throw new Error('该动物已被其他玩家拥有，无法再回购');
      }
      selectedItems.push(item);
      totalCost += item.buybackPrice;
    }

    if (player.cash < totalCost) {
      throw new Error(`金币不足，赎回所选动物需要 ${totalCost} 金币（当前 ${player.cash}）`);
    }

    const animalNames = selectedItems.map((item) => getAnimalDef(item.animalId).name);
    const namesSummary =
      animalNames.length === 1
        ? `【${animalNames[0]}】`
        : `${animalNames.length} 只动物（${animalNames.map((n) => `【${n}】`).join('、')}）`;

    this.changeCash(player, -totalCost, `破产回购${namesSummary}`, { kind: 'animalSpend' });
    for (const item of selectedItems) {
      this.grantAnimalToPlayer(state, item.tileId, player.id);
    }

    const rateNote =
      selectedItems.length === 1
        ? `（${selectedItems[0].ratePercent}% 赎回价）`
        : `（合计 ${totalCost} 金币）`;

    this.addLog(
      state,
      'buy',
      `🔄 ${player.avatarEmoji} ${player.name} 花费 ${totalCost} 金币成功回购了${namesSummary}${rateNote}！`
    );
    this.setBroadcast(
      player,
      '🔄 破产动物回购成功！',
      `你花费 ${totalCost} 金币成功赎回${namesSummary}！`,
      'good',
      { animalId: selectedItems[selectedItems.length - 1].animalId }
    );

    if (this.checkWinAndFinish(state)) {
      return state;
    }

    return this.enterBossTurnChoiceOrFork(state, player);
  }

  private sendPlayerToJail(
    state: GameState,
    player: PlayerState,
    reason: string,
    createFreshStep = false,
    fixedJailNodeId?: string
  ): void {
    if (
      this.isBossHuntMode(state) &&
      player.factionRole === 'boss' &&
      reason.includes('抽奖卡') &&
      this.tryConsumeBossTenacity(state, player, `奇遇入狱（${reason}）`)
    ) {
      return;
    }
    const rawTurns = state.config.jailTurns ?? 3;
    let turns =
      player.lordTalent === 'jail_breaker' ? Math.max(1, rawTurns - 1) : rawTurns;
    let reduceNote =
      player.lordTalent === 'jail_breaker' && turns < rawTurns
        ? '（🗝️ 越狱惯犯减刑 1 轮）'
        : '';
    if (this.isBossHuntMode(state) && player.factionRole === 'boss') {
      turns = 1;
      reduceNote = '（👑 魔王减刑折半·最多 1 回合）';
    }
    const jailIds = getJailNodeIds(state.mapNodes);
    const targetJailId =
      fixedJailNodeId && jailIds.includes(fixedJailNodeId)
        ? fixedJailNodeId
        : jailIds[Math.floor(this.rng() * jailIds.length)] ?? JAIL_NODE_ID;
    const jailName = this.getStateNode(state, targetJailId)?.name ?? '生态监狱';

    const prevPos = player.position;
    player.position = targetJailId;
    player.jailTurnsLeft = turns;
    if (prevPos !== targetJailId) {
      this.appendSpecialMove(
        state,
        {
          kind: 'goto_jail',
          playerId: player.id,
          fromNodeId: prevPos,
          toNodeId: targetJailId,
          label: `🚔 ${player.name} 押送${jailName}`,
        },
        createFreshStep
      );
    }
    this.addLog(
      state,
      'chance',
      `🚔 ${player.avatarEmoji} ${player.name} 因${reason}被送入【${jailName}】，需停赛 ${turns} 回合${reduceNote}！`
    );
    this.setBroadcast(player, `🚔 抓入${jailName}！`, `你因${reason}被关押，停赛 ${turns} 回合${reduceNote}！`, 'bad');
    if (player.lordTalent === 'jail_breaker' && turns < rawTurns) {
      this.recordPassiveTrigger(
        player,
        'lord_talent',
        'jail_breaker',
        `减刑 1轮 · 仅停${turns}回合`,
        'toast'
      );
    }
  }

  private handleJailDecision(
    state: GameState,
    player: PlayerState,
    choice: 'use_own' | 'buy_from_player' | 'wait',
    sellerId?: string
  ): GameState {
    if (state.phase !== 'JAIL_TURN' || state.pendingAction?.type !== 'JAIL_TURN') {
      throw new Error('当前不在监狱决策阶段');
    }

    const pending = state.pendingAction;

    if (choice === 'use_own') {
      if (player.jailFreeCards <= 0) {
        throw new Error('你当前没有出狱券');
      }
      player.jailFreeCards -= 1;
      player.jailTurnsLeft = 0;
      this.addLog(
        state,
        'chance',
        `🎫 ${player.avatarEmoji} ${player.name} 使用了手中的【出狱券】，立即恢复自由，本回合可正常掷骰！`
      );
      this.setBroadcast(player, '🎫 使用出狱券自由！', '你凭手中【出狱券】立即释放，本回合可正常掷骰！', 'good');
      this.grantJailBreakerReleaseBonus(state, player);
      return this.enterWaitRollOrBuyback(state, player);
    }

    if (choice === 'buy_from_player') {
      const declined = pending.declinedSellerIds ?? [];
      const targetSellerId =
        sellerId ??
        pending.sellers.find((s) => !declined.includes(s.playerId) && s.isTeammate)?.playerId ??
        pending.sellers.find((s) => !declined.includes(s.playerId))?.playerId;
      if (!targetSellerId) {
        throw new Error('当前没有可请求购买出狱券的玩家');
      }
      if (declined.includes(targetSellerId)) {
        throw new Error('该玩家本回合已拒绝出狱券请求，请选择其他玩家');
      }
      const seller = this.getPlayer(state, targetSellerId);
      if (seller.bankrupt || seller.id === player.id || seller.jailFreeCards <= 0) {
        throw new Error('所选玩家暂无可用的出狱券');
      }
      const isTeammate = this.isTeammate(state, player, seller);
      const price = isTeammate ? 0 : pending.cardPrice;
      if (player.cash < price) {
        throw new Error(`金币不足 ${price}，无法购买出狱券`);
      }

      // 发起购买/队友0元保释请求，由持券玩家自主决定同意或拒绝
      state.phase = 'JAIL_PASS_OFFER';
      state.pendingAction = {
        type: 'JAIL_PASS_OFFER',
        buyerId: player.id,
        buyerName: player.name,
        buyerEmoji: player.avatarEmoji,
        buyerAvatarImage: player.avatarImage,
        sellerId: seller.id,
        sellerName: seller.name,
        sellerEmoji: seller.avatarEmoji,
        sellerAvatarImage: seller.avatarImage,
        cardPrice: price,
        isTeammate: isTeammate || undefined,
        jailTurnsLeft: player.jailTurnsLeft,
        sellerCardCount: seller.jailFreeCards,
        declinedSellerIds: [...declined],
      };
      this.addLog(
        state,
        'system',
        isTeammate
          ? `🤝 ${player.avatarEmoji} ${player.name} 请求同队队友 ${seller.avatarEmoji} ${seller.name} 使用【出狱券】免费（0 元）保释出狱，等待队友回应...`
          : `🎫 ${player.avatarEmoji} ${player.name} 想花 ${price} 金币向 ${seller.avatarEmoji} ${seller.name} 购买【出狱券】，等待对方回应...`
      );
      return state;
    }

    // 选择在狱中等待 1 回合
    player.jailTurnsLeft = Math.max(0, player.jailTurnsLeft - 1);
    state.pendingAction = null;
    if (player.jailTurnsLeft === 0) {
      this.addLog(
        state,
        'move',
        `⛓️ ${player.avatarEmoji} ${player.name} 刑满释放！下回合起恢复正常行动。`
      );
      this.setBroadcast(player, '⛓️ 刑满释放', '你已服完监狱刑期，下回合起恢复自由！', 'good');
      this.grantJailBreakerReleaseBonus(state, player);
    } else {
      this.addLog(
        state,
        'move',
        `⛓️ ${player.avatarEmoji} ${player.name} 本回合在监狱反思，还需停赛 ${player.jailTurnsLeft} 回合。`
      );
      this.setBroadcast(player, '⛓️ 狱中停赛 1 回合', `你当前在监狱反思休息，还剩 ${player.jailTurnsLeft} 回合`, 'neutral');
    }
    return this.endTurn(state);
  }

  private handleJailPassResponse(
    state: GameState,
    seller: PlayerState,
    accept: boolean
  ): GameState {
    if (state.phase !== 'JAIL_PASS_OFFER' || state.pendingAction?.type !== 'JAIL_PASS_OFFER') {
      throw new Error('当前不在出狱券出售确认阶段');
    }

    const pending = state.pendingAction;
    if (seller.id !== pending.sellerId) {
      throw new Error('只有被请求的持券玩家才能回应');
    }

    const buyer = this.getPlayer(state, pending.buyerId);
    const price = pending.cardPrice;
    const isTeammate = Boolean(pending.isTeammate || this.isTeammate(state, buyer, seller));

    if (accept) {
      if (seller.bankrupt || seller.jailFreeCards <= 0) {
        throw new Error('你当前没有可用的出狱券');
      }
      if (price > 0 && buyer.cash < price) {
        throw new Error(`对方金币不足 ${price}，无法完成购买`);
      }

      if (price > 0) {
        this.changeCash(buyer, -price, `向 ${seller.name} 购得【出狱券】`);
        this.changeCash(seller, price, `向 ${buyer.name} 售出【出狱券】`);
      }
      seller.jailFreeCards -= 1;
      buyer.jailTurnsLeft = 0;
      this.addLog(
        state,
        'buy',
        isTeammate && price === 0
          ? `🤝 ${seller.avatarEmoji} ${seller.name} 立即交出 1 张【出狱券】0 元免费保释队友 ${buyer.avatarEmoji} ${buyer.name} 出狱！`
          : `🎫 ${seller.avatarEmoji} ${seller.name} 同意出售！${buyer.avatarEmoji} ${buyer.name} 花费 ${price} 金币购得【出狱券】，立即出狱并可正常掷骰！`
      );
      this.setBroadcast(
        buyer,
        isTeammate && price === 0 ? '🤝 队友 0 元保释出狱！' : '🎫 购券出狱成功！',
        isTeammate && price === 0
          ? `队友 ${seller.name} 免费交出【出狱券】将你保释出狱，本回合恢复自由掷骰！`
          : `${seller.name} 同意以 ${price} 金币售出【出狱券】，${buyer.name} 恢复自由！`,
        'good'
      );
      this.grantJailBreakerReleaseBonus(state, buyer);
      if (isTeammate && price === 0 && seller.teamId) {
        this.addTeamBondEnergy(
          state,
          seller.teamId,
          TEAM_BOND_GAIN_ALLY_BAIL,
          `0元保释队友 ${buyer.name}`,
          seller,
          { isHighlight: true }
        );
      }
      return this.enterWaitRollOrBuyback(state, buyer);
    }

    // 卖家拒绝出售：记录该卖家并退回 JAIL_TURN 让狱中玩家选择其他持券人或等待
    const basePrice = state.config.jailCardPrice ?? 500;
    const nextDeclined = pending.declinedSellerIds.includes(seller.id)
      ? [...pending.declinedSellerIds]
      : [...pending.declinedSellerIds, seller.id];
    const sellers = this.buildJailSellers(state, buyer, basePrice);

    state.phase = 'JAIL_TURN';
    state.pendingAction = {
      type: 'JAIL_TURN',
      playerId: buyer.id,
      jailTurnsLeft: buyer.jailTurnsLeft,
      hasOwnCard: buyer.jailFreeCards > 0,
      cardPrice: basePrice,
      sellers,
      canAffordBuy: buyer.cash >= basePrice || sellers.some((s) => Boolean(s.isTeammate)),
      declinedSellerIds: nextDeclined,
      lastDeclinedSellerName: seller.name,
    };
    this.addLog(
      state,
      'system',
      `🚫 ${seller.avatarEmoji} ${seller.name} 拒绝向 ${buyer.name} 出售【出狱券】，${buyer.name} 可继续选择其他持券玩家或停赛等待。`
    );
    this.setFloatingNotice(state, `${seller.name} 拒绝向 ${buyer.name} 出售出狱券`, 'neutral', [
      { playerId: buyer.id, text: `${seller.name} 拒绝出售出狱券`, tone: 'bad' },
      { playerId: seller.id, text: `已拒绝向 ${buyer.name} 出售出狱券`, tone: 'neutral' },
    ]);
    return state;
  }

  /** 发起方在自己 WAIT_ROLL 阶段主动邀请另一位未破产玩家合作拼字（按贡献字数比例分配奖金） */
  private handleWordCoopPropose(
    state: GameState,
    proposer: PlayerState,
    targetPlayerId: string,
    setId: string
  ): GameState {
    if (state.phase !== 'WAIT_ROLL') {
      throw new Error('只能在投骰前阶段发起拼字合作');
    }
    if (proposer.bankrupt || proposer.jailTurnsLeft > 0) {
      throw new Error('当前状态无法发起拼字合作');
    }

    const partner = this.getPlayer(state, targetPlayerId);
    if (partner.id === proposer.id || partner.bankrupt) {
      throw new Error('无法向该玩家发起拼字合作');
    }

    const cooldownKey = `${setId}:${partner.id}`;
    if ((proposer.declinedWordCoopTargets ?? []).includes(cooldownKey)) {
      throw new Error('对方本回合已婉拒该套拼字请求');
    }

    const plan = evaluateWordCoopPlan(
      setId,
      proposer.wordProgress[setId] ?? [],
      partner.wordProgress[setId] ?? []
    );
    if (!plan) {
      throw new Error('双方当前字牌暂不足以合力凑齐该套装');
    }

    state.phase = 'WORD_COOP_OFFER';
    state.pendingAction = {
      type: 'WORD_COOP_OFFER',
      proposerId: proposer.id,
      proposerName: proposer.name,
      proposerEmoji: proposer.avatarEmoji,
      proposerAvatarImage: proposer.avatarImage,
      partnerId: partner.id,
      partnerName: partner.name,
      partnerEmoji: partner.avatarEmoji,
      partnerAvatarImage: partner.avatarImage,
      setId: plan.setId,
      setName: plan.setName,
      totalReward: plan.totalReward,
      perCharReward: plan.perCharReward,
      proposerChars: plan.proposerChars,
      partnerChars: plan.partnerChars,
      proposerReward: plan.proposerReward,
      partnerReward: plan.partnerReward,
    };

    this.addLog(
      state,
      'chance',
      `🤝 ${proposer.avatarEmoji} ${proposer.name} 邀请 ${partner.avatarEmoji} ${partner.name} 合拼【${plan.setName}】（${proposer.name}出「${plan.proposerChars.join('')}」分 +${plan.proposerReward}，${partner.name}出「${plan.partnerChars.join('')}」分 +${plan.partnerReward}），等待对方回应！`
    );
    return state;
  }

  /** 受邀方回应拼字合作请求：同意后按字扣牌分账，拒绝后记录冷却并恢复发起方 WAIT_ROLL */
  private handleWordCoopResponse(
    state: GameState,
    partner: PlayerState,
    accept: boolean
  ): GameState {
    if (state.phase !== 'WORD_COOP_OFFER' || state.pendingAction?.type !== 'WORD_COOP_OFFER') {
      throw new Error('当前不在拼字合作确认阶段');
    }

    const pending = state.pendingAction;
    if (partner.id !== pending.partnerId) {
      throw new Error('只有受邀拼字搭档才能回应');
    }

    const proposer = this.getPlayer(state, pending.proposerId);
    state.pendingAction = null;
    state.phase = 'WAIT_ROLL';

    if (accept) {
      const plan = evaluateWordCoopPlan(
        pending.setId,
        proposer.wordProgress[pending.setId] ?? [],
        partner.wordProgress[pending.setId] ?? []
      );
      if (!plan) {
        throw new Error('双方当前字牌已变更，无法完成拼字兑奖');
      }

      proposer.wordProgress[plan.setId] = plan.proposerRemaining;
      partner.wordProgress[plan.setId] = plan.partnerRemaining;
      proposer.completedWordSets += 1;
      partner.completedWordSets += 1;

      this.changeCash(
        proposer,
        plan.proposerReward,
        `与 ${partner.name} 合拼【${plan.setName}】(${plan.proposerChars.length}字分红)`,
        { kind: 'wordBonus' }
      );
      this.changeCash(
        partner,
        plan.partnerReward,
        `与 ${proposer.name} 合拼【${plan.setName}】(${plan.partnerChars.length}字分红)`,
        { kind: 'wordBonus' }
      );

      this.addLog(
        state,
        'chance',
        `🀄🤝 ${proposer.avatarEmoji} ${proposer.name} 与 ${partner.avatarEmoji} ${partner.name} 携手拼齐【${plan.setName}】！${proposer.name}出「${plan.proposerChars.join('')}」进账 +${plan.proposerReward}，${partner.name}出「${plan.partnerChars.join('')}」进账 +${plan.partnerReward}！`
      );
      this.setBroadcast(
        proposer,
        `🀄 拼字共赢 · ${plan.setName}`,
        `${proposer.name}（${plan.proposerChars.join('')} +${plan.proposerReward}）× ${partner.name}（${plan.partnerChars.join('')} +${plan.partnerReward}）合力兑奖！`,
        'good'
      );
      this.setFloatingNotice(
        state,
        `🤝 ${proposer.name} & ${partner.name} 拼齐【${plan.setName}】分红成功！`,
        'good',
        [
          { playerId: proposer.id, text: `拼齐【${plan.setName}】分红 +${plan.proposerReward}！`, tone: 'gold' },
          { playerId: partner.id, text: `拼齐【${plan.setName}】分红 +${plan.partnerReward}！`, tone: 'gold' },
        ]
      );
      return state;
    }

    const cooldownKey = `${pending.setId}:${partner.id}`;
    proposer.declinedWordCoopTargets = proposer.declinedWordCoopTargets ?? [];
    if (!proposer.declinedWordCoopTargets.includes(cooldownKey)) {
      proposer.declinedWordCoopTargets.push(cooldownKey);
    }

    this.addLog(
      state,
      'system',
      `🚫 ${partner.avatarEmoji} ${partner.name} 婉拒了 ${proposer.name} 的【${pending.setName}】拼字合作邀请，${proposer.name} 继续回合操作。`
    );
    this.setFloatingNotice(state, `${partner.name} 婉拒了 ${proposer.name} 的拼字合作`, 'neutral', [
      { playerId: proposer.id, text: `${partner.name} 婉拒了拼字合作`, tone: 'bad' },
      { playerId: partner.id, text: `已婉拒 ${proposer.name} 的拼字邀请`, tone: 'neutral' },
    ]);
    return state;
  }

  private getPlayer(state: GameState, playerId: string): PlayerState {
    const p = state.players.find((x) => x.id === playerId);
    if (!p) {
      throw new Error(`Unknown player: ${playerId}`);
    }
    return p;
  }

  /**
   * 区分当事人视角与第三方/观战者视角的棋盘飘字
   */
  private setActorFloatingNotice(
    state: GameState,
    actor: PlayerState,
    selfText: string,
    selfTone: 'good' | 'bad' | 'neutral' | 'gold',
    thirdPartyText: string = `${actor.name} · ${selfText}`,
    thirdPartyTone: 'good' | 'bad' | 'neutral' | 'gold' = 'neutral'
  ): void {
    this.setFloatingNotice(state, thirdPartyText, thirdPartyTone, [
      { playerId: actor.id, text: selfText, tone: selfTone },
    ]);
  }

  private setFloatingNotice(
    state: GameState,
    text: string,
    tone: 'good' | 'bad' | 'neutral' | 'gold',
    variants?: Array<{
      playerId: string;
      text: string;
      tone: 'good' | 'bad' | 'neutral' | 'gold';
    }>
  ): void {
    state.lastStep = {
      ...state.lastStep,
      floatingNotice: {
        id: uid('notice'),
        text,
        tone,
        ...(variants && variants.length > 0 ? { variants } : {}),
      },
    };
  }

  /**
   * 处死玩家当前骑行动物（从兽栏移除、骑行位置空、对应棋盘领地恢复无主）；若未骑行则返回 null
   */
  private killPlayerRidingAnimal(
    state: GameState,
    player: PlayerState
  ): { def: AnimalDef; prevPower: number; returnedToWild: boolean } | null {
    if (!player.ridingAnimalId) return null;
    const idx = player.animals.findIndex((a) => a.instanceId === player.ridingAnimalId);
    if (idx === -1) {
      player.ridingAnimalId = null;
      return null;
    }
    if (player.animals[idx].isBossCore) {
      this.addLog(
        state,
        'chance',
        `🛡️👑 魔王霸体护体！${player.avatarEmoji} ${player.name} 的本命兽王【${getAnimalDef(player.animals[idx].animalId).name}】免疫致死效果！`
      );
      return null;
    }
    const [removed] = player.animals.splice(idx, 1);
    const prevPower = this.getAnimalPower(removed);
    this.accrueLedger(state, player.id, 'animalLostPower', prevPower);
    player.ridingAnimalId = null;
    let returnedToWild = false;
    if (state.board[removed.tileId]?.ownerId === player.id) {
      state.board[removed.tileId].ownerId = null;
      returnedToWild = true;
    }
    this.refreshBountyState(state, false);
    return {
      def: getAnimalDef(removed.animalId),
      prevPower,
      returnedToWild,
    };
  }

  private appendSpecialMove(
    state: GameState,
    move: SpecialMoveVisual,
    createFreshStep = false
  ): void {
    if (createFreshStep || !state.lastStep) {
      state.lastStep = {
        actionSeq: this.nextSeq(),
        dicePlayerId: move.playerId,
        pathTaken: [move.fromNodeId, move.toNodeId],
        specialMoves: [move],
      };
      return;
    }
    state.lastStep = {
      ...state.lastStep,
      actionSeq: state.lastStep.actionSeq ?? this.nextSeq(),
      specialMoves: [...(state.lastStep.specialMoves ?? []), move],
    };
  }

  /** 是否处于可参与棋盘互动的正常在场状态（未破产且未正在监狱服刑） */
  private isActiveOnBoard(p: PlayerState): boolean {
    return !p.bankrupt && p.jailTurnsLeft === 0;
  }

  private getStateNode(state: GameState, nodeId: string): MapNode {
    return getMapNode(nodeId, state.mapNodes);
  }

  /** 统一进入抵债流程：固定组队且启用紧急输血时，先询问未破产且资金充足的队友是否支援 */
  private enterDebtOrEmergencyAid(state: GameState, debt: PendingDebt): GameState {
    if (this.isEmergencyAidMode(state) && !debt.emergencyAidAsked) {
      const debtor = state.players.find((p) => p.id === debt.playerId);
      const helper = debtor ? this.getTeammate(state, debtor, true) : null;
      if (
        debtor &&
        !debtor.bankrupt &&
        helper &&
        helper.jailTurnsLeft === 0 &&
        helper.id !== debt.creditorId &&
        Math.floor(helper.cash * 0.5) >= 50
      ) {
        const shortfall = Math.max(1, debt.amountOwed - debtor.cash);
        const maxAidAmount = Math.floor(helper.cash * 0.5);
        const suggestedAidAmount = Math.min(shortfall, maxAidAmount);
        state.phase = 'TEAM_EMERGENCY_AID';
        state.pendingAction = {
          type: 'TEAM_EMERGENCY_AID',
          debtorId: debtor.id,
          debtorName: debtor.name,
          debtorEmoji: debtor.avatarEmoji,
          debtorAvatarImage: debtor.avatarImage,
          helperId: helper.id,
          helperName: helper.name,
          helperEmoji: helper.avatarEmoji,
          helperCash: helper.cash,
          debtorCash: debtor.cash,
          amountOwed: debt.amountOwed,
          shortfall,
          maxAidAmount,
          suggestedAidAmount,
          reason: debt.reason,
          originalDebt: { ...debt },
        };
        this.addLog(
          state,
          'debt',
          `🆘 ${debtor.avatarEmoji} ${debtor.name} 面临 ${debt.amountOwed} 金币债务（差 ${shortfall}），正在请求队友 ${helper.avatarEmoji} ${helper.name} 紧急输血支援！`
        );
        return state;
      }
    }
    state.phase = 'DEBT_SETTLE';
    state.pendingAction = debt;
    return state;
  }

  /** 队友决定紧急输血金额（0 表示不支援并由债务人自行抵债） */
  private handleTeamEmergencyAidDecision(
    state: GameState,
    helper: PlayerState,
    amount: number
  ): GameState {
    if (
      state.phase !== 'TEAM_EMERGENCY_AID' ||
      state.pendingAction?.type !== 'TEAM_EMERGENCY_AID'
    ) {
      throw new Error('当前不在队友紧急输血决策阶段');
    }
    const pending = state.pendingAction;
    if (helper.id !== pending.helperId) {
      throw new Error('只能由受邀支援的同队队友作出决定');
    }
    const safeCap = Math.min(pending.maxAidAmount, helper.cash);
    if (!Number.isInteger(amount) || amount < 0 || amount > safeCap) {
      throw new Error(`支援金额须为 0 ~ ${safeCap} 之间的整数`);
    }

    const debtor = this.getPlayer(state, pending.debtorId);
    const originalDebt: PendingDebt = {
      ...pending.originalDebt,
      emergencyAidAsked: true,
    };
    state.pendingAction = null;

    if (amount > 0) {
      this.changeCash(helper, -amount, `🆘 紧急输血支援队友 ${debtor.name}`);
      this.changeCash(debtor, amount, `🆘 获得队友 ${helper.name} 紧急输血`);
      this.addLog(
        state,
        'debt',
        `💸 患难见真情！${helper.avatarEmoji} ${helper.name} 向队友 ${debtor.avatarEmoji} ${debtor.name} 紧急输血 +${amount} 金币！`
      );
      this.setBroadcast(
        helper,
        '🆘 队友紧急输血！',
        `你向队友 ${debtor.name} 支援了 ${amount} 金币共渡难关！`,
        'good'
      );
      if (this.isTeamBondEnabled(state) && amount >= TEAM_BOND_EMERGENCY_AID_MIN_AMOUNT && helper.teamId) {
        const tb = this.getOrInitTeamBondState(state, helper.teamId);
        if (tb.emergencyAidGainRound !== state.round) {
          tb.emergencyAidGainRound = state.round;
          this.addTeamBondEnergy(
            state,
            helper.teamId,
            TEAM_BOND_GAIN_EMERGENCY_AID,
            `紧急输血队友 ${debtor.name}`,
            helper,
            { isHighlight: true }
          );
        }
      }
    } else {
      this.addLog(
        state,
        'debt',
        `😮 ${helper.avatarEmoji} ${helper.name} 保留现金暂未支援，${debtor.avatarEmoji} ${debtor.name} 进入变卖抵债。`
      );
    }

    if (debtor.cash >= originalDebt.amountOwed) {
      const creditor = originalDebt.creditorId
        ? this.getPlayer(state, originalDebt.creditorId)
        : null;
      const isTollDebt = Boolean(
        originalDebt.ledgerKind === 'toll' && creditor && !creditor.bankrupt
      );
      this.changeCash(
        debtor,
        -originalDebt.amountOwed,
        '还清债务',
        isTollDebt ? { kind: 'tollPaidOut' } : undefined
      );
      if (creditor) {
        if (!creditor.bankrupt) {
          this.changeCash(
            creditor,
            originalDebt.amountOwed,
            `收回 ${debtor.name} 欠款`,
            isTollDebt ? { kind: 'tollReceived' } : undefined
          );
          if (originalDebt.ownerHarvestSubsidy && originalDebt.ownerHarvestSubsidy > 0) {
            this.changeCash(
              creditor,
              originalDebt.ownerHarvestSubsidy,
              `🌾 丰收祭收租银行补贴（${originalDebt.subsidyAnimalName ?? '丰收动物'}）`
            );
          }
          if (
            originalDebt.amountOwed >= BOUNTY_TOLL_THRESHOLD &&
            originalDebt.reason.includes('过路费') &&
            !this.isTeammate(state, debtor, creditor)
          ) {
            this.claimBountyIfApplicable(
              state,
              debtor,
              [creditor],
              `收取高额过路费 ${originalDebt.amountOwed} 金币`
            );
          }
        }
      } else if (originalDebt.splitCreditorIds && originalDebt.splitCreditorIds.length > 0) {
        const each = Math.floor(originalDebt.amountOwed / originalDebt.splitCreditorIds.length);
        for (const cid of originalDebt.splitCreditorIds) {
          const c = state.players.find((p) => p.id === cid && !p.bankrupt);
          if (c) this.changeCash(c, each, `收回 ${debtor.name} 欠款`);
        }
      }
      this.addLog(
        state,
        'debt',
        `✅ 凭借队友及时输血，${debtor.avatarEmoji} ${debtor.name} 顺利还清了 ${originalDebt.amountOwed} 金币债务，保住全部动物！`
      );
      return this.continueAfterDebtResolved(state);
    }

    state.phase = 'DEBT_SETTLE';
    state.pendingAction = originalDebt;
    return state;
  }

  /** 踩到队友动物格触发「友军补给站」决策：联合特训 / 借调坐骑 / 友军补给 */
  private handleTeamAllyStationDecision(
    state: GameState,
    player: PlayerState,
    choice: 'train' | 'transfer_mount' | 'supply'
  ): GameState {
    if (
      state.phase !== 'TEAM_ALLY_STATION' ||
      state.pendingAction?.type !== 'TEAM_ALLY_STATION'
    ) {
      throw new Error('当前不在友军补给站决策阶段');
    }
    const pending = state.pendingAction;
    if (player.id !== pending.playerId) {
      throw new Error('当前不是你的补给站操作回合');
    }

    const owner = this.getPlayer(state, pending.ownerId);
    const owned = owner.animals.find((a) => a.instanceId === pending.animalInstanceId);
    const def = getAnimalDef(pending.animalId);
    state.pendingAction = null;

    if (choice === 'train') {
      if (!owned) {
        throw new Error('队友该动物已不在名下');
      }
      if (player.cash < pending.trainCost) {
        throw new Error(`现金不足 ${pending.trainCost} 金币，无法联合特训`);
      }
      const prevPower = this.getAnimalPower(owned);
      this.changeCash(player, -pending.trainCost, `🏕️ 联合特训队友【${def.name}】`);
      owned.bonusAttack += pending.trainAtkBonus;
      const newPower = this.getAnimalPower(owned);
      this.addLog(
        state,
        'toll',
        `💪 ${player.avatarEmoji} ${player.name} 在友军补给站花费 ${pending.trainCost} 金币，为队友 ${owner.name} 的【${def.name}】联合特训 +${pending.trainAtkBonus} 攻（战力 ${prevPower} → ${newPower}）！`
      );
      this.setActorFloatingNotice(
        state,
        player,
        `特训队友【${def.name}】+${pending.trainAtkBonus}攻`,
        'good',
        `${player.name} 联合特训队友【${def.name}】攻+${pending.trainAtkBonus}`
      );
      this.grantTeamBondForAllyStationExtra(state, player, '补给站联合特训');
      return this.endTurn(state);
    }

    if (choice === 'transfer_mount') {
      if (
        !owned ||
        player.ridingAnimalId !== null ||
        owner.animals.length < 2 ||
        owner.ridingAnimalId === owned.instanceId
      ) {
        throw new Error('当前不满足队内借调坐骑条件');
      }
      this.grantAnimalToPlayer(state, pending.tileId, player.id);
      this.addLog(
        state,
        'toll',
        `🐎 ${player.avatarEmoji} ${player.name} 从队友 ${owner.name} 处借调【${def.name}】作为坐骑并肩作战！`
      );
      this.setActorFloatingNotice(
        state,
        player,
        `借调坐骑【${def.name}】成功！`,
        'good',
        `${player.name} 借调队友的【${def.name}】上阵`
      );
      this.grantTeamBondForAllyStationExtra(state, player, '补给站借调坐骑');
      return this.endTurn(state);
    }

    // 默认友军补给 +80 金币
    this.changeCash(player, pending.supplyCashBonus, `🎒 友军补给站（${owner.name}·${def.name}）`);
    this.addLog(
      state,
      'toll',
      `🎒 ${player.avatarEmoji} ${player.name} 路过队友 ${owner.name} 的【${def.name}】，领取友军补给 +${pending.supplyCashBonus} 金币！`
    );
    this.setActorFloatingNotice(
      state,
      player,
      `友军补给 +${pending.supplyCashBonus} 金币`,
      'good',
      `${player.name} 领取队友补给 +${pending.supplyCashBonus} 金币`
    );
    this.grantTeamBondForAllyStationExtra(state, player, '友军补给站互助');
    return this.endTurn(state);
  }

  /** 破产队友以「幽灵军师」身份支援存活队友 */
  private handleTeamGhostSupportDecision(
    state: GameState,
    ghost: PlayerState,
    choice: 'atk_boost' | 'cash_grant' | 'toll_shield'
  ): GameState {
    if (
      state.phase !== 'TEAM_GHOST_SUPPORT' ||
      state.pendingAction?.type !== 'TEAM_GHOST_SUPPORT'
    ) {
      throw new Error('当前不在幽灵军师支援阶段');
    }
    const pending = state.pendingAction;
    if (ghost.id !== pending.ghostPlayerId) {
      throw new Error('只能由当前破产幽灵军师操作');
    }
    state.pendingAction = null;

    const ally = state.players.find((p) => p.id === pending.allyPlayerId && !p.bankrupt);
    if (!ally) {
      return this.endTurn(state);
    }

    if (choice === 'atk_boost') {
      ally.ghostAttackBoost = (ally.ghostAttackBoost ?? 0) + pending.atkBoost;
      this.addLog(
        state,
        'chance',
        `👻⚡ 幽灵军师 ${ghost.avatarEmoji} ${ghost.name} 施展【战意鼓舞】，为队友 ${ally.avatarEmoji} ${ally.name} 下场决斗附加 +${pending.atkBoost} 战力！`
      );
      this.setActorFloatingNotice(
        state,
        ally,
        `👻 幽灵鼓舞：下场决斗 +${pending.atkBoost}攻`,
        'good',
        `${ghost.name} 为 ${ally.name} 附加下场决斗 +${pending.atkBoost} 战力`
      );
    } else if (choice === 'cash_grant') {
      this.changeCash(ally, pending.cashGrant, `👻 幽灵军师 ${ghost.name} 补给筹款`);
      this.addLog(
        state,
        'chance',
        `👻💰 幽灵军师 ${ghost.avatarEmoji} ${ghost.name} 暗中筹款，向队友 ${ally.avatarEmoji} ${ally.name} 输送 +${pending.cashGrant} 金币！`
      );
      this.setActorFloatingNotice(
        state,
        ally,
        `👻 幽灵筹款 +${pending.cashGrant} 金币`,
        'good',
        `${ghost.name} 向 ${ally.name} 输送 +${pending.cashGrant} 金币`
      );
    } else {
      ally.ghostTollDiscountRate = TEAM_GHOST_TOLL_DISCOUNT_RATE;
      this.addLog(
        state,
        'chance',
        `👻🛡️ 幽灵军师 ${ghost.avatarEmoji} ${ghost.name} 开启【护盾庇护】，队友 ${ally.avatarEmoji} ${ally.name} 下次踩敌方领地过路费 -${pending.tollDiscountPercent}%！`
      );
      this.setActorFloatingNotice(
        state,
        ally,
        `👻 幽灵护盾：下次路费-${pending.tollDiscountPercent}%`,
        'good',
        `${ghost.name} 为 ${ally.name} 施加下次路费 -${pending.tollDiscountPercent}% 护盾`
      );
    }
    if (ghost.teamId) {
      this.addTeamBondEnergy(
        state,
        ghost.teamId,
        TEAM_BOND_GAIN_GHOST_SUPPORT,
        '幽灵军师支援队友',
        ally
      );
    }

    return this.endTurn(state);
  }

  /** 存活队友在 WAIT_ROLL 阶段付金将已破产队友复活拉回战场（每名玩家单局限 1 次；联合金库实扣 1000 且不另发启动金） */
  private handleTeamReviveAlly(state: GameState, player: PlayerState): GameState {
    if (state.phase !== 'WAIT_ROLL') {
      throw new Error('只能在投骰前的等待阶段复活队友');
    }
    const isBoss1v2Revive =
      this.isBossHuntMode(state) &&
      state.config.bossGhostSupport !== false &&
      player.factionRole === 'alliance' &&
      state.players.filter((p) => p.factionRole === 'alliance').length === 2;
    if ((!this.isFixedTeamMode(state) || !state.config.teamReviveOrGhost) && !isBoss1v2Revive) {
      throw new Error('当前对局未开启幽灵军师与付金复活模式');
    }
    if (player.bankrupt) {
      throw new Error('已破产玩家无法执行复活');
    }
    const isSharedWallet = this.isSharedWalletMode(state);
    const reviveCost = isSharedWallet ? TEAM_SHARED_WALLET_REVIVE_COST : TEAM_REVIVE_COST;
    if (player.cash < reviveCost) {
      throw new Error(`复活队友需要 ${reviveCost} 金币（当前现金不足）`);
    }
    const mate = this.getTeammate(state, player, false);
    if (!mate || !mate.bankrupt) {
      throw new Error('当前没有可复活的破产队友');
    }
    if ((mate.revivedCount ?? 0) >= TEAM_REVIVE_MAX_PER_PLAYER) {
      throw new Error(`队友 ${mate.name} 本局已达到复活次数上限（${TEAM_REVIVE_MAX_PER_PLAYER} 次）`);
    }

    this.changeCash(
      player,
      -reviveCost,
      isSharedWallet ? `❤️ 从联合金库付金复活队友 ${mate.name}` : `❤️ 付金复活队友 ${mate.name}`
    );
    mate.bankrupt = false;
    mate.bankruptOrder = null;
    if (isSharedWallet) {
      mate.cash = (mate.teamId ? state.teamWallets?.[mate.teamId] : undefined) ?? player.cash;
    } else {
      mate.cash = TEAM_REVIVE_START_CASH;
      this.accrueLedger(state, mate.id, 'otherCashNet', TEAM_REVIVE_START_CASH);
    }
    mate.position = mate.homeCornerId || 'n_start';
    mate.jailTurnsLeft = 0;
    mate.skipTurnsLeft = 0;
    mate.pendingForkBranch = undefined;
    mate.pendingRollModifier = undefined;
    mate.usedStrategyCardThisTurn = false;
    mate.declinedWordCoopTargets = undefined;
    mate.tempSlowCurse = false;
    mate.tempAttackBoost = 0;
    mate.tempTollBoostRate = 0;
    mate.tinkerSlowByPlayerId = undefined;
    mate.tinkerTollSabotage = undefined;
    mate.astrologerStepAdjust = false;
    mate.ghostAttackBoost = 0;
    mate.ghostTollDiscountRate = 0;
    mate.revivedCount = (mate.revivedCount ?? 0) + 1;

    this.addLog(
      state,
      'system',
      isSharedWallet
        ? `❤️ 重返战场！${player.avatarEmoji} ${player.name} 从联合金库实扣 ${reviveCost} 金币将队友 ${mate.avatarEmoji} ${mate.name} 复活拉回出发点，复活后直接共用队库资金！`
        : `❤️ 重返战场！${player.avatarEmoji} ${player.name} 花费 ${reviveCost} 金币将队友 ${mate.avatarEmoji} ${mate.name} 复活拉回出发点（携带 ${TEAM_REVIVE_START_CASH} 启动资金）！`
    );
    this.setBroadcast(
      player,
      '❤️ 队友复活重返战场！',
      isSharedWallet
        ? `${player.name} 从联合金库花费 ${reviveCost} 金币复活了队友 ${mate.name}，复活后共用队库！`
        : `${player.name} 豪掷 ${reviveCost} 金币复活了队友 ${mate.name}，携带 ${TEAM_REVIVE_START_CASH} 金币重归战局！`,
      'good'
    );
    if (player.teamId) {
      this.addTeamBondEnergy(
        state,
        player.teamId,
        TEAM_BOND_GAIN_REVIVE,
        `付金复活队友 ${mate.name}`,
        player,
        { bypassRoundCap: true, isHighlight: true }
      );
    }
    return state;
  }

  /** 计算玩家在「限时回合积分赛」中的单人综合积分与分项拆解 */
  private calcPlayerLimitScore(
    state: GameState,
    player: PlayerState
  ): {
    limitScore: number;
    breakdown: { assets: number; ecoSetsBonus: number; wordBonus: number; duelBonus: number };
  } {
    if (player.bankrupt) {
      return {
        limitScore: 0,
        breakdown: { assets: 0, ecoSetsBonus: 0, wordBonus: 0, duelBonus: 0 },
      };
    }
    const animalValue = player.animals.reduce((sum, a) => sum + getAnimalDef(a.animalId).attack, 0);
    const assets = this.getSettlementCashShare(state, player) + animalValue;
    const biomeCounts = getPlayerBiomeCounts(player.animals);
    const ecoSets = Object.values(biomeCounts).filter((c) => c >= ECOSYSTEM_SYNERGY_THRESHOLD).length;
    const ecoSetsBonus = ecoSets * 400;
    const wordBonus = player.completedWordSets * 300;
    const duelBonus = (player.stats?.redDuelWins ?? 0) * 200;
    return {
      limitScore: assets + ecoSetsBonus + wordBonus + duelBonus,
      breakdown: { assets, ecoSetsBonus, wordBonus, duelBonus },
    };
  }

  /** 达到预设回合上限时触发「限时回合积分赛」终局结算 */
  private finishByRoundLimit(state: GameState): GameState {
    const maxRounds = state.config.maxRounds ?? 0;

    if (this.isBossHuntMode(state)) {
      const boss = this.getBossPlayer(state);
      const allies = state.players.filter((p) => p.factionRole === 'alliance');
      const aliveAllies = allies.filter((p) => !p.bankrupt);
      const allianceAnimals = aliveAllies.reduce((sum, p) => sum + p.animals.length, 0);
      const bossState = state.bossHuntState;
      const goal = bossState?.animalGoal ?? 16;
      const reqCracks = bossState?.requiredCracks ?? 1;
      const crackCount = bossState?.crackCount ?? 0;

      // 魔王守擂判定：勇者联盟必须在限定轮数内讨伐魔王破产，或同时达成「动物数 + 破甲」双达标；到期仍未双达标则直接判大魔王守擂获胜
      const allianceCompletedGoal =
        !boss || boss.bankrupt || (allianceAnimals >= goal && crackCount >= reqCracks);
      const winningFaction: 'boss' | 'alliance' = allianceCompletedGoal ? 'alliance' : 'boss';

      const leader =
        winningFaction === 'boss' && boss
          ? boss
          : ([...aliveAllies].sort(
              (a, b) => b.animals.length - a.animals.length || b.cash - a.cash
            )[0] ?? allies[0]);

      state.phase = 'GAME_OVER';
      state.finishedAt = Math.max(Date.now(), state.startedAt ?? 0);
      state.pendingAction = null;
      state.winnerId = leader.id;
      const allianceWinnerTeamId = winningFaction === 'alliance' ? this.getBossAllianceTeamId(state) : null;
      state.winnerTeamId = allianceWinnerTeamId;
      state.winReason = 'round_limit';
      state.rankings = this.computeRankings(
        state,
        leader.id,
        allianceWinnerTeamId,
        winningFaction
      );

      this.addLog(
        state,
        'win',
        winningFaction === 'boss'
          ? `⏱️ 第 ${maxRounds} 轮回合已尽！勇者联盟未能在限期内完成双达标（动物 ${allianceAnimals}/${goal}、破甲 ${crackCount}/${reqCracks}），👑 大魔王 ${boss?.avatarEmoji ?? ''}${boss?.name ?? ''} 成功守擂获胜！`
          : `⏱️ 第 ${maxRounds} 轮回合已尽！勇者联盟已达成双达标（动物 ${allianceAnimals}/${goal}、破甲 ${crackCount}/${reqCracks}），⚔️ 勇者联盟获胜！`
      );
      this.captureTimelineSample(state);
      return state;
    }

    if (this.isFixedTeamMode(state)) {
      const teamBuckets = new Map<
        TeamId,
        {
          teamId: TeamId;
          hasActive: boolean;
          maxBankruptOrder: number;
          totalAnimals: number;
          totalAssets: number;
          teamLimitScore: number;
          members: Array<{
            player: PlayerState;
            animalValue: number;
            totalAssets: number;
            cashShare: number;
            scoreInfo: ReturnType<GameEngine['calcPlayerLimitScore']>;
          }>;
        }
      >();

      for (const p of state.players) {
        const tid = p.teamId ?? TEAM_IDS[0];
        const animalValue = p.animals.reduce((sum, a) => sum + getAnimalDef(a.animalId).attack, 0);
        const cashShare = this.getSettlementCashShare(state, p);
        const totalAssets = cashShare + animalValue;
        const scoreInfo = this.calcPlayerLimitScore(state, p);
        let bucket = teamBuckets.get(tid);
        if (!bucket) {
          bucket = {
            teamId: tid,
            hasActive: false,
            maxBankruptOrder: 0,
            totalAnimals: 0,
            totalAssets: 0,
            teamLimitScore: 0,
            members: [],
          };
          teamBuckets.set(tid, bucket);
        }
        if (!p.bankrupt) {
          bucket.hasActive = true;
          bucket.totalAnimals += p.animals.length;
        }
        bucket.maxBankruptOrder = Math.max(bucket.maxBankruptOrder, p.bankruptOrder ?? 0);
        bucket.totalAssets += totalAssets;
        bucket.teamLimitScore += scoreInfo.limitScore;
        bucket.members.push({ player: p, animalValue, totalAssets, scoreInfo, cashShare });
      }

      // 若开启同队共享生态套装，将全队合并达标但个人未达标的共享生态加分计入队长，保持队员总和与队伍总积分一致
      if (state.config.teamSharedSynergy) {
        for (const bucket of teamBuckets.values()) {
          if (!bucket.hasActive) continue;
          const activeMembers = bucket.members.filter((m) => !m.player.bankrupt);
          const mergedCounts = getPlayerBiomeCounts(activeMembers.flatMap((m) => m.player.animals));
          const teamEcoSets = Object.values(mergedCounts).filter(
            (c) => c >= ECOSYSTEM_SYNERGY_THRESHOLD
          ).length;
          const individualEcoBonusSum = activeMembers.reduce(
            (s, m) => s + m.scoreInfo.breakdown.ecoSetsBonus,
            0
          );
          const extraSharedBonus = Math.max(0, teamEcoSets * 400 - individualEcoBonusSum);
          if (extraSharedBonus > 0 && activeMembers[0]) {
            activeMembers[0].scoreInfo.breakdown.ecoSetsBonus += extraSharedBonus;
            activeMembers[0].scoreInfo.limitScore += extraSharedBonus;
            bucket.teamLimitScore += extraSharedBonus;
          }
        }
      }

      const sortedTeams = [...teamBuckets.values()].sort((a, b) => {
        if (a.hasActive !== b.hasActive) return a.hasActive ? -1 : 1;
        if (!a.hasActive && !b.hasActive && b.maxBankruptOrder !== a.maxBankruptOrder) {
          return b.maxBankruptOrder - a.maxBankruptOrder;
        }
        if (b.teamLimitScore !== a.teamLimitScore) return b.teamLimitScore - a.teamLimitScore;
        if (b.totalAssets !== a.totalAssets) return b.totalAssets - a.totalAssets;
        return b.totalAnimals - a.totalAnimals;
      });

      const winningTeam = sortedTeams[0];
      const winningLeader =
        [...winningTeam.members]
          .filter((m) => !m.player.bankrupt)
          .sort((a, b) => b.scoreInfo.limitScore - a.scoreInfo.limitScore || b.totalAssets - a.totalAssets)[0]
          ?.player ?? winningTeam.members[0].player;

      const teamCount = sortedTeams.length;
      const rankings: RankingEntry[] = [];
      sortedTeams.forEach((team, teamIdx) => {
        const teamRank = teamIdx + 1;
        const isWinningTeam = teamIdx === 0;
        const teamScore = getTeamRankRewardScore(
          teamRank,
          teamCount,
          !(team.hasActive || isWinningTeam)
        );
        const sortedMembers = [...team.members].sort((x, y) => {
          if (x.player.bankrupt !== y.player.bankrupt) return x.player.bankrupt ? 1 : -1;
          if (y.scoreInfo.limitScore !== x.scoreInfo.limitScore) {
            return y.scoreInfo.limitScore - x.scoreInfo.limitScore;
          }
          return y.totalAssets - x.totalAssets;
        });
        for (const m of sortedMembers) {
          rankings.push({
            rank: teamRank,
            playerId: m.player.id,
            playerName: m.player.name,
            avatarEmoji: m.player.avatarEmoji,
            avatarImage: m.player.avatarImage,
            color: m.player.color,
            teamId: team.teamId,
            animalCount: m.player.animals.length,
            cash: m.cashShare,
            animalValue: m.animalValue,
            totalAssets: m.totalAssets,
            isWinner: isWinningTeam,
            bankrupt: m.player.bankrupt,
            isAI: m.player.isAI,
            scoreEarned: teamScore,
            limitScore: m.scoreInfo.limitScore,
            limitScoreBreakdown: m.scoreInfo.breakdown,
          });
        }
      });

      state.phase = 'GAME_OVER';
      state.finishedAt = Math.max(Date.now(), state.startedAt ?? 0);
      state.pendingAction = null;
      state.winnerId = winningLeader.id;
      state.winnerTeamId = winningTeam.teamId;
      state.winReason = 'round_limit';
      state.rankings = rankings;

      const meta = TEAM_META[winningTeam.teamId];
      const names = winningTeam.members.map((m) => `${m.player.avatarEmoji}${m.player.name}`).join(' & ');
      this.addLog(
        state,
        'win',
        `⏱️ 已达第 ${maxRounds} 轮回合上限！恭喜 ${meta.emoji} ${meta.name}（${names}）以全队综合积分 ${winningTeam.teamLimitScore} 分夺得限时积分赛冠军！`
      );
      this.captureTimelineSample(state);
      return state;
    }

    const entries = state.players.map((p) => {
      const animalValue = p.animals.reduce((sum, a) => sum + getAnimalDef(a.animalId).attack, 0);
      const totalAssets = p.cash + animalValue;
      const scoreInfo = this.calcPlayerLimitScore(state, p);
      return {
        player: p,
        animalValue,
        totalAssets,
        scoreInfo,
        bankruptOrder: p.bankruptOrder ?? 0,
      };
    });

    entries.sort((a, b) => {
      if (a.player.bankrupt !== b.player.bankrupt) return a.player.bankrupt ? 1 : -1;
      if (a.player.bankrupt && b.player.bankrupt) return b.bankruptOrder - a.bankruptOrder;
      if (b.scoreInfo.limitScore !== a.scoreInfo.limitScore) {
        return b.scoreInfo.limitScore - a.scoreInfo.limitScore;
      }
      if (b.totalAssets !== a.totalAssets) return b.totalAssets - a.totalAssets;
      return b.player.animals.length - a.player.animals.length;
    });

    const winner = entries[0].player;
    const playerCount = state.players.length;
    state.phase = 'GAME_OVER';
    state.finishedAt = Math.max(Date.now(), state.startedAt ?? 0);
    state.pendingAction = null;
    state.winnerId = winner.id;
    state.winnerTeamId = null;
    state.winReason = 'round_limit';
    state.rankings = entries.map((e, idx) => {
      const rank = idx + 1;
      return {
        rank,
        playerId: e.player.id,
        playerName: e.player.name,
        avatarEmoji: e.player.avatarEmoji,
        avatarImage: e.player.avatarImage,
        color: e.player.color,
        animalCount: e.player.animals.length,
        cash: e.player.cash,
        animalValue: e.animalValue,
        totalAssets: e.totalAssets,
        isWinner: idx === 0,
        bankrupt: e.player.bankrupt,
        isAI: e.player.isAI,
        scoreEarned: getRankRewardScore(rank, playerCount, e.player.bankrupt),
        limitScore: e.scoreInfo.limitScore,
        limitScoreBreakdown: e.scoreInfo.breakdown,
      };
    });

    this.addLog(
      state,
      'win',
      `⏱️ 已达第 ${maxRounds} 轮回合上限！恭喜 ${winner.avatarEmoji} ${winner.name} 以综合积分 ${entries[0].scoreInfo.limitScore} 分夺得限时积分赛冠军！`
    );
    this.captureTimelineSample(state);
    return state;
  }

  /**
   * 在换轮前及终局落盘前采集当前轮次各主体资产/进度走势采样（按 round 幂等覆写末条）。
   * assets 口径严格复用 computeRankings / getSettlementCashShare（现金份额 + 基础 attack 之和）。
   */
  private captureTimelineSample(state: GameState): void {
    const subjects: TimelineSubjectSample[] = [];
    const calcBaseAnimalValue = (p: PlayerState) =>
      p.animals.reduce((sum, a) => sum + getAnimalDef(a.animalId).attack, 0);

    if (this.isBossHuntMode(state)) {
      const boss = this.getBossPlayer(state);
      const allies = state.players.filter((p) => p.factionRole === 'alliance');
      const aliveAllies = allies.filter((p) => !p.bankrupt);
      const bankruptAllies = allies.filter((p) => p.bankrupt).length;
      if (boss) {
        subjects.push({
          kind: 'faction',
          subject: 'boss',
          assets: boss.bankrupt ? 0 : this.getSettlementCashShare(state, boss) + calcBaseAnimalValue(boss),
          animals: boss.bankrupt ? 0 : boss.animals.length,
          extra: { bankruptAllies },
        });
      }
      const allianceAssets = aliveAllies.reduce(
        (sum, p) => sum + this.getSettlementCashShare(state, p) + calcBaseAnimalValue(p),
        0
      );
      const allianceAnimals = aliveAllies.reduce((sum, p) => sum + p.animals.length, 0);
      subjects.push({
        kind: 'faction',
        subject: 'alliance',
        assets: allianceAssets,
        animals: allianceAnimals,
        extra: { crackCount: state.bossHuntState?.crackCount ?? 0 },
      });
    } else if (this.isFixedTeamMode(state)) {
      const teamOrder: TeamId[] = [];
      const teamMembers = new Map<TeamId, PlayerState[]>();
      for (const p of state.players) {
        const tid = p.teamId;
        if (!tid) continue;
        if (!teamMembers.has(tid)) {
          teamOrder.push(tid);
          teamMembers.set(tid, []);
        }
        teamMembers.get(tid)!.push(p);
      }
      for (const tid of teamOrder) {
        const members = teamMembers.get(tid) ?? [];
        const activeMembers = members.filter((m) => !m.bankrupt);
        const teamAssets = activeMembers.reduce(
          (sum, m) => sum + this.getSettlementCashShare(state, m) + calcBaseAnimalValue(m),
          0
        );
        const teamAnimals = activeMembers.reduce((sum, m) => sum + m.animals.length, 0);
        subjects.push({
          kind: 'team',
          subject: tid,
          assets: teamAssets,
          animals: teamAnimals,
          extra: { bondEnergy: state.teamBondStates?.[tid]?.energy ?? 0 },
        });
      }
    } else {
      for (const p of state.players) {
        subjects.push({
          kind: 'player',
          subject: p.name,
          assets: p.bankrupt ? 0 : this.getSettlementCashShare(state, p) + calcBaseAnimalValue(p),
          animals: p.bankrupt ? 0 : p.animals.length,
        });
      }
    }

    if (!state.timeline) state.timeline = [];
    const sample: TimelineSample = {
      round: state.round,
      ts: Date.now(),
      subjects,
    };
    const last = state.timeline[state.timeline.length - 1];
    if (last && last.round === state.round) {
      state.timeline[state.timeline.length - 1] = sample;
    } else {
      state.timeline.push(sample);
    }
  }

  /** 刷新「悬赏通缉」目标状态（支持个人混战与固定组队 2v2） */
  private refreshBountyState(state: GameState, isNewRound = false): void {
    if (!state.config.bountyHunt || state.phase === 'GAME_OVER') {
      return;
    }
    const existing = state.bounty ?? null;

    if (this.isFixedTeamMode(state)) {
      const teamCounts = new Map<TeamId, { teamId: TeamId; animals: number }>();
      for (const p of state.players) {
        if (p.bankrupt || !p.teamId) continue;
        const cur = teamCounts.get(p.teamId) ?? { teamId: p.teamId, animals: 0 };
        cur.animals += p.animals.length;
        teamCounts.set(p.teamId, cur);
      }
      const sorted = [...teamCounts.values()].sort((a, b) => b.animals - a.animals);
      if (sorted.length < 2) {
        state.bounty = existing?.cooldownUntilRound ? { ...existing, targetPlayerId: null, targetTeamId: null, reward: 0 } : null;
        return;
      }
      const top = sorted[0];
      const second = sorted[1];
      const lead = top.animals - second.animals;

      if (existing && existing.targetTeamId && existing.reward > 0) {
        const currentTargetBucket = teamCounts.get(existing.targetTeamId);
        const currentTargetLead = currentTargetBucket
          ? currentTargetBucket.animals -
            (sorted.find((t) => t.teamId !== existing.targetTeamId)?.animals ?? 0)
          : -99;
        if (!currentTargetBucket || currentTargetLead < 2) {
          state.bounty = null;
          this.addLog(
            state,
            'system',
            `🕊️ 局势拉近，对 ${existing.targetLabel} 的【悬赏通缉】自动解除！`
          );
          return;
        }
        if (isNewRound && state.round > existing.lastAccruedRound) {
          existing.lastAccruedRound = state.round;
          if (existing.reward < BOUNTY_CAP_TEAM) {
            existing.reward = Math.min(BOUNTY_CAP_TEAM, existing.reward + BOUNTY_STEP);
            this.addLog(
              state,
              'system',
              `👑 【悬赏加码】${existing.targetLabel} 依旧强势领跑，通缉赏金升至 ${existing.reward} 金币！`
            );
          }
        }
        return;
      }

      if (existing?.cooldownUntilRound && state.round < existing.cooldownUntilRound) {
        return;
      }

      if (top.animals >= BOUNTY_MIN_ANIMALS_TEAM && lead >= BOUNTY_MIN_LEAD_TEAM) {
        const meta = TEAM_META[top.teamId];
        const label = `${meta.emoji} ${meta.name}`;
        state.bounty = {
          targetPlayerId: null,
          targetTeamId: top.teamId,
          targetLabel: label,
          reward: BOUNTY_BASE_TEAM,
          startedRound: state.round,
          lastAccruedRound: state.round,
          issuedSeq: this.nextSeq(),
          targetAnimalCount: top.animals,
          leadCount: lead,
        };
        this.addLog(
          state,
          'system',
          `👑 【悬赏通缉】${label} 拥有 ${top.animals} 只动物（领先 ${lead} 只），全图悬赏 ${BOUNTY_BASE_TEAM} 金币通缉！`
        );
      }
      return;
    }

    const activePlayers = state.players
      .filter((p) => !p.bankrupt)
      .sort((a, b) => b.animals.length - a.animals.length || b.cash - a.cash);
    if (activePlayers.length < 3) {
      if (existing && existing.reward > 0) {
        state.bounty = null;
      }
      return;
    }
    const top = activePlayers[0];
    const second = activePlayers[1];
    const lead = top.animals.length - second.animals.length;

    if (existing && existing.targetPlayerId && existing.reward > 0) {
      const targetPlayer = state.players.find((p) => p.id === existing.targetPlayerId && !p.bankrupt);
      const otherMax = activePlayers
        .filter((p) => p.id !== existing.targetPlayerId)
        .reduce((mx, p) => Math.max(mx, p.animals.length), 0);
      const targetLead = targetPlayer ? targetPlayer.animals.length - otherMax : -99;
      if (!targetPlayer || targetLead < 2) {
        state.bounty = null;
        this.addLog(
          state,
          'system',
          `🕊️ 领先优势缩小，对 ${existing.targetLabel} 的【悬赏通缉】已解除！`
        );
        return;
      }
      if (isNewRound && state.round > existing.lastAccruedRound) {
        existing.lastAccruedRound = state.round;
        if (existing.reward < BOUNTY_CAP_FFA) {
          existing.reward = Math.min(BOUNTY_CAP_FFA, existing.reward + BOUNTY_STEP);
          this.addLog(
            state,
            'system',
            `👑 【悬赏加码】${existing.targetLabel} 持续领跑，通缉赏金加码至 ${existing.reward} 金币！`
          );
        }
      }
      return;
    }

    if (existing?.cooldownUntilRound && state.round < existing.cooldownUntilRound) {
      return;
    }

    if (top.animals.length >= BOUNTY_MIN_ANIMALS_FFA && lead >= BOUNTY_MIN_LEAD_FFA) {
      const label = `${top.avatarEmoji} ${top.name}`;
      state.bounty = {
        targetPlayerId: top.id,
        targetTeamId: null,
        targetLabel: label,
        reward: BOUNTY_BASE_FFA,
        startedRound: state.round,
        lastAccruedRound: state.round,
        issuedSeq: this.nextSeq(),
        targetAnimalCount: top.animals.length,
        leadCount: lead,
      };
      this.addLog(
        state,
        'system',
        `👑 【悬赏通缉】${label} 领跑全场（${top.animals.length} 只动物，领先 ${lead} 只），银行挂出 ${BOUNTY_BASE_FFA} 金币通缉令！`
      );
    }
  }

  /**
   * 若受击者正处于悬赏通缉名单，按制裁力度向击杀/狙击/收租方兑现赏金：
   * - full（决斗击败 / 断魂暗箭 / ≥800高额路费）：独吞 100% 奖池并结案进入 3 轮冷却
   * - light（禁足 / 劫富 / 放逐 / 换骑等轻狙击）：仅分走 40% 奖池，剩余保留在悬赏池（若低于 100 则直接结案冷却）
   */
  private claimBountyIfApplicable(
    state: GameState,
    victim: PlayerState,
    hunters: PlayerState[],
    triggerDesc: string,
    tier: 'full' | 'light' = 'full'
  ): number {
    const bounty = state.config.bountyHunt ? state.bounty : null;
    if (!bounty || bounty.reward <= 0) return 0;

    const isMatched = this.isFixedTeamMode(state)
      ? Boolean(bounty.targetTeamId && victim.teamId === bounty.targetTeamId)
      : bounty.targetPlayerId === victim.id;
    if (!isMatched) return 0;

    const validHunters = hunters.filter(
      (h) => !h.bankrupt && h.id !== victim.id && !this.isTeammate(state, victim, h)
    );
    if (validHunters.length === 0) return 0;

    const poolBefore = bounty.reward;
    const payout =
      tier === 'light'
        ? Math.min(poolBefore, Math.max(1, Math.round(poolBefore * BOUNTY_LIGHT_CLAIM_RATIO)))
        : poolBefore;
    const remaining = poolBefore - payout;

    if (validHunters.length === 1 || this.isSharedWalletMode(state)) {
      this.changeCash(validHunters[0], payout, `👑 兑现悬赏赏金（${triggerDesc}）`);
    } else {
      const mainShare = splitFateBondGain(payout, 'initiator');
      const allyShare = payout - mainShare;
      this.changeCash(validHunters[0], mainShare, `👑 兑现悬赏赏金（${triggerDesc}）`);
      if (allyShare > 0) {
        this.changeCash(validHunters[1], allyShare, `👑 兑现悬赏赏金（${triggerDesc}）`);
      }
    }

    const hunterNames = validHunters.map((h) => `${h.avatarEmoji}${h.name}`).join(' & ');
    const closeCase = tier === 'full' || remaining < BOUNTY_MIN_REMAINING;

    if (closeCase) {
      this.addLog(
        state,
        'system',
        `🎯 悬赏兑现！${hunterNames} 通过「${triggerDesc}」成功制裁通缉目标 ${bounty.targetLabel}，领走 ${payout} 金币赏金（结案冷却 ${BOUNTY_COOLDOWN_ROUNDS} 轮）！`
      );
      state.bounty = {
        targetPlayerId: null,
        targetTeamId: null,
        targetLabel: '',
        reward: 0,
        startedRound: state.round,
        lastAccruedRound: state.round,
        cooldownUntilRound: state.round + BOUNTY_COOLDOWN_ROUNDS,
      };
    } else {
      bounty.reward = remaining;
      this.addLog(
        state,
        'system',
        `🎯 悬赏阻击！${hunterNames} 通过「${triggerDesc}」分走通缉目标 ${bounty.targetLabel} 40% 赏金（+${payout} 金币），奖池剩余 ${remaining} 金币！`
      );
    }
    return payout;
  }

  // ==================== P1 开局职业/领主天赋/黑市拍卖/疾风斥候 ====================

  private pickRandomStrategyCardKind(
    state: GameState,
    excludeKind?: StrategyCardKind | StrategyCardKind[]
  ): StrategyCardKind {
    const allowTeamDuel = this.isFixedTeamMode(state) || Boolean(state.config.redStarTeamDuel);
    const basePool = STRATEGY_CARD_LIST.filter(
      (c) => allowTeamDuel || c.kind !== 'team_duel_challenge'
    );
    const excluded = new Set(
      Array.isArray(excludeKind) ? excludeKind : excludeKind ? [excludeKind] : []
    );
    const filteredPool =
      excluded.size > 0 ? basePool.filter((c) => !excluded.has(c.kind)) : basePool;
    const pool = filteredPool.length > 0 ? filteredPool : basePool;
    const weighted: StrategyCardKind[] = [];
    for (const item of pool) {
      const cnt = Math.max(1, item.poolCount);
      for (let i = 0; i < cnt; i++) weighted.push(item.kind);
    }
    return weighted[Math.floor(this.rng() * weighted.length)] ?? 'odd_dice';
  }

  private rollDuelDiceWithTalent(
    state: GameState,
    player: PlayerState
  ): { dice: number; rerolledFrom?: number } {
    const first = this.rollD6();
    if (player.lordTalent === 'duel_gambler' && first <= 2) {
      const second = this.rollD6();
      this.addLog(
        state,
        'battle',
        `🎲 赌神附体触发！${player.avatarEmoji} ${player.name} 拼点投出 ${first} 点，自动免费重掷 → ${second} 点！`
      );
      this.recordPassiveTrigger(
        player,
        'lord_talent',
        'duel_gambler',
        `拼点重掷 ${first}→${second}点`,
        'inline_only'
      );
      return { dice: second, rerolledFrom: first };
    }
    return { dice: first };
  }

  private grantJailBreakerReleaseBonus(state: GameState, player: PlayerState): void {
    if (player.lordTalent !== 'jail_breaker') return;
    if (state.config.strategyCards) {
      const limit = getPlayerStrategyHandLimit(player);
      const hand = [...(player.strategyCards ?? [])];
      if (hand.length < limit) {
        const card = this.pickRandomStrategyCardKind(state);
        const meta = STRATEGY_CARD_META[card];
        hand.push(card);
        player.strategyCards = hand;
        this.addLog(
          state,
          'chance',
          `🗝️ 越狱惯犯触发！${player.avatarEmoji} ${player.name} 出狱顺走 1 张策略卡【${meta.emoji} ${meta.name}】（${hand.length}/${limit}）！`,
          player.id
        );
        // 对外提示严禁泄露具体顺走的策略卡名
        this.recordPassiveTrigger(player, 'lord_talent', 'jail_breaker', '出狱顺走 1张策略卡', 'toast');
        return;
      }
    }
    this.changeCash(player, JAIL_BREAKER_FALLBACK_CASH, '🗝️ 越狱惯犯出狱赏金');
    this.addLog(
      state,
      'chance',
      `🗝️ 越狱惯犯触发！${player.avatarEmoji} ${player.name} 出狱额外领取 +${JAIL_BREAKER_FALLBACK_CASH} 金币！`,
      player.id
    );
    this.recordPassiveTrigger(
      player,
      'lord_talent',
      'jail_breaker',
      `出狱赏金 +${JAIL_BREAKER_FALLBACK_CASH}金`,
      'toast'
    );
  }

  private applyDuelWinTalentAndRoleRewards(
    state: GameState,
    winners: PlayerState[]
  ): BattlePassiveReward[] {
    const rewards: BattlePassiveReward[] = [];
    for (const p of winners) {
      if (p.lordTalent === 'hunter_instinct') {
        this.changeCash(p, HUNTER_INSTINCT_REWARD_CASH, '🏹 狩猎本能决斗胜出赏金');
        const mount = p.ridingAnimalId
          ? p.animals.find((a) => a.instanceId === p.ridingAnimalId)
          : undefined;
        if (mount) {
          mount.bonusAttack += HUNTER_INSTINCT_ATK_BONUS;
        }
        this.addLog(
          state,
          'battle',
          `🏹 狩猎本能！${p.avatarEmoji} ${p.name} 赢下决斗，额外领 +${HUNTER_INSTINCT_REWARD_CASH} 金币${
            mount ? `且骑行【${getAnimalDef(mount.animalId).name}】永久 +${HUNTER_INSTINCT_ATK_BONUS} 攻` : ''
          }！`
        );
        const text = mount
          ? `+${HUNTER_INSTINCT_REWARD_CASH}金 · 坐骑+${HUNTER_INSTINCT_ATK_BONUS}攻`
          : `+${HUNTER_INSTINCT_REWARD_CASH}金`;
        const meta = LORD_TALENT_META.hunter_instinct;
        rewards.push({
          playerId: p.id,
          playerName: p.name,
          emoji: meta.emoji,
          badgeName: meta.name,
          accentColor: meta.accentColor,
          text,
        });
        this.recordPassiveTrigger(p, 'lord_talent', 'hunter_instinct', text, 'inline_only');
      }
      if (p.teamRole === 'vanguard') {
        this.changeCash(p, VANGUARD_WIN_CASH_BONUS, '⚔️ 破阵先锋决斗掠夺赏金');
        this.addLog(
          state,
          'battle',
          `⚔️ 破阵先锋！${p.avatarEmoji} ${p.name} 胜出额外掠夺 +${VANGUARD_WIN_CASH_BONUS} 金币！`
        );
        const meta = TEAM_ROLE_META.vanguard;
        const text = `决斗胜出 +${VANGUARD_WIN_CASH_BONUS}金`;
        rewards.push({
          playerId: p.id,
          playerName: p.name,
          emoji: meta.emoji,
          badgeName: meta.name,
          accentColor: meta.accentColor,
          text,
        });
        this.recordPassiveTrigger(p, 'team_role', 'vanguard', text, 'inline_only');
      }
      if (p.teamRole === 'tamer') {
        const tamerReward = this.grantTamerAllyBonus(state, p, '决斗胜出');
        if (tamerReward) {
          rewards.push(tamerReward);
        }
      }
    }
    return rewards;
  }

  /** 铁壁卫士被动：队友踩敌方动物格实付过路费达阈值时，每大轮触发 1 次银行保险补贴 */
  private triggerGuardianAllyInsuranceIfApplicable(
    state: GameState,
    payer: PlayerState,
    owner: PlayerState,
    paidAmount: number
  ): void {
    if (
      !this.isFixedTeamMode(state) ||
      !state.config.teamRoles ||
      paidAmount < GUARDIAN_ALLY_TOLL_THRESHOLD ||
      this.isTeammate(state, payer, owner)
    ) {
      return;
    }
    const guardianMate = state.players.find(
      (p) =>
        p.id !== payer.id &&
        this.isTeammate(state, payer, p) &&
        this.isActiveOnBoard(p) &&
        p.teamRole === 'guardian'
    );
    if (!guardianMate || (guardianMate.guardianAidUsedRound ?? 0) >= state.round) {
      return;
    }
    guardianMate.guardianAidUsedRound = state.round;
    this.changeCash(
      payer,
      GUARDIAN_ALLY_INSURANCE_CASH,
      `🛡️ ${guardianMate.name}铁壁卫士过路费保险补贴`
    );
    this.addLog(
      state,
      'toll',
      `🛡️ 铁壁卫士保险生效！${guardianMate.avatarEmoji} ${guardianMate.name} 为刚付 ${paidAmount} 金过路费的队友 ${payer.avatarEmoji} ${payer.name} 触发银行补贴 +${GUARDIAN_ALLY_INSURANCE_CASH} 金币（本轮已用）！`
    );
    this.recordPassiveTrigger(
      guardianMate,
      'team_role',
      'guardian',
      `铁壁保险 补队友 +${GUARDIAN_ALLY_INSURANCE_CASH}金`,
      'toast',
      payer
    );
    if (guardianMate.teamId) {
      this.addTeamBondEnergy(
        state,
        guardianMate.teamId,
        TEAM_BOND_GAIN_ROLE_ASSIST,
        '铁壁卫士触发队友保险',
        guardianMate
      );
    }
  }

  /** 驯兽导师联动：绿星强化或决斗胜出时，顺带强化同队存活未坐牢队友的骑行坐骑（无坐骑则补金币） */
  private grantTamerAllyBonus(
    state: GameState,
    actor: PlayerState,
    sourceLabel: string
  ): BattlePassiveReward | null {
    if (!this.isFixedTeamMode(state) || !state.config.teamRoles || actor.teamRole !== 'tamer') {
      return null;
    }
    const ally = state.players.find(
      (p) => p.id !== actor.id && this.isTeammate(state, actor, p) && this.isActiveOnBoard(p)
    );
    if (!ally) return null;
    const isDuel = sourceLabel === '决斗胜出';
    const meta = TEAM_ROLE_META.tamer;
    const allyMount = ally.ridingAnimalId
      ? ally.animals.find((a) => a.instanceId === ally.ridingAnimalId)
      : undefined;
    if (allyMount) {
      allyMount.bonusAttack += TAMER_ALLY_ATK_BONUS;
      this.addLog(
        state,
        sourceLabel === '绿星强化' ? 'star' : 'battle',
        `🐾 驯兽导师联动（${sourceLabel}）！${actor.avatarEmoji} ${actor.name} 顺带为队友 ${ally.avatarEmoji} ${ally.name} 骑行的【${getAnimalDef(allyMount.animalId).name}】永久 +${TAMER_ALLY_ATK_BONUS} 攻！`
      );
      const effectText = isDuel
        ? `队友坐骑+${TAMER_ALLY_ATK_BONUS}攻`
        : `绿星联动 队友+${TAMER_ALLY_ATK_BONUS}攻`;
      this.recordPassiveTrigger(
        actor,
        'team_role',
        'tamer',
        effectText,
        isDuel ? 'inline_only' : 'toast',
        ally
      );
      return isDuel
        ? {
            playerId: actor.id,
            playerName: actor.name,
            emoji: meta.emoji,
            badgeName: meta.name,
            accentColor: meta.accentColor,
            text: `联动 ${ally.name} 坐骑+${TAMER_ALLY_ATK_BONUS}攻`,
          }
        : null;
    }
    this.changeCash(ally, TAMER_ALLY_FALLBACK_CASH, `🐾 驯兽导师（${sourceLabel}）补贴`);
    this.addLog(
      state,
      sourceLabel === '绿星强化' ? 'star' : 'battle',
      `🐾 驯兽导师联动（${sourceLabel}）！队友 ${ally.avatarEmoji} ${ally.name} 暂无坐骑，改为银行补贴 +${TAMER_ALLY_FALLBACK_CASH} 金币！`
    );
    const effectText = isDuel
      ? `补贴队友 +${TAMER_ALLY_FALLBACK_CASH}金`
      : `绿星补贴队友 +${TAMER_ALLY_FALLBACK_CASH}金`;
    this.recordPassiveTrigger(
      actor,
      'team_role',
      'tamer',
      effectText,
      isDuel ? 'inline_only' : 'toast',
      ally
    );
    return isDuel
      ? {
          playerId: actor.id,
          playerName: actor.name,
          emoji: meta.emoji,
          badgeName: meta.name,
          accentColor: meta.accentColor,
          text: `联动补贴 ${ally.name} +${TAMER_ALLY_FALLBACK_CASH}金`,
        }
      : null;
  }

  private enterPostCornerOpeningOrStart(state: GameState): GameState {
    if (this.isFixedTeamMode(state) && state.config.teamRoles) {
      const nextRolePlayerIdx = state.players.findIndex((p) => !p.teamRole);
      if (nextRolePlayerIdx !== -1) {
        const nextPlayer = state.players[nextRolePlayerIdx];
        const teamId = nextPlayer.teamId ?? TEAM_IDS[0];
        const takenRoles = state.players
          .filter((p) => p.id !== nextPlayer.id && p.teamId === teamId && p.teamRole)
          .map((p) => p.teamRole!);
        const selectablePool = TEAM_ROLE_LIST.map((r) => r.id).filter(
          (id) => !takenRoles.includes(id) && isTeamRoleSelectable(id, state.config)
        );
        const availableRoles = shuffle(selectablePool, this.rng).slice(0, TEAM_ROLE_PICK_POOL_SIZE);
        const pickedCount = state.players.filter((p) => Boolean(p.teamRole)).length;
        state.currentPlayerIndex = nextRolePlayerIdx;
        state.phase = 'TEAM_ROLE_PICK';
        state.pendingAction = {
          type: 'TEAM_ROLE_PICK',
          playerId: nextPlayer.id,
          teamId,
          takenRoles,
          availableRoles,
          pickedCount,
          totalPlayers: state.players.length,
        };
        return state;
      }
    }

    // 固定 2v2 开启队内双人职业分工时互斥关闭开局领主天赋三选一
    if (state.config.lordTalents && !(this.isFixedTeamMode(state) && state.config.teamRoles)) {
      const nextTalentPlayerIdx = state.players.findIndex((p) => !p.lordTalent);
      if (nextTalentPlayerIdx !== -1) {
        const nextPlayer = state.players[nextTalentPlayerIdx];
        const pool = shuffle(
          LORD_TALENT_LIST.map((t) => t.id),
          this.rng
        );
        const options = pool.slice(0, 3);
        const pickedCount = state.players.filter((p) => Boolean(p.lordTalent)).length;
        state.currentPlayerIndex = nextTalentPlayerIdx;
        state.phase = 'LORD_TALENT_PICK';
        state.pendingAction = {
          type: 'LORD_TALENT_PICK',
          playerId: nextPlayer.id,
          options,
          pickedCount,
          totalPlayers: state.players.length,
        };
        return state;
      }
    }

    // 全部开局选择完毕，正式开启第 1 回合！
    state.round = 1;
    state.currentPlayerIndex = 0;
    state.pendingAction = null;
    const isTeamMode = this.isFixedTeamMode(state);
    const isBossHunt = this.isBossHuntMode(state);
    const targetCount = isTeamMode
      ? (state.config.teamWinAnimalCount ?? TEAM_MODE_DEFAULT_WIN_ANIMALS)
      : isBossHunt
        ? (state.bossHuntState?.animalGoal ?? 16)
        : state.config.winAnimalCount;
    this.addLog(
      state,
      'system',
      `🏁 第 1 回合正式开始！${
        isBossHunt
          ? `勇者联盟需在 ${state.config.maxRounds ?? 20} 轮内破甲魔王 ≥ ${state.bossHuntState?.requiredCracks ?? 1} 次并集齐 ${targetCount} 只动物（或讨伐魔王破产）获胜，到期未双达标则魔王守擂胜`
          : isTeamMode
            ? `全队合计集齐 ${targetCount} 只动物获胜`
            : `集齐 ${targetCount} 只动物获胜`
      }！`
    );
    if (state.config.ecoWeather && !state.ecoWeather) {
      this.initOrSwitchEcoWeather(state, true);
    }
    return this.enterBossTurnChoiceOrFork(state, state.players[0]);
  }

  private handlePickTeamRole(
    state: GameState,
    player: PlayerState,
    roleId: TeamRoleId
  ): GameState {
    if (state.phase !== 'TEAM_ROLE_PICK' || state.pendingAction?.type !== 'TEAM_ROLE_PICK') {
      throw new Error('当前不在组队职业分工选择阶段');
    }
    const pending = state.pendingAction;
    if (player.id !== pending.playerId) {
      throw new Error('当前不是你选择队内职业');
    }
    if (!isTeamRoleSelectable(roleId, state.config)) {
      throw new Error('该职业仅在开启策略手牌模式时可选');
    }
    if (!pending.availableRoles.includes(roleId)) {
      throw new Error('该职业已被队友选走或不可用，请选择其他职业');
    }

    player.teamRole = roleId;
    const meta = TEAM_ROLE_META[roleId];
    let extraNote = '';
    if (roleId === 'scout') {
      player.scoutSkillReadyRound = 1;
    } else if (roleId === 'tinker') {
      player.tinkerSkillReadyRound = 1;
    } else if (roleId === 'astrologer') {
      player.astrologerSkillReadyRound = 1;
    } else if (roleId === 'strategist') {
      player.strategistSupplyReadyRound = STRATEGIST_FIRST_SUPPLY_ROUND;
      if (state.config.strategyCards) {
        const cardMeta = STRATEGY_CARD_META.nullify;
        player.strategyCards = [...(player.strategyCards ?? []), 'nullify'];
        extraNote = `，开局自动领到策略卡【${cardMeta.emoji} ${cardMeta.name}】`;
      }
    } else if (roleId === 'courier') {
      player.courierSkillReadyRound = 1;
      if (state.config.strategyCards) {
        const card = this.pickRandomStrategyCardKind(state);
        player.strategyCards = [...(player.strategyCards ?? []), card];
        extraNote = '，开局自动领到 1 张随机策略卡';
      }
    }

    this.addLog(
      state,
      'system',
      `${meta.emoji} ${player.avatarEmoji} ${player.name} 认领队内职业【${meta.name}】${extraNote}！`
    );
    return this.enterPostCornerOpeningOrStart(state);
  }

  private handlePickLordTalent(
    state: GameState,
    player: PlayerState,
    talentId: LordTalentId
  ): GameState {
    if (state.phase !== 'LORD_TALENT_PICK' || state.pendingAction?.type !== 'LORD_TALENT_PICK') {
      throw new Error('当前不在开局领主天赋选择阶段');
    }
    const pending = state.pendingAction;
    if (player.id !== pending.playerId) {
      throw new Error('当前不是你选择领主天赋');
    }
    if (!pending.options.includes(talentId)) {
      throw new Error('请从本轮随机提供的 3 个领主天赋中选择 1 个');
    }

    player.lordTalent = talentId;
    const meta = LORD_TALENT_META[talentId];
    this.addLog(
      state,
      'system',
      `${meta.emoji} ${player.avatarEmoji} ${player.name} 觉醒领主天赋【${meta.name}】（${meta.shortHint}）！`
    );
    return this.enterPostCornerOpeningOrStart(state);
  }

  private handleTeamScoutSkill(
    state: GameState,
    actor: PlayerState,
    targetPlayerId: string
  ): GameState {
    if (state.phase !== 'WAIT_ROLL') {
      throw new Error('只能在等待掷骰阶段发动【疾风神行】');
    }
    if (!this.isFixedTeamMode(state) || !state.config.teamRoles || actor.teamRole !== 'scout') {
      throw new Error('只有开启职业分工且身为【疾风斥候】才可发动该技能');
    }
    const readyRound = actor.scoutSkillReadyRound ?? 1;
    if (state.round < readyRound) {
      throw new Error(`【疾风神行】冷却中，还需等待至第 ${readyRound} 轮`);
    }

    const target = this.getPlayer(state, targetPlayerId);
    if (target.id !== actor.id && !this.isTeammate(state, actor, target)) {
      throw new Error('【疾风神行】只能对自己或同队队友发动');
    }
    if (target.bankrupt || target.jailTurnsLeft > 0) {
      throw new Error('目标当前已破产或正在坐牢，无法接受【疾风神行】');
    }
    if (target.scoutDiceBoost) {
      throw new Error('目标身上已挂有【疾风神行】增益，无需重复施放');
    }

    target.scoutDiceBoost = true;
    actor.scoutSkillReadyRound = state.round + TEAM_SCOUT_SKILL_COOLDOWN;
    const isSelf = target.id === actor.id;
    this.addLog(
      state,
      'chance',
      isSelf
        ? `🏃 疾风斥候 ${actor.avatarEmoji} ${actor.name} 开启主动技【疾风神行】：本次普通掷骰双骰择优 +1 步（冷却 ${TEAM_SCOUT_SKILL_COOLDOWN} 轮）！`
        : `🏃 疾风斥候 ${actor.avatarEmoji} ${actor.name} 为队友 ${target.avatarEmoji} ${target.name} 施放【疾风神行】：对方下次普通掷骰双骰择优 +1 步！`
    );
    this.setBroadcast(
      actor,
      '🏃 疾风神行已就绪！',
      isSelf
        ? '你激活了【疾风神行】，本次掷骰将投 2 颗取大再 +1 步！'
        : `你为队友 ${target.name} 赋予了【疾风神行】（下次普通掷骰双骰择优 +1 步）！`,
      'good'
    );
    this.recordPassiveTrigger(
      actor,
      'team_role',
      'scout',
      isSelf ? '疾风神行已就绪' : `赋予${target.name}疾风神行`,
      'inline_only',
      isSelf ? undefined : target
    );
    if (!isSelf && actor.teamId) {
      this.addTeamBondEnergy(
        state,
        actor.teamId,
        TEAM_BOND_GAIN_ROLE_ASSIST,
        `疾风神行协助 ${target.name}`,
        actor
      );
    }
    return state;
  }

  private handleTeamCourierSkill(
    state: GameState,
    actor: PlayerState,
    mode: 'transfer' | 'recast',
    cardIndex: number,
    targetPlayerId?: string
  ): GameState {
    if (state.phase !== 'WAIT_ROLL') {
      throw new Error('只能在等待掷骰阶段发动【锦囊调度】');
    }
    if (!this.isFixedTeamMode(state) || !state.config.teamRoles || actor.teamRole !== 'courier') {
      throw new Error('只有开启职业分工且身为【锦囊信使】才可发动该技能');
    }
    if (!state.config.strategyCards) {
      throw new Error('未开启策略手牌模式，无法发动【锦囊调度】');
    }
    const readyRound = actor.courierSkillReadyRound ?? 1;
    if (state.round < readyRound) {
      throw new Error(`【锦囊调度】冷却中，还需等待至第 ${readyRound} 轮`);
    }

    const hand = [...(actor.strategyCards ?? [])];
    if (!Number.isInteger(cardIndex) || cardIndex < 0 || cardIndex >= hand.length) {
      throw new Error('请选择有效的策略手牌进行调度');
    }

    if (mode === 'transfer') {
      const target = targetPlayerId
        ? this.getPlayer(state, targetPlayerId)
        : this.getTeammate(state, actor, true);
      if (!target || target.id === actor.id || !this.isTeammate(state, actor, target)) {
        throw new Error('【军令传策】只能转赠给同队队友');
      }
      if (target.bankrupt) {
        throw new Error('队友已破产，无法接收策略卡');
      }
      const targetHand = [...(target.strategyCards ?? [])];
      const targetLimit = getPlayerStrategyHandLimit(target);
      if (targetHand.length >= targetLimit) {
        throw new Error(`队友 ${target.name} 手牌已达上限（${targetLimit} 张），无法传牌`);
      }

      const [givenCard] = hand.splice(cardIndex, 1);
      targetHand.push(givenCard);
      target.strategyCards = targetHand;

      const drawnCard = this.pickRandomStrategyCardKind(state);
      hand.push(drawnCard);
      actor.strategyCards = hand;
      actor.courierSkillReadyRound = state.round + TEAM_COURIER_SKILL_COOLDOWN;

      this.addLog(
        state,
        'chance',
        `🎒 锦囊信使 ${actor.avatarEmoji} ${actor.name} 发动【军令传策】，将 1 张策略卡传给队友 ${target.avatarEmoji} ${target.name} 并自己补抽 1 张新卡（冷却 ${TEAM_COURIER_SKILL_COOLDOWN} 轮）！`
      );
      this.setBroadcast(
        actor,
        '🎒 锦囊调度 · 军令传策！',
        `${actor.name} 将 1 张策略卡传给了队友 ${target.name}，并自己补抽了 1 张新策略卡！`,
        'good'
      );
      this.recordPassiveTrigger(
        actor,
        'team_role',
        'courier',
        '军令传策 传1抽1',
        'toast',
        target
      );
      if (actor.teamId) {
        this.addTeamBondEnergy(
          state,
          actor.teamId,
          TEAM_BOND_GAIN_ROLE_ASSIST,
          `军令传策协助 ${target.name}`,
          actor
        );
      }
      return state;
    }

    if (mode === 'recast') {
      const [oldKind] = hand.splice(cardIndex, 1);
      const firstNew = this.pickRandomStrategyCardKind(state, oldKind);
      const secondNew = this.pickRandomStrategyCardKind(state, [oldKind, firstNew]);
      const combinedCards = [...hand, firstNew, secondNew];
      const handLimit = getPlayerStrategyHandLimit(actor);
      actor.courierSkillReadyRound = state.round + TEAM_COURIER_SKILL_COOLDOWN;

      if (combinedCards.length <= handLimit) {
        actor.strategyCards = combinedCards;
        this.addLog(
          state,
          'chance',
          `🎒 锦囊信使 ${actor.avatarEmoji} ${actor.name} 发动【运筹重铸】，弃置 1 张策略卡并重抽了 2 张新卡（手牌 ${combinedCards.length}/${handLimit}，冷却 ${TEAM_COURIER_SKILL_COOLDOWN} 轮）！`
        );
        this.setBroadcast(
          actor,
          '🎒 锦囊调度 · 运筹重铸！',
          `${actor.name} 弃置 1 张策略卡并重抽了 2 张全新策略卡！`,
          'good'
        );
        this.recordPassiveTrigger(actor, 'team_role', 'courier', '运筹重铸 1换2', 'toast');
        return state;
      }

      actor.strategyCards = [...hand];
      state.phase = 'TEAM_COURIER_RECAST_DISCARD';
      state.pendingAction = {
        type: 'TEAM_COURIER_RECAST_DISCARD',
        playerId: actor.id,
        playerName: actor.name,
        playerEmoji: actor.avatarEmoji,
        playerAvatarImage: actor.avatarImage,
        recastFromKind: oldKind,
        keptCards: [...hand],
        drawnCards: [firstNew, secondNew],
        candidateCards: combinedCards,
        handLimit,
      };
      this.addLog(
        state,
        'chance',
        `🎒 锦囊信使 ${actor.avatarEmoji} ${actor.name} 发动【运筹重铸】（1 换 2），当前备选共 ${combinedCards.length} 张策略卡（上限 ${handLimit} 张），正在自选丢弃 1 张…`
      );
      return state;
    }

    throw new Error('无效的【锦囊调度】模式');
  }

  private handleTeamCourierRecastDiscard(
    state: GameState,
    actor: PlayerState,
    discardIndex: number
  ): GameState {
    if (
      state.phase !== 'TEAM_COURIER_RECAST_DISCARD' ||
      state.pendingAction?.type !== 'TEAM_COURIER_RECAST_DISCARD'
    ) {
      throw new Error('当前不在【运筹重铸】溢出弃牌阶段');
    }
    const pending = state.pendingAction;
    if (pending.playerId !== actor.id) {
      throw new Error('只有本人可选择要丢弃的策略手牌');
    }
    if (
      !Number.isInteger(discardIndex) ||
      discardIndex < 0 ||
      discardIndex >= pending.candidateCards.length
    ) {
      throw new Error('请选择有效的策略手牌丢弃');
    }

    const nextHand = [...pending.candidateCards];
    nextHand.splice(discardIndex, 1);
    actor.strategyCards = nextHand;
    state.pendingAction = null;
    state.phase = 'WAIT_ROLL';

    this.addLog(
      state,
      'chance',
      `🎒 锦囊信使 ${actor.avatarEmoji} ${actor.name} 完成【运筹重铸】，从 ${pending.candidateCards.length} 张牌中丢弃 1 张并保留 ${nextHand.length}/${pending.handLimit} 张手牌（冷却 ${TEAM_COURIER_SKILL_COOLDOWN} 轮）！`
    );
    this.setBroadcast(
      actor,
      '🎒 锦囊调度 · 运筹重铸！',
      `${actor.name} 完成 1 换 2 策略整备，筛选保留了 ${nextHand.length} 张精锐手牌！`,
      'good'
    );
    this.recordPassiveTrigger(
      actor,
      'team_role',
      'courier',
      `运筹重铸 ${pending.candidateCards.length}选${nextHand.length}`,
      'toast'
    );
    return state;
  }

  private grantTinkerBounty(
    state: GameState,
    casterId: string,
    target: PlayerState,
    reasonLabel: string
  ): void {
    const caster = state.players.find((p) => p.id === casterId);
    if (!caster || caster.bankrupt) return;
    this.changeCash(caster, TINKER_BOUNTY_CASH, `⚙️ 机关巧匠战术赏金（${reasonLabel}）`);
    this.addLog(
      state,
      'chance',
      `⚙️ 机关巧匠 ${caster.avatarEmoji} ${caster.name} 因对 ${target.name} 的【${reasonLabel}】获得 +${TINKER_BOUNTY_CASH} 金币战术赏金！`
    );
    this.recordPassiveTrigger(
      caster,
      'team_role',
      'tinker',
      `${reasonLabel} +${TINKER_BOUNTY_CASH}金`,
      'toast',
      target
    );
  }

  private grantTinkerSabotageBountyIfAlly(
    state: GameState,
    casterId: string,
    payer: PlayerState
  ): void {
    const caster = state.players.find((p) => p.id === casterId);
    if (!caster || caster.bankrupt) return;
    if (payer.id === caster.id || !this.isTeammate(state, caster, payer)) return;
    this.changeCash(caster, TINKER_BOUNTY_CASH, '⚙️ 机关巧匠【拆台掩护】战术赏金');
    this.addLog(
      state,
      'chance',
      `⚙️ 战术赏金！队友 ${payer.avatarEmoji} ${payer.name} 受益于【拆台掩护】，机关巧匠 ${caster.avatarEmoji} ${caster.name} 获得 +${TINKER_BOUNTY_CASH} 金币！`
    );
    this.recordPassiveTrigger(
      caster,
      'team_role',
      'tinker',
      `拆台掩护赏金 +${TINKER_BOUNTY_CASH}金`,
      'toast',
      payer
    );
  }

  private handleTeamTinkerSkill(
    state: GameState,
    actor: PlayerState,
    mode: 'slow' | 'sabotage',
    targetPlayerId: string
  ): GameState {
    if (state.phase !== 'WAIT_ROLL') {
      throw new Error('只能在等待掷骰阶段发动【战术干扰】');
    }
    if (!this.isFixedTeamMode(state) || !state.config.teamRoles || actor.teamRole !== 'tinker') {
      throw new Error('只有开启职业分工且身为【机关巧匠】才可发动该技能');
    }
    const readyRound = actor.tinkerSkillReadyRound ?? 1;
    if (state.round < readyRound) {
      throw new Error(`【战术干扰】冷却中，还需等待至第 ${readyRound} 轮`);
    }

    const target = this.getPlayer(state, targetPlayerId);
    if (target.id === actor.id || this.isTeammate(state, actor, target)) {
      throw new Error('【战术干扰】只能对敌方玩家发动');
    }
    if (target.bankrupt || target.jailTurnsLeft > 0) {
      throw new Error('目标当前已破产或正在坐牢，无法施加干扰');
    }
    if (isTeamAegisActive(state, target.teamId)) {
      throw new Error(`${target.name} 正处于【绝对防线】庇护中，免疫战术干扰！`);
    }

    if (mode === 'slow') {
      if (target.tinkerSlowByPlayerId) {
        throw new Error('目标身上已挂有【迟滞绊马】，不可重复叠加');
      }
      target.tinkerSlowByPlayerId = actor.id;
      actor.tinkerSkillReadyRound = state.round + TEAM_TINKER_SKILL_COOLDOWN;
      this.addLog(
        state,
        'chance',
        `⚙️ 机关巧匠 ${actor.avatarEmoji} ${actor.name} 对 ${target.avatarEmoji} ${target.name} 施放【迟滞绊马】：对方下次普通掷骰变为投 2 颗取小（冷却 ${TEAM_TINKER_SKILL_COOLDOWN} 轮）！`
      );
      this.setBroadcast(
        actor,
        '⚙️ 战术干扰 · 迟滞绊马！',
        `${actor.name} 对 ${target.name} 布置了【迟滞绊马】（下次普通掷骰双骰取小）！`,
        'neutral'
      );
      this.recordPassiveTrigger(
        actor,
        'team_role',
        'tinker',
        `对${target.name}施放迟滞绊马`,
        'toast',
        target
      );
      return state;
    }

    if (mode === 'sabotage') {
      if (target.tinkerTollSabotage) {
        throw new Error('目标身上已挂有【拆台掩护】，不可重复叠加');
      }
      target.tinkerTollSabotage = {
        casterId: actor.id,
        rate: TINKER_TOLL_SABOTAGE_RATE,
        maxDiscount: TINKER_TOLL_SABOTAGE_MAX_DISCOUNT,
      };
      actor.tinkerSkillReadyRound = state.round + TEAM_TINKER_SKILL_COOLDOWN;
      const pct = Math.round(TINKER_TOLL_SABOTAGE_RATE * 100);
      this.addLog(
        state,
        'chance',
        `⚙️ 机关巧匠 ${actor.avatarEmoji} ${actor.name} 对 ${target.avatarEmoji} ${target.name} 施放【拆台掩护】：1 轮内其名下动物过路费降低 ${pct}%（单次上限减 ${TINKER_TOLL_SABOTAGE_MAX_DISCOUNT} 金，冷却 ${TEAM_TINKER_SKILL_COOLDOWN} 轮）！`
      );
      this.setBroadcast(
        actor,
        '⚙️ 战术干扰 · 拆台掩护！',
        `${actor.name} 对 ${target.name} 施放【拆台掩护】（1 轮内路费 -${pct}%，顶减 ${TINKER_TOLL_SABOTAGE_MAX_DISCOUNT} 金）！`,
        'neutral'
      );
      this.recordPassiveTrigger(
        actor,
        'team_role',
        'tinker',
        `对${target.name}施放拆台掩护`,
        'toast',
        target
      );
      return state;
    }

    throw new Error('无效的【战术干扰】模式');
  }

  private handleTeamAstrologerSkill(
    state: GameState,
    actor: PlayerState,
    targetPlayerId: string
  ): GameState {
    if (state.phase !== 'WAIT_ROLL') {
      throw new Error('只能在等待掷骰阶段发动【星轨微调】');
    }
    if (!this.isFixedTeamMode(state) || !state.config.teamRoles || actor.teamRole !== 'astrologer') {
      throw new Error('只有开启职业分工且身为【占星祭司】才可发动该技能');
    }
    const readyRound = actor.astrologerSkillReadyRound ?? 1;
    if (state.round < readyRound) {
      throw new Error(`【星轨微调】冷却中，还需等待至第 ${readyRound} 轮`);
    }

    const target = this.getPlayer(state, targetPlayerId);
    if (target.id !== actor.id && !this.isTeammate(state, actor, target)) {
      throw new Error('【星轨微调】只能对自己或同队队友发动');
    }
    if (target.bankrupt || target.jailTurnsLeft > 0) {
      throw new Error('目标当前已破产或正在坐牢，无法接受【星轨微调】');
    }
    if (target.astrologerStepAdjust) {
      throw new Error('目标身上已挂有【星轨微调】增益，无需重复施放');
    }

    target.astrologerStepAdjust = true;
    actor.astrologerSkillReadyRound = state.round + TEAM_ASTROLOGER_SKILL_COOLDOWN;
    const isSelf = target.id === actor.id;
    this.addLog(
      state,
      'chance',
      isSelf
        ? `🔮 占星祭司 ${actor.avatarEmoji} ${actor.name} 开启主动技【星轨微调】：本次普通掷骰后可 ±1 步三选一（冷却 ${TEAM_ASTROLOGER_SKILL_COOLDOWN} 轮）！`
        : `🔮 占星祭司 ${actor.avatarEmoji} ${actor.name} 为队友 ${target.avatarEmoji} ${target.name} 施放【星轨微调】：对方下次普通掷骰后可 ±1 步三选一！`
    );
    this.setBroadcast(
      actor,
      '🔮 星轨微调已就绪！',
      isSelf
        ? '你激活了【星轨微调】，本次普通掷骰后可自选 -1 / 原点数 / +1 步！'
        : `你为队友 ${target.name} 赋予了【星轨微调】（下次普通掷骰后可 ±1 步）！`,
      'good'
    );
    this.recordPassiveTrigger(
      actor,
      'team_role',
      'astrologer',
      isSelf ? '星轨微调已就绪' : `赋予${target.name}星轨微调`,
      'inline_only',
      isSelf ? undefined : target
    );
    if (!isSelf && actor.teamId) {
      this.addTeamBondEnergy(
        state,
        actor.teamId,
        TEAM_BOND_GAIN_ROLE_ASSIST,
        `星轨微调协助 ${target.name}`,
        actor
      );
    }
    return state;
  }

  /** 固定组队 2v2：投骰前释放满 100% 羁绊合体技（联合突袭 / 绝对防线 / 领地分红） */
  private handleUseTeamBondUltimate(
    state: GameState,
    player: PlayerState,
    kind: TeamBondUltimateKind,
    targetTeamId?: TeamId
  ): GameState {
    if (!this.isTeamBondEnabled(state)) {
      throw new Error('当前对局未开启组队「羁绊能量槽 & 合体技」');
    }
    if (state.phase !== 'WAIT_ROLL') {
      throw new Error('只能在投骰前的等待阶段释放合体技');
    }
    if (player.pendingForkBranch) {
      throw new Error('当前处于岔路口二次掷骰中，请先完成移动');
    }
    if (player.bankrupt || player.jailTurnsLeft > 0 || !player.teamId) {
      throw new Error('当前状态无法释放合体技');
    }
    const tb = this.getOrInitTeamBondState(state, player.teamId);
    if (state.round < (tb.cooldownUntilRound ?? 0)) {
      throw new Error(`合体技冷却中，还需等待至第 ${tb.cooldownUntilRound} 轮`);
    }
    if (tb.energy < TEAM_BOND_MAX_ENERGY) {
      throw new Error(`羁绊能量尚未攒满（当前 ${tb.energy}% / ${TEAM_BOND_MAX_ENERGY}%）`);
    }

    const teamName = TEAM_META[player.teamId]?.name ?? player.teamId;
    const toUltimateMember = (
      member: PlayerState,
      cashDelta?: number
    ): TeamBondUltimateMember => {
      const ridingAnimal = member.ridingAnimalId
        ? member.animals.find((a) => a.instanceId === member.ridingAnimalId)
        : undefined;
      return {
        playerId: member.id,
        name: member.name,
        avatarEmoji: member.avatarEmoji,
        avatarImage: member.avatarImage,
        color: member.color,
        ...(ridingAnimal ? { animalId: ridingAnimal.animalId } : {}),
        ...(cashDelta !== undefined ? { cashDelta } : {}),
      };
    };

    if (kind === 'assault') {
      const candidates = getTeamBondAssaultCandidates(state, player.teamId);
      const validTargets = candidates.filter((c) => c.canTarget);
      if (validTargets.length === 0) {
        const hasMyMount = state.players.some(
          (p) =>
            p.teamId === player.teamId &&
            !p.bankrupt &&
            p.jailTurnsLeft === 0 &&
            p.ridingAnimalId !== null
        );
        throw new Error(
          hasMyMount
            ? '当前没有可突袭的敌方队伍（均无在场坐骑或受绝对防线庇护）'
            : '我方当前没有在场骑行动物，无法发动【联合突袭】'
        );
      }
      const chosen = targetTeamId
        ? validTargets.find((c) => c.teamId === targetTeamId)
        : validTargets.length === 1
          ? validTargets[0]
          : undefined;
      if (!chosen) {
        throw new Error(
          targetTeamId
            ? '选中的敌方队伍当前不可突袭（可能无在场坐骑或处于绝对防线中）'
            : '请选择要突袭的敌方队伍'
        );
      }

      const weatherId = state.config.ecoWeather ? state.ecoWeather?.currentId : null;
      const myMountedMembers = state.players
        .filter(
          (p) =>
            p.teamId === player.teamId &&
            this.isActiveOnBoard(p) &&
            p.ridingAnimalId !== null
        )
        .sort((a, b) => (a.id === player.id ? -1 : b.id === player.id ? 1 : 0));
      const enemyMountedMembers = state.players
        .filter(
          (p) =>
            p.teamId === chosen.teamId &&
            this.isActiveOnBoard(p) &&
            p.ridingAnimalId !== null
        )
        .sort((a, b) => {
          const aRiding = a.animals.find((x) => x.instanceId === a.ridingAnimalId);
          const bRiding = b.animals.find((x) => x.instanceId === b.ridingAnimalId);
          const aPow = aRiding
            ? this.getEffectiveAnimalPower(aRiding, a, weatherId, 'defender', state.config)
            : 0;
          const bPow = bRiding
            ? this.getEffectiveAnimalPower(bRiding, b, weatherId, 'defender', state.config)
            : 0;
          return bPow - aPow;
        });
      const assaultUltimateSummary: TeamBondUltimateSummary = {
        kind: 'assault',
        teamId: player.teamId,
        members: myMountedMembers.map((m) => toUltimateMember(m)),
        targetTeamId: chosen.teamId,
        targetMembers: enemyMountedMembers.map((m) => toUltimateMember(m)),
        assaultFormat: chosen.format,
        assaultBonus: chosen.bonus,
      };

      tb.energy = 0;
      tb.cooldownUntilRound = state.round + TEAM_BOND_COOLDOWN_ROUNDS;

      const enemyTeamName = TEAM_META[chosen.teamId]?.name ?? chosen.teamId;
      this.addLog(
        state,
        'battle',
        `🔥⚡ [${teamName}] ${player.avatarEmoji} ${player.name} 消耗 100% 羁绊能量发动合体技【联合突袭】！锁定 [${enemyTeamName}] 发起 ${chosen.format} 决斗（全队 +${chosen.bonus} 战力，败/平返 35% 能量）！`
      );
      this.recordPassiveTrigger(
        player,
        'team_bond',
        'assault',
        `联合突袭 [${enemyTeamName}] +${chosen.bonus}战力`,
        'toast'
      );
      const nextState = this.startFixedTeamRedDuel(
        state,
        player,
        chosen.teamId,
        true,
        undefined,
        chosen.bonus
      );
      // 开启红星拼点时先展示合体技全屏突袭秀；关闭拼点直结时则挂载到同一条播报中，前端先播大招再无缝切入 3D 决斗结果舞台
      if (this.turnBroadcast) {
        this.turnBroadcast.teamBondUltimateSummary = assaultUltimateSummary;
      } else {
        this.setBroadcast(
          player,
          '🔥 合体技 · 联合突袭！',
          `[${teamName}] 锁定 [${enemyTeamName}] 发动 ${chosen.format} 联合突袭（全队 +${chosen.bonus} 战力）！`,
          'battle',
          { teamBondUltimateSummary: assaultUltimateSummary }
        );
      }
      return nextState;
    }

    if (kind === 'aegis') {
      if (tb.aegisActive) {
        throw new Error('我方已开启【绝对防线】，无需重复释放');
      }
      tb.energy = 0;
      tb.cooldownUntilRound = state.round + TEAM_BOND_COOLDOWN_ROUNDS;
      tb.aegisActive = true;
      tb.aegisOwnerPlayerId = player.id;
      tb.aegisBlockedCount = 0;

      const aliveTeamMembers = state.players
        .filter((p) => !p.bankrupt && p.teamId === player.teamId)
        .sort((a, b) => (a.id === player.id ? -1 : b.id === player.id ? 1 : 0));
      const aegisUltimateSummary: TeamBondUltimateSummary = {
        kind: 'aegis',
        teamId: player.teamId,
        members: aliveTeamMembers.map((m) => toUltimateMember(m)),
        aegisDurationLabel: '至下回合开始前',
      };

      this.addLog(
        state,
        'system',
        `🛡️⚡ [${teamName}] ${player.avatarEmoji} ${player.name} 发动合体技【绝对防线】！持续至其下回合开始前，全队免疫敌方过路费与单点策略/狙击/干扰/突袭（全程空防返 30% 能量）！`
      );
      this.setBroadcast(
        player,
        '🛡️ 合体技 · 绝对防线展开！',
        `[${teamName}] 全队获得 1 轮绝对防线庇护：免疫敌方过路费、单点策略卡、奇遇狙击、战术干扰与联合突袭！`,
        'good',
        { teamBondUltimateSummary: aegisUltimateSummary }
      );
      this.recordPassiveTrigger(player, 'team_bond', 'aegis', '展开 1 轮绝对防线', 'toast');
      return state;
    }

    if (kind === 'dividend') {
      const dividend = calcTeamBondDividend(player.teamId, state.players);
      tb.energy = 0;
      tb.cooldownUntilRound = state.round + TEAM_BOND_COOLDOWN_ROUNDS;

      const ally = this.getTeammate(state, player, true);
      const isSharedWallet = this.isSharedWalletMode(state);
      let cashDetail = '';
      const dividendMembers: TeamBondUltimateMember[] = [];
      if (isSharedWallet) {
        this.changeCash(player, dividend.totalAmount, '💎 合体技【领地分红】（注入联合金库）');
        cashDetail = `全额 +${dividend.totalAmount} 金币注入联合金库`;
        dividendMembers.push(toUltimateMember(player));
        if (ally) dividendMembers.push(toUltimateMember(ally));
      } else if (ally) {
        const myShare = splitFateBondGain(dividend.totalAmount, 'initiator');
        const allyShare = splitFateBondGain(dividend.totalAmount, 'partner');
        this.changeCash(player, myShare, '💎 合体技【领地分红】');
        if (allyShare > 0) {
          this.changeCash(ally, allyShare, `💎 合体技【领地分红】（${player.name} 触发）`);
        }
        cashDetail = `${player.name} +${myShare} / ${ally.name} +${allyShare} 金币`;
        dividendMembers.push(toUltimateMember(player, myShare));
        dividendMembers.push(toUltimateMember(ally, allyShare));
      } else {
        this.changeCash(player, dividend.totalAmount, '💎 合体技【领地分红】（独狼70%折算）');
        cashDetail = `${player.name} 独享 +${dividend.totalAmount} 金币（独狼 70% 折算）`;
        dividendMembers.push(toUltimateMember(player, dividend.totalAmount));
      }

      const dividendUltimateSummary: TeamBondUltimateSummary = {
        kind: 'dividend',
        teamId: player.teamId,
        members: dividendMembers,
        dividendTotal: dividend.totalAmount,
        dividendAnimalCount: dividend.animalCount,
        dividendEcoSetCount: dividend.ecoSetCount,
        dividendIsSharedWallet: isSharedWallet,
        dividendIsSoloAdjusted: dividend.isSoloAdjusted,
        dividendCapped: dividend.rawAmount > TEAM_BOND_DIVIDEND_CAP,
      };

      const capHint =
        dividend.rawAmount > TEAM_BOND_DIVIDEND_CAP ? `（触发 ${TEAM_BOND_DIVIDEND_CAP} 封顶）` : '';
      this.addLog(
        state,
        'buy',
        `💎⚡ [${teamName}] ${player.avatarEmoji} ${player.name} 发动合体技【领地分红】！凭全队 ${dividend.animalCount} 只动物 + ${dividend.ecoSetCount} 套生态${capHint}，结算 +${dividend.totalAmount} 金币（${cashDetail}）！`
      );
      this.setBroadcast(
        player,
        '💎 合体技 · 领地分红！',
        `[${teamName}] 凭借 ${dividend.animalCount} 只动物与 ${dividend.ecoSetCount} 套生态结算 +${dividend.totalAmount} 金币（${cashDetail}）！`,
        'good',
        { teamBondUltimateSummary: dividendUltimateSummary }
      );
      this.recordPassiveTrigger(
        player,
        'team_bond',
        'dividend',
        `领地分红 +${dividend.totalAmount}金`,
        'toast'
      );
      return state;
    }

    throw new Error('未知合体技类型');
  }

  private maybeStartAnimalAuction(
    state: GameState,
    initiator: PlayerState,
    tileId: string,
    animalId: string
  ): GameState {
    const animal = getAnimalDef(animalId);
    const startPrice = calcAuctionStartPrice(animal.attack);
    const initiatorIdx = state.players.findIndex((p) => p.id === initiator.id);
    const orderedCandidates: PlayerState[] = [];
    for (let offset = 1; offset < state.players.length; offset++) {
      const cand = state.players[(initiatorIdx + offset) % state.players.length];
      if (!cand.bankrupt && cand.jailTurnsLeft === 0 && cand.id !== initiator.id) {
        orderedCandidates.push(cand);
      }
    }

    const eligiblePlayerIds = orderedCandidates.map((p) => p.id);
    const passedPlayerIds = orderedCandidates
      .filter((p) => p.cash < startPrice)
      .map((p) => p.id);
    const firstBidder = orderedCandidates.find((p) => p.cash >= startPrice);

    if (!firstBidder) {
      this.addLog(
        state,
        'buy',
        `🔨 ${initiator.avatarEmoji} ${initiator.name} 放弃购买【${animal.name}】，黑市无人买得起起拍价（${startPrice} 金币），遗憾流拍！`
      );
      this.setActorFloatingNotice(
        state,
        initiator,
        `放弃【${animal.name}】·无人竞拍流拍`,
        'neutral',
        `${animal.name} 拍卖流拍`
      );
      return this.endTurn(state);
    }

    state.phase = 'ANIMAL_AUCTION';
    state.pendingAction = {
      type: 'ANIMAL_AUCTION',
      tileId,
      animalId,
      initiatorId: initiator.id,
      initiatorName: initiator.name,
      basePrice: animal.attack,
      startPrice,
      minIncrement: AUCTION_MIN_INCREMENT,
      currentBid: 0,
      highestBidderId: null,
      eligiblePlayerIds,
      passedPlayerIds,
      currentBidderId: firstBidder.id,
      bidHistory: [],
    };
    this.addLog(
      state,
      'buy',
      `🔨 黑市拍卖开锤！${initiator.avatarEmoji} ${initiator.name} 放弃【${animal.name}】（原价 ${animal.attack}），起拍价 ${startPrice} 金币！首先由 ${firstBidder.avatarEmoji} ${firstBidder.name} 报价！`
    );
    return state;
  }

  private handleAuctionAction(
    state: GameState,
    actor: PlayerState,
    action: 'bid' | 'pass',
    amount?: number
  ): GameState {
    if (state.phase !== 'ANIMAL_AUCTION' || state.pendingAction?.type !== 'ANIMAL_AUCTION') {
      throw new Error('当前不在黑市动物拍卖阶段');
    }
    const pending = state.pendingAction;
    if (actor.id !== pending.currentBidderId) {
      throw new Error('当前未轮到你出价');
    }

    const animal = getAnimalDef(pending.animalId);
    const passedSet = new Set(pending.passedPlayerIds);

    if (action === 'bid') {
      const minBid =
        pending.currentBid > 0
          ? pending.currentBid + pending.minIncrement
          : pending.startPrice;
      const finalBid = amount !== undefined ? Math.round(amount) : minBid;
      if (!Number.isFinite(finalBid) || finalBid < minBid) {
        throw new Error(`出价不能低于当前最低合法出价 ${minBid} 金币`);
      }
      if (finalBid > actor.cash) {
        throw new Error('现金不足，无法按该价格竞拍');
      }
      pending.currentBid = finalBid;
      pending.highestBidderId = actor.id;
      pending.highestBidderName = actor.name;
      pending.highestBidderEmoji = actor.avatarEmoji;
      pending.highestBidderAvatarImage = actor.avatarImage;
      pending.bidHistory.push({
        playerId: actor.id,
        playerName: actor.name,
        amount: finalBid,
      });
      this.addLog(
        state,
        'buy',
        `🔨 ${actor.avatarEmoji} ${actor.name} 出价 ${finalBid} 金币竞拍【${animal.name}】！`
      );
    } else {
      passedSet.add(actor.id);
      this.addLog(
        state,
        'buy',
        `🙋 ${actor.avatarEmoji} ${actor.name} 放弃竞拍【${animal.name}】。`
      );
    }

    const nextMinBid =
      pending.currentBid > 0 ? pending.currentBid + pending.minIncrement : pending.startPrice;
    const curIdx = pending.eligiblePlayerIds.indexOf(actor.id);
    const total = pending.eligiblePlayerIds.length;
    let nextBidder: PlayerState | null = null;

    for (let step = 1; step <= total; step++) {
      const candId = pending.eligiblePlayerIds[(curIdx + step) % total];
      if (passedSet.has(candId)) continue;
      if (candId === pending.highestBidderId) continue;
      const cand = this.getPlayer(state, candId);
      if (cand.bankrupt || cand.jailTurnsLeft > 0 || cand.cash < nextMinBid) {
        passedSet.add(candId);
        continue;
      }
      nextBidder = cand;
      break;
    }

    pending.passedPlayerIds = Array.from(passedSet);

    if (nextBidder) {
      pending.currentBidderId = nextBidder.id;
      return state;
    }

    // 所有其他潜在竞拍者均已弃权或无力继续加价，结算成交或流拍
    state.pendingAction = null;
    if (pending.highestBidderId && pending.currentBid > 0) {
      const winner = this.getPlayer(state, pending.highestBidderId);
      const finalPrice = pending.currentBid;
      this.changeCash(winner, -finalPrice, `🔨 黑市拍卖竞得【${animal.name}】`, {
        kind: 'animalSpend',
      });
      this.grantAnimalToPlayer(state, pending.tileId, winner.id);
      this.grantTeamBondForAnimalAcquire(state, winner, animal.id, '拍得');
      const saved = animal.attack - finalPrice;
      const savedText = saved > 0 ? `（比原价省 ${saved} 金币）` : '';
      this.addLog(
        state,
        'buy',
        `🔨 落锤成交！${winner.avatarEmoji} ${winner.name} 以 ${finalPrice} 金币拍得【${animal.name}】${savedText}！`
      );
      this.setBroadcast(
        winner,
        '🔨 黑市拍卖成交！',
        `${winner.name} 以 ${finalPrice} 金币力压全场竞得【${animal.name}】${savedText}！`,
        'good',
        { animalId: animal.id }
      );
      if (this.checkWinAndFinish(state)) {
        return state;
      }
      return this.endTurn(state);
    }

    this.addLog(
      state,
      'buy',
      `🔨 无人出价竞拍【${animal.name}】，本轮黑市流拍！`
    );
    this.setActorFloatingNotice(
      state,
      actor,
      `【${animal.name}】无人出价流拍`,
      'neutral',
      `${animal.name} 黑市流拍`
    );
    return this.endTurn(state);
  }

  private addLog(
    state: GameState,
    type: GameLogEntry['type'],
    message: string,
    actorId?: string
  ): void {
    // 指定当事人时：战报对全场显示第三人称“他”，当事人本人视角保留第二人称“你”
    const publicMessage = actorId ? this.toThirdPerson(message) : message;
    const hasSelfVariant = Boolean(actorId) && publicMessage !== message;
    state.logs.unshift({
      id: uid('log'),
      round: state.round,
      timestamp: Date.now(),
      type,
      message: publicMessage,
      ...(hasSelfVariant ? { actorId, selfMessage: message } : {}),
    });
    if (state.logs.length > 120) {
      state.logs.length = 120;
    }
  }
}
