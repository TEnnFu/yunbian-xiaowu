'use strict';
// =====================================================
//  双人同游 & 在线联机引擎（本地伴侣模式 + WebSocket 实时双人联机）
//  同步位置 / 形象 / 场景 / 聊天气泡 / 贴贴动作 / 双人共坐秋千长椅观海 / 看片联动
// =====================================================
const Coop = {
  mode: 'solo', // 'solo' | 'companion' | 'online'
  transport: null, // 'cloud' | 'ws' | null
  peers: new Map(),
  myBubble: { text: '', t: 0, emote: null, emoteT: 0 },
  ws: null,
  wsUrl: '',
  roomCode: '',
  myId: 'p_' + Math.random().toString(36).slice(2, 8),
  stateTimer: 0,
  idleHeartbeat: 0,
  _lastSentSig: '',
  _pingTimer: null,
  _topic: '',
  _rxChunks: {},
  statusText: '单人模式',

  // 免费公共 WSS 云中继列表（EMQX 国内高速直连优先，HiveMQ 自动备用，零部署/不用同一 WiFi/不用内网穿透！）
  CLOUD_BROKERS: [
    { name: 'EMQX 云中继', url: 'wss://broker.emqx.io:8084/mqtt' },
    { name: 'HiveMQ 备用中继', url: 'wss://broker.hivemq.com:8884/mqtt' },
  ],

  // 房间口令加盐双哈希，生成私密云房间频道，避免公共主题撞房
  roomTopic(code) {
    const str = 'yunbian-xiaowu-2026::' + code;
    let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (c + i * 31), 0x85ebca6b) >>> 0;
    }
    return `yunbian_xw/v2/${h1.toString(36)}_${h2.toString(36)}/r`;
  },

  // ---------- 零依赖纯 JS MQTT v3.1.1 over WebSocket 二进制编解码 ----------
  _utf8(s) { return new TextEncoder().encode(String(s)); },
  _mqttStr(s) {
    const b = this._utf8(s);
    const out = new Uint8Array(2 + b.length);
    out[0] = (b.length >> 8) & 0xff; out[1] = b.length & 0xff;
    out.set(b, 2);
    return out;
  },
  _mqttVarLen(n) {
    const out = [];
    do {
      let b = n & 0x7f; n >>= 7;
      if (n > 0) b |= 0x80;
      out.push(b);
    } while (n > 0);
    return new Uint8Array(out);
  },
  _mqttPacket(typeByte, parts) {
    let bodyLen = 0;
    for (const p of parts) bodyLen += p.length;
    const vl = this._mqttVarLen(bodyLen);
    const pkt = new Uint8Array(1 + vl.length + bodyLen);
    pkt[0] = typeByte;
    pkt.set(vl, 1);
    let off = 1 + vl.length;
    for (const p of parts) { pkt.set(p, off); off += p.length; }
    return pkt;
  },
  _mqttConnectPkt(clientId, willTopic, willPayload) {
    const vh = new Uint8Array([0, 4, 77, 81, 84, 84, 4, 0x06, 0, 30]); // MQTT 3.1.1, CleanSession + Will QoS0, keepAlive 30s
    return this._mqttPacket(0x10, [vh, this._mqttStr(clientId), this._mqttStr(willTopic), this._mqttStr(willPayload)]);
  },
  _mqttSubscribePkt(pid, topic) {
    const vh = new Uint8Array([(pid >> 8) & 0xff, pid & 0xff]);
    return this._mqttPacket(0x82, [vh, this._mqttStr(topic), new Uint8Array([0])]);
  },
  _mqttPublishPkt(topic, text) {
    return this._mqttPacket(0x30, [this._mqttStr(topic), this._utf8(text)]);
  },

  // ---------- 方案二：免费异地云直连（免开服 · 免内网穿透 · 支持本地文件/静态网站/手机电脑跨省直连！） ----------
  connectCloud(roomCode, brokerIdx = 0) {
    const prevMode = this.mode;
    const prevStatus = this.statusText;
    this.disconnect(true);
    const cleanRoom = (roomCode || '').trim().slice(0, 16) || 'LOVE520';
    const broker = this.CLOUD_BROKERS[brokerIdx] || this.CLOUD_BROKERS[0];
    const topic = this.roomTopic(cleanRoom);
    this.roomCode = cleanRoom;
    this._topic = topic;
    this.transport = 'cloud';
    this.statusText = `正在云端直连房间 ${cleanRoom}…`;
    if (UI.updateCoopBadge) UI.updateCoopBadge();
    if (UI.refreshCoopModal) UI.refreshCoopModal();

    let ready = false;
    let failed = false;
    let buf = new Uint8Array(0);
    const td = new TextDecoder();

    const tryFallbackOrFail = () => {
      if (failed) return;
      failed = true;
      if (brokerIdx + 1 < this.CLOUD_BROKERS.length) {
        this.connectCloud(cleanRoom, brokerIdx + 1);
      } else {
        this.transport = null;
        this.statusText = prevMode === 'companion' ? prevStatus : '云端直连超时，请检查网络或重试';
        UI.toast('免费云端中继暂时连接失败，请稍后重试或切换自建服务器', 4200);
        if (UI.updateCoopBadge) UI.updateCoopBadge();
        if (UI.refreshCoopModal) UI.refreshCoopModal();
      }
    };

    try {
      const ws = new WebSocket(broker.url, 'mqtt');
      ws.binaryType = 'arraybuffer';
      this.ws = ws;
      const failTimer = setTimeout(() => {
        if (!ready && this.ws === ws) {
          try { ws.close(); } catch (e) {}
          tryFallbackOrFail();
        }
      }, 9000);

      ws.onopen = () => {
        if (this.ws !== ws) return;
        const cid = `yb_${this.myId}_${Math.random().toString(36).slice(2, 6)}`;
        const lwt = JSON.stringify({ type: 'leave', id: this.myId });
        ws.send(this._mqttConnectPkt(cid, topic, lwt));
      };

      ws.onmessage = ev => {
        if (this.ws !== ws) return;
        const chunk = new Uint8Array(ev.data);
        const merged = new Uint8Array(buf.length + chunk.length);
        merged.set(buf, 0); merged.set(chunk, buf.length);
        buf = merged;

        while (buf.length >= 2) {
          const type = buf[0] >> 4;
          const flags = buf[0] & 0x0f;
          let mul = 1, rem = 0, idx = 1, b;
          let lenOk = false;
          while (idx < buf.length && idx <= 4) {
            b = buf[idx++];
            rem += (b & 0x7f) * mul;
            if ((b & 0x80) === 0) { lenOk = true; break; }
            mul *= 128;
          }
          if (!lenOk || buf.length < idx + rem) break;
          const body = buf.subarray(idx, idx + rem);
          buf = buf.subarray(idx + rem);

          if (type === 2) { // CONNACK
            if (body.length >= 2 && body[1] === 0) {
              ws.send(this._mqttSubscribePkt(1, topic));
            } else {
              clearTimeout(failTimer);
              try { ws.close(); } catch (e) {}
              tryFallbackOrFail();
              return;
            }
          } else if (type === 9) { // SUBACK -> 房间彻底就绪！
            if (!ready) {
              ready = true;
              clearTimeout(failTimer);
              this.mode = 'online';
              this.peers.clear();
              if (Save.data.partner) Save.data.partner.enabled = false;
              this.statusText = `云端直连 · 房间 ${cleanRoom}`;
              clearInterval(this._pingTimer);
              this._pingTimer = setInterval(() => {
                if (this.ws === ws && ws.readyState === 1) {
                  try { ws.send(new Uint8Array([0xc0, 0x00])); } catch (e) {} // PINGREQ
                }
              }, 20000);
              this.send({
                type: 'hello', id: this.myId, name: Save.data.name || '小伙伴',
                appearance: Save.data.appearance || Art.defaultAppearance(),
                scene: Game.map.name, x: Game.player.x, y: Game.player.y, dir: Game.player.dir, sit: Game.player.sit || null,
              });
              UI.toast(`☁ 已进入免费异地云房间【${cleanRoom}】（${broker.name}）！让 TA 输入同样口令即可见面 ♥`, 4200);
              if (UI.updateCoopBadge) UI.updateCoopBadge();
              if (UI.refreshCoopModal) UI.refreshCoopModal();
            }
          } else if (type === 3) { // PUBLISH
            if (body.length < 2) continue;
            const tLen = (body[0] << 8) | body[1];
            const qos = (flags >> 1) & 3;
            const pOff = 2 + tLen + (qos > 0 ? 2 : 0);
            if (pOff <= body.length) {
              try {
                const txt = td.decode(body.subarray(pOff));
                this.onPacket(JSON.parse(txt));
              } catch (e) {}
            }
          }
        }
      };

      ws.onerror = () => {
        clearTimeout(failTimer);
        if (!ready && this.ws === ws) tryFallbackOrFail();
      };

      ws.onclose = () => {
        clearTimeout(failTimer);
        if (this.ws === ws) {
          clearInterval(this._pingTimer); this._pingTimer = null;
          this.ws = null;
          if (ready && this.mode === 'online') {
            this.mode = 'solo'; this.transport = null;
            this.peers.clear();
            this.statusText = '云端联机已断开';
            UI.toast('云端联机已断开', 2200);
            if (UI.updateCoopBadge) UI.updateCoopBadge();
            if (UI.refreshCoopModal) UI.refreshCoopModal();
          } else if (!ready) {
            tryFallbackOrFail();
          }
        }
      };
    } catch (e) {
      tryFallbackOrFail();
    }
  },

  defaultPartner() {
    return {
      enabled: false,
      name: '小宝',
      appearance: { hairStyle: 'short', hairColor: 1, eyeColor: 1, outfit: 1, bottom: 0, skin: 0 },
    };
  },

  init() {
    const pt = Save.data.partner;
    if (pt && pt.enabled) this.enableCompanion(pt, true);
    // 支持分享链接自带房间口令，如 ?room=LOVE520（自动填好口令方便 TA 一键进房！）
    try {
      const qRoom = new URLSearchParams(location.search).get('room');
      if (qRoom && qRoom.trim()) this.roomCode = qRoom.trim().slice(0, 16);
    } catch (e) {}
    window.addEventListener('beforeunload', () => {
      if (this.mode === 'online') {
        this.send({ type: 'leave', id: this.myId });
      }
    });
  },

  // ---------- 本地双人伴侣模式（立刻体验双人牵手散步、双人看海/荡秋千、互动聊天） ----------
  enableCompanion(partner, silent = false) {
    this.disconnect(true);
    const p = Object.assign(this.defaultPartner(), partner || Save.data.partner || {});
    p.enabled = true;
    Save.data.partner = p;
    Save.write();
    this.mode = 'companion';
    this.statusText = `双人同游 · ${p.name}`;
    this.peers.clear();
    const px = Game.player.x, py = Game.player.y;
    const spr = Art.buildCharacter(p.appearance || Art.defaultAppearance());
    this.peers.set('partner', {
      id: 'partner', isBot: true, name: p.name || '小宝',
      appearance: p.appearance, sprites: spr,
      scene: Game.map ? Game.map.name : 'interior',
      x: px - 18, y: py, tx: px - 18, ty: py,
      dir: Game.player.dir || 'down', moving: false, anim: 0, sit: null,
      blink: 2, chatText: '', chatT: 0, emote: null, emoteT: 0,
    });
    if (!silent) {
      this.peerSay('partner', '我来陪你啦~ 一起去看海或者荡秋千吧 ♥', 'heart');
      UI.toast(`💕 ${p.name} 来到云边小屋陪你啦！（按 T 聊天，靠近按 E 可抱抱贴贴）`, 3400);
    }
    if (UI.updateCoopBadge) UI.updateCoopBadge();
  },

  disableCompanion() {
    if (Save.data.partner) Save.data.partner.enabled = false;
    Save.write();
    if (this.mode === 'companion') {
      this.peers.clear();
      this.mode = 'solo';
      this.statusText = '单人模式';
      UI.toast('已切换回单人漫步模式', 1800);
      if (UI.updateCoopBadge) UI.updateCoopBadge();
    }
  },

  refreshPartnerLook() {
    const peer = this.peers.get('partner');
    const pt = Save.data.partner;
    if (peer && pt) {
      peer.name = pt.name || '小宝';
      peer.appearance = pt.appearance;
      peer.sprites = Art.buildCharacter(pt.appearance || Art.defaultAppearance());
      this.statusText = `双人同游 · ${peer.name}`;
      if (UI.updateCoopBadge) UI.updateCoopBadge();
    }
  },

  // ---------- WebSocket 在线双人联机客户端 ----------
  normalizeWsUrl(raw) {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const defHost = (location.hostname || '127.0.0.1') + (location.port ? ':' + location.port : (location.protocol === 'http:' ? ':8765' : ''));
    let s = (raw || '').trim();
    if (!s) return `${proto}//${defHost}/ws`;
    if (/^https:\/\//i.test(s)) s = s.replace(/^https:\/\//i, 'wss://');
    else if (/^http:\/\//i.test(s)) s = s.replace(/^http:\/\//i, 'ws://');
    else if (!/^wss?:\/\//i.test(s)) s = `${proto}//${s}`;
    try {
      const u = new URL(s);
      if (!u.pathname || u.pathname === '/') u.pathname = '/ws';
      return u.toString().replace(/\/$/, '');
    } catch (e) {
      return s;
    }
  },

  connect(wsUrl, roomCode) {
    const prevMode = this.mode;
    const prevStatus = this.statusText;
    this.disconnect(true);
    const cleanRoom = (roomCode || '').trim().toUpperCase() || Math.random().toString(36).slice(2, 6).toUpperCase();
    const base = this.normalizeWsUrl(wsUrl);
    const sep = base.includes('?') ? '&' : '?';
    const full = `${base}${sep}room=${encodeURIComponent(cleanRoom)}&id=${encodeURIComponent(this.myId)}`;
    this.wsUrl = base;
    this.roomCode = cleanRoom;
    this.statusText = `正在连接房间 ${cleanRoom}…`;
    if (UI.updateCoopBadge) UI.updateCoopBadge();
    if (UI.refreshCoopModal) UI.refreshCoopModal();

    let opened = false;
    let failedNotified = false;
    try {
      const ws = new WebSocket(full);
      this.ws = ws;
      const failTimer = setTimeout(() => {
        if (!opened && this.ws === ws && ws.readyState !== 1) {
          try { ws.close(); } catch (e) {}
        }
      }, 6500);
      ws.onopen = () => {
        opened = true;
        clearTimeout(failTimer);
        this.mode = 'online';
        this.transport = 'ws';
        this.peers.clear();
        if (Save.data.partner) Save.data.partner.enabled = false;
        this.statusText = `已联机 · 房间 ${cleanRoom}`;
        this.send({
          type: 'hello',
          id: this.myId,
          name: Save.data.name || '小伙伴',
          appearance: Save.data.appearance || Art.defaultAppearance(),
          scene: Game.map.name, x: Game.player.x, y: Game.player.y, dir: Game.player.dir, sit: Game.player.sit || null,
        });
        UI.toast(`🌐 已进入联机房间【${cleanRoom}】！把房号发给 TA 一起玩吧~`, 3600);
        if (UI.updateCoopBadge) UI.updateCoopBadge();
        if (UI.refreshCoopModal) UI.refreshCoopModal();
      };
      ws.onmessage = ev => {
        try { this.onPacket(JSON.parse(ev.data)); } catch (e) {}
      };
      ws.onerror = () => {
        clearTimeout(failTimer);
        if (!opened && !failedNotified) {
          failedNotified = true;
          UI.toast('连接联机服务器失败：请确认已运行「启动联机服务.bat」（node coop_server.js）且地址端口一致', 4500);
        }
      };
      ws.onclose = () => {
        clearTimeout(failTimer);
        if (this.ws === ws) {
          this.ws = null;
          if (opened && this.mode === 'online') {
            this.mode = 'solo';
            this.peers.clear();
            this.statusText = '联机已断开';
            UI.toast('联机连接已断开', 2200);
          } else if (!opened) {
            // 连接失败时恢复清晰状态，不再卡在“正在连接”！
            this.statusText = prevMode === 'companion' ? prevStatus : '连接失败（请先启动联机服务）';
            if (!failedNotified) {
              failedNotified = true;
              UI.toast('连接联机服务器超时或被拒绝，请检查联机服务是否已启动', 4000);
            }
          }
          if (UI.updateCoopBadge) UI.updateCoopBadge();
          if (UI.refreshCoopModal) UI.refreshCoopModal();
        }
      };
    } catch (e) {
      this.statusText = prevMode === 'companion' ? prevStatus : '联机地址格式有误';
      UI.toast('无法创建联机连接：' + e.message, 3200);
      if (UI.refreshCoopModal) UI.refreshCoopModal();
    }
  },

  disconnect(silent = false) {
    clearInterval(this._pingTimer); this._pingTimer = null;
    if (this.ws) {
      if (this.mode === 'online' && this.ws.readyState === 1) {
        try {
          this.send({ type: 'leave', id: this.myId });
          if (this.transport === 'cloud') this.ws.send(new Uint8Array([0xe0, 0x00])); // MQTT DISCONNECT
        } catch (e) {}
      }
      try { this.ws.close(); } catch (e) {}
      this.ws = null;
    }
    this.transport = null;
    if (this.mode === 'online') {
      this.peers.clear();
      this.mode = 'solo';
      this.statusText = '单人模式';
      if (!silent) UI.toast('已退出联机房间', 1800);
      if (UI.updateCoopBadge) UI.updateCoopBadge();
      if (UI.refreshCoopModal) UI.refreshCoopModal();
    }
  },

  send(obj) {
    if (!this.ws || this.ws.readyState !== 1) return;
    try {
      const json = JSON.stringify(obj);
      if (this.transport === 'cloud') {
        this.ws.send(this._mqttPublishPkt(this._topic, json));
      } else {
        this.ws.send(json);
      }
    } catch (e) {}
  },

  onPacket(msg) {
    if (!msg) return;
    if (msg.type === 'welcome') {
      if (UI.refreshCoopModal) UI.refreshCoopModal();
      return;
    }
    if (msg.id === this.myId) return;
    if (msg.type === 'hello' || msg.type === 'state') {
      let peer = this.peers.get(msg.id);
      if (!peer) {
        peer = {
          id: msg.id, isBot: false, name: msg.name || '小伙伴',
          appearance: msg.appearance || Art.defaultAppearance(),
          sprites: Art.buildCharacter(msg.appearance || Art.defaultAppearance()),
          scene: msg.scene || 'outdoor', x: msg.x || 464, y: msg.y || 280,
          tx: msg.x || 464, ty: msg.y || 280, dir: msg.dir || 'down',
          moving: false, anim: 0, sit: msg.sit || null, blink: 2,
          chatText: '', chatT: 0, emote: null, emoteT: 0,
        };
        this.peers.set(msg.id, peer);
        UI.toast(`💕 ${peer.name} 加入了房间！`, 2600);
        // 回发自己的完整造型与位置（无论对方发的是 hello 还是 state，确保双向握手！）
        this.send({
          type: 'hello', id: this.myId, name: Save.data.name || '小伙伴',
          appearance: Save.data.appearance || Art.defaultAppearance(),
          scene: Game.map.name, x: Game.player.x, y: Game.player.y, dir: Game.player.dir, sit: Game.player.sit || null,
        });
        // 后进房同步：若这边正在看电视或放唱片，延迟 400ms 自动把当前播放内容同步给刚进来的 TA！
        setTimeout(() => this.syncCurrentMediaToRoom(), 400);
        if (UI.refreshCoopModal) UI.refreshCoopModal();
      }
      if (msg.name) peer.name = msg.name;
      if (msg.appearance && JSON.stringify(msg.appearance) !== JSON.stringify(peer.appearance)) {
        peer.appearance = msg.appearance;
        peer.sprites = Art.buildCharacter(msg.appearance);
      }
      if (msg.scene && msg.scene !== peer.scene) {
        peer.scene = msg.scene; peer.x = msg.x; peer.y = msg.y;
      }
      if (msg.x !== undefined) { peer.tx = msg.x; peer.ty = msg.y; }
      if (msg.dir) peer.dir = msg.dir;
      peer.moving = !!msg.moving;
      peer.sit = msg.sit || null;
      peer.lastSeen = performance.now();
    } else if (msg.type === 'leave') {
      const peer = this.peers.get(msg.id);
      if (peer) UI.toast(`${peer.name} 离开了房间`, 2000);
      this.peers.delete(msg.id);
      if (UI.refreshCoopModal) UI.refreshCoopModal();
    } else if (msg.type === 'chat') {
      this.peerSay(msg.id, msg.text || '', msg.emote || null);
      SFX.play('ui');
    } else if (msg.type === 'emote') {
      this.peerSay(msg.id, '', msg.emote || 'heart');
      if ((msg.emote === 'hug' || msg.emote === 'flower' || msg.emote === 'nuzzle') && Game.triggerInteractAnim) {
        const peer = this.peers.get(msg.id);
        if (peer && Game.map && peer.scene === Game.map.name && Math.hypot(peer.x - Game.player.x, peer.y - Game.player.y) < 56) {
          Game.triggerInteractAnim(msg.emote, peer);
        }
      }
      SFX.play('chime');
    } else if (msg.type === 'lights') {
      Save.data.roomState.lightsOn = !!msg.on;
      if (Closeup.kind === 'tv') Closeup.updateTVLightBtn();
    } else if (msg.type === 'tv_sync') {
      if (typeof TV !== 'undefined' && TV.applyRemote) TV.applyRemote(msg);
    } else if (msg.type === 'music_sync') {
      if (typeof Music !== 'undefined' && Music.applyRemote) Music.applyRemote(msg);
    } else if (msg.type === 'music_req') {
      if (typeof Music !== 'undefined' && Music.handleRemoteReq) Music.handleRemoteReq(msg);
    } else if (msg.type === 'photo_cap') {
      if (typeof Photos !== 'undefined' && Photos.applyRemoteCaption) Photos.applyRemoteCaption(msg);
    } else if (msg.type === 'media_chunk') {
      this._onMediaChunk(msg);
    } else if (msg.type === 'tv' && msg.url) {
      if (typeof TV !== 'undefined' && TV.applyRemote) TV.applyRemote({ action: 'play', url: msg.url, title: msg.title, name: msg.name });
    }
  },

  // ---------- 情侣同看电视 / 同听唱片 / 共享照片墙同步工具 ----------
  syncCurrentMediaToRoom() {
    if (this.mode !== 'online') return;
    if (typeof TV !== 'undefined' && TV.playing && TV.current && !TV.current.local && TV.current.url) {
      const t = (TV.el && TV.el.tagName === 'VIDEO') ? (TV.el.currentTime || 0) : 0;
      this.send({
        type: 'tv_sync', id: this.myId, name: Save.data.name || '小伙伴',
        action: 'play', url: TV.current.url, title: TV.current.title || '视频',
        t, paused: TV.paused, ts: Date.now(), silentJoin: true,
      });
    }
    if (typeof Music !== 'undefined' && Music.playing && Music.current) {
      Music.broadcastState('play', true);
    }
  },

  async sendBlobChunked(kind, key, name, mime, blob, extra = {}) {
    if (this.mode !== 'online' || !blob) return false;
    const maxBytes = kind === 'song' ? 12 * 1024 * 1024 : 3 * 1024 * 1024;
    if (blob.size > maxBytes) return false;
    const ab = await blob.arrayBuffer();
    const bytes = new Uint8Array(ab);
    // 转为 Base64 并按 18KB 分片温柔节流发送，兼容公共 WSS 中继与自建 WS 服务器
    let bin = '';
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    }
    const b64 = btoa(bin);
    const chunkSize = 18000;
    const total = Math.max(1, Math.ceil(b64.length / chunkSize));
    for (let idx = 0; idx < total; idx++) {
      if (this.mode !== 'online' || !this.ws || this.ws.readyState !== 1) return false;
      this.send({
        type: 'media_chunk', id: this.myId, fromName: Save.data.name || '小伙伴',
        kind, key, name, mime: mime || blob.type || 'application/octet-stream',
        idx, total, data: b64.slice(idx * chunkSize, (idx + 1) * chunkSize),
        extra: idx === 0 ? extra : undefined,
      });
      if (total > 1) await new Promise(r => setTimeout(r, this.transport === 'cloud' ? 45 : 15));
    }
    return true;
  },

  async _onMediaChunk(msg) {
    if (!msg || !msg.key || typeof msg.idx !== 'number' || !msg.total) return;
    let slot = this._rxChunks[msg.key];
    if (!slot) {
      slot = {
        kind: msg.kind, key: msg.key, name: msg.name, mime: msg.mime,
        total: msg.total, parts: new Array(msg.total), got: 0,
        fromName: msg.fromName || '小伙伴', extra: msg.extra || {},
        lastPct: 0, ts: Date.now(),
      };
      this._rxChunks[msg.key] = slot;
    }
    if (msg.extra) Object.assign(slot.extra, msg.extra);
    if (!slot.parts[msg.idx]) {
      slot.parts[msg.idx] = msg.data;
      slot.got++;
      slot.ts = Date.now();
    }
    const pct = Math.floor((slot.got / slot.total) * 100);
    if (slot.total >= 6 && pct - slot.lastPct >= 34 && pct < 100) {
      slot.lastPct = pct;
      UI.toast(`♪ 正在同步接收 ${slot.fromName} 的${slot.kind === 'song' ? '歌曲' : '照片'}「${slot.name}」(${pct}%)…`, 1600);
    }
    if (slot.got < slot.total) return;
    delete this._rxChunks[msg.key];
    try {
      const b64 = slot.parts.join('');
      const bin = atob(b64);
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const blob = new Blob([u8], { type: slot.mime });
      if (slot.kind === 'song' && typeof Music !== 'undefined' && Music.onRemoteBlob) {
        await Music.onRemoteBlob(slot.key, slot.name, slot.mime, blob, slot.fromName, slot.extra);
      } else if (slot.kind === 'photo' && typeof Photos !== 'undefined' && Photos.onRemoteBlob) {
        await Photos.onRemoteBlob(slot.key, slot.name, blob, slot.fromName, slot.extra);
      }
    } catch (e) {
      console.warn('media_chunk decode failed', e);
    }
  },

  // ---------- 聊天气泡 & 情侣互动表情 ----------
  say(text, emote = null) {
    const clean = (text || '').trim().slice(0, 48);
    if (clean) { this.myBubble.text = clean; this.myBubble.t = 5.2; }
    if (emote) { this.myBubble.emote = emote; this.myBubble.emoteT = 3.0; }
    const isCiallo = /ciallo/i.test(clean);
    const isAffection = emote === 'heart' || emote === 'hug' || emote === 'flower' || /抱|贴|想你|爱你|♥/.test(clean);
    if (isCiallo) {
      for (let k = 0; k < 7; k++) Game.spawn('sparkle', Game.player.x + (Math.random() - 0.5) * 22, Game.player.y - 22 - Math.random() * 8, { color: k % 2 ? '#ffe478' : '#ff9ec4' });
      SFX.play('chime');
    } else if (isAffection) {
      for (let k = 0; k < 5; k++) Game.spawn('heart', Game.player.x + (Math.random() - 0.5) * 18, Game.player.y - 24);
      SFX.play('chime');
    } else if (clean) {
      SFX.play('ui');
    }
    if (this.mode === 'online') {
      this.send({ type: clean ? 'chat' : 'emote', id: this.myId, text: clean, emote });
    } else if (this.mode === 'companion') {
      // 伴侣小人暖心回应！
      setTimeout(() => this.companionReply(clean, emote), 620 + Math.random() * 420);
    }
  },

  peerSay(id, text, emote) {
    const peer = this.peers.get(id);
    if (!peer) return;
    if (text) { peer.chatText = text; peer.chatT = 5.4; }
    if (emote) { peer.emote = emote; peer.emoteT = 3.0; }
    if (Game.map && peer.scene === Game.map.name) {
      if (/ciallo/i.test(text || '')) {
        for (let k = 0; k < 7; k++) Game.spawn('sparkle', peer.x + (Math.random() - 0.5) * 22, peer.y - 22 - Math.random() * 8, { color: k % 2 ? '#ffe478' : '#ff9ec4' });
      } else if (emote === 'heart' || emote === 'hug' || emote === 'flower') {
        for (let k = 0; k < 5; k++) Game.spawn('heart', peer.x + (Math.random() - 0.5) * 18, peer.y - 24);
      }
    }
  },

  companionReply(userText, userEmote) {
    const peer = this.peers.get('partner');
    if (!peer || this.mode !== 'companion') return;
    if (typeof Dialogues !== 'undefined' && Dialogues.partnerReply) {
      const res = Dialogues.partnerReply(userText, userEmote);
      if (res && res.reply) {
        this.peerSay('partner', res.reply, res.em || 'heart');
        return;
      }
    }
    const h = Game.hour();
    const txt = userText || '';
    let reply, em = 'heart';
    if (/ciallo/i.test(txt)) {
      reply = [
        'Ciallo～(∠・ω< )⌒★',
        'Ciallo～(∠・ω< )⌒★ 嘿嘿对上暗号啦！',
        'Ciallo～(∠・ω< )⌒☆ 今天也要一起贴贴哦~',
      ][Math.floor(Math.random() * 3)];
      em = 'sparkle';
    } else if (/晚安/.test(txt)) {
      reply = '晚安好梦呀 (๑˃ᴗ˂)ﻭ 梦里也要一起去看海 ♥';
    } else if (/想你/.test(txt)) {
      reply = '我也超级超级想你！(つ✧ω✧)つ 隔着屏幕也要紧紧抱住你 ♥';
    } else if (userEmote === 'hug' || /抱|贴|爱你/.test(txt)) {
      reply = [
        '紧紧抱住你！(つ✧ω✧)つ 不管隔多远我都一直在 ♥',
        '贴贴~ (⁄ ⁄•⁄ω⁄•⁄ ⁄) 今天也要开开心心呀 ♥',
        '嘿嘿，给你一个超级大大的拥抱 (｡♥‿♥｡)',
      ][Math.floor(Math.random() * 3)];
    } else if (userEmote === 'flower' || /花/.test(txt)) {
      reply = ['哇谢谢你的花！比浪漫花海还好看 🌸', '收下啦~ 我要一直插在小屋外面的花瓶里 ♥'][Math.floor(Math.random() * 2)];
    } else if (Game.mode === 'panorama' && Game.panoMode === 'oceanEast') {
      reply = ['东海的第一缕晨曦正从海面升起呢，早安呀 🌅', '和你一起等海上日出，一整天都会闪闪发光 ♥'][Math.floor(Math.random() * 2)];
    } else if (Game.mode === 'panorama' && Game.panoMode === 'oceanWest') {
      reply = ['西海的夕阳把海面染成橘粉色啦，真想把晚霞送给你 🌇', '和你并肩看落日沉进海里，世间温柔都在这里了 ♥'][Math.floor(Math.random() * 2)];
    } else if (Game.mode === 'panorama' && (Game.panoMode === 'oceanSouth' || Game.panoMode === 'ocean')) {
      reply = ['南面的海风好温柔，银河都倒映在海面上了 ♥', '听着海浪和你并肩坐着，下次现实里也要一起去看海！'][Math.floor(Math.random() * 2)];
    } else if (Game.mode === 'panorama' && Game.panoMode === 'flower') {
      reply = ['和你并肩在花海里荡秋千，风里全是玫瑰香 (｡♥‿♥｡)', '大风车转呀转，好想一直停在这一刻 ♥'][Math.floor(Math.random() * 2)];
    } else if (Game.map && Game.map.name === 'interior') {
      reply = Save.data.roomState.lightsOn === false
        ? '关掉灯看月光和电影，感觉整间小屋都好温柔 🌙'
        : '屋子里暖呼呼的，我们放首歌或者看部电影吧~';
    } else if (Game.player.y > 1200) {
      reply = ['海风吹得好舒服！东边看晨曦、西边看晚霞、正南看星海，我们去哪边坐呀？', '听，浪花声好温柔，去木栈桥尽头并肩坐一会儿吧~'][Math.floor(Math.random() * 2)];
    } else if (h >= 16.5 && h < 19.5) {
      reply = '晚霞出来了！快去西海栈桥面向西方看落日吧 🌇';
    } else if (h >= 4.8 && h < 7.5) {
      reply = '早安~ 去东边灯塔海岬看海上晨曦吧 🌅';
    } else {
      reply = [
        '嗯嗯！我在听着呢，随时都陪着你 (๑•̀ㅂ•́)و✧',
        '今天想去花海荡秋千，还是去南边海滩走走呀？',
        '有你在身边，云边小镇每天都是好天气 (*≧ω≦)',
      ][Math.floor(Math.random() * 3)];
    }
    this.peerSay('partner', reply, em);
  },

  interactPartner(targetPeer, kind = 'hug') {
    const peer = targetPeer || this.peers.get('partner') || [...this.peers.values()][0];
    if (!peer) return;
    if (Game.triggerInteractAnim) Game.triggerInteractAnim(kind, peer);
    else peer.dir = NPCSched.vecDir(Game.player.x - peer.x, Game.player.y - peer.y);
    this.say('', kind);
  },

  // 获取同坐全景的角色背影列表（单人=[自己]，双人/伴侣=[自己, TA]！）
  panoramaSitters(myBackSprite, panoKind) {
    const list = [myBackSprite];
    for (const peer of this.peers.values()) {
      if (!peer.sprites) continue;
      if (peer.isBot) {
        list.push(peer.sprites.up[0]);
        break;
      }
      // 在线联机：对方也在同一处观景或在附近即并肩同坐！
      if (peer.scene === 'outdoor' && (peer.sit === panoKind || Math.hypot(peer.x - Game.player.x, peer.y - Game.player.y) < 120)) {
        list.push(peer.sprites.up[0]);
        break;
      }
    }
    return list;
  },

  // ---------- 每帧更新伴侣跟随 & 联机插值 ----------
  update(dt) {
    if (this.myBubble.t > 0) this.myBubble.t = Math.max(0, this.myBubble.t - dt);
    if (this.myBubble.emoteT > 0) this.myBubble.emoteT = Math.max(0, this.myBubble.emoteT - dt);

    const p = Game.player, m = Game.map;
    if (!m) return;

    for (const peer of this.peers.values()) {
      peer.blink -= dt;
      if (peer.blink < -0.14) peer.blink = 2.2 + Math.random() * 3.2;
      if (peer.chatT > 0) peer.chatT = Math.max(0, peer.chatT - dt);
      if (peer.emoteT > 0) peer.emoteT = Math.max(0, peer.emoteT - dt);

      if (peer.isBot) {
        // 切换场景自动贴身跟随进入
        if (peer.scene !== m.name) {
          peer.scene = m.name;
          const offX = !World.isSolid(m, p.x - 16, p.y - 2) ? -16 : (!World.isSolid(m, p.x + 16, p.y - 2) ? 16 : 0);
          peer.x = p.x + offX; peer.y = p.y;
          peer.dir = p.dir; peer.sit = null; peer.moving = false;
        }
        // 玩家坐沙发 / 咖啡卡座 / 花房长椅 / 观景长椅 / 秋千时伴侣自动过来并肩/面对面坐下！
        if (p.sit === 'sofa' && m.name === 'interior') {
          peer.sit = 'sofa'; peer.x = 166; peer.y = 118; peer.dir = 'up'; peer.moving = false; peer.anim = 0;
          continue;
        } else if (p.sit === 'cafeL' && m.name === 'cafe') {
          peer.sit = 'cafeL'; peer.x = 90; peer.y = 136; peer.dir = 'left'; peer.moving = false; peer.anim = 0;
          continue;
        } else if (p.sit === 'cafeR' && m.name === 'cafe') {
          peer.sit = 'cafeR'; peer.x = 282; peer.y = 136; peer.dir = 'left'; peer.moving = false; peer.anim = 0;
          continue;
        } else if (p.sit === 'greenhouse' && m.name === 'greenhouse') {
          peer.sit = 'greenhouse'; peer.x = 169; peer.y = 175; peer.dir = 'up'; peer.moving = false; peer.anim = 0;
          continue;
        } else if (p.sit) {
          peer.sit = p.sit;
          if (p.sit === 'oceanSouth' || p.sit === 'ocean') {
            peer.x = (m.seaBench ? m.seaBench.x : p.x) - 7;
            peer.y = p.y; peer.dir = 'down';
          } else if (p.sit === 'oceanWest') {
            peer.x = p.x; peer.y = (m.westSeaBench ? m.westSeaBench.y : p.y) - 2; peer.dir = 'left';
          } else if (p.sit === 'oceanEast') {
            peer.x = p.x; peer.y = (m.eastSeaBench ? m.eastSeaBench.y : p.y) - 2; peer.dir = 'right';
          } else {
            peer.x = p.x - 14; peer.y = p.y; peer.dir = p.dir || 'up';
          }
          peer.moving = false; peer.anim = 0;
          continue;
        } else {
          peer.sit = null;
        }
        // 若正在进行物理拥抱/贴贴/送花动作，让动画接管伴侣站位！
        if (Game.interactAnim && Game.interactAnim.peer === peer) {
          peer.moving = false; peer.anim = 0;
          continue;
        }
        // 柔和跟随玩家（保持约 22px 舒适距离）
        const dx = p.x - peer.x, dy = p.y - peer.y, dist = Math.hypot(dx, dy);
        if (dist > 140) {
          // 太远时温和跟到身边
          peer.x = p.x - (dx / dist) * 24; peer.y = p.y - (dy / dist) * 24;
        } else if (dist > 24) {
          const sp = (dist > 56 ? 105 : 70) * dt;
          const mx = (dx / dist) * sp, my = (dy / dist) * sp;
          const canX = !Game.blocked(peer.x + mx, peer.y);
          const canY = !Game.blocked(peer.x, peer.y + my);
          if (canX) peer.x += mx;
          if (canY) peer.y += my;
          if (!canX && !canY) { peer.x += mx * 0.6; peer.y += my * 0.6; } // 穿过窄门不卡死
          peer.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
          peer.moving = true;
          peer.anim += dt * (dist > 56 ? 10 : 7.5);
        } else {
          peer.moving = false; peer.anim = 0;
        }
      } else {
        // 云中继离线超时清理（14 秒未收到心跳视作对方已断开）
        if (this.transport === 'cloud' && peer.lastSeen && performance.now() - peer.lastSeen > 14000) {
          UI.toast(`${peer.name} 暂时离开了房间`, 2200);
          this.peers.delete(peer.id);
          if (UI.refreshCoopModal) UI.refreshCoopModal();
          continue;
        }
        // 在线好友平滑插值
        const dx = peer.tx - peer.x, dy = peer.ty - peer.y;
        const d = Math.hypot(dx, dy);
        if (d > 90) { peer.x = peer.tx; peer.y = peer.ty; }
        else if (d > 0.6) {
          const k = 1 - Math.exp(-dt * 12);
          peer.x += dx * k; peer.y += dy * k;
          peer.anim += dt * 8.5;
        } else if (!peer.moving) {
          peer.anim = 0;
        }
      }
    }

    // 联机状态下广播自身坐标与动作（自建服 15Hz；云直连移动时 10Hz、静止时每 1.8s 保活心跳，丝滑省流量！）
    if (this.mode === 'online' && this.ws && this.ws.readyState === 1) {
      this.stateTimer += dt;
      this.idleHeartbeat += dt;
      const interval = this.transport === 'cloud' ? 0.1 : 0.066;
      if (this.stateTimer >= interval) {
        this.stateTimer = 0;
        const rx = Math.round(p.x * 10) / 10, ry = Math.round(p.y * 10) / 10;
        const sig = `${m.name}|${rx}|${ry}|${p.dir}|${p.moving ? 1 : 0}|${p.sit || ''}`;
        if (this.transport !== 'cloud' || sig !== this._lastSentSig || this.idleHeartbeat >= 1.8) {
          this._lastSentSig = sig;
          this.idleHeartbeat = 0;
          this.send({
            type: 'state', id: this.myId, name: Save.data.name || '小伙伴',
            scene: m.name, x: rx, y: ry,
            dir: p.dir, moving: !!p.moving, sit: p.sit || null,
          });
        }
      }
    }
  },

  // ---------- 绘制联机/伴侣角色（自适应 20x28 精致角色 + 抱抱/贴贴/送花物理演出！） ----------
  drawPeer(g, peer, t) {
    const S = peer.sprites;
    if (!S) return;
    let x = Math.round(peer.x), y = Math.round(peer.y);
    const dir = peer.dir || 'down';
    const anim = Game.interactAnim && Game.interactAnim.peer === peer ? Game.interactAnim : null;
    if (anim) {
      if (anim.kind === 'hug') {
        const sway = Math.round(Math.sin(anim.t * 7.5) * 1.1);
        x += sway;
      } else if (anim.kind === 'nuzzle') {
        y -= Math.round(Math.abs(Math.sin(anim.t * 9.0)) * 2.5);
      } else if (anim.kind === 'flower') {
        y -= Math.round(Math.abs(Math.sin(anim.t * 8.0)) * 2);
      }
    }
    if (peer.sit) {
      const sitSpr = (S[dir] || S.up)[0];
      const isHD = !!sitSpr.hd;
      const sw = sitSpr.width || (isHD ? 40 : 20), sh = sitSpr.height || (isHD ? 56 : 28);
      const cropSrcH = isHD ? sh - 8 : sh - 4;
      const dw = isHD ? sw / 2 : sw, dh = isHD ? cropSrcH / 2 : cropSrcH;
      g.drawImage(sitSpr, 0, 0, sw, cropSrcH, x - dw / 2, y - dh - 1, dw, dh);
    } else {
      const cyc = [0, 1, 0, 2];
      const f = peer.moving ? cyc[Math.floor(peer.anim) % 4] : 0;
      const img = (dir === 'down' && peer.blink < 0 ? S.downBlink : S[dir])[f];
      const isHD = !!img.hd;
      const dw = isHD ? img.width / 2 : (img.width || 20), dh = isHD ? img.height / 2 : (img.height || 28);
      const bob = peer.moving && f !== 0 ? -1 : 0;
      g.drawImage(img, x - dw / 2, y - dh + bob, dw, dh);
      // 害羞红晕加强（抱抱/贴贴/收花时双颊微红！）
      if (anim) {
        g.fillStyle = 'rgba(255,112,152,0.55)';
        g.fillRect(x - 4, y - dh + 11, 2, 1);
        g.fillRect(x + 2, y - dh + 11, 2, 1);
      }
    }
  },

  // ---------- 高清原生 DPI DOM 聊天气泡与名牌层（不受像素缩放和夜晚暗度影响！） ----------
  _domNodes: new Map(),
  hideDOMOverlay() {
    const box = $('world-bubbles');
    if (box) box.classList.add('hidden');
  },
  syncDOMOverlay() {
    const box = $('world-bubbles');
    if (!box) return;
    const inWorld = Game.mode === 'play' && Game.map;
    const inPano = Game.mode === 'panorama';
    if (!inWorld && !inPano) {
      box.classList.add('hidden');
      return;
    }
    box.classList.remove('hidden');

    const active = new Set();
    const promptEl = $('prompt');
    const promptVisible = inWorld && promptEl && !promptEl.classList.contains('hidden');
    const promptX = promptVisible ? parseFloat(promptEl.style.left) || 0 : -9999;
    const promptY = promptVisible ? parseFloat(promptEl.style.top) || 0 : -9999;

    const emoteGlyph = em => ({ heart: '♥', hug: '🫂 ♥', flower: '🌸', sparkle: '★' }[em] || '♥');

    const upsert = (key, cls, text, sx, sy) => {
      active.add(key);
      let el = this._domNodes.get(key);
      if (!el) {
        el = document.createElement('div');
        box.appendChild(el);
        this._domNodes.set(key, el);
      }
      if (el.className !== cls) el.className = cls;
      if (el.textContent !== text) el.textContent = text;
      const cx = Math.max(24, Math.min(window.innerWidth - 24, Math.round(sx)));
      const cy = Math.max(46, Math.min(window.innerHeight - 24, Math.round(sy)));
      el.style.left = cx + 'px';
      el.style.top = cy + 'px';
    };

    const avoidPrompt = (sx, sy) => {
      if (promptVisible && Math.abs(sx - promptX) < 110 && Math.abs(sy - promptY) < 42) {
        return Math.min(sy, promptY - 38);
      }
      return sy;
    };

    if (inWorld) {
      const m = Game.map;
      let myBubPos = null;
      // 玩家聊天气泡
      if (this.myBubble.t > 0 || this.myBubble.emoteT > 0) {
        const [wx, wy] = Game.worldToScreen(Game.player.x, Game.player.y - 31);
        const sx = wx * Game.PS, sy = avoidPrompt(sx, wy * Game.PS);
        const txt = this.myBubble.t > 0 ? this.myBubble.text : emoteGlyph(this.myBubble.emote);
        const cls = 'w-bubble mine' + (this.myBubble.t > 0 ? '' : ' em-only');
        upsert('me:bub', cls, txt, sx, sy);
        myBubPos = [sx, sy];
      }
      // 伴侣/联机好友名牌 & 气泡（双方同时说话时自动错开高度，绝不互相遮挡！）
      for (const peer of this.peers.values()) {
        if (peer.scene !== m.name) continue;
        const hasBub = peer.chatT > 0 || peer.emoteT > 0;
        const [wx, wy] = Game.worldToScreen(peer.x, peer.y - 29);
        const sx = wx * Game.PS, sy = wy * Game.PS;
        if (peer.name && !hasBub && !(promptVisible && Math.abs(sx - promptX) < 68 && Math.abs(sy - promptY) < 32)) {
          upsert('peer:name:' + peer.id, 'w-name', peer.name, sx, sy);
        }
        if (hasBub) {
          const [bx, by] = Game.worldToScreen(peer.x, peer.y - 32);
          const bsx = bx * Game.PS;
          let bsy = avoidPrompt(bsx, by * Game.PS);
          if (myBubPos && Math.abs(bsx - myBubPos[0]) < 190 && Math.abs(bsy - myBubPos[1]) < 52) {
            bsy = Math.min(bsy, myBubPos[1] - 50);
          }
          const txt = peer.chatT > 0 ? peer.chatText : emoteGlyph(peer.emote);
          const cls = 'w-bubble peer' + (peer.chatT > 0 ? '' : ' em-only');
          upsert('peer:bub:' + peer.id, cls, txt, bsx, bsy);
        }
      }
    } else if (inPano) {
      // 全景观景时并肩聊天：气泡温柔浮在双人背影上方！
      const peers = [...this.peers.values()];
      const duo = peers.length > 0;
      const baseY = window.innerHeight * (Game.panoMode === 'flower' ? 0.68 : 0.64);
      if (this.myBubble.t > 0 || this.myBubble.emoteT > 0) {
        const txt = this.myBubble.t > 0 ? this.myBubble.text : emoteGlyph(this.myBubble.emote);
        upsert('me:bub', 'w-bubble mine' + (this.myBubble.t > 0 ? '' : ' em-only'), txt, window.innerWidth * (duo ? 0.44 : 0.5), baseY);
      }
      if (duo) {
        const p0 = peers[0];
        if (p0.chatT > 0 || p0.emoteT > 0) {
          const txt = p0.chatT > 0 ? p0.chatText : emoteGlyph(p0.emote);
          upsert('peer:bub:' + p0.id, 'w-bubble peer' + (p0.chatT > 0 ? '' : ' em-only'), txt, window.innerWidth * 0.56, baseY - 6);
        }
      }
    }

    for (const [k, el] of this._domNodes.entries()) {
      if (!active.has(k)) { el.remove(); this._domNodes.delete(k); }
    }
  },
};
