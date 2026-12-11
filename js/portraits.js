'use strict';
// =====================================================
//  NPC 精美像素立绘（对话框半身像）& 特殊事件全身全景立绘（Event CG）引擎
//  - 日常对话 & 商店弹窗：弹出透明底高精像素半身像（assets/portraits/<id>_bust.png）
//  - 羁绊里程碑 / 特别事件：开启电影级全景立绘剧场（assets/portraits/<id>_cg.png）+ 多幕文字剧情 + 飘落光效
// =====================================================
const Portraits = {
  IDS: ['bunny', 'fox', 'bear', 'shiba', 'maid', 'witch', 'miko', 'ghost'],
  bustUrl: id => `assets/portraits/${id}_bust.png?v=3`,
  cgUrl:   id => `assets/portraits/${id}_cg.png?v=3`,
  _loaded: {},
  _activeEvent: null,

  init() {
    // 预加载全部半身像，确保打开对话框零闪屏
    for (const id of this.IDS) {
      const im = new Image();
      im.src = this.bustUrl(id);
      this._loaded[id] = im;
    }
    const skip = document.getElementById('ev-skip');
    if (skip) skip.onclick = e => { e.stopPropagation(); this.closeEvent(); };
    const stage = document.getElementById('event-cg');
    if (stage) stage.onclick = () => this.advanceEvent();
    window.addEventListener('keydown', e => {
      if (!this._activeEvent) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') { e.preventDefault(); e.stopPropagation(); this.closeEvent(); }
      else if (k === 'e' || k === ' ' || k === 'enter') { e.preventDefault(); e.stopPropagation(); this.advanceEvent(); }
    }, true);
  },

  isOpen() { return !!this._activeEvent; },

  // 自动从对话发言人名字中识别 NPC ID（即使调用方未显式传 npcId 也能精准匹配！）
  resolveNpcId(name, explicitId) {
    if (explicitId && this.IDS.includes(explicitId)) return explicitId;
    if (!name) return null;
    for (const id of this.IDS) {
      const meta = typeof NPCS !== 'undefined' && NPCS[id];
      if (meta && (name.includes(meta.name) || name.includes(meta.title))) return id;
    }
    return null;
  },

  // 在日常对话框左侧展示半身像（或无 NPC 时优雅收起）
  setDialogPortrait(npcId) {
    const dlg = document.getElementById('dialog');
    const wrap = document.getElementById('dlg-portrait-wrap');
    const img = document.getElementById('dlg-portrait');
    if (!dlg || !wrap || !img) return;
    if (npcId && this.IDS.includes(npcId)) {
      img.src = this.bustUrl(npcId);
      img.alt = (NPCS[npcId] && NPCS[npcId].name) || npcId;
      wrap.classList.remove('hidden');
      dlg.classList.add('has-portrait');
      // 重新触发轻盈弹出动画
      wrap.classList.remove('pop');
      void wrap.offsetWidth;
      wrap.classList.add('pop');
    } else {
      wrap.classList.add('hidden');
      dlg.classList.remove('has-portrait');
    }
  },

  // 在 NPC 商店/互动弹窗头部展示精致半身像
  setShopPortrait(npcId) {
    const img = document.getElementById('npc-portrait-img');
    const cvs = document.getElementById('npc-portrait');
    if (!img) return;
    if (npcId && this.IDS.includes(npcId)) {
      img.src = this.bustUrl(npcId);
      img.alt = (NPCS[npcId] && NPCS[npcId].name) || npcId;
      img.classList.remove('hidden');
      if (cvs) cvs.classList.add('hidden');
    } else {
      img.classList.add('hidden');
      if (cvs) cvs.classList.remove('hidden');
    }
  },

  // 开启【全身全景立绘】特别羁绊事件剧场！
  playSpecialEvent(npcId) {
    return new Promise(resolve => {
      const ev = typeof Dialogues !== 'undefined' && Dialogues.specialEvents && Dialogues.specialEvents[npcId];
      const meta = typeof NPCS !== 'undefined' && NPCS[npcId];
      if (!ev || !meta) { resolve(); return; }

      const overlay = document.getElementById('event-cg');
      const img = document.getElementById('ev-cg-img');
      const title = document.getElementById('ev-title');
      const badge = document.getElementById('ev-speaker');
      const fx = document.getElementById('ev-fx');
      if (!overlay || !img) { resolve(); return; }

      // 若半身像弹窗打开先暂存关闭，进入沉浸式全景 CG
      if (typeof UI !== 'undefined' && UI.isOpen('npc-modal')) UI.close('npc-modal');

      img.src = this.cgUrl(npcId);
      img.alt = ev.title;
      title.textContent = ev.title;
      badge.textContent = ev.badge || meta.name;
      overlay.dataset.mood = ev.sceneMood || 'meadow';

      // 生成契合剧情氛围的飘落花瓣 / 星芒 / 火星粒子
      if (fx) {
        fx.innerHTML = '';
        const glyphs = {
          meadow: ['🌸', '✿', '✦'], workshop: ['✦', '·', '✧'], forge: ['✦', '✧', '·'],
          ocean: ['✦', '·', '🫧'], beach: ['✦', '✿', '♥'], starry: ['✦', '★', '✧'], shrine: ['🌸', '❀', '✦'],
          moonlit: ['✦', '✧', '·', '🌙'],
        }[ev.sceneMood] || ['🌸', '✦'];
        for (let i = 0; i < 16; i++) {
          const sp = document.createElement('span');
          sp.className = 'ev-p';
          sp.textContent = glyphs[i % glyphs.length];
          sp.style.left = (4 + (i * 19) % 92) + '%';
          sp.style.animationDelay = (-(i * 0.65)).toFixed(2) + 's';
          sp.style.animationDuration = (5.5 + (i % 4) * 1.4).toFixed(2) + 's';
          sp.style.fontSize = (11 + (i % 3) * 4) + 'px';
          fx.appendChild(sp);
        }
      }

      this._activeEvent = {
        npcId, lines: ev.lines, idx: 0, tw: null, full: '', resolve,
      };
      overlay.classList.remove('hidden');
      if (typeof SFX !== 'undefined') SFX.play('chime');
      this._renderBeat();
    });
  },

  _renderBeat() {
    const st = this._activeEvent;
    if (!st) return;
    const textEl = document.getElementById('ev-text');
    const progEl = document.getElementById('ev-prog');
    const hintEl = document.getElementById('ev-hint');
    const line = st.lines[st.idx] || '';
    if (progEl) progEl.textContent = `${st.idx + 1} / ${st.lines.length}`;
    if (hintEl) hintEl.textContent = st.idx === st.lines.length - 1 ? '♥ 点击 / 按 E 结束回忆' : '▼ 点击 / 按 E 继续';
    clearInterval(st.tw);
    st.full = line;
    textEl.textContent = '';
    let i = 0;
    st.tw = setInterval(() => {
      i += 2;
      textEl.textContent = line.slice(0, i);
      if (i >= line.length) { clearInterval(st.tw); st.tw = null; }
    }, 22);
  },

  advanceEvent() {
    const st = this._activeEvent;
    if (!st) return;
    if (st.tw) {
      clearInterval(st.tw); st.tw = null;
      document.getElementById('ev-text').textContent = st.full;
      return;
    }
    st.idx++;
    if (st.idx >= st.lines.length) {
      this.closeEvent();
    } else {
      if (typeof SFX !== 'undefined') SFX.play('ui');
      this._renderBeat();
    }
  },

  closeEvent() {
    const st = this._activeEvent;
    if (!st) return;
    clearInterval(st.tw);
    const res = st.resolve;
    const npcId = st.npcId;
    this._activeEvent = null;
    const overlay = document.getElementById('event-cg');
    if (overlay) overlay.classList.add('hidden');
    // 记录已观赏过该角色的特别羁绊事件
    if (typeof Save !== 'undefined' && Save.data) {
      Save.data.seenEvents = Save.data.seenEvents || {};
      Save.data.seenEvents[npcId] = true;
      Save.write();
    }
    if (res) res();
  },
};
