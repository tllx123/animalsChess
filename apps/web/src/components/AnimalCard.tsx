import {
  BIOME_ICONS,
  BIOME_LABELS,
  BIOME_SHORT_LABELS,
  CATEGORY_LABELS,
  RARITY_LABELS,
  TAG_LABELS,
  getAnimalDef,
  type BiomeType,
  type RarityType,
} from '@animal-monopoly/shared';
import { Shield, Swords } from 'lucide-react';
import { AnimalAvatar } from './AnimalAvatar';

const RARITY_STYLES: Record<RarityType, string> = {
  common: 'border-slate-300 bg-white',
  rare: 'border-sky-400 bg-gradient-to-br from-white to-sky-50',
  epic: 'border-purple-400 bg-gradient-to-br from-white to-purple-50',
  legendary: 'border-amber-400 bg-gradient-to-br from-amber-50 via-white to-orange-50 shadow-amber-200/60',
};

const RARITY_BADGE: Record<RarityType, string> = {
  common: 'bg-slate-100 text-slate-600',
  rare: 'bg-sky-100 text-sky-700',
  epic: 'bg-purple-100 text-purple-700',
  legendary: 'bg-amber-100 text-amber-800',
};

const BIOME_GRADIENT: Record<BiomeType, string> = {
  forest: 'from-emerald-500/15 to-green-600/5 text-emerald-800',
  savanna: 'from-amber-500/15 to-yellow-600/5 text-amber-800',
  ocean: 'from-cyan-500/15 to-blue-600/5 text-cyan-900',
  polar: 'from-sky-300/25 to-indigo-400/10 text-sky-900',
  mountain: 'from-stone-500/15 to-slate-600/5 text-stone-800',
  wetland: 'from-teal-500/15 to-emerald-600/5 text-teal-900',
};

interface AnimalCardProps {
  animalId: string;
  bonusAttack?: number;
  tempAttackBoost?: number;
  weatherAttackExtra?: number;
  weatherAttackDefendExtra?: number;
  effectiveDefense?: number;
  synergyExtra?: number;
  tollBoostExtra?: number;
  weatherExtra?: number;
  weatherLabel?: string;
  tollMultiplier?: number;
  isRiding?: boolean;
  compact?: boolean;
  showBiomeBadge?: boolean;
  ownerBadge?: { name: string; color: string };
  onClick?: () => void;
  selected?: boolean;
}

interface StatReasonBadge {
  key: string;
  label: string;
  delta: number;
  badgeClass: string;
  /** true 表示仅触发条件（如仅防守迎战时额外加攻），不计入常规主动总攻 */
  conditional?: boolean;
}

/** 汇总攻击力从基础攻到当前实战战力的各项增减因素，用于卡片清晰展示 */
function buildAttackReasons(params: {
  bonusAttack: number;
  tempAttackBoost: number;
  weatherAttackExtra: number;
  weatherAttackDefendExtra: number;
  weatherLabel?: string;
}): StatReasonBadge[] {
  const {
    bonusAttack,
    tempAttackBoost,
    weatherAttackExtra,
    weatherAttackDefendExtra,
    weatherLabel,
  } = params;
  const reasons: StatReasonBadge[] = [];
  if (bonusAttack !== 0) {
    reasons.push({
      key: 'bonus',
      label: '🌟永久强化',
      delta: bonusAttack,
      badgeClass:
        bonusAttack > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800',
    });
  }
  if (tempAttackBoost !== 0) {
    reasons.push({
      key: 'potion',
      label: tempAttackBoost > 0 ? '🧪战力增益' : '⚖️职业修正',
      delta: tempAttackBoost,
      badgeClass:
        tempAttackBoost > 0
          ? 'bg-rose-100 text-rose-800'
          : 'bg-amber-100 text-amber-800',
    });
  }
  if (weatherAttackExtra !== 0) {
    reasons.push({
      key: 'weatherAtk',
      label: weatherLabel || '生态天气',
      delta: weatherAttackExtra,
      badgeClass:
        weatherAttackExtra > 0
          ? 'bg-violet-100 text-violet-800'
          : 'bg-amber-100 text-amber-800',
    });
  }
  if (weatherAttackDefendExtra > 0) {
    reasons.push({
      key: 'weatherDef',
      label: `${weatherLabel || '生态天气'}迎战`,
      delta: weatherAttackDefendExtra,
      badgeClass: 'bg-indigo-100 text-indigo-800',
      conditional: true,
    });
  }
  return reasons;
}

/** 汇总过路费从基础防值到当前实收的各项增减原因，用于卡片清晰展示 */
function buildTollReasons(params: {
  baseDefense: number;
  shownDefense: number;
  synergyExtra: number;
  tollBoostExtra: number;
  weatherExtra: number;
  weatherLabel?: string;
  tollMultiplier?: number;
}): StatReasonBadge[] {
  const {
    baseDefense,
    shownDefense,
    synergyExtra,
    tollBoostExtra,
    weatherExtra,
    weatherLabel,
    tollMultiplier,
  } = params;
  if (
    shownDefense === baseDefense &&
    synergyExtra === 0 &&
    tollBoostExtra === 0 &&
    weatherExtra === 0
  ) {
    return [];
  }

  const reasons: StatReasonBadge[] = [];
  const knownAfterMult = shownDefense - synergyExtra - tollBoostExtra - weatherExtra;
  const multDelta = knownAfterMult - baseDefense;
  if (multDelta !== 0) {
    reasons.push({
      key: 'mult',
      label: tollMultiplier && tollMultiplier !== 1 ? `房规${tollMultiplier}x` : '房规调整',
      delta: multDelta,
      badgeClass: 'bg-indigo-100 text-indigo-800',
    });
  }
  if (synergyExtra !== 0) {
    reasons.push({
      key: 'synergy',
      label: '🌿生态羁绊',
      delta: synergyExtra,
      badgeClass: 'bg-teal-100 text-teal-800',
    });
  }
  if (tollBoostExtra !== 0) {
    reasons.push({
      key: 'boost',
      label: '⚡暴击印',
      delta: tollBoostExtra,
      badgeClass: 'bg-amber-100 text-amber-800',
    });
  }
  if (weatherExtra !== 0) {
    reasons.push({
      key: 'weather',
      label: weatherLabel || '生态天气',
      delta: weatherExtra,
      badgeClass:
        weatherExtra > 0 ? 'bg-sky-100 text-sky-800' : 'bg-emerald-100 text-emerald-800',
    });
  }
  return reasons;
}

function formatSignedDelta(delta: number): string {
  return delta > 0 ? `+${delta}` : `${delta}`;
}

export function AnimalCard({
  animalId,
  bonusAttack = 0,
  tempAttackBoost = 0,
  weatherAttackExtra = 0,
  weatherAttackDefendExtra = 0,
  effectiveDefense,
  synergyExtra = 0,
  tollBoostExtra = 0,
  weatherExtra = 0,
  weatherLabel,
  tollMultiplier,
  isRiding = false,
  compact = false,
  showBiomeBadge = false,
  ownerBadge,
  onClick,
  selected = false,
}: AnimalCardProps) {
  const animal = getAnimalDef(animalId);
  const totalAttack = Math.max(
    0,
    animal.attack + bonusAttack + tempAttackBoost + weatherAttackExtra
  );
  const netAttackDelta = totalAttack - animal.attack;
  const attackReasons = buildAttackReasons({
    bonusAttack,
    tempAttackBoost,
    weatherAttackExtra,
    weatherAttackDefendExtra,
    weatherLabel,
  });
  const shownDefense = effectiveDefense ?? animal.defense;
  const tollReasons = buildTollReasons({
    baseDefense: animal.defense,
    shownDefense,
    synergyExtra,
    tollBoostExtra,
    weatherExtra,
    weatherLabel,
    tollMultiplier,
  });

  if (compact) {
    return (
      <div
        onClick={onClick}
        className={`relative flex items-center gap-2.5 rounded-xl border-2 p-2.5 transition-all ${
          RARITY_STYLES[animal.rarity]
        } ${onClick ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md' : ''} ${
          selected ? 'ring-2 ring-amber-500 ring-offset-2' : ''
        }`}
      >
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br p-1 ${
            BIOME_GRADIENT[animal.biome]
          }`}
        >
          <AnimalAvatar animalId={animal.id} className="h-10 w-10" emojiClassName="text-2xl" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-bold text-slate-900">{animal.name}</span>
            {showBiomeBadge && (
              <span className="shrink-0 rounded-md bg-teal-100 px-1.5 py-0.5 text-[10px] font-extrabold text-teal-900">
                {BIOME_ICONS[animal.biome]} {BIOME_SHORT_LABELS[animal.biome]}
              </span>
            )}
            {isRiding && (
              <span className="shrink-0 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                骑行中
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold">
            <span className="inline-flex flex-wrap items-center gap-1 text-rose-600">
              <Swords className="h-3.5 w-3.5 shrink-0" />
              <span className="font-extrabold">{totalAttack}</span>
              {attackReasons.length > 0 && (
                <span className="text-[10px] font-bold text-slate-500">
                  (原{animal.attack}
                  {netAttackDelta !== 0 ? ` 净${formatSignedDelta(netAttackDelta)}` : ''})
                </span>
              )}
            </span>
            <span className="inline-flex flex-wrap items-center gap-1 text-sky-700">
              <Shield className="h-3.5 w-3.5 shrink-0" />
              <span className="font-extrabold">{shownDefense}</span>
              {tollReasons.length > 0 && (
                <span className="text-[10px] font-bold text-slate-500">
                  (原{animal.defense}{' '}
                  {tollReasons.map((r) => `${r.label}${formatSignedDelta(r.delta)}`).join(' · ')})
                </span>
              )}
            </span>
          </div>
          {attackReasons.length > 0 && (
            <div className="mt-1 flex flex-wrap items-center gap-1">
              {attackReasons.map((r) => (
                <span
                  key={r.key}
                  className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-extrabold ${r.badgeClass}`}
                >
                  {r.label} {formatSignedDelta(r.delta)}
                </span>
              ))}
            </div>
          )}
          <div className="mt-1 flex flex-wrap gap-1">
            {animal.tags.map((t) => (
              <span
                key={t}
                className="rounded bg-amber-100/80 px-1 py-0.5 text-[10px] font-semibold text-amber-900"
              >
                {TAG_LABELS[t]}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className={`relative flex flex-col justify-between rounded-2xl border-2 p-4 shadow-sm transition-all ${
        RARITY_STYLES[animal.rarity]
      } ${onClick ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md' : ''} ${
        selected ? 'ring-2 ring-amber-500 ring-offset-2' : ''
      }`}
    >
      <div>
        {/* 头部生态与稀有度 */}
        <div className="flex items-center justify-between gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              showBiomeBadge
                ? 'bg-teal-100 font-extrabold text-teal-900 ring-1 ring-teal-300'
                : 'bg-slate-900/5 text-slate-600'
            }`}
          >
            {showBiomeBadge ? `${BIOME_ICONS[animal.biome]} ` : ''}
            {BIOME_LABELS[animal.biome]} · {CATEGORY_LABELS[animal.category]}
          </span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${RARITY_BADGE[animal.rarity]}`}>
            {RARITY_LABELS[animal.rarity]}
          </span>
        </div>

        {/* 动物徽章主视觉 */}
        <div
          className={`mt-3 flex items-center gap-3 rounded-2xl bg-gradient-to-br p-3 ${
            BIOME_GRADIENT[animal.biome]
          }`}
        >
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/85 p-1.5 shadow-inner">
            <AnimalAvatar animalId={animal.id} className="h-13 w-13" emojiClassName="text-4xl" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-lg font-extrabold text-slate-900">{animal.name}</h3>
              {isRiding && (
                <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
                  骑行中
                </span>
              )}
            </div>
            <p className="truncate text-xs font-medium opacity-75">{animal.englishName}</p>
            {ownerBadge && (
              <span
                className="mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                style={{ backgroundColor: ownerBadge.color }}
              >
                归属：{ownerBadge.name}
              </span>
            )}
          </div>
        </div>

        {/* 简介 */}
        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-600">{animal.description}</p>

        {/* 标签 */}
        <div className="mt-2.5 flex flex-wrap gap-1">
          {animal.tags.map((t) => (
            <span
              key={t}
              className="rounded-md bg-amber-100/80 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900"
            >
              {TAG_LABELS[t]}
            </span>
          ))}
        </div>
      </div>

      {/* 攻防底部数值栏 */}
      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200/70 pt-3">
        <div className="flex items-center justify-between rounded-xl bg-rose-50 px-2.5 py-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700">
            <Swords className="h-3.5 w-3.5" /> 攻 / 买价
          </span>
          <span className="text-sm font-extrabold text-rose-700">
            {totalAttack}
            {netAttackDelta !== 0 && (
              <span
                className={`ml-0.5 text-[10px] ${
                  netAttackDelta > 0 ? 'text-emerald-600' : 'text-rose-500'
                }`}
              >
                {formatSignedDelta(netAttackDelta)}
              </span>
            )}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-sky-50 px-2.5 py-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700">
            <Shield className="h-3.5 w-3.5" /> 防 / 过路
          </span>
          <span className="text-sm font-extrabold text-sky-700">{shownDefense}</span>
        </div>
      </div>

      {attackReasons.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-rose-200/80 bg-rose-50/75 px-2.5 py-1.5 text-[11px] text-slate-700">
          <span className="font-bold text-slate-500">原攻/买价 {animal.attack}</span>
          {attackReasons.map((r) => (
            <span
              key={r.key}
              className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${r.badgeClass}`}
            >
              {r.label} {formatSignedDelta(r.delta)}
            </span>
          ))}
          <span className="font-extrabold text-rose-700">→ 实战 {totalAttack}</span>
        </div>
      )}

      {tollReasons.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-sky-200/80 bg-sky-50/75 px-2.5 py-1.5 text-[11px] text-slate-700">
          <span className="font-bold text-slate-500">原过路 {animal.defense}</span>
          {tollReasons.map((r) => (
            <span
              key={r.key}
              className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${r.badgeClass}`}
            >
              {r.label} {formatSignedDelta(r.delta)}
            </span>
          ))}
          <span className="font-extrabold text-sky-700">→ {shownDefense}</span>
        </div>
      )}
    </div>
  );
}
