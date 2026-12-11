'use strict';
// =====================================================
//  游戏核心：存档迁移 / 四季 / 玩家 / 种田 / 伐木采矿 / 钓鱼 / 动物NPC / 家具互动 / 渲染
// =====================================================
const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// ------------------- 存档（平滑兼容 v1 -> v2） -------------------
const Save = {
  key: 'cc_save_v1', data: null,
  fresh() {
    return {
      v: 2, created: Date.now(), appearance: null, name: '', day: 1, minutes: 6 * 60 + 30, weather: 'sun',
      scene: 'interior', px: 64, py: 122, dir: 'down', farm: {},
      bag: { seed_strawberry: 8, seed_tulip: 8, seed_carrot: 6, seed_rose: 6, seed_sunflower: 4, fertilizer: 2 },
      coins: 260,
      tools: { hoe: 0, can: 0, axe: 0, pickaxe: 0, rod: 0 },
      quickSlots: ['seed_strawberry', 'seed_tulip', 'seed_carrot', 'seed_rose'],
      ownedFurniture: [], hiddenFurniture: [],
      roomState: { fireOn: true, projOn: false, lightsOn: true },
      npcHearts: { bunny: 0, fox: 0, bear: 0, shiba: 0, maid: 0, witch: 0, miko: 0, ghost: 0 }, npcMetDay: {}, npcGiftedDay: {}, giftLog: {}, seenEvents: {},
      ghostEncounters: 0, driftBottleDay: 0, campfireOn: true,
      partner: { enabled: false, name: '小宝', appearance: { hairStyle: 'twin', hairColor: 2, eyeColor: 3, outfit: 0, bottom: 1, skin: 0 } },
      wishes: [], clearedNodes: {}, fishLog: [], greenhouseDay: 0,
      slot: 0, letterRead: false,
      settings: { volume: 0.7, musicMode: 'loop', sfx: true, ambient: true, bgm: true, vista: 1 },
      stats: { harvest: 0, fish: 0, pets: 0, chop: 0, mine: 0, chests: 0, gifts: 0 },
    };
  },
  load() {
    try { this.data = JSON.parse(localStorage.getItem(this.key)); } catch (e) { this.data = null; }
    const f = this.fresh();
    if (!this.data) { this.data = f; return; }
    const oldV = this.data.v || 1;
    for (const k in f) if (this.data[k] === undefined) this.data[k] = JSON.parse(JSON.stringify(f[k]));
    for (const k in f.settings) if (this.data.settings[k] === undefined) this.data.settings[k] = f.settings[k];
    for (const k in f.roomState) if (this.data.roomState[k] === undefined) this.data.roomState[k] = f.roomState[k];
    for (const k in f.npcHearts) if (this.data.npcHearts[k] === undefined) this.data.npcHearts[k] = 0;
    if (!this.data.npcMetDay || typeof this.data.npcMetDay !== 'object') this.data.npcMetDay = {};
    if (!this.data.npcGiftedDay || typeof this.data.npcGiftedDay !== 'object') this.data.npcGiftedDay = {};
    if (!this.data.giftLog || typeof this.data.giftLog !== 'object') this.data.giftLog = {};
    if (typeof this.data.ghostEncounters !== 'number') this.data.ghostEncounters = 0;
    if (typeof this.data.driftBottleDay !== 'number') this.data.driftBottleDay = 0;
    if (this.data.campfireOn === undefined) this.data.campfireOn = true;
    if (!this.data.partner || typeof this.data.partner !== 'object') this.data.partner = JSON.parse(JSON.stringify(f.partner));
    for (const k in f.tools) if (this.data.tools[k] === undefined) this.data.tools[k] = 0;
    for (const k in f.stats) if (this.data.stats[k] === undefined) this.data.stats[k] = 0;
    if (!Array.isArray(this.data.quickSlots) || this.data.quickSlots.length !== 4) this.data.quickSlots = f.quickSlots.slice();
    // 从 v1 小地图平滑迁移到 v2 大地图（保留照片/音乐/角色/作物/背包）
    if (oldV < 2) {
      const migrated = {};
      for (const key in this.data.farm) {
        const [tx, ty] = key.split(',').map(Number);
        migrated[(tx + 14) + ',' + ty] = this.data.farm[key];
      }
      this.data.farm = migrated;
      for (const k in f.bag) if (!this.data.bag[k]) this.data.bag[k] = f.bag[k];
      if (this.data.scene === 'outdoor') { this.data.px = 464; this.data.py = 280; }
      else { this.data.px = 64; this.data.py = 122; }
      this.data.v = 2;
      this.write();
    }
  },
  write() { try { localStorage.setItem(this.key, JSON.stringify(this.data)); } catch (e) { console.warn(e); } },
};

// ------------------- 音效、脚步声、雨声与海浪环境音合成 -------------------
const SFX = {
  ctx: null, noiseBuf: null, rainNode: null, surfNode: null, _rainMuffled: false, _surfLvl: 0,
  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
      const len = this.ctx.sampleRate * 2;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  _gain(chan = 'sfx') {
    if (typeof AudioMixer !== 'undefined') return AudioMixer.gain(chan);
    return 0.75;
  },
  tone(f0, f1, dur, type = 'sine', vol = 0.12, delay = 0, chan = 'sfx') {
    const c = this.ensure();
    if (!c) return;
    if (chan === 'sfx' && !Save.data.settings.sfx) return;
    if (chan === 'ambient' && !Save.data.settings.ambient) return;
    const gScale = this._gain(chan);
    if (gScale <= 0.002) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * gScale), t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  },
  noise(dur, freq, vol = 0.15, q = 1, delay = 0, chan = 'sfx') {
    const c = this.ensure();
    if (!c) return;
    if (chan === 'sfx' && !Save.data.settings.sfx) return;
    if (chan === 'ambient' && !Save.data.settings.ambient) return;
    const gScale = this._gain(chan);
    if (gScale <= 0.002) return;
    const t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(Math.max(0.0002, vol * gScale), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(c.destination); s.start(t, Math.random() * 1.1, dur + 0.02); s.stop(t + dur + 0.02);
  },
  footstep(mat) {
    if (!Save.data.settings.sfx) return;
    const r = 0.88 + Math.random() * 0.24;
    switch (mat) {
      case 'snow':
        // 清脆松软的踩雪咯吱声（双层高粉感雪粒碎裂 + 柔和低沉踩陷！）
        this.noise(0.085, 2900 * r, 0.16, 1.35, 0);
        this.noise(0.105, 1450 * r, 0.13, 1.1, 0.018);
        this.tone(155 * r, 78, 0.055, 'triangle', 0.055, 0.005);
        break;
      case 'puddle':
        // 雨天踩水花清脆溅水声
        this.noise(0.11, 2100 * r, 0.13, 0.9, 0);
        this.tone(540 * r, 980 * r, 0.05, 'sine', 0.045, 0.015);
        break;
      case 'sand':
        this.noise(0.09, 1650 * r, 0.09, 0.9);
        break;
      case 'wood':
        this.tone(240 * r, 115, 0.045, 'triangle', 0.075);
        this.noise(0.04, 720 * r, 0.06, 1.6);
        break;
      case 'stone':
        this.noise(0.038, 1750 * r, 0.075, 2.2);
        this.tone(420 * r, 220, 0.03, 'triangle', 0.04);
        break;
      default: // grass
        this.noise(0.065, 1150 * r, 0.06, 0.95);
        break;
    }
  },
  play(name) {
    switch (name) {
      case 'hoe': this.noise(0.12, 300, 0.35, 0.8); this.tone(140, 70, 0.1, 'triangle', 0.15); break;
      case 'chop': this.noise(0.10, 460, 0.32, 1.2); this.tone(190, 95, 0.09, 'triangle', 0.16); break;
      case 'pick': this.tone(1480, 980, 0.09, 'square', 0.06); this.noise(0.08, 2400, 0.22, 1.5); break;
      case 'break': this.noise(0.18, 600, 0.3, 0.7); this.tone(240, 120, 0.14, 'triangle', 0.14); break;
      case 'coin': this.tone(988, 988, 0.07, 'square', 0.05); this.tone(1319, 1319, 0.14, 'square', 0.05, 0.07); break;
      case 'upgrade': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, f, 0.16, 'triangle', 0.09, i * 0.09)); break;
      case 'water': this.noise(0.35, 1800, 0.12, 0.6); this.noise(0.25, 900, 0.08, 1, 0.08); break;
      case 'plant': this.tone(520, 780, 0.08, 'sine', 0.08); break;
      case 'harvest': this.tone(660, 990, 0.1, 'square', 0.05); this.tone(990, 1320, 0.12, 'square', 0.05, 0.08); break;
      case 'ui': this.tone(880, 1100, 0.05, 'sine', 0.06); break;
      case 'select': this.tone(700, 700, 0.03, 'square', 0.03); break;
      case 'meow': this.tone(700, 1100, 0.12, 'triangle', 0.08); this.tone(1100, 600, 0.25, 'triangle', 0.08, 0.12); break;
      case 'splash': this.noise(0.3, 1200, 0.18, 0.5); break;
      case 'bite': this.tone(1200, 1200, 0.06, 'square', 0.06); this.tone(1200, 1200, 0.06, 'square', 0.06, 0.1); break;
      case 'catch': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.12, 'square', 0.05, i * 0.08)); break;
      case 'door': this.noise(0.15, 400, 0.2, 2); this.tone(200, 160, 0.12, 'triangle', 0.08, 0.05); break;
      case 'chime': [1047, 1319, 1568, 2093, 1568].forEach((f, i) => this.tone(f, f, 0.35, 'sine', 0.05, i * 0.12)); break;
      case 'tick': this.tone(920, 640, 0.025, 'triangle', 0.032, 0, 'ambient'); break;
      case 'tock': this.tone(740, 520, 0.025, 'triangle', 0.028, 0, 'ambient'); break;
      case 'birthday': {
        const seq = [[392,0],[392,0.28],[440,0.52],[392,0.9],[523,1.3],[494,1.72],[392,2.3],[392,2.58],[440,2.82],[392,3.2],[587,3.6],[523,4.02]];
        seq.forEach(([f, d]) => this.tone(f, f, 0.34, 'triangle', 0.08, d));
        break;
      }
      case 'piano': {
        const melodies = [
          [523, 659, 784, 1047, 880, 784, 659, 523],
          [587, 740, 880, 1175, 988, 880, 740, 587],
          [523, 587, 659, 784, 659, 784, 1047, 784],
        ];
        const m = melodies[Math.floor(Math.random() * melodies.length)];
        m.forEach((f, i) => this.tone(f, f, 0.32, 'triangle', 0.075, i * 0.22));
        break;
      }
      case 'bird': { const b = 2400 + Math.random() * 1200; this.tone(b, b * 1.3, 0.06, 'sine', 0.032, 0, 'ambient'); this.tone(b * 1.1, b * 0.9, 0.07, 'sine', 0.032, 0.09, 'ambient'); if (Math.random() < 0.5) this.tone(b, b * 1.4, 0.05, 'sine', 0.024, 0.2, 'ambient'); break; }
      case 'gull': { const b = 1550 + Math.random() * 350; this.tone(b, b * 0.72, 0.22, 'sine', 0.032, 0, 'ambient'); this.tone(b * 1.05, b * 0.68, 0.18, 'sine', 0.026, 0.28, 'ambient'); break; }
      case 'flutter': { this.noise(0.06, 1500, 0.06, 1.4, 0, 'ambient'); this.noise(0.06, 1800, 0.05, 1.4, 0.07, 'ambient'); this.tone(2200, 2900, 0.04, 'sine', 0.02, 0.02, 'ambient'); break; }
      case 'plop': { this.tone(420, 780, 0.07, 'sine', 0.045, 0, 'ambient'); this.noise(0.05, 1600, 0.04, 1.2, 0.03, 'ambient'); break; }
      case 'bell': { [523, 659, 784, 1047].forEach((f, i) => { this.tone(f, f * 0.998, 1.1, 'sine', 0.09, i * 0.24); this.tone(f * 2, f * 2, 0.55, 'triangle', 0.028, i * 0.24); }); break; }
      case 'newday': [392, 523, 659, 784].forEach((f, i) => this.tone(f, f, 0.3, 'sine', 0.06, i * 0.15)); break;
    }
  },
  setRain(on, muffled = false) {
    const c = this.ensure(); if (!c) return;
    this._rainMuffled = !!muffled;
    const ambG = Save.data.settings.ambient ? this._gain('ambient') : 0;
    const active = !!(on && ambG > 0.002);
    if (active) {
      if (!this.rainNode) {
        // 双层真实雨声：温暖低频雨幕 + 细密屋檐/叶片高频雨滴沙沙声！
        const s1 = c.createBufferSource(); s1.buffer = this.noiseBuf; s1.loop = true;
        const f1 = c.createBiquadFilter(); f1.type = 'lowpass'; f1.frequency.value = muffled ? 520 : 1250;
        const g1 = c.createGain(); g1.gain.value = 0.0001;
        s1.connect(f1).connect(g1).connect(c.destination); s1.start();

        const s2 = c.createBufferSource(); s2.buffer = this.noiseBuf; s2.loop = true;
        const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = muffled ? 1400 : 3400; f2.Q.value = 0.7;
        const g2 = c.createGain(); g2.gain.value = 0.0001;
        s2.connect(f2).connect(g2).connect(c.destination); s2.start(0, 0.7);
        this.rainNode = { s1, s2, f1, f2, g1, g2 };
      }
      const t = c.currentTime;
      this.rainNode.f1.frequency.setTargetAtTime(muffled ? 520 : 1320, t, 0.25);
      this.rainNode.f2.frequency.setTargetAtTime(muffled ? 1450 : 3600, t, 0.25);
      this.rainNode.g1.gain.setTargetAtTime((muffled ? 0.032 : 0.068) * ambG, t, 0.3);
      this.rainNode.g2.gain.setTargetAtTime((muffled ? 0.009 : 0.028) * ambG, t, 0.3);
    } else if (this.rainNode) {
      try { this.rainNode.s1.stop(); this.rainNode.s2.stop(); } catch (e) {}
      this.rainNode = null;
    }
  },
  setOceanSurf(level) {
    const c = this.ensure(); if (!c) return;
    this._surfLvl = U.clamp(level || 0, 0, 1);
    const ambG = Save.data.settings.ambient ? this._gain('ambient') : 0;
    const eff = this._surfLvl * ambG;
    if (eff > 0.005) {
      if (!this.surfNode) {
        const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
        const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 540;
        const lfo = c.createOscillator(); lfo.frequency.value = 0.16;
        const lfoG = c.createGain(); lfoG.gain.value = 220;
        lfo.connect(lfoG).connect(f.frequency);
        const g = c.createGain(); g.gain.value = 0.0001;
        s.connect(f).connect(g).connect(c.destination);
        s.start(0, 0.3); lfo.start();
        this.surfNode = { s, lfo, f, g };
      }
      this.surfNode.g.gain.setTargetAtTime(0.052 * eff, c.currentTime, 0.35);
    } else if (this.surfNode) {
      try { this.surfNode.s.stop(); this.surfNode.lfo.stop(); } catch (e) {}
      this.surfNode = null;
    }
  },
  applyVolumes() {
    this.updateAmbient();
  },
  updateAmbient() {
    if (!Save.data || !Game.map || Game.mode === 'title' || Game.mode === 'loading') return;
    const mn = Game.map.name;
    const isRain = Save.data.weather === 'rain' && Game.season().id !== 'winter';
    const inUnderground = mn === 'cave' || mn === 'mine';
    const inBuilding = mn === 'interior' || mn === 'cafe' || mn === 'greenhouse' || mn === 'observatory' || mn === 'clocktower';
    this.setRain(isRain && !inUnderground, inBuilding);
    // 海浪潮汐声：在南部海滩、海风咖啡馆、或三处看海全景时温柔响起！
    let surf = 0;
    if (Game.mode === 'panorama' && (Game.panoMode === 'oceanEast' || Game.panoMode === 'oceanWest' || Game.panoMode === 'oceanSouth' || Game.panoMode === 'ocean')) surf = 0.9;
    else if (mn === 'cafe') surf = 0.35;
    else if (mn === 'outdoor' && Game.player.y > 1080) surf = U.clamp((Game.player.y - 1080) / 260, 0, 0.85);
    this.setOceanSurf(surf);
  },
};

// ------------------- 游戏主控 -------------------
const $ = id => document.getElementById(id);
const Game = {
  t: 0, last: 0, mode: 'loading', panoMode: 'lake', panoHourOverride: null, zoom: 1, camX: 0, camY: 0, camOverride: null, busy: false, talkingNpc: null,
  keys: {}, particles: [], footprints: [], maps: {}, interactAnim: null, _stepAcc: 0, _stepSide: 1, _ambAcc: 0, _tickAcc: 0, _tickOdd: false, _breathAcc: 0,
  player: { x: 64, y: 122, dir: 'down', moving: false, anim: 0, action: 0, actionItem: null, sit: null, fishing: null, blink: 0 },
  cat: { x: 540, y: 310, dir: 1, state: 'idle', t: 2, tx: 540, ty: 310, anim: 0 },

  hour() { return Save.data.minutes / 60; },
  seasonIdx() { return Math.floor((Save.data.day - 1) / DAYS_PER_SEASON) % 4; },
  season() { return SEASONS[this.seasonIdx()]; },
  seasonDay() { return ((Save.data.day - 1) % DAYS_PER_SEASON) + 1; },
  year() { return Math.floor((Save.data.day - 1) / (DAYS_PER_SEASON * 4)) + 1; },
  hotbarItems() { return [...TOOLS, ...Save.data.quickSlots]; },
  hotbarItem(i = Save.data.slot) { return this.hotbarItems()[i] || null; },
  toolTier(id) { return (Save.data.tools && Save.data.tools[id]) || 0; },

  async boot() {
    this.canvas = $('game');
    this.ctx = this.canvas.getContext('2d');
    this.lightC = U.canvas(10, 10);
    Save.load();
    Art.init();
    if (typeof ArtExtra !== 'undefined' && !Art.stalls) ArtExtra.init();
    if (typeof ArtContent !== 'undefined') ArtContent.init();
    if (typeof ArtHD !== 'undefined') ArtHD.init();
    Art.setSeason(this.seasonIdx());
    this.maps.outdoor = World.buildOutdoor(this.seasonIdx());
    this.maps.interior = World.buildInterior();
    this.maps.cave = World.buildCave();
    this.maps.mine = World.buildMine();
    if (World.buildGreenhouse) this.maps.greenhouse = World.buildGreenhouse();
    if (World.buildCafe) this.maps.cafe = World.buildCafe();
    if (World.buildObservatory) this.maps.observatory = World.buildObservatory();
    if (World.buildClockTower) this.maps.clocktower = World.buildClockTower();
    World.refreshInterior(this.maps.interior, Save.data.ownedFurniture, Save.data.hiddenFurniture);
    this.syncClearedNodes();
    if (typeof NPCSched !== 'undefined') NPCSched.syncAll(this.maps.outdoor, Save.data.day, Save.data.minutes, this.season().id, Save.data.weather);
    if (typeof Ecology !== 'undefined') Ecology.init(this.maps.outdoor);
    await DB.open();
    Music.init();
    TV.load();
    await Promise.all([Music.load(), Photos.load()]);
    UI.init();
    if (typeof Portraits !== 'undefined') Portraits.init();
    if (typeof MadokaEvent !== 'undefined') MadokaEvent.init();
    if (typeof TouchCtrl !== 'undefined') TouchCtrl.init();
    Closeup.init();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.bindInput();
    const d = Save.data;
    this.map = this.maps[d.scene] || this.maps.interior;
    Object.assign(this.player, { x: d.px, y: d.py, dir: d.dir });
    if (World.isSolid(this.map, this.player.x, this.player.y - 2)) Object.assign(this.player, this.map.spawnBed || this.map.spawnDoor);
    this.applyAppearance();
    if (typeof Coop !== 'undefined') Coop.init();
    this.snapCamera();
    this.mode = 'title';
    UI.showTitle(!!d.appearance);
    $('loading').classList.add('hidden');
    setInterval(() => { if (this.mode === 'play' || this.mode === 'closeup' || this.mode === 'panorama') this.saveState(); }, 15000);
    window.addEventListener('beforeunload', () => this.saveState());
    requestAnimationFrame(ts => { this.last = ts; this.loop(ts); });
  },

  syncClearedNodes() {
    const cl = Save.data.clearedNodes || {};
    const day = Save.data.day;
    for (const k in cl) if (cl[k] <= day) delete cl[k];
    for (const m of [this.maps.outdoor, this.maps.cave, this.maps.mine]) {
      if (!m) continue;
      m.solid.set(m.baseSolid);
      for (const o of m.objects) {
        if (!o.nid) continue;
        o.cleared = !!cl[o.nid];
        if (!o.cleared) {
          o.hp = o.maxHp;
          if (o.tx !== undefined) m.solid[o.ty * m.tw + o.tx] = 1;
        }
      }
    }
  },

  async start() {
    SFX.ensure();
    UI.hideTitle();
    if (!Save.data.appearance) {
      this.mode = 'creator';
      await UI.openCreator(true);
      this.applyAppearance();
    }
    await this.fadeTo(1, 240);
    this.mode = 'play';
    this.resize();
    this.snapCamera();
    $('ui').classList.remove('hide');
    UI.updateHUD(); UI.renderHotbar(); UI.updateMusic(); UI.updateTV(); UI.updateVistaBadge();
    if (typeof AudioMixer !== 'undefined') AudioMixer.applyAll();
    SFX.updateAmbient();
    if (typeof BGM !== 'undefined') BGM.sync();
    await this.fadeTo(0, 360);
    if (!Save.data.letterRead) setTimeout(() => UI.toast('门外的信箱好像有一封信…', 5000), 1500);
    if (!localStorage.getItem('cc_help_seen')) { localStorage.setItem('cc_help_seen', '1'); setTimeout(() => UI.openHelp(), 600); }
  },
  applyAppearance() {
    this.sprites = Art.buildCharacter(Save.data.appearance || Art.defaultAppearance());
  },
  saveState() {
    const d = Save.data, p = this.player;
    if (!p.sit && !p.fishing) { d.px = Math.round(p.x); d.py = Math.round(p.y); d.dir = p.dir; }
    d.scene = this.map.name;
    Save.write();
  },
  resize() {
    const iw = Math.max(320, innerWidth || 0), ih = Math.max(180, innerHeight || 0);
    // 兼顾竖屏手机与桌面宽屏：按宽高较小比例计算像素倍率，避免窄屏手机横向过度放大！
    const basePS = Math.max(2, Math.round(Math.min(ih / 255, iw / 205)));
    const vista = (Save.data && Save.data.settings && Save.data.settings.vista !== undefined) ? Save.data.settings.vista : 1;
    const isOutdoorPlay = this.map && this.map.name === 'outdoor' && (this.mode === 'play' || this.mode === 'transition');
    let ps = basePS;
    if (isOutdoorPlay) {
      if (vista === 1) ps = Math.max(iw < 480 ? 1.75 : 2, basePS - 1);
      else if (vista === 2) ps = basePS >= 4 ? 2 : 1.5;
    }
    this.PS = ps;
    this.HD = 2; // Hi-Bit 2x 原生高精细画布（建筑 2x、全景 4 倍像素密度！）
    this.W = Math.max(160, Math.ceil(iw / ps)); this.H = Math.max(90, Math.ceil(ih / ps));
    this.canvas.width = this.W * this.HD; this.canvas.height = this.H * this.HD;
    this.canvas.style.width = Math.ceil(this.W * ps) + 'px'; this.canvas.style.height = Math.ceil(this.H * ps) + 'px';
    this.ctx.imageSmoothingEnabled = false;
    this.lightC.width = this.W * this.HD; this.lightC.height = this.H * this.HD;
    if (typeof UI !== 'undefined' && UI.updateVistaBadge) UI.updateVistaBadge();
  },
  cycleVista() {
    if (this.mode !== 'play') return;
    if (!this.map || this.map.name !== 'outdoor') {
      UI.toast('走出小屋到室外，就能切换「开阔远景 / 宏大俯瞰」大视野啦 🔭', 2400);
      return;
    }
    const cur = Save.data.settings.vista ?? 1;
    const next = (cur + 1) % 3;
    Save.data.settings.vista = next;
    Save.write();
    this.resize();
    this.snapCamera();
    SFX.play('select');
    const labels = ['🔍 视野：亲切近景（细节特写）', '🔭 视野：开阔远景（推荐 · 兼顾精致与广阔）', '🦅 视野：宏大俯瞰（一览山海花田全景！）'];
    UI.toast(labels[next], 2200);
  },

  // ------------------- 输入 -------------------
  typing() { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA'); },
  bindInput() {
    window.addEventListener('keydown', e => {
      if (this.typing()) return;
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) e.preventDefault();
      if (e.repeat && !['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) return;
      this.keys[k] = true;
      this.onKey(k, e);
    });
    window.addEventListener('keyup', e => { this.keys[e.key.toLowerCase()] = false; });
    window.addEventListener('blur', () => { this.keys = {}; });
    this.canvas.addEventListener('mousedown', e => {
      if (typeof TouchCtrl !== 'undefined' && TouchCtrl.recentTouch()) return;
      if (this.mode === 'title') return;
      if (this.mode === 'panorama') {
        if ($('chat-bar') && !$('chat-bar').classList.contains('hidden')) { UI.closeChatBar(); return; }
        this.standFromPanorama();
        return;
      }
      if (this.mode !== 'play' || UI.blocking()) return;
      if (e.button === 0) this.useTool();
      if (e.button === 2) this.interact();
    });
    this.canvas.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('wheel', e => {
      if (this.mode !== 'play' || UI.blocking()) return;
      this.selectSlot((Save.data.slot + (e.deltaY > 0 ? 1 : -1) + 9) % 9);
    }, { passive: true });
  },
  onKey(k) {
    if (typeof MadokaEvent !== 'undefined' && MadokaEvent.isOpen()) return;
    if (typeof Portraits !== 'undefined' && Portraits.isOpen()) return;
    if (UI.dialogOpen()) { if (k === 'e' || k === ' ' || k === 'enter' || k === 'escape' || k === 'f') UI.advanceDialog(); return; }
    if (k === 'escape') {
      if (UI.closeTop()) return;
      if (this.mode === 'closeup') {
        const pi = $('ph-img');
        if (Closeup.kind === 'photo' && pi.classList.contains('zoom')) { pi.classList.remove('zoom'); return; }
        this.closeCloseup(); return;
      }
      if (this.mode === 'panorama') { this.standFromPanorama(); return; }
      if (this.mode === 'play') { UI.openMenu(); return; }
    }
    if (this.mode === 'closeup') return;
    if (this.mode === 'panorama') {
      if (k === 't') { UI.openChatBar(); return; }
      if (k === 'e' || k === ' ' || k === 'f' || k === 'enter') { this.standFromPanorama(); return; }
      if (k === '1') UI.setPanoTime(null);
      else if (k === '2') UI.setPanoTime(5.55);
      else if (k === '3') UI.setPanoTime(11.0);
      else if (k === '4') UI.setPanoTime(18.15);
      else if (k === '5') UI.setPanoTime(22.5);
      return;
    }
    if (this.mode === 'title') { if (k === 'enter' || k === ' ') UI.titleStart(); return; }
    if (this.mode !== 'play') return;
    if (k === 'b' || k === 'i') { UI.toggleBag(); return; }
    if (k === 'tab') { UI.toggleMap(); return; }
    if (k === 'h' || k === 'f1') { UI.openHelp(); return; }
    if (UI.blocking()) return;
    if (k === 'e' || k === 'f') this.interact();
    if (k === ' ' || k === 'j') this.useTool();
    if (k === 'm') { if (Music.list.length) Music.toggle(); else UI.toast('唱片机里还没有歌，进屋去添加吧'); }
    if (k === 'l' && this.map.name === 'interior') { this.toggleRoomLights(); return; }
    if (k === 't') { UI.openChatBar(); return; }
    if (k === 'z') { this.cycleVista(); return; }
    if (k >= '1' && k <= '9') this.selectSlot(+k - 1);
  },
  selectSlot(i) { Save.data.slot = U.clamp(i, 0, 8); UI.renderHotbar(); SFX.play('select'); },
  equipQuick(itemId) {
    const qs = Save.data.quickSlots;
    const ex = qs.indexOf(itemId);
    if (ex >= 0) { this.selectSlot(5 + ex); return; }
    const emptyIdx = qs.findIndex(k => !k || !(Save.data.bag[k] > 0));
    const target = emptyIdx >= 0 ? emptyIdx : (Save.data.slot >= 5 ? Save.data.slot - 5 : 0);
    qs[target] = itemId;
    this.selectSlot(5 + target);
    Save.write();
  },

  // ------------------- 主循环 -------------------
  loop(ts) {
    const dt = Math.min(0.05, (ts - this.last) / 1000);
    this.last = ts;
    this.t += dt;
    try { this.update(dt); this.render(dt); } catch (e) { console.error(e); }
    requestAnimationFrame(t => this.loop(t));
  },
  update(dt) {
    const running = ['play', 'closeup', 'panorama'].includes(this.mode) && !UI.paused();
    if (running) this.advanceTime(dt);
    if (this.mode === 'play' && !UI.blocking()) this.updatePlayer(dt);
    if (this.mode === 'play' || this.mode === 'transition' || this.mode === 'panorama') {
      if (typeof Coop !== 'undefined') Coop.update(dt);
    }
    if (typeof TV !== 'undefined' && TV.playing && this.mode !== 'title' && this.mode !== 'loading') {
      TV.sampleFrame(this.t, dt);
    }
    if (this.mode === 'play' || this.mode === 'transition') {
      this.updateCat(dt);
      this.updateNPCs(dt, running);
      if (this.map && this.map.name === 'outdoor' && typeof Ecology !== 'undefined') {
        Ecology.update(this.map, dt, this.player, this.hour(), this.season().id, Save.data.weather, this.t);
      }
      this.updateParticles(dt);
      this.updateFootprints(dt);
      this.updateCamera(dt);
      this.updatePrompt();
    }
    if (typeof TouchCtrl !== 'undefined') TouchCtrl.syncUI();
    // 物理互动演出倒计时（抱抱 / 贴贴 / 送花 / 蹲下摸猫）
    if (this.interactAnim) {
      const a = this.interactAnim;
      a.t += dt;
      if (a.kind === 'hug' && a.peer && a.t < a.dur * 0.85) {
        // 抱抱时两人柔和贴近相拥！
        const targetDist = 9;
        const midX = (a.p0x + a.t0x) / 2, midY = (a.p0y + a.t0y) / 2;
        const sign = a.p0x <= a.t0x ? -1 : 1;
        const k = Math.min(1, dt * 10);
        this.player.x += (midX + sign * (targetDist / 2) - this.player.x) * k;
        this.player.y += (midY - this.player.y) * k;
        if (a.peer.isBot) {
          a.peer.x += (midX - sign * (targetDist / 2) - a.peer.x) * k;
          a.peer.y += (midY - a.peer.y) * k;
        }
        this.player.dir = sign < 0 ? 'right' : 'left';
        a.peer.dir = sign < 0 ? 'left' : 'right';
        if (Math.random() < dt * 4.5) this.spawn('heart', midX + (Math.random() - 0.5) * 14, midY - 26);
      } else if (a.kind === 'flower' && Math.random() < dt * 4) {
        this.spawn('petal', (this.player.x + (a.peer ? a.peer.x : this.player.x)) / 2 + (Math.random() - 0.5) * 12, this.player.y - 18);
      } else if (a.kind === 'pet' && Math.random() < dt * 3.5) {
        this.spawn('heart', this.cat.x + (Math.random() - 0.5) * 10, this.cat.y - 13);
      }
      if (a.t >= a.dur) this.interactAnim = null;
    }
    // 定期同步环境音（雨声室内外闷音、海浪声、区域切换 BGM、钟楼滴答声！）
    this._ambAcc += dt;
    if (this._ambAcc >= 0.45) {
      this._ambAcc = 0;
      SFX.updateAmbient();
      if (typeof BGM !== 'undefined' && this.mode === 'play') BGM.sync();
    }
    if (this.mode === 'play' && this.map && this.map.name === 'clocktower' && Save.data.settings.ambient) {
      this._tickAcc += dt;
      if (this._tickAcc >= 0.92) {
        this._tickAcc = 0;
        this._tickOdd = !this._tickOdd;
        SFX.play(this._tickOdd ? 'tick' : 'tock');
      }
    }
    // 冬日室外可见白雾哈气！
    if (this.mode === 'play' && this.map && this.map.name === 'outdoor' && this.season().id === 'winter') {
      this._breathAcc += dt;
      if (this._breathAcc >= 2.6) {
        this._breathAcc = 0;
        const p = this.player, v = DIRV[p.dir];
        this.spawn('breath', p.x + v[0] * 4, p.y - 16);
        if (typeof Coop !== 'undefined') {
          for (const peer of Coop.peers.values()) {
            if (peer.scene === 'outdoor') this.spawn('breath', peer.x + (DIRV[peer.dir || 'down'][0]) * 4, peer.y - 16);
          }
        }
      }
    }
    if (this.mode === 'play' && Math.random() < dt * 0.25 && this.map.name === 'outdoor' && this.hour() > 5.5 && this.hour() < 18 && Save.data.weather !== 'rain' && this.season().id !== 'winter' && Save.data.settings.ambient) {
      SFX.play(this.player.y > 1180 ? 'gull' : 'bird');
    }
  },
  advanceTime(dt) {
    const d = Save.data;
    const prevH = Math.floor(d.minutes / 10);
    const prevHr = Math.floor(d.minutes / 60);
    d.minutes += dt / (CONFIG.secondsPerGameMinute || 1);
    if (Math.floor(d.minutes / 10) !== prevH) UI.updateHUD();
    if (Math.floor(d.minutes / 60) !== prevHr && typeof BGM !== 'undefined') BGM.sync();
    if (d.minutes >= 26 * 60 && this.mode === 'play' && !this.busy) this.passOut();
  },
  updateNPCs(dt, running = true) {
    if (this.maps.outdoor && typeof NPCSched !== 'undefined' && running) {
      NPCSched.update(this.maps.outdoor, dt, Save.data.day, Save.data.minutes, this.season().id, Save.data.weather, this.talkingNpc);
    }
    if (running) this.updateGhost(dt);
    if (this.map && this.map.name === 'outdoor' && this.map.campfire && Save.data.campfireOn !== false && Math.random() < dt * 2.8) {
      this.spawn('sparkle', this.map.campfire.x + (Math.random() - 0.5) * 10, this.map.campfire.y - 10, { color: Math.random() < 0.5 ? '#ffd452' : '#ff8a38' });
    }
    if (this.map && this.map.objects) {
      for (const o of this.map.objects) if (o.hitT > 0) o.hitT = Math.max(0, o.hitT - dt);
    }
  },
  isGhostNight() {
    const h = this.hour();
    return h >= 19.5 || h < 5.0;
  },
  updateGhost(dt) {
    const out = this.maps.outdoor;
    if (!out || !out.ghost) return;
    const g = out.ghost;
    g.blink -= dt;
    if (g.blink < -0.14) g.blink = 2.4 + Math.random() * 3.0;
    const isNight = this.isGhostNight();
    if (!isNight) {
      g.state = 'hidden';
      g.alpha = 0;
      g.cooldown = 0;
      return;
    }
    const inOutdoor = this.map && this.map.name === 'outdoor';
    const dist = inOutdoor ? Math.hypot(this.player.x - g.x, this.player.y - g.y) : 9999;

    if (g.state === 'hidden') {
      if (g.cooldown > 0) g.cooldown = Math.max(0, g.cooldown - dt);
      // 逃跑冷却结束且玩家稍微退开（或从室内/别处回来）时重新在瞭望塔下轻轻浮现！
      const homeDist = inOutdoor ? Math.hypot(this.player.x - g.homeX, this.player.y - g.homeY) : 9999;
      if (g.cooldown <= 0 && homeDist > 135) {
        g.x = g.homeX; g.y = g.homeY; g.dir = 'down';
        g.state = 'idle'; g.alpha = 0.05; g.fleeT = 0;
      }
      return;
    }

    if (g.state === 'idle') {
      g.alpha = Math.min(0.88, g.alpha + dt * 0.9);
      if (inOutdoor && Math.random() < dt * 2.2) {
        this.spawn('sparkle', g.x + (Math.random() - 0.5) * 20, g.y - 16 + (Math.random() - 0.5) * 14, { color: Math.random() < 0.5 ? '#96ebff' : '#d8c8ff' });
      }
      if (inOutdoor && this.mode === 'play' && !UI.blocking()) {
        const enc = Save.data.ghostEncounters || 0;
        if (enc < 3 && dist < 72) {
          // 胆小受惊逃跑演出（满 3 次偶遇后才允许接近！）
          const nextEnc = enc + 1;
          Save.data.ghostEncounters = nextEnc;
          g.state = 'flee';
          g.fleeT = 0;
          g.dir = this.player.x > g.x ? 'left' : 'right';
          SFX.play('chime');
          for (let k = 0; k < 14; k++) {
            this.spawn('sparkle', g.x + (Math.random() - 0.5) * 22, g.y - 14 + (Math.random() - 0.5) * 18, { color: k % 2 ? '#8ce8ff' : '#e0d4ff' });
          }
          if (nextEnc === 1) {
            UI.toast('👻 幽灵娘：「呀——！！人、人类走过来了！对不起请别抓我——！」（胆小逃跑 · 偶遇 1/3）', 4200);
          } else if (nextEnc === 2) {
            UI.toast('👻 幽灵娘：「呜哇！又、又是你……你没有带驱魔符吧？我、我还是先躲起来好了……！」（偶遇 2/3）', 4200);
          } else {
            // 第 3 次偶遇后，她鼓起勇气留下一点月影幽灯微光，下次回来即可正式搭话交朋友！
            Save.data.bag.ghost_lantern = (Save.data.bag.ghost_lantern || 0) + 1;
            this.popItem(g.x, g.y - 26, Art.icons.ghost_lantern);
            UI.toast('✨ 幽灵娘：「欸？你三次都没有追过来……好像并不可怕？等我深呼吸一下，下次我试着不跑了……」（达成 3/3！获得月影幽灯，退远片刻再来就能接近她啦！）', 5200, Art.icons.ghost_lantern);
          }
          Save.write();
        } else if (enc >= 3 && dist < 85) {
          // 熟络后看到你靠近会害羞地转向你并冒出小小温柔星光
          g.dir = NPCSched.vecDir(this.player.x - g.x, this.player.y - g.y);
          if (dist < 42 && Math.random() < dt * 1.4) this.spawn('heart', g.x + (Math.random() - 0.5) * 14, g.y - 26);
        }
      }
      return;
    }

    if (g.state === 'flee') {
      g.fleeT += dt;
      // 慌张朝瞭望塔上方半空飘逃并淡出化为冰蓝鬼火！
      const awayX = (g.x - this.player.x) >= 0 ? 1 : -1;
      g.x += awayX * 52 * dt;
      g.y -= 58 * dt;
      g.alpha = Math.max(0, 0.88 - g.fleeT * 0.72);
      if (inOutdoor && Math.random() < dt * 18) {
        this.spawn('sparkle', g.x + (Math.random() - 0.5) * 12, g.y - 14, { color: '#96ecff' });
      }
      if (g.fleeT >= 1.25 || g.alpha <= 0.02) {
        g.state = 'hidden';
        g.alpha = 0;
        g.cooldown = 10; // 10 秒后且玩家稍微退开再回来即可再次偶遇！
      }
    }
  },
  updatePlayer(dt) {
    const p = this.player;
    if (p.action > 0) p.action -= dt;
    p.blink -= dt;
    if (p.blink < -0.12) p.blink = 2 + Math.random() * 3;
    if (p.fishing) { this.updateFishing(dt); return; }
    let dx = 0, dy = 0;
    const K = this.keys;
    if (K['a'] || K['arrowleft']) dx -= 1;
    if (K['d'] || K['arrowright']) dx += 1;
    if (K['w'] || K['arrowup']) dy -= 1;
    if (K['s'] || K['arrowdown']) dy += 1;
    let sprinting = !!K['shift'];
    if (typeof TouchCtrl !== 'undefined' && (TouchCtrl.dx || TouchCtrl.dy)) {
      dx += TouchCtrl.dx;
      dy += TouchCtrl.dy;
      if (TouchCtrl.sprint) sprinting = true;
    }
    if (p.sit) { if (Math.hypot(dx, dy) > 0.25) this.standUp(); return; }
    p.moving = Math.hypot(dx, dy) > 0.05;
    if (p.moving && p.action <= 0) {
      if (Math.abs(dx) > Math.abs(dy) || (dx && p.dir !== 'up' && p.dir !== 'down' && dy === 0)) p.dir = dx < 0 ? 'left' : 'right';
      else if (dy) p.dir = dy < 0 ? 'up' : 'down';
      if (dx && dy) { if (!((p.dir === 'left' && dx < 0) || (p.dir === 'right' && dx > 0) || (p.dir === 'up' && dy < 0) || (p.dir === 'down' && dy > 0))) p.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); }
      const len = Math.hypot(dx, dy);
      const sp = (sprinting ? 115 : 74) * dt;
      const mx = dx / len * sp, my = dy / len * sp;
      if (!this.blocked(p.x + mx, p.y)) p.x += mx;
      else if (!dy) { if (!this.blocked(p.x + mx, p.y - 4)) p.y -= 32 * dt; else if (!this.blocked(p.x + mx, p.y + 4)) p.y += 32 * dt; }
      if (!this.blocked(p.x, p.y + my)) p.y += my;
      else if (!dx) { if (!this.blocked(p.x - 4, p.y + my)) p.x -= 32 * dt; else if (!this.blocked(p.x + 4, p.y + my)) p.x += 32 * dt; }
      p.anim += dt * (sprinting ? 11 : 8);
      // 地形感知脚步声（冬日清脆踩雪声 / 雨天水花 / 沙滩沙沙 / 木板 / 石砖 / 草地）+ 雪地与沙滩脚印！
      this._stepAcc += dt * (sprinting ? 1.55 : 1.0);
      if (this._stepAcc >= 0.31) {
        this._stepAcc = 0;
        this._stepSide = -this._stepSide;
        const mat = this.surfaceAt(p.x, p.y);
        SFX.footstep(mat);
        if (mat === 'snow' || mat === 'sand') {
          this.addFootprint(p.x + this._stepSide * 2.2, p.y - 1, mat);
        } else if (mat === 'puddle') {
          this.spawn('water', p.x + this._stepSide * 2, p.y - 1);
          this.spawn('splashring', p.x, p.y);
        }
      }
      for (const it of this.map.interact) {
        if (it.auto && it.auto === p.dir && p.x >= it.x && p.x < it.x + it.w && p.y >= it.y && p.y < it.y + it.h) { this.doAction(it); break; }
      }
    } else { p.anim = 0; this._stepAcc = 0.22; }
  },
  surfaceAt(x, y) {
    const m = this.map;
    if (!m) return 'grass';
    if (m.name === 'interior' || m.name === 'cafe' || m.name === 'clocktower') return 'wood';
    if (m.name === 'greenhouse' || m.name === 'observatory' || m.name === 'cave' || m.name === 'mine') return 'stone';
    // 室外：检查桥 / 码头 / 栈桥木板
    const inRect = r => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
    if (inRect(m.bridge) || inRect(m.dock) || inRect(m.seaPier) || inRect(m.westPier) || inRect(m.eastPier)) return 'wood';
    const k = m.kindAt ? m.kindAt(x, y) : 0;
    if (this.season().id === 'winter') return k === 2 && y > 1160 ? 'sand' : 'snow';
    if (Save.data.weather === 'rain' && (k === 0 || k === 1)) return Math.random() < 0.55 ? 'puddle' : 'grass';
    if (k === 2) return 'sand';
    if (k === 1) return 'stone';
    return 'grass';
  },
  addFootprint(x, y, mat) {
    this.footprints.push({ x, y, mat, life: 9.5, max: 9.5 });
    if (this.footprints.length > 90) this.footprints.shift();
  },
  updateFootprints(dt) {
    for (const f of this.footprints) f.life -= dt;
    if (this.footprints.length) this.footprints = this.footprints.filter(f => f.life > 0);
    // 伴侣走在雪地/沙滩上也会留下甜甜的双人并行小脚印！
    if (this.map && this.map.name === 'outdoor' && typeof Coop !== 'undefined') {
      for (const peer of Coop.peers.values()) {
        if (peer.scene === 'outdoor' && peer.moving && Math.random() < dt * 3.4) {
          const mat = this.surfaceAt(peer.x, peer.y);
          if (mat === 'snow' || mat === 'sand') this.addFootprint(peer.x + (Math.random() - 0.5) * 4, peer.y - 1, mat);
        }
      }
    }
  },
  drawFootprints(g) {
    if (!this.footprints.length || !this.map || this.map.name !== 'outdoor') return;
    for (const f of this.footprints) {
      const a = Math.min(0.55, (f.life / f.max) * 0.72);
      g.fillStyle = f.mat === 'snow' ? `rgba(116,144,186,${a.toFixed(2)})` : `rgba(164,126,88,${a.toFixed(2)})`;
      g.fillRect(Math.round(f.x) - 1, Math.round(f.y), 2, 2);
    }
  },
  triggerInteractAnim(kind, peer = null) {
    const p = this.player;
    this.interactAnim = {
      kind, peer, t: 0, dur: kind === 'hug' ? 1.55 : kind === 'pet' ? 1.05 : 1.3,
      p0x: p.x, p0y: p.y, t0x: peer ? peer.x : p.x, t0y: peer ? peer.y : p.y,
    };
    if (peer) {
      p.dir = peer.x >= p.x ? 'right' : 'left';
      peer.dir = peer.x >= p.x ? 'left' : 'right';
    }
  },
  blocked(x, y) {
    const m = this.map;
    return World.isSolid(m, x - 5, y - 4) || World.isSolid(m, x + 5, y - 4) || World.isSolid(m, x - 5, y) || World.isSolid(m, x + 5, y);
  },
  facingTile() {
    const p = this.player, v = DIRV[p.dir];
    return [Math.floor(p.x / TILE) + v[0], Math.floor((p.y - 3) / TILE) + v[1]];
  },
  toolTiles(tx, ty, tier) {
    const v = DIRV[this.player.dir];
    if (tier <= 0) return [[tx, ty]];
    if (tier === 1) return [[tx, ty], [tx + v[0], ty + v[1]]];
    if (tier === 2) return [[tx, ty], [tx + v[0], ty + v[1]], [tx + v[0] * 2, ty + v[1] * 2]];
    const cx = tx + v[0], cy = ty + v[1], out = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) out.push([cx + dx, cy + dy]);
    return out;
  },
  targetPoint(dist = 12) {
    const p = this.player, v = DIRV[p.dir];
    return [p.x + v[0] * dist, p.y - 6 + v[1] * dist];
  },
  findNearbyNPC() {
    if (!this.map || this.map.name !== 'outdoor' || !this.map.npcs) return null;
    const [tx, ty] = this.targetPoint(13);
    const p = this.player;
    let best = null, bd = 24;
    for (const n of this.map.npcs) {
      if (n.indoor) continue;
      const d = Math.min(Math.hypot(n.x - tx, (n.y - 6) - ty), Math.hypot(n.x - p.x, (n.y - 4) - (p.y - 4)));
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  },
  findInteract() {
    const npc = this.findNearbyNPC();
    if (npc) {
      const meta = NPCS[npc.id];
      return {
        x: npc.x - 10, y: npc.y - 20, w: 20, h: 20,
        label: npc.open ? `${meta.name}·${meta.title}` : `和${meta.name}聊天`,
        action: 'talkNPC', npcId: npc.id,
      };
    }
    const [tx, ty] = this.targetPoint(13);
    const p = this.player;
    // 夜晚月影瞭望塔：偶遇 3 次后即可靠近幽灵娘「幽璃」搭话！
    if (this.map.name === 'outdoor' && this.map.ghost && this.map.ghost.state === 'idle' && (Save.data.ghostEncounters || 0) >= 3) {
      const gh = this.map.ghost;
      const gd = Math.min(Math.hypot(gh.x - tx, (gh.y - 6) - ty), Math.hypot(gh.x - p.x, (gh.y - 4) - (p.y - 4)));
      if (gd < 28) {
        return { x: gh.x - 10, y: gh.y - 22, w: 20, h: 22, label: '和幽灵娘「幽璃」说话 👻', action: 'talkGhost' };
      }
    }
    if (this.map.name === 'outdoor' && typeof MadokaEvent !== 'undefined') {
      const mc = MadokaEvent.findInteract(p, tx, ty);
      if (mc) return mc;
    }
    const skipIt = it => it.action === 'driftBottle' && Save.data.driftBottleDay === Save.data.day;
    for (const it of this.map.interact) if (!skipIt(it) && tx >= it.x && tx < it.x + it.w && ty >= it.y && ty < it.y + it.h) return it;
    for (const it of this.map.interact) if (!skipIt(it) && !it.auto && p.x >= it.x && p.x < it.x + it.w && p.y - 4 >= it.y && p.y - 4 < it.y + it.h) return it;
    if (typeof Coop !== 'undefined' && Coop.peers.size > 0) {
      for (const pt of Coop.peers.values()) {
        if (pt && pt.scene === this.map.name && Math.hypot(pt.x - p.x, pt.y - p.y) < 28) {
          return { x: pt.x - 10, y: pt.y - 20, w: 20, h: 20, label: `抱抱${pt.name} ♥`, action: 'hugPartner', peer: pt };
        }
      }
    }
    return null;
  },
  catNear() {
    if (this.map.name !== 'outdoor') return false;
    return Math.hypot(this.player.x - this.cat.x, this.player.y - this.cat.y) < 22;
  },
  updatePrompt() {
    if (this.mode !== 'play' || UI.blocking() || this.player.fishing) { UI.hidePrompt(); return; }
    const p = this.player;
    let label = null, wx = 0, wy = 0;
    if (p.sit) {
      label = p.sit === 'sofa'
        ? ((typeof TV !== 'undefined' && TV.playing) ? 'E 放大看电视 · L 开关灯 · 移动键起身' : 'E 看电视 · L 开关灯 · 移动键起身')
        : null;
      wx = p.x; wy = p.y - 30;
    }
    else {
      const it = this.findInteract();
      if (it) {
        if (it.action === 'toggleLights') {
          label = Save.data.roomState.lightsOn === false ? '打开室内灯' : '关掉室内灯';
        } else if (it.action === 'tv') {
          label = (typeof TV !== 'undefined' && TV.playing) ? '放大看电视（播放中）' : it.label;
        } else if (it.action === 'shopDoor') {
          const n = this.maps.outdoor.npcs.find(x => x.id === it.npcId);
          const meta = NPCS[it.npcId];
          label = (n && n.open) ? `${meta.name}·${meta.title}（营业中）` : `${meta.title}营业牌`;
        } else if (it.action === 'beachCampfire') {
          label = Save.data.campfireOn !== false ? '熄灭海滩篝火' : '点燃海滩星空篝火 🔥';
        } else {
          label = it.label;
        }
        wx = it.x + it.w / 2; wy = it.y - 4;
      }
      else if (this.catNear()) { label = '摸摸小猫'; wx = this.cat.x; wy = this.cat.y - 16; }
      else {
        const [tx, ty] = this.facingTile();
        const f = this.farmAt(tx, ty);
        if (f && f.c && f.g >= CROPS[f.c].days) { label = '收获' + CROPS[f.c].name; wx = tx * TILE + 8; wy = ty * TILE - 6; }
      }
      if (label) label = 'E ' + label;
    }
    if (!label) { UI.hidePrompt(); return; }
    const [sx, sy] = this.worldToScreen(wx, wy);
    UI.showPrompt(label, sx * this.PS, sy * this.PS);
  },
  worldToScreen(x, y) { return [(x - this.camX) * this.zoom + this.W / 2, (y - this.camY) * this.zoom + this.H / 2]; },

  // ------------------- 交互 -------------------
  interact() {
    const p = this.player;
    if (this.busy || p.fishing) return;
    if (p.sit === 'sofa') { const tv = this.map.interact.find(i => i.action === 'tv'); this.openCloseup('tv', tv.focus); return; }
    const it = this.findInteract();
    if (it) { this.doAction(it); return; }
    if (this.catNear()) { this.petCat(); return; }
    const [tx, ty] = this.facingTile();
    if (this.tryHarvest(tx, ty)) return;
  },
  async doAction(it) {
    if (this.busy) return;
    const p = this.player;
    switch (it.action) {
      case 'enterHouse': await this.changeScene('interior', this.maps.interior.spawnDoor); break;
      case 'exitHouse': await this.changeScene('outdoor', this.maps.outdoor.spawnDoor); break;
      case 'enterCave':
        SFX.play('splash');
        await this.changeScene('cave', this.maps.cave.spawnDoor);
        UI.toast('穿过了水帘，发现一处星光闪烁的秘密洞穴！', 3400);
        break;
      case 'exitCave':
        SFX.play('splash');
        await this.changeScene('outdoor', this.maps.outdoor.spawnCave);
        break;
      case 'enterMine':
        await this.changeScene('mine', this.maps.mine.spawnDoor);
        UI.toast('走进了云边矿洞 ⛏ 里面有丰富的铜矿、铁矿和金矿，每天都会重新刷新！', 3400);
        break;
      case 'exitMine':
        await this.changeScene('outdoor', this.maps.outdoor.spawnMine);
        break;
      case 'enterGreenhouse':
        await this.changeScene('greenhouse', this.maps.greenhouse.spawnDoor);
        UI.toast('推开了玻璃浪漫花房 🌿 穹顶洒满温暖天光与花香~', 2800);
        break;
      case 'exitGreenhouse':
        await this.changeScene('outdoor', this.maps.outdoor.spawnGreenhouse);
        break;
      case 'enterCafe':
        await this.changeScene('cafe', this.maps.cafe.spawnDoor);
        UI.toast('欢迎光临海风木屋咖啡馆 ☕ 窗外就是波光粼粼的大海~', 2800);
        break;
      case 'exitCafe':
        await this.changeScene('outdoor', this.maps.outdoor.spawnCafe);
        break;
      case 'enterObservatory':
        await this.changeScene('observatory', this.maps.observatory.spawnDoor);
        UI.toast('走进了樱林天文观星台 🔭 去透过黄铜望远镜眺望星海吧！', 2800);
        break;
      case 'exitObservatory':
        await this.changeScene('outdoor', this.maps.outdoor.spawnObservatory);
        break;
      case 'enterClockTower':
        await this.changeScene('clocktower', this.maps.clocktower.spawnDoor);
        UI.toast('走进云边大钟楼 🕰 金色齿轮滴答作响，可以走右侧木梯登上钟顶哦！', 3000);
        break;
      case 'exitClockTower':
        await this.changeScene('outdoor', this.maps.outdoor.spawnClockTower);
        break;
      case 'greenhouseDew': {
        SFX.play('chime');
        if (Save.data.greenhouseDay !== Save.data.day) {
          Save.data.greenhouseDay = Save.data.day;
          let cnt = 0;
          const ops = [];
          for (const k in Save.data.farm) { Save.data.farm[k].w = true; ops.push({ k, f: Save.data.farm[k] }); cnt++; }
          Save.write();
          if (typeof Coop !== 'undefined' && ops.length) Coop.syncFarm(ops, 'water');
          for (let k = 0; k < 16; k++) this.spawn('sparkle', 160 + (Math.random() - 0.5) * 44, 120 + (Math.random() - 0.5) * 24, { color: '#9eeeff' });
          UI.dialog('星露花泉', cnt > 0
            ? `掬起一捧晶莹的温室星露，微风带着清泉水汽飘向户外——\n✨ 已自动帮你把农田里全部 ${cnt} 块耕地都浇透啦！`
            : '清澈的星露泉水闪着淡蓝星光。（等你在农田翻土播种后，每天都能来这里汲取星露自动浇遍全田哦~）');
        } else {
          UI.dialog('星露花泉', '星露泉水叮咚流淌，今天的温室星露已经滋润过农田啦，明天再来汲取吧~');
        }
        break;
      }
      case 'greenhouseBook': {
        const notes = (typeof Dialogues !== 'undefined' && Dialogues.greenhouseNotes) || ['《云边植物志》：每一朵在云边盛开的花，都记住过你们聊过的每一句话。'];
        SFX.play('ui');
        UI.dialog('《云边植物志》', notes[Math.floor(Math.random() * notes.length)]);
        break;
      }
      case 'sitGreenhouse':
        p.sit = 'greenhouse';
        p.x = (typeof Coop !== 'undefined' && Coop.peers.size > 0) ? 151 : 160;
        p.y = 175; p.dir = 'up'; p.moving = false;
        SFX.play('ui');
        if (typeof Coop !== 'undefined') Coop.sendStateNow();
        UI.toast('坐在玻璃花房长椅上闻着玫瑰香小憩（移动键起身）', 2400);
        break;
      case 'cafeOrder': {
        const menu = (typeof Dialogues !== 'undefined' && Dialogues.cafeMenu) || [
          { name: '冰镇海盐香草拿铁', col: '#d8a878', note: '咸甜奶盖配浓缩咖啡，海风里最温柔的一口！' },
          { name: '樱花气泡苏打', col: '#ff98bc', note: '粉粉的气泡噼里啪啦上升，甜得像初见时的心动~' },
        ];
        const idx = await UI.choice('海风咖啡馆今日特调，想点哪一杯呢？☕', [...menu.map(x => x.name), '先逛逛']);
        if (idx >= 0 && idx < menu.length) {
          const item = menu[idx];
          this.maps.cafe.servedDrink = item;
          SFX.play('chime');
          for (let k = 0; k < 10; k++) this.spawn('heart', 160 + (Math.random() - 0.5) * 60, 68);
          UI.dialog('米娅 · 海风木屋咖啡馆', `点好了「${item.name}」哟，主人 ♥\n${item.note || item.desc || ''}\n（已经帮你端到窗边的观海双人卡座啦，快去坐下喝吧~）`, { npcId: 'maid' });
        }
        break;
      }
      case 'sitCafeL':
        p.sit = 'cafeL'; p.x = 38; p.y = 136; p.dir = 'right'; p.moving = false;
        SFX.play('ui');
        if (typeof Coop !== 'undefined') Coop.sendStateNow();
        UI.toast('坐在窗边卡座品尝海风下午茶（移动键起身 · 按 T 聊天）', 2600);
        break;
      case 'sitCafeR':
        p.sit = 'cafeR'; p.x = 230; p.y = 136; p.dir = 'right'; p.moving = false;
        SFX.play('ui');
        if (typeof Coop !== 'undefined') Coop.sendStateNow();
        UI.toast('坐在海景卡座听着海浪聊聊天（移动键起身 · 按 T 聊天）', 2600);
        break;
      case 'openTelescope':
        this.openCloseup('telescope', it.focus || { x: 160, y: 72 });
        break;
      case 'orrery': {
        SFX.play('chime');
        for (let k = 0; k < 12; k++) this.spawn('sparkle', 64 + (Math.random() - 0.5) * 28, 128 + (Math.random() - 0.5) * 18, { color: k % 2 ? '#ffe478' : '#a8d8ff' });
        UI.dialog('黄金太阳系仪', '轻轻拨动黄铜行星环，几枚晶莹的小行星立刻绕着金色恒星缓缓旋转起来。\n「无论轨道有多宽广，总有两颗星永远互相吸引。」');
        break;
      }
      case 'starBook': {
        const stars = (typeof Dialogues !== 'undefined' && Dialogues.telescopeStars) || ['《云边星图集》：夏夜最亮的织女星，总在星湖正上方静静闪烁。'];
        SFX.play('ui');
        UI.dialog('《云边星空星图集》', stars[Math.floor(Math.random() * stars.length)]);
        break;
      }
      case 'enterBelltower':
        SFX.play('bell');
        this.enterPanorama('belltower');
        break;
      case 'clockBook':
      case 'clockGears': {
        const lore = (typeof Dialogues !== 'undefined' && Dialogues.clockLore) || ['金色大齿轮咬合着温柔转动，一秒一秒记录着你们在云边度过的时光。'];
        SFX.play('tick');
        const m = Math.floor(Save.data.minutes) % 1440;
        UI.dialog(it.action === 'clockBook' ? '《云边小镇编年史》' : '金色钟表齿轮',
          `${lore[Math.floor(Math.random() * lore.length)]}\n\n（大钟当前走时：${U.pad2(Math.floor(m / 60))}:${U.pad2(m % 60)}）`);
        break;
      }
      case 'toggleLights':
        this.toggleRoomLights();
        break;
      case 'npc': UI.openNPC(it.npcId); break;
      case 'talkNPC': await this.talkToNPC(it.npcId, false); break;
      case 'madokaCameo': if (typeof MadokaEvent !== 'undefined') await MadokaEvent.playCurrentAct(); break;
      case 'shopDoor': await this.talkToNPC(it.npcId, true); break;
      case 'tv': case 'photo': case 'music': this.openCloseup(it.action, it.focus); break;
      case 'mailbox':
        Save.data.letterRead = true; Save.write();
        this.openCloseup('letter', { x: this.map.mailbox.x, y: this.map.mailbox.y - 10 });
        break;
      case 'sign': UI.dialog('', it.text); break;
      case 'books': {
        const lines = [
          '《小王子》：「正是你为你的玫瑰花费的时间，才使你的玫瑰变得如此重要。」',
          '一本旅行手账，里面夹着两张电影票根，写着「下次一起去看海」。',
          '《四季农书》：应季收获的作物与鲜花卖给绒绒价格更高，而且云边小镇的冬天花朵也不会冻坏哦。',
          '《探险笔记》：瀑布水潭左侧有几块湿漉漉的青苔石阶，顺着走进去似乎别有洞天……',
          '《矿石图鉴》：铜镐能敲铁矿，铁镐能敲金矿，黄金镐可以采下瀑布秘洞里的星愿水晶！',
        ];
        UI.dialog('', lines[Math.floor(Math.random() * lines.length)]);
        break;
      }
      case 'sleep': {
        const h = this.hour();
        const r = await UI.choice(h < 18 ? '现在还早呢，要睡到明天早上吗？' : '今天辛苦啦，要睡觉吗？', ['睡觉 💤', '再等等']);
        if (r === 0) this.sleep();
        break;
      }
      case 'wardrobe': {
        const r = await UI.choice('要打扮自己，还是布置小屋的家具呢？', ['换装 ✿', '布置小屋 🏠', '取消']);
        if (r === 0) {
          this.mode = 'creator';
          await UI.openCreator(false);
          this.applyAppearance();
          if (typeof Coop !== 'undefined' && Coop.mode === 'online') Coop._sendHello(false);
          this.mode = 'play';
          Save.write();
        } else if (r === 1) {
          UI.openDecor();
        }
        break;
      }
      case 'sofa':
        p.sit = 'sofa';
        p.x = (typeof Coop !== 'undefined' && Coop.peers.size > 0) ? 184 : 176;
        p.y = 118; p.dir = 'up'; p.moving = false;
        if (typeof Coop !== 'undefined') Coop.sendStateNow();
        break;
      case 'bench': this.enterPanorama('lake'); break;
      case 'swing': this.enterPanorama('flower'); break;
      case 'seaBench': this.enterPanorama('oceanSouth'); break;
      case 'westSeaBench': this.enterPanorama('oceanWest'); break;
      case 'eastSeaBench': this.enterPanorama('oceanEast'); break;
      case 'lighthouse':
        SFX.play('chime');
        UI.dialog('东岸海岬大灯塔', '高耸的红白灯塔矗立在东海岬角，附带的守塔人砖屋亮着温柔的灯火。\n无论夜色多深、相隔多远，旋转的光柱都会为思念的人照亮归途。');
        break;
      case 'clockTower': {
        SFX.play('bell');
        for (let k = 0; k < 14; k++) this.spawn(k % 2 ? 'sparkle' : 'petal', 776 + (Math.random() - 0.5) * 44, 178 + (Math.random() - 0.5) * 28, { color: k % 2 ? '#ffe484' : '#ffb8d0' });
        const m = Math.floor(Save.data.minutes) % 1440;
        UI.dialog('云边大钟楼', `悠扬的钟声回荡在整个山谷与花海之间——现在是 ${U.pad2(Math.floor(m / 60))}:${U.pad2(m % 60)}。\n「听说在钟声敲响时想念一个人，微风会把心意带到 TA 身边。」`);
        break;
      }
      case 'greenhouse': {
        SFX.play('chime');
        if (Save.data.greenhouseDay !== Save.data.day) {
          Save.data.greenhouseDay = Save.data.day;
          let cnt = 0;
          const ops = [];
          for (const k in Save.data.farm) { Save.data.farm[k].w = true; ops.push({ k, f: Save.data.farm[k] }); cnt++; }
          Save.write();
          if (typeof Coop !== 'undefined' && ops.length) Coop.syncFarm(ops, 'water');
          for (let k = 0; k < 14; k++) this.spawn('sparkle', 512 + (Math.random() - 0.5) * 64, 578 + (Math.random() - 0.5) * 28, { color: '#9eeeff' });
          UI.dialog('玻璃浪漫花房', cnt > 0
            ? `推开玻璃花房的雕花木门，扑面而来的是温柔湿润的玫瑰与青草香。\n✨ 收集了一壶「温室星露」，已自动帮你把田里全部 ${cnt} 块耕地都浇透啦！`
            : '推开玻璃花房的雕花木门，阳光穿过玻璃穹顶洒满五彩花卉。\n（等你在农田翻土播种后，每天都能来这里领取星露自动浇遍全田哦~）');
        } else {
          UI.dialog('玻璃浪漫花房', '玻璃穹顶下温暖如春，蓝绣球、粉玫瑰与星辰花安静地舒展着花瓣。\n（今天的温室星露已经洒遍农田啦，明天再来吧~）');
        }
        break;
      }
      case 'seasideCafe': {
        SFX.play('ui');
        for (let k = 0; k < 8; k++) this.spawn('heart', 944 + (Math.random() - 0.5) * 44, 1188 + (Math.random() - 0.5) * 16);
        const drinks = ['冰镇海盐香草拿铁', '樱花气泡苏打', '蜜桃乌龙冷萃', '焦糖海风玛奇朵'];
        const dName = drinks[Math.floor(Math.random() * drinks.length)];
        const duo = typeof Coop !== 'undefined' && Coop.peers.size > 0;
        UI.dialog('海风木屋咖啡馆', duo
          ? `在海风露台点了两杯「${dName}」，冰块叮当作响。\n吹着咸咸的海风和你并肩喝下午茶，时间都慢了下来 ♥`
          : `在蓝白遮阳篷下点了一杯「${dName}」。\n耳边是海鸥与海浪声，真想把这一刻拍下来分享给 TA~`);
        break;
      }
      case 'observatory': {
        SFX.play('chime');
        for (let k = 0; k < 12; k++) this.spawn('sparkle', 1392 + (Math.random() - 0.5) * 36, 304 + (Math.random() - 0.5) * 24, { color: k % 2 ? '#c6a4ff' : '#9ee8ff' });
        const night = this.hour() >= 19.3 || this.hour() < 5.5;
        const stars = [
          '✨ 天琴座织女星正在头顶闪烁：「再远的银河，也挡不住两颗彼此靠近的心。」',
          '🌙 猎户座腰带清晰可见：「今晚的星光很温柔，记得早点对 TA 说声晚安。」',
          '⭐ 望远镜里掠过一颗淡蓝色流星：「此刻许下的心愿，会在下一个见面日实现！」',
        ];
        UI.dialog('樱林天文观星台', night
          ? `透过青铜穹顶里的黄铜望远镜仰望夜空——\n${stars[Math.floor(Math.random() * stars.length)]}`
          : '白天的望远镜里能远远看见雪山之巅与南面的海平线。\n等太阳落下、星空亮起再来这里观星，一定美得让人屏住呼吸！');
        break;
      }
      case 'lakePavilion':
        this.enterPanorama('pavilion');
        break;
      case 'beachPicnic':
        SFX.play('ui');
        for (let k = 0; k < 6; k++) this.spawn('heart', 488 + (Math.random() - 0.5) * 26, 1266);
        UI.dialog('海边野餐毯', '红白遮阳伞下摆着冰镇西瓜与气泡水。\n海风咸咸的，真想和 TA 在这里躺着听一整天海浪呀~');
        break;
      case 'watchtower': {
        SFX.play('chime');
        const isNight = this.isGhostNight();
        const enc = Save.data.ghostEncounters || 0;
        const clue = isNight
          ? (enc >= 3
            ? '月色洒满木质瞭望台，冰蓝色的小纸灯笼在塔下轻轻摇曳——胆小的幽灵娘「幽璃」正安安静静等着你和她聊天呢 👻'
            : `冰蓝色的萤火正围绕着月影瞭望塔轻轻漂浮……听说有位超级胆小的幽灵娘只会在晚上出现（当前偶遇进度 ${enc}/3，试着慢慢走近塔下吧 👻）`)
          : '白日的月影瞭望塔视野绝佳，微风拂过塔檐风铃，可以远远望见星湖、樱林与南面大海。\n※ 栏杆上系着一只神秘的淡蓝纸灯笼……听说每晚 19:30 之后，这里会出现胆小的幽灵娘。';
        const r = await UI.choice(`【月影瞭望塔】\n${clue}`, ['登塔远眺山谷风景 🔭', '先下来逛逛']);
        if (r === 0) this.enterPanorama('belltower');
        break;
      }
      case 'talkGhost': {
        const gh = this.maps.outdoor.ghost;
        if (gh) gh.dir = NPCSched.vecDir(this.player.x - gh.x, this.player.y - gh.y);
        this.talkingNpc = 'ghost';
        this.meetNPC('ghost', gh ? gh.x : this.player.x, gh ? gh.y : this.player.y);
        if (this._pendingSpecialEvent === 'ghost' && typeof Portraits !== 'undefined') {
          this._pendingSpecialEvent = null;
          await Portraits.playSpecialEvent('ghost');
        }
        UI.openNPC('ghost');
        break;
      }
      case 'emaRack': {
        SFX.play('chime');
        for (let k = 0; k < 12; k++) this.spawn(k % 2 ? 'petal' : 'sparkle', 618 + (Math.random() - 0.5) * 38, 718 + (Math.random() - 0.5) * 20, { color: k % 2 ? '#ffb6ce' : '#ffe888' });
        const pool = (typeof Dialogues !== 'undefined' && Dialogues.emaWishes) || ['🎐 风铃轻轻响起，愿你和心爱之人岁岁相守 ♥'];
        UI.dialog('林间绘马风铃祈愿架', pool[Math.floor(Math.random() * pool.length)]);
        break;
      }
      case 'driftBottle': {
        if (Save.data.driftBottleDay === Save.data.day) break;
        Save.data.driftBottleDay = Save.data.day;
        SFX.play('catch');
        for (let k = 0; k < 12; k++) this.spawn('sparkle', 578 + (Math.random() - 0.5) * 28, 1296 + (Math.random() - 0.5) * 16, { color: k % 2 ? '#8eeeff' : '#ffe688' });
        const letters = (typeof Dialogues !== 'undefined' && Dialogues.driftBottleLetters) || ['「海浪把思念送到了你脚边 ♥」'];
        const letter = letters[Math.floor(Math.random() * letters.length)];
        const roll = Math.random();
        let rewardText = '';
        if (roll < 0.28) {
          Save.data.bag.star_pearl = (Save.data.bag.star_pearl || 0) + 1;
          rewardText = '\n\n✨ 瓶底还藏着一颗发光的【星光珍珠 ×1】！';
          this.popItem(578, 1292, Art.icons.star_pearl);
        } else if (roll < 0.56) {
          Save.data.bag.pink_coral = (Save.data.bag.pink_coral || 0) + 1;
          rewardText = '\n\n🌸 瓶子里夹着一截娇嫩的【珊瑚花枝 ×1】！';
          this.popItem(578, 1292, Art.icons.pink_coral);
        } else if (roll < 0.78) {
          Save.data.bag.ancient_coin = (Save.data.bag.ancient_coin || 0) + 1;
          rewardText = '\n\n🪙 瓶底叮当滑出一枚【古董星币 ×1】！';
          this.popItem(578, 1292, Art.icons.ancient_coin);
        } else {
          const g = 35 + Math.floor(Math.random() * 40);
          Save.data.coins += g;
          UI.updateHUD();
          rewardText = `\n\n💰 软木塞下绑着一小袋幸运金币 +${g} G！`;
        }
        Save.write();
        UI.dialog('星海漂流瓶 🍾', `${letter}${rewardText}`);
        break;
      }
      case 'beachCampfire':
        Save.data.campfireOn = Save.data.campfireOn === false ? true : false;
        SFX.play(Save.data.campfireOn ? 'chime' : 'ui');
        if (Save.data.campfireOn) {
          for (let k = 0; k < 10; k++) this.spawn('sparkle', 1084 + (Math.random() - 0.5) * 18, 1252, { color: k % 2 ? '#ffd452' : '#ff8232' });
          UI.toast('🔥 点燃了海滩星空篝火！伴着海浪声暖呼呼的~', 2400);
        } else {
          UI.toast('轻轻盖熄了海滩篝火，只剩温柔海浪声', 2000);
        }
        if (typeof Coop !== 'undefined') Coop.syncRoom();
        Save.write();
        break;
      case 'shrineOffer': {
        const opt = await UI.choice('【云边绯樱神社 · 赛钱箱】\n粗草注连绳下挂着古朴铜铃。要投入 10 G 赛钱摇铃祈愿吗？⛩️', ['投入 10 G 诚心祈愿 🪙', '静静合掌祈福（免费）', '先离开']);
        if (opt === 2) break;
        SFX.play('bell');
        for (let k = 0; k < 16; k++) this.spawn(k % 2 ? 'petal' : 'sparkle', 216 + (Math.random() - 0.5) * 64, 168 + (Math.random() - 0.5) * 28, { color: k % 2 ? '#ffb8d0' : '#ffe888' });
        if (opt === 0) {
          if (Save.data.coins < 10) { UI.toast('钱包里还差几枚金币，心意神明也收到啦~', 2200); break; }
          Save.data.coins -= 10;
          const r = Math.random();
          let extra = '';
          if (r < 0.35) {
            Save.data.bag.sakura_bloom = (Save.data.bag.sakura_bloom || 0) + 1;
            this.popItem(216, 160, Art.icons.sakura_bloom);
            extra = '\n\n🌸 一阵微风从社檐拂过，落下一枝晶莹的【垂丝樱兰 ×1】！';
          } else if (r < 0.65) {
            Save.data.coins += 25;
            extra = '\n\n✨ 大吉回礼！石阶缝里竟闪出一枚闪亮的幸运金币（净得 +15 G）！';
          } else {
            extra = '\n\n🏮 赛钱箱里传来清脆回响：「愿结界守护你们每一次跨山越海的相见。」';
          }
          UI.updateHUD(); Save.write();
          UI.dialog('云边绯樱神社 ⛩️', `当啷——清脆的铜铃声回荡在三重朱红鸟居之上。${extra}`);
        } else {
          UI.dialog('云边绯樱神社 ⛩️', '拍手两下、轻轻合掌。山风穿过三重朱红鸟居，把你的思念轻轻送往云端彼岸。');
        }
        break;
      }
      case 'waterBasin':
        SFX.play('water');
        for (let k = 0; k < 8; k++) this.spawn('water', 278 + (Math.random() - 0.5) * 14, 214);
        UI.dialog('神社手水舍 💧', '舀起一勺清冽山泉洗净双手，沁凉的水气让人心境瞬间澄澈如镜。');
        break;
      case 'bambooGazebo': {
        SFX.play('chime');
        for (let k = 0; k < 12; k++) this.spawn('sparkle', 528 + (Math.random() - 0.5) * 48, 1020 + (Math.random() - 0.5) * 24, { color: k % 2 ? '#fff2a4' : '#96f0b0' });
        const night = this.hour() >= 19.3 || this.hour() < 5.5;
        UI.dialog('迷途竹林 · 永夜月见亭 🎋', night
          ? '满月纸灯笼在万竿翠竹间亮起温柔黄晕，小玉兔石雕静静守在茶几旁。\n沏上一壶竹叶月光茶，仿佛走入了只属于两个人的永远之夜。'
          : '风吹竹海沙沙作响，透过层层翠绿竹叶洒下斑驳碎金。\n坐在竹亭里歇歇脚，连迷路都变成了一件浪漫的事呢~');
        break;
      }
      case 'magicRune':
        SFX.play('upgrade');
        for (let k = 0; k < 18; k++) {
          const ang = (k / 18) * Math.PI * 2;
          this.spawn('sparkle', 1324 + Math.cos(ang) * 24, 240 + Math.sin(ang) * 14, { color: k % 2 ? '#d4a6ff' : '#8ceeff' });
        }
        UI.dialog('魔法森林 · 星辉符文石 🍄✦', '指尖轻触古老符文石，周围的发光大蘑菇齐齐亮起紫蓝微光！\n「在星尘与菌光交织的魔法森林深处，思念本身就是最强大的魔法。」');
        break;
      case 'hugPartner':
        if (typeof Coop !== 'undefined') Coop.interactPartner(it.peer || null, 'hug');
        break;
      case 'windmill':
        SFX.play('chime');
        for (let k = 0; k < 10; k++) this.spawn('petal', this.map.windmill.x + (Math.random() - 0.5) * 44, this.map.windmill.y - 54);
        UI.dialog('', '微风吹过花海大风车，宽大的木格风翼缓缓转动，檐下风铃叮叮当当响了起来。\n空气里全是薰衣草与玫瑰的香气。');
        break;
      case 'wishWell': {
        const pool = (typeof Dialogues !== 'undefined' && Dialogues.wellFortunes) || [
          '✨ 许愿池泛起金色涟漪：「距离只是暂时的，思念会把两颗心越拉越近。」',
          '🌸 池面浮起一瓣粉玫瑰：「今天也会有小小的好运落在你身边。」',
          '⭐ 井水倒映着天空：「愿你们一起看遍春夏秋冬的每一片花海。」',
          '💛 水花轻轻跳动：「下次见面时，要给彼此一个超级大大的拥抱！」',
        ];
        SFX.play('chime');
        const wl = this.map.well || { x: 286, y: 668 };
        for (let k = 0; k < 10; k++) { this.spawn('heart', wl.x + (Math.random() - 0.5) * 24, wl.y - 18); this.spawn('sparkle', wl.x + (Math.random() - 0.5) * 26, wl.y - 14); }
        UI.dialog('花海许愿池', pool[Math.floor(Math.random() * pool.length)]);
        break;
      }
      case 'crystalAltar': UI.openWishModal(); break;
      case 'furn': this.interactFurniture(it.fid); break;
    }
  },

  meetNPC(id, fx, fy) {
    const d = Save.data;
    if (d.npcMetDay[id] === d.day) return;
    d.npcMetDay[id] = d.day;
    const prev = d.npcHearts[id] || 0;
    const next = Math.min(10, prev + 1);
    d.npcHearts[id] = next;
    if (this.map.name === 'outdoor') this.spawn('heart', fx, fy - 24);
    if (next > prev && next % 2 === 0) {
      UI.toast(`♥ 与 ${NPCS[id].name} 的好感度提升到 ${next / 2} 颗心啦！`, 2600);
      if (next === 2 && !(d.seenEvents && d.seenEvents[id])) {
        this._pendingSpecialEvent = id;
      }
    }
    Save.write();
  },
  async talkToNPC(npcId, fromDoor) {
    const n = this.maps.outdoor.npcs.find(x => x.id === npcId);
    const meta = NPCS[npcId];
    const M = NPCSched.META[npcId];
    if (!n) return;
    if (fromDoor && !n.open) {
      const msg = n.indoor
        ? `门上挂着休息木牌：\n「营业时间：${M.hoursText}」\n${meta.name}正在屋里休息，营业时间再来吧~`
        : `门上挂着小木牌：\n「营业时间：${M.hoursText}」\n${meta.name}现在不在店里（${NPCSched.statusText(n, Save.data.minutes)}），按 Tab 看地图可以找到 TA 聊天哦！`;
      await UI.dialog(meta.title, msg, { npcId });
      return;
    }
    n.dir = NPCSched.vecDir(this.player.x - n.x, this.player.y - n.y);
    this.talkingNpc = npcId;
    this.meetNPC(npcId, n.x, n.y);
    // 若刚好达成 1 颗心且未看过该角色全景立绘特别剧情，直接上演电影级特别事件 CG！
    if (this._pendingSpecialEvent === npcId && typeof Portraits !== 'undefined') {
      this._pendingSpecialEvent = null;
      await Portraits.playSpecialEvent(npcId);
    }
    if (n.open) {
      UI.openNPC(npcId);
    } else {
      const hearts = Math.floor((Save.data.npcHearts[npcId] || 0) / 2);
      const line = (typeof Dialogues !== 'undefined' && Dialogues.npcChat && Math.random() < 0.55)
        ? Dialogues.npcChat(npcId)
        : NPCSched.getContextDialogue(n, this.hour(), this.season().id, Save.data.weather, hearts);
      const st = NPCSched.statusText(n, Save.data.minutes);
      await UI.dialog(`${meta.name} · ${st}`, line, { npcId });
      // 非营业时间偶遇也能顺手给 TA 送礼物！
      if (Save.data.npcGiftedDay[npcId] !== Save.data.day) {
        const pick = await UI.choice(`要顺便送一份礼物给${meta.name}吗？`, ['送礼物 🎁', '下次再来']);
        if (pick === 0) { UI.openNPC(npcId, 'gift'); return; }
      }
      this.talkingNpc = null;
    }
  },
  toggleRoomLights() {
    const rs = Save.data.roomState;
    rs.lightsOn = rs.lightsOn === false ? true : false;
    SFX.play('ui');
    const h = this.hour();
    const clearNight = (h >= 19.4 || h < 5.6) && Save.data.weather !== 'rain';
    if (!rs.lightsOn) {
      UI.toast(clearNight ? '🌙 关掉了室内灯，静静欣赏透进窗台的月光吧~' : '关掉了室内灯（靠近灯具按 E 或按 L 可随时开灯）', 2800);
    } else {
      UI.toast('💡 打开了室内灯，屋子里亮堂堂的~', 2000);
    }
    if (typeof Coop !== 'undefined' && Coop.mode === 'online') Coop.send({ type: 'lights', id: Coop.myId, on: rs.lightsOn });
    Save.write();
  },

  interactFurniture(fid) {
    const rs = Save.data.roomState;
    const slot = World.INTERIOR_SLOTS[fid];
    switch (fid) {
      case 'cake':
        SFX.play('birthday');
        UI.toast('🎂 生日快乐！许下最美好的愿望吧！', 4200);
        for (let k = 0; k < 28; k++) {
          setTimeout(() => {
            this.spawn(k % 3 === 0 ? 'heart' : 'sparkle', slot.x + (Math.random() - 0.5) * 90, slot.y - 10 - Math.random() * 50, { color: ['#ff6f98', '#ffd23f', '#8fd0ff', '#c89bff', '#7cf0a0'][k % 5] });
          }, k * 90);
        }
        break;
      case 'piano':
        SFX.play('piano');
        UI.toast('🎹 弹奏了一段温柔的钢琴小曲 ♪', 2400);
        for (let k = 0; k < 8; k++) setTimeout(() => this.spawn('note', slot.x + (Math.random() - 0.5) * 24, slot.y - 26), k * 180);
        break;
      case 'fireplace':
        rs.fireOn = rs.fireOn === false ? true : false;
        SFX.play('ui');
        UI.toast(rs.fireOn ? '🔥 点燃了壁炉，屋子里暖烘烘的~' : '壁炉暂时熄灭了', 2000);
        if (typeof Coop !== 'undefined') Coop.syncRoom();
        Save.write();
        break;
      case 'projector':
        rs.projOn = !rs.projOn;
        SFX.play('chime');
        UI.toast(rs.projOn ? '✨ 打开了星空投影灯，整间小屋都落满了星光！' : '关掉了星空投影灯', 2400);
        if (typeof Coop !== 'undefined') Coop.syncRoom();
        Save.write();
        break;
      case 'aquarium':
        SFX.play('splash');
        for (let k = 0; k < 6; k++) this.spawn('sparkle', slot.x + (Math.random() - 0.5) * 18, slot.y - 20);
        UI.toast('🐠 撒了一点鱼食，小鱼开心地游过来吐泡泡！', 2200);
        break;
      case 'teddy':
        SFX.play('ui');
        for (let k = 0; k < 5; k++) this.spawn('heart', slot.x + (Math.random() - 0.5) * 16, slot.y - 20);
        UI.toast('🧸 紧紧抱住了软乎乎的大泰迪熊，好安心~', 2200);
        break;
      case 'cat_tree':
        SFX.play('meow');
        for (let k = 0; k < 4; k++) this.spawn('heart', slot.x + (Math.random() - 0.5) * 14, slot.y - 26);
        Save.data.stats.pets++;
        UI.toast('🐱 屋里的小橘猫在猫爬架上伸了个懒腰：喵呜~', 2200);
        break;
      case 'kotatsu':
        SFX.play('ui');
        UI.toast('🍵 在暖桌里捧起热茶剥了颗橘子，幸福感满满~', 2200);
        break;
    }
  },

  standUp() {
    const p = this.player;
    if (p.sit === 'sofa') { p.y = 138; p.dir = 'down'; }
    else if (p.sit === 'cafeL') { p.x = 64; p.y = 160; p.dir = 'down'; }
    else if (p.sit === 'cafeR') { p.x = 256; p.y = 160; p.dir = 'down'; }
    else if (p.sit === 'greenhouse') { p.x = 160; p.y = 192; p.dir = 'down'; }
    p.sit = null;
    if (typeof Coop !== 'undefined') Coop.sendStateNow();
  },
  async fadeTo(op, ms = 300) {
    const f = $('fade');
    f.style.transition = `opacity ${ms}ms ease`;
    f.style.opacity = op;
    await U.sleep(ms + 20);
  },
  async changeScene(name, spawn) {
    this.busy = true;
    SFX.play('door');
    const prev = this.mode; this.mode = 'transition';
    await this.fadeTo(1, 260);
    this.map = this.maps[name];
    if (typeof TV !== 'undefined') TV.setOutdoorMuffle(name !== 'interior');
    if (name === 'outdoor' && typeof NPCSched !== 'undefined') {
      NPCSched.syncAll(this.maps.outdoor, Save.data.day, Save.data.minutes, this.season().id, Save.data.weather);
    }
    Object.assign(this.player, { x: spawn.x, y: spawn.y, dir: spawn.dir, moving: false, sit: null, fishing: null });
    if (typeof Coop !== 'undefined') Coop.sendStateNow();
    this.particles = [];
    this.footprints = [];
    this.interactAnim = null;
    this.mode = prev === 'transition' ? 'play' : prev;
    this.resize();
    this.snapCamera();
    this.saveState();
    SFX.updateAmbient();
    if (typeof BGM !== 'undefined') BGM.sync();
    await this.fadeTo(0, 300);
    this.busy = false;
  },
  async openCloseup(kind, focus) {
    if (this.busy) return;
    this.busy = true;
    this.mode = 'transition';
    UI.hidePrompt();
    SFX.play('ui');
    const cx0 = this.camX, cy0 = this.camY;
    const fx = focus ? focus.x : this.player.x, fy = focus ? focus.y : this.player.y - 12;
    const fade = (async () => { await U.sleep(260); await this.fadeTo(1, 280); })();
    $('ui').classList.add('hide');
    await U.tween(560, t => { const e = U.ease(t); this.zoom = U.lerp(1, 3.6, e); this.camOverride = { x: U.lerp(cx0, fx, e), y: U.lerp(cy0, fy, e) }; });
    await fade;
    Closeup.open(kind);
    this.mode = 'closeup';
    this.zoom = 1; this.camOverride = null;
    await this.fadeTo(0, 320);
    this.busy = false;
  },
  async closeCloseup() {
    if (this.busy || this.mode !== 'closeup') return;
    this.busy = true;
    await this.fadeTo(1, 220);
    Closeup.close();
    $('ui').classList.remove('hide');
    this.mode = 'play';
    this.snapCamera();
    UI.updateMusic(); UI.updateTV();
    await this.fadeTo(0, 300);
    this.busy = false;
  },
  async enterPanorama(kind = 'lake') {
    if (this.busy) return;
    this.busy = true;
    UI.closeChatBar();
    this.panoMode = kind;
    this.panoHourOverride = null;
    const duo = typeof Coop !== 'undefined' && Coop.peers.size > 0;
    const p = this.player;
    if (kind === 'flower') {
      const spot = this.map.swing;
      Object.assign(p, { x: spot.x, y: spot.y - 6, dir: 'up', sit: kind, moving: false });
    } else if (kind === 'oceanSouth' || kind === 'ocean') {
      const spot = this.map.seaBench;
      Object.assign(p, { x: spot.x + (duo ? 6 : 0), y: spot.y + 1, dir: 'down', sit: 'oceanSouth', moving: false });
      this.panoMode = 'oceanSouth';
    } else if (kind === 'oceanWest') {
      const spot = this.map.westSeaBench;
      Object.assign(p, { x: spot.x - 4, y: spot.y - (duo ? 14 : 8), dir: 'left', sit: kind, moving: false });
    } else if (kind === 'oceanEast') {
      const spot = this.map.eastSeaBench;
      Object.assign(p, { x: spot.x + 3, y: spot.y - (duo ? 14 : 8), dir: 'right', sit: kind, moving: false });
    } else if (kind === 'pavilion') {
      Object.assign(p, { x: 986, y: 748, dir: 'up', sit: kind, moving: false });
    } else if (kind === 'belltower') {
      Object.assign(p, { sit: kind, moving: false });
    } else {
      const spot = this.map.bench;
      Object.assign(p, { x: spot.x, y: spot.y - 6, dir: 'up', sit: kind, moving: false });
    }
    UI.hidePrompt();
    if (typeof Coop !== 'undefined') Coop.sendStateNow();
    await U.sleep(360);
    await this.fadeTo(1, 460);
    this.mode = 'panorama';
    this.resize();
    $('ui').classList.add('hide');
    UI.showPano(true, this.panoMode);
    SFX.updateAmbient();
    if (typeof BGM !== 'undefined') BGM.sync();
    await this.fadeTo(0, 620);
    this.busy = false;
  },
  async standFromPanorama() {
    if (this.busy || this.mode !== 'panorama') return;
    this.busy = true;
    UI.closeChatBar();
    await this.fadeTo(1, 360);
    UI.showPano(false);
    $('ui').classList.remove('hide');
    if (this.panoMode === 'flower') {
      const spot = this.map.swing;
      Object.assign(this.player, { x: spot.x, y: spot.y + 18, dir: 'down', sit: null });
    } else if (this.panoMode === 'oceanSouth' || this.panoMode === 'ocean') {
      const spot = this.map.seaBench;
      Object.assign(this.player, { x: spot.x, y: spot.y - 22, dir: 'up', sit: null });
    } else if (this.panoMode === 'oceanWest') {
      Object.assign(this.player, { x: 328, y: 1358, dir: 'right', sit: null });
    } else if (this.panoMode === 'oceanEast') {
      Object.assign(this.player, { x: 1288, y: 1328, dir: 'left', sit: null });
    } else if (this.panoMode === 'pavilion') {
      Object.assign(this.player, { x: 986, y: 770, dir: 'down', sit: null });
    } else if (this.panoMode === 'belltower') {
      Object.assign(this.player, { x: 224, y: 118, dir: 'down', sit: null });
    } else {
      const spot = this.map.bench;
      Object.assign(this.player, { x: spot.x, y: spot.y + 18, dir: 'down', sit: null });
    }
    this.panoHourOverride = null;
    this.mode = 'play';
    if (typeof Coop !== 'undefined') Coop.sendStateNow();
    this.resize();
    this.snapCamera();
    SFX.updateAmbient();
    if (typeof BGM !== 'undefined') BGM.sync();
    await this.fadeTo(0, 360);
    this.busy = false;
  },

  // ------------------- 时间 / 睡觉 / 换季 -------------------
  async sleep(passOut) {
    this.busy = true;
    this.mode = 'transition';
    UI.hidePrompt();
    await this.fadeTo(1, 850);
    const oldSeason = this.seasonIdx();
    this.newDay();
    const newSeason = this.seasonIdx();
    if (newSeason !== oldSeason) {
      Art.setSeason(newSeason);
      World.bakeOutdoorGround(this.maps.outdoor, newSeason);
    }
    this.syncClearedNodes();
    if (typeof NPCSched !== 'undefined') NPCSched.syncAll(this.maps.outdoor, Save.data.day, Save.data.minutes, this.season().id, Save.data.weather);
    if (typeof Ecology !== 'undefined') Ecology.init(this.maps.outdoor);
    const bed = this.maps.interior.spawnBed;
    this.map = this.maps.interior;
    Object.assign(this.player, { x: bed.x, y: bed.y, dir: 'down', sit: null, fishing: null });
    this.resize();
    this.snapCamera();
    this.saveState();
    UI.daySplash(passOut, newSeason !== oldSeason);
    await U.sleep(1900);
    SFX.play('newday');
    this.mode = 'play';
    if (typeof BGM !== 'undefined') BGM.sync();
    await this.fadeTo(0, 850);
    this.busy = false;
  },
  passOut() { UI.toast('好困……'); this.sleep(true); },
  newDay() {
    const d = Save.data;
    const S = this.season();
    for (const key in d.farm) {
      const f = d.farm[key];
      if (f.c && f.w) {
        const C = CROPS[f.c];
        const bonus = (C && C.seasons && C.seasons.includes(S.id)) ? 1 : 1;
        f.g = (f.g || 0) + bonus;
      }
      f.w = false;
    }
    d.day += 1;
    d.minutes = 6 * 60;
    const S2 = this.season();
    const r = U.hash2(d.day, 777);
    d.weather = r < S2.weather[0] ? 'rain' : r < S2.weather[1] ? 'cloud' : 'sun';
    if (d.weather === 'rain') for (const key in d.farm) d.farm[key].w = true;
    if (typeof Coop !== 'undefined' && Coop.mode === 'online') {
      const ops = Object.keys(d.farm).map(k => ({ k, f: d.farm[k] }));
      if (ops.length) Coop.syncFarm(ops);
      Coop.syncWeather(d.weather);
    }
    SFX.updateAmbient();
    if (typeof MadokaEvent !== 'undefined') MadokaEvent.onNewDay();
    UI.updateHUD();
  },

  // ------------------- 种田 / 伐木 / 挖矿 / 工具使用 -------------------
  farmAt(tx, ty) { return this.map.name === 'outdoor' ? Save.data.farm[tx + ',' + ty] : null; },
  inFarm(tx, ty) { const f = this.maps.outdoor.farm; return this.map.name === 'outdoor' && tx >= f.x0 && tx <= f.x1 && ty >= f.y0 && ty <= f.y1; },
  tryHarvest(tx, ty) {
    const f = this.farmAt(tx, ty);
    if (!f || !f.c) return false;
    const C = CROPS[f.c];
    if (f.g < C.days) return false;
    const inSeason = C.seasons && C.seasons.includes(this.season().id);
    const base = C.regrow ? 2 : 1;
    const n = base + (inSeason && Math.random() < 0.5 ? 1 : 0);
    const cropId = f.c;
    Save.data.bag[cropId] = (Save.data.bag[cropId] || 0) + n;
    Save.data.stats.harvest += n;
    UI.toast(`收获了 ${C.name} ×${n}${inSeason ? '（应季丰收！）' : ''}`, 2200, Art.icons[cropId]);
    this.popItem(tx * TILE + 8, ty * TILE + 4, Art.icons[cropId]);
    for (let k = 0; k < 8; k++) this.spawn('sparkle', tx * TILE + 8, ty * TILE + 8);
    if (C.regrow) f.g = C.days - C.regrow; else { f.c = null; f.g = 0; }
    this.player.action = 0.2;
    SFX.play('harvest');
    if (typeof Coop !== 'undefined') {
      Coop.syncFarm([{ k: tx + ',' + ty, f: { ...f } }], 'sparkle');
      Coop.syncAction('harvest', 0, tx, ty, 'sparkle', cropId);
    }
    Save.write();
    return true;
  },

  findNodeInFront(types) {
    const [tx, ty] = this.targetPoint(16);
    let best = null, bd = 24;
    for (const o of this.map.objects) {
      if (o.cleared || !o.nid || !types.includes(o.type)) continue;
      const d = Math.hypot(o.x - tx, (o.y - 5) - ty);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  },

  hitNode(o, tool) {
    const tier = this.toolTier(tool);
    if (tier < (o.tierReq || 0)) {
      const need = TIER_NAMES[o.tierReq] + TOOL_META[tool].name;
      UI.toast(`太硬啦！需要【${need}】才能采集（去找铁匠笨笨升级吧）`, 2600);
      SFX.play('pick');
      o.hitT = 0.2;
      return;
    }
    const dmg = [1, 1.6, 2.2, 3.2][tier];
    o.hp -= dmg;
    o.hitT = 0.24;
    SFX.play(tool === 'axe' ? 'chop' : 'pick');
    for (let k = 0; k < 6; k++) this.spawn(tool === 'axe' ? 'dust' : 'sparkle', o.x + (Math.random() - 0.5) * 10, o.y - 10);
    if (o.hp <= 0) {
      o.cleared = true;
      if (o.tx !== undefined) this.map.solid[o.ty * this.map.tw + o.tx] = this.map.baseSolid[o.ty * this.map.tw + o.tx];
      const respawnDays = (this.map.name === 'cave' || this.map.name === 'mine') ? 1 : (o.type === 'tree' ? 3 : 2);
      Save.data.clearedNodes[o.nid] = Save.data.day + respawnDays;
      SFX.play('break');
      let drop = 'wood', qty = 1;
      if (o.type === 'tree') { drop = 'wood'; qty = 3 + (tier >= 2 ? 1 : 0) + (tier >= 3 ? 1 : 0); Save.data.stats.chop++; }
      else if (o.type === 'stump') { drop = 'hardwood'; qty = 2 + (tier >= 3 ? 1 : 0); Save.data.stats.chop++; }
      else if (o.type === 'bush') { drop = 'wood'; qty = 1; Save.data.stats.chop++; }
      else if (o.type === 'rock') { drop = 'stone'; qty = 2 + (tier >= 2 ? 1 : 0); Save.data.stats.mine++; }
      else if (o.type === 'ore') {
        drop = o.ore === 'crystal' ? 'crystal' : (o.ore + '_ore');
        qty = (o.ore === 'crystal' ? 1 : 2) + (tier >= 2 ? 1 : 0) + (tier >= 3 ? 1 : 0);
        Save.data.stats.mine++;
      }
      Save.data.bag[drop] = (Save.data.bag[drop] || 0) + qty;
      const icon = Art.icons[drop];
      UI.toast(`获得了 ${ITEMS[drop].name} ×${qty}`, 1900, icon);
      this.popItem(o.x, o.y - 14, icon);
      if (typeof Coop !== 'undefined') Coop.syncNode(this.map.name, o, tool, true, respawnDays, drop);
      Save.write();
    } else {
      if (typeof Coop !== 'undefined') Coop.syncNode(this.map.name, o, tool, false, 0, null);
    }
  },

  useTool() {
    const p = this.player;
    if (this.busy || p.sit) return;
    if (p.fishing) { this.reelIn(); return; }
    if (p.action > 0) return;
    const item = this.hotbarItem();
    if (!item) return;
    const [tx, ty] = this.facingTile();
    if (this.tryHarvest(tx, ty)) return;
    p.action = 0.26; p.actionItem = item;
    const farm = Save.data.farm;

    if (item === 'hoe') {
      const tier = this.toolTier('hoe');
      const tiles = this.toolTiles(tx, ty, tier);
      let did = false;
      const ops = [];
      for (const [x, y] of tiles) {
        if (!this.inFarm(x, y)) continue;
        const key = x + ',' + y;
        if (!farm[key]) {
          farm[key] = { w: Save.data.weather === 'rain', c: null, g: 0 };
          ops.push({ k: key, f: { ...farm[key] } });
          for (let k = 0; k < 4; k++) this.spawn('dust', x * TILE + 8, y * TILE + 12);
          did = true;
        }
      }
      if (did) SFX.play('hoe');
      else if (this.map.name === 'outdoor' && !this.inFarm(tx, ty)) UI.toast('只能在围栏里的田地翻土哦', 1500);
      if (typeof Coop !== 'undefined') {
        if (ops.length) Coop.syncFarm(ops, 'dust');
        Coop.syncAction('hoe', tier, tx, ty, did ? 'dust' : null);
      }
    } else if (item === 'can') {
      const tier = this.toolTier('can');
      const tiles = this.toolTiles(tx, ty, tier);
      const ops = [];
      for (const [x, y] of tiles) {
        for (let k = 0; k < 5; k++) this.spawn('water', x * TILE + 8, y * TILE + 8);
        const key = x + ',' + y;
        if (farm[key] && this.map.name === 'outdoor') {
          farm[key].w = true;
          ops.push({ k: key, f: { ...farm[key] } });
        }
      }
      SFX.play('water');
      if (typeof Coop !== 'undefined') {
        if (ops.length) Coop.syncFarm(ops, 'water');
        Coop.syncAction('can', tier, tx, ty, 'water');
      }
    } else if (item === 'axe') {
      const tier = this.toolTier('axe');
      const node = this.findNodeInFront(['tree', 'stump', 'bush']);
      if (node) this.hitNode(node, 'axe');
      else SFX.play('chop');
      if (typeof Coop !== 'undefined') Coop.syncAction('axe', tier, tx, ty, null);
    } else if (item === 'pickaxe') {
      const tier = this.toolTier('pickaxe');
      const node = this.findNodeInFront(['rock', 'ore']);
      if (node) {
        this.hitNode(node, 'pickaxe');
        if (typeof Coop !== 'undefined') Coop.syncAction('pickaxe', tier, tx, ty, null);
      } else if (this.map.name === 'outdoor' && farm[tx + ',' + ty] && !farm[tx + ',' + ty].c) {
        delete farm[tx + ',' + ty]; SFX.play('hoe');
        for (let k = 0; k < 4; k++) this.spawn('dust', tx * TILE + 8, ty * TILE + 10);
        if (typeof Coop !== 'undefined') {
          Coop.syncFarm([{ k: tx + ',' + ty, f: null }], 'dust');
          Coop.syncAction('pickaxe', tier, tx, ty, 'dust');
        }
      } else {
        SFX.play('pick');
        if (typeof Coop !== 'undefined') Coop.syncAction('pickaxe', tier, tx, ty, null);
      }
    } else if (item === 'rod') {
      this.castRod();
    } else if (item === 'fertilizer') {
      const cnt = Save.data.bag.fertilizer || 0;
      if (cnt <= 0) { UI.toast('星尘肥料用完啦，去湖边找阿柴买一点吧', 1800); return; }
      const f = this.farmAt(tx, ty);
      if (!f || !f.c) { UI.toast('对着已经种下的作物撒星尘肥料哦', 1600); return; }
      const C = CROPS[f.c];
      if (f.g >= C.days) { UI.toast('这株作物已经成熟啦，按 E 收获吧！', 1600); return; }
      f.g = Math.min(C.days, (f.g || 0) + 1);
      f.w = true;
      Save.data.bag.fertilizer = cnt - 1;
      SFX.play('chime');
      for (let k = 0; k < 10; k++) this.spawn('sparkle', tx * TILE + 8, ty * TILE + 8);
      UI.toast(`撒上星尘肥料，${C.name} 飞快长大了一截！`, 1800);
      if (typeof Coop !== 'undefined') {
        Coop.syncFarm([{ k: tx + ',' + ty, f: { ...f } }], 'sparkle');
        Coop.syncAction('fertilizer', 0, tx, ty, 'sparkle');
      }
      UI.renderHotbar();
    } else if (item === 'love_latte' || item === 'berry_parfait') {
      const cnt = Save.data.bag[item] || 0;
      if (cnt <= 0) { UI.toast('已经吃光啦，去海风咖啡屋找米娅再点一份吧 ♥', 1800); return; }
      Save.data.bag[item] = cnt - 1;
      SFX.play('chime');
      for (let k = 0; k < 10; k++) this.spawn('heart', this.player.x + (Math.random() - 0.5) * 28, this.player.y - 16 - Math.random() * 14);
      UI.toast(item === 'love_latte' ? '☕ 喝了一口米娅拉花的海盐爱心拿铁，心里暖暖的 ♥' : '🍨 吃了一口草莓女仆圣代，甜度爆表元气满满 ♥', 2400);
      if (typeof Coop !== 'undefined') Coop.syncAction(item, 0, null, null, 'heart');
      UI.renderHotbar();
    } else if (item === 'star_elixir') {
      const cnt = Save.data.bag.star_elixir || 0;
      if (cnt <= 0) { UI.toast('星辉催熟魔药用完啦，去樱林天文台找芙蕾雅调制吧 ✦', 1800); return; }
      let grown = 0;
      const ops = [];
      for (const k in farm) {
        const f = farm[k];
        if (f && f.c && CROPS[f.c] && f.g < CROPS[f.c].days) { f.g = Math.min(CROPS[f.c].days, (f.g || 0) + 1); f.w = true; ops.push({ k, f: { ...f } }); grown++; }
      }
      Save.data.bag.star_elixir = cnt - 1;
      SFX.play('upgrade');
      for (let k = 0; k < 16; k++) this.spawn('sparkle', this.player.x + (Math.random() - 0.5) * 44, this.player.y - 10 - Math.random() * 24);
      UI.toast(grown > 0 ? `🔮 芙蕾雅的星辉魔药化作星雨洒遍农田，${grown} 株作物瞬间加速成长！✦` : '🔮 星光四溢！等田里播下种子再用星辉魔药效果更惊艳哦 ✦', 2600);
      if (typeof Coop !== 'undefined') {
        if (ops.length) Coop.syncFarm(ops, 'sparkle');
        Coop.syncAction('star_elixir', 0, null, null, 'sparkle');
      }
      UI.renderHotbar();
    } else if (item === 'sun_charm' || item === 'rain_charm') {
      const cnt = Save.data.bag[item] || 0;
      if (cnt <= 0) { UI.toast('星符用完啦，去找女巫芙蕾雅再求一张吧 ✦', 1800); return; }
      Save.data.bag[item] = cnt - 1;
      Save.data.weather = (item === 'sun_charm') ? 'sun' : 'rain';
      SFX.play('chime'); SFX.updateAmbient(); UI.updateHUD();
      for (let k = 0; k < 14; k++) this.spawn('sparkle', this.player.x + (Math.random() - 0.5) * 40, this.player.y - 18 - Math.random() * 18);
      UI.toast(item === 'sun_charm' ? '☀ 念动晴空星符，云层散去，天空瞬间放晴啦！' : (this.season().id === 'winter' ? '❄ 念动微雨星符，漫天晶莹的雪花缓缓飘落下来~' : '🌧 念动微雨星符，温柔的细雨伴着雨声沙沙落了下来~'), 2600);
      if (typeof Coop !== 'undefined') {
        Coop.syncWeather(Save.data.weather);
        Coop.syncAction(item, 0, null, null, 'sparkle');
      }
      UI.renderHotbar();
    } else if (item === 'omikuji_charm') {
      const cnt = Save.data.bag.omikuji_charm || 0;
      if (cnt <= 0) { UI.toast('樱缘御守签用完啦，去花海找巫女绯樱再求一支吧 🌸', 1800); return; }
      Save.data.bag.omikuji_charm = cnt - 1;
      const bonus = 30 + Math.floor(Math.random() * 50);
      Save.data.coins += bonus;
      SFX.play('birthday'); UI.updateHUD();
      for (let k = 0; k < 16; k++) this.spawn('heart', this.player.x + (Math.random() - 0.5) * 42, this.player.y - 14 - Math.random() * 24);
      UI.toast(`🌸 摇出【大吉 · 樱缘永结】！漫天樱瓣赐福，意外拾得幸运金币 +${bonus} G ♥`, 2800);
      if (typeof Coop !== 'undefined') Coop.syncAction(item, 0, null, null, 'heart');
      UI.renderHotbar();
    } else if (item === 'madoka_ribbon') {
      if (typeof MadokaEvent !== 'undefined') MadokaEvent.playSfx('musicbox');
      for (let k = 0; k < 14; k++) this.spawn('sparkle', this.player.x + (Math.random() - 0.5) * 38, this.player.y - 14 - Math.random() * 20, { color: k % 2 ? '#ff98c4' : '#caa6ff' });
      UI.toast('🎀 轻抚「褪色的粉红丝带」……微风里响起遥远的八音盒旋律与少女的誓言。', 3200, Art.icons.madoka_ribbon);
      if (typeof Coop !== 'undefined') Coop.syncAction(item, 0, null, null, 'sparkle');
    } else if (ITEMS[item] && ITEMS[item].crop) {
      const cnt = Save.data.bag[item] || 0;
      if (cnt <= 0) { UI.toast(`${ITEMS[item].name}用完啦，去集市找绒绒买吧！`, 1800); return; }
      const f = farm[tx + ',' + ty];
      if (!f || this.map.name !== 'outdoor') { UI.toast('先用锄头翻土，再撒种子吧', 1500); return; }
      if (f.c) return;
      f.c = ITEMS[item].crop; f.g = 0;
      Save.data.bag[item] = cnt - 1;
      for (let k = 0; k < 4; k++) this.spawn('dust', tx * TILE + 8, ty * TILE + 11);
      SFX.play('plant');
      if (typeof Coop !== 'undefined') {
        Coop.syncFarm([{ k: tx + ',' + ty, f: { ...f } }], 'dust');
        Coop.syncAction(item, 0, tx, ty, 'dust');
      }
      UI.renderHotbar();
    }
    Save.write();
  },

  // ------------------- 钓鱼（支持室外河流湖泊 + 秘洞灵池） -------------------
  castRod() {
    const p = this.player, v = DIRV[p.dir];
    let pt = null;
    for (let d = 14; d <= 44; d += 2) {
      const x = p.x + v[0] * d, y = p.y - 2 + v[1] * d;
      if (this.map.isWaterPx(x, y)) { pt = [x + v[0] * 6, y + v[1] * 6]; break; }
    }
    if (!pt || !this.map.isWaterPx(pt[0], pt[1])) { UI.toast('面朝水面才能钓鱼哦', 1500); return; }
    const tier = this.toolTier('rod');
    const wait = Math.max(0.8, (1.8 + Math.random() * 4.0) * (1 - tier * 0.2));
    const chestChance = 0.22 + tier * 0.06 + (Save.data.weather === 'rain' ? 0.05 : 0);
    p.fishing = { phase: 'cast', t: 0, x: pt[0], y: pt[1], bite: wait, window: 1.15 + tier * 0.3, hasChest: Math.random() < chestChance };
    SFX.play('splash');
    for (let k = 0; k < 6; k++) this.spawn('water', pt[0], pt[1]);
    if (typeof Coop !== 'undefined') Coop.sendStateNow();
  },
  rollFishingChest(loc, tier) {
    const pickWeighted = arr => {
      const isNight = this.isGhostNight();
      const ws = arr.map(x => x.w * (isNight && x.nightBoost ? x.nightBoost : 1));
      let r = Math.random() * ws.reduce((a, b) => a + b, 0);
      for (let i = 0; i < arr.length; i++) { r -= ws[i]; if (r <= 0) return arr[i]; }
      return arr[0];
    };
    const tr = pickWeighted(CHEST_LOOT.treasures);
    const bn = pickWeighted(CHEST_LOOT.bonuses);
    const gold = (loc === 'ocean' ? 55 : loc === 'cave' ? 65 : 35) + tier * 18 + Math.floor(Math.random() * 45);
    Save.data.coins += gold;
    Save.data.bag[tr.id] = (Save.data.bag[tr.id] || 0) + 1;
    Save.data.bag[bn.id] = (Save.data.bag[bn.id] || 0) + (bn.qty || 1);
    Save.data.stats.chests = (Save.data.stats.chests || 0) + 1;
    Save.write();
    UI.updateHUD();
    UI.renderHotbar();
    return {
      gold,
      items: [
        { id: tr.id, qty: 1, highlight: true },
        { id: bn.id, qty: bn.qty || 1, highlight: false },
      ],
      mainId: tr.id,
    };
  },
  updateFishing(dt) {
    const F = this.player.fishing;
    const prevPhase = F.phase;
    F.t += dt;
    if (F.phase === 'cast' && F.t > 0.35) { F.phase = 'wait'; F.t = 0; }
    else if (F.phase === 'wait' && F.t > F.bite) { F.phase = 'bite'; F.t = 0; SFX.play('bite'); this.spawn('ring', F.x, F.y); }
    else if (F.phase === 'bite' && F.t > F.window) { this.player.fishing = null; UI.toast('啊，鱼跑掉了…', 1500); }
    if (F.phase === 'wait' && Math.random() < dt * 0.8) this.spawn('ring', F.x, F.y);
    const K = this.keys;
    const joyMoved = typeof TouchCtrl !== 'undefined' && Math.hypot(TouchCtrl.dx || 0, TouchCtrl.dy || 0) > 0.35;
    if (joyMoved || K['w'] || K['a'] || K['s'] || K['d'] || K['arrowup'] || K['arrowdown'] || K['arrowleft'] || K['arrowright']) this.player.fishing = null;
    if (!this.player.fishing || this.player.fishing.phase !== prevPhase) {
      if (typeof Coop !== 'undefined') Coop.sendStateNow();
    }
  },
  reelIn() {
    const F = this.player.fishing;
    if (!F) return;
    let caughtId = null;
    let chestLoot = null;
    if (F.phase === 'bite') {
      const loc = this.map.name === 'cave' ? 'cave' : (this.map.isOceanPx && this.map.isOceanPx(F.x, F.y) ? 'ocean' : 'outdoor');
      const tier = this.toolTier('rod');
      const rain = Save.data.weather === 'rain';
      const pool = FISH.filter(f => f.loc === loc || f.loc === 'both');
      const weights = pool.map(f => f.w * (f.rare ? (1 + tier * 0.7) : 1) * (rain && (f.id === 'catfish' || f.id === 'lotus_carp') ? 1.8 : 1));
      const total = weights.reduce((a, b) => a + b, 0);
      let r = Math.random() * total, got = pool[0];
      for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) { got = pool[i]; break; } }
      caughtId = got.id;
      Save.data.bag[got.id] = (Save.data.bag[got.id] || 0) + 1;
      Save.data.stats.fish++;
      if (!Array.isArray(Save.data.fishLog)) Save.data.fishLog = [];
      let isNewFish = false;
      if (!got.icon && !Save.data.fishLog.includes(got.id)) {
        Save.data.fishLog.push(got.id);
        isNewFish = true;
      }
      SFX.play('catch');
      const totalSpecies = FISH.filter(f => !f.icon).length;
      const msg = got.id === 'boot' ? '钓到了…一只旧靴子？！'
        : isNewFish ? `✨ 新图鉴！钓到了 ${got.name}！（${Save.data.fishLog.length}/${totalSpecies}）`
        : got.rare ? `哇！钓到了珍稀的 ${got.name}！` : `钓到了 ${got.name}！`;
      UI.toast(msg, isNewFish ? 3200 : 2500, Art.icons[got.id]);
      this.popItem(this.player.x, this.player.y - 30, Art.icons[got.id]);
      if (F.hasChest && got.id !== 'boot') {
        chestLoot = this.rollFishingChest(loc, tier);
        for (let k = 0; k < 14; k++) this.spawn('sparkle', this.player.x + (Math.random() - 0.5) * 32, this.player.y - 18 - Math.random() * 18, { color: k % 2 ? '#ffe468' : '#9eeeff' });
      }
      Save.write();
    }
    this.player.fishing = null;
    this.player.action = 0.25; this.player.actionItem = 'rod';
    if (typeof Coop !== 'undefined') {
      Coop.sendStateNow();
      Coop.syncAction('rod', this.toolTier('rod'), null, null, chestLoot ? 'sparkle' : (caughtId ? 'water' : null), chestLoot ? chestLoot.mainId : caughtId);
    }
    if (chestLoot) {
      // 跟钓鱼一样轻盈无打断展示：头顶依次弹出宝箱与珍宝图标 + 顶部精致提示条！
      const parts = [`+${chestLoot.gold}G`];
      for (const e of chestLoot.items) {
        if (ITEMS[e.id]) parts.push(`${ITEMS[e.id].name} ×${e.qty}`);
      }
      setTimeout(() => {
        SFX.play('upgrade');
        if (Art.icons.chest) this.popItem(this.player.x, this.player.y - 36, Art.icons.chest);
        const mainIcon = Art.icons[chestLoot.mainId] || Art.icons.chest;
        setTimeout(() => { if (mainIcon) this.popItem(this.player.x + 8, this.player.y - 34, mainIcon); }, 220);
        UI.toast(`✨ 钓起钓鱼宝箱！获得 ${parts.join(' · ')}`, 3600, mainIcon);
      }, 280);
    }
  },

  // ------------------- 小猫 -------------------
  updateCat(dt) {
    const c = this.cat, h = this.hour();
    if (this.map.name !== 'outdoor') return;
    c.t -= dt;
    const night = h >= 21 || h < 6;
    if (night) {
      const hx = 524, hy = 282;
      if (Math.hypot(c.x - hx, c.y - hy) > 3) { c.state = 'walk'; c.tx = hx; c.ty = hy; }
      else c.state = 'sleep';
    } else if (c.t <= 0) {
      if (c.state === 'walk' || c.state === 'sleep') { c.state = Math.random() < 0.3 ? 'sleep' : 'idle'; c.t = 2 + Math.random() * 5; }
      else {
        const near = Math.random() < 0.35;
        const bx = near ? this.player.x : 540, by = near ? this.player.y : 315;
        c.tx = U.clamp(bx + (Math.random() - 0.5) * 140, 260, 820);
        c.ty = U.clamp(by + (Math.random() - 0.5) * 90, 275, 360);
        c.state = 'walk'; c.t = 6;
      }
    }
    if (c.state === 'walk') {
      const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy);
      if (d < 2) { c.state = 'idle'; c.t = 1 + Math.random() * 3; }
      else {
        const sp = 24 * dt;
        const nx = c.x + dx / d * sp, ny = c.y + dy / d * sp;
        if (!World.isSolid(this.map, nx, ny - 2)) { c.x = nx; c.y = ny; } else { c.state = 'idle'; c.t = 1; }
        c.dir = dx < 0 ? -1 : 1;
        c.anim += dt * 6;
      }
    }
    if (c.state === 'sleep' && Math.random() < dt * 0.6) this.spawn('z', c.x + 4, c.y - 10);
  },
  petCat() {
    const c = this.cat;
    if (c.state === 'sleep' && (this.hour() >= 21 || this.hour() < 6)) { UI.toast('小猫睡得正香… zzZ', 1800); this.spawn('heart', c.x, c.y - 12); return; }
    c.state = 'idle'; c.t = 3;
    c.dir = this.player.x < c.x ? -1 : 1;
    this.player.dir = Math.abs(c.x - this.player.x) >= Math.abs(c.y - this.player.y) ? (c.x >= this.player.x ? 'right' : 'left') : (c.y >= this.player.y ? 'down' : 'up');
    this.triggerInteractAnim('pet', null);
    for (let k = 0; k < 4; k++) setTimeout(() => this.spawn('heart', c.x + (Math.random() - 0.5) * 8, c.y - 12), k * 120);
    setTimeout(() => this.spawn('note', c.x + 2, c.y - 14), 220);
    SFX.play('meow');
    Save.data.stats.pets++;
    const lines = ['喵~', '喵呜～（蹭蹭）', '咕噜咕噜…', '喵！（翻肚皮）', '（小猫眯起了眼睛）'];
    UI.toast(lines[Math.floor(Math.random() * lines.length)], 1800);
  },

  // ------------------- 粒子（含四季花瓣/枫叶/雪花） -------------------
  spawn(type, x, y, o = {}) {
    const P = { type, x, y, vx: 0, vy: 0, life: 1, max: 1, ...o };
    const r = Math.random;
    switch (type) {
      case 'dust': Object.assign(P, { vx: (r() - 0.5) * 30, vy: -r() * 20, life: 0.5, max: 0.5, color: '#c09a6b' }); break;
      case 'water': Object.assign(P, { vx: (r() - 0.5) * 40, vy: -20 - r() * 30, life: 0.5, max: 0.5, color: r() < 0.5 ? '#bfeaff' : '#7fd1e6', g: 120 }); break;
      case 'sparkle': Object.assign(P, { vx: (r() - 0.5) * 40, vy: -r() * 40, life: 0.65, max: 0.65, color: o.color || '#fff6b0' }); break;
      case 'heart': Object.assign(P, { vx: (r() - 0.5) * 10, vy: -18, life: 1.2, max: 1.2 }); break;
      case 'z': Object.assign(P, { vx: 4, vy: -8, life: 1.6, max: 1.6 }); break;
      case 'ring': Object.assign(P, { life: 0.9, max: 0.9 }); break;
      case 'petal': Object.assign(P, { vx: 8 + r() * 10, vy: 8 + r() * 6, life: 4 + r() * 3, max: 7, ph: r() * 6, color: r() < 0.6 ? '#ffc2d4' : '#ffe0ea' }); break;
      case 'dandelion': Object.assign(P, { vx: 6 + r() * 8, vy: -2 + r() * 5, life: 5 + r() * 3, max: 8, ph: r() * 6, color: '#ffffff' }); break;
      case 'maple': {
        // 秋天多树种落叶：绯红枫叶 / 暖橙枫叶 / 扇形金黄银杏叶！
        const roll = r();
        const leafKind = roll < 0.36 ? 'mapleRed' : roll < 0.66 ? 'mapleGold' : 'ginkgo';
        const col = leafKind === 'mapleRed' ? (r() < 0.5 ? '#e03e36' : '#c82e34')
          : leafKind === 'mapleGold' ? (r() < 0.5 ? '#f08232' : '#ff9e42')
          : (r() < 0.5 ? '#ffd442' : '#f4ba28');
        Object.assign(P, { leafKind, vx: 9 + r() * 13, vy: 10 + r() * 7, life: 4.5 + r() * 3.5, max: 8, ph: r() * 6, color: col });
        break;
      }
      case 'snow': Object.assign(P, { vx: -6 + r() * 12, vy: 16 + r() * 15, life: 5 + r() * 3, max: 8, ph: r() * 6, color: '#ffffff', big: r() < 0.28 }); break;
      case 'breath': Object.assign(P, { vx: 4 + r() * 4, vy: -6 - r() * 3, life: 1.1, max: 1.1, s: 1.1 }); break;
      case 'smoke': Object.assign(P, { vx: 3 + r() * 3, vy: -10 - r() * 4, life: 2.6, max: 2.6, s: 1 }); break;
      case 'mist': Object.assign(P, { vx: (r() - 0.5) * 18, vy: -4 - r() * 9, life: 1.4, max: 1.4 }); break;
      case 'firefly': Object.assign(P, { life: 4 + r() * 4, max: 8, ph: r() * 6, ox: x, oy: y, color: o.color || '#fff6a0' }); break;
      case 'butterfly': Object.assign(P, { life: 10 + r() * 10, max: 20, ph: r() * 6, color: ['#ffffff', '#ffd166', '#a8c8ff', '#ffb3c8', '#d2a8ff'][Math.floor(r() * 5)], tx: x, ty: y }); break;
      case 'leaf': Object.assign(P, { vx: 10, vy: 6, life: 3, max: 3, ph: r() * 6, color: '#8fd07a' }); break;
      case 'note': Object.assign(P, { vx: (r() - 0.5) * 6, vy: -12, life: 1.8, max: 1.8, ch: Math.floor(r() * 2), color: ['#e2577a', '#5d82c6', '#d9a441'][Math.floor(r() * 3)] }); break;
      case 'rain': Object.assign(P, { vx: -30, vy: 220, life: 0.6, max: 0.6 }); break;
      case 'splashring': Object.assign(P, { life: 0.35, max: 0.35 }); break;
    }
    this.particles.push(P);
    return P;
  },
  popItem(x, y, icon) { if (icon) this.particles.push({ type: 'item', x, y, vx: 0, vy: -26, life: 1, max: 1, icon }); },
  updateParticles(dt) {
    const m = this.map, h = this.hour(), W = this.W / this.zoom, H = this.H / this.zoom;
    const vx0 = this.camX - W / 2, vy0 = this.camY - H / 2;
    const rain = Save.data.weather === 'rain';
    const S = this.season();
    const night = h >= 19.5 || h < 5.5;
    if (m.name === 'outdoor') {
      if (!rain) {
        const ptType = S.particle;
        for (const tr of m.cherries) {
          if (tr.cleared || tr.x < vx0 - 20 || tr.x > vx0 + W + 20 || tr.y < vy0 || tr.y > vy0 + H + 60) continue;
          if (Math.random() < dt * (S.id === 'autumn' ? 0.65 : 0.38)) this.spawn(ptType, tr.x + (Math.random() - 0.5) * 30, tr.y - 30 - Math.random() * 14);
        }
        // 秋天全山谷微风拂落红枫与金黄银杏叶！春天偶有蒲公英绒毛随风飘扬！
        if (S.id === 'autumn' && Math.random() < dt * 4.2) {
          this.spawn('maple', vx0 - 12 + Math.random() * (W + 12), vy0 - 6 + Math.random() * H * 0.45);
        } else if (S.id === 'spring' && Math.random() < dt * 1.1) {
          this.spawn('dandelion', vx0 - 6 + Math.random() * W, vy0 + Math.random() * H * 0.7);
        }
        // 花海区自动飘花瓣与蝴蝶！
        if (this.player.x < 400 && this.player.y > 360) {
          if (Math.random() < dt * 2.5) this.spawn(S.id === 'winter' ? 'snow' : S.id === 'autumn' ? 'maple' : 'petal', vx0 + Math.random() * W, vy0 - 4);
        }
      }
      const hs = m.house;
      if (Math.random() < dt * 2.2) this.spawn('smoke', hs.x - 57 + 84, hs.y - 101 + 1);
      if (m.animalHouses) {
        for (const ah of m.animalHouses) {
          if ((ah.kind === 'bear' || ah.kind === 'fox') && Math.random() < dt * 1.4) {
            this.spawn('smoke', ah.x + 20, ah.y - 66);
          }
        }
      }
      if (Math.random() < dt * 10) this.spawn('mist', m.fallX + (Math.random() - 0.5) * 32, m.cliffBot(m.fallX) + 12 + Math.random() * 6);
      const cnt = t => this.particles.reduce((a, p) => a + (p.type === t), 0);
      if (night && !rain && cnt('firefly') < 28 && Math.random() < dt * 6) {
        const fx = vx0 + Math.random() * W, fy = vy0 + Math.random() * H;
        // 萤火虫只在草地、花海、林间与岸边飞舞，绝不漂到深海海面上！
        if (!m.coastY || fy < m.coastY(fx) - 22) this.spawn('firefly', fx, fy);
      }
      if (!night && !rain && S.id !== 'winter' && cnt('butterfly') < 9 && Math.random() < dt * 0.9) {
        const bx = vx0 + Math.random() * W, by = vy0 + Math.random() * H;
        if (!m.coastY || by < m.coastY(bx) - 16) this.spawn('butterfly', bx, by);
      }
      if (S.id === 'winter' && (rain || Math.random() < dt * 6)) {
        for (let k = 0; k < (rain ? 3 : 1); k++) this.spawn('snow', vx0 + Math.random() * (W + 40), vy0 - 10);
      } else if (rain) {
        for (let k = 0; k < 6; k++) {
          this.spawn('rain', vx0 + Math.random() * (W + 60), vy0 - 20 + Math.random() * H * 0.3);
          if (Math.random() < 0.5) this.spawn('splashring', vx0 + Math.random() * W, vy0 + Math.random() * H);
        }
      }
    } else if (m.name === 'cave') {
      const cnt = this.particles.reduce((a, p) => a + (p.type === 'firefly'), 0);
      if (cnt < 22 && Math.random() < dt * 5) this.spawn('firefly', 40 + Math.random() * (m.pw - 80), 46 + Math.random() * (m.ph - 80), { color: Math.random() < 0.5 ? '#c69eff' : '#80f4ff' });
    } else if (m.name === 'mine') {
      if (m.torches && Math.random() < dt * 4) {
        const tc = m.torches[Math.floor(Math.random() * m.torches.length)];
        this.spawn('sparkle', tc[0] + (Math.random() - 0.5) * 4, tc[1] - 5, { color: Math.random() < 0.5 ? '#ffbe60' : '#ffe898', vy: -14 - Math.random() * 12 });
      }
    }
    if (m.name === 'interior' && Music.playing && Math.random() < dt * 1.6) this.spawn('note', m.recordPos.x + (Math.random() - 0.5) * 6, m.recordPos.y);
    if (m.name === 'outdoor' && Music.playing && Math.random() < dt * 0.5) this.spawn('note', this.player.x + 6, this.player.y - 26);

    for (const p of this.particles) {
      p.life -= dt;
      switch (p.type) {
        case 'petal': case 'leaf': case 'maple': case 'snow': case 'dandelion':
          p.x += (p.vx + Math.sin(this.t * (p.type === 'maple' ? 2.6 : 2.0) + p.ph) * (p.type === 'maple' ? 14 : 10)) * dt; p.y += p.vy * dt; break;
        case 'breath': p.x += p.vx * dt; p.y += p.vy * dt; p.s += dt * 1.6; break;
        case 'firefly':
          p.x = p.ox + Math.sin(this.t * 0.7 + p.ph) * 14; p.y = p.oy + Math.cos(this.t * 0.9 + p.ph * 2) * 8; break;
        case 'butterfly':
          if (Math.random() < dt * 0.5) { p.tx = p.x + (Math.random() - 0.5) * 80; p.ty = p.y + (Math.random() - 0.5) * 60; }
          p.x += (p.tx - p.x) * dt * 0.6 + Math.sin(this.t * 3 + p.ph) * 0.4; p.y += (p.ty - p.y) * dt * 0.6 + Math.cos(this.t * 5 + p.ph) * 0.5; break;
        case 'smoke': p.x += p.vx * dt; p.y += p.vy * dt; p.s += dt * 1.2; break;
        default:
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.g) p.vy += p.g * dt;
          if (p.type === 'dust' || p.type === 'sparkle') { p.vx *= 0.92; p.vy *= 0.92; }
          if (p.type === 'item') p.vy *= 0.94;
      }
    }
    this.particles = this.particles.filter(p => p.life > 0);
    if (this.particles.length > 900) this.particles.splice(0, this.particles.length - 900);
  },

  // ------------------- 相机 -------------------
  updateCamera(dt) {
    if (this.camOverride) { this.camX = this.camOverride.x; this.camY = this.camOverride.y; return; }
    const [tx, ty] = this.camTarget();
    const k = 1 - Math.exp(-dt * 8);
    this.camX += (tx - this.camX) * k; this.camY += (ty - this.camY) * k;
  },
  camTarget() {
    const m = this.map, p = this.player;
    const W = this.W / this.zoom, H = this.H / this.zoom;
    let x = p.x, y = p.y - 12;
    x = m.pw <= W ? m.pw / 2 : U.clamp(x, W / 2, m.pw - W / 2);
    y = m.ph <= H ? m.ph / 2 : U.clamp(y, H / 2, m.ph - H / 2);
    return [x, y];
  },
  snapCamera() { const [x, y] = this.camTarget(); this.camX = x; this.camY = y; },

  // ------------------- 光照 -------------------
  ambient() {
    if (this.map && this.map.isCave) return '#5c588e';
    if (this.map && this.map.isMine) return '#423b50';
    const h = this.hour();
    const keys = [[0, '#3a3a78'], [4.5, '#3a3a78'], [5.5, '#7a6aa8'], [6.5, '#e8c8d0'], [7.5, '#fff4ec'], [8.5, '#ffffff'], [16, '#ffffff'], [17.3, '#ffe4c8'], [18.4, '#f4a890'], [19.4, '#9a80b8'], [20.4, '#50508e'], [24, '#3a3a78'], [27, '#3a3a78']];
    let col = '#ffffff';
    for (let i = 0; i < keys.length - 1; i++) if (h >= keys[i][0] && h < keys[i + 1][0]) { col = U.mix(keys[i][1], keys[i + 1][1], (h - keys[i][0]) / (keys[i + 1][0] - keys[i][0])); break; }
    if (this.map && this.map.name === 'interior') {
      const lightsOn = Save.data.roomState.lightsOn !== false;
      if (!lightsOn) {
        // 关掉室内灯：晴夜深邃月光蓝，白天柔和遮光，凸显窗外月光/日光！
        const darkKeys = [
          [0, '#222b54'], [4.8, '#222b54'], [6.0, '#4a527a'], [7.5, '#7c809e'],
          [16.2, '#7c809e'], [17.8, '#665b7e'], [19.2, '#3a3e6c'], [20.2, '#222b54'], [27, '#222b54'],
        ];
        let dcol = '#222b54';
        for (let i = 0; i < darkKeys.length - 1; i++) {
          if (h >= darkKeys[i][0] && h < darkKeys[i + 1][0]) {
            dcol = U.mix(darkKeys[i][1], darkKeys[i + 1][1], (h - darkKeys[i][0]) / (darkKeys[i + 1][0] - darkKeys[i][0]));
            break;
          }
        }
        if (Save.data.weather === 'rain') dcol = U.mix(dcol, '#181c36', 0.35);
        // 电视后台播放且关灯时，让暗部更沉静深邃，烘托出极致的影院光影对比与氛围感！
        if (typeof TV !== 'undefined' && TV.playing) dcol = U.mix(dcol, '#141936', 0.28);
        return dcol;
      }
      // 开灯时：保留温柔暖光与角落层次（夜晚不发白，灯光氛围更立体）
      col = U.mix(col, '#ffeedc', 0.36);
      if (Save.data.weather === 'rain') col = U.mix(col, '#9aa4c4', 0.25);
      else if (Save.data.weather === 'cloud') col = U.mix(col, '#d8dcec', 0.14);
      return col;
    }
    if (Save.data.weather === 'rain') col = U.mix(col, '#9aa4c4', 0.36);
    else if (Save.data.weather === 'cloud') col = U.mix(col, '#d8dcec', 0.22);
    return col;
  },

  // ------------------- 渲染 -------------------
  render(dt) {
    const g = this.ctx, W = this.W, H = this.H;
    const PW = this.canvas.width, PH = this.canvas.height;
    if (PW <= 0 || PH <= 0 || W <= 0 || H <= 0) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    if (this.mode === 'title' || this.mode === 'loading' || (this.mode === 'creator' && !Save.data.appearance)) {
      Panorama.draw(g, PW, PH, this.t, 17.6 + Math.sin(this.t * 0.02) * 0.4, 'sun', [this.sprites.up[0]], this.seasonIdx());
      if (typeof Coop !== 'undefined') Coop.hideDOMOverlay();
      return;
    }
    if (this.mode === 'closeup') {
      Closeup.render(dt);
      if (typeof Coop !== 'undefined') Coop.hideDOMOverlay();
      return;
    }
    if (this.mode === 'panorama') {
      const sitters = typeof Coop !== 'undefined' ? Coop.panoramaSitters(this.sprites.up[0], this.panoMode) : [this.sprites.up[0]];
      const ph = this.panoHourOverride !== null ? this.panoHourOverride : this.hour();
      if (this.panoMode === 'oceanEast') Panorama.drawOcean(g, PW, PH, this.t, ph, this.seasonIdx(), sitters, 'east');
      else if (this.panoMode === 'oceanWest') Panorama.drawOcean(g, PW, PH, this.t, ph, this.seasonIdx(), sitters, 'west');
      else if (this.panoMode === 'oceanSouth' || this.panoMode === 'ocean') Panorama.drawOcean(g, PW, PH, this.t, ph, this.seasonIdx(), sitters, 'south');
      else if (this.panoMode === 'flower') Panorama.drawFlowerSea(g, PW, PH, this.t, ph, this.seasonIdx(), sitters);
      else if (this.panoMode === 'pavilion' && Panorama.drawPavilion) Panorama.drawPavilion(g, PW, PH, this.t, ph, Save.data.weather, sitters, this.seasonIdx());
      else if (this.panoMode === 'belltower' && Panorama.drawBelltower) Panorama.drawBelltower(g, PW, PH, this.t, ph, Save.data.weather, sitters, this.seasonIdx());
      else Panorama.draw(g, PW, PH, this.t, ph, Save.data.weather, sitters, this.seasonIdx());
      if (Save.data.weather === 'rain' || this.season().id === 'winter') this.drawScreenWeather(g, PW, PH);
      if (typeof Coop !== 'undefined') Coop.syncDOMOverlay();
      return;
    }
    this.renderWorld(g, W, H);
    if (typeof Coop !== 'undefined') Coop.syncDOMOverlay();
  },
  drawScreenWeather(g, W, H) {
    const snow = this.season().id === 'winter';
    g.fillStyle = snow ? 'rgba(255,255,255,0.75)' : 'rgba(200,220,255,0.5)';
    const n = snow ? 70 : 120;
    for (let k = 0; k < n; k++) {
      const x = (U.hash2(k, 1) * W + this.t * (snow ? 14 : 40) * (0.7 + U.hash2(k, 2))) % W;
      const y = (U.hash2(k, 3) * H + this.t * (snow ? 36 : 260) * (0.8 + U.hash2(k, 4) * 0.4)) % H;
      g.fillRect(W - x, y, snow ? 2 : 1, snow ? 2 : 4);
    }
  },
  renderWorld(g, W, H) {
    const m = this.map, z = this.zoom, t = this.t, h = this.hour();
    const HD = this.HD || 1;
    let cx = this.camX, cy = this.camY;
    if (z === 1) { cx = Math.round(cx); cy = Math.round(cy); }
    const ox = W / 2 - cx * z, oy = H / 2 - cy * z;
    g.fillStyle = m.isCave ? '#18142c' : m.isMine ? '#1a1522' : m.indoor ? '#2a2030' : this.season().grass[0];
    g.fillRect(0, 0, W * HD, H * HD);
    const tx0 = z === 1 ? Math.round(ox * HD) : ox * HD, ty0 = z === 1 ? Math.round(oy * HD) : oy * HD;
    g.setTransform(z * HD, 0, 0, z * HD, tx0, ty0);
    const vw = W / z, vh = H / z, vx0 = cx - vw / 2, vy0 = cy - vh / 2;
    g.drawImage(m.ground, 0, 0);
    const night = h >= 19.5 || h < 5.5;
    if (m.name === 'outdoor') {
      this.drawOutdoorDynamic(g, m, vx0, vy0, vw, vh, t);
      this.drawFootprints(g);
      if (typeof Ecology !== 'undefined') Ecology.drawWaterLayer(g, m, vx0, vy0, vw, vh, t, h, this.season().id);
    }
    if (m.name === 'cave') this.drawCaveDynamic(g, m, t);
    if (m.name === 'mine') this.drawMineDynamic(g, m, t);
    if (typeof InteriorsExtra !== 'undefined' && ['greenhouse', 'cafe', 'observatory', 'clocktower'].includes(m.name)) {
      InteriorsExtra.drawDynamic(g, m, t, h, Save.data.weather);
    }
    if (m.name === 'interior') {
      Interior.drawWindow(g, m.windowRect, Scenes.skyColors(h), night, t, Save.data.weather);
      Interior.drawPhotoWall(g, Photos.thumbs, night, t);
      if (m.wallDecor) for (const wd of m.wallDecor) g.drawImage(wd.spr, wd.x - wd.spr.ax, wd.y - wd.spr.ay);
    }

    const list = [];
    const inView = (x, y, r = 64) => x > vx0 - r && x < vx0 + vw + r && y > vy0 - 20 && y < vy0 + vh + r + 35;
    for (const o of m.objects) {
      if (o.cleared || o.indoor) continue;
      const rad = (o.type === 'house' || o.type === 'windmill' || o.type === 'lighthouse' || o.type === 'landmark' || o.type === 'torii' || o.type === 'waterTorii') ? 190 : o.type === 'animalHouse' ? 105 : (o.type === 'mineEntrance' || o.type === 'bamboo') ? 85 : 68;
      if (inView(o.x, o.y, rad)) list.push(o);
    }
    if (m.name === 'outdoor') {
      for (const key in Save.data.farm) {
        const f = Save.data.farm[key];
        if (!f.c) continue;
        const [tx, ty] = key.split(',').map(Number);
        list.push({ type: 'crop', f, x: tx * TILE + 8, y: ty * TILE + 15, tx, ty });
      }
      list.push({ type: 'cat', x: this.cat.x, y: this.cat.y });
      if (m.ghost && m.ghost.state !== 'hidden' && m.ghost.alpha > 0.02 && inView(m.ghost.x, m.ghost.y, 70)) {
        list.push(m.ghost);
      }
      if (m.driftBottlePos && Save.data.driftBottleDay !== Save.data.day && inView(m.driftBottlePos.x, m.driftBottlePos.y, 40)) {
        list.push({ type: 'driftBottle', x: m.driftBottlePos.x, y: m.driftBottlePos.y });
      }
      if (typeof MadokaEvent !== 'undefined') MadokaEvent.collectWorldObjects(list);
      if (typeof Ecology !== 'undefined') Ecology.collectDepthObjects(list, vx0, vy0, vw, vh, h, this.season().id, Save.data.weather);
    }
    if (typeof Coop !== 'undefined') {
      for (const peer of Coop.peers.values()) {
        if (peer.scene === m.name) {
          const sy = (peer.sit === 'oceanWest' || peer.sit === 'oceanEast') ? peer.y + 20 : peer.y;
          list.push({ type: 'peer', peer, x: peer.x, y: peer.y, sortY: sy });
        }
      }
    }
    const pSortY = (this.player.sit === 'oceanWest' || this.player.sit === 'oceanEast') ? this.player.y + 20 : this.player.y;
    list.push({ type: 'player', x: this.player.x, y: this.player.y, sortY: pSortY });
    list.sort((a, b) => (a.sortY !== undefined ? a.sortY : a.y) - (b.sortY !== undefined ? b.sortY : b.y));

    // 阴影
    for (const o of list) {
      if (o.type === 'tree') ellFill(g, o.x, o.y - 1, o.kind === 'pine' ? 9 : 14, 4, 'rgba(40,30,70,0.2)');
      else if (o.type === 'bamboo') ellFill(g, o.x, o.y - 1, 10, 3, 'rgba(26,56,42,0.22)');
      else if (o.type === 'player' && !this.player.sit) ellFill(g, o.x, o.y, 5, 2, 'rgba(40,30,70,0.25)');
      else if (o.type === 'peer' && !o.peer.sit) ellFill(g, o.x, o.y, 5, 2, 'rgba(40,30,70,0.25)');
      else if (o.type === 'cat' || o.type === 'npc' || o.type === 'madokaCameo') ellFill(g, o.x, o.y, 6, 2, 'rgba(40,30,70,0.25)');
      else if (o.type === 'bush' || o.type === 'rock' || o.type === 'ore') ellFill(g, o.x, o.y - 1, 8, 2, 'rgba(40,30,70,0.18)');
    }
    for (const o of list) this.drawObject(g, o, t, night);
    this.drawParticles(g);
    if (m.name === 'outdoor' && typeof Ecology !== 'undefined') {
      Ecology.drawSkyAtmosphere(g, m, vx0, vy0, vw, vh, t, h, this.season().id, Save.data.weather);
    }
    // 钓鱼线
    const F = this.player.fishing;
    if (F) {
      const p = this.player, v = DIRV[p.dir];
      const hx = p.x + v[0] * 8 + (p.dir === 'up' ? 4 : 0), hy = p.y - 22;
      const bob = F.phase === 'bite' ? Math.sin(t * 30) * 1.5 + 1 : Math.sin(t * 3) * 0.5;
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 0.6;
      g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo((hx + F.x) / 2, Math.max(hy, F.y) + 6, F.x, F.y + bob); g.stroke();
      R(g, Math.round(F.x) - 1, Math.round(F.y + bob) - 1, 3, 2, '#ff5a6a'); R(g, Math.round(F.x) - 1, Math.round(F.y + bob) + 1, 3, 1, '#ffffff');
      // 若这杆藏有钓鱼宝箱，浮漂上方会微微闪动一颗迷你金色宝箱提示！
      if (F.hasChest && (F.phase === 'wait' || F.phase === 'bite') && Art.icons.chest) {
        const cy = Math.round(F.y - 16 + Math.sin(t * 6) * 1.5);
        g.save();
        g.globalAlpha = 0.72 + Math.sin(t * 9) * 0.25;
        g.drawImage(Art.icons.chest, Math.round(F.x) - 7, cy, 14, 14);
        g.restore();
      }
      if (F.phase === 'bite') this.drawBang(g, p.x, p.y - 34);
    }
    if (typeof Coop !== 'undefined' && Coop.drawPeerFishing) Coop.drawPeerFishing(g, m, t);
    // 农田目标格子预览（支持升级后的多格范围预览！）
    const item = this.hotbarItem();
    if (m.name === 'outdoor' && !this.player.sit && !F && item && (item === 'hoe' || item === 'can' || item === 'fertilizer' || item.startsWith('seed_'))) {
      const [tx, ty] = this.facingTile();
      const tiles = (item === 'hoe' || item === 'can') ? this.toolTiles(tx, ty, this.toolTier(item)) : [[tx, ty]];
      const a = 0.52 + Math.sin(t * 5) * 0.18;
      g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 1;
      for (const [gx, gy] of tiles) if (this.inFarm(gx, gy)) g.strokeRect(gx * TILE + 0.5, gy * TILE + 0.5, 15, 15);
    }
    // 光照（全 2x Hi-Bit 分辨率柔滑径向光晕！）
    g.setTransform(1, 0, 0, 1, 0, 0);
    this.drawLighting(g, m, W * HD, H * HD, ox * HD, oy * HD, z * HD, night);
    // 室内后置发光层：窗外月光/阳光体积光束 + 电视低像素自发光与影院氛围光扇 + 星空投影仪！
    if (m.name === 'interior') {
      g.setTransform(z * HD, 0, 0, z * HD, tx0, ty0);
      const lightsOn = Save.data.roomState.lightsOn !== false;
      Interior.drawWindowLight(g, m.windowRect, h, Save.data.weather, lightsOn, t);
      if (typeof TV !== 'undefined' && TV.playing) {
        const watchers = [this.player];
        if (typeof Coop !== 'undefined') {
          for (const peer of Coop.peers.values()) if (peer.scene === 'interior') watchers.push(peer);
        }
        Interior.drawTVRoomLight(g, 176, 64, TV.lightState(), TV.pxCanvas, lightsOn, t, watchers);
      }
      if (Save.data.ownedFurniture.includes('projector') && !Save.data.hiddenFurniture.includes('projector') && Save.data.roomState.projOn) {
        Interior.drawProjectorOverlay(g, m.pw, m.ph, t);
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    if (m.name === 'outdoor' && typeof Ecology !== 'undefined' && (h >= 19.8 || h < 5.0) && m.coastY && vy0 + vh > 1250) {
      // 晴夜海岸自发光星海「蓝眼泪」荧光浪花（画在夜色暗幕之后，晶莹璀璨！）
      g.save();
      g.setTransform(z * HD, 0, 0, z * HD, tx0, ty0);
      g.globalCompositeOperation = 'lighter';
      const sx0 = Math.max(0, Math.floor(vx0 / 10) * 10);
      const sx1 = Math.min(m.pw, Math.ceil((vx0 + vw) / 10) * 10);
      for (let x = sx0; x < sx1; x += 10) {
        const cy = m.coastY(x);
        const pulse = Math.sin(t * 2.2 + x * 0.055) * 0.5 + 0.5;
        if (pulse < 0.35) continue;
        const wy = Math.round(cy + 3 + Math.sin(t * 1.9 + x * 0.03) * 3.5);
        g.globalAlpha = (pulse - 0.35) * 0.9;
        R(g, x, wy, 4, 1, '#7cf4ff');
        if (pulse > 0.78) P(g, x + 2, wy - 1, '#e8ffff');
      }
      g.restore();
    }
    if (m.name === 'outdoor' && Save.data.weather === 'rain' && this.season().id !== 'winter') {
      g.setTransform(z * HD, 0, 0, z * HD, ox * HD, oy * HD);
      g.fillStyle = 'rgba(210,225,255,0.55)';
      for (const p of this.particles) if (p.type === 'rain') g.fillRect(Math.round(p.x), Math.round(p.y), 0.5, 5);
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
  },

  drawOutdoorDynamic(g, m, vx0, vy0, vw, vh, t) {
    const tx0 = Math.max(0, Math.floor(vx0 / TILE)), ty0 = Math.max(0, Math.floor(vy0 / TILE));
    const tx1 = Math.min(m.tw - 1, Math.ceil((vx0 + vw) / TILE)), ty1 = Math.min(m.th - 1, Math.ceil((vy0 + vh) / TILE));
    // 水面波光
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      if (!m.water[ty * m.tw + tx]) continue;
      for (let k = 0; k < 2; k++) {
        const hx = U.hash2(tx * 3 + k, ty), hy = U.hash2(ty * 5 + k, tx);
        const s = Math.sin(t * (0.8 + hx) + hy * 6.28);
        const x = tx * TILE + Math.floor(hx * 14), y = ty * TILE + Math.floor(hy * 14);
        if (s > 0.55) R(g, x, y, s > 0.85 ? 3 : 2, 1, s > 0.85 ? '#ffffff' : '#bfeaff');
        else if (s < -0.6) R(g, x + Math.round(Math.sin(t + hx * 6) * 2), y, 4, 1, '#7fcde6');
      }
    }
    // 雾之星湖 · 幻想乡柔美流动湖雾带（清晨、傍晚与夜晚格外如梦似幻！）
    if (m.lake && vx0 + vw > m.lake.cx - m.lake.rx && vx0 < m.lake.cx + m.lake.rx && vy0 + vh > m.lake.cy - m.lake.ry && vy0 < m.lake.cy + m.lake.ry) {
      const h = this.hour();
      const mistA = (h < 8.5 || h > 17.2) ? 0.22 : 0.10;
      g.save();
      for (let k = 0; k < 5; k++) {
        const mx = m.lake.cx - 170 + ((t * (7 + k * 2.1) + k * 74) % 340);
        const my = m.lake.cy - 68 + k * 34 + Math.sin(t * 0.6 + k) * 5;
        g.globalAlpha = mistA * (0.7 + 0.3 * Math.sin(t * 0.9 + k * 1.7));
        ellFill(g, Math.round(mx), Math.round(my), 42 + k * 5, 7, '#eef4ff');
      }
      g.restore();
    }
    // 修复后的瀑布：从上游溪流顺滑跌落，直接砸入水潭中央并溅起水花与涟漪！
    const fx = m.fallX;
    if (fx + 30 > vx0 && fx - 30 < vx0 + vw && vy0 < 170) {
      for (let x = fx - 14; x <= fx + 14; x++) {
        const dist = Math.abs(x - fx);
        const crestOff = Math.round((dist * dist) / 48);
        const top = Math.floor(m.cliffTop(x)) - 3 + crestOff;
        const bot = Math.ceil(m.cliffBot(x)) + 16 - Math.round((dist * dist) / 42);
        const edge = dist > 10;
        const hx = U.hash2(x, 3) * 20;
        for (let y = top; y < bot; y++) {
          const v = (y - t * 76 + hx) % 9;
          const c = v < 0 ? v + 9 : v;
          if (y < top + 2) g.fillStyle = '#e8fbff';
          else g.fillStyle = c < 2 ? '#ffffff' : edge ? '#82d4eb' : (c < 5 ? '#d8f6ff' : '#9ee0f4');
          g.fillRect(x, y, 1, 1);
        }
      }
      // 落水点多层浪花与扩散波纹（直接在水面上！）
      const splashY = Math.ceil(m.cliffBot(fx)) + 15;
      g.strokeStyle = 'rgba(235,252,255,0.75)'; g.lineWidth = 1;
      for (let r = 0; r < 2; r++) {
        const ph = (t * 1.1 + r * 0.5) % 1;
        g.globalAlpha = (1 - ph) * 0.8;
        g.beginPath();
        g.ellipse(fx, splashY + 2, 14 + ph * 14, 5 + ph * 6, 0, 0, Math.PI * 2);
        g.stroke();
      }
      g.globalAlpha = 1;
      for (let k = 0; k < 9; k++) {
        const a = t * 3.5 + k * 0.9;
        ellFill(g, fx - 16 + k * 4, splashY + Math.sin(a) * 1.6, 3.2 + Math.sin(a * 1.4), 2.1, k % 2 ? '#ffffff' : '#dff8ff');
      }
      // 瀑布后秘洞微光提示（隐约透出紫蓝光晕）
      const gl = 0.25 + 0.15 * Math.sin(t * 2.5);
      g.globalAlpha = gl;
      ellFill(g, fx - 12, m.cliffBot(fx) + 3, 7, 5, '#c4a4ff');
      g.globalAlpha = 1;
    }
    // 南部星海海岸动态浪花（避开三座木栈桥，层层柔白海浪轻拍黄金沙滩！）
    if (m.coastY && vy0 + vh > 1240) {
      const sx0 = Math.max(0, Math.floor(vx0 / 6) * 6);
      const sx1 = Math.min(m.pw, Math.ceil((vx0 + vw) / 6) * 6);
      const onPierX = x => [m.seaPier, m.westPier, m.eastPier].some(pr => pr && x >= pr.x - 2 && x <= pr.x + pr.w + 2);
      for (let x = sx0; x < sx1; x += 6) {
        if (onPierX(x)) continue;
        const cy = m.coastY(x);
        const w1 = Math.sin(t * 1.9 + x * 0.03) * 3.5;
        const w2 = Math.sin(t * 1.4 + x * 0.025 + 2.1) * 4;
        R(g, x, Math.round(cy + 1 + w1), 5, 1, 'rgba(246,253,255,0.82)');
        R(g, x + 1, Math.round(cy + 14 + w2), 4, 1, 'rgba(218,248,255,0.52)');
      }
    }
    // 耕地
    const farm = Save.data.farm;
    for (const key in farm) {
      const [tx, ty] = key.split(',').map(Number);
      if (tx < tx0 - 1 || tx > tx1 + 1 || ty < ty0 - 1 || ty > ty1 + 1) continue;
      const f = farm[key];
      const s = Art.getSoil(f.w, !!farm[tx + ',' + (ty - 1)], !!farm[tx + ',' + (ty + 1)], !!farm[(tx - 1) + ',' + ty], !!farm[(tx + 1) + ',' + ty]);
      g.drawImage(s, tx * TILE, ty * TILE);
    }
  },

  drawCaveDynamic(g, m, t) {
    // 洞内灵池闪烁光点
    for (let k = 0; k < 22; k++) {
      const a = U.hash2(k, 5) * Math.PI * 2, r = Math.sqrt(U.hash2(k, 6)) * 0.85;
      const x = Math.round(m.pool.cx + Math.cos(a) * m.pool.rx * r);
      const y = Math.round(m.pool.cy + Math.sin(a) * m.pool.ry * r);
      if (Math.sin(t * 2 + k) > 0.35) R(g, x, y, 2, 1, k % 2 ? '#d8ffff' : '#a8f0ff');
    }
    // 洞口微光水帘
    for (let x = 188; x < 228; x++) {
      const v = (t * 60 + x * 5) % 10;
      g.fillStyle = v < 3 ? 'rgba(230,252,255,0.85)' : 'rgba(130,218,244,0.65)';
      g.fillRect(x, m.ph - 12, 1, 12);
    }
  },

  drawMineDynamic(g, m, t) {
    if (!m.torches) return;
    for (const [tx, ty] of m.torches) {
      const fl = Math.round(Math.sin(t * 13 + tx) * 1);
      ellFill(g, tx, ty - 4, 3.2, 3, '#ff7828');
      ellFill(g, tx + fl * 0.5, ty - 5, 2.2, 2.2, '#ffc848');
      P(g, tx, ty - 6, '#fff8c0');
    }
    // 南出口微弱自然天光
    g.save();
    g.fillStyle = 'rgba(205,220,248,0.16)';
    g.fillRect(202, m.ph - 14, 44, 14);
    g.restore();
  },

  drawObject(g, o, t, night) {
    const shake = o.hitT > 0 ? Math.round(Math.sin(o.hitT * 65) * 2) : 0;
    switch (o.type) {
      case 'tree': {
        const list = Art.trees[o.kind] || Art.trees.oak;
        const s = list[(o.var || 0) % list.length];
        const isHD = !!s.hd;
        const dw = isHD ? s.width / 2 : s.width, dh = isHD ? s.height / 2 : s.height;
        const splitSrc = isHD ? (s.height - (o.kind === 'pine' ? 24 : 48)) : (s.height - (o.kind === 'pine' ? 12 : 24));
        const splitDst = isHD ? splitSrc / 2 : splitSrc;
        const sway = Math.round(Math.sin(t * 1.1 + o.sway) * (Save.data.weather === 'rain' ? 1.3 : 0.7)) + shake;
        const x = o.x - s.ax, y = o.y - s.ay;
        g.drawImage(s, 0, splitSrc, s.width, s.height - splitSrc, x + shake, y + splitDst, dw, dh - splitDst);
        g.drawImage(s, 0, 0, s.width, splitSrc, x + sway, y, dw, splitDst);
        break;
      }
      case 'bush': {
        const s = Art.bushes[(o.var || 0) % Art.bushes.length];
        g.drawImage(s, o.x - s.ax + shake, o.y - s.ay);
        break;
      }
      case 'rock': {
        const s = Art.rocks[(o.var || 0) % Art.rocks.length];
        g.drawImage(s, o.x - s.ax + shake, o.y - s.ay);
        break;
      }
      case 'stump': g.drawImage(Art.stump, o.x - Art.stump.ax + shake, o.y - Art.stump.ay); break;
      case 'ore': {
        const s = Art.ores[o.ore];
        g.drawImage(s, o.x - s.ax + shake, o.y - s.ay);
        if ((o.ore === 'crystal' || o.ore === 'gold') && Math.sin(t * 3 + o.x) > 0.82) P(g, o.x + ((o.x % 7) - 3), o.y - 10, '#ffffff');
        break;
      }
      case 'house': {
        const s = Art.house;
        Art.drawSpr(g, s, o.x, o.y);
        const dk = this.darkness();
        if (dk > 0.15) {
          g.globalAlpha = Math.min(1, dk * 1.3);
          for (const L of s.lights) {
            if (L.round) ellFill(g, o.x + L.x + L.w / 2 - 0.5, o.y + L.y + L.h / 2 - 0.5, L.w / 2, L.h / 2, '#ffd98a');
            else { R(g, o.x + L.x, o.y + L.y, L.w, L.h, '#ffd98a'); R(g, o.x + L.x + L.w / 2 - 1, o.y + L.y, 2, L.h, '#e0a860'); }
          }
          g.globalAlpha = 1;
        }
        break;
      }
      case 'animalHouse': {
        const s = Art.animalHouses[o.kind];
        g.drawImage(s, o.x - s.ax, o.y - s.ay);
        const dk = this.darkness();
        if (dk > 0.15 && s.lights) {
          g.globalAlpha = Math.min(1, dk * 1.3);
          for (const L of s.lights) R(g, o.x + L.x, o.y + L.y, L.w, L.h, '#ffd98a');
          g.globalAlpha = 1;
        }
        if (o.kind === 'bear') {
          // 铁匠屋锻造炉动态火光
          const fl = Math.sin(t * 14) > 0 ? 1 : 0;
          R(g, o.x + 17, o.y - 14 - fl, 6, 4 + fl, '#ff9838');
          R(g, o.x + 18, o.y - 13, 4, 2, '#fff090');
        }
        break;
      }
      case 'mineEntrance': {
        const s = Art.mineEntrance;
        g.drawImage(s, o.x - s.ax, o.y - s.ay);
        const fl = Math.sin(t * 8) > 0 ? '#fff6a8' : '#ffd258';
        R(g, o.x - 12, o.y - 25, 2, 4, fl);
        break;
      }
      case 'lighthouse': {
        const s = Art.lighthouse;
        Art.drawSpr(g, s, o.x, o.y);
        const dk = this.darkness();
        if (dk > 0.12) {
          if (s.lights) {
            g.globalAlpha = Math.min(1, dk * 1.3);
            for (const L of s.lights) {
              if (L.round) ellFill(g, o.x + L.x + L.w / 2, o.y + L.y + L.h / 2, L.w / 2, L.h / 2, '#ffd98a');
              else R(g, o.x + L.x, o.y + L.y, L.w, L.h, '#ffd98a');
            }
            g.globalAlpha = 1;
          }
          if (s.beacon) {
            const bx = o.x + s.beacon.dx, by = o.y + s.beacon.dy;
            const ang = t * 0.7;
            g.save();
            g.globalCompositeOperation = 'lighter';
            g.fillStyle = `rgba(255,244,175,${(0.24 * Math.min(1, dk * 1.5)).toFixed(3)})`;
            g.beginPath();
            g.moveTo(bx, by);
            g.lineTo(bx + Math.cos(ang - 0.17) * 168, by + Math.sin(ang - 0.17) * 168);
            g.lineTo(bx + Math.cos(ang + 0.17) * 168, by + Math.sin(ang + 0.17) * 168);
            g.closePath();
            g.fill();
            g.restore();
          }
        }
        break;
      }
      case 'landmark': {
        const s = Art[o.kind];
        if (!s) break;
        Art.drawSpr(g, s, o.x, o.y);
        const dk = this.darkness();
        if (dk > 0.14 && s.lights) {
          g.globalAlpha = Math.min(1, dk * 1.25);
          for (const L of s.lights) {
            const col = L.col || (o.kind === 'observatory' && L.h > 10 ? '#b8d8ff' : '#ffd98a');
            if (L.round) ellFill(g, o.x + L.x + L.w / 2, o.y + L.y + L.h / 2, L.w / 2, L.h / 2, col);
            else R(g, o.x + L.x, o.y + L.y, L.w, L.h, col);
          }
          g.globalAlpha = 1;
        }
        // 云边大钟楼：实时随游戏时间精准转动的金色时针与分针！
        if (o.kind === 'clockTower' && s.clockCenter) {
          const cx = o.x + s.clockCenter.dx, cy = o.y + s.clockCenter.dy;
          const h = this.hour();
          const hAng = ((h % 12) / 12) * Math.PI * 2 - Math.PI / 2;
          const mAng = ((h % 1)) * Math.PI * 2 - Math.PI / 2;
          g.strokeStyle = '#47323f'; g.lineWidth = 1.6;
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(hAng) * 5.2, cy + Math.sin(hAng) * 5.2); g.stroke();
          g.strokeStyle = '#c84b68'; g.lineWidth = 1.1;
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(mAng) * 7.6, cy + Math.sin(mAng) * 7.6); g.stroke();
          P(g, Math.round(cx), Math.round(cy), '#47323f');
        }
        break;
      }
      case 'peer': {
        if (typeof Coop !== 'undefined') Coop.drawPeer(g, o.peer, t);
        break;
      }
      case 'torii': {
        if (Art.torii) Art.drawSpr(g, Art.torii, o.x, o.y);
        break;
      }
      case 'waterTorii': {
        // 雾之星湖水中鸟居：水面红影涟漪 + 典雅朱红鸟居
        g.save();
        g.globalAlpha = 0.26;
        const rip = Math.round(Math.sin(t * 2.4) * 1.5);
        R(g, o.x - 21 + rip, o.y + 1, 5, 11, '#d23244');
        R(g, o.x + 14 - rip, o.y + 1, 5, 11, '#d23244');
        R(g, o.x - 24 - rip, o.y + 8, 46, 3, '#d23244');
        g.restore();
        if (Art.waterTorii) Art.drawSpr(g, Art.waterTorii, o.x, o.y);
        break;
      }
      case 'bamboo': {
        const sp = Art.bamboos && Art.bamboos[o.var % Art.bamboos.length];
        if (sp) {
          const sw = Math.sin(t * 1.7 + (o.sway || 0)) * 0.7;
          g.save();
          g.translate(o.x, o.y);
          g.transform(1, 0, sw * 0.025, 1, 0, 0);
          Art.drawSpr(g, sp, 0, 0);
          g.restore();
        }
        break;
      }
      case 'ghost': {
        const sp = Art.npcs && Art.npcs.ghost;
        if (!sp) break;
        const dir = o.dir || 'down';
        const img = (dir === 'down' && o.blink < 0) ? sp.downBlink : ((sp[dir] && sp[dir][0]) || sp.idle);
        const floatY = Math.sin(t * 2.6) * 2.6;
        const gx = Math.round(o.x), gy = Math.round(o.y - 3 + floatY);
        g.save();
        g.globalAlpha = U.clamp(o.alpha * (0.9 + Math.sin(t * 3.4) * 0.08), 0, 0.94);
        // 脚下柔美冰蓝幽影光晕
        ellFill(g, gx, Math.round(o.y), 7, 2.5, 'rgba(130,224,255,0.38)');
        g.drawImage(img, gx - img.ax, gy - img.ay);
        // 左右环绕的 2 团发光青蓝小鬼火！
        for (let k = 0; k < 2; k++) {
          const ang = t * 2.2 + k * Math.PI;
          const wx = Math.round(gx + Math.cos(ang) * 13);
          const wy = Math.round(gy - 16 + Math.sin(ang * 1.4) * 4);
          ellFill(g, wx, wy, 2.5, 3, 'rgba(104,220,255,0.48)');
          R(g, wx - 1, wy - 1, 2, 2, '#9eeeff');
          P(g, wx, wy - 2, '#ffffff');
        }
        g.restore();
        if (o.state === 'flee') this.drawBang(g, gx, gy - 34, true);
        break;
      }
      case 'campfire': {
        const lit = Save.data.campfireOn !== false;
        const spr = lit ? Art.beachCampfireLit : Art.beachCampfireOff;
        if (spr) g.drawImage(spr, o.x - spr.ax, o.y - spr.ay);
        if (lit) {
          const fl = Math.round(Math.sin(t * 14) * 1.2);
          ellFill(g, o.x, o.y - 8 + fl, 3, 3.5, '#ffd452');
          P(g, o.x + (fl > 0 ? 1 : -1), o.y - 12, '#fff8c0');
        }
        break;
      }
      case 'driftBottle': {
        const spr = Art.driftBottle;
        if (spr) {
          const bob = Math.round(Math.sin(t * 2.2) * 0.8);
          g.drawImage(spr, o.x - spr.ax, o.y - spr.ay + bob);
          if (Math.sin(t * 5) > 0.35) P(g, o.x - 4, o.y - 8 + bob, '#ffffff');
        }
        break;
      }
      case 'windmill': {
        const s = Art.windmill;
        g.drawImage(s, o.x - s.ax, o.y - s.ay);
        const dk = this.darkness();
        if (dk > 0.15 && s.lights) {
          g.globalAlpha = Math.min(1, dk * 1.3);
          for (const L of s.lights) R(g, o.x + L.x, o.y + L.y, L.w, L.h, '#ffd98a');
          g.globalAlpha = 1;
        }
        // 大气木格帆布风车叶片（半径 37px）
        const cx = o.x + (s.hub ? s.hub.dx : 0), cy = o.y + (s.hub ? s.hub.dy : -78);
        const rad = 37;
        for (let i = 0; i < 4; i++) {
          const a = t * 0.65 + i * Math.PI / 2;
          const ux = Math.cos(a), uy = Math.sin(a);
          const px = -uy, py = ux; // 法向量（帆翼宽度方向）
          // 柔和奶油粉网格帆布翼
          g.beginPath();
          g.moveTo(cx + ux * 8, cy + uy * 8);
          g.lineTo(cx + ux * rad, cy + uy * rad);
          g.lineTo(cx + ux * rad + px * 9, cy + uy * rad + py * 9);
          g.lineTo(cx + ux * 8 + px * 7, cy + uy * 8 + py * 7);
          g.closePath();
          g.fillStyle = 'rgba(255,244,232,0.92)';
          g.fill();
          g.strokeStyle = '#c98856'; g.lineWidth = 1.2;
          g.stroke();
          // 帆布木格横档
          g.strokeStyle = '#b47244'; g.lineWidth = 0.9;
          for (let d = 14; d < rad - 2; d += 7) {
            g.beginPath();
            g.moveTo(cx + ux * d, cy + uy * d);
            g.lineTo(cx + ux * d + px * (7 + (d / rad) * 2), cy + uy * d + py * (7 + (d / rad) * 2));
            g.stroke();
          }
          // 粗壮主木梁
          g.strokeStyle = OUT; g.lineWidth = 3.2;
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + ux * rad, cy + uy * rad); g.stroke();
          g.strokeStyle = '#d99e66'; g.lineWidth = 1.6;
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + ux * rad, cy + uy * rad); g.stroke();
        }
        ellFill(g, cx, cy, 3.8, 3.8, OUT);
        ellFill(g, cx, cy, 2.6, 2.6, '#c4586a');
        P(g, Math.round(cx - 1), Math.round(cy - 1), '#ffd6dc');
        break;
      }
      case 'npc': {
        const sp = Art.npcs[o.id];
        const dir = o.dir || 'down';
        const cyc = [0, 1, 0, 2];
        const f = o.moving ? cyc[Math.floor(o.anim || 0) % 4] : 0;
        const img = (dir === 'down' && !o.moving && o.blink < 0)
          ? sp.downBlink
          : ((sp[dir] && sp[dir][f]) || sp.idle);
        const bob = o.moving ? (f !== 0 ? -1 : 0) : (Math.sin(t * 2.5 + o.x) > 0.72 ? -1 : 0);
        const nx = Math.round(o.x), ny = Math.round(o.y);
        g.drawImage(img, nx - img.ax, ny - img.ay + bob);
        // 阿柴在星湖木码头垂钓时的专属鱼竿与浮标动画！
        if (!o.moving && o.target && o.target.activity === 'fish') {
          const rx = nx + 4, ry = ny - 9;
          const fx = nx + 5, fy = ny + 18 + Math.round(Math.sin(t * 3.2) * 1);
          g.strokeStyle = '#9c6440'; g.lineWidth = 1.4;
          g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx + 6, ry + 7); g.stroke();
          g.strokeStyle = 'rgba(240,250,255,0.85)'; g.lineWidth = 0.7;
          g.beginPath(); g.moveTo(rx + 6, ry + 7); g.quadraticCurveTo(rx + 8, ry + 15, fx, fy); g.stroke();
          R(g, fx - 1, fy - 1, 3, 2, '#ff5a6a'); R(g, fx - 1, fy + 1, 3, 1, '#ffffff');
          if (Math.sin(t * 2.5) > 0.5) {
            g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 0.6;
            g.beginPath(); g.ellipse(fx, fy + 1, 4, 1.8, 0, 0, Math.PI * 2); g.stroke();
          }
        }
        // 星露谷风头顶小表情气泡（聊天气泡 / 音符 / 爱心 / 打铁星光）
        if (!o.moving && o.emoteT > 0) {
          const bx = nx - 5, by = ny - 42 + Math.round(Math.sin(t * 4) * 1);
          R(g, bx, by, 11, 8, OUT); R(g, bx + 1, by + 1, 9, 6, '#fffdf8');
          P(g, bx + 4, by + 8, OUT); P(g, bx + 5, by + 8, '#fffdf8'); P(g, bx + 6, by + 8, OUT);
          if (o.emoteKind === 'heart') {
            P(g, bx + 4, by + 2, '#ff5c8a'); P(g, bx + 6, by + 2, '#ff5c8a');
            R(g, bx + 3, by + 3, 5, 1, '#ff5c8a'); R(g, bx + 4, by + 4, 3, 1, '#ff5c8a'); P(g, bx + 5, by + 5, '#ff5c8a');
          } else if (o.emoteKind === 'note') {
            R(g, bx + 5, by + 2, 1, 4, '#5d82c6'); R(g, bx + 3, by + 5, 3, 1, '#5d82c6'); R(g, bx + 6, by + 2, 2, 1, '#5d82c6');
          } else if (o.emoteKind === 'chat') {
            const d3 = Math.floor(t * 4) % 3;
            for (let k = 0; k < 3; k++) P(g, bx + 3 + k * 2, by + 4 - (k === d3 ? 1 : 0), '#7a6476');
          } else if (o.emoteKind === 'fish') {
            R(g, bx + 4, by + 3, 4, 2, '#58a8e8'); P(g, bx + 3, by + 3, '#58a8e8'); P(g, bx + 7, by + 3, '#ffffff');
          } else {
            P(g, bx + 5, by + 2, '#f0b830'); R(g, bx + 4, by + 3, 3, 1, '#f0b830'); P(g, bx + 5, by + 4, '#f0b830');
          }
        }
        break;
      }
      case 'madokaCameo': {
        if (typeof MadokaEvent !== 'undefined') MadokaEvent.drawWorldCameo(g, o, t);
        break;
      }
      case 'altar': {
        const s = o.spr;
        const bob = Math.round(Math.sin(t * 2.4) * 1.2);
        g.drawImage(s, o.x - s.ax, o.y - s.ay);
        if (Math.sin(t * 4) > 0) P(g, o.x, o.y - 24 + bob, '#ffffff');
        break;
      }
      case 'furn': {
        const s = o.spr;
        g.drawImage(s, o.x - s.ax, o.y - s.ay);
        Interior.drawFurnitureAnim(g, o, t, Save.data.roomState);
        if (o.fid === 'cat_tree') {
          const cat = Art.cat.sleep;
          if (cat.hd) g.drawImage(cat, o.x - 8, o.y - 35, cat.width / 2, cat.height / 2);
          else g.drawImage(cat, o.x - 10, o.y - 36);
        }
        break;
      }
      case 'fence': {
        const fp = Art.fencePost;
        if (o.r) for (const ry of [o.y - 11, o.y - 6]) { R(g, o.x, ry - 1, 16, 4, OUT); R(g, o.x, ry, 16, 2, '#c98c55'); R(g, o.x, ry, 16, 1, '#e2ad74'); }
        if (o.d) { R(g, o.x - 2, o.y - 6, 4, 16, OUT); R(g, o.x - 1, o.y - 6, 2, 16, '#c98c55'); }
        g.drawImage(fp, o.x - fp.ax, o.y - fp.ay);
        break;
      }
      case 'mailbox': { const s = Art.mailbox[Save.data.letterRead ? 0 : 1]; g.drawImage(s, o.x - s.ax, o.y - s.ay); if (!Save.data.letterRead) this.drawBang(g, o.x, o.y - 26 + Math.sin(t * 4) * 1.5, true); break; }
      case 'crop': {
        const f = o.f, C = CROPS[f.c];
        if (!C || !Art.crops[f.c]) break;
        const st = f.g >= C.days ? 3 : f.g <= 0 ? 0 : f.g < C.days * 0.45 ? 1 : 2;
        const s = Art.crops[f.c][st];
        const sw = st > 0 ? Math.round(Math.sin(t * 1.5 + o.tx) * 0.6) : 0;
        const baseY = st === 0 ? (o.ty * TILE) : (o.ty * TILE + 13 - s.height + (s.width > 16 ? 1 : 0));
        g.drawImage(s, o.tx * TILE + 8 - (s.width >> 1) + sw, baseY);
        if (st === 3 && Math.sin(t * 2 + o.tx * 1.7 + o.ty) > 0.97) this.spawn('sparkle', o.x + (Math.random() - 0.5) * 10, o.y - 10);
        break;
      }
      case 'cat': {
        const c = this.cat, A = Art.cat;
        const s = c.state === 'sleep' ? (c.dir < 0 ? A.sleepL : A.sleep) : (c.dir < 0 ? A.left : A.right)[c.state === 'walk' ? Math.floor(c.anim) % 2 : 0];
        if (s.hd) Art.drawSpr(g, s, Math.round(c.x), Math.round(c.y));
        else g.drawImage(s, Math.round(c.x) - 8, Math.round(c.y) - 12);
        break;
      }
      case 'eco': {
        if (typeof Ecology !== 'undefined') Ecology.drawCreature(g, o.kind, o.e, t);
        break;
      }
      case 'player': this.drawPlayer(g, t); break;
      case 'tv': case 'music': case 'spr': default: {
        if (o.spr) g.drawImage(o.spr, o.x - o.spr.ax, o.y - o.spr.ay);
        if (o.lamp && this.map.name === 'interior' && Save.data.roomState.lightsOn === false) {
          // 关灯时灯罩变暗
          g.save();
          g.fillStyle = 'rgba(42,38,68,0.48)';
          if (o.lamp === 'floor') g.fillRect(o.x - 5, o.y - 33, 10, 9);
          else if (o.lamp === 'nightstand') g.fillRect(o.x - 5, o.y - 25, 10, 6);
          g.restore();
        }
        if (o.type === 'music' && Music.playing) {
          const rp = this.map.recordPos, a = t * 6;
          P(g, Math.round(rp.x - 6 + Math.cos(a) * 3), Math.round(rp.y - 7 + Math.sin(a) * 3), '#ffffff');
        }
      }
    }
    // 采集血条（仅受伤时显示）
    if (o.nid && !o.cleared && o.hp < o.maxHp) {
      const w = 16, pct = Math.max(0, o.hp / o.maxHp);
      R(g, o.x - 8, o.y + 1, w, 3, OUT);
      R(g, o.x - 7, o.y + 2, Math.round((w - 2) * pct), 1, '#ffd166');
    }
  },
  drawPlayer(g, t) {
    const p = this.player, S = this.sprites;
    const dir = p.dir;
    const anim = this.interactAnim;
    if (p.sit) {
      const sitSpr = (S[dir] || S.up)[0];
      const isHD = !!sitSpr.hd;
      const sw = sitSpr.width || (isHD ? 40 : 20), sh = sitSpr.height || (isHD ? 56 : 28);
      const cropSrcH = isHD ? sh - 8 : sh - 4;
      const dw = isHD ? sw / 2 : sw, dh = isHD ? cropSrcH / 2 : cropSrcH;
      g.drawImage(sitSpr, 0, 0, sw, cropSrcH, Math.round(p.x) - dw / 2, Math.round(p.y) - dh - 1, dw, dh);
      return;
    }
    const cyc = [0, 1, 0, 2];
    const f = p.moving ? cyc[Math.floor(p.anim) % 4] : 0;
    const s = (dir === 'down' && p.blink < 0 ? S.downBlink : S[dir])[f];
    const isHD = !!s.hd;
    const dw = isHD ? s.width / 2 : (s.width || 20), dh = isHD ? s.height / 2 : (s.height || 28);
    let bob = p.moving && f !== 0 ? -1 : 0;
    let ox = 0;
    if (anim) {
      if (anim.kind === 'hug') {
        ox = Math.round(Math.sin(anim.t * 7.5) * 1.1);
      } else if (anim.kind === 'nuzzle') {
        bob -= Math.round(Math.abs(Math.sin(anim.t * 9.0)) * 2.5);
      } else if (anim.kind === 'pet') {
        bob += 2; // 温柔微蹲向小猫伸手抚摸！
      }
    }
    const x = Math.round(p.x) - dw / 2 + ox, y = Math.round(p.y) - dh + bob;
    const tool = p.action > 0 ? p.actionItem : (p.fishing ? 'rod' : null);
    const icon = tool ? (TOOLS.includes(tool) ? Art.getToolIcon(tool, this.toolTier(tool)) : Art.icons[tool]) : null;
    const v = DIRV[dir];
    const drawTool = () => {
      if (!icon) return;
      const k = p.fishing ? 0 : (1 - p.action / 0.26);
      g.save();
      const hx = Math.round(p.x + v[0] * 9 + (dir === 'up' || dir === 'down' ? 7 : 0)), hy = Math.round(p.y - 13 + v[1] * 4);
      g.translate(hx, hy);
      const ang = (dir === 'left' ? -1 : 1) * (p.fishing ? -0.6 : (-1.1 + k * 1.6));
      g.rotate(ang);
      if (dir === 'left') g.scale(-1, 1);
      g.drawImage(icon, -4, -14);
      g.restore();
    };
    if (dir === 'up') drawTool();
    g.drawImage(s, x, y, dw, dh);
    if (dir !== 'up') drawTool();
    // 物理互动特写动作叠加层（抱抱环抱手臂 / 送花鲜玫瑰花束 / 蹲下摸猫小手！）
    if (anim) {
      const px = Math.round(p.x) + ox, py = Math.round(p.y) + bob;
      if (anim.kind === 'hug') {
        const reach = dir === 'right' ? 1 : -1;
        R(g, px + (reach > 0 ? 1 : -7), py - 11, 6, 3, OUT);
        R(g, px + (reach > 0 ? 2 : -6), py - 10, 4, 2, '#ffe6d6');
        g.fillStyle = 'rgba(255,112,152,0.55)';
        g.fillRect(px - 4, py - dh + 11, 2, 1); g.fillRect(px + 2, py - dh + 11, 2, 1);
      } else if (anim.kind === 'flower') {
        const reach = dir === 'left' ? -8 : 8;
        const fx = px + reach, fy = py - 11 - Math.round(Math.sin(anim.t * 6) * 1);
        R(g, fx - 1, fy + 1, 2, 4, '#4ca45a'); R(g, fx - 2, fy + 2, 4, 2, '#f8e0c0');
        ellFill(g, fx, fy - 1, 2.5, 2, '#ff5c8a'); P(g, fx - 1, fy - 2, '#ff9ec0'); P(g, fx + 1, fy - 1, '#ffd458');
      } else if (anim.kind === 'pet') {
        const stroke = Math.round(Math.sin(anim.t * 14) * 2);
        const hx = Math.round(this.cat.x) + stroke, hy = Math.round(this.cat.y) - 9;
        R(g, hx - 2, hy - 1, 4, 3, OUT); R(g, hx - 1, hy, 2, 1, '#ffe6d6');
      }
    }
  },
  drawBang(g, x, y, small) {
    x = Math.round(x); y = Math.round(y);
    R(g, x - 2, y - 7, 5, 11, OUT); R(g, x - 1, y - 6, 3, 6, small ? '#ffd166' : '#ffffff'); R(g, x - 1, y + 1, 3, 2, small ? '#ffd166' : '#ffffff');
  },
  drawParticles(g) {
    const t = this.t;
    for (const p of this.particles) {
      const a = Math.max(0, Math.min(1, p.life / p.max * 1.5));
      const x = Math.round(p.x), y = Math.round(p.y);
      switch (p.type) {
        case 'dust': case 'water': case 'sparkle': g.globalAlpha = a; R(g, x, y, p.type === 'sparkle' && p.life > 0.3 ? 2 : 1, 1, p.color); break;
        case 'petal': g.globalAlpha = Math.min(1, p.life); R(g, x, y, 2, 1, p.color); if (Math.sin(t * 4 + p.ph) > 0) P(g, x, y + 1, p.color); break;
        case 'dandelion': g.globalAlpha = Math.min(0.85, p.life * 0.6); P(g, x, y, '#ffffff'); P(g, x - 1, y - 1, '#f4f8ff'); P(g, x + 1, y - 1, '#f4f8ff'); P(g, x, y + 1, '#dcd4c4'); break;
        case 'maple': {
          // 精细多树种秋日飘落叶：红枫星叶 / 金橙枫叶 / 标志扇形金黄银杏叶！
          g.globalAlpha = Math.min(1, p.life);
          const flip = Math.sin(t * 4.5 + p.ph) > 0;
          if (p.leafKind === 'ginkgo') {
            R(g, x - 1, y, 3, 1, p.color);
            P(g, x, flip ? y - 1 : y + 1, '#fff08a');
            P(g, x, flip ? y + 1 : y - 1, '#b88224');
          } else {
            P(g, x, y, p.color);
            P(g, x - 1, y, p.color); P(g, x + 1, y, p.color);
            P(g, x, y - 1, p.color);
            if (flip) P(g, x, y + 1, p.color);
            else P(g, x + 1, y - 1, '#ffb870');
          }
          break;
        }
        case 'snow': g.globalAlpha = Math.min(0.92, p.life); R(g, x, y, p.big ? 2 : 1, p.big ? 2 : 1, '#ffffff'); break;
        case 'breath': g.globalAlpha = a * 0.42; ellFill(g, x, y, p.s, p.s * 0.75, '#f0f8ff'); break;
        case 'leaf': g.globalAlpha = Math.min(1, p.life); R(g, x, y, 2, 1, p.color); break;
        case 'heart': g.globalAlpha = a; P(g, x - 1, y, '#ff6f91'); P(g, x + 1, y, '#ff6f91'); R(g, x - 2, y + 1, 5, 1, '#ff6f91'); R(g, x - 1, y + 2, 3, 1, '#ff6f91'); P(g, x, y + 3, '#ff6f91'); P(g, x - 1, y + 1, '#ffd0dc'); break;
        case 'z': g.globalAlpha = a; R(g, x, y, 3, 1, '#ffffff'); P(g, x + 1, y + 1, '#ffffff'); R(g, x, y + 2, 3, 1, '#ffffff'); break;
        case 'ring': { const r = (1 - p.life / p.max) * 7 + 1; g.globalAlpha = a * 0.8; g.strokeStyle = '#ffffff'; g.lineWidth = 0.7; g.beginPath(); g.ellipse(p.x, p.y, r, r * 0.45, 0, 0, Math.PI * 2); g.stroke(); break; }
        case 'splashring': { const r = (1 - p.life / p.max) * 3 + 0.5; g.globalAlpha = a * 0.6; g.strokeStyle = '#e0f0ff'; g.lineWidth = 0.6; g.beginPath(); g.ellipse(p.x, p.y, r, r * 0.5, 0, 0, Math.PI * 2); g.stroke(); break; }
        case 'smoke': g.globalAlpha = a * 0.5; ellFill(g, x, y, p.s, p.s, '#f0eef4'); break;
        case 'mist': g.globalAlpha = a * 0.55; ellFill(g, x, y, 2, 2, '#ffffff'); break;
        case 'firefly': { const on = Math.sin(t * 3 + p.ph) * 0.5 + 0.5; g.globalAlpha = on * Math.min(1, p.life); R(g, x, y, 1, 1, p.color || '#fff6a0'); g.globalAlpha = on * 0.25 * Math.min(1, p.life); R(g, x - 1, y - 1, 3, 3, p.color || '#fff6a0'); break; }
        case 'butterfly': { g.globalAlpha = Math.min(1, p.life); const fl = Math.sin(t * 18 + p.ph) > 0; if (fl) { R(g, x - 2, y, 2, 2, p.color); R(g, x + 1, y, 2, 2, p.color); } else { R(g, x - 1, y, 1, 2, p.color); R(g, x + 1, y, 1, 2, p.color); } P(g, x, y, OUT); P(g, x, y + 1, OUT); break; }
        case 'note': { g.globalAlpha = a; const c = p.color; R(g, x + 2, y - 5, 1, 6, c); R(g, x, y, 3, 2, c); R(g, x + 2, y - 5, 2, 1, c); if (p.ch) { R(g, x + 5, y - 5, 1, 6, c); R(g, x + 3, y, 3, 2, c); R(g, x + 2, y - 5, 4, 1, c); } break; }
        case 'item': { g.globalAlpha = a; g.drawImage(p.icon, x - (p.icon.width >> 1), y - p.icon.height); break; }
      }
    }
    g.globalAlpha = 1;
  },
  darkness() {
    const A = U.hex(this.ambient());
    return U.clamp(1 - (A[0] * 0.3 + A[1] * 0.5 + A[2] * 0.2) / 255 * 1.08, 0, 1);
  },
  drawLighting(g, m, W, H, ox, oy, z, night) {
    const amb = this.ambient();
    if (amb === '#ffffff') return;
    const L = this.lightC, lg = L.ctx;
    lg.globalCompositeOperation = 'source-over';
    lg.fillStyle = amb; lg.fillRect(0, 0, W, H);
    const dk = this.darkness();
    if (dk > 0.08) {
      lg.globalCompositeOperation = 'lighter';
      const glow = (x, y, r, col, a) => {
        const sx = x * z + ox, sy = y * z + oy, sr = r * z;
        if (sx < -sr || sy < -sr || sx > W + sr || sy > H + sr) return;
        const grd = lg.createRadialGradient(sx, sy, 0, sx, sy, sr);
        grd.addColorStop(0, `rgba(${col},${a})`); grd.addColorStop(1, `rgba(${col},0)`);
        lg.fillStyle = grd; lg.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
      };
      const k = Math.min(1, dk * 1.4);
      const lightsOn = Save.data.roomState.lightsOn !== false;
      const colMap = { ceiling: ['255,214,160', 0.62], lamp: ['255,200,120', 0.95], warm: ['255,190,115', 0.92], crystal: ['215,155,255', 0.95], aqua: ['120,235,255', 0.85] };
      for (const l of m.lights) {
        if (l.campfire && Save.data.campfireOn === false) continue;
        if (m.name === 'interior') {
          if (l.roomLight && !lightsOn) continue;
          if (l.x === 320 && Save.data.roomState.fireOn === false) continue;
          if (l.x === 136 && !Save.data.roomState.projOn) continue;
        }
        const cm = colMap[l.c] || colMap.warm;
        glow(l.x, l.y, l.r, cm[0], cm[1] * (m.name === 'interior' && !lightsOn ? 1 : k));
      }
      if (m.name === 'outdoor') {
        const hs = m.house;
        for (const w of Art.house.lights) glow(hs.x + w.x + w.w / 2, hs.y + w.y + w.h / 2, 26, '255,200,120', 0.85 * k);
        glow(hs.x + Art.house.lamp.x, hs.y + Art.house.lamp.y, 22, '255,200,120', 0.9 * k);
        if (m.animalHouses) {
          for (const ah of m.animalHouses) {
            const spr = Art.animalHouses[ah.kind];
            if (spr && spr.lights) for (const w of spr.lights) glow(ah.x + w.x + w.w / 2, ah.y + w.y + w.h / 2, 24, '255,198,120', 0.78 * k);
          }
        }
        if (m.windmill && Art.windmill && Art.windmill.lights) {
          for (const w of Art.windmill.lights) glow(m.windmill.x + w.x + w.w / 2, m.windmill.y + w.y + w.h / 2, 24, '255,200,128', 0.8 * k);
        }
        if (m.lighthouse && Art.lighthouse && Art.lighthouse.lights) {
          for (const w of Art.lighthouse.lights) glow(m.lighthouse.x + w.x + w.w / 2, m.lighthouse.y + w.y + w.h / 2, 24, '255,208,132', 0.8 * k);
        }
        if (m.landmarks) {
          for (const lm of m.landmarks) {
            const spr = Art[lm.kind];
            if (spr && spr.lights) {
              const col = lm.kind === 'observatory' ? '185,205,255' : '255,205,135';
              for (const w of spr.lights) glow(lm.x + w.x + w.w / 2, lm.y + w.y + w.h / 2, 26, col, 0.78 * k);
            }
          }
        }
        if (m.ghost && m.ghost.state !== 'hidden' && m.ghost.alpha > 0.05) {
          glow(m.ghost.x, m.ghost.y - 14, 54, '135,228,255', 0.72 * m.ghost.alpha * k);
        }
        for (const p of this.particles) if (p.type === 'firefly') glow(p.x, p.y, 7, '255,250,170', 0.6 * k * (Math.sin(this.t * 3 + p.ph) * 0.5 + 0.5));
      } else if (m.name === 'interior') {
        // 照片墙小串灯柔光
        glow(Interior.frames[1].x + 9, 14, 34, '255,196,210', (lightsOn ? 0.38 : 0.45) * k);
        // 窗户月光 / 夕阳 / 日光穿透至室内的明暗光照池！
        const sp = Interior.windowLightSpec(this.hour(), Save.data.weather, lightsOn);
        if (sp && sp.alpha > 0.03) {
          const mul = sp.mode === 'moon' ? (lightsOn ? 0.42 : 0.95) : 0.65;
          glow(126, 26, 48, sp.colPane, 0.82 * sp.alpha * mul);
          glow(122 + sp.dx * 0.45, 68, 52, sp.colBeam, 0.78 * sp.alpha * mul);
          glow(118 + sp.dx * 0.9, 102, 44, sp.colBeam, 0.55 * sp.alpha * mul);
        }
        // 电视后台播放动态 Ambilight 光源池：照亮电视墙、盆栽、木地板、地毯与沙发观影区！
        const tl = typeof TV !== 'undefined' ? TV.lightState() : null;
        if (tl) {
          const tvK = (lightsOn ? 0.34 : 1.0) * tl.lum;
          glow(176, 36, 50, tl.center, 0.98 * tvK);
          glow(142, 48, 64, tl.left, 0.66 * tvK);
          glow(210, 48, 66, tl.right, 0.68 * tvK);
          glow(176, 98, 124, tl.center, (lightsOn ? 0.28 : 0.94) * tvK);
          if (!lightsOn) glow(176, 122, 180, tl.rgb, 0.46 * tvK);
        }
      } else if (m.name === 'cave') {
        for (const p of this.particles) if (p.type === 'firefly') glow(p.x, p.y, 9, '195,210,255', 0.65);
      } else if (m.name === 'mine') {
        glow(224, m.ph - 10, 44, '190,210,245', 0.45);
      }
      const tvDark = m.name === 'interior' && !lightsOn && typeof TV !== 'undefined' && TV.playing;
      glow(this.player.x, this.player.y - 12, m.name === 'interior' && !lightsOn ? 24 : 32, m.name === 'interior' && !lightsOn ? '160,185,235' : '210,200,255', (tvDark ? 0.13 : 0.24) * k);
    }
    g.globalCompositeOperation = 'multiply';
    g.drawImage(L, 0, 0);
    g.globalCompositeOperation = 'source-over';
  },
};

window.addEventListener('load', () => Game.boot().catch(e => { console.error(e); const l = document.getElementById('loading'); if (l) l.textContent = '加载出错：' + e.message; }));
