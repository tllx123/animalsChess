import {
  AI_COLORS,
  HUMAN_COLORS,
  PLAYER_AVATARS,
  type GameActionPayload,
  type GameConfig,
  type LobbyPlayerSlot,
  type RoomState,
} from '@animal-monopoly/shared';
import { DEFAULT_GAME_CONFIG, GameEngine } from '../engine/GameEngine.js';
import { AIController } from '../engine/AIController.js';
import { ProfileStore } from '../storage/ProfileStore.js';

const AI_NAMES = ['机灵狐狸AI', '森林熊猫AI', '狂野雄狮AI', '深海鲸灵AI', '极地雪鸮AI', '草原猎豹AI', '闪电螳螂AI'];

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export class RoomManager {
  private rooms = new Map<string, RoomState>();
  private socketToRoom = new Map<string, { roomId: string; slotId: string }>();
  private aiTimers = new Map<string, NodeJS.Timeout>();
  private lastPlayedSeqByRoom = new Map<string, number>();
  private recordedFinishedRooms = new Set<string>();
  private engine = new GameEngine();
  private aiController = new AIController();
  private profileStore: ProfileStore;
  private onRoomUpdated: (room: RoomState) => void;

  constructor(onRoomUpdated: (room: RoomState) => void, profileStore?: ProfileStore) {
    this.onRoomUpdated = onRoomUpdated;
    this.profileStore = profileStore ?? new ProfileStore();
  }

  public getRoom(roomId: string): RoomState | undefined {
    return this.rooms.get(roomId.toUpperCase());
  }

  public listPublicRooms(): Array<{
    roomId: string;
    playerCount: number;
    status: RoomState['status'];
    hostName: string;
  }> {
    return Array.from(this.rooms.values()).map((r) => ({
      roomId: r.roomId,
      playerCount: r.slots.length,
      status: r.status,
      hostName: r.slots.find((s) => s.id === r.hostSlotId)?.name ?? '房主',
    }));
  }

  public createRoom(
    socketId: string,
    playerName: string,
    avatarEmoji?: string
  ): { room: RoomState; mySlotId: string } {
    this.leaveCurrentRoom(socketId);

    let roomId = generateRoomCode();
    while (this.rooms.has(roomId)) {
      roomId = generateRoomCode();
    }

    const hostSlot: LobbyPlayerSlot = {
      id: `p_${Math.random().toString(36).slice(2, 9)}`,
      name: playerName.trim() || '玩家1',
      avatarEmoji: avatarEmoji || PLAYER_AVATARS[0],
      color: HUMAN_COLORS[0],
      isAI: false,
      isLocalHuman: false,
      socketId,
      ready: true,
      connected: true,
    };

    const room: RoomState = {
      roomId,
      hostSlotId: hostSlot.id,
      status: 'lobby',
      config: { ...DEFAULT_GAME_CONFIG },
      slots: [hostSlot],
      game: null,
    };

    this.rooms.set(roomId, room);
    this.socketToRoom.set(socketId, { roomId, slotId: hostSlot.id });
    return { room, mySlotId: hostSlot.id };
  }

  public joinRoom(
    socketId: string,
    roomIdRaw: string,
    playerName: string,
    avatarEmoji?: string
  ): { room: RoomState; mySlotId: string } {
    const roomId = roomIdRaw.trim().toUpperCase();
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new Error(`房间 ${roomId} 不存在`);
    }

    // 支持断线重连恢复同槽位
    const cleanName = playerName.trim() || `玩家${room.slots.length + 1}`;
    const disconnectedMatch = room.slots.find(
      (s) => !s.isAI && !s.isLocalHuman && !s.connected && s.name === cleanName
    );
    if (disconnectedMatch) {
      this.leaveCurrentRoom(socketId);
      disconnectedMatch.socketId = socketId;
      disconnectedMatch.connected = true;
      if (room.game) {
        const gp = room.game.players.find((p) => p.id === disconnectedMatch.id);
        if (gp) {
          gp.ownerSocketId = socketId;
          gp.connected = true;
        }
      }
      this.socketToRoom.set(socketId, { roomId, slotId: disconnectedMatch.id });
      this.onRoomUpdated(room);
      return { room, mySlotId: disconnectedMatch.id };
    }

    if (room.status !== 'lobby') {
      throw new Error('该房间已经开始对局，无法中途加入新玩家');
    }
    if (room.slots.length >= 8) {
      throw new Error('房间已满（最多 8 人）');
    }

    this.leaveCurrentRoom(socketId);

    const usedIdx = room.slots.length;
    const slot: LobbyPlayerSlot = {
      id: `p_${Math.random().toString(36).slice(2, 9)}`,
      name: cleanName,
      avatarEmoji: avatarEmoji || PLAYER_AVATARS[usedIdx % PLAYER_AVATARS.length],
      color: this.pickNextColor(room, false),
      isAI: false,
      isLocalHuman: false,
      socketId,
      ready: true,
      connected: true,
    };

    room.slots.push(slot);
    this.socketToRoom.set(socketId, { roomId, slotId: slot.id });
    this.onRoomUpdated(room);
    return { room, mySlotId: slot.id };
  }

  public addBotOrLocalPlayer(
    socketId: string,
    kind: 'ai' | 'local',
    customName?: string
  ): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (room.hostSlotId !== slotId) {
      throw new Error('只有房主可以添加 AI 或本地玩家');
    }
    if (room.status !== 'lobby') {
      throw new Error('对局开始后不可增减玩家');
    }
    if (room.slots.length >= 8) {
      throw new Error('房间人数已达上限（8人）');
    }

    const idx = room.slots.length;
    const defaultName =
      kind === 'ai'
        ? AI_NAMES[room.slots.filter((s) => s.isAI).length % AI_NAMES.length]
        : `本地玩家${room.slots.filter((s) => s.isLocalHuman).length + 1}`;

    const slot: LobbyPlayerSlot = {
      id: `p_${Math.random().toString(36).slice(2, 9)}`,
      name: customName?.trim() || defaultName,
      avatarEmoji: PLAYER_AVATARS[idx % PLAYER_AVATARS.length],
      color: this.pickNextColor(room, kind === 'ai'),
      isAI: kind === 'ai',
      isLocalHuman: kind === 'local',
      socketId: kind === 'local' ? socketId : null,
      ready: true,
      connected: true,
    };

    room.slots.push(slot);
    this.onRoomUpdated(room);
    return room;
  }

  public removeSlot(socketId: string, targetSlotId: string): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (room.hostSlotId !== slotId) {
      throw new Error('只有房主可以移除玩家');
    }
    if (room.status !== 'lobby') {
      throw new Error('对局已开始，不可移除玩家');
    }
    if (targetSlotId === room.hostSlotId) {
      throw new Error('不能移除房主自己');
    }
    const target = room.slots.find((s) => s.id === targetSlotId);
    if (target && target.socketId && !target.isLocalHuman) {
      this.socketToRoom.delete(target.socketId);
    }
    room.slots = room.slots.filter((s) => s.id !== targetSlotId);
    this.onRoomUpdated(room);
    return room;
  }

  public updateConfig(socketId: string, patch: Partial<GameConfig>): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (room.hostSlotId !== slotId) {
      throw new Error('只有房主可以修改房间设置');
    }
    if (room.status !== 'lobby') {
      throw new Error('游戏开始后无法修改设置');
    }
    room.config = {
      ...room.config,
      ...patch,
      startingCash: Math.max(1000, Math.min(20000, Number(patch.startingCash ?? room.config.startingCash))),
      winAnimalCount: Math.max(3, Math.min(20, Number(patch.winAnimalCount ?? room.config.winAnimalCount))),
    };
    this.onRoomUpdated(room);
    return room;
  }

  public startGame(socketId: string): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (room.hostSlotId !== slotId) {
      throw new Error('只有房主可以开始游戏');
    }
    if (room.slots.length < 1 || room.slots.length > 8) {
      throw new Error('游戏支持 1 到 8 名玩家');
    }

    room.game = this.engine.createInitialGameState(room.roomId, room.slots, room.config);
    room.status = 'playing';
    this.recordedFinishedRooms.delete(room.roomId);
    this.onRoomUpdated(room);
    this.scheduleAIIfNeeded(room);
    return room;
  }

  public restartToLobby(socketId: string): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (room.hostSlotId !== slotId) {
      throw new Error('只有房主可以重置房间');
    }
    this.clearAITimer(room.roomId);
    this.lastPlayedSeqByRoom.delete(room.roomId);
    this.recordedFinishedRooms.delete(room.roomId);
    room.status = 'lobby';
    room.game = null;
    this.onRoomUpdated(room);
    return room;
  }

  public handleGameAction(socketId: string, actorPlayerId: string, action: GameActionPayload): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (!room.game) {
      throw new Error('对局尚未开始');
    }

    const currentPlayer = room.game.players[room.game.currentPlayerIndex];
    if (!currentPlayer || currentPlayer.id !== actorPlayerId) {
      throw new Error('当前不是该玩家的回合');
    }

    // 权限校验：联机人类只能操作自己的槽位；本地热座玩家由房主 socket 操作
    const slot = room.slots.find((s) => s.id === actorPlayerId);
    if (!slot) {
      throw new Error('玩家不存在');
    }
    if (slot.isAI) {
      throw new Error('AI 回合由系统自动托管');
    }
    if (slot.isLocalHuman) {
      if (room.hostSlotId !== slotId) {
        throw new Error('本地玩家只能由房主端操作');
      }
    } else if (slot.id !== slotId) {
      throw new Error('你不能替其他在线玩家操作');
    }

    this.engine.applyAction(room.game, actorPlayerId, action);
    if (room.game.phase === 'GAME_OVER') {
      this.finalizeGameIfNeeded(room);
      this.clearAITimer(room.roomId);
    }

    this.onRoomUpdated(room);
    this.scheduleAIIfNeeded(room);
    return room;
  }

  public handleDisconnect(socketId: string): void {
    const ref = this.socketToRoom.get(socketId);
    if (!ref) return;
    this.socketToRoom.delete(socketId);

    const room = this.rooms.get(ref.roomId);
    if (!room) return;

    const slot = room.slots.find((s) => s.id === ref.slotId);
    if (slot) {
      slot.connected = false;
      if (room.game) {
        const gp = room.game.players.find((p) => p.id === slot.id);
        if (gp) gp.connected = false;
      }
    }

    // 若房间内没有任何在线真人，则大厅阶段可清理房间
    const hasOnlineHuman = room.slots.some((s) => !s.isAI && !s.isLocalHuman && s.connected);
    if (!hasOnlineHuman && room.status === 'lobby') {
      this.clearAITimer(room.roomId);
      this.rooms.delete(room.roomId);
      return;
    }

    this.onRoomUpdated(room);
  }

  public leaveCurrentRoom(socketId: string): void {
    const ref = this.socketToRoom.get(socketId);
    if (!ref) return;
    this.socketToRoom.delete(socketId);
    const room = this.rooms.get(ref.roomId);
    if (!room) return;

    if (room.status === 'lobby') {
      room.slots = room.slots.filter((s) => s.id !== ref.slotId && !(s.isLocalHuman && s.socketId === socketId));
      if (room.slots.filter((s) => !s.isAI).length === 0) {
        this.clearAITimer(room.roomId);
        this.rooms.delete(room.roomId);
        return;
      }
      if (room.hostSlotId === ref.slotId) {
        const nextHuman = room.slots.find((s) => !s.isAI && !s.isLocalHuman);
        if (nextHuman) {
          room.hostSlotId = nextHuman.id;
        }
      }
      this.onRoomUpdated(room);
    } else {
      const slot = room.slots.find((s) => s.id === ref.slotId);
      if (slot) slot.connected = false;
      if (room.game) {
        const gp = room.game.players.find((p) => p.id === ref.slotId);
        if (gp) gp.connected = false;
      }
      this.onRoomUpdated(room);
    }
  }

  /** 房主解散房间：清理定时器与房间实例，使所有成员回归大厅 */
  public disbandRoom(socketId: string): {
    roomId: string;
    hostName: string;
    memberSocketIds: string[];
  } {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (room.hostSlotId !== slotId) {
      throw new Error('只有房主可以解散房间');
    }

    const hostName = room.slots.find((s) => s.id === room.hostSlotId)?.name ?? '房主';
    const memberSocketIds: string[] = [];

    for (const [sid, ref] of this.socketToRoom.entries()) {
      if (ref.roomId === room.roomId) {
        memberSocketIds.push(sid);
        this.socketToRoom.delete(sid);
      }
    }

    this.clearAITimer(room.roomId);
    this.lastPlayedSeqByRoom.delete(room.roomId);
    this.recordedFinishedRooms.delete(room.roomId);
    this.rooms.delete(room.roomId);

    return {
      roomId: room.roomId,
      hostName,
      memberSocketIds,
    };
  }

  private scheduleAIIfNeeded(room: RoomState): void {
    this.clearAITimer(room.roomId);
    if (!room.game || room.game.phase === 'GAME_OVER') return;

    const current = room.game.players[room.game.currentPlayerIndex];
    if (!current || !current.isAI || current.bankrupt) return;

    // 留出足够的视觉动画播放时间：确保前一位玩家完全走完棋子并停稳后，再轮到下一个 AI 行动
    const currentSeq = room.game.lastStep?.actionSeq ?? 0;
    const lastPlayedSeq = this.lastPlayedSeqByRoom.get(room.roomId) ?? 0;
    const isNewStep = currentSeq > lastPlayedSeq;
    if (isNewStep) {
      this.lastPlayedSeqByRoom.set(room.roomId, currentSeq);
    }

    const stepCount = room.game.lastStep?.pathTaken
      ? Math.max(0, room.game.lastStep.pathTaken.length - 1)
      : 0;
    const hasDiceAnim = Boolean(
      room.game.lastStep?.diceValue ||
        room.game.lastStep?.forkDiceValue ||
        room.game.lastStep?.startCornerDiceValue
    );

    const hasTollEvent = Boolean(room.game.lastStep?.tollEvent);
    const hasBattle = Boolean(room.game.lastStep?.battleSummary);
    const hasCashLoss = Boolean(
      room.game.recentCashChanges?.items.some((i) => i.delta < 0)
    );
    const scanPlan = room.game.lastStep?.starScan;
    const starScanMs = scanPlan
      ? 1000 +
        (Math.max(0, scanPlan.playerSearchPath.length - 1) * 140 +
          Math.max(1, scanPlan.animalSearchPath.length - 1) * 250 +
          950)
      : 0;
    const effectExtraMs =
      (hasBattle ? 2600 : hasTollEvent || hasCashLoss ? 2000 : 0) + starScanMs;

    let delayMs: number;
    if (isNewStep) {
      if (hasDiceAnim) {
        // 前端：0~1300ms骰子演出 -> 每360ms快步走1格 -> 750ms落脚停稳 -> 留出扣钱/战斗大特效观看时间
        delayMs = (stepCount > 0 ? 1340 + stepCount * 360 + 1350 : 2100) + effectExtraMs;
      } else if (stepCount > 0) {
        delayMs = 120 + stepCount * 340 + 1200 + effectExtraMs;
      } else {
        delayMs = 1500 + effectExtraMs;
      }
    } else {
      delayMs =
        (room.game.phase === 'CHANCE_DISPLAY'
          ? 1900
          : room.game.phase === 'CHANCE_DRAW'
            ? 950
            : 1400) +
        (hasBattle ? 2200 : hasCashLoss ? 1200 : 0);
    }
    const timer = setTimeout(() => {
      if (!room.game || room.game.phase === 'GAME_OVER') return;
      const action = this.aiController.decideAction(room.game);
      if (!action) return;
      const activePlayer = room.game.players[room.game.currentPlayerIndex];
      const updated = this.engine.applyAction(room.game, activePlayer.id, action);
      if (updated.phase === 'GAME_OVER') {
        this.finalizeGameIfNeeded(room);
      }
      this.onRoomUpdated(room);
      this.scheduleAIIfNeeded(room);
    }, delayMs);

    this.aiTimers.set(room.roomId, timer);
  }

  /** 结算终局并按名次写入历史积分榜（每局仅结算一次，防重入） */
  private finalizeGameIfNeeded(room: RoomState): void {
    if (!room.game || room.game.phase !== 'GAME_OVER') return;
    room.status = 'finished';
    if (this.recordedFinishedRooms.has(room.roomId)) return;
    this.recordedFinishedRooms.add(room.roomId);
    this.profileStore.recordGameResult(room.game);
  }

  private clearAITimer(roomId: string): void {
    const existing = this.aiTimers.get(roomId);
    if (existing) {
      clearTimeout(existing);
      this.aiTimers.delete(roomId);
    }
  }

  private requireSocketRoom(socketId: string): { room: RoomState; slotId: string } {
    const ref = this.socketToRoom.get(socketId);
    if (!ref) {
      throw new Error('你当前不在任何房间中');
    }
    const room = this.rooms.get(ref.roomId);
    if (!room) {
      throw new Error('房间已关闭');
    }
    return { room, slotId: ref.slotId };
  }

  private pickNextColor(room: RoomState, isAI: boolean): string {
    const palette = isAI ? AI_COLORS : HUMAN_COLORS;
    const used = new Set(room.slots.map((s) => s.color));
    const countSameRole = room.slots.filter((s) => s.isAI === isAI).length;
    return palette.find((c) => !used.has(c)) ?? palette[countSameRole % palette.length];
  }
}
