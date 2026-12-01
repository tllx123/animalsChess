import { buildAnimals, type CompactAnimalTuple } from './helper.js';

// 爬行与两栖类（8 种）：东方神龙与湾鳄领衔，按自然与神兽战力排布
const REPTILE_ROWS: CompactAnimalTuple[] = [
  ['r_dragon', '东方神龙', 'Chinese Dragon', 'mountain', 'legendary', 1450, ['zodiac', 'fly', 'swim', 'carnivore', 'endangered'], '🐉', '十二生肖唯一传说神兽，腾云驾雾、呼风唤雨。'],
  ['r_saltwater_croc', '湾鳄', 'Saltwater Crocodile', 'wetland', 'legendary', 1280, ['carnivore', 'swim', 'giant'], '🐊', '全鳄族唯一代表，死亡翻滚威力无人能挡。'],
  ['r_komodo', '科莫多巨蜥', 'Komodo Dragon', 'savanna', 'epic', 920, ['carnivore', 'venom', 'giant', 'endangered'], '🦎', '地球现存最大蜥蜴，唾液含剧毒。'],
  ['r_king_cobra', '眼镜王蛇', 'King Cobra', 'forest', 'epic', 760, ['zodiac', 'carnivore', 'venom', 'climb', 'swim'], '🐍', '全蛇族唯一代表，不仅能游泳还会攀爬树干。'],
  ['r_poison_frog', '黄金箭毒蛙', 'Golden Poison Frog', 'forest', 'rare', 420, ['carnivore', 'venom', 'climb', 'endangered'], '🐸', '全蛙族唯一代表，剧毒亮黄雨林小精灵。'],
  ['r_sea_turtle', '绿海龟', 'Green Sea Turtle', 'ocean', 'common', 400, ['herbivore', 'swim', 'endangered'], '🐢', '全龟族唯一代表，横跨大洋的海洋长寿使者。'],
  ['r_chameleon', '变色龙', 'Chameleon', 'forest', 'common', 280, ['carnivore', 'climb'], '🦎', '双眼独立旋转、长舌弹射的树栖伪装大师。'],
  ['r_axolotl', '美西螈', 'Axolotl', 'wetland', 'common', 260, ['carnivore', 'swim', 'endangered'], '🦎', '永远保持幼态微笑、肢体可再生的六角恐龙。'],
];

export const REPTILES = buildAnimals('reptile', REPTILE_ROWS);
