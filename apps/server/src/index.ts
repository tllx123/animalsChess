import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { Server } from 'socket.io';
import type { GameActionPayload, GameConfig } from '@animal-monopoly/shared';
import { RoomManager } from './rooms/RoomManager.js';
import { ProfileStore, normalizeClientIp } from './storage/ProfileStore.js';

const PORT = Number(process.env.PORT ?? 3011);

const app = express();
app.set('trust proxy', true);
app.use(cors());
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const profileStore = new ProfileStore();
const roomManager = new RoomManager((room) => {
  io.to(room.roomId).emit('room:state', room);
}, profileStore);

function extractReqIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  return normalizeClientIp(fwd ?? req.ip ?? req.socket.remoteAddress);
}

function extractSocketIp(socket: { handshake: { headers: Record<string, unknown>; address: string } }): string {
  const fwd = socket.handshake.headers['x-forwarded-for'] as string | string[] | undefined;
  return normalizeClientIp(fwd ?? socket.handshake.address);
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, rooms: roomManager.listPublicRooms().length });
});

app.get('/api/rooms', (_req, res) => {
  res.json({ rooms: roomManager.listPublicRooms() });
});

// 获取当前客户端 IP 记住的昵称与历史积分战绩
app.get('/api/profile', (req, res) => {
  const ip = extractReqIp(req);
  res.json({ profile: profileStore.getProfileByIp(ip) });
});

// 更新并持久化当前客户端 IP 的玩家昵称与头像
app.post('/api/profile', (req, res) => {
  const ip = extractReqIp(req);
  const body = (req.body ?? {}) as { nickname?: unknown; avatarEmoji?: unknown };
  const nickname = typeof body.nickname === 'string' ? body.nickname : '';
  const avatarEmoji = typeof body.avatarEmoji === 'string' ? body.avatarEmoji : undefined;
  const profile = profileStore.saveNicknameForIp(ip, nickname, avatarEmoji);
  res.json({ profile });
});

// 查询按名字累计的历史积分排行榜（filter=all|human）
app.get('/api/leaderboard', (req, res) => {
  const limitRaw = Number(req.query.limit ?? 50);
  const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(200, limitRaw)) : 50;
  const filter = req.query.filter === 'human' ? 'human' : 'all';
  res.json({ leaderboard: profileStore.getLeaderboard(limit, filter) });
});

// 生产环境若前端已打包，自动托管静态文件
const webDistPath = path.resolve(import.meta.dirname, '../../web/dist');
if (fs.existsSync(webDistPath)) {
  app.use(express.static(webDistPath));
  app.get('*', (_req, res) => {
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

  socket.on(
    'room:create',
    (payload: { playerName: string; avatarEmoji?: string }, cb) => {
      safeAck(cb, () => {
        const clientIp = extractSocketIp(socket);
        profileStore.saveNicknameForIp(clientIp, payload.playerName, payload.avatarEmoji);
        const { room, mySlotId } = roomManager.createRoom(socket.id, payload.playerName, payload.avatarEmoji);
        socket.join(room.roomId);
        io.to(room.roomId).emit('room:state', room);
        return { room, mySlotId };
      });
    }
  );

  socket.on(
    'room:join',
    (payload: { roomId: string; playerName: string; avatarEmoji?: string }, cb) => {
      safeAck(cb, () => {
        const clientIp = extractSocketIp(socket);
        profileStore.saveNicknameForIp(clientIp, payload.playerName, payload.avatarEmoji);
        const { room, mySlotId } = roomManager.joinRoom(
          socket.id,
          payload.roomId,
          payload.playerName,
          payload.avatarEmoji
        );
        socket.join(room.roomId);
        return { room, mySlotId };
      });
    }
  );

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
      roomManager.leaveCurrentRoom(socket.id);
      return true;
    });
  });

  socket.on(
    'game:action',
    (payload: { actorPlayerId: string; action: GameActionPayload }, cb) => {
      safeAck(cb, () => roomManager.handleGameAction(socket.id, payload.actorPlayerId, payload.action));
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
