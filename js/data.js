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
    greeting: '叮叮当当！工具用得还顺手吗？拿点矿石和金币来，我帮你打造成更厉害的装备！',
    chat: [
      '升级成铜锄头和铜水壶就能一次弄两格啦，黄金级别直接九宫格，爽得很！',
      '沿着我家后面小路往北走就是【云边矿洞】，铜矿、铁矿和金矿石都在里面挖！',
      '听说瀑布后面藏着一个亮晶晶的水帘秘洞，里面有珍贵的星愿水晶呢！',
      '如果不想自己下矿洞，我这儿也备了一些矿石和木材可以买。',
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
    greeting: '汪！今天湖水很清澈，适合钓鱼！钓到的鱼我可以高价收，这儿还有加速生长的星尘肥料哦！',
    chat: [
      '悄悄告诉你一个秘密汪——瀑布水潭左边有几块青苔石阶，顺着走进去能穿过水帘！',
      '瀑布后面的秘洞水池里能钓到会发光的月光鱼和水晶灵鲤，价值连城汪！',
      '把星尘肥料放进快捷栏撒在作物上，它们立刻就能多长一天，超神奇！',
      '南边湖岸的长椅风景绝了，有空一定要去坐坐看雪山和瀑布汪~',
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
      '别拘束呀，巫女也是会偷偷贪恋人间烟火的……偶尔也想和你在樱花树下慢慢散步呢。',
      '收下这枚樱缘御守吧，无论春夏秋冬、相隔千里，愿它替你们把每一次重逢都系得牢牢的 🌸',
    ],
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
for (const k in RESOURCES) ITEMS[k] = { name: RESOURCES[k].name, sellPrice: RESOURCES[k].price, buyPrice: RESOURCES[k].buyPrice, tip: RESOURCES[k].tip, usable: !!RESOURCES[k].usable };
