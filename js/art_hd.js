'use strict';
// =====================================================
//  Hi-Bit 2x 高精细像素美术工作室（ArtHD）
//  - 所有贴图均为 2x 原生高密度像素画（带 spr.hd = true），
//    绘制于 2x Hi-Bit 画布上 1:1 锐利呈现，像素密度提升 4 倍！
//  1) 40×56 高精细二次元角色引擎（柔和彩色内描边 + 6×7 渐层亮瞳 + 立体发丝与天使光环 + 学院领结百褶裙）
//  2) 2x 高精细建筑外观（玫瑰瓦小屋 / 欧式钟楼 / 维多利亚玻璃花房 / 海风咖啡馆 / 天文台 / 双檐凉亭 / 大灯塔）
//  3) 2x 高精细自然树冠（四季枫林/银杏/樱花/雪松/红梅）+ 2x 小橘猫 & 4 位动物居民
// =====================================================
const ArtHD = { cache: {} };

// 通用高精细绘制助手（与主画布共用 1x/2x 无缝兼容）
Art.drawSpr = function (g, s, x, y) {
  if (!s) return;
  if (s.hd) g.drawImage(s, x - s.ax, y - s.ay, s.width / 2, s.height / 2);
  else g.drawImage(s, x - s.ax, y - s.ay);
};

// 柔和彩色描边（避免纯黑锯齿，呈现现代高精像素动漫质感！）
ArtHD.outline = function (src, col = '#322236') {
  const w = src.width + 2, h = src.height + 2;
  const c = U.canvas(w, h), g = c.ctx;
  g.drawImage(src, 1, 1);
  const id = g.getImageData(0, 0, w, h), d = id.data;
  const a = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3] > 24 ? 1 : 0;
  const [or, og, ob] = U.hex(col);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (a[i]) continue;
    // 取相邻像素颜色与深紫褐混合，实现精致的“色相统一柔和外描边”！
    let nr = 0, ng = 0, nb = 0, cnt = 0;
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
        const j = ny * w + nx;
        if (a[j]) { nr += d[j * 4]; ng += d[j * 4 + 1]; nb += d[j * 4 + 2]; cnt++; }
      }
    }
    if (cnt > 0) {
      d[i * 4]     = Math.round((nr / cnt) * 0.28 + or * 0.72);
      d[i * 4 + 1] = Math.round((ng / cnt) * 0.28 + og * 0.72);
      d[i * 4 + 2] = Math.round((nb / cnt) * 0.28 + ob * 0.72);
      d[i * 4 + 3] = 255;
    }
  }
  g.putImageData(id, 0, 0);
  c.hd = true;
  return c;
};

ArtHD.flip = function (src) {
  const c = U.canvas(src.width, src.height);
  c.ctx.scale(-1, 1);
  c.ctx.drawImage(src, -src.width, 0);
  c.hd = src.hd;
  c.ax = src.ax; c.ay = src.ay;
  return c;
};

// 精致整数像素圆角矩形 / 椭圆 / 斜线
function hdPoly(g, pts, col) {
  g.fillStyle = col;
  g.beginPath();
  pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.closePath();
  g.fill();
}
function hdLine(g, x0, y0, x1, y1, col) {
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const steps = Math.max(dx, dy, 1);
  g.fillStyle = col;
  for (let i = 0; i <= steps; i++) {
    g.fillRect(Math.round(x0 + (x1 - x0) * i / steps), Math.round(y0 + (y1 - y0) * i / steps), 1, 1);
  }
}

// ===============================================================
//  1. 40×56 高精细二次元角色引擎（全 5 发型 × 4 朝向 × 流畅步态 + 眨眼！）
// ===============================================================
ArtHD.buildCharacter = function (app) {
  const O = Art.OPTIONS;
  const hc = O.hairColor[(app.hairColor || 0) % O.hairColor.length].c;
  const sk = O.skin[(app.skin || 0) % O.skin.length].c;
  const of = O.outfit[(app.outfit || 0) % O.outfit.length].c;
  const bt = O.bottom[(app.bottom || 0) % O.bottom.length].c;
  const ey = O.eyeColor[(app.eyeColor || 0) % O.eyeColor.length].c;
  const style = app.hairStyle || 'long';

  const C = {
    h: hc[0], hS: hc[1], hD: U.mix(hc[1], '#20142a', 0.44), hL: hc[2], hW: U.mix(hc[2], '#ffffff', 0.45),
    sk: sk[0], skS: sk[1], skD: U.mix(sk[1], '#8c5258', 0.35),
    blush: U.mix(sk[0], '#ff6e98', 0.46), blush2: U.mix(sk[0], '#ff92b4', 0.28),
    mouth: U.mix(sk[1], '#d45872', 0.56),
    lash: '#24182e',
    eyeD: U.mix(ey, '#140e24', 0.42), eyeM: ey, eyeB: U.mix(ey, '#ffffff', 0.48), eyeW: '#ffffff',
    colW: '#fffaf6', colS: '#e6dae4',
    top: of[0], topL: U.mix(of[0], '#ffffff', 0.35), topS: of[1], topD: U.mix(of[1], '#2c1e34', 0.28),
    rib: of[2], ribL: U.mix(of[2], '#ffffff', 0.40), ribD: U.mix(of[2], '#2c1628', 0.35),
    bot: bt[0], botL: U.mix(bt[0], '#ffffff', 0.22), botS: bt[1], botD: U.mix(bt[1], '#1c1426', 0.32),
    sock: '#fffaf6', sockS: '#dfd4e0',
    shoe: '#5c3c36', shoeL: '#8c6256', shoeD: '#382224',
  };

  // 内部在 38×54 绘制，再加 1px 柔和色相描边 -> 精确 40×56！
  const W = 38, H = 54, cx = 19;

  const drawFrame = (dir, f, blink) => {
    const raw = U.canvas(W, H), g = raw.ctx;
    const stepL = f === 1 ? -1 : f === 2 ? 1 : 0;
    const sway = f === 1 ? -1 : f === 2 ? 1 : 0;

    // ---- A. 后层长发 / 双马尾 / 高马尾（在身体背后！） ----
    if (dir === 'down') {
      if (style === 'long') {
        ellFill(g, cx, 26, 13.5, 13.5, C.hD);
        ellFill(g, cx, 25, 12.2, 12.2, C.hS);
        // 底部柔和层次发尾（随脚步微摆）
        for (let k = -9; k <= 9; k += 3) {
          R(g, cx + k + sway, 35, 3, 5 + (Math.abs(k) < 5 ? 2 : 0), C.hD);
          R(g, cx + k + sway, 34, 2, 4, C.hS);
        }
      } else if (style === 'twin') {
        for (const sgn of [-1, 1]) {
          const tx = cx + sgn * 14 + sway;
          ellFill(g, tx, 17, 4.2, 8.5, C.hS);
          ellFill(g, tx - sgn * 0.5, 16, 3.0, 6.5, C.h);
          ellFill(g, tx + sgn * 1, 28, 3.6, 8.5, C.hD);
          ellFill(g, tx + sgn * 0.4, 27, 2.5, 7.0, C.hS);
          ellFill(g, tx + sgn * 1.4, 37, 2.4, 3.5, C.hD);
          R(g, tx - 1, 14, 2, 4, C.hL); // 马尾高光
        }
      } else if (style === 'bob') {
        ellFill(g, cx, 22, 13.5, 9.5, C.hD);
        ellFill(g, cx, 21, 12.2, 8.2, C.hS);
      } else if (style === 'pony') {
        // 头顶微微露出的元气高马尾发束
        ellFill(g, cx + sway, 4, 6.5, 4.0, C.hS);
        ellFill(g, cx + sway, 3.5, 5.0, 2.6, C.h);
        R(g, cx - 2 + sway, 2, 4, 1, C.hL);
        ellFill(g, cx, 21, 11.5, 7.2, C.hD);
      } else { // short
        ellFill(g, cx, 20, 11.5, 6.5, C.hD);
      }
    } else if (dir === 'side') {
      if (style === 'twin' || style === 'pony') {
        const bx = cx - 9 + sway;
        ellFill(g, bx, 15, 5.2, 7.5, C.hS);
        ellFill(g, bx - 1, 14, 3.6, 5.5, C.h);
        ellFill(g, bx - 2, 24, 4.5, 7.5, C.hD);
        ellFill(g, bx - 1.5, 23, 3.2, 6.2, C.hS);
        if (style === 'twin') ellFill(g, bx - 2.5, 34, 3.0, 5.5, C.hD);
        R(g, bx - 2, 12, 2, 5, C.hL);
      }
    }

    // ---- B. 双腿、白袜、玛丽珍鞋（y = 43..53） ----
    if (dir === 'down' || dir === 'up') {
      const lyL = f === 1 ? 43 : 45;
      const lyR = f === 2 ? 43 : 45;
      for (const [lx, ly] of [[cx - 5, lyL], [cx + 2, lyR]]) {
        R(g, lx, 42, 4, ly - 39, C.sk); R(g, lx, 42, 1, ly - 39, C.skS);
        R(g, lx, ly + 1, 4, 4, C.sock); R(g, lx + 3, ly + 1, 1, 4, C.sockS);
        R(g, lx - 1, ly + 5, 6, 4, C.shoe);
        R(g, lx, ly + 5, 4, 2, C.shoeL);
        R(g, lx - 1, ly + 8, 6, 1, C.shoeD);
        P(g, lx + 1, ly + 6, C.ribL); // 小鞋扣高光
      }
    } else { // side (facing right)
      if (f === 0) {
        R(g, cx - 2, 43, 5, 4, C.sk); R(g, cx - 2, 43, 1, 4, C.skS);
        R(g, cx - 2, 46, 5, 4, C.sock); R(g, cx - 2, 46, 1, 4, C.sockS);
        R(g, cx - 2, 50, 7, 4, C.shoe); R(g, cx, 50, 4, 2, C.shoeL); R(g, cx - 2, 53, 7, 1, C.shoeD);
      } else {
        const s1 = f === 1 ? -4 : 2, s2 = f === 1 ? 3 : -3;
        // 后脚（略暗立体感）
        R(g, cx + s2 - 1, 43, 4, 4, C.skS); R(g, cx + s2 - 1, 46, 4, 4, C.sockS);
        R(g, cx + s2 - 1, 49, 6, 4, C.shoeD); R(g, cx + s2, 49, 4, 2, C.shoe);
        // 前脚
        R(g, cx + s1 - 1, 43, 4, 4, C.sk); R(g, cx + s1 - 1, 46, 4, 4, C.sock);
        R(g, cx + s1 - 1, 50, 7, 4, C.shoe); R(g, cx + s1 + 1, 50, 4, 2, C.shoeL);
      }
    }

    // ---- C. 百褶裙 / 精致下装（y = 36..44） ----
    if (dir === 'down' || dir === 'up') {
      for (let y = 37; y <= 44; y++) {
        const hw = Math.round(7.5 + (y - 37) * 0.45);
        R(g, cx - hw, y, hw * 2, 1, C.bot);
        // 细腻百褶竖折光影
        for (let px = -hw + 2; px < hw - 1; px += 4) {
          R(g, cx + px, y, 1, 1, C.botS);
          R(g, cx + px + 1, y, 1, 1, C.botL);
        }
        R(g, cx - hw, y, 2, 1, C.botS); R(g, cx + hw - 2, y, 2, 1, C.botS);
      }
      R(g, cx - 10, 44, 20, 1, C.botD);
      R(g, cx - 9, 43, 18, 1, C.colW); // 裙摆细白边！
    } else {
      for (let y = 37; y <= 44; y++) {
        const hw = Math.round(5.5 + (y - 37) * 0.42);
        R(g, cx - hw, y, hw * 2 + 1, 1, C.bot);
        R(g, cx - hw, y, 2, 1, C.botS);
        R(g, cx - 1, y, 1, 1, C.botS); R(g, cx + 2, y, 1, 1, C.botL);
      }
      R(g, cx - 8, 44, 17, 1, C.botD);
      R(g, cx - 7, 43, 15, 1, C.colW);
    }

    // ---- D. 上衣、学院白领、立体蝴蝶结与摆动手臂（y = 26..37） ----
    if (dir === 'down' || dir === 'up') {
      // 柔和圆肩与上身
      ellFill(g, cx, 31, 9.5, 5.5, C.top);
      R(g, cx - 8, 28, 16, 9, C.top);
      R(g, cx - 5, 29, 10, 7, C.topL);
      R(g, cx - 8, 35, 16, 2, C.topS);
      // 左右微微摆动的袖子与小手！
      const aL = f === 1 ? -1 : f === 2 ? 1 : 0;
      const aR = -aL;
      // 左袖 & 左手
      R(g, cx - 11, 29 + aL, 4, 7, C.topS); R(g, cx - 10, 29 + aL, 2, 6, C.top);
      R(g, cx - 11, 35 + aL, 4, 1, C.colW); // 白色袖口边
      R(g, cx - 10, 36 + aL, 3, 3, C.sk); P(g, cx - 10, 38 + aL, C.skS);
      // 右袖 & 右手
      R(g, cx + 7, 29 + aR, 4, 7, C.topS); R(g, cx + 8, 29 + aR, 2, 6, C.top);
      R(g, cx + 7, 35 + aR, 4, 1, C.colW);
      R(g, cx + 7, 36 + aR, 3, 3, C.sk); P(g, cx + 9, 38 + aR, C.skS);

      if (dir === 'down') {
        // 精致学院 V 领白翻领 + 双细线 + 立体系带蝴蝶结！
        hdPoly(g, [[cx - 7, 27], [cx + 7, 27], [cx + 5, 32], [cx, 30], [cx - 5, 32]], C.colW);
        hdLine(g, cx - 6, 30, cx - 2, 31, C.rib);
        hdLine(g, cx + 6, 30, cx + 2, 31, C.rib);
        // 蝴蝶结本体 + 两条漂浮丝带尾
        R(g, cx - 3, 29, 3, 3, C.rib); R(g, cx + 1, 29, 3, 3, C.rib);
        R(g, cx - 1, 29, 3, 3, C.ribD); R(g, cx, 30, 1, 1, C.ribL);
        R(g, cx - 2, 32, 2, 3, C.rib); R(g, cx + 1, 32, 2, 3, C.rib);
        P(g, cx - 2, 30, C.ribL); P(g, cx + 2, 30, C.ribL);
      } else {
        // 背面大水手方领（观景全景背影超美！）
        R(g, cx - 7, 27, 14, 5, C.colW);
        R(g, cx - 7, 31, 14, 1, C.colS);
        R(g, cx - 6, 30, 12, 1, C.rib);
      }
      // 精致纤细脖颈
      R(g, cx - 2, 25, 4, 3, C.sk); R(g, cx - 2, 25, 4, 1, C.skS);
    } else { // side (facing right)
      R(g, cx - 6, 27, 12, 10, C.top);
      R(g, cx - 6, 27, 3, 10, C.topS);
      R(g, cx + 2, 28, 3, 8, C.topL);
      R(g, cx - 6, 35, 12, 2, C.topS);
      // 水手侧领 & 胸前小领结
      R(g, cx - 4, 27, 10, 4, C.colW); R(g, cx - 4, 30, 9, 1, C.rib);
      R(g, cx + 4, 29, 3, 3, C.rib); P(g, cx + 5, 29, C.ribL); R(g, cx + 5, 32, 2, 3, C.rib);
      // 侧身摆动小手臂
      const armX = cx - 2 + stepL * 2;
      R(g, armX, 29, 4, 7, C.topS); R(g, armX + 1, 29, 2, 6, C.topL);
      R(g, armX, 35, 4, 1, C.colW);
      R(g, armX + 1, 36, 3, 3, C.sk);
      // 脖颈
      R(g, cx - 1, 25, 4, 3, C.sk); R(g, cx - 1, 25, 4, 1, C.skS);
    }

    // ---- E. 柔和二次元圆润头型与娇俏五官（y = 3..25） ----
    if (dir === 'down') {
      // 柔润鹅蛋小脸 + 精致尖圆下巴
      ellFill(g, cx, 14, 11.2, 10.6, C.sk);
      ellFill(g, cx, 17, 10.4, 8.6, C.sk);
      ellFill(g, cx, 22, 6.2, 3.6, C.sk);
      // 脸颊边缘柔光阴影（立体不平板）
      for (let y = 18; y <= 24; y++) {
        const hw = Math.round(9.5 - (y - 18) * 0.9);
        P(g, cx - hw, y, C.skS); P(g, cx + hw, y, C.skS);
      }
      R(g, cx - 3, 25, 6, 1, C.skS);
      // 小巧耳朵
      R(g, cx - 12, 16, 2, 4, C.sk); P(g, cx - 11, 17, C.skS);
      R(g, cx + 10, 16, 2, 4, C.sk); P(g, cx + 10, 17, C.skS);

      // 6×7 高精致度二次元大眼（左眼 x=10..15, 右眼 x=23..28, y=14..20）
      if (blink) {
        for (const ex of [10, 23]) {
          R(g, ex + 1, 17, 4, 1, C.lash);
          P(g, ex, 18, C.lash); P(g, ex + 5, 18, C.lash);
        }
      } else {
        for (const ex of [10, 23]) {
          // 弯弯上睫毛 + 外眼角微挑
          R(g, ex + 1, 14, 4, 1, C.lash);
          P(g, ex, 15, C.lash); P(g, ex + 5, 15, C.lash);
          // 眼白底
          R(g, ex, 16, 6, 4, C.eyeW);
          // 立体四色虹膜（4×5）
          const ix = ex + 1;
          R(g, ix, 15, 4, 5, C.eyeM);
          R(g, ix, 15, 4, 2, C.eyeD);      // 上半深邃眼影
          R(g, ix + 1, 16, 2, 2, C.lash); // 深邃瞳孔中心
          R(g, ix, 19, 4, 1, C.eyeB);     // 下半月牙晶莹反光！
          R(g, ix + 1, 18, 2, 1, C.eyeB);
          // 双高光点（动漫灵魂！）
          R(g, ix, 15, 2, 2, C.eyeW);
          P(g, ix + 3, 18, C.eyeW);
          // 精致下眼线淡影
          R(g, ex + 1, 20, 4, 1, C.skS);
        }
      }
      // 柔和渐变粉嫩腮红 + 娇俏微笑小嘴
      R(g, 8, 20, 4, 2, C.blush2); R(g, 9, 20, 2, 2, C.blush);
      R(g, 26, 20, 4, 2, C.blush2); R(g, 27, 20, 2, 2, C.blush);
      R(g, cx - 1, 22, 3, 1, C.mouth); P(g, cx - 2, 21, C.blush2); P(g, cx + 2, 21, C.blush2);
    } else if (dir === 'side') {
      // 甜美动漫侧脸轮廓（微翘小鼻尖 + 柔和下颌线）
      ellFill(g, cx, 14, 10.2, 10.2, C.sk);
      ellFill(g, cx + 1, 17, 9.4, 8.2, C.sk);
      P(g, cx + 10, 18, C.sk); P(g, cx + 10, 19, C.sk); // 可爱小鼻尖
      R(g, cx + 4, 24, 5, 1, C.skS);
      // 侧脸闪亮大眼（x=23..27, y=14..20）
      R(g, 23, 14, 4, 1, C.lash); P(g, 22, 15, C.lash); P(g, 27, 15, C.lash);
      R(g, 23, 15, 4, 5, C.eyeM);
      R(g, 23, 15, 4, 2, C.eyeD);
      R(g, 24, 16, 2, 2, C.lash);
      R(g, 23, 19, 4, 1, C.eyeB);
      R(g, 23, 15, 2, 2, C.eyeW); P(g, 26, 18, C.eyeW);
      // 侧脸腮红 + 微笑小嘴
      R(g, 22, 20, 3, 2, C.blush); P(g, 21, 20, C.blush2);
      R(g, 26, 22, 2, 1, C.mouth);
    } else { // up (back of head)
      ellFill(g, cx, 14, 11.4, 10.8, C.h);
    }

    // ---- F. 前层立体头发（弧形顶发 + 天使高光环 + 层次分明空气刘海 + 垂落鬓发 + 发饰蝴蝶结！） ----
    if (dir === 'down') {
      // 蓬松弧形发冠（y=2..14）
      ellFill(g, cx, 10, 12.6, 8.4, C.h);
      ellFill(g, cx, 8, 11.2, 6.2, C.h);
      // 顶部柔和阴影过渡
      for (let x = cx - 10; x <= cx + 10; x++) {
        const arch = Math.round(Math.cos((x - cx) / 11 * Math.PI * 0.5) * 2);
        P(g, x, 4 - arch + 2, C.hS);
      }
      // 璀璨动漫「天使光环」双段高光带！
      for (let x = cx - 8; x <= cx + 8; x++) {
        if (Math.abs(x - cx) < 2) continue;
        const arc = Math.round(Math.sin(Math.abs(x - cx) / 9 * Math.PI) * 2);
        R(g, x, 7 + (2 - arc), 1, 2, C.hL);
        if (Math.abs(x - cx) === 5) P(g, x, 7 + (2 - arc), C.hW);
      }
      // 精致多簇轻盈空气刘海（不遮挡眼睛，自然垂落于额前！）
      const bangs = [
        [-11, 15, 3], [-8, 14, 3], [-5, 13, 3], [-2, 15, 3],
        [1, 14, 3], [4, 13, 3], [7, 14, 3], [9, 15, 3],
      ];
      for (const [bx, by, bw] of bangs) {
        R(g, cx + bx, 9, bw, by - 9, C.h);
        R(g, cx + bx, by - 2, bw, 2, C.hS);
        P(g, cx + bx + (bw >> 1), by, C.hD); // 精致尖发梢
        P(g, cx + bx, by + 1, C.skS);       // 刘海落在额头的柔和淡投影！
      }
      // 脸颊两侧温柔垂落鬓发（依发型长度不同！）
      const sideLen = style === 'long' ? 22 : style === 'bob' ? 14 : style === 'twin' ? 13 : style === 'pony' ? 12 : 8;
      for (const sgn of [-1, 1]) {
        const sx0 = sgn < 0 ? cx - 12 : cx + 9;
        for (let i = 0; i < sideLen; i++) {
          const pinch = Math.floor(i / 6);
          const x = sx0 + (sgn < 0 ? pinch : 0);
          const w = Math.max(1, 3 - Math.floor(i / 9));
          R(g, x, 11 + i, w, 1, i > sideLen - 4 ? C.hS : C.h);
          if (i < sideLen - 3) P(g, sgn < 0 ? x : x + w - 1, 11 + i, C.hS);
        }
      }
      // 双马尾 / 高马尾精致双丝带蝴蝶结发饰！
      if (style === 'twin') {
        for (const sgn of [-1, 1]) {
          const rx = cx + sgn * 12;
          R(g, rx - 2, 7, 5, 3, C.rib); R(g, rx - 1, 7, 3, 1, C.ribL);
          R(g, rx + sgn * 1, 10, 2, 4, C.ribD);
        }
      } else if (style === 'pony') {
        R(g, cx - 3 + sway, 4, 6, 2, C.rib); P(g, cx + sway, 4, C.ribL);
      }
    } else if (dir === 'up') {
      // 绝美背影头发（观景全景的主角！光滑圆润头型 + 璀璨天使光环 + 层次发缕！）
      ellFill(g, cx, 13, 12.6, 10.6, C.h);
      // 天使光环高光带
      for (let x = cx - 9; x <= cx + 9; x++) {
        const arc = Math.round(Math.sin(((x - cx + 9) / 18) * Math.PI) * 3);
        R(g, x, 8 + (3 - arc), 1, 2, C.hL);
        if (Math.abs(x - cx) === 4 || Math.abs(x - cx) === 5) P(g, x, 8 + (3 - arc), C.hW);
      }
      if (style === 'long') {
        for (let y = 18; y <= 38; y++) {
          const hw = Math.round(12 - Math.max(0, y - 30) * 0.45);
          R(g, cx - hw, y, hw * 2, 1, y > 32 ? C.hS : C.h);
          if (y < 36) { R(g, cx - hw, y, 2, 1, C.hS); R(g, cx + hw - 2, y, 2, 1, C.hS); }
        }
        // 中段丝滑光泽与垂顺发尾分缕
        R(g, cx - 7, 25, 14, 1, C.hL);
        for (let k = -8; k <= 8; k += 4) {
          R(g, cx + k + sway, 37, 3, 4, C.hS); P(g, cx + k + 1 + sway, 41, C.hD);
        }
      } else if (style === 'bob') {
        for (let y = 18; y <= 29; y++) {
          const hw = Math.round(12.2 - Math.max(0, y - 24) * 0.55);
          R(g, cx - hw, y, hw * 2, 1, y > 26 ? C.hS : C.h);
        }
        R(g, cx - 7, 23, 14, 1, C.hL);
      } else if (style === 'twin') {
        R(g, cx - 10, 19, 20, 7, C.hS);
        // 明显中分缝线
        R(g, cx, 7, 1, 18, C.hS);
        for (const sgn of [-1, 1]) {
          const tx = cx + sgn * 13 + sway;
          ellFill(g, tx, 17, 4.2, 8.5, C.h);
          ellFill(g, tx + sgn * 0.8, 28, 3.8, 9.0, C.hS);
          ellFill(g, tx + sgn * 1.2, 37, 2.4, 3.5, C.hD);
          R(g, tx - 1, 14, 2, 5, C.hL);
          // 背面双丝带蝴蝶结
          R(g, cx + sgn * 10 - 2, 8, 5, 3, C.rib); R(g, cx + sgn * 10 - 1, 8, 3, 1, C.ribL);
          R(g, cx + sgn * 10 - 1, 11, 2, 4, C.ribD);
        }
      } else if (style === 'pony') {
        R(g, cx - 10, 19, 20, 6, C.hS);
        // 中央高束马尾 + 立体蝴蝶结！
        R(g, cx - 4, 9, 8, 3, C.rib); R(g, cx - 2, 9, 4, 1, C.ribL);
        R(g, cx - 3, 12, 2, 4, C.ribD); R(g, cx + 1, 12, 2, 4, C.ribD);
        ellFill(g, cx + sway, 19, 6.2, 7.5, C.h);
        ellFill(g, cx + sway, 27, 5.2, 7.5, C.hS);
        ellFill(g, cx + sway, 34, 3.4, 4.0, C.hD);
        R(g, cx - 3 + sway, 16, 6, 2, C.hL);
      } else { // short
        for (let y = 18; y <= 26; y++) {
          const hw = Math.round(11.5 - (y - 18) * 0.55);
          R(g, cx - hw, y, hw * 2, 1, y > 23 ? C.hS : C.h);
        }
      }
    } else { // side (facing right)
      // 侧脸蓬松顶发 + 侧分空气刘海 + 后脑勺立体发量
      ellFill(g, cx - 1, 10, 11.4, 8.2, C.h);
      ellFill(g, cx - 5, 16, 6.5, 9.0, C.h);
      ellFill(g, cx - 6, 17, 5.2, 8.0, C.hS);
      // 侧面天使光环
      R(g, cx - 5, 6, 9, 2, C.hL); P(g, cx, 6, C.hW); P(g, cx + 1, 6, C.hW);
      // 飘逸侧刘海与额前碎发
      R(g, cx + 4, 9, 6, 5, C.h); R(g, cx + 7, 12, 3, 3, C.hS); P(g, cx + 9, 15, C.hD);
      R(g, cx + 1, 12, 3, 9, C.h); R(g, cx + 1, 18, 2, 5, C.hS); // 垂落鬓角遮耳发
      if (style === 'long') {
        for (let y = 21; y <= 38; y++) {
          const w = Math.max(4, 10 - Math.floor((y - 21) / 3));
          R(g, cx - 10 + sway, y, w, 1, y > 32 ? C.hS : C.h);
          R(g, cx - 10 + sway, y, 2, 1, C.hD);
        }
        R(g, cx - 7 + sway, 26, 4, 1, C.hL);
      } else if (style === 'bob') {
        ellFill(g, cx - 4, 24, 6.8, 5.4, C.h);
        ellFill(g, cx - 5, 25, 5.2, 4.0, C.hS);
      } else if (style === 'twin' || style === 'pony') {
        R(g, cx - 11, 8, 5, 3, C.rib); R(g, cx - 10, 8, 3, 1, C.ribL);
      }
    }

    const out = ArtHD.outline(raw, '#322236');
    out.ax = 10; out.ay = 28; // 世界坐标锚点（40×56 对应世界 20×28！）
    return out;
  };

  const out = { down: [], up: [], right: [], left: [], downBlink: [], w: 40, h: 56, hd: true };
  for (let f = 0; f < 3; f++) {
    out.down.push(drawFrame('down', f, false));
    out.downBlink.push(drawFrame('down', f, true));
    out.up.push(drawFrame('up', f, false));
    const s = drawFrame('side', f, false);
    out.right.push(s);
    out.left.push(ArtHD.flip(s));
  }
  return out;
};

// ===============================================================
//  2. 2x 高精细建筑外观（小屋 / 钟楼 / 玻璃花房 / 海风咖啡馆 / 天文台 / 双檐凉亭 / 大灯塔）
// ===============================================================

// 2a) 主角玫瑰瓦云边小屋（228×204 Hi-Bit，对应世界 114×102！）
ArtHD.makeHouse = function (winter) {
  const W = 226, H = 202, c = U.canvas(W, H), g = c.ctx;
  // 精致红砖烟囱（右上）
  R(g, 158, 4, 22, 46, '#c86a62'); R(g, 158, 4, 6, 46, '#e2887e'); R(g, 174, 4, 6, 46, '#9c4c48');
  for (let y = 10; y < 48; y += 6) {
    R(g, 158, y, 22, 1, '#8c4242');
    for (let x = 160 + ((y % 12) ? 4 : 0); x < 178; x += 8) R(g, x, y, 1, 6, '#8c4242');
  }
  R(g, 154, 2, 30, 6, winter ? '#f4faff' : '#9c4a48'); R(g, 154, 2, 30, 2, '#ffffff');

  // 优雅曲面玫瑰鳞瓦双坡屋顶（y = 14..96）
  for (let y = 14; y < 96; y++) {
    const p = (y - 14) / 82;
    const inset = Math.round((1 - p) * 38);
    const x0 = 6 + inset, x1 = W - 6 - inset;
    for (let x = x0; x < x1; x++) {
      let col;
      if (winter && y < 74 && (y < 60 || ((x * 3 + y * 5) % 7 > 1))) {
        col = y < 38 ? '#f8fcff' : y < 58 ? '#e4f0fc' : '#cce0f4';
      } else {
        const tileRow = Math.floor((y - 14) / 8);
        const tx = (x + (tileRow % 2) * 5) % 10;
        const ty = (y - 14) % 8;
        const seam = ty === 7 || (ty > 4 && (tx === 0 || tx === 9));
        const hi = ty === 0 || ty === 1;
        col = seam ? '#9c3c56' : hi ? '#f48fa8' : (y < 42 ? '#ea7492' : '#d65c7c');
      }
      P(g, x, y, col);
    }
  }
  // 精致白色镂空蕾丝木檐板与山墙三角窗
  R(g, 4, 92, W - 8, 6, winter ? '#ffffff' : '#fff4ec');
  R(g, 4, 97, W - 8, 4, '#c48668');
  for (let x = 10; x < W - 10; x += 8) R(g, x, 98, 4, 3, '#fff4ec');
  // 阁楼圆拱玫瑰小窗
  ellFill(g, 113, 56, 15, 15, '#fff4ec'); ellFill(g, 113, 56, 12, 12, '#7a4a38');
  ellFill(g, 113, 56, 10, 10, '#a2dcf8');
  R(g, 103, 55, 20, 2, '#fff4ec'); R(g, 112, 46, 2, 20, '#fff4ec');

  // 奶油灰泥墙身 + 温润橡木半木结构梁柱（y = 101..188）
  R(g, 18, 101, W - 36, 87, '#fff6eb');
  R(g, 18, 101, W - 36, 5, 'rgba(92,58,68,0.22)'); // 屋檐投影
  // 原木柱梁结构
  for (const bx of [18, 76, 144, W - 24]) { R(g, bx, 101, 6, 87, '#a86c42'); R(g, bx + 1, 101, 2, 87, '#cc8e5c'); }
  R(g, 18, 101, W - 36, 5, '#a86c42');
  R(g, 18, 174, W - 36, 14, '#c8b8be'); // 暖灰石砌踢脚基座
  for (let x = 26; x < W - 26; x += 14) R(g, x, 176, 1, 12, '#9e8e98');

  // 左右两扇高精格子窗 + 盛放郁金香花箱！
  for (const wx of [34, 158]) {
    R(g, wx - 3, 116, 36, 36, '#7a4a2e'); R(g, wx - 1, 118, 32, 32, '#fff8f2');
    R(g, wx + 1, 120, 28, 28, '#9cd8f4');
    // 窗帘柔褶与斜反射高光
    R(g, wx + 1, 120, 6, 24, '#ffb8cc'); R(g, wx + 23, 120, 6, 24, '#ffb8cc');
    hdLine(g, wx + 6, 144, wx + 20, 124, 'rgba(255,255,255,0.45)');
    R(g, wx + 14, 120, 2, 28, '#fff8f2'); R(g, wx + 1, 133, 28, 2, '#fff8f2');
    // 木制花箱与五彩鲜花
    R(g, wx - 4, 151, 38, 10, '#a86c42'); R(g, wx - 4, 151, 38, 2, '#d89e68');
    if (!winter) {
      for (const [dx, col] of [[2, '#ff6e98'], [10, '#ffd452'], [18, '#ff8eb6'], [26, '#c69cff']]) {
        ellFill(g, wx + dx + 2, 150, 4.5, 3, '#469e58');
        R(g, wx + dx, 146, 4, 4, col); P(g, wx + dx + 1, 146, '#ffffff');
      }
    } else {
      ellFill(g, wx + 15, 150, 18, 3, '#f2f8ff');
    }
  }

  // 正中拱形雕花木门 + 温暖铸铁门廊灯 + 迎宾石阶！
  ellFill(g, 113, 134, 19, 14, '#7a4a2e');
  R(g, 94, 134, 38, 54, '#7a4a2e'); R(g, 97, 136, 32, 52, '#b87648');
  R(g, 101, 140, 24, 18, '#a2dcf8'); R(g, 112, 140, 2, 18, '#7a4a2e'); R(g, 101, 148, 24, 2, '#7a4a2e');
  ellFill(g, 123, 166, 2.5, 2.5, '#ffd862'); // 黄铜门把手
  // 门口小暖灯
  R(g, 136, 136, 8, 12, '#4a3848'); R(g, 138, 138, 4, 8, '#ffe694'); R(g, 134, 134, 12, 3, '#3c2c3c');
  // 两级迎宾石阶
  R(g, 88, 188, 50, 6, '#dfd4da'); R(g, 82, 194, 62, 6, '#c2b4be'); R(g, 82, 194, 62, 2, '#f2eaf0');

  const o = ArtHD.outline(c, '#362438');
  o.ax = 57; o.ay = 101;
  o.lights = [
    { x: -39, y: -41, w: 14, h: 14 },
    { x: 23,  y: -41, w: 14, h: 14 },
    { x: -5,  y: -77, w: 10, h: 10 },
  ];
  o.lamp = { x: 13, y: -30 };
  return o;
};

// 2b) 云边欧式大钟楼（124×244 Hi-Bit，对应世界 62×122！）
ArtHD.makeClockTower = function (winter) {
  const W = 122, H = 242, c = U.canvas(W, H), g = c.ctx;
  const cx = 61;
  // 雕花金避雷针 + 双金球 + 飘动风向旗
  R(g, cx - 1, 0, 3, 22, '#c88c34'); R(g, cx - 1, 0, 1, 22, '#fff4b0');
  ellFill(g, cx, 14, 4, 4, '#ffd864'); P(g, cx - 1, 12, '#ffffff');
  hdPoly(g, [[cx + 2, 4], [cx + 18, 7], [cx + 14, 10], [cx + 18, 13], [cx + 2, 12]], '#e65870');
  R(g, cx + 3, 6, 10, 2, '#ff98aa');

  // 精细玫瑰红鳞瓦尖顶（y = 22..88）
  for (let y = 22; y < 88; y++) {
    const p = (y - 22) / 66;
    const hw = Math.round(4 + Math.pow(p, 0.92) * 46);
    for (let x = cx - hw; x <= cx + hw; x++) {
      const side = (x - cx) / Math.max(1, hw);
      let col;
      if (winter && y < 66 && (y < 52 || ((x + y) % 4 > 0))) {
        col = side < -0.1 ? '#f8fcff' : side > 0.35 ? '#c4d8ec' : '#e6f2fc';
      } else {
        const ty = (y - 22) % 7, tx = (x + Math.floor((y - 22) / 7) * 4) % 8;
        const seam = ty === 6 || (ty > 3 && tx === 0);
        col = side < -0.25 ? (seam ? '#c45268' : '#ec788a') : side > 0.3 ? (seam ? '#7e283c' : '#a83c52') : (seam ? '#a03a50' : '#d2566c');
      }
      P(g, x, y, col);
    }
  }
  R(g, cx - 52, 86, 104, 5, winter ? '#ffffff' : '#802c40');
  R(g, cx - 50, 90, 100, 3, '#521e2e');

  // 镂空钟室观景拱廊（悬垂立体大铜钟！）
  R(g, 22, 93, 78, 34, '#f2e4d8'); R(g, 22, 93, 10, 34, '#fffaf4'); R(g, 90, 93, 10, 34, '#ccb8ac');
  ellFill(g, cx, 110, 17, 13, '#2c2234'); R(g, cx - 17, 110, 34, 17, '#2c2234');
  // 立体古铜大钟与高光
  R(g, cx - 2, 97, 4, 9, '#6b432d');
  hdPoly(g, [[cx - 6, 104], [cx + 6, 104], [cx + 10, 118], [cx - 10, 118]], '#d69c3c');
  R(g, cx - 11, 116, 22, 4, '#b87e28');
  R(g, cx - 5, 106, 4, 10, '#ffea98');
  ellFill(g, cx, 121, 2.5, 2.5, '#ffe078');
  // 镂空石栏杆
  R(g, 18, 125, 86, 6, '#c8a484'); R(g, 18, 125, 86, 2, '#f2dcc0');
  for (let bx = 24; bx <= 98; bx += 7) R(g, bx, 127, 2, 4, '#7a5840');

  // 奶油砂岩砌石塔身（y = 131..232）
  R(g, 20, 131, 82, 101, '#f6ebe0');
  R(g, 20, 131, 12, 101, '#fffaf4'); R(g, 90, 131, 12, 101, '#d2beb2');
  for (let y = 137; y < 230; y += 10) {
    R(g, 20, y, 82, 1, 'rgba(145,120,110,0.3)');
    const qw = ((y / 10) % 2) ? 10 : 6;
    R(g, 20, y, qw, 9, '#e6d6c8'); R(g, 102 - qw, y, qw, 9, '#bfa8a4');
  }
  // 细腻攀爬常春藤与小粉玫瑰
  const ivC = winter ? '#98aec4' : '#3e8c50', ivH = winter ? '#dceafa' : '#6ec270';
  for (const [vx, vy] of [[24, 224], [26, 212], [23, 200], [28, 188], [24, 176], [26, 164]]) {
    ellFill(g, vx, vy, 5.2, 4.2, ivC); ellFill(g, vx - 1, vy - 1, 2.8, 2.2, ivH);
    if (!winter && vy % 24 === 8) { ellFill(g, vx + 2, vy, 2.5, 2.2, '#ff7ca8'); P(g, vx + 2, vy - 1, '#fff0f6'); }
  }

  // 华丽鎏金大圆表盘（cx=61, cy=160, r=25，带雕花四角与罗马刻度！）
  ellFill(g, cx, 160, 26, 26, '#845222');
  ellFill(g, cx, 160, 23.5, 23.5, '#e6b856');
  ellFill(g, cx, 160, 20.5, 20.5, '#fffaf2');
  ellFill(g, cx, 160, 18.2, 18.2, '#fff3d8');
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const x1 = cx + Math.cos(a) * 14.5, y1 = 160 + Math.sin(a) * 14.5;
    const x2 = cx + Math.cos(a) * 17.8, y2 = 160 + Math.sin(a) * 17.8;
    hdLine(g, x1, y1, x2, y2, i % 3 === 0 ? '#9c3648' : '#6d4c48');
  }
  ellFill(g, cx, 160, 2.2, 2.2, '#c88c38');

  // 底层拱形橡木双开门 + 彩绘半圆气窗 + 双铁艺暖壁灯 + 石阶
  R(g, 16, 190, 90, 5, '#c2a082'); R(g, 16, 190, 90, 2, '#f0d8be');
  ellFill(g, cx, 208, 17, 13, '#563626');
  ellFill(g, cx, 208, 13.5, 9.5, '#86caf0');
  R(g, cx - 5, 202, 4, 4, '#ffd872'); R(g, cx + 2, 202, 4, 4, '#ff8eb0'); R(g, cx - 1, 200, 2, 8, '#563626');
  R(g, cx - 16, 209, 32, 24, '#643c26');
  R(g, cx - 14, 211, 13, 22, '#9c623a'); R(g, cx + 1, 211, 13, 22, '#8a5430');
  R(g, cx - 14, 217, 28, 2, '#482c20'); R(g, cx - 14, 226, 28, 2, '#482c20');
  ellFill(g, cx - 4, 221, 2, 2, '#ffd858'); ellFill(g, cx + 4, 221, 2, 2, '#ffd858');
  for (const wx of [30, 84]) {
    R(g, wx, 201, 9, 18, '#664e5c'); R(g, wx + 2, 203, 5, 14, '#a2dcf8'); R(g, wx + 2, 203, 2, 5, '#ffffff');
    R(g, wx + 2, 222, 5, 6, '#ffe088');
  }
  R(g, cx - 24, 233, 48, 4, '#e2d8de'); R(g, cx - 28, 237, 56, 5, '#b8aab6'); R(g, cx - 28, 237, 56, 2, '#efe6ec');

  const o = ArtHD.outline(c, '#362438');
  o.ax = 31; o.ay = 121;
  o.clockCenter = { dx: 0, dy: -40 };
  o.lights = [
    { x: -10, y: -50, w: 20, h: 20, round: true },
    { x: -16, y: -18, w: 4, h: 9 },
    { x: 12,  y: -18, w: 4, h: 9 },
    { x: -6,  y: -68, w: 12, h: 10 },
  ];
  return o;
};

// 2c) 维多利亚玻璃浪漫花房（184×160 Hi-Bit，对应世界 92×80！）
ArtHD.makeGreenhouse = function (winter) {
  const W = 182, H = 158, c = U.canvas(W, H), g = c.ctx;
  const cx = 91;
  // 雕花铁艺冠顶与屋脊蕾丝
  ellFill(g, cx, 7, 4.5, 4.5, '#ffd862'); P(g, cx - 1, 5, '#ffffff');
  R(g, cx - 2, 11, 4, 7, '#f8f4fc');
  R(g, 54, 15, 74, 4, '#faf6fe');
  for (let x = 58; x <= 124; x += 6) { R(g, x, 11, 2, 4, '#fff4cc'); P(g, x, 10, '#ffd862'); }
  // 晶莹弧形穹顶（y = 19..76）
  for (let y = 19; y < 76; y++) {
    const p = (y - 19) / 57;
    const hw = Math.round(32 + Math.sin(p * Math.PI * 0.5) * 56);
    for (let x = cx - hw; x <= cx + hw; x++) {
      const diag = (x + y * 1.35) % 34;
      let col = winter && y < 44 ? '#eef8ff' : (y < 36 ? '#ccf2ff' : '#94d8f2');
      if (diag >= 0 && diag < 6) col = '#f6fdff';
      else if (diag >= 8 && diag < 10) col = '#e2f8ff';
      P(g, x, y, col);
    }
  }
  // 精致白色铸铁穹顶肋条与弧饰
  for (const rx of [32, 56, 80, 102, 126, 150]) {
    R(g, rx, 28, 4, 48, '#faf6fe'); R(g, rx + 3, 28, 1, 48, '#bfc0d6');
  }
  R(g, 18, 48, 146, 2, '#eae6f4');
  R(g, 4, 73, 174, 6, '#faf6fe'); R(g, 4, 78, 174, 2, '#aab0c6');

  // 透明玻璃墙体（y = 80..132）—— 室内花床、悬垂花篮与蔚蓝星露泉微光尽收眼底！
  R(g, 10, 80, 162, 52, '#b6e8f8');
  R(g, 14, 84, 154, 44, '#88cee6');
  for (let y = 84; y < 128; y++) {
    R(g, 26 + ((128 - y) >> 1), y, 6, 1, 'rgba(255,255,255,0.42)');
    R(g, 118 + ((128 - y) >> 1), y, 6, 1, 'rgba(255,255,255,0.42)');
  }
  for (const hx of [38, 144]) {
    R(g, hx, 82, 2, 8, '#6b432d'); ellFill(g, hx, 92, 8, 5, '#429e58');
    R(g, hx - 5, 89, 4, 3, '#ff7ca8'); R(g, hx + 2, 89, 4, 3, '#ffd858');
  }
  for (const [fx, fy, col] of [[24, 116, '#ff6e98'], [42, 114, '#ffd452'], [60, 118, '#c69cff'], [122, 116, '#70b4f8'], [140, 114, '#ff8eb6'], [158, 118, '#ffe268']]) {
    ellFill(g, fx, fy + 4, 10, 8, '#38864a'); ellFill(g, fx - 2, fy + 2, 6, 5, '#62bc6c');
    ellFill(g, fx, fy - 1, 4.5, 3.5, col); P(g, fx - 1, fy - 2, '#ffffff');
  }
  for (let x = 10; x <= 170; x += 26) R(g, x, 80, 4, 52, '#faf6fe');
  R(g, 10, 104, 162, 2, '#f4f0fa');

  // 暖陶红砌砖矮墙（与室内矮砖护墙 1:1 统一！）
  R(g, 8, 130, 166, 24, '#d49a82'); R(g, 8, 130, 166, 4, '#faeef0');
  for (let y = 136; y < 154; y += 6) {
    R(g, 8, y, 166, 1, '#b07460');
    for (let x = 12 + ((y % 12) ? 8 : 0); x < 170; x += 16) R(g, x, y, 2, 6, '#b07460');
  }
  // 维多利亚双开拱顶玻璃花门 + 门侧粉玫瑰藤蔓！
  ellFill(g, cx, 92, 20, 12, '#faf6fe'); ellFill(g, cx, 92, 16, 8, '#d4f4ff');
  R(g, 71, 92, 40, 62, '#faf6fe');
  R(g, 75, 96, 14, 54, '#cceeff'); R(g, 93, 96, 14, 54, '#cceeff');
  R(g, 75, 118, 14, 2, '#faf6fe'); R(g, 93, 118, 14, 2, '#faf6fe');
  ellFill(g, 88, 123, 2, 2, '#ffd858'); ellFill(g, 94, 123, 2, 2, '#ffd858');
  for (const rx of [66, 116]) {
    for (let y = 100; y <= 146; y += 9) {
      ellFill(g, rx, y, 4.8, 4.2, '#3c8e4e');
      if (!winter && y % 18 === 10) { ellFill(g, rx, y - 1, 3.2, 2.8, '#ff74a4'); P(g, rx - 1, y - 2, '#ffe4ee'); }
    }
  }
  R(g, 64, 152, 54, 6, '#ded4da'); R(g, 64, 152, 54, 2, '#f8f2f6');

  const o = ArtHD.outline(c, '#362438');
  o.ax = 46; o.ay = 78;
  o.lights = [
    { x: -36, y: -34, w: 26, h: 20 },
    { x: 10,  y: -34, w: 26, h: 20 },
    { x: -18, y: -62, w: 36, h: 18 },
  ];
  return o;
};

// 2d) 海风木屋咖啡馆（164×148 Hi-Bit，对应世界 82×74！）
ArtHD.makeSeasideCafe = function (winter) {
  const W = 162, H = 146, c = U.canvas(W, H), g = c.ctx;
  // 暖石小烟囱
  R(g, 118, 4, 20, 28, '#d8c4b8'); R(g, 118, 4, 6, 28, '#f2e6dc'); R(g, 116, 2, 24, 5, '#a88c82');
  // 地中海蓝鳞瓦坡屋顶（y = 12..52）
  for (let y = 12; y < 52; y++) {
    const inset = Math.max(0, Math.round((52 - y) * 0.45));
    for (let x = 8 + inset; x < W - 8 - inset; x++) {
      let col;
      if (winter && y < 36) col = y < 24 ? '#f8fcff' : '#d6e8f8';
      else {
        const ty = (y - 12) % 7, tx = (x + Math.floor((y - 12) / 7) * 4) % 9;
        const seam = ty === 6 || (ty > 3 && tx === 0);
        col = y < 24 ? (seam ? '#4e92ca' : '#6cb2e6') : (seam ? '#366ca4' : '#4e8ec8');
      }
      P(g, x, y, col);
    }
  }
  R(g, 4, 50, W - 8, 5, winter ? '#ffffff' : '#faf6fe'); R(g, 6, 54, W - 12, 4, '#36689c');
  // 屋顶复古手绘咖啡杯招牌
  R(g, 56, 14, 50, 30, '#7a4a2b'); R(g, 59, 17, 44, 24, '#342b3c'); R(g, 61, 19, 40, 20, '#443850');
  R(g, 71, 26, 18, 10, '#ffe29c'); R(g, 89, 28, 4, 6, '#ffe29c'); R(g, 68, 36, 24, 2, '#fff8e0');
  R(g, 75, 22, 2, 3, '#fff6d8'); R(g, 81, 20, 2, 4, '#fff6d8');

  // 奶油白木板墙 + 海风浅蓝护墙板（与室内墙面 1:1 统一！）
  R(g, 14, 58, W - 28, 64, '#fff6ea');
  for (let y = 66; y < 104; y += 8) R(g, 14, y, W - 28, 1, '#e8d4be');
  R(g, 14, 102, W - 28, 20, '#78b0d6'); R(g, 14, 102, W - 28, 2, '#aad6f2');

  // 蓝白波浪度假条纹遮阳篷 + 软投影
  R(g, 12, 79, W - 24, 5, 'rgba(60,40,65,0.22)');
  for (let x = 10; x < W - 10; x++) {
    const stripe = Math.floor((x - 10) / 12) % 2 === 0;
    const sc = (x - 10) % 12;
    R(g, x, 58, 1, 18, stripe ? '#56a0e2' : '#ffffff');
    const drop = Math.round(Math.sin((sc / 11) * Math.PI) * 4);
    R(g, x, 76, 1, drop, stripe ? '#3c7cb8' : '#e0d8d2');
  }
  // 左侧观海咖啡大橱窗（暖吊灯 + 甜品柜 + 绣球花箱！）
  R(g, 24, 84, 60, 32, '#7a4a2b'); R(g, 28, 88, 52, 24, '#92cef0');
  R(g, 28, 88, 52, 8, '#ffdea4');
  for (const lx of [40, 64]) { R(g, lx, 88, 2, 6, '#5a3a2c'); ellFill(g, lx + 1, 95, 4, 2.5, '#ffea92'); }
  R(g, 35, 104, 8, 6, '#ff7ea0'); R(g, 49, 104, 8, 6, '#ffd868'); R(g, 63, 104, 8, 6, '#f4a26c');
  R(g, 22, 114, 64, 8, '#a86b3d'); R(g, 22, 114, 64, 2, '#dca068');
  for (const [hx, col] of [[30, '#76b8f8'], [42, '#ffb0cc'], [54, '#76b8f8'], [66, '#c8a4ff'], [76, '#76b8f8']]) {
    ellFill(g, hx, 115, 5, 3.8, '#469c56'); if (!winter) ellFill(g, hx, 112, 3.5, 2.8, col);
  }
  // 右侧原木玻璃咖啡门 + OPEN 牌 + 暖壁灯
  R(g, 98, 84, 36, 40, '#84502e'); R(g, 102, 88, 28, 20, '#a6def8');
  R(g, 110, 96, 12, 6, '#fff6e6'); R(g, 113, 98, 6, 2, '#d8586c');
  ellFill(g, 128, 110, 2, 2, '#ffd858');
  R(g, 89, 88, 6, 8, '#ffe68c');
  // 观海蜜糖原木露台 + 栏杆
  R(g, 6, 124, W - 12, 18, '#cc925a'); R(g, 6, 124, W - 12, 4, '#ecb984'); R(g, 6, 140, W - 12, 4, '#8a5a3c');
  for (let x = 14; x < W - 14; x += 14) R(g, x, 128, 2, 12, '#a06a3e');
  R(g, 100, 138, 32, 8, '#e8ba82'); R(g, 100, 142, 32, 4, '#a66e40');

  const o = ArtHD.outline(c, '#362438');
  o.ax = 41; o.ay = 72;
  o.lights = [
    { x: -27, y: -26, w: 26, h: 12 },
    { x: 11,  y: -26, w: 14, h: 10 },
    { x: 4,   y: -27, w: 4,  h: 5, round: true },
  ];
  return o;
};

// 2e) 樱林天文观星台（140×168 Hi-Bit，对应世界 70×84！）
ArtHD.makeObservatory = function (winter) {
  const W = 138, H = 166, c = U.canvas(W, H), g = c.ctx;
  const cx = 69;
  // 金星标
  ellFill(g, cx, 5, 2.5, 2.5, '#fff4a8'); R(g, cx - 1, 7, 2, 8, '#e2b254');
  // 青铜蓝曲面穹顶（细腻立体高光与弧形黄铜肋条！）
  for (let y = 14; y < 80; y++) {
    const p = (y - 14) / 66;
    const hw = Math.round(10 + Math.sin(p * Math.PI * 0.5) * 50);
    for (let x = cx - hw; x <= cx + hw; x++) {
      const s = (x - cx) / Math.max(1, hw);
      let col;
      if (winter && y < 44) col = s < 0 ? '#f6fbff' : '#cee2f6';
      else col = s < -0.38 ? '#82bce8' : s < 0.12 ? '#548ec2' : s < 0.55 ? '#3e70a4' : '#2a5280';
      if (Math.abs(Math.abs(s) - 0.52) < 0.035) col = '#d2a248';
      P(g, x, y, col);
    }
  }
  // 穹顶天窗缝 + 精细黄铜折射大望远镜（带铜环与镜片反光！）
  R(g, cx - 10, 18, 20, 58, '#182042'); R(g, cx - 8, 20, 16, 54, '#242e5a');
  for (let i = 0; i < 36; i++) {
    const tx = cx - 4 + i, ty = 44 - Math.floor(i * 0.68);
    R(g, tx, ty, 10, 10, '#966a20');
    R(g, tx + 2, ty + 2, 6, 6, '#e8bc58');
    R(g, tx + 2, ty + 2, 3, 2, '#fff6c0');
    if (i % 12 === 0) R(g, tx, ty, 10, 2, '#fff0a8');
  }
  // 华贵星芒黄铜赤道饰带
  R(g, 12, 78, 114, 10, '#b48234'); R(g, 12, 78, 114, 4, '#f2ca6a');
  for (let x = 20; x < 120; x += 10) ellFill(g, x, 83, 1.8, 1.8, '#fff8cc');
  // 奶油雕石圆柱塔身（y = 88..156）
  R(g, 18, 88, 102, 68, '#f0e8e2');
  R(g, 18, 88, 16, 68, '#ffffff'); R(g, 104, 88, 16, 68, '#ccc0c4');
  for (let y = 98; y < 156; y += 12) R(g, 18, y, 102, 1, 'rgba(135,122,140,0.26)');
  // 两侧精致黄铜圆窗
  for (const wx of [38, 100]) {
    ellFill(g, wx, 112, 10.5, 10.5, '#b8883a'); ellFill(g, wx, 112, 7.8, 7.8, '#263464');
    ellFill(g, wx, 112, 6.2, 6.2, '#8ecaf6'); ellFill(g, wx - 2, 110, 2, 2, '#ffffff');
    R(g, wx - 7, 111, 15, 2, '#b8883a'); R(g, wx - 1, 105, 2, 15, '#b8883a');
  }
  // 拱门 + 三星金徽 + 星晶门灯 + 石阶
  ellFill(g, cx, 130, 16, 12, '#56382a');
  R(g, cx - 16, 130, 32, 27, '#764c34'); R(g, cx - 12, 132, 24, 25, '#9e6844');
  R(g, cx - 1, 132, 2, 25, '#56382a');
  ellFill(g, cx, 122, 2.2, 2.2, '#ffe880'); P(g, cx - 5, 124, '#ffd458'); P(g, cx + 5, 124, '#ffd458');
  R(g, cx - 24, 132, 4, 8, '#aee8ff'); R(g, cx + 20, 132, 4, 8, '#aee8ff');
  R(g, 12, 155, 114, 7, '#bfb4c4'); R(g, 12, 155, 114, 2, '#efe6f0');
  R(g, cx - 20, 160, 40, 6, '#ded4e0');

  const o = ArtHD.outline(c, '#362438');
  o.ax = 35; o.ay = 82;
  o.lights = [
    { x: -19, y: -29, w: 6, h: 6, round: true },
    { x: 13,  y: -29, w: 6, h: 6, round: true },
    { x: -5,  y: -70, w: 10, h: 26 },
  ];
  return o;
};

// 2f) 星湖双檐飞角凉亭（124×136 Hi-Bit，对应世界 62×68！）
ArtHD.makeLakePavilion = function (winter) {
  const W = 122, H = 134, c = U.canvas(W, H), g = c.ctx;
  const cx = 61;
  // 鎏金莲花宝顶
  P(g, cx, 2, '#ffffff'); ellFill(g, cx, 7, 4.5, 4.5, '#ffd452'); R(g, cx - 4, 11, 8, 4, '#c48832');
  // 上层青碧琉璃瓦飞檐（y = 15..35）
  for (let y = 15; y < 35; y++) {
    const p = (y - 15) / 20;
    const hw = Math.round(6 + Math.pow(p, 0.85) * 30);
    for (let x = cx - hw; x <= cx + hw; x++) {
      const col = winter && y < 29 ? '#f0f8ff' : ((x % 6 === 0) ? '#2a4e60' : (x < cx - hw + 8 ? '#78aebc' : '#427488'));
      P(g, x, y, col);
    }
  }
  R(g, cx - 38, 31, 8, 4, '#ffd858'); R(g, cx + 30, 31, 8, 4, '#ffd858');
  R(g, cx - 28, 35, 56, 6, '#b83c4c'); R(g, cx - 28, 37, 56, 2, '#ffd468');
  // 下层宏阔青碧琉璃翘角飞檐（y = 40..66）
  for (let y = 40; y < 66; y++) {
    const p = (y - 40) / 26;
    const hw = Math.round(26 + Math.pow(p, 0.88) * 32);
    for (let x = cx - hw; x <= cx + hw; x++) {
      const col = winter && y < 58 ? (y < 50 ? '#f8fcff' : '#d6e8f6')
        : ((x % 6 === 0) ? '#284c5e' : (x < cx - hw + 12 ? '#78aebc' : (y % 5 === 0 ? '#52869a' : '#3a667a')));
      P(g, x, y, col);
    }
  }
  // 鎏金翘角翼尖 + 雕花斗拱朱红额枋
  hdPoly(g, [[2, 58], [12, 61], [12, 65], [2, 62]], '#ffd858');
  hdPoly(g, [[W - 2, 58], [W - 12, 61], [W - 12, 65], [W - 2, 62]], '#ffd858');
  R(g, 12, 66, 98, 8, '#b83c4c'); R(g, 12, 68, 98, 2, '#ffd468');
  for (let x = 18; x < 106; x += 12) R(g, x, 71, 6, 3, '#8c2836'); // 雕花斗拱
  // 四根朱红漆亭柱 + 柱础
  for (const px of [20, 44, 72, 96]) {
    R(g, px, 74, 6, 42, '#b83c4c'); R(g, px, 74, 2, 42, '#ea7280'); R(g, px + 5, 74, 1, 42, '#842432');
    R(g, px - 2, 112, 10, 4, '#e6dee8');
  }
  // 两盏精致红绸暖宫灯（鎏金灯盖 + 柔和亮芯 + 红穗！）
  for (const lx of [32, 88]) {
    R(g, lx, 72, 2, 4, '#4a2a30');
    R(g, lx - 4, 76, 10, 2, '#ffd858');
    ellFill(g, lx + 1, 83, 5.5, 5.5, '#ec4a56');
    ellFill(g, lx + 1, 83, 3.2, 3.8, '#ffea98');
    R(g, lx - 4, 88, 10, 2, '#ffd858');
    R(g, lx, 90, 2, 5, '#ff7278');
  }
  // 镂空朱红美人靠栏杆 & 汉白玉双层石台基
  R(g, 20, 100, 26, 5, '#a43844'); R(g, 20, 100, 26, 2, '#dc606c');
  R(g, 74, 100, 26, 5, '#a43844'); R(g, 74, 100, 26, 2, '#dc606c');
  for (const rx of [25, 32, 39, 79, 86, 93]) R(g, rx, 105, 2, 8, '#842834');
  R(g, 12, 116, 98, 9, '#e2dae4'); R(g, 12, 116, 98, 3, '#faf6fa');
  R(g, 8, 124, 106, 8, '#bcb2be'); R(g, 8, 124, 106, 2, '#efe8f0');
  R(g, 48, 118, 26, 14, '#f4eef4'); R(g, 48, 125, 26, 2, '#c4bac8');

  const o = ArtHD.outline(c, '#362438');
  o.ax = 31; o.ay = 66;
  o.lights = [
    { x: -16, y: -27, w: 5, h: 6, round: true },
    { x: 13,  y: -27, w: 5, h: 6, round: true },
  ];
  return o;
};

// 2g) 东岸海岬宏伟大灯塔（148×308 Hi-Bit，对应世界 74×154！）
ArtHD.makeLighthouse = function (winter) {
  const W = 146, H = 306, c = U.canvas(W, H), g = c.ctx;
  const cx = 54;
  // 尖顶避雷针与海红圆穹顶
  R(g, cx - 1, 0, 2, 14, '#ffd862'); ellFill(g, cx, 11, 3.5, 3.5, '#ffe888');
  for (let y = 14; y < 44; y++) {
    const p = (y - 14) / 30;
    const hw = Math.round(4 + Math.sin(p * Math.PI * 0.5) * 18);
    R(g, cx - hw, y, hw * 2, 1, winter && y < 28 ? '#f4faff' : (y < 24 ? '#ec6678' : '#d24a5e'));
    if (!winter) R(g, cx - hw + 2, y, Math.max(2, hw >> 1), 1, '#ff94a4');
  }
  // 360° 通透黄铜灯室（菲涅尔透镜暖光！）
  R(g, cx - 17, 44, 34, 30, '#3e3248');
  R(g, cx - 14, 47, 28, 24, '#fff2b0');
  ellFill(g, cx, 59, 8, 8, '#ffffff');
  for (const gx of [cx - 8, cx, cx + 8]) R(g, gx, 46, 2, 26, '#52445a');
  // 观海铁艺挑台栏杆
  R(g, cx - 26, 74, 52, 6, '#54465c'); R(g, cx - 26, 74, 52, 2, '#867892');
  for (let rx = cx - 24; rx <= cx + 24; rx += 6) R(g, rx, 66, 2, 8, '#54465c');
  R(g, cx - 26, 65, 52, 2, '#867892');

  // 经典红白环纹圆柱塔身（带细腻柱面光影！y = 80..292）
  for (let y = 80; y < 292; y++) {
    const p = (y - 80) / 212;
    const hw = Math.round(18 + p * 14);
    const band = Math.floor((y - 80) / 36) % 2 === 0;
    for (let x = cx - hw; x <= cx + hw; x++) {
      const s = (x - cx) / Math.max(1, hw);
      let col;
      if (band) col = s < -0.35 ? '#ffffff' : s < 0.25 ? '#f6eee6' : '#d8ccc6';
      else col = s < -0.35 ? '#f47284' : s < 0.25 ? '#dd4e64' : '#b2364c';
      P(g, x, y, col);
    }
  }
  // 三扇塔身圆形铜框舷窗
  for (const wy of [126, 178, 228]) {
    ellFill(g, cx, wy, 7, 7, '#64546a'); ellFill(g, cx, wy, 5, 5, '#9ed8f4'); P(g, cx - 2, wy - 2, '#ffffff');
  }
  // 底层拱门与石座
  ellFill(g, cx, 268, 11, 9, '#643c26'); R(g, cx - 11, 268, 22, 24, '#885434'); R(g, cx - 9, 270, 18, 22, '#a86b3d');
  R(g, cx - 36, 290, 72, 12, '#aca0ae'); R(g, cx - 36, 290, 72, 3, '#ded4e0');

  // 右侧附属守塔人暖红瓦小屋（x = 84..142, y = 228..296）
  for (let y = 226; y < 252; y++) {
    const ins = Math.round((252 - y) * 0.45);
    R(g, 82 + ins, y, 60 - ins, 1, winter && y < 240 ? '#f4faff' : (y % 6 < 3 ? '#d85a6e' : '#bc465c'));
  }
  R(g, 86, 252, 54, 42, '#fff4e8');
  R(g, 100, 262, 22, 18, '#7a4a2b'); R(g, 103, 265, 16, 12, '#a2dcf6'); R(g, 110, 265, 2, 12, '#fff4e8');
  R(g, 84, 292, 58, 8, '#bcb0be');

  const o = ArtHD.outline(c, '#362438');
  o.ax = 27; o.ay = 152;
  o.beacon = { dx: 0, dy: -122 };
  o.lights = [
    { x: -7, y: -129, w: 14, h: 12 },
    { x: -2, y: -90, w: 5, h: 5, round: true },
    { x: -2, y: -64, w: 5, h: 5, round: true },
    { x: 24, y: -21, w: 8, h: 6 },
  ];
  return o;
};

// ===============================================================
//  3. 2x 高精细自然树冠（四季枫/银杏/樱/松/冬梅！）+ 2x 小橘猫
// ===============================================================
ArtHD.makeTree = function (kind, seed, palOverride) {
  const rnd = U.rng(seed * 7919 + 31);
  if (kind === 'pine') {
    const W = 60, H = 104, c = U.canvas(W, H), g = c.ctx;
    R(g, 26, 80, 8, 20, '#7a4e34'); R(g, 26, 80, 2, 20, '#a8754f'); R(g, 31, 80, 3, 20, '#5a3624');
    const pal = palOverride || ['#1d4636', '#2a6248', '#3c845e', '#66b686', '#94d6a8'];
    for (let i = 0; i < 5; i++) {
      const top = 4 + i * 16, h = 28, hw = 9 + i * 5.2, cx = 30;
      for (let y = top; y < top + h; y++) {
        const rel = (y - top) / h;
        let w = rel * hw + 2;
        for (let x = Math.round(cx - w); x <= Math.round(cx + w); x++) {
          const ox = (x - cx) / (hw + 1);
          const jag = ((x + i * 3) % 5 === 0) && y > top + h - 5;
          if (jag) continue;
          let s = 0.58 - ox * 0.42 - rel * 0.25 + (U.hash2(x + seed, y * 2) - 0.5) * 0.25;
          const idx = s < 0.2 ? 0 : s < 0.42 ? 1 : s < 0.66 ? 2 : s < 0.86 ? 3 : 4;
          P(g, x, y, pal[Math.min(idx, pal.length - 1)]);
        }
      }
    }
    const o = ArtHD.outline(c, '#282032');
    o.ax = 15; o.ay = 50;
    return o;
  }
  const W = 88, H = 108, c = U.canvas(W, H), g = c.ctx;
  // 精致有纹理的树干与树根
  R(g, 38, 56, 12, 46, '#845438'); R(g, 38, 56, 3, 46, '#a8724e'); R(g, 46, 56, 4, 46, '#623c28');
  R(g, 34, 96, 20, 6, '#845438'); R(g, 32, 100, 24, 3, '#5c3824');
  for (let y = 62; y < 96; y += 8) R(g, 42 + (y % 3), y, 2, 4, '#5c3824');

  const basePal = palOverride || (kind === 'cherry' ? ['#c46288', '#e888aa', '#ffb8ce', '#ffe8f0'] : ['#2a5e3e', '#3c844c', '#5eae5e', '#92d67c']);
  const pal5 = basePal.length >= 4 ? [U.mix(basePal[0], '#1e162c', 0.25), basePal[0], basePal[1], basePal[2], basePal[3]] : basePal;
  // 多层蓬松立体叶团（2x 细腻像素质感！）
  const blobs = [
    [44, 34, 24, 0.22], [26, 44, 19, 0.05], [62, 44, 19, 0.05],
    [34, 24, 17, 0.28], [54, 24, 17, 0.28], [44, 52, 20, -0.05],
    [20, 36, 13, 0.02], [68, 36, 13, 0.02], [44, 18, 15, 0.34],
  ];
  for (let y = 2; y < 74; y++) for (let x = 4; x < W - 4; x++) {
    let best = -1, bx = 0, by = 0, bd = 0, cnt = 0;
    for (const b of blobs) {
      const dx = (x - b[0]) / b[2], dy = (y - b[1]) / b[2];
      const d = Math.hypot(dx, dy);
      if (d <= 1) {
        cnt++;
        const h = 1 - d + b[3];
        if (h > best) { best = h; bx = dx; by = dy; bd = d; }
      }
    }
    if (best < 0) continue;
    // 2x 细叶簇纹理（模仿吉卜力/星露谷精致手绘叶群）
    const leafClump = U.hash2(Math.floor(x / 2) * 7 + seed, Math.floor(y / 2) * 11 - seed);
    let s = 0.62 - bx * 0.30 - by * 0.46 + (leafClump - 0.5) * 0.34 - (y / 84) * 0.24;
    if (bd > 0.84 && cnt > 1) s -= 0.28;
    const t = s + (U.dither(x, y) - 0.5) * 0.16;
    P(g, x, y, pal5[t < 0.18 ? 0 : t < 0.38 ? 1 : t < 0.60 ? 2 : t < 0.82 ? 3 : 4]);
  }
  // 樱花 / 红梅 / 秋枫点缀高光小花瓣与叶尖
  if (kind === 'cherry' || palOverride) {
    for (let k = 0; k < 28; k++) {
      const px = Math.round(18 + rnd() * 52), py = Math.round(12 + rnd() * 44);
      if (g.getImageData(px, py, 1, 1).data[3] > 20) R(g, px, py, 2, 2, pal5[4]);
    }
  }
  const o = ArtHD.outline(c, '#2d2034');
  o.ax = 22; o.ay = 52;
  return o;
};

// 3b) 2x 高精细软萌小橘猫（32×28 Hi-Bit！）
ArtHD.makeCat = function () {
  const mk = (walk, sleep) => {
    const W = 30, H = 26, c = U.canvas(W, H), g = c.ctx;
    if (sleep) {
      ellFill(g, 15, 17, 10, 6.5, '#f09b48');
      ellFill(g, 14, 15, 8, 4.5, '#ffb866');
      R(g, 11, 12, 2, 4, '#c86a24'); R(g, 16, 12, 2, 4, '#c86a24'); // 虎斑纹
      ellFill(g, 20, 15, 5.5, 4.8, '#ffb866');
      hdPoly(g, [[16, 11], [18, 6], [20, 11]], '#f09b48');
      hdPoly(g, [[21, 11], [23, 6], [25, 11]], '#f09b48');
      R(g, 19, 15, 3, 1, '#3b2a3a'); R(g, 23, 15, 2, 1, '#3b2a3a'); // 眯眼睡
      ellFill(g, 9, 20, 5, 2.5, '#ffe8d0'); // 白尾巴尖
    } else {
      // 蓬松翘起小尾巴
      hdLine(g, 7, 15, 3, 8, '#e88a38'); hdLine(g, 8, 15, 4, 8, '#ffb460');
      ellFill(g, 4, 7, 2.5, 2.5, '#fff4e6');
      // 身体与虎斑
      ellFill(g, 14, 16, 7.5, 5, '#f09b48'); ellFill(g, 14, 15, 6, 3.5, '#ffb866');
      ellFill(g, 15, 18, 5, 2.4, '#fff4e6');
      R(g, 11, 12, 2, 4, '#c86a24'); R(g, 15, 12, 2, 4, '#c86a24');
      // 小白爪爪
      const off = walk ? 2 : 0;
      R(g, 9 - off, 19, 3, 5, '#fff4e6'); R(g, 17 + off, 19, 3, 5, '#fff4e6');
      // 圆润猫头 + 粉嫩小耳尖 + 闪亮圆眼 + 腮红！
      ellFill(g, 21, 12, 6, 5.4, '#ffb866'); ellFill(g, 22, 14, 4.5, 3, '#fff4e6');
      hdPoly(g, [[16, 9], [18, 4], [21, 8]], '#f09b48'); P(g, 18, 7, '#ffa4bc');
      hdPoly(g, [[22, 8], [25, 4], [26, 9]], '#f09b48'); P(g, 24, 7, '#ffa4bc');
      R(g, 20, 11, 2, 2, '#2a1c30'); P(g, 20, 11, '#ffffff');
      R(g, 24, 11, 2, 2, '#2a1c30'); P(g, 24, 11, '#ffffff');
      P(g, 22, 13, '#ff809c'); P(g, 19, 13, '#ff9cb8'); P(g, 25, 13, '#ff9cb8');
    }
    const o = ArtHD.outline(c, '#3b2a3a');
    o.ax = 8; o.ay = 13;
    return o;
  };
  const r0 = mk(false, false), r1 = mk(true, false), sl = mk(false, true);
  return { right: [r0, r1], left: [ArtHD.flip(r0), ArtHD.flip(r1)], sleep: sl, sleepL: ArtHD.flip(sl) };
};

// 2g) 月影瞭望塔（2x Hi-Bit 104×144 逻辑像素：双层石基木构观景瞭望塔 + 环廊栏杆 + 暖灯与幽蓝鬼火灯笼 + 弯月尖顶！）
ArtHD.makeWatchtower = function (winter) {
  const W = 208, H = 288, c = U.canvas(W, H), g = c.ctx;
  const cx = 104;
  // 1) 石砖塔基与外旋木阶
  R(g, 52, 188, 104, 88, '#7a7288');
  R(g, 52, 188, 104, 10, '#a69eb6');
  for (let y = 198; y < 272; y += 14) {
    R(g, 54, y, 100, 2, '#5a5268');
    for (let x = 58 + ((y / 14) % 2) * 12; x < 148; x += 24) R(g, x, y, 2, 14, '#5a5268');
  }
  // 拱形木门（带铁环）
  R(g, 84, 224, 40, 52, '#5a3a2c');
  ellFill(g, 104, 226, 20, 14, '#5a3a2c');
  R(g, 88, 228, 32, 46, '#84563a');
  ellFill(g, 104, 228, 16, 11, '#84563a');
  for (let x = 94; x <= 114; x += 6) R(g, x, 220, 2, 54, '#643e2a');
  R(g, 110, 250, 4, 4, '#ffd458');
  // 底座花坛与藤蔓/积雪
  R(g, 42, 270, 124, 10, winter ? '#d4e6f6' : '#589c5a');
  for (let i = 0; i < 10; i++) {
    const fx = 48 + i * 12;
    ellFill(g, fx, 272, 4, 3, winter ? '#ffffff' : (i % 2 ? '#9ee2ff' : '#d6b4ff'));
  }

  // 2) 中段木结构支柱与交错斜撑
  R(g, 62, 124, 84, 66, '#584458');
  R(g, 66, 126, 76, 62, '#6e525c');
  // 四根粗木主柱
  for (const px of [58, 78, 122, 142]) {
    R(g, px, 118, 8, 72, '#9a623c'); R(g, px, 118, 3, 72, '#c88c5c'); R(g, px + 6, 118, 2, 72, '#6c4028');
  }
  // X 形木斜撑
  for (let i = 0; i < 60; i++) {
    R(g, 66 + Math.round(i * 1.2), 126 + i, 4, 3, '#b4784a');
    R(g, 138 - Math.round(i * 1.2), 126 + i, 4, 3, '#b4784a');
  }
  // 侧面圆拱窗（夜晚透暖光）
  R(g, 92, 142, 24, 26, '#3b2c44'); R(g, 95, 145, 18, 20, '#5a6e98');
  R(g, 103, 145, 2, 20, '#8a5a3c'); R(g, 95, 154, 18, 2, '#8a5a3c');

  // 3) 上层宽阔木质瞭望观景露台（带雕花栏杆 & 挂灯笼！）
  R(g, 38, 112, 132, 12, '#8a5434'); R(g, 38, 112, 132, 4, '#d89c66');
  // 观景台柱子（支撑屋顶）
  for (const px of [44, 72, 128, 156]) {
    R(g, px, 58, 8, 56, '#9a623c'); R(g, px, 58, 3, 56, '#d49a68');
  }
  // 镂空观景栏杆
  R(g, 40, 92, 128, 5, '#c88c58'); R(g, 40, 108, 128, 4, '#8a5434');
  for (let rx = 46; rx <= 160; rx += 10) R(g, rx, 96, 4, 12, '#a86e42');
  // 露台暖黄提灯（左） + 幽灵娘的淡蓝纸灯笼（右）
  R(g, 58, 66, 2, 10, '#4a3848');
  R(g, 53, 76, 12, 14, '#5a3e38'); R(g, 55, 78, 8, 10, '#ffe48a');
  R(g, 144, 66, 2, 10, '#4a3848');
  ellFill(g, 145, 83, 6, 6, '#92e4ff'); ellFill(g, 145, 83, 3.5, 3.5, '#e8fbff');
  R(g, 143, 89, 4, 5, '#7898e8');

  // 4) 典雅尖顶青黛瓦屋顶 + 弯月银饰风向标！
  const roofDark = winter ? '#7e9cb8' : '#3d406a';
  const roofMid  = winter ? '#b8d4ec' : '#585c8c';
  const roofHi   = winter ? '#eef8ff' : '#7e84b8';
  for (let y = 0; y < 56; y++) {
    const hw = Math.round(6 + y * 1.48);
    const col = y % 8 < 2 ? roofDark : y % 8 < 5 ? roofMid : roofHi;
    R(g, cx - hw, 10 + y, hw * 2, 1, col);
    if (y % 6 === 0 && hw > 14) {
      for (let sx = cx - hw + 8; sx < cx + hw - 8; sx += 16) P(g, sx, 10 + y, roofDark);
    }
  }
  // 檐口滚边
  R(g, 18, 64, 172, 6, '#6e4230'); R(g, 20, 62, 168, 3, winter ? '#ffffff' : '#d8a068');
  // 塔顶金色弯月风向标
  R(g, cx - 2, 0, 4, 14, '#ffd458');
  ellFill(g, cx + 1, 5, 6, 6, '#ffe888');
  ellFill(g, cx + 4, 4, 5, 5, 'rgba(0,0,0,0)');
  g.clearRect(cx + 2, 1, 6, 7);
  R(g, cx - 2, 10, 4, 6, '#ffd458');
  // 冬季屋檐垂冰与雪堆
  if (winter) {
    for (let ix = 24; ix < 184; ix += 14) R(g, ix, 70, 3, 5 + (ix % 5), '#dff4ff');
  } else {
    // 缠绕左柱的常春藤与浅紫夜花
    for (let iy = 72; iy < 190; iy += 12) {
      ellFill(g, 46 + (iy % 2) * 4, iy, 5, 4, '#448e54');
      P(g, 46 + (iy % 2) * 4, iy - 1, '#b8e8ff');
    }
  }
  const o = ArtHD.outline(c, '#2e2238');
  o.ax = 53; o.ay = 140;
  o.lights = [
    { x: -25, y: -102, w: 5, h: 6 },                       // 暖灯
    { x: 18, y: -100, w: 7, h: 7, round: true, col: '#9eeeff' }, // 幽蓝纸灯笼
    { x: -5, y: -68, w: 10, h: 11 },                       // 中层拱窗
  ];
  return o;
};

// 2h) 博丽风 · 云边绯樱神社本殿（2x Hi-Bit 124×104 逻辑像素：典雅飞檐大社 + 粗草注连绳与纸垂 + 赛钱箱 + 挂红提灯！）
ArtHD.makeShrine = function (winter) {
  const W = 248, H = 208, c = U.canvas(W, H), g = c.ctx;
  const cx = 124;
  // 1) 青石台基与正中三阶石梯
  R(g, 28, 162, 192, 34, '#7d7588'); R(g, 28, 162, 192, 6, '#aba3b8');
  for (let x = 36; x < 216; x += 22) R(g, x, 168, 2, 26, '#5c5468');
  R(g, 28, 180, 192, 2, '#5c5468');
  // 正中石阶
  for (let s = 0; s < 3; s++) {
    R(g, 92 - s * 4, 164 + s * 11, 64 + s * 8, 9, s % 2 ? '#c2bacb' : '#b2a9bc');
    R(g, 92 - s * 4, 173 + s * 11, 64 + s * 8, 2, '#6b6276');
  }

  // 2) 白墙朱柱社殿主体 + 木质回廊栏杆
  R(g, 38, 96, 172, 68, '#f6efe4'); R(g, 38, 96, 172, 8, '#dfd3c4');
  // 社殿木质格扇推门（左右）与正中神龛
  for (const gx of [52, 164]) {
    R(g, gx, 110, 32, 46, '#9a603a'); R(g, gx + 2, 112, 28, 42, '#f8f2e6');
    for (let lx = gx + 8; lx < gx + 30; lx += 7) R(g, lx, 112, 2, 42, '#8a5232');
    for (let ly = 120; ly < 154; ly += 10) R(g, gx + 2, ly, 28, 2, '#8a5232');
  }
  // 正中幽深神殿门与挂金摇铃
  R(g, 96, 106, 56, 56, '#4c343e'); R(g, 100, 110, 48, 50, '#6a4242');
  R(g, 122, 104, 4, 16, '#e6dcd2'); // 白铃绳
  ellFill(g, 124, 116, 7, 6, '#e8b434'); ellFill(g, 123, 115, 4, 3.5, '#ffe888');
  R(g, 120, 122, 8, 12, '#d8384c'); // 红白粗铃绪
  // 朱红立柱与回廊红栏杆
  for (const px of [38, 88, 154, 202]) {
    R(g, px, 94, 8, 70, '#c83446'); R(g, px, 94, 3, 70, '#ee5a6c'); R(g, px + 6, 94, 2, 70, '#881c2c');
  }
  R(g, 34, 148, 58, 5, '#c83446'); R(g, 156, 148, 58, 5, '#c83446');
  for (let rx = 42; rx < 88; rx += 10) R(g, rx, 153, 4, 10, '#a62638');
  for (let rx = 162; rx < 208; rx += 10) R(g, rx, 153, 4, 10, '#a62638');

  // 正中木质赛钱箱（经典博丽神社木格纹！）
  R(g, 102, 146, 44, 22, '#9a603a'); R(g, 100, 142, 48, 6, '#c88c58');
  for (let sx = 106; sx <= 142; sx += 6) R(g, sx, 144, 3, 2, '#4a2c1e');
  R(g, 112, 152, 24, 10, '#f6ebd4'); R(g, 116, 154, 16, 6, '#7a482c');

  // 檐下粗草注连绳 & 四枚白色之字纸垂 + 左右红色提灯！
  for (let x = 90; x <= 158; x++) {
    const sag = Math.round(Math.sin(((x - 90) / 68) * Math.PI) * 7);
    const thick = 5 + Math.round(Math.sin(((x - 90) / 68) * Math.PI) * 4);
    R(g, x, 96 + sag, 1, thick, x % 4 < 2 ? '#e4c274' : '#c69c4c');
  }
  for (const sx of [98, 114, 134, 150]) {
    R(g, sx, 106, 4, 4, '#ffffff'); R(g, sx + 2, 110, 4, 4, '#eef0fa'); R(g, sx, 114, 4, 4, '#ffffff');
  }
  for (const lx of [58, 182]) {
    R(g, lx + 3, 96, 2, 8, '#3b2834');
    ellFill(g, lx + 4, 110, 6, 8, '#e84052');
    ellFill(g, lx + 4, 110, 3.5, 5, '#ff9884');
    R(g, lx + 1, 102, 6, 2, '#3b2834'); R(g, lx + 1, 118, 6, 2, '#3b2834');
  }

  // 3) 宏伟日式飞檐入母屋青黛瓦屋顶 + 金饰千木与鲣木！
  const rD = winter ? '#7c9cb8' : '#383a58';
  const rM = winter ? '#bcd6ee' : '#52567c';
  const rH = winter ? '#f2f9ff' : '#767ca6';
  for (let y = 0; y < 62; y++) {
    const curve = Math.round(y * 1.62 + (y * y) * 0.0045);
    const hw = Math.min(118, 18 + curve);
    const col = y % 7 < 2 ? rD : y % 7 < 5 ? rM : rH;
    R(g, cx - hw, 34 + y, hw * 2, 1, col);
    if (y % 6 === 0) for (let vx = cx - hw + 8; vx < cx + hw - 8; vx += 14) P(g, vx, 34 + y, rD);
  }
  // 上翘朱红檐缘与金色鬼瓦
  R(g, 8, 92, 232, 7, '#a82638'); R(g, 10, 90, 228, 3, winter ? '#ffffff' : '#f2c858');
  R(g, cx - 44, 30, 88, 7, '#2d2e46'); R(g, cx - 42, 32, 84, 3, '#f2c858');
  // 交叉千木（神社标志性双角）
  for (let i = 0; i < 20; i++) {
    R(g, 80 - i, 30 - i, 5, 3, '#e8c474');
    R(g, 164 + i, 30 - i, 5, 3, '#e8c474');
  }
  // 屋脊三枚金色鲣木
  for (const kx of [102, 124, 146]) R(g, kx - 5, 24, 10, 6, '#ffd662');

  const o = ArtHD.outline(c, '#2d2034');
  o.ax = 63; o.ay = 100;
  o.lights = [
    { x: -34, y: -46, w: 6, h: 8, round: true, col: '#ff9c6e' },
    { x: 28, y: -46, w: 6, h: 8, round: true, col: '#ff9c6e' },
    { x: -5, y: -40, w: 10, h: 8, col: '#ffe296' },
  ];
  return o;
};

// 2i) 迷途竹林 · 永夜月见竹亭（2x Hi-Bit 84×84 逻辑像素：翠竹碧瓦圆月亭 + 满月纸灯笼 + 玉兔石雕！）
ArtHD.makeBambooGazebo = function (winter) {
  const W = 168, H = 168, c = U.canvas(W, H), g = c.ctx;
  const cx = 84;
  // 木质八角底座与双阶
  R(g, 24, 134, 120, 22, '#7e583c'); R(g, 24, 134, 120, 5, '#c69462');
  R(g, 58, 152, 52, 8, '#a8784e');
  // 翠竹支柱与栏杆
  for (const px of [30, 52, 108, 130]) {
    R(g, px, 72, 7, 64, '#4c8e52'); R(g, px, 72, 2, 64, '#86cc78');
    for (let ny = 84; ny < 130; ny += 16) R(g, px, ny, 7, 2, '#2d5c36');
  }
  R(g, 30, 118, 28, 4, '#6aa866'); R(g, 110, 118, 28, 4, '#6aa866');
  // 中央低茶几 + 发光满月纸灯笼 + 小白玉兔！
  R(g, 66, 122, 36, 10, '#8a5838'); R(g, 64, 118, 40, 5, '#c88e58');
  R(g, 76, 114, 6, 4, '#eef8f0'); R(g, 86, 114, 6, 4, '#eef8f0'); // 茶杯
  R(g, cx - 1, 68, 2, 12, '#4a3846');
  ellFill(g, cx, 88, 10, 10, '#fff2b0'); ellFill(g, cx, 88, 7, 7, '#fffce0');
  // 亭畔小白玉兔装饰
  ellFill(g, 46, 128, 5, 4, '#ffffff'); R(g, 44, 120, 2, 5, '#ffffff'); R(g, 47, 120, 2, 5, '#ffffff'); P(g, 48, 127, '#ff6884');
  // 碧绿琉璃曲檐竹瓦屋顶
  const tD = winter ? '#7e9eb8' : '#265c4a';
  const tM = winter ? '#bad6ec' : '#3c8668';
  const tH = winter ? '#f2faff' : '#6cc096';
  for (let y = 0; y < 52; y++) {
    const hw = Math.min(78, 10 + Math.round(y * 1.38));
    R(g, cx - hw, 20 + y, hw * 2, 1, y % 6 < 2 ? tD : y % 6 < 4 ? tM : tH);
  }
  R(g, 8, 70, 152, 6, '#284a3c'); R(g, 10, 68, 148, 3, winter ? '#ffffff' : '#ffd872');
  ellFill(g, cx, 16, 6, 6, '#ffe478');
  const o = ArtHD.outline(c, '#282436');
  o.ax = 43; o.ay = 81;
  o.lights = [{ x: -5, y: -42, w: 10, h: 10, round: true, col: '#fff0a4' }];
  return o;
};

// 2j) 迷途竹林 · 摇曳翠竹丛（2x Hi-Bit 32×56 逻辑像素，3 种形态！）
ArtHD.makeBamboo = function (variant, winter) {
  const W = 64, H = 112, c = U.canvas(W, H), g = c.ctx;
  const rnd = U.rng(8800 + variant * 131);
  const stalks = variant === 0 ? [18, 32, 46] : variant === 1 ? [14, 28, 42, 52] : [20, 36, 48];
  const sD = winter ? '#4c7672' : '#286442';
  const sM = winter ? '#72a498' : '#469c5a';
  const sL = winter ? '#b6dcd0' : '#82d87c';
  for (let idx = 0; idx < stalks.length; idx++) {
    const bx = stalks[idx];
    const lean = (idx - 1) * 0.08 + (rnd() - 0.5) * 0.06;
    const h = 76 + Math.floor(rnd() * 24);
    for (let y = 0; y < h; y++) {
      const py = 104 - y;
      const px = Math.round(bx + y * lean);
      R(g, px - 2, py, 5, 1, sM);
      P(g, px - 2, py, sL);
      P(g, px + 2, py, sD);
      if (y > 6 && y % 15 === 0) {
        R(g, px - 3, py, 7, 2, sD);
        R(g, px - 2, py - 1, 5, 1, winter ? '#e8f6ff' : '#b8f09c');
      }
    }
    // 顶部与中段纤细竹叶簇
    const topX = Math.round(bx + h * lean), topY = 104 - h;
    for (let l = 0; l < 11; l++) {
      const lx = topX + Math.round((rnd() - 0.5) * 26);
      const ly = topY + Math.round(rnd() * 34);
      const dir = lx < topX ? -1 : 1;
      const col = l % 3 === 0 ? sL : l % 3 === 1 ? sM : sD;
      R(g, lx, ly, 7, 2, col);
      R(g, lx + dir * 4, ly + 2, 5, 2, col);
      if (winter && l < 4) R(g, lx + 1, ly - 1, 4, 1, '#eef8ff');
    }
  }
  const o = ArtHD.outline(c, '#233230');
  o.ax = 16; o.ay = 53;
  return o;
};

// 2k) 幻想乡标志 · 朱红大鸟居（可从正下方穿过！陆地参道 / 雾之星湖水中两用！）
ArtHD.makeTorii = function (inWater, winter) {
  const W = 120, H = 128, c = U.canvas(W, H), g = c.ctx;
  const rD = '#8e1c2c', rM = '#d23244', rH = '#f45e6e', blk = '#2d2434';
  // 左右粗红柱（中心留出宽阔通道 28..92 -> 32px 逻辑宽度，小人丝滑穿行！）
  for (const px of [20, 90]) {
    R(g, px, 32, 10, 88, rM); R(g, px, 32, 3, 88, rH); R(g, px + 7, 32, 3, 88, rD);
    // 柱底黑石基座（水中鸟居带白浪圈！）
    if (inWater) {
      ellFill(g, px + 5, 118, 12, 4, 'rgba(235,252,255,0.85)');
      ellFill(g, px + 5, 119, 8, 2.5, '#72c8e8');
    } else {
      R(g, px - 2, 108, 14, 12, blk); R(g, px, 110, 10, 8, '#4e4658');
    }
  }
  // 下横梁（贯）
  R(g, 10, 44, 100, 8, rM); R(g, 10, 44, 100, 2, rH); R(g, 10, 50, 100, 2, rD);
  // 中央黑金扁额
  R(g, 53, 28, 14, 18, blk); R(g, 55, 30, 10, 14, '#3e324a'); R(g, 58, 33, 4, 8, '#ffd454');
  // 顶部双层反翘笠木
  R(g, 6, 22, 108, 9, rM); R(g, 6, 28, 108, 3, rD);
  R(g, 2, 16, 116, 7, blk);
  R(g, 0, 12, 10, 6, blk); R(g, 110, 12, 10, 6, blk);
  if (winter) R(g, 4, 14, 112, 3, '#eef8ff');
  // 注连绳与白色纸垂
  for (let x = 32; x <= 88; x++) {
    const sag = Math.round(Math.sin(((x - 32) / 56) * Math.PI) * 5);
    R(g, x, 52 + sag, 1, 3, x % 3 ? '#e4c274' : '#c69848');
  }
  for (const sx of [40, 58, 76]) {
    R(g, sx, 58, 3, 4, '#ffffff'); R(g, sx + 2, 62, 3, 4, '#e8ecf8');
  }
  const o = ArtHD.outline(c, '#2d2034');
  o.ax = 31; o.ay = 61;
  return o;
};

// 注入并串联进 Art / ArtContent 的季节切换（全自动无缝升级！）
ArtHD.applySeason = function (idx) {
  const s = SEASONS[idx % 4];
  const winter = s.id === 'winter';
  const key = s.id;
  if (!this.cache[key]) {
    const b = {
      house:        this.makeHouse(winter),
      clockTower:   this.makeClockTower(winter),
      greenhouse:   this.makeGreenhouse(winter),
      seasideCafe:  this.makeSeasideCafe(winter),
      observatory:  this.makeObservatory(winter),
      lakePavilion: this.makeLakePavilion(winter),
      lighthouse:   this.makeLighthouse(winter),
      watchtower:   this.makeWatchtower(winter),
      shrine:       this.makeShrine(winter),
      bambooGazebo: this.makeBambooGazebo(winter),
      torii:        this.makeTorii(false, winter),
      waterTorii:   this.makeTorii(true, winter),
      bamboos:      [0, 1, 2].map(v => this.makeBamboo(v, winter)),
    };
    // 四季高精树冠（秋日丰富红枫 + 橙枫 + 金黄银杏三树种！）
    const oakPals = s.id === 'autumn'
      ? [['#b82a2e', '#de4438', '#ff6e54', '#ffa478'], ['#c65c20', '#e8822e', '#ffaa44', '#ffd878'], ['#c4921c', '#e6b828', '#ffd846', '#fff28c']]
      : s.id === 'winter' ? null : [s.oakPal];
    const cherryPals = s.id === 'autumn'
      ? [['#a82630', '#d83a3c', '#f4624c', '#ff9c6e'], ['#c88e1c', '#ebb828', '#ffd844', '#fff48c']]
      : s.id === 'winter' ? [['#8a344e', '#c84868', '#ef6c8a', '#ffa8be']] : [s.cherryPal];
    const pinePal = winter ? ['#345064', '#507288', '#8eb0c8', '#d4e8f8', '#f6fbff'] : null;

    b.pines = [0, 1, 2].map(i => this.makeTree('pine', 10 + i, pinePal));
    b.oaks = oakPals ? [0, 1, 2].map(i => this.makeTree('oak', 20 + i, oakPals[i % oakPals.length])) : null;
    b.cherries = [0, 1, 2].map(i => this.makeTree('cherry', 30 + i, cherryPals[i % cherryPals.length]));
    this.cache[key] = b;
  }
  const B = this.cache[key];
  Art.house = B.house;
  Art.clockTower = B.clockTower;
  Art.greenhouse = B.greenhouse;
  Art.seasideCafe = B.seasideCafe;
  Art.observatory = B.observatory;
  Art.lakePavilion = B.lakePavilion;
  Art.lighthouse = B.lighthouse;
  Art.watchtower = B.watchtower;
  Art.shrine = B.shrine;
  Art.bambooGazebo = B.bambooGazebo;
  Art.torii = B.torii;
  Art.waterTorii = B.waterTorii;
  Art.bamboos = B.bamboos;
  Art.trees.pine = B.pines;
  if (B.oaks) Art.trees.oak = B.oaks; // 冬天保留原有写实光秃枯枝树！
  Art.trees.cherry = B.cherries;
};

ArtHD.init = function () {
  // 保留 js/art.js 中手工逐像素精绘的 20×28 可爱角色（脸型与五官最自然耐看！）
  // 建筑外观 / 四季树冠 / 大灯塔 / 小橘猫使用 2x Hi-Bit 精绘！
  Art.cat = ArtHD.makeCat();
  const origSetSeason = Art.setSeason;
  Art.setSeason = function (idx) {
    origSetSeason.call(this, idx);
    ArtHD.applySeason(idx);
  };
};
