import { randomUUID } from 'node:crypto';
import {
  BOSS_HUNT_VALID_MAX_ROUNDS,
  DEFAULT_GAME_CONFIG,
  PLAYER_AVATARS,
  PLAYER_COLORS,
  TEAM_IDS,
  getActiveTeamIds,
  getBossHuntScaleConfig,
  getPendingActorId,
  resolveAnimalAvatarByName,
  sanitizeGameConfig,
  sanitizeTeamColors,
  validateBossHuntRoster,
  validateFixed2v2Roster,
  type AIPersonality,
  type ColorSwapRequest,
  type GameActionPayload,
  type GameConfig,
  type LobbyPlayerSlot,
  type RoomEmoteEvent,
  type RoomState,
  type TeamId,
} from '@animal-monopoly/shared';
import { GameEngine } from '../engine/GameEngine.js';
import { AIController } from '../engine/AIController.js';
import {
  ACTIVE_ROOM_SCHEMA_VERSION,
  ProfileStore,
  sanitizeAvatarImage,
  type PersistedActiveRoomRecord,
} from '../storage/ProfileStore.js';

/**
 * 裁剪对局进行中不需要下发给客户端的沉重历史字段（ledgerByPlayer / timeline），
 * 持久化到 active_rooms 仍保留完整快照；仅在 GAME_OVER 终局态透传。
 */
export function sanitizeRoomForBroadcast(room: RoomState): RoomState {
  const game = room.game;
  if (!game || game.phase === 'GAME_OVER') return room;
  if (game.ledgerByPlayer === undefined && game.timeline === undefined) return room;
  const { ledgerByPlayer: _omitLedger, timeline: _omitTimeline, ...lightGame } = game;
  return {
    ...room,
    game: lightGame,
  };
}

const AI_PRESETS: Array<{ name: string; avatarEmoji: string }> = [
  { name: '机灵狐狸AI', avatarEmoji: '🦊' },
  { name: '森林熊猫AI', avatarEmoji: '🐼' },
  { name: '狂野雄狮AI', avatarEmoji: '🦁' },
  { name: '深海鲸灵AI', avatarEmoji: '🐳' },
  { name: '极地雪鸮AI', avatarEmoji: '🦉' },
  { name: '草原猎豹AI', avatarEmoji: '🐆' },
  { name: '闪电螳螂AI', avatarEmoji: '🦗' },
  { name: '啸林猛虎AI', avatarEmoji: '🐯' },
  { name: '碧池青蛙AI', avatarEmoji: '🐸' },
];

const AI_PERSONALITIES: AIPersonality[] = ['hunter', 'hoarder', 'steady'];

function getAIPersonalityLine(
  personality: AIPersonality | undefined,
  actionType: GameActionPayload['type']
): { emote: string; text: string } | null {
  if (personality === 'hunter') {
    if (
      actionType === 'STAR_RED_CHOOSE' ||
      actionType === 'STAR_RED_TEAM_PICK_ALLY' ||
      actionType === 'USE_STRATEGY_CARD'
    ) {
      return { emote: '⚔️', text: '别躲，来战一局！' };
    }
    if (actionType === 'BUY_DECISION') return { emote: '🔥', text: '猛兽归我了！' };
  } else if (personality === 'hoarder') {
    if (actionType === 'BUY_DECISION') return { emote: '🐾', text: '全收进我兽栏！' };
    if (actionType === 'CHANCE_DRAW') return { emote: '✨', text: '摸张卡补补货~' };
  } else if (personality === 'steady') {
    if (actionType === 'JAIL_PASS_RESPONSE' || actionType === 'WORD_COOP_RESPONSE') {
      return { emote: '💰', text: '稳赚不赔的合作！' };
    }
    if (actionType === 'COUNTER_RESPONSE') {
      return { emote: '🛡️', text: '无懈可击，稳住防线！' };
    }
    if (actionType === 'TOLL_DECISION') return { emote: '🛡️', text: '省钱才是硬道理' };
  }
  return null;
}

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
  private socketToRoom = new Map<
    string,
    { roomId: string; slotId: string | null; isSpectator?: boolean }
  >();
  private aiTimers = new Map<string, NodeJS.Timeout>();
  private turnTimeoutTimers = new Map<string, NodeJS.Timeout>();
  private lastPlayedSeqByRoom = new Map<string, number>();
  // 记录已为其预留演出时长的「加攻击力 3D 舞台」播报 seq，避免重复叠加等待
  private lastPowerUpSeqByRoom = new Map<string, number>();
  // 记录已为其预留演出时长的生态天气季度 cycleIndex 与暗夜/季风异变 seq，确保全季节进场动画播完前 AI 与倒计时不抢跑
  private lastWeatherCycleByRoom = new Map<string, number>();
  private lastWeatherMutationSeqByRoom = new Map<string, number>();
  private lastWeatherMonsoonSeqByRoom = new Map<string, number>();
  private weatherCinematicUntilByRoom = new Map<string, number>();
  private lastBountyIssuedSeqByRoom = new Map<string, number>();
  private lastScheduledActorByRoom = new Map<string, string>();
  private recordedFinishedRooms = new Set<string>();
  private archivedLogsByRoom = new Map<string, { seenIds: Set<string>; lines: string[] }>();
  private static readonly MAX_ARCHIVED_HIGHLIGHTS = 1000;
  private static readonly PLAYING_ROOM_TTL_MS = 24 * 60 * 60 * 1000;
  private static readonly LOBBY_ROOM_TTL_MS = 6 * 60 * 60 * 1000;
  private static readonly RESTORED_RESUME_DELAY_MS = 1200;
  private resumeTimers = new Map<string, NodeJS.Timeout>();
  private pausedRestoredRooms = new Set<string>();
  private shuttingDown = false;
  private engine = new GameEngine();
  private aiController = new AIController();
  private slotReconnectTokens = new Map<string, string>();
  private profileStore: ProfileStore;
  private onRoomUpdated: (room: RoomState) => void;
  private onRoomEmote?: (roomId: string, ev: RoomEmoteEvent) => void;
  private onSocketReplaced?: (oldSocketId: string, roomId: string) => void;

  constructor(
    onRoomUpdated: (room: RoomState) => void,
    profileStore?: ProfileStore,
    onRoomEmote?: (roomId: string, ev: RoomEmoteEvent) => void,
    onSocketReplaced?: (oldSocketId: string, roomId: string) => void
  ) {
    this.onRoomUpdated = onRoomUpdated;
    this.profileStore = profileStore ?? new ProfileStore();
    this.onRoomEmote = onRoomEmote;
    this.onSocketReplaced = onSocketReplaced;
  }

  private tokenKey(roomId: string, slotId: string): string {
    return `${roomId}:${slotId}`;
  }

  private issueReconnectToken(roomId: string, slotId: string): string {
    const key = this.tokenKey(roomId, slotId);
    const existing = this.slotReconnectTokens.get(key);
    if (existing) return existing;
    const token = randomUUID();
    this.slotReconnectTokens.set(key, token);
    return token;
  }

  private deleteRoomTokens(roomId: string): void {
    const prefix = `${roomId}:`;
    for (const key of this.slotReconnectTokens.keys()) {
      if (key.startsWith(prefix)) {
        this.slotReconnectTokens.delete(key);
      }
    }
  }

  /** 按会话令牌（支持未断开的僵尸连接无缝接管）或离线同名槽位查找可重连席位 */
  private findReconnectSlot(
    room: RoomState,
    cleanName: string,
    reconnectToken?: string
  ): LobbyPlayerSlot | undefined {
    const token = typeof reconnectToken === 'string' ? reconnectToken.trim() : '';
    if (token) {
      const tokenMatch = room.slots.find(
        (s) =>
          !s.isAI &&
          !s.isLocalHuman &&
          this.slotReconnectTokens.get(this.tokenKey(room.roomId, s.id)) === token
      );
      if (tokenMatch) return tokenMatch;
    }
    return room.slots.find(
      (s) => !s.isAI && !s.isLocalHuman && !s.connected && s.name === cleanName
    );
  }

  /** 将玩家槽位绑定到新连接，如原旧连接尚未超时断开则安全解除其绑定防止误判离线 */
  private reattachPlayerSlot(
    room: RoomState,
    targetSlot: LobbyPlayerSlot,
    socketId: string,
    avatarImage?: string | null
  ): { room: RoomState; mySlotId: string; reconnectToken: string } {
    const currentRef = this.socketToRoom.get(socketId);
    if (currentRef && (currentRef.roomId !== room.roomId || currentRef.slotId !== targetSlot.id || currentRef.isSpectator)) {
      this.leaveCurrentRoom(socketId);
    }

    if (targetSlot.socketId && targetSlot.socketId !== socketId) {
      const oldSocketId = targetSlot.socketId;
      const oldRef = this.socketToRoom.get(oldSocketId);
      if (oldRef && oldRef.roomId === room.roomId && oldRef.slotId === targetSlot.id) {
        this.socketToRoom.delete(oldSocketId);
      }
      this.onSocketReplaced?.(oldSocketId, room.roomId);
    }

    const safeAvatarImage = sanitizeAvatarImage(avatarImage);
    targetSlot.socketId = socketId;
    targetSlot.connected = true;
    if (avatarImage === null || avatarImage === '') {
      delete targetSlot.avatarImage;
    } else if (safeAvatarImage) {
      targetSlot.avatarImage = safeAvatarImage;
    }
    if (room.game) {
      const gp = room.game.players.find((p) => p.id === targetSlot.id);
      if (gp) {
        gp.ownerSocketId = socketId;
        gp.connected = true;
        if (avatarImage === null || avatarImage === '') {
          delete gp.avatarImage;
        } else if (safeAvatarImage) {
          gp.avatarImage = safeAvatarImage;
        }
      }
    }
    // 若房主重连恢复身份，同步刷新本地同屏玩家的归属 socketId
    if (targetSlot.id === room.hostSlotId) {
      for (const s of room.slots) {
        if (s.isLocalHuman) s.socketId = socketId;
      }
      if (room.game) {
        for (const gp of room.game.players) {
          if (gp.isLocalHuman) gp.ownerSocketId = socketId;
        }
      }
    }
    this.socketToRoom.set(socketId, { roomId: room.roomId, slotId: targetSlot.id });
    const reconnectToken = this.issueReconnectToken(room.roomId, targetSlot.id);
    if (this.pausedRestoredRooms.has(room.roomId)) {
      this.pausedRestoredRooms.delete(room.roomId);
      if (room.status === 'playing' && room.game && room.game.phase !== 'GAME_OVER') {
        this.scheduleRestoredResume(room);
      }
    }
    this.onRoomUpdated(room);
    return { room, mySlotId: targetSlot.id, reconnectToken };
  }

  public getRoom(roomId: string): RoomState | undefined {
    return this.rooms.get(roomId.toUpperCase());
  }

  /** 根据连接 socketId 获取所属房间成员（玩家或观战席）已绑定的自定义头像 */
  public getMemberAvatarImage(socketId: string, targetMemberId?: string): string | undefined {
    const mapping = this.socketToRoom.get(socketId);
    if (!mapping) return undefined;
    const room = this.rooms.get(mapping.roomId);
    if (!room) return undefined;
    const lookupId = targetMemberId || mapping.slotId;
    const slot = room.slots.find((s) => s.id === lookupId);
    if (slot?.avatarImage) return slot.avatarImage;
    const spec = (room.spectators ?? []).find((s) => s.id === lookupId);
    if (spec?.avatarImage) return spec.avatarImage;
    return undefined;
  }

  public listPublicRooms(): Array<{
    roomId: string;
    playerCount: number;
    spectatorCount: number;
    status: RoomState['status'];
    hostName: string;
    disconnectedNames: string[];
    humanSlotIds: string[];
  }> {
    return Array.from(this.rooms.values()).map((r) => ({
      roomId: r.roomId,
      playerCount: r.slots.length,
      spectatorCount: r.spectators?.length ?? 0,
      status: r.status,
      hostName: r.slots.find((s) => s.id === r.hostSlotId)?.name ?? '房主',
      disconnectedNames: r.slots
        .filter((s) => !s.isAI && !s.isLocalHuman && !s.connected)
        .map((s) => s.name),
      humanSlotIds: r.slots
        .filter((s) => !s.isAI && !s.isLocalHuman)
        .map((s) => s.id),
    }));
  }

  public createRoom(
    socketId: string,
    playerName: string,
    avatarEmoji?: string,
    avatarImage?: string | null
  ): { room: RoomState; mySlotId: string; reconnectToken: string } {
    this.leaveCurrentRoom(socketId);

    let roomId = generateRoomCode();
    while (this.rooms.has(roomId)) {
      roomId = generateRoomCode();
    }

    const hostName = playerName.trim() || '玩家1';
    const savedConfig = this.profileStore.getPreferredConfigByName(hostName);
    const initialConfig = savedConfig
      ? sanitizeGameConfig(savedConfig, DEFAULT_GAME_CONFIG)
      : { ...DEFAULT_GAME_CONFIG };
    const safeAvatarImage = sanitizeAvatarImage(avatarImage);
    const hostSlot: LobbyPlayerSlot = {
      id: `p_${Math.random().toString(36).slice(2, 9)}`,
      name: hostName,
      avatarEmoji: avatarEmoji || PLAYER_AVATARS[0],
      ...(safeAvatarImage ? { avatarImage: safeAvatarImage } : {}),
      color: PLAYER_COLORS[0],
      teamId:
        initialConfig.teamMode === 'fixed_2v2'
          ? getActiveTeamIds(4, initialConfig.teamColors)[0]
          : undefined,
      isBoss: initialConfig.teamMode === 'boss_hunt' ? true : undefined,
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
      config: initialConfig,
      slots: [hostSlot],
      spectators: [],
      game: null,
    };

    this.rooms.set(roomId, room);
    this.socketToRoom.set(socketId, { roomId, slotId: hostSlot.id });
    const reconnectToken = this.issueReconnectToken(roomId, hostSlot.id);
    return { room, mySlotId: hostSlot.id, reconnectToken };
  }

  public joinRoom(
    socketId: string,
    roomIdRaw: string,
    playerName: string,
    avatarEmoji?: string,
    avatarImage?: string | null,
    reconnectToken?: string
  ): { room: RoomState; mySlotId: string; reconnectToken: string } {
    const roomId = roomIdRaw.trim().toUpperCase();
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new Error(`房间 ${roomId} 不存在`);
    }

    const safeAvatarImage = sanitizeAvatarImage(avatarImage);
    // 支持断线重连及同浏览器会话令牌接管恢复原槽位
    const cleanName = playerName.trim() || `玩家${room.slots.length + 1}`;
    const matchedSlot = this.findReconnectSlot(room, cleanName, reconnectToken);
    if (matchedSlot) {
      return this.reattachPlayerSlot(room, matchedSlot, socketId, avatarImage);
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
      ...(safeAvatarImage ? { avatarImage: safeAvatarImage } : {}),
      color: this.pickNextColor(room),
      isAI: false,
      isLocalHuman: false,
      socketId,
      ready: true,
      connected: true,
    };

    const prevCount = room.slots.length;
    room.slots.push(slot);
    this.rebalanceTeamsIfNeeded(room);
    this.rebalanceBossSlotIfNeeded(room);
    this.syncBossRecommendedRounds(room, prevCount);
    this.socketToRoom.set(socketId, { roomId, slotId: slot.id });
    const issuedToken = this.issueReconnectToken(roomId, slot.id);
    this.onRoomUpdated(room);
    return { room, mySlotId: slot.id, reconnectToken: issuedToken };
  }

  /** 允许好友凭房间号以观战席身份进入已开局（或等待中）的房间旁观并发送互动弹幕 */
  public spectateRoom(
    socketId: string,
    roomIdRaw: string,
    playerName: string,
    avatarEmoji?: string,
    avatarImage?: string | null,
    reconnectToken?: string
  ): {
    room: RoomState;
    mySlotId: string | null;
    isSpectator: boolean;
    spectatorId: string;
    reconnectToken?: string;
  } {
    const roomId = roomIdRaw.trim().toUpperCase();
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new Error(`房间 ${roomId} 不存在`);
    }

    const safeAvatarImage = sanitizeAvatarImage(avatarImage);
    // 若是原玩家断线重连或持有同会话令牌，优先恢复其原本的参战身份，避免误进观战席
    const cleanName = playerName.trim() || '观战好友';
    const matchedSlot = this.findReconnectSlot(room, cleanName, reconnectToken);
    if (matchedSlot) {
      const rejoined = this.reattachPlayerSlot(room, matchedSlot, socketId, avatarImage);
      return {
        room: rejoined.room,
        mySlotId: rejoined.mySlotId,
        isSpectator: false,
        spectatorId: rejoined.mySlotId,
        reconnectToken: rejoined.reconnectToken,
      };
    }

    this.leaveCurrentRoom(socketId);

    const list = room.spectators ?? [];
    if (list.length >= 20) {
      throw new Error('该房间观战席已满（最多 20 人）');
    }
    const spectatorId = `spec_${Math.random().toString(36).slice(2, 9)}`;
    const nextList = [
      ...list.filter((s) => s.id !== socketId),
      {
        id: spectatorId,
        name: cleanName.slice(0, 14),
        avatarEmoji: avatarEmoji || '👁️',
        ...(safeAvatarImage ? { avatarImage: safeAvatarImage } : {}),
      },
    ];
    room.spectators = nextList;
    this.socketToRoom.set(socketId, { roomId, slotId: spectatorId, isSpectator: true });
    this.onRoomUpdated(room);
    return { room, mySlotId: null, isSpectator: true, spectatorId };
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
    const aiCount = room.slots.filter((s) => s.isAI).length;
    const usedNames = new Set(room.slots.map((s) => s.name));
    const availablePreset =
      AI_PRESETS.find((preset) => !usedNames.has(preset.name)) ??
      AI_PRESETS[aiCount % AI_PRESETS.length];

    const finalName =
      customName?.trim() ||
      (kind === 'ai'
        ? availablePreset.name
        : `本地玩家${room.slots.filter((s) => s.isLocalHuman).length + 1}`);

    const usedAvatars = new Set(room.slots.map((s) => s.avatarEmoji));
    const localDefaultAvatar =
      PLAYER_AVATARS.find((em) => !usedAvatars.has(em)) ??
      PLAYER_AVATARS[idx % PLAYER_AVATARS.length];
    const finalAvatar =
      kind === 'ai'
        ? resolveAnimalAvatarByName(finalName, availablePreset.avatarEmoji)
        : localDefaultAvatar;

    const slot: LobbyPlayerSlot = {
      id: `p_${Math.random().toString(36).slice(2, 9)}`,
      name: finalName,
      avatarEmoji: finalAvatar,
      color: this.pickNextColor(room),
      isAI: kind === 'ai',
      isLocalHuman: kind === 'local',
      aiPersonality: kind === 'ai' ? AI_PERSONALITIES[aiCount % AI_PERSONALITIES.length] : undefined,
      socketId: kind === 'local' ? socketId : null,
      ready: true,
      connected: true,
    };

    const prevCount = room.slots.length;
    room.slots.push(slot);
    this.rebalanceTeamsIfNeeded(room);
    this.rebalanceBossSlotIfNeeded(room);
    this.syncBossRecommendedRounds(room, prevCount);
    this.onRoomUpdated(room);
    return room;
  }

  /** 在魔王围猎模式下按人数自动对齐推荐限时轮数（切入模式时对齐，增减玩家时仅在未手动改动推荐值时跟随调整） */
  private syncBossRecommendedRounds(room: RoomState, prevSlotCount: number, force = false): void {
    if (room.config.teamMode !== 'boss_hunt') return;
    const prevRec = getBossHuntScaleConfig(
      Math.max(2, Math.min(5, prevSlotCount - 1))
    ).recommendedMaxRounds;
    const nextRec = getBossHuntScaleConfig(
      Math.max(2, Math.min(5, room.slots.length - 1))
    ).recommendedMaxRounds;
    const curRounds = room.config.maxRounds ?? 0;
    const validSet = new Set<number>(BOSS_HUNT_VALID_MAX_ROUNDS);
    if (force || !validSet.has(curRounds) || curRounds === prevRec) {
      room.config = sanitizeGameConfig({ maxRounds: nextRec }, room.config);
    }
  }

  /** 在魔王围猎模式下确保恰好有 1 名玩家或 AI 担任大魔王（未指定时默认房主/首槽为魔王） */
  private rebalanceBossSlotIfNeeded(room: RoomState): void {
    if (room.config.teamMode !== 'boss_hunt') return;
    if (room.slots.length === 0) return;
    const bossSlots = room.slots.filter((s) => Boolean(s.isBoss));
    if (bossSlots.length === 1) return;
    const pickedId =
      bossSlots[0]?.id ??
      room.slots.find((s) => s.id === room.hostSlotId)?.id ??
      room.slots[0].id;
    for (const s of room.slots) {
      s.isBoss = s.id === pickedId;
    }
  }

  /** 房主指定魔王围猎赛制下的唯一大魔王槽位（支持玩家或 AI 槽） */
  public setBossSlot(socketId: string, targetSlotId: string): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (room.hostSlotId !== slotId) {
      throw new Error('只有房主可以指定大魔王');
    }
    if (room.status !== 'lobby') {
      throw new Error('对局已开始，不可更换大魔王');
    }
    if (room.config.teamMode !== 'boss_hunt') {
      throw new Error('请先切换为「魔王围猎」模式');
    }
    const target = room.slots.find((s) => s.id === targetSlotId);
    if (!target) {
      throw new Error('目标玩家不存在');
    }
    for (const s of room.slots) {
      s.isBoss = s.id === target.id;
    }
    this.onRoomUpdated(room);
    return room;
  }

  /** 在固定组队 2v2 模式下，为未分队或所在队号越界的玩家均匀补分队伍（forceReassign 时全员洗牌重分） */
  private rebalanceTeamsIfNeeded(room: RoomState, forceReassign = false): void {
    if (room.config.teamMode !== 'fixed_2v2') return;
    const allowedTeams = getActiveTeamIds(Math.max(4, room.slots.length), room.config.teamColors);
    const allowedSet = new Set<TeamId>(allowedTeams);

    if (forceReassign) {
      const indices = room.slots.map((_, i) => i);
      for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
      }
      indices.forEach((slotIdx, orderIdx) => {
        room.slots[slotIdx].teamId = allowedTeams[orderIdx % allowedTeams.length];
      });
      return;
    }

    const counts = new Map<TeamId, number>();
    for (const tid of allowedTeams) counts.set(tid, 0);

    const pending: LobbyPlayerSlot[] = [];
    for (const s of room.slots) {
      if (s.teamId && allowedSet.has(s.teamId)) {
        counts.set(s.teamId, (counts.get(s.teamId) ?? 0) + 1);
      } else {
        pending.push(s);
      }
    }

    for (const s of pending) {
      const targetTeam = [...allowedTeams].sort(
        (a, b) => (counts.get(a) ?? 0) - (counts.get(b) ?? 0)
      )[0];
      s.teamId = targetTeam;
      counts.set(targetTeam, (counts.get(targetTeam) ?? 0) + 1);
    }
  }

  /** 房主手动调整某位玩家的所属队伍 */
  public assignSlotTeam(socketId: string, targetSlotId: string, teamId: TeamId): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (room.hostSlotId !== slotId) {
      throw new Error('只有房主可以调整队伍分配');
    }
    if (room.status !== 'lobby') {
      throw new Error('对局已开始，不可更换队伍');
    }
    if (room.config.teamMode !== 'fixed_2v2') {
      throw new Error('请先切换为「固定组队 2v2」模式');
    }
    if (!TEAM_IDS.includes(teamId)) {
      throw new Error('非法的队伍颜色');
    }
    const allowedTeams = getActiveTeamIds(Math.max(4, room.slots.length), room.config.teamColors);
    if (!allowedTeams.includes(teamId)) {
      throw new Error(`当前人数仅开放 ${allowedTeams.length} 支队伍，请先在上方队伍栏更换阵营颜色`);
    }
    const target = room.slots.find((s) => s.id === targetSlotId);
    if (!target) {
      throw new Error('目标玩家不存在');
    }
    target.teamId = teamId;
    this.onRoomUpdated(room);
    return room;
  }

  /** 房主修改固定组队 2v2 中某支出战队伍的颜色（若新颜色已被另一出战队伍占用，则两队自动互换颜色） */
  public changeTeamColor(socketId: string, oldTeamId: TeamId, newTeamId: TeamId): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (room.hostSlotId !== slotId) {
      throw new Error('只有房主可以更换队伍颜色');
    }
    if (room.status !== 'lobby') {
      throw new Error('对局已开始，不可更换队伍颜色');
    }
    if (room.config.teamMode !== 'fixed_2v2') {
      throw new Error('请先切换为「固定组队 2v2」模式');
    }
    if (!TEAM_IDS.includes(oldTeamId) || !TEAM_IDS.includes(newTeamId)) {
      throw new Error('非法的队伍颜色');
    }
    const palette = sanitizeTeamColors(room.config.teamColors);
    const activeTeams = getActiveTeamIds(Math.max(4, room.slots.length), palette);
    const oldIdx = activeTeams.indexOf(oldTeamId);
    if (oldIdx === -1) {
      throw new Error('所选队伍不在当前出战名单中');
    }
    if (oldTeamId === newTeamId) {
      return room;
    }

    const nextPalette = [...palette];
    const existingIdx = nextPalette.indexOf(newTeamId);
    const swappedActiveTeam = existingIdx !== -1 && existingIdx < activeTeams.length;
    if (existingIdx !== -1) {
      [nextPalette[oldIdx], nextPalette[existingIdx]] = [
        nextPalette[existingIdx],
        nextPalette[oldIdx],
      ];
    } else {
      nextPalette[oldIdx] = newTeamId;
    }

    room.config = sanitizeGameConfig({ teamColors: nextPalette }, room.config);
    for (const s of room.slots) {
      if (s.teamId === oldTeamId) {
        s.teamId = newTeamId;
      } else if (swappedActiveTeam && s.teamId === newTeamId) {
        s.teamId = oldTeamId;
      }
    }
    this.rebalanceTeamsIfNeeded(room);
    const hostName = room.slots.find((s) => s.id === room.hostSlotId)?.name;
    if (hostName) {
      this.profileStore.savePreferredConfigByName(hostName, room.config);
    }
    this.onRoomUpdated(room);
    return room;
  }

  /** 房主一键随机洗牌分配队伍 */
  public randomizeTeams(socketId: string): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (room.hostSlotId !== slotId) {
      throw new Error('只有房主可以随机分队');
    }
    if (room.status !== 'lobby') {
      throw new Error('对局已开始，不可随机分队');
    }
    if (room.config.teamMode !== 'fixed_2v2') {
      throw new Error('请先切换为「固定组队 2v2」模式');
    }
    this.rebalanceTeamsIfNeeded(room, true);
    this.onRoomUpdated(room);
    return room;
  }

  /** 清理房间中与指定槽位集合相关的待确认颜色互换请求 */
  private pruneColorSwapsForSlots(room: RoomState, slotIds: string[]): void {
    if (!room.pendingColorSwaps || room.pendingColorSwaps.length === 0) return;
    const idSet = new Set(slotIds);
    const next = room.pendingColorSwaps.filter(
      (req) =>
        !idSet.has(req.sourceSlotId) &&
        !idSet.has(req.targetSlotId) &&
        !idSet.has(req.requesterSlotId)
    );
    room.pendingColorSwaps = next.length > 0 ? next : undefined;
  }

  /**
   * 个人混战模式下真人玩家自行更换代表色，或房主代 AI/本地同屏玩家改色：
   * - 目标颜色空闲：直接切换生效
   * - 目标颜色被 AI/本地同屏占用：直接互换生效
   * - 目标颜色被另一位独立在线真人占用：生成待确认互换请求，需对方同意后才生效
   */
  public assignSlotColor(socketId: string, targetSlotId: string, color: string): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (room.status !== 'lobby') {
      throw new Error('对局已开始，不可更换颜色');
    }
    if (room.config.teamMode !== 'ffa') {
      throw new Error('仅个人混战模式支持更换个人代表色');
    }
    const target = room.slots.find((s) => s.id === targetSlotId);
    if (!target) {
      throw new Error('目标玩家不存在');
    }
    if (target.id !== slotId) {
      if (!target.isAI && !target.isLocalHuman) {
        throw new Error('其他在线真人玩家的代表色需由本人自行更换');
      }
      if (room.hostSlotId !== slotId) {
        throw new Error('只有房主可以调整 AI 或本地玩家的代表色');
      }
    }
    const normalized = typeof color === 'string' ? color.trim().toUpperCase() : '';
    const matchedColor = PLAYER_COLORS.find((c) => c.toUpperCase() === normalized);
    if (!matchedColor) {
      throw new Error('非法的玩家颜色');
    }
    if (target.color.toUpperCase() === matchedColor.toUpperCase()) {
      return room;
    }

    const occupiedSlot = room.slots.find(
      (s) => s.id !== target.id && s.color.toUpperCase() === matchedColor.toUpperCase()
    );
    if (!occupiedSlot) {
      target.color = matchedColor;
      this.pruneColorSwapsForSlots(room, [target.id]);
      this.onRoomUpdated(room);
      return room;
    }

    // AI 或本地同屏槽位无需确认，直接互换防撞色
    if (occupiedSlot.isAI || occupiedSlot.isLocalHuman) {
      occupiedSlot.color = target.color;
      target.color = matchedColor;
      this.pruneColorSwapsForSlots(room, [target.id, occupiedSlot.id]);
      this.onRoomUpdated(room);
      return room;
    }

    // 占用方是另一位独立在线真人：发起确认请求，等待对方同意
    const requester = room.slots.find((s) => s.id === slotId) ?? target;
    const existingList = (room.pendingColorSwaps ?? []).filter(
      (req) => req.sourceSlotId !== target.id
    );
    const swapReq: ColorSwapRequest = {
      id: `cswap_${randomUUID().slice(0, 8)}`,
      requesterSlotId: requester.id,
      requesterName: requester.name,
      requesterEmoji: requester.avatarEmoji,
      ...(requester.avatarImage ? { requesterAvatarImage: requester.avatarImage } : {}),
      sourceSlotId: target.id,
      sourceSlotName: target.name,
      sourceColor: target.color,
      targetSlotId: occupiedSlot.id,
      targetSlotName: occupiedSlot.name,
      targetColor: occupiedSlot.color,
      createdAt: Date.now(),
    };
    room.pendingColorSwaps = [...existingList, swapReq];
    this.onRoomUpdated(room);
    return room;
  }

  /** 目标在线真人玩家同意或拒绝他人发来的代表色互换请求 */
  public respondColorSwap(socketId: string, requestId: string, accept: boolean): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (room.status !== 'lobby' || room.config.teamMode !== 'ffa') {
      throw new Error('当前状态无法处理颜色互换请求');
    }
    const list = room.pendingColorSwaps ?? [];
    const req = list.find((r) => r.id === requestId);
    if (!req) {
      throw new Error('该颜色互换请求已失效或已被处理');
    }
    if (req.targetSlotId !== slotId) {
      throw new Error('只有被请求的玩家本人可以确认该互换请求');
    }
    const remaining = list.filter((r) => r.id !== requestId);
    room.pendingColorSwaps = remaining.length > 0 ? remaining : undefined;

    if (!accept) {
      this.onRoomUpdated(room);
      return room;
    }

    const source = room.slots.find((s) => s.id === req.sourceSlotId);
    const target = room.slots.find((s) => s.id === req.targetSlotId);
    if (
      !source ||
      !target ||
      source.color.toUpperCase() !== req.sourceColor.toUpperCase() ||
      target.color.toUpperCase() !== req.targetColor.toUpperCase()
    ) {
      this.onRoomUpdated(room);
      throw new Error('双方代表色已发生变化，请重新发起互换请求');
    }

    source.color = req.targetColor;
    target.color = req.sourceColor;
    this.pruneColorSwapsForSlots(room, [source.id, target.id]);
    this.onRoomUpdated(room);
    return room;
  }

  /** 发起人主动撤回尚未处理的颜色互换请求 */
  public cancelColorSwap(socketId: string, requestId: string): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (room.status !== 'lobby') {
      throw new Error('当前状态不可撤回换色请求');
    }
    const list = room.pendingColorSwaps ?? [];
    const req = list.find((r) => r.id === requestId);
    if (!req) {
      return room;
    }
    if (req.requesterSlotId !== slotId) {
      throw new Error('只有发起人可以撤回该换色请求');
    }
    const remaining = list.filter((r) => r.id !== requestId);
    room.pendingColorSwaps = remaining.length > 0 ? remaining : undefined;
    this.onRoomUpdated(room);
    return room;
  }

  /** 房主在大厅等待区切换某个 AI 的人格类型（猎杀/囤地/稳健） */
  public cycleAIPersonality(socketId: string, targetSlotId: string): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (room.hostSlotId !== slotId) {
      throw new Error('只有房主可以调整 AI 人格');
    }
    if (room.status !== 'lobby') {
      throw new Error('对局已开始，不可修改 AI 人格');
    }
    const target = room.slots.find((s) => s.id === targetSlotId);
    if (!target || !target.isAI) {
      throw new Error('只能为 AI 选手设置人格性格');
    }
    const curIdx = target.aiPersonality ? AI_PERSONALITIES.indexOf(target.aiPersonality) : -1;
    target.aiPersonality = AI_PERSONALITIES[(curIdx + 1) % AI_PERSONALITIES.length];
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
    this.slotReconnectTokens.delete(this.tokenKey(room.roomId, targetSlotId));
    const prevCount = room.slots.length;
    room.slots = room.slots.filter((s) => s.id !== targetSlotId);
    this.pruneColorSwapsForSlots(room, [targetSlotId]);
    if (room.slots.length <= 4 && room.config.redStarTeamDuel) {
      room.config = sanitizeGameConfig({ redStarTeamDuel: false }, room.config);
    }
    this.rebalanceTeamsIfNeeded(room);
    this.rebalanceBossSlotIfNeeded(room);
    this.syncBossRecommendedRounds(room, prevCount);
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
    const prevMode = room.config.teamMode;
    const prevPalette = sanitizeTeamColors(room.config.teamColors);
    const nextConfig = sanitizeGameConfig(patch, room.config);
    if (
      (room.slots.length <= 4 || nextConfig.teamMode === 'fixed_2v2' || nextConfig.teamMode === 'boss_hunt') &&
      nextConfig.redStarTeamDuel
    ) {
      nextConfig.redStarTeamDuel = false;
    }
    room.config = nextConfig;
    if (room.config.teamMode !== 'ffa') {
      room.pendingColorSwaps = undefined;
    }
    if (room.config.teamMode === 'fixed_2v2') {
      // 若通过 updateConfig 直接更新了 teamColors，按同下标槽位将已有成员平滑映射到新颜色
      if (patch.teamColors !== undefined) {
        const nextPalette = sanitizeTeamColors(room.config.teamColors);
        const remap = new Map<TeamId, TeamId>();
        for (let i = 0; i < prevPalette.length; i++) {
          if (prevPalette[i] && nextPalette[i] && prevPalette[i] !== nextPalette[i]) {
            remap.set(prevPalette[i], nextPalette[i]);
          }
        }
        if (remap.size > 0) {
          for (const s of room.slots) {
            if (s.teamId && remap.has(s.teamId)) {
              s.teamId = remap.get(s.teamId);
            }
          }
        }
      }
      this.rebalanceTeamsIfNeeded(room);
    } else if (room.config.teamMode === 'boss_hunt') {
      this.rebalanceBossSlotIfNeeded(room);
      const validSet = new Set<number>(BOSS_HUNT_VALID_MAX_ROUNDS);
      const invalidPatchMaxRounds =
        patch.maxRounds !== undefined && !validSet.has(Number(patch.maxRounds));
      this.syncBossRecommendedRounds(
        room,
        room.slots.length,
        invalidPatchMaxRounds || (prevMode !== 'boss_hunt' && patch.maxRounds === undefined)
      );
    }
    const hostName = room.slots.find((s) => s.id === room.hostSlotId)?.name;
    if (hostName) {
      this.profileStore.savePreferredConfigByName(hostName, room.config);
    }
    this.onRoomUpdated(room);
    return room;
  }

  public startGame(socketId: string): RoomState {
    const { room, slotId } = this.requireSocketRoom(socketId);
    if (room.hostSlotId !== slotId) {
      throw new Error('只有房主可以开始游戏');
    }
    if (room.config.teamMode === 'fixed_2v2') {
      const check = validateFixed2v2Roster(room.slots);
      if (!check.ok) {
        throw new Error(check.reason);
      }
      room.config = sanitizeGameConfig({ redStarTeamDuel: false }, room.config);
    } else if (room.config.teamMode === 'boss_hunt') {
      this.rebalanceBossSlotIfNeeded(room);
      const check = validateBossHuntRoster(room.slots);
      if (!check.ok) {
        throw new Error(check.reason);
      }
      room.config = sanitizeGameConfig({}, room.config);
    } else if (room.slots.length < 2 || room.slots.length > 8) {
      throw new Error('至少需要 2 名玩家（可添加 AI 对手）才能开始游戏');
    }

    if (room.slots.length <= 4 && room.config.redStarTeamDuel) {
      room.config = sanitizeGameConfig({ redStarTeamDuel: false }, room.config);
    }
    const hostName = room.slots.find((s) => s.id === room.hostSlotId)?.name;
    if (hostName) {
      this.profileStore.savePreferredConfigByName(hostName, room.config);
    }
    room.game = this.engine.createInitialGameState(room.roomId, room.slots, room.config);
    room.status = 'playing';
    room.pendingColorSwaps = undefined;
    this.lastPlayedSeqByRoom.delete(room.roomId);
    this.lastPowerUpSeqByRoom.delete(room.roomId);
    this.lastWeatherCycleByRoom.delete(room.roomId);
    this.lastWeatherMutationSeqByRoom.delete(room.roomId);
    this.lastWeatherMonsoonSeqByRoom.delete(room.roomId);
    this.weatherCinematicUntilByRoom.delete(room.roomId);
    this.lastBountyIssuedSeqByRoom.delete(room.roomId);
    this.lastScheduledActorByRoom.delete(room.roomId);
    this.recordedFinishedRooms.delete(room.roomId);
    this.archivedLogsByRoom.delete(room.roomId);
    this.pausedRestoredRooms.delete(room.roomId);
    this.clearResumeTimer(room.roomId);
    this.syncArchivedLogs(room);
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
    this.clearResumeTimer(room.roomId);
    this.pausedRestoredRooms.delete(room.roomId);
    this.lastPlayedSeqByRoom.delete(room.roomId);
    this.lastPowerUpSeqByRoom.delete(room.roomId);
    this.lastWeatherCycleByRoom.delete(room.roomId);
    this.lastWeatherMutationSeqByRoom.delete(room.roomId);
    this.lastWeatherMonsoonSeqByRoom.delete(room.roomId);
    this.weatherCinematicUntilByRoom.delete(room.roomId);
    this.lastBountyIssuedSeqByRoom.delete(room.roomId);
    this.lastScheduledActorByRoom.delete(room.roomId);
    this.recordedFinishedRooms.delete(room.roomId);
    this.archivedLogsByRoom.delete(room.roomId);
    room.status = 'lobby';
    room.game = null;
    room.pendingColorSwaps = undefined;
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
    this.pausedRestoredRooms.delete(room.roomId);
    this.clearResumeTimer(room.roomId);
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
    if (room.game.logs.length > 120) room.game.logs.length = 120;
    this.syncArchivedLogs(room);
    this.pausedRestoredRooms.delete(room.roomId);
    this.clearResumeTimer(room.roomId);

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

    this.pausedRestoredRooms.delete(room.roomId);
    this.clearResumeTimer(room.roomId);

    // 人类玩家亲自点击操作时自动解除其超时托管状态并重置当前超时计时器
    currentPlayer.autoManaged = false;
    this.clearTurnTimeoutTimer(room.roomId);
    room.game.turnDeadlineAt = null;

    this.engine.applyAction(room.game, actorPlayerId, action);
    this.syncArchivedLogs(room);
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
    if (this.shuttingDown) return;
    const ref = this.socketToRoom.get(socketId);
    if (!ref) return;
    this.socketToRoom.delete(socketId);

    const room = this.rooms.get(ref.roomId);
    if (!room) return;

    if (ref.isSpectator) {
      if (room.spectators) {
        room.spectators = room.spectators.filter((s) => s.id !== ref.slotId);
      }
      this.onRoomUpdated(room);
      return;
    }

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
      this.clearResumeTimer(room.roomId);
      this.pausedRestoredRooms.delete(room.roomId);
      this.deleteRoomTokens(room.roomId);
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

    if (ref.isSpectator) {
      if (room.spectators) {
        room.spectators = room.spectators.filter((s) => s.id !== ref.slotId);
      }
      this.onRoomUpdated(room);
      return;
    }

    if (room.status === 'lobby') {
      const otherHumans = room.slots.filter(
        (s) => !s.isAI && !s.isLocalHuman && s.id !== ref.slotId
      );
      if (otherHumans.length > 0) {
        // 还有其他真人在线/在房：正常退位并顺延房主
        if (ref.slotId) {
          this.slotReconnectTokens.delete(this.tokenKey(room.roomId, ref.slotId));
        }
        const removedSlotIds = room.slots
          .filter((s) => s.id === ref.slotId || (s.isLocalHuman && s.socketId === socketId))
          .map((s) => s.id);
        room.slots = room.slots.filter(
          (s) => s.id !== ref.slotId && !(s.isLocalHuman && s.socketId === socketId)
        );
        if (removedSlotIds.length > 0) {
          this.pruneColorSwapsForSlots(room, removedSlotIds);
        }
        if (room.hostSlotId === ref.slotId) {
          const nextHost = otherHumans.find((h) => h.connected) ?? otherHumans[0];
          room.hostSlotId = nextHost.id;
        }
        this.onRoomUpdated(room);
      } else if (room.slots.length <= 1) {
        // 仅房主一人空房（无 AI 也无同屏玩家）退出时直接清理
        this.clearAITimer(room.roomId);
        this.clearTurnTimeoutTimer(room.roomId);
        this.clearResumeTimer(room.roomId);
        this.pausedRestoredRooms.delete(room.roomId);
        this.deleteRoomTokens(room.roomId);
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
        this.clearResumeTimer(room.roomId);
        this.pausedRestoredRooms.delete(room.roomId);
        this.deleteRoomTokens(room.roomId);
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
    this.clearResumeTimer(room.roomId);
    this.pausedRestoredRooms.delete(room.roomId);
    this.lastPlayedSeqByRoom.delete(room.roomId);
    this.lastPowerUpSeqByRoom.delete(room.roomId);
    this.lastWeatherCycleByRoom.delete(room.roomId);
    this.lastWeatherMutationSeqByRoom.delete(room.roomId);
    this.lastWeatherMonsoonSeqByRoom.delete(room.roomId);
    this.weatherCinematicUntilByRoom.delete(room.roomId);
    this.lastBountyIssuedSeqByRoom.delete(room.roomId);
    this.lastScheduledActorByRoom.delete(room.roomId);
    this.recordedFinishedRooms.delete(room.roomId);
    this.archivedLogsByRoom.delete(room.roomId);
    this.deleteRoomTokens(room.roomId);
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
    const allowBankruptGhost = room.game.phase === 'TEAM_GHOST_SUPPORT';
    if (!current || (current.bankrupt && !allowBankruptGhost)) return;

    const turnOwnerId = room.game.players[room.game.currentPlayerIndex]?.id;
    const prevActorId = this.lastScheduledActorByRoom.get(room.roomId);
    const isInteractiveCrossActor =
      room.game.phase === 'TEAM_ROLE_PICK' ||
      room.game.phase === 'LORD_TALENT_PICK' ||
      room.game.phase === 'ANIMAL_AUCTION' ||
      room.game.phase === 'JAIL_PASS_OFFER' ||
      room.game.phase === 'WORD_COOP_OFFER' ||
      room.game.phase === 'COUNTER_OFFER' ||
      room.game.phase === 'TEAM_EMERGENCY_AID' ||
      room.game.phase === 'STAR_RED_DUEL_ROLL' ||
      room.game.phase === 'STAR_RED_TEAM_PICK' ||
      room.game.phase === 'STAR_RED_TEAM_DUEL_ROLL' ||
      (room.game.phase === 'DEBT_SETTLE' && pendingActorId !== turnOwnerId);
    const isActorChanged =
      !isInteractiveCrossActor &&
      prevActorId !== undefined &&
      turnOwnerId !== undefined &&
      prevActorId !== turnOwnerId;
    if (turnOwnerId && !isInteractiveCrossActor) {
      this.lastScheduledActorByRoom.set(room.roomId, turnOwnerId);
    }

    // 若本帧开启或切换生态季节（含暴雪/烈日/丰收进场秀与暗夜狩猎季/狂风季风季异变/还原），预留完整前端演出时长（与 AI 倍速无关）
    const weatherCycle = room.game.config.ecoWeather ? (room.game.ecoWeather?.cycleIndex ?? 0) : 0;
    const lastWeatherCycle = this.lastWeatherCycleByRoom.get(room.roomId) ?? 0;
    const weatherMutSeq = room.game.config.ecoWeather ? (room.game.ecoWeather?.mutationSeq ?? 0) : 0;
    const lastWeatherMutSeq = this.lastWeatherMutationSeqByRoom.get(room.roomId) ?? 0;
    const weatherMonsoonSeq = room.game.config.ecoWeather
      ? (room.game.ecoWeather?.monsoonMutationSeq ?? 0)
      : 0;
    const lastWeatherMonsoonSeq = this.lastWeatherMonsoonSeqByRoom.get(room.roomId) ?? 0;
    const hasNewCycle = weatherCycle > lastWeatherCycle;
    const hasNewMut = weatherMutSeq > lastWeatherMutSeq;
    const hasNewMonsoonMut = weatherMonsoonSeq > lastWeatherMonsoonSeq;
    let huntCinematicMs = 0;

    if (hasNewCycle) {
      this.lastWeatherCycleByRoom.set(room.roomId, weatherCycle);
    }
    if (hasNewMut) {
      this.lastWeatherMutationSeqByRoom.set(room.roomId, weatherMutSeq);
    }
    if (hasNewMonsoonMut) {
      this.lastWeatherMonsoonSeqByRoom.set(room.roomId, weatherMonsoonSeq);
    }

    if (hasNewCycle || hasNewMut || hasNewMonsoonMut) {
      if (
        hasNewMut &&
        room.game.ecoWeather?.currentId === 'night_hunt' &&
        room.game.ecoWeather.huntingMutations?.length
      ) {
        // 暗夜狩猎季：紫月开场 + 逐格异变（每格 1s，含开场 1.28s + 收尾 1.67s + 650ms 缓冲；若刚退出季风则叠加 1.2s 还原）
        const mutCount = room.game.ecoWeather.huntingMutations.length;
        const exitMonsoonMs = room.game.ecoWeather.lastExitedMonsoonMutations?.length ? 1200 : 0;
        huntCinematicMs = exitMonsoonMs + 1280 + Math.max(0, mutCount - 1) * 1000 + 2320;
      } else if (
        hasNewMonsoonMut &&
        room.game.ecoWeather?.currentId === 'monsoon' &&
        room.game.ecoWeather.monsoonMutations?.length
      ) {
        // 狂风季风季：开场 + 5 格顺风奇遇逐格点亮（每格 740ms，含开场 1.22s + 收尾 1.52s + 650ms 缓冲；若刚退出狩猎则叠加 1.25s 还原）
        const mutCount = room.game.ecoWeather.monsoonMutations.length;
        const exitHuntMs = room.game.ecoWeather.lastExitedMutations?.length ? 1250 : 0;
        huntCinematicMs = exitHuntMs + 1220 + Math.max(0, mutCount - 1) * 740 + 2170;
      } else if (
        (hasNewMut && room.game.ecoWeather?.lastExitedMutations?.length) ||
        (hasNewMonsoonMut && room.game.ecoWeather?.lastExitedMonsoonMutations?.length)
      ) {
        // 离开暗夜狩猎季或狂风季风季进入常规季节：1.45s 统一还原 + 2.15s 新季节进场秀 ≈ 3.7s
        huntCinematicMs = 3700;
      } else if (hasNewCycle) {
        // 其余常规季节（暴雪 / 烈日 / 丰收）专属进场秀 ≈ 2.6s
        huntCinematicMs = 2750;
      }
    }

    // 所有 3D 播报大舞台（战斗决斗/加攻觉醒/坐骑掉包/断魂阵亡/无懈盾反/金库掠夺/控场封印/黑星换骑）均需预留足够展示时长
    const pb = room.game.publicBroadcast;
    const broadcastSeq = pb?.seq ?? 0;
    const lastStageSeq = this.lastPowerUpSeqByRoom.get(room.roomId) ?? 0;
    const inChanceStage = room.game.phase === 'CHANCE_DISPLAY' || room.game.phase === 'CHANCE_DRAW';
    const hasNonBattle3DStage = Boolean(
      pb &&
        (pb.powerUpSummary ||
          pb.stealAnimalSummary ||
          pb.killMountSummary ||
          pb.nullifySummary ||
          pb.cashRaidSummary ||
          pb.controlEffectSummary ||
          pb.mountSwitchSummary ||
          pb.teamBondUltimateSummary)
    );
    const hasBattleBroadcast = Boolean(pb?.battleSummary);
    const isFreshStageSeq = broadcastSeq > lastStageSeq && !inChanceStage;
    const hasFreshNonBattle3D = hasNonBattle3DStage && isFreshStageSeq;
    const hasFreshBattle3D = hasBattleBroadcast && isFreshStageSeq;
    // 联合突袭在无拼点直结时，会先播放全屏合体技演出再串联 3D 决斗结果舞台
    const hasChainedUltimateBattle = Boolean(
      pb?.teamBondUltimateSummary && pb?.battleSummary && isFreshStageSeq
    );
    const hasFreshPlainBroadcast = Boolean(
      pb && !hasNonBattle3DStage && !hasBattleBroadcast && isFreshStageSeq
    );
    if ((hasFreshNonBattle3D || hasFreshBattle3D || hasFreshPlainBroadcast) && broadcastSeq > 0) {
      this.lastPowerUpSeqByRoom.set(room.roomId, broadcastSeq);
    }

    const stepBattle = room.game.lastStep?.battleSummary;
    const effectiveBattle = stepBattle ?? (hasFreshBattle3D ? pb?.battleSummary : undefined);
    const hasBattle = Boolean(effectiveBattle);
    const hasDuelOutro = Boolean(effectiveBattle?.defenderDice !== undefined);
    const chainedUltExtraMs = hasChainedUltimateBattle ? 3200 : 0;
    const stageTimeoutPadMs =
      (hasDuelOutro
        ? 5100
        : hasFreshNonBattle3D || hasFreshBattle3D
          ? 3800
          : hasFreshPlainBroadcast
            ? 2400
            : 0) + chainedUltExtraMs;

    if (huntCinematicMs > 0) {
      const currentStepSeq = room.game.lastStep?.actionSeq ?? 0;
      const lastPlayedSeq = this.lastPlayedSeqByRoom.get(room.roomId) ?? 0;
      const hasFreshStepForWeather = currentStepSeq > lastPlayedSeq;
      const rawStepsForWeather = room.game.lastStep?.pathTaken
        ? Math.max(0, room.game.lastStep.pathTaken.length - 1)
        : 0;
      const specialCountForWeather = room.game.lastStep?.specialMoves?.length ?? 0;
      const walkStepsForWeather = Math.max(
        0,
        rawStepsForWeather - Math.min(rawStepsForWeather, specialCountForWeather)
      );
      const hasDiceForWeather = Boolean(
        room.game.lastStep?.diceValue ||
          room.game.lastStep?.forkDiceValue ||
          room.game.lastStep?.startCornerDiceValue
      );
      const stepActorForWeather = room.game.lastStep?.dicePlayerId
        ? room.game.players.find((p) => p.id === room.game!.lastStep!.dicePlayerId)
        : null;
      const isHumanStepForWeather = Boolean(
        stepActorForWeather && !stepActorForWeather.isAI && !stepActorForWeather.autoManaged
      );
      const preWalkMs =
        hasFreshStepForWeather && walkStepsForWeather > 0
          ? isHumanStepForWeather
            ? (hasDiceForWeather ? 1280 : 140) + walkStepsForWeather * 460 + 680
            : (hasDiceForWeather ? 460 : 80) + walkStepsForWeather * 240 + 480
          : 0;
      const preSpecialMs = hasFreshStepForWeather
        ? (room.game.lastStep?.specialMoves ?? []).reduce(
            (sum, m) => sum + (m.kind === 'swap' ? 3300 : 3100),
            0
          )
        : 0;
      const preDuelOutroMs = hasDuelOutro ? 5280 : 0;
      const preWeatherWaitMs = Math.max(preWalkMs + preSpecialMs, preDuelOutroMs);
      const nextUntil = Date.now() + preWeatherWaitMs + huntCinematicMs;
      const prevUntil = this.weatherCinematicUntilByRoom.get(room.roomId) ?? 0;
      this.weatherCinematicUntilByRoom.set(room.roomId, Math.max(prevUntil, nextUntil));
    }

    // 悬赏通缉令首次挂出时，前端需播放全图 3D 通缉令登场动画（3.3s），需为人类倒计时与 AI 下一步预留时长
    const bountySeq =
      room.game.config.bountyHunt && room.game.bounty && room.game.bounty.reward > 0
        ? (room.game.bounty.issuedSeq ?? 0)
        : 0;
    const lastBountySeq = this.lastBountyIssuedSeqByRoom.get(room.roomId) ?? 0;
    let bountyCinematicMs = 0;
    if (bountySeq > lastBountySeq && !inChanceStage) {
      this.lastBountyIssuedSeqByRoom.set(room.roomId, bountySeq);
      bountyCinematicMs = 3400;
    }

    if (!current.isAI && !current.autoManaged) {
      this.scheduleTurnTimeoutIfNeeded(room, huntCinematicMs + stageTimeoutPadMs + bountyCinematicMs);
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

    const specialMoves = room.game.lastStep?.specialMoves ?? [];
    const rawStepCount = room.game.lastStep?.pathTaken
      ? Math.max(0, room.game.lastStep.pathTaken.length - 1)
      : 0;
    // 从常规走步数中扣除已转为抛物线飞行/换位展示的段落，防止重复叠加耗时
    const stepCount = Math.max(0, rawStepCount - Math.min(rawStepCount, specialMoves.length));
    const hasDiceAnim = Boolean(
      room.game.lastStep?.diceValue ||
        room.game.lastStep?.forkDiceValue ||
        room.game.lastStep?.startCornerDiceValue
    );

    const hasTollEvent = Boolean(room.game.lastStep?.tollEvent);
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
    // 飞行 / 位置互换 / 送进魔鬼转盘 / 押送入狱动画预留时长（含镜头先给起点、>=2s飞行、落地稳停）
    const specialMoveMs = specialMoves.reduce(
      (sum, m) => sum + (m.kind === 'swap' ? 3950 : 3750),
      0
    );
    const specialMoveFloorMs = isNewStep
      ? specialMoves.reduce((sum, m) => sum + (m.kind === 'swap' ? 3300 : 3100), 0)
      : 0;
    const powerUpExtraMs =
      (hasFreshNonBattle3D ? 3600 : hasFreshPlainBroadcast ? 1450 : 0) + chainedUltExtraMs;
    const bountyFloorMs = bountyCinematicMs > 0 ? 2600 : 0;
    const stageFloorMs =
      (hasDuelOutro
        ? 5280
        : hasFreshNonBattle3D || hasBattle
          ? 2900
          : hasFreshPlainBroadcast
            ? 1100
            : 0) +
      chainedUltExtraMs +
      bountyFloorMs;
    const effectExtraMs =
      (hasBattle ? (hasDuelOutro ? 5000 : 3600) : hasTollEvent || hasCashLoss ? 2000 : 0) +
      starScanMs +
      specialMoveMs +
      powerUpExtraMs +
      huntCinematicMs +
      bountyCinematicMs;

    let delayMs: number;
    if (isNewStep) {
      const inChanceDraw = room.game.phase === 'CHANCE_DRAW';
      if (hasDiceAnim) {
        // 前端：0~1300ms骰子演出 -> 每460ms从容滑步走1格 -> 落脚停稳；踩到抽奖格后紧凑衔接开抽，不干等
        const settlePad = inChanceDraw ? 760 : 1350;
        delayMs = (stepCount > 0 ? 1340 + stepCount * 460 + settlePad : 2100) + effectExtraMs;
      } else if (stepCount > 0) {
        delayMs = 140 + stepCount * 440 + (inChanceDraw ? 680 : 1200) + effectExtraMs;
      } else {
        delayMs = (inChanceDraw ? 850 : 1500) + effectExtraMs;
      }
    } else {
      delayMs =
        (room.game.phase === 'CHANCE_DISPLAY'
          ? 2850
          : room.game.phase === 'CHANCE_DRAW'
            ? 450
            : room.game.phase === 'JAIL_PASS_OFFER' ||
              room.game.phase === 'WORD_COOP_OFFER' ||
              room.game.phase === 'COUNTER_OFFER'
              ? 380
              : room.game.phase === 'STAR_RED_DUEL_ROLL' ||
                  room.game.phase === 'STAR_RED_TEAM_DUEL_ROLL'
                ? 1500
                : 1150) +
        (hasBattle ? (hasDuelOutro ? 4800 : 3400) : hasCashLoss ? 900 : 0) +
        powerUpExtraMs +
        huntCinematicMs +
        bountyCinematicMs;
    }

    // 换人切镜头时，留出 ~950ms 运镜过渡时间让镜头先缓慢滑向该 AI 所在格子后再出手
    const glideExtraMs = isActorChanged ? 950 : 0;
    const totalDelayMs = delayMs + glideExtraMs;

    // AI 倍速缩放（1x / 1.5x / 2x / 3x），使多 AI 局面节奏明快且保持前后端对齐
    const speed = room.game.config.aiSpeed ?? 1;
    const lastStepActor = room.game.lastStep?.dicePlayerId
      ? room.game.players.find((p) => p.id === room.game!.lastStep!.dicePlayerId)
      : null;
    const lastStepWasHuman = Boolean(
      lastStepActor && !lastStepActor.isAI && !lastStepActor.autoManaged
    );
    const stepWalkFloorMs =
      isNewStep && stepCount > 0
        ? lastStepWasHuman
          ? (hasDiceAnim ? 1280 : 140) + stepCount * 460 + 680 + starScanMs + stageFloorMs
          : (hasDiceAnim ? 460 : 80) + stepCount * 240 + 480 + starScanMs + stageFloorMs
        : 0;
    const stageSeqFloorMs = specialMoveFloorMs + stageFloorMs;
    // 拼点阶段、AI 抽奖转盘/卡面展示、步进动画、飞行交换+落地3D大舞台、暗夜全景变身必须保证完整播完
    const duelFloor =
      Math.max(
        room.game.phase === 'STAR_RED_DUEL_ROLL' || room.game.phase === 'STAR_RED_TEAM_DUEL_ROLL'
          ? 1180
          : 0,
        room.game.phase === 'CHANCE_DISPLAY' ? 2250 : 0,
        room.game.phase === 'CHANCE_DRAW' ? 260 : 0,
        stageSeqFloorMs,
        stepWalkFloorMs
      ) + huntCinematicMs;
    const weatherUntil = this.weatherCinematicUntilByRoom.get(room.roomId) ?? 0;
    const remainingWeatherMs = Math.max(0, weatherUntil - Date.now());
    if (weatherUntil > 0 && remainingWeatherMs === 0) {
      this.weatherCinematicUntilByRoom.delete(room.roomId);
    }
    const baseScaledDelayMs =
      speed === 3
        ? Math.max(duelFloor || 260, Math.round(totalDelayMs * 0.34))
        : speed === 2
          ? Math.max(duelFloor || 420, Math.round(totalDelayMs * 0.58))
          : speed === 1.5
            ? Math.max(duelFloor || 540, Math.round(totalDelayMs * 0.72))
            : totalDelayMs;
    const scaledDelayMs = Math.max(baseScaledDelayMs, remainingWeatherMs);

    const timer = setTimeout(() => {
      if (!room.game || room.game.phase === 'GAME_OVER') return;
      const action = this.aiController.decideAction(room.game);
      if (!action) return;
      const expectedId = getPendingActorId(room.game);
      const activePlayer = room.game.players.find((p) => p.id === expectedId);
      if (!activePlayer) return;
      const updated = this.engine.applyAction(room.game, activePlayer.id, action);
      this.syncArchivedLogs(room);
      if (activePlayer.isAI && this.onRoomEmote) {
        const line = getAIPersonalityLine(activePlayer.aiPersonality, action.type);
        if (line && Math.random() < 0.55) {
          this.onRoomEmote(room.roomId, {
            id: `ai_em_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            playerId: activePlayer.id,
            playerName: activePlayer.name,
            emote: line.emote,
            label: line.text,
            text: line.text,
            timestamp: Date.now(),
          });
        }
      }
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
  private scheduleTurnTimeoutIfNeeded(room: RoomState, extraAnimMs = 0): void {
    this.clearTurnTimeoutTimer(room.roomId);
    if (!room.game || room.game.phase === 'GAME_OVER') {
      if (room.game) room.game.turnDeadlineAt = null;
      return;
    }

    const pendingActorId = getPendingActorId(room.game);
    const current = room.game.players.find((p) => p.id === pendingActorId);
    const timeoutSec = room.game.config.turnTimeoutSeconds ?? 0;
    const allowBankruptGhost = room.game.phase === 'TEAM_GHOST_SUPPORT';
    if (
      !current ||
      current.isAI ||
      current.autoManaged ||
      (current.bankrupt && !allowBankruptGhost) ||
      timeoutSec <= 0
    ) {
      room.game.turnDeadlineAt = null;
      return;
    }

    const timeoutMs = timeoutSec * 1000 + extraAnimMs;
    room.game.turnDeadlineAt = Date.now() + timeoutMs;

    const timer = setTimeout(() => {
      const game = room.game;
      if (!game || game.phase === 'GAME_OVER') return;
      const actor = game.players.find((p) => p.id === getPendingActorId(game));
      const allowGhostTimeout = game.phase === 'TEAM_GHOST_SUPPORT';
      if (!actor || actor.id !== current.id || actor.isAI || (actor.bankrupt && !allowGhostTimeout)) return;

      actor.autoManaged = true;
      game.turnDeadlineAt = null;
      game.logs.unshift({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        round: game.round,
        type: 'system',
        message: `⏰ ${actor.avatarEmoji} ${actor.name} 操作超时，已自动切换为 AI 托管代打！`,
        timestamp: Date.now(),
      });
      if (game.logs.length > 120) game.logs.length = 120;
      this.syncArchivedLogs(room);

      const action = this.aiController.decideAction(game);
      if (action) {
        const updated = this.engine.applyAction(game, actor.id, action);
        this.syncArchivedLogs(room);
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

  /** 增量归档房间全量战报文本（最新在前），避免 GameState.logs 超过 120 条被截断后丢失历史战报 */
  private syncArchivedLogs(room: RoomState): void {
    if (!room.game || !room.game.logs?.length) return;
    let bucket = this.archivedLogsByRoom.get(room.roomId);
    if (!bucket) {
      bucket = { seenIds: new Set<string>(), lines: [] };
      this.archivedLogsByRoom.set(room.roomId, bucket);
    }

    const newLines: string[] = [];
    for (const entry of room.game.logs) {
      if (bucket.seenIds.has(entry.id)) continue;
      bucket.seenIds.add(entry.id);
      newLines.push(`[第${entry.round}轮] ${entry.message}`);
    }
    if (newLines.length === 0) return;

    bucket.lines.unshift(...newLines);
    if (bucket.lines.length > RoomManager.MAX_ARCHIVED_HIGHLIGHTS) {
      bucket.lines.length = RoomManager.MAX_ARCHIVED_HIGHLIGHTS;
    }
  }

  /** 结算终局并按名次写入历史积分榜（每局仅结算一次，防重入） */
  private finalizeGameIfNeeded(room: RoomState): void {
    if (!room.game || room.game.phase !== 'GAME_OVER') return;
    room.status = 'finished';
    this.clearResumeTimer(room.roomId);
    this.pausedRestoredRooms.delete(room.roomId);
    if (this.recordedFinishedRooms.has(room.roomId)) return;
    this.recordedFinishedRooms.add(room.roomId);
    this.syncArchivedLogs(room);
    const archivedLines = this.archivedLogsByRoom.get(room.roomId)?.lines;
    const matchId = this.profileStore.recordGameResult(room.game, archivedLines);
    if (matchId !== null) {
      room.game.matchId = matchId;
    }
  }

  private collectRoomTokens(roomId: string): Record<string, string> {
    const tokens: Record<string, string> = {};
    const prefix = `${roomId}:`;
    for (const [key, token] of this.slotReconnectTokens.entries()) {
      if (key.startsWith(prefix)) {
        tokens[key.slice(prefix.length)] = token;
      }
    }
    return tokens;
  }

  private computeRoomMaxSeq(room: RoomState): number {
    let maxSeq = this.engine.getSeqCounter();
    const g = room.game;
    if (!g) return maxSeq;
    const candidates = [
      g.lastStep?.actionSeq,
      g.publicBroadcast?.seq,
      g.bounty?.issuedSeq,
      g.recentCashChanges?.seq,
      g.recentPassiveTriggers?.seq,
    ];
    for (const val of candidates) {
      if (typeof val === 'number' && Number.isFinite(val) && val > maxSeq) {
        maxSeq = val;
      }
    }
    return maxSeq;
  }

  private buildPersistedRecord(room: RoomState): PersistedActiveRoomRecord {
    const status: 'lobby' | 'playing' = room.status === 'playing' ? 'playing' : 'lobby';
    const bucket = this.archivedLogsByRoom.get(room.roomId);
    const archivedLogsPayload = bucket
      ? { seenIds: Array.from(bucket.seenIds), lines: bucket.lines }
      : { seenIds: [], lines: [] };
    return {
      roomId: room.roomId,
      status,
      schemaVersion: ACTIVE_ROOM_SCHEMA_VERSION,
      roomStateJson: JSON.stringify(room),
      reconnectTokensJson: JSON.stringify(this.collectRoomTokens(room.roomId)),
      archivedLogsJson: JSON.stringify(archivedLogsPayload),
      seqCursor: this.computeRoomMaxSeq(room),
      updatedAt: Date.now(),
    };
  }

  private scheduleRestoredResume(room: RoomState): void {
    this.clearResumeTimer(room.roomId);
    const timer = setTimeout(() => {
      this.resumeTimers.delete(room.roomId);
      if (
        this.shuttingDown ||
        room.status !== 'playing' ||
        !room.game ||
        room.game.phase === 'GAME_OVER'
      ) {
        return;
      }
      this.scheduleAIIfNeeded(room);
      this.onRoomUpdated(room);
    }, RoomManager.RESTORED_RESUME_DELAY_MS);
    timer.unref?.();
    this.resumeTimers.set(room.roomId, timer);
  }

  private clearResumeTimer(roomId: string): void {
    const existing = this.resumeTimers.get(roomId);
    if (existing) {
      clearTimeout(existing);
      this.resumeTimers.delete(roomId);
    }
  }

  /** 服务启动时从 SQLite 恢复未结束对局（playing）及等待中大厅房间（lobby） */
  public restoreActiveRooms(options?: {
    playingMaxAgeMs?: number;
    lobbyMaxAgeMs?: number;
  }): {
    restoredPlaying: number;
    restoredLobby: number;
    pruned: number;
    droppedInvalid: number;
  } {
    const playingMaxAgeMs = options?.playingMaxAgeMs ?? RoomManager.PLAYING_ROOM_TTL_MS;
    const lobbyMaxAgeMs = options?.lobbyMaxAgeMs ?? RoomManager.LOBBY_ROOM_TTL_MS;
    const pruned = this.profileStore.pruneStaleActiveRooms(playingMaxAgeMs, lobbyMaxAgeMs);
    const rows = this.profileStore.loadActiveRooms();

    let restoredPlaying = 0;
    let restoredLobby = 0;
    let droppedInvalid = 0;
    let maxSeqFloor = 0;

    for (const row of rows) {
      if (row.schemaVersion !== ACTIVE_ROOM_SCHEMA_VERSION) {
        this.profileStore.deleteActiveRoom(row.roomId);
        droppedInvalid += 1;
        continue;
      }

      let parsedRoom: RoomState;
      try {
        parsedRoom = JSON.parse(row.roomStateJson) as RoomState;
      } catch {
        this.profileStore.deleteActiveRoom(row.roomId);
        droppedInvalid += 1;
        continue;
      }

      if (
        !parsedRoom ||
        typeof parsedRoom.roomId !== 'string' ||
        !parsedRoom.roomId ||
        !Array.isArray(parsedRoom.slots) ||
        parsedRoom.slots.length === 0 ||
        !parsedRoom.slots.some((s) => s.id === parsedRoom.hostSlotId)
      ) {
        this.profileStore.deleteActiveRoom(row.roomId);
        droppedInvalid += 1;
        continue;
      }

      if (parsedRoom.status === 'playing') {
        if (
          !parsedRoom.game ||
          !Array.isArray(parsedRoom.game.players) ||
          parsedRoom.game.phase === 'GAME_OVER'
        ) {
          this.profileStore.deleteActiveRoom(row.roomId);
          droppedInvalid += 1;
          continue;
        }
      } else if (parsedRoom.status === 'lobby') {
        parsedRoom.game = null;
      } else {
        this.profileStore.deleteActiveRoom(row.roomId);
        droppedInvalid += 1;
        continue;
      }

      if (this.rooms.has(parsedRoom.roomId)) continue;

      parsedRoom.config = sanitizeGameConfig(parsedRoom.config, DEFAULT_GAME_CONFIG);
      if (parsedRoom.game) {
        parsedRoom.game.config = sanitizeGameConfig(parsedRoom.game.config, DEFAULT_GAME_CONFIG);
        parsedRoom.game.turnDeadlineAt = null;
      }
      parsedRoom.spectators = [];

      // 重置所有过期的 Socket 连接状态
      for (const slot of parsedRoom.slots) {
        if (slot.isAI) {
          slot.socketId = null;
        } else if (slot.isLocalHuman) {
          slot.socketId = null;
        } else {
          slot.socketId = null;
          slot.connected = false;
        }
      }
      if (parsedRoom.game) {
        for (const gp of parsedRoom.game.players) {
          if (gp.isAI) {
            gp.ownerSocketId = null;
          } else if (gp.isLocalHuman) {
            gp.ownerSocketId = null;
          } else {
            gp.ownerSocketId = null;
            gp.connected = false;
          }
        }
      }

      this.rooms.set(parsedRoom.roomId, parsedRoom);

      // 恢复重连会话令牌（仅保留仍存在的联网真人槽位）
      const validHumanSlotIds = new Set(
        parsedRoom.slots.filter((s) => !s.isAI && !s.isLocalHuman).map((s) => s.id)
      );
      try {
        const parsedTokens = JSON.parse(row.reconnectTokensJson) as Record<string, unknown>;
        if (parsedTokens && typeof parsedTokens === 'object') {
          for (const [sid, tok] of Object.entries(parsedTokens)) {
            if (validHumanSlotIds.has(sid) && typeof tok === 'string' && tok.trim()) {
              this.slotReconnectTokens.set(this.tokenKey(parsedRoom.roomId, sid), tok);
            }
          }
        }
      } catch {
        // 令牌损坏时降级为靠离线同名槽位重连
      }

      // 恢复全量战报归档
      try {
        const parsedArchive = JSON.parse(row.archivedLogsJson) as {
          seenIds?: unknown;
          lines?: unknown;
        };
        const seenIds = new Set<string>(
          Array.isArray(parsedArchive?.seenIds)
            ? parsedArchive.seenIds.filter((id): id is string => typeof id === 'string')
            : []
        );
        if (parsedRoom.game?.logs) {
          for (const entry of parsedRoom.game.logs) {
            if (entry?.id) seenIds.add(entry.id);
          }
        }
        const lines = Array.isArray(parsedArchive?.lines)
          ? parsedArchive.lines.filter((line): line is string => typeof line === 'string')
          : [];
        if (seenIds.size > 0 || lines.length > 0) {
          this.archivedLogsByRoom.set(parsedRoom.roomId, { seenIds, lines });
        }
      } catch {
        // 忽略损坏的归档日志
      }

      maxSeqFloor = Math.max(maxSeqFloor, row.seqCursor || 0, this.computeRoomMaxSeq(parsedRoom));

      if (parsedRoom.status === 'playing' && parsedRoom.game) {
        const g = parsedRoom.game;
        if (g.lastStep?.actionSeq) {
          this.lastPlayedSeqByRoom.set(parsedRoom.roomId, g.lastStep.actionSeq);
        }
        if (g.publicBroadcast?.seq) {
          this.lastPowerUpSeqByRoom.set(parsedRoom.roomId, g.publicBroadcast.seq);
        }
        if (g.config.ecoWeather && g.ecoWeather) {
          if (g.ecoWeather.cycleIndex > 0) {
            this.lastWeatherCycleByRoom.set(parsedRoom.roomId, g.ecoWeather.cycleIndex);
          }
          if (g.ecoWeather.mutationSeq && g.ecoWeather.mutationSeq > 0) {
            this.lastWeatherMutationSeqByRoom.set(parsedRoom.roomId, g.ecoWeather.mutationSeq);
          }
          if (g.ecoWeather.monsoonMutationSeq && g.ecoWeather.monsoonMutationSeq > 0) {
            this.lastWeatherMonsoonSeqByRoom.set(
              parsedRoom.roomId,
              g.ecoWeather.monsoonMutationSeq
            );
          }
        }
        if (g.bounty?.issuedSeq) {
          this.lastBountyIssuedSeqByRoom.set(parsedRoom.roomId, g.bounty.issuedSeq);
        }

        const hasOnlineHumanSlot = parsedRoom.slots.some((s) => !s.isAI && !s.isLocalHuman);
        if (hasOnlineHumanSlot) {
          // 含真人玩家的对局恢复后先暂停 AI 与超时倒计时，等首位真人重连进房后再唤醒
          this.pausedRestoredRooms.add(parsedRoom.roomId);
        } else {
          this.scheduleAIIfNeeded(parsedRoom);
        }
        restoredPlaying += 1;
      } else {
        restoredLobby += 1;
      }
    }

    if (maxSeqFloor > 0) {
      this.engine.syncSeqFloor(maxSeqFloor + 10);
    }

    return { restoredPlaying, restoredLobby, pruned, droppedInvalid };
  }

  /** 服务优雅停机前冻结所有房间定时器，并将活跃房间一次性整表写入 SQLite（游玩期 0 写库） */
  public prepareForShutdown(): { savedRooms: number; dirty: boolean } {
    this.shuttingDown = true;
    for (const roomId of [...this.aiTimers.keys()]) this.clearAITimer(roomId);
    for (const roomId of [...this.turnTimeoutTimers.keys()]) this.clearTurnTimeoutTimer(roomId);
    for (const roomId of [...this.resumeTimers.keys()]) this.clearResumeTimer(roomId);

    const records: PersistedActiveRoomRecord[] = [];
    for (const room of this.rooms.values()) {
      if (room.status === 'playing' || room.status === 'lobby') {
        records.push(this.buildPersistedRecord(room));
      }
    }
    const res = this.profileStore.replaceActiveRooms(records, { notify: false });
    return {
      savedRooms: res.saved,
      dirty: res.changed,
    };
  }

  /** 获取当前引擎序列号游标（供测试校验重启恢复后的序列号单调性） */
  public getEngineSeqCounter(): number {
    return this.engine.getSeqCounter();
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
    if (ref.isSpectator || !ref.slotId) {
      throw new Error('观战席身份仅可观看对局和发送互动气泡');
    }
    const room = this.rooms.get(ref.roomId);
    if (!room) {
      throw new Error('房间已关闭');
    }
    return { room, slotId: ref.slotId };
  }

  private pickNextColor(room: RoomState): string {
    const used = new Set(room.slots.map((s) => s.color));
    return (
      PLAYER_COLORS.find((c) => !used.has(c)) ??
      PLAYER_COLORS[room.slots.length % PLAYER_COLORS.length]
    );
  }
}
