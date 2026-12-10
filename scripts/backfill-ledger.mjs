#!/usr/bin/env node
/**
 * 回填历史对局的战报解析账本（match_player_ledger，source='parsed'）。
 *
 * 规则来源：apps/server/src/storage/ledgerParser.ts & packages/shared/dist/index.js
 *
 * 用法：
 *   node --experimental-sqlite scripts/backfill-ledger.mjs            # 预演，仅打印解析结果与对账
 *   node --experimental-sqlite scripts/backfill-ledger.mjs --apply    # 落库（自动备份 + wal_checkpoint）
 *   node --experimental-sqlite scripts/backfill-ledger.mjs --apply --db=path/to.db
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ANIMALS } from '../packages/shared/dist/index.js';

const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const dbArg = args.find((a) => a.startsWith('--db='));
const root = path.resolve(import.meta.dirname, '..');
const dbPath = dbArg
  ? path.resolve(dbArg.slice(5))
  : path.join(root, 'apps/server/data/animals-chess.db');

const ANIMAL_BY_NAME = new Map(ANIMALS.map((a) => [a.name, a]));
const ROUND_PREFIX_RE = /^\s*\[第\s*(\d+)\s*轮\]\s*/;
const NORMAL_TOLL_RE = /^(.+?)\s+踏入\s+(.+?)\s+的【(.+?)】，支付防守费\s+(\d+)\s+金币/;
const FATE_BOND_TOLL_RE =
  /^🤝?\s*(.+?)\s+踏入\s+(.+?)\s+的【(.+?)】（过路费\s+\d+），与契约搭档\s+(.+?)\s+一人一半（(\d+)\s*\/\s*(\d+)）/;
const BUY_ANIMAL_RE = /^(.+?)\s+花费\s+(\d+)\s+金币.*?购得【(.+?)】/;
const SWAP_MOUNT_RE = /用【(.+?)】强行掉包换走了\s+(.+?)\s+的骑行神兽【(.+?)】/;

function createEmptyParsedLedger() {
  return {
    source: 'parsed',
    tollPaidOut: 0,
    tollReceived: 0,
    duelWin: 0,
    duelLoss: 0,
    animalSpend: 0,
    animalIncome: 0,
    animalLostPower: 0,
    ecoSetHits: 0,
    wordBonus: 0,
    otherCashNet: 0,
  };
}

function resolveMatchedPlayerName(rawSegment, sortedNames) {
  const cleaned = rawSegment.trim();
  if (!cleaned) return null;
  for (const name of sortedNames) {
    if (cleaned === name || cleaned.endsWith(` ${name}`) || cleaned.endsWith(name)) {
      return name;
    }
  }
  return null;
}

function parseHighlights(highlights, playerNames) {
  const sortedNames = Array.from(
    new Set(playerNames.map((n) => n.trim()).filter(Boolean))
  ).sort((a, b) => b.length - a.length);

  const ledgerByPlayer = {};
  for (const name of sortedNames) {
    ledgerByPlayer[name] = createEmptyParsedLedger();
  }

  for (const rawLine of highlights) {
    if (typeof rawLine !== 'string' || !rawLine.trim()) continue;
    try {
      const body = rawLine.replace(ROUND_PREFIX_RE, '').trim();
      if (!body) continue;

      const normalToll = body.match(NORMAL_TOLL_RE);
      if (normalToll) {
        const payer = resolveMatchedPlayerName(normalToll[1], sortedNames);
        const owner = resolveMatchedPlayerName(normalToll[2], sortedNames);
        const amount = Number(normalToll[4]);
        if (Number.isFinite(amount) && amount > 0) {
          if (payer && ledgerByPlayer[payer]) ledgerByPlayer[payer].tollPaidOut += amount;
          if (owner && ledgerByPlayer[owner]) ledgerByPlayer[owner].tollReceived += amount;
        }
        continue;
      }

      if (!body.includes('进入抵债')) {
        const bondToll = body.match(FATE_BOND_TOLL_RE);
        if (bondToll) {
          const payer = resolveMatchedPlayerName(bondToll[1], sortedNames);
          const owner = resolveMatchedPlayerName(bondToll[2], sortedNames);
          const partner = resolveMatchedPlayerName(bondToll[4], sortedNames);
          const myShare = Number(bondToll[5]);
          const partnerShare = Number(bondToll[6]);
          const validMy = Number.isFinite(myShare) && myShare > 0 ? myShare : 0;
          const validPartner = Number.isFinite(partnerShare) && partnerShare > 0 ? partnerShare : 0;
          const totalPaid = validMy + validPartner;
          if (totalPaid > 0) {
            if (payer && validMy > 0 && ledgerByPlayer[payer]) {
              ledgerByPlayer[payer].tollPaidOut += validMy;
            }
            if (partner && validPartner > 0 && ledgerByPlayer[partner]) {
              ledgerByPlayer[partner].tollPaidOut += validPartner;
            }
            if (owner && ledgerByPlayer[owner]) {
              ledgerByPlayer[owner].tollReceived += totalPaid;
            }
          }
          continue;
        }
      }

      const buyMatch = body.match(BUY_ANIMAL_RE);
      if (buyMatch) {
        const buyer = resolveMatchedPlayerName(buyMatch[1], sortedNames);
        const amount = Number(buyMatch[2]);
        const targetName = buyMatch[3].trim();
        if (
          buyer &&
          ledgerByPlayer[buyer] &&
          targetName !== '出狱券' &&
          ANIMAL_BY_NAME.has(targetName) &&
          Number.isFinite(amount) &&
          amount > 0
        ) {
          ledgerByPlayer[buyer].animalSpend += amount;
        }
        continue;
      }

      const swapMatch = body.match(SWAP_MOUNT_RE);
      if (swapMatch) {
        const gained = ANIMAL_BY_NAME.get(swapMatch[1].trim());
        const victim = resolveMatchedPlayerName(swapMatch[2], sortedNames);
        const lost = ANIMAL_BY_NAME.get(swapMatch[3].trim());
        if (victim && ledgerByPlayer[victim] && gained && lost) {
          const netLoss = Math.max(0, lost.attack - gained.attack);
          if (netLoss > 0) ledgerByPlayer[victim].animalLostPower += netLoss;
        }
      }
    } catch {
      // 忽略单行解析错误
    }
  }

  return ledgerByPlayer;
}

if (!fs.existsSync(dbPath)) {
  console.error(`❌ 数据库不存在：${dbPath}`);
  process.exit(1);
}

const db = new DatabaseSync(dbPath, { timeout: 8000 });
db.exec(`
  PRAGMA foreign_keys = ON;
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
`);

const existingMatchIds = new Set(
  db.prepare('SELECT DISTINCT match_id FROM match_player_ledger').all().map((r) => r.match_id)
);

const allMatches = db
  .prepare(
    `SELECT id, room_id, team_mode, round_count, player_count, players_json, rankings_json, highlights_json
     FROM match_history ORDER BY id ASC`
  )
  .all();

const pendingMatches = allMatches.filter((m) => !existingMatchIds.has(m.id));
console.log(`数据库：${dbPath}`);
console.log(`总对局数：${allMatches.length}，已有账本：${existingMatchIds.size}，待回填：${pendingMatches.length}\n`);

let sumPaidOut = 0;
let sumReceived = 0;
let sumSpend = 0;
let sumLostPower = 0;
let totalRowsToInsert = 0;
const parsedPlan = [];
const perMatchPreview = [];

for (const m of pendingMatches) {
  let players = [];
  try {
    players = JSON.parse(m.players_json || m.rankings_json || '[]');
  } catch {
    players = [];
  }
  let highlights = [];
  try {
    highlights = m.highlights_json ? JSON.parse(m.highlights_json) : [];
    if (!Array.isArray(highlights)) highlights = [];
  } catch {
    highlights = [];
  }
  const playerNames = Array.isArray(players)
    ? players.map((p) => String(p.playerName ?? '').trim()).filter(Boolean)
    : [];
  const ledgerMap = parseHighlights(highlights, playerNames);

  let mPaid = 0;
  let mRecv = 0;
  let mSpend = 0;
  for (const [name, l] of Object.entries(ledgerMap)) {
    mPaid += l.tollPaidOut;
    mRecv += l.tollReceived;
    mSpend += l.animalSpend;
    sumLostPower += l.animalLostPower;
    totalRowsToInsert += 1;
    parsedPlan.push({ matchId: m.id, playerName: name, ledger: l });
  }
  sumPaidOut += mPaid;
  sumReceived += mRecv;
  sumSpend += mSpend;
  perMatchPreview.push({
    局ID: m.id,
    模式: m.team_mode,
    轮数: m.round_count,
    人数: Object.keys(ledgerMap).length,
    实付合计: mPaid,
    实收合计: mRecv,
    买兽合计: mSpend,
    差额: mPaid - mRecv,
  });
}

if (perMatchPreview.length > 0) {
  console.table(perMatchPreview);
}

const diff = Math.abs(sumPaidOut - sumReceived);
const diffPct = sumPaidOut > 0 ? ((diff / sumPaidOut) * 100).toFixed(2) : '0.00';
console.log(
  `\n对账汇总：预计写入 ${totalRowsToInsert} 条 | Σ toll_paid_out = ${sumPaidOut} | Σ toll_received = ${sumReceived} | 差额 = ${diff} (${diffPct}%) | Σ animal_spend = ${sumSpend} | Σ animal_lost_power = ${sumLostPower}`
);

if (!APPLY) {
  console.log('\n[预演模式] 未写入任何数据。确认无误后加 --apply 落库。');
  db.close();
  process.exit(0);
}

if (parsedPlan.length === 0) {
  console.log('\n无待回填记录，跳过写库。');
  db.close();
  process.exit(0);
}

const backupPath = `${dbPath}.bak-${new Date().toISOString().replace(/[:.]/g, '-')}`;
fs.copyFileSync(dbPath, backupPath);
for (const suffix of ['-wal', '-shm']) {
  if (fs.existsSync(dbPath + suffix)) fs.copyFileSync(dbPath + suffix, backupPath + suffix);
}
console.log(`\n已备份数据库到：${backupPath}`);

const insertStmt = db.prepare(`
  INSERT OR IGNORE INTO match_player_ledger (
    match_id, player_name, source,
    toll_paid_out, toll_received, duel_win, duel_loss,
    animal_spend, animal_income, animal_lost_power,
    eco_set_hits, word_bonus, other_cash_net
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

db.exec('BEGIN IMMEDIATE');
try {
  for (const row of parsedPlan) {
    const l = row.ledger;
    insertStmt.run(
      row.matchId,
      row.playerName,
      'parsed',
      l.tollPaidOut,
      l.tollReceived,
      l.duelWin,
      l.duelLoss,
      l.animalSpend,
      l.animalIncome,
      l.animalLostPower,
      l.ecoSetHits,
      l.wordBonus,
      l.otherCashNet
    );
  }
  db.exec('COMMIT');
  db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  const check = db
    .prepare(
      'SELECT COUNT(*) AS cnt, COALESCE(SUM(toll_paid_out), 0) AS paid, COALESCE(SUM(toll_received), 0) AS recv FROM match_player_ledger'
    )
    .get();
  console.log(`✅ 回填完成！当前 match_player_ledger 总行数=${check.cnt}, Σ paid=${check.paid}, Σ recv=${check.recv}`);
} catch (err) {
  db.exec('ROLLBACK');
  console.error('❌ 回填失败，已回滚：', err);
  db.close();
  process.exit(1);
}

db.close();
