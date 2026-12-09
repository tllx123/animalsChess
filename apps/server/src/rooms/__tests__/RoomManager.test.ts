import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import { RoomManager } from '../RoomManager.js';
import {
  ProfileStore,
  normalizeClientIp,
  sanitizeAvatarImage,
} from '../../storage/ProfileStore.js';
import {
  DEFAULT_GAME_CONFIG,
  getPendingActorId,
  getRankRewardList,
  getRankRewardScore,
  getTeamRankRewardList,
  getTeamRankRewardScore,
  type GameState,
} from '@animal-monopoly/shared';

function createTempStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'animal-monopoly-profile-'));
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

describe('RoomManager 联机房间、热座与 AI 托管集成测试', () => {
  it('支持创建房间、房间码加入、添加AI/本地玩家、开局与权限隔离', () => {
    const tmp = createTempStore();
    const updates: number[] = [];
    const manager = new RoomManager(() => {
      updates.push(Date.now());
    }, tmp.store);

    // 1. 房主创建房间
    const { room, mySlotId: hostId } = manager.createRoom('sock_host', '房主小狐');
    expect(room.slots).toHaveLength(1);
    expect(room.hostSlotId).toBe(hostId);

    // 2. 在线好友通过房间码加入
    const { mySlotId: guestId } = manager.joinRoom('sock_guest', room.roomId, '好友熊猫');
    expect(room.slots).toHaveLength(2);

    // 非房主不能添加 AI
    expect(() => manager.addBotOrLocalPlayer('sock_guest', 'ai')).toThrow('只有房主');

    // 3. 房主添加 1 个本地同屏玩家 + 1 个 AI 电脑
    manager.addBotOrLocalPlayer('sock_host', 'local', '同屏妹妹');
    manager.addBotOrLocalPlayer('sock_host', 'ai', '电脑狮');
    expect(room.slots).toHaveLength(4);

    // 4. 房主开局（随机顺序打乱后，仍须严格校验证明只有当前轮到的玩家所属 socket 才能操作）
    const started = manager.startGame('sock_host');
    expect(started.status).toBe('playing');
    expect(started.game?.players).toHaveLength(4);

    // 好友不能越权替房主投开局选角骰子
    expect(() =>
      manager.handleGameAction('sock_guest', hostId, { type: 'ROLL_START_CORNER' })
    ).toThrow();

    // 找到当前轮到的真实现场玩家（或推动到某个非AI槽位/直接用房主测试随机顺序或跳过）
    // 让随机回合中轮到的第 1 位玩家若是房主/本地/客座都能由正确 socket 正常推进
    const firstPlayer = started.game!.players[started.game!.currentPlayerIndex];
    if (!firstPlayer.isAI) {
      const actorSock = firstPlayer.id === guestId ? 'sock_guest' : 'sock_host';
      manager.handleGameAction(actorSock, firstPlayer.id, { type: 'ROLL_START_CORNER' });
      if (started.game?.phase === 'START_CORNER_PICK') {
        manager.handleGameAction(actorSock, firstPlayer.id, {
          type: 'PICK_START_CORNER',
          cornerNodeId: 'n_start',
        });
      }
      expect(started.game?.logs.length).toBeGreaterThan(1);
    }
    expect(updates.length).toBeGreaterThan(0);

    // 5. 断线重连测试：好友断开后凭相同昵称重连恢复在线状态
    manager.handleDisconnect('sock_guest');
    expect(room.slots.find((s) => s.id === guestId)?.connected).toBe(false);

    const rejoined = manager.joinRoom('sock_guest_new', room.roomId, '好友熊猫');
    expect(rejoined.mySlotId).toBe(guestId);
    expect(room.slots.find((s) => s.id === guestId)?.connected).toBe(true);
    tmp.cleanup();
  });

  it('AI 回合应自动定时执行直至切回人类玩家', () => {
    const tmp = createTempStore();
    vi.useFakeTimers();
    const manager = new RoomManager(() => {}, tmp.store);
    const { room, mySlotId: hostId } = manager.createRoom('sock_h', '人类玩家');
    manager.addBotOrLocalPlayer('sock_h', 'ai', 'AI对手');
    manager.startGame('sock_h');

    // 无论开局随机先手是人类还是 AI，交替推进人类决策与 AI 定时托管，直至平稳进入第 1 轮并切回人类
    let guard = 0;
    while (room.game && room.game.phase !== 'GAME_OVER' && room.game.round < 1 && guard < 20) {
      const cur = room.game.players[room.game.currentPlayerIndex];
      if (cur.isAI) {
        vi.advanceTimersByTime(120000);
      } else {
        const p = room.game.phase;
        if (p === 'START_CORNER_ROLL') manager.handleGameAction('sock_h', hostId, { type: 'ROLL_START_CORNER' });
        else if (p === 'START_CORNER_PICK') manager.handleGameAction('sock_h', hostId, { type: 'PICK_START_CORNER', cornerNodeId: 'n_start' });
        else if (p === 'WAIT_ROLL') manager.handleGameAction('sock_h', hostId, { type: 'ROLL_DICE' });
        else if (p === 'FORK_CHOICE') manager.handleGameAction('sock_h', hostId, { type: 'ROLL_FORK_DICE' });
        else if (p === 'BUY_PROMPT') manager.handleGameAction('sock_h', hostId, { type: 'BUY_DECISION', buy: false });
        else if (p === 'CHANCE_DRAW') manager.handleGameAction('sock_h', hostId, { type: 'CHANCE_DRAW' });
        else if (p === 'CHANCE_DISPLAY') manager.handleGameAction('sock_h', hostId, { type: 'CHANCE_CONFIRM' });
        else if (p === 'STAR_BLUE_CONFIRM') manager.handleGameAction('sock_h', hostId, { type: 'STAR_BLUE_CONFIRM' });
        else if (p === 'STAR_YELLOW_CONFIRM') manager.handleGameAction('sock_h', hostId, { type: 'STAR_YELLOW_CONFIRM', accept: false });
        else break;
      }
      guard++;
    }
    expect(room.game?.round).toBeGreaterThanOrEqual(1);

    vi.useRealTimers();
    tmp.cleanup();
  });

  it('ProfileStore 按 IP 持久化记住改名后的昵称，且终局按开局人数动态名次(5人局 6/3/1/0/0)累计人类积分榜', () => {
    const tmp = createTempStore();
    let reloaded: ProfileStore | null = null;
    let storeAfter: ProfileStore | null = null;
    try {
      expect(normalizeClientIp('::ffff:192.168.1.88')).toBe('192.168.1.88');
      expect(normalizeClientIp('::ffff:192.168.1.88:54321')).toBe('192.168.1.88');
      expect(normalizeClientIp('192.168.1.88:54321')).toBe('192.168.1.88');
      expect(normalizeClientIp('::1')).toBe('127.0.0.1');
      expect(normalizeClientIp('[::1]:54321')).toBe('127.0.0.1');
      expect(normalizeClientIp('[2001:DB8::A1]:443')).toBe('2001:db8::a1');
      expect(normalizeClientIp('fe80::1%eth0')).toBe('fe80::1');
      expect(normalizeClientIp('unknown, 203.0.113.9:32001, 10.0.0.1')).toBe('203.0.113.9');

      // 同一 IP 首次改名 -> 源端口或格式变化后再改名 -> 重启加载仍记住最后一次改的名字
      tmp.store.saveNicknameForIp('::ffff:192.168.1.88:51001', '初代探险家', '🦊');
      tmp.store.saveNicknameForIp('192.168.1.88:52999', '霸气虎王', '🐯');

      reloaded = new ProfileStore(tmp.filePath);
      const profile = reloaded.getProfileByIp('::ffff:192.168.1.88');
      expect(profile.nickname).toBe('霸气虎王');
      expect(profile.avatarEmoji).toBe('🐯');

      // IPv6 端口/大小写变动下同样应命中同一个档案
      reloaded.saveNicknameForIp('[2001:DB8::A1]:60001', '冰原企鹅', '🐧');
      const ipv6Profile = reloaded.getProfileByIp('2001:db8::a1');
      expect(ipv6Profile.nickname).toBe('冰原企鹅');
      expect(ipv6Profile.avatarEmoji).toBe('🐧');

      const mockStartedAt = 1_700_000_000_000;
      const mockFinishedAt = 1_700_000_754_000;
      // 模拟 5 人对局（4名真人 + 1名AI）：5 人局第1名+6, 第2名+3(AI也累计总榜), 第3名+1, 第4名0, 第5名0
      const mockGame = {
        roomId: 'RANK1',
        round: 5,
        currentPlayerIndex: 0,
        phase: 'GAME_OVER',
        startedAt: mockStartedAt,
        finishedAt: mockFinishedAt,
        config: { winAnimalCount: 10 } as GameState['config'],
        players: [
          {
            id: 'p1',
            name: '霸气虎王',
            isAI: false,
            ridingAnimalId: 'a1',
            completedWordSets: 1,
            animals: [{ instanceId: 'a1', animalId: 'm_tiger', tileId: 't1', bonusAttack: 200, acquiredRound: 1 }],
          },
          { id: 'p2', name: '机灵狐狸AI', isAI: true, animals: [] },
          { id: 'p3', name: '雪域狼王', isAI: false, animals: [] },
          { id: 'p4', name: '闪电兔', isAI: false, animals: [] },
          { id: 'p5', name: '迟到龟', isAI: false, animals: [] },
        ] as GameState['players'],
        board: {},
        pendingAction: null,
        lastStep: null,
        logs: [{ id: 'l1', round: 5, timestamp: 1, type: 'win', message: '霸气虎王率先集齐 10 只动物获胜！' }],
        winnerId: 'p1',
        rankings: [
          { rank: 1, playerId: 'p1', playerName: '霸气虎王', avatarEmoji: '🐯', color: '#E11D48', animalCount: 10, cash: 500, animalValue: 3000, totalAssets: 3500, isWinner: true, bankrupt: false },
          { rank: 2, playerId: 'p2', playerName: '机灵狐狸AI', avatarEmoji: '🦊', color: '#2563EB', animalCount: 6, cash: 1200, animalValue: 2000, totalAssets: 3200, isWinner: false, bankrupt: false },
          { rank: 3, playerId: 'p3', playerName: '雪域狼王', avatarEmoji: '🐺', color: '#16A34A', animalCount: 5, cash: 800, animalValue: 1800, totalAssets: 2600, isWinner: false, bankrupt: false },
          { rank: 4, playerId: 'p4', playerName: '闪电兔', avatarEmoji: '🐰', color: '#D97706', animalCount: 3, cash: 400, animalValue: 900, totalAssets: 1300, isWinner: false, bankrupt: false },
          { rank: 5, playerId: 'p5', playerName: '迟到龟', avatarEmoji: '🐢', color: '#EA580C', animalCount: 1, cash: 100, animalValue: 300, totalAssets: 400, isWinner: false, bankrupt: false },
        ],
      } as GameState;

      reloaded.recordGameResult(mockGame);
      expect(mockGame.rankings![0].scoreEarned).toBe(6);
      expect(mockGame.rankings![0].totalScore).toBe(6);
      expect(mockGame.rankings![1].isAI).toBe(true);
      expect(mockGame.rankings![1].scoreEarned).toBe(3);
      expect(mockGame.rankings![1].totalScore).toBe(3);
      expect(mockGame.rankings![2].scoreEarned).toBe(1);
      expect(mockGame.rankings![3].scoreEarned).toBe(0);
      expect(mockGame.rankings![4].scoreEarned).toBe(0);

      // 霸气虎王在 5 人局再赢第 2 名 (+3)，总分累计为 9；模拟无 startedAt 的旧格式记录
      const mockGame2 = {
        ...mockGame,
        roomId: 'RANK2',
        startedAt: undefined,
        finishedAt: undefined,
        rankings: [
          { rank: 2, playerId: 'p1', playerName: '霸气虎王', avatarEmoji: '🐯', color: '#E11D48', animalCount: 5, cash: 900, animalValue: 1500, totalAssets: 2400, isWinner: false, bankrupt: false },
        ],
      } as GameState;
      reloaded.recordGameResult(mockGame2);

      storeAfter = new ProfileStore(tmp.filePath);
      const lbAll = storeAfter.getLeaderboard(50, 'all');
      expect(lbAll.map((x) => x.name)).toContain('机灵狐狸AI');
      expect(lbAll.find((x) => x.name === '机灵狐狸AI')).toEqual(
        expect.objectContaining({ isAI: true, avatarEmoji: '🦊', totalScore: 3, secondCount: 1 })
      );

      const lbHuman = storeAfter.getLeaderboard(50, 'human');
      expect(lbHuman.map((x) => x.name)).not.toContain('机灵狐狸AI');
      expect(lbHuman[0]).toEqual(
        expect.objectContaining({
          name: '霸气虎王',
          isAI: false,
          avatarEmoji: '🐯',
          totalScore: 9,
          gamesPlayed: 2,
          firstCount: 1,
          secondCount: 1,
        })
      );
      expect(lbHuman.find((x) => x.name === '雪域狼王')?.avatarEmoji).toBe('🐺');
      expect(lbHuman.find((x) => x.name === '雪域狼王')?.totalScore).toBe(1);
      expect(lbHuman.find((x) => x.name === '闪电兔')?.totalScore).toBe(0);
      expect(lbHuman.find((x) => x.name === '迟到龟')?.totalScore).toBe(0);
      const matchHistory = storeAfter.getMatchHistory();
      expect(matchHistory).toHaveLength(2);
      const rank1Summary = matchHistory.find((m) => m.roomId === 'RANK1');
      const rank2Summary = matchHistory.find((m) => m.roomId === 'RANK2');
      expect(rank1Summary).toEqual(
        expect.objectContaining({
          startedAt: mockStartedAt,
          finishedAt: mockFinishedAt,
          durationMs: 754_000,
        })
      );
      expect(rank2Summary).toEqual(
        expect.objectContaining({
          startedAt: null,
          durationMs: null,
        })
      );
      expect(rank2Summary?.finishedAt).toBeGreaterThan(0);

      // 校验单玩家每局历史与单局详情查询
      const tigerMatches = storeAfter.getPlayerMatches('霸气虎王');
      expect(tigerMatches.history?.totalScore).toBe(9);
      expect(tigerMatches.matches).toHaveLength(2);
      expect(tigerMatches.matches.map((m) => m.roomId)).toEqual(['RANK2', 'RANK1']);
      expect(tigerMatches.matches[0].startedAt).toBeNull();
      expect(tigerMatches.matches[0].durationMs).toBeNull();
      expect(tigerMatches.matches[1].startedAt).toBe(mockStartedAt);
      expect(tigerMatches.matches[1].finishedAt).toBe(mockFinishedAt);
      expect(tigerMatches.matches[1].durationMs).toBe(754_000);

      const rank1MatchId = tigerMatches.matches[1].matchId;
      const detail = storeAfter.getMatchDetail(rank1MatchId);
      expect(detail).not.toBeNull();
      expect(detail?.roomId).toBe('RANK1');
      expect(detail?.startedAt).toBe(mockStartedAt);
      expect(detail?.finishedAt).toBe(mockFinishedAt);
      expect(detail?.durationMs).toBe(754_000);
      expect(detail?.players).toHaveLength(5);
      expect(detail?.players[0].animals?.[0]).toEqual(
        expect.objectContaining({ animalId: 'm_tiger', bonusAttack: 200 })
      );
      expect(detail?.players[0].ridingAnimalName).toBeDefined();
      expect(detail?.highlights[0]).toContain('霸气虎王率先集齐');
      expect(detail?.highlightsTotal).toBe(1);
      expect(detail?.hasMoreHighlights).toBe(false);

      // 校验 45 条战报归档与分页下拉加载接口
      const manyLogs = Array.from({ length: 45 }, (_, idx) => ({
        id: `hl_${idx}`,
        round: 45 - idx,
        timestamp: 1000 + idx,
        type: 'system' as const,
        message: `战报事件#${idx + 1}`,
      }));
      const mockManyLogsGame = {
        ...mockGame,
        roomId: 'RANK_HL_45',
        logs: manyLogs,
      } as GameState;
      reloaded.recordGameResult(mockManyLogsGame);
      const storeHighlights = new ProfileStore(tmp.filePath);
      try {
        const latestMatches = storeHighlights.getPlayerMatches('霸气虎王');
        const hlMatchId = latestMatches.matches.find((m) => m.roomId === 'RANK_HL_45')!.matchId;
        const hlDetail = storeHighlights.getMatchDetail(hlMatchId);
        expect(hlDetail?.highlights).toHaveLength(20);
        expect(hlDetail?.highlightsTotal).toBe(45);
        expect(hlDetail?.hasMoreHighlights).toBe(true);
        expect(hlDetail?.highlights[0]).toContain('战报事件#1');

        const page2 = storeHighlights.getMatchHighlights(hlMatchId, 20, 20);
        expect(page2).not.toBeNull();
        expect(page2?.items).toHaveLength(20);
        expect(page2?.items[0]).toContain('战报事件#21');
        expect(page2?.items[19]).toContain('战报事件#40');
        expect(page2?.total).toBe(45);
        expect(page2?.hasMore).toBe(true);

        const page3 = storeHighlights.getMatchHighlights(hlMatchId, 40, 20);
        expect(page3?.items).toHaveLength(5);
        expect(page3?.items[0]).toContain('战报事件#41');
        expect(page3?.items[4]).toContain('战报事件#45');
        expect(page3?.hasMore).toBe(false);

        expect(storeHighlights.getMatchHighlights(999999, 0, 20)).toBeNull();
      } finally {
        storeHighlights.close();
      }
    } finally {
      try {
        storeAfter?.close();
      } catch {
        // ignore
      }
      try {
        reloaded?.close();
      } catch {
        // ignore
      }
      tmp.cleanup();
    }
  });

  it('支持将旧版 JSON 档案与积分数据平滑迁移导入 SQLite', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'animal-monopoly-migrate-'));
    const legacyJson = path.join(dir, 'player-profiles.json');
    const dbPath = path.join(dir, 'animals-chess.db');
    fs.writeFileSync(
      legacyJson,
      JSON.stringify({
        ipProfiles: {
          '10.0.0.8': { ip: '10.0.0.8', nickname: '老牌冠军', avatarEmoji: '🦁', updatedAt: 1000 },
        },
        leaderboard: {
          老牌冠军: {
            name: '老牌冠军',
            isAI: false,
            totalScore: 25,
            gamesPlayed: 3,
            firstCount: 2,
            secondCount: 1,
            thirdCount: 0,
            fourthCount: 0,
            lastScoreGain: 10,
            updatedAt: 1000,
          },
        },
      }),
      'utf-8'
    );

    const store = new ProfileStore(dbPath, legacyJson);
    try {
      const profile = store.getProfileByIp('10.0.0.8');
      expect(profile.nickname).toBe('老牌冠军');
      expect(profile.history?.totalScore).toBe(25);
      expect(fs.existsSync(`${legacyJson}.migrated.bak`)).toBe(true);
    } finally {
      store.close();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('仅房主可解散房间，解散后彻底销毁房间与全员映射', () => {
    const tmp = createTempStore();
    try {
      const manager = new RoomManager(() => {}, tmp.store);
      const { room } = manager.createRoom('sock_host', '队长狮子');
      manager.joinRoom('sock_guest', room.roomId, '队友熊猫');
      manager.addBotOrLocalPlayer('sock_host', 'ai', 'AI陪练');

      expect(manager.listPublicRooms()).toHaveLength(1);

      // 非房主尝试解散房间应报错
      expect(() => manager.disbandRoom('sock_guest')).toThrow('只有房主可以解散房间');
      expect(manager.getRoom(room.roomId)).toBeDefined();

      // 房主解散房间，返回全部成员 socketId 并清空房间
      const result = manager.disbandRoom('sock_host');
      expect(result.roomId).toBe(room.roomId);
      expect(result.hostName).toBe('队长狮子');
      expect(new Set(result.memberSocketIds)).toEqual(new Set(['sock_host', 'sock_guest']));
      expect(manager.getRoom(room.roomId)).toBeUndefined();
      expect(manager.listPublicRooms()).toHaveLength(0);

      // 解散后所有成员都不在房间中
      expect(() => manager.startGame('sock_host')).toThrow('不在任何房间');
      expect(() => manager.handleGameAction('sock_guest', 'x', { type: 'ROLL_DICE' })).toThrow('不在任何房间');
    } finally {
      tmp.cleanup();
    }
  });

  it('大厅已加AI或对局中退出房间应保留原房并暴露可重连名单，空单人房退出则自动清理', () => {
    const tmp = createTempStore();
    try {
      const manager = new RoomManager(() => {}, tmp.store);

      // 1) 空单人房在大厅退出 -> 自动清理不留空房
      manager.createRoom('sock_solo', '独行侠');
      expect(manager.listPublicRooms()).toHaveLength(1);
      manager.leaveCurrentRoom('sock_solo');
      expect(manager.listPublicRooms()).toHaveLength(0);

      // 2) 加了 AI 后在大厅退出 -> 保留房间并暴露 disconnectedNames，再次加入直接归位原房主
      const { room, mySlotId: hostId } = manager.createRoom('sock_h', '探险队长');
      manager.addBotOrLocalPlayer('sock_h', 'ai', 'AI陪练');
      manager.addBotOrLocalPlayer('sock_h', 'local', '本地好友');
      manager.leaveCurrentRoom('sock_h');

      const pubAfterLobbyLeave = manager.listPublicRooms();
      expect(pubAfterLobbyLeave).toHaveLength(1);
      expect(pubAfterLobbyLeave[0].roomId).toBe(room.roomId);
      expect(pubAfterLobbyLeave[0].disconnectedNames).toContain('探险队长');

      const rejoinedLobby = manager.joinRoom('sock_h_new', room.roomId, '探险队长');
      expect(rejoinedLobby.mySlotId).toBe(hostId);
      expect(rejoinedLobby.room.hostSlotId).toBe(hostId);
      expect(rejoinedLobby.room.slots.find((s) => s.isLocalHuman)?.socketId).toBe('sock_h_new');

      // 3) 开局后退出对局 -> 保留房间及进度，listPublicRooms 可重连回到原对局
      manager.startGame('sock_h_new');
      manager.leaveCurrentRoom('sock_h_new');
      const pubDuringGame = manager.listPublicRooms();
      expect(pubDuringGame).toHaveLength(1);
      expect(pubDuringGame[0].status).toBe('playing');
      expect(pubDuringGame[0].disconnectedNames).toContain('探险队长');

      const rejoinedGame = manager.joinRoom('sock_h_back', room.roomId, '探险队长');
      expect(rejoinedGame.mySlotId).toBe(hostId);
      expect(rejoinedGame.room.game?.players.find((p) => p.id === hostId)?.connected).toBe(true);
    } finally {
      tmp.cleanup();
    }
  });

  it('刷新页面时旧连接尚未断开，凭 reconnectToken 可安全接管原参战席位而不误入观战席', () => {
    const tmp = createTempStore();
    try {
      const replacedEvents: Array<{ oldSocketId: string; roomId: string }> = [];
      const manager = new RoomManager(
        () => {},
        tmp.store,
        undefined,
        (oldSocketId, roomId) => replacedEvents.push({ oldSocketId, roomId })
      );

      const {
        room,
        mySlotId: hostId,
        reconnectToken: hostToken,
      } = manager.createRoom('sock_host_old', '小D', '🦊');
      const { mySlotId: guestId } = manager.joinRoom('sock_guest', room.roomId, '好友B', '🐼');
      manager.startGame('sock_host_old');

      // 此时旧连接未断开（connected=true），公开列表中 disconnectedNames 为空，但 humanSlotIds 包含参战槽位
      const summary = manager.listPublicRooms()[0];
      expect(summary.disconnectedNames).toEqual([]);
      expect(summary.humanSlotIds).toEqual(expect.arrayContaining([hostId, guestId]));

      // 未持有效令牌的同名路人不可在在线期间顶号，spectateRoom 只能作为观战者进入
      expect(() => manager.joinRoom('sock_intruder', room.roomId, '小D')).toThrow('已经开始对局');
      const intruderSpec = manager.spectateRoom('sock_intruder', room.roomId, '小D', '🐶');
      expect(intruderSpec.isSpectator).toBe(true);
      expect(intruderSpec.mySlotId).toBeNull();

      // 持有本机 reconnectToken 刷新后，无论是 joinRoom 还是 spectateRoom 都会直接无缝恢复为玩家而非观战者
      const reattachedViaSpectate = manager.spectateRoom(
        'sock_host_new1',
        room.roomId,
        '小D',
        '🦊',
        null,
        hostToken
      );
      expect(reattachedViaSpectate.isSpectator).toBe(false);
      expect(reattachedViaSpectate.mySlotId).toBe(hostId);
      expect(replacedEvents).toContainEqual({ oldSocketId: 'sock_host_old', roomId: room.roomId });

      // 旧连接延迟触发 disconnect 不得把已接管的新连接标为离线
      manager.handleDisconnect('sock_host_old');
      expect(room.slots.find((s) => s.id === hostId)?.connected).toBe(true);
      expect(room.game?.players.find((p) => p.id === hostId)?.connected).toBe(true);

      // 再次通过 joinRoom + reconnectToken 接管同样保持在位且踢掉前一连接
      const reattachedViaJoin = manager.joinRoom(
        'sock_host_new2',
        room.roomId,
        '森林探险家',
        '🦊',
        null,
        hostToken
      );
      expect(reattachedViaJoin.mySlotId).toBe(hostId);
      expect(replacedEvents).toContainEqual({ oldSocketId: 'sock_host_new1', roomId: room.roomId });
      expect(room.spectators?.length).toBe(1); // 只有刚才那名未持令牌的观战者，没有多余观战记录
    } finally {
      tmp.cleanup();
    }
  });

  it('支持回合超时自动 AI 托管、手动开关托管及对局中实时切换 AI 倍速', () => {
    const tmp = createTempStore();
    vi.useFakeTimers();
    try {
      const manager = new RoomManager(() => {}, tmp.store);
      const { room, mySlotId: hostId } = manager.createRoom('sock_host', '房主大象');
      const { mySlotId: guestId } = manager.joinRoom('sock_guest', room.roomId, '客座老虎');

      manager.updateConfig('sock_host', {
        turnTimeoutSeconds: 30,
        aiSpeed: 2,
        randomTurnOrder: false,
      });
      manager.startGame('sock_host');
      expect(room.game).toBeTruthy();

      const firstPlayer = room.game!.players[room.game!.currentPlayerIndex];
      expect(room.game!.turnDeadlineAt).toBeGreaterThan(Date.now());
      expect(firstPlayer.autoManaged).toBeFalsy();

      // 推进 30.1 秒触发超时：应自动开启 autoManaged 并代打推进至下一位或下一阶段
      const firstId = firstPlayer.id;
      vi.advanceTimersByTime(30100);
      const playerObj = room.game!.players.find((p) => p.id === firstId)!;
      expect(playerObj.autoManaged).toBe(true);

      // 房主实时切换 AI 倍速至 1.5x 再到 3x
      manager.setAISpeed('sock_host', 1.5);
      expect(room.config.aiSpeed).toBe(1.5);
      expect(room.game!.config.aiSpeed).toBe(1.5);

      manager.setAISpeed('sock_host', 3);
      expect(room.config.aiSpeed).toBe(3);
      expect(room.game!.config.aiSpeed).toBe(3);

      // 非房主不可修改倍速
      expect(() => manager.setAISpeed('sock_guest', 1)).toThrow('只有房主');

      // 玩家亲自关闭自己的托管状态
      const sockOfFirst = firstId === hostId ? 'sock_host' : 'sock_guest';
      manager.toggleAutoManaged(sockOfFirst, firstId, false);
      expect(playerObj.autoManaged).toBe(false);

      // 玩家也可主动开启自己的托管状态，但不允许跨端开关别人的托管
      const otherId = firstId === hostId ? guestId : hostId;
      expect(() => manager.toggleAutoManaged(sockOfFirst, otherId, true)).toThrow();
      manager.toggleAutoManaged(sockOfFirst, firstId, true);
      expect(playerObj.autoManaged).toBe(true);
    } finally {
      vi.useRealTimers();
      tmp.cleanup();
    }
  });

  it('支持图鉴收集与荣誉勋章持久化、AI三种人格轮转及观战席身份隔离', () => {
    const tmp = createTempStore();
    try {
      const manager = new RoomManager(() => {}, tmp.store);
      const { room, mySlotId: hostId } = manager.createRoom('sock_h', '百兽收藏王');
      manager.addBotOrLocalPlayer('sock_h', 'ai', '猎手一号');
      manager.addBotOrLocalPlayer('sock_h', 'ai', '囤兽二号');
      manager.addBotOrLocalPlayer('sock_h', 'ai', '稳健三号');

      const aiSlots = room.slots.filter((s) => s.isAI);
      expect(aiSlots.map((a) => a.aiPersonality)).toEqual(['hunter', 'hoarder', 'steady']);

      // 房主点击循环切换第一个 AI 人格：hunter -> hoarder
      manager.cycleAIPersonality('sock_h', aiSlots[0].id);
      expect(room.slots.find((s) => s.id === aiSlots[0].id)?.aiPersonality).toBe('hoarder');

      manager.startGame('sock_h');
      expect(room.status).toBe('playing');

      // 1) 好友以观战身份进入已开局房间，不占 slots，不可越权操作对局，离开不影响玩家数
      const specRes = manager.spectateRoom('sock_spec', room.roomId, '旁观老友', '🐼');
      expect(specRes.isSpectator).toBe(true);
      expect(specRes.mySlotId).toBeNull();
      expect(room.slots).toHaveLength(4);
      expect(room.spectators).toHaveLength(1);
      expect(() =>
        manager.handleGameAction('sock_spec', hostId, { type: 'ROLL_START_CORNER' })
      ).toThrow(/观战席/);

      manager.leaveCurrentRoom('sock_spec');
      expect(room.spectators).toHaveLength(0);

      // 2) 模拟终局写入 SQLite：检验动物收集点亮、骑行夺冠角标与魔鬼转盘/集字/红星勋章
      const mockFinished = {
        ...room.game!,
        phase: 'GAME_OVER' as const,
        round: 12,
        players: room.game!.players.map((p) =>
          p.id === hostId
            ? {
                ...p,
                name: '百兽收藏王',
                isAI: false,
                completedWordSets: 1,
                ridingAnimalId: 'ins_1',
                animals: [
                  {
                    instanceId: 'ins_1',
                    animalId: 'm_lion',
                    tileId: 'seg_1',
                    bonusAttack: 0,
                    acquiredRound: 2,
                  },
                ],
                stats: {
                  acquiredAnimalIds: ['m_lion', 'm_tiger', 'm_goat'],
                  redDuelWins: 5,
                  enteredDevilLoop: true,
                },
              }
            : p
        ),
        rankings: [
          {
            rank: 1,
            playerId: hostId,
            playerName: '百兽收藏王',
            avatarEmoji: '🦊',
            color: '#E11D48',
            animalCount: 1,
            cash: 3200,
            animalValue: 1250,
            totalAssets: 4450,
            isWinner: true,
            bankrupt: false,
          },
        ],
      };

      tmp.store.recordGameResult(mockFinished);
      const dex = tmp.store.getPlayerDexProgress('百兽收藏王');
      expect(dex.collectedAnimalIds).toEqual(expect.arrayContaining(['m_lion', 'm_tiger', 'm_goat']));
      expect(dex.wonRidingAnimalIds).toContain('m_lion');
      expect(dex.achievements).toEqual(
        expect.arrayContaining(['first_win', 'red_duel_king', 'loop_survivor', 'word_collector'])
      );
    } finally {
      tmp.cleanup();
    }
  });

  it('支持同 IP 保存与清空静态自定义头像，并在创建/加入/观战/开局链路完整透传', () => {
    const tmp = createTempStore();
    try {
      const samplePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
      const sampleWebp = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';

      // 1. 格式与体积安全校验
      expect(sanitizeAvatarImage(samplePng)).toBe(samplePng);
      expect(sanitizeAvatarImage(sampleWebp)).toBe(sampleWebp);
      expect(sanitizeAvatarImage('data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7')).toBeUndefined();
      expect(sanitizeAvatarImage('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=')).toBeUndefined();
      expect(sanitizeAvatarImage('javascript:alert(1)')).toBeUndefined();
      expect(sanitizeAvatarImage(`data:image/png;base64,${'A'.repeat(70000)}`)).toBeUndefined();

      // 2. ProfileStore 持久化保存、保留与主动恢复默认
      const saved = tmp.store.saveNicknameForIp('192.168.1.99', '头像达人', '🦊', samplePng);
      expect(saved.avatarImage).toBe(samplePng);
      // 仅改昵称未传 avatarImage（undefined）时，保留已有图片
      const renamed = tmp.store.saveNicknameForIp('192.168.1.99', '头像新秀');
      expect(renamed.avatarImage).toBe(samplePng);

      // 重开数据库后依旧可读取
      const reopened = new ProfileStore(tmp.filePath);
      expect(reopened.getProfileByIp('192.168.1.99').avatarImage).toBe(samplePng);
      // 传 null 主动清除，恢复默认动物头像
      const cleared = reopened.saveNicknameForIp('192.168.1.99', '头像新秀', '🦁', null);
      expect(cleared.avatarImage).toBeNull();
      expect(reopened.getProfileByIp('192.168.1.99').avatarImage).toBeNull();
      reopened.close();

      // 3. RoomManager 创建 / 加入 / 观战 / 开局透传 avatarImage 且保留 avatarEmoji
      const manager = new RoomManager(() => {}, tmp.store);
      const { room: created } = manager.createRoom('sock_h', '房主喵', '🐱', samplePng);
      expect(created.slots[0].avatarEmoji).toBe('🐱');
      expect(created.slots[0].avatarImage).toBe(samplePng);
      expect(manager.getMemberAvatarImage('sock_h')).toBe(samplePng);

      const { room: joined } = manager.joinRoom('sock_g', created.roomId, '嘉宾狗', '🐶', 'data:image/gif;base64,R0lGODlh');
      expect(joined.slots[1].avatarEmoji).toBe('🐶');
      expect(joined.slots[1].avatarImage).toBeUndefined();

      const started = manager.startGame('sock_h');
      const hostPlayer = started.game?.players.find((p) => p.name === '房主喵');
      expect(hostPlayer?.avatarEmoji).toBe('🐱');
      expect(hostPlayer?.avatarImage).toBe(samplePng);

      const spec = manager.spectateRoom('sock_s', created.roomId, '围观鸽', '🕊️', sampleWebp);
      expect(spec.room.spectators?.[0]?.avatarImage).toBe(sampleWebp);
      expect(manager.getMemberAvatarImage('sock_s')).toBe(sampleWebp);
    } finally {
      tmp.cleanup();
    }
  });

  it('支持方案 A 跨设备同名自动带出头像且不被未修改设备覆盖，同时 AI 名称精准匹配对应动物头像', () => {
    const tmp = createTempStore();
    try {
      const mobileAvatar = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

      // 1. 手机端起名「小D」并上传自定义头像
      tmp.store.saveNicknameForIp('192.168.10.11', '小D', '🦊', mobileAvatar);

      // 平板端通过昵称只读查询，直接获得手机端保存的「小D」头像与 Emoji
      const named = tmp.store.getProfileByName('小D');
      expect(named).not.toBeNull();
      expect(named?.avatarEmoji).toBe('🦊');
      expect(named?.avatarImage).toBe(mobileAvatar);

      // 2. 平板端以 syncNameProfile: false 仅同步到本地 IP 记忆，即使未带图也不得清空手机端「小D」头像
      tmp.store.saveNicknameForIp('192.168.10.22', '小D', '🐼', null, { syncNameProfile: false });
      expect(tmp.store.getProfileByName('小D')?.avatarImage).toBe(mobileAvatar);
      expect(tmp.store.getProfileByName('小D')?.avatarEmoji).toBe('🦊');

      // 若后续平板也明确带回了相同头像并更新自身 IP，重启后按同名档案同样保持同步
      const mobileAgain = tmp.store.getProfileByIp('192.168.10.11');
      expect(mobileAgain.avatarImage).toBe(mobileAvatar);

      // 3. 新建 AI 的名称与头像精准匹配
      const manager = new RoomManager(() => {}, tmp.store);
      manager.createRoom('sock_host', '房主小D', '🦊', mobileAvatar);
      let room = manager.addBotOrLocalPlayer('sock_host', 'ai');
      room = manager.addBotOrLocalPlayer('sock_host', 'ai');
      room = manager.addBotOrLocalPlayer('sock_host', 'ai');
      room = manager.addBotOrLocalPlayer('sock_host', 'ai', '功夫熊猫AI');
      room = manager.addBotOrLocalPlayer('sock_host', 'ai', '暗夜猛虎AI');

      const aiSlots = room.slots.filter((s) => s.isAI);
      expect(aiSlots.map((s) => [s.name, s.avatarEmoji])).toEqual([
        ['机灵狐狸AI', '🦊'],
        ['森林熊猫AI', '🐼'],
        ['狂野雄狮AI', '🦁'],
        ['功夫熊猫AI', '🐼'],
        ['暗夜猛虎AI', '🐯'],
      ]);

      // 4. 补满 8 人校验前 8 位玩家色系严格为：蓝、红、黄、绿、橙、粉红、紫、黑
      room = manager.addBotOrLocalPlayer('sock_host', 'local', '本地选手7');
      room = manager.addBotOrLocalPlayer('sock_host', 'ai');
      expect(room.slots.map((s) => s.color)).toEqual([
        '#2563EB', // 蓝
        '#DC2626', // 红
        '#EAB308', // 黄
        '#16A34A', // 绿
        '#F97316', // 橙
        '#EC4899', // 粉红
        '#7C3AED', // 紫
        '#111827', // 黑
      ]);
    } finally {
      tmp.cleanup();
    }
  });

  it('按用户名记住建房开局游戏设定：跨重启重建房间自动继承上次配置且不覆盖头像档案', () => {
    const tmp = createTempStore();
    let reopenedStore: ProfileStore | null = null;
    try {
      const sampleAvatar =
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
      tmp.store.saveNicknameForIp('10.0.0.8', '小D', '🦊', sampleAvatar);

      const manager1 = new RoomManager(() => {}, tmp.store);
      manager1.createRoom('s1', '小D', '🦊', sampleAvatar);
      manager1.updateConfig('s1', {
        startingCash: 5500,
        winAnimalCount: 8,
        boardAnimalCount: 65,
        chanceCardMode: 'chaos',
        strategyCards: true,
        ecosystemSynergy: true,
        redStarDuelDice: true,
        aiSpeed: 2,
        turnTimeoutSeconds: 45,
        randomStartCorner: false,
      });

      // 模拟服务端重启：重新打开同一 SQLite 文件创建新 RoomManager
      tmp.store.close();
      reopenedStore = new ProfileStore(tmp.filePath);
      const manager2 = new RoomManager(() => {}, reopenedStore);

      const { room: recreated } = manager2.createRoom('s2', '小D', '🦊');
      expect(recreated.config.startingCash).toBe(5500);
      expect(recreated.config.winAnimalCount).toBe(8);
      expect(recreated.config.boardAnimalCount).toBe(65);
      expect(recreated.config.chanceCardMode).toBe('chaos');
      expect(recreated.config.strategyCards).toBe(true);
      expect(recreated.config.ecosystemSynergy).toBe(true);
      expect(recreated.config.redStarDuelDice).toBe(true);
      expect(recreated.config.aiSpeed).toBe(2);
      expect(recreated.config.turnTimeoutSeconds).toBe(45);
      expect(recreated.config.randomStartCorner).toBe(false);

      // 确认原有跨设备头像未被偏好保存覆写丢失
      expect(reopenedStore.getProfileByName('小D')?.avatarImage).toBe(sampleAvatar);

      // 换用未保存过偏好的新用户名建房，仍使用系统默认配置
      const { room: otherRoom } = manager2.createRoom('s3', '全新玩家', '🐼');
      expect(otherRoom.config).toEqual(DEFAULT_GAME_CONFIG);
    } finally {
      reopenedStore?.close();
      tmp.cleanup();
    }
  });

  it('至少需要 2 名玩家才可开局：1 人房间拦截开局，加入 AI 后成功开局', () => {
    const tmp = createTempStore();
    try {
      const manager = new RoomManager(() => {}, tmp.store);
      manager.createRoom('s_solo', '单人房主');

      expect(() => manager.startGame('s_solo')).toThrow('至少需要 2 名玩家');

      manager.addBotOrLocalPlayer('s_solo', 'ai', 'AI对手');
      const started = manager.startGame('s_solo');
      expect(started.status).toBe('playing');
      expect(started.game?.players).toHaveLength(2);
    } finally {
      tmp.cleanup();
    }
  });

  it('按开局人数动态计算获胜名次积分，且破产淘汰固定记 0 分', () => {
    // 2 人局：+2 / 0
    expect(getRankRewardList(2)).toEqual([{ rank: 1, score: 2 }]);
    expect(getRankRewardScore(1, 2, false)).toBe(2);
    expect(getRankRewardScore(2, 2, false)).toBe(0);

    // 4 人局：+5 / +2 / +1 / 0
    expect(getRankRewardList(4)).toEqual([
      { rank: 1, score: 5 },
      { rank: 2, score: 2 },
      { rank: 3, score: 1 },
    ]);
    expect(getRankRewardScore(1, 4, false)).toBe(5);
    expect(getRankRewardScore(2, 4, false)).toBe(2);
    expect(getRankRewardScore(3, 4, false)).toBe(1);
    expect(getRankRewardScore(4, 4, false)).toBe(0);
    // 即便排名第 2 但属于破产淘汰，也应记 0 分
    expect(getRankRewardScore(2, 4, true)).toBe(0);

    // 8 人局：+10 / +6 / +3 / +2 / +1 / 0
    expect(getRankRewardScore(1, 8, false)).toBe(10);
    expect(getRankRewardScore(5, 8, false)).toBe(1);
    expect(getRankRewardScore(6, 8, false)).toBe(0);

    // 固定组队 2v2 独立积分表：2队(+3/0)、3队(+6/+3/0)、4队(+8/+4/+1/0)
    expect(getTeamRankRewardList(2)).toEqual([{ rank: 1, score: 3 }]);
    expect(getTeamRankRewardList(3)).toEqual([
      { rank: 1, score: 6 },
      { rank: 2, score: 3 },
    ]);
    expect(getTeamRankRewardList(4)).toEqual([
      { rank: 1, score: 8 },
      { rank: 2, score: 4 },
      { rank: 3, score: 1 },
    ]);
    expect(getTeamRankRewardScore(2, 3, false)).toBe(3);
    expect(getTeamRankRewardScore(2, 3, true)).toBe(0);
    expect(getTeamRankRewardScore(4, 4, false)).toBe(0);

    // 持久化落库校验：2 人局第 1 名写入 +2 分，破产第 2 名写入 0 分
    const tmp = createTempStore();
    try {
      const mockGame = {
        roomId: 'ROOM2P',
        phase: 'GAME_OVER',
        round: 12,
        logs: [],
        config: DEFAULT_GAME_CONFIG,
        players: [
          {
            id: 'p1',
            name: '冠军A',
            avatar: '🦁',
            isAI: false,
            corner: 'sw',
            position: 0,
            cash: 3200,
            animals: [],
            skipNextTurn: false,
            jailTurnsRemaining: 0,
            totalTurns: 6,
            bankrupt: false,
          },
          {
            id: 'p2',
            name: '破产B',
            avatar: '🦊',
            isAI: false,
            corner: 'ne',
            position: 0,
            cash: 0,
            animals: [],
            skipNextTurn: false,
            jailTurnsRemaining: 0,
            totalTurns: 5,
            bankrupt: true,
          },
        ],
        rankings: [
          {
            playerId: 'p1',
            playerName: '冠军A',
            avatar: '🦁',
            isAI: false,
            rank: 1,
            isWinner: true,
            bankrupt: false,
            cash: 3200,
            animalCount: 2,
            animalValue: 1800,
            totalAssets: 5000,
          },
          {
            playerId: 'p2',
            playerName: '破产B',
            avatar: '🦊',
            isAI: false,
            rank: 2,
            isWinner: false,
            bankrupt: true,
            cash: 0,
            animalCount: 0,
            animalValue: 0,
            totalAssets: 0,
          },
        ],
      } as unknown as GameState;

      tmp.store.recordGameResult(mockGame);
      expect(mockGame.rankings?.[0]?.scoreEarned).toBe(2);
      expect(mockGame.rankings?.[1]?.scoreEarned).toBe(0);
      expect(tmp.store.getHistoryByName('冠军A')?.totalScore).toBe(2);
      expect(tmp.store.getHistoryByName('破产B')?.totalScore).toBe(0);
    } finally {
      tmp.cleanup();
    }
  });

  it('排行榜支持按时间范围(今天/昨天/近三天/近七天/本周/本月/全部)及多排序维度查询', () => {
    const tmp = createTempStore();
    vi.useFakeTimers();
    try {
      const makeMatch = (
        roomId: string,
        rankings: Array<{ id: string; name: string; isAI?: boolean; rank: number }>
      ) =>
        ({
          roomId,
          phase: 'GAME_OVER',
          round: 8,
          logs: [],
          config: DEFAULT_GAME_CONFIG,
          players: rankings.map((r) => ({
            id: r.id,
            name: r.name,
            avatar: '🐾',
            isAI: Boolean(r.isAI),
            corner: 'sw',
            position: 0,
            cash: 1000,
            animals: [],
            skipNextTurn: false,
            jailTurnsRemaining: 0,
            totalTurns: 4,
            bankrupt: false,
          })),
          rankings: rankings.map((r) => ({
            playerId: r.id,
            playerName: r.name,
            avatarEmoji: '🐾',
            isAI: Boolean(r.isAI),
            rank: r.rank,
            isWinner: r.rank === 1,
            bankrupt: false,
            cash: 1000,
            animalCount: 2,
            animalValue: 500,
            totalAssets: 1500,
          })),
        }) as unknown as GameState;

      // 基准当前时间：2026-12-03 14:00:00 (周四)
      const anchor = new Date(2026, 11, 3, 14, 0, 0).getTime();

      // 1) 10天前 (11-23)：仅全部时间可见
      vi.setSystemTime(new Date(2026, 10, 23, 15, 0, 0));
      tmp.store.recordGameResult(
        makeMatch('M_OLD', [
          { id: 'p_old', name: '远古巨象', rank: 1 },
          { id: 'p_ai', name: '机器狐AI', isAI: true, rank: 2 },
        ])
      );

      // 2) 6天前 (11-27 周五)：last7d & all 可见，本周(11-30周一)与本月(12-01)不可见
      vi.setSystemTime(new Date(2026, 10, 27, 15, 0, 0));
      tmp.store.recordGameResult(
        makeMatch('M_7D', [
          { id: 'p_wolf', name: '七日狼', rank: 1 }, // 2人局 +2
          { id: 'p_d1', name: '勤奋海豚', rank: 2 }, // 0
        ])
      );

      // 3) 昨天 (12-02)：yesterday / last3d / last7d / thisWeek / thisMonth / all 可见
      vi.setSystemTime(new Date(2026, 11, 2, 16, 0, 0));
      tmp.store.recordGameResult(
        makeMatch('M_YEST1', [
          { id: 'p_tiger', name: '霸气猛虎', rank: 1 }, // 3人局 +4
          { id: 'p_d2', name: '勤奋海豚', rank: 2 }, // +1
          { id: 'p_ai', name: '机器狐AI', isAI: true, rank: 3 },
        ])
      );

      // 4) 前天 (12-01)：last3d / last7d / thisWeek / thisMonth / all 可见（非今天/昨天）
      vi.setSystemTime(new Date(2026, 11, 1, 18, 0, 0));
      tmp.store.recordGameResult(
        makeMatch('M_3D', [
          { id: 'p_tiger', name: '霸气猛虎', rank: 1 }, // 2人局 +2 (共6分 2冠)
          { id: 'p_d3', name: '勤奋海豚', rank: 2 }, // 0
        ])
      );

      // 5) 今天 (12-03)：神准老鹰 4人第1(+5)，霸气猛虎 第3(+1，累计共7分/2冠/3场)，勤奋海豚 第2(+2，累计共3分/0冠/4场)
      vi.setSystemTime(new Date(2026, 11, 3, 10, 30, 0));
      tmp.store.recordGameResult(
        makeMatch('M_TODAY', [
          { id: 'p_eagle', name: '神准老鹰', rank: 1 }, // +5
          { id: 'p_d4', name: '勤奋海豚', rank: 2 }, // +2
          { id: 'p_tiger', name: '霸气猛虎', rank: 3 }, // +1
          { id: 'p_ai', name: '机器狐AI', isAI: true, rank: 4 },
        ])
      );

      // 今天积分榜
      const todayRows = tmp.store.getLeaderboard(50, 'human', 'today', 'score', anchor);
      expect(todayRows.map((r) => [r.name, r.totalScore])).toEqual([
        ['神准老鹰', 5],
        ['勤奋海豚', 2],
        ['霸气猛虎', 1],
      ]);

      // 昨天积分榜（不含前天与今天）
      const yesterdayRows = tmp.store.getLeaderboard(50, 'human', 'yesterday', 'score', anchor);
      expect(yesterdayRows.map((r) => [r.name, r.totalScore])).toEqual([
        ['霸气猛虎', 4],
        ['勤奋海豚', 1],
      ]);

      // 近三天（含 12-01 ~ 12-03）：不含七日狼与远古巨象
      const last3dRows = tmp.store.getLeaderboard(50, 'human', 'last3d', 'score', anchor);
      expect(last3dRows.map((r) => [r.name, r.totalScore])).toEqual([
        ['霸气猛虎', 7],
        ['神准老鹰', 5],
        ['勤奋海豚', 3],
      ]);

      // 近七天：包含七日狼，不含远古巨象
      const last7dNames = tmp.store
        .getLeaderboard(50, 'human', 'last7d', 'score', anchor)
        .map((r) => r.name);
      expect(last7dNames).toContain('七日狼');
      expect(last7dNames).not.toContain('远古巨象');

      // 本月 (12月)：不含 11-27 七日狼
      const monthNames = tmp.store
        .getLeaderboard(50, 'human', 'thisMonth', 'score', anchor)
        .map((r) => r.name);
      expect(monthNames).not.toContain('七日狼');
      expect(monthNames).toContain('神准老鹰');

      // 全部时间：包含远古巨象与AI
      const allNames = tmp.store
        .getLeaderboard(50, 'all', 'all', 'score', anchor)
        .map((r) => r.name);
      expect(allNames).toContain('远古巨象');
      expect(allNames).toContain('机器狐AI');

      // 多排序维度验证（在近3天数据集下对比：霸气猛虎 7分/2冠/3场/66.7%/均2.33, 神准老鹰 5分/1冠/1场/100%/均5.0, 勤奋海豚 3分/0冠/4场/0%/均0.75）
      expect(
        tmp.store.getLeaderboard(50, 'human', 'last3d', 'wins', anchor).map((r) => r.name)
      ).toEqual(['霸气猛虎', '神准老鹰', '勤奋海豚']);

      expect(
        tmp.store.getLeaderboard(50, 'human', 'last3d', 'winRate', anchor).map((r) => r.name)
      ).toEqual(['神准老鹰', '霸气猛虎', '勤奋海豚']);

      expect(
        tmp.store.getLeaderboard(50, 'human', 'last3d', 'avgScore', anchor).map((r) => r.name)
      ).toEqual(['神准老鹰', '霸气猛虎', '勤奋海豚']);

      // 同为 3 场时（近3天内均3场）按积分降序，7天内勤奋海豚共 4 场则排第 1
      expect(
        tmp.store.getLeaderboard(50, 'human', 'last3d', 'games', anchor).map((r) => r.name)
      ).toEqual(['霸气猛虎', '勤奋海豚', '神准老鹰']);

      expect(
        tmp.store.getLeaderboard(50, 'human', 'last7d', 'games', anchor).map((r) => r.name)
      ).toEqual(['勤奋海豚', '霸气猛虎', '神准老鹰', '七日狼']);
    } finally {
      vi.useRealTimers();
      tmp.cleanup();
    }
  });

  it('红星双打组队仅在房间人数大于4人时可开启，人数减至4人及以下时自动关闭', () => {
    const tmp = createTempStore();
    try {
      const manager = new RoomManager(() => {}, tmp.store);
      const { room } = manager.createRoom('sock_host', '队长狮子');
      manager.addBotOrLocalPlayer('sock_host', 'ai', 'AI_1');
      manager.addBotOrLocalPlayer('sock_host', 'ai', 'AI_2');
      const r4 = manager.addBotOrLocalPlayer('sock_host', 'ai', 'AI_3');
      expect(r4.slots).toHaveLength(4);

      // 4 人局试图开启红星双打，自动屏蔽为 false
      const cfgAt4 = manager.updateConfig('sock_host', {
        redStarTeamDuel: true,
        redStarTeamMode: 'random',
      });
      expect(cfgAt4.config.redStarTeamDuel).toBe(false);
      expect(cfgAt4.config.redStarTeamMode).toBe('random');

      // 加至 5 人后可正常勾选开启
      const ai4SlotId = manager.addBotOrLocalPlayer('sock_host', 'ai', 'AI_4').slots[4].id;
      const cfgAt5 = manager.updateConfig('sock_host', {
        redStarTeamDuel: true,
        redStarTeamMode: 'player_choice',
      });
      expect(cfgAt5.config.redStarTeamDuel).toBe(true);
      expect(cfgAt5.config.redStarTeamMode).toBe('player_choice');

      // 移除 1 人回到 4 人时自动关闭红星双打
      const afterRemove = manager.removeSlot('sock_host', ai4SlotId);
      expect(afterRemove.slots).toHaveLength(4);
      expect(afterRemove.config.redStarTeamDuel).toBe(false);
    } finally {
      tmp.cleanup();
    }
  });

  it('固定组队 2v2 模式：支持自动平衡分队、手动换队、随机洗牌、互斥红星双打及非4/6/8人数校验拦截', () => {
    const tmp = createTempStore();
    try {
      const manager = new RoomManager(() => {}, tmp.store);
      const { room } = manager.createRoom('sock_h', '红队主将');
      manager.addBotOrLocalPlayer('sock_h', 'ai', 'AI_A');
      manager.addBotOrLocalPlayer('sock_h', 'ai', 'AI_B');

      // 3 人奇数先切为固定组队 2v2，即使传了 redStarTeamDuel: true 也会强制互斥关闭，且保留各自 teamWinAnimalCount
      const cfg3 = manager.updateConfig('sock_h', {
        teamMode: 'fixed_2v2',
        redStarTeamDuel: true,
        teamWinAnimalCount: 18,
      });
      expect(cfg3.config.teamMode).toBe('fixed_2v2');
      expect(cfg3.config.redStarTeamDuel).toBe(false);
      expect(cfg3.config.teamWinAnimalCount).toBe(18);
      expect(cfg3.slots.every((s) => s.teamId === 'red' || s.teamId === 'blue')).toBe(true);
      expect(cfg3.slots.map((s) => s.teamId)).toEqual(['blue', 'red', 'blue']);

      // 3 人时不允许开局，应提示凑齐 4/6/8 人
      expect(() => manager.startGame('sock_h')).toThrow(/4 \/ 6 \/ 8/);

      // 补第 4 人后自动补齐为蓝2、红2（先蓝后红）
      const r4 = manager.addBotOrLocalPlayer('sock_h', 'ai', 'AI_C');
      expect(r4.slots.map((s) => s.teamId)).toEqual(['blue', 'red', 'blue', 'red']);
      expect(r4.slots.filter((s) => s.teamId === 'red')).toHaveLength(2);
      expect(r4.slots.filter((s) => s.teamId === 'blue')).toHaveLength(2);

      // 手动将 1 名蓝队调入红队形成 3v1，开局应被拦截提示每队需恰好 2 人
      const oneBlue = r4.slots.find((s) => s.teamId === 'blue')!;
      manager.assignSlotTeam('sock_h', oneBlue.id, 'red');
      expect(r4.slots.filter((s) => s.teamId === 'red')).toHaveLength(3);
      expect(() => manager.startGame('sock_h')).toThrow(/恰好 2 名/);

      // 一键随机分队恢复各队恰 2 人并成功开局，且 teamId 正确透传进 GameState
      const rRandom = manager.randomizeTeams('sock_h');
      expect(rRandom.slots.filter((s) => s.teamId === 'red')).toHaveLength(2);
      expect(rRandom.slots.filter((s) => s.teamId === 'blue')).toHaveLength(2);

      // 加到 6 人验证红蓝黄三队分队
      manager.addBotOrLocalPlayer('sock_h', 'ai', 'AI_D');
      manager.addBotOrLocalPlayer('sock_h', 'ai', 'AI_E');
      const r6 = manager.randomizeTeams('sock_h');
      expect(r6.slots.filter((s) => s.teamId === 'red')).toHaveLength(2);
      expect(r6.slots.filter((s) => s.teamId === 'blue')).toHaveLength(2);
      expect(r6.slots.filter((s) => s.teamId === 'yellow')).toHaveLength(2);

      const started = manager.startGame('sock_h');
      expect(started.status).toBe('playing');
      expect(started.game?.players.filter((p) => p.teamId === 'red')).toHaveLength(2);
      expect(started.game?.players.filter((p) => p.teamId === 'blue')).toHaveLength(2);
      expect(started.game?.players.filter((p) => p.teamId === 'yellow')).toHaveLength(2);
    } finally {
      tmp.cleanup();
    }
  });

  it('固定组队 2v2 支持自由选择8色阵营（4人2队/6人3队换色、同场互换及随机洗牌保留自选色）', () => {
    const tmp = createTempStore();
    try {
      const manager = new RoomManager(() => {}, tmp.store);
      manager.createRoom('sock_h', '紫队主将');
      manager.addBotOrLocalPlayer('sock_h', 'ai', 'AI_A');
      manager.addBotOrLocalPlayer('sock_h', 'ai', 'AI_B');
      manager.addBotOrLocalPlayer('sock_h', 'ai', 'AI_C');

      const r4 = manager.updateConfig('sock_h', { teamMode: 'fixed_2v2' });
      expect(r4.config.teamColors?.slice(0, 2)).toEqual(['blue', 'red']);

      // 将 2 支队从默认蓝/红自由换成紫魅队('purple') 与 冰川队('cyan')
      const rPurple = manager.changeTeamColor('sock_h', 'blue', 'purple');
      expect(rPurple.config.teamColors?.slice(0, 2)).toEqual(['purple', 'red']);
      expect(rPurple.slots.filter((s) => s.teamId === 'purple')).toHaveLength(2);
      expect(rPurple.slots.filter((s) => s.teamId === 'blue')).toHaveLength(0);

      const rCyan = manager.changeTeamColor('sock_h', 'red', 'cyan');
      expect(rCyan.config.teamColors?.slice(0, 2)).toEqual(['purple', 'cyan']);
      expect(rCyan.slots.filter((s) => s.teamId === 'cyan')).toHaveLength(2);

      // 随机洗牌后仍保留自选的紫/青配色
      const rShuffled = manager.randomizeTeams('sock_h');
      expect(rShuffled.slots.filter((s) => s.teamId === 'purple')).toHaveLength(2);
      expect(rShuffled.slots.filter((s) => s.teamId === 'cyan')).toHaveLength(2);

      // 选另一支活跃队伍的颜色时自动互换，不丢失队员分组
      const purpleIdsBefore = rShuffled.slots
        .filter((s) => s.teamId === 'purple')
        .map((s) => s.id)
        .sort();
      const cyanIdsBefore = rShuffled.slots
        .filter((s) => s.teamId === 'cyan')
        .map((s) => s.id)
        .sort();
      const rSwapped = manager.changeTeamColor('sock_h', 'purple', 'cyan');
      expect(rSwapped.config.teamColors?.slice(0, 2)).toEqual(['cyan', 'purple']);
      expect(
        rSwapped.slots
          .filter((s) => s.teamId === 'cyan')
          .map((s) => s.id)
          .sort()
      ).toEqual(purpleIdsBefore);
      expect(
        rSwapped.slots
          .filter((s) => s.teamId === 'purple')
          .map((s) => s.id)
          .sort()
      ).toEqual(cyanIdsBefore);

      // 扩展至 6 人（3 支队）并更换为橙/粉/绿，验证非红蓝黄组合可合法开局
      manager.addBotOrLocalPlayer('sock_h', 'ai', 'AI_D');
      manager.addBotOrLocalPlayer('sock_h', 'ai', 'AI_E');
      manager.changeTeamColor('sock_h', 'cyan', 'orange');
      manager.changeTeamColor('sock_h', 'purple', 'pink');
      const r6 = manager.changeTeamColor('sock_h', 'yellow', 'green');
      expect(r6.config.teamColors?.slice(0, 3)).toEqual(['orange', 'pink', 'green']);
      expect(r6.slots.filter((s) => s.teamId === 'orange')).toHaveLength(2);
      expect(r6.slots.filter((s) => s.teamId === 'pink')).toHaveLength(2);
      expect(r6.slots.filter((s) => s.teamId === 'green')).toHaveLength(2);

      const started = manager.startGame('sock_h');
      expect(started.status).toBe('playing');
      expect(started.game?.players.filter((p) => p.teamId === 'orange')).toHaveLength(2);
      expect(started.game?.players.filter((p) => p.teamId === 'pink')).toHaveLength(2);
      expect(started.game?.players.filter((p) => p.teamId === 'green')).toHaveLength(2);
    } finally {
      tmp.cleanup();
    }
  });

  it('个人混战(ffa)模式支持真人自主改色、禁房主越权强改他人及真人间互换须对方确认', () => {
    const tmp = createTempStore();
    try {
      const manager = new RoomManager(() => {}, tmp.store);
      const created = manager.createRoom('sock_host', '房主大大');
      const joined = manager.joinRoom('sock_guest', created.room.roomId, '在线好友');
      const afterAi = manager.addBotOrLocalPlayer('sock_host', 'ai', '小狐狸');

      const hostSlot = afterAi.slots.find((s) => s.id === created.mySlotId)!;
      const guestSlot = afterAi.slots.find((s) => s.id === joined.mySlotId)!;
      const aiSlot = afterAi.slots.find((s) => s.isAI)!;

      // 1) 在线真人（非房主）自己换到空闲色，无需房主即可成功
      const rGuestCyan = manager.assignSlotColor('sock_guest', guestSlot.id, '#0891b2');
      expect(rGuestCyan.slots.find((s) => s.id === guestSlot.id)?.color).toBe('#0891B2');

      // 2) 房主不能越权直接替其他在线真人改色；非房主也不能替 AI 改色
      expect(() => manager.assignSlotColor('sock_host', guestSlot.id, '#64748B')).toThrow(
        /由本人自行更换/
      );
      expect(() => manager.assignSlotColor('sock_guest', aiSlot.id, '#64748B')).toThrow(
        /只有房主可以调整 AI/
      );

      // 3) 真人向 AI 占用颜色更换时，无需确认直接互换生效
      const aiColorBefore = aiSlot.color;
      const rGuestTakeAi = manager.assignSlotColor('sock_guest', guestSlot.id, aiColorBefore);
      expect(rGuestTakeAi.slots.find((s) => s.id === guestSlot.id)?.color).toBe(aiColorBefore);
      expect(rGuestTakeAi.slots.find((s) => s.id === aiSlot.id)?.color).toBe('#0891B2');
      expect(rGuestTakeAi.pendingColorSwaps).toBeUndefined();

      // 4) 真人 A 申请与在线真人 B 互换颜色：不会立即互换，而是生成待 B 确认的请求
      const hostColor = hostSlot.color;
      const guestColorNow = rGuestTakeAi.slots.find((s) => s.id === guestSlot.id)!.color;
      const rReq = manager.assignSlotColor('sock_guest', guestSlot.id, hostColor);
      expect(rReq.slots.find((s) => s.id === guestSlot.id)?.color).toBe(guestColorNow);
      expect(rReq.slots.find((s) => s.id === hostSlot.id)?.color).toBe(hostColor);
      expect(rReq.pendingColorSwaps).toHaveLength(1);
      const swapReq = rReq.pendingColorSwaps![0];

      // 非目标真人无权代为确认
      expect(() => manager.respondColorSwap('sock_guest', swapReq.id, true)).toThrow(
        /被请求的玩家本人/
      );

      // 婉拒后保持原色并清理请求
      const rDeclined = manager.respondColorSwap('sock_host', swapReq.id, false);
      expect(rDeclined.pendingColorSwaps).toBeUndefined();
      expect(rDeclined.slots.find((s) => s.id === guestSlot.id)?.color).toBe(guestColorNow);
      expect(rDeclined.slots.find((s) => s.id === hostSlot.id)?.color).toBe(hostColor);

      // 再次发起并在途中支持撤回
      const rReq2 = manager.assignSlotColor('sock_guest', guestSlot.id, hostColor);
      const swapReq2 = rReq2.pendingColorSwaps![0];
      const rCancelled = manager.cancelColorSwap('sock_guest', swapReq2.id);
      expect(rCancelled.pendingColorSwaps).toBeUndefined();

      // 第三次发起后目标真人同意，正式完成互换并写入开局 GameState
      const rReq3 = manager.assignSlotColor('sock_guest', guestSlot.id, hostColor);
      const swapReq3 = rReq3.pendingColorSwaps![0];
      const rAccepted = manager.respondColorSwap('sock_host', swapReq3.id, true);
      expect(rAccepted.pendingColorSwaps).toBeUndefined();
      expect(rAccepted.slots.find((s) => s.id === guestSlot.id)?.color).toBe(hostColor);
      expect(rAccepted.slots.find((s) => s.id === hostSlot.id)?.color).toBe(guestColorNow);

      manager.assignSlotColor('sock_host', aiSlot.id, '#78350F');
      const started = manager.startGame('sock_host');
      expect(started.game?.players.find((p) => p.id === guestSlot.id)?.color).toBe(hostColor);
      expect(started.game?.players.find((p) => p.id === hostSlot.id)?.color).toBe(guestColorNow);
      expect(started.game?.players.find((p) => p.id === aiSlot.id)?.color).toBe('#78350F');
    } finally {
      tmp.cleanup();
    }
  });

  it('排行榜支持按对局模式（全部 / 个人混战 / 固定组队）独立聚合积分与胜场', () => {
    const tmp = createTempStore();
    try {
      const makeGame = (
        roomId: string,
        teamMode: 'ffa' | 'fixed_2v2',
        entries: Array<{ id: string; name: string; rank: number; scoreEarned: number; isAI?: boolean }>
      ) =>
        ({
          roomId,
          phase: 'GAME_OVER',
          round: 8,
          config: {
            ...DEFAULT_GAME_CONFIG,
            teamMode,
          },
          logs: [],
          players: entries.map((e) => ({
            id: e.id,
            name: e.name,
            avatarEmoji: '🐾',
            isAI: Boolean(e.isAI),
            animals: [],
            cash: 1000,
            bankrupt: false,
          })),
          rankings: entries.map((e) => ({
            playerId: e.id,
            playerName: e.name,
            avatarEmoji: '🐾',
            isAI: Boolean(e.isAI),
            rank: e.rank,
            scoreEarned: e.scoreEarned,
            isWinner: e.rank === 1,
            bankrupt: false,
            cash: 1000,
            animalCount: 2,
            animalValue: 500,
            totalAssets: 1500,
          })),
        }) as unknown as GameState;

      // 1) 一场个人混战：猎豹第1(+4分)、狐狸第2(+1分)
      tmp.store.recordGameResult(
        makeGame('FFA_1', 'ffa', [
          { id: 'p1', name: '混战猎豹', rank: 1, scoreEarned: 4 },
          { id: 'p2', name: '全能狐狸', rank: 2, scoreEarned: 1 },
          { id: 'p3', name: '机器熊AI', rank: 3, scoreEarned: 0, isAI: true },
        ])
      );

      // 2) 一场固定组队 2v2：全能狐狸 & 组队熊猫 同队第1(各+2分)，混战猎豹与搭档第2(0分)
      tmp.store.recordGameResult(
        makeGame('TEAM_1', 'fixed_2v2', [
          { id: 'p2', name: '全能狐狸', rank: 1, scoreEarned: 2 },
          { id: 'p4', name: '组队熊猫', rank: 1, scoreEarned: 2 },
          { id: 'p1', name: '混战猎豹', rank: 2, scoreEarned: 0 },
          { id: 'p5', name: '蓝队AI', rank: 2, scoreEarned: 0, isAI: true },
        ])
      );

      // 全部模式总榜：混战猎豹 4分，全能狐狸 3分，组队熊猫 2分
      const allRows = tmp.store.getLeaderboard(50, 'human', 'all', 'score', Date.now(), 'all');
      expect(allRows.map((r) => [r.name, r.totalScore, r.gamesPlayed])).toEqual([
        ['混战猎豹', 4, 2],
        ['全能狐狸', 3, 2],
        ['组队熊猫', 2, 1],
      ]);

      // 个人混战筛选：只计入 FFA_1（不含组队熊猫）
      const ffaRows = tmp.store.getLeaderboard(50, 'human', 'all', 'score', Date.now(), 'ffa');
      expect(ffaRows.map((r) => [r.name, r.totalScore, r.gamesPlayed])).toEqual([
        ['混战猎豹', 4, 1],
        ['全能狐狸', 1, 1],
      ]);

      // 固定组队筛选：只计入 TEAM_1
      const teamRows = tmp.store.getLeaderboard(50, 'human', 'all', 'score', Date.now(), 'fixed_2v2');
      expect(teamRows.map((r) => [r.name, r.totalScore, r.firstCount, r.gamesPlayed])).toEqual([
        ['全能狐狸', 2, 1, 1],
        ['组队熊猫', 2, 1, 1],
        ['混战猎豹', 0, 0, 1],
      ]);
    } finally {
      tmp.cleanup();
    }
  });
});

describe('服务重启持久化与对局/大厅恢复', () => {
  it('大厅等待中房间重启后完整恢复配置、分队与重连令牌，且停服断开不会误删空房', () => {
    const tmp = createTempStore();
    let manager2: RoomManager | null = null;
    let store2: ProfileStore | null = null;
    try {
      const manager1 = new RoomManager(() => {}, tmp.store);
      const {
        room,
        mySlotId: hostId,
        reconnectToken: hostToken,
      } = manager1.createRoom('sock_host', '房主白狐', '🦊');
      const { mySlotId: friendId, reconnectToken: friendToken } = manager1.joinRoom(
        'sock_friend',
        room.roomId,
        '好友熊猫',
        '🐼'
      );
      manager1.addBotOrLocalPlayer('sock_host', 'local', '同屏小鹿');
      manager1.addBotOrLocalPlayer('sock_host', 'ai', '电脑狮AI');
      manager1.updateConfig('sock_host', {
        teamMode: 'fixed_2v2',
        startingCash: 4500,
        winAnimalCount: 12,
      });
      manager1.assignSlotTeam('sock_host', hostId, 'red');
      manager1.assignSlotTeam('sock_host', friendId, 'blue');

      // 游玩/等待期间 0 写库
      expect(tmp.store.loadActiveRooms()).toHaveLength(0);

      const shutdownRes = manager1.prepareForShutdown();
      expect(shutdownRes.savedRooms).toBe(1);

      // 停服过程中底层 socket 逐个断开，不应触发删房或覆写在线状态
      manager1.handleDisconnect('sock_host');
      manager1.handleDisconnect('sock_friend');
      expect(tmp.store.loadActiveRooms()).toHaveLength(1);

      // 新建 ProfileStore 与 RoomManager 模拟进程重启
      store2 = new ProfileStore(tmp.filePath);
      manager2 = new RoomManager(() => {}, store2);
      const restored = manager2.restoreActiveRooms();
      expect(restored.restoredLobby).toBe(1);
      expect(restored.restoredPlaying).toBe(0);
      expect(restored.droppedInvalid).toBe(0);

      const restoredRoom = manager2.getRoom(room.roomId);
      expect(restoredRoom).toBeDefined();
      expect(restoredRoom?.status).toBe('lobby');
      expect(restoredRoom?.config.teamMode).toBe('fixed_2v2');
      expect(restoredRoom?.config.startingCash).toBe(4500);
      expect(restoredRoom?.config.winAnimalCount).toBe(12);
      expect(restoredRoom?.slots.find((s) => s.id === hostId)?.connected).toBe(false);
      expect(restoredRoom?.slots.find((s) => s.id === friendId)?.connected).toBe(false);
      expect(restoredRoom?.slots.find((s) => s.id === hostId)?.teamId).toBe('red');
      expect(restoredRoom?.slots.find((s) => s.id === friendId)?.teamId).toBe('blue');

      // 房主凭原 reconnectToken 重连后，本地同屏玩家 socketId 也同步重绑
      const hostRejoined = manager2.joinRoom(
        'sock_host_new',
        room.roomId,
        '游客覆盖名',
        undefined,
        undefined,
        hostToken
      );
      expect(hostRejoined.mySlotId).toBe(hostId);
      expect(hostRejoined.reconnectToken).toBe(hostToken);
      expect(hostRejoined.room.slots.find((s) => s.id === hostId)?.connected).toBe(true);
      expect(hostRejoined.room.slots.find((s) => s.isLocalHuman)?.socketId).toBe('sock_host_new');

      // 好友凭原 reconnectToken 重连找回原席位
      const friendRejoined = manager2.joinRoom(
        'sock_friend_new',
        room.roomId,
        '好友熊猫',
        undefined,
        undefined,
        friendToken
      );
      expect(friendRejoined.mySlotId).toBe(friendId);
      expect(friendRejoined.room.slots.find((s) => s.id === friendId)?.connected).toBe(true);
    } finally {
      manager2?.prepareForShutdown();
      store2?.close();
      tmp.cleanup();
    }
  });

  it('进行中对局重启恢复后暂停防 AI 抢跑、校准 seqCounter，并在重连唤醒与终局后正确清理表记录', () => {
    const tmp = createTempStore();
    vi.useFakeTimers();
    let manager1: RoomManager | null = null;
    let manager2: RoomManager | null = null;
    let store2: ProfileStore | null = null;
    try {
      manager1 = new RoomManager(() => {}, tmp.store);
      const {
        room,
        mySlotId: hostId,
        reconnectToken: hostToken,
      } = manager1.createRoom('sock_h', '探险人类', '🦊');
      manager1.addBotOrLocalPlayer('sock_h', 'ai', '狂野雄狮AI');
      manager1.updateConfig('sock_h', {
        randomStartCorner: false,
        randomTurnOrder: false,
        startingCash: 15000,
        winAnimalCount: 3,
        startWithFreeAnimal: true,
        turnTimeoutSeconds: 15,
      });
      manager1.startGame('sock_h');

      // 人类先行掷骰推进一步（产生更高 seq 并切到 AI 或买入提示）
      manager1.handleGameAction('sock_h', hostId, { type: 'ROLL_DICE' });
      // 游玩期间 0 写库
      expect(tmp.store.loadActiveRooms()).toHaveLength(0);

      const seqBeforeRestart = manager1.getEngineSeqCounter();
      const roundBeforeRestart = room.game!.round;
      const aiCashBefore = room.game!.players.find((p) => p.isAI)!.cash;

      const shutdownRes = manager1.prepareForShutdown();
      expect(shutdownRes.savedRooms).toBe(1);
      expect(tmp.store.loadActiveRooms().some((r) => r.roomId === room.roomId)).toBe(true);

      // 重启恢复
      store2 = new ProfileStore(tmp.filePath);
      manager2 = new RoomManager(() => {}, store2);
      const restored = manager2.restoreActiveRooms();
      expect(restored.restoredPlaying).toBe(1);
      expect(manager2.getEngineSeqCounter()).toBeGreaterThan(seqBeforeRestart);

      const restoredRoom = manager2.getRoom(room.roomId)!;
      expect(restoredRoom.status).toBe('playing');
      expect(restoredRoom.game?.turnDeadlineAt).toBeNull();
      expect(restoredRoom.slots.find((s) => s.id === hostId)?.connected).toBe(false);

      // 在真人重连前推进 60 秒：AI 不得抢跑，真人也不得被误判超时托管
      vi.advanceTimersByTime(60_000);
      expect(restoredRoom.game?.round).toBe(roundBeforeRestart);
      expect(restoredRoom.game?.players.find((p) => p.id === hostId)?.autoManaged).toBeFalsy();
      expect(restoredRoom.game?.players.find((p) => p.isAI)?.cash).toBe(aiCashBefore);

      // 真人凭原令牌重连，2 秒后唤醒对局并恢复正常节奏
      const rejoined = manager2.joinRoom(
        'sock_h_reborn',
        room.roomId,
        '探险人类',
        undefined,
        undefined,
        hostToken
      );
      expect(rejoined.mySlotId).toBe(hostId);
      expect(restoredRoom.slots.find((s) => s.id === hostId)?.connected).toBe(true);

      // 唤醒窗口内收到非法/非当前回合的操作抛错时，不得误清恢复唤醒定时器
      expect(() =>
        manager2!.handleGameAction('sock_h_reborn', 'wrong_player_id', { type: 'ROLL_DICE' })
      ).toThrow('当前不是该玩家的回合');

      vi.advanceTimersByTime(2000);

      // 持续推动直至终局（开局已赠 1 只动物，买满 3 只即可自然进入 GAME_OVER）
      let guard = 0;
      while (restoredRoom.game && restoredRoom.game.phase !== 'GAME_OVER' && guard < 120) {
        const g = restoredRoom.game;
        const actorId = getPendingActorId(g);
        const actor = g.players.find((pl) => pl.id === actorId);
        if (!actor || actor.isAI || actor.autoManaged) {
          vi.advanceTimersByTime(30_000);
        } else {
          const p = g.phase;
          if (p === 'WAIT_ROLL') manager2.handleGameAction('sock_h_reborn', hostId, { type: 'ROLL_DICE' });
          else if (p === 'FORK_CHOICE') manager2.handleGameAction('sock_h_reborn', hostId, { type: 'ROLL_FORK_DICE' });
          else if (p === 'STAR_SCAN_FORK') manager2.handleGameAction('sock_h_reborn', hostId, { type: 'ROLL_STAR_SCAN_FORK' });
          else if (p === 'BUY_PROMPT') manager2.handleGameAction('sock_h_reborn', hostId, { type: 'BUY_DECISION', buy: true });
          else if (p === 'ANIMAL_AUCTION') manager2.handleGameAction('sock_h_reborn', hostId, { type: 'AUCTION_ACTION', action: 'pass' });
          else if (p === 'TOLL_CHOICE') manager2.handleGameAction('sock_h_reborn', hostId, { type: 'TOLL_DECISION', useFreeToll: true });
          else if (p === 'CHANCE_DRAW') manager2.handleGameAction('sock_h_reborn', hostId, { type: 'CHANCE_DRAW' });
          else if (p === 'CHANCE_DISPLAY') manager2.handleGameAction('sock_h_reborn', hostId, { type: 'CHANCE_CONFIRM' });
          else if (p === 'CHANCE_TARGET_SELECT') {
            const target = g.players.find((pl) => pl.id !== hostId && !pl.bankrupt);
            if (target) manager2.handleGameAction('sock_h_reborn', hostId, { type: 'CHANCE_CHOOSE_TARGET', targetPlayerId: target.id });
            else break;
          } else if (p === 'STAR_BLUE_CONFIRM') manager2.handleGameAction('sock_h_reborn', hostId, { type: 'STAR_BLUE_CONFIRM' });
          else if (p === 'STAR_YELLOW_CONFIRM') manager2.handleGameAction('sock_h_reborn', hostId, { type: 'STAR_YELLOW_CONFIRM', accept: true });
          else if (p === 'STAR_RED_SELECT') {
            const target = g.players.find((pl) => pl.id !== hostId && !pl.bankrupt && pl.animals.length > 0);
            if (target) manager2.handleGameAction('sock_h_reborn', hostId, { type: 'STAR_RED_CHOOSE', targetPlayerId: target.id });
            else break;
          } else if (p === 'STAR_RED_DUEL_ROLL') {
            manager2.handleGameAction('sock_h_reborn', hostId, { type: 'STAR_RED_DUEL_ROLL' });
          } else if (p === 'STAR_BLACK_SELECT') {
            manager2.handleGameAction('sock_h_reborn', hostId, {
              type: 'STAR_BLACK_CHOOSE',
              animalInstanceId: null,
            });
          } else if (p === 'JAIL_TURN') {
            manager2.handleGameAction('sock_h_reborn', hostId, { type: 'JAIL_DECISION', choice: 'wait' });
          } else if (p === 'JAIL_PASS_OFFER') {
            manager2.handleGameAction('sock_h_reborn', hostId, { type: 'JAIL_PASS_RESPONSE', accept: false });
          } else if (p === 'COUNTER_OFFER') {
            manager2.handleGameAction('sock_h_reborn', hostId, { type: 'COUNTER_RESPONSE', nullify: false });
          } else if (p === 'WORD_COOP_OFFER') {
            manager2.handleGameAction('sock_h_reborn', hostId, { type: 'WORD_COOP_RESPONSE', accept: false });
          } else {
            vi.advanceTimersByTime(30_000);
          }
        }
        guard++;
      }

      expect(restoredRoom.game?.phase).toBe('GAME_OVER');
      expect(restoredRoom.status).toBe('finished');
      expect(manager2.getEngineSeqCounter()).toBeGreaterThan(seqBeforeRestart);
      // 下一次停服刷盘应整表替换并清除已终局房间记录
      const postFinishShutdown = manager2.prepareForShutdown();
      expect(postFinishShutdown.savedRooms).toBe(0);
      expect(postFinishShutdown.dirty).toBe(true);
      expect(store2.loadActiveRooms().some((r) => r.roomId === room.roomId)).toBe(false);
    } finally {
      manager1?.prepareForShutdown();
      manager2?.prepareForShutdown();
      vi.useRealTimers();
      store2?.close();
      tmp.cleanup();
    }
  });

  it('停服整表替换准确反映回到大厅与解散状态，并安全剔除过期/损坏记录', () => {
    const tmp = createTempStore();
    let manager1: RoomManager | null = null;
    let manager2: RoomManager | null = null;
    let store2: ProfileStore | null = null;
    try {
      manager1 = new RoomManager(() => {}, tmp.store);
      const { room: roomA } = manager1.createRoom('sock_a', '房主A');
      manager1.addBotOrLocalPlayer('sock_a', 'ai', '电脑A');
      manager1.startGame('sock_a');

      // 回到大厅与建房/解散操作期间均不写 active_rooms
      manager1.restartToLobby('sock_a');
      const { room: roomB } = manager1.createRoom('sock_b', '房主B');
      manager1.disbandRoom('sock_b');
      expect(tmp.store.loadActiveRooms()).toHaveLength(0);

      // 停服时仅保存仍在活跃的 roomA（已转为 lobby），不包含已解散的 roomB
      const shutdownRes = manager1.prepareForShutdown();
      expect(shutdownRes.savedRooms).toBe(1);
      const savedRows = tmp.store.loadActiveRooms();
      expect(savedRows).toHaveLength(1);
      expect(savedRows[0].roomId).toBe(roomA.roomId);
      expect(savedRows[0].status).toBe('lobby');
      expect(savedRows.some((r) => r.roomId === roomB.roomId)).toBe(false);

      // 直接向底层 SQLite 注入过期大厅记录、坏 JSON 记录、以及旧 schemaVersion 记录
      const rawDb = new DatabaseSync(tmp.filePath);
      try {
        const staleTime = Date.now() - 10 * 60 * 60 * 1000;
        rawDb
          .prepare(
            `INSERT INTO active_rooms (room_id, status, schema_version, room_state_json, reconnect_tokens_json, archived_logs_json, seq_cursor, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run('STALE1', 'lobby', 1, '{}', '{}', '{}', 1, staleTime);
        rawDb
          .prepare(
            `INSERT INTO active_rooms (room_id, status, schema_version, room_state_json, reconnect_tokens_json, archived_logs_json, seq_cursor, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run('BADJSON', 'playing', 1, '{not-json', '{}', '{}', 1, Date.now());
        rawDb
          .prepare(
            `INSERT INTO active_rooms (room_id, status, schema_version, room_state_json, reconnect_tokens_json, archived_logs_json, seq_cursor, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run('OLDVER', 'playing', 999, '{}', '{}', '{}', 1, Date.now());
      } finally {
        rawDb.close();
      }

      store2 = new ProfileStore(tmp.filePath);
      manager2 = new RoomManager(() => {}, store2);
      const res = manager2.restoreActiveRooms();
      expect(res.pruned).toBe(1);
      expect(res.droppedInvalid).toBe(2);
      expect(res.restoredLobby).toBe(1);
      expect(manager2.getRoom(roomA.roomId)?.status).toBe('lobby');
      // 仅保留合法的 roomA
      expect(store2.loadActiveRooms().map((r) => r.roomId)).toEqual([roomA.roomId]);
    } finally {
      manager1?.prepareForShutdown();
      manager2?.prepareForShutdown();
      store2?.close();
      tmp.cleanup();
    }
  });

  it('魔王围猎模式：校验 3~6 人门槛、切换玩家或 AI 为大魔王及兜底重平衡', () => {
    const tmp = createTempStore();
    const manager = new RoomManager(() => {}, tmp.store);
    try {
      const { room, mySlotId: hostId } = manager.createRoom('sock_h', '房主', '🦊');
      manager.addBotOrLocalPlayer('sock_h', 'ai', '智囊熊猫AI');
      manager.updateConfig('sock_h', { teamMode: 'boss_hunt', teamEconomyMode: 'shared_wallet' });
      expect(room.config.teamMode).toBe('boss_hunt');
      expect(room.config.teamEconomyMode).toBe('shared_wallet');
      expect(room.config.maxRounds).toBe(18);
      expect(room.slots.filter((s) => s.isBoss)).toHaveLength(1);
      // 禁用不限回合（0 会被自动修正）
      manager.updateConfig('sock_h', { maxRounds: 0 });
      expect(room.config.maxRounds).toBeGreaterThan(0);

      // 2 人局拦截开局
      expect(() => manager.startGame('sock_h')).toThrow(/3 ~ 6 名玩家/);

      // 加入第 3 人、第 4 人：推荐轮数自动随人数从 18 -> 20
      const aiSlot = room.slots.find((s) => s.isAI)!;
      manager.addBotOrLocalPlayer('sock_h', 'ai', '雄狮AI');
      expect(room.config.maxRounds).toBe(18); // 3 人(1v2) 推荐 18 轮
      manager.setBossSlot('sock_h', aiSlot.id);
      expect(aiSlot.isBoss).toBe(true);
      expect(room.slots.find((s) => s.id === hostId)?.isBoss).toBe(false);

      // 房主手动改为 30 轮后，增减人数仍保留自定义 30 轮；若按推荐值 20/22 则自动同步
      manager.addBotOrLocalPlayer('sock_h', 'ai', 'A4');
      expect(room.config.maxRounds).toBe(20); // 4 人(1v3) 自动同步 20 轮
      manager.updateConfig('sock_h', { maxRounds: 30 });
      expect(room.config.maxRounds).toBe(30);

      // 7 人局拦截开局
      manager.addBotOrLocalPlayer('sock_h', 'ai', 'A5');
      manager.addBotOrLocalPlayer('sock_h', 'ai', 'A6');
      manager.addBotOrLocalPlayer('sock_h', 'ai', 'A7');
      expect(room.config.maxRounds).toBe(30);
      expect(() => manager.startGame('sock_h')).toThrow(/3 ~ 6 名玩家/);

      // 移除到 4 人（1v3），且移除原本设为魔王的 AI 后会自动重指派 1 名魔王
      manager.removeSlot('sock_h', room.slots[6].id);
      manager.removeSlot('sock_h', room.slots[5].id);
      manager.removeSlot('sock_h', room.slots[4].id);
      manager.removeSlot('sock_h', aiSlot.id);
      expect(room.slots).toHaveLength(3);
      expect(room.slots.filter((s) => s.isBoss)).toHaveLength(1);

      const started = manager.startGame('sock_h');
      expect(started.status).toBe('playing');
      expect(started.game?.config.teamMode).toBe('boss_hunt');
      expect(started.game?.players.filter((p) => p.factionRole === 'boss')).toHaveLength(1);
    } finally {
      manager.prepareForShutdown();
      tmp.cleanup();
    }
  });
});
