import type {
  LedgerFactor,
  MatchAttribution,
  MatchPlayerLedger,
} from '@animal-monopoly/shared';

export interface AttributionPlayerInput {
  playerName: string;
  ledger: MatchPlayerLedger;
  rank: number;
  isWinner?: boolean;
  teamId?: string;
  factionRole?: 'boss' | 'alliance';
}

type AttributableFactor = Exclude<LedgerFactor, 'otherCashNet'>;

const ALL_ENGINE_FACTORS: readonly AttributableFactor[] = [
  'tollPaidOut',
  'tollReceived',
  'duelWin',
  'duelLoss',
  'animalSpend',
  'animalIncome',
  'animalLostPower',
  'ecoSetHits',
  'wordBonus',
];

const PARSED_FACTORS: readonly AttributableFactor[] = [
  'tollPaidOut',
  'tollReceived',
  'animalSpend',
  'animalLostPower',
];

interface FactorMeta {
  /** 1=越高越好，-1=越低越好 */
  sign: 1 | -1;
  positiveSummary: string;
  negativeSummary: string;
  formatPositive: (val: number, ctx: { rankLabel?: string; shareNote?: string; diffAbs: number }) => string;
  formatNegative: (val: number, ctx: { rankLabel?: string; shareNote?: string; diffAbs: number }) => string;
}

const FACTOR_META: Record<AttributableFactor, FactorMeta> = {
  tollPaidOut: {
    sign: -1,
    positiveSummary: '行进避险极佳，几乎未向对手缴纳高额防守费',
    negativeSummary: '你的失血主要来自踩中对手高额防守费',
    formatPositive: (v, c) =>
      v === 0
        ? `防守避险极佳：全场 0 防守费支出${c.shareNote ?? ''}`
        : `防守费控制出色：实付 ${v} 金币${c.rankLabel ?? ''}${c.shareNote ?? ''}`,
    formatNegative: (v, c) =>
      `最大失血：向对手实付防守费 ${v} 金币${c.rankLabel ?? ''}${c.shareNote ?? ''}`,
  },
  tollReceived: {
    sign: 1,
    positiveSummary: '领地卡位高效，高流量防守费收租滚起雪球',
    negativeSummary: '你的动物缺少高流量收租点，被动收入偏低',
    formatPositive: (v, c) =>
      `领地收租强势：向对手实收防守费 ${v} 金币${c.rankLabel ?? ''}${c.shareNote ?? ''}`,
    formatNegative: (v, c) =>
      v === 0
        ? `收租缺口：本局未从对手处收到过路费${c.shareNote ?? ''}`
        : `收租偏少：实收防守费 ${v} 金币（比基准少 ${c.diffAbs}）${c.shareNote ?? ''}`,
  },
  duelWin: {
    sign: 1,
    positiveSummary: '红星决斗频频捷报，通过以战养战拉开节奏',
    negativeSummary: '决斗进攻主动性不足，缺少擂台夺兽推进',
    formatPositive: (v, c) =>
      `擂台克敌：赢下 ${v} 场红星/组队决斗${c.rankLabel ?? ''}${c.shareNote ?? ''}`,
    formatNegative: (v, c) =>
      `进攻推力不足：仅赢下 ${v} 场决斗（比基准少 ${c.diffAbs} 场）${c.shareNote ?? ''}`,
  },
  duelLoss: {
    sign: -1,
    positiveSummary: '擂台风险把控稳健，未在决斗中交出关键战力',
    negativeSummary: '决斗战败过多，导致节奏与坐骑战力受挫',
    formatPositive: (v, c) =>
      v === 0
        ? `擂台不败金身：决斗 0 败场${c.shareNote ?? ''}`
        : `决斗战损可控：仅负 ${v} 场${c.shareNote ?? ''}`,
    formatNegative: (v, c) =>
      `决斗受挫：战败 ${v} 场${c.rankLabel ?? ''}（比基准多败 ${c.diffAbs} 场）${c.shareNote ?? ''}`,
  },
  animalSpend: {
    sign: 1,
    positiveSummary: '资金周转果断高效，迅速将现金转化为动物领地',
    negativeSummary: '你的资产周转偏慢，投入购兽扩展领地不足',
    formatPositive: (v, c) =>
      `扩张果断：累计投入 ${v} 金币购得动物${c.rankLabel ?? ''}${c.shareNote ?? ''}`,
    formatNegative: (v, c) =>
      `扩张偏慢：购兽仅投入 ${v} 金币（比基准少 ${c.diffAbs}）${c.shareNote ?? ''}`,
  },
  animalIncome: {
    sign: 1,
    positiveSummary: '灵活变现与赔款回血，及时保住资金链',
    negativeSummary: '缺乏动物变现或反制赔款回流现金',
    formatPositive: (v, c) =>
      `资产回流：通过变卖或强夺赔款入账 ${v} 金币${c.shareNote ?? ''}`,
    formatNegative: (v, c) =>
      `现金回流较少：变现与强夺赔款 ${v} 金币（比基准少 ${c.diffAbs}）${c.shareNote ?? ''}`,
  },
  animalLostPower: {
    sign: -1,
    positiveSummary: '核心坐骑与高战力领地保存完好，未遭致命掠夺',
    negativeSummary: '隐形失血严重：高战力动物被决斗夺走或策略卡偷换',
    formatPositive: (v, c) =>
      v === 0
        ? `核心战力零折损：未丢失任何坐骑或动物战力${c.shareNote ?? ''}`
        : `战损较轻：仅损失 ${v} 点动物战力${c.shareNote ?? ''}`,
    formatNegative: (v, c) =>
      `隐形损失：因决斗/掉包/夺取失去 ${v} 点动物战力${c.rankLabel ?? ''}${c.shareNote ?? ''}`,
  },
  ecoSetHits: {
    sign: 1,
    positiveSummary: '生态套装协同成型，多次触发额外过路费加租',
    negativeSummary: '未充分利用同生态套装羁绊放大过路费收益',
    formatPositive: (v, c) =>
      `生态协同奏效：生态套装加租触发 ${v} 次${c.shareNote ?? ''}`,
    formatNegative: (v, c) =>
      `生态加租偏少：生态套装触发 ${v} 次（比基准少 ${c.diffAbs} 次）${c.shareNote ?? ''}`,
  },
  wordBonus: {
    sign: 1,
    positiveSummary: '积极凑齐字牌成组，靠额外奖金反哺扩张节奏',
    negativeSummary: '字牌成组收益较少，缺少奇遇外快支撑',
    formatPositive: (v, c) =>
      `字牌外快丰厚：累计兑奖 ${v} 金币${c.shareNote ?? ''}`,
    formatNegative: (v, c) =>
      `字牌兑奖落后：仅入账 ${v} 金币（比基准少 ${c.diffAbs}）${c.shareNote ?? ''}`,
  },
};

const SUMMARY_TEMPLATES = {
  championStrongToll: '防守反击收租稳健，过路费净流领跑全场',
  championLowToll: '行进避险控制极佳，几乎未向对手缴纳防守费',
  highTollDrain: '本局失血主要来自踩中对手高额防守费',
  balancedToll: '过路费收支大体相抵，胜负主要取决于买兽节奏与决斗',
  zeroToll: '本局未发生过路费资金往来',
  bossWinStrong: '大魔王守擂稳固且收租压制力强，成功掌控全场节奏',
  bossLossDrain: '大魔王在多线破甲与赔付下失血过多，未能守住压制优势',
  fallbackEven: '本局各项核心指标与基准接近，胜负取决于关键轮次运气与站位',
} as const;

/** P1 过路费净流归因纯函数（保持对外兼容） */
export function buildTollAttribution(
  players: Array<{ playerName: string; ledger: MatchPlayerLedger; rank: number }>,
  evidenceIndex: Map<string, string[]>
): MatchAttribution[] {
  if (players.length === 0) return [];

  const sortedByPaidDesc = [...players].sort((a, b) => b.ledger.tollPaidOut - a.ledger.tollPaidOut);
  const paidRankByName = new Map<string, number>();
  sortedByPaidDesc.forEach((p, idx) => {
    const prev = idx > 0 ? sortedByPaidDesc[idx - 1] : null;
    const rank =
      prev && prev.ledger.tollPaidOut === p.ledger.tollPaidOut
        ? (paidRankByName.get(prev.playerName) ?? idx + 1)
        : idx + 1;
    paidRankByName.set(p.playerName, rank);
  });

  const sortedByRecvDesc = [...players].sort(
    (a, b) => b.ledger.tollReceived - a.ledger.tollReceived
  );
  const recvRankByName = new Map<string, number>();
  sortedByRecvDesc.forEach((p, idx) => {
    const prev = idx > 0 ? sortedByRecvDesc[idx - 1] : null;
    const rank =
      prev && prev.ledger.tollReceived === p.ledger.tollReceived
        ? (recvRankByName.get(prev.playerName) ?? idx + 1)
        : idx + 1;
    recvRankByName.set(p.playerName, rank);
  });

  const champion = players.find((p) => p.rank === 1) ?? players[0];
  const champPaid = champion.ledger.tollPaidOut;
  const champRecv = champion.ledger.tollReceived;

  return players.map((p) => {
    const { tollPaidOut, tollReceived, animalSpend } = p.ledger;
    const paidRank = paidRankByName.get(p.playerName) ?? 1;
    const recvRank = recvRankByName.get(p.playerName) ?? 1;
    const netToll = tollReceived - tollPaidOut;
    const totalOut = tollPaidOut + animalSpend;
    const paidSharePct = totalOut > 0 ? Math.round((tollPaidOut / totalOut) * 100) : 0;

    const reasons: MatchAttribution['reasons'] = [];
    const paidEvidence = (evidenceIndex.get(`${p.playerName}::tollPaidOut`) ?? []).slice(0, 3);
    const recvEvidence = (evidenceIndex.get(`${p.playerName}::tollReceived`) ?? []).slice(0, 3);

    if (p.rank === 1) {
      if (tollReceived > 0) {
        reasons.push({
          factor: 'tollReceived',
          text: `向对手实收防守费 ${tollReceived} 金币（全场第 ${recvRank}，过路费净流 ${netToll >= 0 ? `+${netToll}` : netToll}）`,
          delta: 0,
          evidence: recvEvidence,
        });
      }
      if (tollPaidOut > 0 || reasons.length === 0) {
        reasons.push({
          factor: 'tollPaidOut',
          text:
            tollPaidOut > 0
              ? `向对手实付防守费 ${tollPaidOut} 金币（全场第 ${paidRank}${paidSharePct > 0 ? `，占已知支出 ${paidSharePct}%` : ''}）`
              : '全场未向对手支付防守费（0 金币）',
          delta: 0,
          evidence: paidEvidence,
        });
      }
    } else {
      if (tollPaidOut > 0) {
        reasons.push({
          factor: 'tollPaidOut',
          text: `向对手实付防守费 ${tollPaidOut} 金币（全场第 ${paidRank}${paidSharePct > 0 ? `，占已知支出 ${paidSharePct}%` : ''}）`,
          delta: champPaid - tollPaidOut,
          evidence: paidEvidence,
        });
      }
      if (tollReceived > 0 || reasons.length === 0) {
        reasons.push({
          factor: 'tollReceived',
          text:
            tollReceived > 0
              ? `向对手实收防守费 ${tollReceived} 金币（全场第 ${recvRank}，过路费净流 ${netToll >= 0 ? `+${netToll}` : netToll}）`
              : '未从对手处收到防守费（0 金币）',
          delta: tollReceived - champRecv,
          evidence: recvEvidence,
        });
      }
    }

    let summary: string;
    if (tollPaidOut === 0 && tollReceived === 0) {
      summary = SUMMARY_TEMPLATES.zeroToll;
    } else if (p.rank === 1) {
      summary =
        netToll >= 0 ? SUMMARY_TEMPLATES.championStrongToll : SUMMARY_TEMPLATES.championLowToll;
    } else if (tollPaidOut > tollReceived && (paidRank <= 2 || paidSharePct >= 30)) {
      summary = SUMMARY_TEMPLATES.highTollDrain;
    } else {
      summary = SUMMARY_TEMPLATES.balancedToll;
    }

    return {
      playerName: p.playerName,
      reasons: reasons.slice(0, 2),
      summary,
    };
  });
}

function getActiveFactors(ledgers: MatchPlayerLedger[]): readonly AttributableFactor[] {
  const allParsed = ledgers.length > 0 && ledgers.every((l) => l.source === 'parsed');
  return allParsed ? PARSED_FACTORS : ALL_ENGINE_FACTORS;
}

function computeStats(
  ledgers: MatchPlayerLedger[],
  factors: readonly AttributableFactor[]
): Map<AttributableFactor, { mean: number; sd: number }> {
  const stats = new Map<AttributableFactor, { mean: number; sd: number }>();
  const n = Math.max(1, ledgers.length);
  for (const f of factors) {
    const vals = ledgers.map((l) => l[f]);
    const mean = vals.reduce((s, v) => s + v, 0) / n;
    const variance = vals.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
    const sd = Math.sqrt(variance);
    stats.set(f, { mean, sd: sd > 0 ? sd : 1 });
  }
  return stats;
}

function rankInPool(
  items: Array<{ key: string; ledger: MatchPlayerLedger }>,
  factor: AttributableFactor
): Map<string, number> {
  // 按关注度排行：数值大为第 1（如实付过路费/掉战力高危榜或收租/胜场榜）
  const sorted = [...items].sort((a, b) => b.ledger[factor] - a.ledger[factor]);
  const map = new Map<string, number>();
  sorted.forEach((item, idx) => {
    const prev = idx > 0 ? sorted[idx - 1] : null;
    const rank =
      prev && prev.ledger[factor] === item.ledger[factor]
        ? (map.get(prev.key) ?? idx + 1)
        : idx + 1;
    map.set(item.key, rank);
  });
  return map;
}

function buildFactorReason(params: {
  factor: AttributableFactor;
  displayValue: number;
  delta: number;
  isChampionSide: boolean;
  poolRank?: number;
  shareNote?: string;
  evidence: string[];
}): MatchAttribution['reasons'][number] {
  const meta = FACTOR_META[params.factor];
  const rankLabel =
    params.poolRank && params.poolRank <= 2 ? `（池内第 ${params.poolRank}）` : '';
  const diffAbs = Math.abs(Math.round(params.delta));
  const usePositive = params.isChampionSide ? params.delta >= 0 : params.delta > 0;
  const text = usePositive
    ? meta.formatPositive(params.displayValue, {
        rankLabel,
        shareNote: params.shareNote,
        diffAbs,
      })
    : meta.formatNegative(params.displayValue, {
        rankLabel,
        shareNote: params.shareNote,
        diffAbs,
      });

  return {
    factor: params.factor,
    text,
    delta: Math.round(params.delta),
    evidence: params.evidence.slice(0, 3),
  };
}

function pickTopFactors(
  subjectLedger: MatchPlayerLedger,
  benchmarkLedger: MatchPlayerLedger,
  stats: Map<AttributableFactor, { mean: number; sd: number }>,
  factors: readonly AttributableFactor[],
  preferPositiveOnly: boolean
): Array<{ factor: AttributableFactor; z: number; delta: number }> {
  const candidates = factors.map((f) => {
    const { sign } = FACTOR_META[f];
    const stat = stats.get(f) ?? { mean: 0, sd: 1 };
    const rawDiff = subjectLedger[f] - benchmarkLedger[f];
    const delta = sign * rawDiff;
    const z = delta / stat.sd;
    return { factor: f, z, delta };
  });

  if (preferPositiveOnly) {
    // 冠军侧优先挑选优于或持平基准的亮点因子，避免把“实付稍高”渲染成失血项
    const positives = candidates
      .filter((c) => c.delta > 0 || (c.delta === 0 && subjectLedger[c.factor] > 0))
      .sort((a, b) => b.z - a.z || b.delta - a.delta);
    if (positives.length > 0) return positives.slice(0, 2);
  }

  const nonZero = candidates
    .filter((c) => Math.abs(c.delta) > 0)
    .sort((a, b) => Math.abs(b.z) - Math.abs(a.z) || Math.abs(b.delta) - Math.abs(a.delta));
  if (nonZero.length > 0) return nonZero.slice(0, 2);

  // 全部完全一致时兜底展示过路费实付/实收
  return candidates.filter((c) => c.factor === 'tollPaidOut' || c.factor === 'tollReceived').slice(0, 2);
}

function sumLedgers(ledgers: MatchPlayerLedger[]): MatchPlayerLedger {
  const base: MatchPlayerLedger = {
    source: ledgers.every((l) => l.source === 'parsed') ? 'parsed' : 'engine',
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
  for (const l of ledgers) {
    for (const f of ALL_ENGINE_FACTORS) {
      base[f] += l[f] ?? 0;
    }
    base.otherCashNet += l.otherCashNet ?? 0;
  }
  return base;
}

function buildMeanLedger(ledgers: MatchPlayerLedger[]): MatchPlayerLedger {
  const total = sumLedgers(ledgers);
  const n = Math.max(1, ledgers.length);
  const mean: MatchPlayerLedger = { ...total };
  for (const f of ALL_ENGINE_FACTORS) {
    mean[f] = total[f] / n;
  }
  mean.otherCashNet = total.otherCashNet / n;
  return mean;
}

function attributePool(
  pool: AttributionPlayerInput[],
  evidenceIndex: Map<string, string[]>,
  factors: readonly AttributableFactor[]
): Map<string, MatchAttribution> {
  const result = new Map<string, MatchAttribution>();
  if (pool.length === 0) return result;

  const stats = computeStats(
    pool.map((p) => p.ledger),
    factors
  );
  const meanLedger = buildMeanLedger(pool.map((p) => p.ledger));
  const sortedPool = [...pool].sort((a, b) => a.rank - b.rank);
  const champion = sortedPool.find((p) => p.isWinner) ?? sortedPool[0];
  const rankMaps = new Map<AttributableFactor, Map<string, number>>();
  for (const f of factors) {
    rankMaps.set(
      f,
      rankInPool(
        pool.map((p) => ({ key: p.playerName, ledger: p.ledger })),
        f
      )
    );
  }

  for (const p of pool) {
    const isChamp = p.playerName === champion.playerName || Boolean(p.isWinner) || p.rank === 1;
    const benchmark = isChamp ? meanLedger : champion.ledger;
    const picked = pickTopFactors(p.ledger, benchmark, stats, factors, isChamp);
    const reasons = picked.map((item) =>
      buildFactorReason({
        factor: item.factor,
        displayValue: p.ledger[item.factor],
        delta: item.delta,
        isChampionSide: isChamp,
        poolRank: rankMaps.get(item.factor)?.get(p.playerName),
        evidence: evidenceIndex.get(`${p.playerName}::${item.factor}`) ?? [],
      })
    );

    const primary = picked[0];
    let summary: string;
    if (!primary || primary.delta === 0) {
      summary = SUMMARY_TEMPLATES.fallbackEven;
    } else if (isChamp || primary.delta > 0) {
      summary = FACTOR_META[primary.factor].positiveSummary;
    } else {
      summary = FACTOR_META[primary.factor].negativeSummary;
    }

    result.set(p.playerName, {
      playerName: p.playerName,
      reasons,
      summary,
    });
  }

  return result;
}

function buildBossIndividualAttribution(
  boss: AttributionPlayerInput,
  evidenceIndex: Map<string, string[]>,
  factors: readonly AttributableFactor[]
): MatchAttribution {
  const l = boss.ledger;
  const isBossWin = Boolean(boss.isWinner) || boss.rank === 1;
  const reasons: MatchAttribution['reasons'] = [];

  if (factors.includes('duelWin') && (l.duelWin > 0 || l.duelLoss > 0)) {
    const factor: AttributableFactor = l.duelWin >= l.duelLoss ? 'duelWin' : 'duelLoss';
    reasons.push(
      buildFactorReason({
        factor,
        displayValue: l[factor],
        delta: factor === 'duelWin' ? l.duelWin : -l.duelLoss,
        isChampionSide: isBossWin && factor === 'duelWin',
        evidence: evidenceIndex.get(`${boss.playerName}::${factor}`) ?? [],
      })
    );
  }

  const netToll = l.tollReceived - l.tollPaidOut;
  const tollFactor: AttributableFactor = netToll >= 0 ? 'tollReceived' : 'tollPaidOut';
  reasons.push(
    buildFactorReason({
      factor: tollFactor,
      displayValue: l[tollFactor],
      delta: netToll,
      isChampionSide: isBossWin && netToll >= 0,
      evidence: evidenceIndex.get(`${boss.playerName}::${tollFactor}`) ?? [],
    })
  );

  if (reasons.length < 2 && l.animalLostPower > 0) {
    reasons.push(
      buildFactorReason({
        factor: 'animalLostPower',
        displayValue: l.animalLostPower,
        delta: -l.animalLostPower,
        isChampionSide: false,
        evidence: evidenceIndex.get(`${boss.playerName}::animalLostPower`) ?? [],
      })
    );
  }

  const summary = isBossWin ? SUMMARY_TEMPLATES.bossWinStrong : SUMMARY_TEMPLATES.bossLossDrain;
  return {
    playerName: boss.playerName,
    reasons: reasons.slice(0, 2),
    summary,
  };
}

/**
 * P3 完整三模式因果归因纯函数：
 * - ffa：同池 z-score 对比冠军（冠军对比全场均值展示领先项）
 * - fixed_2v2：按队伍聚合账本做队间归因，个人叠加队内贡献占比
 * - boss_hunt：联盟勇者仅在盟内横向对比，大魔王单独归因，严禁混算均值/标准差
 */
export function buildAttribution(
  players: AttributionPlayerInput[],
  evidenceIndex: Map<string, string[]>,
  teamMode: 'ffa' | 'fixed_2v2' | 'boss_hunt' = 'ffa'
): MatchAttribution[] {
  if (players.length === 0) return [];
  const factors = getActiveFactors(players.map((p) => p.ledger));

  if (teamMode === 'boss_hunt') {
    const allyPlayers = players.filter((p) => p.factionRole !== 'boss');
    const allyMap = attributePool(allyPlayers, evidenceIndex, factors);

    return players.map((p) => {
      if (p.factionRole === 'boss') {
        return buildBossIndividualAttribution(p, evidenceIndex, factors);
      }
      return (
        allyMap.get(p.playerName) ?? {
          playerName: p.playerName,
          reasons: [],
          summary: SUMMARY_TEMPLATES.fallbackEven,
        }
      );
    });
  }

  if (teamMode === 'fixed_2v2') {
    const teamGroups = new Map<string, AttributionPlayerInput[]>();
    for (const p of players) {
      const tid = p.teamId ?? p.playerName;
      const list = teamGroups.get(tid) ?? [];
      list.push(p);
      teamGroups.set(tid, list);
    }

    const teamEntries = Array.from(teamGroups.entries()).map(([tid, members]) => {
      const minRank = Math.min(...members.map((m) => m.rank));
      const anyWinner = members.some((m) => Boolean(m.isWinner) || m.rank === 1);
      return {
        teamId: tid,
        members,
        rank: minRank,
        isWinner: anyWinner,
        ledger: sumLedgers(members.map((m) => m.ledger)),
      };
    });

    const teamStats = computeStats(
      teamEntries.map((t) => t.ledger),
      factors
    );
    const nonChampTeams = teamEntries.filter((t) => !t.isWinner && t.rank > 1);
    const champTeam = teamEntries.find((t) => t.isWinner || t.rank === 1) ?? teamEntries[0];
    const othersMeanLedger =
      nonChampTeams.length > 0
        ? buildMeanLedger(nonChampTeams.map((t) => t.ledger))
        : buildMeanLedger(teamEntries.map((t) => t.ledger));

    const teamRankMaps = new Map<AttributableFactor, Map<string, number>>();
    for (const f of factors) {
      teamRankMaps.set(
        f,
        rankInPool(
          teamEntries.map((t) => ({ key: t.teamId, ledger: t.ledger })),
          f
        )
      );
    }

    const teamAttrByPlayer = new Map<string, MatchAttribution>();
    for (const team of teamEntries) {
      const isChampTeam = team.teamId === champTeam.teamId || team.isWinner;
      const benchmark = isChampTeam ? othersMeanLedger : champTeam.ledger;
      const picked = pickTopFactors(team.ledger, benchmark, teamStats, factors, isChampTeam);

      for (const member of team.members) {
        const reasons = picked.map((item) => {
          const teamVal = team.ledger[item.factor];
          const myVal = member.ledger[item.factor];
          const sharePct = teamVal > 0 ? Math.round((myVal / teamVal) * 100) : 0;
          const shareNote =
            team.members.length > 1 && teamVal > 0
              ? `（个人 ${myVal}，占本队 ${sharePct}%）`
              : '';
          return buildFactorReason({
            factor: item.factor,
            displayValue: teamVal,
            delta: item.delta,
            isChampionSide: isChampTeam,
            poolRank: teamRankMaps.get(item.factor)?.get(team.teamId),
            shareNote,
            evidence: evidenceIndex.get(`${member.playerName}::${item.factor}`) ?? [],
          });
        });

        const primary = picked[0];
        let summary: string;
        if (!primary || primary.delta === 0) {
          summary = SUMMARY_TEMPLATES.fallbackEven;
        } else if (isChampTeam || primary.delta > 0) {
          summary = FACTOR_META[primary.factor].positiveSummary;
        } else {
          summary = FACTOR_META[primary.factor].negativeSummary;
        }

        teamAttrByPlayer.set(member.playerName, {
          playerName: member.playerName,
          reasons,
          summary,
        });
      }
    }

    return players.map(
      (p) =>
        teamAttrByPlayer.get(p.playerName) ?? {
          playerName: p.playerName,
          reasons: [],
          summary: SUMMARY_TEMPLATES.fallbackEven,
        }
    );
  }

  // ffa 默认分支
  const ffaMap = attributePool(players, evidenceIndex, factors);
  return players.map(
    (p) =>
      ffaMap.get(p.playerName) ?? {
        playerName: p.playerName,
        reasons: [],
        summary: SUMMARY_TEMPLATES.fallbackEven,
      }
  );
}
