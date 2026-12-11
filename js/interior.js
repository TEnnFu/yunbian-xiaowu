'use strict';
// =====================================================
//  室内：房间烘焙 / 家具像素画 / 动态装饰（窗户、照片墙）
// =====================================================
const Interior = { art: {} };

Interior.bakeRoom = function (TW, TH) {
  const W = TW * TILE, H = TH * TILE;
  const c = U.canvas(W, H), g = c.ctx;
  R(g, 0, 0, W, H, '#2a2030');
  // 地板（加入木结、深接缝、与参考图 2 一致的四周深度墙角环境光遮蔽！）
  const rnd = U.rng(77);
  const planks = ['#d69c60', '#cb9156', '#dda66b', '#c48a50'];
  for (let y = 48; y < H - 16; y += 6) {
    let x = 16 - Math.floor(rnd() * 30);
    while (x < W - 16) {
      const len = 20 + Math.floor(rnd() * 26);
      const col = planks[Math.floor(rnd() * 4)];
      const sx = Math.max(16, x), sw = Math.min(len, W - 16 - sx);
      if (sw > 0) {
        R(g, sx, y, sw, 6, col);
        R(g, sx, y, sw, 1, U.mix(col, '#fff2d8', 0.22));
        if (x + len < W - 16) R(g, x + len - 1, y, 1, 6, '#966238');
        if (rnd() < 0.42 && sw > 12) R(g, sx + 4 + Math.floor(rnd() * (sw - 10)), y + 3, 4, 1, '#a87242');
        if (rnd() < 0.22 && sw > 14) P(g, sx + 6 + Math.floor(rnd() * (sw - 12)), y + 2, '#865430');
      }
      x += len;
    }
    R(g, 16, y + 5, W - 32, 1, '#a67242');
  }
  // 墙面（温柔樱粉底纹 + 上檐石膏顶线 + 微砖影纹理！）
  R(g, 16, 0, W - 32, 48, '#f6e2e6');
  for (let x = 16; x < W - 16; x += 10) {
    R(g, x + 6, 4, 3, 28, '#efd2da');
    R(g, x + 5, 4, 1, 28, '#e8c4cf');
  }
  for (let y = 8; y < 30; y += 11) for (let x = 20 + ((y / 11) % 2) * 5; x < W - 16; x += 10) { P(g, x, y, '#ffffff'); P(g, x + 1, y, '#eeaec2'); P(g, x, y + 1, '#eeaec2'); }
  // 墙面暖灯上方微型像素装饰小挂画（床头与书角之间点缀！）
  const miniPic = (px2, py2, col) => {
    R(g, px2 + 1, py2 + 1, 10, 12, 'rgba(42,24,36,0.28)');
    R(g, px2, py2, 10, 12, '#6e4228'); R(g, px2 + 1, py2 + 1, 8, 10, '#fff8f0');
    R(g, px2 + 2, py2 + 2, 6, 8, col); R(g, px2 + 3, py2 + 4, 2, 2, '#ffe894');
  };
  miniPic(134, 9, '#5e8cc0');
  miniPic(308, 10, '#d8889e');
  R(g, 16, 0, W - 32, 4, '#cfa8b6'); R(g, 16, 4, W - 32, 1, '#b68c9c'); R(g, 16, 5, W - 32, 1, 'rgba(54,28,44,0.16)');
  // 雕花深暖木护墙板 + 顶线投影 + 踢脚线
  R(g, 16, 32, W - 32, 14, '#bc7e4a');
  R(g, 16, 32, W - 32, 2, '#e2ac74'); R(g, 16, 34, W - 32, 1, '#8c5630');
  for (let x = 16; x < W - 16; x += 16) {
    R(g, x + 2, 36, 12, 8, '#ac7040'); R(g, x + 2, 36, 12, 1, '#88522c'); R(g, x + 2, 43, 12, 1, '#d49a64');
  }
  R(g, 16, 45, W - 32, 3, '#6e4024');
  // 四周墙脚深度环境光遮蔽（AO 层次，立刻有参考图 2 的立体实感！）
  R(g, 16, 48, W - 32, 3, 'rgba(38,20,32,0.34)');
  R(g, 16, 51, W - 32, 3, 'rgba(38,20,32,0.16)');
  R(g, 16, 48, 3, H - 64, 'rgba(38,20,32,0.22)');
  R(g, W - 19, 48, 3, H - 64, 'rgba(38,20,32,0.22)');
  R(g, 16, H - 19, W - 32, 3, 'rgba(38,20,32,0.22)');
  // 侧墙 / 底墙（加入顶部石膏压边线）
  const wallTop = '#785a6a', wallEdge = '#a6889a', wallIn = '#4a3644';
  R(g, 0, 0, 16, H, wallTop); R(g, 13, 0, 2, H, wallEdge); R(g, 15, 0, 1, H, wallIn);
  R(g, W - 16, 0, 16, H, wallTop); R(g, W - 15, 0, 2, H, wallEdge); R(g, W - 16, 0, 1, H, wallIn);
  R(g, 0, H - 16, W, 16, wallTop); R(g, 0, H - 15, W, 2, wallEdge); R(g, 0, H - 16, W, 1, wallIn);
  const doorX = Math.floor(TW / 2 - 1) * TILE;
  // 门口
  R(g, doorX, H - 16, 32, 16, '#5a4038');
  R(g, doorX + 2, H - 18, 28, 10, '#c98c55');
  for (let x = doorX + 4; x < doorX + 28; x += 4) R(g, x, H - 17, 2, 8, '#e2ad74');
  // 地毯
  const cx = doorX + 16, cy = Math.round(H * 0.63);
  ellFill(g, cx, cy, 62, 30, '#b85a7a');
  ellFill(g, cx, cy, 60, 28, '#f4a6b8');
  ellFill(g, cx, cy, 53, 23, '#fff0f4');
  ellFill(g, cx, cy, 51, 21, '#f4a6b8');
  ellFill(g, cx, cy, 30, 12, '#f8c4d2');
  for (let a = 0; a < 24; a++) {
    const ang = a / 24 * Math.PI * 2;
    const x = Math.round(cx + Math.cos(ang) * 41), y = Math.round(cy + Math.sin(ang) * 17);
    P(g, x, y, '#ffffff'); P(g, x + 1, y, '#e2577a');
  }
  // 地毯小爱心
  const heart = (x, y, col) => { P(g, x, y, col); P(g, x + 2, y, col); R(g, x - 1, y + 1, 5, 1, col); R(g, x, y + 2, 3, 1, col); P(g, x + 1, y + 3, col); };
  heart(cx - 2, cy - 2, '#e2577a');
  return c;
};

Interior.initArt = function () {
  const A = Interior.art;
  // 床
  {
    const c = U.canvas(32, 46), g = c.ctx;
    R(g, 0, 0, 32, 10, '#a86b3d'); R(g, 0, 0, 32, 2, '#c98c55');
    R(g, 0, 0, 3, 14, '#8a5a3c'); R(g, 29, 0, 3, 14, '#8a5a3c');
    R(g, 1, 8, 30, 36, '#fff6f0');
    R(g, 5, 9, 22, 8, '#ffffff'); R(g, 5, 15, 22, 2, '#e8e0f0'); P(g, 5, 9, '#fff6f0'); P(g, 26, 9, '#fff6f0');
    R(g, 1, 18, 30, 25, '#f4a6b8');
    for (let y = 22; y < 42; y += 6) for (let x = 4 + ((y / 6) % 2) * 3; x < 28; x += 6) { P(g, x, y, '#ffd6e2'); P(g, x + 1, y, '#ffd6e2'); }
    R(g, 1, 18, 30, 3, '#ffe0ea'); R(g, 1, 21, 30, 1, '#e890a8');
    R(g, 27, 18, 4, 25, '#e590a8');
    R(g, 1, 40, 30, 3, '#d97a94');
    R(g, 0, 42, 32, 4, '#8a5a3c'); R(g, 0, 42, 32, 1, '#a86b3d');
    A.bed = outlined(c); A.bed.ax = 17; A.bed.ay = 47;
  }
  // 床头柜 + 台灯
  {
    const c = U.canvas(14, 26), g = c.ctx;
    R(g, 3, 0, 8, 1, '#ffe0b8'); R(g, 2, 1, 10, 5, '#ffd8a8'); R(g, 2, 5, 10, 1, '#f0b880'); R(g, 6, 6, 2, 3, '#8a7a8a');
    R(g, 4, 8, 6, 1, '#6e5a6e');
    R(g, 0, 9, 14, 4, '#e2ad74'); R(g, 0, 13, 14, 12, '#a86b3d'); R(g, 1, 18, 12, 1, '#7a4a2b'); P(g, 7, 15, '#ffd166'); P(g, 7, 21, '#ffd166');
    A.nightstand = outlined(c); A.nightstand.ax = 8; A.nightstand.ay = 27;
  }
  // 衣柜
  {
    const c = U.canvas(30, 44), g = c.ctx;
    R(g, 0, 0, 30, 4, '#8a5a3c'); R(g, 0, 0, 30, 1, '#a86b3d');
    R(g, 1, 4, 28, 37, '#b07a4a');
    R(g, 2, 5, 12, 35, '#c4895a'); R(g, 16, 5, 12, 35, '#c4895a');
    R(g, 4, 8, 8, 28, '#bfe2f2'); for (let k = 0; k < 6; k++) { P(g, 5 + k, 20 - k, '#ffffff'); P(g, 5 + k, 24 - k, '#e6f6ff'); } R(g, 4, 30, 8, 6, '#a6d2e6');
    R(g, 18, 8, 8, 12, '#b5804f'); R(g, 18, 24, 8, 12, '#b5804f');
    P(g, 14, 22, '#ffd166'); P(g, 16, 22, '#ffd166');
    R(g, 1, 40, 28, 1, '#7a4a2b'); R(g, 2, 41, 3, 3, '#6b432d'); R(g, 25, 41, 3, 3, '#6b432d');
    A.wardrobe = outlined(c); A.wardrobe.ax = 16; A.wardrobe.ay = 45;
  }
  // 电视柜
  {
    const c = U.canvas(48, 40), g = c.ctx;
    R(g, 20, 18, 8, 3, '#3a3448');
    R(g, 5, 0, 38, 20, '#3a3448'); R(g, 5, 0, 38, 1, '#5a5470');
    R(g, 7, 2, 34, 15, '#26304a');
    for (let k = 0; k < 10; k++) { P(g, 22 + k, 2 + k, '#3a4868'); P(g, 23 + k, 2 + k, '#3a4868'); P(g, 30 + k, 2 + k, '#33405e'); }
    P(g, 39, 18, '#7cf0a0');
    R(g, 0, 21, 48, 4, '#e2ad74'); R(g, 0, 21, 48, 1, '#f0c890');
    R(g, 0, 25, 48, 12, '#a86b3d');
    R(g, 2, 27, 20, 8, '#7a4a2b'); R(g, 26, 27, 20, 8, '#7a4a2b');
    const books = ['#e2577a', '#7fb8e8', '#ffd166', '#8fd46a', '#c99bff'];
    for (let k = 0; k < 5; k++) R(g, 3 + k * 3, 28, 2, 7, books[k]);
    R(g, 30, 31, 10, 4, '#f6f2fa'); R(g, 31, 32, 2, 2, '#7fb8e8'); R(g, 37, 32, 2, 2, '#e2577a');
    R(g, 1, 37, 3, 3, '#6b432d'); R(g, 44, 37, 3, 3, '#6b432d');
    A.tv = outlined(c); A.tv.ax = 25; A.tv.ay = 41;
    A.tvScreen = { x: 7 + 1 - 25, y: 2 + 1 - 41, w: 34, h: 15 };
  }
  // 盆栽
  const plant = (w, h, seed, big) => {
    const c = U.canvas(w, h), g = c.ctx;
    const pw = big ? 10 : 8, px = Math.floor((w - pw) / 2);
    canopy(g, big
      ? [[w / 2, 8, 6, 0], [w / 2 - 4, 13, 5, 0.05], [w / 2 + 4, 12, 5, 0.05], [w / 2, 16, 4, 0.1]]
      : [[w / 2, 7, 5, 0], [w / 2 - 3, 11, 4, 0.05], [w / 2 + 3, 11, 4, 0.05]], PAL_OAK, w, h - 8, seed);
    R(g, px, h - 9, pw, 9, '#d9774a'); R(g, px - 1, h - 9, pw + 2, 2, '#f0956a'); R(g, px + pw - 2, h - 7, 2, 7, '#b85a3a');
    return outlined(c);
  };
  A.plant = plant(14, 24, 5); A.plant.ax = 8; A.plant.ay = 25;
  A.plant2 = plant(18, 30, 9, true); A.plant2.ax = 10; A.plant2.ay = 31;
  // 唱片机桌
  {
    const c = U.canvas(32, 30), g = c.ctx;
    R(g, 0, 10, 32, 7, '#e2ad74'); R(g, 0, 10, 32, 1, '#f0c890');
    R(g, 0, 17, 32, 4, '#a86b3d');
    R(g, 2, 21, 3, 9, '#7a4a2b'); R(g, 27, 21, 3, 9, '#7a4a2b');
    R(g, 2, 2, 20, 13, '#f0dcc0'); R(g, 2, 2, 20, 1, '#fff2dc'); R(g, 2, 14, 20, 1, '#c8aa88');
    ellFill(g, 10, 8, 5, 5, '#2a2433'); ellFill(g, 10, 8, 3.5, 3.5, '#3e3850'); ellFill(g, 10, 8, 1.5, 1.5, '#e2577a'); P(g, 10, 8, '#ffffff');
    for (let k = 0; k < 5; k++) P(g, 19 - k, 3 + k, '#c8ccd8');
    R(g, 18, 3, 2, 2, '#8a8ea2');
    R(g, 23, 0, 8, 15, '#6e5a6e'); R(g, 23, 0, 8, 1, '#8a7a8a');
    ellFill(g, 27, 4, 2, 2, '#3e3850'); ellFill(g, 27, 10, 3, 3, '#3e3850'); P(g, 27, 10, '#8a7a8a');
    A.recordTable = outlined(c); A.recordTable.ax = 17; A.recordTable.ay = 31;
  }
  // 沙发（背面）
  {
    const c = U.canvas(50, 24), g = c.ctx;
    R(g, 8, 0, 10, 6, '#f4a6b8'); R(g, 8, 0, 10, 1, '#ffd0dc');
    R(g, 32, 1, 10, 5, '#ffd98a'); R(g, 32, 1, 10, 1, '#fff0c0');
    R(g, 2, 4, 46, 14, '#7ec4b8'); R(g, 2, 4, 46, 2, '#a8dcd2');
    for (let x = 8; x < 46; x += 9) { P(g, x, 10, '#5fa89c'); }
    R(g, 0, 6, 6, 18, '#64ab9f'); R(g, 44, 6, 6, 18, '#64ab9f'); R(g, 0, 6, 6, 1, '#8fd0c4'); R(g, 44, 6, 6, 1, '#8fd0c4');
    R(g, 2, 18, 46, 4, '#4e8f84');
    R(g, 3, 22, 3, 2, '#6b432d'); R(g, 44, 22, 3, 2, '#6b432d');
    A.sofa = outlined(c); A.sofa.ax = 26; A.sofa.ay = 25;
  }
  // 落地灯
  {
    const c = U.canvas(12, 34), g = c.ctx;
    R(g, 3, 0, 6, 1, '#fff6e0'); R(g, 2, 1, 8, 4, '#fff0d0'); R(g, 1, 5, 10, 4, '#ffe6b8'); R(g, 1, 8, 10, 1, '#f0c890');
    R(g, 5, 9, 2, 22, '#6e5a6e'); R(g, 2, 31, 8, 3, '#4a3a4a');
    A.floorLamp = outlined(c); A.floorLamp.ax = 7; A.floorLamp.ay = 35;
  }
  // 餐桌
  {
    const c = U.canvas(34, 30), g = c.ctx;
    R(g, 0, 0, 34, 18, '#c98c55');
    R(g, 2, 1, 30, 16, '#fff6f0');
    for (let y = 1; y < 17; y += 4) for (let x = 2; x < 32; x += 4) if (((x + y) / 4) % 2 < 1) R(g, x, y, 2, 2, '#f8c4d2');
    R(g, 0, 17, 34, 1, '#e8d4c8');
    R(g, 0, 18, 34, 4, '#a86b3d');
    R(g, 2, 22, 3, 8, '#7a4a2b'); R(g, 29, 22, 3, 8, '#7a4a2b');
    // 花瓶
    R(g, 15, 6, 4, 6, '#9ad0e8'); R(g, 15, 6, 1, 6, '#d0f0ff');
    for (const [x, y, col] of [[14, 3, '#ff6f91'], [17, 2, '#ffd166'], [19, 4, '#ffffff'], [16, 4, '#ff8fa3']]) { P(g, x, y, col); P(g, x + 1, y, col); P(g, x, y + 1, col); P(g, x + 1, y + 1, col); }
    R(g, 16, 5, 1, 2, '#5aa84a'); R(g, 18, 5, 1, 2, '#5aa84a');
    // 茶杯
    R(g, 6, 9, 4, 3, '#ffffff'); P(g, 10, 10, '#ffffff'); R(g, 7, 9, 2, 1, '#c49a6a');
    R(g, 25, 8, 5, 4, '#ffd98a'); R(g, 25, 8, 5, 1, '#fff0c0');
    A.table = outlined(c); A.table.ax = 18; A.table.ay = 31;
  }
  // 椅子
  {
    const c = U.canvas(12, 18), g = c.ctx;
    R(g, 0, 0, 3, 12, '#a86b3d'); R(g, 0, 0, 3, 1, '#c98c55');
    R(g, 0, 8, 12, 4, '#c98c55'); R(g, 0, 8, 12, 1, '#e2ad74');
    R(g, 3, 9, 8, 2, '#f4a6b8');
    R(g, 0, 12, 2, 6, '#7a4a2b'); R(g, 10, 12, 2, 6, '#7a4a2b');
    A.chairR = outlined(c); A.chairR.ax = 7; A.chairR.ay = 19;
    A.chairL = flipped(A.chairR); A.chairL.ax = 7; A.chairL.ay = 19;
  }
  // 书柜（矮）
  {
    const c = U.canvas(30, 24), g = c.ctx;
    R(g, 0, 0, 30, 4, '#e2ad74'); R(g, 0, 0, 30, 1, '#f0c890');
    R(g, 0, 4, 30, 20, '#a86b3d');
    const cols = ['#e2577a', '#7fb8e8', '#ffd166', '#8fd46a', '#c99bff', '#ff9a5a', '#f6f2fa', '#5d82c6'];
    for (let row = 0; row < 2; row++) {
      R(g, 2, 6 + row * 9, 26, 7, '#6b432d');
      let x = 3;
      let k = row * 3;
      while (x < 27) { const w = 2 + (k % 2); const h = 5 + (k % 3 === 0 ? 1 : 0); R(g, x, 6 + row * 9 + 7 - h, w, h, cols[k % cols.length]); x += w + (k % 5 === 0 ? 1 : 0); k++; }
    }
    A.bookcase = outlined(c); A.bookcase.ax = 16; A.bookcase.ay = 25;
  }
  // ===== 可购买新家具像素画 =====
  // 1) 草莓生日蛋糕（小圆桌 + 双层蛋糕）
  {
    const c = U.canvas(22, 24), g = c.ctx;
    ellFill(g, 11, 14, 10, 5, '#fff6f0'); R(g, 2, 15, 18, 5, '#f4a6b8'); R(g, 9, 20, 4, 4, '#a86b3d'); R(g, 6, 23, 10, 1, '#7a4a2b');
    // 蛋糕体
    R(g, 5, 9, 12, 6, '#fff8f0'); R(g, 5, 12, 12, 2, '#ffb3c8');
    R(g, 7, 5, 8, 4, '#fff8f0'); R(g, 7, 5, 8, 1, '#ff7aa2');
    P(g, 6, 9, '#ff4d6a'); P(g, 10, 9, '#ff4d6a'); P(g, 14, 9, '#ff4d6a');
    // 三根蜡烛
    for (const cx2 of [8, 11, 14]) { R(g, cx2, 2, 1, 3, '#8fd0ff'); P(g, cx2, 1, '#ffd23f'); }
    A.cake = outlined(c); A.cake.ax = 12; A.cake.ay = 25;
  }
  // 2) 巨型抱抱熊
  {
    const c = U.canvas(20, 24), g = c.ctx;
    ellFill(g, 5, 4, 3, 3, '#c88856'); ellFill(g, 15, 4, 3, 3, '#c88856');
    P(g, 5, 4, '#f0be96'); P(g, 15, 4, '#f0be96');
    ellFill(g, 10, 7, 6, 5, '#c88856'); ellFill(g, 10, 8.5, 3, 2, '#f0be96');
    P(g, 8, 6, OUT); P(g, 12, 6, OUT); P(g, 10, 8, OUT);
    ellFill(g, 10, 16, 7, 6, '#c88856'); ellFill(g, 10, 16, 4, 4, '#f0be96');
    // 粉红蝴蝶结
    R(g, 8, 11, 4, 2, '#ff6f98'); P(g, 10, 12, '#ffd0dc');
    ellFill(g, 5, 21, 3, 2.5, '#b07242'); ellFill(g, 15, 21, 3, 2.5, '#b07242');
    A.teddy = outlined(c); A.teddy.ax = 11; A.teddy.ay = 25;
  }
  // 3) 暖暖红砖壁炉
  {
    const c = U.canvas(32, 34), g = c.ctx;
    R(g, 2, 2, 28, 31, '#c46c5a');
    for (let y = 5; y < 32; y += 4) { R(g, 2, y, 28, 1, '#984c40'); for (let x = 4 + ((y / 4) % 2) * 4; x < 28; x += 8) R(g, x, y - 3, 1, 3, '#984c40'); }
    R(g, 0, 0, 32, 4, '#e2ad74'); R(g, 0, 0, 32, 1, '#f4c890'); R(g, 0, 3, 32, 1, '#a86b3d');
    // 炉膛
    R(g, 8, 15, 16, 17, '#342838'); R(g, 10, 13, 12, 2, '#342838');
    R(g, 10, 28, 12, 3, '#7a4a2b'); // 木柴
    R(g, 1, 31, 30, 3, '#b8aab4');
    A.fireplace = outlined(c); A.fireplace.ax = 17; A.fireplace.ay = 35;
  }
  // 4) 星光生态鱼缸
  {
    const c = U.canvas(28, 30), g = c.ctx;
    R(g, 2, 16, 24, 13, '#a86b3d'); R(g, 1, 15, 26, 2, '#e2ad74');
    R(g, 3, 2, 22, 13, '#448ec4'); R(g, 4, 3, 20, 11, '#68c2e8');
    R(g, 4, 12, 20, 2, '#e8d098'); // 沙底
    R(g, 6, 8, 2, 4, '#48a868'); R(g, 20, 7, 2, 5, '#48a868'); // 水草
    R(g, 2, 0, 24, 2, '#3e3850'); // 灯盖
    P(g, 6, 4, '#d8f6ff'); P(g, 7, 5, '#d8f6ff');
    A.aquarium = outlined(c); A.aquarium.ax = 15; A.aquarium.ay = 31;
  }
  // 5) 复古小钢琴 + 琴凳
  {
    const c = U.canvas(32, 34), g = c.ctx;
    R(g, 2, 0, 28, 16, '#fff4e6'); R(g, 2, 0, 28, 2, '#ffffff'); R(g, 4, 3, 24, 9, '#f3e0ca');
    // 琴键
    R(g, 3, 16, 26, 4, '#ffffff');
    for (let x = 5; x < 28; x += 4) R(g, x, 16, 2, 2, '#3e3850');
    R(g, 2, 20, 28, 4, '#e6d0b8'); R(g, 3, 24, 3, 7, '#d8be9e'); R(g, 26, 24, 3, 7, '#d8be9e');
    // 踏板
    R(g, 13, 29, 2, 2, '#ffd166'); R(g, 17, 29, 2, 2, '#ffd166');
    // 琴凳
    R(g, 10, 28, 12, 4, '#f4a6b8'); R(g, 11, 32, 2, 2, '#a86b3d'); R(g, 19, 32, 2, 2, '#a86b3d');
    A.piano = outlined(c); A.piano.ax = 17; A.piano.ay = 35;
  }
  // 6) 豪华猫爬架
  {
    const c = U.canvas(22, 36), g = c.ctx;
    R(g, 2, 31, 18, 4, '#e8cfa8'); R(g, 10, 10, 3, 22, '#c99a62');
    // 平台与猫窝
    R(g, 3, 22, 12, 3, '#f4d8b8');
    R(g, 8, 6, 12, 8, '#f4a6b8'); R(g, 10, 8, 8, 6, '#7a4858'); // 猫窝洞
    R(g, 2, 11, 9, 3, '#fff0d8');
    P(g, 5, 15, '#ff8fb0'); P(g, 5, 16, '#ffd166'); // 吊球
    A.cat_tree = outlined(c); A.cat_tree.ax = 12; A.cat_tree.ay = 37;
  }
  // 7) 星空投影灯（小木墩上的水晶球）
  {
    const c = U.canvas(14, 22), g = c.ctx;
    R(g, 2, 12, 10, 9, '#a86b3d'); R(g, 1, 11, 12, 2, '#e2ad74');
    ellFill(g, 7, 6, 4.5, 4.5, '#6a5ec8'); ellFill(g, 6, 5, 3, 3, '#9c92f0'); P(g, 5, 4, '#ffffff'); P(g, 8, 7, '#ffe690');
    R(g, 4, 10, 6, 2, '#4a4458');
    A.projector = outlined(c); A.projector.ax = 8; A.projector.ay = 23;
  }
  // 8) 暖桌茶具组
  {
    const c = U.canvas(36, 24), g = c.ctx;
    R(g, 2, 5, 32, 17, '#f298a8');
    for (let y = 7; y < 20; y += 4) for (let x = 4; x < 32; x += 6) R(g, x, y, 2, 2, '#ffd4de');
    R(g, 5, 2, 26, 14, '#e2ad74'); R(g, 5, 2, 26, 1, '#f4c890'); R(g, 5, 15, 26, 1, '#a86b3d');
    // 橘子篮 & 茶壶
    ellFill(g, 14, 9, 4, 2.5, '#fff6e6'); P(g, 13, 8, '#ff9a3c'); P(g, 15, 8, '#ff9a3c'); P(g, 14, 7, '#ffb44a');
    R(g, 22, 6, 5, 4, '#7ac4a8'); P(g, 27, 7, '#7ac4a8'); P(g, 21, 7, '#7ac4a8'); P(g, 24, 5, '#fff6e6');
    A.kotatsu = outlined(c); A.kotatsu.ax = 19; A.kotatsu.ay = 25;
  }
  // 9) 室内花海花架
  {
    const c = U.canvas(22, 28), g = c.ctx;
    R(g, 2, 16, 18, 11, '#c98c55'); R(g, 1, 15, 20, 2, '#e8b67c'); R(g, 3, 21, 16, 1, '#8a5a3c');
    // 多彩鲜花盆栽
    canopy(g, [[6, 10, 5, 0], [15, 10, 5, 0], [11, 7, 5, 0]], PAL_OAK, 22, 16, 19);
    for (const [x, y, col] of [[4, 8, '#ff6f98'], [8, 6, '#ffd23f'], [11, 5, '#b88aff'], [15, 7, '#70b4f8'], [17, 10, '#ff8fb0'], [9, 10, '#ffffff']]) {
      R(g, x, y, 2, 2, col);
    }
    A.floral_arc = outlined(c); A.floral_arc.ax = 12; A.floral_arc.ay = 29;
  }
  // 10) 星月针织挂毯（挂在墙上）
  {
    const c = U.canvas(20, 24), g = c.ctx;
    R(g, 0, 0, 20, 2, '#a86b3d');
    R(g, 2, 2, 16, 18, '#4a4272'); R(g, 3, 3, 14, 16, '#5c528a');
    // 月亮与星星
    ellFill(g, 10, 9, 4, 4, '#ffe690'); ellFill(g, 12, 8, 3, 3, '#5c528a');
    P(g, 5, 6, '#ffffff'); P(g, 14, 13, '#ffe690'); P(g, 6, 14, '#ffb3c8');
    // 流苏
    for (let x = 3; x < 17; x += 2) R(g, x, 20, 1, 3, '#fff0d8');
    A.tapestry = outlined(c); A.tapestry.ax = 11; A.tapestry.ay = 24;
  }
};

// 窗户（随时间与天气变化的天空；晴朗夜晚有温柔明月与星光）
Interior.drawWindow = function (g, r, sky, isNight, t, weather = 'sun') {
  const { x, y, w, h } = r;
  const clear = weather !== 'rain';
  R(g, x - 2, y - 2, w + 4, h + 5, '#fff6f0');
  R(g, x - 2, y + h + 1, w + 4, 2, isNight && clear ? '#d0e2f6' : '#e2cdb8');
  const top = sky[0], bot = sky[1];
  for (let j = 0; j < h; j++) R(g, x, y + j, w, 1, U.mix(top, bot, j / h));
  if (isNight) {
    if (clear) {
      for (let k = 0; k < 8; k++) {
        const sx = x + 2 + (k * 7) % (w - 3), sy = y + 2 + (k * 5) % (h - 9);
        if (Math.sin(t * 2.2 + k * 1.7) > -0.35) P(g, sx, sy, '#ffffff');
      }
      // 明月与柔和月晕
      g.save();
      g.globalAlpha = 0.28;
      ellFill(g, x + w - 7, y + 6, 5.5, 5.5, '#c8e4ff');
      g.globalAlpha = 1;
      ellFill(g, x + w - 7, y + 6, 2.8, 2.8, '#fff8d4');
      P(g, x + w - 8, y + 5, '#ffffff');
      g.restore();
    } else {
      // 雨/雪夜阴天窗景
      g.fillStyle = 'rgba(200,220,248,0.45)';
      for (let k = 0; k < 7; k++) {
        const rx = x + ((k * 9 + t * 8) % w), ry = y + ((k * 7 + t * 24) % h);
        g.fillRect(Math.floor(rx), Math.floor(ry), 1, 2);
      }
    }
  } else {
    const cx = x + ((t * 2) % (w + 16)) - 8;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    ellFill(g, cx, y + 7, 5, 2, clear ? '#ffffff' : '#dce4f0');
    ellFill(g, cx + 4, y + 6, 3, 2, clear ? '#ffffff' : '#dce4f0');
    g.restore();
  }
  // 远山
  for (let i = 0; i < w; i++) { const hh = 3 + Math.round(Math.abs(Math.sin(i * 0.35)) * 3); R(g, x + i, y + h - hh, 1, hh, isNight ? '#344468' : '#8fc4a8'); }
  R(g, x + w / 2 - 1, y, 2, h, '#fff6f0'); R(g, x, y + h / 2 - 1, w, 2, '#fff6f0');
  // 窗帘
  for (let j = 0; j < h + 2; j++) {
    const cw = j < 4 ? 6 : Math.max(2, 6 - Math.floor((j - 4) / 3));
    R(g, x - 3, y - 2 + j, cw, 1, '#ffb3c6'); R(g, x + w + 3 - cw, y - 2 + j, cw, 1, '#ffb3c6');
    P(g, x - 3 + cw - 1, y - 2 + j, '#f08aa6'); P(g, x + w + 3 - cw, y - 2 + j, '#f08aa6');
  }
  R(g, x - 5, y - 4, w + 10, 2, '#a86b3d');
};

// 窗户透光计算（晴朗夜晚月光 / 白昼阳光 / 黄昏晚霞光束）
Interior.windowLightSpec = function (hour, weather, lightsOn) {
  if (weather === 'rain') return null;
  const cloudMul = weather === 'cloud' ? 0.45 : 1;
  // 晴朗夜晚：清澈银蓝月光（关灯时格外明亮通透！）
  if (hour >= 19.4 || hour < 5.6) {
    const fade = hour >= 19.4 ? U.clamp((hour - 19.4) / 0.8, 0, 1) : U.clamp((5.6 - hour) / 0.8, 0, 1);
    const boost = lightsOn ? 0.42 : 1.0;
    return {
      mode: 'moon', dx: -18,
      colBeam: '175,216,255', colPane: '210,236,255', colCore: '238,248,255',
      alpha: fade * boost * cloudMul,
    };
  }
  // 晴朗黄昏：温柔蜜桃夕阳光束
  if (hour >= 16.6 && hour < 19.1) {
    const fade = Math.sin(U.clamp((hour - 16.6) / 2.5, 0, 1) * Math.PI);
    return {
      mode: 'dusk', dx: 14,
      colBeam: '255,196,130', colPane: '255,222,165', colCore: '255,242,210',
      alpha: fade * (lightsOn ? 0.52 : 0.85) * cloudMul,
    };
  }
  // 晴朗白天：柔暖日光
  if (hour >= 6.4 && hour < 16.6) {
    const p = (hour - 6.4) / 10.2;
    const dx = Math.round(U.lerp(-18, 12, p));
    const fade = Math.sin(U.clamp(p, 0, 1) * Math.PI);
    return {
      mode: 'sun', dx,
      colBeam: '255,248,215', colPane: '255,252,232', colCore: '255,255,245',
      alpha: (0.28 + fade * 0.25) * (lightsOn ? 0.65 : 1.15) * cloudMul,
    };
  }
  return null;
};

// 投射到室内空气与地板的月光/日光光束 + 四格窗棂光斑 + 浮尘微粒
Interior.drawWindowLight = function (g, r, hour, weather, lightsOn, t) {
  const sp = Interior.windowLightSpec(hour, weather, lightsOn);
  if (!sp || sp.alpha < 0.03) return;
  const a = sp.alpha;
  const wx0 = r.x + 1, wx1 = r.x + r.w - 1, wy0 = r.y + 2, wy1 = r.y + r.h;
  const fx0 = wx0 + Math.round(sp.dx * 0.12), fx1 = wx1 + Math.round(sp.dx * 0.12);
  const fy0 = 51, fy1 = 114;
  const bx0 = fx0 + sp.dx - 3, bx1 = fx1 + sp.dx + 4;

  g.save();
  g.globalCompositeOperation = 'lighter';

  // 1) 从窗户倾泻下来的柔和体积光柱
  const beamGrad = g.createLinearGradient(0, wy0, 0, fy1);
  beamGrad.addColorStop(0, `rgba(${sp.colBeam},${(0.24 * a).toFixed(3)})`);
  beamGrad.addColorStop(0.55, `rgba(${sp.colBeam},${(0.14 * a).toFixed(3)})`);
  beamGrad.addColorStop(1, `rgba(${sp.colBeam},0)`);
  g.fillStyle = beamGrad;
  g.beginPath();
  g.moveTo(wx0, wy0); g.lineTo(wx1, wy0);
  g.lineTo(bx1, fy1); g.lineTo(bx0, fy1);
  g.closePath();
  g.fill();

  // 2) 地板上清晰的 2×2 窗格月光/日光投影斑（带窗框十字阴影！）
  const quad = (u0, v0, u1, v1) => {
    const pt = (u, v) => [
      U.lerp(U.lerp(fx0, fx1, u), U.lerp(bx0, bx1, u), v),
      U.lerp(fy0, fy1, v),
    ];
    const [p00, p10, p11, p01] = [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)];
    g.beginPath();
    g.moveTo(p00[0], p00[1]); g.lineTo(p10[0], p10[1]);
    g.lineTo(p11[0], p11[1]); g.lineTo(p01[0], p01[1]);
    g.closePath();
    g.fill();
  };
  const paneGrad = g.createLinearGradient(0, fy0, 0, fy1);
  paneGrad.addColorStop(0, `rgba(${sp.colPane},${(0.32 * a).toFixed(3)})`);
  paneGrad.addColorStop(0.75, `rgba(${sp.colPane},${(0.20 * a).toFixed(3)})`);
  paneGrad.addColorStop(1, `rgba(${sp.colPane},${(0.05 * a).toFixed(3)})`);
  g.fillStyle = paneGrad;
  // 四块窗格，中间留出清晰的十字窗棂间隔
  quad(0.03, 0.04, 0.46, 0.45);
  quad(0.54, 0.04, 0.97, 0.45);
  quad(0.03, 0.55, 0.46, 0.96);
  quad(0.54, 0.55, 0.97, 0.96);

  // 窗台下方高光晕
  g.fillStyle = `rgba(${sp.colCore},${(0.18 * a).toFixed(3)})`;
  g.fillRect(wx0, wy1 - 1, wx1 - wx0, 3);

  // 3) 光束里缓缓飘动的微光尘埃
  const moteCnt = sp.mode === 'moon' ? (lightsOn ? 6 : 14) : 8;
  for (let i = 0; i < moteCnt; i++) {
    const u = U.hash2(i * 7, 13);
    const v = (U.hash2(i * 11, 29) + t * 0.045 * (0.6 + (i % 3) * 0.25)) % 1;
    const mx = U.lerp(U.lerp(wx0, wx1, u), U.lerp(bx0, bx1, u), v) + Math.sin(t * 1.4 + i * 2.1) * 2;
    const my = U.lerp(wy0 + 8, fy1 - 6, v);
    const tw = 0.35 + 0.65 * Math.sin(t * 2.3 + i * 1.9);
    g.fillStyle = `rgba(${sp.colCore},${(tw * 0.55 * a).toFixed(3)})`;
    g.fillRect(Math.round(mx), Math.round(my), 1, 1);
  }
  g.restore();
};

// 照片墙（适应 22×14 宽敞小屋）
Interior.frames = [
  { x: 222, y: 14, w: 14, h: 14, col: '#c98c55' },
  { x: 239, y: 10, w: 18, h: 20, col: '#e2b84a' },
  { x: 260, y: 15, w: 12, h: 15, col: '#f6f2fa' },
];
Interior.drawPhotoWall = function (g, thumbs, isNight, t) {
  // 小串灯
  const bulbs = ['#ffd166', '#ff8fa3', '#8fd0ff', '#b4f0a0'];
  let prev = null;
  for (let x = 218; x <= 276; x += 2) {
    const yy = 6 + Math.round(Math.sin((x - 218) / 58 * Math.PI) * 3);
    if (prev) P(g, x - 1, Math.round((prev + yy) / 2), '#6e5a6e');
    P(g, x, yy, '#6e5a6e');
    prev = yy;
    if ((x - 218) % 6 === 0) {
      const col = bulbs[((x - 218) / 6) % 4];
      const on = !isNight || Math.sin(t * 3 + x) > -0.6;
      P(g, x, yy + 1, on ? col : U.mix(col, '#6e5a6e', 0.5));
    }
  }
  Interior.frames.forEach((f, i) => {
    R(g, f.x - 1, f.y - 1, f.w + 2, f.h + 2, OUT);
    R(g, f.x, f.y, f.w, f.h, f.col);
    R(g, f.x, f.y, f.w, 1, U.mix(f.col, '#ffffff', 0.4));
    R(g, f.x, f.y + f.h - 1, f.w, 1, U.mix(f.col, '#3b2a3a', 0.3));
    const ix = f.x + 2, iy = f.y + 2, iw = f.w - 4, ih = f.h - 4;
    if (thumbs && thumbs[i]) g.drawImage(thumbs[i], ix, iy, iw, ih);
    else {
      R(g, ix, iy, iw, ih, ['#ffe0ea', '#e0f0ff', '#fff2cc'][i]);
      const hx = ix + Math.floor(iw / 2) - 2, hy = iy + Math.floor(ih / 2) - 2;
      P(g, hx, hy, '#f08aa6'); P(g, hx + 2, hy, '#f08aa6'); R(g, hx - 1, hy + 1, 5, 1, '#f08aa6'); R(g, hx, hy + 2, 3, 1, '#f08aa6'); P(g, hx + 1, hy + 3, '#f08aa6');
    }
  });
  R(g, 218, 40, 56, 2, 'rgba(60,30,40,0.12)');
};

// 已购买家具的动态特效（壁炉火苗 / 鱼缸游鱼 / 星空投影 / 生日蜡烛）
Interior.drawFurnitureAnim = function (g, o, t, st) {
  if (o.fid === 'fireplace' && st.fireOn !== false) {
    const x = o.x, y = o.y - 10;
    const f1 = Math.round(Math.sin(t * 14) * 1.2);
    ellFill(g, x, y + 1, 5, 3, '#ff6830');
    ellFill(g, x + f1, y - 1, 3.5, 3, '#ffb038');
    ellFill(g, x - f1, y, 2, 2, '#fff098');
  } else if (o.fid === 'aquarium') {
    const x0 = o.x - 9, y0 = o.y - 25;
    const fx1 = x0 + 3 + Math.round((Math.sin(t * 1.4) * 0.5 + 0.5) * 12);
    const fx2 = x0 + 3 + Math.round((Math.cos(t * 1.1 + 1) * 0.5 + 0.5) * 12);
    R(g, fx1, y0 + 4, 3, 1, '#ff8040'); P(g, fx1 + (Math.cos(t * 1.4) > 0 ? -1 : 3), y0 + 4, '#ffd090');
    R(g, fx2, y0 + 8, 2, 1, '#ffd850');
    if (Math.sin(t * 4) > 0.3) P(g, x0 + 15, y0 + 3 - (Math.floor(t * 4) % 3), '#e8faff');
  } else if (o.fid === 'cake') {
    const fl = Math.sin(t * 12) > 0 ? 0 : 1;
    for (const dx of [-3, 0, 3]) {
      P(g, o.x + dx, o.y - 24 + fl, '#fff290');
      P(g, o.x + dx, o.y - 23, '#ff9840');
    }
  }
};

Interior.drawProjectorOverlay = function (g, W, H, t) {
  g.save();
  const cols = ['#fff2a8', '#b8e0ff', '#f0b8ff', '#ffd0e0'];
  for (let i = 0; i < 34; i++) {
    const a = t * 0.22 + i * 1.9;
    const rx = W * 0.5 + Math.cos(a + i) * (W * 0.36 * (0.3 + (i % 5) * 0.16));
    const ry = H * 0.52 + Math.sin(a * 0.8 + i * 0.7) * (H * 0.34 * (0.3 + (i % 4) * 0.2));
    const tw = 0.35 + 0.65 * Math.sin(t * 2.5 + i * 2.1);
    g.globalAlpha = tw * 0.75;
    R(g, Math.round(rx), Math.round(ry), i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1, cols[i % cols.length]);
  }
  g.restore();
};

// =====================================================
//  电视后台播放：低像素 CRT 萤幕 + 影院氛围光效（Ambilight + 体积光扇 + 木地板倒影 + 家具/人物轮廓光）
// =====================================================
Interior.drawTVRoomLight = function (g, tvX, tvY, tvLight, pxCanvas, lightsOn, t, watchers = []) {
  if (!tvLight) return;
  const sc = Interior.art.tvScreen || { x: -17, y: -38, w: 34, h: 15 };
  const sx = tvX + sc.x, sy = tvY + sc.y, sw = sc.w, sh = sc.h;
  const cx = sx + sw * 0.5, cy = sy + sh * 0.5;
  const lum = tvLight.lum;
  const modeK = lightsOn ? 0.34 : 1.0;
  const str = lum * modeK;

  g.save();
  // 1) 在光照乘法之后重绘高清自发光低像素 CRT 屏幕，确保暗室中画面通透明亮、不发灰！
  if (pxCanvas) {
    g.imageSmoothingEnabled = false;
    g.drawImage(pxCanvas, sx, sy, sw, sh);
  }
  // 屏幕内沿极细萤光边与闪烁电源绿灯
  g.strokeStyle = `rgba(${tvLight.center},${(0.35 * lum).toFixed(3)})`;
  g.lineWidth = 1;
  g.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1);
  const ledX = tvX + 15, ledY = tvY - 22;
  P(g, ledX, ledY, tvLight.paused ? '#ffe078' : '#8cffb0');

  // 1b) 沙发背后柔焦双层半影投影（夜晚暗室明显、白天柔和克制，边缘自然羽化不生硬！）
  if (!lightsOn) {
    const dk = typeof Game !== 'undefined' && Game.darkness ? Game.darkness() : 0.85;
    const shStrength = U.clamp((dk - 0.35) / 0.55, 0.28, 1) * lum;
    const drawShadow = (dxTop, dxBot, endY, a0, a1) => {
      const shGrad = g.createLinearGradient(0, 125, 0, endY);
      shGrad.addColorStop(0, `rgba(12, 14, 34, ${(a0 * shStrength).toFixed(3)})`);
      shGrad.addColorStop(0.55, `rgba(12, 14, 34, ${(a1 * shStrength).toFixed(3)})`);
      shGrad.addColorStop(1, 'rgba(12, 14, 34, 0)');
      g.fillStyle = shGrad;
      g.beginPath();
      g.moveTo(151 - dxTop, 125); g.lineTo(201 + dxTop, 125);
      g.lineTo(209 + dxBot, endY); g.lineTo(143 - dxBot, endY);
      g.closePath();
      g.fill();
    };
    drawShadow(3, 12, 158, 0.14, 0.06); // 外层柔和半影
    drawShadow(0, 4, 148, 0.22, 0.09);  // 内层柔焦本影
  }

  // 2) 加色模式：全屋电影氛围光层次
  g.globalCompositeOperation = 'lighter';

  // 2a) 电源灯微光晕
  const ledCol = tvLight.paused ? '255,216,105' : '118,255,168';
  const ledGrd = g.createRadialGradient(ledX + 0.5, ledY + 0.5, 0, ledX + 0.5, ledY + 0.5, 4);
  ledGrd.addColorStop(0, `rgba(${ledCol},${(0.45 * modeK).toFixed(3)})`);
  ledGrd.addColorStop(1, `rgba(${ledCol},0)`);
  g.fillStyle = ledGrd;
  g.fillRect(ledX - 4, ledY - 4, 9, 9);

  // 2b) 萤幕本体柔光晕 + 左/右墙面 Ambilight 氛围溢光
  const addRad = (x, y, r, col, a) => {
    if (a <= 0.004) return;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, `rgba(${col},${a.toFixed(3)})`);
    grd.addColorStop(0.55, `rgba(${col},${(a * 0.42).toFixed(3)})`);
    grd.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = grd;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  addRad(cx, cy, 34, tvLight.center, 0.28 * str);
  addRad(sx - 6, cy + 4, 46, tvLight.left, 0.22 * str);
  addRad(sx + sw + 6, cy + 4, 48, tvLight.right, 0.23 * str);

  // 2c) 电影银幕前向体积光扇（内层核心光束 + 外层柔和漫射，左右分区染上实时画面色彩！）
  const botY = sy + sh;
  const drawCone = (x0, x1, bx0, bx1, endY, col, aTop, aMid) => {
    const grd = g.createLinearGradient(0, botY, 0, endY);
    grd.addColorStop(0, `rgba(${col},${aTop.toFixed(3)})`);
    grd.addColorStop(0.5, `rgba(${col},${aMid.toFixed(3)})`);
    grd.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(x0, botY); g.lineTo(x1, botY);
    g.lineTo(bx1, endY); g.lineTo(bx0, endY);
    g.closePath();
    g.fill();
  };
  // 宽幅外漫射扇
  drawCone(sx - 2, sx + sw + 2, cx - 72, cx + 72, tvY + 86, tvLight.rgb, 0.13 * str, 0.065 * str);
  // 左侧 / 右侧分区色温羽翼
  drawCone(sx, cx, cx - 54, cx, tvY + 64, tvLight.left, 0.11 * str, 0.045 * str);
  drawCone(cx, sx + sw, cx, cx + 54, tvY + 64, tvLight.right, 0.11 * str, 0.045 * str);
  // 中央核心亮光锥（直达沙发前）
  drawCone(sx + 3, sx + sw - 3, cx - 34, cx + 34, tvY + 58, tvLight.center, 0.18 * str, 0.075 * str);

  // 2d) 实木地板柔光倒影（严格贴合 6px 木板缝隙，形成真实打蜡木地板的碎影反光！）
  const refColors = [tvLight.left, tvLight.center, tvLight.right];
  for (let row = 0; row < 7; row++) {
    const fy = 66 + row * 6;
    const falloff = Math.pow(1 - row / 7, 1.35);
    const halfW = 18 + row * 2.6;
    const segW = (halfW * 2) / 3;
    const baseA = (lightsOn ? 0.08 : 0.24) * lum * falloff;
    for (let s = 0; s < 3; s++) {
      const rx = cx - halfW + s * segW;
      // 柔和色块反射（避开每块地板底部 1px 接缝，保留木板质感！）
      g.fillStyle = `rgba(${refColors[s]},${(baseA * (s === 1 ? 1.15 : 0.85)).toFixed(3)})`;
      g.fillRect(Math.round(rx), fy, Math.ceil(segW), 4);
      // 木板上沿 1px 细微镜面高光条
      g.fillStyle = `rgba(255,252,248,${(baseA * 0.34).toFixed(3)})`;
      g.fillRect(Math.round(rx + 2), fy, Math.max(2, Math.floor(segW - 4)), 1);
    }
  }

  // 2e) 家具受光高光描边（电视柜顶沿、旁侧绿植左缘、照片墙左框、沙发顶沿与抱枕！）
  // 电视柜顶沿三段受光反光
  const cabY = tvY - 19;
  for (let s = 0; s < 3; s++) {
    g.fillStyle = `rgba(${refColors[s]},${(0.42 * str).toFixed(3)})`;
    g.fillRect(tvX - 24 + s * 16, cabY, 16, 1);
    g.fillStyle = `rgba(${refColors[s]},${(0.18 * str).toFixed(3)})`;
    g.fillRect(tvX - 24 + s * 16, cabY + 1, 16, 2);
  }
  // 右侧盆栽朝向电视的叶片边缘高光
  g.fillStyle = `rgba(${tvLight.right},${(0.32 * str).toFixed(3)})`;
  g.fillRect(204, 42, 2, 3); g.fillRect(203, 46, 2, 4); g.fillRect(205, 51, 2, 3);
  // 照片墙左边框微弱反光
  g.fillStyle = `rgba(${tvLight.right},${(0.22 * str).toFixed(3)})`;
  g.fillRect(222, 15, 1, 12);
  // 沙发靠背顶沿 & 两只抱枕受光轮廓线（面向电视一侧）
  g.fillStyle = `rgba(${tvLight.center},${(0.28 * str).toFixed(3)})`;
  g.fillRect(152, 105, 48, 2);
  g.fillStyle = `rgba(${tvLight.left},${(0.24 * str).toFixed(3)})`;
  g.fillRect(158, 102, 10, 2);
  g.fillStyle = `rgba(${tvLight.right},${(0.24 * str).toFixed(3)})`;
  g.fillRect(182, 103, 10, 2);

  // 2f) 观影区人物柔光描边（窝在沙发上或站在电视前时，发顶与脸颊染上温柔电影光！）
  for (const w of watchers) {
    if (w.x < 118 || w.x > 234 || w.y < 66 || w.y > 144) continue;
    const dist = Math.hypot(w.x - cx, (w.y - 14) - botY);
    const atten = U.clamp(1 - dist / 108, 0.22, 1);
    const wCol = w.x < cx - 12 ? tvLight.left : w.x > cx + 12 ? tvLight.right : tvLight.center;
    addRad(w.x, w.y - 15, 16, wCol, 0.25 * str * atten);
    // 头顶面向电视的一缕轻盈发丝轮廓高光
    g.fillStyle = `rgba(${wCol},${(0.38 * str * atten).toFixed(3)})`;
    g.fillRect(Math.round(w.x - 4), Math.round(w.y - 20), 8, 1);
  }

  // 2g) 关灯暗房影院光锥里的温柔漂浮微尘
  if (!lightsOn) {
    for (let i = 0; i < 12; i++) {
      const u = U.hash2(i * 13, 37);
      const v = (U.hash2(i * 19, 41) + t * 0.042 * (0.55 + (i % 3) * 0.25)) % 1;
      const mx = U.lerp(U.lerp(sx + 2, sx + sw - 2, u), U.lerp(cx - 48, cx + 48, u), v) + Math.sin(t * 1.5 + i * 2.2) * 2.2;
      const my = U.lerp(botY + 4, tvY + 62, v);
      const tw = 0.3 + 0.7 * Math.sin(t * 2.4 + i * 1.7);
      const mCol = u < 0.33 ? tvLight.left : u > 0.66 ? tvLight.right : tvLight.center;
      g.fillStyle = `rgba(${mCol},${(tw * 0.55 * lum).toFixed(3)})`;
      g.fillRect(Math.round(mx), Math.round(my), 1, 1);
    }
  }
  g.restore();
};
