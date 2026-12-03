import type { AnimalTag, EcoWeatherId } from '../types.js';

/** 生态天气每 5 轮自动切换一次 */
export const ECO_WEATHER_SWITCH_INTERVAL = 5;
/** 单个动物由生态天气带来的过路费最大正加成（严格封顶 +150 金币，不参与暴击印连乘） */
export const ECO_WEATHER_TOLL_CAP = 150;
/** 暴雪季大步数受阻阈值：仅原骰点 >= 5 时受风雪阻滞 -1 步 */
export const BLIZZARD_SLOW_DICE_THRESHOLD = 5;
/** 丰收祭买兽折扣率 */
export const HARVEST_DISCOUNT_RATE = 0.85;
/** 丰收祭过起点持有 >=2 只草/杂食动物额外补贴 */
export const HARVEST_PASS_START_BONUS = 200;

export interface EcoWeatherDef {
  id: EcoWeatherId;
  name: string;
  emoji: string;
  shortTag: string;
  summary: string;
  effects: string[];
  /** 本季受益/活跃标签 */
  benefitedTags: AnimalTag[];
  /** 本季受压制标签（可选） */
  suppressedTags: AnimalTag[];
  /** 前端主题配色类名 */
  badgeClass: string;
  boardGlowClass: string;
  panelBgClass: string;
}

export const ECO_WEATHER_LIST: EcoWeatherDef[] = [
  {
    id: 'blizzard',
    name: '极地暴雪季',
    emoji: '❄️',
    shortTag: '暴雪季',
    summary: '极地与巨型兽占优；珍稀兽免疫寒潮；其余骑行投出 ≥5 点时 -1 步',
    effects: [
      '骑行【极地】动物：移动步数 +1 步',
      '【极地 / 巨型】领地：过路费 +20%（单只封顶 +150）且决斗战力 +100',
      '【珍稀】动物：免疫寒流减速与不利天气效果',
      '非【极地 / 珍稀】骑行：掷出 5 点及以上时受风雪阻滞 -1 步（保底 1 步）',
    ],
    benefitedTags: ['polar', 'giant', 'endangered'],
    suppressedTags: [],
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-300',
    boardGlowClass: 'ring-4 ring-sky-300/45 shadow-[0_0_32px_rgba(56,189,248,0.22)]',
    panelBgClass: 'from-sky-50 via-cyan-50/70 to-white border-sky-300',
  },
  {
    id: 'drought',
    name: '烈日旱季',
    emoji: '☀️',
    shortTag: '烈日季',
    summary: '沙漠与有毒生物狂暴增收；水生动物缺水减免 20% 过路费',
    effects: [
      '【沙漠 / 有毒】领地：过路费 +20%（单只封顶 +150）且决斗战力 +120',
      '【会游水】非旱毒领地：受烈日缺水影响，过路费 -20%',
    ],
    benefitedTags: ['desert', 'venom'],
    suppressedTags: ['swim'],
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    boardGlowClass: 'ring-4 ring-amber-400/45 shadow-[0_0_32px_rgba(251,191,36,0.22)]',
    panelBgClass: 'from-amber-50 via-orange-50/70 to-white border-amber-300',
  },
  {
    id: 'harvest',
    name: '金秋丰收祭',
    emoji: '🌾',
    shortTag: '丰收祭',
    summary: '草食 / 杂食 / 十二生肖买兽享 85 折；过起点领 +200 丰收补贴',
    effects: [
      '购买【草食 / 杂食 / 十二生肖】动物：享受 85 折丰收优惠（不影响资产原值）',
      '经过或停在自家起点：若持有 ≥2 只草食或杂食动物，额外领 +200 金币',
      '本季不额外提高过路费，专注低成本抢地扩张',
    ],
    benefitedTags: ['herbivore', 'omnivore', 'zodiac'],
    suppressedTags: [],
    badgeClass: 'bg-yellow-100 text-yellow-900 border-yellow-400',
    boardGlowClass: 'ring-4 ring-yellow-400/45 shadow-[0_0_32px_rgba(234,179,8,0.24)]',
    panelBgClass: 'from-yellow-50 via-amber-50/70 to-white border-yellow-300',
  },
  {
    id: 'monsoon',
    name: '狂风季风季',
    emoji: '🌊',
    shortTag: '季风季',
    summary: '飞翔 / 疾速骑行加速 +1 步；水生领地潮汐过路费 +20%（封顶 +150）',
    effects: [
      '骑行【会飞翔 / 疾速】动物：借季风之力移动 +1 步',
      '【会游水】领地：潮汐增防，过路费 +20%（单只封顶 +150）',
    ],
    benefitedTags: ['fly', 'fast', 'swim'],
    suppressedTags: [],
    badgeClass: 'bg-teal-100 text-teal-900 border-teal-300',
    boardGlowClass: 'ring-4 ring-teal-400/45 shadow-[0_0_32px_rgba(20,184,166,0.22)]',
    panelBgClass: 'from-teal-50 via-emerald-50/70 to-white border-teal-300',
  },
  {
    id: 'night_hunt',
    name: '暗夜狩猎季',
    emoji: '🌙',
    shortTag: '狩猎季',
    summary: '全图临时+5红星/+2黑星，红黑星抽卡大幅提升；肉食/夜行/斗兽棋决斗+130，爬树迎战+100',
    effects: [
      '全图非动物奇遇/奖惩格中随机异变 5 格红星 + 2 格黑星（季末统一恢复原貌）',
      '抽奖池红星卡 ×3.5 倍、黑星卡 ×2.5 倍、互换/降攻/战帖战斗卡 ×1.5 倍',
      '【肉食 / 夜行 / 斗兽棋】出战：红星/战帖决斗攻击 +130',
      '【会爬树】被挑战迎战：受他人发起决斗挑战时，攻击力额外 +100（不加过路费）',
    ],
    benefitedTags: ['carnivore', 'nocturnal', 'douShouQi', 'climb'],
    suppressedTags: [],
    badgeClass: 'bg-violet-100 text-violet-900 border-violet-300',
    boardGlowClass: 'ring-4 ring-violet-400/45 shadow-[0_0_32px_rgba(139,92,246,0.24)]',
    panelBgClass: 'from-violet-50 via-indigo-50/70 to-white border-violet-300',
  },
];

export const ECO_WEATHER_META: Record<EcoWeatherId, EcoWeatherDef> = Object.fromEntries(
  ECO_WEATHER_LIST.map((w) => [w.id, w])
) as Record<EcoWeatherId, EcoWeatherDef>;

/** 获取固定顺序轮换下的下一个季节（暴雪 → 烈日 → 丰收 → 季风 → 狩猎 → 循环） */
export function getSequentialNextEcoWeatherId(currentId?: EcoWeatherId | null): EcoWeatherId {
  if (!currentId) return ECO_WEATHER_LIST[0].id;
  const idx = ECO_WEATHER_LIST.findIndex((w) => w.id === currentId);
  if (idx === -1) return ECO_WEATHER_LIST[0].id;
  return ECO_WEATHER_LIST[(idx + 1) % ECO_WEATHER_LIST.length].id;
}

export function pickNextEcoWeatherId(
  currentId?: EcoWeatherId | null,
  rng: () => number = Math.random,
  randomOrder = true
): EcoWeatherId {
  if (!randomOrder) {
    return getSequentialNextEcoWeatherId(currentId);
  }
  const candidates = currentId
    ? ECO_WEATHER_LIST.filter((w) => w.id !== currentId)
    : ECO_WEATHER_LIST;
  const idx = Math.min(candidates.length - 1, Math.floor(rng() * candidates.length));
  return candidates[idx].id;
}

/** 计算天气对单只动物过路费的增减额（正值严格封顶 +150 金币） */
export function calcWeatherTollAdjust(
  baseDefense: number,
  animalTags: AnimalTag[],
  weatherId?: EcoWeatherId | null
): number {
  if (!weatherId || baseDefense <= 0) return 0;
  if (weatherId === 'blizzard') {
    if (animalTags.includes('polar') || animalTags.includes('giant')) {
      return Math.min(ECO_WEATHER_TOLL_CAP, Math.round(baseDefense * 0.2));
    }
    return 0;
  }
  if (weatherId === 'drought') {
    if (animalTags.includes('desert') || animalTags.includes('venom')) {
      return Math.min(ECO_WEATHER_TOLL_CAP, Math.round(baseDefense * 0.2));
    }
    if (animalTags.includes('swim') && !animalTags.includes('endangered')) {
      return -Math.round(baseDefense * 0.2);
    }
    return 0;
  }
  if (weatherId === 'monsoon') {
    if (animalTags.includes('swim')) {
      return Math.min(ECO_WEATHER_TOLL_CAP, Math.round(baseDefense * 0.2));
    }
    return 0;
  }
  return 0;
}

/** 计算丰收祭购买草食/杂食/十二生肖动物的 85 折优惠价格 */
export function calcWeatherBuyDiscountPrice(
  basePrice: number,
  animalTags: AnimalTag[],
  weatherId?: EcoWeatherId | null
): { finalPrice: number; discountSaved: number; discountLabel?: string } {
  if (
    weatherId === 'harvest' &&
    (animalTags.includes('herbivore') ||
      animalTags.includes('omnivore') ||
      animalTags.includes('zodiac'))
  ) {
    const finalPrice = Math.max(10, Math.round(basePrice * HARVEST_DISCOUNT_RATE));
    return {
      finalPrice,
      discountSaved: Math.max(0, basePrice - finalPrice),
      discountLabel: '🌾 丰收祭 85 折',
    };
  }
  return { finalPrice: basePrice, discountSaved: 0 };
}

/** 计算当前骑行动物在生态天气下的移动步数修正（含原骰点数触发的风雪阻滞判断） */
export function calcWeatherMoveDelta(
  ridingTags: AnimalTag[],
  rawDiceValue: number,
  weatherId?: EcoWeatherId | null
): { delta: number; reason: string | null } {
  if (!weatherId) return { delta: 0, reason: null };
  if (weatherId === 'blizzard') {
    if (ridingTags.includes('polar')) {
      return { delta: 1, reason: '❄️ 暴雪极地冲锋 +1步' };
    }
    if (ridingTags.includes('endangered')) {
      return { delta: 0, reason: null };
    }
    if (rawDiceValue >= BLIZZARD_SLOW_DICE_THRESHOLD) {
      return { delta: -1, reason: '❄️ 暴雪寒流阻滞 -1步' };
    }
    return { delta: 0, reason: null };
  }
  if (weatherId === 'monsoon') {
    if (ridingTags.includes('fly') || ridingTags.includes('fast')) {
      return { delta: 1, reason: '🌊 狂风顺风加速 +1步' };
    }
    return { delta: 0, reason: null };
  }
  return { delta: 0, reason: null };
}

/** 拆分计算动物在红星/战帖决斗中的天气战力加成（区分普通天气加攻与“会爬树被挑战迎战+100”） */
export function getWeatherDuelBonusBreakdown(
  animalTags: AnimalTag[],
  role: 'attacker' | 'defender',
  weatherId?: EcoWeatherId | null
): { totalBonus: number; baseTagBonus: number; climbDefendBonus: number } {
  if (!weatherId) {
    return { totalBonus: 0, baseTagBonus: 0, climbDefendBonus: 0 };
  }
  if (weatherId === 'blizzard') {
    const baseTagBonus = animalTags.includes('polar') || animalTags.includes('giant') ? 100 : 0;
    return { totalBonus: baseTagBonus, baseTagBonus, climbDefendBonus: 0 };
  }
  if (weatherId === 'drought') {
    const baseTagBonus = animalTags.includes('desert') || animalTags.includes('venom') ? 120 : 0;
    return { totalBonus: baseTagBonus, baseTagBonus, climbDefendBonus: 0 };
  }
  if (weatherId === 'night_hunt') {
    const baseTagBonus =
      animalTags.includes('carnivore') ||
      animalTags.includes('nocturnal') ||
      animalTags.includes('douShouQi')
        ? 130
        : 0;
    const climbDefendBonus = role === 'defender' && animalTags.includes('climb') ? 100 : 0;
    return {
      totalBonus: baseTagBonus + climbDefendBonus,
      baseTagBonus,
      climbDefendBonus,
    };
  }
  return { totalBonus: 0, baseTagBonus: 0, climbDefendBonus: 0 };
}

/** 计算动物在红星/战帖决斗中的天气战力加成（同一只动物同一属性仅加一次，爬树被挑战迎战可叠加） */
export function calcWeatherDuelPowerBonus(
  animalTags: AnimalTag[],
  role: 'attacker' | 'defender',
  weatherId?: EcoWeatherId | null
): number {
  return getWeatherDuelBonusBreakdown(animalTags, role, weatherId).totalBonus;
}

/** 计算金秋丰收祭经过/停靠起点时的草/杂食动物持有补贴 */
export function calcWeatherPassStartBonus(
  ownedAnimalTagsList: AnimalTag[][],
  weatherId?: EcoWeatherId | null
): number {
  if (weatherId !== 'harvest') return 0;
  const count = ownedAnimalTagsList.filter(
    (tags) => tags.includes('herbivore') || tags.includes('omnivore')
  ).length;
  return count >= 2 ? HARVEST_PASS_START_BONUS : 0;
}
