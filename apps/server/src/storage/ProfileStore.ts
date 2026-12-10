import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  ANIMALS,
  DEFAULT_GAME_CONFIG,
  getAnimalDef,
  getRankRewardScore,
  getTeamRankRewardScore,
  resolveAnimalAvatarByName,
  sanitizeGameConfig,
  type AchievementId,
  type GameConfig,
  type GameState,
  type LeaderboardPeriod,
  type LeaderboardSortBy,
  type LeaderboardTeamMode,
  type MatchAnimalSnapshot,
  type MatchDetailRecord,
  type MatchHighlightsPage,
  type MatchPlayerDetail,
  type MatchPlayerLedger,
  type PlayerDexProgress,
  type PlayerHistoryRecord,
  type PlayerMatchSummary,
  type PlayerProfileInfo,
  type TimelineSample,
  type TimelineSubjectSample,
} from '@animal-monopoly/shared';
import { createEmptyLedger, parseMatchHighlightsToLedger } from './ledgerParser.js';
import { buildAttribution } from './attribution.js';

interface DexProfileRow {
  name: string;
  collected_animals_json: string;
  won_riding_animals_json: string;
  achievements_json: string;
  red_duel_wins: number;
  loop_win_count: number;
  word_set_count: number;
  updated_at: number;
}

function parseJsonList<T>(raw: string | null | undefined): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function computeUnlockedAchievements(params: {
  firstCount: number;
  collectedCount: number;
  redDuelWins: number;
  loopWinCount: number;
  wordSetCount: number;
  existing?: AchievementId[];
}): AchievementId[] {
  const set = new Set<AchievementId>(params.existing ?? []);
  if (params.firstCount >= 1) set.add('first_win');
  if (params.firstCount >= 5) set.add('champ_5');
  if (params.collectedCount >= 30) set.add('dex_30');
  if (params.collectedCount >= 80) set.add('dex_80');
  if (params.collectedCount >= ANIMALS.length) set.add('dex_all');
  if (params.redDuelWins >= 5) set.add('red_duel_king');
  if (params.loopWinCount >= 1) set.add('loop_survivor');
  if (params.wordSetCount >= 1) set.add('word_collector');
  return Array.from(set);
}

interface StoredIpRow {
  ip: string;
  nickname: string;
  avatar_emoji: string | null;
  avatar_image: string | null;
  updated_at: number;
}

const AVATAR_IMAGE_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;
const MAX_AVATAR_IMAGE_CHARS = 65536; // 上限 64KB Base64 文本，足以容纳压缩后 128x128 静态头像

/** 校验并规范化自定义静态头像 DataURL；若格式非法或超限则返回 undefined */
export function sanitizeAvatarImage(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_AVATAR_IMAGE_CHARS) return undefined;
  if (!AVATAR_IMAGE_DATA_URL_RE.test(trimmed)) return undefined;
  return trimmed;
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
  avatar_emoji?: string | null;
  avatar_image?: string | null;
}

interface MatchHistoryRow {
  id: number;
  room_id: string;
  round_count: number;
  win_animal_count: number;
  player_count: number;
  team_mode?: string | null;
  winner_name: string | null;
  rankings_json: string;
  players_json: string | null;
  highlights_json: string | null;
  started_at?: number | null;
  duration_ms?: number | null;
  finished_at: number;
}

interface PlayerMatchJoinRow {
  match_id: number;
  room_id: string;
  round_count: number;
  player_count: number;
  team_mode?: string | null;
  winner_name: string | null;
  started_at?: number | null;
  duration_ms?: number | null;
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

export const DEFAULT_DB_PATH = path.resolve(import.meta.dirname, '../../data/animals-chess.db');
export const ACTIVE_ROOM_SCHEMA_VERSION = 1;

export interface PersistedActiveRoomRecord {
  roomId: string;
  status: 'lobby' | 'playing';
  schemaVersion: number;
  roomStateJson: string;
  reconnectTokensJson: string;
  archivedLogsJson: string;
  seqCursor: number;
  updatedAt: number;
}

/** 规范化客户端 IP，确保本地 IPv4 / IPv6 loopback、带端口地址及反代地址一致映射 */
export function normalizeClientIp(raw?: string | string[] | null): string {
  const candidates = Array.isArray(raw) ? raw : [raw];
  let single = '';
  for (const item of candidates) {
    if (!item || typeof item !== 'string') continue;
    for (const part of item.split(',')) {
      const trimmed = part.trim();
      if (trimmed && trimmed.toLowerCase() !== 'unknown') {
        single = trimmed;
        break;
      }
    }
    if (single) break;
  }
  if (!single) return 'unknown';

  // 剥离 [IPv6]:port 或 [IPv6] 格式的方括号与端口
  if (single.startsWith('[')) {
    const closeIdx = single.indexOf(']');
    if (closeIdx > 1) {
      single = single.slice(1, closeIdx);
    }
  }

  // 剥离 IPv6 链路本地地址可能携带的 zone id（如 fe80::1%eth0）
  const zoneIdx = single.indexOf('%');
  if (zoneIdx > 0) {
    single = single.slice(0, zoneIdx);
  }

  // 剥离 IPv4-mapped IPv6 前缀（不区分大小写）
  if (single.toLowerCase().startsWith('::ffff:')) {
    single = single.slice('::ffff:'.length);
  }

  // 剥离 IPv4:port 中的源端口
  if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(single)) {
    single = single.slice(0, single.lastIndexOf(':'));
  }

  const lower = single.toLowerCase();
  if (lower === '::1' || lower === '0:0:0:0:0:0:0:1') {
    return '127.0.0.1';
  }

  // IPv6 统一转为小写避免大小写差异产生两条档案
  return single.includes(':') ? lower : single;
}

function rowToHistoryRecord(row: LeaderboardRow): PlayerHistoryRecord {
  const isAI = Boolean(row.is_ai);
  const avatarEmoji =
    row.avatar_emoji || (isAI ? resolveAnimalAvatarByName(row.name, '🤖') : '🐾');
  return {
    name: row.name,
    isAI,
    avatarEmoji,
    avatarImage: row.avatar_image ?? null,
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

function resolveLeaderboardTimeRange(
  period: LeaderboardPeriod,
  nowMs: number
): { startMs: number; endMs: number | null } | null {
  if (period === 'all') return null;

  const base = new Date(nowMs);
  const startOfToday = new Date(base.getFullYear(), base.getMonth(), base.getDate()).getTime();
  const DAY_MS = 24 * 60 * 60 * 1000;

  switch (period) {
    case 'today':
      return { startMs: startOfToday, endMs: null };
    case 'yesterday':
      return { startMs: startOfToday - DAY_MS, endMs: startOfToday };
    case 'last3d':
      return { startMs: startOfToday - 2 * DAY_MS, endMs: null };
    case 'last7d':
      return { startMs: startOfToday - 6 * DAY_MS, endMs: null };
    case 'thisWeek': {
      // 以周一为每周起点
      const offsetFromMonday = (base.getDay() + 6) % 7;
      return { startMs: startOfToday - offsetFromMonday * DAY_MS, endMs: null };
    }
    case 'thisMonth': {
      const startOfMonth = new Date(base.getFullYear(), base.getMonth(), 1).getTime();
      return { startMs: startOfMonth, endMs: null };
    }
    default:
      return null;
  }
}

function sortLeaderboardRecords(
  records: PlayerHistoryRecord[],
  sortBy: LeaderboardSortBy
): PlayerHistoryRecord[] {
  const winRateOf = (r: PlayerHistoryRecord) => (r.gamesPlayed > 0 ? r.firstCount / r.gamesPlayed : 0);
  const avgScoreOf = (r: PlayerHistoryRecord) => (r.gamesPlayed > 0 ? r.totalScore / r.gamesPlayed : 0);

  return [...records].sort((a, b) => {
    if (sortBy === 'wins') {
      if (b.firstCount !== a.firstCount) return b.firstCount - a.firstCount;
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      const wrDiff = winRateOf(b) - winRateOf(a);
      if (Math.abs(wrDiff) > 1e-9) return wrDiff > 0 ? 1 : -1;
    } else if (sortBy === 'winRate') {
      const wrDiff = winRateOf(b) - winRateOf(a);
      if (Math.abs(wrDiff) > 1e-9) return wrDiff > 0 ? 1 : -1;
      if (b.firstCount !== a.firstCount) return b.firstCount - a.firstCount;
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    } else if (sortBy === 'avgScore') {
      const avgDiff = avgScoreOf(b) - avgScoreOf(a);
      if (Math.abs(avgDiff) > 1e-9) return avgDiff > 0 ? 1 : -1;
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (b.firstCount !== a.firstCount) return b.firstCount - a.firstCount;
    } else if (sortBy === 'games') {
      if (b.gamesPlayed !== a.gamesPlayed) return b.gamesPlayed - a.gamesPlayed;
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (b.firstCount !== a.firstCount) return b.firstCount - a.firstCount;
    } else {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (b.firstCount !== a.firstCount) return b.firstCount - a.firstCount;
      if (a.gamesPlayed !== b.gamesPlayed) return a.gamesPlayed - b.gamesPlayed;
    }

    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    return b.updatedAt - a.updatedAt;
  });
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
  private closed = false;
  private mutationListeners: Array<() => void> = [];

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

  /**
   * 注册数据变更回调（用于容器化部署时把 db 快照推送到对象存储）。
   * 回调在写事务提交之后同步触发，因此实现方必须自行去抖，且不能抛出异常。
   */
  public onMutation(listener: () => void): void {
    this.mutationListeners.push(listener);
  }

  private notifyMutation(): void {
    for (const listener of this.mutationListeners) {
      try {
        listener();
      } catch {
        // 快照/备份失败绝不能影响对局主流程
      }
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
        avatar_image TEXT,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS player_profiles (
        name TEXT PRIMARY KEY,
        avatar_emoji TEXT,
        avatar_image TEXT,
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
        team_mode TEXT NOT NULL DEFAULT 'ffa',
        started_at INTEGER,
        duration_ms INTEGER,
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

      CREATE INDEX IF NOT EXISTS idx_match_participants_finished_at
        ON match_participants (finished_at DESC, is_ai);

      CREATE TABLE IF NOT EXISTS player_dex_profiles (
        name TEXT PRIMARY KEY,
        collected_animals_json TEXT NOT NULL DEFAULT '[]',
        won_riding_animals_json TEXT NOT NULL DEFAULT '[]',
        achievements_json TEXT NOT NULL DEFAULT '[]',
        red_duel_wins INTEGER NOT NULL DEFAULT 0,
        loop_win_count INTEGER NOT NULL DEFAULT 0,
        word_set_count INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS active_rooms (
        room_id TEXT PRIMARY KEY,
        status TEXT NOT NULL,
        schema_version INTEGER NOT NULL DEFAULT 1,
        room_state_json TEXT NOT NULL,
        reconnect_tokens_json TEXT NOT NULL,
        archived_logs_json TEXT NOT NULL,
        seq_cursor INTEGER NOT NULL DEFAULT 1,
        updated_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_active_rooms_updated
        ON active_rooms (updated_at DESC);

      CREATE TABLE IF NOT EXISTS match_player_ledger (
        match_id          INTEGER NOT NULL,
        player_name       TEXT    NOT NULL,
        source            TEXT    NOT NULL DEFAULT 'engine',
        toll_paid_out     INTEGER NOT NULL DEFAULT 0,
        toll_received     INTEGER NOT NULL DEFAULT 0,
        duel_win          INTEGER NOT NULL DEFAULT 0,
        duel_loss         INTEGER NOT NULL DEFAULT 0,
        animal_spend      INTEGER NOT NULL DEFAULT 0,
        animal_income     INTEGER NOT NULL DEFAULT 0,
        animal_lost_power INTEGER NOT NULL DEFAULT 0,
        eco_set_hits      INTEGER NOT NULL DEFAULT 0,
        word_bonus        INTEGER NOT NULL DEFAULT 0,
        other_cash_net    INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (match_id, player_name),
        FOREIGN KEY (match_id) REFERENCES match_history(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_match_player_ledger_player
        ON match_player_ledger (player_name);

      CREATE TABLE IF NOT EXISTS match_timeline (
        match_id INTEGER NOT NULL,
        round    INTEGER NOT NULL,
        ts       INTEGER NOT NULL,
        kind     TEXT    NOT NULL,
        subject  TEXT    NOT NULL,
        assets   INTEGER NOT NULL DEFAULT 0,
        animals  INTEGER NOT NULL DEFAULT 0,
        extra    TEXT,
        PRIMARY KEY (match_id, round, kind, subject),
        FOREIGN KEY (match_id) REFERENCES match_history(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_match_timeline_match
        ON match_timeline (match_id, round);
    `);

    const ledgerCols = this.db
      .prepare('PRAGMA table_info(match_player_ledger)')
      .all() as Array<{ name: string }>;
    if (!ledgerCols.some((c) => c.name === 'other_cash_net')) {
      this.db.exec('ALTER TABLE match_player_ledger ADD COLUMN other_cash_net INTEGER NOT NULL DEFAULT 0;');
    }

    // 兼容已存在的旧 ip_profiles 表结构增量补列
    const ipCols = this.db.prepare('PRAGMA table_info(ip_profiles)').all() as Array<{ name: string }>;
    if (!ipCols.some((c) => c.name === 'avatar_image')) {
      this.db.exec('ALTER TABLE ip_profiles ADD COLUMN avatar_image TEXT;');
    }

    // 兼容已存在的旧 player_profiles 表结构增量补列：按用户名记住建房开局参数
    const profileCols = this.db
      .prepare('PRAGMA table_info(player_profiles)')
      .all() as Array<{ name: string }>;
    if (!profileCols.some((c) => c.name === 'preferred_config_json')) {
      this.db.exec('ALTER TABLE player_profiles ADD COLUMN preferred_config_json TEXT;');
    }

    // 将既有的 ip_profiles 最新头像按昵称补充建档（支持跨设备同名读取）
    const namedCount = (
      this.db.prepare('SELECT COUNT(*) AS cnt FROM player_profiles').get() as { cnt: number }
    ).cnt;
    if (namedCount === 0) {
      this.db.exec(`
        INSERT OR IGNORE INTO player_profiles (name, avatar_emoji, avatar_image, updated_at)
        SELECT nickname, avatar_emoji, avatar_image, updated_at
        FROM ip_profiles
        WHERE TRIM(nickname) != ''
        ORDER BY updated_at DESC;
      `);
    }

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
    if (!colNames.has('team_mode')) {
      this.db.exec("ALTER TABLE match_history ADD COLUMN team_mode TEXT NOT NULL DEFAULT 'ffa';");
    }
    if (!colNames.has('started_at')) {
      this.db.exec('ALTER TABLE match_history ADD COLUMN started_at INTEGER;');
    }
    if (!colNames.has('duration_ms')) {
      this.db.exec('ALTER TABLE match_history ADD COLUMN duration_ms INTEGER;');
    }
    this.db.exec(
      'CREATE INDEX IF NOT EXISTS idx_match_history_team_mode ON match_history (team_mode, finished_at DESC);'
    );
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

      let recordedMatchId: number | null = null;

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

  /** 根据玩家昵称读取跨设备共享的头像档案（只读，不覆盖已有数据） */
  public getProfileByName(
    nicknameRaw: string
  ): {
    nickname: string;
    avatarEmoji: string | null;
    avatarImage: string | null;
    updatedAt: number;
  } | null {
    const nickname = nicknameRaw.trim().slice(0, 14);
    if (!nickname) return null;
    const row = this.db
      .prepare('SELECT name, avatar_emoji, avatar_image, updated_at FROM player_profiles WHERE name = ?')
      .get(nickname) as
      | { name: string; avatar_emoji: string | null; avatar_image: string | null; updated_at: number }
      | undefined;
    if (!row) return null;
    return {
      nickname: row.name,
      avatarEmoji: row.avatar_emoji,
      avatarImage: row.avatar_image ?? null,
      updatedAt: row.updated_at,
    };
  }

  /** 根据玩家昵称读取该用户上一次记住的建房开局参数设置 */
  public getPreferredConfigByName(nicknameRaw: string): GameConfig | null {
    const nickname = nicknameRaw.trim().slice(0, 14);
    if (!nickname) return null;
    const row = this.db
      .prepare('SELECT preferred_config_json FROM player_profiles WHERE name = ?')
      .get(nickname) as { preferred_config_json: string | null } | undefined;
    if (!row?.preferred_config_json) return null;
    try {
      const parsed = JSON.parse(row.preferred_config_json) as Partial<GameConfig>;
      return sanitizeGameConfig(parsed, DEFAULT_GAME_CONFIG);
    } catch {
      return null;
    }
  }

  /** 按玩家昵称保存/更新建房开局参数设置（保留已有的跨设备头像字段） */
  public savePreferredConfigByName(nicknameRaw: string, config: Partial<GameConfig>): void {
    const nickname = nicknameRaw.trim().slice(0, 14);
    if (!nickname) return;
    const clean = sanitizeGameConfig(config, DEFAULT_GAME_CONFIG);
    const json = JSON.stringify(clean);
    const now = Date.now();
    this.db
      .prepare(
        `INSERT INTO player_profiles (name, preferred_config_json, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(name) DO UPDATE SET
           preferred_config_json = excluded.preferred_config_json,
           updated_at = excluded.updated_at`
      )
      .run(nickname, json, now);
    this.notifyMutation();
  }

  /** 根据客户端 IP 获取记住的最新昵称与对应的历史积分战绩（若同名昵称有更新的跨设备头像则自动合并） */
  public getProfileByIp(rawIp?: string | string[] | null): PlayerProfileInfo {
    const ip = normalizeClientIp(rawIp);
    const saved = this.db
      .prepare('SELECT ip, nickname, avatar_emoji, avatar_image, updated_at FROM ip_profiles WHERE ip = ?')
      .get(ip) as StoredIpRow | undefined;

    if (!saved) {
      return {
        ip,
        nickname: null,
        avatarEmoji: null,
        avatarImage: null,
        history: null,
      };
    }

    const named = this.getProfileByName(saved.nickname);
    const useNamed = named !== null && named.updatedAt >= saved.updated_at;

    return {
      ip,
      nickname: saved.nickname,
      avatarEmoji: useNamed ? named.avatarEmoji ?? saved.avatar_emoji : saved.avatar_emoji,
      avatarImage: useNamed ? named.avatarImage : saved.avatar_image ?? null,
      history: this.getHistoryByName(saved.nickname),
      dex: this.getPlayerDexProgress(saved.nickname),
    };
  }

  /**
   * 记录或更新指定 IP 与同名昵称当前使用的头像档案
   * - avatarImage 传 string（合法静态图 DataURL）=> 写入新图片
   * - avatarImage 传 null 或 "" => 主动清除并恢复默认动物头像
   * - avatarImage 传 undefined（或非法格式/超限）=> 保留同名档案或本机已有的图片
   * - options.syncNameProfile 默认 true；设为 false 时仅更新 ip_profiles，不覆写同名跨设备档案
   */
  public saveNicknameForIp(
    rawIp: string | string[] | null | undefined,
    nicknameRaw: string,
    avatarEmoji?: string | null,
    avatarImage?: string | null,
    options?: { syncNameProfile?: boolean }
  ): PlayerProfileInfo {
    const ip = normalizeClientIp(rawIp);
    const nickname = nicknameRaw.trim().slice(0, 14);
    if (!nickname) {
      return this.getProfileByIp(ip);
    }

    const now = Date.now();
    const existingIp =
      ip !== 'unknown'
        ? (this.db
            .prepare('SELECT avatar_emoji, avatar_image FROM ip_profiles WHERE ip = ?')
            .get(ip) as { avatar_emoji: string | null; avatar_image: string | null } | undefined)
        : undefined;
    const existingNamed = this.getProfileByName(nickname);

    const nextAvatar =
      avatarEmoji !== undefined
        ? avatarEmoji
        : existingNamed?.avatarEmoji ?? existingIp?.avatar_emoji ?? null;

    let nextAvatarImage: string | null =
      existingNamed?.avatarImage ?? existingIp?.avatar_image ?? null;
    if (avatarImage === null || avatarImage === '') {
      nextAvatarImage = null;
    } else if (typeof avatarImage === 'string') {
      const sanitized = sanitizeAvatarImage(avatarImage);
      if (sanitized) {
        nextAvatarImage = sanitized;
      }
    }

    if (ip !== 'unknown') {
      this.db
        .prepare(
          `INSERT INTO ip_profiles (ip, nickname, avatar_emoji, avatar_image, updated_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(ip) DO UPDATE SET
             nickname = excluded.nickname,
             avatar_emoji = excluded.avatar_emoji,
             avatar_image = excluded.avatar_image,
             updated_at = excluded.updated_at`
        )
        .run(ip, nickname, nextAvatar, nextAvatarImage, now);
    }

    if (options?.syncNameProfile !== false) {
      this.db
        .prepare(
          `INSERT INTO player_profiles (name, avatar_emoji, avatar_image, updated_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(name) DO UPDATE SET
             avatar_emoji = excluded.avatar_emoji,
             avatar_image = excluded.avatar_image,
             updated_at = excluded.updated_at`
        )
        .run(nickname, nextAvatar, nextAvatarImage, now);
    }

    this.notifyMutation();

    return {
      ip,
      nickname,
      avatarEmoji: nextAvatar,
      avatarImage: nextAvatarImage,
      history: this.getHistoryByName(nickname),
      dex: this.getPlayerDexProgress(nickname),
    };
  }

  /**
   * 对局结束时以 SQLite 事务结算成长积分并保存单局详情：
   * - 按开局人数及排名动态发放积分（破产淘汰者固定 0 分）；
   * - 真人玩家与 AI 均按昵称累计写入 player_leaderboard；
   * - 写入 match_history（包含每位玩家详细动物列表、资产与核心战报）及 match_participants 索引。
   */
  public recordGameResult(game: GameState, archivedHighlights?: string[]): number | null {
    if (game.phase !== 'GAME_OVER' || !game.rankings) return null;

    const playerById = new Map(game.players.map((p) => [p.id, p]));
    const finishedAt =
      typeof game.finishedAt === 'number' && Number.isFinite(game.finishedAt) && game.finishedAt > 0
        ? Math.round(game.finishedAt)
        : Date.now();
    if (!game.finishedAt) {
      game.finishedAt = finishedAt;
    }

    // DB 级幂等防重入：同一房间在同一结束时间戳已落库时直接返回既有 matchId，防止重复积分与双倍账本
    const existingMatch = this.db
      .prepare('SELECT id FROM match_history WHERE room_id = ? AND finished_at = ? LIMIT 1')
      .get(game.roomId, finishedAt) as { id: number } | undefined;
    if (existingMatch) {
      game.matchId = existingMatch.id;
      return existingMatch.id;
    }
    const startedAt =
      typeof game.startedAt === 'number' && Number.isFinite(game.startedAt) && game.startedAt > 0
        ? Math.min(Math.round(game.startedAt), finishedAt)
        : null;
    const durationMs = startedAt !== null ? Math.max(0, finishedAt - startedAt) : null;
    const now = finishedAt;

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
        winner_name, rankings_json, players_json, highlights_json, team_mode,
        started_at, duration_ms, finished_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertParticipant = this.db.prepare(`
      INSERT OR REPLACE INTO match_participants (
        match_id, player_name, rank, is_ai, score_earned,
        total_assets, animal_count, cash, is_winner, bankrupt, finished_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertLedger = this.db.prepare(`
      INSERT OR REPLACE INTO match_player_ledger (
        match_id, player_name, source,
        toll_paid_out, toll_received, duel_win, duel_loss,
        animal_spend, animal_income, animal_lost_power,
        eco_set_hits, word_bonus, other_cash_net
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertTimeline = this.db.prepare(`
      INSERT OR REPLACE INTO match_timeline (
        match_id, round, ts, kind, subject, assets, animals, extra
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const selectExistingDex = this.db.prepare(
      `SELECT name, collected_animals_json, won_riding_animals_json, achievements_json,
              red_duel_wins, loop_win_count, word_set_count, updated_at
       FROM player_dex_profiles WHERE name = ?`
    );
    const upsertDex = this.db.prepare(`
      INSERT INTO player_dex_profiles (
        name, collected_animals_json, won_riding_animals_json, achievements_json,
        red_duel_wins, loop_win_count, word_set_count, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(name) DO UPDATE SET
        collected_animals_json = excluded.collected_animals_json,
        won_riding_animals_json = excluded.won_riding_animals_json,
        achievements_json = excluded.achievements_json,
        red_duel_wins = excluded.red_duel_wins,
        loop_win_count = excluded.loop_win_count,
        word_set_count = excluded.word_set_count,
        updated_at = excluded.updated_at
    `);

    const ensureAvatarProfile = this.db.prepare(`
      INSERT INTO player_profiles (name, avatar_emoji, avatar_image, updated_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(name) DO UPDATE SET
        avatar_emoji = COALESCE(player_profiles.avatar_emoji, excluded.avatar_emoji),
        avatar_image = COALESCE(player_profiles.avatar_image, excluded.avatar_image)
    `);
    const detailedPlayers: MatchPlayerDetail[] = [];

    let recordedMatchId: number | null = null;

    this.runInTransaction(() => {
      for (const entry of game.rankings!) {
        const player = playerById.get(entry.playerId);
        const isAI = player ? player.isAI : Boolean(entry.isAI);
        entry.isAI = isAI;

        const name = entry.playerName.trim();
        if (!name) continue;

        const fallbackEmoji =
          entry.avatarEmoji || player?.avatarEmoji || (isAI ? resolveAnimalAvatarByName(name, '🤖') : null);
        const fallbackImg = sanitizeAvatarImage(player?.avatarImage) ?? null;
        if (fallbackEmoji || fallbackImg) {
          ensureAvatarProfile.run(name, fallbackEmoji, fallbackImg, now);
        }

        const isFixedTeam = game.config?.teamMode === 'fixed_2v2';
        const teamCount = isFixedTeam
          ? Math.max(2, new Set(game.rankings!.map((r) => r.teamId ?? r.playerId)).size)
          : game.players.length;
        const teamAllBankrupt =
          isFixedTeam && entry.teamId
            ? game.rankings!
                .filter((r) => r.teamId === entry.teamId)
                .every((r) => r.bankrupt && !r.isWinner)
            : entry.bankrupt;
        const scoreEarned =
          typeof entry.scoreEarned === 'number'
            ? entry.scoreEarned
            : isFixedTeam
              ? getTeamRankRewardScore(entry.rank, teamCount, teamAllBankrupt)
              : getRankRewardScore(entry.rank, game.players.length, entry.bankrupt);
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
        let ridingAnimalId: string | null = null;
        if (player?.ridingAnimalId) {
          const ridingOwned = player.animals.find((a) => a.instanceId === player.ridingAnimalId);
          if (ridingOwned) {
            ridingAnimalId = ridingOwned.animalId;
            try {
              ridingAnimalName = getAnimalDef(ridingOwned.animalId).name;
            } catch {
              ridingAnimalName = ridingOwned.animalId;
            }
          }
        }

        // 同步累计图鉴点亮动物集合与荣誉勋章（兼容历史战绩增量累加）
        const prevDex = selectExistingDex.get(name) as unknown as DexProfileRow | undefined;
        const collectedSet = new Set<string>(parseJsonList<string>(prevDex?.collected_animals_json));
        for (const owned of player?.animals ?? []) {
          if (owned.animalId) collectedSet.add(owned.animalId);
        }
        for (const acqId of player?.stats?.acquiredAnimalIds ?? []) {
          if (acqId) collectedSet.add(acqId);
        }
        const wonRidingSet = new Set<string>(parseJsonList<string>(prevDex?.won_riding_animals_json));
        if (entry.isWinner && ridingAnimalId) {
          wonRidingSet.add(ridingAnimalId);
        }
        const nextDuelWins = (prevDex?.red_duel_wins ?? 0) + (player?.stats?.redDuelWins ?? 0);
        const nextLoopWins =
          (prevDex?.loop_win_count ?? 0) + (entry.isWinner && player?.stats?.enteredDevilLoop ? 1 : 0);
        const nextWordSets = (prevDex?.word_set_count ?? 0) + (player?.completedWordSets ?? 0);
        const nextAchievements = computeUnlockedAchievements({
          firstCount: next1st,
          collectedCount: collectedSet.size,
          redDuelWins: nextDuelWins,
          loopWinCount: nextLoopWins,
          wordSetCount: nextWordSets,
          existing: parseJsonList<AchievementId>(prevDex?.achievements_json),
        });
        upsertDex.run(
          name,
          JSON.stringify(Array.from(collectedSet)),
          JSON.stringify(Array.from(wonRidingSet)),
          JSON.stringify(nextAchievements),
          nextDuelWins,
          nextLoopWins,
          nextWordSets,
          now
        );

        detailedPlayers.push({
          ...entry,
          ridingAnimalName,
          animals,
          completedWordSets: player?.completedWordSets ?? 0,
          jailFreeCards: player?.jailFreeCards ?? 0,
          aiPersonality: player?.aiPersonality,
        });
      }

      const matchTeamMode: 'ffa' | 'fixed_2v2' | 'boss_hunt' =
        game.config?.teamMode === 'fixed_2v2'
          ? 'fixed_2v2'
          : game.config?.teamMode === 'boss_hunt'
            ? 'boss_hunt'
            : 'ffa';
      const winnerName = game.rankings![0]?.playerName ?? null;
      const winAnimalCount =
        matchTeamMode === 'fixed_2v2'
          ? (game.config?.teamWinAnimalCount ?? 16)
          : matchTeamMode === 'boss_hunt'
            ? (game.bossHuntState?.animalGoal ?? 16)
            : (game.config?.winAnimalCount ?? 10);
      const highlights =
        archivedHighlights && archivedHighlights.length > 0
          ? archivedHighlights.slice(0, 1000)
          : (game.logs ?? []).slice(0, 1000).map((l) => `[第${l.round}轮] ${l.message}`);

      const res = insertMatch.run(
        game.roomId,
        game.round,
        winAnimalCount,
        detailedPlayers.length,
        winnerName,
        JSON.stringify(game.rankings),
        JSON.stringify(detailedPlayers),
        JSON.stringify(highlights),
        matchTeamMode,
        startedAt,
        durationMs,
        finishedAt
      );
      const matchId = Number(res.lastInsertRowid);
      recordedMatchId = matchId;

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

      // 汇总局内引擎账本：按 playerId 映射为 playerName，同名重名场景安全累加合并，缺失者补零行
      const ledgerByName = new Map<string, MatchPlayerLedger>();
      for (const dp of detailedPlayers) {
        const cleanName = dp.playerName.trim();
        if (!cleanName) continue;
        if (!ledgerByName.has(cleanName)) {
          ledgerByName.set(cleanName, createEmptyLedger('engine'));
        }
      }
      if (game.ledgerByPlayer) {
        for (const p of game.players) {
          const cleanName = p.name.trim();
          const rawLedger = game.ledgerByPlayer[p.id];
          if (!cleanName || !rawLedger) continue;
          const acc = ledgerByName.get(cleanName) ?? createEmptyLedger('engine');
          acc.tollPaidOut += rawLedger.tollPaidOut ?? 0;
          acc.tollReceived += rawLedger.tollReceived ?? 0;
          acc.duelWin += rawLedger.duelWin ?? 0;
          acc.duelLoss += rawLedger.duelLoss ?? 0;
          acc.animalSpend += rawLedger.animalSpend ?? 0;
          acc.animalIncome += rawLedger.animalIncome ?? 0;
          acc.animalLostPower += rawLedger.animalLostPower ?? 0;
          acc.ecoSetHits += rawLedger.ecoSetHits ?? 0;
          acc.wordBonus += rawLedger.wordBonus ?? 0;
          acc.otherCashNet += rawLedger.otherCashNet ?? 0;
          ledgerByName.set(cleanName, acc);
        }
      }
      for (const [playerName, l] of ledgerByName.entries()) {
        insertLedger.run(
          matchId,
          playerName,
          'engine',
          Math.round(l.tollPaidOut),
          Math.round(l.tollReceived),
          Math.round(l.duelWin),
          Math.round(l.duelLoss),
          Math.round(l.animalSpend),
          Math.round(l.animalIncome),
          Math.round(l.animalLostPower),
          Math.round(l.ecoSetHits),
          Math.round(l.wordBonus),
          Math.round(l.otherCashNet)
        );
      }

      for (const sample of game.timeline ?? []) {
        for (const subj of sample.subjects) {
          const extraStr =
            subj.extra && Object.keys(subj.extra).length > 0 ? JSON.stringify(subj.extra) : null;
          insertTimeline.run(
            matchId,
            sample.round,
            sample.ts,
            subj.kind,
            subj.subject,
            Math.round(subj.assets),
            Math.round(subj.animals),
            extraStr
          );
        }
      }
    });

    if (recordedMatchId !== null) {
      game.matchId = recordedMatchId;
    }
    this.notifyMutation();
    return recordedMatchId;
  }

  /** 查询按玩家名字累计的成长积分排行榜（支持筛选含AI/仅真人、时间段、对局模式与多种排序维度） */
  public getLeaderboard(
    limit = 50,
    filter: 'all' | 'human' = 'all',
    period: LeaderboardPeriod = 'all',
    sortBy: LeaderboardSortBy = 'score',
    nowMs = Date.now(),
    teamMode: LeaderboardTeamMode = 'all'
  ): PlayerHistoryRecord[] {
    const range = resolveLeaderboardTimeRange(period, nowMs);

    let records: PlayerHistoryRecord[];
    if (!range && teamMode === 'all') {
      const sql =
        filter === 'human'
          ? `SELECT
               pl.name, pl.is_ai, pl.total_score, pl.games_played,
               pl.first_count, pl.second_count, pl.third_count, pl.fourth_count,
               pl.last_score_gain, pl.updated_at,
               pp.avatar_emoji, pp.avatar_image
             FROM player_leaderboard pl
             LEFT JOIN player_profiles pp ON pp.name = pl.name
             WHERE pl.is_ai = 0`
          : `SELECT
               pl.name, pl.is_ai, pl.total_score, pl.games_played,
               pl.first_count, pl.second_count, pl.third_count, pl.fourth_count,
               pl.last_score_gain, pl.updated_at,
               pp.avatar_emoji, pp.avatar_image
             FROM player_leaderboard pl
             LEFT JOIN player_profiles pp ON pp.name = pl.name`;

      const rows = this.db.prepare(sql).all() as unknown as LeaderboardRow[];
      records = rows.map(rowToHistoryRecord);
    } else {
      const conditions: string[] = [];
      const params: Array<number | string> = [];
      if (range) {
        conditions.push('mp.finished_at >= ?');
        params.push(range.startMs);
        if (range.endMs !== null) {
          conditions.push('mp.finished_at < ?');
          params.push(range.endMs);
        }
      }
      if (filter === 'human') {
        conditions.push('mp.is_ai = 0');
      }
      if (teamMode !== 'all') {
        conditions.push('mh.team_mode = ?');
        params.push(teamMode);
      }
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      const sql = `
        SELECT
          mp.player_name AS name,
          MAX(mp.is_ai) AS is_ai,
          COALESCE(SUM(mp.score_earned), 0) AS total_score,
          COUNT(*) AS games_played,
          SUM(CASE WHEN mp.rank = 1 THEN 1 ELSE 0 END) AS first_count,
          SUM(CASE WHEN mp.rank = 2 THEN 1 ELSE 0 END) AS second_count,
          SUM(CASE WHEN mp.rank = 3 THEN 1 ELSE 0 END) AS third_count,
          SUM(CASE WHEN mp.rank = 4 THEN 1 ELSE 0 END) AS fourth_count,
          0 AS last_score_gain,
          MAX(mp.finished_at) AS updated_at,
          MAX(pp.avatar_emoji) AS avatar_emoji,
          MAX(pp.avatar_image) AS avatar_image
        FROM match_participants mp
        INNER JOIN match_history mh ON mh.id = mp.match_id
        LEFT JOIN player_profiles pp ON pp.name = mp.player_name
        ${whereClause}
        GROUP BY mp.player_name
      `;

      const rows = this.db.prepare(sql).all(...params) as unknown as LeaderboardRow[];
      records = rows.map(rowToHistoryRecord);
    }

    return sortLeaderboardRecords(records, sortBy).slice(0, Math.max(1, limit));
  }

  /** 根据玩家名字查询单项战绩 */
  public getHistoryByName(name: string): PlayerHistoryRecord | null {
    const clean = name.trim();
    if (!clean) return null;
    const row = this.db
      .prepare(
        `SELECT
           pl.name, pl.is_ai, pl.total_score, pl.games_played,
           pl.first_count, pl.second_count, pl.third_count, pl.fourth_count,
           pl.last_score_gain, pl.updated_at,
           pp.avatar_emoji, pp.avatar_image
         FROM player_leaderboard pl
         LEFT JOIN player_profiles pp ON pp.name = pl.name
         WHERE pl.name = ?`
      )
      .get(clean) as unknown as LeaderboardRow | undefined;

    return row ? rowToHistoryRecord(row) : null;
  }

  /** 查询某个玩家的汇总战绩及其参与的每一局游戏列表 */
  public getPlayerMatches(
    name: string,
    limit = 50
  ): { history: PlayerHistoryRecord | null; matches: PlayerMatchSummary[]; dex: PlayerDexProgress } {
    const clean = name.trim();
    if (!clean) {
      return { history: null, matches: [], dex: this.getPlayerDexProgress('') };
    }

    const history = this.getHistoryByName(clean);
    const rows = this.db
      .prepare(
        `SELECT
           mp.match_id,
           mh.room_id,
           mh.round_count,
           mh.player_count,
           mh.team_mode,
           mh.winner_name,
           mh.started_at,
           mh.duration_ms,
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
      teamMode: r.team_mode === 'fixed_2v2' ? 'fixed_2v2' : r.team_mode === 'boss_hunt' ? 'boss_hunt' : 'ffa',
      winnerName: r.winner_name,
      startedAt: r.started_at ?? null,
      finishedAt: r.finished_at,
      durationMs:
        r.duration_ms ??
        (r.started_at != null ? Math.max(0, r.finished_at - r.started_at) : null),
      rank: r.rank,
      isAI: Boolean(r.is_ai),
      scoreEarned: r.score_earned,
      totalAssets: r.total_assets,
      animalCount: r.animal_count,
      cash: r.cash,
      isWinner: Boolean(r.is_winner),
      bankrupt: Boolean(r.bankrupt),
    }));

    return {
      history,
      matches,
      dex: this.getPlayerDexProgress(clean),
    };
  }

  /** 查询指定玩家的图鉴点亮收集进度与荣誉勋章（若旧数据库尚未建表统计，自动从历史对局回填一次） */
  public getPlayerDexProgress(name: string): PlayerDexProgress {
    const clean = name.trim();
    const empty: PlayerDexProgress = {
      name: clean,
      collectedAnimalIds: [],
      wonRidingAnimalIds: [],
      achievements: [],
      redDuelWins: 0,
      loopWinCount: 0,
      wordSetCount: 0,
      updatedAt: 0,
    };
    if (!clean) return empty;

    const existing = this.db
      .prepare(
        `SELECT name, collected_animals_json, won_riding_animals_json, achievements_json,
                red_duel_wins, loop_win_count, word_set_count, updated_at
         FROM player_dex_profiles WHERE name = ?`
      )
      .get(clean) as unknown as DexProfileRow | undefined;

    if (existing) {
      return {
        name: existing.name,
        collectedAnimalIds: parseJsonList<string>(existing.collected_animals_json),
        wonRidingAnimalIds: parseJsonList<string>(existing.won_riding_animals_json),
        achievements: parseJsonList<AchievementId>(existing.achievements_json),
        redDuelWins: existing.red_duel_wins,
        loopWinCount: existing.loop_win_count,
        wordSetCount: existing.word_set_count,
        updatedAt: existing.updated_at,
      };
    }

    // 兼容历史旧局：从 match_participants 关联的 match_history.players_json 自动汇总点亮旧记录
    const historyRows = this.db
      .prepare(
        `SELECT mh.players_json, mh.finished_at
         FROM match_participants mp
         INNER JOIN match_history mh ON mh.id = mp.match_id
         WHERE mp.player_name = ?`
      )
      .all(clean) as Array<{ players_json: string | null; finished_at: number }>;

    if (historyRows.length === 0) {
      return empty;
    }

    const collectedSet = new Set<string>();
    const wonRidingSet = new Set<string>();
    let wordSetCount = 0;
    let latestTs = 0;
    for (const row of historyRows) {
      latestTs = Math.max(latestTs, row.finished_at ?? 0);
      if (!row.players_json) continue;
      try {
        const plist = JSON.parse(row.players_json) as MatchPlayerDetail[];
        const me = plist.find((p) => p.playerName.trim() === clean);
        if (!me) continue;
        for (const a of me.animals ?? []) {
          if (a.animalId) collectedSet.add(a.animalId);
        }
        wordSetCount += me.completedWordSets ?? 0;
        if (me.isWinner && me.ridingAnimalName) {
          const ridingMatch = (me.animals ?? []).find((a) => a.name === me.ridingAnimalName);
          if (ridingMatch?.animalId) wonRidingSet.add(ridingMatch.animalId);
        }
      } catch {
        // 忽略损坏的历史 JSON
      }
    }

    const hist = this.getHistoryByName(clean);
    const achievements = computeUnlockedAchievements({
      firstCount: hist?.firstCount ?? 0,
      collectedCount: collectedSet.size,
      redDuelWins: 0,
      loopWinCount: 0,
      wordSetCount,
    });
    const collectedAnimalIds = Array.from(collectedSet);
    const wonRidingAnimalIds = Array.from(wonRidingSet);
    const ts = latestTs || Date.now();
    this.db
      .prepare(
        `INSERT OR IGNORE INTO player_dex_profiles (
          name, collected_animals_json, won_riding_animals_json, achievements_json,
          red_duel_wins, loop_win_count, word_set_count, updated_at
        ) VALUES (?, ?, ?, ?, 0, 0, ?, ?)`
      )
      .run(
        clean,
        JSON.stringify(collectedAnimalIds),
        JSON.stringify(wonRidingAnimalIds),
        JSON.stringify(achievements),
        wordSetCount,
        ts
      );

    return {
      name: clean,
      collectedAnimalIds,
      wonRidingAnimalIds,
      achievements,
      redDuelWins: 0,
      loopWinCount: 0,
      wordSetCount,
      updatedAt: ts,
    };
  }

  /** 根据单局 ID 查询某一局的完整详细战报数据（战报摘录默认返回首屏 20 条，可配合 getMatchHighlights 分页加载） */
  public getMatchDetail(matchId: number, highlightsLimit = 20): MatchDetailRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, room_id, round_count, win_animal_count, player_count, team_mode, winner_name, rankings_json, players_json, highlights_json, started_at, duration_ms, finished_at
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

    let allHighlights: string[] = [];
    try {
      if (row.highlights_json) {
        const parsed = JSON.parse(row.highlights_json);
        if (Array.isArray(parsed)) {
          allHighlights = parsed as string[];
        }
      }
    } catch {
      allHighlights = [];
    }

    const safeLimit = Number.isFinite(highlightsLimit)
      ? Math.max(1, Math.min(200, Math.floor(highlightsLimit)))
      : 20;
    const highlights = allHighlights.slice(0, safeLimit);

    const playerNames = players.map((p) => p.playerName.trim()).filter(Boolean);
    const parsedResult = parseMatchHighlightsToLedger(allHighlights, playerNames);

    const ledgerRows = this.db
      .prepare(
        `SELECT player_name, source, toll_paid_out, toll_received, duel_win, duel_loss,
                animal_spend, animal_income, animal_lost_power, eco_set_hits, word_bonus, other_cash_net
         FROM match_player_ledger WHERE match_id = ?`
      )
      .all(matchId) as Array<{
      player_name: string;
      source: string;
      toll_paid_out: number;
      toll_received: number;
      duel_win: number;
      duel_loss: number;
      animal_spend: number;
      animal_income: number;
      animal_lost_power: number;
      eco_set_hits: number;
      word_bonus: number;
      other_cash_net: number;
    }>;

    let ledger: Record<string, MatchPlayerLedger>;
    if (ledgerRows.length > 0) {
      ledger = {};
      for (const lr of ledgerRows) {
        ledger[lr.player_name] = {
          source: lr.source === 'engine' ? 'engine' : 'parsed',
          tollPaidOut: lr.toll_paid_out ?? 0,
          tollReceived: lr.toll_received ?? 0,
          duelWin: lr.duel_win ?? 0,
          duelLoss: lr.duel_loss ?? 0,
          animalSpend: lr.animal_spend ?? 0,
          animalIncome: lr.animal_income ?? 0,
          animalLostPower: lr.animal_lost_power ?? 0,
          ecoSetHits: lr.eco_set_hits ?? 0,
          wordBonus: lr.word_bonus ?? 0,
          otherCashNet: lr.other_cash_net ?? 0,
        };
      }
    } else {
      ledger = parsedResult.ledgerByPlayer;
    }

    const matchTeamMode: 'ffa' | 'fixed_2v2' | 'boss_hunt' =
      row.team_mode === 'fixed_2v2'
        ? 'fixed_2v2'
        : row.team_mode === 'boss_hunt'
          ? 'boss_hunt'
          : 'ffa';

    const attribution = buildAttribution(
      players.map((p) => {
        const cleanName = p.playerName.trim();
        return {
          playerName: cleanName,
          ledger: ledger[cleanName] ?? createEmptyLedger('parsed'),
          rank: p.rank,
          isWinner: p.isWinner,
          teamId: p.teamId,
          factionRole: p.factionRole,
        };
      }),
      parsedResult.evidenceIndex,
      matchTeamMode
    );

    const timelineRows = this.db
      .prepare(
        `SELECT round, ts, kind, subject, assets, animals, extra
         FROM match_timeline WHERE match_id = ? ORDER BY round ASC, kind ASC, subject ASC`
      )
      .all(matchId) as Array<{
      round: number;
      ts: number;
      kind: string;
      subject: string;
      assets: number;
      animals: number;
      extra: string | null;
    }>;

    let timeline: TimelineSample[] | undefined;
    if (timelineRows.length > 0) {
      const byRound = new Map<number, TimelineSample>();
      for (const tr of timelineRows) {
        let sample = byRound.get(tr.round);
        if (!sample) {
          sample = { round: tr.round, ts: tr.ts, subjects: [] };
          byRound.set(tr.round, sample);
        }
        let parsedExtra: Record<string, number> | undefined;
        if (tr.extra) {
          try {
            const obj = JSON.parse(tr.extra);
            if (obj && typeof obj === 'object') parsedExtra = obj as Record<string, number>;
          } catch {
            // 忽略异常 JSON
          }
        }
        const subjectItem: TimelineSubjectSample = {
          kind:
            tr.kind === 'team' ? 'team' : tr.kind === 'faction' ? 'faction' : 'player',
          subject: tr.subject,
          assets: tr.assets,
          animals: tr.animals,
          ...(parsedExtra ? { extra: parsedExtra } : {}),
        };
        sample.subjects.push(subjectItem);
      }
      timeline = Array.from(byRound.values());
    }

    return {
      id: row.id,
      roomId: row.room_id,
      roundCount: row.round_count,
      winAnimalCount: row.win_animal_count,
      playerCount: row.player_count || players.length,
      teamMode: matchTeamMode,
      winnerName: row.winner_name,
      startedAt: row.started_at ?? null,
      finishedAt: row.finished_at,
      durationMs:
        row.duration_ms ??
        (row.started_at != null ? Math.max(0, row.finished_at - row.started_at) : null),
      players,
      highlights,
      highlightsTotal: allHighlights.length,
      hasMoreHighlights: allHighlights.length > highlights.length,
      ledger,
      attribution,
      ...(timeline ? { timeline } : {}),
    };
  }

  /** 分页查询某一局的战报摘录记录（支持按轮次 round 精确过滤） */
  public getMatchHighlights(
    matchId: number,
    offset = 0,
    limit = 20,
    round?: number
  ): MatchHighlightsPage | null {
    const row = this.db
      .prepare('SELECT id, highlights_json FROM match_history WHERE id = ?')
      .get(matchId) as unknown as { id: number; highlights_json: string | null } | undefined;

    if (!row) return null;

    let allHighlights: string[] = [];
    try {
      if (row.highlights_json) {
        const parsed = JSON.parse(row.highlights_json);
        if (Array.isArray(parsed)) {
          allHighlights = parsed as string[];
        }
      }
    } catch {
      allHighlights = [];
    }

    const validRound =
      typeof round === 'number' && Number.isInteger(round) && round > 0 ? round : null;
    const filtered =
      validRound !== null
        ? allHighlights.filter((line) => {
            const m = typeof line === 'string' ? line.match(/^\s*\[第\s*(\d+)\s*轮\]/) : null;
            return m ? Number(m[1]) === validRound : false;
          })
        : allHighlights;

    const safeOffset = Number.isFinite(offset) ? Math.max(0, Math.floor(offset)) : 0;
    const safeLimit = Number.isFinite(limit)
      ? Math.max(1, Math.min(100, Math.floor(limit)))
      : 20;
    const items = filtered.slice(safeOffset, safeOffset + safeLimit);

    return {
      matchId: row.id,
      items,
      total: filtered.length,
      offset: safeOffset,
      limit: safeLimit,
      hasMore: safeOffset + items.length < filtered.length,
      ...(validRound !== null ? { round: validRound } : {}),
    };
  }

  /** 查询最近完成的对局历史记录 */
  public getMatchHistory(limit = 20): Array<{
    id: number;
    roomId: string;
    roundCount: number;
    playerCount: number;
    teamMode: 'ffa' | 'fixed_2v2' | 'boss_hunt';
    winnerName: string | null;
    startedAt: number | null;
    finishedAt: number;
    durationMs: number | null;
  }> {
    const rows = this.db
      .prepare(
        `SELECT id, room_id, round_count, win_animal_count, player_count, team_mode, winner_name, rankings_json, players_json, highlights_json, started_at, duration_ms, finished_at
         FROM match_history ORDER BY finished_at DESC, id DESC LIMIT ?`
      )
      .all(limit) as unknown as MatchHistoryRow[];

    return rows.map((r) => ({
      id: r.id,
      roomId: r.room_id,
      roundCount: r.round_count,
      playerCount: r.player_count,
      teamMode: r.team_mode === 'fixed_2v2' ? 'fixed_2v2' : r.team_mode === 'boss_hunt' ? 'boss_hunt' : 'ffa',
      winnerName: r.winner_name,
      startedAt: r.started_at ?? null,
      finishedAt: r.finished_at,
      durationMs:
        r.duration_ms ??
        (r.started_at != null ? Math.max(0, r.finished_at - r.started_at) : null),
    }));
  }

  /** 在单事务内用最新活跃房间全量替换 active_rooms 表（用于优雅停服一次性刷盘），返回是否有表变更 */
  public replaceActiveRooms(
    records: PersistedActiveRoomRecord[],
    options?: { notify?: boolean }
  ): { saved: number; deleted: number; changed: boolean } {
    if (this.closed) {
      return { saved: 0, deleted: 0, changed: false };
    }
    const stmt = this.db.prepare(
      `INSERT INTO active_rooms (
         room_id, status, schema_version, room_state_json,
         reconnect_tokens_json, archived_logs_json, seq_cursor, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    let deleted = 0;
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const delRes = this.db.prepare('DELETE FROM active_rooms').run();
      deleted = Number(delRes.changes ?? 0);
      for (const record of records) {
        stmt.run(
          record.roomId,
          record.status,
          record.schemaVersion,
          record.roomStateJson,
          record.reconnectTokensJson,
          record.archivedLogsJson,
          record.seqCursor,
          record.updatedAt
        );
      }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
    const changed = deleted > 0 || records.length > 0;
    if (options?.notify && changed) {
      this.notifyMutation();
    }
    return {
      saved: records.length,
      deleted,
      changed,
    };
  }

  /** 删除指定活跃房间快照（终局、解散或空房销毁时调用） */
  public deleteActiveRoom(roomId: string, options?: { notify?: boolean }): void {
    if (this.closed) return;
    this.db.prepare('DELETE FROM active_rooms WHERE room_id = ?').run(roomId);
    if (options?.notify) {
      this.notifyMutation();
    }
  }

  /** 读取全部尚未清理的活跃房间快照 */
  public loadActiveRooms(): PersistedActiveRoomRecord[] {
    const rows = this.db
      .prepare(
        `SELECT room_id, status, schema_version, room_state_json,
                reconnect_tokens_json, archived_logs_json, seq_cursor, updated_at
         FROM active_rooms
         ORDER BY updated_at DESC`
      )
      .all() as unknown as Array<{
      room_id: string;
      status: string;
      schema_version: number;
      room_state_json: string;
      reconnect_tokens_json: string;
      archived_logs_json: string;
      seq_cursor: number;
      updated_at: number;
    }>;

    return rows.map((row) => ({
      roomId: row.room_id,
      status: row.status === 'playing' ? 'playing' : 'lobby',
      schemaVersion: row.schema_version,
      roomStateJson: row.room_state_json,
      reconnectTokensJson: row.reconnect_tokens_json,
      archivedLogsJson: row.archived_logs_json,
      seqCursor: row.seq_cursor,
      updatedAt: row.updated_at,
    }));
  }

  /** 清理过期或状态非法的活跃房间记录，返回删除数量 */
  public pruneStaleActiveRooms(
    playingMaxAgeMs: number,
    lobbyMaxAgeMs: number,
    nowMs = Date.now()
  ): number {
    const playingCutoff = nowMs - Math.max(0, playingMaxAgeMs);
    const lobbyCutoff = nowMs - Math.max(0, lobbyMaxAgeMs);
    const result = this.db
      .prepare(
        `DELETE FROM active_rooms
         WHERE (status = 'playing' AND updated_at < ?)
            OR (status = 'lobby' AND updated_at < ?)
            OR status NOT IN ('lobby', 'playing')`
      )
      .run(playingCutoff, lobbyCutoff);
    return Number(result.changes ?? 0);
  }

  /** 判断数据库连接是否已关闭 */
  public isClosed(): boolean {
    return this.closed;
  }

  /** 关闭 SQLite 数据库连接（用于测试清理或优雅停机） */
  public close(): void {
    if (this.closed) return;
    this.closed = true;
    this.db.close();
  }
}
