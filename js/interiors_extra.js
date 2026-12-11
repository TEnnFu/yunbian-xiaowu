'use strict';
// =====================================================
//  4 座全新可进入标志性建筑室内空间（InteriorsExtra）
//  1) greenhouse  — 玻璃浪漫花房（玻璃穹顶天光 + 星露泉 + 缤纷花床 + 赏花长椅）
//  2) cafe        — 海风木屋咖啡馆（观海落地窗 + 咖啡吧台 + 甜品柜 + 双人窗边卡座）
//  3) observatory — 樱林天文观星台（星座马赛克地砖 + 旋转太阳系仪 + 巨型黄铜望远镜）
//  4) clocktower  — 云边大钟楼（转动金色钟表齿轮 + 摆锤 + 编年史书架 + 通往钟顶观景台楼梯）
// =====================================================
const InteriorsExtra = {};

// ------------------- 1. 玻璃浪漫花房（20x14） -------------------
World.buildGreenhouse = function () {
  const TW = 20, TH = 14, PW = TW * TILE, PH = TH * TILE;
  const m = {
    name: 'greenhouse', tw: TW, th: TH, pw: PW, ph: PH, indoor: true, isGlass: true,
    solid: new Uint8Array(TW * TH), baseSolid: new Uint8Array(TW * TH), water: new Uint8Array(TW * TH),
    objects: [], interact: [], lights: [],
  };
  const gcv = U.canvas(PW, PH), g = gcv.ctx;
  R(g, 0, 0, PW, PH, '#243038');
  // 陶红与暖米交错复古温室石砖地板
  for (let ty = 3; ty < TH - 1; ty++) for (let tx = 1; tx < TW - 1; tx++) {
    const alt = (tx + ty) % 2 === 0;
    const x = tx * TILE, y = ty * TILE;
    R(g, x, y, TILE, TILE, alt ? '#e4cdb6' : '#d8bea6');
    R(g, x, y, TILE, 1, alt ? '#f4e4d4' : '#e8d2be');
    R(g, x, y + TILE - 1, TILE, 1, '#bfa28c');
    R(g, x + TILE - 1, y, 1, TILE, '#bfa28c');
  }
  // 北侧通透弧形维多利亚玻璃幕墙 + 暖陶红矮砖护墙（与室外外观 1:1 统一！）
  R(g, 16, 0, PW - 32, 38, '#a6dcf0');
  R(g, 16, 38, PW - 32, 10, '#d49a82'); R(g, 16, 38, PW - 32, 2, '#f8ece4');
  for (let y = 41; y < 48; y += 3) {
    R(g, 16, y, PW - 32, 1, '#b67c68');
    for (let x = 20 + ((y % 6) ? 4 : 0); x < PW - 20; x += 10) R(g, x, y, 1, 3, '#b67c68');
  }
  // 侧墙与底部白色铸铁玻璃框
  R(g, 0, 0, 16, PH, '#6e8896'); R(g, 14, 0, 2, PH, '#f6f2fa');
  R(g, PW - 16, 0, 16, PH, '#6e8896'); R(g, PW - 16, 0, 2, PH, '#f6f2fa');
  R(g, 0, PH - 16, PW, 16, '#6e8896'); R(g, 0, PH - 16, PW, 2, '#f6f2fa');
  // 入口木门垫
  R(g, 144, PH - 16, 32, 16, '#5a443c'); R(g, 146, PH - 18, 28, 10, '#c98c55');

  // 墙脚与花坛底部深度 AO 阴影（立体感！）
  R(g, 16, 48, PW - 32, 3, 'rgba(26,32,38,0.28)');
  R(g, 16, 48, 3, PH - 64, 'rgba(26,32,38,0.18)');
  R(g, PW - 19, 48, 3, PH - 64, 'rgba(26,32,38,0.18)');
  // 四座错落对称的奢华温室鲜花木槽花坛
  const beds = [
    { x: 26, y: 66, w: 86, h: 42, fls: ['#ff6e98', '#ffb6ce', '#ffffff', '#ffd452'] },
    { x: 208, y: 66, w: 86, h: 42, fls: ['#70b4f8', '#c69cff', '#ffffff', '#9ce8ff'] },
    { x: 26, y: 142, w: 86, h: 38, fls: ['#ffd23f', '#ff9260', '#ff7aa4', '#fff0b8'] },
    { x: 208, y: 142, w: 86, h: 38, fls: ['#c892ff', '#ff8eb6', '#98e8d4', '#fff6a8'] },
  ];
  for (const b of beds) {
    R(g, b.x - 1, b.y + b.h + 1, b.w + 4, 4, 'rgba(26,20,30,0.28)');
    R(g, b.x - 2, b.y - 2, b.w + 4, b.h + 4, OUT);
    R(g, b.x, b.y, b.w, b.h, '#9c6440');
    R(g, b.x, b.y, b.w, 3, '#d99e66');
    R(g, b.x + 4, b.y + 4, b.w - 8, b.h - 8, '#5a4032');
    for (let fy = b.y + 9; fy < b.y + b.h - 7; fy += 9) {
      for (let fx = b.x + 10; fx < b.x + b.w - 8; fx += 12) {
        ellFill(g, fx, fy + 1, 5, 3.5, '#3e8c4c'); ellFill(g, fx - 1, fy, 3.2, 2.2, '#62b866');
        const col = b.fls[(fx + fy) % b.fls.length];
        R(g, fx - 2, fy - 2, 4, 3, col); P(g, fx, fy - 2, '#ffffff');
      }
    }
  }
  // 中央星露石泉池（发光蔚蓝花泉！）
  ellFill(g, 160, 126, 28, 18, OUT);
  ellFill(g, 160, 126, 26, 16, '#dcd2d8');
  ellFill(g, 160, 125, 22, 13, '#68cce8');
  ellFill(g, 160, 124, 15, 8, '#a4e8ff');
  ellFill(g, 160, 122, 5, 3, '#f2eef4');
  // 角落手写植物志木桌
  R(g, 146, 52, 28, 16, OUT); R(g, 147, 53, 26, 14, '#c98c55'); R(g, 147, 53, 26, 2, '#e8b67c');
  R(g, 153, 56, 12, 8, '#fff8ec'); R(g, 159, 56, 1, 8, '#c8b4a0'); P(g, 166, 59, '#ff7aa4');

  m.ground = gcv;
  m.kindAt = () => 8; // stone/tile
  m.isWaterPx = () => false;
  const setS = (tx, ty, v = 1) => { if (tx >= 0 && ty >= 0 && tx < TW && ty < TH) { m.solid[ty * TW + tx] = v; m.baseSolid[ty * TW + tx] = v; } };
  for (let ty = 0; ty < TH; ty++) for (let tx = 0; tx < TW; tx++) {
    if (ty <= 2 || tx === 0 || tx === TW - 1 || ty === TH - 1) setS(tx, ty);
  }
  setS(9, 13, 0); setS(10, 13, 0);
  // 碰撞区：4 花坛 + 中央星露泉 + 北侧植物志桌
  for (let tx = 1; tx <= 6; tx++) { setS(tx, 4); setS(tx, 5); setS(tx, 6); setS(tx, 9); setS(tx, 10); }
  for (let tx = 13; tx <= 18; tx++) { setS(tx, 4); setS(tx, 5); setS(tx, 6); setS(tx, 9); setS(tx, 10); }
  setS(9, 7); setS(10, 7); setS(9, 8); setS(10, 8);
  setS(9, 3); setS(10, 3);

  m.objects.push({ type: 'spr', spr: Art.bench, x: 160, y: 176 });
  setS(9, 10); setS(10, 10);

  m.lights.push(
    { x: 160, y: 124, r: 78, c: 'aqua' },
    { x: 70, y: 84, r: 70, c: 'warm' },
    { x: 250, y: 84, r: 70, c: 'warm' },
    { x: 160, y: 56, r: 85, c: 'ceiling' }
  );
  m.interact.push(
    { x: 132, y: 104, w: 56, h: 42, label: '汲取星露泉（自动浇遍全田）', action: 'greenhouseDew' },
    { x: 140, y: 48, w: 40, h: 28, label: '翻阅《云边植物志》', action: 'greenhouseBook' },
    { x: 138, y: 158, w: 44, h: 28, label: '在玻璃花房小憩', action: 'sitGreenhouse' },
    { x: 142, y: PH - 18, w: 36, h: 18, label: '离开玻璃花房', action: 'exitGreenhouse', auto: 'down' }
  );
  m.spawnDoor = { x: 160, y: PH - 26, dir: 'up' };
  return m;
};

// ------------------- 2. 海风木屋咖啡馆（20x14） -------------------
World.buildCafe = function () {
  const TW = 20, TH = 14, PW = TW * TILE, PH = TH * TILE;
  const m = {
    name: 'cafe', tw: TW, th: TH, pw: PW, ph: PH, indoor: true,
    solid: new Uint8Array(TW * TH), baseSolid: new Uint8Array(TW * TH), water: new Uint8Array(TW * TH),
    objects: [], interact: [], lights: [], servedDrink: null,
  };
  const gcv = U.canvas(PW, PH), g = gcv.ctx;
  R(g, 0, 0, PW, PH, '#2a2030');
  // 蜜糖色咖啡馆温润木地板 + 墙角 AO 阴影 + 入口米白编织圆毯（参考图 1！）
  for (let y = 48; y < PH - 16; y += 6) {
    R(g, 16, y, PW - 32, 6, ((y / 6) % 2) ? '#c28850' : '#ce945c');
    R(g, 16, y, PW - 32, 1, '#e2b27c');
    R(g, 16, y + 5, PW - 32, 1, '#986438');
    for (let x = 24 + ((y * 7) % 24); x < PW - 20; x += 34) {
      R(g, x, y, 1, 6, '#966238');
      R(g, x + 8, y + 3, 6, 1, '#aa7244');
    }
  }
  R(g, 16, 48, PW - 32, 3, 'rgba(34,20,30,0.34)');
  R(g, 16, 51, PW - 32, 2, 'rgba(34,20,30,0.16)');
  R(g, 16, 48, 3, PH - 64, 'rgba(34,20,30,0.22)');
  R(g, PW - 19, 48, 3, PH - 64, 'rgba(34,20,30,0.22)');
  // 温暖编织椭圆地毯（入口与中央吧台之间，参考图 1 质感！）
  ellFill(g, 160, 152, 46, 20, '#b49276'); ellFill(g, 160, 152, 44, 18, '#f4e4cc');
  ellFill(g, 160, 152, 38, 14, '#dec0a0'); ellFill(g, 160, 152, 35, 12, '#fff5e4');
  // 暖砖纹咖啡馆背景墙 + 浅蓝护墙板 + 墙面海景微型挂画（图 1 咖啡厅味！）
  R(g, 16, 0, PW - 32, 48, '#f6e4d2');
  for (let y = 4; y < 32; y += 4) {
    R(g, 16, y + 3, PW - 32, 1, '#e2cbb6');
    for (let x = 16 + ((y / 4) % 2) * 5; x < PW - 16; x += 10) R(g, x, y, 1, 4, '#e2cbb6');
  }
  // 两侧微型海景小挂画
  for (const gx of [96, 212]) {
    R(g, gx, 11, 12, 14, '#5a3826'); R(g, gx + 1, 12, 10, 12, '#fff6ea');
    R(g, gx + 2, 13, 8, 5, '#74b4e2'); R(g, gx + 2, 18, 8, 5, '#3a6ea4'); P(g, gx + 6, 15, '#ffe888');
  }
  R(g, 16, 32, PW - 32, 16, '#74aad0'); R(g, 16, 32, PW - 32, 2, '#a4d0ee'); R(g, 16, 46, PW - 32, 2, '#4a7a9e');
  R(g, 0, 0, 16, PH, '#6e5a64'); R(g, 14, 0, 2, PH, '#9c8692');
  R(g, PW - 16, 0, 16, PH, '#6e5a64'); R(g, PW - 16, 0, 2, PH, '#9c8692');
  R(g, 0, PH - 16, PW, 16, '#6e5a64'); R(g, 0, PH - 16, PW, 2, '#9c8692');
  R(g, 144, PH - 16, 32, 16, '#5a4038'); R(g, 146, PH - 18, 28, 10, '#c98c55');

  // 墙上两扇观海大窗框架（实时海景由 drawCafeDynamic 绘制！）
  m.seaWindows = [{ x: 32, y: 8, w: 52, h: 26 }, { x: 236, y: 8, w: 52, h: 26 }];
  // 黑板手写菜单（挂在正中北墙）
  R(g, 118, 6, 84, 26, OUT); R(g, 119, 7, 82, 24, '#8a5a3c'); R(g, 122, 10, 76, 18, '#2d4038');
  R(g, 128, 14, 28, 2, '#fff4d4'); R(g, 128, 19, 44, 1, '#b8e8d0'); R(g, 128, 23, 36, 1, '#ffb8cc');
  R(g, 174, 13, 18, 12, '#ffd468'); R(g, 176, 15, 14, 8, '#2d4038'); P(g, 183, 19, '#ff8ca8');

  // 咖啡吧台投影 + 吧台（北侧正中 x = 96..224, y = 58..82）+ 意式咖啡机 + 甜品玻璃柜
  R(g, 97, 81, 128, 4, 'rgba(30,18,26,0.34)');
  R(g, 96, 56, 128, 26, OUT);
  R(g, 97, 57, 126, 7, '#f0c890'); R(g, 97, 64, 126, 17, '#a86b3d');
  for (let x = 106; x < 216; x += 12) R(g, x, 66, 2, 13, '#84502e');
  // 亮银意式咖啡机
  R(g, 110, 44, 22, 17, OUT); R(g, 111, 45, 20, 15, '#c8d0dc'); R(g, 113, 47, 16, 4, '#5a6272');
  R(g, 115, 53, 5, 5, '#fff8f0'); R(g, 122, 53, 5, 5, '#fff8f0'); P(g, 128, 46, '#ff6878');
  // 玻璃甜品柜（草莓蛋糕、可颂、布丁）
  R(g, 174, 46, 38, 16, OUT); R(g, 175, 47, 36, 14, '#cceeff');
  R(g, 178, 54, 8, 5, '#fff6f0'); R(g, 178, 54, 8, 2, '#ff7898'); // 草莓蛋糕
  R(g, 190, 55, 7, 4, '#e69c4c'); // 牛角包
  R(g, 201, 54, 7, 5, '#ffe078'); R(g, 202, 53, 5, 2, '#a85a32'); // 焦糖布丁

  // 两套浪漫原木双人咖啡卡座（带柔和落地投影！）
  const drawBooth = (tx, ty) => {
    R(g, tx - 32, ty + 9, 64, 4, 'rgba(30,18,26,0.28)');
    // 桌子
    R(g, tx - 18, ty - 12, 36, 22, OUT);
    R(g, tx - 17, ty - 11, 34, 16, '#e2ad74'); R(g, tx - 17, ty - 11, 34, 2, '#f6d4a0');
    R(g, tx - 17, ty + 5, 34, 4, '#a86b3d');
    // 桌布小花瓶
    R(g, tx - 3, ty - 8, 6, 6, '#9ed8f4'); P(g, tx - 1, ty - 10, '#ff7aa4'); P(g, tx + 1, ty - 9, '#ffd458');
    // 左右高背绒布卡座凳
    R(g, tx - 32, ty - 10, 12, 20, OUT); R(g, tx - 31, ty - 9, 10, 18, '#f094ac'); R(g, tx - 31, ty - 9, 3, 18, '#c86480');
    R(g, tx + 20, ty - 10, 12, 20, OUT); R(g, tx + 21, ty - 9, 10, 18, '#82b6e6'); R(g, tx + 28, ty - 9, 3, 18, '#5a8cc0');
  };
  drawBooth(64, 134);
  drawBooth(256, 134);
  // 角落温柔落地绿植与黑胶音响角
  if (Interior.art.plant2) {
    m.objects.push({ type: 'spr', spr: Interior.art.plant2, x: 34, y: 78 });
    m.objects.push({ type: 'spr', spr: Interior.art.plant2, x: 286, y: 78 });
  }

  m.ground = gcv;
  m.kindAt = () => 9; // wood
  m.isWaterPx = () => false;
  const setS = (tx, ty, v = 1) => { if (tx >= 0 && ty >= 0 && tx < TW && ty < TH) { m.solid[ty * TW + tx] = v; m.baseSolid[ty * TW + tx] = v; } };
  for (let ty = 0; ty < TH; ty++) for (let tx = 0; tx < TW; tx++) {
    if (ty <= 2 || tx === 0 || tx === TW - 1 || ty === TH - 1) setS(tx, ty);
  }
  setS(9, 13, 0); setS(10, 13, 0);
  for (let tx = 6; tx <= 13; tx++) { setS(tx, 3); setS(tx, 4); } // 咖啡吧台
  for (let tx = 2; tx <= 5; tx++) { setS(tx, 7); setS(tx, 8); }  // 左卡座
  for (let tx = 14; tx <= 17; tx++) { setS(tx, 7); setS(tx, 8); } // 右卡座
  setS(2, 4); setS(17, 4);

  m.lights.push(
    { x: 160, y: 60, r: 95, c: 'warm' },
    { x: 64, y: 126, r: 72, c: 'warm' },
    { x: 256, y: 126, r: 72, c: 'warm' },
    { x: 160, y: 136, r: 120, c: 'ceiling' }
  );
  m.interact.push(
    { x: 100, y: 56, w: 120, h: 36, label: '点海风咖啡 & 甜品', action: 'cafeOrder' },
    { x: 28, y: 112, w: 72, h: 48, label: '坐窗边卡座喝下午茶', action: 'sitCafeL' },
    { x: 220, y: 112, w: 72, h: 48, label: '坐海景卡座聊聊天', action: 'sitCafeR' },
    { x: 142, y: PH - 18, w: 36, h: 18, label: '离开海风咖啡馆', action: 'exitCafe', auto: 'down' }
  );
  m.spawnDoor = { x: 160, y: PH - 26, dir: 'up' };
  return m;
};

// ------------------- 3. 樱林天文观星台（20x14） -------------------
World.buildObservatory = function () {
  const TW = 20, TH = 14, PW = TW * TILE, PH = TH * TILE;
  const m = {
    name: 'observatory', tw: TW, th: TH, pw: PW, ph: PH, indoor: true, isDarkStone: true,
    solid: new Uint8Array(TW * TH), baseSolid: new Uint8Array(TW * TH), water: new Uint8Array(TW * TH),
    objects: [], interact: [], lights: [],
  };
  const gcv = U.canvas(PW, PH), g = gcv.ctx;
  R(g, 0, 0, PW, PH, '#161830');
  // 深蓝夜空石板地板 + 墙角深度 AO 阴影 + 中央金色十二星盘罗盘镶嵌！
  for (let ty = 3; ty < TH - 1; ty++) for (let tx = 1; tx < TW - 1; tx++) {
    const x = tx * TILE, y = ty * TILE;
    R(g, x, y, TILE, TILE, (tx + ty) % 2 ? '#2a2e52' : '#232746');
    R(g, x, y, TILE, 1, '#363b66');
    R(g, x, y + TILE - 1, TILE, 1, '#181b34');
  }
  R(g, 16, 48, PW - 32, 4, 'rgba(10,12,26,0.45)');
  R(g, 16, 48, 3, PH - 64, 'rgba(10,12,26,0.30)');
  R(g, PW - 19, 48, 3, PH - 64, 'rgba(10,12,26,0.30)');
  // 华丽金色星盘地板马赛克（cx=160, cy=124）
  g.strokeStyle = '#d9b25e'; g.lineWidth = 1.5;
  g.beginPath(); g.ellipse(160, 126, 62, 42, 0, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.ellipse(160, 126, 44, 29, 0, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(217,178,94,0.45)'; g.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    g.beginPath(); g.moveTo(160 + Math.cos(a) * 16, 126 + Math.sin(a) * 11);
    g.lineTo(160 + Math.cos(a) * 62, 126 + Math.sin(a) * 42); g.stroke();
  }
  // 弧形奶油雕石墙与黄铜星芒赤道带（与室外天文台外观 1:1 统一！）
  R(g, 16, 0, PW - 32, 48, '#383d66');
  R(g, 16, 34, PW - 32, 14, '#565c8a');
  for (let x = 16; x < PW - 16; x += 20) R(g, x, 0, 1, 48, '#282c4e');
  R(g, 16, 34, PW - 32, 3, '#c89844'); R(g, 16, 34, PW - 32, 1, '#fff0b0');
  R(g, 16, 45, PW - 32, 3, '#c89844');
  // 左右复古天文书架与黄铜星月圆窗（呼应外观两扇圆窗！）
  R(g, 26, 12, 48, 32, OUT); R(g, 27, 13, 46, 30, '#6b432d');
  for (let row = 0; row < 2; row++) {
    R(g, 30, 16 + row * 12, 40, 9, '#3e261c');
    for (let x = 32; x < 68; x += 4) R(g, x, 17 + row * 12, 3, 8, ['#8ec4ff', '#d9a441', '#c882ff', '#e86882'][x % 4]);
  }
  R(g, 246, 12, 48, 32, OUT); R(g, 247, 13, 46, 30, '#6b432d');
  for (let row = 0; row < 2; row++) {
    R(g, 250, 16 + row * 12, 40, 9, '#3e261c');
    for (let x = 252; x < 288; x += 4) R(g, x, 17 + row * 12, 3, 8, ['#ffd458', '#78c4f8', '#b88aff', '#f08aa6'][x % 4]);
  }
  for (const wx of [96, 224]) {
    ellFill(g, wx, 20, 8, 8, '#c89844'); ellFill(g, wx, 20, 6, 6, '#141a3e');
    R(g, wx - 6, 20, 13, 1, '#c89844'); R(g, wx, 14, 1, 13, '#c89844');
  }
  // 中央穹顶观星天窗框（实时天色与繁星由 drawDynamic 渲染！）
  R(g, 122, 2, 76, 38, '#c89844'); R(g, 124, 4, 72, 34, '#101432');
  R(g, 0, 0, 16, PH, '#202240'); R(g, PW - 16, 0, 16, PH, '#202240'); R(g, 0, PH - 16, PW, 16, '#202240');
  R(g, 144, PH - 16, 32, 16, '#483a4e'); R(g, 146, PH - 18, 28, 10, '#8a6850');

  // 巨型黄铜天文望远镜基座（正中偏北 cx=160, cy=90）
  ellFill(g, 160, 96, 18, 8, '#4a4e72'); ellFill(g, 160, 94, 15, 6, '#7a7ea6');
  R(g, 156, 72, 8, 22, '#62668c'); R(g, 157, 72, 2, 22, '#9ca2cc');
  // 倾斜指向穹顶的巨型黄铜镜筒！
  for (let i = 0; i < 28; i++) {
    const x = 148 + i, y = 76 - Math.round(i * 0.75);
    R(g, x, y, 7, 7, '#a87828');
    R(g, x + 1, y + 1, 5, 4, '#e6b852');
    P(g, x + 2, y + 1, '#fff4b8');
  }
  // 左侧星盘仪圆桌（太阳系仪动态行星由 drawObservatoryDynamic 渲染！）
  ellFill(g, 64, 134, 16, 10, OUT); ellFill(g, 64, 133, 15, 9, '#8a5a3c'); ellFill(g, 64, 132, 13, 7, '#222854');

  m.ground = gcv;
  m.kindAt = () => 8; // stone
  m.isWaterPx = () => false;
  const setS = (tx, ty, v = 1) => { if (tx >= 0 && ty >= 0 && tx < TW && ty < TH) { m.solid[ty * TW + tx] = v; m.baseSolid[ty * TW + tx] = v; } };
  for (let ty = 0; ty < TH; ty++) for (let tx = 0; tx < TW; tx++) {
    if (ty <= 2 || tx === 0 || tx === TW - 1 || ty === TH - 1) setS(tx, ty);
  }
  setS(9, 13, 0); setS(10, 13, 0);
  setS(9, 5); setS(10, 5); setS(9, 6); setS(10, 6); // 望远镜基座
  setS(3, 8); setS(4, 8); // 太阳系仪桌

  m.lights.push(
    { x: 160, y: 74, r: 95, c: 'crystal' },
    { x: 64, y: 128, r: 58, c: 'warm' },
    { x: 256, y: 92, r: 64, c: 'aqua' },
    { x: 160, y: 146, r: 90, c: 'crystal' }
  );
  m.interact.push(
    { x: 136, y: 66, w: 50, h: 46, label: '透过巨型望远镜观星（特写）', action: 'openTelescope', focus: { x: 160, y: 72 } },
    { x: 42, y: 114, w: 46, h: 40, label: '拨动黄金太阳系仪', action: 'orrery' },
    { x: 24, y: 40, w: 54, h: 24, label: '翻阅星空星图集', action: 'starBook' },
    { x: 142, y: PH - 18, w: 36, h: 18, label: '离开天文台', action: 'exitObservatory', auto: 'down' }
  );
  m.spawnDoor = { x: 160, y: PH - 26, dir: 'up' };
  return m;
};

// ------------------- 4. 云边大钟楼内部（18x14） -------------------
World.buildClockTower = function () {
  const TW = 18, TH = 14, PW = TW * TILE, PH = TH * TILE;
  const m = {
    name: 'clocktower', tw: TW, th: TH, pw: PW, ph: PH, indoor: true,
    solid: new Uint8Array(TW * TH), baseSolid: new Uint8Array(TW * TH), water: new Uint8Array(TW * TH),
    objects: [], interact: [], lights: [],
  };
  const gcv = U.canvas(PW, PH), g = gcv.ctx;
  R(g, 0, 0, PW, PH, '#261e2a');
  // 古典橡木地板 + 深木纹与墙角 AO 阴影
  for (let y = 48; y < PH - 16; y += 6) {
    R(g, 16, y, PW - 32, 6, ((y / 6) % 2) ? '#ae7848' : '#ba8250');
    R(g, 16, y, PW - 32, 1, '#d29c68');
    R(g, 16, y + 5, PW - 32, 1, '#845430');
    for (let x = 22 + ((y * 5) % 28); x < PW - 20; x += 32) R(g, x, y, 1, 6, '#845430');
  }
  R(g, 16, 48, PW - 32, 4, 'rgba(26,16,24,0.38)');
  R(g, 16, 48, 3, PH - 64, 'rgba(26,16,24,0.25)');
  R(g, PW - 19, 48, 3, PH - 64, 'rgba(26,16,24,0.25)');
  // 温暖错缝砂岩砖石墙与橡木立柱
  R(g, 16, 0, PW - 32, 48, '#e2d0be');
  for (let y = 6; y < 44; y += 6) {
    R(g, 16, y, PW - 32, 1, '#c8b29e');
    for (let x = 16 + ((y / 6) % 2) * 8; x < PW - 16; x += 16) R(g, x, y - 5, 1, 5, '#c8b29e');
  }
  for (let x = 16; x < PW - 16; x += 48) { R(g, x, 0, 6, 48, '#7a4e32'); R(g, x + 1, 0, 1, 48, '#a6704c'); }
  // 墙面温暖壁灯与小镇古地图
  R(g, 28, 12, 26, 18, '#6e4228'); R(g, 30, 14, 22, 14, '#f2e4c8'); R(g, 34, 18, 12, 4, '#6aa078'); R(g, 32, 23, 18, 3, '#5898c8');
  R(g, 232, 12, 26, 18, '#6e4228'); R(g, 234, 14, 22, 14, '#2c3258'); R(g, 241, 18, 8, 8, '#ffd468');
  R(g, 0, 0, 16, PH, '#64525c'); R(g, PW - 16, 0, 16, PH, '#64525c'); R(g, 0, PH - 16, PW, 16, '#64525c');
  R(g, 128, PH - 16, 32, 16, '#5a4038'); R(g, 130, PH - 18, 28, 10, '#c98c55');

  // 中央红毯直通钟顶楼梯
  R(g, 124, 52, 40, PH - 72, '#b8485e'); R(g, 127, 52, 34, PH - 72, '#d85c74');
  R(g, 126, 52, 1, PH - 72, '#ffd468'); R(g, 161, 52, 1, PH - 72, '#ffd468');
  // 右侧螺旋木楼梯（通往钟楼顶层观景台与大铜钟！）
  R(g, 206, 54, 48, 56, OUT); R(g, 207, 55, 46, 54, '#8a5a3c');
  for (let y = 60; y < 106; y += 7) { R(g, 210, y, 40, 5, '#c98c55'); R(g, 210, y, 40, 1, '#e8b67c'); }
  R(g, 214, 48, 32, 8, '#ffd468'); // 「↑ 钟顶观景台」小金标牌
  // 左侧小镇编年史档案书桌
  R(g, 34, 72, 44, 24, OUT); R(g, 35, 73, 42, 22, '#a86b3d'); R(g, 35, 73, 42, 3, '#d99e66');
  R(g, 42, 78, 16, 10, '#fff6e6'); R(g, 62, 79, 8, 9, '#f4a6b8');

  m.ground = gcv;
  m.kindAt = () => 9; // wood
  m.isWaterPx = () => false;
  const setS = (tx, ty, v = 1) => { if (tx >= 0 && ty >= 0 && tx < TW && ty < TH) { m.solid[ty * TW + tx] = v; m.baseSolid[ty * TW + tx] = v; } };
  for (let ty = 0; ty < TH; ty++) for (let tx = 0; tx < TW; tx++) {
    if (ty <= 2 || tx === 0 || tx === TW - 1 || ty === TH - 1) setS(tx, ty);
  }
  setS(8, 13, 0); setS(9, 13, 0);
  setS(2, 4); setS(3, 4); setS(4, 4); setS(2, 5); setS(3, 5); setS(4, 5); // 档案桌
  setS(13, 3); setS(14, 3); setS(15, 3); setS(13, 4); setS(14, 4); setS(15, 4); // 楼梯上半段

  m.lights.push(
    { x: 144, y: 42, r: 96, c: 'warm' },
    { x: 56, y: 80, r: 64, c: 'warm' },
    { x: 228, y: 74, r: 72, c: 'warm' },
    { x: 144, y: 140, r: 105, c: 'ceiling' }
  );
  m.interact.push(
    { x: 202, y: 72, w: 56, h: 48, label: '登上钟楼顶层（敲钟 & 俯瞰山谷！）', action: 'enterBelltower' },
    { x: 28, y: 66, w: 56, h: 38, label: '阅读《云边小镇编年史》', action: 'clockBook' },
    { x: 120, y: 42, w: 48, h: 32, label: '聆听金色钟表齿轮', action: 'clockGears' },
    { x: 126, y: PH - 18, w: 36, h: 18, label: '离开云边钟楼', action: 'exitClockTower', auto: 'down' }
  );
  m.spawnDoor = { x: 144, y: PH - 26, dir: 'up' };
  return m;
};

// ---------- 4 座新室内专属动态细节渲染（同步四季、天色与室外天气，实现画内画外严格统一！） ----------
InteriorsExtra.drawDynamic = function (g, m, t, hour, weather) {
  const night = hour >= 19.5 || hour < 5.5;
  const sObj = (typeof Game !== 'undefined' && Game.season) ? Game.season() : SEASONS[0];
  const sky = Scenes.skyColors(hour);
  if (m.name === 'greenhouse') {
    // 北侧弧形玻璃幕墙：透出实时天空 + 四季室外树影 + 飘雪/红枫银杏/樱瓣/细雨！
    for (let y = 0; y < 38; y++) {
      let sc = U.mix(sky[0], sky[1], y / 38);
      if (weather === 'rain') sc = U.mix(sc, night ? '#1b2038' : '#7a8ea8', 0.35);
      R(g, 16, y, m.pw - 32, 1, sc);
    }
    if (night && weather !== 'rain') {
      for (let k = 0; k < 18; k++) P(g, 22 + (k * 17) % (m.pw - 44), 4 + (k * 7) % 22, k % 3 ? '#ffffff' : '#ffe8a0');
    }
    const fol1 = night ? '#263a48' : (sObj.id === 'winter' ? '#dbe8f6' : sObj.id === 'autumn' ? '#d86638' : sObj.id === 'spring' ? '#f6a8c0' : '#58aa68');
    const fol2 = night ? '#324a5c' : (sObj.id === 'winter' ? '#f2f8ff' : sObj.id === 'autumn' ? '#f2ba48' : sObj.id === 'spring' ? '#ffd0e0' : '#7ec87c');
    for (let x = 26; x < m.pw - 22; x += 28) {
      ellFill(g, x, 34, 12, 7, fol1); ellFill(g, x + 10, 35, 9, 6, fol2);
    }
    if (weather === 'rain' && sObj.id !== 'winter') {
      g.fillStyle = 'rgba(210,235,255,0.52)';
      for (let k = 0; k < 16; k++) {
        const rx = 20 + ((k * 23 + t * 20) % 280), ry = 2 + ((k * 13 + t * 52) % 34);
        g.fillRect(Math.floor(rx), Math.floor(ry), 1, 3);
      }
    } else if (sObj.id === 'winter') {
      for (let k = 0; k < 16; k++) P(g, Math.floor(20 + ((k * 21 + Math.sin(t + k) * 6 + 280) % 280)), Math.floor(2 + ((k * 11 + t * 14) % 34)), '#ffffff');
    } else if (sObj.id === 'autumn') {
      const ac = ['#e24838', '#f08c34', '#ffd046'];
      for (let k = 0; k < 10; k++) R(g, Math.floor(20 + ((k * 29 + t * 12) % 280)), Math.floor(2 + ((k * 13 + t * 10) % 34)), 2, 1, ac[k % 3]);
    }
    // 白色铸铁穹顶肋条覆于玻璃幕墙之上
    for (let x = 16; x <= m.pw - 16; x += 24) R(g, x, 0, 2, 38, '#f6f2fa');
    R(g, 16, 18, m.pw - 32, 2, '#f6f2fa');
    // 玻璃穹顶斜洒天光条 + 喷泉闪光 + 室内彩蝶！
    g.save();
    g.globalCompositeOperation = 'lighter';
    const rayCol = night ? '175,215,255' : (hour >= 16.5 && hour < 19.2) ? '255,205,148' : '255,252,226';
    const rayA = night ? 0.08 : (weather === 'rain' ? 0.06 : 0.14);
    for (let i = 0; i < 3; i++) {
      const bx = 46 + i * 96;
      g.fillStyle = `rgba(${rayCol},${rayA})`;
      g.beginPath(); g.moveTo(bx, 10); g.lineTo(bx + 36, 10); g.lineTo(bx + 54, 198); g.lineTo(bx + 10, 198); g.closePath(); g.fill();
    }
    g.restore();
    // 星露喷泉涟漪与水珠
    const ph = (t * 1.4) % 1;
    g.strokeStyle = `rgba(230,252,255,${(1 - ph) * 0.7})`; g.lineWidth = 0.8;
    g.beginPath(); g.ellipse(160, 124, 5 + ph * 14, 3 + ph * 8, 0, 0, Math.PI * 2); g.stroke();
    R(g, 159, Math.round(115 - Math.abs(Math.sin(t * 5)) * 5), 2, 2, '#e8ffff');
    // 2 只温室花间彩蝶
    for (let k = 0; k < 2; k++) {
      const bx = (k ? 250 : 72) + Math.sin(t * 1.1 + k * 3) * 30;
      const by = 82 + Math.cos(t * 1.6 + k * 2) * 14;
      const col = k ? '#a8d8ff' : '#ffb8d4';
      R(g, Math.round(bx) - 1, Math.round(by), 3, 2, col); P(g, Math.round(bx), Math.round(by), OUT);
    }
  } else if (m.name === 'cafe') {
    // 观海落地窗实时海景 + 窗顶蓝白条纹遮阳篷檐（与外观 1:1 统一！）+ 窗外雨雪！
    for (const r of m.seaWindows) {
      R(g, r.x - 2, r.y - 2, r.w + 4, r.h + 5, '#fff6f0');
      const hz = Math.round(r.h * 0.56);
      for (let j = 0; j < hz; j++) {
        let sc = U.mix(sky[0], sky[1], j / hz);
        if (weather === 'rain') sc = U.mix(sc, '#5a6c88', 0.32);
        R(g, r.x, r.y + j, r.w, 1, sc);
      }
      for (let j = hz; j < r.h; j++) R(g, r.x, r.y + j, r.w, 1, night ? '#1b2c5c' : (sObj.id === 'winter' ? '#4a88ba' : '#4aa8dc'));
      for (let k = 0; k < 5; k++) {
        const wx = r.x + ((k * 11 + t * 6) % (r.w - 4));
        R(g, Math.floor(wx), r.y + hz + 2 + (k % 3) * 3, 4, 1, night ? '#b8d4ff' : '#e6faff');
      }
      if (weather === 'rain' && sObj.id !== 'winter') {
        g.fillStyle = 'rgba(205,232,255,0.52)';
        for (let k = 0; k < 7; k++) g.fillRect(Math.floor(r.x + ((k * 9 + t * 14) % r.w)), Math.floor(r.y + ((k * 7 + t * 42) % r.h)), 1, 3);
      } else if (sObj.id === 'winter') {
        for (let k = 0; k < 6; k++) P(g, Math.floor(r.x + ((k * 9 + t * 4) % r.w)), Math.floor(r.y + ((k * 7 + t * 12) % r.h)), '#ffffff');
      }
      // 窗顶隐约可见的蓝白遮阳篷边缘
      for (let sx = 0; sx < r.w; sx += 5) R(g, r.x + sx, r.y, Math.min(5, r.w - sx), 3, (sx / 5) % 2 === 0 ? '#58a2e2' : '#ffffff');
      R(g, r.x + (r.w >> 1) - 1, r.y, 2, r.h, '#fff6f0');
    }
    // 吧台上方两盏暖黄吊灯微光（呼应外部橱窗温暖吊灯！）
    for (const lx of [128, 192]) {
      R(g, lx, 36, 1, 4, '#5a3a2c'); R(g, lx - 2, 40, 5, 2, '#ffe892');
    }
    // 咖啡机暖白蒸汽
    for (let k = 0; k < 3; k++) {
      const sy = 44 - ((t * 9 + k * 7) % 16);
      const sx = 120 + Math.sin(t * 2 + k) * 2;
      g.fillStyle = 'rgba(255,250,244,0.5)'; g.fillRect(Math.round(sx), Math.round(sy), 2, 2);
    }
    // 若已点饮品：在卡座桌上绘制热气腾腾的双人咖啡/苏打！
    if (m.servedDrink) {
      for (const [tx, ty] of [[64, 134], [256, 134]]) {
        R(g, tx - 11, ty - 5, 4, 5, '#ffffff'); R(g, tx - 10, ty - 4, 2, 2, m.servedDrink.col);
        R(g, tx + 7, ty - 5, 4, 5, '#ffffff'); R(g, tx + 8, ty - 4, 2, 2, m.servedDrink.col);
        const stY = Math.round(ty - 8 - ((t * 6) % 5));
        P(g, tx - 9, stY, 'rgba(255,255,255,0.65)'); P(g, tx + 9, stY, 'rgba(255,255,255,0.65)');
      }
    }
  } else if (m.name === 'observatory') {
    // 穹顶天窗与两扇圆窗实时映射外界天色与闪烁繁星！
    for (let j = 0; j < 34; j++) R(g, 124, 4 + j, 72, 1, U.mix(sky[0], sky[1], j / 34));
    if (night) {
      for (let k = 0; k < 22; k++) {
        if (Math.sin(t * 2.4 + k * 2.1) > -0.3) P(g, 127 + (k * 17) % 66, 6 + (k * 11) % 30, k % 3 ? '#ffffff' : '#ffe898');
      }
    } else {
      const cx0 = 126 + ((t * 4) % 72);
      g.save(); g.beginPath(); g.rect(124, 4, 72, 34); g.clip();
      ellFill(g, cx0, 16, 10, 4, 'rgba(255,255,255,0.75)');
      g.restore();
    }
    // 旋转中的精致黄金太阳系仪（左侧圆桌 cx=64, cy=130）
    const cx = 64, cy = 130;
    ellFill(g, cx, cy, 2.5, 2.5, '#ffe468'); P(g, cx, cy, '#ffffff');
    const planets = [[6, 1.8, '#9ec4ff'], [9.5, 1.1, '#ff9878'], [12.5, 0.65, '#d8a8ff']];
    for (const [rad, spd, col] of planets) {
      const a = t * spd;
      R(g, Math.round(cx + Math.cos(a) * rad), Math.round(cy + Math.sin(a) * rad * 0.55), 2, 2, col);
    }
    // 穹顶天窗微弱星光柱
    g.save(); g.globalCompositeOperation = 'lighter';
    g.fillStyle = night ? 'rgba(180,210,255,0.10)' : 'rgba(255,248,220,0.08)';
    g.beginPath(); g.moveTo(126, 38); g.lineTo(194, 38); g.lineTo(222, 174); g.lineTo(98, 174); g.closePath(); g.fill();
    g.restore();
  } else if (m.name === 'clocktower') {
    // 北墙三枚缓慢咬合转动的巨大金色钟表齿轮 + 摇晃摆锤！
    const drawGear = (cx, cy, r, ang, col) => {
      g.save();
      g.strokeStyle = col; g.lineWidth = 2;
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 8; i++) {
        const a = ang + i * Math.PI / 4;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (r + 2.5), cy + Math.sin(a) * (r + 2.5)); g.stroke();
      }
      ellFill(g, cx, cy, 2.5, 2.5, '#fff0b0');
      g.restore();
    };
    drawGear(144, 24, 13, t * 0.45, '#d9a441');
    drawGear(120, 30, 8, -t * 0.72, '#c88c38');
    drawGear(169, 30, 9, -t * 0.65, '#e8bc58');
    // 摇晃黄铜大钟摆
    const pa = Math.sin(t * 2.2) * 0.22;
    const px = 144 + Math.sin(pa) * 26, py = 24 + Math.cos(pa) * 26;
    g.strokeStyle = '#d9a441'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(144, 24); g.lineTo(px, py); g.stroke();
    ellFill(g, px, py, 4, 4, '#ffd458'); P(g, Math.round(px - 1), Math.round(py - 1), '#ffffff');
  }
};
