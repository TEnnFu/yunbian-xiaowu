'use strict';
// =====================================================
//  自然生态与宏大天象系统（Ecology）
//  - 宏观天象：巨幅飘动云影 / 晨昏丁达尔光柱 / 谷间微风丝带 / 高空远鸟与地面影 / 夜晚海岸蓝眼泪
//  - 七大群落野生生态：草地惊飞小鸟 / 星湖野鸭一家 / 澄澈游鱼与跃水 / 花海野兔与林间松鼠 /
//                      采蜜蜜蜂与水岸蜻蜓 / 沙滩横行小螃蟹 / 海岸盘旋海鸥 / 湖畔跳水小青蛙
// =====================================================
const Ecology = {
  clouds: [],
  birds: [],       // 草地/林间可惊飞鸣禽
  skyFlocks: [],   // 高空巡航飞鸟群（营造广阔天空尺度感）
  ducks: [],       // 星湖野鸭一家
  fish: [],        // 水中可见游鱼 & 偶发跃水
  bunnies: [],     // 花海与西林野生小兔
  squirrels: [],   // 林间红松鼠
  insects: [],     // 采蜜小蜜蜂 & 河湖蜻蜓
  crabs: [],       // 黄金沙滩小螃蟹
  gulls: [],       // 南部海滨盘旋海鸥
  frogs: [],       // 湖岸芦苇小青蛙
  gusts: [],       // 谷间风带
  splashes: [],    // 游鱼跃水/青蛙跳水/鸭子游动涟漪
  ripples: [],
  gustTimer: 3,
  flockTimer: 4,
  ready: false,

  init(m) {
    if (!m || m.name !== 'outdoor') return;
    this.clouds = [];
    this.birds = [];
    this.skyFlocks = [];
    this.ducks = [];
    this.fish = [];
    this.bunnies = [];
    this.squirrels = [];
    this.insects = [];
    this.crabs = [];
    this.gulls = [];
    this.frogs = [];
    this.gusts = [];
    this.splashes = [];
    this.ripples = [];
    const rnd = U.rng(20260520);
    const PW = m.pw, PH = m.ph;

    // 1) 巨幅流动云影（跨越大半个小镇缓缓斜向掠过草地、屋顶、花海与海面！）
    for (let i = 0; i < 8; i++) {
      this.clouds.push({
        x: rnd() * (PW + 360) - 180,
        y: rnd() * (PH + 240) - 120,
        rx: 95 + rnd() * 115,
        ry: 42 + rnd() * 48,
        vx: 9 + rnd() * 6,
        vy: 3.2 + rnd() * 2.5,
        blobs: [
          [0, 0, 1.0, 1.0],
          [-0.52, 0.14, 0.62, 0.68],
          [0.54, 0.12, 0.66, 0.64],
          [0.12, -0.34, 0.56, 0.58],
        ],
      });
    }

    // 2) 草地与田边鸣禽群（14 只：蓝知更鸟 / 红胸雀 / 金丝雀 / 暖棕麻雀）
    const birdCols = [
      ['#5fa4e6', '#d8f0ff', '#2e4e7a'], // 蓝鸟
      ['#d66a58', '#fff0e0', '#7a342c'], // 红胸雀
      ['#e8ba54', '#fff8d4', '#8e6624'], // 金丝雀
      ['#b0825e', '#f2e4d4', '#664834'], // 小麻雀
    ];
    const birdSpots = [
      [350, 290], [490, 345], [580, 310], [640, 440], [310, 520],
      [180, 620], [260, 740], [520, 660], [880, 560], [1020, 460],
      [1260, 360], [1340, 500], [680, 880], [980, 940],
    ];
    birdSpots.forEach(([bx, by], i) => {
      this.birds.push({
        x: bx, y: by, hx: bx, hy: by, z: 0,
        vx: 0, vy: 0, vz: 0,
        dir: rnd() < 0.5 ? -1 : 1,
        state: 'hop', // hop | peck | fly
        t: rnd() * 3,
        flap: rnd() * 6,
        pal: birdCols[i % birdCols.length],
      });
    });

    // 3) 星湖野鸭一家（鸭妈妈 + 3 只金黄小鸭排队戏水）
    const duckCenter = { x: 1202, y: 762 };
    for (let i = 0; i < 4; i++) {
      this.ducks.push({
        mama: i === 0,
        idx: i,
        x: duckCenter.x - i * 11,
        y: duckCenter.y + i * 2,
        ang: rnd() * Math.PI * 2,
        dir: 1,
        tx: duckCenter.x + 35,
        ty: duckCenter.y + 15,
        diveT: 0,
        bob: rnd() * 6,
        ripT: 0,
      });
    }

    // 4) 澄澈河流、瀑布潭、星湖与近海游鱼（16 条：含偶发跃水银鱼！）
    const fishZones = [
      { cx: m.fallX, cy: 146, rx: 24, ry: 12, count: 3, col: '#2c6882' },       // 瀑布潭
      { cx: 1185, cy: 760, rx: 105, ry: 72, count: 7, col: '#255a78' },         // 星湖
      { cx: 600, cy: 1385, rx: 220, ry: 32, count: 3, col: '#1c4f7a' },         // 南海西段
      { cx: 1030, cy: 1385, rx: 200, ry: 32, count: 3, col: '#1c4f7a' },        // 南海东段
    ];
    for (const z of fishZones) {
      for (let i = 0; i < z.count; i++) {
        const a = rnd() * Math.PI * 2;
        const r = Math.sqrt(rnd()) * 0.78;
        const fx = z.cx + Math.cos(a) * z.rx * r;
        const fy = z.cy + Math.sin(a) * z.ry * r;
        this.fish.push({
          x: fx, y: fy, zone: z,
          ang: rnd() * Math.PI * 2,
          spd: 8 + rnd() * 8,
          len: 5 + Math.floor(rnd() * 4),
          ph: rnd() * 6,
          jumpT: 0, jumpH: 0,
          nextJump: 3 + rnd() * 14,
          col: z.col,
          silver: rnd() < 0.45,
        });
      }
    }

    // 5) 花海与西林野生小兔（6 只：白色 / 奶油棕）
    const bunnySpots = [[145, 565], [270, 580], [160, 745], [310, 795], [150, 930], [580, 770]];
    bunnySpots.forEach(([x, y], i) => {
      this.bunnies.push({
        x, y, hx: x, hy: y, vx: 0, vy: 0, z: 0,
        dir: rnd() < 0.5 ? -1 : 1,
        state: 'graze', t: 1 + rnd() * 3, hop: 0,
        white: i % 2 === 0,
      });
    });

    // 6) 林间红松鼠（5 只：靠近树林边缘采松果，受惊轻快窜走）
    const sqSpots = [[1240, 290], [1370, 410], [875, 225], [340, 240], [1085, 930]];
    sqSpots.forEach(([x, y]) => {
      this.squirrels.push({
        x, y, hx: x, hy: y, vx: 0, vy: 0,
        dir: rnd() < 0.5 ? -1 : 1,
        state: 'idle', t: 1 + rnd() * 2.5, anim: 0,
      });
    });

    // 7) 采蜜小蜜蜂（花海/农田 8 只）& 水岸灵动蜻蜓（河湖 6 只）
    for (let i = 0; i < 8; i++) {
      const fx = i < 6 ? (95 + rnd() * 270) : (360 + rnd() * 150);
      const fy = i < 6 ? (430 + rnd() * 480) : (370 + rnd() * 130);
      this.insects.push({
        kind: 'bee', x: fx, y: fy, tx: fx, ty: fy,
        hx: fx, hy: fy, t: rnd() * 2, ph: rnd() * 6,
      });
    }
    const dfSpots = [[1135, 260], [1160, 480], [1110, 720], [1290, 790], [1190, 880], [1150, 170]];
    dfSpots.forEach(([x, y], i) => {
      this.insects.push({
        kind: 'dragonfly', x, y, tx: x, ty: y, hx: x, hy: y,
        t: rnd() * 2, ph: rnd() * 6,
        col: i % 2 === 0 ? '#5ce0ff' : '#80f4b8',
      });
    });

    // 8) 黄金沙滩小螃蟹（7 只：横向疾走，人靠近会快步躲闪）
    const crabXs = [170, 410, 560, 680, 870, 1020, 1170];
    crabXs.forEach(cx => {
      const cy = m.coastY(cx) - 18 - rnd() * 18;
      this.crabs.push({
        x: cx, y: cy, hx: cx, hy: cy,
        vx: 0, dir: rnd() < 0.5 ? -1 : 1,
        state: 'idle', t: 1 + rnd() * 3, anim: 0,
      });
    });

    // 9) 南部海滨盘旋海鸥（6 只：高飞滑翔 + 地面移动倒影！）
    for (let i = 0; i < 6; i++) {
      const gx = 200 + i * 215 + (rnd() - 0.5) * 60;
      const gy = 1310 + (rnd() - 0.5) * 140;
      this.gulls.push({
        cx: gx, cy: gy, x: gx, y: gy,
        rx: 55 + rnd() * 65, ry: 24 + rnd() * 26,
        ang: rnd() * Math.PI * 2,
        spd: (0.28 + rnd() * 0.22) * (i % 2 ? 1 : -1),
        alt: 24 + rnd() * 18,
        flap: rnd() * 6,
      });
    }

    // 10) 星湖岸边小青蛙（4 只：靠近时弧线跳入湖面激起水圈！）
    const frogSpots = [[1082, 765], [1145, 895], [1295, 885], [1345, 745]];
    frogSpots.forEach(([x, y]) => {
      this.frogs.push({
        x, y, hx: x, hy: y, vx: 0, vy: 0, z: 0, vz: 0,
        state: 'sit', t: rnd() * 3, hiddenT: 0, dir: x < 1200 ? 1 : -1,
      });
    });

    this.ready = true;
  },

  spawnSkyFlock(m) {
    const fromLeft = Math.random() < 0.55;
    const baseY = 180 + Math.random() * 980;
    const n = 4 + Math.floor(Math.random() * 4);
    const vx = (fromLeft ? 1 : -1) * (34 + Math.random() * 14);
    const vy = -4 + Math.random() * 8;
    const flock = {
      x: fromLeft ? -40 : m.pw + 40,
      y: baseY, vx, vy,
      alt: 36 + Math.random() * 16,
      members: [],
      t: 0,
    };
    for (let i = 0; i < n; i++) {
      const side = i === 0 ? 0 : (i % 2 ? 1 : -1);
      const rank = Math.ceil(i / 2);
      flock.members.push({
        ox: -Math.sign(vx) * rank * (9 + Math.random() * 3),
        oy: side * rank * (7 + Math.random() * 3),
        ph: Math.random() * 6,
      });
    }
    this.skyFlocks.push(flock);
  },

  update(m, dt, player, hour, seasonId, weather, t) {
    if (!m || m.name !== 'outdoor') return;
    if (!this.ready) this.init(m);
    const PW = m.pw, PH = m.ph;
    const night = hour >= 19.6 || hour < 5.3;
    const winter = seasonId === 'winter';
    const rain = weather === 'rain';
    const px = player.x, py = player.y;

    // 1) 巨幅云影慢移
    for (const c of this.clouds) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.x - c.rx > PW + 180) c.x = -c.rx - 140;
      if (c.y - c.ry > PH + 160) c.y = -c.ry - 120;
    }

    // 2) 高空 V 字雁群/飞鸟周期掠过山谷
    this.flockTimer -= dt;
    if (!night && !rain && this.flockTimer <= 0 && this.skyFlocks.length < 2) {
      this.spawnSkyFlock(m);
      this.flockTimer = 11 + Math.random() * 12;
    }
    for (const fl of this.skyFlocks) {
      fl.x += fl.vx * dt;
      fl.y += fl.vy * dt;
      fl.t += dt;
    }
    this.skyFlocks = this.skyFlocks.filter(fl => fl.x > -120 && fl.x < PW + 120 && fl.y > -80 && fl.y < PH + 80);

    // 3) 谷间阵风丝带（轻拂大地，营造空间流动感）
    this.gustTimer -= dt;
    if (this.gustTimer <= 0 && this.gusts.length < 4) {
      this.gustTimer = 3.2 + Math.random() * 4.5;
      const vx0 = Game.camX - (Game.W / Game.zoom) * 0.6;
      const vy0 = Game.camY - (Game.H / Game.zoom) * 0.55;
      const vw = Game.W / Game.zoom, vh = Game.H / Game.zoom;
      this.gusts.push({
        x: vx0 - 20 + Math.random() * vw * 0.4,
        y: vy0 + Math.random() * vh,
        vx: 46 + Math.random() * 28,
        vy: 5 + Math.random() * 8,
        life: 1.5 + Math.random() * 0.9,
        max: 2.2,
        len: 22 + Math.random() * 24,
        ph: Math.random() * 6,
      });
    }
    for (const gu of this.gusts) {
      gu.x += gu.vx * dt;
      gu.y += gu.vy * dt + Math.sin(t * 5 + gu.ph) * 8 * dt;
      gu.life -= dt;
    }
    this.gusts = this.gusts.filter(g => g.life > 0);

    // 4) 草地鸣禽群（人走近即惊飞振翅，随后在其他草坪轻巧降落！）
    if (!night && !rain) {
      for (const b of this.birds) {
        b.t -= dt;
        const dist = Math.hypot(b.x - px, b.y - py);
        if (b.state !== 'fly' && dist < 42) {
          b.state = 'fly';
          const away = Math.atan2(b.y - py, b.x - px) + (Math.random() - 0.5) * 0.8;
          const sp = 56 + Math.random() * 22;
          b.vx = Math.cos(away) * sp;
          b.vy = Math.sin(away) * sp;
          b.vz = 28 + Math.random() * 10;
          b.dir = b.vx < 0 ? -1 : 1;
          b.t = 2.6 + Math.random() * 2.2;
          if (Math.hypot(b.x - px, b.y - py) < 55 && Math.random() < 0.45) SFX.play('flutter');
        }
        if (b.state === 'fly') {
          b.flap += dt * 18;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.z += b.vz * dt;
          if (b.z > 32) b.vz = Math.max(-10, b.vz - 28 * dt);
          else if (b.t < 0.8) b.vz = -b.z * 2.2;
          if (b.t <= 0 || (b.t < 0.5 && b.z <= 1)) {
            b.z = 0; b.vz = 0; b.vx = 0; b.vy = 0;
            // 若飞到水面/边界，温和滑回栖息区附近
            if (b.x < 40 || b.x > PW - 40 || b.y < 140 || b.y > m.coastY(b.x) - 55 || m.isWaterPx(b.x, b.y)) {
              b.x = b.hx + (Math.random() - 0.5) * 60;
              b.y = b.hy + (Math.random() - 0.5) * 60;
            }
            b.state = 'hop'; b.t = 1 + Math.random() * 2.5;
          }
        } else if (b.t <= 0) {
          b.state = Math.random() < 0.55 ? 'peck' : 'hop';
          b.t = 0.7 + Math.random() * 1.8;
          if (b.state === 'hop') {
            const ang = Math.atan2(b.hy - b.y, b.hx - b.x) + (Math.random() - 0.5) * 2.4;
            const nx = b.x + Math.cos(ang) * 10, ny = b.y + Math.sin(ang) * 8;
            if (!World.isSolid(m, nx, ny) && !m.isWaterPx(nx, ny)) {
              b.x = nx; b.y = ny; b.dir = Math.cos(ang) < 0 ? -1 : 1;
            }
          }
        }
      }
    }

    // 5) 星湖野鸭一家（鸭妈妈优雅巡游，3 只小黄鸭紧跟排成一列！）
    if (!winter) {
      const mama = this.ducks[0];
      if (mama) {
        const dx = mama.tx - mama.x, dy = mama.ty - mama.y, d = Math.hypot(dx, dy);
        if (d < 8 || Math.random() < dt * 0.14) {
          const a = Math.random() * Math.PI * 2;
          const r = 24 + Math.random() * 68;
          mama.tx = 1205 + Math.cos(a) * r;
          mama.ty = 762 + Math.sin(a) * r * 0.68;
        } else {
          const sp = 14 * dt;
          mama.x += (dx / d) * sp;
          mama.y += (dy / d) * sp;
          mama.dir = dx < 0 ? -1 : 1;
        }
        mama.bob += dt * 3;
        mama.ripT -= dt;
        if (mama.ripT <= 0) {
          mama.ripT = 0.52;
          this.ripples.push({ x: mama.x - mama.dir * 4, y: mama.y + 1, r: 2, maxR: 9, life: 0.9, max: 0.9 });
        }
        if (mama.diveT > 0) mama.diveT -= dt;
        else if (Math.random() < dt * 0.08) mama.diveT = 1.1;

        for (let i = 1; i < this.ducks.length; i++) {
          const dk = this.ducks[i], prev = this.ducks[i - 1];
          const ddx = prev.x - dk.x, ddy = prev.y - dk.y, dd = Math.hypot(ddx, ddy);
          if (dd > 10) {
            const sp = Math.min(dd - 9, 17 * dt);
            dk.x += (ddx / dd) * sp;
            dk.y += (ddy / dd) * sp;
            dk.dir = ddx < 0 ? -1 : 1;
          }
          dk.bob += dt * 3.6;
        }
      }
    }

    // 6) 水中游鱼 & 偶发银鱼跃水
    for (const f of this.fish) {
      f.ph += dt * 6;
      if (f.jumpT > 0) {
        f.jumpT -= dt;
        const p = 1 - Math.max(0, f.jumpT) / 0.55;
        f.jumpH = Math.sin(p * Math.PI) * 11;
        f.x += Math.cos(f.ang) * 18 * dt;
        if (f.jumpT <= 0) {
          f.jumpH = 0;
          this.ripples.push({ x: f.x, y: f.y, r: 2, maxR: 13, life: 0.85, max: 0.85 });
          if (Math.hypot(f.x - px, f.y - py) < 160) SFX.play('plop');
        }
        continue;
      }
      f.nextJump -= dt;
      if (f.nextJump <= 0 && !winter) {
        f.nextJump = 7 + Math.random() * 18;
        if (Math.hypot(f.x - Game.camX, f.y - Game.camY) < 280) {
          f.jumpT = 0.55;
          this.ripples.push({ x: f.x, y: f.y, r: 1.5, maxR: 10, life: 0.7, max: 0.7 });
        }
      }
      // 柔和曲线游动（约束在所属水域椭圆内）
      f.ang += (Math.sin(t * 0.7 + f.ph * 0.2) * 0.55) * dt;
      const nx = f.x + Math.cos(f.ang) * f.spd * dt;
      const ny = f.y + Math.sin(f.ang) * f.spd * dt;
      const rx = (nx - f.zone.cx) / f.zone.rx, ry = (ny - f.zone.cy) / f.zone.ry;
      if (rx * rx + ry * ry > 0.85 || !m.isWaterPx(nx, ny)) {
        f.ang = Math.atan2(f.zone.cy - f.y, f.zone.cx - f.x) + (Math.random() - 0.5) * 0.6;
      } else {
        f.x = nx; f.y = ny;
      }
    }

    // 7) 花海野生小兔（遇人欢快蹦跳躲开）
    if (!night) {
      for (const b of this.bunnies) {
        b.t -= dt;
        const d = Math.hypot(b.x - px, b.y - py);
        if (d < 48 && b.state !== 'flee') {
          b.state = 'flee';
          const ang = Math.atan2(b.y - py, b.x - px) + (Math.random() - 0.5) * 0.5;
          b.vx = Math.cos(ang) * 44; b.vy = Math.sin(ang) * 44;
          b.dir = b.vx < 0 ? -1 : 1; b.t = 1.2;
        }
        if (b.state === 'flee' || b.state === 'hop') {
          b.hop += dt * (b.state === 'flee' ? 14 : 8);
          b.z = Math.abs(Math.sin(b.hop)) * (b.state === 'flee' ? 4.5 : 2.5);
          const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
          if (!World.isSolid(m, nx, ny) && !m.isWaterPx(nx, ny) && ny < m.coastY(nx) - 60) {
            b.x = nx; b.y = ny;
          } else {
            b.vx = -b.vx * 0.6; b.vy = -b.vy * 0.6;
          }
          if (b.t <= 0) { b.state = 'graze'; b.z = 0; b.vx = 0; b.vy = 0; b.t = 1.6 + Math.random() * 2.8; }
        } else if (b.t <= 0) {
          b.state = 'hop';
          const ang = Math.atan2(b.hy - b.y, b.hx - b.x) + (Math.random() - 0.5) * 2.2;
          b.vx = Math.cos(ang) * 18; b.vy = Math.sin(ang) * 18;
          b.dir = b.vx < 0 ? -1 : 1; b.t = 0.8 + Math.random() * 0.8;
        }
      }
    }

    // 8) 林间红松鼠
    if (!night && !rain) {
      for (const s of this.squirrels) {
        s.t -= dt;
        const d = Math.hypot(s.x - px, s.y - py);
        if (d < 46 && s.state !== 'dash') {
          s.state = 'dash';
          const ang = Math.atan2(s.y - py, s.x - px) + (Math.random() - 0.5) * 0.7;
          s.vx = Math.cos(ang) * 52; s.vy = Math.sin(ang) * 52;
          s.dir = s.vx < 0 ? -1 : 1; s.t = 0.9;
        }
        if (s.state === 'dash' || s.state === 'scurry') {
          s.anim += dt * 14;
          const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt;
          if (!World.isSolid(m, nx, ny) && !m.isWaterPx(nx, ny)) { s.x = nx; s.y = ny; }
          if (s.t <= 0) { s.state = 'idle'; s.vx = 0; s.vy = 0; s.t = 1.2 + Math.random() * 2.5; }
        } else if (s.t <= 0) {
          s.state = 'scurry';
          const ang = Math.atan2(s.hy - s.y, s.hx - s.x) + (Math.random() - 0.5) * 2.0;
          s.vx = Math.cos(ang) * 24; s.vy = Math.sin(ang) * 24;
          s.dir = s.vx < 0 ? -1 : 1; s.t = 0.7 + Math.random() * 0.7;
        }
      }
    }

    // 9) 采蜜蜜蜂 & 水岸蜻蜓
    if (!night && !rain && !winter) {
      for (const ins of this.insects) {
        ins.t -= dt;
        if (ins.t <= 0) {
          const rad = ins.kind === 'bee' ? 42 : 64;
          ins.tx = ins.hx + (Math.random() - 0.5) * rad * 2;
          ins.ty = ins.hy + (Math.random() - 0.5) * rad * 2;
          ins.t = ins.kind === 'bee' ? (1.4 + Math.random() * 2.2) : (0.9 + Math.random() * 1.8);
        }
        const sp = ins.kind === 'bee' ? 1.8 : 3.4;
        ins.x += (ins.tx - ins.x) * Math.min(1, dt * sp) + Math.sin(t * 7 + ins.ph) * 5 * dt;
        ins.y += (ins.ty - ins.y) * Math.min(1, dt * sp) + Math.cos(t * 9 + ins.ph) * 4 * dt;
      }
    }

    // 10) 黄金沙滩小螃蟹
    if (!winter) {
      for (const c of this.crabs) {
        c.t -= dt;
        const d = Math.hypot(c.x - px, c.y - py);
        if (d < 40 && c.state !== 'scuttle') {
          c.state = 'scuttle';
          c.dir = c.x < px ? -1 : 1;
          c.vx = c.dir * 38;
          c.t = 0.85;
        }
        if (c.state === 'scuttle' || c.state === 'walk') {
          c.anim += dt * 16;
          const nx = U.clamp(c.x + c.vx * dt, 30, PW - 30);
          const cy = m.coastY(nx);
          if (!m.isWaterPx(nx, c.y) && c.y < cy - 5 && c.y > cy - 42 && !World.isSolid(m, nx, c.y)) {
            c.x = nx;
          } else {
            c.vx = -c.vx; c.dir = -c.dir;
          }
          if (c.t <= 0) { c.state = 'idle'; c.vx = 0; c.t = 1.2 + Math.random() * 2.4; }
        } else if (c.t <= 0) {
          c.state = 'walk';
          c.dir = Math.abs(c.x - c.hx) > 50 ? Math.sign(c.hx - c.x) : (Math.random() < 0.5 ? -1 : 1);
          c.vx = c.dir * 16;
          c.t = 0.8 + Math.random() * 1.2;
        }
      }
    }

    // 11) 南部海滨盘旋海鸥
    if (!night && !rain) {
      for (const g2 of this.gulls) {
        g2.ang += g2.spd * dt;
        g2.flap += dt * 5.2;
        g2.x = g2.cx + Math.cos(g2.ang) * g2.rx;
        g2.y = g2.cy + Math.sin(g2.ang) * g2.ry;
      }
    }

    // 12) 湖岸小青蛙（人靠近即弧线跳进湖里激起涟漪！）
    if (!winter && !night) {
      for (const fr of this.frogs) {
        if (fr.hiddenT > 0) {
          fr.hiddenT -= dt;
          if (fr.hiddenT <= 0 && Math.hypot(fr.hx - px, fr.hy - py) > 75) {
            fr.x = fr.hx; fr.y = fr.hy; fr.z = 0; fr.state = 'sit';
          }
          continue;
        }
        if (fr.state === 'sit') {
          if (Math.hypot(fr.x - px, fr.y - py) < 38) {
            fr.state = 'jump';
            const ang = Math.atan2(760 - fr.y, 1205 - fr.x);
            fr.vx = Math.cos(ang) * 42; fr.vy = Math.sin(ang) * 42;
            fr.vz = 48; fr.dir = fr.vx < 0 ? -1 : 1;
          }
        } else if (fr.state === 'jump') {
          fr.x += fr.vx * dt; fr.y += fr.vy * dt;
          fr.z += fr.vz * dt; fr.vz -= 150 * dt;
          if (fr.z <= 0) {
            fr.z = 0;
            this.ripples.push({ x: fr.x, y: fr.y, r: 1.5, maxR: 12, life: 0.75, max: 0.75 });
            if (Math.hypot(fr.x - px, fr.y - py) < 120) SFX.play('plop');
            fr.hiddenT = 9 + Math.random() * 8;
            fr.state = 'sit';
          }
        }
      }
    }

    // 13) 水面涟漪更新
    for (const r of this.ripples) {
      r.life -= dt;
      r.r = r.maxR * (1 - r.life / r.max);
    }
    this.ripples = this.ripples.filter(r => r.life > 0);
  },

  // ---------- 1) 水面层：游鱼剪影 / 水波涟漪 / 夜晚星海蓝眼泪 ----------
  drawWaterLayer(g, m, vx0, vy0, vw, vh, t, hour, seasonId) {
    if (!this.ready) return;
    const inV = (x, y, pad = 32) => x > vx0 - pad && x < vx0 + vw + pad && y > vy0 - pad && y < vy0 + vh + pad;

    // 游鱼剪影 & 跃水银鱼
    for (const f of this.fish) {
      if (!inV(f.x, f.y, 24)) continue;
      const tail = Math.sin(f.ph) * 1.3;
      const ux = Math.cos(f.ang), uy = Math.sin(f.ang);
      const px2 = -uy, py2 = ux;
      if (f.jumpT > 0) {
        // 跃出水面的亮银小鱼！
        const jx = Math.round(f.x), jy = Math.round(f.y - f.jumpH);
        ellFill(g, jx, jy, 3.2, 1.8, f.silver ? '#e6f6ff' : '#ffd890');
        P(g, jx + Math.round(ux * 2), jy, '#ffffff');
      } else {
        g.save();
        g.globalAlpha = 0.42;
        const bx = f.x, by = f.y;
        ellFill(g, bx, by, f.len * 0.48, 1.5, f.col);
        R(g, Math.round(bx - ux * (f.len * 0.55) + px2 * tail), Math.round(by - uy * (f.len * 0.55) + py2 * tail), 2, 2, f.col);
        g.restore();
      }
    }

    // 鸭子 / 鱼 / 青蛙激起的水波涟漪
    for (const r of this.ripples) {
      if (!inV(r.x, r.y, 20)) continue;
      const a = Math.max(0, r.life / r.max) * 0.62;
      g.strokeStyle = `rgba(235,252,255,${a.toFixed(3)})`;
      g.lineWidth = 0.7;
      g.beginPath();
      g.ellipse(r.x, r.y, r.r, r.r * 0.46, 0, 0, Math.PI * 2);
      g.stroke();
    }

    // 远海慢行小白帆船（拉出南面大海的辽阔纵深感！）
    if (vy0 + vh > 1430) {
      const boats = [[0.22, 4.2, 1495], [0.58, -3.5, 1512], [0.84, 3.1, 1486]];
      for (const [u, sp, by] of boats) {
        const bx = Math.round(((m.pw * u + t * sp) % (m.pw + 60) + m.pw + 60) % (m.pw + 60) - 30);
        if (!inV(bx, by, 24)) continue;
        const dir = sp >= 0 ? 1 : -1;
        g.save();
        g.globalAlpha = 0.85;
        R(g, bx - 4, by, 9, 2, '#6b4738');
        R(g, bx, by - 7, 1, 7, '#a88878');
        for (let j = 0; j < 6; j++) R(g, dir > 0 ? bx + 1 : bx - 1 - Math.floor(j * 0.65), by - 6 + j, 1 + Math.floor(j * 0.65), 1, '#fffaf2');
        // 船尾柔白微浪
        R(g, bx - dir * 8, by + 1, 5, 1, 'rgba(235,252,255,0.55)');
        g.restore();
      }
    }
  },

  // ---------- 2) 地面深度排序生态（收集进 Game.renderWorld 的 y 排序列表！） ----------
  collectDepthObjects(list, vx0, vy0, vw, vh, hour, seasonId, weather) {
    if (!this.ready) return;
    const night = hour >= 19.6 || hour < 5.3;
    const winter = seasonId === 'winter';
    const rain = weather === 'rain';
    const inV = (x, y, pad = 28) => x > vx0 - pad && x < vx0 + vw + pad && y > vy0 - pad && y < vy0 + vh + pad;

    if (!winter) {
      for (const dk of this.ducks) if (inV(dk.x, dk.y)) list.push({ type: 'eco', kind: 'duck', e: dk, x: dk.x, y: dk.y });
      for (const c of this.crabs) if (inV(c.x, c.y)) list.push({ type: 'eco', kind: 'crab', e: c, x: c.x, y: c.y });
    }
    if (!night) {
      for (const b of this.bunnies) if (inV(b.x, b.y)) list.push({ type: 'eco', kind: 'bunny', e: b, x: b.x, y: b.y });
      if (!rain) {
        for (const b of this.birds) if (b.z < 12 && inV(b.x, b.y)) list.push({ type: 'eco', kind: 'bird', e: b, x: b.x, y: b.y });
        for (const s of this.squirrels) if (inV(s.x, s.y)) list.push({ type: 'eco', kind: 'squirrel', e: s, x: s.x, y: s.y });
      }
      if (!winter) {
        for (const fr of this.frogs) if (fr.hiddenT <= 0 && inV(fr.x, fr.y)) list.push({ type: 'eco', kind: 'frog', e: fr, x: fr.x, y: fr.y });
      }
    }
  },

  drawCreature(g, kind, e, t) {
    const x = Math.round(e.x), y = Math.round(e.y);
    if (kind === 'duck') {
      const bob = Math.round(Math.sin(e.bob) * 0.6);
      const d = e.dir;
      if (e.mama) {
        // 温柔白羽绿颈鸭妈妈
        R(g, x - 4, y - 3 + bob, 9, 4, OUT);
        R(g, x - 3, y - 2 + bob, 7, 2, '#f8f4ec');
        R(g, x - 2, y - 1 + bob, 5, 1, '#ded6cc');
        if (e.diveT <= 0) {
          R(g, x + d * 2 - 1, y - 6 + bob, 4, 4, OUT);
          R(g, x + d * 2, y - 5 + bob, 2, 3, '#3c8a5e');
          P(g, x + d * 4, y - 4 + bob, '#f2a43c'); // 小橘嘴
          P(g, x + d * 2 + (d > 0 ? 1 : 0), y - 5 + bob, '#ffffff');
        }
      } else {
        // 毛茸茸金黄小鸭子
        R(g, x - 2, y - 2 + bob, 5, 3, OUT);
        R(g, x - 1, y - 2 + bob, 3, 2, '#ffe066');
        P(g, x + d * 2, y - 2 + bob, '#ff9838');
      }
    } else if (kind === 'bunny') {
      const z = Math.round(e.z), d = e.dir;
      ellFill(g, x, y, 4, 1.6, 'rgba(40,30,70,0.22)');
      const c1 = e.white ? '#fff8f4' : '#d8b08a', c2 = e.white ? '#e4d4dc' : '#b48864';
      R(g, x - 3, y - 5 - z, 7, 5, OUT);
      R(g, x - 2, y - 4 - z, 5, 3, c1);
      P(g, x - d * 3, y - 3 - z, '#ffffff'); // 绒球尾巴
      R(g, x + d * 1 - 1, y - 8 - z, 3, 4, OUT);
      R(g, x + d * 1, y - 7 - z, 1, 3, c1);
      P(g, x + d * 2, y - 4 - z, OUT); // 小黑眼
      P(g, x, y - 2 - z, c2);
    } else if (kind === 'squirrel') {
      const d = e.dir, hop = e.state !== 'idle' ? Math.round(Math.abs(Math.sin(e.anim)) * 1.5) : 0;
      ellFill(g, x, y, 3.5, 1.4, 'rgba(40,30,70,0.2)');
      // 大蓬松尾巴
      R(g, x - d * 4 - 1, y - 7 - hop, 4, 5, OUT);
      R(g, x - d * 4, y - 6 - hop, 2, 3, '#c86c3c');
      P(g, x - d * 4, y - 6 - hop, '#eb9660');
      // 身体与小耳
      R(g, x - 2, y - 4 - hop, 5, 4, OUT);
      R(g, x - 1, y - 3 - hop, 3, 2, '#b85c34');
      P(g, x + d * 2, y - 4 - hop, OUT);
    } else if (kind === 'bird') {
      const z = Math.round(e.z), d = e.dir;
      const [cMain, cBelly, cWing] = e.pal;
      ellFill(g, x, y, 2.5, 1, 'rgba(40,30,70,0.2)');
      const peck = e.state === 'peck' && Math.sin(t * 14) > 0 ? 1 : 0;
      R(g, x - 2, y - 4 - z + peck, 5, 3, OUT);
      R(g, x - 1, y - 3 - z + peck, 3, 2, cMain);
      P(g, x, y - 2 - z + peck, cBelly);
      P(g, x - d * 2, y - 3 - z, cWing);
      P(g, x + d * 2, y - 3 - z + peck, '#ffd166');
      if (e.state === 'fly') {
        const up = Math.sin(e.flap) > 0 ? -2 : 1;
        R(g, x - 3, y - 4 - z + up, 2, 1, cWing);
        R(g, x + 2, y - 4 - z + up, 2, 1, cWing);
      }
    } else if (kind === 'crab') {
      const bob = e.state !== 'idle' ? (Math.floor(e.anim) % 2) : 0;
      ellFill(g, x, y, 3.5, 1.3, 'rgba(90,55,35,0.22)');
      R(g, x - 3, y - 3 - bob, 7, 3, OUT);
      R(g, x - 2, y - 2 - bob, 5, 2, '#e8584a');
      P(g, x - 1, y - 2 - bob, '#ff9884');
      // 两只高举小螯
      P(g, x - 3, y - 4 - bob, '#e8584a'); P(g, x + 3, y - 4 - bob, '#e8584a');
      P(g, x - 1, y - 3 - bob, '#ffffff'); P(g, x + 1, y - 3 - bob, '#ffffff');
    } else if (kind === 'frog') {
      const z = Math.round(e.z);
      ellFill(g, x, y, 3, 1.2, 'rgba(40,30,70,0.22)');
      R(g, x - 2, y - 3 - z, 5, 3, OUT);
      R(g, x - 1, y - 2 - z, 3, 2, '#5cc060');
      P(g, x - 1, y - 3 - z, '#a4ec92'); P(g, x + 1, y - 3 - z, '#a4ec92');
    }
  },

  // ---------- 3) 空中与宏观天象层（绘制在树冠之上：巨幅云影 / 晨昏光柱 / 高飞海鸥与雁群 / 采蜜蜜蜂与蜻蜓 / 阵风丝带） ----------
  drawSkyAtmosphere(g, m, vx0, vy0, vw, vh, t, hour, seasonId, weather) {
    if (!this.ready) return;
    const night = hour >= 19.6 || hour < 5.3;
    const winter = seasonId === 'winter';
    const rain = weather === 'rain';
    const inV = (x, y, pad = 40) => x > vx0 - pad && x < vx0 + vw + pad && y > vy0 - pad && y < vy0 + vh + pad;

    // 3a) 采蜜小蜜蜂 & 河湖闪烁蜻蜓
    if (!night && !rain && !winter) {
      for (const ins of this.insects) {
        if (!inV(ins.x, ins.y, 16)) continue;
        const x = Math.round(ins.x), y = Math.round(ins.y);
        if (ins.kind === 'bee') {
          const fl = Math.sin(t * 36 + ins.ph) > 0;
          if (fl) { P(g, x, y - 1, 'rgba(255,255,255,0.85)'); P(g, x + 1, y - 1, 'rgba(255,255,255,0.85)'); }
          P(g, x, y, '#ffd43b'); P(g, x + 1, y, '#3b2a3a'); P(g, x + 2, y, '#ffd43b');
        } else {
          const fl = Math.sin(t * 28 + ins.ph) > 0;
          R(g, x - 1, y, 4, 1, ins.col);
          if (fl) { R(g, x - 2, y - 1, 2, 1, 'rgba(230,252,255,0.85)'); R(g, x + 2, y - 1, 2, 1, 'rgba(230,252,255,0.85)'); }
          else { R(g, x - 1, y + 1, 2, 1, 'rgba(230,252,255,0.65)'); }
        }
      }
    }

    // 3b) 已经腾空的高飞惊起鸣禽
    if (!night && !rain) {
      for (const b of this.birds) {
        if (b.z >= 12 && inV(b.x, b.y, 40)) this.drawCreature(g, 'bird', b, t);
      }
    }

    // 3c) 南部海滨盘旋海鸥（本体高空 + 沙滩/海面移动柔影！）
    if (!night && !rain) {
      for (const gl of this.gulls) {
        if (!inV(gl.x, gl.y, 60)) continue;
        const gx = Math.round(gl.x), gy = Math.round(gl.y);
        const up = Math.sin(gl.flap) > 0;
        // 地面/海面投射的飘动倒影
        g.fillStyle = 'rgba(24,38,68,0.16)';
        g.fillRect(gx - 2, gy + 2, 5, 2);
        // 高空洁白展翅海鸥
        const sy = gy - Math.round(gl.alt);
        R(g, gx - 1, sy, 3, 1, '#ffffff');
        P(g, gx, sy, '#e6eef8');
        R(g, gx - 4, sy + (up ? -2 : 1), 3, 1, '#ffffff');
        R(g, gx + 2, sy + (up ? -2 : 1), 3, 1, '#ffffff');
        P(g, gx - 5, sy + (up ? -1 : 2), '#8aa0bc');
        P(g, gx + 5, sy + (up ? -1 : 2), '#8aa0bc');
      }
    }

    // 3d) 高空 V 字迁徙飞鸟群（极具广阔山谷尺度感！）
    for (const fl of this.skyFlocks) {
      if (!inV(fl.x, fl.y, 90)) continue;
      for (const mb of fl.members) {
        const bx = Math.round(fl.x + mb.ox), by = Math.round(fl.y + mb.oy);
        const up = Math.sin(fl.t * 8 + mb.ph) > 0;
        // 地面微小移动影子
        g.fillStyle = 'rgba(30,36,64,0.13)';
        g.fillRect(bx - 1, by, 3, 1);
        // 高空飞鸟
        const sy = by - Math.round(fl.alt);
        const col = (hour >= 16.5 && hour < 19.3) ? '#ffe8d0' : '#f4f8ff';
        P(g, bx, sy, col);
        P(g, bx - 2, sy + (up ? -1 : 1), col); P(g, bx - 1, sy + (up ? -1 : 0), col);
        P(g, bx + 2, sy + (up ? -1 : 1), col); P(g, bx + 1, sy + (up ? -1 : 0), col);
      }
    }

    // 3e) 谷间柔白微风丝带
    g.save();
    for (const gu of this.gusts) {
      const a = Math.sin((gu.life / gu.max) * Math.PI) * (night ? 0.14 : 0.28);
      if (a <= 0.01) continue;
      g.strokeStyle = `rgba(255,252,246,${a.toFixed(3)})`;
      g.lineWidth = 1;
      g.beginPath();
      for (let i = 0; i <= 8; i++) {
        const p = i / 8;
        const sx = gu.x - p * gu.len;
        const sy = gu.y + Math.sin(p * Math.PI * 2 + t * 4 + gu.ph) * 2.4;
        if (i === 0) g.moveTo(sx, sy); else g.lineTo(sx, sy);
      }
      g.stroke();
    }
    g.restore();

    // 3f) 巨幅流动云影（缓缓掠过整个山谷与小镇，瞬间拉大宏大空间感！）
    if (!night && !rain) {
      const cloudAlpha = weather === 'cloud' ? 0.13 : 0.085;
      g.save();
      g.fillStyle = `rgba(38,44,82,${cloudAlpha})`;
      for (const c of this.clouds) {
        if (c.x + c.rx * 1.5 < vx0 || c.x - c.rx * 1.5 > vx0 + vw || c.y + c.ry * 1.5 < vy0 || c.y - c.ry * 1.5 > vy0 + vh) continue;
        g.beginPath();
        for (const [ox, oy, sx, sy] of c.blobs) {
          g.moveTo(c.x + ox * c.rx + c.rx * sx, c.y + oy * c.ry);
          g.ellipse(c.x + ox * c.rx, c.y + oy * c.ry, c.rx * sx, c.ry * sy, 0, 0, Math.PI * 2);
        }
        g.fill();
      }
      g.restore();
    }

    // 3g) 晨曦 / 黄昏斜洒山谷的丁达尔宏大光柱（仅在晴天破晓/落日时刻柔和浮现！）
    const dawnW = hour >= 5.3 && hour < 7.6 ? Math.sin(((hour - 5.3) / 2.3) * Math.PI) : 0;
    const duskW = hour >= 16.6 && hour < 19.2 ? Math.sin(((hour - 16.6) / 2.6) * Math.PI) : 0;
    const rayW = Math.max(dawnW, duskW);
    if (rayW > 0.05 && weather === 'sun') {
      const col = duskW > dawnW ? '255,190,128' : '255,222,168';
      const dir = duskW > dawnW ? 1 : -1;
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const bx = vx0 + vw * (0.14 + i * 0.26) + Math.sin(t * 0.18 + i) * 18;
        const grd = g.createLinearGradient(bx, vy0, bx + dir * 130, vy0 + vh);
        grd.addColorStop(0, `rgba(${col},${(0.085 * rayW).toFixed(3)})`);
        grd.addColorStop(0.65, `rgba(${col},${(0.035 * rayW).toFixed(3)})`);
        grd.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = grd;
        g.beginPath();
        g.moveTo(bx - 22, vy0); g.lineTo(bx + 26, vy0);
        g.lineTo(bx + dir * 155 + 42, vy0 + vh); g.lineTo(bx + dir * 155 - 32, vy0 + vh);
        g.closePath();
        g.fill();
      }
      g.restore();
    }
    // 3h) 云边高地飘浮云岚（仅在北山崖顶与松林高地之间缓缓游走，点题「云边小屋」的高山海拔感！）
    if (vy0 < 140) {
      g.save();
      for (let i = 0; i < 6; i++) {
        const mx = ((U.hash2(i, 301) * (m.pw + 260) + t * (5 + i * 1.4)) % (m.pw + 260)) - 130;
        const my = 26 + U.hash2(i, 302) * 76;
        if (!inV(mx, my, 90)) continue;
        const rx = 38 + (i % 3) * 18, ry = 8 + (i % 2) * 4;
        const grd = g.createRadialGradient(mx, my, 2, mx, my, rx);
        const col = night ? '190,210,255' : (hour >= 16.5 && hour < 19.3) ? '255,226,205' : '255,255,255';
        grd.addColorStop(0, `rgba(${col},${night ? 0.14 : 0.24})`);
        grd.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = grd;
        g.save();
        g.translate(mx, my);
        g.scale(1, ry / rx);
        g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill();
        g.restore();
      }
      g.restore();
    }
  },
};
