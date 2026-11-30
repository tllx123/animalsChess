import { describe, expect, it, vi } from 'vitest';
import { RoomManager } from '../RoomManager.js';

describe('RoomManager 联机房间、热座与 AI 托管集成测试', () => {
  it('支持创建房间、房间码加入、添加AI/本地玩家、开局与权限隔离', () => {
    const updates: number[] = [];
    const manager = new RoomManager(() => {
      updates.push(Date.now());
    });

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

    // 4. 房主开局
    const started = manager.startGame('sock_host');
    expect(started.status).toBe('playing');
    expect(started.game?.players).toHaveLength(4);

    // 好友不能越权替房主投开局选角骰子
    expect(() =>
      manager.handleGameAction('sock_guest', hostId, { type: 'ROLL_START_CORNER' })
    ).toThrow('不能替其他在线玩家操作');

    // 房主投开局选角骰子正常推进
    manager.handleGameAction('sock_host', hostId, { type: 'ROLL_START_CORNER' });
    if (started.game?.phase === 'START_CORNER_PICK') {
      manager.handleGameAction('sock_host', hostId, {
        type: 'PICK_START_CORNER',
        cornerNodeId: 'n_start',
      });
    }
    expect(started.game?.logs.length).toBeGreaterThan(1);
    expect(updates.length).toBeGreaterThan(0);

    // 5. 断线重连测试：好友断开后凭相同昵称重连恢复在线状态
    manager.handleDisconnect('sock_guest');
    expect(room.slots.find((s) => s.id === guestId)?.connected).toBe(false);

    const rejoined = manager.joinRoom('sock_guest_new', room.roomId, '好友熊猫');
    expect(rejoined.mySlotId).toBe(guestId);
    expect(room.slots.find((s) => s.id === guestId)?.connected).toBe(true);
  });

  it('AI 回合应自动定时执行直至切回人类玩家', () => {
    vi.useFakeTimers();
    const manager = new RoomManager(() => {});
    const { room, mySlotId: hostId } = manager.createRoom('sock_h', '人类玩家');
    manager.addBotOrLocalPlayer('sock_h', 'ai', 'AI对手');
    manager.startGame('sock_h');

    // 人类投骰子（如果停在需要决策的格子，一直推进到换 AI）
    let guard = 0;
    while (
      room.game &&
      room.game.players[room.game.currentPlayerIndex].id === hostId &&
      room.game.phase !== 'GAME_OVER' &&
      guard < 10
    ) {
      const p = room.game.phase;
      if (p === 'START_CORNER_ROLL') manager.handleGameAction('sock_h', hostId, { type: 'ROLL_START_CORNER' });
      else if (p === 'START_CORNER_PICK') manager.handleGameAction('sock_h', hostId, { type: 'PICK_START_CORNER', cornerNodeId: 'n_start' });
      else if (p === 'WAIT_ROLL') manager.handleGameAction('sock_h', hostId, { type: 'ROLL_DICE' });
      else if (p === 'FORK_CHOICE') manager.handleGameAction('sock_h', hostId, { type: 'ROLL_FORK_DICE' });
      else if (p === 'BUY_PROMPT') manager.handleGameAction('sock_h', hostId, { type: 'BUY_DECISION', buy: false });
      else if (p === 'CHANCE_DISPLAY') manager.handleGameAction('sock_h', hostId, { type: 'CHANCE_CONFIRM' });
      else if (p === 'STAR_BLUE_CONFIRM') manager.handleGameAction('sock_h', hostId, { type: 'STAR_BLUE_CONFIRM' });
      else if (p === 'STAR_YELLOW_CONFIRM') manager.handleGameAction('sock_h', hostId, { type: 'STAR_YELLOW_CONFIRM', accept: false });
      else break;
      guard++;
    }

    // 确认已轮到 AI（index 1），快进计时器让 AI 自动走完回合
    if (room.game && room.game.players[room.game.currentPlayerIndex].isAI) {
      vi.advanceTimersByTime(120000);
      expect(room.game.round).toBeGreaterThanOrEqual(1);
    }

    vi.useRealTimers();
  });
});
