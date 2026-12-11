'use strict';
// =====================================================
//  界面：HUD / 9格快捷栏 / 动物商店 / 装备升级 / 家具布置 / 地图 / 星愿台 / 背包 / 捏人
// =====================================================
const UI = {
  stack: [],
  isOpen(id) { return this.stack.includes(id); },
  init() {
    this.renderHotbar();
    $('btn-coop').onclick = () => UI.openCoopModal();
    if ($('btn-audio')) $('btn-audio').onclick = () => UI.openAudioModal();
    $('btn-vista').onclick = () => Game.cycleVista();
    $('btn-map').onclick = () => UI.toggleMap();
    $('btn-menu').onclick = () => UI.openMenu();
    $('btn-bag').onclick = () => UI.toggleBag();
    $('btn-help').onclick = () => UI.openHelp();
    // 观景时刻切换（晨曦 / 晚霞 / 星空 / 实时）
    document.querySelectorAll('#pano-times .pt-btn').forEach(b => {
      b.onclick = ev => {
        ev.stopPropagation();
        const raw = b.dataset.h;
        UI.setPanoTime(raw === '' ? null : Number(raw));
      };
    });
    // 双人同游 & 联机弹窗
    $('coop-toggle-bot').onclick = () => {
      if (Coop.mode === 'companion') Coop.disableCompanion();
      else Coop.enableCompanion(Save.data.partner);
      UI.refreshCoopModal();
    };
    $('coop-dress-bot').onclick = async () => {
      UI.close('coop-modal');
      Game.mode = 'creator';
      await UI.openCreator(false, true);
      if (Coop.mode === 'companion') Coop.refreshPartnerLook();
      else Coop.enableCompanion(Save.data.partner);
      Game.mode = 'play';
    };
    $('coop-open-chat').onclick = () => { UI.close('coop-modal'); UI.openChatBar(); };
    if ($('coop-cloud-connect')) $('coop-cloud-connect').onclick = () => {
      Coop.connectCloud($('coop-room').value);
      UI.refreshCoopModal();
    };
    if ($('coop-copy-link')) $('coop-copy-link').onclick = () => {
      const code = ($('coop-room').value || Coop.roomCode || 'LOVE520').trim();
      const share = /^https?:/i.test(location.protocol)
        ? `${location.origin}${location.pathname}?room=${encodeURIComponent(code)}`
        : `云边小屋异地联机房间口令：${code}（点右上角 💕 → 输入口令 → 一键异地联机）`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(share).then(() => UI.toast('📋 已复制邀请信息，快发给 TA 吧 ♥', 2400)).catch(() => UI.toast(share, 3800));
      } else {
        UI.toast(share, 3800);
      }
    };
    $('coop-connect').onclick = () => {
      Coop.connect($('coop-url').value, $('coop-room').value);
      UI.refreshCoopModal();
    };
    $('coop-disconnect').onclick = () => { Coop.disconnect(); UI.refreshCoopModal(); };
    // 快捷聊天气泡栏 & 预制颜文字一键发送
    $('chat-bar').addEventListener('mousedown', e => e.stopPropagation());
    $('chat-send').onclick = () => UI.submitChat();
    $('chat-input').addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter') UI.submitChat();
      if (e.key === 'Escape') UI.closeChatBar();
    });
    document.querySelectorAll('.chat-em').forEach(b => {
      b.onclick = () => {
        const em = b.dataset.em;
        const peer = Coop.peers.get('partner') || [...Coop.peers.values()][0];
        if (peer && Game.triggerInteractAnim && (em === 'hug' || em === 'flower' || em === 'heart')) {
          Game.triggerInteractAnim(em === 'heart' ? 'nuzzle' : em, peer);
        }
        Coop.say('', em);
        UI.closeChatBar();
      };
    });
    document.querySelectorAll('.kao-btn').forEach(b => {
      b.onclick = () => { Coop.say(b.dataset.kao); UI.closeChatBar(); };
    });
    $('hm-play').onclick = () => { if (!Music.list.length) return UI.toast('进屋找唱片机添加歌曲吧'); Music.toggle(); };
    $('hm-next').onclick = () => Music.next();
    $('ht-play').onclick = () => TV.togglePause();
    $('ht-stop').onclick = () => { TV.stop(); UI.toast('已关闭电视 📺', 1600); };
    $('ht-name').onclick = () => {
      if (Game.map && Game.map.name === 'interior' && Game.mode === 'play' && !UI.blocking()) {
        const tv = Game.map.interact.find(i => i.action === 'tv');
        Game.openCloseup('tv', tv ? tv.focus : { x: 176, y: 40 });
      }
    };
    $('title-start').onclick = () => UI.titleStart();
    document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => UI.closeTop());
    // 菜单 & 六通道音量控制台
    $('mn-resume').onclick = () => UI.closeTop();
    if ($('mn-audio')) $('mn-audio').onclick = () => { UI.closeTop(); UI.openAudioModal(); };
    $('mn-help').onclick = () => { UI.closeTop(); UI.openHelp(); };
    document.querySelectorAll('#audio-modal input[data-ch]').forEach(inp => {
      inp.oninput = e => {
        const ch = e.target.dataset.ch;
        const val = Number(e.target.value);
        if (typeof AudioMixer !== 'undefined') AudioMixer.set(ch, val);
        const lbl = $('mx-val-' + ch);
        if (lbl) lbl.textContent = Math.round(val * 100) + '%';
      };
    });
    if ($('mx-mute')) $('mx-mute').onclick = () => {
      if (typeof AudioMixer === 'undefined') return;
      const cur = AudioMixer.raw('master');
      if (cur > 0.01) { this._preMute = cur; AudioMixer.set('master', 0); }
      else AudioMixer.set('master', this._preMute || 0.85);
      UI.refreshAudioModal();
    };
    if ($('mx-reset')) $('mx-reset').onclick = () => {
      if (typeof AudioMixer === 'undefined') return;
      Save.data.settings.volumes = { ...AudioMixer.DEFAULTS };
      AudioMixer.applyAll(); Save.write();
      UI.refreshAudioModal();
      SFX.play('select');
    };
    if ($('mx-done')) $('mx-done').onclick = () => UI.close('audio-modal');
    $('mn-decor').onclick = () => { UI.closeTop(); UI.openDecor(); };
    if ($('mn-madoka')) $('mn-madoka').onclick = () => { UI.closeTop(); if (typeof MadokaEvent !== 'undefined') MadokaEvent.openArchiveModal(); };
    if ($('mk-arch-summon')) $('mk-arch-summon').onclick = () => { if (typeof MadokaEvent !== 'undefined') MadokaEvent.handleSummonClick(); };
    $('mn-lights').onclick = () => { UI.closeTop(); Game.toggleRoomLights(); };
    $('mn-look').onclick = async () => { UI.closeTop(); Game.mode = 'creator'; await UI.openCreator(false); Game.applyAppearance(); Game.mode = 'play'; Save.write(); };
    $('mn-sfx').onchange = e => { Save.data.settings.sfx = e.target.checked; Save.write(); };
    $('mn-amb').onchange = e => { Save.data.settings.ambient = e.target.checked; Save.write(); SFX.updateAmbient(); };
    if ($('mn-bgm')) $('mn-bgm').onchange = e => { Save.data.settings.bgm = e.target.checked; Save.write(); if (typeof BGM !== 'undefined') BGM.sync(); };
    if ($('mn-touch')) $('mn-touch').onchange = e => { if (typeof TouchCtrl !== 'undefined') TouchCtrl.setEnabled(e.target.checked); };
    $('mn-reset').onclick = async () => {
      if (!confirm('确定要清除存档、从第 1 天重新开始吗？\n（照片、歌曲和片单会保留）')) return;
      localStorage.removeItem(Save.key); location.reload();
    };
    // 星愿台
    $('wish-submit').onclick = () => UI.submitWish();
    $('wish-input').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') UI.submitWish(); if (e.key === 'Escape') e.target.blur(); });
  },

  // ---- 窗口栈 ----
  open(id) { const el = $(id); el.classList.remove('hidden'); if (!this.stack.includes(id)) this.stack.push(id); SFX.play('ui'); },
  close(id) {
    $(id).classList.add('hidden');
    this.stack = this.stack.filter(x => x !== id);
    if (id === 'npc-modal') Game.talkingNpc = null;
    if (id === 'dialog' && typeof Portraits !== 'undefined') Portraits.setDialogPortrait(null);
  },
  closeTop() {
    if (typeof MadokaEvent !== 'undefined' && MadokaEvent.isOpen()) { MadokaEvent.close(false); return true; }
    if (typeof Portraits !== 'undefined' && Portraits.isOpen()) { Portraits.closeEvent(); return true; }
    if ($('chat-bar') && !$('chat-bar').classList.contains('hidden')) { this.closeChatBar(); return true; }
    const id = this.stack[this.stack.length - 1];
    if (!id || id === 'creator') return false;
    if (id === 'dialog') { this.advanceDialog(); return true; }
    this.close(id);
    return true;
  },
  blocking() { return this.stack.length > 0 || (typeof Portraits !== 'undefined' && Portraits.isOpen()) || (typeof MadokaEvent !== 'undefined' && MadokaEvent.isOpen()); },
  paused() { return (typeof Portraits !== 'undefined' && Portraits.isOpen()) || (typeof MadokaEvent !== 'undefined' && MadokaEvent.isOpen()) || this.stack.some(id => ['menu', 'help', 'creator', 'npc-modal', 'map-modal', 'wish-modal', 'coop-modal', 'audio-modal', 'madoka-modal'].includes(id)); },
  dialogOpen() { return this.stack.includes('dialog'); },

  // ---- HUD ----
  updateHUD() {
    const d = Save.data;
    const S = Game.season();
    const m = Math.floor(d.minutes) % (24 * 60);
    const hh = Math.floor(m / 60), mm = Math.floor((m % 60) / 10) * 10;
    const wk = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'][(d.day - 1) % 7];
    $('hud-day').textContent = `${S.icon}${S.name} 第${Game.seasonDay()}天 · ${wk}`;
    const w = d.weather === 'rain' ? (S.id === 'winter' ? '❄' : '🌧') : d.weather === 'cloud' ? '⛅' : '☀';
    const h = d.minutes / 60;
    const period = h < 6 ? '凌晨' : h < 11 ? '上午' : h < 13 ? '中午' : h < 17 ? '下午' : h < 19.5 ? '傍晚' : h < 24 ? '晚上' : '深夜';
    $('hud-clock').textContent = `${w} ${period} ${U.pad2(hh)}:${U.pad2(mm)}`;
    $('hud-coins').textContent = `${d.coins} G`;
    const ang = (h % 12) / 12 * 360;
    $('hud-dial').style.setProperty('--a', ang + 'deg');
    $('hud-dial').classList.toggle('night', h >= 19 || h < 6);
  },

  // ---- 9格快捷栏（5工具 + 4快捷种子/肥料） ----
  renderHotbar() {
    const hb = $('hotbar');
    const items = Game.hotbarItems();
    hb.innerHTML = '';
    items.forEach((id, i) => {
      const s = document.createElement('div');
      s.className = 'slot' + (i === Save.data.slot ? ' on' : '');
      s.innerHTML = `<span class="num">${i + 1}</span>`;
      if (id) {
        const isTool = TOOLS.includes(id);
        const tier = isTool ? Game.toolTier(id) : 0;
        const icon = isTool ? Art.getToolIcon(id, tier) : Art.icons[id];
        if (icon) {
          const c = U.canvas(16, 16);
          c.ctx.drawImage(icon, 0, 0);
          if (!isTool && !(Save.data.bag[id] > 0)) c.style.opacity = '0.38';
          s.appendChild(c);
        }
        if (isTool && tier > 0) {
          const b = document.createElement('span');
          b.className = 'tier t' + tier;
          b.textContent = TIER_NAMES[tier][0];
          s.appendChild(b);
        } else if (!isTool) {
          const cnt = Save.data.bag[id] || 0;
          const b = document.createElement('span');
          b.className = 'qcnt' + (cnt === 0 ? ' zero' : '');
          b.textContent = cnt;
          s.appendChild(b);
        }
        const meta = ITEMS[id];
        s.title = meta ? (isTool ? `${TIER_NAMES[tier]}${meta.name} · ${TOOL_META[id].perks[tier]}` : `${meta.name} · ${meta.tip || ''}`) : id;
      }
      s.onclick = () => Game.selectSlot(i);
      hb.appendChild(s);
    });
    const cur = items[Save.data.slot];
    const nm = $('hotbar-name');
    if (cur && ITEMS[cur]) {
      const isTool = TOOLS.includes(cur);
      const tier = isTool ? Game.toolTier(cur) : 0;
      nm.textContent = isTool ? `${TIER_NAMES[tier]}${ITEMS[cur].name} · ${TOOL_META[cur].perks[tier]}` : `${ITEMS[cur].name} (余 ${Save.data.bag[cur] || 0}) · ${ITEMS[cur].tip || ''}`;
      nm.classList.remove('show'); void nm.offsetWidth; nm.classList.add('show');
    }
  },

  updateMusic() {
    const el = $('hud-music');
    const cur = Music.current;
    el.classList.toggle('hidden', !Music.list.length);
    $('hm-name').textContent = cur ? cur.name : '唱片机';
    $('hm-play').textContent = Music.playing ? '⏸' : '▶';
    el.classList.toggle('playing', Music.playing);
  },
  updateTV() {
    const el = $('hud-tv');
    if (!el || typeof TV === 'undefined') return;
    el.classList.toggle('hidden', !TV.playing);
    if (!TV.playing) return;
    $('ht-name').textContent = (TV.current && TV.current.title) || '电视播放中';
    const pb = $('ht-play');
    if (TV.kind === 'video') {
      pb.textContent = TV.paused ? '▶' : '⏸';
      pb.title = TV.paused ? '继续播放' : '暂停';
    } else {
      pb.textContent = '📺';
      pb.title = '打开电视画面';
    }
    el.classList.toggle('paused', TV.paused);
  },
  showPrompt(text, x, y) {
    const p = $('prompt');
    if (p.textContent !== text) p.innerHTML = text.replace(/^E /, '<kbd>E</kbd> ');
    p.style.left = x + 'px'; p.style.top = y + 'px';
    p.classList.remove('hidden');
  },
  hidePrompt() { $('prompt').classList.add('hidden'); },
  toast(text, ms = 2600, icon) {
    const box = $('toasts');
    const t = document.createElement('div');
    t.className = 'toast panel';
    if (icon) { const c = U.canvas(icon.width, icon.height); c.ctx.drawImage(icon, 0, 0); c.className = 'ticon'; t.appendChild(c); }
    const s = document.createElement('span'); s.textContent = text; t.appendChild(s);
    box.appendChild(t);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, ms);
  },

  // ---- 对话（自动展示精美 NPC 半身像立绘！） ----
  dialog(name, text, opts) {
    return new Promise(res => {
      const d = $('dialog');
      $('dlg-name').textContent = name || '';
      $('dlg-name').classList.toggle('hidden', !name);
      $('dlg-choices').innerHTML = '';
      $('dlg-hint').classList.remove('hidden');
      if (typeof Portraits !== 'undefined') {
        const nid = Portraits.resolveNpcId(name, opts && opts.npcId);
        Portraits.setDialogPortrait(nid);
      }
      this.typewrite(text);
      this._dlgRes = res;
      this.open('dialog');
      d.onclick = () => this.advanceDialog();
    });
  },
  typewrite(text) {
    const el = $('dlg-text');
    clearInterval(this._tw);
    el.textContent = '';
    let i = 0;
    this._twFull = text;
    this._tw = setInterval(() => { i += 2; el.textContent = text.slice(0, i); if (i >= text.length) { clearInterval(this._tw); this._tw = null; } }, 20);
  },
  advanceDialog() {
    if (this._choice) return;
    if (this._tw) { clearInterval(this._tw); this._tw = null; $('dlg-text').textContent = this._twFull; return; }
    this.close('dialog');
    const r = this._dlgRes; this._dlgRes = null;
    if (r) r();
  },
  choice(text, options) {
    return new Promise(res => {
      $('dlg-name').classList.add('hidden');
      if (typeof Portraits !== 'undefined') Portraits.setDialogPortrait(null);
      clearInterval(this._tw); this._tw = null;
      $('dlg-text').textContent = text;
      $('dlg-hint').classList.add('hidden');
      const box = $('dlg-choices');
      box.innerHTML = '';
      this._choice = true;
      $('dialog').onclick = null;
      const done = idx => {
        this._choice = false;
        window.removeEventListener('keydown', this._choiceKey, true);
        this.close('dialog');
        res(idx);
      };
      options.forEach((o, i) => {
        const b = document.createElement('button');
        b.className = 'btn' + (i ? ' alt' : '');
        b.textContent = o;
        b.onclick = ev => { ev.stopPropagation(); done(i); };
        box.appendChild(b);
      });
      this._dlgRes = () => done(options.length - 1);
      this.open('dialog');
      this._choiceKey = e => {
        if (!this._choice) return;
        if (e.key === 'Escape') { e.stopPropagation(); done(options.length - 1); }
        if (e.key === 'Enter' || e.key === 'e' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); done(0); }
      };
      window.addEventListener('keydown', this._choiceKey, true);
    });
  },

  heartsHTML(npcId) {
    const pts = (Save.data.npcHearts && Save.data.npcHearts[npcId]) || 0;
    const full = Math.floor(pts / 2);
    return '<span class="hearts">' + '♥'.repeat(full) + '<span class="emp">' + '♥'.repeat(5 - full) + '</span></span>';
  },

  // ---- 动物与魅力居民商店 / 升级 / 家具布置 / 占星祈愿 / 赠礼系统 / 羁绊特别剧情 ----
  _npcTabsFor(id) {
    const tabMap = {
      bunny: [['🌱 买种子 & 花种', 'buySeeds'], ['💰 出售收成', 'sellBag'], ['🎁 送礼物', 'gift'], ['📅 作息表', 'sched']],
      bear:  [['⚒ 升级装备', 'upgrade'], ['🪨 买材料', 'buyMats'], ['🎁 送礼物', 'gift'], ['📅 作息表', 'sched']],
      fox:   [['🛋 买家具', 'buyFurn'], ['🏠 布置小屋', 'decor'], ['🎁 送礼物', 'gift'], ['📅 作息表', 'sched']],
      shiba: [['🐟 收鱼 & 宝物', 'sellFish'], ['✨ 渔夫奇物', 'buyBait'], ['🎁 送礼物', 'gift'], ['📅 作息表', 'sched']],
      maid:  [['☕ 女仆特调甜品', 'buyMaid'], ['🎁 送礼物', 'gift'], ['📅 作息表', 'sched']],
      witch: [['🔮 魔药与星符', 'buyWitch'], ['✦ 免费恋爱占星', 'witchFortune'], ['🎁 送礼物', 'gift'], ['📅 作息表', 'sched']],
      miko:  [['🌸 樱缘御守', 'buyMiko'], ['🎋 免费摇恋爱签', 'mikoFortune'], ['🎁 送礼物', 'gift'], ['📅 作息表', 'sched']],
      ghost: [['🎁 送礼物', 'gift'], ['👻 幽夜珍物', 'buyGhost'], ['🌙 幽璃的占卜', 'ghostFortune'], ['📅 现身时间', 'sched']],
      decor: [['🏠 已拥有的家具', 'decor']],
    };
    return tabMap[id] || [];
  },

  openNPC(npcId, tabIdx = 0) {
    const npc = NPCS[npcId];
    if (!npc) return;
    this._npcId = npcId;
    if (typeof tabIdx === 'string') {
      const idx = this._npcTabsFor(npcId).findIndex(t => t[1] === tabIdx);
      this._npcTab = idx >= 0 ? idx : 0;
    } else {
      this._npcTab = tabIdx;
    }
    const p = $('npc-portrait'), pg = p.getContext('2d');
    p.width = 16; p.height = 22; pg.imageSmoothingEnabled = false;
    pg.clearRect(0, 0, 16, 22);
    if (Art.npcs[npcId]) pg.drawImage(Art.npcs[npcId].idle, 0, 0);
    if (typeof Portraits !== 'undefined') Portraits.setShopPortrait(npcId);
    $('npc-name').textContent = `${npc.name} · ${npc.title}`;
    $('npc-hearts').innerHTML = this.heartsHTML(npcId);
    const M = typeof NPCSched !== 'undefined' ? NPCSched.META[npcId] : null;
    $('npc-hours').textContent = M ? `营业 ${M.hoursText}` : '';
    $('npc-hours').classList.toggle('hidden', !M);
    $('npc-speech').textContent = (typeof Dialogues !== 'undefined' && Dialogues.npcChat) ? Dialogues.npcChat(npcId) : npc.greeting;
    $('npc-chat').onclick = async () => {
      SFX.play('ui');
      const line = (typeof Dialogues !== 'undefined' && Dialogues.npcChat)
        ? Dialogues.npcChat(npcId)
        : npc.chat[Math.floor(Math.random() * npc.chat.length)];
      this.close('npc-modal');
      await this.dialog(`${npc.name} · ${npc.title}`, line, { npcId });
    };
    const evBtn = $('npc-event');
    if (evBtn) {
      const hasEv = typeof Dialogues !== 'undefined' && Dialogues.specialEvents && Dialogues.specialEvents[npcId];
      evBtn.classList.toggle('hidden', !hasEv);
      const seen = Save.data.seenEvents && Save.data.seenEvents[npcId];
      evBtn.textContent = seen ? '✨ 重温全景立绘剧情' : '✨ 羁绊特别剧情 (CG)';
      evBtn.onclick = () => {
        if (typeof Portraits !== 'undefined') Portraits.playSpecialEvent(npcId);
      };
    }
    this.renderNPCTabs();
    this.open('npc-modal');
  },

  openDecor() {
    this._npcId = 'decor';
    this._npcTab = 0;
    const p = $('npc-portrait'), pg = p.getContext('2d');
    p.width = 16; p.height = 22; pg.imageSmoothingEnabled = false;
    pg.clearRect(0, 0, 16, 22);
    pg.drawImage(Art.npcs.fox.idle, 0, 0);
    if (typeof Portraits !== 'undefined') Portraits.setShopPortrait('fox');
    const evBtn = $('npc-event');
    if (evBtn) evBtn.classList.add('hidden');
    $('npc-name').textContent = '🏠 布置小屋';
    $('npc-hearts').innerHTML = '';
    $('npc-hours').classList.add('hidden');
    $('npc-speech').textContent = '可以随时把已经买好的家具摆进屋里或收起来哦~ 去找小狐狸绵绵能买到更多家具！';
    $('npc-chat').onclick = () => { $('npc-speech').textContent = '每件家具都为小屋挑好了最合适的位置，不少家具靠近按 E 还能互动呢！'; };
    this.renderNPCTabs();
    this.open('npc-modal');
  },

  renderNPCTabs() {
    const id = this._npcId;
    $('npc-coins').textContent = `${Save.data.coins} G`;
    $('npc-hearts').innerHTML = id !== 'decor' ? this.heartsHTML(id) : '';
    const tabs = this._npcTabsFor(id);
    const bar = $('npc-tabs');
    bar.innerHTML = '';
    tabs.forEach(([label, key], i) => {
      const b = document.createElement('button');
      b.className = 'btn ' + (i === this._npcTab ? '' : 'alt');
      b.textContent = label;
      b.onclick = () => { this._npcTab = i; this.renderNPCTabs(); SFX.play('select'); };
      bar.appendChild(b);
    });
    const body = $('npc-body');
    body.innerHTML = '';
    const view = tabs[this._npcTab]?.[1];
    if (view === 'buySeeds') this.viewBuySeeds(body);
    else if (view === 'sellBag') this.viewSell(body, false);
    else if (view === 'sellFish') this.viewSell(body, true);
    else if (view === 'upgrade') this.viewUpgrade(body);
    else if (view === 'buyMats') this.viewBuyResources(body, ['wood', 'hardwood', 'stone', 'copper_ore', 'iron_ore', 'gold_ore']);
    else if (view === 'buyBait') this.viewBuyResources(body, ['fertilizer', 'wood', 'stone']);
    else if (view === 'buyMaid') this.viewBuyResources(body, ['love_latte', 'berry_parfait']);
    else if (view === 'buyWitch') this.viewBuyResources(body, ['star_elixir', 'sun_charm', 'rain_charm']);
    else if (view === 'buyMiko') this.viewBuyResources(body, ['omikuji_charm', 'fertilizer']);
    else if (view === 'buyGhost') this.viewBuyResources(body, ['ghost_lantern', 'moonstone', 'star_elixir']);
    else if (view === 'witchFortune') this.viewFortune(body, 'witch');
    else if (view === 'mikoFortune') this.viewFortune(body, 'miko');
    else if (view === 'ghostFortune') this.viewFortune(body, 'ghost');
    else if (view === 'gift') this.viewGift(body, id);
    else if (view === 'buyFurn') this.viewBuyFurniture(body);
    else if (view === 'decor') this.viewDecor(body);
    else if (view === 'sched') this.viewSchedule(body, id);
  },

  viewFortune(body, who) {
    const isWitch = who === 'witch';
    const isGhost = who === 'ghost';
    const card = document.createElement('div');
    card.className = 'shop-row';
    card.style.flexDirection = 'column';
    card.style.alignItems = 'stretch';
    card.style.gap = '10px';
    const pool = isWitch ? [
      '✦ 星盘启示【双星交辉】：今夜你与心爱之人默契爆棚，在小屋关灯看电影会特别温馨 ♥',
      '✦ 星盘启示【银河顺风】：今天的幸运地是南边黄金沙滩与东海晨曦，适合去钓鱼吹风 🌊',
      '✦ 星盘启示【星露丰收】：星辉垂青你的农田，今天播下的鲜花种子将格外灿烂 🌸',
      '✦ 星盘启示【月影私语】：此刻远方正有一缕思念穿过云层朝你奔来，快去给 TA 发个贴贴吧 ♥',
    ] : isGhost ? [
      '👻 蓝灯轻晃【月下好运】：今晚的水面格外温柔，去星湖或海边垂钓时说不定能拉起发光的钓鱼宝箱呢 🏮',
      '👻 蓝灯轻晃【幽夜护佑】：虽然我很胆小，但我的冰蓝灯笼会悄悄帮你赶走一切烦恼，今夜一定做好梦 🌙',
      '👻 蓝灯轻晃【心灯相连】：刚从瞭望塔看见两道思念的微光在云层间相遇了……远方的 TA 一定也在想着你 ♥',
      '👻 蓝灯轻晃【萤火奇遇】：明天去南边沙滩走走吧，海浪好像正往岸边送来一只发光的漂流瓶哦 ✨',
    ] : [
      '🎋【大吉 · 樱缘永结】：红绳系紧了两颗跨越山海的心，下一次相见比想象中更近 🌸♥',
      '🎋【大吉 · 风调雨顺】：云边神木垂佑，今日种田钓鱼皆逢好运，金币也会滚滚而来 ✨',
      '🎋【中吉 · 朝暮相随】：把最甜的草莓与鲜花留给重要的人，温柔会双倍回到你身边 🍓',
      '🎋【上上签 · 佳期如梦】：不论四季如何流转，你们的小屋永远亮着最暖的那盏灯 ♥',
    ];
    const out = document.createElement('div');
    out.className = 'muted';
    out.style.padding = '8px 10px';
    out.style.background = '#fff9f2';
    out.style.borderRadius = '6px';
    out.style.border = '1px solid #e2cbb8';
    out.textContent = isWitch
      ? '芙蕾雅轻轻转起水晶球，星尘在玻璃里旋转……点击下方开启今日占星 ✦'
      : isGhost
      ? '幽璃害羞地捧起冰蓝小纸灯笼，灯火微微跳动……点击下方听听今晚的月夜微光占卜 👻'
      : '绯樱将朱红签筒递到你面前，风铃叮当轻响……点击下方摇一支恋爱祈愿签 🌸';
    const btn = document.createElement('button');
    btn.className = 'btn';
    btn.textContent = isWitch ? '🔮 请芙蕾雅为我占星（免费）' : isGhost ? '🏮 请幽璃摇晃冰蓝幽灯（免费）' : '🌸 摇一支樱缘御守签（免费）';
    btn.onclick = () => {
      SFX.play('chime');
      out.style.color = '#5b3348';
      out.textContent = pool[Math.floor(Math.random() * pool.length)];
      if (typeof Game !== 'undefined') Game.spawn(isGhost ? 'sparkle' : 'heart', Game.player.x, Game.player.y - 20, isGhost ? { color: '#9eeeff' } : {});
    };
    card.append(out, btn);
    body.appendChild(card);
  },

  // ---- NPC 喜恶礼物系统视图 & 赠礼演出 ----
  giftTierOf(npcId, itemId) {
    const pref = typeof NPC_GIFTS !== 'undefined' && NPC_GIFTS[npcId];
    if (!pref) return 'neutral';
    if (pref.love.includes(itemId)) return 'love';
    if (pref.like.includes(itemId)) return 'like';
    if (pref.dislike.includes(itemId)) return 'dislike';
    return 'neutral';
  },

  viewGift(body, npcId) {
    const meta = NPCS[npcId];
    const pref = typeof NPC_GIFTS !== 'undefined' ? NPC_GIFTS[npcId] : null;
    const giftedToday = Save.data.npcGiftedDay && Save.data.npcGiftedDay[npcId] === Save.data.day;
    const known = (Save.data.giftLog && Save.data.giftLog[npcId]) || [];

    const head = document.createElement('div');
    head.className = 'gift-head';
    const kLove = known.filter(k => this.giftTierOf(npcId, k) === 'love').map(k => ITEMS[k]?.name || k);
    const kLike = known.filter(k => this.giftTierOf(npcId, k) === 'like').map(k => ITEMS[k]?.name || k);
    const kDis  = known.filter(k => this.giftTierOf(npcId, k) === 'dislike').map(k => ITEMS[k]?.name || k);
    head.innerHTML = `
      <div class="gh-top"><b>🎁 给 ${U.esc(meta.name)} 送一份心意礼物</b><span class="tag ${giftedToday ? '' : 'hi'}">${giftedToday ? '今日已送礼 ✓' : '今日可送 1 次 ♥'}</span></div>
      <div class="gh-hint">${U.esc(pref ? pref.hint : '送出对方最爱的礼物可大幅提升好感度！')}</div>
      ${known.length ? `<div class="gh-known">
        ${kLove.length ? `<span class="tag love">♥ 最爱：${U.esc(kLove.join('、'))}</span>` : ''}
        ${kLike.length ? `<span class="tag hi">✿ 喜欢：${U.esc(kLike.join('、'))}</span>` : ''}
        ${kDis.length ? `<span class="tag dislike">💧 讨厌：${U.esc(kDis.join('、'))}</span>` : ''}
      </div>` : ''}
    `;
    body.appendChild(head);

    const bag = Save.data.bag;
    const ids = Object.keys(bag).filter(k => bag[k] > 0 && ITEMS[k] && !ITEMS[k].isTool && !ITEMS[k].isSeed && !ITEMS[k].keepsake);
    // 排序：已发现的最爱 > 宝物 > 鲜花/甜品 > 其余
    ids.sort((a, b) => {
      const sa = (known.includes(a) && this.giftTierOf(npcId, a) === 'love' ? 4 : 0) + (ITEMS[a].isTreasure ? 3 : ITEMS[a].flower ? 2 : ITEMS[a].usable ? 1 : 0);
      const sb = (known.includes(b) && this.giftTierOf(npcId, b) === 'love' ? 4 : 0) + (ITEMS[b].isTreasure ? 3 : ITEMS[b].flower ? 2 : ITEMS[b].usable ? 1 : 0);
      return sb - sa;
    });

    if (!ids.length) {
      body.insertAdjacentHTML('beforeend', '<div class="muted center" style="padding:14px">背包里还没有可送出的礼物呢~ 去种花、钓鱼开宝箱或买份甜品吧！</div>');
      return;
    }

    for (const k of ids) {
      const it = ITEMS[k];
      const cnt = bag[k];
      const isKnown = known.includes(k);
      const tier = isKnown ? this.giftTierOf(npcId, k) : null;
      const badge = tier === 'love' ? '<span class="tag love">♥ 最爱</span>'
        : tier === 'like' ? '<span class="tag hi">✿ 喜欢</span>'
        : tier === 'dislike' ? '<span class="tag dislike">💧 讨厌</span>'
        : (it.isTreasure ? '<span class="tag hi">✨ 宝箱珍宝</span>' : '');
      const row = document.createElement('div');
      row.className = 'shop-row';
      if (Art.icons[k]) row.appendChild(this.makeIconEl(Art.icons[k], 32));
      row.insertAdjacentHTML('beforeend', `<div class="info"><div class="tit">${U.esc(it.name)} ×${cnt} ${badge}</div><div class="sub">${U.esc(it.tip || (it.flower ? '浪漫鲜花' : it.isFish ? '新鲜水产' : '农场收获'))}</div></div>`);
      const act = document.createElement('div'); act.className = 'acts';
      const b = document.createElement('button');
      b.className = 'btn' + (giftedToday ? ' alt' : '');
      b.textContent = giftedToday ? '明日再送' : '送给 TA 🎁';
      b.disabled = giftedToday;
      b.onclick = () => this.giveGift(npcId, k);
      act.appendChild(b);
      row.appendChild(act);
      body.appendChild(row);
    }
  },

  async giveGift(npcId, itemId) {
    const d = Save.data;
    if ((d.bag[itemId] || 0) <= 0) return;
    if (d.npcGiftedDay[npcId] === d.day) {
      UI.toast('今天已经送过礼物啦，明天再来吧~', 1800);
      return;
    }
    const meta = NPCS[npcId];
    const pref = NPC_GIFTS[npcId];
    const tier = this.giftTierOf(npcId, itemId);
    d.bag[itemId]--;
    d.npcGiftedDay[npcId] = d.day;
    if (!d.giftLog[npcId]) d.giftLog[npcId] = [];
    if (!d.giftLog[npcId].includes(itemId)) d.giftLog[npcId].push(itemId);
    d.stats.gifts = (d.stats.gifts || 0) + 1;

    const delta = tier === 'love' ? 2 : tier === 'dislike' ? -1 : 1;
    const prev = d.npcHearts[npcId] || 0;
    const next = U.clamp(prev + delta, 0, 10);
    d.npcHearts[npcId] = next;
    Save.write();
    UI.renderHotbar();

    const pool = (pref && pref.react && pref.react[tier]) || ['谢谢你的礼物！'];
    const line = pool[Math.floor(Math.random() * pool.length)];
    const labelMap = {
      love: '♥♥ 最爱的礼物！好感度大幅提升！',
      like: '♥ 喜欢的礼物！好感度提升~',
      neutral: '收到礼物啦（好感度 +半心）',
      dislike: '💧 不太合胃口…（好感度略微下降）',
    };

    if (tier === 'love') {
      SFX.play('birthday');
      for (let k = 0; k < 14; k++) Game.spawn('heart', Game.player.x + (Math.random() - 0.5) * 44, Game.player.y - 16 - Math.random() * 20);
    } else if (tier === 'like') {
      SFX.play('chime');
      for (let k = 0; k < 8; k++) Game.spawn('sparkle', Game.player.x + (Math.random() - 0.5) * 32, Game.player.y - 16);
    } else {
      SFX.play('ui');
    }

    this.close('npc-modal');
    UI.toast(`送出【${ITEMS[itemId].name}】→ ${labelMap[tier]}`, 3000, Art.icons[itemId]);
    await this.dialog(`${meta.name} · 收到【${ITEMS[itemId].name}】`, line, { npcId });

    // 若送礼后刚好满 1 颗心且尚未看过该角色的全景特别剧情，立刻上演 Event CG！
    if (prev < 2 && next >= 2 && !(d.seenEvents && d.seenEvents[npcId]) && typeof Portraits !== 'undefined') {
      await Portraits.playSpecialEvent(npcId);
    }
    Game.talkingNpc = null;
  },

  // ---- 钓鱼宝箱精美像素特写弹窗 ----
  openChestCloseup(loot) {
    if (!loot) return;
    const img = $('chest-img');
    if (img) img.src = 'assets/portraits/chest_closeup.png?v=1';
    const list = $('chest-loot');
    if (list) {
      list.innerHTML = '';
      // 金币奖励卡
      const gCard = document.createElement('div');
      gCard.className = 'chest-item hi';
      if (Art.icons.coin) gCard.appendChild(this.makeIconEl(Art.icons.coin, 34));
      gCard.insertAdjacentHTML('beforeend', `<div class="ci-info"><div class="ci-nm">沉船金币 +${loot.gold} G</div><div class="ci-sub">已自动存入钱包 💰</div></div>`);
      list.appendChild(gCard);
      for (const entry of loot.items) {
        const it = ITEMS[entry.id];
        if (!it) continue;
        const card = document.createElement('div');
        card.className = 'chest-item' + (entry.highlight ? ' hi' : '');
        if (Art.icons[entry.id]) card.appendChild(this.makeIconEl(Art.icons[entry.id], 34));
        card.insertAdjacentHTML('beforeend', `<div class="ci-info"><div class="ci-nm">${U.esc(it.name)} ×${entry.qty}${entry.highlight ? ' <span class="tag love">✨ 珍宝</span>' : ''}</div><div class="ci-sub">${U.esc(it.tip || '可高价出售或作为心意礼物送给小镇女孩！')}</div></div>`);
        list.appendChild(card);
      }
    }
    SFX.play('birthday');
    const tb = $('toasts');
    if (tb) tb.innerHTML = '';
    this.open('chest-modal');
    const ok = $('chest-ok');
    if (ok) ok.onclick = () => { SFX.play('ui'); this.close('chest-modal'); };
  },

  viewSchedule(body, npcId) {
    if (typeof NPCSched === 'undefined') return;
    const s = NPCSched.summaryLines(npcId);
    const meta = NPCS[npcId];
    const ul = document.createElement('ul');
    ul.className = 'sched-list';
    for (const line of s.lines) {
      const li = document.createElement('li');
      li.textContent = '🕒 ' + line;
      ul.appendChild(li);
    }
    const tip = document.createElement('div');
    tip.className = 'muted small';
    tip.style.marginTop = '4px';
    tip.textContent = `小提示：在非营业时间偶遇${meta.name}也能按 E 聊天，每天第一次聊天都会增加好感度 ♥`;
    body.append(ul, tip);
  },

  makeIconEl(icon, size = 32) {
    const c = U.canvas(icon.width, icon.height);
    c.ctx.drawImage(icon, 0, 0);
    c.style.width = size + 'px'; c.style.height = size + 'px';
    c.className = 'sicon';
    return c;
  },

  viewBuySeeds(body) {
    const curS = Game.season().id;
    const keys = Object.keys(CROPS).sort((a, b) => {
      const ia = CROPS[a].seasons.includes(curS) ? 0 : 1;
      const ib = CROPS[b].seasons.includes(curS) ? 0 : 1;
      return ia - ib || (CROPS[a].flower - CROPS[b].flower);
    });
    for (const k of keys) {
      const C = CROPS[k], sid = 'seed_' + k;
      const inSeason = C.seasons.includes(curS);
      const sNames = C.seasons.map(s => SEASONS.find(x => x.id === s)?.name).join('/');
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.appendChild(this.makeIconEl(Art.icons[sid], 34));
      row.insertAdjacentHTML('beforeend', `<div class="info"><div class="tit">${C.name}种子 ${inSeason ? '<span class="tag hi">当季推荐</span>' : ''}<span class="tag">${C.flower ? '鲜花' : '作物'} · ${sNames}</span></div><div class="sub">${C.days}天成熟${C.regrow ? ' · 可多次收获' : ''} · 成品约 ${C.sellPrice}G · 现有 ${Save.data.bag[sid] || 0}</div></div>`);
      const act = document.createElement('div'); act.className = 'acts';
      for (const q of [1, 5]) {
        const b = document.createElement('button');
        b.className = 'btn ' + (q === 1 ? '' : 'alt');
        b.textContent = `买×${q} (${C.seedPrice * q}G)`;
        b.onclick = () => this.buyItem(sid, C.seedPrice, q, true);
        act.appendChild(b);
      }
      row.appendChild(act);
      body.appendChild(row);
    }
  },

  buyItem(id, unitPrice, qty, autoEquip = false) {
    const total = unitPrice * qty;
    if (Save.data.coins < total) { UI.toast('金币不太够呀，去卖些收成或鱼吧~'); return; }
    Save.data.coins -= total;
    Save.data.bag[id] = (Save.data.bag[id] || 0) + qty;
    if (autoEquip && (ITEMS[id]?.isSeed || ITEMS[id]?.usable)) {
      const qs = Save.data.quickSlots;
      if (!qs.includes(id)) {
        const idx = qs.findIndex(k => !k || !(Save.data.bag[k] > 0));
        if (idx >= 0) qs[idx] = id;
      }
    }
    SFX.play('coin');
    Save.write();
    UI.updateHUD(); UI.renderHotbar(); this.renderNPCTabs();
    UI.toast(`买下了 ${ITEMS[id].name} ×${qty}！`, 1700, Art.icons[id]);
  },

  sellPriceOf(id, fishBonus) {
    const it = ITEMS[id];
    if (!it || !it.sellPrice) return 0;
    let p = it.sellPrice;
    if (it.seasons && it.seasons.includes(Game.season().id)) p = Math.round(p * 1.3);
    if (fishBonus && (it.isFish || it.isTreasure)) p = Math.round(p * 1.25);
    return p;
  },

  viewSell(body, fishOnly) {
    const bag = Save.data.bag;
    const ids = Object.keys(bag).filter(k => bag[k] > 0 && ITEMS[k]?.sellPrice && (!fishOnly || ITEMS[k].isFish || ITEMS[k].isTreasure));
    if (!ids.length) {
      body.innerHTML = `<div class="muted center">${fishOnly ? '背包里还没有鱼或钓鱼宝箱珍宝哦，去河边、星海或秘洞甩几杆吧！' : '背包里还没有可出售的作物、鲜花或矿石哦~'}</div>`;
      return;
    }
    const allTotal = ids.reduce((s, k) => s + this.sellPriceOf(k, fishOnly) * bag[k], 0);
    const top = document.createElement('div');
    top.className = 'sell-all';
    top.innerHTML = `<span>${fishOnly ? '🐶 阿柴给所有鱼获与宝箱珍宝额外 +25% 收购价！' : '🌸 当季作物与鲜花享 +30% 收购加成！'}</span>`;
    const bAll = document.createElement('button');
    bAll.className = 'btn';
    bAll.textContent = `全部出售 (+${allTotal}G)`;
    bAll.onclick = () => {
      for (const k of ids) { Save.data.coins += this.sellPriceOf(k, fishOnly) * bag[k]; bag[k] = 0; }
      SFX.play('coin'); Save.write(); UI.updateHUD(); this.renderNPCTabs();
      UI.toast(`全部售出，赚了 ${allTotal} G！`);
    };
    top.appendChild(bAll);
    body.appendChild(top);
    for (const k of ids) {
      const cnt = bag[k], unit = this.sellPriceOf(k, fishOnly);
      const bonus = (ITEMS[k].seasons?.includes(Game.season().id)) || (fishOnly && ITEMS[k].isFish);
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.appendChild(this.makeIconEl(Art.icons[k], 32));
      row.insertAdjacentHTML('beforeend', `<div class="info"><div class="tit">${ITEMS[k].name} ×${cnt} ${bonus ? '<span class="tag hi">加成价</span>' : ''}</div><div class="sub">单价 ${unit} G</div></div>`);
      const act = document.createElement('div'); act.className = 'acts';
      const b1 = document.createElement('button'); b1.className = 'btn alt'; b1.textContent = `卖×1 (+${unit}G)`;
      b1.onclick = () => { bag[k]--; Save.data.coins += unit; SFX.play('coin'); Save.write(); UI.updateHUD(); this.renderNPCTabs(); };
      const ba = document.createElement('button'); ba.className = 'btn'; ba.textContent = `全卖 (+${unit * cnt}G)`;
      ba.onclick = () => { bag[k] = 0; Save.data.coins += unit * cnt; SFX.play('coin'); Save.write(); UI.updateHUD(); this.renderNPCTabs(); };
      act.append(b1, ba);
      row.appendChild(act);
      body.appendChild(row);
    }
  },

  viewUpgrade(body) {
    for (const tid of TOOLS) {
      const cur = Game.toolTier(tid);
      const next = TOOL_UPGRADES[cur + 1];
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.appendChild(this.makeIconEl(Art.getToolIcon(tid, next ? cur + 1 : cur), 34));
      if (!next) {
        row.insertAdjacentHTML('beforeend', `<div class="info"><div class="tit">${TIER_NAMES[cur]}${TOOL_META[tid].name} <span class="tag hi">已满级 ★</span></div><div class="sub">${TOOL_META[tid].perks[cur]}</div></div>`);
        body.appendChild(row);
        continue;
      }
      const matStrs = Object.entries(next.mats).map(([m, req]) => {
        const have = Save.data.bag[m] || 0;
        return `<span class="${have >= req ? 'ok' : 'lack'}">${ITEMS[m].name} ${have}/${req}</span>`;
      }).join(' · ');
      const can = Save.data.coins >= next.cost && Object.entries(next.mats).every(([m, req]) => (Save.data.bag[m] || 0) >= req);
      row.insertAdjacentHTML('beforeend', `<div class="info"><div class="tit">${TIER_NAMES[cur]}${TOOL_META[tid].name} → <b>${next.name}${TOOL_META[tid].name}</b></div><div class="sub">效果：${TOOL_META[tid].perks[cur + 1]}<br>材料：${matStrs}</div></div>`);
      const act = document.createElement('div'); act.className = 'acts';
      const b = document.createElement('button');
      b.className = 'btn' + (can ? '' : ' alt');
      b.textContent = `升级 (${next.cost}G)`;
      b.onclick = () => {
        if (!can) { UI.toast('金币或矿石材料还差一点点哦~'); return; }
        Save.data.coins -= next.cost;
        for (const [m, req] of Object.entries(next.mats)) Save.data.bag[m] -= req;
        Save.data.tools[tid] = cur + 1;
        SFX.play('upgrade'); Save.write();
        UI.updateHUD(); UI.renderHotbar(); this.renderNPCTabs();
        UI.toast(`✨ 锻造成功！获得了【${next.name}${TOOL_META[tid].name}】！`, 3000, Art.getToolIcon(tid, cur + 1));
      };
      act.appendChild(b); row.appendChild(act); body.appendChild(row);
    }
  },

  viewBuyResources(body, keys) {
    for (const k of keys) {
      const R = RESOURCES[k];
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.appendChild(this.makeIconEl(Art.icons[k], 32));
      row.insertAdjacentHTML('beforeend', `<div class="info"><div class="tit">${R.name} <span class="tag">现有 ${Save.data.bag[k] || 0}</span></div><div class="sub">${R.tip}</div></div>`);
      const act = document.createElement('div'); act.className = 'acts';
      const b1 = document.createElement('button'); b1.className = 'btn'; b1.textContent = `买×1 (${R.buyPrice}G)`;
      b1.onclick = () => this.buyItem(k, R.buyPrice, 1, !!R.usable);
      const b5 = document.createElement('button'); b5.className = 'btn alt'; b5.textContent = `买×5 (${R.buyPrice * 5}G)`;
      b5.onclick = () => this.buyItem(k, R.buyPrice, 5, !!R.usable);
      act.append(b1, b5); row.appendChild(act); body.appendChild(row);
    }
  },

  viewBuyFurniture(body) {
    const owned = Save.data.ownedFurniture;
    for (const F of FURNITURE_SHOP) {
      const has = owned.includes(F.id);
      const row = document.createElement('div');
      row.className = 'shop-row';
      if (Interior.art[F.id]) row.appendChild(this.makeIconEl(Interior.art[F.id], 38));
      row.insertAdjacentHTML('beforeend', `<div class="info"><div class="tit">${F.name} ${F.interactive ? '<span class="tag hi">可互动</span>' : ''}</div><div class="sub">${F.desc}</div></div>`);
      const act = document.createElement('div'); act.className = 'acts';
      const b = document.createElement('button');
      if (has) { b.className = 'btn alt'; b.textContent = '已拥有 ✓'; b.disabled = true; }
      else {
        b.className = 'btn'; b.textContent = `购买 (${F.price}G)`;
        b.onclick = () => {
          if (Save.data.coins < F.price) { UI.toast('金币还不够买这件家具哦~'); return; }
          Save.data.coins -= F.price;
          owned.push(F.id);
          World.refreshInterior(Game.maps.interior, Save.data.ownedFurniture, Save.data.hiddenFurniture);
          SFX.play('upgrade'); Save.write();
          if (typeof Coop !== 'undefined') Coop.syncRoom();
          UI.updateHUD(); this.renderNPCTabs();
          UI.toast(`🏠 已买下【${F.name}】并摆进小屋啦！回去看看吧~`, 3200);
        };
      }
      act.appendChild(b); row.appendChild(act); body.appendChild(row);
    }
  },

  viewDecor(body) {
    const owned = Save.data.ownedFurniture;
    if (!owned.length) {
      body.innerHTML = '<div class="muted center">还没有买新家具哦！去林间集市找小狐狸【绵绵】挑几件吧~</div>';
      return;
    }
    for (const fid of owned) {
      const F = FURNITURE_SHOP.find(x => x.id === fid);
      if (!F) continue;
      const hidden = Save.data.hiddenFurniture.includes(fid);
      const row = document.createElement('div');
      row.className = 'shop-row';
      if (Interior.art[fid]) row.appendChild(this.makeIconEl(Interior.art[fid], 36));
      row.insertAdjacentHTML('beforeend', `<div class="info"><div class="tit">${F.name}</div><div class="sub">${F.desc}</div></div>`);
      const act = document.createElement('div'); act.className = 'acts';
      const b = document.createElement('button');
      b.className = 'btn ' + (hidden ? 'alt' : '');
      b.textContent = hidden ? '摆出来' : '已摆放 ✓';
      b.onclick = () => {
        if (hidden) Save.data.hiddenFurniture = Save.data.hiddenFurniture.filter(x => x !== fid);
        else Save.data.hiddenFurniture.push(fid);
        World.refreshInterior(Game.maps.interior, Save.data.ownedFurniture, Save.data.hiddenFurniture);
        SFX.play('ui'); Save.write();
        if (typeof Coop !== 'undefined') Coop.syncRoom();
        this.renderNPCTabs();
      };
      act.appendChild(b); row.appendChild(act); body.appendChild(row);
    }
  },

  // ---- 背包（点击种子/肥料直接装备到快捷栏） ----
  toggleBag() {
    if (this.stack.includes('bag')) { this.close('bag'); return; }
    if (this.blocking()) return;
    const grid = $('bag-grid');
    grid.innerHTML = '';
    const bag = Save.data.bag;
    const ids = Object.keys(bag).filter(k => bag[k] > 0);
    if (!ids.length) grid.innerHTML = '<div class="muted" style="grid-column:1/-1;text-align:center;padding:18px">背包空空的。去种田、伐木、挖矿或钓鱼吧~</div>';
    for (const id of ids) {
      const it = ITEMS[id];
      const equippable = it && (it.isSeed || it.usable);
      const cell = document.createElement('div');
      cell.className = 'cell' + (equippable ? ' pickable' : '');
      if (Art.icons[id]) {
        const c = U.canvas(16, 16); c.ctx.drawImage(Art.icons[id], 0, 0);
        cell.appendChild(c);
      }
      cell.insertAdjacentHTML('beforeend', `<span class="cnt">${bag[id]}</span><span class="nm">${it ? it.name : id}</span>`);
      if (id === 'madoka_ribbon') {
        cell.title = '点击轻抚纪念遗物，回想异界少女们的约定';
        cell.onclick = () => {
          this.close('bag');
          if (typeof MadokaEvent !== 'undefined') MadokaEvent.playSfx('musicbox');
          this.dialog('褪色的粉红丝带', '指尖轻轻拂过微温的樱粉色丝带。小镇的风里似乎隐约飘来一句轻柔却沉重的誓言：\n“无论重来多少次……我一定会救你的。”\n（可在 ☰ 菜单 →「⏳ 时空裂隙」中随时重温四幕 CG 演出）');
        };
      } else if (equippable) {
        cell.title = '点击装备到下方快捷栏';
        cell.onclick = () => { Game.equipQuick(id); UI.toast(`已将 ${it.name} 放到快捷栏`, 1400, Art.icons[id]); this.close('bag'); };
      }
      grid.appendChild(cell);
    }
    const s = Save.data.stats;
    const fGot = (Save.data.fishLog && Save.data.fishLog.length) || 0;
    const fTot = FISH.filter(f => !f.icon).length;
    $('bag-stats').textContent = `💰 ${Save.data.coins}G · 鱼图鉴 ${fGot}/${fTot} · 宝箱 ${s.chests || 0} · 赠礼 ${s.gifts || 0} · 收获 ${s.harvest} · 钓鱼 ${s.fish}`;
    this.open('bag');
  },

  // ---- 手绘小地图 ----
  toggleMap() {
    if (this.stack.includes('map-modal')) { this.close('map-modal'); return; }
    if (this.blocking()) return;
    const cv = $('map-canvas'), g = cv.getContext('2d');
    const out = Game.maps.outdoor;
    const scale = 3; // 96*3 = 288 x 68*3 = 204
    cv.width = out.tw * scale; cv.height = out.th * scale;
    g.imageSmoothingEnabled = false;
    g.drawImage(out.ground, 0, 0, cv.width, cv.height);
    const sx = cv.width / out.pw, sy = cv.height / out.ph;
    const pin = (x, y, col, label, labelDy = -6, labelDx = 0) => {
      const px = Math.round(x * sx), py = Math.round(y * sy);
      g.fillStyle = OUT; g.fillRect(px - 3, py - 3, 7, 7);
      g.fillStyle = col; g.fillRect(px - 2, py - 2, 5, 5);
      g.font = 'bold 10px Zpix, monospace';
      g.textAlign = 'center';
      g.fillStyle = OUT; g.fillText(label, px + labelDx + 1, py + labelDy + 1);
      g.fillStyle = '#fffdf8'; g.fillText(label, px + labelDx, py + labelDy);
    };
    pin(464, 240, '#ef7895', '小屋');
    pin(432, 430, '#d99a54', '农田');
    pin(512, 608, '#92e4b0', '玻璃花房', 14, 4);
    pin(216, 660, '#c882ff', '浪漫花海');
    pin(776, 224, '#ff9882', '云边钟楼', -6, -6);
    pin(776, 368, '#ffd23f', '动物小村', 14, 0);
    pin(out.mineX || 944, (out.mineY || 112) + 4, '#e68c55', '矿洞', -6, -8);
    pin(1148, 134, '#70e0ff', '瀑布秘洞?', 15, 8);
    pin(1392, 344, '#9ec4ff', '天文台', -6, -6);
    pin(1418, 560, '#96e8ff', '月影瞭望塔', -6, -18);
    pin(618, 732, '#ff8eb0', '绘马风铃', 14, 8);
    pin(986, 758, '#ff8aa0', '湖畔凉亭', -6, -8);
    pin(1216, 956, '#7cf0a0', '星湖观景', -6);
    pin(944, 1212, '#78c4f8', '咖啡馆', -6, 0);
    pin(312, 1368, '#ff9a6a', '西海晚霞', -7, 10);
    pin(768, 1436, '#66d6ff', '南面星海', -7, 0);
    pin(1312, 1338, '#ffd468', '东海晨曦', 15, -18);
    pin(1418, 1214, '#ff788e', '大灯塔', -6, -8);
    // 实时绘制每位外出中的动物 NPC 头像坐标（星露谷 NPC 地图追踪！）
    if (out.npcs && typeof NPCSched !== 'undefined') {
      for (const n of out.npcs) {
        if (n.indoor) continue;
        const nx = Math.round(n.x * sx), ny = Math.round(n.y * sy);
        const col = NPCSched.META[n.id].color;
        g.fillStyle = OUT; g.beginPath(); g.arc(nx, ny, 6, 0, Math.PI * 2); g.fill();
        g.fillStyle = col; g.beginPath(); g.arc(nx, ny, 4.5, 0, Math.PI * 2); g.fill();
        g.drawImage(Art.npcs[n.id].idle, 3, 7, 14, 13, nx - 4, ny - 4, 8, 8);
      }
    }
    // 异界时空裂隙客串点位标记（当小圆与晓美焰今日造访小镇时在地图上轻闪紫粉星标！）
    if (typeof MadokaEvent !== 'undefined') {
      const mAct = MadokaEvent.currentOutdoorAct();
      if (mAct) {
        pin(mAct.pos.madoka.x + 12, mAct.pos.madoka.y, '#ff74b4', `⏳ ${mAct.code}`, -9, 0);
      }
    }
    // 夜晚月影瞭望塔：若已偶遇过幽灵娘且正值夜晚，在地图上闪现幽蓝标记！
    if (out.ghost && out.ghost.state !== 'hidden' && (Save.data.ghostEncounters || 0) >= 1) {
      pin(out.ghost.x, out.ghost.y, '#8ce8ff', '👻 幽璃', 14, -12);
    }
    // 伴侣/联机好友位置（粉色爱心光圈标记！）
    if (typeof Coop !== 'undefined') {
      for (const peer of Coop.peers.values()) {
        if (peer.scene !== 'outdoor') continue;
        const fx = Math.round(peer.x * sx), fy = Math.round(peer.y * sy);
        g.fillStyle = '#ffffff'; g.beginPath(); g.arc(fx, fy, 5, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ff66a4'; g.beginPath(); g.arc(fx, fy, 3.2, 0, Math.PI * 2); g.fill();
      }
    }
    // 玩家当前位置
    const px = Game.map.name === 'outdoor' ? Game.player.x : Game.map.name === 'cave' ? out.fallX : Game.map.name === 'mine' ? (out.mineX || 944) : 464;
    const py = Game.map.name === 'outdoor' ? Game.player.y : Game.map.name === 'cave' ? 120 : Game.map.name === 'mine' ? ((out.mineY || 112) + 8) : 264;
    const mx = Math.round(px * sx), my = Math.round(py * sy);
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(mx, my, 5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff3870'; g.beginPath(); g.arc(mx, my, 3, 0, Math.PI * 2); g.fill();
    const loc = {
      outdoor: '室外 · 云边小镇', interior: '室内 · 云边小屋', cave: '秘密空间 · 水帘星晶洞', mine: '矿洞 · 云边矿洞',
      greenhouse: '室内 · 玻璃浪漫花房', cafe: '室内 · 海风木屋咖啡馆', observatory: '室内 · 樱林天文观星台', clocktower: '室内 · 云边大钟楼',
    }[Game.map.name] || '';
    $('map-loc').textContent = `当前位置：${loc}（红点是你 · 彩色头像为小镇居民 · 点击下方卡片可看日程、礼物线索与羁绊剧情）`;
    // 居民实时状态与日程卡片（带精美像素半身像缩略图！）
    const box = $('map-npcs');
    const schedBox = $('map-sched');
    box.innerHTML = '';
    schedBox.classList.add('hidden');
    if (out.npcs && typeof NPCSched !== 'undefined') {
      let activeId = null;
      const roster = out.npcs.slice();
      if ((Save.data.ghostEncounters || 0) >= 1) {
        roster.push({ id: 'ghost', open: Game.isGhostNight() && (Save.data.ghostEncounters || 0) >= 3 });
      }
      for (const n of roster) {
        const meta = NPCS[n.id];
        const card = document.createElement('div');
        card.className = 'npc-card';
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); card.click(); } };
        if (typeof Portraits !== 'undefined') {
          const im = document.createElement('img');
          im.src = Portraits.bustUrl(n.id);
          im.alt = meta.name;
          im.style.cssText = 'width:34px;height:44px;object-fit:contain;object-position:bottom;image-rendering:pixelated;flex-shrink:0;';
          card.appendChild(im);
        } else {
          const pc = U.canvas(16, 22);
          pc.ctx.drawImage(Art.npcs[n.id].idle, 0, 0);
          card.appendChild(pc);
        }
        const st = n.id === 'ghost'
          ? ((Save.data.ghostEncounters || 0) < 3
            ? `胆小躲藏中（偶遇 ${Save.data.ghostEncounters}/3）`
            : (Game.isGhostNight() ? '月影瞭望塔下现身中 👻' : '白天在塔顶打盹（19:30现身）'))
          : NPCSched.statusText(n, Save.data.minutes);
        card.insertAdjacentHTML('beforeend', `<div class="nc-info"><div class="nc-top"><b>${meta.name}</b>${this.heartsHTML(n.id)}</div><div class="nc-st${n.open ? ' open' : ''}">${U.esc(st)}</div></div>`);
        card.onclick = () => {
          SFX.play('select');
          if (activeId === n.id) {
            activeId = null;
            card.classList.remove('on');
            schedBox.classList.add('hidden');
            return;
          }
          activeId = n.id;
          [...box.children].forEach(c => c.classList.remove('on'));
          card.classList.add('on');
          const s = NPCSched.summaryLines(n.id);
          const gHint = (typeof NPC_GIFTS !== 'undefined' && NPC_GIFTS[n.id]) ? NPC_GIFTS[n.id].hint : '';
          schedBox.innerHTML = `<div class="ms-tit"><b>📅 ${meta.name}·${meta.title} 每日日程表</b><span class="tag">${U.esc(s.hours)}</span></div><ul>${s.lines.map(l => `<li>${U.esc(l)}</li>`).join('')}</ul>${gHint ? `<div class="muted small" style="margin-top:6px">🎁 礼物传闻：${U.esc(gHint)}</div>` : ''}<div style="margin-top:6px;text-align:right"><button class="btn mini-event" id="ms-cg-btn">✨ 观赏 ${meta.name} 的全身全景羁绊剧情</button></div>`;
          const cgBtn = $('ms-cg-btn');
          if (cgBtn && typeof Portraits !== 'undefined') {
            cgBtn.onclick = ev => { ev.stopPropagation(); this.close('map-modal'); Portraits.playSpecialEvent(n.id); };
          }
          schedBox.classList.remove('hidden');
        };
        box.appendChild(card);
      }
    }
    this.open('map-modal');
  },

  // ---- 瀑布秘洞星愿水晶台 ----
  openWishModal() {
    this.renderWishes();
    $('wish-input').value = '';
    this.open('wish-modal');
  },
  renderWishes() {
    const ul = $('wish-list');
    ul.innerHTML = '';
    const list = Save.data.wishes || [];
    if (!list.length) {
      ul.innerHTML = '<li class="muted">水晶里还没有星愿呢。写下你们的一个愿望，让这片水帘秘洞永远记住它吧 ♥</li>';
      return;
    }
    for (const w of list.slice().reverse()) {
      const li = document.createElement('li');
      li.innerHTML = `<span class="wt">✦ ${U.esc(w.text)}</span><span class="wd">${U.esc(w.meta)}</span>`;
      ul.appendChild(li);
    }
  },
  submitWish() {
    const inp = $('wish-input');
    const txt = inp.value.trim();
    if (!txt) return;
    const S = Game.season();
    const wish = { text: txt, meta: `第${Game.year()}年 ${S.name}第${Game.seasonDay()}天` };
    Save.data.wishes.push(wish);
    Save.write();
    if (typeof Coop !== 'undefined') Coop.syncWish(wish);
    inp.value = '';
    SFX.play('chime');
    for (let k = 0; k < 18; k++) Game.spawn('sparkle', 208 + (Math.random() - 0.5) * 60, 74 + (Math.random() - 0.5) * 40, { color: k % 2 ? '#e0b0ff' : '#9eeeff' });
    this.renderWishes();
    UI.toast('✦ 心愿已封存入星愿水晶！', 2400);
  },

  openMenu() {
    if (this.blocking()) return;
    $('mn-sfx').checked = Save.data.settings.sfx;
    $('mn-amb').checked = Save.data.settings.ambient;
    if ($('mn-bgm')) $('mn-bgm').checked = Save.data.settings.bgm !== false;
    if ($('mn-touch') && typeof TouchCtrl !== 'undefined') $('mn-touch').checked = !!TouchCtrl.enabled;
    const lb = $('mn-lights');
    if (lb) {
      const inRoom = Game.map && Game.map.name === 'interior';
      lb.classList.toggle('hidden', !inRoom);
      if (inRoom) lb.textContent = Save.data.roomState.lightsOn === false ? '💡 打开室内灯' : '🌙 关掉室内灯（看月光）';
    }
    this.open('menu');
  },
  openAudioModal() {
    if (this.blocking()) return;
    this.refreshAudioModal();
    this.open('audio-modal');
  },
  refreshAudioModal() {
    if (typeof AudioMixer === 'undefined') return;
    const now = $('mx-now');
    if (now && typeof BGM !== 'undefined') now.textContent = '♪ 正在播放：' + BGM.currentTitle();
    for (const ch of ['master', 'bgm', 'ambient', 'sfx', 'music', 'tv']) {
      const inp = $('mx-' + ch);
      const lbl = $('mx-val-' + ch);
      const val = AudioMixer.raw(ch);
      if (inp) inp.value = val;
      if (lbl) lbl.textContent = Math.round(val * 100) + '%';
    }
    const mb = $('mx-mute');
    if (mb) mb.textContent = AudioMixer.raw('master') <= 0.01 ? '🔊 取消静音' : '🔇 一键静音';
  },
  openHelp() { if (this.stack.includes('help')) return; this.open('help'); },

  // ---- 标题与全景 ----
  showTitle(hasSave) {
    $('title').classList.remove('hidden');
    $('title-name').textContent = CONFIG.title;
    $('title-start').textContent = hasSave ? '回到小屋' : '开始';
    $('ui').classList.add('hide');
  },
  hideTitle() { $('title').classList.add('hide-anim'); setTimeout(() => $('title').classList.add('hidden'), 600); },
  titleStart() { if (this._starting) return; this._starting = true; Game.start(); },
  // ---- 双人同游 / 联机房间 / 快捷气泡聊天 ----
  updateCoopBadge() {
    const b = $('btn-coop');
    if (b) b.classList.toggle('active', typeof Coop !== 'undefined' && Coop.mode !== 'solo');
  },
  updateVistaBadge() {
    const b = $('btn-vista');
    if (!b) return;
    const v = Save.data.settings.vista ?? 1;
    const names = ['亲切近景', '开阔远景', '宏大俯瞰'];
    const icons = ['🔍', '🔭', '🦅'];
    b.textContent = icons[v] || '🔭';
    b.title = `视野：${names[v] || '开阔远景'}（按 Z 切换）`;
    b.classList.toggle('active', v > 0 && Game.map && Game.map.name === 'outdoor');
  },
  openCoopModal() {
    if (this.blocking()) return;
    const defUrl = (typeof Coop !== 'undefined' && Coop.normalizeWsUrl) ? Coop.normalizeWsUrl('') : `ws://${location.hostname || '127.0.0.1'}:${location.port || 8765}/ws`;
    if (!$('coop-url').value) $('coop-url').value = Coop.wsUrl || defUrl;
    if (!$('coop-room').value) $('coop-room').value = Coop.roomCode || 'LOVE520';
    this.refreshCoopModal();
    this.open('coop-modal');
  },
  refreshCoopModal() {
    if (typeof Coop === 'undefined') return;
    $('coop-status').textContent = '当前：' + Coop.statusText;
    const onlineCnt = Coop.mode === 'online' ? (1 + Coop.peers.size) : (Coop.mode === 'companion' ? 2 : 1);
    $('coop-peers').textContent = `当前房间人数：${onlineCnt} 人`;
    const pt = Save.data.partner || Coop.defaultPartner();
    $('coop-pname').textContent = `TA 的小人：${pt.name || '小宝'}`;
    $('coop-toggle-bot').textContent = Coop.mode === 'companion' ? '暂时分开（切回单人）' : '💕 邀请 TA 一起来玩';
    $('coop-disconnect').classList.toggle('hidden', Coop.mode !== 'online');
    const cv = $('coop-preview'), pg = cv.getContext('2d');
    cv.width = 28; cv.height = 34; pg.imageSmoothingEnabled = false;
    pg.clearRect(0, 0, 28, 34);
    const spr = Art.buildCharacter(pt.appearance || Art.defaultAppearance());
    const im = spr.down[0];
    const sw = im.width || 20, sh = im.height || 28;
    pg.drawImage(im, Math.round((28 - sw) / 2), Math.round((34 - sh) / 2));
    this.updateCoopBadge();
  },
  openChatBar() {
    const bar = $('chat-bar');
    bar.classList.remove('hidden');
    const inp = $('chat-input');
    inp.value = '';
    setTimeout(() => inp.focus(), 10);
  },
  closeChatBar() {
    $('chat-bar').classList.add('hidden');
    $('chat-input').blur();
  },
  submitChat() {
    const inp = $('chat-input');
    const txt = inp.value.trim();
    if (txt && typeof Coop !== 'undefined') Coop.say(txt);
    this.closeChatBar();
  },

  setPanoTime(hourVal) {
    Game.panoHourOverride = hourVal;
    document.querySelectorAll('#pano-times .pt-btn').forEach(b => {
      const match = (hourVal === null && b.dataset.h === '') || (hourVal !== null && Number(b.dataset.h) === hourVal);
      b.classList.toggle('on', match);
    });
    this.updatePanoCaption(Game.panoMode, hourVal !== null ? hourVal : Game.hour());
    SFX.play('select');
  },
  updatePanoCaption(kind, h) {
    const S = Game.season();
    const weather = Save.data.weather;
    const duo = typeof Coop !== 'undefined' && Coop.peers.size > 0;
    const dawn = h >= 4.9 && h < 7.5, dusk = h >= 16.5 && h < 19.6, night = h < 4.9 || h >= 19.6;
    let lines;
    if (kind === 'oceanEast') {
      lines = dawn
        ? (duo ? ['东海海平线升起第一缕晨曦，和你并肩迎接新的一天 ♥', '朝阳从正东方破海而出，浪尖都是温柔的碎金'] : ['东海海平线泛起金粉色的晨曦，朝阳正缓缓升起', '面向东方守候日出，整片海面都被晨光点亮'])
        : dusk
          ? (duo ? ['夕阳在身后西沉，面前的东海天空泛起了温柔的粉紫维纳斯带 ♥', '虽然看不见西边的落日，但东海的粉紫暮色与新月也格外动人'] : ['太阳在西边落下，东方海面映出温柔的粉紫维纳斯带与地球影', '暮色里东海悄然升起淡银色的月亮，海风静谧而凉爽'])
          : night
            ? (duo ? ['明月从东海升起，海面上铺开一条银白色的月光小路 ♥', '听着东海礁石上的浪花，和你一起数海上的星星'] : ['东海夜空清澈透亮，月光洒在远方的海上礁岩上', '夜色深蓝，海浪一下一下轻拍着海岬木台'])
            : (duo ? ['站在东海岬角吹海风，远处礁石和海鸥都在阳光下闪闪发光 ♥', '晴朗的东海蓝得像宝石，下次现实里也要一起看日出！'] : ['东海辽阔无边，几座海上礁石在晴空下静静矗立', '清风拂面，白帆正驶向东方的海平线']);
    } else if (kind === 'oceanWest') {
      lines = dusk
        ? (duo ? ['西海的火烧云与夕阳正缓缓沉入大海，把这一整片晚霞分你一半 ♥', '和你并肩面向西方看日落，风里全是橘子汽水的味道'] : ['火红的夕阳正正落向西海海平面，染透了整片云海', '漫天橘粉晚霞倒映在细碎海浪上，温柔得像一场梦'])
        : dawn
          ? (duo ? ['太阳从身后的东海升起，西海海面笼罩着淡蓝色的晨雾与残月 ♥', '清晨的西海格外宁静，海风里带着微凉的咸味'] : ['朝阳在东边升起，西海海平线浮着淡蓝与浅粉的晨雾', '清晨的残月还未沉下西海，远方小岛轮廓温柔朦胧'])
          : night
            ? (duo ? ['西海的夜空铺满星河，海风吹过栈桥轻轻摇曳 ♥', '听着浪花声和你并肩坐着，世界只剩下温柔'] : ['繁星洒在西海深蓝的水面上，远方海岛静卧夜色中', '没有路灯打扰的栈桥尽头，整片星空都格外清晰'])
            : (duo ? ['坐在西海木栈桥上晒着午后海风，真想时间慢一点呀 ♥', '远方的海岛像浮在云海里，等到傍晚就能看最美落日啦'] : ['西海碧波荡漾，远方几座小岛静静浮在海天之间', '午后的阳光把海面晒得波光粼粼，海风轻柔']);
    } else if (kind === 'oceanSouth' || kind === 'ocean') {
      lines = dawn
        ? (duo ? ['东边（左侧）海天泛起温柔晨光，南面星海正慢慢醒来 ♥', '早安呀~ 东海的晨曦正把云层边沿染成淡淡的玫瑰金'] : ['左侧东方海天泛起晨曦微光，把南面的云朵染上暖金色', '清晨的南面海湾微风习习，海鸥掠过泛光的水面'])
        : dusk
          ? (duo ? ['右侧西方晚霞映红了半边天际，远处东岸灯塔也悄悄亮了起来 ♥', '晚风拂过正南栈桥，西边的余晖把海浪染成蜜桃色'] : ['右侧西方的晚霞漫过半片海空，远处灯塔亮起了守望的微光', '暮色温柔地垂落在南面星海，浪花映着琥珀色余晖'])
          : night
            ? (duo ? ['整条银河横跨在南面星海上空，灯塔在远方温柔旋转 ♥', '没有多余灯光的栈桥尽头，能看见最澄澈的星海与倒影'] : ['浩瀚银河倒映在深蓝海面上，远处红白灯塔守望着夜海', '夜风轻拂，满天繁星落进了寂静的南面海湾'])
            : (duo ? ['并肩坐在正南木栈桥尽头，整片蔚蓝星海都在眼前铺开 ♥', '海风咸咸的，白帆在远方缓缓驶过，好想一直这样坐着'] : ['正南星海海天一色，远方白帆与海鸥点缀着晴空', '浪花在木栈桥下轻拍，远处的红白灯塔清晰可见']);
    } else if (kind === 'pavilion') {
      lines = weather === 'rain' && S.id !== 'winter'
        ? (duo ? ['檐外细雨淅淅沥沥打在星湖荷叶上，和你躲在红灯笼下听雨好安心 ♥', '红柱暖灯、青瓦听雨，世界安静得只剩雨声和你的呼吸'] : ['檐外细雨如丝，星湖泛起一圈圈轻柔涟漪，亭内干爽又温暖', '坐看细雨落满星湖，荷叶与野鸭都在雨雾里轻轻摇晃'])
        : night
          ? (duo ? ['飞檐下两盏小红灯笼随风轻晃，整座星湖的银河都属于我们 ♥', '星湖夜风微凉，坐在美人靠上和你并肩看雪山月影'] : ['暖红宫灯映亮青碧飞檐，星湖如镜般倒映着远山与星河', '夜深湖静，灯笼微光落在汉白玉台基上温柔极了'])
          : S.id === 'autumn'
            ? ['红枫与银杏落叶掠过飞檐飘进星湖，整幅画面像一首秋日长诗', '秋风卷着金黄银杏穿过红柱亭廊，远山层林尽染']
            : S.id === 'winter'
              ? ['飞檐覆满白雪，红灯笼在雪色星湖畔格外温暖动人 ❄', '雪花无声飘落在星湖上，坐在亭中赏雪别有诗意']
              : (duo ? ['坐在星湖飞檐凉亭里，雪山瀑布、荷叶野鸭都在眼前铺开 ♥', '清风穿过朱红亭柱，和你并肩赏景真想时间永远停住'] : ['朱红飞檐下清风拂面，远山瀑布与游过的野鸭一家尽收眼底', '青瓦红灯映着碧蓝星湖，像一幅会呼吸的东方山水画卷']);
    } else if (kind === 'belltower') {
      lines = night
        ? (duo ? ['站在钟楼之巅敲响古钟，整片山谷的万家灯火与远处灯塔都在脚下闪耀 ♥', '白鸽掠过月色山谷，海平线与星河在眼前连成一片'] : ['登临云边大钟楼顶，俯瞰灯火点点的小镇、星湖与夜海灯塔', '晚风穿过古铜大钟，整座云边山谷在星光下静谧壮阔'])
        : dusk
          ? (duo ? ['金色晚霞漫过整座云边山谷，花海、大风车、星湖与大海全都在眼前 ♥', '钟声惊起白鸽掠过火烧云，想把这一整片山谷都送给你'] : ['夕阳给云边山谷披上琥珀金纱，白鸽盘旋在风车花海与海岸之间', '俯瞰整片云边天地，远方的海岸与灯塔在暮色中熠熠生辉'])
          : (duo ? ['站上云边最高的大钟楼！看，我们的小屋、花海、星湖和星海全在这里 ♥', '古钟悠扬回荡在山谷间，一群白鸽迎着山风展翅飞向大海'] : ['极目远眺，雪山、花海风车、星湖村落与蔚蓝海岸尽收眼底！', '清脆的钟声荡开山谷薄雾，洁白飞鸽掠过阳光灿烂的云边小镇']);
    } else if (kind === 'flower') {
      lines = dawn ? ['晨曦染暖了整片雪山与花海，花瓣上还带着露水', '大风车在朝阳里慢慢转动，花香扑面而来']
        : dusk ? ['晚霞把花海与远山染成了浪漫的粉金色', '夕阳下的大风车与双人秋千，像温柔的梦境']
        : night ? ['银河挂在雪山上空，萤火虫在花海里轻轻飞舞', '夜风里全是薰衣草的香气，想和你一直荡秋千']
        : (duo ? ['和你并肩在花海里荡秋千，风里全是玫瑰香 ♥', '雪山、大风车和整片花海都在眼前铺开'] : ['花海轻轻起伏，像温柔的梦', '风车在山丘上慢慢转动，花瓣随风飘舞']);
    } else {
      lines = dawn ? ['晨曦点亮了远方雪峰，星湖像一面粉金镜子', '日照金山倒映在湖心，瀑布水雾闪着微光']
        : dusk ? ['晚霞把雪山染成了浪漫的玫瑰金', '暮色温柔落在湖面上，夕阳正沉向西边的山谷']
        : night ? ['星星与银河都倒映在星湖里了', '萤火虫掠过芦苇丛，静谧的湖面上全是月光']
        : S.id === 'winter' ? ['雪落在静静的湖面上', '冬天的雪山格外温柔']
        : S.id === 'autumn' ? ['红枫与远山倒映在湖心里', '秋风轻轻吹过水面']
        : ['远处的雪山在发光，瀑布的水声很好听', '湖水清澈得像天空落在了山谷里'];
    }
    $('pano-line').textContent = lines[Math.floor(Math.random() * lines.length)];
  },
  showPano(on, kind = 'lake') {
    const el = $('pano');
    el.classList.toggle('hidden', !on);
    if (on) {
      const labels = kind === 'oceanEast'
        ? { '': '实时', '5.55': '🌅 东海晨曦', '11': '☀ 晴海', '18.15': '🌆 维纳斯带', '22.5': '🌙 东海月升' }
        : kind === 'oceanWest'
          ? { '': '实时', '5.55': '🌤 晨雾微光', '11': '☀ 晴海', '18.15': '🌇 西海晚霞', '22.5': '🌙 星海夜浪' }
          : (kind === 'oceanSouth' || kind === 'ocean')
            ? { '': '实时', '5.55': '🌅 东侧晨光', '11': '☀ 晴昼海湾', '18.15': '🌇 西侧晚霞', '22.5': '🌙 银河星海' }
            : { '': '实时', '5.55': '🌅 晨曦', '11': '☀ 晴昼', '18.15': '🌇 晚霞', '22.5': '🌙 星空' };
      document.querySelectorAll('#pano-times .pt-btn').forEach(b => {
        b.classList.toggle('on', b.dataset.h === '');
        if (labels[b.dataset.h]) b.textContent = labels[b.dataset.h];
      });
      this.updatePanoCaption(kind, Game.hour());
      el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    }
  },
  daySplash(passOut, seasonChanged) {
    const el = $('splash');
    const d = Save.data, S = Game.season();
    $('splash-day').textContent = seasonChanged ? `${S.icon} ${S.name}天来了！` : `${S.icon}${S.name} · 第 ${Game.seasonDay()} 天`;
    const wText = d.weather === 'rain'
      ? (S.id === 'winter' ? '今天飘起了温柔的雪花 ❄' : '今天下雨，作物会自己喝水 🌧')
      : d.weather === 'cloud' ? '今天多云 ⛅' : '今天是晴天 ☀';
    $('splash-sub').textContent = (passOut ? '昨晚不小心睡着了…  ' : '') + wText;
    el.classList.remove('hidden', 'show'); void el.offsetWidth; el.classList.add('show');
    setTimeout(() => el.classList.add('hidden'), 3200);
  },

  // ---- 捏人 / 换装（同时支持打扮自己 & 打扮 TA 的双人伴侣小人！） ----
  openCreator(isNew, forPartner = false) {
    return new Promise(res => {
      const O = Art.OPTIONS;
      const pt = Save.data.partner || Coop.defaultPartner();
      const app = Object.assign(Art.defaultAppearance(), (forPartner ? pt.appearance : Save.data.appearance) || {});
      const backup = JSON.stringify(app);
      $('cr-title').textContent = forPartner ? '💕 打扮 TA 的造型' : (isNew ? '你好呀，先打扮一下自己吧' : '换装');
      $('cr-name').value = forPartner ? (pt.name || '小宝') : (Save.data.name || '');
      $('cr-cancel').classList.toggle('hidden', isNew);
      const rows = $('cr-rows');
      rows.innerHTML = '';
      const prev = $('cr-preview'), pg = prev.getContext('2d');
      let sprites = Art.buildCharacter(app);
      const rebuild = () => { sprites = Art.buildCharacter(app); };
      const addRow = (label, key, opts, render) => {
        const r = document.createElement('div');
        r.className = 'cr-row';
        r.innerHTML = `<label>${label}</label><div class="opts"></div>`;
        const box = r.querySelector('.opts');
        opts.forEach((o, i) => {
          const b = document.createElement('button');
          b.className = 'opt';
          render(b, o, i);
          b.title = o.name;
          b.onclick = () => { app[key] = key === 'hairStyle' ? o.id : i; [...box.children].forEach(x => x.classList.remove('on')); b.classList.add('on'); rebuild(); SFX.play('select'); };
          if ((key === 'hairStyle' ? o.id : i) === app[key]) b.classList.add('on');
          box.appendChild(b);
        });
        rows.appendChild(r);
      };
      const sw = (b, col, col2) => { b.classList.add('sw'); b.style.background = col2 ? `linear-gradient(135deg, ${col} 50%, ${col2} 50%)` : col; };
      addRow('发型', 'hairStyle', O.hairStyle, (b, o) => { b.textContent = o.name; b.classList.add('txt'); });
      addRow('发色', 'hairColor', O.hairColor, (b, o) => sw(b, o.c[0], o.c[2]));
      addRow('瞳色', 'eyeColor', O.eyeColor, (b, o) => sw(b, o.c));
      addRow('上衣', 'outfit', O.outfit, (b, o) => sw(b, o.c[0], o.c[2]));
      addRow('下装', 'bottom', O.bottom, (b, o) => sw(b, o.c[0]));
      addRow('肤色', 'skin', O.skin, (b, o) => sw(b, o.c[0]));
      let t0 = performance.now(), raf;
      const draw = () => {
        const t = (performance.now() - t0) / 1000;
        prev.width = 112; prev.height = 44;
        pg.imageSmoothingEnabled = false;
        R(pg, 0, 0, 112, 44, '#fff6e9');
        ellFill(pg, 56, 39, 38, 4, '#f0dcc0');
        const dirs = ['down', 'left', 'up', 'right'];
        const walk = Math.floor(t * 6) % 4;
        const cyc = [0, 1, 0, 2];
        dirs.forEach((d, i) => {
          const s = sprites[d][cyc[walk]];
          const cx = 16 + i * 27;
          ellFill(pg, cx, 39, 6, 1.8, 'rgba(60,40,60,0.25)');
          pg.drawImage(s, Math.round(cx - s.width / 2), 39 - s.height - (cyc[walk] ? 1 : 0));
        });
        raf = requestAnimationFrame(draw);
      };
      draw();
      const finish = (ok) => {
        cancelAnimationFrame(raf);
        if (ok) {
          if (forPartner) {
            if (!Save.data.partner) Save.data.partner = Coop.defaultPartner();
            Save.data.partner.appearance = app;
            Save.data.partner.name = $('cr-name').value.trim().slice(0, 12) || '小宝';
          } else {
            Save.data.appearance = app;
            Save.data.name = $('cr-name').value.trim().slice(0, 12);
          }
        } else if (!isNew && !forPartner) Save.data.appearance = JSON.parse(backup);
        Save.write();
        this.close('creator');
        res();
      };
      $('cr-ok').onclick = () => { SFX.ensure(); finish(true); };
      $('cr-cancel').onclick = () => finish(false);
      $('cr-name').onkeydown = e => e.stopPropagation();
      this.open('creator');
    });
  },
};
