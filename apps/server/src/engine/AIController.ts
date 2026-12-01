import {
  ECOSYSTEM_SYNERGY_THRESHOLD,
  START_CORNERS,
  getAnimalDef,
  getPendingActorId,
  getPlayerBiomeCounts,
  type GameActionPayload,
  type GameState,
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

      case 'WAIT_ROLL':
        return { type: 'ROLL_DICE' };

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
        // 若买家快凑齐动物获胜，或自己只有 1 张券且身家充裕而对方动物不少，倾向拒绝以拖住对手；否则欣然赚取金币
        const buyerNearWin = Boolean(buyer && buyer.animals.length >= state.config.winAnimalCount - 1);
        const keepForSelf =
          currentPlayer.jailFreeCards <= 1 &&
          currentPlayer.cash >= 1600 &&
          Boolean(buyer && buyer.animals.length >= currentPlayer.animals.length);
        return { type: 'JAIL_PASS_RESPONSE', accept: !(buyerNearWin || keepForSelf) };
      }

      case 'FORK_CHOICE':
        return { type: 'ROLL_FORK_DICE' };

      case 'BUY_PROMPT': {
        const pending = state.pendingAction;
        if (pending?.type !== 'BUY_PROMPT') return null;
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
        const cashFloor = synergyStrategic ? 90 : 180;

        // 若有半价券：动物原价 >= 600 或原价买不起但半价买得起，优先使用半价券；否则保留券原价买
        if (canHalf) {
          const canBuyFull = currentPlayer.cash >= pending.price;
          const canBuyHalf = currentPlayer.cash >= halfPrice;
          if (!canBuyHalf) {
            return { type: 'BUY_DECISION', buy: false };
          }
          const worthUsingCoupon =
            pending.price >= 600 ||
            !canBuyFull ||
            (nearWin && currentPlayer.cash - pending.price < 200);
          if (worthUsingCoupon) {
            const shouldBuyHalf =
              nearWin || currentPlayer.cash - halfPrice >= (synergyStrategic ? 80 : 150) || currentPlayer.animals.length === 0;
            return { type: 'BUY_DECISION', buy: shouldBuyHalf, useHalfCoupon: true };
          }
          const shouldBuyFull =
            nearWin || currentPlayer.cash - pending.price >= cashFloor || currentPlayer.animals.length === 0;
          return { type: 'BUY_DECISION', buy: shouldBuyFull, useHalfCoupon: false };
        }

        if (currentPlayer.cash < pending.price) {
          return { type: 'BUY_DECISION', buy: false };
        }
        // AI 策略：只要买完还能留出缓冲（或只差 <=2 只就能赢 / 凑生态套装）就果断买
        const remainAfterBuy = currentPlayer.cash - pending.price;
        const shouldBuy = nearWin || remainAfterBuy >= cashFloor || currentPlayer.animals.length === 0;
        return { type: 'BUY_DECISION', buy: shouldBuy };
      }

      case 'TOLL_CHOICE': {
        const pending = state.pendingAction;
        if (pending?.type !== 'TOLL_CHOICE') return null;
        // 过路费 >= 400，或现金不够交过路费、或付完后现金低于 350 时，果断使用免路费券
        const useFree =
          pending.toll >= 400 ||
          currentPlayer.cash < pending.toll ||
          currentPlayer.cash - pending.toll < 350;
        return { type: 'TOLL_DECISION', useFreeToll: useFree };
      }

      case 'STAR_RED_SELECT': {
        const pending = state.pendingAction;
        if (pending?.type !== 'STAR_RED_SELECT') return null;
        const winnable = pending.candidates
          .filter((c) => pending.myAttack > c.attack)
          .sort((a, b) => b.attack - a.attack);

        if (winnable.length > 0) {
          return { type: 'STAR_RED_CHOOSE', targetPlayerId: winnable[0].playerId };
        }

        // 若启用拼点波动：没有稳赢对象时，敢于挑战差距 <= 150 的更高战力对手搏爆冷反杀
        if (state.config.redStarDuelDice) {
          const gambleTargets = pending.candidates
            .filter((c) => c.attack - pending.myAttack <= 150)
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
        // 挑选综合攻击力最高的那只骑行
        const best = [...pending.animals].sort((a, b) => {
          const pa = getAnimalDef(a.animalId).attack + a.bonusAttack;
          const pb = getAnimalDef(b.animalId).attack + b.bonusAttack;
          return pb - pa;
        })[0];
        return { type: 'STAR_BLACK_CHOOSE', animalInstanceId: best.instanceId };
      }

      case 'CHANCE_DRAW':
        return { type: 'CHANCE_DRAW' };

      case 'CHANCE_DISPLAY':
        return { type: 'CHANCE_CONFIRM' };

      case 'CHANCE_TARGET_SELECT': {
        const pending = state.pendingAction;
        if (pending?.type !== 'CHANCE_TARGET_SELECT' || pending.candidates.length === 0) return null;
        if (pending.targetKind === 'swap_riding') {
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

      case 'DEBT_SETTLE': {
        if (currentPlayer.animals.length === 0) {
          return { type: 'DEBT_DECLARE_BANKRUPT' };
        }
        // 优先卖掉非当前骑行、且价值较低的动物；实在不行再卖骑行动物
        const sorted = [...currentPlayer.animals].sort((a, b) => {
          const aRiding = a.instanceId === currentPlayer.ridingAnimalId ? 1 : 0;
          const bRiding = b.instanceId === currentPlayer.ridingAnimalId ? 1 : 0;
          if (aRiding !== bRiding) return aRiding - bRiding;
          const pa = getAnimalDef(a.animalId).attack + a.bonusAttack;
          const pb = getAnimalDef(b.animalId).attack + b.bonusAttack;
          return pa - pb;
        });
        return { type: 'DEBT_SELL_ANIMAL', animalInstanceId: sorted[0].instanceId };
      }

      default:
        return null;
    }
  }
}
