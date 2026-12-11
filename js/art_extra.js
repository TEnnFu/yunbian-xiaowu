'use strict';
// =====================================================
//  扩展像素美术：四季树木 / 矿石 / 花海景观 / 动物NPC / 摊位 / 新作物与鲜花 / 升级工具图标
// =====================================================
const ArtExtra = { seasonCache: {}, toolCache: {} };

// ------------------- 冬季枯树 / 寒梅 / 雪松 / 枯枝灌木 -------------------
ArtExtra.pxBranch = function (g, x0, y0, x1, y1, w, col, hi, snow) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = Math.round(U.lerp(x0, x1, t)), y = Math.round(U.lerp(y0, y1, t));
    const r = Math.max(1, Math.round(w * (1 - t * 0.45)));
    R(g, x, y, r, r, col);
    if (r >= 2 && hi) P(g, x, y, hi);
    if (snow && i > 1 && i < steps && Math.abs(x1 - x0) >= Math.abs(y1 - y0) * 0.4) {
      P(g, x, y - 1, '#f4f9ff');
      if (r >= 2) P(g, x + 1, y - 1, '#dceaf8');
    }
  }
};

ArtExtra.makeWinterOak = function (seed) {
  const rnd = U.rng(seed * 4127 + 9);
  const W = 42, H = 52, c = U.canvas(W, H), g = c.ctx;
  // 树干与根
  R(g, 18, 25, 6, 24, '#6d4b3c'); R(g, 18, 25, 1, 24, '#8c6654'); R(g, 22, 25, 2, 24, '#4e342a');
  R(g, 16, 46, 10, 3, '#6d4b3c'); R(g, 15, 48, 12, 1, '#4e342a');
  // 舒展的冬季枯枝（主枝 + 二级细枝 + 枝背落雪）
  const j = n => Math.round((rnd() - 0.5) * n);
  const b = (x0, y0, x1, y1, w, sn) => ArtExtra.pxBranch(g, x0, y0, x1, y1, w, '#5e4034', '#825d4c', sn);
  b(20, 27, 10 + j(3), 16 + j(2), 3, true);
  b(22, 26, 32 + j(3), 15 + j(2), 3, true);
  b(21, 26, 20 + j(3), 10 + j(2), 3, false);
  // 细枝
  b(13, 19, 5 + j(2), 14 + j(2), 2, true);
  b(11, 17, 11 + j(2), 8 + j(2), 2, false);
  b(29, 19, 37 + j(2), 13 + j(2), 2, true);
  b(31, 17, 31 + j(2), 8 + j(2), 2, false);
  b(20, 15, 14 + j(2), 6 + j(2), 2, true);
  b(21, 14, 26 + j(2), 5 + j(2), 2, true);
  b(16, 23, 8 + j(2), 22 + j(2), 2, true);
  b(25, 22, 34 + j(2), 21 + j(2), 2, true);
  // 树根积雪
  R(g, 16, 47, 4, 1, '#eef6ff'); R(g, 23, 47, 3, 1, '#eef6ff');
  const o = outlined(c);
  o.ax = 21; o.ay = 49;
  return o;
};


ArtExtra.makePlumTree = function (seed) {
  const rnd = U.rng(seed * 6131 + 5);
  const W = 42, H = 52, c = U.canvas(W, H), g = c.ctx;
  // 深色梅树枝干
  R(g, 18, 26, 5, 23, '#543836'); R(g, 18, 26, 1, 23, '#72504c'); R(g, 21, 26, 2, 23, '#3c2626');
  R(g, 16, 46, 9, 3, '#543836'); R(g, 15, 48, 11, 1, '#3c2626');
  const j = n => Math.round((rnd() - 0.5) * n);
  const b = (x0, y0, x1, y1, w, sn) => ArtExtra.pxBranch(g, x0, y0, x1, y1, w, '#4d3232', '#6e4c4a', sn);
  const pts = [
    [9 + j(3), 15 + j(3)], [33 + j(3), 14 + j(3)], [21 + j(3), 9 + j(2)],
    [6 + j(2), 22 + j(2)], [35 + j(2), 21 + j(2)], [14 + j(2), 8 + j(2)], [28 + j(2), 7 + j(2)],
  ];
  b(20, 28, pts[0][0], pts[0][1], 3, true);
  b(21, 27, pts[1][0], pts[1][1], 3, true);
  b(20, 26, pts[2][0], pts[2][1], 2, false);
  b(14, 22, pts[3][0], pts[3][1], 2, true);
  b(27, 21, pts[4][0], pts[4][1], 2, true);
  b(15, 16, pts[5][0], pts[5][1], 2, false);
  b(27, 15, pts[6][0], pts[6][1], 2, false);
  // 绽放的红梅花簇（踏雪寻梅！）
  const bls = ['#d8345f', '#f45c80', '#ff9ab4', '#ffe4ec'];
  for (const [bx, by] of pts) {
    for (let k = 0; k < 6; k++) {
      const fx = bx + Math.round((rnd() - 0.5) * 9), fy = by + Math.round((rnd() - 0.5) * 7);
      if (fx < 3 || fx > W - 4 || fy < 3 || fy > 34) continue;
      const col = bls[Math.floor(rnd() * bls.length)];
      R(g, fx, fy, 2, 2, col);
      if (rnd() < 0.45) P(g, fx, fy, '#fff2f6');
      if (rnd() < 0.25) P(g, fx + 1, fy - 1, '#ffffff');
    }
  }
  const o = outlined(c);
  o.ax = 21; o.ay = 49;
  return o;
};


ArtExtra.makeWinterPine = function (seed) {
  const W = 30, H = 52, c = U.canvas(W, H), g = c.ctx;
  R(g, 13, 40, 4, 10, '#6b4532'); R(g, 13, 40, 1, 10, '#8f624a'); R(g, 15, 40, 2, 10, '#4e3124');
  const pal = ['#1c443c', '#285e4e', '#387d64', '#58a082'];
  for (let i = 0; i < 4; i++) {
    const top = 2 + i * 9, h = 16, hw = 5 + i * 3.2, cx = 15;
    for (let y = top; y < top + h; y++) {
      const rel = (y - top) / h;
      let w = rel * hw + 1;
      if (y === top + h - 1 || y === top + h - 2) w -= ((y + i) % 2);
      for (let x = Math.round(cx - w); x <= Math.round(cx + w); x++) {
        const saw = (x + y * 2 + i) % 4 === 0 && y > top + h - 4;
        if (saw) continue;
        // 每层松枝上半截自然覆盖厚厚白雪，下半截露出深翠松针
        const snowLine = 0.34 + (U.hash2(x, i * 11) - 0.5) * 0.16;
        if (rel < snowLine) {
          P(g, x, y, rel < snowLine * 0.55 ? '#ffffff' : '#dcebf8');
        } else {
          const ox = (x - cx) / (hw + 1);
          const s = 0.58 - ox * 0.42 - rel * 0.3 + (U.hash2(x + seed, y * 3) - 0.5) * 0.28;
          P(g, x, y, pal[s < 0.25 ? 0 : s < 0.52 ? 1 : s < 0.8 ? 2 : 3]);
        }
      }
    }
  }
  const o = outlined(c);
  o.ax = 16; o.ay = 50; o.trunkW = 6;
  return o;
};


ArtExtra.makeWinterBush = function (seed, berries) {
  const rnd = U.rng(seed * 89 + 17);
  const W = 20, H = 15, c = U.canvas(W, H), g = c.ctx;
  // 冬季枯枝灌木（细碎分叉小树枝 + 枝尖霜雪 + 偶尔几颗红浆果）
  const b = (x0, y0, x1, y1) => ArtExtra.pxBranch(g, x0, y0, x1, y1, 1, '#5e423a', '#7c5a4e', false);
  b(10, 13, 4, 6); b(10, 13, 16, 6); b(10, 13, 10, 3);
  b(7, 10, 2, 9); b(13, 10, 18, 9);
  b(8, 8, 6, 3); b(12, 8, 14, 3);
  b(10, 12, 7, 12); b(10, 12, 13, 12);
  // 根部小雪堆 & 枝梢霜雪
  R(g, 7, 13, 6, 2, '#e4effa'); R(g, 8, 13, 4, 1, '#ffffff');
  for (const [sx, sy] of [[4, 5], [16, 5], [10, 2], [6, 3], [14, 3]]) {
    if (rnd() < 0.7) P(g, sx, sy, '#ffffff');
  }
  if (berries) {
    for (const [bx, by] of [[5, 7], [14, 7], [10, 5], [8, 9]]) {
      P(g, bx, by, '#e2445c'); P(g, bx + 1, by, '#ff889a');
    }
  }
  const o = outlined(c, '#3a2c38');
  o.ax = 11; o.ay = 14;
  return o;
};


Art.setSeason = function (idx) {
  const S = SEASONS[idx % 4];
  const win = S.id === 'winter';
  if (!ArtExtra.seasonCache[S.id]) {
    const trees = { oak: [], cherry: [], pine: [] };
    for (let i = 0; i < 4; i++) {
      trees.oak.push(win ? ArtExtra.makeWinterOak(i + 1) : Art.makeTree('oak', i + 1, S.oak));
      trees.cherry.push(win ? ArtExtra.makePlumTree(i + 11) : Art.makeTree('cherry', i + 11, S.cherry));
      trees.pine.push(win ? ArtExtra.makeWinterPine(i + 21) : Art.makeTree('pine', i + 21, S.pine));
    }
    const bushes = win
      ? [ArtExtra.makeWinterBush(1, false), ArtExtra.makeWinterBush(2, true), ArtExtra.makeWinterBush(3, false), ArtExtra.makeWinterBush(4, false)]
      : [Art.makeBush(1, null, S.oak), Art.makeBush(2, 'berry', S.oak), Art.makeBush(3, 'pink', S.oak), Art.makeBush(4, 'white', S.oak)];
    const house = Art.makeHouse(win);
    const windmill = ArtExtra.makeWindmill(win);
    const animalHouses = {
      bunny: ArtExtra.makeAnimalHouse('bunny', win),
      fox:   ArtExtra.makeAnimalHouse('fox', win),
      bear:  ArtExtra.makeAnimalHouse('bear', win),
      shiba: ArtExtra.makeAnimalHouse('shiba', win),
    };
    const mineEntrance = ArtExtra.makeMineEntrance(win);
    const lighthouse = ArtExtra.makeLighthouse(win);
    ArtExtra.seasonCache[S.id] = { trees, bushes, house, windmill, animalHouses, mineEntrance, lighthouse };
  }
  const C = ArtExtra.seasonCache[S.id];
  Art.trees = C.trees;
  Art.bushes = C.bushes;
  Art.house = C.house;
  Art.windmill = C.windmill;
  Art.animalHouses = C.animalHouses;
  Art.mineEntrance = C.mineEntrance;
  Art.lighthouse = C.lighthouse;
};

// ------------------- 矿石与水晶 -------------------
ArtExtra.makeOre = function (kind, seed) {
  if (kind === 'crystal') {
    const c = U.canvas(18, 22), g = c.ctx;
    // 基岩
    ellFill(g, 9, 18, 7, 3.5, '#3b365a');
    ellFill(g, 9, 17, 5, 2.5, '#524b78');
    // 主紫晶柱
    const shard = (x0, y0, w, h, c1, c2, c3) => {
      for (let j = 0; j < h; j++) {
        const inset = j < 3 ? (3 - j) : 0;
        const ww = Math.max(1, w - inset * 2);
        R(g, x0 + inset, y0 + j, ww, 1, c2);
        if (ww > 1) P(g, x0 + inset, y0 + j, c1);
        if (ww > 2) P(g, x0 + inset + ww - 1, y0 + j, c3);
      }
    };
    shard(2, 9, 5, 10, '#e8d0ff', '#a86ef2', '#6a3eb8');
    shard(11, 8, 5, 11, '#d8f0ff', '#8a7ef8', '#5244a8');
    shard(6, 2, 7, 16, '#ffffff', '#c68eff', '#7c48cc');
    P(g, 8, 4, '#ffffff'); P(g, 8, 5, '#ffffff'); P(g, 13, 10, '#ffffff');
    const o = outlined(c, '#241a3a');
    o.ax = 10; o.ay = 21;
    return o;
  }
  const pal = {
    copper: ['#d87a42', '#ffae70', '#8f4726'],
    iron:   ['#9eb4cc', '#e2f2ff', '#5d728a'],
    gold:   ['#f0b830', '#fff29c', '#b07418'],
  }[kind];
  const W = 18, H = 14, c = U.canvas(W, H), g = c.ctx;
  const cx = 8.5, cy = 7.5;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - cx) / 8, dy = (y - cy) / 6;
    if (dx * dx + dy * dy * (dy < 0 ? 1.1 : 0.9) > 1) continue;
    const s = 0.58 - dx * 0.35 - dy * 0.5 + (U.hash2(x + seed, y) - 0.5) * 0.25;
    const cols = ['#564b60', '#706378', '#8d8094', '#b4a8b8'];
    P(g, x, y, cols[s < 0.28 ? 0 : s < 0.55 ? 1 : s < 0.82 ? 2 : 3]);
  }
  const veins = [[4, 5], [9, 3], [12, 7], [6, 9], [10, 10]];
  for (const [vx, vy] of veins) {
    R(g, vx, vy, 3, 2, pal[0]); P(g, vx, vy, pal[1]); P(g, vx + 2, vy + 1, pal[2]);
  }
  const o = outlined(c);
  o.ax = 10; o.ay = 14;
  return o;
};


// ------------------- 花海浪漫景观 -------------------
ArtExtra.makeArchway = function () {
  const W = 44, H = 44, c = U.canvas(W, H), g = c.ctx;
  // 白色木柱
  R(g, 4, 14, 5, 29, '#f6f0ea'); R(g, 4, 14, 1, 29, '#ffffff'); R(g, 8, 14, 1, 29, '#d6c6bc');
  R(g, 35, 14, 5, 29, '#f6f0ea'); R(g, 35, 14, 1, 29, '#ffffff'); R(g, 39, 14, 1, 29, '#d6c6bc');
  // 拱顶
  for (let a = 0; a <= 40; a++) {
    const ang = Math.PI + (a / 40) * Math.PI;
    const x = Math.round(22 + Math.cos(ang) * 16), y = Math.round(16 + Math.sin(ang) * 12);
    ellFill(g, x, y, 2.5, 2.5, '#f6f0ea');
    P(g, x, y - 2, '#ffffff');
  }
  // 爬藤与粉玫瑰
  const vines = [[6, 32], [5, 24], [7, 17], [11, 10], [17, 6], [22, 4], [28, 6], [33, 10], [37, 17], [38, 25], [37, 33]];
  const fls = ['#ff6f98', '#ffb3c8', '#ffffff', '#ffd166', '#c8a0ff'];
  vines.forEach(([x, y], i) => {
    ellFill(g, x, y, 3.2, 2.6, '#489852');
    ellFill(g, x - 1, y - 1, 1.8, 1.4, '#7ac770');
    P(g, x, y, fls[i % fls.length]); P(g, x + 1, y, fls[i % fls.length]); P(g, x, y - 1, '#fff0f6');
  });
  // 顶部爱心花饰
  R(g, 20, 4, 4, 3, '#ff6f98'); P(g, 21, 7, '#ff6f98'); P(g, 22, 7, '#ff6f98'); P(g, 21, 5, '#ffd0dc');
  const o = outlined(c);
  o.ax = 23; o.ay = 44;
  return o;
};


ArtExtra.makeSwing = function () {
  const W = 40, H = 38, c = U.canvas(W, H), g = c.ctx;
  // A型木架
  for (let y = 4; y < 37; y++) {
    const off = Math.round((y - 4) * 0.12);
    R(g, 6 - off, y, 3, 1, '#b87c4e'); R(g, 6 + off, y, 3, 1, '#9c623a');
    R(g, 31 + off, y, 3, 1, '#b87c4e'); R(g, 31 - off, y, 3, 1, '#9c623a');
  }
  // 顶横梁
  R(g, 3, 2, 34, 4, '#c98c55'); R(g, 3, 2, 34, 1, '#e8b67c'); R(g, 3, 5, 34, 1, '#8a5a3c');
  // 缠花
  for (let x = 7; x <= 33; x += 5) {
    ellFill(g, x, 3, 2.2, 1.8, '#5aa84a');
    P(g, x, 2, x % 2 ? '#ff8fb0' : '#fff0b8');
  }
  // 绳子与双人坐板
  R(g, 12, 6, 1, 20, '#d8c4a0'); R(g, 27, 6, 1, 20, '#d8c4a0');
  R(g, 10, 24, 20, 4, '#e2ad74'); R(g, 10, 24, 20, 1, '#f4c890'); R(g, 10, 27, 20, 1, '#a86b3d');
  // 小坐垫
  R(g, 12, 23, 7, 2, '#f4a6b8'); R(g, 21, 23, 7, 2, '#a8d8f8');
  const o = outlined(c);
  o.ax = 21; o.ay = 38;
  return o;
};


ArtExtra.makeWishingWell = function () {
  const W = 28, H = 34, c = U.canvas(W, H), g = c.ctx;
  // 小屋顶
  for (let y = 0; y < 9; y++) {
    const inset = Math.max(0, 8 - y);
    R(g, inset, y, W - inset * 2, 1, y % 2 ? '#e0707f' : '#f2909e');
  }
  R(g, 1, 9, W - 2, 2, '#a8445a');
  // 支架
  R(g, 4, 11, 2, 12, '#a86b3d'); R(g, 22, 11, 2, 12, '#a86b3d');
  R(g, 6, 15, 16, 1, '#8a5a3c'); R(g, 13, 15, 2, 5, '#d8c4a0');
  // 石井身
  ellFill(g, 14, 22, 11, 4.5, '#b6aab4');
  R(g, 3, 22, 22, 10, '#968894');
  for (let x = 5; x < 24; x += 5) R(g, x, 23, 1, 9, '#766876');
  R(g, 3, 27, 22, 1, '#766876');
  ellFill(g, 14, 31, 11, 2.5, '#766876');
  // 井水闪光
  ellFill(g, 14, 22, 8, 2.6, '#68c2e8');
  P(g, 12, 21, '#ffffff'); P(g, 16, 22, '#d8f6ff');
  // 花瓣装饰
  P(g, 6, 20, '#ff8fb0'); P(g, 21, 21, '#ffd166');
  const o = outlined(c);
  o.ax = 15; o.ay = 34;
  return o;
};


// ------------------- 宏伟花海大风车（68x106） -------------------
ArtExtra.makeWindmill = function (winter) {
  const W = 68, H = 106, c = U.canvas(W, H), g = c.ctx;
  const cx = 34;
  // 塔身（圆锥奶油白墙 + 木质加强筋）
  for (let y = 26; y < 94; y++) {
    const hw = Math.round(11 + (y - 26) * 0.17);
    R(g, cx - hw, y, hw * 2, 1, '#f8ecdc');
    R(g, cx - hw, y, 2, 1, '#ffffff');
    R(g, cx + hw - 4, y, 4, 1, '#e6d3be');
    if (y === 56 || y === 78) R(g, cx - hw, y, hw * 2, 2, '#b07a4e');
  }
  // 石砌地基
  R(g, cx - 23, 92, 46, 13, '#a698a4');
  for (let x = cx - 22; x < cx + 22; x += 8) R(g, x, 92, 1, 13, '#7e707e');
  R(g, cx - 23, 98, 46, 1, '#7e707e'); R(g, cx - 23, 92, 46, 1, '#c8bcc6');
  // 拱形木门 + 石阶
  R(g, cx - 8, 79, 16, 22, '#9c6440');
  for (let x = cx - 5; x < cx + 8; x += 4) R(g, x, 79, 1, 22, '#7a4a2b');
  R(g, cx - 10, 77, 20, 3, '#b8aab4'); R(g, cx - 8, 75, 16, 2, '#b8aab4');
  R(g, cx - 3, 83, 6, 5, '#ffe7a8'); P(g, cx + 5, 91, '#ffd166');
  R(g, cx - 11, 101, 22, 4, '#d2c8d0'); R(g, cx - 11, 101, 22, 1, '#ece4ea');
  // 中层木质观景小阳台 + 花箱
  R(g, cx - 19, 55, 38, 4, '#c98c55'); R(g, cx - 19, 55, 38, 1, '#e8b67c');
  for (let x = cx - 18; x <= cx + 17; x += 4) R(g, x, 50, 2, 5, '#a86b3d');
  R(g, cx - 19, 49, 38, 2, '#e2ad74');
  const fls = ['#ff6f98', '#ffd23f', '#ffffff', '#b88aff', '#70b4f8'];
  if (!winter) for (let k = 0; k < 8; k++) { R(g, cx - 15 + k * 4, 48, 2, 2, '#5aa84a'); P(g, cx - 15 + k * 4, 47, fls[k % fls.length]); }
  // 拱形玻璃窗
  R(g, cx - 6, 36, 12, 12, '#8a5a3c');
  R(g, cx - 4, 38, 8, 9, '#9cd4ee'); P(g, cx - 3, 39, '#e8f8ff');
  R(g, cx - 1, 38, 2, 9, '#8a5a3c'); R(g, cx - 4, 42, 8, 1, '#8a5a3c');
  // 玫瑰红穹顶屋顶
  for (let y = 8; y < 28; y++) {
    const t = (y - 8) / 20;
    const hw = Math.round(3 + Math.sin(t * Math.PI * 0.58) * 14);
    R(g, cx - hw, y, hw * 2, 1, (y % 4 === 0) ? '#c4586a' : '#e47686');
    R(g, cx - hw + 1, y, 3, 1, '#f6a2ae');
  }
  R(g, cx - 17, 26, 34, 3, '#a44256');
  // 顶针尖塔
  R(g, cx - 1, 2, 2, 7, '#6e5a6e'); P(g, cx, 1, '#ffd23f');
  if (winter) {
    for (let y = 8; y < 18; y++) {
      const t = (y - 8) / 20, hw = Math.round(3 + Math.sin(t * Math.PI * 0.58) * 13);
      R(g, cx - hw + 1, y, hw * 2 - 2, 1, y < 13 ? '#ffffff' : '#dcecf8');
    }
    R(g, cx - 18, 54, 36, 2, '#eef6ff');
  }
  const o = outlined(c);
  o.ax = 35; o.ay = 106;
  o.hub = { dx: 0, dy: -78 };
  o.lights = [
    { x: -4, y: 38 + 1 - 106, w: 8, h: 9 },
    { x: -3, y: 83 + 1 - 106, w: 6, h: 5 },
  ];
  return o;
};


// ------------------- 4 座动物 NPC 专属特色小屋 -------------------
ArtExtra.makeAnimalHouse = function (kind, winter) {
  const W = 76, H = 68, c = U.canvas(W, H), g = c.ctx;
  const themes = {
    bunny: { roof: ['#f490a8', '#d46a84', '#ffb8c8'], wall: '#fff4ec', trim: '#c98c55', door: '#e2889c' },
    fox:   { roof: ['#6ab8a2', '#4c9480', '#96d8c4'], wall: '#f6e4cc', trim: '#a86b3d', door: '#9c6440' },
    bear:  { roof: ['#7a6872', '#5a4c56', '#9a8a94'], wall: '#dfd0c2', trim: '#6b4a3a', door: '#6e4a38' },
    shiba: { roof: ['#68a4dc', '#4a80b8', '#98c8f4'], wall: '#f8eedc', trim: '#a8754f', door: '#8a5a3c' },
  }[kind];

  // 烟囱（笨笨铁匠屋和绵绵木作坊带砖烟囱）
  if (kind === 'bear' || kind === 'fox') {
    R(g, 54, 2, 9, 20, kind === 'bear' ? '#7a6e7a' : '#b86c58');
    R(g, 52, 0, 13, 3, '#564c56');
    if (winter) R(g, 52, 0, 13, 2, '#ffffff');
  }
  // 墙体
  const wt = 34;
  R(g, 6, wt, 64, 30, themes.wall);
  R(g, 6, wt, 3, 30, themes.trim); R(g, 67, wt, 3, 30, themes.trim);
  R(g, 5, 60, 66, 6, '#9c8e98'); R(g, 5, 60, 66, 1, '#c0b4bc');
  // 屋顶
  for (let y = 7; y < 37; y++) {
    const inset = Math.round((37 - y) * 0.34);
    const x0 = inset, x1 = W - inset;
    const ry = (y - 7) % 5;
    for (let x = x0; x < x1; x++) {
      let col = themes.roof[0];
      if (ry === 4) col = themes.roof[1];
      else if (ry === 0) col = themes.roof[2];
      P(g, x, y, col);
    }
  }
  R(g, 11, 5, 54, 3, themes.roof[1]);
  R(g, 1, 35, 74, 3, themes.roof[1]);
  // 门
  R(g, 29, 43, 18, 21, themes.door);
  R(g, 28, 41, 20, 2, themes.trim);
  R(g, 33, 46, 10, 6, '#ffe6a8'); R(g, 37, 46, 2, 6, themes.door);
  P(g, 44, 54, '#ffd166');
  // 两侧窗户 + 专属招牌装饰
  const win = (x, y, w = 14, h = 12) => {
    R(g, x - 1, y - 1, w + 2, h + 2, themes.trim);
    R(g, x, y, w, h, '#9ed4ee'); P(g, x + 2, y + 2, '#e8f8ff');
    R(g, x + (w >> 1) - 1, y, 2, h, themes.trim); R(g, x, y + (h >> 1), w, 1, themes.trim);
  };
  win(11, 41); win(51, 41);

  if (kind === 'bunny') {
    // 温室玻璃天窗 + 满窗台鲜花
    R(g, 27, 13, 22, 16, '#8ac6e8'); R(g, 28, 14, 20, 14, '#c4ecff');
    R(g, 37, 13, 2, 16, '#fff4ec'); R(g, 27, 20, 22, 2, '#fff4ec');
    R(g, 10, 53, 16, 4, '#b87a4a'); R(g, 50, 53, 16, 4, '#b87a4a');
    const fls = ['#ff6f98', '#ffd23f', '#b88aff', '#70b4f8'];
    for (let k = 0; k < 5; k++) { P(g, 11 + k * 3, 52, '#5aa84a'); P(g, 11 + k * 3, 51, fls[k % 4]); P(g, 51 + k * 3, 52, '#5aa84a'); P(g, 51 + k * 3, 51, fls[(k + 2) % 4]); }
    // 门上小花环
    ellFill(g, 38, 56, 3, 2.5, '#5aa84a'); P(g, 37, 55, '#ff6f98'); P(g, 39, 55, '#ffd23f');
  } else if (kind === 'fox') {
    // 屋顶装饰圆窗 + 右侧木料小架
    ellFill(g, 38, 21, 6, 6, '#a86b3d'); ellFill(g, 38, 21, 4, 4, '#ffe6a8');
    R(g, 50, 54, 16, 9, '#c98c55'); R(g, 51, 55, 14, 2, '#e8b67c'); R(g, 51, 59, 14, 2, '#a86b3d');
  } else if (kind === 'bear') {
    // 右侧外置发光红砖锻造炉 + 门前铁砧
    R(g, 48, 39, 20, 23, '#6e6472'); R(g, 51, 46, 14, 12, '#342430');
    R(g, 53, 50, 10, 8, '#ff6c30'); R(g, 55, 52, 6, 5, '#ffe066');
    R(g, 10, 56, 15, 5, '#46485c'); R(g, 8, 54, 19, 3, '#7a7e96'); R(g, 14, 60, 7, 3, '#343646');
  } else if (kind === 'shiba') {
    // 圆形舷窗 + 救生圈 + 鱼桶
    ellFill(g, 38, 21, 6, 6, '#8a5a3c'); ellFill(g, 38, 21, 4, 4, '#9ed4ee');
    ellFill(g, 18, 56, 4.5, 4.5, '#ff6060'); ellFill(g, 18, 56, 2, 2, themes.wall); P(g, 18, 52, '#ffffff'); P(g, 18, 60, '#ffffff');
    R(g, 54, 54, 10, 9, '#9c6440'); R(g, 55, 54, 8, 2, '#68c2e8'); P(g, 58, 53, '#ff7a5a');
  }

  if (winter) {
    for (let x = 11; x < 65; x++) R(g, x, 5, 1, 3 + ((x * 3) % 2), '#f2f8ff');
    for (let x = 3; x < W - 3; x++) R(g, x, 34, 1, 2 + (U.hash2(x, 7) < 0.45 ? 1 : 0), '#edf6ff');
  }

  const o = outlined(c);
  o.ax = 39; o.ay = 67;
  o.lights = [
    { x: 11 + 1 - 39, y: 41 + 1 - 67, w: 14, h: 12 },
    ...(kind === 'bear' ? [{ x: 53 + 1 - 39, y: 50 + 1 - 67, w: 10, h: 8 }] : [{ x: 51 + 1 - 39, y: 41 + 1 - 67, w: 14, h: 12 }]),
    { x: 33 + 1 - 39, y: 46 + 1 - 67, w: 10, h: 6 },
  ];
  return o;
};


// ------------------- 北山矿洞入口 -------------------
ArtExtra.makeMineEntrance = function (winter) {
  const W = 56, H = 46, c = U.canvas(W, H), g = c.ctx;
  // 山岩门框
  ellFill(g, 28, 26, 26, 20, '#625668');
  ellFill(g, 28, 24, 24, 17, '#7c7082');
  // 幽深矿洞口
  ellFill(g, 28, 30, 15, 15, '#1a1526');
  R(g, 13, 28, 30, 17, '#1a1526');
  // 粗壮原木支护梁
  R(g, 10, 14, 5, 31, '#8a5a3c'); R(g, 10, 14, 1, 31, '#b07a52');
  R(g, 41, 14, 5, 31, '#8a5a3c'); R(g, 41, 14, 1, 31, '#b07a52');
  R(g, 7, 11, 42, 6, '#9c6844'); R(g, 7, 11, 42, 1, '#c48a5c'); R(g, 7, 16, 42, 1, '#68422c');
  // 延伸出来的铁轨与枕木
  for (let y = 32; y < 45; y += 3) R(g, 20, y, 16, 1, '#7a4a2b');
  R(g, 22, 30, 2, 16, '#a0a6ba'); R(g, 32, 30, 2, 16, '#a0a6ba');
  // 温暖挂灯
  R(g, 15, 18, 4, 6, '#464054'); R(g, 16, 19, 2, 4, '#ffe688');
  // 标志牌（小镐子标）
  R(g, 23, 5, 10, 6, '#c98c55'); P(g, 26, 7, '#d8e4f0'); P(g, 28, 7, '#d8e4f0'); P(g, 27, 8, '#7a4a2b');
  if (winter) {
    R(g, 8, 9, 40, 3, '#eef6ff'); R(g, 12, 8, 32, 2, '#ffffff');
  }
  const o = outlined(c);
  o.ax = 29; o.ay = 45;
  return o;
};


// ------------------- 宏伟海边红白大灯塔（74x154 · 含守塔人小屋侧翼、环廊与高亮旋转灯室！） -------------------
ArtExtra.makeLighthouse = function (winter) {
  const W = 74, H = 154, c = U.canvas(W, H), g = c.ctx;
  const cx = 36;
  // 宽厚海岬花岗岩石基座（y = 136..152）
  ellFill(g, cx, 146, 30, 6.5, '#645c6c');
  ellFill(g, cx, 143, 28, 6.0, '#887f90');
  ellFill(g, cx, 141, 25, 4.5, '#a89eb0');
  // 附带右侧守塔人小砖屋侧翼（让整座灯塔建筑群更有故事感与宏大体量！）
  R(g, 48, 114, 22, 28, '#f4ebe2'); R(g, 65, 114, 5, 28, '#d4c6be');
  for (let y = 104; y < 115; y++) {
    const inset = Math.max(0, 114 - y);
    R(g, 47 + Math.floor(inset * 0.5), y, 24 - Math.floor(inset * 0.8), 1, winter && y < 111 ? '#f0f7ff' : (y % 3 === 0 ? '#c8485e' : '#e05c70'));
  }
  R(g, 46, 114, 26, 2, winter ? '#ffffff' : '#963448');
  R(g, 54, 121, 9, 9, '#6e586a'); R(g, 55, 122, 7, 7, '#98d6f4'); R(g, 58, 122, 1, 7, '#fff6f0'); R(g, 55, 125, 7, 1, '#fff6f0');

  // 高耸经典红白相间锥形塔身（y = 38..142）
  for (let y = 38; y < 142; y++) {
    const hw = Math.round(10 + (y - 38) * 0.115);
    const band = Math.floor((y - 38) / 18) % 2 === 0;
    const base = band ? '#e85266' : '#fff7ee';
    const hi   = band ? '#ff8496' : '#ffffff';
    const sh   = band ? '#b4344c' : '#d6c8be';
    R(g, cx - hw, y, hw * 2, 1, base);
    R(g, cx - hw, y, Math.max(3, hw >> 1), 1, hi);
    R(g, cx + hw - Math.max(3, hw >> 1), y, Math.max(3, hw >> 1), 1, sh);
  }
  // 底座木拱门与石阶
  ellFill(g, cx, 127, 6.5, 5.5, '#6b432d');
  R(g, cx - 6, 127, 12, 14, '#7a4a2b'); R(g, cx - 5, 128, 10, 13, '#a86b3d');
  P(g, cx + 3, 134, '#ffd458');
  // 塔身三扇螺旋上升圆舷窗
  for (const [wx, wy] of [[cx - 2, 62], [cx + 2, 86], [cx - 2, 108]]) {
    ellFill(g, wx, wy, 4.2, 4.2, '#62566a');
    ellFill(g, wx, wy, 2.8, 2.8, '#9cd8f4');
    P(g, wx - 1, wy - 1, '#ffffff');
  }
  // 宽阔铁艺观景环廊平台（y = 30..39）
  R(g, cx - 17, 34, 34, 5, '#544a5e'); R(g, cx - 17, 34, 34, 2, '#8c8298');
  for (let x = cx - 16; x <= cx + 16; x += 4) R(g, x, 28, 1, 6, '#e2e6f0');
  R(g, cx - 17, 28, 34, 2, '#ffffff');
  // 晶莹高耸发光玻璃灯室（y = 14..32）
  R(g, cx - 10, 14, 20, 18, '#463e54');
  R(g, cx - 8, 16, 16, 15, '#fff4b4'); R(g, cx - 5, 18, 10, 11, '#ffffff');
  R(g, cx - 3, 16, 1, 15, '#6e647a'); R(g, cx + 3, 16, 1, 15, '#6e647a');
  // 红色穹顶与金色避雷尖针
  for (let y = 5; y < 15; y++) {
    const hw = Math.round(3 + (y - 5) * 0.95);
    R(g, cx - hw, y, hw * 2, 1, y < 9 ? '#ff8ca0' : '#df4e64');
  }
  R(g, cx - 1, 0, 2, 6, '#ffd458');
  ellFill(g, cx, 4, 2.2, 2.2, '#ffe888');
  if (winter) {
    R(g, cx - 17, 33, 34, 2, '#eef6ff');
    R(g, cx - 10, 8, 20, 4, '#ffffff');
  }
  const o = outlined(c);
  o.ax = 37; o.ay = 152;
  o.beacon = { dx: 0, dy: -128 };
  o.lights = [
    { x: 18, y: -30, w: 7, h: 7 },
    { x: -4, y: -92, w: 5, h: 5, round: true },
    { x: 0,  y: -68, w: 5, h: 5, round: true },
  ];
  return o;
};


ArtExtra.makeBeachUmbrella = function () {
  const W = 38, H = 36, c = U.canvas(W, H), g = c.ctx;
  // 沙滩野餐毯
  R(g, 3, 22, 32, 12, '#fff4e6');
  for (let y = 23; y < 33; y += 3) R(g, 4, y, 30, 1, '#ff9ab4');
  for (let x = 6; x < 34; x += 6) R(g, x, 22, 2, 12, '#ffd6e2');
  R(g, 3, 22, 32, 1, '#f08aa6'); R(g, 3, 33, 32, 1, '#f08aa6');
  // 伞杆
  R(g, 18, 12, 2, 16, '#c98c55'); R(g, 18, 12, 1, 16, '#f0c690');
  // 红白条纹遮阳伞顶
  for (let y = 2; y < 15; y++) {
    const hw = Math.round(3 + (y - 2) * 1.2);
    for (let x = 19 - hw; x <= 19 + hw; x++) {
      const seg = Math.floor((x - (19 - hw)) / Math.max(2, Math.floor((hw * 2 + 1) / 5))) % 2 === 0;
      P(g, x, y, seg ? '#ff7894' : '#fffaf2');
    }
  }
  P(g, 19, 1, '#ffd166');
  // 毯子上的小西瓜与冷饮杯
  ellFill(g, 12, 28, 3, 2, '#ff6078'); R(g, 10, 29, 5, 1, '#5aa84a');
  R(g, 25, 25, 4, 5, '#9ee8ff'); P(g, 27, 23, '#ff7894');
  const o = outlined(c);
  o.ax = 20; o.ay = 35;
  return o;
};


// 面朝南方的双人观海长椅（靠背在北侧上方，座椅板朝南面朝大海，不再反着！）
ArtExtra.makeBenchSouth = function () {
  const W = 32, H = 18, c = U.canvas(W, H), g = c.ctx;
  // 北侧靠背（位于上方/后方）
  R(g, 2, 1, 28, 3, '#c98c55'); R(g, 2, 1, 28, 1, '#f0c690');
  R(g, 2, 5, 28, 3, '#b87a46'); R(g, 2, 5, 28, 1, '#e2ad74');
  // 靠背立柱
  R(g, 4, 0, 3, 10, '#8a5a3c'); R(g, 25, 0, 3, 10, '#8a5a3c');
  // 朝南坐板（清晰展示坐面与扶手）
  R(g, 1, 9, 30, 5, '#d99e66'); R(g, 1, 9, 30, 1, '#f6d4a0'); R(g, 1, 13, 30, 1, '#9c6440');
  // 左右小扶手
  R(g, 1, 7, 3, 5, '#a86b3d'); R(g, 28, 7, 3, 5, '#a86b3d');
  // 椅腿
  R(g, 4, 14, 3, 4, '#6b432d'); R(g, 25, 14, 3, 4, '#6b432d');
  const o = outlined(c);
  o.ax = 17; o.ay = 17;
  return o;
};


// 东望晨曦 / 西望晚霞 侧向双人观海木长椅
ArtExtra.makeBenchSide = function (faceEast) {
  const W = 16, H = 30, c = U.canvas(W, H), g = c.ctx;
  if (faceEast) {
    // 靠背在西（左），坐板朝东（右）
    R(g, 1, 2, 5, 26, '#a86b3d'); R(g, 2, 2, 2, 26, '#c98c55');
    R(g, 6, 3, 8, 24, '#d99e66'); R(g, 6, 3, 8, 2, '#f4cc94'); R(g, 13, 3, 1, 24, '#9c6440');
    R(g, 4, 2, 9, 3, '#8a5a3c'); R(g, 4, 25, 9, 3, '#8a5a3c');
    R(g, 11, 27, 3, 3, '#6b432d'); R(g, 2, 27, 3, 3, '#6b432d');
  } else {
    // 靠背在东（右），坐板朝西（左）
    R(g, 10, 2, 5, 26, '#a86b3d'); R(g, 12, 2, 2, 26, '#c98c55');
    R(g, 2, 3, 8, 24, '#d99e66'); R(g, 2, 3, 8, 2, '#f4cc94'); R(g, 2, 3, 1, 24, '#9c6440');
    R(g, 3, 2, 9, 3, '#8a5a3c'); R(g, 3, 25, 9, 3, '#8a5a3c');
    R(g, 2, 27, 3, 3, '#6b432d'); R(g, 11, 27, 3, 3, '#6b432d');
  }
  const o = outlined(c);
  o.ax = 9; o.ay = 29;
  return o;
};


// ------------------- 动物集市摊位（保留兼容） -------------------
ArtExtra.makeStall = function (colA, colB, kind) {
  const W = 52, H = 40, c = U.canvas(W, H), g = c.ctx;
  // 木柱
  R(g, 3, 12, 3, 27, '#8a5a3c'); R(g, 46, 12, 3, 27, '#8a5a3c');
  // 顶棚条纹
  for (let x = 1; x < W - 1; x++) {
    const stripe = Math.floor((x - 1) / 5) % 2 === 0;
    const col = stripe ? colA : colB;
    R(g, x, 1, 1, 11, col);
    P(g, x, 1, U.mix(col, '#ffffff', 0.35));
    if (x % 5 !== 0) R(g, x, 12, 1, 2, U.mix(col, '#3b2a3a', 0.18));
  }
  // 柜台
  R(g, 2, 26, 48, 4, '#e2ad74'); R(g, 2, 26, 48, 1, '#f4c890');
  R(g, 2, 30, 48, 9, '#a86b3d');
  for (let x = 6; x < 48; x += 8) R(g, x, 30, 1, 9, '#86583a');
  // 柜台特色摆件
  if (kind === 'bunny') {
    const fls = ['#ff6f91', '#ffd23f', '#a882e8', '#70b4f8', '#ff9a52'];
    for (let i = 0; i < 5; i++) {
      R(g, 6 + i * 8, 22, 6, 4, '#c98c55');
      R(g, 7 + i * 8, 20, 4, 2, '#5aa84a');
      P(g, 7 + i * 8, 19, fls[i]); P(g, 9 + i * 8, 19, fls[i]); P(g, 8 + i * 8, 18, '#ffffff');
    }
  } else if (kind === 'bear') {
    // 铁砧与暖红炉火
    R(g, 6, 18, 12, 8, '#5a5262'); R(g, 8, 20, 8, 5, '#ff7a3c'); R(g, 10, 21, 4, 3, '#ffe066');
    R(g, 32, 22, 12, 4, '#4a4a5e'); R(g, 30, 21, 16, 2, '#787a92'); R(g, 35, 25, 6, 2, '#3a3a4a');
  } else if (kind === 'fox') {
    // 迷你椅子、花瓶、小熊样品
    R(g, 7, 20, 7, 6, '#f4a6b8'); R(g, 8, 18, 2, 2, '#f4a6b8'); R(g, 11, 18, 2, 2, '#f4a6b8');
    R(g, 22, 19, 6, 7, '#9ad0e8'); P(g, 24, 17, '#ff6f91'); P(g, 26, 18, '#ffd23f');
    R(g, 36, 20, 9, 6, '#ffd98a'); R(g, 36, 20, 9, 2, '#fff0c0');
  } else if (kind === 'shiba') {
    // 鱼桶与玻璃瓶
    R(g, 7, 20, 9, 6, '#9c6440'); R(g, 8, 20, 7, 2, '#68c2e8'); P(g, 11, 19, '#ff7a5a');
    R(g, 23, 20, 5, 6, '#c8f0ff'); R(g, 24, 22, 3, 3, '#ffe066');
    R(g, 36, 20, 8, 6, '#7fb8e8'); P(g, 39, 22, '#ffffff');
  }
  const o = outlined(c);
  o.ax = 27; o.ay = 40;
  return o;
};


// ------------------- 秘洞水晶台 & 荧光蘑菇 -------------------
ArtExtra.makeCrystalAltar = function () {
  const W = 32, H = 36, c = U.canvas(W, H), g = c.ctx;
  // 石座
  ellFill(g, 16, 31, 13, 4, '#5a547a');
  R(g, 6, 22, 20, 9, '#76709a'); R(g, 6, 22, 20, 2, '#9a94be');
  ellFill(g, 16, 22, 10, 3, '#b8b2da');
  // 悬浮爱心星愿水晶
  const heart = [
    '..oo...oo..',
    '.oLLo.oLLo.',
    'oLwLLoLLLLo',
    'oLLLLLLLLLo',
    'oLLLMLLLMlo',
    '.oMMMMMMMo.',
    '..oMMMMMo..',
    '...oMMMo...',
    '....oMo....',
    '.....o.....',
  ];
  drawRows(g, heart, { o: '#482a7a', L: '#d6a4ff', w: '#ffffff', M: '#9c64e8', l: '#b87ef4' }, 11, 6);
  // 侧面小水晶
  R(g, 4, 24, 3, 7, '#7ce0ff'); P(g, 5, 23, '#ffffff');
  R(g, 25, 24, 3, 7, '#ff98c8'); P(g, 26, 23, '#ffffff');
  const o = outlined(c, '#22183a');
  o.ax = 17; o.ay = 35;
  return o;
};


ArtExtra.makeGlowShroom = function (col) {
  const c = U.canvas(12, 12), g = c.ctx;
  R(g, 5, 6, 2, 5, '#e8e4f6');
  ellFill(g, 6, 5, 4.5, 3, col);
  P(g, 4, 4, '#ffffff'); P(g, 8, 5, '#ffffff');
  const o = outlined(c, '#241a3a');
  o.ax = 7; o.ay = 12;
  return o;
};


// ------------------- 7 位精致二次元像素 NPC（20×34，与半身像/全景立绘 1:1 严格统一！） -------------------
ArtExtra.makeNPC = function (species) {
  const Y0 = 6; // 顶部预留 6px 空间绘制兔耳/狐耳/熊耳/柴耳/蕾丝女仆头饰/魔女尖帽/绯红蝴蝶结
  const mkPal = (hc, eye, outfit, bottom, opts) => {
    const o = opts || {};
    const sk = o.skin || ['#ffe6d4', '#f2bea6'];
    return {
      o: OUT,
      h: hc[0], H: hc[1], l: hc[2], k: U.mix(hc[1], '#24182a', 0.42),
      s: sk[0], S: sk[1],
      e: '#2c1f33', i: eye[0], I: eye[1] || U.mix(eye[0], '#ffffff', 0.45), w: '#ffffff',
      b: U.mix(sk[0], '#ff7c9c', 0.44), m: U.mix(sk[1], '#d66078', 0.52),
      W: o.collar || '#fffaf5', g: o.sock || '#f0e6ec',
      c: outfit[0], L: U.mix(outfit[0], '#ffffff', 0.30), C: outfit[1], d: outfit[2], D: U.mix(outfit[2], '#ffffff', 0.32),
      p: bottom[0], P: bottom[1], q: U.mix(bottom[0], '#ffffff', 0.22),
      f: o.shoe ? o.shoe[0] : '#5e3e36', F: o.shoe ? o.shoe[1] : '#8f6454',
      r: o.rib ? o.rib[0] : outfit[2], R: o.rib ? o.rib[1] : U.mix(outfit[2], '#ffffff', 0.40),
    };
  };

  // 每位 NPC 与立绘 1:1 对应的基础体型、发型与精准色板
  const SPECS = {
    bunny: {
      hair: 'bob',
      pal: mkPal(['#fae8ee', '#dfc2ce', '#ffffff'], ['#9e4838', '#f2a660'], ['#ee8ca6', '#d26886', '#fff6e4'], ['#f296ae', '#d46e8a'], { collar: '#fff6e4', sock: '#ffffff', shoe: ['#6e4632', '#9c684a'] }),
    },
    fox: {
      hair: 'long',
      pal: mkPal(['#e88642', '#be5c26', '#ffc07e'], ['#248a72', '#70e2be'], ['#6ea888', '#4e8468', '#fff3e0'], ['#649e7e', '#467a60'], { collar: '#fff3e0', sock: '#fff2de', shoe: ['#70442c', '#9e6644'] }),
    },
    bear: {
      hair: 'twin',
      pal: mkPal(['#9a6240', '#6a3e24', '#ca8f64'], ['#8e4818', '#f8be4c'], ['#44567c', '#2e3c5c', '#d83a48'], ['#3e4e72', '#283450'], { collar: '#fff4e4', sock: '#fff2e8', shoe: ['#5a3a2c', '#885e48'], rib: ['#d83a48', '#ff7888'] }),
    },
    shiba: {
      hair: 'bob',
      pal: mkPal(['#f0a846', '#c67c26', '#ffd87c'], ['#2a6cb4', '#86d6ff'], ['#f8fbff', '#b2cef0', '#dc3e52'], ['#3a4e7c', '#263458'], { collar: '#3a4e7c', sock: '#ffffff', shoe: ['#5a423a', '#866658'] }),
    },
    ghost: {
      hair: 'long',
      pal: mkPal(['#eef0ff', '#c2c8e8', '#ffffff'], ['#449cf0', '#c4f4ff'], ['#f2f4ff', '#cfd6f4', '#7ea6ea'], ['#dce2fc', '#b4c0ec'], { collar: '#ffffff', sock: '#eef2ff', shoe: ['#c6cef0', '#e6ecff'], rib: ['#7e9ee6', '#b8d0ff'] }),
    },
    maid: {
      hair: 'twin',
      pal: mkPal(['#f6d6e4', '#d4a0b8', '#fff4f8'], ['#a82654', '#f87ca4'], ['#2c2638', '#1c1826', '#ffffff'], ['#2c2638', '#1c1826'], { collar: '#ffffff', sock: '#ffffff', shoe: ['#282030', '#4a3e56'], rib: ['#2c2434', '#584c66'] }),
    },
    witch: {
      hair: 'long',
      pal: mkPal(['#645a92', '#443c6e', '#988ec8'], ['#6a3a9c', '#f4c858'], ['#442e6e', '#2c1c4e', '#7c56b0'], ['#3a2662', '#241642'], { collar: '#4c3478', sock: '#483a56', shoe: ['#2e2246', '#564478'] }),
    },
    miko: {
      hair: 'long',
      pal: mkPal(['#2a2436', '#181422', '#564e6c'], ['#b4263c', '#f8be4c'], ['#fffaf6', '#e6d8dc', '#d83448'], ['#cc3044', '#9a2032'], { collar: '#fffaf6', sock: '#ffffff', shoe: ['#a85a3c', '#d83448'] }),
    },
    madoka_uni: {
      hair: 'twin',
      pal: mkPal(['#f4b0c4', '#cf829e', '#ffe4ee'], ['#a63a5c', '#ffd0e0'], ['#fbf4e4', '#ded2be', '#a83244'], ['#46424e', '#2c2832'], { collar: '#fbf4e4', sock: '#ffffff', shoe: ['#724a38', '#9e6e54'] }),
    },
    madoka_mg: {
      hair: 'twin',
      pal: mkPal(['#f6b4c8', '#d482a2', '#ffe6f0'], ['#b83c64', '#ffd8e8'], ['#fff8ee', '#f2cad8', '#f06290'], ['#ff9ec0', '#d86e96'], { collar: '#fff8ee', sock: '#ffffff', shoe: ['#c42848', '#f25c7c'] }),
    },
    homura_uni: {
      hair: 'long',
      pal: mkPal(['#34303e', '#1e1a28', '#68627a'], ['#6c52a2', '#dac8ff'], ['#fbf4e4', '#ded2be', '#a83244'], ['#46424e', '#2c2832'], { collar: '#fbf4e4', sock: '#444052', shoe: ['#684234', '#90624c'] }),
    },
    homura_mg: {
      hair: 'long',
      pal: mkPal(['#322e3c', '#1c1826', '#666078'], ['#6c52a2', '#e0d2ff'], ['#fcfaff', '#dcd6e8', '#7e7498'], ['#6e6488', '#4a4262'], { collar: '#867e9c', sock: '#2e283c', shoe: ['#262034', '#4a4260'] }),
    },
  };

  const spec = SPECS[species] || SPECS.bunny;
  const map = spec.pal;
  const style = CH.styles[spec.hair] || CH.styles.long;

  const mkFrame = (dir, step, blink) => {
    const c = U.canvas(20, 34), g = c.ctx;
    const chDir = dir === 'right' ? 'side' : dir;
    const st = style[chDir];
    const sway = (step === 1 ? -1 : step === 2 ? 1 : 0);

    // 1) 后置装饰（狐狸蓬松白尖尾 / 柴犬背后草帽与卷尾 / 笨笨背后铁锤）
    if (species === 'fox') {
      if (chDir === 'down') {
        drawRows(g, [
          '..............ooo...',
          '.............offwo..',
          '............offfwo..',
          '............oFFffo..',
          '.............oooo...',
        ], { o: OUT, f: '#e88642', F: '#be5c26', w: '#fff6ea' }, 0, 23);
      } else if (chDir === 'up') {
        drawRows(g, [
          '............ooo.....',
          '...........offwo....',
          '..........offffwo...',
          '..........oFFffwo...',
          '...........ooooo....',
        ], { o: OUT, f: '#e88642', F: '#be5c26', w: '#fff6ea' }, 0, 24);
      } else {
        drawRows(g, [
          '.ooo................',
          'owffo...............',
          'owfffo..............',
          '.oFFffo.............',
          '..oooo..............',
        ], { o: OUT, f: '#e88642', F: '#be5c26', w: '#fff6ea' }, 0, 24);
      }
    } else if (species === 'shiba') {
      if (chDir === 'down') {
        drawRows(g, [
          '...oooooooooooooo...',
          '..osssssssssssssso..',
          '..osSSSSSSSSSSSSso..',
          '...oooooooooooooo...',
        ], { o: OUT, s: '#e8c474', S: '#c29848' }, 0, 19);
      } else if (chDir === 'side') {
        drawRows(g, [
          '..ooo...............',
          '.oddwo..............',
          '..oDdo..............',
          '...oo...............',
        ], { o: OUT, d: '#eba444', D: '#c47a26', w: '#fff6e8' }, 0, 24);
      }
    } else if (species === 'bear') {
      if (chDir === 'down' || chDir === 'up') {
        drawRows(g, [
          '..............ooo...',
          '.............oMMMo..',
          '.............oMMLo..',
          '............owooo...',
          '...........owo......',
        ], { o: OUT, M: '#5a5e70', L: '#9aa0b4', w: '#8a5634' }, 0, 16);
      }
    }

    // 2) 基础 20×28 二次元精致小人身体 + 头发后层 + 灵动大眼 + 眨眼
    if (st.back) drawRows(g, st.back.rows, map, chDir === 'side' ? 0 : (st.back.y0 > 3 ? 0 : sway), st.back.y0 + Y0);
    let base = CH.base[chDir];
    if (blink && chDir === 'down') {
      base = base.slice();
      base[8] = '..osssssssssssssso..';
      base[9] = '..osseeesssseeesso..';
      base[10] = '..osssssssssssssso..';
    }
    drawRows(g, base, map, 0, Y0);
    drawRows(g, CH.legs[chDir === 'side' ? 'side' : 'down'][step], map, 0, 24 + Y0);
    drawRows(g, CH.cap[chDir], map, 0, Y0);
    if (st.front) drawRows(g, st.front.rows, map, 0, st.front.y0 + Y0);
    if (st.over) drawRows(g, st.over.rows, map, 0, st.over.y0 + Y0);
    if (st.over2) drawRows(g, st.over2.rows, map, 0, st.over2.y0 + Y0);

    // 3) 角色专属标志性服装细节 + 头饰 / 兽耳（与立绘 1:1 完全对齐！）
    if (species === 'bunny') {
      const earMap = { o: OUT, w: '#fff4f6', W: '#e4ccd4', p: '#ffaac4' };
      if (chDir === 'side') {
        drawRows(g, [
          '......oo..oo........',
          '.....owwoowwo.......',
          '.....owpowwpo.......',
          '.....owpowwpo.......',
          '.....owpowwpo.......',
          '.....owWwowWo.......',
          '......oo..oo........',
        ], earMap, 0, 0);
      } else {
        const inner = chDir === 'up' ? 'W' : 'p';
        drawRows(g, [
          '.....oo....oo.......',
          '....owwo..owwo......',
          '....ow' + inner + 'o..o' + inner + 'wo......',
          '....ow' + inner + 'o..o' + inner + 'wo......',
          '....ow' + inner + 'o..o' + inner + 'wo......',
          '....owWo..oWwo......',
          '.....oo....oo.......',
        ], earMap, 0, 0);
      }
      if (chDir === 'down') {
        R(g, 13, 10, 3, 2, '#f0648a'); P(g, 14, 10, '#ffb4cc');
        R(g, 5, 22, 2, 3, '#fff6e4'); R(g, 13, 22, 2, 3, '#fff6e4');
        R(g, 7, 21, 1, 2, '#d26886'); R(g, 12, 21, 1, 2, '#d26886');
        R(g, 8, 25, 4, 2, '#d87290'); P(g, 7, 22, '#fff4f6'); P(g, 12, 22, '#fff4f6');
      }
    } else if (species === 'fox') {
      const earMap = { o: OUT, f: '#e88642', F: '#be5c26', w: '#fff6ea', p: '#ffd2c4' };
      if (chDir === 'side') {
        drawRows(g, [
          '.....oo...oo........',
          '....offo.offo.......',
          '...offwooffwo.......',
          '...ofFwoofFwo.......',
          '....oo....oo........',
        ], earMap, 0, 2);
      } else {
        const inn = chDir === 'up' ? 'F' : 'w';
        drawRows(g, [
          '....oo......oo......',
          '...offo....offo.....',
          '..off' + inn + 'o....o' + inn + 'ffo....',
          '..of' + inn + 'wo....ow' + inn + 'fo....',
          '...oFFo....oFFo.....',
        ], earMap, 0, 2);
      }
      if (chDir === 'down') {
        P(g, 12, 10, '#3a2a38'); P(g, 13, 10, '#f2c44c'); P(g, 14, 11, '#f2c44c'); P(g, 15, 11, '#ff889e');
        R(g, 5, 21, 10, 2, '#fff3e0');
        R(g, 7, 21, 1, 3, '#589474'); R(g, 12, 21, 1, 3, '#589474');
        P(g, 7, 23, '#ffd458'); P(g, 12, 23, '#ffd458');
        R(g, 8, 24, 4, 2, '#589474');
      }
    } else if (species === 'bear') {
      const earMap = { o: OUT, b: '#8e5838', B: '#623822', c: '#f0cfa8' };
      if (chDir === 'side') {
        drawRows(g, [
          '.....ooo..ooo.......',
          '....obcboobcbo......',
          '....obBboobBbo......',
          '.....ooo..ooo.......',
        ], earMap, 0, 3);
      } else {
        const inn = chDir === 'up' ? 'B' : 'c';
        drawRows(g, [
          '....ooo....ooo......',
          '...ob' + inn + 'bo..ob' + inn + 'bo.....',
          '...ob' + inn + 'bo..ob' + inn + 'bo.....',
          '....ooo....ooo......',
        ], earMap, 0, 3);
      }
      if (chDir === 'down') {
        // 熊耳铁匠少女：双低丸子头红蝴蝶结 + 奶油泡泡袖 + 红领巾 + 深蓝背带裙白色花边裙摆！
        R(g, 3, 15, 2, 2, '#d83a48'); P(g, 4, 15, '#ff8090');
        R(g, 15, 15, 2, 2, '#d83a48'); P(g, 15, 15, '#ff8090');
        R(g, 5, 21, 2, 3, '#fff4e4'); R(g, 13, 21, 2, 3, '#fff4e4');
        R(g, 7, 20, 6, 2, '#d83a48'); R(g, 9, 22, 2, 2, '#ff6874');
        R(g, 7, 22, 1, 2, '#3a4e6c'); R(g, 12, 22, 1, 2, '#3a4e6c');
        P(g, 7, 23, '#f0c44c'); P(g, 12, 23, '#f0c44c');
        R(g, 6, 28, 8, 1, '#fff4e8');
      } else if (chDir === 'up') {
        R(g, 3, 15, 2, 2, '#d83a48'); R(g, 15, 15, 2, 2, '#d83a48');
        R(g, 7, 20, 6, 2, '#d83a48');
        R(g, 6, 28, 8, 1, '#fff4e8');
      }
    } else if (species === 'shiba') {
      const earMap = { o: OUT, d: '#eba444', D: '#c47a26', w: '#fff6e4' };
      if (chDir === 'side') {
        drawRows(g, [
          '.....oo...oo........',
          '....oddo.oddo.......',
          '...oddwooddwo.......',
          '...odDwoodDwo.......',
        ], earMap, 0, 2);
      } else {
        const inn = chDir === 'up' ? 'D' : 'w';
        drawRows(g, [
          '....oo......oo......',
          '...oddo....oddo.....',
          '..odd' + inn + 'o....o' + inn + 'ddo....',
          '..od' + inn + 'wo....ow' + inn + 'do....',
        ], earMap, 0, 2);
      }
      if (chDir === 'down') {
        // 柴犬耳钓鱼少女：小鱼蓝发卡 + 侧麻花辫蓝丝带 + 蓝白水手领红领结 + 深蓝百褶吊带裙！
        R(g, 12, 9, 3, 2, '#72c4ff'); P(g, 13, 9, '#ffffff');
        R(g, 13, 16, 2, 3, '#eba444'); R(g, 13, 19, 2, 1, '#6cb8f8');
        R(g, 6, 20, 8, 2, '#3a4e7c'); R(g, 7, 20, 6, 1, '#ffffff');
        R(g, 7, 21, 6, 2, '#dc3e52'); R(g, 9, 22, 2, 2, '#ff6e7e');
        R(g, 5, 22, 2, 2, '#a8cdf2'); R(g, 13, 22, 2, 2, '#a8cdf2');
        R(g, 6, 28, 8, 1, '#ffffff');
      } else if (chDir === 'up') {
        drawRows(g, [
          '....oooooooooooo....',
          '...osssssssssssso...',
          '..osSSssssssssSSso..',
          '..osSSssssssssSSso..',
          '...osssssssssssso...',
          '....oooooooooooo....',
        ], { o: OUT, s: '#e8c474', S: '#c29848' }, 0, 19);
      }
    } else if (species === 'ghost') {
      // 幽灵娘「幽璃」：月白蕾丝头纱 + 蓝蝴蝶结小幽灵挂签 + 怀抱冰蓝鬼火纸灯笼 + 飘逸白紫蕾丝裙摆！
      const veilMap = { o: '#524a78', w: '#ffffff', l: '#dce2fc', b: '#7898e4', t: '#eef4ff' };
      drawRows(g, [
        '.....oooooooooo.....',
        '....owllwllwllwo....',
        '...owlwwllllwwbbo...',
        '...olw........bbo...',
        '..............oto...',
      ], veilMap, 0, 4);
      if (chDir === 'down') {
        R(g, 7, 20, 6, 2, '#7898e4'); P(g, 9, 20, '#b8f0ff'); P(g, 10, 20, '#ffffff');
        // 怀里抱着的柔和冰蓝幽灵纸灯笼
        R(g, 8, 23, 4, 4, '#92e4ff'); R(g, 9, 24, 2, 2, '#ffffff');
        R(g, 8, 22, 4, 1, '#6a5880'); R(g, 9, 27, 2, 1, '#7898e4');
        // 飘逸层叠白蕾丝裙摆
        R(g, 5, 27, 10, 2, '#eef2ff'); P(g, 6, 28, '#b8c4f0'); P(g, 13, 28, '#b8c4f0');
      } else if (chDir === 'up') {
        R(g, 6, 26, 8, 3, '#eef2ff');
      }
    } else if (species === 'maid') {
      const laceMap = { o: OUT, w: '#ffffff', g: '#dcd4e4' };
      drawRows(g, [
        '.....oooooooooo.....',
        '....owgwgwgwgwwo....',
        '...owwwwwwwwwwwwo...',
      ], laceMap, 0, 4);
      if (chDir === 'down') {
        R(g, 7, 20, 6, 1, '#241e2e'); P(g, 9, 20, '#ffd44c'); P(g, 10, 20, '#ffe888');
        R(g, 7, 21, 6, 2, '#ffffff'); P(g, 9, 22, '#241e2e'); P(g, 10, 22, '#241e2e');
        R(g, 8, 23, 4, 2, '#262030'); P(g, 9, 23, '#ffffff'); P(g, 10, 24, '#ffffff');
        R(g, 7, 25, 6, 4, '#ffffff'); R(g, 7, 25, 1, 4, '#dcd4e4'); R(g, 12, 25, 1, 4, '#dcd4e4');
      } else if (chDir === 'up') {
        R(g, 7, 24, 6, 2, '#ffffff'); R(g, 8, 26, 4, 2, '#e4dce8');
      }
    } else if (species === 'witch') {
      const hatMap = { o: OUT, p: '#3d3068', P: '#281e48', b: '#6e4ca8', g: '#ffd868', r: '#964ec8', l: '#5a4a8c' };
      if (chDir === 'side') {
        drawRows(g, [
          '........ooo.........',
          '.......oplpo........',
          '......opppppo.......',
          '.....oppppppgo......',
          '....opbbbbbbpo......',
          '..ooppppppppppo.....',
          '.oppppppppppppppo...',
          '..oooooooooooooo....',
        ], hatMap, 0, 0);
      } else {
        drawRows(g, [
          '.........oooo.......',
          '........oplppo......',
          '.......oppppppo.....',
          '......opppppppoo....',
          '.....opbbbbbbp.g....',
          '....opbbggrbbpo.....',
          '.ooopppppppppppooo..',
          'oppppppppppppppppppo',
          '.oooooooooooooooooo.',
        ], hatMap, 0, 0);
      }
      if (chDir === 'down') {
        R(g, 7, 20, 6, 1, '#ffe6d4'); P(g, 9, 20, '#ffd868'); P(g, 10, 20, '#ffe894');
        R(g, 8, 22, 4, 4, '#4c327c');
        P(g, 9, 23, '#ffd868'); P(g, 10, 24, '#ffd868'); P(g, 9, 25, '#ffd868');
        P(g, 7, 28, '#ffd868'); P(g, 12, 28, '#ffd868');
      }
    } else if (species === 'miko') {
      const bowMap = { o: OUT, r: '#d83448', R: '#a22034', l: '#ff7084', g: '#ffd454' };
      drawRows(g, [
        '.....ooo..ooo.......',
        '....orlroorlro......',
        '....orRrorrRro......',
        '....oorrrrrroo......',
      ], bowMap, 0, 3);
      P(g, 3, 9, '#d83448'); P(g, 3, 10, '#ffd454'); P(g, 3, 11, '#ffd454');
      P(g, 16, 9, '#d83448'); P(g, 16, 10, '#ffd454'); P(g, 16, 11, '#ffd454');
      if (chDir === 'down') {
        R(g, 13, 9, 2, 2, '#ffa4c2'); P(g, 14, 11, '#ffc4d8');
        R(g, 7, 21, 6, 4, '#fffaf6');
        P(g, 8, 21, '#d83448'); P(g, 11, 21, '#d83448'); P(g, 9, 22, '#d83448'); P(g, 10, 22, '#d83448');
        P(g, 9, 20, '#ffd450'); P(g, 10, 20, '#ffe888');
        R(g, 5, 22, 2, 4, '#fffaf6'); P(g, 5, 24, '#d83448');
        R(g, 13, 22, 2, 4, '#fffaf6'); P(g, 14, 24, '#d83448');
        R(g, 6, 25, 8, 2, '#d83448'); P(g, 9, 25, '#ff788a'); P(g, 10, 25, '#ff788a');
      }
    } else if (species === 'madoka_uni') {
      // 鹿目圆 · 见泷原中学制服：双马尾细红蝴蝶结 + 奶油西装黑边领口 + 绯红大领结 + 格纹裙
      const rib = { o: OUT, r: '#b63448', l: '#e85e74' };
      if (chDir === 'side') {
        drawRows(g, ['......oo............', '.....orlo...........', '......oo............'], rib, 0, 7);
      } else {
        drawRows(g, ['..oo..........oo....', '.orlo........orlo...', '..oo..........oo....'], rib, 0, 7);
      }
      if (chDir === 'down') {
        // 见泷原立领黑边 + 绯红蝴蝶结
        R(g, 7, 20, 6, 1, '#3a2c38'); R(g, 8, 20, 4, 1, '#fbf4e4');
        R(g, 7, 21, 6, 2, '#a83244'); P(g, 9, 21, '#df5c70'); P(g, 10, 21, '#df5c70');
        P(g, 8, 23, '#a83244'); P(g, 11, 23, '#a83244');
        // 格纹百褶裙高光格
        P(g, 7, 26, '#c8c0cc'); P(g, 10, 26, '#c8c0cc'); P(g, 12, 26, '#c8c0cc');
        P(g, 8, 28, '#a49ca8'); P(g, 11, 28, '#a49ca8');
      } else if (chDir === 'up') {
        R(g, 8, 20, 4, 1, '#fbf4e4'); R(g, 8, 24, 4, 1, '#ded2be');
        P(g, 7, 26, '#c8c0cc'); P(g, 10, 26, '#c8c0cc'); P(g, 12, 26, '#c8c0cc');
      }
    } else if (species === 'madoka_mg') {
      // 鹿目圆 · 魔法少女装：大粉翼双发结 + 红项圈粉灵魂宝石 + 蓬松奶油粉金蕾丝蓬蓬裙 + 红玛丽珍鞋
      const bow = { o: OUT, p: '#f2588c', l: '#ffa8c8', d: '#b82e5c' };
      if (chDir === 'side') {
        drawRows(g, ['.....ooo............', '....oplpo...........', '....opdpo...........', '.....ooo............'], bow, 0, 6);
      } else {
        drawRows(g, ['.ooo..........ooo...', 'oplpo........oplpo..', 'opdpo........opdpo..', '.ooo..........ooo...'], bow, 0, 6);
      }
      if (chDir === 'down') {
        // 绯红丝带项圈 + 胸口水滴形粉色灵魂宝石（微光！）
        R(g, 7, 20, 6, 1, '#b82848'); P(g, 9, 21, '#ff70a6'); P(g, 10, 21, '#ffd8ec');
        // 奶油束腰与双排小纽扣 + 泡泡白袖
        R(g, 8, 22, 4, 3, '#fff6d8'); P(g, 9, 22, '#e890ac'); P(g, 10, 23, '#e890ac');
        R(g, 5, 21, 2, 2, '#ffffff'); R(g, 13, 21, 2, 2, '#ffffff');
        // 标志性层叠樱粉荷叶花边大裙摆
        R(g, 5, 25, 10, 2, '#ff9ec0'); P(g, 6, 25, '#ffe0ec'); P(g, 13, 25, '#ffe0ec');
        R(g, 4, 27, 12, 1, '#ffffff'); P(g, 6, 27, '#ff7aa8'); P(g, 10, 27, '#ff7aa8'); P(g, 13, 27, '#ff7aa8');
        R(g, 5, 28, 10, 1, '#fff2f8');
      } else if (chDir === 'up') {
        R(g, 8, 20, 4, 2, '#c82e52'); P(g, 9, 22, '#ff78a8'); P(g, 10, 22, '#ff78a8');
        R(g, 5, 25, 10, 2, '#ff9ec0'); R(g, 4, 27, 12, 1, '#ffffff'); R(g, 5, 28, 10, 1, '#fff2f8');
      } else {
        R(g, 6, 25, 8, 2, '#ff9ec0'); R(g, 5, 27, 10, 1, '#ffffff');
      }
    } else if (species === 'homura_uni') {
      // 晓美焰 · 见泷原中学制服：黑发箍 + 黑直长发 + 奶油校服红领结 + 格纹裙 + 炭黑丝袜
      if (chDir === 'side') {
        R(g, 6, 8, 7, 1, '#1a1622'); P(g, 10, 8, '#585068');
      } else {
        R(g, 5, 8, 10, 1, '#1a1622'); P(g, 12, 8, '#5a526a');
      }
      if (chDir === 'down') {
        R(g, 7, 20, 6, 1, '#3a2c38'); R(g, 8, 20, 4, 1, '#fbf4e4');
        R(g, 7, 21, 6, 2, '#a83244'); P(g, 9, 21, '#df5c70'); P(g, 10, 21, '#df5c70');
        P(g, 8, 23, '#a83244'); P(g, 11, 23, '#a83244');
        P(g, 7, 26, '#c8c0cc'); P(g, 10, 26, '#c8c0cc'); P(g, 12, 26, '#c8c0cc');
      }
    } else if (species === 'homura_mg') {
      // 晓美焰 · 魔法少女装：黑发箍 + 淡紫灰披肩领 + 白色收腰制服黑袖口 + 紫裙白边 + 黑丝 + 左腕「时之盾」
      if (chDir === 'side') {
        R(g, 6, 8, 7, 1, '#1a1622'); P(g, 10, 8, '#585068');
        // 左腕银紫圆形时之盾（含金色流沙微光！）
        R(g, 11, 22, 3, 4, '#5a5078'); R(g, 12, 23, 2, 2, '#d8d0f0'); P(g, 12, 23, '#ffe088');
      } else {
        R(g, 5, 8, 10, 1, '#1a1622'); P(g, 12, 8, '#5a526a');
      }
      if (chDir === 'down') {
        // 薰衣草灰披肩 + 十字黑丝带
        R(g, 6, 20, 8, 2, '#8a82a2'); P(g, 9, 20, '#2a2236'); P(g, 10, 20, '#2a2236');
        P(g, 9, 21, '#342a44'); P(g, 10, 22, '#342a44');
        // 白色立裁上衣 + 黑袖口 + 左臂银紫时之盾
        R(g, 8, 22, 4, 3, '#fcfaff');
        R(g, 5, 23, 2, 2, '#2a2236');
        R(g, 13, 22, 3, 3, '#584e76'); R(g, 14, 23, 2, 2, '#dcd4f4'); P(g, 14, 23, '#ffe088');
        // 紫灰褶裙 + 白色花边衬裙
        R(g, 6, 26, 8, 2, '#70668a'); R(g, 6, 28, 8, 1, '#f4f0ff');
      } else if (chDir === 'up') {
        R(g, 6, 20, 8, 2, '#8a82a2'); R(g, 8, 24, 4, 1, '#3a324a');
        R(g, 6, 26, 8, 2, '#70668a'); R(g, 6, 28, 8, 1, '#f4f0ff');
      }
    }

    c.ax = 10; c.ay = 33;
    return c;
  };

  const down = [mkFrame('down', 0, false), mkFrame('down', 1, false), mkFrame('down', 2, false)];
  const downBlink = mkFrame('down', 0, true);
  const up = [mkFrame('up', 0, false), mkFrame('up', 1, false), mkFrame('up', 2, false)];
  const right = [mkFrame('right', 0, false), mkFrame('right', 1, false), mkFrame('right', 2, false)];
  const left = right.map(f => { const fl = flipped(f); fl.ax = 10; fl.ay = 33; return fl; });
  return {
    down, downBlink, up, left, right,
    idle: down[0], blink: downBlink,
  };
};

// ------------------- 新增作物 & 鲜花贴图 -------------------
ArtExtra.addCrops = function () {
  const baseSeed = Art.crops.strawberry[0];
  const baseSprout = Art.crops.strawberry[1];
  const baseYoung = Art.crops.strawberry[2];
  const mkMature = (fn, h = 16) => {
    const c = U.canvas(16, h), g = c.ctx;
    fn(g);
    return outlined(c, '#2f4a2a');
  };
  const leafBase = g => {
    ellFill(g, 8, 12, 5, 3, '#5aa84a');
    ellFill(g, 5, 11, 3, 2, '#78c45a');
    ellFill(g, 11, 11, 3, 2, '#78c45a');
  };
  // 白萝卜
  Art.crops.turnip = [baseSeed, baseSprout, baseYoung, mkMature(g => {
    leafBase(g);
    ellFill(g, 8, 12, 4.5, 3.5, '#f6f0fa');
    ellFill(g, 8, 10, 4, 2, '#d4b4ea');
    P(g, 6, 11, '#ffffff');
  })];
  // 西瓜
  Art.crops.melon = [baseSeed, baseSprout, baseYoung, mkMature(g => {
    ellFill(g, 8, 11, 6, 4.5, '#469c56');
    for (let x = 4; x <= 12; x += 3) R(g, x, 7, 1, 8, '#2b6a3a');
    P(g, 5, 9, '#88df92'); P(g, 6, 8, '#88df92');
    R(g, 7, 5, 2, 2, '#5aa84a');
  })];
  // 红薯
  Art.crops.sweet_potato = [baseSeed, baseSprout, baseYoung, mkMature(g => {
    leafBase(g);
    ellFill(g, 7, 12, 4.5, 2.5, '#c4587e');
    ellFill(g, 10, 13, 3.5, 2, '#a84268');
    P(g, 6, 11, '#eb8aae');
  })];
  // 郁金香
  Art.crops.tulip = [baseSeed, baseSprout, baseYoung, mkMature(g => {
    R(g, 7, 8, 2, 7, '#5aa84a'); ellFill(g, 5, 12, 2.5, 1.5, '#78c45a'); ellFill(g, 11, 12, 2.5, 1.5, '#78c45a');
    R(g, 5, 3, 6, 5, '#ff729a'); P(g, 5, 2, '#ff98b6'); P(g, 8, 2, '#ff98b6'); P(g, 10, 2, '#ff98b6');
    R(g, 6, 4, 2, 3, '#ffc0d4');
  })];
  // 雏菊
  Art.crops.daisy = [baseSeed, baseSprout, baseYoung, mkMature(g => {
    leafBase(g);
    const fl = (cx, cy) => { P(g, cx - 2, cy, '#ffffff'); P(g, cx + 2, cy, '#ffffff'); P(g, cx, cy - 2, '#ffffff'); P(g, cx, cy + 2, '#ffffff'); P(g, cx - 1, cy - 1, '#ffffff'); P(g, cx + 1, cy - 1, '#ffffff'); P(g, cx - 1, cy + 1, '#ffffff'); P(g, cx + 1, cy + 1, '#ffffff'); ellFill(g, cx, cy, 1.2, 1.2, '#ffd23f'); };
    fl(5, 7); fl(11, 8); fl(8, 5);
  })];
  // 粉玫瑰
  Art.crops.rose = [baseSeed, baseSprout, baseYoung, mkMature(g => {
    leafBase(g);
    const r = (cx, cy) => { ellFill(g, cx, cy, 2.5, 2.2, '#e84a78'); ellFill(g, cx, cy - 0.5, 1.5, 1.2, '#ff8fb0'); P(g, cx, cy - 1, '#ffd6e4'); };
    r(5, 8); r(11, 9); r(8, 5);
  })];
  // 薰衣草
  Art.crops.lavender = [baseSeed, baseSprout, baseYoung, mkMature(g => {
    for (const sx of [4, 8, 12]) {
      R(g, sx, 8, 1, 7, '#5aa84a');
      for (let y = 2; y <= 8; y += 2) { R(g, sx - 1, y, 3, 2, y < 5 ? '#c6a4ff' : '#9668e6'); P(g, sx, y, '#ebd8ff'); }
    }
  })];
  // 蓝绣球
  Art.crops.hydrangea = [baseSeed, baseSprout, baseYoung, mkMature(g => {
    leafBase(g);
    ellFill(g, 8, 7, 5, 4, '#5fa2f0');
    for (const [x, y] of [[5, 6], [8, 5], [11, 6], [6, 9], [10, 8], [8, 7]]) { R(g, x, y, 2, 2, '#8ec8ff'); P(g, x, y, '#dff2ff'); }
  })];
  // 雪莲花
  Art.crops.snowdrop = [baseSeed, baseSprout, baseYoung, mkMature(g => {
    ellFill(g, 8, 12, 5, 2.5, '#5ca898');
    ellFill(g, 8, 7, 4.5, 3.5, '#b8eeff');
    ellFill(g, 8, 6, 3, 2.5, '#e8fbff');
    P(g, 8, 6, '#ffe680'); P(g, 6, 5, '#ffffff'); P(g, 10, 5, '#ffffff');
  })];
};

// ------------------- 扩展图标 & 分级工具图标 -------------------
ArtExtra.makeIcon = function (kind, color) {
  const c = U.canvas(14, 14), g = c.ctx;
  const col = color || '#b8bccc';
  const hi = U.mix(col, '#ffffff', 0.45), lo = U.mix(col, '#3b2a3a', 0.3);
  switch (kind) {
    case 'hoe':
      for (let i = 0; i < 10; i++) { P(g, 2 + i, 12 - i, '#c98c55'); P(g, 3 + i, 12 - i, '#8a5a3c'); }
      R(g, 8, 1, 6, 3, col); R(g, 8, 1, 6, 1, hi); R(g, 11, 3, 3, 3, lo);
      break;
    case 'can': {
      const body = color ? col : '#7fb8e8', bHi = color ? hi : '#c4e2ff', bLo = color ? lo : '#5a8ac4';
      R(g, 2, 5, 8, 7, body); R(g, 3, 6, 2, 4, bHi); R(g, 8, 6, 2, 6, bLo);
      R(g, 3, 4, 6, 1, bLo);
      P(g, 4, 2, bLo); P(g, 5, 1, bLo); P(g, 6, 1, bLo); P(g, 7, 1, bLo); P(g, 8, 2, bLo); P(g, 8, 3, bLo); P(g, 4, 3, bLo);
      for (let i = 0; i < 3; i++) P(g, 10 + i, 8 - i, bLo);
      R(g, 12, 3, 2, 3, body);
      break;
    }
    case 'axe':
      for (let i = 0; i < 10; i++) { P(g, 2 + i, 12 - i, '#c98c55'); P(g, 3 + i, 12 - i, '#8a5a3c'); }
      R(g, 6, 1, 6, 5, col); R(g, 6, 1, 6, 1, hi); R(g, 5, 2, 2, 4, hi); R(g, 10, 4, 2, 3, lo);
      break;
    case 'pickaxe':
      for (let i = 0; i < 10; i++) { P(g, 2 + i, 12 - i, '#c98c55'); P(g, 3 + i, 12 - i, '#8a5a3c'); }
      R(g, 5, 1, 7, 2, col); R(g, 5, 1, 7, 1, hi);
      R(g, 11, 2, 2, 6, col); R(g, 12, 3, 1, 5, lo);
      P(g, 4, 2, hi); P(g, 11, 8, lo);
      break;
    case 'rod':
      for (let i = 0; i < 11; i++) P(g, 1 + i, 12 - i, i < 4 ? (color ? lo : '#6b432d') : (color ? col : '#c98c55'));
      R(g, 3, 9, 2, 2, hi);
      for (let i = 0; i < 6; i++) P(g, 12, 2 + i, '#e8f4ff');
      P(g, 12, 8, '#ff5a6a'); P(g, 12, 9, '#ffffff');
      break;
    case 'wood':
      R(g, 2, 5, 10, 5, '#b87a4a'); R(g, 2, 5, 10, 1, '#dc9e6c'); R(g, 2, 9, 10, 1, '#7c4c2e');
      R(g, 10, 6, 2, 3, '#f0cca0'); P(g, 5, 7, '#8c5a38'); P(g, 8, 8, '#8c5a38');
      break;
    case 'hardwood':
      R(g, 2, 4, 10, 6, '#7a4532'); R(g, 2, 4, 10, 1, '#a8644a'); R(g, 2, 9, 10, 1, '#522c20');
      R(g, 10, 5, 2, 4, '#d49a74'); P(g, 6, 6, '#5a3224');
      break;
    case 'stone':
      ellFill(g, 7, 8, 5, 4, '#8d8294'); ellFill(g, 6, 6.5, 3, 2, '#bcb2c2'); R(g, 5, 10, 6, 1, '#685e70');
      break;
    case 'copper_ore': case 'iron_ore': case 'gold_ore': {
      const p = { copper_ore: ['#e6884c', '#ffbe8a'], iron_ore: ['#a8c0d8', '#eef8ff'], gold_ore: ['#f4be38', '#fff4a0'] }[kind];
      ellFill(g, 7, 8, 5, 4, '#6e6478');
      R(g, 4, 5, 3, 3, p[0]); P(g, 4, 5, p[1]);
      R(g, 8, 7, 3, 3, p[0]); P(g, 8, 7, p[1]);
      R(g, 5, 9, 2, 2, p[0]);
      break;
    }
    case 'crystal':
      R(g, 5, 2, 4, 10, '#be84ff'); R(g, 6, 1, 2, 2, '#f0dcff'); R(g, 5, 2, 1, 9, '#f0dcff');
      R(g, 2, 6, 3, 6, '#9662e8'); R(g, 9, 5, 3, 7, '#86c4ff'); P(g, 7, 3, '#ffffff');
      break;
    case 'fertilizer':
      ellFill(g, 7, 8.5, 5, 4, '#7ac798'); R(g, 4, 3, 6, 2, '#5aa878');
      P(g, 6, 7, '#fff280'); P(g, 8, 9, '#fff280'); P(g, 9, 7, '#ffffff'); P(g, 5, 10, '#ffffff');
      break;
    case 'coin':
      ellFill(g, 7, 7, 5, 5, '#f2b830'); ellFill(g, 6.5, 6.5, 3.5, 3.5, '#ffe270'); P(g, 5, 5, '#ffffff');
      break;
    case 'turnip':
      ellFill(g, 7, 8.5, 4.5, 3.8, '#f6f0fa'); ellFill(g, 7, 6.5, 4, 2, '#d4b4ea'); R(g, 6, 2, 2, 3, '#5aa84a'); P(g, 5, 2, '#8fd46a');
      break;
    case 'melon':
      ellFill(g, 7, 7.5, 5.5, 4.8, '#469c56'); R(g, 4, 4, 1, 7, '#2b6a3a'); R(g, 7, 3, 1, 9, '#2b6a3a'); R(g, 10, 4, 1, 7, '#2b6a3a'); P(g, 5, 6, '#92e69c');
      break;
    case 'sweet_potato':
      ellFill(g, 7, 7.5, 5.5, 3.5, '#c4587e'); P(g, 5, 6, '#f094b4'); P(g, 9, 8, '#963a5c');
      break;
    case 'tulip':
      R(g, 6, 7, 2, 6, '#5aa84a'); R(g, 4, 2, 6, 5, '#ff729a'); P(g, 4, 1, '#ff98b6'); P(g, 7, 1, '#ff98b6'); P(g, 9, 1, '#ff98b6'); R(g, 5, 3, 2, 3, '#ffc8da');
      break;
    case 'daisy':
      R(g, 6, 8, 2, 5, '#5aa84a');
      ellFill(g, 7, 5, 4, 4, '#ffffff'); ellFill(g, 7, 5, 2, 2, '#ffd23f');
      break;
    case 'rose':
      R(g, 6, 8, 2, 5, '#5aa84a'); P(g, 4, 10, '#78c45a'); P(g, 9, 10, '#78c45a');
      ellFill(g, 7, 5, 4, 3.5, '#e84a78'); ellFill(g, 6.5, 4.5, 2.5, 2, '#ff8fb0'); P(g, 6, 4, '#ffd6e4');
      break;
    case 'lavender':
      R(g, 6, 7, 2, 6, '#5aa84a');
      for (let y = 2; y <= 8; y += 2) { R(g, 5, y, 4, 2, y < 5 ? '#c6a4ff' : '#9668e6'); P(g, 6, y, '#f0e2ff'); }
      break;
    case 'hydrangea':
      R(g, 6, 9, 2, 4, '#5aa84a');
      ellFill(g, 7, 6, 4.8, 4, '#5fa2f0'); P(g, 5, 5, '#c8e8ff'); P(g, 8, 4, '#dff4ff'); P(g, 9, 7, '#a8d8ff');
      break;
    case 'snowdrop':
      R(g, 6, 9, 2, 4, '#5ca898');
      ellFill(g, 7, 6, 4.5, 3.8, '#b8eeff'); ellFill(g, 7, 5.5, 2.5, 2, '#ffffff'); P(g, 7, 6, '#ffe680');
      break;
    case 'love_latte':
      R(g, 3, 5, 7, 7, '#fff6f0'); R(g, 4, 6, 5, 4, '#c6885c'); P(g, 5, 7, '#ff7ca0'); P(g, 7, 7, '#ff7ca0'); P(g, 6, 8, '#ff7ca0');
      R(g, 10, 6, 2, 4, '#fff6f0'); R(g, 2, 12, 9, 1, '#e8d6cc');
      break;
    case 'berry_parfait':
      R(g, 5, 11, 4, 2, '#b8d8ee'); R(g, 4, 6, 6, 5, '#fff4f8'); R(g, 4, 8, 6, 2, '#ff8eb0');
      ellFill(g, 7, 5, 3.5, 2.5, '#ffffff'); R(g, 6, 2, 2, 3, '#e84264'); P(g, 6, 2, '#ff98b0');
      break;
    case 'star_elixir':
      R(g, 6, 2, 2, 3, '#c89848'); ellFill(g, 7, 9, 4.5, 4, '#ff88c8'); ellFill(g, 7, 8, 3.5, 2.5, '#ffd488');
      P(g, 5, 8, '#ffffff'); P(g, 9, 6, '#ffe888');
      break;
    case 'sun_charm':
      R(g, 4, 2, 6, 10, '#fff2cc'); R(g, 5, 3, 4, 8, '#ffd452'); ellFill(g, 7, 7, 2.2, 2.2, '#ff8238'); P(g, 7, 2, '#e24c58');
      break;
    case 'rain_charm':
      R(g, 4, 2, 6, 10, '#dff4ff'); R(g, 5, 3, 4, 8, '#74b8f0'); P(g, 7, 6, '#ffffff'); P(g, 6, 8, '#ffffff'); P(g, 7, 2, '#5a6ad8');
      break;
    case 'omikuji_charm':
      R(g, 4, 2, 6, 10, '#f45c7a'); R(g, 5, 3, 4, 8, '#ffd8e4'); R(g, 6, 5, 2, 4, '#e24064'); R(g, 6, 1, 2, 2, '#ffd452');
      break;
    case 'madoka_ribbon':
      // 褪色的樱粉红丝带（居中蝴蝶结 + 飘扬的双缎带尾 + 微弱粉色星点）
      R(g, 2, 4, 4, 4, '#e8688c'); R(g, 8, 4, 4, 4, '#e8688c');
      R(g, 3, 5, 2, 2, '#ffb8ce'); R(g, 9, 5, 2, 2, '#ffb8ce');
      R(g, 6, 5, 2, 2, '#b83258'); P(g, 6, 5, '#ffd8e6');
      R(g, 4, 8, 2, 4, '#d85078'); R(g, 8, 8, 2, 4, '#d85078');
      P(g, 3, 11, '#b83258'); P(g, 10, 11, '#b83258');
      P(g, 7, 2, '#ffe8f4');
      break;
    case 'star_pearl':
      ellFill(g, 7, 7, 5, 5, '#d8c4f4'); ellFill(g, 6.5, 6.5, 4, 4, '#f8ecff');
      ellFill(g, 5.5, 5, 2, 1.8, '#ffffff'); P(g, 9, 9, '#a6d8ff'); P(g, 11, 3, '#ffe880');
      break;
    case 'mermaid_tear':
      R(g, 6, 2, 2, 2, '#a6f0ff'); R(g, 5, 4, 4, 2, '#62d4ff');
      ellFill(g, 7, 9, 4.5, 4, '#3ea8f4'); ellFill(g, 6.5, 8.5, 2.8, 2.5, '#8ee8ff'); P(g, 5, 7, '#ffffff');
      break;
    case 'ancient_coin':
      ellFill(g, 7, 7, 5.2, 5.2, '#d89a28'); ellFill(g, 7, 7, 4, 4, '#ffd454');
      P(g, 7, 4, '#fff8c8'); P(g, 7, 10, '#fff8c8'); P(g, 4, 7, '#fff8c8'); P(g, 10, 7, '#fff8c8'); P(g, 7, 7, '#b46c18');
      break;
    case 'pink_coral':
      R(g, 6, 8, 2, 5, '#e8587c'); R(g, 4, 4, 2, 5, '#ff7a9c'); R(g, 8, 3, 2, 6, '#ff7a9c');
      R(g, 2, 6, 2, 3, '#ff9eb8'); R(g, 10, 5, 2, 3, '#ff9eb8'); P(g, 8, 3, '#ffd4e2'); P(g, 4, 4, '#ffd4e2');
      break;
    case 'silver_compass':
      R(g, 6, 1, 2, 2, '#e4eaf4'); ellFill(g, 7, 8, 5, 5, '#9cb0c8'); ellFill(g, 7, 8, 3.8, 3.8, '#eef6ff');
      P(g, 7, 6, '#e8485c'); P(g, 7, 7, '#e8485c'); P(g, 7, 9, '#3a62b4'); P(g, 7, 10, '#3a62b4'); P(g, 7, 8, '#ffd452');
      break;
    case 'ghost_lantern':
      R(g, 5, 1, 4, 2, '#6c5a86'); ellFill(g, 7, 7, 4.5, 4.2, '#86dcff'); ellFill(g, 7, 7, 2.8, 2.8, '#e8fbff');
      P(g, 6, 7, '#5882c8'); P(g, 8, 7, '#5882c8'); R(g, 5, 11, 4, 1, '#6c5a86'); R(g, 6, 12, 2, 2, '#7898e8');
      break;
    case 'moonstone':
      ellFill(g, 7, 7.5, 5, 4.5, '#7e8ce8'); ellFill(g, 7, 7, 3.8, 3.4, '#c4dcff');
      P(g, 5, 6, '#ffffff'); P(g, 6, 5, '#ffffff'); P(g, 5, 7, '#ffffff'); P(g, 9, 8, '#6270cc');
      break;
    case 'chest':
      R(g, 2, 4, 10, 8, '#9a5832'); R(g, 2, 4, 10, 3, '#c87a44');
      R(g, 2, 7, 10, 1, '#ffd24c'); R(g, 4, 4, 1, 8, '#ffd24c'); R(g, 9, 4, 1, 8, '#ffd24c');
      R(g, 6, 6, 2, 3, '#ffe888'); P(g, 7, 7, '#8a4c18');
      break;
  }
  return outlined(c);
};

// ------------------- 全新户外趣味互动场景小物件（绘马风铃架 / 漂流瓶 / 海滩星空篝火） -------------------
ArtExtra.makeEmaRack = function () {
  const W = 40, H = 40, c = U.canvas(W, H), g = c.ctx;
  // 朱红祈愿木架顶檐
  R(g, 2, 4, 36, 4, '#c83e50'); R(g, 4, 2, 32, 2, '#e25668'); R(g, 2, 8, 36, 1, '#8c2434');
  // 左右立柱与横木
  R(g, 5, 9, 3, 29, '#c83e50'); R(g, 6, 9, 1, 29, '#ea6678');
  R(g, 32, 9, 3, 29, '#c83e50'); R(g, 33, 9, 1, 29, '#ea6678');
  R(g, 8, 15, 24, 2, '#a86b3d'); R(g, 8, 25, 24, 2, '#a86b3d');
  // 悬挂的小木绘马牌（两排共 8 块，带红绳！）
  const cols = ['#f6dfaa', '#fce8be', '#f2cf94', '#fff0ca'];
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 4; i++) {
      const ex = 10 + i * 5 + (row ? 1 : 0), ey = row === 0 ? 17 : 27;
      P(g, ex + 1, ey - 1, '#e84862');
      R(g, ex, ey, 4, 5, cols[(i + row) % 4]);
      P(g, ex + 1, ey + 2, '#d85068'); P(g, ex + 2, ey + 3, '#8a5a3c');
    }
  }
  // 两侧悬挂的小玻璃风铃与樱粉纸笺
  for (const fx of [3, 35]) {
    R(g, fx, 9, 2, 2, '#a8e6ff'); P(g, fx, 9, '#ffffff');
    R(g, fx, 11, 2, 5, '#ff9ec2'); P(g, fx, 13, '#ffe4ee');
  }
  const o = outlined(c);
  o.ax = 21; o.ay = 39;
  return o;
};


ArtExtra.makeDriftBottle = function () {
  const W = 18, H = 14, c = U.canvas(W, H), g = c.ctx;
  // 海沙微影
  ellFill(g, 9, 11, 7, 2, 'rgba(90,65,45,0.28)');
  // 斜卧的浅蓝透明玻璃漂流瓶 + 软木塞 + 里面卷着的粉色情书！
  R(g, 3, 6, 9, 5, '#8ee0f6'); R(g, 4, 5, 7, 1, '#c8f6ff'); R(g, 4, 10, 7, 1, '#58a8cc');
  R(g, 5, 7, 5, 3, '#fff4dc'); P(g, 7, 8, '#ff6890'); // 情书红蜡印
  R(g, 12, 7, 3, 3, '#8ee0f6'); R(g, 14, 7, 2, 3, '#b87a48'); // 瓶口与木塞
  P(g, 5, 6, '#ffffff'); P(g, 8, 6, '#ffffff'); P(g, 3, 4, '#fff8aa'); // 闪光
  const o = outlined(c);
  o.ax = 10; o.ay = 12;
  return o;
};


ArtExtra.makeBeachCampfire = function (lit) {
  const W = 28, H = 24, c = U.canvas(W, H), g = c.ctx;
  // 石块围圈
  const stones = [[5, 16], [10, 19], [16, 19], [21, 16], [7, 12], [19, 12], [13, 11]];
  for (const [sx, sy] of stones) {
    ellFill(g, sx, sy, 3.2, 2.2, '#7d7384');
    ellFill(g, sx - 0.5, sy - 0.5, 1.8, 1.1, '#aba2b2');
  }
  // 交叉原木
  for (let i = 0; i < 10; i++) {
    R(g, 8 + i, 12 + Math.floor(i * 0.45), 2, 2, '#7c4c2e');
    R(g, 18 - i, 12 + Math.floor(i * 0.45), 2, 2, '#9a623c');
  }
  if (lit) {
    ellFill(g, 14, 12, 5.5, 4.5, '#ff7228');
    ellFill(g, 14, 10, 4, 4.5, '#ffb834');
    ellFill(g, 14, 11, 2.2, 2.6, '#fff4a8');
    P(g, 13, 5, '#ffd452'); P(g, 15, 4, '#ff8e38');
  } else {
    R(g, 11, 14, 6, 2, '#4a3d46');
  }
  const o = outlined(c);
  o.ax = 15; o.ay = 20;
  return o;
};

// ------------------- 东方幻想乡风小景物（石灯笼 / 手水舍 / 魔法发光大蘑菇 / 星辉符文石） -------------------
ArtExtra.makeStoneLantern = function (cyan) {
  const W = 18, H = 30, c = U.canvas(W, H), g = c.ctx;
  // 底座与石柱
  R(g, 3, 25, 12, 4, '#888092'); R(g, 5, 23, 8, 2, '#a8a0b2');
  R(g, 7, 14, 4, 10, '#968ea0'); R(g, 7, 14, 1, 10, '#bcb4c6');
  // 火袋（暖黄 / 幽蓝）
  R(g, 4, 8, 10, 6, '#7a7286');
  R(g, 6, 9, 6, 4, cyan ? '#92ecff' : '#ffe48a');
  P(g, 8, 10, '#ffffff'); P(g, 9, 10, '#ffffff');
  // 笠顶与宝珠
  R(g, 2, 6, 14, 2, '#9c94a6'); R(g, 4, 4, 10, 2, '#b4acb8'); R(g, 7, 2, 4, 2, '#888092');
  // 苔藓点缀
  P(g, 4, 26, '#589854'); P(g, 12, 6, '#589854');
  const o = outlined(c);
  o.ax = 10; o.ay = 29;
  return o;
};

ArtExtra.makeWaterBasin = function () {
  const W = 28, H = 26, c = U.canvas(W, H), g = c.ctx;
  // 小木檐亭架
  R(g, 2, 2, 24, 3, '#8a5436'); R(g, 4, 1, 20, 2, '#b87c4e');
  R(g, 4, 5, 2, 18, '#8a5436'); R(g, 22, 5, 2, 18, '#8a5436');
  // 青石水钵与清泉
  R(g, 7, 14, 14, 9, '#888292'); R(g, 8, 13, 12, 2, '#b2acb8');
  R(g, 9, 14, 10, 3, '#68c8ee'); P(g, 11, 14, '#e6fbff');
  // 翠竹引水管与小水柱 + 竹勺
  R(g, 17, 10, 6, 2, '#5ca85a'); R(g, 17, 12, 1, 3, '#c8f6ff');
  R(g, 9, 12, 7, 1, '#c89c58'); R(g, 14, 11, 2, 2, '#e6c078');
  const o = outlined(c);
  o.ax = 15; o.ay = 25;
  return o;
};

ArtExtra.makeMagicShroom = function (pal) {
  const W = 24, H = 26, c = U.canvas(W, H), g = c.ctx;
  // 主大发光蘑菇 + 旁边一颗迷你小蘑菇（魔法森林风！）
  R(g, 9, 14, 6, 10, '#f4ecdc'); R(g, 9, 14, 2, 10, '#ffffff'); R(g, 13, 14, 2, 10, '#d2c2b4');
  ellFill(g, 12, 10, 9.5, 6, pal[0]);
  ellFill(g, 12, 9, 7.5, 4.5, pal[1]);
  // 发光斑点
  R(g, 7, 8, 2, 2, pal[2]); R(g, 13, 6, 3, 2, pal[2]); R(g, 16, 10, 2, 2, pal[2]); P(g, 10, 11, pal[2]);
  // 小副蘑菇
  R(g, 4, 20, 3, 4, '#f4ecdc'); ellFill(g, 5.5, 19, 3.8, 2.5, pal[1]); P(g, 5, 18, pal[2]);
  const o = outlined(c, '#2d2040');
  o.ax = 13; o.ay = 25;
  return o;
};

ArtExtra.makeRuneStone = function () {
  const W = 22, H = 30, c = U.canvas(W, H), g = c.ctx;
  ellFill(g, 11, 25, 8, 3, '#645c76');
  R(g, 5, 8, 12, 18, '#746c88'); R(g, 7, 4, 8, 4, '#8e86a4'); R(g, 6, 8, 2, 16, '#9c94b4');
  // 发光魔力符文刻印
  P(g, 11, 9, '#b8f0ff'); R(g, 9, 11, 5, 1, '#98d8ff');
  P(g, 11, 12, '#d8b4ff'); P(g, 10, 14, '#98d8ff'); P(g, 12, 14, '#98d8ff');
  R(g, 9, 16, 5, 1, '#b8f0ff'); P(g, 11, 18, '#ffffff');
  // 根部苔藓
  R(g, 5, 24, 4, 2, '#4a8e58'); R(g, 14, 23, 3, 2, '#4a8e58');
  const o = outlined(c, '#241c34');
  o.ax = 12; o.ay = 28;
  return o;
};


Art.getToolIcon = function (toolId, tier = 0) {
  const key = toolId + '_' + tier;
  if (!ArtExtra.toolCache[key]) {
    const col = tier > 0 ? TIER_COLORS[tier] : null;
    ArtExtra.toolCache[key] = ArtExtra.makeIcon(toolId, col);
  }
  return ArtExtra.toolCache[key];
};

ArtExtra.init = function () {
  ArtExtra.addCrops();
  Art.ores = {
    copper: ArtExtra.makeOre('copper', 1),
    iron: ArtExtra.makeOre('iron', 2),
    gold: ArtExtra.makeOre('gold', 3),
    crystal: ArtExtra.makeOre('crystal', 4),
  };
  Art.archway = ArtExtra.makeArchway();
  Art.swing = ArtExtra.makeSwing();
  Art.wishingWell = ArtExtra.makeWishingWell();
  Art.windmill = ArtExtra.makeWindmill(false);
  Art.animalHouses = {
    bunny: ArtExtra.makeAnimalHouse('bunny', false),
    fox:   ArtExtra.makeAnimalHouse('fox', false),
    bear:  ArtExtra.makeAnimalHouse('bear', false),
    shiba: ArtExtra.makeAnimalHouse('shiba', false),
  };
  Art.mineEntrance = ArtExtra.makeMineEntrance(false);
  Art.lighthouse = ArtExtra.makeLighthouse(false);
  Art.beachUmbrella = ArtExtra.makeBeachUmbrella();
  Art.benchSouth = ArtExtra.makeBenchSouth();
  Art.benchEast = ArtExtra.makeBenchSide(true);
  Art.benchWest = ArtExtra.makeBenchSide(false);
  Art.crystalAltar = ArtExtra.makeCrystalAltar();
  Art.glowShrooms = [ArtExtra.makeGlowShroom('#62e2f8'), ArtExtra.makeGlowShroom('#c882ff'), ArtExtra.makeGlowShroom('#ff8ec0')];
  Art.stalls = {
    bunny: ArtExtra.makeStall('#ff9eb8', '#fff4f0', 'bunny'),
    bear:  ArtExtra.makeStall('#8a726a', '#c9a684', 'bear'),
    fox:   ArtExtra.makeStall('#7ac4a8', '#fff6e8', 'fox'),
    shiba: ArtExtra.makeStall('#74b4e8', '#fff6e8', 'shiba'),
  };
  Art.npcs = {
    bunny: ArtExtra.makeNPC('bunny'),
    bear:  ArtExtra.makeNPC('bear'),
    fox:   ArtExtra.makeNPC('fox'),
    shiba: ArtExtra.makeNPC('shiba'),
    maid:  ArtExtra.makeNPC('maid'),
    witch: ArtExtra.makeNPC('witch'),
    miko:  ArtExtra.makeNPC('miko'),
    ghost: ArtExtra.makeNPC('ghost'),
    madoka_uni: ArtExtra.makeNPC('madoka_uni'),
    madoka_mg:  ArtExtra.makeNPC('madoka_mg'),
    homura_uni: ArtExtra.makeNPC('homura_uni'),
    homura_mg:  ArtExtra.makeNPC('homura_mg'),
  };
  Art.emaRack = ArtExtra.makeEmaRack();
  Art.driftBottle = ArtExtra.makeDriftBottle();
  Art.beachCampfireLit = ArtExtra.makeBeachCampfire(true);
  Art.beachCampfireOff = ArtExtra.makeBeachCampfire(false);
  Art.stoneLanternWarm = ArtExtra.makeStoneLantern(false);
  Art.stoneLanternCyan = ArtExtra.makeStoneLantern(true);
  Art.waterBasin = ArtExtra.makeWaterBasin();
  Art.magicShrooms = [
    ArtExtra.makeMagicShroom(['#7c4ce0', '#b480ff', '#fff0ff']),
    ArtExtra.makeMagicShroom(['#2e98c8', '#68dcf8', '#e8ffff']),
    ArtExtra.makeMagicShroom(['#d64c82', '#ff8cb4', '#fff0f6']),
  ];
  Art.runeStone = ArtExtra.makeRuneStone();
  // 补齐新图标
  for (const k of ['axe', 'pickaxe', 'wood', 'hardwood', 'stone', 'copper_ore', 'iron_ore', 'gold_ore', 'crystal', 'fertilizer', 'coin',
    'turnip', 'melon', 'sweet_potato', 'tulip', 'daisy', 'rose', 'lavender', 'hydrangea', 'snowdrop',
    'love_latte', 'berry_parfait', 'star_elixir', 'sun_charm', 'rain_charm', 'omikuji_charm', 'madoka_ribbon',
    'star_pearl', 'mermaid_tear', 'ancient_coin', 'pink_coral', 'silver_compass', 'ghost_lantern', 'moonstone', 'chest']) {
    Art.icons[k] = ArtExtra.makeIcon(k);
  }
  for (const k in CROPS) {
    if (!Art.icons['seed_' + k]) Art.icons['seed_' + k] = Art.makeIcon('seed', CROPS[k].color);
  }
  for (const f of FISH) {
    if (!Art.icons[f.id]) Art.icons[f.id] = f.icon ? Art.icons[f.icon] : Art.makeIcon('fish', f.color);
  }
};
