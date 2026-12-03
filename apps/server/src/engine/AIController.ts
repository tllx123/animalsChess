import {
  ECOSYSTEM_SYNERGY_THRESHOLD,
  MAP_NODE_MAP,
  START_CORNERS,
  calcWeatherDuelPowerBonus,
  calcWeatherMoveDelta,
  evaluateDebtSellOptions,
  getAnimalDef,
  getPendingActorId,
  getPlayerBiomeCounts,
  type GameActionPayload,
  type GameState,
  type MapNode,
  type PlayerState,
  type StrategyCardKind,
} from '@animal-monopoly/shared';

export class AIController {
  /**
   * 为当前处于操作状态的 AI 玩家决定下一步合法指令
   */
  public decideAction(state: GameState): GameActionPayload | null {
    if (state.phase === 'GAME_OVER') return null;

    const actorId = getPendingActorId(state);
    const currentPlayer = state.players.find((p) => p.id === actorId);
    if (!currentPlayer || (!currentPlayer.isAI && !currentPlayer.autoManaged) || currentPlayer.bankrupt) {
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

      case 'WAIT_ROLL': {
        const stratAction = this.maybeUseStrategyCard(state, currentPlayer);
        if (stratAction) return stratAction;
        return { type: 'ROLL_DICE' };
      }

      case 'JAIL_TURN': {
        const pending = state.pendingAction;
        if (pending?.type !== 'JAIL_TURN') return null;
        if (pending.hasOwnCard) {
          return { type: 'JAIL_DECISION', choice: 'use_own' };
        }
        // AI 若资金宽裕（留足 300 缓冲后能买出狱券），向尚未拒绝过的持有者请求购买
        const declined = pending.declinedSellerIds ?? [];
        const availableSellers = pending.sellers.filter((s) => !declined.includes(s.playerId));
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

      case 'FORK_CHOICE':
        return { type: 'ROLL_FORK_DICE' };

      case 'BUY_PROMPT': {
        const pending = state.pendingAction;
        if (pending?.type !== 'BUY_PROMPT') return null;
        const personality = currentPlayer.aiPersonality ?? 'steady';
        const nearWin = currentPlayer.animals.length >= state.config.winAnimalCount - 2;
        const canHalf = Boolean(pending.hasHalfCoupon && pending.halfPrice !== undefined);
        const halfPrice = pending.halfPrice ?? Math.floor(pending.price * 0.5);

        // 若开启生态羁绊，判断是否能凑齐 3 只套装或卡断对手即将成型的套装
        let synergyStrategic = false;
        if (state.config.ecosystemSynergy) {
          const animalBiome = getAnimalDef(pending.animalId).biome;
          const myCount = getPlayerBiomeCounts(currentPlayer.animals)[animalBiome];
          const rivalNearlySet = state.players.some(
            (p) =>
              p.id !== currentPlayer.id &&
              !p.bankrupt &&
              getPlayerBiomeCounts(p.animals)[animalBiome] === ECOSYSTEM_SYNERGY_THRESHOLD - 1
          );
          synergyStrategic = myCount >= ECOSYSTEM_SYNERGY_THRESHOLD - 1 || rivalNearlySet;
        }

        // 三种 AI 人格区分买地安全垫：囤地型极度积极(60)，猎杀型猛兽敢拼(80/200)，稳健型高现金保护(400)
        const baseFloor =
          personality === 'hoarder'
            ? 60
            : personality === 'hunter'
              ? pending.price >= 700
                ? 80
                : 200
              : 400;
        const cashFloor = synergyStrategic ? Math.min(baseFloor, 90) : baseFloor;

        // 若有半价券：稳健型要求 >=700 才舍得交券；囤地/猎杀型 >=550 或买不起原价就用
        if (canHalf) {
          const canBuyFull = currentPlayer.cash >= pending.price;
          const canBuyHalf = currentPlayer.cash >= halfPrice;
          if (!canBuyHalf) {
            return { type: 'BUY_DECISION', buy: false };
          }
          const couponMinPrice = personality === 'steady' ? 700 : 550;
          const worthUsingCoupon =
            pending.price >= couponMinPrice ||
            !canBuyFull ||
            (nearWin && currentPlayer.cash - pending.price < 200);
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
        const personality = currentPlayer.aiPersonality ?? 'steady';
        const winnable = pending.candidates
          .filter((c) => pending.myAttack > c.attack)
          .sort((a, b) => b.attack - a.attack);

        if (winnable.length > 0) {
          return { type: 'STAR_RED_CHOOSE', targetPlayerId: winnable[0].playerId };
        }

        // 若启用拼点波动：猎杀型敢搏差距 <=250 的大怪；囤地型 <=150；稳健型 <=50
        if (state.config.redStarDuelDice) {
          const gambleGap = personality === 'hunter' ? 250 : personality === 'steady' ? 50 : 150;
          const gambleTargets = pending.candidates
            .filter((c) => c.attack - pending.myAttack <= gambleGap)
            .sort((a, b) => b.attack - a.attack);
          if (gambleTargets.length > 0) {
            return { type: 'STAR_RED_CHOOSE', targetPlayerId: gambleTargets[0].playerId };
          }
        }

        const tie = pending.candidates.find((c) => pending.myAttack === c.attack);
        if (tie) {
          return { type: 'STAR_RED_CHOOSE', targetPlayerId: tie.playerId };
        }

        const weakest = [...pending.candidates].sort((a, b) => a.attack - b.attack)[0];
        return { type: 'STAR_RED_CHOOSE', targetPlayerId: weakest.playerId };
      }

      case 'STAR_RED_DUEL_ROLL':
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
        // 挑选综合攻击力（含当前天气决斗加成与机动加成）最高的那只骑行
        const weatherId = state.config.ecoWeather ? state.ecoWeather?.currentId : null;
        const best = [...pending.animals].sort((a, b) => {
          const defA = getAnimalDef(a.animalId);
          const defB = getAnimalDef(b.animalId);
          const scoreA =
            defA.attack +
            a.bonusAttack +
            calcWeatherDuelPowerBonus(defA.tags, 'attacker', weatherId) +
            calcWeatherMoveDelta(defA.tags, 5, weatherId).delta * 60;
          const scoreB =
            defB.attack +
            b.bonusAttack +
            calcWeatherDuelPowerBonus(defB.tags, 'attacker', weatherId) +
            calcWeatherMoveDelta(defB.tags, 5, weatherId).delta * 60;
          return scoreB - scoreA;
        })[0];
        return { type: 'STAR_BLACK_CHOOSE', animalInstanceId: best.instanceId };
      }

      case 'CHANCE_DRAW':
        return { type: 'CHANCE_DRAW' };

      case 'CHANCE_DISPLAY': {
        const pending = state.pendingAction;
        if (pending?.type === 'CHANCE_DISPLAY' && pending.pendingStrategyCard) {
          const newKind = pending.pendingStrategyCard;
          const hand = currentPlayer.strategyCards ?? [];
          const scoreCard = (k: StrategyCardKind): number => {
            switch (k) {
              case 'remote_dice':
                return 95;
              case 'duel_challenge':
                return 90;
              case 'swap_position':
                return 84;
              case 'slow_curse':
                return 80;
              case 'power_rage':
                return 74;
              case 'toll_boost':
                return 72;
              case 'double_dice':
                return 68;
              case 'nudge_step':
                return 60;
            }
          };
          if (hand.length > 0) {
            let worstIdx = 0;
            let worstScore = Infinity;
            hand.forEach((k, idx) => {
              const dupPenalty = hand.filter((x) => x === k).length > 1 ? 8 : 0;
              const s = scoreCard(k) - dupPenalty;
              if (s < worstScore) {
                worstScore = s;
                worstIdx = idx;
              }
            });
            const newDupPenalty = hand.includes(newKind) ? 6 : 0;
            const newScore = scoreCard(newKind) - newDupPenalty;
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
        const currentCounts = getPlayerBiomeCounts(currentPlayer.animals);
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

        const needToWin = Math.max(0, state.config.winAnimalCount - currentPlayer.animals.length);
        const safetyFloor =
          personality === 'hoarder' ? 150 : personality === 'hunter' ? 250 : 450;

        const chosenTileIds: string[] = [];
        let remainingCash = currentPlayer.cash;

        for (const item of scored) {
          if (remainingCash < item.buybackPrice) continue;
          const willWinNow = chosenTileIds.length + 1 >= needToWin;
          const def = getAnimalDef(item.animalId);
          const nearWin = chosenTileIds.length + currentPlayer.animals.length >= state.config.winAnimalCount - 2;
          const floor = willWinNow ? 0 : nearWin ? 80 : safetyFloor;
          const worthIt =
            willWinNow ||
            nearWin ||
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

      case 'DEBT_SETTLE': {
        if (currentPlayer.animals.length === 0) {
          return { type: 'DEBT_DECLARE_BANKRUPT' };
        }
        // 使用增强版 15 步威胁与保留价值评估：优先卖掉踩中率最低且非核心羁绊/主力的动物
        const ranked = evaluateDebtSellOptions(state, currentPlayer);
        return { type: 'DEBT_SELL_ANIMAL', animalInstanceId: ranked[0].instanceId };
      }

      default:
        return null;
    }
  }

  /**
   * 评估在投骰前是否值得打出 1 张主动策略手牌
   */
  private maybeUseStrategyCard(state: GameState, player: PlayerState): GameActionPayload | null {
    if (!state.config.strategyCards || player.usedStrategyCardThisTurn) return null;
    const hand = player.strategyCards ?? [];
    if (hand.length === 0) return null;

    const nodeMap = new Map<string, MapNode>(
      (state.mapNodes ?? Object.values(MAP_NODE_MAP)).map((n) => [n.id, n])
    );

    const scoreStepTarget = (steps: number): number => {
      let curId = player.position;
      for (let i = 0; i < steps; i++) {
        const node = nodeMap.get(curId);
        const nxt = node?.next[0];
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
      return getAnimalDef(m.animalId).attack + m.bonusAttack + (p.tempAttackBoost ?? 0);
    };

    // 1. 遥控命运骰：若前方 1..6 格有明显高收益落点（>=120分），直接精准发射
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
        (p) => p.id !== player.id && !p.bankrupt && p.jailTurnsLeft === 0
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

    // 3. 擂台战帖卡：自身战力可稳压（或拼点占优）某位拥有坐骑的对手时直接开战
    if (hand.includes('duel_challenge') && player.ridingAnimalId) {
      const myPow = getEffPower(player);
      const margin = state.config.redStarDuelDice ? 100 : 1;
      const target = state.players
        .filter((p) => p.id !== player.id && !p.bankrupt && p.jailTurnsLeft === 0 && p.ridingAnimalId)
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

    // 4. 寒冰拖步咒：贴给未受诅咒且最具威胁的活跃对手
    if (hand.includes('slow_curse')) {
      const threat = state.players
        .filter((p) => p.id !== player.id && !p.bankrupt && !p.tempSlowCurse && p.jailTurnsLeft === 0)
        .sort((a, b) => b.animals.length - a.animals.length || b.cash - a.cash)[0];
      if (threat) {
        return { type: 'USE_STRATEGY_CARD', cardKind: 'slow_curse', targetPlayerId: threat.id };
      }
    }

    // 5. 领地暴击印：手头至少 2 只动物即开启收租增幅
    if (hand.includes('toll_boost') && player.animals.length >= 2) {
      return { type: 'USE_STRATEGY_CARD', cardKind: 'toll_boost' };
    }

    // 6. 临时狂暴药水：自身骑行着动物时开启加攻
    if (hand.includes('power_rage') && player.ridingAnimalId) {
      return { type: 'USE_STRATEGY_CARD', cardKind: 'power_rage' };
    }

    // 7. 双骰狂飙 / 精确微调：前方高危格多用双骰飞跃，否则适当微调方向
    if (hand.includes('double_dice') && !player.tempSlowCurse) {
      const badCount = [1, 2, 3, 4, 5, 6].filter((s) => scoreStepTarget(s) <= -150).length;
      if (badCount >= 2 || player.cash >= 1800) {
        return { type: 'USE_STRATEGY_CARD', cardKind: 'double_dice' };
      }
    }

    if (hand.includes('nudge_step')) {
      const avgPlus =
        [2, 3, 4, 5, 6, 7].reduce((sum, s) => sum + scoreStepTarget(s), 0) / 6;
      const avgMinus =
        [1, 1, 2, 3, 4, 5].reduce((sum, s) => sum + scoreStepTarget(s), 0) / 6;
      return {
        type: 'USE_STRATEGY_CARD',
        cardKind: 'nudge_step',
        stepDelta: avgPlus >= avgMinus ? 1 : -1,
      };
    }

    return null;
  }
}
