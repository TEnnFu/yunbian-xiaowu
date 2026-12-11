'use strict';
// =====================================================
//  特写场景（电视 / 唱片机 / 照片墙 / 信）与 观景全景
//  特写场景的设计坐标为 320x180
// =====================================================
const Scenes = {};

Scenes.wall = function (g, cw, ch, oy, floorY) {
  R(g, 0, 0, cw, ch, '#f8e6ea');
  for (let x = -((cw - 320) >> 1) % 20; x < cw; x += 20) R(g, x + 12, 0, 6, floorY, '#f3d6de');
  for (let y = 10; y < floorY - 30; y += 22) for (let x = ((y / 22) % 2) * 10; x < cw; x += 20) {
    P(g, x + 4, y, '#ffffff'); P(g, x + 3, y + 1, '#ffffff'); P(g, x + 5, y + 1, '#ffffff'); P(g, x + 4, y + 2, '#ffffff'); P(g, x + 4, y + 1, '#f0a6bc');
  }
  // 护墙板
  const wy = floorY - 30;
  R(g, 0, wy, cw, 30, '#c98c55'); R(g, 0, wy, cw, 3, '#e2ad74'); R(g, 0, wy + 3, cw, 1, '#a86b3d');
  for (let x = 0; x < cw; x += 40) { R(g, x + 5, wy + 8, 30, 16, '#bd8250'); R(g, x + 5, wy + 8, 30, 1, '#a86b3d'); R(g, x + 5, wy + 23, 30, 1, '#dca06a'); }
  R(g, 0, floorY - 4, cw, 4, '#7a4a2b');
  // 地板
  for (let y = floorY; y < ch; y += 8) {
    R(g, 0, y, cw, 8, ((y - floorY) / 8) % 2 ? '#d29c62' : '#dba66c');
    R(g, 0, y, cw, 1, '#e8b880');
    for (let x = ((y / 8) % 3) * 23; x < cw; x += 70) R(g, x, y, 1, 8, '#b07a48');
  }
  R(g, 0, floorY, cw, 3, 'rgba(60,30,40,0.18)');
};

Scenes.skyColors = function (hour) {
  const keys = [
    [0, '#0f1230', '#262a52'], [4.5, '#1a1d44', '#3a3a6a'], [5.5, '#3a3a78', '#e89aa8'], [7, '#78b4e8', '#ffd8c0'],
    [10, '#5aa6e8', '#c8ecff'], [15, '#64a8e4', '#d8f0ff'], [17, '#6a8ad0', '#ffd0a0'], [18.3, '#5a5aa8', '#ff9478'],
    [19.3, '#34307a', '#d4708a'], [20.5, '#1a1d44', '#3e3a70'], [24, '#0f1230', '#262a52'], [28, '#0f1230', '#262a52'],
  ];
  for (let i = 0; i < keys.length - 1; i++) {
    if (hour >= keys[i][0] && hour < keys[i + 1][0]) {
      const t = (hour - keys[i][0]) / (keys[i + 1][0] - keys[i][0]);
      return [U.mix(keys[i][1], keys[i + 1][1], t), U.mix(keys[i][2], keys[i + 1][2], t)];
    }
  }
  return ['#0f1230', '#262a52'];
};

Scenes.plant = function (g, x, y, s = 1) {
  const leaves = [[0, -40, 14], [-14, -30, 12], [14, -28, 12], [-6, -54, 10], [10, -50, 10], [0, -22, 10]];
  for (const [dx, dy, r] of leaves) { ellFill(g, x + dx * s, y + dy * s, r * s, r * 0.7 * s, '#3f8a4f'); }
  for (const [dx, dy, r] of leaves) { ellFill(g, x + dx * s - 2, y + dy * s - 2, r * 0.7 * s, r * 0.45 * s, '#5fae5f'); ellFill(g, x + dx * s - 4, y + dy * s - 3, r * 0.3 * s, r * 0.2 * s, '#8fd07a'); }
  R(g, x - 12 * s, y - 10 * s, 24 * s, 22 * s, '#d9774a'); R(g, x - 14 * s, y - 12 * s, 28 * s, 5 * s, '#f0956a'); R(g, x + 6 * s, y - 7 * s, 5 * s, 19 * s, '#b85a3a');
};

Scenes.window = function (g, x, y, w, h, hour, t) {
  const sky = Scenes.skyColors(hour);
  const night = hour < 5.5 || hour >= 19.5;
  const sObj = (typeof Game !== 'undefined' && Game.season) ? Game.season() : SEASONS[0];
  const weather = (typeof Save !== 'undefined' && Save.data) ? Save.data.weather : 'sun';
  R(g, x - 4, y - 4, w + 8, h + 10, '#fff6f0'); R(g, x - 4, y + h + 2, w + 8, 4, '#e2cdb8');
  for (let j = 0; j < h; j++) {
    let sc = U.mix(sky[0], sky[1], j / h);
    if (weather === 'rain') sc = U.mix(sc, night ? '#1b2038' : '#7a8ea8', 0.35);
    R(g, x, y + j, w, 1, sc);
  }
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (night) {
    if (weather !== 'rain') {
      for (let k = 0; k < 14; k++) { if (Math.sin(t * 2 + k * 3) > -0.2) P(g, x + 3 + (k * 13) % (w - 6), y + 3 + (k * 7) % (h - 20), '#ffffff'); }
      for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
        if (dx * dx + dy * dy <= 25 && (dx - 2) * (dx - 2) + (dy + 2) * (dy + 2) > 16) P(g, x + w - 12 + dx, y + 10 + dy, '#fff6c8');
      }
    }
  } else {
    const cx = x + ((t * 4) % (w + 30)) - 15;
    const clCol = weather === 'rain' ? '#b8c4d6' : '#ffffff';
    ellFill(g, cx, y + 14, 9, 4, clCol); ellFill(g, cx + 7, y + 12, 6, 4, clCol);
  }
  // 随季节变化的远山与树影（春樱 / 夏翠 / 秋枫银杏 / 冬雪！）
  const hillCol = night
    ? (sObj.id === 'winter' ? '#4a5a82' : '#34406a')
    : (sObj.id === 'winter' ? '#dbe8f6' : sObj.id === 'autumn' ? '#c88052' : sObj.id === 'summer' ? '#6cb282' : '#86bea2');
  for (let i = 0; i < w; i++) {
    const hh = 6 + Math.round((Math.sin(i * 0.12) + Math.sin(i * 0.31)) * 3 + 3);
    R(g, x + i, y + h - hh, 1, hh, hillCol);
  }
  // 窗外同步飘落的季节花瓣 / 红黄枫叶银杏 / 冬雪 / 雨丝！
  if (weather === 'rain' && sObj.id !== 'winter') {
    g.fillStyle = 'rgba(200,228,255,0.55)';
    for (let k = 0; k < 12; k++) {
      const rx = x + ((k * 11 + t * 18) % w), ry = y + ((k * 17 + t * 55) % h);
      g.fillRect(Math.floor(rx), Math.floor(ry), 1, 4);
    }
  } else if (sObj.id === 'winter') {
    for (let k = 0; k < 12; k++) {
      const sx = x + ((k * 13 + Math.sin(t + k) * 5 + w * 2) % w), sy = y + ((k * 11 + t * 14) % h);
      P(g, Math.floor(sx), Math.floor(sy), '#ffffff');
    }
  } else if (sObj.id === 'autumn') {
    const ac = ['#e24838', '#f08c34', '#ffd046'];
    for (let k = 0; k < 8; k++) {
      const lx = x + ((k * 17 + t * 9 + Math.sin(t * 2 + k) * 4) % w), ly = y + ((k * 13 + t * 12) % h);
      R(g, Math.floor(lx), Math.floor(ly), 2, 1, ac[k % 3]);
    }
  } else if (sObj.id === 'spring') {
    for (let k = 0; k < 6; k++) {
      const px = x + ((k * 19 + t * 8) % w), py = y + ((k * 13 + t * 10) % h);
      P(g, Math.floor(px), Math.floor(py), '#ffc0d4');
    }
  }
  g.restore();
  R(g, x + (w >> 1) - 1, y, 3, h, '#fff6f0'); R(g, x, y + (h >> 1) - 1, w, 3, '#fff6f0');
  for (let j = 0; j < h + 6; j++) {
    const cw = j < 8 ? 12 : Math.max(4, 12 - Math.floor((j - 8) / 4));
    R(g, x - 8, y - 4 + j, cw, 1, '#ffb3c6'); R(g, x + w + 8 - cw, y - 4 + j, cw, 1, '#ffb3c6');
    R(g, x - 8 + cw - 2, y - 4 + j, 2, 1, '#f08aa6'); R(g, x + w + 8 - cw, y - 4 + j, 2, 1, '#f08aa6');
  }
  R(g, x - 12, y - 8, w + 24, 4, '#a86b3d'); R(g, x - 12, y - 8, w + 24, 1, '#c98c55');
};

// ------------------- 电视 -------------------
Scenes.tvScreen = { x: 60, y: 10, w: 200, h: 112 };
Scenes.drawTV = function (g, cw, ch, ox, oy, t, st) {
  const floorY = oy + 150;
  const lightsOn = st.lightsOn !== false;
  const weather = st.weather || 'sun';
  const hour = st.hour;
  const night = hour < 5.6 || hour >= 19.4;

  Scenes.wall(g, cw, ch, oy, floorY);
  Scenes.window(g, ox - 52, oy + 18, 56, 64, hour, t);
  Scenes.plant(g, ox + 296, oy + 150, 1.1);
  const S = Scenes.tvScreen;
  const tl = st.tvLight;
  if (st.playing && lightsOn) {
    const col = tl ? tl.center : '190,220,255';
    const grd = g.createRadialGradient(ox + 160, oy + 66, 20, ox + 160, oy + 66, 175);
    grd.addColorStop(0, `rgba(${col},0.34)`); grd.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = grd; g.fillRect(0, 0, cw, floorY);
  }
  // 电视柜
  R(g, ox + 34, oy + 130, 252, 6, '#e2ad74'); R(g, ox + 34, oy + 130, 252, 1, '#f0c890');
  R(g, ox + 34, oy + 136, 252, 34, '#a86b3d');
  R(g, ox + 40, oy + 141, 76, 24, '#7a4a2b'); R(g, ox + 204, oy + 141, 76, 24, '#7a4a2b');
  R(g, ox + 122, oy + 141, 76, 11, '#b5794a'); R(g, ox + 122, oy + 154, 76, 11, '#b5794a');
  R(g, ox + 156, oy + 146, 8, 2, '#ffd166'); R(g, ox + 156, oy + 159, 8, 2, '#ffd166');
  const books = ['#e2577a', '#7fb8e8', '#ffd166', '#8fd46a', '#c99bff', '#ff9a5a', '#f6f2fa'];
  for (let k = 0; k < 9; k++) R(g, ox + 44 + k * 7, oy + 145 + (k % 3), 5, 20 - (k % 3), books[k % books.length]);
  R(g, ox + 214, oy + 155, 30, 10, '#f6f2fa'); R(g, ox + 218, oy + 158, 5, 4, '#7fb8e8'); R(g, ox + 234, oy + 158, 5, 4, '#e2577a');
  R(g, ox + 38, oy + 170, 6, 6, '#6b432d'); R(g, ox + 276, oy + 170, 6, 6, '#6b432d');
  // 电视机身
  R(g, ox + 140, oy + 124, 40, 7, '#2e2a36'); R(g, ox + 132, oy + 129, 56, 2, '#2e2a36');
  R(g, ox + S.x - 7, oy + S.y - 7, S.w + 14, S.h + 14, OUT);
  R(g, ox + S.x - 6, oy + S.y - 6, S.w + 12, S.h + 12, '#3a3448');
  R(g, ox + S.x - 6, oy + S.y - 6, S.w + 12, 2, '#5a5470');
  // 柜上小摆件：仙人掌 + 遥控器
  R(g, ox + 50, oy + 120, 10, 10, '#d9774a'); R(g, ox + 49, oy + 119, 12, 3, '#f0956a');
  R(g, ox + 53, oy + 106, 5, 14, '#5aa84a'); R(g, ox + 53, oy + 106, 1, 14, '#8fd46a'); R(g, ox + 49, oy + 110, 4, 3, '#5aa84a'); R(g, ox + 49, oy + 107, 2, 4, '#5aa84a'); R(g, ox + 58, oy + 112, 4, 3, '#5aa84a'); R(g, ox + 60, oy + 109, 2, 4, '#5aa84a');
  P(g, ox + 55, oy + 105, '#ff8fa3'); P(g, ox + 56, oy + 105, '#ff8fa3');
  R(g, ox + 248, oy + 126, 20, 5, '#4a4458'); P(g, ox + 251, oy + 127, '#ff6f7f'); P(g, ox + 255, oy + 127, '#8fd0ff'); P(g, ox + 259, oy + 127, '#8fd0ff');

  // 关灯影院模式：压暗整个房间墙面与家具，保留窗外夜空/月光与电视屏幕环境反光！
  if (!lightsOn) {
    const darkKeys = [
      [0, '#20284e'], [4.8, '#20284e'], [6.0, '#444c76'], [7.5, '#6c7292'],
      [16.2, '#6c7292'], [17.8, '#585076'], [19.2, '#343a66'], [20.2, '#20284e'], [27, '#20284e'],
    ];
    let dcol = '#20284e';
    for (let i = 0; i < darkKeys.length - 1; i++) {
      if (hour >= darkKeys[i][0] && hour < darkKeys[i + 1][0]) {
        dcol = U.mix(darkKeys[i][1], darkKeys[i + 1][1], (hour - darkKeys[i][0]) / (darkKeys[i + 1][0] - darkKeys[i][0]));
        break;
      }
    }
    if (weather === 'rain') dcol = U.mix(dcol, '#161a34', 0.35);
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = dcol;
    g.fillRect(0, 0, cw, ch);
    g.restore();

    // 让左侧窗户玻璃透出真实窗外天空（不被室内暗色压暗）
    const wx = ox - 52, wy = oy + 18, ww = 56, wh = 64;
    if (wx + ww > 0) {
      g.save();
      g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
      Scenes.window(g, wx, wy, ww, wh, hour, t);
      g.restore();
      // 晴朗夜晚从左侧窗户斜洒进来的柔和月光
      if (night && weather !== 'rain') {
        g.save();
        g.globalCompositeOperation = 'lighter';
        const mg = g.createLinearGradient(wx, wy, wx + ww + 58, floorY);
        mg.addColorStop(0, 'rgba(185,220,255,0.22)');
        mg.addColorStop(0.6, 'rgba(165,205,255,0.11)');
        mg.addColorStop(1, 'rgba(165,205,255,0)');
        g.fillStyle = mg;
        g.beginPath();
        g.moveTo(wx, wy); g.lineTo(wx + ww, wy);
        g.lineTo(wx + ww + 56, floorY); g.lineTo(wx + 24, floorY);
        g.closePath();
        g.fill();
        g.restore();
      }
    }

    // 电视屏幕在黑暗房间里的柔和动态影院光晕（随实时视频画面左/中/右色温呼吸流动！）
    g.save();
    g.globalCompositeOperation = 'lighter';
    const pulse = st.playing ? (tl ? tl.lum : (0.88 + Math.sin(t * 2.6) * 0.12)) : 0.42;
    const cMain = (st.playing && tl) ? tl.center : '175,212,255';
    const cLeft = (st.playing && tl) ? tl.left : '145,185,245';
    const cRight = (st.playing && tl) ? tl.right : '145,185,245';
    const tvGlow = g.createRadialGradient(ox + 160, oy + 66, 28, ox + 160, oy + 66, 190);
    tvGlow.addColorStop(0, `rgba(${cMain},${(0.36 * pulse).toFixed(3)})`);
    tvGlow.addColorStop(0.55, `rgba(${cMain},${(0.16 * pulse).toFixed(3)})`);
    tvGlow.addColorStop(1, `rgba(${cMain},0)`);
    g.fillStyle = tvGlow;
    g.fillRect(0, 0, cw, ch);
    // 左右两侧 Ambilight 墙面溢色
    if (st.playing && tl) {
      const lg2 = g.createRadialGradient(ox + 64, oy + 66, 10, ox + 64, oy + 66, 120);
      lg2.addColorStop(0, `rgba(${cLeft},${(0.24 * pulse).toFixed(3)})`); lg2.addColorStop(1, `rgba(${cLeft},0)`);
      g.fillStyle = lg2; g.fillRect(0, 0, cw, ch);
      const rg2 = g.createRadialGradient(ox + 256, oy + 66, 10, ox + 256, oy + 66, 120);
      rg2.addColorStop(0, `rgba(${cRight},${(0.24 * pulse).toFixed(3)})`); rg2.addColorStop(1, `rgba(${cRight},0)`);
      g.fillStyle = rg2; g.fillRect(0, 0, cw, ch);
    }
    // 电视柜顶沿被屏幕映出的三段实时高光线
    g.fillStyle = `rgba(${cLeft},${(0.28 * pulse).toFixed(3)})`;
    g.fillRect(ox + 36, oy + 130, 82, 2);
    g.fillStyle = `rgba(${cMain},${(0.34 * pulse).toFixed(3)})`;
    g.fillRect(ox + 118, oy + 130, 84, 2);
    g.fillStyle = `rgba(${cRight},${(0.28 * pulse).toFixed(3)})`;
    g.fillRect(ox + 202, oy + 130, 82, 2);
    g.restore();
  }

  // 电视屏幕与电源指示灯（始终保持明亮清晰，不被暗幕遮盖）
  R(g, ox + S.x + S.w - 8, oy + S.y + S.h + 2, 3, 2, st.playing ? '#7cf0a0' : '#ff6f7f');
  if (!st.playing) {
    for (let j = 0; j < S.h; j++) R(g, ox + S.x, oy + S.y + j, S.w, 1, U.mix('#1e2440', '#2e3a5e', j / S.h));
    for (let k = 0; k < 40; k++) { R(g, ox + S.x + 110 + k, oy + S.y + k * 1.2, 2, 1, 'rgba(255,255,255,0.06)'); R(g, ox + S.x + 130 + k, oy + S.y + k * 1.2, 1, 1, 'rgba(255,255,255,0.05)'); }
    for (let j = 0; j < S.h; j += 3) R(g, ox + S.x, oy + S.y + j, S.w, 1, 'rgba(0,0,0,0.12)');
  } else R(g, ox + S.x, oy + S.y, S.w, S.h, '#000000');
};

// ------------------- 唱片机 -------------------
Scenes.drawMusic = function (g, cw, ch, ox, oy, t, st) {
  // 桌面
  for (let x = -((cw - 320) >> 1) % 28 - 28; x < cw; x += 28) {
    R(g, x, 0, 28, ch, (Math.floor((x + 1000) / 28) % 2) ? '#c98c55' : '#d39a62');
    R(g, x, 0, 1, ch, '#a86b3d');
    for (let y = (x * 7) % 31; y < ch; y += 31) R(g, x + 6 + ((y * 3) % 12), y, 1, 8, '#b98050');
  }
  // 蕾丝桌布
  ellFill(g, ox + 112, oy + 92, 92, 82, '#fff6f0');
  for (let a = 0; a < 48; a++) { const an = a / 48 * Math.PI * 2; ellFill(g, ox + 112 + Math.cos(an) * 92, oy + 92 + Math.sin(an) * 82, 4, 4, '#fff6f0'); }
  ellFill(g, ox + 112, oy + 92, 86, 76, '#f6e8e0');
  ellFill(g, ox + 112, oy + 92, 84, 74, '#fff6f0');
  // 唱片机底座
  const px = ox + 40, py = oy + 20, pw = 150, ph = 140;
  R(g, px - 1, py - 1, pw + 2, ph + 2, OUT);
  R(g, px, py, pw, ph, '#b5794a'); R(g, px, py, pw, 3, '#d39a62'); R(g, px, py + ph - 4, pw, 4, '#86583a');
  R(g, px + 5, py + 6, pw - 10, ph - 14, '#efe1cc'); R(g, px + 5, py + 6, pw - 10, 1, '#fff6e6');
  const cx = ox + 104, cy = oy + 88;
  ellFill(g, cx, cy, 60, 60, '#9a9eb0'); ellFill(g, cx, cy, 58, 58, '#c8ccd8');
  // 黑胶
  const rot = st.angle;
  ellFill(g, cx, cy, 55, 55, '#1e1a26');
  for (let r = 50; r > 20; r -= 3) {
    g.strokeStyle = r % 2 ? '#2c2836' : '#24202e'; g.lineWidth = 1;
    g.beginPath(); g.arc(cx + 0.5, cy + 0.5, r, 0, Math.PI * 2); g.stroke();
  }
  // 反光
  for (let k = -1; k <= 1; k += 2) {
    for (let r = 24; r < 54; r += 1) {
      const a = -0.8 + k * 0.08 + (k > 0 ? Math.PI : 0);
      P(g, Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 'rgba(255,255,255,0.18)');
    }
  }
  const lc = st.labelColor || '#e2577a';
  ellFill(g, cx, cy, 18, 18, lc);
  ellFill(g, cx, cy, 14, 14, U.mix(lc, '#ffffff', 0.25));
  for (let k = 0; k < 5; k++) {
    const a = rot + k * Math.PI * 2 / 5;
    ellFill(g, cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, 1.5, 1.5, '#ffffff');
  }
  const a2 = rot * 1;
  for (let r = 3; r < 13; r++) P(g, Math.round(cx + Math.cos(a2) * r), Math.round(cy + Math.sin(a2) * r), U.mix(lc, '#3b2a3a', 0.4));
  ellFill(g, cx, cy, 2, 2, '#c8ccd8');
  // 唱臂
  const bx = ox + 172, by = oy + 40;
  ellFill(g, bx, by, 10, 10, '#8a8ea2'); ellFill(g, bx, by, 8, 8, '#c8ccd8'); ellFill(g, bx - 2, by - 2, 3, 3, '#ffffff');
  const armA = U.lerp(1.62, 2.02, st.arm);
  const len = 78;
  const ex = bx + Math.cos(armA) * len, ey = by + Math.sin(armA) * len;
  g.strokeStyle = OUT; g.lineWidth = 5; g.beginPath(); g.moveTo(bx, by); g.lineTo(ex, ey); g.stroke();
  g.strokeStyle = '#d8dce8'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx, by); g.lineTo(ex, ey); g.stroke();
  g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.beginPath(); g.moveTo(bx - 1, by); g.lineTo(ex - 1, ey); g.stroke();
  g.save(); g.translate(ex, ey); g.rotate(armA + 0.4);
  g.fillStyle = OUT; g.fillRect(-4, -4, 14, 9); g.fillStyle = '#4a4458'; g.fillRect(-3, -3, 12, 7); g.fillStyle = '#e2577a'; g.fillRect(6, -1, 2, 3);
  g.restore();
  R(g, bx - 18, by - 3, 6, 8, '#4a4458');
  // 按钮
  ellFill(g, px + 18, py + ph - 20, 6, 6, '#4a4458'); ellFill(g, px + 18, py + ph - 21, 4, 4, st.playing ? '#7cf0a0' : '#9a9eb0');
  R(g, px + 32, py + ph - 24, 16, 6, '#4a4458'); R(g, px + (st.playing ? 40 : 33), py + ph - 23, 7, 4, '#ffd166');
  // 茶杯
  const tx = ox + 238, ty = oy + 34;
  ellFill(g, tx, ty + 4, 20, 14, '#f6f2fa'); ellFill(g, tx, ty + 4, 18, 12, '#ffffff');
  ellFill(g, tx, ty, 12, 9, OUT); ellFill(g, tx, ty, 11, 8, '#ffffff'); ellFill(g, tx, ty, 9, 6, '#c8885a'); ellFill(g, tx - 2, ty - 2, 3, 2, '#e0a878');
  R(g, tx + 11, ty - 2, 5, 3, '#ffffff');
  for (let k = 0; k < 3; k++) {
    const sy = ty - 14 - ((t * 10 + k * 8) % 24);
    const sx = tx - 4 + k * 4 + Math.sin(t * 2 + k) * 2;
    P(g, Math.round(sx), Math.round(sy), 'rgba(255,255,255,0.6)');
    P(g, Math.round(sx), Math.round(sy) - 1, 'rgba(255,255,255,0.4)');
  }
  // 唱片封套
  const sleeves = ['#7fb8e8', '#ffd166', '#c99bff'];
  sleeves.forEach((c, i) => {
    const sx = ox + 214 + i * 7, sy = oy + 104 + i * 6;
    R(g, sx - 1, sy - 1, 52, 52, OUT); R(g, sx, sy, 50, 50, c);
    ellFill(g, sx + 25, sy + 25, 14, 14, U.mix(c, '#ffffff', 0.4));
    R(g, sx, sy, 50, 2, U.mix(c, '#ffffff', 0.5));
  });
  // 左上角叶子
  for (const [dx, dy, r] of [[-6, -6, 26], [18, -14, 16], [-14, 26, 18]]) ellFill(g, ox + dx, oy + dy, r, r * 0.6, '#3f8a4f');
  for (const [dx, dy, r] of [[-8, -8, 20], [16, -16, 11], [-16, 22, 12]]) ellFill(g, ox + dx, oy + dy, r, r * 0.45, '#5fae5f');
};

// ------------------- 照片墙（高挂大图 + 下方多张小相框照片墙） -------------------
Scenes.photoLayout = function (cw, ch, img) {
  const cx = Math.floor(cw / 2);
  const floorY = ch - 8;
  const barW = Math.min(264, cw - 16);
  const barH = 26;
  const barY = ch - barH - 4;
  const availH = barY - 24;
  const stripH = ch >= 250 ? Math.min(84, Math.round(availH * 0.35)) : (ch >= 205 ? 40 : 29);
  const stripW = Math.min(286, cw - 18);
  const stripY = barY - stripH - 4;
  const heroTop = 26;
  const heroBot = stripY - 6;
  const maxH = Math.max(44, Math.min(136, heroBot - heroTop - 16));
  const maxW = Math.max(64, Math.min(166, Math.round(cw * 0.50)));
  let w = maxW, h = maxH;
  if (img && img.naturalWidth) {
    const ar = img.naturalWidth / img.naturalHeight;
    if (ar > maxW / maxH) { w = maxW; h = Math.round(maxW / ar); } else { h = maxH; w = Math.round(maxH * ar); }
  }
  w = Math.max(48, Math.min(maxW, w));
  h = Math.max(38, Math.min(maxH, h));
  const boxY = Math.round(heroTop + (heroBot - heroTop - h) * 0.42);
  const box = { x: cx - (w >> 1), y: boxY, w, h };
  // 左右小相框（与大框平齐，高分辨率 DOM 叠加）
  const fx0 = box.x - 10, fx1 = box.x + box.w + 10;
  const sideSpaceL = fx0 - 10, sideSpaceR = cw - fx1 - 10;
  let sideL = null, sideR = null;
  if (sideSpaceL >= 42 && sideSpaceR >= 42) {
    const sw = Math.min(48, sideSpaceL - 6), sh = Math.min(56, Math.round(h * 0.72));
    const sy = Math.round(box.y + (box.h - sh) * 0.5);
    sideL = { x: fx0 - sw - 10, y: sy, w: sw, h: sh, inner: { x: fx0 - sw - 5, y: sy + 5, w: sw - 10, h: sh - 10 } };
    sideR = { x: fx1 + 10, y: sy + 2, w: sw - 2, h: Math.max(28, sh - 4), inner: { x: fx1 + 15, y: sy + 7, w: sw - 12, h: Math.max(18, sh - 14) } };
  }
  return {
    box, sideL, sideR, floorY,
    strip: { x: cx - (stripW >> 1), y: stripY, w: stripW, h: stripH },
    bar: { x: cx - (barW >> 1), y: barY, w: barW, h: barH },
  };
};
Scenes.photoBox = function (img) {
  return Scenes.photoLayout(320, 180, img).box;
};
Scenes.drawPhoto = function (g, cw, ch, ox, oy, t, st) {
  const L = st.layout || Scenes.photoLayout(cw, ch, null);
  const floorY = L.floorY;
  Scenes.wall(g, cw, ch, 0, floorY);
  // 串灯
  const bulbs = ['#ffd166', '#ff8fa3', '#8fd0ff', '#b4f0a0', '#e0b0ff'];
  let prevY = null;
  for (let x = -10; x < cw + 10; x++) {
    const ph = (x / 80) * Math.PI;
    const yy = Math.round(4 + Math.abs(Math.sin(ph)) * 8);
    if (prevY !== null && Math.abs(prevY - yy) > 1) R(g, x, Math.min(prevY, yy), 1, Math.abs(prevY - yy), '#6e5a6e');
    P(g, x, yy, '#6e5a6e'); prevY = yy;
    if ((x + 1000) % 16 === 0) {
      const col = bulbs[Math.floor((x + 1000) / 16) % bulbs.length];
      const tw = 0.6 + 0.4 * Math.sin(t * 3 + x * 0.7);
      const grd = g.createRadialGradient(x, yy + 4, 0, x, yy + 4, 9);
      grd.addColorStop(0, col + 'aa'); grd.addColorStop(1, col + '00');
      g.globalAlpha = tw; g.fillStyle = grd; g.fillRect(x - 9, yy - 5, 18, 18); g.globalAlpha = 1;
      R(g, x - 1, yy + 1, 3, 4, col); P(g, x, yy + 1, '#ffffff');
    }
  }
  // 两侧装饰相框（照片由高清 DOM 层显示，避免马赛克模糊）
  const drawSide = (r, col) => {
    if (!r) return;
    R(g, r.x + 2, r.y + 3, r.w, r.h, 'rgba(60,30,40,0.16)');
    R(g, r.x - 1, r.y - 1, r.w + 2, r.h + 2, OUT);
    R(g, r.x, r.y, r.w, r.h, col);
    R(g, r.x, r.y, r.w, 1, U.mix(col, '#ffffff', 0.4));
    R(g, r.x + 3, r.y + 3, r.w - 6, r.h - 6, '#fffaf2');
    R(g, r.inner.x, r.inner.y, r.inner.w, r.inner.h, '#f5e8ee');
  };
  drawSide(L.sideL, '#c98c55');
  drawSide(L.sideR, '#f6f2fa');
  // 主相框（上移后居中高挂）
  const b = L.box;
  const fx = b.x - 10, fy = b.y - 10, fw = b.w + 20, fh = b.h + 20;
  R(g, fx + 3, fy + 4, fw, fh, 'rgba(60,30,40,0.2)');
  R(g, fx - 1, fy - 1, fw + 2, fh + 2, OUT);
  R(g, fx, fy, fw, fh, '#d9a441');
  R(g, fx + 2, fy + 2, fw - 4, fh - 4, '#f0c860');
  R(g, fx + 4, fy + 4, fw - 8, fh - 8, '#c48a2c');
  R(g, fx, fy, fw, 1, '#ffe8a0');
  for (const [cx2, cy2] of [[fx + 3, fy + 3], [fx + fw - 4, fy + 3], [fx + 3, fy + fh - 4], [fx + fw - 4, fy + fh - 4]]) { ellFill(g, cx2, cy2, 2.5, 2.5, '#ffe8a0'); P(g, cx2, cy2, '#c48a2c'); }
  R(g, fx + 5, fy + 5, fw - 10, fh - 10, '#fffaf2');
  R(g, b.x - 1, b.y - 1, b.w + 2, b.h + 2, '#e8dccc');
  if (!st.hasPhoto) {
    R(g, b.x, b.y, b.w, b.h, '#ffeef3');
    const hx = b.x + (b.w >> 1), hy = b.y + (b.h >> 1) - 8;
    const s = 3;
    const H = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
    H.forEach((row, j) => [...row].forEach((ch2, i) => { if (ch2 === 'X') R(g, hx + (i - 3.5) * s, hy + j * s, s, s, '#f4a6b8'); }));
  }
  // 像素吊绳
  const pxLine = (x0, y0, x1, y1, col) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= steps; i++) P(g, Math.round(U.lerp(x0, x1, i / steps)), Math.round(U.lerp(y0, y1, i / steps)), col);
  };
  const nailX = Math.floor(cw / 2), nailY = Math.max(12, fy - 8);
  pxLine(Math.round(fx + fw * 0.25), fy, nailX, nailY, '#6e5a6e');
  pxLine(nailX, nailY, Math.round(fx + fw * 0.75), fy, '#6e5a6e');
  R(g, nailX - 1, nailY - 1, 3, 3, '#a8a0a8'); P(g, nailX - 1, nailY - 1, '#e2dce2');
  // 护墙板两侧小花瓶与蜡烛
  const sy = floorY - 30;
  const vx = Math.max(8, L.bar.x - 18), kx = Math.min(cw - 16, L.bar.x + L.bar.w + 10);
  if (L.bar.x >= 24) {
    R(g, vx, sy - 14, 8, 14, '#9ad0e8'); R(g, vx, sy - 14, 2, 14, '#d0f0ff');
    R(g, vx + 3, sy - 19, 1, 5, '#5aa84a'); R(g, vx + 1, sy - 18, 1, 4, '#5aa84a'); R(g, vx + 6, sy - 18, 1, 4, '#5aa84a');
    for (const [dx, dy, c] of [[-2, -22, '#ff6f91'], [2, -24, '#ffd166'], [5, -21, '#ffffff']]) R(g, vx + dx, sy + dy, 3, 3, c);
    R(g, kx, sy - 12, 8, 12, '#fff6e6'); R(g, kx + 3, sy - 16, 1, 4, OUT);
    const fl = Math.sin(t * 9) > 0 ? 1 : 0;
    R(g, kx + 2, sy - 21 + fl, 3, 4, '#ffd166'); P(g, kx + 3, sy - 20 + fl, '#ffffff');
  }
};

// ------------------- 信 -------------------
Scenes.drawLetter = function (g, cw, ch, ox, oy, t) {
  for (let x = -((cw - 320) >> 1) % 28 - 28; x < cw; x += 28) {
    R(g, x, 0, 28, ch, (Math.floor((x + 1000) / 28) % 2) ? '#b5794a' : '#c08353');
    R(g, x, 0, 1, ch, '#8a5a3c');
  }
  // 信封
  const ex = ox + 6, ey = oy + 18;
  R(g, ex - 1, ey - 1, 62, 42, OUT); R(g, ex, ey, 60, 40, '#fff0e0');
  for (let i = 0; i < 30; i++) { P(g, ex + i, ey + Math.floor(i * 0.66), '#e0c8b0'); P(g, ex + 59 - i, ey + Math.floor(i * 0.66), '#e0c8b0'); }
  ellFill(g, ex + 30, ey + 20, 6, 6, '#d0405e'); ellFill(g, ex + 30, ey + 20, 4, 4, '#e2577a'); P(g, ex + 29, ey + 19, '#ff9fb0');
  // 干花
  const fx = ox + 280, fy = oy + 120;
  for (let i = 0; i < 40; i++) P(g, fx - Math.floor(i * 0.3), fy + i, '#6a9a5a');
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; ellFill(g, fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, 3, 3, '#ffb3c8'); }
  ellFill(g, fx, fy, 2.5, 2.5, '#ffd166');
  // 钢笔
  for (let i = 0; i < 46; i++) { R(g, ox + 268 + Math.floor(i * 0.4), oy + 16 + i, 4, 1, i < 8 ? '#d9a441' : '#3a3448'); }
};

// =====================================================
//  观景全景（星湖雪山 / 浪漫花海秋千 / 星海观海栈桥）
//  支持细腻晨曦、绚烂晚霞、璀璨银河与浪漫双人并肩同坐！
// =====================================================
const Panorama = { cache: null, oceanCache: null };

// 4 段式天穹渐变与云霞/太阳色彩（支持真实朝向：朝东看晨曦、朝西看晚霞、背向呈维纳斯带粉紫柔光！）
Panorama.skySpec = function (hour, facing = 'north') {
  const h = ((hour % 24) + 24) % 24;
  // 基础时间色板：[hour, zenith, upper, lower, horizon, cloudHi, cloudMid, cloudLo, sunCol, sunGlow]
  const K = [
    [0.0,  '#080b20', '#12173a', '#1f2654', '#313b70', '#4a5488', '#323a6a', '#1f254c', '#fff6d0', '#b8ccff'],
    [4.6,  '#0b0f28', '#171d46', '#2a2f62', '#444478', '#5c5a8e', '#3d4170', '#272b52', '#ffe8b8', '#c8c4ff'],
    [5.4,  '#1e265a', '#5a4a84', '#d87e96', '#ffd69a', '#fff4d4', '#ffbab4', '#7e5888', '#ffe498', '#ffba82'], // 晨曦破晓
    [6.3,  '#3464ba', '#76a2e6', '#ffbfa8', '#ffefc4', '#ffffff', '#ffe4d8', '#be9cb6', '#fff4b8', '#ffd296'], // 金粉朝阳
    [7.6,  '#367fd8', '#64aef0', '#a0dbfa', '#e2f6ff', '#ffffff', '#f2f7ff', '#c2d6ec', '#fffbe4', '#ffeeb0'], // 晴朗清晨
    [15.6, '#3680dc', '#64b0f2', '#9cd8f8', '#dcf4ff', '#ffffff', '#f2f7ff', '#c0d4ec', '#fffbe6', '#ffeeb8'],
    [16.9, '#3a58ae', '#8a68a6', '#f09672', '#ffd886', '#fff4cc', '#ffc096', '#a26888', '#ffd278', '#ffaa64'], // 金色黄昏
    [18.1, '#1e225c', '#763a7a', '#e45e76', '#ffac60', '#ffe8a8', '#ff9482', '#703c6c', '#ff8e54', '#ff6e62'], // 绚烂火烧云晚霞
    [19.1, '#14194a', '#3a3476', '#945482', '#e28a84', '#f0b6b6', '#98668e', '#463a6c', '#ff826c', '#e07080'], // 蓝调暮色
    [20.2, '#0b0f2a', '#161c48', '#293064', '#40467e', '#525a8e', '#363e70', '#222850', '#fff6d0', '#b8ccff'],
    [24.0, '#080b20', '#12173a', '#1f2654', '#313b70', '#4a5488', '#323a6a', '#1f254c', '#fff6d0', '#b8ccff'],
  ];
  let a = K[0], b = K[1], f = 0;
  for (let i = 0; i < K.length - 1; i++) {
    if (h >= K[i][0] && h <= K[i + 1][0]) {
      a = K[i]; b = K[i + 1];
      f = (h - a[0]) / Math.max(0.001, b[0] - a[0]);
      break;
    }
  }
  const m = i => U.mix(a[i], b[i], f);
  const night = h < 5.0 || h >= 19.6;
  const dawn = h >= 4.9 && h < 7.6;
  const dusk = h >= 16.4 && h < 19.6;
  let stops = [m(1), m(2), m(3), m(4)];
  let cloud = [m(5), m(6), m(7)];

  // 真实光学反光：朝东看黄昏 / 朝西看清晨时，太阳在身后，天际呈现温柔粉紫「维纳斯带」而非直射火红太阳！
  const antiSun = (facing === 'east' && dusk) || (facing === 'west' && dawn);
  if (antiSun) {
    stops = [
      U.mix(stops[0], '#242c66', 0.45),
      U.mix(stops[1], '#585a98', 0.45),
      U.mix(stops[2], '#d498b8', 0.55),
      U.mix(stops[3], '#c6b4d6', 0.58),
    ];
    cloud = [U.mix(cloud[0], '#ffe2ea', 0.45), U.mix(cloud[1], '#b89ec2', 0.5), U.mix(cloud[2], '#605a8c', 0.45)];
  }

  return {
    stops, cloud, sun: m(8), glow: m(9),
    night, dawn, dusk, warm: (dawn || dusk) && !antiSun, antiSun, facing,
  };
};

// 物理方位计算：北面视角东右西左；南面视角东左西右；东海视角晨曦正前；西海视角晚霞正前！
Panorama.celestialPos = function (W, hz, hour, facing) {
  const h = ((hour % 24) + 24) % 24;
  // 太阳方位角（东=90°, 南=180°, 西=270°）与仰角
  const dayP = U.clamp((h - 5.1) / 13.8, 0, 1);
  const elev = Math.sin(dayP * Math.PI); // 0=地平线, 1=正午最高
  const sunY = Math.round(hz * (0.93 - elev * 0.72));
  const night = h < 5.0 || h >= 19.6;

  if (night) {
    const mx = Math.round(W * (facing === 'east' ? 0.62 : facing === 'west' ? 0.36 : facing === 'south' ? 0.56 : 0.24));
    return { x: mx, y: Math.round(hz * 0.24), visible: true, isMoon: true };
  }
  if (facing === 'east') {
    // 东望晨曦：上午太阳从正前方海面缓缓升起；下午太阳转到身后西边不可见（仅留温柔反照与淡月）
    if (h < 10.6) {
      const p = U.clamp((h - 5.1) / 5.5, 0, 1);
      return { x: Math.round(W * (0.48 + p * 0.14)), y: Math.round(hz * (0.92 - Math.sin(p * Math.PI * 0.5) * 0.68)), visible: true, isMoon: false };
    }
    return { x: Math.round(W * 0.52), y: Math.round(hz * 0.28), visible: false, isMoon: false };
  }
  if (facing === 'west') {
    // 西望晚霞：下午至黄昏太阳从正前方西海缓缓沉落；清晨太阳在身后东边不可见
    if (h > 13.4) {
      const p = U.clamp((h - 13.4) / 5.6, 0, 1);
      return { x: Math.round(W * (0.38 + p * 0.14)), y: Math.round(hz * (0.24 + p * 0.69)), visible: true, isMoon: false };
    }
    return { x: Math.round(W * 0.48), y: Math.round(hz * 0.28), visible: false, isMoon: false };
  }
  if (facing === 'south') {
    // 面朝正南：东边在左(0.08W)，正午居中，西边在右(0.92W)！
    return { x: Math.round(W * (0.08 + dayP * 0.84)), y: sunY, visible: true, isMoon: false };
  }
  // 面朝正北（星湖 & 花海秋千）：东边在右(0.88W)，西边在左(0.12W)！
  return { x: Math.round(W * (0.88 - dayP * 0.76)), y: sunY, visible: true, isMoon: false };
};

// 绘制 4 段细腻天空 + 银河/繁星/流星/弯月 或 真实方位日轮与丁达尔光束
Panorama.drawSkyBackdrop = function (tg, W, hz, t, hour, sp, facing = 'north') {
  const img = tg.createImageData(W, hz), D = img.data;
  const S = sp.stops.map(U.hex);
  const bands = 26;
  for (let y = 0; y < hz; y++) {
    const r = y / Math.max(1, hz - 1);
    const pos = Math.pow(r, 1.06) * 3;
    const seg = Math.min(2, Math.floor(pos));
    const sf = pos - seg;
    const A = S[seg], B = S[seg + 1];
    for (let x = 0; x < W; x++) {
      let b = Math.floor(sf * bands + (U.dither(x, y) - 0.5));
      b = U.clamp(b, 0, bands) / bands;
      const i = (y * W + x) * 4;
      D[i] = A[0] + (B[0] - A[0]) * b;
      D[i + 1] = A[1] + (B[1] - A[1]) * b;
      D[i + 2] = A[2] + (B[2] - A[2]) * b;
      D[i + 3] = 255;
    }
  }
  tg.putImageData(img, 0, 0);

  const h = ((hour % 24) + 24) % 24;
  const cel = Panorama.celestialPos(W, hz, h, facing);

  // 夜晚 / 暮色 / 维纳斯带：银河星带 + 繁星 + 流星 + 弯月
  const starAlpha = sp.night ? 1 : (h >= 18.6 && h < 19.6 ? (h - 18.6) : (h >= 4.6 && h < 5.5 ? (5.5 - h) / 0.9 : (sp.antiSun ? 0.32 : 0)));
  if (starAlpha > 0.05) {
    tg.save();
    if (starAlpha > 0.35) {
      for (let k = 0; k < 130; k++) {
        const u = U.hash2(k, 71);
        const mx = Math.floor(u * W);
        const my = Math.floor((0.10 + u * 0.44 + (U.hash2(k, 72) - 0.5) * 0.22) * hz);
        if (my < 1 || my >= hz - 4) continue;
        tg.globalAlpha = starAlpha * (0.14 + U.hash2(k, 73) * 0.22);
        R(tg, mx, my, k % 4 === 0 ? 2 : 1, 1, k % 3 === 0 ? '#d6c2ff' : '#a8d8ff');
      }
    }
    for (let k = 0; k < 115; k++) {
      const x = Math.floor(U.hash2(k, 1) * W), y = Math.floor(U.hash2(k, 2) * hz * 0.78);
      const tw = Math.sin(t * (1.2 + U.hash2(k, 3) * 2.8) + k * 1.7);
      if (tw > -0.25) {
        tg.globalAlpha = starAlpha * (0.45 + Math.max(0, tw) * 0.55);
        const col = k % 7 === 0 ? '#ffe8a8' : k % 5 === 0 ? '#b8dcff' : '#ffffff';
        P(tg, x, y, col);
        if (k % 13 === 0 && tw > 0.65) { P(tg, x - 1, y, '#c8d8ff'); P(tg, x + 1, y, '#c8d8ff'); P(tg, x, y - 1, '#c8d8ff'); P(tg, x, y + 1, '#c8d8ff'); }
      }
    }
    const meteorCycle = t % 9.5;
    if (starAlpha > 0.55 && meteorCycle < 0.75) {
      const mp = meteorCycle / 0.75;
      const mx = W * 0.68 - mp * 78, my = hz * 0.14 + mp * 32;
      tg.globalAlpha = starAlpha * Math.sin(mp * Math.PI);
      for (let i = 0; i < 14; i++) P(tg, Math.round(mx + i * 1.6), Math.round(my - i * 0.65), i < 3 ? '#ffffff' : '#b8d8ff');
    }
    if (cel.isMoon || sp.antiSun) {
      const moonX = cel.isMoon ? cel.x : Math.round(W * (facing === 'east' ? 0.64 : 0.36));
      const moonY = Math.round(hz * 0.25);
      tg.globalAlpha = sp.night ? 1 : 0.65;
      const grd = tg.createRadialGradient(moonX, moonY, 3, moonX, moonY, 44);
      grd.addColorStop(0, 'rgba(255,248,212,0.34)'); grd.addColorStop(1, 'rgba(255,248,212,0)');
      tg.fillStyle = grd; tg.fillRect(moonX - 44, moonY - 44, 88, 88);
      for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) {
        if (dx * dx + dy * dy <= 81 && (dx - 4) * (dx - 4) + (dy + 3) * (dy + 3) > 64) {
          P(tg, moonX + dx, moonY + dy, dx < -3 ? '#fffdf0' : '#fff4c4');
        }
      }
      if (sp.night) { tg.restore(); return { bodyX: moonX, bodyY: moonY, visible: true, isMoon: true }; }
    }
    tg.restore();
  }

  // 日轮、晨曦/晚霞天际辉光与柔和丁达尔光束（仅当太阳确实位于当前视角内才绘出日轮！）
  if (cel.visible && !cel.isMoon) {
    const sx = cel.x, sy = cel.y;
    tg.save();
    const haloR = sp.warm ? 115 : 64;
    const g1 = tg.createRadialGradient(sx, sy, 4, sx, sy, haloR);
    g1.addColorStop(0, sp.sun + 'cc');
    g1.addColorStop(0.36, sp.glow + '66');
    g1.addColorStop(1, sp.glow + '00');
    tg.fillStyle = g1;
    tg.fillRect(sx - haloR, sy - haloR, haloR * 2, haloR * 2);

    if (sp.warm) {
      tg.globalCompositeOperation = 'lighter';
      for (let r = 0; r < 7; r++) {
        const ang = -Math.PI * 0.92 + (r / 6) * Math.PI * 0.84 + Math.sin(t * 0.2 + r) * 0.02;
        tg.fillStyle = 'rgba(255,226,172,0.055)';
        tg.beginPath();
        tg.moveTo(sx, sy);
        tg.lineTo(sx + Math.cos(ang - 0.055) * 190, sy + Math.sin(ang - 0.055) * 190);
        tg.lineTo(sx + Math.cos(ang + 0.055) * 190, sy + Math.sin(ang + 0.055) * 190);
        tg.closePath();
        tg.fill();
      }
      tg.globalCompositeOperation = 'source-over';
    }
    const sunR = sp.warm ? 12 : 9;
    ellFill(tg, sx, sy, sunR, sunR, sp.sun);
    ellFill(tg, sx - 1, sy - 1, sunR * 0.65, sunR * 0.65, '#ffffff');
    tg.restore();
  }
  return { bodyX: cel.x, bodyY: cel.y, visible: cel.visible, isMoon: false };
};

// 3 阶立体受光像素云团 + 自由飞翔的海鸥/燕子
Panorama.drawCloudsAndBirds = function (tg, W, hz, t, sp, bodyX, isOcean) {
  const [cHi, cMid, cLo] = sp.cloud;
  if (sp.warm || sp.antiSun) {
    for (let k = 0; k < 6; k++) {
      const cx = ((U.hash2(k, 81) * (W + 160) + t * (1.2 + k % 3)) % (W + 160)) - 80;
      const cy = Math.round(hz * (0.26 + U.hash2(k, 82) * 0.44));
      const rw = 26 + (k % 3) * 16;
      ellFill(tg, cx, cy + 1, rw, 2.2, cLo);
      ellFill(tg, cx, cy, rw * 0.9, 1.6, cMid);
      ellFill(tg, cx + (cx < bodyX ? 4 : -4), cy - 0.6, rw * 0.6, 1, cHi);
    }
  }
  for (let k = 0; k < 7; k++) {
    const speed = 1.5 + U.hash2(k, 9) * 2.2;
    const cx = ((U.hash2(k, 5) * (W + 220) + t * speed) % (W + 220)) - 110;
    const cy = Math.round(12 + U.hash2(k, 6) * hz * 0.44);
    const s = 0.68 + U.hash2(k, 7) * 0.85;
    const dir = cx < bodyX ? 1 : -1;
    ellFill(tg, cx, cy + 4 * s, 26 * s, 5.5 * s, cLo);
    ellFill(tg, cx - 12 * s, cy + 2.5 * s, 12 * s, 4.5 * s, cLo);
    ellFill(tg, cx + 14 * s, cy + 2.5 * s, 11 * s, 4.5 * s, cLo);
    ellFill(tg, cx - 11 * s, cy, 12 * s, 6 * s, cMid);
    ellFill(tg, cx + 3 * s, cy - 3.5 * s, 15 * s, 8.5 * s, cMid);
    ellFill(tg, cx + 16 * s, cy + 0.5 * s, 10 * s, 5.5 * s, cMid);
    ellFill(tg, cx - 10 * s + dir * 1.5, cy - 2 * s, 8.5 * s, 3.8 * s, cHi);
    ellFill(tg, cx + 3 * s + dir * 2, cy - 6 * s, 11 * s, 4.8 * s, cHi);
    ellFill(tg, cx + 15 * s + dir * 1.5, cy - 1.5 * s, 6.5 * s, 3.2 * s, cHi);
  }
  if (!sp.night) {
    const bCol = isOcean ? (sp.warm ? '#ffe6d4' : '#ffffff') : (sp.warm ? '#5a3a58' : '#4a5a78');
    for (let k = 0; k < (isOcean ? 6 : 4); k++) {
      const bx = ((U.hash2(k, 91) * (W + 80) + t * (9 + k * 2.5)) % (W + 80)) - 40;
      const by = Math.round(hz * (0.16 + U.hash2(k, 92) * 0.42) + Math.sin(t * 2 + k) * 3);
      const up = Math.sin(t * 6.5 + k * 2.1) > 0;
      const x = Math.round(bx);
      P(tg, x, by, bCol);
      P(tg, x - 2, by + (up ? -1 : 1), bCol); P(tg, x - 1, by + (up ? -1 : 0), bCol);
      P(tg, x + 2, by + (up ? -1 : 1), bCol); P(tg, x + 1, by + (up ? -1 : 0), bCol);
    }
  }
};

// 高质感雕塑感多层雪山（零网格噪点！细腻向阳/背阴折面 + 雪坡斜脊 + 山谷柔雾渐变）
Panorama.drawMountains = function (g, W, hz, H, seasonIdx, sp, sunX, withTrees = true) {
  const S = SEASONS[seasonIdx % 4];
  const haze = sp.stops[3];
  const hillBase = S.id === 'autumn' ? ['#c87246', '#9a4d34', '#6c3428']
    : S.id === 'winter' ? ['#a6bdd4', '#7e98b8', '#567094']
    : S.id === 'summer' ? ['#4a946a', '#357454', '#245440']
    : ['#5b9682', '#44786c', '#325b58'];
  const layers = [
    { base: hz - H * 0.24, amp: H * 0.19, freq: 1 / 96, lit: '#aab8e0', mid: '#7e8ec2', sh: '#58669c', hzMix: 0.42, snow: S.id === 'winter' ? 0.14 : 0.44, seed: 3.1 },
    { base: hz - H * 0.15, amp: H * 0.13, freq: 1 / 68, lit: '#8ea2d0', mid: '#6476aa', sh: '#465486', hzMix: 0.26, snow: S.id === 'winter' ? 0.22 : 0.56, seed: 7.7 },
    { base: hz - H * 0.075, amp: H * 0.072, freq: 1 / 52, lit: hillBase[0], mid: hillBase[1], sh: hillBase[2], hzMix: 0.14, snow: S.id === 'winter' ? 0.35 : 0, seed: 11.4, trees: withTrees },
  ];
  const tint = sp.night ? '#1a224e' : sp.dusk ? '#d46c7e' : sp.dawn ? '#e89ca0' : null;
  const alpenglow = sp.dusk ? '#ffc2a0' : sp.dawn ? '#ffdfb8' : '#ffffff';
  const sunRight = sunX > W * 0.5;
  let lastRidge = null;

  for (const L of layers) {
    const ridge = new Float32Array(W);
    for (let x = 0; x < W; x++) {
      let n = 0, a = 1, f = L.freq, s = 0;
      for (let o = 0; o < 4; o++) {
        const v = 1 - Math.abs(U.noise(x * f + L.seed * 13, L.seed) * 2 - 1);
        n += Math.pow(v, 1.35) * a; s += a; a *= 0.48; f *= 2.05;
      }
      ridge[x] = L.base - (n / s) * L.amp;
    }
    const tone = c => {
      let r = U.mix(c, haze, L.hzMix);
      if (tint) r = U.mix(r, tint, sp.night ? 0.62 : 0.24);
      return r;
    };
    const cLit = tone(L.lit), cMid = tone(L.mid), cSh = tone(L.sh);
    const snowLit = sp.night ? '#a4b2d8' : U.mix('#ffffff', alpenglow, sp.warm ? 0.52 : 0.04);
    const snowSh = U.mix(snowLit, cSh, 0.44);

    for (let x = 0; x < W; x++) {
      const top = Math.round(ridge[x]);
      const sl = (ridge[Math.min(W - 1, x + 5)] - ridge[Math.max(0, x - 5)]) * (sunRight ? -1 : 1);
      const facingSun = sl > 0.65;
      const inShadow = sl < -0.65;
      const snowCapY = L.base - L.amp * L.snow;
      for (let y = Math.max(0, top); y < hz; y++) {
        const dep = y - top;
        // 顺滑山谷空气透视薄雾，彻底摒弃呆板网点
        const depthGrad = U.clamp(dep / 56, 0, 1);
        const valleyMist = Math.pow(U.clamp((y - (hz - 28)) / 28, 0, 1), 1.55) * 0.48;
        let col = facingSun ? U.mix(cLit, cMid, depthGrad * 0.45) : inShadow ? U.mix(cSh, cMid, depthGrad * 0.25) : cMid;
        // 向阳山脊顶部一缕柔和日照边缘高光
        if (dep <= 1 && facingSun) col = U.mix(col, snowLit, 0.42);
        if (L.snow && top < snowCapY) {
          const snowDepth = (snowCapY - top) * 0.74 + (U.noise(x / 8, y / 6) - 0.35) * 6;
          if (dep < snowDepth) col = inShadow ? snowSh : snowLit;
        }
        if (valleyMist > 0.03) col = U.mix(col, haze, valleyMist);
        P(g, x, y, col);
      }
      if (L.trees && x % 4 === 0 && U.hash2(x, L.seed) < 0.74) {
        const th = 5 + Math.floor(U.hash2(x, 3) * 8);
        const tc = sp.night ? '#1a2842' : cSh;
        for (let k = 0; k < th; k++) {
          const tw = Math.floor(k / 2.4);
          R(g, x - tw, top - th + k + 2, tw * 2 + 1, 1, S.id === 'winter' && k < 2 ? snowLit : tc);
        }
      }
    }
    lastRidge = ridge;
  }
  return lastRidge;
};

// Hi-Bit 2x 前景画布助手：保持构图比例不变，同时让 40×56 精致角色背影在全景中 1:1 原生锐利呈现！
Panorama.beginFg = function (W, H) {
  const sc = W >= 520 ? 2 : 1;
  const S = 2 * sc;
  const fw = Math.ceil(W / S), fh = Math.ceil(H / S);
  const pw = fw * sc, ph = fh * sc;
  if (!Panorama.fgC || Panorama.fgC.width !== pw || Panorama.fgC.height !== ph) Panorama.fgC = U.canvas(pw, ph);
  const f = Panorama.fgC.ctx;
  f.setTransform(1, 0, 0, 1, 0, 0);
  f.clearRect(0, 0, pw, ph);
  f.imageSmoothingEnabled = false;
  f.setTransform(sc, 0, 0, sc, 0, 0);
  return { fg: Panorama.fgC, f, fw, fh, S, sc };
};

// 双人并肩坐姿与温柔小爱心（完美支持 40×56 Hi-Bit 精致角色，单人居中，双人紧挨并肩！）
Panorama.drawSitters = function (f, sitters, cx, feetY, t) {
  const n = sitters.length;
  sitters.forEach((spr, i) => {
    const isHD = !!spr.hd;
    const sw = spr.width || (isHD ? 40 : 20), sh = spr.height || (isHD ? 56 : 28);
    const cropSrcH = isHD ? sh - 8 : sh - 4;
    const dw = isHD ? sw / 2 : sw;
    const dh = isHD ? cropSrcH / 2 : cropSrcH;
    const dx = n >= 2 ? (i === 0 ? -(dw - 2) : -1) : -(dw / 2);
    f.drawImage(spr, 0, 0, sw, cropSrcH, cx + dx, feetY - dh, dw, dh);
  });
  if (n >= 2) {
    const hy = feetY - 30 - Math.round((Math.sin(t * 2.2) * 0.5 + 0.5) * 3);
    const hx = cx - 2;
    if (Math.sin(t * 1.4) > -0.2) {
      P(f, hx, hy, '#ff6f98'); P(f, hx + 2, hy, '#ff6f98');
      R(f, hx - 1, hy + 1, 5, 1, '#ff6f98'); R(f, hx, hy + 2, 3, 1, '#ff6f98'); P(f, hx + 1, hy + 3, '#ff6f98');
      P(f, hx, hy + 1, '#ffd6e4');
    }
  }
};

// ------------------- 1. 星湖雪山双人长椅全景（面朝正北：东右晨曦 / 西左晚霞，无座椅旁刺眼路灯） -------------------
Panorama.build = function (W, H, hour, seasonIdx = 0) {
  const horizon = Math.round(H * 0.56);
  const sp = Panorama.skySpec(hour, 'north');
  const c = U.canvas(W, horizon), g = c.ctx;
  const cel = Panorama.celestialPos(W, horizon, hour, 'north');
  const ridge = Panorama.drawMountains(g, W, horizon, H, seasonIdx, sp, cel.x, true);
  return { mtn: c, horizon, sp, hour, seasonIdx, W, H, waterfallX: Math.round(W * 0.74), ridge };
};

Panorama.draw = function (g, W, H, t, hour, weather, sitters, seasonIdx = 0) {
  const hb = Math.floor(hour * 6) / 6;
  if (!Panorama.cache || Panorama.cache.W !== W || Panorama.cache.H !== H || Panorama.cache.hour !== hb || Panorama.cache.seasonIdx !== seasonIdx) {
    Panorama.cache = Panorama.build(W, H, hb, seasonIdx);
  }
  const SObj = SEASONS[seasonIdx % 4];
  const C = Panorama.cache, hz = C.horizon, sp = C.sp;
  if (!Panorama.topC || Panorama.topC.width !== W || Panorama.topC.height !== hz) Panorama.topC = U.canvas(W, hz);
  const top = Panorama.topC, tg = top.ctx;
  const skyBody = Panorama.drawSkyBackdrop(tg, W, hz, t, hour, sp, 'north');
  Panorama.drawCloudsAndBirds(tg, W, hz, t, sp, skyBody.bodyX, false);
  tg.drawImage(C.mtn, 0, 0);

  // 瀑布 + 落水白雾
  const fx = C.waterfallX, ftop = Math.round(C.ridge[fx]) + 1;
  for (let y = ftop; y < hz; y++) for (let x = fx - 4; x <= fx + 4; x++) {
    const edge = Math.abs(x - fx) >= 3;
    const v = (y * 0.5 - t * 34 + x * 3) % 6;
    P(tg, x, y, v < 2 ? (sp.night ? '#b8c8f0' : '#ffffff') : edge ? (sp.night ? '#5a6ca0' : '#96dcf4') : (sp.night ? '#7a8cc0' : '#d8f6ff'));
  }
  for (let k = 0; k < 5; k++) {
    const mx = fx - 6 + k * 3 + Math.sin(t * 2 + k) * 1.5;
    ellFill(tg, mx, hz - 2, 3.5, 2, sp.night ? 'rgba(180,200,240,0.45)' : 'rgba(255,255,255,0.68)');
  }
  g.drawImage(top, 0, 0);

  // 镜面星湖倒影
  const water = sp.night ? '#162248' : sp.dusk ? '#7e5a88' : sp.dawn ? '#8c7ca8' : '#4fa0d4';
  for (let y = hz; y < H; y++) {
    const d = y - hz;
    const src = hz - 1 - Math.floor(d * 1.15);
    if (src < 0) { R(g, 0, y, W, 1, water); continue; }
    const off = Math.round(Math.sin(d * 0.42 + t * 2.1) * (1 + d * 0.035));
    g.drawImage(top, 0, src, W, 1, off, y, W, 1);
    if (off > 0) g.drawImage(top, 0, src, 1, 1, 0, y, off, 1);
    else if (off < 0) g.drawImage(top, W - 1, src, 1, 1, W + off, y, -off, 1);
  }
  g.globalAlpha = sp.warm ? 0.28 : 0.34; R(g, 0, hz, W, H - hz, water); g.globalAlpha = 1;
  R(g, 0, hz, W, 1, sp.night ? '#7a8ec4' : sp.warm ? '#ffd8a8' : '#e8faff');
  for (let k = 0; k < 76; k++) {
    const y = hz + 2 + Math.floor(U.hash2(k, 11) * (H - hz));
    const x = Math.floor((U.hash2(k, 12) * W + t * (5 + k % 5)) % W);
    const w = 3 + Math.floor(U.hash2(k, 13) * 11);
    if (Math.sin(t * 2.1 + k) > 0) R(g, x, y, w, 1, sp.night ? 'rgba(205,220,255,0.34)' : sp.warm ? 'rgba(255,228,176,0.48)' : 'rgba(255,255,255,0.44)');
  }
  for (let y = hz + 3; y < H; y += 2) {
    const dep = (y - hz) / (H - hz);
    const w = 3 + Math.floor((Math.abs(Math.sin(y * 0.55 + t * 3.2)) * 8 + 4) * (0.6 + dep));
    R(g, Math.round(skyBody.bodyX - w / 2 + Math.sin(y * 0.4 + t * 2) * 2.5), y, w, 1, sp.night ? 'rgba(255,248,205,0.58)' : sp.warm ? 'rgba(255,220,145,0.68)' : 'rgba(255,252,225,0.52)');
  }

  // 前景（Hi-Bit 2x：纯粹自然湖岸花草 + 芦苇 + 萤火虫 + 宽敞双人长椅 + 季节花枝！）
  const { fg, f, fw, fh, S } = Panorama.beginFg(W, H);
  const bankY = Math.round(fh * 0.80);
  const grassCols = sp.night ? (SObj.id === 'winter' ? ['#3a4866', '#4a5a7c', '#627498'] : ['#1f383a', '#284846', '#365852'])
    : sp.warm ? SObj.grass.map(cc => U.mix(cc, sp.dusk ? '#b8685c' : '#d09472', 0.30)) : SObj.grass;
  for (let x = 0; x < fw; x++) {
    const top2 = bankY + Math.round(Math.sin(x * 0.045) * 2 + Math.sin(x * 0.16) * 1);
    for (let y = top2; y < fh; y++) {
      const v = U.noise(x / 6, y / 6) + (U.dither(x, y) - 0.5) * 0.24;
      P(f, x, y, grassCols[y === top2 ? 2 : v < 0.42 ? 0 : 1]);
    }
    if (x % 3 === 0 && U.hash2(x, 1) < 0.65) { const h2 = 2 + Math.floor(U.hash2(x, 2) * 5); R(f, x, top2 - h2, 1, h2, grassCols[1]); P(f, x, top2 - h2, grassCols[2]); }
  }
  const flCols = SObj.flowers.map(x => x[0]);
  for (let k = 0; k < 48; k++) {
    const x = Math.floor(U.hash2(k, 21) * fw), y = bankY + 2 + Math.floor(U.hash2(k, 22) * (fh - bankY - 3));
    const col = sp.night ? U.mix(flCols[k % flCols.length], '#243a48', 0.5) : flCols[k % flCols.length];
    P(f, x, y, col); P(f, x - 1, y, col); P(f, x + 1, y, col); P(f, x, y - 1, col); P(f, x, y, '#ffd166');
  }
  for (let k = 0; k < 14; k++) {
    const x = Math.floor(U.hash2(k, 31) * fw * 0.24) + (k % 2 ? fw * 0.76 : 0);
    const h2 = 10 + Math.floor(U.hash2(k, 32) * 11);
    const sw = Math.round(Math.sin(t * 1.5 + k) * 1.3);
    for (let j = 0; j < h2; j++) P(f, Math.round(x + sw * j / h2), bankY + 3 - j, sp.night ? '#284846' : grassCols[0]);
    R(f, Math.round(x + sw), bankY + 3 - h2 - 3, 1, 3, sp.night ? '#4a3a3a' : '#8a5a3c');
  }
  const bx = Math.round(fw / 2), by = fh - 4;
  Panorama.drawSitters(f, sitters, bx, by - 9, t);
  const bw = 42;
  R(f, bx - (bw >> 1) - 1, by - 16, bw + 2, 16, OUT);
  R(f, bx - (bw >> 1), by - 15, bw, 4, sp.night ? '#5a4654' : '#c98c55'); R(f, bx - (bw >> 1), by - 15, bw, 1, sp.night ? '#7a6270' : '#f0c690');
  R(f, bx - (bw >> 1), by - 10, bw, 4, sp.night ? '#4a3846' : '#b87a46'); R(f, bx - (bw >> 1), by - 10, bw, 1, sp.night ? '#685260' : '#e2ad74');
  R(f, bx - (bw >> 1) + 3, by - 6, 3, 6, '#5c3824'); R(f, bx + (bw >> 1) - 6, by - 6, 3, 6, '#5c3824');
  if (sp.night) {
    for (let k = 0; k < 12; k++) {
      const fx2 = Math.round((U.hash2(k, 51) * fw + Math.sin(t * 0.8 + k) * 8) % fw);
      const fy2 = Math.round(bankY - 12 + Math.cos(t * 1.1 + k * 2) * 10);
      if (Math.sin(t * 3 + k) > 0) P(f, fx2, fy2, '#fff8a0');
    }
  }
  const br = [[0, 0, 26], [16, 4, 18], [30, 2, 14], [6, 16, 14]];
  const bCol1 = sp.night ? U.mix(SObj.cherry[1], '#24244a', 0.55) : SObj.cherry[1];
  const bCol2 = sp.night ? U.mix(SObj.cherry[2], '#24244a', 0.45) : SObj.cherry[2];
  for (const [x, y, r] of br) ellFill(f, x, y, r, r * 0.6, bCol1);
  for (const [x, y, r] of br) ellFill(f, x - 2, y - 2, r * 0.7, r * 0.4, bCol2);
  for (let i = 0; i < 40; i++) P(f, i, Math.round(10 + i * 0.25), sp.night ? '#3a2a30' : '#6b432d');
  g.drawImage(fg, 0, 0, fw * S, fh * S);
};

// ------------------- 2. 全面精绘：浪漫花海双人秋千全景（零贴图断层、高质感雕塑雪山） -------------------
Panorama.drawFlowerSea = function (g, W, H, t, hour, seasonIdx, sitters) {
  const hb = Math.floor(hour * 6) / 6;
  const hz = Math.round(H * 0.47);
  const sp = Panorama.skySpec(hour, 'north');
  const SObj = SEASONS[seasonIdx % 4];
  if (!Panorama.flCache || Panorama.flCache.W !== W || Panorama.flCache.H !== H || Panorama.flCache.hour !== hb || Panorama.flCache.seasonIdx !== seasonIdx) {
    const mc = U.canvas(W, hz);
    const cel = Panorama.celestialPos(W, hz, hb, 'north');
    Panorama.drawMountains(mc.ctx, W, hz, H, seasonIdx, sp, cel.x, true);
    Panorama.flCache = { mc, W, H, hour: hb, seasonIdx };
  }
  const farG = sp.night ? '#1f3644' : sp.warm ? U.mix(SObj.grass[1], sp.dusk ? '#b8685c' : '#d89a70', 0.28) : SObj.grass[1];
  const nearG = sp.night ? '#132232' : sp.warm ? U.mix(SObj.grass[0], sp.dusk ? '#884a54' : '#a87458', 0.30) : SObj.grass[0];
  const hiG = sp.night ? '#2c4856' : sp.warm ? U.mix(SObj.grass[2], '#ffd098', 0.28) : SObj.grass[2];
  // 完整铺底（彻底杜绝任何像素露底/穿模！）
  R(g, 0, 0, W, H, farG);

  const skyBody = Panorama.drawSkyBackdrop(g, W, hz, t, hour, sp, 'north');
  Panorama.drawCloudsAndBirds(g, W, hz, t, sp, skyBody.bodyX, false);
  g.drawImage(Panorama.flCache.mc, 0, 0);

  // 山丘曲线严格 <= hz - 3，严密无缝衔接远山脚！
  const hillTop = x => hz - 9 + Math.round(Math.sin(x / W * Math.PI * 2.1 - 0.6) * 4 + Math.cos(x / W * Math.PI * 4.2) * 2);
  for (let x = 0; x < W; x++) {
    const ty = hillTop(x);
    R(g, x, ty, 1, 2, hiG);
    for (let y = ty + 2; y < H; y++) {
      const dep = (y - ty) / (H - ty);
      P(g, x, y, U.mix(farG, nearG, dep * 0.72));
    }
  }
  // 左侧山坡远景小屋 + 炊烟
  {
    const hx = Math.round(W * 0.16), hy = hillTop(hx) + 2;
    R(g, hx - 9, hy - 8, 18, 9, sp.night ? '#5a5068' : '#fff0e0');
    for (let j = 0; j < 6; j++) R(g, hx - 11 + j, hy - 8 - j, 22 - j * 2, 1, sp.night ? '#683c54' : '#e07084');
    R(g, hx + 4, hy - 15, 3, 5, '#7a5250');
    R(g, hx - 2, hy - 5, 4, 4, sp.night || sp.warm ? '#ffe688' : '#8ac6e8');
    for (let k = 0; k < 3; k++) {
      const sm = (t * 6 + k * 7) % 18;
      ellFill(g, hx + 5 + sm * 0.35, hy - 16 - sm, 1.8, 1.4, 'rgba(245,240,250,0.45)');
    }
  }
  // 右侧山丘大风车
  {
    const wx = Math.round(W * 0.78), wy = hillTop(wx) + 6;
    for (let y = 0; y < 26; y++) {
      const hw = Math.round(4 + y * 0.16);
      R(g, wx - hw, wy - 26 + y, hw * 2, 1, sp.night ? '#6e6a8c' : sp.warm ? '#ffead8' : '#fff5e6');
      R(g, wx + hw - 2, wy - 26 + y, 2, 1, sp.night ? '#4e4a6a' : '#d8c2b0');
    }
    R(g, wx - 2, wy - 8, 4, 8, '#8a5a3c');
    R(g, wx - 2, wy - 19, 4, 4, sp.night || sp.warm ? '#ffe688' : '#96d0ee');
    ellFill(g, wx, wy - 26, 6, 4, sp.night ? '#744860' : '#e07082');
    const hubX = wx, hubY = wy - 24;
    for (let i = 0; i < 4; i++) {
      const a = t * 0.7 + i * Math.PI / 2;
      const ux = Math.cos(a), uy = Math.sin(a), px = -uy, py = ux;
      g.beginPath();
      g.moveTo(hubX + ux * 4, hubY + uy * 4); g.lineTo(hubX + ux * 18, hubY + uy * 18);
      g.lineTo(hubX + ux * 18 + px * 4, hubY + uy * 18 + py * 4); g.lineTo(hubX + ux * 4 + px * 3, hubY + uy * 4 + py * 3);
      g.closePath();
      g.fillStyle = sp.night ? 'rgba(180,185,220,0.85)' : 'rgba(255,244,230,0.92)'; g.fill();
      g.strokeStyle = '#9c6440'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(hubX, hubY); g.lineTo(hubX + ux * 18, hubY + uy * 18); g.stroke();
    }
    ellFill(g, hubX, hubY, 2, 2, '#a8445a');
  }
  // 蜿蜒小径
  for (let y = hz - 2; y < H; y++) {
    const dep = Math.max(0, (y - hz) / (H - hz));
    const px = Math.round(W * 0.46 + Math.sin(dep * 3.6) * 26 * (1 - dep * 0.4));
    const ty = hillTop(px);
    if (y < ty + 2) continue;
    const pw = Math.round(2 + dep * 22);
    R(g, px - (pw >> 1), y, pw, 1, sp.night ? '#3c3a56' : sp.warm ? '#d6a47e' : '#e2c498');
  }

  // 立体纵深花海
  const bands = SObj.id === 'winter'
    ? [['#c8e4ff', '#ffffff'], ['#e4d4ff', '#fff0ff'], ['#ffbad2', '#ffffff'], ['#b2dcff', '#fff2c4']]
    : SObj.id === 'autumn'
      ? [['#ff9c54', '#fff0b8'], ['#e87498', '#ffd8e4'], ['#b88aff', '#f0e2ff'], ['#ffd654', '#ffffff']]
      : [['#b482f2', '#f0e2ff'], ['#ff7aa4', '#ffe4ee'], ['#78c2ff', '#eef8ff'], ['#ffd65a', '#ffffff'], ['#ff9cc0', '#fff4cc']];
  for (let k = 0; k < 580; k++) {
    const dep = Math.pow(U.hash2(k, 17), 1.25);
    const fx = U.hash2(k, 19) * W;
    const baseY = hillTop(Math.floor(fx)) + 3;
    const fy = baseY + dep * (H - baseY);
    const pathX = W * 0.46 + Math.sin(Math.max(0, (fy - hz) / (H - hz)) * 3.6) * 26 * (1 - dep * 0.4);
    if (Math.abs(fx - pathX) < 2 + dep * 11) continue;
    const sw = Math.sin(t * 2.1 + fx * 0.04 + fy * 0.025) * (0.8 + dep * 2.4);
    const bi = Math.abs(Math.floor(Math.sin(fx * 0.014 + fy * 0.018) * 2.5 + dep * 4.5)) % bands.length;
    const c1 = sp.night ? U.mix(bands[bi][0], '#222c52', 0.48) : sp.warm ? U.mix(bands[bi][0], '#ffbe90', 0.20) : bands[bi][0];
    const c2 = sp.night ? U.mix(bands[bi][1], '#485484', 0.40) : bands[bi][1];
    const rx = Math.round(fx + sw), ry = Math.round(fy);
    if (dep > 0.62) {
      R(g, rx, ry + 1, 1, 5, nearG);
      R(g, rx - 2, ry - 1, 5, 3, c1); R(g, rx - 1, ry - 2, 3, 5, c1); P(g, rx, ry, c2);
    } else if (dep > 0.28) {
      R(g, rx, ry + 1, 1, 3, nearG);
      R(g, rx - 1, ry - 1, 3, 2, c1); P(g, rx, ry - 1, c2);
    } else {
      R(g, rx, ry, 2, 1, c1);
    }
  }
  for (let k = 0; k < 28; k++) {
    const px = ((U.hash2(k, 41) * W + t * (14 + k % 8)) % W);
    const py = ((U.hash2(k, 42) * H + t * (7 + k % 5) + Math.sin(t * 2 + k) * 6) % H);
    if (sp.night) { if (Math.sin(t * 3 + k) > 0) R(g, Math.round(px), Math.round(py), 2, 2, '#fff8a8'); }
    else R(g, Math.round(px), Math.round(py), 2, 1, k % 2 ? '#ffd0e0' : '#fff0b8');
  }

  // 前景 Hi-Bit 双人花藤秋千
  const { fg, f, fw, fh, S } = Panorama.beginFg(W, H);
  for (let x = 0; x < fw; x += 4) {
    if (Math.abs(x - fw / 2) < 28) continue;
    const sw = Math.round(Math.sin(t * 2 + x * 0.15) * 1.4);
    const gh = 6 + Math.floor(U.hash2(x, 61) * 9);
    R(f, x + sw, fh - gh, 1, gh, nearG);
    if (U.hash2(x, 62) < 0.45) {
      const bc = bands[x % bands.length][0];
      const fc = sp.night ? U.mix(bc, '#222c52', 0.45) : bc;
      R(f, x + sw - 1, fh - gh - 2, 3, 2, fc); P(f, x + sw, fh - gh - 2, '#fff8f2');
    }
  }
  const bx = Math.round(fw / 2), swY = Math.round(Math.sin(t * 1.55) * 2.5), swX = Math.round(Math.sin(t * 0.78) * 2.5);
  const ropeL = bx - 19 + swX, ropeR = bx + 18 + swX, seatY = fh - 17 + swY;
  R(f, ropeL, 0, 2, seatY + 1, '#c9b08a'); R(f, ropeL, 0, 1, seatY + 1, '#f0dec0');
  R(f, ropeR, 0, 2, seatY + 1, '#c9b08a'); R(f, ropeR, 0, 1, seatY + 1, '#f0dec0');
  for (let y = 10; y < seatY - 10; y += 11) {
    const fl = y % 22 === 10 ? '#ff7aa4' : '#ffd666';
    R(f, ropeL - 1, y, 3, 2, '#4ea052'); P(f, ropeL, y, fl);
    R(f, ropeR, y + 4, 3, 2, '#4ea052'); P(f, ropeR + 1, y + 4, fl);
  }
  Panorama.drawSitters(f, sitters, bx + swX, seatY + 2, t);
  R(f, bx - 22 + swX, seatY - 1, 44, 6, OUT);
  R(f, bx - 21 + swX, seatY, 42, 4, '#c98c55'); R(f, bx - 21 + swX, seatY, 42, 1, '#f4cc94');
  R(f, bx - 16 + swX, seatY - 1, 13, 2, '#f4a6b8'); R(f, bx + 3 + swX, seatY - 1, 13, 2, '#a8d8f8');
  g.drawImage(fg, 0, 0, fw * S, fh * S);
};

// ------------------- 3. 星海观海全景（支持 'east'东海晨曦 / 'west'西海晚霞 / 'south'南面银河星海；低海平线 + 云海倒影 + 无椅旁刺眼路灯！） -------------------
Panorama.drawOcean = function (g, W, H, t, hour, seasonIdx, sitters, facing = 'south') {
  // 海平线下移至 59%，给广阔天穹与绚烂云霞留足黄金比例构图！
  const hz = Math.round(H * 0.59);
  const sp = Panorama.skySpec(hour, facing);
  if (!Panorama.oceanTop || Panorama.oceanTop.width !== W || Panorama.oceanTop.height !== hz) Panorama.oceanTop = U.canvas(W, hz);
  const top = Panorama.oceanTop, tg = top.ctx;

  // 1) 四段天穹 + 真实方位日月光束 + 立体云霞 + 海鸥
  const skyBody = Panorama.drawSkyBackdrop(tg, W, hz, t, hour, sp, facing);
  Panorama.drawCloudsAndBirds(tg, W, hz, t, sp, skyBody.bodyX, true);

  // 2) 各方位专属海岸远景（东海岬角与小渔船 / 西海落日群岛与白帆 / 南海远岸灯塔！）
  const islCol = sp.night ? '#172044' : sp.dusk ? '#644066' : sp.dawn ? '#685880' : '#547fa4';
  if (facing === 'south') {
    // 左侧远东岬角与红白小灯塔
    const lhX = Math.round(W * 0.14), lhBaseY = hz - 7;
    for (let x = 0; x < Math.round(W * 0.24); x++) {
      const p = x / (W * 0.24);
      const hh = Math.round((1 - p * p) * 11 + Math.sin(x * 0.16) * 1.5);
      R(tg, x, hz - hh, 1, hh, islCol);
    }
    for (let y = 0; y < 20; y++) {
      const hw = Math.round(2.4 + y * 0.08);
      const band = Math.floor(y / 5) % 2 === 0;
      R(tg, lhX - hw, lhBaseY - 20 + y, hw * 2, 1, sp.night ? (band ? '#7c364c' : '#8a94b4') : (band ? '#e85a6e' : '#fff6ee'));
    }
    R(tg, lhX - 3, lhBaseY - 24, 6, 4, sp.night || sp.warm ? '#fff4a8' : '#b8e4fa');
    R(tg, lhX - 3, lhBaseY - 26, 6, 2, '#d84c64');
    if (sp.night || sp.warm) {
      const beam = Math.sin(t * 0.85);
      tg.save(); tg.globalCompositeOperation = 'lighter';
      tg.fillStyle = `rgba(255,240,175,${(0.12 + Math.abs(beam) * 0.09).toFixed(3)})`;
      tg.beginPath(); tg.moveTo(lhX, lhBaseY - 22);
      tg.lineTo(lhX + beam * 105 - 12, lhBaseY - 32); tg.lineTo(lhX + beam * 105 + 12, lhBaseY - 12);
      tg.closePath(); tg.fill(); tg.restore();
    }
  } else if (facing === 'east') {
    // 东海晨曦海岬：右侧礁石小岛与海上孤岩
    for (let x = Math.round(W * 0.78); x < W; x++) {
      const p = (x - W * 0.78) / (W * 0.22);
      const hh = Math.round(Math.sin(Math.min(1, p * 1.3) * Math.PI * 0.5) * 13 + Math.sin(x * 0.18) * 1.5);
      R(tg, x, hz - hh, 1, hh, islCol);
    }
    // 远海双子礁石
    ellFill(tg, Math.round(W * 0.22), hz - 2, 14, 5, islCol);
    ellFill(tg, Math.round(W * 0.25), hz - 5, 6, 6, islCol);
  } else {
    // 西海晚霞海湾：左侧连绵远岛剪影映衬落日
    for (let x = 0; x < Math.round(W * 0.28); x++) {
      const p = x / (W * 0.28);
      const hh = Math.round(Math.pow(1 - p, 1.3) * 15 + Math.sin(x * 0.14) * 2);
      R(tg, x, hz - hh, 1, hh, islCol);
    }
    ellFill(tg, Math.round(W * 0.80), hz - 2, 18, 4, islCol);
  }
  // 远海漂浮小白帆船
  for (const [bx0, sp2] of [[0.30, 1.2], [0.68, -0.95]]) {
    const bx = Math.round(((W * bx0 + t * sp2) % (W + 40) + W + 40) % (W + 40) - 20);
    const by = hz - 1;
    R(tg, bx - 4, by - 1, 9, 2, sp.night ? '#364068' : '#6e4a3e');
    R(tg, bx, by - 8, 1, 7, '#a88878');
    for (let j = 0; j < 6; j++) R(tg, bx + 1, by - 7 + j, 1 + Math.floor(j * 0.65), 1, sp.night ? '#8a98be' : sp.warm ? '#ffe6d4' : '#ffffff');
  }
  g.drawImage(top, 0, 0);

  // 3) 真实天空与云霞水面倒影 + 纵深海色（大幅提升海面质感！）
  const seaTop = sp.night ? '#101a42' : sp.dusk ? '#683e6e' : sp.dawn ? '#645c92' : '#2672ba';
  const seaNear = sp.night ? '#1a3264' : sp.dusk ? '#4a3a6a' : sp.dawn ? '#447096' : '#44bcd8';
  for (let y = hz; y < H; y++) {
    const d = y - hz, dep = d / (H - hz);
    const src = hz - 1 - Math.floor(d * 1.35);
    if (src >= 0) {
      const off = Math.round(Math.sin(d * 0.55 + t * 2.4) * (1.2 + dep * 3.5));
      g.drawImage(top, 0, src, W, 1, off, y, W, 1);
      if (off > 0) g.drawImage(top, 0, src, 1, 1, 0, y, off, 1);
      else if (off < 0) g.drawImage(top, W - 1, src, 1, 1, W + off, y, -off, 1);
    } else {
      R(g, 0, y, W, 1, seaNear);
    }
  }
  // 叠一层半透明深海渐变，让云彩倒影自然融入海水！
  const seaTint = g.createLinearGradient(0, hz, 0, H);
  seaTint.addColorStop(0, seaTop + '9c');
  seaTint.addColorStop(0.55, seaTop + 'b4');
  seaTint.addColorStop(1, seaNear + 'cc');
  g.fillStyle = seaTint;
  g.fillRect(0, hz, W, H - hz);
  R(g, 0, hz, W, 1, sp.night ? '#6880b8' : sp.warm ? '#ffd8a4' : '#c8f2ff');

  // 水平海浪波纹
  for (let k = 0; k < 105; k++) {
    const dep = Math.pow(U.hash2(k, 101), 1.25);
    const y = hz + 2 + Math.floor(dep * (H - hz - 8));
    const spd = (3 + dep * 9) * (k % 2 ? 1 : -1);
    const x = Math.floor(((U.hash2(k, 102) * W + t * spd) % W + W) % W);
    const w = Math.round(3 + dep * 18);
    R(g, x, y, w, 1, sp.night ? 'rgba(170,205,255,0.24)' : sp.warm ? 'rgba(255,212,166,0.34)' : 'rgba(220,250,255,0.34)');
  }
  // 只有当太阳或月亮在当前视野中时，才绘制波光粼粼的碎金/碎银海路！
  if (skyBody.visible) {
    const glCol = skyBody.isMoon ? '235,244,255' : sp.dusk ? '255,204,128' : sp.dawn ? '255,228,160' : '255,252,228';
    for (let y = hz + 2; y < H - 8; y += 2) {
      const dep = (y - hz) / (H - hz);
      const spread = 12 + dep * 68;
      const count = 2 + Math.floor(dep * 4);
      for (let j = 0; j < count; j++) {
        const ph = Math.sin(t * 2.8 + y * 0.35 + j * 2.3);
        if (ph < -0.2) continue;
        const gx = Math.round(skyBody.bodyX + (U.hash2(y, j * 7) - 0.5) * spread + Math.sin(t * 2 + y * 0.2) * 3);
        const gw = Math.round((3 + dep * 14) * (0.5 + ph * 0.5));
        g.fillStyle = `rgba(${glCol},${(0.32 + (1 - dep * 0.32) * 0.48 * Math.max(0, ph)).toFixed(3)})`;
        g.fillRect(gx - (gw >> 1), y, gw, dep > 0.6 ? 2 : 1);
      }
    }
  }

  // 4) 前景 Hi-Bit 像素：纯净温润原木观海栈桥 + 柔白海浪 + 双人长椅
  const { fg, f, fw, fh, S } = Panorama.beginFg(W, H);
  const deckY = Math.round(fh * 0.84);

  for (let x = 0; x < fw; x += 6) {
    const fy = deckY - 3 + Math.round(Math.sin(t * 2.2 + x * 0.14) * 1.5);
    R(f, x, fy, 4, 1, sp.night ? 'rgba(180,215,250,0.42)' : 'rgba(255,255,255,0.68)');
  }
  R(f, 0, deckY - 1, fw, 1, OUT);
  for (let y = deckY; y < fh; y += 4) {
    const baseC = sp.night ? '#3c3042' : sp.warm ? '#946248' : '#c98c55';
    const hiC = sp.night ? '#52445a' : sp.warm ? '#be8260' : '#e6b880';
    const seamC = sp.night ? '#281e30' : '#7a4a2b';
    R(f, 0, y, fw, 3, baseC);
    R(f, 0, y, fw, 1, hiC);
    R(f, 0, y + 3, fw, 1, seamC);
    // 细腻木板拼接缝与木纹高光，增加原木质感
    for (let x = ((y * 7) % 26) + 8; x < fw; x += 26) {
      R(f, x, y, 1, 3, seamC);
      P(f, x + 1, y + 1, hiC);
    }
  }
  // 极简低矮原木护栏桩（仅贴边点缀，无光源不破坏氛围！）
  for (const side of [0, 1]) {
    const px = side ? fw - 12 : 10;
    R(f, px - 2, deckY - 10, 4, 12, sp.night ? '#362a3e' : '#7a4a2b');
    R(f, px - 2, deckY - 10, 1, 12, sp.night ? '#4e4058' : '#b87a4a');
    R(f, side ? px + 2 : 0, deckY - 6, side ? fw - px - 2 : px - 2, 2, sp.night ? '#40344a' : '#a86b3d');
  }
  const bx = Math.round(fw / 2), by = fh - 3;
  Panorama.drawSitters(f, sitters, bx, by - 9, t);
  const bw = 44;
  R(f, bx - (bw >> 1) - 1, by - 16, bw + 2, 16, OUT);
  R(f, bx - (bw >> 1), by - 15, bw, 4, sp.night ? '#544252' : '#d2965e');
  R(f, bx - (bw >> 1), by - 15, bw, 1, sp.night ? '#725e6e' : '#f4cc94');
  R(f, bx - (bw >> 1), by - 10, bw, 4, sp.night ? '#443444' : '#b87a46');
  R(f, bx - (bw >> 1) + 3, by - 6, 3, 6, '#5c3824'); R(f, bx + (bw >> 1) - 6, by - 6, 3, 6, '#5c3824');
  g.drawImage(fg, 0, 0, fw * S, fh * S);
};
