import {
  STRATEGY_HAND_LIMIT,
  type GameConfig,
  type LordTalentId,
  type PlayerState,
  type TeamRoleId,
} from '../types.js';

// ==================== P1 平衡与规则常量 ====================

export const AUCTION_START_PRICE_RATE = 0.5;
export const AUCTION_MIN_INCREMENT = 50;
export const FOG_FIRST_DISCOVERY_DISCOUNT_RATE = 0.8;
export const BUY_DISCOUNT_MIN_RATE = 0.6;

export const ECO_TYCOON_BUY_RATE = 0.9;
export const ECO_TYCOON_MAX_SAVING = 100;

export const TEAM_ROLE_PICK_POOL_SIZE = 6;
export const TEAM_SCOUT_SKILL_COOLDOWN = 3;
export const TEAM_COURIER_SKILL_COOLDOWN = 3;
export const TEAM_TINKER_SKILL_COOLDOWN = 3;
export const TINKER_TOLL_SABOTAGE_RATE = 0.25;
export const TINKER_TOLL_SABOTAGE_MAX_DISCOUNT = 150;
export const TINKER_BOUNTY_CASH = 50;
export const TEAM_ASTROLOGER_SKILL_COOLDOWN = 4;
export const ASTROLOGER_STAR_ALLY_CASH = 40;
export const ASTROLOGER_DUEL_ATK_PENALTY = -60;
export const TEAM_TYCOON_ALLY_SUPPLY = 100;

export const HUNTER_INSTINCT_REWARD_CASH = 150;
export const HUNTER_INSTINCT_ATK_BONUS = 30;

export const VANGUARD_DUEL_ATK_BONUS = 100;
export const VANGUARD_WIN_CASH_BONUS = 100;
export const VANGUARD_BUY_MARKUP = 1.1;

export const DUEL_GAMBLER_FALLBACK_ATK = 60;
export const JAIL_BREAKER_FALLBACK_CASH = 150;
export const ESTATE_BROKER_SELL_RATE = 0.8;
export const FORTUNE_TRAVELER_START_BONUS = 200;
export const FORTUNE_TRAVELER_PENALTY_REDUCTION = 0.2;

export const STRATEGIST_HAND_LIMIT = 4;
export const STRATEGIST_FIRST_SUPPLY_ROUND = 4;
export const STRATEGIST_SUPPLY_COOLDOWN = 4;
export const STRATEGIST_ALLY_NULLIFY_BONUS_CASH = 80;

export const SCOUT_START_BONUS = 150;
export const PASSIVE_TOLL_BOOST_MAX_EXTRA = 200;
export const ESTATE_BROKER_TOLL_RATE = 0.1;
export const ESTATE_BROKER_TOLL_MAX_EXTRA = 150;
export const TYCOON_BUY_RATE = 0.9;
export const TYCOON_BUY_MAX_SAVING = 100;
export const TYCOON_TOLL_RATE = 0.1;
export const TYCOON_TOLL_MAX_EXTRA = 120;
export const TYCOON_DUEL_ATK_PENALTY = -50;

export const GUARDIAN_TOLL_DISCOUNT_RATE = 0.15;
export const GUARDIAN_TOLL_DISCOUNT_MAX = 150;
export const GUARDIAN_ALLY_TOLL_THRESHOLD = 300;
export const GUARDIAN_ALLY_INSURANCE_CASH = 100;
export const GUARDIAN_START_PENALTY = 100;

export const TAMER_2V2_SYNERGY_BONUS = 80;
export const TAMER_ALLY_ATK_BONUS = 40;
export const TAMER_ALLY_FALLBACK_CASH = 80;
export const TAMER_SELL_RATE_PENALTY = 0.1;
export const MIN_SELL_REFUND_RATE = 0.4;

// ==================== 领主天赋三选一 ====================

export interface LordTalentMeta {
  id: LordTalentId;
  name: string;
  emoji: string;
  badgeText: string;
  accentColor: string;
  shortHint: string;
  description: string;
}

export const LORD_TALENT_LIST: LordTalentMeta[] = [
  {
    id: 'eco_tycoon',
    name: '生态大亨',
    emoji: '🌿',
    badgeText: '买兽9折(顶省100)',
    accentColor: '#059669',
    shortHint: '购兽永久9折且单只至多省100金（总折扣最低6折）',
    description: '购买所有无主动物永久享受 9 折优惠（单只至多优惠 100 金币；可与天气、盲盒首探叠加，总折扣保底 6 折），稳步铺满生态领地。',
  },
  {
    id: 'duel_gambler',
    name: '赌神附体',
    emoji: '🎲',
    badgeText: '拼点重掷/+60攻',
    accentColor: '#7C3AED',
    shortHint: '拼点掷出1~2点重掷1次；未开拼点则+60攻',
    description: '开启红星拼点时，投出 1~2 点自动免费重掷 1 次（1v1 与 2v2 均生效）；若本局未开启拼点，改为决斗基础战力永久 +60。',
  },
  {
    id: 'jail_breaker',
    name: '越狱惯犯',
    emoji: '🗝️',
    badgeText: '减刑1轮+滑倒减1',
    accentColor: '#0284C7',
    shortHint: '坐牢减1轮(最低1轮)，出狱送卡/+150金，滑倒少退1格',
    description: '坐牢停赛回合自动减少 1 轮（至少 1 轮）；出狱额外得 1 张随机策略卡（未开或满槽改为 +150 金币）；踩滑倒陷阱少退 1 格。',
  },
  {
    id: 'estate_broker',
    name: '地产中介',
    emoji: '💼',
    badgeText: '卖兽80%+收租10%',
    accentColor: '#D97706',
    shortHint: '抵债卖兽80%折现，过路费+10%(上限+150)',
    description: '抵债变卖动物按 80% 原价折现（高于默认 60%），且自己所有动物过路费收益额外 +10%（单次最多 +150 金币），进退自如。',
  },
  {
    id: 'hunter_instinct',
    name: '狩猎本能',
    emoji: '🏹',
    badgeText: '决斗胜+150金+30攻',
    accentColor: '#DC2626',
    shortHint: '赢红星决斗领150赏金且坐骑+30攻',
    description: '在红星或战帖决斗（1v1/2v2）获胜后，额外从银行领取 +150 金币赏金，且胜方当前骑行动物永久 +30 攻击力。',
  },
  {
    id: 'fortune_traveler',
    name: '顺风旅人',
    emoji: '🧭',
    badgeText: '起点+200·减伤20%',
    accentColor: '#0D9488',
    shortHint: '过/停起点+200金，固定扣款减免20%',
    description: '经过或停靠自家起点额外 +200 金币，且踩中陷阱格或奇遇格的固定金额扣款减免 20%（不减免过路费与百分比损失）。',
  },
];

export const LORD_TALENT_META: Record<LordTalentId, LordTalentMeta> = Object.fromEntries(
  LORD_TALENT_LIST.map((m) => [m.id, m])
) as Record<LordTalentId, LordTalentMeta>;

// ==================== 固定组队双人职业分工 ====================

export interface TeamRoleMeta {
  id: TeamRoleId;
  name: string;
  emoji: string;
  badgeText: string;
  accentColor: string;
  requiresStrategyCards?: boolean;
  prosText: string;
  consOrCostText: string;
  description: string;
}

export const TEAM_ROLE_LIST: TeamRoleMeta[] = [
  {
    id: 'vanguard',
    name: '破阵先锋',
    emoji: '⚔️',
    badgeText: '先锋·+100战力',
    accentColor: '#E11D48',
    prosText: '决斗战力 +100，决斗胜出额外 +100 金币',
    consOrCostText: '购买无主动物需多付 +10%（用半价券除外）',
    description: '队伍主攻手！1v1/2v2 红星决斗自带 +100 战力加成，每赢 1 场决斗额外 +100 金币；代价是自己购买无主动物贵 10%。',
  },
  {
    id: 'tycoon',
    name: '领地大亨',
    emoji: '💰',
    badgeText: '大亨·9折+补给',
    accentColor: '#D97706',
    prosText: '买兽9折(顶省100) · 路费+10%(顶+120) · 队友踩地+100金',
    consOrCostText: '后勤经济定位，自身决斗战力 -50',
    description: '队伍经济支柱！买兽 9 折（单只至多省 100 金）、过路费 +10%（上限 +120），队友踩自家地获 +100 金补给；代价是决斗战力 -50。',
  },
  {
    id: 'strategist',
    name: '军师策士',
    emoji: '🃏',
    badgeText: '策士·无懈+补牌',
    accentColor: '#4F46E5',
    requiresStrategyCards: true,
    prosText: '4张上限 · 开局送无懈 · 第4轮起每4轮补牌(无无懈必补无懈) · 无懈反抽(救队友+80金)',
    consOrCostText: '仅开启「策略手牌」模式时可选，偏团队反制与控牌护航',
    description:
      '团队护航中枢！仅开启「策略手牌」模式时可选。手牌上限升至 4 张且开局必获 1 张【无懈可击】；第 4 轮起每 4 大轮回合开始自动补牌（未满 4 张且手中无【无懈可击】时必补无懈，已有则抽随机卡；满 4 张则待命至腾出空位立即补发）；打出【无懈可击】挡刀成功即反抽 1 张（替队友挡刀再 +80 金）。',
  },
  {
    id: 'scout',
    name: '疾风斥候',
    emoji: '🏃',
    badgeText: '斥候·疾风神行',
    accentColor: '#059669',
    prosText: '过起点+150金 · 主动技双骰择优+1步（冷却3轮）',
    consOrCostText: '主动技每 3 轮限用 1 次，不覆盖策略卡骰子修正',
    description: '机动指挥官！经过或停靠起点额外 +150 金币；每 3 轮可在投骰前发动【疾风神行】，令自己或存活未坐牢队友下次普通掷骰投2颗取大再+1步。',
  },
  {
    id: 'guardian',
    name: '铁壁卫士',
    emoji: '🛡️',
    badgeText: '卫士·减租+保险',
    accentColor: '#0284C7',
    prosText: '过路费减免15%(顶减150) · 队友付≥300金补100(每轮1次)',
    consOrCostText: '重装守备代价，经过/停靠自家起点奖金 -100 金币',
    description: '队伍坚实盾牌！踩敌方动物过路费减免 15%（单次最多减 150 金）；同队队友单次实付敌方过路费 ≥300 金后银行自动补贴 +100 金（每大轮限 1 次）；代价是过/停起点少领 100 金。',
  },
  {
    id: 'tamer',
    name: '驯兽导师',
    emoji: '🐾',
    badgeText: '导师·2v2+80/养宠',
    accentColor: '#9333EA',
    prosText: '2v2协同+80战力 · 绿星/决斗胜顺带队友坐骑+40攻',
    consOrCostText: '惜兽不愿贱卖，抵债变卖动物折现率 -10%（默认 50%）',
    description: '团队养成核心！参与 2v2 双打时全队协同战力额外 +80（1v1 不生效）；每次绿星强化或决斗胜出，顺带给在场队友骑行兽永久 +40 攻（无坐骑则补 +80 金）；代价是抵债卖兽折现率 -10%。',
  },
  {
    id: 'courier',
    name: '锦囊信使',
    emoji: '🎒',
    badgeText: '信使·锦囊调度',
    accentColor: '#0891B2',
    requiresStrategyCards: true,
    prosText: '开局送1卡 · 每3轮【锦囊调度】：传1张给队友并自抽1张 / 弃1张换2张（超限自选弃1）',
    consOrCostText: '仅开启「策略手牌」模式时可选，主动技冷却 3 轮',
    description: '团队牌库枢纽！开局自动获赠 1 张随机策略卡；每 3 轮可在投骰前发动主动技【锦囊调度】（二选一）：① 军令传策：选 1 张手牌转赠给存活且未满手牌的队友，并自己补抽 1 张新卡；② 运筹重铸：弃置 1 张手牌并重抽 2 张与原卡不同的新卡（若超出个人手牌上限，从全部手牌中自选丢弃 1 张）。',
  },
  {
    id: 'tinker',
    name: '机关巧匠',
    emoji: '⚙️',
    badgeText: '巧匠·战术干扰',
    accentColor: '#EA580C',
    prosText: '每3轮干扰敌方(双骰取小 / 1轮路费-25%顶减150) · 触发赏金+50金',
    consOrCostText: '无常驻经济加成，主动技冷却 3 轮，同目标不可叠加',
    description: '敌方控场克星！每 3 轮可在投骰前发动主动技【战术干扰】（二选一）：① 迟滞绊马：令 1 名存活未坐牢敌方下次普通掷骰改为投 2 颗取小（与疾风神行抵消）；② 拆台掩护：令 1 名敌方名下动物接下来 1 轮内收取过路费降低 25%（单次至多减 150 金）。迟滞结算或队友踩中拆台领地时，巧匠获 +50 金战术赏金！',
  },
  {
    id: 'astrologer',
    name: '占星祭司',
    emoji: '🔮',
    badgeText: '祭司·星轨微调',
    accentColor: '#7C3AED',
    prosText: '踩五色星队友+40金 · 每4轮赋予己/队友掷骰后±1步三选一',
    consOrCostText: '偏战略控盘，自身决斗战力 -60，主动技冷却 4 轮',
    description: '精准控步大师！自身每次踩中棋盘五色星格时，同队存活队友获 +40 金（星辉微光）；每 4 轮可在投骰前发动主动技【星轨微调】，令自己或存活未坐牢队友下次普通掷骰后可在 -1 / 原点数 / +1 步中三选一；代价是自身决斗战力 -60。',
  },
];

export const TEAM_ROLE_META: Record<TeamRoleId, TeamRoleMeta> = Object.fromEntries(
  TEAM_ROLE_LIST.map((m) => [m.id, m])
) as Record<TeamRoleId, TeamRoleMeta>;

/** 判断某队内职业在当前房间配置下是否可选（如军师策士、锦囊信使仅在开启策略手牌时可选） */
export function isTeamRoleSelectable(
  roleId: TeamRoleId,
  config?: Pick<GameConfig, 'strategyCards'> | null
): boolean {
  const meta = TEAM_ROLE_META[roleId];
  if (meta?.requiresStrategyCards && !config?.strategyCards) return false;
  return true;
}

// ==================== 统一数值计算工具 ====================

/** 获取玩家当前策略手牌上限（大魔王与军师策士为 4 张，其余默认 3 张） */
export function getPlayerStrategyHandLimit(
  player?: Pick<PlayerState, 'teamRole' | 'factionRole'> | null
): number {
  if (player?.factionRole === 'boss') return 4;
  return player?.teamRole === 'strategist' ? STRATEGIST_HAND_LIMIT : STRATEGY_HAND_LIMIT;
}

/** 获取领地主人的常驻过路费增益百分比与单次上限（地产中介 +10% 上限 150；领地大亨 +10% 上限 120） */
export function getOwnerPassiveTollConfig(
  owner?: Pick<PlayerState, 'lordTalent' | 'teamRole'> | null
): { rate: number; maxExtra: number } {
  let rate = 0;
  let maxExtra = 0;
  if (owner?.lordTalent === 'estate_broker') {
    rate += ESTATE_BROKER_TOLL_RATE;
    maxExtra += ESTATE_BROKER_TOLL_MAX_EXTRA;
  }
  if (owner?.teamRole === 'tycoon') {
    rate += TYCOON_TOLL_RATE;
    maxExtra += TYCOON_TOLL_MAX_EXTRA;
  }
  return { rate, maxExtra };
}

/** 获取领地主人的常驻过路费百分比增益 */
export function getOwnerPassiveTollBoostRate(
  owner?: Pick<PlayerState, 'lordTalent' | 'teamRole'> | null
): number {
  return getOwnerPassiveTollConfig(owner).rate;
}

/** 获取动物主人在红星/战帖决斗中的常驻被动攻击力修正（含破阵先锋 +100、领地大亨 -50、占星祭司 -60、无拼点赌神 +60） */
export function getOwnerPassiveDuelAttackBonus(
  owner?: Pick<PlayerState, 'lordTalent' | 'teamRole'> | null,
  config?: Pick<GameConfig, 'redStarDuelDice'> | null
): number {
  let bonus = 0;
  if (owner?.teamRole === 'vanguard') bonus += VANGUARD_DUEL_ATK_BONUS;
  if (owner?.teamRole === 'tycoon') bonus += TYCOON_DUEL_ATK_PENALTY;
  if (owner?.teamRole === 'astrologer') bonus += ASTROLOGER_DUEL_ATK_PENALTY;
  if (owner?.lordTalent === 'duel_gambler' && !config?.redStarDuelDice) {
    bonus += DUEL_GAMBLER_FALLBACK_ATK;
  }
  return bonus;
}

/** 获取玩家变卖动物抵债时的实际折现率（地产中介最低 80%，驯兽导师 -10% 且最低保底 40%） */
export function getPlayerSellRefundRate(
  player: Pick<PlayerState, 'lordTalent' | 'teamRole'> | undefined,
  config: Pick<GameConfig, 'sellRefundRate'>
): number {
  let rate =
    player?.lordTalent === 'estate_broker'
      ? Math.max(config.sellRefundRate, ESTATE_BROKER_SELL_RATE)
      : config.sellRefundRate;
  if (player?.teamRole === 'tamer') {
    rate = Math.max(MIN_SELL_REFUND_RATE, Number((rate - TAMER_SELL_RATE_PENALTY).toFixed(2)));
  }
  return rate;
}

/** 计算黑市拍卖行起拍价（原价 50% 按 10 取整，最低 50 金币） */
export function calcAuctionStartPrice(baseAttack: number): number {
  return Math.max(50, Math.round((baseAttack * AUCTION_START_PRICE_RATE) / 10) * 10);
}

/** 统一计算无主动物购买价格（整合天气折扣、盲盒首探 8 折、领主天赋、组队职业） */
export function calcDiscountedBuyPrice(
  baseAttack: number,
  options: {
    weatherPrice?: number;
    weatherDiscountLabel?: string;
    isFogDiscovery?: boolean;
    lordTalent?: LordTalentId;
    teamRole?: TeamRoleId;
  }
): {
  finalPrice: number;
  originalPrice: number;
  discountLabels: string[];
  markupLabel?: string;
  changed: boolean;
} {
  const weatherRate =
    options.weatherPrice !== undefined && baseAttack > 0
      ? options.weatherPrice / baseAttack
      : 1;
  let rate = weatherRate;
  const discountLabels: string[] = [];
  let markupLabel: string | undefined;

  if (options.weatherDiscountLabel && weatherRate < 1) {
    discountLabels.push(options.weatherDiscountLabel);
  }
  if (options.isFogDiscovery) {
    rate *= FOG_FIRST_DISCOVERY_DISCOUNT_RATE;
    discountLabels.push('🌫️ 盲盒首探 8 折');
  }

  let price = baseAttack * rate;
  if (options.lordTalent === 'eco_tycoon') {
    const save = Math.min(ECO_TYCOON_MAX_SAVING, Math.round(price * (1 - ECO_TYCOON_BUY_RATE)));
    price = Math.max(0, price - save);
    discountLabels.push('🌿 生态大亨 9 折(顶省100)');
  }
  if (options.teamRole === 'tycoon') {
    const save = Math.min(TYCOON_BUY_MAX_SAVING, Math.round(price * (1 - TYCOON_BUY_RATE)));
    price = Math.max(0, price - save);
    discountLabels.push('💰 领地大亨 9 折(顶省100)');
  }

  // 所有折扣总和最低保底原价 6 折；先锋溢价在折扣保底之后单独乘算
  if (discountLabels.length > 0 && baseAttack > 0) {
    price = Math.max(Math.round(baseAttack * BUY_DISCOUNT_MIN_RATE), Math.round(price));
  } else {
    price = Math.round(price);
  }

  if (options.teamRole === 'vanguard') {
    price = Math.round(price * VANGUARD_BUY_MARKUP);
    markupLabel = '⚔️ 破阵先锋购兽 +10%';
  }

  const finalPrice = Math.max(0, price);
  const changed = finalPrice !== baseAttack;
  return {
    finalPrice,
    originalPrice: baseAttack,
    discountLabels,
    markupLabel,
    changed,
  };
}
