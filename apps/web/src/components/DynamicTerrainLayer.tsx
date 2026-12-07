import { memo, useMemo } from 'react';
import {
  BIOME_LABELS,
  WHEEL_CENTER_X,
  WHEEL_CENTER_Y,
  type BiomeType,
  type MapNode,
} from '@animal-monopoly/shared';

interface DynamicTerrainLayerProps {
  nodes: MapNode[];
  boardW: number;
  boardH: number;
}

const BIOME_PALETTE: Record<
  BiomeType,
  { blob: string; contour: string; primary: string; secondary: string; accent: string }
> = {
  forest: {
    blob: 'rgba(16, 185, 129, 0.14)',
    contour: 'rgba(5, 150, 105, 0.14)',
    primary: '#15803D',
    secondary: '#22C55E',
    accent: '#86EFAC',
  },
  savanna: {
    blob: 'rgba(245, 158, 11, 0.14)',
    contour: 'rgba(217, 119, 6, 0.15)',
    primary: '#B45309',
    secondary: '#F59E0B',
    accent: '#FDE68A',
  },
  ocean: {
    blob: 'rgba(6, 182, 212, 0.15)',
    contour: 'rgba(8, 145, 178, 0.16)',
    primary: '#0284C7',
    secondary: '#22D3EE',
    accent: '#BAE6FD',
  },
  mountain: {
    blob: 'rgba(120, 113, 108, 0.14)',
    contour: 'rgba(87, 83, 78, 0.16)',
    primary: '#57534E',
    secondary: '#A8A29E',
    accent: '#F5F5F4',
  },
  wetland: {
    blob: 'rgba(20, 184, 166, 0.14)',
    contour: 'rgba(13, 148, 136, 0.15)',
    primary: '#0F766E',
    secondary: '#2DD4BF',
    accent: '#99F6E4',
  },
  polar: {
    blob: 'rgba(56, 189, 248, 0.15)',
    contour: 'rgba(2, 132, 199, 0.16)',
    primary: '#0369A1',
    secondary: '#7DD3FC',
    accent: '#F0F9FF',
  },
};

function createSeededRng(seedNum: number): () => number {
  let state = (seedNum >>> 0) || 135792468;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function getZoneIndexByNode(nodeId: string): number {
  if (
    nodeId === 'n_start' ||
    nodeId === 'n_diamond_west' ||
    nodeId === 'n_red_star_west' ||
    nodeId.startsWith('seg_forest_') ||
    nodeId.startsWith('ext_forest_') ||
    nodeId.startsWith('cross_loop_')
  ) {
    return 0;
  }
  if (nodeId === 'n_fork_a' || nodeId.startsWith('branch_a1_')) return 1;
  if (nodeId.startsWith('branch_a2_')) return 2;
  if (
    nodeId === 'n_hub_ab' ||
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
    nodeId === 'n_jail_south' ||
    nodeId === 'n_black_star_east' ||
    nodeId.startsWith('branch_b1_') ||
    nodeId.startsWith('branch_b2_') ||
    nodeId.startsWith('ext_b2a_')
  ) {
    return 4;
  }
  return 5;
}

/**
 * 构建闭合平滑有机板块路径（用于手绘感地图底纹板块与湖泊/林区轮廓）
 */
function buildOrganicBlobPath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  points: number,
  rng: () => number
): string {
  const pts: Array<[number, number]> = [];
  const baseRot = rng() * Math.PI * 2;
  for (let i = 0; i < points; i++) {
    const angle = baseRot + (Math.PI * 2 * i) / points;
    const wobble = 0.78 + rng() * 0.42;
    pts.push([
      Math.round(cx + Math.cos(angle) * rx * wobble),
      Math.round(cy + Math.sin(angle) * ry * wobble),
    ]);
  }
  const len = pts.length;
  const startMidX = (pts[len - 1][0] + pts[0][0]) / 2;
  const startMidY = (pts[len - 1][1] + pts[0][1]) / 2;
  let d = `M ${startMidX.toFixed(1)} ${startMidY.toFixed(1)}`;
  for (let i = 0; i < len; i++) {
    const p = pts[i];
    const next = pts[(i + 1) % len];
    const mx = (p[0] + next[0]) / 2;
    const my = (p[1] + next[1]) / 2;
    d += ` Q ${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  return `${d} Z`;
}

interface LandmarkItem {
  id: string;
  x: number;
  y: number;
  biome: BiomeType;
  scale: number;
  variant: number;
}

interface ZoneBlob {
  id: string;
  biome: BiomeType;
  cx: number;
  cy: number;
  path: string;
  innerPath: string;
}

function TerrainMotif({ item }: { item: LandmarkItem }) {
  const pal = BIOME_PALETTE[item.biome];
  const { x, y, scale, biome, variant } = item;

  if (biome === 'forest') {
    return (
      <g transform={`translate(${x}, ${y}) scale(${scale})`} opacity={0.55}>
        <ellipse cx={0} cy={22} rx={42} ry={12} fill={pal.accent} opacity={0.55} />
        {/* 左侧杉树 */}
        <rect x={-26} y={6} width={6} height={14} rx={2} fill="#78350F" />
        <polygon points="-38,8 -23,-22 -8,8" fill={pal.primary} />
        <polygon points="-35,-6 -23,-30 -11,-6" fill={pal.secondary} />
        {/* 中央大树 */}
        <rect x={-3} y={4} width={7} height={18} rx={2} fill="#78350F" />
        <polygon points="-22,6 0,-36 22,6" fill={pal.primary} />
        <polygon points="-18,-10 0,-44 18,-10" fill={pal.secondary} />
        <circle cx={24} cy={8} r={14} fill={pal.secondary} />
        <circle cx={30} cy={12} r={10} fill={pal.primary} opacity={0.75} />
        {variant % 2 === 0 && (
          <circle cx={-12} cy={20} r={4} fill="#FDE047" opacity={0.8} />
        )}
      </g>
    );
  }

  if (biome === 'mountain') {
    return (
      <g transform={`translate(${x}, ${y}) scale(${scale})`} opacity={0.56}>
        <ellipse cx={0} cy={24} rx={52} ry={12} fill={pal.secondary} opacity={0.32} />
        {/* 左后峰 */}
        <polygon points="-48,22 -20,-24 8,22" fill="#78716C" />
        <polygon points="-28,-11 -20,-24 -12,-11 -16,-8 -22,-10" fill="#F8FAFC" />
        {/* 主雪峰 */}
        <polygon points="-26,24 6,-42 42,24" fill="#57534E" />
        <polygon points="6,-42 42,24 12,24" fill="#44403C" opacity={0.5} />
        <polygon points="-7,-14 6,-42 20,-14 13,-10 5,-16 -1,-9" fill="#FFFFFF" />
        {/* 右矮峰 */}
        <polygon points="18,24 38,-10 56,24" fill="#A8A29E" />
        {variant % 2 === 0 && (
          <path d="M -32 -32 Q -25 -38 -20 -31 Q -15 -38 -8 -32" fill="none" stroke="#57534E" strokeWidth={2.2} strokeLinecap="round" />
        )}
      </g>
    );
  }

  if (biome === 'ocean') {
    return (
      <g transform={`translate(${x}, ${y}) scale(${scale})`} opacity={0.56}>
        <ellipse cx={0} cy={6} rx={48} ry={22} fill={pal.accent} opacity={0.5} />
        <path d="M -36 0 Q -24 -10 -12 0 T 12 0 T 36 0" fill="none" stroke={pal.primary} strokeWidth={3.5} strokeLinecap="round" />
        <path d="M -28 12 Q -16 4 -4 12 T 20 12 T 38 12" fill="none" stroke={pal.secondary} strokeWidth={3} strokeLinecap="round" />
        {/* 珊瑚枝 / 贝壳岛点缀 */}
        <path d="M -18 -6 L -18 -22 M -18 -14 L -26 -20 M -18 -16 L -10 -22" fill="none" stroke="#FB7185" strokeWidth={3.2} strokeLinecap="round" />
        <circle cx={22} cy={-12} r={5} fill="#FBBF24" opacity={0.85} />
      </g>
    );
  }

  if (biome === 'savanna') {
    return (
      <g transform={`translate(${x}, ${y}) scale(${scale})`} opacity={0.56}>
        {/* 沙丘波纹 */}
        <path d="M -48 20 Q -16 -6 14 16 Q 34 2 52 20 Z" fill={pal.accent} opacity={0.7} />
        {/* 金合欢树 */}
        <path d="M -6 18 Q -4 0 -10 -16" fill="none" stroke="#78350F" strokeWidth={5} strokeLinecap="round" />
        <path d="M -6 -2 L 8 -14" fill="none" stroke="#78350F" strokeWidth={3.5} strokeLinecap="round" />
        <ellipse cx={-6} cy={-20} rx={30} ry={10} fill={pal.primary} />
        <ellipse cx={6} cy={-16} rx={18} ry={7} fill={pal.secondary} />
        {/* 草丛 */}
        <path d="M 22 18 L 18 6 M 25 18 L 26 4 M 28 18 L 34 8" stroke="#D97706" strokeWidth={2.5} strokeLinecap="round" />
      </g>
    );
  }

  if (biome === 'wetland') {
    return (
      <g transform={`translate(${x}, ${y}) scale(${scale})`} opacity={0.58}>
        {/* 碧绿湿地水塘与荷叶 */}
        <ellipse cx={0} cy={10} rx={48} ry={18} fill={pal.accent} opacity={0.75} />
        <ellipse cx={-6} cy={12} rx={30} ry={10} fill={pal.secondary} opacity={0.4} />
        <circle cx={-12} cy={10} r={9} fill="#16A34A" opacity={0.85} />
        <polygon points="-12,10 -4,6 -5,14" fill={pal.accent} />
        <circle cx={14} cy={14} r={7} fill="#22C55E" opacity={0.85} />
        {/* 芦苇簇 */}
        <path d="M 26 16 L 28 -14 M 32 18 L 36 -10 M -34 14 L -38 -12" stroke="#0F766E" strokeWidth={2.5} strokeLinecap="round" />
        <ellipse cx={28} cy={-16} rx={3} ry={7} fill="#92400E" />
        <ellipse cx={36} cy={-12} rx={2.5} ry={6} fill="#92400E" />
      </g>
    );
  }

  // polar 极地冰山浮冰与雪花结晶
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} opacity={0.58}>
      <ellipse cx={0} cy={18} rx={46} ry={12} fill="#BAE6FD" opacity={0.7} />
      <polygon points="-32,16 -12,-28 8,16" fill="#38BDF8" opacity={0.8} />
      <polygon points="-12,-28 8,16 -6,16" fill="#E0F2FE" />
      <polygon points="4,18 22,-14 38,18" fill="#7DD3FC" opacity={0.85} />
      <polygon points="22,-14 38,18 26,18" fill="#FFFFFF" />
      {/* 精致六角冰晶 */}
      <g transform="translate(-32, -16)" stroke="#0284C7" strokeWidth={2} strokeLinecap="round">
        <line x1={-7} y1={0} x2={7} y2={0} />
        <line x1={-3.5} y1={-6} x2={3.5} y2={6} />
        <line x1={-3.5} y1={6} x2={3.5} y2={-6} />
      </g>
    </g>
  );
}

/**
 * 根据每局动态地图节点坐标与分区生态类型，实时生成富有绘本感的手绘矢量 SVG 地形景观层
 */
export const DynamicTerrainLayer = memo(function DynamicTerrainLayer({
  nodes,
  boardW,
  boardH,
}: DynamicTerrainLayerProps) {
  const terrain = useMemo(() => {
    // 基于全图当前坐标与 biome 生成确定性随机种子（同局稳定不变，换局立变风格）
    let hash = 2166136261;
    for (const n of nodes) {
      hash ^= ((n.x * 31 + n.y * 17) | 0) + n.biome.charCodeAt(0) * 131;
      hash = Math.imul(hash, 16777619);
    }
    const rng = createSeededRng(hash >>> 0);

    // 计算 6 大非转盘生态分区的质心与真实 biome
    const zoneBuckets: MapNode[][] = [[], [], [], [], [], []];
    for (const n of nodes) {
      if (n.id.startsWith('branch_c2_')) continue;
      zoneBuckets[getZoneIndexByNode(n.id)].push(n);
    }

    const zoneBiomes: BiomeType[] = [];
    const blobs: ZoneBlob[] = zoneBuckets.map((bucket, idx) => {
      const biome = bucket[0]?.biome ?? 'forest';
      zoneBiomes.push(biome);
      const cx =
        bucket.length > 0
          ? Math.round(bucket.reduce((s, item) => s + item.x, 0) / bucket.length)
          : 1200;
      const cy =
        bucket.length > 0
          ? Math.round(bucket.reduce((s, item) => s + item.y, 0) / bucket.length)
          : 900;
      const rx = idx === 1 || idx === 2 || idx === 5 ? 460 + rng() * 140 : 340 + rng() * 120;
      const ry = idx === 0 || idx === 3 || idx === 4 ? 360 + rng() * 120 : 260 + rng() * 110;
      return {
        id: `zone_blob_${idx}`,
        biome,
        cx,
        cy,
        path: buildOrganicBlobPath(cx, cy, rx, ry, 10, rng),
        innerPath: buildOrganicBlobPath(cx, cy, rx * 0.62, ry * 0.62, 8, rng),
      };
    });

    // 为东南与西南双底翼补齐柔和生态光斑，让整幅 3360x2960 大地图从左上到右下角地貌饱满统一
    const seNodes = nodes.filter((n) => n.id.startsWith('branch_b2_') || n.id.startsWith('ext_b2a_'));
    if (seNodes.length > 0) {
      const seCx = Math.round(seNodes.reduce((s, item) => s + item.x, 0) / seNodes.length);
      const seCy = Math.round(seNodes.reduce((s, item) => s + item.y, 0) / seNodes.length);
      const seBiome = seNodes[0]?.biome ?? zoneBiomes[4] ?? 'ocean';
      blobs.push({
        id: 'zone_blob_se',
        biome: seBiome,
        cx: seCx,
        cy: seCy,
        path: buildOrganicBlobPath(seCx, seCy, 480 + rng() * 110, 390 + rng() * 90, 10, rng),
        innerPath: buildOrganicBlobPath(seCx, seCy, 290 + rng() * 70, 240 + rng() * 60, 8, rng),
      });
    }
    blobs.push({
      id: 'zone_blob_sw',
      biome: zoneBiomes[5] ?? 'polar',
      cx: 620,
      cy: 2220,
      path: buildOrganicBlobPath(620, 2220, 390 + rng() * 80, 410 + rng() * 80, 10, rng),
      innerPath: buildOrganicBlobPath(620, 2220, 240 + rng() * 50, 255 + rng() * 50, 8, rng),
    });

    // 为大棋盘中庭增加 1 条随机走向的手绘河川/山脊带，视觉丰富度大幅提升
    const riverStartY = 640 + rng() * 320;
    const riverMidY1 = 840 + rng() * 360;
    const riverMidY2 = 790 + rng() * 360;
    const riverEndY = 690 + rng() * 320;
    const riverPath = `M 420 ${Math.round(riverStartY)} C 1080 ${Math.round(riverMidY1)}, 1980 ${Math.round(riverMidY2)}, ${boardW - 420} ${Math.round(riverEndY)}`;
    const riverBiome: BiomeType = zoneBiomes[Math.floor(rng() * zoneBiomes.length)] ?? 'wetland';

    // 寻找中庭里离所有路线节点最远的开阔中心点，用来放置中央绘本标题徽章
    let bestHub = { x: Math.round(boardW * 0.48), y: Math.round(boardH * 0.36), minDist: 0 };
    for (let gx = 820; gx <= boardW - 820; gx += 120) {
      for (let gy = 580; gy <= 1450; gy += 105) {
        const wheelDist = Math.hypot(gx - WHEEL_CENTER_X, gy - WHEEL_CENTER_Y);
        if (wheelDist < 660) continue;
        let nearest = Infinity;
        for (const n of nodes) {
          const d = Math.hypot(gx - n.x, gy - n.y);
          if (d < nearest) nearest = d;
        }
        if (nearest > bestHub.minDist) {
          bestHub = { x: gx, y: gy, minDist: nearest };
        }
      }
    }

    // 扫描大棋盘全区域（含左下角与右下角全部新拓展领土）放置矢量地形小插画，仅避开转盘圆环本身与各轨道格
    const landmarks: LandmarkItem[] = [];
    const candidateCols = 12;
    const candidateRows = 13;
    const minX = 250;
    const maxX = boardW - 250;
    const minY = 240;
    const maxY = boardH - 220;
    for (let r = 0; r < candidateRows; r++) {
      for (let c = 0; c < candidateCols; c++) {
        const baseX = minX + ((maxX - minX) * (c + 0.5)) / candidateCols;
        const baseY = minY + ((maxY - minY) * (r + 0.5)) / candidateRows;
        const px = Math.round(baseX + (rng() - 0.5) * 125);
        const py = Math.round(baseY + (rng() - 0.5) * 105);

        if (Math.hypot(px - WHEEL_CENTER_X, py - WHEEL_CENTER_Y) < 540) continue;
        if (Math.hypot(px - bestHub.x, py - bestHub.y) < 195) continue;

        let nearestNode: MapNode | null = null;
        let nearestDist = Infinity;
        for (const n of nodes) {
          const d = Math.hypot(px - n.x, py - n.y);
          if (d < nearestDist) {
            nearestDist = d;
            nearestNode = n;
          }
        }
        if (nearestDist < 126 || !nearestNode) continue;

        // 确保不同插画间也不重叠
        if (landmarks.some((l) => Math.hypot(l.x - px, l.y - py) < 148)) continue;

        const biome = nearestNode.id.startsWith('branch_c2_')
          ? zoneBiomes[5] ?? 'polar'
          : nearestNode.biome;
        const scale = nearestDist > 220 ? 1.15 + rng() * 0.4 : 0.8 + rng() * 0.28;

        landmarks.push({
          id: `lm_${r}_${c}`,
          x: px,
          y: py,
          biome,
          scale: Number(scale.toFixed(2)),
          variant: Math.floor(rng() * 10),
        });
      }
    }

    // 围绕中庭核心的 4 个随机装饰生态图标展示
    const uniqueBiomes = Array.from(new Set(zoneBiomes)).slice(0, 4);

    return {
      blobs,
      riverPath,
      riverColor: BIOME_PALETTE[riverBiome].contour,
      landmarks,
      bestHub,
      uniqueBiomes,
    };
  }, [nodes, boardW]);

  return (
    <>
      <svg
        className="pointer-events-none absolute inset-0"
        width={boardW}
        height={boardH}
        aria-hidden="true"
      >
        {/* 各生态分区有机渐变板块与手绘等高线 */}
        {terrain.blobs.map((b) => {
          const pal = BIOME_PALETTE[b.biome];
          return (
            <g key={b.id}>
              <path d={b.path} fill={pal.blob} stroke={pal.contour} strokeWidth={3} strokeDasharray="12 10" />
              <path d={b.innerPath} fill="none" stroke={pal.contour} strokeWidth={2} strokeDasharray="6 10" />
            </g>
          );
        })}

        {/* 贯穿中庭的淡雅地理脉络水系/山谷轨迹 */}
        <path
          d={terrain.riverPath}
          fill="none"
          stroke={terrain.riverColor}
          strokeWidth={44}
          strokeLinecap="round"
          opacity={0.45}
        />
        <path
          d={terrain.riverPath}
          fill="none"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth={10}
          strokeDasharray="18 22"
          strokeLinecap="round"
        />

        {/* 动态避让节点后填充的丰富 SVG 地貌景观插画群 */}
        {terrain.landmarks.map((item) => (
          <TerrainMotif key={item.id} item={item} />
        ))}
      </svg>

      {/* 自适应中庭最开阔处的“生态百兽大世界”地标徽章 */}
      <div
        className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center opacity-35 select-none"
        style={{
          left: terrain.bestHub.x,
          top: terrain.bestHub.y,
        }}
      >
        <div className="rounded-full border border-amber-800/15 bg-amber-50/55 px-7 py-3 text-center backdrop-blur-[1px]">
          <div className="text-3xl tracking-[0.28em]">
            {terrain.uniqueBiomes
              .map((b) =>
                b === 'forest'
                  ? '🌲'
                  : b === 'savanna'
                    ? '🌾'
                    : b === 'ocean'
                      ? '🌊'
                      : b === 'mountain'
                        ? '⛰️'
                        : b === 'wetland'
                          ? '🪷'
                          : '❄️'
              )
              .join('')}
          </div>
          <div className="mt-1 text-xl font-black tracking-[0.42em] text-amber-950">
            生态百兽大世界
          </div>
          <div className="mt-1 text-[11px] font-bold tracking-widest text-amber-900/75">
            {terrain.uniqueBiomes.map((b) => BIOME_LABELS[b]).join(' · ')}
          </div>
        </div>
      </div>
    </>
  );
});
