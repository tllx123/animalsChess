import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  getAnimalDef,
  getRankRewardScore,
  type GameState,
  type MatchAnimalSnapshot,
  type MatchDetailRecord,
  type MatchPlayerDetail,
  type PlayerHistoryRecord,
  type PlayerMatchSummary,
  type PlayerProfileInfo,
} from '@animal-monopoly/shared';

interface StoredIpRow {
  ip: string;
  nickname: string;
  avatar_emoji: string | null;
  updated_at: number;
}

interface LeaderboardRow {
  name: string;
  is_ai: number;
  total_score: number;
  games_played: number;
  first_count: number;
  second_count: number;
  third_count: number;
  fourth_count: number;
  last_score_gain: number;
  updated_at: number;
}

interface MatchHistoryRow {
  id: number;
  room_id: string;
  round_count: number;
  win_animal_count: number;
  player_count: number;
  winner_name: string | null;
  rankings_json: string;
  players_json: string | null;
  highlights_json: string | null;
  finished_at: number;
}

interface PlayerMatchJoinRow {
  match_id: number;
  room_id: string;
  round_count: number;
  player_count: number;
  winner_name: string | null;
  finished_at: number;
  rank: number;
  is_ai: number;
  score_earned: number;
  total_assets: number;
  animal_count: number;
  cash: number;
  is_winner: number;
  bankrupt: number;
}

interface LegacyJsonData {
  ipProfiles?: Record<
    string,
    { ip: string; nickname: string; avatarEmoji?: string | null; updatedAt?: number }
  >;
  leaderboard?: Record<string, PlayerHistoryRecord>;
}

const DEFAULT_DB_PATH = path.resolve(import.meta.dirname, '../../data/animals-chess.db');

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

function rowToHistoryRecord(row: LeaderboardRow): PlayerHistoryRecord {
  return {
    name: row.name,
    isAI: Boolean(row.is_ai),
    totalScore: row.total_score,
    gamesPlayed: row.games_played,
    firstCount: row.first_count,
    secondCount: row.second_count,
    thirdCount: row.third_count,
    fourthCount: row.fourth_count,
    lastScoreGain: row.last_score_gain,
    updatedAt: row.updated_at,
  };
}

/**
 * 基于 Node 原生 SQLite (node:sqlite) 的持久化存储：
 * - ip_profiles：记住同一 IP 最新改用的玩家昵称与头像；
 * - player_leaderboard：按玩家名字累计成长积分（含真人/AI 标识与名次统计）；
 * - match_history / match_participants：保存每局完整战报详情（持有动物、战力、资产、关键日志）及按玩家索引；
 * - 支持将旧版 player-profiles.json 无损自动迁移导入 SQLite。
 */
export class ProfileStore {
  private db: DatabaseSync;
  private dbPath: string;

  constructor(dbPath: string = DEFAULT_DB_PATH, legacyJsonPath?: string) {
    this.dbPath = dbPath;
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }

    this.db = new DatabaseSync(dbPath, { timeout: 5000 });
    this.initSchema();

    const jsonFallback =
      legacyJsonPath ??
      (dbPath === ':memory:' ? undefined : path.join(path.dirname(dbPath), 'player-profiles.json'));
    if (jsonFallback) {
      this.migrateLegacyJsonIfNeeded(jsonFallback);
    }
  }

  private initSchema(): void {
    if (this.dbPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;');
      this.db.exec('PRAGMA synchronous = NORMAL;');
    }
    this.db.exec('PRAGMA foreign_keys = ON;');

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS ip_profiles (
        ip TEXT PRIMARY KEY,
        nickname TEXT NOT NULL,
        avatar_emoji TEXT,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS player_leaderboard (
        name TEXT PRIMARY KEY,
        is_ai INTEGER NOT NULL DEFAULT 0,
        total_score INTEGER NOT NULL DEFAULT 0,
        games_played INTEGER NOT NULL DEFAULT 0,
        first_count INTEGER NOT NULL DEFAULT 0,
        second_count INTEGER NOT NULL DEFAULT 0,
        third_count INTEGER NOT NULL DEFAULT 0,
        fourth_count INTEGER NOT NULL DEFAULT 0,
        last_score_gain INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_leaderboard_sort
        ON player_leaderboard (total_score DESC, first_count DESC, games_played ASC, updated_at DESC);

      CREATE TABLE IF NOT EXISTS match_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        room_id TEXT NOT NULL,
        round_count INTEGER NOT NULL,
        win_animal_count INTEGER NOT NULL DEFAULT 10,
        player_count INTEGER NOT NULL DEFAULT 0,
        winner_name TEXT,
        rankings_json TEXT NOT NULL,
        players_json TEXT,
        highlights_json TEXT,
        finished_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS match_participants (
        match_id INTEGER NOT NULL,
        player_name TEXT NOT NULL,
        rank INTEGER NOT NULL,
        is_ai INTEGER NOT NULL DEFAULT 0,
        score_earned INTEGER NOT NULL DEFAULT 0,
        total_assets INTEGER NOT NULL DEFAULT 0,
        animal_count INTEGER NOT NULL DEFAULT 0,
        cash INTEGER NOT NULL DEFAULT 0,
        is_winner INTEGER NOT NULL DEFAULT 0,
        bankrupt INTEGER NOT NULL DEFAULT 0,
        finished_at INTEGER NOT NULL,
        PRIMARY KEY (match_id, player_name),
        FOREIGN KEY (match_id) REFERENCES match_history(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_match_participants_player
        ON match_participants (player_name, finished_at DESC);
    `);

    // 兼容已存在的旧 match_history 表结构增量补列
    const cols = this.db.prepare('PRAGMA table_info(match_history)').all() as Array<{ name: string }>;
    const colNames = new Set(cols.map((c) => c.name));
    if (!colNames.has('win_animal_count')) {
      this.db.exec('ALTER TABLE match_history ADD COLUMN win_animal_count INTEGER NOT NULL DEFAULT 10;');
    }
    if (!colNames.has('player_count')) {
      this.db.exec('ALTER TABLE match_history ADD COLUMN player_count INTEGER NOT NULL DEFAULT 0;');
    }
    if (!colNames.has('players_json')) {
      this.db.exec('ALTER TABLE match_history ADD COLUMN players_json TEXT;');
    }
    if (!colNames.has('highlights_json')) {
      this.db.exec('ALTER TABLE match_history ADD COLUMN highlights_json TEXT;');
    }
  }

  /** 若 SQLite 尚无历史数据且存在旧 JSON 文件，自动在事务内无损迁移并重命名备份 */
  private migrateLegacyJsonIfNeeded(jsonPath: string): void {
    try {
      if (!fs.existsSync(jsonPath)) return;

      const ipCnt = (this.db.prepare('SELECT COUNT(*) AS cnt FROM ip_profiles').get() as { cnt: number }).cnt;
      const lbCnt = (this.db.prepare('SELECT COUNT(*) AS cnt FROM player_leaderboard').get() as { cnt: number }).cnt;
      if (ipCnt > 0 || lbCnt > 0) return;

      const raw = fs.readFileSync(jsonPath, 'utf-8');
      const parsed = JSON.parse(raw) as LegacyJsonData;
      if (!parsed || typeof parsed !== 'object') return;

      this.runInTransaction(() => {
        const upsertIp = this.db.prepare(`
          INSERT OR REPLACE INTO ip_profiles (ip, nickname, avatar_emoji, updated_at)
          VALUES (?, ?, ?, ?)
        `);
        for (const [keyIp, p] of Object.entries(parsed.ipProfiles ?? {})) {
          const cleanIp = normalizeClientIp(p.ip || keyIp);
          if (!cleanIp || cleanIp === 'unknown' || !p.nickname?.trim()) continue;
          upsertIp.run(cleanIp, p.nickname.trim().slice(0, 14), p.avatarEmoji ?? null, p.updatedAt ?? Date.now());
        }

        const upsertLb = this.db.prepare(`
          INSERT OR REPLACE INTO player_leaderboard (
            name, is_ai, total_score, games_played,
            first_count, second_count, third_count, fourth_count,
            last_score_gain, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        for (const rec of Object.values(parsed.leaderboard ?? {})) {
          const cleanName = rec.name?.trim();
          if (!cleanName) continue;
          upsertLb.run(
            cleanName,
            rec.isAI ? 1 : 0,
            rec.totalScore ?? 0,
            rec.gamesPlayed ?? 0,
            rec.firstCount ?? 0,
            rec.secondCount ?? 0,
            rec.thirdCount ?? 0,
            rec.fourthCount ?? 0,
            rec.lastScoreGain ?? 0,
            rec.updatedAt ?? Date.now()
          );
        }
      });

      const bakPath = `${jsonPath}.migrated.bak`;
      if (!fs.existsSync(bakPath)) {
        fs.renameSync(jsonPath, bakPath);
      }
    } catch {
      // 迁移失败不影响主服务启动
    }
  }

  private runInTransaction(fn: () => void): void {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      fn();
      this.db.exec('COMMIT');
    } catch (err) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      throw err;
    }
  }

  /** 根据客户端 IP 获取记住的最新昵称与对应的历史战绩 */
  public getProfileByIp(rawIp?: string | string[] | null): PlayerProfileInfo {
    const ip = normalizeClientIp(rawIp);
    const saved = this.db
      .prepare('SELECT ip, nickname, avatar_emoji, updated_at FROM ip_profiles WHERE ip = ?')
      .get(ip) as StoredIpRow | undefined;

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
      avatarEmoji: saved.avatar_emoji,
      history: this.getHistoryByName(saved.nickname),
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

    const existing =
      ip !== 'unknown'
        ? (this.db
            .prepare('SELECT avatar_emoji FROM ip_profiles WHERE ip = ?')
            .get(ip) as { avatar_emoji: string | null } | undefined)
        : undefined;

    const nextAvatar =
      avatarEmoji !== undefined ? avatarEmoji : existing?.avatar_emoji ?? null;

    if (ip !== 'unknown') {
      this.db
        .prepare(
          `INSERT INTO ip_profiles (ip, nickname, avatar_emoji, updated_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(ip) DO UPDATE SET
             nickname = excluded.nickname,
             avatar_emoji = excluded.avatar_emoji,
             updated_at = excluded.updated_at`
        )
        .run(ip, nickname, nextAvatar, Date.now());
    }

    return {
      ip,
      nickname,
      avatarEmoji: nextAvatar,
      history: this.getHistoryByName(nickname),
    };
  }

  /**
   * 对局结束时以 SQLite 事务结算成长积分并保存单局详情：
   * - 按排名发放：第 1 名 +10、第 2 名 +5、第 3 名 +2、第 4 名 +1、其余不计分；
   * - 真人玩家与 AI 均按昵称累计写入 player_leaderboard；
   * - 写入 match_history（包含每位玩家详细动物列表、资产与核心战报）及 match_participants 索引。
   */
  public recordGameResult(game: GameState): void {
    if (game.phase !== 'GAME_OVER' || !game.rankings) return;

    const playerById = new Map(game.players.map((p) => [p.id, p]));
    const now = Date.now();

    const selectExisting = this.db.prepare(
      'SELECT is_ai, total_score, games_played, first_count, second_count, third_count, fourth_count FROM player_leaderboard WHERE name = ?'
    );
    const upsertLeaderboard = this.db.prepare(`
      INSERT INTO player_leaderboard (
        name, is_ai, total_score, games_played,
        first_count, second_count, third_count, fourth_count,
        last_score_gain, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(name) DO UPDATE SET
        is_ai = excluded.is_ai,
        total_score = excluded.total_score,
        games_played = excluded.games_played,
        first_count = excluded.first_count,
        second_count = excluded.second_count,
        third_count = excluded.third_count,
        fourth_count = excluded.fourth_count,
        last_score_gain = excluded.last_score_gain,
        updated_at = excluded.updated_at
    `);
    const insertMatch = this.db.prepare(`
      INSERT INTO match_history (
        room_id, round_count, win_animal_count, player_count,
        winner_name, rankings_json, players_json, highlights_json, finished_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertParticipant = this.db.prepare(`
      INSERT OR REPLACE INTO match_participants (
        match_id, player_name, rank, is_ai, score_earned,
        total_assets, animal_count, cash, is_winner, bankrupt, finished_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const detailedPlayers: MatchPlayerDetail[] = [];

    this.runInTransaction(() => {
      for (const entry of game.rankings!) {
        const player = playerById.get(entry.playerId);
        const isAI = player ? player.isAI : Boolean(entry.isAI);
        entry.isAI = isAI;

        const name = entry.playerName.trim();
        if (!name) continue;

        const scoreEarned = getRankRewardScore(entry.rank);
        const prev = selectExisting.get(name) as
          | {
              is_ai: number;
              total_score: number;
              games_played: number;
              first_count: number;
              second_count: number;
              third_count: number;
              fourth_count: number;
            }
          | undefined;

        const nextIsAI = prev ? Boolean(prev.is_ai) && isAI : isAI;
        const nextTotal = (prev?.total_score ?? 0) + scoreEarned;
        const nextGames = (prev?.games_played ?? 0) + 1;
        const next1st = (prev?.first_count ?? 0) + (entry.rank === 1 ? 1 : 0);
        const next2nd = (prev?.second_count ?? 0) + (entry.rank === 2 ? 1 : 0);
        const next3rd = (prev?.third_count ?? 0) + (entry.rank === 3 ? 1 : 0);
        const next4th = (prev?.fourth_count ?? 0) + (entry.rank === 4 ? 1 : 0);

        upsertLeaderboard.run(
          name,
          nextIsAI ? 1 : 0,
          nextTotal,
          nextGames,
          next1st,
          next2nd,
          next3rd,
          next4th,
          scoreEarned,
          now
        );

        entry.scoreEarned = scoreEarned;
        entry.totalScore = nextTotal;

        const animals: MatchAnimalSnapshot[] = (player?.animals ?? []).map((owned) => {
          let def = { name: owned.animalId, attack: 0, defense: 0 };
          try {
            def = getAnimalDef(owned.animalId);
          } catch {
            // 防止异常动物ID中断记录
          }
          return {
            animalId: owned.animalId,
            name: def.name,
            attack: def.attack,
            defense: def.defense,
            bonusAttack: owned.bonusAttack ?? 0,
          };
        });

        let ridingAnimalName: string | null = null;
        if (player?.ridingAnimalId) {
          const ridingOwned = player.animals.find((a) => a.instanceId === player.ridingAnimalId);
          if (ridingOwned) {
            try {
              ridingAnimalName = getAnimalDef(ridingOwned.animalId).name;
            } catch {
              ridingAnimalName = ridingOwned.animalId;
            }
          }
        }

        detailedPlayers.push({
          ...entry,
          ridingAnimalName,
          animals,
          completedWordSets: player?.completedWordSets ?? 0,
          jailFreeCards: player?.jailFreeCards ?? 0,
        });
      }

      const winnerName = game.rankings![0]?.playerName ?? null;
      const winAnimalCount = game.config?.winAnimalCount ?? 10;
      const highlights = (game.logs ?? []).slice(0, 15).map((l) => `[第${l.round}轮] ${l.message}`);

      const res = insertMatch.run(
        game.roomId,
        game.round,
        winAnimalCount,
        detailedPlayers.length,
        winnerName,
        JSON.stringify(game.rankings),
        JSON.stringify(detailedPlayers),
        JSON.stringify(highlights),
        now
      );
      const matchId = Number(res.lastInsertRowid);

      for (const dp of detailedPlayers) {
        insertParticipant.run(
          matchId,
          dp.playerName.trim(),
          dp.rank,
          dp.isAI ? 1 : 0,
          dp.scoreEarned ?? 0,
          dp.totalAssets,
          dp.animalCount,
          dp.cash,
          dp.isWinner ? 1 : 0,
          dp.bankrupt ? 1 : 0,
          now
        );
      }
    });
  }

  /** 查询按玩家名字累计的成长积分排行榜（支持筛选总榜或只看真人） */
  public getLeaderboard(limit = 50, filter: 'all' | 'human' = 'all'): PlayerHistoryRecord[] {
    const sql =
      filter === 'human'
        ? `SELECT name, is_ai, total_score, games_played, first_count, second_count, third_count, fourth_count, last_score_gain, updated_at
           FROM player_leaderboard
           WHERE is_ai = 0
           ORDER BY total_score DESC, first_count DESC, games_played ASC, updated_at DESC
           LIMIT ?`
        : `SELECT name, is_ai, total_score, games_played, first_count, second_count, third_count, fourth_count, last_score_gain, updated_at
           FROM player_leaderboard
           ORDER BY total_score DESC, first_count DESC, games_played ASC, updated_at DESC
           LIMIT ?`;

    const rows = this.db.prepare(sql).all(limit) as unknown as LeaderboardRow[];
    return rows.map(rowToHistoryRecord);
  }

  /** 根据玩家名字查询单项战绩 */
  public getHistoryByName(name: string): PlayerHistoryRecord | null {
    const clean = name.trim();
    if (!clean) return null;
    const row = this.db
      .prepare(
        `SELECT name, is_ai, total_score, games_played, first_count, second_count, third_count, fourth_count, last_score_gain, updated_at
         FROM player_leaderboard WHERE name = ?`
      )
      .get(clean) as unknown as LeaderboardRow | undefined;

    return row ? rowToHistoryRecord(row) : null;
  }

  /** 查询某个玩家的汇总战绩及其参与的每一局游戏列表 */
  public getPlayerMatches(
    name: string,
    limit = 50
  ): { history: PlayerHistoryRecord | null; matches: PlayerMatchSummary[] } {
    const clean = name.trim();
    if (!clean) {
      return { history: null, matches: [] };
    }

    const history = this.getHistoryByName(clean);
    const rows = this.db
      .prepare(
        `SELECT
           mp.match_id,
           mh.room_id,
           mh.round_count,
           mh.player_count,
           mh.winner_name,
           mh.finished_at,
           mp.rank,
           mp.is_ai,
           mp.score_earned,
           mp.total_assets,
           mp.animal_count,
           mp.cash,
           mp.is_winner,
           mp.bankrupt
         FROM match_participants mp
         INNER JOIN match_history mh ON mh.id = mp.match_id
         WHERE mp.player_name = ?
         ORDER BY mp.finished_at DESC, mp.match_id DESC
         LIMIT ?`
      )
      .all(clean, limit) as unknown as PlayerMatchJoinRow[];

    const matches: PlayerMatchSummary[] = rows.map((r) => ({
      matchId: r.match_id,
      roomId: r.room_id,
      roundCount: r.round_count,
      playerCount: r.player_count,
      winnerName: r.winner_name,
      finishedAt: r.finished_at,
      rank: r.rank,
      isAI: Boolean(r.is_ai),
      scoreEarned: r.score_earned,
      totalAssets: r.total_assets,
      animalCount: r.animal_count,
      cash: r.cash,
      isWinner: Boolean(r.is_winner),
      bankrupt: Boolean(r.bankrupt),
    }));

    return { history, matches };
  }

  /** 根据单局 ID 查询某一局的完整详细战报数据 */
  public getMatchDetail(matchId: number): MatchDetailRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, room_id, round_count, win_animal_count, player_count, winner_name, rankings_json, players_json, highlights_json, finished_at
         FROM match_history WHERE id = ?`
      )
      .get(matchId) as unknown as MatchHistoryRow | undefined;

    if (!row) return null;

    let players: MatchPlayerDetail[] = [];
    try {
      const source = row.players_json || row.rankings_json;
      players = JSON.parse(source) as MatchPlayerDetail[];
    } catch {
      players = [];
    }

    let highlights: string[] = [];
    try {
      if (row.highlights_json) {
        highlights = JSON.parse(row.highlights_json) as string[];
      }
    } catch {
      highlights = [];
    }

    return {
      id: row.id,
      roomId: row.room_id,
      roundCount: row.round_count,
      winAnimalCount: row.win_animal_count,
      playerCount: row.player_count || players.length,
      winnerName: row.winner_name,
      finishedAt: row.finished_at,
      players,
      highlights,
    };
  }

  /** 查询最近完成的对局历史记录 */
  public getMatchHistory(limit = 20): Array<{
    id: number;
    roomId: string;
    roundCount: number;
    playerCount: number;
    winnerName: string | null;
    finishedAt: number;
  }> {
    const rows = this.db
      .prepare(
        `SELECT id, room_id, round_count, win_animal_count, player_count, winner_name, rankings_json, players_json, highlights_json, finished_at
         FROM match_history ORDER BY finished_at DESC, id DESC LIMIT ?`
      )
      .all(limit) as unknown as MatchHistoryRow[];

    return rows.map((r) => ({
      id: r.id,
      roomId: r.room_id,
      roundCount: r.round_count,
      playerCount: r.player_count,
      winnerName: r.winner_name,
      finishedAt: r.finished_at,
    }));
  }

  /** 关闭 SQLite 数据库连接（用于测试清理或优雅停机） */
  public close(): void {
    this.db.close();
  }
}
