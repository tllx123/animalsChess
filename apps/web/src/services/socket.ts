import { io, type Socket } from 'socket.io-client';
import type { GameActionPayload, GameConfig, RoomEmoteEvent, RoomState, TeamId } from '@animal-monopoly/shared';

interface AckResponse<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

class SocketService {
  private socket: Socket | null = null;

  public connect(): Socket {
    if (!this.socket) {
      this.socket = io({
        transports: ['websocket', 'polling'],
        reconnection: true,
      });
    }
    return this.socket;
  }

  public onRoomState(cb: (room: RoomState) => void): () => void {
    const s = this.connect();
    s.on('room:state', cb);
    return () => {
      s.off('room:state', cb);
    };
  }

  public onRoomDisbanded(cb: (payload: { roomId: string; reason: string }) => void): () => void {
    const s = this.connect();
    s.on('room:disbanded', cb);
    return () => {
      s.off('room:disbanded', cb);
    };
  }

  public onRoomReplaced(cb: (payload: { roomId: string; reason: string }) => void): () => void {
    const s = this.connect();
    s.on('room:replaced', cb);
    return () => {
      s.off('room:replaced', cb);
    };
  }

  public onEmote(cb: (ev: RoomEmoteEvent) => void): () => void {
    const s = this.connect();
    s.on('room:emote', cb);
    return () => {
      s.off('room:emote', cb);
    };
  }

  public sendEmote(payload: {
    playerId: string;
    playerName: string;
    avatarImage?: string;
    emote: string;
    label: string;
    text?: string;
    isSpectator?: boolean;
  }): void {
    const s = this.connect();
    s.emit('room:emote', payload);
  }

  public onConnectChange(cb: (connected: boolean) => void): () => void {
    const s = this.connect();
    const onConn = () => cb(true);
    const onDisc = () => cb(false);
    s.on('connect', onConn);
    s.on('disconnect', onDisc);
    cb(s.connected);
    return () => {
      s.off('connect', onConn);
      s.off('disconnect', onDisc);
    };
  }

  private emitAck<T>(event: string, payload?: unknown): Promise<T> {
    const s = this.connect();
    return new Promise((resolve, reject) => {
      s.emit(event, payload ?? {}, (res: AckResponse<T>) => {
        if (res?.ok) {
          resolve(res.data as T);
        } else {
          reject(new Error(res?.error || '请求失败'));
        }
      });
    });
  }

  public createRoom(playerName: string, avatarEmoji?: string, avatarImage?: string | null) {
    return this.emitAck<{ room: RoomState; mySlotId: string; reconnectToken: string }>('room:create', {
      playerName,
      avatarEmoji,
      avatarImage,
    });
  }

  public joinRoom(
    roomId: string,
    playerName: string,
    avatarEmoji?: string,
    avatarImage?: string | null,
    reconnectToken?: string
  ) {
    return this.emitAck<{ room: RoomState; mySlotId: string; reconnectToken: string }>('room:join', {
      roomId,
      playerName,
      avatarEmoji,
      avatarImage,
      reconnectToken,
    });
  }

  public spectateRoom(
    roomId: string,
    playerName: string,
    avatarEmoji?: string,
    avatarImage?: string | null,
    reconnectToken?: string
  ) {
    return this.emitAck<{
      room: RoomState;
      mySlotId: string | null;
      isSpectator: boolean;
      spectatorId: string;
      reconnectToken?: string;
    }>('room:spectate', {
      roomId,
      playerName,
      avatarEmoji,
      avatarImage,
      reconnectToken,
    });
  }

  public cycleAIPersonality(slotId: string) {
    return this.emitAck<RoomState>('room:cycle_ai_personality', { slotId });
  }

  public assignTeam(slotId: string, teamId: TeamId) {
    return this.emitAck<RoomState>('room:assign_team', { slotId, teamId });
  }

  public assignColor(slotId: string, color: string) {
    return this.emitAck<RoomState>('room:assign_color', { slotId, color });
  }

  public respondColorSwap(requestId: string, accept: boolean) {
    return this.emitAck<RoomState>('room:respond_color_swap', { requestId, accept });
  }

  public cancelColorSwap(requestId: string) {
    return this.emitAck<RoomState>('room:cancel_color_swap', { requestId });
  }

  public changeTeamColor(oldTeamId: TeamId, newTeamId: TeamId) {
    return this.emitAck<RoomState>('room:change_team_color', { oldTeamId, newTeamId });
  }

  public randomizeTeams() {
    return this.emitAck<RoomState>('room:randomize_teams');
  }

  public setBossSlot(slotId: string) {
    return this.emitAck<RoomState>('room:set_boss_slot', { slotId });
  }

  public addSlot(kind: 'ai' | 'local', name?: string) {
    return this.emitAck<RoomState>('room:add_slot', { kind, name });
  }

  public removeSlot(slotId: string) {
    return this.emitAck<RoomState>('room:remove_slot', { slotId });
  }

  public updateConfig(patch: Partial<GameConfig>) {
    return this.emitAck<RoomState>('room:update_config', patch);
  }

  public startGame() {
    return this.emitAck<RoomState>('room:start');
  }

  public restartToLobby() {
    return this.emitAck<RoomState>('room:restart');
  }

  public leaveRoom() {
    return this.emitAck<boolean>('room:leave');
  }

  public disbandRoom() {
    return this.emitAck<{ roomId: string }>('room:disband');
  }

  public sendAction(actorPlayerId: string, action: GameActionPayload) {
    return this.emitAck<RoomState>('game:action', { actorPlayerId, action });
  }

  public setAISpeed(aiSpeed: 1 | 1.5 | 2 | 3) {
    return this.emitAck<RoomState>('room:set_ai_speed', { aiSpeed });
  }

  public toggleAutoManaged(playerId?: string, enabled?: boolean) {
    return this.emitAck<RoomState>('room:toggle_auto', { playerId, enabled });
  }
}

export const socketService = new SocketService();
