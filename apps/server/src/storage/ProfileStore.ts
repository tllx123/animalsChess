import fs from 'node:fs';
import path from 'node:path';
import {
  getRankRewardScore,
  type GameState,
  type PlayerHistoryRecord,
  type PlayerProfileInfo,
} from '@animal-monopoly/shared';

interface StoredIpProfile {
  ip: string;
  nickname: string;
  avatarEmoji: string | null;
  updatedAt: number;
}

interface PersistedData {
  ipProfiles: Record<string, StoredIpProfile>;
  leaderboard: Record<string, PlayerHistoryRecord>;
}

const DEFAULT_DATA_PATH = path.resolve(import.meta.dirname, '../../data/player-profiles.json');

/** 规范化客户端 IP，确保本地 IPv4 / IPv6 loopback 及反代地址一致映射 */
export function normalizeClientIp(raw?: string | string[] | null): string {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (!first || typeof first !== 'string') return 'unknown';

  const single = first.split(',')[0].trim();
  if (!single) return 'unknown';

  if (single === '::1' || single === '0:0:0:0:0:0:0:1') {
    return '127.0.0.1';
  }
  if (single.startsWith('::ffff:')) {
    return single.slice('::ffff:'.length);
  }
  return single;
}

/** 玩家 IP 档案记忆 & 基于昵称的历史积分榜持久化存储 */
export class ProfileStore {
  private filePath: string;
  private data: PersistedData = {
    ipProfiles: {},
    leaderboard: {},
  };

  constructor(filePath: string = DEFAULT_DATA_PATH) {
    this.filePath = filePath;
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(this.filePath)) return;
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedData>;
      if (parsed && typeof parsed === 'object') {
        this.data = {
          ipProfiles: parsed.ipProfiles && typeof parsed.ipProfiles === 'object' ? parsed.ipProfiles : {},
          leaderboard: parsed.leaderboard && typeof parsed.leaderboard === 'object' ? parsed.leaderboard : {},
        };
      }
    } catch {
      // 若文件损坏或首次读取失败，保留空数据防止影响对局主流程
    }
  }

  private saveToDisk(): void {
    try {
      const dir = path.dirname(this.filePath);
      fs.mkdirSync(dir, { recursive: true });
      const tmpPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tmpPath, this.filePath);
    } catch {
      // 持久化异常时降级保留内存状态
    }
  }

  /** 根据客户端 IP 获取记住的最新昵称与对应的历史战绩 */
  public getProfileByIp(rawIp?: string | string[] | null): PlayerProfileInfo {
    const ip = normalizeClientIp(rawIp);
    const saved = this.data.ipProfiles[ip];
    if (!saved) {
      return {
        ip,
        nickname: null,
        avatarEmoji: null,
        history: null,
      };
    }
    return {
      ip,
      nickname: saved.nickname,
      avatarEmoji: saved.avatarEmoji,
      history: this.data.leaderboard[saved.nickname] ?? null,
    };
  }

  /** 记录或更新指定 IP 当前使用的昵称（同一 IP 改名后将一直沿用新名字） */
  public saveNicknameForIp(
    rawIp: string | string[] | null | undefined,
    nicknameRaw: string,
    avatarEmoji?: string | null
  ): PlayerProfileInfo {
    const ip = normalizeClientIp(rawIp);
    const nickname = nicknameRaw.trim().slice(0, 14);
    if (!nickname) {
      return this.getProfileByIp(ip);
    }

    const existing = this.data.ipProfiles[ip];
    const nextAvatar =
      avatarEmoji !== undefined ? avatarEmoji : existing?.avatarEmoji ?? null;

    if (ip !== 'unknown') {
      this.data.ipProfiles[ip] = {
        ip,
        nickname,
        avatarEmoji: nextAvatar,
        updatedAt: Date.now(),
      };
      this.saveToDisk();
    }

    return {
      ip,
      nickname,
      avatarEmoji: nextAvatar,
      history: this.data.leaderboard[nickname] ?? null,
    };
  }

  /**
   * 对局结束时结算成长积分：
   * - 按排名发放：第 1 名 +10、第 2 名 +5、第 3 名 +2、第 4 名 +1、其余不计分；
   * - 真人玩家与 AI 均按昵称累计记入历史积分榜（标记 isAI 字段便于前端切换“总榜 / 只看真人”），并把最新总分写回 rankings 条目。
   */
  public recordGameResult(game: GameState): void {
    if (game.phase !== 'GAME_OVER' || !game.rankings) return;

    const playerById = new Map(game.players.map((p) => [p.id, p]));
    const now = Date.now();
    let changed = false;

    for (const entry of game.rankings) {
      const player = playerById.get(entry.playerId);
      const isAI = player ? player.isAI : Boolean(entry.isAI);
      entry.isAI = isAI;

      const name = entry.playerName.trim();
      if (!name) continue;

      const scoreEarned = getRankRewardScore(entry.rank);
      const prev = this.data.leaderboard[name] ?? {
        name,
        isAI,
        totalScore: 0,
        gamesPlayed: 0,
        firstCount: 0,
        secondCount: 0,
        thirdCount: 0,
        fourthCount: 0,
        lastScoreGain: 0,
        updatedAt: now,
      };

      const updated: PlayerHistoryRecord = {
        name,
        isAI: prev.isAI !== undefined ? prev.isAI && isAI : isAI,
        totalScore: prev.totalScore + scoreEarned,
        gamesPlayed: prev.gamesPlayed + 1,
        firstCount: prev.firstCount + (entry.rank === 1 ? 1 : 0),
        secondCount: prev.secondCount + (entry.rank === 2 ? 1 : 0),
        thirdCount: prev.thirdCount + (entry.rank === 3 ? 1 : 0),
        fourthCount: prev.fourthCount + (entry.rank === 4 ? 1 : 0),
        lastScoreGain: scoreEarned,
        updatedAt: now,
      };

      this.data.leaderboard[name] = updated;
      entry.scoreEarned = scoreEarned;
      entry.totalScore = updated.totalScore;
      changed = true;
    }

    if (changed) {
      this.saveToDisk();
    }
  }

  /** 查询按玩家名字累计的成长积分排行榜（支持筛选总榜或只看真人） */
  public getLeaderboard(limit = 50, filter: 'all' | 'human' = 'all'): PlayerHistoryRecord[] {
    return Object.values(this.data.leaderboard)
      .filter((item) => (filter === 'human' ? !item.isAI : true))
      .sort((a, b) => {
        if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
        if (b.firstCount !== a.firstCount) return b.firstCount - a.firstCount;
        if (a.gamesPlayed !== b.gamesPlayed) return a.gamesPlayed - b.gamesPlayed;
        return b.updatedAt - a.updatedAt;
      })
      .slice(0, limit);
  }

  /** 根据玩家名字查询单项战绩 */
  public getHistoryByName(name: string): PlayerHistoryRecord | null {
    const clean = name.trim();
    if (!clean) return null;
    return this.data.leaderboard[clean] ?? null;
  }
}
