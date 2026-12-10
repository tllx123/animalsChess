import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BIOME_ICONS,
  BIOME_LABELS,
  BIOME_SHORT_LABELS,
  BOARD_HEIGHT,
  BOARD_WIDTH,
  BOSS_FACTION_META,
  CROSS_ARM,
  CROSS_CENTER_X,
  CROSS_CENTER_Y,
  MAP_NODES,
  MAP_NODE_MAP,
  STAR_LABELS,
  START_CORNER_MAP,
  TAG_LABELS,
  TEAM_META,
  WHEEL_CENTER_X,
  WHEEL_CENTER_Y,
  ECO_WEATHER_META,
  WHEEL_RADIUS,
  calcEffectiveAnimalToll,
  calcWeatherTollAdjust,
  getAnimalDef,
  getBossAllianceTeamMeta,
  getOwnerEffectiveBiomeCounts,
  getOwnerPassiveTollConfig,
  getTerritoryColor,
  type AnimalDef,
  type BiomeType,
  type EcoWeatherId,
  type GameState,
  type HuntingStarMutation,
  type MapNode,
  type PlayerState,
  type StarColor,
  type WeatherTileMutation,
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
    miniHint: '极地破冰路费-15%·攻+120｜其余限4步',
    miniPillCls: 'border-sky-300/90 bg-sky-50/92 text-sky-900',
  },
  drought: {
    viewportBg3D: 'radial-gradient(ellipse at 50% 35%, #FFF4D8 0%, #F7DAA2 64%, #E6B46C 100%)',
    viewportBg2D: 'radial-gradient(circle at 80% 20%, rgba(251,146,60,0.18), transparent 45%), #FDF0D5',
    boardSurface: '#FFF6E2',
    boardBorder: '#E5A14B',
    boardRimShadow: '#BA7525',
    miniHint: '沙/毒+25%租+150攻｜水系-20%租-80攻',
    miniPillCls: 'border-amber-300/90 bg-amber-50/92 text-amber-950',
  },
  harvest: {
    viewportBg3D: 'radial-gradient(ellipse at 50% 35%, #FDF6DC 0%, #EFE1A8 64%, #DBC072 100%)',
    viewportBg2D: 'radial-gradient(circle at 30% 75%, rgba(234,179,8,0.18), transparent 45%), #F8EED0',
    boardSurface: '#FDF7DE',
    boardBorder: '#D4A843',
    boardRimShadow: '#A27B21',
    miniHint: '草/杂/生肖85折｜过起点+200·被踩+50',
    miniPillCls: 'border-yellow-400/90 bg-yellow-50/92 text-yellow-950',
  },
  monsoon: {
    viewportBg3D: 'radial-gradient(ellipse at 50% 35%, #E3F9F4 0%, #BAE9E1 64%, #8AD2C7 100%)',
    viewportBg2D: 'radial-gradient(circle at 75% 25%, rgba(20,184,166,0.18), transparent 45%), #E1F5F2',
    boardSurface: '#ECFCF8',
    boardBorder: '#57B8AC',
    boardRimShadow: '#2F887E',
    miniHint: '策略卡35%·+5顺风格｜飞/疾免阻+80',
    miniPillCls: 'border-teal-300/90 bg-teal-50/92 text-teal-950',
  },
  night_hunt: {
    viewportBg3D: 'radial-gradient(ellipse at 50% 35%, #2B2454 0%, #1C173B 65%, #110E27 100%)',
    viewportBg2D: 'radial-gradient(circle at 75% 20%, rgba(139,92,246,0.22), transparent 42%), #1A1638',
    boardSurface: '#28224D',
    boardBorder: '#6E5BB2',
    boardRimShadow: '#463783',
    miniHint: '肉/夜/斗+130攻｜+6红星+3黑星·红星26%',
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

const SEASON_INTRO_THEME: Record<
  EcoWeatherId,
  {
    sweepCls: string;
    cardCls: string;
    tagCls: string;
    pillCls: string;
    subtitle: string;
  }
> = {
  blizzard: {
    sweepCls: 'bg-gradient-to-br from-sky-900/55 via-cyan-800/45 to-slate-900/60',
    cardCls: 'border-sky-300/95 bg-gradient-to-br from-sky-950/92 via-cyan-900/90 to-slate-900/95 shadow-[0_0_55px_rgba(56,189,248,0.55)]',
    tagCls: 'bg-sky-400/25 text-sky-100 border-sky-300/60',
    pillCls: 'border-sky-300/70 bg-sky-500/30 text-sky-50',
    subtitle: '极地寒潮席卷全图',
  },
  drought: {
    sweepCls: 'bg-gradient-to-tr from-amber-900/55 via-orange-700/45 to-rose-950/55',
    cardCls: 'border-amber-300/95 bg-gradient-to-br from-amber-950/92 via-orange-900/90 to-rose-950/95 shadow-[0_0_55px_rgba(251,191,36,0.55)]',
    tagCls: 'bg-amber-400/25 text-amber-100 border-amber-300/60',
    pillCls: 'border-amber-300/70 bg-amber-500/30 text-amber-50',
    subtitle: '烈日炙烤荒漠躁动',
  },
  harvest: {
    sweepCls: 'bg-gradient-to-b from-yellow-800/50 via-amber-700/42 to-amber-950/55',
    cardCls: 'border-yellow-300/95 bg-gradient-to-br from-amber-950/92 via-yellow-900/88 to-amber-900/95 shadow-[0_0_55px_rgba(234,179,8,0.55)]',
    tagCls: 'bg-yellow-400/25 text-yellow-100 border-yellow-300/60',
    pillCls: 'border-yellow-300/70 bg-yellow-500/30 text-yellow-50',
    subtitle: '金秋沃野丰产降临',
  },
  monsoon: {
    sweepCls: 'bg-gradient-to-r from-teal-900/55 via-emerald-800/45 to-cyan-950/55',
    cardCls: 'border-teal-300/95 bg-gradient-to-br from-teal-950/92 via-emerald-900/90 to-cyan-950/95 shadow-[0_0_55px_rgba(20,184,166,0.55)]',
    tagCls: 'bg-teal-400/25 text-teal-100 border-teal-300/60',
    pillCls: 'border-teal-300/70 bg-teal-500/30 text-teal-50',
    subtitle: '疾风骤雨席卷山海',
  },
  night_hunt: {
    sweepCls: 'bg-gradient-to-b from-indigo-950/60 via-violet-950/48 to-slate-950/65',
    cardCls: 'border-violet-300/95 bg-gradient-to-br from-indigo-950/94 via-violet-950/92 to-slate-950/96 shadow-[0_0_55px_rgba(139,92,246,0.62)]',
    tagCls: 'bg-violet-400/25 text-violet-100 border-violet-300/60',
    pillCls: 'border-violet-300/70 bg-violet-500/30 text-violet-50',
    subtitle: '血月升空，猎场开启',
  },
};

function WeatherSeasonIntroOverlay({
  weatherId,
  isInitial,
  round,
  cycleIndex,
  durationMode,
}: {
  weatherId: EcoWeatherId;
  isInitial: boolean;
  round: number;
  cycleIndex: number;
  durationMode: 'long' | 'mid' | 'quick';
}) {
  const meta = ECO_WEATHER_META[weatherId];
  const theme = SEASON_INTRO_THEME[weatherId];
  const cardAnimCls =
    durationMode === 'quick'
      ? 'animate-season-card-quick'
      : durationMode === 'mid'
        ? 'animate-season-card-mid'
        : 'animate-season-card-long';

  return (
    <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center overflow-hidden p-4">
      {/* 全屏季节主题氛围扫光层 */}
      <div className={`animate-season-sweep absolute inset-0 backdrop-blur-[1.5px] ${theme.sweepCls}`} />

      {/* 极地暴雪季：狂风斜雪颗粒风暴 */}
      {weatherId === 'blizzard' && (
        <div className="absolute inset-0 overflow-hidden">
          {Array.from({ length: 14 }, (_, i) => (
            <span
              key={i}
              className="animate-season-snow-rush absolute -top-8 text-sky-100 drop-shadow-[0_0_8px_rgba(186,230,253,0.9)] select-none"
              style={{
                left: `${(i * 8) % 96}%`,
                animationDelay: `${(i * 0.08).toFixed(2)}s`,
                fontSize: `${i % 2 === 0 ? 22 : 15}px`,
              }}
            >
              {i % 3 === 0 ? '❄️' : '❅'}
            </span>
          ))}
        </div>
      )}

      {/* 烈日旱季：右上巨大日冕爆发 + 底部热浪升腾 */}
      {weatherId === 'drought' && (
        <div className="absolute inset-0 overflow-hidden">
          <div className="animate-season-sun-corona absolute -top-24 -right-24 h-80 w-80 rounded-full bg-radial from-yellow-200/85 via-amber-400/45 to-transparent blur-md" />
          <div className="animate-season-heat-rise absolute inset-x-0 -bottom-8 h-48 bg-gradient-to-t from-orange-500/45 via-amber-400/20 to-transparent blur-lg" />
        </div>
      )}

      {/* 金秋丰收祭：满屏金穗与秋叶祝福 */}
      {weatherId === 'harvest' && (
        <div className="absolute inset-0 overflow-hidden">
          {Array.from({ length: 14 }, (_, i) => (
            <span
              key={i}
              className="animate-season-leaf-shower absolute -top-8 drop-shadow-md select-none"
              style={{
                left: `${(i * 7.5 + 3) % 94}%`,
                animationDelay: `${(i * 0.09).toFixed(2)}s`,
                fontSize: `${i % 3 === 0 ? 22 : 16}px`,
              }}
            >
              {i % 3 === 0 ? '🌾' : i % 3 === 1 ? '🍂' : '✨'}
            </span>
          ))}
        </div>
      )}

      {/* 狂风季风季：穿透全屏的疾速青碧风刃 */}
      {weatherId === 'monsoon' && (
        <div className="absolute inset-0 overflow-hidden">
          {Array.from({ length: 10 }, (_, i) => (
            <div
              key={i}
              className="animate-season-wind-slash absolute flex items-center gap-2"
              style={{
                left: `${-10 + (i % 3) * 10}%`,
                top: `${10 + i * 8}%`,
                animationDelay: `${(i * 0.07).toFixed(2)}s`,
              }}
            >
              <span className="h-1 w-32 rounded-full bg-gradient-to-r from-transparent via-teal-200/90 to-cyan-100 shadow-[0_0_10px_rgba(94,234,212,0.8)]" />
              <span className="text-base">{i % 2 === 0 ? '🍃' : '🌊'}</span>
            </div>
          ))}
        </div>
      )}

      {/* 居中季节入场主舞台卡片 */}
      <div
        key={`season_intro_${weatherId}_${cycleIndex}`}
        className={`${cardAnimCls} relative flex w-full max-w-md flex-col items-center rounded-3xl border-2 px-5 py-4 text-center text-white backdrop-blur-md sm:px-7 sm:py-5 ${theme.cardCls}`}
      >
        <div className={`rounded-full border px-3 py-0.5 text-[11px] font-black tracking-wide ${theme.tagCls}`}>
          {isInitial ? '✨ 开局天象降临' : `🔄 第 ${Math.max(1, round)} 轮全图换季`} · {theme.subtitle}
        </div>
        <div className="mt-2.5 flex items-center gap-2.5">
          <span className="text-4xl drop-shadow-[0_2px_10px_rgba(255,255,255,0.45)] sm:text-5xl">
            {meta.emoji}
          </span>
          <h3 className="text-xl font-black tracking-wide sm:text-2xl">{meta.name}</h3>
        </div>
        <p className="mt-2 text-xs leading-relaxed font-bold text-white/92 sm:text-sm">
          {meta.summary}
        </p>
        {meta.benefitedTags.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
            {meta.benefitedTags.map((tag) => (
              <span
                key={tag}
                className={`rounded-full border px-2 py-0.5 text-[10px] font-black ${theme.pillCls}`}
              >
                {TAG_LABELS[tag] ?? tag}
              </span>
            ))}
          </div>
        )}
      </div>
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
    const isMatched =
      animal.tags.includes('herbivore') ||
      animal.tags.includes('omnivore') ||
      animal.tags.includes('zodiac');
    if (!hasOwner && isMatched) {
      return { label: '85折', cls: 'bg-amber-500 text-white' };
    }
    if (hasOwner && isMatched) {
      return { label: '+50补', cls: 'bg-yellow-600 text-white' };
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
    return { label: '风行', cls: 'bg-teal-600 text-white' };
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
  bountySpotlight?: { seq: number; playerIds: string[]; focusNodeId?: string } | null;
  starScanUi?: StarScanUiState | null;
  activeFlightMoves?: ActiveFlightMove[] | null;
  flightFocusNodeId?: string | null;
  activeEmotes?: Record<string, { id: string; emote: string; label: string }>;
  /** 仅动画进行中暂藏提示（不消费，动画结束即放出） */
  isAnimBlocking?: boolean;
  /** 仅常规走步 / 飞行 / 决斗步骤动画播放中（不含季节过场自身，用于排队衔接） */
  isStepAnimBlocking?: boolean;
  onWeatherCinematicChange?: (label: string | null) => void;
  onWeatherCinematicFinish?: (cycleIndex: number) => void;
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
  bountySpotlight,
  starScanUi,
  activeFlightMoves,
  flightFocusNodeId,
  activeEmotes,
  isAnimBlocking = false,
  isStepAnimBlocking = false,
  onWeatherCinematicChange,
  onWeatherCinematicFinish,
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
  const [huntCinematicPhase, setHuntCinematicPhase] = useState<'morphing' | 'restoring' | null>(null);
  const [huntProgressInfo, setHuntProgressInfo] = useState<{
    seasonKind: 'night_hunt' | 'monsoon';
    mode: 'morphing' | 'restoring';
    current: number;
    total: number;
    starColor?: 'red' | 'black';
    tileName?: string;
    orderColors?: Array<'red' | 'black' | 'monsoon'>;
    dockPos: 'top' | 'bottom';
    nextOrder?: number;
  } | null>(null);
  const finishWeatherCinematicImmediatelyRef = useRef<() => void>(() => {});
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

    // 若玩家步进、飞行或蓝黄星扫描开始，立即退出狩猎季全景过场，让位给行动跟拍
    if ((activeStepNodeId || flightFocusNodeId || starScanUi) && huntCinematicPhase !== null) {
      finishWeatherCinematicImmediatelyRef.current();
    }

    if (
      (huntCinematicPhase !== null || Boolean(bountySpotlight?.focusNodeId)) &&
      !activeStepNodeId &&
      !flightFocusNodeId &&
      !starScanUi
    ) {
      return;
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
  }, [focusPlayer?.id, currentVisualPos, followCurrent, huntCinematicPhase, Boolean(bountySpotlight?.focusNodeId)]);

  // 悬赏通缉登场动画期间临时将镜头锁定到被通缉棋子（不改变 followCurrent，动画结束后自动恢复跟拍）
  useEffect(() => {
    const focusNodeId = bountySpotlight?.focusNodeId;
    if (!focusNodeId) return;
    centerOnNode(focusNodeId, Math.max(scale, 0.46), { transitionMs: 650 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bountySpotlight?.seq]);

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
      m[p.id] = getOwnerEffectiveBiomeCounts(p, game.players, game.config);
    }
    return m;
  }, [game.players, game.config]);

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

  // 全 5 大生态季节进场动画 & 暗夜狩猎季/狂风季风季格子异变（逐个点亮变身）与换季退出（统一整体恢复原状）动画总控
  const huntingMutations = game.ecoWeather?.huntingMutations;
  const lastExitedMutations = game.ecoWeather?.lastExitedMutations;
  const monsoonMutations = game.ecoWeather?.monsoonMutations;
  const lastExitedMonsoonMutations = game.ecoWeather?.lastExitedMonsoonMutations;
  const weatherCycleIndex = game.ecoWeather?.cycleIndex ?? 0;
  const weatherMutationSeq = game.ecoWeather?.mutationSeq ?? 0;
  const monsoonMutationSeq = game.ecoWeather?.monsoonMutationSeq ?? 0;

  const [huntRevealedCount, setHuntRevealedCount] = useState<number>(Infinity);
  const [monsoonRevealedCount, setMonsoonRevealedCount] = useState<number>(Infinity);
  const [morphingOrderMap, setMorphingOrderMap] = useState<Record<string, number>>({});
  const [restoringNodeIds, setRestoringNodeIds] = useState<Set<string>>(() => new Set());
  const [weatherIntro, setWeatherIntro] = useState<{
    weatherId: EcoWeatherId;
    isInitial: boolean;
    round: number;
    cycleIndex: number;
    durationMode: 'long' | 'mid' | 'quick';
  } | null>(null);
  const playedWeatherCycleRef = useRef<number>(0);
  const weatherCinematicTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const activeWeatherCinematicCycleRef = useRef<number | null>(null);
  const onWeatherCinematicChangeRef = useRef(onWeatherCinematicChange);
  onWeatherCinematicChangeRef.current = onWeatherCinematicChange;
  const onWeatherCinematicFinishRef = useRef(onWeatherCinematicFinish);
  onWeatherCinematicFinishRef.current = onWeatherCinematicFinish;
  const latestNodeMapRef = useRef(activeNodeMap);
  latestNodeMapRef.current = activeNodeMap;
  const latestMutationsRef = useRef<{
    huntingMutations?: HuntingStarMutation[];
    lastExitedMutations?: HuntingStarMutation[];
    monsoonMutations?: WeatherTileMutation[];
    lastExitedMonsoonMutations?: WeatherTileMutation[];
    startedRound?: number;
  }>({});
  latestMutationsRef.current = {
    huntingMutations,
    lastExitedMutations,
    monsoonMutations,
    lastExitedMonsoonMutations,
    startedRound: game.ecoWeather?.startedRound,
  };

  const clearWeatherCinematicTimers = () => {
    if (weatherCinematicTimersRef.current.length === 0) return;
    for (const timer of weatherCinematicTimersRef.current) {
      clearTimeout(timer);
    }
    weatherCinematicTimersRef.current = [];
  };

  const finishWeatherCinematicImmediately = () => {
    const endedCycle = activeWeatherCinematicCycleRef.current;
    clearWeatherCinematicTimers();
    activeWeatherCinematicCycleRef.current = null;
    setHuntRevealedCount(Infinity);
    setMonsoonRevealedCount(Infinity);
    setMorphingOrderMap({});
    setRestoringNodeIds(new Set());
    setHuntProgressInfo(null);
    setHuntCinematicPhase(null);
    setWeatherIntro(null);
    onWeatherCinematicChangeRef.current?.(null);
    if (endedCycle !== null) {
      onWeatherCinematicFinishRef.current?.(endedCycle);
    }
  };
  finishWeatherCinematicImmediatelyRef.current = finishWeatherCinematicImmediately;

  useEffect(() => {
    if (
      !game.config.ecoWeather ||
      !game.ecoWeather ||
      !activeWeatherId ||
      weatherCycleIndex === 0
    ) {
      finishWeatherCinematicImmediately();
      playedWeatherCycleRef.current = 0;
      onWeatherCinematicFinishRef.current?.(0);
      return;
    }

    // 已经完整播放过当前季度的进场演出，无需重复触发；若演到一半被新步进打断则直接收尾并保持已播标记
    if (playedWeatherCycleRef.current === weatherCycleIndex) {
      if (isStepAnimBlocking && activeWeatherCinematicCycleRef.current === weatherCycleIndex) {
        finishWeatherCinematicImmediately();
      }
      return;
    }

    const {
      huntingMutations: curHunting,
      lastExitedMutations: curExited,
      monsoonMutations: curMonsoon,
      lastExitedMonsoonMutations: curExitedMonsoon,
      startedRound,
    } = latestMutationsRef.current;

    // 若上一步走步/飞行/决斗演出尚未结束，先保留未变身原貌等待其收尾再开演
    if (isStepAnimBlocking) {
      if (activeWeatherCinematicCycleRef.current !== null) {
        clearWeatherCinematicTimers();
        activeWeatherCinematicCycleRef.current = null;
        setMorphingOrderMap({});
        setRestoringNodeIds(new Set());
        setHuntProgressInfo(null);
        setHuntCinematicPhase(null);
        setWeatherIntro(null);
        onWeatherCinematicChangeRef.current?.(null);
      }
      if (activeWeatherId === 'night_hunt' && curHunting?.length) {
        setHuntRevealedCount(0);
      }
      if (activeWeatherId === 'monsoon' && curMonsoon?.length) {
        setMonsoonRevealedCount(0);
      }
      return;
    }

    clearWeatherCinematicTimers();
    playedWeatherCycleRef.current = weatherCycleIndex;
    activeWeatherCinematicCycleRef.current = weatherCycleIndex;

    const scheduleTimer = (fn: () => void, ms: number) => {
      const id = setTimeout(() => {
        weatherCinematicTimersRef.current = weatherCinematicTimersRef.current.filter(
          (t) => t !== id
        );
        fn();
      }, ms);
      weatherCinematicTimersRef.current.push(id);
    };

    const weatherMeta = ECO_WEATHER_META[activeWeatherId];
    const isInitialSeason = weatherCycleIndex === 1;
    const displayRound = startedRound ?? Math.max(1, game.round);
    // 根据节点所在半区动态决定引导卡片停靠位置：目标在下则提前滑到顶部，目标在上则提前滑到底部
    const getDockForNode = (nodeId: string): 'top' | 'bottom' => {
      const targetNode = latestNodeMapRef.current[nodeId];
      return targetNode && targetNode.y > BOARD_H * 0.46 ? 'top' : 'bottom';
    };

    const hasExitedHunt = activeWeatherId !== 'night_hunt' && Boolean(curExited?.length);
    const hasExitedMonsoon = activeWeatherId !== 'monsoon' && Boolean(curExitedMonsoon?.length);

    if (activeWeatherId === 'night_hunt' && curHunting?.length) {
      const sorted = [...curHunting].sort((a, b) => a.order - b.order);
      const orderColors = sorted.map((m) => m.newStarColor);
      const firstDock = getDockForNode(sorted[0].nodeId);
      setHuntRevealedCount(0);
      setMonsoonRevealedCount(Infinity);
      setMorphingOrderMap({});

      const startHuntMorph = () => {
        setRestoringNodeIds(new Set());
        setHuntCinematicPhase('morphing');
        onWeatherCinematicChangeRef.current?.('🌙 暗夜狩猎季降临 · 星格依次异变中...');
        setWeatherIntro({
          weatherId: 'night_hunt',
          isInitial: isInitialSeason,
          round: displayRound,
          cycleIndex: weatherCycleIndex,
          durationMode: 'quick',
        });
        setHuntProgressInfo({
          seasonKind: 'night_hunt',
          mode: 'morphing',
          current: 0,
          total: sorted.length,
          orderColors,
          dockPos: firstDock,
          nextOrder: 1,
        });

        resizeHandlersRef.current.fitAll(undefined, 780);

        scheduleTimer(() => setWeatherIntro(null), 1050);

        const startDelayMs = 1280;
        const stepIntervalMs = 1000;
        const preMoveLeadMs = 340;
        const glowDurationMs = 1550;

        sorted.forEach((mut, idx) => {
          const revealDelay = startDelayMs + idx * stepIntervalMs;
          const targetDock = getDockForNode(mut.nodeId);

          scheduleTimer(() => {
            setHuntProgressInfo((prev) =>
              prev ? { ...prev, dockPos: targetDock, nextOrder: idx + 1 } : prev
            );
          }, Math.max(0, revealDelay - preMoveLeadMs));

          scheduleTimer(() => {
            setHuntRevealedCount(idx + 1);
            setMorphingOrderMap((prev) => ({ ...prev, [mut.nodeId]: idx + 1 }));
            setHuntProgressInfo({
              seasonKind: 'night_hunt',
              mode: 'morphing',
              current: idx + 1,
              total: sorted.length,
              starColor: mut.newStarColor,
              tileName: mut.originalName,
              orderColors,
              dockPos: targetDock,
            });

            scheduleTimer(() => {
              setMorphingOrderMap((prev) => {
                if (!(mut.nodeId in prev)) return prev;
                const next = { ...prev };
                delete next[mut.nodeId];
                return next;
              });
            }, glowDurationMs);
          }, revealDelay);
        });

        const finishDelayMs = startDelayMs + (sorted.length - 1) * stepIntervalMs + glowDurationMs + 120;
        scheduleTimer(() => {
          activeWeatherCinematicCycleRef.current = null;
          setHuntProgressInfo(null);
          setHuntCinematicPhase(null);
          onWeatherCinematicChangeRef.current?.(null);
          onWeatherCinematicFinishRef.current?.(weatherCycleIndex);
        }, finishDelayMs);
      };

      if (hasExitedMonsoon && curExitedMonsoon) {
        setHuntCinematicPhase('restoring');
        onWeatherCinematicChangeRef.current?.('✨ 顺风奇遇格恢复原貌中...');
        setHuntProgressInfo({
          seasonKind: 'monsoon',
          mode: 'restoring',
          current: curExitedMonsoon.length,
          total: curExitedMonsoon.length,
          dockPos: 'top',
        });
        setRestoringNodeIds(new Set(curExitedMonsoon.map((m) => m.nodeId)));
        resizeHandlersRef.current.fitAll(undefined, 520);
        scheduleTimer(() => startHuntMorph(), 1200);
      } else {
        setRestoringNodeIds(new Set());
        startHuntMorph();
      }
    } else if (activeWeatherId === 'monsoon' && curMonsoon?.length) {
      const sorted = [...curMonsoon].sort((a, b) => a.order - b.order);
      const orderColors: Array<'monsoon'> = sorted.map(() => 'monsoon');
      const firstDock = getDockForNode(sorted[0].nodeId);
      setHuntRevealedCount(Infinity);
      setMonsoonRevealedCount(0);
      setMorphingOrderMap({});

      const startMonsoonMorph = () => {
        setRestoringNodeIds(new Set());
        setHuntCinematicPhase('morphing');
        onWeatherCinematicChangeRef.current?.('🌊 狂风季风季降临 · 顺风奇遇格依次异变中...');
        setWeatherIntro({
          weatherId: 'monsoon',
          isInitial: isInitialSeason,
          round: displayRound,
          cycleIndex: weatherCycleIndex,
          durationMode: 'quick',
        });
        setHuntProgressInfo({
          seasonKind: 'monsoon',
          mode: 'morphing',
          current: 0,
          total: sorted.length,
          orderColors,
          dockPos: firstDock,
          nextOrder: 1,
        });

        resizeHandlersRef.current.fitAll(undefined, 760);
        scheduleTimer(() => setWeatherIntro(null), 1050);

        const startDelayMs = 1220;
        const stepIntervalMs = 740;
        const preMoveLeadMs = 280;
        const glowDurationMs = 1400;

        sorted.forEach((mut, idx) => {
          const revealDelay = startDelayMs + idx * stepIntervalMs;
          const targetDock = getDockForNode(mut.nodeId);

          scheduleTimer(() => {
            setHuntProgressInfo((prev) =>
              prev ? { ...prev, dockPos: targetDock, nextOrder: idx + 1 } : prev
            );
          }, Math.max(0, revealDelay - preMoveLeadMs));

          scheduleTimer(() => {
            setMonsoonRevealedCount(idx + 1);
            setMorphingOrderMap((prev) => ({ ...prev, [mut.nodeId]: idx + 1 }));
            setHuntProgressInfo({
              seasonKind: 'monsoon',
              mode: 'morphing',
              current: idx + 1,
              total: sorted.length,
              tileName: mut.originalName,
              orderColors,
              dockPos: targetDock,
            });

            scheduleTimer(() => {
              setMorphingOrderMap((prev) => {
                if (!(mut.nodeId in prev)) return prev;
                const next = { ...prev };
                delete next[mut.nodeId];
                return next;
              });
            }, glowDurationMs);
          }, revealDelay);
        });

        const finishDelayMs = startDelayMs + (sorted.length - 1) * stepIntervalMs + glowDurationMs + 120;
        scheduleTimer(() => {
          activeWeatherCinematicCycleRef.current = null;
          setHuntProgressInfo(null);
          setHuntCinematicPhase(null);
          onWeatherCinematicChangeRef.current?.(null);
          onWeatherCinematicFinishRef.current?.(weatherCycleIndex);
        }, finishDelayMs);
      };

      if (hasExitedHunt && curExited) {
        setHuntCinematicPhase('restoring');
        onWeatherCinematicChangeRef.current?.('✨ 暗夜星格恢复原貌中...');
        setHuntProgressInfo({
          seasonKind: 'night_hunt',
          mode: 'restoring',
          current: curExited.length,
          total: curExited.length,
          dockPos: 'top',
        });
        setRestoringNodeIds(new Set(curExited.map((m) => m.nodeId)));
        resizeHandlersRef.current.fitAll(undefined, 520);
        scheduleTimer(() => startMonsoonMorph(), 1250);
      } else {
        setRestoringNodeIds(new Set());
        startMonsoonMorph();
      }
    } else if ((hasExitedHunt && curExited) || (hasExitedMonsoon && curExitedMonsoon)) {
      // 从暗夜狩猎季或狂风季风季切入常规季节：先全盘展示临时格整体恢复原状，再衔接播放新季节进场动画
      const exitedKind: 'night_hunt' | 'monsoon' = hasExitedHunt ? 'night_hunt' : 'monsoon';
      const exitedList = hasExitedHunt ? curExited! : curExitedMonsoon!;
      setHuntRevealedCount(Infinity);
      setMonsoonRevealedCount(Infinity);
      setMorphingOrderMap({});
      setWeatherIntro(null);
      setHuntCinematicPhase('restoring');
      onWeatherCinematicChangeRef.current?.(
        exitedKind === 'night_hunt' ? '✨ 暗夜星格恢复原貌中...' : '✨ 顺风奇遇格恢复原貌中...'
      );
      setHuntProgressInfo({
        seasonKind: exitedKind,
        mode: 'restoring',
        current: exitedList.length,
        total: exitedList.length,
        dockPos: 'top',
      });
      setRestoringNodeIds(new Set(exitedList.map((m) => m.nodeId)));
      resizeHandlersRef.current.fitAll(undefined, 580);

      scheduleTimer(() => {
        setRestoringNodeIds(new Set());
        setHuntProgressInfo(null);
        setHuntCinematicPhase(null);
        onWeatherCinematicChangeRef.current?.(`${weatherMeta.emoji} ${weatherMeta.name}降临中...`);
        setWeatherIntro({
          weatherId: activeWeatherId,
          isInitial: false,
          round: displayRound,
          cycleIndex: weatherCycleIndex,
          durationMode: 'mid',
        });
      }, 1450);

      scheduleTimer(() => {
        activeWeatherCinematicCycleRef.current = null;
        setWeatherIntro(null);
        onWeatherCinematicChangeRef.current?.(null);
        onWeatherCinematicFinishRef.current?.(weatherCycleIndex);
      }, 3600);
    } else {
      // 其余常规季节切换（极地暴雪 / 烈日旱季 / 金秋丰收）：专属进场秀
      setHuntRevealedCount(Infinity);
      setMonsoonRevealedCount(Infinity);
      setMorphingOrderMap({});
      setRestoringNodeIds(new Set());
      setHuntProgressInfo(null);
      setHuntCinematicPhase(null);
      onWeatherCinematicChangeRef.current?.(`${weatherMeta.emoji} ${weatherMeta.name}降临中...`);
      setWeatherIntro({
        weatherId: activeWeatherId,
        isInitial: isInitialSeason,
        round: displayRound,
        cycleIndex: weatherCycleIndex,
        durationMode: 'long',
      });

      scheduleTimer(() => {
        activeWeatherCinematicCycleRef.current = null;
        setWeatherIntro(null);
        onWeatherCinematicChangeRef.current?.(null);
        onWeatherCinematicFinishRef.current?.(weatherCycleIndex);
      }, 2550);
    }
  }, [
    game.config.ecoWeather,
    activeWeatherId,
    weatherCycleIndex,
    weatherMutationSeq,
    monsoonMutationSeq,
    isStepAnimBlocking,
  ]);

  useEffect(() => {
    return () => {
      clearWeatherCinematicTimers();
      if (activeWeatherCinematicCycleRef.current !== null) {
        playedWeatherCycleRef.current = 0;
        activeWeatherCinematicCycleRef.current = null;
        onWeatherCinematicChangeRef.current?.(null);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const huntingMutMap = useMemo(() => {
    const map = new Map<string, HuntingStarMutation>();
    if (activeWeatherId === 'night_hunt' && huntingMutations?.length) {
      for (const m of huntingMutations) {
        map.set(m.nodeId, m);
      }
    }
    return map;
  }, [activeWeatherId, huntingMutations]);

  const monsoonMutMap = useMemo(() => {
    const map = new Map<string, WeatherTileMutation>();
    if (activeWeatherId === 'monsoon' && monsoonMutations?.length) {
      for (const m of monsoonMutations) {
        map.set(m.nodeId, m);
      }
    }
    return map;
  }, [activeWeatherId, monsoonMutations]);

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
      {/* 5 大生态季节开局 / 换季专属进场演出舞台 */}
      {weatherIntro && (
        <WeatherSeasonIntroOverlay
          weatherId={weatherIntro.weatherId}
          isInitial={weatherIntro.isInitial}
          round={weatherIntro.round}
          cycleIndex={weatherIntro.cycleIndex}
          durationMode={weatherIntro.durationMode}
        />
      )}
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
          const territoryColor = getTerritoryColor(owner, game.config.teamMode);
          const ownerTeamMeta =
            owner && game.config.teamMode === 'fixed_2v2' && owner.teamId
              ? TEAM_META[owner.teamId]
              : null;
          const weatherAdj =
            animal && game.config.ecoWeather
              ? calcWeatherTollAdjust(animal.defense, animal.tags, game.ecoWeather?.currentId)
              : 0;
          const isFogHidden = Boolean(
            game.config.fogExploration && tileState?.fogHidden && !owner
          );
          const passiveToll = getOwnerPassiveTollConfig(owner);
          const tollInfo = animal
            ? calcEffectiveAnimalToll(
                animal.defense,
                owner ? (ownerBiomeLookup[owner.id]?.[animal.biome] ?? 0) : 0,
                game.config,
                owner?.tempTollBoostRate ?? 0,
                weatherAdj,
                passiveToll.rate,
                passiveToll.maxExtra
              )
            : null;
          const isOnPath = highlightPathSet.has(node.id);
          const huntMut = huntingMutMap.get(node.id);
          const monsoonMut = monsoonMutMap.get(node.id);
          const isPendingHuntReveal =
            Boolean(huntMut) && huntMut!.order >= huntRevealedCount;
          const isPendingMonsoonReveal =
            Boolean(monsoonMut) && monsoonMut!.order >= monsoonRevealedCount;
          const pendingOriginalMut = isPendingHuntReveal
            ? huntMut!
            : isPendingMonsoonReveal
              ? monsoonMut!
              : null;
          const displayNode: MapNode = pendingOriginalMut
            ? {
                ...node,
                type: pendingOriginalMut.originalType,
                name: pendingOriginalMut.originalName,
                starColor: undefined,
              }
            : node;
          const isHuntTemporaryStar = Boolean(huntMut) && !isPendingHuntReveal;
          const isMonsoonTemporaryChance = Boolean(monsoonMut) && !isPendingMonsoonReveal;
          const morphingOrder =
            isHuntTemporaryStar || isMonsoonTemporaryChance ? morphingOrderMap[node.id] : undefined;
          const isMorphingStar = isHuntTemporaryStar && Boolean(morphingOrder);
          const isMorphingMonsoon = isMonsoonTemporaryChance && Boolean(morphingOrder);
          const isRestoringTile = restoringNodeIds.has(node.id);

          const isSpecialLarge =
            displayNode.type === 'start' ||
            displayNode.type === 'fork' ||
            displayNode.type === 'star' ||
            displayNode.type === 'jail' ||
            displayNode.type === 'goto_jail' ||
            displayNode.type === 'loop_exit' ||
            displayNode.type === 'trap_fly' ||
            displayNode.type === 'kill_mount';
          const w = isSpecialLarge ? 90 : displayNode.type === 'animal' ? 86 : 82;
          const h = isSpecialLarge || displayNode.type === 'animal' ? 84 : 76;

          let bg = displayNode.type === 'animal' ? '#FFFFFF' : BIOME_TILE_BG[displayNode.biome];
          let borderColor =
            displayNode.type === 'animal'
              ? territoryColor ?? '#E6DEC8'
              : BIOME_RING[displayNode.biome];
          if (displayNode.type === 'star' && displayNode.starColor) {
            bg = STAR_STYLE[displayNode.starColor].bg;
            borderColor = STAR_STYLE[displayNode.starColor].border;
          } else if (displayNode.type === 'fork') {
            bg = '#FEF3C7';
            borderColor = '#D97706';
          } else if (displayNode.type === 'start') {
            bg = '#DCFCE7';
            borderColor = '#16A34A';
          } else if (displayNode.type === 'chance') {
            bg = '#F5F3FF';
            borderColor = '#7C3AED';
          } else if (displayNode.type === 'jail') {
            bg = '#E2E8F0';
            borderColor = '#475569';
          } else if (displayNode.type === 'goto_jail') {
            bg = '#FFE4E6';
            borderColor = '#E11D48';
          } else if (displayNode.type === 'boost') {
            bg = '#CCFBF1';
            borderColor = '#0D9488';
          } else if (displayNode.type === 'slip') {
            bg = '#FFEDD5';
            borderColor = '#EA580C';
          } else if (displayNode.type === 'tax') {
            const isDiamond = displayNode.name.includes('钻石');
            const isGain = (displayNode.cashDelta ?? 0) >= 0;
            bg = isDiamond ? '#E0F2FE' : isGain ? '#FEF9C3' : '#FEE2E2';
            borderColor = isDiamond ? '#0284C7' : isGain ? '#CA8A04' : '#DC2626';
          } else if (displayNode.type === 'loop_exit') {
            bg = '#D1FAE5';
            borderColor = '#059669';
          } else if (displayNode.type === 'cross_blank') {
            bg = '#F8FAFC';
            borderColor = '#64748B';
          } else if (displayNode.type === 'trap_fly') {
            bg = '#FFE4E6';
            borderColor = '#BE123C';
          } else if (displayNode.type === 'kill_mount') {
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

          const huntRingCls = isMorphingStar
            ? displayNode.starColor === 'red'
              ? 'z-30 ring-4 ring-rose-500 shadow-[0_0_28px_rgba(244,63,94,0.9)] animate-hunt-tile-pop'
              : 'z-30 ring-4 ring-violet-400 shadow-[0_0_28px_rgba(139,92,246,0.92)] animate-hunt-tile-pop'
            : isMorphingMonsoon
              ? 'z-30 ring-4 ring-teal-400 shadow-[0_0_28px_rgba(20,184,166,0.92)] animate-hunt-tile-pop'
              : isRestoringTile
                ? 'z-30 ring-4 ring-sky-300 shadow-[0_0_26px_rgba(56,189,248,0.88)]'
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
                backgroundColor: isFogHidden && animal ? BIOME_TILE_BG[animal.biome] : bg,
                ...(displayNode.type === 'animal'
                  ? owner && territoryColor
                    ? {
                        backgroundImage: `linear-gradient(180deg, ${territoryColor}42 0%, ${territoryColor}20 60%, #FFFFFF 100%)`,
                      }
                    : isFogHidden && animal
                      ? {
                          backgroundImage: `linear-gradient(180deg, ${BIOME_TILE_BG[animal.biome]} 0%, #F8FAFC 100%)`,
                        }
                      : {
                          backgroundImage: 'linear-gradient(180deg, #FFFFFF 0%, #FDF9F0 100%)',
                        }
                  : {}),
                borderColor: isFogHidden && animal ? BIOME_RING[animal.biome] : borderColor,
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
                  ? displayNode.type === 'animal' && !owner
                    ? '0 3px 0 #EAE2D0, 0 6px 14px rgba(15, 23, 42, 0.08)'
                    : `0 5px 0 ${borderColor}, 0 6px 10px rgba(15, 23, 42, 0.16)`
                  : '0 2px 6px rgba(15, 23, 42, 0.08)',
              }}
              title={
                animal
                  ? isFogHidden
                    ? `神秘生态盲盒（${BIOME_LABELS[animal.biome]}）· 首位踩中翻牌揭晓并享 8 折`
                    : `${animal.name}（攻 ${animal.attack} / 防 ${tollInfo?.totalToll ?? animal.defense}${
                        tollInfo?.synergyActive ? ` 含生态+${tollInfo.synergyExtra}` : ''
                      }${tollInfo?.tollBoostActive ? ` 加成+${tollInfo.tollBoostExtra}` : ''}）${
                        owner
                          ? ` - 归属：${ownerTeamMeta ? `${ownerTeamMeta.shortName}·` : ''}${owner.name}${owner.jailTurnsLeft > 0 ? '（狱中服刑·免路费）' : ''}`
                          : ' - 无主'
                      }`
                    : displayNode.type === 'star' && displayNode.starColor
                      ? `${displayNode.name}：${STAR_LABELS[displayNode.starColor].desc}${
                          isHuntTemporaryStar ? '（暗夜狩猎季临时异变，换季后恢复原貌）' : ''
                        }`
                      : `${displayNode.name}（${BIOME_LABELS[displayNode.biome]}）${
                          isMonsoonTemporaryChance ? '（狂风季风季顺风奇遇格，换季后恢复原貌）' : ''
                        }`
              }
              className={`absolute flex cursor-pointer flex-col items-center justify-between rounded-2xl border-[2.5px] p-1.5 transition hover:z-20 hover:brightness-105 ${
                isOnPath || activeStepNodeId === node.id ? 'ring-4 ring-amber-400/90' : ''
              } ${
                activeStepNodeId === node.id ? 'z-20' : ''
              } ${
                isPingTarget
                  ? 'z-30 ring-4 ring-fuchsia-500 shadow-[0_0_24px_rgba(217,70,239,0.85)]'
                  : ''
              } ${scanRingCls} ${huntRingCls} ${
                isMonsoonTemporaryChance ? 'ring-2 ring-teal-400/85 shadow-[0_0_16px_rgba(20,184,166,0.35)]' : ''
              } ${
                displayNode.type === 'star' &&
                (displayNode.starColor === 'blue' || displayNode.starColor === 'yellow')
                  ? 'animate-pulse-ring'
                  : ''
              }`}
            >
              {/* 暗夜狩猎季：单格逐一变身时的冲击星芒环 + 全盘可见扩散波纹 */}
              {isMorphingStar && (
                <>
                  <div
                    className={`animate-hunt-radar pointer-events-none absolute -inset-4 z-25 rounded-3xl border-[4px] ${
                      displayNode.starColor === 'red'
                        ? 'border-rose-400/95 bg-rose-500/20 shadow-[0_0_40px_rgba(244,63,94,0.95)]'
                        : 'border-violet-400/95 bg-violet-500/25 shadow-[0_0_40px_rgba(139,92,246,0.95)]'
                    }`}
                  />
                  <div
                    className={`animate-hunt-star-morph pointer-events-none absolute -inset-2 z-30 rounded-3xl border-[3px] ${
                      displayNode.starColor === 'red'
                        ? 'border-rose-300 bg-rose-500/25 shadow-[0_0_32px_rgba(244,63,94,0.95)]'
                        : 'border-violet-300 bg-violet-500/30 shadow-[0_0_32px_rgba(139,92,246,0.95)]'
                    }`}
                  />
                  <div
                    className={`pointer-events-none absolute -top-9 left-1/2 z-40 -translate-x-1/2 rounded-full border border-white/80 px-2.5 py-0.5 text-xs font-black whitespace-nowrap text-white shadow-xl ${
                      displayNode.starColor === 'red' ? 'bg-rose-600' : 'bg-violet-700'
                    }`}
                  >
                    {displayNode.starColor === 'red'
                      ? `🔴 #${morphingOrder} 血月红星`
                      : `⚫ #${morphingOrder} 影袭黑星`}
                  </div>
                </>
              )}
              {/* 狂风季风季：单格逐一变身为顺风奇遇格时的青碧风旋环 + 扩散波纹 */}
              {isMorphingMonsoon && (
                <>
                  <div className="animate-hunt-radar pointer-events-none absolute -inset-4 z-25 rounded-3xl border-[4px] border-teal-300/95 bg-teal-400/20 shadow-[0_0_40px_rgba(20,184,166,0.95)]" />
                  <div className="animate-hunt-star-morph pointer-events-none absolute -inset-2 z-30 rounded-3xl border-[3px] border-emerald-200 bg-teal-400/25 shadow-[0_0_32px_rgba(20,184,166,0.95)]" />
                  <div className="pointer-events-none absolute -top-9 left-1/2 z-40 -translate-x-1/2 rounded-full border border-white/80 bg-teal-600 px-2.5 py-0.5 text-xs font-black whitespace-nowrap text-white shadow-xl">
                    🌊 #{morphingOrder} 顺风奇遇
                  </div>
                </>
              )}
              {/* 暗夜狩猎季 / 狂风季风季结束：全盘临时格同时整体恢复光波 */}
              {isRestoringTile && (
                <>
                  <div className="animate-hunt-radar pointer-events-none absolute -inset-4 z-25 rounded-3xl border-[4px] border-sky-300/90 bg-sky-300/15 shadow-[0_0_36px_rgba(56,189,248,0.9)]" />
                  <div className="animate-hunt-restore pointer-events-none absolute -inset-2 z-30 rounded-3xl border-[3px] border-sky-200 bg-sky-300/25 shadow-[0_0_28px_rgba(56,189,248,0.9)]" />
                  <div className="pointer-events-none absolute -top-8 left-1/2 z-40 -translate-x-1/2 rounded-full border border-white/80 bg-sky-600 px-2.5 py-0.5 text-xs font-black whitespace-nowrap text-white shadow-xl">
                    ✨ 恢复原貌
                  </div>
                </>
              )}
              {/* 暗夜狩猎季持续期间：临时星格角标提示 */}
              {isHuntTemporaryStar && (
                <div
                  title="暗夜狩猎季临时星格（换季后恢复原状）"
                  className="pointer-events-none absolute -top-1.5 -right-1.5 z-20 flex h-4 w-4 items-center justify-center rounded-full border border-violet-300 bg-indigo-950 text-[9px] shadow"
                >
                  🌙
                </div>
              )}
              {/* 狂风季风季持续期间：临时顺风奇遇格角标提示 */}
              {isMonsoonTemporaryChance && (
                <div
                  title="狂风季风季顺风奇遇格（换季后恢复原状）"
                  className="pointer-events-none absolute -top-1.5 -right-1.5 z-20 flex h-4 w-4 items-center justify-center rounded-full border border-teal-300 bg-teal-900 text-[9px] shadow"
                >
                  🌊
                </div>
              )}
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
              {/* 顶部归属旗帜（混战跟随所属玩家棋子颜色，固定组队模式下使用队伍颜色，加亮白边与未买格子形成强烈反差） */}
              {owner && (
                <div
                  className={`absolute -top-3.5 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/95 py-0.5 pl-0.5 pr-1.5 text-[9px] font-black whitespace-nowrap text-white shadow-md ${
                    owner.id === mySlotId ? 'ring-2 ring-amber-300/90' : ''
                  }`}
                  style={{
                    backgroundColor: territoryColor ?? owner.color,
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

              {node.type === 'animal' && animal && isFogHidden && (
                <>
                  <div className="flex w-full items-center justify-between px-0.5 text-[8.5px] leading-none font-black">
                    <span className="rounded bg-teal-600/90 px-1 py-[1px] text-white">首探8折</span>
                    <span className="text-slate-600">{BIOME_SHORT_LABELS[animal.biome]}</span>
                  </div>
                  <div className="flex items-center justify-center gap-1">
                    <span className="text-xl leading-none">{BIOME_ICONS[animal.biome]}</span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-xl border-2 border-dashed border-teal-500/70 bg-white/85 text-base font-black text-teal-700 shadow-inner">
                      ?
                    </span>
                  </div>
                  <div className="w-full truncate text-center text-[10px] leading-tight font-black text-teal-900">
                    神秘盲盒
                  </div>
                </>
              )}

              {node.type === 'animal' && animal && !isFogHidden && (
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

              {displayNode.type === 'chance' && (
                <>
                  <div className="text-[10px] font-bold text-violet-700">抽奖</div>
                  <div className="text-2xl leading-none">🎴</div>
                  <div className="w-full truncate text-center text-[10px] font-bold text-violet-900">
                    {displayNode.name}
                  </div>
                </>
              )}

              {displayNode.type === 'jail' && (
                <>
                  <div className="text-[10px] font-extrabold text-slate-700">
                    停{game.config.jailTurns ?? 3}回合
                  </div>
                  <div className="text-2xl leading-none">⛓️</div>
                  <div className="w-full truncate text-center text-[10px] font-black text-slate-900">
                    {displayNode.name}
                  </div>
                </>
              )}

              {displayNode.type === 'goto_jail' && (
                <>
                  <div className="text-[10px] font-extrabold text-rose-700">直接坐牢</div>
                  <div className="text-2xl leading-none">🚨</div>
                  <div className="w-full truncate text-center text-[10px] font-black text-rose-900">
                    {displayNode.name}
                  </div>
                </>
              )}

              {displayNode.type === 'trap_fly' && (
                <>
                  <div className="text-[10px] font-extrabold text-rose-700">箭头飞跃</div>
                  <div className="text-2xl leading-none">🌀</div>
                  <div className="w-full truncate text-center text-[10px] font-black text-rose-950">
                    {displayNode.name}
                  </div>
                </>
              )}

              {displayNode.type === 'kill_mount' && (
                <>
                  <div className="text-[10px] font-extrabold text-purple-800">死骑行兽</div>
                  <div className="text-2xl leading-none">💀</div>
                  <div className="w-full truncate text-center text-[10px] font-black text-purple-950">
                    {displayNode.name}
                  </div>
                </>
              )}

              {displayNode.type === 'boost' && (
                <>
                  <div className="text-[10px] font-extrabold text-teal-700">
                    +{displayNode.stepDelta ?? 2}步
                  </div>
                  <div className="text-2xl leading-none">🚀</div>
                  <div className="w-full truncate text-center text-[10px] font-bold text-teal-950">
                    {displayNode.name}
                  </div>
                </>
              )}

              {displayNode.type === 'slip' && (
                <>
                  <div className="text-[10px] font-extrabold text-orange-700">
                    {displayNode.stepDelta ?? -2}步
                  </div>
                  <div className="text-2xl leading-none">🕳️</div>
                  <div className="w-full truncate text-center text-[10px] font-bold text-orange-950">
                    {displayNode.name}
                  </div>
                </>
              )}

              {displayNode.type === 'loop_exit' && (
                <>
                  <div className="text-[10px] font-extrabold text-emerald-700">停步出圈</div>
                  <div className="text-2xl leading-none">🚪</div>
                  <div className="w-full truncate text-center text-[10px] font-black text-emerald-950">
                    {displayNode.name}
                  </div>
                </>
              )}

              {displayNode.type === 'cross_blank' && (
                <>
                  <div className="text-[9px] font-extrabold text-slate-500">无事件</div>
                  <div className="text-xl leading-none">➕</div>
                  <div className="w-full truncate text-center text-[9px] font-bold text-slate-700">
                    十字空地
                  </div>
                </>
              )}

              {displayNode.type === 'tax' && (() => {
                const delta = displayNode.cashDelta ?? 0;
                const isGain = delta >= 0;
                const isDiamond = displayNode.name.includes('钻石');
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
                      {isDiamond ? '钻石' : displayNode.name}
                    </div>
                  </>
                );
              })()}

              {displayNode.type === 'star' && displayNode.starColor && (
                <>
                  <div
                    className={`text-[9px] font-extrabold ${
                      displayNode.starColor === 'black' ? 'text-amber-300' : 'text-slate-700'
                    }`}
                  >
                    {STAR_STYLE[displayNode.starColor].text}
                  </div>
                  <div className="text-2xl leading-none">
                    {displayNode.starColor === 'red'
                      ? '🔴'
                      : displayNode.starColor === 'green'
                        ? '🟢'
                        : displayNode.starColor === 'blue'
                          ? '🔵'
                          : displayNode.starColor === 'yellow'
                            ? '🟡'
                            : '⚫'}
                  </div>
                  <div
                    className={`w-full truncate text-center text-[10px] font-bold ${
                      displayNode.starColor === 'black' ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {displayNode.starColor === 'red'
                      ? isHuntTemporaryStar
                        ? '血月·擂台'
                        : '动物擂台'
                      : displayNode.starColor === 'green'
                        ? '攻击+200'
                        : displayNode.starColor === 'blue'
                          ? '前家前1兽'
                          : displayNode.starColor === 'yellow'
                            ? '后家后1兽'
                            : isHuntTemporaryStar
                              ? '影袭·换乘'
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
          const teamMeta =
            game.config.teamMode === 'fixed_2v2' && p.teamId ? TEAM_META[p.teamId] : null;
          const bossRole =
            game.config.teamMode === 'boss_hunt' ? p.factionRole : undefined;
          const bossAllianceMeta =
            bossRole === 'alliance' ? getBossAllianceTeamMeta(p.teamId ?? game.config.bossAllianceTeamColor) : null;
          const pieceColor = teamMeta
            ? teamMeta.color
            : bossRole === 'boss'
              ? BOSS_FACTION_META.color
              : bossAllianceMeta
                ? bossAllianceMeta.color
                : p.color;
          const isBountyTarget = Boolean(
            game.config.bountyHunt &&
              game.bounty &&
              game.bounty.reward > 0 &&
              (game.config.teamMode === 'fixed_2v2'
                ? game.bounty.targetTeamId && p.teamId === game.bounty.targetTeamId
                : game.bounty.targetPlayerId === p.id)
          );
          const isBountySpotlight = Boolean(bountySpotlight?.playerIds.includes(p.id));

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
                    style={{ backgroundColor: pieceColor }}
                  />
                )}
                {activeEmote && (
                  <div
                    key={activeEmote.id}
                    className={`animate-bounce pointer-events-none absolute z-40 flex items-center gap-1 rounded-full border-2 border-amber-400 bg-white px-2.5 py-0.5 text-[11px] font-black whitespace-nowrap text-slate-900 shadow-lg ${
                      isBountyTarget ? '-top-14' : '-top-9'
                    }`}
                  >
                    <span className="text-sm">{activeEmote.emote}</span>
                    <span>{activeEmote.label}</span>
                  </div>
                )}
                {isBountyTarget && (
                  <div
                    title={`👑 悬赏通缉目标：赏金 ${game.bounty?.reward} 金币`}
                    className="pointer-events-none absolute -top-6 z-30 flex items-center gap-0.5 rounded-full border border-amber-300 bg-gradient-to-r from-rose-600 via-red-600 to-amber-500 px-1.5 py-[1px] text-[9px] leading-none font-black whitespace-nowrap text-white shadow-[0_2px_8px_rgba(225,29,72,0.7)]"
                  >
                    <span>🎯通缉</span>
                  </div>
                )}
                <div
                  style={{
                    borderColor: pieceColor,
                    ...(teamMeta
                      ? {
                          boxShadow: `0 0 0 2px #ffffff, 0 0 0 4.5px ${teamMeta.color}, 0 6px 12px rgba(15,23,42,0.35)`,
                        }
                      : {}),
                  }}
                  className={`relative flex h-9 w-9 items-center justify-center border-[3px] shadow-lg transition-transform duration-300 ${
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
                      : isBountySpotlight
                        ? 'scale-125'
                        : ''
                  }`}
                >
                  {isBountyTarget && (
                    <span
                      className={`animate-bounty-piece-pulse pointer-events-none absolute -inset-1.5 ${
                        p.isAI ? 'rounded-2xl' : 'rounded-full'
                      }`}
                    />
                  )}
                  {isBountySpotlight && (
                    <>
                      <span className="animate-bounty-radar-ping pointer-events-none absolute -inset-3 rounded-full border-2 border-rose-500" />
                      <span
                        className="animate-bounty-radar-ping pointer-events-none absolute -inset-3 rounded-full border-2 border-amber-400"
                        style={{ animationDelay: '0.45s' }}
                      />
                      <svg
                        viewBox="0 0 60 60"
                        className="animate-bounty-crosshair-spin pointer-events-none absolute -inset-3.5 h-[calc(100%+28px)] w-[calc(100%+28px)] text-rose-500 drop-shadow-[0_0_6px_rgba(225,29,72,0.9)]"
                      >
                        <circle
                          cx="30"
                          cy="30"
                          r="25"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeDasharray="6 5"
                        />
                        <line x1="30" y1="0" x2="30" y2="10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                        <line x1="30" y1="50" x2="30" y2="60" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                        <line x1="0" y1="30" x2="10" y2="30" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                        <line x1="50" y1="30" x2="60" y2="30" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                      </svg>
                    </>
                  )}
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
                {teamMeta && (
                  <span
                    className="relative z-10 -mt-1.5 inline-flex items-center justify-center rounded-full border-[1.5px] border-white px-1.5 py-[1px] text-[8.5px] leading-none font-black whitespace-nowrap shadow-md"
                    style={{
                      backgroundColor: teamMeta.color,
                      color: teamMeta.solidTextColor,
                    }}
                  >
                    {teamMeta.shortName}
                  </span>
                )}
                {!teamMeta && bossRole && (
                  <span
                    className="relative z-10 -mt-1.5 inline-flex items-center justify-center rounded-full border-[1.5px] border-white px-1.5 py-[1px] text-[8.5px] leading-none font-black whitespace-nowrap shadow-md"
                    style={{
                      backgroundColor:
                        bossRole === 'boss' ? BOSS_FACTION_META.color : (bossAllianceMeta?.color ?? '#2563EB'),
                      color:
                        bossRole === 'boss'
                          ? BOSS_FACTION_META.solidTextColor
                          : (bossAllianceMeta?.solidTextColor ?? '#FFFFFF'),
                    }}
                  >
                    {bossRole === 'boss' ? '👑魔王' : '🛡️勇者'}
                  </span>
                )}
                {is3D && (
                  <div
                    className={`${teamMeta || bossRole ? 'mt-0.5' : '-mt-1'} h-2 w-6 opacity-75 blur-[1px] ${p.isAI ? 'rounded-sm' : 'rounded-full'}`}
                    style={{ backgroundColor: pieceColor }}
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
            teamMode={game.config.teamMode}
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
          {activeMapNodes.map((n) => {
            const isMiniMorph = Boolean(morphingOrderMap[n.id]);
            const isMiniRestore = restoringNodeIds.has(n.id);
            const isMiniMonsoon =
              Boolean(monsoonMutMap.get(n.id)) && monsoonMutMap.get(n.id)!.order < monsoonRevealedCount;
            const showAsStar =
              n.type === 'star' && (!huntingMutMap.has(n.id) || huntingMutMap.get(n.id)!.order < huntRevealedCount);
            return (
              <circle
                key={n.id}
                cx={n.x}
                cy={n.y}
                r={isMiniMorph || isMiniRestore ? 54 : showAsStar || isMiniMonsoon ? 32 : n.type === 'jail' ? 28 : 16}
                fill={
                  isMiniRestore
                    ? '#38BDF8'
                    : isMiniMonsoon
                      ? '#14B8A6'
                      : n.type === 'start'
                        ? '#16A34A'
                        : n.type === 'fork'
                          ? '#D97706'
                          : n.type === 'jail'
                            ? '#334155'
                            : showAsStar
                              ? STAR_STYLE[n.starColor!].border
                              : '#94A3B8'
                }
                stroke={isMiniMorph || isMiniRestore ? '#FFFFFF' : n.type === 'jail' ? '#E2E8F0' : undefined}
                strokeWidth={isMiniMorph || isMiniRestore ? 14 : n.type === 'jail' ? 8 : undefined}
              />
            );
          })}
          {game.players
            .filter((p) => !p.bankrupt)
            .map((p) => {
              const n = activeNodeMap[visualPositions?.[p.id] ?? p.position];
              if (!n) return null;
              const miniTeamColor =
                game.config.teamMode === 'fixed_2v2' && p.teamId
                  ? TEAM_META[p.teamId].color
                  : game.config.teamMode === 'boss_hunt' && p.factionRole
                    ? p.factionRole === 'boss'
                      ? BOSS_FACTION_META.color
                      : getBossAllianceTeamMeta(p.teamId ?? game.config.bossAllianceTeamColor).color
                    : p.color;
              const isMiniBoss = game.config.teamMode === 'boss_hunt' && p.factionRole === 'boss';
              const isMiniBounty = Boolean(
                game.config.bountyHunt &&
                  game.bounty &&
                  game.bounty.reward > 0 &&
                  (game.config.teamMode === 'fixed_2v2'
                    ? game.bounty.targetTeamId && p.teamId === game.bounty.targetTeamId
                    : game.bounty.targetPlayerId === p.id)
              );
              return (
                <g key={p.id}>
                  {isMiniBounty && (
                    <circle
                      cx={n.x}
                      cy={n.y}
                      r="88"
                      fill="rgba(225,29,72,0.18)"
                      stroke="#E11D48"
                      strokeWidth="18"
                      className="animate-pulse"
                    />
                  )}
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={isMiniBoss ? '62' : '52'}
                    fill={miniTeamColor}
                    stroke={isMiniBoss ? '#FDE047' : '#FFFFFF'}
                    strokeWidth="16"
                  />
                </g>
              );
            })}
        </svg>
      </div>

      {/* 暗夜狩猎季星格异变 / 狂风季风季顺风奇遇 / 季末还原全景仪式进度浮条（动态避让目标半区，先滑开再放特效） */}
      {huntProgressInfo && (
        <div
          className="pointer-events-none absolute inset-x-2 z-30 flex justify-center transition-[top,transform] duration-300 ease-out"
          style={{
            top: huntProgressInfo.dockPos === 'top' ? '8px' : 'calc(100% - 8px)',
            transform: huntProgressInfo.dockPos === 'top' ? 'translateY(0)' : 'translateY(-100%)',
          }}
        >
          <div
            className={`flex max-w-[94vw] flex-col items-center gap-1 rounded-2xl border-2 px-3 py-1.5 text-center text-white shadow-2xl backdrop-blur-md sm:px-4 sm:py-2 ${
              huntProgressInfo.mode === 'restoring'
                ? 'border-sky-300/90 bg-slate-900/90'
                : huntProgressInfo.seasonKind === 'monsoon'
                  ? 'border-teal-300/90 bg-teal-950/92'
                  : 'border-violet-400/90 bg-indigo-950/92'
            }`}
          >
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-black sm:text-sm">
              <span>
                {huntProgressInfo.mode === 'restoring'
                  ? '✨'
                  : huntProgressInfo.seasonKind === 'monsoon'
                    ? '🌊'
                    : '🌙'}
              </span>
              {huntProgressInfo.mode === 'restoring' ? (
                <span>
                  {huntProgressInfo.seasonKind === 'monsoon'
                    ? `风散云收 · ${huntProgressInfo.total} 处顺风奇遇格正在统一恢复原貌`
                    : `暗夜退散 · ${huntProgressInfo.total} 处临时星格正在统一恢复原貌`}
                </span>
              ) : huntProgressInfo.nextOrder ? (
                <span>
                  正在让出视野 · 准备点亮第{' '}
                  <span className="text-amber-300">#{huntProgressInfo.nextOrder}</span> 格...
                </span>
              ) : huntProgressInfo.current === 0 ? (
                <span>
                  {huntProgressInfo.seasonKind === 'monsoon'
                    ? `狂风季风季降临 · 正在凝聚 ${huntProgressInfo.total} 处顺风奇遇...`
                    : `暗夜狩猎季降临 · 正在凝聚 ${huntProgressInfo.total} 处星格异变...`}
                </span>
              ) : huntProgressInfo.seasonKind === 'monsoon' ? (
                <span>
                  顺风奇遇异变 ({huntProgressInfo.current}/{huntProgressInfo.total})：
                  {huntProgressInfo.tileName ? `【${huntProgressInfo.tileName}】→ ` : ''}
                  <span className="text-teal-200">🎴 顺风奇遇 · 狂风</span>
                </span>
              ) : (
                <span>
                  星格异变 ({huntProgressInfo.current}/{huntProgressInfo.total})：
                  {huntProgressInfo.tileName ? `【${huntProgressInfo.tileName}】→ ` : ''}
                  <span
                    className={
                      huntProgressInfo.starColor === 'red' ? 'text-rose-300' : 'text-violet-300'
                    }
                  >
                    {huntProgressInfo.starColor === 'red' ? '🔴 血月红星' : '⚫ 影袭黑星'}
                  </span>
                </span>
              )}
            </div>
            {huntProgressInfo.mode === 'morphing' && huntProgressInfo.orderColors && (
              <div className="flex items-center gap-1.5">
                {huntProgressInfo.orderColors.map((col, idx) => {
                  const lit = idx < huntProgressInfo.current;
                  const active = idx === huntProgressInfo.current - 1;
                  return (
                    <span
                      key={idx}
                      className={`flex h-4 w-4 items-center justify-center rounded-full border text-[9px] font-black transition-all duration-300 ${
                        lit
                          ? col === 'red'
                            ? 'scale-110 border-rose-200 bg-rose-500 text-white shadow-[0_0_8px_rgba(244,63,94,0.9)]'
                            : col === 'monsoon'
                              ? 'scale-110 border-teal-200 bg-teal-500 text-white shadow-[0_0_8px_rgba(20,184,166,0.9)]'
                              : 'scale-110 border-violet-200 bg-violet-700 text-white shadow-[0_0_8px_rgba(139,92,246,0.9)]'
                          : 'border-white/30 bg-white/10 text-white/40'
                      } ${active ? 'ring-2 ring-amber-300' : ''}`}
                    >
                      {idx + 1}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 左下角常驻迷你天气实时铭牌（暗夜全景变身/还原过场期间暂时淡出，不遮挡手机端左下角格子） */}
      {activeWeatherMeta && activeWeatherTheme && game.ecoWeather && (
        <button
          type="button"
          onClick={onOpenWeatherModal}
          title="点击查看完整 5 大生态天气规则与图鉴"
          className={`absolute bottom-2 left-2 z-20 flex max-w-[calc(100%-9.5rem)] items-center gap-1.5 rounded-xl border px-2 py-1 text-left shadow-md backdrop-blur-md transition duration-300 hover:scale-[1.02] active:scale-95 sm:bottom-3 sm:left-3 sm:max-w-xs sm:rounded-2xl sm:px-2.5 sm:py-1.5 ${
            huntCinematicPhase !== null
              ? 'pointer-events-none opacity-0'
              : 'pointer-events-auto opacity-100'
          } ${activeWeatherTheme.miniPillCls}`}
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
