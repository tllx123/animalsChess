import {
  AI_COLORS,
  HUMAN_COLORS,
  PLAYER_AVATARS,
  getPendingActorId,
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
  private turnTimeoutTimers = new Map<string, NodeJS.Timeout>();
  private lastPlayedSeqByRoom = new Map<string, number>();
  private lastScheduledActorByRoom = new Map<string, string>();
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
    disconnectedNames: string[];
  }> {
    return Array.from(this.rooms.values()).map((r) => ({
      roomId: r.roomId,
      playerCount: r.slots.length,
      status: r.status,
      hostName: r.slots.find((s) => s.id === r.hostSlotId)?.name ?? '房主',
      disconnectedNames: r.slots
        .filter((s) => !s.isAI && !s.isLocalHuman && !s.connected)
        .map((s) => s.name),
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
      // 若房主重连恢复身份，同步刷新本地同屏玩家的归属 socketId
      if (disconnectedMatch.id === room.hostSlotId) {
        for (const s of room.slots) {
          if (s.isLocalHuman) s.socketId = socketId;
        }
        if (room.game) {
          for (const gp of room.game.players) {
            if (gp.isLocalHuman) gp.ownerSocketId = socketId;
          }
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
    const validModes = new Set(['classic', 'hardcore', 'chaos', 'welfare']);
    const validMultipliers = new Set([0.5, 1, 1.5, 2]);
    const validSpeeds = new Set([1, 1.5, 2, 3]);
    const validTimeouts = new Set([0, 30, 45, 60]);
    const nextTollMult = Number(patch.tollMultiplier ?? room.config.tollMultiplier ?? 1);
    const nextMode = patch.chanceCardMode ?? room.config.chanceCardMode ?? 'classic';
    const nextSpeed = Number(patch.aiSpeed ?? room.config.aiSpeed ?? 1);
    const nextTimeout = Number(patch.turnTimeoutSeconds ?? room.config.turnTimeoutSeconds ?? 0);

    room.config = {
      ...room.config,
      ...patch,
      startingCash: Math.max(1000, Math.min(15000, Number(patch.startingCash ?? room.config.startingCash))),
      winAnimalCount: Math.max(3, Math.min(25, Number(patch.winAnimalCount ?? room.config.winAnimalCount))),
      boardAnimalCount: Math.max(
        30,
        Math.min(90, Math.round(Number(patch.boardAnimalCount ?? room.config.boardAnimalCount ?? 90)))
      ),
      jailTurns: Math.max(1, Math.min(5, Math.round(Number(patch.jailTurns ?? room.config.jailTurns ?? 3)))),
      tollMultiplier: validMultipliers.has(nextTollMult) ? nextTollMult : 1,
      chanceCardMode: validModes.has(nextMode) ? nextMode : 'classic',
      homeTileBonus: Boolean(patch.homeTileBonus ?? room.config.homeTileBonus ?? false),
      ecosystemSynergy: Boolean(patch.ecosystemSynergy ?? room.config.ecosystemSynergy ?? false),
      redStarDuelDice: Boolean(patch.redStarDuelDice ?? room.config.redStarDuelDice ?? false),
      aiSpeed: (validSpeeds.has(nextSpeed) ? nextSpeed : 1) as 1 | 1.5 | 2 | 3,
      turnTimeoutSeconds: validTimeouts.has(nextTimeout) ? nextTimeout : 0,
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
    this.lastPlayedSeqByRoom.delete(room.roomId);
    this.lastScheduledActorByRoom.delete(room.roomId);
    this.recordedFinishedRooms.delete(room.roomId);
    this.scheduleAIIfNeeded(room);
    this.onRoomUpdated(room);
    return room;
  }

  public restartToLobby(socketId: string): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (room.hostSlotId !== slotId) {
      throw new Error('只有房主可以重置房间');
    }
    this.clearAITimer(room.roomId);
    this.clearTurnTimeoutTimer(room.roomId);
    this.lastPlayedSeqByRoom.delete(room.roomId);
    this.lastScheduledActorByRoom.delete(room.roomId);
    this.recordedFinishedRooms.delete(room.roomId);
    room.status = 'lobby';
    room.game = null;
    this.onRoomUpdated(room);
    return room;
  }

  /** 对局中房主实时切换 AI 倍速（1x / 1.5x / 2x / 3x） */
  public setAISpeed(socketId: string, aiSpeed: number): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (room.hostSlotId !== slotId) {
      throw new Error('只有房主可以调整 AI 倍速');
    }
    const valid =
      aiSpeed === 1 || aiSpeed === 1.5 || aiSpeed === 2 || aiSpeed === 3 ? aiSpeed : 1;
    room.config.aiSpeed = valid;
    if (room.game) {
      room.game.config.aiSpeed = valid;
    }
    if (room.game && room.game.phase !== 'GAME_OVER') {
      this.scheduleAIIfNeeded(room);
    }
    this.onRoomUpdated(room);
    return room;
  }

  /** 真人玩家开启/关闭个人 AI 托管（支持本地热座由房主代切） */
  public toggleAutoManaged(
    socketId: string,
    targetPlayerId?: string,
    enabled?: boolean
  ): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (!room.game) {
      throw new Error('对局尚未开始');
    }
    const resolvedId = targetPlayerId || slotId;
    const slot = room.slots.find((s) => s.id === resolvedId);
    const gp = room.game.players.find((p) => p.id === resolvedId);
    if (!slot || !gp || slot.isAI) {
      throw new Error('只能为真人玩家切换 AI 托管');
    }
    if (slot.isLocalHuman) {
      if (room.hostSlotId !== slotId) {
        throw new Error('只能由房主切换本地玩家托管状态');
      }
    } else if (slot.id !== slotId) {
      throw new Error('你只能切换自己的 AI 托管状态');
    }

    const nextAuto = enabled !== undefined ? Boolean(enabled) : !Boolean(gp.autoManaged);
    gp.autoManaged = nextAuto;
    room.game.logs.unshift({
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      round: room.game.round,
      type: 'system',
      message: nextAuto
        ? `🤖 ${gp.avatarEmoji} ${gp.name} 已开启 AI 托管代打`
        : `🎮 ${gp.avatarEmoji} ${gp.name} 已取消托管，恢复手动操作`,
      timestamp: Date.now(),
    });
    if (room.game.logs.length > 80) room.game.logs.length = 80;

    this.scheduleAIIfNeeded(room);
    this.onRoomUpdated(room);
    return room;
  }

  public handleGameAction(socketId: string, actorPlayerId: string, action: GameActionPayload): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (!room.game) {
      throw new Error('对局尚未开始');
    }

    const expectedActorId = getPendingActorId(room.game);
    const currentPlayer = room.game.players.find((p) => p.id === expectedActorId);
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

    // 人类玩家亲自点击操作时自动解除其超时托管状态并重置当前超时计时器
    currentPlayer.autoManaged = false;
    this.clearTurnTimeoutTimer(room.roomId);
    room.game.turnDeadlineAt = null;

    this.engine.applyAction(room.game, actorPlayerId, action);
    if (room.game.phase === 'GAME_OVER') {
      this.finalizeGameIfNeeded(room);
      this.clearAITimer(room.roomId);
      this.clearTurnTimeoutTimer(room.roomId);
      room.game.turnDeadlineAt = null;
    } else {
      this.scheduleAIIfNeeded(room);
    }

    this.onRoomUpdated(room);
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

    // 大厅阶段仅当无人在线且没有配置任何 AI/本地同伴时自动销毁空房；若已加 AI 或有人则保留以便断线/重连回到原房
    const hasOnlineHuman = room.slots.some((s) => !s.isAI && !s.isLocalHuman && s.connected);
    if (!hasOnlineHuman && room.status === 'lobby' && room.slots.length <= 1) {
      this.clearAITimer(room.roomId);
      this.clearTurnTimeoutTimer(room.roomId);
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
      const otherHumans = room.slots.filter(
        (s) => !s.isAI && !s.isLocalHuman && s.id !== ref.slotId
      );
      if (otherHumans.length > 0) {
        // 还有其他真人在线/在房：正常退位并顺延房主
        room.slots = room.slots.filter(
          (s) => s.id !== ref.slotId && !(s.isLocalHuman && s.socketId === socketId)
        );
        if (room.hostSlotId === ref.slotId) {
          const nextHost = otherHumans.find((h) => h.connected) ?? otherHumans[0];
          room.hostSlotId = nextHost.id;
        }
        this.onRoomUpdated(room);
      } else if (room.slots.length <= 1) {
        // 仅房主一人空房（无 AI 也无同屏玩家）退出时直接清理
        this.clearAITimer(room.roomId);
        this.clearTurnTimeoutTimer(room.roomId);
        this.rooms.delete(room.roomId);
      } else {
        // 仅剩最后一位房主但房间已配置了 AI 或本地同屏玩家：保留房主离线席位以便回到大厅后一键重返（彻底清理请使用「解散房间」）
        const slot = room.slots.find((s) => s.id === ref.slotId);
        if (slot) slot.connected = false;
        this.onRoomUpdated(room);
      }
    } else {
      const slot = room.slots.find((s) => s.id === ref.slotId);
      if (slot) slot.connected = false;
      if (room.game) {
        const gp = room.game.players.find((p) => p.id === ref.slotId);
        if (gp) gp.connected = false;
      }
      // 若对局已终局且所有在线真人都主动退出，清理已结束房间
      const hasOnlineHuman = room.slots.some((s) => !s.isAI && !s.isLocalHuman && s.connected);
      if (!hasOnlineHuman && room.status === 'finished') {
        this.clearAITimer(room.roomId);
        this.clearTurnTimeoutTimer(room.roomId);
        this.rooms.delete(room.roomId);
        return;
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
    this.clearTurnTimeoutTimer(room.roomId);
    this.lastPlayedSeqByRoom.delete(room.roomId);
    this.lastScheduledActorByRoom.delete(room.roomId);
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
    if (!room.game || room.game.phase === 'GAME_OVER') {
      this.clearTurnTimeoutTimer(room.roomId);
      if (room.game) room.game.turnDeadlineAt = null;
      return;
    }

    const pendingActorId = getPendingActorId(room.game);
    const current = room.game.players.find((p) => p.id === pendingActorId);
    if (!current || current.bankrupt) return;

    const turnOwnerId = room.game.players[room.game.currentPlayerIndex]?.id;
    const prevActorId = this.lastScheduledActorByRoom.get(room.roomId);
    const isInteractiveCrossActor =
      room.game.phase === 'JAIL_PASS_OFFER' || room.game.phase === 'STAR_RED_DUEL_ROLL';
    const isActorChanged =
      !isInteractiveCrossActor &&
      prevActorId !== undefined &&
      turnOwnerId !== undefined &&
      prevActorId !== turnOwnerId;
    if (turnOwnerId && !isInteractiveCrossActor) {
      this.lastScheduledActorByRoom.set(room.roomId, turnOwnerId);
    }

    if (!current.isAI && !current.autoManaged) {
      this.scheduleTurnTimeoutIfNeeded(room);
      return;
    }

    // AI / 托管回合不需要人类行动倒计时
    this.clearTurnTimeoutTimer(room.roomId);
    room.game.turnDeadlineAt = null;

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
    const hasDuelOutro = Boolean(room.game.lastStep?.battleSummary?.defenderDice !== undefined);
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
      (hasBattle ? (hasDuelOutro ? 3500 : 2600) : hasTollEvent || hasCashLoss ? 2000 : 0) + starScanMs;

    let delayMs: number;
    if (isNewStep) {
      const inChanceDraw = room.game.phase === 'CHANCE_DRAW';
      if (hasDiceAnim) {
        // 前端：0~1300ms骰子演出 -> 每360ms快步走1格 -> 落脚停稳；踩到抽奖格后紧凑衔接开抽，不干等
        const settlePad = inChanceDraw ? 760 : 1350;
        delayMs = (stepCount > 0 ? 1340 + stepCount * 360 + settlePad : 2100) + effectExtraMs;
      } else if (stepCount > 0) {
        delayMs = 120 + stepCount * 340 + (inChanceDraw ? 680 : 1200) + effectExtraMs;
      } else {
        delayMs = (inChanceDraw ? 850 : 1500) + effectExtraMs;
      }
    } else {
      delayMs =
        (room.game.phase === 'CHANCE_DISPLAY'
          ? 1250
          : room.game.phase === 'CHANCE_DRAW'
            ? 240
            : room.game.phase === 'JAIL_PASS_OFFER'
              ? 360
              : room.game.phase === 'STAR_RED_DUEL_ROLL'
                ? 1500
                : 1150) +
        (hasBattle ? (hasDuelOutro ? 3400 : 2200) : hasCashLoss ? 900 : 0);
    }

    // 换人切镜头时，留出 ~950ms 运镜过渡时间让镜头先缓慢滑向该 AI 所在格子后再出手
    const glideExtraMs = isActorChanged ? 950 : 0;
    const totalDelayMs = delayMs + glideExtraMs;

    // AI 倍速缩放（1x / 1.5x / 2x / 3x），使多 AI 局面节奏明快且保持前后端对齐
    const speed = room.game.config.aiSpeed ?? 1;
    const duelFloor = room.game.phase === 'STAR_RED_DUEL_ROLL' ? 950 : 0;
    const scaledDelayMs =
      speed === 3
        ? Math.max(duelFloor || 260, Math.round(totalDelayMs * 0.34))
        : speed === 2
          ? Math.max(duelFloor || 420, Math.round(totalDelayMs * 0.58))
          : speed === 1.5
            ? Math.max(duelFloor || 540, Math.round(totalDelayMs * 0.72))
            : totalDelayMs;

    const timer = setTimeout(() => {
      if (!room.game || room.game.phase === 'GAME_OVER') return;
      const action = this.aiController.decideAction(room.game);
      if (!action) return;
      const expectedId = getPendingActorId(room.game);
      const activePlayer = room.game.players.find((p) => p.id === expectedId);
      if (!activePlayer) return;
      const updated = this.engine.applyAction(room.game, activePlayer.id, action);
      if (updated.phase === 'GAME_OVER') {
        this.finalizeGameIfNeeded(room);
        this.clearTurnTimeoutTimer(room.roomId);
        updated.turnDeadlineAt = null;
      } else {
        this.scheduleAIIfNeeded(room);
      }
      this.onRoomUpdated(room);
    }, scaledDelayMs);

    this.aiTimers.set(room.roomId, timer);
  }

  /** 为正常人类行动回合配置操作超时定时器，超时后自动切入 AI 托管代打避免卡死全房 */
  private scheduleTurnTimeoutIfNeeded(room: RoomState): void {
    this.clearTurnTimeoutTimer(room.roomId);
    if (!room.game || room.game.phase === 'GAME_OVER') {
      if (room.game) room.game.turnDeadlineAt = null;
      return;
    }

    const pendingActorId = getPendingActorId(room.game);
    const current = room.game.players.find((p) => p.id === pendingActorId);
    const timeoutSec = room.game.config.turnTimeoutSeconds ?? 0;
    if (!current || current.isAI || current.autoManaged || current.bankrupt || timeoutSec <= 0) {
      room.game.turnDeadlineAt = null;
      return;
    }

    const timeoutMs = timeoutSec * 1000;
    room.game.turnDeadlineAt = Date.now() + timeoutMs;

    const timer = setTimeout(() => {
      const game = room.game;
      if (!game || game.phase === 'GAME_OVER') return;
      const actor = game.players.find((p) => p.id === getPendingActorId(game));
      if (!actor || actor.id !== current.id || actor.isAI || actor.bankrupt) return;

      actor.autoManaged = true;
      game.turnDeadlineAt = null;
      game.logs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        round: game.round,
        type: 'system',
        message: `⏰ ${actor.avatarEmoji} ${actor.name} 操作超时，已自动切换为 AI 托管代打！`,
        timestamp: Date.now(),
      });
      if (game.logs.length > 80) game.logs.length = 80;

      const action = this.aiController.decideAction(game);
      if (action) {
        const updated = this.engine.applyAction(game, actor.id, action);
        if (updated.phase === 'GAME_OVER') {
          this.finalizeGameIfNeeded(room);
          this.clearTurnTimeoutTimer(room.roomId);
          updated.turnDeadlineAt = null;
        } else {
          this.scheduleAIIfNeeded(room);
        }
      }
      this.onRoomUpdated(room);
    }, timeoutMs);

    this.turnTimeoutTimers.set(room.roomId, timer);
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

  private clearTurnTimeoutTimer(roomId: string): void {
    const existing = this.turnTimeoutTimers.get(roomId);
    if (existing) {
      clearTimeout(existing);
      this.turnTimeoutTimers.delete(roomId);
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
