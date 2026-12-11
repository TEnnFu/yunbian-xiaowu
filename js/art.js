'use strict';
// =====================================================
//  像素美术：角色 / 自然 / 房屋 / 作物 / 图标 / 小猫
//  全部由代码绘制，无外部图片
// =====================================================
const OUT = '#3b2a3a';
const Art = {};

function P(ctx, x, y, c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); }
function R(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
function ellFill(ctx, cx, cy, rx, ry, c) {
  ctx.fillStyle = c;
  for (let y = Math.ceil(-ry); y <= Math.floor(ry); y++) {
    const w = rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry)));
    const x0 = Math.round(cx - w), x1 = Math.round(cx + w);
    ctx.fillRect(x0, Math.round(cy + y), x1 - x0 + 1, 1);
  }
}
function drawRows(ctx, rows, map, ox = 0, oy = 0) {
  for (let y = 0; y < rows.length; y++) {
    const r = rows[y];
    for (let x = 0; x < r.length; x++) {
      const ch = r[x];
      if (ch === '.' || ch === ' ') continue;
      const col = map[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}
function outlined(src, color = OUT) {
  const w = src.width + 2, h = src.height + 2;
  const c = U.canvas(w, h);
  c.ctx.drawImage(src, 1, 1);
  const id = c.ctx.getImageData(0, 0, w, h), d = id.data;
  const a = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3] > 20 ? 1 : 0;
  const [r, g, b] = U.hex(color);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (a[i]) continue;
    if ((x > 0 && a[i - 1]) || (x < w - 1 && a[i + 1]) || (y > 0 && a[i - w]) || (y < h - 1 && a[i + w])) {
      d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255;
    }
  }
  c.ctx.putImageData(id, 0, 0);
  return c;
}
function flipped(src) {
  const c = U.canvas(src.width, src.height);
  c.ctx.scale(-1, 1);
  c.ctx.drawImage(src, -src.width, 0);
  return c;
}
Art.P = P; Art.R = R; Art.ellFill = ellFill; Art.drawRows = drawRows; Art.outlined = outlined; Art.flipped = flipped;

// ---------------------------------------------------------------
//  角色
// ---------------------------------------------------------------
Art.OPTIONS = {
  hairStyle: [
    { id: 'long', name: '长发' },
    { id: 'twin', name: '双马尾' },
    { id: 'short', name: '俏皮短发' },
    { id: 'pony', name: '高马尾' },
    { id: 'bob', name: '波波头' },
  ],
  hairColor: [
    { name: '栗棕', c: ['#8b5a3c', '#6a3f2a', '#b5825a'] },
    { name: '墨黑', c: ['#3e3850', '#2a2433', '#615a78'] },
    { name: '樱粉', c: ['#f4a3bb', '#d77c9b', '#ffd0dc'] },
    { name: '银白', c: ['#dedcec', '#aeaac6', '#ffffff'] },
    { name: '奶金', c: ['#f2cf7a', '#d2a24c', '#fff2b8'] },
    { name: '雾蓝', c: ['#86a9e6', '#5d7fc2', '#b4cdfa'] },
    { name: '薰衣草', c: ['#b79ce3', '#8f72c2', '#dacbf7'] },
  ],
  eyeColor: [
    { name: '琥珀', c: '#a8643a' },
    { name: '天蓝', c: '#4a82d0' },
    { name: '翡翠', c: '#3f9a6c' },
    { name: '紫晶', c: '#8a5ac8' },
    { name: '绯红', c: '#d04a5e' },
    { name: '深棕', c: '#5a3a30' },
  ],
  outfit: [
    { name: '樱花', c: ['#ffd1dc', '#f0a6bc', '#e2577a'] },
    { name: '天空', c: ['#c4e2ff', '#8fbde8', '#3a6fc4'] },
    { name: '薄荷', c: ['#ccf2dc', '#96d2ae', '#3a9a6a'] },
    { name: '奶油', c: ['#fff6e6', '#e3cfb0', '#d0605a'] },
    { name: '薰衣草', c: ['#e6d8ff', '#bea6ec', '#7a5ac8'] },
    { name: '夜空', c: ['#55506a', '#3d3850', '#f2a3bb'] },
  ],
  bottom: [
    { name: '牛仔蓝', c: ['#5d82c6', '#47639c'] },
    { name: '蜜桃粉', c: ['#ec8fab', '#c76d8c'] },
    { name: '纯白', c: ['#f6f2fa', '#d2c9de'] },
    { name: '墨黑', c: ['#3e3850', '#2a2433'] },
    { name: '可可', c: ['#a8754f', '#86583a'] },
    { name: '抹茶', c: ['#8cbf7a', '#6a9a5a'] },
  ],
  skin: [
    { name: '白皙', c: ['#ffe6d6', '#f5c4aa'] },
    { name: '自然', c: ['#f8d2b4', '#e2ae8c'] },
    { name: '小麦', c: ['#e6ae80', '#c6895e'] },
  ],
};
Art.defaultAppearance = () => ({ hairStyle: 'long', hairColor: 0, eyeColor: 0, outfit: 0, bottom: 0, skin: 0 });
Art.CHAR_W = 20;
Art.CHAR_H = 28;

// 精致 20x28 二次元像素小人（柔和脸颊弧度 + 3x3 亮瞳高光 + 层次刘海天使光环 + 学院领结百褶裙 + 白袜玛丽珍鞋）
const CH = {
  base: {
    down: [
      '....................',
      '......oooooooo......',
      '....oossssssssoo....',
      '...osssssssssssso...',
      '...osssssssssssso...',
      '..osssssssssssssso..',
      '..osssssssssssssso..',
      '..osssssssssssssso..',
      '..osseeesssseeesso..',
      '..osswiesssswiesso..',
      '..ossiIissssiIisso..',
      '..osbbsssmmssbbsso..',
      '...osSssssssssSso...',
      '....ooSssssssSoo....',
      '......ooSSSSoo......',
      '.....oWWdDDdWWo.....',
      '....oLcWWddWWcLo....',
      '...oCLcLccccLcLCo...',
      '...oCccLccccLccCo...',
      '...osCcCccccCcCso...',
      '....oCCccccccCCo....',
      '....oqppqppqppqo....',
      '...oqpPppPPppPpqa...',
      '...oPppPpPPpPppPo...',
    ].map(r => r.replace('a', 'o')),
    up: [
      '....................',
      '......oooooooo......',
      '....oossssssssoo....',
      '...osssssssssssso...',
      '...osssssssssssso...',
      '..osssssssssssssso..',
      '..osssssssssssssso..',
      '..osssssssssssssso..',
      '..osssssssssssssso..',
      '..osssssssssssssso..',
      '..osssssssssssssso..',
      '..osssssssssssssso..',
      '...osssssssssssso...',
      '....oossssssssoo....',
      '......ooSSSSoo......',
      '.....oWWWWWWWWo.....',
      '....oLcWWWWWWcLo....',
      '...oCLcLccccLcLCo...',
      '...oCccLccccLccCo...',
      '...osCcCccccCcCso...',
      '....oCCccccccCCo....',
      '....oqppqppqppqo....',
      '...oqpPppPPppPpqo...',
      '...oPppPpPPpPppPo...',
    ],
    side: [
      '....................',
      '......ooooooo.......',
      '.....osssssssso.....',
      '....osssssssssso....',
      '....osssssssssso....',
      '....osssssssssso....',
      '....osssssssssso....',
      '....osssssssssso....',
      '....osssssssseeso...',
      '....osssssssswiso...',
      '....ossssssssiIso...',
      '....osssssssbbsmo...',
      '.....oSsssssssSo....',
      '......ooSSSSSoo.....',
      '.......ooSSSoo......',
      '......oWWdDDWo......',
      '.....oLcWWddWco.....',
      '.....oCccLcccCo.....',
      '.....oCccLcccCo.....',
      '.....oCccscCcCo.....',
      '......oCCcccCCo.....',
      '.....oqppqppqpo.....',
      '.....oqpPppPpqo.....',
      '.....oPppPPppPo.....',
    ],
  },
  legs: {
    down: [
      ['.....oSso..osSo.....', '.....oWWo..oWWo.....', '.....ofFo..oFfo.....', '.....oooo..oooo.....'],
      ['.....oWWo..osSo.....', '.....ofFo..oWWo.....', '.....oooo..ofFo.....', '...........oooo.....'],
      ['.....osSo..oWWo.....', '.....oWWo..ofFo.....', '.....ofFo..oooo.....', '.....oooo...........'],
    ],
    side: [
      ['.......oSssSo.......', '.......oWWWWo.......', '.......ofFFfo.......', '.......oooooo.......'],
      ['......oSso.oSso.....', '.....oWWo...oWWo....', '.....ofFo...ofFo....', '.....oooo...oooo....'],
      ['.......oSso.oSso....', '.......oWWo.oWWo....', '......ofFo..ofFo....', '......oooo..oooo....'],
    ],
  },
  cap: {
    down: [
      '......oooooooo......',
      '....oohhhhhhhhoo....',
      '...ohhhllhhllhhho...',
      '..ohhhlllhhlllhhho..',
      '..ohhhhhhhhhhhhhho..',
      '..ohHhhhHhhHhhhHho..',
      '..ohHhhHhhHhhHhhHo..',
      '..ohH..H..H..H..Ho..',
      '..oH............Ho..',
    ],
    up: [
      '......oooooooo......',
      '....oohhhhhhhhoo....',
      '...ohhhhhhhhhhhho...',
      '..ohhhllhhhhllhhho..',
      '..ohhhlllhhlllhhho..',
      '..ohhhhhhhhhhhhhho..',
      '..ohhhhhhhhhhhhhho..',
      '..ohhhhhhhhhhhhhho..',
      '..ohHhhhhhhhhhhHho..',
      '..ohHhhhhhhhhhhHho..',
      '..ohHhhHhhhhHhhHho..',
      '..oHHhhHHhhHHhhHHo..',
      '..oHHHHHHHHHHHHHHo..',
    ],
    side: [
      '......ooooooo.......',
      '....oohhhhhhhoo.....',
      '...ohhhllhhllhho....',
      '..ohhhhllhhhllhho...',
      '..ohhhhhhhhhhhhhho..',
      '..ohhhhhhhhHhhHhho..',
      '..ohhhhhhhH..H..ho..',
      '..ohhhhhhH..........',
      '..ohhhhhhH..........',
      '..ohhhhhH...........',
      '..ohhhhhH...........',
      '..oHhhhH............',
      '...oHHkH............',
    ],
  },
};

const TAILS_FRONT = [
  '.oHo............oHo.',
  'ohhHo..........oHhho',
  'ohlhHo........oHhlho',
  'ohhHHo........oHHhho',
  'ohhhHo........oHhhho',
  'ohhhHo........oHhhho',
  'ohhHHo........oHHhho',
  'ohhhHo........oHhhho',
  'ohhhHo........oHhhho',
  'ohhHHo........oHHhho',
  '.ohhHo........oHhho.',
  '.ohhHo........oHhho.',
  '.ohHHo........oHHho.',
  '..ohHo........oHho..',
  '..oHHo........oHHo..',
  '...oo..........oo...',
];
const RIBBON_FRONT = [
  '.rRr............rRr.',
  'rrR..............Rrr',
  '.rr..............rr.',
];
CH.styles = {
  long: {
    down: {
      back: {
        y0: 8, rows: [
          '..oHkkkkkkkkkkHo....'.slice(0, 20),
          '.oHHkkkkkkkkkkHHo...',
          '.oHHkkkkkkkkkkHHo...',
          '.oHHkkkkkkkkkkHHo...',
          '.oHHkkkkkkkkkkHHo...',
          '.oHHkkkkkkkkkkHHo...',
          '.oHHkkkkkkkkkkHHo...',
          '.oHHkkkkkkkkkkHHo...',
          '..oHkkkkkkkkkkHo....',
          '..oHHkkkkkkkkHHo....',
          '...ooHHHHHHHHoo.....',
          '.....oooooooo.......',
        ].map(r => {
          // 严格居中对齐 20 列
          const s = r.replace(/\./g, '');
          const pad = Math.floor((20 - s.length) / 2);
          return '.'.repeat(pad) + s + '.'.repeat(20 - pad - s.length);
        }),
      },
      front: {
        y0: 8, rows: [
          '..oh............ho..',
          '..oh............ho..',
          '..ohH..........Hho..',
          '..ohH..........Hho..',
          '..ohhH........Hhho..',
          '..ohhH........Hhho..',
          '..oHhh........hhHo..',
          '...ohH........Hho...',
          '...oHH........HHo...',
          '....oH........Ho....',
          '....oo........oo....',
        ],
      },
    },
    up: {
      front: {
        y0: 12, rows: [
          '..oHhhhhhhhhhhhHo...',
          '..oHhhhhhhhhhhhHo...',
          '..oHhhhllhllhhhHo...',
          '..oHhhhhhhhhhhhHo...',
          '..oHhhHhhhhHhhhHo...',
          '..oHHhHHhhHHhHHHo...',
          '...oHHHHHHHHHHHo....',
          '...oHHkkHHHHkkHo....',
          '....ooHHHHHHHHoo....',
          '......oooooooo......',
        ].map(r => {
          const s = r.replace(/\./g, '');
          const pad = Math.floor((20 - s.length) / 2);
          return '.'.repeat(pad) + s + '.'.repeat(20 - pad - s.length);
        }),
      },
    },
    side: {
      front: {
        y0: 12, rows: [
          '..oHhhhhH...........',
          '..oHhhhH............',
          '..oHhlhH............',
          '..oHhhhH............',
          '..oHhhHH............',
          '..oHHhHo............',
          '...oHHHo............',
          '...oHkk.............',
          '....ooo.............',
        ],
      },
    },
  },
  twin: {
    down: {
      back: { y0: 4, rows: TAILS_FRONT },
      front: {
        y0: 8, rows: [
          '..oh............ho..',
          '..ohH..........Hho..',
          '..oHH..........HHo..',
          '...oH..........Ho...',
          '....o..........o....',
        ],
      },
      over: { y0: 2, rows: RIBBON_FRONT },
    },
    up: {
      front: { y0: 12, rows: ['...oHHHHHHHHHHHHo...', '....oooooooooooo....'] },
      over: { y0: 4, rows: TAILS_FRONT },
      over2: { y0: 2, rows: RIBBON_FRONT },
    },
    side: {
      back: {
        y0: 4, rows: [
          '..ooo...............',
          '.ohhhHo.............',
          '.ohlhhHo............',
          'ohhhHHHo............',
          'ohhhhHHo............',
          'ohhhhHHo............',
          'ohhhHHHo............',
          'ohhhhHHo............',
          'ohhhhHHo............',
          '.ohhhHHo............',
          '.ohhHHo.............',
          '.ohhHHo.............',
          '..ohHo..............',
          '..oHHo..............',
          '...oo...............',
        ],
      },
      front: { y0: 12, rows: ['...oHHHo............', '....ooo.............'] },
      over: { y0: 2, rows: ['..rRr...............', '.rrR................', '..rr................'] },
    },
  },
  short: {
    down: {
      back: {
        y0: 8, rows: [
          '..oHkkkkkkkkkkHo....',
          '..oHkkkkkkkkkkHo....',
          '...oHkkkkkkkkHo.....',
          '....oooooooooo......',
        ].map(r => {
          const s = r.replace(/\./g, '');
          const pad = Math.floor((20 - s.length) / 2);
          return '.'.repeat(pad) + s + '.'.repeat(20 - pad - s.length);
        }),
      },
      front: { y0: 8, rows: ['..oh............ho..', '..oH............Ho..', '...o............o...'] },
    },
    up: { front: { y0: 12, rows: ['...oHHHHHHHHHHHHo...', '....ooHHHHHHHHoo....', '......oooooooo......'] } },
    side: { front: { y0: 12, rows: ['...oHHHo............', '....ooo.............'] } },
  },
  pony: {
    down: {
      back: {
        y0: 0, rows: [
          '.......oHhhHo.......',
          '......ohhlhhho......',
          '......oHhhhhHo......',
          '....................',
          '....................',
          '....................',
          '....................',
          '....................',
          '..oHkkkkkkkkkkHo....',
          '...oHkkkkkkkkHo.....',
          '....oooooooooo......',
        ].map(r => {
          const s = r.replace(/\./g, '');
          if (!s) return '.'.repeat(20);
          const pad = Math.floor((20 - s.length) / 2);
          return '.'.repeat(pad) + s + '.'.repeat(20 - pad - s.length);
        }),
      },
      front: { y0: 8, rows: ['..oh............ho..', '..ohH..........Hho..', '...oH..........Ho...', '....o..........o....'] },
      over: { y0: 0, rows: ['........rRr.........'] },
    },
    up: {
      front: {
        y0: 3, rows: [
          '........rRr.........',
          '.......rrRrr........',
          '......oHhhhHo.......',
          '.....ohhlhhhho......',
          '.....ohhhhhhho......',
          '.....ohhHhhHho......',
          '.....ohhhHhhho......',
          '.....ohhhHhhho......',
          '......ohhHhho.......',
          '......ohHHHho.......',
          '.......oHHHo........',
          '........ooo.........',
        ],
      },
    },
    side: {
      back: {
        y0: 2, rows: [
          '..ooo...............',
          '.ohhhHo.............',
          'ohlhhhHo............',
          'ohhhhHHo............',
          'ohhhhHHo............',
          'ohhhHHHo............',
          '.ohhhHHo............',
          '.ohhHHo.............',
          '..ohHo..............',
          '...oo...............',
        ],
      },
      front: { y0: 12, rows: ['...oHHHo............', '....ooo.............'] },
      over: { y0: 2, rows: ['...rRr..............', '..rrR...............'] },
    },
  },
  bob: {
    down: {
      back: {
        y0: 8, rows: [
          '.oHHkkkkkkkkkkHHo...',
          '.oHHkkkkkkkkkkHHo...',
          '.oHHkkkkkkkkkkHHo...',
          '..oHHkkkkkkkkHHo....',
          '...ooHHHHHHHHoo.....',
          '.....oooooooo.......',
        ].map(r => {
          const s = r.replace(/\./g, '');
          const pad = Math.floor((20 - s.length) / 2);
          return '.'.repeat(pad) + s + '.'.repeat(20 - pad - s.length);
        }),
      },
      front: {
        y0: 8, rows: [
          '..oh............ho..',
          '..ohH..........Hho..',
          '..ohH..........Hho..',
          '..ohhH........Hhho..',
          '...ohH........Hho...',
          '....oo........oo....',
        ],
      },
    },
    up: {
      front: {
        y0: 12, rows: [
          '..oHhhhhhhhhhhhHo...',
          '..oHhhhllhllhhhHo...',
          '..oHHhhhhhhhhhHHo...',
          '...oHHHHHHHHHHHo....',
          '....ooHHHHHHHHoo....',
          '......oooooooo......',
        ].map(r => {
          const s = r.replace(/\./g, '');
          const pad = Math.floor((20 - s.length) / 2);
          return '.'.repeat(pad) + s + '.'.repeat(20 - pad - s.length);
        }),
      },
    },
    side: {
      front: {
        y0: 12, rows: [
          '..oHhhhhH...........',
          '..oHhhhH............',
          '...oHHHo............',
          '....ooo.............',
        ],
      },
    },
  },
};

Art.charMap = function (app) {
  const O = Art.OPTIONS;
  const hc = O.hairColor[app.hairColor % O.hairColor.length].c;
  const sk = O.skin[app.skin % O.skin.length].c;
  const of = O.outfit[app.outfit % O.outfit.length].c;
  const bt = O.bottom[app.bottom % O.bottom.length].c;
  const ey = O.eyeColor[app.eyeColor % O.eyeColor.length].c;
  return {
    o: OUT,
    h: hc[0], H: hc[1], l: hc[2], k: U.mix(hc[1], '#24182a', 0.42),
    s: sk[0], S: sk[1],
    e: '#2c1f33', i: ey, I: U.mix(ey, '#ffffff', 0.44), w: '#ffffff',
    b: U.mix(sk[0], '#ff7c9c', 0.44), m: U.mix(sk[1], '#d66078', 0.52),
    W: '#fffaf5', g: '#e6dae2',
    c: of[0], L: U.mix(of[0], '#ffffff', 0.34), C: of[1], d: of[2], D: U.mix(of[2], '#ffffff', 0.36),
    p: bt[0], P: bt[1], q: U.mix(bt[0], '#ffffff', 0.24),
    f: '#5e3e36', F: '#8f6454',
    r: of[2], R: U.mix(of[2], '#ffffff', 0.44),
  };
};

Art.buildCharacter = function (app) {
  const map = Art.charMap(app);
  const style = CH.styles[app.hairStyle] || CH.styles.long;
  const out = { down: [], up: [], right: [], left: [], downBlink: [], w: Art.CHAR_W, h: Art.CHAR_H };
  const draw = (dir, f, blink) => {
    const c = U.canvas(Art.CHAR_W, Art.CHAR_H), g = c.ctx;
    const st = style[dir];
    const sway = (f === 1 ? -1 : f === 2 ? 1 : 0);
    if (st.back) drawRows(g, st.back.rows, map, dir === 'side' ? 0 : (st.back.y0 > 3 ? 0 : sway), st.back.y0);
    let base = CH.base[dir];
    if (blink) {
      base = base.slice();
      base[8] = '..osssssssssssssso..';
      base[9] = '..osseeesssseeesso..';
      base[10] = '..osssssssssssssso..';
    }
    drawRows(g, base, map, 0, 0);
    drawRows(g, CH.legs[dir === 'side' ? 'side' : 'down'][f], map, 0, 24);
    drawRows(g, CH.cap[dir], map, 0, 0);
    if (st.front) drawRows(g, st.front.rows, map, 0, st.front.y0);
    if (st.over) drawRows(g, st.over.rows, map, 0, st.over.y0);
    if (st.over2) drawRows(g, st.over2.rows, map, 0, st.over2.y0);
    return c;
  };
  for (let f = 0; f < 3; f++) {
    out.down.push(draw('down', f));
    out.downBlink.push(draw('down', f, true));
    out.up.push(draw('up', f));
    const s = draw('side', f);
    out.right.push(s);
    out.left.push(flipped(s));
  }
  return out;
};

// ---------------------------------------------------------------
//  自然：树 / 灌木 / 石头
// ---------------------------------------------------------------
const PAL_OAK = ['#2d6440', '#3f8a4f', '#5fae5f', '#8fd07a'];
const PAL_CHERRY = ['#c96a8e', '#ec90b0', '#ffbdd1', '#ffe6ef'];
const PAL_ROCK = ['#5e5266', '#7c6f80', '#9e92a2', '#cbc1cc'];
Art.PAL_OAK = PAL_OAK; Art.PAL_CHERRY = PAL_CHERRY;

function canopy(g, blobs, pal, W, H, seed) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let best = -1, bx = 0, by = 0, bd = 0, cnt = 0;
    for (const b of blobs) {
      const dx = (x - b[0]) / b[2], dy = (y - b[1]) / b[2];
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d <= 1) {
        cnt++;
        const h = 1 - d + (b[3] || 0);
        if (h > best) { best = h; bx = dx; by = dy; bd = d; }
      }
    }
    if (best < 0) continue;
    let s = 0.62 - bx * 0.32 - by * 0.5 + (U.hash2(x * 7 + seed, y * 13 - seed) - 0.5) * 0.3;
    s -= (y / H) * 0.22;
    if (bd > 0.82 && cnt > 1) s -= 0.3;
    const t = s + (U.dither(x, y) - 0.5) * 0.2;
    P(g, x, y, pal[t < 0.22 ? 0 : t < 0.52 ? 1 : t < 0.82 ? 2 : 3]);
  }
}

function trunk(g, x0, y0, y1) {
  R(g, x0, y0, 6, y1 - y0, '#8a5a3c');
  R(g, x0, y0, 1, y1 - y0, '#a8754f');
  R(g, x0 + 4, y0, 2, y1 - y0, '#6b432d');
  R(g, x0 - 2, y1 - 3, 10, 3, '#8a5a3c');
  R(g, x0 - 2, y1 - 1, 10, 1, '#6b432d');
  P(g, x0 - 3, y1 - 1, '#6b432d'); P(g, x0 + 8, y1 - 1, '#6b432d');
  for (let y = y0 + 3; y < y1 - 4; y += 5) P(g, x0 + 2, y, '#6b432d');
}

Art.makeTree = function (kind, seed, palOverride) {
  const rnd = U.rng(seed * 7919 + 13);
  if (kind === 'pine') {
    const W = 30, H = 52, c = U.canvas(W, H), g = c.ctx;
    R(g, 13, 40, 4, 10, '#7a4e34'); R(g, 13, 40, 1, 10, '#a8754f'); R(g, 15, 40, 2, 10, '#5e3a28');
    const pal = palOverride || ['#22503e', '#2f6b4f', '#3f8a62', '#64b282'];
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const top = 2 + i * 9, h = 16, hw = 5 + i * 3.2, cx = 15;
      for (let y = top; y < top + h; y++) {
        const rel = (y - top) / h;
        let w = rel * hw + 1;
        if (y === top + h - 1 || y === top + h - 2) w -= ((y + i) % 2);
        for (let x = Math.round(cx - w); x <= Math.round(cx + w); x++) {
          const ox = (x - cx) / (hw + 1);
          let s = 0.6 - ox * 0.45 - rel * 0.3 + (U.hash2(x + seed, y * 3) - 0.5) * 0.3;
          const saw = (x + y * 2 + i) % 4 === 0 && y > top + h - 4;
          if (saw) continue;
          const t = s + (U.dither(x, y) - 0.5) * 0.2;
          P(g, x, y, pal[t < 0.25 ? 0 : t < 0.5 ? 1 : t < 0.8 ? 2 : 3]);
        }
      }
    }
    const o = outlined(c);
    o.ax = 16; o.ay = 50; o.trunkW = 6;
    return o;
  }
  const pal = palOverride || (kind === 'cherry' ? PAL_CHERRY : PAL_OAK);
  const W = 42, H = 52, c = U.canvas(W, H), g = c.ctx;
  trunk(g, 18, 26, 49);
  // 树枝
  R(g, 14, 27, 5, 2, '#7a4e34'); R(g, 23, 25, 5, 2, '#7a4e34');
  const j = () => (rnd() - 0.5) * 3;
  const blobs = [
    [21 + j(), 16 + j(), 13, 0],
    [10 + j(), 22 + j(), 9, 0.05],
    [32 + j(), 22 + j(), 9, 0.05],
    [21 + j(), 27 + j(), 9, 0.15],
    [14 + j(), 11 + j(), 8, -0.05],
    [28 + j(), 11 + j(), 8, -0.05],
  ];
  canopy(g, blobs, pal, W, H, seed);
  if (kind === 'cherry') {
    for (let k = 0; k < 26; k++) {
      const x = 6 + Math.floor(rnd() * 30), y = 4 + Math.floor(rnd() * 30);
      const a = g.getImageData(x, y, 1, 1).data[3];
      if (a) P(g, x, y, rnd() < 0.5 ? '#ffffff' : '#ffd6e4');
    }
  } else {
    for (let k = 0; k < 8; k++) {
      const x = 8 + Math.floor(rnd() * 26), y = 6 + Math.floor(rnd() * 24);
      const a = g.getImageData(x, y, 1, 1).data[3];
      if (a && rnd() < 0.5) { P(g, x, y, '#ff8fa3'); }
    }
  }
  const o = outlined(c);
  o.ax = 21; o.ay = 49;
  return o;
};

Art.makeBush = function (seed, deco, palOverride) {
  const rnd = U.rng(seed * 31 + 7);
  const c = U.canvas(20, 15), g = c.ctx;
  canopy(g, [[10, 9, 6.5, 0.1], [5, 10, 4.5, 0], [15, 10, 4.5, 0], [10, 5.5, 5, -0.05]], palOverride || PAL_OAK, 20, 15, seed);
  if (deco) {
    const cols = deco === 'berry' ? ['#ff4d6a', '#c42a4a'] : deco === 'white' ? ['#ffffff', '#ffe6ef'] : ['#ffb3c8', '#ff7fa0'];
    for (let k = 0; k < 7; k++) {
      const x = 3 + Math.floor(rnd() * 14), y = 3 + Math.floor(rnd() * 9);
      if (g.getImageData(x, y, 1, 1).data[3]) { P(g, x, y, cols[0]); P(g, x + 1, y + 1, cols[1]); }
    }
  }
  const o = outlined(c);
  o.ax = 11; o.ay = 14;
  return o;
};

Art.makeRock = function (seed, big) {
  const W = big ? 18 : 12, H = big ? 13 : 9;
  const c = U.canvas(W, H), g = c.ctx;
  const cx = W / 2 - 0.5, cy = H / 2, rx = W / 2 - 0.5, ry = H / 2 - 0.3;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - cx) / rx, dy = (y - cy) / ry;
    const d = dx * dx + dy * dy * (dy < 0 ? 1.1 : 0.9);
    if (d > 1) continue;
    let s = 0.6 - dx * 0.35 - dy * 0.55 + (U.hash2(x + seed, y) - 0.5) * 0.25;
    const t = s + (U.dither(x, y) - 0.5) * 0.2;
    P(g, x, y, PAL_ROCK[t < 0.25 ? 0 : t < 0.55 ? 1 : t < 0.85 ? 2 : 3]);
  }
  if (seed % 3 === 0) { R(g, Math.floor(W / 2) - 2, 1, 4, 1, '#6aae5a'); R(g, Math.floor(W / 2) - 1, 0, 2, 1, '#8fd07a'); }
  const o = outlined(c);
  o.ax = Math.floor(W / 2) + 1; o.ay = H;
  return o;
};

Art.makeStump = function () {
  const c = U.canvas(14, 10), g = c.ctx;
  R(g, 1, 4, 12, 5, '#8a5a3c'); R(g, 1, 4, 2, 5, '#a8754f'); R(g, 10, 4, 3, 5, '#6b432d');
  ellFill(g, 6.5, 3.5, 5.5, 2.5, '#e2b98a');
  ellFill(g, 6.5, 3.5, 3.5, 1.5, '#c99a68');
  P(g, 6, 3, '#e2b98a'); P(g, 7, 3, '#a8754f');
  R(g, 0, 8, 14, 1, '#6b432d');
  const o = outlined(c); o.ax = 8; o.ay = 10; return o;
};

// ---------------------------------------------------------------
//  房屋外观
// ---------------------------------------------------------------
Art.makeHouse = function (winter) {
  const W = 112, H = 100, c = U.canvas(W, H), g = c.ctx;
  // 烟囱
  R(g, 78, 2, 12, 24, '#b56a55');
  for (let y = 4; y < 26; y += 4) { R(g, 78, y, 12, 1, '#8f4f40'); for (let x = 78 + ((y / 4) % 2) * 3; x < 90; x += 6) R(g, x, y - 3, 1, 3, '#8f4f40'); }
  R(g, 76, 0, 16, 3, '#6e4a44'); R(g, 76, 0, 16, 1, '#8e6a64');
  // 墙
  const wallTop = 54;
  R(g, 8, wallTop, 96, 46, '#f6ead8');
  for (let y = wallTop; y < 92; y++) for (let x = 8; x < 104; x++) if (U.hash2(x, y * 3) < 0.05) P(g, x, y, '#ead9c0');
  // 木框
  R(g, 8, wallTop, 3, 40, '#a8754f'); R(g, 101, wallTop, 3, 40, '#a8754f');
  R(g, 8, wallTop, 1, 40, '#c99068'); R(g, 103, wallTop, 1, 40, '#7a4e34');
  R(g, 8, 76, 96, 2, '#a8754f');
  // 石头地基
  R(g, 6, 92, 100, 8, '#a99aa3');
  for (let x = 6; x < 106; x += 8) { R(g, x, 92, 1, 8, '#857682'); }
  R(g, 6, 95, 100, 1, '#857682'); R(g, 6, 92, 100, 1, '#c8bcc4'); R(g, 6, 99, 100, 1, '#6e6070');
  // 窗户
  const win = (x, y) => {
    R(g, x - 2, y - 2, 24, 23, '#8a5a3c');
    R(g, x - 2, y - 2, 24, 1, '#a8754f');
    R(g, x, y, 20, 19, '#a8d8f0');
    for (let k = 0; k < 6; k++) { P(g, x + 3 + k, y + 8 - k, '#e6f6ff'); P(g, x + 4 + k, y + 8 - k, '#e6f6ff'); }
    R(g, x, y + 13, 20, 6, '#8fc4e2');
    R(g, x + 9, y, 2, 19, '#8a5a3c'); R(g, x, y + 9, 20, 2, '#8a5a3c');
    // 窗帘
    for (let k = 0; k < 7; k++) { R(g, x, y + k, Math.max(1, 5 - Math.floor(k / 1.6)), 1, '#ffb3c6'); R(g, x + 20 - Math.max(1, 5 - Math.floor(k / 1.6)), y + k, Math.max(1, 5 - Math.floor(k / 1.6)), 1, '#ffb3c6'); }
    R(g, x, y, 20, 2, '#f08aa6');
    // 花箱
    R(g, x - 3, y + 21, 26, 6, '#a86b3d'); R(g, x - 3, y + 21, 26, 1, '#c98c55'); R(g, x - 3, y + 26, 26, 1, '#7a4a2b');
    const fl = ['#ff6f91', '#ffd166', '#ffffff', '#c99bff', '#ff8fa3'];
    for (let k = 0; k < 8; k++) {
      const fx = x - 1 + k * 3;
      R(g, fx, y + 18, 2, 3, '#5aa84a');
      P(g, fx, y + 17, fl[k % fl.length]); P(g, fx + 1, y + 17, fl[k % fl.length]); P(g, fx, y + 16, fl[(k + 2) % fl.length]);
    }
  };
  win(18, 60); win(74, 60);
  // 门
  const dx = 46, dy = 64;
  R(g, dx - 3, dy - 3, 26, 36, '#b9aab3');
  R(g, dx, dy, 20, 33, '#9c6440');
  for (let x = dx + 4; x < dx + 20; x += 5) R(g, x, dy, 1, 33, '#7a4a2b');
  R(g, dx, dy, 20, 1, '#c08058');
  // 门拱
  for (let k = 0; k < 4; k++) { R(g, dx - 3 + k, dy - 4 - (3 - k), 26 - k * 2, 1, '#b9aab3'); }
  R(g, dx + 6, dy + 5, 8, 6, '#ffe7a8'); R(g, dx + 6, dy + 5, 8, 1, '#7a4a2b'); R(g, dx + 9, dy + 5, 2, 6, '#7a4a2b');
  P(g, dx + 16, dy + 18, '#ffd166'); P(g, dx + 16, dy + 19, '#d9a030');
  // 台阶
  R(g, dx - 6, 96, 32, 4, '#cfc4cc'); R(g, dx - 6, 96, 32, 1, '#e6dee4');
  // 壁灯
  R(g, 70, 66, 5, 8, '#4a4458'); R(g, 71, 67, 3, 5, '#ffe9a0');
  // 屋顶
  const roofTop = 8, roofBot = 58;
  for (let y = roofTop; y < roofBot; y++) {
    const inset = Math.round((roofBot - y) * 0.26);
    const x0 = inset, x1 = W - inset;
    const row = Math.floor((y - roofTop) / 6), ry = (y - roofTop) % 6;
    for (let x = x0; x < x1; x++) {
      let col = '#e0707f';
      const sx = (x + (row % 2) * 4) % 8;
      if (ry === 5) col = (sx === 0 || sx === 7) ? '#9a3f55' : '#b84d63';
      else if (ry === 4 && (sx === 0 || sx === 7)) col = '#b84d63';
      else if (ry === 0) col = '#f59aa6';
      else if (sx === 1 && ry < 4) col = '#ec8696';
      P(g, x, y, col);
    }
  }
  R(g, 22, 4, 68, 5, '#a8445a'); R(g, 22, 4, 68, 1, '#d36a80');
  R(g, 0, roofBot - 2, W, 3, '#9a3f55');
  R(g, 0, roofBot - 2, W, 1, '#c45a6e');
  R(g, 8, roofBot + 1, 96, 2, '#d8c4ad');
  // 阁楼圆窗
  ellFill(g, 56, 30, 7, 7, '#8a5a3c');
  ellFill(g, 56, 30, 5, 5, '#a8d8f0');
  R(g, 55, 25, 2, 11, '#8a5a3c'); R(g, 51, 29, 11, 2, '#8a5a3c');
  P(g, 53, 27, '#e6f6ff'); P(g, 54, 26, '#e6f6ff');
  if (winter) {
    // 冬季屋顶积雪
    for (let x = 22; x < 90; x++) { R(g, x, 4, 1, 3 + ((x * 3) % 2), '#f2f8ff'); P(g, x, 4, '#ffffff'); }
    for (let x = 2; x < W - 2; x++) {
      const h = 2 + (U.hash2(x, 42) < 0.45 ? 1 : 0);
      R(g, x, roofBot - 3, 1, h, '#edf6ff');
      if (U.hash2(x, 99) < 0.18) R(g, x, roofBot, 1, 2, '#d4e8f8'); // 小冰棱
    }
    R(g, 76, 0, 16, 2, '#ffffff');
  }
  const o = outlined(c);
  o.ax = 57; o.ay = 101;
  // 夜晚亮灯区域（相对锚点）
  o.lights = [
    { x: 18 + 1 - 57, y: 60 + 1 - 101, w: 20, h: 19 },
    { x: 74 + 1 - 57, y: 60 + 1 - 101, w: 20, h: 19 },
    { x: 51 + 1 - 57, y: 25 + 1 - 101, w: 10, h: 10, round: true },
    { x: dx + 6 + 1 - 57, y: dy + 5 + 1 - 101, w: 8, h: 6 },
  ];
  o.lamp = { x: 72 + 1 - 57, y: 70 + 1 - 101 };
  return o;
};

Art.makeLamp = function () {
  const c = U.canvas(10, 32), g = c.ctx;
  R(g, 4, 9, 2, 20, '#4a4458'); R(g, 4, 9, 1, 20, '#6e6884');
  R(g, 2, 28, 6, 4, '#4a4458'); R(g, 2, 28, 6, 1, '#6e6884');
  R(g, 1, 2, 8, 2, '#4a4458'); R(g, 3, 0, 4, 2, '#4a4458');
  R(g, 2, 4, 6, 5, '#ffe9a0'); R(g, 2, 4, 1, 5, '#fff6d0'); R(g, 4, 4, 2, 5, '#f6d46a');
  R(g, 1, 9, 8, 1, '#4a4458');
  const o = outlined(c); o.ax = 6; o.ay = 32; return o;
};

Art.makeMailbox = function (flag) {
  const c = U.canvas(13, 20), g = c.ctx;
  R(g, 5, 9, 3, 11, '#8a5a3c'); R(g, 5, 9, 1, 11, '#a8754f');
  R(g, 1, 3, 10, 7, '#e8707f'); R(g, 2, 2, 8, 1, '#e8707f');
  R(g, 1, 3, 10, 1, '#ff9fae'); R(g, 1, 8, 10, 2, '#c4566a');
  R(g, 3, 5, 6, 1, '#7a3a4a');
  if (flag) { R(g, 11, 0, 1, 6, '#6e6070'); R(g, 11, 0, 2, 3, '#ffd166'); }
  else { R(g, 11, 5, 2, 1, '#ffd166'); }
  const o = outlined(c); o.ax = 7; o.ay = 20; return o;
};

Art.makeBenchBack = function () {
  const c = U.canvas(30, 20), g = c.ctx;
  R(g, 3, 0, 2, 20, '#5e4a5a'); R(g, 25, 0, 2, 20, '#5e4a5a');
  R(g, 1, 12, 28, 3, '#86583a');
  for (const y of [2, 7]) {
    R(g, 0, y, 30, 4, '#c98c55'); R(g, 0, y, 30, 1, '#e2ad74'); R(g, 0, y + 3, 30, 1, '#a86b3d');
  }
  R(g, 3, 15, 2, 5, '#4a3a4a'); R(g, 25, 15, 2, 5, '#4a3a4a');
  const o = outlined(c); o.ax = 16; o.ay = 20; return o;
};

Art.makeFencePost = function () {
  const c = U.canvas(6, 14), g = c.ctx;
  R(g, 0, 2, 6, 12, '#c98c55'); R(g, 0, 2, 1, 12, '#e2ad74'); R(g, 4, 2, 2, 12, '#a86b3d');
  R(g, 1, 1, 4, 1, '#c98c55'); R(g, 2, 0, 2, 1, '#e2ad74');
  R(g, 0, 12, 6, 2, '#86583a');
  const o = outlined(c); o.ax = 4; o.ay = 14; return o;
};

Art.makeSign = function () {
  const c = U.canvas(16, 18), g = c.ctx;
  R(g, 7, 8, 2, 10, '#8a5a3c');
  R(g, 0, 1, 16, 9, '#c98c55'); R(g, 0, 1, 16, 1, '#e2ad74'); R(g, 0, 9, 16, 1, '#a86b3d');
  R(g, 3, 4, 10, 1, '#7a4a2b'); R(g, 3, 6, 7, 1, '#7a4a2b');
  const o = outlined(c); o.ax = 9; o.ay = 18; return o;
};

// ---------------------------------------------------------------
//  耕地（自动拼接）
// ---------------------------------------------------------------
Art.soilCache = {};
Art.getSoil = function (watered, u, d, l, r) {
  const key = (watered ? 1 : 0) + '' + (+u) + (+d) + (+l) + (+r);
  if (Art.soilCache[key]) return Art.soilCache[key];
  const c = U.canvas(16, 16), g = c.ctx;
  const base = watered ? '#6b4532' : '#a5714c', dark = watered ? '#4e3124' : '#83563a', light = watered ? '#7f5640' : '#bd8a62', edge = watered ? '#3f271d' : '#6b432d';
  R(g, 0, 0, 16, 16, base);
  for (let fy = 2; fy < 16; fy += 5) { R(g, 1, fy, 14, 1, light); R(g, 1, fy + 1, 14, 1, dark); }
  for (let k = 0; k < 6; k++) { const x = (k * 5 + 3) % 15, y = (k * 7 + 1) % 15; P(g, x, y, dark); }
  if (!u) { R(g, 0, 0, 16, 1, edge); R(g, 0, 1, 16, 1, light); }
  if (!d) { R(g, 0, 14, 16, 2, edge); }
  if (!l) R(g, 0, 0, 1, 16, edge);
  if (!r) R(g, 15, 0, 1, 16, edge);
  if (!u && !l) { g.clearRect(0, 0, 1, 1); }
  if (!u && !r) { g.clearRect(15, 0, 1, 1); }
  if (!d && !l) { g.clearRect(0, 15, 1, 1); }
  if (!d && !r) { g.clearRect(15, 15, 1, 1); }
  Art.soilCache[key] = c;
  return c;
};

// ---------------------------------------------------------------
//  作物
// ---------------------------------------------------------------
const CROP_MAP = { o: '#2f4a2a', g: '#8fd46a', G: '#5aa84a', R: '#ff4d6a', Q: '#c42a4a', w: '#ffe0e6', O: '#ff9a3c', K: '#d9702a', T: '#ff5a4a', y: '#ffe08a' };
const SPROUT = [
  '................', '................', '................', '................', '................',
  '................', '................', '................', '................',
  '....oo....oo....', '...oggo..oggo...', '...ogGGooGGgo...', '....oGGggGGo....', '......oggo......', '......oGGo......', '......oooo......',
];
const YOUNG = [
  '................', '................', '................', '................', '................',
  '.......oo.......', '......oggo......', '..oo..ogGo..oo..', '.oggo.oGgo.oggo.', '.ogGGooGGooGGgo.',
  '..oGGgoGGogGGo..', '...ooGgGGgGoo...', '.....oGGGGo.....', '......oGGo......', '......oGGo......', '......oooo......',
];
const BERRY = ['.oggo.', 'oRRRRo', 'oRwRRo', 'oQRRQo', '.oQQo.', '..oo..'];
const TOMATO = ['..og..', '.oTTo.', 'oTwTTo', 'oTTTTo', '.oQQo.', '..oo..'];

function cropCanvas(rows, extra) {
  const c = U.canvas(16, 16);
  drawRows(c.ctx, rows, CROP_MAP);
  if (extra) extra(c.ctx);
  return c;
}
Art.makeCrops = function () {
  const seed = U.canvas(16, 16);
  { const g = seed.ctx; for (const [x, y] of [[5, 5], [10, 6], [7, 8], [5, 10], [10, 10]]) { P(g, x, y, '#f3dca0'); P(g, x, y + 1, '#5a3a28'); } }
  const sprout = cropCanvas(SPROUT), young = cropCanvas(YOUNG);
  const crops = {};
  crops.strawberry = [seed, sprout, young, cropCanvas(YOUNG, g => { drawRows(g, BERRY, CROP_MAP, 0, 9); drawRows(g, BERRY, CROP_MAP, 10, 9); drawRows(g, BERRY, CROP_MAP, 5, 3); })];
  crops.tomato = [seed, sprout, cropCanvas(YOUNG, g => { R(g, 12, 2, 2, 13, '#c98c55'); R(g, 12, 2, 1, 13, '#e2ad74'); }),
    cropCanvas(YOUNG, g => { R(g, 12, 1, 2, 14, '#c98c55'); drawRows(g, TOMATO, CROP_MAP, 0, 8); drawRows(g, TOMATO, CROP_MAP, 10, 7); drawRows(g, TOMATO, CROP_MAP, 5, 1); })];
  crops.carrot = [seed, sprout, young, cropCanvas(YOUNG, g => {
    drawRows(g, ['.....oOOOOo.....', '.....oOKOOo.....', '......oOOo......', '......oooo......'], CROP_MAP, 0, 12);
  })];
  // 南瓜
  const pumpkin = (() => {
    const c = U.canvas(16, 16), g = c.ctx;
    drawRows(g, ['.....oo...oo....', '....oggo.oggo...', '....oGGooGGo....'], CROP_MAP, 0, 3);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const dx = (x - 7.5) / 7, dy = (y - 11.5) / 4.2;
      if (dx * dx + dy * dy > 1) continue;
      let col = '#ff9a3c';
      if (x === 4 || x === 8 || x === 11) col = '#e07a2c';
      if ((x === 2 || x === 5) && y < 11) col = '#ffbe6a';
      if (y >= 14) col = '#d0682a';
      P(g, x, y, col);
    }
    R(g, 7, 6, 2, 2, '#6b8a3a');
    return outlined(c);
  })();
  crops.pumpkin = [seed, sprout, young, pumpkin];
  // 向日葵（高）
  const sun = (() => {
    const c = U.canvas(16, 32), g = c.ctx;
    R(g, 7, 12, 2, 20, '#5aa84a'); R(g, 7, 12, 1, 20, '#8fd46a');
    ellFill(g, 4, 21, 3.5, 2, '#5aa84a'); ellFill(g, 4, 20.5, 2.5, 1, '#8fd46a');
    ellFill(g, 11.5, 25, 3.5, 2, '#5aa84a'); ellFill(g, 11.5, 24.5, 2.5, 1, '#8fd46a');
    for (let a = 0; a < 10; a++) {
      const ang = a / 10 * Math.PI * 2;
      ellFill(g, 7.5 + Math.cos(ang) * 4.5, 7 + Math.sin(ang) * 4.5, 1.6, 1.6, a % 2 ? '#ffd23f' : '#ffbf1f');
    }
    ellFill(g, 7.5, 7, 3.5, 3.5, '#7a4a2b');
    P(g, 6, 6, '#5a3420'); P(g, 8, 7, '#5a3420'); P(g, 7, 8, '#9a6a40'); P(g, 6, 5, '#9a6a40');
    return outlined(c);
  })();
  const tall = cropCanvas(YOUNG, g => { R(g, 7, 0, 2, 8, '#5aa84a'); ellFill(g, 7.5, 1.5, 2, 2, '#7cc45a'); });
  crops.sunflower = [seed, sprout, tall, sun];
  return crops;
};

// ---------------------------------------------------------------
//  物品图标
// ---------------------------------------------------------------
Art.makeIcon = function (kind, color) {
  const c = U.canvas(14, 14), g = c.ctx;
  switch (kind) {
    case 'hoe':
      for (let i = 0; i < 10; i++) { P(g, 2 + i, 12 - i, '#c98c55'); P(g, 3 + i, 12 - i, '#8a5a3c'); }
      R(g, 8, 1, 6, 3, '#b8bccc'); R(g, 8, 1, 6, 1, '#ffffff'); R(g, 11, 3, 3, 3, '#8a8ea2');
      break;
    case 'can':
      R(g, 2, 5, 8, 7, '#7fb8e8'); R(g, 3, 6, 2, 4, '#c4e2ff'); R(g, 8, 6, 2, 6, '#5a8ac4');
      R(g, 3, 4, 6, 1, '#5a8ac4');
      P(g, 4, 2, '#5a8ac4'); P(g, 5, 1, '#5a8ac4'); P(g, 6, 1, '#5a8ac4'); P(g, 7, 1, '#5a8ac4'); P(g, 8, 2, '#5a8ac4'); P(g, 8, 3, '#5a8ac4'); P(g, 4, 3, '#5a8ac4');
      for (let i = 0; i < 3; i++) P(g, 10 + i, 8 - i, '#5a8ac4');
      R(g, 12, 3, 2, 3, '#7fb8e8');
      break;
    case 'rod':
      for (let i = 0; i < 11; i++) P(g, 1 + i, 12 - i, i < 4 ? '#6b432d' : '#c98c55');
      R(g, 3, 9, 2, 2, '#b8bccc');
      for (let i = 0; i < 6; i++) P(g, 12, 2 + i, '#e8f4ff');
      P(g, 12, 8, '#ff5a6a'); P(g, 12, 9, '#ffffff');
      break;
    case 'seed': {
      ellFill(g, 6.5, 8.5, 5, 4.5, '#e8d4a8');
      R(g, 4, 3, 6, 2, '#e8d4a8'); R(g, 3, 2, 8, 1, '#e8d4a8');
      R(g, 4, 4, 6, 1, '#b08a5a');
      ellFill(g, 8, 10, 3.5, 3, '#d4bc8c');
      ellFill(g, 6.5, 8.5, 2.2, 2.2, color || '#ff4d6a');
      P(g, 5, 7, '#ffffff');
      break;
    }
    case 'strawberry':
      ellFill(g, 6.5, 7.5, 5, 4, '#ff4d6a'); ellFill(g, 6.5, 10, 3, 2.5, '#ff4d6a'); R(g, 6, 12, 2, 1, '#c42a4a');
      R(g, 9, 6, 2, 5, '#d93a58');
      for (const [x, y] of [[4, 6], [7, 7], [5, 9], [8, 10], [3, 8]]) P(g, x, y, '#ffe08a');
      R(g, 4, 2, 6, 2, '#5aa84a'); P(g, 6, 1, '#5aa84a'); P(g, 3, 3, '#8fd46a');
      break;
    case 'carrot':
      for (let i = 0; i < 8; i++) { R(g, 2 + i, 11 - i, Math.max(1, Math.ceil(i / 2.2)), 2, '#ff9a3c'); }
      R(g, 8, 3, 3, 3, '#ff9a3c'); P(g, 5, 9, '#d9702a'); P(g, 7, 6, '#d9702a');
      R(g, 10, 1, 2, 3, '#5aa84a'); R(g, 11, 2, 2, 2, '#8fd46a'); P(g, 9, 1, '#5aa84a');
      break;
    case 'tomato':
      ellFill(g, 7, 8, 5, 4.5, '#ff5a4a'); ellFill(g, 9, 9, 2.5, 3, '#d93a3a'); P(g, 4, 6, '#ffd0c8'); P(g, 5, 5, '#ffd0c8');
      R(g, 5, 3, 5, 1, '#5aa84a'); R(g, 7, 2, 1, 2, '#5aa84a');
      break;
    case 'sunflower':
      for (let a = 0; a < 10; a++) { const ang = a / 10 * Math.PI * 2; ellFill(g, 7 + Math.cos(ang) * 4, 7 + Math.sin(ang) * 4, 1.5, 1.5, '#ffd23f'); }
      ellFill(g, 7, 7, 3, 3, '#7a4a2b'); P(g, 6, 6, '#a8754f');
      break;
    case 'pumpkin':
      ellFill(g, 7, 8.5, 6, 4.5, '#ff9a3c'); R(g, 4, 5, 1, 8, '#e07a2c'); R(g, 7, 4, 1, 9, '#e07a2c'); R(g, 10, 5, 1, 8, '#e07a2c');
      P(g, 3, 7, '#ffbe6a'); R(g, 6, 2, 2, 2, '#6b8a3a');
      break;
    case 'fish': {
      const col = color || '#8ab4d8';
      ellFill(g, 6, 7, 5, 3, col); ellFill(g, 6, 8.5, 4, 1.5, U.mix(col, '#ffffff', 0.45));
      for (let i = 0; i < 4; i++) R(g, 10 + i, 7 - i, 1, 1 + i * 2, U.mix(col, '#3b2a3a', 0.25));
      P(g, 3, 6, '#3b2a3a'); R(g, 5, 4, 3, 1, U.mix(col, '#3b2a3a', 0.25));
      break;
    }
    case 'boot':
      R(g, 4, 1, 5, 9, '#8a5a3c'); R(g, 4, 9, 9, 4, '#8a5a3c'); R(g, 4, 1, 1, 12, '#a8754f'); R(g, 4, 12, 9, 1, '#5e3a28'); R(g, 3, 1, 7, 1, '#6b432d');
      break;
    case 'shell':
      for (let i = 0; i < 5; i++) R(g, 2 + i, 9 - i * 1.5, 10 - i * 2, 2, i % 2 ? '#ffd6cc' : '#ffb8a8');
      R(g, 5, 10, 4, 2, '#e89a8a');
      break;
    case 'letter':
      R(g, 1, 3, 12, 9, '#fff6e6'); P(g, 6, 7, '#e2577a'); P(g, 7, 7, '#e2577a');
      for (let i = 0; i < 6; i++) { P(g, 1 + i, 3 + i * 0.7, '#d8c4a8'); P(g, 12 - i, 3 + i * 0.7, '#d8c4a8'); }
      break;
  }
  return outlined(c);
};

// ---------------------------------------------------------------
//  小猫
// ---------------------------------------------------------------
const CAT_MAP = { o: OUT, k: '#f4a65a', K: '#d27c34', W: '#fff4e8', e: OUT, n: '#ff8fa3' };
const CAT_TOP = [
  '................',
  '.........o...o..',
  '..o.....oko.oko.',
  '.oko....okkkkko.',
  '.oko....okekeko.',
  '..oko...oWWnWWo.',
  '...ooooookkWWo..',
  '...okkkKkkkkko..',
  '...okKkkKkkWWo..',
  '...oWkkkkkkWWo..',
];
Art.makeCat = function () {
  const mk = (legs, sleep) => {
    const c = U.canvas(16, 12), g = c.ctx;
    let rows = CAT_TOP.slice();
    if (sleep) {
      rows[4] = '.oko....okkkkko.';
      rows = ['................', '................', ...rows.slice(0, 9), '...ooooooooooo..'];
    } else rows = rows.concat(legs);
    drawRows(g, rows.slice(0, 12), CAT_MAP);
    if (sleep) { P(g, 10, 6, OUT); P(g, 12, 6, OUT); }
    return c;
  };
  const stand = mk(['...oWo....oWo...', '...ooo....ooo...']);
  const walk = mk(['....oWo..oWo....', '....ooo..ooo....']);
  const sleep = mk(null, true);
  return { right: [stand, walk], left: [flipped(stand), flipped(walk)], sleep, sleepL: flipped(sleep) };
};

// ---------------------------------------------------------------
//  初始化缓存
// ---------------------------------------------------------------
Art.init = function () {
  Art.trees = { oak: [], cherry: [], pine: [] };
  for (let i = 0; i < 4; i++) {
    Art.trees.oak.push(Art.makeTree('oak', i + 1));
    Art.trees.cherry.push(Art.makeTree('cherry', i + 11));
    Art.trees.pine.push(Art.makeTree('pine', i + 21));
  }
  Art.bushes = [Art.makeBush(1), Art.makeBush(2, 'berry'), Art.makeBush(3, 'pink'), Art.makeBush(4, 'white')];
  Art.rocks = [Art.makeRock(3), Art.makeRock(4), Art.makeRock(6, true)];
  Art.stump = Art.makeStump();
  Art.house = Art.makeHouse();
  Art.lamp = Art.makeLamp();
  Art.mailbox = [Art.makeMailbox(false), Art.makeMailbox(true)];
  Art.bench = Art.makeBenchBack();
  Art.fencePost = Art.makeFencePost();
  Art.sign = Art.makeSign();
  Art.crops = Art.makeCrops();
  Art.cat = Art.makeCat();
  Art.icons = {};
  for (const k of ['hoe', 'can', 'rod', 'strawberry', 'carrot', 'tomato', 'sunflower', 'pumpkin', 'boot', 'shell', 'letter']) Art.icons[k] = Art.makeIcon(k);
  Art.icons.seed_strawberry = Art.makeIcon('seed', '#ff4d6a');
  Art.icons.seed_carrot = Art.makeIcon('seed', '#ff9a3c');
  Art.icons.seed_tomato = Art.makeIcon('seed', '#ff5a4a');
  Art.icons.seed_sunflower = Art.makeIcon('seed', '#ffd23f');
  Art.icons.seed_pumpkin = Art.makeIcon('seed', '#e07a2c');
  if (typeof ArtExtra !== 'undefined') ArtExtra.init();
  if (typeof Interior !== 'undefined') Interior.initArt();
};
