import { buildAnimals, type CompactAnimalTuple } from './helper.js';

// 海洋与水生生物（18 种）：大白鲨 1350 居首，其余按战力阶梯排布，主力 <= 600
const AQUATIC_ROWS: CompactAnimalTuple[] = [
  ['a_great_white', '大白鲨', 'Great White Shark', 'ocean', 'legendary', 1350, ['carnivore', 'swim', 'fast', 'giant', 'endangered'], '🦈', '远洋顶级掠食者，嗅觉能感知几公里外的气息。'],
  ['a_giant_squid', '大王乌贼', 'Giant Squid', 'ocean', 'epic', 660, ['carnivore', 'swim', 'giant', 'nocturnal'], '🦑', '深海神秘巨怪，能与抹香鲸展开殊死搏斗。'],
  ['a_electric_eel', '电鳗', 'Electric Eel', 'wetland', 'epic', 650, ['carnivore', 'swim', 'venom'], '🐍', '能释放数百伏特高压电流的淡水高压电厂。'],
  ['a_king_crab', '帝王蟹', 'King Crab', 'polar', 'rare', 560, ['omnivore', 'swim', 'polar'], '🦀', '全蟹族唯一代表，长腿横行冰海的装甲巨蟹。'],
  ['a_manta_ray', '魔鬼鱼', 'Manta Ray', 'ocean', 'rare', 540, ['omnivore', 'swim', 'giant', 'endangered'], '🐟', '海底飞毯般展翼滑翔的海洋精灵。'],
  ['a_mantis_shrimp', '螳螂虾', 'Mantis Shrimp', 'ocean', 'rare', 520, ['carnivore', 'swim', 'fast'], '🦐', '全虾族代表，出拳速度堪比子弹。'],
  ['a_octopus', '章鱼', 'Octopus', 'ocean', 'common', 360, ['carnivore', 'swim'], '🐙', '拥有九个大脑与三颗心脏的海洋变形智者。'],
  ['a_jellyfish', '水母', 'Jellyfish', 'ocean', 'common', 260, ['carnivore', 'swim', 'venom'], '🪼', '晶莹剔透却藏着致命毒刺的海洋漂流者。'],
  ['a_horseshoe_crab', '中国鲎', 'Horseshoe Crab', 'ocean', 'rare', 260, ['omnivore', 'swim', 'endangered'], '🦀', '流淌蓝色血液的远古海洋守望者。'],
  ['a_giant_clam', '大砗磲', 'Giant Clam', 'ocean', 'rare', 260, ['omnivore', 'swim', 'giant', 'endangered'], '🐚', '全贝族代表，双壳如巨盾重达数百斤。'],
  ['a_nautilus', '鹦鹉螺', 'Nautilus', 'ocean', 'rare', 240, ['carnivore', 'swim', 'endangered'], '🐚', '存活五亿年的深海活化石，螺旋壳无比坚固。'],
  ['a_sea_urchin', '海胆', 'Sea Urchin', 'ocean', 'common', 220, ['herbivore', 'swim', 'venom'], '🟣', '满身硬刺贴附礁石，踩中酸爽无比。'],
  ['a_koi', '锦鲤', 'Koi Carp', 'wetland', 'common', 200, ['omnivore', 'swim'], '🎏', '全鱼族唯一代表，象征好运与富贵的水中祥瑞。'],
  ['a_sea_anemone', '海葵', 'Sea Anemone', 'ocean', 'common', 180, ['carnivore', 'swim', 'venom'], '🪸', '绽放如海中花朵的固着捕食者。'],
  ['a_starfish', '海星', 'Starfish', 'ocean', 'common', 160, ['carnivore', 'swim'], '⭐', '失去腕足也能再生的神奇海洋星辰。'],
  ['a_sea_cucumber', '海参', 'Sea Cucumber', 'ocean', 'common', 150, ['omnivore', 'swim'], '🥒', '海底翻沙清道夫，遇险会吐出内脏逃生。'],
  ['a_coral', '红珊瑚', 'Coral', 'ocean', 'common', 140, ['omnivore', 'swim', 'endangered'], '🪸', '构筑海底热带雨林的海洋建筑群落。'],
  ['a_sea_sponge', '海绵', 'Sea Sponge', 'ocean', 'common', 100, ['omnivore', 'swim'], '🧽', '结构最原始的多细胞过滤清洁工。'],
];

export const AQUATICS = buildAnimals('aquatic', AQUATIC_ROWS);
