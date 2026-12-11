'use strict';
// =====================================================
//  媒体：本地存储(IndexedDB) / 唱片机 / 照片墙 / 电视 / 特写控制
// =====================================================
const DB = {
  db: null,
  open() {
    return new Promise((res) => {
      try {
        const r = indexedDB.open('cloudside-cottage', 1);
        r.onupgradeneeded = () => {
          const db = r.result;
          if (!db.objectStoreNames.contains('files')) db.createObjectStore('files', { keyPath: 'id' });
        };
        r.onsuccess = () => { DB.db = r.result; res(true); };
        r.onerror = () => { console.warn('IndexedDB 打开失败', r.error); res(false); };
      } catch (e) { console.warn(e); res(false); }
    });
  },
  tx(mode) { return DB.db.transaction('files', mode).objectStore('files'); },
  put(rec) {
    return new Promise((res, rej) => {
      if (!DB.db) return res(false);
      const q = DB.tx('readwrite').put(rec);
      q.onsuccess = () => res(true); q.onerror = () => rej(q.error);
    });
  },
  del(id) {
    return new Promise(res => {
      if (!DB.db) return res(false);
      const q = DB.tx('readwrite').delete(id);
      q.onsuccess = () => res(true); q.onerror = () => res(false);
    });
  },
  get(id) {
    return new Promise(res => {
      if (!DB.db) return res(null);
      const q = DB.tx('readonly').get(id);
      q.onsuccess = () => res(q.result || null); q.onerror = () => res(null);
    });
  },
  list(kind) {
    return new Promise(res => {
      if (!DB.db) return res([]);
      const out = [];
      const q = DB.tx('readonly').openCursor();
      q.onsuccess = () => {
        const c = q.result;
        if (c) { if (c.value.kind === kind) out.push(c.value); c.continue(); }
        else res(out.sort((a, b) => (a.order ?? a.created) - (b.order ?? b.created)));
      };
      q.onerror = () => res(out);
    });
  },
};

const uid = p => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function pickFiles(accept, multiple) {
  return new Promise(res => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept; inp.multiple = !!multiple;
    inp.style.display = 'none';
    inp.onchange = () => { res([...inp.files]); inp.remove(); };
    document.body.appendChild(inp);
    inp.click();
  });
}
const fmtTime = s => (!isFinite(s) || s < 0) ? '0:00' : Math.floor(s / 60) + ':' + U.pad2(Math.floor(s % 60));

// =====================================================
//  唱片机
// =====================================================
const Music = {
  audio: null, list: [], idx: -1, url: null, mode: 'loop', ducked: false,
  _pendingSync: null, _sendingKeys: new Set(), _unlockPending: null,
  colors: ['#e2577a', '#5d82c6', '#3a9a6a', '#d9a441', '#8a5ac8', '#e07a2c', '#3aa6b0'],
  trackKey(rec) { return rec ? `${rec.name}_${rec.blob ? rec.blob.size : 0}` : ''; },
  init() {
    this.audio = document.getElementById('bgm');
    this.audio.volume = (typeof AudioMixer !== 'undefined') ? AudioMixer.gain('music') : (Save.data.settings.volume ?? 0.7);
    this.mode = Save.data.settings.musicMode || 'loop';
    this.audio.addEventListener('ended', () => this.onEnded());
    this.audio.addEventListener('play', () => { UI.updateMusic(); if (typeof BGM !== 'undefined') BGM.sync(); });
    this.audio.addEventListener('pause', () => { UI.updateMusic(); if (typeof BGM !== 'undefined') BGM.sync(); });
    const resumePending = () => {
      if (this._unlockPending) {
        const fn = this._unlockPending; this._unlockPending = null;
        fn();
      }
    };
    document.addEventListener('touchstart', resumePending, { passive: true });
    document.addEventListener('mousedown', resumePending, { passive: true });
  },
  broadcastState(action, silentJoin = false) {
    if (typeof Coop === 'undefined' || Coop.mode !== 'online') return;
    const rec = this.current;
    if (!rec && action !== 'pause') return;
    Coop.send({
      type: 'music_sync', id: Coop.myId, name: (Save.data && Save.data.name) || '小伙伴',
      action, songName: rec ? rec.name : '', songKey: this.trackKey(rec),
      size: rec && rec.blob ? rec.blob.size : 0, mime: rec ? (rec.type || 'audio/mpeg') : '',
      t: this.audio ? (this.audio.currentTime || 0) : 0,
      paused: this.audio ? !!this.audio.paused : false,
      ts: Date.now(), silentJoin,
    });
  },
  async applyRemote(msg) {
    if (!msg) return;
    const who = msg.name || '小伙伴';
    if (msg.action === 'pause') {
      if (this.playing) this.pause(true);
      return;
    }
    if (msg.action === 'seek') {
      if (this.audio && this.current && (this.trackKey(this.current) === msg.songKey || this.current.name === msg.songName)) {
        if (Math.abs((this.audio.currentTime || 0) - (msg.t || 0)) > 1.2) {
          try { this.audio.currentTime = msg.t || 0; } catch (e) {}
        }
      }
      return;
    }
    if (msg.action === 'play') {
      const idx = this.list.findIndex(r => this.trackKey(r) === msg.songKey || r.name === msg.songName);
      if (idx >= 0) {
        this._pendingSync = null;
        const targetT = Math.max(0, (msg.t || 0) + (msg.ts ? Math.min(3, (Date.now() - msg.ts) / 1000) : 0));
        this.play(idx, true, targetT, who);
        if (!msg.silentJoin) UI.toast(`💿 已同步与 ${who} 一起听「${msg.songName}」♪`, 3000);
        return;
      }
      if (msg.size > 0 && msg.size <= 12 * 1024 * 1024) {
        this._pendingSync = msg;
        UI.toast(`💿 ${who} 正在播放「${msg.songName}」，正在同步传输唱片…`, 3200);
        if (typeof Coop !== 'undefined') Coop.send({ type: 'music_req', id: Coop.myId, songKey: msg.songKey, songName: msg.songName });
      } else {
        UI.toast(`💿 ${who} 正在播放「${msg.songName}」（文件大于 12MB，两人导入同名歌曲即可同步播放）`, 4200);
      }
    }
  },
  async handleRemoteReq(msg) {
    if (!msg || typeof Coop === 'undefined' || Coop.mode !== 'online') return;
    const rec = this.list.find(r => this.trackKey(r) === msg.songKey || r.name === msg.songName);
    if (!rec || !rec.blob) return;
    const key = this.trackKey(rec);
    if (this._sendingKeys.has(key)) return;
    this._sendingKeys.add(key);
    try {
      UI.toast(`♪ 正在把「${rec.name}」同步传给 TA 一起听…`, 2600);
      await Coop.sendBlobChunked('song', key, rec.name, rec.type || 'audio/mpeg', rec.blob, {
        t: this.audio ? (this.audio.currentTime || 0) : 0,
        paused: this.audio ? !!this.audio.paused : false,
        ts: Date.now(),
      });
    } finally {
      this._sendingKeys.delete(key);
    }
  },
  async onRemoteBlob(key, name, mime, blob, fromName, extra) {
    let idx = this.list.findIndex(r => this.trackKey(r) === key || r.name === name);
    if (idx < 0) {
      const rec = { id: uid('song'), kind: 'song', name, type: mime || 'audio/mpeg', blob, created: Date.now() };
      try { await DB.put(rec); } catch (e) {}
      this.list.push(rec);
      idx = this.list.length - 1;
    }
    const ref = this._pendingSync || extra || {};
    this._pendingSync = null;
    const targetT = Math.max(0, (ref.t || 0) + (ref.ts ? Math.min(8, (Date.now() - ref.ts) / 1000) : 0));
    this.play(idx, true, targetT, fromName);
    UI.toast(`💿 收到 ${fromName} 的唱片「${name}」，已同步开播 ♪`, 3400);
  },
  async load() { this.list = await DB.list('song'); },
  get playing() { return this.audio && !this.audio.paused && !!this.audio.src; },
  get current() { return this.list[this.idx] || null; },
  labelColor(rec) { if (!rec) return '#e2577a'; let h = 0; for (const c of rec.name) h = (h * 31 + c.charCodeAt(0)) | 0; return this.colors[Math.abs(h) % this.colors.length]; },
  async addFiles(files) {
    let n = 0;
    for (const f of files) {
      if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|flac|wav|ogg|aac|opus)$/i.test(f.name)) continue;
      const rec = { id: uid('song'), kind: 'song', name: f.name.replace(/\.[^.]+$/, ''), type: f.type, blob: f, created: Date.now() + n };
      try { await DB.put(rec); } catch (e) { UI.toast('保存失败：存储空间不足？'); }
      this.list.push(rec); n++;
    }
    if (n) UI.toast(`唱片架上多了 ${n} 张唱片 ♪`);
    return n;
  },
  play(i, fromRemote = false, seekSec = null, remoteName = '') {
    if (!this.list.length) return;
    this.ducked = false;
    if (i === undefined) i = this.idx >= 0 ? this.idx : 0;
    i = (i + this.list.length) % this.list.length;
    if (i !== this.idx || !this.audio.src) {
      if (this.url) URL.revokeObjectURL(this.url);
      this.url = URL.createObjectURL(this.list[i].blob);
      this.audio.src = this.url;
      this.idx = i;
    }
    const applySeek = () => {
      if (seekSec !== null && isFinite(seekSec) && seekSec > 0.5) {
        try { this.audio.currentTime = Math.min(seekSec, Math.max(0, (this.audio.duration || seekSec) - 1)); } catch (e) {}
      }
    };
    if (this.audio.readyState >= 1) applySeek();
    else this.audio.addEventListener('loadedmetadata', applySeek, { once: true });

    const p = this.audio.play();
    if (p && p.catch) {
      p.catch(() => {
        if (fromRemote) {
          this._unlockPending = () => { applySeek(); this.audio.play().catch(() => {}); };
          UI.toast(`💿 ${remoteName || 'TA'} 正在放歌「${this.list[i].name}」，轻点一下屏幕即可同步开声 ♪`, 4200);
        } else {
          UI.toast('这首歌无法播放（格式不支持？）');
        }
      });
    }
    UI.updateMusic(); Closeup.refreshMusic();
    if (!fromRemote) this.broadcastState('play');
  },
  pause(fromRemote = false) {
    this.audio.pause();
    UI.updateMusic(); Closeup.refreshMusic();
    if (!fromRemote) this.broadcastState('pause');
  },
  toggle() { if (this.playing) this.pause(); else this.play(); },
  next() {
    if (!this.list.length) return;
    if (this.mode === 'shuffle' && this.list.length > 1) { let j; do { j = Math.floor(Math.random() * this.list.length); } while (j === this.idx); this.play(j); }
    else this.play(this.idx + 1);
  },
  prev() { if (this.audio.currentTime > 3) { this.audio.currentTime = 0; return; } this.play(this.idx - 1); },
  onEnded() {
    if (this.mode === 'one') { this.audio.currentTime = 0; this.audio.play(); }
    else this.next();
  },
  cycleMode() {
    this.mode = { loop: 'one', one: 'shuffle', shuffle: 'loop' }[this.mode];
    Save.data.settings.musicMode = this.mode; Save.write();
    UI.toast({ loop: '列表循环', one: '单曲循环', shuffle: '随机播放' }[this.mode]);
    Closeup.refreshMusic();
  },
  setVolume(v) {
    if (typeof AudioMixer !== 'undefined') {
      AudioMixer.set('music', v);
    } else {
      this.audio.volume = v; Save.data.settings.volume = v; Save.write();
    }
  },
  async remove(i) {
    const rec = this.list[i]; if (!rec) return;
    await DB.del(rec.id);
    if (i === this.idx) { this.audio.pause(); this.audio.removeAttribute('src'); this.audio.load(); this.idx = -1; }
    else if (i < this.idx) this.idx--;
    this.list.splice(i, 1);
    UI.updateMusic(); Closeup.refreshMusic();
  },
  duck(on) {
    if (on && this.playing) { this.ducked = true; this.audio.pause(); }
    else if (!on && this.ducked) { this.ducked = false; this.audio.play().catch(() => {}); }
  },
};

// =====================================================
//  照片墙
// =====================================================
const Photos = {
  list: [], imgs: {}, thumbs: [], idx: 0,
  async load() { this.list = await DB.list('photo'); await this.refreshThumbs(); },
  img(rec) {
    if (!rec) return Promise.resolve(null);
    if (this.imgs[rec.id]) return this.imgs[rec.id];
    const p = new Promise(res => {
      const im = new Image();
      im.onload = () => res(im); im.onerror = () => res(null);
      im.src = URL.createObjectURL(rec.blob);
    });
    this.imgs[rec.id] = p;
    return p;
  },
  async shrink(file) {
    // 太大的照片缩小到 2560 以内，节省空间
    try {
      const url = URL.createObjectURL(file);
      const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const m = Math.max(im.naturalWidth, im.naturalHeight);
      if (m <= 2560 && file.size < 6e6) { URL.revokeObjectURL(url); return file; }
      const k = Math.min(1, 2560 / m);
      const c = U.canvas(Math.round(im.naturalWidth * k), Math.round(im.naturalHeight * k));
      c.ctx.imageSmoothingEnabled = true; c.ctx.imageSmoothingQuality = 'high';
      c.ctx.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      return await new Promise(res => c.toBlob(b => res(b || file), 'image/jpeg', 0.92));
    } catch (e) { return file; }
  },
  async addFiles(files) {
    let n = 0;
    const added = [];
    for (const f of files) {
      if (!/^image\//.test(f.type)) continue;
      const blob = await this.shrink(f);
      const rec = { id: uid('photo'), kind: 'photo', name: f.name, blob, caption: '', created: Date.now() + n, order: Date.now() + n };
      try { await DB.put(rec); } catch (e) { UI.toast('保存失败：存储空间不足？'); continue; }
      this.list.push(rec); added.push(rec); n++;
    }
    if (n) {
      UI.toast(`挂上了 ${n} 张照片 ✿`);
      await this.refreshThumbs();
      // 联机状态下自动把压缩后的高清照片同步挂到 TA 的小屋照片墙！
      if (typeof Coop !== 'undefined' && Coop.mode === 'online') {
        for (const rec of added) {
          this.makeShareBlob(rec.blob).then(sb => {
            if (sb) Coop.sendBlobChunked('photo', rec.id, rec.name, 'image/jpeg', sb, { caption: rec.caption || '' });
          });
        }
      }
    }
    return n;
  },
  async makeShareBlob(blob) {
    try {
      const url = URL.createObjectURL(blob);
      const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const m = Math.max(im.naturalWidth, im.naturalHeight);
      const k = Math.min(1, 1280 / m);
      const c = U.canvas(Math.max(1, Math.round(im.naturalWidth * k)), Math.max(1, Math.round(im.naturalHeight * k)));
      c.ctx.imageSmoothingEnabled = true; c.ctx.imageSmoothingQuality = 'high';
      c.ctx.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      return await new Promise(res => c.toBlob(b => res(b || blob), 'image/jpeg', 0.8));
    } catch (e) { return blob; }
  },
  async onRemoteBlob(key, name, blob, fromName, extra) {
    if (this.list.some(r => r.shareKey === key)) return;
    const rec = { id: uid('photo'), shareKey: key, kind: 'photo', name, blob, caption: (extra && extra.caption) || '', created: Date.now(), order: Date.now() };
    try { await DB.put(rec); } catch (e) {}
    this.list.push(rec);
    await this.refreshThumbs();
    if (typeof Closeup !== 'undefined' && Closeup.kind === 'photo') {
      this.idx = this.list.length - 1;
      Closeup.loadPhoto();
    }
    UI.toast(`📷 ${fromName} 往照片墙挂上了一张新照片 ♥`, 3400);
  },
  async applyRemoteCaption(msg) {
    const rec = this.list.find(r => r.id === msg.photoKey || r.shareKey === msg.photoKey || r.name === msg.name);
    if (!rec) return;
    rec.caption = msg.caption || '';
    try { await DB.put(rec); } catch (e) {}
    if (typeof Closeup !== 'undefined' && Closeup.kind === 'photo' && this.list[this.idx] === rec) {
      const inp = document.getElementById('ph-cap');
      if (inp) inp.value = rec.caption;
    }
  },
  async remove(i) {
    const rec = this.list[i]; if (!rec) return;
    await DB.del(rec.id);
    delete this.imgs[rec.id];
    this.list.splice(i, 1);
    await this.refreshThumbs();
  },
  async setCaption(i, text) {
    const rec = this.list[i]; if (!rec) return;
    rec.caption = text;
    await DB.put(rec);
    if (typeof Coop !== 'undefined' && Coop.mode === 'online') {
      Coop.send({ type: 'photo_cap', id: Coop.myId, photoKey: rec.shareKey || rec.id, name: rec.name, caption: text });
    }
  },
  async refreshThumbs() {
    this.thumbs = [];
    for (let i = 0; i < 3; i++) {
      const rec = this.list[i];
      if (!rec) { this.thumbs.push(null); continue; }
      const im = await this.img(rec);
      if (!im) { this.thumbs.push(null); continue; }
      const f = Interior.frames[i];
      const w = f.w - 4, h = f.h - 4;
      const c = U.canvas(w, h);
      c.ctx.imageSmoothingEnabled = true; c.ctx.imageSmoothingQuality = 'high';
      const ar = im.naturalWidth / im.naturalHeight;
      let sw = im.naturalWidth, sh = im.naturalHeight, sx = 0, sy = 0;
      if (ar > w / h) { sw = sh * w / h; sx = (im.naturalWidth - sw) / 2; } else { sh = sw * h / w; sy = (im.naturalHeight - sh) / 2; }
      c.ctx.drawImage(im, sx, sy, sw, sh, 0, 0, w, h);
      this.thumbs.push(c);
    }
  },
};

// =====================================================
//  电视（支持离开特写持续后台播放 + 低像素 CRT 滤镜画面 + 三分区实时环境光源采样）
// =====================================================
const TV = {
  list: [], current: null, url: null, el: null, kind: null,
  bgMode: false, muffled: false, tainted: false, _baseVol: 1, _notifiedBg: false, _remoteLockUntil: 0,
  pxW: 34, pxH: 15, lowW: 17, lowH: 8,
  broadcast(action, extra = {}) {
    if (typeof Coop === 'undefined' || Coop.mode !== 'online') return;
    if (performance.now() < this._remoteLockUntil) return;
    Coop.send(Object.assign({
      type: 'tv_sync', id: Coop.myId, name: (Save.data && Save.data.name) || '小伙伴',
      action, ts: Date.now(),
    }, extra));
  },
  applyRemote(msg) {
    if (!msg) return;
    const who = msg.name || '小伙伴';
    this._remoteLockUntil = performance.now() + 900;
    if (msg.action === 'stop') {
      if (this.playing) {
        this.stop(true);
        UI.toast(`📺 ${who} 关掉了电视`, 2200);
      }
      return;
    }
    if (msg.action === 'pause' || msg.action === 'resume' || msg.action === 'seek') {
      if (this.el && this.el.tagName === 'VIDEO') {
        const targetT = Math.max(0, (msg.t || 0) + (msg.action === 'resume' && msg.ts ? Math.min(2, (Date.now() - msg.ts) / 1000) : 0));
        if (Math.abs((this.el.currentTime || 0) - targetT) > 1.2) {
          try { this.el.currentTime = targetT; } catch (e) {}
        }
        if (msg.action === 'pause') this.el.pause();
        else if (msg.action === 'resume') this.el.play().catch(() => {});
        if (typeof UI !== 'undefined' && UI.updateTV) UI.updateTV();
      }
      return;
    }
    if (msg.action === 'local') {
      // 若双方恰好都有同名本地视频则自动同步播放，否则温馨提示！
      const same = this.list.find(x => x.local && x.title === msg.title);
      if (same) {
        this.playEntry(same, true);
        UI.toast(`📺 同步播放同名本地视频「${msg.title}」~`, 3000);
      } else {
        UI.toast(`📺 ${who} 正在看本地视频「${msg.title || '本地影片'}」（粘贴 B站/网络视频链接即可双端自动同步一起看哦~）`, 4200);
      }
      return;
    }
    if (msg.action === 'play' && msg.url) {
      // 如果已在播同一个直链视频，直接对齐进度与播放状态
      if (this.playing && this.current && this.current.url === msg.url && this.el && this.el.tagName === 'VIDEO') {
        const targetT = Math.max(0, (msg.t || 0) + (msg.ts ? Math.min(2.5, (Date.now() - msg.ts) / 1000) : 0));
        if (Math.abs((this.el.currentTime || 0) - targetT) > 1.2) {
          try { this.el.currentTime = targetT; } catch (e) {}
        }
        if (msg.paused) this.el.pause();
        else this.el.play().catch(() => {});
        return;
      }
      const p = this.parse(msg.url);
      if (p.error) return;
      let e = this.list.find(x => x.url === msg.url);
      if (!e) { e = { id: uid('tv'), title: msg.title || p.title || '视频', url: msg.url }; this.list.unshift(e); this.saveList(); }
      const urlInp = document.getElementById('tv-url');
      if (urlInp) urlInp.value = msg.url;
      this.mount(p, e, true, msg.t || 0, !!msg.paused, who);
      if (Closeup.kind === 'tv') Closeup.refreshTV();
      if (!msg.silentJoin) UI.toast(`📺 已同步 ${who} 的电视画面「${e.title}」一起看 ♥`, 3600);
    }
  },
  pxCanvas: null, lowCanvas: null, _sampleAcc: 0,
  light: {
    cur: [130, 185, 245], left: [120, 175, 240], center: [140, 195, 250], right: [120, 175, 240],
    target: [130, 185, 245], tLeft: [120, 175, 240], tCenter: [140, 195, 250], tRight: [120, 175, 240],
    lum: 0.72, tLum: 0.72, flicker: 1,
  },
  load() {
    try { this.list = JSON.parse(localStorage.getItem('cc_tv') || '[]'); } catch (e) { this.list = []; }
    if (!this.list.length && CONFIG.tvPresets) for (const p of CONFIG.tvPresets) this.list.push({ id: uid('tv'), title: p.title, url: p.url });
  },
  saveList() { localStorage.setItem('cc_tv', JSON.stringify(this.list)); },
  parse(raw) {
    let s = (raw || '').trim();
    const ifr = s.match(/<iframe[^>]+src=["']([^"']+)["']/i);
    if (ifr) s = ifr[1];
    if (s.startsWith('//')) s = 'https:' + s;
    let m;
    if ((m = s.match(/(BV[0-9A-Za-z]{10})/))) {
      const p = (s.match(/[?&](?:p|page)=(\d+)/) || [])[1] || 1;
      return { type: 'iframe', src: `https://player.bilibili.com/player.html?bvid=${m[1]}&page=${p}&autoplay=1&high_quality=1&danmaku=0`, title: 'B站 ' + m[1] };
    }
    if ((m = s.match(/bilibili\.com\/video\/av(\d+)/i)) || (m = s.match(/[?&]aid=(\d+)/))) {
      return { type: 'iframe', src: `https://player.bilibili.com/player.html?aid=${m[1]}&autoplay=1&high_quality=1&danmaku=0`, title: 'B站 av' + m[1] };
    }
    if (/b23\.tv\//i.test(s)) return { error: 'b23.tv 短链接无法直接播放，请在浏览器里打开它，复制跳转后的完整 bilibili.com/video/BV… 链接' };
    if ((m = s.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/))) {
      return { type: 'iframe', src: `https://www.youtube.com/embed/${m[1]}?autoplay=1&rel=0&playsinline=1`, title: 'YouTube ' + m[1], yt: true };
    }
    if (/\.(mp4|webm|ogv|ogg|mov|m4v)(\?|#|$)/i.test(s)) return { type: 'video', src: s, title: decodeURIComponent(s.split(/[?#]/)[0].split('/').pop()) };
    if (/^https?:\/\//i.test(s)) return { type: 'auto', src: s, title: s.replace(/^https?:\/\//, '').slice(0, 30) };
    return { error: '这好像不是一个视频链接哦' };
  },
  async playEntry(entry, fromRemote = false) {
    if (entry.local) {
      const rec = await DB.get(entry.id);
      if (!rec) { UI.toast('找不到这个本地视频了'); return; }
      this.playBlob(rec.blob, entry, fromRemote);
      return;
    }
    const p = this.parse(entry.url);
    if (p.error) { UI.toast(p.error); return; }
    this.mount(p, entry, fromRemote);
  },
  playBlob(blob, entry, fromRemote = false) {
    this.stop(true);
    this.url = URL.createObjectURL(blob);
    this.mount({ type: 'video', src: this.url }, entry, fromRemote);
  },
  mount(p, entry, fromRemote = false, startT = 0, startPaused = false, remoteName = '') {
    const box = document.getElementById('cu-media');
    if (!entry.local) { this.stopEl(); }
    box.innerHTML = '';
    this.tainted = false;
    this._sampleAcc = 1; // 立即采样第一帧
    let el;
    if (p.type === 'iframe') {
      el = document.createElement('iframe');
      el.src = p.src;
      el.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture';
      el.allowFullscreen = true;
      el.referrerPolicy = 'strict-origin-when-cross-origin';
      this.kind = 'iframe';
      if (p.yt && location.protocol === 'file:') UI.toast('提示：YouTube 需要用「启动游戏.bat」打开才能播放', 5000);
    } else {
      el = document.createElement('video');
      if (!p.src.startsWith('blob:')) el.crossOrigin = 'anonymous';
      el.src = p.src; el.controls = true; el.autoplay = !startPaused; el.playsInline = true; el.loop = true;
      this.kind = 'video';
      el.addEventListener('loadedmetadata', () => {
        if (startT > 0.5) { try { el.currentTime = startT; } catch (e) {} }
        if (!startPaused) {
          const pr = el.play();
          if (pr && pr.catch) pr.catch(() => {
            if (fromRemote) {
              Music._unlockPending = () => el.play().catch(() => {});
              UI.toast(`📺 ${remoteName || 'TA'} 正在电视上播放「${entry.title}」，轻点一下屏幕即可同步开声观看！`, 4200);
            }
          });
        }
      }, { once: true });
      el.addEventListener('play', () => {
        if (typeof UI !== 'undefined' && UI.updateTV) UI.updateTV();
        if (typeof BGM !== 'undefined') BGM.sync();
        this.broadcast('resume', { t: el.currentTime || 0 });
      });
      el.addEventListener('pause', () => {
        if (typeof UI !== 'undefined' && UI.updateTV) UI.updateTV();
        if (typeof BGM !== 'undefined') BGM.sync();
        this.broadcast('pause', { t: el.currentTime || 0 });
      });
      el.addEventListener('seeked', () => {
        this.broadcast('seek', { t: el.currentTime || 0 });
      });
      el.addEventListener('volumechange', () => { if (!this.muffled) this._baseVol = el.volume; });
      if (p.type === 'auto') el.onerror = () => { this.mount({ type: 'iframe', src: p.src }, entry, true); };
      else el.onerror = () => {
        // 若匿名 CORS 请求失败，退回无 crossOrigin 尝试播放（仍支持低像素画布呈现！）
        if (el.crossOrigin) {
          el.removeAttribute('crossorigin');
          this.tainted = true;
          el.src = p.src; el.load(); el.play().catch(() => {});
          return;
        }
        UI.toast('视频加载失败：链接无效或格式不支持');
      };
    }
    box.appendChild(el);
    this.el = el; this.current = entry;
    this.setBackgroundMode(Closeup.kind !== 'tv');
    Music.duck(true);
    Closeup.layout();
    const h = document.getElementById('tv-hint');
    if (h) h.classList.add('hidden');
    if (typeof UI !== 'undefined' && UI.updateTV) UI.updateTV();
    if (typeof BGM !== 'undefined') BGM.sync();
    if (!fromRemote) {
      if (entry.local) this.broadcast('local', { title: entry.title || '本地视频' });
      else if (entry.url) this.broadcast('play', { url: entry.url, title: entry.title || p.title || '视频', t: 0, paused: false });
    }
  },
  setBackgroundMode(bg) {
    this.bgMode = !!bg;
    const box = document.getElementById('cu-media');
    if (!box) return;
    if (!this.el) {
      box.className = 'inactive';
      box.removeAttribute('style');
      return;
    }
    if (bg) {
      box.removeAttribute('style');
      box.className = 'bg-playing';
    } else {
      box.className = '';
      if (Closeup.kind === 'tv') Closeup.layout();
    }
  },
  setOutdoorMuffle(outside) {
    this.muffled = !!outside;
    if (this.el && this.el.tagName === 'VIDEO') {
      try {
        const tvG = typeof AudioMixer !== 'undefined' ? AudioMixer.gain('tv') : (this._baseVol ?? 1);
        this.el.volume = U.clamp((outside ? 0.28 : 1) * tvG, 0, 1);
      } catch (e) {}
    }
  },
  togglePause() {
    if (!this.el) return;
    if (this.el.tagName === 'VIDEO') {
      if (this.el.paused) this.el.play().catch(() => {});
      else this.el.pause();
      if (typeof UI !== 'undefined' && UI.updateTV) UI.updateTV();
    } else if (Game.map && Game.map.name === 'interior' && Game.mode === 'play') {
      const tv = Game.map.interact.find(i => i.action === 'tv');
      Game.openCloseup('tv', tv ? tv.focus : { x: 176, y: 40 });
    } else {
      UI.toast('网页视频可在屋里打开电视暂停，或点 ⏻ 直接关闭', 2400);
    }
  },
  stopEl() {
    const box = document.getElementById('cu-media');
    if (this.el && this.el.tagName === 'VIDEO') { this.el.pause(); this.el.removeAttribute('src'); this.el.load(); }
    if (box) { box.innerHTML = ''; box.className = 'inactive'; }
    this.el = null; this.kind = null; this.tainted = false;
  },
  stop(fromRemote = false) {
    const wasPlaying = this.playing;
    this.stopEl();
    if (this.url) { URL.revokeObjectURL(this.url); this.url = null; }
    this.current = null;
    this.bgMode = false;
    Music.duck(false);
    const h = document.getElementById('tv-hint'); if (h) h.classList.toggle('hidden', Closeup.kind !== 'tv');
    if (typeof UI !== 'undefined' && UI.updateTV) UI.updateTV();
    if (typeof BGM !== 'undefined') BGM.sync();
    if (Closeup.kind === 'tv') Closeup.refreshTV();
    if (!fromRemote && wasPlaying) this.broadcast('stop');
  },
  get playing() { return !!this.el; },
  get paused() { return !!(this.el && this.el.tagName === 'VIDEO' && this.el.paused); },

  // ---------- 低像素 CRT 滤镜帧采样 & 左/中/右三分区实时氛围光源提取 ----------
  _ensureBuffers() {
    if (!this.pxCanvas) {
      this.pxCanvas = U.canvas(this.pxW, this.pxH);
      this.pxCanvas.ctx.imageSmoothingEnabled = false;
    }
    if (!this.lowCanvas) {
      this.lowCanvas = U.canvas(this.lowW, this.lowH);
    }
  },
  _boostColor(r, g, b) {
    // 提亮暗场与轻度饱和度提升，确保昏暗电影在暗房里依然散发柔和迷人的环境氛围色
    const avg = (r + g + b) / 3;
    const sat = 1.32;
    let nr = avg + (r - avg) * sat;
    let ng = avg + (g - avg) * sat;
    let nb = avg + (b - avg) * sat;
    const peak = Math.max(nr, ng, nb, 1);
    const minPeak = 138;
    if (peak < minPeak) {
      const k = minPeak / peak;
      nr *= k; ng *= k; nb *= k;
    }
    return [U.clamp(Math.round(nr), 45, 255), U.clamp(Math.round(ng), 45, 255), U.clamp(Math.round(nb), 55, 255)];
  },
  _analyzeLowCanvas(quantizePixels) {
    const lg = this.lowCanvas.ctx;
    const W = this.lowW, H = this.lowH;
    const id = lg.getImageData(0, 0, W, H);
    const d = id.data;
    let lr = 0, lg2 = 0, lb = 0, lc = 0;
    let cr = 0, cg = 0, cb = 0, cc = 0;
    let rr = 0, rg = 0, rb = 0, rc = 0;
    let lumSum = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
        lumSum += lum;
        if (x < 6) { lr += r; lg2 += g; lb += b; lc++; }
        if (x >= 5 && x < 12) { cr += r; cg += g; cb += b; cc++; }
        if (x >= 11) { rr += r; rg += g; rb += b; rc++; }
        if (quantizePixels) {
          // 复古像素电视低色深滤镜：轻提对比与饱和 + 柔和阶梯色阶
          const m = (r + g + b) / 3;
          const q = v => U.clamp(Math.round(((m + (v - m) * 1.24 - 128) * 1.12 + 134) / 26) * 26, 12, 255);
          d[i] = q(r); d[i + 1] = q(g); d[i + 2] = q(b); d[i + 3] = 255;
        }
      }
    }
    if (quantizePixels) lg.putImageData(id, 0, 0);
    const L = this.light;
    L.tLeft = this._boostColor(lr / lc, lg2 / lc, lb / lc);
    L.tCenter = this._boostColor(cr / cc, cg / cc, cb / cc);
    L.tRight = this._boostColor(rr / rc, rg / rc, rb / rc);
    L.target = [
      Math.round((L.tLeft[0] + L.tCenter[0] * 2 + L.tRight[0]) / 4),
      Math.round((L.tLeft[1] + L.tCenter[1] * 2 + L.tRight[1]) / 4),
      Math.round((L.tLeft[2] + L.tCenter[2] * 2 + L.tRight[2]) / 4),
    ];
    L.tLum = U.clamp(0.46 + (lumSum / (W * H)) * 0.68, 0.42, 1.0);
  },
  _renderSynthLowReel(t) {
    // 网页 iframe 播放器（受跨源安全策略无法直读像素）时的动态低像素电影画面模拟，随场景切换温柔变化色温！
    const lg = this.lowCanvas.ctx;
    const W = this.lowW, H = this.lowH;
    const scenes = [
      { top: '#2b3c86', mid: '#785ca8', bot: '#ff9672', hi: '#ffe4a8', sub: '#3e2c4a' }, // 晚霞电车
      { top: '#182b66', mid: '#3a78cc', bot: '#7ad4ff', hi: '#e6f8ff', sub: '#1d2d52' }, // 星海晴空
      { top: '#4a3670', mid: '#c46a9c', bot: '#ffb8cc', hi: '#fff0f6', sub: '#4c3456' }, // 樱花物语
      { top: '#26244a', mid: '#504a88', bot: '#f2b872', hi: '#fff2be', sub: '#2e2438' }, // 深夜咖啡馆
      { top: '#1c406a', mid: '#4aa8c8', bot: '#9ae6d4', hi: '#e8fff8', sub: '#1e3848' }, // 夏日海风
    ];
    const segLen = 7.2;
    const idx = Math.floor(t / segLen) % scenes.length;
    const nxt = (idx + 1) % scenes.length;
    const prog = (t % segLen) / segLen;
    const blend = prog > 0.84 ? (prog - 0.84) / 0.16 : 0;
    const A = scenes[idx], B = scenes[nxt];
    const mix = k => U.mix(A[k], B[k], blend);
    const cTop = mix('top'), cMid = mix('mid'), cBot = mix('bot'), cHi = mix('hi'), cSub = mix('sub');

    for (let y = 0; y < H; y++) {
      const col = y < 2 ? cTop : y < 4 ? cMid : y < 6 ? cBot : cSub;
      R(lg, 0, y, W, 1, col);
    }
    // 缓慢飘动的云朵 / 镜头运动色块 / 角色剪影
    const pan = (t * 2.4) % (W + 6);
    R(lg, Math.floor((pan + 2) % W), 1, 4, 1, cHi);
    R(lg, Math.floor((W - pan * 0.7 + W) % W), 2, 3, 1, cHi);
    const actorX = Math.round(6 + Math.sin(t * 0.75) * 3.5);
    R(lg, actorX, 3, 2, 3, U.mix(cSub, '#ffffff', 0.15));
    P(lg, actorX, 3, cHi);
    // 远景光斑与底部柔和字幕微光条
    const glintX = Math.floor((t * 4.5) % W);
    P(lg, glintX, 4, cHi);
    if (Math.sin(t * 1.6) > -0.35) {
      R(lg, 4, 6, 9, 1, U.mix(cSub, '#fff8ec', 0.55));
    }
  },
  _finishCRTFrame(t) {
    const pg = this.pxCanvas.ctx;
    pg.imageSmoothingEnabled = false;
    pg.clearRect(0, 0, this.pxW, this.pxH);
    pg.drawImage(this.lowCanvas, 0, 0, this.pxW, this.pxH);
    // 复古 CRT 低像素扫描线 + 柔光萤幕边角暗晕 + 微弱玻璃斜反光
    pg.fillStyle = 'rgba(14, 10, 28, 0.22)';
    for (let y = 1; y < this.pxH; y += 2) pg.fillRect(0, y, this.pxW, 1);
    pg.fillStyle = 'rgba(12, 10, 24, 0.34)';
    pg.fillRect(0, 0, 1, 1); pg.fillRect(this.pxW - 1, 0, 1, 1);
    pg.fillRect(0, this.pxH - 1, 1, 1); pg.fillRect(this.pxW - 1, this.pxH - 1, 1, 1);
    // 顶部微弱弧面高光
    pg.fillStyle = 'rgba(255, 255, 255, 0.10)';
    pg.fillRect(2, 1, 9, 1);
    pg.fillRect(2, 2, 4, 1);
    // 暂停时画面中央显示柔和暂停小图标
    if (this.paused) {
      pg.fillStyle = 'rgba(20, 18, 36, 0.42)';
      pg.fillRect(0, 0, this.pxW, this.pxH);
      pg.fillStyle = '#fff8ee';
      pg.fillRect(14, 5, 2, 5);
      pg.fillRect(18, 5, 2, 5);
    }
  },
  sampleFrame(t, dt) {
    if (!this.el) return;
    const L = this.light;
    // 平滑色温过渡（切换镜头时全屋氛围光如影院般自然流动）
    const k = 1 - Math.exp(-dt * 4.8);
    const lerp3 = (a, b) => { a[0] += (b[0] - a[0]) * k; a[1] += (b[1] - a[1]) * k; a[2] += (b[2] - a[2]) * k; };
    lerp3(L.cur, L.target);
    lerp3(L.left, L.tLeft);
    lerp3(L.center, L.tCenter);
    lerp3(L.right, L.tRight);
    L.lum += (L.tLum - L.lum) * k;
    L.flicker = this.paused ? 0.92 : (0.955 + Math.sin(t * 7.7) * 0.024 + Math.sin(t * 16.3) * 0.021);

    this._sampleAcc += dt;
    if (this._sampleAcc < 0.055) return; // ~18fps 复古低像素帧率
    this._sampleAcc = 0;
    this._ensureBuffers();

    const lg = this.lowCanvas.ctx;
    const isVideoReady = this.el.tagName === 'VIDEO' && this.el.readyState >= 2 && this.el.videoWidth > 0;
    if (isVideoReady) {
      lg.imageSmoothingEnabled = true;
      lg.drawImage(this.el, 0, 0, this.lowW, this.lowH);
      if (!this.tainted) {
        try {
          this._analyzeLowCanvas(true);
        } catch (e) {
          this.tainted = true;
        }
      }
      if (this.tainted) {
        // 跨域受限视频：画面照样保留真实低像素视频，环境光走影院柔和流光
        const ph = t * 0.35;
        const mixA = (Math.sin(ph) * 0.5 + 0.5);
        L.tCenter = [Math.round(U.lerp(130, 235, mixA)), Math.round(U.lerp(180, 175, mixA)), Math.round(U.lerp(250, 185, mixA))];
        L.tLeft = [L.tCenter[0], Math.min(255, L.tCenter[1] + 10), L.tCenter[2]];
        L.tRight = [Math.min(255, L.tCenter[0] + 12), L.tCenter[1], L.tCenter[2]];
        L.target = L.tCenter.slice();
        L.tLum = 0.72;
      }
      this._finishCRTFrame(t);
    } else {
      this._renderSynthLowReel(t);
      this._analyzeLowCanvas(false);
      this._finishCRTFrame(t);
    }
  },
  lightState() {
    if (!this.el) return null;
    const L = this.light;
    const rgb = a => `${Math.round(a[0])},${Math.round(a[1])},${Math.round(a[2])}`;
    return {
      lum: L.lum * L.flicker,
      rgb: rgb(L.cur),
      left: rgb(L.left),
      center: rgb(L.center),
      right: rgb(L.right),
      cur: L.cur,
      paused: this.paused,
    };
  },

  addUrl(raw) {
    const p = this.parse(raw);
    if (p.error) { UI.toast(p.error, 4500); return; }
    let e = this.list.find(x => x.url === raw.trim());
    if (!e) { e = { id: uid('tv'), title: p.title || '视频', url: raw.trim() }; this.list.unshift(e); this.saveList(); }
    this.mount(p, e);
    Closeup.refreshTV();
  },
  async addLocal() {
    const [f] = await pickFiles('video/*,.mkv', false);
    if (!f) return;
    await this.addLocalFile(f);
  },
  async addLocalFile(f) {
    if (!f) return;
    const entry = { id: uid('video'), title: f.name.replace(/\.[^.]+$/, ''), local: true };
    this.playBlob(f, entry);
    if (f.size < 1.2e9) {
      try {
        await DB.put({ id: entry.id, kind: 'video', name: f.name, blob: f, created: Date.now() });
        this.list.unshift(entry); this.saveList(); Closeup.refreshTV();
        UI.toast('已收进电视片单，下次可以直接点开');
      } catch (e) { UI.toast('视频太大，没能存进片单（这次仍可观看）'); }
    } else UI.toast('视频超过 1.2GB，这次可以看，但不会存进片单');
  },
  async remove(id) {
    const e = this.list.find(x => x.id === id);
    if (!e) return;
    if (e.local) await DB.del(e.id);
    this.list = this.list.filter(x => x.id !== id);
    this.saveList();
    Closeup.refreshTV();
  },
};

// =====================================================
//  特写控制器
// =====================================================
const Closeup = {
  kind: null, t: 0, s: 1, cw: 320, ch: 180, ox: 0, oy: 0,
  music: { angle: 0, arm: 0 },
  photo: { img: null, prev: null, next: null, box: Scenes.photoBox(null) },
  init() {
    this.el = document.getElementById('closeup');
    this.canvas = document.getElementById('cu-canvas');
    this.g = this.canvas.getContext('2d');
    const $ = id => document.getElementById(id);
    $('cu-close').onclick = () => Game.closeCloseup();
    // 电视
    $('tv-go').onclick = () => { const v = $('tv-url').value; if (v.trim()) TV.addUrl(v); };
    $('tv-url').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('tv-go').click(); if (e.key === 'Escape') e.target.blur(); });
    $('tv-local').onclick = () => TV.addLocal();
    $('tv-stop').onclick = () => TV.stop();
    $('tv-full').onclick = () => { const el = TV.el; if (el && el.requestFullscreen) el.requestFullscreen(); else UI.toast('先播放一个视频吧'); };
    $('tv-light').onclick = () => { Game.toggleRoomLights(); this.updateTVLightBtn(); };
    // 唱片机
    $('mu-add').onclick = async () => { const fs = await pickFiles('audio/*,.mp3,.flac,.m4a,.wav,.ogg', true); if (fs.length && await Music.addFiles(fs)) { if (!Music.playing) Music.play(Music.list.length - fs.length); this.refreshMusic(); } };
    $('mu-play').onclick = () => { if (!Music.list.length) return UI.toast('先添加几首本地歌曲吧'); Music.toggle(); };
    $('mu-next').onclick = () => Music.next();
    $('mu-prev').onclick = () => Music.prev();
    $('mu-mode').onclick = () => Music.cycleMode();
    $('mu-vol').oninput = e => Music.setVolume(+e.target.value);
    $('mu-bar-wrap').onclick = e => {
      const a = Music.audio; if (!a.duration) return;
      const r = e.currentTarget.getBoundingClientRect();
      a.currentTime = (e.clientX - r.left) / r.width * a.duration;
      Music.broadcastState('seek');
    };
    // 照片
    $('ph-add').onclick = async () => { const fs = await pickFiles('image/*', true); if (fs.length && await Photos.addFiles(fs)) { Photos.idx = Photos.list.length - 1; this.loadPhoto(); } };
    $('ph-prev').onclick = () => this.stepPhoto(-1);
    $('ph-next').onclick = () => this.stepPhoto(1);
    $('ph-del').onclick = async () => {
      if (!Photos.list.length) return;
      if (!confirm('确定要把这张照片取下来吗？')) return;
      await Photos.remove(Photos.idx);
      Photos.idx = Math.max(0, Math.min(Photos.idx, Photos.list.length - 1));
      this.loadPhoto();
    };
    $('ph-show').onclick = () => { this.slideshow = !this.slideshow; this.slideT = 0; $('ph-show').classList.toggle('on', this.slideshow); UI.toast(this.slideshow ? '开始幻灯片播放' : '幻灯片已暂停'); };
    $('ph-cap').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') e.target.blur(); });
    $('ph-cap').addEventListener('change', e => Photos.setCaption(Photos.idx, e.target.value));
    $('ph-img').onclick = () => { if (Photos.list.length) $('ph-img').classList.toggle('zoom'); };
    $('ph-side-l').onclick = () => this.stepPhoto(-1);
    $('ph-side-r').onclick = () => this.stepPhoto(1);
    // 天文台望远镜视角状态
    this.tele = { panX: 0, panY: 0, tx: 0, ty: 0, keys: {} };
    document.querySelectorAll('#cu-telescope [data-tx]').forEach(b => {
      b.onclick = () => {
        this.tele.tx = Number(b.dataset.tx) || 0;
        this.tele.ty = Number(b.dataset.ty) || 0;
        $('tele-info').textContent = '✦ ' + (b.dataset.name || '星海深处') + ' — 正在缓缓对焦…';
        SFX.play('select');
      };
    });
    window.addEventListener('keyup', e => {
      if (this.tele && this.tele.keys) delete this.tele.keys[e.key.toLowerCase()];
    });
    // 特写内快捷键与拖拽文件上传
    window.addEventListener('keydown', e => {
      if (!this.kind || Game.typing()) return;
      if (this.kind === 'telescope') {
        const k = e.key.toLowerCase();
        if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
          this.tele.keys[k] = true;
          e.preventDefault();
        }
        return;
      }
      if (this.kind === 'photo') {
        if (e.key === 'ArrowLeft') { e.preventDefault(); this.stepPhoto(-1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); this.stepPhoto(1); }
      } else if (this.kind === 'music' && e.key === ' ') {
        e.preventDefault();
        if (Music.list.length) Music.toggle();
      } else if (this.kind === 'tv' && e.key.toLowerCase() === 'l') {
        Game.toggleRoomLights();
        this.updateTVLightBtn();
      }
    });
    this.el.addEventListener('dragover', e => { if (this.kind === 'tv' || this.kind === 'music' || this.kind === 'photo') { e.preventDefault(); this.el.classList.add('dragover'); } });
    this.el.addEventListener('dragleave', e => { if (e.target === this.el) this.el.classList.remove('dragover'); });
    this.el.addEventListener('drop', async e => {
      e.preventDefault(); this.el.classList.remove('dragover');
      const fs = [...(e.dataTransfer?.files || [])];
      if (!fs.length) return;
      if (this.kind === 'photo') {
        if (await Photos.addFiles(fs)) { Photos.idx = Photos.list.length - 1; this.loadPhoto(); }
      } else if (this.kind === 'music') {
        if (await Music.addFiles(fs)) { if (!Music.playing) Music.play(Music.list.length - fs.length); this.refreshMusic(); }
      } else if (this.kind === 'tv') {
        const vf = fs.find(f => /^video\//.test(f.type) || /\.(mp4|webm|mkv|mov|ogv|m4v)$/i.test(f.name));
        if (vf) await TV.addLocalFile(vf); else UI.toast('请拖入视频文件哦');
      }
    });
    window.addEventListener('resize', () => { if (this.kind) this.layout(); });
    document.addEventListener('fullscreenchange', () => setTimeout(() => this.layout(), 50));
  },
  open(kind) {
    this.kind = kind; this.t = 0;
    this.el.classList.remove('hidden');
    for (const k of ['tv', 'music', 'photo', 'letter', 'telescope']) {
      const el = document.getElementById('cu-' + k);
      if (el) el.classList.toggle('hidden', k !== kind);
    }
    TV.setBackgroundMode(kind !== 'tv');
    document.getElementById('tv-hint').classList.toggle('hidden', kind !== 'tv' || TV.playing);
    if (kind !== 'photo') {
      const pi = document.getElementById('ph-img'); pi.classList.add('hidden'); pi.classList.remove('zoom');
      document.getElementById('ph-side-l').classList.add('hidden');
      document.getElementById('ph-side-r').classList.add('hidden');
      document.getElementById('ph-strip').classList.add('hidden');
    }
    document.getElementById('cu-title').textContent = {
      tv: '📺 电视', music: '♪ 唱片机', photo: '✿ 照片墙', letter: '✉ 一封信',
      telescope: '🔭 天文台黄铜望远镜',
    }[kind] || '';
    if (kind === 'tv') { this.refreshTV(); this.updateTVLightBtn(); }
    if (kind === 'music') { this.refreshMusic(); document.getElementById('mu-vol').value = typeof AudioMixer !== 'undefined' ? AudioMixer.raw('music') : Music.audio.volume; }
    if (kind === 'photo') { Photos.idx = U.clamp(Photos.idx, 0, Math.max(0, Photos.list.length - 1)); this.loadPhoto(); }
    if (kind === 'telescope') {
      this.tele = { panX: 0, panY: 0, tx: 0, ty: 0, keys: {} };
      const star = (typeof Dialogues !== 'undefined' && Dialogues.telescopeStars)
        ? Dialogues.telescopeStars[Math.floor(Math.random() * Dialogues.telescopeStars.length)]
        : '✦ 织女星 · 天琴座 — 用 WASD / 方向键自由巡视深空，或点下方天体直达！';
      document.getElementById('tele-info').textContent = star;
    }
    if (kind === 'letter') {
      const L = CONFIG.letter;
      document.getElementById('lt-to').textContent = L.to + '：';
      document.getElementById('lt-text').textContent = L.text;
      document.getElementById('lt-from').textContent = '—— ' + L.from;
    }
    if (typeof BGM !== 'undefined') BGM.sync();
    this.layout();
  },
  close() {
    const prev = this.kind;
    this.kind = null;
    // 离开电视特写后不再中断视频，转为后台低像素客厅氛围播放！
    if (prev === 'tv' && TV.playing) {
      TV.setBackgroundMode(true);
      if (!TV._notifiedBg) {
        TV._notifiedBg = true;
        setTimeout(() => UI.toast('📺 电视仍在播放中，关灯(L)窝在沙发上看氛围超棒~', 3400), 380);
      }
    } else if (TV.playing) {
      TV.setBackgroundMode(true);
    } else {
      TV.setBackgroundMode(false);
    }
    this.slideshow = false; document.getElementById('ph-show').classList.remove('on');
    const pi = document.getElementById('ph-img'); pi.classList.remove('zoom'); pi.classList.add('hidden');
    document.getElementById('ph-side-l').classList.add('hidden');
    document.getElementById('ph-side-r').classList.add('hidden');
    document.getElementById('ph-strip').classList.add('hidden');
    document.getElementById('tv-hint').classList.add('hidden');
    this.el.classList.remove('lights-off');
    this.el.classList.add('hidden');
    if (typeof UI !== 'undefined' && UI.updateTV) UI.updateTV();
    if (typeof BGM !== 'undefined') BGM.sync();
  },
  updateTVLightBtn() {
    const on = Save.data.roomState.lightsOn !== false;
    const b = document.getElementById('tv-light');
    if (b) { b.textContent = on ? '🌙' : '💡'; b.title = on ? '关掉室内灯看电影 (L)' : '打开室内灯 (L)'; }
    this.el.classList.toggle('lights-off', this.kind === 'tv' && !on);
  },
  layout() {
    const W = Math.max(320, innerWidth || 0), H = Math.max(180, innerHeight || 0);
    const f = Math.min(W / 320, H / 180);
    const s = f >= 1 ? Math.floor(f) : f;
    this.s = s;
    this.hd = 2; // 640×360+ Hi-Bit 2x 原生高精细特写画布（像素密度 4 倍！）
    this.cw = Math.ceil(W / s); this.ch = Math.ceil(H / s);
    this.canvas.width = this.cw * this.hd; this.canvas.height = this.ch * this.hd;
    this.canvas.style.width = this.cw * s + 'px'; this.canvas.style.height = this.ch * s + 'px';
    this.g.imageSmoothingEnabled = false;
    this.ox = Math.floor((this.cw - 320) / 2); this.oy = Math.floor((this.ch - 180) / 2);
    this.el.style.setProperty('--fs', U.clamp(Math.round(s * 3.4), 13, 24) + 'px');
    const place = (el, r) => { Object.assign(el.style, { left: (this.ox + r.x) * s + 'px', top: (this.oy + r.y) * s + 'px', width: r.w * s + 'px', height: r.h * s + 'px' }); };
    const placeAbs = (el, r) => { Object.assign(el.style, { left: r.x * s + 'px', top: r.y * s + 'px', width: r.w * s + 'px', height: r.h * s + 'px' }); };
    const $ = id => document.getElementById(id);
    if (this.kind === 'tv') {
      place($('cu-media'), Scenes.tvScreen); place($('tv-hint'), Scenes.tvScreen);
      place($('cu-tv'), { x: 22, y: 133, w: 276, h: 45 });
    }
    if (this.kind === 'music') place($('cu-music'), { x: 198, y: 10, w: 118, h: 164 });
    if (this.kind === 'photo') {
      const L = Scenes.photoLayout(this.cw, this.ch, this.photo.img);
      this.photo.layout = L;
      placeAbs($('ph-img'), L.box);
      const sl = $('ph-side-l'), sr = $('ph-side-r');
      if (L.sideL && this.photo.prev) { sl.src = this.photo.prev.src; placeAbs(sl, L.sideL.inner); sl.classList.remove('hidden'); } else sl.classList.add('hidden');
      if (L.sideR && this.photo.next) { sr.src = this.photo.next.src; placeAbs(sr, L.sideR.inner); sr.classList.remove('hidden'); } else sr.classList.add('hidden');
      const strip = $('ph-strip');
      placeAbs(strip, L.strip);
      strip.classList.toggle('hidden', Photos.list.length === 0);
      strip.classList.toggle('tall', this.ch >= 250);
      placeAbs($('cu-photo'), L.bar);
    }
    if (this.kind === 'letter') place($('cu-letter'), { x: 70, y: 8, w: 180, h: 164 });
  },
  render(dt) {
    if (!this.kind) return;
    this.t += dt;
    const g = this.g, hour = Game.hour();
    const hd = this.hd || 1;
    const CW = this.cw * hd, CH = this.ch * hd, OX = this.ox * hd, OY = this.oy * hd;
    const useHD = hd === 2 && typeof ScenesHD !== 'undefined';
    if (this.kind === 'tv') {
      const lightsOn = Save.data.roomState.lightsOn !== false;
      this.el.classList.toggle('lights-off', !lightsOn);
      (useHD ? ScenesHD.drawTV : Scenes.drawTV)(g, CW, CH, OX, OY, this.t, { playing: TV.playing, hour, weather: Save.data.weather, lightsOn, tvLight: TV.lightState() });
    }
    if (this.kind === 'music') {
      const m = this.music;
      const target = Music.playing ? 1 : 0;
      m.arm += (target - m.arm) * Math.min(1, dt * 2.5);
      if (Music.playing) m.angle += dt * 3.5;
      (useHD ? ScenesHD.drawMusic : Scenes.drawMusic)(g, CW, CH, OX, OY, this.t, { angle: m.angle, arm: m.arm, playing: Music.playing, labelColor: Music.labelColor(Music.current) });
      const a = Music.audio;
      document.getElementById('mu-bar').style.width = (a.duration ? a.currentTime / a.duration * 100 : 0) + '%';
      document.getElementById('mu-time').textContent = fmtTime(a.currentTime) + ' / ' + fmtTime(a.duration);
      if (Music.playing && Math.random() < dt * 2.2) this.spawnNote();
    }
    if (this.kind === 'photo') {
      if (this.slideshow && Photos.list.length > 1) { this.slideT += dt; if (this.slideT > 5) { this.slideT = 0; this.stepPhoto(1); } }
      (useHD ? ScenesHD.drawPhoto : Scenes.drawPhoto)(g, CW, CH, OX, OY, this.t, { layout: this.photo.layout, hasPhoto: !!this.photo.img });
    }
    if (this.kind === 'letter') (useHD ? ScenesHD.drawLetter : Scenes.drawLetter)(g, CW, CH, OX, OY, this.t);
    if (this.kind === 'telescope' && (useHD || typeof ScenesExtra !== 'undefined')) {
      const tk = this.tele.keys || {};
      const spd = 75 * dt;
      if (tk.a || tk.arrowleft) this.tele.tx -= spd;
      if (tk.d || tk.arrowright) this.tele.tx += spd;
      if (tk.w || tk.arrowup) this.tele.ty -= spd;
      if (tk.s || tk.arrowdown) this.tele.ty += spd;
      this.tele.tx = U.clamp(this.tele.tx, -135, 135);
      this.tele.ty = U.clamp(this.tele.ty, -85, 85);
      this.tele.panX += (this.tele.tx - this.tele.panX) * Math.min(1, dt * 6);
      this.tele.panY += (this.tele.ty - this.tele.panY) * Math.min(1, dt * 6);
      (useHD ? ScenesHD.drawTelescope : ScenesExtra.drawTelescope)(g, CW, CH, OX, OY, this.t, { panX: this.tele.panX, panY: this.tele.panY });
    }
  },
  spawnNote() {
    const n = document.createElement('div');
    n.className = 'float-note';
    n.textContent = ['♪', '♫', '♬', '♩'][Math.floor(Math.random() * 4)];
    n.style.left = (this.ox + 90 + Math.random() * 40) * this.s + 'px';
    n.style.top = (this.oy + 70) * this.s + 'px';
    n.style.color = ['#e2577a', '#5d82c6', '#d9a441', '#8a5ac8'][Math.floor(Math.random() * 4)];
    this.el.appendChild(n);
    setTimeout(() => n.remove(), 2600);
  },
  refreshTV() {
    const box = document.getElementById('tv-list');
    if (!box) return;
    box.innerHTML = '';
    if (!TV.list.length) { box.innerHTML = '<span class="muted">片单还是空的。粘贴一个链接，或选择本地视频吧~</span>'; return; }
    for (const e of TV.list) {
      const chip = document.createElement('span');
      chip.className = 'chip' + (TV.current && TV.current.id === e.id ? ' on' : '');
      chip.innerHTML = `<b>${e.local ? '📁' : '🔗'}</b> ${U.esc(e.title)} <i title="移出片单">×</i>`;
      chip.onclick = ev => { if (ev.target.tagName === 'I') { TV.remove(e.id); return; } TV.playEntry(e); this.refreshTV(); };
      box.appendChild(chip);
    }
  },
  refreshMusic() {
    const ul = document.getElementById('mu-list');
    if (!ul) return;
    ul.innerHTML = '';
    if (!Music.list.length) ul.innerHTML = '<li class="muted">唱片架空空的~<br>点下面的按钮添加你们喜欢的歌</li>';
    Music.list.forEach((r, i) => {
      const li = document.createElement('li');
      li.className = i === Music.idx ? 'on' : '';
      li.innerHTML = `<span class="dot" style="background:${Music.labelColor(r)}"></span><span class="nm">${U.esc(r.name)}</span><i title="删除">×</i>`;
      li.onclick = ev => { if (ev.target.tagName === 'I') { if (confirm('从唱片架删除「' + r.name + '」？')) Music.remove(i); return; } Music.play(i); };
      ul.appendChild(li);
    });
    const cur = Music.current;
    document.getElementById('mu-now').textContent = cur ? cur.name : '还没有放唱片';
    document.getElementById('mu-play').textContent = Music.playing ? '⏸' : '▶';
    document.getElementById('mu-mode').textContent = { loop: '🔁', one: '🔂', shuffle: '🔀' }[Music.mode];
    document.getElementById('mu-mode').title = { loop: '列表循环', one: '单曲循环', shuffle: '随机播放' }[Music.mode];
  },
  async loadPhoto() {
    const $ = id => document.getElementById(id);
    const n = Photos.list.length;
    const rec = Photos.list[Photos.idx];
    $('ph-count').textContent = n ? `${Photos.idx + 1} / ${n}` : '0 / 0';
    $('ph-cap').value = rec ? (rec.caption || '') : '';
    $('ph-cap').disabled = !rec;
    const im = await Photos.img(rec);
    this.photo.img = im;
    this.photo.prev = n > 1 ? await Photos.img(Photos.list[(Photos.idx - 1 + n) % n]) : null;
    this.photo.next = n > 1 ? await Photos.img(Photos.list[(Photos.idx + 1) % n]) : null;
    const el = $('ph-img');
    if (im) { el.src = im.src; el.classList.remove('hidden'); } else { el.removeAttribute('src'); el.classList.add('hidden'); }
    $('ph-empty').classList.toggle('hidden', !!n);
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    await this.renderPhotoStrip();
    this.layout();
  },
  async renderPhotoStrip() {
    const strip = document.getElementById('ph-strip');
    if (!strip) return;
    strip.innerHTML = '';
    const list = Photos.list;
    if (!list.length) return;
    const frames = ['#c98c55', '#f6f2fa', '#e5b868', '#f4a6b8', '#a8c8d8'];
    for (let i = 0; i < list.length; i++) {
      const rec = list[i];
      const im = await Photos.img(rec);
      if (!im) continue;
      const card = document.createElement('button');
      card.className = 'mini-frame' + (i === Photos.idx ? ' on' : '');
      card.style.setProperty('--fc', frames[i % frames.length]);
      card.title = rec.caption || `照片 ${i + 1}`;
      const pic = document.createElement('img');
      pic.src = im.src;
      card.appendChild(pic);
      if (rec.caption) {
        const cap = document.createElement('span');
        cap.textContent = rec.caption;
        card.appendChild(cap);
      }
      card.onclick = () => { Photos.idx = i; this.loadPhoto(); };
      strip.appendChild(card);
    }
    const active = strip.querySelector('.mini-frame.on');
    if (active) active.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  },
  stepPhoto(d) {
    if (Photos.list.length < 2) return;
    Photos.idx = (Photos.idx + d + Photos.list.length) % Photos.list.length;
    this.loadPhoto();
  },
};
