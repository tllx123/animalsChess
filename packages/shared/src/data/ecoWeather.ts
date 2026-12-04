import type { AnimalTag, EcoWeatherId } from '../types.js';

/** 生态天气每 5 轮自动切换一次 */
export const ECO_WEATHER_SWITCH_INTERVAL = 5;
/** 单个动物由生态天气带来的过路费最大正加成（严格封顶 +150 金币，不参与暴击印连乘） */
export const ECO_WEATHER_TOLL_CAP = 150;
/** 暴雪季大步数受阻阈值：仅原骰点 >= 5 时触发深雪限速 */
export const BLIZZARD_SLOW_DICE_THRESHOLD = 5;
/** 暴雪季深雪限速上限：普通投骰步数封顶为 4 步 */
export const BLIZZARD_CAP_STEPS = 4;
/** 暴雪季骑行【极地】动物踩中他人领地过路费减免比例 */
export const BLIZZARD_POLAR_TOLL_DISCOUNT_RATE = 0.15;
/** 丰收祭买兽折扣率 */
export const HARVEST_DISCOUNT_RATE = 0.85;
/** 丰收祭过起点持有 >=2 只草/杂食动物额外补贴 */
export const HARVEST_PASS_START_BONUS = 200;
/** 丰收祭草食/杂食/十二生肖动物被踩中收费时银行额外给主人补贴 */
export const HARVEST_TOLL_SUBSIDY = 50;
/** 狂风季风季奇遇抽取策略卡目标占比（35%，较常态约 11% 净提升 +24%） */
export const MONSOON_STRATEGY_CARD_SHARE = 0.35;
/** 狂风季风季骑行【飞翔/疾速】摸牌顺风赏金（未开策略卡模式时为过起点/踩奇遇赏金） */
export const MONSOON_DRAW_BONUS = 80;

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
    summary: '极地破冰免阻且路费-15%；极地/巨型+20%租/+120战力；其余普通掷骰封顶4步',
    effects: [
      '【极地 / 巨型】领地：过路费 +20%（单只封顶 +150），决斗战力 +120',
      '骑行【极地】动物：免疫深雪限速与滑坡陷阱，踩对手领地过路费 -15%',
      '【珍稀】动物：免疫深雪限速、滑坡与一切不利天气效果',
      '非【极地 / 珍稀】骑行：深雪限速，普通投骰步数上限封顶 4 步（5/6 点仅走 4 步）',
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
    summary: '沙漠与有毒生物狂暴+25%租/+150战力；水生缺水路费-20%且决斗-80',
    effects: [
      '【沙漠 / 有毒】领地：过路费 +25%（单只封顶 +150），决斗战力 +150',
      '【会游水】非旱毒/非珍稀动物：烈日缺水，过路费 -20% 且决斗战力 -80',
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
    summary: '草食/杂食/生肖买兽85折；过起点+200补贴；被踩收租银行再补+50',
    effects: [
      '购买【草食 / 杂食 / 十二生肖】动物：享受 85 折丰收优惠（不影响资产原值）',
      '经过或停在自家起点：若持有 ≥2 只草食或杂食动物，额外领 +200 金币',
      '【草食 / 杂食 / 十二生肖】被他人踩中收费时：银行额外给主人补贴 +50 金币',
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
    summary: '全图+5顺风奇遇、抽策略卡升至35%；飞翔/疾速免阻且摸牌+80；水生+20%租',
    effects: [
      '风场奇遇异变：全图临时将 5 处陷阱/税格化为【顺风奇遇格】，奇遇抽策略卡概率飙升至 35%（机动/控制卡×1.5）',
      '骑行【会飞翔 / 疾速】动物：免疫【滑坡】与【寒冰拖步咒】减速，且每次奇遇获得策略卡额外领 +80 金币（未开策略卡时改为过起点/踩奇遇 +80）',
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
    summary: '全图临时+6红星/+3黑星，红星抽卡升至26%、黑绿星与加减攻齐升；肉食/夜行/斗兽棋决斗+130，爬树迎战+100',
    effects: [
      '全图非动物奇遇/奖惩格中随机异变 6 格红星 + 3 格黑星（季末统一恢复原貌）',
      '奇遇抽卡战斗狂热：红星 26%、黑星 9.5%、+攻 7%、-攻 6.5%、绿星 5%，战斗策略手牌 ×2.5 倍',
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
      return Math.min(ECO_WEATHER_TOLL_CAP, Math.round(baseDefense * 0.25));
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

/** 计算踩格玩家骑行动物获得的生态过路费减免额（暴雪季骑行极地动物 -15%，返回正数减免值） */
export function calcWeatherPayerTollDiscount(
  toll: number,
  payerRidingTags: AnimalTag[],
  weatherId?: EcoWeatherId | null
): number {
  if (weatherId !== 'blizzard' || toll <= 0) return 0;
  if (!payerRidingTags.includes('polar')) return 0;
  const rawDiscount = Math.round(toll * BLIZZARD_POLAR_TOLL_DISCOUNT_RATE);
  const floorToll = Math.min(10, toll);
  return Math.max(0, Math.min(rawDiscount, toll - floorToll));
}

/** 计算金秋丰收祭动物被他人踩中收费时，银行额外发给主人的丰收补贴 */
export function calcWeatherTollOwnerSubsidy(
  animalTags: AnimalTag[],
  weatherId?: EcoWeatherId | null
): number {
  if (weatherId !== 'harvest') return 0;
  if (
    animalTags.includes('herbivore') ||
    animalTags.includes('omnivore') ||
    animalTags.includes('zodiac')
  ) {
    return HARVEST_TOLL_SUBSIDY;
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

/** 判断骑行动物在当前生态天气下是否拥有“风行免阻”特权（季风季飞翔/疾速免疫寒冰减速与滑坡） */
export function hasWeatherWindImmunity(
  ridingTags: AnimalTag[],
  weatherId?: EcoWeatherId | null
): boolean {
  if (weatherId !== 'monsoon') return false;
  return ridingTags.includes('fly') || ridingTags.includes('fast');
}

/** 判断骑行动物在当前生态天气下是否免疫滑坡（暴雪季极地/珍稀，或季风季飞翔/疾速） */
export function hasWeatherSlipImmunity(
  ridingTags: AnimalTag[],
  weatherId?: EcoWeatherId | null
): boolean {
  if (!weatherId) return false;
  if (weatherId === 'blizzard') {
    return ridingTags.includes('polar') || ridingTags.includes('endangered');
  }
  if (weatherId === 'monsoon') {
    return ridingTags.includes('fly') || ridingTags.includes('fast');
  }
  return false;
}

/** 计算当前骑行动物在生态天气下的移动步数修正（暴雪季非极地/珍稀普通投骰封顶 4 步） */
export function calcWeatherMoveDelta(
  ridingTags: AnimalTag[],
  rawDiceValue: number,
  weatherId?: EcoWeatherId | null,
  isMultiDice = false
): { delta: number; reason: string | null } {
  if (!weatherId) return { delta: 0, reason: null };
  if (weatherId === 'blizzard') {
    if (isMultiDice) return { delta: 0, reason: null };
    if (ridingTags.includes('polar') || ridingTags.includes('endangered')) {
      return { delta: 0, reason: null };
    }
    if (rawDiceValue >= BLIZZARD_SLOW_DICE_THRESHOLD) {
      return {
        delta: BLIZZARD_CAP_STEPS - rawDiceValue,
        reason: `❄️ 深雪限速（封顶 ${BLIZZARD_CAP_STEPS} 步）`,
      };
    }
    return { delta: 0, reason: null };
  }
  return { delta: 0, reason: null };
}

/** 拆分计算动物在红星/战帖决斗中的天气战力加成（含暴雪/烈日正负加成与狩猎季加攻） */
export function getWeatherDuelBonusBreakdown(
  animalTags: AnimalTag[],
  role: 'attacker' | 'defender',
  weatherId?: EcoWeatherId | null
): { totalBonus: number; baseTagBonus: number; climbDefendBonus: number } {
  if (!weatherId) {
    return { totalBonus: 0, baseTagBonus: 0, climbDefendBonus: 0 };
  }
  if (weatherId === 'blizzard') {
    const baseTagBonus = animalTags.includes('polar') || animalTags.includes('giant') ? 120 : 0;
    return { totalBonus: baseTagBonus, baseTagBonus, climbDefendBonus: 0 };
  }
  if (weatherId === 'drought') {
    let baseTagBonus = 0;
    if (animalTags.includes('desert') || animalTags.includes('venom')) {
      baseTagBonus = 150;
    } else if (animalTags.includes('swim') && !animalTags.includes('endangered')) {
      baseTagBonus = -80;
    }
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
