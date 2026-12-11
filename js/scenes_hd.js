'use strict';
// =====================================================
//  640×360 参考级手绘像素特写渲染引擎（ScenesHD）
//  - 纯整数像素绘制 + Bayer 4×4 有序抖动光影（零模糊矢量渐变！）
//  - 融合三张参考图质感：
//    1) 错缝砖墙 + 暖铜吊灯三角抖动暖光锥（强冷暖明暗对比）+ 网格月夜大窗 + 挂画簇 + 绿植 + 编织地毯
//    2) 塞满斜放彩色精装书/胶片盒的高密木书架 + 深度环境光遮蔽 + 木纹拼接地板
//    3) 影院深胡桃木竖条护墙板 + 吊顶格栅射灯 + 两侧壁挂影院音箱 + 复古数字时钟
//  - 静态精绘层离屏缓存，动态窗景/黑胶旋转/数字时钟/灯火/影院溢色 60fps 丝滑运行
// =====================================================
const ScenesHD = { _cache: {} };

(function () {
  // 4×4 经典 Bayer 有序像素抖动矩阵（纯正独立游戏像素光影灵魂）
  const BAYER = [
     0,  8,  2, 10,
    12,  4, 14,  6,
     3, 11,  1,  9,
    15,  7, 13,  5,
  ];
  const bayerAt = (x, y) => (BAYER[((y & 3) << 2) | (x & 3)] + 0.5) / 16;

  // 整数像素基础原语
  const px = (g, x, y, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, 1, 1); };
  const rect = (g, x, y, w, h, c) => { if (w > 0 && h > 0) { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); } };

  // Bresenham 整数像素直线（绝不产生模糊抗锯齿！）
  function pxLine(g, x0, y0, x1, y1, col, th) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0; th = th || 1;
    let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    let sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
    const off = (th >> 1);
    g.fillStyle = col;
    while (true) {
      g.fillRect(x0 - off, y0 - off, th, th);
      if (x0 === x1 && y0 === y1) break;
      const e2 = err << 1;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }

  // 整数像素实心椭圆（纯像素边缘）
  function pxEllipse(g, cx, cy, rx, ry, col) {
    cx |= 0; cy |= 0; rx = Math.round(rx); ry = Math.round(ry);
    if (rx <= 0 || ry <= 0) return;
    g.fillStyle = col;
    const rx2 = rx * rx, ry2 = ry * ry;
    for (let dy = -ry; dy <= ry; dy++) {
      const span = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / ry2)) + 0.35);
      if (span >= 0) g.fillRect(cx - span, cy + dy, span * 2 + 1, 1);
    }
  }

  // 整数像素空心圆环
  function pxRing(g, cx, cy, r, col) {
    cx |= 0; cy |= 0; r = Math.round(r);
    g.fillStyle = col;
    let x = r, y = 0, err = 1 - r;
    while (x >= y) {
      g.fillRect(cx + x, cy + y, 1, 1); g.fillRect(cx + y, cy + x, 1, 1);
      g.fillRect(cx - y, cy + x, 1, 1); g.fillRect(cx - x, cy + y, 1, 1);
      g.fillRect(cx - x, cy - y, 1, 1); g.fillRect(cx - y, cy - x, 1, 1);
      g.fillRect(cx + y, cy - x, 1, 1); g.fillRect(cx + x, cy - y, 1, 1);
      y++;
      if (err < 0) err += 2 * y + 1;
      else { x--; err += 2 * (y - x + 1); }
    }
  }

  // 像素抖动色带填充（用于灯晕、月光、星云）
  function ditherDisc(g, cx, cy, r, col, maxIntensity, step) {
    cx |= 0; cy |= 0; r = Math.round(r); step = step || 1;
    g.fillStyle = col;
    const r2 = r * r;
    for (let y = -r; y <= r; y += step) {
      for (let x = -r; x <= r; x += step) {
        const d2 = x * x + y * y;
        if (d2 > r2) continue;
        const t = (1 - Math.sqrt(d2) / r) * maxIntensity;
        if (t > bayerAt((cx + x) / step, (cy + y) / step)) {
          g.fillRect(cx + x, cy + y, step, step);
        }
      }
    }
  }

  // 解析 #rrggbb -> [r,g,b] 及混合
  function hexRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbHex(r, gr, b) {
    return '#' + ((1 << 24) + (U.clamp(r | 0, 0, 255) << 16) + (U.clamp(gr | 0, 0, 255) << 8) + U.clamp(b | 0, 0, 255)).toString(16).slice(1);
  }
  function lerpPal(pal, t) {
    t = U.clamp(t, 0, 1);
    const idx = t * (pal.length - 1);
    const i0 = Math.floor(idx), i1 = Math.min(pal.length - 1, i0 + 1);
    return { c0: pal[i0], c1: pal[i1], f: idx - i0 };
  }

  // -----------------------------------------------------
  //  1. 精绘错缝砖墙 + 暖铜吊灯三角暖光锥（参考图 1 灵魂！）
  //  - 每个像素按到所有吊灯锥体的真实光照强度，经 Bayer 4×4 抖动
  //    在「冷紫灰影砖」与「暖琥珀金亮砖」之间硬朗分层！
  // -----------------------------------------------------
  function drawBrickWallLit(g, x0, y0, w, h, lamps, palSet) {
    // 5 阶色板（暗影冷砖 -> 过渡暖棕 -> 柔金暖砖 -> 明亮奶油金）
    const brickPal = (palSet && palSet.brick) || ['#3c3246', '#56475d', '#8c5e54', '#d4945e', '#f7cb82', '#ffebb0'];
    const mortarPal = (palSet && palSet.mortar) || ['#241d2c', '#362c3e', '#583b3a', '#8c5a3c', '#bc824e', '#dfb074'];
    const hiPal = (palSet && palSet.hi) || ['#4e415a', '#6d5c74', '#a87464', '#e8af74', '#ffe09c', '#fff6cc'];
    const bw = 16, bh = 8;

    // 预计算每个像素所在位置的光照强度（0..1）
    const lightAt = (pxX, pxY) => {
      let lv = 0.08; // 基础环境微光
      for (let i = 0; i < lamps.length; i++) {
        const L = lamps[i];
        const dy = pxY - L.y;
        const dx = Math.abs(pxX - L.x);
        if (dy < -10) continue;
        // 顶部灯罩周围微光
        if (dy < 2) {
          const d = Math.hypot(dx, dy);
          if (d < 20) lv = Math.max(lv, (1 - d / 20) * 0.65 * (L.p || 1));
          continue;
        }
        // 三角光锥（像参考图 1 那样清晰利落的光锥边！）
        const coneR = (L.topR || 7) + dy * (L.spread || 0.56);
        const maxH = L.maxH || 170;
        if (dy < maxH && dx < coneR + 8) {
          const edge = U.clamp((coneR - dx) / 14 + 0.5, 0, 1);
          const fall = Math.pow(U.clamp(1 - dy / maxH, 0, 1), 0.72);
          lv = Math.max(lv, edge * fall * (L.p || 1));
        }
      }
      return U.clamp(lv, 0, 1);
    };

    const img = g.createImageData(w, h);
    const data = img.data;
    const bRGB = brickPal.map(hexRgb);
    const mRGB = mortarPal.map(hexRgb);
    const hRGB = hiPal.map(hexRgb);

    for (let ry = 0; ry < h; ry++) {
      const wy = y0 + ry;
      const row = Math.floor(wy / bh);
      const inY = wy - row * bh;
      const stag = (row & 1) * (bw >> 1);
      // 顶底轻微环境暗角
      const topAO = ry < 14 ? (14 - ry) / 14 * 0.25 : 0;
      const botAO = ry > h - 10 ? (ry - (h - 10)) / 10 * 0.22 : 0;

      for (let rx = 0; rx < w; rx++) {
        const wx = x0 + rx;
        const colIdx = Math.floor((wx + stag) / bw);
        const inX = (wx + stag) - colIdx * bw;
        const bHash = U.hash2(colIdx + 31, row + 17);

        const isMortar = (inY === bh - 1) || (inX === bw - 1);
        const isHi = !isMortar && (inY === 0 || (inX === 0 && inY < bh - 2));
        const isLo = !isMortar && (inY === bh - 2);
        // 细微像素砖面斑点肌理
        const speck = (!isMortar && U.hash2(wx * 3, wy * 5) > 0.91) ? -0.08 : 0;

        let lv = lightAt(wx, wy) - topAO - botAO + (bHash - 0.5) * 0.14 + speck;
        if (isLo) lv -= 0.08;
        lv = U.clamp(lv, 0, 0.999);

        const pal = isMortar ? mRGB : (isHi ? hRGB : bRGB);
        const scaled = lv * (pal.length - 1);
        const i0 = Math.floor(scaled);
        const i1 = Math.min(pal.length - 1, i0 + 1);
        const f = scaled - i0;
        const c = (f > bayerAt(wx, wy)) ? pal[i1] : pal[i0];

        const idx = (ry * w + rx) << 2;
        data[idx] = c[0]; data[idx + 1] = c[1]; data[idx + 2] = c[2]; data[idx + 3] = 255;
      }
    }
    g.putImageData(img, x0 | 0, y0 | 0);
  }

  // -----------------------------------------------------
  //  2. 暖铜吊灯组件（参考图 1 吊灯！）
  // -----------------------------------------------------
  function drawPendantLamp(g, cx, topY, lampY, on) {
    cx |= 0; topY |= 0; lampY |= 0;
    // 顶部金属吊盘 + 细垂电线
    rect(g, cx - 4, topY, 9, 3, '#1e1824');
    rect(g, cx - 3, topY, 7, 2, '#4a3d52');
    rect(g, cx - 1, topY + 2, 2, lampY - topY - 8, '#1a1520');
    rect(g, cx, topY + 2, 1, lampY - topY - 8, '#382f42');
    // 铜色阶梯式复古灯罩
    rect(g, cx - 3, lampY - 8, 7, 2, '#241a24');
    rect(g, cx - 2, lampY - 7, 5, 2, '#9c5838');
    rect(g, cx - 6, lampY - 6, 13, 3, '#241a24');
    rect(g, cx - 5, lampY - 5, 11, 2, '#c87246');
    rect(g, cx - 4, lampY - 5, 4, 1, '#f0a068');
    rect(g, cx - 9, lampY - 3, 19, 4, '#241a24');
    rect(g, cx - 8, lampY - 2, 17, 2, '#b05e3a');
    rect(g, cx - 7, lampY - 2, 6, 1, '#e89660');
    rect(g, cx + 3, lampY - 2, 5, 2, '#7c3c28');
    // 发光玻璃灯泡与罩口暖反光
    if (on) {
      rect(g, cx - 6, lampY + 1, 13, 2, '#ffcf70');
      rect(g, cx - 4, lampY + 1, 9, 4, '#fff0b2');
      rect(g, cx - 2, lampY + 2, 5, 3, '#ffffff');
      px(g, cx - 7, lampY + 1, '#e2984a'); px(g, cx + 7, lampY + 1, '#e2984a');
      ditherDisc(g, cx, lampY + 4, 14, 'rgba(255,232,145,0.22)', 0.75, 1);
    } else {
      rect(g, cx - 4, lampY + 1, 9, 3, '#5c5468');
      rect(g, cx - 2, lampY + 1, 5, 2, '#867e94');
    }
  }

  // -----------------------------------------------------
  //  3. 影院/书房深胡桃木竖条护墙板（参考图 3 护墙板！）
  // -----------------------------------------------------
  function drawWainscot(g, x0, y0, w, h, dark) {
    const base = dark ? '#3c251c' : '#5e3b2a';
    const slat = dark ? '#4c3022' : '#744a34';
    const hi = dark ? '#64402e' : '#966446';
    const lo = dark ? '#241612' : '#3a2218';
    const rail = dark ? '#583828' : '#8a5a3c';
    const railHi = dark ? '#7c523c' : '#b88058';

    rect(g, x0, y0, w, h, base);
    // 顶部护墙腰线 + 投影
    rect(g, x0, y0, w, 5, rail);
    rect(g, x0, y0, w, 2, railHi);
    rect(g, x0, y0 + 5, w, 2, lo);
    // 竖向凹槽木条（参考图 3 的建筑韵律感！）
    for (let x = x0; x < x0 + w; x += 6) {
      rect(g, x, y0 + 7, 1, h - 13, lo);
      rect(g, x + 1, y0 + 7, 1, h - 13, hi);
      rect(g, x + 2, y0 + 7, 3, h - 13, slat);
    }
    // 底部踢脚线
    rect(g, x0, y0 + h - 6, w, 6, lo);
    rect(g, x0, y0 + h - 5, w, 3, rail);
    rect(g, x0, y0 + h - 5, w, 1, railHi);
  }

  // -----------------------------------------------------
  //  4. 精绘木纹拼接地板 + 深度墙角环境光遮蔽（参考图 2 地板！）
  // -----------------------------------------------------
  function drawWoodFloor(g, x0, y0, w, h, dark, plankH) {
    plankH = plankH || 11;
    const pals = dark
      ? ['#442d22', '#4e3528', '#3c271e', '#563b2c']
      : ['#7c4d32', '#8a5738', '#70442c', '#946040'];
    const hiCol = dark ? '#644636' : '#ad7650';
    const seamCol = dark ? '#241612' : '#4a2c1c';
    const grainCol = dark ? '#322018' : '#643c24';

    for (let y = y0, row = 0; y < y0 + h; y += plankH, row++) {
      const ph = Math.min(plankH, y0 + h - y);
      let x = x0 - ((row * 37) % 68);
      let colI = row * 3;
      while (x < x0 + w) {
        const len = 56 + Math.floor(U.hash2(colI, row + 9) * 44);
        const sx = Math.max(x0, x), ex = Math.min(x0 + w, x + len);
        const sw = ex - sx;
        if (sw > 0) {
          const base = pals[(colI + row) % pals.length];
          rect(g, sx, y, sw, ph, base);
          rect(g, sx, y, sw, 1, hiCol);
          rect(g, sx, y + ph - 1, sw, 1, seamCol);
          if (x >= x0) rect(g, sx, y, 1, ph, seamCol);
          // 细腻木纹短线与木结
          for (let k = 0; k < 3; k++) {
            const gx = sx + 6 + Math.floor(U.hash2(colI * 5 + k, row + 3) * Math.max(1, sw - 16));
            const gy = y + 2 + ((k * 3 + row) % Math.max(1, ph - 3));
            rect(g, gx, gy, 5 + (k % 3) * 4, 1, grainCol);
          }
          if (U.hash2(colI, row + 41) > 0.72 && sw > 24 && ph >= 7) {
            const kx = sx + 10 + Math.floor(U.hash2(colI, 88) * (sw - 20));
            rect(g, kx, y + (ph >> 1), 3, 2, seamCol);
            px(g, kx + 1, y + (ph >> 1), grainCol);
          }
        }
        x += len; colI++;
      }
    }
    // 顶部墙脚深度 AO 阴影带（参考图 2 的立体空间感！）
    rect(g, x0, y0, w, 3, 'rgba(14,10,20,0.48)');
    for (let dy = 3; dy < 10; dy++) {
      const t = (10 - dy) / 7 * 0.42;
      g.fillStyle = 'rgba(14,10,20,0.34)';
      for (let x = x0; x < x0 + w; x++) if (t > bayerAt(x, y0 + dy)) g.fillRect(x, y0 + dy, 1, 1);
    }
  }

  // -----------------------------------------------------
  //  5. 塞满斜放彩书与胶片盒的实木书架（参考图 2 灵魂！）
  // -----------------------------------------------------
  function drawPackedBookshelf(g, x, y, w, h, seed, tiers) {
    tiers = tiers || 3;
    // 投影
    rect(g, x + 3, y + 3, w, h, 'rgba(14,10,20,0.44)');
    // 外框
    rect(g, x - 1, y - 1, w + 2, h + 2, '#1c141c');
    rect(g, x, y, w, h, '#5a3624');
    rect(g, x, y, w, 3, '#8e5c3e');
    rect(g, x, y, w, 1, '#b88058');
    rect(g, x + w - 3, y, 3, h, '#3c2218');
    const shelfH = Math.floor((h - 8) / tiers);
    const bookCols = [
      ['#c94058', '#f06e84'], ['#3a7ab8', '#6aa8e2'], ['#d49a38', '#f6c864'],
      ['#3d8c5a', '#68bd84'], ['#8054b2', '#b084de'], ['#c86234', '#ec8e5a'],
      ['#d8d0c4', '#f6f0e4'], ['#38868e', '#62b6be'], ['#9e3848', '#cc5c6c'],
    ];

    for (let r = 0; r < tiers; r++) {
      const sy = y + 4 + r * shelfH;
      const sh = shelfH - 4;
      // 凹陷深影柜格
      rect(g, x + 4, sy, w - 8, sh, '#1e151c');
      rect(g, x + 4, sy, w - 8, 3, '#120d14'); // 顶板下方深阴影
      // 隔板
      rect(g, x + 2, sy + sh, w - 4, 4, '#6e442c');
      rect(g, x + 2, sy + sh, w - 4, 1, '#9e6c4a');
      rect(g, x + 2, sy + sh + 3, w - 4, 1, '#321e16');

      // 填充书本、斜放书与银色胶片盒/小摆件！
      let bx = x + 6;
      let k = seed * 13 + r * 19;
      while (bx < x + w - 10) {
        const hh = U.hash2(k, r + seed);
        if (hh > 0.84 && bx + 14 < x + w - 6 && r === tiers - 1) {
          // 叠放的复古电影胶片圆盒（参考图 2 标志道具！）
          for (let st = 0; st < 2; st++) {
            const fy = sy + sh - 4 - st * 4;
            rect(g, bx, fy, 13, 3, '#6e7688');
            rect(g, bx + 1, fy, 11, 1, '#b6becf');
            rect(g, bx, fy + 3, 13, 1, '#343846');
          }
          bx += 15; k++; continue;
        }
        if (hh > 0.70 && bx + 10 < x + w - 6) {
          // 斜靠着的书（参考图 2 倾斜书脊！）
          const pal = bookCols[k % bookCols.length];
          const bh2 = Math.min(sh - 3, 11 + (k % 5));
          for (let j = 0; j < bh2; j++) {
            const lean = Math.floor(j * 0.28);
            rect(g, bx + lean, sy + sh - 1 - j, 4, 1, pal[0]);
            px(g, bx + lean, sy + sh - 1 - j, pal[1]);
          }
          bx += 8; k++; continue;
        }
        // 直立精装书（带烫金书脊横纹）
        const bw2 = 3 + (k % 3);
        const bh2 = Math.min(sh - 2, 11 + Math.floor(U.hash2(k, 7) * Math.max(4, sh - 12)));
        const pal = bookCols[k % bookCols.length];
        const by = sy + sh - bh2;
        rect(g, bx, by, bw2, bh2, pal[0]);
        rect(g, bx, by, 1, bh2, pal[1]);
        if (bw2 >= 4) rect(g, bx + bw2 - 1, by, 1, bh2, '#1e1620');
        if (bh2 >= 11) {
          rect(g, bx, by + 3, bw2, 1, '#ffe6a8');
          if (k % 2 === 0) rect(g, bx, by + bh2 - 4, bw2, 1, '#ffe6a8');
        }
        bx += bw2 + (k % 5 === 0 ? 1 : 0);
        k++;
      }
    }
  }

  // -----------------------------------------------------
  //  6. 砖墙上的微型像素挂画簇（参考图 1 右墙！）
  // -----------------------------------------------------
  function drawMiniFrame(g, x, y, w, h, theme) {
    // 投影
    rect(g, x + 2, y + 3, w, h, 'rgba(18,12,24,0.42)');
    // 深胡桃木相框
    rect(g, x - 1, y - 1, w + 2, h + 2, '#1e1622');
    rect(g, x, y, w, h, '#6e4430');
    rect(g, x, y, w, 1, '#b67d56');
    rect(g, x, y, 1, h, '#9e6844');
    rect(g, x, y + h - 1, w, 1, '#382018');
    rect(g, x + w - 1, y, 1, h, '#382018');
    // 奶白内衬
    const ix = x + 3, iy = y + 3, iw = w - 6, ih = h - 6;
    rect(g, ix, iy, iw, ih, '#f6ead8');
    // 画面内嵌
    const px0 = ix + 2, py0 = iy + 2, pw = iw - 4, ph = ih - 4;
    if (theme === 'lighthouse') {
      rect(g, px0, py0, pw, ph >> 1, '#4c7cb8');
      rect(g, px0, py0 + (ph >> 1), pw, ph - (ph >> 1), '#2a4a7a');
      rect(g, px0 + (pw >> 1) - 2, py0 + 3, 4, ph - 6, '#f6f0ea');
      rect(g, px0 + (pw >> 1) - 2, py0 + 6, 4, 2, '#d84a54');
      rect(g, px0 + (pw >> 1) - 2, py0 + 11, 4, 2, '#d84a54');
      rect(g, px0 + (pw >> 1) - 1, py0 + 1, 2, 2, '#ffe068');
    } else if (theme === 'sakura') {
      rect(g, px0, py0, pw, ph, '#f8d8c8');
      rect(g, px0, py0 + ph - 5, pw, 5, '#689c60');
      rect(g, px0 + (pw >> 1) - 1, py0 + 8, 3, ph - 10, '#5a3a2c');
      pxEllipse(g, px0 + (pw >> 1), py0 + 7, 6, 4, '#f0789e');
      pxEllipse(g, px0 + (pw >> 1) - 1, py0 + 6, 4, 2, '#ffc2d6');
    } else if (theme === 'cat') {
      rect(g, px0, py0, pw, ph, '#2e385c');
      pxEllipse(g, px0 + (pw >> 1), py0 + ph - 5, 5, 4, '#e69648');
      pxEllipse(g, px0 + (pw >> 1), py0 + 6, 4, 3, '#f2aa58');
      px(g, px0 + (pw >> 1) - 3, py0 + 2, '#e69648'); px(g, px0 + (pw >> 1) + 3, py0 + 2, '#e69648');
      px(g, px0 + (pw >> 1) - 1, py0 + 6, '#1e1622'); px(g, px0 + (pw >> 1) + 2, py0 + 6, '#1e1622');
      px(g, px0 + 3, py0 + 3, '#ffe88a');
    } else if (theme === 'flowers') {
      rect(g, px0, py0, pw, ph, '#e6d8c4');
      rect(g, px0 + (pw >> 1) - 2, py0 + ph - 7, 5, 6, '#6298b8');
      px(g, px0 + (pw >> 1) - 2, py0 + 4, '#e04e68'); px(g, px0 + (pw >> 1) + 1, py0 + 3, '#ffd24e');
      px(g, px0 + (pw >> 1), py0 + 6, '#ff94b0'); px(g, px0 + (pw >> 1) - 1, py0 + 7, '#4c9452');
    } else {
      // 月夜山海
      rect(g, px0, py0, pw, ph, '#1f284c');
      pxEllipse(g, px0 + pw - 5, py0 + 5, 3, 3, '#fff0b8');
      for (let i = 0; i < pw; i++) {
        const mh = 4 + Math.round(Math.sin(i * 0.4) * 2 + 2);
        rect(g, px0 + i, py0 + ph - mh, 1, mh, '#364a72');
      }
    }
  }

  // -----------------------------------------------------
  //  7. 像素绿植（琴叶榕 / 开花仙人掌，零矢量模糊！）
  // -----------------------------------------------------
  function drawPixelPlant(g, cx, baseY, kind) {
    cx |= 0; baseY |= 0;
    if (kind === 'cactus') {
      // 盆底投影
      pxEllipse(g, cx, baseY + 2, 13, 4, 'rgba(16,10,20,0.42)');
      // 红陶小花盆
      rect(g, cx - 10, baseY - 16, 20, 16, '#1e141c');
      rect(g, cx - 9, baseY - 15, 18, 14, '#c4623c');
      rect(g, cx - 9, baseY - 15, 5, 14, '#e28456');
      rect(g, cx + 4, baseY - 15, 5, 14, '#8e3e26');
      rect(g, cx - 12, baseY - 19, 24, 5, '#1e141c');
      rect(g, cx - 11, baseY - 18, 22, 3, '#de7c4e');
      rect(g, cx - 11, baseY - 18, 22, 1, '#f8a878');
      // 仙人掌主茎与双臂（像素棱纹）
      rect(g, cx - 6, baseY - 46, 12, 28, '#1b2824');
      rect(g, cx - 5, baseY - 45, 10, 27, '#347a44');
      rect(g, cx - 4, baseY - 44, 3, 25, '#58ad56');
      rect(g, cx - 3, baseY - 43, 1, 22, '#90dc78');
      rect(g, cx + 2, baseY - 44, 3, 25, '#245834');
      // 左右小侧臂
      rect(g, cx - 12, baseY - 37, 7, 6, '#1b2824'); rect(g, cx - 12, baseY - 42, 5, 9, '#1b2824');
      rect(g, cx - 11, baseY - 41, 3, 7, '#4ca04c'); rect(g, cx - 11, baseY - 36, 6, 4, '#347a44');
      rect(g, cx + 5, baseY - 33, 7, 6, '#1b2824'); rect(g, cx + 7, baseY - 38, 5, 9, '#1b2824');
      rect(g, cx + 8, baseY - 37, 3, 7, '#2a663a'); rect(g, cx + 5, baseY - 32, 6, 4, '#347a44');
      // 顶上小粉花
      rect(g, cx - 3, baseY - 50, 6, 4, '#f06490');
      rect(g, cx - 2, baseY - 51, 4, 2, '#ffa8c4');
      px(g, cx, baseY - 49, '#ffe268');
      return;
    }
    // 琴叶榕/室内大绿植（参考图 1 立体手绘像素叶片！）
    pxEllipse(g, cx, baseY + 3, 20, 6, 'rgba(14,10,20,0.45)');
    // 木干
    rect(g, cx - 2, baseY - 78, 4, 58, '#281c1c');
    rect(g, cx - 1, baseY - 76, 2, 56, '#644432');
    // 多层次立体像素叶片簇（暗外框 + 深绿 + 中绿 + 亮黄绿高光）
    const leaves = [
      [-14, -42, 13, 7], [15, -40, 13, 7], [0, -52, 14, 8],
      [-18, -62, 14, 8], [18, -58, 14, 8], [0, -72, 15, 8],
      [-12, -84, 12, 7], [13, -82, 12, 7], [0, -94, 11, 7],
    ];
    for (const [dx, dy, rx, ry] of leaves) {
      pxEllipse(g, cx + dx, baseY + dy, rx + 1, ry + 1, '#182622');
      pxEllipse(g, cx + dx, baseY + dy, rx, ry, '#285e3c');
    }
    for (const [dx, dy, rx, ry] of leaves) {
      pxEllipse(g, cx + dx - 2, baseY + dy - 1, Math.round(rx * 0.72), Math.round(ry * 0.65), '#428e4e');
      pxEllipse(g, cx + dx - 4, baseY + dy - 2, Math.round(rx * 0.42), Math.round(ry * 0.36), '#78c464');
      px(g, cx + dx - 5, baseY + dy - 3, '#b8ea88');
    }
    // 红陶高盆（带光影分面与泥土）
    rect(g, cx - 15, baseY - 24, 30, 24, '#1c141c');
    rect(g, cx - 14, baseY - 23, 28, 22, '#b85c38');
    rect(g, cx - 14, baseY - 23, 7, 22, '#de8256');
    rect(g, cx - 12, baseY - 23, 2, 22, '#f4a878');
    rect(g, cx + 6, baseY - 23, 8, 22, '#7e3824');
    rect(g, cx - 18, baseY - 29, 36, 7, '#1c141c');
    rect(g, cx - 17, baseY - 28, 34, 5, '#d27248');
    rect(g, cx - 17, baseY - 28, 34, 2, '#f4a474');
    rect(g, cx - 14, baseY - 23, 28, 2, '#5a281c');
  }

  // -----------------------------------------------------
  //  8. 影院壁挂倾斜音箱（参考图 3 两侧音箱！）
  // -----------------------------------------------------
  function drawCinemaSpeaker(g, x, y, w, h, flip) {
    rect(g, x + (flip ? -2 : 2), y + 3, w, h, 'rgba(12,8,18,0.52)');
    rect(g, x - 1, y - 1, w + 2, h + 2, '#16121a');
    rect(g, x, y, w, h, '#3a2c30');
    rect(g, x, y, w, 2, '#624e54');
    rect(g, flip ? x + w - 3 : x, y, 3, h, '#241a20');
    // 编织音箱网罩
    const gx = x + (flip ? 2 : 4), gy = y + 4, gw = w - 6, gh = h - 8;
    rect(g, gx, gy, gw, gh, '#1e1a24');
    for (let yy = gy + 1; yy < gy + gh - 1; yy += 2) {
      for (let xx = gx + 1; xx < gx + gw - 1; xx += 2) {
        px(g, xx, yy, '#322c3c');
      }
    }
    // 隐约双单元低音/高音圆环
    pxRing(g, gx + (gw >> 1), gy + Math.round(gh * 0.32), Math.min(4, (gw >> 1) - 2), '#463e52');
    pxRing(g, gx + (gw >> 1), gy + Math.round(gh * 0.70), Math.min(6, (gw >> 1) - 1), '#463e52');
  }

  // -----------------------------------------------------
  //  9. 复古 3×5 发光像素数字时钟（参考图 1 右侧数字钟！）
  // -----------------------------------------------------
  const DIGITS = {
    '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'],
    '2': ['111', '001', '111', '100', '111'], '3': ['111', '001', '111', '001', '111'],
    '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '111', '001', '111'],
    '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '001', '010', '010'],
    '8': ['111', '101', '111', '101', '111'], '9': ['111', '101', '111', '001', '111'],
    ':': ['000', '010', '000', '010', '000'],
  };
  function drawDigitalClock(g, x, y, str, blink) {
    rect(g, x - 1, y - 1, 38, 17, '#14121c');
    rect(g, x, y, 36, 15, '#282434');
    rect(g, x, y, 36, 2, '#4a445a');
    rect(g, x + 2, y + 3, 32, 10, '#101c24');
    let cx = x + 4;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === ':' && !blink) { cx += 5; continue; }
      const bm = DIGITS[ch];
      if (bm) {
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 3; c++) {
            if (bm[r][c] === '1') px(g, cx + c * 2, y + 5 + r, '#7ef2d4');
            if (bm[r][c] === '1') px(g, cx + c * 2 + 1, y + 5 + r, '#4ac8b4');
          }
        }
      }
      cx += (ch === ':') ? 4 : 7;
    }
  }

  // -----------------------------------------------------
  //  10. 像素陶瓷热茶杯 + 袅袅热气（参考图 1 咖啡杯！）
  // -----------------------------------------------------
  function drawPixelMug(g, x, y, t, cupCol) {
    cupCol = cupCol || '#f2ece4';
    pxEllipse(g, x, y + 6, 11, 4, 'rgba(18,12,24,0.38)');
    pxEllipse(g, x, y + 5, 10, 3, '#cfc6be');
    pxEllipse(g, x, y + 4, 9, 3, '#fff9f2');
    // 杯身
    rect(g, x - 6, y - 5, 12, 10, '#221824');
    rect(g, x - 5, y - 4, 10, 8, cupCol);
    rect(g, x - 5, y - 4, 3, 8, '#ffffff');
    rect(g, x + 3, y - 4, 2, 8, '#ccc0b8');
    // 杯耳
    rect(g, x + 5, y - 3, 4, 6, '#221824');
    rect(g, x + 5, y - 2, 3, 4, cupCol);
    rect(g, x + 5, y - 1, 2, 2, '#5c3c2e');
    // 咖啡液面
    rect(g, x - 4, y - 4, 8, 2, '#7c482c');
    rect(g, x - 3, y - 4, 3, 1, '#b6784e');
    // 像素热气
    for (let k = 0; k < 3; k++) {
      const sy = Math.round(y - 8 - ((t * 12 + k * 7) % 18));
      const sx = Math.round(x - 3 + k * 3 + Math.sin(t * 2.4 + k * 1.6) * 2);
      if ((sx + sy) % 2 === 0) rect(g, sx, sy, 2, 1, 'rgba(255,250,240,0.62)');
      else px(g, sx, sy, 'rgba(255,250,240,0.48)');
    }
  }

  // -----------------------------------------------------
  //  11. 参考图 1 风格网格月夜/四季大窗（纯像素月晕 + 星星 + 远山灯火）
  // -----------------------------------------------------
  function drawCrispWindow(g, x, y, w, h, hour, t, weather, seasonId) {
    x |= 0; y |= 0; w |= 0; h |= 0;
    const sky = Scenes.skyColors(hour);
    const night = hour < 5.6 || hour >= 19.4;

    // 外窗框投影与深木外框
    rect(g, x - 6, y - 6, w + 14, h + 16, 'rgba(16,12,24,0.45)');
    rect(g, x - 5, y - 5, w + 10, h + 12, '#1e1824');
    rect(g, x - 4, y - 4, w + 8, h + 10, '#d8d4dc');
    rect(g, x - 4, y - 4, w + 8, 2, '#ffffff');
    rect(g, x - 7, y + h + 4, w + 14, 5, '#1e1824');
    rect(g, x - 6, y + h + 5, w + 12, 3, '#c8b4a0');
    rect(g, x - 6, y + h + 5, w + 12, 1, '#f4eae0');

    // 阶梯抖动像素天空（绝不使用平滑过渡，保留清晰像素层次！）
    const topC = weather === 'rain' ? U.mix(sky[0], night ? '#121830' : '#647892', 0.38) : sky[0];
    const botC = weather === 'rain' ? U.mix(sky[1], night ? '#1d2644' : '#7e90a8', 0.38) : sky[1];
    const skyBands = 7;
    for (let j = 0; j < h; j++) {
      const f = (j / h) * (skyBands - 1);
      const b0 = Math.floor(f), b1 = Math.min(skyBands - 1, b0 + 1), fr = f - b0;
      const c0 = U.mix(topC, botC, b0 / (skyBands - 1));
      const c1 = U.mix(topC, botC, b1 / (skyBands - 1));
      rect(g, x, y + j, w, 1, c0);
      if (fr > 0.12) {
        g.fillStyle = c1;
        for (let i = 0; i < w; i++) if (fr > bayerAt(i, j)) g.fillRect(x + i, y + j, 1, 1);
      }
    }

    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (night) {
      if (weather !== 'rain') {
        // 像素闪烁群星（1px 与 2px 错落）
        for (let k = 0; k < 28; k++) {
          const sx = x + 4 + ((k * 23 + 7) % (w - 8));
          const sy = y + 5 + ((k * 17 + 5) % Math.max(16, h - 42));
          if (Math.sin(t * 2.2 + k * 2.3) > -0.25) {
            const sz = (k % 5 === 0) ? 2 : 1;
            rect(g, sx, sy, sz, sz, k % 4 === 0 ? '#ffe8a4' : '#ffffff');
          }
        }
        // 参考图 1 同款像素满月 + 分层阶梯像素月晕！
        const mx = x + Math.round(w * 0.56), my = y + 28;
        ditherDisc(g, mx, my, 22, '#6298bc', 0.52, 1);
        ditherDisc(g, mx, my, 16, '#b8e0d8', 0.58, 1);
        pxEllipse(g, mx, my, 12, 12, '#eef6c8');
        pxEllipse(g, mx - 1, my - 1, 10, 10, '#fffce2');
        // 微淡月海纹理
        rect(g, mx + 3, my - 4, 3, 2, '#e2e6b4');
        rect(g, mx - 5, my + 3, 4, 2, '#e2e6b4');
      }
    } else {
      // 像素云朵
      const cx0 = x + Math.floor(((t * 6) % (w + 48)) - 24);
      const clHi = weather === 'rain' ? '#c2ccdc' : '#ffffff';
      const clLo = weather === 'rain' ? '#8c9ab0' : '#dcecf8';
      pxEllipse(g, cx0, y + 26, 16, 6, clLo);
      pxEllipse(g, cx0, y + 24, 15, 5, clHi);
      pxEllipse(g, cx0 + 10, y + 21, 9, 5, clHi);
      pxEllipse(g, cx0 - 9, y + 25, 8, 4, clHi);
    }

    // 远方小镇屋影 / 山丘 / 针叶林剪影 + 夜晚暖灯（呼应参考图 1 窗外灯火！）
    const farC = night ? '#152542' : (seasonId === 'winter' ? '#b0c8e4' : seasonId === 'autumn' ? '#9c6e7c' : '#6e9ec2');
    const nearC = night ? '#0e1b34' : (seasonId === 'winter' ? '#dce8f6' : seasonId === 'autumn' ? '#be6c42' : '#4a8e64');
    for (let i = 0; i < w; i++) {
      const fh = 24 + Math.round((Math.sin(i * 0.065) + Math.cos(i * 0.14)) * 7 + 7);
      rect(g, x + i, y + h - fh, 1, fh, farC);
    }
    // 近景剪影与几座温馨灯火小屋轮廓
    for (let i = 0; i < w; i++) {
      const nh = 12 + Math.round((Math.sin(i * 0.09 + 1.2) + Math.sin(i * 0.24)) * 4 + 4);
      rect(g, x + i, y + h - nh, 1, nh, nearC);
    }
    // 远村剪影塔楼与暖窗点点（夜晚极美！）
    const houses = [[10, 32, 12], [28, 22, 10], [46, 36, 14], [68, 28, 12], [84, 20, 10]];
    for (const [hx, hh2, hw] of houses) {
      if (hx + hw > w) continue;
      rect(g, x + hx, y + h - hh2, hw, hh2, night ? '#101d36' : U.mix(nearC, '#26344a', 0.35));
      if (night) {
        for (let wy2 = y + h - hh2 + 4; wy2 < y + h - 4; wy2 += 5) {
          for (let wx2 = x + hx + 2; wx2 < x + hx + hw - 2; wx2 += 4) {
            if (U.hash2(wx2, wy2) > 0.42) rect(g, wx2, wy2, 2, 2, U.hash2(wx2 + 3, wy2) > 0.5 ? '#ffe088' : '#80e8f4');
          }
        }
      }
    }

    // 同步四季天气飘落物（雨丝/冬雪/秋枫银杏/春樱）
    if (weather === 'rain' && seasonId !== 'winter') {
      for (let k = 0; k < 20; k++) {
        const rx = x + Math.floor((k * 17 + t * 28) % w), ry = y + Math.floor((k * 23 + t * 96) % h);
        rect(g, rx, ry, 1, 6, 'rgba(195,228,255,0.65)');
      }
    } else if (seasonId === 'winter') {
      for (let k = 0; k < 22; k++) {
        const sx = x + Math.floor((k * 19 + Math.sin(t + k) * 7 + w * 2) % w), sy = y + Math.floor((k * 17 + t * 22) % h);
        rect(g, sx, sy, k % 3 === 0 ? 2 : 1, k % 3 === 0 ? 2 : 1, '#ffffff');
      }
    } else if (seasonId === 'autumn') {
      const ac = ['#e24236', '#f28832', '#ffd242'];
      for (let k = 0; k < 12; k++) {
        const lx = x + Math.floor((k * 23 + t * 14 + Math.sin(t * 2 + k) * 6) % w);
        const ly = y + Math.floor((k * 19 + t * 18) % h);
        rect(g, lx, ly, 3, 2, ac[k % 3]);
      }
    } else if (seasonId === 'spring') {
      for (let k = 0; k < 10; k++) {
        const px2 = x + Math.floor((k * 21 + t * 12) % w), py2 = y + Math.floor((k * 17 + t * 14) % h);
        rect(g, px2, py2, 2, 2, '#ffc4d8');
      }
    }
    g.restore();

    // 精致网格法式窗格（参考图 1 竖 3 格 × 横 4 格经典木窗格！）
    const vCols = [Math.round(w * 0.33), Math.round(w * 0.67)];
    for (const vx of vCols) {
      rect(g, x + vx - 1, y, 3, h, '#e8e4ec');
      rect(g, x + vx - 1, y, 1, h, '#ffffff');
      rect(g, x + vx + 2, y, 1, h, '#9a96a8');
    }
    const hRows = [Math.round(h * 0.25), Math.round(h * 0.50), Math.round(h * 0.75)];
    for (const hy of hRows) {
      rect(g, x, y + hy - 1, w, 3, '#e8e4ec');
      rect(g, x, y + hy - 1, w, 1, '#ffffff');
      rect(g, x, y + hy + 2, w, 1, '#9a96a8');
    }
    // 窗内顶缘深阴影
    rect(g, x, y, w, 2, 'rgba(14,16,32,0.38)');
  }

  // -----------------------------------------------------
  //  12. 像素编织椭圆地毯（参考图 1 米白编织圆毯！）
  // -----------------------------------------------------
  function drawPixelRug(g, cx, cy, rx, ry) {
    pxEllipse(g, cx + 1, cy + 2, rx + 1, ry + 1, 'rgba(18,12,24,0.36)');
    pxEllipse(g, cx, cy, rx, ry, '#b8967a');
    pxEllipse(g, cx, cy, rx - 2, ry - 2, '#f0dec4');
    pxEllipse(g, cx, cy, rx - 8, ry - 5, '#d8b496');
    pxEllipse(g, cx, cy, rx - 11, ry - 7, '#f8ecd6');
    pxEllipse(g, cx, cy, Math.round(rx * 0.45), Math.round(ry * 0.45), '#e4c2a2');
    pxEllipse(g, cx, cy, Math.round(rx * 0.36), Math.round(ry * 0.36), '#f8ecd6');
  }

  // -----------------------------------------------------
  //  13. 影院深胡桃木吊顶格栅与嵌入式暖光筒灯（参考图 3 顶部！）
  // -----------------------------------------------------
  function drawCinemaCeiling(g, cw, ox, oy, lightsOn) {
    const chTop = oy + 16;
    if (chTop <= 0) return;
    rect(g, 0, 0, cw, chTop, '#241818');
    // 纵向木格栅条纹
    for (let x = 0; x < cw; x += 8) {
      rect(g, x, 0, 5, chTop - 3, '#362320');
      rect(g, x, 0, 1, chTop - 3, '#4c342e');
    }
    // 吊顶横梁收边
    rect(g, 0, chTop - 4, cw, 4, '#1a1114');
    rect(g, 0, chTop - 3, cw, 2, '#4a3028');
    // 嵌入式小暖射灯
    const spots = [ox + 152, ox + 264, ox + 376, ox + 488];
    for (const sx of spots) {
      rect(g, sx - 5, chTop - 7, 10, 4, '#1c141c');
      rect(g, sx - 4, chTop - 6, 8, 2, lightsOn ? '#ffe89c' : '#4a4256');
      if (lightsOn) rect(g, sx - 2, chTop - 6, 4, 1, '#ffffff');
    }
  }

  // =====================================================
  //  场景 1：640×360 参考级像素电视影院特写（融合图 1 + 图 2 + 图 3！）
  // =====================================================
  ScenesHD.drawTV = function (g, cw, ch, ox, oy, t, st) {
    const lightsOn = st.lightsOn !== false;
    const weather = st.weather || 'sun';
    const hour = st.hour ?? 20;
    const night = hour < 5.6 || hour >= 19.4;
    const sObj = (typeof Game !== 'undefined' && Game.season) ? Game.season() : SEASONS[0];
    const S = { x: Scenes.tvScreen.x * 2, y: Scenes.tvScreen.y * 2, w: Scenes.tvScreen.w * 2, h: Scenes.tvScreen.h * 2 };
    const floorY = oy + 298;
    const wainY = oy + 210;

    // 1) 离屏缓存整个精绘像素房间背景（砖墙 + 暖铜吊灯锥光 + 护墙板 + 挂画 + 音箱 + 书架 + 绿植 + 电视柜 + 地板 + 地毯）
    const cacheKey = `tv_${cw}_${ch}_${ox}_${oy}_${lightsOn ? 1 : 0}`;
    let bg = ScenesHD._cache[cacheKey];
    if (!bg) {
      bg = U.canvas(cw, ch);
      const c = bg.ctx;
      // 砖墙（右侧 2 盏 + 左侧窗边 1 盏暖铜吊灯投射清晰 Bayer 抖动三角暖光锥！）
      const lamps = lightsOn ? [
        { x: ox + 558, y: oy + 62, topR: 7, spread: 0.52, maxH: 175, p: 1.05 },
        { x: ox + 610, y: oy + 68, topR: 6, spread: 0.48, maxH: 165, p: 0.92 },
        { x: ox + 58, y: oy + 52, topR: 6, spread: 0.45, maxH: 150, p: 0.55 },
      ] : [
        // 关灯模式仍保留极微弱暖影过渡，整体沉入深蓝紫影院暗调
        { x: ox + 558, y: oy + 62, topR: 5, spread: 0.40, maxH: 90, p: 0.14 },
      ];
      if (ox > 40 && lightsOn) {
        lamps.push({ x: ox - 56, y: oy + 64, topR: 6, spread: 0.50, maxH: 160, p: 0.85 });
      }
      if (cw > ox + 680 && lightsOn) {
        lamps.push({ x: ox + 696, y: oy + 64, topR: 6, spread: 0.50, maxH: 160, p: 0.85 });
      }
      drawBrickWallLit(c, 0, 0, cw, wainY, lamps);

      // 深胡桃木竖条护墙板（图 3 影院围护感！）
      drawWainscot(c, 0, wainY, cw, floorY - wainY, !lightsOn);
      // 精绘木纹地板 + 墙角 AO 阴影
      drawWoodFloor(c, 0, floorY, cw, ch - floorY, !lightsOn, 11);
      // 编织米白椭圆地毯（微微露出在电视柜与操控条周围！）
      drawPixelRug(c, ox + 320, floorY + 34, 210, 34);

      // 顶部影院深胡桃木格栅吊顶与射灯（图 3）
      drawCinemaCeiling(c, cw, ox, oy, lightsOn);

      // 宽屏两侧额外丰富装饰：高密斜书架（图 2！）
      if (ox >= 66) {
        drawPackedBookshelf(c, Math.max(6, ox - 92), oy + 76, 82, floorY - (oy + 76) + 8, 3, 4);
      }
      if (cw - (ox + 640) >= 66) {
        drawPackedBookshelf(c, ox + 648, oy + 76, 82, floorY - (oy + 76) + 8, 9, 4);
      }

      // 右侧砖墙上的微型手绘像素挂画簇（图 1 灵魂！）
      drawMiniFrame(c, ox + 538, oy + 78, 36, 38, 'lighthouse');
      drawMiniFrame(c, ox + 580, oy + 72, 34, 34, 'cat');
      drawMiniFrame(c, ox + 542, oy + 122, 30, 30, 'flowers');
      drawMiniFrame(c, ox + 578, oy + 112, 38, 36, 'sakura');

      // 挂画上方两盏暖铜吊灯（图 1！）
      drawPendantLamp(c, ox + 558, oy + 14, oy + 60, lightsOn);
      drawPendantLamp(c, ox + 610, oy + 14, oy + 66, lightsOn);

      // 右侧电视旁小型塞满斜书的矮木书柜 + 龟背竹绿植（图 1 + 图 2！）
      drawPackedBookshelf(c, ox + 536, oy + 172, 86, 126, 7, 3);
      drawPixelPlant(c, ox + 622, floorY + 6, 'ficus');

      // 左侧窗下复古小木边桌 + 绿植
      drawPixelPlant(c, ox + 26, floorY + 8, 'ficus');
      rect(c, ox + 46, oy + 218, 56, 78, '#1c141c');
      rect(c, ox + 47, oy + 219, 54, 76, '#5c3824');
      rect(c, ox + 45, oy + 216, 58, 6, '#1c141c');
      rect(c, ox + 46, oy + 217, 56, 4, '#a46c44');
      rect(c, ox + 46, oy + 217, 56, 1, '#d29a68');
      // 边桌下层几本斜放精装书
      rect(c, ox + 51, oy + 228, 46, 26, '#26181c');
      const sb = ['#c94058', '#3a7ab8', '#d49a38', '#44945e', '#9a64c8', '#e07a3c'];
      for (let k = 0; k < 7; k++) {
        const bh2 = 16 + (k % 3) * 3;
        rect(c, ox + 54 + k * 6, oy + 254 - bh2, 5, bh2, sb[k % sb.length]);
        rect(g, 0, 0, 0, 0, '#000'); // noop
        rect(c, ox + 54 + k * 6, oy + 254 - bh2 + 3, 5, 1, '#ffe8b0');
      }

      // 电视两侧倾斜影院壁挂音箱（图 3 经典细节！）
      drawCinemaSpeaker(c, ox + 100, oy + 102, 16, 48, false);
      drawCinemaSpeaker(c, ox + 524, oy + 102, 16, 48, true);

      // 精绘实木电视柜（高光木纹台面 + 立体抽屉 + 精装书 + 复古主机）
      const cx0 = ox + 84, cy0 = oy + 256, cw0 = 472, ch0 = 64;
      rect(c, cx0 + 4, cy0 + ch0 - 2, cw0, 8, 'rgba(14,10,20,0.48)');
      rect(c, cx0 - 1, cy0 - 1, cw0 + 2, ch0 + 2, '#1a1218');
      // 台面
      rect(c, cx0, cy0, cw0, 8, '#a66e44');
      rect(c, cx0, cy0, cw0, 2, '#d89f6c');
      rect(c, cx0, cy0 + 7, cw0, 1, '#583420');
      // 柜体
      rect(c, cx0, cy0 + 8, cw0, ch0 - 8, '#6e4228');
      rect(c, cx0 + 10, cy0 + 14, 136, 40, '#2c1a16');
      rect(c, cx0 + 326, cy0 + 14, 136, 40, '#2c1a16');
      // 中间双抽屉
      for (let d = 0; d < 2; d++) {
        const dy = cy0 + 14 + d * 21;
        rect(c, cx0 + 156, dy, 160, 18, '#845234');
        rect(c, cx0 + 156, dy, 160, 2, '#aa744e');
        rect(c, cx0 + 156, dy + 17, 160, 1, '#442618');
        rect(c, cx0 + 224, dy + 7, 24, 4, '#241818');
        rect(c, cx0 + 225, dy + 8, 22, 2, '#f0c45c');
      }
      // 柜脚
      rect(c, cx0 + 8, cy0 + ch0, 10, 8, '#3a2016');
      rect(c, cx0 + cw0 - 18, cy0 + ch0, 10, 8, '#3a2016');

      // 电视背板与厚重黑曜石影院边框（图 3 影院大幕！）
      rect(c, ox + 286, oy + 244, 68, 14, '#1e1a26');
      rect(c, ox + 266, oy + 253, 108, 4, '#16121c');
      rect(c, ox + 268, oy + 253, 104, 1, '#4c465e');
      // 幕布阴影
      rect(c, ox + S.x - 10, oy + S.y - 6, S.w + 26, S.h + 24, 'rgba(12,8,18,0.48)');
      // 立体深木 + 黑金属双重影院外框
      rect(c, ox + S.x - 13, oy + S.y - 13, S.w + 26, S.h + 26, '#14101a');
      rect(c, ox + S.x - 11, oy + S.y - 11, S.w + 22, S.h + 22, '#342c3e');
      rect(c, ox + S.x - 11, oy + S.y - 11, S.w + 22, 2, '#5c526e');
      rect(c, ox + S.x - 11, oy + S.y - 11, 2, S.h + 22, '#4a425a');
      rect(c, ox + S.x - 6, oy + S.y - 6, S.w + 12, S.h + 12, '#181420');
      rect(c, ox + S.x - 2, oy + S.y - 2, S.w + 4, S.h + 4, '#0c0a12');

      // 电视柜台面上可爱像素摆件：开花仙人掌 + 遥控器 + 叠放录像带
      drawPixelPlant(c, ox + 106, cy0 + 2, 'cactus');
      // 遥控器
      rect(c, ox + 474, cy0 - 5, 34, 7, '#1a1622');
      rect(c, ox + 475, cy0 - 4, 32, 5, '#3e384e');
      rect(c, ox + 478, cy0 - 3, 3, 2, '#f05e78');
      rect(c, ox + 484, cy0 - 3, 3, 2, '#78c8f8');
      rect(c, ox + 490, cy0 - 3, 3, 2, '#ffd464');
      // 柜左小叠彩色电影盒
      rect(c, ox + 132, cy0 - 5, 34, 5, '#c94058'); rect(c, ox + 132, cy0 - 5, 34, 1, '#f4788e');
      rect(c, ox + 136, cy0 - 10, 30, 5, '#3a7ab8'); rect(c, ox + 136, cy0 - 10, 30, 1, '#78b4ea');

      ScenesHD._cache[cacheKey] = bg;
    }

    // 绘制缓存好的像素背景
    g.drawImage(bg, 0, 0);

    // 2) 动态图层：左侧参考图 1 同款网格月夜/四季窗（100% 完整可见！）
    const wx = ox + 8, wy = oy + 26, ww = 86, wh = 148;
    drawCrispWindow(g, wx, wy, ww, wh, hour, t, weather, sObj.id);
    // 左窗边迷你吊灯
    drawPendantLamp(g, ox + 96, oy + 14, oy + 52, lightsOn);
    // 左边桌热气腾腾的像素咖啡杯
    drawPixelMug(g, ox + 74, oy + 213, t, '#f4ece2');
    // 右侧书柜顶上参考图 1 同款实时发光像素数字时钟（显示真实游戏时间 HH:MM！）
    const hh = Math.floor(hour) % 24, mm = Math.floor((hour - Math.floor(hour)) * 60);
    const clkStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    drawDigitalClock(g, ox + 558, oy + 155, clkStr, Math.floor(t * 2) % 2 === 0);

    // 3) 关灯影院模式：深邃蓝紫暗调 + 像素抖动斜月光束 + 三分区电视 Ambilight 像素高光！
    const tl = st.tvLight;
    if (!lightsOn) {
      const darkCol = (hour >= 7 && hour < 17) ? '#586084' : '#242c54';
      g.save();
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = weather === 'rain' ? U.mix(darkCol, '#141830', 0.35) : darkCol;
      g.fillRect(0, 0, cw, ch);
      g.restore();

      // 重绘左窗内景（让窗外月光星空透亮，不被室内压暗！）
      drawCrispWindow(g, wx, wy, ww, wh, hour, t, weather, sObj.id);
      drawDigitalClock(g, ox + 558, oy + 155, clkStr, Math.floor(t * 2) % 2 === 0);

      // 晴夜像素抖动月光斜束（纯像素感！）
      if (night && weather !== 'rain') {
        g.fillStyle = 'rgba(180,222,255,0.22)';
        for (let y = wy; y < floorY + 26; y += 2) {
          const p = (y - wy) / (floorY + 26 - wy);
          const lx = Math.floor(wx + p * 44), rx = Math.floor(wx + ww + p * 92);
          const dens = (1 - p * 0.65) * 0.52;
          for (let x = lx; x < rx; x += 2) {
            if (dens > bayerAt(x >> 1, y >> 1)) g.fillRect(x, y, 2, 2);
          }
        }
      }

      // 屏幕实时三分区像素 Ambilight 影院漫射 + 柜沿/音箱/木框锐利反光边！
      const pulse = st.playing ? (tl ? tl.lum : (0.88 + Math.sin(t * 2.5) * 0.12)) : 0.44;
      const cMain = (st.playing && tl) ? tl.center : '165,212,255';
      const cLeft = (st.playing && tl) ? tl.left : '140,190,250';
      const cRight = (st.playing && tl) ? tl.right : '140,190,250';
      g.save();
      g.globalCompositeOperation = 'lighter';
      ditherDisc(g, ox + 320, oy + 132, 235, `rgba(${cMain},${(0.14 * pulse).toFixed(3)})`, 0.92, 2);
      ditherDisc(g, ox + 152, oy + 132, 130, `rgba(${cLeft},${(0.14 * pulse).toFixed(3)})`, 0.85, 2);
      ditherDisc(g, ox + 488, oy + 132, 130, `rgba(${cRight},${(0.14 * pulse).toFixed(3)})`, 0.85, 2);
      // 电视柜台面与音箱内沿高光反光条
      rect(g, ox + 86, oy + 256, 152, 2, `rgba(${cLeft},${(0.45 * pulse).toFixed(3)})`);
      rect(g, ox + 238, oy + 256, 164, 2, `rgba(${cMain},${(0.55 * pulse).toFixed(3)})`);
      rect(g, ox + 402, oy + 256, 152, 2, `rgba(${cRight},${(0.45 * pulse).toFixed(3)})`);
      rect(g, ox + 115, oy + 102, 1, 48, `rgba(${cLeft},${(0.50 * pulse).toFixed(3)})`);
      rect(g, ox + 524, oy + 102, 1, 48, `rgba(${cRight},${(0.50 * pulse).toFixed(3)})`);
      g.restore();
    } else if (st.playing && tl) {
      g.save(); g.globalCompositeOperation = 'lighter';
      ditherDisc(g, ox + 320, oy + 132, 200, `rgba(${tl.center},0.10)`, 0.75, 2);
      g.restore();
    }

    // 4) 电视电源 LED 与待机像素屏幕
    rect(g, ox + S.x + S.w - 14, oy + S.y + S.h + 4, 5, 3, st.playing ? '#7cf0a0' : '#ff687c');
    if (!st.playing) {
      for (let j = 0; j < S.h; j += 2) {
        const sc = U.mix('#181f3a', '#28365c', j / S.h);
        rect(g, ox + S.x, oy + S.y + j, S.w, 2, sc);
        if (j % 4 === 0) rect(g, ox + S.x, oy + S.y + j, S.w, 1, 'rgba(0,0,0,0.18)');
      }
      // 柔和斜角玻璃像素高光带
      for (let k = 0; k < 110; k++) {
        px(g, ox + S.x + 240 + k, oy + S.y + Math.floor(k * 1.4), 'rgba(255,255,255,0.08)');
        px(g, ox + S.x + 262 + k, oy + S.y + Math.floor(k * 1.4), 'rgba(255,255,255,0.06)');
      }
    } else {
      rect(g, ox + S.x, oy + S.y, S.w, S.h, '#000000');
    }
  };

  // =====================================================
  //  场景 2：640×360 参考级像素复古唱片机桌面特写
  //  - 深胡桃木桌板 + 左上暖台灯光晕 + 插画唱片封套叠堆 + 手工蕾丝圆垫
  //  - 精雕黄铜包角黑胶机 + 纯像素微密音轨黑胶 + 抖动双扇反光 + 频闪点 + S 唱臂
  //  - 陶瓷热茶杯 + 迷你花瓶 + 角落茂盛龟背竹叶片
  // =====================================================
  ScenesHD.drawMusic = function (g, cw, ch, ox, oy, t, st) {
    const cacheKey = `mu_${cw}_${ch}_${ox}_${oy}`;
    let bg = ScenesHD._cache[cacheKey];
    if (!bg) {
      bg = U.canvas(cw, ch);
      const c = bg.ctx;
      // 深胡桃木竖纹桌面（图 2 木质质感！）
      const cols = ['#5c3824', '#68402a', '#523220', '#70462e'];
      const pw = 36;
      for (let x = -((cw - 640) >> 1) % pw - pw, i = 0; x < cw; x += pw, i++) {
        rect(c, x, 0, pw, ch, cols[i % cols.length]);
        rect(c, x, 0, 1, ch, '#341e14');
        rect(c, x + 1, 0, 1, ch, '#86563a');
        for (let y = (i * 19) % 34; y < ch; y += 34) {
          rect(c, x + 6 + ((y * 5) % 20), y, 1, 14 + (y % 12), '#462a1a');
        }
      }
      // 左上角斜照温暖琥珀台灯光晕（Bayer 4×4 抖动！）
      ditherDisc(c, ox + 120, oy + 76, 260, 'rgba(255,212,130,0.13)', 0.92, 2);
      ditherDisc(c, ox + 86, oy + 46, 130, 'rgba(255,232,165,0.14)', 0.85, 2);

      // 左上/左下角叠放的像素插画黑胶封套（《海边落日》《樱花夜曲》）
      const drawSleeve = (sx, sy, w, h, theme) => {
        rect(c, sx + 3, sy + 4, w, h, 'rgba(16,10,20,0.44)');
        rect(c, sx - 1, sy - 1, w + 2, h + 2, '#1c141c');
        rect(c, sx, sy, w, h, '#f2e8da');
        const ix = sx + 4, iy = sy + 4, iw = w - 8, ih = h - 14;
        if (theme === 'sunset') {
          rect(c, ix, iy, iw, ih >> 1, '#f08660');
          rect(c, ix, iy + (ih >> 1), iw, ih - (ih >> 1), '#3c5482');
          pxEllipse(c, ix + (iw >> 1), iy + (ih >> 1) - 2, 10, 10, '#ffe078');
          rect(c, ix + (iw >> 1) - 8, iy + (ih >> 1) + 3, 16, 2, '#ffd068');
          rect(c, ix + (iw >> 1) - 5, iy + (ih >> 1) + 7, 10, 2, '#f0a65c');
        } else {
          rect(c, ix, iy, iw, ih, '#22284c');
          pxEllipse(c, ix + iw - 12, iy + 12, 6, 6, '#fff0b8');
          pxEllipse(c, ix + 16, iy + ih - 10, 14, 9, '#ec7ca4');
          pxEllipse(c, ix + 14, iy + ih - 12, 9, 5, '#ffc4d8');
          for (let k = 0; k < 8; k++) px(c, ix + 4 + (k * 9) % (iw - 8), iy + 4 + (k * 7) % 18, '#ffffff');
        }
        rect(c, ix, sy + h - 7, iw - 14, 2, '#5c463c');
        rect(c, ix, sy + h - 4, iw - 24, 1, '#9c8678');
      };
      drawSleeve(ox - 16, oy + 250, 74, 76, 'sunset');
      drawSleeve(ox + 10, oy + 276, 68, 70, 'sakura');

      // 精绣像素波浪蕾丝圆垫（带深投影与镂空花纹）
      const lx = ox + 204, ly = oy + 186;
      pxEllipse(c, lx + 4, ly + 6, 178, 160, 'rgba(18,10,20,0.34)');
      for (let a = 0; a < 56; a++) {
        const an = (a / 56) * Math.PI * 2;
        pxEllipse(c, lx + Math.cos(an) * 176, ly + Math.sin(an) * 158, 7, 7, '#e8dcc8');
        pxEllipse(c, lx + Math.cos(an) * 175, ly + Math.sin(an) * 157, 5, 5, '#fff7ea');
      }
      pxEllipse(c, lx, ly, 174, 156, '#f8eedc');
      pxEllipse(c, lx, ly, 162, 144, '#e6d4bc');
      pxEllipse(c, lx, ly, 158, 140, '#fffaf0');
      // 蕾丝绣点圈
      for (let a = 0; a < 44; a++) {
        const an = (a / 44) * Math.PI * 2;
        rect(c, Math.round(lx + Math.cos(an) * 166) - 1, Math.round(ly + Math.sin(an) * 149) - 1, 2, 2, '#d8c2a6');
      }

      // 发烧级胡桃木黄铜黑胶唱机机身（x = ox+62..ox+362, y = oy+42..oy+322）
      const px0 = ox + 62, py0 = oy + 42, pw0 = 300, ph0 = 280;
      rect(c, px0 + 6, py0 + 8, pw0, ph0, 'rgba(16,10,20,0.42)');
      rect(c, px0 - 2, py0 - 2, pw0 + 4, ph0 + 4, '#1a121c');
      rect(c, px0, py0, pw0, ph0, '#8c5432');
      rect(c, px0, py0, pw0, 6, '#c48654');
      rect(c, px0, py0, pw0, 2, '#e2ac78');
      rect(c, px0, py0 + ph0 - 9, pw0, 9, '#56321e');
      rect(c, px0 + pw0 - 6, py0, 6, ph0, '#6a3e24');
      // 细腻机身木纹
      for (let y = py0 + 8; y < py0 + ph0 - 12; y += 7) rect(c, px0 + 4, y, pw0 - 12, 1, 'rgba(60,30,18,0.22)');
      // 四角黄铜铆钉包角
      for (const [cx2, cy2] of [[px0, py0], [px0 + pw0 - 14, py0], [px0, py0 + ph0 - 14], [px0 + pw0 - 14, py0 + ph0 - 14]]) {
        rect(c, cx2, cy2, 14, 14, '#241818');
        rect(c, cx2 + 1, cy2 + 1, 12, 12, '#c8943c');
        rect(c, cx2 + 2, cy2 + 2, 10, 2, '#f8dc84');
        rect(c, cx2 + 2, cy2 + 2, 2, 10, '#f0c86c');
        px(c, cx2 + 4, cy2 + 4, '#5a3a18'); px(c, cx2 + 9, cy2 + 9, '#5a3a18');
      }
      // 奶油拉丝面板
      rect(c, px0 + 11, py0 + 13, pw0 - 22, ph0 - 28, '#261a22');
      rect(c, px0 + 13, py0 + 15, pw0 - 26, ph0 - 32, '#e6d8c0');
      rect(c, px0 + 13, py0 + 15, pw0 - 26, 2, '#fff8ec');
      for (let y = py0 + 18; y < py0 + ph0 - 18; y += 4) rect(c, px0 + 14, y, pw0 - 28, 1, 'rgba(180,160,136,0.24)');

      // 金属转盘底圈
      const vcx = ox + 190, vcy = oy + 178;
      pxEllipse(c, vcx + 2, vcy + 3, 118, 118, 'rgba(40,28,34,0.32)');
      pxEllipse(c, vcx, vcy, 118, 118, '#2c2836');
      pxEllipse(c, vcx, vcy, 115, 115, '#9ea4b6');
      pxEllipse(c, vcx, vcy, 111, 111, '#d6dae8');
      // 预绘高精度纯像素黑胶盘面（26 圈微密音轨 + Bayer 抖动双扇高光！）
      pxEllipse(c, vcx, vcy, 106, 106, '#14121c');
      for (let r = 102; r >= 38; r -= 2) {
        pxRing(c, vcx, vcy, r, (r % 6 === 0) ? '#282438' : '#1d1a28');
      }
      // 像素抖动黑胶双锥高光反射扇
      for (let dy = -104; dy <= 104; dy++) {
        for (let dx = -104; dx <= 104; dx++) {
          const d = Math.hypot(dx, dy);
          if (d < 37 || d > 104) continue;
          const ang = Math.atan2(dy, dx);
          const diff1 = Math.abs(Math.atan2(Math.sin(ang + 0.72), Math.cos(ang + 0.72)));
          const diff2 = Math.abs(Math.atan2(Math.sin(ang - Math.PI + 0.72), Math.cos(ang - Math.PI + 0.72)));
          const diff = Math.min(diff1, diff2);
          if (diff < 0.28) {
            const inten = (1 - diff / 0.28) * 0.55;
            if (inten > bayerAt(vcx + dx, vcy + dy)) {
              px(c, vcx + dx, vcy + dy, diff < 0.08 ? '#686482' : '#403b54');
            }
          }
        }
      }

      // 右上角复古黄铜花瓶（小雏菊与玫瑰花苞）
      const fx = ox + 368, fy = oy + 32;
      pxEllipse(c, fx, fy + 8, 14, 5, 'rgba(18,12,24,0.34)');
      pxEllipse(c, fx, fy, 11, 10, '#1e1824');
      pxEllipse(c, fx, fy, 10, 9, '#5e9ec0');
      pxEllipse(c, fx - 3, fy - 2, 5, 4, '#9ad8f4');
      pxEllipse(c, fx, fy - 4, 5, 3, '#2c5874');
      // 几朵鲜艳像素花簇
      for (const [dx, dy, c1, c2] of [[-7, -10, '#e85880', '#ffa4be'], [5, -12, '#f0b844', '#fff098'], [0, -16, '#f6f2fa', '#ffd4e4'], [-9, -3, '#428e52', '#78c46a'], [9, -4, '#428e52', '#78c46a']]) {
        pxEllipse(c, fx + dx, fy + dy, 5, 4, '#1c1824');
        pxEllipse(c, fx + dx, fy + dy, 4, 3, c1);
        rect(c, fx + dx - 1, fy + dy - 1, 2, 2, c2);
      }

      // 左上角探入画面的深绿龟背竹大叶（构图呼应图 1 植物！）
      const cLeaves = [[ox - 8, oy + 14, 38, 22], [ox + 24, oy - 6, 30, 18], [ox - 16, oy + 54, 28, 17]];
      for (const [lx2, ly2, rx2, ry2] of cLeaves) {
        pxEllipse(c, lx2 + 3, ly2 + 5, rx2, ry2, 'rgba(14,10,20,0.36)');
        pxEllipse(c, lx2, ly2, rx2 + 1, ry2 + 1, '#162420');
        pxEllipse(c, lx2, ly2, rx2, ry2, '#28603c');
        pxEllipse(c, lx2 - 4, ly2 - 3, Math.round(rx2 * 0.7), Math.round(ry2 * 0.6), '#449250');
        pxEllipse(c, lx2 - 8, ly2 - 5, Math.round(rx2 * 0.36), Math.round(ry2 * 0.3), '#7cc866');
      }

      // 右侧暖黄铜小复古座钟（放在唱机旁、面板左上方空位）
      const kx = ox + 36, ky = oy + 124;
      pxEllipse(c, kx + 2, ky + 3, 18, 18, 'rgba(16,10,20,0.38)');
      pxEllipse(c, kx - 10, ky - 14, 6, 6, '#1e161c'); pxEllipse(c, kx - 10, ky - 14, 5, 5, '#d49e42');
      pxEllipse(c, kx + 10, ky - 14, 6, 6, '#1e161c'); pxEllipse(c, kx + 10, ky - 14, 5, 5, '#d49e42');
      pxEllipse(c, kx, ky, 17, 17, '#1e161c');
      pxEllipse(c, kx, ky, 16, 16, '#c89238');
      pxEllipse(c, kx, ky, 13, 13, '#fff6e4');
      for (let a = 0; a < 12; a++) {
        const an = a * Math.PI / 6;
        px(c, Math.round(kx + Math.cos(an) * 10), Math.round(ky + Math.sin(an) * 10), '#3a2c38');
      }
      pxLine(c, kx, ky, kx, ky - 7, '#28202c', 2);
      pxLine(c, kx, ky, kx + 5, ky + 2, '#d8485e', 1);

      ScenesHD._cache[cacheKey] = bg;
    }

    g.drawImage(bg, 0, 0);

    // 2) 动态层：旋转彩标 + 频闪点 + 镀铬 S 唱臂 + 暖光电源灯 + 热茶杯
    const px0 = ox + 62, py0 = oy + 42, ph0 = 280;
    const vcx = ox + 190, vcy = oy + 178;
    const rot = st.angle || 0, lc = st.labelColor || '#e2577a';

    // 转盘边缘频闪银点（播放时高速旋转，超有黑胶真实感！）
    for (let k = 0; k < 36; k++) {
      const a = rot * 0.5 + (k / 36) * Math.PI * 2;
      const dx = Math.round(vcx + Math.cos(a) * 112), dy = Math.round(vcy + Math.sin(a) * 112);
      px(g, dx, dy, (k % 2 === 0) ? '#ffffff' : '#585e72');
    }

    // 旋转精印中心唱标
    pxEllipse(g, vcx, vcy, 35, 35, '#1c1824');
    pxEllipse(g, vcx, vcy, 34, 34, lc);
    pxEllipse(g, vcx, vcy, 27, 27, U.mix(lc, '#ffffff', 0.24));
    pxRing(g, vcx, vcy, 24, '#fff8f0');
    for (let k = 0; k < 6; k++) {
      const a = rot + (k * Math.PI * 2) / 6;
      rect(g, Math.round(vcx + Math.cos(a) * 17) - 1, Math.round(vcy + Math.sin(a) * 17) - 1, 3, 3, '#ffffff');
    }
    pxLine(g, Math.round(vcx + Math.cos(rot) * 6), Math.round(vcy + Math.sin(rot) * 6),
      Math.round(vcx + Math.cos(rot) * 23), Math.round(vcy + Math.sin(rot) * 23), U.mix(lc, '#241422', 0.5), 2);
    pxEllipse(g, vcx, vcy, 5, 5, '#464a5c');
    pxEllipse(g, vcx, vcy, 3, 3, '#e4e8f4');
    px(g, vcx - 1, vcy - 1, '#ffffff');

    // 镀铬 S 形像素唱臂、黄铜配重锤与红宝石唱头
    const bx = ox + 328, by = oy + 82;
    pxEllipse(g, bx + 2, by + 3, 21, 21, 'rgba(30,20,28,0.28)');
    pxEllipse(g, bx, by, 20, 20, '#221c28');
    pxEllipse(g, bx, by, 18, 18, '#8a90a4');
    pxEllipse(g, bx, by, 14, 14, '#d2d8e8');
    pxEllipse(g, bx - 4, by - 4, 5, 5, '#ffffff');
    const armA = U.lerp(1.62, 2.02, st.arm || 0);
    const len = 152;
    const mx = Math.round(bx + Math.cos(armA - 0.08) * (len * 0.56));
    const my = Math.round(by + Math.sin(armA - 0.08) * (len * 0.56));
    const ex = Math.round(bx + Math.cos(armA) * len);
    const ey = Math.round(by + Math.sin(armA) * len);
    // 配重尾端
    const wx2 = Math.round(bx - Math.cos(armA) * 22), wy2 = Math.round(by - Math.sin(armA) * 22);
    pxLine(g, wx2, wy2, bx, by, '#221c28', 9);
    pxLine(g, wx2, wy2, bx, by, '#c89844', 5);
    // 唱臂投影 + 双段折线像素镀铬管
    pxLine(g, bx + 4, by + 5, mx + 4, my + 5, 'rgba(20,14,26,0.30)', 7);
    pxLine(g, mx + 4, my + 5, ex + 4, ey + 5, 'rgba(20,14,26,0.30)', 7);
    pxLine(g, bx, by, mx, my, '#221c28', 8); pxLine(g, mx, my, ex, ey, '#221c28', 8);
    pxLine(g, bx, by, mx, my, '#c4cadc', 5); pxLine(g, mx, my, ex, ey, '#c4cadc', 5);
    pxLine(g, bx - 1, by, mx - 1, my, '#ffffff', 2); pxLine(g, mx - 1, my, ex - 1, ey, '#ffffff', 2);
    // 唱头
    rect(g, ex - 9, ey - 7, 18, 15, '#1e1824');
    rect(g, ex - 8, ey - 6, 16, 13, '#443e54');
    rect(g, ex - 7, ey - 5, 14, 3, '#7e7694');
    rect(g, ex - 3, ey + 2, 6, 4, '#e85a7c');
    px(g, ex - 2, ey + 3, '#ffa8be');

    // 发光电源指示灯 + 调速拨杆
    pxEllipse(g, px0 + 36, py0 + ph0 - 40, 11, 11, '#221c28');
    pxEllipse(g, px0 + 36, py0 + ph0 - 40, 9, 9, '#464056');
    pxEllipse(g, px0 + 36, py0 + ph0 - 41, 6, 6, st.playing ? '#78f2a2' : '#969aac');
    if (st.playing) {
      px(g, px0 + 34, py0 + ph0 - 43, '#ffffff');
      ditherDisc(g, px0 + 36, py0 + ph0 - 41, 18, 'rgba(120,242,162,0.28)', 0.72, 1);
    }
    rect(g, px0 + 62, py0 + ph0 - 48, 34, 13, '#221c28');
    rect(g, px0 + 64, py0 + ph0 - 46, 30, 9, '#3e384e');
    rect(g, px0 + (st.playing ? 79 : 65), py0 + ph0 - 45, 14, 7, '#e6b244');
    rect(g, px0 + (st.playing ? 79 : 65), py0 + ph0 - 45, 14, 2, '#fff0a4');

    // 右下角（唱机左下空位）热气腾腾的像素咖啡杯！
    drawPixelMug(g, ox + 36, oy + 206, t, '#f6eee6');
  };

  // =====================================================
  //  场景 3：640×360 参考级暖砖画廊照片墙特写
  //  - 错缝暖砖墙 + 左右铜吊灯三角暖光锥 + 深胡桃木护墙板 + 橡木地板
  //  - 斜拼木纹带金钉精雕画框 + 细麻绳挂钩 + 下方木质陈列架小多肉与摇曳蜡烛
  //  - 顶部双曲线像素暖彩小串灯（零平滑模糊，纯像素闪烁！）
  // =====================================================
  ScenesHD.drawPhoto = function (g, cw, ch, ox, oy, t, st) {
    const L1 = st.layout || Scenes.photoLayout(cw / 2, ch / 2, null);
    const floorY = Math.round(L1.floorY * 2);
    const B = L1.box;
    const layKey = `${cw}_${ch}_${floorY}_${B.x}_${B.y}_${B.w}_${B.h}_${L1.sideL ? L1.sideL.inner.x : 0}_${L1.sideR ? L1.sideR.inner.x : 0}`;
    const cacheKey = `ph_${layKey}`;
    let bg = ScenesHD._cache[cacheKey];

    if (!bg) {
      bg = U.canvas(cw, ch);
      const c = bg.ctx;
      const wainY = Math.max(floorY - 62, (B.y + B.h) * 2 + 28);
      // 暖砖画廊墙 + 3 盏上方暖铜吊灯照射出层次丰富的三角暖光锥（图 1 灵魂！）
      const centerX = Math.round((B.x + B.w / 2) * 2);
      const lamps = [
        { x: centerX, y: 26, topR: 18, spread: 0.92, maxH: 270, p: 1.05 },
        { x: Math.max(48, centerX - 220), y: 34, topR: 10, spread: 0.62, maxH: 220, p: 0.88 },
        { x: Math.min(cw - 48, centerX + 220), y: 34, topR: 10, spread: 0.62, maxH: 220, p: 0.88 },
      ];
      // 柔和温情微粉暖砖色板（保留家的温馨感 + 图 1 质感！）
      drawBrickWallLit(c, 0, 0, cw, Math.min(ch, wainY), lamps, {
        brick: ['#4c3a4c', '#684e5e', '#9e6a68', '#d69c74', '#f2caa0', '#ffebd0'],
        mortar: ['#2e2230', '#443242', '#6a4448', '#96644c', '#be8c66', '#deb288'],
        hi: ['#624b60', '#826474', '#b8827c', '#eab48a', '#ffdfb8', '#fff5e0'],
      });
      if (wainY < ch) {
        drawWainscot(c, 0, wainY, cw, Math.max(0, floorY - wainY), false);
      }
      if (floorY < ch) {
        drawWoodFloor(c, 0, floorY, cw, ch - floorY, false, 11);
      }

      // 两盏左右暖铜壁廊吊灯
      drawPendantLamp(c, Math.max(48, centerX - 220), 0, 32, true);
      drawPendantLamp(c, Math.min(cw - 48, centerX + 220), 0, 32, true);

      // 护墙板顶沿的小多肉盆栽（放在左右侧边空隙）
      if (wainY < ch - 20) {
        drawPixelPlant(c, 36, wainY + 2, 'cactus');
        drawPixelPlant(c, cw - 36, wainY + 2, 'cactus');
      }

      // 精雕斜角像素相框绘制器
      const drawFrame = (bx, by, bw, bh, wood, hi, lo, pad) => {
        bx |= 0; by |= 0; bw |= 0; bh |= 0; pad |= 0;
        const fx = bx - pad, fy = by - pad, fw = bw + pad * 2, fh = bh + pad * 2;
        // 深度斜向像素投影
        rect(c, fx + 5, fy + 7, fw, fh, 'rgba(18,12,24,0.38)');
        rect(c, fx - 2, fy - 2, fw + 4, fh + 4, '#1e1622');
        rect(c, fx, fy, fw, fh, wood);
        // 立体斜面高光与暗边
        rect(c, fx, fy, fw, 3, hi); rect(c, fx, fy, 3, fh, hi);
        rect(c, fx, fy + fh - 3, fw, 3, lo); rect(c, fx + fw - 3, fy, 3, fh, lo);
        // 木纹斜拼角线
        for (let k = 0; k < pad; k++) {
          px(c, fx + k, fy + k, lo); px(c, fx + fw - 1 - k, fy + k, lo);
          px(c, fx + k, fy + fh - 1 - k, lo); px(c, fx + fw - 1 - k, fy + fh - 1 - k, lo);
        }
        // 四角黄铜雕钉
        for (const [cx2, cy2] of [[fx + 4, fy + 4], [fx + fw - 7, fy + 4], [fx + 4, fy + fh - 7], [fx + fw - 7, fy + fh - 7]]) {
          rect(c, cx2, cy2, 3, 3, '#d8a440'); px(c, cx2, cy2, '#fff4b4');
        }
        // 奶白内衬与内框阴影
        rect(c, bx - 5, by - 5, bw + 10, bh + 10, '#2a202c');
        rect(c, bx - 4, by - 4, bw + 8, bh + 8, '#fbf4ea');
        rect(c, bx - 4, by - 4, bw + 8, 2, '#d8ccbe');
        rect(c, bx, by, bw, bh, '#ece0d4');
      };

      // 主相框（深暖橡木）+ 细像素挂绳与黄铜墙钉
      const mx = B.x * 2, my = B.y * 2, mw = B.w * 2, mh = B.h * 2;
      const hookX = Math.round(mx + mw / 2), hookY = Math.max(14, my - 30);
      pxLine(c, hookX, hookY, mx + 22, my - 16, '#5c463e', 2);
      pxLine(c, hookX, hookY, mx + mw - 22, my - 16, '#5c463e', 2);
      pxEllipse(c, hookX, hookY, 4, 4, '#241820');
      pxEllipse(c, hookX, hookY, 3, 3, '#f0c458');
      px(c, hookX - 1, hookY - 1, '#ffffff');
      drawFrame(mx, my, mw, mh, '#9e643c', '#d89d68', '#5e3620', 16);

      if (L1.sideL) {
        const s = L1.sideL.inner;
        drawFrame(s.x * 2, s.y * 2, s.w * 2, s.h * 2, '#c87e92', '#f4b4c6', '#844a5c', 9);
      }
      if (L1.sideR) {
        const s = L1.sideR.inner;
        drawFrame(s.x * 2, s.y * 2, s.w * 2, s.h * 2, '#6a96b8', '#a4d0ee', '#406482', 9);
      }

      ScenesHD._cache[cacheKey] = bg;
    }

    g.drawImage(bg, 0, 0);

    // 动态像素星星串灯（纯整数像素线 + 闪烁像素灯珠与抖动微晕！）
    const bulbs = ['#ffd466', '#ff8fa8', '#8cd4ff', '#b2f09c', '#e0b0ff'];
    for (let x = 0; x < cw - 2; x += 2) {
      const y1 = Math.round(8 + Math.abs(Math.sin((x / 160) * Math.PI)) * 16);
      rect(g, x, y1, 2, 2, '#2a202c');
    }
    for (let x = 18; x < cw; x += 32) {
      const yy = Math.round(8 + Math.abs(Math.sin((x / 160) * Math.PI)) * 16);
      const col = bulbs[Math.floor(x / 32) % bulbs.length];
      const tw = 0.60 + 0.40 * Math.sin(t * 2.8 + x * 0.35);
      ditherDisc(g, x, yy + 7, 13, col, tw * 0.48, 2);
      rect(g, x - 2, yy + 1, 5, 3, '#3c3040');
      pxEllipse(g, x, yy + 7, 3, 4, col);
      px(g, x - 1, yy + 5, '#ffffff');
    }
  };

  // =====================================================
  //  场景 4：640×360 参考级暖灯胡桃木书桌信纸特写
  //  - 深胡桃木书桌木纹 + 左上翡翠绿玻璃黄铜银行家台灯（清晰抖动暖金光池！）
  //  - 左侧：热气陶瓷茶杯 + 麻绳薰衣草干花与红玫瑰花苞 + 贴邮票信封
  //  - 右侧：切面蓝玻璃墨水瓶 + 金尖复古钢笔 + 绯红爱心火漆印章与黄铜手柄
  // =====================================================
  ScenesHD.drawLetter = function (g, cw, ch, ox, oy, t) {
    const cacheKey = `lt_${cw}_${ch}_${ox}_${oy}`;
    let bg = ScenesHD._cache[cacheKey];
    if (!bg) {
      bg = U.canvas(cw, ch);
      const c = bg.ctx;
      // 深胡桃木桌板横木纹
      drawWoodFloor(c, 0, 0, cw, ch, true, 16);
      // 墨绿色皮革桌垫边缘（衬托信纸，超精致！）
      rect(c, ox + 116, oy + 4, 408, 352, '#1c1820');
      rect(c, ox + 118, oy + 6, 404, 348, '#28443c');
      rect(c, ox + 122, oy + 10, 396, 340, '#223a34');
      // 烫金细压线边框
      rect(c, ox + 123, oy + 11, 394, 1, '#b89448');
      rect(c, ox + 123, oy + 348, 394, 1, '#b89448');
      rect(c, ox + 123, oy + 11, 1, 338, '#b89448');
      rect(c, ox + 516, oy + 11, 1, 338, '#b89448');

      // 左上角复古绿罩黄铜台灯 + Bayer 抖动大暖光池（强冷暖氛围！）
      ditherDisc(c, ox + 96, oy + 96, 230, 'rgba(255,216,128,0.16)', 0.92, 2);
      ditherDisc(c, ox + 78, oy + 76, 115, 'rgba(255,238,170,0.18)', 0.88, 2);
      // 银行家台灯底座与翡翠绿玻璃灯罩
      pxEllipse(c, ox + 46, oy + 46, 26, 16, 'rgba(12,8,18,0.45)');
      pxEllipse(c, ox + 44, oy + 42, 24, 14, '#1c141c');
      pxEllipse(c, ox + 44, oy + 42, 22, 12, '#b88434');
      pxEllipse(c, ox + 44, oy + 40, 17, 9, '#e6b858');
      pxEllipse(c, ox + 40, oy + 38, 6, 3, '#fff0a4');
      // 黄铜曲臂
      pxLine(c, ox + 44, oy + 42, ox + 76, oy + 64, '#1c141c', 7);
      pxLine(c, ox + 44, oy + 42, ox + 76, oy + 64, '#d8a444', 4);
      // 翡翠绿弧形玻璃灯罩（带亮白反射条！）
      rect(c, ox + 52, oy + 52, 54, 24, '#162420');
      rect(c, ox + 54, oy + 54, 50, 20, '#2c7e54');
      rect(c, ox + 56, oy + 56, 46, 5, '#54b47c');
      rect(c, ox + 58, oy + 57, 36, 2, '#9ee8b4');
      rect(c, ox + 54, oy + 71, 50, 3, '#ffea98'); // 罩下暖光沿

      // 左侧干花束（薰衣草 + 粉玫瑰花苞 + 麻绳蝴蝶结）
      const fx = ox + 58, fy = oy + 258;
      pxLine(c, fx + 4, fy + 52, fx - 16, fy - 62, '#223828', 4);
      pxLine(c, fx + 4, fy + 52, fx - 16, fy - 62, '#4c8850', 2);
      pxLine(c, fx + 6, fy + 52, fx + 20, fy - 48, '#223828', 4);
      pxLine(c, fx + 6, fy + 52, fx + 20, fy - 48, '#589858', 2);
      for (let i = 0; i < 8; i++) {
        const lx = Math.round(fx - 16 + i * 2 + Math.sin(i * 1.4) * 3);
        const ly = fy - 62 + i * 9;
        pxEllipse(c, lx, ly, 5, 3, '#221830');
        pxEllipse(c, lx, ly, 4, 2, i % 2 ? '#a878f0' : '#d2b2ff');
        px(c, lx - 1, ly - 1, '#fff4ff');
      }
      // 粉玫瑰花苞
      pxEllipse(c, fx + 20, fy - 52, 11, 10, '#2a1420');
      pxEllipse(c, fx + 20, fy - 52, 10, 9, '#d84a74');
      pxEllipse(c, fx + 18, fy - 54, 6, 5, '#ff8eb0');
      rect(c, fx + 16, fy - 56, 3, 2, '#ffe4ee');
      // 麻绳蝴蝶结
      rect(c, fx - 6, fy + 22, 22, 6, '#36241a');
      rect(c, fx - 5, fy + 23, 20, 4, '#d8b076');
      rect(c, fx - 5, fy + 23, 20, 1, '#f4d8a4');

      // 右侧切面蓝玻璃墨水瓶 + 黄铜盖
      const ix = ox + 544, iy = oy + 62;
      rect(c, ix + 4, iy + 6, 46, 52, 'rgba(12,8,18,0.45)');
      rect(c, ix - 2, iy - 2, 48, 54, '#141422');
      rect(c, ix, iy, 44, 50, '#20325c');
      rect(c, ix + 3, iy + 3, 12, 42, '#4264a8');
      rect(c, ix + 5, iy + 5, 4, 34, '#88b4f0');
      rect(c, ix + 32, iy + 4, 9, 42, '#14203e');
      // 墨水瓶贴纸标签
      rect(c, ix + 10, iy + 20, 24, 16, '#f2e6d0');
      rect(c, ix + 13, iy + 24, 18, 2, '#644a3c');
      rect(c, ix + 15, iy + 29, 14, 1, '#9a7e68');
      // 黄铜瓶颈盖
      rect(c, ix + 9, iy - 16, 26, 16, '#1a141c');
      rect(c, ix + 11, iy - 14, 22, 12, '#c8943c');
      rect(c, ix + 13, iy - 13, 6, 10, '#fae088');

      // 右侧复古金尖钢笔（纯像素斜画！）
      const penX = ox + 570, penY = oy + 148;
      pxLine(c, penX + 18, penY - 12, penX - 18, penY + 104, 'rgba(12,8,18,0.38)', 8);
      pxLine(c, penX + 15, penY - 16, penX - 20, penY + 96, '#181220', 9);
      pxLine(c, penX + 15, penY - 16, penX - 20, penY + 96, '#382a46', 6);
      pxLine(c, penX + 14, penY - 16, penX - 21, penY + 96, '#6e5884', 2);
      // 镀金腰环与金笔尖
      pxLine(c, penX - 4, penY + 46, penX - 7, penY + 54, '#f0c458', 7);
      pxLine(c, penX - 20, penY + 96, penX - 26, penY + 116, '#181220', 6);
      pxLine(c, penX - 20, penY + 96, penX - 26, penY + 116, '#f6d068', 3);
      px(c, penX - 26, penY + 116, '#ffffff');

      // 右下绯红爱心火漆印章（立体熔蜡边缘 + 爱心浮雕）
      const sx = ox + 566, sy = oy + 302;
      pxEllipse(c, sx + 2, sy + 4, 21, 19, 'rgba(14,8,18,0.44)');
      pxEllipse(c, sx, sy, 20, 18, '#281018');
      pxEllipse(c, sx, sy, 19, 17, '#a8283e');
      pxEllipse(c, sx, sy, 15, 13, '#d43c56');
      pxEllipse(c, sx - 2, sy - 2, 12, 10, '#e85870');
      // 中心像素爱心浮雕
      rect(c, sx - 6, sy - 4, 5, 4, '#ff98ac');
      rect(c, sx + 1, sy - 4, 5, 4, '#ff98ac');
      rect(c, sx - 5, sy, 10, 3, '#ff98ac');
      rect(c, sx - 3, sy + 3, 6, 2, '#ff98ac');
      rect(c, sx - 1, sy + 5, 2, 2, '#ff98ac');
      px(c, sx - 5, sy - 3, '#fff0f4');

      ScenesHD._cache[cacheKey] = bg;
    }

    g.drawImage(bg, 0, 0);
    // 左中暖光下的精致俯视瓷碟热茶杯 + 袅袅热气
    const tx = ox + 58, ty = oy + 146;
    pxEllipse(g, tx + 2, ty + 4, 24, 20, 'rgba(14,8,18,0.42)');
    pxEllipse(g, tx, ty, 23, 19, '#221824');
    pxEllipse(g, tx, ty, 22, 18, '#e8dfd4');
    pxEllipse(g, tx, ty - 1, 19, 15, '#fffaf2');
    rect(g, tx + 13, ty - 3, 9, 5, '#221824'); rect(g, tx + 13, ty - 2, 7, 3, '#fffaf2');
    pxEllipse(g, tx, ty - 1, 14, 12, '#221824');
    pxEllipse(g, tx, ty - 1, 13, 11, '#fffaf2');
    pxEllipse(g, tx, ty - 1, 10, 8, '#8a4e2e');
    pxEllipse(g, tx - 3, ty - 3, 4, 3, '#c88454');
    px(g, tx - 4, ty - 4, '#ffe6c4');
    for (let k = 0; k < 3; k++) {
      const sy = Math.round(ty - 12 - ((t * 14 + k * 9) % 24));
      const sx = Math.round(tx - 4 + k * 4 + Math.sin(t * 2.2 + k * 1.5) * 2);
      rect(g, sx, sy, 2, 1, 'rgba(255,250,240,0.62)');
    }
  };

  // =====================================================
  //  场景 5：640×360 参考级天文台黄铜望远镜深空星海特写
  //  - 纯 Bayer 4×4 有序抖动多色深空银河星云（零糊感渐变！）
  //  - 像素土星（云带 + 卡西尼环缝 + 土卫六）
  //  - 像素仙女座旋涡星系 + 织女星衍射芒 + 恋人双星 + 像素流星
  //  - 精雕铆钉黄铜光学目镜环与 36 刻度线
  // =====================================================
  ScenesHD.drawTelescope = function (g, cw, ch, ox, oy, t, st) {
    const cx = cw >> 1, cy = (ch >> 1) - 8;
    const rad = Math.min(Math.floor(cw * 0.43), Math.floor(ch * 0.44));
    const panX = Math.round((st.panX || 0) * 2), panY = Math.round((st.panY || 0) * 2);

    // 1) 离屏预烘 780×560 纯像素 Bayer 抖动银河星云底图（丝滑平移 60fps！）
    let skyBg = ScenesHD._cache.tele_sky;
    if (!skyBg) {
      const SW = 780, SH = 560;
      skyBg = U.canvas(SW, SH);
      const c = skyBg.ctx;
      const img = c.createImageData(SW, SH);
      const d = img.data;
      const nebs = [
        { x: 160, y: 170, r: 165, col: [110, 88, 206] },
        { x: 310, y: 245, r: 195, col: [76, 138, 224] },
        { x: 470, y: 315, r: 185, col: [180, 96, 196] },
        { x: 615, y: 390, r: 165, col: [88, 174, 236] },
        { x: 380, y: 270, r: 120, col: [242, 196, 152] },
        { x: 540, y: 195, r: 105, col: [126, 108, 238] },
      ];
      for (let y = 0; y < SH; y++) {
        const bgT = y / SH;
        const br = 8 + bgT * 14, bg2 = 11 + bgT * 16, bb = 30 + bgT * 36;
        for (let x = 0; x < SW; x++) {
          let r = br, gr = bg2, b = bb;
          const bv = bayerAt(x, y);
          for (let i = 0; i < nebs.length; i++) {
            const nb = nebs[i];
            const dist = Math.hypot(x - nb.x, y - nb.y);
            if (dist < nb.r) {
              const f = Math.pow(1 - dist / nb.r, 1.45) * 0.72;
              const q = Math.floor(f * 4 + (f * 4 - Math.floor(f * 4) > bv ? 1 : 0)) / 4;
              r += nb.col[0] * q * 0.42;
              gr += nb.col[1] * q * 0.42;
              b += nb.col[2] * q * 0.42;
            }
          }
          const idx = (y * SW + x) << 2;
          d[idx] = U.clamp(r | 0, 0, 255);
          d[idx + 1] = U.clamp(gr | 0, 0, 255);
          d[idx + 2] = U.clamp(b | 0, 0, 255);
          d[idx + 3] = 255;
        }
      }
      c.putImageData(img, 0, 0);
      ScenesHD._cache.tele_sky = skyBg;
    }

    rect(g, 0, 0, cw, ch, '#070812');

    g.save();
    g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.clip();
    // 贴上预烘像素星云
    g.drawImage(skyBg, cx - (skyBg.width >> 1) - Math.round(panX * 0.75), cy - (skyBg.height >> 1) - Math.round(panY * 0.75));

    // 400 颗多层视差闪烁恒星（1px & 2px 纯像素！）
    for (let k = 0; k < 400; k++) {
      const wx = (U.hash2(k, 51) - 0.5) * 900, wy = (U.hash2(k, 52) - 0.5) * 620;
      const par = 0.60 + (k % 3) * 0.20;
      const sx = Math.round(cx + wx - panX * par), sy = Math.round(cy + wy - panY * par);
      if (Math.hypot(sx - cx, sy - cy) > rad) continue;
      const tw = Math.sin(t * (1.2 + U.hash2(k, 53) * 3) + k);
      if (tw < -0.45) continue;
      const col = k % 9 === 0 ? '#ffe6a0' : k % 7 === 0 ? '#b8e0ff' : k % 11 === 0 ? '#ffc6e0' : '#ffffff';
      const sz = (k % 13 === 0) ? 2 : 1;
      rect(g, sx, sy, sz, sz, col);
      if (k % 23 === 0 && tw > 0.35) {
        rect(g, sx - 3, sy, 7, 1, 'rgba(200,228,255,0.72)');
        rect(g, sx, sy - 3, 1, 7, 'rgba(200,228,255,0.72)');
      }
    }

    // 1) 纯像素精绘土星（气态条纹 + 倾斜星环 + 卡西尼环缝 + 土卫六！）
    {
      const sx = cx - 170 - panX, sy = cy - 60 - panY;
      const drawRingHalf = (back) => {
        for (let a = (back ? Math.PI : 0); a < (back ? Math.PI * 2 : Math.PI); a += 0.03) {
          for (const [rx2, ry2, col] of [[38, 10, '#d8b46e'], [36, 9, '#f6e09e'], [33, 8, '#1a1834'], [30, 7, '#e8ca84']]) {
            const px1 = Math.cos(a) * rx2, py1 = Math.sin(a) * ry2;
            const rxp = Math.round(sx + px1 * 0.94 - py1 * 0.32);
            const ryp = Math.round(sy + px1 * 0.32 + py1 * 0.94);
            rect(g, rxp, ryp, 2, 2, col);
          }
        }
      };
      drawRingHalf(true);
      pxEllipse(g, sx, sy, 16, 16, '#c49248');
      pxEllipse(g, sx - 2, sy - 2, 13, 13, '#e8bc6c');
      pxEllipse(g, sx - 5, sy - 5, 7, 7, '#fff2bc');
      rect(g, sx - 14, sy - 3, 28, 2, '#b87c3c');
      rect(g, sx - 13, sy + 2, 26, 2, '#a86e34');
      rect(g, sx - 11, sy + 6, 22, 2, '#965e2e');
      drawRingHalf(false);
      // 土卫六 Titan 小卫星
      pxEllipse(g, sx + 44, sy - 20, 3, 3, '#f2cc84');
      px(g, sx + 43, sy - 21, '#ffffff');
    }

    // 2) 纯像素仙女座旋涡星系 (190, -72)
    {
      const sx = cx + 190 - panX, sy = cy - 72 - panY;
      for (let arm = 0; arm < 2; arm++) {
        for (let i = 4; i < 42; i++) {
          const ang = arm * Math.PI + i * 0.22;
          const r = i * 0.95;
          const ex = Math.cos(ang) * r, ey = Math.sin(ang) * r * 0.36;
          const px2 = Math.round(sx + ex * 0.90 + ey * 0.42);
          const py2 = Math.round(sy - ex * 0.42 + ey * 0.90);
          rect(g, px2, py2, i < 16 ? 2 : 1, i < 16 ? 2 : 1, i < 14 ? '#fff4d4' : (i < 26 ? '#c8b8ff' : '#7a8ee0'));
        }
      }
      ditherDisc(g, sx, sy, 14, '#ffe8b8', 0.65, 1);
      pxEllipse(g, sx, sy, 5, 3, '#ffffff');
    }

    // 3) 织女星与天琴座虚线星座连线
    const lyra = [[0, -28], [28, -8], [16, 24], [-20, 16], [-28, -16]];
    for (let i = 0; i < lyra.length; i++) {
      const a = lyra[i], b = lyra[(i + 1) % lyra.length];
      const x0 = cx + a[0] - panX, y0 = cy + a[1] - panY;
      const x1 = cx + b[0] - panX, y1 = cy + b[1] - panY;
      for (let s = 0; s < 16; s += 2) {
        const px2 = Math.round(U.lerp(x0, x1, s / 16)), py2 = Math.round(U.lerp(y0, y1, s / 16));
        px(g, px2, py2, '#78beec');
      }
    }
    for (const [lx, ly] of lyra) {
      const x = cx + lx - panX, y = cy + ly - panY;
      pxEllipse(g, x, y, 3, 3, '#88ccff');
      rect(g, x - 1, y - 1, 3, 3, '#ffffff');
    }
    // 织女星锐利像素十字衍射芒
    {
      const vx = cx - panX, vy = cy - 28 - panY;
      ditherDisc(g, vx, vy, 14, '#88d2ff', 0.65, 1);
      rect(g, vx - 15, vy, 31, 1, '#c8eeff');
      rect(g, vx, vy - 15, 1, 31, '#c8eeff');
      pxEllipse(g, vx, vy, 4, 4, '#ffffff');
    }

    // 4) 互相绕转的玫瑰粉与冰蓝恋人双星 (-24, 96)
    {
      const sx = cx - 24 - panX, sy = cy + 96 - panY;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        px(g, Math.round(sx + Math.cos(a) * 15), Math.round(sy + Math.sin(a) * 7), 'rgba(255,220,240,0.38)');
      }
      const a = t * 0.9;
      const x1 = Math.round(sx + Math.cos(a) * 15), y1 = Math.round(sy + Math.sin(a) * 7);
      const x2 = Math.round(sx - Math.cos(a) * 15), y2 = Math.round(sy - Math.sin(a) * 7);
      ditherDisc(g, x1, y1, 8, '#ff7eb0', 0.62, 1); pxEllipse(g, x1, y1, 3, 3, '#ff9ec4'); px(g, x1, y1, '#ffffff');
      ditherDisc(g, x2, y2, 8, '#6cc8ff', 0.62, 1); pxEllipse(g, x2, y2, 3, 3, '#96e4ff'); px(g, x2, y2, '#ffffff');
    }

    // 5) 划过目镜的明亮像素流星
    const mc = t % 5.2;
    if (mc < 0.72) {
      const mp = mc / 0.72;
      const mx = Math.round(cx + 130 - mp * 240 - panX * 0.3);
      const my = Math.round(cy - 90 + mp * 110 - panY * 0.3);
      for (let i = 0; i < 26; i++) {
        const col = i < 4 ? '#ffffff' : (i < 12 ? '#b4e8ff' : '#68a4dc');
        if (i < 16 || i % 2 === 0) rect(g, Math.round(mx + i * 2.4), Math.round(my - i * 1.1), i < 5 ? 3 : 2, 2, col);
      }
    }
    g.restore();

    // 精雕黄铜像素目镜环 + 36 道刻度与准星（离屏缓存，0 性能开销！）
    const ringKey = `tele_ring_${cw}_${ch}`;
    let ringC = ScenesHD._cache[ringKey];
    if (!ringC) {
      ringC = U.canvas(cw, ch);
      const c = ringC.ctx;
      // 粗厚双层黄铜镜框（多层整数像素环！）
      for (let r = rad + 9; r >= rad; r--) {
        const col = r >= rad + 7 ? '#3c2a18' : r >= rad + 4 ? '#9e722e' : r >= rad + 2 ? '#d8a644' : '#ffea98';
        pxRing(c, cx, cy, r, col);
      }
      // 12 颗黄铜铆钉
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const rx2 = Math.round(cx + Math.cos(a) * (rad + 5)), ry2 = Math.round(cy + Math.sin(a) * (rad + 5));
        rect(c, rx2 - 1, ry2 - 1, 3, 3, '#4c341a');
        px(c, rx2 - 1, ry2 - 1, '#fff0a8');
      }
      // 36 道目镜内圈光学刻痕
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const r0 = (i % 3 === 0) ? rad - 10 : rad - 5;
        pxLine(c, Math.round(cx + Math.cos(a) * r0), Math.round(cy + Math.sin(a) * r0),
          Math.round(cx + Math.cos(a) * (rad - 1)), Math.round(cy + Math.sin(a) * (rad - 1)), 'rgba(255,228,154,0.48)', 1);
      }
      // 细十字准星
      rect(c, cx - rad + 18, cy, rad - 42, 1, 'rgba(255,228,154,0.24)');
      rect(c, cx + 24, cy, rad - 42, 1, 'rgba(255,228,154,0.24)');
      rect(c, cx, cy - rad + 18, 1, rad - 42, 'rgba(255,228,154,0.24)');
      rect(c, cx, cy + 24, 1, rad - 42, 'rgba(255,228,154,0.24)');
      ScenesHD._cache[ringKey] = ringC;
    }
    g.drawImage(ringC, 0, 0);
  };
})();
