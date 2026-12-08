import {
  ECOSYSTEM_SYNERGY_THRESHOLD,
  type GameState,
  type MapNode,
  type OwnedAnimal,
  type PlayerState,
} from '../types.js';
import {
  calcEffectiveAnimalToll,
  getAnimalDef,
  getOwnerEffectiveBiomeCounts,
} from './animals/index.js';
import {
  getOwnerPassiveTollConfig,
  getPlayerSellRefundRate,
} from './openingSetup.js';
import { calcWeatherTollAdjust } from './ecoWeather.js';
import { MAP_NODES } from './mapGraph.js';

export type DebtSellRecommendationTier = 'prefer_sell' | 'neutral' | 'avoid_sell';

export interface DebtAnimalSellAdvice {
  instanceId: string;
  animalId: string;
  tileId: string;
  name: string;
  sellRefund: number;
  effectiveToll: number;
  expectedTollGain: number;
  /** 15 步内至少被 1 名后方活跃对手踩中的综合概率（0~99 百分比） */
  hitProbabilityPct: number;
  /** 15 步内可到达该格的身后活跃对手人数 */
  threatCount: number;
  /** 距该格最近的活跃对手步数（不在 15 步内则为 null） */
  nearestThreatSteps: number | null;
  isRiding: boolean;
  breaksSynergy: boolean;
  weatherBoosted: boolean;
  tier: DebtSellRecommendationTier;
  tierLabel: string;
  /** 保留价值综合分（越低越推荐优先卖掉） */
  keepScore: number;
  reasons: string[];
}

const MAX_THREAT_STEPS = 15;

// 预计算 1~3 次 D6 掷骰恰好落在第 d 步 (1..15) 的精确概率表
function buildDiceStepProbTables(): {
  p1: number[];
  p2: number[];
  p3: number[];
} {
  const p1 = new Array<number>(MAX_THREAT_STEPS + 1).fill(0);
  const p2 = new Array<number>(MAX_THREAT_STEPS + 1).fill(0);
  const p3 = new Array<number>(MAX_THREAT_STEPS + 1).fill(0);

  for (let d1 = 1; d1 <= 6; d1++) {
    p1[d1] += 1 / 6;
    for (let d2 = 1; d2 <= 6; d2++) {
      if (d1 + d2 <= MAX_THREAT_STEPS) {
        p2[d1 + d2] += 1 / 36;
      }
      for (let d3 = 1; d3 <= 6; d3++) {
        if (d1 + d2 + d3 <= MAX_THREAT_STEPS) {
          p3[d1 + d2 + d3] += 1 / 216;
        }
      }
    }
  }
  return { p1, p2, p3 };
}

const DICE_TABLES = buildDiceStepProbTables();

/**
 * 计算单名活跃对手在未来 1~15 步内沿着地图拓扑（含岔路权重与转盘）走到目标格的概率
 */
function calcOpponentHitProbWithin15Steps(
  oppPos: string,
  targetTileId: string,
  nodeMap: Record<string, MapNode>
): { hitProb: number; minSteps: number | null } {
  if (oppPos === targetTileId) {
    return { hitProb: 0, minSteps: null };
  }

  let curDist: Record<string, number> = { [oppPos]: 1 };
  let missProb = 1;
  let minSteps: number | null = null;

  for (let step = 1; step <= MAX_THREAT_STEPS; step++) {
    const nextDist: Record<string, number> = {};
    for (const [nid, prob] of Object.entries(curDist)) {
      if (prob <= 1e-6) continue;
      const node = nodeMap[nid];
      if (!node || node.next.length === 0) continue;

      if (node.type === 'fork' && node.forkBranches && node.forkBranches.length > 0) {
        const totalFaces = node.forkBranches.reduce((s, b) => s + b.diceValues.length, 0) || 6;
        for (const b of node.forkBranches) {
          const share = b.diceValues.length / totalFaces;
          nextDist[b.targetNodeId] = (nextDist[b.targetNodeId] ?? 0) + prob * share;
        }
      } else {
        const share = 1 / node.next.length;
        for (const nextId of node.next) {
          nextDist[nextId] = (nextDist[nextId] ?? 0) + prob * share;
        }
      }
    }

    const reachWeight = Math.min(1, nextDist[targetTileId] ?? 0);
    if (reachWeight > 0) {
      if (minSteps === null) minSteps = step;
      // 同一对手可能在第 1 轮直踩、第 2 轮两投之和到达、或第 3 轮三投之和到达（受限于 15 步窗）
      const pRound1 = DICE_TABLES.p1[step] * reachWeight;
      const pRound2 = DICE_TABLES.p2[step] * reachWeight;
      const pRound3 = DICE_TABLES.p3[step] * reachWeight;
      const pAnyAtStep = 1 - (1 - pRound1) * (1 - pRound2) * (1 - pRound3);
      missProb *= 1 - pAnyAtStep;
    }
    curDist = nextDist;
  }

  return {
    hitProb: Math.max(0, Math.min(0.99, 1 - missProb)),
    minSteps,
  };
}

/**
 * 综合 15 步内身后活跃对手踩中概率、期望过路费、主坐骑战力、生态套装联动及天气红利，
 * 为抵债中的玩家逐只评估所有待变卖动物的保留建议并从“最推荐卖 -> 最不推荐卖”排序。
 */
export function evaluateDebtSellOptions(
  game: GameState,
  debtor: PlayerState
): DebtAnimalSellAdvice[] {
  const nodes = game.mapNodes ?? MAP_NODES;
  const nodeMap: Record<string, MapNode> = Object.fromEntries(nodes.map((n) => [n.id, n]));
  // 仅统计当前未破产、未坐牢且非同阵营队友的活跃对手
  const isMate = (p: PlayerState) => {
    if (p.id === debtor.id) return true;
    if (game.config.teamMode === 'fixed_2v2') {
      return Boolean(debtor.teamId && p.teamId && debtor.teamId === p.teamId);
    }
    if (game.config.teamMode === 'boss_hunt') {
      return debtor.factionRole === 'alliance' && p.factionRole === 'alliance';
    }
    return false;
  };
  const activeOpponents = game.players.filter(
    (p) => !isMate(p) && !p.bankrupt && p.jailTurnsLeft === 0
  );
  const biomeCounts = game.config.ecosystemSynergy
    ? getOwnerEffectiveBiomeCounts(debtor, game.players, game.config)
    : null;

  const sellableAnimals = debtor.animals.filter((owned) => !owned.isBossCore);
  const list = sellableAnimals.map((owned: OwnedAnimal): DebtAnimalSellAdvice => {
    const def = getAnimalDef(owned.animalId);
    const sellRefund = Math.floor(def.attack * getPlayerSellRefundRate(debtor, game.config));
    const isRiding = debtor.ridingAnimalId === owned.instanceId;
    const biomeCount = biomeCounts ? biomeCounts[def.biome] : 0;
    const breaksSynergy = Boolean(
      game.config.ecosystemSynergy && biomeCount === ECOSYSTEM_SYNERGY_THRESHOLD
    );
    const weatherAdj = game.config.ecoWeather
      ? calcWeatherTollAdjust(def.defense, def.tags, game.ecoWeather?.currentId)
      : 0;
    const passiveToll = getOwnerPassiveTollConfig(debtor);
    const tollInfo = calcEffectiveAnimalToll(
      def.defense,
      biomeCount,
      game.config,
      debtor.tempTollBoostRate ?? 0,
      weatherAdj,
      passiveToll.rate,
      passiveToll.maxExtra
    );

    let totalMissProb = 1;
    let threatCount = 0;
    let nearestThreatSteps: number | null = null;

    for (const opp of activeOpponents) {
      const { hitProb, minSteps } = calcOpponentHitProbWithin15Steps(
        opp.position,
        owned.tileId,
        nodeMap
      );
      if (hitProb > 0 && minSteps !== null) {
        threatCount += 1;
        totalMissProb *= 1 - hitProb;
        if (nearestThreatSteps === null || minSteps < nearestThreatSteps) {
          nearestThreatSteps = minSteps;
        }
      }
    }

    const combinedHitProb = threatCount > 0 ? 1 - totalMissProb : 0;
    const hitProbabilityPct =
      combinedHitProb <= 0 ? 0 : Math.min(99, Math.max(1, Math.round(combinedHitProb * 100)));
    const expectedTollGain = Math.round(combinedHitProb * tollInfo.totalToll);
    const weatherBoosted = tollInfo.weatherExtra > 0;

    // 多因子保留价值打分：15步踩中率 + 期望回血路费 + 主坐骑战力 + 套装关键度 + 天气加成 - 低阻高返现倾向
    let keepScore = hitProbabilityPct * 1.15;
    keepScore += Math.min(40, Math.round(expectedTollGain / 18));
    if (isRiding) {
      keepScore += 22 + Math.round(def.attack / 120);
    }
    if (breaksSynergy) {
      keepScore += 24;
    }
    if (tollInfo.weatherExtra > 0) {
      keepScore += 10;
    } else if (tollInfo.weatherExtra < 0) {
      keepScore -= 6;
    }
    if (threatCount === 0 && !isRiding && !breaksSynergy) {
      keepScore -= 8;
    }

    let tier: DebtSellRecommendationTier = 'prefer_sell';
    if (
      keepScore >= 52 ||
      hitProbabilityPct >= 30 ||
      (isRiding && hitProbabilityPct >= 15)
    ) {
      tier = 'avoid_sell';
    } else if (
      keepScore >= 24 ||
      hitProbabilityPct >= 12 ||
      isRiding ||
      breaksSynergy
    ) {
      tier = 'neutral';
    }

    const tierLabel =
      tier === 'avoid_sell'
        ? '🔥 极力保留（不推荐卖）'
        : tier === 'neutral'
          ? '🛡️ 建议保留'
          : '✅ 推荐优先卖出';

    const reasons: string[] = [];
    if (threatCount > 0 && nearestThreatSteps !== null) {
      reasons.push(
        `15步内被踩率 ${hitProbabilityPct}%（身后${threatCount}人·最近${nearestThreatSteps}步）`
      );
    } else {
      reasons.push('15步内身后无人逼近（踩中率 0%）');
    }
    if (expectedTollGain > 0) {
      reasons.push(`期望收租 +${expectedTollGain}`);
    }
    if (isRiding) {
      reasons.push('当前骑行主战力');
    }
    if (breaksSynergy) {
      reasons.push('卖出将拆断生态套装');
    }
    if (weatherBoosted) {
      reasons.push(`当季天气加成 +${tollInfo.weatherExtra}`);
    }

    return {
      instanceId: owned.instanceId,
      animalId: owned.animalId,
      tileId: owned.tileId,
      name: def.name,
      sellRefund,
      effectiveToll: tollInfo.totalToll,
      expectedTollGain,
      hitProbabilityPct,
      threatCount,
      nearestThreatSteps,
      isRiding,
      breaksSynergy,
      weatherBoosted,
      tier,
      tierLabel,
      keepScore: Math.round(keepScore),
      reasons,
    };
  });

  // 按保留分从低到高排序（最推荐优先卖掉的排最上面，避免玩家误卖高价值主力和高踩中率动物）
  return list.sort((a, b) => a.keepScore - b.keepScore || a.sellRefund - b.sellRefund);
}
