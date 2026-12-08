import type {
  ChanceCardDef,
  ChanceCardMode,
  EcoWeatherId,
  PlayerState,
  StrategyCardKind,
  WordSetDef,
} from '../types.js';
import { STRATEGY_CARD_LIST } from './strategyCards.js';
import { MONSOON_STRATEGY_CARD_SHARE } from './ecoWeather.js';

export const WORD_SETS: WordSetDef[] = [
  {
    id: 'set_monopoly',
    name: '动物大富翁',
    chars: ['动', '物', '大', '富', '翁'],
    reward: 1500,
  },
  {
    id: 'set_forest_king',
    name: '森林之王',
    chars: ['森', '林', '之', '王'],
    reward: 1000,
  },
];

export const WORD_SET_MAP: Record<string, WordSetDef> = Object.fromEntries(
  WORD_SETS.map((s) => [s.id, s])
);

export interface WordCoopPlan {
  setId: string;
  setName: string;
  totalReward: number;
  perCharReward: number;
  proposerChars: string[];
  partnerChars: string[];
  proposerReward: number;
  partnerReward: number;
  proposerRemaining: string[];
  partnerRemaining: string[];
}

export interface WordCoopOption extends WordCoopPlan {
  partnerId: string;
  partnerName: string;
  partnerEmoji: string;
  partnerAvatarImage?: string;
  partnerColor: string;
  declinedThisTurn: boolean;
}

/**
 * 计算两位玩家针对指定字牌套装的合作拼字方案（按实际贡献字数整除分配奖金）：
 * - 双方并集必须凑齐该套全部字，且每人至少贡献 1 个有效字；
 * - 各自独有字必出；两人共有重叠字优先分配给当前贡献较少的一方（平手归发起方）；
 * - 未消耗的冗余重叠字原样保留在各自进度中。
 */
export function evaluateWordCoopPlan(
  setId: string,
  proposerOwned: string[],
  partnerOwned: string[]
): WordCoopPlan | null {
  const setDef = WORD_SET_MAP[setId];
  if (!setDef) return null;

  const pSet = new Set(proposerOwned);
  const qSet = new Set(partnerOwned);

  if (!setDef.chars.every((c) => pSet.has(c) || qSet.has(c))) {
    return null;
  }

  const pOnly = setDef.chars.filter((c) => pSet.has(c) && !qSet.has(c));
  const qOnly = setDef.chars.filter((c) => qSet.has(c) && !pSet.has(c));
  const shared = setDef.chars.filter((c) => pSet.has(c) && qSet.has(c));

  const pPicked = [...pOnly];
  const qPicked = [...qOnly];
  for (const c of shared) {
    if (pPicked.length <= qPicked.length) {
      pPicked.push(c);
    } else {
      qPicked.push(c);
    }
  }

  if (pPicked.length === 0 || qPicked.length === 0) {
    return null;
  }

  const pPickedSet = new Set(pPicked);
  const qPickedSet = new Set(qPicked);
  const proposerChars = setDef.chars.filter((c) => pPickedSet.has(c));
  const partnerChars = setDef.chars.filter((c) => qPickedSet.has(c));

  const perCharReward = Math.round(setDef.reward / setDef.chars.length);
  const proposerReward = proposerChars.length * perCharReward;
  const partnerReward = setDef.reward - proposerReward;

  const proposerRemaining = proposerOwned.filter((c) => !pPickedSet.has(c));
  const partnerRemaining = partnerOwned.filter((c) => !qPickedSet.has(c));

  return {
    setId: setDef.id,
    setName: setDef.name,
    totalReward: setDef.reward,
    perCharReward,
    proposerChars,
    partnerChars,
    proposerReward,
    partnerReward,
    proposerRemaining,
    partnerRemaining,
  };
}

/**
 * 枚举指定玩家当前场上可发起拼字合作的所有方案列表（按自己收益降序排列）
 */
export function getAvailableWordCoopOptions(
  proposer: Pick<PlayerState, 'id' | 'teamId' | 'wordProgress' | 'declinedWordCoopTargets' | 'bankrupt'>,
  players: Array<
    Pick<
      PlayerState,
      'id' | 'name' | 'teamId' | 'avatarEmoji' | 'avatarImage' | 'color' | 'wordProgress' | 'bankrupt'
    >
  >
): WordCoopOption[] {
  if (proposer.bankrupt) return [];
  const declined = new Set(proposer.declinedWordCoopTargets ?? []);
  const options: WordCoopOption[] = [];

  for (const ws of WORD_SETS) {
    const pOwned = proposer.wordProgress[ws.id] ?? [];
    if (pOwned.length === 0) continue;

    for (const partner of players) {
      if (partner.id === proposer.id || partner.bankrupt) continue;
      // 固定组队 2v2 下同队队友的字牌进度已自动实时共享，无需再走拼字合作询价弹窗
      if (proposer.teamId && partner.teamId && proposer.teamId === partner.teamId) continue;
      const qOwned = partner.wordProgress[ws.id] ?? [];
      if (qOwned.length === 0) continue;

      const plan = evaluateWordCoopPlan(ws.id, pOwned, qOwned);
      if (!plan) continue;

      options.push({
        ...plan,
        partnerId: partner.id,
        partnerName: partner.name,
        partnerEmoji: partner.avatarEmoji,
        partnerAvatarImage: partner.avatarImage,
        partnerColor: partner.color,
        declinedThisTurn: declined.has(`${ws.id}:${partner.id}`),
      });
    }
  }

  return options.sort((a, b) => {
    if (a.declinedThisTurn !== b.declinedThisTurn) return a.declinedThisTurn ? 1 : -1;
    return b.proposerReward - a.proposerReward || b.totalReward - a.totalReward;
  });
}

export const CHANCE_CARDS: ChanceCardDef[] = [
  // ================= 奖励类（16 张） =================
  {
    id: 'c_rew_1',
    title: '斗兽棋 · 名将集结赛',
    category: 'reward',
    description: '拥有任意 1 只【斗兽棋】动物即可获得 480 金币赛马奖；暂未拥有亦可获 150 金币参战补贴！',
    effect: { kind: 'bonus_if_tag_count', tag: 'douShouQi', minCount: 1, amount: 480, fallbackAmount: 150 },
  },
  {
    id: 'c_rew_2',
    title: '林冠采摘节',
    category: 'reward',
    description: '如果你拥有【会爬树】的动物，获得 300 金币生态补贴！',
    effect: { kind: 'bonus_if_has_tag', tag: 'climb', amount: 300 },
  },
  {
    id: 'c_rew_3',
    title: '深海潜水大赏',
    category: 'reward',
    description: '每拥有 1 只【会游水】的动物，奖励 150 金币（最高 900）！',
    effect: { kind: 'bonus_per_tag', tag: 'swim', amountPerAnimal: 150, maxCap: 900 },
  },
  {
    id: 'c_rew_4',
    title: '翱翔天际航展',
    category: 'reward',
    description: '如果你拥有【会飞翔】的动物，获得 350 金币门票分成！',
    effect: { kind: 'bonus_if_has_tag', tag: 'fly', amount: 350 },
  },
  {
    id: 'c_rew_5',
    title: '猛兽巡礼',
    category: 'reward',
    description: '每拥有 1 只【肉食】动物，奖励 160 金币（最高 800）！',
    effect: { kind: 'bonus_per_tag', tag: 'carnivore', amountPerAnimal: 160, maxCap: 800 },
  },
  {
    id: 'c_rew_6',
    title: '丰饶牧场嘉年华',
    category: 'reward',
    description: '每拥有 1 只【草食】动物，奖励 140 金币（最高 700）！',
    effect: { kind: 'bonus_per_tag', tag: 'herbivore', amountPerAnimal: 140, maxCap: 700 },
  },
  {
    id: 'c_rew_7',
    title: '珍稀物种保护基金',
    category: 'reward',
    description: '如果你拥有任意【珍稀】动物，获得 600 金币保护经费！',
    effect: { kind: 'bonus_if_has_tag', tag: 'endangered', amount: 600 },
  },
  {
    id: 'c_rew_8',
    title: '冰雪极光观光团',
    category: 'reward',
    description: '如果你拥有【极地】动物，旅游收入大涨 450 金币！',
    effect: { kind: 'bonus_if_has_tag', tag: 'polar', amount: 450 },
  },
  {
    id: 'c_rew_9',
    title: '暗夜奇观夜游',
    category: 'reward',
    description: '每拥有 1 只【夜行】动物，奖励 160 金币（最高 800）！',
    effect: { kind: 'bonus_per_tag', tag: 'nocturnal', amountPerAnimal: 160, maxCap: 800 },
  },
  {
    id: 'c_rew_10',
    title: '巨兽博物馆',
    category: 'reward',
    description: '如果你拥有【巨型】动物，门票爆满获得 550 金币！',
    effect: { kind: 'bonus_if_has_tag', tag: 'giant', amount: 550 },
  },
  {
    id: 'c_rew_11',
    title: '疾速竞跑冠军',
    category: 'reward',
    description: '如果你拥有【疾速】动物，赢得冲刺奖金 400 金币！',
    effect: { kind: 'bonus_if_has_tag', tag: 'fast', amount: 400 },
  },
  {
    id: 'c_rew_12',
    title: '生物毒素科研奖',
    category: 'reward',
    description: '如果你拥有【有毒】生物，研究所支付 480 金币样本费！',
    effect: { kind: 'bonus_if_has_tag', tag: 'venom', amount: 480 },
  },
  {
    id: 'c_rew_13',
    title: '飞禽园剪彩',
    category: 'reward',
    description: '如果你拥有至少 1 只【飞禽鸟类】，获得 350 金币！',
    effect: { kind: 'bonus_if_has_category', category: 'bird', amount: 350 },
  },
  {
    id: 'c_rew_14',
    title: '昆虫微距摄影展',
    category: 'reward',
    description: '如果你拥有至少 1 只【奇趣昆虫】，获得 380 金币！',
    effect: { kind: 'bonus_if_has_category', category: 'insect', amount: 380 },
  },
  {
    id: 'c_rew_15',
    title: '生态保护局拨款',
    category: 'reward',
    description: '动物园经营有方，直接获得 400 金币拨款！',
    effect: { kind: 'bonus_flat', amount: 400 },
  },
  {
    id: 'c_rew_16',
    title: '意外拾获金币袋',
    category: 'reward',
    description: '在树洞里发现了松鼠遗忘的宝藏，获得 280 金币！',
    effect: { kind: 'bonus_flat', amount: 280 },
  },

  // ================= 惩罚类（12 张） =================
  {
    id: 'c_pen_1',
    title: '突如其来的洪水',
    category: 'penalty',
    description: '如果你没有任何【会游水】的动物，需支付 500 金币救灾费！',
    effect: { kind: 'penalty_if_missing_tag', tag: 'swim', amount: 500 },
  },
  {
    id: 'c_pen_2',
    title: '猛兽围城',
    category: 'penalty',
    description: '如果你没有【肉食】动物助阵，被吓破胆损失 400 金币！',
    effect: { kind: 'penalty_if_missing_tag', tag: 'carnivore', amount: 400 },
  },
  {
    id: 'c_pen_3',
    title: '暴雪寒潮来袭',
    category: 'penalty',
    description: '如果你没有【极地】耐寒动物，取暖花费 420 金币！',
    effect: { kind: 'penalty_if_missing_tag', tag: 'polar', amount: 420 },
  },
  {
    id: 'c_pen_4',
    title: '峡谷断桥阻路',
    category: 'penalty',
    description: '如果你没有【会飞翔】的动物帮忙搭桥，绕路花掉 350 金币！',
    effect: { kind: 'penalty_if_missing_tag', tag: 'fly', amount: 350 },
  },
  {
    id: 'c_pen_5',
    title: '树梢果园失窃',
    category: 'penalty',
    description: '如果你没有【会爬树】的动物巡逻，赔偿果农 350 金币！',
    effect: { kind: 'penalty_if_missing_tag', tag: 'climb', amount: 350 },
  },
  {
    id: 'c_pen_7',
    title: '沙尘暴迷途',
    category: 'penalty',
    description: '如果你没有任何【沙漠 / 极地 / 会飞翔】动物领航，雇佣向导支付 320 金币！',
    effect: { kind: 'penalty_if_missing_any_tag', tags: ['desert', 'polar', 'fly'], amount: 320 },
  },
  {
    id: 'c_pen_biome_tax',
    title: '生态平衡调节费',
    category: 'penalty',
    description: '若名下拥有 ≥3 只动物且超过半数挤在同一种生态地形，需缴 300 金币生态调节费；多元化发展则免缴！',
    effect: { kind: 'penalty_monoculture', minAnimals: 3, amount: 300 },
  },
  {
    id: 'c_pen_8',
    title: '黑夜迷雾',
    category: 'penalty',
    description: '如果你没有【夜行】动物探路，丢了 320 金币物资！',
    effect: { kind: 'penalty_if_missing_tag', tag: 'nocturnal', amount: 320 },
  },
  {
    id: 'c_pen_9',
    title: '年度动物体检',
    category: 'penalty',
    description: '旗下每拥有 1 只动物，支付 80 金币兽医体检费！',
    effect: { kind: 'penalty_per_animal', amountPerAnimal: 80 },
  },
  {
    id: 'c_pen_10',
    title: '高级饲料涨价',
    category: 'penalty',
    description: '旗下每拥有 1 只动物，支付 90 金币加餐费！',
    effect: { kind: 'penalty_per_animal', amountPerAnimal: 90 },
  },
  {
    id: 'c_pen_11',
    title: '动物园环保罚款',
    category: 'penalty',
    description: '忘记清理园区落叶，缴纳 300 金币罚款。',
    effect: { kind: 'penalty_flat', amount: 300 },
  },
  {
    id: 'c_pen_12',
    title: '旅途意外抛锚',
    category: 'penalty',
    description: '探索车陷入泥潭，支付拖车费 260 金币。',
    effect: { kind: 'penalty_flat', amount: 260 },
  },

  // ================= 精选智能集字盲盒（两套各 2 张单抽 + 底部各 1 张双字连抽 = 6 张，优先抽未集齐字绝不空抽） =================
  {
    id: 'c_col_6',
    title: '大富翁幸运字盲盒',
    category: 'collect',
    description: '随机抽取「动·物·大·富·翁」中的 1 个字（优先抽取你尚未集齐的字）！',
    effect: { kind: 'collect_word', setId: 'set_monopoly' },
  },
  {
    id: 'c_col_monopoly_2',
    title: '大富翁奇迹字牌袋',
    category: 'collect',
    description: '打开锦囊！随机抽取「动·物·大·富·翁」中你最需要的那 1 个字（集齐 5 字即领 1500 金币）！',
    effect: { kind: 'collect_word', setId: 'set_monopoly' },
  },
  {
    id: 'c_col_12',
    title: '森林之王锦囊',
    category: 'collect',
    description: '随机抽取「森·林·之·王」中的 1 个字（优先抽取你尚未集齐的字）！',
    effect: { kind: 'collect_word', setId: 'set_forest_king' },
  },
  {
    id: 'c_col_forest_2',
    title: '林海秘藏 · 王者字卡',
    category: 'collect',
    description: '智能补全「森·林·之·王」中你还没抽到的 1 个字（集齐 4 字爆奖 1000 金币）！',
    effect: { kind: 'collect_word', setId: 'set_forest_king' },
  },
  // ================= 幸运大抽奖狂欢卡（由多余集字卡转化，12 张） =================
  {
    id: 'c_lotto_1',
    title: '幸运大转盘 · 头奖礼盒',
    category: 'reward',
    description: '手气爆棚！转盘指针停在特等奖区域，直接带走 1200 金币超级奖金！',
    effect: { kind: 'bonus_flat', amount: 1200 },
  },
  {
    id: 'c_lotto_2',
    title: '百兽盲盒 · 二等奖',
    category: 'reward',
    description: '开盒见喜！拆出动物园官方颁发的 750 金币幸运红包！',
    effect: { kind: 'bonus_flat', amount: 750 },
  },
  {
    id: 'c_lotto_3',
    title: '黄金福袋 · 三等奖',
    category: 'reward',
    description: '金光闪闪！在黄金福袋中抽中 500 金币现金奖励！',
    effect: { kind: 'bonus_flat', amount: 500 },
  },
  {
    id: 'c_lotto_4',
    title: '全服抽奖 · 普天同庆礼',
    category: 'interact',
    description: '动物园举办庆典抽奖！全场每位未破产玩家统统领取 400 金币红包！',
    effect: { kind: 'all_players_bonus', amount: 400 },
  },
  {
    id: 'c_gamble_gold_dice',
    title: '抽奖狂欢 · 黄金命运骰',
    category: 'reward',
    description: '即时投掷 1 颗黄金幸运骰！立即获得「点数 × 100」金币奖金，掷出 6 点再额外暴击 +200 金币（最高 800）！',
    effect: { kind: 'bonus_dice_gamble', perPoint: 100, critSixBonus: 200 },
  },
  {
    id: 'c_gamble_chest',
    title: '抽奖狂欢 · 双面幸运宝箱',
    category: 'reward',
    description: '掷骰开箱试手气！投出 4~6 点狂揽 650 金币宝藏，投出 1~3 点也能稳拿 150 金币鼓励红包！',
    effect: { kind: 'bonus_dice_gamble', highMinDice: 4, highAmount: 650, lowAmount: 150 },
  },
  {
    id: 'c_eco_div_1',
    title: '抽奖狂欢 · 生态多样性巡礼',
    category: 'reward',
    description: '名下每解锁 1 种不同生态地形（森林/草原/海洋/极地/山地/湿地）的动物，获得 130 金币奖励（最高 780）！',
    effect: { kind: 'bonus_per_unique_biome', amountPerBiome: 130, maxCap: 780 },
  },
  {
    id: 'c_rew_omnivore',
    title: '抽奖狂欢 · 杂食美食嘉年华',
    category: 'reward',
    description: '每拥有 1 只【杂食】动物即领 140 金币美食补贴（最高 700 金币）！',
    effect: { kind: 'bonus_per_tag', tag: 'omnivore', amountPerAnimal: 140, maxCap: 700 },
  },
  {
    id: 'c_lotto_tax_rich',
    title: '抽奖狂欢 · 财神天降分红',
    category: 'interact',
    description: '财神爷帮你发横财！向全场现金最多的首富征收 500 金币并全部收入你囊中！',
    effect: { kind: 'steal_from_richest', amount: 500 },
  },
  {
    id: 'c_lotto_party',
    title: '抽奖狂欢 · 锦鲤礼炮派对',
    category: 'interact',
    description: '全场最高人气的幸运锦鲤！其余每位玩家为你送上 300 金币抽奖贺礼！',
    effect: { kind: 'each_player_gives_you', amount: 300 },
  },
  {
    id: 'c_lotto_jail_free',
    title: '抽奖狂欢 · 金牌免罪符',
    category: 'reward',
    description: '幸运爆棚！抽中 1 张稀有的【出狱券】（危急时保命，还能随时 500 金币卖给狱中对手）！',
    effect: { kind: 'gain_jail_card' },
  },
  {
    id: 'c_lotto_boost_3',
    title: '抽奖狂欢 · 极速风火轮',
    category: 'reward',
    description: '踩中幸运加速带！立即额外向前飞驰 3 步并触发终点格事件！',
    effect: { kind: 'move_steps', delta: 3 },
  },

  // ================= 互动类（10 张） =================
  {
    id: 'c_int_1',
    title: '动物生日派对',
    category: 'interact',
    description: '全场其他每位未破产玩家各自给你 100 金币礼金！',
    effect: { kind: 'each_player_gives_you', amount: 100 },
  },
  {
    id: 'c_int_2',
    title: '生态旅游分红',
    category: 'interact',
    description: '全场其他每位未破产玩家各自给你 150 金币分红！',
    effect: { kind: 'each_player_gives_you', amount: 150 },
  },
  {
    id: 'c_int_3',
    title: '慈善请客大餐',
    category: 'interact',
    description: '你大方请客，给场上其他每位未破产玩家各 100 金币！',
    effect: { kind: 'you_give_each_player', amount: 100 },
  },
  {
    id: 'c_int_4',
    title: '保护区众筹募捐',
    category: 'interact',
    description: '为支援大家建设动物园，你给其他每位玩家各 120 金币！',
    effect: { kind: 'you_give_each_player', amount: 120 },
  },
  {
    id: 'c_int_5',
    title: '劫富济贫税',
    category: 'interact',
    description: '向全场现金最多的对手征收 250 金币（若你就是首富则无事发生）！',
    effect: { kind: 'steal_from_richest', amount: 250 },
  },
  {
    id: 'c_int_6',
    title: '动物园联合补助',
    category: 'interact',
    description: '动物保护协会向全场所有未破产玩家每人发放 180 金币！',
    effect: { kind: 'all_players_bonus', amount: 180 },
  },
  {
    id: 'c_int_7',
    title: '神秘时空换位',
    category: 'interact',
    description: '随机与另一名未破产玩家互换当前棋盘位置！',
    effect: { kind: 'swap_position_random' },
  },
  {
    id: 'c_int_8',
    title: '生态巡演红包',
    category: 'interact',
    description: '你精彩的动物表演大获好评，其他玩家每人打赏你 120 金币！',
    effect: { kind: 'each_player_gives_you', amount: 120 },
  },
  {
    id: 'c_int_9',
    title: '团队野餐买单',
    category: 'interact',
    description: '不小心猜拳输了，请其他每位未破产玩家喝奶茶各付 80 金币！',
    effect: { kind: 'you_give_each_player', amount: 80 },
  },
  {
    id: 'c_int_10',
    title: '全民保护区节',
    category: 'interact',
    description: '普天同庆！场上所有未破产玩家每人获得 200 金币！',
    effect: { kind: 'all_players_bonus', amount: 200 },
  },
  {
    id: 'c_int_swap_2',
    title: '时空传送门 · 互换站位',
    category: 'interact',
    description: '时空虫洞开启！随机挑选另一名未破产玩家，立刻与他互换棋盘位置！',
    effect: { kind: 'swap_position_random' },
  },
  {
    id: 'c_int_swap_3',
    title: '大风吹 · 乾坤大挪移',
    category: 'interact',
    description: '一阵旋风吹过！你与随机一名场上对手交换彼此所在格子！',
    effect: { kind: 'swap_position_random' },
  },
  {
    id: 'c_int_give_me_1',
    title: '王牌饲养员打赏',
    category: 'interact',
    description: '全场其余每位未破产玩家各自给你打赏 200 金币！',
    effect: { kind: 'each_player_gives_you', amount: 200 },
  },
  {
    id: 'c_int_give_me_2',
    title: '百兽嘉年华礼金',
    category: 'interact',
    description: '嘉宾云集！全场其他每位未破产玩家各自给你送上 250 金币红包！',
    effect: { kind: 'each_player_gives_you', amount: 250 },
  },
  {
    id: 'c_int_give_all_1',
    title: '豪华全席请你买单',
    category: 'interact',
    description: '宴会散场猜拳输掉！你请其他每位未破产玩家吃大餐，各支付 150 金币！',
    effect: { kind: 'you_give_each_player', amount: 150 },
  },
  {
    id: 'c_int_give_all_2',
    title: '动物园基金发红包',
    category: 'interact',
    description: '你化身大慈善家，向其他每位未破产玩家各派发 200 金币红包！',
    effect: { kind: 'you_give_each_player', amount: 200 },
  },
  {
    id: 'c_int_steal_2',
    title: '怪盗降临 · 劫富济贫',
    category: 'interact',
    description: '向全场现金最多的对手征收 400 金币收入自己囊中（若你为首富则无事）！',
    effect: { kind: 'steal_from_richest', amount: 400 },
  },

  // ================= 监狱、出狱券与位移事件卡（6 张） =================
  {
    id: 'c_jail_1',
    title: '误闯保护禁区 · 立马坐监',
    category: 'penalty',
    description: '巡逻警长当场查获！立即随机押送至【北境/南境收容监狱】停赛 3 回合！',
    effect: { kind: 'goto_jail' },
  },
  {
    id: 'c_jail_2',
    title: '违规投喂警报 · 立马坐监',
    category: 'penalty',
    description: '被监控拍到违规投喂！立即随机押送至【北境/南境收容监狱】反思 3 回合！',
    effect: { kind: 'goto_jail' },
  },
  {
    id: 'c_card_1',
    title: '特赦金牌 · 出狱券',
    category: 'reward',
    description: '获得 1 张【出狱券】！坐牢时可免费出狱，也可作价 500 金币卖给坐牢的对手！',
    effect: { kind: 'gain_jail_card' },
  },
  {
    id: 'c_card_2',
    title: '环保荣誉勋章 · 出狱券',
    category: 'reward',
    description: '动物保护协会颁发【出狱券】1 张！关键时刻免除 3 回合牢狱之灾！',
    effect: { kind: 'gain_jail_card' },
  },
  {
    id: 'c_move_1',
    title: '顺风热气球',
    category: 'reward',
    description: '乘风破浪！立即向前加速推进 3 步并触发落脚格事件！',
    effect: { kind: 'move_steps', delta: 3 },
  },
  {
    id: 'c_move_2',
    title: '泥泞滑坡倒退',
    category: 'penalty',
    description: '脚下一滑！被迫倒退 2 步！',
    effect: { kind: 'move_steps', delta: -2 },
  },
  // ================= 五色星辰奇遇卡（严格按稀有度配比：蓝1 / 黄1 / 红4 / 绿3 / 黑6） =================
  {
    id: 'c_star_blue_1',
    title: '星辰降临 · 传说蓝星（极稀有）',
    category: 'reward',
    description: '万中无一的深海神谕！先锁定你前方最近的一位玩家，再从他位置向前一格格搜寻最近动物免费收服/强夺！',
    effect: { kind: 'trigger_star', starColor: 'blue' },
  },
  {
    id: 'c_star_yellow_1',
    title: '星辰降临 · 传说黄星（极稀有）',
    category: 'reward',
    description: '罕见的冰原秘约！先锁定你后方最近的一位玩家，再从他位置向后一格格搜寻最近动物半价收服/强夺！',
    effect: { kind: 'trigger_star', starColor: 'yellow' },
  },
  {
    id: 'c_star_red_1',
    title: '星辰降临 · 红星战书',
    category: 'interact',
    description: '百兽热血沸腾！确认后立即挑选对手发起骑行动物决斗，胜者夺取败者坐骑！',
    effect: { kind: 'trigger_star', starColor: 'red' },
  },
  {
    id: 'c_star_red_2',
    title: '星辰降临 · 擂台挑战令',
    category: 'interact',
    description: '触发红星效果！确认后立即选定对手单挑，平局无事发生！',
    effect: { kind: 'trigger_star', starColor: 'red' },
  },
  {
    id: 'c_star_red_3',
    title: '星辰降临 · 宿命决斗令',
    category: 'interact',
    description: '战鼓再次擂响！确认后立即挑选对手发起骑行动物单挑，胜者当场夺走败者坐骑！',
    effect: { kind: 'trigger_star', starColor: 'red' },
  },
  {
    id: 'c_star_red_4',
    title: '星辰降临 · 血战征召',
    category: 'interact',
    description: '触发红星决斗！确认后即刻点名对手登上兽王擂台，狭路相逢勇者胜！',
    effect: { kind: 'trigger_star', starColor: 'red' },
  },
  {
    id: 'c_star_green_1',
    title: '星辰降临 · 绿星祝福',
    category: 'reward',
    description: '森林生机灌注！确认后当前骑行动物攻击力永久 +200！',
    effect: { kind: 'trigger_star', starColor: 'green' },
  },
  {
    id: 'c_star_green_2',
    title: '星辰降临 · 狂野觉醒',
    category: 'reward',
    description: '触发绿星力量！确认后立即强化当前骑行动物 +200 攻击力！',
    effect: { kind: 'trigger_star', starColor: 'green' },
  },
  {
    id: 'c_star_green_3',
    title: '星辰降临 · 苍翠战魂',
    category: 'reward',
    description: '自然之力沸腾！确认后立即触发绿星祝福，当前骑行动物攻击力永久 +200！',
    effect: { kind: 'trigger_star', starColor: 'green' },
  },
  {
    id: 'c_star_black_1',
    title: '星辰降临 · 黑星换乘',
    category: 'reward',
    description: '灵活应变！确认后立即从你的兽栏中自由切换当前骑行坐骑！',
    effect: { kind: 'trigger_star', starColor: 'black' },
  },
  {
    id: 'c_star_black_2',
    title: '星辰降临 · 御兽令旗',
    category: 'reward',
    description: '触发黑星效果！确认后可随时重新挑选最强的动物上阵骑行！',
    effect: { kind: 'trigger_star', starColor: 'black' },
  },
  {
    id: 'c_star_black_3',
    title: '星辰降临 · 坐骑点兵',
    category: 'reward',
    description: '触发黑星调遣！确认后立即切换备战动物，为接下来的决斗做足准备！',
    effect: { kind: 'trigger_star', starColor: 'black' },
  },
  {
    id: 'c_star_black_4',
    title: '星辰降临 · 驭兽整编',
    category: 'reward',
    description: '重整阵脚！确认后可立即从已有动物中重新任命当前骑行战兽！',
    effect: { kind: 'trigger_star', starColor: 'black' },
  },
  {
    id: 'c_star_black_5',
    title: '星辰降临 · 暗星变阵',
    category: 'reward',
    description: '触发黑星变阵！确认后立即切换出战坐骑，灵活应对各类擂台与强敌！',
    effect: { kind: 'trigger_star', starColor: 'black' },
  },
  {
    id: 'c_star_black_6',
    title: '星辰降临 · 兽栏轮换',
    category: 'reward',
    description: '召唤黑星指引！确认后可从名下动物中自由替换当前骑行坐骑！',
    effect: { kind: 'trigger_star', starColor: 'black' },
  },
  // ================= 十二生肖 & 斗兽棋精选主题卡（精简为高达成率核心卡） =================
  {
    id: 'c_zodiac_1',
    title: '十二生肖 · 新春压岁礼',
    category: 'reward',
    description: '拥有任意 1 只【十二生肖】动物即可领取 450 金币新春红包；暂未拥有也可得 150 金币祝贺奖！',
    effect: { kind: 'bonus_if_tag_count', tag: 'zodiac', minCount: 1, amount: 450, fallbackAmount: 150 },
  },
  {
    id: 'c_zodiac_2',
    title: '十二生肖 · 双星献瑞赏',
    category: 'reward',
    description: '名下拥有至少 2 只【十二生肖】动物，喜获 650 金币双福大奖；不足则得 180 金币安慰奖！',
    effect: { kind: 'bonus_if_tag_count', tag: 'zodiac', minCount: 2, amount: 650, fallbackAmount: 180 },
  },
  {
    id: 'c_dsq_1',
    title: '斗兽棋 · 双雄会盟奖',
    category: 'reward',
    description: '名下拥有至少 2 只【斗兽棋】棋子动物获赏 700 金币；不足亦可领 180 金币练兵费！',
    effect: { kind: 'bonus_if_tag_count', tag: 'douShouQi', minCount: 2, amount: 700, fallbackAmount: 180 },
  },
  // ================= 动态生态与战力结构奇遇卡（不绑定固定单一物种） =================
  {
    id: 'c_tier_giant',
    title: '巨兽殿堂 · 顶级战力赏',
    category: 'reward',
    description: '名下拥有至少 1 只高阶动物（基础战力 ≥800）获 500 金币门票分成；暂未拥有也可得 150 金币侦察补贴！',
    effect: { kind: 'bonus_if_price_tier', tier: 'high', minHighPrice: 800, minCount: 1, amount: 500, fallbackAmount: 150 },
  },
  {
    id: 'c_tier_tiny',
    title: '萌宠乐园 · 亲民人气赏',
    category: 'reward',
    description: '名下拥有至少 3 只亲民小动物（基础战力 ≤380）获 550 金币人气大奖；不足可得 160 金币游园礼！',
    effect: { kind: 'bonus_if_price_tier', tier: 'low', maxLowPrice: 380, minCount: 3, amount: 550, fallbackAmount: 160 },
  },
  {
    id: 'c_tier_contrast',
    title: '大小通吃 · 反差奇兵组合',
    category: 'reward',
    description: '同时拥有高阶强兽（≥700）与亲民小兽（≤350）各至少 1 只，赢取 600 金币组合奖；未齐亦可领 180 金币！',
    effect: { kind: 'bonus_if_price_tier', tier: 'contrast', minHighPrice: 700, maxLowPrice: 350, amount: 600, fallbackAmount: 180 },
  },
  {
    id: 'c_combo_sea_sky',
    title: '海陆空协同 · 双栖联合展',
    category: 'reward',
    description: '同时拥有【会飞翔】与【会游水】能力动物（单只兼备亦可）即获 580 金币联展奖金；不足得 160 金币！',
    effect: { kind: 'bonus_if_all_tags', tags: ['fly', 'swim'], amount: 580, fallbackAmount: 160 },
  },
  {
    id: 'c_combo_night_climb',
    title: '暗夜潜行团 · 夜游攀岩节',
    category: 'reward',
    description: '同时拥有【夜行】与【会爬树】能力动物（单只兼备亦可）即获 600 金币夜游分成；不足得 160 金币！',
    effect: { kind: 'bonus_if_all_tags', tags: ['nocturnal', 'climb'], amount: 600, fallbackAmount: 160 },
  },
  {
    id: 'c_weather_sync_1',
    title: '天时地利 · 生态共鸣赏',
    category: 'reward',
    description: '拥有符合【当前生态天气受益标签】或【当前所在格地形】的动物即可领 520 金币共鸣奖；否则领 160 金币补贴！',
    effect: { kind: 'bonus_weather_or_biome', mode: 'cash', amount: 520, fallbackAmount: 160 },
  },
  {
    id: 'c_weather_sync_2',
    title: '顺应天时 · 御兽战意觉醒',
    category: 'reward',
    description: '拥有符合【当前生态天气】或【当前地形】的动物且正在骑乘坐骑时，当前坐骑攻击力永久 +200（否则得 160 金币）！',
    effect: { kind: 'bonus_weather_or_biome', mode: 'buff_attack', amount: 200, fallbackAmount: 160 },
  },
  // ================= 更多玩法奇遇卡（动物园分红 / 通用强化 / 双倍集字 / 冲刺） =================
  {
    id: 'c_zoo_dividend',
    title: '百兽盛会 · 门票狂欢分红',
    category: 'reward',
    description: '动物园门票大卖！每拥有 1 只任意动物即得 220 金币分红（最高 2200 金币）！',
    effect: { kind: 'bonus_per_animal', amountPerAnimal: 220, maxCap: 2200 },
  },
  {
    id: 'c_zoo_elite_buff',
    title: '传奇铁匠 · 黄金马鞍锻造',
    category: 'reward',
    description: '工匠为你锻造黄金战鞍！当前骑行动物攻击力永久 +250（未骑行则得 200 金币）！',
    effect: { kind: 'buff_riding_attack', amount: 250 },
  },
  {
    id: 'c_word_double_monopoly',
    title: '双喜临门 · 大富翁双字卡',
    category: 'collect',
    description: '一口气连抽 2 张【动物大富翁】字牌，凑齐「动·物·大·富·翁」立领 1500 金币！',
    effect: { kind: 'collect_word_multi', setId: 'set_monopoly', count: 2 },
  },
  {
    id: 'c_word_double_forest',
    title: '福运连连 · 森林双字卡',
    category: 'collect',
    description: '连续抽取 2 张【森林之王】字牌！集齐「森·林·之·王」立领 1000 金币！',
    effect: { kind: 'collect_word_multi', setId: 'set_forest_king', count: 2 },
  },
  {
    id: 'c_word_all_sets_1',
    title: '齐心聚字 · 全套各补一字',
    category: 'collect',
    description: '幸运字神降临！为「动物大富翁」和「森林之王」两套字牌各智能补齐 1 个缺失字！',
    effect: { kind: 'collect_word_all_sets', countPerSet: 1 },
  },
  {
    id: 'c_word_smart_double_1',
    title: '字牌冲刺 · 优选双连抽',
    category: 'collect',
    description: '智能锁定你最接近集齐的那套字牌，一口气连抽 2 个缺失字（集齐即刻发奖）！',
    effect: { kind: 'collect_word_multi', count: 2 },
  },
  {
    id: 'c_wind_sprint',
    title: '高空顺风 · 疾速冲刺',
    category: 'reward',
    description: '乘风破浪！立刻额外向前冲刺 4 步并触发终点格事件！',
    effect: { kind: 'move_steps', delta: 4 },
  },
  // ================= 四角直飞动物主题抽奖卡（5 张，精选 ≤800 温和动物） =================
  {
    id: 'c_fly_sw',
    title: '西南航班 · 直飞森林动物',
    category: 'interact',
    description: '搭乘森林专机直飞【西南·森林角】附近的亲民动物处（≤800 金币）！无主可买，有主需付过路费！',
    effect: { kind: 'fly_to_animal', cornerNodeId: 'n_start', cornerLabel: '西南·森林角', maxPrice: 800 },
  },
  {
    id: 'c_fly_nw',
    title: '西北航班 · 直飞草原动物',
    category: 'interact',
    description: '乘热气球直飞【西北·草原角】附近的亲民动物处（≤800 金币）！可趁机收服或向主人缴费！',
    effect: { kind: 'fly_to_animal', cornerNodeId: 'seg_forest_14', cornerLabel: '西北·草原角', maxPrice: 800 },
  },
  {
    id: 'c_fly_ne',
    title: '东北航班 · 直飞山海动物',
    category: 'interact',
    description: '御风飞往【东北·山海角】附近的亲民动物处（≤800 金币）！未买即可抄底，已售则付过路费！',
    effect: { kind: 'fly_to_animal', cornerNodeId: 'seg_mount_6', cornerLabel: '东北·山海角', maxPrice: 800 },
  },
  {
    id: 'c_fly_se',
    title: '东南航班 · 直飞海岸动物',
    category: 'interact',
    description: '沿着海风空降【东南·海岸角】附近的亲民动物处（≤800 金币）！空地可买，他人领地付费！',
    effect: { kind: 'fly_to_animal', cornerNodeId: 'branch_b2_7', cornerLabel: '东南·海岸角', maxPrice: 800 },
  },
  {
    id: 'c_fly_rand',
    title: '滑翔翼奇遇 · 空降幸运动物',
    category: 'interact',
    description: '随风随机空降全图任意一只亲民动物处（≤800 金币）！无主可现场收服，有主支付对应过路费！',
    effect: { kind: 'fly_to_animal', cornerLabel: '全图任意角', maxPrice: 800 },
  },
  // ================= 高能趣味机制扩展卡（15 张：均贫富/换坐骑/坑进转盘/再投一次/免路费/半价券/追赶扶持） =================
  {
    id: 'c_wealth_avg',
    title: '共同富裕 · 现金均分大洗牌',
    category: 'interact',
    description: '天地大反转！全场所有未破产玩家的现金合并后平均分配，一秒拉平贫富差距！',
    effect: { kind: 'redistribute_wealth', mode: 'average_all' },
  },
  {
    id: 'c_wealth_tax_rich',
    title: '劫富济贫 · 首富慈善分红',
    category: 'interact',
    description: '全场现金最多的首富捐出 30% 现金，平均分给其余现金低于均值的玩家！',
    effect: { kind: 'redistribute_wealth', mode: 'tax_richest_to_poor', shareRate: 0.3 },
  },
  {
    id: 'c_swap_mount_1',
    title: '顺手牵羊 · 坐骑大互换',
    category: 'interact',
    description: '随机与一位拥有动物的对手互换当前出战骑行动物（连同格子领地归属一并交换）！',
    effect: { kind: 'swap_riding_random' },
  },
  {
    id: 'c_swap_mount_2',
    title: '伯乐点将 · 互换御驾坐骑',
    category: 'interact',
    description: '乾坤偷天！与随机一名对手交换彼此的骑行主将，瞬间扭转红星战力格局！',
    effect: { kind: 'swap_riding_random' },
  },
  {
    id: 'c_trap_loop_richest',
    title: '冤家路窄 · 送首富进魔鬼转盘',
    category: 'interact',
    description: '恶作剧大成功！立即将全场现金最多的对手传送进【南境魔鬼转盘】入口处兜风！',
    effect: { kind: 'send_opponent_loop', targetMode: 'richest' },
  },
  {
    id: 'c_trap_loop_random',
    title: '空间黑洞 · 拉对手进转盘',
    category: 'interact',
    description: '神秘旋涡把随机一名场上对手卷入【南境魔鬼转盘】入口，让他感受出圈挑战！',
    effect: { kind: 'send_opponent_loop', targetMode: 'random' },
  },
  {
    id: 'c_escape_loop_1',
    title: '紧急直升机 · 转盘空降救援',
    category: 'reward',
    description: '若你正困在【魔鬼转盘】，立即空降脱困到出口主线；若你在转盘外，则顺风加速 +3 步！',
    effect: { kind: 'escape_loop_or_boost', boostSteps: 3 },
  },
  {
    id: 'c_extra_turn_1',
    title: '乘胜追击 · 再投一次骰子',
    category: 'reward',
    description: '体力充沛挡不住！本回合结束后不轮换下家，立刻由你额外再掷一次骰子行动！',
    effect: { kind: 'extra_turn' },
  },
  {
    id: 'c_extra_turn_2',
    title: '神行太保 · 额外行动回合',
    category: 'reward',
    description: '双倍节奏来袭！确认后直接获得一次免费的额外掷骰行动机会！',
    effect: { kind: 'extra_turn' },
  },
  {
    id: 'c_buff_free_toll_1',
    title: '免路费通行证（×1）',
    category: 'reward',
    description: '获得 1 张【免过路费护身符】！踩到别人动物时可自由选择立即免单或自付留券！',
    effect: { kind: 'gain_buff_charge', buff: 'free_toll', count: 1 },
  },
  {
    id: 'c_buff_free_toll_2',
    title: '金牌免税护身符（×1）',
    category: 'reward',
    description: '获赠 1 张免过路费护身符，遇到巨兽高额过路费时可自选一键抵扣，小额可留着不用！',
    effect: { kind: 'gain_buff_charge', buff: 'free_toll', count: 1 },
  },
  {
    id: 'c_buff_half_buy_1',
    title: '驯兽半价优惠券（×1）',
    category: 'reward',
    description: '获得 1 张【半价购动物券】！买无主动物时可自选打五折或原价购买留给后面的巨兽！',
    effect: { kind: 'gain_buff_charge', buff: 'half_price_buy', count: 1 },
  },
  {
    id: 'c_buff_half_buy_2',
    title: '五折收服VIP特权（×1）',
    category: 'reward',
    description: '获得 1 张半价购兽券！买便宜动物可自选原价收服并留券，专门留给蓝鲸/神兽打五折！',
    effect: { kind: 'gain_buff_charge', buff: 'half_price_buy', count: 1 },
  },
  {
    id: 'c_catchup_animal',
    title: '后起之秀 · 驯兽扶持基金',
    category: 'reward',
    description: '若你的动物数未领先且 ≤ 场上均值，立赠 1 张【半价驯兽券】+ 150 金币；领跑者也可获 220 金币巡馆分红！',
    effect: { kind: 'bonus_catch_up', mode: 'animal_lag', rewardAmount: 150, fallbackAmount: 220, bonusHalfCoupon: true },
  },
  {
    id: 'c_catchup_cash',
    title: '雪中送炭 · 生态周转金库',
    category: 'reward',
    description: '若你当前现金少于场上平均值，立刻获拨 480 金币助跑周转金；现金充裕者亦获 200 金币稳健红利！',
    effect: { kind: 'bonus_catch_up', mode: 'cash_lag', rewardAmount: 480, fallbackAmount: 200 },
  },
  // ================= 不幸失去骑行动物卡（2 张，未骑行时平安无事） =================
  {
    id: 'c_kill_mount_1',
    title: '意外陨落 · 坐骑阵亡',
    category: 'penalty',
    description: '坏消息！你当前的骑行动物遭遇意外不幸阵亡（领地恢复无主）；若暂未骑行则平安无事发生！',
    effect: { kind: 'kill_riding_animal' },
  },
  {
    id: 'c_kill_mount_2',
    title: '绝境迷雾 · 坐骑失踪',
    category: 'penalty',
    description: '坐骑误入迷雾走散阵亡（释放对应格子）；若身上没有骑行动物则完全无事发生！',
    effect: { kind: 'kill_riding_animal' },
  },
  // ================= 捡到钻石奖励卡（2 张，每张奖励 +1000） =================
  {
    id: 'c_diamond_1',
    title: '💎 意外惊喜 · 捡到璀璨钻石',
    category: 'reward',
    description: '运气爆棚！你在探险路上捡到一颗闪耀的璀璨钻石，立刻折现奖励 +1000 金币！',
    effect: { kind: 'bonus_flat', amount: 1000 },
  },
  {
    id: 'c_diamond_2',
    title: '💎 天降横财 · 拾获天然大钻石',
    category: 'reward',
    description: '光芒万丈！你拾获一颗稀世罕见的天然大钻石，直接进账奖励 +1000 金币！',
    effect: { kind: 'bonus_flat', amount: 1000 },
  },
  // ================= 主动点名狙击强互动卡（6 张，可手动挑选特定对手下手） =================
  {
    id: 'c_target_swap_1',
    title: '🎯 精准牵羊 · 指定交换坐骑',
    category: 'interact',
    description: '高能点名！亲自挑选场上任意一位有坐骑的对手，强行把你的骑行动物（含领地）与对方互换！',
    effect: { kind: 'swap_riding_target' },
  },
  {
    id: 'c_target_swap_2',
    title: '🎯 王牌截胡 · 强制易主坐骑',
    category: 'interact',
    description: '确认后可亲手锁定一位目标对手，将对方的当前骑行动物收归自己名下（互换领地）！',
    effect: { kind: 'swap_riding_target' },
  },
  {
    id: 'c_target_loop_1',
    title: '🎯 精准空投 · 指定送进转盘',
    category: 'interact',
    description: '恶魔指针！由你亲手挑选一位威胁最大的对手，直接把他传送到【南境魔鬼转盘】内兜圈！',
    effect: { kind: 'send_opponent_loop_target' },
  },
  {
    id: 'c_target_loop_2',
    title: '🎯 时空放逐 · 点名流放转盘',
    category: 'interact',
    description: '指定一名场上对手，立即打入【南境魔鬼转盘】承受陷阱洗礼！',
    effect: { kind: 'send_opponent_loop_target' },
  },
  {
    id: 'c_target_steal_1',
    title: '🎯 赏金追缴 · 指定收取保护费',
    category: 'interact',
    description: '挑选任意一位对手，向其强行征收 350 金币赏金（对方现金不足有多少扣多少）！',
    effect: { kind: 'steal_cash_target', amount: 350 },
  },
  {
    id: 'c_target_steal_2',
    title: '🎯 霸王借贷 · 指定索取金币',
    category: 'interact',
    description: '锁定一位富裕对手，立即向其索要 400 金币补给费！',
    effect: { kind: 'steal_cash_target', amount: 400 },
  },
  {
    id: 'c_debuff_100',
    title: '🥀 旅途疲惫 · 坐骑攻击 -120',
    category: 'penalty',
    description: '连日奔波让你的骑行动物体力透支，攻击力永久降低 120（底线保留 100）！',
    effect: { kind: 'debuff_riding_attack', amount: 120 },
  },
  {
    id: 'c_target_debuff_150',
    title: '🎯 精准削弱 · 对手坐骑 -200',
    category: 'interact',
    description: '战术麻痹箭就绪！确认后亲自挑选一位有坐骑的对手，使其骑行动物攻击力永久降低 200（底线保留 100）！',
    effect: { kind: 'debuff_opponent_riding_target', amount: 200 },
  },
  // 原「困难炼狱」6 张高压危机卡：已合并入经典 / 混乱 / 困难卡池，困难模式下大幅提高抽取权重
  {
    id: 'c_hc_tax_25',
    title: '😈 炼狱税官 · 现金重税 25%',
    category: 'penalty',
    description: '突发税务稽查！生态税官突袭查账，立即强制征收你当前现金的 25%（最低 200 金币）！',
    effect: { kind: 'penalty_cash_percent', percent: 25, minAmount: 200 },
    hardcoreOnly: true,
  },
  {
    id: 'c_hc_tax_30',
    title: '😈 暴风抄家 · 现金重税 30%',
    category: 'penalty',
    description: '危机突袭！风暴席卷金库，直接没收当前现金的 30%（最低 250 金币）！',
    effect: { kind: 'penalty_cash_percent', percent: 30, minAmount: 250 },
    hardcoreOnly: true,
  },
  {
    id: 'c_hc_debuff_150',
    title: '😈 诅咒虚弱 · 坐骑攻击 -150',
    category: 'penalty',
    description: '剧毒荆棘突现！毒刺划伤你的骑行动物，使其攻击力永久降低 150（底线保留 100）！',
    effect: { kind: 'debuff_riding_attack', amount: 150 },
    hardcoreOnly: true,
  },
  {
    id: 'c_hc_debuff_200',
    title: '😈 战意衰败 · 坐骑攻击 -200',
    category: 'penalty',
    description: '黑暗诅咒降临！你的骑行动物陷入疲惫，攻击力永久下滑 200（底线保留 100）！',
    effect: { kind: 'debuff_riding_attack', amount: 200 },
    hardcoreOnly: true,
  },
  {
    id: 'c_hc_self_loop',
    title: '😈 空间塌陷 · 堕入魔鬼转盘',
    category: 'penalty',
    description: '脚下裂开传送门！确认后你将被直接丢进【南境魔鬼转盘】内绕圈！',
    effect: { kind: 'self_to_loop' },
    hardcoreOnly: true,
  },
  {
    id: 'c_hc_animal_fee',
    title: '😈 高压瘟疫检疫费（每兽 120）',
    category: 'penalty',
    description: '全图生态戒严！名下每饲养 1 只动物需缴纳 120 金币高额检疫税！',
    effect: { kind: 'penalty_per_animal', amountPerAnimal: 120 },
    hardcoreOnly: true,
  },
];

/** 开启「红星双打组队」且场上人数 > 4 时额外并入奇遇卡池的 2 张混双与契约专属卡 */
export const TEAM_DUEL_CHANCE_CARDS: ChanceCardDef[] = [
  {
    id: 'c_balance_team_duel',
    title: '🎭 强弱平衡大乱斗',
    category: 'interact',
    description:
      '混双擂台开启！立即由总资产【第1名 + 倒数第1名】VS【第2名 + 倒数第2名】展开 2v2 决斗（不夺兽），胜队每人获 +300 金币与坐骑 +100 攻！',
    effect: { kind: 'balance_team_duel' },
    teamDuelPoolOnly: true,
  },
  {
    id: 'c_fate_bond',
    title: '🤝 福祸相依契约',
    category: 'interact',
    description:
      '指定一名对手绑定 1 轮契约！期间奇遇/宝箱/过路费盈亏一人一半（奇数收益你拿大头、奇数扣款你少出1块；不够扣可一起破产），入魔鬼转盘更会拽着他一起转！',
    effect: { kind: 'fate_bond_target' },
    teamDuelPoolOnly: true,
  },
];

/** 高压惩罚危机卡集合（经典 / 混乱 / 困难卡池均包含，困难模式中权重显著提升） */
export const HARDCORE_CHANCE_CARDS: ChanceCardDef[] = CHANCE_CARDS.filter((c) => c.hardcoreOnly);

/** 开启「策略手牌槽」模式后并入奇遇卡池的 41 张主动策略卡（按 4/4/4/4/3/3/3/3/2/2/2/2/2/2/1 梯度分布） */
export const STRATEGY_CHANCE_CARDS: ChanceCardDef[] = STRATEGY_CARD_LIST.flatMap((meta) =>
  Array.from({ length: meta.poolCount }, (_, idx) => ({
    id: `c_strat_${meta.kind}_${idx + 1}`,
    title: `策略手牌 · ${meta.emoji} ${meta.name}`,
    category: meta.category,
    description: `【${meta.tierLabel}】加入策略手牌栏（上限 3 张，满槽时可自选替换或放弃）：${meta.description}`,
    effect: { kind: 'gain_strategy_card', cardKind: meta.kind },
    strategyPoolOnly: true,
  }))
);

function isPunitiveEffect(card: ChanceCardDef): boolean {
  if (card.category === 'penalty') return true;
  const k = card.effect.kind;
  return (
    k === 'goto_jail' ||
    k === 'kill_riding_animal' ||
    k === 'you_give_each_player' ||
    k === 'penalty_cash_percent' ||
    k === 'debuff_riding_attack' ||
    k === 'self_to_loop' ||
    (k === 'move_steps' && card.effect.delta < 0)
  );
}

type NightHuntBucket = 'red' | 'black' | 'buff' | 'debuff' | 'green' | 'rest';

/** 暗夜狩猎季奇遇卡池分层目标占比：红星 26% 最高，黑/绿/加减攻协同组共 28%，常规/互换/策略卡 46% */
const NIGHT_HUNT_BUCKET_SHARES: Record<NightHuntBucket, number> = {
  red: 0.26,
  black: 0.095,
  buff: 0.07,
  debuff: 0.065,
  green: 0.05,
  rest: 0.46,
};

const NIGHT_HUNT_STRATEGY_COMBAT_KINDS = new Set<StrategyCardKind>([
  'duel_challenge',
  'team_duel_challenge',
  'power_rage',
  'cull_animal',
  'swap_mount',
]);

/** 狂风季风季期间偏重机动与控制类的策略手牌（权重额外 ×1.5 倍） */
const MONSOON_MOBILITY_STRATEGY_KINDS = new Set<StrategyCardKind>([
  'remote_dice',
  'double_dice',
  'swap_position',
  'freeze_turn',
  'slow_curse',
  'odd_dice',
  'even_dice',
]);

function resolveNightHuntBucket(card: ChanceCardDef): NightHuntBucket {
  if (card.effect.kind === 'trigger_star') {
    if (card.effect.starColor === 'red') return 'red';
    if (card.effect.starColor === 'black') return 'black';
    if (card.effect.starColor === 'green') return 'green';
  }
  if (card.effect.kind === 'buff_riding_attack') return 'buff';
  if (
    card.effect.kind === 'debuff_riding_attack' ||
    card.effect.kind === 'debuff_opponent_riding_target'
  ) {
    return 'debuff';
  }
  return 'rest';
}

function calcModeCardWeight(
  card: ChanceCardDef,
  mode: ChanceCardMode,
  isFixedTeam = false
): number {
  const isBlackStar = card.effect.kind === 'trigger_star' && card.effect.starColor === 'black';
  const blackBoost = isFixedTeam && isBlackStar ? 1.5 : 1.0;
  if (mode === 'classic') {
    // 经典模式开启策略手牌时按 41 张池容量等比回调单卡权重，避免挤占传统奇遇体验（约 11.0%）
    return (card.strategyPoolOnly ? 0.41 : 1.0) * blackBoost;
  }
  const punitive = isPunitiveEffect(card);
  if (mode === 'hardcore') {
    if (card.hardcoreOnly) return 5.5;
    if (punitive) return 4.2;
    if (card.strategyPoolOnly) return 0.63;
    if (isBlackStar) return 1.0 * blackBoost;
    if (card.category === 'interact') return 1.0;
    return 0.45; // 困难模式明显压低白给奖励卡占比，惩罚类占比显著超过半数
  }
  if (mode === 'chaos') {
    if (card.strategyPoolOnly) return 0.79;
    if (isBlackStar) return 1.0 * blackBoost;
    if (card.category === 'interact') return 4.5;
    if (punitive) return 1.1;
    return 0.65;
  }
  // welfare 模式：大幅提升奖励/集字权重，极少出现恶性惩罚
  if (card.strategyPoolOnly) return 0.79;
  if (punitive) return 0.15;
  if (isBlackStar) return 1.0 * blackBoost;
  if (card.category === 'reward' || card.category === 'collect') return 3.2;
  return 1.0;
}

function pickWeightedItem<T>(items: T[], weights: number[], rng: () => number): T {
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  let r = rng() * totalWeight;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

/** 按选定的抽奖卡模式（classic / hardcore / chaos / welfare）加权抽卡，支持策略手牌、红星双打、固定组队黑星提升、魔王围猎过滤与暗夜狩猎季分层战斗强化 */
export function pickChanceCardByMode(
  mode: ChanceCardMode = 'classic',
  rng: () => number = Math.random,
  enableStrategyCards = false,
  weatherId?: EcoWeatherId | null,
  enableTeamDuel = false,
  isFixedTeam = false,
  isBossHunt = false
): ChanceCardDef {
  const rawBasePool =
    mode === 'welfare' ? CHANCE_CARDS.filter((c) => !c.hardcoreOnly) : CHANCE_CARDS;
  const filteredBase = isBossHunt
    ? rawBasePool.filter((c) => c.effect.kind !== 'redistribute_wealth')
    : rawBasePool;
  const basePool = enableTeamDuel ? [...filteredBase, ...TEAM_DUEL_CHANCE_CARDS] : filteredBase;
  const activeStrategyChanceCards = enableTeamDuel
    ? STRATEGY_CHANCE_CARDS
    : STRATEGY_CHANCE_CARDS.filter(
        (c) => !(c.effect.kind === 'gain_strategy_card' && c.effect.cardKind === 'team_duel_challenge')
      );
  const pool = enableStrategyCards ? [...basePool, ...activeStrategyChanceCards] : basePool;
  const isNightHunt = weatherId === 'night_hunt';

  if (mode === 'classic' && !enableStrategyCards && !isNightHunt && !isFixedTeam) {
    return pool[Math.floor(rng() * pool.length)];
  }

  if (isNightHunt) {
    // 暗夜狩猎季期间采用分层目标配比，确保全模式下红星保持 26% 最高；固定组队下适当上调黑星桶概率
    const buckets: Record<NightHuntBucket, { cards: ChanceCardDef[]; weights: number[]; total: number }> = {
      red: { cards: [], weights: [], total: 0 },
      black: { cards: [], weights: [], total: 0 },
      buff: { cards: [], weights: [], total: 0 },
      debuff: { cards: [], weights: [], total: 0 },
      green: { cards: [], weights: [], total: 0 },
      rest: { cards: [], weights: [], total: 0 },
    };

    for (const card of pool) {
      const bucketKey = resolveNightHuntBucket(card);
      let w = calcModeCardWeight(card, mode, isFixedTeam);
      if (bucketKey === 'rest') {
        const isRestCombat =
          card.effect.kind === 'swap_riding_random' ||
          card.effect.kind === 'swap_riding_target' ||
          card.effect.kind === 'balance_team_duel' ||
          (card.effect.kind === 'gain_strategy_card' &&
            NIGHT_HUNT_STRATEGY_COMBAT_KINDS.has(card.effect.cardKind));
        if (isRestCombat) {
          w *= 2.5;
        }
      }
      if (w > 0) {
        const b = buckets[bucketKey];
        b.cards.push(card);
        b.weights.push(w);
        b.total += w;
      }
    }

    const activeKeys = (Object.keys(NIGHT_HUNT_BUCKET_SHARES) as NightHuntBucket[]).filter(
      (k) => buckets[k].total > 0
    );
    const chosenKey = pickWeightedItem(
      activeKeys,
      activeKeys.map((k) =>
        isFixedTeam && k === 'black'
          ? NIGHT_HUNT_BUCKET_SHARES[k] * 1.25
          : NIGHT_HUNT_BUCKET_SHARES[k]
      ),
      rng
    );
    const chosenBucket = buckets[chosenKey];
    return pickWeightedItem(chosenBucket.cards, chosenBucket.weights, rng);
  }

  if (weatherId === 'monsoon' && enableStrategyCards) {
    // 狂风季风季启用策略手牌时：严格分层锁定 35% 策略卡出率，机动/控制类策略卡权重 ×1.5
    if (rng() < MONSOON_STRATEGY_CARD_SHARE) {
      const stratWeights = activeStrategyChanceCards.map((card) => {
        let w = calcModeCardWeight(card, mode, isFixedTeam);
        if (
          card.effect.kind === 'gain_strategy_card' &&
          MONSOON_MOBILITY_STRATEGY_KINDS.has(card.effect.cardKind)
        ) {
          w *= 1.5;
        }
        return w;
      });
      return pickWeightedItem(activeStrategyChanceCards, stratWeights, rng);
    }
    if (mode === 'classic' && !isFixedTeam) {
      return basePool[Math.floor(rng() * basePool.length)];
    }
    const baseWeights = basePool.map((card) => calcModeCardWeight(card, mode, isFixedTeam));
    return pickWeightedItem(basePool, baseWeights, rng);
  }

  const weights = pool.map((card) => calcModeCardWeight(card, mode, isFixedTeam));
  return pickWeightedItem(pool, weights, rng);
}

/** 幸运大抽奖外圈大类枚举（精细拆分为 20 个纯净大类，避免多个互不相关效果混装） */
export type ChanceWheelCategory =
  | 'cash'
  | 'all_give'
  | 'you_give'
  | 'wealth_balance'
  | 'swap_pos'
  | 'strategy'
  | 'theme_bond'
  | 'eco_synergy'
  | 'star'
  | 'extra_turn'
  | 'penalty'
  | 'jail'
  | 'loop_trap'
  | 'mount_hurt'
  | 'target_snipe'
  | 'swap_mount'
  | 'buff_privilege'
  | 'mount_atk'
  | 'fly_boost'
  | 'collect_word';

/** 根据奇遇卡效果精确归类至外圈转盘大类（使用 never 穷举校验防止新增卡型遗漏） */
export function resolveChanceWheelCategory(card: ChanceCardDef): ChanceWheelCategory {
  const eff = card.effect;
  switch (eff.kind) {
    case 'gain_strategy_card':
      return 'strategy';
    case 'swap_position_random':
      return 'swap_pos';
    case 'each_player_gives_you':
      return 'all_give';
    case 'you_give_each_player':
      return 'you_give';
    case 'redistribute_wealth':
    case 'steal_from_richest':
      return 'wealth_balance';
    case 'trigger_star':
    case 'balance_team_duel':
      return 'star';
    case 'extra_turn':
      return 'extra_turn';
    case 'goto_jail':
      return 'jail';
    case 'self_to_loop':
    case 'send_opponent_loop':
      return 'loop_trap';
    case 'kill_riding_animal':
    case 'debuff_riding_attack':
      return 'mount_hurt';
    case 'penalty_flat':
    case 'penalty_per_animal':
    case 'penalty_if_missing_tag':
    case 'penalty_if_missing_any_tag':
    case 'penalty_monoculture':
    case 'penalty_cash_percent':
      return 'penalty';
    case 'steal_cash_target':
    case 'send_opponent_loop_target':
    case 'debuff_opponent_riding_target':
    case 'fate_bond_target':
      return 'target_snipe';
    case 'swap_riding_random':
    case 'swap_riding_target':
      return 'swap_mount';
    case 'buff_riding_attack':
      return 'mount_atk';
    case 'gain_jail_card':
    case 'gain_buff_charge':
      return 'buff_privilege';
    case 'fly_to_animal':
    case 'escape_loop_or_boost':
      return 'fly_boost';
    case 'move_steps':
      return eff.delta < 0 ? 'penalty' : 'fly_boost';
    case 'collect_word':
    case 'collect_word_multi':
    case 'collect_word_all_sets':
      return 'collect_word';
    case 'bonus_if_tag_count':
    case 'bonus_if_riding_tag':
    case 'bonus_per_tag':
    case 'bonus_if_has_tag':
      if (eff.tag === 'zodiac' || eff.tag === 'douShouQi') return 'theme_bond';
      return 'cash';
    case 'bonus_if_all_tags':
      return 'theme_bond';
    case 'bonus_per_unique_biome':
    case 'bonus_if_price_tier':
    case 'bonus_weather_or_biome':
    case 'bonus_catch_up':
    case 'bonus_dice_gamble':
      return 'eco_synergy';
    case 'bonus_per_animal':
    case 'bonus_if_has_category':
    case 'bonus_flat':
    case 'all_players_bonus':
      return 'cash';
    default: {
      const _exhaustive: never = eff;
      void _exhaustive;
      return 'cash';
    }
  }
}
