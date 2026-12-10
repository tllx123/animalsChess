import { describe, expect, it } from 'vitest';
import {
  ANIMALS,
  ASTROLOGER_DUEL_ATK_PENALTY,
  ASTROLOGER_STAR_ALLY_CASH,
  BOSS_FACTION_META,
  BOSS_HUNT_CRACK_ALLY_ATK_BONUS,
  BOSS_HUNT_CRACK_BOUNTY_PER_ALLY,
  BOSS_HUNT_DICE_MULTIPLIER,
  BOSS_HUNT_HAND_LIMIT,
  BOSS_HUNT_MOUNT_POOL,
  BOSS_HUNT_WEAKEN_PENALTY,
  CHANCE_CARDS,
  ECO_WEATHER_LIST,
  ECO_WEATHER_TOLL_CAP,
  GAME_CONFIG_PRESETS,
  HARDCORE_CHANCE_CARDS,
  JAIL_NODE_ID,
  JAIL_NODE_IDS,
  SOUTH_JAIL_NODE_ID,
  MAP_NODES,
  MAP_NODE_MAP,
  STRATEGY_CHANCE_CARDS,
  STRATEGY_HAND_LIMIT,
  STRATEGIST_ALLY_NULLIFY_BONUS_CASH,
  STRATEGIST_FIRST_SUPPLY_ROUND,
  STRATEGIST_SUPPLY_COOLDOWN,
  TAG_LABELS,
  TEAM_ASTROLOGER_SKILL_COOLDOWN,
  TEAM_BOND_AEGIS_EMPTY_REFUND,
  TEAM_BOND_ASSAULT_BONUS_1V1,
  TEAM_BOND_ASSAULT_BONUS_2V2,
  TEAM_BOND_ASSAULT_FAIL_REFUND,
  TEAM_BOND_DIVIDEND_CAP,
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
  TEAM_BOND_GAIN_LAND_START,
  TEAM_BOND_GAIN_PASS_START,
  TEAM_BOND_GAIN_REVIVE,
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
  TEAM_COURIER_SKILL_COOLDOWN,
  TEAM_DUEL_CHANCE_CARDS,
  TEAM_REVIVE_COST,
  TEAM_REVIVE_START_CASH,
  TEAM_ROLE_PICK_POOL_SIZE,
  TEAM_SHARED_WALLET_REVIVE_COST,
  TEAM_SCOUT_SKILL_COOLDOWN,
  TEAM_TINKER_SKILL_COOLDOWN,
  TEAM_TYCOON_ALLY_SUPPLY,
  TINKER_BOUNTY_CASH,
  WHEEL_CENTER_X,
  WHEEL_CENTER_Y,
  WORD_SETS,
  calcAuctionStartPrice,
  calcBankruptBuybackAnimalCap,
  calcBankruptBuybackQuote,
  calcBossStartingCash,
  calcDefense,
  calcEffectiveAnimalToll,
  calcDiscountedBuyPrice,
  calcTeamBondDividend,
  calcWeatherBuyDiscountPrice,
  calcWeatherDuelPowerBonus,
  getWeatherDuelBonusBreakdown,
  calcWeatherMoveDelta,
  calcWeatherPassStartBonus,
  calcWeatherPayerTollDiscount,
  calcWeatherTollAdjust,
  calcWeatherTollOwnerSubsidy,
  hasWeatherSlipImmunity,
  hasWeatherWindImmunity,
  evaluateDebtSellOptions,
  evaluateWordCoopPlan,
  findNearestAnimalTile,
  findStarTargetFromNeighborPlayer,
  getAnimalDef,
  getAvailableWordCoopOptions,
  getBossAllianceTeamMeta,
  getBossHuntScaleConfig,
  getPendingActorId,
  getPlayerSellRefundRate,
  getPlayerStrategyHandLimit,
  groupRankingsByBossFaction,
  getTeamBondAssaultCandidates,
  getTerritoryColor,
  groupRankingsByTeam,
  isTeamAegisActive,
  pickChanceCardByMode,
  resolveChanceWheelCategory,
  sanitizeGameConfig,
  splitFateBondGain,
  splitFateBondPay,
  type GameState,
  type LobbyPlayerSlot,
  type TeamId,
  type TeamRoleId,
} from '@animal-monopoly/shared';
import { DEFAULT_GAME_CONFIG, GameEngine } from '../GameEngine.js';
import { AIController } from '../AIController.js';

function makeSlots(count: number): LobbyPlayerSlot[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `p${idx + 1}`,
    name: `玩家${idx + 1}`,
    avatarEmoji: '🦊',
    color: '#E11D48',
    isAI: true,
    isLocalHuman: false,
    socketId: null,
    ready: true,
    connected: true,
  }));
}

function fixedRng(values: number[]): () => number {
  let i = 0;
  return () => {
    const val = values[i % values.length];
    i += 1;
    return val;
  };
}

/** 适配固定组队随机抽 6 选职业测试：若目标职业恰好未被本次洗牌抽中且未被队友选走，将其换入待选列表首槽后认领 */
function pickRoleForTest(
  engine: GameEngine,
  state: GameState,
  playerId: string,
  roleId: TeamRoleId
): void {
  const pending = state.pendingAction;
  if (
    pending?.type === 'TEAM_ROLE_PICK' &&
    pending.playerId === playerId &&
    !pending.takenRoles.includes(roleId) &&
    !pending.availableRoles.includes(roleId)
  ) {
    pending.availableRoles[0] = roleId;
  }
  engine.applyAction(state, playerId, { type: 'PICK_TEAM_ROLE', roleId });
}

describe('动物图鉴与大地图基础校验', () => {
  it('应包含至少 110 种唯一动物且名称不重复、攻防满足 攻击-200 或减半规则', () => {
    expect(ANIMALS.length).toBeGreaterThanOrEqual(110);
    const ids = new Set(ANIMALS.map((a) => a.id));
    const names = new Set(ANIMALS.map((a) => a.name));
    expect(ids.size).toBe(ANIMALS.length);
    expect(names.size).toBe(ANIMALS.length);
    for (const a of ANIMALS) {
      expect(a.attack).toBeGreaterThan(0);
      expect(a.defense).toBeGreaterThanOrEqual(0);
      expect(a.defense).toBe(calcDefense(a.attack));
      expect(a.tags.length).toBeGreaterThan(0);
    }

    expect(calcDefense(600)).toBe(400);
    expect(calcDefense(400)).toBe(200);
    expect(calcDefense(300)).toBe(150);
    expect(calcDefense(200)).toBe(100);
    expect(calcDefense(100)).toBe(50);
    expect(calcDefense(50)).toBe(0);
  });

  it('大地图应全部连通且黄星蓝星全图仅各有1个', () => {
    expect(MAP_NODES.length).toBeGreaterThanOrEqual(95);

    const starCounts: Record<string, number> = { red: 0, green: 0, blue: 0, yellow: 0, black: 0 };
    for (const n of MAP_NODES) {
      expect(n.next.length).toBeGreaterThan(0);
      expect(
        n.prev.length > 0 || MAP_NODES.some((src) => src.loopExitTargetId === n.id)
      ).toBe(true);
      if (n.type === 'star' && n.starColor) {
        starCounts[n.starColor] += 1;
      }
      for (const nxt of n.next) {
        expect(MAP_NODE_MAP[nxt].prev).toContain(n.id);
      }
    }

    expect(starCounts.blue).toBe(1);
    expect(starCounts.yellow).toBe(1);
    expect(starCounts.red).toBe(5);
    expect(starCounts.green).toBeGreaterThanOrEqual(1);
    expect(starCounts.green).toBeLessThanOrEqual(3);
    expect(starCounts.black).toBe(5);
  });
});

const FIXED_START_CFG = {
  ...DEFAULT_GAME_CONFIG,
  randomStartCorner: false,
  dynamicMap: false,
  randomTurnOrder: false,
};

describe('GameEngine 核心规则引擎', () => {
  it('开局四角掷骰选角：1-4点直接分配对应角，5-6点自由自选，全员落位后进入第1回合', () => {
    const setupEngine = new GameEngine();
    const state = setupEngine.createInitialGameState('CORNER_TEST', makeSlots(3), {
      ...DEFAULT_GAME_CONFIG,
      randomTurnOrder: false,
      dynamicMap: false,
    });
    expect(state.phase).toBe('START_CORNER_ROLL');
    expect(state.round).toBe(0);

    // p1 投 2 点 (0.2 -> floor(0.2*6)+1 = 2) -> 直接分配到西北角 seg_forest_14
    const engine2 = new GameEngine(fixedRng([0.2]));
    engine2.applyAction(state, 'p1', { type: 'ROLL_START_CORNER' });
    expect(state.players[0].homeCornerId).toBe('seg_forest_14');
    expect(state.players[0].position).toBe('seg_forest_14');
    expect(state.lastStep?.startCornerDiceValue).toBe(2);
    expect(state.currentPlayerIndex).toBe(1);
    expect(state.phase).toBe('START_CORNER_ROLL');

    // p2 投 6 点 (0.95 -> 6) -> 进入 START_CORNER_PICK 自选角，选东北角 seg_mount_6
    const engine6 = new GameEngine(fixedRng([0.95]));
    engine6.applyAction(state, 'p2', { type: 'ROLL_START_CORNER' });
    expect(state.phase).toBe('START_CORNER_PICK');
    engine6.applyAction(state, 'p2', { type: 'PICK_START_CORNER', cornerNodeId: 'seg_mount_6' });
    expect(state.players[1].homeCornerId).toBe('seg_mount_6');
    expect(state.players[1].position).toBe('seg_mount_6');
    expect(state.currentPlayerIndex).toBe(2);

    // p3 投 4 点 (0.55 -> 4) -> 直接分配东南角 branch_b2_7，全员选完进入第 1 回合
    const engine4 = new GameEngine(fixedRng([0.55]));
    engine4.applyAction(state, 'p3', { type: 'ROLL_START_CORNER' });
    expect(state.players[2].homeCornerId).toBe('branch_b2_7');
    expect(state.round).toBe(1);
    expect(state.currentPlayerIndex).toBe(0);
    expect(state.phase).toBe('WAIT_ROLL');

    // p1 经过自己的西北角起点时领补贴 +500；路过别人的起点不领
    state.players[0].position = 'seg_forest_13';
    const cashBefore = state.players[0].cash;
    const engineStep2 = new GameEngine(fixedRng([0.2])); // 投 2 点走 seg_forest_14(自己起点) -> n_fork_a(剩0)
    engineStep2.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.players[0].cash).toBe(cashBefore + DEFAULT_GAME_CONFIG.passStartBonus);
  });

  it('购买动物扣攻击力价格、首次购买自动骑行，他人踩到付防守价格', () => {
    // 投出 1 点走到 seg_forest_1
    const engine = new GameEngine(fixedRng([0.01]));
    const state = engine.createInitialGameState('TEST1', makeSlots(2), FIXED_START_CFG);
    const tileId = 'seg_forest_1';
    const animal = getAnimalDef(state.board[tileId].animalId!);

    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('BUY_PROMPT');
    expect(state.players[0].position).toBe(tileId);

    engine.applyAction(state, 'p1', { type: 'BUY_DECISION', buy: true });
    expect(state.players[0].cash).toBe(DEFAULT_GAME_CONFIG.startingCash - animal.attack);
    expect(state.recentCashChanges?.linkedActionSeq).toBeUndefined();
    expect(state.recentCashChanges?.items[0].delta).toBe(-animal.attack);
    expect(state.recentCashChanges?.items[0].reason).toContain('收服');
    expect(state.players[0].animals).toHaveLength(1);
    expect(state.players[0].ridingAnimalId).toBe(state.players[0].animals[0].instanceId);
    expect(state.board[tileId].ownerId).toBe('p1');

    // 轮到 p2 投出 1 点踩同一格，需付防守价（且绑定该次走步 actionSeq 的资金流水）
    engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    expect(state.players[1].cash).toBe(DEFAULT_GAME_CONFIG.startingCash - animal.defense);
    expect(state.players[0].cash).toBe(DEFAULT_GAME_CONFIG.startingCash - animal.attack + animal.defense);
    if (animal.defense > 0) {
      expect(state.recentCashChanges?.linkedActionSeq).toBe(state.lastStep?.actionSeq);
      expect(state.recentCashChanges?.items.some((i) => i.playerId === 'p2' && i.delta === -animal.defense)).toBe(true);
      expect(state.recentCashChanges?.items.some((i) => i.playerId === 'p1' && i.delta === animal.defense)).toBe(true);
      expect(state.lastStep?.tollEvent?.payerId).toBe('p2');
      expect(state.lastStep?.tollEvent?.ownerId).toBe('p1');
      expect(state.lastStep?.tollEvent?.animalId).toBe(animal.id);
      expect(state.lastStep?.tollEvent?.amount).toBe(animal.defense);
    }
  });

  it('红星战斗：胜者夺取败者骑行动物；败者失去骑行后置空不自动切换；平局直接无事发生', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const state = engine.createInitialGameState('TEST2', makeSlots(2), FIXED_START_CFG);

    // 给 p1 安排 1 只高攻狮子；给 p2 安排 2 只动物，其中当前骑行是猫
    state.board['seg_forest_1'].animalId = 'm_lion'; // 1350
    state.board['seg_forest_1'].ownerId = 'p1';
    state.players[0].animals.push({
      instanceId: 'a_p1',
      animalId: 'm_lion',
      tileId: 'seg_forest_1',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    state.players[0].ridingAnimalId = 'a_p1';

    state.board['seg_forest_2'].animalId = 'm_cat'; // 380
    state.board['seg_forest_2'].ownerId = 'p2';
    state.board['seg_forest_4'].animalId = 'm_tiger'; // 1420
    state.board['seg_forest_4'].ownerId = 'p2';
    state.players[1].animals.push(
      {
        instanceId: 'a_p2_cat',
        animalId: 'm_cat',
        tileId: 'seg_forest_2',
        bonusAttack: 0,
        acquiredRound: 1,
      },
      {
        instanceId: 'a_p2_tiger',
        animalId: 'm_tiger',
        tileId: 'seg_forest_4',
        bonusAttack: 0,
        acquiredRound: 1,
      }
    );
    state.players[1].ridingAnimalId = 'a_p2_cat';

    // 让 p1 站在红星前 1 格并投 1 点踩红星
    state.players[0].position = 'branch_a2_3';
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('STAR_RED_SELECT');

    engine.applyAction(state, 'p1', { type: 'STAR_RED_CHOOSE', targetPlayerId: 'p2' });
    expect(state.publicBroadcast?.battleSummary?.attackerId).toBe('p1');
    expect(state.publicBroadcast?.battleSummary?.defenderId).toBe('p2');
    expect(state.publicBroadcast?.battleSummary?.winnerId).toBe('p1');
    expect(state.players[0].animals.map((a) => a.animalId)).toContain('m_cat');
    // p2 还有老虎，但失去骑行的猫之后骑行状态必须为 null（不自动切换成老虎）
    expect(state.players[1].animals).toHaveLength(1);
    expect(state.players[1].ridingAnimalId).toBeNull();

    // 再测平局：让 p2 骑老虎(1180)，给 p2 加绿星强化使其刚好与 p1 狮子(1250)打平
    state.players[1].ridingAnimalId = 'a_p2_tiger';
    state.players[1].animals[0].bonusAttack =
      getAnimalDef('m_lion').attack - getAnimalDef('m_tiger').attack;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'branch_a2_3';

    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('STAR_RED_SELECT');
    engine.applyAction(state, 'p1', { type: 'STAR_RED_CHOOSE', targetPlayerId: 'p2' });
    // 平局直接无事发生，双方均不损失动物
    expect(state.lastStep?.battleSummary?.winnerId).toBeNull();
    expect(state.players[0].animals).toHaveLength(2);
    expect(state.players[1].animals).toHaveLength(1);
    expect(state.players[1].ridingAnimalId).toBe('a_p2_tiger');
  });

  it('蓝星与黄星：先找前方/后方玩家，再从该玩家位置向前/后逐格找最近动物，已是己方则无事发生', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const state = engine.createInitialGameState('TEST3', makeSlots(2), FIXED_START_CFG);

    // 1) 蓝星测试：p1 踩 branch_b1_5，前方对手 p2 站在 branch_b1_8(chance)，从 p2 向前最近动物应为 branch_b1_9（而非 p1 自己面前的 branch_b1_6）
    state.players[1].position = 'branch_b1_8';
    const blueNearestFromP2 = findNearestAnimalTile(state.board, 'branch_b1_8', 'forward')!;
    expect(blueNearestFromP2).toBe('branch_b1_9');

    state.board[blueNearestFromP2].ownerId = 'p2';
    state.players[1].animals.push({
      instanceId: 'a_b2',
      animalId: state.board[blueNearestFromP2].animalId!,
      tileId: blueNearestFromP2,
      bonusAttack: 0,
      acquiredRound: 1,
    });
    state.players[1].ridingAnimalId = 'a_b2';

    state.players[0].position = 'branch_b1_4';
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' }); // 走 1 步进 branch_b1_5 蓝星
    expect(state.phase).toBe('STAR_BLUE_CONFIRM');
    expect(state.lastStep?.starScan?.refPlayerId).toBe('p2');
    expect(state.lastStep?.starScan?.targetTileId).toBe('branch_b1_9');
    expect(state.pendingAction?.type === 'STAR_BLUE_CONFIRM' && state.pendingAction.isOwnAnimal).toBe(false);

    engine.applyAction(state, 'p1', { type: 'STAR_BLUE_CONFIRM' });
    expect(state.board[blueNearestFromP2].ownerId).toBe('p1');
    expect(state.players[1].ridingAnimalId).toBeNull();
    expect(state.publicBroadcast?.stealAnimalSummary).toEqual(
      expect.objectContaining({
        starColor: 'blue',
        animalId: state.board[blueNearestFromP2].animalId,
        victimId: 'p2',
        victimName: '玩家2',
        paidPrice: 0,
      })
    );

    // 2) 若再次踩蓝星且目标格已属于自己（p1），则无事发生
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'branch_b1_4';
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('STAR_BLUE_CONFIRM');
    expect(state.pendingAction?.type === 'STAR_BLUE_CONFIRM' && state.pendingAction.isOwnAnimal).toBe(true);
    engine.applyAction(state, 'p1', { type: 'STAR_BLUE_CONFIRM' });
    expect(state.players[0].animals).toHaveLength(1);

    // 3) 黄星测试：p1 踩 branch_c1_5，后方对手 p2 站在 branch_c1_3(chance)，从 p2 向后最近动物应为 branch_c1_2（而非 p1 身后的 branch_c1_4）
    state.players[1].position = 'branch_c1_3';
    const yellowNearestFromP2 = findNearestAnimalTile(state.board, 'branch_c1_3', 'backward')!;
    expect(yellowNearestFromP2).toBe('branch_c1_2');
    const yAnimalDef = getAnimalDef(state.board[yellowNearestFromP2].animalId!);
    const halfPrice = Math.floor(yAnimalDef.attack / 2);

    state.board[yellowNearestFromP2].ownerId = 'p2';
    state.players[1].animals.push({
      instanceId: 'a_y2',
      animalId: yAnimalDef.id,
      tileId: yellowNearestFromP2,
      bonusAttack: 0,
      acquiredRound: 1,
    });

    const p1CashBefore = state.players[0].cash;
    const p2CashBefore = state.players[1].cash;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'branch_c1_4';
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' }); // 走 1 步进 branch_c1_5 黄星
    expect(state.phase).toBe('STAR_YELLOW_CONFIRM');
    expect(state.lastStep?.starScan?.refPlayerId).toBe('p2');
    expect(state.lastStep?.starScan?.targetTileId).toBe('branch_c1_2');
    engine.applyAction(state, 'p1', { type: 'STAR_YELLOW_CONFIRM', accept: true });

    expect(state.board[yellowNearestFromP2].ownerId).toBe('p1');
    expect(state.players[0].cash).toBe(p1CashBefore - halfPrice);
    expect(state.players[1].cash).toBe(p2CashBefore + halfPrice);
    expect(state.publicBroadcast?.stealAnimalSummary).toEqual(
      expect.objectContaining({
        starColor: 'yellow',
        animalId: yAnimalDef.id,
        victimId: 'p2',
        victimName: '玩家2',
        paidPrice: halfPrice,
      })
    );
  });

  it('绿星使当前骑行动物攻击力 +200；未骑行时无效；黑星可换乘', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const state = engine.createInitialGameState('TEST4', makeSlots(2), FIXED_START_CFG);

    // 未骑行踩绿星（seg_forest_6）
    state.players[0].position = 'seg_forest_5';
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('WAIT_ROLL'); // 已跳过直接换人

    // 拥有两只动物并骑行第一只时踩绿星
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].animals.push(
      { instanceId: 'x1', animalId: 'm_dog', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'x2', animalId: 'm_tiger', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 }
    );
    state.players[0].ridingAnimalId = 'x1';
    state.players[0].position = 'seg_forest_5';
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.players[0].animals[0].bonusAttack).toBe(200);

    // 踩黑星（seg_mount_5）换乘 x2
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_mount_4';
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('STAR_BLACK_SELECT');
    engine.applyAction(state, 'p1', { type: 'STAR_BLACK_CHOOSE', animalInstanceId: 'x2' });
    expect(state.players[0].ridingAnimalId).toBe('x2');
  });

  it('途中遇到骰子岔路应暂停并投岔路骰选择分支后走完剩余步数', () => {
    // 先用默认随机初始化棋盘，再用精确固定骰子的 engine2 推进回合
    const setupEngine = new GameEngine();
    const state = setupEngine.createInitialGameState('TEST5', makeSlots(2), FIXED_START_CFG);
    state.players[0].position = 'seg_forest_13';

    // 第一次投 3 点（0.4 -> floor(0.4*6)+1 = 3），从 seg_forest_13 走 1 步进 seg_forest_14，第2步进 n_fork_a 触发岔路，剩 1 步
    // 第二次岔路骰投 5 点（0.7 -> 5），应走 branch_a2_1
    const engine = new GameEngine(fixedRng([0.4, 0.7]));
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('FORK_CHOICE');
    expect(state.pendingAction?.type === 'FORK_CHOICE' && state.pendingAction.remainingSteps).toBe(1);

    engine.applyAction(state, 'p1', { type: 'ROLL_FORK_DICE' });
    expect(state.players[0].position).toBe('branch_a2_1');
    expect(state.phase).toBe('BUY_PROMPT');
  });

  it('集齐 10 只动物立刻获胜并按现金+动物买入价总和排名', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const state = engine.createInitialGameState('TEST6', makeSlots(3), FIXED_START_CFG);

    // 给 p1 预置 9 只动物，再买第 10 只
    const animalTiles = MAP_NODES.filter((n) => n.type === 'animal').slice(1, 10);
    animalTiles.forEach((n, idx) => {
      state.board[n.id].ownerId = 'p1';
      state.players[0].animals.push({
        instanceId: `p1_a_${idx}`,
        animalId: state.board[n.id].animalId!,
        tileId: n.id,
        bonusAttack: 0,
        acquiredRound: 1,
      });
    });
    state.players[0].ridingAnimalId = 'p1_a_0';
    state.players[0].cash = 5000;

    // 给 p2 一只高价值动物、p3 纯现金但略低于 p2 总资产
    const whaleAttack = getAnimalDef('m_blue_whale').attack;
    state.board['branch_a1_1'].animalId = 'm_blue_whale';
    state.board['branch_a1_1'].ownerId = 'p2';
    state.players[1].animals.push({
      instanceId: 'p2_w',
      animalId: 'm_blue_whale',
      tileId: 'branch_a1_1',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    state.players[1].cash = 2100; // 总资产 2100 + 1500 = 3600
    state.players[2].cash = 3500; // 总资产 3500

    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' }); // 走1步进 seg_forest_1
    engine.applyAction(state, 'p1', { type: 'BUY_DECISION', buy: true });

    expect(state.phase).toBe('GAME_OVER');
    expect(state.winnerId).toBe('p1');
    expect(state.rankings).toHaveLength(3);
    expect(state.rankings?.[0].playerId).toBe('p1');
    expect(state.rankings?.[1].playerId).toBe('p2');
    expect(state.rankings?.[1].totalAssets).toBe(2100 + whaleAttack);
    expect(state.rankings?.[2].playerId).toBe('p3');
  });

  it('8 人全 AI 完整模拟对局至终局不卡死', () => {
    const engine = new GameEngine();
    const ai = new AIController();
    const state = engine.createInitialGameState('SIM8', makeSlots(8), {
      ...DEFAULT_GAME_CONFIG,
      startingCash: 4000,
      winAnimalCount: 10,
    });
    expect(state.startedAt).toBeGreaterThan(0);

    let steps = 0;
    while (state.phase !== 'GAME_OVER' && steps < 6000) {
      const actorId = getPendingActorId(state)!;
      const action = ai.decideAction(state);
      expect(action).not.toBeNull();
      engine.applyAction(state, actorId, action!);
      steps += 1;
    }

    expect(state.phase).toBe('GAME_OVER');
    expect(state.finishedAt).toBeGreaterThanOrEqual(state.startedAt!);
    expect(state.winnerId).not.toBeNull();
    expect(state.rankings).toHaveLength(8);
  });

  it('现金不足支付过路费进入抵债流程，按 60% 变卖动物可还清，卖光仍不够则破产淘汰', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const state = engine.createInitialGameState('TEST_DEBT', makeSlots(3), FIXED_START_CFG);

    // p1 拥有 seg_forest_1，设成蓝鲸(攻 1800 -> 防守 1600)
    const whaleDef = getAnimalDef('m_blue_whale');
    state.board['seg_forest_1'].animalId = 'm_blue_whale';
    state.board['seg_forest_1'].ownerId = 'p1';
    state.players[0].animals.push({
      instanceId: 'bw1',
      animalId: 'm_blue_whale',
      tileId: 'seg_forest_1',
      bonusAttack: 0,
      acquiredRound: 1,
    });

    // p2 只有 900 现金（不够付 1600），但有 1 只狮子(attack 1350 -> 60% 变卖 810)
    state.players[1].cash = 900;
    state.board['seg_forest_2'].animalId = 'm_lion';
    state.board['seg_forest_2'].ownerId = 'p2';
    state.players[1].animals.push({
      instanceId: 'p2_lion',
      animalId: 'm_lion',
      tileId: 'seg_forest_2',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    state.players[1].ridingAnimalId = 'p2_lion';

    // p2 投 1 点踩 seg_forest_1 (防 1600)
    state.currentPlayerIndex = 1;
    engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('DEBT_SETTLE');

    // p2 卖出狮子获得 60% -> 足够还债 -> 自动还债且骑行置空
    engine.applyAction(state, 'p2', { type: 'DEBT_SELL_ANIMAL', animalInstanceId: 'p2_lion' });
    expect(state.players[1].cash).toBe(
      900 + Math.floor(getAnimalDef('m_lion').attack * 0.6) - whaleDef.defense
    );
    expect(state.players[1].ridingAnimalId).toBeNull();
    expect(state.board['seg_forest_2'].ownerId).toBeNull();
    expect(state.phase).toBe('WAIT_ROLL');

    // p3 现金 100 无动物，踩 seg_forest_1 后直接宣布破产
    state.players[2].cash = 100;
    state.currentPlayerIndex = 2;
    engine.applyAction(state, 'p3', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('DEBT_SETTLE');
    engine.applyAction(state, 'p3', { type: 'DEBT_DECLARE_BANKRUPT' });
    expect(state.players[2].bankrupt).toBe(true);
    expect(state.players[2].cash).toBe(0);
  });

  it('集字卡凑齐全部字牌后自动发奖 1000/1500 并清空该套字牌', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const state = engine.createInitialGameState('TEST_WORD', makeSlots(2), FIXED_START_CFG);
    state.players[0].wordProgress['set_forest_king'] = ['森', '林', '之'];
    const cashBefore = state.players[0].cash;

    const colIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_col_12');
    const engine2 = new GameEngine(fixedRng([0.01, (colIdx + 0.5) / CHANCE_CARDS.length, 0.01]));
    state.players[0].position = 'seg_forest_2'; // 下一步是 seg_forest_3 (chance)
    engine2.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('CHANCE_DRAW');
    engine2.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.phase).toBe('CHANCE_DISPLAY');
    expect(state.pendingAction?.type === 'CHANCE_DISPLAY' && state.pendingAction.completedSetName).toBe('森林之王');
    expect(state.players[0].cash).toBe(cashBefore + 1000);
    expect(state.players[0].wordProgress['set_forest_king']).toEqual([]);
    expect(state.players[0].completedWordSets).toBe(1);
  });

  it('动物攻击力按战斗力排行分级：1000以上极少，600及以下占绝大多数', () => {
    const above1000 = ANIMALS.filter((a) => a.attack > 1000);
    const upTo600 = ANIMALS.filter((a) => a.attack <= 600);
    expect(above1000.length).toBeLessThanOrEqual(12);
    expect(upTo600.length).toBeGreaterThanOrEqual(Math.floor(ANIMALS.length * 0.7));
  });

  it('监狱系统：踩到入狱格停赛3回合，向其他玩家购买出狱券可被拒绝并改选其他持券玩家', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const state = engine.createInitialGameState('TEST_JAIL', makeSlots(3), FIXED_START_CFG);

    const gotoJailNode = MAP_NODES.find((n) => n.type === 'goto_jail')!;
    expect(gotoJailNode).toBeDefined();
    // 找它前驱格让 p1 走 1 步踩上去
    const prevNodeId = gotoJailNode.prev[0];
    state.players[0].position = prevNodeId;
    state.players[1].jailFreeCards = 1;
    state.players[2].jailFreeCards = 1;
    const p1CashBefore = state.players[0].cash;
    const p3CashBefore = state.players[2].cash;

    // p1 投 1 步踩入狱格 -> 传送到监狱并坐牢 3 回合，切到 p2
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.players[0].position).toBe(JAIL_NODE_ID);
    expect(state.players[0].jailTurnsLeft).toBe(3);
    expect(state.currentPlayerIndex).toBe(1);

    // 切回 p1 回合（验证进入 JAIL_TURN 且提示有卖家 p2 和 p3）
    state.currentPlayerIndex = 0;
    state.players[0].jailTurnsLeft = 3;
    // 直接通过 endTurn 循环或设好 JAIL_TURN 前置轮转：从 p3 切到 p1
    state.currentPlayerIndex = 2;
    state.players[2].position = 'n_start';
    state.phase = 'WAIT_ROLL';
    const afterP3 = engine.applyAction(state, 'p3', { type: 'ROLL_DICE' });
    if (afterP3.phase === 'BUY_PROMPT') {
      engine.applyAction(afterP3, 'p3', { type: 'BUY_DECISION', buy: false });
    }

    // 轮回 p1，应进入 JAIL_TURN 并提示有卖家 p2、p3
    expect(state.currentPlayerIndex).toBe(0);
    expect(state.phase).toBe('JAIL_TURN');
    expect(state.pendingAction?.type).toBe('JAIL_TURN');
    if (state.pendingAction?.type === 'JAIL_TURN') {
      expect(state.pendingAction.sellers.some((s) => s.playerId === 'p2')).toBe(true);
      expect(state.pendingAction.sellers.some((s) => s.playerId === 'p3')).toBe(true);
      expect(state.pendingAction.cardPrice).toBe(500);
    }

    // 1) p1 向 p2 请求买出狱券 -> 进入 JAIL_PASS_OFFER 等待 p2 回应
    engine.applyAction(state, 'p1', {
      type: 'JAIL_DECISION',
      choice: 'buy_from_player',
      sellerId: 'p2',
    });
    expect(state.phase).toBe('JAIL_PASS_OFFER');
    expect(state.pendingAction?.type).toBe('JAIL_PASS_OFFER');
    if (state.pendingAction?.type === 'JAIL_PASS_OFFER') {
      expect(state.pendingAction.sellerId).toBe('p2');
      expect(getPendingActorId(state)).toBe('p2');
    }

    // 2) p2 有权拒绝出售 -> 退回 JAIL_TURN 且记录已拒绝，禁止同回合重复请求 p2
    engine.applyAction(state, 'p2', { type: 'JAIL_PASS_RESPONSE', accept: false });
    expect(state.phase).toBe('JAIL_TURN');
    expect(state.pendingAction?.type).toBe('JAIL_TURN');
    if (state.pendingAction?.type === 'JAIL_TURN') {
      expect(state.pendingAction.declinedSellerIds).toContain('p2');
      expect(state.pendingAction.lastDeclinedSellerName).toBe(state.players[1].name);
    }
    expect(() =>
      engine.applyAction(state, 'p1', {
        type: 'JAIL_DECISION',
        choice: 'buy_from_player',
        sellerId: 'p2',
      })
    ).toThrow(/已拒绝/);

    // 3) p1 改选向 p3 请求购买，p3 同意出售 -> 扣费、转券并出狱进入 WAIT_ROLL
    engine.applyAction(state, 'p1', {
      type: 'JAIL_DECISION',
      choice: 'buy_from_player',
      sellerId: 'p3',
    });
    expect(state.phase).toBe('JAIL_PASS_OFFER');
    engine.applyAction(state, 'p3', { type: 'JAIL_PASS_RESPONSE', accept: true });
    expect(state.players[0].jailTurnsLeft).toBe(0);
    expect(state.players[0].cash).toBe(p1CashBefore - 500);
    expect(state.players[2].cash).toBe(p3CashBefore + 500);
    expect(state.players[2].jailFreeCards).toBe(0);
    expect(state.players[1].jailFreeCards).toBe(1);
    expect(state.phase).toBe('WAIT_ROLL');

    // 验证“路过监狱格安全，刚好踩中监狱格直接入狱”
    const jailNode = MAP_NODE_MAP[JAIL_NODE_ID];
    const jailPrev = jailNode.prev[0];
    // 投出 2 点路过监狱停在 seg_mount_1 -> 不入狱
    const passEngine = new GameEngine(fixedRng([0.2])); // floor(0.2*6)+1 = 2
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = jailPrev;
    state.players[0].jailTurnsLeft = 0;
    passEngine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.players[0].position).toBe(jailNode.next[0]);
    expect(state.players[0].jailTurnsLeft).toBe(0);

    // 投出 1 点刚好踩中停在监狱格 -> 直接抓进去坐牢 3 回合
    const landEngine = new GameEngine(fixedRng([0.01])); // floor(0.01*6)+1 = 1
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = jailPrev;
    landEngine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.players[0].position).toBe(JAIL_NODE_ID);
    expect(state.players[0].jailTurnsLeft).toBe(3);
  });

  it('南北双监狱：静/动态地图均含上下两座监狱，触发入狱随机飞往其一，踩停南境监狱就地关押', () => {
    // 1) 静态图与动态图均保留南北两座监狱，且动物格保持 90 个
    const staticJails = MAP_NODES.filter((n) => n.type === 'jail');
    expect(staticJails.map((n) => n.id)).toEqual(JAIL_NODE_IDS);
    expect(MAP_NODE_MAP[JAIL_NODE_ID].y).toBeLessThan(500);
    expect(MAP_NODE_MAP[SOUTH_JAIL_NODE_ID].y).toBeGreaterThan(2500);
    expect(MAP_NODES.filter((n) => n.type === 'animal')).toHaveLength(90);

    const dynEngine = new GameEngine(fixedRng([0.37]));
    const dynState = dynEngine.createInitialGameState('TEST_DYN_JAIL', makeSlots(2), {
      ...FIXED_START_CFG,
      dynamicMap: true,
    });
    const dynJails = (dynState.mapNodes ?? []).filter((n) => n.type === 'jail');
    expect(dynJails.map((n) => n.id)).toEqual(JAIL_NODE_IDS);
    expect(dynJails.find((n) => n.id === JAIL_NODE_ID)!.y).toBeLessThan(500);
    expect(dynJails.find((n) => n.id === SOUTH_JAIL_NODE_ID)!.y).toBeGreaterThan(2000);
    expect((dynState.mapNodes ?? []).filter((n) => n.type === 'animal')).toHaveLength(90);

    // 2) 踩入狱陷阱 goto_jail 时，根据 RNG 随机飞往北境或南境监狱
    const gotoJailNode = MAP_NODES.find((n) => n.type === 'goto_jail')!;
    const setupEngine = new GameEngine(fixedRng([0.01]));
    const stNorth = setupEngine.createInitialGameState('TEST_JAIL_NORTH', makeSlots(2), FIXED_START_CFG);
    stNorth.players[0].position = gotoJailNode.prev[0];
    const northEngine = new GameEngine(fixedRng([0.01, 0.05])); // 第1个骰1步 -> 第2个随机选索引0(北境监狱)
    northEngine.applyAction(stNorth, 'p1', { type: 'ROLL_DICE' });
    expect(stNorth.players[0].position).toBe(JAIL_NODE_ID);
    expect(stNorth.players[0].jailTurnsLeft).toBe(3);
    expect(stNorth.lastStep?.specialMoves?.some((m) => m.kind === 'goto_jail' && m.toNodeId === JAIL_NODE_ID)).toBe(true);

    const stSouth = setupEngine.createInitialGameState('TEST_JAIL_SOUTH', makeSlots(2), FIXED_START_CFG);
    stSouth.players[0].position = gotoJailNode.prev[0];
    const southEngine = new GameEngine(fixedRng([0.01, 0.85])); // 第1个骰1步 -> 第2个随机选索引1(南境监狱)
    southEngine.applyAction(stSouth, 'p1', { type: 'ROLL_DICE' });
    expect(stSouth.players[0].position).toBe(SOUTH_JAIL_NODE_ID);
    expect(stSouth.players[0].jailTurnsLeft).toBe(3);
    expect(stSouth.lastStep?.specialMoves?.some((m) => m.kind === 'goto_jail' && m.toNodeId === SOUTH_JAIL_NODE_ID)).toBe(true);

    // 3) 抽中 goto_jail 奇遇卡并确认时，同样随机飞往南境或北境监狱
    const jailCard = CHANCE_CARDS.find((c) => c.id === 'c_jail_1')!;
    const cardSouthEngine = new GameEngine(fixedRng([0.85]));
    const stCardSouth = cardSouthEngine.createInitialGameState('TEST_CARD_JAIL', makeSlots(2), FIXED_START_CFG);
    stCardSouth.players[0].position = 'n_start';
    stCardSouth.phase = 'CHANCE_DISPLAY';
    stCardSouth.pendingAction = {
      type: 'CHANCE_DISPLAY',
      playerId: 'p1',
      card: jailCard,
      outcomeText: '测试随机入狱',
      cashDelta: 0,
      pendingGotoJail: true,
    };
    cardSouthEngine.applyAction(stCardSouth, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(stCardSouth.players[0].position).toBe(SOUTH_JAIL_NODE_ID);
    expect(stCardSouth.players[0].jailTurnsLeft).toBe(3);
    expect(stCardSouth.lastStep?.specialMoves?.some((m) => m.kind === 'goto_jail' && m.toNodeId === SOUTH_JAIL_NODE_ID)).toBe(true);

    // 4) 路过南境监狱安全；刚好踩停在南境监狱时就地关押在南境监狱
    const southJailNode = MAP_NODE_MAP[SOUTH_JAIL_NODE_ID];
    const southPrev = southJailNode.prev[0];
    const passSouthEngine = new GameEngine(fixedRng([0.2])); // 2点路过
    const stPass = passSouthEngine.createInitialGameState('TEST_SOUTH_PASS', makeSlots(2), FIXED_START_CFG);
    stPass.players[0].position = southPrev;
    passSouthEngine.applyAction(stPass, 'p1', { type: 'ROLL_DICE' });
    expect(stPass.players[0].position).toBe(southJailNode.next[0]);
    expect(stPass.players[0].jailTurnsLeft).toBe(0);

    const landSouthEngine = new GameEngine(fixedRng([0.01])); // 1点刚好踩停南境监狱
    const stLand = landSouthEngine.createInitialGameState('TEST_SOUTH_LAND', makeSlots(2), FIXED_START_CFG);
    stLand.players[0].position = southPrev;
    landSouthEngine.applyAction(stLand, 'p1', { type: 'ROLL_DICE' });
    expect(stLand.players[0].position).toBe(SOUTH_JAIL_NODE_ID);
    expect(stLand.players[0].jailTurnsLeft).toBe(3);
    expect(stLand.lastStep?.specialMoves ?? []).toHaveLength(0);
  });

  it('加速格与滑倒陷阱应连贯向前/向后位移，并写入 pathTaken', () => {
    const engine = new GameEngine(fixedRng([0.01, 0.01]));
    const state = engine.createInitialGameState('TEST_TRAP', makeSlots(2), FIXED_START_CFG);

    const boostNode = MAP_NODES.find((n) => n.type === 'boost')!;
    expect(boostNode).toBeDefined();
    state.players[0].position = boostNode.prev[0];
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    const expectedAfterBoost = MAP_NODE_MAP[boostNode.id].next[0];
    expect(state.lastStep?.pathTaken).toContain(boostNode.id);
    expect(state.lastStep?.pathTaken).toContain(expectedAfterBoost);

    // 测试后退陷阱
    const slipNode = MAP_NODES.find((n) => n.type === 'slip')!;
    expect(slipNode).toBeDefined();
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    state.players[1].position = slipNode.prev[0];
    engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    expect(state.lastStep?.pathTaken).toContain(slipNode.id);
    expect(state.lastStep?.pathTaken?.length).toBeGreaterThanOrEqual(4);
  });

  it('南境魔鬼转盘：路过出口不会出去且内部闭环绕行，踩-300陷阱扣款，恰好停在出口格才脱离回到主线', () => {
    const exitNode = MAP_NODES.find((n) => n.type === 'loop_exit')!;
    expect(exitNode).toBeDefined();
    const exitPrev = exitNode.prev[0];
    const exitNext = exitNode.next[0];
    const loopNodes = MAP_NODES.filter((n) => n.id.startsWith('branch_c2_'));
    const loopLast = loopNodes[loopNodes.length - 1];

    // 1) 从出口前一格投 3 点（rng 0.4 -> 3），路过出口格不出去，留在转盘内
    // 2) 从闭环最后一格投 2 点（rng 0.2 -> 2），绕过 branch_c2_1 闭环踩中 branch_c2_2(-300陷阱)
    // 3) 从出口前一格投 1 点（rng 0.01 -> 1），恰好停在出口格，脱离转盘抵达 seg_return_1
    const setupEngine = new GameEngine();
    const state = setupEngine.createInitialGameState('TEST_LOOP', makeSlots(2), FIXED_START_CFG);
    const engine = new GameEngine(fixedRng([0.4, 0.2, 0.01]));

    // 验证 20 格闭环拓扑
    expect(loopNodes).toHaveLength(20);
    expect(loopLast.next).toEqual(['branch_c2_1']);
    expect(exitNode.next).toEqual([exitNext]);
    expect(exitNode.loopExitTargetId).toBe('seg_return_1');

    // 1) 路过出口不停下 -> 继续留在转盘里
    state.players[0].position = exitPrev;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.lastStep?.pathTaken).toContain(exitNode.id);
    expect(state.players[0].position).not.toBe('seg_return_1');
    if (state.phase === 'BUY_PROMPT') {
      engine.applyAction(state, 'p1', { type: 'BUY_DECISION', buy: false });
    }

    // 2) 从 branch_c2_20 投 2 点，跨过闭环踩中 branch_c2_2 尖刺陷阱(-300)
    const cashBeforeTrap = state.players[0].cash;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = loopLast.id;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.players[0].position).toBe('branch_c2_2');
    expect(state.players[0].cash).toBe(cashBeforeTrap - 300);

    // 3) 从出口前一格投 1 点，恰好停在出口格 -> 自动脱困进入 seg_return_1
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = exitPrev;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.players[0].position).toBe('seg_return_1');
    expect(state.lastStep?.pathTaken).toEqual([exitPrev, exitNode.id, 'seg_return_1']);

    // 4) 踩中 branch_c2_8(+2步) 停在红星格不出圈；踩中 branch_c2_15(-3步) 刚好退回出口脱离转盘
    const engineHelper = new GameEngine(fixedRng([0.01, 0.01]));
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'branch_c2_7';
    engineHelper.applyAction(state, 'p1', { type: 'ROLL_DICE' }); // 走1步踩 branch_c2_8(+2) -> 到 branch_c2_10(红星)
    expect(state.players[0].position).toBe('branch_c2_10');

    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'branch_c2_14';
    engineHelper.applyAction(state, 'p1', { type: 'ROLL_DICE' }); // 走1步踩 branch_c2_15(-3) -> 退到 branch_c2_12 -> 出圈 seg_return_1
    expect(state.players[0].position).toBe('seg_return_1');
    expect(state.lastStep?.pathTaken).toContain('branch_c2_15');
    expect(state.lastStep?.pathTaken).toContain(exitNode.id);
  });

  it('奇遇卡五色星辰：卡池权重蓝1/黄1/红4/绿3/黑6，抽中确认后触发对应星格事件', () => {
    const starCards = CHANCE_CARDS.filter((c) => c.effect.kind === 'trigger_star');
    const countByColor = (color: string) =>
      starCards.filter((c) => c.effect.kind === 'trigger_star' && c.effect.starColor === color).length;

    expect(countByColor('blue')).toBe(1);
    expect(countByColor('yellow')).toBe(1);
    expect(countByColor('red')).toBe(4);
    expect(countByColor('green')).toBe(3);
    expect(countByColor('black')).toBe(6);

    // 先用默认引擎初始化棋盘，再用精确固定骰子+抽卡索引的 engine 推进回合
    const setupEngine = new GameEngine();
    const state = setupEngine.createInitialGameState('TEST_STAR_CARD', makeSlots(2), FIXED_START_CFG);

    // 测试抽中黑星卡（给 p1 先加一只动物以便弹窗选择换乘）
    const blackIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_star_black_1');
    const engine = new GameEngine(fixedRng([0.01, (blackIdx + 0.5) / CHANCE_CARDS.length]));
    state.board['seg_forest_1'].ownerId = 'p1';
    state.players[0].animals.push({
      instanceId: 'p1_ani_1',
      animalId: state.board['seg_forest_1'].animalId!,
      tileId: 'seg_forest_1',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    state.players[0].ridingAnimalId = 'p1_ani_1';

    state.players[0].position = 'seg_forest_2'; // 下一步为 seg_forest_3 (chance)
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('CHANCE_DRAW');
    engine.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.phase).toBe('CHANCE_DISPLAY');
    engine.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(state.phase).toBe('STAR_BLACK_SELECT');
    engine.applyAction(state, 'p1', { type: 'STAR_BLACK_CHOOSE', animalInstanceId: 'p1_ani_1' });
    expect(state.phase).toBe('WAIT_ROLL');

    // 测试抽中稀有蓝星卡，确认后若途中遇到分岔路口需投骰选路，随后进入 STAR_BLUE_CONFIRM
    const blueIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_star_blue_1');
    const engineBlue = new GameEngine(fixedRng([0.01, (blueIdx + 0.5) / CHANCE_CARDS.length]));
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_2';
    engineBlue.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('CHANCE_DRAW');
    engineBlue.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.phase).toBe('CHANCE_DISPLAY');
    let stStar = engineBlue.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    let guard = 0;
    while (stStar.phase === 'STAR_SCAN_FORK' && guard < 5) {
      stStar = engineBlue.applyAction(stStar, 'p1', { type: 'ROLL_STAR_SCAN_FORK' });
      guard += 1;
    }
    expect(stStar.phase).toBe('STAR_BLUE_CONFIRM');
  });

  it('生肖剔除巨蜥、集字转化抽奖卡池、且扩展地图全图连通无碰撞', () => {
    const zodiacAnimals = ANIMALS.filter((a) => a.tags.includes('zodiac'));
    const zodiacIds = new Set(zodiacAnimals.map((a) => a.id));
    // 12 生肖全齐：包含全新“东方神龙 r_dragon”(1450 战力)，且排除科莫多巨蜥
    expect(zodiacIds.has('r_komodo')).toBe(false);
    expect(zodiacAnimals).toHaveLength(12);
    expect(getAnimalDef('r_dragon').attack).toBe(1450);
    for (const expectedId of [
      'm_mouse',
      'm_yak',
      'm_tiger',
      'm_rabbit',
      'r_dragon',
      'r_king_cobra',
      'm_horse',
      'm_goat',
      'm_monkey',
      'b_rooster',
      'm_dog',
      'm_boar',
    ]) {
      expect(zodiacIds.has(expectedId)).toBe(true);
    }

    // 精选智能集字卡（两套各2单抽+1双抽，再加全套各补1字+优选双连抽共8张），绝大部分仍为直接抽奖/互动玩法
    const collectCards = CHANCE_CARDS.filter((c) => c.category === 'collect');
    expect(collectCards).toHaveLength(8);
    expect(CHANCE_CARDS.length - collectCards.length).toBeGreaterThanOrEqual(105);
    // 互换位置、送钱、收钱等强互动卡占比充裕
    expect(CHANCE_CARDS.filter((c) => c.effect.kind === 'swap_position_random').length).toBeGreaterThanOrEqual(3);
    expect(CHANCE_CARDS.filter((c) => c.effect.kind === 'each_player_gives_you').length).toBeGreaterThanOrEqual(5);
    expect(CHANCE_CARDS.filter((c) => c.effect.kind === 'you_give_each_player').length).toBeGreaterThanOrEqual(5);

    // 扩展地图总格数与机会格密度验证
    expect(MAP_NODES.length).toBeGreaterThanOrEqual(130);
    const chanceNodes = MAP_NODES.filter((n) => n.type === 'chance');
    expect(chanceNodes.length).toBeGreaterThanOrEqual(40);

    // 验证全图从 n_start 可达，且任意两格间距 >= 80px 无重叠
    const visited = new Set<string>(['n_start']);
    const queue = ['n_start'];
    while (queue.length > 0) {
      const curId = queue.shift()!;
      for (const nxt of MAP_NODE_MAP[curId].next) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
    expect(visited.size).toBe(MAP_NODES.length);

    let minDist = Infinity;
    for (let i = 0; i < MAP_NODES.length; i++) {
      for (let j = i + 1; j < MAP_NODES.length; j++) {
        const dx = MAP_NODES[i].x - MAP_NODES[j].x;
        const dy = MAP_NODES[i].y - MAP_NODES[j].y;
        const d = Math.hypot(dx, dy);
        if (d < minDist) minDist = d;
      }
    }
    expect(minDist).toBeGreaterThanOrEqual(80);
  });

  it('奇遇卡精简生肖斗兽与动态新卡：合理门槛达标、安慰奖、生态多样性、反差组合、天时共鸣与双倍集字正常结算', () => {
    const setupEngine = new GameEngine();
    const state = setupEngine.createInitialGameState('TEST_ZODIAC', makeSlots(2), {
      ...FIXED_START_CFG,
      dynamicMap: false,
    });

    state.players[0].animals.push(
      { instanceId: 'z1', animalId: 'm_tiger', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'z2', animalId: 'm_mouse', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'z3', animalId: 'm_horse', tileId: 'seg_forest_4', bonusAttack: 0, acquiredRound: 1 }
    );
    state.players[0].ridingAnimalId = 'z1';

    // 1) 十二生肖 · 双星献瑞赏（需要>=2只生肖，已满足：虎/鼠/马）-> +650 金币
    const zodiac2Idx = CHANCE_CARDS.findIndex((c) => c.id === 'c_zodiac_2');
    const engine1 = new GameEngine(fixedRng([0.01, (zodiac2Idx + 0.5) / CHANCE_CARDS.length]));
    const cash0 = state.players[0].cash;
    state.players[0].position = 'seg_forest_2'; // 下一步为 seg_forest_3 (chance)
    engine1.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('CHANCE_DRAW');
    engine1.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.phase).toBe('CHANCE_DISPLAY');
    expect(state.players[0].cash).toBe(cash0 + 650);
    engine1.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });

    // 2) 斗兽棋 · 双雄会盟奖（需要>=2只斗兽棋）：给 p1 移除 z2 后仅余 1 只 -> 触发安慰奖 +180
    const removedMouse = state.players[0].animals.splice(1, 1)[0];
    const dsq1Idx = CHANCE_CARDS.findIndex((c) => c.id === 'c_dsq_1');
    const engine2 = new GameEngine(fixedRng([0.01, (dsq1Idx + 0.5) / CHANCE_CARDS.length]));
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_2';
    const cash1 = state.players[0].cash;
    engine2.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('CHANCE_DRAW');
    engine2.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.players[0].cash).toBe(cash1 + 180);
    engine2.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    state.players[0].animals.splice(1, 0, removedMouse);

    // 3) 顺应天时 · 御兽战意觉醒：seg_forest_3 为 forest，拥有 m_tiger(forest) 且正在骑行 -> 攻击永久 +200
    const syncIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_weather_sync_2');
    const engine3 = new GameEngine(fixedRng([0.01, (syncIdx + 0.5) / CHANCE_CARDS.length]));
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_2';
    engine3.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('CHANCE_DRAW');
    engine3.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.players[0].animals[0].bonusAttack).toBe(200);
    engine3.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });

    // 4) 生态多样性巡礼：虎/鼠(forest) + 马(savanna) 共 2 种生态 -> 2 * 130 = +260
    const divIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_eco_div_1');
    const engineDiv = new GameEngine(fixedRng([0.01, (divIdx + 0.5) / CHANCE_CARDS.length]));
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_2';
    const cashDiv = state.players[0].cash;
    engineDiv.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    engineDiv.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.players[0].cash).toBe(cashDiv + 260);
    engineDiv.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });

    // 5) 大小通吃 · 反差奇兵组合（虎 1180 >= 700 且 鼠 150 <= 350）-> +600
    const contrastIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_tier_contrast');
    const engineCon = new GameEngine(fixedRng([0.01, (contrastIdx + 0.5) / CHANCE_CARDS.length]));
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_2';
    const cashCon = state.players[0].cash;
    engineCon.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    engineCon.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.players[0].cash).toBe(cashCon + 600);
    engineCon.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });

    // 6) 黄金命运骰：掷出 6 点（rng=0.95）-> 6 * 100 + 200 = +800
    const gambleIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_gamble_gold_dice');
    const engineGamble = new GameEngine(fixedRng([0.01, (gambleIdx + 0.5) / CHANCE_CARDS.length, 0.95]));
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_2';
    const cashGamble = state.players[0].cash;
    engineGamble.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    engineGamble.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.players[0].cash).toBe(cashGamble + 800);
    engineGamble.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });

    // 7) 生态平衡调节费：p1 当前 3 只中有 2 只 forest（>50%）-> 扣 300
    const monoIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_pen_biome_tax');
    const engineMono = new GameEngine(fixedRng([0.01, (monoIdx + 0.5) / CHANCE_CARDS.length]));
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_2';
    const cashMono = state.players[0].cash;
    engineMono.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    engineMono.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.players[0].cash).toBe(cashMono - 300);
    engineMono.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });

    // 8) 追赶扶持基金：p2 当前 0 只动物（落后于 p1），抽中后半价券 +1 且现金 +150
    const catchIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_catchup_animal');
    const engineCatch = new GameEngine(fixedRng([0.01, (catchIdx + 0.5) / CHANCE_CARDS.length]));
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    state.players[1].position = 'seg_forest_2';
    const cashCatch = state.players[1].cash;
    engineCatch.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    engineCatch.applyAction(state, 'p2', { type: 'CHANCE_DRAW' });
    expect(state.players[1].cash).toBe(cashCatch + 150);
    expect(state.players[1].halfPriceBuyCharges).toBe(1);
    engineCatch.applyAction(state, 'p2', { type: 'CHANCE_CONFIRM' });

    // 9) 沙尘暴迷途（多标签耐受）：p2 无任何动物 -> 扣 320
    const sandIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_pen_7');
    const engineSand = new GameEngine(fixedRng([0.01, (sandIdx + 0.5) / CHANCE_CARDS.length]));
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    state.players[1].position = 'seg_forest_2';
    const cashSand = state.players[1].cash;
    engineSand.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    engineSand.applyAction(state, 'p2', { type: 'CHANCE_DRAW' });
    expect(state.players[1].cash).toBe(cashSand - 320);
    engineSand.applyAction(state, 'p2', { type: 'CHANCE_CONFIRM' });

    // 10) 双字集字卡：一口气连抽 2 张【森林之王】字牌
    const doubleIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_word_double_forest');
    const engine4 = new GameEngine(fixedRng([0.01, (doubleIdx + 0.5) / CHANCE_CARDS.length, 0.01, 0.01]));
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_2';
    engine4.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('CHANCE_DRAW');
    engine4.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.players[0].wordProgress['set_forest_king']).toHaveLength(2);
    engine4.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
  });

  it('奇遇卡直飞四角动物：锁定 <=800 亲民动物，无主时可买，已被买则付过路费', () => {
    const flyCards = CHANCE_CARDS.filter((c) => c.effect.kind === 'fly_to_animal');
    expect(flyCards).toHaveLength(5);

    const setupEngine = new GameEngine();
    const state = setupEngine.createInitialGameState('TEST_FLY', makeSlots(2), FIXED_START_CFG);

    // 1) 直飞东北角（无主状态 -> 落地进入 BUY_PROMPT 并可成功买入）
    const flyNeIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_fly_ne');
    const engineFly1 = new GameEngine(fixedRng([0.01, (flyNeIdx + 0.5) / CHANCE_CARDS.length, 0.01]));
    state.players[0].position = 'seg_forest_2';
    engineFly1.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('CHANCE_DRAW');
    engineFly1.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.phase).toBe('CHANCE_DISPLAY');
    const targetTileId =
      state.pendingAction?.type === 'CHANCE_DISPLAY' ? state.pendingAction.pendingFlyToTileId : undefined;
    expect(targetTileId).toBeDefined();
    const targetAnimal = getAnimalDef(state.board[targetTileId!].animalId!);
    expect(targetAnimal.attack).toBeLessThanOrEqual(800);

    engineFly1.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(state.players[0].position).toBe(targetTileId);
    expect(state.phase).toBe('BUY_PROMPT');
    const p1Cash0 = state.players[0].cash;
    engineFly1.applyAction(state, 'p1', { type: 'BUY_DECISION', buy: true });
    expect(state.players[0].cash).toBe(p1Cash0 - targetAnimal.attack);
    expect(state.board[targetTileId!].ownerId).toBe('p1');

    // 2) 让东南角附近最近的 <=800 动物归属于 p2，验证 p1 抽中直飞东南角后支付对应过路费
    const flySeIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_fly_se');
    // 先把所有满足 <=800 且离东南角最近的动物预设给 p2 以便无论随机挑前2哪个都命中他人领地
    const seCorner = MAP_NODE_MAP['branch_b2_7'];
    const seNearTiles = MAP_NODES.filter(
      (n) => n.type === 'animal' && getAnimalDef(state.board[n.id].animalId!).attack <= 800
    ).sort(
      (a, b) => Math.hypot(a.x - seCorner.x, a.y - seCorner.y) - Math.hypot(b.x - seCorner.x, b.y - seCorner.y)
    );
    for (const nt of seNearTiles.slice(0, 2)) {
      state.board[nt.id].ownerId = 'p2';
      state.players[1].animals.push({
        instanceId: `p2_${nt.id}`,
        animalId: state.board[nt.id].animalId!,
        tileId: nt.id,
        bonusAttack: 0,
        acquiredRound: 1,
      });
    }

    const engineFly2 = new GameEngine(fixedRng([0.01, (flySeIdx + 0.5) / CHANCE_CARDS.length, 0.01]));
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_2';
    const p1BeforeToll = state.players[0].cash;
    const p2BeforeToll = state.players[1].cash;
    engineFly2.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    engineFly2.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    const seTargetId =
      state.pendingAction?.type === 'CHANCE_DISPLAY' ? state.pendingAction.pendingFlyToTileId! : '';
    const seDef = getAnimalDef(state.board[seTargetId].animalId!);
    expect(seDef.attack).toBeLessThanOrEqual(800);

    engineFly2.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(state.players[0].position).toBe(seTargetId);
    expect(state.players[0].cash).toBe(p1BeforeToll - seDef.defense);
    expect(state.players[1].cash).toBe(p2BeforeToll + seDef.defense);
  });

  it('高能趣味机制：均贫富、互换骑行动物、送进魔鬼转盘、直升机出圈、额外回合及免路费/半价券', () => {
    const setup = new GameEngine();
    const state = setup.createInitialGameState('TEST_FUN_CARDS', makeSlots(2), FIXED_START_CFG);

    // 1) 均贫富洗牌：p1 1000、p2 3000 -> 平均每人 2000
    state.players[0].cash = 1000;
    state.players[1].cash = 3000;
    const avgIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_wealth_avg');
    const e1 = new GameEngine(fixedRng([0.01, (avgIdx + 0.5) / CHANCE_CARDS.length]));
    state.players[0].position = 'seg_forest_2';
    e1.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    e1.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.players[0].cash).toBe(2000);
    expect(state.players[1].cash).toBe(2000);
    e1.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });

    // 2) 互换骑行动物（含板面领地归属交换）
    state.board['seg_forest_1'].ownerId = 'p1';
    state.players[0].animals.push({
      instanceId: 'p1_m',
      animalId: state.board['seg_forest_1'].animalId!,
      tileId: 'seg_forest_1',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    state.players[0].ridingAnimalId = 'p1_m';
    state.board['seg_forest_4'].ownerId = 'p2';
    state.players[1].animals.push({
      instanceId: 'p2_m',
      animalId: state.board['seg_forest_4'].animalId!,
      tileId: 'seg_forest_4',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    state.players[1].ridingAnimalId = 'p2_m';

    const swapIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_swap_mount_1');
    const e2 = new GameEngine(fixedRng([0.01, (swapIdx + 0.5) / CHANCE_CARDS.length, 0.01]));
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_2';
    e2.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    e2.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.players[0].ridingAnimalId).toBe('p2_m');
    expect(state.players[1].ridingAnimalId).toBe('p1_m');
    expect(state.board['seg_forest_4'].ownerId).toBe('p1');
    expect(state.board['seg_forest_1'].ownerId).toBe('p2');
    e2.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });

    // 3) 送首富进魔鬼转盘 + 直升机从转盘内直接脱困
    state.players[1].cash = 5000;
    state.players[0].cash = 1000;
    const trapIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_trap_loop_richest');
    const e3 = new GameEngine(fixedRng([0.01, (trapIdx + 0.5) / CHANCE_CARDS.length]));
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_2';
    e3.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    e3.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    e3.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(state.players[1].position).toBe('branch_c2_1');
    expect(state.lastStep?.specialMoves?.[0]?.kind).toBe('devil_loop');

    // p2 已经在 branch_c2_1，走到 branch_c2_3 (转盘抽奖) 若抽到直升机救援可直接空降出圈到 seg_return_1
    const escapeIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_escape_loop_1');
    const eEsc = new GameEngine(fixedRng([0.01, (escapeIdx + 0.5) / CHANCE_CARDS.length]));
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    state.players[1].position = 'branch_c2_2';
    eEsc.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    eEsc.applyAction(state, 'p2', { type: 'CHANCE_DRAW' });
    const afterEsc = eEsc.applyAction(state, 'p2', { type: 'CHANCE_CONFIRM' });
    expect(afterEsc.players[1].position).toBe('seg_return_1');
    expect(afterEsc.lastStep?.specialMoves?.[0]?.kind).toBe('fly_animal');
    if (afterEsc.phase === 'BUY_PROMPT') {
      eEsc.applyAction(state, 'p2', { type: 'BUY_DECISION', buy: false });
    }

    // 4) 再来一回合（extra_turn）：p1 确认后不换手，继续处于 p1 的 WAIT_ROLL
    const extraIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_extra_turn_1');
    const eExtra = new GameEngine(fixedRng([0.01, (extraIdx + 0.5) / CHANCE_CARDS.length]));
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_2';
    eExtra.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    eExtra.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    eExtra.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(state.currentPlayerIndex).toBe(0);
    expect(state.phase).toBe('WAIT_ROLL');

    // 5) 免路费护身符与半价驯兽券（支持自主选择保留或使用）
    state.players[0].freeTollCharges = 1;
    state.players[0].halfPriceBuyCharges = 1;
    state.board['seg_forest_4'].ownerId = 'p2';
    const f4Def = getAnimalDef(state.board['seg_forest_4'].animalId!);
    const p1CashBeforeKeepToll = state.players[0].cash;
    const p2CashBeforeKeepToll = state.players[1].cash;

    // 5a) p1 踩 seg_forest_4（p2 动物）进入 TOLL_CHOICE：先测试选择保留护身符、自付过路费
    const eToll = new GameEngine(fixedRng([0.01]));
    state.players[0].position = 'seg_forest_3';
    eToll.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('TOLL_CHOICE');
    expect(state.pendingAction?.type).toBe('TOLL_CHOICE');
    eToll.applyAction(state, 'p1', { type: 'TOLL_DECISION', useFreeToll: false });
    expect(state.players[0].freeTollCharges).toBe(1);
    expect(state.players[0].cash).toBe(p1CashBeforeKeepToll - f4Def.defense);
    expect(state.players[1].cash).toBe(p2CashBeforeKeepToll + f4Def.defense);

    // 5b) 再踩一次 seg_forest_4，此次选择使用免路费护身符免单
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_3';
    const p1CashBeforeUseToll = state.players[0].cash;
    const p2CashBeforeUseToll = state.players[1].cash;
    eToll.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('TOLL_CHOICE');
    eToll.applyAction(state, 'p1', { type: 'TOLL_DECISION', useFreeToll: true });
    expect(state.players[0].freeTollCharges).toBe(0);
    expect(state.players[0].cash).toBe(p1CashBeforeUseToll);
    expect(state.players[1].cash).toBe(p2CashBeforeUseToll);

    // 5c) 半价券：踩无主动物 seg_forest_5 放弃不扣券；踩 seg_forest_1 可原价买保留券；再踩 seg_forest_5 用半价券买
    state.players[0].cash = 5000;
    state.board['seg_forest_5'].ownerId = null;
    state.board['seg_forest_1'].ownerId = null;
    const f5Def = getAnimalDef(state.board['seg_forest_5'].animalId!);
    const f1Def = getAnimalDef(state.board['seg_forest_1'].animalId!);
    const halfPrice = Math.floor(f5Def.attack * 0.5);
    const eBuy = new GameEngine(fixedRng([0.01, 0.01]));
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_4';
    eBuy.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('BUY_PROMPT');
    if (state.pendingAction?.type === 'BUY_PROMPT') {
      expect(state.pendingAction.price).toBe(f5Def.attack);
      expect(state.pendingAction.halfPrice).toBe(halfPrice);
      expect(state.pendingAction.hasHalfCoupon).toBe(true);
    }
    eBuy.applyAction(state, 'p1', { type: 'BUY_DECISION', buy: false });
    expect(state.players[0].halfPriceBuyCharges).toBe(1); // 放弃时不扣券

    // 原价购买 seg_forest_1 并保留半价券
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'n_start';
    const cashBeforeFullBuy = state.players[0].cash;
    eBuy.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('BUY_PROMPT');
    eBuy.applyAction(state, 'p1', { type: 'BUY_DECISION', buy: true, useHalfCoupon: false });
    expect(state.players[0].halfPriceBuyCharges).toBe(1);
    expect(state.players[0].cash).toBe(cashBeforeFullBuy - f1Def.attack);

    // 用半价券购买 seg_forest_5
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_4';
    const cashBeforeHalfBuy = state.players[0].cash;
    eBuy.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    eBuy.applyAction(state, 'p1', { type: 'BUY_DECISION', buy: true, useHalfCoupon: true });
    expect(state.players[0].halfPriceBuyCharges).toBe(0);
    expect(state.players[0].cash).toBe(cashBeforeHalfBuy - halfPrice);
  });

  it('死骑行动物抽奖卡与棋盘飞跃陷阱箭头(n_trap_arrow -> n_kill_mount)：有骑行时阵亡释地，无骑行时无事发生', () => {
    const killCards = CHANCE_CARDS.filter((c) => c.effect.kind === 'kill_riding_animal');
    expect(killCards).toHaveLength(2);

    const setup = new GameEngine();
    const state = setup.createInitialGameState('TEST_KILL_MOUNT', makeSlots(2), FIXED_START_CFG);

    // 1) 未骑行动物抽中死骑行卡 -> 平安无事发生
    const killIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_kill_mount_1');
    const e1 = new GameEngine(fixedRng([0.01, (killIdx + 0.5) / CHANCE_CARDS.length]));
    state.players[0].position = 'seg_forest_2';
    e1.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    e1.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.players[0].ridingAnimalId).toBeNull();
    e1.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });

    // 2) 给 p1 加一只坐骑，抽中第 2 张死骑行卡 -> 骑行动物被移除且棋盘格恢复无主
    state.board['seg_forest_1'].ownerId = 'p1';
    state.players[0].animals.push({
      instanceId: 'p1_mount_die',
      animalId: state.board['seg_forest_1'].animalId!,
      tileId: 'seg_forest_1',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    state.players[0].ridingAnimalId = 'p1_mount_die';
    const kill2Idx = CHANCE_CARDS.findIndex((c) => c.id === 'c_kill_mount_2');
    const e2 = new GameEngine(fixedRng([0.01, (kill2Idx + 0.5) / CHANCE_CARDS.length]));
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_2';
    e2.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    e2.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.players[0].ridingAnimalId).toBeNull();
    expect(state.players[0].animals).toHaveLength(0);
    expect(state.board['seg_forest_1'].ownerId).toBeNull();
    expect(state.publicBroadcast?.killMountSummary).toEqual(
      expect.objectContaining({
        animalId: state.board['seg_forest_1'].animalId,
        returnedToWild: true,
      })
    );
    e2.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(state.publicBroadcast?.killMountSummary).toEqual(
      expect.objectContaining({
        animalId: state.board['seg_forest_1'].animalId,
        returnedToWild: true,
      })
    );
    expect(state.publicBroadcast?.audiencePlayerIds).toBeUndefined();

    // 3) 棋盘踩 n_trap_arrow -> 沿着箭头飞到 n_kill_mount 并处死当前骑行动物
    const trapNode = MAP_NODE_MAP['n_trap_arrow'];
    expect(trapNode.type).toBe('trap_fly');
    expect(trapNode.flyTargetNodeId).toBe('n_kill_mount');
    expect(MAP_NODE_MAP['n_kill_mount'].type).toBe('kill_mount');

    state.board['seg_forest_4'].ownerId = 'p1';
    state.players[0].animals.push({
      instanceId: 'p1_mount_trap',
      animalId: state.board['seg_forest_4'].animalId!,
      tileId: 'seg_forest_4',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    state.players[0].ridingAnimalId = 'p1_mount_trap';
    const eTrap = new GameEngine(fixedRng([0.01]));
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = trapNode.prev[0];
    eTrap.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.players[0].position).toBe('n_kill_mount');
    expect(state.lastStep?.pathTaken).toEqual([trapNode.prev[0], 'n_trap_arrow', 'n_kill_mount']);
    expect(state.players[0].ridingAnimalId).toBeNull();
    expect(state.players[0].animals).toHaveLength(0);
    expect(state.board['seg_forest_4'].ownerId).toBeNull();
    expect(state.publicBroadcast?.killMountSummary).toEqual(
      expect.objectContaining({
        animalId: state.board['seg_forest_4'].animalId,
        sourceLabel: MAP_NODE_MAP['n_kill_mount'].name,
        returnedToWild: true,
      })
    );
  });

  it('每局动态随机地形与随机飞跃陷阱：除南境魔鬼转盘保持固定外，全图生态与陷阱箭头每局重排且全AI稳定完赛', () => {
    const engineA = new GameEngine(fixedRng([0.13, 0.77, 0.31, 0.59, 0.89, 0.07]));
    const engineB = new GameEngine(fixedRng([0.91, 0.23, 0.67, 0.11, 0.43, 0.83]));
    const sA = engineA.createInitialGameState('DYN_A', makeSlots(2), DEFAULT_GAME_CONFIG);
    const sB = engineB.createInitialGameState('DYN_B', makeSlots(2), DEFAULT_GAME_CONFIG);

    expect(sA.mapNodes).toBeDefined();
    expect(sB.mapNodes).toBeDefined();
    expect(MAP_NODES).toHaveLength(180);
    expect(MAP_NODES.filter((n) => n.starColor === 'red')).toHaveLength(5);
    expect(MAP_NODES.filter((n) => n.starColor === 'black')).toHaveLength(5);
    expect(MAP_NODES.filter((n) => n.id.startsWith('branch_c2_') && n.starColor === 'black')).toHaveLength(0);
    expect(MAP_NODES.map((n) => n.id)).toEqual(
      expect.arrayContaining(['n_black_star_west', 'n_black_star_north', 'n_black_star_east'])
    );
    expect(MAP_NODES.filter((n) => n.type === 'animal')).toHaveLength(90);
    expect(sA.mapNodes!).toHaveLength(MAP_NODES.length);
    expect(sB.mapNodes!).toHaveLength(MAP_NODES.length);
    expect(sA.mapNodes!.filter((n) => n.type === 'animal')).toHaveLength(90);
    expect(sB.mapNodes!.filter((n) => n.type === 'animal')).toHaveLength(90);

    // 校验东西两侧钻石格位置与价值(1000)在动态地图下稳定保留于左右两侧
    for (const nodes of [sA.mapNodes!, sB.mapNodes!]) {
      const westD = nodes.find((n) => n.id === 'n_diamond_west')!;
      const eastD = nodes.find((n) => n.id === 'n_diamond_east')!;
      expect(westD).toBeDefined();
      expect(eastD).toBeDefined();
      expect(westD.cashDelta).toBe(1000);
      expect(eastD.cashDelta).toBe(1000);
      expect(westD.x).toBeLessThan(600);
      expect(eastD.x).toBeGreaterThan(2800);
    }

    // 0) 动态每局在 A / B 中随机挑选 1 处改为全必经单行道，另 1 处保持二选一分岔（加 C 处共 2 处分岔）
    const forksA = sA.mapNodes!.filter((n) => n.type === 'fork').map((n) => n.id);
    const forksB = sB.mapNodes!.filter((n) => n.type === 'fork').map((n) => n.id);
    expect(forksA).toEqual(['n_fork_b', 'n_fork_c']); // engineA 首随机数 0.13 -> A 单路，B 分岔
    expect(forksB).toEqual(['n_fork_a', 'n_fork_c']); // engineB 首随机数 0.91 -> B 单路，A 分岔

    // 验证 sA 的 A 区从 n_fork_a 到 n_hub_ab 为完整 38 格单链必经
    const byIdA = Object.fromEntries(sA.mapNodes!.map((n) => [n.id, n]));
    const visitedA: string[] = [];
    let curA = 'n_fork_a';
    while (curA !== JAIL_NODE_ID && visitedA.length < 80) {
      visitedA.push(curA);
      expect(byIdA[curA].next.length).toBe(1);
      curA = byIdA[curA].next[0];
    }
    expect(curA).toBe(JAIL_NODE_ID);
    expect(visitedA).toContain('branch_a1_19');
    expect(visitedA).toContain('branch_a2_19');

    // 验证 sB 的 B 区从 n_fork_b 到 n_hub_bc 为完整 40 格单链必经
    const byIdB = Object.fromEntries(sB.mapNodes!.map((n) => [n.id, n]));
    const visitedB: string[] = [];
    let curB = 'n_fork_b';
    while (curB !== 'n_hub_bc' && visitedB.length < 80) {
      visitedB.push(curB);
      expect(byIdB[curB].next.length).toBe(1);
      curB = byIdB[curB].next[0];
    }
    expect(curB).toBe('n_hub_bc');
    expect(visitedB).toContain('branch_b1_15');
    expect(visitedB).toContain('ext_b2a_3');
    expect(visitedB).toContain('branch_b2_7');
    expect(visitedB).toContain('branch_b2_22');

    // 动态地形下 5 个黑星锚点（不含转盘区）也应全部保留且不重样
    expect(sA.mapNodes!.filter((n) => n.starColor === 'black')).toHaveLength(5);
    expect(sB.mapNodes!.filter((n) => n.starColor === 'black')).toHaveLength(5);
    expect(
      CHANCE_CARDS.filter((c) => c.effect.kind === 'trigger_star' && c.effect.starColor === 'black')
    ).toHaveLength(6);

    // 1) 南境魔鬼大转盘 branch_c2_* 在两局之间及与默认静态图必须 100% 固定不变
    const loopBase = MAP_NODES.filter((n) => n.id.startsWith('branch_c2_'));
    const loopA = sA.mapNodes!.filter((n) => n.id.startsWith('branch_c2_'));
    const loopB = sB.mapNodes!.filter((n) => n.id.startsWith('branch_c2_'));
    expect(loopA).toEqual(loopBase);
    expect(loopA).toEqual(loopB);

    // 2) 非转盘区的生态主题、功能格排布以及赛道几何坐标(x, y)应每局显著变化
    const nonLoopDiffs = sA.mapNodes!.filter((n, idx) => {
      if (n.id.startsWith('branch_c2_')) return false;
      const nb = sB.mapNodes![idx];
      return n.biome !== nb.biome || n.type !== nb.type;
    });
    expect(nonLoopDiffs.length).toBeGreaterThan(20);

    const changedCoords = sA.mapNodes!.filter((n, idx) => {
      if (n.id.startsWith('branch_c2_')) return false;
      const nb = sB.mapNodes![idx];
      return Math.hypot(n.x - nb.x, n.y - nb.y) > 25;
    });
    expect(changedCoords.length).toBeGreaterThan(40);

    // 2.5) 校验两局动态地图的任意两节点安全间距 >= 80px，且普通相连步距均匀美观（<= 165px）
    for (const nodes of [sA.mapNodes!, sB.mapNodes!]) {
      const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
      let minDist = Infinity;
      let maxEdgeDist = 0;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
          if (d < minDist) minDist = d;
        }
        if (!nodes[i].id.startsWith('branch_c2_')) {
          expect(Math.hypot(nodes[i].x - WHEEL_CENTER_X, nodes[i].y - WHEEL_CENTER_Y)).toBeGreaterThanOrEqual(530);
          for (const nxtId of nodes[i].next) {
            if (nxtId.startsWith('branch_c2_')) continue;
            const nxt = byId[nxtId];
            if (nxt) {
              const ed = Math.hypot(nodes[i].x - nxt.x, nodes[i].y - nxt.y);
              if (ed > maxEdgeDist) maxEdgeDist = ed;
            }
          }
        }
      }
      expect(minDist).toBeGreaterThanOrEqual(92);
      expect(maxEdgeDist).toBeLessThanOrEqual(182);
    }

    // 3) 每局各有 1 个随机飞跃陷阱直连 1 个死坐骑格，且位置随局变化
    const trapA = sA.mapNodes!.find((n) => n.type === 'trap_fly')!;
    const killA = sA.mapNodes!.find((n) => n.type === 'kill_mount')!;
    const trapB = sB.mapNodes!.find((n) => n.type === 'trap_fly')!;
    const killB = sB.mapNodes!.find((n) => n.type === 'kill_mount')!;
    expect(trapA).toBeDefined();
    expect(killA).toBeDefined();
    expect(trapA.flyTargetNodeId).toBe(killA.id);
    expect(trapB.flyTargetNodeId).toBe(killB.id);
    expect(trapA.id !== trapB.id || killA.id !== killB.id).toBe(true);

    // 4) 开启动态随机地形下，跑完一整局 8 人 AI 对局直到 GAME_OVER 不报错
    const simEngine = new GameEngine();
    const simState = simEngine.createInitialGameState('DYN_SIM', makeSlots(8), {
      ...DEFAULT_GAME_CONFIG,
      dynamicMap: true,
      winAnimalCount: 5,
    });
    const ai = new AIController();
    let steps = 0;
    while (simState.phase !== 'GAME_OVER' && steps < 4000) {
      const action = ai.decideAction(simState);
      expect(action).not.toBeNull();
      const actorId = getPendingActorId(simState)!;
      simEngine.applyAction(simState, actorId, action!);
      steps += 1;
    }
    expect(simState.phase).toBe('GAME_OVER');
  });

  it('地图两侧钻石格(+1000)与 2 张捡到钻石抽奖卡(+1000)均正常结算现金奖励', () => {
    const setupEngine = new GameEngine();
    const state = setupEngine.createInitialGameState('TEST_DIAMOND', makeSlots(2), FIXED_START_CFG);

    // 1) 踩中地图西侧、东侧钻石格均奖励 +1000
    const westDiamond = MAP_NODE_MAP['n_diamond_west'];
    const eastDiamond = MAP_NODE_MAP['n_diamond_east'];
    expect(westDiamond.cashDelta).toBe(1000);
    expect(eastDiamond.cashDelta).toBe(1000);

    const p1Cash0 = state.players[0].cash;
    state.players[0].position = westDiamond.prev[0];
    new GameEngine(fixedRng([0.01])).applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.players[0].position).toBe('n_diamond_west');
    expect(state.players[0].cash).toBe(p1Cash0 + 1000);

    const p2Cash0 = state.players[1].cash;
    state.players[1].position = eastDiamond.prev[0];
    new GameEngine(fixedRng([0.01])).applyAction(state, 'p2', { type: 'ROLL_DICE' });
    expect(state.players[1].position).toBe('n_diamond_east');
    expect(state.players[1].cash).toBe(p2Cash0 + 1000);

    // 2) 抽中两张钻石卡(c_diamond_1 / c_diamond_2) 均奖励 +1000
    const diamondCards = CHANCE_CARDS.filter((c) => c.id.startsWith('c_diamond_'));
    expect(diamondCards).toHaveLength(2);
    for (const dCard of diamondCards) {
      const cardIdx = CHANCE_CARDS.indexOf(dCard);
      const eCard = new GameEngine(fixedRng([0.01, (cardIdx + 0.5) / CHANCE_CARDS.length]));
      const before = state.players[0].cash;
      state.currentPlayerIndex = 0;
      state.phase = 'WAIT_ROLL';
      state.players[0].position = 'seg_forest_2';
      eCard.applyAction(state, 'p1', { type: 'ROLL_DICE' });
      eCard.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
      expect(state.players[0].cash).toBe(before + 1000);
      eCard.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    }
  });

  it('全图包含 5 个红星格，绿星与神力加攻奇遇卡正确输出 3D 加攻播报 powerUpSummary', () => {
    const redStars = MAP_NODES.filter((n) => n.type === 'star' && n.starColor === 'red');
    expect(redStars.map((n) => n.id)).toEqual(
      expect.arrayContaining(['n_red_star_west', 'n_red_star_east'])
    );
    expect(redStars).toHaveLength(5);

    const engine = new GameEngine(fixedRng([0.01]));
    const state = engine.createInitialGameState('TEST_POWERUP', makeSlots(2), FIXED_START_CFG);
    // 给 p1 装备一只骑行动物
    const mountId = 'm_tiger';
    state.players[0].animals.push({
      instanceId: 'm_1',
      animalId: mountId,
      tileId: 'seg_forest_1',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    state.players[0].ridingAnimalId = 'm_1';
    state.board['seg_forest_1'].ownerId = 'p1';

    // 1) 踩中绿星 (+200)
    const greenNode = MAP_NODES.find((n) => n.type === 'star' && n.starColor === 'green')!;
    const baseAtk = getAnimalDef(mountId).attack;
    state.players[0].position = greenNode.prev[0];
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.publicBroadcast?.powerUpSummary).toEqual(
      expect.objectContaining({
        animalId: mountId,
        delta: 200,
        prevPower: baseAtk,
        newPower: baseAtk + 200,
        sourceLabel: '绿星祝福',
      })
    );

    // 2) 抽中不限标签的 buff_riding_attack 奇遇卡
    const buffCardIdx = CHANCE_CARDS.findIndex(
      (c) => c.effect.kind === 'buff_riding_attack' && !c.effect.requiredTag
    );
    expect(buffCardIdx).toBeGreaterThanOrEqual(0);
    const buffCard = CHANCE_CARDS[buffCardIdx];
    const buffDelta = buffCard.effect.kind === 'buff_riding_attack' ? buffCard.effect.amount : 0;

    const eCard = new GameEngine(fixedRng([0.01, (buffCardIdx + 0.5) / CHANCE_CARDS.length]));
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_2';
    eCard.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    eCard.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.pendingAction?.type).toBe('CHANCE_DISPLAY');
    if (state.pendingAction?.type === 'CHANCE_DISPLAY') {
      expect(state.pendingAction.powerUpSummary).toEqual(
        expect.objectContaining({
          animalId: mountId,
          delta: buffDelta,
          prevPower: baseAtk + 200,
          newPower: baseAtk + 200 + buffDelta,
        })
      );
    }
    eCard.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(state.publicBroadcast?.powerUpSummary).toEqual(
      expect.objectContaining({
        animalId: mountId,
        delta: buffDelta,
        prevPower: baseAtk + 200,
        newPower: baseAtk + 200 + buffDelta,
      })
    );
  });

  it('默认开局应随机洗牌玩家行动顺序，不再固定按进入房间顺序出手', () => {
    const slots = makeSlots(4);
    const seenFirstIds = new Set<string>();
    const seenOrders = new Set<string>();

    for (let i = 0; i < 16; i++) {
      const seedEngine = new GameEngine(fixedRng([(i * 0.19 + 0.05) % 1, (i * 0.37 + 0.11) % 1, (i * 0.53 + 0.23) % 1]));
      const state = seedEngine.createInitialGameState(`ORDER_${i}`, slots, DEFAULT_GAME_CONFIG);
      const ids = state.players.map((p) => p.id);
      expect(new Set(ids)).toEqual(new Set(['p1', 'p2', 'p3', 'p4']));
      expect(state.pendingAction).toEqual({ type: 'START_CORNER_ROLL', playerId: ids[0] });
      seenFirstIds.add(ids[0]);
      seenOrders.add(ids.join(','));
    }

    expect(seenOrders.size).toBeGreaterThan(1);
    expect(seenFirstIds.size).toBeGreaterThan(1);
  });

  it('支持配置棋盘投放动物数(30~90)、过路费倍率与开局自带初始坐骑', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const customCfg = {
      ...FIXED_START_CFG,
      boardAnimalCount: 40,
      tollMultiplier: 2,
      startWithFreeAnimal: true,
    };
    const state = engine.createInitialGameState('CUSTOM_CFG', makeSlots(2), customCfg);

    // 1) 棋盘动物格被均匀裁剪为恰好 40 格，多余的转为奇遇/宝箱
    expect(state.mapNodes!.filter((n) => n.type === 'animal')).toHaveLength(40);
    const activeAnimalTiles = Object.values(state.board).filter((t) => Boolean(t.animalId));
    expect(activeAnimalTiles).toHaveLength(40);

    // 2) 每位玩家开局赠送 1 只亲民初始坐骑（战力 220~360）并已自动骑行
    expect(state.players[0].animals).toHaveLength(1);
    expect(state.players[0].ridingAnimalId).toBe(state.players[0].animals[0].instanceId);
    expect(state.players[1].animals).toHaveLength(1);
    for (const p of state.players) {
      const starterDef = getAnimalDef(p.animals[0].animalId);
      expect(starterDef.attack).toBeGreaterThanOrEqual(220);
      expect(starterDef.attack).toBeLessThanOrEqual(360);
    }

    // 3) 过路费按 2x 倍率收取
    const tileId = activeAnimalTiles[0].nodeId;
    const def = getAnimalDef(state.board[tileId].animalId!);
    state.board[tileId].ownerId = 'p1';
    state.players[1].position = state.mapNodes!.find((n) => n.id === tileId)!.prev[0];
    state.currentPlayerIndex = 1;
    const cashP2Before = state.players[1].cash;
    engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    expect(state.players[1].cash).toBe(cashP2Before - def.defense * 2);

    // 4) 红星对决夺走无地块的初始随身坐骑不崩溃
    state.players[0].animals[0].bonusAttack = 500;
    state.players[0].position = 'branch_a2_3';
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('STAR_RED_SELECT');
    engine.applyAction(state, 'p1', { type: 'STAR_RED_CHOOSE', targetPlayerId: 'p2' });
    expect(state.players[0].animals).toHaveLength(2);
    expect(state.players[1].ridingAnimalId).toBeNull();
  });

  it('抽奖卡模式：经典/混乱已合入高压危机卡且淘金不包含，支持温和减攻与指定削弱对手坐骑', () => {
    // 1) 验证经典/混乱包含高压卡，困难模式惩罚与高压占比显著偏高，福利模式不包含高压卡且惩罚极少
    let hcPenalty = 0;
    let hcExclusiveSeen = false;
    let classicHardcoreSeen = false;
    let chaosHardcoreSeen = false;
    let wfPenalty = 0;
    let wfHardcoreSeen = false;
    for (let i = 0; i < 400; i++) {
      const r = ((i * 37 + 13) % 400) / 400;
      const cClassic = pickChanceCardByMode('classic', () => r);
      if (cClassic.hardcoreOnly) classicHardcoreSeen = true;

      const cChaos = pickChanceCardByMode('chaos', () => r);
      if (cChaos.hardcoreOnly) chaosHardcoreSeen = true;

      const cHc = pickChanceCardByMode('hardcore', () => r);
      if (cHc.category === 'penalty') hcPenalty++;
      if (cHc.hardcoreOnly) hcExclusiveSeen = true;

      const cWf = pickChanceCardByMode('welfare', () => r);
      if (cWf.category === 'penalty') wfPenalty++;
      if (cWf.hardcoreOnly) wfHardcoreSeen = true;
    }
    expect(classicHardcoreSeen).toBe(true);
    expect(chaosHardcoreSeen).toBe(true);
    expect(hcExclusiveSeen).toBe(true);
    expect(hcPenalty).toBeGreaterThan(180); // > 45%
    expect(wfHardcoreSeen).toBe(false);
    expect(wfPenalty).toBeLessThan(35);

    // 2) 测试主动点名送进魔鬼转盘（CHANCE_TARGET_SELECT）
    const targetLoopIdx = CHANCE_CARDS.findIndex((c) => c.effect.kind === 'send_opponent_loop_target');
    expect(targetLoopIdx).toBeGreaterThanOrEqual(0);
    const engine = new GameEngine(fixedRng([0.01, (targetLoopIdx + 0.5) / CHANCE_CARDS.length]));
    const state = new GameEngine().createInitialGameState('TARGET_LOOP', makeSlots(3), FIXED_START_CFG);

    state.players[0].position = 'seg_forest_2';
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    engine.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    engine.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(state.phase).toBe('CHANCE_TARGET_SELECT');
    expect(state.pendingAction?.type).toBe('CHANCE_TARGET_SELECT');

    engine.applyAction(state, 'p1', { type: 'CHANCE_CHOOSE_TARGET', targetPlayerId: 'p3' });
    expect(state.players[2].position).toBe('branch_c2_1');

    // 3) 测试自身温和减攻卡 (-120) 与指定削弱对手坐骑卡 (-200)
    expect(HARDCORE_CHANCE_CARDS.length).toBeGreaterThanOrEqual(6);
    const selfDebuffIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_debuff_100');
    const targetDebuffIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_target_debuff_150');
    expect(selfDebuffIdx).toBeGreaterThanOrEqual(0);
    expect(targetDebuffIdx).toBeGreaterThanOrEqual(0);

    const engineDebuff = new GameEngine(fixedRng([0.01, (selfDebuffIdx + 0.5) / CHANCE_CARDS.length]));
    const debuffState = new GameEngine().createInitialGameState('DEBUFF_TEST', makeSlots(2), FIXED_START_CFG);
    // 给 p1 装一只 460 战力的动物并设为主骑行，给 p2 装一只 460 战力动物并设为主骑行
    debuffState.players[0].animals = [{
      instanceId: 'p1_d',
      animalId: 'm_goat',
      tileId: 'seg_forest_1',
      bonusAttack: 0,
      acquiredRound: 1,
    }];
    debuffState.players[0].ridingAnimalId = 'p1_d';
    debuffState.players[1].animals = [{
      instanceId: 'p2_d',
      animalId: 'm_goat',
      tileId: 'seg_forest_4',
      bonusAttack: 0,
      acquiredRound: 1,
    }];
    debuffState.players[1].ridingAnimalId = 'p2_d';

    const p1Before = debuffState.players[0].animals[0].bonusAttack;
    debuffState.players[0].position = 'seg_forest_2';
    engineDebuff.applyAction(debuffState, 'p1', { type: 'ROLL_DICE' });
    engineDebuff.applyAction(debuffState, 'p1', { type: 'CHANCE_DRAW' });
    engineDebuff.applyAction(debuffState, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(debuffState.players[0].animals[0].bonusAttack).toBe(p1Before - 120);

    // 轮到 p2 抽指定削弱卡削弱 p1 坐骑 (-200)
    const engineTargetDebuff = new GameEngine(
      fixedRng([0.01, (targetDebuffIdx + 0.5) / CHANCE_CARDS.length])
    );
    debuffState.currentPlayerIndex = 1;
    debuffState.phase = 'WAIT_ROLL';
    debuffState.players[1].position = 'seg_forest_2';
    engineTargetDebuff.applyAction(debuffState, 'p2', { type: 'ROLL_DICE' });
    engineTargetDebuff.applyAction(debuffState, 'p2', { type: 'CHANCE_DRAW' });
    engineTargetDebuff.applyAction(debuffState, 'p2', { type: 'CHANCE_CONFIRM' });
    expect(debuffState.phase).toBe('CHANCE_TARGET_SELECT');
    expect(debuffState.pendingAction?.type).toBe('CHANCE_TARGET_SELECT');
    engineTargetDebuff.applyAction(debuffState, 'p2', { type: 'CHANCE_CHOOSE_TARGET', targetPlayerId: 'p1' });
    expect(debuffState.players[0].animals[0].bonusAttack).toBe(p1Before - 320);
  });

  it('十字起点小转盘(默认启用)：4格无任何事件，路过出口不出圈，唯有恰好踩停在出口才返回起点；关闭则直通起点', () => {
    // 1) 启用十字起点（默认 true）：从 seg_return_6 步入 cross_loop_1，投 3 点路过出口停在 cross_loop_4
    const engineLoop = new GameEngine(fixedRng([0.45])); // floor(0.45*6)+1 = 3 点
    const stateLoop = engineLoop.createInitialGameState('CROSS_ON', makeSlots(2), {
      ...FIXED_START_CFG,
      crossStartLoop: true,
    });
    expect(stateLoop.players[0].cash).toBe(3000);
    stateLoop.players[0].position = 'seg_return_6';
    engineLoop.applyAction(stateLoop, 'p1', { type: 'ROLL_DICE' });
    // 1步进 cross_loop_1 -> 2步 cross_loop_2 -> 3步 cross_loop_3(出口路过不出去!) -> 第3步落 cross_loop_4? 等等：seg_return_6 +1=cross_loop_1, +2=cross_loop_2, +3=cross_loop_3(出口)!
    // 所以投 4 点(0.6)才路过出口落于 cross_loop_4！
    expect(stateLoop.players[0].position).toBe('n_start');

    // 再从 cross_loop_1 投 3 点路过出口停在 cross_loop_4，验证滞留转盘且无任何事件/资金变化
    const engineStay = new GameEngine(fixedRng([0.55])); // floor(0.55*6)+1 = 4 点
    stateLoop.currentPlayerIndex = 0;
    stateLoop.phase = 'WAIT_ROLL';
    stateLoop.players[0].position = 'cross_loop_1';
    const cashBefore = stateLoop.players[0].cash;
    engineStay.applyAction(stateLoop, 'p1', { type: 'ROLL_DICE' });
    // 1->2->3(出口路过)->4->1：投 4 点正好在 4 格环转一圈回到 cross_loop_1（仍在十字转盘内部且资金零变动）
    expect(stateLoop.players[0].position).toBe('cross_loop_1');
    expect(stateLoop.players[0].cash).toBe(cashBefore);
    expect(stateLoop.phase).toBe('WAIT_ROLL');

    // 再投 2 点从 cross_loop_1 -> cross_loop_2 -> cross_loop_3(出口恰好停步) -> 出圈落至 n_start
    const engineExit = new GameEngine(fixedRng([0.25])); // floor(0.25*6)+1 = 2 点
    stateLoop.currentPlayerIndex = 0;
    stateLoop.phase = 'WAIT_ROLL';
    engineExit.applyAction(stateLoop, 'p1', { type: 'ROLL_DICE' });
    expect(stateLoop.players[0].position).toBe('n_start');

    // 2) 关闭十字起点：地图不含 cross_loop_* 节点，seg_return_6 直接连向 n_start
    const engineOff = new GameEngine(fixedRng([0.01]));
    const stateOff = engineOff.createInitialGameState('CROSS_OFF', makeSlots(2), {
      ...FIXED_START_CFG,
      crossStartLoop: false,
    });
    expect(stateOff.mapNodes?.some((n) => n.id.startsWith('cross_loop_'))).toBe(false);
    stateOff.players[0].position = 'seg_return_6';
    engineOff.applyAction(stateOff, 'p1', { type: 'ROLL_DICE' });
    expect(stateOff.players[0].position).toBe('n_start');
  });

  it('自家领地补贴默认关闭（无事发生），开启后踩自家动物获得 +100 金币与 +50 攻击', () => {
    const firstAnimalNode = MAP_NODES.find((n) => n.type === 'animal' && n.id === 'seg_forest_1')!;
    expect(firstAnimalNode).toBeDefined();

    // 默认 homeTileBonus=false：踩自家动物格现金与 bonusAttack 均不变
    const engineDefault = new GameEngine(fixedRng([0.01]));
    const stateDefault = engineDefault.createInitialGameState('HOME_OFF', makeSlots(2), {
      ...FIXED_START_CFG,
      dynamicMap: false,
    });
    expect(stateDefault.config.homeTileBonus).toBe(false);
    const tileDefId = stateDefault.board['seg_forest_1'].animalId!;
    stateDefault.board['seg_forest_1'].ownerId = 'p1';
    stateDefault.players[0].animals.push({
      instanceId: 'owned_test_1',
      animalId: tileDefId,
      tileId: 'seg_forest_1',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    stateDefault.players[0].position = 'n_start';
    const cashOffBefore = stateDefault.players[0].cash;
    engineDefault.applyAction(stateDefault, 'p1', { type: 'ROLL_DICE' });
    expect(stateDefault.players[0].position).toBe('seg_forest_1');
    expect(stateDefault.players[0].cash).toBe(cashOffBefore);
    expect(stateDefault.players[0].animals[0].bonusAttack).toBe(0);
    expect(stateDefault.players[0].ridingAnimalId).toBeNull();

    // 开启 homeTileBonus=true：踩自家动物格 +100 金币、bonusAttack +50，若未骑行则自动骑乘
    const engineOn = new GameEngine(fixedRng([0.01]));
    const stateOn = engineOn.createInitialGameState('HOME_ON', makeSlots(2), {
      ...FIXED_START_CFG,
      dynamicMap: false,
      homeTileBonus: true,
    });
    const tileOnAnimalId = stateOn.board['seg_forest_1'].animalId!;
    stateOn.board['seg_forest_1'].ownerId = 'p1';
    stateOn.players[0].animals.push({
      instanceId: 'owned_test_2',
      animalId: tileOnAnimalId,
      tileId: 'seg_forest_1',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    stateOn.players[0].position = 'n_start';
    const cashOnBefore = stateOn.players[0].cash;
    engineOn.applyAction(stateOn, 'p1', { type: 'ROLL_DICE' });
    expect(stateOn.players[0].position).toBe('seg_forest_1');
    expect(stateOn.players[0].cash).toBe(cashOnBefore + 100);
    expect(stateOn.players[0].animals[0].bonusAttack).toBe(50);
    expect(stateOn.players[0].ridingAnimalId).toBe('owned_test_2');
  });

  it('奇遇抽奖条件奖励与缺失惩罚卡应生成 matchedAnimalsInfo 展示关联动物', () => {
    const flyAnimal = ANIMALS.find((a) => a.tags.includes('fly'))!;
    const swimAnimal = ANIMALS.find((a) => a.tags.includes('swim'))!;
    const plainAnimal = ANIMALS.find((a) => !a.tags.includes('fly') && !a.tags.includes('swim'))!;
    expect(flyAnimal).toBeDefined();
    expect(swimAnimal).toBeDefined();
    expect(plainAnimal).toBeDefined();

    const flyBonusIdx = CHANCE_CARDS.findIndex(
      (c) => c.effect.kind === 'bonus_if_has_tag' && c.effect.tag === 'fly',
    );
    const swimPenaltyIdx = CHANCE_CARDS.findIndex(
      (c) => c.effect.kind === 'penalty_if_missing_tag' && c.effect.tag === 'swim',
    );
    expect(flyBonusIdx).toBeGreaterThanOrEqual(0);
    expect(swimPenaltyIdx).toBeGreaterThanOrEqual(0);

    const baseCfg = {
      ...FIXED_START_CFG,
      dynamicMap: false,
      chanceCardMode: 'classic' as const,
    };

    // 1) 条件发奖命中：拥有带 fly 标签的动物
    const e1 = new GameEngine(fixedRng([0.01, (flyBonusIdx + 0.5) / CHANCE_CARDS.length]));
    const s1 = new GameEngine().createInitialGameState('CHANCE_MATCH_1', makeSlots(2), baseCfg);
    s1.players[0].position = 'seg_forest_2'; // +1 步进入 seg_forest_3 (chance)
    s1.players[0].animals.push({
      instanceId: 'a_fly_1',
      animalId: flyAnimal.id,
      tileId: 'seg_forest_1',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    e1.applyAction(s1, 'p1', { type: 'ROLL_DICE' });
    e1.applyAction(s1, 'p1', { type: 'CHANCE_DRAW' });
    expect(s1.pendingAction?.type).toBe('CHANCE_DISPLAY');
    if (s1.pendingAction?.type === 'CHANCE_DISPLAY') {
      expect(s1.pendingAction.cashDelta).toBeGreaterThan(0);
      expect(s1.pendingAction.matchedAnimalsInfo?.tone).toBe('good');
      expect(s1.pendingAction.matchedAnimalsInfo?.animalIds).toEqual([flyAnimal.id]);
      expect(s1.pendingAction.outcomeText).toContain(flyAnimal.name);
    }

    // 2) 条件发奖未命中：仅有非 fly 动物
    const e2 = new GameEngine(fixedRng([0.01, (flyBonusIdx + 0.5) / CHANCE_CARDS.length]));
    const s2 = new GameEngine().createInitialGameState('CHANCE_MATCH_2', makeSlots(2), baseCfg);
    s2.players[0].position = 'seg_forest_2';
    s2.players[0].animals.push({
      instanceId: 'a_plain_1',
      animalId: plainAnimal.id,
      tileId: 'seg_forest_1',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    e2.applyAction(s2, 'p1', { type: 'ROLL_DICE' });
    e2.applyAction(s2, 'p1', { type: 'CHANCE_DRAW' });
    expect(s2.pendingAction?.type).toBe('CHANCE_DISPLAY');
    if (s2.pendingAction?.type === 'CHANCE_DISPLAY') {
      expect(s2.pendingAction.cashDelta).toBe(0);
      expect(s2.pendingAction.matchedAnimalsInfo?.tone).toBe('bad');
      expect(s2.pendingAction.matchedAnimalsInfo?.animalIds).toEqual([]);
    }

    // 3) 缺少标签惩罚免罚：拥有 swim 动物
    const e3 = new GameEngine(fixedRng([0.01, (swimPenaltyIdx + 0.5) / CHANCE_CARDS.length]));
    const s3 = new GameEngine().createInitialGameState('CHANCE_MATCH_3', makeSlots(2), baseCfg);
    s3.players[0].position = 'seg_forest_2';
    s3.players[0].animals.push({
      instanceId: 'a_swim_1',
      animalId: swimAnimal.id,
      tileId: 'seg_forest_1',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    e3.applyAction(s3, 'p1', { type: 'ROLL_DICE' });
    e3.applyAction(s3, 'p1', { type: 'CHANCE_DRAW' });
    expect(s3.pendingAction?.type).toBe('CHANCE_DISPLAY');
    if (s3.pendingAction?.type === 'CHANCE_DISPLAY') {
      expect(s3.pendingAction.cashDelta).toBe(0);
      expect(s3.pendingAction.matchedAnimalsInfo?.tone).toBe('good');
      expect(s3.pendingAction.matchedAnimalsInfo?.animalIds).toEqual([swimAnimal.id]);
      expect(s3.pendingAction.outcomeText).toContain(swimAnimal.name);
    }

    // 4) 缺少标签受罚但名下有其他动物：应列出名下现有动物以便核对
    const e4 = new GameEngine(fixedRng([0.01, (swimPenaltyIdx + 0.5) / CHANCE_CARDS.length]));
    const s4 = new GameEngine().createInitialGameState('CHANCE_MATCH_4', makeSlots(2), baseCfg);
    s4.players[0].position = 'seg_forest_2';
    s4.players[0].animals.push({
      instanceId: 'a_plain_2',
      animalId: plainAnimal.id,
      tileId: 'seg_forest_1',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    e4.applyAction(s4, 'p1', { type: 'ROLL_DICE' });
    e4.applyAction(s4, 'p1', { type: 'CHANCE_DRAW' });
    expect(s4.pendingAction?.type).toBe('CHANCE_DISPLAY');
    if (s4.pendingAction?.type === 'CHANCE_DISPLAY') {
      expect(s4.pendingAction.cashDelta).toBeLessThan(0);
      expect(s4.pendingAction.matchedAnimalsInfo?.tone).toBe('bad');
      expect(s4.pendingAction.matchedAnimalsInfo?.animalIds).toEqual([plainAnimal.id]);
    }
  });

  it('生态套装羁绊（可选开关）：默认关闭；开启后同生态满 3 只过路费 +20% 且单只封顶 +200', () => {
    const oceanAnimals = ANIMALS.filter((a) => a.biome === 'ocean').sort((a, b) => a.defense - b.defense);
    const smallOcean = oceanAnimals[0]; // 较低过路费，验证 +20%
    const midOcean = oceanAnimals[1];
    const giantOcean = oceanAnimals[oceanAnimals.length - 1]; // 高过路费（如蓝鲸 defense=1600 -> 20%=320，封顶 200）
    expect(smallOcean).toBeDefined();
    expect(giantOcean.defense * 0.2).toBeGreaterThan(200);

    // 1) 开启 ecosystemSynergy，p2 先只有 2 只海洋动物 -> 过路费无加成
    const eOn = new GameEngine(fixedRng([0.01]));
    const sOn = eOn.createInitialGameState('SYNERGY_ON', makeSlots(2), {
      ...FIXED_START_CFG,
      dynamicMap: false,
      ecosystemSynergy: true,
    });
    expect(sOn.config.ecosystemSynergy).toBe(true);
    sOn.board['seg_forest_1'].animalId = smallOcean.id;
    sOn.board['seg_forest_1'].ownerId = 'p2';
    sOn.players[1].animals.push(
      {
        instanceId: 'oc_1',
        animalId: smallOcean.id,
        tileId: 'seg_forest_1',
        bonusAttack: 0,
        acquiredRound: 1,
      },
      {
        instanceId: 'oc_2',
        animalId: midOcean.id,
        tileId: 'seg_forest_2',
        bonusAttack: 0,
        acquiredRound: 1,
      },
    );
    sOn.players[0].position = 'n_start';
    const cash2Before = sOn.players[0].cash;
    eOn.applyAction(sOn, 'p1', { type: 'ROLL_DICE' });
    expect(sOn.players[0].cash).toBe(cash2Before - smallOcean.defense);

    // 2) p2 凑齐第 3 只海洋动物（巨型海洋生物），p1 分别踩小海洋与巨海洋验证 +20% 与封顶 +200
    sOn.board['seg_forest_4'].animalId = giantOcean.id;
    sOn.board['seg_forest_4'].ownerId = 'p2';
    sOn.players[1].animals.push({
      instanceId: 'oc_3',
      animalId: giantOcean.id,
      tileId: 'seg_forest_4',
      bonusAttack: 0,
      acquiredRound: 1,
    });

    sOn.currentPlayerIndex = 0;
    sOn.phase = 'WAIT_ROLL';
    sOn.players[0].position = 'n_start';
    const cashSmallBefore = sOn.players[0].cash;
    eOn.applyAction(sOn, 'p1', { type: 'ROLL_DICE' });
    const expectedSmallToll = smallOcean.defense + Math.min(200, Math.round(smallOcean.defense * 0.2));
    expect(sOn.players[0].cash).toBe(cashSmallBefore - expectedSmallToll);

    sOn.currentPlayerIndex = 0;
    sOn.phase = 'WAIT_ROLL';
    sOn.players[0].position = 'seg_forest_3'; // +1 步进 seg_forest_4
    const cashGiantBefore = sOn.players[0].cash;
    eOn.applyAction(sOn, 'p1', { type: 'ROLL_DICE' });
    expect(sOn.players[0].cash).toBe(cashGiantBefore - (giantOcean.defense + 200));

    // 3) 关闭 ecosystemSynergy 时，即使满 3 只同生态也不加收
    const eOff = new GameEngine(fixedRng([0.01]));
    const sOff = eOff.createInitialGameState('SYNERGY_OFF', makeSlots(2), {
      ...FIXED_START_CFG,
      dynamicMap: false,
      ecosystemSynergy: false,
    });
    sOff.board['seg_forest_1'].animalId = smallOcean.id;
    sOff.board['seg_forest_1'].ownerId = 'p2';
    sOff.players[1].animals.push(
      { instanceId: 'o1', animalId: smallOcean.id, tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'o2', animalId: midOcean.id, tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'o3', animalId: giantOcean.id, tileId: 'seg_forest_4', bonusAttack: 0, acquiredRound: 1 },
    );
    sOff.players[0].position = 'n_start';
    const cashOffBefore = sOff.players[0].cash;
    eOff.applyAction(sOff, 'p1', { type: 'ROLL_DICE' });
    expect(sOff.players[0].cash).toBe(cashOffBefore - smallOcean.defense);
  });

  it('红星决斗拼点波动（可选开关）：开启后双方各投 D6×50 加入战力，支持爆冷以弱胜强', () => {
    const prevOfRed = MAP_NODES.find(
      (n) =>
        n.next.length === 1 &&
        MAP_NODE_MAP[n.next[0]]?.type === 'star' &&
        MAP_NODE_MAP[n.next[0]]?.starColor === 'red'
    )!;
    expect(prevOfRed).toBeDefined();
    const weakAnimal = ANIMALS.find((a) => a.attack === 300) ?? ANIMALS[0];
    const strongerAnimal = ANIMALS.find((a) => a.attack === weakAnimal.attack + 150) ?? ANIMALS[1];

    const setupEngine = new GameEngine();
    const state = setupEngine.createInitialGameState('RED_DICE', makeSlots(2), {
      ...FIXED_START_CFG,
      dynamicMap: false,
      redStarDuelDice: true,
    });
    // 使用独立固定 RNG 执行本局红星投步与拼点：0.01(进红星投1步) -> 0.99(攻击方拼点6 => +300) -> 0.01(防守方拼点1 => +50)
    const engine = new GameEngine(fixedRng([0.01, 0.99, 0.01]));

    state.players[0].animals.push({
      instanceId: 'p1_mount',
      animalId: weakAnimal.id,
      tileId: 'seg_forest_1',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    state.players[0].ridingAnimalId = 'p1_mount';
    state.board['seg_forest_1'].animalId = weakAnimal.id;
    state.board['seg_forest_1'].ownerId = 'p1';

    state.players[1].animals.push({
      instanceId: 'p2_mount',
      animalId: strongerAnimal.id,
      tileId: 'seg_forest_2',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    state.players[1].ridingAnimalId = 'p2_mount';
    state.board['seg_forest_2'].animalId = strongerAnimal.id;
    state.board['seg_forest_2'].ownerId = 'p2';

    state.players[0].position = prevOfRed.id;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('STAR_RED_SELECT');

    engine.applyAction(state, 'p1', { type: 'STAR_RED_CHOOSE', targetPlayerId: 'p2' });
    // 开启红星拼点波动后，进入双方轮流投掷拼点骰阶段：先轮到攻方 p1
    expect(state.phase).toBe('STAR_RED_DUEL_ROLL');
    expect(getPendingActorId(state)).toBe('p1');
    expect(() => engine.applyAction(state, 'p2', { type: 'STAR_RED_DUEL_ROLL' })).toThrow(/当前不是你的回合/);

    // 攻方 p1 投出 6 点(+300)，轮到守方 p2
    engine.applyAction(state, 'p1', { type: 'STAR_RED_DUEL_ROLL' });
    expect(state.phase).toBe('STAR_RED_DUEL_ROLL');
    expect(getPendingActorId(state)).toBe('p2');
    if (state.pendingAction?.type === 'STAR_RED_DUEL_ROLL') {
      expect(state.pendingAction.turnRole).toBe('defender');
      expect(state.pendingAction.attackerDice).toBe(6);
    }
    expect(() => engine.applyAction(state, 'p1', { type: 'STAR_RED_DUEL_ROLL' })).toThrow(/当前不是你的回合/);

    // 守方 p2 投出 1 点(+50)，触发最终爆冷结算
    engine.applyAction(state, 'p2', { type: 'STAR_RED_DUEL_ROLL' });

    const expectedAtkPower = weakAnimal.attack + 300;
    const expectedDefPower = strongerAnimal.attack + 50;
    expect(expectedAtkPower).toBeGreaterThan(expectedDefPower);
    expect(state.lastStep?.battleSummary?.winnerId).toBe('p1');
    expect(state.lastStep?.battleSummary?.attackerDice).toBe(6);
    expect(state.lastStep?.battleSummary?.defenderDice).toBe(1);
    expect(state.lastStep?.battleSummary?.attackerBasePower).toBe(weakAnimal.attack);
    expect(state.lastStep?.battleSummary?.defenderBasePower).toBe(strongerAnimal.attack);
    expect(state.lastStep?.battleSummary?.attackerPower).toBe(expectedAtkPower);
    expect(state.lastStep?.battleSummary?.defenderPower).toBe(expectedDefPower);
    expect(state.players[0].animals).toHaveLength(2);
    expect(state.players[1].ridingAnimalId).toBeNull();
  });

  it('策略手牌槽：默认关闭；开启后 43 张按 4/4/4/4/3/3/3/3/2/2/2/2/2/2/2/1 分布，满 3 张抽卡支持自选替换或放弃（不再折算200），16 种卡机制与每回合限 1 张完整生效', () => {
    expect(DEFAULT_GAME_CONFIG.strategyCards).toBe(false);
    expect(STRATEGY_CHANCE_CARDS).toHaveLength(43);
    expect(STRATEGY_CHANCE_CARDS.filter((c) => c.effect.kind === 'gain_strategy_card' && c.effect.cardKind === 'odd_dice')).toHaveLength(2);
    expect(STRATEGY_CHANCE_CARDS.filter((c) => c.effect.kind === 'gain_strategy_card' && c.effect.cardKind === 'even_dice')).toHaveLength(2);
    expect(STRATEGY_CHANCE_CARDS.filter((c) => c.effect.kind === 'gain_strategy_card' && c.effect.cardKind === 'duel_challenge')).toHaveLength(4);
    expect(STRATEGY_CHANCE_CARDS.filter((c) => c.effect.kind === 'gain_strategy_card' && c.effect.cardKind === 'team_duel_challenge')).toHaveLength(2);
    expect(STRATEGY_CHANCE_CARDS.filter((c) => c.effect.kind === 'gain_strategy_card' && c.effect.cardKind === 'freeze_turn')).toHaveLength(3);
    expect(STRATEGY_CHANCE_CARDS.filter((c) => c.effect.kind === 'gain_strategy_card' && c.effect.cardKind === 'nullify')).toHaveLength(3);
    expect(STRATEGY_CHANCE_CARDS.filter((c) => c.effect.kind === 'gain_strategy_card' && c.effect.cardKind === 'cash_raid')).toHaveLength(3);
    expect(STRATEGY_CHANCE_CARDS.filter((c) => c.effect.kind === 'gain_strategy_card' && c.effect.cardKind === 'cull_animal')).toHaveLength(2);
    expect(STRATEGY_CHANCE_CARDS.filter((c) => c.effect.kind === 'gain_strategy_card' && c.effect.cardKind === 'banish_loop')).toHaveLength(2);
    expect(STRATEGY_CHANCE_CARDS.filter((c) => c.effect.kind === 'gain_strategy_card' && c.effect.cardKind === 'swap_mount')).toHaveLength(1);

    // 1) 未开启时不会抽到策略手牌；开启后满 3 张再抽策略卡不再自动折算 200 金币，支持自选替换旧牌或放弃新牌
    const classicPool = [...CHANCE_CARDS, ...STRATEGY_CHANCE_CARDS];
    const stratIdx = classicPool.findIndex((c) => c.id === 'c_strat_odd_dice_1');
    expect(stratIdx).toBeGreaterThanOrEqual(CHANCE_CARDS.length);

    for (let i = 0; i < 300; i++) {
      const cOff = pickChanceCardByMode('classic', () => i / 300, false);
      expect(cOff.strategyPoolOnly).toBeFalsy();
    }

    // classic 模式下策略卡权重为 0.41，基础卡占 136 / 152.81 ≈ 89.0%，故 rng >= 0.90 稳定命中策略手牌
    const drawEngine = new GameEngine(fixedRng([0.01, 0.99]));
    const sDraw = new GameEngine().createInitialGameState('STRAT_DRAW', makeSlots(2), {
      ...FIXED_START_CFG,
      strategyCards: true,
    });
    sDraw.players[0].strategyCards = ['odd_dice', 'double_dice', 'power_rage']; // 已满 3 张
    const cashBefore = sDraw.players[0].cash;
    sDraw.players[0].position = 'seg_forest_2'; // 下1步 seg_forest_3 (chance)
    drawEngine.applyAction(sDraw, 'p1', { type: 'ROLL_DICE' });
    drawEngine.applyAction(sDraw, 'p1', { type: 'CHANCE_DRAW' });
    expect(sDraw.phase).toBe('CHANCE_DISPLAY');
    const drawnPending = sDraw.pendingAction!;
    expect(drawnPending.type).toBe('CHANCE_DISPLAY');
    if (drawnPending.type !== 'CHANCE_DISPLAY') return;
    const newDrawnCard = drawnPending.pendingStrategyCard!;
    expect(newDrawnCard).toBeTruthy();

    // 越界槽位报错拦截
    expect(() =>
      drawEngine.applyAction(sDraw, 'p1', { type: 'CHANCE_CONFIRM', replaceStrategyIndex: 5 })
    ).toThrow(/无效的策略手牌替换槽位/);

    // 选择替换第 2 张（index 1 -> double_dice）
    drawEngine.applyAction(sDraw, 'p1', { type: 'CHANCE_CONFIRM', replaceStrategyIndex: 1 });
    expect(sDraw.players[0].strategyCards).toEqual(['odd_dice', newDrawnCard, 'power_rage']);
    expect(sDraw.players[0].cash).toBe(cashBefore); // 不再发 +200 金币
    expect(sDraw.publicBroadcast?.title).toContain('替换策略手牌');

    // 再抽一次满槽策略卡并选择放弃新卡（replaceStrategyIndex: null）
    sDraw.currentPlayerIndex = 0;
    sDraw.phase = 'WAIT_ROLL';
    sDraw.players[0].position = 'seg_forest_2';
    drawEngine.applyAction(sDraw, 'p1', { type: 'ROLL_DICE' });
    drawEngine.applyAction(sDraw, 'p1', { type: 'CHANCE_DRAW' });
    const handSnapshot = [...(sDraw.players[0].strategyCards ?? [])];
    drawEngine.applyAction(sDraw, 'p1', { type: 'CHANCE_CONFIRM', replaceStrategyIndex: null });
    expect(sDraw.players[0].strategyCards).toEqual(handSnapshot);
    expect(sDraw.players[0].cash).toBe(cashBefore);

    // 验证 AIController 在满槽抽到高价值遥控骰卡时会替换掉评分最低的手牌
    const aiCtrl = new AIController();
    sDraw.players[0].isAI = true;
    sDraw.players[0].strategyCards = ['odd_dice', 'double_dice', 'power_rage'];
    sDraw.currentPlayerIndex = 0;
    sDraw.phase = 'CHANCE_DISPLAY';
    sDraw.pendingAction = {
      type: 'CHANCE_DISPLAY',
      playerId: 'p1',
      card: STRATEGY_CHANCE_CARDS.find((c) => c.id.startsWith('c_strat_remote_dice'))!,
      outcomeText: '手牌已满',
      cashDelta: 0,
      needsDebtSettle: false,
      pendingStrategyCard: 'remote_dice',
    };
    const aiDecision = aiCtrl.decideAction(sDraw);
    expect(aiDecision).toEqual({ type: 'CHANCE_CONFIRM', replaceStrategyIndex: 0 });

    // 2) 测试单数幸运骰（必出1/3/5）、双数幸运骰（必出2/4/6）、每回合限用 1 张、双骰狂飙、遥控命运骰、寒冰拖步咒
    const ePlay = new GameEngine(fixedRng([0.0])); // 单数幸运骰抽中 [1,3,5][0] = 1 点
    const st = ePlay.createInitialGameState('STRAT_PLAY', makeSlots(2), {
      ...FIXED_START_CFG,
      strategyCards: true,
    });
    const finishIfBuyOrChance = (engineRef: GameEngine, sRef: typeof st, pid: string) => {
      if (sRef.phase === 'BUY_PROMPT') {
        engineRef.applyAction(sRef, pid, { type: 'BUY_DECISION', buy: false });
      }
    };
    st.players[0].strategyCards = ['odd_dice', 'double_dice'];
    st.players[0].position = 'seg_forest_1';
    ePlay.applyAction(st, 'p1', { type: 'USE_STRATEGY_CARD', cardKind: 'odd_dice' });
    expect(() =>
      ePlay.applyAction(st, 'p1', { type: 'USE_STRATEGY_CARD', cardKind: 'double_dice' })
    ).toThrow(/每回合限用 1 张/);
    ePlay.applyAction(st, 'p1', { type: 'ROLL_DICE' });
    // odd_dice 在 rng=0.0 时掷出 1 点，从 seg_forest_1 前进 1 步到 seg_forest_2
    expect(st.lastStep?.diceValue).toBe(1);
    expect(st.players[0].position).toBe('seg_forest_2');
    finishIfBuyOrChance(ePlay, st, 'p1');
    expect(st.currentPlayerIndex).toBe(1);

    // 独立验证 even_dice（rng=0.0 -> 2点, rng=0.5 -> 4点, rng=0.99 -> 6点）与 odd_dice（rng=0.5 -> 3点, rng=0.99 -> 5点）
    for (const [cardKind, rngVal, expectedDice] of [
      ['even_dice', 0.0, 2],
      ['even_dice', 0.5, 4],
      ['even_dice', 0.99, 6],
      ['odd_dice', 0.5, 3],
      ['odd_dice', 0.99, 5],
    ] as const) {
      const eParity = new GameEngine(fixedRng([rngVal]));
      const sParity = eParity.createInitialGameState('PARITY', makeSlots(2), {
        ...FIXED_START_CFG,
        strategyCards: true,
      });
      sParity.players[0].strategyCards = [cardKind];
      sParity.players[0].position = 'seg_forest_1';
      eParity.applyAction(sParity, 'p1', { type: 'USE_STRATEGY_CARD', cardKind });
      eParity.applyAction(sParity, 'p1', { type: 'ROLL_DICE' });
      expect(sParity.lastStep?.diceValue).toBe(expectedDice);
    }

    // 下一位 p2 给 p1 上寒冰拖步咒后投骰
    st.players[1].strategyCards = ['slow_curse', 'remote_dice'];
    ePlay.applyAction(st, 'p2', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'slow_curse',
      targetPlayerId: 'p1',
    });
    expect(st.players[0].tempSlowCurse).toBe(true);
    expect(() =>
      ePlay.applyAction(st, 'p2', { type: 'USE_STRATEGY_CARD', cardKind: 'remote_dice', remoteSteps: 2 })
    ).toThrow(/每回合限用 1 张/);
    st.players[1].position = 'n_start';
    ePlay.applyAction(st, 'p2', { type: 'ROLL_DICE' });
    finishIfBuyOrChance(ePlay, st, 'p2');
    expect(st.currentPlayerIndex).toBe(0);

    // p1 切回 WAIT_ROLL：测试用双骰本来投出 6+6=12，因中寒冰咒被限走 2 步
    const eHighRoll = new GameEngine(fixedRng([0.99, 0.99])); // rollD6 = 6
    st.players[0].strategyCards = ['double_dice'];
    st.players[0].position = 'n_start';
    eHighRoll.applyAction(st, 'p1', { type: 'USE_STRATEGY_CARD', cardKind: 'double_dice' });
    eHighRoll.applyAction(st, 'p1', { type: 'ROLL_DICE' });
    expect(st.lastStep?.diceValues).toEqual([6, 6]);
    expect(st.lastStep?.pathTaken).toHaveLength(3); // 起点 + 实际移动 2 步
    expect(st.players[0].tempSlowCurse).toBe(false);
    finishIfBuyOrChance(eHighRoll, st, 'p1');
    expect(st.currentPlayerIndex).toBe(1);

    // 3) 测试 p2 使用移形换影 & 遥控命运骰直接走 3 步
    st.players[1].strategyCards = ['swap_position'];
    st.players[0].position = 'seg_forest_1';
    st.players[1].position = 'n_start';
    ePlay.applyAction(st, 'p2', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'swap_position',
      targetPlayerId: 'p1',
    });
    expect(st.players[1].position).toBe('seg_forest_1');
    expect(st.players[0].position).toBe('n_start');
    expect(st.phase).toBe('WAIT_ROLL');
    ePlay.applyAction(st, 'p2', { type: 'ROLL_DICE' });
    finishIfBuyOrChance(ePlay, st, 'p2');

    // 再切到 p1 测试遥控命运骰直接走 2 步（停到 seg_forest_2）
    st.players[0].strategyCards = ['remote_dice'];
    st.players[0].position = 'n_start';
    ePlay.applyAction(st, 'p1', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'remote_dice',
      remoteSteps: 2,
    });
    expect(st.lastStep?.pathTaken).toHaveLength(3); // n_start + 2 步

    // 4) 测试临时狂暴药水(+250)、领地暴击印(+50%路费) 与 擂台战帖打完回到 WAIT_ROLL
    const eDuel = new GameEngine(fixedRng([0.99, 0.0]));
    const sd = eDuel.createInitialGameState('STRAT_DUEL', makeSlots(2), {
      ...FIXED_START_CFG,
      strategyCards: true,
      redStarDuelDice: true,
    });
    sd.players[0].animals = [{
      instanceId: 'a1',
      animalId: 'm_goat', // 攻 460 / 防 230
      tileId: 'seg_forest_1',
      bonusAttack: 0,
      acquiredRound: 1,
    }];
    sd.players[0].ridingAnimalId = 'a1';
    sd.board['seg_forest_1'].ownerId = 'p1';
    sd.board['seg_forest_1'].animalId = 'm_goat';
    sd.players[1].animals = [{
      instanceId: 'a2',
      animalId: 'm_wolf', // 攻 550
      tileId: 'seg_forest_2',
      bonusAttack: 0,
      acquiredRound: 1,
    }];
    sd.players[1].ridingAnimalId = 'a2';
    sd.board['seg_forest_2'].ownerId = 'p2';
    sd.board['seg_forest_2'].animalId = 'm_wolf';

    // p1 开领地暴击印 (+50% 路费 => 230 * 1.5 = 345) 并停到自己安全起点
    sd.players[0].strategyCards = ['toll_boost'];
    eDuel.applyAction(sd, 'p1', { type: 'USE_STRATEGY_CARD', cardKind: 'toll_boost' });
    expect(sd.players[0].tempTollBoostRate).toBe(0.5);
    sd.players[0].position = 'n_start';
    eDuel.applyAction(sd, 'p1', { type: 'ROLL_DICE' });
    finishIfBuyOrChance(eDuel, sd, 'p1');

    // p2 用遥控骰精准落到 p1 的 seg_forest_1 上，检验扣款恰好为 defense * 1.5！
    const goatDefense = getAnimalDef('m_goat').defense;
    const expectedBoostToll = Math.round(goatDefense * 1.5);
    const p2CashBefore = sd.players[1].cash;
    sd.players[1].strategyCards = ['remote_dice'];
    sd.players[1].position = 'n_start';
    eDuel.applyAction(sd, 'p2', { type: 'USE_STRATEGY_CARD', cardKind: 'remote_dice', remoteSteps: 1 });
    expect(sd.players[1].position).toBe('seg_forest_1');
    expect(sd.players[1].cash).toBe(p2CashBefore - expectedBoostToll);
    // p2 结束回到 p1，p1 开启的 1 轮制 tempTollBoostRate 清零失效
    expect(sd.currentPlayerIndex).toBe(0);
    expect(sd.players[0].tempTollBoostRate).toBe(0);

    // 验证临时狂暴药水(+250) + 擂台战帖打完回到 WAIT_ROLL
    sd.players[0].strategyCards = ['power_rage'];
    eDuel.applyAction(sd, 'p1', { type: 'USE_STRATEGY_CARD', cardKind: 'power_rage' });
    expect(sd.players[0].tempAttackBoost).toBe(250);
    sd.players[0].position = 'n_start';
    eDuel.applyAction(sd, 'p1', { type: 'ROLL_DICE' });
    finishIfBuyOrChance(eDuel, sd, 'p1');
    sd.players[1].position = 'n_start';
    eDuel.applyAction(sd, 'p2', { type: 'ROLL_DICE' });
    finishIfBuyOrChance(eDuel, sd, 'p2');
    // 轮回 p1，上一轮开启的 tempAttackBoost 失效
    expect(sd.currentPlayerIndex).toBe(0);
    expect(sd.players[0].tempAttackBoost).toBe(0);

    // 验证擂台战帖 + 红星拼点：打完后仍留在 WAIT_ROLL 让 p1 继续投骰
    const eDuelClean = new GameEngine(fixedRng([0.99, 0.0]));
    sd.players[0].strategyCards = ['duel_challenge'];
    sd.players[0].tempAttackBoost = 250; // 460 + 250 = 710 vs 550
    eDuelClean.applyAction(sd, 'p1', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'duel_challenge',
      targetPlayerId: 'p2',
    });
    expect(sd.phase).toBe('STAR_RED_DUEL_ROLL');
    eDuelClean.applyAction(sd, 'p1', { type: 'STAR_RED_DUEL_ROLL' }); // p1 投 6(+300)=1010
    eDuelClean.applyAction(sd, 'p2', { type: 'STAR_RED_DUEL_ROLL' }); // p2 投 1(+50)=600
    expect(sd.lastStep?.battleSummary?.winnerId).toBe('p1');
    expect(sd.phase).toBe('WAIT_ROLL');
    expect(sd.currentPlayerIndex).toBe(0);
  });

  it('禁足封锁令 (freeze_turn)：池中 3 张，可锁定对手强制跳过其下 1 个完整回合阻止其获胜，且防重复与坐牢误施放，AI 临危必用', () => {
    const engine = new GameEngine(fixedRng([0.0])); // 投出 1 点
    const st = engine.createInitialGameState('FREEZE1', makeSlots(3), {
      ...FIXED_START_CFG,
      strategyCards: true,
      winAnimalCount: 8,
    });
    // p2 已有 7 只动物差 1 只获胜，p3 在坐牢中
    st.players[1].animals = Array.from({ length: 7 }, (_, i) => ({
      instanceId: `p2_a${i}`,
      animalId: 'm_goat',
      tileId: `t_${i}`,
      bonusAttack: 0,
      acquiredRound: 1,
    }));
    st.players[2].jailTurnsLeft = 2;
    st.players[0].strategyCards = ['freeze_turn', 'freeze_turn'];

    // 不得对自己或坐牢者施放
    expect(() =>
      engine.applyAction(st, 'p1', {
        type: 'USE_STRATEGY_CARD',
        cardKind: 'freeze_turn',
        targetPlayerId: 'p1',
      })
    ).toThrow(/活跃且未处于监狱/);
    expect(() =>
      engine.applyAction(st, 'p1', {
        type: 'USE_STRATEGY_CARD',
        cardKind: 'freeze_turn',
        targetPlayerId: 'p3',
      })
    ).toThrow(/活跃且未处于监狱/);

    // p1 锁定临近获胜的 p2，禁止其下回合行动
    engine.applyAction(st, 'p1', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'freeze_turn',
      targetPlayerId: 'p2',
    });
    expect(st.players[1].skipTurnsLeft).toBe(1);

    // 验证不可对已被禁足的 p2 重复叠加
    st.players[0].usedStrategyCardThisTurn = false;
    expect(() =>
      engine.applyAction(st, 'p1', {
        type: 'USE_STRATEGY_CARD',
        cardKind: 'freeze_turn',
        targetPlayerId: 'p2',
      })
    ).toThrow(/已被禁足封锁/);

    // p1 投骰并放弃购买结束回合 -> p2 应被跳过，p3 在坐牢进入 JAIL_TURN（不消耗 p2 之行动且 p2.skipTurnsLeft 归 0）
    st.players[0].position = 'seg_forest_1';
    engine.applyAction(st, 'p1', { type: 'ROLL_DICE' });
    if (st.phase === 'BUY_PROMPT') {
      engine.applyAction(st, 'p1', { type: 'BUY_DECISION', buy: false });
    }
    expect(st.players[1].skipTurnsLeft).toBe(0);
    expect(st.currentPlayerIndex).toBe(2); // 跳过了 p2，直接轮到 p3
    expect(st.phase).toBe('JAIL_TURN');
    expect(st.logs.some((l) => l.message.includes('【禁足封锁令】生效') && l.message.includes(st.players[1].name))).toBe(true);

    // p3 在狱中等待 1 回合 -> 回到 p1 且进入第 2 大轮
    engine.applyAction(st, 'p3', { type: 'JAIL_DECISION', choice: 'wait' });
    expect(st.currentPlayerIndex).toBe(0);
    expect(st.round).toBe(2);
    expect(st.phase).toBe('WAIT_ROLL');

    // 验证 AIController 手持 freeze_turn 且对手差 1 只赢棋时主动出手封锁
    const ai = new AIController();
    const sAi = engine.createInitialGameState('FREEZE_AI', makeSlots(2), {
      ...FIXED_START_CFG,
      strategyCards: true,
      winAnimalCount: 8,
    });
    sAi.players[0].isAI = true;
    sAi.players[0].strategyCards = ['freeze_turn'];
    sAi.players[1].animals = Array.from({ length: 7 }, (_, i) => ({
      instanceId: `ai_t_${i}`,
      animalId: 'm_goat',
      tileId: `t_ai_${i}`,
      bonusAttack: 0,
      acquiredRound: 1,
    }));
    const aiAction = ai.decideAction(sAi);
    expect(aiAction).toEqual({
      type: 'USE_STRATEGY_CARD',
      cardKind: 'freeze_turn',
      targetPlayerId: 'p2',
    });
  });

  it('断魂暗箭、劫富掠夺、放逐魔鬼、坐骑掉包及【无懈可击】反制策略/奇遇狙击全流程完整生效', () => {
    // 1) 断魂暗箭 (cull_animal)：随机处死对手 1 只动物（含骑行）并输出 killMountSummary 触发 3D 碎裂阵亡特效
    const engineKillRide = new GameEngine(fixedRng([0.0])); // 命中第 0 只（骑行动物）
    const st = engineKillRide.createInitialGameState('NEW_CARDS', makeSlots(2), {
      ...FIXED_START_CFG,
      strategyCards: true,
      bankruptBuyback: true,
    });
    st.players[0].strategyCards = ['cull_animal', 'nullify'];
    st.players[1].animals = [
      { instanceId: 'p2_ride', animalId: 'm_lion', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'p2_land', animalId: 'm_goat', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    st.players[1].ridingAnimalId = 'p2_ride';
    st.board['seg_forest_1'].animalId = 'm_lion';
    st.board['seg_forest_1'].ownerId = 'p2';
    st.board['seg_forest_2'].animalId = 'm_goat';
    st.board['seg_forest_2'].ownerId = 'p2';

    // 无懈可击不可主动向空打出
    expect(() =>
      engineKillRide.applyAction(st, 'p1', { type: 'USE_STRATEGY_CARD', cardKind: 'nullify' })
    ).toThrow(/被动防御反制卡/);

    engineKillRide.applyAction(st, 'p1', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'cull_animal',
      targetPlayerId: 'p2',
    });
    expect(st.players[1].animals).toHaveLength(1);
    expect(st.players[1].ridingAnimalId).toBeNull();
    expect(st.board['seg_forest_1'].ownerId).toBeNull();
    expect(st.players[1].bankruptBuybacks).toBeUndefined(); // 暗杀退场不给回购权
    expect(st.publicBroadcast?.killMountSummary?.animalId).toBe('m_lion');
    expect(st.publicBroadcast?.killMountSummary?.targetPlayerId).toBe('p2');
    expect(st.publicBroadcast?.killMountSummary?.isRiding).toBe(true);

    // 2) 断魂暗箭击中非骑行领地动物时，保留骑行、格子无主且 isRiding=false 仍触发 3D 阵亡特效
    st.players[0].usedStrategyCardThisTurn = false;
    st.players[0].strategyCards = ['cull_animal'];
    st.players[1].animals = [
      { instanceId: 'p2_a0', animalId: 'm_goat', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'p2_a1', animalId: 'm_wolf', tileId: 'seg_forest_4', bonusAttack: 0, acquiredRound: 1 },
    ];
    st.players[1].ridingAnimalId = 'p2_a0';
    st.board['seg_forest_2'].ownerId = 'p2';
    st.board['seg_forest_4'].animalId = 'm_wolf';
    st.board['seg_forest_4'].ownerId = 'p2';
    const engineKillLand = new GameEngine(fixedRng([0.99])); // 命中第 1 只非骑行 m_wolf
    engineKillLand.applyAction(st, 'p1', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'cull_animal',
      targetPlayerId: 'p2',
    });
    expect(st.players[1].ridingAnimalId).toBe('p2_a0');
    expect(st.board['seg_forest_4'].ownerId).toBeNull();
    expect(st.publicBroadcast?.killMountSummary?.animalId).toBe('m_wolf');
    expect(st.publicBroadcast?.killMountSummary?.isRiding).toBe(false);

    // 3) 劫富掠夺令 (cash_raid) + 放逐魔鬼卡 (banish_loop) + 坐骑掉包卡 (swap_mount)
    st.players[0].cash = 1000;
    st.players[1].cash = 2000; // 20% = 400 (在200~600区间)
    st.players[0].usedStrategyCardThisTurn = false;
    st.players[0].strategyCards = ['cash_raid'];
    engineKillLand.applyAction(st, 'p1', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'cash_raid',
      targetPlayerId: 'p2',
    });
    expect(st.players[0].cash).toBe(1400);
    expect(st.players[1].cash).toBe(1600);
    expect(st.publicBroadcast?.cashRaidSummary?.amount).toBe(400);
    expect(st.publicBroadcast?.cashRaidSummary?.victimId).toBe('p2');

    st.players[0].usedStrategyCardThisTurn = false;
    st.players[0].strategyCards = ['banish_loop'];
    engineKillLand.applyAction(st, 'p1', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'banish_loop',
      targetPlayerId: 'p2',
    });
    expect(st.players[1].position).toBe('branch_c2_1');
    expect(st.lastStep?.specialMoves?.[0]?.kind).toBe('devil_loop');
    expect(st.publicBroadcast?.controlEffectSummary?.kind).toBe('banish_loop');

    // 验证 slow_curse / freeze_turn / swap_position 均有专属 controlEffectSummary 3D 控场/位移特效
    st.players[0].usedStrategyCardThisTurn = false;
    st.players[0].strategyCards = ['slow_curse'];
    engineKillLand.applyAction(st, 'p1', { type: 'USE_STRATEGY_CARD', cardKind: 'slow_curse', targetPlayerId: 'p2' });
    expect(st.publicBroadcast?.controlEffectSummary?.kind).toBe('slow_curse');

    st.players[0].usedStrategyCardThisTurn = false;
    st.players[0].strategyCards = ['freeze_turn'];
    engineKillLand.applyAction(st, 'p1', { type: 'USE_STRATEGY_CARD', cardKind: 'freeze_turn', targetPlayerId: 'p2' });
    expect(st.publicBroadcast?.controlEffectSummary?.kind).toBe('freeze_turn');

    st.players[0].usedStrategyCardThisTurn = false;
    st.players[0].strategyCards = ['swap_position'];
    engineKillLand.applyAction(st, 'p1', { type: 'USE_STRATEGY_CARD', cardKind: 'swap_position', targetPlayerId: 'p2' });
    expect(st.publicBroadcast?.controlEffectSummary?.kind).toBe('swap_position');
    st.players[1].skipTurnsLeft = 0;

    // 坐骑掉包卡：双方有骑行时互换，含领地归属互换与 3D 换兽特效
    st.players[0].animals = [
      { instanceId: 'p1_rat', animalId: 'm_mouse', tileId: 'seg_forest_5', bonusAttack: 0, acquiredRound: 1 },
    ];
    st.players[0].ridingAnimalId = 'p1_rat';
    st.board['seg_forest_5'].animalId = 'm_mouse';
    st.board['seg_forest_5'].ownerId = 'p1';
    st.players[1].animals = [
      { instanceId: 'p2_goat', animalId: 'm_goat', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    st.players[1].ridingAnimalId = 'p2_goat';
    st.board['seg_forest_2'].ownerId = 'p2';
    st.players[0].usedStrategyCardThisTurn = false;
    st.players[0].strategyCards = ['swap_mount'];
    engineKillLand.applyAction(st, 'p1', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'swap_mount',
      targetPlayerId: 'p2',
    });
    expect(st.players[0].ridingAnimalId).toBe('p2_goat');
    expect(st.players[1].ridingAnimalId).toBe('p1_rat');
    expect(st.board['seg_forest_2'].ownerId).toBe('p1');
    expect(st.board['seg_forest_5'].ownerId).toBe('p2');
    expect(st.publicBroadcast?.stealAnimalSummary?.starColor).toBe('swap');

    // 4) 无懈可击 (nullify)：抵消策略攻击与奇遇狙击、放行保留手牌、AI 自动防身
    st.players[0].usedStrategyCardThisTurn = false;
    st.players[0].strategyCards = ['cull_animal'];
    st.players[1].strategyCards = ['nullify'];
    engineKillLand.applyAction(st, 'p1', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'cull_animal',
      targetPlayerId: 'p2',
    });
    expect(st.phase).toBe('COUNTER_OFFER');
    expect(getPendingActorId(st)).toBe('p2');

    // AIController 面临断魂暗箭应果断打出无懈可击
    const ai = new AIController();
    st.players[1].isAI = true;
    expect(ai.decideAction(st)).toEqual({ type: 'COUNTER_RESPONSE', nullify: true });

    // p2 打出无懈可击抵消：双方扣牌，p2 动物安然无恙，回到 WAIT_ROLL 让 p1 继续投骰
    engineKillLand.applyAction(st, 'p2', { type: 'COUNTER_RESPONSE', nullify: true });
    expect(st.phase).toBe('WAIT_ROLL');
    expect(st.currentPlayerIndex).toBe(0);
    expect(st.players[1].animals).toHaveLength(1);
    expect(st.players[1].strategyCards).toEqual([]);
    expect(st.publicBroadcast?.title).toContain('无懈可击');
    expect(st.publicBroadcast?.nullifySummary?.attackerId).toBe('p1');
    expect(st.publicBroadcast?.nullifySummary?.actionTitle).toContain('断魂暗箭');

    // 若目标选择保留底牌放行，则正常执行扣钱且保留手中 nullify
    st.players[0].usedStrategyCardThisTurn = false;
    st.players[0].strategyCards = ['cash_raid'];
    st.players[1].strategyCards = ['nullify'];
    const p2CashBefore = st.players[1].cash;
    engineKillLand.applyAction(st, 'p1', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'cash_raid',
      targetPlayerId: 'p2',
    });
    expect(st.phase).toBe('COUNTER_OFFER');
    engineKillLand.applyAction(st, 'p2', { type: 'COUNTER_RESPONSE', nullify: false });
    expect(st.phase).toBe('WAIT_ROLL');
    expect(st.players[1].cash).toBeLessThan(p2CashBefore);
    expect(st.players[1].strategyCards).toEqual(['nullify']);

    // 奇遇狙击 (CHANCE_TARGET_SELECT) 同样触发无懈可击抵消并在抵消后正常切换回合
    st.phase = 'CHANCE_TARGET_SELECT';
    st.pendingAction = {
      type: 'CHANCE_TARGET_SELECT',
      playerId: 'p1',
      targetKind: 'send_loop',
      cardTitle: '强力流放奇遇',
      candidates: [
        {
          playerId: 'p2',
          playerName: st.players[1].name,
          avatarEmoji: st.players[1].avatarEmoji,
          color: st.players[1].color,
          cash: st.players[1].cash,
          animalCount: st.players[1].animals.length,
          ridingAnimalId: st.players[1].ridingAnimalId,
          ridingAnimalName: null,
          ridingPower: 0,
        },
      ],
    };
    st.players[1].position = 'seg_forest_1';
    st.players[1].strategyCards = ['nullify'];
    engineKillLand.applyAction(st, 'p1', { type: 'CHANCE_CHOOSE_TARGET', targetPlayerId: 'p2' });
    expect(st.phase).toBe('COUNTER_OFFER');
    engineKillLand.applyAction(st, 'p2', { type: 'COUNTER_RESPONSE', nullify: true });
    expect(st.players[1].position).toBe('seg_forest_1'); // 未被流放
    expect(st.currentPlayerIndex).toBe(1); // 奇遇结束已自动推进回合给 p2
    expect(st.publicBroadcast?.nullifySummary?.actionTitle).toBe('强力流放奇遇');
    expect(st.publicBroadcast?.controlEffectSummary).toBeUndefined(); // 被无懈可击抵消后不再弹出原流放 3D 特效
  });

  it('AI 三种人格分化：面对高安全线动物购买时，囤地型果断入手而稳健型保持高现金垫拒绝购买', () => {
    const ai = new AIController();
    const engine = new GameEngine(fixedRng([0.01]));
    const st = engine.createInitialGameState('AI_PERS', makeSlots(2), FIXED_START_CFG);

    // 设置 p1 为稳健型(steady)，p2 为囤地型(hoarder)，两者现金均为 650，遇到价格 460 的动物（余 190）
    st.players[0].aiPersonality = 'steady';
    st.players[0].cash = 650;
    st.players[0].animals = [
      { instanceId: 'own0', animalId: 'm_goat', tileId: 't0', bonusAttack: 0, acquiredRound: 1 },
    ];
    st.phase = 'BUY_PROMPT';
    st.currentPlayerIndex = 0;
    st.pendingAction = {
      type: 'BUY_PROMPT',
      playerId: 'p1',
      tileId: 'seg_forest_1',
      animalId: 'm_goat',
      price: 460,
    };
    expect(ai.decideAction(st)).toEqual({ type: 'BUY_DECISION', buy: false });

    st.players[1].aiPersonality = 'hoarder';
    st.players[1].cash = 650;
    st.players[1].animals = [
      { instanceId: 'own1', animalId: 'm_goat', tileId: 't1', bonusAttack: 0, acquiredRound: 1 },
    ];
    st.currentPlayerIndex = 1;
    st.pendingAction = {
      type: 'BUY_PROMPT',
      playerId: 'p2',
      tileId: 'seg_forest_2',
      animalId: 'm_goat',
      price: 460,
    };
    expect(ai.decideAction(st)).toEqual({ type: 'BUY_DECISION', buy: true });
  });

  it('首富自己抽中【劫富济贫 · 首富慈善分红】时只扣除 1 笔分红且资金严格守恒，不重复二次扣款', () => {
    const richCardIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_wealth_tax_rich');
    expect(richCardIdx).toBeGreaterThanOrEqual(0);
    const engine = new GameEngine(fixedRng([0.01, (richCardIdx + 0.5) / CHANCE_CARDS.length]));
    const st = new GameEngine().createInitialGameState('RICH_CARD', makeSlots(2), FIXED_START_CFG);

    st.players[0].cash = 1900;
    st.players[1].cash = 500;
    st.players[0].position = 'seg_forest_2'; // 下一步为 seg_forest_3 (chance)

    engine.applyAction(st, 'p1', { type: 'ROLL_DICE' });
    expect(st.phase).toBe('CHANCE_DRAW');
    engine.applyAction(st, 'p1', { type: 'CHANCE_DRAW' });
    expect(st.phase).toBe('CHANCE_DISPLAY');

    // 1900 * 30% = 570：首富只应扣除 1 笔 570，贫方获分 +570，两者总和守恒
    expect(st.players[0].cash).toBe(1900 - 570);
    expect(st.players[1].cash).toBe(500 + 570);
    const losses = (st.recentCashChanges?.items ?? []).filter((it) => it.delta < 0);
    expect(losses).toHaveLength(1);
    expect(losses[0].delta).toBe(-570);
  });

  it('踩中对手动物格支付防守费时，仅输出过路费卡与双边资金流水，不再重复下发同义 floatingNotice', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const st = engine.createInitialGameState('TOLL_VIEW', makeSlots(2), FIXED_START_CFG);

    // 给 p2 分配 seg_forest_2，让 p1 从 seg_forest_1 走 1 步踏入 seg_forest_2
    const tile = st.board['seg_forest_2'];
    expect(tile?.animalId).toBeTruthy();
    tile.ownerId = 'p2';
    st.players[1].animals.push({
      instanceId: 'p2_forest_2',
      animalId: tile.animalId!,
      tileId: 'seg_forest_2',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    st.players[0].cash = 5000;
    st.players[1].cash = 1000;
    st.players[0].position = 'seg_forest_1';

    engine.applyAction(st, 'p1', { type: 'ROLL_DICE' });

    // 已有专属 tollEvent + recentCashChanges 呈现收支双方和动物名，不应再重复飘出同义胶囊
    expect(st.lastStep?.tollEvent?.payerName).toBe(st.players[0].name);
    expect(st.lastStep?.tollEvent?.ownerName).toBe(st.players[1].name);
    expect(st.recentCashChanges?.items.some((i) => i.playerId === 'p1' && i.delta < 0)).toBe(true);
    expect(st.recentCashChanges?.items.some((i) => i.playerId === 'p2' && i.delta > 0)).toBe(true);
    expect(st.lastStep?.floatingNotice).toBeUndefined();
  });

  it('全量奇遇卡与策略手牌应精确归入对应转盘大类，不误落入现金大奖', () => {
    expect(STRATEGY_CHANCE_CARDS).toHaveLength(43);
    for (const card of STRATEGY_CHANCE_CARDS) {
      expect(resolveChanceWheelCategory(card)).toBe('strategy');
    }

    for (const card of CHANCE_CARDS) {
      const cat = resolveChanceWheelCategory(card);
      expect(cat).not.toBe('strategy');
      if (card.category === 'penalty') {
        expect(cat).not.toBe('cash');
      }
      if (
        card.effect.kind === 'steal_cash_target' ||
        card.effect.kind === 'send_opponent_loop_target' ||
        card.effect.kind === 'debuff_opponent_riding_target'
      ) {
        expect(cat).toBe('target_snipe');
      }
      if (
        card.effect.kind === 'swap_riding_random' ||
        card.effect.kind === 'swap_riding_target'
      ) {
        expect(cat).toBe('swap_mount');
      }
      if (card.effect.kind === 'goto_jail') {
        expect(cat).toBe('jail');
      }
      if (card.effect.kind === 'self_to_loop' || card.effect.kind === 'send_opponent_loop') {
        expect(cat).toBe('loop_trap');
      }
      if (card.effect.kind === 'kill_riding_animal' || card.effect.kind === 'debuff_riding_attack') {
        expect(cat).toBe('mount_hurt');
      }
      if (card.effect.kind === 'extra_turn') {
        expect(cat).toBe('extra_turn');
      }
    }
  });

  it('全部 4 种抽卡模式开启策略手牌时，策略卡占比均稳定控制在 10%~12.5% 合理区间', () => {
    const samples = 1000;
    for (const mode of ['classic', 'hardcore', 'chaos', 'welfare'] as const) {
      let strategyHits = 0;
      for (let i = 0; i < samples; i++) {
        const r = (i + 0.5) / samples;
        const card = pickChanceCardByMode(mode, () => r, true);
        if (card.strategyPoolOnly) strategyHits += 1;
      }
      const ratio = strategyHits / samples;
      expect(ratio).toBeGreaterThanOrEqual(0.1);
      expect(ratio).toBeLessThanOrEqual(0.125);
    }
  });

  it('生态天气/季度事件：默认关闭；开启后覆盖全部15种生物标签、每5轮换季、过路费严格封顶+150且折扣/步数/决斗全面生效', () => {
    expect(DEFAULT_GAME_CONFIG.ecoWeather).toBe(false);
    expect(ECO_WEATHER_TOLL_CAP).toBe(150);

    // 1) 校验 5 大生态季度完整覆盖全部 15 个生物标签，无一遗漏
    const coveredTags = new Set(
      ECO_WEATHER_LIST.flatMap((w) => [...w.benefitedTags, ...w.suppressedTags])
    );
    for (const tag of Object.keys(TAG_LABELS)) {
      expect(coveredTags.has(tag as keyof typeof TAG_LABELS)).toBe(true);
    }

    // 2) 未开启时不会初始化生态天气
    const offEngine = new GameEngine(fixedRng([0.1]));
    const offState = offEngine.createInitialGameState('EW_OFF', makeSlots(2), FIXED_START_CFG);
    expect(offState.ecoWeather).toBeUndefined();

    // 3) 校验过路费封顶 +150，不与 2x 倍率 / 暴击印连乘膨胀；旱季水生降费 20%
    const adjPolar = calcWeatherTollAdjust(1200, ['polar', 'giant'], 'blizzard');
    expect(adjPolar).toBe(150);
    const tollCapped = calcEffectiveAnimalToll(
      1200,
      3,
      { ecosystemSynergy: true, tollMultiplier: 2 },
      0.5,
      adjPolar
    );
    expect(tollCapped.weatherExtra).toBe(150);

    const adjSwimDrought = calcWeatherTollAdjust(500, ['swim'], 'drought');
    expect(adjSwimDrought).toBe(-100);
    const tollDroughtSwim = calcEffectiveAnimalToll(
      500,
      0,
      { ecosystemSynergy: false, tollMultiplier: 1 },
      0,
      adjSwimDrought
    );
    expect(tollDroughtSwim.totalToll).toBe(400);

    // 4) 校验步数、极地破冰减免、丰收折扣/补贴、起点补贴与天气战力函数
    expect(calcWeatherMoveDelta(['polar'], 6, 'blizzard').delta).toBe(0);
    expect(calcWeatherMoveDelta(['carnivore'], 5, 'blizzard').delta).toBe(-1);
    expect(calcWeatherMoveDelta(['carnivore'], 6, 'blizzard').delta).toBe(-2);
    expect(calcWeatherMoveDelta(['carnivore'], 10, 'blizzard', true).delta).toBe(0);
    expect(calcWeatherMoveDelta(['endangered'], 6, 'blizzard').delta).toBe(0);
    expect(calcWeatherMoveDelta(['fly'], 2, 'monsoon').delta).toBe(0);
    expect(hasWeatherWindImmunity(['fly'], 'monsoon')).toBe(true);
    expect(hasWeatherSlipImmunity(['polar'], 'blizzard')).toBe(true);
    expect(calcWeatherPayerTollDiscount(400, ['polar'], 'blizzard')).toBe(60);
    expect(calcWeatherTollOwnerSubsidy(['herbivore'], 'harvest')).toBe(50);
    expect(calcWeatherBuyDiscountPrice(1000, ['herbivore'], 'harvest').finalPrice).toBe(850);
    expect(calcWeatherPassStartBonus([['herbivore'], ['omnivore']], 'harvest')).toBe(200);
    expect(calcWeatherDuelPowerBonus(['polar'], 'attacker', 'blizzard')).toBe(120);
    expect(calcWeatherDuelPowerBonus(['desert'], 'attacker', 'drought')).toBe(150);
    expect(calcWeatherDuelPowerBonus(['swim'], 'attacker', 'drought')).toBe(-80);
    expect(calcWeatherDuelPowerBonus(['swim', 'venom'], 'attacker', 'drought')).toBe(150);
    expect(calcWeatherDuelPowerBonus(['swim', 'endangered'], 'attacker', 'drought')).toBe(0);
    expect(calcWeatherDuelPowerBonus(['carnivore', 'climb'], 'defender', 'night_hunt')).toBe(230);
    expect(calcWeatherDuelPowerBonus(['climb'], 'attacker', 'night_hunt')).toBe(0);
    expect(getWeatherDuelBonusBreakdown(['carnivore', 'climb'], 'defender', 'night_hunt')).toEqual({
      totalBonus: 230,
      baseTagBonus: 130,
      climbDefendBonus: 100,
    });
    expect(getWeatherDuelBonusBreakdown(['climb'], 'attacker', 'night_hunt')).toEqual({
      totalBonus: 0,
      baseTagBonus: 0,
      climbDefendBonus: 0,
    });

    // 5) 开启 ecoWeather 的完整对局流：初始触发 + 每 5 轮（第 6 轮）换季 + 丰收买兽 85 折实付
    const engine = new GameEngine(fixedRng([0.01]));
    const st = engine.createInitialGameState('EW_ON', makeSlots(2), {
      ...FIXED_START_CFG,
      ecoWeather: true,
    });
    expect(st.ecoWeather?.startedRound).toBe(1);
    expect(st.ecoWeather?.nextSwitchRound).toBe(6);
    const firstId = st.ecoWeather!.currentId;

    // 测试丰收祭 85 折买入草食动物
    const herbAnimal = ANIMALS.find((a) => a.tags.includes('herbivore'))!;
    st.ecoWeather!.currentId = 'harvest';
    st.board['seg_forest_1'].animalId = herbAnimal.id;
    st.board['seg_forest_1'].ownerId = null;
    st.players[0].position = 'seg_forest_2'; // 下1步先跳过直接把玩家放前置格不行，直接用 seg_forest_1 前一格或直接测购买阶段：
    // 把 p1 置于 seg_forest_1 前一步的节点或直接把 seg_forest_2 设为目标：
    st.board['seg_forest_2'].animalId = herbAnimal.id;
    st.board['seg_forest_2'].ownerId = null;
    st.players[0].position = 'seg_forest_1';
    const cashBeforeBuy = st.players[0].cash;
    engine.applyAction(st, 'p1', { type: 'ROLL_DICE' }); // fixedRng 0.01 -> 1 点，踏入 seg_forest_2
    expect(st.phase).toBe('BUY_PROMPT');
    const expectedDiscountPrice = Math.round(herbAnimal.attack * 0.85);
    expect(st.pendingAction?.type === 'BUY_PROMPT' && st.pendingAction.price).toBe(expectedDiscountPrice);
    engine.applyAction(st, 'p1', { type: 'BUY_DECISION', buy: true });
    expect(st.players[0].cash).toBe(cashBeforeBuy - expectedDiscountPrice);

    // 测试到达第 6 轮时自动换季为不同于上一季的天气
    st.round = 5;
    st.currentPlayerIndex = 1; // 轮到末位玩家结束回合 -> wrapped 进第 6 轮
    st.phase = 'BUY_PROMPT';
    st.pendingAction = {
      type: 'BUY_PROMPT',
      playerId: 'p2',
      tileId: 'seg_forest_1',
      animalId: herbAnimal.id,
      price: herbAnimal.attack,
    };
    st.ecoWeather!.currentId = firstId;
    st.ecoWeather!.nextSwitchRound = 6;
    engine.applyAction(st, 'p2', { type: 'BUY_DECISION', buy: false });
    expect(st.round).toBe(6);
    expect(st.ecoWeather?.currentId).not.toBe(firstId);
    expect(st.ecoWeather?.nextSwitchRound).toBe(11);
  });

  it('生态天气取消勾选随机顺序（ecoWeatherRandom=false）时，严格按 暴雪→烈日→丰收→季风→狩猎 固定循环切换', () => {
    expect(DEFAULT_GAME_CONFIG.ecoWeatherRandom).toBe(true);
    const engine = new GameEngine(fixedRng([0.99]));
    const st = engine.createInitialGameState('EW_SEQ', makeSlots(2), {
      ...FIXED_START_CFG,
      ecoWeather: true,
      ecoWeatherRandom: false,
    });
    expect(st.ecoWeather?.currentId).toBe('blizzard');

    const expectedCycle = ['drought', 'harvest', 'monsoon', 'night_hunt', 'blizzard'] as const;
    let roundAtSwitch = 5;
    for (const expectedId of expectedCycle) {
      st.round = roundAtSwitch;
      st.currentPlayerIndex = 1;
      st.phase = 'BUY_PROMPT';
      st.pendingAction = {
        type: 'BUY_PROMPT',
        playerId: 'p2',
        tileId: 'seg_forest_1',
        animalId: ANIMALS[0].id,
        price: ANIMALS[0].attack,
      };
      engine.applyAction(st, 'p2', { type: 'BUY_DECISION', buy: false });
      expect(st.round).toBe(roundAtSwitch + 1);
      expect(st.ecoWeather?.currentId).toBe(expectedId);
      roundAtSwitch += 5;
    }
  });

  it('持有免路费护身符却选择自付时，完整结算生态羁绊、暴击印与天气过路费并写入 tollEvent 及明细日志', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const st = engine.createInitialGameState('TOLL_FULL', makeSlots(2), {
      ...FIXED_START_CFG,
      ecosystemSynergy: true,
      ecoWeather: true,
      ecoWeatherRandom: false, // 固定第 1 轮为 blizzard 极地暴雪季
    });

    const polarGiant = ANIMALS.find((a) => a.tags.includes('polar'))!;
    st.board['seg_forest_2'].animalId = polarGiant.id;
    st.board['seg_forest_2'].ownerId = 'p2';
    // 给 p2 配 3 只同生态满足羁绊且激活 0.5 暴击印
    const sameBiome = ANIMALS.filter((a) => a.biome === polarGiant.biome).slice(0, 2);
    st.players[1].animals = [
      {
        instanceId: 'p2_pg',
        animalId: polarGiant.id,
        tileId: 'seg_forest_2',
        bonusAttack: 0,
        acquiredRound: 1,
      },
      { instanceId: 'p2_s1', animalId: sameBiome[0].id, tileId: 't_s1', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'p2_s2', animalId: sameBiome[1].id, tileId: 't_s2', bonusAttack: 0, acquiredRound: 1 },
    ];
    st.players[1].tempTollBoostRate = 0.5;
    st.players[0].cash = 5000;
    st.players[0].freeTollCharges = 1;
    st.players[0].position = 'seg_forest_1';

    engine.applyAction(st, 'p1', { type: 'ROLL_DICE' });
    expect(st.phase).toBe('TOLL_CHOICE');
    const pending = st.pendingAction!;
    expect(pending.type).toBe('TOLL_CHOICE');
    if (pending.type !== 'TOLL_CHOICE') return;
    expect(pending.tollBoostExtra).toBeGreaterThan(0);
    expect(pending.weatherExtra).toBeGreaterThan(0);
    expect(pending.weatherExtra).toBeLessThanOrEqual(150);

    const expectedToll = pending.toll;
    engine.applyAction(st, 'p1', { type: 'TOLL_DECISION', useFreeToll: false });
    expect(st.players[0].cash).toBe(5000 - expectedToll);
    expect(st.players[0].freeTollCharges).toBe(1);
    expect(st.lastStep?.tollEvent?.amount).toBe(expectedToll);
    expect(st.logs[0].message).toContain('暴击印+');
    expect(st.logs[0].message).toContain('天气+');
  });

  it('购买动物、红星决斗与个人策略卡按职责单通道下发提示，避免重复弹窗并保持多视角清晰', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const st = engine.createInitialGameState('VIEW1', makeSlots(2), {
      ...FIXED_START_CFG,
      strategyCards: true,
    });

    // 1) 付费购买动物：已有扣款流水展示“收服【动物】”，不再重复下发同义 floatingNotice
    const animal = getAnimalDef(st.board['seg_forest_1'].animalId!);
    engine.applyAction(st, 'p1', { type: 'ROLL_DICE' });
    expect(st.phase).toBe('BUY_PROMPT');
    engine.applyAction(st, 'p1', { type: 'BUY_DECISION', buy: true });

    expect(st.recentCashChanges?.items[0].reason).toContain(`收服【${animal.name}】`);
    expect(st.lastStep?.floatingNotice).toBeUndefined();

    // 2) 红星决斗胜负：已有 3D 决斗舞台播报，不再附带重复 floatingNotice
    st.board['seg_forest_1'].animalId = 'm_lion';
    st.board['seg_forest_1'].ownerId = 'p1';
    st.players[0].animals[0].animalId = 'm_lion';
    st.players[0].ridingAnimalId = st.players[0].animals[0].instanceId;

    st.board['seg_forest_2'].animalId = 'm_cat';
    st.board['seg_forest_2'].ownerId = 'p2';
    st.players[1].animals = [
      {
        instanceId: 'a_p2_cat',
        animalId: 'm_cat',
        tileId: 'seg_forest_2',
        bonusAttack: 0,
        acquiredRound: 1,
      },
    ];
    st.players[1].ridingAnimalId = 'a_p2_cat';

    st.currentPlayerIndex = 0;
    st.phase = 'WAIT_ROLL';
    st.players[0].position = 'branch_a2_3';
    engine.applyAction(st, 'p1', { type: 'ROLL_DICE' });
    expect(st.phase).toBe('STAR_RED_SELECT');
    engine.applyAction(st, 'p1', { type: 'STAR_RED_CHOOSE', targetPlayerId: 'p2' });

    expect(st.publicBroadcast?.battleSummary?.winnerId).toBe('p1');
    expect(st.lastStep?.floatingNotice).toBeUndefined();

    // 3) 个人策略卡（单数幸运骰）：统一只发公共播报让全场知晓，且正确区分第三人称（他）与己方（你），不再重复下发 floatingNotice
    st.currentPlayerIndex = 0;
    st.phase = 'WAIT_ROLL';
    st.players[0].strategyCards = ['odd_dice'];
    st.players[0].usedStrategyCardThisTurn = false;
    const prevBroadcastSeq = st.publicBroadcast?.seq ?? 0;
    engine.applyAction(st, 'p1', { type: 'USE_STRATEGY_CARD', cardKind: 'odd_dice' });
    expect(st.publicBroadcast?.seq).toBeGreaterThan(prevBroadcastSeq);
    expect(st.publicBroadcast?.actorId).toBe('p1');
    expect(st.publicBroadcast?.title).toContain('单数幸运骰');
    expect(st.publicBroadcast?.detail).toContain('他激活了【单数幸运骰】');
    expect(st.publicBroadcast?.selfDetail).toContain('你激活了【单数幸运骰】');
    expect(st.lastStep?.floatingNotice).toBeUndefined();
  });

  it('放弃购买、抵债卖动物/还清债务与奇遇 3D 加攻受众去重均正确输出对应播报或飘字', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const st = engine.createInitialGameState('AUDIT1', makeSlots(2), FIXED_START_CFG);

    // 1) 放弃购买动物：产出带主体名的轻量 floatingNotice 告知全桌
    const buyAnimal = getAnimalDef(st.board['seg_forest_1'].animalId!);
    engine.applyAction(st, 'p1', { type: 'ROLL_DICE' });
    expect(st.phase).toBe('BUY_PROMPT');
    engine.applyAction(st, 'p1', { type: 'BUY_DECISION', buy: false });
    expect(st.lastStep?.floatingNotice?.text).toContain('玩家1');
    expect(st.lastStep?.floatingNotice?.text).toContain('放弃购买');
    expect(st.lastStep?.floatingNotice?.text).toContain(buyAnimal.name);
    expect(st.lastStep?.floatingNotice?.variants?.find((v) => v.playerId === 'p1')?.text).toContain(`放弃购买 ${buyAnimal.name}`);

    // 2) 抵债变卖动物（未还清 -> 变卖播报；还清 -> 还清播报）
    st.board['seg_forest_1'].animalId = 'm_cat';
    st.board['seg_forest_1'].ownerId = 'p1';
    st.board['seg_forest_2'].animalId = 'm_lion';
    st.board['seg_forest_2'].ownerId = 'p1';
    st.players[0].animals = [
      { instanceId: 'a1', animalId: 'm_cat', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'a2', animalId: 'm_lion', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    st.players[0].cash = 0;
    st.currentPlayerIndex = 0;
    st.phase = 'DEBT_SETTLE';
    st.pendingAction = {
      type: 'DEBT_SETTLE',
      playerId: 'p1',
      amountOwed: 900,
      creditorId: 'p2',
      reason: '测试抵债',
    };

    // 先卖低价猫（不够 900），应发“变卖动物抵债”播报
    engine.applyAction(st, 'p1', { type: 'DEBT_SELL_ANIMAL', animalInstanceId: 'a1' });
    expect(st.phase).toBe('DEBT_SETTLE');
    expect(st.publicBroadcast?.title).toContain('变卖动物抵债');
    expect(st.publicBroadcast?.detail).toContain('他折价变卖了');

    // 再卖高价狮子凑够并还清 900，应发“还清全部债务”播报
    engine.applyAction(st, 'p1', { type: 'DEBT_SELL_ANIMAL', animalInstanceId: 'a2' });
    expect(st.publicBroadcast?.title).toContain('还清全部债务');
    expect(st.publicBroadcast?.detail).toContain('已还清 900 金币欠款');

    // 3) 奇遇加攻卡确认收起弹窗时补发全桌可见的 3D 舞台（不再限定 audiencePlayerIds，确保 AI/热座也能看到）
    const buffCard = CHANCE_CARDS.find((c) => c.effect.kind === 'buff_riding_attack')!;
    st.currentPlayerIndex = 0;
    st.phase = 'CHANCE_DISPLAY';
    st.pendingAction = {
      type: 'CHANCE_DISPLAY',
      playerId: 'p1',
      card: buffCard,
      outcomeText: '奇遇强化 +200',
      cashDelta: 0,
      needsDebtSettle: false,
      powerUpSummary: {
        animalId: 'm_lion',
        animalName: '狮子',
        delta: 200,
        prevPower: 1200,
        newPower: 1400,
        sourceLabel: buffCard.title,
      },
    };
    engine.applyAction(st, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(st.publicBroadcast?.powerUpSummary?.animalId).toBe('m_lion');
    expect(st.publicBroadcast?.audiencePlayerIds).toBeUndefined();

    // 4) 大型奇遇（向首富征税、随机换坐骑、随机换位、恶作剧送魔鬼转盘）在 CHANCE_CONFIRM 后均能输出全桌 3D 大舞台摘要
    const stealRichCard = CHANCE_CARDS.find((c) => c.effect.kind === 'steal_from_richest')!;
    const swapRideCard = CHANCE_CARDS.find((c) => c.effect.kind === 'swap_riding_random')!;
    const swapPosCard = CHANCE_CARDS.find((c) => c.effect.kind === 'swap_position_random')!;
    const sendLoopCard = CHANCE_CARDS.find((c) => c.effect.kind === 'send_opponent_loop')!;

    st.currentPlayerIndex = 0;
    st.phase = 'CHANCE_DISPLAY';
    st.pendingAction = {
      type: 'CHANCE_DISPLAY',
      playerId: 'p1',
      card: stealRichCard,
      outcomeText: '向首富征收 350 金币',
      cashDelta: 350,
      needsDebtSettle: false,
      cashRaidSummary: {
        victimId: 'p2',
        victimName: st.players[1].name,
        victimEmoji: st.players[1].avatarEmoji,
        victimColor: st.players[1].color,
        amount: 350,
        victimCashAfter: 1650,
        raiderCashAfter: 2350,
        sourceLabel: stealRichCard.title,
      },
    };
    engine.applyAction(st, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(st.publicBroadcast?.cashRaidSummary?.amount).toBe(350);
    expect(st.publicBroadcast?.audiencePlayerIds).toBeUndefined();

    st.currentPlayerIndex = 0;
    st.phase = 'CHANCE_DISPLAY';
    st.pendingAction = {
      type: 'CHANCE_DISPLAY',
      playerId: 'p1',
      card: swapRideCard,
      outcomeText: '互换坐骑成功',
      cashDelta: 0,
      needsDebtSettle: false,
      stealAnimalSummary: {
        starColor: 'swap',
        animalId: 'm_goat',
        animalName: '山羊',
        animalAttack: 460,
        animalDefense: 230,
        victimId: 'p2',
        victimName: st.players[1].name,
        paidPrice: 0,
        sourceLabel: swapRideCard.title,
        swappedAnimalName: '小猫',
      },
    };
    engine.applyAction(st, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(st.publicBroadcast?.stealAnimalSummary?.starColor).toBe('swap');

    st.currentPlayerIndex = 0;
    st.phase = 'CHANCE_DISPLAY';
    st.pendingAction = {
      type: 'CHANCE_DISPLAY',
      playerId: 'p1',
      card: swapPosCard,
      outcomeText: '时空换位',
      cashDelta: 0,
      needsDebtSettle: false,
      pendingSwapRandomTargetId: 'p2',
    };
    engine.applyAction(st, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(st.publicBroadcast?.controlEffectSummary?.kind).toBe('swap_position');

    st.currentPlayerIndex = 0;
    st.phase = 'CHANCE_DISPLAY';
    st.pendingAction = {
      type: 'CHANCE_DISPLAY',
      playerId: 'p1',
      card: sendLoopCard,
      outcomeText: '飞送魔鬼转盘',
      cashDelta: 0,
      needsDebtSettle: false,
      pendingSendLoopTargetId: 'p2',
    };
    engine.applyAction(st, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(st.publicBroadcast?.controlEffectSummary?.kind).toBe('banish_loop');
  });

  it('坐牢玩家全场隔离：踩其动物格免收过路费，且每人给钱/均贫富/蓝星夺兽/红星决斗/策略卡均完全绕开坐牢者', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const st = engine.createInitialGameState('JAIL_ISOLATION', makeSlots(3), FIXED_START_CFG);

    // 令 p2 坐牢（拥有高防动物、骑行坐骑并携带 5000 现金），p1 与 p3 为正常场上玩家
    st.players[1].jailTurnsLeft = 3;
    st.players[1].position = 'n_jail';
    st.players[1].cash = 5000;
    st.board['seg_forest_1'].animalId = 'm_lion';
    st.board['seg_forest_1'].ownerId = 'p2';
    st.players[1].animals = [
      { instanceId: 'j_lion', animalId: 'm_lion', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
    ];
    st.players[1].ridingAnimalId = 'j_lion';

    st.players[0].cash = 3000;
    st.players[2].cash = 1000;
    st.board['seg_forest_2'].animalId = 'm_cat';
    st.board['seg_forest_2'].ownerId = null;
    st.board['seg_forest_4'].animalId = 'm_goat';
    st.board['seg_forest_4'].ownerId = 'p3';
    st.players[2].animals = [
      { instanceId: 'p3_goat', animalId: 'm_goat', tileId: 'seg_forest_4', bonusAttack: 0, acquiredRound: 1 },
    ];
    st.players[2].ridingAnimalId = 'p3_goat';

    // 1) p1 踩中坐牢者 p2 的动物格 seg_forest_1：应免缴过路费且双方现金不变
    st.currentPlayerIndex = 0;
    st.phase = 'WAIT_ROLL';
    st.players[0].position = 'n_start';
    engine.applyAction(st, 'p1', { type: 'ROLL_DICE' });
    expect(st.players[0].position).toBe('seg_forest_1');
    expect(st.players[0].cash).toBe(3000);
    expect(st.players[1].cash).toBe(5000);

    // 2) 蓝星搜寻与夺取：不得把坐牢者 p2 作为参考，且跳过 p2 拥有的 seg_forest_1，找到下一个活跃/无主动物 seg_forest_2
    const plan = findStarTargetFromNeighborPlayer(
      st.board,
      st.players,
      'p1',
      'forward',
      'blue',
      st.mapNodes
    );
    expect(plan?.refPlayerId).toBe('p3');
    expect(plan?.targetTileId).not.toBe('seg_forest_1');

    // 3) 踩红星时候选列表中绝不能出现坐牢者 p2
    const redStarNode = MAP_NODES.find((n) => n.type === 'star' && n.starColor === 'red')!;
    st.players[0].animals.push({
      instanceId: 'p1_wolf',
      animalId: 'm_wolf',
      tileId: 'seg_forest_5',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    st.players[0].ridingAnimalId = 'p1_wolf';
    st.currentPlayerIndex = 0;
    st.phase = 'WAIT_ROLL';
    st.players[0].position = redStarNode.prev[0];
    engine.applyAction(st, 'p1', { type: 'ROLL_DICE' });
    expect(st.phase).toBe('STAR_RED_SELECT');
    if (st.pendingAction?.type === 'STAR_RED_SELECT') {
      expect(st.pendingAction.candidates.some((c) => c.playerId === 'p2')).toBe(false);
    }

    // 4) 策略卡：不可对坐牢者 p2 发起擂台战帖或施放寒冰拖步咒
    st.currentPlayerIndex = 0;
    st.phase = 'WAIT_ROLL';
    st.pendingAction = null;
    st.players[0].strategyCards = ['duel_challenge', 'slow_curse'];
    expect(() =>
      engine.applyAction(st, 'p1', {
        type: 'USE_STRATEGY_CARD',
        cardKind: 'duel_challenge',
        targetPlayerId: 'p2',
      })
    ).toThrow();
    expect(() =>
      engine.applyAction(st, 'p1', {
        type: 'USE_STRATEGY_CARD',
        cardKind: 'slow_curse',
        targetPlayerId: 'p2',
      })
    ).toThrow();

    // 5) 奇遇卡：每人给你钱、全员发奖、均贫富均完全绕过坐牢者 p2（现金始终保持 5000）
    const giveYouIdx = CHANCE_CARDS.findIndex((c) => c.effect.kind === 'each_player_gives_you');
    const bonusAllIdx = CHANCE_CARDS.findIndex((c) => c.effect.kind === 'all_players_bonus');
    const avgIdx = CHANCE_CARDS.findIndex(
      (c) => c.effect.kind === 'redistribute_wealth' && c.effect.mode === 'average_all'
    );
    expect(giveYouIdx).toBeGreaterThanOrEqual(0);
    expect(bonusAllIdx).toBeGreaterThanOrEqual(0);
    expect(avgIdx).toBeGreaterThanOrEqual(0);

    for (const idx of [giveYouIdx, bonusAllIdx, avgIdx]) {
      const eCard = new GameEngine(fixedRng([0.01, (idx + 0.5) / CHANCE_CARDS.length]));
      st.currentPlayerIndex = 0;
      st.phase = 'WAIT_ROLL';
      st.pendingAction = null;
      st.players[0].position = 'seg_forest_2'; // 下一步为 seg_forest_3 (chance)
      eCard.applyAction(st, 'p1', { type: 'ROLL_DICE' });
      eCard.applyAction(st, 'p1', { type: 'CHANCE_DRAW' });
      expect(st.players[1].cash).toBe(5000);
      eCard.applyAction(st, 'p1', { type: 'CHANCE_CONFIRM' });
      expect(st.players[1].cash).toBe(5000);
    }
  });

  it('破产抵债评估与批量变卖：身后15步内对手越多踩中概率越高且越不推荐卖，确认勾选多只后一次还清债务', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const st = engine.createInitialGameState('DEBT_BATCH', makeSlots(4), FIXED_START_CFG);

    // p1 拥有两只动物：seg_forest_4（身后5步内有 p2、p3 两名活跃对手逼近，且坐骑中）与 seg_mount_4（身后15步内无人且非坐骑）
    st.board['seg_forest_4'].animalId = 'm_lion';
    st.board['seg_forest_4'].ownerId = 'p1';
    st.board['seg_mount_4'].animalId = 'm_goat';
    st.board['seg_mount_4'].ownerId = 'p1';
    st.board['seg_forest_5'].animalId = 'm_cat';
    st.board['seg_forest_5'].ownerId = 'p1';
    st.players[0].animals = [
      { instanceId: 'a_lion', animalId: 'm_lion', tileId: 'seg_forest_4', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'a_goat', animalId: 'm_goat', tileId: 'seg_mount_4', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'a_cat', animalId: 'm_cat', tileId: 'seg_forest_5', bonusAttack: 0, acquiredRound: 1 },
    ];
    st.players[0].ridingAnimalId = 'a_lion';

    st.players[1].position = 'n_start'; // 距 seg_forest_4 仅 4 步
    st.players[2].position = 'seg_forest_1'; // 距 seg_forest_4 仅 3 步
    st.players[3].position = 'n_start';
    st.players[3].jailTurnsLeft = 2; // 坐牢中，不应计入威胁人数

    const advice = evaluateDebtSellOptions(st, st.players[0]);
    const lionAdvice = advice.find((x) => x.instanceId === 'a_lion')!;
    const goatAdvice = advice.find((x) => x.instanceId === 'a_goat')!;

    // seg_forest_4 后面有 p2、p3 两人逼近（跳过坐牢的 p4），因此 threatCount=2 且概率显著高于身后无人的 goat
    expect(lionAdvice.threatCount).toBe(2);
    expect(lionAdvice.hitProbabilityPct).toBeGreaterThan(25);
    expect(lionAdvice.tier).toBe('avoid_sell');
    expect(goatAdvice.threatCount).toBe(0);
    expect(goatAdvice.hitProbabilityPct).toBe(0);
    expect(goatAdvice.tier).toBe('prefer_sell');
    // 推荐优先卖掉的 goat 应排在 avoid_sell 的 lion 前面
    expect(advice.indexOf(goatAdvice)).toBeLessThan(advice.indexOf(lionAdvice));

    // 触发批量抵债：p1 欠 p2 450 金币，一次性勾选卖掉 goat + cat
    const sellGoat = Math.floor(getAnimalDef('m_goat').attack * st.config.sellRefundRate);
    const sellCat = Math.floor(getAnimalDef('m_cat').attack * st.config.sellRefundRate);
    const totalRefund = sellGoat + sellCat;
    st.players[0].cash = 50;
    st.players[1].cash = 1000;
    st.currentPlayerIndex = 0;
    st.phase = 'DEBT_SETTLE';
    st.pendingAction = {
      type: 'DEBT_SETTLE',
      playerId: 'p1',
      amountOwed: totalRefund,
      creditorId: 'p2',
      reason: '测试批量抵债',
    };

    engine.applyAction(st, 'p1', {
      type: 'DEBT_SELL_ANIMALS',
      animalInstanceIds: ['a_goat', 'a_cat'],
    });
    expect(st.players[0].cash).toBe(50);
    expect(st.players[1].cash).toBe(1000 + totalRefund);
    expect(st.players[0].animals.map((a) => a.instanceId)).toEqual(['a_lion']);
    expect(st.board['seg_mount_4'].ownerId).toBeNull();
    expect(st.board['seg_forest_5'].ownerId).toBeNull();
    expect(st.pendingAction).toBeNull();
  });

  it('破产回购动物（可选开关，默认关）：抵债卖出保留8大轮回购权，每回合限赎1只且达到上限后禁止再赎回', () => {
    expect(DEFAULT_GAME_CONFIG.bankruptBuyback).toBe(false);
    expect(calcBankruptBuybackAnimalCap(15)).toBe(11);
    expect(calcBankruptBuybackAnimalCap(12)).toBe(9);
    expect(calcBankruptBuybackAnimalCap(10)).toBe(7);
    expect(calcBankruptBuybackAnimalCap(8)).toBe(6);
    expect(calcBankruptBuybackAnimalCap(6)).toBe(4);
    expect(calcBankruptBuybackAnimalCap(3)).toBe(1);

    // 1) 校验 8 大轮阶梯报价纯函数：1-2轮 120%，3-4轮 125%，5-6轮 130%，7-8轮 135%，第9轮失效
    expect(calcBankruptBuybackQuote(500, 1, 2)).toEqual({
      elapsedRounds: 1,
      remainingRounds: 8,
      rate: 1.2,
      ratePercent: 120,
      buybackPrice: 600,
    });
    expect(calcBankruptBuybackQuote(500, 1, 3)?.ratePercent).toBe(120);
    expect(calcBankruptBuybackQuote(500, 1, 4)?.ratePercent).toBe(125);
    expect(calcBankruptBuybackQuote(500, 1, 5)?.ratePercent).toBe(125);
    expect(calcBankruptBuybackQuote(500, 1, 6)?.ratePercent).toBe(130);
    expect(calcBankruptBuybackQuote(500, 1, 7)?.ratePercent).toBe(130);
    expect(calcBankruptBuybackQuote(500, 1, 8)?.ratePercent).toBe(135);
    expect(calcBankruptBuybackQuote(500, 1, 9)).toEqual({
      elapsedRounds: 8,
      remainingRounds: 1,
      rate: 1.35,
      ratePercent: 135,
      buybackPrice: 675,
    });
    expect(calcBankruptBuybackQuote(500, 1, 10)).toBeNull();

    // 2) 未开启 bankruptBuyback 时抵债卖出不记录回购权
    const engineOff = new GameEngine(fixedRng([0.01]));
    const stOff = engineOff.createInitialGameState('BB_OFF', makeSlots(2), FIXED_START_CFG);
    stOff.board['seg_forest_1'].animalId = 'm_goat';
    stOff.board['seg_forest_1'].ownerId = 'p1';
    stOff.players[0].animals = [
      { instanceId: 'a1', animalId: 'm_goat', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
    ];
    stOff.players[0].cash = 0;
    stOff.phase = 'DEBT_SETTLE';
    stOff.pendingAction = {
      type: 'DEBT_SETTLE',
      playerId: 'p1',
      amountOwed: 100,
      creditorId: 'p2',
      reason: '开关关闭测试',
    };
    engineOff.applyAction(stOff, 'p1', { type: 'DEBT_SELL_ANIMALS', animalInstanceIds: ['a1'] });
    expect(stOff.players[0].bankruptBuybacks).toBeUndefined();

    // 3) 开启 bankruptBuyback：p1 在第 1 轮卖出 3 只动物，验证他人抢买作废、资金不足静默跳过、第 3 轮 125% 多选赎回以及第 9 轮过期清除
    const engine = new GameEngine(fixedRng([0.01]));
    const st = engine.createInitialGameState('BB_ON', makeSlots(2), {
      ...FIXED_START_CFG,
      bankruptBuyback: true,
    });
    st.round = 1;
    st.currentPlayerIndex = 0;
    st.board['seg_forest_1'].animalId = 'm_goat';
    st.board['seg_forest_1'].ownerId = 'p1';
    st.board['seg_forest_2'].animalId = 'm_cat';
    st.board['seg_forest_2'].ownerId = 'p1';
    st.board['seg_forest_4'].animalId = 'm_wolf';
    st.board['seg_forest_4'].ownerId = 'p1';
    st.players[0].animals = [
      { instanceId: 'b_goat', animalId: 'm_goat', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'b_cat', animalId: 'm_cat', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'b_wolf', animalId: 'm_wolf', tileId: 'seg_forest_4', bonusAttack: 0, acquiredRound: 1 },
    ];

    const sellGoat = Math.floor(getAnimalDef('m_goat').attack * st.config.sellRefundRate);
    const sellCat = Math.floor(getAnimalDef('m_cat').attack * st.config.sellRefundRate);
    const sellWolf = Math.floor(getAnimalDef('m_wolf').attack * st.config.sellRefundRate);
    st.players[0].cash = 0;
    st.phase = 'DEBT_SETTLE';
    st.pendingAction = {
      type: 'DEBT_SETTLE',
      playerId: 'p1',
      amountOwed: sellGoat + sellCat + sellWolf,
      creditorId: 'p2',
      reason: '破产回购测试',
    };

    engine.applyAction(st, 'p1', {
      type: 'DEBT_SELL_ANIMALS',
      animalInstanceIds: ['b_goat', 'b_cat', 'b_wolf'],
    });
    expect(st.players[0].bankruptBuybacks).toHaveLength(3);
    // 卖完切给 p2（仍在第1轮）
    expect(st.currentPlayerIndex).toBe(1);
    expect(st.phase).toBe('WAIT_ROLL');

    // p2 顺便在自己的回合抢买走 seg_forest_4 (m_wolf) -> p1 对它的回购权应立即失效
    st.players[1].cash = 5000;
    st.phase = 'BUY_PROMPT';
    st.pendingAction = {
      type: 'BUY_PROMPT',
      playerId: 'p2',
      tileId: 'seg_forest_4',
      animalId: 'm_wolf',
      price: getAnimalDef('m_wolf').attack,
    };
    engine.applyAction(st, 'p2', { type: 'BUY_DECISION', buy: true });
    expect(st.players[0].bankruptBuybacks?.map((b) => b.tileId)).not.toContain('seg_forest_4');
    // p2 结束回合回到 p1 时进入第 2 轮：由于 p1 现金为 0，应静默跳过不弹窗直接进入 WAIT_ROLL
    expect(st.currentPlayerIndex).toBe(0);
    expect(st.round).toBe(2);
    expect(st.phase).toBe('WAIT_ROLL');
    expect(st.players[0].bankruptBuybacks).toHaveLength(2);

    // 推进到第 4 轮（相对 soldRound=1 已过 3 轮 -> 125%），给 p1 足够资金并由 p2 结束回合切给 p1
    const goatCost125 = Math.round(getAnimalDef('m_goat').attack * 1.25);
    const catCost125 = Math.round(getAnimalDef('m_cat').attack * 1.25);
    st.round = 3;
    st.currentPlayerIndex = 1;
    st.players[0].cash = goatCost125 + catCost125 + 100;
    st.phase = 'BUY_PROMPT';
    st.pendingAction = {
      type: 'BUY_PROMPT',
      playerId: 'p2',
      tileId: 'seg_forest_5',
      animalId: 'm_rabbit',
      price: getAnimalDef('m_rabbit').attack,
    };
    const afterSkip = engine.applyAction(st, 'p2', { type: 'BUY_DECISION', buy: false });

    // 进入第 4 轮轮到 p1：触发 BUYBACK_PROMPT，展示 2 只且倍率 125%，余 6/8 轮
    expect(afterSkip.currentPlayerIndex).toBe(0);
    expect(afterSkip.round).toBe(4);
    expect(afterSkip.phase).toBe('BUYBACK_PROMPT');
    expect(afterSkip.pendingAction?.type).toBe('BUYBACK_PROMPT');
    if (afterSkip.pendingAction?.type === 'BUYBACK_PROMPT') {
      expect(afterSkip.pendingAction.items).toHaveLength(2);
      expect(afterSkip.pendingAction.items[0].ratePercent).toBe(125);
      expect(afterSkip.pendingAction.items[0].remainingRounds).toBe(6);
    }

    // 验证单回合多选超过 1 只时被严格拦截，改为单选赎回 1 只（seg_forest_1），剩余 1 只保留待下轮
    expect(() =>
      engine.applyAction(st, 'p1', {
        type: 'BANKRUPT_BUYBACK_DECISION',
        tileIds: ['seg_forest_1', 'seg_forest_2'],
      })
    ).toThrow(/每回合最多只能赎回 1 只动物/);

    engine.applyAction(st, 'p1', {
      type: 'BANKRUPT_BUYBACK_DECISION',
      tileIds: ['seg_forest_1'],
    });
    expect(st.players[0].cash).toBe(catCost125 + 100);
    expect(st.players[0].animals).toHaveLength(1);
    expect(st.board['seg_forest_1'].ownerId).toBe('p1');
    expect(st.board['seg_forest_2'].ownerId).toBeNull();
    expect(st.players[0].bankruptBuybacks).toHaveLength(1);
    expect(st.phase).toBe('WAIT_ROLL');

    // 4) 验证达到赎回上限（如 15 只获胜时已有 11 只）时不再触发赎回，跌回 10 只可恢复至 11 只
    const stCap = engine.createInitialGameState('BB_CAP15', makeSlots(2), {
      ...FIXED_START_CFG,
      winAnimalCount: 15,
      bankruptBuyback: true,
    });
    stCap.round = 1;
    stCap.currentPlayerIndex = 1;
    stCap.players[0].cash = 5000;
    stCap.players[0].animals = Array.from({ length: 11 }, (_, i) => ({
      instanceId: `cap_${i}`,
      animalId: 'm_goat',
      tileId: `cap_tile_${i}`,
      bonusAttack: 0,
      acquiredRound: 1,
    }));
    stCap.board['seg_forest_1'].animalId = 'm_lion';
    stCap.board['seg_forest_1'].ownerId = null;
    stCap.players[0].bankruptBuybacks = [
      { tileId: 'seg_forest_1', animalId: 'm_lion', soldRound: 1, expiresAtRound: 9 },
    ];
    stCap.phase = 'BUY_PROMPT';
    stCap.pendingAction = {
      type: 'BUY_PROMPT',
      playerId: 'p2',
      tileId: 'seg_forest_5',
      animalId: 'm_rabbit',
      price: getAnimalDef('m_rabbit').attack,
    };
    engine.applyAction(stCap, 'p2', { type: 'BUY_DECISION', buy: false });
    // 当前已达 11 只上限：静默跳过不弹窗且保留未过期权益
    expect(stCap.currentPlayerIndex).toBe(0);
    expect(stCap.phase).toBe('WAIT_ROLL');
    expect(stCap.players[0].bankruptBuybacks).toHaveLength(1);

    // 若之后掉回 10 只动物且权益仍在有效期内，下轮恢复触发弹窗并可赎回 1 只凑到 11 只
    stCap.players[0].animals.pop();
    expect(stCap.players[0].animals).toHaveLength(10);
    stCap.players[0].position = 'n_start';
    engine.applyAction(stCap, 'p1', { type: 'ROLL_DICE' });
    if (stCap.phase === 'BUY_PROMPT') {
      engine.applyAction(stCap, 'p1', { type: 'BUY_DECISION', buy: false });
    }
    stCap.phase = 'BUY_PROMPT';
    stCap.pendingAction = {
      type: 'BUY_PROMPT',
      playerId: 'p2',
      tileId: 'seg_forest_5',
      animalId: 'm_rabbit',
      price: getAnimalDef('m_rabbit').attack,
    };
    engine.applyAction(stCap, 'p2', { type: 'BUY_DECISION', buy: false });
    expect(stCap.currentPlayerIndex).toBe(0);
    expect(stCap.phase).toBe('BUYBACK_PROMPT');
    engine.applyAction(stCap, 'p1', {
      type: 'BANKRUPT_BUYBACK_DECISION',
      tileIds: ['seg_forest_1'],
    });
    expect(stCap.players[0].animals).toHaveLength(11);
    expect(stCap.phase).toBe('WAIT_ROLL');

    // 5) 验证第 9 轮（超过 8 轮）自动到期清理 + AIController 单选决策 + AI 已达上限自动跳过
    st.players[0].bankruptBuybacks = [
      { tileId: 'seg_forest_10', animalId: 'm_fox', soldRound: 1, expiresAtRound: 9 },
    ];
    st.board['seg_forest_10'].animalId = 'm_fox';
    st.board['seg_forest_10'].ownerId = null;
    st.players[0].cash = 5000;
    st.round = 9; // 第 10 轮 = elapsed 9 > 8，应过期
    st.currentPlayerIndex = 1;
    st.phase = 'BUY_PROMPT';
    st.pendingAction = {
      type: 'BUY_PROMPT',
      playerId: 'p2',
      tileId: 'seg_forest_5',
      animalId: 'm_rabbit',
      price: getAnimalDef('m_rabbit').attack,
    };
    engine.applyAction(st, 'p2', { type: 'BUY_DECISION', buy: false });
    expect(st.round).toBe(10);
    expect(st.phase).toBe('WAIT_ROLL');
    expect(st.players[0].bankruptBuybacks).toBeUndefined();

    // 验证 AIController 在 BUYBACK_PROMPT 自动做出合理决策（赎回或跳过均合法推进）
    const aiCtrl = new AIController();
    const aiBuybackState = engine.createInitialGameState('BB_AI', [
      {
        id: 'p1',
        name: 'A1',
        avatarEmoji: '🦊',
        color: '#f00',
        isAI: true,
        isLocalHuman: false,
        aiPersonality: 'hoarder',
        socketId: null,
        ready: true,
        connected: true,
      },
      {
        id: 'p2',
        name: 'H2',
        avatarEmoji: '🐼',
        color: '#00f',
        isAI: false,
        isLocalHuman: true,
        socketId: 's2',
        ready: true,
        connected: true,
      },
    ], { ...FIXED_START_CFG, bankruptBuyback: true });
    aiBuybackState.currentPlayerIndex = 0;
    aiBuybackState.round = 2;
    aiBuybackState.players[0].cash = 3000;
    aiBuybackState.board['seg_forest_1'].animalId = 'm_lion';
    aiBuybackState.board['seg_forest_1'].ownerId = null;
    aiBuybackState.phase = 'BUYBACK_PROMPT';
    aiBuybackState.pendingAction = {
      type: 'BUYBACK_PROMPT',
      playerId: 'p1',
      round: 2,
      items: [
        {
          tileId: 'seg_forest_1',
          animalId: 'm_lion',
          basePrice: 800,
          rate: 1.2,
          ratePercent: 120,
          buybackPrice: 960,
          soldRound: 1,
          expiresAtRound: 9,
          remainingRounds: 8,
          canAfford: true,
        },
      ],
    };
    const aiDecision = aiCtrl.decideAction(aiBuybackState);
    expect(aiDecision).toEqual({ type: 'BANKRUPT_BUYBACK_DECISION', tileIds: ['seg_forest_1'] });

    // 验证 AIController 在 15 只获胜、已有 11 只时即使出现弹窗也会拒绝赎回
    aiBuybackState.config.winAnimalCount = 15;
    aiBuybackState.players[0].animals = Array.from({ length: 11 }, (_, i) => ({
      instanceId: `ai_cap_${i}`,
      animalId: 'm_goat',
      tileId: `ai_cap_t_${i}`,
      bonusAttack: 0,
      acquiredRound: 1,
    }));
    expect(aiCtrl.decideAction(aiBuybackState)).toEqual({
      type: 'BANKRUPT_BUYBACK_DECISION',
      tileIds: [],
    });
  });

  it('减攻击力奇遇（自伤与狙击对手）均输出负向 powerUpSummary 供 3D 削弱下跌舞台呈现', () => {
    // 1) 自伤降攻卡（debuff_riding_attack）：抽中及确认阶段均带出负向 delta 与前后战力
    const selfDebuffIdx = CHANCE_CARDS.findIndex((c) => c.effect.kind === 'debuff_riding_attack');
    expect(selfDebuffIdx).toBeGreaterThanOrEqual(0);
    const debuffCard = CHANCE_CARDS[selfDebuffIdx];
    const dropAmt = debuffCard.effect.kind === 'debuff_riding_attack' ? debuffCard.effect.amount : 100;

    const eSelf = new GameEngine(fixedRng([0.01, (selfDebuffIdx + 0.5) / CHANCE_CARDS.length]));
    const st = new GameEngine().createInitialGameState('DEBUFF_3D', makeSlots(2), FIXED_START_CFG);
    const lionDef = getAnimalDef('m_lion');
    st.board['seg_forest_1'].animalId = 'm_lion';
    st.board['seg_forest_1'].ownerId = 'p1';
    st.players[0].animals = [
      { instanceId: 'a_p1', animalId: 'm_lion', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
    ];
    st.players[0].ridingAnimalId = 'a_p1';
    st.players[0].position = 'seg_forest_2'; // 下1步 seg_forest_3 (chance)

    eSelf.applyAction(st, 'p1', { type: 'ROLL_DICE' });
    eSelf.applyAction(st, 'p1', { type: 'CHANCE_DRAW' });
    expect(st.publicBroadcast?.powerUpSummary).toEqual({
      animalId: 'm_lion',
      animalName: lionDef.name,
      delta: -dropAmt,
      prevPower: lionDef.attack,
      newPower: lionDef.attack - dropAmt,
      sourceLabel: debuffCard.title,
    });

    // 就算下一家正中禁足跳过回合，也不得覆盖掉抽卡减攻击力的 3D 舞台播报
    st.players[1].skipTurnsLeft = 1;
    eSelf.applyAction(st, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(st.publicBroadcast?.audiencePlayerIds).toBeUndefined();
    expect(st.publicBroadcast?.powerUpSummary?.delta).toBe(-dropAmt);
    expect(st.publicBroadcast?.powerUpSummary?.newPower).toBe(lionDef.attack - dropAmt);
    expect(st.players[1].skipTurnsLeft).toBe(0);

    // 2) 指定对手降攻卡（debuff_opponent_riding_target）：选中 p2 后输出带 targetPlayer 的负向 powerUpSummary
    const targetDebuffIdx = CHANCE_CARDS.findIndex(
      (c) => c.effect.kind === 'debuff_opponent_riding_target'
    );
    expect(targetDebuffIdx).toBeGreaterThanOrEqual(0);
    const targetCard = CHANCE_CARDS[targetDebuffIdx];
    const targetDrop =
      targetCard.effect.kind === 'debuff_opponent_riding_target' ? targetCard.effect.amount : 200;

    const eTarget = new GameEngine(fixedRng([0.01, (targetDebuffIdx + 0.5) / CHANCE_CARDS.length]));
    const st2 = new GameEngine().createInitialGameState('DEBUFF_TGT_3D', makeSlots(2), FIXED_START_CFG);
    const tigerDef = getAnimalDef('m_tiger');
    st2.board['seg_forest_4'].animalId = 'm_tiger';
    st2.board['seg_forest_4'].ownerId = 'p2';
    st2.players[1].animals = [
      { instanceId: 'a_p2', animalId: 'm_tiger', tileId: 'seg_forest_4', bonusAttack: 0, acquiredRound: 1 },
    ];
    st2.players[1].ridingAnimalId = 'a_p2';
    st2.players[0].position = 'seg_forest_2';

    eTarget.applyAction(st2, 'p1', { type: 'ROLL_DICE' });
    eTarget.applyAction(st2, 'p1', { type: 'CHANCE_DRAW' });
    eTarget.applyAction(st2, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(st2.phase).toBe('CHANCE_TARGET_SELECT');
    eTarget.applyAction(st2, 'p1', { type: 'CHANCE_CHOOSE_TARGET', targetPlayerId: 'p2' });

    expect(st2.publicBroadcast?.powerUpSummary).toEqual({
      animalId: 'm_tiger',
      animalName: tigerDef.name,
      delta: -targetDrop,
      prevPower: tigerDef.attack,
      newPower: tigerDef.attack - targetDrop,
      sourceLabel: targetCard.title,
      targetPlayerId: 'p2',
      targetPlayerName: '玩家2',
    });
  });

  it('暗夜狩猎季开局直接抽中也会触发 +5红星+2黑星异变，换季退出后全部恢复原状且不污染全局地图', () => {
    const makePrng = (initialSeed: number) => {
      let s = initialSeed >>> 0;
      return () => {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };

    // 找到一个开局即命中 night_hunt 的确定性种子（含 dynamicMap:false 以验证对 MAP_NODES 的零污染隔离）
    let hitEngine: GameEngine | null = null;
    let hitState: ReturnType<GameEngine['createInitialGameState']> | null = null;
    for (let seed = 1; seed <= 80; seed++) {
      const candidateEngine = new GameEngine(makePrng(seed));
      const candidateState = candidateEngine.createInitialGameState(`NH_INIT_${seed}`, makeSlots(2), {
        ...FIXED_START_CFG,
        dynamicMap: false,
        boardAnimalCount: 90,
        ecoWeather: true,
        ecoWeatherRandom: true,
      });
      if (candidateState.ecoWeather?.currentId === 'night_hunt') {
        hitEngine = candidateEngine;
        hitState = candidateState;
        break;
      }
    }

    expect(hitEngine).not.toBeNull();
    expect(hitState).not.toBeNull();
    const initHunt = hitState!;
    const initMutations = initHunt.ecoWeather?.huntingMutations ?? [];
    expect(initHunt.ecoWeather?.mutationSeq).toBe(1);
    expect(initMutations).toHaveLength(9);
    expect(initMutations.filter((m) => m.newStarColor === 'red')).toHaveLength(6);
    expect(initMutations.filter((m) => m.newStarColor === 'black')).toHaveLength(3);
    expect(initMutations.map((m) => m.order)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);

    for (const mut of initMutations) {
      expect(['chance', 'tax', 'boost', 'slip']).toContain(mut.originalType);
      expect(mut.nodeId.startsWith('branch_c2_')).toBe(false);
      expect(mut.nodeId.startsWith('cross_loop_')).toBe(false);
      expect(['n_diamond_west', 'n_diamond_east']).not.toContain(mut.nodeId);

      // 当前对局状态里该格已变身为星格，但全局共享 MAP_NODES 原样未受污染
      const stateNode = initHunt.mapNodes?.find((n) => n.id === mut.nodeId);
      expect(stateNode?.type).toBe('star');
      expect(stateNode?.starColor).toBe(mut.newStarColor);
      expect(MAP_NODE_MAP[mut.nodeId].type).toBe(mut.originalType);
      expect(MAP_NODE_MAP[mut.nodeId].starColor).toBeUndefined();
    }

    // 固定顺序换季：先切入 night_hunt 再切出，校验还原后 originalType/originalName 与 lastExitedMutations
    const seqEngine = new GameEngine(makePrng(7));
    const seqState = seqEngine.createInitialGameState('NH_EXIT', makeSlots(2), {
      ...FIXED_START_CFG,
      ecoWeather: true,
      ecoWeatherRandom: false,
    });
    expect(seqState.ecoWeather?.currentId).toBe('blizzard');

    const triggerEndOfRound = (roundNum: number) => {
      seqState.round = roundNum;
      seqState.currentPlayerIndex = 1;
      seqState.phase = 'BUY_PROMPT';
      seqState.pendingAction = {
        type: 'BUY_PROMPT',
        playerId: 'p2',
        tileId: 'seg_forest_1',
        animalId: ANIMALS[0].id,
        price: ANIMALS[0].attack,
      };
      seqEngine.applyAction(seqState, 'p2', { type: 'BUY_DECISION', buy: false });
    };

    // 第5→6(drought)、10→11(harvest)、15→16(monsoon)、20→21(night_hunt)
    triggerEndOfRound(5);
    triggerEndOfRound(10);
    triggerEndOfRound(15);
    triggerEndOfRound(20);
    expect(seqState.ecoWeather?.currentId).toBe('night_hunt');
    expect(seqState.ecoWeather?.mutationSeq).toBe(1);
    const activeMuts = seqState.ecoWeather?.huntingMutations ?? [];
    expect(activeMuts).toHaveLength(9);

    // 换季退出 night_hunt（第25→26 轮切回 blizzard）：9 格应全部恢复原貌
    triggerEndOfRound(25);
    expect(seqState.ecoWeather?.currentId).toBe('blizzard');
    expect(seqState.ecoWeather?.huntingMutations).toBeUndefined();
    expect(seqState.ecoWeather?.lastExitedMutations).toEqual(activeMuts);
    expect(seqState.ecoWeather?.mutationSeq).toBe(2);

    for (const mut of activeMuts) {
      const restoredNode = seqState.mapNodes?.find((n) => n.id === mut.nodeId);
      expect(restoredNode?.type).toBe(mut.originalType);
      expect(restoredNode?.name).toBe(mut.originalName);
      expect(restoredNode?.starColor).toBeUndefined();
    }

    // 再切一轮到 drought 时，lastExitedMutations 自动清空不重播还原动画
    triggerEndOfRound(30);
    expect(seqState.ecoWeather?.currentId).toBe('drought');
    expect(seqState.ecoWeather?.lastExitedMutations).toBeUndefined();

    // 开启随机四角开局（START_CORNER_ROLL）时，第0轮一开局即初始化天气与狩猎季星格异变，且选角完成不重抽
    let cornerHuntState: ReturnType<GameEngine['createInitialGameState']> | null = null;
    for (let seed = 1; seed <= 80; seed++) {
      const ce = new GameEngine(makePrng(seed));
      const cs = ce.createInitialGameState(`NH_CORNER_${seed}`, makeSlots(2), {
        ...FIXED_START_CFG,
        randomStartCorner: true,
        ecoWeather: true,
        ecoWeatherRandom: true,
      });
      if (cs.ecoWeather?.currentId === 'night_hunt') {
        cornerHuntState = cs;
        break;
      }
    }
    expect(cornerHuntState).not.toBeNull();
    expect(cornerHuntState!.phase).toBe('START_CORNER_ROLL');
    expect(cornerHuntState!.round).toBe(0);
    expect(cornerHuntState!.ecoWeather?.huntingMutations).toHaveLength(9);
    expect(cornerHuntState!.ecoWeather?.mutationSeq).toBe(1);
    const cornerRoller = new GameEngine(fixedRng([0.1, 0.25]));
    cornerRoller.applyAction(cornerHuntState!, 'p1', { type: 'ROLL_START_CORNER' });
    cornerRoller.applyAction(cornerHuntState!, 'p2', { type: 'ROLL_START_CORNER' });
    expect(cornerHuntState!.round).toBe(1);
    expect(cornerHuntState!.ecoWeather?.currentId).toBe('night_hunt');
    expect(cornerHuntState!.ecoWeather?.mutationSeq).toBe(1);
  });

  it('暗夜狩猎季下红星升至约 26% 最高，黑/绿星、加减攻及战斗策略卡同步强化', () => {
    const sampleCount = 6000;
    const makeSampler = (seed: number) => {
      let s = seed >>> 0;
      return () => {
        s = (Math.imul(1664525, s) + 1013904223) >>> 0;
        return s / 0x100000000;
      };
    };

    const countDrawn = (weatherId: 'blizzard' | 'night_hunt') => {
      const rng = makeSampler(2026);
      let redCount = 0;
      let blackCount = 0;
      let greenCount = 0;
      let buffCount = 0;
      let debuffCount = 0;
      let combatCount = 0;
      let combatStratCount = 0;
      let otherStratCount = 0;
      for (let i = 0; i < sampleCount; i++) {
        const card = pickChanceCardByMode('classic', rng, true, weatherId);
        if (card.effect.kind === 'trigger_star' && card.effect.starColor === 'red') redCount += 1;
        else if (card.effect.kind === 'trigger_star' && card.effect.starColor === 'black') blackCount += 1;
        else if (card.effect.kind === 'trigger_star' && card.effect.starColor === 'green') greenCount += 1;
        else if (card.effect.kind === 'buff_riding_attack') buffCount += 1;
        else if (
          card.effect.kind === 'debuff_riding_attack' ||
          card.effect.kind === 'debuff_opponent_riding_target'
        ) {
          debuffCount += 1;
          combatCount += 1;
        } else if (
          card.effect.kind === 'swap_riding_random' ||
          card.effect.kind === 'swap_riding_target'
        ) {
          combatCount += 1;
        } else if (card.effect.kind === 'gain_strategy_card') {
          if (
            card.effect.cardKind === 'duel_challenge' ||
            card.effect.cardKind === 'power_rage' ||
            card.effect.cardKind === 'cull_animal' ||
            card.effect.cardKind === 'swap_mount'
          ) {
            combatCount += 1;
            combatStratCount += 1;
          } else {
            otherStratCount += 1;
          }
        }
      }
      return {
        redCount,
        blackCount,
        greenCount,
        buffCount,
        debuffCount,
        combatCount,
        combatStratCount,
        otherStratCount,
      };
    };

    const normal = countDrawn('blizzard');
    const hunt = countDrawn('night_hunt');
    const redRatio = hunt.redCount / sampleCount;
    const sub4Ratio =
      (hunt.blackCount + hunt.greenCount + hunt.buffCount + hunt.debuffCount) / sampleCount;

    expect(hunt.redCount).toBeGreaterThan(normal.redCount * 5);
    expect(hunt.blackCount).toBeGreaterThan(normal.blackCount * 1.6);
    expect(hunt.greenCount).toBeGreaterThan(normal.greenCount * 1.8);
    expect(hunt.buffCount).toBeGreaterThan(normal.buffCount * 2);
    expect(hunt.combatCount).toBeGreaterThan(normal.combatCount);

    // 方案 A 目标配比验证：红星 ~26% 且严格最大，其余 4 类合计 ~28%（25%～30%）
    expect(redRatio).toBeGreaterThan(0.24);
    expect(redRatio).toBeLessThan(0.28);
    expect(sub4Ratio).toBeGreaterThan(0.255);
    expect(sub4Ratio).toBeLessThan(0.305);
    expect(hunt.redCount).toBeGreaterThan(hunt.blackCount);
    expect(hunt.redCount).toBeGreaterThan(hunt.buffCount);
    expect(hunt.redCount).toBeGreaterThan(hunt.debuffCount);
    expect(hunt.redCount).toBeGreaterThan(hunt.greenCount);
    // 狂暴药水/战帖等 4 种战斗策略卡（11张）单卡抽率应显著高于其余非战斗策略卡（30张）
    expect(hunt.combatStratCount / 11).toBeGreaterThan((hunt.otherStratCount / 30) * 1.8);
  });

  it('新增两张集字卡（两套各补1字 & 优选单套双连抽）与主动合作拼字按贡献字数分红完整生效', () => {
    // 1) 全套各补1字：两套同步各补 1 个未收集字，若刚好补齐某套则自动发奖
    const allSetsIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_word_all_sets_1');
    expect(allSetsIdx).toBeGreaterThanOrEqual(0);
    const eAll = new GameEngine(fixedRng([0.01, (allSetsIdx + 0.5) / CHANCE_CARDS.length, 0.01]));
    const stAll = new GameEngine().createInitialGameState('WORD_ALL_SETS', makeSlots(2), FIXED_START_CFG);
    stAll.players[0].wordProgress['set_forest_king'] = ['森', '林', '之']; // 差 1 字集齐
    stAll.players[0].wordProgress['set_monopoly'] = ['动']; // 差 4 字
    stAll.players[0].position = 'seg_forest_2';
    const cash0 = stAll.players[0].cash;

    eAll.applyAction(stAll, 'p1', { type: 'ROLL_DICE' });
    eAll.applyAction(stAll, 'p1', { type: 'CHANCE_DRAW' });
    expect(stAll.players[0].cash).toBe(cash0 + 1000);
    expect(stAll.players[0].wordProgress['set_forest_king']).toEqual([]);
    expect(stAll.players[0].wordProgress['set_monopoly']).toHaveLength(2);
    expect(stAll.players[0].completedWordSets).toBe(1);

    // 2) 优选单套双连抽：优先锁定缺口最少且有进度的套装连抽 2 字
    const smartDoubleIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_word_smart_double_1');
    expect(smartDoubleIdx).toBeGreaterThanOrEqual(0);
    const eSmart = new GameEngine(fixedRng([0.01, (smartDoubleIdx + 0.5) / CHANCE_CARDS.length, 0.01]));
    const stSmart = new GameEngine().createInitialGameState('WORD_SMART_DOUBLE', makeSlots(2), FIXED_START_CFG);
    stSmart.players[0].wordProgress['set_monopoly'] = ['动', '物', '大']; // 缺 2 字
    stSmart.players[0].wordProgress['set_forest_king'] = ['森']; // 缺 3 字
    stSmart.players[0].position = 'seg_forest_2';
    const cashBeforeSmart = stSmart.players[0].cash;

    eSmart.applyAction(stSmart, 'p1', { type: 'ROLL_DICE' });
    eSmart.applyAction(stSmart, 'p1', { type: 'CHANCE_DRAW' });
    expect(stSmart.players[0].cash).toBe(cashBeforeSmart + 1500);
    expect(stSmart.players[0].wordProgress['set_monopoly']).toEqual([]);
    expect(stSmart.players[0].wordProgress['set_forest_king']).toEqual(['森']);

    // 3) 合作拼字按贡献字数分配 + 重叠字不浪费 + 拒绝冷却
    const plan = evaluateWordCoopPlan('set_forest_king', ['森', '林', '之'], ['林', '之', '王']);
    expect(plan).not.toBeNull();
    expect(plan!.proposerChars).toEqual(['森', '林']);
    expect(plan!.partnerChars).toEqual(['之', '王']);
    expect(plan!.proposerReward).toBe(500);
    expect(plan!.partnerReward).toBe(500);
    expect(plan!.proposerRemaining).toEqual(['之']);
    expect(plan!.partnerRemaining).toEqual(['林']);

    const eCoop = new GameEngine(fixedRng([0.01]));
    const stCoop = eCoop.createInitialGameState('WORD_COOP', makeSlots(3), FIXED_START_CFG);
    stCoop.players[0].wordProgress['set_monopoly'] = ['动', '物', '大', '富']; // 4 字 -> 1200
    stCoop.players[1].wordProgress['set_monopoly'] = ['翁']; // 1 字 -> 300
    stCoop.players[2].wordProgress['set_monopoly'] = ['富', '翁']; // 与 p1 凑齐且有重叠 '富'

    // p1 邀 p3 拼大富翁，p3 婉拒后记录冷却且回到 p1 的 WAIT_ROLL
    eCoop.applyAction(stCoop, 'p1', {
      type: 'WORD_COOP_PROPOSE',
      targetPlayerId: 'p3',
      setId: 'set_monopoly',
    });
    expect(stCoop.phase).toBe('WORD_COOP_OFFER');
    expect(getPendingActorId(stCoop)).toBe('p3');

    eCoop.applyAction(stCoop, 'p3', { type: 'WORD_COOP_RESPONSE', accept: false });
    expect(stCoop.phase).toBe('WAIT_ROLL');
    expect(getPendingActorId(stCoop)).toBe('p1');
    expect(() =>
      eCoop.applyAction(stCoop, 'p1', {
        type: 'WORD_COOP_PROPOSE',
        targetPlayerId: 'p3',
        setId: 'set_monopoly',
      })
    ).toThrow();

    // p1 改邀 p2 拼字，p2 同意后按 4:1 分账（1200 vs 300）并继续 p1 的 WAIT_ROLL
    const p1Cash0 = stCoop.players[0].cash;
    const p2Cash0 = stCoop.players[1].cash;
    eCoop.applyAction(stCoop, 'p1', {
      type: 'WORD_COOP_PROPOSE',
      targetPlayerId: 'p2',
      setId: 'set_monopoly',
    });
    expect(stCoop.phase).toBe('WORD_COOP_OFFER');
    if (stCoop.pendingAction?.type === 'WORD_COOP_OFFER') {
      expect(stCoop.pendingAction.proposerReward).toBe(1200);
      expect(stCoop.pendingAction.partnerReward).toBe(300);
    }

    eCoop.applyAction(stCoop, 'p2', { type: 'WORD_COOP_RESPONSE', accept: true });
    expect(stCoop.phase).toBe('WAIT_ROLL');
    expect(stCoop.players[0].cash).toBe(p1Cash0 + 1200);
    expect(stCoop.players[1].cash).toBe(p2Cash0 + 300);
    expect(stCoop.players[0].wordProgress['set_monopoly']).toEqual([]);
    expect(stCoop.players[1].wordProgress['set_monopoly']).toEqual([]);
    expect(stCoop.players[0].completedWordSets).toBe(1);
    expect(stCoop.players[1].completedWordSets).toBe(1);

    // 4) AI 收到拼字邀请时可自动决策回应
    const ai = new AIController();
    stCoop.players[0].wordProgress['set_forest_king'] = ['森', '林'];
    stCoop.players[1].wordProgress['set_forest_king'] = ['之', '王'];
    eCoop.applyAction(stCoop, 'p1', {
      type: 'WORD_COOP_PROPOSE',
      targetPlayerId: 'p2',
      setId: 'set_forest_king',
    });
    const aiResp = ai.decideAction(stCoop);
    expect(aiResp).toEqual({ type: 'WORD_COOP_RESPONSE', accept: true });
  });

  it('黑星换骑选择动物时应下发含新旧坐骑战力对比的 mountSwitchSummary 3D 播报，跳过时不触发', () => {
    const engine = new GameEngine(() => 0.1);
    const st = engine.createInitialGameState('BLACK_3D', makeSlots(2), FIXED_START_CFG);
    const p1 = st.players[0];
    const catDef = getAnimalDef('m_cat');
    const whaleDef = getAnimalDef('m_blue_whale');
    p1.animals = [
      { instanceId: 'a_cat', animalId: 'm_cat', tileId: 't_1', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'a_whale', animalId: 'm_blue_whale', tileId: 't_2', bonusAttack: 100, acquiredRound: 1 },
    ];
    p1.ridingAnimalId = 'a_cat';

    // 1) 从弱坐骑改骑强力传说神兽（实战攻 >= 1000）：触发传说降临级 3D 换乘播报
    st.phase = 'STAR_BLACK_SELECT';
    st.pendingAction = {
      type: 'STAR_BLACK_SELECT',
      playerId: p1.id,
      animals: [...p1.animals],
      currentRidingId: p1.ridingAnimalId,
    };
    engine.applyAction(st, p1.id, { type: 'STAR_BLACK_CHOOSE', animalInstanceId: 'a_whale' });
    expect(p1.ridingAnimalId).toBe('a_whale');
    expect(st.publicBroadcast?.mountSwitchSummary).toEqual({
      newAnimalId: 'm_blue_whale',
      newAnimalName: whaleDef.name,
      newPower: whaleDef.attack + 100,
      prevAnimalId: 'm_cat',
      prevAnimalName: catDef.name,
      prevPower: catDef.attack,
      sourceLabel: '黑星换乘',
    });
    expect(st.publicBroadcast?.title).toContain('传说神兽');

    // 2) 选择跳过不换骑（null）：不改变骑行动物且不触发 3D 换乘舞台，但发送保持原坐骑的提示播报
    const seqBeforeSkip = st.publicBroadcast?.seq ?? 0;
    st.currentPlayerIndex = 0;
    st.phase = 'STAR_BLACK_SELECT';
    st.pendingAction = {
      type: 'STAR_BLACK_SELECT',
      playerId: p1.id,
      animals: [...p1.animals],
      currentRidingId: p1.ridingAnimalId,
    };
    engine.applyAction(st, p1.id, { type: 'STAR_BLACK_CHOOSE', animalInstanceId: null });
    expect(p1.ridingAnimalId).toBe('a_whale');
    expect(st.publicBroadcast?.seq).toBeGreaterThan(seqBeforeSkip);
    expect(st.publicBroadcast?.mountSwitchSummary).toBeUndefined();
    expect(st.publicBroadcast?.title).toContain('保持原坐骑');

    // 3) 传入当前已骑行动物 ID：同样视为保持原坐骑，不触发自换乘 3D 播报，发送提示播报
    const seqBeforeSame = st.publicBroadcast?.seq ?? 0;
    st.currentPlayerIndex = 0;
    st.phase = 'STAR_BLACK_SELECT';
    st.pendingAction = {
      type: 'STAR_BLACK_SELECT',
      playerId: p1.id,
      animals: [...p1.animals],
      currentRidingId: p1.ridingAnimalId,
    };
    engine.applyAction(st, p1.id, { type: 'STAR_BLACK_CHOOSE', animalInstanceId: 'a_whale' });
    expect(p1.ridingAnimalId).toBe('a_whale');
    expect(st.publicBroadcast?.seq).toBeGreaterThan(seqBeforeSame);
    expect(st.publicBroadcast?.mountSwitchSummary).toBeUndefined();
    expect(st.publicBroadcast?.title).toContain('保持原坐骑');
  });

  it('狂风季风季：策略卡出率升至约35%、5格顺风异变及复原、飞翔/疾速免阻与+80赏金（含未开策略卡兜底）', () => {
    const sampleCount = 8000;
    const makeSampler = (seed: number) => {
      let s = seed >>> 0;
      return () => {
        s = (Math.imul(1664525, s) + 1013904223) >>> 0;
        return s / 0x100000000;
      };
    };

    for (const mode of ['classic', 'hardcore', 'chaos', 'welfare'] as const) {
      const rng = makeSampler(777);
      let stratCount = 0;
      for (let i = 0; i < sampleCount; i++) {
        const card = pickChanceCardByMode(mode, rng, true, 'monsoon');
        if (card.effect.kind === 'gain_strategy_card') stratCount += 1;
      }
      const ratio = stratCount / sampleCount;
      expect(ratio).toBeGreaterThanOrEqual(0.32);
      expect(ratio).toBeLessThanOrEqual(0.38);
    }

    // 2) 固定顺序轮换至 monsoon，校验 5 格临时异变为顺风奇遇格并在切出后还原
    const seqEngine = new GameEngine(fixedRng([0.3]));
    const seqState = seqEngine.createInitialGameState('MS_MUT', makeSlots(2), {
      ...FIXED_START_CFG,
      dynamicMap: false,
      ecoWeather: true,
      ecoWeatherRandom: false,
      strategyCards: true,
    });
    const endRound = (r: number) => {
      seqState.round = r;
      seqState.currentPlayerIndex = 1;
      seqState.phase = 'BUY_PROMPT';
      seqState.pendingAction = {
        type: 'BUY_PROMPT',
        playerId: 'p2',
        tileId: 'seg_forest_1',
        animalId: ANIMALS[0].id,
        price: ANIMALS[0].attack,
      };
      seqEngine.applyAction(seqState, 'p2', { type: 'BUY_DECISION', buy: false });
    };
    endRound(5); // drought
    endRound(10); // harvest
    endRound(15); // monsoon
    expect(seqState.ecoWeather?.currentId).toBe('monsoon');
    const monsoonMuts = seqState.ecoWeather?.monsoonMutations ?? [];
    expect(monsoonMuts).toHaveLength(5);
    for (const m of monsoonMuts) {
      const node = seqState.mapNodes?.find((n) => n.id === m.nodeId);
      expect(node?.type).toBe('chance');
      expect(node?.name).toBe('顺风奇遇 · 狂风');
      expect(MAP_NODE_MAP[m.nodeId].type).toBe(m.originalType);
    }
    // 切出到 night_hunt 时可能立即被狩猎季选为星格；切到 blizzard 后所有异变都应完全还原为原貌
    endRound(20); // night_hunt
    expect(seqState.ecoWeather?.monsoonMutations).toBeUndefined();
    expect(seqState.ecoWeather?.lastExitedMonsoonMutations).toEqual(monsoonMuts);
    endRound(25); // blizzard
    for (const m of monsoonMuts) {
      const node = seqState.mapNodes?.find((n) => n.id === m.nodeId);
      expect(node?.type).toBe(m.originalType);
      expect(node?.name).toBe(m.originalName);
    }

    // 3) 骑行飞翔动物免疫寒冰拖步咒 & 免疫滑坡陷阱
    const flyAnimal = ANIMALS.find((a) => a.tags.includes('fly'))!;
    const slipNode = MAP_NODES.find((n) => n.type === 'slip' && n.prev.length > 0)!;
    const prevNodeId = slipNode.prev[0];
    const windEngine = new GameEngine(fixedRng([0.99])); // roll 6
    const ws = windEngine.createInitialGameState('MS_WIND', makeSlots(2), {
      ...FIXED_START_CFG,
      ecoWeather: true,
      ecoWeatherRandom: false,
      strategyCards: true,
    });
    ws.ecoWeather!.currentId = 'monsoon';
    ws.players[0].animals = [
      { instanceId: 'p1_fly', animalId: flyAnimal.id, tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
    ];
    ws.players[0].ridingAnimalId = 'p1_fly';
    ws.players[0].tempSlowCurse = true;
    ws.players[0].strategyCards = ['remote_dice'];
    ws.players[0].position = prevNodeId;
    // 用遥控命运骰走 1 步踏入滑坡格：既免疫寒冰减速（实走 1 步不是被限制），若走 5 步也不受 2 步上限
    ws.players[0].position = 'seg_forest_1';
    windEngine.applyAction(ws, 'p1', { type: 'USE_STRATEGY_CARD', cardKind: 'remote_dice', remoteSteps: 5 });
    expect(ws.lastStep?.diceValue).toBe(5);
    expect(ws.lastStep?.pathTaken).toHaveLength(6); // 起点 + 5步，未受寒冰 2 步限制
    expect(ws.players[0].tempSlowCurse).toBe(false);

    // 直接踩入滑坡格验证免疫后退
    const slipEngine = new GameEngine(fixedRng([0.01])); // roll 1
    const ss = slipEngine.createInitialGameState('MS_SLIP', makeSlots(2), {
      ...FIXED_START_CFG,
      dynamicMap: false,
      ecoWeather: true,
    });
    ss.ecoWeather!.currentId = 'monsoon';
    ss.players[0].animals = [
      { instanceId: 'p1_fly', animalId: flyAnimal.id, tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
    ];
    ss.players[0].ridingAnimalId = 'p1_fly';
    ss.players[0].position = prevNodeId;
    slipEngine.applyAction(ss, 'p1', { type: 'ROLL_DICE' });
    expect(ss.players[0].position).toBe(slipNode.id); // 停在滑坡格未被退回

    // 4) 开启策略卡时，骑行飞翔动物在狂风季风季通过奇遇抽中策略卡额外获 +80 赏金
    let stratRngSeq = 0.01;
    for (let tryIdx = 0; tryIdx < 20; tryIdx++) {
      const probeRng = fixedRng([tryIdx * 0.05]);
      if (pickChanceCardByMode('classic', probeRng, true, 'monsoon').effect.kind === 'gain_strategy_card') {
        stratRngSeq = tryIdx * 0.05;
        break;
      }
    }
    const bonusEngine = new GameEngine(fixedRng([stratRngSeq, 0.05]));
    const bState = bonusEngine.createInitialGameState('MS_BONUS', makeSlots(2), {
      ...FIXED_START_CFG,
      ecoWeather: true,
      strategyCards: true,
    });
    bState.ecoWeather!.currentId = 'monsoon';
    bState.players[0].animals = [
      { instanceId: 'p1_fly', animalId: flyAnimal.id, tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
    ];
    bState.players[0].ridingAnimalId = 'p1_fly';
    const chanceNode = MAP_NODES.find((n) => n.type === 'chance')!;
    bState.players[0].position = chanceNode.id;
    bState.phase = 'CHANCE_DRAW';
    bState.pendingAction = {
      type: 'CHANCE_DRAW',
      playerId: 'p1',
      tileId: chanceNode.id,
      tileName: chanceNode.name,
    };
    const cashBeforeStratDraw = bState.players[0].cash;
    bonusEngine.applyAction(bState, 'p1', { type: 'CHANCE_DRAW' });
    expect(bState.players[0].cash).toBe(cashBeforeStratDraw + 80);

    // 5) 未开启策略卡时，骑行飞翔动物经过自家起点获 +80 兜底赏金
    const startEngine = new GameEngine(fixedRng([0.5])); // roll 4
    const sNoStrat = startEngine.createInitialGameState('MS_NO_STRAT', makeSlots(2), {
      ...FIXED_START_CFG,
      crossStartLoop: false,
      ecoWeather: true,
      strategyCards: false,
    });
    sNoStrat.ecoWeather!.currentId = 'monsoon';
    sNoStrat.players[0].animals = [
      { instanceId: 'p1_fly', animalId: flyAnimal.id, tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
    ];
    sNoStrat.players[0].ridingAnimalId = 'p1_fly';
    const allNodes = sNoStrat.mapNodes ?? MAP_NODES;
    const beforeHomeNode = allNodes.find((n) => n.next.includes(sNoStrat.players[0].homeCornerId))!;
    sNoStrat.players[0].position = beforeHomeNode.id;
    const cashBefore = sNoStrat.players[0].cash;
    startEngine.applyAction(sNoStrat, 'p1', { type: 'ROLL_DICE' });
    expect(sNoStrat.players[0].cash).toBe(cashBefore + FIXED_START_CFG.passStartBonus + 80);
  });

  it('暴雪深雪封顶4步与极地破冰路费-15%、烈日水生决斗-80、丰收祭被踩银行补+50', () => {
    const polarAnimal = ANIMALS.find((a) => a.tags.includes('polar'))!;
    const normalAnimal = ANIMALS.find((a) => !a.tags.includes('polar') && !a.tags.includes('endangered'))!;
    const herbAnimal = ANIMALS.find((a) => a.tags.includes('herbivore'))!;

    // 1) 暴雪季：普通动物掷 6 点被深雪限制仅走 4 步；极地动物踩他人动物格享 -15% 破冰减免
    const blzEngine = new GameEngine(fixedRng([0.99])); // roll 6
    const bs = blzEngine.createInitialGameState('BLZ_CAP', makeSlots(2), {
      ...FIXED_START_CFG,
      ecoWeather: true,
      ecoWeatherRandom: false,
    });
    expect(bs.ecoWeather?.currentId).toBe('blizzard');
    bs.players[0].animals = [
      { instanceId: 'p1_norm', animalId: normalAnimal.id, tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
    ];
    bs.players[0].ridingAnimalId = 'p1_norm';
    bs.players[0].position = 'n_start';
    blzEngine.applyAction(bs, 'p1', { type: 'ROLL_DICE' });
    expect(bs.lastStep?.diceValue).toBe(6);
    expect(bs.lastStep?.pathTaken).toHaveLength(5); // 起点 + 4 步

    // 极地骑行踩对手格过路费 -15%
    const tollEngine = new GameEngine(fixedRng([0.01])); // roll 1
    const ts = tollEngine.createInitialGameState('BLZ_POLAR_TOLL', makeSlots(2), {
      ...FIXED_START_CFG,
      ecoWeather: true,
      ecoWeatherRandom: false,
    });
    ts.players[0].animals = [
      { instanceId: 'p1_polar', animalId: polarAnimal.id, tileId: 't_polar', bonusAttack: 0, acquiredRound: 1 },
    ];
    ts.players[0].ridingAnimalId = 'p1_polar';
    ts.players[0].cash = 3000;
    ts.players[0].position = 'seg_forest_1';
    ts.board['seg_forest_2'].animalId = normalAnimal.id;
    ts.board['seg_forest_2'].ownerId = 'p2';
    ts.players[1].animals = [
      { instanceId: 'p2_norm', animalId: normalAnimal.id, tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    const rawToll = calcEffectiveAnimalToll(
      normalAnimal.defense,
      0,
      FIXED_START_CFG,
      0,
      calcWeatherTollAdjust(normalAnimal.defense, normalAnimal.tags, 'blizzard')
    ).totalToll;
    const expectedPay = rawToll - calcWeatherPayerTollDiscount(rawToll, polarAnimal.tags, 'blizzard');
    tollEngine.applyAction(ts, 'p1', { type: 'ROLL_DICE' });
    expect(ts.players[0].cash).toBe(3000 - expectedPay);

    // 2) 金秋丰收祭：他人踩中草食动物缴费时，银行额外向主人发 +50 金币补贴
    const hvEngine = new GameEngine(fixedRng([0.01]));
    const hs = hvEngine.createInitialGameState('HV_SUBSIDY', makeSlots(2), {
      ...FIXED_START_CFG,
      ecoWeather: true,
    });
    hs.ecoWeather!.currentId = 'harvest';
    hs.board['seg_forest_2'].animalId = herbAnimal.id;
    hs.board['seg_forest_2'].ownerId = 'p2';
    hs.players[1].animals = [
      { instanceId: 'p2_herb', animalId: herbAnimal.id, tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    hs.players[0].position = 'seg_forest_1';
    const p2CashBefore = hs.players[1].cash;
    hvEngine.applyAction(hs, 'p1', { type: 'ROLL_DICE' });
    expect(hs.players[1].cash).toBe(p2CashBefore + herbAnimal.defense + 50);
  });

  it('红星 2v2 双打组队（>4人）：玩家自选蛇形点将、鼠象破防与生态协同、主将夺兽/副将零风险获赏加攻完整生效', () => {
    const tiger = getAnimalDef('m_tiger'); // forest, 1180, [douShouQi, zodiac, carnivore, swim, endangered]
    const cat = getAnimalDef('m_cat'); // forest, 320, [douShouQi, carnivore, climb, nocturnal]
    const mouse = getAnimalDef('m_mouse'); // forest, 150, [douShouQi, zodiac, omnivore, nocturnal, climb]
    const elephant = getAnimalDef('m_elephant'); // savanna, 1400, [douShouQi, herbivore, giant, endangered]
    const lion = getAnimalDef('m_lion'); // savanna, 1250, [douShouQi, carnivore, fast]

    const engine = new GameEngine(fixedRng([0.01])); // roll 1
    const state = engine.createInitialGameState('TEAM_DUEL_1', makeSlots(5), {
      ...FIXED_START_CFG,
      redStarTeamDuel: true,
      redStarTeamMode: 'player_choice',
    });

    // p1(小老鼠 150) + p3(老虎 1180) vs p2(非洲象 1400，遭鼠象奇袭减半变700) + p4(狮子 1250)
    const setups: Array<[number, string, string]> = [
      [0, mouse.id, 'seg_forest_1'],
      [1, elephant.id, 'seg_forest_2'],
      [2, tiger.id, 'seg_forest_4'],
      [3, lion.id, 'seg_forest_5'],
      [4, cat.id, 'seg_forest_7'],
    ];
    for (const [idx, animalId, tileId] of setups) {
      state.board[tileId].animalId = animalId;
      state.board[tileId].ownerId = state.players[idx].id;
      state.players[idx].animals = [
        { instanceId: `mount_${idx}`, animalId, tileId, bonusAttack: 0, acquiredRound: 1 },
      ];
      state.players[idx].ridingAnimalId = `mount_${idx}`;
    }

    const prevRedNodeId = MAP_NODE_MAP['n_red_star_east'].prev[0];
    state.players[0].position = prevRedNodeId;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('STAR_RED_SELECT');
    expect(state.pendingAction?.type).toBe('STAR_RED_SELECT');
    if (state.pendingAction?.type !== 'STAR_RED_SELECT') return;
    expect(state.pendingAction.canTeamDuel).toBe(true);
    expect(state.pendingAction.teamDuelMode).toBe('player_choice');

    // p1 选择 2v2 挑战主对手 p2（非洲象）
    engine.applyAction(state, 'p1', {
      type: 'STAR_RED_CHOOSE',
      targetPlayerId: 'p2',
      duelFormat: '2v2',
    });
    expect(state.phase).toBe('STAR_RED_TEAM_PICK');
    expect(getPendingActorId(state)).toBe('p2'); // 先由主对手 p2 挑队友

    // 非 p2 操作应被权限拦截报错
    expect(() =>
      engine.applyAction(state, 'p1', { type: 'STAR_RED_TEAM_PICK_ALLY', allyPlayerId: 'p3' })
    ).toThrow(/当前不是你的回合/);

    // p2 选择 p4(狮子) 为队友 -> 轮到 p1 选队友
    engine.applyAction(state, 'p2', { type: 'STAR_RED_TEAM_PICK_ALLY', allyPlayerId: 'p4' });
    expect(state.phase).toBe('STAR_RED_TEAM_PICK');
    expect(getPendingActorId(state)).toBe('p1');

    const p1CashBefore = state.players[0].cash;
    const p2CashBefore = state.players[1].cash;
    const p3CashBefore = state.players[2].cash;
    const p4CashBefore = state.players[3].cash;

    // p1 选择 p3(老虎) 为队友（同 forest 生态 +150 + douShouQi 合击 +120 = 270；且小老鼠使 p2 非洲象减半 -700）
    // 进攻方：150 + 1180 + 270 = 1600
    // 防守方：1400 + 1250 + 270(savanna+150, douShouQi+120) - 700(鼠象奇袭) = 2220
    // 2220 > 1600，p2&p4 胜出，p2 夺走 p1 的小老鼠(p1 不赔钱)，p3(败方副将) 保留老虎且赔付 200 金币给 p4(胜方副将)，p4 狮子攻+100！
    engine.applyAction(state, 'p1', { type: 'STAR_RED_TEAM_PICK_ALLY', allyPlayerId: 'p3' });
    expect(state.phase).toBe('WAIT_ROLL'); // 已交棒给 p2
    expect(state.lastStep?.battleSummary?.teamBattle).toBeDefined();
    expect(state.lastStep?.battleSummary?.attackerPower).toBe(1600);
    expect(state.lastStep?.battleSummary?.defenderPower).toBe(2220);
    expect(state.lastStep?.battleSummary?.teamBattle?.defenderMousePenalty).toBe(700);
    expect(state.lastStep?.battleSummary?.teamBattle?.winningSide).toBe('defender');
    expect(state.lastStep?.battleSummary?.teamBattle?.allyRewardCash).toBe(200);

    // 胜方主将 p2 夺走 p1 的小老鼠、败方主将 p1 现金不变（不赔钱）；败方副将 p3 保留老虎且赔 200 金币；胜方副将 p4 得 200 金币且狮子永久+100攻
    expect(state.players[0].animals).toHaveLength(0);
    expect(state.players[0].ridingAnimalId).toBeNull();
    expect(state.players[0].cash).toBe(p1CashBefore);
    expect(state.players[1].animals.some((a) => a.animalId === 'm_mouse')).toBe(true);
    expect(state.players[1].cash).toBe(p2CashBefore);
    expect(state.players[2].animals).toHaveLength(1);
    expect(state.players[2].ridingAnimalId).toBe('mount_2');
    expect(state.players[2].cash).toBe(p3CashBefore - 200);
    expect(state.players[3].cash).toBe(p4CashBefore + 200);
    expect(state.players[3].animals[0].bonusAttack).toBe(100);
  });

  it('红星 2v2 败方副将现金不足 200 时仅赔付其全部现有现金且不破产，胜方副将仅拿到该实际金额', () => {
    const prevRedNodeId = MAP_NODE_MAP['n_red_star_east'].prev[0];
    const engine = new GameEngine(fixedRng([0.01]));
    const state = engine.createInitialGameState('TEAM_POOR_ALLY', makeSlots(5), {
      ...FIXED_START_CFG,
      redStarTeamDuel: true,
      redStarTeamMode: 'player_choice',
    });
    const setups: Array<[number, string, string]> = [
      [0, 'm_cat', 'seg_forest_1'],
      [1, 'm_lion', 'seg_forest_2'],
      [2, 'm_cat', 'seg_forest_4'],
      [3, 'm_lion', 'seg_forest_5'],
      [4, 'm_cat', 'seg_forest_7'],
    ];
    for (const [idx, animalId, tileId] of setups) {
      state.board[tileId].animalId = animalId;
      state.board[tileId].ownerId = state.players[idx].id;
      state.players[idx].animals = [
        { instanceId: `pa_${idx}`, animalId, tileId, bonusAttack: 0, acquiredRound: 1 },
      ];
      state.players[idx].ridingAnimalId = `pa_${idx}`;
    }

    // 败方副将 p3 仅剩 75 金币
    state.players[2].cash = 75;
    const p4CashBefore = state.players[3].cash;
    const p1CashBefore = state.players[0].cash;
    state.players[0].position = prevRedNodeId;

    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    engine.applyAction(state, 'p1', { type: 'STAR_RED_CHOOSE', targetPlayerId: 'p2', duelFormat: '2v2' });
    engine.applyAction(state, 'p2', { type: 'STAR_RED_TEAM_PICK_ALLY', allyPlayerId: 'p4' });
    engine.applyAction(state, 'p1', { type: 'STAR_RED_TEAM_PICK_ALLY', allyPlayerId: 'p3' });

    expect(state.phase).toBe('WAIT_ROLL'); // 未触发 DEBT_SETTLE 抵债
    expect(state.players[0].cash).toBe(p1CashBefore);
    expect(state.players[2].cash).toBe(0);
    expect(state.players[3].cash).toBe(p4CashBefore + 75);
    expect(state.players[3].animals[0].bonusAttack).toBe(100);
    expect(state.lastStep?.battleSummary?.teamBattle?.allyRewardCash).toBe(75);
  });

  it('红星 2v2 系统随机抽取、4人拼点对子暴击、持骑人数不足降级与「双打战帖卡」全AI稳定完赛', () => {
    // 1) 系统随机模式：rng=0.1 (<0.5) 抽取 2v2，且开启拼点波动，双方投出同点触发 +300 对子暴击
    const prevRedNodeId = MAP_NODE_MAP['n_red_star_east'].prev[0];
    const rs = new GameEngine().createInitialGameState('TEAM_RANDOM', makeSlots(5), {
      ...FIXED_START_CFG,
      redStarTeamDuel: true,
      redStarTeamMode: 'random',
      redStarDuelDice: true,
    });
    const randEngine = new GameEngine(fixedRng([0.01, 0.1, 0.4, 0.4, 0.1, 0.9]));
    // 0.01->走1步踩红星；0.1->随机抽中2v2；0.4(投3)/0.4(投3)进攻方对子+300；0.1(投1)/0.9(投6)防守方无对子
    const baseAnimalIds = ['m_cat', 'm_cat', 'm_cat', 'm_cat', 'm_cat'];
    const baseTiles = ['seg_forest_1', 'seg_forest_2', 'seg_forest_4', 'seg_forest_5', 'seg_forest_7'];
    baseAnimalIds.forEach((aid, idx) => {
      rs.board[baseTiles[idx]].animalId = aid;
      rs.board[baseTiles[idx]].ownerId = rs.players[idx].id;
      rs.players[idx].animals = [
        { instanceId: `r_m_${idx}`, animalId: aid, tileId: baseTiles[idx], bonusAttack: 0, acquiredRound: 1 },
      ];
      rs.players[idx].ridingAnimalId = `r_m_${idx}`;
    });
    rs.players[0].position = prevRedNodeId;
    randEngine.applyAction(rs, 'p1', { type: 'ROLL_DICE' });
    expect(rs.pendingAction?.type).toBe('STAR_RED_SELECT');
    if (rs.pendingAction?.type !== 'STAR_RED_SELECT') return;
    expect(rs.pendingAction.teamDuelMode).toBe('random');
    expect(rs.pendingAction.resolvedDuelFormat).toBe('2v2');

    // 即便传入 1v1 也会被随机锁定覆盖为 2v2
    randEngine.applyAction(rs, 'p1', {
      type: 'STAR_RED_CHOOSE',
      targetPlayerId: 'p2',
      duelFormat: '1v1',
    });
    expect(rs.phase).toBe('STAR_RED_TEAM_PICK');
    randEngine.applyAction(rs, 'p2', { type: 'STAR_RED_TEAM_PICK_ALLY', allyPlayerId: 'p4' });
    randEngine.applyAction(rs, 'p1', { type: 'STAR_RED_TEAM_PICK_ALLY', allyPlayerId: 'p3' });

    expect(rs.phase).toBe('STAR_RED_TEAM_DUEL_ROLL');
    expect(getPendingActorId(rs)).toBe('p1');
    randEngine.applyAction(rs, 'p1', { type: 'STAR_RED_DUEL_ROLL' });
    expect(getPendingActorId(rs)).toBe('p3');
    randEngine.applyAction(rs, 'p3', { type: 'STAR_RED_DUEL_ROLL' });
    expect(getPendingActorId(rs)).toBe('p2');
    randEngine.applyAction(rs, 'p2', { type: 'STAR_RED_DUEL_ROLL' });
    expect(getPendingActorId(rs)).toBe('p4');
    randEngine.applyAction(rs, 'p4', { type: 'STAR_RED_DUEL_ROLL' });

    expect(rs.lastStep?.battleSummary?.teamBattle?.attackerPairBonus).toBe(300);
    expect(rs.lastStep?.battleSummary?.teamBattle?.defenderPairBonus).toBeUndefined();
    expect(rs.lastStep?.battleSummary?.teamBattle?.winningSide).toBe('attacker');

    // 2) 仅 3 人持坐骑时自动降级为 1v1
    const fbEngine = new GameEngine(fixedRng([0.01]));
    const fbs = fbEngine.createInitialGameState('TEAM_FALLBACK', makeSlots(5), {
      ...FIXED_START_CFG,
      redStarTeamDuel: true,
      redStarTeamMode: 'player_choice',
    });
    for (let i = 0; i < 3; i++) {
      fbs.players[i].animals = [
        { instanceId: `fb_${i}`, animalId: 'm_cat', tileId: baseTiles[i], bonusAttack: 0, acquiredRound: 1 },
      ];
      fbs.players[i].ridingAnimalId = `fb_${i}`;
    }
    fbs.players[0].position = prevRedNodeId;
    fbEngine.applyAction(fbs, 'p1', { type: 'ROLL_DICE' });
    expect(fbs.pendingAction?.type).toBe('STAR_RED_SELECT');
    if (fbs.pendingAction?.type === 'STAR_RED_SELECT') {
      expect(fbs.pendingAction.canTeamDuel).toBeUndefined();
      expect(fbs.pendingAction.teamDuelFallbackReason).toContain('不足 4 人');
    }

    // 3) 策略卡「双打战帖卡」打完后回到 WAIT_ROLL 继续投骰（恰 4 人持骑时自动配对第4人）
    const cardEngine = new GameEngine();
    const cs = cardEngine.createInitialGameState('TEAM_CARD', makeSlots(5), {
      ...FIXED_START_CFG,
      strategyCards: true,
      redStarTeamDuel: true,
    });
    for (let i = 0; i < 4; i++) {
      cs.players[i].animals = [
        { instanceId: `cm_${i}`, animalId: 'm_cat', tileId: baseTiles[i], bonusAttack: 0, acquiredRound: 1 },
      ];
      cs.players[i].ridingAnimalId = `cm_${i}`;
    }
    cs.players[0].strategyCards = ['team_duel_challenge'];
    cardEngine.applyAction(cs, 'p1', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'team_duel_challenge',
      targetPlayerId: 'p2',
    });
    expect(cs.phase).toBe('STAR_RED_TEAM_PICK');
    // 只剩 p3/p4 两位候选人，p2 选 p3 后 p4 自动加入进攻方并直接结算回到 p1 的 WAIT_ROLL
    cardEngine.applyAction(cs, 'p2', { type: 'STAR_RED_TEAM_PICK_ALLY', allyPlayerId: 'p3' });
    expect(cs.phase).toBe('WAIT_ROLL');
    expect(cs.currentPlayerIndex).toBe(0);

    // 4) 6 人全 AI 开启红星双打 + 拼点 + 策略手牌模拟至终局不卡死
    const aiEngine = new GameEngine();
    const aiController = new AIController();
    const simState = aiEngine.createInitialGameState('AI_TEAM_6P', makeSlots(6), {
      ...DEFAULT_GAME_CONFIG,
      winAnimalCount: 6,
      redStarTeamDuel: true,
      redStarTeamMode: 'player_choice',
      redStarDuelDice: true,
      strategyCards: true,
    });
    let steps = 0;
    while (simState.phase !== 'GAME_OVER' && steps < 4000) {
      const action = aiController.decideAction(simState);
      expect(action).not.toBeNull();
      const actorId = getPendingActorId(simState)!;
      aiEngine.applyAction(simState, actorId, action!);
      steps += 1;
    }
    expect(simState.phase).toBe('GAME_OVER');
  });

  it('奇遇卡【🎭 强弱平衡大乱斗】：仅双打>4人局可抽中，自动配对第1+倒数第1 VS 第2+倒数第2，不夺兽且胜队每人+300金币+100攻', () => {
    // 未开双打时屏蔽专属卡
    for (let i = 0; i < 300; i++) {
      const cOff = pickChanceCardByMode('classic', () => i / 300, true, null, false);
      expect(cOff.teamDuelPoolOnly).toBeFalsy();
      if (cOff.effect.kind === 'gain_strategy_card') {
        expect(cOff.effect.cardKind).not.toBe('team_duel_challenge');
      }
    }

    const fullTeamBasePool = [...CHANCE_CARDS, ...TEAM_DUEL_CHANCE_CARDS];
    const balIdx = fullTeamBasePool.findIndex((c) => c.id === 'c_balance_team_duel');
    expect(balIdx).toBeGreaterThanOrEqual(0);
    const hitRng = (balIdx + 0.5) / fullTeamBasePool.length;

    const engine = new GameEngine(fixedRng([0.01, hitRng]));
    const state = new GameEngine().createInitialGameState('BAL_DUEL', makeSlots(5), {
      ...FIXED_START_CFG,
      redStarTeamDuel: true,
    });
    // 总资产排序：p1(5000+1400=6400) 第1 > p2(4000+1250=5250) 第2 > p3(3000+320=3320) > p4(2000+320=2320) 第4/倒数第2 > p5(500+150=650) 倒数第1
    const setup: Array<[number, number, string, string]> = [
      [0, 5000, 'm_elephant', 'seg_forest_1'],
      [1, 4000, 'm_lion', 'seg_forest_2'],
      [2, 3000, 'm_cat', 'seg_forest_4'],
      [3, 2000, 'm_cat', 'seg_forest_5'],
      [4, 500, 'm_mouse', 'seg_forest_7'],
    ];
    for (const [idx, cash, aid, tid] of setup) {
      state.players[idx].cash = cash;
      state.board[tid].animalId = aid;
      state.board[tid].ownerId = state.players[idx].id;
      state.players[idx].animals = [
        { instanceId: `bm_${idx}`, animalId: aid, tileId: tid, bonusAttack: 0, acquiredRound: 1 },
      ];
      state.players[idx].ridingAnimalId = `bm_${idx}`;
    }

    state.players[0].position = 'seg_forest_2'; // 下 1 步 seg_forest_3 (chance)
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    engine.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    expect(state.pendingAction?.type).toBe('CHANCE_DISPLAY');
    if (state.pendingAction?.type === 'CHANCE_DISPLAY') {
      expect(state.pendingAction.card.id).toBe('c_balance_team_duel');
    }

    // 确认后直接触发【p1(1400)+p5(150) VS p2(1250)+p4(320)】：
    // 进攻方：1400 + 150 + 120(douShouQi) = 1670；防守方：1250 + 320 + 120(douShouQi) - 700(p5小老鼠让p1大象减半? 等等：小老鼠在进攻方，防守方没有大象！所以防守方0减半，= 1690)
    // 1690 > 1670 -> p2 & p4 胜出！每人+300金币且各自骑行动物+100攻，且 p1 的大象不被夺走！
    engine.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(state.phase).toBe('WAIT_ROLL');
    const summary = state.lastStep?.battleSummary;
    expect(summary?.teamBattle?.isBalanceExhibition).toBe(true);
    expect(summary?.attackerId).toBe('p1');
    expect(summary?.teamBattle?.attackerAllyId).toBe('p5');
    expect(summary?.defenderId).toBe('p2');
    expect(summary?.teamBattle?.defenderAllyId).toBe('p4');
    expect(summary?.teamBattle?.winningSide).toBe('defender');

    // 不夺兽：p1 依然拥有非洲象，p2/p4 各得 +300 金币与 +100 攻
    expect(state.players[0].animals[0].animalId).toBe('m_elephant');
    expect(state.players[0].cash).toBe(5000);
    expect(state.players[1].cash).toBe(4300);
    expect(state.players[1].animals[0].bonusAttack).toBe(100);
    expect(state.players[3].cash).toBe(2300);
    expect(state.players[3].animals[0].bonusAttack).toBe(100);
  });

  it('奇遇卡【🤝 福祸相依契约】：奇数11分6/5、过路费平摊且双方一起进抵债破产、魔鬼转盘双双拽入并满1轮解绑', () => {
    // 1) 精确验证 11 块奇数拆分
    expect(splitFateBondGain(11, 'initiator')).toBe(6);
    expect(splitFateBondGain(11, 'partner')).toBe(5);
    expect(splitFateBondPay(11, 'initiator')).toBe(5);
    expect(splitFateBondPay(11, 'partner')).toBe(6);

    const fullTeamBasePool = [...CHANCE_CARDS, ...TEAM_DUEL_CHANCE_CARDS];
    const bondIdx = fullTeamBasePool.findIndex((c) => c.id === 'c_fate_bond');
    expect(bondIdx).toBeGreaterThanOrEqual(0);
    const hitBondRng = (bondIdx + 0.5) / fullTeamBasePool.length;

    const engine = new GameEngine(fixedRng([0.01, hitBondRng]));
    const state = new GameEngine().createInitialGameState('FATE_BOND', makeSlots(5), {
      ...FIXED_START_CFG,
      redStarTeamDuel: true,
    });
    state.players[0].position = 'seg_forest_2'; // 下 1 步 seg_forest_3 (chance)
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    engine.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    engine.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(state.phase).toBe('CHANCE_TARGET_SELECT');

    // p1 指定 p2 绑定福祸相依契约
    engine.applyAction(state, 'p1', { type: 'CHANCE_CHOOSE_TARGET', targetPlayerId: 'p2' });
    expect(state.players[0].fateBond?.partnerId).toBe('p2');
    expect(state.players[0].fateBond?.role).toBe('initiator');
    expect(state.players[1].fateBond?.partnerId).toBe('p1');
    expect(state.players[1].fateBond?.role).toBe('partner');

    // 2) 契约期间奇遇盈利平分 & 魔鬼转盘双双拽入
    const selfLoopIdx = fullTeamBasePool.findIndex((c) => c.effect.kind === 'self_to_loop');
    const bonusIdx = fullTeamBasePool.findIndex(
      (c) => c.effect.kind === 'bonus_flat' && c.effect.amount === 400
    );
    expect(selfLoopIdx).toBeGreaterThanOrEqual(0);
    expect(bonusIdx).toBeGreaterThanOrEqual(0);

    // 模拟轮到 p1：抽中 +400 奇遇，与 p2 各分 200
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    const p1CashBefore = state.players[0].cash;
    const p2CashBefore = state.players[1].cash;
    const bonusEngine = new GameEngine(fixedRng([0.01, (bonusIdx + 0.5) / fullTeamBasePool.length]));
    state.players[0].position = 'seg_forest_2';
    bonusEngine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    bonusEngine.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    bonusEngine.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(state.players[0].cash).toBe(p1CashBefore + 200);
    expect(state.players[1].cash).toBe(p2CashBefore + 200);

    // 模拟 p1 抽中堕入南境魔鬼转盘：p2（未在转盘、未坐牢）被一并拽进 branch_c2_1！
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_2';
    state.players[1].position = 'seg_forest_1';
    const loopEngine = new GameEngine(fixedRng([0.01, (selfLoopIdx + 0.5) / fullTeamBasePool.length]));
    loopEngine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    loopEngine.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    loopEngine.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(state.players[0].position).toBe('branch_c2_1');
    expect(state.players[1].position).toBe('branch_c2_1');
    expect(
      state.lastStep?.specialMoves?.some((m) => m.kind === 'devil_loop' && m.playerId === 'p2')
    ).toBe(true);

    // 3) 踩中第三人 p3 高价动物坑过路费 1000，一人一半各担 500，两人现金均不足 -> 先后进入 DEBT_SETTLE 一起破产！
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_1';
    state.players[0].cash = 100;
    state.players[0].animals = [];
    state.players[1].cash = 100;
    state.players[1].animals = [];
    state.board['seg_forest_2'].animalId = 'm_tiger'; // defense = 1180 - 200 = 980 -> 各付 490
    state.board['seg_forest_2'].ownerId = 'p3';
    state.players[2].animals = [
      { instanceId: 'p3_t', animalId: 'm_tiger', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    const tollEngine = new GameEngine(fixedRng([0.01]));
    tollEngine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('DEBT_SETTLE');
    expect(getPendingActorId(state)).toBe('p1');
    expect(state.pendingAction?.type === 'DEBT_SETTLE' && state.pendingAction.amountOwed).toBe(490);

    // p1 宣布破产后，立即弹出搭档 p2 的 DEBT_SETTLE 让 p2 也处理 490 债务并破产
    tollEngine.applyAction(state, 'p1', { type: 'DEBT_DECLARE_BANKRUPT' });
    expect(state.players[0].bankrupt).toBe(true);
    expect(state.phase).toBe('DEBT_SETTLE');
    expect(getPendingActorId(state)).toBe('p2');
    expect(state.pendingAction?.type === 'DEBT_SETTLE' && state.pendingAction.amountOwed).toBe(490);
    tollEngine.applyAction(state, 'p2', { type: 'DEBT_DECLARE_BANKRUPT' });
    expect(state.players[1].bankrupt).toBe(true);
    expect(state.phase).toBe('WAIT_ROLL');
  });

  it('福祸相依契约：双方互相踩中对方动物格时只需支付一半过路费（含护身符弹窗减半提示）', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const state = new GameEngine().createInitialGameState('FATE_SELF_HALF', makeSlots(5), {
      ...FIXED_START_CFG,
      redStarTeamDuel: true,
    });
    // 建立 p1(initiator) 与 p2(partner) 的契约
    state.players[0].fateBond = {
      partnerId: 'p2',
      partnerName: state.players[1].name,
      role: 'initiator',
      ownerPlayerId: 'p1',
    };
    state.players[1].fateBond = {
      partnerId: 'p1',
      partnerName: state.players[0].name,
      role: 'partner',
      ownerPlayerId: 'p1',
    };

    // p2 在 seg_forest_2 持有 老虎 (defense = 980)，p1 在 seg_forest_5 持有 狮子 (defense = 1050)
    // 注意：老虎过路费 980（偶数减半 490）；狮子过路费 1050（偶数减半 525）
    state.board['seg_forest_2'].animalId = 'm_tiger';
    state.board['seg_forest_2'].ownerId = 'p2';
    state.players[1].animals = [
      { instanceId: 'p2_t', animalId: 'm_tiger', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    state.board['seg_forest_5'].animalId = 'm_lion';
    state.board['seg_forest_5'].ownerId = 'p1';
    state.players[0].animals = [
      { instanceId: 'p1_l', animalId: 'm_lion', tileId: 'seg_forest_5', bonusAttack: 0, acquiredRound: 1 },
    ];

    // 1) p1 踩中 p2 的老虎（且携带有免路费护身符），TOLL_CHOICE 直接显示减半后 490 且带 fateBondHalf=true
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'seg_forest_1';
    state.players[0].freeTollCharges = 1;
    const p1Before = state.players[0].cash;
    const p2Before = state.players[1].cash;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('TOLL_CHOICE');
    expect(state.pendingAction?.type).toBe('TOLL_CHOICE');
    if (state.pendingAction?.type === 'TOLL_CHOICE') {
      expect(state.pendingAction.toll).toBe(490);
      expect(state.pendingAction.fateBondHalf).toBe(true);
    }

    // 选择保留护身符自付，仅向 p2 支付 490
    engine.applyAction(state, 'p1', { type: 'TOLL_DECISION', useFreeToll: false });
    expect(state.players[0].cash).toBe(p1Before - 490);
    expect(state.players[1].cash).toBe(p2Before + 490);

    // 2) p2 踩中 p1 的狮子，直接向 p1 支付一半 525
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    state.players[1].position = 'seg_forest_4';
    const p1Before2 = state.players[0].cash;
    const p2Before2 = state.players[1].cash;
    engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    expect(state.players[1].cash).toBe(p2Before2 - 525);
    expect(state.players[0].cash).toBe(p1Before2 + 525);
  });

  // ==================== 固定组队 2v2 玩法测试 ====================

  function makeFixedTeamSlots(count: 4 | 6 | 8): LobbyPlayerSlot[] {
    const teamIds: TeamId[] = ['red', 'blue', 'yellow', 'green'];
    const numTeams = count / 2;
    return makeSlots(count).map((s, idx) => ({
      ...s,
      teamId: teamIds[Math.floor(idx / 2) % numTeams],
    }));
  }

  it('固定组队 2v2：踩到队友领地免交过路费，且不共享生态套装羁绊', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const state = engine.createInitialGameState('TEAM_TOLL_SYNERGY', makeFixedTeamSlots(4), {
      ...FIXED_START_CFG,
      teamMode: 'fixed_2v2',
      teamWinAnimalCount: 16,
      ecosystemSynergy: true,
    });

    // 红队：p1 持有 2 只森林动物（松鼠+猴子），p2 持有 1 只森林动物（猫头鹰）-> 队内共 3 只但个人各 <=2 只
    state.board['seg_forest_2'].animalId = 'm_squirrel'; // forest, defense = 200
    state.board['seg_forest_2'].ownerId = 'p1';
    state.board['seg_forest_4'].animalId = 'm_monkey'; // forest
    state.board['seg_forest_4'].ownerId = 'p1';
    state.players[0].animals = [
      { instanceId: 'a1', animalId: 'm_squirrel', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'a2', animalId: 'm_monkey', tileId: 'seg_forest_4', bonusAttack: 0, acquiredRound: 1 },
    ];
    state.board['seg_forest_5'].animalId = 'b_owl'; // forest
    state.board['seg_forest_5'].ownerId = 'p2';
    state.players[1].animals = [
      { instanceId: 'a3', animalId: 'b_owl', tileId: 'seg_forest_5', bonusAttack: 0, acquiredRound: 1 },
    ];

    // 1) 同队队友 p2 踩到 p1 的松鼠格：完全免交过路费
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    state.players[1].position = 'seg_forest_1';
    const p1Cash0 = state.players[0].cash;
    const p2Cash0 = state.players[1].cash;
    engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    expect(state.players[0].cash).toBe(p1Cash0);
    expect(state.players[1].cash).toBe(p2Cash0);

    // 2) 蓝队 p3 踩到 p1 的松鼠格（原防御=getAnimalDef('m_squirrel').defense）：不共享 p2 的生态动物，不能激活 +20% 羁绊
    const expectedBaseToll = calcEffectiveAnimalToll(
      getAnimalDef('m_squirrel').defense,
      2,
      state.config
    ).totalToll;
    state.currentPlayerIndex = 2;
    state.phase = 'WAIT_ROLL';
    state.players[2].position = 'seg_forest_1';
    const p1Cash1 = state.players[0].cash;
    const p3Cash1 = state.players[2].cash;
    engine.applyAction(state, 'p3', { type: 'ROLL_DICE' });
    expect(state.players[2].cash).toBe(p3Cash1 - expectedBaseToll);
    expect(state.players[0].cash).toBe(p1Cash1 + expectedBaseToll);
  });

  it('固定组队 2v2：共享字牌收集进度并在凑齐时平分奖金，同队之间不弹合作拼字邀请', () => {
    const wordSet = WORD_SETS[0]; // 4字套，例如【动物世界】
    const wordCardIdx = CHANCE_CARDS.findIndex(
      (c) => c.effect.kind === 'collect_word' && c.effect.setId === wordSet.id
    );
    expect(wordCardIdx).toBeGreaterThanOrEqual(0);
    const hitWordRng = (wordCardIdx + 0.5) / CHANCE_CARDS.length;

    const engine = new GameEngine(fixedRng([0.01, hitWordRng]));
    const state = new GameEngine().createInitialGameState('TEAM_WORD_SHARE', makeFixedTeamSlots(4), {
      ...FIXED_START_CFG,
      teamMode: 'fixed_2v2',
    });

    // 红队 p1 与 p2 共享进度的同时，getAvailableWordCoopOptions 不再对队友发起拼字邀请
    state.players[0].wordProgress[wordSet.id] = wordSet.chars.slice(0, 2);
    state.players[1].wordProgress[wordSet.id] = wordSet.chars.slice(2, -1);
    const coopOpts = getAvailableWordCoopOptions(state.players[0], state.players);
    expect(coopOpts.some((o) => o.partnerId === 'p2')).toBe(false);

    // 奇遇抽中最后 1 个缺字（由于 pickMissingWordChar 排除两人并集已有，必抽最后一个字符）
    const p1CashBefore = state.players[0].cash;
    const p2CashBefore = state.players[1].cash;
    state.players[0].position = 'seg_forest_2'; // 下 1 步 seg_forest_3 (chance)
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    engine.applyAction(state, 'p1', { type: 'CHANCE_DRAW' });
    engine.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });

    // 奖金平分给 p1 和 p2，双方进度耗尽归零且完成计数均 +1
    const expectedMy = Math.ceil(wordSet.reward / 2);
    const expectedAlly = Math.floor(wordSet.reward / 2);
    expect(state.players[0].cash).toBe(p1CashBefore + expectedMy);
    expect(state.players[1].cash).toBe(p2CashBefore + expectedAlly);
    expect(state.players[0].wordProgress[wordSet.id]).toEqual([]);
    expect(state.players[1].wordProgress[wordSet.id]).toEqual([]);
    expect(state.players[0].completedWordSets).toBe(1);
    expect(state.players[1].completedWordSets).toBe(1);
  });

  it('固定组队 2v2：踩红星直接整队对战（2队直战不选人；3队只选敌队；1人残阵携拼点兜底）', () => {
    const prevRedNodeId = MAP_NODE_MAP['n_red_star_east'].prev[0];

    // 1) 4 人 2 队局：直接进入 2v2 战果，不弹 1v1 也不弹选敌队弹窗
    const engine4 = new GameEngine(fixedRng([0.01]));
    const state4 = new GameEngine().createInitialGameState('TEAM_RED_4', makeFixedTeamSlots(4), {
      ...FIXED_START_CFG,
      teamMode: 'fixed_2v2',
    });
    const mounts4: Array<[number, string, string]> = [
      [0, 'm_lion', 'seg_forest_1'],     // 红主将 1250
      [1, 'm_wolf', 'seg_forest_2'],     // 红副将 660
      [2, 'm_tiger', 'seg_forest_4'],    // 蓝主将 1180
      [3, 'm_cat', 'seg_forest_5'],      // 蓝副将 320
    ];
    for (const [idx, aid, tid] of mounts4) {
      state4.board[tid].animalId = aid;
      state4.board[tid].ownerId = state4.players[idx].id;
      state4.players[idx].animals = [
        { instanceId: `m4_${idx}`, animalId: aid, tileId: tid, bonusAttack: 0, acquiredRound: 1 },
      ];
      state4.players[idx].ridingAnimalId = `m4_${idx}`;
    }
    state4.players[0].position = prevRedNodeId; // 下 1 步红星 n_red_star_east
    const p2Before = state4.players[1].cash;
    const p4Before = state4.players[3].cash;
    engine4.applyAction(state4, 'p1', { type: 'ROLL_DICE' });
    // 不弹 STAR_RED_SELECT，直接开打且红队获胜：p1 夺走蓝主将的老虎，蓝副将 p4 赔 200 给 p2，p2 坐骑+100攻
    expect(state4.phase).toBe('WAIT_ROLL');
    expect(state4.players[0].animals.some((a) => a.animalId === 'm_tiger')).toBe(true);
    expect(state4.players[2].animals).toHaveLength(0);
    expect(state4.players[3].cash).toBe(p4Before - 200);
    expect(state4.players[1].cash).toBe(p2Before + 200);
    expect(state4.players[1].animals[0].bonusAttack).toBe(100);

    // 2) 6 人 3 队局 + 黄队仅有 1 人持骑行动物 + 拼点开启：选黄队时自动降级按 1v1 主将拼点单挑！
    const engine6 = new GameEngine(fixedRng([0.01, 0.99, 0.01]));
    const state6 = new GameEngine().createInitialGameState('TEAM_RED_6', makeFixedTeamSlots(6), {
      ...FIXED_START_CFG,
      teamMode: 'fixed_2v2',
      redStarDuelDice: true,
    });
    const mounts6: Array<[number, string, string]> = [
      [0, 'm_lion', 'seg_forest_1'],     // 红主将
      [1, 'm_wolf', 'seg_forest_2'],     // 红副将
      [2, 'm_tiger', 'seg_forest_4'],    // 蓝主将
      [3, 'm_cat', 'seg_forest_5'],      // 蓝副将
      [4, 'm_mouse', 'seg_forest_7'],    // 黄队仅 p5 出战（p6 没买动物=仅1人有坐骑）
    ];
    for (const [idx, aid, tid] of mounts6) {
      state6.board[tid].animalId = aid;
      state6.board[tid].ownerId = state6.players[idx].id;
      state6.players[idx].animals = [
        { instanceId: `m6_${idx}`, animalId: aid, tileId: tid, bonusAttack: 0, acquiredRound: 1 },
      ];
      state6.players[idx].ridingAnimalId = `m6_${idx}`;
    }
    state6.players[0].position = prevRedNodeId; // 下 1 步红星 n_red_star_east
    engine6.applyAction(state6, 'p1', { type: 'ROLL_DICE' });
    expect(state6.phase).toBe('STAR_RED_SELECT');
    expect(state6.pendingAction?.type).toBe('STAR_RED_SELECT');
    if (state6.pendingAction?.type === 'STAR_RED_SELECT') {
      expect(state6.pendingAction.isFixedTeamMode).toBe(true);
      expect(state6.pendingAction.teamCandidates?.map((t) => t.teamId)).toEqual(['blue', 'yellow']);
    }

    // 双方均满 2 骑的红队 vs 蓝队：禁止选单挑（duelFormat: '1v1' 抛错拦截）；仅 1 骑的黄队禁止选双打
    expect(() =>
      engine6.applyAction(state6, 'p1', {
        type: 'STAR_RED_CHOOSE',
        targetPlayerId: 'p3',
        targetTeamId: 'blue',
        duelFormat: '1v1',
      })
    ).toThrow(/不可选择单挑/);
    expect(() =>
      engine6.applyAction(state6, 'p1', {
        type: 'STAR_RED_CHOOSE',
        targetPlayerId: 'p5',
        targetTeamId: 'yellow',
        duelFormat: '2v2',
      })
    ).toThrow(/不足以开启 2v2 双打/);

    // 选中只有 1 名可战骑手的黄队：直接进入 STAR_RED_DUEL_ROLL（1v1 主将单挑拼点），携带双方队伍 ID，副将 p2 不参与也不加攻
    engine6.applyAction(state6, 'p1', {
      type: 'STAR_RED_CHOOSE',
      targetPlayerId: 'p5',
      targetTeamId: 'yellow',
      duelFormat: '1v1',
    });
    expect(state6.phase).toBe('STAR_RED_DUEL_ROLL');
    if (state6.pendingAction?.type === 'STAR_RED_DUEL_ROLL') {
      expect(state6.pendingAction.attackerTeamId).toBe('red');
      expect(state6.pendingAction.defenderTeamId).toBe('yellow');
    }
    engine6.applyAction(state6, 'p1', { type: 'STAR_RED_DUEL_ROLL' }); // attacker p1
    engine6.applyAction(state6, 'p5', { type: 'STAR_RED_DUEL_ROLL' }); // defender p5（1v1 直接结算）
    expect(state6.phase).toBe('WAIT_ROLL');
    expect(state6.players[0].animals.some((a) => a.animalId === 'm_mouse')).toBe(true);
    expect(state6.players[1].animals[0].bonusAttack).toBe(0);
    expect(state6.lastStep?.battleSummary?.teamBattle).toBeUndefined();
    expect(state6.lastStep?.battleSummary?.attackerTeamId).toBe('red');
    expect(state6.lastStep?.battleSummary?.defenderTeamId).toBe('yellow');

    // 2.5) 固定组队使用策略卡 duel_challenge：对满足双打的蓝队禁止选单挑，只能 2v2 双打并携带队伍 ID
    const cardState6 = new GameEngine().createInitialGameState('TEAM_CARD_6', makeFixedTeamSlots(6), {
      ...FIXED_START_CFG,
      teamMode: 'fixed_2v2',
      redStarDuelDice: true,
      strategyCards: true,
    });
    for (const [idx, aid, tid] of mounts6) {
      cardState6.board[tid].animalId = aid;
      cardState6.board[tid].ownerId = cardState6.players[idx].id;
      cardState6.players[idx].animals = [
        { instanceId: `mc6_${idx}`, animalId: aid, tileId: tid, bonusAttack: 0, acquiredRound: 1 },
      ];
      cardState6.players[idx].ridingAnimalId = `mc6_${idx}`;
    }
    cardState6.players[0].strategyCards = ['duel_challenge'];
    expect(() =>
      engine6.applyAction(cardState6, 'p1', {
        type: 'USE_STRATEGY_CARD',
        cardKind: 'duel_challenge',
        targetPlayerId: 'p3',
        duelFormat: '1v1',
      })
    ).toThrow(/不可选择单挑/);
    engine6.applyAction(cardState6, 'p1', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'duel_challenge',
      targetPlayerId: 'p3',
      duelFormat: '2v2',
    });
    expect(cardState6.phase).toBe('STAR_RED_TEAM_DUEL_ROLL');
    if (cardState6.pendingAction?.type === 'STAR_RED_TEAM_DUEL_ROLL') {
      expect(cardState6.pendingAction.attackerTeamId).toBe('red');
      expect(cardState6.pendingAction.defenderTeamId).toBe('blue');
      expect(cardState6.pendingAction.attacker.teamId).toBe('red');
      expect(cardState6.pendingAction.defender.teamId).toBe('blue');
    }

    // 3) 4 人 2 队局：若己方队友（p2）未买坐骑，尽管蓝队满2人，p1踩红星仍直接按 1v1 主将单挑结算（不扣蓝副将200金）
    const engineSolo = new GameEngine(fixedRng([0.01]));
    const stateSolo = new GameEngine().createInitialGameState('TEAM_RED_SOLO_1V1', makeFixedTeamSlots(4), {
      ...FIXED_START_CFG,
      teamMode: 'fixed_2v2',
    });
    const mountsSolo: Array<[number, string, string]> = [
      [0, 'm_lion', 'seg_forest_1'],     // 红主将 1250
      [2, 'm_tiger', 'seg_forest_4'],    // 蓝主将 1180
      [3, 'm_cat', 'seg_forest_5'],      // 蓝副将 320（红方p2无坐骑）
    ];
    for (const [idx, aid, tid] of mountsSolo) {
      stateSolo.board[tid].animalId = aid;
      stateSolo.board[tid].ownerId = stateSolo.players[idx].id;
      stateSolo.players[idx].animals = [
        { instanceId: `ms_${idx}`, animalId: aid, tileId: tid, bonusAttack: 0, acquiredRound: 1 },
      ];
      stateSolo.players[idx].ridingAnimalId = `ms_${idx}`;
    }
    const soloP4Cash = stateSolo.players[3].cash;
    stateSolo.players[0].position = prevRedNodeId;
    engineSolo.applyAction(stateSolo, 'p1', { type: 'ROLL_DICE' });
    expect(stateSolo.phase).toBe('WAIT_ROLL');
    expect(stateSolo.players[0].animals.some((a) => a.animalId === 'm_tiger')).toBe(true);
    expect(stateSolo.players[3].cash).toBe(soloP4Cash); // 蓝副将未扣钱
    expect(stateSolo.lastStep?.battleSummary?.teamBattle).toBeUndefined();
  });

  it('固定组队 2v2：支持替队友出无懈可击、0元免费保释队友出狱、禁止帮队友垫付欠款且单人破产队友继续战斗', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const state = engine.createInitialGameState('TEAM_RESCUE_DEBT', makeFixedTeamSlots(4), {
      ...FIXED_START_CFG,
      teamMode: 'fixed_2v2',
      strategyCards: true,
    });

    // 1) 替队友出【无懈可击】：蓝队 p3 对红队 p1（无无懈、有1只动物）发动【断魂暗箭】，由持有无懈的红队队友 p2 响应
    state.board['seg_forest_1'].animalId = 'm_squirrel';
    state.board['seg_forest_1'].ownerId = 'p1';
    state.players[0].animals = [
      { instanceId: 'p1_sq', animalId: 'm_squirrel', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
    ];
    state.players[1].strategyCards = ['nullify'];
    state.players[2].strategyCards = ['cull_animal'];
    state.currentPlayerIndex = 2;
    state.phase = 'WAIT_ROLL';

    // 首先验证策略卡禁止误伤队友：p3 不能对同队 p4 发动断魂暗箭
    expect(() =>
      engine.applyAction(state, 'p3', {
        type: 'USE_STRATEGY_CARD',
        cardKind: 'cull_animal',
        targetPlayerId: 'p4',
      })
    ).toThrow(/不能对同队队友/);

    engine.applyAction(state, 'p3', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'cull_animal',
      targetPlayerId: 'p1',
    });
    expect(state.phase).toBe('COUNTER_OFFER');
    expect(getPendingActorId(state)).toBe('p2');
    expect(state.pendingAction?.type === 'COUNTER_OFFER' && state.pendingAction.isAllyRescue).toBe(true);

    // p2 替队友打出无懈可击，成功保住 p1 的动物并消耗 p2 手牌
    engine.applyAction(state, 'p2', { type: 'COUNTER_RESPONSE', nullify: true });
    expect(state.phase).toBe('WAIT_ROLL');
    expect(state.players[0].animals).toHaveLength(1);
    expect(state.players[1].strategyCards).toEqual([]);

    // 2) 0 元免费保释队友出狱：p1 坐牢且现金只有 0 元，p2 有 1 张出狱券
    state.players[0].cash = 0;
    state.players[0].jailTurnsLeft = 2;
    state.players[1].jailFreeCards = 1;
    state.players[1].cash = 1000;
    state.currentPlayerIndex = 3; // 从 p4 结束回合切到 p1（index 0）进 JAIL_TURN
    engine.applyAction(state, 'p4', { type: 'ROLL_DICE' });
    if ((state.phase as string) === 'BUY_PROMPT') {
      engine.applyAction(state, 'p4', { type: 'BUY_DECISION', buy: false });
    }
    expect(state.phase).toBe('JAIL_TURN');
    expect(getPendingActorId(state)).toBe('p1');
    if (state.pendingAction?.type === 'JAIL_TURN') {
      const mateSeller = state.pendingAction.sellers.find((s) => s.playerId === 'p2');
      expect(mateSeller?.isTeammate).toBe(true);
      expect(mateSeller?.price).toBe(0);
      expect(state.pendingAction.canAffordBuy).toBe(true);
    }

    engine.applyAction(state, 'p1', {
      type: 'JAIL_DECISION',
      choice: 'buy_from_player',
      sellerId: 'p2',
    });
    expect(state.phase).toBe('JAIL_PASS_OFFER');
    expect(getPendingActorId(state)).toBe('p2');
    expect(state.pendingAction?.type === 'JAIL_PASS_OFFER' && state.pendingAction.cardPrice).toBe(0);

    engine.applyAction(state, 'p2', { type: 'JAIL_PASS_RESPONSE', accept: true });
    expect(state.phase).toBe('WAIT_ROLL');
    expect(state.players[0].jailTurnsLeft).toBe(0);
    expect(state.players[0].cash).toBe(0);
    expect(state.players[1].jailFreeCards).toBe(0);
    expect(state.players[1].cash).toBe(1000);

    // 3) 不能帮队友垫付欠款：p1 现金 0 无动物（清空刚才动物）踩到蓝队 p3 高额过路费，必须个人破产；p2 现金不受影响且比赛不结束
    state.players[0].animals = [];
    state.board['seg_forest_1'].ownerId = null;
    state.board['seg_forest_2'].animalId = 'm_elephant';
    state.board['seg_forest_2'].ownerId = 'p3';
    state.players[2].animals = [
      { instanceId: 'p3_el', animalId: 'm_elephant', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    state.players[0].position = 'seg_forest_1';
    state.players[1].cash = 5000;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('DEBT_SETTLE');
    engine.applyAction(state, 'p1', { type: 'DEBT_DECLARE_BANKRUPT' });
    expect(state.players[0].bankrupt).toBe(true);
    expect(state.players[1].cash).toBe(5000);
    expect(state.phase).not.toBe('GAME_OVER'); // 红队 p2 仍在战斗，不会提前判定蓝队胜
  });

  it('固定组队 2v2：全队动物合计数达标即整队夺冠共享积分，4人/6人全AI固定组队完整对局稳定至终局', () => {
    // 1) 团队动物冲线 & 共享排名验证
    const engineWin = new GameEngine(fixedRng([0.01]));
    const st = engineWin.createInitialGameState('TEAM_WIN', makeFixedTeamSlots(4), {
      ...FIXED_START_CFG,
      teamMode: 'fixed_2v2',
      teamWinAnimalCount: 5,
    });
    // p1 先放 4 只动物，再让 p2 买下第 5 只（总和 4+1=5 立即触发红队获胜）
    const dummyTiles = ['seg_forest_4', 'seg_forest_5', 'seg_forest_7', 'seg_forest_8'];
    dummyTiles.forEach((tid, i) => {
      st.board[tid].animalId = 'm_squirrel';
      st.board[tid].ownerId = 'p1';
      st.players[0].animals.push({
        instanceId: `w_${i}`,
        animalId: 'm_squirrel',
        tileId: tid,
        bonusAttack: 0,
        acquiredRound: 1,
      });
    });
    st.players[1].position = 'seg_forest_1';
    st.currentPlayerIndex = 1;
    engineWin.applyAction(st, 'p2', { type: 'ROLL_DICE' });
    expect(st.phase).toBe('BUY_PROMPT');
    engineWin.applyAction(st, 'p2', { type: 'BUY_DECISION', buy: true });
    expect(st.phase).toBe('GAME_OVER');
    expect(st.winnerTeamId).toBe('red');
    expect(st.rankings?.filter((r) => r.teamId === 'red').every((r) => r.rank === 1 && r.isWinner && r.scoreEarned === 3)).toBe(true);
    expect(st.rankings?.filter((r) => r.teamId === 'blue').every((r) => r.rank === 2 && !r.isWinner && r.scoreEarned === 0)).toBe(true);

    // 1.5) 6人 2v2v2 校验：除冠军队外，其余队伍优先按全队总资产（现金+动物原价）降序排名，而非只比动物数量
    const engineRank = new GameEngine(fixedRng([0.01]));
    const stRank = engineRank.createInitialGameState('TEAM_RANK_ASSETS', makeFixedTeamSlots(6), {
      ...FIXED_START_CFG,
      teamMode: 'fixed_2v2',
      teamWinAnimalCount: 5,
    });
    // 红队(p1,p2) 凑齐 5 只动物夺冠
    ['seg_forest_4', 'seg_forest_5', 'seg_forest_7', 'seg_forest_8'].forEach((tid, i) => {
      stRank.board[tid].animalId = 'm_squirrel';
      stRank.board[tid].ownerId = 'p1';
      stRank.players[0].animals.push({
        instanceId: `rk_r_${i}`,
        animalId: 'm_squirrel',
        tileId: tid,
        bonusAttack: 0,
        acquiredRound: 1,
      });
    });
    // 蓝队(p3,p4) 有 4 只廉价动物但现金少（总资产更低）
    ['seg_forest_9', 'seg_forest_10', 'seg_forest_11', 'seg_forest_12'].forEach((tid, i) => {
      stRank.board[tid].animalId = 'm_squirrel';
      stRank.board[tid].ownerId = 'p3';
      stRank.players[2].animals.push({
        instanceId: `rk_b_${i}`,
        animalId: 'm_squirrel',
        tileId: tid,
        bonusAttack: 0,
        acquiredRound: 1,
      });
    });
    stRank.players[2].cash = 500;
    stRank.players[3].cash = 500;
    // 黄队(p5,p6) 只有 1 只动物但高资产 + 大量现金（总资产远高于蓝队）
    stRank.board['branch_a1_1'].animalId = 'm_elephant';
    stRank.board['branch_a1_1'].ownerId = 'p5';
    stRank.players[4].animals.push({
      instanceId: 'rk_y_0',
      animalId: 'm_elephant',
      tileId: 'branch_a1_1',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    stRank.players[4].cash = 5000;
    stRank.players[5].cash = 5000;

    stRank.players[1].position = 'seg_forest_1';
    stRank.currentPlayerIndex = 1;
    engineRank.applyAction(stRank, 'p2', { type: 'ROLL_DICE' });
    engineRank.applyAction(stRank, 'p2', { type: 'BUY_DECISION', buy: true });
    expect(stRank.phase).toBe('GAME_OVER');
    expect(stRank.rankings?.find((r) => r.teamId === 'red')?.rank).toBe(1);
    expect(stRank.rankings?.find((r) => r.teamId === 'red')?.scoreEarned).toBe(6);
    expect(stRank.rankings?.find((r) => r.teamId === 'yellow')?.rank).toBe(2);
    expect(stRank.rankings?.find((r) => r.teamId === 'yellow')?.scoreEarned).toBe(3);
    expect(stRank.rankings?.find((r) => r.teamId === 'blue')?.rank).toBe(3);
    expect(stRank.rankings?.find((r) => r.teamId === 'blue')?.scoreEarned).toBe(0);

    // 2) 全 AI 模拟：分别跑 4 人 2v2 与 6 人 2v2v2（含拼点+策略卡+天气），验证永不卡死并正常完赛
    for (const total of [4, 6] as const) {
      const simEngine = new GameEngine();
      const ai = new AIController();
      const simState = simEngine.createInitialGameState(`SIM_${total}`, makeFixedTeamSlots(total), {
        ...DEFAULT_GAME_CONFIG,
        teamMode: 'fixed_2v2',
        teamWinAnimalCount: total === 4 ? 12 : 10,
        strategyCards: true,
        redStarDuelDice: true,
        ecoWeather: true,
        ecosystemSynergy: true,
        startWithFreeAnimal: true,
      });
      let steps = 0;
      while (simState.phase !== 'GAME_OVER' && steps < 2500) {
        const actorId = getPendingActorId(simState);
        expect(actorId).toBeTruthy();
        const act = ai.decideAction(simState);
        expect(act).not.toBeNull();
        simEngine.applyAction(simState, actorId!, act!);
        steps += 1;
      }
      expect(simState.phase).toBe('GAME_OVER');
      expect(simState.winnerTeamId).toBeTruthy();
      expect(simState.rankings).toHaveLength(total);
    }
  });

  it('固定组队 2v2：棋盘黑星增至 8 格（不减少动物格）且奇遇卡黑星抽率显著提升', () => {
    const eng = new GameEngine();
    const ffaState = eng.createInitialGameState('BLACK_FFA', makeSlots(4), {
      ...FIXED_START_CFG,
      teamMode: 'ffa',
      dynamicMap: true,
    });
    const teamState = eng.createInitialGameState('BLACK_TEAM', makeFixedTeamSlots(4), {
      ...FIXED_START_CFG,
      teamMode: 'fixed_2v2',
      dynamicMap: true,
    });

    const ffaBlackCount = (ffaState.mapNodes ?? MAP_NODES).filter(
      (n) => n.type === 'star' && n.starColor === 'black'
    ).length;
    const teamBlackCount = (teamState.mapNodes ?? MAP_NODES).filter(
      (n) => n.type === 'star' && n.starColor === 'black'
    ).length;
    const ffaAnimalCount = (ffaState.mapNodes ?? MAP_NODES).filter((n) => n.type === 'animal').length;
    const teamAnimalCount = (teamState.mapNodes ?? MAP_NODES).filter((n) => n.type === 'animal').length;

    expect(ffaBlackCount).toBe(5);
    expect(teamBlackCount).toBe(8);
    expect(teamAnimalCount).toBe(ffaAnimalCount);

    // 抽卡分布校验：经典模式下固定组队黑星权重 1.5 倍，抽率温和高于普通模式且不至于刷屏
    const sampleSize = 1500;
    let ffaHits = 0;
    let teamHits = 0;
    for (let i = 0; i < sampleSize; i++) {
      const r = (i + 0.5) / sampleSize;
      const cFfa = pickChanceCardByMode('classic', () => r, false, null, false, false);
      const cTeam = pickChanceCardByMode('classic', () => r, false, null, false, true);
      if (cFfa.effect.kind === 'trigger_star' && cFfa.effect.starColor === 'black') ffaHits += 1;
      if (cTeam.effect.kind === 'trigger_star' && cTeam.effect.starColor === 'black') teamHits += 1;
    }
    expect(teamHits).toBeGreaterThan(ffaHits * 1.3);
    expect(teamHits).toBeLessThan(ffaHits * 1.8);
  });

  it('刚好停在分叉路口时，第一次投骰先选前进方向（不走步数），第二次投骰再沿选定方向前进', () => {
    const setupEngine = new GameEngine();
    let state = setupEngine.createInitialGameState('FORK_PRE', makeSlots(2), {
      ...FIXED_START_CFG,
      dynamicMap: false,
    });

    // p1 从 seg_forest_14 投 1 点停在 n_fork_a，轮转到 p2 后再轮回 p1
    state.players[0].position = 'seg_forest_14';
    state.players[1].position = 'seg_forest_1';
    const engine = new GameEngine(fixedRng([0.01, 0.01, 0.75, 0.4]));
    state = engine.applyAction(state, 'p1', { type: 'ROLL_DICE' }); // p1 走 1 步停在 n_fork_a，结束回合
    expect(state.players[0].position).toBe('n_fork_a');
    expect(state.currentPlayerIndex).toBe(1);

    // p2 走 1 步购买或跳过，结束回合轮回 p1
    state = engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    if (state.phase === 'BUY_PROMPT') {
      state = engine.applyAction(state, 'p2', { type: 'BUY_DECISION', buy: false });
    }
    expect(state.currentPlayerIndex).toBe(0);

    // p1 此时刚好站在 n_fork_a：应直接进入 FORK_CHOICE（第一次投骰选方向，remainingSteps=0）
    expect(state.phase).toBe('FORK_CHOICE');
    expect(state.pendingAction?.type).toBe('FORK_CHOICE');
    if (state.pendingAction?.type === 'FORK_CHOICE') {
      expect(state.pendingAction.remainingSteps).toBe(0);
      expect(state.pendingAction.isPreMoveDirection).toBe(true);
    }

    // 第一次投骰（0.75 -> 5点）：选定方向【热带雨林秘径】(branch_a2_1)，仍在原地并进入 WAIT_ROLL
    state = engine.applyAction(state, 'p1', { type: 'ROLL_FORK_DICE' });
    expect(state.phase).toBe('WAIT_ROLL');
    expect(state.players[0].position).toBe('n_fork_a');
    expect(state.players[0].pendingForkBranch?.targetNodeId).toBe('branch_a2_1');
    expect(state.lastStep?.forkDiceValue).toBe(5);

    // 第二次投骰（0.4 -> 3点）：真正沿 branch_a2 走 3 步到达 branch_a2_3
    state = engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.players[0].position).toBe('branch_a2_3');
    expect(state.players[0].pendingForkBranch).toBeUndefined();

    // 验证 WAIT_ROLL 兜底：若站在 n_fork_c 且在 WAIT_ROLL 携带双骰卡直接 ROLL_DICE，第一次不消耗卡也不移动，仅选方向
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    state.players[0].position = 'n_fork_c';
    state.players[0].pendingForkBranch = undefined;
    state.players[0].pendingRollModifier = { kind: 'odd_dice' };
    const engineDirect = new GameEngine(fixedRng([0.1, 0.01])); // 1点(进branch_c1_1) + 步数1点
    state = engineDirect.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('WAIT_ROLL');
    expect(state.players[0].position).toBe('n_fork_c');
    expect(state.players[0].pendingForkBranch?.targetNodeId).toBe('branch_c1_1');
    expect(state.players[0].pendingRollModifier?.kind).toBe('odd_dice');
    state = engineDirect.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.players[0].position).toBe('branch_c1_1');
    expect(state.players[0].pendingRollModifier).toBeUndefined();
  });

  it('蓝星与黄星遇分岔路需投骰决定路线，且命中己方动物格不跳过并清晰提示', () => {
    const setupEngine = new GameEngine();
    let state = setupEngine.createInitialGameState('STAR_FORK', makeSlots(2), {
      ...FIXED_START_CFG,
      dynamicMap: false,
    });

    // 1) 黄星：p1 站在 branch_c1_5(黄星) 前1格，p2 站在 n_hub_bc，p2 向后就是分岔汇流口(branch_b1_15 vs branch_b2_15)
    // 设置 branch_b1_15 为 p1 自己的动物，确保若骰子选到 branch_b1_15 不会跳过自己去买下一格
    state.board['branch_b1_15'].ownerId = 'p1';
    state.players[0].animals.push({
      instanceId: 'p1_own_b15',
      animalId: state.board['branch_b1_15'].animalId!,
      tileId: 'branch_b1_15',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    state.players[0].position = 'branch_c1_4';
    state.players[1].position = 'n_hub_bc';

    // 步数投 1 踩 branch_c1_5(黄星)，随后在 n_hub_bc 投 1 点进入 branch_b1_15（对应 [1,2,3]）
    const engineYellow = new GameEngine(fixedRng([0.01, 0.01]));
    state = engineYellow.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('STAR_SCAN_FORK');
    if (state.pendingAction?.type === 'STAR_SCAN_FORK') {
      expect(state.pendingAction.starColor).toBe('yellow');
      expect(state.pendingAction.stage).toBe('find_animal');
      expect(state.pendingAction.forkNodeId).toBe('n_hub_bc');
      expect(state.pendingAction.branches.length).toBe(2);
    }

    state = engineYellow.applyAction(state, 'p1', { type: 'ROLL_STAR_SCAN_FORK' });
    expect(state.phase).toBe('STAR_YELLOW_CONFIRM');
    expect(state.pendingAction?.type === 'STAR_YELLOW_CONFIRM' && state.pendingAction.targetTileId).toBe('branch_b1_15');
    expect(state.pendingAction?.type === 'STAR_YELLOW_CONFIRM' && state.pendingAction.isOwnAnimal).toBe(true);
    expect(state.lastStep?.starScan?.forkChoices).toHaveLength(1);

    state = engineYellow.applyAction(state, 'p1', { type: 'STAR_YELLOW_CONFIRM', accept: false });
    expect(state.publicBroadcast?.title).toContain('已是己方领地');
    expect(state.publicBroadcast?.detail).toContain('未跳过继续购买');

    // 2) 蓝星：p1 站在 n_trap_arrow，前方 p2 站在 n_fork_b，触发蓝星卡后从 n_fork_b 向前找动物立刻在 n_fork_b 遇到分岔
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].position = 'n_trap_arrow';
    state.players[1].position = 'n_fork_b';
    const blueCard = CHANCE_CARDS.find((c) => c.id === 'c_star_blue_1')!;
    state.phase = 'CHANCE_DISPLAY';
    state.pendingAction = {
      type: 'CHANCE_DISPLAY',
      playerId: 'p1',
      card: blueCard,
      outcomeText: blueCard.description,
      cashDelta: 0,
      pendingStarColor: 'blue',
    };
    const engineBlue = new GameEngine(fixedRng([0.75])); // 投 5 点 -> branch_b2_1（投出 3-6 点）
    state = engineBlue.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(state.phase).toBe('STAR_SCAN_FORK');
    if (state.pendingAction?.type === 'STAR_SCAN_FORK') {
      expect(state.pendingAction.starColor).toBe('blue');
      expect(state.pendingAction.forkNodeId).toBe('n_fork_b');
    }
    state = engineBlue.applyAction(state, 'p1', { type: 'ROLL_STAR_SCAN_FORK' });
    expect(state.phase).toBe('STAR_BLUE_CONFIRM');
    if (state.pendingAction?.type === 'STAR_BLUE_CONFIRM') {
      expect(state.pendingAction.targetTileId).toBe('branch_b2_1');
    }
  });

  it('卡牌里的红星与黑星在 AI 操作且不满足条件或不换坐骑时，必须给出清晰的提示播报', () => {
    const engine = new GameEngine(fixedRng([0.01]));
    const slots = makeSlots(2).map((s, idx) => ({ ...s, isAI: idx === 0 }));
    const state = engine.createInitialGameState('AI_CARD_NOTICE', slots, FIXED_START_CFG);
    const ai = new AIController();

    const redCard = CHANCE_CARDS.find((c) => c.id === 'c_star_red_1')!;
    const blackCard = CHANCE_CARDS.find((c) => c.id === 'c_star_black_1')!;

    // 1) AI 抽中红星卡但未骑行任何动物 -> CHANCE_CONFIRM 后进入下回合，且 publicBroadcast 清晰提示不满足战斗条件
    state.currentPlayerIndex = 0;
    state.players[0].ridingAnimalId = null;
    state.phase = 'CHANCE_DISPLAY';
    state.pendingAction = {
      type: 'CHANCE_DISPLAY',
      playerId: 'p1',
      card: redCard,
      outcomeText: redCard.description,
      cashDelta: 0,
      pendingStarColor: 'red',
    };
    const act1 = ai.decideAction(state);
    expect(act1).toEqual({ type: 'CHANCE_CONFIRM' });
    engine.applyAction(state, 'p1', act1!);
    expect(state.currentPlayerIndex).toBe(1);
    expect(state.publicBroadcast?.title).toContain('未骑行无法战斗');
    expect(state.publicBroadcast?.detail).toContain('不满足战斗条件');

    // 2) AI 抽中黑星卡但名下没有任何动物 -> CHANCE_CONFIRM 后清晰提示暂无坐骑
    state.currentPlayerIndex = 0;
    state.players[0].animals = [];
    state.players[0].ridingAnimalId = null;
    state.phase = 'CHANCE_DISPLAY';
    state.pendingAction = {
      type: 'CHANCE_DISPLAY',
      playerId: 'p1',
      card: blackCard,
      outcomeText: blackCard.description,
      cashDelta: 0,
      pendingStarColor: 'black',
    };
    engine.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(state.currentPlayerIndex).toBe(1);
    expect(state.publicBroadcast?.title).toContain('暂无坐骑');

    // 3) AI 抽中黑星卡且已骑行最强坐骑，AI 决定不换 -> STAR_BLACK_CHOOSE 后清晰提示保持原坐骑
    state.currentPlayerIndex = 0;
    state.board['seg_forest_1'].animalId = 'm_lion';
    state.board['seg_forest_1'].ownerId = 'p1';
    state.board['seg_forest_2'].animalId = 'm_cat';
    state.board['seg_forest_2'].ownerId = 'p1';
    state.players[0].animals = [
      { instanceId: 'ai_lion', animalId: 'm_lion', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'ai_cat', animalId: 'm_cat', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    state.players[0].ridingAnimalId = 'ai_lion';
    state.phase = 'CHANCE_DISPLAY';
    state.pendingAction = {
      type: 'CHANCE_DISPLAY',
      playerId: 'p1',
      card: blackCard,
      outcomeText: blackCard.description,
      cashDelta: 0,
      pendingStarColor: 'black',
    };
    engine.applyAction(state, 'p1', { type: 'CHANCE_CONFIRM' });
    expect(state.phase).toBe('STAR_BLACK_SELECT');
    const blackDecision = ai.decideAction(state);
    expect(blackDecision).toEqual({ type: 'STAR_BLACK_CHOOSE', animalInstanceId: 'ai_lion' });
    engine.applyAction(state, 'p1', blackDecision!);
    expect(state.publicBroadcast?.title).toContain('保持原坐骑');
    expect(state.publicBroadcast?.detail).toContain('狮子');
    expect(state.publicBroadcast?.mountSwitchSummary).toBeUndefined();
  });

  it('P0 组队增强-共享生态套装羁绊：开启 teamSharedSynergy 时同队 2+1 凑齐3只触发过路费+20%', () => {
    const engine = new GameEngine(fixedRng([0.0]));
    const state = engine.createInitialGameState('TEAM_SHARED_SYNERGY', makeFixedTeamSlots(4), {
      ...FIXED_START_CFG,
      teamMode: 'fixed_2v2',
      ecosystemSynergy: true,
      teamSharedSynergy: true,
      dynamicMap: false,
    });

    // 红队 p1 有 2 只森林动物，红队 p2 有 1 只森林动物 -> 合计 3 只森林达标
    state.board['seg_forest_1'].animalId = 'm_cat'; // defense 100
    state.board['seg_forest_1'].ownerId = 'p1';
    state.board['seg_forest_2'].animalId = 'm_squirrel';
    state.board['seg_forest_2'].ownerId = 'p1';
    state.board['seg_forest_3'].animalId = 'm_fox';
    state.board['seg_forest_3'].ownerId = 'p2';
    state.players[0].animals = [
      { instanceId: 'a1', animalId: 'm_cat', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'a2', animalId: 'm_squirrel', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    state.players[1].animals = [
      { instanceId: 'a3', animalId: 'm_fox', tileId: 'seg_forest_3', bonusAttack: 0, acquiredRound: 1 },
    ];

    // 蓝队 p3 站在起点，骰出 1 踩到 seg_forest_1（凑齐3只+20% 过路费）
    const catDefense = getAnimalDef('m_cat').defense;
    const expectedToll = catDefense + Math.min(200, Math.round(catDefense * 0.2));
    state.currentPlayerIndex = 2;
    state.players[2].position = 'n_start';
    state.players[2].cash = 1000;
    state.players[0].cash = 1000;
    engine.applyAction(state, 'p3', { type: 'ROLL_DICE' });
    expect(state.players[2].cash).toBe(1000 - expectedToll);
    expect(state.players[0].cash).toBe(1000 + expectedToll);
  });

  it('P0 组队增强-队友紧急输血：现金不足抵债前询问队友，补足免卖兽，拒绝后转入 DEBT_SETTLE', () => {
    const engine = new GameEngine(fixedRng([0.0]));
    const state = engine.createInitialGameState('TEAM_EMERGENCY_AID_TEST', makeFixedTeamSlots(4), {
      ...FIXED_START_CFG,
      teamMode: 'fixed_2v2',
      teamEconomyMode: 'emergency_aid',
      dynamicMap: false,
    });

    // 蓝队 p3 占据 seg_forest_1（高防动物非洲象 defense 600）
    state.board['seg_forest_1'].animalId = 'm_elephant';
    state.board['seg_forest_1'].ownerId = 'p3';
    state.players[2].animals = [
      { instanceId: 'ele1', animalId: 'm_elephant', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
    ];
    // 红队 p1 只有 200 金且有 1 只动物；队友 p2 有 2000 金（最多可转 1000）
    const eleDefense = getAnimalDef('m_elephant').defense;
    const expectedShortfall = eleDefense - 200;
    state.board['seg_forest_2'].animalId = 'm_cat';
    state.board['seg_forest_2'].ownerId = 'p1';
    state.players[0].animals = [
      { instanceId: 'p1_cat', animalId: 'm_cat', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    state.players[0].cash = 200;
    state.players[1].cash = 2000;
    state.players[0].position = 'n_start';
    state.currentPlayerIndex = 0;

    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('TEAM_EMERGENCY_AID');
    expect(getPendingActorId(state)).toBe('p2');
    expect(state.pendingAction?.type === 'TEAM_EMERGENCY_AID' && state.pendingAction.suggestedAidAmount).toBe(
      expectedShortfall
    );

    // 1) 队友 p2 转出缺口金额，p1 顺利付清过路费并保住动物
    engine.applyAction(state, 'p2', { type: 'TEAM_EMERGENCY_AID_DECISION', amount: expectedShortfall });
    expect(state.players[1].cash).toBe(2000 - expectedShortfall);
    expect(state.players[0].cash).toBe(0);
    expect(state.players[0].animals).toHaveLength(1);
    expect(state.phase).toBe('WAIT_ROLL');

    // 2) 再次让 p1 踏入高价地但现金 0，p2 选择暂不支援(0) -> 立刻进入 DEBT_SETTLE
    state.currentPlayerIndex = 0;
    state.players[0].position = 'n_start';
    state.players[0].cash = 0;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('TEAM_EMERGENCY_AID');
    engine.applyAction(state, 'p2', { type: 'TEAM_EMERGENCY_AID_DECISION', amount: 0 });
    expect(state.phase).toBe('DEBT_SETTLE');
    expect(getPendingActorId(state)).toBe('p1');
  });

  it('P0 组队增强-踩队友地友军补给站：支持联合特训加攻、队内借调坐骑与免费补给', () => {
    const engine = new GameEngine(fixedRng([0.0]));
    const state = engine.createInitialGameState('TEAM_ALLY_STATION_TEST', makeFixedTeamSlots(4), {
      ...FIXED_START_CFG,
      teamMode: 'fixed_2v2',
      teamAllyStation: true,
      dynamicMap: false,
    });

    // 红队 p2 持有 2 只动物：seg_forest_1（非骑行）和 seg_forest_2（骑行）
    state.board['seg_forest_1'].animalId = 'm_wolf';
    state.board['seg_forest_1'].ownerId = 'p2';
    state.board['seg_forest_2'].animalId = 'm_lion';
    state.board['seg_forest_2'].ownerId = 'p2';
    state.players[1].animals = [
      { instanceId: 'w1', animalId: 'm_wolf', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'l1', animalId: 'm_lion', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    state.players[1].ridingAnimalId = 'l1';

    // 1) p1（无坐骑）踏入 seg_forest_1 -> 选择联合特训（-150金，w1 +100攻）
    state.currentPlayerIndex = 0;
    state.players[0].position = 'n_start';
    state.players[0].cash = 1000;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('TEAM_ALLY_STATION');
    expect(state.pendingAction?.type === 'TEAM_ALLY_STATION' && state.pendingAction.canTransferMount).toBe(true);
    engine.applyAction(state, 'p1', { type: 'TEAM_ALLY_STATION_DECISION', choice: 'train' });
    expect(state.players[0].cash).toBe(850);
    expect(state.players[1].animals[0].bonusAttack).toBe(100);

    // 2) p1 再次踏入 seg_forest_1 -> 借调坐骑，w1 转归 p1 并设为坐骑且保留 +100 攻
    state.currentPlayerIndex = 0;
    state.players[0].position = 'n_start';
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('TEAM_ALLY_STATION');
    engine.applyAction(state, 'p1', { type: 'TEAM_ALLY_STATION_DECISION', choice: 'transfer_mount' });
    expect(state.players[0].animals).toHaveLength(1);
    expect(state.players[0].ridingAnimalId).toBe(state.players[0].animals[0].instanceId);
    expect(state.players[0].animals[0].bonusAttack).toBe(100);
    expect(state.board['seg_forest_1'].ownerId).toBe('p1');

    // 3) p2 踏入 p1 的 seg_forest_1 -> 选择免费友军补给 +80 金
    state.currentPlayerIndex = 1;
    state.players[1].position = 'n_start';
    state.players[1].cash = 500;
    engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('TEAM_ALLY_STATION');
    engine.applyAction(state, 'p2', { type: 'TEAM_ALLY_STATION_DECISION', choice: 'supply' });
    expect(state.players[1].cash).toBe(580);
  });

  it('P0 组队增强-幽灵军师与付金复活：破产不跳过可加攻/筹款/减路费，每人限复活1次且全队破产判负', () => {
    const engine = new GameEngine(fixedRng([0.0]));
    const state = engine.createInitialGameState('TEAM_GHOST_REVIVE', makeFixedTeamSlots(4), {
      ...FIXED_START_CFG,
      teamMode: 'fixed_2v2',
      teamReviveOrGhost: true,
      dynamicMap: false,
    });

    // p1 设为破产状态，但队友 p2 存活
    state.players[0].bankrupt = true;
    state.players[0].bankruptOrder = 1;
    state.players[0].cash = 0;
    state.players[1].cash = 2000;

    // 让 p4 结束行动，轮到 p1 进入 TEAM_GHOST_SUPPORT
    state.currentPlayerIndex = 3;
    state.players[3].position = 'n_start';
    engine.applyAction(state, 'p4', { type: 'ROLL_DICE' });
    if ((state.phase as string) === 'BUY_PROMPT') {
      engine.applyAction(state, 'p4', { type: 'BUY_DECISION', buy: false });
    }
    expect(state.phase).toBe('TEAM_GHOST_SUPPORT');
    expect(getPendingActorId(state)).toBe('p1');

    // 幽灵 p1 选择战意鼓舞 -> p2 获 +120 决斗加攻且轮转到 p2
    engine.applyAction(state, 'p1', { type: 'TEAM_GHOST_SUPPORT_DECISION', choice: 'atk_boost' });
    expect(state.players[1].ghostAttackBoost).toBe(120);
    expect(state.currentPlayerIndex).toBe(1);
    expect(state.phase).toBe('WAIT_ROLL');

    // 验证付金复活：p2 花费 1500 复活 p1（得 800 启动资金）
    engine.applyAction(state, 'p2', { type: 'TEAM_REVIVE_ALLY' });
    expect(state.players[1].cash).toBe(500);
    expect(state.players[0].bankrupt).toBe(false);
    expect(state.players[0].cash).toBe(800);
    expect(state.players[0].revivedCount).toBe(1);

    // 验证护盾庇护减免敌方过路费 -25% 并在结算后清零
    state.players[0].bankrupt = true;
    state.players[0].cash = 0;
    state.players[1].ghostTollDiscountRate = 0.25;
    state.board['seg_forest_1'].animalId = 'm_elephant';
    state.board['seg_forest_1'].ownerId = 'p3';
    state.players[2].animals = [
      { instanceId: 'ele3', animalId: 'm_elephant', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
    ];
    const eleDef = getAnimalDef('m_elephant').defense;
    const shieldedToll = eleDef - Math.round(eleDef * 0.25);
    state.players[1].cash = 2000;
    state.players[1].position = 'n_start';
    state.currentPlayerIndex = 1;
    engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    expect(state.players[1].cash).toBe(2000 - shieldedToll);
    expect(state.players[1].ghostTollDiscountRate).toBe(0);

    // 再次破产不能再被复活（已达 1 次上限）
    state.players[1].cash = 2000;
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    expect(() => engine.applyAction(state, 'p2', { type: 'TEAM_REVIVE_ALLY' })).toThrow(/复活次数上限/);

    // p2 也宣布破产后，红队全队淘汰，直接判蓝队夺冠 GAME_OVER
    state.phase = 'DEBT_SETTLE';
    state.pendingAction = {
      type: 'DEBT_SETTLE',
      playerId: 'p2',
      amountOwed: 5000,
      creditorId: 'p3',
      reason: '测试全队破产',
    };
    engine.applyAction(state, 'p2', { type: 'DEBT_DECLARE_BANKRUPT' });
    expect(state.phase).toBe('GAME_OVER');
    expect(state.winnerTeamId).toBe('blue');
  });

  it('P0 限时回合积分赛：满预设轮数自动终局并按资产+生态+拼字+决斗综合积分排名', () => {
    const engine = new GameEngine(fixedRng([0.0]));
    const state = engine.createInitialGameState('ROUND_LIMIT_TEST', makeSlots(2), {
      ...FIXED_START_CFG,
      maxRounds: 15,
      winAnimalCount: 20,
      dynamicMap: false,
    });

    // p1 资产略低但拥有 1 套森林生态(+400) + 1 次拼字(+300) + 1 场决斗胜场(+200) = +900 奖励分
    state.round = 15;
    state.players[0].cash = 2000;
    state.players[0].completedWordSets = 1;
    state.players[0].stats = { redDuelWins: 1 };
    state.board['seg_forest_1'].animalId = 'm_cat';
    state.board['seg_forest_2'].animalId = 'm_squirrel';
    state.board['seg_forest_3'].animalId = 'm_fox';
    state.players[0].animals = [
      { instanceId: 'f1', animalId: 'm_cat', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'f2', animalId: 'm_squirrel', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'f3', animalId: 'm_fox', tileId: 'seg_forest_3', bonusAttack: 0, acquiredRound: 1 },
    ];
    const p1AssetVal = state.players[0].animals.reduce((s, a) => s + getAnimalDef(a.animalId).attack, 0);

    // p2 纯现金略高但无生态/拼字/决斗加分
    state.players[1].cash = 2000 + p1AssetVal + 300;
    state.currentPlayerIndex = 1;
    state.players[1].position = 'n_start';

    engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    if ((state.phase as string) === 'BUY_PROMPT') {
      engine.applyAction(state, 'p2', { type: 'BUY_DECISION', buy: false });
    }

    expect(state.phase).toBe('GAME_OVER');
    expect(state.winReason).toBe('round_limit');
    expect(state.winnerId).toBe('p1');
    expect(state.rankings?.[0].playerId).toBe('p1');
    expect(state.rankings?.[0].limitScoreBreakdown).toEqual({
      assets: 2000 + p1AssetVal,
      ecoSetsBonus: 400,
      wordBonus: 300,
      duelBonus: 200,
    });
  });

  it('P0 悬赏通缉模式：领跑挂牌200、换轮+100、轻狙分40%且≥800高租或决斗独吞并进入3轮冷却期', () => {
    const engine = new GameEngine(fixedRng([0.0]));
    const state = engine.createInitialGameState('BOUNTY_HUNT_TEST', makeSlots(3), {
      ...FIXED_START_CFG,
      bountyHunt: true,
      strategyCards: true,
      redStarDuelDice: false,
      dynamicMap: false,
    });

    // 让 p1 购买第 4 只动物（其余人 0 只 -> 领先 4 只 >= 3 且总量 >= 4），触发悬赏 200
    state.board['seg_forest_1'].animalId = 'm_cat';
    state.board['seg_forest_2'].animalId = 'm_squirrel';
    state.board['seg_forest_3'].animalId = 'm_fox';
    state.board['seg_forest_4'].animalId = 'm_wolf';
    state.players[0].animals = [
      { instanceId: 'b1', animalId: 'm_cat', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'b2', animalId: 'm_squirrel', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'b3', animalId: 'm_fox', tileId: 'seg_forest_3', bonusAttack: 0, acquiredRound: 1 },
    ];
    state.board['seg_forest_1'].ownerId = 'p1';
    state.board['seg_forest_2'].ownerId = 'p1';
    state.board['seg_forest_3'].ownerId = 'p1';
    state.players[0].ridingAnimalId = 'b1';

    state.currentPlayerIndex = 0;
    state.phase = 'BUY_PROMPT';
    state.pendingAction = {
      type: 'BUY_PROMPT',
      playerId: 'p1',
      tileId: 'seg_forest_4',
      animalId: 'm_wolf',
      price: 200,
    };
    engine.applyAction(state, 'p1', { type: 'BUY_DECISION', buy: true });
    expect(state.bounty?.targetPlayerId).toBe('p1');
    expect(state.bounty?.reward).toBe(200);
    expect(state.bounty?.issuedSeq).toBeGreaterThan(0);
    expect(state.bounty?.targetAnimalCount).toBe(4);
    expect(state.bounty?.leadCount).toBe(4);
    const firstIssuedSeq = state.bounty?.issuedSeq;

    // 推至第 2 轮（p3 结束回合），悬赏自动加码 +100 到 300（加码不更新 issuedSeq，避免重复弹窗）
    state.currentPlayerIndex = 2;
    state.players[2].position = 'n_start';
    engine.applyAction(state, 'p3', { type: 'ROLL_DICE' });
    if ((state.phase as string) === 'BUY_PROMPT') {
      engine.applyAction(state, 'p3', { type: 'BUY_DECISION', buy: false });
    }
    expect(state.round).toBe(2);
    expect(state.bounty?.reward).toBe(300);
    expect(state.bounty?.issuedSeq).toBe(firstIssuedSeq);

    // 1) p3 用轻狙卡【禁足封锁令】命中通缉目标 p1 -> 仅分走 40%（120 金），池中剩 180 金且不结案
    state.currentPlayerIndex = 2;
    state.phase = 'WAIT_ROLL';
    state.players[2].cash = 1000;
    state.players[2].strategyCards = ['freeze_turn'];
    state.players[2].usedStrategyCardThisTurn = false;
    engine.applyAction(state, 'p3', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'freeze_turn',
      targetPlayerId: 'p1',
    });
    expect(state.players[2].cash).toBe(1120);
    expect(state.bounty?.reward).toBe(180);
    expect(state.bounty?.targetPlayerId).toBe('p1');

    // 2) p1 踩到 p2 的低过路费动物（< 800）不触发赏金；踩到 ≥800 高额动物（非洲象 defense 1200）立刻独吞剩余 180 并冷却 3 轮
    // seg_forest_1 / seg_forest_2 为确定相连的动物格：先将 p1 对应动物改绑到 seg_forest_7/10 腾出测试格
    state.board['seg_forest_1'].ownerId = null;
    state.board['seg_forest_2'].ownerId = null;
    state.players[0].animals[0].tileId = 'seg_forest_7';
    state.players[0].animals[1].tileId = 'seg_forest_10';
    state.board['seg_forest_7'].animalId = 'm_cat';
    state.board['seg_forest_7'].ownerId = 'p1';
    state.board['seg_forest_10'].animalId = 'm_squirrel';
    state.board['seg_forest_10'].ownerId = 'p1';

    state.board['seg_forest_1'].animalId = 'm_cat';
    state.board['seg_forest_1'].ownerId = 'p2';
    state.players[1].animals = [
      { instanceId: 'p2_cat', animalId: 'm_cat', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
    ];
    state.players[1].cash = 1000;
    state.players[0].cash = 3000;
    state.players[0].position = 'n_start';
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.players[1].cash).toBe(1000 + getAnimalDef('m_cat').defense);
    expect(state.bounty?.reward).toBe(180);

    // p2 在 seg_forest_2 持有非洲象（高租 >= 800），p1 从 seg_forest_1 走 1 步踩中触发全额兑现
    state.board['seg_forest_2'].animalId = 'm_elephant';
    state.board['seg_forest_2'].ownerId = 'p2';
    state.players[1].animals.push({
      instanceId: 'p2_ele',
      animalId: 'm_elephant',
      tileId: 'seg_forest_2',
      bonusAttack: 0,
      acquiredRound: 2,
    });
    const p2CashBefore = state.players[1].cash;
    const eleDef = getAnimalDef('m_elephant').defense;
    expect(eleDef).toBeGreaterThanOrEqual(800);
    state.players[0].position = 'seg_forest_1';
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.players[1].cash).toBe(p2CashBefore + eleDef + 180);
    expect(state.bounty?.reward).toBe(0);
    expect(state.bounty?.cooldownUntilRound).toBe(state.round + 3);
  });

  it('P0 全开高压集成：6 人固定 2v2 开启全部 P0 增强模组+悬赏+限时30轮全 AI 完整跑通至 GAME_OVER', () => {
    const engine = new GameEngine();
    const ai = new AIController();
    const state = engine.createInitialGameState('TEAM_P0_FULL_AI', makeFixedTeamSlots(6), {
      ...DEFAULT_GAME_CONFIG,
      teamMode: 'fixed_2v2',
      teamWinAnimalCount: 14,
      maxRounds: 30,
      bountyHunt: true,
      ecosystemSynergy: true,
      teamSharedSynergy: true,
      teamEconomyMode: 'emergency_aid',
      teamAllyStation: true,
      teamReviveOrGhost: true,
      strategyCards: true,
      ecoWeather: true,
      redStarDuelDice: true,
      randomStartCorner: false,
      randomTurnOrder: false,
    });

    let steps = 0;
    while (state.phase !== 'GAME_OVER' && steps < 5000) {
      const actorId = getPendingActorId(state);
      expect(actorId).not.toBeNull();
      const action = ai.decideAction(state);
      expect(action).not.toBeNull();
      engine.applyAction(state, actorId!, action!);
      steps += 1;
    }

    expect(state.phase).toBe('GAME_OVER');
    expect(state.winnerTeamId).toBeTruthy();
    expect(state.rankings).toHaveLength(6);
  });

  it('审查回归：AI 必破产不输血资敌、坐牢队友隔离且关闭生态总开关自动关闭共享生态', () => {
    // 1) sanitizeGameConfig 关闭生态套装羁绊时自动联动关闭 teamSharedSynergy
    const cfg1 = sanitizeGameConfig({
      teamMode: 'fixed_2v2',
      ecosystemSynergy: true,
      teamSharedSynergy: true,
    });
    expect(cfg1.teamSharedSynergy).toBe(true);
    const cfg2 = sanitizeGameConfig({ ecosystemSynergy: false }, cfg1);
    expect(cfg2.ecosystemSynergy).toBe(false);
    expect(cfg2.teamSharedSynergy).toBe(false);

    const engine = new GameEngine(fixedRng([0.0]));
    const ai = new AIController();
    const state = engine.createInitialGameState('REVIEW_FIX_REG', makeFixedTeamSlots(4), {
      ...FIXED_START_CFG,
      teamMode: 'fixed_2v2',
      teamAllyStation: true,
      teamEconomyMode: 'emergency_aid',
      dynamicMap: false,
    });

    // 2) 坐牢队友的动物格仅免租，不触发友军补给站
    state.board['seg_forest_1'].animalId = 'm_wolf';
    state.board['seg_forest_1'].ownerId = 'p2';
    state.players[1].animals = [
      { instanceId: 'w_jail', animalId: 'm_wolf', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
    ];
    state.players[1].jailTurnsLeft = 2;
    state.players[0].position = 'n_start';
    state.currentPlayerIndex = 0;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    // 未弹出 TEAM_ALLY_STATION，直接免租并轮转到狱中的 p2（JAIL_TURN）
    expect(state.phase).toBe('JAIL_TURN');
    expect(state.currentPlayerIndex).toBe(1);

    // 3) 坐牢队友不触发紧急输血；出狱后若债务人即使加输血+卖光仍必破产，AI 返回 amount: 0 防资敌
    state.board['seg_forest_2'].animalId = 'm_elephant';
    state.board['seg_forest_2'].ownerId = 'p3';
    state.players[2].animals = [
      { instanceId: 'ele_p3', animalId: 'm_elephant', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    state.players[0].animals = [];
    state.players[0].cash = 0;
    state.players[1].cash = 1000;
    state.players[0].position = 'seg_forest_1';
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    // p2 在狱中 -> 直接进入 DEBT_SETTLE，不弹 TEAM_EMERGENCY_AID
    expect(state.phase).toBe('DEBT_SETTLE');

    // p2 出狱后（现金 1000，上限 500；p1 欠 1200 且 0 动物 -> 0+500 < 1200 必破产），AI 拒绝白送钱
    state.players[1].jailTurnsLeft = 0;
    state.players[0].position = 'seg_forest_1';
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('TEAM_EMERGENCY_AID');
    expect(ai.decideAction(state)).toEqual({ type: 'TEAM_EMERGENCY_AID_DECISION', amount: 0 });
  });
});

describe('P1 玩法：领主天赋、队内职业分工、黑市拍卖与盲盒迷雾', () => {
  const make2v2Slots = (): LobbyPlayerSlot[] => [
    { id: 'p1', name: '红A', avatarEmoji: '🦊', color: '#DC2626', teamId: 'red', isAI: false, isLocalHuman: false, socketId: null, ready: true, connected: true },
    { id: 'p2', name: '红B', avatarEmoji: '🐼', color: '#DC2626', teamId: 'red', isAI: false, isLocalHuman: false, socketId: null, ready: true, connected: true },
    { id: 'p3', name: '蓝A', avatarEmoji: '🦁', color: '#2563EB', teamId: 'blue', isAI: false, isLocalHuman: false, socketId: null, ready: true, connected: true },
    { id: 'p4', name: '蓝B', avatarEmoji: '🐸', color: '#2563EB', teamId: 'blue', isAI: false, isLocalHuman: false, socketId: null, ready: true, connected: true },
  ];

  it('固定组队开启职业分工时自动互斥关闭领主天赋，同队职业不可重复且策士/大亨/先锋/斥候联动生效', () => {
    // 1) sanitizeGameConfig 强制互斥：fixed_2v2 下 teamRoles=true 会自动关闭 lordTalents
    const sanitizedMutex = sanitizeGameConfig({
      teamMode: 'fixed_2v2',
      teamRoles: true,
      lordTalents: true,
    });
    expect(sanitizedMutex.teamRoles).toBe(true);
    expect(sanitizedMutex.lordTalents).toBe(false);

    // 未开启 teamRoles 的 fixed_2v2 仍可单独开启 lordTalents
    const sanitizedTalentOnly = sanitizeGameConfig({
      teamMode: 'fixed_2v2',
      teamRoles: false,
      lordTalents: true,
    });
    expect(sanitizedTalentOnly.teamRoles).toBe(false);
    expect(sanitizedTalentOnly.lordTalents).toBe(true);

    const engine = new GameEngine(() => 0.5);
    const state = engine.createInitialGameState('r_p1_roles', make2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      teamMode: 'fixed_2v2',
      teamRoles: true,
      lordTalents: true,
      strategyCards: true,
      startingCash: 3000,
    });

    // 先依次选择 4 人的职业分工
    expect(state.phase).toBe('TEAM_ROLE_PICK');
    expect(state.round).toBe(0);
    pickRoleForTest(engine, state, 'p1', 'strategist');
    // p1 选策士后开局必领到 1 张【无懈可击】，且手牌上限升至 4
    expect(state.players[0].strategyCards).toEqual(['nullify']);
    expect(getPlayerStrategyHandLimit(state.players[0])).toBe(4);
    expect(state.phase).toBe('TEAM_ROLE_PICK');
    // 同队队友 p2 不可重复选 strategist
    expect(() =>
      engine.applyAction(state, 'p2', { type: 'PICK_TEAM_ROLE', roleId: 'strategist' })
    ).toThrow();
    pickRoleForTest(engine, state, 'p2', 'tycoon');
    pickRoleForTest(engine, state, 'p3', 'vanguard');
    pickRoleForTest(engine, state, 'p4', 'scout');

    // 互斥生效：选完职业后直接进入第 1 回合 WAIT_ROLL，不再弹 LORD_TALENT_PICK
    expect(state.phase).toBe('WAIT_ROLL');
    expect(state.round).toBe(1);
    expect(state.players.every((p) => !p.lordTalent)).toBe(true);

    // 验证关闭 teamRoles 时，固定 2v2 仍可正常进入 LORD_TALENT_PICK 三选一
    const talentOnlyState = engine.createInitialGameState('r_p1_talent_only', make2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      teamMode: 'fixed_2v2',
      teamRoles: false,
      lordTalents: true,
    });
    expect(talentOnlyState.phase).toBe('LORD_TALENT_PICK');
    expect(talentOnlyState.pendingAction?.type).toBe('LORD_TALENT_PICK');

    // 验证大亨 p2 的动物被队友 p1 踩中时获得 +100 补给，且大亨自身决斗战力 -50
    state.board['seg_forest_2'].animalId = 'm_cat';
    state.board['seg_forest_2'].ownerId = 'p2';
    state.players[1].animals = [
      { instanceId: 'cat_p2', animalId: 'm_cat', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    expect(
      engine.getEffectiveAnimalPower(state.players[1].animals[0], state.players[1], null, 'attacker', state.config)
    ).toBe(getAnimalDef('m_cat').attack - 50);
    state.players[0].position = 'seg_forest_1';
    state.currentPlayerIndex = 0;
    const p1CashBefore = state.players[0].cash;
    const rollOne = new GameEngine(() => 0.0); // 1点
    rollOne.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.players[0].cash).toBe(p1CashBefore + TEAM_TYCOON_ALLY_SUPPLY);

    // 验证先锋 p3 的战力自带 +100，且在买无主格时加价 10%
    const vanguardMount = {
      instanceId: 'wolf_p3',
      animalId: 'm_wolf',
      tileId: 'seg_forest_4',
      bonusAttack: 0,
      acquiredRound: 1,
    };
    state.players[2].animals = [vanguardMount];
    state.players[2].ridingAnimalId = 'wolf_p3';
    const baseAtk = getAnimalDef('m_wolf').attack;
    expect(engine.getEffectiveAnimalPower(vanguardMount, state.players[2], null, 'attacker', state.config)).toBe(
      baseAtk + 100
    );

    // 验证生态大亨买兽 9 折最高省 100
    const buyEle = calcDiscountedBuyPrice(1600, { lordTalent: 'eco_tycoon' });
    expect(buyEle.finalPrice).toBe(1500);
    const buySmall = calcDiscountedBuyPrice(400, { lordTalent: 'eco_tycoon' });
    expect(buySmall.finalPrice).toBe(360);

    // 验证疾风斥候 p4 发动主动技给队友 p3 加成，且 3 轮冷却控制生效
    expect(TEAM_SCOUT_SKILL_COOLDOWN).toBe(3);
    state.players[3].position = 'seg_forest_1';
    state.currentPlayerIndex = 3;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'p4', { type: 'TEAM_SCOUT_SKILL', targetPlayerId: 'p3' });
    expect(state.players[2].scoutDiceBoost).toBe(true);
    expect(state.players[3].scoutSkillReadyRound).toBe(1 + TEAM_SCOUT_SKILL_COOLDOWN);
    // 冷却中不可再次发动
    expect(() =>
      engine.applyAction(state, 'p4', { type: 'TEAM_SCOUT_SKILL', targetPlayerId: 'p4' })
    ).toThrow();
  });

  it('固定组队新增职业：铁壁卫士（减伤/队友每轮1次保险/起点代价）与驯兽导师（2v2协同+80/绿星与决斗养队友/卖兽-10%）', () => {
    const engine = new GameEngine(() => 0.0); // 掷骰1点
    const state = engine.createInitialGameState('r_p1_guardian_tamer', make2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      crossStartLoop: false,
      teamMode: 'fixed_2v2',
      teamRoles: true,
      passStartBonus: 300,
      landStartBonus: 500,
      startingCash: 6000,
    });

    // 红队：p1 铁壁卫士，p2 驯兽导师；蓝队：p3 破阵先锋，p4 领地大亨
    pickRoleForTest(engine, state, 'p1', 'guardian');
    pickRoleForTest(engine, state, 'p2', 'tamer');
    pickRoleForTest(engine, state, 'p3', 'vanguard');
    pickRoleForTest(engine, state, 'p4', 'tycoon');
    expect(state.phase).toBe('WAIT_ROLL');
    expect(state.round).toBe(1);

    // 1) 铁壁卫士自己踩高价敌方动物：非洲象(1400攻 -> 1200防) 15%=180 封顶减免 150 -> 实付 1050
    const elephantToll = calcEffectiveAnimalToll(getAnimalDef('m_elephant').defense, 0, state.config).totalToll;
    state.board['seg_forest_2'].animalId = 'm_elephant';
    state.board['seg_forest_2'].ownerId = 'p3';
    state.players[2].animals = [
      { instanceId: 'e_p3', animalId: 'm_elephant', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    state.players[2].ridingAnimalId = 'e_p3';
    state.players[0].position = 'seg_forest_1';
    state.currentPlayerIndex = 0;
    const p1BeforeToll = state.players[0].cash;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.players[0].cash).toBe(p1BeforeToll - (elephantToll - 150));

    // 2) 铁壁卫士队友 p2 踩敌方高额过路费（≥300）后触发每轮1次银行+100保险补贴，同轮再踩不重复触发
    state.board['seg_forest_4'].animalId = 'm_lion';
    state.board['seg_forest_4'].ownerId = 'p3';
    state.players[2].animals.push({
      instanceId: 'l_p3',
      animalId: 'm_lion',
      tileId: 'seg_forest_4',
      bonusAttack: 0,
      acquiredRound: 1,
    });
    const lionToll = calcEffectiveAnimalToll(getAnimalDef('m_lion').defense, 0, state.config).totalToll;
    state.players[1].position = 'seg_forest_3';
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    const p2BeforeInsurance = state.players[1].cash;
    engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    expect(state.players[1].cash).toBe(p2BeforeInsurance - lionToll + 100);
    expect(state.players[0].guardianAidUsedRound).toBe(state.round);

    // 同轮再踩另1个高价敌兽不重复发保险
    state.players[1].position = 'seg_forest_1';
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    const p2BeforeSecond = state.players[1].cash;
    engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    expect(state.players[1].cash).toBe(p2BeforeSecond - elephantToll);

    // 跨到大轮次推进后可再次触发保险
    state.round += 1;
    state.players[1].position = 'seg_forest_3';
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    const p2BeforeNextRound = state.players[1].cash;
    engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    expect(state.players[1].cash).toBe(p2BeforeNextRound - lionToll + 100);
    expect(state.players[0].guardianAidUsedRound).toBe(state.round);

    // 3) 铁壁卫士停靠起点代价：landStartBonus 500 - 100 = +400（关闭十字起点时 seg_return_6 下一格即 n_start）
    state.players[0].position = 'seg_return_6';
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    const p1BeforeStart = state.players[0].cash;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.players[0].cash).toBe(p1BeforeStart + 400);

    // 4) 驯兽导师抵债折现率 -10%（0.6 -> 0.5，保底 0.4）
    expect(getPlayerSellRefundRate(state.players[1], state.config)).toBe(0.5);
    expect(getPlayerSellRefundRate(state.players[1], { sellRefundRate: 0.3 })).toBe(0.4);

    // 5) 驯兽导师绿星强化成功：p2 骑行+200，同时队友 p1 无坐骑得 +80 金币；给 p1 配上坐骑后绿星给 p1 永久 +40 攻
    const greenNode = MAP_NODES.find((n) => n.type === 'star' && n.starColor === 'green')!;
    state.board['seg_forest_5'].animalId = 'm_wolf';
    state.board['seg_forest_5'].ownerId = 'p2';
    state.players[1].animals = [
      { instanceId: 'w_p2', animalId: 'm_wolf', tileId: 'seg_forest_5', bonusAttack: 0, acquiredRound: 2 },
    ];
    state.players[1].ridingAnimalId = 'w_p2';
    state.players[0].animals = [];
    state.players[0].ridingAnimalId = null;
    state.players[1].position = greenNode.prev[0];
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    const p1CashBeforeGreen = state.players[0].cash;
    engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    expect(state.players[0].cash).toBe(p1CashBeforeGreen + 80);

    // 给 p1 装坐骑，p2 再踩绿星：p1 坐骑 +40 攻
    state.board['seg_forest_6'].animalId = 'm_tiger';
    state.board['seg_forest_6'].ownerId = 'p1';
    state.players[0].animals = [
      { instanceId: 't_p1', animalId: 'm_tiger', tileId: 'seg_forest_6', bonusAttack: 0, acquiredRound: 2 },
    ];
    state.players[0].ridingAnimalId = 't_p1';
    state.players[1].position = greenNode.prev[0];
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    expect(state.players[0].animals[0].bonusAttack).toBe(40);

    // 6) 驯兽导师 2v2 双打协同额外 +80 战力（红星直打验证 battleSummary + 决斗胜出再给队友 +40 攻）
    state.board['seg_forest_2'].ownerId = null;
    state.board['seg_forest_4'].animalId = 'm_fox';
    state.players[2].animals = [
      { instanceId: 'f_p3', animalId: 'm_fox', tileId: 'seg_forest_4', bonusAttack: 0, acquiredRound: 2 },
    ];
    state.players[2].ridingAnimalId = 'f_p3';
    state.board['seg_forest_7'].animalId = 'm_cat';
    state.board['seg_forest_7'].ownerId = 'p4';
    state.players[3].animals = [
      { instanceId: 'c_p4', animalId: 'm_cat', tileId: 'seg_forest_7', bonusAttack: 0, acquiredRound: 2 },
    ];
    state.players[3].ridingAnimalId = 'c_p4';
    const redNode = MAP_NODES.find((n) => n.type === 'star' && n.starColor === 'red')!;
    // 场上4人皆有坐骑且仅红蓝两队，p2 踩红星自动开 2v2 并获胜
    state.players[1].position = redNode.prev[0];
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    expect(state.lastStep?.battleSummary?.teamBattle?.attackerSynergyLabels).toContain('🐾 驯兽导师协同 +80');
    expect((state.lastStep?.battleSummary?.teamBattle?.attackerSynergyBonus ?? 0) >= 80).toBe(true);
    // p2 决斗胜出顺带再给队友 p1 坐骑 +40 攻（加绿星40与2v2副将100 = 180）
    expect(state.players[0].animals[0].bonusAttack).toBeGreaterThanOrEqual(80);
  });

  it('领主天赋效果校验：越狱惯犯、地产中介、赌神重掷、狩猎本能与顺风旅人', () => {
    const engine = new GameEngine(fixedRng([0.05, 0.9, 0.9, 0.9])); // 先投1点触发赌神重掷得6点
    const state = engine.createInitialGameState('r_p1_talents', makeSlots(2), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      redStarDuelDice: true,
      jailTurns: 3,
      strategyCards: true,
      startingCash: 3000,
    });
    const [p1, p2] = state.players;
    p1.lordTalent = 'jail_breaker';
    p2.lordTalent = 'estate_broker';

    // 越狱惯犯：坐牢回合自动减 1 轮（3 -> 2）、滑倒陷阱少退 1 格，且出狱白嫖策略卡
    const slipNode = MAP_NODES.find((n) => n.type === 'slip' && (n.stepDelta ?? -2) <= -2)!;
    state.phase = 'WAIT_ROLL';
    state.board['seg_forest_2'].ownerId = null;
    p1.position = slipNode.prev[0];
    state.currentPlayerIndex = 0;
    const slipRoller = new GameEngine(() => 0.0);
    slipRoller.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    // 原退 |stepDelta| 格，减 1 格后停在 slipNode 向前退 (|stepDelta|-1) 格处
    const expectedBack = Math.abs(slipNode.stepDelta ?? -2) - 1;
    let curBack = slipNode.id;
    for (let k = 0; k < expectedBack; k++) {
      curBack = MAP_NODE_MAP[curBack].prev[0];
    }
    expect(p1.position).toBe(curBack);

    const gotoJailNode = MAP_NODES.find((n) => n.type === 'goto_jail')!;
    p1.position = gotoJailNode.prev[0];
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    slipRoller.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(p1.jailTurnsLeft).toBe(2);

    p1.position = JAIL_NODE_ID;
    p1.jailTurnsLeft = 1;
    state.currentPlayerIndex = 0;
    // 通过 handleJailDecision wait 验证释放奖励
    state.phase = 'JAIL_TURN';
    state.pendingAction = {
      type: 'JAIL_TURN',
      playerId: p1.id,
      jailTurnsLeft: 1,
      hasOwnCard: false,
      cardPrice: 500,
      sellers: [],
      canAffordBuy: false,
    };
    engine.applyAction(state, 'p1', { type: 'JAIL_DECISION', choice: 'wait' });
    expect(p1.jailTurnsLeft).toBe(0);
    expect(p1.strategyCards?.length).toBe(1);

    // 地产中介抵债按 80% 折现（evaluateDebtSellOptions 一致），且常驻 +10% 路费单次最多 +150
    const highTollCheck = calcEffectiveAnimalToll(1800, 0, state.config, 0, 0, 0.1, 150);
    expect(highTollCheck.tollBoostExtra).toBe(150);
    expect(highTollCheck.totalToll).toBe(1950);
    const lowTollCheck = calcEffectiveAnimalToll(200, 0, state.config, 0, 0, 0.1, 150);
    expect(lowTollCheck.tollBoostExtra).toBe(20);
    const defCat = getAnimalDef('m_cat');
    state.board['seg_forest_2'].animalId = 'm_cat';
    state.board['seg_forest_2'].ownerId = 'p2';
    p2.animals = [
      { instanceId: 'c_p2', animalId: 'm_cat', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    p2.cash = 0;
    const advice = evaluateDebtSellOptions(state, p2);
    expect(advice[0].sellRefund).toBe(Math.floor(defCat.attack * 0.8));
    state.currentPlayerIndex = 1;
    state.phase = 'DEBT_SETTLE';
    state.pendingAction = {
      type: 'DEBT_SETTLE',
      playerId: p2.id,
      amountOwed: 100,
      creditorId: null,
      reason: '测试抵债',
    };
    engine.applyAction(state, 'p2', { type: 'DEBT_SELL_ANIMALS', animalInstanceIds: ['c_p2'] });
    expect(p2.cash).toBe(Math.floor(defCat.attack * 0.8) - 100);

    // 赌神附体拼点 1 点重掷出 6 点 + 狩猎本能赢决斗 +150 金 +30 攻
    p1.lordTalent = 'duel_gambler';
    p2.lordTalent = 'hunter_instinct';
    state.board['seg_forest_1'].animalId = 'm_fox';
    state.board['seg_forest_1'].ownerId = 'p1';
    p1.animals = [
      { instanceId: 'f_p1', animalId: 'm_fox', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
    ];
    p1.ridingAnimalId = 'f_p1';
    state.board['seg_forest_4'].animalId = 'm_lion';
    state.board['seg_forest_4'].ownerId = 'p2';
    p2.animals = [
      { instanceId: 'l_p2', animalId: 'm_lion', tileId: 'seg_forest_4', bonusAttack: 0, acquiredRound: 1 },
    ];
    p2.ridingAnimalId = 'l_p2';
    const p2CashBeforeDuel = p2.cash;
    state.currentPlayerIndex = 0;
    state.phase = 'STAR_RED_DUEL_ROLL';
    state.pendingAction = {
      type: 'STAR_RED_DUEL_ROLL',
      attackerId: p1.id,
      attackerName: p1.name,
      attackerEmoji: p1.avatarEmoji,
      attackerColor: p1.color,
      attackerAnimal: p1.animals[0],
      attackerBasePower: getAnimalDef('m_fox').attack,
      defenderId: p2.id,
      defenderName: p2.name,
      defenderEmoji: p2.avatarEmoji,
      defenderColor: p2.color,
      defenderAnimal: p2.animals[0],
      defenderBasePower: getAnimalDef('m_lion').attack,
      turnRole: 'attacker',
    };
    engine.applyAction(state, 'p1', { type: 'STAR_RED_DUEL_ROLL' });
    // fixedRng 先 0.05 (1点) 再重掷 0.9 (6点)
    expect(
      state.pendingAction?.type === 'STAR_RED_DUEL_ROLL' && state.pendingAction.attackerDice
    ).toBe(6);
    engine.applyAction(state, 'p2', { type: 'STAR_RED_DUEL_ROLL' });
    // 狮子胜出，p2 触发狩猎本能 +150 金币且狮子 +30 攻
    expect(p2.cash).toBe(p2CashBeforeDuel + 150);
    expect(p2.animals.find((a) => a.instanceId === 'l_p2')?.bonusAttack).toBe(30);

    // 顺风旅人：税格扣款减免 20%
    const taxNode = MAP_NODES.find((n) => n.type === 'tax' && (n.cashDelta ?? 0) < 0)!;
    const rawTax = -(taxNode.cashDelta ?? 0);
    p1.lordTalent = 'fortune_traveler';
    p1.cash = 2000;
    p1.position = taxNode.prev[0];
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    // 用 0.0 掷出 1 点走 1 步踏入 taxNode
    const taxEngine = new GameEngine(() => 0.0);
    taxEngine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(p1.cash).toBe(2000 - Math.ceil(rawTax * 0.8));
  });

  it('黑市拍卖行：放弃购买进入拍卖、放弃者不可自拍、轮流加价成交与全员弃权流拍', () => {
    const engine = new GameEngine(() => 0.0); // 1点
    const state = engine.createInitialGameState('r_p1_auction', makeSlots(3), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      animalAuction: true,
      startingCash: 3000,
    });
    const targetAnimal = getAnimalDef('m_elephant');
    const expectedStart = calcAuctionStartPrice(targetAnimal.attack);
    state.board['seg_forest_2'].animalId = 'm_elephant';
    state.board['seg_forest_2'].ownerId = null;
    state.players[0].position = 'seg_forest_1';
    state.currentPlayerIndex = 0;

    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('BUY_PROMPT');

    // p1 放弃购买 -> 进入 ANIMAL_AUCTION，p1 不在 eligiblePlayerIds 中，由 p2 先报价
    engine.applyAction(state, 'p1', { type: 'BUY_DECISION', buy: false });
    expect(state.phase).toBe('ANIMAL_AUCTION');
    expect(state.pendingAction?.type).toBe('ANIMAL_AUCTION');
    if (state.pendingAction?.type === 'ANIMAL_AUCTION') {
      expect(state.pendingAction.startPrice).toBe(expectedStart);
      expect(state.pendingAction.eligiblePlayerIds).toEqual(['p2', 'p3']);
      expect(state.pendingAction.currentBidderId).toBe('p2');
    }

    // p2 以起拍价报价，p3 加价 +100，p2 弃权 -> p3 落锤成交并扣除竞拍价
    engine.applyAction(state, 'p2', { type: 'AUCTION_ACTION', action: 'bid', amount: expectedStart });
    expect(getPendingActorId(state)).toBe('p3');
    const winBid = expectedStart + 100;
    engine.applyAction(state, 'p3', { type: 'AUCTION_ACTION', action: 'bid', amount: winBid });
    expect(getPendingActorId(state)).toBe('p2');
    engine.applyAction(state, 'p2', { type: 'AUCTION_ACTION', action: 'pass' });

    expect(state.board['seg_forest_2'].ownerId).toBe('p3');
    expect(state.players[2].cash).toBe(3000 - winBid);
    expect(state.phase).toBe('WAIT_ROLL');

    // 再测无人出价流拍
    state.board['seg_forest_4'].animalId = 'm_cat';
    state.board['seg_forest_4'].ownerId = null;
    state.players[1].position = 'seg_forest_3';
    state.currentPlayerIndex = 1;
    engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    engine.applyAction(state, 'p2', { type: 'BUY_DECISION', buy: false });
    expect(state.phase).toBe('ANIMAL_AUCTION');
    engine.applyAction(state, 'p3', { type: 'AUCTION_ACTION', action: 'pass' });
    engine.applyAction(state, 'p1', { type: 'AUCTION_ACTION', action: 'pass' });
    expect(state.board['seg_forest_4'].ownerId).toBeNull();
    expect(state.phase).toBe('WAIT_ROLL');
  });

  it('盲盒迷雾探险：开局所有动物格隐藏真容，首位踩中翻牌揭晓并立享 8 折首购优惠', () => {
    const engine = new GameEngine(() => 0.0); // 1点
    const state = engine.createInitialGameState('r_p1_fog', makeSlots(2), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      fogExploration: true,
      startingCash: 3000,
    });

    const animalTiles = Object.values(state.board).filter((t) => Boolean(t.animalId));
    expect(animalTiles.length).toBeGreaterThan(20);
    expect(animalTiles.every((t) => t.fogHidden === true)).toBe(true);

    const defCat = getAnimalDef('m_cat');
    state.board['seg_forest_2'].animalId = 'm_cat';
    state.board['seg_forest_2'].ownerId = null;
    state.board['seg_forest_2'].fogHidden = true;
    state.players[0].position = 'seg_forest_1';
    state.currentPlayerIndex = 0;

    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.board['seg_forest_2'].fogHidden).toBe(false);
    expect(state.phase).toBe('BUY_PROMPT');
    expect(state.pendingAction?.type).toBe('BUY_PROMPT');
    if (state.pendingAction?.type === 'BUY_PROMPT') {
      expect(state.pendingAction.fogDiscovered).toBe(true);
      expect(state.pendingAction.originalPrice).toBe(defCat.attack);
      expect(state.pendingAction.price).toBe(Math.round(defCat.attack * 0.8));
    }

    // 购买成功后保持翻开，且下一位踩到其他已翻牌无主格不再享有首探 8 折
    engine.applyAction(state, 'p1', { type: 'BUY_DECISION', buy: false });
    expect(state.board['seg_forest_2'].fogHidden).toBe(false);
    state.players[1].position = 'seg_forest_1';
    state.currentPlayerIndex = 1;
    engine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    expect(state.pendingAction?.type).toBe('BUY_PROMPT');
    if (state.pendingAction?.type === 'BUY_PROMPT') {
      expect(state.pendingAction.fogDiscovered).toBeUndefined();
      expect(state.pendingAction.price).toBe(defCat.attack);
    }
  });

  it('集成回归：6人固定2v2全开 P0+P1 全部模组的纯AI完整对局可顺利推进至 GAME_OVER 无死锁', () => {
    const slots: LobbyPlayerSlot[] = [
      { id: 'r1', name: '红1', avatarEmoji: '🦊', color: '#DC2626', teamId: 'red', isAI: true, isLocalHuman: false, aiPersonality: 'hunter', socketId: null, ready: true, connected: true },
      { id: 'r2', name: '红2', avatarEmoji: '🐼', color: '#DC2626', teamId: 'red', isAI: true, isLocalHuman: false, aiPersonality: 'hoarder', socketId: null, ready: true, connected: true },
      { id: 'b1', name: '蓝1', avatarEmoji: '🦁', color: '#2563EB', teamId: 'blue', isAI: true, isLocalHuman: false, aiPersonality: 'steady', socketId: null, ready: true, connected: true },
      { id: 'b2', name: '蓝2', avatarEmoji: '🐸', color: '#2563EB', teamId: 'blue', isAI: true, isLocalHuman: false, aiPersonality: 'hunter', socketId: null, ready: true, connected: true },
      { id: 'y1', name: '黄1', avatarEmoji: '🦉', color: '#EAB308', teamId: 'yellow', isAI: true, isLocalHuman: false, aiPersonality: 'hoarder', socketId: null, ready: true, connected: true },
      { id: 'y2', name: '黄2', avatarEmoji: '🐳', color: '#EAB308', teamId: 'yellow', isAI: true, isLocalHuman: false, aiPersonality: 'steady', socketId: null, ready: true, connected: true },
    ];
    let seed = 20261207;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const engine = new GameEngine(rng);
    const ai = new AIController();
    const state = engine.createInitialGameState('r_p0_p1_sim', slots, {
      ...DEFAULT_GAME_CONFIG,
      teamMode: 'fixed_2v2',
      startingCash: 3500,
      teamWinAnimalCount: 12,
      maxRounds: 15,
      ecosystemSynergy: true,
      teamSharedSynergy: true,
      teamEconomyMode: 'emergency_aid',
      teamAllyStation: true,
      teamReviveOrGhost: true,
      bountyHunt: true,
      strategyCards: true,
      ecoWeather: true,
      redStarDuelDice: true,
      lordTalents: true,
      teamRoles: true,
      animalAuction: true,
      fogExploration: true,
    });

    let steps = 0;
    while (state.phase !== 'GAME_OVER' && steps < 2200) {
      const actorId = getPendingActorId(state);
      expect(actorId).toBeTruthy();
      const action = ai.decideAction(state);
      expect(action).not.toBeNull();
      engine.applyAction(state, actorId!, action!);
      steps += 1;
    }

    expect(state.phase).toBe('GAME_OVER');
    expect(state.players.every((p) => Boolean(p.teamRole) && !p.lordTalent)).toBe(true);
    expect(state.rankings && state.rankings.length).toBe(6);
  });

  it('方案A被动提示：全部6个领主天赋触发写入 recentPassiveTriggers、TollEvent.passiveTags 与决斗结算（且不泄露策略卡与不误标暴击印）', () => {
    // 1) eco_tycoon 买兽触发 toast；estate_broker 过路费写入 passiveTags 且不误标“暴击印”
    const engine = new GameEngine(() => 0.0); // D6=1
    const state = engine.createInitialGameState('r_talent_notice_1', makeSlots(2), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      crossStartLoop: false,
      dynamicMap: false,
      startingCash: 5000,
      strategyCards: true,
      redStarDuelDice: true,
      lordTalents: true,
    });
    const [p1, p2] = state.players;
    p1.lordTalent = 'eco_tycoon';
    p2.lordTalent = 'estate_broker';
    state.round = 1;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;

    const animalNodes = MAP_NODES.filter((n) => n.type === 'animal' && n.prev.length > 0);
    const tile1 = animalNodes[0];
    const tile2 = animalNodes[1];

    state.board[tile1.id].animalId = 'm_cat';
    state.board[tile1.id].ownerId = null;
    p1.position = tile1.prev[0];
    state.currentPlayerIndex = 0;

    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('BUY_PROMPT');
    engine.applyAction(state, 'p1', { type: 'BUY_DECISION', buy: true });
    expect(state.recentPassiveTriggers?.items.some((i) => i.sourceId === 'eco_tycoon' && i.displayMode === 'toast')).toBe(true);

    // 2) estate_broker 拥有 m_elephant，p1 踩入 -> TollEvent.passiveTags 存在地产中介，日志不误标暴击印
    state.board[tile2.id].animalId = 'm_elephant';
    state.board[tile2.id].ownerId = 'p2';
    p2.animals.push({ instanceId: 'eb_ele', animalId: 'm_elephant', tileId: tile2.id, bonusAttack: 0, acquiredRound: 1 });
    p1.position = tile2.prev[0];
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;

    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.lastStep?.tollEvent?.passiveTags?.some((t) => t.label.includes('地产中介'))).toBe(true);
    expect(state.logs[0].message).toContain('地产中介+');
    expect(state.logs[0].message).not.toContain('暴击印+');
    expect(state.recentPassiveTriggers?.items.some((i) => i.sourceId === 'estate_broker' && i.displayMode === 'inline_only')).toBe(true);

    // 3) fortune_traveler 经过起点触发 toast + 陷阱扣款减伤触发 toast
    p1.lordTalent = 'fortune_traveler';
    p1.homeCornerId = 'n_start';
    p1.position = 'seg_return_6';
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.recentPassiveTriggers?.items.some((i) => i.sourceId === 'fortune_traveler' && i.effectText.includes('+200'))).toBe(true);

    const taxNode = MAP_NODES.find((n) => n.type === 'tax' && (n.cashDelta ?? 0) < 0)!;
    p1.position = taxNode.prev[0];
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.recentPassiveTriggers?.items.some((i) => i.sourceId === 'fortune_traveler' && i.effectText.includes('减伤20%'))).toBe(true);

    // 4) jail_breaker 滑倒减1 + 出狱顺走策略卡脱敏不泄露卡名
    p1.lordTalent = 'jail_breaker';
    const slipNode = MAP_NODES.find((n) => n.type === 'slip' && (n.stepDelta ?? -2) <= -2)!;
    p1.position = slipNode.prev[0];
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(state.recentPassiveTriggers?.items.some((i) => i.sourceId === 'jail_breaker' && i.displayMode === 'toast')).toBe(true);

    p1.jailTurnsLeft = 1;
    p1.strategyCards = [];
    state.currentPlayerIndex = 0;
    state.phase = 'JAIL_TURN';
    state.pendingAction = { type: 'JAIL_TURN', playerId: 'p1', jailTurnsLeft: 1, hasOwnCard: false, canAffordBuy: false, cardPrice: 500, sellers: [] };
    engine.applyAction(state, 'p1', { type: 'JAIL_DECISION', choice: 'wait' });
    const jailBonusTrigger = state.recentPassiveTriggers?.items.find((i) => i.sourceId === 'jail_breaker');
    expect(jailBonusTrigger?.displayMode).toBe('toast');
    expect(jailBonusTrigger?.effectText).toBe('出狱顺走 1张策略卡');
    expect(jailBonusTrigger?.effectText).not.toContain('【');

    // 5) duel_gambler 重掷 rerolledFrom + hunter_instinct 决斗胜出 battleSummary.passiveRewards
    const seqVals = [0.0, 0.99, 0.5]; // p1 先掷出1触发重掷->6，p2 掷出4
    let seqIdx = 0;
    const duelEngine = new GameEngine(() => seqVals[seqIdx++] ?? 0.5);
    p1.lordTalent = 'duel_gambler';
    p1.animals = [{ instanceId: 'a_p1', animalId: 'm_elephant', tileId: 'seg_savanna_1', bonusAttack: 0, acquiredRound: 1 }];
    p1.ridingAnimalId = 'a_p1';
    p2.lordTalent = 'hunter_instinct';
    p2.animals = [{ instanceId: 'a_p2', animalId: 'm_lion', tileId: 'seg_savanna_3', bonusAttack: 0, acquiredRound: 1 }];
    p2.ridingAnimalId = 'a_p2';
    state.phase = 'STAR_RED_DUEL_ROLL';
    state.pendingAction = {
      type: 'STAR_RED_DUEL_ROLL',
      attackerId: 'p1',
      attackerName: p1.name,
      attackerEmoji: p1.avatarEmoji,
      attackerColor: p1.color,
      attackerAnimal: p1.animals[0],
      attackerBasePower: 900,
      defenderId: 'p2',
      defenderName: p2.name,
      defenderEmoji: p2.avatarEmoji,
      defenderColor: p2.color,
      defenderAnimal: p2.animals[0],
      defenderBasePower: 1500,
      turnRole: 'attacker',
    };
    duelEngine.applyAction(state, 'p1', { type: 'STAR_RED_DUEL_ROLL' });
    expect(state.pendingAction?.type === 'STAR_RED_DUEL_ROLL' && state.pendingAction.attackerDiceRerollFrom).toBe(1);
    expect(state.pendingAction?.type === 'STAR_RED_DUEL_ROLL' && state.pendingAction.attackerDice).toBe(6);
    expect(state.recentPassiveTriggers?.items.some((i) => i.sourceId === 'duel_gambler' && i.displayMode === 'inline_only')).toBe(true);

    duelEngine.applyAction(state, 'p2', { type: 'STAR_RED_DUEL_ROLL' });
    expect(state.lastStep?.battleSummary?.attackerDiceRerollFrom).toBe(1);
    expect(state.lastStep?.battleSummary?.passiveRewards?.some((r) => r.badgeName === '狩猎本能')).toBe(true);
    expect(state.recentPassiveTriggers?.items.some((i) => i.sourceId === 'hunter_instinct' && i.displayMode === 'inline_only')).toBe(true);
  });

  it('方案A被动提示：固定2v2全部6个团队职业被动正确写入 recentPassiveTriggers、TollEvent.passiveTags 与决斗结算', () => {
    const slots: LobbyPlayerSlot[] = [
      { id: 'r1', name: '红1', avatarEmoji: '🦊', color: '#DC2626', teamId: 'red', isAI: false, isLocalHuman: true, socketId: null, ready: true, connected: true },
      { id: 'r2', name: '红2', avatarEmoji: '🐼', color: '#DC2626', teamId: 'red', isAI: false, isLocalHuman: true, socketId: null, ready: true, connected: true },
      { id: 'b1', name: '蓝1', avatarEmoji: '🦁', color: '#2563EB', teamId: 'blue', isAI: false, isLocalHuman: true, socketId: null, ready: true, connected: true },
      { id: 'b2', name: '蓝2', avatarEmoji: '🐸', color: '#2563EB', teamId: 'blue', isAI: false, isLocalHuman: true, socketId: null, ready: true, connected: true },
    ];
    const engine = new GameEngine(() => 0.0); // 1点
    const state = engine.createInitialGameState('r_role_notice', slots, {
      ...DEFAULT_GAME_CONFIG,
      teamMode: 'fixed_2v2',
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      startingCash: 5000,
      strategyCards: true,
      teamRoles: true,
      redStarDuelDice: false,
    });
    const [r1, r2, b1, b2] = state.players;
    state.round = 1;
    r1.teamRole = 'vanguard';
    r2.teamRole = 'tycoon';
    b1.teamRole = 'guardian';
    b2.teamRole = 'tamer';

    const animalNodes = MAP_NODES.filter((n) => n.type === 'animal' && n.prev.length > 0);
    const tile1 = animalNodes[0];
    const tile2 = animalNodes[1];
    const tile3 = animalNodes[2];

    // 1) vanguard 购兽溢价 toast
    state.board[tile1.id].animalId = 'm_cat';
    state.board[tile1.id].ownerId = null;
    r1.position = tile1.prev[0];
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'r1', { type: 'ROLL_DICE' });
    engine.applyAction(state, 'r1', { type: 'BUY_DECISION', buy: true });
    expect(state.recentPassiveTriggers?.items.some((i) => i.sourceId === 'vanguard' && i.effectText.includes('溢价'))).toBe(true);

    // 2) tycoon 领地补给队友 +100 toast；b1(guardian) 踩 tycoon 领地触发 TollEvent.passiveTags（大亨+卫士）及保险补贴
    state.board[tile2.id].animalId = 'm_elephant';
    state.board[tile2.id].ownerId = 'r2';
    r2.animals.push({ instanceId: 'ty_ele', animalId: 'm_elephant', tileId: tile2.id, bonusAttack: 0, acquiredRound: 1 });
    r1.position = tile2.prev[0];
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'r1', { type: 'ROLL_DICE' });
    expect(state.recentPassiveTriggers?.items.some((i) => i.sourceId === 'tycoon' && i.effectText.includes('领地补给队友'))).toBe(true);

    b1.position = tile2.prev[0];
    b2.teamRole = 'guardian';
    b1.teamRole = 'guardian';
    state.currentPlayerIndex = 2;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'b1', { type: 'ROLL_DICE' });
    const tags = state.lastStep?.tollEvent?.passiveTags ?? [];
    expect(tags.some((t) => t.label.includes('领地大亨'))).toBe(true);
    expect(tags.some((t) => t.label.includes('铁壁减免'))).toBe(true);
    expect(state.recentPassiveTriggers?.items.some((i) => i.sourceId === 'guardian' && i.effectText.includes('铁壁保险'))).toBe(true);

    // 3) scout 疾风神行生效 toast；tamer 绿星联动 toast
    r1.teamRole = 'scout';
    r1.scoutDiceBoost = true;
    r1.position = tile1.prev[0];
    state.board[tile1.id].ownerId = 'r1';
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'r1', { type: 'ROLL_DICE' });
    expect(state.recentPassiveTriggers?.items.some((i) => i.sourceId === 'scout' && i.effectText.includes('疾风神行'))).toBe(true);

    b2.teamRole = 'tamer';
    b2.animals = [{ instanceId: 'tm_b2', animalId: 'm_lion', tileId: tile3.id, bonusAttack: 0, acquiredRound: 1 }];
    b2.ridingAnimalId = 'tm_b2';
    b1.animals = [{ instanceId: 'tm_b1', animalId: 'm_cat', tileId: tile1.id, bonusAttack: 0, acquiredRound: 1 }];
    b1.ridingAnimalId = 'tm_b1';
    const greenStar = MAP_NODES.find((n) => n.type === 'star' && n.starColor === 'green' && n.prev.length > 0)!;
    b2.position = greenStar.prev[0];
    state.currentPlayerIndex = 3;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'b2', { type: 'ROLL_DICE' });
    expect(state.recentPassiveTriggers?.items.some((i) => i.sourceId === 'tamer' && i.effectText.includes('绿星联动'))).toBe(true);

    // 4) strategist 挡刀反抽不泄露卡名，且替队友挡刀额外获得 +80 金币
    r2.teamRole = 'strategist';
    r2.strategyCards = ['nullify'];
    const r2CashBefore = r2.cash;
    r1.strategyCards = [];
    r1.position = 'seg_forest_1';
    b1.strategyCards = ['freeze_turn'];
    b1.position = 'seg_forest_2';
    state.currentPlayerIndex = 2;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'b1', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'freeze_turn',
      targetPlayerId: 'r1',
    });
    expect(state.phase).toBe('COUNTER_OFFER');
    engine.applyAction(state, 'r2', { type: 'COUNTER_RESPONSE', nullify: true });
    const stratTrigger = state.recentPassiveTriggers?.items.find((i) => i.sourceId === 'strategist');
    expect(stratTrigger?.displayMode).toBe('toast');
    expect(stratTrigger?.effectText).toBe(`挡刀反抽 1张策略卡 +${STRATEGIST_ALLY_NULLIFY_BONUS_CASH}金`);
    expect(r2.cash).toBe(r2CashBefore + STRATEGIST_ALLY_NULLIFY_BONUS_CASH);
    expect(r2.strategyCards?.length).toBe(1);
  });

  it('组队经济模式（三选一）与联合金库：配置校验、2倍初始金库、买兽/收租同步、人均折算税、破产与复活、排名不翻倍', () => {
    // 1) sanitizeGameConfig 三选一校验与非 fixed_2v2 自动回落 separate
    const cfgShared = sanitizeGameConfig({
      teamMode: 'fixed_2v2',
      teamEconomyMode: 'shared_wallet',
    });
    expect(cfgShared.teamEconomyMode).toBe('shared_wallet');
    expect(sanitizeGameConfig({ teamMode: 'ffa', teamEconomyMode: 'shared_wallet' }).teamEconomyMode).toBe(
      'separate'
    );
    expect(sanitizeGameConfig({ teamMode: 'fixed_2v2', teamEconomyMode: 'invalid' as never }).teamEconomyMode).toBe(
      'separate'
    );
    const teamPreset = GAME_CONFIG_PRESETS.find((p) => p.id === 'team_tactics');
    expect(teamPreset?.patch.teamEconomyMode).toBe('emergency_aid');

    // 辅助：创建固定 4 人组队联合金库状态
    const makeSharedSlots = (): LobbyPlayerSlot[] => [
      { id: 'r1', name: '红炎1', avatarEmoji: '🐯', color: '#E11D48', teamId: 'red', isAI: false, isLocalHuman: true, socketId: null, ready: true, connected: true },
      { id: 'r2', name: '红炎2', avatarEmoji: '🦊', color: '#F43F5E', teamId: 'red', isAI: false, isLocalHuman: true, socketId: null, ready: true, connected: true },
      { id: 'b1', name: '苍穹1', avatarEmoji: '🐳', color: '#2563EB', teamId: 'blue', isAI: false, isLocalHuman: true, socketId: null, ready: true, connected: true },
      { id: 'b2', name: '苍穹2', avatarEmoji: '🦅', color: '#38BDF8', teamId: 'blue', isAI: false, isLocalHuman: true, socketId: null, ready: true, connected: true },
    ];

    const engine = new GameEngine(fixedRng([0.0]));
    const state = engine.createInitialGameState('TEAM_SHARED_WALLET', makeSharedSlots(), {
      ...FIXED_START_CFG,
      startingCash: 3000,
      teamMode: 'fixed_2v2',
      teamEconomyMode: 'shared_wallet',
      teamReviveOrGhost: true,
      strategyCards: true,
      dynamicMap: false,
    });

    // 2) 开局每队 2 * startingCash = 6000 资金池，双人同步
    expect(state.teamWallets?.red).toBe(6000);
    expect(state.teamWallets?.blue).toBe(6000);
    expect(state.players.every((p) => p.cash === 6000)).toBe(true);

    // 3) 买兽扣费与过路费收支实时同步队库与队友 cash
    const lionDef = getAnimalDef('m_lion');
    state.board['seg_forest_1'].animalId = 'm_lion';
    state.board['seg_forest_1'].ownerId = null;
    state.players[0].position = 'n_start';
    state.currentPlayerIndex = 0;
    engine.applyAction(state, 'r1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('BUY_PROMPT');
    engine.applyAction(state, 'r1', { type: 'BUY_DECISION', buy: true });
    expect(state.teamWallets?.red).toBe(6000 - lionDef.attack);
    expect(state.players[0].cash).toBe(6000 - lionDef.attack);
    expect(state.players[1].cash).toBe(6000 - lionDef.attack);

    // 蓝队 b1 踩中红队 r1 的狮子，蓝队扣路费、红队加路费，四人均同步对应队库
    state.players[2].position = 'n_start';
    state.currentPlayerIndex = 2;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'b1', { type: 'ROLL_DICE' });
    expect(state.teamWallets?.blue).toBe(6000 - lionDef.defense);
    expect(state.players[2].cash).toBe(6000 - lionDef.defense);
    expect(state.players[3].cash).toBe(6000 - lionDef.defense);
    expect(state.teamWallets?.red).toBe(6000 - lionDef.attack + lionDef.defense);
    expect(state.players[0].cash).toBe(6000 - lionDef.attack + lionDef.defense);
    expect(state.players[1].cash).toBe(6000 - lionDef.attack + lionDef.defense);

    // 4) 策略卡 cash_raid 按人均基数折算掠夺（而非按全队池算双倍）
    state.teamWallets!.blue = 4000;
    state.players[2].cash = 4000;
    state.players[3].cash = 4000;
    state.teamWallets!.red = 5000;
    state.players[0].cash = 5000;
    state.players[1].cash = 5000;
    state.players[0].strategyCards = ['cash_raid'];
    state.players[0].usedStrategyCardThisTurn = false;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'r1', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'cash_raid',
      targetPlayerId: 'b1',
    });
    // 蓝队 2 人存活，人均 = 4000 / 2 = 2000，20% = 400（若未折算人均则会按 4000 * 0.2 = 800 截断到 600）
    expect(state.teamWallets?.blue).toBe(3600);
    expect(state.teamWallets?.red).toBe(5400);
    expect(state.players[2].cash).toBe(3600);
    expect(state.players[3].cash).toBe(3600);
    expect(state.players[0].cash).toBe(5400);
    expect(state.players[1].cash).toBe(5400);

    // 5) 搜索特定奇遇卡 rng 序列并验证：按比例扣款、跨队送礼不扣同队、均贫富与首富分红不翻倍算池
    const findRngForCard = (
      predicate: (card: (typeof CHANCE_CARDS)[number]) => boolean
    ): number => {
      for (let i = 0; i < 600; i++) {
        const r = (i + 0.5) / 600;
        const picked = pickChanceCardByMode('classic', () => r, true, null, false, true);
        if (predicate(picked)) return r;
      }
      throw new Error('未找到匹配的奇遇卡 rng 值');
    };

    const chanceNode = MAP_NODES.find((n) => n.type === 'chance' && n.prev.length > 0)!;
    const prevNodeId = chanceNode.prev[0];

    // 5a) penalty_cash_percent 按队库人均折算
    const pctR = findRngForCard((c) => c.effect.kind === 'penalty_cash_percent');
    const pctCard = pickChanceCardByMode('classic', () => pctR, true, null, false, true);
    if (pctCard.effect.kind === 'penalty_cash_percent') {
      const pctEngine = new GameEngine(fixedRng([0.0, pctR]));
      state.teamWallets!.red = 5000;
      state.players[0].cash = 5000;
      state.players[1].cash = 5000;
      state.players[0].position = prevNodeId;
      state.currentPlayerIndex = 0;
      state.phase = 'WAIT_ROLL';
      state.pendingAction = null;
      pctEngine.applyAction(state, 'r1', { type: 'ROLL_DICE' });
      pctEngine.applyAction(state, 'r1', { type: 'CHANCE_DRAW' });
      pctEngine.applyAction(state, 'r1', { type: 'CHANCE_CONFIRM' });
      const expectedOwe = Math.max(
        pctCard.effect.minAmount ?? 150,
        Math.floor((2500 * pctCard.effect.percent) / 100)
      );
      expect(state.teamWallets?.red).toBe(5000 - expectedOwe);
      expect(state.players[1].cash).toBe(5000 - expectedOwe);
    }

    // 5b) each_player_gives_you 不向同队队友收钱，只向敌队在场对手收取
    const giveR = findRngForCard((c) => c.effect.kind === 'each_player_gives_you');
    const giveCard = pickChanceCardByMode('classic', () => giveR, true, null, false, true);
    if (giveCard.effect.kind === 'each_player_gives_you') {
      const giveEngine = new GameEngine(fixedRng([0.0, giveR]));
      state.teamWallets!.red = 5000;
      state.players[0].cash = 5000;
      state.players[1].cash = 5000;
      state.teamWallets!.blue = 4000;
      state.players[2].cash = 4000;
      state.players[3].cash = 4000;
      state.players[0].position = prevNodeId;
      state.currentPlayerIndex = 0;
      state.phase = 'WAIT_ROLL';
      state.pendingAction = null;
      giveEngine.applyAction(state, 'r1', { type: 'ROLL_DICE' });
      giveEngine.applyAction(state, 'r1', { type: 'CHANCE_DRAW' });
      giveEngine.applyAction(state, 'r1', { type: 'CHANCE_CONFIRM' });
      const expectedTotal = giveCard.effect.amount * 2;
      expect(state.teamWallets?.red).toBe(5000 + expectedTotal);
      expect(state.teamWallets?.blue).toBe(4000 - expectedTotal);
    }

    // 5c) redistribute_wealth (average_all) 按真实队库总额重分（总货币守恒，不翻倍）
    const avgR = findRngForCard(
      (c) => c.effect.kind === 'redistribute_wealth' && c.effect.mode === 'average_all'
    );
    const avgEngine = new GameEngine(fixedRng([0.0, avgR]));
    state.teamWallets!.red = 8000;
    state.players[0].cash = 8000;
    state.players[1].cash = 8000;
    state.teamWallets!.blue = 2000;
    state.players[2].cash = 2000;
    state.players[3].cash = 2000;
    state.players[0].position = prevNodeId;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    avgEngine.applyAction(state, 'r1', { type: 'ROLL_DICE' });
    avgEngine.applyAction(state, 'r1', { type: 'CHANCE_DRAW' });
    avgEngine.applyAction(state, 'r1', { type: 'CHANCE_CONFIRM' });
    expect((state.teamWallets?.red ?? 0) + (state.teamWallets?.blue ?? 0)).toBe(10000);
    expect(state.teamWallets?.red).toBe(5000);
    expect(state.teamWallets?.blue).toBe(5000);

    // 5d) redistribute_wealth (tax_richest_to_poor) 首富队捐款并只给敌队加一次
    const richR = findRngForCard(
      (c) => c.effect.kind === 'redistribute_wealth' && c.effect.mode === 'tax_richest_to_poor'
    );
    const richEngine = new GameEngine(fixedRng([0.0, richR]));
    state.teamWallets!.red = 8000;
    state.players[0].cash = 8000;
    state.players[1].cash = 8000;
    state.teamWallets!.blue = 2000;
    state.players[2].cash = 2000;
    state.players[3].cash = 2000;
    state.players[0].position = prevNodeId;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    richEngine.applyAction(state, 'r1', { type: 'ROLL_DICE' });
    richEngine.applyAction(state, 'r1', { type: 'CHANCE_DRAW' });
    richEngine.applyAction(state, 'r1', { type: 'CHANCE_CONFIRM' });
    // 红队人均 4000 * 0.3 = 1200 给蓝队，总额仍守恒为 10000
    expect(state.teamWallets?.red).toBe(6800);
    expect(state.teamWallets?.blue).toBe(3200);

    // 5e) 联合金库共享集字：全额奖金入队库且保留多余重复字牌不被误清空
    const wordSet = WORD_SETS[0];
    const firstChar = wordSet.chars[0];
    const wordR = findRngForCard(
      (c) => c.effect.kind === 'collect_word' && c.effect.setId === wordSet.id
    );
    const wordEngine = new GameEngine(fixedRng([0.0, wordR]));
    state.teamWallets!.red = 3000;
    state.players[0].cash = 3000;
    state.players[1].cash = 3000;
    // r1 持有除最后一个字以外的字牌 + 一张重复的首字；r2 空，合集触发时多余首字应保留
    state.players[0].wordProgress[wordSet.id] = [...wordSet.chars.slice(0, -1), firstChar];
    state.players[1].wordProgress[wordSet.id] = [];
    const r1WordSetsBefore = state.players[0].completedWordSets;
    const r2WordSetsBefore = state.players[1].completedWordSets;
    state.players[0].position = prevNodeId;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    wordEngine.applyAction(state, 'r1', { type: 'ROLL_DICE' });
    wordEngine.applyAction(state, 'r1', { type: 'CHANCE_DRAW' });
    wordEngine.applyAction(state, 'r1', { type: 'CHANCE_CONFIRM' });
    expect(state.teamWallets?.red).toBe(3000 + wordSet.reward);
    expect(state.players[0].cash).toBe(3000 + wordSet.reward);
    expect(state.players[1].cash).toBe(3000 + wordSet.reward);
    expect(state.players[0].completedWordSets).toBe(r1WordSetsBefore + 1);
    expect(state.players[1].completedWordSets).toBe(r2WordSetsBefore + 1);
    expect(state.players[0].wordProgress[wordSet.id]).toEqual([firstChar]);

    // 6) 队库耗尽后当前欠债人个人破产：队库归零、队友继续赚金进队库，再付金复活（联合金库实扣 1000）
    state.teamWallets!.red = 100;
    state.players[0].cash = 100;
    state.players[1].cash = 100;
    state.players[0].animals = [];
    state.players[0].ridingAnimalId = null;
    state.board['seg_forest_2'].animalId = 'm_elephant';
    state.board['seg_forest_2'].ownerId = 'b1';
    state.players[2].animals = [
      { instanceId: 'b1_ele', animalId: 'm_elephant', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    state.players[0].position = 'seg_forest_1';
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'r1', { type: 'ROLL_DICE' });
    expect(state.phase).toBe('DEBT_SETTLE');
    engine.applyAction(state, 'r1', { type: 'DEBT_DECLARE_BANKRUPT' });
    expect(state.players[0].bankrupt).toBe(true);
    expect(state.players[0].cash).toBe(0);
    expect(state.players[1].bankrupt).toBe(false);
    expect(state.teamWallets?.red).toBe(0);
    expect(state.players[1].cash).toBe(0);

    // 队友 r2 经/停起点赚金后，复活破产的 r1（联合金库下直接实扣 TEAM_SHARED_WALLET_REVIVE_COST，不再额外发 800 启动金）
    state.teamWallets!.red = TEAM_SHARED_WALLET_REVIVE_COST - 100;
    state.players[1].cash = TEAM_SHARED_WALLET_REVIVE_COST - 100;
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    expect(() => engine.applyAction(state, 'r2', { type: 'TEAM_REVIVE_ALLY' })).toThrow();

    state.teamWallets!.red = 2000;
    state.players[1].cash = 2000;
    engine.applyAction(state, 'r2', { type: 'TEAM_REVIVE_ALLY' });
    const expectedAfterRevive = 2000 - TEAM_SHARED_WALLET_REVIVE_COST;
    expect(state.players[0].bankrupt).toBe(false);
    expect(state.teamWallets?.red).toBe(expectedAfterRevive);
    expect(state.players[0].cash).toBe(expectedAfterRevive);
    expect(state.players[1].cash).toBe(expectedAfterRevive);

    // 7) 终局/限时积分排名总资产精确等于单份队库 + 动物价值，不翻倍
    state.teamWallets!.red = 4001;
    state.players[0].cash = 4001;
    state.players[1].cash = 4001;
    state.teamWallets!.blue = 3000;
    state.players[2].cash = 3000;
    state.players[3].cash = 3000;
    state.round = 10;
    state.config.maxRounds = 10;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    const rankEngine = new GameEngine(fixedRng([0.99]));
    // 推进到回合末触发限时结算
    const finishState = (rankEngine as unknown as { finishByRoundLimit(s: typeof state): typeof state }).finishByRoundLimit(
      state
    );
    expect(finishState.phase).toBe('GAME_OVER');
    const grouped = groupRankingsByTeam(finishState.rankings ?? []);
    const redGroup = grouped.find((g) => g.teamId === 'red');
    const blueGroup = grouped.find((g) => g.teamId === 'blue');
    expect(redGroup?.totalCash).toBe(4001);
    expect(blueGroup?.totalCash).toBe(3000);
    expect(redGroup?.totalAssets).toBe(4001 + (redGroup?.totalAnimalValue ?? 0));
    expect(blueGroup?.totalAssets).toBe(3000 + (blueGroup?.totalAnimalValue ?? 0));
  });

  it('军师策士加强：开局必送无懈、起点不再补牌、第4轮起每4轮智能补牌（满4张待命）及自己挡刀反抽', () => {
    const engine = new GameEngine(() => 0.0); // 掷骰1点
    const state = engine.createInitialGameState('r_strategist_buff', make2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      crossStartLoop: false,
      teamMode: 'fixed_2v2',
      teamRoles: true,
      strategyCards: true,
      startingCash: 3000,
    });
    pickRoleForTest(engine, state, 'p1', 'strategist');
    pickRoleForTest(engine, state, 'p2', 'tycoon');
    pickRoleForTest(engine, state, 'p3', 'vanguard');
    pickRoleForTest(engine, state, 'p4', 'scout');

    const p1 = state.players[0];
    const p3 = state.players[2];
    const p4 = state.players[3];
    expect(p1.strategyCards).toEqual(['nullify']);
    expect(p1.strategistSupplyReadyRound).toBe(STRATEGIST_FIRST_SUPPLY_ROUND);

    // 1) 保自己打出无懈可击，也能反抽 1 张且不发放替队友挡刀赏金
    p3.strategyCards = ['freeze_turn'];
    const p1CashBeforeSelf = p1.cash;
    state.currentPlayerIndex = 2;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'p3', {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'freeze_turn',
      targetPlayerId: 'p1',
    });
    expect(state.phase).toBe('COUNTER_OFFER');
    engine.applyAction(state, 'p1', { type: 'COUNTER_RESPONSE', nullify: true });
    expect(p1.strategyCards?.length).toBe(1);
    expect(p1.cash).toBe(p1CashBeforeSelf);

    // 2) 停靠自家起点不再补抽策略卡（即使手牌 <= 1 张）
    const allNodes = state.mapNodes ?? MAP_NODES;
    const prevToCorner = allNodes.find((n) => n.next.includes(p1.homeCornerId))!;
    p1.strategyCards = ['odd_dice'];
    p1.position = prevToCorner.id;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(p1.position).toBe(p1.homeCornerId);
    expect(p1.strategyCards).toEqual(['odd_dice']);

    // 3) 第 4 轮起每 4 大轮回合开始自动补牌：
    // 3a) 轮到 p1（round=4）手中无【无懈可击】时，必补 1 张【无懈可击】，并进入下个 4 轮冷却
    const prevToP4Corner = allNodes.find((n) => n.next.includes(p4.homeCornerId))!;
    const advanceFromP4ToP1 = (targetRoundBeforeWrap: number) => {
      p4.position = prevToP4Corner.id;
      p4.jailTurnsLeft = 0;
      state.round = targetRoundBeforeWrap;
      state.currentPlayerIndex = 3;
      state.phase = 'WAIT_ROLL';
      state.pendingAction = null;
      engine.applyAction(state, 'p4', { type: 'ROLL_DICE' });
    };

    p1.strategyCards = ['odd_dice'];
    advanceFromP4ToP1(3); // p4 走完 wrap 到 p1，state.round 变为 4
    expect(state.round).toBe(4);
    expect(state.currentPlayerIndex).toBe(0);
    expect(p1.strategyCards).toEqual(['odd_dice', 'nullify']);
    expect(p1.strategistSupplyReadyRound).toBe(4 + STRATEGIST_SUPPLY_COOLDOWN);

    // 3b) 第 8 轮（round=8）手中已有【无懈可击】且未满 4 张时，自动补抽 1 张随机策略卡，冷却至第 12 轮
    advanceFromP4ToP1(7);
    expect(state.round).toBe(8);
    expect(p1.strategyCards?.length).toBe(3);
    expect(p1.strategistSupplyReadyRound).toBe(8 + STRATEGIST_SUPPLY_COOLDOWN);

    // 3c) 第 12 轮（round=12）手牌已满 4/4 张时：不补牌也不补金币，保持就绪待命（strategistSupplyReadyRound 仍为 12）
    p1.strategyCards = ['nullify', 'odd_dice', 'even_dice', 'power_rage'];
    const p1CashBeforeFull = p1.cash;
    advanceFromP4ToP1(11);
    expect(state.round).toBe(12);
    expect(p1.strategyCards?.length).toBe(4);
    expect(p1.cash).toBe(p1CashBeforeFull);
    expect(p1.strategistSupplyReadyRound).toBe(12);

    // 打掉 1 张手牌腾出空位后，下次轮到自己回合（第 13 轮）立即补领并重新进入 +4 轮冷却（第 17 轮）
    p1.strategyCards = ['odd_dice', 'even_dice', 'power_rage'];
    advanceFromP4ToP1(12);
    expect(state.round).toBe(13);
    expect(p1.strategyCards?.length).toBe(4);
    expect(p1.strategyCards).toContain('nullify');
    expect(p1.strategistSupplyReadyRound).toBe(13 + STRATEGIST_SUPPLY_COOLDOWN);

    // 4) 未开策略卡时，军师策士不可出现在可选职业池且直接选择报错拦截
    const noCardState = engine.createInitialGameState('r_strategist_nocard', make2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      teamMode: 'fixed_2v2',
      teamRoles: true,
      strategyCards: false,
      startingCash: 3000,
    });
    expect(noCardState.pendingAction?.type).toBe('TEAM_ROLE_PICK');
    if (noCardState.pendingAction?.type === 'TEAM_ROLE_PICK') {
      expect(noCardState.pendingAction.availableRoles).not.toContain('strategist');
    }
    expect(() =>
      engine.applyAction(noCardState, 'p1', { type: 'PICK_TEAM_ROLE', roleId: 'strategist' })
    ).toThrow();
  });

  it('锦囊信使：未开策略卡不可选、开策略卡开局赠牌、军令传策与运筹重铸冷却 3 轮及 AI 决策', () => {
    const engine = new GameEngine(() => 0.0);
    // 1) 未开策略卡时不可选 courier
    const noCardState = engine.createInitialGameState('r_courier_locked', make2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      teamMode: 'fixed_2v2',
      teamRoles: true,
      strategyCards: false,
    });
    expect(noCardState.pendingAction?.type).toBe('TEAM_ROLE_PICK');
    if (noCardState.pendingAction?.type === 'TEAM_ROLE_PICK') {
      expect(noCardState.pendingAction.availableRoles).not.toContain('courier');
    }
    expect(() =>
      engine.applyAction(noCardState, 'p1', { type: 'PICK_TEAM_ROLE', roleId: 'courier' })
    ).toThrow();

    // 2) 开启策略卡后开局赠 1 张随机卡，并可发动【军令传策】和【运筹重铸】
    const state = engine.createInitialGameState('r_courier_ok', make2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      teamMode: 'fixed_2v2',
      teamRoles: true,
      strategyCards: true,
    });
    pickRoleForTest(engine, state, 'p1', 'courier');
    pickRoleForTest(engine, state, 'p2', 'vanguard');
    pickRoleForTest(engine, state, 'p3', 'guardian');
    pickRoleForTest(engine, state, 'p4', 'tycoon');

    const courier = state.players[0];
    const ally = state.players[1];
    expect(courier.strategyCards?.length).toBe(1);
    expect(courier.courierSkillReadyRound).toBe(1);

    // 2a) 军令传策：传 1 张给队友并自己补抽 1 张，不占本回合使用策略卡次数
    courier.strategyCards = ['power_rage', 'odd_dice'];
    ally.strategyCards = ['nullify'];
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'p1', {
      type: 'TEAM_COURIER_SKILL',
      mode: 'transfer',
      cardIndex: 0,
      targetPlayerId: 'p2',
    });
    expect(ally.strategyCards).toEqual(['nullify', 'power_rage']);
    expect(courier.strategyCards?.length).toBe(2);
    expect(courier.usedStrategyCardThisTurn).toBe(false);
    expect(courier.courierSkillReadyRound).toBe(1 + TEAM_COURIER_SKILL_COOLDOWN);

    // 冷却中不可再发动
    expect(() =>
      engine.applyAction(state, 'p1', {
        type: 'TEAM_COURIER_SKILL',
        mode: 'recast',
        cardIndex: 0,
      })
    ).toThrow();

    // 2b) 队友满手牌时不可传牌
    state.round = 1 + TEAM_COURIER_SKILL_COOLDOWN;
    ally.strategyCards = ['nullify', 'power_rage', 'odd_dice'];
    expect(() =>
      engine.applyAction(state, 'p1', {
        type: 'TEAM_COURIER_SKILL',
        mode: 'transfer',
        cardIndex: 0,
        targetPlayerId: 'p2',
      })
    ).toThrow();

    // 2c) 运筹重铸（未满上限）：弃置原卡并重抽 2 张不同新卡，直接留存 2 张，进入 3 轮冷却
    courier.strategyCards = ['odd_dice'];
    engine.applyAction(state, 'p1', {
      type: 'TEAM_COURIER_SKILL',
      mode: 'recast',
      cardIndex: 0,
    });
    expect(state.phase).toBe('WAIT_ROLL');
    expect(courier.strategyCards?.length).toBe(2);
    expect(courier.strategyCards).not.toContain('odd_dice');
    expect(new Set(courier.strategyCards).size).toBe(2);
    expect(courier.courierSkillReadyRound).toBe(1 + TEAM_COURIER_SKILL_COOLDOWN * 2);

    // 2c-2) 运筹重铸（3/3 满上限 1 换 2）：进入 4 选 3 自选丢弃阶段，且支持直接丢弃原有旧牌而非仅限新牌
    state.round = 1 + TEAM_COURIER_SKILL_COOLDOWN * 2;
    courier.strategyCards = ['odd_dice', 'even_dice', 'power_rage'];
    const recastOverflowState = engine.applyAction(state, 'p1', {
      type: 'TEAM_COURIER_SKILL',
      mode: 'recast',
      cardIndex: 0,
    });
    expect(recastOverflowState.phase).toBe('TEAM_COURIER_RECAST_DISCARD');
    expect(recastOverflowState.pendingAction?.type).toBe('TEAM_COURIER_RECAST_DISCARD');
    if (recastOverflowState.pendingAction?.type === 'TEAM_COURIER_RECAST_DISCARD') {
      expect(recastOverflowState.pendingAction.keptCards).toEqual(['even_dice', 'power_rage']);
      expect(recastOverflowState.pendingAction.drawnCards).toHaveLength(2);
      expect(recastOverflowState.pendingAction.drawnCards).not.toContain('odd_dice');
      expect(recastOverflowState.pendingAction.candidateCards).toHaveLength(4);
      const expectedRemaining = [
        'power_rage',
        ...recastOverflowState.pendingAction.drawnCards,
      ];
      // 选择丢弃下标 0 的原有旧牌 'even_dice'
      const afterDiscardState = engine.applyAction(recastOverflowState, 'p1', {
        type: 'TEAM_COURIER_RECAST_DISCARD',
        discardIndex: 0,
      });
      expect(afterDiscardState.phase).toBe('WAIT_ROLL');
      expect(afterDiscardState.pendingAction).toBeNull();
      expect(courier.strategyCards).toEqual(expectedRemaining);
    }

    // 2d) AI 决策可顺利选择传递对象并执行不抛错，且队友满牌时 AI 可自动重铸并在溢出阶段自选丢弃
    const ai = new AIController();
    courier.isAI = true;
    state.round = 20;
    ally.strategyCards = [];
    courier.strategyCards = ['power_rage'];
    const aiAction = ai.decideAction(state);
    expect(aiAction).toEqual({
      type: 'TEAM_COURIER_SKILL',
      mode: 'transfer',
      cardIndex: 0,
      targetPlayerId: 'p2',
    });
    expect(() => engine.applyAction(state, 'p1', aiAction!)).not.toThrow();

    state.round = 30;
    ally.strategyCards = ['nullify', 'power_rage', 'toll_boost'];
    courier.strategyCards = ['odd_dice', 'even_dice', 'remote_dice'];
    const aiRecastAction = ai.decideAction(state);
    expect(aiRecastAction?.type).toBe('TEAM_COURIER_SKILL');
    if (aiRecastAction?.type === 'TEAM_COURIER_SKILL') {
      expect(aiRecastAction.mode).toBe('recast');
    }
    engine.applyAction(state, 'p1', aiRecastAction!);
    expect(state.phase).toBe('TEAM_COURIER_RECAST_DISCARD');
    const aiDiscardAction = ai.decideAction(state);
    expect(aiDiscardAction?.type).toBe('TEAM_COURIER_RECAST_DISCARD');
    engine.applyAction(state, 'p1', aiDiscardAction!);
    expect(state.phase).toBe('WAIT_ROLL');
    expect(courier.strategyCards?.length).toBe(3);
  });

  it('固定组队职业选择每次随机抽 6 个，并确保剔除同队队友已选职业', () => {
    const engine = new GameEngine(() => 0.37);
    const state = engine.createInitialGameState('r_role_pool_6', make2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      teamMode: 'fixed_2v2',
      teamRoles: true,
      strategyCards: true,
    });
    expect(TEAM_ROLE_PICK_POOL_SIZE).toBe(6);
    expect(state.pendingAction?.type).toBe('TEAM_ROLE_PICK');
    if (state.pendingAction?.type !== 'TEAM_ROLE_PICK') return;
    expect(state.pendingAction.availableRoles.length).toBe(6);
    expect(new Set(state.pendingAction.availableRoles).size).toBe(6);

    const p1Picked = state.pendingAction.availableRoles[0];
    engine.applyAction(state, 'p1', { type: 'PICK_TEAM_ROLE', roleId: p1Picked });
    expect(state.pendingAction?.type).toBe('TEAM_ROLE_PICK');
    if (state.pendingAction?.type !== 'TEAM_ROLE_PICK') return;
    expect(state.pendingAction.takenRoles).toEqual([p1Picked]);
    expect(state.pendingAction.availableRoles.length).toBe(6);
    expect(state.pendingAction.availableRoles).not.toContain(p1Picked);

    // 未开策略卡（总池 7 个不含 courier 与 strategist）同样稳定抽 6 个且剔除队友已选
    const noCardState = engine.createInitialGameState('r_role_pool_6_nocard', make2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      teamMode: 'fixed_2v2',
      teamRoles: true,
      strategyCards: false,
    });
    expect(noCardState.pendingAction?.type).toBe('TEAM_ROLE_PICK');
    if (noCardState.pendingAction?.type !== 'TEAM_ROLE_PICK') return;
    expect(noCardState.pendingAction.availableRoles.length).toBe(6);
    expect(noCardState.pendingAction.availableRoles).not.toContain('courier');
    expect(noCardState.pendingAction.availableRoles).not.toContain('strategist');
    const p1NoCardPicked = noCardState.pendingAction.availableRoles[0];
    engine.applyAction(noCardState, 'p1', { type: 'PICK_TEAM_ROLE', roleId: p1NoCardPicked });
    if (noCardState.pendingAction?.type !== 'TEAM_ROLE_PICK') return;
    expect(noCardState.pendingAction.availableRoles.length).toBe(6);
    expect(noCardState.pendingAction.availableRoles).not.toContain(p1NoCardPicked);
    expect(noCardState.pendingAction.availableRoles).not.toContain('courier');
    expect(noCardState.pendingAction.availableRoles).not.toContain('strategist');
  });

  it('机关巧匠：3轮冷却、迟滞绊马双骰取小与疾风抵消、拆台掩护路费-25%顶减150及2B赏金+50金与1轮过期', () => {
    // 骰序列按序返回 1 点与 6 点（0.0 -> 1点，0.9 -> 6点）
    const engine = new GameEngine(fixedRng([0.0, 0.9]));
    const state = engine.createInitialGameState('r_tinker_all', make2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      crossStartLoop: false,
      teamMode: 'fixed_2v2',
      teamRoles: true,
      startingCash: 4000,
    });
    pickRoleForTest(engine, state, 'p1', 'tinker');
    pickRoleForTest(engine, state, 'p2', 'vanguard');
    pickRoleForTest(engine, state, 'p3', 'scout');
    pickRoleForTest(engine, state, 'p4', 'guardian');

    const p1 = state.players[0]; // 红队机关巧匠
    const p2 = state.players[1]; // 红队队友
    const p3 = state.players[2]; // 蓝队疾风斥候
    const p4 = state.players[3]; // 蓝队
    expect(p1.tinkerSkillReadyRound).toBe(1);

    // 1) p1 发动【迟滞绊马】针对 p3，冷却 3 轮，不可再发也不可选队友
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    expect(() =>
      engine.applyAction(state, 'p1', { type: 'TEAM_TINKER_SKILL', mode: 'slow', targetPlayerId: 'p2' })
    ).toThrow();
    engine.applyAction(state, 'p1', { type: 'TEAM_TINKER_SKILL', mode: 'slow', targetPlayerId: 'p3' });
    expect(p3.tinkerSlowByPlayerId).toBe('p1');
    expect(p1.tinkerSkillReadyRound).toBe(1 + TEAM_TINKER_SKILL_COOLDOWN);
    expect(() =>
      engine.applyAction(state, 'p1', { type: 'TEAM_TINKER_SKILL', mode: 'sabotage', targetPlayerId: 'p4' })
    ).toThrow();

    // 1a) p3 本身没有疾风神行，掷骰双骰(1, 6)取小=1，且 p1 获得 2B 赏金 +50 金
    const p1CashBeforeSlow = p1.cash;
    p3.position = 'seg_forest_1';
    state.currentPlayerIndex = 2;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'p3', { type: 'ROLL_DICE' });
    expect(p3.tinkerSlowByPlayerId).toBeUndefined();
    expect(state.lastStep?.diceValues?.length).toBe(2);
    expect(state.lastStep?.diceValues).toContain(1);
    expect(state.lastStep?.diceValues).toContain(6);
    expect(state.lastStep?.diceValue).toBe(1);
    expect(p1.cash).toBe(p1CashBeforeSlow + TINKER_BOUNTY_CASH);

    // 1b) 疾风神行与迟滞绊马同时存在时互相抵消变单骰，且同样发 +50 赏金
    state.round = 1 + TEAM_TINKER_SKILL_COOLDOWN;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'p1', { type: 'TEAM_TINKER_SKILL', mode: 'slow', targetPlayerId: 'p3' });
    p3.scoutDiceBoost = true;
    const p1CashBeforeCancel = p1.cash;
    p3.position = 'seg_forest_1';
    state.currentPlayerIndex = 2;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'p3', { type: 'ROLL_DICE' });
    expect(p3.scoutDiceBoost).toBe(false);
    expect(p3.tinkerSlowByPlayerId).toBeUndefined();
    expect(state.lastStep?.diceValues?.length).toBe(1);
    expect(p1.cash).toBe(p1CashBeforeCancel + TINKER_BOUNTY_CASH);

    // 2) p1 发动【拆台掩护】针对 p3（p3 拥有非洲象防 1200 -> 25% 为 300 封顶减 150），红队队友 p2 踩中少付 150 且 p1 获 +50 金赏金
    state.round = 1 + TEAM_TINKER_SKILL_COOLDOWN * 2;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'p1', { type: 'TEAM_TINKER_SKILL', mode: 'sabotage', targetPlayerId: 'p3' });
    expect(p3.tinkerTollSabotage?.casterId).toBe('p1');

    state.board['seg_forest_2'].animalId = 'm_elephant';
    state.board['seg_forest_2'].ownerId = 'p3';
    p3.animals = [
      { instanceId: 'ele_p3', animalId: 'm_elephant', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    p2.position = 'seg_forest_1';
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    const singleRollEngine = new GameEngine(() => 0.0); // 1点
    const p2CashBefore = p2.cash;
    const p1CashBeforeSab = p1.cash;
    singleRollEngine.applyAction(state, 'p2', { type: 'ROLL_DICE' });
    const fullEleToll = calcEffectiveAnimalToll(getAnimalDef('m_elephant').defense, 0, state.config).totalToll;
    expect(p2.cash).toBe(p2CashBefore - (fullEleToll - 150));
    expect(p1.cash).toBe(p1CashBeforeSab + TINKER_BOUNTY_CASH);

    // 3) 轮转经过一个完整回合回到 p1 时，p3 身上的【拆台掩护】自动过期清除
    // 当前 p2 结束回合 -> p3 -> p4 -> p1
    p3.position = 'seg_forest_1';
    p4.position = 'seg_forest_1';
    state.phase = 'WAIT_ROLL';
    singleRollEngine.applyAction(state, 'p3', { type: 'ROLL_DICE' });
    expect(p3.tinkerTollSabotage).toBeDefined();
    singleRollEngine.applyAction(state, 'p4', { type: 'ROLL_DICE' });
    expect(p3.tinkerTollSabotage).toBeUndefined();

    // 4) AI 决策支持机关巧匠自动施放干扰
    const ai = new AIController();
    p1.isAI = true;
    state.round = 30;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    const aiAction = ai.decideAction(state);
    expect(aiAction?.type).toBe('TEAM_TINKER_SKILL');
    expect(() => singleRollEngine.applyAction(state, 'p1', aiAction!)).not.toThrow();
  });

  it('占星祭司：决斗-60攻、踩棋盘五色星队友+40金、星轨微调4轮冷却与±1步及AI决策', () => {
    const engine = new GameEngine(() => 0.0); // 掷骰1点
    const state = engine.createInitialGameState('r_astrologer_all', make2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      crossStartLoop: false,
      teamMode: 'fixed_2v2',
      teamRoles: true,
      startingCash: 3000,
    });
    pickRoleForTest(engine, state, 'p1', 'astrologer');
    pickRoleForTest(engine, state, 'p2', 'vanguard');
    pickRoleForTest(engine, state, 'p3', 'tycoon');
    pickRoleForTest(engine, state, 'p4', 'guardian');

    const astro = state.players[0];
    const ally = state.players[1];
    expect(astro.astrologerSkillReadyRound).toBe(1);
    expect(TEAM_ASTROLOGER_SKILL_COOLDOWN).toBe(4);
    expect(ASTROLOGER_DUEL_ATK_PENALTY).toBe(-60);

    // 1) 决斗战力 -60
    const mount = {
      instanceId: 'wolf_astro',
      animalId: 'm_wolf',
      tileId: 'seg_forest_2',
      bonusAttack: 0,
      acquiredRound: 1,
    };
    astro.animals = [mount];
    astro.ridingAnimalId = 'wolf_astro';
    expect(engine.getEffectiveAnimalPower(mount, astro, null, 'attacker', state.config)).toBe(
      getAnimalDef('m_wolf').attack - 60
    );

    // 2) 踩棋盘五色星格：队友 +40 金
    const greenStar = MAP_NODES.find((n) => n.type === 'star' && n.starColor === 'green')!;
    const prevToGreen = MAP_NODES.find((n) => n.next.length === 1 && n.next[0] === greenStar.id)!;
    astro.position = prevToGreen.id;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    const allyCashBeforeStar = ally.cash;
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(ally.cash).toBe(allyCashBeforeStar + ASTROLOGER_STAR_ALLY_CASH);

    // 3) 主动技【星轨微调】冷却 4 轮 + 策略卡修正不消耗 + 掷出1点仅提供(0/+1)选+1走2步
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, 'p1', { type: 'TEAM_ASTROLOGER_SKILL', targetPlayerId: 'p1' });
    expect(astro.astrologerStepAdjust).toBe(true);
    expect(astro.astrologerSkillReadyRound).toBe(1 + TEAM_ASTROLOGER_SKILL_COOLDOWN);
    expect(() =>
      engine.applyAction(state, 'p1', { type: 'TEAM_ASTROLOGER_SKILL', targetPlayerId: 'p2' })
    ).toThrow();

    // 若挂了双骰策略卡，不消耗 astrologerStepAdjust
    astro.pendingRollModifier = { kind: 'double_dice' };
    astro.position = 'seg_forest_1';
    engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(astro.astrologerStepAdjust).toBe(true);

    // 普通掷骰(1点)进入 ASTROLOGER_STEP_CHOICE，1点时仅有 delta=0 与 delta=+1
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    astro.position = 'seg_forest_1';
    const afterRollOne = engine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(afterRollOne.phase).toBe('ASTROLOGER_STEP_CHOICE');
    expect(afterRollOne.pendingAction?.type).toBe('ASTROLOGER_STEP_CHOICE');
    expect(getPendingActorId(afterRollOne)).toBe('p1');
    if (afterRollOne.pendingAction?.type === 'ASTROLOGER_STEP_CHOICE') {
      expect(afterRollOne.pendingAction.options.map((o) => o.delta)).toEqual([0, 1]);
    }
    const targetAfterTwo = getMapNodeFromList(state, 'seg_forest_1', 2);
    // 选 +1 步，实际前进 2 步（跳过无主买兽或触发对应落点）
    engine.applyAction(state, 'p1', { type: 'ASTROLOGER_STEP_DECISION', delta: 1 });
    expect(astro.position).toBe(targetAfterTwo);
    expect(astro.astrologerStepAdjust).toBe(false);

    // 4) AI 自动在 WAIT_ROLL 施放与在 ASTROLOGER_STEP_CHOICE 做抉择
    const ai = new AIController();
    astro.isAI = true;
    state.round = 20;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    const castAction = ai.decideAction(state);
    expect(castAction?.type).toBe('TEAM_ASTROLOGER_SKILL');
    engine.applyAction(state, 'p1', castAction!);
    const rollFourEngine = new GameEngine(() => 0.6); // 4点 -> 有 -1 / 0 / +1
    astro.position = 'seg_forest_1';
    const afterRollFour = rollFourEngine.applyAction(state, 'p1', { type: 'ROLL_DICE' });
    expect(afterRollFour.phase).toBe('ASTROLOGER_STEP_CHOICE');
    if (afterRollFour.pendingAction?.type === 'ASTROLOGER_STEP_CHOICE') {
      expect(afterRollFour.pendingAction.options.map((o) => o.delta)).toEqual([-1, 0, 1]);
    }
    const stepAiAction = ai.decideAction(state);
    expect(stepAiAction?.type).toBe('ASTROLOGER_STEP_DECISION');
    expect(() => rollFourEngine.applyAction(state, 'p1', stepAiAction!)).not.toThrow();
  });
});

function getMapNodeFromList(state: GameState, startId: string, steps: number): string {
  const nodes = state.mapNodes ?? MAP_NODES;
  let cur = startId;
  for (let i = 0; i < steps; i++) {
    const n = nodes.find((item) => item.id === cur)!;
    cur = n.next[0];
  }
  return cur;
}

describe('固定组队羁绊能量槽与合体技 (teamBondUltimate)', () => {
  const makeBond2v2Slots = (): LobbyPlayerSlot[] => [
    {
      id: 'p1',
      name: '蓝一',
      avatarEmoji: '🦊',
      color: '#3B82F6',
      teamId: 'blue',
      isAI: false,
      isLocalHuman: true,
      socketId: null,
      ready: true,
      connected: true,
    },
    {
      id: 'p2',
      name: '蓝二',
      avatarEmoji: '🐼',
      color: '#3B82F6',
      teamId: 'blue',
      isAI: false,
      isLocalHuman: true,
      socketId: null,
      ready: true,
      connected: true,
    },
    {
      id: 'p3',
      name: '红一',
      avatarEmoji: '🦁',
      color: '#EF4444',
      teamId: 'red',
      isAI: false,
      isLocalHuman: true,
      socketId: null,
      ready: true,
      connected: true,
    },
    {
      id: 'p4',
      name: '红二',
      avatarEmoji: '🐯',
      color: '#EF4444',
      teamId: 'red',
      isAI: false,
      isLocalHuman: true,
      socketId: null,
      ready: true,
      connected: true,
    },
  ];

  it('sanitizeGameConfig：个人混战强制关闭 teamBondUltimate，固定组队允许开启', () => {
    const ffaCfg = sanitizeGameConfig({ teamMode: 'ffa', teamBondUltimate: true });
    expect(ffaCfg.teamBondUltimate).toBe(false);

    const teamCfg = sanitizeGameConfig({ teamMode: 'fixed_2v2', teamBondUltimate: true });
    expect(teamCfg.teamBondUltimate).toBe(true);
  });

  it('充能防刷与冷却：互踩+15(每轮每人限1次)、补给站特训+5、单轮常规上限60、复活+40破上限、释放后冷却1轮', () => {
    const engine = new GameEngine(() => 0.0); // 掷骰1点
    const state = engine.createInitialGameState('r_bond_charge', makeBond2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      crossStartLoop: false,
      teamMode: 'fixed_2v2',
      teamBondUltimate: true,
      strategyCards: true,
      teamAllyStation: true,
      teamReviveOrGhost: true,
      startingCash: 4000,
    });
    const [p1, p2, p3, p4] = state.players;
    expect(state.teamBondStates?.blue?.energy).toBe(0);
    expect(state.teamBondStates?.red?.energy).toBe(0);

    // 将 seg_forest_1 后一格设为队友 p2 的动物，p1 踩入触发互踩(+15)与友军补给站特训(+5)
    const nextNodeId = getMapNodeFromList(state, 'seg_forest_1', 1);
    state.board[nextNodeId] = { nodeId: nextNodeId, animalId: 'm_wolf', ownerId: p2.id };
    p2.animals = [
      { instanceId: 'a_p2_1', animalId: 'm_wolf', tileId: nextNodeId, bonusAttack: 0, acquiredRound: 1 },
    ];
    p2.ridingAnimalId = 'a_p2_1';

    state.round = 2;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    p1.position = 'seg_forest_1';
    engine.applyAction(state, p1.id, { type: 'ROLL_DICE' });
    expect(state.phase).toBe('TEAM_ALLY_STATION');
    expect(state.teamBondStates?.blue?.energy).toBe(TEAM_BOND_GAIN_ALLY_TILE); // 15

    engine.applyAction(state, p1.id, { type: 'TEAM_ALLY_STATION_DECISION', choice: 'train' });
    expect(state.teamBondStates?.blue?.energy).toBe(
      TEAM_BOND_GAIN_ALLY_TILE + TEAM_BOND_GAIN_ALLY_STATION_EXTRA
    ); // 20

    // 同一大轮内 p1 再次踩中 p2 领地不再触发互踩充能
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    p1.position = 'seg_forest_1';
    engine.applyAction(state, p1.id, { type: 'ROLL_DICE' });
    expect(state.teamBondStates?.blue?.energy).toBe(20);
    engine.applyAction(state, p1.id, { type: 'TEAM_ALLY_STATION_DECISION', choice: 'supply' });
    expect(state.teamBondStates?.blue?.energy).toBe(20);

    // p2 同大轮内踩中 p1 领地可获 +15（20 -> 35）
    const p1TileNode = MAP_NODES.find((n) => n.type === 'animal' && n.id !== nextNodeId)!;
    const p1Tile = p1TileNode.id;
    const prevToP1Tile = MAP_NODES.find((n) => n.next.length === 1 && n.next[0] === p1Tile)!;
    state.board[p1Tile] = { nodeId: p1Tile, animalId: 'm_cat', ownerId: p1.id };
    p1.animals = [
      { instanceId: 'a_p1_1', animalId: 'm_cat', tileId: p1Tile, bonusAttack: 0, acquiredRound: 1 },
    ];
    p1.ridingAnimalId = 'a_p1_1';
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    p2.position = prevToP1Tile.id;
    engine.applyAction(state, p2.id, { type: 'ROLL_DICE' });
    expect(state.teamBondStates?.blue?.energy).toBe(35);
    engine.applyAction(state, p2.id, { type: 'TEAM_ALLY_STATION_DECISION', choice: 'supply' });

    // 本轮常规充能已 35（含 p2 补给站领取补给 +5 -> 40），单大轮上限 60；若本轮 p2 替 p1 代出无懈(+30)只再涨 20 到 60
    state.round = 2;
    p2.strategyCards = ['nullify'];
    p3.strategyCards = ['slow_curse'];
    p3.usedStrategyCardThisTurn = false;
    state.currentPlayerIndex = 2;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, p3.id, {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'slow_curse',
      targetPlayerId: p1.id,
    });
    expect(state.phase).toBe('COUNTER_OFFER');
    engine.applyAction(state, p2.id, { type: 'COUNTER_RESPONSE', nullify: true });
    expect(state.teamBondStates?.blue?.energy).toBe(TEAM_BOND_ROUND_GAIN_CAP); // 60

    // 付金复活队友(+40)绕过单大轮 60 上限 -> 60 + 40 = 100
    p2.bankrupt = true;
    p2.revivedCount = 0;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    p1.cash = 3000;
    engine.applyAction(state, p1.id, { type: 'TEAM_REVIVE_ALLY' });
    expect(state.teamBondStates?.blue?.energy).toBe(
      TEAM_BOND_ROUND_GAIN_CAP + TEAM_BOND_GAIN_REVIVE
    ); // 80

    // 进入第 3 轮，释放【领地分红】需先攒到 100；释放后进入 1 轮冷却（第 3 轮内不接收常规充能）
    state.teamBondStates!.blue!.energy = TEAM_BOND_MAX_ENERGY;
    state.round = 3;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, p1.id, { type: 'USE_TEAM_BOND_ULTIMATE', kind: 'dividend' });
    expect(state.teamBondStates?.blue?.energy).toBe(0);
    expect(state.teamBondStates?.blue?.cooldownUntilRound).toBe(4);

    // 冷却期内代出无懈(+30)被忽略
    p2.strategyCards = ['nullify'];
    p4.strategyCards = ['slow_curse'];
    p4.usedStrategyCardThisTurn = false;
    state.currentPlayerIndex = 3;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, p4.id, {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'slow_curse',
      targetPlayerId: p1.id,
    });
    engine.applyAction(state, p2.id, { type: 'COUNTER_RESPONSE', nullify: true });
    expect(state.teamBondStates?.blue?.energy).toBe(0);

    // 第 4 轮冷却结束恢复充能
    state.round = 4;
    p2.strategyCards = ['nullify'];
    p3.strategyCards = ['cash_raid'];
    p3.usedStrategyCardThisTurn = false;
    state.currentPlayerIndex = 2;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, p3.id, {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'cash_raid',
      targetPlayerId: p1.id,
    });
    engine.applyAction(state, p2.id, { type: 'COUNTER_RESPONSE', nullify: true });
    expect(state.teamBondStates?.blue?.energy).toBe(TEAM_BOND_GAIN_ALLY_NULLIFY); // 30
  });

  it('高光充能：0元保释+30、联合拼字+35 vs 单人+15、2v2参战+10/胜+10/对子+25', () => {
    const engine = new GameEngine(() => 0.0); // 掷骰恒 1 点（双方同为 1/1 必出对子）
    const state = engine.createInitialGameState('r_bond_highlights', makeBond2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      crossStartLoop: false,
      teamMode: 'fixed_2v2',
      teamBondUltimate: true,
      redStarDuelDice: true,
      startingCash: 3000,
    });
    const [p1, p2, p3, p4] = state.players;
    state.round = 2;

    // 1) 0 元免费保释队友 +30
    p1.jailTurnsLeft = 2;
    p2.jailFreeCards = 1;
    state.phase = 'JAIL_PASS_OFFER';
    state.pendingAction = {
      type: 'JAIL_PASS_OFFER',
      buyerId: p1.id,
      buyerName: p1.name,
      buyerEmoji: p1.avatarEmoji,
      sellerId: p2.id,
      sellerName: p2.name,
      sellerEmoji: p2.avatarEmoji,
      jailTurnsLeft: 2,
      sellerCardCount: 1,
      cardPrice: 0,
      isTeammate: true,
      declinedSellerIds: [],
    };
    engine.applyAction(state, p2.id, { type: 'JAIL_PASS_RESPONSE', accept: true });
    expect(state.teamBondStates?.blue?.energy).toBe(TEAM_BOND_GAIN_ALLY_BAIL); // 30

    // 2) 联合拼字成功（双方均有字牌贡献 -> +35）
    const colIdx = CHANCE_CARDS.findIndex((c) => c.id === 'c_col_12');
    const wordEngine = new GameEngine(fixedRng([0.01, (colIdx + 0.5) / CHANCE_CARDS.length, 0.01]));
    state.round = 3;
    state.teamBondStates!.blue!.energy = 0;
    p1.wordProgress = { set_forest_king: ['森', '林'] };
    p2.wordProgress = { set_forest_king: ['之'] };
    p1.position = 'seg_forest_2'; // 下一步为 seg_forest_3 (chance)
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    wordEngine.applyAction(state, p1.id, { type: 'ROLL_DICE' });
    expect(state.phase).toBe('CHANCE_DRAW');
    wordEngine.applyAction(state, p1.id, { type: 'CHANCE_DRAW' });
    expect(state.phase).toBe('CHANCE_DISPLAY');
    wordEngine.applyAction(state, p1.id, { type: 'CHANCE_CONFIRM' });
    expect(state.teamBondStates?.blue?.energy).toBe(TEAM_BOND_GAIN_WORD_COOP); // 35

    // 3) 单人独凑全套字牌（无队友贡献）-> +15
    state.round = 4;
    state.teamBondStates!.blue!.energy = 0;
    p1.wordProgress = { set_forest_king: ['森', '林', '之'] };
    p2.wordProgress = {};
    p1.position = 'seg_forest_2';
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    const wordEngineSolo = new GameEngine(fixedRng([0.01, (colIdx + 0.5) / CHANCE_CARDS.length, 0.01]));
    wordEngineSolo.applyAction(state, p1.id, { type: 'ROLL_DICE' });
    wordEngineSolo.applyAction(state, p1.id, { type: 'CHANCE_DRAW' });
    wordEngineSolo.applyAction(state, p1.id, { type: 'CHANCE_CONFIRM' });
    expect(state.teamBondStates?.blue?.energy).toBe(TEAM_BOND_GAIN_WORD_SOLO); // 15

    // 4) 2v2 红星拼点出对子：参战(+10) + 对子(+25) + 胜(+10) = 45（单轮上限截断至 40）
    state.round = 5;
    state.teamBondStates!.blue!.energy = 0;
    state.teamBondStates!.red!.energy = 0;
    const giveMount = (pl: typeof p1, animalId: string, tileId: string) => {
      pl.animals = [{ instanceId: `m_${pl.id}`, animalId, tileId, bonusAttack: 0, acquiredRound: 1 }];
      pl.ridingAnimalId = `m_${pl.id}`;
    };
    giveMount(p1, 'm_lion', 'seg_savanna_1'); // 600
    giveMount(p2, 'm_tiger', 'seg_forest_1'); // 700
    giveMount(p3, 'm_wolf', 'seg_forest_2'); // 300
    giveMount(p4, 'm_fox', 'seg_forest_3'); // 240

    const redStarNode = MAP_NODES.find((n) => n.type === 'star' && n.starColor === 'red')!;
    const prevToRed = MAP_NODES.find((n) => n.next.length === 1 && n.next[0] === redStarNode.id)!;
    p1.position = prevToRed.id;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    engine.applyAction(state, p1.id, { type: 'ROLL_DICE' });
    expect(state.phase).toBe('STAR_RED_TEAM_DUEL_ROLL');
    engine.applyAction(state, p1.id, { type: 'STAR_RED_DUEL_ROLL' });
    engine.applyAction(state, p2.id, { type: 'STAR_RED_DUEL_ROLL' });
    engine.applyAction(state, p3.id, { type: 'STAR_RED_DUEL_ROLL' });
    engine.applyAction(state, p4.id, { type: 'STAR_RED_DUEL_ROLL' });

    // 蓝队参战10+胜10+对子25=45（单轮上限 60 完整保留）；红队参战10+对子25=35
    expect(state.teamBondStates?.blue?.energy).toBe(
      TEAM_BOND_GAIN_DUEL_JOIN + TEAM_BOND_GAIN_DUEL_WIN + TEAM_BOND_GAIN_DUEL_PAIR
    ); // 45
    expect(state.teamBondStates?.red?.energy).toBe(
      TEAM_BOND_GAIN_DUEL_JOIN + TEAM_BOND_GAIN_DUEL_PAIR
    ); // 35
  });

  it('🔥 联合突袭：2v2 +200逆转胜并回到WAIT_ROLL、1v1残阵+120、败北返35%能量、禁锁防线敌队', () => {
    const engine = new GameEngine(() => 0.0);
    const state = engine.createInitialGameState('r_bond_assault', makeBond2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      crossStartLoop: false,
      teamMode: 'fixed_2v2',
      teamBondUltimate: true,
      redStarDuelDice: false,
      startingCash: 3000,
    });
    const [p1, p2, p3, p4] = state.players;
    const giveMount = (pl: typeof p1, animalId: string, tileId: string) => {
      pl.animals = [{ instanceId: `m_${pl.id}`, animalId, tileId, bonusAttack: 0, acquiredRound: 1 }];
      pl.ridingAnimalId = `m_${pl.id}`;
    };

    // 1) 2v2 战力：蓝队 320+150=470 vs 红队 400+150=550，开联合突袭 +200 -> 670 逆转胜！且回到 WAIT_ROLL
    giveMount(p1, 'm_cat', 'seg_forest_1'); // 320
    giveMount(p2, 'm_mouse', 'seg_forest_2'); // 150 (无非洲象)
    giveMount(p3, 'm_dog', 'seg_savanna_1'); // 400
    giveMount(p4, 'm_mouse', 'seg_savanna_2'); // 150 -> 蓝470 vs 红550
    state.round = 3;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.teamBondStates!.blue!.energy = TEAM_BOND_MAX_ENERGY;

    const afterAssault = engine.applyAction(state, p1.id, {
      type: 'USE_TEAM_BOND_ULTIMATE',
      kind: 'assault',
      targetTeamId: 'red',
    });
    expect(afterAssault.phase).toBe('WAIT_ROLL');
    expect(afterAssault.lastStep?.battleSummary?.winnerId).toBe(p1.id);
    expect(afterAssault.lastStep?.battleSummary?.teamBattle?.bondAssaultBonus).toBe(
      TEAM_BOND_ASSAULT_BONUS_2V2
    );
    // 关闭拼点直结时，publicBroadcast 应同时保留合体技全屏摘要与 3D 决斗结果摘要以支持前端串联播放
    expect(afterAssault.publicBroadcast?.teamBondUltimateSummary?.kind).toBe('assault');
    expect(afterAssault.publicBroadcast?.teamBondUltimateSummary?.targetTeamId).toBe('red');
    expect(afterAssault.publicBroadcast?.teamBondUltimateSummary?.assaultFormat).toBe('2v2');
    expect(afterAssault.publicBroadcast?.teamBondUltimateSummary?.assaultBonus).toBe(
      TEAM_BOND_ASSAULT_BONUS_2V2
    );
    expect(afterAssault.publicBroadcast?.battleSummary?.winnerId).toBe(p1.id);
    expect(p1.animals.length).toBe(2); // 夺走主将坐骑

    // 2) 若红队正开启【绝对防线】，不能锁定突袭
    state.teamBondStates!.red!.aegisActive = true;
    state.teamBondStates!.red!.aegisOwnerPlayerId = p3.id;
    state.round = 6;
    state.teamBondStates!.blue!.energy = TEAM_BOND_MAX_ENERGY;
    const cands = getTeamBondAssaultCandidates(state, 'blue');
    expect(cands[0].canTarget).toBe(false);
    expect(cands[0].isAegisProtected).toBe(true);
    expect(() =>
      engine.applyAction(state, p1.id, {
        type: 'USE_TEAM_BOND_ULTIMATE',
        kind: 'assault',
        targetTeamId: 'red',
      })
    ).toThrow();

    // 3) 1v1 残阵兜底(+120) 且战败返 35% 能量
    state.teamBondStates!.red!.aegisActive = false;
    p2.jailTurnsLeft = 2; // 蓝队仅 p1 在场，强制降为 1v1
    giveMount(p1, 'm_cat', 'seg_forest_1'); // 320 + 120 = 440
    giveMount(p3, 'm_wolf', 'seg_mountain_1'); // 700 -> 蓝队败北
    state.round = 8;
    state.teamBondStates!.blue!.energy = TEAM_BOND_MAX_ENERGY;
    const afterSingleFail = engine.applyAction(state, p1.id, {
      type: 'USE_TEAM_BOND_ULTIMATE',
      kind: 'assault',
      targetTeamId: 'red',
    });
    expect(afterSingleFail.lastStep?.battleSummary?.bondAssaultBonus).toBe(
      TEAM_BOND_ASSAULT_BONUS_1V1
    );
    expect(afterSingleFail.lastStep?.battleSummary?.attackerPower).toBe(
      getAnimalDef('m_cat').attack + TEAM_BOND_ASSAULT_BONUS_1V1
    );
    expect(afterSingleFail.lastStep?.battleSummary?.winnerId).toBe(p3.id);
    expect(afterSingleFail.teamBondStates?.blue?.energy).toBe(TEAM_BOND_ASSAULT_FAIL_REFUND); // 35
  });

  it('🛡️ 绝对防线：免敌方过路费(不耗护身符)、拦截策略/奇遇/巧匠、1轮到期解除及空防返30%能量', () => {
    const engine = new GameEngine(() => 0.0); // 掷骰1点
    const state = engine.createInitialGameState('r_bond_aegis', makeBond2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      crossStartLoop: false,
      teamMode: 'fixed_2v2',
      teamBondUltimate: true,
      strategyCards: true,
      teamRoles: true,
      startingCash: 3000,
    });
    pickRoleForTest(engine, state, 'p1', 'vanguard');
    pickRoleForTest(engine, state, 'p2', 'guardian');
    pickRoleForTest(engine, state, 'p3', 'tinker');
    pickRoleForTest(engine, state, 'p4', 'tycoon');

    const [p1, p2, p3, p4] = state.players;
    state.round = 2;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.teamBondStates!.blue!.energy = TEAM_BOND_MAX_ENERGY;

    // p1 展开【绝对防线】
    engine.applyAction(state, p1.id, { type: 'USE_TEAM_BOND_ULTIMATE', kind: 'aegis' });
    expect(isTeamAegisActive(state, 'blue')).toBe(true);
    expect(state.teamBondStates?.blue?.energy).toBe(0);
    expect(state.publicBroadcast?.teamBondUltimateSummary?.kind).toBe('aegis');
    expect(state.publicBroadcast?.teamBondUltimateSummary?.members.length).toBe(2);

    // A. p1 踩中 p3 高价领地且手里有免路费护身符 -> 直接 0 元免疫且不消耗护身符
    const enemyTile = getMapNodeFromList(state, 'seg_forest_1', 1);
    state.board[enemyTile] = { nodeId: enemyTile, animalId: 'm_elephant', ownerId: p3.id };
    p3.animals = [
      { instanceId: 'a_ele', animalId: 'm_elephant', tileId: enemyTile, bonusAttack: 0, acquiredRound: 1 },
    ];
    p1.freeTollCharges = 1;
    p1.position = 'seg_forest_1';
    const p1CashBefore = p1.cash;
    engine.applyAction(state, p1.id, { type: 'ROLL_DICE' });
    expect(p1.cash).toBe(p1CashBefore);
    expect(p1.freeTollCharges).toBe(1);
    expect(state.teamBondStates?.blue?.aegisBlockedCount).toBe(1);

    // B. 敌方单点策略卡 & 机关巧匠战术干扰均无法锁定蓝队
    p3.strategyCards = ['cash_raid'];
    p3.usedStrategyCardThisTurn = false;
    state.currentPlayerIndex = 2;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    expect(() =>
      engine.applyAction(state, p3.id, {
        type: 'USE_STRATEGY_CARD',
        cardKind: 'cash_raid',
        targetPlayerId: p2.id,
      })
    ).toThrow();
    expect(() =>
      engine.applyAction(state, p3.id, {
        type: 'TEAM_TINKER_SKILL',
        mode: 'slow',
        targetPlayerId: p2.id,
      })
    ).toThrow();

    // C. 奇遇单点狙击：只剩蓝队处于防线时，不卡死在 CHANCE_TARGET_SELECT，自动免疫并跳过
    p3.position = 'seg_forest_1';
    state.phase = 'CHANCE_DISPLAY';
    state.pendingAction = {
      type: 'CHANCE_DISPLAY',
      playerId: p3.id,
      card: {
        id: 'test_chance_steal',
        title: '劫富奇遇',
        description: '测试奇遇狙击',
        category: 'interact',
        effect: { kind: 'steal_cash_target', amount: 300 },
      },
      outcomeText: '选择狙击对象',
      cashDelta: 0,
      pendingTargetKind: 'steal_cash',
      pendingTargetAmount: 300,
    };
    const afterChance = engine.applyAction(state, p3.id, { type: 'CHANCE_CONFIRM' });
    expect(afterChance.phase).toBe('WAIT_ROLL');
    expect(state.teamBondStates?.blue?.aegisBlockedCount).toBe(2);

    // D. 回到 p1 回合开始时自动解除，因为拦截过(>=1)所以不返能
    state.currentPlayerIndex = 3;
    p4.position = 'seg_forest_1';
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    const afterP4Roll = engine.applyAction(state, p4.id, { type: 'ROLL_DICE' });
    if (afterP4Roll.phase === 'BUY_PROMPT') {
      engine.applyAction(state, p4.id, { type: 'BUY_DECISION', buy: false });
    }
    expect(isTeamAegisActive(state, 'blue')).toBe(false);
    expect(state.teamBondStates?.blue?.energy).toBe(0);

    // E. 全程空防(0次拦截)解除时自动返还 30% 能量
    state.round = 6;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.teamBondStates!.blue!.energy = TEAM_BOND_MAX_ENERGY;
    engine.applyAction(state, p1.id, { type: 'USE_TEAM_BOND_ULTIMATE', kind: 'aegis' });
    expect(isTeamAegisActive(state, 'blue')).toBe(true);
    for (const tid of Object.keys(state.board)) {
      if (state.board[tid]) state.board[tid].ownerId = null;
    }
    for (const pl of [p1, p2, p3, p4]) {
      pl.position = 'seg_forest_1';
      const rolled = engine.applyAction(state, pl.id, { type: 'ROLL_DICE' });
      if (rolled.phase === 'BUY_PROMPT') {
        engine.applyAction(state, pl.id, { type: 'BUY_DECISION', buy: false });
      }
    }
    expect(isTeamAegisActive(state, 'blue')).toBe(false);
    expect(state.teamBondStates?.blue?.energy).toBe(TEAM_BOND_AEGIS_EMPTY_REFUND); // 30
  });

  it('💎 领地分红：精确公式、1000封顶、各自核算ceil/floor拆分、联合金库入库与独狼70%折算', () => {
    const engine = new GameEngine(() => 0.0);

    // 1) 各自核算 + 合并生态套数（即使未开 ecosystemSynergy 也按全队合并生态算）
    const state = engine.createInitialGameState('r_bond_div', makeBond2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      crossStartLoop: false,
      teamMode: 'fixed_2v2',
      teamBondUltimate: true,
      ecosystemSynergy: false,
      teamEconomyMode: 'separate',
      startingCash: 1000,
    });
    const [p1, p2] = state.players;
    // p1 2只森林 + p2 1只森林 + 3只草原 = 6只动物 + 2套生态 -> 200 + 300 + 300 = 800
    p1.animals = [
      { instanceId: 'd1', animalId: 'm_cat', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 }, // forest
      { instanceId: 'd2', animalId: 'm_mouse', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 }, // forest
    ];
    p2.animals = [
      { instanceId: 'd3', animalId: 'm_panda', tileId: 'seg_forest_3', bonusAttack: 0, acquiredRound: 1 }, // forest (凑第1套)
      { instanceId: 'd4', animalId: 'm_dog', tileId: 'seg_savanna_1', bonusAttack: 0, acquiredRound: 1 }, // savanna
      { instanceId: 'd5', animalId: 'm_hyena', tileId: 'seg_savanna_2', bonusAttack: 0, acquiredRound: 1 }, // savanna
      { instanceId: 'd6', animalId: 'm_giraffe', tileId: 'seg_savanna_3', bonusAttack: 0, acquiredRound: 1 }, // savanna (凑第2套)
    ];
    const preview = calcTeamBondDividend('blue', state.players);
    expect(preview.animalCount).toBe(6);
    expect(preview.ecoSetCount).toBe(2);
    expect(preview.totalAmount).toBe(800);

    state.round = 2;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.teamBondStates!.blue!.energy = TEAM_BOND_MAX_ENERGY;
    engine.applyAction(state, p1.id, { type: 'USE_TEAM_BOND_ULTIMATE', kind: 'dividend' });
    expect(p1.cash).toBe(1400);
    expect(p2.cash).toBe(1400);
    expect(state.publicBroadcast?.teamBondUltimateSummary?.kind).toBe('dividend');
    expect(state.publicBroadcast?.teamBondUltimateSummary?.dividendTotal).toBe(800);
    expect(state.publicBroadcast?.teamBondUltimateSummary?.dividendAnimalCount).toBe(6);
    expect(state.publicBroadcast?.teamBondUltimateSummary?.dividendEcoSetCount).toBe(2);
    expect(state.publicBroadcast?.teamBondUltimateSummary?.members.map((m) => m.cashDelta)).toEqual([
      400,
      400,
    ]);

    // 2) 1000 封顶与独狼 70% 折算（保底 300、封顶 700）
    p1.animals = Array.from({ length: 18 }, (_, i) => ({
      instanceId: `cap_${i}`,
      animalId: 'm_wolf',
      tileId: `t_${i}`,
      bonusAttack: 0,
      acquiredRound: 1,
    }));
    const cappedDiv = calcTeamBondDividend('blue', state.players);
    expect(cappedDiv.rawAmount).toBeGreaterThan(TEAM_BOND_DIVIDEND_CAP);
    expect(cappedDiv.totalAmount).toBe(TEAM_BOND_DIVIDEND_CAP); // 1000

    p2.bankrupt = true;
    const soloDiv = calcTeamBondDividend('blue', state.players);
    expect(soloDiv.isSoloAdjusted).toBe(true);
    expect(soloDiv.totalAmount).toBe(700); // round(1000 * 0.7) = 700

    // 3) 联合金库模式全额入库
    const sharedState = engine.createInitialGameState('r_bond_shared', makeBond2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      crossStartLoop: false,
      teamMode: 'fixed_2v2',
      teamBondUltimate: true,
      teamEconomyMode: 'shared_wallet',
      startingCash: 1000,
    });
    sharedState.round = 2;
    sharedState.currentPlayerIndex = 0;
    sharedState.phase = 'WAIT_ROLL';
    sharedState.teamBondStates!.blue!.energy = TEAM_BOND_MAX_ENERGY;
    // 无动物基础底薪 200
    engine.applyAction(sharedState, sharedState.players[0].id, {
      type: 'USE_TEAM_BOND_ULTIMATE',
      kind: 'dividend',
    });
    expect(sharedState.teamWallets?.blue).toBe(2200);
    expect(sharedState.players[0].cash).toBe(2200);
    expect(sharedState.players[1].cash).toBe(2200);
  });

  it('AI 决策：满 100% 羁绊能量在 WAIT_ROLL 自动释放合体技并正常推进对局', () => {
    const engine = new GameEngine(() => 0.25);
    const ai = new AIController();
    const state = engine.createInitialGameState('r_bond_ai', makeBond2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      crossStartLoop: false,
      teamMode: 'fixed_2v2',
      teamBondUltimate: true,
      startingCash: 400, // 低现金引导 AI 选领地分红或合体技
    });
    state.round = 3;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.players[0].isAI = true;
    state.players[1].isAI = true;
    state.teamBondStates!.blue!.energy = TEAM_BOND_MAX_ENERGY;
    state.players[0].animals = [
      { instanceId: 'ai_1', animalId: 'm_wolf', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'ai_2', animalId: 'm_fox', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    state.players[1].animals = [
      { instanceId: 'ai_3', animalId: 'm_bear', tileId: 'seg_forest_3', bonusAttack: 0, acquiredRound: 1 },
    ];

    const act = ai.decideAction(state);
    expect(act?.type).toBe('USE_TEAM_BOND_ULTIMATE');
    expect(() => engine.applyAction(state, state.players[0].id, act!)).not.toThrow();
    expect(state.teamBondStates?.blue?.energy).toBe(0);
  });

  it('AI 决策：真人与 AI 同队时将合体技主动权保留给真人，仅在真人托管或破产时由 AI 接管释放', () => {
    const engine = new GameEngine(() => 0.25);
    const ai = new AIController();
    const state = engine.createInitialGameState('r_bond_ai_human_coop', makeBond2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      crossStartLoop: false,
      teamMode: 'fixed_2v2',
      teamBondUltimate: true,
      startingCash: 400,
    });
    const [p1, p2] = state.players;
    state.round = 3;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    p1.isAI = true;
    p2.isAI = false;
    p2.autoManaged = false;
    p2.bankrupt = false;
    state.teamBondStates!.blue!.energy = TEAM_BOND_MAX_ENERGY;
    p1.animals = [
      { instanceId: 'ai_h_1', animalId: 'm_wolf', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
    ];
    p2.animals = [
      { instanceId: 'ai_h_2', animalId: 'm_bear', tileId: 'seg_forest_3', bonusAttack: 0, acquiredRound: 1 },
    ];

    // 1) 真人存活且未托管时，轮到同队 AI 不抢放合体技，能量保持满值
    const act1 = ai.decideAction(state);
    expect(act1?.type).not.toBe('USE_TEAM_BOND_ULTIMATE');
    expect(state.teamBondStates?.blue?.energy).toBe(TEAM_BOND_MAX_ENERGY);

    // 2) 真人坐牢中但未破产未托管，AI 依然保留主动权给真人
    p2.jailTurnsLeft = 2;
    const act2 = ai.decideAction(state);
    expect(act2?.type).not.toBe('USE_TEAM_BOND_ULTIMATE');
    p2.jailTurnsLeft = 0;

    // 3) 真人开启 AI 托管时，AI 恢复自动释放合体技
    p2.autoManaged = true;
    const act3 = ai.decideAction(state);
    expect(act3?.type).toBe('USE_TEAM_BOND_ULTIMATE');

    // 4) 真人未托管但已破产时，AI 恢复自动释放合体技
    p2.autoManaged = false;
    p2.bankrupt = true;
    const act4 = ai.decideAction(state);
    expect(act4?.type).toBe('USE_TEAM_BOND_ULTIMATE');

    // 5) 双真人同队且 p1 开启托管而 p2 存活未托管时，p1 的托管决策也不抢放
    p1.isAI = false;
    p1.autoManaged = true;
    p2.bankrupt = false;
    p2.autoManaged = false;
    const act5 = ai.decideAction(state);
    expect(act5?.type).not.toBe('USE_TEAM_BOND_ULTIMATE');

    // 切换到真人 p2 回合，可亲自手动发动合体技
    state.currentPlayerIndex = 1;
    expect(() =>
      engine.applyAction(state, p2.id, { type: 'USE_TEAM_BOND_ULTIMATE', kind: 'dividend' })
    ).not.toThrow();
    expect(state.teamBondStates?.blue?.energy).toBe(0);
  });

  it('🔥 联合突袭在开启红星拼点时仍应独立产出 teamBondUltimateSummary 供前端先播全屏大招', () => {
    const engine = new GameEngine(() => 0.5);
    const state = engine.createInitialGameState('r_bond_assault_dice', makeBond2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      crossStartLoop: false,
      teamMode: 'fixed_2v2',
      teamBondUltimate: true,
      redStarDuelDice: true,
      startingCash: 3000,
    });
    const [p1, p2, p3, p4] = state.players;
    const giveMount = (pl: typeof p1, animalId: string, tileId: string) => {
      pl.animals = [{ instanceId: `d_${pl.id}`, animalId, tileId, bonusAttack: 0, acquiredRound: 1 }];
      pl.ridingAnimalId = `d_${pl.id}`;
    };
    giveMount(p1, 'm_cat', 'seg_forest_1');
    giveMount(p2, 'm_fox', 'seg_forest_2');
    giveMount(p3, 'm_dog', 'seg_savanna_1');
    giveMount(p4, 'm_wolf', 'seg_savanna_2');
    state.round = 3;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    state.teamBondStates!.blue!.energy = TEAM_BOND_MAX_ENERGY;

    const next = engine.applyAction(state, p1.id, {
      type: 'USE_TEAM_BOND_ULTIMATE',
      kind: 'assault',
      targetTeamId: 'red',
    });
    expect(next.phase).toBe('STAR_RED_TEAM_DUEL_ROLL');
    expect(next.publicBroadcast?.teamBondUltimateSummary?.kind).toBe('assault');
    expect(next.publicBroadcast?.teamBondUltimateSummary?.targetTeamId).toBe('red');
    expect(next.publicBroadcast?.teamBondUltimateSummary?.members.length).toBe(2);
    expect(next.publicBroadcast?.teamBondUltimateSummary?.targetMembers?.length).toBe(2);
    expect(next.publicBroadcast?.battleSummary).toBeUndefined();
  });

  it('高频充能扩展①：轮次默契同行、买兽扩土与同生态呼应、经过/停靠自家起点', () => {
    const engine = new GameEngine(() => 0.0); // 掷骰 1 点
    const state = engine.createInitialGameState('r_bond_freq_1', makeBond2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      crossStartLoop: false,
      teamMode: 'fixed_2v2',
      teamBondUltimate: true,
      startingCash: 5000,
    });
    const [p1, p2, , p4] = state.players;
    state.round = 1;
    state.phase = 'WAIT_ROLL';

    // 1) p1 买森林动物 +8%，随后 p2 买同生态森林动物触发同生态呼应 +14%
    const forestTiles = MAP_NODES.filter((n) => n.type === 'animal' && n.biome === 'forest');
    const tile1 = forestTiles[0].id;
    const prev1 = MAP_NODES.find((n) => n.next.length === 1 && n.next[0] === tile1)!;
    state.currentPlayerIndex = 0;
    p1.position = prev1.id;
    engine.applyAction(state, p1.id, { type: 'ROLL_DICE' });
    expect(state.phase).toBe('BUY_PROMPT');
    engine.applyAction(state, p1.id, { type: 'BUY_DECISION', buy: true });
    expect(state.teamBondStates?.blue?.energy).toBe(TEAM_BOND_GAIN_BUY_ANIMAL); // 8

    const tile2 = forestTiles[1].id;
    const prev2 = MAP_NODES.find((n) => n.next.length === 1 && n.next[0] === tile2)!;
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    p2.position = prev2.id;
    engine.applyAction(state, p2.id, { type: 'ROLL_DICE' });
    expect(state.phase).toBe('BUY_PROMPT');
    engine.applyAction(state, p2.id, { type: 'BUY_DECISION', buy: true });
    expect(state.teamBondStates?.blue?.energy).toBe(
      TEAM_BOND_GAIN_BUY_ANIMAL + TEAM_BOND_GAIN_BUY_ECO_SYNERGY
    ); // 22

    // 2) p4 结束回合推进第 2 轮：蓝队 2 人自由在场获得轮次默契同行 +10%，红队假设 p3 在监狱获坚守 +5%
    state.players[2].jailTurnsLeft = 2;
    state.teamBondStates!.red!.energy = 0;
    const unownedAnimal = MAP_NODES.find(
      (n) => n.type === 'animal' && n.id !== tile1 && n.id !== tile2
    )!;
    const prevUnowned = MAP_NODES.find((n) => n.next.length === 1 && n.next[0] === unownedAnimal.id)!;
    state.currentPlayerIndex = 3;
    state.phase = 'WAIT_ROLL';
    p4.position = prevUnowned.id;
    const r = engine.applyAction(state, p4.id, { type: 'ROLL_DICE' });
    if (r.phase === 'BUY_PROMPT') {
      engine.applyAction(state, p4.id, { type: 'BUY_DECISION', buy: false });
    }
    expect(state.round).toBe(2);
    expect(state.teamBondStates?.blue?.energy).toBe(22 + TEAM_BOND_GAIN_ROUND_SYNC); // 32
    expect(state.teamBondStates?.red?.energy).toBe(TEAM_BOND_GAIN_ROUND_SOLO); // 5

    // 3) p1 停靠自家起点 (+12) & p2 经过自家起点 (+8)
    const activeNodes = state.mapNodes ?? MAP_NODES;
    state.board[tile1].ownerId = null;
    state.board[tile2].ownerId = null;
    state.teamBondStates!.blue!.energy = 0;
    state.teamBondStates!.blue!.roundGainTotal = 0;
    const prevToP1Start = activeNodes.find((n) => n.next.includes(p1.homeCornerId))!;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    p1.position = prevToP1Start.id;
    engine.applyAction(state, p1.id, { type: 'ROLL_DICE' }); // 走1步刚好停在起点
    expect(state.teamBondStates?.blue?.energy).toBe(TEAM_BOND_GAIN_LAND_START); // 12

    const engine2 = new GameEngine(() => 0.3); // 掷骰 2 点，走 2 步经过起点
    const prevToP2Start = activeNodes.find((n) => n.next.includes(p2.homeCornerId))!;
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    p2.position = prevToP2Start.id;
    const rolled2 = engine2.applyAction(state, p2.id, { type: 'ROLL_DICE' });
    if (rolled2.phase === 'BUY_PROMPT') {
      engine2.applyAction(rolled2, p2.id, { type: 'BUY_DECISION', buy: false });
    }
    expect(state.teamBondStates?.blue?.energy).toBe(
      TEAM_BOND_GAIN_LAND_START + TEAM_BOND_GAIN_PASS_START
    ); // 20
  });

  it('高频充能扩展②：绿/蓝/黄/黑星建功、策略卡奇谋、单字牌/普通奇遇及高额路费与受袭逆境共振', () => {
    const engine = new GameEngine(() => 0.0); // 掷骰 1 点
    const state = engine.createInitialGameState('r_bond_freq_2', makeBond2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      crossStartLoop: false,
      teamMode: 'fixed_2v2',
      teamBondUltimate: true,
      strategyCards: true,
      startingCash: 5000,
    });
    const [p1, p2, p3] = state.players;
    state.round = 2;

    // 准备坐骑
    p1.animals = [
      { instanceId: 'a1', animalId: 'm_cat', tileId: 'seg_forest_1', bonusAttack: 0, acquiredRound: 1 },
      { instanceId: 'a2', animalId: 'm_wolf', tileId: 'seg_forest_2', bonusAttack: 0, acquiredRound: 1 },
    ];
    p1.ridingAnimalId = 'a1';
    state.board['seg_forest_1'] = { nodeId: 'seg_forest_1', animalId: 'm_cat', ownerId: p1.id };
    state.board['seg_forest_2'] = { nodeId: 'seg_forest_2', animalId: 'm_wolf', ownerId: p1.id };

    // 1) 绿星强化 +10
    const greenStar = MAP_NODES.find((n) => n.type === 'star' && n.starColor === 'green')!;
    const prevGreen = MAP_NODES.find((n) => n.next.length === 1 && n.next[0] === greenStar.id)!;
    p1.position = prevGreen.id;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, p1.id, { type: 'ROLL_DICE' });
    expect(state.teamBondStates?.blue?.energy).toBe(TEAM_BOND_GAIN_STAR_GREEN); // 10

    // 2) 黑星保持原坐骑不耗当轮次数且不加能量；实际改骑新坐骑 +8%；同轮再换乘不再重复刷
    const blackStar = MAP_NODES.find((n) => n.type === 'star' && n.starColor === 'black')!;
    const prevBlack = MAP_NODES.find((n) => n.next.length === 1 && n.next[0] === blackStar.id)!;
    p1.position = prevBlack.id;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, p1.id, { type: 'ROLL_DICE' });
    expect(state.phase).toBe('STAR_BLACK_SELECT');
    engine.applyAction(state, p1.id, { type: 'STAR_BLACK_CHOOSE', animalInstanceId: 'a1' }); // 保持原坐骑
    expect(state.teamBondStates?.blue?.energy).toBe(TEAM_BOND_GAIN_STAR_GREEN); // 仍为 10
    expect(state.teamBondStates?.blue?.blackStarGainByPlayer?.[p1.id]).toBeUndefined();

    p1.position = prevBlack.id;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, p1.id, { type: 'ROLL_DICE' });
    engine.applyAction(state, p1.id, { type: 'STAR_BLACK_CHOOSE', animalInstanceId: 'a2' }); // 改骑新坐骑
    expect(state.teamBondStates?.blue?.energy).toBe(
      TEAM_BOND_GAIN_STAR_GREEN + TEAM_BOND_GAIN_STAR_BLACK
    ); // 18
    expect(state.teamBondStates?.blue?.blackStarGainByPlayer?.[p1.id]).toBe(state.round);

    p1.position = prevBlack.id;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, p1.id, { type: 'ROLL_DICE' });
    engine.applyAction(state, p1.id, { type: 'STAR_BLACK_CHOOSE', animalInstanceId: 'a1' }); // 同轮再次换乘防刷
    expect(state.teamBondStates?.blue?.energy).toBe(
      TEAM_BOND_GAIN_STAR_GREEN + TEAM_BOND_GAIN_STAR_BLACK
    ); // 仍为 18

    // 3) 蓝星夺取敌方动物：攻方 +12，受害方红队触发逆境共振 +8
    p3.animals = [
      { instanceId: 'r1', animalId: 'm_dog', tileId: 'seg_savanna_1', bonusAttack: 0, acquiredRound: 1 },
    ];
    p3.ridingAnimalId = 'r1';
    state.board['seg_savanna_1'] = { nodeId: 'seg_savanna_1', animalId: 'm_dog', ownerId: p3.id };
    state.teamBondStates!.red!.energy = 0;
    p1.position = 'seg_forest_1';
    state.currentPlayerIndex = 0;
    state.phase = 'STAR_BLUE_CONFIRM';
    state.pendingAction = {
      type: 'STAR_BLUE_CONFIRM',
      playerId: p1.id,
      targetTileId: 'seg_savanna_1',
      animalId: 'm_dog',
      ownerId: p3.id,
      isOwnAnimal: false,
    };
    engine.applyAction(state, p1.id, { type: 'STAR_BLUE_CONFIRM' });
    expect(state.teamBondStates?.blue?.energy).toBe(18 + TEAM_BOND_GAIN_STAR_STEAL); // 30
    expect(state.teamBondStates?.red?.energy).toBe(TEAM_BOND_GAIN_UNDER_ATTACK); // 8

    // 4) 主动策略卡生效：p2 打 cash_raid 命中 p3 -> 蓝队 +8，红队再 +8
    p2.strategyCards = ['cash_raid'];
    p2.usedStrategyCardThisTurn = false;
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, p2.id, {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'cash_raid',
      targetPlayerId: p3.id,
    });
    expect(state.teamBondStates?.blue?.energy).toBe(30 + TEAM_BOND_GAIN_STRATEGY_CARD); // 38
    expect(state.teamBondStates?.red?.energy).toBe(TEAM_BOND_GAIN_UNDER_ATTACK * 2); // 16

    // 5) 奇遇单张字牌（未集齐）+8 & 普通奇遇结算 +5
    state.round = 3;
    state.teamBondStates!.blue!.energy = 0;
    p1.wordProgress = {};
    p2.wordProgress = {};
    state.currentPlayerIndex = 0;
    state.phase = 'CHANCE_DISPLAY';
    state.pendingAction = {
      type: 'CHANCE_DISPLAY',
      playerId: p1.id,
      card: {
        id: 'test_word_single',
        title: '集字奇遇',
        description: '获得单字',
        category: 'collect',
        effect: { kind: 'collect_word', setId: 'set_forest_king', char: '森' },
      },
      outcomeText: '抽中字牌「森」',
      cashDelta: 0,
      collectedChar: '森',
    };
    engine.applyAction(state, p1.id, { type: 'CHANCE_CONFIRM' });
    expect(state.teamBondStates?.blue?.energy).toBe(TEAM_BOND_GAIN_CHANCE_WORD); // 8

    state.currentPlayerIndex = 1;
    state.phase = 'CHANCE_DISPLAY';
    state.pendingAction = {
      type: 'CHANCE_DISPLAY',
      playerId: p2.id,
      card: {
        id: 'test_chance_cash',
        title: '林间拾金',
        description: '获得金币',
        category: 'reward',
        effect: { kind: 'bonus_flat', amount: 100 },
      },
      outcomeText: '获得 100 金币',
      cashDelta: 100,
    };
    engine.applyAction(state, p2.id, { type: 'CHANCE_CONFIRM' });
    expect(state.teamBondStates?.blue?.energy).toBe(
      TEAM_BOND_GAIN_CHANCE_WORD + TEAM_BOND_GAIN_CHANCE_SETTLE
    ); // 13

    // 6) 踩敌方高价动物实付高额过路费 (>=400 金) 触发逆境重租共鸣 +15
    state.round = 4;
    state.teamBondStates!.blue!.energy = 0;
    const eleTile = getMapNodeFromList(state, 'seg_forest_1', 1);
    state.board[eleTile] = { nodeId: eleTile, animalId: 'm_elephant', ownerId: p3.id };
    p3.animals.push({
      instanceId: 'r_ele',
      animalId: 'm_elephant',
      tileId: eleTile,
      bonusAttack: 0,
      acquiredRound: 1,
    });
    p1.position = 'seg_forest_1';
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, p1.id, { type: 'ROLL_DICE' }); // 大象过路费 >= 400
    expect(state.teamBondStates?.blue?.energy).toBe(TEAM_BOND_GAIN_TOLL_VICTIM_HIGH); // 15
  });

  it('充能提示分级分流：常规充能走 inline_only 并附带明细字段，满 100% 或高光救场走 toast', () => {
    const engine = new GameEngine(() => 0.0);
    const state = engine.createInitialGameState('r_bond_display_mode', makeBond2v2Slots(), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      dynamicMap: false,
      crossStartLoop: false,
      teamMode: 'fixed_2v2',
      teamBondUltimate: true,
      strategyCards: true,
      startingCash: 5000,
    });
    const [p1, p2, p3] = state.players;
    state.round = 2;

    // 1) 买动物常规充能（未满 100%）：应标记为 inline_only 且带 teamId / bondDelta / bondEnergyAfter
    const animalTile = MAP_NODES.find((n) => n.type === 'animal')!;
    const prevTile = MAP_NODES.find((n) => n.next.length === 1 && n.next[0] === animalTile.id)!;
    p1.position = prevTile.id;
    state.currentPlayerIndex = 0;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, p1.id, { type: 'ROLL_DICE' });
    engine.applyAction(state, p1.id, { type: 'BUY_DECISION', buy: true });
    const buyBondTrigger = state.recentPassiveTriggers?.items.find(
      (it) => it.sourceKind === 'team_bond' && it.sourceId === 'team_bond'
    );
    expect(buyBondTrigger).toBeDefined();
    expect(buyBondTrigger?.displayMode).toBe('inline_only');
    expect(buyBondTrigger?.teamId).toBe('blue');
    expect(buyBondTrigger?.bondDelta).toBe(TEAM_BOND_GAIN_BUY_ANIMAL);
    expect(buyBondTrigger?.bondEnergyAfter).toBe(TEAM_BOND_GAIN_BUY_ANIMAL);

    // 2) 若本次买动物刚好使能量达到 100%，升级为 toast
    const animalTile2 = MAP_NODES.find((n) => n.type === 'animal' && n.id !== animalTile.id)!;
    const prevTile2 = MAP_NODES.find((n) => n.next.length === 1 && n.next[0] === animalTile2.id)!;
    state.teamBondStates!.blue!.energy = 95;
    state.teamBondStates!.blue!.roundGainTotal = 0;
    p2.position = prevTile2.id;
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, p2.id, { type: 'ROLL_DICE' });
    engine.applyAction(state, p2.id, { type: 'BUY_DECISION', buy: true });
    const fullBondTrigger = state.recentPassiveTriggers?.items.find(
      (it) => it.sourceKind === 'team_bond' && it.sourceId === 'team_bond'
    );
    expect(fullBondTrigger?.displayMode).toBe('toast');
    expect(fullBondTrigger?.bondEnergyAfter).toBe(TEAM_BOND_MAX_ENERGY);

    // 3) 替队友代出无懈可击属于高光救场：即使未满 100% 也走 toast
    state.teamBondStates!.blue!.energy = 10;
    state.teamBondStates!.blue!.roundGainTotal = 0;
    p2.strategyCards = ['nullify'];
    p3.strategyCards = ['slow_curse'];
    p3.usedStrategyCardThisTurn = false;
    state.currentPlayerIndex = 2;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, p3.id, {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'slow_curse',
      targetPlayerId: p1.id,
    });
    engine.applyAction(state, p2.id, { type: 'COUNTER_RESPONSE', nullify: true });
    const nullifyBondTrigger = state.recentPassiveTriggers?.items.find(
      (it) => it.sourceKind === 'team_bond' && it.sourceId === 'team_bond'
    );
    expect(nullifyBondTrigger?.displayMode).toBe('toast');
    expect(nullifyBondTrigger?.bondDelta).toBe(TEAM_BOND_GAIN_ALLY_NULLIFY);

    // 4) 末位玩家买动物同时触发跨轮结算：买兽充能为行动作用域，轮次同步显式标记 bondScope: 'round_sync'
    const p4 = state.players[3];
    const animalTile3 = MAP_NODES.find(
      (n) => n.type === 'animal' && n.id !== animalTile.id && n.id !== animalTile2.id
    )!;
    const prevTile3 = MAP_NODES.find((n) => n.next.length === 1 && n.next[0] === animalTile3.id)!;
    state.teamBondStates!.blue!.energy = 0;
    state.teamBondStates!.red!.energy = 0;
    state.teamBondStates!.blue!.roundGainTotal = 0;
    state.teamBondStates!.red!.roundGainTotal = 0;
    p4.position = prevTile3.id;
    state.currentPlayerIndex = 3;
    state.phase = 'WAIT_ROLL';
    engine.applyAction(state, p4.id, { type: 'ROLL_DICE' });
    engine.applyAction(state, p4.id, { type: 'BUY_DECISION', buy: true });
    const roundEndBonds =
      state.recentPassiveTriggers?.items.filter(
        (it) => it.sourceKind === 'team_bond' && it.sourceId === 'team_bond'
      ) ?? [];
    const buyRedItem = roundEndBonds.find((it) => it.teamId === 'red' && it.bondScope !== 'round_sync');
    const syncBlueItem = roundEndBonds.find((it) => it.teamId === 'blue' && it.bondScope === 'round_sync');
    const syncRedItem = roundEndBonds.find((it) => it.teamId === 'red' && it.bondScope === 'round_sync');
    expect(buyRedItem?.bondDelta).toBe(TEAM_BOND_GAIN_BUY_ANIMAL);
    expect(syncBlueItem?.bondDelta).toBe(TEAM_BOND_GAIN_ROUND_SYNC);
    expect(syncRedItem?.bondDelta).toBe(TEAM_BOND_GAIN_ROUND_SYNC);
  });
});

describe('👹 魔王围猎（boss_hunt）1vN 核心规则引擎', () => {
  it('魔王围猎模式：配置互斥、动态资金倍率（含联合金库补偿）、魔王1号位先手与初始兽王', () => {
    const cfg = sanitizeGameConfig({
      teamMode: 'boss_hunt',
      bountyHunt: true,
      lordTalents: true,
      redStarTeamDuel: true,
      teamBondUltimate: true,
      teamRoles: true,
      strategyCards: false,
      boardAnimalCount: 40,
      maxRounds: 0,
    });
    expect(cfg.teamMode).toBe('boss_hunt');
    expect(cfg.bountyHunt).toBe(false);
    expect(cfg.lordTalents).toBe(false);
    expect(cfg.redStarTeamDuel).toBe(false);
    expect(cfg.teamBondUltimate).toBe(false);
    expect(cfg.teamRoles).toBe(false);
    expect(cfg.strategyCards).toBe(true);
    expect(cfg.boardAnimalCount).toBe(60);
    expect(cfg.teamEconomyMode).toBe('emergency_aid');
    expect(cfg.maxRounds).toBe(20);
    expect(sanitizeGameConfig({ teamMode: 'boss_hunt', maxRounds: 30 }).maxRounds).toBe(30);
    expect(sanitizeGameConfig({ teamMode: 'boss_hunt', maxRounds: 22 }).maxRounds).toBe(22);
    expect(sanitizeGameConfig({ teamMode: 'ffa' }, cfg).maxRounds).toBe(0);

    expect(calcBossStartingCash(3000, 2, false)).toBe(4800);
    expect(calcBossStartingCash(3000, 3, false)).toBe(6000);
    expect(calcBossStartingCash(3000, 5, false)).toBe(7800);
    expect(calcBossStartingCash(3000, 3, true)).toBe(7200);
    expect(getBossHuntScaleConfig(5).allianceAnimalGoal).toBe(24);
    expect(getBossHuntScaleConfig(5).requiredBossCracks).toBe(2);

    const engine = new GameEngine(() => 0.1);
    const slots = makeSlots(4);
    // 故意把第 3 号槽位设为魔王，验证固定排到第 1 位先手
    slots[2].isBoss = true;
    const state = engine.createInitialGameState('BOSS_1', slots, {
      ...DEFAULT_GAME_CONFIG,
      ...cfg,
      randomStartCorner: false,
      randomTurnOrder: false,
      teamEconomyMode: 'shared_wallet',
    });

    expect(state.players[0].id).toBe('p3');
    expect(state.players[0].factionRole).toBe('boss');
    expect(state.players[0].cash).toBe(7200);
    expect(state.players[0].bossTenacity).toBe(true);
    expect(getPlayerStrategyHandLimit(state.players[0])).toBe(BOSS_HUNT_HAND_LIMIT);
    expect(state.players[0].animals).toHaveLength(1);
    expect(state.players[0].animals[0].isBossCore).toBe(true);
    expect(BOSS_HUNT_MOUNT_POOL as readonly string[]).toContain(state.players[0].animals[0].animalId);

    // 勇者联盟共享 3 × 3000 = 9000 联合金库且各配 1 只低阶初始坐骑
    const allies = state.players.slice(1);
    expect(allies.every((a) => a.factionRole === 'alliance' && a.teamId === 'blue')).toBe(true);
    expect(state.teamWallets?.blue).toBe(9000);
    expect(allies.every((a) => a.animals.length === 1 && !a.animals[0].isBossCore)).toBe(true);
    expect(state.phase).toBe('BOSS_TURN_CHOICE');
  });

  it('魔王围猎模式：魔王回合二选一（魔步狂飙 vs 暗影摸牌）冷却 1 轮与手牌上限 4 张', () => {
    const engine = new GameEngine(() => 0.2);
    const slots = makeSlots(3);
    slots[0].isBoss = true;
    const state = engine.createInitialGameState('BOSS_2', slots, {
      ...DEFAULT_GAME_CONFIG,
      ...sanitizeGameConfig({ teamMode: 'boss_hunt', randomStartCorner: false, randomTurnOrder: false }),
    });
    const boss = state.players[0];

    expect(state.phase).toBe('BOSS_TURN_CHOICE');
    expect(state.pendingAction?.type === 'BOSS_TURN_CHOICE' && state.pendingAction.canShadowDraw).toBe(true);

    // 第 1 轮选暗影摸牌：抽 1 张卡并进入 WAIT_ROLL
    engine.applyAction(state, boss.id, { type: 'BOSS_TURN_CHOICE_DECISION', choice: 'shadow_draw' });
    expect(state.phase).toBe('WAIT_ROLL');
    expect(boss.strategyCards?.length).toBe(1);
    expect(boss.bossLastDrawRound).toBe(1);

    // 模拟来到第 2 轮魔王回合，应处于冷却中只能选 double_dice
    state.round = 2;
    state.currentPlayerIndex = 2;
    // 用 endTurn 推回第 0 位（会 round++ 变 3？先设 currentPlayerIndex = 2 保持 round = 1 则 ++ 变 2）
    state.round = 1;
    // @ts-expect-error 调用私有辅助以精确推进回合到下一轮魔王
    engine.endTurn(state);
    expect(state.round).toBe(2);
    expect(state.phase).toBe('BOSS_TURN_CHOICE');
    expect(state.pendingAction?.type === 'BOSS_TURN_CHOICE' && state.pendingAction.canShadowDraw).toBe(false);
    expect(() =>
      engine.applyAction(state, boss.id, { type: 'BOSS_TURN_CHOICE_DECISION', choice: 'shadow_draw' })
    ).toThrow();

    engine.applyAction(state, boss.id, { type: 'BOSS_TURN_CHOICE_DECISION', choice: 'double_dice' });
    expect(state.phase).toBe('WAIT_ROLL');
    expect(boss.pendingRollModifier?.kind).toBe('double_dice');
  });

  it('魔王围猎模式：霸体韧性连环破盾、掉包/暗箭/抵债保护、25%减租封顶900 与 2v1 破甲冷却', () => {
    const engine = new GameEngine(() => 0.4);
    const slots = makeSlots(4);
    slots[0].isBoss = true;
    const state = engine.createInitialGameState('BOSS_3', slots, {
      ...DEFAULT_GAME_CONFIG,
      ...sanitizeGameConfig({
        teamMode: 'boss_hunt',
        randomStartCorner: false,
        randomTurnOrder: false,
        redStarDuelDice: true,
      }),
    });
    const [boss, h1, h2] = state.players;
    // 让魔王结束二选一进入 WAIT_ROLL 后推进给勇者 h1
    engine.applyAction(state, boss.id, { type: 'BOSS_TURN_CHOICE_DECISION', choice: 'double_dice' });
    state.currentPlayerIndex = 1;
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;

    h1.strategyCards = ['swap_mount', 'freeze_turn', 'cull_animal', 'duel_challenge'];
    // 1) 坐骑掉包卡免疫魔王本命兽王
    expect(() =>
      engine.applyAction(state, h1.id, {
        type: 'USE_STRATEGY_CARD',
        cardKind: 'swap_mount',
        targetPlayerId: boss.id,
      })
    ).toThrow(/霸体/);

    // 2) 第 1 张禁足封锁令破盾（被 bossTenacity 抵消），魔王 skipTurnsLeft 仍为 0；同轮 h2 打第 2 张才生效
    engine.applyAction(state, h1.id, {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'freeze_turn',
      targetPlayerId: boss.id,
    });
    expect(boss.bossTenacity).toBe(false);
    expect(boss.skipTurnsLeft ?? 0).toBe(0);

    state.currentPlayerIndex = 2;
    h2.strategyCards = ['freeze_turn'];
    engine.applyAction(state, h2.id, {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'freeze_turn',
      targetPlayerId: boss.id,
    });
    expect(boss.skipTurnsLeft).toBe(1);

    // 3) 断魂暗箭命中仅剩本命兽王的魔王：免死改为削弱 200 + 赔付 300
    const bossCore = boss.animals[0];
    const powerBeforeCull = engine.getAnimalPower(bossCore);
    const bossCashBeforeCull = boss.cash;
    h2.usedStrategyCardThisTurn = false;
    h2.strategyCards = ['cull_animal'];
    engine.applyAction(state, h2.id, {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'cull_animal',
      targetPlayerId: boss.id,
    });
    expect(boss.animals).toHaveLength(1);
    expect(engine.getAnimalPower(bossCore)).toBe(powerBeforeCull - 200);
    expect(boss.cash).toBe(bossCashBeforeCull - 300);

    // 4) 魔王本命兽王在抵债阶段不可变卖
    state.phase = 'DEBT_SETTLE';
    state.pendingAction = {
      type: 'DEBT_SETTLE',
      playerId: boss.id,
      amountOwed: 500,
      creditorId: h1.id,
      reason: '测试',
    };
    state.currentPlayerIndex = 0;
    expect(() =>
      engine.applyAction(state, boss.id, {
        type: 'DEBT_SELL_ANIMALS',
        animalInstanceIds: [bossCore.instanceId],
      })
    ).toThrow(/不可变卖/);

    // 5) 2v1 勇者战帖围剿魔王（高阶动物强攻确保胜出），检查破甲与同大轮限破甲 1 次
    state.phase = 'WAIT_ROLL';
    state.pendingAction = null;
    state.currentPlayerIndex = 1;
    h1.animals = [{ instanceId: 'h1_dragon', animalId: 'r_dragon', tileId: 't1', bonusAttack: 400, acquiredRound: 1 }];
    h1.ridingAnimalId = 'h1_dragon';
    h2.animals = [{ instanceId: 'h2_whale', animalId: 'm_blue_whale', tileId: 't2', bonusAttack: 400, acquiredRound: 1 }];
    h2.ridingAnimalId = 'h2_whale';
    h1.usedStrategyCardThisTurn = false;
    h1.strategyCards = ['duel_challenge'];

    const bossCashPreDuel = boss.cash;
    engine.applyAction(state, h1.id, {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'duel_challenge',
      targetPlayerId: boss.id,
    });
    expect(state.phase).toBe('STAR_RED_TEAM_DUEL_ROLL');
    // 三人依次投拼点骰：h1 -> h2 -> boss（D6×100）
    engine.applyAction(state, h1.id, { type: 'STAR_RED_DUEL_ROLL' });
    engine.applyAction(state, h2.id, { type: 'STAR_RED_DUEL_ROLL' });
    engine.applyAction(state, boss.id, { type: 'STAR_RED_DUEL_ROLL' });

    expect(state.lastStep?.battleSummary?.attackerDiceMult ?? 50).toBe(50);
    expect(state.lastStep?.battleSummary?.defenderDiceMult).toBe(BOSS_HUNT_DICE_MULTIPLIER);
    expect(state.lastStep?.battleSummary?.teamBattle?.bossCracked).toBe(true);
    expect(state.bossHuntState?.crackCount).toBe(1);
    expect(boss.bossWeakenTurns).toBe(1);
    expect(boss.cash).toBe(bossCashPreDuel - BOSS_HUNT_CRACK_BOUNTY_PER_ALLY * 2);
    expect(h1.animals[0].bonusAttack).toBe(400 + BOSS_HUNT_CRACK_ALLY_ATK_BONUS);
    expect(h2.animals[0].bonusAttack).toBe(400 + BOSS_HUNT_CRACK_ALLY_ATK_BONUS);
    // 虚弱期间魔王战力下降 250
    const weakenedPower = engine.getEffectiveAnimalPower(bossCore, boss, null, 'defender', state.config);
    expect(weakenedPower).toBe(engine.getAnimalPower(bossCore) - BOSS_HUNT_WEAKEN_PENALTY);

    // 同大轮内再来 1 次战帖击败魔王：加勇者攻，但不再重复扣魔王赏金
    const bossCashAfterFirst = boss.cash;
    h1.usedStrategyCardThisTurn = false;
    h1.strategyCards = ['duel_challenge'];
    engine.applyAction(state, h1.id, {
      type: 'USE_STRATEGY_CARD',
      cardKind: 'duel_challenge',
      targetPlayerId: boss.id,
    });
    engine.applyAction(state, h1.id, { type: 'STAR_RED_DUEL_ROLL' });
    engine.applyAction(state, h2.id, { type: 'STAR_RED_DUEL_ROLL' });
    engine.applyAction(state, boss.id, { type: 'STAR_RED_DUEL_ROLL' });
    expect(state.bossHuntState?.crackCount).toBe(1);
    expect(boss.cash).toBe(bossCashAfterFirst);
    expect(state.lastStep?.battleSummary?.teamBattle?.bossCrackRewardSuppressed).toBe(true);
  });

  it('魔王围猎模式：合围胜利必须同时满足动物数量与破甲次数；限时仲裁未达标判魔王胜', () => {
    const engine = new GameEngine(() => 0.3);
    const slots = makeSlots(3); // 1v2: 目标 12 只，需破甲 >= 1 次
    slots[0].isBoss = true;
    const state = engine.createInitialGameState('BOSS_WIN', slots, {
      ...DEFAULT_GAME_CONFIG,
      ...sanitizeGameConfig({
        teamMode: 'boss_hunt',
        randomStartCorner: false,
        randomTurnOrder: false,
        maxRounds: 18,
      }),
    });
    const [boss, h1, h2] = state.players;
    // 给 h1 和 h2 凑足 12 只动物但 crackCount 仍为 0，不应获胜
    for (let i = 0; i < 5; i++) {
      h1.animals.push({ instanceId: `a_${i}`, animalId: 'm_cat', tileId: `x_${i}`, bonusAttack: 0, acquiredRound: 1 });
      h2.animals.push({ instanceId: `b_${i}`, animalId: 'm_dog', tileId: `y_${i}`, bonusAttack: 0, acquiredRound: 1 });
    }
    expect(h1.animals.length + h2.animals.length).toBe(12);
    // @ts-expect-error 调用私有胜负检查
    expect(engine.checkWinAndFinish(state)).toBe(false);

    // 达标 1 次破甲后再次检查：勇者合围胜出
    state.bossHuntState!.crackCount = 1;
    // @ts-expect-error 调用私有胜负检查
    expect(engine.checkWinAndFinish(state)).toBe(true);
    expect(state.phase).toBe('GAME_OVER');
    expect(state.winnerTeamId).toBe('blue');
    expect(state.rankings?.find((r) => r.playerId === boss.id)?.isWinner).toBe(false);
    expect(state.rankings?.find((r) => r.playerId === h1.id)?.isWinner).toBe(true);

    // 限时到达但未达成「动物数 + 破甲」双达标：即便勇者破甲已达标、动物差 1 只且资产碾压，仍直接判大魔王守擂获胜
    const stateLimit = engine.createInitialGameState('BOSS_LIMIT', slots, {
      ...DEFAULT_GAME_CONFIG,
      ...sanitizeGameConfig({
        teamMode: 'boss_hunt',
        randomStartCorner: false,
        randomTurnOrder: false,
        maxRounds: 18,
      }),
    });
    stateLimit.bossHuntState!.crackCount = 1;
    for (let i = 0; i < 4; i++) {
      stateLimit.players[1].animals.push({ instanceId: `lim_a_${i}`, animalId: 'm_cat', tileId: `la_${i}`, bonusAttack: 0, acquiredRound: 1 });
      stateLimit.players[2].animals.push({ instanceId: `lim_b_${i}`, animalId: 'm_dog', tileId: `lb_${i}`, bonusAttack: 0, acquiredRound: 1 });
    }
    stateLimit.players[1].animals.push({ instanceId: 'lim_c', animalId: 'm_cat', tileId: 'lc', bonusAttack: 0, acquiredRound: 1 }); // 合计 11/12 只
    stateLimit.players[1].cash = 50000;
    stateLimit.players[2].cash = 50000;
    // @ts-expect-error 调用私有回合上限仲裁
    engine.finishByRoundLimit(stateLimit);
    expect(stateLimit.phase).toBe('GAME_OVER');
    expect(stateLimit.winReason).toBe('round_limit');
    expect(stateLimit.winnerId).toBe(stateLimit.players[0].id);
    expect(stateLimit.winnerTeamId).toBeNull();
    expect(stateLimit.rankings?.find((r) => r.factionRole === 'boss')?.isWinner).toBe(true);
    expect(stateLimit.rankings?.some((r) => r.factionRole === 'alliance' && r.isWinner)).toBe(false);
  });

  it('魔王围猎模式：全 AI 1v3 完整模拟至终局不卡死（支持联合金库与策略卡博弈）', () => {
    const engine = new GameEngine(() => 0.45);
    const ai = new AIController();
    const slots = makeSlots(4).map((s, i) => ({
      ...s,
      isAI: true,
      isBoss: i === 0,
    }));
    let state = engine.createInitialGameState('BOSS_SIM', slots, {
      ...DEFAULT_GAME_CONFIG,
      ...sanitizeGameConfig({
        teamMode: 'boss_hunt',
        teamEconomyMode: 'shared_wallet',
        redStarDuelDice: true,
        maxRounds: 20,
      }),
    });
    let steps = 0;
    while (state.phase !== 'GAME_OVER' && steps < 1200) {
      const actorId = getPendingActorId(state);
      expect(actorId).toBeTruthy();
      const action = ai.decideAction(state);
      expect(action).not.toBeNull();
      state = engine.applyAction(state, actorId!, action!);
      steps += 1;
    }
    expect(state.phase).toBe('GAME_OVER');
    expect(state.rankings).toHaveLength(4);
    expect(state.rankings?.some((r) => r.isWinner)).toBe(true);
  });

  it('魔王围猎模式：勇者联盟支持自定义队色（含联合金库、领地色、黄队对比度及胜利 teamId）', () => {
    const engine = new GameEngine(() => 0.45);
    const slots = makeSlots(4).map((s, i) => ({
      ...s,
      isBoss: i === 0,
    }));
    const state = engine.createInitialGameState('BOSS_COLOR', slots, {
      ...DEFAULT_GAME_CONFIG,
      ...sanitizeGameConfig({
        teamMode: 'boss_hunt',
        teamEconomyMode: 'shared_wallet',
        bossAllianceTeamColor: 'green',
        randomStartCorner: false,
        randomTurnOrder: false,
      }),
    });

    const boss = state.players.find((p) => p.factionRole === 'boss')!;
    const allies = state.players.filter((p) => p.factionRole === 'alliance');
    expect(boss.teamId).toBeUndefined();
    expect(allies.every((a) => a.teamId === 'green')).toBe(true);
    expect(state.teamWallets?.green).toBe(state.config.startingCash * allies.length);
    expect(state.teamWallets?.blue).toBeUndefined();
    expect(getTerritoryColor(boss, state.config.teamMode)).toBe(BOSS_FACTION_META.color);
    expect(getTerritoryColor(allies[0], state.config.teamMode)).toBe('#10B981');
    expect(getBossAllianceTeamMeta('yellow').solidTextColor).toBe('#422006');
    expect(getBossAllianceTeamMeta('green').solidTextColor).toBe('#FFFFFF');

    // 验证勇者合围胜利时 winnerTeamId 同步为自定义的 green
    boss.bankrupt = true;
    // @ts-expect-error 调用私有胜负检查
    expect(engine.checkWinAndFinish(state)).toBe(true);
    expect(state.phase).toBe('GAME_OVER');
    expect(state.winnerTeamId).toBe('green');

    // 验证魔王阵营与勇者阵营分组汇总结果（勇者联盟1组含3人且继承 green 队色，大魔王独立1组）
    const factions = groupRankingsByBossFaction(state.rankings ?? []);
    expect(factions).toHaveLength(2);
    expect(factions[0].factionRole).toBe('alliance');
    expect(factions[0].isWinner).toBe(true);
    expect(factions[0].teamId).toBe('green');
    expect(factions[0].members).toHaveLength(3);
    expect(factions[0].totalCash).toBe(state.teamWallets?.green);
    expect(factions[1].factionRole).toBe('boss');
    expect(factions[1].isWinner).toBe(false);
    expect(factions[1].teamId).toBeNull();
    expect(factions[1].members).toHaveLength(1);
  });
});
