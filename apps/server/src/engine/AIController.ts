import {
  BANKRUPT_BUYBACK_MAX_PER_TURN,
  ECOSYSTEM_SYNERGY_THRESHOLD,
  MAP_NODE_MAP,
  START_CORNERS,
  TEAM_DUEL_MIN_ACTIVE_RIDING,
  TEAM_BOND_MAX_ENERGY,
  TEAM_REVIVE_COST,
  TEAM_REVIVE_MAX_PER_PLAYER,
  TEAM_SHARED_WALLET_REVIVE_COST,
  calcBankruptBuybackAnimalCap,
  calcTeamBondDividend,
  calcWeatherDuelPowerBonus,
  calcWeatherMoveDelta,
  evaluateDebtSellOptions,
  evaluateTeamDuelSide,
  getAnimalDef,
  getAvailableWordCoopOptions,
  getOwnerEffectiveBiomeCounts,
  getOwnerPassiveDuelAttackBonus,
  getPendingActorId,
  getPlayerSellRefundRate,
  getPlayerStrategyHandLimit,
  getTeamBondAssaultCandidates,
  hasWeatherWindImmunity,
  isTeamAegisActive,
  type GameActionPayload,
  type GameState,
  type LordTalentId,
  type MapNode,
  type PlayerState,
  type StrategyCardKind,
  type TeamRoleId,
} from '@animal-monopoly/shared';

export class AIController {
  /** 判断两名玩家是否为同阵营队友（含固定组队 2v2 与魔王围猎勇者联盟） */
  private isAlly(state: GameState, a: PlayerState, b: PlayerState): boolean {
    if (a.id === b.id) return false;
    if (state.config.teamMode === 'fixed_2v2') {
      return Boolean(a.teamId && b.teamId && a.teamId === b.teamId);
    }
    if (state.config.teamMode === 'boss_hunt') {
      return a.factionRole === 'alliance' && b.factionRole === 'alliance';
    }
    return false;
  }

  /**
   * 为当前处于操作状态的 AI 玩家决定下一步合法指令
   */
  public decideAction(state: GameState): GameActionPayload | null {
    if (state.phase === 'GAME_OVER') return null;

    const actorId = getPendingActorId(state);
    const currentPlayer = state.players.find((p) => p.id === actorId);
    const allowBankruptGhost = state.phase === 'TEAM_GHOST_SUPPORT';
    if (
      !currentPlayer ||
      (!currentPlayer.isAI && !currentPlayer.autoManaged) ||
      (currentPlayer.bankrupt && !allowBankruptGhost)
    ) {
      return null;
    }

    switch (state.phase) {
      case 'START_CORNER_ROLL':
        return { type: 'ROLL_START_CORNER' };

      case 'START_CORNER_PICK': {
        // 挑目前人最少的角出发，保持棋盘分布均衡
        const counts = new Map<string, number>(START_CORNERS.map((c) => [c.nodeId, 0]));
        for (let i = 0; i < state.currentPlayerIndex; i++) {
          const p = state.players[i];
          counts.set(p.homeCornerId, (counts.get(p.homeCornerId) ?? 0) + 1);
        }
        const bestCorner = [...START_CORNERS].sort(
          (a, b) => (counts.get(a.nodeId) ?? 0) - (counts.get(b.nodeId) ?? 0)
        )[0];
        return { type: 'PICK_START_CORNER', cornerNodeId: bestCorner.nodeId };
      }

      case 'TEAM_ROLE_PICK': {
        const pending = state.pendingAction;
        if (pending?.type !== 'TEAM_ROLE_PICK' || pending.availableRoles.length === 0) return null;
        const personality = currentPlayer.aiPersonality ?? 'steady';
        const prefs: TeamRoleId[] =
          personality === 'hunter'
            ? ['vanguard', 'tamer', 'tinker', 'scout', 'astrologer', 'courier', 'guardian', 'tycoon', 'strategist']
            : personality === 'hoarder'
              ? ['tycoon', 'guardian', 'astrologer', 'scout', 'tamer', 'tinker', 'strategist', 'courier', 'vanguard']
              : ['guardian', 'strategist', 'tinker', 'astrologer', 'courier', 'tamer', 'tycoon', 'scout', 'vanguard'];
        const chosen = prefs.find((r) => pending.availableRoles.includes(r)) ?? pending.availableRoles[0];
        return { type: 'PICK_TEAM_ROLE', roleId: chosen };
      }

      case 'LORD_TALENT_PICK': {
        const pending = state.pendingAction;
        if (pending?.type !== 'LORD_TALENT_PICK' || pending.options.length === 0) return null;
        const personality = currentPlayer.aiPersonality ?? 'steady';
        const scoreTalent = (t: LordTalentId): number => {
          switch (t) {
            case 'eco_tycoon':
              return personality === 'hoarder' ? 95 : 80;
            case 'hunter_instinct':
              return personality === 'hunter' ? 95 : 70;
            case 'duel_gambler':
              return state.config.redStarDuelDice ? (personality === 'hunter' ? 90 : 78) : 65;
            case 'estate_broker':
              return personality === 'steady' ? 88 : 74;
            case 'fortune_traveler':
              return 72;
            case 'jail_breaker':
              return (state.config.jailTurns ?? 3) >= 3 ? 76 : 60;
          }
        };
        const best = [...pending.options].sort((a, b) => scoreTalent(b) - scoreTalent(a))[0];
        return { type: 'PICK_LORD_TALENT', talentId: best };
      }

      case 'BOSS_TURN_CHOICE': {
        const pending = state.pendingAction;
        if (pending?.type !== 'BOSS_TURN_CHOICE') return null;
        if (!pending.canShadowDraw) {
          return { type: 'BOSS_TURN_CHOICE_DECISION', choice: 'double_dice' };
        }
        // 统计前方 1~6 步内敌方高价领地/入狱/死崖数量，雷区多或手牌充足(>=2)时优先魔步狂飙
        const nodeMap = new Map<string, MapNode>(
          (state.mapNodes ?? Object.values(MAP_NODE_MAP)).map((n) => [n.id, n])
        );
        let curId = currentPlayer.position;
        let dangerSteps = 0;
        for (let s = 1; s <= 6; s++) {
          const node = nodeMap.get(curId);
          const nxt = node?.next[0];
          if (!nxt) break;
          curId = nxt;
          const target = nodeMap.get(curId);
          if (!target) continue;
          if (target.type === 'goto_jail' || target.type === 'kill_mount') {
            dangerSteps += 1;
          } else if (target.type === 'animal') {
            const tile = state.board[target.id];
            const owner = tile?.ownerId ? state.players.find((p) => p.id === tile.ownerId) : null;
            if (owner && owner.id !== currentPlayer.id && tile?.animalId) {
              const def = getAnimalDef(tile.animalId);
              if (def.defense >= 450) dangerSteps += 1;
            }
          }
        }
        const needCards = pending.handCount < 2 && dangerSteps < 2;
        return {
          type: 'BOSS_TURN_CHOICE_DECISION',
          choice: needCards ? 'shadow_draw' : 'double_dice',
        };
      }

      case 'WAIT_ROLL': {
        const isFixedTeamRevive =
          state.config.teamMode === 'fixed_2v2' && Boolean(state.config.teamReviveOrGhost);
        const isBoss1v2Revive =
          state.config.teamMode === 'boss_hunt' &&
          state.config.bossGhostSupport !== false &&
          currentPlayer.factionRole === 'alliance' &&
          state.players.filter((p) => p.factionRole === 'alliance').length === 2;
        if (
          (isFixedTeamRevive || isBoss1v2Revive) &&
          currentPlayer.cash >=
            (state.config.teamEconomyMode === 'shared_wallet'
              ? TEAM_SHARED_WALLET_REVIVE_COST
              : TEAM_REVIVE_COST) +
              500
        ) {
          const revivableMate = state.players.find(
            (p) =>
              this.isAlly(state, currentPlayer, p) &&
              p.bankrupt &&
              (p.revivedCount ?? 0) < TEAM_REVIVE_MAX_PER_PLAYER
          );
          if (revivableMate) {
            return { type: 'TEAM_REVIVE_ALLY' };
          }
        }
        if (
          state.config.teamMode === 'fixed_2v2' &&
          state.config.teamRoles &&
          currentPlayer.teamRole === 'scout' &&
          state.round >= (currentPlayer.scoutSkillReadyRound ?? 1)
        ) {
          const teamTargets = state.players.filter(
            (p) =>
              !p.bankrupt &&
              p.jailTurnsLeft === 0 &&
              !p.scoutDiceBoost &&
              (p.id === currentPlayer.id || (currentPlayer.teamId && p.teamId === currentPlayer.teamId))
          );
          if (teamTargets.length > 0) {
            const bestTarget = [...teamTargets].sort((a, b) => {
              if (a.id === currentPlayer.id && b.id !== currentPlayer.id) return -1;
              if (b.id === currentPlayer.id && a.id !== currentPlayer.id) return 1;
              return b.cash - a.cash;
            })[0];
            return { type: 'TEAM_SCOUT_SKILL', targetPlayerId: bestTarget.id };
          }
        }
        if (
          state.config.teamMode === 'fixed_2v2' &&
          state.config.teamRoles &&
          state.config.strategyCards &&
          currentPlayer.teamRole === 'courier' &&
          state.round >= (currentPlayer.courierSkillReadyRound ?? 1) &&
          (currentPlayer.strategyCards?.length ?? 0) > 0
        ) {
          const hand = currentPlayer.strategyCards ?? [];
          const ally = state.players.find(
            (p) =>
              p.id !== currentPlayer.id &&
              Boolean(currentPlayer.teamId && p.teamId === currentPlayer.teamId) &&
              !p.bankrupt &&
              (p.strategyCards?.length ?? 0) < getPlayerStrategyHandLimit(p)
          );
          if (ally) {
            let pickIdx = -1;
            if (ally.teamRole === 'vanguard') {
              pickIdx = hand.findIndex((c) => c === 'power_rage' || c === 'duel_challenge');
            }
            if (pickIdx === -1) {
              const dupIdx = hand.findIndex((c, i) => hand.indexOf(c) !== i);
              if (dupIdx !== -1) pickIdx = dupIdx;
            }
            if (pickIdx === -1) {
              pickIdx = hand.findIndex((c) => c !== 'nullify');
            }
            if (pickIdx === -1) pickIdx = 0;
            return {
              type: 'TEAM_COURIER_SKILL',
              mode: 'transfer',
              cardIndex: pickIdx,
              targetPlayerId: ally.id,
            };
          }
          // 队友已满牌或不可传牌时：找手牌里价值最低的牌发动 1 换 2 运筹重铸（补牌或 4 选 3 提纯）
          const worstIdx = this.pickWorstStrategyCardIndex(hand);
          const worstKind = hand[worstIdx];
          if (worstKind && (hand.length < getPlayerStrategyHandLimit(currentPlayer) || this.scoreStrategyCard(worstKind) < 85)) {
            return {
              type: 'TEAM_COURIER_SKILL',
              mode: 'recast',
              cardIndex: worstIdx,
            };
          }
        }
        if (
          state.config.teamMode === 'fixed_2v2' &&
          state.config.teamRoles &&
          currentPlayer.teamRole === 'tinker' &&
          state.round >= (currentPlayer.tinkerSkillReadyRound ?? 1)
        ) {
          const enemies = state.players.filter(
            (p) =>
              !p.bankrupt &&
              p.jailTurnsLeft === 0 &&
              p.id !== currentPlayer.id &&
              (!currentPlayer.teamId || p.teamId !== currentPlayer.teamId) &&
              !isTeamAegisActive(state, p.teamId)
          );
          if (enemies.length > 0) {
            const sabotageTargets = enemies
              .filter((e) => !e.tinkerTollSabotage && e.animals.length > 0)
              .sort((a, b) => b.animals.length - a.animals.length);
            if (sabotageTargets.length > 0) {
              return {
                type: 'TEAM_TINKER_SKILL',
                mode: 'sabotage',
                targetPlayerId: sabotageTargets[0].id,
              };
            }
            const slowTargets = enemies
              .filter((e) => !e.tinkerSlowByPlayerId)
              .sort((a, b) => b.animals.length - a.animals.length || b.cash - a.cash);
            if (slowTargets.length > 0) {
              return {
                type: 'TEAM_TINKER_SKILL',
                mode: 'slow',
                targetPlayerId: slowTargets[0].id,
              };
            }
          }
        }
        if (
          state.config.teamMode === 'fixed_2v2' &&
          state.config.teamRoles &&
          currentPlayer.teamRole === 'astrologer' &&
          state.round >= (currentPlayer.astrologerSkillReadyRound ?? 1)
        ) {
          const targets = state.players.filter(
            (p) =>
              !p.bankrupt &&
              p.jailTurnsLeft === 0 &&
              !p.astrologerStepAdjust &&
              (p.id === currentPlayer.id || (currentPlayer.teamId && p.teamId === currentPlayer.teamId))
          );
          if (targets.length > 0) {
            const bestTarget = [...targets].sort((a, b) => {
              if (a.id === currentPlayer.id && b.id !== currentPlayer.id) return -1;
              if (b.id === currentPlayer.id && a.id !== currentPlayer.id) return 1;
              return b.cash - a.cash;
            })[0];
            return { type: 'TEAM_ASTROLOGER_SKILL', targetPlayerId: bestTarget.id };
          }
        }
        const bondAction = this.maybeUseTeamBondUltimate(state, currentPlayer);
        if (bondAction) return bondAction;
        const coopAction = this.maybeProposeWordCoop(state, currentPlayer);
        if (coopAction) return coopAction;
        const stratAction = this.maybeUseStrategyCard(state, currentPlayer);
        if (stratAction) return stratAction;
        return { type: 'ROLL_DICE' };
      }

      case 'ASTROLOGER_STEP_CHOICE': {
        const pending = state.pendingAction;
        if (pending?.type !== 'ASTROLOGER_STEP_CHOICE' || pending.options.length === 0) return null;
        const scored = [...pending.options].sort((a, b) => {
          const scoreOpt = (opt: (typeof pending.options)[number]) => {
            let s = opt.delta === 0 ? 5 : 0;
            if (opt.previewTone === 'good') s += 40;
            else if (opt.previewTone === 'bad') s -= 50;
            if (opt.previewHint?.includes('红星') || opt.previewHint?.includes('绿星')) s += 15;
            if (opt.previewHint?.includes('自家起点')) s += 12;
            return s;
          };
          return scoreOpt(b) - scoreOpt(a);
        });
        return { type: 'ASTROLOGER_STEP_DECISION', delta: scored[0].delta };
      }

      case 'JAIL_TURN': {
        const pending = state.pendingAction;
        if (pending?.type !== 'JAIL_TURN') return null;
        if (pending.hasOwnCard) {
          return { type: 'JAIL_DECISION', choice: 'use_own' };
        }
        const declined = pending.declinedSellerIds ?? [];
        const availableSellers = pending.sellers.filter((s) => !declined.includes(s.playerId));
        // 固定组队下若队友持有出狱券且未拒绝，0 元免费保释优先于付费买券或等待
        const freeMateSeller = availableSellers.find((s) => s.isTeammate);
        if (freeMateSeller) {
          return {
            type: 'JAIL_DECISION',
            choice: 'buy_from_player',
            sellerId: freeMateSeller.playerId,
          };
        }
        // AI 若资金宽裕（留足 300 缓冲后能买出狱券），向尚未拒绝过的持有者请求购买
        if (
          availableSellers.length > 0 &&
          pending.canAffordBuy &&
          currentPlayer.cash - pending.cardPrice >= 300
        ) {
          return {
            type: 'JAIL_DECISION',
            choice: 'buy_from_player',
            sellerId: availableSellers[0].playerId,
          };
        }
        return { type: 'JAIL_DECISION', choice: 'wait' };
      }

      case 'JAIL_PASS_OFFER': {
        const pending = state.pendingAction;
        if (pending?.type !== 'JAIL_PASS_OFFER') return null;
        const buyer = state.players.find((p) => p.id === pending.buyerId);
        // 固定组队或魔王围猎联盟下同阵营队友请求 0 元免费保释：无条件立刻放行队友出狱
        if (pending.isTeammate || (buyer && this.isAlly(state, currentPlayer, buyer))) {
          return { type: 'JAIL_PASS_RESPONSE', accept: true };
        }
        const personality = currentPlayer.aiPersonality ?? 'steady';
        const buyerNearWin = Boolean(buyer && buyer.animals.length >= state.config.winAnimalCount - 1);
        if (buyerNearWin) {
          return { type: 'JAIL_PASS_RESPONSE', accept: false };
        }
        // 猎杀型：更爱卡住对手，除非手里 >=2 张且现金紧张，否则拒绝
        if (personality === 'hunter') {
          const sellOk = currentPlayer.jailFreeCards >= 2 && currentPlayer.cash < 800;
          return { type: 'JAIL_PASS_RESPONSE', accept: sellOk };
        }
        // 稳健型：只要能赚 500 且买方不立即赢，基本欣然卖券落袋为安
        if (personality === 'steady') {
          return { type: 'JAIL_PASS_RESPONSE', accept: true };
        }
        // 囤地型：手里只剩 1 张且现金宽裕而买家动物不少时留着自用
        const keepForSelf =
          currentPlayer.jailFreeCards <= 1 &&
          currentPlayer.cash >= 1600 &&
          Boolean(buyer && buyer.animals.length >= currentPlayer.animals.length);
        return { type: 'JAIL_PASS_RESPONSE', accept: !keepForSelf };
      }

      case 'WORD_COOP_OFFER': {
        const pending = state.pendingAction;
        if (pending?.type !== 'WORD_COOP_OFFER') return null;
        const proposer = state.players.find((p) => p.id === pending.proposerId);
        const personality = currentPlayer.aiPersonality ?? 'steady';
        const proposerNearWin = Boolean(
          proposer && proposer.animals.length >= state.config.winAnimalCount - 1
        );
        // 对手只差 1 只动物即赢且自己并不急缺现金时，不给对手送资金
        if (proposerNearWin && currentPlayer.cash >= 1000) {
          return { type: 'WORD_COOP_RESPONSE', accept: false };
        }
        // 猎杀型：若对方拿的钱明显比自己多得多（> 2倍）且自己手头宽裕，可能拒掉；否则同意拿钱
        if (personality === 'hunter') {
          const worth =
            currentPlayer.cash < 1000 ||
            pending.partnerReward >= 500 ||
            pending.partnerReward >= pending.proposerReward;
          return { type: 'WORD_COOP_RESPONSE', accept: worth };
        }
        // 稳健型 / 囤地型：只要不资助即将绝杀的领跑者且有稳定分红，乐意合作双赢
        return { type: 'WORD_COOP_RESPONSE', accept: !proposerNearWin || currentPlayer.cash < 700 };
      }

      case 'COUNTER_OFFER': {
        const pending = state.pendingAction;
        if (pending?.type !== 'COUNTER_OFFER') return null;
        // 队友代打无懈可击时，基于受击队友（victim）的实际境况决定是否挺身而出
        const victim = state.players.find((p) => p.id === pending.targetId) ?? currentPlayer;
        const card = pending.cardKind;
        const ck = pending.chanceTargetKind;
        const winTarget = state.config.winAnimalCount;
        const nearWin = victim.animals.length >= winTarget - 2;
        const highThreat =
          card === 'cull_animal' ||
          card === 'banish_loop' ||
          card === 'freeze_turn' ||
          card === 'swap_mount' ||
          ck === 'send_loop' ||
          ck === 'swap_riding' ||
          ck === 'debuff_riding' ||
          (ck === 'fate_bond' && (nearWin || victim.cash >= 1600 || victim.animals.length >= 3)) ||
          (card === 'swap_position' && (nearWin || victim.animals.length >= 3));

        if (highThreat) {
          return { type: 'COUNTER_RESPONSE', nullify: true };
        }
        if (card === 'cash_raid' || ck === 'steal_cash') {
          const estLoss =
            ck === 'steal_cash'
              ? Math.min(victim.cash, pending.chanceAmount ?? 350)
              : Math.min(
                  victim.cash,
                  Math.min(600, Math.max(200, Math.round(victim.cash * 0.2)))
                );
          return { type: 'COUNTER_RESPONSE', nullify: estLoss >= 300 || victim.cash < 800 };
        }
        if (card === 'duel_challenge' || card === 'team_duel_challenge') {
          const attacker = state.players.find((p) => p.id === pending.attackerId);
          const getPow = (pl: PlayerState | undefined) => {
            if (!pl?.ridingAnimalId) return 0;
            const m = pl.animals.find((a) => a.instanceId === pl.ridingAnimalId);
            return m
              ? getAnimalDef(m.animalId).attack +
                  m.bonusAttack +
                  Math.max(0, pl.tempAttackBoost ?? 0) +
                  Math.max(0, pl.ghostAttackBoost ?? 0)
              : 0;
          };
          return {
            type: 'COUNTER_RESPONSE',
            nullify: card === 'team_duel_challenge' || getPow(attacker) > getPow(victim),
          };
        }
        return { type: 'COUNTER_RESPONSE', nullify: nearWin };
      }

      case 'FORK_CHOICE':
        return { type: 'ROLL_FORK_DICE' };

      case 'STAR_SCAN_FORK':
        return { type: 'ROLL_STAR_SCAN_FORK' };

      case 'BUY_PROMPT': {
        const pending = state.pendingAction;
        if (pending?.type !== 'BUY_PROMPT') return null;
        const personality = currentPlayer.aiPersonality ?? 'steady';
        const isBoss = state.config.teamMode === 'boss_hunt' && currentPlayer.factionRole === 'boss';
        const isAlliance =
          state.config.teamMode === 'boss_hunt' && currentPlayer.factionRole === 'alliance';
        const allianceTotalAnimals = isAlliance
          ? state.players
              .filter((p) => !p.bankrupt && p.factionRole === 'alliance')
              .reduce((s, p) => s + p.animals.length, 0)
          : 0;
        const nearWin = isAlliance
          ? allianceTotalAnimals >= (state.bossHuntState?.animalGoal ?? 16) - 2
          : isBoss
            ? false
            : currentPlayer.animals.length >= state.config.winAnimalCount - 2;
        const canHalf = Boolean(pending.hasHalfCoupon && pending.halfPrice !== undefined);
        const halfPrice = pending.halfPrice ?? Math.floor(pending.price * 0.5);

        // 若开启生态羁绊，判断是否能凑齐 3 只套装或卡断对手即将成型的套装
        let synergyStrategic = false;
        if (state.config.ecosystemSynergy) {
          const animalBiome = getAnimalDef(pending.animalId).biome;
          const myCount = getOwnerEffectiveBiomeCounts(
            currentPlayer,
            state.players,
            state.config
          )[animalBiome];
          const rivalNearlySet = state.players.some(
            (p) =>
              p.id !== currentPlayer.id &&
              !p.bankrupt &&
              !this.isAlly(state, currentPlayer, p) &&
              getOwnerEffectiveBiomeCounts(p, state.players, state.config)[animalBiome] ===
                ECOSYSTEM_SYNERGY_THRESHOLD - 1
          );
          synergyStrategic = myCount >= ECOSYSTEM_SYNERGY_THRESHOLD - 1 || rivalNearlySet;
        }

        // 魔王保留高安全垫（1500/1800）避免被高价地一脚踩死，且持兽 >=2 后跳过低租动物
        const allianceCount = isBoss
          ? state.players.filter((p) => p.factionRole === 'alliance').length
          : 0;
        if (isBoss && currentPlayer.animals.length >= 2 && pending.price < 380 && !synergyStrategic) {
          return { type: 'BUY_DECISION', buy: false };
        }
        const baseFloor = isBoss
          ? allianceCount >= 4
            ? 1800
            : 1500
          : personality === 'hoarder'
            ? 60
            : personality === 'hunter'
              ? pending.price >= 700
                ? 80
                : 200
              : 400;
        const cashFloor = isBoss ? baseFloor : synergyStrategic ? Math.min(baseFloor, 90) : baseFloor;

        // 若有半价券：稳健型要求 >=700 才舍得交券；囤地/猎杀型 >=550 或买不起原价就用
        if (canHalf) {
          const canBuyFull = currentPlayer.cash >= pending.price;
          const canBuyHalf = currentPlayer.cash >= halfPrice;
          if (!canBuyHalf) {
            return { type: 'BUY_DECISION', buy: false };
          }
          const couponMinPrice = personality === 'steady' ? 700 : 550;
          const halfActuallyCheaper = halfPrice < pending.price;
          const worthUsingCoupon =
            halfActuallyCheaper &&
            (pending.price >= couponMinPrice ||
              !canBuyFull ||
              (nearWin && currentPlayer.cash - pending.price < 200));
          if (worthUsingCoupon) {
            const shouldBuyHalf =
              nearWin ||
              currentPlayer.cash - halfPrice >= (synergyStrategic ? 60 : Math.min(cashFloor, 150)) ||
              currentPlayer.animals.length === 0;
            return { type: 'BUY_DECISION', buy: shouldBuyHalf, useHalfCoupon: true };
          }
          const shouldBuyFull =
            nearWin || currentPlayer.cash - pending.price >= cashFloor || currentPlayer.animals.length === 0;
          return { type: 'BUY_DECISION', buy: shouldBuyFull, useHalfCoupon: false };
        }

        if (currentPlayer.cash < pending.price) {
          return { type: 'BUY_DECISION', buy: false };
        }
        const remainAfterBuy = currentPlayer.cash - pending.price;
        const shouldBuy = nearWin || remainAfterBuy >= cashFloor || currentPlayer.animals.length === 0;
        return { type: 'BUY_DECISION', buy: shouldBuy };
      }

      case 'ANIMAL_AUCTION': {
        const pending = state.pendingAction;
        if (pending?.type !== 'ANIMAL_AUCTION') return null;
        const minBid =
          pending.currentBid > 0
            ? pending.currentBid + pending.minIncrement
            : pending.startPrice;
        if (currentPlayer.cash < minBid) {
          return { type: 'AUCTION_ACTION', action: 'pass' };
        }
        const def = getAnimalDef(pending.animalId);
        const personality = currentPlayer.aiPersonality ?? 'steady';
        const needMount = !currentPlayer.ridingAnimalId;
        let maxWillingRate = personality === 'hoarder' ? 0.95 : personality === 'hunter' ? 0.9 : 0.8;
        if (needMount) maxWillingRate += 0.15;
        if (state.config.ecosystemSynergy) {
          const cnt = getOwnerEffectiveBiomeCounts(currentPlayer, state.players, state.config)[
            def.biome
          ];
          if (cnt >= ECOSYSTEM_SYNERGY_THRESHOLD - 1) maxWillingRate += 0.2;
        }
        const reserveCash = personality === 'hoarder' ? 250 : personality === 'hunter' ? 350 : 600;
        const maxBudget = Math.min(
          currentPlayer.cash - reserveCash,
          Math.round(pending.basePrice * maxWillingRate)
        );
        if (minBid <= maxBudget || (needMount && minBid <= currentPlayer.cash - 150 && minBid <= pending.basePrice)) {
          return { type: 'AUCTION_ACTION', action: 'bid', amount: minBid };
        }
        return { type: 'AUCTION_ACTION', action: 'pass' };
      }

      case 'TOLL_CHOICE': {
        const pending = state.pendingAction;
        if (pending?.type !== 'TOLL_CHOICE') return null;
        const personality = currentPlayer.aiPersonality ?? 'steady';
        const tollThreshold = personality === 'steady' ? 500 : 320;
        const cashReserve = personality === 'steady' ? 450 : 350;
        const useFree =
          pending.toll >= tollThreshold ||
          currentPlayer.cash < pending.toll ||
          currentPlayer.cash - pending.toll < cashReserve;
        return { type: 'TOLL_DECISION', useFreeToll: useFree };
      }

      case 'STAR_RED_SELECT': {
        const pending = state.pendingAction;
        if (pending?.type !== 'STAR_RED_SELECT') return null;

        // 固定组队：选定敌方队伍（若任一方不满 2 名可战骑手则实际按 1v1 主将对比战力）
        if (pending.isFixedTeamMode && pending.teamCandidates?.length) {
          const myFull = (pending.myTeamPreview?.fighters.length ?? 1) >= 2;
          const myTeamPower = pending.myTeamPreview?.totalBasePower ?? pending.myAttack;
          const evalTeamMatchup = (tc: NonNullable<typeof pending.teamCandidates>[number]) => {
            const is2v2Fight = myFull && tc.fighters.length >= 2;
            const myPow = is2v2Fight ? myTeamPower : pending.myAttack;
            const enemyPow = is2v2Fight ? tc.totalBasePower : (tc.fighters[0]?.basePower ?? tc.totalBasePower);
            return { tc, myPow, enemyPow };
          };
          const scored = pending.teamCandidates.map(evalTeamMatchup);
          const winnableTeams = scored
            .filter((x) => x.myPow > x.enemyPow)
            .sort((a, b) => b.enemyPow - a.enemyPow);
          const picked =
            winnableTeams[0]?.tc ??
            scored.sort((a, b) => a.enemyPow - b.enemyPow)[0].tc;
          return {
            type: 'STAR_RED_CHOOSE',
            targetPlayerId: picked.fighters[0].playerId,
            targetTeamId: picked.teamId,
            duelFormat: myFull && picked.fighters.length >= 2 ? '2v2' : '1v1',
          };
        }

        const personality = currentPlayer.aiPersonality ?? 'steady';
        // 魔王围猎下魔王主动猎杀：优先选自己稳赢且对方拥有 >= 2 只动物（可直接夺兽）的目标
        if (state.config.teamMode === 'boss_hunt' && currentPlayer.factionRole === 'boss') {
          const scoredBossTargets = [...pending.candidates].sort((a, b) => {
            const pA = state.players.find((p) => p.id === a.playerId);
            const pB = state.players.find((p) => p.id === b.playerId);
            const stealableA = (pA?.animals.length ?? 0) >= 2 ? 1 : 0;
            const stealableB = (pB?.animals.length ?? 0) >= 2 ? 1 : 0;
            const winA = pending.myAttack > a.attack ? 1 : 0;
            const winB = pending.myAttack > b.attack ? 1 : 0;
            if (winA !== winB) return winB - winA;
            if (stealableA !== stealableB) return stealableB - stealableA;
            return b.attack - a.attack;
          });
          return {
            type: 'STAR_RED_CHOOSE',
            targetPlayerId: scoredBossTargets[0].playerId,
            duelFormat: '1v1',
          };
        }

        const winnable = pending.candidates
          .filter((c) => pending.myAttack > c.attack)
          .sort((a, b) => b.attack - a.attack);

        let duelFormat: '1v1' | '2v2' = '1v1';
        if (pending.canTeamDuel) {
          if (pending.teamDuelMode === 'random') {
            duelFormat = pending.resolvedDuelFormat ?? '1v1';
          } else {
            // 玩家自选模式下：如果没有稳赢对手，或者自己是小老鼠而场上有大象，或猎杀型想抢高价值动物时选择 2v2 双打
            const hasNoCertainWin = winnable.length === 0;
            const myHasMouse = pending.myRidingAnimal.animalId === 'm_mouse';
            const enemyHasElephant = pending.candidates.some(
              (c) => c.ridingAnimal.animalId === 'm_elephant'
            );
            duelFormat =
              hasNoCertainWin || (myHasMouse && enemyHasElephant) ? '2v2' : '1v1';
          }
        }

        if (duelFormat === '2v2') {
          // 双打模式挑战力较高或能被小老鼠破防的对手做主目标，方便靠队友反杀抢大兽
          const sorted2v2 = [...pending.candidates].sort((a, b) => b.attack - a.attack);
          return {
            type: 'STAR_RED_CHOOSE',
            targetPlayerId: sorted2v2[0].playerId,
            duelFormat: '2v2',
          };
        }

        if (winnable.length > 0) {
          return {
            type: 'STAR_RED_CHOOSE',
            targetPlayerId: winnable[0].playerId,
            duelFormat: '1v1',
          };
        }

        // 若启用拼点波动：猎杀型敢搏差距 <=250 的大怪；囤地型 <=150；稳健型 <=50
        if (state.config.redStarDuelDice) {
          const gambleGap = personality === 'hunter' ? 250 : personality === 'steady' ? 50 : 150;
          const gambleTargets = pending.candidates
            .filter((c) => c.attack - pending.myAttack <= gambleGap)
            .sort((a, b) => b.attack - a.attack);
          if (gambleTargets.length > 0) {
            return {
              type: 'STAR_RED_CHOOSE',
              targetPlayerId: gambleTargets[0].playerId,
              duelFormat: '1v1',
            };
          }
        }

        const tie = pending.candidates.find((c) => pending.myAttack === c.attack);
        if (tie) {
          return {
            type: 'STAR_RED_CHOOSE',
            targetPlayerId: tie.playerId,
            duelFormat: '1v1',
          };
        }

        const weakest = [...pending.candidates].sort((a, b) => a.attack - b.attack)[0];
        return {
          type: 'STAR_RED_CHOOSE',
          targetPlayerId: weakest.playerId,
          duelFormat: '1v1',
        };
      }

      case 'STAR_RED_TEAM_PICK': {
        const pending = state.pendingAction;
        if (pending?.type !== 'STAR_RED_TEAM_PICK') return null;
        const myFighter =
          pending.pickRole === 'defender_ally' ? pending.defender : pending.attacker;
        const enemyFighters =
          pending.pickRole === 'defender_ally'
            ? [{ animalId: pending.attacker.ridingAnimal.animalId, basePower: pending.attacker.basePower }]
            : [
                { animalId: pending.defender.ridingAnimal.animalId, basePower: pending.defender.basePower },
                ...(pending.defenderAlly
                  ? [
                      {
                        animalId: pending.defenderAlly.ridingAnimal.animalId,
                        basePower: pending.defenderAlly.basePower,
                      },
                    ]
                  : []),
              ];

        const bestAlly = [...pending.candidates].sort((a, b) => {
          const synA = evaluateTeamDuelSide(
            myFighter.ridingAnimal.animalId,
            a.ridingAnimal.animalId,
            enemyFighters
          );
          const synB = evaluateTeamDuelSide(
            myFighter.ridingAnimal.animalId,
            b.ridingAnimal.animalId,
            enemyFighters
          );
          const scoreA = a.basePower + synA.synergyBonus + synA.enemyMousePenalty;
          const scoreB = b.basePower + synB.synergyBonus + synB.enemyMousePenalty;
          return scoreB - scoreA;
        })[0];

        return {
          type: 'STAR_RED_TEAM_PICK_ALLY',
          allyPlayerId: bestAlly.playerId,
        };
      }

      case 'STAR_RED_DUEL_ROLL':
      case 'STAR_RED_TEAM_DUEL_ROLL':
        return { type: 'STAR_RED_DUEL_ROLL' };

      case 'STAR_BLUE_CONFIRM':
        return { type: 'STAR_BLUE_CONFIRM' };

      case 'STAR_YELLOW_CONFIRM': {
        const pending = state.pendingAction;
        if (pending?.type !== 'STAR_YELLOW_CONFIRM') return null;
        if (pending.isOwnAnimal) {
          return { type: 'STAR_YELLOW_CONFIRM', accept: false };
        }
        return { type: 'STAR_YELLOW_CONFIRM', accept: pending.canAfford };
      }

      case 'STAR_BLACK_SELECT': {
        const pending = state.pendingAction;
        if (pending?.type !== 'STAR_BLACK_SELECT') return null;
        if (pending.animals.length === 0) {
          return { type: 'STAR_BLACK_CHOOSE', animalInstanceId: null };
        }
        // 挑选综合攻击力（含当前天气决斗加成、机动免阻与风行赏金）最高的那只骑行
        const weatherId = state.config.ecoWeather ? state.ecoWeather?.currentId : null;
        const best = [...pending.animals].sort((a, b) => {
          const defA = getAnimalDef(a.animalId);
          const defB = getAnimalDef(b.animalId);
          const scoreA =
            defA.attack +
            a.bonusAttack +
            calcWeatherDuelPowerBonus(defA.tags, 'attacker', weatherId) +
            calcWeatherMoveDelta(defA.tags, 5, weatherId).delta * 60 +
            (hasWeatherWindImmunity(defA.tags, weatherId) ? 45 : 0) +
            (weatherId === 'blizzard' && defA.tags.includes('polar') ? 50 : 0);
          const scoreB =
            defB.attack +
            b.bonusAttack +
            calcWeatherDuelPowerBonus(defB.tags, 'attacker', weatherId) +
            calcWeatherMoveDelta(defB.tags, 5, weatherId).delta * 60 +
            (hasWeatherWindImmunity(defB.tags, weatherId) ? 45 : 0) +
            (weatherId === 'blizzard' && defB.tags.includes('polar') ? 50 : 0);
          return scoreB - scoreA;
        })[0];
        return { type: 'STAR_BLACK_CHOOSE', animalInstanceId: best.instanceId };
      }

      case 'TEAM_COURIER_RECAST_DISCARD': {
        const pending = state.pendingAction;
        if (pending?.type !== 'TEAM_COURIER_RECAST_DISCARD') return null;
        return {
          type: 'TEAM_COURIER_RECAST_DISCARD',
          discardIndex: this.pickWorstStrategyCardIndex(pending.candidateCards),
        };
      }

      case 'CHANCE_DRAW':
        return { type: 'CHANCE_DRAW' };

      case 'CHANCE_DISPLAY': {
        const pending = state.pendingAction;
        if (pending?.type === 'CHANCE_DISPLAY' && pending.pendingStrategyCard) {
          const newKind = pending.pendingStrategyCard;
          const hand = currentPlayer.strategyCards ?? [];
          if (hand.length > 0) {
            const worstIdx = this.pickWorstStrategyCardIndex(hand);
            const worstDupPenalty = hand.filter((x) => x === hand[worstIdx]).length > 1 ? 8 : 0;
            const worstScore = this.scoreStrategyCard(hand[worstIdx]) - worstDupPenalty;
            const newDupPenalty = hand.includes(newKind) ? 6 : 0;
            const newScore = this.scoreStrategyCard(newKind) - newDupPenalty;
            if (newScore > worstScore) {
              return { type: 'CHANCE_CONFIRM', replaceStrategyIndex: worstIdx };
            }
          }
          return { type: 'CHANCE_CONFIRM', replaceStrategyIndex: null };
        }
        return { type: 'CHANCE_CONFIRM' };
      }

      case 'CHANCE_TARGET_SELECT': {
        const pending = state.pendingAction;
        if (pending?.type !== 'CHANCE_TARGET_SELECT' || pending.candidates.length === 0) return null;
        if (pending.targetKind === 'swap_riding' || pending.targetKind === 'debuff_riding') {
          const best = [...pending.candidates].sort((a, b) => b.ridingPower - a.ridingPower)[0];
          return { type: 'CHANCE_CHOOSE_TARGET', targetPlayerId: best.playerId };
        }
        if (pending.targetKind === 'steal_cash') {
          const richest = [...pending.candidates].sort((a, b) => b.cash - a.cash)[0];
          return { type: 'CHANCE_CHOOSE_TARGET', targetPlayerId: richest.playerId };
        }
        if (pending.targetKind === 'fate_bond') {
          const bestTarget = [...pending.candidates].sort((a, b) => {
            if (b.cash !== a.cash) return b.cash - a.cash;
            return b.animalCount - a.animalCount;
          })[0];
          return { type: 'CHANCE_CHOOSE_TARGET', targetPlayerId: bestTarget.playerId };
        }
        // send_loop：优先流放持有动物最多（最接近胜利）的对手
        const threat = [...pending.candidates].sort((a, b) => {
          if (b.animalCount !== a.animalCount) return b.animalCount - a.animalCount;
          return b.cash - a.cash;
        })[0];
        return { type: 'CHANCE_CHOOSE_TARGET', targetPlayerId: threat.playerId };
      }

      case 'BUYBACK_PROMPT': {
        const pending = state.pendingAction;
        if (pending?.type !== 'BUYBACK_PROMPT') return null;

        const personality = currentPlayer.aiPersonality ?? 'steady';
        const affordable = pending.items.filter((item) => item.canAfford);
        if (affordable.length === 0) {
          return { type: 'BANKRUPT_BUYBACK_DECISION', tileIds: [] };
        }

        // 优先赎回高战力 / 即将凑齐生态羁绊 / 或临近过期高价值动物
        const currentCounts = getOwnerEffectiveBiomeCounts(
          currentPlayer,
          state.players,
          state.config
        );
        const scored = [...affordable].sort((a, b) => {
          const defA = getAnimalDef(a.animalId);
          const defB = getAnimalDef(b.animalId);
          const synergyA =
            state.config.ecosystemSynergy &&
            currentCounts[defA.biome] === ECOSYSTEM_SYNERGY_THRESHOLD - 1
              ? 350
              : 0;
          const synergyB =
            state.config.ecosystemSynergy &&
            currentCounts[defB.biome] === ECOSYSTEM_SYNERGY_THRESHOLD - 1
              ? 350
              : 0;
          const urgentA = a.remainingRounds <= 2 ? 120 : 0;
          const urgentB = b.remainingRounds <= 2 ? 120 : 0;
          const valA = defA.attack + synergyA + urgentA - (a.ratePercent - 120) * 15;
          const valB = defB.attack + synergyB + urgentB - (b.ratePercent - 120) * 15;
          return valB - valA;
        });

        const buybackCap = calcBankruptBuybackAnimalCap(state.config.winAnimalCount);
        if (currentPlayer.animals.length >= buybackCap) {
          return { type: 'BANKRUPT_BUYBACK_DECISION', tileIds: [] };
        }
        const maxSelectable = Math.min(
          BANKRUPT_BUYBACK_MAX_PER_TURN,
          buybackCap - currentPlayer.animals.length
        );
        const safetyFloor =
          personality === 'hoarder' ? 150 : personality === 'hunter' ? 250 : 450;

        const chosenTileIds: string[] = [];
        let remainingCash = currentPlayer.cash;

        for (const item of scored) {
          if (chosenTileIds.length >= maxSelectable) break;
          if (remainingCash < item.buybackPrice) continue;
          const def = getAnimalDef(item.animalId);
          const nearCap = chosenTileIds.length + currentPlayer.animals.length + 1 >= buybackCap;
          const floor = nearCap ? Math.min(200, safetyFloor) : safetyFloor;
          const worthIt =
            def.attack >= 500 ||
            item.ratePercent <= 125 ||
            personality === 'hoarder';

          if (worthIt && remainingCash - item.buybackPrice >= floor) {
            chosenTileIds.push(item.tileId);
            remainingCash -= item.buybackPrice;
          }
        }

        return { type: 'BANKRUPT_BUYBACK_DECISION', tileIds: chosenTileIds };
      }

      case 'TEAM_EMERGENCY_AID': {
        const pending = state.pendingAction;
        if (pending?.type !== 'TEAM_EMERGENCY_AID') return null;
        const debtor = state.players.find((p) => p.id === pending.debtorId);
        const maxSellRefund = debtor
          ? debtor.animals.reduce(
              (sum, a) =>
                sum + Math.floor(getAnimalDef(a.animalId).attack * getPlayerSellRefundRate(debtor, state.config)),
              0
            )
          : 0;
        // 若输血上限加上变卖全部动物仍不足还债（必破产），不白白转钱资敌
        if (!debtor || debtor.cash + pending.maxAidAmount + maxSellRefund < pending.amountOwed) {
          return { type: 'TEAM_EMERGENCY_AID_DECISION', amount: 0 };
        }
        // 留足自身 400 缓冲后能直接补足缺口免卖兽则全力相救
        if (
          pending.maxAidAmount >= pending.shortfall &&
          pending.helperCash - pending.shortfall >= 400 &&
          pending.shortfall > 0
        ) {
          return { type: 'TEAM_EMERGENCY_AID_DECISION', amount: pending.shortfall };
        }
        // 仅当队友自己卖光也不够还债时，转出最小保命差额助其免于破产
        if (debtor.cash + maxSellRefund < pending.amountOwed) {
          const survivalNeed = Math.max(0, pending.amountOwed - debtor.cash - maxSellRefund);
          if (
            survivalNeed > 0 &&
            survivalNeed <= pending.maxAidAmount &&
            pending.helperCash - survivalNeed >= 400
          ) {
            return { type: 'TEAM_EMERGENCY_AID_DECISION', amount: survivalNeed };
          }
        }
        return { type: 'TEAM_EMERGENCY_AID_DECISION', amount: 0 };
      }

      case 'TEAM_ALLY_STATION': {
        const pending = state.pendingAction;
        if (pending?.type !== 'TEAM_ALLY_STATION') return null;
        if (pending.canTransferMount) {
          return { type: 'TEAM_ALLY_STATION_DECISION', choice: 'transfer_mount' };
        }
        if (pending.canAffordTrain && currentPlayer.cash >= 800) {
          return { type: 'TEAM_ALLY_STATION_DECISION', choice: 'train' };
        }
        return { type: 'TEAM_ALLY_STATION_DECISION', choice: 'supply' };
      }

      case 'TEAM_GHOST_SUPPORT': {
        const pending = state.pendingAction;
        if (pending?.type !== 'TEAM_GHOST_SUPPORT') return null;
        const ally = state.players.find((p) => p.id === pending.allyPlayerId && !p.bankrupt);
        if (!ally || ally.cash < 600) {
          return { type: 'TEAM_GHOST_SUPPORT_DECISION', choice: 'cash_grant' };
        }
        if (ally.ridingAnimalId && (ally.ghostAttackBoost ?? 0) === 0) {
          return { type: 'TEAM_GHOST_SUPPORT_DECISION', choice: 'atk_boost' };
        }
        if ((ally.ghostTollDiscountRate ?? 0) === 0) {
          return { type: 'TEAM_GHOST_SUPPORT_DECISION', choice: 'toll_shield' };
        }
        return { type: 'TEAM_GHOST_SUPPORT_DECISION', choice: 'cash_grant' };
      }

      case 'DEBT_SETTLE': {
        // 使用增强版 15 步威胁与保留价值评估：优先卖掉踩中率最低且非核心羁绊/主力的动物（自动跳过魔王本命兽王）
        const ranked = evaluateDebtSellOptions(state, currentPlayer);
        if (ranked.length === 0) {
          return { type: 'DEBT_DECLARE_BANKRUPT' };
        }
        return { type: 'DEBT_SELL_ANIMAL', animalInstanceId: ranked[0].instanceId };
      }

      default:
        return null;
    }
  }

  /** 为 AI 评估单张策略手牌的基础战术价值 */
  private scoreStrategyCard(k: StrategyCardKind): number {
    switch (k) {
      case 'remote_dice':
        return 95;
      case 'cull_animal':
        return 94;
      case 'banish_loop':
        return 91;
      case 'duel_challenge':
        return 90;
      case 'team_duel_challenge':
        return 89;
      case 'nullify':
        return 88;
      case 'swap_mount':
        return 87;
      case 'swap_position':
        return 84;
      case 'slow_curse':
        return 80;
      case 'freeze_turn':
        return 78;
      case 'cash_raid':
        return 76;
      case 'power_rage':
        return 74;
      case 'toll_boost':
        return 72;
      case 'double_dice':
        return 68;
      case 'odd_dice':
      case 'even_dice':
        return 64;
    }
  }

  /** 从手牌或候选列表中选出综合价值最低（重复牌降权）的策略卡下标 */
  private pickWorstStrategyCardIndex(cards: StrategyCardKind[]): number {
    let worstIdx = 0;
    let worstScore = Infinity;
    cards.forEach((k, idx) => {
      const dupPenalty = cards.filter((x) => x === k).length > 1 ? 8 : 0;
      const s = this.scoreStrategyCard(k) - dupPenalty;
      if (s < worstScore) {
        worstScore = s;
        worstIdx = idx;
      }
    });
    return worstIdx;
  }

  /**
   * 评估在投骰前是否值得打出 1 张主动策略手牌
   */
  private maybeUseStrategyCard(state: GameState, player: PlayerState): GameActionPayload | null {
    if (!state.config.strategyCards || player.usedStrategyCardThisTurn) return null;
    const hand = player.strategyCards ?? [];
    if (hand.length === 0) return null;

    const isMate = (other: PlayerState) => this.isAlly(state, player, other);
    const isProtectedEnemy = (other: PlayerState) =>
      isMate(other) || isTeamAegisActive(state, other.teamId);

    const nodeMap = new Map<string, MapNode>(
      (state.mapNodes ?? Object.values(MAP_NODE_MAP)).map((n) => [n.id, n])
    );

    const scoreStepTarget = (steps: number): number => {
      let curId = player.position;
      for (let i = 0; i < steps; i++) {
        const node = nodeMap.get(curId);
        const nxt =
          i === 0 && player.pendingForkBranch?.forkNodeId === curId
            ? player.pendingForkBranch.targetNodeId
            : node?.next[0];
        if (!nxt) return -500;
        curId = nxt;
      }
      const target = nodeMap.get(curId);
      if (!target) return 0;
      if (target.type === 'animal') {
        const tile = state.board[target.id];
        if (!tile?.animalId) return 0;
        const def = getAnimalDef(tile.animalId);
        if (!tile.ownerId) {
          return player.cash >= def.attack ? 200 + def.attack * 0.2 : 10;
        }
        if (tile.ownerId === player.id) return 30;
        const ownerPlayer = state.players.find((p) => p.id === tile.ownerId);
        if (ownerPlayer && isMate(ownerPlayer)) return 30;
        return -def.defense;
      }
      if (target.type === 'star') return 140;
      if (target.type === 'chance') return 90;
      if (target.type === 'slip' || target.type === 'tax' || target.type === 'trap_fly') return -180;
      if (target.type === 'jail' || target.type === 'goto_jail' || target.type === 'kill_mount') {
        return -300;
      }
      if (target.id === player.homeCornerId) return 150;
      return 20;
    };

    const getEffPower = (p: PlayerState) => {
      if (!p.ridingAnimalId) return 0;
      const m = p.animals.find((a) => a.instanceId === p.ridingAnimalId);
      if (!m) return 0;
      return (
        getAnimalDef(m.animalId).attack +
        m.bonusAttack +
        Math.max(0, p.tempAttackBoost ?? 0) +
        Math.max(0, p.ghostAttackBoost ?? 0) +
        getOwnerPassiveDuelAttackBonus(p, state.config)
      );
    };

    // 1. 断魂暗箭：锁定资产/动物数量领先且活跃的非队友对手，随机斩掉 1 只动物
    if (hand.includes('cull_animal')) {
      const target = state.players
        .filter(
          (p) =>
            p.id !== player.id &&
            !isProtectedEnemy(p) &&
            !p.bankrupt &&
            p.jailTurnsLeft === 0 &&
            p.animals.length > 0
        )
        .sort((a, b) => b.animals.length - a.animals.length || b.cash - a.cash)[0];
      if (target) {
        return { type: 'USE_STRATEGY_CARD', cardKind: 'cull_animal', targetPlayerId: target.id };
      }
    }

    // 2. 坐骑掉包卡：若对手骑着明显强于自己的战兽（战力高出 >= 200），果断强换（跳过魔王本命兽王）
    if (hand.includes('swap_mount') && player.ridingAnimalId) {
      const myPow = getEffPower(player);
      const bestSwap = state.players
        .filter((p) => {
          if (
            p.id === player.id ||
            isProtectedEnemy(p) ||
            p.bankrupt ||
            p.jailTurnsLeft !== 0 ||
            !p.ridingAnimalId
          ) {
            return false;
          }
          const mount = p.animals.find((a) => a.instanceId === p.ridingAnimalId);
          return Boolean(mount && !mount.isBossCore);
        })
        .map((p) => ({ p, pow: getEffPower(p) }))
        .filter((x) => x.pow >= myPow + 200)
        .sort((a, b) => b.pow - a.pow)[0];
      if (bestSwap) {
        return { type: 'USE_STRATEGY_CARD', cardKind: 'swap_mount', targetPlayerId: bestSwap.p.id };
      }
    }

    // 3. 放逐魔鬼卡：把未在转盘内且领先的活跃对手丢进魔鬼转盘
    if (hand.includes('banish_loop')) {
      const target = state.players
        .filter(
          (p) =>
            p.id !== player.id &&
            !isProtectedEnemy(p) &&
            !p.bankrupt &&
            p.jailTurnsLeft === 0 &&
            !p.position.startsWith('branch_c2_')
        )
        .sort((a, b) => b.animals.length - a.animals.length || b.cash - a.cash)[0];
      if (target) {
        return { type: 'USE_STRATEGY_CARD', cardKind: 'banish_loop', targetPlayerId: target.id };
      }
    }

    // 4. 遥控命运骰：若前方 1..6 格有明显高收益落点（>=110分），直接精准发射
    if (hand.includes('remote_dice') && !player.tempSlowCurse) {
      let bestStep = 1;
      let bestScore = -9999;
      for (let s = 1; s <= 6; s++) {
        const sc = scoreStepTarget(s);
        if (sc > bestScore) {
          bestScore = sc;
          bestStep = s;
        }
      }
      if (bestScore >= 110) {
        return { type: 'USE_STRATEGY_CARD', cardKind: 'remote_dice', remoteSteps: bestStep };
      }
    }

    // 2. 移形换影卡：困在魔鬼转盘或落后较多时，与最领先且非入狱的对手互换
    if (hand.includes('swap_position')) {
      const nonJailOthers = state.players.filter(
        (p) => p.id !== player.id && !isProtectedEnemy(p) && !p.bankrupt && p.jailTurnsLeft === 0
      );
      const inLoop = player.position.startsWith('branch_c2_');
      const leader = [...nonJailOthers].sort((a, b) => b.animals.length - a.animals.length)[0];
      if (leader && (inLoop || leader.animals.length >= player.animals.length + 2)) {
        return {
          type: 'USE_STRATEGY_CARD',
          cardKind: 'swap_position',
          targetPlayerId: leader.id,
        };
      }
    }

    // 3. 擂台战帖卡：自身战力可稳压（或魔王围猎下2v1合力占优）某位拥有坐骑的敌方选手时直接开战
    if (hand.includes('duel_challenge') && player.ridingAnimalId) {
      const myPow = getEffPower(player);
      const margin = state.config.redStarDuelDice ? 100 : 1;
      if (state.config.teamMode === 'boss_hunt' && player.factionRole === 'alliance') {
        const boss = state.players.find(
          (p) => p.factionRole === 'boss' && !p.bankrupt && p.jailTurnsLeft === 0 && p.ridingAnimalId
        );
        if (boss) {
          const bossMount = boss.animals.find((a) => a.instanceId === boss.ridingAnimalId)!;
          const bossWeaken = (boss.bossWeakenTurns ?? 0) > 0 && bossMount.isBossCore ? 250 : 0;
          const bossPow =
            Math.max(100, getEffPower(boss) - bossWeaken) + (state.bossHuntState?.pressureAtk ?? 250);
          const myMount = player.animals.find((a) => a.instanceId === player.ridingAnimalId)!;
          const allyPool = state.players.filter(
            (p) => isMate(p) && !p.bankrupt && p.jailTurnsLeft === 0 && p.ridingAnimalId
          );
          let bestTeamPow = myPow;
          for (const ally of allyPool) {
            const allyMount = ally.animals.find((a) => a.instanceId === ally.ridingAnimalId)!;
            const syn = evaluateTeamDuelSide(myMount.animalId, allyMount.animalId, [
              { animalId: bossMount.animalId, basePower: bossPow },
            ]);
            const total = myPow + getEffPower(ally) + syn.synergyBonus + syn.enemyMousePenalty;
            if (total > bestTeamPow) bestTeamPow = total;
          }
          // 若同轮尚未破甲且 2v1 总战力有胜算（含骰子期望差距 <= 100），果断贴战帖破甲
          const canGainCrack = (state.bossHuntState?.lastCrackRound ?? 0) < state.round;
          if (canGainCrack && bestTeamPow + 100 >= bossPow) {
            return {
              type: 'USE_STRATEGY_CARD',
              cardKind: 'duel_challenge',
              targetPlayerId: boss.id,
            };
          }
        }
      } else {
        const target = state.players
          .filter(
            (p) =>
              p.id !== player.id &&
              !isProtectedEnemy(p) &&
              !p.bankrupt &&
              p.jailTurnsLeft === 0 &&
              p.ridingAnimalId
          )
          .map((p) => ({ p, pow: getEffPower(p) }))
          .filter((x) => myPow >= x.pow + margin)
          .sort((a, b) => b.pow - a.pow)[0];
        if (target) {
          return {
            type: 'USE_STRATEGY_CARD',
            cardKind: 'duel_challenge',
            targetPlayerId: target.p.id,
          };
        }
      }
    }

    // 3.5 双打战帖卡：开启红星双打（或固定组队 2v2）且有活跃敌方坐骑时主动开团
    if (
      hand.includes('team_duel_challenge') &&
      (state.config.redStarTeamDuel || state.config.teamMode === 'fixed_2v2') &&
      player.ridingAnimalId
    ) {
      const mountPlayers = state.players.filter(
        (p) => !p.bankrupt && p.jailTurnsLeft === 0 && p.ridingAnimalId
      );
      const canTrigger =
        state.config.teamMode === 'fixed_2v2' ||
        mountPlayers.length >= TEAM_DUEL_MIN_ACTIVE_RIDING;
      if (canTrigger) {
        const myPow = getEffPower(player);
        const candidates = mountPlayers
          .filter((p) => p.id !== player.id && !isProtectedEnemy(p))
          .map((p) => ({ p, pow: getEffPower(p) }))
          .sort((a, b) => b.pow - a.pow);
        // 优先挑战能吃下的较强对手，或自己战力偏低时挑战最强对手借队友翻盘
        const target =
          candidates.find((x) => myPow >= x.pow) ?? candidates[0];
        if (target) {
          return {
            type: 'USE_STRATEGY_CARD',
            cardKind: 'team_duel_challenge',
            targetPlayerId: target.p.id,
          };
        }
      }
    }

    // 4. 禁足封锁令：优先阻截临近获胜或领先的活跃对手，剥夺其下 1 个行动回合
    if (hand.includes('freeze_turn')) {
      const candidates = state.players
        .filter(
          (p) =>
            p.id !== player.id &&
            !isProtectedEnemy(p) &&
            !p.bankrupt &&
            p.jailTurnsLeft === 0 &&
            (p.skipTurnsLeft ?? 0) === 0
        )
        .sort((a, b) => b.animals.length - a.animals.length || b.cash - a.cash);
      const topThreat = candidates[0];
      const winTarget =
        state.config.teamMode === 'boss_hunt'
          ? (state.bossHuntState?.animalGoal ?? 16)
          : state.config.winAnimalCount;
      if (
        topThreat &&
        (state.config.teamMode === 'boss_hunt' ||
          topThreat.animals.length >= Math.max(2, winTarget - 2) ||
          topThreat.animals.length >= player.animals.length + 2 ||
          (topThreat.animals.length >= 3 && topThreat.cash >= 1500))
      ) {
        return { type: 'USE_STRATEGY_CARD', cardKind: 'freeze_turn', targetPlayerId: topThreat.id };
      }
    }

    // 5. 寒冰拖步咒：贴给未受诅咒且最具威胁的活跃对手
    if (hand.includes('slow_curse')) {
      const threat = state.players
        .filter(
          (p) =>
            p.id !== player.id &&
            !isProtectedEnemy(p) &&
            !p.bankrupt &&
            !p.tempSlowCurse &&
            p.jailTurnsLeft === 0
        )
        .sort((a, b) => b.animals.length - a.animals.length || b.cash - a.cash)[0];
      if (threat) {
        return { type: 'USE_STRATEGY_CARD', cardKind: 'slow_curse', targetPlayerId: threat.id };
      }
    }

    // 8. 劫富掠夺令：现金最充裕的对手 >= 800 或自身现金偏紧 (<1400) 时主动出手掠夺
    if (hand.includes('cash_raid')) {
      const richTarget = state.players
        .filter(
          (p) =>
            p.id !== player.id &&
            !isProtectedEnemy(p) &&
            !p.bankrupt &&
            p.jailTurnsLeft === 0 &&
            p.cash > 0
        )
        .sort((a, b) => b.cash - a.cash)[0];
      if (richTarget && (richTarget.cash >= 800 || player.cash < 1400)) {
        return { type: 'USE_STRATEGY_CARD', cardKind: 'cash_raid', targetPlayerId: richTarget.id };
      }
    }

    // 9. 领地暴击印：手头至少 2 只动物即开启收租增幅
    if (hand.includes('toll_boost') && player.animals.length >= 2) {
      return { type: 'USE_STRATEGY_CARD', cardKind: 'toll_boost' };
    }

    // 6. 临时狂暴药水：自身骑行着动物时开启加攻
    if (hand.includes('power_rage') && player.ridingAnimalId) {
      return { type: 'USE_STRATEGY_CARD', cardKind: 'power_rage' };
    }

    // 7. 双骰狂飙 / 单双幸运骰：前方高危格多用双骰飞跃，或按落点期望决定使用单数/双数骰
    if (hand.includes('double_dice') && !player.tempSlowCurse) {
      const badCount = [1, 2, 3, 4, 5, 6].filter((s) => scoreStepTarget(s) <= -150).length;
      if (badCount >= 2 || player.cash >= 1800) {
        return { type: 'USE_STRATEGY_CARD', cardKind: 'double_dice' };
      }
    }

    if ((hand.includes('odd_dice') || hand.includes('even_dice')) && !player.tempSlowCurse) {
      const avgOdd = [1, 3, 5].reduce((sum, s) => sum + scoreStepTarget(s), 0) / 3;
      const avgEven = [2, 4, 6].reduce((sum, s) => sum + scoreStepTarget(s), 0) / 3;
      const avgAll = (avgOdd + avgEven) / 2;
      if (hand.includes('odd_dice') && (!hand.includes('even_dice') || avgOdd >= avgEven) && avgOdd >= avgAll + 15) {
        return { type: 'USE_STRATEGY_CARD', cardKind: 'odd_dice' };
      }
      if (hand.includes('even_dice') && avgEven >= avgAll + 15) {
        return { type: 'USE_STRATEGY_CARD', cardKind: 'even_dice' };
      }
    }

    return null;
  }

  /**
   * AI 在自己 WAIT_ROLL 阶段检查是否主动发起拼字合作（按贡献字数分红，且避免无限死循环）
   */
  private maybeProposeWordCoop(state: GameState, player: PlayerState): GameActionPayload | null {
    if (player.jailTurnsLeft > 0 || player.bankrupt) return null;
    const options = getAvailableWordCoopOptions(player, state.players).filter((o) => !o.declinedThisTurn);
    if (options.length === 0) return null;

    const personality = player.aiPersonality ?? 'steady';
    const picked = options.find((opt) => {
      const partner = state.players.find((p) => p.id === opt.partnerId);
      const partnerNearWin = Boolean(partner && partner.animals.length >= state.config.winAnimalCount - 1);
      if (partnerNearWin && player.cash >= 1000) return false;
      if (personality === 'hunter' && opt.partnerReward > opt.proposerReward * 2 && player.cash >= 1200) {
        return false;
      }
      return opt.proposerReward >= 250;
    });

    if (!picked) return null;
    return {
      type: 'WORD_COOP_PROPOSE',
      targetPlayerId: picked.partnerId,
      setId: picked.setId,
    };
  }

  /**
   * 固定组队 2v2：满 100% 羁绊能量时在投骰前自动择优释放三选一合体技（若同队有存活且未托管的真人队友则让出释放主动权）
   */
  private maybeUseTeamBondUltimate(state: GameState, player: PlayerState): GameActionPayload | null {
    if (
      state.config.teamMode !== 'fixed_2v2' ||
      !state.config.teamBondUltimate ||
      player.pendingForkBranch ||
      player.bankrupt ||
      player.jailTurnsLeft > 0 ||
      !player.teamId
    ) {
      return null;
    }
    const tb = state.teamBondStates?.[player.teamId];
    if (!tb || tb.energy < TEAM_BOND_MAX_ENERGY || state.round < (tb.cooldownUntilRound ?? 0)) {
      return null;
    }

    // 真人玩家与 AI（或托管玩家）同队时，只要同队存在存活且未托管的真人队友，
    // 合体技发动主动权保留给真人玩家，AI 不抢先自动释放。
    const hasActiveHumanTeammate = state.players.some(
      (p) =>
        p.id !== player.id &&
        p.teamId === player.teamId &&
        !p.isAI &&
        !p.bankrupt &&
        !p.autoManaged
    );
    if (hasActiveHumanTeammate) {
      return null;
    }

    const weatherId = state.config.ecoWeather ? state.ecoWeather?.currentId : null;
    const getMountPow = (p: PlayerState, role: 'attacker' | 'defender') => {
      if (!p.ridingAnimalId) return 0;
      const m = p.animals.find((a) => a.instanceId === p.ridingAnimalId);
      if (!m) return 0;
      return (
        getAnimalDef(m.animalId).attack +
        m.bonusAttack +
        Math.max(0, p.tempAttackBoost ?? 0) +
        Math.max(0, p.ghostAttackBoost ?? 0) +
        getOwnerPassiveDuelAttackBonus(p, state.config) +
        (weatherId ? calcWeatherDuelPowerBonus(getAnimalDef(m.animalId).tags, role, weatherId) : 0)
      );
    };

    const assaultCandidates = getTeamBondAssaultCandidates(state, player.teamId).filter(
      (c) => c.canTarget
    );
    const myMounted = state.players.filter(
      (p) => p.teamId === player.teamId && !p.bankrupt && p.jailTurnsLeft === 0 && p.ridingAnimalId
    );
    const myTeamBasePow = myMounted.reduce((s, p) => s + getMountPow(p, 'attacker'), 0);

    let bestAssault: { teamId: typeof player.teamId; edge: number; topEnemyPow: number } | null = null;
    for (const cand of assaultCandidates) {
      const enemies = state.players.filter(
        (p) => p.teamId === cand.teamId && !p.bankrupt && p.jailTurnsLeft === 0 && p.ridingAnimalId
      );
      const enemyPows = enemies.map((e) => getMountPow(e, 'defender'));
      const enemyTeamPow =
        cand.format === '2v2'
          ? enemyPows.reduce((s, v) => s + v, 0)
          : Math.max(0, ...enemyPows);
      const mySoloFighter = myMounted.find((p) => p.id === player.id) ?? myMounted[0];
      const myPow =
        cand.format === '2v2'
          ? myTeamBasePow + cand.bonus
          : (mySoloFighter ? getMountPow(mySoloFighter, 'attacker') : 0) + cand.bonus;
      const edge = myPow - enemyTeamPow;
      const topEnemyPow = Math.max(0, ...enemyPows);
      if (edge >= 80 && topEnemyPow >= 300) {
        if (!bestAssault || edge > bestAssault.edge) {
          bestAssault = { teamId: cand.teamId, edge, topEnemyPow };
        }
      }
    }
    if (bestAssault) {
      return {
        type: 'USE_TEAM_BOND_ULTIMATE',
        kind: 'assault',
        targetTeamId: bestAssault.teamId,
      };
    }

    const dividend = calcTeamBondDividend(player.teamId, state.players);
    const ally = state.players.find(
      (p) => p.id !== player.id && p.teamId === player.teamId && !p.bankrupt
    );
    const minTeamCash = ally ? Math.min(player.cash, ally.cash) : player.cash;
    if (dividend.totalAmount >= 750 || (minTeamCash < 600 && dividend.totalAmount >= 500)) {
      return { type: 'USE_TEAM_BOND_ULTIMATE', kind: 'dividend' };
    }

    const enemyAnimals = state.players
      .filter((p) => !p.bankrupt && p.teamId !== player.teamId)
      .reduce((sum, p) => sum + p.animals.length, 0);
    if (!tb.aegisActive && enemyAnimals >= 6) {
      return { type: 'USE_TEAM_BOND_ULTIMATE', kind: 'aegis' };
    }

    if (dividend.totalAmount >= 650) {
      return { type: 'USE_TEAM_BOND_ULTIMATE', kind: 'dividend' };
    }
    if (!tb.aegisActive) {
      return { type: 'USE_TEAM_BOND_ULTIMATE', kind: 'aegis' };
    }
    return { type: 'USE_TEAM_BOND_ULTIMATE', kind: 'dividend' };
  }
}
