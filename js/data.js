'use strict';
// =====================================================
//  游戏数据：四季 / 作物与鲜花 / 鱼类 / 资源 / 装备升级 / 家具 / 动物NPC
// =====================================================
const DAYS_PER_SEASON = 7;

const SEASONS = [
  {
    id: 'spring', name: '春', icon: '🌸',
    grass: ['#5da35a', '#79bd65', '#93cf74'], tuftD: '#4a8f4f', tuftL: '#addf86',
    plateau: ['#4a8752', '#5c9d5c', '#6cb066'],
    path: ['#c9a676', '#d9b98a', '#e7cfa2'], pathEdge: '#b89064',
    sand: ['#e4c994', '#f0dcae', '#f7e8c4'], wet: '#d2b07c',
    rock: ['#5e5266', '#76687a', '#8e8090', '#a89aa6', '#c2b6c0'],
    oak: ['#2d6440', '#3f8a4f', '#5fae5f', '#8fd07a'],
    cherry: ['#c96a8e', '#ec90b0', '#ffbdd1', '#ffe6ef'],
    pine: ['#22503e', '#2f6b4f', '#3f8a62', '#64b282'],
    flowers: [['#ffffff', '#ffd166'], ['#ffb3c8', '#ffffff'], ['#a8c8ff', '#ffffff'], ['#ffd166', '#ff8a5a'], ['#d6b4ff', '#fff2b8']],
    particle: 'petal',
    weather: [0.16, 0.30], // <0.16 雨, <0.30 阴, else 晴
  },
  {
    id: 'summer', name: '夏', icon: '☀️',
    grass: ['#479452', '#62b05a', '#7ec768'], tuftD: '#387a44', tuftL: '#9de07c',
    plateau: ['#3b7a4a', '#4d9154', '#60a862'],
    path: ['#cfa976', '#e0bd8a', '#eed4a4'], pathEdge: '#ba9060',
    sand: ['#ebd098', '#f6e1b2', '#fcf0cc'], wet: '#d6b47c',
    rock: ['#5c5364', '#756a7c', '#8f8494', '#aa9ea8', '#c6bcc4'],
    oak: ['#1f5c3a', '#317f48', '#4fa358', '#7ac770'],
    cherry: ['#2f754a', '#48985c', '#6ec076', '#9ee096'], // 夏日新绿樱树
    pine: ['#1b483a', '#28644c', '#388260', '#5aa87c'],
    flowers: [['#ffd23f', '#ff8a3c'], ['#7ec8ff', '#ffffff'], ['#ff7aa2', '#fff0b8'], ['#b498ff', '#ffffff'], ['#ffffff', '#8fd46a']],
    particle: 'leaf',
    weather: [0.22, 0.34],
  },
  {
    id: 'autumn', name: '秋', icon: '🍁',
    grass: ['#9c8646', '#b89f54', '#d2ba68'], tuftD: '#7f6c38', tuftL: '#e5cf80',
    plateau: ['#7d6f3c', '#988548', '#b29d58'],
    path: ['#c49768', '#d6ac7d', '#e4c296'], pathEdge: '#a87d52',
    sand: ['#dfc18c', '#ecd4a4', '#f5e2ba'], wet: '#c6a270',
    rock: ['#625260', '#7c6a76', '#94828c', '#ae9ca4', '#c8b8be'],
    oak: ['#9a3f32', '#c85838', '#e68442', '#f7b45c'], // 红枫
    cherry: ['#b6782a', '#d99e36', '#f2c44c', '#ffe47c'], // 金杏
    pine: ['#2c5442', '#3d6f54', '#508a66', '#72ad84'],
    flowers: [['#ff9a52', '#fff0b8'], ['#ffd166', '#c85838'], ['#e88ca8', '#fff4e0'], ['#d4a4ff', '#ffffff'], ['#f7e4b4', '#d98a3c']],
    particle: 'maple',
    weather: [0.14, 0.34],
  },
  {
    id: 'winter', name: '冬', icon: '❄️',
    grass: ['#b8c8dc', '#d4e2f0', '#ebf4fc'], tuftD: '#98adc6', tuftL: '#ffffff',
    plateau: ['#9cb0c8', '#b8cae0', '#d4e4f4'],
    path: ['#b8a8a0', '#cbbdb4', '#ded2ca'], pathEdge: '#988882',
    sand: ['#cfd8e2', '#e0e8f0', '#f0f6fc'], wet: '#a8b8ca',
    rock: ['#5a5c72', '#74788e', '#9296aa', '#b4b8c8', '#dce0ec'],
    oak: ['#7c94b2', '#9cb4ce', '#c4d8ec', '#edf6ff'],
    cherry: ['#b8a6c0', '#d6c6dc', '#ede4f2', '#ffffff'], // 雾凇花枝
    pine: ['#284c56', '#3a6a74', '#8eb4c4', '#e8f4fc'], // 积雪松树
    flowers: [['#c8e8ff', '#ffffff'], ['#e6d8ff', '#ffffff'], ['#ffffff', '#a8d8ff']],
    particle: 'snow',
    weather: [0.28, 0.45], // 冬天雨=下雪
  },
];

// ------------------- 作物与鲜花（24 种四季精选） -------------------
const CROPS = {
  // 农作物（13 种）
  strawberry:   { name: '草莓',     days: 4, regrow: 2, seasons: ['spring', 'summer'], seedPrice: 25, sellPrice: 48,  color: '#ff4d6a', flower: false },
  carrot:       { name: '胡萝卜',   days: 3,            seasons: ['spring', 'autumn'], seedPrice: 15, sellPrice: 34,  color: '#ff9a3c', flower: false },
  turnip:       { name: '白萝卜',   days: 3,            seasons: ['spring', 'winter'], seedPrice: 18, sellPrice: 40,  color: '#f4eef8', flower: false },
  wheat:        { name: '金穗小麦', days: 3,            seasons: ['spring', 'summer', 'autumn'], seedPrice: 14, sellPrice: 36, color: '#f2c85b', flower: false },
  peach_berry:  { name: '蜜桃果',   days: 4,            seasons: ['spring', 'summer'], seedPrice: 34, sellPrice: 88,  color: '#ff9cb0', flower: false },
  tomato:       { name: '番茄',     days: 5, regrow: 2, seasons: ['summer', 'autumn'], seedPrice: 30, sellPrice: 52,  color: '#ff5a4a', flower: false },
  blueberry:    { name: '蓝莓',     days: 5, regrow: 2, seasons: ['summer'],           seedPrice: 40, sellPrice: 68,  color: '#5a88e8', flower: false },
  corn:         { name: '甜玉米',   days: 5, regrow: 2, seasons: ['summer', 'autumn'], seedPrice: 36, sellPrice: 62,  color: '#ffd84c', flower: false },
  melon:        { name: '西瓜',     days: 6,            seasons: ['summer'],           seedPrice: 45, sellPrice: 120, color: '#56b868', flower: false },
  sweet_potato: { name: '红薯',     days: 4,            seasons: ['autumn'],           seedPrice: 25, sellPrice: 68,  color: '#c45e82', flower: false },
  grape:        { name: '紫晶葡萄', days: 5, regrow: 2, seasons: ['autumn'],           seedPrice: 42, sellPrice: 74,  color: '#9c66e0', flower: false },
  pumpkin:      { name: '南瓜',     days: 6,            seasons: ['autumn'],           seedPrice: 40, sellPrice: 115, color: '#e07a2c', flower: false },
  frost_berry:  { name: '冬雪冰莓', days: 4, regrow: 2, seasons: ['winter'],           seedPrice: 38, sellPrice: 78,  color: '#7ed8ff', flower: false },
  // 鲜花（11 种）
  tulip:        { name: '郁金香',   days: 3,            seasons: ['spring'],           seedPrice: 20, sellPrice: 52,  color: '#ff7aa2', flower: true },
  daisy:        { name: '小雏菊',   days: 3,            seasons: ['spring', 'autumn'], seedPrice: 18, sellPrice: 46,  color: '#ffe680', flower: true },
  sakura_bloom: { name: '垂丝樱兰', days: 4,            seasons: ['spring'],           seedPrice: 36, sellPrice: 96,  color: '#ffb6ce', flower: true },
  rose:         { name: '粉玫瑰',   days: 4, regrow: 2, seasons: ['spring', 'summer'], seedPrice: 35, sellPrice: 66,  color: '#f25c84', flower: true },
  sunflower:    { name: '向日葵',   days: 5,            seasons: ['summer', 'autumn'], seedPrice: 30, sellPrice: 82,  color: '#ffd23f', flower: true },
  lotus:        { name: '星露睡莲', days: 4,            seasons: ['summer'],           seedPrice: 40, sellPrice: 108, color: '#ff9cc4', flower: true },
  lavender:     { name: '薰衣草',   days: 4, regrow: 2, seasons: ['summer', 'autumn'], seedPrice: 32, sellPrice: 62,  color: '#a882e8', flower: true },
  hydrangea:    { name: '蓝绣球',   days: 5,            seasons: ['summer'],           seedPrice: 38, sellPrice: 96,  color: '#70b4f8', flower: true },
  cosmos:       { name: '秋格桑花', days: 3,            seasons: ['autumn'],           seedPrice: 24, sellPrice: 64,  color: '#ff7098', flower: true },
  snowdrop:     { name: '雪莲花',   days: 4,            seasons: ['winter'],           seedPrice: 42, sellPrice: 125, color: '#9ee8ff', flower: true },
  star_flower:  { name: '星辰花',   days: 6,            seasons: ['spring', 'summer', 'autumn', 'winter'], seedPrice: 65, sellPrice: 185, color: '#d8b0ff', flower: true },
};

// ------------------- 鱼类（24 种精绘水产 · 河湖 / 星海 / 瀑布秘洞各具专属鱼群） -------------------
const FISH = [
  // 淡水河湖（8 种）
  { id: 'crucian',     name: '小鲫鱼',     color: '#a8b8a0', w: 28, price: 24,  loc: 'outdoor' },
  { id: 'bass',        name: '青鲈鱼',     color: '#6ca074', w: 22, price: 38,  loc: 'outdoor' },
  { id: 'trout',       name: '虹鳟鱼',     color: '#e8a0b0', w: 17, price: 54,  loc: 'outdoor' },
  { id: 'catfish',     name: '胡子鲶鱼',   color: '#6e7688', w: 14, price: 66,  loc: 'outdoor' },
  { id: 'salmon',      name: '樱花鲑鱼',   color: '#f28a7a', w: 13, price: 76,  loc: 'outdoor' },
  { id: 'goldfish',    name: '琉金小金鱼', color: '#ffb030', w: 10, price: 84,  loc: 'outdoor', rare: true },
  { id: 'koi',         name: '星湖锦鲤',   color: '#ff6e4e', w: 7,  price: 135, loc: 'outdoor', rare: true },
  { id: 'lotus_carp',  name: '莲影仙鲤',   color: '#ff96b8', w: 3,  price: 240, loc: 'outdoor', rare: true },
  // 南面星海（11 种）
  { id: 'sardine',     name: '银沙丁鱼',   color: '#9ec4e8', w: 28, price: 30,  loc: 'ocean' },
  { id: 'clownfish',   name: '珊瑚小丑鱼', color: '#ff8a42', w: 24, price: 48,  loc: 'ocean' },
  { id: 'blue_tang',   name: '蓝调吊鱼',   color: '#3c7ee8', w: 20, price: 62,  loc: 'ocean' },
  { id: 'starfish',    name: '樱粉海星',   color: '#ff96b0', w: 18, price: 66,  loc: 'ocean' },
  { id: 'puffer',      name: '气鼓鼓河豚', color: '#f0cc66', w: 15, price: 78,  loc: 'ocean' },
  { id: 'seahorse',    name: '黄金海马',   color: '#ffb84a', w: 13, price: 96,  loc: 'ocean', rare: true },
  { id: 'octopus',     name: '害羞小章鱼', color: '#d876b8', w: 12, price: 112, loc: 'ocean', rare: true },
  { id: 'jellyfish',   name: '月光水母',   color: '#9ee8ff', w: 10, price: 138, loc: 'ocean', rare: true },
  { id: 'sea_turtle',  name: '迷你绿海龟', color: '#58b478', w: 7,  price: 175, loc: 'ocean', rare: true },
  { id: 'marlin',      name: '星海旗鱼',   color: '#5698f0', w: 6,  price: 205, loc: 'ocean', rare: true },
  { id: 'whale_shark', name: '星空幼鲸',   color: '#4668a8', w: 3,  price: 320, loc: 'ocean', rare: true },
  // 瀑布秘洞（3 种）
  { id: 'glow_shrimp', name: '琉璃星虾',   color: '#76e8f6', w: 22, price: 92,  loc: 'cave' },
  { id: 'moonfish',    name: '月光天使鱼', color: '#9ec8ff', w: 16, price: 135, loc: 'cave', rare: true },
  { id: 'crystal_koi', name: '水晶灵鲤',   color: '#d89eff', w: 8,  price: 260, loc: 'cave', rare: true },
  // 趣味道具（2 种）
  { id: 'shell',       name: '星光贝壳', icon: 'shell',      w: 7,  price: 20,  loc: 'both' },
  { id: 'boot',        name: '旧靴子',   icon: 'boot',       w: 4,  price: 5,   loc: 'outdoor' },
];

// ------------------- 材料与消耗品 -------------------
const RESOURCES = {
  wood:       { name: '木材',     price: 8,  buyPrice: 20, tip: '砍树获得，用于制作与升级' },
  hardwood:   { name: '硬木',     price: 22, buyPrice: 55, tip: '砍伐树桩获得，珍贵木材' },
  stone:      { name: '石材',     price: 8,  buyPrice: 20, tip: '敲石头获得' },
  copper_ore: { name: '铜矿石',   price: 20, buyPrice: 50, tip: '用于升级铜制工具' },
  iron_ore:   { name: '铁矿石',   price: 38, buyPrice: 95, tip: '用于升级铁制工具（铜镐可采）' },
  gold_ore:   { name: '金矿石',   price: 65, buyPrice: 160, tip: '用于升级金制工具（铁镐可采）' },
  crystal:    { name: '星愿水晶', price: 110, tip: '瀑布秘洞里的发光紫水晶' },
  fertilizer: { name: '星尘肥料', price: 15, buyPrice: 35, tip: '撒在作物上立刻加速成长 1 天', usable: true },
  love_latte: { name: '海盐爱心拿铁', price: 20, buyPrice: 42, tip: '米娅亲手拉花的暖心拿铁，喝完元气满满还冒小爱心 ♥', usable: true },
  berry_parfait: { name: '草莓女仆圣代', price: 28, buyPrice: 58, tip: '米娅特制双层草莓甜品，香甜治愈~', usable: true },
  star_elixir: { name: '星辉催熟魔药', price: 42, buyPrice: 88, tip: '芙蕾雅调制的星光魔药，立刻让全田作物成长加速 1 天！', usable: true },
  sun_charm:  { name: '晴空星符', price: 32, buyPrice: 65, tip: '芙蕾雅的魔法晴天符，念咒把雨雪化作灿烂晴空 ☀', usable: true },
  rain_charm: { name: '微雨星符', price: 32, buyPrice: 65, tip: '芙蕾雅的魔法细雨符，召唤温柔细雨/飘雪滋润花田 🌧', usable: true },
  omikuji_charm: { name: '樱缘御守签', price: 24, buyPrice: 48, tip: '绯樱亲手加持的祈愿签，摇出一支恋爱上上签与樱瓣祝福 🌸', usable: true },
  madoka_ribbon: { name: '褪色的粉红丝带', price: 0, tip: '异界少女留下的唯一遗物，系着微温的樱粉魔力与第 N 次轮回的誓言。在背包中可轻抚回想。', usable: true, keepsake: true },
  // 钓鱼宝箱珍稀宝物（高价出售 & 送给 NPC 的绝佳心意礼物！）
  star_pearl:     { name: '星光珍珠',   price: 160, tip: '钓鱼宝箱中泛着银河柔光的珍稀海珠，许多女孩都会爱不释手 ✨', isTreasure: true },
  mermaid_tear:   { name: '人鱼之泪',   price: 220, tip: '晶莹蔚蓝的深海泪滴结晶，传说封存着跨越沧海的思念 💧', isTreasure: true },
  ancient_coin:   { name: '古董星币',   price: 140, tip: '刻有星罗盘纹样的沉船金币，笨笨和阿柴都超想收藏！', isTreasure: true },
  pink_coral:     { name: '珊瑚花枝',   price: 125, tip: '像深海玫瑰般娇嫩的樱粉珊瑚枝，送礼非常浪漫 🌸', isTreasure: true },
  silver_compass: { name: '星海罗盘',   price: 195, tip: '指针永远温柔指向心爱之人方向的精致银罗盘 🧭', isTreasure: true },
  ghost_lantern:  { name: '月影幽灯',   price: 180, buyPrice: 240, tip: '散发温柔冰蓝微光的灵巧小纸灯笼，是月夜幽灵娘幽璃的最爱 🏮', isTreasure: true },
  moonstone:      { name: '月光琉璃石', price: 210, buyPrice: 280, tip: '月色下会浮现弯月光晕的神秘宝石，芙蕾雅与幽璃梦寐以求 🌙', isTreasure: true },
};

// ------------------- 钓鱼宝箱掉落池 -------------------
const CHEST_LOOT = {
  treasures: [
    { id: 'pink_coral',     w: 22 },
    { id: 'ancient_coin',   w: 22 },
    { id: 'star_pearl',     w: 20 },
    { id: 'silver_compass', w: 14 },
    { id: 'mermaid_tear',   w: 11 },
    { id: 'moonstone',      w: 11 },
    { id: 'ghost_lantern',  w: 14, nightBoost: 2.2 },
  ],
  bonuses: [
    { id: 'fertilizer',      qty: 2, w: 22 },
    { id: 'gold_ore',        qty: 2, w: 16 },
    { id: 'crystal',         qty: 1, w: 14 },
    { id: 'star_elixir',     qty: 1, w: 14 },
    { id: 'berry_parfait',   qty: 1, w: 14 },
    { id: 'omikuji_charm',   qty: 1, w: 12 },
    { id: 'seed_star_flower', qty: 2, w: 12 },
  ],
};

// ------------------- 装备与升级 -------------------
const TOOLS = ['hoe', 'can', 'axe', 'pickaxe', 'rod'];
const TOOL_META = {
  hoe:     { name: '锄头', tip: '翻土（升级扩大范围）', perks: ['1格翻土', '前方 2 格翻土', '前方 3 格翻土', '3×3 九宫格翻土'] },
  can:     { name: '水壶', tip: '浇水（升级扩大范围）', perks: ['1格浇水', '前方 2 格浇水', '前方 3 格浇水', '3×3 九宫格浇水'] },
  axe:     { name: '斧头', tip: '砍树、砍树桩获木材', perks: ['可砍树与灌木', '伐木更快、可砍大树桩', '极速伐木、木材掉落+1', '两下倒树、硬木掉落+1'] },
  pickaxe: { name: '镐子', tip: '敲石头与采矿',       perks: ['可采石材与铜矿', '可采铁矿、速度提升', '可采金矿、矿石掉落+1', '可采星愿水晶、矿石翻倍'] },
  rod:     { name: '钓竿', tip: '在水边或秘洞钓鱼',   perks: ['基础钓鱼', '上钩更快、判定更宽', '稀有鱼概率大幅提升', '传说钓竿：极速咬钩+珍稀翻倍'] },
};
const TIER_NAMES = ['基础', '铜制', '铁制', '黄金'];
const TIER_COLORS = ['#b8bccc', '#e68c55', '#d4e2f2', '#ffd24a'];
const TOOL_UPGRADES = [
  null,
  { tier: 1, name: '铜制', cost: 160, mats: { copper_ore: 4, wood: 6 } },
  { tier: 2, name: '铁制', cost: 380, mats: { iron_ore: 5, hardwood: 4 } },
  { tier: 3, name: '黄金', cost: 780, mats: { gold_ore: 5, crystal: 2 } },
];

// ------------------- 可购买家具（屋里布置 + 互动） -------------------
const FURNITURE_SHOP = [
  { id: 'cake',       name: '草莓生日蛋糕', price: 120, desc: '摆在餐桌上的双层草莓奶油蛋糕，按 E 可以吹蜡烛放烟花许愿！', interactive: true },
  { id: 'teddy',      name: '巨型抱抱熊',   price: 150, desc: '软乎乎的大泰迪熊，摆在床边，按 E 可以抱抱它~', interactive: true },
  { id: 'fireplace',  name: '暖暖红砖壁炉', price: 240, desc: '噼啪燃烧的温馨壁炉，夜晚散发暖光，按 E 开关炉火。', interactive: true },
  { id: 'aquarium',   name: '星光生态鱼缸', price: 220, desc: '养着发光小鱼的玻璃鱼缸，按 E 喂鱼看它们游来游去。', interactive: true },
  { id: 'piano',      name: '复古小钢琴',   price: 320, desc: '奶油色像素立式钢琴，按 E 可以弹奏治愈旋律！', interactive: true },
  { id: 'cat_tree',   name: '豪华猫爬架',   price: 180, desc: '买下后小橘猫也会来屋里玩耍打盹，按 E 随时撸猫！', interactive: true },
  { id: 'projector',  name: '星空投影灯',   price: 260, desc: '打开后整间小屋会浮现缓缓旋转的温柔星光与银河！', interactive: true },
  { id: 'kotatsu',    name: '暖桌茶具组',   price: 200, desc: '摆满橘子与热茶的小暖桌，按 E 喝一口热茶歇歇脚。', interactive: true },
  { id: 'floral_arc', name: '室内花海花架', price: 140, desc: '摆满玫瑰、薰衣草与樱花枝的原木花架，满屋花香。', interactive: false },
  { id: 'tapestry',   name: '星月针织挂毯', price: 110, desc: '挂在墙上的手工星月挂毯，温柔又文艺。', interactive: false },
];

// ------------------- 动物 NPC -------------------
const NPCS = {
  bunny: {
    id: 'bunny', name: '绒绒', title: '花间杂货铺', species: 'bunny',
    greeting: '欢迎来到花间杂货铺呀~ 今天想买些什么种子，还是来卖掉刚摘的鲜花和作物呢？',
    chat: [
      '西边的浪漫花海开得正盛呢，听说去那里坐秋千许愿特别灵哦！',
      '每个季节都有最拿手的应季花和作物，应季收成卖价会更高呢~',
      '粉玫瑰、草莓和薰衣草收获之后还会再开哦，超划算的！',
      '冬天虽然下雪，但在我们云边小镇，大家的花都不会冻坏的，放心种吧！',
    ],
  },
  bear: {
    id: 'bear', name: '笨笨', title: '叮当铁匠屋', species: 'bear',
    greeting: '叮叮当当~ 欢迎来叮当铁匠屋呀！别看我扎着丸子头，抡起熊爪大铁锤打造黄金装备可最拿手啦！',
    chat: [
      '升级成铜锄头和铜水壶就能一次弄两格啦，黄金级别直接九宫格，干完活就能早点去约会啦~',
      '沿着我家后面小路往北走就是【云边矿洞】，铜矿、铁矿和金矿石都在里面挖哦！',
      '听说瀑布后面藏着一个亮晶晶的水帘秘洞，里面有珍贵的星愿水晶呢！',
      '如果不小心钓到沉船宝箱里的古董星币或星海罗盘，记得拿来给我看看嘛，我超喜欢金属工艺品！',
    ],
  },
  fox: {
    id: 'fox', name: '绵绵', title: '暖居木作坊', species: 'fox',
    greeting: '哎呀，欢迎光临暖居木作坊~ 我做了好多适合两个人小屋的家具，快来看看吧！',
    chat: [
      '我最推荐草莓生日蛋糕和星空投影灯，晚上关掉室内大灯，看着月光和星光特别浪漫呢~',
      '买了家具之后会自动摆在屋子里，在屋里按菜单或点家具铺都能随时调整摆放哦。',
      '要是买了豪华猫爬架，外面那只小橘猫就会经常跑进屋里陪你啦！',
      '复古小钢琴我调过音了，按 E 还能弹出一首很温柔的小曲哦~',
    ],
  },
  shiba: {
    id: 'shiba', name: '阿柴', title: '湖畔渔屋', species: 'shiba',
    greeting: '汪~ 今天的湖水亮晶晶的超适合钓鱼！钓到的鱼和海里摸上来的宝箱珍宝都可以拿给我看哦，我高价收鱼还卖星尘肥料哒！',
    chat: [
      '悄悄告诉你一个秘密汪——瀑布水潭左边有几块青苔石阶，顺着走进去能穿过水帘！',
      '现在在水边钓鱼运气好还能一起拉上来金闪闪的【钓鱼宝箱】，里面藏着星光珍珠和人鱼之泪呢汪！',
      '把星尘肥料放进快捷栏撒在作物上，它们立刻就能多长一天，超神奇哒！',
      '水手服被海风吹得飘起来超凉快~ 有空一定要去南边栈桥和我一起吹风钓鱼汪！',
    ],
  },
  maid: {
    id: 'maid', name: '米娅', title: '海风女仆咖啡屋', species: 'maid',
    greeting: '欢迎回来，主人~ ♥ 今天的海风特别温柔，要来一杯我亲手画了爱心的海盐拿铁，还是陪我多聊一会儿呢？',
    chat: [
      '主人一直看着我发呆的话，咖啡都要凉掉咯……不过，被你这样注视着，我其实还挺开心的呢 ♪',
      '海风木屋咖啡馆的窗边卡座我每天都会偷偷擦得亮晶晶的，专门留给你们两个人并肩看海哦~',
      '下午茶时间如果累了，就来我这里吃一口草莓女仆圣代吧？甜味最能缓解思念啦 ♥',
      '偷偷告诉你，海边夕阳落下去的时候，我最喜欢脱掉围裙去栈桥吹吹风……下次一起去好不好？',
    ],
  },
  witch: {
    id: 'witch', name: '芙蕾雅', title: '星夜占星屋', species: 'witch',
    greeting: '呵呵，循着星光找来这里了呢……想要一瓶让花海一夜盛开的星辉魔药，还是想听我悄悄替你占卜今夜的缘分？',
    chat: [
      '嘘——凑近一点看这瓶星辉魔药。里面装的不是普通露水，是我昨夜在玻璃花房收集的月光哦 ✦',
      '要是嫌雨天淋湿了衣角，或者想在屋里听着雨声看电影，用我的晴空星符和微雨星符就能随心呼唤天气呢。',
      '星盘告诉我，远方正有一个人此刻也在偷偷想念你……别脸红呀，女巫的占卜可从来不会说谎的 ♥',
      '夜晚的樱林天文台视野最好，要不要今晚来找我，一起透过黄铜望远镜偷看恋人双星？',
    ],
  },
  miko: {
    id: 'miko', name: '绯樱', title: '花海祈愿神社', species: 'miko',
    greeting: '缘结云边，微风拂樱……你来得正好呀。要摇一支我亲手系好红绳的樱缘御守签，还是在花海里陪我听会儿钟声呢？',
    chat: [
      '山谷的风铃响一下，就代表心底的思念被风捎走了一分。你的心愿，连神木都听得一清二楚哦 ♥',
      '花海许愿池、云边大钟楼还有星湖飞檐亭，我都替你们点上了温柔的祈福灯火呢。',
      '听说夜晚 19:30 之后，东边樱林山坡的【月影瞭望塔】会有害羞的小幽灵提着冰蓝灯笼出现呢……多温柔遇见她几次，她就会放下戒心哦。',
      '收下这枚樱缘御守吧，无论春夏秋冬、相隔千里，愿它替你们把每一次重逢都系得牢牢的 🌸',
    ],
  },
  ghost: {
    id: 'ghost', name: '幽璃', title: '月影瞭望塔 · 幽灵娘', species: 'ghost',
    greeting: '呜、呜哇……你又来看我啦……请、请不要突然大声说话哦，我心脏会吓得扑通扑通跳（虽然幽灵好像没有心跳……）',
    chat: [
      '以前只要有人走近瞭望塔，我都会吓得一下子飘进云里……谢谢你前三次都没有追我，还安安静静地等我鼓起勇气。',
      '晚上从瞭望塔看下去，云边小屋的暖灯像一颗掉在草地上的小星星，我每天都会偷偷看一会儿呢。',
      '我最害怕亮得刺眼的向日葵和晴空星符了……不过柔柔的月光、冰蓝色的灯笼和甜甜的草莓圣代，我超级喜欢！',
      '如果你在海边或湖里钓到发光的月影幽灯或月光琉璃石，能、能拿来和我分享吗……？我会把最温柔的星夜祝福送给你 ♥',
    ],
  },
};

// ------------------- NPC 礼物喜恶系统（星露谷式最爱 / 喜欢 / 讨厌） -------------------
const NPC_GIFTS = {
  bunny: {
    love: ['rose', 'tulip', 'carrot', 'strawberry', 'pink_coral', 'star_flower'],
    like: ['daisy', 'lavender', 'sakura_bloom', 'peach_berry', 'hydrangea', 'cosmos', 'melon', 'love_latte', 'star_pearl'],
    dislike: ['boot', 'stone', 'copper_ore', 'catfish', 'octopus'],
    hint: '听说绒绒最偏爱娇嫩鲜花、甜草莓、胡萝卜和樱粉色的深海珊瑚，不太喜欢脏兮兮的旧靴子和滑溜溜的怪鱼~',
    react: {
      love:    ['哇啊！！这竟然是我最最喜欢的礼物！！兔耳朵都要开心得立起来啦，谢谢你 ♥♥', '天哪，你怎么知道我一直想要这个！我会把它摆在花间杂货铺最显眼的地方 ♥'],
      like:    ['好漂亮的礼物呀~ 闻起来香香甜甜的，绒绒超开心，谢谢你！✿', '哎呀，特意带给我的吗？今天一整天心情都会亮晶晶的~'],
      neutral: ['谢谢你的心意呀，我会好好收起来的~', '哇，收到了你的礼物！绒绒很珍惜哦。'],
      dislike: ['呜……这个、这个有点重而且沾着泥巴呢……不过还是谢谢你想着我啦……💧', '咿呀！滑溜溜的有点吓人……下次送我甜甜的花朵或水果好不好嘛……'],
    },
  },
  bear: {
    love: ['gold_ore', 'crystal', 'ancient_coin', 'silver_compass', 'pumpkin', 'sweet_potato'],
    like: ['iron_ore', 'copper_ore', 'hardwood', 'corn', 'berry_parfait', 'salmon', 'star_pearl'],
    dislike: ['boot', 'daisy', 'shell', 'jellyfish'],
    hint: '笨笨是个元气熊耳铁匠少女，超级痴迷闪亮矿石、古董星币、精致银罗盘和香喷喷的烤红薯南瓜，对软趴趴的水母有点没辙~',
    react: {
      love:    ['哇塞！！这么极品的宝贝竟然送给我？！丸子头都要晃散啦！今晚我就拿它研究新锻造图纸，爱死你啦 ♥♥', '太棒啦！！闪闪发光的质感简直绝了！笨笨保证把你的工具敲得全小镇最锋利 ♥'],
      like:    ['嘿嘿，正好派得上大用场！谢谢你特意跑一趟送来呀~ ✿', '哇，好合我胃口！干活都更有干劲儿啦，叮叮当当！'],
      neutral: ['谢谢你的礼物哟~ 我先放进铁匠屋的小木箱里收好！', '哇，谢谢你！下次打铁累了看看就会开心起来。'],
      dislike: ['唔呃……这个软软黏黏的（或者破破旧旧的），拿在手里好不习惯呀……下次送我硬邦邦的矿石或甜烤红薯嘛！💧'],
    },
  },
  fox: {
    love: ['hardwood', 'star_pearl', 'lavender', 'hydrangea', 'lotus', 'pink_coral'],
    like: ['wood', 'rose', 'sunflower', 'grape', 'love_latte', 'moonstone', 'silver_compass'],
    dislike: ['boot', 'crucian', 'catfish', 'puffer'],
    hint: '绵绵讲究精致美学与居家香氛，最爱硬木、星光珍珠、薰衣草、蓝绣球和珊瑚花枝，非常嫌弃腥味重的鱼和旧靴子~',
    react: {
      love:    ['天呐……这份色泽与香气简直是艺术品！你真是太懂我的审美了，绵绵好感动 ♥♥', '哎呀，竟然把这么珍贵的材料送给我~ 我今晚就把它融入新家具的灵感里，谢谢你 ♥'],
      like:    ['好温柔的品味呀，摆在木作坊窗台一定特别好看呢 ✿', '谢谢你的小礼物~ 和你聊天总是这么舒服惬意。'],
      neutral: ['哎呀谢谢你，真是有心了，我会收好的~', '谢谢这份心意呀，木作坊随时欢迎你来坐坐。'],
      dislike: ['唔……这股海腥味会沾到我的木雕和布料上啦……抱歉，我实在不太擅长应付这种东西呢……💧'],
    },
  },
  shiba: {
    love: ['koi', 'lotus_carp', 'whale_shark', 'crystal_koi', 'mermaid_tear', 'ancient_coin'],
    like: ['salmon', 'goldfish', 'seahorse', 'sea_turtle', 'marlin', 'starfish', 'clownfish', 'melon', 'love_latte'],
    dislike: ['boot', 'stone', 'turnip', 'fertilizer'],
    hint: '阿柴是活力满满的柴犬耳垂钓少女，最爱珍稀锦鲤、星空幼鲸、人鱼之泪与古董星币，最讨厌钓到旧靴子和啃石头！',
    react: {
      love:    ['汪呀！！这、这是传说级别的珍藏品吧？！尾巴都要摇成小风扇啦！你简直是全宇宙最厉害的伙伴 ♥♥', '哇塞！！亮晶晶的我眼睛都要移不开啦！阿柴要把这份幸运永远记在钓鱼手账里 ♥'],
      like:    ['好棒好棒汪！看起来超有活力，谢谢你送给我呀！✿', '嘿嘿，水手服口袋正好装得下，太开心啦汪~'],
      neutral: ['汪~ 谢谢你的礼物！收下啦！', '哎呀还带了小礼物过来，你真好呀汪！'],
      dislike: ['呜汪……我平时钓鱼最怕拉上来这个了，怎么还专门送给我呀……委屈巴巴……💧'],
    },
  },
  maid: {
    love: ['strawberry', 'berry_parfait', 'peach_berry', 'star_pearl', 'rose', 'mermaid_tear'],
    like: ['blueberry', 'melon', 'grape', 'sakura_bloom', 'tulip', 'pink_coral', 'love_latte'],
    dislike: ['boot', 'catfish', 'octopus', 'stone', 'fertilizer'],
    hint: '米娅钟情甜美精致的一切——草莓、蜜桃果、粉玫瑰、星光珍珠和人鱼之泪会让她心动脸红；千万别送臭靴子或肥料哦！',
    react: {
      love:    ['哇……主人竟然特意把这么甜蜜闪亮的宝贝送给米娅……人家的心跳都漏了一拍呢 ♥♥', '好喜欢好喜欢！收下主人的这份偏爱，今晚的拿铁拉花我要画两颗紧贴在一起的爱心 ♥'],
      like:    ['真甜真可爱呢~ 谢谢主人的款待，米娅超开心的 ♪ ✿', '主人总是这么贴心，让人忍不住想一直侍奉在你身边呢~'],
      neutral: ['谢谢主人的小礼物，米娅会仔细珍藏起来的 ♪', '能收到主人的心意就已经很满足啦~'],
      dislike: ['呜哇……主人，把这种泥巴或滑溜溜的东西放到蕾丝围裙旁边，人家可是会闹小脾气的哦……💧'],
    },
  },
  witch: {
    love: ['moonstone', 'star_flower', 'crystal', 'jellyfish', 'ghost_lantern', 'star_elixir'],
    like: ['lavender', 'snowdrop', 'grape', 'silver_compass', 'moonfish', 'mermaid_tear', 'glow_shrimp'],
    dislike: ['boot', 'carrot', 'turnip', 'crucian'],
    hint: '女巫芙蕾雅迷恋神秘星夜魔材——月光琉璃石、星辰花、星愿水晶、月光水母和月影幽灯都是绝佳炼金宝物；普通蔬菜提不起她的兴趣~',
    react: {
      love:    ['呵呵……居然能寻来蕴含如此纯粹星夜魔力的珍宝。你该不会偷偷对我施了什么让人心动的咒语吧？✦♥♥', '太迷人了……收下你的礼物，今夜的占星术我就破例只为你一个人预测最美的未来 ♥'],
      like:    ['嗯，很有灵性的素材呢。谢谢你，我会把它收进天文台的秘匣里 ✦✿', '不错的选择，看来你和女巫的默契越来越深了呢~'],
      neutral: ['哦？送给我的吗？谢谢，姑且收下这份凡尘的小心意吧 ✦', '谢谢你特意带来，下次也来天文台陪我看星吧。'],
      dislike: ['唔……拿普通萝卜或破靴子当魔药材料，坩埚可是会炸出紫烟的哦……饶了我吧 💧'],
    },
  },
  miko: {
    love: ['sakura_bloom', 'lotus', 'snowdrop', 'peach_berry', 'pink_coral', 'moonstone'],
    like: ['rose', 'cosmos', 'star_flower', 'koi', 'lotus_carp', 'star_pearl', 'omikuji_charm'],
    dislike: ['boot', 'copper_ore', 'iron_ore', 'puffer'],
    hint: '巫女绯樱喜爱清雅风雅之物——垂丝樱兰、星露睡莲、雪莲花、珊瑚花枝与月光琉璃石最得她欢心；粗糙矿石和扎人的河豚不太合神韵~',
    react: {
      love:    ['呀……如此清雅绝尘之物，连神木的风铃都替它轻轻和鸣了呢。你的心意，绯樱满怀欢喜地收下了 🌸♥♥', '这份礼物仿佛映出了春樱与月色……谢谢你，愿神明加倍赐福于你和所爱之人 ♥'],
      like:    ['真是雅致可人的礼物，放在神社案前再合适不过了 🌸✿', '谢谢你的温柔相赠，今天的茶点味道都更甘甜了呢。'],
      neutral: ['多谢施主赠礼，绯樱代云边神明收下这份善意 🌸', '有劳你费心了，愿微风常伴你左右。'],
      dislike: ['哎呀……这般沉重粗糙（或鼓鼓扎人）之物，实在有些有失风雅呢……绯樱还是谢过好意吧……💧'],
    },
  },
  ghost: {
    love: ['ghost_lantern', 'moonstone', 'star_flower', 'jellyfish', 'snowdrop', 'berry_parfait'],
    like: ['lavender', 'moonfish', 'glow_shrimp', 'crystal', 'mermaid_tear', 'hydrangea', 'love_latte'],
    dislike: ['boot', 'sunflower', 'sun_charm', 'stone', 'copper_ore'],
    hint: '胆小的幽灵娘幽璃喜欢柔和发光的月影幽灯、月光琉璃石、星辰花、水母和甜甜圣代，但超级害怕刺眼耀眼的向日葵和晴空星符！',
    react: {
      love:    ['呜哇……这、这么温柔又亮晶晶的宝贝，真的要送给像我这样胆小的幽灵吗……？灯笼的光都变暖了……谢谢你，我最喜欢你了 👻♥♥', '好漂亮……冰凉凉又暖乎乎的，一点都不刺眼！我会一直抱在怀里，再也不怕孤单的夜晚了 ♥'],
      like:    ['欸、送给我的吗……？软柔柔的好喜欢，谢谢你对我这么温柔……👻✿', '哇……拿在手里感觉整个人都要开心得飘高一点点啦，谢谢你~'],
      neutral: ['谢、谢谢你……我有点不好意思收，但我会好好珍惜的……', '哇，原来收到人类送的礼物是这种暖暖的感觉呀……'],
      dislike: ['咿呀——！！太、太刺眼了（或者太硬太吓人啦）！！幽灵要被阳光晃得变成透明泡泡了，快收起来呜呜……💧'],
    },
  },
};

// ------------------- 统一物品表 -------------------
const ITEMS = {};
for (const k of TOOLS) ITEMS[k] = { name: TOOL_META[k].name, tip: TOOL_META[k].tip, isTool: true };
for (const k in CROPS) {
  const c = CROPS[k];
  ITEMS['seed_' + k] = { name: c.name + '种子', tip: (c.flower ? '鲜花' : '作物') + ' · ' + c.days + '天成熟', crop: k, isSeed: true, price: c.seedPrice };
  ITEMS[k] = { name: c.name, sellPrice: c.sellPrice, flower: c.flower, seasons: c.seasons };
}
for (const f of FISH) ITEMS[f.id] = { name: f.name, sellPrice: f.price, isFish: true, rare: !!f.rare };
for (const k in RESOURCES) ITEMS[k] = { name: RESOURCES[k].name, sellPrice: RESOURCES[k].price, buyPrice: RESOURCES[k].buyPrice, tip: RESOURCES[k].tip, usable: !!RESOURCES[k].usable, isTreasure: !!RESOURCES[k].isTreasure, keepsake: !!RESOURCES[k].keepsake };
