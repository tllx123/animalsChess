export interface RoomSessionTicket {
  roomId: string;
  slotId: string;
  playerName: string;
  reconnectToken: string;
  updatedAt: number;
}

const ROOM_SESSIONS_STORAGE_KEY = 'animal_monopoly_room_sessions_v1';
const MAX_STORED_SESSIONS = 8;

function readSessionMap(): Record<string, RoomSessionTicket> {
  try {
    const raw = window.localStorage.getItem(ROOM_SESSIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<RoomSessionTicket>> | null;
    if (!parsed || typeof parsed !== 'object') return {};
    const valid: Record<string, RoomSessionTicket> = {};
    for (const [key, item] of Object.entries(parsed)) {
      if (
        item &&
        typeof item.roomId === 'string' &&
        typeof item.slotId === 'string' &&
        typeof item.playerName === 'string' &&
        typeof item.reconnectToken === 'string' &&
        item.roomId &&
        item.slotId &&
        item.reconnectToken
      ) {
        valid[key.toUpperCase()] = {
          roomId: item.roomId.toUpperCase(),
          slotId: item.slotId,
          playerName: item.playerName,
          reconnectToken: item.reconnectToken,
          updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
        };
      }
    }
    return valid;
  } catch {
    return {};
  }
}

function writeSessionMap(map: Record<string, RoomSessionTicket>): void {
  try {
    const entries = Object.entries(map)
      .sort((a, b) => b[1].updatedAt - a[1].updatedAt)
      .slice(0, MAX_STORED_SESSIONS);
    window.localStorage.setItem(
      ROOM_SESSIONS_STORAGE_KEY,
      JSON.stringify(Object.fromEntries(entries))
    );
  } catch {
    // 隐私模式或存储受限时忽略
  }
}

/** 记录当前浏览器在指定房间的参战槽位与私密重连令牌 */
export function saveRoomSession(ticket: Omit<RoomSessionTicket, 'updatedAt'>): void {
  const roomId = ticket.roomId.trim().toUpperCase();
  if (!roomId || !ticket.slotId || !ticket.reconnectToken) return;
  const map = readSessionMap();
  map[roomId] = {
    roomId,
    slotId: ticket.slotId,
    playerName: ticket.playerName.trim(),
    reconnectToken: ticket.reconnectToken,
    updatedAt: Date.now(),
  };
  writeSessionMap(map);
}

/** 读取指定房间的本地参战会话凭证 */
export function getRoomSession(roomIdRaw: string): RoomSessionTicket | null {
  const roomId = roomIdRaw.trim().toUpperCase();
  if (!roomId) return null;
  const map = readSessionMap();
  return map[roomId] ?? null;
}

/** 移除指定房间的本地参战会话凭证 */
export function removeRoomSession(roomIdRaw: string): void {
  const roomId = roomIdRaw.trim().toUpperCase();
  if (!roomId) return;
  const map = readSessionMap();
  if (roomId in map) {
    delete map[roomId];
    writeSessionMap(map);
  }
}

/** 根据最新公开房间列表清理已解散或已不在槽位内的过期本地会话 */
export function pruneRoomSessions(
  rooms: Array<{ roomId: string; humanSlotIds?: string[] }>
): void {
  const map = readSessionMap();
  const byRoomId = new Map(rooms.map((r) => [r.roomId.toUpperCase(), r]));
  let changed = false;
  for (const [roomId, ticket] of Object.entries(map)) {
    const room = byRoomId.get(roomId);
    if (!room) {
      delete map[roomId];
      changed = true;
      continue;
    }
    if (Array.isArray(room.humanSlotIds) && !room.humanSlotIds.includes(ticket.slotId)) {
      delete map[roomId];
      changed = true;
    }
  }
  if (changed) {
    writeSessionMap(map);
  }
}
