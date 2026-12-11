'use strict';
// =====================================================
//  世界：大地图(96x68) / 四季烘焙 / 花海 / 集市 / 修复瀑布 / 水帘秘洞 / 宽敞室内
// =====================================================
const TILE = 16;
const World = {};

const WATER_PAL = ['#e6fbff', '#8ad8ea', '#68c2e0', '#53a8d8', '#4790c8'].map(U.hex);
const WATER_WIN = ['#f2fbff', '#a8dce8', '#82c2dc', '#68a6cc', '#568eb8'].map(U.hex);

World.buildOutdoor = function (seasonIdx = 0) {
  const TW = 96, TH = 96, PW = TW * TILE, PH = TH * TILE;
  const m = {
    name: 'outdoor', tw: TW, th: TH, pw: PW, ph: PH,
    solid: new Uint8Array(TW * TH), baseSolid: new Uint8Array(TW * TH), water: new Uint8Array(TW * TH),
    objects: [], interact: [], lights: [], npcs: [],
    farm: { x0: 20, y0: 22, x1: 33, y1: 31 },
    flowerSea: { x0: 44, y0: 386, x1: 288, y1: 950 },
    flowerSeaSouth: { x0: 44, y0: 556, x1: 430, y1: 950 },
    plaza: { x0: 640, y0: 304, x1: 912, y1: 412 },
  };
  const cliffTop = x => 66 + (U.fbm(x / 85, 3.3, 3) - 0.5) * 20;
  const cliffBot = x => cliffTop(x) + 42 + (U.fbm(x / 45, 8.1, 2) - 0.5) * 6;
  const coastY = x => {
    let base = 1326 + Math.sin(x / 185) * 14 + (U.fbm(x / 90, 6.2, 2) - 0.5) * 22;
    if (x < 240) base -= (240 - x) * 0.30;
    if (x > 1320) base -= (x - 1320) * 0.30;
    return base;
  };
  m.cliffTop = cliffTop; m.cliffBot = cliffBot; m.coastY = coastY;

  const FALL_X = 1148;
  const MINE_X = 944;
  const mineY = Math.round(cliffBot(MINE_X)) + 4;
  m.fallX = FALL_X; m.mineX = MINE_X; m.mineY = mineY;
  // 上游溪流平滑汇入瀑布顶部
  const stream = [[1196, -20], [1180, 18], [1162, 46], [1150, 74]];
  // 瀑布正下方水潭：中心 y=134, ry=32 => 顶部 y=102，紧贴并深入悬崖底脚，彻底消除干沙断层！
  const pool = { cx: FALL_X, cy: 134, rx: 36, ry: 32 };
  m.pool = pool;
  const river = [
    [FALL_X, 148], [1156, 220], [1132, 300], [1140, 380], [1156, 444],
    [1178, 520], [1206, 610], [1232, 700],
  ];
  const lake = { cx: 1245, cy: 810, rx: 245, ry: 128 };
  m.lake = lake;

  const waterD = (x, y) => {
    const nx = (x - lake.cx) / lake.rx, ny = (y - lake.cy) / lake.ry;
    let d = (Math.sqrt(nx * nx + ny * ny) - 1) * Math.min(lake.rx, lake.ry) + (U.fbm(x / 55, y / 55, 3) - 0.5) * 26;
    if (y > 102) d = Math.min(d, U.polyDist(x, y, river) - (13 + (U.noise(x / 30, y / 30) - 0.5) * 5));
    const pnx = (x - pool.cx) / pool.rx, pny = (y - pool.cy) / pool.ry;
    d = Math.min(d, (Math.sqrt(pnx * pnx + pny * pny) - 1) * 30 + (U.noise(x / 18, y / 18) - 0.5) * 4);
    // 南部蔚蓝星海（y > coastY(x) 为大海）
    const seaD = coastY(x) - y;
    d = Math.min(d, seaD);
    return d;
  };
  const streamD = (x, y) => U.polyDist(x, y, stream) - 11;
  m.waterD = waterD; m.streamD = streamD;

  const paths = [
    // 小屋门口直连主干道
    [[464, 266], [464, 322]],
    // 主东西干道：花海入口 - 农田 - 小屋 - 动物小村广场 - 岔路口 - 木桥 - 樱花林 - 码头
    [[216, 322], [604, 322], [640, 368], [944, 368], [976, 424], [1288, 424], [1288, 660]],
    // 农田入口（北门直连主干道 + 西门直连花海大道）
    [[432, 322], [432, 356]],
    [[304, 432], [216, 432]],
    // 浪漫花海笔直大道（穿过花架拱门直达观花秋千）
    [[216, 322], [216, 842]],
    // 花海支路：西通大风车石阶，东通许愿池花龛（绝不挡主路！）
    [[216, 456], [118, 456]],
    [[216, 682], [286, 682]],
    // 广场东岔口向北笔直通往云边矿洞
    [[944, 368], [944, mineY + 12]],
    // 矿洞路向东支路：通往笨笨铁匠屋前院 & 北山瀑布秘径
    [[944, 286], [1020, 286]],
    [[944, 166], [1062, 166], [1110, 136]],
    // 主干道向南支路：绕到阿柴湖畔渔屋西侧再进前院（绝不穿屋！）
    [[976, 424], [976, 550], [1044, 550]],
    // 广场正南大道：分岔往东去星湖观景台，笔直向南直达星海沙滩与南望星海栈桥
    [[776, 412], [776, 560], [836, 700], [920, 840], [1020, 982], [1216, 982]],
    [[776, 560], [768, 760], [768, 1276]],
    // 花海秋千东侧绕行小径向南直通西海晚霞栈桥
    [[216, 824], [268, 864], [268, 1020], [320, 1180], [320, 1286]],
    // 星湖南岸向东南延伸通往东海晨曦海岬，并分出小路通向东侧大草坪灯塔（绝不穿塔！）
    [[1020, 982], [1130, 1100], [1186, 1244], [1296, 1268]],
    [[1296, 1268], [1364, 1252], [1418, 1230]],
    // 新增 5 座标志性建筑的精致小径连接（全不挡主干道）
    [[776, 336], [776, 232]],                // 广场北通云边钟楼
    [[768, 622], [512, 622]],                // 主南大道西通玻璃花房
    [[768, 1226], [944, 1226]],              // 海滨大道东通海风咖啡馆
    [[1288, 424], [1392, 424], [1392, 356]], // 东樱花林通山丘天文台
    [[1392, 344], [1392, 246], [1324, 246]], // 魔法森林北径通古老符文石阵
    [[1288, 574], [1418, 574]],              // 东樱花林东通彼岸花径 & 月影瞭望塔
    [[884, 774], [986, 774]],                // 星湖西大道通湖心飞檐凉亭
    [[768, 732], [618, 732]],                // 南大道西通林间绘马风铃祈愿架
    // 东方幻想乡风情四大新参道与林径：
    [[216, 322], [216, 206]],                // 博丽风：三重朱红鸟居石参道直通云边绯樱神社！
    [[216, 224], [278, 224]],                // 神社手水舍小径
    [[320, 1080], [496, 1080], [496, 940], [618, 940], [768, 940]], // 迷途竹林蜿蜒石灯径
    [[496, 1054], [528, 1054]],              // 竹林永夜月见亭小径
  ];
  const pathD = (x, y) => {
    let d = 1e9;
    for (const p of paths) d = Math.min(d, U.polyDist(x, y, p));
    return d - 10 + (U.noise(x / 16, y / 16) - 0.5) * 4;
  };
  m.pathD = pathD;

  // 桥（扫描河道宽度）
  let bx0 = 1e9, bx1 = -1e9;
  for (let x = 1080; x < 1230; x++) if (waterD(x, 424) < 0) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); }
  m.bridge = { x: bx0 - 8, y: 410, w: bx1 - bx0 + 16, h: 28 };
  m.dock = { x: 1280, y: 656, w: 16, h: 92 };
  // 三座各具方位的海岸观景栈桥：正南星海栈桥 / 西海晚霞栈桥 / 东海晨曦海岬台
  m.seaPier = { x: 746, y: 1272, w: 44, h: 184 };
  m.westPier = { x: 296, y: 1280, w: 48, h: 112 };
  m.eastPier = { x: 1280, y: 1264, w: 56, h: 96 };
  // 瀑布后秘密踏脚石（紧贴瀑布左缘进入水帘洞）
  m.secretSteps = { x: FALL_X - 44, y: 108, w: 46, h: 24 };
  // 北山矿洞入口通道
  m.mineEntry = { x: MINE_X - 15, y: mineY - 8, w: 30, h: 26 };

  // 烘焙当前季节地面
  World.bakeOutdoorGround(m, seasonIdx);

  // ------- 碰撞 -------
  const tidx = (tx, ty) => ty * TW + tx;
  const inRect = (x, y, r) => r.w !== undefined
    ? (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)
    : (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);
  const onAnyPier = (x, y) => inRect(x, y, m.bridge) || inRect(x, y, m.dock) || inRect(x, y, m.seaPier) || inRect(x, y, m.westPier) || inRect(x, y, m.eastPier) || inRect(x, y, m.secretSteps);
  for (let ty = 0; ty < TH; ty++) for (let tx = 0; tx < TW; tx++) {
    const cx = tx * TILE + 8, cy = ty * TILE + 8;
    let s = 0;
    if (tx === 0 || ty === TH - 1 || tx === TW - 1) s = 1;
    if (cy < cliffBot(cx) + 4) s = 1;
    const wd = waterD(cx, cy);
    if (wd < -3 && cy > cliffBot(cx) - 4) { s = 1; m.water[tidx(tx, ty)] = 1; }
    if (onAnyPier(cx, cy) || inRect(cx, cy, m.mineEntry)) { s = 0; m.water[tidx(tx, ty)] = 0; }
    m.baseSolid[tidx(tx, ty)] = s;
    m.solid[tidx(tx, ty)] = s;
  }
  m.isWaterPx = (x, y) => {
    const k = m.kindAt(x, y);
    if (k !== 3) return false;
    if (onAnyPier(x, y)) return false;
    return true;
  };
  m.isOceanPx = (x, y) => y >= coastY(x) - 2 && m.isWaterPx(x, y);
  const setSolid = (tx, ty, v = 1) => { if (tx >= 0 && ty >= 0 && tx < TW && ty < TH) { m.solid[tidx(tx, ty)] = v; m.baseSolid[tidx(tx, ty)] = v; } };
  const setNodeSolid = (tx, ty, v = 1) => { if (tx >= 0 && ty >= 0 && tx < TW && ty < TH) m.solid[tidx(tx, ty)] = v; };

  // ------- 物件与地标 -------
  const objs = m.objects;
  const occupied = [];
  const addObj = (o, r = 10) => { objs.push(o); if (r > 0) occupied.push({ x: o.x, y: o.y, r }); return o; };

  // 房屋
  const house = addObj({ type: 'house', x: 464, y: 264 }, 72);
  for (let tx = 25; tx <= 32; tx++) for (let ty = 13; ty <= 16; ty++) setSolid(tx, ty);
  setSolid(28, 16, 0); setSolid(29, 16, 0);
  m.house = house;
  m.interact.push({ x: 452, y: 256, w: 24, h: 16, label: '进屋', action: 'enterHouse', auto: 'up' });

  // 瀑布后秘密空间入口
  m.interact.push({ x: FALL_X - 24, y: 102, w: 42, h: 26, label: '穿过瀑布', action: 'enterCave', auto: 'up' });

  // 北山矿洞入口
  m.mineEntObj = addObj({ type: 'mineEntrance', x: MINE_X, y: mineY + 8 }, 34);
  const mty = Math.floor(mineY / TILE);
  setSolid(57, mty); setSolid(60, mty);
  setSolid(58, mty, 0); setSolid(59, mty, 0); setSolid(58, mty + 1, 0); setSolid(59, mty + 1, 0);
  m.interact.push({ x: MINE_X - 16, y: mineY - 6, w: 32, h: 26, label: '进入云边矿洞', action: 'enterMine', auto: 'up' });
  m.lights.push({ x: MINE_X - 12, y: mineY - 14, r: 48, c: 'lamp' });

  // 信箱
  m.mailbox = addObj({ type: 'mailbox', x: 500, y: 290 }, 10);
  setSolid(31, 17);
  m.interact.push({ x: 486, y: 270, w: 26, h: 26, label: '查看信箱', action: 'mailbox' });

  // 路灯（全部整齐沿着道路边缘、广场四角与桥头排布）
  const lamps = [
    // 小屋与主干道
    [434, 298], [556, 304],
    // 浪漫花海大道左右交替路灯
    [194, 346], [238, 560], [194, 682], [238, 822],
    // 动物小村广场对称路灯（四角 + 钟楼步道入口双灯）
    [654, 342], [750, 332], [802, 332], [898, 342], [654, 404], [898, 404],
    // 矿洞路与阿柴渔屋路口
    [922, 246], [922, 152], [954, 546],
    // 木桥两端与樱花码头路
    [1092, 402], [1222, 402], [1264, 620],
    // 南下星湖观景路与海岸林间引路（海滩与观海座椅旁不放刺眼路灯，保留纯粹海风月色！）
    [754, 486], [746, 636], [888, 836], [968, 956], [1140, 960],
    [744, 780], [744, 980], [744, 1180], [296, 1160], [1142, 1190],
  ];
  for (const [x, y] of lamps) {
    addObj({ type: 'lamp', spr: Art.lamp, x, y }, 10);
    setSolid(Math.floor(x / TILE), Math.floor((y - 2) / TILE));
    m.lights.push({ x, y: y - 26, r: 48, c: 'lamp' });
  }

  // ===== 动物小村：4 座专属动物小屋 & 遵循星露谷作息走动的动物 NPC =====
  m.animalHouses = [];
  const addAnimalCottage = (id, hx, hy, nx, ny) => {
    const h = addObj({ type: 'animalHouse', kind: id, x: hx, y: hy }, 46);
    m.animalHouses.push(h);
    const tx0 = Math.floor((hx - 32) / TILE), tx1 = Math.floor((hx + 30) / TILE);
    const ty0 = Math.floor((hy - 32) / TILE), ty1 = Math.floor((hy - 4) / TILE);
    for (let tx = tx0; tx <= tx1; tx++) for (let ty = ty0; ty <= ty1; ty++) setSolid(tx, ty);
    const npc = { type: 'npc', id, x: nx, y: ny, dir: 'down', moving: false, anim: 0, indoor: false, open: false, blink: Math.random() * 3, emoteT: 0, emoteKind: null };
    addObj(npc, 0);
    m.npcs.push(npc);
    const meta = NPCS[id];
    m.interact.push({ x: hx - 22, y: hy - 8, w: 46, h: 24, label: meta.title, action: 'shopDoor', npcId: id });
    if (id === 'bear') m.lights.push({ x: hx + 18, y: hy - 14, r: 52, c: 'warm' });
  };
  addAnimalCottage('bunny', 704, 316, 728, 334);
  addAnimalCottage('fox',   848, 316, 824, 334);
  addAnimalCottage('bear',  1020, 260, 998, 278);
  addAnimalCottage('shiba', 1044, 524, 1022, 542);

  // ===== 3 位全新魅力居民 NPC（海风女仆米娅 / 星夜女巫芙蕾雅 / 花海巫女绯樱） =====
  const addWanderNPC = (id, nx, ny) => {
    const npc = { type: 'npc', id, x: nx, y: ny, dir: 'down', moving: false, anim: 0, indoor: false, open: true, blink: Math.random() * 3, emoteT: 0, emoteKind: null };
    addObj(npc, 0);
    m.npcs.push(npc);
  };
  addWanderNPC('maid',  944, 1228);
  addWanderNPC('witch', 1392, 366);
  addWanderNPC('miko',  262, 682);

  // ===== 浪漫花海地标（沿花海大道两侧错落排布，绝不挡路） =====
  addObj({ type: 'archway', spr: Art.archway, x: 216, y: 496 }, 22);
  setSolid(12, 30); setSolid(14, 30);
  m.windmill = addObj({ type: 'windmill', x: 118, y: 438 }, 42);
  for (let tx = 6; tx <= 8; tx++) for (let ty = 26; ty <= 27; ty++) setSolid(tx, ty);
  m.interact.push({ x: 90, y: 422, w: 58, h: 32, label: '听风车风铃', action: 'windmill' });
  m.well = addObj({ type: 'well', spr: Art.wishingWell, x: 286, y: 668 }, 22);
  setSolid(17, 40); setSolid(18, 40); setSolid(17, 41); setSolid(18, 41);
  m.interact.push({ x: 262, y: 646, w: 48, h: 40, label: '花海许愿池', action: 'wishWell' });
  m.swing = addObj({ type: 'swing', spr: Art.swing, x: 216, y: 864 }, 24);
  setSolid(12, 53); setSolid(13, 53); setSolid(14, 53);
  m.interact.push({ x: 194, y: 842, w: 44, h: 36, label: '荡秋千看花海', action: 'swing' });

  // ===== 观景长椅（湖南岸） =====
  m.bench = addObj({ type: 'bench', spr: Art.bench, x: 1216, y: 964 }, 22);
  setSolid(75, 60); setSolid(76, 60);
  m.interact.push({ x: 1194, y: 948, w: 44, h: 30, label: '坐下看风景', action: 'bench' });

  // ===== 星海沙滩 & 东西南三处自然方位看海地标（座椅朝向与日月升落 100% 符合物理方向！） =====
  // 1) 正南星海栈桥尽头：面朝南方的双人长椅（靠背在北、坐面朝南，不再反着；且不摆刺眼路灯！）
  m.seaBench = addObj({ type: 'bench', spr: Art.benchSouth, x: 768, y: 1436 }, 20);
  setSolid(47, 89); setSolid(48, 89);
  m.interact.push({ x: 744, y: 1410, w: 48, h: 38, label: '坐下看南面星海', action: 'seaBench' });

  // 2) 西海晚霞栈桥：面朝西方的双人长椅（夕阳西沉、观赏火烧云晚霞的最佳位置！）
  m.westSeaBench = addObj({ type: 'bench', spr: Art.benchWest, x: 312, y: 1368 }, 18);
  setSolid(19, 84); setSolid(19, 85);
  m.interact.push({ x: 294, y: 1338, w: 48, h: 44, label: '坐下看西海晚霞', action: 'westSeaBench' });

  // 3) 东海晨曦海岬台：面朝东方的双人长椅（旭日东升、守候第一缕晨曦的最佳位置！）
  m.eastSeaBench = addObj({ type: 'bench', spr: Art.benchEast, x: 1312, y: 1338 }, 18);
  setSolid(81, 82); setSolid(81, 83);
  m.interact.push({ x: 1284, y: 1308, w: 48, h: 44, label: '坐下看东海晨曦', action: 'eastSeaBench' });

  // 宏伟东岸海岬大灯塔（移至右侧宽阔草坪 1418,1214，绝不挡通海小路，俯瞰东海晨曦！）
  m.lighthouse = addObj({ type: 'lighthouse', x: 1418, y: 1214 }, 54);
  for (let tx = 86; tx <= 90; tx++) for (let ty = 73; ty <= 75; ty++) setSolid(tx, ty);
  m.interact.push({ x: 1384, y: 1188, w: 72, h: 40, label: '仰望海边大灯塔', action: 'lighthouse' });
  m.lights.push({ x: 1418, y: 1086, r: 128, c: 'lamp' });

  // ===== 5 座全新标志性村镇建筑（丰富大世界体量与故事感，零挡路！） =====
  m.landmarks = [];
  const addLandmark = (kind, x, y, tiles, inter, lightDef) => {
    const obj = addObj({ type: 'landmark', kind, x, y }, 48);
    m.landmarks.push(obj);
    for (const [tx, ty] of tiles) setSolid(tx, ty);
    if (inter) m.interact.push(inter);
    if (lightDef) m.lights.push(lightDef);
    return obj;
  };
  // 1) 云边欧式大钟楼（动物广场正北制高点，可进入内部 & 登顶敲钟俯瞰山谷！）
  addLandmark('clockTower', 776, 224,
    [[47, 11], [48, 11], [49, 11], [47, 12], [48, 12], [49, 12], [47, 13], [48, 13], [49, 13]],
    { x: 748, y: 204, w: 56, h: 36, label: '走进云边大钟楼', action: 'enterClockTower' },
    { x: 776, y: 178, r: 78, c: 'warm' }
  );
  m.spawnClockTower = { x: 776, y: 234, dir: 'down' };
  // 2) 玻璃浪漫花房（农田正南阳光草地，可推门进入漫步、汲取星露泉 & 小憩！）
  addLandmark('greenhouse', 512, 608,
    [[29, 35], [30, 35], [31, 35], [32, 35], [33, 35], [34, 35], [29, 36], [30, 36], [31, 36], [32, 36], [33, 36], [34, 36], [29, 37], [30, 37], [31, 37], [32, 37], [33, 37], [34, 37]],
    { x: 472, y: 584, w: 80, h: 40, label: '推门走进玻璃花房', action: 'enterGreenhouse' },
    { x: 512, y: 574, r: 88, c: 'warm' }
  );
  m.spawnGreenhouse = { x: 512, y: 620, dir: 'down' };
  // 3) 海风木屋咖啡馆（南部海滨草坪，可进入点海风咖啡甜品、坐观海卡座！）
  addLandmark('seasideCafe', 944, 1212,
    [[57, 73], [58, 73], [59, 73], [60, 73], [61, 73], [57, 74], [58, 74], [59, 74], [60, 74], [61, 74], [57, 75], [58, 75], [59, 75], [60, 75], [61, 75]],
    { x: 906, y: 1190, w: 76, h: 38, label: '走进海风木屋咖啡馆', action: 'enterCafe' },
    { x: 944, y: 1188, r: 78, c: 'warm' }
  );
  m.spawnCafe = { x: 954, y: 1226, dir: 'down' };
  // 4) 樱林山丘天文台（河东樱花高地，可进入转动太阳系仪 & 用黄铜望远镜深空特写！）
  addLandmark('observatory', 1392, 344,
    [[85, 19], [86, 19], [87, 19], [88, 19], [85, 20], [86, 20], [87, 20], [88, 20], [85, 21], [86, 21], [87, 21], [88, 21]],
    { x: 1360, y: 320, w: 66, h: 38, label: '走进樱林天文观星台', action: 'enterObservatory' },
    { x: 1392, y: 312, r: 74, c: 'crystal' }
  );
  m.spawnObservatory = { x: 1392, y: 358, dir: 'down' };
  // 5) 星湖飞檐赏月凉亭（星湖西岸水畔，坐下进入古典红柱飞檐听雨赏湖全景！）
  addLandmark('lakePavilion', 986, 758,
    [[60, 45], [61, 45], [62, 45], [60, 46], [61, 46], [62, 46]],
    { x: 956, y: 736, w: 60, h: 38, label: '坐进飞檐凉亭赏湖', action: 'lakePavilion' },
    { x: 986, y: 730, r: 66, c: 'warm' }
  );
  // 6) 月影瞭望塔（东樱林草坪制高点 1418,560：绝不挡路！白日可登塔远眺，夜晚 19:30 后胆小幽灵娘「幽璃」现身！）
  m.watchtower = addLandmark('watchtower', 1418, 560,
    [[87, 32], [88, 32], [89, 32], [90, 32], [87, 33], [88, 33], [89, 33], [90, 33], [87, 34], [88, 34], [89, 34], [90, 34]],
    { x: 1384, y: 536, w: 68, h: 42, label: '仰望月影瞭望塔', action: 'watchtower' },
    { x: 1436, y: 462, r: 74, c: 'crystal' }
  );
  m.lights.push({ x: 1392, y: 462, r: 64, c: 'warm' });

  // ===== 东方幻想乡灵感 · 6 大诗意新地标与风物（100% 纯代码像素绘制！） =====
  // 7) 博丽风 · 云边绯樱神社本殿 + 三重朱红大鸟居参道 + 手水舍（西北圣域高地 216,174）
  m.shrine = addLandmark('shrine', 216, 174,
    [[10, 8], [11, 8], [12, 8], [13, 8], [14, 8], [15, 8], [16, 8],
     [10, 9], [11, 9], [12, 9], [13, 9], [14, 9], [15, 9], [16, 9],
     [10, 10], [11, 10], [12, 10], [13, 10], [14, 10], [15, 10], [16, 10]],
    { x: 180, y: 156, w: 72, h: 44, label: '参拜绯樱神社（赛钱箱 10G）', action: 'shrineOffer' },
    { x: 216, y: 152, r: 92, c: 'warm' }
  );
  for (const ty of [298, 250]) {
    addObj({ type: 'torii', x: 216, y: ty }, 12);
    // 仅设鸟居左右两根柱脚碰撞，正中通道完全敞开，小人可从朱红鸟居下穿行！
    setSolid(11, Math.floor((ty - 4) / TILE));
    setSolid(15, Math.floor((ty - 4) / TILE));
  }
  addObj({ type: 'spr', spr: Art.waterBasin, x: 278, y: 224 }, 16);
  setSolid(17, 13);
  m.interact.push({ x: 260, y: 206, w: 36, h: 32, label: '净手 · 神社手水舍', action: 'waterBasin' });

  // 8) 雾之星湖 · 水中朱红大鸟居（矗立于星湖碧波之中，晨雾与夜灯相映！）
  addObj({ type: 'waterTorii', x: 1238, y: 796 }, 0);
  m.lights.push({ x: 1238, y: 774, r: 72, c: 'warm' });

  // 9) 迷途竹林 · 永夜月见竹亭（西南翠竹林深处 528,1036）
  m.bambooGazebo = addLandmark('bambooGazebo', 528, 1036,
    [[31, 62], [32, 62], [33, 62], [34, 62], [31, 63], [32, 63], [33, 63], [34, 63], [31, 64], [32, 64], [33, 64], [34, 64]],
    { x: 492, y: 1018, w: 72, h: 44, label: '歇脚 · 迷途竹林永夜亭', action: 'bambooGazebo' },
    { x: 528, y: 998, r: 84, c: 'warm' }
  );

  // 10) 魔法森林 · 星辉古老符文石（东北樱林天文台以北 1324,246）
  addObj({ type: 'spr', spr: Art.runeStone, x: 1324, y: 246 }, 18);
  setSolid(82, 14);
  m.interact.push({ x: 1304, y: 226, w: 40, h: 34, label: '触碰魔法森林符文石 ✦', action: 'magicRune' });
  m.lights.push({ x: 1324, y: 234, r: 76, c: 'crystal' });

  // 幻想乡石灯笼点缀（神社前 / 迷途竹林小径 / 彼岸花瞭望塔入口 / 人间之里广场角）
  const warmStoneLanterns = [
    [170, 206], [262, 206],           // 绯樱神社双石灯
    [472, 1058], [584, 962], [656, 918], [398, 1062], // 迷途竹林石灯笼
    [644, 314], [904, 314],           // 人间之里广场入口双石灯
  ];
  for (const [lx, ly] of warmStoneLanterns) {
    addObj({ type: 'spr', spr: Art.stoneLanternWarm, x: lx, y: ly }, 10);
    setSolid(Math.floor(lx / TILE), Math.floor((ly - 3) / TILE));
    m.lights.push({ x: lx, y: ly - 18, r: 54, c: 'warm' });
  }
  // 彼岸花径 · 通往月影瞭望塔的幽蓝古石灯笼！
  for (const [lx, ly] of [[1328, 554], [1328, 594]]) {
    addObj({ type: 'spr', spr: Art.stoneLanternCyan, x: lx, y: ly }, 10);
    setSolid(Math.floor(lx / TILE), Math.floor((ly - 3) / TILE));
    m.lights.push({ x: lx, y: ly - 18, r: 56, c: 'aqua' });
  }

  // 幽灵娘「幽璃」实体（仅夜晚 19:30 ~ 05:00 浮现在月影瞭望塔下，由 Game.updateGhost 驱动胆小逃跑与3次熟络演出！）
  m.ghost = {
    type: 'ghost', id: 'ghost',
    homeX: 1392, homeY: 586, x: 1392, y: 586,
    dir: 'down', state: 'hidden', alpha: 0, fleeT: 0, cooldown: 0, blink: 2,
  };

  // 林间绘马风铃祈愿架（南大道西侧静谧草坪 618,732）
  m.emaRack = addObj({ type: 'spr', spr: Art.emaRack, x: 618, y: 732 }, 22);
  setSolid(38, 45); setSolid(39, 45);
  m.interact.push({ x: 594, y: 712, w: 48, h: 36, label: '摇响绘马风铃祈愿', action: 'emaRack' });
  m.lights.push({ x: 618, y: 710, r: 42, c: 'warm' });

  // 南岸沙滩每日「星海漂流瓶」（578,1306，每天可拾取一封跨海情书 + 沙滩小礼物！）
  m.driftBottlePos = { x: 578, y: 1306 };
  m.interact.push({ x: 560, y: 1290, w: 36, h: 32, label: '拾起星海漂流瓶', action: 'driftBottle' });

  // 东海沙滩星空篝火（1084,1262，可开关暖火与海浪作伴！）
  m.campfire = addObj({ type: 'campfire', x: 1084, y: 1262 }, 18);
  setSolid(67, 78);
  m.interact.push({ x: 1062, y: 1242, w: 44, h: 36, label: '海滩星空篝火', action: 'beachCampfire' });
  m.lights.push({ x: 1084, y: 1252, r: 84, c: 'warm', campfire: true });

  // 沙滩红白条纹遮阳伞 & 野餐毯
  addObj({ type: 'spr', spr: Art.beachUmbrella, x: 488, y: 1278 }, 24);
  setSolid(30, 79);
  m.interact.push({ x: 466, y: 1258, w: 44, h: 34, label: '海边野餐毯', action: 'beachPicnic' });

  // ===== 指路木牌（全部立在路边草地，不挡路） =====
  const signs = [
    [402, 304, '【云边小田】\n用锄头翻土 → 撒下作物或鲜花种子 → 每天浇水。\n去东边动物小村找绒绒买卖种子与鲜花，找笨笨升级工具可以一次耕浇九宫格！'],
    [252, 304, '↑ 【云边绯樱神社】三重朱红鸟居参道\n← 【浪漫花海 & 太阳花田】风车、许愿池、双人秋千与迷途竹林都在西边哦。'],
    [594, 304, '→ 【动物小村 & 北山矿洞】\n绒绒住花房、绵绵住木作坊、笨笨住铁匠屋、阿柴住湖畔渔屋。\n沿着广场东边小路往北就能直达【云边矿洞】采矿！'],
    [1168, 960, '【雾之星湖观景台】\n坐在长椅上，可以看见远处的雪山、瀑布、湖中朱红鸟居与整片雾之星湖。\n——四季都有不同的风景。'],
    [738, 1216, '↓ 【星海海岸】\n正南木栈桥：看浩瀚银河与南面星海\n← 迷途竹林 & 西海晚霞栈桥\n→ 东边咖啡馆、海滩篝火、灯塔与东海海岬：守候海上晨曦！'],
    [1316, 558, '→ 【彼岸花径 · 月影瞭望塔】\n↑ 【魔法森林】发光巨蘑菇与星辉符文石\n※ 传闻每晚 19:30 之后，瞭望塔下会出现胆小的冰蓝灯笼幽灵娘……前三次靠近她会吓跑，请温柔地多遇见她几次吧 👻'],
  ];
  for (const [x, y, text] of signs) {
    addObj({ type: 'sign', spr: Art.sign, x, y }, 10);
    setSolid(Math.floor(x / TILE), Math.floor((y - 2) / TILE));
    m.interact.push({ x: x - 12, y: y - 16, w: 26, h: 24, label: '看木牌', action: 'sign', text });
  }

  // ===== 农田围栏 =====
  const f = m.farm;
  m.fences = [];
  for (let tx = f.x0 - 1; tx <= f.x1 + 1; tx++) for (let ty = f.y0 - 1; ty <= f.y1 + 1; ty++) {
    const edge = tx === f.x0 - 1 || tx === f.x1 + 1 || ty === f.y0 - 1 || ty === f.y1 + 1;
    if (!edge) continue;
    if (ty === f.y0 - 1 && (tx === 26 || tx === 27)) continue;
    if (tx === f.x0 - 1 && (ty === 26 || ty === 27)) continue;
    m.fences.push([tx, ty]);
    setSolid(tx, ty);
  }
  const fenceSet = new Set(m.fences.map(([a, b]) => a + ',' + b));
  for (const [tx, ty] of m.fences) {
    addObj({
      type: 'fence', x: tx * TILE + 8, y: ty * TILE + 14,
      r: fenceSet.has((tx + 1) + ',' + ty), d: fenceSet.has(tx + ',' + (ty + 1)),
    }, 9);
  }

  // ===== 自由放置检测 =====
  const farmPx = { x: (f.x0 - 2) * TILE, y: (f.y0 - 2) * TILE, w: (f.x1 - f.x0 + 5) * TILE, h: (f.y1 - f.y0 + 5) * TILE };
  const isFree = (x, y, r, allowFlowerSea = false) => {
    if (x < 10 || x > PW - 10 || y > coastY(x) - 56) return false;
    if (y < cliffBot(x) + 12) return false;
    if (waterD(x, y) < r * 0.6 + 6) return false;
    if (pathD(x, y) < r * 0.5 + 8) return false;
    if (inRect(x, y, farmPx)) return false;
    if (inRect(x, y, m.plaza)) return false;
    if (!allowFlowerSea && (inRect(x, y, m.flowerSea) || inRect(x, y, m.flowerSeaSouth))) return false;
    if (x > 380 && x < 550 && y > 140 && y < 310) return false;
    if (Math.abs(x - FALL_X) < 60 && y < 185) return false;
    if (Math.abs(x - MINE_X) < 54 && y < mineY + 46) return false;
    if (Math.abs(x - 1020) < 54 && Math.abs(y - 260) < 48) return false;
    if (Math.abs(x - 1044) < 54 && Math.abs(y - 524) < 48) return false;
    if (Math.abs(x - 1418) < 84 && Math.abs(y - 1214) < 92) return false;
    if (Math.abs(x - 776) < 56 && Math.abs(y - 224) < 76) return false;
    if (Math.abs(x - 512) < 68 && Math.abs(y - 608) < 58) return false;
    if (Math.abs(x - 944) < 62 && Math.abs(y - 1212) < 56) return false;
    if (Math.abs(x - 1392) < 62 && Math.abs(y - 344) < 62) return false;
    if (Math.abs(x - 1418) < 68 && Math.abs(y - 560) < 70) return false;
    if (Math.abs(x - 216) < 76 && y > 105 && y < 312) return false;       // 绯樱神社与鸟居参道净空
    if (Math.abs(x - 528) < 58 && Math.abs(y - 1036) < 56) return false;  // 迷途竹林永夜亭净空
    if (Math.abs(x - 1324) < 42 && Math.abs(y - 246) < 42) return false;  // 魔法森林符文石净空
    if (Math.abs(x - 986) < 54 && Math.abs(y - 758) < 52) return false;
    if (Math.abs(x - 1216) < 60 && Math.abs(y - 968) < 38) return false;
    if (Math.abs(x - 1288) < 30 && y > 630 && y < 760) return false;
    for (const o of occupied) if (Math.hypot(o.x - x, o.y - y) < o.r + r) return false;
    return true;
  };

  let nodeSeq = 1;
  const rnd = U.rng(20261210);
  const addNode = (o, r, hp, tierReq = 0) => {
    o.nid = 'n' + (nodeSeq++);
    o.hp = hp; o.maxHp = hp; o.tierReq = tierReq; o.hitT = 0;
    o.tx = Math.floor(o.x / TILE); o.ty = Math.floor((o.y - 3) / TILE);
    addObj(o, r);
    setNodeSolid(o.tx, o.ty, 1);
    return o;
  };

  // 高地松林（背景）
  for (let row = 0; row < 3; row++) {
    for (let x = 8 + row * 9; x < PW; x += 18 + Math.floor(rnd() * 8)) {
      if (Math.abs(x - 1170) < 42) continue;
      const y = Math.round(cliffTop(x) - 4 - row * 20 - rnd() * 6);
      if (y < 28) continue;
      addObj({ type: 'tree', kind: 'pine', var: Math.floor(rnd() * 4), x, y, sway: rnd() * 6, bg: true }, 0);
    }
  }
  // 花海边缘浪漫樱花树（避开农田围栏）
  for (const [x, y] of [[78, 386], [276, 404], [76, 560], [362, 608], [84, 760], [372, 810], [108, 924], [326, 932]]) {
    if (isFree(x, y, 12, true)) addNode({ type: 'tree', kind: 'cherry', var: Math.floor(rnd() * 4), x, y, sway: rnd() * 6 }, 16, 6);
  }
  // 东岸樱花林 + 魔法森林发光巨蘑菇群（芙蕾雅领地！）
  for (let k = 0; k < 160; k++) {
    const x = 1190 + rnd() * 310, y = 150 + rnd() * 480;
    if (isFree(x, y, 19)) addNode({ type: 'tree', kind: 'cherry', var: Math.floor(rnd() * 4), x: Math.round(x), y: Math.round(y), sway: rnd() * 6 }, 16, 6);
  }
  const magicShroomSpots = [
    [1258, 224], [1296, 206], [1356, 222], [1448, 244], [1468, 304],
    [1318, 298], [1252, 344], [1338, 384], [1468, 410], [1438, 466],
    [1240, 476], [1346, 492], [1282, 268], [1368, 286],
  ];
  magicShroomSpots.forEach(([mx, my], idx) => {
    if (isFree(mx, my, 10)) {
      const spr = Art.magicShrooms[idx % Art.magicShrooms.length];
      addObj({ type: 'spr', spr, x: mx, y: my }, 12);
      setSolid(Math.floor(mx / TILE), Math.floor((my - 3) / TILE));
      if (idx % 2 === 0) m.lights.push({ x: mx, y: my - 12, r: 42, c: idx % 4 === 0 ? 'crystal' : 'aqua' });
    }
  });

  // 西南「迷途竹林」茂密摇曳翠竹丛（纯粹东方幻想乡翠竹林，绝不混入杂树！）
  const inBambooZone = (x, y) => x >= 375 && x <= 695 && y >= 835 && y <= 1185;
  for (let k = 0; k < 220 && objs.filter(o => o.type === 'bamboo').length < 36; k++) {
    const x = 384 + rnd() * 304, y = 845 + rnd() * 332;
    if (isFree(x, y, 17, true)) {
      const bx = Math.round(x), by = Math.round(y);
      addObj({ type: 'bamboo', var: Math.floor(rnd() * 3), x: bx, y: by, sway: rnd() * 6 }, 15);
      setSolid(Math.floor(bx / TILE), Math.floor((by - 3) / TILE));
    }
  }
  // 湖南岸樱花
  for (const [x, y] of [[1130, 950], [1310, 956], [1040, 990]]) if (isFree(x, y, 10)) addNode({ type: 'tree', kind: 'cherry', var: Math.floor(rnd() * 4), x, y, sway: rnd() * 6 }, 14, 6);

  // 边缘与散落树木（室外不散落矿石，全部移入云边矿洞；南海岸保留宽阔观海视野！）
  for (let y = 140; y < 1210; y += 26) { const x = 14 + rnd() * 26; if (isFree(x, y, 13, true)) addNode({ type: 'tree', kind: rnd() < 0.35 ? 'pine' : 'oak', var: Math.floor(rnd() * 4), x: Math.round(x), y, sway: rnd() * 6 }, 14, 6); }
  for (let x = 20; x < PW - 20; x += 34) {
    // 海岸林带留出西落日栈桥、正南栈桥、海风咖啡馆与东灯塔海岬的开阔海景视野
    if ((x > 250 && x < 420) || (x > 690 && x < 1030) || (x > 1130 && x < 1510)) continue;
    const y = Math.round(coastY(x) - 86 - rnd() * 34);
    if (isFree(x, y, 14, true)) addNode({ type: 'tree', kind: rnd() < 0.42 ? 'pine' : (x > 900 ? 'cherry' : 'oak'), var: Math.floor(rnd() * 4), x: Math.round(x), y, sway: rnd() * 6 }, 14, 6);
  }
  for (let k = 0; k < 760 && objs.filter(o => o.type === 'tree' && !o.bg).length < 168; k++) {
    const x = 44 + rnd() * (PW - 88), y = 145 + rnd() * (1180 - 145);
    if (inBambooZone(x, y)) continue;
    if (isFree(x, y, 22)) {
      const kind = rnd() < 0.20 ? 'pine' : rnd() < 0.22 ? 'cherry' : 'oak';
      addNode({ type: 'tree', kind, var: Math.floor(rnd() * 4), x: Math.round(x), y: Math.round(y), sway: rnd() * 6 }, 16, 6);
    }
  }
  // 灌木、零星天然山石、树桩（不再随处乱堆矿石）
  for (let k = 0; k < 310; k++) {
    const x = 40 + rnd() * (PW - 80), y = 140 + rnd() * (1200 - 140);
    if (inBambooZone(x, y)) continue;
    if (!isFree(x, y, 13)) continue;
    const r = rnd();
    if (r < 0.56) addNode({ type: 'bush', var: Math.floor(rnd() * 4), x: Math.round(x), y: Math.round(y) }, 11, 2, 0);
    else if (r < 0.78) addNode({ type: 'rock', var: Math.floor(rnd() * 3), x: Math.round(x), y: Math.round(y) }, 12, 3, 0);
    else addNode({ type: 'stump', x: Math.round(x), y: Math.round(y) }, 12, 4, 1);
  }

  for (const [x, y] of [[464, 280], [432, 344], [216, 492], [1112, 120], [1128, 118], [MINE_X, mineY + 20], [1216, 980], [1288, 668]]) {
    setSolid(Math.floor(x / TILE), Math.floor(y / TILE), 0);
  }

  m.cherries = objs.filter(o => o.kind === 'cherry' && !o.bg);
  m.spawnDoor = { x: 464, y: 280, dir: 'down' };
  m.spawnCave = { x: FALL_X - 28, y: 122, dir: 'down' };
  m.spawnMine = { x: MINE_X, y: mineY + 22, dir: 'down' };
  return m;
};

// ------------------- 烘焙室外季节地形 -------------------
World.bakeOutdoorGround = function (m, seasonIdx = 0) {
  const S = SEASONS[seasonIdx % 4];
  const PW = m.pw, PH = m.ph;
  const gcv = m.ground || U.canvas(PW, PH), g = gcv.ctx;
  const img = g.createImageData(PW, PH), D = img.data;
  const kind = m.kind || new Uint8Array(PW * PH);
  const put = (i, rgb) => { D[i * 4] = rgb[0]; D[i * 4 + 1] = rgb[1]; D[i * 4 + 2] = rgb[2]; D[i * 4 + 3] = 255; };

  const grassR = S.grass.map(U.hex), platR = S.plateau.map(U.hex), pathR = S.path.map(U.hex), pathEdgeR = U.hex(S.pathEdge);
  const sandR = S.sand.map(U.hex), wetR = U.hex(S.wet), rockR = S.rock.map(U.hex);
  const wPal = S.id === 'winter' ? WATER_WIN : WATER_PAL;
  const seaPal = S.id === 'winter'
    ? ['#f4fcff', '#9cd8e8', '#68b2d4', '#4688b8', '#306498'].map(U.hex)
    : ['#f2fdff', '#78e0ea', '#44b8dc', '#2a8ac6', '#1c60a4'].map(U.hex);
  const cobble = ['#d4c8c0', '#c4b6ae', '#e2d8d0', '#a89a94'].map(U.hex);
  const fs = m.flowerSea, pl = m.plaza;

  for (let y = 0; y < PH; y++) {
    for (let x = 0; x < PW; x++) {
      const i = y * PW + x;
      const dth = U.dither(x, y) - 0.5;
      const ct = m.cliffTop(x), cb = m.cliffBot(x);
      if (y < ct) {
        const sd = m.streamD(x, y);
        if (sd < 0) {
          kind[i] = 6;
          const t = -sd + dth * 2;
          put(i, t < 1.2 ? wPal[0] : t < 4 ? wPal[1] : wPal[2]);
        } else if (sd < 3) {
          put(i, rockR[2 + ((x + y) & 1)]); kind[i] = 5;
        } else {
          kind[i] = 5;
          const v = U.fbm(x / 36, y / 36, 3) + dth * 0.14;
          put(i, platR[v < 0.42 ? 0 : v < 0.6 ? 1 : 2]);
        }
        continue;
      }
      if (y < cb) {
        kind[i] = 4;
        const ty = y - ct;
        const lip = 2 + (U.hash2(x >> 1, 7) < 0.35 ? 2 : 0) + (U.hash2(x, 9) < 0.12 ? 2 : 0);
        if (ty < lip) { put(i, ty < 1 ? grassR[2] : platR[1]); continue; }
        const t = ty / (cb - ct);
        const off = U.noise(x / 9, 2.5) * 5;
        const sy = (ty + off) % 8;
        let idx = 3 - Math.floor(t * 2.2 + dth * 0.5);
        if (sy < 1) idx += 1; else if (sy > 6.5) idx -= 1;
        if (U.noise(x / 2.5, y / 12) > 0.78) idx -= 1;
        put(i, rockR[U.clamp(idx, 0, 4)]);
        continue;
      }
      const wd = m.waterD(x, y);
      const seaD = m.coastY(x) - y;
      if (wd < 0) {
        kind[i] = 3;
        const dep = -wd + dth * 3;
        const pal = seaD < 2 ? seaPal : wPal;
        put(i, dep < 1.8 ? pal[0] : dep < 9 ? pal[1] : dep < 30 ? pal[2] : dep < 78 ? pal[3] : pal[4]);
        continue;
      }
      // 南海岸大片黄金沙滩（带自然波浪过渡边）
      const beachW = 54 + (U.fbm(x / 38, 4.1, 2) - 0.5) * 20;
      if (seaD < beachW) {
        kind[i] = 2;
        if (seaD < 3.6 + U.noise(x / 12, y / 12) * 2) { put(i, wetR); continue; }
        const v = U.fbm(x / 12, y / 12, 2) + dth * 0.28;
        put(i, sandR[v < 0.34 ? 0 : v < 0.72 ? 1 : 2]);
        continue;
      }
      if (wd < 5 + U.noise(x / 8, y / 8) * 3) {
        kind[i] = 2;
        if (wd < 1.6) { put(i, wetR); continue; }
        const v = U.noise(x / 5, y / 5) + dth * 0.3;
        put(i, sandR[v < 0.35 ? 0 : v < 0.75 ? 1 : 2]);
        continue;
      }
      if (x >= pl.x0 && x <= pl.x1 && y >= pl.y0 && y <= pl.y1) {
        const ex = Math.min(x - pl.x0, pl.x1 - x), ey = Math.min(y - pl.y0, pl.y1 - y);
        const rad = Math.min(ex, ey) + (U.noise(x / 10, y / 10) - 0.5) * 8;
        if (rad > 4) {
          kind[i] = 7;
          const bx = (x + ((y >> 3) & 1) * 4) % 8, by = y % 8;
          if (bx === 0 || by === 0) put(i, cobble[3]);
          else put(i, cobble[((x >> 3) + (y >> 3) * 3) % 3]);
          continue;
        }
      }
      const pd = m.pathD(x, y);
      if (pd < 0) {
        kind[i] = 1;
        if (pd > -1.3) { put(i, pathEdgeR); continue; }
        const v = U.fbm(x / 10, y / 10, 2) + dth * 0.25;
        put(i, pathR[v < 0.4 ? 0 : v < 0.62 ? 1 : 2]);
        continue;
      }
      kind[i] = 0;
      let v = U.fbm(x / 40, y / 40, 3) * 0.85 + U.noise(x / 5, y / 5) * 0.15 + dth * 0.12;
      if (y < cb + 4) v -= 0.25;
      if (pd < 2.5) v -= 0.12;
      put(i, grassR[v < 0.42 ? 0 : v < 0.62 ? 1 : 2]);
    }
  }
  g.putImageData(img, 0, 0);
  m.kind = kind;
  m.kindAt = (x, y) => (x < 0 || y < 0 || x >= PW || y >= PH) ? -1 : kind[(y | 0) * PW + (x | 0)];

  const rnd = U.rng(20241210);
  const isGrass = (x, y) => m.kindAt(x, y) === 0;
  for (let k = 0; k < 2800; k++) {
    const x = 2 + Math.floor(rnd() * (PW - 4)), y = 2 + Math.floor(rnd() * (PH - 4));
    if (!isGrass(x, y) || !isGrass(x, y - 2)) continue;
    P(g, x, y, S.tuftD); P(g, x - 1, y - 1, S.tuftL); P(g, x + 1, y - 1, S.tuftL); P(g, x, y - 1, S.tuftD);
  }
  // 浪漫花海大片条带花浪（严格避开农田围栏）
  const farmEx = { x0: (m.farm.x0 - 1) * TILE - 10, y0: (m.farm.y0 - 1) * TILE - 10, x1: (m.farm.x1 + 2) * TILE + 10, y1: (m.farm.y1 + 2) * TILE + 10 };
  const inFarmEx = (x, y) => x >= farmEx.x0 && x <= farmEx.x1 && y >= farmEx.y0 && y <= farmEx.y1;
  const fs2 = m.flowerSeaSouth;
  const seaBands = S.id === 'winter'
    ? [['#d8f0ff', '#ffffff'], ['#e6d8ff', '#fff0ff'], ['#ffb8d0', '#ffffff'], ['#b8e0ff', '#ffe8a0']]
    : S.id === 'autumn'
      ? [['#ff9a52', '#fff0b8'], ['#e87498', '#ffd8e4'], ['#b88aff', '#f0e2ff'], ['#ffd23f', '#ffffff'], ['#ff6f8a', '#ffe8a0']]
      : [['#b688f2', '#efe2ff'], ['#ff7ea8', '#ffe4ee'], ['#7cc0ff', '#eef8ff'], ['#ffd65a', '#ffffff'], ['#ff98be', '#fff4c8']];
  for (let y = fs.y0 - 16; y < fs.y1 + 24; y += 5) {
    const baseMaxX = y >= fs2.y0 ? fs2.x1 : fs.x1;
    const edgeNoiseX = (U.fbm(y / 54, 3.7, 2) - 0.5) * 52;
    const maxX = baseMaxX + edgeNoiseX;
    for (let x = fs.x0; x < maxX; x += 5) {
      const jx = x + Math.floor((U.hash2(x, y) - 0.5) * 4);
      const jy = y + Math.floor((U.hash2(y, x) - 0.5) * 4);
      if (inFarmEx(jx, jy)) continue;
      if (!isGrass(jx, jy) || !isGrass(jx + 1, jy + 1) || !isGrass(jx - 1, jy - 1)) continue;
      // 边缘柔和渐隐，避免死板矩形切边
      const distEdge = Math.min(maxX - jx, (fs.y1 + 20 + (U.fbm(jx / 48, 7.1, 2) - 0.5) * 40) - jy, jy - (fs.y0 - 12 + (U.fbm(jx / 44, 1.9, 2) - 0.5) * 34));
      if (distEdge < 0) continue;
      const density = distEdge < 28 ? 0.72 * (distEdge / 28) : 0.72;
      if (U.hash2(x * 3, y * 7) > density) continue;
      const wave = Math.sin(jx * 0.018 + jy * 0.012) * 2.5 + U.noise(jx / 45, jy / 45) * 4;
      const fc = seaBands[Math.abs(Math.floor(wave)) % seaBands.length];
      P(g, jx, jy + 1, S.tuftD);
      P(g, jx - 1, jy, fc[0]); P(g, jx + 1, jy, fc[0]); P(g, jx, jy - 1, fc[0]); P(g, jx, jy + 1, fc[0]);
      P(g, jx, jy, fc[1]);
    }
  }
  // 幻想乡风情地表点缀 1：太阳花田（风车北西向阳灿烂金色向日葵！）
  if (S.id !== 'winter') {
    for (let sy = 382; sy <= 532; sy += 9) {
      for (let sx = 54; sx <= 192; sx += 9) {
        const jx = sx + Math.floor((U.hash2(sx, sy) - 0.5) * 4);
        const jy = sy + Math.floor((U.hash2(sy, sx) - 0.5) * 4);
        if (!isGrass(jx, jy) || Math.hypot(jx - 118, jy - 438) < 38) continue;
        if (U.hash2(sx * 5, sy * 3) > 0.62) continue;
        R(g, jx, jy, 1, 3, '#3c8a44'); P(g, jx - 1, jy + 1, '#5cb454');
        P(g, jx - 1, jy - 2, '#ffd438'); P(g, jx + 1, jy - 2, '#ffd438');
        P(g, jx, jy - 3, '#ffea68'); P(g, jx, jy - 1, '#f4a828');
        P(g, jx, jy - 2, '#6a3e24');
      }
    }
  }
  // 幻想乡风情地表点缀 2：彼岸花径（通往月影瞭望塔的绯红彼岸花丛！）
  for (let k = 0; k < 120; k++) {
    const hx = 1304 + Math.floor(rnd() * 172);
    const hy = 528 + Math.floor(rnd() * 92);
    if (!isGrass(hx, hy)) continue;
    P(g, hx, hy + 1, '#3b6a46');
    P(g, hx, hy, '#e42848'); P(g, hx - 1, hy - 1, '#ff4866'); P(g, hx + 1, hy - 1, '#ff4866'); P(g, hx, hy - 2, '#ff8ca0');
  }
  // 幻想乡风情地表点缀 3：迷途竹林翡翠苔藓落竹叶 + 魔法森林星尘小菌斑！
  for (let k = 0; k < 240; k++) {
    const bx = 382 + Math.floor(rnd() * 310), by = 842 + Math.floor(rnd() * 340);
    if (!isGrass(bx, by)) continue;
    R(g, bx, by, 3, 1, S.id === 'winter' ? '#a6c4c0' : '#4a8e58');
    P(g, bx + 2, by + 1, S.id === 'winter' ? '#d8eef4' : '#7ac874');
  }
  for (let k = 0; k < 110; k++) {
    const mx = 1220 + Math.floor(rnd() * 270), my = 152 + Math.floor(rnd() * 340);
    if (!isGrass(mx, my)) continue;
    P(g, mx, my, k % 2 ? '#c496ff' : '#7ae8ff');
    P(g, mx + 1, my, '#ffffff');
  }
  for (let cl = 0; cl < 90; cl++) {
    const cx = 40 + rnd() * (PW - 80), cy = 120 + rnd() * (PH - 160);
    const fc = S.flowers[Math.floor(rnd() * S.flowers.length)];
    for (let k = 0; k < 12; k++) {
      const x = Math.round(cx + (rnd() - 0.5) * 40), y = Math.round(cy + (rnd() - 0.5) * 26);
      if (!isGrass(x, y) || !isGrass(x + 1, y + 1)) continue;
      if (inFarmEx(x, y)) continue;
      P(g, x, y + 1, S.tuftD);
      P(g, x - 1, y, fc[0]); P(g, x + 1, y, fc[0]); P(g, x, y - 1, fc[0]); P(g, x, y + 1, fc[0]);
      P(g, x, y, fc[1]);
    }
  }
  for (let k = 0; k < 420; k++) {
    const x = Math.floor(rnd() * PW), y = Math.floor(rnd() * PH);
    if (m.kindAt(x, y) !== 1 || m.kindAt(x + 2, y + 1) !== 1) continue;
    P(g, x, y, '#b0a0a8'); P(g, x + 1, y, '#c8bcc4'); P(g, x, y + 1, '#8e8090');
  }
  // ===== 四季专属唯美地表布景（春落樱毯 / 夏繁花三叶草 / 秋红枫与金黄银杏落叶毯 / 冬柔雪丘与落梅！） =====
  if (S.id === 'autumn') {
    // 在树影下与林间小路旁铺满层次分明的红枫、橙枫、金黄银杏扇叶！
    const leafPals = [
      ['#d83a32', '#ff644e', 'maple'],  // 绯红枫叶
      ['#e87c2c', '#ffb254', 'maple'],  // 暖橙枫叶
      ['#f2bc2e', '#ffe46a', 'ginkgo'], // 金黄银杏叶
      ['#b83034', '#e85248', 'maple'],  // 深红丹枫
    ];
    for (let cl = 0; cl < 130; cl++) {
      const cx = 36 + rnd() * (PW - 72), cy = 128 + rnd() * (1040 - 128);
      if (inFarmEx(cx, cy)) continue;
      const pal = leafPals[cl % leafPals.length];
      for (let k = 0; k < 14; k++) {
        const x = Math.round(cx + (rnd() - 0.5) * 44), y = Math.round(cy + (rnd() - 0.5) * 28);
        const mk = m.kindAt(x, y);
        if (mk !== 0 && mk !== 1) continue;
        if (inFarmEx(x, y)) continue;
        if (pal[2] === 'ginkgo') {
          // 标志扇形小银杏叶
          R(g, x - 1, y, 3, 1, pal[0]); P(g, x, y - 1, pal[1]); P(g, x, y + 1, '#b88224');
        } else {
          // 星芒枫叶剪影
          P(g, x, y, pal[1]); P(g, x - 1, y, pal[0]); P(g, x + 1, y, pal[0]); P(g, x, y - 1, pal[0]); P(g, x, y + 1, pal[0]);
        }
      }
    }
  } else if (S.id === 'spring') {
    // 春日樱瓣微毯（缀在树荫与花路边）
    for (let cl = 0; cl < 85; cl++) {
      const cx = 36 + rnd() * (PW - 72), cy = 128 + rnd() * (1040 - 128);
      if (inFarmEx(cx, cy)) continue;
      for (let k = 0; k < 10; k++) {
        const x = Math.round(cx + (rnd() - 0.5) * 34), y = Math.round(cy + (rnd() - 0.5) * 22);
        const mk = m.kindAt(x, y);
        if ((mk !== 0 && mk !== 1) || inFarmEx(x, y)) continue;
        R(g, x, y, 2, 1, k % 2 ? '#ffc4d8' : '#ffe6f0');
      }
    }
  } else if (S.id === 'winter') {
    // 冬日蓬松雪堆微光 + 零星娇艳红梅落瓣！
    for (let k = 0; k < 180; k++) {
      const x = 32 + Math.floor(rnd() * (PW - 64)), y = 132 + Math.floor(rnd() * (1020 - 132));
      if (m.kindAt(x, y) !== 0 || inFarmEx(x, y)) continue;
      ellFill(g, x, y, 5 + rnd() * 5, 2.2, '#f2f8ff');
      ellFill(g, x + 1, y + 1, 4, 1.4, '#d4e2f2');
      if (k % 7 === 0) { P(g, x - 2, y, '#ef5878'); P(g, x + 2, y - 1, '#ff98b2'); }
    }
  }
  for (let k = 0; k < 3200; k++) {
    const x = Math.floor(rnd() * PW), y = Math.floor(rnd() * PH);
    if (m.kindAt(x, y) !== 2) continue;
    if (y > 1060) continue; // 沙滩不长淡水芦苇
    const wd = m.waterD(x, y);
    if (wd > 3.5 || y < 145) continue;
    if (Math.abs(x - 1288) < 16 && y > 640 && y < 760) continue;
    const h = 3 + Math.floor(rnd() * 4);
    for (let j = 0; j < h; j++) P(g, x, y - j, j === h - 1 ? S.tuftL : S.tuftD);
    if (rnd() < 0.3) { P(g, x, y - h, '#8a5a3c'); P(g, x, y - h - 1, '#8a5a3c'); }
  }
  // 黄金沙滩上的贝壳、海星、海岸漂流木与沙滩草丛（增加自然海岸质感！）
  for (let k = 0; k < 220; k++) {
    const x = 24 + Math.floor(rnd() * (PW - 48));
    const cy = Math.floor(m.coastY(x));
    const y = cy - 6 - Math.floor(rnd() * 44);
    if (m.kindAt(x, y) !== 2 || (x > 740 && x < 796) || (x > 290 && x < 350) || (x > 1274 && x < 1340)) continue;
    const t2 = rnd();
    if (t2 < 0.26) {
      const sc = t2 < 0.13 ? '#ff88a0' : '#ffb468';
      P(g, x, y, sc); P(g, x - 1, y, sc); P(g, x + 1, y, sc); P(g, x, y - 1, sc); P(g, x, y + 1, sc); P(g, x, y, '#fff0e6');
    } else if (t2 < 0.62) {
      R(g, x, y, 3, 2, '#fff6f0'); P(g, x + 1, y, '#f4b8c8'); P(g, x, y + 2, '#cbb6a4');
    } else if (t2 < 0.72 && y < cy - 22) {
      // 柔和海岸细草丛
      R(g, x, y - 2, 1, 3, S.tuftD); R(g, x - 1, y - 1, 1, 2, S.tuftL); R(g, x + 1, y - 2, 1, 3, S.tuftL);
    } else {
      R(g, x, y, 2, 1, '#c8b49e'); P(g, x, y - 1, '#ece0cc');
    }
  }
  if (S.id !== 'winter') {
    for (let k = 0; k < 56; k++) {
      const a = rnd() * Math.PI * 2, r = 0.22 + rnd() * 0.65;
      const x = Math.round(m.lake.cx + Math.cos(a) * m.lake.rx * r), y = Math.round(m.lake.cy + Math.sin(a) * m.lake.ry * r);
      if (m.waterD(x, y) > -10) continue;
      ellFill(g, x, y, 3, 2, '#4f9a52'); ellFill(g, x - 0.5, y - 0.5, 2, 1, '#6cbd5c');
      if (rnd() < 0.35) { P(g, x, y - 1, '#ffb3c8'); P(g, x - 1, y - 1, '#ff8fb0'); P(g, x, y - 2, '#ffd6e4'); }
    }
  }
  // 瀑布后秘密踏脚石
  for (const [sx, sy] of [[m.fallX - 38, 124], [m.fallX - 28, 120], [m.fallX - 18, 115], [m.fallX - 8, 112]]) {
    ellFill(g, sx, sy + 1, 6, 4, '#5a5064');
    ellFill(g, sx, sy, 5, 3, '#9a8fa0');
    ellFill(g, sx - 1, sy - 1, 3, 1.5, '#c4bcc8');
    P(g, sx + 2, sy - 1, '#6aae5a');
  }
  // 桥
  {
    const b = m.bridge;
    R(g, b.x, b.y + 4, b.w, b.h - 6, '#a86b3d');
    for (let x = b.x; x < b.x + b.w; x += 4) {
      R(g, x, b.y + 4, 3, b.h - 6, (x / 4) % 2 ? '#c98c55' : '#d39a62');
      R(g, x, b.y + 4, 3, 1, '#e2ad74');
      R(g, x + 3, b.y + 4, 1, b.h - 6, '#86583a');
    }
    R(g, b.x, b.y + b.h - 2, b.w, 2, 'rgba(59,42,58,0.28)');
  }
  // 码头
  {
    const d = m.dock;
    R(g, d.x - 1, d.y, d.w + 2, d.h, '#3b2a3a');
    for (let y = d.y; y < d.y + d.h; y += 4) {
      R(g, d.x, y, d.w, 3, (y / 4) % 2 ? '#c98c55' : '#d39a62');
      R(g, d.x, y, d.w, 1, '#e2ad74');
      R(g, d.x, y + 3, d.w, 1, '#86583a');
    }
    for (const py of [d.y + 20, d.y + 48, d.y + d.h - 4]) {
      R(g, d.x - 3, py, 3, 6, '#7a4a2b'); R(g, d.x + d.w, py, 3, 6, '#7a4a2b');
      P(g, d.x - 3, py, '#a8754f'); P(g, d.x + d.w, py, '#a8754f');
    }
    R(g, d.x, d.y + d.h, d.w, 2, '#4f9ac8');
  }
  // 三座海岸观景木栈桥（自然温润原木质感，绝不在座椅旁堆刺眼路灯！）
  const drawPier = (p) => {
    R(g, p.x - 1, p.y, p.w + 2, p.h + 2, '#3b2a3a');
    for (let y = p.y; y < p.y + p.h; y += 4) {
      R(g, p.x, y, p.w, 3, (y / 4) % 2 ? '#c98c55' : '#d69e66');
      R(g, p.x, y, p.w, 1, '#e8ba82');
      R(g, p.x, y + 3, p.w, 1, '#86583a');
    }
    R(g, p.x, p.y, 2, p.h, '#9c6440'); R(g, p.x + p.w - 2, p.y, 2, p.h, '#9c6440');
    for (let py = p.y + 14; py < p.y + p.h - 4; py += 26) {
      R(g, p.x - 3, py, 4, 7, '#6b432d'); R(g, p.x + p.w - 1, py, 4, 7, '#6b432d');
      R(g, p.x - 2, py, 2, 2, '#b07a4e'); R(g, p.x + p.w, py, 2, 2, '#b07a4e');
    }
    R(g, p.x, p.y + p.h + 1, p.w, 3, '#2d7fb8');
  };
  drawPier(m.seaPier);
  drawPier(m.westPier);
  drawPier(m.eastPier);
  m.ground = gcv;
};

// =====================================================
//  水帘星晶洞（瀑布后的秘密空间！）
// =====================================================
World.buildCave = function () {
  const TW = 26, TH = 18, PW = TW * TILE, PH = TH * TILE;
  const m = {
    name: 'cave', tw: TW, th: TH, pw: PW, ph: PH, indoor: true, isCave: true,
    solid: new Uint8Array(TW * TH), baseSolid: new Uint8Array(TW * TH), water: new Uint8Array(TW * TH),
    objects: [], interact: [], lights: [],
  };
  const gcv = U.canvas(PW, PH), g = gcv.ctx;
  const pool = { cx: 318, cy: 176, rx: 64, ry: 52 };
  m.pool = pool;
  const img = g.createImageData(PW, PH), D = img.data;
  const put = (i, rgb) => { D[i * 4] = rgb[0]; D[i * 4 + 1] = rgb[1]; D[i * 4 + 2] = rgb[2]; D[i * 4 + 3] = 255; };
  const wallR = ['#1a1630', '#242042', '#322c56', '#463e70'].map(U.hex);
  const floorR = ['#2c2848', '#363258', '#423d68'].map(U.hex);
  const waterR = ['#d8ffff', '#70e0f2', '#42b6d8', '#2a86b4'].map(U.hex);
  const kind = new Uint8Array(PW * PH);

  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const i = y * PW + x;
    const dth = U.dither(x, y) - 0.5;
    const edge = x < 24 + U.noise(x / 12, y / 12) * 14 || x > PW - 24 - U.noise(x / 12, y / 12) * 14
      || y < 38 + U.noise(x / 18, y / 10) * 14 || (y > PH - 20 && Math.abs(x - PW / 2) > 26);
    if (edge) {
      kind[i] = 1;
      const v = U.fbm(x / 14, y / 14, 2) + dth * 0.25;
      put(i, wallR[v < 0.35 ? 0 : v < 0.55 ? 1 : v < 0.78 ? 2 : 3]);
      continue;
    }
    const nx = (x - pool.cx) / pool.rx, ny = (y - pool.cy) / pool.ry;
    const pd = (Math.sqrt(nx * nx + ny * ny) - 1) * 52 + (U.noise(x / 20, y / 20) - 0.5) * 10;
    if (pd < 0) {
      kind[i] = 3;
      const dep = -pd + dth * 2.5;
      put(i, dep < 2 ? waterR[0] : dep < 9 ? waterR[1] : dep < 24 ? waterR[2] : waterR[3]);
      continue;
    }
    kind[i] = 0;
    let v = U.fbm(x / 22, y / 22, 2) + dth * 0.16;
    if (pd < 5) v -= 0.2;
    put(i, floorR[v < 0.4 ? 0 : v < 0.65 ? 1 : 2]);
  }
  g.putImageData(img, 0, 0);
  for (let y = 96; y < PH - 16; y += 12) {
    const sx = Math.round(208 + Math.sin(y * 0.03) * 6);
    ellFill(g, sx, y, 10, 4, '#544e80');
    ellFill(g, sx, y - 1, 8, 3, '#6c669e');
  }
  m.ground = gcv;
  m.kindAt = (x, y) => (x < 0 || y < 0 || x >= PW || y >= PH) ? 1 : kind[(y | 0) * PW + (x | 0)];
  m.isWaterPx = (x, y) => m.kindAt(x, y) === 3;

  const tidx = (tx, ty) => ty * TW + tx;
  for (let ty = 0; ty < TH; ty++) for (let tx = 0; tx < TW; tx++) {
    const cx = tx * TILE + 8, cy = ty * TILE + 8;
    const k = m.kindAt(cx, cy);
    let s = (k === 1 || k === 3) ? 1 : 0;
    if (ty === TH - 1 && (tx === 12 || tx === 13)) s = 0;
    m.baseSolid[tidx(tx, ty)] = s; m.solid[tidx(tx, ty)] = s;
    if (k === 3) m.water[tidx(tx, ty)] = 1;
  }

  m.objects.push({ type: 'altar', spr: Art.crystalAltar, x: 208, y: 88 });
  m.baseSolid[tidx(12, 5)] = 1; m.baseSolid[tidx(13, 5)] = 1; m.solid[tidx(12, 5)] = 1; m.solid[tidx(13, 5)] = 1;
  m.interact.push({ x: 184, y: 68, w: 48, h: 36, label: '星愿水晶台', action: 'crystalAltar' });
  m.lights.push({ x: 208, y: 72, r: 90, c: 'crystal' });
  m.lights.push({ x: 318, y: 176, r: 96, c: 'aqua' });
  m.lights.push({ x: 208, y: PH - 10, r: 64, c: 'aqua' });

  const shrooms = [[156, 92], [260, 92], [72, 130], [82, 232], [250, 238], [340, 108]];
  shrooms.forEach(([x, y], i) => {
    m.objects.push({ type: 'spr', spr: Art.glowShrooms[i % 3], x, y });
    m.lights.push({ x, y: y - 5, r: 34, c: i % 2 ? 'crystal' : 'aqua' });
  });

  const caveNodes = [
    ['crystal', 76, 106, 6, 3], ['crystal', 112, 86, 6, 3], ['crystal', 310, 92, 6, 3],
    ['gold', 68, 166, 6, 2], ['gold', 102, 200, 6, 2], ['gold', 132, 152, 6, 2],
    ['iron', 78, 224, 5, 1], ['iron', 142, 220, 5, 1], ['copper', 120, 118, 4, 0],
  ];
  caveNodes.forEach(([ore, x, y, hp, req], i) => {
    const tx = Math.floor(x / TILE), ty = Math.floor((y - 3) / TILE);
    m.objects.push({ type: 'ore', ore, x, y, nid: 'c' + i, hp, maxHp: hp, tierReq: req, hitT: 0, tx, ty });
    m.solid[tidx(tx, ty)] = 1;
    if (ore === 'crystal') m.lights.push({ x, y: y - 10, r: 36, c: 'crystal' });
  });

  m.interact.push({ x: 184, y: PH - 18, w: 48, h: 18, label: '走出瀑布', action: 'exitCave', auto: 'down' });
  m.spawnDoor = { x: 208, y: PH - 26, dir: 'up' };
  return m;
};

// =====================================================
//  云边矿洞（专属采矿场景：石材 / 铜矿 / 铁矿 / 金矿 / 深处紫水晶）
// =====================================================
World.buildMine = function () {
  const TW = 28, TH = 20, PW = TW * TILE, PH = TH * TILE;
  const m = {
    name: 'mine', tw: TW, th: TH, pw: PW, ph: PH, indoor: true, isMine: true,
    solid: new Uint8Array(TW * TH), baseSolid: new Uint8Array(TW * TH), water: new Uint8Array(TW * TH),
    objects: [], interact: [], lights: [],
  };
  const gcv = U.canvas(PW, PH), g = gcv.ctx;
  const img = g.createImageData(PW, PH), D = img.data;
  const put = (i, rgb) => { D[i * 4] = rgb[0]; D[i * 4 + 1] = rgb[1]; D[i * 4 + 2] = rgb[2]; D[i * 4 + 3] = 255; };
  const wallR = ['#201a28', '#2f2638', '#42364c', '#584b62'].map(U.hex);
  const floorR = ['#3c3342', '#4a4052', '#5a4f62'].map(U.hex);
  const dirtR = ['#68534a', '#7c6558', '#8e7566'].map(U.hex);
  const kind = new Uint8Array(PW * PH);

  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const i = y * PW + x;
    const dth = U.dither(x, y) - 0.5;
    const n1 = U.noise(x / 14, y / 14) * 14;
    const edge = x < 24 + n1 || x > PW - 24 - n1
      || y < 38 + U.noise(x / 18, y / 10) * 14
      || (y > PH - 20 && Math.abs(x - PW / 2) > 26);
    if (edge) {
      kind[i] = 1;
      const v = U.fbm(x / 13, y / 13, 2) + dth * 0.25;
      put(i, wallR[v < 0.35 ? 0 : v < 0.56 ? 1 : v < 0.78 ? 2 : 3]);
      continue;
    }
    kind[i] = 0;
    const nearTrack = (Math.abs(x - 224) < 16 && y > 136) || (Math.abs(y - 160) < 14 && x > 110 && x < 338);
    const v = U.fbm(x / 20, y / 20, 2) + dth * 0.16;
    if (nearTrack && v > 0.34) put(i, dirtR[v < 0.48 ? 0 : v < 0.68 ? 1 : 2]);
    else put(i, floorR[v < 0.4 ? 0 : v < 0.68 ? 1 : 2]);
  }
  g.putImageData(img, 0, 0);

  // 洞内矿车铁轨与枕木
  for (let y = 152; y < PH - 6; y += 5) R(g, 214, y, 20, 2, '#6b4732');
  R(g, 217, 150, 2, PH - 150, '#9ea4b8'); R(g, 229, 150, 2, PH - 150, '#9ea4b8');
  for (let x = 128; x <= 320; x += 5) R(g, x, 154, 2, 16, '#6b4732');
  R(g, 126, 156, 196, 2, '#9ea4b8'); R(g, 126, 166, 196, 2, '#9ea4b8');

  // 支护木梁与洞壁火把
  const torches = [[196, PH - 34], [252, PH - 34], [86, 158], [362, 158], [160, 62], [288, 62]];
  m.torches = torches;
  for (const [tx, ty] of torches) {
    R(g, tx - 2, ty - 1, 4, 8, '#7a4a2b'); R(g, tx - 3, ty - 3, 6, 3, '#544a5c');
    m.lights.push({ x: tx, y: ty - 4, r: 74, c: 'warm' });
  }
  // 矿洞入口木门框
  R(g, 194, PH - 18, 6, 18, '#8a5a3c'); R(g, 248, PH - 18, 6, 18, '#8a5a3c');
  // 地面散落小碎石细节
  const rnd = U.rng(9090);
  for (let k = 0; k < 90; k++) {
    const sx = 38 + Math.floor(rnd() * (PW - 76)), sy = 50 + Math.floor(rnd() * (PH - 80));
    if (kind[sy * PW + sx] === 0) { P(g, sx, sy, '#6e627a'); P(g, sx + 1, sy, '#867a92'); }
  }

  m.ground = gcv;
  m.kindAt = (x, y) => (x < 0 || y < 0 || x >= PW || y >= PH) ? 1 : kind[(y | 0) * PW + (x | 0)];
  m.isWaterPx = () => false;

  const tidx = (tx, ty) => ty * TW + tx;
  for (let ty = 0; ty < TH; ty++) for (let tx = 0; tx < TW; tx++) {
    const cx = tx * TILE + 8, cy = ty * TILE + 8;
    let s = m.kindAt(cx, cy) === 1 ? 1 : 0;
    if (ty === TH - 1 && (tx === 13 || tx === 14)) s = 0;
    m.baseSolid[tidx(tx, ty)] = s; m.solid[tidx(tx, ty)] = s;
  }

  // 分层丰富矿脉：南/西=石头&铜矿，中/东=铁矿&铜矿，北深处=金矿&稀有紫水晶
  const nodes = [
    // 南区与西区（基础镐即可采）
    ['rock', 0, 128, 256, 3, 0], ['rock', 1, 166, 232, 3, 0], ['rock', 2, 286, 242, 3, 0],
    ['rock', 0, 328, 256, 3, 0], ['rock', 1, 88, 212, 3, 0],  ['rock', 2, 356, 206, 3, 0],
    ['copper', 0, 92, 248, 4, 0], ['copper', 0, 140, 204, 4, 0], ['copper', 0, 74, 182, 4, 0],
    ['copper', 0, 178, 198, 4, 0], ['copper', 0, 276, 204, 4, 0], ['copper', 0, 318, 214, 4, 0], ['copper', 0, 370, 242, 4, 0],
    // 中区与东区（铜镐采铁矿）
    ['iron', 0, 78, 124, 5, 1], ['iron', 0, 126, 118, 5, 1], ['iron', 0, 168, 128, 5, 1],
    ['iron', 0, 286, 124, 5, 1], ['iron', 0, 336, 118, 5, 1], ['iron', 0, 374, 134, 5, 1],
    ['rock', 1, 256, 126, 3, 0], ['copper', 0, 108, 146, 4, 0],
    // 深处北区（铁镐采金矿，金镐采水晶）
    ['gold', 0, 96, 82, 6, 2], ['gold', 0, 148, 76, 6, 2], ['gold', 0, 224, 72, 6, 2],
    ['gold', 0, 304, 78, 6, 2], ['gold', 0, 354, 88, 6, 2],
    ['crystal', 0, 188, 68, 6, 3], ['crystal', 0, 262, 68, 6, 3],
  ];
  nodes.forEach(([kindType, v, x, y, hp, req], i) => {
    const tx = Math.floor(x / TILE), ty = Math.floor((y - 3) / TILE);
    if (kindType === 'rock') {
      m.objects.push({ type: 'rock', var: v, x, y, nid: 'm' + i, hp, maxHp: hp, tierReq: req, hitT: 0, tx, ty });
    } else {
      m.objects.push({ type: 'ore', ore: kindType, x, y, nid: 'm' + i, hp, maxHp: hp, tierReq: req, hitT: 0, tx, ty });
      if (kindType === 'crystal') m.lights.push({ x, y: y - 10, r: 38, c: 'crystal' });
    }
    m.solid[tidx(tx, ty)] = 1;
  });

  m.interact.push({ x: 200, y: PH - 18, w: 48, h: 18, label: '离开矿洞', action: 'exitMine', auto: 'down' });
  m.spawnDoor = { x: 224, y: PH - 28, dir: 'up' };
  return m;
};

// =====================================================
//  宽敞室内（22x14）
// =====================================================
World.INTERIOR_SLOTS = {
  tapestry:   { x: 52,  y: 34,  wall: true },
  fireplace:  { x: 320, y: 120, tiles: [[19, 6], [20, 6], [19, 7], [20, 7]], interact: { x: 298, y: 98, w: 40, h: 36, label: '拨弄炉火', action: 'furn', fid: 'fireplace' }, light: { x: 320, y: 112, r: 58, c: 'warm' } },
  piano:      { x: 34,  y: 156, tiles: [[1, 8], [2, 8], [1, 9], [2, 9]], interact: { x: 16, y: 128, w: 42, h: 38, label: '弹弹小钢琴', action: 'furn', fid: 'piano' } },
  aquarium:   { x: 318, y: 66,  tiles: [[19, 3], [20, 3]], interact: { x: 298, y: 40, w: 40, h: 34, label: '喂小鱼', action: 'furn', fid: 'aquarium' }, light: { x: 318, y: 50, r: 44, c: 'aqua' } },
  teddy:      { x: 248, y: 100, tiles: [[15, 5], [16, 5]], interact: { x: 234, y: 80, w: 30, h: 28, label: '抱抱大熊', action: 'furn', fid: 'teddy' } },
  cat_tree:   { x: 26,  y: 196, tiles: [[1, 11], [2, 11]], interact: { x: 16, y: 168, w: 34, h: 34, label: '撸猫爬架小猫', action: 'furn', fid: 'cat_tree' } },
  projector:  { x: 136, y: 132, tiles: [[8, 7]], interact: { x: 124, y: 112, w: 26, h: 28, label: '开关星空投影灯', action: 'furn', fid: 'projector' }, light: { x: 136, y: 118, r: 42, c: 'crystal' } },
  kotatsu:    { x: 108, y: 192, tiles: [[5, 10], [6, 10], [7, 10], [5, 11], [6, 11], [7, 11]], interact: { x: 86, y: 168, w: 48, h: 34, label: '在暖桌喝热茶', action: 'furn', fid: 'kotatsu' } },
  cake:       { x: 214, y: 196, tiles: [[13, 11]], interact: { x: 198, y: 174, w: 32, h: 30, label: '吹生日蜡烛许愿', action: 'furn', fid: 'cake' }, light: { x: 214, y: 174, r: 30, c: 'warm' } },
  floral_arc: { x: 326, y: 198, tiles: [[20, 11]] },
};

World.buildInterior = function () {
  const TW = 22, TH = 14;
  const m = {
    name: 'interior', tw: TW, th: TH, pw: TW * TILE, ph: TH * TILE,
    solid: new Uint8Array(TW * TH), baseSolid: new Uint8Array(TW * TH), water: new Uint8Array(TW * TH),
    objects: [], baseObjects: [], interact: [], baseInteract: [], lights: [], baseLights: [], indoor: true,
  };
  const setSolid = (tx, ty, v = 1) => { if (tx >= 0 && ty >= 0 && tx < TW && ty < TH) { m.baseSolid[ty * TW + tx] = v; m.solid[ty * TW + tx] = v; } };
  for (let tx = 0; tx < TW; tx++) for (let ty = 0; ty < TH; ty++) {
    if (ty <= 2 || tx === 0 || tx === TW - 1 || ty === TH - 1) setSolid(tx, ty);
  }
  setSolid(10, 13, 0); setSolid(11, 13, 0);
  m.ground = Interior.bakeRoom(TW, TH);
  m.kindAt = () => 9;
  m.isWaterPx = () => false;

  const A = Interior.art;
  const add = (o, tiles) => { m.baseObjects.push(o); if (tiles) for (const [a, b] of tiles) setSolid(a, b); return o; };
  add({ type: 'spr', spr: A.bed, x: 34, y: 98 }, [[1, 3], [2, 3], [1, 4], [2, 4], [1, 5], [2, 5]]);
  m.baseInteract.push({ x: 16, y: 50, w: 36, h: 52, label: '睡觉', action: 'sleep' });
  add({ type: 'spr', spr: A.nightstand, x: 60, y: 64, lamp: 'nightstand' }, [[3, 3]]);
  m.baseInteract.push({ x: 48, y: 46, w: 24, h: 28, label: '开关室内灯', action: 'toggleLights' });
  m.baseLights.push({ x: 60, y: 48, r: 42, c: 'warm', roomLight: true });
  add({ type: 'spr', spr: A.wardrobe, x: 88, y: 64 }, [[4, 3], [5, 3], [6, 3]]);
  m.baseInteract.push({ x: 70, y: 30, w: 36, h: 36, label: '换装 / 布置小屋', action: 'wardrobe' });
  m.windowRect = { x: 112, y: 7, w: 28, h: 24 };
  add({ type: 'tv', spr: A.tv, x: 176, y: 64 }, [[9, 3], [10, 3], [11, 3], [12, 3]]);
  m.baseInteract.push({ x: 148, y: 24, w: 56, h: 42, label: '看电视', action: 'tv', focus: { x: 176, y: 40 } });
  add({ type: 'spr', spr: A.plant, x: 210, y: 62 }, [[13, 3]]);
  m.photoRect = { x: 220, y: 8, w: 54, h: 32 };
  m.baseInteract.push({ x: 218, y: 14, w: 58, h: 42, label: '看照片墙', action: 'photo', focus: { x: 247, y: 24 } });
  add({ type: 'music', spr: A.recordTable, x: 290, y: 64 }, [[17, 3], [18, 3]]);
  m.baseInteract.push({ x: 272, y: 34, w: 36, h: 32, label: '听唱片', action: 'music', focus: { x: 290, y: 48 } });
  m.recordPos = { x: 286, y: 44 };
  add({ type: 'spr', spr: A.sofa, x: 176, y: 126 }, [[9, 7], [10, 7], [11, 7], [12, 7]]);
  m.baseInteract.push({ x: 150, y: 106, w: 52, h: 24, label: '坐沙发', action: 'sofa' });
  add({ type: 'spr', spr: A.floorLamp, x: 214, y: 124, lamp: 'floor' }, [[13, 7]]);
  m.baseInteract.push({ x: 200, y: 100, w: 28, h: 34, label: '开关室内灯', action: 'toggleLights' });
  m.baseLights.push({ x: 214, y: 98, r: 58, c: 'warm', roomLight: true });
  add({ type: 'spr', spr: A.table, x: 274, y: 162 }, [[16, 8], [17, 8], [16, 9], [17, 9]]);
  add({ type: 'spr', spr: A.chairR, x: 248, y: 158 }, [[15, 9]]);
  add({ type: 'spr', spr: A.chairL, x: 300, y: 158 }, [[18, 9]]);
  add({ type: 'spr', spr: A.bookcase, x: 64, y: 196 }, [[3, 11], [4, 11]]);
  m.baseInteract.push({ x: 46, y: 168, w: 36, h: 34, label: '翻翻书', action: 'books' });
  add({ type: 'spr', spr: A.plant2, x: 326, y: 160 }, [[20, 9]]);
  m.baseInteract.push({ x: 160, y: 204, w: 32, h: 20, label: '出门', action: 'exitHouse', auto: 'down' });
  m.baseLights.push({ x: 176, y: 112, r: 155, c: 'ceiling', roomLight: true });
  m.spawnDoor = { x: 176, y: 196, dir: 'up' };
  m.spawnBed = { x: 68, y: 108, dir: 'down' };
  World.refreshInterior(m, [], []);
  return m;
};

World.refreshInterior = function (m, owned = [], hidden = []) {
  m.solid.set(m.baseSolid);
  m.objects = m.baseObjects.slice();
  m.interact = m.baseInteract.slice();
  m.lights = m.baseLights.slice();
  m.wallDecor = [];
  for (const fid of owned) {
    if (hidden.includes(fid)) continue;
    const slot = World.INTERIOR_SLOTS[fid];
    if (!slot || !Interior.art[fid]) continue;
    if (slot.wall) { m.wallDecor.push({ fid, spr: Interior.art[fid], x: slot.x, y: slot.y }); continue; }
    m.objects.push({ type: 'furn', fid, spr: Interior.art[fid], x: slot.x, y: slot.y });
    if (slot.tiles) for (const [tx, ty] of slot.tiles) m.solid[ty * m.tw + tx] = 1;
    if (slot.interact) m.interact.push(slot.interact);
    if (slot.light) m.lights.push(slot.light);
  }
};

World.isSolid = function (m, px, py) {
  const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= m.tw || ty >= m.th) return true;
  return m.solid[ty * m.tw + tx] === 1;
};
