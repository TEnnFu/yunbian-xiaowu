'use strict';
// =====================================================
//  唯美特写动画 & 宏大观景全景扩展（ScenesExtra）
//  1) drawWell      — 许愿井俯视特写（苔藓石井 + 井水倒映实时天色与双人剪影 + 投币激起星光涟漪！）
//  2) drawTelescope — 天文台黄铜望远镜深空特写（银河星云 / 土星环 / 仙女座 / 织女星 / 流星雨，可平移巡星！）
//  3) drawPavilion  — 星湖飞檐凉亭全景（红柱飞檐与摇曳暖灯笼 + 远眺雪山星湖野鸭 + 雨天檐外细雨！）
//  4) drawBelltower — 云边大钟楼钟顶宏大全景（高空俯瞰整片山谷花海湖泊大海 + 晃动大铜钟 + 惊飞白鸽群！）
// =====================================================
const ScenesExtra = {};

// ------------------- 1. 许愿井特写（含实时天空与双人井水倒影 + 投币动画！） -------------------
ScenesExtra.drawWell = function (g, cw, ch, ox, oy, t, st) {
  const cx = Math.floor(cw / 2), cy = Math.floor(ch / 2) - 4;
  const hour = st.hour ?? 12;
  const night = hour < 5.5 || hour >= 19.5;
  const weather = st.weather || 'sun';
  const sId = st.seasonId || ((typeof Game !== 'undefined' && Game.season) ? Game.season().id : 'spring');
  const sky = Scenes.skyColors(hour);

  // 随四季统一的花海 / 秋枫银杏草地 / 冬日初雪背景！
  const bgDay = sId === 'winter' ? '#dbe8f6' : sId === 'autumn' ? '#c89452' : sId === 'summer' ? '#4ea058' : '#589e5a';
  const bgNight = sId === 'winter' ? '#2c3c58' : sId === 'autumn' ? '#362632' : '#1c2b3c';
  R(g, 0, 0, cw, ch, night ? bgNight : bgDay);
  for (let k = 0; k < 56; k++) {
    const fx = Math.floor(U.hash2(k, 11) * cw), fy = Math.floor(U.hash2(k, 12) * ch);
    if (sId === 'winter') {
      R(g, fx, fy, 4, 2, night ? '#485c80' : '#f4faff');
    } else if (sId === 'autumn') {
      // 铺散在井边的红枫、橙枫、金黄银杏落叶！
      const ac = ['#e24838', '#f28c34', '#ffd046', '#c83c3c', '#f8b840'][k % 5];
      R(g, fx, fy, 3, 2, night ? U.mix(ac, '#281e2c', 0.55) : ac);
      if (k % 3 === 0) P(g, fx + 1, fy - 1, night ? U.mix(ac, '#281e2c', 0.55) : ac);
    } else {
      const col = ['#ff88b0', '#c6a0ff', '#ffd866', '#9cd8ff', '#ffffff'][k % 5];
      R(g, fx, fy, 3, 2, night ? U.mix(col, '#1c2b3c', 0.48) : col);
    }
  }

  // 外圈青苔石井壁（冬日覆雪、秋日缀满红黄落叶！）
  const rOut = 76, rIn = 58;
  ellFill(g, cx + 3, cy + 5, rOut + 3, rOut + 3, 'rgba(20,16,32,0.38)');
  ellFill(g, cx, cy, rOut + 2, rOut + 2, OUT);
  ellFill(g, cx, cy, rOut, rOut, sId === 'winter' ? '#c2ccd8' : '#9c909c');
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const bx = cx + Math.cos(a) * 67, by = cy + Math.sin(a) * 67;
    ellFill(g, bx, by, 7, 7, sId === 'winter' ? (i % 2 ? '#e6f0fa' : '#b2c0d0') : (i % 2 ? '#b4a8b4' : '#8a7e8a'));
    P(g, Math.round(bx - 2), Math.round(by - 2), sId === 'winter' ? '#ffffff' : '#d8ced8');
  }
  // 井壁四季点缀（春夏玫瑰青苔 / 秋天枫叶与银杏叶 / 冬天积雪与红梅！）
  for (const [ang, col] of [[0.4, '#ff7ca8'], [1.1, '#ffd468'], [2.5, '#ff9ec0'], [3.9, '#c69cff'], [5.3, '#ff7ca8']]) {
    const vx = cx + Math.cos(ang) * 71, vy = cy + Math.sin(ang) * 71;
    if (sId === 'winter') {
      ellFill(g, vx, vy, 7, 4.5, '#f0f8ff');
      if (ang < 2) { R(g, Math.round(vx - 1), Math.round(vy - 1), 3, 2, '#ec526e'); P(g, Math.round(vx), Math.round(vy - 1), '#ffe088'); }
    } else if (sId === 'autumn') {
      ellFill(g, vx, vy, 6, 4.5, '#8a6c44');
      R(g, Math.round(vx - 2), Math.round(vy - 1), 4, 3, ang > 2.5 ? '#ffd046' : '#e24838');
      P(g, Math.round(vx), Math.round(vy - 2), '#ff9442');
    } else {
      ellFill(g, vx, vy, 7, 5, '#469652'); ellFill(g, vx - 1, vy - 1, 4, 3, '#6cc268');
      R(g, Math.round(vx - 2), Math.round(vy - 1), 4, 3, col); P(g, Math.round(vx), Math.round(vy - 1), '#ffffff');
    }
  }

  // 深井内壁阴影 + 圆形清澈镜面井水！
  ellFill(g, cx, cy, rIn + 3, rIn + 3, '#3c3448');
  g.save();
  g.beginPath(); g.arc(cx, cy, rIn, 0, Math.PI * 2); g.clip();

  // 1) 井水倒映的实时天空渐变（微带碧水色调）
  const wTop = U.mix(sky[0], '#1c3e5a', 0.30);
  const wBot = U.mix(sky[1], '#2e6e88', 0.34);
  for (let y = cy - rIn; y < cy + rIn; y++) {
    const p = (y - (cy - rIn)) / (rIn * 2);
    R(g, cx - rIn, y, rIn * 2, 1, U.mix(wTop, wBot, p));
  }
  // 2) 井水中的云朵 / 繁星与弯月倒影！
  if (night) {
    for (let k = 0; k < 28; k++) {
      const sx = cx - 48 + Math.floor(U.hash2(k, 21) * 96);
      const sy = cy - 48 + Math.floor(U.hash2(k, 22) * 96);
      const tw = Math.sin(t * 2.5 + k * 1.9);
      if (tw > -0.2) P(g, sx + Math.round(Math.sin(t * 1.6 + sy * 0.1) * 1), sy, k % 4 === 0 ? '#ffe8a8' : '#e0f0ff');
    }
    // 温柔水月倒影
    const mx = cx - 18, my = cy - 18;
    for (let dy = -8; dy <= 8; dy++) {
      const wav = Math.round(Math.sin(t * 2.4 + dy * 0.6) * 1.2);
      for (let dx = -8; dx <= 8; dx++) {
        if (dx * dx + dy * dy <= 64 && (dx - 3) * (dx - 3) + (dy + 2) * (dy + 2) > 49) {
          P(g, mx + dx + wav, my + dy, '#fff6c8');
        }
      }
    }
  } else {
    for (let k = 0; k < 4; k++) {
      const clx = cx - 50 + ((U.hash2(k, 31) * 120 + t * 5) % 120);
      const cly = cy - 28 + k * 14;
      ellFill(g, clx, cly, 16, 5, 'rgba(255,252,248,0.45)');
    }
  }
  // 3) 水底隐约可见的过往许愿金币微光
  for (let k = 0; k < 12; k++) {
    const gx = cx - 32 + Math.floor(U.hash2(k, 41) * 64);
    const gy = cy - 30 + Math.floor(U.hash2(k, 42) * 60);
    const gl = 0.25 + 0.35 * Math.sin(t * 3 + k * 2.1);
    g.fillStyle = `rgba(255,224,112,${gl.toFixed(3)})`;
    g.fillRect(gx, gy, 2, 1);
  }
  // 4) 俯身望向井水的「你」（与 TA 并肩！）水面倒影（自适应 20x28 精致小人，随水波轻晃！）
  const sitters = st.reflectSprites || [];
  if (sitters.length) {
    g.save();
    g.globalAlpha = 0.74;
    sitters.forEach((spr, i) => {
      const sw = spr.width || 20, sh = spr.height || 28;
      const headH = Math.min(22, sh);
      const rx = cx + (sitters.length >= 2 ? (i === 0 ? -sw : 0) : -(sw >> 1));
      const ry = cy + 12;
      for (let row = 0; row < headH; row++) {
        const wav = Math.round(Math.sin(t * 2.8 + row * 0.45 + i) * 1.1);
        g.drawImage(spr, 0, row, sw, 1, rx + wav, ry + (headH - 1 - row), sw, 1);
      }
    });
    g.restore();
  }
  // 5) 井内随季节漂浮的落花/红黄枫叶银杏/雪花 + 下雨天雨滴激起的水面小圈！
  for (let k = 0; k < 6; k++) {
    const px = cx - 32 + k * 13 + Math.sin(t * 0.9 + k) * 4;
    const py = cy - 14 + (k % 3) * 14 + Math.cos(t * 0.8 + k) * 3;
    const lc = sId === 'autumn' ? ['#e24838', '#f28c34', '#ffd046'][k % 3] : sId === 'winter' ? '#eef8ff' : '#ffb8ce';
    R(g, Math.round(px), Math.round(py), sId === 'autumn' ? 3 : 2, sId === 'autumn' ? 2 : 1, lc);
  }
  if (weather === 'rain' && sId !== 'winter') {
    for (let k = 0; k < 5; k++) {
      const rp = (t * 1.1 + k * 0.21) % 1;
      const rx = cx - 32 + Math.floor(U.hash2(k, 45) * 64), ry = cy - 28 + Math.floor(U.hash2(k, 46) * 56);
      g.strokeStyle = `rgba(220,244,255,${((1 - rp) * 0.65).toFixed(2)})`; g.lineWidth = 0.9;
      g.beginPath(); g.arc(rx, ry, 2 + rp * 11, 0, Math.PI * 2); g.stroke();
    }
  }
  // 6) 投币后激起的金色星光扩散涟漪！
  const coin = st.coin;
  if (coin && coin.phase === 'ripple') {
    const p = coin.t / 1.8;
    for (let r = 0; r < 3; r++) {
      const rp = p - r * 0.16;
      if (rp <= 0 || rp >= 1) continue;
      g.strokeStyle = `rgba(255,244,185,${((1 - rp) * 0.85).toFixed(3)})`;
      g.lineWidth = 1.2;
      g.beginPath(); g.arc(cx, cy, rp * 54, 0, Math.PI * 2); g.stroke();
    }
    // 沉底星光微粒
    for (let k = 0; k < 14; k++) {
      const a = k * 0.45 + coin.t * 1.2;
      const dist = p * 36 * (0.4 + (k % 3) * 0.3);
      g.fillStyle = `rgba(255,236,155,${((1 - p) * 0.9).toFixed(3)})`;
      g.fillRect(Math.round(cx + Math.cos(a) * dist), Math.round(cy + Math.sin(a) * dist), 2, 2);
    }
  }
  // 井壁内部圆形投影暗边
  const vig = g.createRadialGradient(cx, cy, rIn * 0.65, cx, cy, rIn);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(18,22,42,0.52)');
  g.fillStyle = vig; g.fillRect(cx - rIn, cy - rIn, rIn * 2, rIn * 2);
  g.restore();

  // 7) 正在空中旋转飞落进井里的金币动画！
  if (coin && coin.phase === 'fall') {
    const p = U.clamp(coin.t / 0.55, 0, 1);
    const coinY = U.lerp(ch - 14, cy, U.ease(p)) - Math.sin(p * Math.PI) * 28;
    const coinW = Math.max(2, Math.round(Math.abs(Math.cos(coin.t * 28)) * 8));
    const scale = U.lerp(1.4, 0.7, p);
    ellFill(g, cx, coinY, coinW * 0.5 * scale, 4 * scale, '#ffd448');
    P(g, cx, Math.round(coinY - 1), '#ffffff');
  }
};

// ------------------- 2. 天文台黄铜望远镜深空星海特写（可平移巡星！） -------------------
ScenesExtra.drawTelescope = function (g, cw, ch, ox, oy, t, st) {
  const cx = Math.floor(cw / 2), cy = Math.floor(ch / 2);
  const rad = Math.min(Math.floor(cw * 0.44), Math.floor(ch * 0.46));
  const panX = st.panX || 0, panY = st.panY || 0;

  R(g, 0, 0, cw, ch, '#0a0b16');

  g.save();
  g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.clip();
  // 深空星云底色渐变
  for (let y = cy - rad; y < cy + rad; y++) {
    const p = (y - (cy - rad)) / (rad * 2);
    R(g, cx - rad, y, rad * 2, 1, U.mix('#090d26', '#1a1c4a', p));
  }
  // 斜贯宇宙的璀璨银河星云带
  g.save();
  g.globalCompositeOperation = 'lighter';
  const nebPts = [
    [-140, -60, 95, '118,96,210', 0.22], [-50, -25, 110, '90,152,235', 0.20],
    [45, 15, 105, '182,110,200', 0.22], [135, 55, 95, '110,185,245', 0.20],
    [-20, -5, 65, '255,212,175', 0.13],
  ];
  for (const [nx, ny, nr, col, a] of nebPts) {
    const sx = cx + nx - panX, sy = cy + ny - panY;
    const grd = g.createRadialGradient(sx, sy, 4, sx, sy, nr);
    grd.addColorStop(0, `rgba(${col},${a})`); grd.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = grd; g.fillRect(sx - nr, sy - nr, nr * 2, nr * 2);
  }
  g.restore();

  // 漫天多色闪烁繁星（320 颗，随平移产生深度视差）
  for (let k = 0; k < 260; k++) {
    const wx = (U.hash2(k, 51) - 0.5) * 460;
    const wy = (U.hash2(k, 52) - 0.5) * 320;
    const par = 0.65 + (k % 3) * 0.18;
    const sx = Math.round(cx + wx - panX * par), sy = Math.round(cy + wy - panY * par);
    if (Math.hypot(sx - cx, sy - cy) > rad) continue;
    const tw = Math.sin(t * (1.2 + U.hash2(k, 53) * 3) + k);
    if (tw < -0.5) continue;
    const col = k % 9 === 0 ? '#ffe6a0' : k % 7 === 0 ? '#b8e0ff' : k % 11 === 0 ? '#ffc6e0' : '#ffffff';
    P(g, sx, sy, col);
    if (k % 19 === 0 && tw > 0.35) {
      P(g, sx - 1, sy, '#c4dcff'); P(g, sx + 1, sy, '#c4dcff'); P(g, sx, sy - 1, '#c4dcff'); P(g, sx, sy + 1, '#c4dcff');
    }
  }

  // 5 大奇观天体 & 星座星线！
  // 1) 土星与璀璨星环 (-85, -30)
  {
    const sx = cx - 85 - panX, sy = cy - 30 - panY;
    g.save();
    g.strokeStyle = 'rgba(255,226,158,0.8)'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(sx, sy, 18, 5, -0.32, 0, Math.PI * 2); g.stroke();
    ellFill(g, sx, sy, 8, 8, '#e8be72'); ellFill(g, sx - 2, sy - 2, 5, 5, '#fff0b8');
    g.strokeStyle = 'rgba(255,240,188,0.92)'; g.lineWidth = 1.5;
    g.beginPath(); g.ellipse(sx, sy, 18, 5, -0.32, 0, Math.PI); g.stroke();
    g.restore();
  }
  // 2) 仙女座淡金旋涡星系 (95, -36)
  {
    const sx = cx + 95 - panX, sy = cy - 36 - panY;
    g.save(); g.globalCompositeOperation = 'lighter';
    g.translate(sx, sy); g.rotate(-0.4);
    for (let r = 18; r >= 2; r -= 3) {
      ellFill(g, 0, 0, r, r * 0.38, r < 6 ? 'rgba(255,250,224,0.45)' : 'rgba(195,180,255,0.14)');
    }
    g.restore();
  }
  // 3) 织女星与天琴座星座连线 (0, 0)
  const lyra = [[0, -14], [14, -4], [8, 12], [-10, 8], [-14, -8]];
  g.strokeStyle = 'rgba(150,210,255,0.45)'; g.lineWidth = 1;
  g.beginPath();
  lyra.forEach(([lx, ly], i) => { const x = cx + lx - panX, y = cy + ly - panY; if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); });
  g.closePath(); g.stroke();
  for (const [lx, ly] of lyra) {
    const x = Math.round(cx + lx - panX), y = Math.round(cy + ly - panY);
    ellFill(g, x, y, 2, 2, '#b8e8ff'); P(g, x, y, '#ffffff');
  }
  // 织女星耀眼星芒
  {
    const vx = Math.round(cx - panX), vy = Math.round(cy - 14 - panY);
    R(g, vx - 5, vy, 11, 1, 'rgba(210,242,255,0.8)'); R(g, vx, vy - 5, 1, 11, 'rgba(210,242,255,0.8)');
    ellFill(g, vx, vy, 2.5, 2.5, '#ffffff');
  }
  // 4) 恋人双星 (-12, 48)
  {
    const sx = Math.round(cx - 12 - panX), sy = Math.round(cy + 48 - panY);
    const a = t * 0.9;
    const x1 = sx + Math.cos(a) * 6, y1 = sy + Math.sin(a) * 3;
    const x2 = sx - Math.cos(a) * 6, y2 = sy - Math.sin(a) * 3;
    ellFill(g, x1, y1, 2.5, 2.5, '#ff9ec4'); P(g, Math.round(x1), Math.round(y1), '#ffffff');
    ellFill(g, x2, y2, 2.5, 2.5, '#8ee0ff'); P(g, Math.round(x2), Math.round(y2), '#ffffff');
  }
  // 5) 划过镜头的一缕流星
  const mc = t % 5.5;
  if (mc < 0.7) {
    const mp = mc / 0.7;
    const mx = cx + 65 - mp * 120 - panX * 0.3, my = cy - 45 + mp * 55 - panY * 0.3;
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i < 3 ? '#ffffff' : `rgba(175,225,255,${(1 - i / 16).toFixed(2)})`;
      g.fillRect(Math.round(mx + i * 1.6), Math.round(my - i * 0.75), 2, 1);
    }
  }
  g.restore();

  // 精致黄铜望远镜目镜外框与光学刻度十字线
  g.save();
  g.strokeStyle = '#c89844'; g.lineWidth = 4;
  g.beginPath(); g.arc(cx, cy, rad + 1, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = '#684e28'; g.lineWidth = 2;
  g.beginPath(); g.arc(cx, cy, rad + 4, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(255,224,158,0.22)'; g.lineWidth = 1;
  g.beginPath();
  g.moveTo(cx - rad + 8, cy); g.lineTo(cx - 12, cy); g.moveTo(cx + 12, cy); g.lineTo(cx + rad - 8, cy);
  g.moveTo(cx, cy - rad + 8); g.lineTo(cx, cy - 12); g.moveTo(cx, cy + 12); g.lineTo(cx, cy + rad - 8);
  g.stroke();
  g.restore();
};

// ------------------- 3. 星湖飞檐凉亭全景（红柱灯笼 + 荷叶野鸭星湖 + 雨天檐外细雨！） -------------------
Panorama.drawPavilion = function (g, W, H, t, hour, weather, sitters, seasonIdx = 0) {
  // 先借用星湖雪山镜面大背景（面朝正东偏北：雪山瀑布 + 宽阔星湖！）
  const hb = Math.floor(hour * 6) / 6;
  const hz = Math.round(H * 0.52);
  const sp = Panorama.skySpec(hour, 'east');
  const SObj = SEASONS[seasonIdx % 4];
  if (!Panorama.pavCache || Panorama.pavCache.W !== W || Panorama.pavCache.H !== H || Panorama.pavCache.hour !== hb || Panorama.pavCache.seasonIdx !== seasonIdx) {
    const mc = U.canvas(W, hz);
    const cel = Panorama.celestialPos(W, hz, hb, 'east');
    Panorama.drawMountains(mc.ctx, W, hz, H, seasonIdx, sp, cel.x, true);
    Panorama.pavCache = { mc, W, H, hour: hb, seasonIdx };
  }
  if (!Panorama.pavTop || Panorama.pavTop.width !== W || Panorama.pavTop.height !== hz) Panorama.pavTop = U.canvas(W, hz);
  const top = Panorama.pavTop, tg = top.ctx;
  const skyBody = Panorama.drawSkyBackdrop(tg, W, hz, t, hour, sp, 'east');
  Panorama.drawCloudsAndBirds(tg, W, hz, t, sp, skyBody.bodyX, false);
  tg.drawImage(Panorama.pavCache.mc, 0, 0);
  g.drawImage(top, 0, 0);

  // 辽阔镜面星湖倒影
  const water = sp.night ? '#142046' : sp.dusk ? '#765684' : sp.dawn ? '#8478a4' : '#4298cc';
  for (let y = hz; y < H; y++) {
    const d = y - hz, src = hz - 1 - Math.floor(d * 1.12);
    if (src >= 0) {
      const off = Math.round(Math.sin(d * 0.45 + t * 2.0) * (1 + d * 0.03));
      g.drawImage(top, 0, src, W, 1, off, y, W, 1);
      if (off > 0) g.drawImage(top, 0, src, 1, 1, 0, y, off, 1);
      else if (off < 0) g.drawImage(top, W - 1, src, 1, 1, W + off, y, -off, 1);
    } else R(g, 0, y, W, 1, water);
  }
  g.globalAlpha = 0.32; R(g, 0, hz, W, H - hz, water); g.globalAlpha = 1;

  // 湖面荷叶、睡莲与游过镜面的野鸭一家！
  if (SObj.id !== 'winter') {
    for (let k = 0; k < 14; k++) {
      const lx = Math.round(U.hash2(k, 81) * W);
      const ly = hz + 14 + Math.floor(U.hash2(k, 82) * (H - hz - 44));
      const r = 4 + (ly - hz) * 0.07;
      ellFill(g, lx, ly, r, r * 0.42, sp.night ? '#224646' : '#4ca462');
      if (k % 3 === 0) { ellFill(g, lx, ly - 1, r * 0.45, r * 0.3, sp.night ? '#9a6882' : '#ff9cc4'); P(g, lx, ly - 1, '#ffe680'); }
    }
    const dx = Math.round(((W * 0.25 + t * 7) % (W + 40)) - 20), dy = hz + Math.round((H - hz) * 0.32);
    R(g, dx - 3, dy - 1, 7, 2, '#f8f4ec'); R(g, dx + 2, dy - 3, 2, 2, '#3c8a5e');
    for (let i = 1; i <= 3; i++) R(g, dx - 6 - i * 6, dy, 3, 2, '#ffe066');
  }
  // 雨天檐外落雨激起湖面水圈！
  if (weather === 'rain' && SObj.id !== 'winter') {
    g.strokeStyle = 'rgba(220,242,255,0.45)'; g.lineWidth = 0.7;
    for (let k = 0; k < 12; k++) {
      const rp = (t * 1.3 + U.hash2(k, 91)) % 1;
      const rx = U.hash2(k, 92) * W, ry = hz + 6 + U.hash2(k, 93) * (H - hz - 38);
      g.beginPath(); g.ellipse(rx, ry, 2 + rp * 8, 1 + rp * 3.5, 0, 0, Math.PI * 2); g.stroke();
    }
  }

  // 前景 Hi-Bit：古典红木凉亭双柱、上方青瓦飞檐、两盏随风轻晃的温暖小红灯笼 + 双人美人靠！
  const { fg, f, fw, fh, S } = Panorama.beginFg(W, H);

  const pilC = sp.night ? '#5e2432' : '#b8404e', pilHi = sp.night ? '#843848' : '#e26a76';
  const roofC = sp.night ? '#223244' : '#3a6074', roofHi = sp.night ? '#364a60' : '#58849a';
  // 左右朱红亭柱
  R(f, 8, 10, 8, fh - 10, OUT); R(f, 9, 10, 6, fh - 10, pilC); R(f, 10, 10, 2, fh - 10, pilHi);
  R(f, fw - 16, 10, 8, fh - 10, OUT); R(f, fw - 15, 10, 6, fh - 10, pilC); R(f, fw - 14, 10, 2, fh - 10, pilHi);
  // 顶部宏阔青碧琉璃飞檐 + 鎏金雕花朱红额枋（冬季顶檐积雪，与外观 1:1 统一！）
  R(f, 0, 0, fw, 11, SObj.id === 'winter' ? (sp.night ? '#6e84a2' : '#e8f4ff') : roofC);
  R(f, 0, 9, fw, 2, SObj.id === 'winter' ? '#ffffff' : roofHi);
  R(f, 0, 11, fw, 5, pilC); R(f, 0, 12, fw, 1, '#ffd468'); R(f, 0, 16, fw, 1, OUT);
  // 檐外飘落的红黄枫叶银杏 / 冬雪 / 春樱
  if (SObj.id === 'autumn') {
    const ac = ['#e24838', '#f28c34', '#ffd046'];
    for (let k = 0; k < 12; k++) {
      const lx = Math.floor((U.hash2(k, 94) * fw + t * 14 + Math.sin(t * 2 + k) * 8) % fw);
      const ly = Math.floor(18 + ((U.hash2(k, 95) * (fh - 34) + t * 10) % (fh - 34)));
      R(f, lx, ly, 2, 2, ac[k % 3]);
    }
  } else if (SObj.id === 'winter') {
    for (let k = 0; k < 18; k++) {
      const sx = Math.floor((U.hash2(k, 96) * fw + Math.sin(t + k) * 6 + fw) % fw);
      const sy = Math.floor(18 + ((U.hash2(k, 97) * (fh - 30) + t * 12) % (fh - 30)));
      P(f, sx, sy, '#ffffff');
    }
  }
  // 两盏随风轻摆的温暖红灯笼（夜晚散发迷人暖红光晕！）
  for (const lx0 of [28, fw - 28]) {
    const sw = Math.round(Math.sin(t * 1.8 + lx0) * 1.5);
    const lx = lx0 + sw, ly = 24;
    R(f, lx0, 16, 1, 6, '#3b2a3a');
    if (sp.night || sp.warm) {
      const grd = f.createRadialGradient(lx, ly + 3, 1, lx, ly + 3, 24);
      grd.addColorStop(0, 'rgba(255,190,115,0.45)'); grd.addColorStop(1, 'rgba(255,160,90,0)');
      f.fillStyle = grd; f.fillRect(lx - 24, ly - 21, 48, 48);
    }
    R(f, lx - 4, ly, 9, 9, OUT); R(f, lx - 3, ly + 1, 7, 7, '#e85258'); R(f, lx - 2, ly + 2, 5, 5, '#ffe48a');
    R(f, lx - 2, ly, 5, 1, '#ffd458'); R(f, lx - 2, ly + 8, 5, 1, '#ffd458');
    R(f, lx, ly + 9, 1, 4, '#ff7878'); // 红流苏
  }
  // 亭底石台 + 美人靠红木栏杆 + 双人并肩坐姿
  const floorY = fh - 14;
  R(f, 0, floorY, fw, 14, sp.night ? '#3a3444' : '#c6bcc4'); R(f, 0, floorY, fw, 2, sp.night ? '#504a5c' : '#e4dce2');
  const bx = Math.round(fw / 2), by = fh - 3;
  Panorama.drawSitters(f, sitters, bx, by - 9, t);
  const bw = 46;
  R(f, bx - (bw >> 1) - 1, by - 16, bw + 2, 16, OUT);
  R(f, bx - (bw >> 1), by - 15, bw, 4, pilC); R(f, bx - (bw >> 1), by - 15, bw, 1, pilHi);
  R(f, bx - (bw >> 1), by - 10, bw, 4, pilC);
  R(f, bx - (bw >> 1) + 3, by - 6, 3, 6, '#5c2832'); R(f, bx + (bw >> 1) - 6, by - 6, 3, 6, '#5c2832');
  g.drawImage(fg, 0, 0, fw * S, fh * S);
};

// ------------------- 4. 云边大钟楼顶层宏大俯瞰全景（山谷、花海、河流、海平线 + 晃动铜钟 + 白鸽群！） -------------------
Panorama.drawBelltower = function (g, W, H, t, hour, weather, sitters, seasonIdx = 0) {
  const hz = Math.round(H * 0.44);
  const sp = Panorama.skySpec(hour, 'south');
  const SObj = SEASONS[seasonIdx % 4];
  const skyBody = Panorama.drawSkyBackdrop(g, W, hz, t, hour, sp, 'south');
  Panorama.drawCloudsAndBirds(g, W, hz, t, sp, skyBody.bodyX, true);

  // 1) 极远方南面蔚蓝海平线 + 迷你红白大灯塔剪影！
  const seaY = hz, seaH = Math.round(H * 0.11);
  const seaCol = sp.night ? '#121d46' : sp.dusk ? '#6c4876' : sp.dawn ? '#6e6498' : '#3a88cc';
  R(g, 0, seaY, W, seaH, seaCol);
  R(g, 0, seaY, W, 1, sp.night ? '#6e86be' : sp.warm ? '#ffd8a8' : '#c8f2ff');
  // 东侧远方大灯塔小剪影与微光
  const lhX = Math.round(W * 0.84), lhY = seaY + seaH - 4;
  R(g, lhX - 1, lhY - 9, 3, 9, sp.night ? '#844052' : '#e85a6e');
  P(g, lhX, lhY - 10, '#fff4a8');

  // 2) 广袤云边山谷俯瞰（绿野 / 蜿蜒银河 / 星湖 / 浪漫花海与旋转大风车 / 点点红屋顶村落！）
  const valY = seaY + seaH;
  const gFar = sp.night ? '#1b2c40' : sp.warm ? U.mix(SObj.grass[1], '#c88068', 0.25) : SObj.grass[1];
  const gNear = sp.night ? '#132234' : sp.warm ? U.mix(SObj.grass[0], '#a06458', 0.25) : SObj.grass[0];
  for (let y = valY; y < H; y++) {
    const dep = (y - valY) / (H - valY);
    R(g, 0, y, W, 1, U.mix(gFar, gNear, dep));
  }
  // 黄金沙滩海岸带
  R(g, 0, valY - 2, W, 4, sp.night ? '#4a4e64' : SObj.sand[1]);
  // 左侧浪漫紫粉花海拼布（秋季加散落金黄/绯红枫林簇，冬季覆雪）& 迷你转动大风车
  for (let k = 0; k < 140; k++) {
    const fx = Math.floor(U.hash2(k, 61) * W * 0.36);
    const fy = valY + 10 + Math.floor(U.hash2(k, 62) * (H - valY - 36));
    const c = SObj.id === 'winter' ? ['#eef6ff', '#d0e2f6', '#ffb8ce', '#ffffff'][k % 4]
      : SObj.id === 'autumn' ? ['#e24838', '#f08c34', '#ffd046', '#ff82ac'][k % 4]
      : ['#c88eff', '#ff82ac', '#ffd866', '#84ccff'][k % 4];
    R(g, fx, fy, 3, 2, sp.night ? U.mix(c, '#1c2848', 0.52) : c);
  }
  // 谷底四季树冠点缀（秋季红枫银杏斑斓林海，春樱粉林，冬季雪松！）
  for (let k = 0; k < 42; k++) {
    const tx = Math.floor(W * 0.36 + U.hash2(k, 65) * W * 0.60);
    const ty = valY + 6 + Math.floor(U.hash2(k, 66) * (H - valY - 24));
    const tc = SObj.id === 'autumn' ? ['#d84438', '#ee8830', '#f8c83c'][k % 3]
      : SObj.id === 'winter' ? (k % 4 === 0 ? '#ec5876' : '#dce8f6')
      : SObj.id === 'spring' ? (k % 3 === 0 ? '#ffa8c4' : '#4fa45e') : '#3d8e52';
    ellFill(g, tx, ty, 3.5, 2.2, sp.night ? U.mix(tc, '#182442', 0.58) : tc);
  }
  const wmX = Math.round(W * 0.20), wmY = valY + 26;
  R(g, wmX - 3, wmY - 12, 6, 12, sp.night ? '#7a7496' : '#fff4e6');
  R(g, wmX - 4, wmY - 15, 8, 3, '#d85c6e');
  for (let i = 0; i < 4; i++) {
    const a = t * 0.9 + i * Math.PI / 2;
    g.strokeStyle = sp.night ? '#c8cee8' : '#fff6e8'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(wmX, wmY - 11); g.lineTo(wmX + Math.cos(a) * 9, wmY - 11 + Math.sin(a) * 9); g.stroke();
  }
  // 右侧星湖与蜿蜒河流
  const lkX = Math.round(W * 0.74), lkY = valY + 28;
  ellFill(g, lkX, lkY, 44, 15, sp.night ? '#1e3468' : '#58b4e4');
  ellFill(g, lkX - 6, lkY - 2, 22, 6, sp.night ? '#324e8a' : '#8ad4f6');
  // 散落于谷底的可爱红蓝小木屋屋顶（夜晚窗光点点！）
  const roofs = [[0.42, 0.32, '#e26a7e'], [0.52, 0.44, '#64a89c'], [0.34, 0.54, '#e68c55'], [0.60, 0.38, '#5a9ed8'], [0.48, 0.24, '#f08aa6']];
  for (const [rx, ry, rc] of roofs) {
    const hx = Math.round(W * rx), hy = valY + Math.round((H - valY) * ry);
    R(g, hx - 6, hy - 4, 12, 5, sp.night ? '#463e56' : '#fff2e2');
    R(g, hx - 7, hy - 8, 14, 4, sp.night ? U.mix(rc, '#1c2044', 0.55) : rc);
    if (sp.night || sp.warm) { R(g, hx - 3, hy - 3, 2, 2, '#ffe688'); R(g, hx + 2, hy - 3, 2, 2, '#ffe688'); }
  }

  // 3) 钟声惊起的一整群洁白飞鸽优雅滑翔过山谷上空！
  for (let k = 0; k < 14; k++) {
    const bx = ((U.hash2(k, 71) * (W + 120) + t * (20 + (k % 5) * 4)) % (W + 120)) - 60;
    const by = Math.round(hz * 0.45 + U.hash2(k, 72) * (H * 0.42) + Math.sin(t * 2.5 + k) * 5);
    const up = Math.sin(t * 9 + k * 1.7) > 0;
    const x = Math.round(bx);
    const col = sp.warm ? '#fff0dc' : '#ffffff';
    R(g, x - 1, by, 3, 1, col);
    R(g, x - 4, by + (up ? -2 : 1), 3, 1, col);
    R(g, x + 2, by + (up ? -2 : 1), 3, 1, col);
  }

  // 4) 前景 Hi-Bit：石砌钟楼拱柱、顶部悠然摆动的巨大金色铜钟 + 眺望山谷的双人背影！
  const { fg, f, fw, fh, S } = Panorama.beginFg(W, H);
  const stC = sp.night ? '#443e54' : '#dfd2c8', stLo = sp.night ? '#2c283a' : '#b2a49c';
  // 左右厚重奶油砂岩石柱、上方红瓦檐口与拱门（与大钟楼外观 1:1 统一！）
  R(f, 0, 0, 14, fh, stC); R(f, 12, 0, 2, fh, stLo);
  R(f, fw - 14, 0, 14, fh, stC); R(f, fw - 14, 0, 2, fh, stLo);
  R(f, 0, 0, fw, 6, SObj.id === 'winter' ? '#e8f4ff' : (sp.night ? '#5a2434' : '#c44c60'));
  R(f, 0, 6, fw, 4, stLo);
  // 顶部悬吊晃动的大铜钟！
  const swing = Math.sin(t * 2.1) * 4;
  const bellX = Math.round(fw / 2 + swing);
  R(f, bellX - 2, 0, 4, 10, '#6b432d');
  R(f, bellX - 8, 10, 16, 12, '#c89238'); R(f, bellX - 10, 20, 20, 4, '#e6b852');
  R(f, bellX - 6, 12, 4, 10, '#ffe490');
  ellFill(f, bellX + Math.round(swing * 0.4), 25, 2.5, 2.5, '#8a5a24');

  // 底部石栏杆与双人倚栏眺望山谷！
  const railY = fh - 16;
  Panorama.drawSitters(f, sitters, Math.round(fw / 2), fh - 2, t);
  R(f, 14, railY, fw - 28, 3, stC); R(f, 14, railY + 3, fw - 28, 2, stLo);
  for (let x = 20; x < fw - 18; x += 12) R(f, x, railY + 5, 3, 11, stLo);
  g.drawImage(fg, 0, 0, fw * S, fh * S);
};
