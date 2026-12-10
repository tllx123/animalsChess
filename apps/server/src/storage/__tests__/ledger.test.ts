import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GAME_CONFIG,
  TEAM_IDS,
  getAnimalDef,
  getPendingActorId,
  sanitizeGameConfig,
  type GameState,
  type LobbyPlayerSlot,
  type MatchPlayerLedger,
} from '@animal-monopoly/shared';
import { GameEngine } from '../../engine/GameEngine.js';
import { AIController } from '../../engine/AIController.js';
import { RoomManager, sanitizeRoomForBroadcast } from '../../rooms/RoomManager.js';
import { ProfileStore } from '../ProfileStore.js';
import { createEmptyLedger, parseMatchHighlightsToLedger } from '../ledgerParser.js';
import { buildAttribution, buildTollAttribution } from '../attribution.js';

function createTempStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'animal-monopoly-ledger-'));
  const filePath = path.join(dir, 'animals-chess.db');
  const store = new ProfileStore(filePath);
  return {
    dir,
    filePath,
    store,
    cleanup: () => {
      try {
        store.close();
      } catch {
        // ignore if already closed
      }
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

function makeSlots(count: number, teamMode: 'ffa' | 'fixed_2v2' | 'boss_hunt' = 'ffa'): LobbyPlayerSlot[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `p${idx + 1}`,
    name: `测试玩家${idx + 1}`,
    avatarEmoji: '🦊',
    color: '#E11D48',
    ...(teamMode === 'fixed_2v2' ? { teamId: TEAM_IDS[Math.floor(idx / 2)] } : {}),
    ...(teamMode === 'boss_hunt' ? { isBoss: idx === 0 } : {}),
    isAI: true,
    isLocalHuman: false,
    socketId: null,
    ready: true,
    connected: true,
  }));
}

function runGameToEnd(
  engine: GameEngine,
  initialState: GameState,
  maxSteps = 1600
): GameState {
  const ai = new AIController();
  let state = initialState;
  let steps = 0;
  while (state.phase !== 'GAME_OVER' && steps < maxSteps) {
    const actorId = getPendingActorId(state);
    expect(actorId).toBeTruthy();
    const action = ai.decideAction(state);
    expect(action).not.toBeNull();
    state = engine.applyAction(state, actorId!, action!);
    steps += 1;
  }
  expect(state.phase).toBe('GAME_OVER');
  return state;
}

function calcLedgerCashDelta(l: MatchPlayerLedger): number {
  return l.tollReceived - l.tollPaidOut + l.animalIncome - l.animalSpend + l.wordBonus + l.otherCashNet;
}

describe('P1 战报文本解析与过路费净流归因', () => {
  it('准确解析常规过路费、福祸相依分摊（跳过进入抵债行）、购兽（排除出狱券）与掉包净战力差', () => {
    const players = ['小D', '狂野雄狮AI', '森林熊猫AI'];
    const highlights = [
      '[第3轮] 🐼 森林熊猫AI 踏入 狂野雄狮AI 的【屎壳郎】，支付防守费 100 金币（含天气+20）。',
      '[第4轮] 🤝 🐼 森林熊猫AI 踏入 狂野雄狮AI 的【屎壳郎】（过路费 100），与契约搭档 小D 一人一半（50 / 50）。',
      '[第5轮] 🤝 🐼 森林熊猫AI 踏入 狂野雄狮AI 的【屎壳郎】（过路费 100），与契约搭档 小D 一人一半（50 / 50），现金不足者进入抵债！',
      '[第6轮] 🦁 狂野雄狮AI 花费 493 金币（🌾 丰收祭 85 折，原价 580！）购得【双峰驼】',
      '[第7轮] 🎫 狂野雄狮AI 同意出售！🦊 小D 花费 250 金币购得【出狱券】，立即出狱并可正常掷骰！',
      '[第8轮] 🔀 🦁 狂野雄狮AI 发动【坐骑掉包卡】，用【金钱豹】强行掉包换走了 🦊 小D 的骑行神兽【犀牛】！',
      '非战报格式的一条干扰数据 [未知]',
    ];

    const { ledgerByPlayer, evidenceIndex } = parseMatchHighlightsToLedger(highlights, players);
    expect(ledgerByPlayer['森林熊猫AI'].tollPaidOut).toBe(150);
    expect(ledgerByPlayer['小D'].tollPaidOut).toBe(50);
    expect(ledgerByPlayer['狂野雄狮AI'].tollReceived).toBe(200);
    expect(ledgerByPlayer['狂野雄狮AI'].animalSpend).toBe(493);
    // 出狱券绝不误计入小D的买兽支出
    expect(ledgerByPlayer['小D'].animalSpend).toBe(0);

    const leopard = getAnimalDef('m_leopard');
    const rhino = getAnimalDef('m_rhino');
    expect(ledgerByPlayer['小D'].animalLostPower).toBe(Math.max(0, rhino.attack - leopard.attack));

    const sumPaid = Object.values(ledgerByPlayer).reduce((s, l) => s + l.tollPaidOut, 0);
    const sumRecv = Object.values(ledgerByPlayer).reduce((s, l) => s + l.tollReceived, 0);
    expect(sumPaid).toBe(sumRecv);

    const attribution = buildTollAttribution(
      [
        { playerName: '狂野雄狮AI', ledger: ledgerByPlayer['狂野雄狮AI'], rank: 1 },
        { playerName: '小D', ledger: ledgerByPlayer['小D'], rank: 2 },
        { playerName: '森林熊猫AI', ledger: ledgerByPlayer['森林熊猫AI'], rank: 3 },
      ],
      evidenceIndex
    );
    expect(attribution).toHaveLength(3);
    const pandaAttr = attribution.find((a) => a.playerName === '森林熊猫AI')!;
    expect(pandaAttr.reasons[0].factor).toBe('tollPaidOut');
    expect(pandaAttr.reasons[0].text).toContain('全场第 1');
    expect(pandaAttr.reasons[0].evidence.length).toBe(2);
  });
});

describe('P2 引擎旁路账本、零和/全现金流闭环与走势图采样', () => {
  it('断言1：延迟抵债清偿、福祸相依、破产余款与丰收祭补贴混合场景下 Σ tollPaidOut == Σ tollReceived', () => {
    const engine = new GameEngine(() => 0.42);
    const state = engine.createInitialGameState('TOLL_ZERO_SUM', makeSlots(3), {
      ...DEFAULT_GAME_CONFIG,
      randomStartCorner: false,
      randomTurnOrder: false,
      ecoWeather: true,
    });

    const p1 = state.players[0];
    const p2 = state.players[1];
    const p3 = state.players[2];

    // 启用丰收祭天气以便测试银行补贴不误计入 tollReceived
    state.ecoWeather = {
      currentId: 'harvest',
      startedRound: 1,
      nextSwitchRound: 10,
      cycleIndex: 0,
      history: ['harvest'],
    };

    const boardEntries = Object.entries(state.board);
    const entryA = boardEntries.find(([, t]) => t.animalId === 'm_elephant') ?? boardEntries[1];
    const entryB = boardEntries.find(([, t]) => t.animalId === 'm_rhino') ?? boardEntries[2];
    const [tileAId, tileA] = entryA;
    const [tileBId] = entryB;
    expect(tileA).toBeTruthy();

    // 1) 即付 + 丰收祭补贴：p1 付给 p2
    // @ts-expect-error 测试通过内部动作绑定测试环境
    engine.currentActionState = state;
    p1.cash = 3000;
    p2.cash = 1000;
    // @ts-expect-error 直接调用 settleAnimalToll 验证即付 + 银行补贴分支
    engine.settleAnimalToll(state, p1, p2, { id: tileAId, name: '领地A', type: 'animal' }, getAnimalDef(tileA.animalId!), 400, 100);

    // 2) 福祸相依即付：p1 与 p3 结契共同承担给 p2 的 250 过路费
    p1.fateBond = {
      partnerId: p3.id,
      partnerName: p3.name,
      role: 'initiator',
      ownerPlayerId: p1.id,
    };
    p3.fateBond = {
      partnerId: p1.id,
      partnerName: p1.name,
      role: 'partner',
      ownerPlayerId: p1.id,
    };
    p3.cash = 500;
    // @ts-expect-error 直接调用 settleAnimalToll 验证福祸相依分摊分支
    engine.settleAnimalToll(state, p1, p2, { id: tileAId, name: '领地A', type: 'animal' }, getAnimalDef(tileA.animalId!), 250);
    p1.fateBond = undefined;
    p3.fateBond = undefined;

    // 3) 延迟抵债卖兽还清：p3 现金不足 300 触发抵债，卖掉一只动物还清 300 给 p2
    p3.cash = 50;
    p3.animals.push({ instanceId: 'a_sell', animalId: 'm_elephant', tileId: tileBId, bonusAttack: 0, acquiredRound: 1 });
    state.board[tileBId].ownerId = p3.id;
    // @ts-expect-error 触发抵债队列
    engine.settleAnimalToll(state, p3, p2, { id: tileAId, name: '领地A', type: 'animal' }, getAnimalDef(tileA.animalId!), 300);
    // @ts-expect-error 清除内部绑定后走正规 applyAction 抵债动作
    engine.currentActionState = null;

    expect(state.phase).toBe('DEBT_SETTLE');
    const afterSell = engine.applyAction(state, p3.id, {
      type: 'DEBT_SELL_ANIMALS',
      animalInstanceIds: ['a_sell'],
    });

    // 4) 破产清算转交余款：p3 再次大额欠费 p2 并宣告破产，仅将剩余现金转交给 p2
    // @ts-expect-error 测试破产转交过路费余款
    engine.currentActionState = afterSell;
    p3.cash = 180;
    // @ts-expect-error 触发大额过路费欠债
    engine.settleAnimalToll(afterSell, p3, p2, { id: tileAId, name: '领地A', type: 'animal' }, getAnimalDef(tileA.animalId!), 2000);
    // @ts-expect-error 释放绑定走正规 applyAction
    engine.currentActionState = null;

    const finalState = engine.applyAction(afterSell, p3.id, { type: 'DEBT_DECLARE_BANKRUPT' });
    const ledgers = Object.values(finalState.ledgerByPlayer ?? {});
    const sumPaid = ledgers.reduce((s, l) => s + l.tollPaidOut, 0);
    const sumRecv = ledgers.reduce((s, l) => s + l.tollReceived, 0);
    // 400(即付) + 250(福祸相依分摊) + 300(延迟抵债清偿) + 180(破产转交余款) = 1130，不含丰收祭银行补贴
    expect(sumPaid).toBe(1130);
    expect(sumPaid).toBe(sumRecv);
    // p2 的 ecoSetHits 仅在第 1 次传入 synergyExtra=100 时触发累加
    expect(finalState.ledgerByPlayer?.[p2.id]?.ecoSetHits).toBe(1);
  });

  it('断言2 & 走势图：FFA 全 AI 完整跑局实现全现金流误差=0闭环，且末轮走势 assets 与 rankings 一致', () => {
    const engine = new GameEngine(() => 0.37);
    const initial = engine.createInitialGameState('FFA_LEDGER_SIM', makeSlots(4, 'ffa'), {
      ...DEFAULT_GAME_CONFIG,
      ...sanitizeGameConfig({
        teamMode: 'ffa',
        winAnimalCount: 6,
        maxRounds: 18,
        redStarDuelDice: true,
        ecoWeather: true,
        animalAuction: true,
      }),
    });

    const startCashById = new Map(initial.players.map((p) => [p.id, p.cash]));
    const ended = runGameToEnd(engine, initial);

    for (const p of ended.players) {
      const l = ended.ledgerByPlayer?.[p.id] ?? createEmptyLedger('engine');
      const netCash = calcLedgerCashDelta(l);
      const actualDelta = p.cash - (startCashById.get(p.id) ?? 0);
      expect(netCash).toBe(actualDelta);
    }

    const timeline = ended.timeline ?? [];
    expect(timeline.length).toBeGreaterThan(0);
    const lastSample = timeline[timeline.length - 1];
    expect(lastSample.round).toBe(ended.round);
    for (const r of ended.rankings ?? []) {
      const subj = lastSample.subjects.find((s) => s.kind === 'player' && s.subject === r.playerName);
      expect(subj).toBeTruthy();
      expect(subj!.assets).toBe(r.bankrupt ? 0 : r.totalAssets);
      expect(subj!.animals).toBe(r.bankrupt ? 0 : r.animalCount);
    }
  });

  it('断言2 & 走势图：fixed_2v2 共享金库模式同队全员现金流精确闭合，且走势图不重复算队库', () => {
    const engine = new GameEngine(() => 0.41);
    const initial = engine.createInitialGameState('TEAM_SHARED_SIM', makeSlots(4, 'fixed_2v2'), {
      ...DEFAULT_GAME_CONFIG,
      ...sanitizeGameConfig({
        teamMode: 'fixed_2v2',
        teamEconomyMode: 'shared_wallet',
        teamWinAnimalCount: 8,
        maxRounds: 18,
        redStarDuelDice: true,
      }),
    });

    const startWalletByTeam = new Map<string, number>();
    for (const tid of ['red', 'blue']) {
      startWalletByTeam.set(tid, initial.teamWallets?.[tid as 'red' | 'blue'] ?? 0);
    }

    const ended = runGameToEnd(engine, initial);

    for (const tid of ['red', 'blue'] as const) {
      const members = ended.players.filter((p) => p.teamId === tid);
      const teamNetFlow = members.reduce((sum, m) => {
        const l = ended.ledgerByPlayer?.[m.id] ?? createEmptyLedger('engine');
        return sum + calcLedgerCashDelta(l);
      }, 0);
      const finalWallet = ended.teamWallets?.[tid] ?? 0;
      const startWallet = startWalletByTeam.get(tid) ?? 0;
      expect(teamNetFlow).toBe(finalWallet - startWallet);
    }

    const lastSample = ended.timeline?.[ended.timeline.length - 1];
    expect(lastSample).toBeTruthy();
    for (const tid of ['red', 'blue'] as const) {
      const subj = lastSample!.subjects.find((s) => s.kind === 'team' && s.subject === tid);
      expect(subj).toBeTruthy();
      const rankingAssets = (ended.rankings ?? [])
        .filter((r) => r.teamId === tid)
        .reduce((s, r) => s + (r.bankrupt ? 0 : r.totalAssets), 0);
      expect(subj!.assets).toBe(rankingAssets);
    }
  });

  it('走势图：魔王围猎回合上限守擂与破产淘汰均正确采样 boss/alliance 双向进度数据', () => {
    const engine = new GameEngine(() => 0.45);
    const initial = engine.createInitialGameState('BOSS_TIMELINE_SIM', makeSlots(4, 'boss_hunt'), {
      ...DEFAULT_GAME_CONFIG,
      ...sanitizeGameConfig({
        teamMode: 'boss_hunt',
        teamEconomyMode: 'shared_wallet',
        maxRounds: 8,
      }),
    });

    const ended = runGameToEnd(engine, initial);
    const timeline = ended.timeline ?? [];
    expect(timeline.length).toBeGreaterThan(0);
    const last = timeline[timeline.length - 1];
    const bossSubj = last.subjects.find((s) => s.kind === 'faction' && s.subject === 'boss');
    const allySubj = last.subjects.find((s) => s.kind === 'faction' && s.subject === 'alliance');
    expect(bossSubj).toBeTruthy();
    expect(allySubj).toBeTruthy();
    expect(typeof bossSubj!.extra?.bankruptAllies).toBe('number');
    expect(typeof allySubj!.extra?.crackCount).toBe('number');
  });

  it('断言3 & 广播裁剪：recordGameResult DB 幂等、RoomManager matchId 回填、进行中态裁剪与终局保留', () => {
    const tmp = createTempStore();
    try {
      const manager = new RoomManager(() => {}, tmp.store);
      const { room } = manager.createRoom('sock1', '房主小狐');
      manager.addBotOrLocalPlayer('sock1', 'ai', '电脑A');
      manager.addBotOrLocalPlayer('sock1', 'ai', '电脑B');
      manager.addBotOrLocalPlayer('sock1', 'ai', '电脑C');
      const started = manager.startGame('sock1');

      // 构造进行中态包含账本和采样，验证广播裁剪但原快照完整
      started.game!.ledgerByPlayer = {
        [started.game!.players[0].id]: createEmptyLedger('engine'),
      };
      started.game!.timeline = [{ round: 1, ts: Date.now(), subjects: [] }];
      const lightBroadcast = sanitizeRoomForBroadcast(started);
      expect(lightBroadcast.game?.ledgerByPlayer).toBeUndefined();
      expect(lightBroadcast.game?.timeline).toBeUndefined();
      expect(started.game?.ledgerByPlayer).toBeDefined();
      expect(started.game?.timeline).toBeDefined();

      // 开启全员托管以便由 AIController 推进到终局，并连续调用两次 recordGameResult 验证严格幂等
      for (const p of started.game!.players) {
        p.autoManaged = true;
      }
      const engine = new GameEngine(() => 0.44);
      const ended = runGameToEnd(engine, started.game!);
      room.game = ended;
      // @ts-expect-error 调用私有终局入库方法测试防重入与 matchId 回填
      manager.finalizeGameIfNeeded(room);
      const firstMatchId = room.game.matchId;
      expect(typeof firstMatchId).toBe('number');

      // GAME_OVER 态广播不再裁剪
      const finalBroadcast = sanitizeRoomForBroadcast(room);
      expect(finalBroadcast.game?.matchId).toBe(firstMatchId);
      expect(finalBroadcast.game?.timeline?.length).toBeGreaterThan(0);

      // 绕过 RoomManager 内存锁直接二次调用 ProfileStore.recordGameResult，验证 DB 级幂等
      const secondMatchId = tmp.store.recordGameResult(room.game);
      expect(secondMatchId).toBe(firstMatchId);

      const detail = tmp.store.getMatchDetail(firstMatchId!);
      expect(detail).not.toBeNull();
      expect(detail!.ledger).toBeDefined();
      expect(Object.values(detail!.ledger!).every((l) => l.source === 'engine')).toBe(true);
      expect(detail!.timeline?.length).toBeGreaterThan(0);

      const lb = tmp.store.getLeaderboard(50, 'all');
      const winnerEntry = lb.find((e) => e.name === detail!.winnerName);
      expect(winnerEntry?.gamesPlayed).toBe(1);
    } finally {
      tmp.cleanup();
    }
  });
});

describe('P3 三模式完整归因、扩展证据索引与 P4 按轮次战报查询', () => {
  it('三模式归因：FFA 冠军输出领先项；固定组队按队聚合附占比；魔王围猎严禁混算魔王与勇者', () => {
    const emptyEv = new Map<string, string[]>();

    // 1) FFA 个人混战
    const ffaPlayers = [
      {
        playerName: '冠军狮',
        rank: 1,
        isWinner: true,
        ledger: { ...createEmptyLedger('engine'), tollReceived: 1400, tollPaidOut: 120, duelWin: 3 },
      },
      {
        playerName: '失血狐',
        rank: 2,
        isWinner: false,
        ledger: { ...createEmptyLedger('engine'), tollReceived: 1200, tollPaidOut: 1500, duelWin: 3 },
      },
      {
        playerName: '慢节奏熊',
        rank: 3,
        isWinner: false,
        ledger: { ...createEmptyLedger('engine'), tollReceived: 1200, tollPaidOut: 150, duelWin: 3, animalLostPower: 2100 },
      },
    ];
    const ffaAttr1 = buildAttribution(ffaPlayers, emptyEv, 'ffa');
    const ffaAttr2 = buildAttribution(ffaPlayers, emptyEv, 'ffa');
    expect(ffaAttr1).toEqual(ffaAttr2); // 确定性纯函数

    const champAttr = ffaAttr1.find((a) => a.playerName === '冠军狮')!;
    expect(champAttr.reasons[0].text).not.toContain('最大失血');
    expect(champAttr.reasons.some((r) => r.factor === 'tollReceived' || r.factor === 'duelWin')).toBe(true);

    const foxAttr = ffaAttr1.find((a) => a.playerName === '失血狐')!;
    expect(foxAttr.reasons[0].factor).toBe('tollPaidOut');
    expect(foxAttr.reasons[0].text).toContain('最大失血');

    const bearAttr = ffaAttr1.find((a) => a.playerName === '慢节奏熊')!;
    expect(bearAttr.reasons[0].factor).toBe('animalLostPower');

    // 2) 固定组队 fixed_2v2：同队聚合对比并附带个人占比
    const teamPlayers = [
      {
        playerName: '红A',
        rank: 1,
        isWinner: true,
        teamId: 'red',
        ledger: { ...createEmptyLedger('engine'), tollReceived: 900, duelWin: 2 },
      },
      {
        playerName: '红B',
        rank: 1,
        isWinner: true,
        teamId: 'red',
        ledger: { ...createEmptyLedger('engine'), tollReceived: 300, duelWin: 1 },
      },
      {
        playerName: '蓝A',
        rank: 2,
        isWinner: false,
        teamId: 'blue',
        ledger: { ...createEmptyLedger('engine'), tollPaidOut: 1100, tollReceived: 100 },
      },
      {
        playerName: '蓝B',
        rank: 2,
        isWinner: false,
        teamId: 'blue',
        ledger: { ...createEmptyLedger('engine'), tollPaidOut: 100, tollReceived: 100 },
      },
    ];
    const teamAttr = buildAttribution(teamPlayers, emptyEv, 'fixed_2v2');
    const redAAttr = teamAttr.find((a) => a.playerName === '红A')!;
    const redBAttr = teamAttr.find((a) => a.playerName === '红B')!;
    expect(redAAttr.reasons.some((r) => r.text.includes('占本队'))).toBe(true);
    expect(redAAttr.reasons.every((r) => !r.text.includes('最大失血'))).toBe(true);
    expect(redBAttr.reasons.some((r) => r.text.includes('占本队'))).toBe(true);

    // 3) 魔王围猎 boss_hunt：魔王离群数值绝不污染勇者盟内归因
    const baseAllies = [
      {
        playerName: '勇者1',
        rank: 1,
        isWinner: false,
        factionRole: 'alliance' as const,
        ledger: { ...createEmptyLedger('engine'), tollReceived: 400, duelWin: 2, tollPaidOut: 100 },
      },
      {
        playerName: '勇者2',
        rank: 2,
        isWinner: false,
        factionRole: 'alliance' as const,
        ledger: { ...createEmptyLedger('engine'), tollReceived: 100, duelWin: 0, tollPaidOut: 900 },
      },
    ];
    const normalBoss = {
      playerName: '大魔王',
      rank: 1,
      isWinner: true,
      factionRole: 'boss' as const,
      ledger: { ...createEmptyLedger('engine'), tollReceived: 1200, duelWin: 4 },
    };
    const extremeBoss = {
      ...normalBoss,
      ledger: { ...createEmptyLedger('engine'), tollReceived: 999999, duelWin: 999, animalSpend: 888888 },
    };
    const resNormal = buildAttribution([normalBoss, ...baseAllies], emptyEv, 'boss_hunt');
    const resExtreme = buildAttribution([extremeBoss, ...baseAllies], emptyEv, 'boss_hunt');
    expect(resNormal.filter((a) => a.playerName !== '大魔王')).toEqual(
      resExtreme.filter((a) => a.playerName !== '大魔王')
    );

    // 4) parsed 历史局不评估未解析的 0 因子
    const parsedAttr = buildAttribution(
      [
        {
          playerName: '甲',
          rank: 1,
          isWinner: true,
          ledger: { ...createEmptyLedger('parsed'), tollReceived: 500, tollPaidOut: 100 },
        },
        {
          playerName: '乙',
          rank: 2,
          isWinner: false,
          ledger: { ...createEmptyLedger('parsed'), tollReceived: 100, tollPaidOut: 600 },
        },
      ],
      emptyEv,
      'ffa'
    );
    expect(parsedAttr[1].reasons.every((r) => ['tollPaidOut', 'tollReceived', 'animalSpend', 'animalLostPower'].includes(r.factor))).toBe(true);
  });

  it('扩展证据索引：采集生态套加租、字牌奖金、抵债变卖与红星决斗战报而不改写 parsed 数值', () => {
    const players = ['小狐', '大狮'];
    const highlights = [
      '[第2轮] 🦊 小狐 踏入 大狮 的【狮子】，支付防守费 400 金币（含草原套装+100）。',
      '[第4轮] 💸 🦊 小狐 折价变卖了【角马】，收回 300 金币（当前现金 350）。',
      '[第5轮] ⚔️ 红星决斗：大狮【狮子(1400)】VS 小狐【花豹(900)】 —— 大狮击败小狐夺走【花豹】！',
      '[第6轮] 🤝 字牌共享立功！小狐 与队友 大狮 联手集齐【草原霸主】，平分 400 金币！',
      '[第7轮] 💀 🦁 大狮 射出【断魂暗箭】！🦊 小狐 的骑行战兽【犀牛】不幸阵亡，对应领地恢复无主！',
    ];
    const { ledgerByPlayer, evidenceIndex } = parseMatchHighlightsToLedger(highlights, players);

    // parsed 估算值保持 P1 原口径（决斗/字牌不虚增数字）
    expect(ledgerByPlayer['小狐'].tollPaidOut).toBe(400);
    expect(ledgerByPlayer['大狮'].tollReceived).toBe(400);
    expect(ledgerByPlayer['大狮'].duelWin).toBe(0);

    expect(evidenceIndex.get('大狮::ecoSetHits')).toHaveLength(1);
    expect(evidenceIndex.get('小狐::animalIncome')).toHaveLength(1);
    expect(evidenceIndex.get('大狮::duelWin')).toHaveLength(1);
    expect(evidenceIndex.get('小狐::duelLoss')).toHaveLength(1);
    expect(evidenceIndex.get('小狐::wordBonus')).toHaveLength(1);
    // 决斗夺走 + 狙杀阵亡 = 2 条失兽证据
    expect(evidenceIndex.get('小狐::animalLostPower')).toHaveLength(2);
  });

  it('按轮次查询战报接口：ProfileStore.getMatchHighlights(matchId, offset, limit, round) 精准过滤', () => {
    const tmp = createTempStore();
    try {
      const engine = new GameEngine(() => 0.45);
      const state = engine.createInitialGameState('ROUND_QUERY', makeSlots(2, 'ffa'), {
        ...DEFAULT_GAME_CONFIG,
        randomStartCorner: false,
        randomTurnOrder: false,
        winAnimalCount: 5,
        maxRounds: 4,
      });
      const ended = runGameToEnd(engine, state);
      const matchId = tmp.store.recordGameResult(ended, [
        '[第3轮] 🦁 测试玩家2 支付防守费 100 金币。',
        '[第2轮] 🦊 测试玩家1 购得【角马】',
        '[第2轮] 🦊 测试玩家1 触发奇遇',
        '[第1轮] 游戏开始',
      ]);
      expect(matchId).toBeTruthy();

      const r2Page = tmp.store.getMatchHighlights(matchId!, 0, 20, 2);
      expect(r2Page).not.toBeNull();
      expect(r2Page!.round).toBe(2);
      expect(r2Page!.total).toBe(2);
      expect(r2Page!.items).toHaveLength(2);
      expect(r2Page!.items.every((line) => line.startsWith('[第2轮]'))).toBe(true);
      expect(r2Page!.hasMore).toBe(false);

      const r2Paged = tmp.store.getMatchHighlights(matchId!, 0, 1, 2);
      expect(r2Paged!.items).toHaveLength(1);
      expect(r2Paged!.total).toBe(2);
      expect(r2Paged!.hasMore).toBe(true);
    } finally {
      tmp.cleanup();
    }
  });
});
