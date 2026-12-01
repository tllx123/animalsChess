import type { BiomeType, BoardTileState, ForkBranch, MapNode, PlayerState, StarColor, StarScanPlan, TileType } from '../types.js';

export const JAIL_NODE_ID = 'n_hub_ab';

interface SpecTile {
  id: string;
  type: TileType;
  biome: BiomeType;
  name: string;
  x: number;
  y: number;
  starColor?: StarColor;
  forkBranches?: ForkBranch[];
  stepDelta?: number;
  cashDelta?: number;
  loopExitTargetId?: string;
  flyTargetNodeId?: string;
}

/**
 * 沿椭圆轨道顺时针生成转盘闭合节点（0° 位于最右侧入口处）
 */
function buildLoopPoints(
  prefix: string,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  configs: Array<{
    type: TileType;
    biome: BiomeType;
    name?: string;
    starColor?: StarColor;
    stepDelta?: number;
    cashDelta?: number;
    loopExitTargetId?: string;
  }>
): SpecTile[] {
  const count = configs.length;
  return configs.map((cfg, i) => {
    const rad = (Math.PI * 2 * i) / count;
    const x = Math.round(cx + rx * Math.cos(rad));
    const y = Math.round(cy + ry * Math.sin(rad));
    const defaultName =
      cfg.type === 'animal'
        ? '动物栖息地'
        : cfg.type === 'chance'
          ? '转盘奇遇'
          : cfg.type === 'loop_exit'
            ? '转盘出口'
            : cfg.type === 'tax'
              ? '转盘陷阱'
              : '转盘格';
    return {
      id: `${prefix}_${i + 1}`,
      type: cfg.type,
      biome: cfg.biome,
      name: cfg.name ?? defaultName,
      x,
      y,
      starColor: cfg.starColor,
      stepDelta: cfg.stepDelta,
      cashDelta: cfg.cashDelta,
      loopExitTargetId: cfg.loopExitTargetId,
    };
  });
}

function lerpPoints(
  prefix: string,
  count: number,
  start: [number, number],
  end: [number, number],
  configs: Array<{
    type: TileType;
    biome: BiomeType;
    name?: string;
    starColor?: StarColor;
    stepDelta?: number;
    cashDelta?: number;
  }>
): SpecTile[] {
  const result: SpecTile[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const x = Math.round(start[0] + (end[0] - start[0]) * t);
    const y = Math.round(start[1] + (end[1] - start[1]) * t);
    const cfg = configs[i];
    const id = `${prefix}_${i + 1}`;
    const defaultName =
      cfg.type === 'animal'
        ? '动物栖息地'
        : cfg.type === 'chance'
          ? '奇遇卡'
          : cfg.type === 'star'
            ? `${cfg.starColor === 'red' ? '红' : cfg.starColor === 'green' ? '绿' : cfg.starColor === 'blue' ? '蓝' : cfg.starColor === 'yellow' ? '黄' : '黑'}星之格`
            : cfg.type === 'jail'
              ? '动物收容监狱'
              : cfg.type === 'goto_jail'
                ? '禁区抓捕'
                : cfg.type === 'boost'
                  ? '顺风冲刺'
                  : cfg.type === 'slip'
                    ? '泥沼滑坡'
                    : cfg.type === 'tax'
                      ? '生态宝箱'
                      : '岔路口';
    result.push({
      id,
      type: cfg.type,
      biome: cfg.biome,
      name: cfg.name ?? defaultName,
      x,
      y,
      starColor: cfg.starColor,
      stepDelta: cfg.stepDelta,
      cashDelta: cfg.cashDelta,
    });
  }
  return result;
}

export interface StartCornerInfo {
  nodeId: string;
  cornerIndex: number; // 1..4
  shortName: string;
  name: string;
  diceValues: number[];
  emoji: string;
  color: string;
  description: string;
}

export const START_CORNERS: StartCornerInfo[] = [
  {
    nodeId: 'n_start',
    cornerIndex: 1,
    shortName: '西南角',
    name: '西南 · 翠绿森林起点',
    diceValues: [1],
    emoji: '🌲',
    color: '#16A34A',
    description: '投出 1 点从此角出发，沿西侧森林主路北上！',
  },
  {
    nodeId: 'seg_forest_14',
    cornerIndex: 2,
    shortName: '西北角',
    name: '西北 · 草原出发起点',
    diceValues: [2],
    emoji: '🌾',
    color: '#D97706',
    description: '投出 2 点从此角出发，直面第一处命运草原岔路！',
  },
  {
    nodeId: 'seg_mount_6',
    cornerIndex: 3,
    shortName: '东北角',
    name: '东北 · 云巅山海起点',
    diceValues: [3],
    emoji: '⛰️',
    color: '#7C3AED',
    description: '投出 3 点从此角出发，顺东海岸直奔深海宝库岔路！',
  },
  {
    nodeId: 'branch_b2_7',
    cornerIndex: 4,
    shortName: '东南角',
    name: '东南 · 黄金海岸起点',
    diceValues: [4],
    emoji: '🌊',
    color: '#0891B2',
    description: '投出 4 点从此角出发，沿南境海湾直入极地/峡谷岔路！',
  },
];

export const START_CORNER_MAP: Record<string, StartCornerInfo> = Object.fromEntries(
  START_CORNERS.map((c) => [c.nodeId, c])
);

const WHEEL_CENTER_X = 1220;
const WHEEL_CENTER_Y = 2120;
const WHEEL_SAFE_RADIUS = 535;
const MIN_NODE_SPACING = 84;

/**
 * 沿参数曲线按弧长均匀重采样 count 个点，保证相邻格子在任意曲线弯度下都分布匀称。
 */
function sampleCurveUniform(
  evalFn: (t: number) => [number, number],
  count: number,
  fineSteps = 160
): Array<[number, number]> {
  if (count <= 0) return [];
  if (count === 1) {
    const [x, y] = evalFn(0.5);
    return [[Math.round(x), Math.round(y)]];
  }
  const samples: Array<[number, number]> = [];
  const cumLen: number[] = [0];
  let prev = evalFn(0);
  samples.push(prev);
  for (let i = 1; i <= fineSteps; i++) {
    const cur = evalFn(i / fineSteps);
    samples.push(cur);
    cumLen.push(cumLen[i - 1] + Math.hypot(cur[0] - prev[0], cur[1] - prev[1]));
    prev = cur;
  }
  const totalLen = cumLen[cumLen.length - 1] || 1;
  const result: Array<[number, number]> = [];
  for (let k = 0; k < count; k++) {
    const target = (k / (count - 1)) * totalLen;
    let idx = 0;
    while (idx < cumLen.length - 2 && cumLen[idx + 1] < target) {
      idx++;
    }
    const segLen = cumLen[idx + 1] - cumLen[idx] || 1;
    const ratio = Math.max(0, Math.min(1, (target - cumLen[idx]) / segLen));
    const x = samples[idx][0] + (samples[idx + 1][0] - samples[idx][0]) * ratio;
    const y = samples[idx][1] + (samples[idx + 1][1] - samples[idx][1]) * ratio;
    result.push([Math.round(x), Math.round(y)]);
  }
  return result;
}

function assignCoords(
  configs: Array<{
    type: TileType;
    biome: BiomeType;
    name?: string;
    starColor?: StarColor;
    stepDelta?: number;
    cashDelta?: number;
  }>,
  prefix: string,
  pts: Array<[number, number]>
): SpecTile[] {
  return lerpPoints(prefix, configs.length, [0, 0], [0, 0], configs).map((tile, idx) => ({
    ...tile,
    x: pts[idx]?.[0] ?? tile.x,
    y: pts[idx]?.[1] ?? tile.y,
  }));
}

function buildMapNodes(): MapNode[] {
  const specs: SpecTile[] = [];
  const edges: Array<[string, string]> = [];

  // 1. 西南出发角 (左下角)
  specs.push({
    id: 'n_start',
    type: 'start',
    biome: 'forest',
    name: '西南·森林起点',
    x: 150,
    y: 1680,
  });

  // 2. 翠绿森林主路：左侧蜿蜒向上 (seg_forest_1..10 -> ext_forest_1..4 -> seg_forest_11..14，保持 n_start->seg_forest_1 与 seg_forest_13->seg_forest_14 衔接)
  const forestArcPts = sampleCurveUniform((t) => [150 + 215 * Math.sin(Math.PI * t), 1565 + (270 - 1565) * t], 17);
  const segForestFirst10 = assignCoords(
    [
      { type: 'animal', biome: 'forest' },
      { type: 'animal', biome: 'forest' },
      { type: 'chance', biome: 'forest', name: '森林奇遇' },
      { type: 'animal', biome: 'forest' },
      { type: 'animal', biome: 'forest' },
      { type: 'star', biome: 'forest', starColor: 'green', name: '绿星·林荫祝福' },
      { type: 'animal', biome: 'forest' },
      { type: 'boost', biome: 'forest', name: '顺风滑索(+2步)', stepDelta: 2 },
      { type: 'chance', biome: 'forest', name: '树冠秘宝' },
      { type: 'chance', biome: 'forest', name: '精灵盲盒' },
    ],
    'seg_forest',
    forestArcPts.slice(0, 10)
  );
  const extForest = assignCoords(
    [
      { type: 'animal', biome: 'forest' },
      { type: 'animal', biome: 'forest' },
      { type: 'animal', biome: 'forest' },
      { type: 'animal', biome: 'forest' },
    ],
    'ext_forest',
    forestArcPts.slice(10, 14)
  );
  const segForest11To13 = assignCoords(
    [
      { type: 'animal', biome: 'forest' },
      { type: 'animal', biome: 'forest' },
      { type: 'chance', biome: 'forest', name: '林间风信' },
    ],
    'seg_forest_tail',
    forestArcPts.slice(14, 17)
  ).map((item, idx) => ({ ...item, id: `seg_forest_${11 + idx}` }));
  const segForest14: SpecTile = {
    id: 'seg_forest_14',
    type: 'start',
    biome: 'savanna',
    name: '西北·草原起点',
    x: 150,
    y: 185,
  };
  specs.push(...segForestFirst10, ...extForest, ...segForest11To13, segForest14);

  // 3. 岔路口 A（静态图保持分岔；动态每局将 A1 与 A2 随机串联成全必经单行道）
  specs.push({
    id: 'n_fork_a',
    type: 'fork',
    biome: 'savanna',
    name: '命运岔路 · 草原或雨林',
    x: 310,
    y: 140,
    forkBranches: [
      {
        label: '辽阔草原大道',
        diceValues: [1, 2, 3],
        targetNodeId: 'branch_a1_1',
        description: '投出 1-3 点：走北侧外环草原大道，稳健发育并经过绿星强化',
      },
      {
        label: '热带雨林秘径',
        diceValues: [4, 5, 6],
        targetNodeId: 'branch_a2_1',
        description: '投出 4-6 点：进入内环雨林近道，富含红星擂台与高频奇遇',
      },
    ],
  });

  // 岔路 A 分支 1（外环草原大道，19 格，+3 动物格）
  const branchA1 = assignCoords(
    [
      { type: 'animal', biome: 'savanna' },
      { type: 'animal', biome: 'savanna' },
      { type: 'chance', biome: 'savanna', name: '草原风向' },
      { type: 'animal', biome: 'savanna' },
      { type: 'chance', biome: 'savanna', name: '草原生机抽卡' },
      { type: 'animal', biome: 'savanna' },
      { type: 'star', biome: 'savanna', starColor: 'green', name: '绿星·奔腾之力' },
      { type: 'animal', biome: 'savanna' },
      { type: 'chance', biome: 'savanna', name: '猎豹驿站' },
      { type: 'goto_jail', biome: 'savanna', name: '非法狩猎警戒(坐牢)' },
      { type: 'animal', biome: 'savanna' },
      { type: 'animal', biome: 'savanna' },
      { type: 'chance', biome: 'savanna', name: '大迁徙抽卡' },
      { type: 'animal', biome: 'savanna' },
      { type: 'chance', biome: 'savanna', name: '草原幸运抽奖' },
      { type: 'chance', biome: 'savanna', name: '草原万兽抽卡' },
      { type: 'animal', biome: 'savanna' },
      { type: 'animal', biome: 'savanna' },
      { type: 'animal', biome: 'savanna' },
    ],
    'branch_a1',
    sampleCurveUniform((t) => [445 + (1895 - 445) * t, 145 - 35 * Math.sin(Math.PI * t) + 45 * Math.sin(2 * Math.PI * t)], 19)
  );
  specs.push(...branchA1);

  // 岔路 A 分支 2（内环雨林秘径，19 格，+3 动物格）
  const branchA2 = assignCoords(
    [
      { type: 'animal', biome: 'forest' },
      { type: 'chance', biome: 'wetland', name: '雨林神龛' },
      { type: 'animal', biome: 'forest' },
      { type: 'star', biome: 'forest', starColor: 'red', name: '红星·雨林擂台' },
      { type: 'animal', biome: 'wetland' },
      { type: 'slip', biome: 'wetland', name: '雨林泥沼(-2步)', stepDelta: -2 },
      { type: 'chance', biome: 'forest', name: '秘境宝藏' },
      { type: 'animal', biome: 'forest' },
      { type: 'chance', biome: 'wetland', name: '藤蔓奇遇' },
      { type: 'animal', biome: 'forest' },
      { type: 'chance', biome: 'wetland', name: '雨林生肖祈愿' },
      { type: 'animal', biome: 'wetland' },
      { type: 'chance', biome: 'forest', name: '古树图腾盲盒' },
      { type: 'chance', biome: 'forest', name: '森林斗兽演武' },
      { type: 'animal', biome: 'forest' },
      { type: 'chance', biome: 'wetland', name: '雨林宝库抽卡' },
      { type: 'animal', biome: 'forest' },
      { type: 'animal', biome: 'wetland' },
      { type: 'animal', biome: 'forest' },
    ],
    'branch_a2',
    sampleCurveUniform(
      (t) => [480 + (1925 - 480) * t, 405 + 245 * Math.sin(Math.PI * t) - 70 * t],
      19
    )
  );
  specs.push(...branchA2);

  // 汇合点 A-B：全图核心「动物收容监狱」（路过探监安全，被抓关押在此停 3 回合）
  specs.push({
    id: JAIL_NODE_ID,
    type: 'jail',
    biome: 'mountain',
    name: '动物收容监狱',
    x: 1985,
    y: 225,
  });

  // 4. 险峻山地与湿地走廊 (seg_mount_1..5 + ext_mount_1..2 + 东北角 seg_mount_6 + seg_wet_1..12，+4 动物格)
  const segMountFirst5 = assignCoords(
    [
      { type: 'tax', biome: 'mountain', name: '雪山遗落宝箱', cashDelta: 300 },
      { type: 'chance', biome: 'mountain', name: '雪峰补给' },
      { type: 'chance', biome: 'mountain', name: '山巅奇遇' },
      { type: 'animal', biome: 'mountain' },
      { type: 'star', biome: 'mountain', starColor: 'black', name: '黑星·山巅换乘' },
    ],
    'seg_mount',
    sampleCurveUniform((t) => [2100 + (2480 - 2100) * t, 155 + 45 * Math.sin(Math.PI * t)], 5)
  );
  const extMount = assignCoords(
    [
      { type: 'animal', biome: 'mountain' },
      { type: 'animal', biome: 'mountain' },
    ],
    'ext_mount',
    sampleCurveUniform((t) => [2565 + (2665 - 2565) * t, 180 - 20 * t], 2)
  );
  const segMount6: SpecTile = {
    id: 'seg_mount_6',
    type: 'start',
    biome: 'mountain',
    name: '东北·山海起点',
    x: 2765,
    y: 155,
  };
  const segWetRight = assignCoords(
    [
      { type: 'chance', biome: 'wetland', name: '芦苇盲盒' },
      { type: 'chance', biome: 'wetland', name: '湿地潮汐' },
      { type: 'animal', biome: 'wetland' },
      { type: 'animal', biome: 'wetland' },
      { type: 'animal', biome: 'ocean' },
      { type: 'chance', biome: 'ocean', name: '海湾漂流瓶' },
      { type: 'chance', biome: 'wetland', name: '海湾奇遇抽卡' },
      { type: 'animal', biome: 'wetland' },
      { type: 'chance', biome: 'ocean', name: '珊瑚星运占卜' },
      { type: 'chance', biome: 'ocean', name: '潮汐宝库抽卡' },
      { type: 'animal', biome: 'wetland' },
      { type: 'animal', biome: 'ocean' },
    ],
    'seg_wet',
    sampleCurveUniform(
      (t) => [2825 - 520 * Math.sin(Math.PI * t) - 35 * t, 275 + (755 - 275) * t],
      12
    )
  );
  specs.push(...segMountFirst5, ...extMount, segMount6, ...segWetRight);

  // 飞跃断魂陷阱格：踩中沿大箭头横跨地图直飞至「断魂兽崖(死骑行动物)」
  specs.push({
    id: 'n_trap_arrow',
    type: 'trap_fly',
    biome: 'ocean',
    name: '断魂飞跃陷阱',
    x: 2695,
    y: 840,
    flyTargetNodeId: 'n_kill_mount',
  });

  // 5. 岔路口 B：深海或海岸
  specs.push({
    id: 'n_fork_b',
    type: 'fork',
    biome: 'ocean',
    name: '命运岔路 · 深海宝库或海岸线',
    x: 2830,
    y: 940,
    forkBranches: [
      {
        label: '深海宝库捷径',
        diceValues: [1, 2],
        targetNodeId: 'branch_b1_1',
        description: '投出 1-2 点：潜入深海捷径，蕴含全图唯一稀有【蓝星】！',
      },
      {
        label: '黄金海岸大道',
        diceValues: [3, 4, 5, 6],
        targetNodeId: 'branch_b2_1',
        description: '投出 3-6 点：沿海岸外环行进，包含大量高价值海洋生物与红星格',
      },
    ],
  });

  // 岔路 B 分支 1（深海中庭腹地支线，15 格，内含唯一蓝星，+3 动物格 +1 抽奖格）
  const branchB1 = assignCoords(
    [
      { type: 'animal', biome: 'ocean' },
      { type: 'tax', biome: 'ocean', name: '深海保护税', cashDelta: -200 },
      { type: 'chance', biome: 'ocean', name: '沉船宝藏' },
      { type: 'animal', biome: 'ocean' },
      { type: 'star', biome: 'ocean', starColor: 'blue', name: '蓝星·深海疾风(唯一)' },
      { type: 'animal', biome: 'ocean' },
      { type: 'animal', biome: 'ocean' },
      { type: 'chance', biome: 'ocean', name: '珊瑚神谕' },
      { type: 'animal', biome: 'ocean' },
      { type: 'animal', biome: 'ocean' },
      { type: 'animal', biome: 'ocean' },
      { type: 'animal', biome: 'ocean' },
      { type: 'chance', biome: 'ocean', name: '深海珍珠盲盒' },
      { type: 'animal', biome: 'ocean' },
      { type: 'animal', biome: 'ocean' },
    ],
    'branch_b1',
    samplePolylineWithTurns(
      [
        [2700, 965],
        [1860, 965],
        [1630, 1220],
        [2060, 1480],
        [1980, 1590],
      ],
      15
    )
  );
  specs.push(...branchB1);

  // 岔路 B 分支 2（东南底角与右下广袤海岸大环，25 格：branch_b2_1..6 -> ext_b2a_1..3 -> 东南角 branch_b2_7 -> branch_b2_8..22）
  const eastDownPts = sampleCurveUniform(
    (t) => [2820 - 65 * Math.sin(Math.PI * t), 1045 + (2320 - 1045) * t],
    9
  );
  const branchB2a = assignCoords(
    [
      { type: 'animal', biome: 'ocean' },
      { type: 'animal', biome: 'ocean' },
      { type: 'chance', biome: 'ocean', name: '海浪奇遇' },
      { type: 'animal', biome: 'ocean' },
      { type: 'star', biome: 'ocean', starColor: 'red', name: '红星·海岸决斗' },
      { type: 'boost', biome: 'ocean', name: '洋流推进(+3步)', stepDelta: 3 },
    ],
    'branch_b2',
    eastDownPts.slice(0, 6)
  );
  const extB2a = assignCoords(
    [
      { type: 'animal', biome: 'ocean' },
      { type: 'chance', biome: 'ocean', name: '海湾秘宝抽卡' },
      { type: 'animal', biome: 'wetland' },
    ],
    'ext_b2a',
    eastDownPts.slice(6, 9)
  );
  const branchB2Corner7: SpecTile = {
    id: 'branch_b2_7',
    type: 'start',
    biome: 'ocean',
    name: '东南·海岸起点',
    x: 2820,
    y: 2460,
  };
  const seBottomPts = samplePolylineWithTurns(
    [
      [2700, 2475],
      [1845, 2475],
      [1845, 2210],
      [2560, 2200],
      [2560, 1900],
      [2050, 1795],
    ],
    15
  );
  const branchB2b = assignCoords(
    [
      { type: 'animal', biome: 'wetland' },
      { type: 'chance', biome: 'wetland', name: '潮间带盲盒' },
      { type: 'animal', biome: 'wetland' },
      { type: 'chance', biome: 'ocean', name: '贝壳占卜' },
      { type: 'animal', biome: 'ocean' },
      { type: 'chance', biome: 'wetland', name: '灯塔馈赠' },
      { type: 'animal', biome: 'ocean' },
      { type: 'animal', biome: 'wetland' },
      { type: 'animal', biome: 'ocean' },
      { type: 'animal', biome: 'ocean' },
      { type: 'boost', biome: 'wetland', name: '潮汐风帆(+3步)', stepDelta: 3 },
      { type: 'animal', biome: 'wetland' },
      { type: 'chance', biome: 'ocean', name: '黄金港湾抽卡' },
      { type: 'animal', biome: 'ocean' },
      { type: 'animal', biome: 'wetland' },
    ],
    'branch_b2_tail',
    seBottomPts
  ).map((item, idx) => ({
    ...item,
    id: `branch_b2_${idx + 8}`,
  }));
  specs.push(...branchB2a, ...extB2a, branchB2Corner7, ...branchB2b);

  // 汇合点 B-C
  specs.push({
    id: 'n_hub_bc',
    type: 'animal',
    biome: 'polar',
    name: '极光港湾栖息地',
    x: 1940,
    y: 1680,
  });

  // 6. 岔路口 C：极地冰原或南境大峡谷（全图永久保留的核心命运分岔）
  specs.push({
    id: 'n_fork_c',
    type: 'fork',
    biome: 'polar',
    name: '命运岔路 · 极地冰原或南境峡谷',
    x: 1810,
    y: 1680,
    forkBranches: [
      {
        label: '极地冰原秘道',
        diceValues: [1, 3, 5],
        targetNodeId: 'branch_c1_1',
        description: '投出奇数 (1/3/5)：踏入极地冰原，蕴含全图唯一稀有【黄星】与黑星！',
      },
      {
        label: '南境魔鬼转盘',
        diceValues: [2, 4, 6],
        targetNodeId: 'branch_c2_1',
        description: '投出偶数 (2/4/6)：进入南境封闭大转盘！必须刚好停在【转盘出口】才能出圈，否则一直在里面兜转受罚！',
      },
    ],
  });

  // 岔路 C 分支 1（极地冰原内环，20 格，含唯一黄星 + 黑星 + 冰川奇遇回廊）
  const branchC1 = assignCoords(
    [
      { type: 'animal', biome: 'polar' },
      { type: 'animal', biome: 'polar' },
      { type: 'chance', biome: 'polar', name: '极光许愿' },
      { type: 'animal', biome: 'polar' },
      { type: 'star', biome: 'polar', starColor: 'yellow', name: '黄星·冰原契约(唯一)' },
      { type: 'chance', biome: 'polar', name: '冰晶百宝箱' },
      { type: 'boost', biome: 'polar', name: '极地雪橇(+2步)', stepDelta: 2 },
      { type: 'star', biome: 'polar', starColor: 'black', name: '黑星·雪原换乘' },
      { type: 'animal', biome: 'polar' },
      { type: 'chance', biome: 'polar', name: '冰川补给站' },
      { type: 'animal', biome: 'polar' },
      { type: 'chance', biome: 'polar', name: '极地生肖抽卡' },
      { type: 'animal', biome: 'polar' },
      { type: 'chance', biome: 'polar', name: '冰川斗兽祝福' },
      { type: 'chance', biome: 'polar', name: '极夜寻宝抽卡' },
      { type: 'chance', biome: 'polar', name: '极光祈福抽卡' },
      { type: 'animal', biome: 'polar' },
      { type: 'animal', biome: 'polar' },
      { type: 'animal', biome: 'polar' },
      { type: 'tax', biome: 'polar', name: '冰窟古宝(+400)', cashDelta: 400 },
    ],
    'branch_c1',
    samplePolylineWithTurns(
      [
        [1650, 1520],
        [1350, 1025],
        [790, 1025],
        [490, 1345],
        [700, 1560],
      ],
      20
    )
  );
  specs.push(...branchC1);

  // 死骑行动物格（断魂兽崖）：刚好踩中或被东侧陷阱箭头飞来此处时，当前骑行动物阵亡
  specs.push({
    id: 'n_kill_mount',
    type: 'kill_mount',
    biome: 'polar',
    name: '断魂兽崖(死坐骑)',
    x: 820,
    y: 1575,
  });

  // 岔路 C 分支 2（南境魔鬼大转盘：20 格正圆封闭跑道，停在出口格或踩中第 15 格逆流退回(-3步)方可出圈）
  const branchC2 = buildLoopPoints('branch_c2', 1220, 2120, 410, 410, [
    { type: 'animal', biome: 'savanna' },
    { type: 'tax', biome: 'mountain', name: '尖刺陷阱(-300)', cashDelta: -300 },
    { type: 'chance', biome: 'mountain', name: '转盘奇遇' },
    { type: 'animal', biome: 'mountain' },
    { type: 'slip', biome: 'savanna', name: '流沙倒滑(-2步)', stepDelta: -2 },
    { type: 'animal', biome: 'savanna' },
    { type: 'tax', biome: 'mountain', name: '噬金漩涡(-300)', cashDelta: -300 },
    { type: 'boost', biome: 'savanna', name: '转盘顺风(+2步)', stepDelta: 2 },
    { type: 'animal', biome: 'forest' },
    { type: 'star', biome: 'mountain', starColor: 'red', name: '红星·转盘决斗' },
    { type: 'tax', biome: 'mountain', name: '黑岩陷阱(-200)', cashDelta: -200 },
    { type: 'loop_exit', biome: 'forest', name: '转盘出口(出圈)', loopExitTargetId: 'seg_return_1' },
    { type: 'tax', biome: 'savanna', name: '转盘暗雷(-300)', cashDelta: -300 },
    { type: 'animal', biome: 'wetland' },
    { type: 'slip', biome: 'forest', name: '逆流退回(-3步)', stepDelta: -3 },
    { type: 'star', biome: 'mountain', starColor: 'green', name: '绿星·困兽觉醒' },
    { type: 'chance', biome: 'wetland', name: '转盘盲盒' },
    { type: 'animal', biome: 'savanna' },
    { type: 'boost', biome: 'savanna', name: '转盘加速(+3步)', stepDelta: 3 },
    { type: 'chance', biome: 'savanna', name: '转盘抽奖' },
  ]);
  specs.push(...branchC2);

  // 7. 汇合后归途大道 (6 格) -> 回到 n_start (150, 1680)
  const segReturn = lerpPoints('seg_return', 6, [725, 1680], [255, 1680], [
    { type: 'animal', biome: 'forest' },
    { type: 'chance', biome: 'forest', name: '终点前哨卡' },
    { type: 'slip', biome: 'wetland', name: '迷雾沼泽(-2步)', stepDelta: -2 },
    { type: 'animal', biome: 'wetland' },
    { type: 'animal', biome: 'forest' },
    { type: 'chance', biome: 'forest', name: '凯旋迎新抽卡' },
  ]);
  specs.push(...segReturn);

  // 构建连边关系
  const chain = (ids: string[]) => {
    for (let i = 0; i < ids.length - 1; i++) {
      edges.push([ids[i], ids[i + 1]]);
    }
  };

  chain([
    'n_start',
    ...segForestFirst10.map((n) => n.id),
    ...extForest.map((n) => n.id),
    ...segForest11To13.map((n) => n.id),
    segForest14.id,
    'n_fork_a',
  ]);
  edges.push(['n_fork_a', 'branch_a1_1']);
  edges.push(['n_fork_a', 'branch_a2_1']);
  chain([...branchA1.map((n) => n.id), 'n_hub_ab']);
  chain([...branchA2.map((n) => n.id), 'n_hub_ab']);
  chain(['n_hub_ab', ...segMountFirst5.map((n) => n.id), ...extMount.map((n) => n.id), segMount6.id, ...segWetRight.map((n) => n.id), 'n_trap_arrow', 'n_fork_b']);
  edges.push(['n_fork_b', 'branch_b1_1']);
  edges.push(['n_fork_b', 'branch_b2_1']);
  chain([...branchB1.map((n) => n.id), 'n_hub_bc']);
  chain([
    ...branchB2a.map((n) => n.id),
    ...extB2a.map((n) => n.id),
    branchB2Corner7.id,
    ...branchB2b.map((n) => n.id),
    'n_hub_bc',
  ]);
  chain(['n_hub_bc', 'n_fork_c']);
  edges.push(['n_fork_c', 'branch_c1_1']);
  // 先闭合转盘环路，再接入岔路入口，确保 branch_c2_1.prev[0] 落在转盘内部
  chain([...branchC2.map((n) => n.id), 'branch_c2_1']);
  edges.push(['n_fork_c', 'branch_c2_1']);
  chain([...branchC1.map((n) => n.id), 'n_kill_mount', segReturn[0].id]);
  chain([...segReturn.map((n) => n.id), 'n_start']);

  const nodeMap: Record<string, MapNode> = {};
  const nodes: MapNode[] = specs.map((s, index) => {
    const node: MapNode = {
      ...s,
      index,
      next: [],
      prev: [],
    };
    nodeMap[node.id] = node;
    return node;
  });

  for (const [from, to] of edges) {
    const u = nodeMap[from];
    const v = nodeMap[to];
    if (!u || !v) {
      throw new Error(`Invalid map edge: ${from} -> ${to}`);
    }
    if (!u.next.includes(to)) u.next.push(to);
    if (!v.prev.includes(from)) v.prev.push(from);
  }

  return nodes;
}

export const MAP_NODES: MapNode[] = buildMapNodes();

export const MAP_NODE_MAP: Record<string, MapNode> = Object.fromEntries(
  MAP_NODES.map((n) => [n.id, n])
);

export function getMapNode(nodeId: string, mapNodes?: MapNode[]): MapNode {
  const node = mapNodes
    ? mapNodes.find((n) => n.id === nodeId)
    : MAP_NODE_MAP[nodeId];
  if (!node) {
    throw new Error(`Unknown map node: ${nodeId}`);
  }
  return node;
}

function shuffleWithRng<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const CHANCE_NAMES_BY_BIOME: Record<BiomeType, string[]> = {
  forest: ['林间幸运抽奖', '树冠奇遇盲盒', '森林百兽礼包', '藤蔓惊喜抽卡'],
  savanna: ['草原狂欢抽奖', '大迁徙幸运盒', '猎豹驿站抽卡', '草原黄金盲盒'],
  ocean: ['深海漂流抽奖', '珊瑚神谕盲盒', '海湾潮汐抽卡', '沉船宝藏抽奖'],
  polar: ['极光许愿抽奖', '冰晶百宝盲盒', '雪原幸运抽卡', '冰川祈福礼盒'],
  mountain: ['山巅奇遇抽奖', '云海秘宝盲盒', '险峰补给抽卡', '峡谷神秘礼盒'],
  wetland: ['湿地潮汐抽奖', '芦苇幸运盲盒', '水乡奇遇抽卡', '秘境精灵礼盒'],
};

function getZoneIndex(nodeId: string): number {
  if (nodeId === 'n_start' || nodeId.startsWith('seg_forest_') || nodeId.startsWith('ext_forest_')) return 0;
  if (nodeId === 'n_fork_a' || nodeId.startsWith('branch_a1_')) return 1;
  if (nodeId.startsWith('branch_a2_')) return 2;
  if (
    nodeId === JAIL_NODE_ID ||
    nodeId.startsWith('seg_mount_') ||
    nodeId.startsWith('ext_mount_') ||
    nodeId.startsWith('seg_wet_') ||
    nodeId === 'n_trap_arrow'
  ) {
    return 3;
  }
  if (nodeId === 'n_fork_b' || nodeId.startsWith('branch_b1_') || nodeId.startsWith('branch_b2_') || nodeId.startsWith('ext_b2a_')) return 4;
  return 5; // n_hub_bc, n_fork_c, branch_c1_*, n_kill_mount, seg_return_*
}

/**
 * 在分段控制点折线上按位置均匀插值（带平滑圆角转弯）采样
 */
function samplePolylineWithTurns(waypoints: Array<[number, number]>, count: number): Array<[number, number]> {
  return sampleCurveUniform((t) => {
    const segCount = waypoints.length - 1;
    const raw = t * segCount;
    const idx = Math.min(segCount - 1, Math.floor(raw));
    const localT = raw - idx;
    const [x0, y0] = waypoints[idx];
    const [x1, y1] = waypoints[idx + 1];
    return [x0 + (x1 - x0) * localT, y0 + (y1 - y0) * localT];
  }, count, 240);
}

/**
 * 重新串接 A、B 两条合并单行链并精确重建相关节点的 next / prev 指针
 */
function relinkChainSegment(nodes: MapNode[], orderedIds: string[]): void {
  const byId: Record<string, MapNode> = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const inSet = new Set(orderedIds);

  // 清除中间段节点（不含两端锚点自身的外部出/入边）的串联关系后重建
  for (let i = 1; i < orderedIds.length - 1; i++) {
    const n = byId[orderedIds[i]];
    if (n) {
      n.next = [];
      n.prev = [];
    }
  }
  const head = byId[orderedIds[0]];
  const tail = byId[orderedIds[orderedIds.length - 1]];
  if (head) {
    head.next = [orderedIds[1]];
  }
  if (tail) {
    tail.prev = tail.prev.filter((id) => !inSet.has(id));
    tail.prev.unshift(orderedIds[orderedIds.length - 2]);
  }
  for (let i = 0; i < orderedIds.length - 1; i++) {
    const u = byId[orderedIds[i]];
    const v = byId[orderedIds[i + 1]];
    if (!u || !v) continue;
    if (!u.next.includes(v.id)) u.next.push(v.id);
    if (!v.prev.includes(u.id)) v.prev.push(u.id);
  }
}

/**
 * 将前两处分岔路（A、B）随机串联改为唯一必经单行道，只保留第 3 处分岔（极地 vs 魔鬼转盘），
 * 让所有玩家必须走满前面两条区域的所有格子。
 */
function mergeFrontTwoForksToSinglePaths(
  nodes: MapNode[],
  rng: () => number
): { singleAIds: string[]; bMode: 0 | 1 } {
  const byId: Record<string, MapNode> = Object.fromEntries(nodes.map((n) => [n.id, n]));

  const a1Ids = Array.from({ length: 19 }, (_, i) => `branch_a1_${i + 1}`);
  const a2Ids = Array.from({ length: 19 }, (_, i) => `branch_a2_${i + 1}`);
  const aOrderPick = Math.floor(rng() * 4);
  let singleAIds: string[];
  if (aOrderPick === 0) singleAIds = [...a1Ids, ...a2Ids];
  else if (aOrderPick === 1) singleAIds = [...a2Ids, ...a1Ids];
  else if (aOrderPick === 2) singleAIds = [...[...a2Ids].reverse(), ...a1Ids];
  else singleAIds = [...a1Ids, ...[...a2Ids].reverse()];

  const forkA = byId['n_fork_a'];
  if (forkA) {
    forkA.type = 'chance';
    forkA.name = '北境全览总入口';
    forkA.forkBranches = undefined;
  }
  relinkChainSegment(nodes, ['n_fork_a', ...singleAIds, JAIL_NODE_ID]);

  const b1Ids = Array.from({ length: 15 }, (_, i) => `branch_b1_${i + 1}`);
  const b2Ids = [
    ...Array.from({ length: 6 }, (_, i) => `branch_b2_${i + 1}`),
    'ext_b2a_1',
    'ext_b2a_2',
    'ext_b2a_3',
    'branch_b2_7',
    ...Array.from({ length: 15 }, (_, i) => `branch_b2_${i + 8}`),
  ];
  const bMode: 0 | 1 = rng() < 0.5 ? 0 : 1;
  const singleBIds = bMode === 0 ? [...b1Ids, ...b2Ids] : [...b2Ids, ...b1Ids];

  const forkB = byId['n_fork_b'];
  if (forkB) {
    forkB.type = 'chance';
    forkB.name = '东海盘龙汇流口';
    forkB.forkBranches = undefined;
  }
  relinkChainSegment(nodes, ['n_fork_b', ...singleBIds, 'n_hub_bc']);

  return { singleAIds, bMode };
}

function clampAndProtectWheel(node: MapNode): void {
  const maxY = node.x >= 1795 ? 2515 : 1715;
  node.x = Math.max(105, Math.min(2870, node.x));
  node.y = Math.max(98, Math.min(maxY, node.y));

  // 绝不允许任何非转盘节点侵入下方【南境魔鬼转盘】安全圆环
  const dx = node.x - WHEEL_CENTER_X;
  const dy = node.y - WHEEL_CENTER_Y;
  const dist = Math.hypot(dx, dy);
  if (dist < WHEEL_SAFE_RADIUS) {
    const scale = dist > 0.001 ? WHEEL_SAFE_RADIUS / dist : 1;
    node.x = Math.round(WHEEL_CENTER_X + (dist > 0.001 ? dx * scale : 0));
    node.y = Math.round(WHEEL_CENTER_Y + (dist > 0.001 ? dy * scale : -WHEEL_SAFE_RADIUS));
    node.x = Math.max(105, Math.min(2870, node.x));
    node.y = Math.max(98, Math.min(maxY, node.y));
  }
}

/**
 * 为除【南境魔鬼转盘 (branch_c2_*)】外的其余赛道生成每局随机变化的几何路线，
 * 并结合 A/B 区单路串联走向渲染清晰不交叉的大 S 型蛇形、深谷、拱门等轮廓。
 */
function deformNonWheelGeometry(
  nodes: MapNode[],
  singleAIds: string[],
  bMode: 0 | 1,
  rng: () => number
): void {
  const nodeById: Record<string, MapNode> = {};
  for (const n of nodes) nodeById[n.id] = n;

  const setPath = (ids: string[], pts: Array<[number, number]>) => {
    for (let i = 0; i < ids.length && i < pts.length; i++) {
      const n = nodeById[ids[i]];
      if (n) {
        n.x = pts[i][0];
        n.y = pts[i][1];
      }
    }
  };

  // 1. 左侧纵道 seg_forest_1..10 -> ext_forest_1..4 -> seg_forest_11..13 (x 控制在 <= 355，与北境大 S 道留足清晰河谷间距)
  const forestStyle = Math.floor(rng() * 5);
  const forestAmp = 95 + rng() * 95;
  const forestPts = sampleCurveUniform((t) => {
    const y = 1575 + (270 - 1575) * t;
    const bell = Math.sin(Math.PI * t);
    let dx = 0;
    if (forestStyle === 0) dx = forestAmp * Math.pow(bell, 0.85);
    else if (forestStyle === 1) dx = 85 * bell + 75 * Math.sin(2 * Math.PI * t) * bell;
    else if (forestStyle === 2) dx = forestAmp * (0.45 + 0.55 * Math.sin(3 * Math.PI * t)) * bell;
    else if (forestStyle === 3) dx = forestAmp * Math.min(1, Math.sin(Math.PI * t) * 1.35);
    else dx = 55 + forestAmp * 0.7 * Math.sin(Math.PI * t * 1.5) * bell;
    return [Math.min(350, 145 + Math.max(-18, dx)), y];
  }, 17);
  setPath(
    [
      ...Array.from({ length: 10 }, (_, i) => `seg_forest_${i + 1}`),
      ...Array.from({ length: 4 }, (_, i) => `ext_forest_${i + 1}`),
      'seg_forest_11',
      'seg_forest_12',
      'seg_forest_13',
    ],
    forestPts
  );

  // 2. 北境与中庭上半区 38 格全必经单行道（x >= 475，不与左侧森林纵道交叉）
  const mirrorA = rng() < 0.5;
  const yMidOffset = (rng() - 0.5) * 45;
  const yDeepOffset = (rng() - 0.5) * 55;
  const xTurnRight = 1790 + Math.round((rng() - 0.5) * 90);
  const xTurnLeft = 560 + Math.round((rng() - 0.5) * 55);
  const waypointsA: Array<[number, number]> = mirrorA
    ? [
        [435, 210],
        [495, 735 + yDeepOffset],
        [1080, 775 + yDeepOffset],
        [xTurnRight, 735 + yDeepOffset],
        [xTurnRight + 75, 585 + yMidOffset],
        [xTurnRight - 10, 445 + yMidOffset],
        [1140, 465 + yMidOffset],
        [xTurnLeft + 40, 445 + yMidOffset],
        [xTurnLeft - 60, 290],
        [xTurnLeft + 30, 125],
        [1240, 115 + Math.round(yMidOffset * 0.4)],
        [1880, 155],
      ]
    : [
        [435, 130],
        [1140, 115 + Math.round(yMidOffset * 0.4)],
        [xTurnRight, 135],
        [xTurnRight + 75, 290],
        [xTurnRight - 20, 445 + yMidOffset],
        [1120, 465 + yMidOffset],
        [xTurnLeft, 455 + yMidOffset],
        [xTurnLeft - 60, 615 + yDeepOffset * 0.5],
        [xTurnLeft + 45, 765 + yDeepOffset],
        [1210, 790 + yDeepOffset],
        [1845, 735 + yDeepOffset],
        [1940, 345],
      ];
  const singleAPts = samplePolylineWithTurns(waypointsA, singleAIds.length);
  setPath(singleAIds, singleAPts);

  // 3. 东北山地横向走廊 seg_mount_1..5 + ext_mount_1..2 (7 格，seg_mount_6 保持东北起点)
  const mountStyle = Math.floor(rng() * 3);
  const mountAmp = 52 + rng() * 40;
  const mountPts = sampleCurveUniform((t) => {
    const x = 2095 + (2665 - 2095) * t;
    const env = Math.sin(Math.PI * t);
    let y = 160;
    if (mountStyle === 0) y = 140 + mountAmp * env;
    else if (mountStyle === 1) y = 195 - mountAmp * env;
    else y = 165 + mountAmp * Math.sin(2 * Math.PI * t) * (0.4 + 0.6 * env);
    return [x, Math.max(100, Math.min(265, y))];
  }, 7);
  setPath(
    [
      ...Array.from({ length: 5 }, (_, i) => `seg_mount_${i + 1}`),
      'ext_mount_1',
      'ext_mount_2',
    ],
    mountPts
  );

  // 4. 东侧湿地/海湾走廊 seg_wet_1..12 + n_trap_arrow (13 格，大幅盘旋至中庭东腹地)
  const wetStyle = Math.floor(rng() * 4);
  const wetSwing = 360 + rng() * 240;
  const wetPts = sampleCurveUniform((t) => {
    const y = 265 + (860 - 265) * t;
    const bell = Math.sin(Math.PI * t);
    let x = 2820;
    if (wetStyle === 0) x = 2825 - wetSwing * Math.pow(bell, 0.85);
    else if (wetStyle === 1) x = 2540 + 285 * Math.cos(1.9 * Math.PI * t);
    else if (wetStyle === 2) x = 2820 - wetSwing * (0.5 + 0.5 * Math.sin(3 * Math.PI * t)) * bell;
    else x = 2710 - wetSwing * 0.65 * bell + 145 * Math.sin(3 * Math.PI * t) * bell;
    return [Math.max(2125, Math.min(2860, x)), y];
  }, 13);
  setPath(
    [...Array.from({ length: 12 }, (_, i) => `seg_wet_${i + 1}`), 'n_trap_arrow'],
    wetPts
  );

  // 5. 东南与中庭右侧合并大环道 B 区（15 格深海 B1 + 25 格东南大海岸 B2，彻底铺满中庭偏右及右下角大片区）
  const bWave = (rng() - 0.5) * 90;
  const bInnerStyle = Math.floor(rng() * 3);
  const bSeStyle = Math.floor(rng() * 3);
  const b1Ids = Array.from({ length: 15 }, (_, i) => `branch_b1_${i + 1}`);
  const b2EastIds = [
    ...Array.from({ length: 6 }, (_, i) => `branch_b2_${i + 1}`),
    'ext_b2a_1',
    'ext_b2a_2',
    'ext_b2a_3',
  ];
  const b2SouthIds = Array.from({ length: 15 }, (_, i) => `branch_b2_${i + 8}`);

  if (bMode === 0) {
    // 方式 0：先深入中庭偏右腹地 B1 (15格) -> 再沿东岸下东南底角 (2820, 2460) -> 蛇形横扫右下角大片领土 -> 回极光港
    const b1Pts = samplePolylineWithTurns(
      bInnerStyle === 0
        ? [
            [2700, 965],
            [2120, 945 + bWave * 0.4],
            [1640, 1085],
            [1640, 1390],
            [2180, 1485 + bWave * 0.3],
            [2720, 1185],
          ]
        : bInnerStyle === 1
          ? [
              [2700, 975],
              [2360, 1290],
              [1720, 955],
              [1640, 1275],
              [2160, 1515],
              [2710, 1190],
            ]
          : [
              [2700, 965],
              [1740, 960],
              [1645, 1340],
              [2070, 1500],
              [2320, 1210],
              [2715, 1185],
            ],
      15
    );
    setPath(b1Ids, b1Pts);

    const b2PtsEast = sampleCurveUniform((t) => {
      const y = 1315 + (2320 - 1315) * t;
      const x = 2820 - (60 + Math.abs(bWave * 0.55)) * Math.sin(Math.PI * t);
      return [x, y];
    }, 9);
    setPath(b2EastIds, b2PtsEast);

    const b2PtsSouth = samplePolylineWithTurns(
      bSeStyle === 0
        ? [
            [2695, 2475],
            [1845, 2475],
            [1845, 2195],
            [2550, 2185],
            [2555, 1895],
            [2050, 1790],
          ]
        : bSeStyle === 1
          ? [
              [2695, 2470],
              [2240, 2475],
              [2240, 2135],
              [1845, 2145],
              [1850, 2445],
              [2065, 1840],
            ]
          : [
              [2700, 2465],
              [2635, 1980],
              [2330, 1985],
              [2315, 2465],
              [1845, 2465],
              [1880, 1840],
            ],
      15
    );
    setPath(b2SouthIds, b2PtsSouth);
  } else {
    // 方式 1：先东岸直下东南底角 -> 蛇形横扫右下角后从右腹上升 -> B1 (15格) 深探中庭红箭头腹地 -> 回极光港
    const b2PtsEast = sampleCurveUniform((t) => {
      const y = 1045 + (2325 - 1045) * t;
      const x = 2820 + bWave * 0.6 * Math.sin(Math.PI * t);
      return [Math.max(2660, Math.min(2865, x)), y];
    }, 9);
    setPath(b2EastIds, b2PtsEast);

    const b2PtsSouth = samplePolylineWithTurns(
      bSeStyle === 0
        ? [
            [2700, 2475],
            [1845, 2475],
            [1845, 2150],
            [2490, 2145],
            [2500, 1850],
            [2250, 1795],
            [2475, 1595],
          ]
        : [
            [2700, 2470],
            [2180, 2475],
            [1850, 2295],
            [2235, 1965],
            [1870, 1870],
            [2505, 1815],
            [2490, 1585],
          ],
      15
    );
    setPath(b2SouthIds, b2PtsSouth);

    const b1Pts = samplePolylineWithTurns(
      bInnerStyle === 0
        ? [
            [2525, 1455],
            [2580, 1085 + bWave * 0.3],
            [2050, 940],
            [1635, 1110],
            [1685, 1445],
            [1935, 1565],
          ]
        : [
            [2495, 1455],
            [2140, 1345],
            [2525, 1030],
            [1910, 945],
            [1640, 1265],
            [1930, 1560],
          ],
      15
    );
    setPath(b1Ids, b1Pts);
  }

  // 6. 中下极地/山谷通道 branch_c1_1..20 + n_kill_mount (21 格) —— 在左中庭 ([415..1545, 955..1560]) 自由盘旋，与右中庭 B1 留出宽裕通道
  const c1Style = Math.floor(rng() * 5);
  const c1Peak = 370 + rng() * 145;
  const c1Pts = sampleCurveUniform((t) => {
    const xBase = 1660 + (775 - 1660) * t;
    const x = xBase - 315 * Math.sin(Math.PI * t);
    const bell = Math.sin(Math.PI * t);
    let y = 1495;
    if (c1Style === 0) y = 1510 + 50 * t - c1Peak * Math.pow(bell, 0.8);
    else if (c1Style === 1) y = 1320 - 275 * bell + 210 * Math.sin(2.5 * Math.PI * t) * (0.35 + 0.65 * bell);
    else if (c1Style === 2) y = 1510 - c1Peak * Math.min(1, Math.sin(Math.PI * t) * 1.55);
    else if (c1Style === 3) y = 1530 - c1Peak * 0.95 * Math.sin(Math.PI * Math.pow(t, 1.45));
    else y = 1445 - c1Peak * 0.68 * bell - 155 * Math.cos(3 * Math.PI * t) * bell;
    return [Math.max(415, Math.min(1560, x)), Math.max(955, Math.min(1560, y))];
  }, 21);
  setPath(
    [...Array.from({ length: 20 }, (_, i) => `branch_c1_${i + 1}`), 'n_kill_mount'],
    c1Pts
  );

  // 7. 归途大道 seg_return_1..6
  const retStyle = Math.floor(rng() * 3);
  const retAmp = 45 + rng() * 45;
  const retSign = rng() > 0.5 ? 1 : -1;
  const retPts = sampleCurveUniform((t) => {
    const x = 695 + (255 - 695) * t;
    const bell = Math.sin(Math.PI * t);
    const y =
      retStyle === 0
        ? 1665 - retAmp * bell
        : retStyle === 1
          ? 1660 + retSign * 40 * Math.sin(2 * Math.PI * t) * bell
          : 1645 - retAmp * 0.7 * Math.pow(bell, 0.7);
    return [x, Math.max(1585, Math.min(1705, y))];
  }, 6);
  setPath(
    Array.from({ length: 6 }, (_, i) => `seg_return_${i + 1}`),
    retPts
  );

  // 8. 防重叠松弛与边界/转盘保护（确保任意节点两两距离 >= MIN_NODE_SPACING）
  const fixedIds = new Set<string>([
    'n_start',
    'seg_forest_14',
    'seg_mount_6',
    'branch_b2_7',
    'n_fork_a',
    'n_hub_ab',
    'n_fork_b',
    'n_hub_bc',
    'n_fork_c',
  ]);
  const isFixed = (n: MapNode) => n.id.startsWith('branch_c2_') || fixedIds.has(n.id);

  for (const n of nodes) {
    if (!n.id.startsWith('branch_c2_')) {
      clampAndProtectWheel(n);
    }
  }

  for (let iter = 0; iter < 24; iter++) {
    let moved = false;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const aFixed = isFixed(a);
        const bFixed = isFixed(b);
        if (aFixed && bFixed) continue;

        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy);
        if (dist < MIN_NODE_SPACING) {
          moved = true;
          if (dist < 0.5) {
            dx = 1;
            dy = 0.5;
            dist = Math.hypot(dx, dy);
          }
          const push = (MIN_NODE_SPACING - dist) * 0.55;
          const ux = dx / dist;
          const uy = dy / dist;
          if (!aFixed && !bFixed) {
            a.x = Math.round(a.x - ux * push);
            a.y = Math.round(a.y - uy * push);
            b.x = Math.round(b.x + ux * push);
            b.y = Math.round(b.y + uy * push);
          } else if (aFixed && !bFixed) {
            b.x = Math.round(b.x + ux * push * 1.8);
            b.y = Math.round(b.y + uy * push * 1.8);
          } else if (!aFixed && bFixed) {
            a.x = Math.round(a.x - ux * push * 1.8);
            a.y = Math.round(a.y - uy * push * 1.8);
          }
          if (!a.id.startsWith('branch_c2_')) clampAndProtectWheel(a);
          if (!b.id.startsWith('branch_c2_')) clampAndProtectWheel(b);
        }
      }
    }
    if (!moved) break;
  }
}

/**
 * 为新开的一局生成动态地形：
 * - 严格保留下方【南境魔鬼大转盘 (branch_c2_*)】与 4 个出发角坐标不变；
 * - 每次随机将前两处分岔路（A/B）串联改为必经单行道，只保留第 3 处（极地 vs 魔鬼转盘）分岔；
 * - 对除转盘外的全部走廊应用每局随机变化的蛇形/S弯/拱弧轮廓；
 * - 随机轮转 6 大生态主题，打乱非锚点格并重置「飞跃陷阱 -> 死骑行动物」连线。
 */
export function generateDynamicMapNodes(rng: () => number = Math.random): MapNode[] {
  const nodes: MapNode[] = MAP_NODES.map((n) => ({
    ...n,
    next: [...n.next],
    prev: [...n.prev],
    forkBranches: n.forkBranches ? n.forkBranches.map((b) => ({ ...b, diceValues: [...b.diceValues] })) : undefined,
  }));

  // 0. 将前 2 处分岔路随机串联成唯一必经单行道，并据此生成非转盘几何走势
  const { singleAIds, bMode } = mergeFrontTwoForksToSinglePaths(nodes, rng);
  deformNonWheelGeometry(nodes, singleAIds, bMode, rng);

  // 1. 为除转盘外的 6 个生态分区随机分配 6 种生态主题
  const allBiomes: BiomeType[] = shuffleWithRng(
    ['forest', 'savanna', 'ocean', 'mountain', 'wetland', 'polar'],
    rng
  );
  for (const node of nodes) {
    if (node.id.startsWith('branch_c2_')) continue;
    node.biome = allBiomes[getZoneIndex(node.id)];
  }

  // 2. 收集除转盘与固定锚点外的所有可重排节点索引
  const isAnchor = (n: MapNode) =>
    n.id.startsWith('branch_c2_') ||
    n.type === 'start' ||
    n.type === 'fork' ||
    n.type === 'jail' ||
    n.type === 'star' ||
    n.id === 'n_hub_bc';

  const movableIndices: number[] = [];
  for (let i = 0; i < nodes.length; i++) {
    if (!isAnchor(nodes[i])) {
      movableIndices.push(i);
    }
  }

  interface TilePayload {
    type: TileType;
    name: string;
    stepDelta?: number;
    cashDelta?: number;
  }

  const normalPayloads: TilePayload[] = [];
  let killMountPayload: TilePayload | null = null;
  let trapFlyPayload: TilePayload | null = null;

  for (const idx of movableIndices) {
    const n = nodes[idx];
    const payload: TilePayload = {
      type: n.type,
      name: n.name,
      stepDelta: n.stepDelta,
      cashDelta: n.cashDelta,
    };
    if (n.type === 'kill_mount' && !killMountPayload) {
      killMountPayload = payload;
    } else if (n.type === 'trap_fly' && !trapFlyPayload) {
      trapFlyPayload = payload;
    } else {
      normalPayloads.push(payload);
    }
  }

  // 3. 随机设置本局「断魂兽崖(死坐骑)」与「飞跃陷阱(箭头直飞过去)」的位置，优先拉开跨度 >= 950px
  const shuffledSlotIndices = shuffleWithRng(movableIndices, rng);
  const killSlotIdx = shuffledSlotIndices.shift()!;
  const killNode = nodes[killSlotIdx];

  const farSlotChoices = shuffledSlotIndices.filter((idx) => {
    const candidate = nodes[idx];
    return Math.hypot(candidate.x - killNode.x, candidate.y - killNode.y) >= 950;
  });
  const trapPool = farSlotChoices.length > 0 ? farSlotChoices : shuffledSlotIndices;
  const trapSlotIdx = trapPool[Math.floor(rng() * trapPool.length)];
  const remainingSlotIndices = shuffledSlotIndices.filter((idx) => idx !== trapSlotIdx);

  const applyPayload = (node: MapNode, p: TilePayload, flyTargetId?: string) => {
    node.type = p.type;
    node.stepDelta = p.stepDelta;
    node.cashDelta = p.cashDelta;
    node.flyTargetNodeId = flyTargetId;
    if (p.type === 'animal') {
      node.name = '动物栖息地';
    } else if (p.type === 'chance') {
      const pool = CHANCE_NAMES_BY_BIOME[node.biome];
      node.name = pool[Math.floor(rng() * pool.length)];
    } else {
      node.name = p.name;
    }
  };

  applyPayload(nodes[killSlotIdx], killMountPayload ?? { type: 'kill_mount', name: '断魂兽崖(死坐骑)' });
  applyPayload(
    nodes[trapSlotIdx],
    trapFlyPayload ?? { type: 'trap_fly', name: '断魂飞跃陷阱' },
    nodes[killSlotIdx].id
  );

  // 4. 其余非锚点格全部打乱重铺
  const shuffledPayloads = shuffleWithRng(normalPayloads, rng);
  for (let i = 0; i < remainingSlotIndices.length; i++) {
    applyPayload(nodes[remainingSlotIndices[i]], shuffledPayloads[i]);
  }

  return nodes;
}

/**
 * 沿地图方向进行 BFS，严格查找距离 startNodeId 最近的动物格，并返回从 startNodeId 到目标格的路径。
 */
export function findNearestAnimalWithPath(
  board: Record<string, BoardTileState>,
  startNodeId: string,
  direction: 'forward' | 'backward',
  mapNodes?: MapNode[]
): { targetTileId: string; path: string[] } | null {
  const visited = new Set<string>([startNodeId]);
  const parentMap: Record<string, string> = {};
  const queue: string[] = [];

  const startNode = getMapNode(startNodeId, mapNodes);
  const firstNeighbors = direction === 'forward' ? startNode.next : startNode.prev;
  for (const nextId of firstNeighbors) {
    if (!visited.has(nextId)) {
      visited.add(nextId);
      parentMap[nextId] = startNodeId;
      queue.push(nextId);
    }
  }

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const tileState = board[currentId];
    const node = getMapNode(currentId, mapNodes);
    if (node.type === 'animal' && tileState?.animalId) {
      const path: string[] = [];
      let cur: string | undefined = currentId;
      while (cur) {
        path.unshift(cur);
        cur = parentMap[cur];
      }
      return { targetTileId: currentId, path };
    }
    const neighbors = direction === 'forward' ? node.next : node.prev;
    for (const nextId of neighbors) {
      if (!visited.has(nextId)) {
        visited.add(nextId);
        parentMap[nextId] = currentId;
        queue.push(nextId);
      }
    }
  }

  return null;
}

export function findNearestAnimalTile(
  board: Record<string, BoardTileState>,
  startNodeId: string,
  direction: 'forward' | 'backward',
  mapNodes?: MapNode[]
): string | null {
  return findNearestAnimalWithPath(board, startNodeId, direction, mapNodes)?.targetTileId ?? null;
}

/**
 * 蓝星 / 黄星核心检索：
 * 1) 先沿棋盘 direction 方向 BFS 锁定在你前方（蓝星）或后方（黄星）最近的一名未破产对手玩家；
 * 2) 再从该玩家当前所站格子出发，沿同一 direction 一格一格搜寻最近的一格动物，返回完整的阶段扫描路径。
 */
export function findStarTargetFromNeighborPlayer(
  board: Record<string, BoardTileState>,
  players: PlayerState[],
  actorPlayerId: string,
  direction: 'forward' | 'backward',
  starColor: 'blue' | 'yellow',
  mapNodes?: MapNode[]
): StarScanPlan | null {
  const actor = players.find((p) => p.id === actorPlayerId);
  if (!actor) return null;

  const opponents = players.filter((p) => p.id !== actorPlayerId && !p.bankrupt);
  let refPlayer: PlayerState | undefined;
  let playerSearchPath: string[] = [actor.position];

  if (opponents.length > 0) {
    const visited = new Set<string>([actor.position]);
    const parentMap: Record<string, string> = {};
    const queue: string[] = [];
    const startNode = getMapNode(actor.position, mapNodes);
    const firstNeighbors = direction === 'forward' ? startNode.next : startNode.prev;

    for (const nextId of firstNeighbors) {
      if (!visited.has(nextId)) {
        visited.add(nextId);
        parentMap[nextId] = actor.position;
        queue.push(nextId);
      }
    }

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const matched = opponents.find((op) => op.position === currentId);
      if (matched) {
        refPlayer = matched;
        const path: string[] = [];
        let cur: string | undefined = currentId;
        while (cur) {
          path.unshift(cur);
          cur = parentMap[cur];
        }
        playerSearchPath = path;
        break;
      }
      const node = getMapNode(currentId, mapNodes);
      const neighbors = direction === 'forward' ? node.next : node.prev;
      for (const nextId of neighbors) {
        if (!visited.has(nextId)) {
          visited.add(nextId);
          parentMap[nextId] = currentId;
          queue.push(nextId);
        }
      }
    }

    // 若所有对手恰好与触发者同处一格，直接选用同格第一个对手
    if (!refPlayer) {
      refPlayer = opponents[0];
      playerSearchPath = [actor.position];
    }
  } else {
    refPlayer = actor;
  }

  const animalRes = findNearestAnimalWithPath(board, refPlayer.position, direction, mapNodes);
  if (!animalRes) return null;

  const tileState = board[animalRes.targetTileId];
  if (!tileState?.animalId) return null;

  return {
    starColor,
    refPlayerId: refPlayer.id,
    refPlayerName: refPlayer.name,
    refPlayerEmoji: refPlayer.avatarEmoji,
    refPlayerColor: refPlayer.color,
    refPlayerPos: refPlayer.position,
    playerSearchPath,
    animalSearchPath: animalRes.path,
    targetTileId: animalRes.targetTileId,
    animalId: tileState.animalId,
    ownerId: tileState.ownerId,
  };
}
