import { buildAnimals, type CompactAnimalTuple } from './helper.js';

// 飞禽鸟类（26 种）：按自然界战斗力梯队排序（主力 <= 600）
const BIRD_ROWS: CompactAnimalTuple[] = [
  ['b_golden_eagle', '金雕', 'Golden Eagle', 'mountain', 'epic', 780, ['carnivore', 'fly', 'fast', 'endangered'], '🦅', '鹰隼家族唯一代表，苍穹霸主。'],
  ['b_ostrich', '非洲鸵鸟', 'Ostrich', 'savanna', 'rare', 580, ['omnivore', 'fast', 'giant', 'desert'], '🦤', '现存最大鸟类，虽不会飞但踢击威力惊人。'],
  ['b_penguin', '帝企鹅', 'Emperor Penguin', 'polar', 'rare', 500, ['carnivore', 'swim', 'polar', 'endangered'], '🐧', '南极冰原的绅士，水下游泳速度极快。'],
  ['b_albatross', '信天翁', 'Wandering Albatross', 'polar', 'rare', 380, ['carnivore', 'fly', 'swim', 'polar', 'fast', 'endangered'], '🕊️', '拥有现存鸟类最大翼展的冰海滑翔之王。'],
  ['b_owl', '猫头鹰', 'Owl', 'forest', 'rare', 360, ['carnivore', 'fly', 'nocturnal'], '🦉', '夜间无声飞行的暗夜捕猎大师。'],
  ['b_shoebill', '鲸头鹳', 'Shoebill', 'wetland', 'rare', 360, ['carnivore', 'fly', 'swim', 'endangered'], '🦤', '呆立沼泽如雕像，捕食小鳄毫不手软。'],
  ['b_frigatebird', '军舰鸟', 'Frigatebird', 'ocean', 'rare', 360, ['carnivore', 'fly', 'fast'], '🐦‍⬛', '拥有鲜红喉囊、驰骋远洋的空中海盗。'],
  ['b_crane', '丹顶鹤', 'Crane', 'wetland', 'rare', 340, ['omnivore', 'fly', 'swim', 'endangered'], '🕊️', '湿地仙禽，长寿与高洁的象征。'],
  ['b_swan', '白天鹅', 'Swan', 'wetland', 'common', 300, ['herbivore', 'fly', 'swim'], '🦢', '优雅水面贵族，护巢时战斗力不容小觑。'],
  ['b_pelican', '白鹈鹕', 'Pelican', 'wetland', 'common', 300, ['carnivore', 'fly', 'swim'], '🦆', '巨大喉囊堪比便携式大网兜。'],
  ['b_rooster', '大公鸡', 'Rooster', 'savanna', 'common', 300, ['zodiac', 'omnivore'], '🐓', '每日准时打鸣的农庄霸主。'],
  ['b_flamingo', '火烈鸟', 'Flamingo', 'wetland', 'common', 300, ['omnivore', 'fly', 'swim'], '🦩', '单脚站立在盐湖中的粉红舞者。'],
  ['b_crow', '乌鸦', 'Crow', 'forest', 'common', 300, ['omnivore', 'fly'], '🐦‍⬛', '智商极高，懂得用石子喝水与解谜。'],
  ['b_woodpecker', '啄木鸟', 'Woodpecker', 'forest', 'common', 300, ['omnivore', 'fly', 'climb'], '🐦', '森林医生，自带减震大脑疯狂啄木。'],
  ['b_parrot', '金刚鹦鹉', 'Macaw Parrot', 'forest', 'rare', 280, ['herbivore', 'fly', 'climb', 'endangered'], '🦜', '色彩斑斓的热带话痨，喙力足以咬开硬核。'],
  ['b_peacock', '蓝孔雀', 'Peacock', 'forest', 'common', 280, ['omnivore', 'fly', 'climb'], '🦚', '开屏时华美无比，其实也能短距飞行与上树。'],
  ['b_seagull', '海鸥', 'Seagull', 'ocean', 'common', 280, ['omnivore', 'fly', 'swim'], '🕊️', '海风中的自由旅人，擅长俯冲抢食。'],
  ['b_kiwi', '几维鸟', 'Kiwi', 'forest', 'rare', 280, ['omnivore', 'nocturnal', 'endangered'], '🥝', '新西兰无翼国鸟，蛋重竟占体重四分之一。'],
  ['b_puffin', '海鹦', 'Atlantic Puffin', 'polar', 'rare', 260, ['carnivore', 'fly', 'swim', 'polar'], '🐧', '顶着彩色大嘴、擅长潜海捕鱼的极地“海上小丑”。'],
  ['b_toucan', '巨嘴鸟', 'Toucan', 'forest', 'common', 260, ['omnivore', 'fly', 'climb'], '🦜', '大嘴轻如泡沫却鲜艳夺目。'],
  ['b_mandarin_duck', '鸳鸯', 'Mandarin Duck', 'wetland', 'common', 260, ['omnivore', 'fly', 'swim'], '🦆', '羽色艳丽，常成双游弋在林间溪湖。'],
  ['b_arctic_tern', '北极燕鸥', 'Arctic Tern', 'polar', 'common', 220, ['carnivore', 'fly', 'swim', 'polar', 'fast'], '🕊️', '每年往返地球南北极的鸟界长途迁徙冠军。'],
  ['b_kingfisher', '翠鸟', 'Kingfisher', 'wetland', 'common', 220, ['carnivore', 'fly', 'swim', 'fast'], '🐦', '蓝绿宝石般俯冲扎水捕鱼的箭矢。'],
  ['b_magpie', '喜鹊', 'Magpie', 'forest', 'common', 220, ['omnivore', 'fly'], '🐦', '能认出镜子里的自己，象征喜庆吉兆。'],
  ['b_swallow', '家燕', 'Swallow', 'savanna', 'common', 180, ['carnivore', 'fly', 'fast'], '🐦', '长途迁徙使者，贴水掠过轻盈敏捷。'],
  ['b_hummingbird', '蜂鸟', 'Hummingbird', 'forest', 'common', 160, ['herbivore', 'fly', 'fast'], '🐦', '世界最小鸟类，每秒振翅数十次还能倒飞。'],
];

export const BIRDS = buildAnimals('bird', BIRD_ROWS);
