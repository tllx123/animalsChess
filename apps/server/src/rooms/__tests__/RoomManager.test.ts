import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { RoomManager } from '../RoomManager.js';
import {
  ProfileStore,
  normalizeClientIp,
  sanitizeAvatarImage,
} from '../../storage/ProfileStore.js';
import {
  DEFAULT_GAME_CONFIG,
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

  it('ProfileStore 按 IP 持久化记住改名后的昵称，且终局按名次(10/5/2/1/0)累计人类积分榜', () => {
    const tmp = createTempStore();
    try {
      expect(normalizeClientIp('::ffff:192.168.1.88')).toBe('192.168.1.88');
      expect(normalizeClientIp('::1')).toBe('127.0.0.1');

      // 同一 IP 首次改名 -> 再改名 -> 重启加载仍记住最后一次改的名字
      tmp.store.saveNicknameForIp('::ffff:192.168.1.88', '初代探险家', '🦊');
      tmp.store.saveNicknameForIp('192.168.1.88', '霸气虎王', '🐯');

      const reloaded = new ProfileStore(tmp.filePath);
      const profile = reloaded.getProfileByIp('192.168.1.88');
      expect(profile.nickname).toBe('霸气虎王');
      expect(profile.avatarEmoji).toBe('🐯');

      // 模拟 6 人对局（第1/2/3/4/5真人 + 1名AI）：第1名+10, 第2名(AI不计历史榜), 第3名+2, 第4名+1, 第5名0
      const mockGame = {
        roomId: 'RANK1',
        round: 5,
        currentPlayerIndex: 0,
        phase: 'GAME_OVER',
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
      expect(mockGame.rankings![0].scoreEarned).toBe(10);
      expect(mockGame.rankings![0].totalScore).toBe(10);
      expect(mockGame.rankings![1].isAI).toBe(true);
      expect(mockGame.rankings![1].scoreEarned).toBe(5);
      expect(mockGame.rankings![1].totalScore).toBe(5);
      expect(mockGame.rankings![2].scoreEarned).toBe(2);
      expect(mockGame.rankings![3].scoreEarned).toBe(1);
      expect(mockGame.rankings![4].scoreEarned).toBe(0);

      // 霸气虎王再赢一局第 2 名 (+5)，总分累计为 15
      const mockGame2 = {
        ...mockGame,
        roomId: 'RANK2',
        players: [{ id: 'p1', name: '霸气虎王', isAI: false }] as GameState['players'],
        rankings: [
          { rank: 2, playerId: 'p1', playerName: '霸气虎王', avatarEmoji: '🐯', color: '#E11D48', animalCount: 5, cash: 900, animalValue: 1500, totalAssets: 2400, isWinner: false, bankrupt: false },
        ],
      } as GameState;
      reloaded.recordGameResult(mockGame2);

      const storeAfter = new ProfileStore(tmp.filePath);
      const lbAll = storeAfter.getLeaderboard(50, 'all');
      expect(lbAll.map((x) => x.name)).toContain('机灵狐狸AI');
      expect(lbAll.find((x) => x.name === '机灵狐狸AI')).toEqual(
        expect.objectContaining({ isAI: true, totalScore: 5, secondCount: 1 })
      );

      const lbHuman = storeAfter.getLeaderboard(50, 'human');
      expect(lbHuman.map((x) => x.name)).not.toContain('机灵狐狸AI');
      expect(lbHuman[0]).toEqual(
        expect.objectContaining({
          name: '霸气虎王',
          isAI: false,
          totalScore: 15,
          gamesPlayed: 2,
          firstCount: 1,
          secondCount: 1,
        })
      );
      expect(lbHuman.find((x) => x.name === '雪域狼王')?.totalScore).toBe(2);
      expect(lbHuman.find((x) => x.name === '闪电兔')?.totalScore).toBe(1);
      expect(lbHuman.find((x) => x.name === '迟到龟')?.totalScore).toBe(0);
      expect(storeAfter.getMatchHistory()).toHaveLength(2);

      // 校验单玩家每局历史与单局详情查询
      const tigerMatches = storeAfter.getPlayerMatches('霸气虎王');
      expect(tigerMatches.history?.totalScore).toBe(15);
      expect(tigerMatches.matches).toHaveLength(2);
      expect(tigerMatches.matches.map((m) => m.roomId)).toEqual(['RANK2', 'RANK1']);

      const rank1MatchId = tigerMatches.matches[1].matchId;
      const detail = storeAfter.getMatchDetail(rank1MatchId);
      expect(detail).not.toBeNull();
      expect(detail?.roomId).toBe('RANK1');
      expect(detail?.players).toHaveLength(5);
      expect(detail?.players[0].animals?.[0]).toEqual(
        expect.objectContaining({ animalId: 'm_tiger', bonusAttack: 200 })
      );
      expect(detail?.players[0].ridingAnimalName).toBeDefined();
      expect(detail?.highlights[0]).toContain('霸气虎王率先集齐');

      reloaded.close();
      storeAfter.close();
    } finally {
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

      // 4. 补满 8 人校验前 8 位玩家色系严格为：红、蓝、黄、绿、橙、粉红、紫、黑
      room = manager.addBotOrLocalPlayer('sock_host', 'local', '本地选手7');
      room = manager.addBotOrLocalPlayer('sock_host', 'ai');
      expect(room.slots.map((s) => s.color)).toEqual([
        '#DC2626', // 红
        '#2563EB', // 蓝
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
});
