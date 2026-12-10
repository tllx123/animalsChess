import express from 'express';
import cors from 'cors';
import compression from 'compression';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { Server } from 'socket.io';
import type { GameActionPayload, GameConfig, TeamId } from '@animal-monopoly/shared';
import { RoomManager, sanitizeRoomForBroadcast } from './rooms/RoomManager.js';
import { ProfileStore, DEFAULT_DB_PATH, normalizeClientIp, sanitizeAvatarImage } from './storage/ProfileStore.js';
import { SnapshotStore } from './storage/SnapshotStore.js';

const PORT = Number(process.env.PORT ?? 3011);

const app = express();
app.set('trust proxy', true);
app.use(cors());
app.use(express.json({ limit: '200kb' }));
// 文本资源（JS/CSS/JSON）压缩后体积可降 60%~75%，跨境链路上收益尤其明显
app.use(compression({ threshold: 1024 }));

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// 容器每次重新部署都是新文件系统：启动前先从对象存储回灌 db 快照，再打开 SQLite
const dbPath = process.env.ANIMALS_DB_PATH
  ? path.resolve(process.env.ANIMALS_DB_PATH)
  : DEFAULT_DB_PATH;
const snapshotStore = new SnapshotStore();
const restoreResult = await snapshotStore.restore(dbPath);
const profileStore = new ProfileStore(dbPath);
if (snapshotStore.enabled) {
  profileStore.onMutation(() => snapshotStore.schedule(dbPath));
  console.log(
    `[snapshot] 持久化快照已启用（启动状态：${restoreResult}），落盘目录：${path.dirname(dbPath)}`
  );
}
const roomManager = new RoomManager(
  (room) => {
    io.to(room.roomId).emit('room:state', sanitizeRoomForBroadcast(room));
  },
  profileStore,
  (roomId, ev) => {
    io.to(roomId).emit('room:emote', ev);
  },
  (oldSocketId, roomId) => {
    const oldSocket = io.sockets.sockets.get(oldSocketId);
    if (oldSocket) {
      oldSocket.leave(roomId);
      oldSocket.emit('room:replaced', {
        roomId,
        reason: '已在新的窗口或刷新后的页面重连该对局',
      });
    }
  }
);

const restoredRooms = roomManager.restoreActiveRooms();
if (
  restoredRooms.restoredPlaying > 0 ||
  restoredRooms.restoredLobby > 0 ||
  restoredRooms.pruned > 0
) {
  console.log(
    `[rooms] 启动已恢复 ${restoredRooms.restoredPlaying} 局进行中对局、${restoredRooms.restoredLobby} 个等待中大厅` +
      (restoredRooms.pruned > 0 ? `（清理过期 ${restoredRooms.pruned} 个）` : '')
  );
}

function extractHeaderIp(
  headers: Record<string, unknown>,
  fallback?: string | null,
): string {
  const headerOrder = [
    'cf-connecting-ip',
    'true-client-ip',
    'x-real-ip',
    'x-forwarded-for',
  ] as const;

  for (const key of headerOrder) {
    const raw = headers[key];
    if (typeof raw === 'string' || Array.isArray(raw)) {
      const parsed = normalizeClientIp(raw as string | string[]);
      if (parsed !== 'unknown') return parsed;
    }
  }
  return normalizeClientIp(fallback);
}

function extractReqIp(req: express.Request): string {
  return extractHeaderIp(req.headers as Record<string, unknown>, req.ip ?? req.socket.remoteAddress);
}

function extractSocketIp(socket: { handshake: { headers: Record<string, unknown>; address: string } }): string {
  return extractHeaderIp(socket.handshake.headers, socket.handshake.address);
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    rooms: roomManager.listPublicRooms().length,
    snapshot: snapshotStore.enabled ? 's3' : 'off',
  });
});

app.get('/api/rooms', (_req, res) => {
  res.json({ rooms: roomManager.listPublicRooms() });
});

// 获取当前客户端 IP 记住的昵称与历史积分战绩
app.get('/api/profile', (req, res) => {
  const ip = extractReqIp(req);
  res.json({ profile: profileStore.getProfileByIp(ip) });
});

// 更新并持久化当前客户端 IP 及同名玩家昵称的头像档案
app.post('/api/profile', (req, res) => {
  const ip = extractReqIp(req);
  const body = (req.body ?? {}) as {
    nickname?: unknown;
    avatarEmoji?: unknown;
    avatarImage?: unknown;
    syncNameProfile?: unknown;
  };
  const nickname = typeof body.nickname === 'string' ? body.nickname : '';
  const avatarEmoji = typeof body.avatarEmoji === 'string' ? body.avatarEmoji : undefined;
  const avatarImage =
    body.avatarImage === null
      ? null
      : typeof body.avatarImage === 'string'
        ? body.avatarImage
        : undefined;
  const syncNameProfile =
    typeof body.syncNameProfile === 'boolean' ? body.syncNameProfile : true;
  const profile = profileStore.saveNicknameForIp(ip, nickname, avatarEmoji, avatarImage, {
    syncNameProfile,
  });
  res.json({ profile });
});

// 按玩家昵称只读查询跨设备头像档案（用于同名自动带出头像）
app.get('/api/players/:name/profile', (req, res) => {
  const playerName = decodeURIComponent(req.params.name ?? '');
  res.json({ profile: profileStore.getProfileByName(playerName) });
});

// 查询按名字累计的历史积分排行榜（支持 filter=all|human、period、sortBy、teamMode=all|ffa|fixed_2v2|boss_hunt）
const VALID_PERIODS = new Set(['all', 'today', 'yesterday', 'last3d', 'last7d', 'thisWeek', 'thisMonth']);
const VALID_SORT_BY = new Set(['score', 'wins', 'winRate', 'avgScore', 'games']);
const VALID_TEAM_MODES = new Set(['all', 'ffa', 'fixed_2v2', 'boss_hunt']);

app.get('/api/leaderboard', (req, res) => {
  const limitRaw = Number(req.query.limit ?? 50);
  const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(200, limitRaw)) : 50;
  const filter = req.query.filter === 'human' ? 'human' : 'all';
  const rawPeriod = typeof req.query.period === 'string' ? req.query.period : 'all';
  const rawSortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'score';
  const rawTeamMode = typeof req.query.teamMode === 'string' ? req.query.teamMode : 'all';
  const period = (VALID_PERIODS.has(rawPeriod) ? rawPeriod : 'all') as Parameters<
    typeof profileStore.getLeaderboard
  >[2];
  const sortBy = (VALID_SORT_BY.has(rawSortBy) ? rawSortBy : 'score') as Parameters<
    typeof profileStore.getLeaderboard
  >[3];
  const teamMode = (VALID_TEAM_MODES.has(rawTeamMode) ? rawTeamMode : 'all') as Parameters<
    typeof profileStore.getLeaderboard
  >[5];
  res.json({ leaderboard: profileStore.getLeaderboard(limit, filter, period, sortBy, undefined, teamMode) });
});

// 查询最近对局历史记录
app.get('/api/matches', (req, res) => {
  const limitRaw = Number(req.query.limit ?? 20);
  const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(100, limitRaw)) : 20;
  res.json({ matches: profileStore.getMatchHistory(limit) });
});

// 查询指定玩家的所有历史对局列表及图鉴勋章进度
app.get('/api/players/:name/matches', (req, res) => {
  const playerName = decodeURIComponent(req.params.name ?? '');
  const limitRaw = Number(req.query.limit ?? 50);
  const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(200, limitRaw)) : 50;
  const result = profileStore.getPlayerMatches(playerName, limit);
  res.json(result);
});

// 查询指定玩家的个人图鉴点亮进度与荣誉勋章
app.get('/api/players/:name/dex', (req, res) => {
  const playerName = decodeURIComponent(req.params.name ?? '');
  res.json({ dex: profileStore.getPlayerDexProgress(playerName) });
});

// 查询单局完整详细数据（全员资产、动物清单与首屏战报摘录）
app.get('/api/matches/:matchId', (req, res) => {
  const matchId = Number(req.params.matchId);
  if (!Number.isInteger(matchId) || matchId <= 0) {
    res.status(400).json({ error: '无效的对局 ID' });
    return;
  }
  const limitRaw = Number(req.query.highlightsLimit ?? 20);
  const highlightsLimit = Number.isFinite(limitRaw)
    ? Math.max(1, Math.min(200, Math.floor(limitRaw)))
    : 20;
  const match = profileStore.getMatchDetail(matchId, highlightsLimit);
  if (!match) {
    res.status(404).json({ error: '未找到该局详细战报' });
    return;
  }
  res.json({ match });
});

// 分页查询单局战报摘录列表
app.get('/api/matches/:matchId/highlights', (req, res) => {
  const matchId = Number(req.params.matchId);
  if (!Number.isInteger(matchId) || matchId <= 0) {
    res.status(400).json({ error: '无效的对局 ID' });
    return;
  }
  const offsetRaw = Number(req.query.offset ?? 0);
  const limitRaw = Number(req.query.limit ?? 20);
  const roundRaw = req.query.round !== undefined ? Number(req.query.round) : undefined;
  const offset = Number.isFinite(offsetRaw) ? Math.max(0, Math.floor(offsetRaw)) : 0;
  const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(100, Math.floor(limitRaw))) : 20;
  const round =
    roundRaw !== undefined && Number.isInteger(roundRaw) && roundRaw > 0 ? roundRaw : undefined;
  const page = profileStore.getMatchHighlights(matchId, offset, limit, round);
  if (!page) {
    res.status(404).json({ error: '未找到该局详细战报' });
    return;
  }
  res.json(page);
});

// 生产环境若前端已打包，自动托管静态文件
const webDistPath = path.resolve(import.meta.dirname, '../../web/dist');
if (fs.existsSync(webDistPath)) {
  app.use(
    express.static(webDistPath, {
      setHeaders: (res, filePath) => {
        const normalized = filePath.replace(/\\/g, '/');
        if (normalized.includes('/assets/')) {
          // Vite 产物文件名带内容哈希，可放心长期强缓存，回访零请求
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (
          normalized.includes('/animals/') ||
          /\.(png|ico|webp|jpe?g|svg|woff2?)$/i.test(normalized)
        ) {
          // 图片/图标文件名不含哈希，给 7 天并保留 ETag 校验
          res.setHeader('Cache-Control', 'public, max-age=604800');
        } else {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    })
  );
  app.get('*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(webDistPath, 'index.html'));
  });
}

io.on('connection', (socket) => {
  const safeAck = <T>(cb: ((res: { ok: boolean; data?: T; error?: string }) => void) | undefined, fn: () => T) => {
    try {
      const data = fn();
      cb?.({ ok: true, data });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '操作失败';
      cb?.({ ok: false, error: msg });
    }
  };

  const leaveAllSocketRooms = () => {
    for (const r of socket.rooms) {
      if (r !== socket.id) {
        socket.leave(r);
      }
    }
  };

  socket.on(
    'room:create',
    (payload: { playerName: string; avatarEmoji?: string; avatarImage?: string | null }, cb) => {
      safeAck(cb, () => {
        leaveAllSocketRooms();
        const clientIp = extractSocketIp(socket);
        profileStore.saveNicknameForIp(
          clientIp,
          payload.playerName,
          payload.avatarEmoji,
          payload.avatarImage
        );
        const { room, mySlotId, reconnectToken } = roomManager.createRoom(
          socket.id,
          payload.playerName,
          payload.avatarEmoji,
          payload.avatarImage
        );
        socket.join(room.roomId);
        const safeRoom = sanitizeRoomForBroadcast(room);
        io.to(room.roomId).emit('room:state', safeRoom);
        return { room: safeRoom, mySlotId, reconnectToken };
      });
    }
  );

  socket.on(
    'room:join',
    (
      payload: {
        roomId: string;
        playerName: string;
        avatarEmoji?: string;
        avatarImage?: string | null;
        reconnectToken?: string;
      },
      cb
    ) => {
      safeAck(cb, () => {
        leaveAllSocketRooms();
        const clientIp = extractSocketIp(socket);
        profileStore.saveNicknameForIp(
          clientIp,
          payload.playerName,
          payload.avatarEmoji,
          payload.avatarImage
        );
        const { room, mySlotId, reconnectToken } = roomManager.joinRoom(
          socket.id,
          payload.roomId,
          payload.playerName,
          payload.avatarEmoji,
          payload.avatarImage,
          payload.reconnectToken
        );
        socket.join(room.roomId);
        return { room: sanitizeRoomForBroadcast(room), mySlotId, reconnectToken };
      });
    }
  );

  socket.on(
    'room:spectate',
    (
      payload: {
        roomId: string;
        playerName: string;
        avatarEmoji?: string;
        avatarImage?: string | null;
        reconnectToken?: string;
      },
      cb
    ) => {
      safeAck(cb, () => {
        leaveAllSocketRooms();
        const clientIp = extractSocketIp(socket);
        profileStore.saveNicknameForIp(
          clientIp,
          payload.playerName,
          payload.avatarEmoji,
          payload.avatarImage
        );
        const res = roomManager.spectateRoom(
          socket.id,
          payload.roomId,
          payload.playerName,
          payload.avatarEmoji,
          payload.avatarImage,
          payload.reconnectToken
        );
        socket.join(res.room.roomId);
        return res;
      });
    }
  );

  socket.on('room:cycle_ai_personality', (payload: { slotId: string }, cb) => {
    safeAck(cb, () => roomManager.cycleAIPersonality(socket.id, payload.slotId));
  });

  socket.on('room:assign_team', (payload: { slotId: string; teamId: TeamId }, cb) => {
    safeAck(cb, () => roomManager.assignSlotTeam(socket.id, payload.slotId, payload.teamId));
  });

  socket.on('room:assign_color', (payload: { slotId: string; color: string }, cb) => {
    safeAck(cb, () => roomManager.assignSlotColor(socket.id, payload.slotId, payload.color));
  });

  socket.on('room:respond_color_swap', (payload: { requestId: string; accept: boolean }, cb) => {
    safeAck(cb, () => roomManager.respondColorSwap(socket.id, payload.requestId, payload.accept));
  });

  socket.on('room:cancel_color_swap', (payload: { requestId: string }, cb) => {
    safeAck(cb, () => roomManager.cancelColorSwap(socket.id, payload.requestId));
  });

  socket.on('room:change_team_color', (payload: { oldTeamId: TeamId; newTeamId: TeamId }, cb) => {
    safeAck(cb, () =>
      roomManager.changeTeamColor(socket.id, payload.oldTeamId, payload.newTeamId)
    );
  });

  socket.on('room:randomize_teams', (_payload, cb) => {
    safeAck(cb, () => roomManager.randomizeTeams(socket.id));
  });

  socket.on('room:set_boss_slot', (payload: { slotId: string }, cb) => {
    safeAck(cb, () => roomManager.setBossSlot(socket.id, payload.slotId));
  });

  socket.on(
    'room:add_slot',
    (payload: { kind: 'ai' | 'local'; name?: string }, cb) => {
      safeAck(cb, () => roomManager.addBotOrLocalPlayer(socket.id, payload.kind, payload.name));
    }
  );

  socket.on('room:remove_slot', (payload: { slotId: string }, cb) => {
    safeAck(cb, () => roomManager.removeSlot(socket.id, payload.slotId));
  });

  socket.on('room:update_config', (payload: Partial<GameConfig>, cb) => {
    safeAck(cb, () => roomManager.updateConfig(socket.id, payload));
  });

  socket.on('room:start', (_payload, cb) => {
    safeAck(cb, () => roomManager.startGame(socket.id));
  });

  socket.on('room:restart', (_payload, cb) => {
    safeAck(cb, () => roomManager.restartToLobby(socket.id));
  });

  socket.on('room:leave', (_payload, cb) => {
    safeAck(cb, () => {
      leaveAllSocketRooms();
      roomManager.leaveCurrentRoom(socket.id);
      return true;
    });
  });

  socket.on('room:disband', (_payload, cb) => {
    safeAck(cb, () => {
      const res = roomManager.disbandRoom(socket.id);
      io.to(res.roomId).emit('room:disbanded', {
        roomId: res.roomId,
        reason: `房主 ${res.hostName} 已解散房间`,
      });
      io.in(res.roomId).socketsLeave(res.roomId);
      return { roomId: res.roomId };
    });
  });

  socket.on(
    'game:action',
    (payload: { actorPlayerId: string; action: GameActionPayload }, cb) => {
      safeAck(cb, () => roomManager.handleGameAction(socket.id, payload.actorPlayerId, payload.action));
    }
  );

  // 对局中房主切换 AI 行动倍速
  socket.on('room:set_ai_speed', (payload: { aiSpeed: number }, cb) => {
    safeAck(cb, () => roomManager.setAISpeed(socket.id, Number(payload?.aiSpeed ?? 1)));
  });

  // 真人玩家开启或关闭 AI 自动托管
  socket.on(
    'room:toggle_auto',
    (payload: { playerId?: string; enabled?: boolean }, cb) => {
      safeAck(cb, () =>
        roomManager.toggleAutoManaged(socket.id, payload?.playerId, payload?.enabled)
      );
    }
  );

  // 局内快捷互动表情 & 简短文字弹幕气泡广播（玩家及观战席均支持）
  socket.on(
    'room:emote',
    (payload: {
      playerId: string;
      playerName: string;
      avatarImage?: string;
      emote: string;
      label: string;
      text?: string;
      isSpectator?: boolean;
    }) => {
      const cleanText =
        typeof payload.text === 'string' ? payload.text.trim().slice(0, 24) : undefined;
      const memberId = String(payload.playerId ?? '');
      const resolvedAvatarImage =
        roomManager.getMemberAvatarImage(socket.id, memberId) ??
        sanitizeAvatarImage(payload.avatarImage);
      for (const r of socket.rooms) {
        if (r !== socket.id) {
          io.to(r).emit('room:emote', {
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            playerId: memberId,
            playerName: String(payload.playerName ?? '').slice(0, 16),
            ...(resolvedAvatarImage ? { avatarImage: resolvedAvatarImage } : {}),
            emote: String(payload.emote ?? '💬').slice(0, 8),
            label: String(payload.label ?? '').slice(0, 24),
            text: cleanText || undefined,
            isSpectator: Boolean(payload.isSpectator),
            timestamp: Date.now(),
          });
        }
      }
    }
  );

  socket.on('disconnect', () => {
    roomManager.handleDisconnect(socket.id);
  });
});

function getLanIps(): string[] {
  const nets = os.networkInterfaces();
  const ips: string[] = [];
  for (const list of Object.values(nets)) {
    for (const net of list ?? []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🦁 动物大富翁服务端已启动: http://localhost:${PORT}`);
  const lans = getLanIps();
  if (lans.length > 0) {
    console.log(`🌐 局域网联机地址: ${lans.map((ip) => `http://${ip}:${PORT}`).join(', ')}\n`);
  }
});

// 平台重建容器前会发 SIGTERM：先冻结并同步落盘活跃房间，再把快照推上去
let shuttingDown = false;
async function gracefulShutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  const shutdownSave = roomManager.prepareForShutdown();
  console.log(
    `[server] 收到 ${signal}，已落盘 ${shutdownSave.savedRooms} 个活跃房间，正在上传最终快照后退出`
  );
  setTimeout(() => {
    profileStore.close();
    process.exit(0);
  }, 8000).unref();
  try {
    if (snapshotStore.enabled) {
      await snapshotStore.flush(
        shutdownSave.savedRooms > 0 || shutdownSave.dirty ? dbPath : undefined
      );
    }
  } finally {
    io.close(() => {
      profileStore.close();
      process.exit(0);
    });
  }
}
process.on('SIGTERM', () => void gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => void gracefulShutdown('SIGINT'));
