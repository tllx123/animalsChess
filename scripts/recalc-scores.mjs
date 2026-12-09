#!/usr/bin/env node
/**
 * 按当前积分规则重算历史对局的个人积分与个人总积分。
 *
 * 背景：终局积分规则曾多次调整（早期固定 10/5/2/1，后改为按人数动态表，
 * 并为固定组队 2v2 与魔王围猎补充独立积分表），历史库里已落盘的单局
 * 得分与累计总分不会自动跟随规则变化，需要本脚本回填。
 *
 * 规则来源：packages/shared/src/types.ts
 *   - RANK_SCORE_BY_PLAYERS     个人混战 / 限时积分赛按开局人数的名次分
 *   - TEAM_RANK_SCORE_BY_TEAMS  固定组队 2v2 按队伍数的每队名次分
 * 魔王围猎公式内联于 GameEngine.computeRankings（Boss 分 = min(8, 盟友数+3)，
 * 盟友胜方分 = min(6, 盟友数+1)，此处同步维护）。
 *
 * 用法：
 *   node --experimental-sqlite scripts/recalc-scores.mjs                 # 预演，仅打印差异
 *   node --experimental-sqlite scripts/recalc-scores.mjs --apply         # 落库（自动备份）
 *   node --experimental-sqlite scripts/recalc-scores.mjs --apply --db=path/to.db
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const dbArg = args.find((a) => a.startsWith('--db='));
const root = path.resolve(import.meta.dirname, '..');
const dbPath = dbArg ? path.resolve(dbArg.slice(5)) : path.join(root, 'apps/server/data/animals-chess.db');
const typesPath = path.join(root, 'packages/shared/src/types.ts');

/* ---------------- 从 types.ts 实时读取积分表 ---------------- */

function extractNumericArrayTable(source, constName) {
  const re = new RegExp(`export const ${constName}[^=]*=\\s*\\{([\\s\\S]*?)\\n\\};`);
  const m = source.match(re);
  if (!m) throw new Error(`未能在 types.ts 中定位 ${constName}`);
  const table = {};
  for (const line of m[1].split('\n')) {
    const hit = line.match(/(\d+)\s*:\s*\[([^\]]*)\]/);
    if (!hit) continue;
    table[Number(hit[1])] = hit[2]
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => Number(s));
  }
  return table;
}

const typesSrc = fs.readFileSync(typesPath, 'utf-8');
const RANK_SCORE_BY_PLAYERS = extractNumericArrayTable(typesSrc, 'RANK_SCORE_BY_PLAYERS');
const TEAM_RANK_SCORE_BY_TEAMS = extractNumericArrayTable(typesSrc, 'TEAM_RANK_SCORE_BY_TEAMS');

function rankRewardScore(rank, playerCount, bankrupt) {
  if (bankrupt || rank < 1) return 0;
  const clamped = Math.max(2, Math.min(8, Math.round(playerCount)));
  const arr = RANK_SCORE_BY_PLAYERS[clamped] ?? RANK_SCORE_BY_PLAYERS[8];
  return arr?.[rank - 1] ?? 0;
}

function teamRankRewardScore(teamRank, teamCount, allBankrupt) {
  if (allBankrupt || teamRank < 1) return 0;
  const clamped = Math.max(2, Math.min(4, Math.round(teamCount)));
  const arr = TEAM_RANK_SCORE_BY_TEAMS[clamped] ?? TEAM_RANK_SCORE_BY_TEAMS[4];
  return arr?.[teamRank - 1] ?? 0;
}

/* ---------------- 单局重算 ---------------- */

function computeMatchScores(match) {
  const players = JSON.parse(match.players_json || match.rankings_json || '[]');
  if (!Array.isArray(players) || players.length === 0) return { players, scores: new Map() };

  const scores = new Map(); // playerName -> 新积分

  if (match.team_mode === 'boss_hunt') {
    const allies = players.filter((p) => p.factionRole === 'alliance');
    const boss = players.find((p) => p.factionRole === 'boss');
    const allianceCount = Math.max(2, allies.length);
    const bossScore = Math.min(8, allianceCount + 3);
    const allyWinScore = Math.min(6, allianceCount + 1);
    const bossWon = Boolean(boss && boss.isWinner);
    for (const p of players) {
      if (p.factionRole === 'boss') {
        scores.set(p.playerName.trim(), bossWon ? bossScore : 0);
      } else if (bossWon) {
        scores.set(p.playerName.trim(), 0);
      } else {
        scores.set(p.playerName.trim(), p.bankrupt ? 1 : allyWinScore);
      }
    }
    return { players, scores };
  }

  if (match.team_mode === 'fixed_2v2') {
    const teams = new Map();
    for (const p of players) {
      const tid = p.teamId ?? 'red';
      if (!teams.has(tid)) teams.set(tid, { members: [], minRank: Infinity });
      const bucket = teams.get(tid);
      bucket.members.push(p);
      bucket.minRank = Math.min(bucket.minRank, p.rank);
    }
    const teamCount = teams.size;
    for (const [, bucket] of teams) {
      const allBankrupt = bucket.members.every((p) => p.bankrupt) &&
        !bucket.members.some((p) => p.isWinner);
      const score = teamRankRewardScore(bucket.minRank, teamCount, allBankrupt);
      for (const p of bucket.members) scores.set(p.playerName.trim(), score);
    }
    return { players, scores };
  }

  // ffa / 限时回合积分赛：按开局人数与个人名次
  const playerCount = players.length;
  for (const p of players) {
    scores.set(p.playerName.trim(), rankRewardScore(p.rank, playerCount, Boolean(p.bankrupt)));
  }
  return { players, scores };
}

/* ---------------- 主流程 ---------------- */

const db = new DatabaseSync(dbPath, { timeout: 8000 });

const matches = db
  .prepare(
    `SELECT id, room_id, team_mode, player_count, players_json, rankings_json, finished_at
     FROM match_history ORDER BY finished_at ASC, id ASC`
  )
  .all();

const participantStmt = db.prepare(
  'SELECT match_id, player_name, rank, score_earned, is_ai, is_winner, bankrupt, finished_at FROM match_participants'
);
const participants = participantStmt.all();
const partIndex = new Map();
for (const p of participants) partIndex.set(`${p.match_id}::${p.player_name}`, p);

console.log(`数据库：${dbPath}`);
console.log(`规则来源：${typesPath}`);
console.log(`个人名次表：${JSON.stringify(RANK_SCORE_BY_PLAYERS)}`);
console.log(`组队名次表：${JSON.stringify(TEAM_RANK_SCORE_BY_TEAMS)}`);
console.log(`对局数：${matches.length}，参与记录：${participants.length}\n`);

// 1) 逐局重算
const perMatch = [];
const runningTotal = new Map(); // 按时间顺序累计总分
const playerAgg = new Map(); // name -> { total, games, r1..r4, lastScore, lastTs, isAI }
let scoreChanges = 0;
const changeRows = [];

for (const m of matches) {
  const { players, scores } = computeMatchScores(m);
  const newScores = [];
  for (const p of players) {
    const name = p.playerName.trim();
    const newScore = scores.get(name) ?? 0;
    const oldScore = typeof p.scoreEarned === 'number' ? p.scoreEarned : 0;
    if (newScore !== oldScore) {
      scoreChanges++;
      changeRows.push({
        局: m.id,
        模式: m.team_mode,
        玩家: name,
        名次: p.rank,
        破产: p.bankrupt ? 'Y' : '',
        原积分: oldScore,
        新积分: newScore,
        差值: newScore - oldScore,
      });
    }
    newScores.push({ player: p, name, newScore });

    const prevTotal = runningTotal.get(name) ?? 0;
    runningTotal.set(name, prevTotal + newScore);

    if (!playerAgg.has(name)) {
      playerAgg.set(name, {
        total: 0,
        games: 0,
        r1: 0,
        r2: 0,
        r3: 0,
        r4: 0,
        lastScore: 0,
        lastTs: 0,
        isAI: Boolean(p.isAI),
      });
    }
    const agg = playerAgg.get(name);
    agg.total += newScore;
    agg.games += 1;
    if (p.rank === 1) agg.r1 += 1;
    else if (p.rank === 2) agg.r2 += 1;
    else if (p.rank === 3) agg.r3 += 1;
    else if (p.rank === 4) agg.r4 += 1;
    // 时间升序遍历，最后一个即最近一局
    agg.lastScore = newScore;
    agg.lastTs = m.finished_at;
  }
  perMatch.push({ match: m, newScores, totalAfter: new Map(runningTotal) });
}

// 2) 旧总分对比
const oldLb = new Map();
for (const row of db.prepare('SELECT name, is_ai, total_score, games_played, first_count, second_count, third_count, fourth_count, last_score_gain FROM player_leaderboard').all()) {
  oldLb.set(row.name, row);
}

const totalRows = [];
for (const [name, agg] of [...playerAgg.entries()].sort((a, b) => b[1].total - a[1].total)) {
  const old = oldLb.get(name);
  totalRows.push({
    玩家: name,
    AI: agg.isAI ? 'Y' : '',
    原总分: old?.total_score ?? null,
    新总分: agg.total,
    差值: (old?.total_score ?? 0) - agg.total === 0 ? '' : agg.total - (old?.total_score ?? 0),
    原场次: old?.games_played ?? null,
    新场次: agg.games,
  });
}
const orphanLb = [...oldLb.keys()].filter((n) => !playerAgg.has(n));

console.log(`单局积分发生变化的记录数：${scoreChanges}`);
if (changeRows.length) console.table(changeRows);
console.log('\n个人总积分对比：');
console.table(totalRows);
if (orphanLb.length) console.log('⚠️ 排行榜中无对局记录、将保持原样的玩家：', orphanLb.join(', '));

if (!APPLY) {
  console.log('\n[预演模式] 未写入任何数据。确认无误后加 --apply 落库。');
  db.close();
  process.exit(0);
}

/* ---------------- 落库 ---------------- */

const backupPath = `${dbPath}.bak-${new Date().toISOString().replace(/[:.]/g, '-')}`;
fs.copyFileSync(dbPath, backupPath);
for (const suffix of ['-wal', '-shm']) {
  if (fs.existsSync(dbPath + suffix)) fs.copyFileSync(dbPath + suffix, backupPath + suffix);
}
console.log(`\n已备份数据库到：${backupPath}`);

const updParticipant = db.prepare(
  'UPDATE match_participants SET score_earned = ? WHERE match_id = ? AND player_name = ?'
);
const updMatch = db.prepare('UPDATE match_history SET players_json = ?, rankings_json = ? WHERE id = ?');
const updLb = db.prepare(
  `INSERT INTO player_leaderboard (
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
     updated_at = excluded.updated_at`
);

db.exec('BEGIN IMMEDIATE');
try {
  for (const { match, newScores, totalAfter } of perMatch) {
    // match_history.players_json：回填单局得分与当时累计总分
    const newPlayers = newScores.map(({ player, name, newScore }) => ({
      ...player,
      scoreEarned: newScore,
      totalScore: totalAfter.get(name) ?? newScore,
    }));

    // rankings_json：原地只同步得分字段，其余字段与顺序保持原样
    let newRankings = newPlayers;
    try {
      const parsed = JSON.parse(match.rankings_json || '[]');
      if (Array.isArray(parsed) && parsed.length > 0) {
        const byId = new Map(newPlayers.map((p) => [p.playerId, p]));
        const byName = new Map(newPlayers.map((p) => [p.playerName.trim(), p]));
        newRankings = parsed.map((entry) => {
          const src = byId.get(entry.playerId) ?? byName.get(String(entry.playerName ?? '').trim());
          if (!src) return entry;
          return { ...entry, scoreEarned: src.scoreEarned, totalScore: src.totalScore };
        });
      }
    } catch {
      // rankings_json 解析失败时退回用 players_json 结构近似还原
      newRankings = newPlayers.map((p) => {
        const clone = { ...p };
        delete clone.ridingAnimalName;
        delete clone.animals;
        delete clone.completedWordSets;
        delete clone.jailFreeCards;
        delete clone.aiPersonality;
        return clone;
      });
    }

    updMatch.run(JSON.stringify(newPlayers), JSON.stringify(newRankings), match.id);

    for (const { name, newScore } of newScores) {
      if (!partIndex.has(`${match.id}::${name}`)) {
        console.warn(`⚠️ match ${match.id} 缺少参与者行：${name}`);
        continue;
      }
      updParticipant.run(newScore, match.id, name);
    }
  }

  for (const [name, agg] of playerAgg) {
    const old = oldLb.get(name);
    updLb.run(
      name,
      old?.is_ai ?? (agg.isAI ? 1 : 0),
      agg.total,
      agg.games,
      agg.r1,
      agg.r2,
      agg.r3,
      agg.r4,
      agg.lastScore,
      agg.lastTs
    );
  }

  db.exec('COMMIT');
  console.log('✅ 已写入：match_participants / match_history / player_leaderboard');
} catch (err) {
  db.exec('ROLLBACK');
  console.error('❌ 写入失败，已回滚：', err);
  db.close();
  process.exit(1);
}

// 3) 落库后复核
const verify = db
  .prepare(
    `SELECT pl.name, pl.total_score, pl.games_played,
            COALESCE(SUM(mp.score_earned), 0) AS sum_participant
     FROM player_leaderboard pl
     LEFT JOIN match_participants mp ON mp.player_name = pl.name
     GROUP BY pl.name
     ORDER BY pl.total_score DESC`
  )
  .all();
const mismatch = verify.filter((r) => r.total_score !== r.sum_participant);
console.log('\n落库后复核（排行榜总分 vs 单局积分合计）：');
console.table(verify.map((r) => ({ 玩家: r.name, 总分: r.total_score, 单局合计: r.sum_participant, 一致: r.total_score === r.sum_participant ? '✓' : '✗' })));
console.log(mismatch.length === 0 ? '✅ 全部一致' : `❌ ${mismatch.length} 条不一致`);

db.close();
