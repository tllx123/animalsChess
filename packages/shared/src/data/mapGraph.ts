import type {
  BiomeType,
  BoardTileState,
  ForkBranch,
  MapNode,
  PlayerState,
  StarColor,
  StarScanCursor,
  StarScanPlan,
  TileType,
} from '../types.js';
import { ANIMALS } from './animals/index.js';

export const JAIL_NODE_ID = 'n_hub_ab';
export const SOUTH_JAIL_NODE_ID = 'n_jail_south';
export const JAIL_NODE_IDS: readonly string[] = [JAIL_NODE_ID, SOUTH_JAIL_NODE_ID];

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

export const BOARD_WIDTH = 3360;
export const BOARD_HEIGHT = 2960;
export const WHEEL_CENTER_X = 1480;
export const WHEEL_CENTER_Y = 2360;
export const WHEEL_RADIUS = 410;
export const WHEEL_SAFE_RADIUS = 545;
export const CROSS_CENTER_X = 480;
export const CROSS_CENTER_Y = 2500;
export const CROSS_ARM = 110;
export const CROSS_SAFE_RADIUS = 225;
export const MIN_NODE_SPACING = 100;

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

const BRANCH_A1_IDS: string[] = [
  ...Array.from({ length: 12 }, (_, i) => `branch_a1_${i + 1}`),
  'n_black_star_north',
  ...Array.from({ length: 6 }, (_, i) => `branch_a1_${i + 14}`),
];

const BRANCH_B2_SOUTH_IDS: string[] = [
  ...Array.from({ length: 3 }, (_, i) => `branch_b2_${i + 8}`),
  SOUTH_JAIL_NODE_ID,
  ...Array.from({ length: 3 }, (_, i) => `branch_b2_${i + 12}`),
  'n_black_star_east',
  ...Array.from({ length: 8 }, (_, i) => `branch_b2_${i + 15}`),
];

export function buildMapNodes(options?: { crossStartLoop?: boolean }): MapNode[] {
  const crossEnabled = options?.crossStartLoop !== false;
  const specs: SpecTile[] = [];
  const edges: Array<[string, string]> = [];

  // 1. 西南出发角 (大棋盘底部左下角)
  specs.push({
    id: 'n_start',
    type: 'start',
    biome: 'forest',
    name: '西南·森林起点',
    x: 185,
    y: 2740,
  });

  // 2. 翠绿森林主路：左侧蜿蜒向上 (seg_forest_1..10 -> n_black_star_west -> n_diamond_west -> ext_forest_1..2 -> n_red_star_west -> ext_forest_3..4 -> seg_forest_11..14)
  const forestArcPts = sampleCatmullRomUniform(
    [
      [185, 2600],
      [345, 1940],
      [255, 1180],
      [355, 580],
      [195, 325],
    ],
    20
  );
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
      { type: 'animal', biome: 'forest' },
    ],
    'seg_forest',
    forestArcPts.slice(0, 10)
  );
  const blackStarWest: SpecTile = {
    id: 'n_black_star_west',
    type: 'star',
    biome: 'forest',
    starColor: 'black',
    name: '黑星·森林换乘',
    x: forestArcPts[10][0],
    y: forestArcPts[10][1],
  };
  const diamondWest: SpecTile = {
    id: 'n_diamond_west',
    type: 'tax',
    biome: 'forest',
    name: '西翼璀璨钻石',
    cashDelta: 1000,
    x: forestArcPts[11][0],
    y: forestArcPts[11][1],
  };
  const extForestFirst2 = assignCoords(
    [
      { type: 'animal', biome: 'forest' },
      { type: 'animal', biome: 'forest' },
    ],
    'ext_forest',
    forestArcPts.slice(12, 14)
  );
  const redStarWest: SpecTile = {
    id: 'n_red_star_west',
    type: 'star',
    biome: 'forest',
    starColor: 'red',
    name: '红星·西林擂台',
    x: forestArcPts[14][0],
    y: forestArcPts[14][1],
  };
  const extForestLast2 = assignCoords(
    [
      { type: 'animal', biome: 'forest' },
      { type: 'animal', biome: 'forest' },
    ],
    'ext_forest_b',
    forestArcPts.slice(15, 17)
  ).map((item, idx) => ({ ...item, id: `ext_forest_${idx + 3}` }));
  const extForest = [...extForestFirst2, ...extForestLast2];
  const segForest11To13 = assignCoords(
    [
      { type: 'animal', biome: 'forest' },
      { type: 'animal', biome: 'forest' },
      { type: 'chance', biome: 'forest', name: '林间风信' },
    ],
    'seg_forest_tail',
    forestArcPts.slice(17, 20)
  ).map((item, idx) => ({ ...item, id: `seg_forest_${11 + idx}` }));
  const segForest14: SpecTile = {
    id: 'seg_forest_14',
    type: 'start',
    biome: 'savanna',
    name: '西北·草原起点',
    x: 185,
    y: 195,
  };
  specs.push(
    ...segForestFirst10,
    blackStarWest,
    diamondWest,
    ...extForestFirst2,
    redStarWest,
    ...extForestLast2,
    ...segForest11To13,
    segForest14
  );

  // 3. 岔路口 A（静态图保持分岔；动态随机切换为单行或分岔）
  specs.push({
    id: 'n_fork_a',
    type: 'fork',
    biome: 'savanna',
    name: '命运岔路 · 草原或雨林',
    x: 325,
    y: 155,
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

  // 岔路 A 分支 1（外环草原大道，19 格：减掉 1 个冗余抽卡格给新增黑星，间距宽松柔和）
  const branchA1Pts = sampleCatmullRomUniform(
    [
      [455, 155],
      [855, 98],
      [1290, 235],
      [1745, 98],
      [2120, 155],
    ],
    19
  );
  const branchA1Part1 = assignCoords(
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
    ],
    'branch_a1',
    branchA1Pts.slice(0, 12)
  );
  const blackStarNorth: SpecTile = {
    id: 'n_black_star_north',
    type: 'star',
    biome: 'savanna',
    starColor: 'black',
    name: '黑星·草原换乘',
    x: branchA1Pts[12][0],
    y: branchA1Pts[12][1],
  };
  const branchA1Part2 = assignCoords(
    [
      { type: 'animal', biome: 'savanna' },
      { type: 'chance', biome: 'savanna', name: '草原幸运抽奖' },
      { type: 'animal', biome: 'savanna' },
      { type: 'animal', biome: 'savanna' },
      { type: 'animal', biome: 'savanna' },
      { type: 'animal', biome: 'savanna' },
    ],
    'branch_a1_tail',
    branchA1Pts.slice(13, 19)
  ).map((item, idx) => ({ ...item, id: `branch_a1_${idx + 14}` }));
  const branchA1 = [...branchA1Part1, blackStarNorth, ...branchA1Part2];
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
      { type: 'animal', biome: 'forest' },
      { type: 'animal', biome: 'forest' },
      { type: 'chance', biome: 'wetland', name: '雨林宝库抽卡' },
      { type: 'animal', biome: 'forest' },
      { type: 'animal', biome: 'wetland' },
      { type: 'animal', biome: 'forest' },
    ],
    'branch_a2',
    sampleCatmullRomUniform(
      [
        [425, 285],
        [780, 745],
        [1340, 825],
        [1820, 725],
        [2170, 355],
      ],
      19
    )
  );
  specs.push(...branchA2);

  // 汇合点 A-B：北境核心「北境收容监狱」（路过探监安全，被抓关押在此停 3 回合）
  specs.push({
    id: JAIL_NODE_ID,
    type: 'jail',
    biome: 'mountain',
    name: '北境收容监狱',
    x: 2235,
    y: 235,
  });

  // 4. 险峻山地与湿地走廊
  const segMountFirst5 = assignCoords(
    [
      { type: 'tax', biome: 'mountain', name: '雪山遗落宝箱', cashDelta: 300 },
      { type: 'chance', biome: 'mountain', name: '雪峰补给' },
      { type: 'chance', biome: 'mountain', name: '山巅奇遇' },
      { type: 'animal', biome: 'mountain' },
      { type: 'star', biome: 'mountain', starColor: 'black', name: '黑星·山巅换乘' },
    ],
    'seg_mount',
    sampleCatmullRomUniform([[2355, 175], [2595, 215], [2795, 195]], 5)
  );
  const extMount = assignCoords(
    [
      { type: 'animal', biome: 'mountain' },
      { type: 'animal', biome: 'mountain' },
    ],
    'ext_mount',
    sampleCatmullRomUniform([[2905, 175], [3010, 170]], 2)
  );
  const segMount6: SpecTile = {
    id: 'seg_mount_6',
    type: 'start',
    biome: 'mountain',
    name: '东北·山海起点',
    x: 3120,
    y: 175,
  };
  const wetArcPts = sampleCatmullRomUniform(
    [
      [3175, 305],
      [2680, 485],
      [2665, 795],
      [2960, 945],
    ],
    13
  );
  const segWetFirst6 = assignCoords(
    [
      { type: 'chance', biome: 'wetland', name: '芦苇盲盒' },
      { type: 'chance', biome: 'wetland', name: '湿地潮汐' },
      { type: 'animal', biome: 'wetland' },
      { type: 'animal', biome: 'wetland' },
      { type: 'animal', biome: 'ocean' },
      { type: 'chance', biome: 'ocean', name: '海湾漂流瓶' },
    ],
    'seg_wet',
    wetArcPts.slice(0, 6)
  );
  const redStarEast: SpecTile = {
    id: 'n_red_star_east',
    type: 'star',
    biome: 'ocean',
    starColor: 'red',
    name: '红星·东海决斗',
    x: wetArcPts[6][0],
    y: wetArcPts[6][1],
  };
  const segWetLast6 = assignCoords(
    [
      { type: 'chance', biome: 'wetland', name: '海湾奇遇抽卡' },
      { type: 'animal', biome: 'wetland' },
      { type: 'chance', biome: 'ocean', name: '珊瑚星运占卜' },
      { type: 'animal', biome: 'ocean' },
      { type: 'animal', biome: 'wetland' },
      { type: 'animal', biome: 'ocean' },
    ],
    'seg_wet_tail',
    wetArcPts.slice(7, 13)
  ).map((item, idx) => ({ ...item, id: `seg_wet_${idx + 7}` }));
  specs.push(...segMountFirst5, ...extMount, segMount6, ...segWetFirst6, redStarEast, ...segWetLast6);

  // 飞跃断魂陷阱格
  specs.push({
    id: 'n_trap_arrow',
    type: 'trap_fly',
    biome: 'ocean',
    name: '断魂飞跃陷阱',
    x: 3065,
    y: 1015,
    flyTargetNodeId: 'n_kill_mount',
  });

  // 5. 岔路口 B：深海或海岸
  specs.push({
    id: 'n_fork_b',
    type: 'fork',
    biome: 'ocean',
    name: '命运岔路 · 深海宝库或海岸线',
    x: 3175,
    y: 1135,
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
    sampleCatmullRomUniform(
      [
        [3040, 1145],
        [2490, 1110],
        [2040, 1280],
        [2110, 1590],
        [2185, 1685],
      ],
      15
    )
  );
  specs.push(...branchB1);

  // 岔路 B 分支 2（东南底角与右下广袤海岸大环，26 格：含右侧钻石格 n_diamond_east）
  const eastDownPts = sampleCatmullRomUniform(
    [[3175, 1270], [3125, 1900], [3175, 2530]],
    10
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
  const diamondEast: SpecTile = {
    id: 'n_diamond_east',
    type: 'tax',
    biome: 'ocean',
    name: '东翼璀璨钻石',
    cashDelta: 1000,
    x: eastDownPts[6][0],
    y: eastDownPts[6][1],
  };
  const extB2a = assignCoords(
    [
      { type: 'animal', biome: 'ocean' },
      { type: 'chance', biome: 'ocean', name: '海湾秘宝抽卡' },
      { type: 'animal', biome: 'wetland' },
    ],
    'ext_b2a',
    eastDownPts.slice(7, 10)
  );
  const branchB2Corner7: SpecTile = {
    id: 'branch_b2_7',
    type: 'start',
    biome: 'ocean',
    name: '东南·海岸起点',
    x: 3175,
    y: 2675,
  };
  const seBottomPts = sampleCatmullRomUniform(
    [
      [3045, 2720],
      [2525, 2710],
      [2145, 2490],
      [2565, 2320],
      [2685, 2005],
      [2235, 1905],
    ],
    16
  );
  const southJail: SpecTile = {
    id: SOUTH_JAIL_NODE_ID,
    type: 'jail',
    biome: 'ocean',
    name: '南境收容监狱',
    x: seBottomPts[3][0],
    y: seBottomPts[3][1],
  };
  const branchB2bPart1 = assignCoords(
    [
      { type: 'animal', biome: 'wetland' },
      { type: 'chance', biome: 'wetland', name: '潮间带盲盒' },
      { type: 'animal', biome: 'wetland' },
      { type: 'chance', biome: 'ocean', name: '贝壳占卜' },
      { type: 'animal', biome: 'ocean' },
      { type: 'chance', biome: 'wetland', name: '灯塔馈赠' },
      { type: 'animal', biome: 'ocean' },
    ],
    'branch_b2_tail_a',
    seBottomPts.slice(0, 7)
  ).map((item, idx) =>
    idx === 3
      ? southJail
      : {
          ...item,
          id: `branch_b2_${idx + 8}`,
        }
  );
  const blackStarEast: SpecTile = {
    id: 'n_black_star_east',
    type: 'star',
    biome: 'ocean',
    starColor: 'black',
    name: '黑星·海岸换乘',
    x: seBottomPts[7][0],
    y: seBottomPts[7][1],
  };
  const branchB2bPart2 = assignCoords(
    [
      { type: 'animal', biome: 'wetland' },
      { type: 'animal', biome: 'ocean' },
      { type: 'animal', biome: 'ocean' },
      { type: 'chance', biome: 'wetland', name: '贝壳占卜' },
      { type: 'animal', biome: 'wetland' },
      { type: 'chance', biome: 'ocean', name: '黄金港湾抽卡' },
      { type: 'animal', biome: 'ocean' },
      { type: 'animal', biome: 'wetland' },
    ],
    'branch_b2_tail_b',
    seBottomPts.slice(8, 16)
  ).map((item, idx) => ({
    ...item,
    id: `branch_b2_${idx + 15}`,
  }));
  const branchB2b = [...branchB2bPart1, blackStarEast, ...branchB2bPart2];
  specs.push(...branchB2a, diamondEast, ...extB2a, branchB2Corner7, ...branchB2b);

  // 汇合点 B-C
  specs.push({
    id: 'n_hub_bc',
    type: 'animal',
    biome: 'polar',
    name: '极光港湾栖息地',
    x: 2170,
    y: 1785,
  });

  // 6. 岔路口 C：极地冰原或南境大峡谷（全图永久保留的核心命运分岔）
  specs.push({
    id: 'n_fork_c',
    type: 'fork',
    biome: 'polar',
    name: '命运岔路 · 极地冰原或南境峡谷',
    x: 2025,
    y: 1785,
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

  // 岔路 C 分支 1（极地冰原内环，20 格，延伸穿过左中庭并充分利用左下大红框区）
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
      { type: 'animal', biome: 'polar' },
      { type: 'animal', biome: 'polar' },
      { type: 'animal', biome: 'polar' },
      { type: 'animal', biome: 'polar' },
      { type: 'tax', biome: 'polar', name: '冰窟古宝(+400)', cashDelta: 400 },
    ],
    'branch_c1',
    sampleCatmullRomUniform(
      [
        [1915, 1685],
        [1635, 1210],
        [1080, 1135],
        [635, 1380],
        [655, 1980],
        [775, 2245],
        [910, 2415],
      ],
      20
    )
  );
  specs.push(...branchC1);

  // 死骑行动物格（断魂兽崖）：位于左下角偏右安全处
  specs.push({
    id: 'n_kill_mount',
    type: 'kill_mount',
    biome: 'polar',
    name: '断魂兽崖(死坐骑)',
    x: 935,
    y: 2545,
  });

  // 岔路 C 分支 2（南境魔鬼大转盘：20 格正圆封闭跑道）
  const branchC2 = buildLoopPoints('branch_c2', WHEEL_CENTER_X, WHEEL_CENTER_Y, WHEEL_RADIUS, WHEEL_RADIUS, [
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

  // 7. 汇合后归途大道 (6 格) -> 沿左下角返回西南起点 n_start (185, 2740)
  const segReturn = assignCoords(
    [
      { type: 'animal', biome: 'forest' },
      { type: 'chance', biome: 'forest', name: '终点前哨卡' },
      { type: 'slip', biome: 'wetland', name: '迷雾沼泽(-2步)', stepDelta: -2 },
      { type: 'animal', biome: 'wetland' },
      { type: 'animal', biome: 'forest' },
      { type: 'chance', biome: 'forest', name: '凯旋迎新抽卡' },
    ],
    'seg_return',
    sampleCatmullRomUniform(
      crossEnabled
        ? [
            [945, 2665],
            [915, 2775],
            [715, 2785],
            [480, 2745],
          ]
        : [
            [935, 2690],
            [630, 2660],
            [315, 2745],
          ],
      6
    )
  );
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
    blackStarWest.id,
    diamondWest.id,
    ...extForestFirst2.map((n) => n.id),
    redStarWest.id,
    ...extForestLast2.map((n) => n.id),
    ...segForest11To13.map((n) => n.id),
    segForest14.id,
    'n_fork_a',
  ]);
  edges.push(['n_fork_a', 'branch_a1_1']);
  edges.push(['n_fork_a', 'branch_a2_1']);
  chain([...branchA1.map((n) => n.id), 'n_hub_ab']);
  chain([...branchA2.map((n) => n.id), 'n_hub_ab']);
  chain([
    'n_hub_ab',
    ...segMountFirst5.map((n) => n.id),
    ...extMount.map((n) => n.id),
    segMount6.id,
    ...segWetFirst6.map((n) => n.id),
    redStarEast.id,
    ...segWetLast6.map((n) => n.id),
    'n_trap_arrow',
    'n_fork_b',
  ]);
  edges.push(['n_fork_b', 'branch_b1_1']);
  edges.push(['n_fork_b', 'branch_b2_1']);
  chain([...branchB1.map((n) => n.id), 'n_hub_bc']);
  chain([
    ...branchB2a.map((n) => n.id),
    diamondEast.id,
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

  // 8. 西南「十字起点」4 格微型无事件小转盘（默认开启：必须恰好踩中十字出口才可脱离前往西南起点）
  if (crossEnabled) {
    specs.push(
      {
        id: 'cross_loop_1',
        type: 'cross_blank',
        biome: 'forest',
        name: '十字起点 · 南(无事件)',
        x: CROSS_CENTER_X,
        y: CROSS_CENTER_Y + CROSS_ARM,
      },
      {
        id: 'cross_loop_2',
        type: 'cross_blank',
        biome: 'forest',
        name: '十字起点 · 西(无事件)',
        x: CROSS_CENTER_X - CROSS_ARM,
        y: CROSS_CENTER_Y,
      },
      {
        id: 'cross_loop_3',
        type: 'loop_exit',
        biome: 'forest',
        name: '十字起点 · 出口',
        x: CROSS_CENTER_X,
        y: CROSS_CENTER_Y - CROSS_ARM,
        loopExitTargetId: 'n_start',
      },
      {
        id: 'cross_loop_4',
        type: 'cross_blank',
        biome: 'forest',
        name: '十字起点 · 东(无事件)',
        x: CROSS_CENTER_X + CROSS_ARM,
        y: CROSS_CENTER_Y,
      }
    );
    // 先闭合十字 4 格环，再接入口，保证 cross_loop_1.prev[0] 落在环路内
    chain(['cross_loop_1', 'cross_loop_2', 'cross_loop_3', 'cross_loop_4', 'cross_loop_1']);
    chain([...segReturn.map((n) => n.id), 'cross_loop_1']);
  } else {
    chain([...segReturn.map((n) => n.id), 'n_start']);
  }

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

/**
 * 获取当前地图上的全部监狱节点 ID 列表（默认包含北境与南境两座收容监狱）
 */
export function getJailNodeIds(mapNodes?: MapNode[]): string[] {
  const source = mapNodes ?? MAP_NODES;
  const ids = source.filter((n) => n.type === 'jail').map((n) => n.id);
  return ids.length > 0 ? ids : [JAIL_NODE_ID];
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
  if (
    nodeId === 'n_start' ||
    nodeId === 'n_black_star_west' ||
    nodeId === 'n_diamond_west' ||
    nodeId === 'n_red_star_west' ||
    nodeId.startsWith('seg_forest_') ||
    nodeId.startsWith('ext_forest_') ||
    nodeId.startsWith('cross_loop_')
  ) {
    return 0;
  }
  if (nodeId === 'n_fork_a' || nodeId === 'n_black_star_north' || nodeId.startsWith('branch_a1_')) {
    return 1;
  }
  if (nodeId.startsWith('branch_a2_')) return 2;
  if (
    nodeId === JAIL_NODE_ID ||
    nodeId === 'n_red_star_east' ||
    nodeId.startsWith('seg_mount_') ||
    nodeId.startsWith('ext_mount_') ||
    nodeId.startsWith('seg_wet_') ||
    nodeId === 'n_trap_arrow'
  ) {
    return 3;
  }
  if (
    nodeId === 'n_fork_b' ||
    nodeId === 'n_diamond_east' ||
    nodeId === SOUTH_JAIL_NODE_ID ||
    nodeId === 'n_black_star_east' ||
    nodeId.startsWith('branch_b1_') ||
    nodeId.startsWith('branch_b2_') ||
    nodeId.startsWith('ext_b2a_')
  ) {
    return 4;
  }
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
 * 基于 Catmull-Rom 三次样条的平滑均匀采样曲线，兼顾圆润美观走势与完全等距格子分布
 */
function sampleCatmullRomUniform(waypoints: Array<[number, number]>, count: number): Array<[number, number]> {
  if (waypoints.length <= 2) return samplePolylineWithTurns(waypoints, count);
  const first: [number, number] = [2 * waypoints[0][0] - waypoints[1][0], 2 * waypoints[0][1] - waypoints[1][1]];
  const lastIdx = waypoints.length - 1;
  const last: [number, number] = [
    2 * waypoints[lastIdx][0] - waypoints[lastIdx - 1][0],
    2 * waypoints[lastIdx][1] - waypoints[lastIdx - 1][1],
  ];
  const ext = [first, ...waypoints, last];
  const segCount = waypoints.length - 1;

  return sampleCurveUniform((t) => {
    const raw = t * segCount;
    const i = Math.min(segCount - 1, Math.floor(raw));
    const u = raw - i;
    const u2 = u * u;
    const u3 = u2 * u;

    const p0 = ext[i];
    const p1 = ext[i + 1];
    const p2 = ext[i + 2];
    const p3 = ext[i + 3];

    const x =
      0.5 *
      (2 * p1[0] +
        (-p0[0] + p2[0]) * u +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3);
    const y =
      0.5 *
      (2 * p1[1] +
        (-p0[1] + p2[1]) * u +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3);
    return [x, y];
  }, count, 280);
}

/**
 * 重新串接单行合并链并精确重建相关节点的 next / prev 指针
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

interface DynamicTopologyPlan {
  singleSide: 'A' | 'B';
  singleAIds?: string[];
  bMode: 0 | 1;
}

/**
 * 每局在原岔路 A（n_fork_a -> n_hub_ab）与原岔路 B（n_fork_b -> n_hub_bc）中，
 * 随机挑选其中 1 处串联改为全必经单行道，另 1 处保留二选一分岔机制；并保留第 3 处岔路 C。
 */
function configureRandomSingleAndFork(nodes: MapNode[], rng: () => number): DynamicTopologyPlan {
  const byId: Record<string, MapNode> = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const singleSide: 'A' | 'B' = rng() < 0.5 ? 'A' : 'B';

  if (singleSide === 'A') {
    const a1Ids = BRANCH_A1_IDS;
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
    return { singleSide: 'A', singleAIds, bMode: 0 };
  }

  // singleSide === 'B'：A 维持二选一分岔，B 随机顺序合并成全必经单行道
  const b1Ids = Array.from({ length: 15 }, (_, i) => `branch_b1_${i + 1}`);
  const b2Ids = [
    ...Array.from({ length: 6 }, (_, i) => `branch_b2_${i + 1}`),
    'n_diamond_east',
    'ext_b2a_1',
    'ext_b2a_2',
    'ext_b2a_3',
    'branch_b2_7',
    ...BRANCH_B2_SOUTH_IDS,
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

  return { singleSide: 'B', bMode };
}

function clampAndProtectWheel(node: MapNode, crossEnabled: boolean): void {
  const minY = 92;
  const maxY = 2785;
  node.x = Math.max(125, Math.min(BOARD_WIDTH - 125, node.x));
  node.y = Math.max(minY, Math.min(maxY, node.y));

  // 绝不允许任何非转盘节点侵入下方【南境魔鬼转盘】安全圆环
  const dx = node.x - WHEEL_CENTER_X;
  const dy = node.y - WHEEL_CENTER_Y;
  const dist = Math.hypot(dx, dy);
  if (dist < WHEEL_SAFE_RADIUS) {
    const scale = dist > 0.001 ? WHEEL_SAFE_RADIUS / dist : 1;
    node.x = Math.round(WHEEL_CENTER_X + (dist > 0.001 ? dx * scale : 0));
    node.y = Math.round(WHEEL_CENTER_Y + (dist > 0.001 ? dy * scale : -WHEEL_SAFE_RADIUS));
    node.x = Math.max(125, Math.min(BOARD_WIDTH - 125, node.x));
    node.y = Math.max(minY, Math.min(maxY, node.y));
  }

  // 若启用左下「十字起点」，绝不允许其它非十字节点侵入十字盘区
  if (crossEnabled && !node.id.startsWith('cross_loop_')) {
    const cx = node.x - CROSS_CENTER_X;
    const cy = node.y - CROSS_CENTER_Y;
    const cdist = Math.hypot(cx, cy);
    if (cdist < CROSS_SAFE_RADIUS) {
      const scale = cdist > 0.001 ? CROSS_SAFE_RADIUS / cdist : 1;
      node.x = Math.round(CROSS_CENTER_X + (cdist > 0.001 ? cx * scale : CROSS_SAFE_RADIUS));
      node.y = Math.round(CROSS_CENTER_Y + (cdist > 0.001 ? cy * scale : 0));
      node.x = Math.max(125, Math.min(BOARD_WIDTH - 125, node.x));
      node.y = Math.max(minY, Math.min(maxY, node.y));
    }
  }
}

/**
 * 为除【南境魔鬼转盘 (branch_c2_*)】外的其余赛道生成每局随机变化的平滑均距几何路线：
 * 适配 3360x2960 大棋盘并充分利用左下大区与右下角落，所有区间间距宽松匀称（约 115-158px/格）。
 */
function deformNonWheelGeometry(
  nodes: MapNode[],
  plan: DynamicTopologyPlan,
  rng: () => number,
  crossEnabled: boolean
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

  // 1. 左侧纵道 seg_forest_1..10 -> n_black_star_west -> n_diamond_west -> ext_forest_1..4 -> seg_forest_11..13 (共 20 格宽敞铺开)
  const forestStyle = Math.floor(rng() * 4);
  const fBulge = 90 + Math.round(rng() * 110);
  const forestWaypoints: Array<[number, number]> =
    forestStyle === 0
      ? [[185, 2600], [185 + fBulge, 1960], [185 + fBulge * 0.9, 1080], [190, 325]]
      : forestStyle === 1
        ? [[185, 2600], [315, 2060], [185, 1460], [320, 860], [190, 325]]
        : forestStyle === 2
          ? [[185, 2600], [210 + fBulge, 1480], [190, 325]]
          : [[185, 2600], [175, 1980], [325, 1140], [190, 325]];
  setPath(
    [
      ...Array.from({ length: 10 }, (_, i) => `seg_forest_${i + 1}`),
      'n_black_star_west',
      'n_diamond_west',
      'ext_forest_1',
      'ext_forest_2',
      'n_red_star_west',
      'ext_forest_3',
      'ext_forest_4',
      'seg_forest_11',
      'seg_forest_12',
      'seg_forest_13',
    ],
    sampleCatmullRomUniform(forestWaypoints, 20)
  );

  // 2. 北境与上中庭 A 区（x: 455..2175, y: 125..915）
  const yMidOffset = Math.round((rng() - 0.5) * 45);
  const yDeepOffset = Math.round((rng() - 0.5) * 55);
  const xTurnRight = 2015 + Math.round((rng() - 0.5) * 80);
  const xTurnLeft = 610 + Math.round((rng() - 0.5) * 60);

  if (plan.singleSide === 'A' && plan.singleAIds) {
    const mirrorA = rng() < 0.5;
    const waypointsA: Array<[number, number]> = mirrorA
      ? [
          [445, 240],
          [535, 835 + yDeepOffset],
          [1280, 885 + yDeepOffset],
          [xTurnRight, 825 + yDeepOffset],
          [xTurnRight + 75, 665 + yMidOffset],
          [xTurnRight - 35, 515 + yMidOffset],
          [1290, 525 + yMidOffset],
          [xTurnLeft + 25, 515 + yMidOffset],
          [xTurnLeft - 55, 325],
          [xTurnLeft + 40, 140],
          [1390, 125 + Math.round(yMidOffset * 0.4)],
          [2115, 165],
        ]
      : [
          [455, 140],
          [1280, 125 + Math.round(yMidOffset * 0.4)],
          [xTurnRight, 150],
          [xTurnRight + 75, 330],
          [xTurnRight - 35, 515 + yMidOffset],
          [1270, 525 + yMidOffset],
          [xTurnLeft, 515 + yMidOffset],
          [xTurnLeft - 55, 695 + yDeepOffset * 0.5],
          [xTurnLeft + 45, 855 + yDeepOffset],
          [1360, 895 + yDeepOffset],
          [2065, 820 + yDeepOffset],
          [2175, 365],
        ];
    setPath(plan.singleAIds, sampleCatmullRomUniform(waypointsA, plan.singleAIds.length));
  } else {
    const a1Style = Math.floor(rng() * 3);
    const a1Waypoints: Array<[number, number]> =
      a1Style === 0
        ? [[455, 155], [855, 98], [1290, 235], [1745, 98], [2120, 155]]
        : a1Style === 1
          ? [[455, 150], [820, 230], [1290, 96], [1760, 230], [2120, 150]]
          : [[455, 155], [790, 98], [1135, 225], [1500, 98], [1835, 225], [2120, 155]];
    setPath(
      BRANCH_A1_IDS,
      sampleCatmullRomUniform(a1Waypoints, BRANCH_A1_IDS.length)
    );

    const a2Style = Math.floor(rng() * 3);
    const a2Waypoints: Array<[number, number]> =
      a2Style === 0
        ? [[425, 285], [750, 745], [1360, 845], [1890, 745], [2170, 355]]
        : a2Style === 1
          ? [[425, 285], [785, 765], [1310, 515], [1765, 825], [2170, 355]]
          : [[425, 280], [1220, 855], [2170, 355]];
    setPath(
      Array.from({ length: 19 }, (_, i) => `branch_a2_${i + 1}`),
      sampleCatmullRomUniform(a2Waypoints, 19)
    );
  }

  // 3. 东北山地横向走廊 seg_mount_1..5 + ext_mount_1..2 (7 格)
  const mountStyle = Math.floor(rng() * 3);
  const mY = 45 + Math.round(rng() * 40);
  const mountWaypoints: Array<[number, number]> =
    mountStyle === 0
      ? [[2355, 175], [2680, 165 + mY], [3010, 170]]
      : mountStyle === 1
        ? [[2355, 180], [2680, 175 - mY], [3010, 170]]
        : [[2355, 170], [2575, 125], [2795, 225], [3010, 170]];
  setPath(
    [
      ...Array.from({ length: 5 }, (_, i) => `seg_mount_${i + 1}`),
      'ext_mount_1',
      'ext_mount_2',
    ],
    sampleCatmullRomUniform(mountWaypoints, 7)
  );

  // 4. 东侧湿地走廊 seg_wet_1..6 -> n_red_star_east -> seg_wet_7..12 + n_trap_arrow (14 格)
  const wetStyle = Math.floor(rng() * 3);
  const wShift = Math.round(rng() * 140);
  const wetWaypoints: Array<[number, number]> =
    wetStyle === 0
      ? [[3175, 305], [2660 - wShift, 515], [2645 - wShift * 0.6, 815], [3065, 1015]]
      : wetStyle === 1
        ? [[3175, 305], [3115, 510], [2620 - wShift, 685], [3065, 1015]]
        : [[3175, 305], [2615 - wShift * 0.8, 435], [3095, 710], [2795, 920], [3065, 1015]];
  setPath(
    [
      ...Array.from({ length: 6 }, (_, i) => `seg_wet_${i + 1}`),
      'n_red_star_east',
      ...Array.from({ length: 6 }, (_, i) => `seg_wet_${i + 7}`),
      'n_trap_arrow',
    ],
    sampleCatmullRomUniform(wetWaypoints, 14)
  );

  // 5. 东南与右中庭 B 区 (B1 15格铺在右中庭 x:1980..3050, y:1050..1690；B2 25格绕东岸与右下大片区)
  const bWave = Math.round((rng() - 0.5) * 65);
  const bInnerStyle = Math.floor(rng() * 3);
  const bSeStyle = Math.floor(rng() * 3);
  const b1Ids = Array.from({ length: 15 }, (_, i) => `branch_b1_${i + 1}`);
  const b2EastIds = [
    ...Array.from({ length: 6 }, (_, i) => `branch_b2_${i + 1}`),
    'n_diamond_east',
    'ext_b2a_1',
    'ext_b2a_2',
    'ext_b2a_3',
  ];
  const b2SouthIds = BRANCH_B2_SOUTH_IDS;

  if (plan.singleSide === 'A') {
    const b1Pts = sampleCatmullRomUniform(
      bInnerStyle === 0
        ? [[3040, 1145], [2490, 1110 + bWave], [2040, 1280], [2020, 1555], [2185, 1685]]
        : bInnerStyle === 1
          ? [[3040, 1145], [2680, 1380], [2185, 1215], [2035, 1485], [2185, 1685]]
          : [[3040, 1145], [2340, 1155], [2015, 1455], [2425, 1615], [2190, 1685]],
      15
    );
    setPath(b1Ids, b1Pts);

    const b2PtsEast = sampleCatmullRomUniform(
      [[3175, 1275], [3125 - Math.abs(bWave * 0.4), 1900], [3175, 2530]],
      10
    );
    setPath(b2EastIds, b2PtsEast);

    const b2PtsSouth = sampleCatmullRomUniform(
      bSeStyle === 0
        ? [[3045, 2710], [2525, 2705], [2145, 2480], [2565, 2315], [2685, 2005], [2235, 1905]]
        : bSeStyle === 1
          ? [[3045, 2710], [2595, 2685], [2485, 2375], [2145, 2410], [2185, 2115], [2225, 1905]]
          : [[3045, 2705], [2865, 2245], [2555, 2255], [2515, 2610], [2150, 2485], [2185, 1905]],
      b2SouthIds.length
    );
    setPath(b2SouthIds, b2PtsSouth);
  } else if (plan.bMode === 0) {
    const b1Pts = sampleCatmullRomUniform(
      bInnerStyle === 0
        ? [[3040, 1145], [2460, 1110 + bWave * 0.4], [2050, 1295], [2145, 1550], [2585, 1575], [3085, 1365]]
        : [[3040, 1145], [2670, 1385], [2165, 1175], [2060, 1445], [2540, 1585], [3085, 1365]],
      15
    );
    setPath(b1Ids, b1Pts);

    const b2PtsEast = sampleCatmullRomUniform(
      [[3175, 1480], [3120 - Math.abs(bWave * 0.35), 2010], [3175, 2535]],
      10
    );
    setPath(b2EastIds, b2PtsEast);

    const b2PtsSouth = sampleCatmullRomUniform(
      bSeStyle === 0
        ? [[3045, 2710], [2525, 2705], [2145, 2480], [2565, 2315], [2685, 2005], [2235, 1905]]
        : [[3045, 2705], [2865, 2245], [2555, 2255], [2515, 2610], [2150, 2485], [2185, 1905]],
      b2SouthIds.length
    );
    setPath(b2SouthIds, b2PtsSouth);
  } else {
    const b2PtsEast = sampleCatmullRomUniform(
      [[3175, 1275], [3125 + bWave * 0.4, 1900], [3175, 2530]],
      10
    );
    setPath(b2EastIds, b2PtsEast);

    const b2PtsSouth = sampleCatmullRomUniform(
      bSeStyle === 0
        ? [[3045, 2710], [2525, 2705], [2145, 2465], [2575, 2305], [2705, 1995], [2715, 1735]]
        : [[3045, 2710], [2555, 2690], [2165, 2495], [2485, 2175], [2185, 2015], [2720, 1740]],
      b2SouthIds.length
    );
    setPath(b2SouthIds, b2PtsSouth);

    const b1Pts = sampleCatmullRomUniform(
      bInnerStyle === 0
        ? [[2750, 1595], [2795, 1230 + bWave * 0.3], [2340, 1105], [2025, 1295], [2045, 1575], [2180, 1685]]
        : [[2745, 1595], [2465, 1455], [2735, 1175], [2225, 1120], [2015, 1415], [2180, 1685]],
      15
    );
    setPath(b1Ids, b1Pts);
  }

  // 6. 左中庭 + 左下大红框极地通道 branch_c1_1..20 (20 格) + n_kill_mount + 归途 seg_return_1..6
  // 将总长近 2900px 的平滑路径摊进左中庭与整个左下角区域，步距足足达 ~145px/格，极其宽松舒朗
  const c1Style = Math.floor(rng() * 3);
  const c1Offset = Math.round((rng() - 0.5) * 65);
  const c1Waypoints: Array<[number, number]> =
    c1Style === 0
      ? [[1915, 1685], [1635, 1200 + c1Offset * 0.4], [1080, 1135 + c1Offset * 0.4], [635, 1380], [655, 1980], [775, 2245], [910, 2415]]
      : c1Style === 1
        ? [[1915, 1685], [1585, 1155], [1260, 1495 + c1Offset * 0.3], [860, 1140], [595, 1560], [715, 2085], [910, 2415]]
        : [[1915, 1685], [1685, 1265], [1240, 1145], [815, 1455], [595, 1320], [675, 1980], [910, 2415]];
  setPath(
    Array.from({ length: 20 }, (_, i) => `branch_c1_${i + 1}`),
    sampleCatmullRomUniform(c1Waypoints, 20)
  );
  setPath(['n_kill_mount'], [[935, 2545]]);

  // 7. 归途大道 seg_return_1..6（启用十字起点时接入 cross_loop_1，关闭时直接连向 n_start）
  const retLift = Math.round(rng() * 25);
  const retWaypoints: Array<[number, number]> = crossEnabled
    ? [
        [945, 2665],
        [915, 2775],
        [715, 2785 - retLift * 0.4],
        [480, 2745],
      ]
    : [
        [935, 2690],
        [630, 2680 - retLift],
        [315, 2745],
      ];
  setPath(
    Array.from({ length: 6 }, (_, i) => `seg_return_${i + 1}`),
    sampleCatmullRomUniform(retWaypoints, 6)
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
  const isFixed = (n: MapNode) =>
    n.id.startsWith('branch_c2_') || n.id.startsWith('cross_loop_') || fixedIds.has(n.id);

  for (const n of nodes) {
    if (!n.id.startsWith('branch_c2_') && !n.id.startsWith('cross_loop_')) {
      clampAndProtectWheel(n, crossEnabled);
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
          if (!a.id.startsWith('branch_c2_') && !a.id.startsWith('cross_loop_')) {
            clampAndProtectWheel(a, crossEnabled);
          }
          if (!b.id.startsWith('branch_c2_') && !b.id.startsWith('cross_loop_')) {
            clampAndProtectWheel(b, crossEnabled);
          }
        }
      }
    }
    if (!moved) break;
  }
}

/**
 * 为新开的一局生成动态地形：
 * - 严格保留下方【南境魔鬼大转盘 (branch_c2_*)】与 4 个出发角坐标不变；
 * - 每局在原岔路 A、B 中随机将 1 处串联改为全必经单行道，另 1 处维持二选一分岔选择，并保留第 3 处（极地 vs 魔鬼转盘）分岔；
 * - 全图使用 Catmull-Rom 平滑样条与弧长等距采样，确保格子步距匀称、美观无拥挤/疏稀；
 * - 随机轮转 6 大生态主题，打乱非锚点格并重置「飞跃陷阱 -> 死骑行动物」连线。
 */
export function generateDynamicMapNodes(
  rng: () => number = Math.random,
  options?: { crossStartLoop?: boolean }
): MapNode[] {
  const crossEnabled = options?.crossStartLoop !== false;
  const nodes: MapNode[] = buildMapNodes({ crossStartLoop: crossEnabled });

  // 0. 每局随机将 A/B 之一串联为单行、另一维持二选一分岔，并应用全图 Catmull-Rom 匀距曲线
  const plan = configureRandomSingleAndFork(nodes, rng);
  deformNonWheelGeometry(nodes, plan, rng, crossEnabled);

  // 1. 收集除转盘、十字起点与固定锚点外的所有可重排节点索引
  const isAnchor = (n: MapNode) =>
    n.id.startsWith('branch_c2_') ||
    n.id.startsWith('cross_loop_') ||
    n.type === 'start' ||
    n.type === 'fork' ||
    n.type === 'jail' ||
    n.type === 'star' ||
    n.id === 'n_hub_bc' ||
    n.id === 'n_diamond_west' ||
    n.id === 'n_diamond_east';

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

  // 2. 随机设置本局「断魂兽崖(死坐骑)」与「飞跃陷阱(箭头直飞过去)」的位置，优先拉开跨度 >= 950px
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

  // 3. 其余非锚点格全部打乱重铺
  const shuffledPayloads = shuffleWithRng(normalPayloads, rng);
  for (let i = 0; i < remainingSlotIndices.length; i++) {
    applyPayload(nodes[remainingSlotIndices[i]], shuffledPayloads[i]);
  }

  // 4. 按各分区实际动物格数量，在全部 720 种生态排列中优先随机抽取“零借调/最小缺口”的主题分配，避免极地/山地等池子串台
  const allBiomes = pickBalancedBiomeAssignment(nodes, rng);
  for (const node of nodes) {
    if (node.id.startsWith('branch_c2_')) continue;
    node.biome = allBiomes[getZoneIndex(node.id)];
    if (node.type === 'chance') {
      const pool = CHANCE_NAMES_BY_BIOME[node.biome];
      node.name = pool[Math.floor(rng() * pool.length)];
    }
  }

  return nodes;
}

/**
 * 为 6 个非转盘分区挑选总动物池缺口最小的随机生态主题排列，防止小容量生态分到大分区时大量借调外部动物
 */
function pickBalancedBiomeAssignment(nodes: MapNode[], rng: () => number): BiomeType[] {
  const biomePool: BiomeType[] = ['forest', 'savanna', 'ocean', 'mountain', 'wetland', 'polar'];
  const availableCap: Record<BiomeType, number> = {
    forest: 0,
    savanna: 0,
    ocean: 0,
    mountain: 0,
    wetland: 0,
    polar: 0,
  };
  for (const animal of ANIMALS) {
    availableCap[animal.biome] += 1;
  }
  const zoneCounts = [0, 0, 0, 0, 0, 0];
  for (const node of nodes) {
    if (node.type !== 'animal') continue;
    if (node.id.startsWith('branch_c2_')) {
      availableCap[node.biome] -= 1;
    } else {
      zoneCounts[getZoneIndex(node.id)] += 1;
    }
  }

  let bestDeficit = Infinity;
  let bestPerms: BiomeType[][] = [];
  const used = new Array<boolean>(biomePool.length).fill(false);
  const current: BiomeType[] = new Array<BiomeType>(biomePool.length);

  const dfs = (depth: number, deficitSoFar: number) => {
    if (deficitSoFar > bestDeficit) return;
    if (depth === biomePool.length) {
      if (deficitSoFar < bestDeficit) {
        bestDeficit = deficitSoFar;
        bestPerms = [[...current]];
      } else {
        bestPerms.push([...current]);
      }
      return;
    }
    for (let i = 0; i < biomePool.length; i++) {
      if (used[i]) continue;
      const b = biomePool[i];
      const extra = Math.max(0, zoneCounts[depth] - availableCap[b]);
      used[i] = true;
      current[depth] = b;
      dfs(depth + 1, deficitSoFar + extra);
      used[i] = false;
    }
  };

  dfs(0, 0);
  if (bestPerms.length === 0) {
    return shuffleWithRng(biomePool, rng);
  }
  return bestPerms[Math.floor(rng() * bestPerms.length)];
}

/**
 * 沿地图方向进行 BFS，严格查找距离 startNodeId 最近的动物格，并返回从 startNodeId 到目标格的路径。
 */
export function findNearestAnimalWithPath(
  board: Record<string, BoardTileState>,
  startNodeId: string,
  direction: 'forward' | 'backward',
  mapNodes?: MapNode[],
  excludeOwnerIds?: Set<string>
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
    const isExcludedOwner = Boolean(
      excludeOwnerIds && tileState?.ownerId && excludeOwnerIds.has(tileState.ownerId)
    );
    if (node.type === 'animal' && tileState?.animalId && !isExcludedOwner) {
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

  const opponents = players.filter(
    (p) => p.id !== actorPlayerId && !p.bankrupt && p.jailTurnsLeft === 0
  );
  const jailedOwnerIds = new Set(players.filter((p) => p.jailTurnsLeft > 0).map((p) => p.id));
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

  const animalRes = findNearestAnimalWithPath(
    board,
    refPlayer.position,
    direction,
    mapNodes,
    jailedOwnerIds
  );
  if (!animalRes) return null;

  const tileState = board[animalRes.targetTileId];
  if (!tileState?.animalId) return null;

  return {
    starColor,
    refPlayerId: refPlayer.id,
    refPlayerName: refPlayer.name,
    refPlayerEmoji: refPlayer.avatarEmoji,
    refPlayerAvatarImage: refPlayer.avatarImage,
    refPlayerColor: refPlayer.color,
    refPlayerPos: refPlayer.position,
    playerSearchPath,
    animalSearchPath: animalRes.path,
    targetTileId: animalRes.targetTileId,
    animalId: tileState.animalId,
    ownerId: tileState.ownerId,
  };
}

/**
 * 为蓝星/黄星在分岔路口（正向 next 或逆向 prev）构建骰子路线分支选项。
 */
export function buildStarScanBranches(
  forkNode: MapNode,
  neighborIds: string[],
  direction: 'forward' | 'backward',
  mapNodes?: MapNode[]
): ForkBranch[] {
  // 正向分岔优先沿用地图节点本身的 forkBranches 配置（含精确文案与点数分配）
  if (direction === 'forward' && forkNode.forkBranches && forkNode.forkBranches.length > 0) {
    const matched = forkNode.forkBranches.filter((b) => neighborIds.includes(b.targetNodeId));
    if (matched.length === neighborIds.length) {
      return matched;
    }
  }

  const diceBuckets: number[][] =
    neighborIds.length === 2
      ? [
          [1, 2, 3],
          [4, 5, 6],
        ]
      : neighborIds.length === 3
        ? [
            [1, 2],
            [3, 4],
            [5, 6],
          ]
        : neighborIds.map((_, idx) => [Math.min(6, idx + 1)]);

  const describeBranch = (targetId: string, dice: number[]): { label: string; description: string } => {
    const diceText = dice.length > 1 ? `${dice[0]}-${dice[dice.length - 1]} 点` : `${dice[0]} 点`;
    const targetNode = getMapNode(targetId, mapNodes);
    if (direction === 'backward') {
      if (targetId.startsWith('branch_a1_')) {
        return {
          label: '辽阔草原大道（逆向）',
          description: `投出 ${diceText}：逆向回溯北侧草原大道`,
        };
      }
      if (targetId.startsWith('branch_a2_')) {
        return {
          label: '热带雨林秘径（逆向）',
          description: `投出 ${diceText}：逆向回溯内环热带雨林秘径`,
        };
      }
      if (targetId.startsWith('branch_b1_')) {
        return {
          label: '深海宝库捷径（逆向）',
          description: `投出 ${diceText}：逆向回溯深海宝库中庭支线`,
        };
      }
      if (targetId.startsWith('branch_b2_') || targetId.startsWith('ext_b2a_') || targetId === 'n_diamond_east') {
        return {
          label: '黄金海岸大道（逆向）',
          description: `投出 ${diceText}：逆向回溯东侧黄金海岸大环`,
        };
      }
      if (targetId.startsWith('branch_c2_')) {
        return {
          label: '南境魔鬼转盘（转盘内）',
          description: `投出 ${diceText}：继续沿魔鬼转盘内部逆向搜寻`,
        };
      }
      if (targetId.startsWith('cross_loop_')) {
        return {
          label: '十字起点小转盘',
          description: `投出 ${diceText}：沿十字起点内部逆向搜寻`,
        };
      }
      if (targetId === 'n_fork_c') {
        return {
          label: '离开转盘（极光港湾方向）',
          description: `投出 ${diceText}：退出转盘并往极光港湾方向逆向搜寻`,
        };
      }
      if (targetId.startsWith('seg_return_')) {
        return {
          label: '归途大道方向',
          description: `投出 ${diceText}：退出十字起点并往归途大道逆向搜寻`,
        };
      }
    }
    return {
      label: `前往【${targetNode.name}】方向`,
      description: `投出 ${diceText}：沿【${targetNode.name}】所在路线继续搜寻`,
    };
  };

  return neighborIds.map((targetId, idx) => {
    const diceValues = diceBuckets[idx] ?? [Math.min(6, idx + 1)];
    const { label, description } = describeBranch(targetId, diceValues);
    return {
      label,
      diceValues,
      targetNodeId: targetId,
      description,
    };
  });
}

export type StarScanStepResult =
  | { status: 'none' }
  | {
      status: 'need_fork';
      stage: 'find_player' | 'find_animal';
      forkNodeId: string;
      branches: ForkBranch[];
      refPlayer?: PlayerState;
      playerSearchPath?: string[];
      animalSearchPathSoFar?: string[];
      cursor: StarScanCursor;
    }
  | {
      status: 'done';
      plan: StarScanPlan;
    };

/**
 * 蓝星/黄星两阶段分步雷达扫描（支持中途遇到任何分岔路口时暂停并交由玩家投骰决定路线）：
 * - 阶段 1（find_player）：从触发者位置沿 direction 找最近的一名活跃非坐牢对手；
 * - 阶段 2（find_animal）：从该对手位置沿 direction 一格格找最近动物格（不跳过己方动物，仅排除狱中玩家动物）。
 */
export function stepStarScan(params: {
  board: Record<string, BoardTileState>;
  players: PlayerState[];
  actorPlayerId: string;
  direction: 'forward' | 'backward';
  starColor: 'blue' | 'yellow';
  mapNodes?: MapNode[];
  cursor?: StarScanCursor;
  chosenTargetNodeId?: string;
}): StarScanStepResult {
  const { board, players, actorPlayerId, direction, starColor, mapNodes, chosenTargetNodeId } = params;
  const actor = players.find((p) => p.id === actorPlayerId);
  if (!actor) return { status: 'none' };

  const opponents = players.filter(
    (p) => p.id !== actorPlayerId && !p.bankrupt && p.jailTurnsLeft === 0
  );
  const jailedOwnerIds = new Set(players.filter((p) => p.jailTurnsLeft > 0).map((p) => p.id));

  let stage: 'find_player' | 'find_animal';
  let currentNodeId: string;
  let path: string[];
  let visited: Set<string>;
  let backtrackStack: Array<{ forkNodeId: string; remainingTargets: string[]; pathLen: number }>;
  let playerSearchPath: string[] | undefined;
  let refPlayer: PlayerState | undefined;

  if (params.cursor) {
    stage = params.cursor.stage;
    currentNodeId = params.cursor.currentNodeId;
    path = [...params.cursor.path];
    visited = new Set(params.cursor.visited);
    backtrackStack = params.cursor.backtrackStack.map((b) => ({
      forkNodeId: b.forkNodeId,
      remainingTargets: [...b.remainingTargets],
      pathLen: b.pathLen,
    }));
    playerSearchPath = params.cursor.playerSearchPath ? [...params.cursor.playerSearchPath] : undefined;
    refPlayer = params.cursor.refPlayerId
      ? players.find((p) => p.id === params.cursor!.refPlayerId)
      : undefined;
  } else if (opponents.length > 0) {
    stage = 'find_player';
    currentNodeId = actor.position;
    path = [actor.position];
    visited = new Set([actor.position]);
    backtrackStack = [];
  } else {
    refPlayer = actor;
    playerSearchPath = [actor.position];
    stage = 'find_animal';
    currentNodeId = actor.position;
    path = [actor.position];
    visited = new Set([actor.position]);
    backtrackStack = [];
  }

  const switchToFindAnimal = (matchedPlayer: PlayerState, foundPath: string[]) => {
    refPlayer = matchedPlayer;
    playerSearchPath = [...foundPath];
    stage = 'find_animal';
    currentNodeId = matchedPlayer.position;
    path = [matchedPlayer.position];
    visited = new Set([matchedPlayer.position]);
    backtrackStack = [];
  };

  const checkNodeHit = (nodeId: string): StarScanStepResult | null => {
    if (stage === 'find_player') {
      const matched = opponents.find((op) => op.position === nodeId);
      if (matched) {
        switchToFindAnimal(matched, path);
      }
      return null;
    }

    const tileState = board[nodeId];
    const node = getMapNode(nodeId, mapNodes);
    const isExcludedOwner = Boolean(
      tileState?.ownerId && jailedOwnerIds.has(tileState.ownerId)
    );
    if (node.type === 'animal' && tileState?.animalId && !isExcludedOwner && refPlayer) {
      return {
        status: 'done',
        plan: {
          starColor,
          refPlayerId: refPlayer.id,
          refPlayerName: refPlayer.name,
          refPlayerEmoji: refPlayer.avatarEmoji,
          refPlayerAvatarImage: refPlayer.avatarImage,
          refPlayerColor: refPlayer.color,
          refPlayerPos: refPlayer.position,
          playerSearchPath: playerSearchPath ?? [actor.position],
          animalSearchPath: path,
          targetTileId: nodeId,
          animalId: tileState.animalId,
          ownerId: tileState.ownerId,
        },
      };
    }
    return null;
  };

  // 若是玩家刚在分岔路口投骰选好下一步，先保留未选分支作安全兜底并迈出该步
  if (chosenTargetNodeId) {
    const forkNode = getMapNode(currentNodeId, mapNodes);
    const rawNeighbors = direction === 'forward' ? forkNode.next : forkNode.prev;
    const otherTargets = rawNeighbors.filter(
      (id) => id !== chosenTargetNodeId && !visited.has(id)
    );
    if (otherTargets.length > 0) {
      backtrackStack.push({
        forkNodeId: currentNodeId,
        remainingTargets: otherTargets,
        pathLen: path.length,
      });
    }
    currentNodeId = chosenTargetNodeId;
    path.push(chosenTargetNodeId);
    visited.add(chosenTargetNodeId);
    const hit = checkNodeHit(chosenTargetNodeId);
    if (hit) return hit;
  }

  // 安全上限防止异常拓扑无限循环
  const maxIterations = (mapNodes?.length ?? MAP_NODES.length) * 4 + 20;
  for (let iter = 0; iter < maxIterations; iter++) {
    const currNode = getMapNode(currentNodeId, mapNodes);
    const rawNeighbors = direction === 'forward' ? currNode.next : currNode.prev;
    const unvisitedNeighbors = rawNeighbors.filter((id) => !visited.has(id));

    if (unvisitedNeighbors.length === 0) {
      // 当前路线走完闭环仍未命中目标：从最近的分岔栈回退尝试其余分支
      let recovered = false;
      while (backtrackStack.length > 0) {
        const bt = backtrackStack[backtrackStack.length - 1];
        const nextCandidate = bt.remainingTargets.shift();
        if (bt.remainingTargets.length === 0) {
          backtrackStack.pop();
        }
        if (nextCandidate && !visited.has(nextCandidate)) {
          path = path.slice(0, bt.pathLen);
          currentNodeId = nextCandidate;
          path.push(nextCandidate);
          visited.add(nextCandidate);
          recovered = true;
          const hit = checkNodeHit(nextCandidate);
          if (hit) return hit;
          break;
        }
      }
      if (recovered) {
        continue;
      }

      if (stage === 'find_player') {
        // 若所有对手均与触发者同处一格，直接选用同格第一个对手转入找动物阶段
        const fallbackOp = opponents[0] ?? actor;
        switchToFindAnimal(fallbackOp, [actor.position]);
        continue;
      }
      return { status: 'none' };
    }

    if (unvisitedNeighbors.length > 1) {
      const branches = buildStarScanBranches(currNode, unvisitedNeighbors, direction, mapNodes);
      return {
        status: 'need_fork',
        stage,
        forkNodeId: currNode.id,
        branches,
        ...(refPlayer
          ? {
              refPlayer,
              playerSearchPath,
              animalSearchPathSoFar: path,
            }
          : {}),
        cursor: {
          stage,
          currentNodeId: currNode.id,
          path,
          visited: Array.from(visited),
          backtrackStack,
          ...(playerSearchPath ? { playerSearchPath } : {}),
          ...(refPlayer ? { refPlayerId: refPlayer.id } : {}),
        },
      };
    }

    const nextId = unvisitedNeighbors[0];
    currentNodeId = nextId;
    path.push(nextId);
    visited.add(nextId);
    const hit = checkNodeHit(nextId);
    if (hit) return hit;
  }

  return { status: 'none' };
}
