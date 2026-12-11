'use strict';
// =====================================================
//  魔法少女小圆 · 异界时空裂隙客串事件（鹿目圆 & 晓美焰）
//  - 低概率随机客串（第 2 天起每日约 22%，雨雪天略高；也可在菜单「时空裂隙」拨动沙漏主动召唤/重温）
//  - 四幕递进式演出（校服初遇 -> 钟楼时停 -> 魔女之夜栈桥 -> 第 N 次轮回 Bad End 灵魂宝石碎裂）
//  - 严格贴合原作人设（零 OOC）：温柔悲悯的小圆 / 冷静克制背负轮回的晓美焰 / 剧团狗咖喱 & 新房昭之风格像素演出
//  - 640×360 实时纯像素动画 CG 舞台 + 专属 WebAudio 音乐盒/时停/碎裂/倒流音效 + 结局遗物「褪色的粉红丝带」
// =====================================================
const MadokaEvent = {
  CW: 640,
  CH: 360,
  BAYER4: [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ],

  // 角色像素重绘高精立绘资源（6 张博物馆级像素重绘半身像，同步用于对话立绘与 640×360 电影级 CG 舞台构图！）
  ASSETS: {
    madoka_bust:       'assets/portraits/madoka_bust.png?v=24',
    madoka_happy_bust: 'assets/portraits/madoka_happy_bust.png?v=24',
    madoka_sad_bust:   'assets/portraits/madoka_sad_bust.png?v=24',
    madoka_side_bust:  'assets/portraits/madoka_side_bust.png?v=24',
    homura_bust:       'assets/portraits/homura_bust.png?v=24',
    homura_side_bust:  'assets/portraits/homura_side_bust.png?v=24',
  },
  // 16 张「每个动作一张独立高精像素 CG」槽位（存在对应 PNG 时自动启用无缝电影级淡入 + 叠加实时粒子/特效！）
  CG_SLOTS: {
    act1_01_meadow:   'assets/cg/madoka_act1_01_meadow.png?v=1',
    act1_02_wave:     'assets/cg/madoka_act1_02_wave.png?v=1',
    act1_03_guard:    'assets/cg/madoka_act1_03_guard.png?v=1',
    act1_04_fade:     'assets/cg/madoka_act1_04_fade.png?v=1',
    act2_01_rain:     'assets/cg/madoka_act2_01_rain.png?v=1',
    act2_02_shield:   'assets/cg/madoka_act2_02_shield.png?v=1',
    act2_03_timestop: 'assets/cg/madoka_act2_03_timestop.png?v=1',
    act2_04_resume:   'assets/cg/madoka_act2_04_resume.png?v=1',
    act3_01_storm:    'assets/cg/madoka_act3_01_storm.png?v=1',
    act3_02_bow:      'assets/cg/madoka_act3_02_bow.png?v=1',
    act3_03_grab:     'assets/cg/madoka_act3_03_grab.png?v=1',
    act3_04_cloud:    'assets/cg/madoka_act3_04_cloud.png?v=1',
    act4_01_collapse: 'assets/cg/madoka_act4_01_collapse.png?v=1',
    act4_02_promise:  'assets/cg/madoka_act4_02_promise.png?v=1',
    act4_03_shatter:  'assets/cg/madoka_act4_03_shatter.png?v=1',
    act4_04_rewind:   'assets/cg/madoka_act4_04_rewind.png?v=1',
    act4_05_ribbon:   'assets/cg/madoka_act4_05_ribbon.png?v=1',
  },
  _imgs: {},
  _cgImgs: {},
  _prevCgKey: null,
  _active: null,
  _raf: 0,
  _prevBgmDucked: false,
  _shards: [],
  _rain: [],
  _ash: [],

  // 四幕地图客串点位与完整剧本（严格按原著第10话时间线三 · Bad End 走向递进）
  ACTS: [
    {
      id: 0,
      code: '第一幕',
      title: '第一幕 · 裂隙黄昏与无魔女的花海',
      place: '花海风车旁',
      pos: { madoka: { x: 154, y: 468, dir: 'down' }, homura: { x: 180, y: 468, dir: 'down' } },
      sprites: { madoka: 'madoka_uni', homura: 'homura_uni' },
      prompt: '走近花海里的异界少女们',
      arrivalHint: '✦ 西边花海的风车旁，晚风里似乎闪过一丝陌生的樱粉与紫光……',
      beats: [
        {
          fx: 'sunset_rift', cg: 'act1_01_meadow', sfx: 'musicbox',
          speaker: '？？？', portrait: 'madoka_bust', side: 'left',
          text: '哇……这里的风车、花海，还有夕阳，都好温柔啊。空气里一点沉重的味道也没有……就像童话书里的世界一样。',
        },
        {
          fx: 'sunset_talk', cg: 'act1_02_wave', sfx: 'musicbox',
          speaker: '鹿目圆', portrait: 'madoka_happy_bust', side: 'left',
          text: '啊，你好！突然打扰真不好意思……我叫鹿目圆，身边这位是晓美同学。我们好像不小心迷路到这里来了。这里真的好平静呢，大家一定每天都很幸福吧？',
        },
        {
          fx: 'homura_guard', cg: 'act1_03_guard', sfx: 'rune',
          speaker: '晓美焰', portrait: 'homura_bust', side: 'right',
          text: '……站远一点。这里的时空坐标发生了极微小的偏折，你不该靠近不属于这个世界的东西。',
        },
        {
          fx: 'sunset_talk', cg: 'act1_03_guard', sfx: null,
          speaker: '鹿目圆', portrait: 'madoka_bust', side: 'left',
          text: '晓美同学，别这么严肃嘛……这位朋友只是这里的主人呀。真是对不起，晓美同学其实只是担心大家会卷进危险的事……',
        },
        {
          fx: 'rune_flicker', cg: 'act1_04_fade', sfx: 'rune',
          speaker: '晓美焰', portrait: 'homura_bust', side: 'right',
          text: '（抬头望向夕阳深处一闪而过的暗红结界纹章，眉峰微蹙）……因果的引力正在把我们拽回见泷原。时间到了。',
        },
        {
          fx: 'homura_cold', cg: 'act1_04_fade', sfx: 'musicbox',
          speaker: '晓美焰', portrait: 'homura_bust', side: 'right',
          text: '走了，鹿目圆。天黑之前必须回去。……这个没有魔女、也不需要许下任何愿望的世界，本来就不属于我们。',
        },
        {
          fx: 'sunset_fade', cg: 'act1_04_fade', sfx: 'rune',
          speaker: '旁白', portrait: null, side: 'center',
          text: '话音落下，微风卷起几片樱粉色的花瓣。两位身着陌生校服的少女在淡紫色的空间涟漪中渐渐淡去，仿佛从未踏足过这片花海……',
        },
      ],
    },
    {
      id: 1,
      code: '第二幕',
      title: '第二幕 · 逆转钟楼与静止之雨',
      place: '云边大钟楼前',
      pos: { madoka: { x: 760, y: 268, dir: 'down' }, homura: { x: 790, y: 268, dir: 'down' } },
      sprites: { madoka: 'madoka_uni', homura: 'homura_uni' },
      prompt: '走近大钟楼前的少女们',
      arrivalHint: '⏳ 云边大钟楼的指针刚才似乎倒转了一格……广场上出现了熟悉的身影。',
      beats: [
        {
          fx: 'rain_gears', cg: 'act2_01_rain', sfx: 'tick',
          speaker: '旁白', portrait: null, side: 'center',
          text: '微凉的暮雨笼罩着云边大钟楼。高耸的塔楼之后，巨大的金色齿轮不知为何正发出低沉的鸣响——朝着相反的方向缓缓转动。',
        },
        {
          fx: 'rain_madoka', cg: 'act2_01_rain', sfx: 'musicbox',
          speaker: '鹿目圆', portrait: 'madoka_bust', side: 'left',
          text: '……晓美同学，这座钟楼的指针，是不是在倒着走呀？好奇怪，最近我总是会做很悲伤的梦……梦到你一个人在暗红的天空下哭泣。',
        },
        {
          fx: 'homura_shield', cg: 'act2_02_shield', sfx: 'tick',
          speaker: '旁白', portrait: null, side: 'center',
          text: '听见这句话的瞬间，晓美焰下意识将左手藏入袖口。可衣袖边缘仍短暂闪过一面银紫色的圆形盾牌——细密的黑沙正悄无声息地向下流逝。',
        },
        {
          fx: 'rain_gears', cg: 'act2_02_shield', sfx: null,
          speaker: '晓美焰', portrait: 'homura_bust', side: 'right',
          text: '那只是毫无意义的梦而已。鹿目圆，你什么都不需要知道……只要留在安全的地方，继续露出平时的笑容就够了。',
        },
        {
          fx: 'time_stop', cg: 'act2_03_timestop', sfx: 'timestop',
          speaker: '旁白', portrait: null, side: 'center',
          text: '——咔哒。沉重的钟声骤然截断！整座广场的色彩褪成银灰，坠落的雨丝在半空中凝固成冰晶，连鹿目圆扬起的发梢也静止在风里。',
        },
        {
          fx: 'time_stop_whisper', cg: 'act2_03_timestop', sfx: 'tick',
          speaker: '晓美焰', portrait: 'homura_bust', side: 'right',
          text: '（在静止的雨幕中，她只对你一人轻声低语，紫眸里压抑着近乎透支的疲惫）……如果能把她永远藏在这座温柔的小镇里，就好了。可惜，我带不走命运本身。',
        },
        {
          fx: 'time_resume', cg: 'act2_04_resume', sfx: 'timeresume',
          speaker: '鹿目圆', portrait: 'madoka_bust', side: 'left',
          text: '——哗啦！雨声猛然恢复。鹿目圆怔怔地眨了眨眼：「咦？刚才雨是不是停了一瞬间……晓美同学，你的脸色好苍白，没事吧？」',
        },
        {
          fx: 'rain_fade', cg: 'act2_04_resume', sfx: 'musicbox',
          speaker: '晓美焰', portrait: 'homura_bust', side: 'right',
          text: '……没事。雨下大了，我们走吧。——黑发少女垂下眼帘，牵起她没入潮湿的雨雾与时空裂隙之中。',
        },
      ],
    },
    {
      id: 2,
      code: '第三幕',
      title: '第三幕 · 魔女之夜的红雾与弓弦',
      place: '正南观海长栈桥',
      pos: { madoka: { x: 758, y: 1358, dir: 'down' }, homura: { x: 780, y: 1358, dir: 'down' } },
      sprites: { madoka: 'madoka_mg', homura: 'homura_mg' },
      prompt: '赶往红雾笼罩的观海栈桥',
      arrivalHint: '⚡ 南面星海的海平线泛起诡异的绯红雷雾……有人正在栈桥上迎战风暴！',
      beats: [
        {
          fx: 'walpurgis_storm', cg: 'act3_01_storm', sfx: 'thunder',
          speaker: '旁白', portrait: null, side: 'center',
          text: '暗红与紫黑的风暴撕裂了南面星海的夜幕！倒悬的哥特剪影、破碎的玫瑰与巨大齿轮在云端翻涌——换上魔法少女装束的二人正伫立在狂浪拍打的栈桥之上！',
        },
        {
          fx: 'walpurgis_warn', cg: 'act3_01_storm', sfx: 'rune',
          speaker: '晓美焰', portrait: 'homura_side_bust', side: 'right',
          text: '……果然还是追到这里来了。「魔女之夜」的因果裂隙正在吞噬海岸！——快退回山谷里去，这里不是普通人能靠近的地方！',
        },
        {
          fx: 'madoka_bow', cg: 'act3_02_bow', sfx: 'bow',
          speaker: '鹿目圆', portrait: 'madoka_side_bust', side: 'left',
          text: '没关系的，小焰！这一次，我不会再只躲在你身后发抖了……！（樱粉色的蔷薇长弓在手中绽放，无数道粉红光矢划破绯红风暴！）',
        },
        {
          fx: 'homura_desperate', cg: 'act3_03_grab', sfx: 'thunder',
          speaker: '晓美焰', portrait: 'homura_side_bust', side: 'right',
          text: '住手，鹿目圆！！不要再透支魔力了！你的灵魂宝石已经——！',
        },
        {
          fx: 'soulgem_cloud', cg: 'act3_04_cloud', sfx: 'heartbeat',
          speaker: '旁白', portrait: null, side: 'center',
          text: '狂风之中，鹿目圆胸前那枚水滴形的樱粉灵魂宝石剧烈震颤——浓稠如墨的紫黑浊气正从晶核深处疯狂蔓延，一点点吞噬残存的粉光。',
        },
        {
          fx: 'madoka_tears', cg: 'act3_04_cloud', sfx: 'musicbox',
          speaker: '鹿目圆', portrait: 'madoka_sad_bust', side: 'left',
          text: '可是……如果不挡下它，这片那么温柔的花海、这座小镇，还有一直默默保护着我的小焰……大家都会消失的啊。我终于……也能保护一次最重要的人了。',
        },
        {
          fx: 'homura_plea', cg: 'act3_03_grab', sfx: 'heartbeat',
          speaker: '晓美焰', portrait: 'homura_side_bust', side: 'right',
          text: '我不要你保护……！从一开始，我重复这一切、忍受这一切，都只是为了让你活下去而已啊……！！',
        },
        {
          fx: 'storm_climax', cg: 'act3_01_storm', sfx: 'thunder',
          speaker: '旁白', portrait: null, side: 'center',
          text: '刺目的绯红落雷劈开海面！失控的因果风暴连同崩裂的红雾一起，将两位少女的身影卷入了最终的时空断层……',
        },
      ],
    },
    {
      id: 3,
      code: '终幕 · BAD END',
      title: '终幕 · 破碎的灵魂宝石与第 N 次轮回',
      place: '樱林天文观星台前',
      pos: { madoka: { x: 1374, y: 384, dir: 'down' }, homura: { x: 1404, y: 384, dir: 'down' } },
      sprites: { madoka: 'madoka_mg', homura: 'homura_mg' },
      prompt: '走向观星台前残余的微光',
      arrivalHint: '🥀 樱林观星台的夜空飘起了苍白的灰烬与细雨……那是最后一次相遇的预兆。',
      beats: [
        {
          fx: 'ruin_ash', cg: 'act4_01_collapse', sfx: 'musicbox',
          speaker: '旁白', portrait: null, side: 'center',
          text: '樱林观星台的石栏前，紫暗的余烬伴着冷雨静静飘落。风暴终于平息，小镇安然无恙——可粉衣少女却已无力地靠在石阶边，黑发少女颤抖着跪在她身旁。',
        },
        {
          fx: 'black_gem', cg: 'act4_01_collapse', sfx: 'heartbeat',
          speaker: '旁白', portrait: null, side: 'center',
          text: '那枚曾经如樱花般澄澈的灵魂宝石，此刻已几乎被漆黑的悲叹彻底淹没，只在最深处残留着一点随时会熄灭的微弱粉光。',
        },
        {
          fx: 'madoka_smile_end', cg: 'act4_02_promise', sfx: 'musicbox',
          speaker: '鹿目圆', portrait: 'madoka_sad_bust', side: 'left',
          text: '太好了呢，小焰……小镇、花海，还有大家，都平安地留下来了。……呐，小焰，最后再拜托你一件事，可以吗？',
        },
        {
          fx: 'homura_break', cg: 'act4_02_promise', sfx: 'heartbeat',
          speaker: '晓美焰', portrait: 'homura_side_bust', side: 'right',
          text: '不要说那种话……圆……悲叹之种呢……怎么会一颗也没有了……别露出那样的笑容啊，圆……！',
        },
        {
          fx: 'madoka_wish', cg: 'act4_02_promise', sfx: 'musicbox',
          speaker: '鹿目圆', portrait: 'madoka_side_bust', side: 'left',
          text: '别让我变成魔女呀……如果小焰真的能回到过去……去救救那个还没被丘比骗到的、傻乎乎的我，好不好？',
        },
        {
          fx: 'homura_vow', cg: 'act4_02_promise', sfx: 'heartbeat',
          speaker: '晓美焰', portrait: 'homura_side_bust', side: 'right',
          text: '（冰冷的伪装彻底碎裂，泪水滑过她苍白的脸颊）……我答应你，圆。无论重来多少次……一百次也好、一千次也好……我一定会救你的。',
        },
        {
          fx: 'gem_shatter', cg: 'act4_03_shatter', sfx: 'shatter',
          speaker: '旁白', portrait: null, side: 'center',
          text: '清脆而残酷的碎裂声刺破雨夜。漆黑的灵魂宝石在耀眼的白光中化作漫天晶屑——连同那个温柔的微笑一起，永远停在了这一瞬。',
        },
        {
          fx: 'time_rewind', cg: 'act4_04_rewind', sfx: 'rewind',
          speaker: '晓美焰', portrait: 'homura_side_bust', side: 'right',
          text: '——时之盾剧烈逆转！黑沙逆流升腾，金色齿轮发出刺耳的哀鸣，世界被强行撕裂、倒卷回最初的三月十六日……',
        },
        {
          fx: 'bad_end_card', cg: null, sfx: 'musicbox',
          speaker: '', portrait: null, side: 'center',
          text: '',
        },
        {
          fx: 'epilogue_ribbon', cg: 'act4_05_ribbon', sfx: 'dawn',
          speaker: '旁白', portrait: null, side: 'center',
          text: '晨光重新洒满静谧的樱林山坡。裂隙与风暴消弭无踪，仿佛小镇从未见过她们。唯有草叶间静静躺着一条「褪色的粉红丝带」，带着微温的魔力留在了你的掌心……',
        },
      ],
    },
  ],

  // ------------------- 存档状态与低概率随机客串逻辑 -------------------
  ensureSave() {
    if (!Save || !Save.data) return { stage: 0, lastRollDay: -1, activeToday: false, seen: [], ribbonGiven: false };
    if (!Save.data.madokaArc) {
      Save.data.madokaArc = { stage: 0, lastRollDay: -1, activeToday: false, seen: [], ribbonGiven: false };
    }
    const arc = Save.data.madokaArc;
    if (!Array.isArray(arc.seen)) arc.seen = [];
    return arc;
  },

  init() {
    for (const k in this.ASSETS) {
      const im = new Image();
      im.src = this.ASSETS[k];
      this._imgs[k] = im;
    }
    // 按需静默探测独立动作 CG（若尚未生成则优雅回退实时像素舞台）
    this._cgReady = {};
    this._preloadActCgs = actIdx => {
      const act = this.ACTS[actIdx];
      if (!act) return;
      for (const b of act.beats) {
        if (!b.cg || this._cgImgs[b.cg]) continue;
        const url = this.CG_SLOTS[b.cg];
        if (!url) continue;
        const im = new Image();
        im.onload = () => { this._cgReady[b.cg] = true; };
        im.onerror = () => { this._cgReady[b.cg] = false; };
        im.src = url;
        this._cgImgs[b.cg] = im;
      }
    };
    // 预生成固定雨丝 & 灰烬种子，确保 60fps 零 GC 抖动
    this._rain = Array.from({ length: 84 }, (_, i) => ({
      x: (i * 53) % this.CW,
      y: (i * 97) % this.CH,
      len: 10 + (i % 4) * 5,
      spd: 240 + (i % 5) * 35,
    }));
    this._ash = Array.from({ length: 56 }, (_, i) => ({
      x: (i * 71) % this.CW,
      y: (i * 43) % this.CH,
      vx: -10 - (i % 5) * 4,
      vy: 14 + (i % 4) * 6,
      sz: (i % 3 === 0) ? 3 : 2,
      col: i % 5 === 0 ? '#ff8cb8' : i % 3 === 0 ? '#ffd0e0' : '#d8d0e4',
    }));

    const ov = document.getElementById('madoka-cg');
    if (ov) ov.onclick = () => this.advance();
    const skip = document.getElementById('mk-skip');
    if (skip) skip.onclick = e => { e.stopPropagation(); this.close(false); };
    window.addEventListener('keydown', e => {
      if (!this._active) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') { e.preventDefault(); e.stopPropagation(); this.close(false); }
      else if (k === 'e' || k === ' ' || k === 'enter') { e.preventDefault(); e.stopPropagation(); this.advance(); }
    }, true);
  },

  isOpen() { return !!this._active; },

  // 每日醒来判定一次低概率时空裂隙客串（第 2 天起，约 22%，雨雪天 +10%）
  onNewDay() {
    const arc = this.ensureSave();
    const day = (Save.data && Save.data.day) || 1;
    if (arc.lastRollDay === day) return;
    arc.lastRollDay = day;
    arc.activeToday = false;
    if (arc.stage >= this.ACTS.length || day < 2) { Save.write(); return; }
    const weather = (Save.data && Save.data.weather) || 'sun';
    const chance = weather === 'rain' ? 0.32 : 0.22;
    const roll = U.hash2(day * 13 + arc.stage * 29, 9137);
    if (roll < chance) {
      arc.activeToday = true;
      const act = this.ACTS[arc.stage];
      setTimeout(() => {
        if (typeof UI !== 'undefined' && Game && Game.mode === 'play') {
          UI.toast(act.arrivalHint, 4200);
        }
      }, 1500);
    }
    Save.write();
  },

  // 当前在户外是否正出现客串少女（返回当前幕对象或 null）
  currentOutdoorAct() {
    const arc = this.ensureSave();
    if (!arc.activeToday || arc.stage >= this.ACTS.length) return null;
    return this.ACTS[arc.stage];
  },

  // 主动拨动沙漏召唤下一幕客串到小镇（给想立刻体验或测试的玩家）
  summonNextAct() {
    const arc = this.ensureSave();
    if (arc.stage >= this.ACTS.length) {
      UI.toast('四幕轮回皆已见证，可在下方随时重温任意一幕 CG 演出 ⏳', 2800);
      return false;
    }
    arc.activeToday = true;
    arc.lastRollDay = Save.data.day || 1;
    Save.write();
    const act = this.ACTS[arc.stage];
    this.playSfx('tick');
    UI.toast(`⏳ 沙漏轻转——两位异界少女已现身于【${act.place}】！`, 3800);
    return true;
  },

  // ------------------- 世界地图渲染与交互挂钩 -------------------
  collectWorldObjects(list) {
    const act = this.currentOutdoorAct();
    if (!act || !Art.npcs) return;
    list.push({
      type: 'madokaCameo', who: 'madoka', sprKey: act.sprites.madoka,
      x: act.pos.madoka.x, y: act.pos.madoka.y, dir: act.pos.madoka.dir, actId: act.id,
    });
    list.push({
      type: 'madokaCameo', who: 'homura', sprKey: act.sprites.homura,
      x: act.pos.homura.x, y: act.pos.homura.y, dir: act.pos.homura.dir, actId: act.id,
    });
  },

  drawWorldCameo(g, o, t) {
    const sp = Art.npcs && Art.npcs[o.sprKey];
    if (!sp) return;
    const nx = Math.round(o.x), ny = Math.round(o.y);
    // 淡淡的时空裂隙紫粉光圈与星尘（提示玩家这是异界客串！）
    g.save();
    const pulse = 0.22 + 0.14 * Math.sin(t * 3.1 + (o.who === 'homura' ? 1.8 : 0));
    g.fillStyle = o.who === 'madoka' ? `rgba(255,156,198,${pulse.toFixed(3)})` : `rgba(166,130,248,${pulse.toFixed(3)})`;
    ellFill(g, nx, ny - 1, 9, 3.2, g.fillStyle);
    g.restore();

    const blink = (Math.sin(t * 1.4 + (o.who === 'homura' ? 2.2 : 0)) > 0.96);
    const img = blink ? sp.downBlink : sp.idle;
    const bob = Math.sin(t * 2.3 + (o.who === 'homura' ? 1.4 : 0)) > 0.72 ? -1 : 0;
    g.drawImage(img, nx - img.ax, ny - img.ay + bob);

    // 环绕上升的细小像素时空微光粒子
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.65 + i * 0.33 + (o.who === 'homura' ? 0.5 : 0)) % 1;
      const px = Math.round(nx + Math.sin(ph * 6.28 + i * 2) * 8);
      const py = Math.round(ny - 4 - ph * 28);
      P(g, px, py, o.who === 'madoka' ? (i === 0 ? '#ffe8f4' : '#ff8ec0') : (i === 0 ? '#efe4ff' : '#9c78f0'));
    }
    // 头顶微弱时空沙漏/裂隙标提示（仅在小圆上方画一次，简洁不杂乱）
    if (o.who === 'madoka') {
      const bx = nx + 7, by = ny - 42 + Math.round(Math.sin(t * 3.4) * 1.2);
      R(g, bx, by, 11, 8, '#281838');
      R(g, bx + 1, by + 1, 9, 6, '#fff6fb');
      P(g, bx + 4, by + 8, '#281838'); P(g, bx + 5, by + 8, '#fff6fb'); P(g, bx + 6, by + 8, '#281838');
      // 迷你像素粉红灵魂宝石标记
      R(g, bx + 4, by + 2, 3, 4, o.actId >= 3 ? '#5a3270' : '#ff6aa2');
      P(g, bx + 5, by + 2, o.actId >= 3 ? '#d888b8' : '#ffe6f2');
    }
  },

  findInteract(player, tx, ty) {
    const act = this.currentOutdoorAct();
    if (!act) return null;
    const mx = (act.pos.madoka.x + act.pos.homura.x) / 2;
    const my = (act.pos.madoka.y + act.pos.homura.y) / 2;
    const d1 = Math.hypot(mx - tx, (my - 6) - ty);
    const d2 = Math.hypot(mx - player.x, (my - 4) - (player.y - 4));
    if (Math.min(d1, d2) < 34) {
      return {
        x: mx - 18, y: my - 24, w: 36, h: 28,
        label: `${act.prompt}（${act.code}）`,
        action: 'madokaCameo',
      };
    }
    return null;
  },

  // ------------------- 专属 WebAudio 音效合成器 -------------------
  playSfx(kind) {
    if (!kind || typeof SFX === 'undefined') return;
    if (Save && Save.data && Save.data.settings && !Save.data.settings.sfx) return;
    const ctx = SFX.ensure ? SFX.ensure() : SFX.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = (typeof AudioMixer !== 'undefined' ? AudioMixer.gain('sfx') : 0.7) * 0.48;
    if (vol <= 0.005) return;

    const tone = (freq, start, dur, type = 'sine', gain = 0.25, endFreq = null) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, now + start);
      if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + start + dur);
      g.gain.setValueAtTime(0.0001, now + start);
      g.gain.linearRampToValueAtTime(gain * vol, now + start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(now + start); o.stop(now + start + dur + 0.02);
    };
    const noise = (start, dur, gain, hp = 800, lp = 6000) => {
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf;
      const f1 = ctx.createBiquadFilter(); f1.type = 'highpass'; f1.frequency.value = hp;
      const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = lp;
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain * vol, now + start);
      g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      src.connect(f1); f1.connect(f2); f2.connect(g); g.connect(ctx.destination);
      src.start(now + start); src.stop(now + start + dur + 0.02);
    };

    if (kind === 'musicbox') {
      // 小调宿命八音盒四音阶（E5 - G5 - F#5 - B4）
      [[659.25, 0], [783.99, 0.24], [739.99, 0.50], [493.88, 0.78]].forEach(([f, t]) => {
        tone(f, t, 0.9, 'sine', 0.22);
        tone(f * 2, t, 0.45, 'triangle', 0.07);
      });
    } else if (kind === 'rune') {
      // 魔女结界微颤不协和晶音
      tone(311.13, 0, 1.1, 'sine', 0.16, 298);
      tone(329.63, 0.04, 1.0, 'triangle', 0.12, 318);
      tone(622.25, 0.12, 0.7, 'sine', 0.09);
    } else if (kind === 'tick') {
      tone(1200, 0, 0.04, 'square', 0.12, 500);
      tone(900, 0.28, 0.04, 'square', 0.10, 420);
    } else if (kind === 'timestop') {
      // 时停深沉钟鸣 + 瞬时截停
      tone(196, 0, 1.4, 'sine', 0.34, 110);
      tone(587.33, 0, 0.8, 'triangle', 0.22, 554);
      tone(1760, 0.02, 0.18, 'sine', 0.18, 880);
      noise(0, 0.14, 0.24, 1800, 7000);
    } else if (kind === 'timeresume') {
      tone(440, 0, 0.16, 'triangle', 0.22, 880);
      tone(880, 0.06, 0.25, 'sine', 0.16);
    } else if (kind === 'bow') {
      // 粉红光矢弦鸣 + 星芒和弦
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        tone(f, i * 0.055, 0.55, 'triangle', 0.18);
      });
      noise(0.04, 0.22, 0.16, 2200, 9000);
    } else if (kind === 'thunder') {
      noise(0, 1.25, 0.42, 40, 620);
      tone(72, 0, 0.9, 'sawtooth', 0.2, 34);
      noise(0.02, 0.18, 0.3, 1200, 5000);
    } else if (kind === 'heartbeat') {
      tone(68, 0, 0.18, 'sine', 0.38, 42);
      tone(58, 0.24, 0.22, 'sine', 0.30, 38);
      tone(220, 0.05, 0.65, 'sine', 0.08, 208);
    } else if (kind === 'shatter') {
      // 灵魂宝石剧烈碎裂：裂纹脆响 -> 高频晶屑爆散 -> 寂静余震
      tone(1661, 0.12, 0.09, 'triangle', 0.22, 1100);
      tone(1480, 0.32, 0.08, 'triangle', 0.24, 920);
      noise(0.65, 0.65, 0.48, 2000, 11000);
      [2349, 1975, 1760, 1396, 1174, 880].forEach((f, i) => {
        tone(f, 0.65 + i * 0.035, 0.42, 'sine', 0.2, f * 0.62);
      });
      tone(98, 0.65, 1.3, 'sine', 0.32, 36);
    } else if (kind === 'rewind') {
      // 时之盾暴力倒流：加速逆转齿轮 + 升调时空撕裂
      for (let i = 0; i < 12; i++) {
        const dt = i * Math.max(0.035, 0.11 - i * 0.006);
        tone(520 + i * 75, dt, 0.05, 'square', 0.14);
      }
      tone(160, 0.15, 1.35, 'sawtooth', 0.16, 980);
      noise(0.2, 1.1, 0.22, 900, 6500);
    } else if (kind === 'dawn') {
      [[523.25, 0], [659.25, 0.25], [783.99, 0.5], [987.77, 0.78]].forEach(([f, t]) => {
        tone(f, t, 1.2, 'sine', 0.19);
      });
    }
  },

  // ------------------- CG 剧场控制（开播 / 推进 / 关闭 / 归档） -------------------
  playCurrentAct() {
    const arc = this.ensureSave();
    if (arc.stage >= this.ACTS.length) return Promise.resolve();
    return this.playAct(arc.stage, false);
  },

  playAct(actIdx, isReplay = false) {
    const act = this.ACTS[actIdx];
    if (!act) return Promise.resolve();
    return new Promise(resolve => {
      const ov = document.getElementById('madoka-cg');
      const cvs = document.getElementById('madoka-cg-canvas');
      if (!ov || !cvs) { resolve(); return; }
      if (typeof UI !== 'undefined' && UI.isOpen && UI.isOpen('madoka-modal')) UI.close('madoka-modal');

      cvs.width = this.CW;
      cvs.height = this.CH;
      const g = cvs.getContext('2d');
      g.imageSmoothingEnabled = false;

      // 暂时压低日常治愈 BGM，让悲剧氛围与专属音效完全沉浸
      if (typeof BGM !== 'undefined' && BGM.master && BGM.ctx) {
        this._prevBgmDucked = BGM.ducked;
        BGM.ducked = true;
        if (BGM.applyVolume) BGM.applyVolume();
      }

      this._active = {
        act, actIdx, isReplay, resolve,
        beatIdx: 0,
        prevCgKey: null,
        startT: performance.now() / 1000,
        beatStartT: performance.now() / 1000,
        ctx: g,
      };
      this._initShards();
      if (this._preloadActCgs) this._preloadActCgs(actIdx);

      const tEl = document.getElementById('mk-title');
      if (tEl) tEl.textContent = act.title;
      ov.classList.remove('hidden');
      this._applyBeat(0);

      const loop = () => {
        if (!this._active) return;
        const now = performance.now() / 1000;
        const t = now - this._active.startT;
        const bt = now - this._active.beatStartT;
        const beat = this._active.act.beats[this._active.beatIdx];
        this.renderScene(this._active.ctx, this._active.actIdx, beat.fx, t, bt, beat.cg, this._active.prevCgKey);
        this._raf = requestAnimationFrame(loop);
      };
      cancelAnimationFrame(this._raf);
      this._raf = requestAnimationFrame(loop);
    });
  },

  _initShards() {
    this._shards = Array.from({ length: 68 }, (_, i) => {
      const ang = (i / 68) * Math.PI * 2 + ((i * 19) % 10) * 0.04;
      const spd = 65 + (i * 37) % 210;
      const col = i % 4 === 0 ? '#ffffff' : i % 3 === 0 ? '#ff6ea8' : i % 2 === 0 ? '#3a1650' : '#180824';
      return { ang, spd, sz: 2 + (i % 4), col, rot: (i % 7) * 0.4 };
    });
  },

  _applyBeat(idx) {
    const a = this._active;
    if (!a) return;
    const oldBeat = a.act.beats[a.beatIdx];
    const nextBeat = a.act.beats[idx];
    a.prevCgKey = (oldBeat && oldBeat.cg && oldBeat.cg !== (nextBeat && nextBeat.cg)) ? oldBeat.cg : a.prevCgKey;
    a.beatIdx = idx;
    a.beatStartT = performance.now() / 1000;
    const beat = nextBeat;
    const box = document.getElementById('mk-box');
    const spk = document.getElementById('mk-speaker');
    const txt = document.getElementById('mk-text');
    const prog = document.getElementById('mk-prog');
    const pWrap = document.getElementById('mk-portrait-wrap');
    const pImg = document.getElementById('mk-portrait');

    if (prog) prog.textContent = `${idx + 1} / ${a.act.beats.length}`;
    if (beat.fx === 'bad_end_card') {
      if (box) box.classList.add('mk-card-mode');
      if (pWrap) pWrap.classList.add('hidden');
      if (spk) spk.textContent = 'BAD END';
      if (txt) txt.textContent = '（点击画面或按 E 继续……）';
    } else {
      if (box) box.classList.remove('mk-card-mode');
      if (spk) {
        spk.textContent = beat.speaker || '';
        spk.dataset.who = beat.speaker.includes('圆') ? 'madoka' : beat.speaker.includes('焰') ? 'homura' : 'narr';
      }
      if (txt) txt.textContent = beat.text || '';
      if (pWrap && pImg) {
        // 640×360 舞台本身已完整呈现大幅像素重绘立绘电影构图，底部字幕栏保持无遮挡宽银幕体验
        pWrap.classList.add('hidden');
      }
    }
    if (beat.sfx) this.playSfx(beat.sfx);
  },

  advance() {
    const a = this._active;
    if (!a) return;
    if (a.beatIdx + 1 < a.act.beats.length) {
      this._applyBeat(a.beatIdx + 1);
    } else {
      this.close(true);
    }
  },

  close(completed) {
    const a = this._active;
    if (!a) return;
    cancelAnimationFrame(this._raf);
    this._active = null;
    const ov = document.getElementById('madoka-cg');
    if (ov) ov.classList.add('hidden');
    if (typeof BGM !== 'undefined') {
      BGM.ducked = this._prevBgmDucked;
      if (BGM.applyVolume) BGM.applyVolume();
    }

    if (completed && !a.isReplay) {
      const arc = this.ensureSave();
      if (!arc.seen.includes(a.actIdx)) arc.seen.push(a.actIdx);
      if (arc.stage === a.actIdx) {
        arc.stage = Math.min(this.ACTS.length, arc.stage + 1);
        arc.activeToday = false;
      }
      // 第四幕 Bad End 完成后赠送永久纪念遗物「褪色的粉红丝带」
      if (a.actIdx === 3 && !arc.ribbonGiven) {
        arc.ribbonGiven = true;
        Save.data.bag.madoka_ribbon = (Save.data.bag.madoka_ribbon || 0) + 1;
        setTimeout(() => {
          if (typeof UI !== 'undefined') {
            UI.toast('🎀 获得了异界遗物【褪色的粉红丝带】（已永久珍藏在背包中）', 4600, Art.icons && Art.icons.madoka_ribbon);
          }
        }, 350);
      } else if (a.actIdx < 3) {
        setTimeout(() => {
          if (typeof UI !== 'undefined') {
            UI.toast(`⏳ 已记录「${a.act.title}」——在未来的某一天，时空裂隙或许还会再次出现……`, 3600);
          }
        }, 300);
      }
      Save.write();
    }
    if (a.resolve) a.resolve();
  },

  // ------------------- 菜单「时空裂隙」档案与沙漏弹窗 -------------------
  openArchiveModal() {
    const arc = this.ensureSave();
    const status = document.getElementById('mk-arch-status');
    const list = document.getElementById('mk-arch-list');
    const summonBtn = document.getElementById('mk-arch-summon');
    if (!status || !list) return;

    const actToday = this.currentOutdoorAct();
    if (arc.stage >= this.ACTS.length) {
      status.textContent = '✦ 已见证全部四幕（BAD END · 第 ?? 次轮回）——可随时点击下方重温任意一幕 CG 演出。';
    } else if (actToday) {
      status.textContent = `⏳ 裂隙开启中！两位异界少女此刻正停留在【${actToday.place}】，快去地图上寻找她们吧！`;
    } else {
      status.textContent = `✦ 当前轮回进度：${arc.stage} / 4。每日清晨有较低概率触发随机客串，或点击下方轻转沙漏立即引出下一幕。`;
    }

    if (summonBtn) {
      if (arc.stage >= this.ACTS.length) {
        summonBtn.classList.add('hidden');
      } else {
        summonBtn.classList.remove('hidden');
        summonBtn.textContent = actToday
          ? `✦ 她们已在【${actToday.place}】等待（立即传送查看）`
          : `⏳ 拨动沙漏 · 召唤【${this.ACTS[arc.stage].code}】到小镇`;
      }
    }

    list.innerHTML = '';
    this.ACTS.forEach((act, idx) => {
      const seen = arc.seen.includes(idx) || arc.stage > idx;
      const row = document.createElement('div');
      row.className = 'mk-arch-row' + (seen ? ' unlocked' : '');
      const info = document.createElement('div');
      info.className = 'mk-arch-info';
      const ttl = document.createElement('div');
      ttl.className = 'mk-arch-ttl';
      ttl.textContent = seen ? act.title : `${act.code} · ？？？`;
      const sub = document.createElement('div');
      sub.className = 'muted small';
      sub.textContent = seen ? `出现地点：${act.place}` : '尚未在小镇的时空裂隙中相遇……';
      info.append(ttl, sub);

      const btn = document.createElement('button');
      btn.className = seen ? 'btn alt' : 'btn alt disabled';
      btn.textContent = seen ? '▶ 重温 CG' : '🔒 未解锁';
      btn.disabled = !seen;
      if (seen) {
        btn.onclick = () => this.playAct(idx, true);
      }
      row.append(info, btn);
      list.appendChild(row);
    });

    if (typeof UI !== 'undefined') UI.open('madoka-modal');
  },

  handleSummonClick() {
    const actToday = this.currentOutdoorAct();
    if (actToday) {
      if (typeof UI !== 'undefined') UI.close('madoka-modal');
      // 温和地把玩家送到对应户外地标附近方便直接对话
      if (typeof Game !== 'undefined') {
        const dest = { x: actToday.pos.madoka.x + 12, y: actToday.pos.madoka.y + 34, dir: 'up' };
        if (Game.map && Game.map.name !== 'outdoor') {
          Game.changeScene('outdoor', dest);
        } else {
          Game.player.x = dest.x; Game.player.y = dest.y; Game.player.dir = 'up';
          Game.camX = dest.x; Game.camY = dest.y;
          UI.toast(`已来到【${actToday.place}】，走近按 E 即可触发剧情 ✨`, 2800);
        }
      }
      return;
    }
    if (this.summonNextAct()) {
      this.openArchiveModal();
    }
  },

  // =====================================================================
  //  640×360 纯像素动态 CG 演出渲染引擎（Bayer 4×4 抖动 + 新房/狗咖喱视觉）
  // =====================================================================
  _bayerSky(g, W, H, bands, block = 2) {
    const n = bands.length - 1;
    for (let y = 0; y < H; y += block) {
      const f = (y / Math.max(1, H - 1)) * n;
      const i = Math.min(n - 1, Math.floor(f));
      const frac = f - i;
      const cA = bands[i], cB = bands[i + 1];
      if (frac < 0.08) {
        g.fillStyle = cA; g.fillRect(0, y, W, block);
      } else if (frac > 0.92) {
        g.fillStyle = cB; g.fillRect(0, y, W, block);
      } else {
        g.fillStyle = cA; g.fillRect(0, y, W, block);
        g.fillStyle = cB;
        const by = (y / block) & 3;
        const row = this.BAYER4[by];
        for (let x = 0; x < W; x += block) {
          if (frac * 16 > row[(x / block) & 3]) g.fillRect(x, y, block, block);
        }
      }
    }
  },

  _pxCircle(g, cx, cy, r, col) {
    g.fillStyle = col;
    const r2 = r * r;
    const ri = Math.ceil(r);
    for (let dy = -ri; dy <= ri; dy++) {
      const dx = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)));
      g.fillRect(Math.round(cx - dx), Math.round(cy + dy), dx * 2 + 1, 1);
    }
  },

  _pxRing(g, cx, cy, r, thick, col, dashed = false, phase = 0) {
    g.fillStyle = col;
    const steps = Math.max(24, Math.round(r * 4));
    for (let i = 0; i < steps; i++) {
      if (dashed && ((i + Math.floor(phase * 12)) % 6) >= 3) continue;
      const a = (i / steps) * Math.PI * 2;
      const x = Math.round(cx + Math.cos(a) * r);
      const y = Math.round(cy + Math.sin(a) * r);
      g.fillRect(x, y, thick, thick);
    }
  },

  _pxGear(g, cx, cy, r, teeth, ang, col, hiCol) {
    g.fillStyle = col;
    this._pxRing(g, cx, cy, r * 0.82, Math.max(3, Math.round(r * 0.14)), col);
    this._pxRing(g, cx, cy, r * 0.34, Math.max(2, Math.round(r * 0.1)), col);
    // 轮辐
    for (let k = 0; k < 6; k++) {
      const a = ang + (k / 6) * Math.PI * 2;
      for (let d = r * 0.34; d <= r * 0.82; d += 2) {
        g.fillStyle = (d < r * 0.58 && hiCol) ? hiCol : col;
        g.fillRect(Math.round(cx + Math.cos(a) * d) - 1, Math.round(cy + Math.sin(a) * d) - 1, 3, 3);
      }
    }
    // 轮齿
    for (let k = 0; k < teeth; k++) {
      const a = ang + (k / teeth) * Math.PI * 2;
      const tx = Math.round(cx + Math.cos(a) * (r * 0.96));
      const ty = Math.round(cy + Math.sin(a) * (r * 0.96));
      g.fillStyle = hiCol && k % 3 === 0 ? hiCol : col;
      g.fillRect(tx - 3, ty - 3, 6, 6);
    }
  },

  // 魔女结界符文圆阵（剧团狗咖喱风几何像素环）
  _drawWitchRune(g, cx, cy, r, t, alpha = 0.65, col = '#ff4870') {
    g.save();
    g.globalAlpha = alpha;
    this._pxRing(g, cx, cy, r, 2, col, false, t);
    this._pxRing(g, cx, cy, r * 0.82, 2, col, true, t * 1.4);
    this._pxRing(g, cx, cy, r * 0.54, 1, '#ffd0dc', true, -t * 1.8);
    // 12 枚伪魔女文字像素符印
    for (let i = 0; i < 12; i++) {
      const a = t * 0.35 + (i / 12) * Math.PI * 2;
      const rx = Math.round(cx + Math.cos(a) * r * 0.68);
      const ry = Math.round(cy + Math.sin(a) * r * 0.68);
      g.fillStyle = i % 2 ? col : '#ffb0c4';
      g.fillRect(rx - 2, ry - 4, 4, 2);
      g.fillRect(rx - 1, ry - 2, 2, 6);
      g.fillRect(rx - 3 + (i % 3), ry + 1, 5, 2);
    }
    g.restore();
  },

  // 像素精绘：晓美焰「时之盾」（支持正常流沙 / 暴力逆转倒流！）
  _drawTimeShield(g, cx, cy, R, t, reverse = false, mono = false) {
    const rim = mono ? '#c8c4d4' : '#c6bede';
    const rimDark = mono ? '#4a4656' : '#4a3e68';
    const plate = mono ? '#22202a' : '#261e38';
    const gold = mono ? '#b8b4c4' : '#e6bc64';
    const sandCol = mono ? '#908ca0' : (reverse ? '#e8c4ff' : '#3a2c4e');

    this._pxCircle(g, cx, cy, R + 4, '#120c1c');
    this._pxCircle(g, cx, cy, R, rim);
    this._pxCircle(g, cx, cy, R - 5, rimDark);
    this._pxCircle(g, cx, cy, R - 9, plate);

    // 盾面 4 组联动齿轮
    const dir = reverse ? -1 : 1;
    const spd = reverse ? 5.6 : 0.7;
    this._pxGear(g, cx - R * 0.42, cy - R * 0.25, R * 0.26, 10, t * spd * dir, rimDark, gold);
    this._pxGear(g, cx + R * 0.42, cy + R * 0.25, R * 0.26, 10, -t * spd * dir, rimDark, gold);
    this._pxGear(g, cx + R * 0.36, cy - R * 0.34, R * 0.18, 8, t * spd * 1.4 * dir, '#5e5080', rim);
    this._pxGear(g, cx - R * 0.36, cy + R * 0.34, R * 0.18, 8, -t * spd * 1.4 * dir, '#5e5080', rim);

    // 盾缘 12 刻度宝石
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + (reverse ? -t * 1.6 : 0);
      const gx = Math.round(cx + Math.cos(a) * (R - 3));
      const gy = Math.round(cy + Math.sin(a) * (R - 3));
      g.fillStyle = i % 3 === 0 ? gold : '#ffffff';
      g.fillRect(gx - 2, gy - 2, 4, 4);
    }

    // 中央沙漏玻璃腔
    const hw = Math.round(R * 0.26), hh = Math.round(R * 0.56);
    g.fillStyle = gold;
    g.fillRect(cx - hw - 3, cy - hh - 4, (hw + 3) * 2, 4);
    g.fillRect(cx - hw - 3, cy + hh, (hw + 3) * 2, 4);
    for (let y = -hh; y <= hh; y++) {
      const w = Math.max(3, Math.round(Math.abs(y / hh) * hw));
      g.fillStyle = '#181028';
      g.fillRect(cx - w, cy + y, w * 2, 1);
      g.fillStyle = rim;
      g.fillRect(cx - w - 1, cy + y, 1, 1);
      g.fillRect(cx + w, cy + y, 1, 1);
      // 上下沙堆（逆流时向上汇集，平时向下流逝）
      const fillTop = reverse ? 0.72 : 0.35;
      const fillBot = reverse ? 0.35 : 0.78;
      if (y < 0 && (-y / hh) < fillTop) {
        g.fillStyle = sandCol; g.fillRect(cx - w + 1, cy + y, Math.max(1, w * 2 - 2), 1);
      }
      if (y > 0 && (y / hh) > (1 - fillBot)) {
        g.fillStyle = sandCol; g.fillRect(cx - w + 1, cy + y, Math.max(1, w * 2 - 2), 1);
      }
    }
    // 流动的沙粒细线
    for (let k = 0; k < 12; k++) {
      const ph = ((t * (reverse ? -3.8 : 1.4) + k * 0.13) % 1 + 1) % 1;
      const sy = Math.round(cy - hh * 0.7 + ph * hh * 1.4);
      const sx = cx + ((k % 3) - 1);
      g.fillStyle = reverse ? '#fff0ff' : gold;
      g.fillRect(sx, sy, 2, 2);
    }
  },

  // 像素精绘：鹿目圆「水滴形灵魂宝石」（corruption 0..1 控制紫黑浊化度，crack 0..1 控制裂纹扩散）
  _drawSoulGem(g, cx, cy, scale, corruption, crack, t) {
    const rx = Math.round(28 * scale), ry = Math.round(38 * scale);
    // 外发光晕
    const glowA = (1 - corruption * 0.75) * (0.28 + 0.1 * Math.sin(t * 4));
    if (glowA > 0.04) {
      g.save();
      g.globalAlpha = glowA;
      this._pxCircle(g, cx, cy, rx * 1.65, '#ff78b4');
      this._pxCircle(g, cx, cy, rx * 1.25, '#ffc4de');
      g.restore();
    }
    // 上下金色巴洛克冠饰底座
    const gw = Math.round(rx * 0.85), gh = Math.round(11 * scale);
    g.fillStyle = '#c89b44';
    g.fillRect(cx - gw, cy - ry - gh + 4, gw * 2, gh);
    g.fillRect(cx - gw, cy + ry - 4, gw * 2, gh);
    g.fillStyle = '#ffe498';
    g.fillRect(cx - gw + 3, cy - ry - gh + 6, gw * 2 - 6, 3);
    g.fillRect(cx - gw + 3, cy + ry - 2, gw * 2 - 6, 3);
    g.fillStyle = '#5e421c';
    g.fillRect(cx - Math.round(rx * 0.3), cy - ry - gh - 4, Math.round(rx * 0.6), 5);

    // 蛋形晶体主体 + 逐像素浊化黑雾蔓延
    const block = 2;
    for (let dy = -ry; dy <= ry; dy += block) {
      const ny = dy / ry;
      const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - ny * ny)));
      for (let dx = -hw; dx <= hw; dx += block) {
        const nx = dx / Math.max(1, rx);
        const edge = Math.hypot(nx, ny);
        // 浊化由底部与核心向上翻涌
        const wave = Math.sin(nx * 5 + t * 2.4) * 0.09 + Math.cos(ny * 4 - t * 1.8) * 0.07;
        const heightFromBot = (1 - ny) * 0.5; // 0=底, 1=顶
        const darkThreshold = corruption * 1.15 - 0.05 + wave;
        let col;
        if (edge > 0.91) {
          col = '#2a1632';
        } else if (heightFromBot < darkThreshold) {
          const deep = (darkThreshold - heightFromBot) * 2.2;
          col = deep > 0.55 ? '#0d0616' : deep > 0.25 ? '#261038' : '#4a1c5e';
        } else {
          // 澄澈樱粉切面与高光
          const hi = (nx < -0.15 && ny < -0.1) ? 1 : 0;
          col = hi ? '#ffd8ec' : edge > 0.72 ? '#d84c88' : '#ff86ba';
        }
        g.fillStyle = col;
        g.fillRect(cx + dx, cy + dy, block, block);
      }
    }
    // 残存微光火花（高浊化时顶部一点挣扎的粉星）
    if (corruption > 0.7 && corruption < 0.99 && crack < 0.8) {
      const blink = Math.sin(t * 9) > -0.2;
      if (blink) {
        g.fillStyle = '#fff0f8';
        g.fillRect(cx - 2, cy - Math.round(ry * 0.45), 4, 4);
        g.fillStyle = '#ff88bc';
        g.fillRect(cx - 4, cy - Math.round(ry * 0.45) + 1, 8, 2);
      }
    }
    // 顶部星芒高光
    if (corruption < 0.85) {
      g.fillStyle = '#ffffff';
      g.fillRect(cx - Math.round(rx * 0.42), cy - Math.round(ry * 0.45), 4, 8);
      g.fillRect(cx - Math.round(rx * 0.48), cy - Math.round(ry * 0.38), 8, 2);
    }
    // 浊化黑烟丝缕向上飘逸
    if (corruption > 0.35) {
      g.fillStyle = 'rgba(26,10,42,0.75)';
      for (let k = 0; k < 10; k++) {
        const ph = (t * 0.7 + k * 0.17) % 1;
        const sx = Math.round(cx + Math.sin(ph * 6 + k) * rx * 0.9);
        const sy = Math.round(cy + ry * 0.3 - ph * ry * 1.9);
        g.fillRect(sx, sy, 4, 4);
      }
    }
    // 裂纹动画（第四幕碎裂前夕，炽白紫裂痕自中心迅速撕裂整颗宝石！）
    if (crack > 0) {
      const branches = [
        [0, 0, -14, -22], [0, 0, 18, -16], [0, 0, -20, 10],
        [0, 0, 16, 20], [-14, -22, -24, -8], [18, -16, 26, 4], [0, 0, 4, -34],
      ];
      const count = Math.ceil(branches.length * Math.min(1, crack));
      for (let i = 0; i < count; i++) {
        const [x0, y0, x1, y1] = branches[i];
        const seg = Math.min(1, crack * branches.length - i);
        const steps = 14;
        for (let s = 0; s <= Math.floor(steps * seg); s++) {
          const f = s / steps;
          const jx = (s % 2 ? 1 : -1) * 1.5;
          const px = Math.round(cx + (x0 + (x1 - x0) * f) * scale + jx);
          const py = Math.round(cy + (y0 + (y1 - y0) * f) * scale);
          g.fillStyle = '#ffffff';
          g.fillRect(px, py, 2, 2);
          g.fillStyle = '#ff7cb8';
          g.fillRect(px + 2, py, 1, 2);
        }
      }
    }
  },

  // 像素精绘：鹿目圆的蔷薇魔法长弓 + 齐射光矢
  _drawRoseBowAndArrows(g, ox, oy, t) {
    // 蔷薇弓身（弧形发光粉枝）
    for (let i = -28; i <= 28; i++) {
      const f = i / 28;
      const x = Math.round(ox + (1 - f * f) * 16);
      const y = Math.round(oy + i * 1.3);
      g.fillStyle = '#ff68a2'; g.fillRect(x - 1, y, 3, 2);
      g.fillStyle = '#ffe0f0'; g.fillRect(x, y, 1, 2);
    }
    // 弓弦
    g.fillStyle = 'rgba(255,232,248,0.85)';
    g.fillRect(ox - 1, oy - 36, 1, 72);
    // 弓端绽放的小玫瑰花苞
    this._pxCircle(g, ox + 1, oy - 36, 4, '#ff4888');
    this._pxCircle(g, ox + 1, oy + 36, 4, '#ff4888');
    this._pxCircle(g, ox + 1, oy - 36, 2, '#ffd0e4');
    // 多支向右上风暴夜空激射的粉红魔法光矢
    for (let k = 0; k < 7; k++) {
      const ph = ((t * 1.35 + k * 0.16) % 1);
      const ax = Math.round(ox + 18 + ph * 340);
      const ay = Math.round(oy - 14 - ph * 210 + (k - 3) * 11);
      const len = 34 + (k % 3) * 12;
      for (let s = 0; s < len; s += 2) {
        const px = ax - Math.round(s * 0.84);
        const py = ay + Math.round(s * 0.54);
        g.fillStyle = s < 8 ? '#ffffff' : s < 20 ? '#ff98c8' : 'rgba(255,96,164,0.55)';
        g.fillRect(px, py, s < 8 ? 3 : 2, s < 8 ? 3 : 2);
      }
      // 箭头星芒
      g.fillStyle = '#ffffff';
      g.fillRect(ax - 3, ay, 7, 1); g.fillRect(ax, ay - 3, 1, 7);
    }
  },

  // 绘制剧团狗咖喱风悬浮巴洛克剪影与黑红玫瑰（第三幕风暴天空）
  _drawInuCurrySky(g, W, t) {
    // 漂浮倒置的哥特尖拱剪影
    for (let i = 0; i < 4; i++) {
      const gx = Math.round(((i * 185 + t * (14 + i * 3)) % (W + 140)) - 70);
      const gy = 36 + (i % 2) * 32 + Math.round(Math.sin(t * 1.4 + i) * 6);
      g.fillStyle = 'rgba(22,6,20,0.72)';
      g.fillRect(gx - 22, gy, 44, 54);
      g.fillStyle = 'rgba(130,18,48,0.45)';
      g.fillRect(gx - 12, gy + 10, 24, 34);
      g.fillStyle = '#ff4870';
      g.fillRect(gx - 24, gy, 48, 2);
      g.fillRect(gx - 1, gy + 10, 2, 34);
    }
    // 巨大半透明暗红转动齿轮
    g.save();
    g.globalAlpha = 0.35;
    this._pxGear(g, 510, 74, 72, 16, -t * 0.45, '#520c22', '#b8244a');
    this._pxGear(g, 118, 92, 54, 12, t * 0.55, '#420a1c', '#981e3e');
    g.restore();
    // 飘散的黑红像素玫瑰瓣
    for (let k = 0; k < 18; k++) {
      const px = Math.round(((k * 47 - t * (55 + (k % 4) * 18)) % (W + 40) + W + 40) % (W + 40) - 20);
      const py = Math.round(24 + ((k * 31 + Math.sin(t * 2 + k) * 28) % 210));
      g.fillStyle = k % 3 === 0 ? '#ff3c6a' : '#2a0818';
      g.fillRect(px, py, 5, 3);
      g.fillStyle = '#ff98b4';
      g.fillRect(px + 1, py, 2, 1);
    }
  },

  // 博物馆级像素重绘立绘舞台渲染器（支持电影级特写构图、镜像翻转、氛围调色滤镜、新房风斜切分镜裁切！）
  _drawBustStage(g, key, cx, botY, scale = 0.88, opts = {}) {
    const im = this._imgs[key];
    if (!im || !im.complete || !im.naturalWidth) return;
    const dw = Math.round(im.naturalWidth * scale);
    const dh = Math.round(im.naturalHeight * scale);
    const dx = Math.round(cx - dw / 2);
    const dy = Math.round(botY - dh);
    g.save();
    if (opts.clipPoly) {
      g.beginPath();
      opts.clipPoly.forEach(([px, py], i) => i === 0 ? g.moveTo(px, py) : g.lineTo(px, py));
      g.closePath();
      g.clip();
    }
    g.globalAlpha = opts.alpha !== undefined ? opts.alpha : 1;
    g.imageSmoothingEnabled = false;
    if (opts.filter) g.filter = opts.filter;
    if (opts.flipX) {
      g.translate(cx * 2, 0);
      g.scale(-1, 1);
    }
    g.drawImage(im, dx, dy, dw, dh);
    g.restore();
  },

  // 绘制斜切速度线 / 情感聚焦放射线（增强每个动作 CG 的动感与演出张力！）
  _drawSpeedLines(g, cx, cy, col, count, t, alpha = 0.25) {
    g.save();
    g.globalAlpha = alpha;
    g.strokeStyle = col;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.sin(t * 1.4 + i) * 0.04;
      const r0 = 135 + ((i * 29) % 55);
      const r1 = 380;
      g.lineWidth = (i % 3 === 0) ? 2 : 1;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      g.stroke();
    }
    g.restore();
  },

  // 铺满 640×360 绘制独立像素动作 CG（带轻微呼吸推拉镜 + 无缝淡入切镜！）
  _drawActionCG(g, cgKey, prevKey, bt, t) {
    const W = this.CW, H = this.CH;
    const drawCover = (im, alpha, drift) => {
      if (!im || !im.complete || !im.naturalWidth) return;
      const sc = Math.max(W / im.naturalWidth, H / im.naturalHeight) * (1 + drift);
      const dw = Math.round(im.naturalWidth * sc);
      const dh = Math.round(im.naturalHeight * sc);
      const dx = Math.round((W - dw) / 2);
      const dy = Math.round((H - dh) / 2);
      g.save();
      g.globalAlpha = alpha;
      g.imageSmoothingEnabled = false;
      g.drawImage(im, dx, dy, dw, dh);
      g.restore();
    };
    const fade = Math.min(1, bt / 0.42);
    if (prevKey && prevKey !== cgKey && this._cgReady && this._cgReady[prevKey] && fade < 1) {
      drawCover(this._cgImgs[prevKey], 1, 0.015);
    }
    const drift = Math.sin(t * 0.45) * 0.012 + 0.014;
    drawCover(this._cgImgs[cgKey], fade, drift);
  },

  // 叠加在独立像素动作 CG 之上的动态粒子/特效层（花瓣 / 凝固雨丝 / 时停波 / 碎裂白闪 / 倒流扫线）
  _drawActionVfx(g, actIdx, fx, t, bt) {
    const W = this.CW, H = this.CH;
    if (actIdx === 0) {
      if (fx === 'rune_flicker') this._drawWitchRune(g, 320, 128, 86, t, 0.42 + 0.2 * Math.sin(t * 9), '#ff3868');
      for (let i = 0; i < 20; i++) {
        const px = Math.round(((i * 67 + t * (26 + (i % 3) * 10)) % (W + 20)) - 10);
        const py = Math.round(((i * 41 + t * (16 + (i % 4) * 5)) % H));
        g.fillStyle = i % 3 === 0 ? '#ffe6f0' : '#ff98bc';
        g.fillRect(px, py, 4, 2);
      }
      if (fx === 'sunset_fade') {
        for (let i = 0; i < 32; i++) {
          const ph = (t * 0.45 + i * 0.13) % 1;
          g.fillStyle = i % 2 ? '#ffa6cc' : '#c69eff';
          g.fillRect(Math.round(140 + ((i * 83) % 360)), Math.round(330 - ph * 240), 3, 3);
        }
      }
    } else if (actIdx === 1) {
      const isStop = (fx === 'time_stop' || fx === 'time_stop_whisper');
      for (const r of this._rain) {
        const ry = isStop ? r.y : ((r.y + t * r.spd) % H);
        const rx = isStop ? r.x : ((r.x - t * 68) % W + W) % W;
        g.fillStyle = isStop ? '#eef0fa' : 'rgba(182,210,248,0.48)';
        g.fillRect(Math.round(rx), Math.round(ry), isStop ? 2 : 1, isStop ? 4 : r.len);
      }
      if (fx === 'time_stop' && bt < 0.55) this._pxRing(g, 320, 176, bt * 480, 4, 'rgba(240,238,255,0.85)');
    } else if (actIdx === 2) {
      if ((fx === 'walpurgis_storm' || fx === 'storm_climax' || fx === 'homura_desperate') && Math.sin(t * 4.7) > 0.85) {
        g.fillStyle = 'rgba(255,190,210,0.22)'; g.fillRect(0, 0, W, H);
      }
      for (const r of this._rain) {
        const rx = ((r.x - t * 210) % W + W) % W;
        const ry = (r.y + t * 170) % H;
        g.fillStyle = 'rgba(255,150,180,0.42)';
        g.fillRect(Math.round(rx), Math.round(ry), 4, 2);
      }
      if (fx === 'storm_climax' && bt > 0.35) {
        g.fillStyle = `rgba(255,230,242,${Math.min(0.65, (bt - 0.35) * 0.45).toFixed(3)})`;
        g.fillRect(0, 0, W, H);
      }
    } else if (actIdx === 3) {
      if (fx === 'gem_shatter' && bt >= 0.65) {
        const dt = bt - 0.65;
        for (const s of this._shards) {
          const sx = Math.round(320 + Math.cos(s.ang) * s.spd * dt);
          const sy = Math.round(166 + Math.sin(s.ang) * s.spd * dt + dt * dt * 110);
          const a = Math.max(0, 1 - dt * 0.65);
          if (a > 0.02) { g.save(); g.globalAlpha = a; g.fillStyle = s.col; g.fillRect(sx, sy, s.sz * 2, s.sz); g.restore(); }
        }
        if (dt < 0.42) { g.fillStyle = `rgba(255,248,252,${(1 - dt / 0.42).toFixed(3)})`; g.fillRect(0, 0, W, H); }
      } else if (fx === 'time_rewind') {
        for (let i = 0; i < 48; i++) {
          const ph = ((t * 1.6 + i * 0.07) % 1);
          g.fillStyle = i % 3 === 0 ? '#fff0ff' : i % 2 === 0 ? '#c498ff' : '#ffd880';
          g.fillRect((i * 53) % W, Math.round(H - ph * H), 2, 6);
        }
        for (let k = 0; k < 6; k++) {
          g.fillStyle = k % 2 ? 'rgba(220,180,255,0.22)' : 'rgba(255,120,180,0.16)';
          g.fillRect(0, Math.round(((t * 320 + k * 63) % H)), W, 3);
        }
      } else {
        for (const a of this._ash) {
          g.fillStyle = a.col;
          g.fillRect(Math.round(((a.x + t * a.vx) % W + W) % W), Math.round((a.y + t * a.vy) % H), a.sz, a.sz);
        }
      }
    }
  },

  // 主场景渲染器：优先渲染每个动作专属的独立像素重绘 CG（并叠加动态特效）；未生成时优雅回退实时像素舞台！
  renderScene(g, actIdx, fx, t, bt, cgKey = null, prevCgKey = null) {
    const W = this.CW, H = this.CH;
    g.save();
    g.imageSmoothingEnabled = false;

    // 闪电/碎裂震屏微颤
    let shx = 0, shy = 0;
    if ((fx === 'walpurgis_storm' || fx === 'storm_climax') && Math.sin(t * 5.2) > 0.88) {
      shx = Math.round(Math.sin(t * 70) * 3); shy = Math.round(Math.cos(t * 62) * 2);
    } else if (fx === 'gem_shatter' && bt > 0.6 && bt < 1.15) {
      shx = Math.round(Math.sin(bt * 95) * 5); shy = Math.round(Math.cos(bt * 82) * 4);
    } else if (fx === 'time_rewind') {
      shx = Math.round(Math.sin(t * 48) * 1.5);
    }
    if (shx || shy) g.translate(shx, shy);

    // 若当前动作的独立像素重绘 CG 已就绪，直接呈现全屏动作 CG + 实时特效层！
    if (cgKey && fx !== 'bad_end_card' && this._cgReady && this._cgReady[cgKey]) {
      this._drawActionCG(g, cgKey, prevCgKey, bt, t);
      this._drawActionVfx(g, actIdx, fx, t, bt);
      g.fillStyle = 'rgba(6,4,12,0.22)';
      g.fillRect(0, 0, W, 16);
      g.fillRect(0, H - 14, W, 14);
      g.restore();
      return;
    }

    // ===============================================================
    //  第一幕：花海风车 · 每动作专属像素电影构图 CG（校服）
    // ===============================================================
    if (actIdx === 0) {
      const deepDusk = (fx === 'homura_guard' || fx === 'rune_flicker' || fx === 'homura_cold' || fx === 'sunset_fade');
      this._bayerSky(g, W, 224, deepDusk
        ? ['#22143a', '#5a2450', '#a63e58', '#dc7460', '#f4ae78']
        : ['#3a2858', '#7e3c68', '#d06268', '#f49a6c', '#ffd68c'], 2);
      this._pxCircle(g, 320, 182, 42, deepDusk ? '#ffc288' : '#ffe8aa');
      this._pxCircle(g, 320, 182, 28, '#fff6d4');
      // 夕阳深处若隐若现的魔女结界符文阵
      const runeA = fx === 'rune_flicker' ? (0.58 + 0.24 * Math.sin(t * 9)) : deepDusk ? 0.24 : 0.1;
      this._drawWitchRune(g, 320, 134, fx === 'rune_flicker' ? 104 : 82, t, runeA, '#ff3868');
      // 远山与剪影风车
      for (let x = 0; x < W; x += 2) {
        const mh = 192 - Math.round(Math.sin(x * 0.012) * 18 + Math.cos(x * 0.025) * 9);
        g.fillStyle = deepDusk ? '#3c2448' : '#4e325c'; g.fillRect(x, mh, 2, 230 - mh);
      }
      const wx = 104, wy = 148;
      g.fillStyle = '#382246';
      g.fillRect(wx - 16, wy, 32, 76); g.fillRect(wx - 20, wy + 52, 40, 26);
      g.fillStyle = '#5c345a'; g.fillRect(wx - 14, wy - 12, 28, 12);
      g.fillStyle = '#ffd688'; g.fillRect(wx - 4, wy + 18, 8, 10);
      for (let k = 0; k < 4; k++) {
        const a = t * 0.45 + k * Math.PI / 2;
        for (let d = 0; d < 46; d += 2) {
          g.fillStyle = '#2a1838';
          g.fillRect(Math.round(wx + Math.cos(a) * d) - 1, Math.round(wy + 4 + Math.sin(a) * d) - 1, 4, 4);
        }
      }
      // 浪漫花海坡地
      g.save(); g.translate(0, 216); this._bayerSky(g, W, H - 216, ['#5c6848', '#445440', '#2c3834'], 2); g.restore();
      const flCols = ['#ff88b2', '#ffd278', '#f6f0ff', '#c89eff', '#ff648c'];
      for (let i = 0; i < 110; i++) {
        const fx0 = (i * 59) % W, fy0 = 224 + (i * 37) % 128;
        g.fillStyle = flCols[i % flCols.length];
        g.fillRect(fx0 + Math.round(Math.sin(t * 2.2 + i) * 1.4), fy0, 3, 2);
      }

      const bobM = Math.round(Math.sin(t * 2.1) * 2);
      const bobH = Math.round(Math.sin(t * 1.8 + 1.2) * 1.5);
      // 每一幕动作不同机位与人物表情构图！
      if (fx === 'sunset_rift') {
        // 动作CG 1：远景暖阳 · 小圆合掌仰望风车花海特写，晓美焰安静立于右后方
        this._drawBustStage(g, 'homura_bust', 474, 378 + bobH, 0.78, { alpha: 0.92, filter: 'brightness(0.88)' });
        this._drawBustStage(g, 'madoka_bust', 246, 396 + bobM, 1.02, { filter: 'sepia(0.12) saturate(1.08)' });
      } else if (fx === 'sunset_talk') {
        // 动作CG 2：元气招手打招呼 · 鹿目圆眯眼欢笑大幅推近！
        this._drawSpeedLines(g, 280, 190, '#ffe8b8', 18, t, 0.22);
        this._drawBustStage(g, 'homura_bust', 488, 382 + bobH, 0.80, { alpha: 0.9, filter: 'brightness(0.86)' });
        this._drawBustStage(g, 'madoka_happy_bust', 268, 408 + bobM, 1.10, { filter: 'brightness(1.03)' });
      } else if (fx === 'homura_guard') {
        // 动作CG 3：晓美焰骤然踏前横护身前，大幅冷峻特写压迫感！
        this._drawBustStage(g, 'madoka_bust', 176, 382 + bobM, 0.80, { alpha: 0.78, filter: 'brightness(0.75)' });
        this._drawSpeedLines(g, 410, 170, '#c090ff', 22, t, 0.2);
        this._drawBustStage(g, 'homura_bust', 392, 424 + bobH, 1.22, { filter: 'contrast(1.08) brightness(0.95)' });
      } else if (fx === 'rune_flicker') {
        // 动作CG 4：夕阳暗红结界纹章高悬，晓美焰居中仰望冷峻侧眸
        this._drawBustStage(g, 'madoka_bust', 190, 386, 0.84, { alpha: 0.82, filter: 'brightness(0.8)' });
        this._drawBustStage(g, 'homura_bust', 420, 404 + bobH, 1.08, { filter: 'contrast(1.06)' });
      } else {
        // 动作CG 5：夕阳并肩回眸 -> 化作紫粉时空星尘渐渐消散
        const fadeA = fx === 'sunset_fade' ? Math.max(0.14, 1 - bt * 0.42) : 1;
        this._drawBustStage(g, 'madoka_bust', 228, 388 + bobM, 0.94, { alpha: fadeA });
        this._drawBustStage(g, 'homura_bust', 420, 388 + bobH, 0.94, { alpha: fadeA });
      }

      // 空间裂隙星尘 & 飘落夕阳花瓣
      const pCnt = fx === 'sunset_fade' ? 48 : 16;
      for (let i = 0; i < pCnt; i++) {
        const ph = (t * 0.45 + i * 0.13) % 1;
        const px = Math.round(110 + ((i * 83) % 420) + Math.sin(t * 2 + i) * 14);
        const py = Math.round(350 - ph * 260);
        g.fillStyle = i % 2 ? '#ffa6cc' : '#c69eff';
        g.fillRect(px, py, 3, 3);
      }
      for (let i = 0; i < 24; i++) {
        const px = Math.round(((i * 67 + t * (28 + (i % 3) * 10)) % (W + 20)) - 10);
        const py = Math.round(((i * 41 + t * (18 + (i % 4) * 5)) % H));
        g.fillStyle = i % 3 === 0 ? '#ffe6f0' : '#ff98bc';
        g.fillRect(px, py, 4, 2);
      }
    }

    // ===============================================================
    //  第二幕：云边大钟楼 · 逆转巨大齿轮、时之盾与新房风单色「时停」
    // ===============================================================
    else if (actIdx === 1) {
      const isStop = (fx === 'time_stop' || fx === 'time_stop_whisper');
      const gt = isStop ? 2.4 : t;
      this._bayerSky(g, W, 250, isStop
        ? ['#16161c', '#262630', '#383844', '#4a4a58']
        : ['#181c36', '#283052', '#3c466e', '#565c84'], 2);
      // 钟楼巨型逆转齿轮与钟面
      this._pxGear(g, 320, 128, 108, 18, -gt * 0.38, isStop ? '#30303a' : '#4a3d38', isStop ? '#747482' : '#c8a258');
      this._pxGear(g, 168, 86, 62, 12, gt * 0.62, isStop ? '#282832' : '#3a3034', isStop ? '#666674' : '#a88444');
      this._pxGear(g, 486, 98, 70, 14, gt * 0.52, isStop ? '#282832' : '#3a3034', isStop ? '#666674' : '#a88444');
      this._pxCircle(g, 320, 128, 52, isStop ? '#202028' : '#262238');
      this._pxRing(g, 320, 128, 52, 3, isStop ? '#a8a8b6' : '#e6c068');
      const handA = -gt * 0.55 - 1.2;
      for (let d = 0; d < 40; d += 2) {
        g.fillStyle = isStop ? '#e8e8f2' : '#ffe69e';
        g.fillRect(Math.round(320 + Math.cos(handA) * d), Math.round(128 + Math.sin(handA) * d), 3, 3);
      }
      for (let d = 0; d < 26; d += 2) {
        g.fillStyle = isStop ? '#c8c8d4' : '#e0a848';
        g.fillRect(Math.round(320 + Math.cos(handA * 0.12) * d), Math.round(128 + Math.sin(handA * 0.12) * d), 4, 4);
      }
      // 湿润石板广场地面
      g.fillStyle = isStop ? '#1a1a22' : '#222638';
      g.fillRect(0, 248, W, H - 248);
      for (let x = 0; x < W; x += 32) {
        g.fillStyle = isStop ? '#24242e' : '#2e344e';
        g.fillRect(x, 250, 30, 18); g.fillRect(x + 16, 272, 30, 22);
      }

      const bob = Math.round(Math.sin(t * 1.9) * 1.5);
      if (fx === 'rain_madoka') {
        // 动作CG 6：暮雨钟楼 · 鹿目圆忧郁回忆梦境特写
        this._drawBustStage(g, 'homura_bust', 476, 384, 0.80, { alpha: 0.78, filter: 'brightness(0.75)' });
        this._drawBustStage(g, 'madoka_bust', 268, 410 + bob, 1.10, { filter: 'saturate(0.88) brightness(0.92)' });
      } else if (fx === 'homura_shield') {
        // 动作CG 7：袖口闪现时之盾特写！（右侧大幅聚焦晓美焰 + 发光像素时之盾流沙！）
        this._drawBustStage(g, 'homura_bust', 238, 412 + bob, 1.12, { filter: 'brightness(0.9) contrast(1.06)' });
        this._drawWitchRune(g, 468, 184, 86, t * 1.3, 0.45, '#b894ff');
        this._drawTimeShield(g, 468, 184, 68, gt, false, false);
      } else if (isStop) {
        // 动作CG 8：新房风单色「时停」冻结雨幕！（小圆银灰彻底静止，唯独晓美焰步入前景带微紫色彩低语！）
        this._drawBustStage(g, 'madoka_bust', 184, 386, 0.86, { alpha: 0.7, filter: 'grayscale(1) brightness(0.68)' });
        g.save(); g.globalAlpha = 0.36;
        this._drawTimeShield(g, 320, 134, 68, gt, false, true);
        g.restore();
        const hx = fx === 'time_stop_whisper' ? 404 : 434;
        this._drawBustStage(g, 'homura_bust', hx, 420 + bob, fx === 'time_stop_whisper' ? 1.22 : 1.06, { filter: 'contrast(1.08) brightness(0.96)' });
      } else {
        // 动作CG 9：雨幕重临 / 淡入时空雨雾
        const fadeA = fx === 'rain_fade' ? Math.max(0.16, 1 - bt * 0.42) : 1;
        this._drawBustStage(g, 'madoka_bust', 228, 392 + bob, 0.96, { alpha: fadeA, filter: 'brightness(0.94)' });
        this._drawBustStage(g, 'homura_bust', 426, 392 - bob, 0.96, { alpha: fadeA, filter: 'brightness(0.9)' });
      }

      // 像素细雨 / 凝固晶莹雨滴
      for (const r of this._rain) {
        const ry = isStop ? r.y : ((r.y + t * r.spd) % H);
        const rx = isStop ? r.x : ((r.x - t * 68) % W + W) % W;
        if (isStop) {
          g.fillStyle = '#e6e8f4'; g.fillRect(Math.round(rx), Math.round(ry), 2, 4);
          g.fillStyle = '#ffffff'; g.fillRect(Math.round(rx), Math.round(ry), 1, 2);
        } else {
          g.fillStyle = 'rgba(176,204,244,0.52)'; g.fillRect(Math.round(rx), Math.round(ry), 1, r.len);
        }
      }
      if (fx === 'time_stop' && bt < 0.55) {
        this._pxRing(g, 320, 176, bt * 480, 4, 'rgba(240,238,255,0.85)');
      }
    }

    // ===============================================================
    //  第三幕：魔女之夜 · 绯红风暴、蔷薇弓齐射、新房斜切对峙与灵魂宝石浊化
    // ===============================================================
    else if (actIdx === 2) {
      this._bayerSky(g, W, 232, ['#160618', '#3c0c24', '#7a1432', '#b82848', '#52102c'], 2);
      this._drawInuCurrySky(g, W, t);
      // 暗红翻涌海面与栈桥剪影
      g.fillStyle = '#1c0a1e'; g.fillRect(0, 232, W, H - 232);
      for (let y = 236; y < H; y += 6) {
        const wOff = Math.round(Math.sin(t * 4 + y * 0.25) * 14);
        g.fillStyle = y % 12 === 0 ? '#5c1834' : '#320e24';
        g.fillRect(40 + wOff, y, W - 80, 2);
      }
      g.fillStyle = '#2a1826'; g.fillRect(120, 294, 400, 66);
      g.fillStyle = '#48283c';
      for (let y = 298; y < H; y += 10) g.fillRect(124, y, 392, 2);

      // 绯红落雷
      if ((fx === 'walpurgis_storm' || fx === 'storm_climax' || fx === 'homura_desperate') && Math.sin(t * 4.7) > 0.84) {
        g.fillStyle = 'rgba(255,190,210,0.22)'; g.fillRect(0, 0, W, H);
        let lx = 490; g.fillStyle = '#fff0f6';
        for (let ly = 0; ly < 236; ly += 8) { lx += ((ly * 17) % 13) - 6; g.fillRect(lx, ly, 4, 9); }
      }

      const bob = Math.round(Math.sin(t * 4.2) * 1.5);
      if (fx === 'madoka_bow') {
        // 动作CG 10：鹿目圆迎风坚定侧眸大幅特写 + 蔷薇魔法长弓 + 万道粉红光矢破空！！
        this._drawSpeedLines(g, 240, 175, '#ff88bc', 26, t, 0.28);
        this._drawBustStage(g, 'homura_side_bust', 92, 396 - bob, 0.78, { alpha: 0.78, filter: 'brightness(0.74)' });
        this._drawBustStage(g, 'madoka_side_bust', 238, 412 + bob, 1.14, { filter: 'brightness(1.05) contrast(1.04)' });
        this._drawRoseBowAndArrows(g, 370, 214, t);
      } else if (fx === 'homura_desperate' || fx === 'homura_plea') {
        // 动作CG 11：新房风剧场斜切双人对峙分镜！（左：含泪小圆 / 右：失态紧逼的晓美焰 + 时之盾！）
        g.fillStyle = 'rgba(14,4,18,0.52)'; g.fillRect(0, 0, W, H);
        // 左侧斜切：含泪魔法少女鹿目圆
        this._drawBustStage(g, 'madoka_sad_bust', 186, 408 + bob, 1.12, {
          clipPoly: [[0, 0], [356, 0], [276, H], [0, H]],
          filter: 'brightness(0.95)',
        });
        // 右侧斜切：举盾失态的魔法少女晓美焰
        this._drawBustStage(g, 'homura_side_bust', 462, 418 - bob, 1.18, {
          clipPoly: [[364, 0], [W, 0], [W, H], [284, H]],
          filter: 'contrast(1.08)',
        });
        // 炽亮紫红斜切分镜光缝
        g.save();
        g.strokeStyle = '#ff68a2'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(360, 0); g.lineTo(280, H); g.stroke();
        g.strokeStyle = '#ffffff'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(360, 0); g.lineTo(280, H); g.stroke();
        g.restore();
      } else if (fx === 'soulgem_cloud' || fx === 'madoka_tears') {
        // 动作CG 12：含泪护胸的小圆 + 巨幅紫黑浊化蔓延的灵魂宝石双焦点特写！
        g.fillStyle = 'rgba(12,4,20,0.62)'; g.fillRect(0, 0, W, H);
        this._drawBustStage(g, 'madoka_sad_bust', 204, 412 + bob, 1.14, { filter: 'brightness(0.92)' });
        this._drawWitchRune(g, 456, 174, 108, t * 1.4, 0.38, '#9a2868');
        const corr = fx === 'madoka_tears' ? 0.78 : Math.min(0.76, 0.3 + bt * 0.22);
        this._drawSoulGem(g, 456, 174, 1.48, corr, 0, t);
      } else {
        // 动作CG 13：魔女之夜双人魔法少女装栈桥迎战！
        this._drawBustStage(g, 'madoka_side_bust', 214, 404 + bob, 1.04, { filter: 'brightness(0.96)' });
        this._drawBustStage(g, 'homura_side_bust', 444, 408 - bob, 1.08, { filter: 'contrast(1.06)' });
        if (fx === 'walpurgis_warn') {
          this._pxRing(g, 496, 268, 42 + Math.sin(t * 6) * 4, 2, 'rgba(214,176,255,0.75)', true, t);
        }
      }

      // 狂风暴雨斜掠粒子
      for (const r of this._rain) {
        const rx = ((r.x - t * 210) % W + W) % W;
        const ry = (r.y + t * 170) % H;
        g.fillStyle = 'rgba(255,150,180,0.45)'; g.fillRect(Math.round(rx), Math.round(ry), 4, 2);
      }
      if (fx === 'storm_climax' && bt > 0.35) {
        g.fillStyle = `rgba(255,230,242,${Math.min(0.68, (bt - 0.35) * 0.45).toFixed(3)})`;
        g.fillRect(0, 0, W, H);
      }
    }

    // ===============================================================
    //  第四幕：BAD END · 破碎的灵魂宝石与第 N 次轮回
    // ===============================================================
    else if (actIdx === 3) {
      if (fx === 'gem_shatter') {
        // ★ 终幕名场面 1：漆黑灵魂宝石在暗夜中裂纹蔓延 -> 剧烈碎裂 -> 炽白闪光 -> 死寂！
        g.fillStyle = '#09040e'; g.fillRect(0, 0, W, H);
        if (bt < 0.72) {
          this._drawBustStage(g, 'madoka_sad_bust', 164, 412, 0.96, { alpha: 0.24, filter: 'grayscale(0.6) brightness(0.7)' });
          this._drawBustStage(g, 'homura_side_bust', 488, 412, 0.96, { alpha: 0.26, filter: 'grayscale(0.5) brightness(0.7)' });
          this._drawWitchRune(g, 320, 166, 114, t * 2, 0.32, '#6a1848');
          this._drawSoulGem(g, 320, 166, 1.65, 0.94, Math.min(1, bt / 0.65), t);
        } else {
          const dt = bt - 0.72;
          for (const s of this._shards) {
            const sx = Math.round(320 + Math.cos(s.ang) * s.spd * dt);
            const sy = Math.round(166 + Math.sin(s.ang) * s.spd * dt + dt * dt * 110);
            const a = Math.max(0, 1 - dt * 0.65);
            if (a > 0.02) {
              g.save(); g.globalAlpha = a; g.fillStyle = s.col;
              g.fillRect(sx, sy, s.sz * 2, s.sz); g.restore();
            }
          }
          if (dt < 0.7) this._pxRing(g, 320, 166, dt * 360, 3, 'rgba(255,180,214,0.85)');
          if (dt < 0.42) {
            g.fillStyle = `rgba(255,248,252,${(1 - dt / 0.42).toFixed(3)})`;
            g.fillRect(0, 0, W, H);
          }
        }
      } else if (fx === 'time_rewind') {
        // ★ 终幕名场面 2：晓美焰立于紫金逆流漩涡之中，巨型时之盾暴力逆转时光！！
        this._bayerSky(g, W, H, ['#080410', '#180c28', '#2a1242', '#10061a'], 2);
        this._drawWitchRune(g, 416, 168, 148, -t * 3.2, 0.4, '#b888ff');
        this._drawSpeedLines(g, 416, 168, '#d4a6ff', 28, -t * 2, 0.24);
        this._drawBustStage(g, 'homura_side_bust', 208, 418, 1.18, { filter: 'contrast(1.1) brightness(0.96)' });
        this._drawTimeShield(g, 434, 174, 96, t, true, false);
        for (let i = 0; i < 64; i++) {
          const ph = ((t * 1.6 + i * 0.07) % 1);
          g.fillStyle = i % 3 === 0 ? '#fff0ff' : i % 2 === 0 ? '#c498ff' : '#ffd880';
          g.fillRect((i * 53) % W, Math.round(H - ph * H), 2, 6);
        }
        for (let k = 0; k < 6; k++) {
          g.fillStyle = k % 2 ? 'rgba(220,180,255,0.22)' : 'rgba(255,120,180,0.16)';
          g.fillRect(0, Math.round(((t * 320 + k * 63) % H)), W, 3);
        }
      } else if (fx === 'bad_end_card') {
        // ★ 终幕名场面 3：新房昭之极简黑底白字 BAD END 终幕卡！
        g.fillStyle = '#07050a'; g.fillRect(0, 0, W, H);
        for (const a of this._ash) {
          g.fillStyle = a.col;
          g.fillRect(Math.round(((a.x + t * a.vx) % W + W) % W), Math.round((a.y + t * a.vy) % H), a.sz, a.sz);
        }
        g.fillStyle = '#6c2a4c'; g.fillRect(210, 74, 220, 1); g.fillRect(210, 236, 220, 1);
        this._pxCircle(g, 320, 74, 6, '#1c0c24');
        this._pxCircle(g, 320, 74, 4, '#d85086');
        g.fillStyle = '#07050a'; g.fillRect(318, 70, 2, 8);
        const fadeIn = Math.min(1, bt / 0.9);
        g.save(); g.globalAlpha = fadeIn; g.textAlign = 'center';
        g.fillStyle = '#ff72a4'; g.font = 'bold 34px "Zpix", "Microsoft YaHei", monospace';
        g.fillText('B A D   E N D', 320, 138);
        g.fillStyle = '#f8eff6'; g.font = 'bold 20px "Zpix", "Microsoft YaHei", sans-serif';
        g.fillText('「 未竟的救赎 · 第 ?? 次轮回 」', 320, 178);
        g.fillStyle = '#c4b4ce'; g.font = '14px "Zpix", "Microsoft YaHei", sans-serif';
        g.fillText('“ 即使无人记得，少女仍独自背负着下一次的春天。”', 320, 216);
        g.restore();
      } else if (fx === 'epilogue_ribbon') {
        // 终章尾声：重归宁静的樱林山坡晨曦 + 随风轻拂的「褪色粉红丝带」特写！
        this._bayerSky(g, W, 218, ['#4e5684', '#8e6c94', '#df968c', '#ffc89c', '#fff0c8'], 2);
        this._pxCircle(g, 480, 178, 34, '#fff6d8');
        this._pxCircle(g, 146, 206, 44, '#443c5e');
        g.fillStyle = '#362e4c'; g.fillRect(102, 206, 88, 34);
        g.save(); g.translate(0, 218);
        this._bayerSky(g, W, H - 218, ['#5a825c', '#486e50', '#385842'], 2);
        g.restore();
        const rx = 320, ry = 278, sway = Math.round(Math.sin(t * 2.4) * 3);
        g.save(); g.globalAlpha = 0.24 + 0.1 * Math.sin(t * 3);
        this._pxCircle(g, rx, ry, 28, '#ffb0d0'); g.restore();
        g.fillStyle = '#a82c56'; g.fillRect(rx - 22, ry - 10, 20, 14); g.fillRect(rx + 2, ry - 10, 20, 14);
        g.fillStyle = '#f26492'; g.fillRect(rx - 20, ry - 8, 16, 10); g.fillRect(rx + 4, ry - 8, 16, 10);
        g.fillStyle = '#ffc2d8'; g.fillRect(rx - 16, ry - 6, 8, 4); g.fillRect(rx + 8, ry - 6, 8, 4);
        g.fillStyle = '#c83c68'; g.fillRect(rx - 4, ry - 6, 8, 8);
        for (let s = 0; s < 26; s += 2) {
          const wv = Math.round(Math.sin(t * 3 + s * 0.25) * 2.5);
          g.fillStyle = s > 18 ? '#d64c78' : '#f26492';
          g.fillRect(rx - 8 - s + wv, ry + 4 + Math.round(s * 0.45), 6, 4);
          g.fillRect(rx + 4 + s + sway * 0.5, ry + 4 + Math.round(s * 0.42), 6, 4);
        }
        for (let i = 0; i < 20; i++) {
          g.fillStyle = '#ffd2e4';
          g.fillRect(Math.round(((i * 73 + t * 24) % (W + 20)) - 10), Math.round(((i * 47 + t * 15) % H)), 4, 2);
        }
      } else {
        // 残破冷雨余烬暮色（观星台石阶前：含泪托付 / 漆黑灵魂宝石 / 晓美焰落泪立誓）
        this._bayerSky(g, W, 234, ['#120a1c', '#261430', '#441c3c', '#5e243e'], 2);
        this._pxCircle(g, 118, 212, 46, '#1a1026');
        g.fillStyle = '#140c20'; g.fillRect(72, 212, 92, 42);
        g.fillStyle = '#20182a'; g.fillRect(0, 234, W, H - 234);
        g.fillStyle = '#322640'; g.fillRect(0, 234, W, 6);
        for (let x = 24; x < W; x += 64) { g.fillStyle = '#2c2238'; g.fillRect(x, 212, 10, 26); }

        if (fx === 'black_gem') {
          g.fillStyle = 'rgba(8,4,14,0.58)'; g.fillRect(0, 0, W, H);
          this._drawBustStage(g, 'madoka_sad_bust', 176, 408, 1.0, { alpha: 0.45, filter: 'brightness(0.65)' });
          this._drawSoulGem(g, 386, 166, 1.62, 0.93, 0.08, t);
        } else if (fx === 'madoka_smile_end' || fx === 'madoka_wish') {
          // 小圆柔和最后的托付近景特写（微弱粉光笼罩）
          this._drawBustStage(g, 'homura_side_bust', 478, 402, 0.88, { alpha: 0.72, filter: 'brightness(0.72)' });
          g.save(); g.globalAlpha = 0.22; this._pxCircle(g, 248, 198, 128, '#ff9cc4'); g.restore();
          this._drawBustStage(g, fx === 'madoka_wish' ? 'madoka_side_bust' : 'madoka_sad_bust', 248, 418, 1.18, { filter: 'brightness(0.98)' });
        } else if (fx === 'homura_break' || fx === 'homura_vow') {
          // 晓美焰伪装彻底崩裂 · 雨夜落泪立誓特写！（左背景微光小圆，右前景大幅特写晓美焰 + 晶莹泪珠光点！）
          this._drawBustStage(g, 'madoka_sad_bust', 178, 406, 0.88, { alpha: 0.62, filter: 'brightness(0.68)' });
          this._drawBustStage(g, 'homura_side_bust', 418, 424, 1.24, { filter: 'contrast(1.06) brightness(0.95)' });
          // 精准对准晓美焰左右紫眸眼角滑落的细碎星光泪滴动画
          const tearY = Math.round(((t * 24) % 24));
          g.fillStyle = '#e8f4ff';
          g.fillRect(406, 176 + tearY, 2, 4);
          g.fillRect(455, 174 + ((tearY + 12) % 22), 2, 4);
        } else {
          // ruin_ash：双人战损余烬冷雨构图 + 悬浮漆黑灵魂宝石
          this._drawBustStage(g, 'madoka_sad_bust', 224, 412, 1.02, { filter: 'brightness(0.86)' });
          this._drawBustStage(g, 'homura_side_bust', 432, 412, 1.04, { filter: 'brightness(0.88)' });
          g.save(); g.globalAlpha = 0.82;
          this._drawSoulGem(g, 326, 124, 0.56, 0.93, 0, t);
          g.restore();
        }
        // 苍白灰烬与冰冷细雨交织
        for (const a of this._ash) {
          g.fillStyle = a.col;
          g.fillRect(Math.round(((a.x + t * a.vx) % W + W) % W), Math.round((a.y + t * a.vy) % H), a.sz, a.sz);
        }
        for (let i = 0; i < 42; i++) {
          const r = this._rain[i];
          g.fillStyle = 'rgba(180,170,210,0.34)';
          g.fillRect(Math.round(((r.x - t * 44) % W + W) % W), Math.round((r.y + t * 210) % H), 1, 9);
        }
      }
    }

    // 电影感上下暗角暗幕（更凸显像素立绘与剧场氛围）
    g.fillStyle = 'rgba(6,4,12,0.22)';
    g.fillRect(0, 0, W, 16);
    g.fillRect(0, H - 14, W, 14);
    g.restore();
  },
};
