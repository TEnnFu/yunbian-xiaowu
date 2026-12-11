'use strict';
// =====================================================
//  手机 / 平板触屏适配引擎（虚拟摇杆 + 智能互动键 + 手势翻照片/拖望远镜 + iOS 音频解锁）
//  - 支持真正双指多点触控：左手连续 360° 摇杆（推至外圈自动奔跑）+ 右手同时点互动/工具/聊天
//  - 桌面端默认自动隐藏，触屏设备自动开启，也可在「☰ 菜单」手动开关
// =====================================================
const TouchCtrl = {
  isTouchDevice: false,
  enabled: false,
  dx: 0,
  dy: 0,
  sprint: false,
  _joyId: null,
  _joyCx: 0,
  _joyCy: 0,
  _joyMaxR: 42,
  _lastTouchTs: 0,
  _holdTimer: null,
  _canvasTap: null,
  _teleDrag: null,
  _photoSwipe: null,
  _audioUnlocked: false,

  detectTouch() {
    return ('ontouchstart' in window)
      || (navigator.maxTouchPoints > 0)
      || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  },

  recentTouch() {
    return (performance.now() - this._lastTouchTs) < 650;
  },

  init() {
    this.isTouchDevice = this.detectTouch();
    const pref = Save && Save.data && Save.data.settings ? Save.data.settings.touchControls : undefined;
    this.enabled = pref !== undefined ? !!pref : this.isTouchDevice;
    this.applyBodyClass();
    this.bindAudioUnlock();
    this.bindJoystick();
    this.bindButtons();
    this.bindCanvasTap();
    this.bindCloseupGestures();
    window.addEventListener('orientationchange', () => setTimeout(() => {
      if (typeof Game !== 'undefined' && Game.resize) Game.resize();
      if (typeof Closeup !== 'undefined' && Closeup.kind) Closeup.layout();
    }, 180));
  },

  setEnabled(on) {
    this.enabled = !!on;
    if (Save && Save.data && Save.data.settings) {
      Save.data.settings.touchControls = this.enabled;
      Save.write();
    }
    this.resetJoy();
    this.applyBodyClass();
    this.syncUI();
  },

  applyBodyClass() {
    document.body.classList.toggle('touch-on', this.enabled);
    document.body.classList.toggle('is-touch', this.isTouchDevice);
  },

  resetJoy() {
    this._joyId = null;
    this.dx = 0;
    this.dy = 0;
    this.sprint = false;
    const knob = document.getElementById('joy-knob');
    const pad = document.getElementById('touch-joy');
    if (knob) knob.style.transform = 'translate3d(0, 0, 0)';
    if (pad) pad.classList.remove('active', 'sprint');
    if (this._holdTimer) { clearInterval(this._holdTimer); this._holdTimer = null; }
  },

  bindAudioUnlock() {
    const unlock = () => {
      this._lastTouchTs = performance.now();
      if (this._audioUnlocked) return;
      this._audioUnlocked = true;
      try { if (typeof SFX !== 'undefined' && SFX.ensure) SFX.ensure(); } catch (e) {}
      try { if (typeof BGM !== 'undefined' && BGM.ctx && BGM.ctx.state === 'suspended') BGM.ctx.resume(); } catch (e) {}
    };
    document.addEventListener('touchstart', unlock, { passive: true });
    document.addEventListener('touchend', unlock, { passive: true });
  },

  // ---------- 左下角 360° 虚拟摇杆（推至边缘自动奔跑） ----------
  bindJoystick() {
    const pad = document.getElementById('touch-joy');
    const knob = document.getElementById('joy-knob');
    if (!pad || !knob) return;

    const updateFromClient = (cx, cy) => {
      const r = this._joyMaxR;
      let vx = cx - this._joyCx;
      let vy = cy - this._joyCy;
      const dist = Math.hypot(vx, vy);
      if (dist > r) {
        vx = (vx / dist) * r;
        vy = (vy / dist) * r;
      }
      knob.style.transform = `translate3d(${Math.round(vx)}px, ${Math.round(vy)}px, 0)`;
      if (dist < 7) {
        this.dx = 0; this.dy = 0; this.sprint = false;
      } else {
        this.dx = vx / r;
        this.dy = vy / r;
        this.sprint = dist >= r * 0.78;
      }
      pad.classList.toggle('sprint', this.sprint);
    };

    pad.addEventListener('touchstart', e => {
      this._lastTouchTs = performance.now();
      if (this._joyId !== null) return;
      const t = e.changedTouches[0];
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = pad.getBoundingClientRect();
      this._joyId = t.identifier;
      this._joyCx = rect.left + rect.width / 2;
      this._joyCy = rect.top + rect.height / 2;
      this._joyMaxR = Math.max(28, rect.width * 0.36);
      pad.classList.add('active');
      updateFromClient(t.clientX, t.clientY);
    }, { passive: false });

    pad.addEventListener('touchmove', e => {
      this._lastTouchTs = performance.now();
      for (const t of e.changedTouches) {
        if (t.identifier === this._joyId) {
          e.preventDefault();
          e.stopPropagation();
          updateFromClient(t.clientX, t.clientY);
          break;
        }
      }
    }, { passive: false });

    const endJoy = e => {
      this._lastTouchTs = performance.now();
      for (const t of e.changedTouches) {
        if (t.identifier === this._joyId) {
          e.preventDefault();
          this.resetJoy();
          break;
        }
      }
    };
    pad.addEventListener('touchend', endJoy, { passive: false });
    pad.addEventListener('touchcancel', endJoy, { passive: false });
  },

  // ---------- 右下角智能互动键 / 工具键 / 聊天 / 开关灯 / 观景起身 ----------
  bindButtons() {
    const tap = (id, fn) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('touchstart', e => {
        this._lastTouchTs = performance.now();
        e.preventDefault();
        e.stopPropagation();
        el.classList.add('pressed');
        fn();
      }, { passive: false });
      const off = e => { e.preventDefault(); el.classList.remove('pressed'); };
      el.addEventListener('touchend', off, { passive: false });
      el.addEventListener('touchcancel', off, { passive: false });
      // 也兼容桌面勾选「触屏摇杆」后用鼠标点击测试！
      el.addEventListener('mousedown', e => {
        if (this.recentTouch()) return;
        e.preventDefault(); e.stopPropagation();
        fn();
      });
    };

    tap('tc-interact', () => {
      if (typeof Game === 'undefined') return;
      if (UI.dialogOpen()) { UI.advanceDialog(); return; }
      if (Game.mode === 'panorama') { Game.standFromPanorama(); return; }
      if (Game.mode !== 'play' || UI.blocking()) return;
      if (Game.player.fishing) { Game.useTool(); return; }
      Game.interact();
    });

    // 工具键支持单击 + 长按连用（砍树/挖矿/连续浇水翻土超顺手！）
    const useBtn = document.getElementById('tc-use');
    if (useBtn) {
      const fireUse = () => {
        if (typeof Game === 'undefined' || Game.mode !== 'play' || UI.blocking()) return;
        Game.useTool();
      };
      const startHold = e => {
        this._lastTouchTs = performance.now();
        e.preventDefault(); e.stopPropagation();
        useBtn.classList.add('pressed');
        fireUse();
        clearInterval(this._holdTimer);
        this._holdTimer = setInterval(() => {
          if (!Game || Game.mode !== 'play' || UI.blocking() || Game.player.fishing) {
            clearInterval(this._holdTimer); this._holdTimer = null; return;
          }
          fireUse();
        }, 380);
      };
      const stopHold = e => {
        e.preventDefault();
        useBtn.classList.remove('pressed');
        clearInterval(this._holdTimer); this._holdTimer = null;
      };
      useBtn.addEventListener('touchstart', startHold, { passive: false });
      useBtn.addEventListener('touchend', stopHold, { passive: false });
      useBtn.addEventListener('touchcancel', stopHold, { passive: false });
      useBtn.addEventListener('mousedown', e => { if (!this.recentTouch()) { e.preventDefault(); e.stopPropagation(); fireUse(); } });
    }

    tap('tc-chat', () => {
      if (typeof UI === 'undefined') return;
      const bar = document.getElementById('chat-bar');
      if (bar && !bar.classList.contains('hidden')) UI.closeChatBar();
      else UI.openChatBar();
    });

    tap('tc-light', () => {
      if (typeof Game !== 'undefined' && Game.map && Game.map.name === 'interior' && Game.mode === 'play' && !UI.blocking()) {
        Game.toggleRoomLights();
      }
    });

    tap('pano-chat-btn', () => {
      if (typeof UI !== 'undefined') UI.openChatBar();
    });
    tap('pano-stand-btn', () => {
      if (typeof Game !== 'undefined' && Game.mode === 'panorama') Game.standFromPanorama();
    });
  },

  // ---------- 直接轻点画面智能交互（转向目标 + 优先互动，否则使用工具） ----------
  bindCanvasTap() {
    const cv = document.getElementById('game');
    if (!cv) return;
    cv.addEventListener('touchstart', e => {
      this._lastTouchTs = performance.now();
      if (e.touches.length !== 1) { this._canvasTap = null; return; }
      const t = e.changedTouches[0];
      this._canvasTap = { id: t.identifier, x: t.clientX, y: t.clientY, ts: performance.now() };
    }, { passive: true });

    cv.addEventListener('touchend', e => {
      this._lastTouchTs = performance.now();
      if (!this._canvasTap) return;
      const t = [...e.changedTouches].find(x => x.identifier === this._canvasTap.id);
      const start = this._canvasTap;
      this._canvasTap = null;
      if (!t) return;
      if (Math.hypot(t.clientX - start.x, t.clientY - start.y) > 18 || performance.now() - start.ts > 420) return;

      if (typeof Game === 'undefined') return;
      if (Game.mode === 'title') return;
      if (Game.mode === 'panorama') {
        const bar = document.getElementById('chat-bar');
        if (bar && !bar.classList.contains('hidden')) { UI.closeChatBar(); return; }
        Game.standFromPanorama();
        return;
      }
      if (Game.mode !== 'play' || UI.blocking()) return;
      if (Game.player.fishing) { Game.useTool(); return; }
      if (Game.player.sit === 'sofa') { Game.interact(); return; }

      // 将屏幕点击换算为世界坐标，让角色面向点击方向后再智能判定互动或使用工具
      const rect = cv.getBoundingClientRect();
      const sx = (t.clientX - rect.left) / (Game.PS || 2);
      const sy = (t.clientY - rect.top) / (Game.PS || 2);
      const z = Game.zoom || 1;
      const wx = Game.camX + (sx - Game.W / 2) / z;
      const wy = Game.camY + (sy - Game.H / 2) / z;
      const dx = wx - Game.player.x, dy = wy - (Game.player.y - 8);
      if (Math.hypot(dx, dy) > 6) {
        Game.player.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      }
      const it = Game.findInteract();
      if (it || Game.catNear()) Game.interact();
      else Game.useTool();
    }, { passive: true });
  },

  // ---------- 特写手势：照片墙左右滑动翻页 + 天文台望远镜单指拖曳巡航星空 ----------
  bindCloseupGestures() {
    const cu = document.getElementById('closeup');
    if (!cu) return;
    cu.addEventListener('touchstart', e => {
      this._lastTouchTs = performance.now();
      if (typeof Closeup === 'undefined' || !Closeup.kind || e.touches.length !== 1) return;
      const t = e.changedTouches[0];
      if (Closeup.kind === 'telescope' && e.target && e.target.id === 'cu-canvas') {
        this._teleDrag = { id: t.identifier, lx: t.clientX, ly: t.clientY };
      } else if (Closeup.kind === 'photo' && (e.target.id === 'ph-img' || e.target.id === 'cu-canvas')) {
        this._photoSwipe = { id: t.identifier, sx: t.clientX, sy: t.clientY };
      }
    }, { passive: true });

    cu.addEventListener('touchmove', e => {
      if (!this._teleDrag || typeof Closeup === 'undefined' || Closeup.kind !== 'telescope' || !Closeup.tele) return;
      const t = [...e.changedTouches].find(x => x.identifier === this._teleDrag.id);
      if (!t) return;
      e.preventDefault();
      const ddx = (t.clientX - this._teleDrag.lx) * 0.55;
      const ddy = (t.clientY - this._teleDrag.ly) * 0.55;
      this._teleDrag.lx = t.clientX; this._teleDrag.ly = t.clientY;
      Closeup.tele.tx = U.clamp(Closeup.tele.tx - ddx, -170, 170);
      Closeup.tele.ty = U.clamp(Closeup.tele.ty - ddy, -95, 95);
    }, { passive: false });

    const endGesture = e => {
      if (this._teleDrag) {
        if ([...e.changedTouches].some(x => x.identifier === this._teleDrag.id)) this._teleDrag = null;
      }
      if (this._photoSwipe) {
        const t = [...e.changedTouches].find(x => x.identifier === this._photoSwipe.id);
        if (t) {
          const ddx = t.clientX - this._photoSwipe.sx;
          const ddy = t.clientY - this._photoSwipe.sy;
          this._photoSwipe = null;
          if (Math.abs(ddx) > 42 && Math.abs(ddx) > Math.abs(ddy) * 1.3 && typeof Closeup !== 'undefined' && Closeup.kind === 'photo') {
            Closeup.stepPhoto(ddx < 0 ? 1 : -1);
          }
        }
      }
    };
    cu.addEventListener('touchend', endGesture, { passive: true });
    cu.addEventListener('touchcancel', endGesture, { passive: true });
  },

  // ---------- 每帧动态同步触屏按键显隐与互动高亮文案 ----------
  syncUI() {
    const root = document.getElementById('touch-ui');
    if (!root) return;
    if (!this.enabled || typeof Game === 'undefined') {
      root.classList.add('hidden');
      return;
    }
    const blocking = typeof UI !== 'undefined' && UI.blocking();
    const inPlay = Game.mode === 'play' && !blocking;
    root.classList.toggle('hidden', !inPlay);
    if (!inPlay) {
      if (this._joyId !== null) this.resetJoy();
      return;
    }

    const intBtn = document.getElementById('tc-interact');
    const intLbl = document.getElementById('tc-int-lbl');
    const useBtn = document.getElementById('tc-use');
    const useLbl = document.getElementById('tc-use-lbl');
    const lightBtn = document.getElementById('tc-light');

    // 室内才显示一键开关灯按钮
    if (lightBtn) {
      const inRoom = Game.map && Game.map.name === 'interior';
      lightBtn.classList.toggle('hidden', !inRoom);
      if (inRoom) {
        const on = Save.data.roomState.lightsOn !== false;
        lightBtn.textContent = on ? '🌙' : '💡';
        lightBtn.title = on ? '关灯赏月' : '打开室内灯';
      }
    }

    // 互动键智能提示与脉冲高亮
    if (intBtn && intLbl) {
      const p = Game.player;
      let label = '互动', hasTarget = false;
      if (p.fishing) {
        label = p.fishing.phase === 'bite' ? '收杆!' : '等待';
        hasTarget = p.fishing.phase === 'bite';
      } else if (p.sit === 'sofa') {
        label = '看电视'; hasTarget = true;
      } else {
        const it = Game.findInteract();
        if (it) {
          hasTarget = true;
          const a = it.action;
          if (a === 'enterHouse' || a.startsWith('enter')) label = '进入';
          else if (a === 'exitHouse' || a.startsWith('exit')) label = '出门';
          else if (a === 'talkNPC') label = '对话';
          else if (a === 'madokaCameo') label = '少女';
          else if (a === 'hugPartner') label = '抱抱';
          else if (a === 'tv') label = '电视';
          else if (a === 'music') label = '唱片';
          else if (a === 'photo') label = '相框';
          else if (a === 'bed') label = '睡觉';
          else if (a === 'toggleLights') label = Save.data.roomState.lightsOn === false ? '开灯' : '关灯';
          else if (a.includes('Bench') || a === 'bench' || a === 'swing' || a === 'gazebo') label = '坐下';
          else if (a === 'telescope') label = '望远镜';
          else label = '互动';
        } else if (Game.catNear()) {
          label = '摸猫'; hasTarget = true;
        }
      }
      intLbl.textContent = label;
      intBtn.classList.toggle('has-target', hasTarget);
    }

    // 工具键跟随快捷栏工具/种子动态换名
    if (useBtn && useLbl) {
      const p = Game.player;
      if (p.fishing) {
        useLbl.textContent = p.fishing.phase === 'bite' ? '收杆!' : '取消';
        useBtn.classList.toggle('has-target', p.fishing.phase === 'bite');
      } else {
        const item = Game.hotbarItem();
        const names = { hoe: '锄地', can: '浇水', axe: '伐木', pickaxe: '挖矿', rod: '钓鱼', fertilizer: '施肥' };
        useLbl.textContent = names[item] || (item && item.startsWith('seed_') ? '播种' : '使用');
        useBtn.classList.remove('has-target');
      }
    }
  },
};
