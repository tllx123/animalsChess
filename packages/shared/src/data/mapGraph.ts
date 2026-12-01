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

  // 2. 翠绿森林主路：左侧竖直向上 (14格，第14格为西北出发角)
  const segForest = lerpPoints('seg_forest', 14, [150, 1555], [150, 185], [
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
    { type: 'animal', biome: 'forest' },
    { type: 'animal', biome: 'forest' },
    { type: 'chance', biome: 'forest', name: '林间风信' },
    { type: 'start', biome: 'savanna', name: '西北·草原起点' },
  ]);
  specs.push(...segForest);

  // 3. 岔路口 A：森林尽头转角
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

  // 岔路 A 分支 1（外环草原大道，16 格）
  const branchA1 = lerpPoints('branch_a1', 16, [450, 120], [1890, 120], [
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
  ]);
  specs.push(...branchA1);

  // 岔路 A 分支 2（内环雨林秘径，16 格：前 10 格直行，后 6 格折入雨林中庭）
  const branchA2a = lerpPoints('branch_a2', 10, [480, 410], [1470, 410], [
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
  ]);
  const branchA2b = lerpPoints('branch_a2_b', 3, [1550, 515], [1760, 555], [
    { type: 'chance', biome: 'wetland', name: '雨林生肖祈愿' },
    { type: 'animal', biome: 'wetland' },
    { type: 'chance', biome: 'forest', name: '古树图腾盲盒' },
  ]);
  const branchA2c = lerpPoints('branch_a2_c', 3, [1855, 495], [1955, 315], [
    { type: 'chance', biome: 'forest', name: '森林斗兽演武' },
    { type: 'animal', biome: 'forest' },
    { type: 'chance', biome: 'wetland', name: '雨林宝库抽卡' },
  ]);
  const branchA2 = [...branchA2a, ...branchA2b, ...branchA2c].map((item, idx) => ({
    ...item,
    id: `branch_a2_${idx + 1}`,
  }));
  specs.push(...branchA2);

  // 汇合点 A-B：全图核心「动物收容监狱」（路过探监安全，被抓关押在此停 3 回合）
  specs.push({
    id: JAIL_NODE_ID,
    type: 'jail',
    biome: 'mountain',
    name: '动物收容监狱',
    x: 2010,
    y: 220,
  });

  // 4. 险峻山地与湿地走廊 (12 格，第6格为东北出发角)
  const segMountTop = lerpPoints('seg_mount', 6, [2150, 150], [2750, 150], [
    { type: 'tax', biome: 'mountain', name: '雪山遗落宝箱', cashDelta: 300 },
    { type: 'chance', biome: 'mountain', name: '雪峰补给' },
    { type: 'chance', biome: 'mountain', name: '山巅奇遇' },
    { type: 'animal', biome: 'mountain' },
    { type: 'star', biome: 'mountain', starColor: 'black', name: '黑星·山巅换乘' },
    { type: 'start', biome: 'mountain', name: '东北·山海起点' },
  ]);
  const segWetA = lerpPoints('seg_wet', 6, [2830, 270], [2830, 770], [
    { type: 'chance', biome: 'wetland', name: '芦苇盲盒' },
    { type: 'chance', biome: 'wetland', name: '湿地潮汐' },
    { type: 'animal', biome: 'wetland' },
    { type: 'animal', biome: 'wetland' },
    { type: 'animal', biome: 'ocean' },
    { type: 'chance', biome: 'ocean', name: '海湾漂流瓶' },
  ]);
  const segWetB = lerpPoints('seg_wet_b', 2, [2715, 705], [2580, 635], [
    { type: 'chance', biome: 'wetland', name: '海湾奇遇抽卡' },
    { type: 'animal', biome: 'wetland' },
  ]);
  const segWetC = lerpPoints('seg_wet_c', 2, [2465, 735], [2565, 840], [
    { type: 'chance', biome: 'ocean', name: '珊瑚星运占卜' },
    { type: 'chance', biome: 'ocean', name: '潮汐宝库抽卡' },
  ]);
  const segWetRight = [...segWetA, ...segWetB, ...segWetC].map((item, idx) => ({
    ...item,
    id: `seg_wet_${idx + 1}`,
  }));
  specs.push(...segMountTop, ...segWetRight);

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

  // 岔路 B 分支 1（深海宝库支线，9 格，内含唯一蓝星）
  const branchB1 = lerpPoints('branch_b1', 9, [2660, 950], [2080, 1570], [
    { type: 'animal', biome: 'ocean' },
    { type: 'tax', biome: 'ocean', name: '深海保护税', cashDelta: -200 },
    { type: 'chance', biome: 'ocean', name: '沉船宝藏' },
    { type: 'animal', biome: 'ocean' },
    { type: 'star', biome: 'ocean', starColor: 'blue', name: '蓝星·深海疾风(唯一)' },
    { type: 'animal', biome: 'ocean' },
    { type: 'animal', biome: 'ocean' },
    { type: 'chance', biome: 'ocean', name: '珊瑚神谕' },
    { type: 'animal', biome: 'ocean' },
  ]);
  specs.push(...branchB1);

  // 岔路 B 分支 2（黄金海岸外环，14 格：第7格为东南出发角）
  const branchB2a = lerpPoints('branch_b2', 7, [2830, 1065], [2830, 1710], [
    { type: 'animal', biome: 'ocean' },
    { type: 'animal', biome: 'ocean' },
    { type: 'chance', biome: 'ocean', name: '海浪奇遇' },
    { type: 'animal', biome: 'ocean' },
    { type: 'star', biome: 'ocean', starColor: 'red', name: '红星·海岸决斗' },
    { type: 'boost', biome: 'ocean', name: '洋流推进(+3步)', stepDelta: 3 },
    { type: 'start', biome: 'ocean', name: '东南·海岸起点' },
  ]);
  const branchB2b = lerpPoints('branch_b2_b', 7, [2700, 1730], [2070, 1730], [
    { type: 'animal', biome: 'wetland' },
    { type: 'chance', biome: 'wetland', name: '潮间带盲盒' },
    { type: 'animal', biome: 'wetland' },
    { type: 'chance', biome: 'ocean', name: '贝壳占卜' },
    { type: 'animal', biome: 'ocean' },
    { type: 'chance', biome: 'wetland', name: '灯塔馈赠' },
    { type: 'animal', biome: 'ocean' },
  ]);
  const branchB2 = [...branchB2a, ...branchB2b].map((item, idx) => ({
    ...item,
    id: `branch_b2_${idx + 1}`,
  }));
  specs.push(...branchB2);

  // 汇合点 B-C
  specs.push({
    id: 'n_hub_bc',
    type: 'animal',
    biome: 'polar',
    name: '极光港湾栖息地',
    x: 1940,
    y: 1680,
  });

  // 6. 岔路口 C：极地冰原或南境大峡谷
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

  // 岔路 C 分支 1（极地冰原内环，16 格，含唯一黄星 + 黑星 + 冰川奇遇回廊）
  const branchC1a = lerpPoints('branch_c1', 11, [1690, 1410], [590, 1410], [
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
  ]);
  const branchC1b = lerpPoints('branch_c1_b', 2, [465, 1410], [390, 1510], [
    { type: 'chance', biome: 'polar', name: '极地生肖抽卡' },
    { type: 'animal', biome: 'polar' },
  ]);
  const branchC1c = lerpPoints('branch_c1_c', 3, [485, 1585], [705, 1555], [
    { type: 'chance', biome: 'polar', name: '冰川斗兽祝福' },
    { type: 'chance', biome: 'polar', name: '极夜寻宝抽卡' },
    { type: 'chance', biome: 'polar', name: '极光祈福抽卡' },
  ]);
  const branchC1 = [...branchC1a, ...branchC1b, ...branchC1c].map((item, idx) => ({
    ...item,
    id: `branch_c1_${idx + 1}`,
  }));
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

  chain(['n_start', ...segForest.map((n) => n.id), 'n_fork_a']);
  edges.push(['n_fork_a', 'branch_a1_1']);
  edges.push(['n_fork_a', 'branch_a2_1']);
  chain([...branchA1.map((n) => n.id), 'n_hub_ab']);
  chain([...branchA2.map((n) => n.id), 'n_hub_ab']);
  chain(['n_hub_ab', ...segMountTop.map((n) => n.id), ...segWetRight.map((n) => n.id), 'n_trap_arrow', 'n_fork_b']);
  edges.push(['n_fork_b', 'branch_b1_1']);
  edges.push(['n_fork_b', 'branch_b2_1']);
  chain([...branchB1.map((n) => n.id), 'n_hub_bc']);
  chain([...branchB2.map((n) => n.id), 'n_hub_bc']);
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
  if (nodeId === 'n_start' || nodeId.startsWith('seg_forest_')) return 0;
  if (nodeId === 'n_fork_a' || nodeId.startsWith('branch_a1_')) return 1;
  if (nodeId.startsWith('branch_a2_')) return 2;
  if (nodeId === JAIL_NODE_ID || nodeId.startsWith('seg_mount_') || nodeId.startsWith('seg_wet_') || nodeId === 'n_trap_arrow') return 3;
  if (nodeId === 'n_fork_b' || nodeId.startsWith('branch_b1_') || nodeId.startsWith('branch_b2_')) return 4;
  return 5; // n_hub_bc, n_fork_c, branch_c1_*, n_kill_mount, seg_return_*
}

const WHEEL_CENTER_X = 1220;
const WHEEL_CENTER_Y = 2120;
const WHEEL_SAFE_RADIUS = 535;
const MIN_NODE_SPACING = 90;

/**
 * 沿参数曲线按弧长均匀重采样 count 个点，保证相邻格子在任意曲线弯度下都分布匀称。
 */
function sampleCurveUniform(
  evalFn: (t: number) => [number, number],
  count: number,
  fineSteps = 140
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

function clampAndProtectWheel(node: MapNode): void {
  const maxY = node.x < 1920 ? 1715 : 1835;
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
 * 利用中庭大片空地形成每局差异鲜明的蛇形、深谷、拱门、阶梯等路线形态，并通过松弛确保任意两格不重叠。
 */
function deformNonWheelGeometry(nodes: MapNode[], rng: () => number): void {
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

  // 1. 左侧纵道 seg_forest_1..13 (seg_forest_14 保持西北出发角位置)
  const forestStyle = Math.floor(rng() * 5);
  const forestAmp = 180 + rng() * 155;
  const forestPts = sampleCurveUniform((t) => {
    const y = 1560 + (295 - 1560) * t;
    const bell = Math.sin(Math.PI * t);
    let dx = 0;
    if (forestStyle === 0) dx = forestAmp * Math.pow(bell, 0.85);
    else if (forestStyle === 1) dx = 135 * bell + 125 * Math.sin(2 * Math.PI * t) * bell;
    else if (forestStyle === 2) dx = forestAmp * (0.45 + 0.55 * Math.sin(3 * Math.PI * t)) * bell;
    else if (forestStyle === 3) dx = forestAmp * Math.min(1, Math.sin(Math.PI * t) * 1.45);
    else dx = 90 + forestAmp * 0.7 * Math.sin(Math.PI * t * 1.5) * bell;
    return [150 + Math.max(-25, dx), y];
  }, 13);
  setPath(
    Array.from({ length: 13 }, (_, i) => `seg_forest_${i + 1}`),
    forestPts
  );

  // 2. 北侧外环 branch_a1_1..16 (y 在 [98, 255] 安全走廊内起伏)
  const a1Style = Math.floor(rng() * 5);
  const a1Amp = 48 + rng() * 34;
  const a1Phase = rng() * Math.PI * 2;
  const a1Pts = sampleCurveUniform((t) => {
    const x = 445 + (1895 - 445) * t;
    const env = Math.sin(Math.PI * t);
    let y = 152;
    if (a1Style === 0) y = 115 + 118 * Math.sin(Math.PI * t);
    else if (a1Style === 1) y = 165 - 66 * Math.sin(Math.PI * t) + 40 * Math.sin(3 * Math.PI * t) * env;
    else if (a1Style === 2) y = 158 + a1Amp * Math.sin(2 * Math.PI * t + a1Phase * 0.3) * (0.35 + 0.65 * env);
    else if (a1Style === 3) y = 118 + 110 * Math.abs(Math.sin(2 * Math.PI * t)) * env;
    else y = 175 + a1Amp * Math.cos(3 * Math.PI * t) * env;
    return [x, Math.max(98, Math.min(252, y))];
  }, 16);
  setPath(
    Array.from({ length: 16 }, (_, i) => `branch_a1_${i + 1}`),
    a1Pts
  );

  // 3. 北侧内环 branch_a2_1..16 —— 深入中庭上半片空地 ([470..1950, 335..835])
  const a2Style = Math.floor(rng() * 5);
  const a2Depth = 295 + rng() * 140; // 最深下探到 ~820
  const a2Shift = (rng() - 0.5) * 160;
  const a2Pts = sampleCurveUniform((t) => {
    const xBase = 475 + (1955 - 475) * t;
    const x = xBase + a2Shift * Math.sin(Math.PI * t) * Math.sin(2 * Math.PI * t);
    const bell = Math.sin(Math.PI * t);
    let y = 395;
    if (a2Style === 0) {
      // 深U峡谷深入中庭
      y = 385 - 40 * t + a2Depth * Math.pow(bell, 0.85);
    } else if (a2Style === 1) {
      // 巨龙双峰大波浪
      y = 420 + (a2Depth * 0.68) * bell + 145 * Math.sin(3 * Math.PI * t) * bell;
    } else if (a2Style === 2) {
      // 梯田深谷：快降后中庭平走再陡升
      y = 385 + a2Depth * Math.min(1, Math.sin(Math.PI * t) * 1.45) - 35 * Math.sin(2 * Math.PI * t) * bell;
    } else if (a2Style === 3) {
      // 驼峰 S 型曲线
      y = 530 + 245 * Math.sin(2 * Math.PI * t) * (0.3 + 0.7 * bell) - 110 * (1 - bell);
    } else {
      // 非对称深湾斜谷
      y = 390 + (a2Depth * 0.92) * Math.sin(Math.PI * Math.pow(t, 0.72));
    }
    return [x, Math.max(330, Math.min(835, y))];
  }, 16);
  setPath(
    Array.from({ length: 16 }, (_, i) => `branch_a2_${i + 1}`),
    a2Pts
  );

  // 4. 东北山地横向走廊 seg_mount_1..5 (seg_mount_6 保持东北起点)
  const mountStyle = Math.floor(rng() * 4);
  const mountAmp = 45 + rng() * 42;
  const mountPts = sampleCurveUniform((t) => {
    const x = 2145 + (2645 - 2145) * t;
    const env = Math.sin(Math.PI * t);
    let y = 155;
    if (mountStyle === 0) y = 145 + mountAmp * Math.sin(Math.PI * t);
    else if (mountStyle === 1) y = 175 - mountAmp * Math.sin(Math.PI * t);
    else if (mountStyle === 2) y = 165 + mountAmp * Math.sin(2 * Math.PI * t) * (0.4 + 0.6 * env);
    else y = 155 + mountAmp * Math.cos(2.5 * Math.PI * t) * env;
    return [x, Math.max(100, Math.min(265, y))];
  }, 5);
  setPath(
    Array.from({ length: 5 }, (_, i) => `seg_mount_${i + 1}`),
    mountPts
  );

  // 5. 东侧湿地/海湾走廊 seg_wet_1..10 + n_trap_arrow (11 格，在中庭东腹地 [2150..2855, 275..890] 变换)
  const wetStyle = Math.floor(rng() * 5);
  const wetSwing = 330 + rng() * 260;
  const wetPts = sampleCurveUniform((t) => {
    const y = 275 + (855 - 275) * t;
    const bell = Math.sin(Math.PI * t);
    let x = 2820;
    if (wetStyle === 0) {
      // 向中庭大腹地大幅左凸弯弧
      x = 2825 - wetSwing * Math.pow(bell, 0.85);
    } else if (wetStyle === 1) {
      // 大 S 形海岸河曲
      x = 2560 + 275 * Math.cos(1.85 * Math.PI * t);
    } else if (wetStyle === 2) {
      // 双海湾凹谷
      x = 2820 - wetSwing * (0.5 + 0.5 * Math.sin(3 * Math.PI * t)) * bell;
    } else if (wetStyle === 3) {
      // 斜切中庭内角折弯
      x = 2825 - wetSwing * Math.sin(Math.PI * Math.pow(t, 1.35));
    } else {
      // 梯田曲流
      x = 2720 - (wetSwing * 0.65) * Math.sin(Math.PI * t) + 125 * Math.sin(3 * Math.PI * t) * bell;
    }
    return [Math.max(2135, Math.min(2860, x)), y];
  }, 11);
  setPath(
    [...Array.from({ length: 10 }, (_, i) => `seg_wet_${i + 1}`), 'n_trap_arrow'],
    wetPts
  );

  // 6. 东南深海宝库支线 branch_b1_1..9 ([2660, 955] -> [2075, 1565])
  const b1Style = Math.floor(rng() * 4);
  const b1Offset = (b1Style % 2 === 0 ? -1 : 1) * (150 + rng() * 115);
  const b1Pts = sampleCurveUniform((t) => {
    const xBase = 2660 + (2075 - 2660) * t;
    const yBase = 955 + (1565 - 955) * t;
    const bell = Math.sin(Math.PI * t);
    // 法向向量约为 (-0.71, -0.71)
    let normalShift = 0;
    if (b1Style < 2) {
      normalShift = b1Offset * bell;
    } else if (b1Style === 2) {
      normalShift = 185 * Math.sin(2 * Math.PI * t) * (0.35 + 0.65 * bell);
    } else {
      normalShift = -220 * Math.pow(bell, 0.75);
    }
    const nx = xBase + normalShift * 0.7;
    const ny = yBase + normalShift * 0.7;
    return [Math.max(1980, Math.min(2690, nx)), Math.max(915, Math.min(1620, ny))];
  }, 9);
  setPath(
    Array.from({ length: 9 }, (_, i) => `branch_b1_${i + 1}`),
    b1Pts
  );

  // 7. 东南海岸大道 branch_b2_1..6 & 8..14 (branch_b2_7 保持东南角起点)
  const b2Amp1 = (rng() > 0.5 ? -1 : 1) * (40 + rng() * 65);
  const b2PtsA = sampleCurveUniform((t) => {
    const y = 1060 + (1600 - 1060) * t;
    const x = 2825 + b2Amp1 * Math.sin(Math.PI * t) - 55 * Math.sin(2 * Math.PI * t) * Math.sin(Math.PI * t);
    return [Math.max(2640, Math.min(2865, x)), y];
  }, 6);
  setPath(
    Array.from({ length: 6 }, (_, i) => `branch_b2_${i + 1}`),
    b2PtsA
  );

  const b2Amp2 = 45 + rng() * 55;
  const b2Dir2 = rng() > 0.45 ? 1 : -1;
  const b2PtsB = sampleCurveUniform((t) => {
    const x = 2705 + (2070 - 2705) * t;
    const y = 1735 + b2Dir2 * b2Amp2 * Math.sin(Math.PI * t) + 35 * Math.sin(2 * Math.PI * t) * Math.sin(Math.PI * t);
    return [x, Math.max(1635, Math.min(1830, y))];
  }, 7);
  setPath(
    Array.from({ length: 7 }, (_, i) => `branch_b2_${i + 8}`),
    b2PtsB
  );

  // 8. 中下极地/山谷通道 branch_c1_1..16 + n_kill_mount (17 格) —— 利用中庭中下半区 ([430..1720, 955..1560])
  const c1Style = Math.floor(rng() * 5);
  const c1Peak = 370 + rng() * 145; // 向上冲起高度，最高 y ≈ 960（与 branch_a2 的 <=835 留足 >125px 空隙）
  const c1Pts = sampleCurveUniform((t) => {
    const x = 1695 + (785 - 1695) * t - 260 * Math.sin(Math.PI * t) * Math.sin(Math.PI * t * 0.7);
    const bell = Math.sin(Math.PI * t);
    let y = 1480;
    if (c1Style === 0) {
      // 高耸雪山大拱门：一路高冲入中庭中心再滑向西侧
      y = 1495 + 65 * t - c1Peak * Math.pow(bell, 0.8);
    } else if (c1Style === 1) {
      // 双峰大河曲 S 弯
      y = 1320 - 280 * bell + 210 * Math.sin(2.5 * Math.PI * t) * (0.35 + 0.65 * bell);
    } else if (c1Style === 2) {
      // 深盆地平走走廊
      y = 1505 - c1Peak * Math.min(1, Math.sin(Math.PI * t) * 1.55);
    } else if (c1Style === 3) {
      // 左高右低大瀑布斜折线
      y = 1525 - (c1Peak * 0.95) * Math.sin(Math.PI * Math.pow(t, 1.45));
    } else {
      // 极地冰峰三折线
      y = 1445 - c1Peak * 0.68 * bell - 155 * Math.cos(3 * Math.PI * t) * bell;
    }
    return [Math.max(415, Math.min(1735, x)), Math.max(955, Math.min(1560, y))];
  }, 17);
  setPath(
    [...Array.from({ length: 16 }, (_, i) => `branch_c1_${i + 1}`), 'n_kill_mount'],
    c1Pts
  );

  // 9. 归途大道 seg_return_1..6 ([700..255], 远离转盘保持安全曲线)
  const retStyle = Math.floor(rng() * 3);
  const retAmp = 45 + rng() * 45;
  const retPts = sampleCurveUniform((t) => {
    const x = 695 + (255 - 695) * t;
    const bell = Math.sin(Math.PI * t);
    const y =
      retStyle === 0
        ? 1665 - retAmp * bell
        : retStyle === 1
          ? 1660 + (rng() > 0.5 ? 1 : -1) * 40 * Math.sin(2 * Math.PI * t) * bell
          : 1645 - retAmp * 0.7 * Math.pow(bell, 0.7);
    return [x, Math.max(1585, Math.min(1705, y))];
  }, 6);
  setPath(
    Array.from({ length: 6 }, (_, i) => `seg_return_${i + 1}`),
    retPts
  );

  // 10. 防重叠松弛与边界/转盘保护（确保任意节点两两距离 >= MIN_NODE_SPACING）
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

  for (let iter = 0; iter < 18; iter++) {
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
 * - 严格保留下方【南境魔鬼大转盘 (branch_c2_*)】、4个出发角坐标不变；
 * - 对除转盘外的 7 条主要道路应用程序化几何曲线变形，使每局地图走廊轮廓、弯道形状截然不同；
 * - 对其余 6 大生态分区的地形主题(biome)进行每局随机轮转；
 * - 将非锚点格子（动物格/抽奖格/加减速/宝箱/入狱）及「飞跃陷阱 -> 死骑行动物」随机打乱重排与连线飞跃方向。
 */
export function generateDynamicMapNodes(rng: () => number = Math.random): MapNode[] {
  const nodes: MapNode[] = MAP_NODES.map((n) => ({
    ...n,
    next: [...n.next],
    prev: [...n.prev],
    forkBranches: n.forkBranches ? n.forkBranches.map((b) => ({ ...b, diceValues: [...b.diceValues] })) : undefined,
  }));

  // 0. 每局随机变换非转盘赛道的几何走势，打破直板方框重复感
  deformNonWheelGeometry(nodes, rng);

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
