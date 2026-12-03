import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BIOME_ICONS,
  BIOME_LABELS,
  BIOME_SHORT_LABELS,
  BOARD_HEIGHT,
  BOARD_WIDTH,
  CROSS_ARM,
  CROSS_CENTER_X,
  CROSS_CENTER_Y,
  MAP_NODES,
  MAP_NODE_MAP,
  STAR_LABELS,
  START_CORNER_MAP,
  WHEEL_CENTER_X,
  WHEEL_CENTER_Y,
  ECO_WEATHER_META,
  WHEEL_RADIUS,
  calcEffectiveAnimalToll,
  calcWeatherTollAdjust,
  getAnimalDef,
  getPlayerBiomeCounts,
  type AnimalDef,
  type BiomeType,
  type EcoWeatherId,
  type GameState,
  type MapNode,
  type PlayerState,
  type StarColor,
} from '@animal-monopoly/shared';
import {
  Box,
  Crosshair,
  Map as MapIcon,
  Maximize2,
  Navigation,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AnimalAvatar } from './AnimalAvatar';
import { DynamicTerrainLayer } from './DynamicTerrainLayer';
import { FlightEffectsLayer, type ActiveFlightMove } from './FlightEffectsLayer';
import { PlayerAvatar } from './PlayerAvatar';
import { PlayerNameTag, getDisplayPlayerName } from '../utils/playerView';

export type { ActiveFlightMove };

const BOARD_W = BOARD_WIDTH;
const BOARD_H = BOARD_HEIGHT;

const BIOME_TILE_BG: Record<BiomeType, string> = {
  forest: '#ECFDF5',
  savanna: '#FFFBEB',
  ocean: '#ECFEFF',
  polar: '#F0F9FF',
  mountain: '#F5F5F4',
  wetland: '#F0FDFA',
};

const BIOME_RING: Record<BiomeType, string> = {
  forest: '#10B981',
  savanna: '#F59E0B',
  ocean: '#06B6D4',
  polar: '#38BDF8',
  mountain: '#78716C',
  wetland: '#14B8A6',
};

const STAR_STYLE: Record<StarColor, { bg: string; border: string; text: string }> = {
  red: { bg: '#FFF1F2', border: '#E11D48', text: '红星' },
  green: { bg: '#ECFDF5', border: '#16A34A', text: '绿星' },
  blue: { bg: '#EFF6FF', border: '#2563EB', text: '蓝星·唯一' },
  yellow: { bg: '#FEFCE8', border: '#CA8A04', text: '黄星·唯一' },
  black: { bg: '#1E293B', border: '#0F172A', text: '黑星' },
};

interface WeatherCanvasTheme {
  viewportBg3D: string;
  viewportBg2D: string;
  boardSurface: string;
  boardBorder: string;
  boardRimShadow: string;
  miniHint: string;
  miniPillCls: string;
}

const WEATHER_CANVAS_THEME: Record<EcoWeatherId, WeatherCanvasTheme> = {
  blizzard: {
    viewportBg3D: 'radial-gradient(ellipse at 50% 35%, #EAF6FD 0%, #CAE6F8 64%, #9FCBE8 100%)',
    viewportBg2D: 'radial-gradient(circle at 20% 20%, rgba(56,189,248,0.18), transparent 45%), #E4F2FB',
    boardSurface: '#EFF8FF',
    boardBorder: '#7CC4EE',
    boardRimShadow: '#4A96C8',
    miniHint: '极地+1步·路费↑｜5~6点-1步',
    miniPillCls: 'border-sky-300/90 bg-sky-50/92 text-sky-900',
  },
  drought: {
    viewportBg3D: 'radial-gradient(ellipse at 50% 35%, #FFF4D8 0%, #F7DAA2 64%, #E6B46C 100%)',
    viewportBg2D: 'radial-gradient(circle at 80% 20%, rgba(251,146,60,0.18), transparent 45%), #FDF0D5',
    boardSurface: '#FFF6E2',
    boardBorder: '#E5A14B',
    boardRimShadow: '#BA7525',
    miniHint: '沙漠/毒物路费↑｜水系路费-20%',
    miniPillCls: 'border-amber-300/90 bg-amber-50/92 text-amber-950',
  },
  harvest: {
    viewportBg3D: 'radial-gradient(ellipse at 50% 35%, #FDF6DC 0%, #EFE1A8 64%, #DBC072 100%)',
    viewportBg2D: 'radial-gradient(circle at 30% 75%, rgba(234,179,8,0.18), transparent 45%), #F8EED0',
    boardSurface: '#FDF7DE',
    boardBorder: '#D4A843',
    boardRimShadow: '#A27B21',
    miniHint: '草/杂/生肖85折｜过起点+200',
    miniPillCls: 'border-yellow-400/90 bg-yellow-50/92 text-yellow-950',
  },
  monsoon: {
    viewportBg3D: 'radial-gradient(ellipse at 50% 35%, #E3F9F4 0%, #BAE9E1 64%, #8AD2C7 100%)',
    viewportBg2D: 'radial-gradient(circle at 75% 25%, rgba(20,184,166,0.18), transparent 45%), #E1F5F2',
    boardSurface: '#ECFCF8',
    boardBorder: '#57B8AC',
    boardRimShadow: '#2F887E',
    miniHint: '飞翔/疾速+1步｜水系路费↑',
    miniPillCls: 'border-teal-300/90 bg-teal-50/92 text-teal-950',
  },
  night_hunt: {
    viewportBg3D: 'radial-gradient(ellipse at 50% 35%, #2B2454 0%, #1C173B 65%, #110E27 100%)',
    viewportBg2D: 'radial-gradient(circle at 75% 20%, rgba(139,92,246,0.22), transparent 42%), #1A1638',
    boardSurface: '#28224D',
    boardBorder: '#6E5BB2',
    boardRimShadow: '#463783',
    miniHint: '肉/夜/斗+150攻｜爬树防+120',
    miniPillCls: 'border-violet-400/80 bg-indigo-950/90 text-violet-100',
  },
};

const PARTICLE_SEEDS = [
  { left: '6%', delay: '0s', dur: '5.4s', size: 12 },
  { left: '14%', delay: '1.8s', dur: '6.6s', size: 10 },
  { left: '23%', delay: '0.7s', dur: '5.8s', size: 14 },
  { left: '32%', delay: '2.9s', dur: '6.2s', size: 11 },
  { left: '41%', delay: '1.1s', dur: '5.2s', size: 13 },
  { left: '51%', delay: '3.4s', dur: '6.8s', size: 10 },
  { left: '60%', delay: '0.4s', dur: '5.9s', size: 12 },
  { left: '70%', delay: '2.2s', dur: '6.4s', size: 14 },
  { left: '79%', delay: '1.5s', dur: '5.5s', size: 11 },
  { left: '87%', delay: '3.1s', dur: '6.1s', size: 13 },
  { left: '94%', delay: '0.9s', dur: '5.7s', size: 10 },
];

function WeatherAtmosphereOverlay({ weatherId }: { weatherId: EcoWeatherId }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {weatherId === 'blizzard' && (
        <>
          <div className="absolute inset-0 shadow-[inset_0_0_55px_rgba(125,211,252,0.45)]" />
          {PARTICLE_SEEDS.map((p, i) => (
            <span
              key={i}
              className="animate-weather-snow absolute -top-4 text-sky-500/75 drop-shadow-xs select-none"
              style={{
                left: p.left,
                animationDelay: p.delay,
                animationDuration: p.dur,
                fontSize: `${p.size}px`,
              }}
            >
              {i % 3 === 0 ? '❄️' : '•'}
            </span>
          ))}
        </>
      )}
      {weatherId === 'drought' && (
        <>
          <div className="animate-weather-sun absolute -top-16 -right-14 h-56 w-56 rounded-full bg-radial from-amber-300/45 via-orange-200/20 to-transparent blur-xl" />
          <div className="absolute inset-0 shadow-[inset_0_0_50px_rgba(245,158,11,0.28)]" />
        </>
      )}
      {weatherId === 'harvest' && (
        <>
          <div className="absolute inset-0 shadow-[inset_0_0_45px_rgba(234,179,8,0.25)]" />
          {PARTICLE_SEEDS.slice(0, 8).map((p, i) => (
            <span
              key={i}
              className="animate-weather-leaf absolute -top-4 opacity-80 select-none"
              style={{
                left: p.left,
                animationDelay: p.delay,
                animationDuration: p.dur,
                fontSize: `${p.size}px`,
              }}
            >
              {i % 2 === 0 ? '🍂' : '🌾'}
            </span>
          ))}
        </>
      )}
      {weatherId === 'monsoon' && (
        <>
          <div className="absolute inset-0 shadow-[inset_0_0_45px_rgba(20,184,166,0.25)]" />
          {PARTICLE_SEEDS.slice(0, 9).map((p, i) => (
            <span
              key={i}
              className="animate-weather-wind absolute h-0.5 w-14 rounded-full bg-gradient-to-r from-transparent via-teal-400/55 to-sky-300/60"
              style={{
                left: `${(i * 11) % 75}%`,
                top: `${8 + ((i * 11) % 68)}%`,
                animationDelay: `${(i * 0.28).toFixed(2)}s`,
              }}
            />
          ))}
        </>
      )}
      {weatherId === 'night_hunt' && (
        <>
          <div className="animate-weather-sun absolute -top-10 -right-10 h-44 w-44 rounded-full bg-radial from-violet-300/25 via-indigo-400/10 to-transparent blur-xl" />
          <div className="absolute inset-0 shadow-[inset_0_0_60px_rgba(15,10,40,0.6)]" />
          {PARTICLE_SEEDS.map((p, i) => (
            <span
              key={i}
              className="animate-weather-star absolute text-amber-200/80 select-none"
              style={{
                left: p.left,
                top: `${6 + ((i * 17) % 78)}%`,
                animationDelay: `${(i * 0.35).toFixed(2)}s`,
                fontSize: `${Math.max(8, p.size - 3)}px`,
              }}
            >
              ✦
            </span>
          ))}
        </>
      )}
    </div>
  );
}

function getAnimalTileWeatherBadge(
  animal: AnimalDef,
  hasOwner: boolean,
  weatherId: EcoWeatherId,
  weatherAdj: number
): { label: string; cls: string } | null {
  if (weatherId === 'harvest') {
    const isDiscounted =
      !hasOwner &&
      (animal.tags.includes('herbivore') ||
        animal.tags.includes('omnivore') ||
        animal.tags.includes('zodiac'));
    if (isDiscounted) {
      return { label: '85折', cls: 'bg-amber-500 text-white' };
    }
    return null;
  }
  if (weatherAdj > 0) {
    return { label: '路费↑', cls: 'bg-emerald-600 text-white' };
  }
  if (weatherAdj < 0) {
    return { label: '↓20%', cls: 'bg-sky-500 text-white' };
  }
  if (weatherId === 'night_hunt') {
    const atkBuff =
      animal.tags.includes('carnivore') ||
      animal.tags.includes('nocturnal') ||
      animal.tags.includes('douShouQi');
    const defBuff = animal.tags.includes('climb');
    if (atkBuff || defBuff) {
      return { label: atkBuff ? '战力↑' : '防守↑', cls: 'bg-violet-600 text-white' };
    }
  }
  if (weatherId === 'blizzard' && animal.tags.includes('endangered')) {
    return { label: '免疫', cls: 'bg-cyan-600 text-white' };
  }
  if (weatherId === 'monsoon' && (animal.tags.includes('fly') || animal.tags.includes('fast'))) {
    return { label: '+1步', cls: 'bg-teal-600 text-white' };
  }
  return null;
}

export interface StarScanUiState {
  starColor: 'blue' | 'yellow';
  stage: 'find_player' | 'scan_animals' | 'locked';
  refPlayerId: string;
  refPlayerName: string;
  refPlayerEmoji: string;
  refPlayerAvatarImage?: string;
  refPlayerPos: string;
  litNodeIds: string[];
  headNodeId: string | null;
  targetTileId: string;
  animalId: string;
  stepIdx: number;
  totalAnimalSteps: number;
  bannerText: string;
}

interface BoardCanvasProps {
  game: GameState;
  mySlotId?: string | null;
  visualPositions?: Record<string, string>;
  activeStepNodeId?: string | null;
  stepDurationMs?: number;
  focusPlayerId?: string | null;
  focusTarget?: { nodeId: string; seq: number } | null;
  starScanUi?: StarScanUiState | null;
  activeFlightMoves?: ActiveFlightMove[] | null;
  flightFocusNodeId?: string | null;
  activeEmotes?: Record<string, { id: string; emote: string; label: string }>;
  /** 仅动画进行中暂藏提示（不消费，动画结束即放出） */
  isAnimBlocking?: boolean;
  suppressNotice?: boolean;
  onSelectTile?: (nodeId: string) => void;
  onOpenWeatherModal?: () => void;
}

export function BoardCanvas({
  game,
  mySlotId = null,
  visualPositions,
  activeStepNodeId,
  stepDurationMs = 460,
  focusPlayerId,
  focusTarget,
  starScanUi,
  activeFlightMoves,
  flightFocusNodeId,
  activeEmotes,
  isAnimBlocking = false,
  suppressNotice = false,
  onSelectTile,
  onOpenWeatherModal,
}: BoardCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const boardLayerRef = useRef<HTMLDivElement | null>(null);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [tiltDeg, setTiltDeg] = useState(44);
  const [yawDeg, setYawDeg] = useState(-6);
  const [scale, setScale] = useState(0.45);
  const [offset, setOffset] = useState({ x: 80, y: 40 });
  const liveTransformRef = useRef({ scale: 0.45, x: 80, y: 40 });
  const gestureRafRef = useRef<number | null>(null);
  const [followCurrent, setFollowCurrent] = useState(true);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, origX: 0, origY: 0 });
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; scale: number; midX: number; midY: number; origX: number; origY: number } | null>(null);
  const movedRef = useRef(false);
  const isOverviewRef = useRef(false);
  const [pingNodeId, setPingNodeId] = useState<string | null>(null);
  const pingTimerRef = useRef<number | null>(null);
  const [camTransitionMs, setCamTransitionMs] = useState(0);
  const [camLinear, setCamLinear] = useState(false);
  const hasMountedCamRef = useRef(false);
  const prevFocusPlayerIdRef = useRef<string | null>(null);
  const [turnCue, setTurnCue] = useState<{
    id: string;
    name: string;
    emoji: string;
    avatarImage?: string;
    color: string;
    isAI: boolean;
  } | null>(null);
  const turnCueTimerRef = useRef<number | null>(null);
  const [activeNotice, setActiveNotice] = useState<NonNullable<GameState['lastStep']>['floatingNotice'] | null>(null);
  const lastHandledNoticeIdRef = useRef<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const incoming = game.lastStep?.floatingNotice ?? null;
    if (isAnimBlocking) {
      // 走步/投骰动画中只暂藏不消费，确保同一步下发的轻飘字（如加速/滑倒/空踩）落脚后能完整展示
      if (noticeTimerRef.current) {
        window.clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = null;
      }
      setActiveNotice(null);
      return;
    }
    if (suppressNotice) {
      if (noticeTimerRef.current) {
        window.clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = null;
      }
      setActiveNotice(null);
      if (incoming) {
        // 已被更详细的主弹窗（扣款/进账/大播报/换季）覆盖的同一步飘字直接消费，防止主弹窗消失后“迟到重放”
        lastHandledNoticeIdRef.current = incoming.id;
      }
      return;
    }
    if (!incoming || incoming.id === lastHandledNoticeIdRef.current) return;
    lastHandledNoticeIdRef.current = incoming.id;
    setActiveNotice(incoming);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setActiveNotice(null);
      noticeTimerRef.current = null;
    }, 2600);
  }, [game.lastStep?.floatingNotice, suppressNotice, isAnimBlocking]);

  if (!dragging) {
    liveTransformRef.current = { scale, x: offset.x, y: offset.y };
  }

  const getSafeMinScale = () => {
    const cw = containerRef.current?.clientWidth ?? 800;
    const ch = containerRef.current?.clientHeight ?? 600;
    const fitBase = Math.min(cw / BOARD_W, ch / BOARD_H);
    // 手机与桌面端安全最小缩放下限，避免缩小过度导致 178 个元素同帧堆入小视口压垮移动端 GPU 内存
    return Math.max(0.11, Math.min(0.18, fitBase * 0.72));
  };

  const clampCameraOffset = (x: number, y: number, s: number) => {
    const cw = containerRef.current?.clientWidth ?? 800;
    const ch = containerRef.current?.clientHeight ?? 600;
    const minX = -BOARD_W * s - 280;
    const maxX = cw + 280;
    const minY = -BOARD_H * s - 280;
    const maxY = ch + 280;
    const safeX = Number.isFinite(x) ? Math.max(minX, Math.min(maxX, x)) : 0;
    const safeY = Number.isFinite(y) ? Math.max(minY, Math.min(maxY, y)) : 0;
    return { x: safeX, y: safeY };
  };

  const scheduleDomTransform = (x: number, y: number, s: number) => {
    const clamped = clampCameraOffset(x, y, s);
    liveTransformRef.current = { x: clamped.x, y: clamped.y, scale: s };
    if (gestureRafRef.current !== null) return;
    gestureRafRef.current = window.requestAnimationFrame(() => {
      gestureRafRef.current = null;
      const el = boardLayerRef.current;
      if (!el) return;
      const t = liveTransformRef.current;
      el.style.transform = `translate3d(${t.x}px, ${t.y}px, 0) scale3d(${t.scale}, ${t.scale}, ${t.scale})`;
    });
  };

  const commitLiveTransform = () => {
    if (gestureRafRef.current !== null) {
      window.cancelAnimationFrame(gestureRafRef.current);
      gestureRafRef.current = null;
    }
    const t = liveTransformRef.current;
    setScale(t.scale);
    setOffset({ x: t.x, y: t.y });
  };

  const activeMapNodes = game.mapNodes ?? MAP_NODES;
  const activeNodeMap = useMemo(
    () => (game.mapNodes ? Object.fromEntries(game.mapNodes.map((n) => [n.id, n])) : MAP_NODE_MAP),
    [game.mapNodes]
  );

  const currentPlayer = game.players[game.currentPlayerIndex];
  const focusPlayer =
    (focusPlayerId ? game.players.find((p) => p.id === focusPlayerId) : null) ?? currentPlayer;
  const starScanFollowPos = starScanUi
    ? starScanUi.headNodeId ?? starScanUi.refPlayerPos
    : undefined;
  const currentVisualPos =
    flightFocusNodeId ??
    starScanFollowPos ??
    (focusPlayer ? (visualPositions?.[focusPlayer.id] ?? focusPlayer.position) : undefined);

  const computeGlideDuration = (targetX: number, targetY: number, isActorSwitch: boolean): number => {
    if (!hasMountedCamRef.current) return 0;
    const container = containerRef.current;
    const cw = container?.clientWidth ?? 800;
    const ch = container?.clientHeight ?? 600;
    const curX = (cw / 2 - offset.x) / Math.max(0.05, scale);
    const curY = (ch / 2 - offset.y) / Math.max(0.05, scale);
    const dist = Math.hypot(targetX - curX, targetY - curY);

    // 同玩家邻格步进保持 300ms 轻快跟拍；换人或大跨度传送/定位采用 700~1250ms 缓慢滑行过渡
    if (!isActorSwitch && dist < 420) {
      return 300;
    }
    const baseMs = Math.min(1250, Math.max(700, Math.round(560 + dist * 0.28)));
    const aiSpeed = game.config.aiSpeed ?? 1;
    const actingAI = Boolean(focusPlayer?.isAI || focusPlayer?.autoManaged);
    if (actingAI && aiSpeed > 1) {
      const factor = aiSpeed === 3 ? 0.36 : aiSpeed === 2 ? 0.6 : 0.78;
      return Math.max(300, Math.round(baseMs * factor));
    }
    return baseMs;
  };

  const centerOnNode = (
    nodeId: string,
    targetScale?: number,
    options?: { transitionMs?: number; isActorSwitch?: boolean; linear?: boolean }
  ) => {
    isOverviewRef.current = false;
    const container = containerRef.current;
    const node = activeNodeMap[nodeId];
    if (!container || !node) return;
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    const defaultMinScale = cw < 640 ? 0.36 : 0.44;
    const s = targetScale ?? Math.max(scale, defaultMinScale);
    const dur =
      options?.transitionMs !== undefined
        ? options.transitionMs
        : computeGlideDuration(node.x, node.y, Boolean(options?.isActorSwitch));
    hasMountedCamRef.current = true;
    setCamLinear(Boolean(options?.linear));
    setCamTransitionMs(dur);
    if (s !== scale) {
      setScale(s);
    }
    setOffset({
      x: cw / 2 - node.x * s,
      y: ch / 2 - node.y * s,
    });
  };

  const fitAll = (modeOverride?: '2d' | '3d', transitionMs = 620) => {
    isOverviewRef.current = true;
    const container = containerRef.current;
    if (!container) return;
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    const active3D = (modeOverride ?? viewMode) === '3d';
    const topPad = cw < 640 ? 52 : 76;
    const sidePad = cw < 640 ? 12 : 36;
    const availW = Math.max(160, cw - sidePad * 2);
    const availH = Math.max(160, ch - topPad - 16);
    const cosTilt = active3D ? Math.cos((tiltDeg * Math.PI) / 180) : 1;
    // 3D 透视下近大远小且带偏航旋转，需预留约 0.78 透视余量确保窄屏全图完整入镜
    const perspFactor = active3D ? 0.78 : 1;
    const nextScale = Math.max(
      getSafeMinScale(),
      Math.min(
        0.85,
        Math.min(availW / BOARD_W, availH / (BOARD_H * Math.max(0.72, cosTilt))) * perspFactor
      )
    );
    setCamTransitionMs(hasMountedCamRef.current ? transitionMs : 0);
    hasMountedCamRef.current = true;
    setScale(nextScale);
    setOffset({
      x: cw / 2 - (BOARD_W / 2) * nextScale,
      y: (active3D ? ch / 2 : topPad + availH / 2) - (BOARD_H / 2) * nextScale,
    });
  };

  // 合并初始居中与自动跟随：换人切视角时使用平滑缓动飞掠 + 柔和轮次提示，避免瞬移眩晕
  useEffect(() => {
    const actorId = focusPlayer?.id ?? null;
    const isActorSwitch =
      prevFocusPlayerIdRef.current !== null && actorId !== null && prevFocusPlayerIdRef.current !== actorId;
    prevFocusPlayerIdRef.current = actorId;

    if (isActorSwitch && focusPlayer && game.phase !== 'GAME_OVER') {
      setTurnCue({
        id: focusPlayer.id,
        name: focusPlayer.name,
        emoji: focusPlayer.avatarEmoji,
        avatarImage: focusPlayer.avatarImage,
        color: focusPlayer.color,
        isAI: focusPlayer.isAI,
      });
      if (turnCueTimerRef.current) window.clearTimeout(turnCueTimerRef.current);
      const cueDuration =
        (focusPlayer.isAI || focusPlayer.autoManaged) && (game.config.aiSpeed ?? 1) === 3 ? 950 : 1750;
      turnCueTimerRef.current = window.setTimeout(() => {
        setTurnCue(null);
      }, cueDuration);
    }

    if (followCurrent && focusPlayer && currentVisualPos) {
      const cw = containerRef.current?.clientWidth ?? 800;
      const initScale = cw < 640 ? 0.36 : 0.48;
      let flightGlideMs: number | undefined;
      if (flightFocusNodeId) {
        if (activeFlightMoves && activeFlightMoves.length > 0 && flightFocusNodeId === activeFlightMoves[0].toNodeId) {
          flightGlideMs = Math.max(1200, Math.round(activeFlightMoves[0].durationMs * 0.72));
        } else {
          flightGlideMs = 620;
        }
      }
      // 步进连走期间：将相机过渡锁定为步频时长并采用 linear 线性接力，彻底消除每步被打断的卡顿顿挫感
      const isContinuousWalk = Boolean(
        activeStepNodeId && !isActorSwitch && !flightFocusNodeId && !starScanUi
      );
      centerOnNode(currentVisualPos, Math.max(scale, initScale), {
        isActorSwitch,
        ...(flightGlideMs !== undefined
          ? { transitionMs: flightGlideMs }
          : isContinuousWalk
            ? { transitionMs: Math.max(180, stepDurationMs), linear: true }
            : {}),
      });
    } else if (!hasMountedCamRef.current) {
      fitAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusPlayer?.id, currentVisualPos, followCurrent]);

  // 响应外部点击动物/领地的一键居中与高亮定位（采用柔和滑行过去）
  useEffect(() => {
    if (!focusTarget) return;
    setFollowCurrent(false);
    centerOnNode(focusTarget.nodeId, Math.max(scale, 0.5), { isActorSwitch: true });
    setPingNodeId(focusTarget.nodeId);
    if (pingTimerRef.current) window.clearTimeout(pingTimerRef.current);
    pingTimerRef.current = window.setTimeout(() => {
      setPingNodeId(null);
    }, 2800);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusTarget?.seq]);

  const resizeHandlersRef = useRef({
    fitAll,
    centerOnNode,
    followCurrent,
    currentVisualPos,
  });
  resizeHandlersRef.current = {
    fitAll,
    centerOnNode,
    followCurrent,
    currentVisualPos,
  };

  // 仅当容器尺寸真正变化（如窗口缩放或手机端折叠面板切换）时自适应，避免缩放/拖拽误触发重置
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let lastW = el.clientWidth;
    let lastH = el.clientHeight;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      const latest = resizeHandlersRef.current;
      if (isOverviewRef.current) {
        latest.fitAll(undefined, 200);
      } else if (latest.followCurrent && latest.currentVisualPos) {
        latest.centerOnNode(latest.currentVisualPos, undefined, { transitionMs: 200 });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (pingTimerRef.current) window.clearTimeout(pingTimerRef.current);
      if (turnCueTimerRef.current) window.clearTimeout(turnCueTimerRef.current);
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
      if (gestureRafRef.current !== null) window.cancelAnimationFrame(gestureRafRef.current);
    };
  }, []);

  // 切换 2D/3D 时保持在合适视野
  const switchViewMode = (mode: '2d' | '3d') => {
    setViewMode(mode);
    if (mode === '3d') {
      setTiltDeg(42);
    }
    if (followCurrent && currentVisualPos) {
      centerOnNode(currentVisualPos, Math.max(scale, 0.44));
    } else if (isOverviewRef.current) {
      fitAll(mode);
    }
  };

  const flyingPlayerIds = useMemo(() => {
    const set = new Set<string>();
    if (!activeFlightMoves) return set;
    for (const m of activeFlightMoves) {
      set.add(m.playerId);
      if (m.partnerId) set.add(m.partnerId);
    }
    return set;
  }, [activeFlightMoves]);

  const playersAtNode = useMemo(() => {
    const map: Record<string, PlayerState[]> = {};
    for (const p of game.players) {
      if (p.bankrupt || flyingPlayerIds.has(p.id)) continue;
      const pos = visualPositions?.[p.id] ?? p.position;
      if (!map[pos]) map[pos] = [];
      map[pos].push(p);
    }
    return map;
  }, [game.players, visualPositions, flyingPlayerIds]);

  const ownerLookup = useMemo(() => {
    const m: Record<string, PlayerState> = {};
    for (const p of game.players) m[p.id] = p;
    return m;
  }, [game.players]);

  const ownerBiomeLookup = useMemo(() => {
    const m: Record<string, Record<BiomeType, number>> = {};
    if (!game.config.ecosystemSynergy) return m;
    for (const p of game.players) {
      m[p.id] = getPlayerBiomeCounts(p.animals);
    }
    return m;
  }, [game.players, game.config.ecosystemSynergy]);

  const highlightPathSet = useMemo(() => {
    return new Set(game.lastStep?.pathTaken ?? []);
  }, [game.lastStep]);

  const zoomAroundCenter = (factor: number) => {
    isOverviewRef.current = false;
    setCamTransitionMs(200);
    const container = containerRef.current;
    const minS = getSafeMinScale();
    const nextScale = Math.max(minS, Math.min(1.25, scale * factor));
    const ratio = nextScale / Math.max(0.05, scale);
    setScale(nextScale);
    if (container) {
      const cx = container.clientWidth / 2;
      const cy = container.clientHeight / 2;
      const clamped = clampCameraOffset(
        cx - (cx - offset.x) * ratio,
        cy - (cy - offset.y) * ratio,
        nextScale
      );
      setOffset(clamped);
    }
  };

  const handleWheelRef = useRef<(e: WheelEvent) => void>(() => {});
  handleWheelRef.current = (e: WheelEvent) => {
    e.preventDefault();
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    isOverviewRef.current = false;
    setCamTransitionMs(0);
    const minS = getSafeMinScale();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const nextScale = Math.max(minS, Math.min(1.25, scale * factor));
    const ratio = nextScale / Math.max(0.05, scale);
    setScale(nextScale);
    setOffset(
      clampCameraOffset(
        mouseX - (mouseX - offset.x) * ratio,
        mouseY - (mouseY - offset.y) * ratio,
        nextScale
      )
    );
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onNativeWheel = (e: WheelEvent) => handleWheelRef.current(e);
    const preventNativeGesture = (e: Event) => e.preventDefault();
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    el.addEventListener('gesturestart', preventNativeGesture, { passive: false });
    el.addEventListener('gesturechange', preventNativeGesture, { passive: false });
    el.addEventListener('gestureend', preventNativeGesture, { passive: false });
    return () => {
      el.removeEventListener('wheel', onNativeWheel);
      el.removeEventListener('gesturestart', preventNativeGesture);
      el.removeEventListener('gesturechange', preventNativeGesture);
      el.removeEventListener('gestureend', preventNativeGesture);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // 忽略部分合成事件不支持 capture 的情况
    }
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const cur = liveTransformRef.current;
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const rect = containerRef.current?.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0);
      const midY = (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0);
      pinchStartRef.current = {
        dist: Math.max(12, dist),
        scale: cur.scale,
        midX,
        midY,
        origX: cur.x,
        origY: cur.y,
      };
      setDragging(true);
      movedRef.current = true;
      return;
    }

    setDragging(true);
    movedRef.current = false;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      origX: cur.x,
      origY: cur.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (!dragging) return;

    // 双指捏合缩放：直接经 RAF 驱动 DOM transform，零 React 重渲染避免移动端 OOM 崩溃
    if (pointersRef.current.size >= 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const pinch = pinchStartRef.current;
      if (Number.isFinite(dist) && dist > 12 && pinch.dist > 12) {
        isOverviewRef.current = false;
        const minS = getSafeMinScale();
        const nextScale = Math.max(minS, Math.min(1.25, pinch.scale * (dist / pinch.dist)));
        const ratio = nextScale / Math.max(0.05, pinch.scale);
        const nextX = pinch.midX - (pinch.midX - pinch.origX) * ratio;
        const nextY = pinch.midY - (pinch.midY - pinch.origY) * ratio;
        scheduleDomTransform(nextX, nextY, nextScale);
      }
      return;
    }

    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      movedRef.current = true;
      isOverviewRef.current = false;
    }
    let adjX = dx;
    let adjY = dy;
    if (viewMode === '3d') {
      const cosTilt = Math.max(0.4, Math.cos((tiltDeg * Math.PI) / 180));
      const sy = dy / cosTilt;
      const rad = (-yawDeg * Math.PI) / 180;
      adjX = dx * Math.cos(rad) - sy * Math.sin(rad);
      adjY = dx * Math.sin(rad) + sy * Math.cos(rad);
    }
    scheduleDomTransform(
      dragStartRef.current.origX + adjX,
      dragStartRef.current.origY + adjY,
      liveTransformRef.current.scale
    );
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      commitLiveTransform();
      setDragging(false);
    } else if (pointersRef.current.size === 1) {
      const cur = liveTransformRef.current;
      const [remain] = Array.from(pointersRef.current.values());
      dragStartRef.current = {
        x: remain.x,
        y: remain.y,
        origX: cur.x,
        origY: cur.y,
      };
    }
  };

  const edges = useMemo(() => {
    const list: Array<{
      from: MapNode;
      to: MapNode;
      isForkEdge: boolean;
      isExitEdge?: boolean;
      label?: string;
    }> = [];
    for (const node of activeMapNodes) {
      for (const nxtId of node.next) {
        // 转盘内部格子沿圆形轨道自然环绕，不画折线连线
        if (node.id.startsWith('branch_c2_') && nxtId.startsWith('branch_c2_')) continue;
        const to = activeNodeMap[nxtId];
        if (!to) continue;
        const forkMatch = node.forkBranches?.find((b) => b.targetNodeId === nxtId);
        list.push({
          from: node,
          to,
          isForkEdge: Boolean(forkMatch),
          label: forkMatch ? `${forkMatch.diceValues.join('/')}` : undefined,
        });
      }
      if (node.type === 'loop_exit' && node.loopExitTargetId) {
        const exitTo = activeNodeMap[node.loopExitTargetId];
        if (exitTo) {
          list.push({
            from: node,
            to: exitTo,
            isForkEdge: false,
            isExitEdge: true,
            label: '🚪出圈',
          });
        }
      }
    }
    return list;
  }, [activeMapNodes, activeNodeMap]);

  const is3D = viewMode === '3d';

  const activeWeatherId = game.config.ecoWeather && game.ecoWeather ? game.ecoWeather.currentId : null;
  const activeWeatherTheme = activeWeatherId ? WEATHER_CANVAS_THEME[activeWeatherId] : null;
  const activeWeatherMeta = activeWeatherId ? ECO_WEATHER_META[activeWeatherId] : null;

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={(e) => {
        if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          handlePointerUp(e);
        }
      }}
      className={`relative h-full w-full touch-none overscroll-contain overflow-hidden rounded-2xl border-2 border-amber-200/90 transition-colors duration-700 select-none sm:rounded-3xl ${
        activeWeatherMeta ? activeWeatherMeta.boardGlowClass : ''
      } ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      style={{
        perspective: is3D ? '1500px' : 'none',
        background: activeWeatherTheme
          ? is3D
            ? activeWeatherTheme.viewportBg3D
            : activeWeatherTheme.viewportBg2D
          : is3D
            ? 'radial-gradient(ellipse at 50% 35%, #F5ECD8 0%, #DFD0B5 65%, #C6B292 100%)'
            : 'radial-gradient(circle at 20% 25%, rgba(16,185,129,0.10), transparent 38%), radial-gradient(circle at 80% 70%, rgba(14,165,233,0.10), transparent 40%), #EDE4D3',
      }}
    >
      {/* 生态天气环境氛围粒子与光影层 */}
      {activeWeatherId && <WeatherAtmosphereOverlay weatherId={activeWeatherId} />}
      {/* 换人轮转时的柔和视角引导浮条（若当前同屏有轻量飘字，则自动避让下移不重叠） */}
      {!suppressNotice && turnCue && (
        <div
          key={`cue_${turnCue.id}_${currentVisualPos ?? ''}`}
          className={`animate-float-up pointer-events-none absolute left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border-2 bg-white/95 px-4 py-1.5 text-xs font-black text-slate-800 shadow-lg backdrop-blur sm:text-sm ${
            activeNotice ? 'top-28 sm:top-32' : 'top-14 sm:top-16'
          }`}
          style={{ borderColor: turnCue.color }}
        >
          <PlayerAvatar
            avatarEmoji={turnCue.emoji}
            avatarImage={turnCue.avatarImage}
            alt={turnCue.name}
            className="h-6 w-6 border bg-white sm:h-7 sm:w-7"
            emojiClassName="text-base sm:text-lg"
          />
          <span>
            镜头转向 · 轮到{' '}
            {turnCue.id === mySlotId ? (
              <PlayerNameTag
                playerId={turnCue.id}
                playerName={turnCue.name}
                mySlotId={mySlotId}
              />
            ) : (
              <span style={{ color: turnCue.color }}>{turnCue.name}</span>
            )}
            {turnCue.isAI ? ' (AI)' : ' 行动'}
          </span>
        </div>
      )}

      {/* 顶部浮动操作提示（一次性消费并受 2.6s 生命周期约束） */}
      {!suppressNotice && activeNotice && (() => {
        const notice = activeNotice;
        const matchedVariant = mySlotId
          ? notice.variants?.find((v) => v.playerId === mySlotId)
          : undefined;
        const viewText = matchedVariant ? matchedVariant.text : notice.text;
        const viewTone = matchedVariant ? matchedVariant.tone : notice.tone;
        return (
          <div
            key={notice.id}
            className={`animate-float-up pointer-events-none absolute top-16 left-1/2 z-30 rounded-full px-5 py-2 text-sm font-extrabold shadow-xl ${
              viewTone === 'gold'
                ? 'bg-amber-500 text-white'
                : viewTone === 'good'
                  ? 'bg-emerald-600 text-white'
                  : viewTone === 'bad'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-800 text-white'
            }`}
          >
            {viewText}
          </div>
        );
      })()}

      {/* 顶部工具栏与图例（移动端紧凑不折行挤压画布） */}
      <div className="pointer-events-none absolute inset-x-2 top-2 z-20 flex flex-wrap items-start justify-between gap-2 sm:inset-x-3 sm:top-3">
        <div className="pointer-events-auto flex max-w-full flex-wrap items-center gap-0.5 rounded-xl border border-amber-200 bg-white/92 p-1 shadow-md backdrop-blur sm:gap-1 sm:rounded-2xl sm:p-1.5">
          {/* 2D / 3D 模式切换 */}
          <div className="mr-0.5 flex rounded-lg bg-amber-100/70 p-0.5 sm:mr-1 sm:rounded-xl">
            <button
              onClick={() => switchViewMode('3d')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-black transition sm:rounded-lg sm:px-2.5 sm:text-xs ${
                is3D ? 'bg-amber-500 text-white shadow-xs' : 'text-amber-900 hover:bg-amber-200/60'
              }`}
            >
              <Box className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> 3D
            </button>
            <button
              onClick={() => switchViewMode('2d')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-black transition sm:rounded-lg sm:px-2.5 sm:text-xs ${
                !is3D ? 'bg-amber-500 text-white shadow-xs' : 'text-amber-900 hover:bg-amber-200/60'
              }`}
            >
              <MapIcon className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> 2D
            </button>
          </div>

          <button
            onClick={() => zoomAroundCenter(1.15)}
            title="放大"
            className="rounded-lg p-1 text-slate-700 hover:bg-amber-50 sm:rounded-xl sm:p-1.5"
          >
            <ZoomIn className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            onClick={() => zoomAroundCenter(0.87)}
            title="缩小"
            className="rounded-lg p-1 text-slate-700 hover:bg-amber-50 sm:rounded-xl sm:p-1.5"
          >
            <ZoomOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            onClick={() => {
              setFollowCurrent(false);
              fitAll();
            }}
            title="全图总览"
            className="inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-amber-50 sm:rounded-xl sm:px-2 sm:py-1.5 sm:text-xs"
          >
            <Maximize2 className="h-3.5 w-3.5" /> 全图
          </button>
          <button
            onClick={() => {
              setFollowCurrent(true);
              if (currentVisualPos) centerOnNode(currentVisualPos, Math.max(scale, 0.45), { isActorSwitch: true });
            }}
            title="定位当前行动玩家"
            className="inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-50 sm:rounded-xl sm:px-2 sm:py-1.5 sm:text-xs"
          >
            <Crosshair className="h-3.5 w-3.5" /> 定位
          </button>
          <button
            onClick={() => setFollowCurrent((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[11px] font-bold transition sm:rounded-xl sm:px-2 sm:py-1.5 sm:text-xs ${
              followCurrent ? 'bg-amber-500 text-white' : 'text-slate-600 hover:bg-amber-50'
            }`}
          >
            <Navigation className="h-3.5 w-3.5" /> <span className="hidden sm:inline">跟随</span>
          </button>

          {is3D && (
            <div className="ml-0.5 hidden items-center gap-0.5 border-l border-amber-200 pl-1 sm:ml-1 sm:flex sm:pl-1.5">
              <button
                onClick={() => setYawDeg((y) => Math.max(-36, y - 10))}
                title="左旋 3D 视角"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-amber-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => {
                  setYawDeg(-6);
                  setTiltDeg(42);
                }}
                title="重置 3D 角度"
                className="rounded-lg px-1.5 py-1 text-[10px] font-bold text-slate-500 hover:bg-amber-50"
              >
                正位
              </button>
              <button
                onClick={() => setYawDeg((y) => Math.min(36, y + 10))}
                title="右旋 3D 视角"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-amber-50"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* 图例（在宽屏不碰撞工具栏时显示） */}
        <div className="pointer-events-auto hidden items-center gap-2 rounded-2xl border border-amber-200 bg-white/92 px-3 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur 2xl:flex">
          <span className="inline-flex items-center gap-1">🔴 红星(决斗)</span>
          <span className="inline-flex items-center gap-1">🟢 绿星(+200攻)</span>
          <span className="inline-flex items-center gap-1">🔵 蓝星(免费前1)</span>
          <span className="inline-flex items-center gap-1">🟡 黄星(半价后1)</span>
          <span className="inline-flex items-center gap-1">⚫ 黑星(换乘)</span>
          <span className="inline-flex items-center gap-1">⛓️ 监狱</span>
          <span className="inline-flex items-center gap-1">🚀/🕳️ 机关</span>
        </div>
      </div>

      {/* 外层 3D 相机倾角容器（绕屏幕正中心旋转，焦平面 Z=0 永远居于视口中央，绝不飞出屏幕） */}
      <div
        className="absolute inset-0"
        style={{
          transformStyle: is3D ? 'preserve-3d' : 'flat',
          transformOrigin: '50% 50%',
          transform: is3D ? `rotateX(${tiltDeg}deg) rotateZ(${yawDeg}deg)` : 'none',
          transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* 内层 2D 棋盘画布（根据换人/走步/跨距动态选择过渡时长，并在捏合拖拽期间直接由 DOM 驱动） */}
        <div
          ref={boardLayerRef}
          className="absolute top-0 left-0 origin-top-left"
          style={{
            width: BOARD_W,
            height: BOARD_H,
            transformStyle: is3D ? 'preserve-3d' : 'flat',
            willChange: is3D || dragging || Boolean(activeStepNodeId) ? 'transform' : 'auto',
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale3d(${scale}, ${scale}, ${scale})`,
            transition:
              dragging || camTransitionMs <= 0
                ? 'none'
                : `transform ${camTransitionMs}ms ${
                    camLinear ? 'linear' : 'cubic-bezier(0.25, 0.9, 0.3, 1)'
                  }`,
          }}
        >
        {/* 桌游立体木框生态大底板（随生态天气平滑切换季节表面色调） */}
        <div
          className="absolute inset-4 rounded-[56px] border-[10px] transition-colors duration-700"
          style={{
            backgroundColor: activeWeatherTheme ? activeWeatherTheme.boardSurface : '#FAF4E8',
            borderColor: activeWeatherTheme ? activeWeatherTheme.boardBorder : '#C9A875',
            boxShadow: is3D
              ? `0 26px 0 ${activeWeatherTheme ? activeWeatherTheme.boardRimShadow : '#9D7A4B'}, 0 42px 70px rgba(30, 20, 10, 0.35), inset 0 0 80px rgba(180, 140, 80, 0.14)`
              : '0 14px 36px rgba(30, 20, 10, 0.12), inset 0 0 60px rgba(180, 140, 80, 0.1)',
          }}
        >
          {/* 生态地形矢量网格点缀 */}
          <div
            className="pointer-events-none absolute inset-6 rounded-[44px] border-2 border-dashed border-amber-900/10"
            style={{
              backgroundImage: 'radial-gradient(rgba(146, 64, 14, 0.06) 1.5px, transparent 1.5px)',
              backgroundSize: '40px 40px',
            }}
          />
        </div>

        {/* 动态手绘生态大陆板块、等高线与 SVG 地形景观点缀层（精确裁切在木框内圆角范围内） */}
        <div className="pointer-events-none absolute inset-[26px] overflow-hidden rounded-[46px]">
          <div className="relative -left-[26px] -top-[26px]" style={{ width: BOARD_W, height: BOARD_H }}>
            <DynamicTerrainLayer nodes={activeMapNodes} boardW={BOARD_W} boardH={BOARD_H} />
          </div>
        </div>

        {/* 三处岔路动态跟随路标徽章（位置与生态主题随每局随机地形实时更新） */}
        {(() => {
          const forkA = activeNodeMap['n_fork_a'];
          const a1 = activeNodeMap['branch_a1_4'];
          const a2 = activeNodeMap['branch_a2_4'];
          const forkB = activeNodeMap['n_fork_b'];
          const b1 = activeNodeMap['branch_b1_3'];
          const b2 = activeNodeMap['branch_b2_3'];
          const forkC = activeNodeMap['n_fork_c'];
          const c1 = activeNodeMap['branch_c1_4'];

          const isForkA = Boolean(forkA?.forkBranches && forkA.forkBranches.length > 1);
          const isForkB = Boolean(forkB?.forkBranches && forkB.forkBranches.length > 1);

          const forkAX = forkA ? Math.min(1380, forkA.x + 280) : 920;
          const forkAY = forkA ? Math.max(225, forkA.y + 125) : 280;
          const forkBX = forkB ? Math.max(1980, forkB.x - 760) : 2380;
          const forkBY = forkB ? Math.min(1480, forkB.y + 185) : 1320;
          const forkCX = forkC ? Math.max(920, forkC.x - 840) : 1180;
          const forkCY = forkC ? Math.min(1730, forkC.y - 125) : 1660;

          const a1Label = a1 ? BIOME_LABELS[a1.biome] : '草原';
          const a2Label = a2 ? BIOME_LABELS[a2.biome] : '雨林';
          const b1Label = b1 ? BIOME_LABELS[b1.biome] : '深海';
          const b2Label = b2 ? BIOME_LABELS[b2.biome] : '海岸';
          const c1Label = c1 ? BIOME_LABELS[c1.biome] : '极地';

          return (
            <>
              <div
                className="pointer-events-none absolute -translate-y-1/2 rounded-full border border-emerald-300/70 bg-emerald-50/92 px-5 py-1.5 text-sm font-extrabold text-emerald-800 shadow-xs"
                style={{ left: forkAX, top: forkAY }}
              >
                {isForkA
                  ? `🧭 岔路 A：${a1Label}外环 (1-3) / ${a2Label}秘径 (4-6)`
                  : a1Label === a2Label
                    ? `🌀 北境全景单行道：${a1Label} 38格全必经（含绿星&红星）`
                    : `🌀 北境全景单行道：串游 ${a1Label} & ${a2Label}（38格全必经）`}
              </div>
              <div
                className="pointer-events-none absolute -translate-y-1/2 rounded-full border border-cyan-300/70 bg-cyan-50/92 px-5 py-1.5 text-sm font-extrabold text-cyan-800 shadow-xs"
                style={{ left: forkBX, top: forkBY }}
              >
                {isForkB
                  ? `🌊 岔路 B：${b1Label}宝库 (1-2·唯一蓝星) / ${b2Label}大道 (3-6)`
                  : `🌀 东海盘龙单行道：${b1Label} 40格全必经（必经唯一蓝星）`}
              </div>
              <div
                className="pointer-events-none absolute -translate-y-1/2 rounded-full border border-sky-300/70 bg-sky-50/92 px-5 py-1.5 text-sm font-extrabold text-sky-900 shadow-xs"
                style={{ left: forkCX, top: forkCY }}
              >
                🎡 岔路 C：{c1Label}秘道 (奇数·唯一黄星) / 南境魔鬼大转盘 (偶数)
              </div>
            </>
          );
        })()}

        {/* 南境魔鬼大转盘正圆内圈主看板（将“动物大富翁 · 百兽争霸”嵌入圆盘中央！） */}
        <div
          className="pointer-events-none absolute flex h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-[6px] border-amber-400/80 bg-gradient-to-br from-[#FFFDF7]/95 via-[#FFF6E5]/95 to-[#FDEBD0]/90 px-10 text-center shadow-2xl"
          style={{
            left: WHEEL_CENTER_X,
            top: WHEEL_CENTER_Y,
            boxShadow: is3D
              ? '0 10px 0 rgba(217, 119, 6, 0.25), 0 22px 45px rgba(120, 53, 15, 0.2), inset 0 0 40px rgba(245, 158, 11, 0.14)'
              : '0 14px 36px rgba(120, 53, 15, 0.16), inset 0 0 36px rgba(245, 158, 11, 0.12)',
          }}
        >
          <div className="flex items-center gap-3 text-4xl">
            <span>🦁</span>
            <span>🐾</span>
            <span>🐼</span>
            <span>🐳</span>
          </div>
          <div className="mt-2.5 text-[34px] leading-tight font-black tracking-widest text-amber-950">
            动物大富翁 · 百兽争霸
          </div>
          <div className="mt-2 rounded-full bg-amber-200/80 px-4 py-1 text-xs font-extrabold text-amber-950">
            全图 {activeMapNodes.length} 格 · {activeMapNodes.filter((n) => n.type === 'fork').length} 处命运岔路 · 集齐 {game.config.winAnimalCount} 只获胜
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-2 text-[11px] font-bold text-slate-700">
            <span className="rounded-xl bg-white/85 px-2.5 py-1 text-emerald-800 ring-1 ring-emerald-200">
              买价 = 攻击力
            </span>
            <span className="rounded-xl bg-white/85 px-2.5 py-1 text-sky-800 ring-1 ring-sky-200">
              过路费 = 攻-200 或一半
            </span>
            <span className="rounded-xl bg-white/85 px-2.5 py-1 text-rose-800 ring-1 ring-rose-200">
              红星平局无事发生
            </span>
          </div>
          <div className="mt-4 w-full max-w-[390px] rounded-2xl border border-rose-300/80 bg-rose-50/90 px-4 py-2 text-xs leading-relaxed font-bold text-rose-800">
            🎡 <b>南境魔鬼转盘（顺时针 20 步）</b>
            <div className="text-[11px] font-semibold text-rose-700">
              停在【🚪转盘出口】或踩中【逆流退回 -3步】方可脱离，否则继续绕圈受罚
            </div>
          </div>
        </div>

        {/* SVG 双层道路连接线 + 转盘精美同心圆环 */}
        <svg className="pointer-events-none absolute inset-0" width={BOARD_W} height={BOARD_H}>
          <defs>
            <marker id="arrowHead" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0,1 L7,4 L0,7 Z" fill="#64748B" />
            </marker>
            <marker id="arrowFork" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">
              <path d="M0,1 L8,5 L0,9 Z" fill="#D97706" />
            </marker>
            <marker id="arrowExit" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">
              <path d="M0,1 L8,5 L0,9 Z" fill="#059669" />
            </marker>
            <marker id="arrowTrapFly" markerWidth="13" markerHeight="13" refX="10" refY="6.5" orient="auto">
              <path d="M0,1 L11,6.5 L0,12 L3,6.5 Z" fill="#E11D48" />
            </marker>
          </defs>
          {/* 转盘精美同心正圆底盘与扇区光环（不用折线连格子） */}
          <g>
            {/* 柔和圆形底盘 */}
            <circle cx={WHEEL_CENTER_X} cy={WHEEL_CENTER_Y} r={455} fill="rgba(254, 243, 199, 0.35)" stroke="#E5C896" strokeWidth={3} />
            {/* 20 个格子所在的宽阔圆环跑道底座 */}
            <circle
              cx={WHEEL_CENTER_X}
              cy={WHEEL_CENTER_Y}
              r={WHEEL_RADIUS}
              fill="none"
              stroke="#E6D5B8"
              strokeWidth={36}
            />
            <circle
              cx={WHEEL_CENTER_X}
              cy={WHEEL_CENTER_Y}
              r={WHEEL_RADIUS}
              fill="none"
              stroke="#D97706"
              strokeOpacity={0.45}
              strokeWidth={3}
              strokeDasharray="10 10"
            />
            {/* 内圈装饰金环 */}
            <circle
              cx={WHEEL_CENTER_X}
              cy={WHEEL_CENTER_Y}
              r={330}
              fill="none"
              stroke="#F59E0B"
              strokeOpacity={0.35}
              strokeWidth={2}
              strokeDasharray="6 8"
            />
            {/* 20 道扇区放射分割线（连接内圈与跑道外缘，营造轮盘质感） */}
            {Array.from({ length: 20 }, (_, i) => {
              const rad = (Math.PI * 2 * (i + 0.5)) / 20;
              const x1 = WHEEL_CENTER_X + 286 * Math.cos(rad);
              const y1 = WHEEL_CENTER_Y + 286 * Math.sin(rad);
              const x2 = WHEEL_CENTER_X + 445 * Math.cos(rad);
              const y2 = WHEEL_CENTER_Y + 445 * Math.sin(rad);
              return (
                <line
                  key={`spoke_${i}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#D97706"
                  strokeOpacity={0.16}
                  strokeWidth={2}
                />
              );
            })}
            {/* 4 个顺时针方向圆弧箭头标记 */}
            {[2, 7, 13, 17].map((idx) => {
              const rad = (Math.PI * 2 * (idx + 0.5)) / 20;
              const ax = WHEEL_CENTER_X + WHEEL_RADIUS * Math.cos(rad);
              const ay = WHEEL_CENTER_Y + WHEEL_RADIUS * Math.sin(rad);
              const deg = ((idx + 0.5) / 20) * 360 + 90;
              return (
                <g key={`cw_${idx}`} transform={`translate(${ax}, ${ay}) rotate(${deg})`}>
                  <polygon points="-7,-6 9,0 -7,6 -3,0" fill="#B45309" opacity={0.75} />
                </g>
              );
            })}
          </g>

          {/* 左下「十字起点」4 格微型小转盘底座装饰（启用十字起点时显示） */}
          {activeMapNodes.some((n) => n.id.startsWith('cross_loop_')) && (
            <g>
              <circle
                cx={CROSS_CENTER_X}
                cy={CROSS_CENTER_Y}
                r={CROSS_ARM}
                fill="rgba(248, 250, 252, 0.72)"
                stroke="#64748B"
                strokeOpacity={0.35}
                strokeWidth={3}
                strokeDasharray="8 6"
              />
              {/* 十字交叉中心轴 */}
              <line
                x1={CROSS_CENTER_X - CROSS_ARM + 20}
                y1={CROSS_CENTER_Y}
                x2={CROSS_CENTER_X + CROSS_ARM - 20}
                y2={CROSS_CENTER_Y}
                stroke="#94A3B8"
                strokeOpacity={0.5}
                strokeWidth={5}
                strokeLinecap="round"
              />
              <line
                x1={CROSS_CENTER_X}
                y1={CROSS_CENTER_Y - CROSS_ARM + 20}
                x2={CROSS_CENTER_X}
                y2={CROSS_CENTER_Y + CROSS_ARM - 20}
                stroke="#94A3B8"
                strokeOpacity={0.5}
                strokeWidth={5}
                strokeLinecap="round"
              />
              <circle
                cx={CROSS_CENTER_X}
                cy={CROSS_CENTER_Y}
                r={40}
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth={2}
              />
              <text x={CROSS_CENTER_X} y={CROSS_CENTER_Y - 4} textAnchor="middle" fontSize="13" fontWeight="900" fill="#334155">
                ➕ 十字起点
              </text>
              <text x={CROSS_CENTER_X} y={CROSS_CENTER_Y + 14} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#64748B">
                踩出口方出
              </text>
            </g>
          )}
          {edges.map((e, idx) => {
            const mx = (e.from.x + e.to.x) / 2;
            const my = (e.from.y + e.to.y) / 2;
            return (
              <g key={`${e.from.id}-${e.to.id}-${idx}`}>
                {/* 道路底座 */}
                <line
                  x1={e.from.x}
                  y1={e.from.y}
                  x2={e.to.x}
                  y2={e.to.y}
                  stroke={e.isExitEdge ? '#A7F3D0' : e.isForkEdge ? '#FDE68A' : '#E2D6C1'}
                  strokeWidth={16}
                  strokeLinecap="round"
                />
                {/* 主轨迹线 */}
                <line
                  x1={e.from.x}
                  y1={e.from.y}
                  x2={e.to.x}
                  y2={e.to.y}
                  stroke={e.isExitEdge ? '#059669' : e.isForkEdge ? '#D97706' : '#94A3B8'}
                  strokeWidth={e.isExitEdge || e.isForkEdge ? 4 : 3}
                  strokeDasharray={e.isExitEdge ? '10 6' : e.isForkEdge ? '9 6' : undefined}
                  markerEnd={
                    e.isExitEdge
                      ? 'url(#arrowExit)'
                      : e.isForkEdge
                        ? 'url(#arrowFork)'
                        : 'url(#arrowHead)'
                  }
                />
                {e.label && (
                  <g transform={`translate(${mx}, ${my})`}>
                    <rect
                      x="-32"
                      y="-14"
                      width="64"
                      height="28"
                      rx="14"
                      fill={e.isExitEdge ? '#059669' : '#EA580C'}
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                    />
                    <text x="0" y="5" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#FFFFFF">
                      {e.isExitEdge ? e.label : `🎲${e.label}`}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
          {/* 陷阱飞跃箭头：每局随动态地图从【断魂飞跃陷阱】直接横跨棋盘飞抵【断魂兽崖(死骑行动物)】 */}
          {activeMapNodes.filter((n) => n.type === 'trap_fly' && n.flyTargetNodeId).map((from) => {
            const to = activeNodeMap[from.flyTargetNodeId!];
            if (!to) return null;
            const mx = (from.x + to.x) / 2;
            const my = (from.y + to.y) / 2;
            const cx = mx + (1490 - mx) * 0.28;
            const cy = my + (1100 - my) * 0.28 - 90;
            const lx = 0.25 * from.x + 0.5 * cx + 0.25 * to.x;
            const ly = 0.25 * from.y + 0.5 * cy + 0.25 * to.y;
            const dx = to.x - cx;
            const dy = to.y - cy;
            const len = Math.max(1, Math.hypot(dx, dy));
            const ex = to.x - (dx / len) * 52;
            const ey = to.y - (dy / len) * 52;
            const pathD = `M ${from.x} ${from.y} Q ${cx} ${cy} ${ex} ${ey}`;
            return (
              <g key={`trap_fly_${from.id}`}>
                <path d={pathD} fill="none" stroke="rgba(225,29,72,0.18)" strokeWidth={18} strokeLinecap="round" />
                <path
                  d={pathD}
                  fill="none"
                  stroke="#E11D48"
                  strokeWidth={6}
                  strokeDasharray="16 10"
                  markerEnd="url(#arrowTrapFly)"
                />
                <g transform={`translate(${lx}, ${ly})`}>
                  <rect
                    x="-92"
                    y="-17"
                    width="184"
                    height="34"
                    rx="17"
                    fill="#BE123C"
                    stroke="#FFFFFF"
                    strokeWidth="3"
                  />
                  <text x="0" y="5" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#FFFFFF">
                    🌀 直飞 💀断魂兽崖(死坐骑)
                  </text>
                </g>
              </g>
            );
          })}
        </svg>

        {/* 格子卡片层 */}
        {activeMapNodes.map((node) => {
          const tileState = game.board[node.id];
          const animal = tileState?.animalId ? getAnimalDef(tileState.animalId) : null;
          const owner = tileState?.ownerId ? ownerLookup[tileState.ownerId] : null;
          const weatherAdj =
            animal && game.config.ecoWeather
              ? calcWeatherTollAdjust(animal.defense, animal.tags, game.ecoWeather?.currentId)
              : 0;
          const tollInfo = animal
            ? calcEffectiveAnimalToll(
                animal.defense,
                owner ? (ownerBiomeLookup[owner.id]?.[animal.biome] ?? 0) : 0,
                game.config,
                owner?.tempTollBoostRate ?? 0,
                weatherAdj
              )
            : null;
          const isOnPath = highlightPathSet.has(node.id);

          const isSpecialLarge =
            node.type === 'start' ||
            node.type === 'fork' ||
            node.type === 'star' ||
            node.type === 'jail' ||
            node.type === 'goto_jail' ||
            node.type === 'loop_exit' ||
            node.type === 'trap_fly' ||
            node.type === 'kill_mount';
          const w = isSpecialLarge ? 90 : node.type === 'animal' ? 86 : 82;
          const h = isSpecialLarge || node.type === 'animal' ? 84 : 76;

          let bg = node.type === 'animal' ? '#FFFFFF' : BIOME_TILE_BG[node.biome];
          let borderColor =
            node.type === 'animal'
              ? owner
                ? owner.color
                : '#E6DEC8'
              : BIOME_RING[node.biome];
          if (node.type === 'star' && node.starColor) {
            bg = STAR_STYLE[node.starColor].bg;
            borderColor = STAR_STYLE[node.starColor].border;
          } else if (node.type === 'fork') {
            bg = '#FEF3C7';
            borderColor = '#D97706';
          } else if (node.type === 'start') {
            bg = '#DCFCE7';
            borderColor = '#16A34A';
          } else if (node.type === 'chance') {
            bg = '#F5F3FF';
            borderColor = '#7C3AED';
          } else if (node.type === 'jail') {
            bg = '#E2E8F0';
            borderColor = '#475569';
          } else if (node.type === 'goto_jail') {
            bg = '#FFE4E6';
            borderColor = '#E11D48';
          } else if (node.type === 'boost') {
            bg = '#CCFBF1';
            borderColor = '#0D9488';
          } else if (node.type === 'slip') {
            bg = '#FFEDD5';
            borderColor = '#EA580C';
          } else if (node.type === 'tax') {
            const isDiamond = node.name.includes('钻石');
            const isGain = (node.cashDelta ?? 0) >= 0;
            bg = isDiamond ? '#E0F2FE' : isGain ? '#FEF9C3' : '#FEE2E2';
            borderColor = isDiamond ? '#0284C7' : isGain ? '#CA8A04' : '#DC2626';
          } else if (node.type === 'loop_exit') {
            bg = '#D1FAE5';
            borderColor = '#059669';
          } else if (node.type === 'cross_blank') {
            bg = '#F8FAFC';
            borderColor = '#64748B';
          } else if (node.type === 'trap_fly') {
            bg = '#FFE4E6';
            borderColor = '#BE123C';
          } else if (node.type === 'kill_mount') {
            bg = '#F3E8FF';
            borderColor = '#7E22CE';
          }

          const isScanHead = starScanUi?.headNodeId === node.id;
          const isScanLit = starScanUi ? starScanUi.litNodeIds.includes(node.id) : false;
          const isScanLocked = starScanUi?.stage === 'locked' && starScanUi.targetTileId === node.id;
          const isScanRefPlayer =
            starScanUi?.stage === 'find_player' && starScanUi.refPlayerPos === node.id;
          const scanRingCls = starScanUi
            ? starScanUi.starColor === 'blue'
              ? isScanLocked
                ? 'z-30 scale-120 ring-4 ring-blue-500 shadow-[0_0_26px_rgba(37,99,235,0.85)]'
                : isScanHead || isScanRefPlayer
                  ? 'z-25 scale-112 ring-4 ring-sky-400 shadow-[0_0_18px_rgba(56,189,248,0.75)]'
                  : isScanLit
                    ? 'ring-4 ring-blue-300/90 brightness-105'
                    : ''
              : isScanLocked
                ? 'z-30 scale-120 ring-4 ring-amber-500 shadow-[0_0_26px_rgba(245,158,11,0.9)]'
                : isScanHead || isScanRefPlayer
                  ? 'z-25 scale-112 ring-4 ring-yellow-400 shadow-[0_0_18px_rgba(250,204,21,0.8)]'
                  : isScanLit
                    ? 'ring-4 ring-amber-300/90 brightness-105'
                    : ''
            : '';

          const isPingTarget = pingNodeId === node.id;
          return (
            <div
              key={node.id}
              onClick={() => {
                if (!movedRef.current) onSelectTile?.(node.id);
              }}
              style={{
                left: node.x - w / 2,
                top: node.y - h / 2,
                width: w,
                height: h,
                backgroundColor: bg,
                ...(node.type === 'animal'
                  ? owner
                    ? {
                        backgroundImage: `linear-gradient(180deg, ${owner.color}42 0%, ${owner.color}20 60%, #FFFFFF 100%)`,
                      }
                    : {
                        backgroundImage: 'linear-gradient(180deg, #FFFFFF 0%, #FDF9F0 100%)',
                      }
                  : {}),
                borderColor,
                borderStyle: 'solid',
                borderWidth: '3px',
                ...(is3D
                  ? {
                      transform:
                        activeStepNodeId === node.id
                          ? 'translateZ(6px) scale(1.08)'
                          : isPingTarget || isScanLocked
                            ? 'translateZ(6px) scale(1.12)'
                            : 'translateZ(2px)',
                    }
                  : {}),
                boxShadow: is3D
                  ? node.type === 'animal' && !owner
                    ? '0 3px 0 #EAE2D0, 0 6px 14px rgba(15, 23, 42, 0.08)'
                    : `0 5px 0 ${borderColor}, 0 6px 10px rgba(15, 23, 42, 0.16)`
                  : '0 2px 6px rgba(15, 23, 42, 0.08)',
              }}
              title={
                animal
                  ? `${animal.name}（攻 ${animal.attack} / 防 ${tollInfo?.totalToll ?? animal.defense}${
                      tollInfo?.synergyActive ? ` 含生态+${tollInfo.synergyExtra}` : ''
                    }${tollInfo?.tollBoostActive ? ` 暴击印+${tollInfo.tollBoostExtra}` : ''}）${
                      owner
                        ? ` - 归属：${owner.name}${owner.jailTurnsLeft > 0 ? '（狱中服刑·免路费）' : ''}`
                        : ' - 无主'
                    }`
                  : node.type === 'star' && node.starColor
                    ? `${STAR_LABELS[node.starColor].name}：${STAR_LABELS[node.starColor].desc}`
                    : `${node.name}（${BIOME_LABELS[node.biome]}）`
              }
              className={`absolute flex cursor-pointer flex-col items-center justify-between rounded-2xl border-[2.5px] p-1.5 transition hover:z-20 hover:brightness-105 ${
                isOnPath || activeStepNodeId === node.id ? 'ring-4 ring-amber-400/90' : ''
              } ${
                activeStepNodeId === node.id ? 'z-20' : ''
              } ${
                isPingTarget
                  ? 'z-30 ring-4 ring-fuchsia-500 shadow-[0_0_24px_rgba(217,70,239,0.85)]'
                  : ''
              } ${scanRingCls} ${
                node.type === 'star' && (node.starColor === 'blue' || node.starColor === 'yellow')
                  ? 'animate-pulse-ring'
                  : ''
              }`}
            >
              {isPingTarget && (
                <div className="pointer-events-none absolute -top-7 left-1/2 z-40 -translate-x-1/2 animate-bounce rounded-full bg-fuchsia-600 px-2 py-0.5 text-[10px] font-black whitespace-nowrap text-white shadow-lg">
                  📍 已定位
                </div>
              )}
              {/* 蓝黄星三段式扫描提示浮标 */}
              {starScanUi && (isScanLocked || isScanRefPlayer || isScanHead) && (
                <div
                  className={`pointer-events-none absolute -top-7 left-1/2 z-40 -translate-x-1/2 rounded-full px-2 py-0.5 text-[10px] font-black whitespace-nowrap text-white shadow-lg ${
                    starScanUi.starColor === 'blue' ? 'bg-blue-600' : 'bg-amber-600'
                  } ${isScanLocked ? 'animate-bounce' : ''}`}
                >
                  {isScanLocked
                    ? `🎯 锁定目标`
                    : isScanRefPlayer
                      ? `👤 ${starScanUi.starColor === 'blue' ? '前方' : '后方'}玩家`
                      : `🔍 第${starScanUi.stepIdx}格`}
                </div>
              )}
              {/* 顶部归属旗帜（严格跟随所属玩家棋子颜色，加亮白边与未买格子形成强烈反差） */}
              {owner && (
                <div
                  className={`absolute -top-3.5 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/95 py-0.5 pl-0.5 pr-1.5 text-[9px] font-black whitespace-nowrap text-white shadow-md ${
                    owner.id === mySlotId ? 'ring-2 ring-amber-300/90' : ''
                  }`}
                  style={{
                    backgroundColor: owner.color,
                    textShadow: '0 1px 1px rgba(0,0,0,0.45)',
                  }}
                >
                  <PlayerAvatar
                    avatarEmoji={owner.avatarEmoji}
                    avatarImage={owner.avatarImage}
                    alt={owner.name}
                    className="h-3.5 w-3.5 shrink-0 bg-white"
                    emojiClassName="text-[9px]"
                  />
                  <span>
                    {owner.id === mySlotId ? '我' : getDisplayPlayerName(owner.id, owner.name, mySlotId).slice(0, 4)}
                    {owner.jailTurnsLeft > 0 ? '⛓️' : ''}
                  </span>
                </div>
              )}

              {node.type === 'animal' && animal && (
                <>
                  <div className="flex w-full items-center justify-between px-0.5 text-[10px] leading-none font-black">
                    <span className="text-rose-600">⚔{animal.attack}</span>
                    {owner && owner.jailTurnsLeft > 0 ? (
                      <span
                        title="主人正在监狱服刑，踩中免收过路费"
                        className="font-black text-emerald-700"
                      >
                        🛡免
                      </span>
                    ) : (
                      <span
                        className={
                          tollInfo?.tollBoostActive
                            ? 'font-black text-fuchsia-700'
                            : tollInfo?.synergyActive
                              ? 'font-black text-teal-700'
                              : 'text-sky-600'
                        }
                      >
                        🛡{tollInfo?.totalToll ?? animal.defense}
                        {tollInfo?.tollBoostActive ? '🔥' : tollInfo?.synergyActive ? '↑' : ''}
                      </span>
                    )}
                  </div>
                  {(() => {
                    const weatherBadge = activeWeatherId
                      ? getAnimalTileWeatherBadge(animal, Boolean(owner), activeWeatherId, weatherAdj)
                      : null;
                    return (
                      <div className="flex w-full items-center justify-center gap-1">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center">
                          <AnimalAvatar animalId={animal.id} className="h-8 w-8" emojiClassName="text-2xl" />
                        </div>
                        <div className="flex shrink-0 flex-col items-center justify-center gap-0.5">
                          <div
                            title={`生态属性：${BIOME_LABELS[animal.biome]}`}
                            className={`flex items-center justify-center rounded-md px-1 py-[1.5px] leading-none ${
                              owner
                                ? 'bg-white/75 text-slate-700'
                                : 'bg-amber-950/[0.05] text-slate-600'
                            } ${weatherBadge ? 'flex-row gap-0.5' : 'flex-col'}`}
                          >
                            <span className={weatherBadge ? 'text-[8.5px] leading-none' : 'text-[10px] leading-none'}>
                              {BIOME_ICONS[animal.biome]}
                            </span>
                            <span
                              className={`${weatherBadge ? '' : 'mt-0.5'} text-[8px] leading-none font-bold`}
                            >
                              {BIOME_SHORT_LABELS[animal.biome]}
                            </span>
                          </div>
                          {weatherBadge && (
                            <span
                              className={`rounded-full px-1 py-[1.5px] text-[7.5px] leading-none font-black whitespace-nowrap shadow-2xs ${weatherBadge.cls}`}
                            >
                              {weatherBadge.label}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                  <div className="w-full truncate text-center text-[11px] leading-tight font-extrabold text-slate-900">
                    {animal.name}
                  </div>
                </>
              )}

              {node.type === 'start' && (() => {
                const corner = START_CORNER_MAP[node.id];
                return (
                  <>
                    <div
                      className="rounded-full px-1.5 py-0.5 text-[9px] font-black text-white"
                      style={{ backgroundColor: corner?.color ?? '#16A34A' }}
                    >
                      {corner ? `${corner.cornerIndex}点·${corner.shortName}` : '起点'}
                    </div>
                    <div className="text-2xl leading-none">{corner?.emoji ?? '🚩'}</div>
                    <div className="w-full truncate text-center text-[10px] font-black text-emerald-950">
                      {corner?.name.split('·')[1]?.trim() ?? '出发起点'}
                    </div>
                  </>
                );
              })()}

              {node.type === 'fork' && (
                <>
                  <div className="text-[10px] font-extrabold text-amber-800">命运岔路</div>
                  <div className="text-2xl leading-none">🔱</div>
                  <div className="text-[10px] font-black text-amber-950">投骰分路</div>
                </>
              )}

              {node.type === 'chance' && (
                <>
                  <div className="text-[10px] font-bold text-violet-700">抽奖</div>
                  <div className="text-2xl leading-none">🎴</div>
                  <div className="w-full truncate text-center text-[10px] font-bold text-violet-900">
                    {node.name}
                  </div>
                </>
              )}

              {node.type === 'jail' && (
                <>
                  <div className="text-[10px] font-extrabold text-slate-700">停3回合</div>
                  <div className="text-2xl leading-none">⛓️</div>
                  <div className="w-full truncate text-center text-[10px] font-black text-slate-900">
                    {node.name}
                  </div>
                </>
              )}

              {node.type === 'goto_jail' && (
                <>
                  <div className="text-[10px] font-extrabold text-rose-700">直接坐牢</div>
                  <div className="text-2xl leading-none">🚨</div>
                  <div className="w-full truncate text-center text-[10px] font-black text-rose-900">
                    {node.name}
                  </div>
                </>
              )}

              {node.type === 'trap_fly' && (
                <>
                  <div className="text-[10px] font-extrabold text-rose-700">箭头飞跃</div>
                  <div className="text-2xl leading-none">🌀</div>
                  <div className="w-full truncate text-center text-[10px] font-black text-rose-950">
                    {node.name}
                  </div>
                </>
              )}

              {node.type === 'kill_mount' && (
                <>
                  <div className="text-[10px] font-extrabold text-purple-800">死骑行兽</div>
                  <div className="text-2xl leading-none">💀</div>
                  <div className="w-full truncate text-center text-[10px] font-black text-purple-950">
                    {node.name}
                  </div>
                </>
              )}

              {node.type === 'boost' && (
                <>
                  <div className="text-[10px] font-extrabold text-teal-700">
                    +{node.stepDelta ?? 2}步
                  </div>
                  <div className="text-2xl leading-none">🚀</div>
                  <div className="w-full truncate text-center text-[10px] font-bold text-teal-950">
                    {node.name}
                  </div>
                </>
              )}

              {node.type === 'slip' && (
                <>
                  <div className="text-[10px] font-extrabold text-orange-700">
                    {node.stepDelta ?? -2}步
                  </div>
                  <div className="text-2xl leading-none">🕳️</div>
                  <div className="w-full truncate text-center text-[10px] font-bold text-orange-950">
                    {node.name}
                  </div>
                </>
              )}

              {node.type === 'loop_exit' && (
                <>
                  <div className="text-[10px] font-extrabold text-emerald-700">停步出圈</div>
                  <div className="text-2xl leading-none">🚪</div>
                  <div className="w-full truncate text-center text-[10px] font-black text-emerald-950">
                    {node.name}
                  </div>
                </>
              )}

              {node.type === 'cross_blank' && (
                <>
                  <div className="text-[9px] font-extrabold text-slate-500">无事件</div>
                  <div className="text-xl leading-none">➕</div>
                  <div className="w-full truncate text-center text-[9px] font-bold text-slate-700">
                    十字空地
                  </div>
                </>
              )}

              {node.type === 'tax' && (() => {
                const delta = node.cashDelta ?? 0;
                const isGain = delta >= 0;
                const isDiamond = node.name.includes('钻石');
                return (
                  <>
                    <div
                      className={`text-[10px] font-extrabold ${
                        isDiamond ? 'text-sky-700' : isGain ? 'text-amber-800' : 'text-rose-700'
                      }`}
                    >
                      {isGain ? `+${delta}` : delta}
                    </div>
                    <div className="text-2xl leading-none">{isDiamond ? '💎' : isGain ? '💰' : '💸'}</div>
                    <div
                      className={`w-full truncate text-center text-[10px] font-bold ${
                        isDiamond ? 'text-sky-950' : 'text-slate-900'
                      }`}
                    >
                      {isDiamond ? '钻石' : node.name}
                    </div>
                  </>
                );
              })()}

              {node.type === 'star' && node.starColor && (
                <>
                  <div
                    className={`text-[9px] font-extrabold ${
                      node.starColor === 'black' ? 'text-amber-300' : 'text-slate-700'
                    }`}
                  >
                    {STAR_STYLE[node.starColor].text}
                  </div>
                  <div className="text-2xl leading-none">
                    {node.starColor === 'red'
                      ? '🔴'
                      : node.starColor === 'green'
                        ? '🟢'
                        : node.starColor === 'blue'
                          ? '🔵'
                          : node.starColor === 'yellow'
                            ? '🟡'
                            : '⚫'}
                  </div>
                  <div
                    className={`w-full truncate text-center text-[10px] font-bold ${
                      node.starColor === 'black' ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {node.starColor === 'red'
                      ? '动物擂台'
                      : node.starColor === 'green'
                        ? '攻击+200'
                        : node.starColor === 'blue'
                          ? '前家前1兽'
                          : node.starColor === 'yellow'
                            ? '后家后1兽'
                            : '换乘坐骑'}
                  </div>
                </>
              )}
            </div>
          );
        })}

        {/* 独立棋子立牌层：按玩家 ID 持久化挂载并带坐标过渡，彻底告别按格卸载导致的闪现卡顿 */}
        {game.players.map((p) => {
          if (p.bankrupt || flyingPlayerIds.has(p.id)) return null;
          const posId = visualPositions?.[p.id] ?? p.position;
          const node = activeNodeMap[posId];
          if (!node) return null;
          const occupants = playersAtNode[posId] ?? [p];
          const sameIdx = Math.max(
            0,
            occupants.findIndex((o) => o.id === p.id)
          );
          const offsetX =
            occupants.length > 1 ? (sameIdx - (occupants.length - 1) / 2) * 20 : 0;

          const isSpecialLarge =
            node.type === 'start' ||
            node.type === 'fork' ||
            node.type === 'star' ||
            node.type === 'jail' ||
            node.type === 'goto_jail' ||
            node.type === 'loop_exit' ||
            node.type === 'trap_fly' ||
            node.type === 'kill_mount';
          const h = isSpecialLarge || node.type === 'animal' ? 84 : 76;

          const activeActorId = focusPlayer?.id ?? currentPlayer?.id;
          const isTurn = activeActorId === p.id;
          const isWalkingThisPiece = Boolean(activeStepNodeId && isTurn);
          const isTurnCueActive = turnCue?.id === p.id;
          const isScanRefTarget = starScanUi?.refPlayerId === p.id;
          const activeEmote = activeEmotes?.[p.id];
          const slideMs = isWalkingThisPiece
            ? Math.max(170, Math.round(stepDurationMs * 0.92))
            : 260;

          return (
            <div
              key={`piece_${p.id}`}
              className="pointer-events-none absolute z-30"
              style={{
                left: node.x + offsetX,
                top: node.y + h / 2 + 8,
                width: 0,
                height: 0,
                transformStyle: is3D ? 'preserve-3d' : 'flat',
                willChange: isWalkingThisPiece ? 'left, top' : 'auto',
                transition: `left ${slideMs}ms ${
                  isWalkingThisPiece ? 'linear' : 'cubic-bezier(0.22, 1, 0.36, 1)'
                }, top ${slideMs}ms ${
                  isWalkingThisPiece ? 'linear' : 'cubic-bezier(0.22, 1, 0.36, 1)'
                }`,
              }}
            >
              <div
                className="pointer-events-none absolute bottom-0 left-0 flex flex-col items-center"
                style={{
                  transformStyle: is3D ? 'preserve-3d' : 'flat',
                  willChange: is3D ? 'transform' : 'auto',
                  transform: is3D
                    ? `translate3d(-50%, 0, 28px) rotateZ(${-yawDeg}deg) rotateX(${-tiltDeg}deg)`
                    : 'translate(-50%, 10px)',
                  transformOrigin: 'bottom center',
                }}
              >
                {isTurnCueActive && (
                  <span
                    className="pointer-events-none absolute -inset-2 animate-ping rounded-full opacity-55"
                    style={{ backgroundColor: p.color }}
                  />
                )}
                {activeEmote && (
                  <div
                    key={activeEmote.id}
                    className="animate-bounce pointer-events-none absolute -top-9 z-40 flex items-center gap-1 rounded-full border-2 border-amber-400 bg-white px-2.5 py-0.5 text-[11px] font-black whitespace-nowrap text-slate-900 shadow-lg"
                  >
                    <span className="text-sm">{activeEmote.emote}</span>
                    <span>{activeEmote.label}</span>
                  </div>
                )}
                <div
                  style={{ borderColor: p.color }}
                  className={`relative flex h-9 w-9 items-center justify-center border-[3px] shadow-lg ${
                    p.isAI
                      ? 'rounded-xl bg-slate-200 ring-1 ring-slate-400/60'
                      : 'rounded-full bg-white ring-2 ring-amber-300/60'
                  } ${
                    isTurn
                      ? isWalkingThisPiece
                        ? 'scale-120 ring-3 ring-amber-400'
                        : 'scale-120 ring-3 ring-amber-400 animate-bounce'
                      : ''
                  } ${
                    isScanRefTarget
                      ? 'scale-125 ring-4 ring-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.95)]'
                      : ''
                  }`}
                >
                  <PlayerAvatar
                    avatarEmoji={p.avatarEmoji}
                    avatarImage={p.avatarImage}
                    alt={p.name}
                    className={p.isAI ? 'h-full w-full rounded-[9px]' : 'h-full w-full'}
                    emojiClassName="text-lg"
                  />
                  {p.isAI && (
                    <span
                      title="AI 电脑玩家"
                      className="absolute -top-2 -left-2 flex h-4 w-4 items-center justify-center rounded-md bg-slate-700 text-[9px] text-white shadow"
                    >
                      🤖
                    </span>
                  )}
                  {!p.isAI && (
                    <span
                      title={p.id === mySlotId ? '我（自己）' : '真人玩家'}
                      className={`absolute -top-2 -left-2 flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-black text-white shadow ${
                        p.id === mySlotId ? 'ring-2 ring-white/90' : ''
                      }`}
                      style={{ backgroundColor: p.color }}
                    >
                      {p.id === mySlotId ? '我' : '人'}
                    </span>
                  )}
                  {p.jailTurnsLeft > 0 && (
                    <span
                      title={`坐牢余 ${p.jailTurnsLeft} 回合`}
                      className="absolute -top-2 -right-2 flex h-4 w-4 items-center justify-center rounded-full bg-slate-800 text-[10px] text-white shadow"
                    >
                      ⛓️
                    </span>
                  )}
                </div>
                {is3D && (
                  <div
                    className={`-mt-1 h-2 w-6 opacity-75 blur-[1px] ${p.isAI ? 'rounded-sm' : 'rounded-full'}`}
                    style={{ backgroundColor: p.color }}
                  />
                )}
              </div>
            </div>
          );
        })}

        {activeFlightMoves && activeFlightMoves.length > 0 && (
          <FlightEffectsLayer
            moves={activeFlightMoves}
            players={game.players}
            nodeMap={activeNodeMap}
            mySlotId={mySlotId}
            is3D={is3D}
            yawDeg={yawDeg}
            tiltDeg={tiltDeg}
          />
        )}
        </div>
      </div>

      {/* 右下角缩略小地图 */}
      <div className="absolute right-3 bottom-3 z-20 hidden h-28 w-44 overflow-hidden rounded-2xl border-2 border-amber-300/80 bg-white/92 p-1.5 shadow-lg backdrop-blur sm:block">
        <svg viewBox={`0 0 ${BOARD_W} ${BOARD_H}`} className="h-full w-full">
          <circle cx={WHEEL_CENTER_X} cy={WHEEL_CENTER_Y} r={WHEEL_RADIUS} fill="none" stroke="#FCD34D" strokeWidth={22} />
          {edges.map((e, i) => (
            <line
              key={i}
              x1={e.from.x}
              y1={e.from.y}
              x2={e.to.x}
              y2={e.to.y}
              stroke="#CBD5E1"
              strokeWidth="14"
            />
          ))}
          {activeMapNodes.filter((n) => n.type === 'trap_fly' && n.flyTargetNodeId).map((from) => {
            const to = activeNodeMap[from.flyTargetNodeId!];
            if (!to) return null;
            return (
              <line
                key={`mini_fly_${from.id}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke="#E11D48"
                strokeWidth="20"
                strokeDasharray="36 22"
              />
            );
          })}
          {activeMapNodes.map((n) => (
            <circle
              key={n.id}
              cx={n.x}
              cy={n.y}
              r={n.type === 'star' ? 32 : 16}
              fill={
                n.type === 'start'
                  ? '#16A34A'
                  : n.type === 'fork'
                    ? '#D97706'
                    : n.type === 'star'
                      ? STAR_STYLE[n.starColor!].border
                      : '#94A3B8'
              }
            />
          ))}
          {game.players
            .filter((p) => !p.bankrupt)
            .map((p) => {
              const n = activeNodeMap[visualPositions?.[p.id] ?? p.position];
              if (!n) return null;
              return (
                <circle
                  key={p.id}
                  cx={n.x}
                  cy={n.y}
                  r="52"
                  fill={p.color}
                  stroke="#FFFFFF"
                  strokeWidth="16"
                />
              );
            })}
        </svg>
      </div>

      {/* 左下角常驻迷你天气实时铭牌（一眼看到当前天气核心效果，点击打开完整图鉴） */}
      {activeWeatherMeta && activeWeatherTheme && game.ecoWeather && (
        <button
          type="button"
          onClick={onOpenWeatherModal}
          title="点击查看完整 5 大生态天气规则与图鉴"
          className={`pointer-events-auto absolute bottom-2 left-2 z-20 flex max-w-[calc(100%-9.5rem)] items-center gap-1.5 rounded-xl border px-2 py-1 text-left shadow-md backdrop-blur-md transition hover:scale-[1.02] active:scale-95 sm:bottom-3 sm:left-3 sm:max-w-xs sm:rounded-2xl sm:px-2.5 sm:py-1.5 ${activeWeatherTheme.miniPillCls}`}
        >
          <span className="shrink-0 text-base leading-none sm:text-lg">{activeWeatherMeta.emoji}</span>
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1 text-[10px] font-black sm:text-[11px]">
              <span className="truncate">{activeWeatherMeta.shortTag}</span>
              <span className="shrink-0 opacity-75">
                ·余{Math.max(1, game.ecoWeather.nextSwitchRound - Math.max(1, game.round))}轮
              </span>
            </div>
            <div className="truncate text-[9px] font-bold opacity-85 sm:text-[10px]">
              {activeWeatherTheme.miniHint}
            </div>
          </div>
        </button>
      )}
    </div>
  );
}
