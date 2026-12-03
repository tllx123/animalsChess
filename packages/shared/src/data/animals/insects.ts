import { buildAnimals, type CompactAnimalTuple } from './helper.js';

// 昆虫与节肢/无脊椎生物（17 种）：整体按真实体型与战力梯度定位在 100 ~ 280 区间（低于猫狗猛兽）
const INSECT_ROWS: CompactAnimalTuple[] = [
  ['i_scorpion', '帝王蝎', 'Emperor Scorpion', 'forest', 'rare', 280, ['carnivore', 'venom', 'nocturnal'], '🦂', '双螯厚重、尾钩高举的暗夜重装战士。'],
  ['i_centipede', '红头蜈蚣', 'Centipede', 'forest', 'rare', 280, ['carnivore', 'venom', 'nocturnal', 'fast'], '🪱', '百足奔袭、毒颚致命的林下多足战神。'],
  ['i_spider', '狼蛛', 'Tarantula Spider', 'forest', 'rare', 260, ['carnivore', 'venom', 'nocturnal', 'climb'], '🕷️', '全蛛族唯一代表，森林地面的毛茸茸猎手。'],
  ['i_mantis', '兰花螳螂', 'Orchid Mantis', 'forest', 'common', 260, ['carnivore', 'climb', 'fly'], '🦗', '挥舞双刀伏击猎物的优雅刺客。'],
  ['i_tardigrade', '水熊虫', 'Tardigrade', 'polar', 'rare', 240, ['omnivore', 'polar', 'swim'], '🐻', '能在太空真空与极寒沸水中存活的最强微生兽。'],
  ['i_dragonfly', '蜻蜓', 'Dragonfly', 'wetland', 'common', 240, ['carnivore', 'fly', 'fast'], '🪰', '捕猎成功率高达九成五的空中王牌飞行员。'],
  ['i_hercules_beetle', '独角仙', 'Hercules Beetle', 'forest', 'common', 220, ['herbivore', 'fly', 'climb'], '🪲', '昆虫界大力士，能举起自身体重数百倍的重物。'],
  ['i_locust', '沙漠蝗虫', 'Desert Locust', 'savanna', 'common', 180, ['herbivore', 'fly', 'desert', 'fast'], '🦗', '耐旱且具备强大飞跃能力的沙海行者。'],
  ['i_honeybee', '蜜蜂', 'Honeybee', 'savanna', 'common', 160, ['herbivore', 'fly', 'venom'], '🐝', '全蜂族唯一代表，勤劳的生态授粉工兵。'],
  ['i_dung_beetle', '屎壳郎', 'Dung Beetle', 'savanna', 'common', 160, ['omnivore', 'desert', 'fly'], '🪲', '顺着银河星光推球前行的沙漠古神象征。'],
  ['i_butterfly', '蓝蝴蝶', 'Morpho Butterfly', 'forest', 'common', 140, ['herbivore', 'fly', 'endangered'], '🦋', '全蝶蛾类唯一代表，翅膀闪烁梦幻金属蓝。'],
  ['i_ant', '切叶蚁', 'Leafcutter Ant', 'forest', 'common', 130, ['herbivore', 'climb'], '🐜', '全蚁族唯一代表，地下蘑菇种植大师。'],
  ['i_stick_insect', '竹节虫', 'Stick Insect', 'forest', 'common', 130, ['herbivore', 'climb', 'nocturnal'], '🌿', '完美伪装成树枝躲避天敌。'],
  ['i_cicada', '知了', 'Cicada', 'forest', 'common', 120, ['herbivore', 'climb', 'fly'], '🪲', '地下蛰伏数年只为夏日树梢放歌。'],
  ['i_ladybug', '七星瓢虫', 'Ladybug', 'forest', 'common', 120, ['carnivore', 'fly', 'climb'], '🐞', '蚜虫克星，圆滚滚的红色护卫小将。'],
  ['i_firefly', '萤火虫', 'Firefly', 'wetland', 'common', 100, ['carnivore', 'fly', 'nocturnal'], '✨', '夏夜森林中提着冷光灯笼飞舞的浪漫使者。'],
  ['i_snail', '蜗牛', 'Snail', 'forest', 'common', 80, ['herbivore', 'climb'], '🐌', '背着螺旋房子慢悠悠爬上树叶的旅行者。'],
];

export const INSECTS = buildAnimals('insect', INSECT_ROWS);
