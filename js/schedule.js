'use strict';
// =====================================================
//  动物 NPC 日程系统（严肃复刻星露谷物语作息逻辑）
//  路网寻路 / 星期与天气分支 / 精准营业时间 / 实时走动与动作 / 场景化对话 / 每日好感度
// =====================================================
const NPCSched = {
  SPEED: 38, // 像素 / 秒（与 1 秒 = 1 游戏分钟对齐，跨图散步约 15~28 游戏分钟）

  // 营业时间与主题色（用于小地图头像与门牌告示）
  META: {
    bunny: { open: 9 * 60, close: 17 * 60, hoursText: '09:00 ~ 17:00', homeDoor: 'bunny_door', shopNode: 'bunny_shop', color: '#ff96b4', icon: '🐰' },
    fox:   { open: 9 * 60, close: 17 * 60 + 30, hoursText: '09:00 ~ 17:30', homeDoor: 'fox_door',   shopNode: 'fox_shop',   color: '#f29248', icon: '🦊' },
    bear:  { open: 9 * 60, close: 16 * 60 + 30, hoursText: '09:00 ~ 16:30', homeDoor: 'bear_door',  shopNode: 'bear_shop',  color: '#a8724e', icon: '🐻' },
    shiba: { open: 8 * 60, close: 17 * 60, hoursText: '08:00 ~ 17:00', homeDoor: 'shiba_door', shopNode: 'shiba_shop', color: '#edb25e', icon: '🐶' },
    maid:  { open: 8 * 60 + 30, close: 20 * 60, hoursText: '08:30 ~ 20:00', homeDoor: 'cafe_front', shopNode: 'cafe_front', color: '#f6a8c6', icon: '🎀' },
    witch: { open: 10 * 60, close: 22 * 60, hoursText: '10:00 ~ 22:00', homeDoor: 'obs_front',  shopNode: 'obs_front',  color: '#a884e8', icon: '🔮' },
    miko:  { open: 8 * 60, close: 19 * 60 + 30, hoursText: '08:00 ~ 19:30', homeDoor: 'clock_front', shopNode: 'well_front', color: '#e85a78', icon: '🌸' },
    ghost: { open: 19 * 60 + 30, close: 24 * 60, hoursText: '19:30 ~ 次日 05:00（仅限夜晚）', homeDoor: 'watchtower_front', shopNode: 'watchtower_front', color: '#8ad8ff', icon: '👻' },
  },

  // 全图可行走道路节点（100% 落在土路 / 石板广场 / 木桥 / 木码头上，绝不穿墙涉水）
  NODES: {
    flower_nw:      [216, 322],
    farm_gate:      [432, 322],
    cabin_road:     [464, 322],
    main_bend:      [604, 322],
    farm_west_j:    [216, 432],
    farm_west_view: [292, 432],
    windmill_j:     [216, 456],
    windmill_front: [134, 456],
    archway:        [216, 496],
    well_j:         [216, 682],
    well_front:     [262, 682],
    swing_front:    [216, 834],

    plaza_w:        [640, 368],
    bunny_yard:     [728, 368],
    bunny_shop:     [728, 334],
    bunny_door:     [704, 322],
    plaza_hang_l:   [758, 368],
    plaza_c:        [776, 368],
    plaza_hang_m:   [776, 354],
    plaza_hang_r:   [794, 368],
    plaza_hang_b:   [776, 386],
    fox_yard:       [824, 368],
    fox_shop:       [824, 334],
    fox_door:       [848, 322],
    mine_j:         [944, 368],

    bear_j:         [944, 286],
    bear_shop:      [998, 278],
    bear_door:      [1020, 266],
    fall_j:         [944, 166],
    mine_front:     [944, 134],
    fall_mid:       [1062, 166],
    fall_view:      [1096, 146],

    shiba_j:        [976, 424],
    shiba_turn:     [976, 550],
    shiba_shop:     [1022, 542],
    shiba_door:     [1044, 530],

    bridge_w:       [1110, 424],
    bridge_e:       [1200, 424],
    sakura_corner:  [1288, 424],
    sakura_mid:     [1288, 524],
    dock_top:       [1288, 656],
    dock_tip:       [1288, 738],

    south_exit:     [776, 412],
    south_1:        [776, 560],
    south_2:        [836, 700],
    south_3:        [920, 840],
    south_4:        [1020, 982],
    overlook:       [1188, 982],

    sea_road_1:     [768, 760],
    sea_road_2:     [768, 1140],
    sea_beach:      [768, 1276],
    sea_pier_mid:   [768, 1360],
    sea_bench_view: [768, 1412],

    // 新增三大标志性建筑周边可行走节点（女仆咖啡馆 / 星夜天文台 / 花房 / 钟楼广场）
    clock_front:      [776, 250],
    greenhouse_front: [512, 628],
    cafe_j:           [860, 1226],
    cafe_front:       [944, 1228],
    obs_j:            [1288, 366],
    obs_front:        [1392, 366],
    watchtower_front: [1396, 586],
  },

  EDGES: [
    ['flower_nw', 'farm_gate'], ['farm_gate', 'cabin_road'], ['cabin_road', 'main_bend'], ['main_bend', 'plaza_w'],
    ['flower_nw', 'farm_west_j'], ['farm_west_j', 'farm_west_view'], ['farm_west_j', 'windmill_j'],
    ['windmill_j', 'windmill_front'], ['windmill_j', 'archway'], ['archway', 'well_j'],
    ['well_j', 'well_front'], ['well_j', 'swing_front'],

    ['plaza_w', 'bunny_yard'], ['bunny_yard', 'bunny_shop'], ['bunny_shop', 'bunny_door'],
    ['bunny_yard', 'plaza_hang_l'], ['plaza_hang_l', 'plaza_c'], ['plaza_c', 'plaza_hang_m'],
    ['plaza_c', 'plaza_hang_r'], ['plaza_c', 'plaza_hang_b'], ['plaza_hang_r', 'fox_yard'],
    ['fox_yard', 'fox_shop'], ['fox_shop', 'fox_door'], ['fox_yard', 'mine_j'],

    ['mine_j', 'bear_j'], ['bear_j', 'bear_shop'], ['bear_shop', 'bear_door'],
    ['bear_j', 'fall_j'], ['fall_j', 'mine_front'], ['fall_j', 'fall_mid'], ['fall_mid', 'fall_view'],

    ['mine_j', 'shiba_j'], ['shiba_j', 'shiba_turn'], ['shiba_turn', 'shiba_shop'], ['shiba_shop', 'shiba_door'],
    ['shiba_j', 'bridge_w'], ['bridge_w', 'bridge_e'], ['bridge_e', 'sakura_corner'],
    ['sakura_corner', 'sakura_mid'], ['sakura_mid', 'dock_top'], ['dock_top', 'dock_tip'],

    ['plaza_hang_b', 'south_exit'], ['south_exit', 'south_1'], ['south_1', 'south_2'],
    ['south_2', 'south_3'], ['south_3', 'south_4'], ['south_4', 'overlook'],
    ['south_1', 'sea_road_1'], ['sea_road_1', 'sea_road_2'], ['sea_road_2', 'sea_beach'],
    ['sea_beach', 'sea_pier_mid'], ['sea_pier_mid', 'sea_bench_view'],

    ['plaza_hang_m', 'clock_front'],
    ['south_1', 'greenhouse_front'], ['well_front', 'greenhouse_front'],
    ['sea_beach', 'cafe_j'], ['cafe_j', 'cafe_front'],
    ['sakura_corner', 'obs_j'], ['obs_j', 'obs_front'],
  ],

  adj: null,
  pathCache: {},

  initGraph() {
    if (this.adj) return;
    this.adj = {};
    for (const k in this.NODES) this.adj[k] = [];
    for (const [a, b] of this.EDGES) {
      const pa = this.NODES[a], pb = this.NODES[b];
      const d = Math.hypot(pa[0] - pb[0], pa[1] - pb[1]);
      this.adj[a].push([b, d]);
      this.adj[b].push([a, d]);
    }
  },

  nearestNode(x, y) {
    let best = 'plaza_c', bd = 1e9;
    for (const k in this.NODES) {
      const p = this.NODES[k], d = Math.hypot(p[0] - x, p[1] - y);
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  },

  // Dijkstra 最短路，返回坐标点序列 [[x,y], ...]
  findPath(fromId, toId) {
    this.initGraph();
    if (fromId === toId) return [this.NODES[toId].slice()];
    const key = fromId + '>' + toId;
    if (this.pathCache[key]) return this.pathCache[key].map(p => p.slice());
    const dist = {}, prev = {}, vis = new Set();
    for (const k in this.NODES) dist[k] = 1e9;
    dist[fromId] = 0;
    while (true) {
      let u = null, best = 1e9;
      for (const k in dist) if (!vis.has(k) && dist[k] < best) { best = dist[k]; u = k; }
      if (!u || u === toId) break;
      vis.add(u);
      for (const [v, w] of this.adj[u]) {
        if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; }
      }
    }
    const seq = [];
    let cur = toId;
    while (cur) { seq.push(this.NODES[cur].slice()); if (cur === fromId) break; cur = prev[cur]; }
    seq.reverse();
    this.pathCache[key] = seq;
    return seq.map(p => p.slice());
  },

  // ------------------- 每位动物的每日时间表（含星期、雨/雪天与季节差异） -------------------
  // t 为出发/切换时刻（分钟），程序会在路途中平滑步行并在目标点执行对应状态
  getDaySchedule(id, day, seasonId, weather) {
    const wk = (day - 1) % 7; // 0=周一 .. 6=周日
    const rain = weather === 'rain';
    const winter = seasonId === 'winter';
    const E = (h, m, node, dir, activity, label, opts = {}) => ({
      t: h * 60 + m, node, dir, activity, label,
      indoor: !!opts.indoor, open: !!opts.open, emote: opts.emote || null,
    });

    if (id === 'bunny') {
      if (rain) {
        return [
          E(0, 0,  'bunny_door',   'down',  'sleep',  '在花房里睡觉', { indoor: true }),
          E(7, 0,  'bunny_shop',   'down',  'porch',  '在花房檐下整理花种'),
          E(9, 0,  'bunny_shop',   'down',  'shop',   '营业中（花间杂货铺）', { open: true }),
          E(17, 5, 'plaza_hang_l', 'right', 'social', '在广场檐下串门聊天', { emote: 'chat' }),
          E(19, 10,'bunny_door',   'up',    'sleep',  '回家喝热花茶休息了', { indoor: true }),
        ];
      }
      // 周三 / 周六早上顺路去玩家农田门口夸作物；其余晴天去浪漫花海许愿池/风车散步！
      const morning = (wk === 2 || wk === 5)
        ? E(7, 10, 'farm_west_view', 'right', 'farm_visit', '在你的农田外欣赏作物', { emote: 'heart' })
        : (wk === 6
          ? E(7, 10, 'swing_front', 'down', 'flowers', '在花海秋千旁采风', { emote: 'note' })
          : E(7, 10, 'well_front',  'right','flowers', '在浪漫花海许愿池赏花', { emote: 'heart' }));
      return [
        E(0, 0,  'bunny_door',   'down',  'sleep',  '在花房里熟睡', { indoor: true }),
        E(6, 20, 'bunny_shop',   'down',  'porch',  '早起给窗台鲜花浇水'),
        morning,
        E(8, 25, 'bunny_shop',   'down',  'shop',   '营业中（花间杂货铺）', { open: true }),
        E(17, 5, 'plaza_hang_l', 'right', 'social', '在广场和大家傍晚闲聊', { emote: 'chat' }),
        ...(wk === 6 ? [E(19, 15, 'windmill_front', 'up', 'windmill', '看大风车下的夜色', { emote: 'note' }), E(20, 10, 'bunny_door', 'up', 'sleep', '回花房休息了', { indoor: true })]
                     : [E(19, 50, 'bunny_shop', 'down', 'porch', '在门前收起花篮'), E(20, 35, 'bunny_door', 'up', 'sleep', '回花房休息了', { indoor: true })]),
      ];
    }

    if (id === 'fox') {
      if (rain) {
        return [
          E(0, 0,  'fox_door',     'down',  'sleep',  '在木作坊里熟睡', { indoor: true }),
          E(7, 15, 'fox_shop',     'down',  'porch',  '听雨画家具设计草图'),
          E(9, 0,  'fox_shop',     'down',  'shop',   '营业中（暖居木作坊）', { open: true }),
          E(17, 35,'plaza_hang_r', 'left',  'social', '和绒绒在广场聊家装灵感', { emote: 'chat' }),
          E(19, 25,'fox_door',     'up',    'sleep',  '回屋烤火画图纸了', { indoor: true }),
        ];
      }
      // 周一 / 周四 / 周六去东岸樱花林选木料；其余晴天去花海大风车写生！
      const morning = (wk === 0 || wk === 3 || wk === 5)
        ? E(7, 5, 'sakura_mid', 'right', 'sakura', winter ? '在东岸寒梅林挑木料' : '在樱花林里画家具草图', { emote: 'note' })
        : E(7, 5, 'windmill_front', 'up', 'windmill', '在花海大风车旁速写', { emote: 'note' });
      return [
        E(0, 0,  'fox_door',     'down',  'sleep',  '在木作坊里熟睡', { indoor: true }),
        E(6, 30, 'fox_shop',     'down',  'porch',  '早起擦拭木工刨子'),
        morning,
        E(8, 25, 'fox_shop',     'down',  'shop',   '营业中（暖居木作坊）', { open: true }),
        E(17, 35,'plaza_hang_r', 'left',  'social', '在广场和大家傍晚聚会', { emote: 'chat' }),
        E(20, 5, 'fox_shop',     'down',  'porch',  '收拾门口的木料架'),
        E(20, 50,'fox_door',     'up',    'sleep',  '回木作坊休息了', { indoor: true }),
      ];
    }

    if (id === 'bear') {
      if (rain) {
        return [
          E(0, 0,  'bear_door',    'down',  'sleep',  '在铁匠屋打呼噜', { indoor: true }),
          E(7, 10, 'bear_shop',    'down',  'porch',  '生起红砖锻造炉暖手'),
          E(9, 0,  'bear_shop',    'down',  'shop',   '营业中（叮当铁匠屋）', { open: true }),
          E(16, 40,'plaza_hang_m', 'down',  'social', '收工来广场跟大伙吹牛', { emote: 'chat' }),
          E(19, 15,'bear_door',    'up',    'sleep',  '熄了炉火早早睡下', { indoor: true }),
        ];
      }
      // 周二 / 周五早上去云边矿洞口查矿脉；其余晴天去瀑布水潭洗脸醒神！
      const morning = (wk === 1 || wk === 4)
        ? E(7, 15, 'mine_front', 'up', 'mine_check', '在云边矿洞口勘察矿脉', { emote: 'work' })
        : E(7, 15, 'fall_view',  'right', 'waterfall', '在瀑布潭边听水声醒神', { emote: 'note' });
      // 周日傍晚特别去星湖观景台看晚霞（经典星露谷克林特独处时刻！）
      const evening = (wk === 6)
        ? [
            E(16, 35, 'overlook',     'up',   'overlook', '在星湖观景台看日落', { emote: 'note' }),
            E(19, 15, 'bear_door',    'up',   'sleep',    '心满意足回铁匠屋休息', { indoor: true }),
          ]
        : [
            E(16, 35, 'plaza_hang_m', 'down', 'social',   '在广场听绵绵和绒绒聊天', { emote: 'chat' }),
            E(19, 30, 'bear_shop',    'down', 'porch',    '检查铁砧与锻造炉余烬'),
            E(20, 25, 'bear_door',    'up',   'sleep',    '回铁匠屋呼呼大睡了', { indoor: true }),
          ];
      return [
        E(0, 0,  'bear_door',    'down',  'sleep',  '在铁匠屋打呼噜', { indoor: true }),
        E(6, 40, 'bear_shop',    'down',  'porch',  '早起活动筋骨生炉火'),
        morning,
        E(8, 35, 'bear_shop',    'down',  'shop',   '营业中（叮当铁匠屋）', { open: true }),
        ...evening,
      ];
    }

    if (id === 'maid') {
      // 米娅（海风女仆咖啡师）：清晨海滩吹风，08:30~16:30 在海风咖啡馆门前营业，傍晚去广场送甜品或海边栈桥看晚霞，晚上回咖啡屋！
      return [
        E(0, 0,  'cafe_front',     'down',  'sleep',    '在海风咖啡屋二楼休息', { indoor: true }),
        E(7, 10, 'sea_beach',      'down',  'beach',    '清晨在沙滩听海浪做拉伸', { emote: 'heart' }),
        E(8, 25, 'cafe_front',     'down',  'shop',     '营业中（海风女仆咖啡屋）', { open: true }),
        ...(rain ? [
          E(17, 10, 'cafe_front',  'down',  'shop',     '雨天在咖啡屋暖灯下煮热拿铁', { open: true, emote: 'note' }),
          E(20, 15, 'cafe_front',  'up',    'sleep',    '收拾蕾丝围裙休息啦', { indoor: true }),
        ] : [
          E(16, 40, wk % 2 === 0 ? 'sea_pier_mid' : 'plaza_hang_b', 'down', 'beach', wk % 2 === 0 ? '下班在看海栈桥吹海风赏晚霞' : '去小镇广场给大家分草莓派', { open: true, emote: 'heart' }),
          E(18, 45, 'cafe_front',  'down',  'shop',     '夜色咖啡屋营业中（暖灯点亮）', { open: true }),
          E(20, 25, 'cafe_front',  'up',    'sleep',    '回海风咖啡屋休息了', { indoor: true }),
        ]),
      ];
    }

    if (id === 'witch') {
      // 芙蕾雅（星夜占星女巫）：上午去玻璃花房采露水调药，10:00~22:00 在樱林天文观星台/瀑布边占星售魔药！
      return [
        E(0, 0,  'obs_front',        'down',  'sleep',  '在天文台阁楼研读星典', { indoor: true }),
        E(7, 30, 'greenhouse_front', 'up',    'herbs',  '在玻璃花房外采集晨露与月光草', { open: true, emote: 'note' }),
        E(10, 0, 'obs_front',        'down',  'shop',   '营业中（星夜占星魔药屋）', { open: true }),
        E(17, 30, wk % 2 === 0 ? 'fall_view' : 'obs_front', 'right', 'stargaze', wk % 2 === 0 ? '在瀑布水潭边收集秘洞星辉' : '在天文台擦拭黄铜望远镜', { open: true, emote: 'note' }),
        E(19, 30, 'obs_front',       'down',  'shop',   '星空下占星营业中 ✦', { open: true, emote: 'heart' }),
        E(22, 15, 'obs_front',       'up',    'sleep',  '带着星光回天文台小憩了', { indoor: true }),
      ];
    }

    if (id === 'miko') {
      // 绯樱（花海祈愿巫女）：上午在浪漫花海许愿池祈福，下午去云边大钟楼与湖岸观景台摇铃护佑小镇！
      return [
        E(0, 0,  'clock_front',    'down',  'sleep',    '在钟楼静室净手安眠', { indoor: true }),
        E(7, 30, 'clock_front',    'down',  'pray',     '清晨在大钟楼前祈愿摇铃', { open: true, emote: 'note' }),
        E(8, 45, 'well_front',     'left',  'shop',     '营业中（花海祈愿抽签处）', { open: true, emote: 'heart' }),
        E(14, 20, 'windmill_front','up',    'flowers',  '在花海大风车旁倾听风铃声', { open: true, emote: 'note' }),
        E(16, 40, rain ? 'clock_front' : 'overlook', 'down', 'pray', rain ? '在钟楼檐下听雨写御守' : '在星湖畔迎着晚霞静静祈福', { open: true, emote: 'heart' }),
        E(19, 45, 'clock_front',   'up',    'sleep',    '收起绯红祈愿签回静室歇息', { indoor: true }),
      ];
    }

    // shiba（阿柴：标准星露谷威利作息！清晨码头晨钓，08:00开铺，雨天傍晚照样热情夜钓！）
    if (rain) {
      return [
        E(0, 0,  'shiba_door',   'down',  'sleep',  '在渔屋盖小被子睡大觉', { indoor: true }),
        E(6, 20, 'dock_tip',     'down',  'fish',   winter ? '在雪中码头坚持晨钓！' : '在星湖码头冒雨甩竿！', { emote: 'fish' }),
        E(7, 35, 'shiba_shop',   'down',  'shop',   '营业中（湖畔渔屋）', { open: true }),
        E(17, 5, 'dock_tip',     'down',  'fish',   winter ? '雪天鱼口好，夜钓中汪！' : '雨天大鱼咬钩猛，夜钓中汪！', { emote: 'fish' }),
        E(19, 25,'shiba_door',   'up',    'sleep',  '收竿回渔屋擦干毛休息了', { indoor: true }),
      ];
    }
    const shibaEve = (wk === 1 || wk === 3 || wk === 5)
      ? E(17, 5, 'plaza_hang_b', 'up',   'social', '在广场炫耀今天钓的大鱼', { emote: 'chat' })
      : (wk === 6
        ? E(17, 5, 'sea_bench_view', 'down', 'overlook', '在南边看海栈桥吹海风看晚霞', { emote: 'note' })
        : E(17, 5, 'dock_tip',   'down', 'fish',     '在星湖木码头钓晚霞鱼', { emote: 'fish' }));
    return [
      E(0, 0,  'shiba_door',   'down',  'sleep',  '在渔屋熟睡中', { indoor: true }),
      E(6, 15, 'dock_tip',     'down',  'fish',   '在星湖木码头晨钓汪！', { emote: 'fish' }),
      E(7, 35, 'shiba_shop',   'down',  'shop',   '营业中（湖畔渔屋）', { open: true }),
      shibaEve,
      E(19, 30,'shiba_shop',   'down',  'porch',  '在渔屋门前整理鱼桶'),
      E(20, 45,'shiba_door',   'up',    'sleep',  '回湖畔渔屋睡觉啦', { indoor: true }),
    ];
  },

  // ------------------- 根据当前游戏时间，精准计算并同步所有 NPC 位置 -------------------
  // 无论刚读档、睡醒、还是刚从屋内/矿洞走出来，都会精确落在对应路径或目标点上！
  syncAll(map, day, minutes, seasonId, weather) {
    if (!map || !map.npcs) return;
    this.initGraph();
    for (const n of map.npcs) {
      this.syncOne(n, day, minutes, seasonId, weather);
    }
  },

  syncOne(n, day, minutes, seasonId, weather) {
    const sched = this.getDaySchedule(n.id, day, seasonId, weather);
    n.sched = sched;
    let idx = 0;
    for (let i = 0; i < sched.length; i++) {
      if (minutes >= sched[i].t) idx = i;
    }
    const cur = sched[idx];
    const prev = idx > 0 ? sched[idx - 1] : cur;
    n.schedIdx = idx;
    n.target = cur;

    const path = this.findPath(prev.node, cur.node);
    // 计算从上一节点到目标节点的精准步行进度
    const elapsedMin = Math.max(0, minutes - cur.t);
    const walkedPx = elapsedMin * this.SPEED * (CONFIG.secondsPerGameMinute || 1);
    let rem = walkedPx;
    let placed = false;

    if (prev.node === cur.node || path.length < 2) {
      const pt = this.NODES[cur.node];
      n.x = pt[0]; n.y = pt[1];
      n.dir = cur.dir;
      n.path = [];
      n.moving = false;
      n.indoor = !!cur.indoor;
      placed = true;
    } else {
      for (let i = 0; i < path.length - 1; i++) {
        const a = path[i], b = path[i + 1];
        const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (rem < seg && seg > 0.1) {
          const f = rem / seg;
          n.x = a[0] + (b[0] - a[0]) * f;
          n.y = a[1] + (b[1] - a[1]) * f;
          n.dir = this.vecDir(b[0] - a[0], b[1] - a[1]);
          n.path = path.slice(i + 1);
          n.moving = true;
          n.indoor = false; // 正在出门/回家路上！
          placed = true;
          break;
        }
        rem -= seg;
      }
      if (!placed) {
        const last = path[path.length - 1];
        n.x = last[0]; n.y = last[1];
        n.dir = cur.dir;
        n.path = [];
        n.moving = false;
        n.indoor = !!cur.indoor;
      }
    }
    this.updateOpenFlag(n, minutes);
  },

  vecDir(dx, dy) {
    return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
  },

  updateOpenFlag(n, minutes) {
    const M = this.META[n.id];
    const shopPt = this.NODES[M.shopNode];
    const atShop = !n.indoor && !n.moving && Math.hypot(n.x - shopPt[0], n.y - shopPt[1]) < 14;
    const inHours = minutes >= M.open && minutes < M.close;
    n.atShop = atShop;
    // 在店门前且处于营业时间（或日程标明 open 且已到店）
    n.open = atShop && (inHours || (n.target && n.target.open));
  },

  // ------------------- 每帧实时推进 NPC 步行、触发新日程段与气泡动画 -------------------
  update(map, dt, day, minutes, seasonId, weather, talkingNpcId) {
    if (!map || !map.npcs) return;
    this.initGraph();
    for (const n of map.npcs) {
      // 眨眼
      n.blink -= dt;
      if (n.blink < -0.14) n.blink = 2.2 + Math.random() * 3.5;

      // 气泡计时
      if (n.emoteT > 0) n.emoteT -= dt;

      // 刚换新一天或尚未初始化时重新同步
      if (!n.sched || n.schedDay !== day || n.schedWeather !== weather) {
        n.schedDay = day; n.schedWeather = weather;
        this.syncOne(n, day, minutes, seasonId, weather);
        continue;
      }

      // 检查是否到了下一个日程节点的出发时间
      let wantIdx = 0;
      for (let i = 0; i < n.sched.length; i++) if (minutes >= n.sched[i].t) wantIdx = i;
      if (wantIdx !== n.schedIdx) {
        const nextEntry = n.sched[wantIdx];
        const startNode = n.indoor ? this.META[n.id].homeDoor : this.nearestNode(n.x, n.y);
        if (n.indoor && !nextEntry.indoor) {
          // 从家门口推门而出！
          const dp = this.NODES[this.META[n.id].homeDoor];
          n.x = dp[0]; n.y = dp[1];
          n.indoor = false;
        }
        n.schedIdx = wantIdx;
        n.target = nextEntry;
        const p = this.findPath(startNode, nextEntry.node);
        // 去掉距离当前坐标极近的起点防止顿一下
        while (p.length > 1 && Math.hypot(p[0][0] - n.x, p[0][1] - n.y) < 4) p.shift();
        n.path = p;
        n.moving = n.path.length > 0 && !(nextEntry.indoor && Math.hypot(p[p.length - 1][0] - n.x, p[p.length - 1][1] - n.y) < 4);
        if (!n.moving) {
          n.indoor = !!nextEntry.indoor;
          n.dir = nextEntry.dir;
        }
      }

      // 对话期间礼貌停步朝向玩家
      if (talkingNpcId === n.id) {
        n.anim = 0;
        this.updateOpenFlag(n, minutes);
        continue;
      }

      // 沿着路网路径平滑步行
      if (n.moving && n.path && n.path.length) {
        const wp = n.path[0];
        const dx = wp[0] - n.x, dy = wp[1] - n.y;
        const dist = Math.hypot(dx, dy);
        const step = this.SPEED * dt;
        if (dist <= step) {
          n.x = wp[0]; n.y = wp[1];
          n.path.shift();
          if (!n.path.length) {
            n.moving = false;
            n.anim = 0;
            if (n.target) {
              n.dir = n.target.dir;
              n.indoor = !!n.target.indoor;
            }
          }
        } else {
          n.x += (dx / dist) * step;
          n.y += (dy / dist) * step;
          n.dir = this.vecDir(dx, dy);
          n.anim = (n.anim || 0) + dt * 6.5;
        }
      } else {
        n.anim = 0;
        // 在目的地执行生动小气泡（广场聊天、赏花、垂钓、打铁等）
        if (!n.indoor && n.target && n.target.emote && Math.random() < dt * 0.22) {
          n.emoteKind = n.target.emote;
          n.emoteT = 2.0;
        }
      }
      this.updateOpenFlag(n, minutes);
    }
  },

  // 当前活动状态文字（用于小地图实时卡片）
  statusText(n, minutes) {
    const M = this.META[n.id];
    if (!n.target) return '散步中';
    if (n.moving) {
      if (n.target.indoor) return '正往家走…';
      if (n.target.open) return '正赶去开店…';
      return `正前往·${n.target.label.replace(/^在/, '').slice(0, 8)}`;
    }
    if (n.open) return `营业中 (${M.hoursText})`;
    if (n.indoor) return minutes < M.open ? '屋里早休中' : '已打烊休息';
    return n.target.label;
  },

  // ------------------- 贴合时间 / 地点 / 季节 / 天气 / 好感度的星露谷风台词 -------------------
  getContextDialogue(n, hour, seasonId, weather, hearts) {
    const rain = weather === 'rain';
    const winter = seasonId === 'winter';
    const M = this.META[n.id];
    const act = n.moving ? 'walking' : (n.target ? n.target.activity : 'porch');
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];

    const pool = {
      bunny: {
        walking: [
          '呀，路上遇见你啦！趁着光线正好，我得赶快走过去~',
          '小镇的石板路走起来真舒服呀，每天都要多活动活动！',
          `花间杂货铺 ${M.hoursText} 营业哦，待会儿见~`,
        ],
        flowers: [
          '浪漫花海每天的味道都不太一样呢，今天风里有一点点薰衣草的甜香~',
          '我每天早上都爱来花海转一圈，这样给客人挑种子才最有灵感！',
          '你去许愿池许过愿了吗？听说把两个人的名字默念一遍特别灵呢~',
        ],
        farm_visit: [
          '路过你的小田地偷偷看了一眼——你把地照顾得真用心呀！',
          '种花和种菜都一样，每天浇一点水，心里就会慢慢开出温柔来呢。',
        ],
        windmill: [
          '傍晚的大风车转得好慢好温柔，檐下的风铃叮叮当当的，真想录下来给你听。',
          '站在大风车底下吹风，一天的疲惫一下就没啦！',
        ],
        social: [
          '下班后在广场听大家聊聊今天发生了什么，是小镇一天里最热闹的时刻呢~',
          '绵绵刚才还在说想给你设计一套新家具，阿柴又在炫耀他钓的大锦鲤啦！',
          `杂货铺已经打烊啦，明天 ${M.hoursText} 再来挑种子和鲜花吧~`,
        ],
        porch: [
          hour < 9
            ? `早安呀！我正在整理今天要摆出来的种子袋，${M.hoursText} 准时开业哦~`
            : '今天卖出去好多花种呢，收好花篮就准备进屋泡杯洋甘菊茶啦，晚安~',
        ],
      },
      fox: {
        walking: [
          '哎呀，碰巧遇上啦！我带着速写本出来找点灵感呢~',
          `暖居木作坊 ${M.hoursText} 营业，有看中的家具随时来找我哦！`,
        ],
        sakura: [
          winter
            ? '冬天的寒梅枝线条真美呀，我想照着这个弧度雕一款屏风！'
            : '樱花林落花的时候最适合画家具草图了，连画纸上都香香的~',
          '这片林子里的木纹特别细腻，拿来做小钢琴和花架再合适不过啦。',
        ],
        windmill: [
          '大风车的木格叶片工艺太考究了，我每次来都要画上好几页笔记呢！',
          '从花海看过去，你们的小屋屋顶藏在树影里，像画本里的一页一样。',
        ],
        social: [
          '忙了一整天刨木头，傍晚跟绒绒、笨笨在路灯下聊聊天真惬意~',
          '对了，晴朗的晚上试试关掉屋里的大灯吧，窗格月光洒在地板上超级好看！',
          `木作坊现在打烊啦，明天 ${M.hoursText} 欢迎再来逛家具哦~`,
        ],
        porch: [
          hour < 9
            ? `早呀！我先把刨子和木料摆整齐，${M.hoursText} 就能挑家具啦~`
            : '夜风凉起来了，我也该回屋继续画新家具的设计图啦，早点休息哦~',
        ],
      },
      bear: {
        walking: [
          '哟！你也出来散步啦？走路挺锻炼腰腿的，哈哈！',
          `叮当铁匠屋 ${M.hoursText} 营业，凑齐矿石了记得拿来升级装备！`,
        ],
        mine_check: [
          '早上来看看云边矿洞洞口的岩层——今天的铜矿和铁矿脉都挺饱满的！',
          '矿洞里每天都会长出新矿石，带着趁手的镐子进去挖最痛快了！',
        ],
        waterfall: [
          '早起听一会儿瀑布水声，比喝三大杯浓茶还提神！',
          '话说回来……你注意过瀑布水潭左边的青苔石阶吗？总觉得水帘后面亮晶晶的。',
        ],
        overlook: [
          '每周日傍晚我都会走来星湖观景台发会儿呆……整片湖和远山都静悄悄的。',
          '平时天天抡大锤听得叮当响，偶尔这样安安静静看夕阳，心里特别踏实。',
        ],
        social: [
          '收工啦！打了一天铁，晚上在广场吹吹风听大家聊天最舒服~',
          `铁匠屋下午 16:30 就熄火打烊啦，想升级装备明天 ${M.hoursText} 早点来找我！`,
        ],
        porch: [
          hour < 9
            ? `呼——刚把锻造炉点旺，等炭火烧透，${M.hoursText} 就正式开工！`
            : '把铁砧擦干净、炉火压好，一天就圆满收工咯。夜里注意保暖！',
        ],
      },
      shiba: {
        walking: [
          '汪！刚收完鱼线正在赶路呢，今天水色真不错！',
          `湖畔渔屋 ${M.hoursText} 开门收鱼，钓到好货记得留给我汪！`,
        ],
        fish: [
          rain
            ? '汪哈哈！雨雪天鱼儿最爱咬钩了，这种天气不来码头甩两竿简直亏大啦！'
            : (hour < 9
              ? '早起的柴犬有大鱼钓汪！清晨星湖水面像镜子一样，待会儿 08:00 我就回渔屋开门！'
              : '傍晚的鱼最爱贴着码头游过来，嘘——你看我的浮标是不是动了一下汪？'),
          '升级过的好钓竿上钩更快、也更容易钓到珍稀锦鲤，找笨笨打一根准没错汪！',
        ],
        overlook: [
          '周日不急着钓鱼，坐在星湖南岸吹吹风、看看雪山倒影也超棒汪！',
          '从这里望过去，整片星湖都在闪闪发光呢。',
        ],
        social: [
          '跟你们说汪！今天早上我差点钓起一条比我还长的星湖锦鲤，真的没吹牛！',
          `渔屋已经收摊啦，明天早上 ${M.hoursText} 我准时开门高价收你的鱼汪~`,
        ],
        porch: [
          '在门口把鱼桶洗刷干净，明天一早又能精神满满去码头晨钓啦，晚安汪~',
        ],
      },
      maid: {
        walking: [
          '主人这么巧在路上遇见我呀~ 是在特意找米娅吗？♥',
          '海风女仆咖啡屋 08:30~20:00 随时为您留着窗边海景座哦 ♪',
        ],
        beach: [
          '海风把裙摆吹得轻轻飘起来了呢……主人别只顾着看海，也多看看我嘛 ♥',
          '夕阳洒在海面上的时候，牵着喜欢的人走在栈桥上一定最幸福吧~',
        ],
        shop: [
          '欢迎光临~ 要不要尝尝我刚烤好的草莓甜品和海盐爱心拿铁呀 ♥',
        ],
      },
      witch: {
        walking: [
          '呵呵，被你撞见女巫出门散步了呢。要借一点星辰的运气吗？✦',
        ],
        herbs: [
          '清晨玻璃花房外沾着露珠的花瓣，最适合拿来酿造星辉催熟魔药了哦~',
        ],
        stargaze: [
          '夜幕降临时，星星会把所有悄悄藏在心底的思念都照亮……来我身旁一起看吧 ♥',
        ],
        shop: [
          '魔药也好、呼风唤雨的星符也好，只要你开口，芙蕾雅都悄悄替你准备好 ✦',
        ],
      },
      miko: {
        walking: [
          '风铃轻轻作响，原来是缘分指引你走到我身边来了呀 🌸',
        ],
        pray: [
          '我刚刚在钟声里替你和远方的 TA 念了一句平安与重逢的祝词，可要记在心里哦 ♥',
        ],
        flowers: [
          '红绳系在花枝上，微风吹动大风车的时候，心愿就会传得很远很远呢~',
        ],
        shop: [
          '要不要摇一支今天的樱缘御守签？我有预感，你一定会抽到大吉呢 🌸',
        ],
      },
    };

    const lines = (pool[n.id] && pool[n.id][act]) || NPCS[n.id].chat;
    // 好感度 >= 3 颗心时，有 35% 概率触发温暖亲密彩蛋台词！
    if (hearts >= 3 && Math.random() < 0.35) {
      const warm = {
        bunny: '每次看到你们把小屋布置得越来越暖，我都觉得好幸福呀，送你一束好心情 ♥',
        fox:   '偷偷跟你说，跟你聊完天总能画出最温柔的家具设计，谢谢你常来找我玩 ♥',
        bear:  '哈哈，咱俩这么熟了，以后只要你需要锻造什么，我一定敲出最亮堂的手艺 ♥',
        shiba: '汪！你是我最喜欢的钓友和邻居，下次钓到最漂亮的贝壳留给你 ♥',
        maid:  '主人今天也来看米娅啦~ 这杯特调海盐拿铁里偷偷多加了一勺只给你的甜蜜哦 ♥',
        witch: '别动，你睫毛上沾了一颗星光呢……真奇怪，只有看见你时我的占卜水晶才会发烫 ♥',
        miko:  '哪怕神明不许巫女偏心，我也早已把最灵验的那支上上签悄悄留给你啦 🌸♥',
      };
      return warm[n.id];
    }
    return pick(lines);
  },

  // 用于“查看居民日程表”弹窗的简洁清晰时间表摘要
  summaryLines(id) {
    const M = this.META[id];
    const map = {
      bunny: [
        '06:20 起床在花房前浇花',
        '07:10 晴天去浪漫花海赏花（周三/六去农田外串门，周日去秋千）',
        `09:00 ~ 17:00 【营业时间】花间杂货铺`,
        '17:05 下班去动物广场和大家傍晚闲聊（周日傍晚看大风车）',
        '20:35 返回花房休息（雨雪天减少外出，19:10 早休）',
      ],
      fox: [
        '06:30 起床在木作坊前整理工具',
        '07:05 周一/四/六去樱花林采风，其余晴天去花海大风车速写',
        `09:00 ~ 17:30 【营业时间】暖居木作坊`,
        '17:35 下班去动物广场参加傍晚聚会',
        '20:50 返回木作坊画图休息（雨雪天留守作坊，19:25 早休）',
      ],
      bear: [
        '06:40 起床在铁匠屋前生锻造炉火',
        '07:15 周二/五去云边矿洞口查矿脉，其余晴天去瀑布潭醒神',
        `09:00 ~ 16:30 【营业时间】叮当铁匠屋（下午四点半收工！）`,
        '16:35 去动物广场聊天放松（周日傍晚独自去星湖观景台看日落）',
        '20:25 熄炉回铁匠屋睡觉（雨雪天 19:15 提前休息）',
      ],
      shiba: [
        '06:15 早起直奔星湖木码头晨钓（风雨无阻！）',
        `08:00 ~ 17:00 【营业时间】湖畔渔屋`,
        '17:05 周二/四/六去广场吹牛聊天，周日去观景台，其余晴天码头夜钓',
        '雨雪天彩蛋：17:05 照样冲去星湖码头冒雨夜钓！',
        '20:45 整理鱼桶回湖畔渔屋睡觉',
      ],
      maid: [
        '07:10 清晨在黄金海滩吹海风散步',
        '08:30 ~ 20:00 【全天营业】海风木屋咖啡馆门前（海盐拿铁 / 草莓圣代）',
        '16:40 晴天傍晚偶遇于看海栈桥或小镇广场派发甜品',
        '20:25 整理蕾丝围裙回海风咖啡屋二楼休息',
      ],
      witch: [
        '07:30 去玻璃浪漫花房门前采集晨露与花药',
        '10:00 ~ 22:00 【星夜营业】樱林天文观星台（星辉催熟魔药 / 晴雨星符 / 恋爱占星）',
        '17:30 偶数日去瀑布水潭采集秘洞星辉，夜晚重回天文台观星',
        '22:15 带着星光返回天文台阁楼研读星典',
      ],
      miko: [
        '07:30 清晨在云边大钟楼门前摇铃祈福',
        '08:45 ~ 19:30 【祈愿营业】浪漫花海许愿池 / 大风车 / 星湖观景台',
        '提供免费每日樱缘恋爱占签与樱缘御守签祈福加持 🌸',
        '19:45 收起绯红祈愿签返回大钟楼静室歇息',
      ],
      ghost: [
        '05:00 ~ 19:30 白天害怕刺眼阳光，藏身在月影瞭望塔的阴影里呼呼大睡',
        '19:30 ~ 次日 05:00 【仅限夜晚现身】提着冰蓝小纸灯笼浮现在东边【月影瞭望塔】下',
        '胆小性格：前 3 次靠近她会被吓得逃走，满 3 次偶遇后即可尝试接近并交朋友！',
        '最爱月影幽灯、月光琉璃石、星辰花和草莓圣代；超级害怕向日葵和晴空星符 👻',
      ],
    };
    return { hours: M.hoursText, lines: map[id] || [] };
  },
};
