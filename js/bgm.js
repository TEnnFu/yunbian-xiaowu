'use strict';
// =====================================================
//  原创多地点治愈配乐引擎（BGM） & 全局六通道音量混音台（AudioMixer）
//  - 14 套独立多声部编曲：四季 / 浪漫花海 / 星海海岸 / 静谧月夜 / 小屋 /
//    海风咖啡馆 / 玻璃花房 / 天文观星台 / 云边大钟楼 / 水帘秘洞 / 云边矿洞
//  - 6 路独立音量控制：主音量 / BGM / 环境音 / 音效 / 唱片机 / 电视
//  - 与唱片机(Music)和电视(TV)智能礼让：有歌声或电视声时自动平滑淡出！
// =====================================================
const AudioMixer = {
  DEFAULTS: { master: 0.85, bgm: 0.58, ambient: 0.72, sfx: 0.76, music: 0.72, tv: 0.85 },

  ensure() {
    if (!Save.data) return { ...this.DEFAULTS };
    if (!Save.data.settings) Save.data.settings = {};
    if (!Save.data.settings.volumes) {
      Save.data.settings.volumes = {
        ...this.DEFAULTS,
        music: Save.data.settings.volume ?? this.DEFAULTS.music,
      };
    } else {
      for (const k in this.DEFAULTS) {
        if (typeof Save.data.settings.volumes[k] !== 'number') Save.data.settings.volumes[k] = this.DEFAULTS[k];
      }
    }
    return Save.data.settings.volumes;
  },

  raw(ch) {
    const v = this.ensure();
    return U.clamp(v[ch] ?? this.DEFAULTS[ch] ?? 0.75, 0, 1);
  },

  gain(ch) {
    const v = this.ensure();
    const m = U.clamp(v.master ?? 0.85, 0, 1);
    if (ch === 'master') return m;
    return m * U.clamp(v[ch] ?? 0.75, 0, 1);
  },

  set(ch, val, saveNow = true) {
    const v = this.ensure();
    v[ch] = U.clamp(Number(val) || 0, 0, 1);
    if (ch === 'music' && Save.data && Save.data.settings) Save.data.settings.volume = v.music;
    this.applyAll();
    if (saveNow && typeof Save !== 'undefined' && Save.data) Save.write();
  },

  applyAll() {
    if (typeof BGM !== 'undefined' && BGM.applyVolume) BGM.applyVolume();
    if (typeof SFX !== 'undefined' && SFX.applyVolumes) SFX.applyVolumes();
    if (typeof Music !== 'undefined' && Music.audio) {
      Music.audio.volume = this.gain('music');
      const mv = document.getElementById('mu-vol');
      if (mv && document.activeElement !== mv) mv.value = this.raw('music');
    }
    if (typeof TV !== 'undefined' && TV.el && TV.el.tagName === 'VIDEO') {
      TV.el.volume = U.clamp((TV.muffled ? 0.28 : 1) * this.gain('tv'), 0, 1);
    }
  },
};

const BGM = {
  ctx: null,
  master: null,
  delay: null,
  timer: null,
  track: null,
  step: 0,
  running: false,
  ducked: false,
  baseVol: 0.42,

  freq(n) {
    if (!n) return 0;
    const m = /^([A-G])(#|b)?(\d)$/.exec(n);
    if (!m) return 0;
    const map = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    const semi = map[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    const midi = (Number(m[3]) + 1) * 12 + semi;
    return 440 * Math.pow(2, (midi - 69) / 12);
  },

  // 14 首独立地点/季节多声部治愈曲目
  TRACKS: {
    spring: {
      name: '春日云边圆舞曲',
      tempo: 420, inst: 'celesta',
      mel: [
        'B4', null, 'D5', 'E5', null, 'G5', 'F#5', null, 'D5', 'B4', null, null,
        'A4', null, 'B4', 'D5', null, 'E5', 'D5', null, null, null, null, null,
        'G4', null, 'B4', 'D5', null, 'G5', 'A5', null, 'G5', 'E5', null, 'D5',
        'E5', null, 'D5', 'B4', null, 'A4', 'G4', null, null, null, null, null,
      ],
      arp: [
        'G3', 'B3', 'D4', 'G4', 'D4', 'B3', 'D3', 'A3', 'D4', 'F#4', 'D4', 'A3',
        'E3', 'B3', 'E4', 'G4', 'E4', 'B3', 'C3', 'G3', 'C4', 'E4', 'C4', 'G3',
        'G3', 'B3', 'D4', 'G4', 'D4', 'B3', 'C3', 'G3', 'C4', 'E4', 'C4', 'G3',
        'D3', 'A3', 'D4', 'F#4', 'D4', 'A3', 'G3', 'B3', 'D4', 'G4', 'D4', 'B3',
      ],
      bass: ['G2', null, null, null, null, null, 'D2', null, null, null, null, null, 'E2', null, null, null, null, null, 'C2', null, null, null, null, null, 'G2', null, null, null, null, null, 'C2', null, null, null, null, null, 'D2', null, null, null, null, null, 'G2', null, null, null, null, null],
    },
    summer: {
      name: '夏风晴野漫步',
      tempo: 390, inst: 'harp',
      mel: [
        'A4', null, 'C5', 'D5', null, 'F5', 'E5', 'D5', 'C5', null, 'A4', null,
        'G4', null, 'A4', 'C5', null, 'D5', 'C5', null, null, null, null, null,
        'F5', null, 'E5', 'D5', null, 'C5', 'A4', null, 'G4', 'A4', null, 'C5',
        'D5', null, 'C5', 'A4', null, 'G4', 'F4', null, null, null, null, null,
      ],
      arp: [
        'F3', 'A3', 'C4', 'E4', 'C4', 'A3', 'D3', 'A3', 'D4', 'F4', 'D4', 'A3',
        'Bb2', 'F3', 'Bb3', 'D4', 'Bb3', 'F3', 'C3', 'G3', 'C4', 'E4', 'C4', 'G3',
        'F3', 'A3', 'C4', 'F4', 'C4', 'A3', 'Bb2', 'F3', 'Bb3', 'D4', 'Bb3', 'F3',
        'C3', 'G3', 'C4', 'E4', 'C4', 'G3', 'F3', 'A3', 'C4', 'F4', 'C4', 'A3',
      ],
      bass: ['F2', null, null, null, null, null, 'D2', null, null, null, null, null, 'Bb1', null, null, null, null, null, 'C2', null, null, null, null, null, 'F2', null, null, null, null, null, 'Bb1', null, null, null, null, null, 'C2', null, null, null, null, null, 'F2', null, null, null, null, null],
    },
    autumn: {
      name: '秋枫暖阳手账',
      tempo: 470, inst: 'piano',
      mel: [
        'A4', null, 'G4', 'F4', null, 'A4', 'C5', null, 'Bb4', 'A4', null, null,
        'G4', null, 'F4', 'E4', null, 'G4', 'A4', null, null, null, null, null,
        'D5', null, 'C5', 'Bb4', null, 'A4', 'G4', null, 'A4', 'F4', null, null,
        'E4', null, 'F4', 'G4', null, 'E4', 'D4', null, null, null, null, null,
      ],
      arp: [
        'D3', 'A3', 'D4', 'F4', 'D4', 'A3', 'Bb2', 'F3', 'Bb3', 'D4', 'Bb3', 'F3',
        'C3', 'G3', 'C4', 'E4', 'C4', 'G3', 'A2', 'E3', 'A3', 'C#4', 'A3', 'E3',
        'Bb2', 'F3', 'Bb3', 'D4', 'Bb3', 'F3', 'F2', 'C3', 'F3', 'A3', 'F3', 'C3',
        'G2', 'D3', 'G3', 'Bb3', 'G3', 'D3', 'A2', 'E3', 'A3', 'D4', 'A3', 'E3',
      ],
      bass: ['D2', null, null, null, null, null, 'Bb1', null, null, null, null, null, 'C2', null, null, null, null, null, 'A1', null, null, null, null, null, 'Bb1', null, null, null, null, null, 'F2', null, null, null, null, null, 'G2', null, null, null, null, null, 'D2', null, null, null, null, null],
    },
    winter: {
      name: '初雪星铃曲',
      tempo: 520, inst: 'bell',
      mel: [
        'E5', null, 'G5', null, 'F#5', null, 'E5', 'D5', 'B4', null, null, null,
        'C5', null, 'E5', null, 'D5', null, 'B4', null, null, null, null, null,
        'G5', null, 'F#5', null, 'E5', 'D5', 'C5', null, 'B4', 'A4', null, null,
        'B4', null, 'D5', null, 'E5', null, 'C5', null, null, null, null, null,
      ],
      arp: [
        'C3', 'G3', 'B3', 'E4', 'B3', 'G3', 'G2', 'D3', 'G3', 'B3', 'G3', 'D3',
        'A2', 'E3', 'A3', 'C4', 'A3', 'E3', 'E2', 'B2', 'E3', 'G3', 'E3', 'B2',
        'F2', 'C3', 'F3', 'A3', 'F3', 'C3', 'C3', 'G3', 'C4', 'E4', 'C4', 'G3',
        'D3', 'A3', 'D4', 'F#4', 'D4', 'A3', 'C3', 'G3', 'B3', 'E4', 'B3', 'G3',
      ],
      bass: ['C2', null, null, null, null, null, 'G1', null, null, null, null, null, 'A1', null, null, null, null, null, 'E1', null, null, null, null, null, 'F1', null, null, null, null, null, 'C2', null, null, null, null, null, 'D2', null, null, null, null, null, 'C2', null, null, null, null, null],
    },
    flowerSea: {
      name: '浪漫花海 · 风车圆舞曲',
      tempo: 390, inst: 'celesta',
      mel: [
        'G4', 'B4', 'D5', 'G5', null, 'F#5', 'E5', 'D5', 'B4', null, null, null,
        'A4', 'C5', 'E5', 'G5', null, 'F#5', 'D5', null, null, null, null, null,
        'B4', 'D5', 'G5', 'A5', null, 'G5', 'F#5', 'E5', 'D5', null, 'B4', null,
        'C5', 'E5', 'D5', 'B4', null, 'A4', 'G4', null, null, null, null, null,
      ],
      arp: [
        'G3', 'D4', 'B4', 'G3', 'D4', 'B4', 'E3', 'B3', 'G4', 'E3', 'B3', 'G4',
        'C3', 'G3', 'E4', 'C3', 'G3', 'E4', 'D3', 'A3', 'F#4', 'D3', 'A3', 'F#4',
        'G3', 'D4', 'B4', 'G3', 'D4', 'B4', 'B2', 'F#3', 'D4', 'B2', 'F#3', 'D4',
        'C3', 'G3', 'E4', 'D3', 'A3', 'F#4', 'G3', 'D4', 'B4', 'G3', 'D4', 'B4',
      ],
      bass: ['G2', null, null, 'G2', null, null, 'E2', null, null, 'E2', null, null, 'C2', null, null, 'C2', null, null, 'D2', null, null, 'D2', null, null, 'G2', null, null, 'G2', null, null, 'B1', null, null, 'B1', null, null, 'C2', null, null, 'D2', null, null, 'G2', null, null, 'G2', null, null],
    },
    ocean: {
      name: '星海海岸 · 潮汐慢板',
      tempo: 510, inst: 'rhodes',
      mel: [
        'E5', null, 'B4', 'C5', null, 'G4', 'A4', null, 'B4', 'C5', null, null,
        'D5', null, 'E5', 'G5', null, 'E5', 'D5', null, null, null, null, null,
        'C5', null, 'E5', 'G5', null, 'A5', 'G5', null, 'E5', 'D5', null, null,
        'B4', null, 'C5', 'D5', null, 'B4', 'C5', null, null, null, null, null,
      ],
      arp: [
        'C3', 'G3', 'B3', 'E4', 'G4', 'E4', 'F2', 'C3', 'E3', 'A3', 'C4', 'A3',
        'G2', 'D3', 'F#3', 'B3', 'D4', 'B3', 'E2', 'B2', 'E3', 'G3', 'B3', 'G3',
        'A2', 'E3', 'G3', 'C4', 'E4', 'C4', 'F2', 'C3', 'E3', 'A3', 'C4', 'A3',
        'G2', 'D3', 'G3', 'B3', 'D4', 'B3', 'C3', 'G3', 'B3', 'E4', 'G4', 'E4',
      ],
      bass: ['C2', null, null, null, null, null, 'F1', null, null, null, null, null, 'G1', null, null, null, null, null, 'E1', null, null, null, null, null, 'A1', null, null, null, null, null, 'F1', null, null, null, null, null, 'G1', null, null, null, null, null, 'C2', null, null, null, null, null],
    },
    night: {
      name: '月夜山谷摇篮曲',
      tempo: 560, inst: 'rhodes',
      mel: [
        'G4', null, 'B4', null, 'D5', null, 'C5', 'B4', 'A4', null, null, null,
        'E4', null, 'G4', null, 'B4', null, 'A4', null, null, null, null, null,
        'C5', null, 'D5', null, 'E5', 'D5', 'B4', null, 'G4', null, null, null,
        'A4', null, 'B4', null, 'A4', null, 'G4', null, null, null, null, null,
      ],
      arp: [
        'C3', 'G3', 'B3', 'E4', null, 'G3', 'A2', 'E3', 'G3', 'C4', null, 'E3',
        'F2', 'C3', 'E3', 'A3', null, 'C3', 'G2', 'D3', 'G3', 'B3', null, 'D3',
        'C3', 'G3', 'B3', 'E4', null, 'G3', 'E2', 'B2', 'E3', 'G3', null, 'B2',
        'F2', 'C3', 'E3', 'A3', null, 'C3', 'G2', 'D3', 'G3', 'B3', null, 'D3',
      ],
      bass: ['C2', null, null, null, null, null, 'A1', null, null, null, null, null, 'F1', null, null, null, null, null, 'G1', null, null, null, null, null, 'C2', null, null, null, null, null, 'E1', null, null, null, null, null, 'F1', null, null, null, null, null, 'G1', null, null, null, null, null],
    },
    interior: {
      name: '云边小屋 · 温馨八音盒',
      tempo: 480, inst: 'celesta',
      mel: [
        'C5', null, 'E5', 'G5', null, 'E5', 'F5', null, 'D5', 'B4', null, null,
        'C5', null, 'A4', 'G4', null, 'E4', 'G4', null, null, null, null, null,
        'A4', null, 'C5', 'E5', null, 'G5', 'F5', null, 'E5', 'D5', null, null,
        'E5', null, 'D5', 'C5', null, 'B4', 'C5', null, null, null, null, null,
      ],
      arp: [
        'C3', 'G3', 'C4', 'E4', 'C4', 'G3', 'G2', 'D3', 'G3', 'B3', 'G3', 'D3',
        'A2', 'E3', 'A3', 'C4', 'A3', 'E3', 'E2', 'B2', 'E3', 'G3', 'E3', 'B2',
        'F2', 'C3', 'F3', 'A3', 'F3', 'C3', 'D2', 'A2', 'D3', 'F3', 'D3', 'A2',
        'G2', 'D3', 'G3', 'B3', 'G3', 'D3', 'C3', 'G3', 'C4', 'E4', 'C4', 'G3',
      ],
      bass: ['C2', null, null, null, null, null, 'G1', null, null, null, null, null, 'A1', null, null, null, null, null, 'E1', null, null, null, null, null, 'F1', null, null, null, null, null, 'D2', null, null, null, null, null, 'G1', null, null, null, null, null, 'C2', null, null, null, null, null],
    },
    cafe: {
      name: '海风咖啡馆 · 慵懒爵士电钢',
      tempo: 450, inst: 'rhodes',
      mel: [
        'A4', null, 'C5', 'E5', null, 'G5', 'F#5', null, 'E5', 'D5', null, null,
        'B4', null, 'D5', 'F#5', null, 'E5', 'C5', null, 'A4', null, null, null,
        'G4', null, 'B4', 'D5', null, 'F#5', 'E5', null, 'D5', 'B4', null, null,
        'A4', null, 'C5', 'E5', null, 'D5', 'B4', null, null, null, null, null,
      ],
      arp: [
        'D3', 'F#3', 'A3', 'C4', 'E4', 'C4', 'G2', 'B2', 'D3', 'F#3', 'A3', 'F#3',
        'C3', 'E3', 'G3', 'B3', 'D4', 'B3', 'A2', 'C3', 'E3', 'G3', 'B3', 'G3',
        'E3', 'G3', 'B3', 'D4', 'F#4', 'D4', 'A2', 'C#3', 'E3', 'G3', 'B3', 'G3',
        'D3', 'F#3', 'A3', 'C4', 'E4', 'C4', 'G2', 'B2', 'D3', 'F#3', 'A3', 'D3',
      ],
      bass: ['D2', null, null, 'A1', null, null, 'G1', null, null, 'D2', null, null, 'C2', null, null, 'G1', null, null, 'A1', null, null, 'E2', null, null, 'E2', null, null, 'B1', null, null, 'A1', null, null, 'E2', null, null, 'D2', null, null, 'A1', null, null, 'G1', null, null, 'D2', null, null],
    },
    greenhouse: {
      name: '玻璃花房 · 晨露竖琴',
      tempo: 410, inst: 'harp',
      mel: [
        'D5', null, 'F#5', 'A5', null, 'G5', 'F#5', 'E5', 'D5', null, 'B4', null,
        'A4', null, 'B4', 'D5', null, 'E5', 'F#5', null, null, null, null, null,
        'G5', null, 'F#5', 'E5', null, 'D5', 'B4', null, 'A4', 'B4', null, 'D5',
        'E5', null, 'D5', 'B4', null, 'A4', 'D5', null, null, null, null, null,
      ],
      arp: [
        'D3', 'A3', 'D4', 'F#4', 'A4', 'F#4', 'B2', 'F#3', 'B3', 'D4', 'F#4', 'D4',
        'G2', 'D3', 'G3', 'B3', 'D4', 'B3', 'A2', 'E3', 'A3', 'C#4', 'E4', 'C#4',
        'G2', 'D3', 'G3', 'B3', 'D4', 'B3', 'D3', 'A3', 'D4', 'F#4', 'A4', 'F#4',
        'E3', 'B3', 'E4', 'G4', 'B4', 'G4', 'A2', 'E3', 'A3', 'D4', 'F#4', 'D4',
      ],
      bass: ['D2', null, null, null, null, null, 'B1', null, null, null, null, null, 'G1', null, null, null, null, null, 'A1', null, null, null, null, null, 'G1', null, null, null, null, null, 'D2', null, null, null, null, null, 'E2', null, null, null, null, null, 'A1', null, null, null, null, null],
    },
    observatory: {
      name: '樱林天文台 · 深空星钟',
      tempo: 600, inst: 'bell',
      mel: [
        'B4', null, null, 'F#5', null, 'A5', 'G#5', null, null, 'E5', null, null,
        'D#5', null, null, 'B4', null, 'C#5', 'E5', null, null, null, null, null,
        'F#5', null, null, 'B5', null, 'A5', 'G#5', null, 'F#5', 'E5', null, null,
        'C#5', null, null, 'D#5', null, 'E5', 'B4', null, null, null, null, null,
      ],
      arp: [
        'E3', null, 'B3', 'F#4', null, 'B3', 'C#3', null, 'G#3', 'E4', null, 'G#3',
        'A2', null, 'E3', 'B3', null, 'E3', 'B2', null, 'F#3', 'D#4', null, 'F#3',
        'E3', null, 'B3', 'G#4', null, 'B3', 'A2', null, 'E3', 'C#4', null, 'E3',
        'F#2', null, 'C#3', 'A3', null, 'C#3', 'B2', null, 'F#3', 'B3', null, 'F#3',
      ],
      bass: ['E1', null, null, null, null, null, 'C#2', null, null, null, null, null, 'A1', null, null, null, null, null, 'B1', null, null, null, null, null, 'E1', null, null, null, null, null, 'A1', null, null, null, null, null, 'F#1', null, null, null, null, null, 'B1', null, null, null, null, null],
    },
    clocktower: {
      name: '云边大钟楼 · 发条圆舞曲',
      tempo: 400, inst: 'celesta',
      mel: [
        'E5', 'D#5', 'E5', 'B4', null, 'C5', 'A4', null, null, 'E4', 'A4', 'C5',
        'B4', null, null, 'E4', 'G#4', 'B4', 'C5', null, null, 'E4', 'A4', 'C5',
        'E5', 'D#5', 'E5', 'F5', null, 'E5', 'D5', null, 'C5', 'B4', null, 'A4',
        'G#4', null, 'B4', 'E5', null, 'B4', 'A4', null, null, null, null, null,
      ],
      arp: [
        'A3', 'E4', 'C4', 'A3', 'E4', 'C4', 'A3', 'E4', 'C4', 'A3', 'E4', 'C4',
        'E3', 'B3', 'G#3', 'E3', 'B3', 'G#3', 'A3', 'E4', 'C4', 'A3', 'E4', 'C4',
        'F3', 'C4', 'A3', 'D3', 'A3', 'F3', 'E3', 'B3', 'G#3', 'A3', 'E4', 'C4',
        'E3', 'B3', 'G#3', 'E3', 'B3', 'G#3', 'A3', 'E4', 'C4', 'A3', 'E4', 'C4',
      ],
      bass: ['A2', null, null, 'E2', null, null, 'A2', null, null, 'E2', null, null, 'E2', null, null, 'B1', null, null, 'A2', null, null, 'E2', null, null, 'F2', null, null, 'D2', null, null, 'E2', null, null, 'A2', null, null, 'E2', null, null, 'E2', null, null, 'A2', null, null, 'A2', null, null],
    },
    cave: {
      name: '水帘秘洞 · 星晶回响',
      tempo: 580, inst: 'crystal',
      mel: [
        'A4', null, null, 'C5', null, 'E5', 'G5', null, null, 'E5', null, null,
        'D5', null, null, 'C5', null, 'A4', null, null, null, null, null, null,
        'E5', null, 'G5', null, 'A5', null, 'G5', null, 'E5', 'D5', null, null,
        'C5', null, null, 'A4', null, 'G4', 'A4', null, null, null, null, null,
      ],
      arp: [
        'A2', null, 'E3', null, 'A3', null, 'C3', null, 'G3', null, 'C4', null,
        'D3', null, 'A3', null, 'D4', null, 'A2', null, 'E3', null, 'A3', null,
        'F2', null, 'C3', null, 'F3', null, 'G2', null, 'D3', null, 'G3', null,
        'E2', null, 'B2', null, 'E3', null, 'A2', null, 'E3', null, 'A3', null,
      ],
      bass: ['A1', null, null, null, null, null, 'C2', null, null, null, null, null, 'D2', null, null, null, null, null, 'A1', null, null, null, null, null, 'F1', null, null, null, null, null, 'G1', null, null, null, null, null, 'E1', null, null, null, null, null, 'A1', null, null, null, null, null],
    },
    mine: {
      name: '云边矿洞 · 深岩低语',
      tempo: 620, inst: 'piano',
      mel: [
        'D4', null, null, 'F4', null, null, 'A4', null, 'G4', 'F4', null, null,
        'E4', null, null, 'D4', null, null, 'C4', null, null, null, null, null,
        'A4', null, null, 'G4', null, 'F4', 'E4', null, null, 'D4', null, null,
        'C4', null, 'E4', 'D4', null, null, null, null, null, null, null, null,
      ],
      arp: [
        'D2', null, 'A2', null, 'D3', null, 'Bb1', null, 'F2', null, 'Bb2', null,
        'C2', null, 'G2', null, 'C3', null, 'A1', null, 'E2', null, 'A2', null,
        'G1', null, 'D2', null, 'G2', null, 'D2', null, 'A2', null, 'D3', null,
        'A1', null, 'E2', null, 'A2', null, 'D2', null, 'A2', null, 'D3', null,
      ],
      bass: ['D1', null, null, null, null, null, 'Bb1', null, null, null, null, null, 'C2', null, null, null, null, null, 'A1', null, null, null, null, null, 'G1', null, null, null, null, null, 'D1', null, null, null, null, null, 'A1', null, null, null, null, null, 'D1', null, null, null, null, null],
    },
  },

  ensure() {
    const c = SFX.ensure();
    if (!c) return null;
    if (this.ctx !== c) {
      this.ctx = c;
      this.master = c.createGain();
      this.master.gain.value = 0.0001;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2400;
      const delay = c.createDelay(0.8);
      delay.delayTime.value = 0.34;
      const fb = c.createGain();
      fb.gain.value = 0.25;
      const wet = c.createGain();
      wet.gain.value = 0.24;
      this.master.connect(lp);
      lp.connect(c.destination);
      lp.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(c.destination);
      this.delay = delay;
    }
    return c;
  },

  playVoice(freq, dur, vol, inst, delaySec = 0) {
    const c = this.ctx;
    if (!c || !this.master || !freq) return;
    const t0 = c.currentTime + delaySec;
    const o = c.createOscillator();
    const g = c.createGain();
    let o2 = null, g2 = null;

    if (inst === 'celesta' || inst === 'bell' || inst === 'crystal') {
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, t0);
      o2 = c.createOscillator(); g2 = c.createGain();
      o2.type = 'triangle';
      o2.frequency.setValueAtTime(freq * (inst === 'crystal' ? 3 : 2), t0);
      g2.gain.setValueAtTime(0.0001, t0);
      g2.gain.linearRampToValueAtTime(vol * 0.24, t0 + 0.015);
      g2.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.65);
      o2.connect(g2).connect(this.master);
      o2.start(t0); o2.stop(t0 + dur + 0.08);
    } else if (inst === 'harp') {
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, t0);
    } else if (inst === 'piano' || inst === 'rhodes') {
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, t0);
      o2 = c.createOscillator(); g2 = c.createGain();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(freq * 2, t0);
      g2.gain.setValueAtTime(0.0001, t0);
      g2.gain.linearRampToValueAtTime(vol * 0.16, t0 + 0.02);
      g2.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.55);
      o2.connect(g2).connect(this.master);
      o2.start(t0); o2.stop(t0 + dur + 0.08);
    } else {
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, t0);
    }

    const atk = inst === 'pad' ? 0.16 : 0.02;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.08);
  },

  desiredTrack() {
    if (!Game.map) return 'spring';
    const mn = Game.map.name;
    // 每个独立室内空间与特写都有专属 BGM！
    if (typeof Closeup !== 'undefined' && Closeup.kind === 'telescope') return 'observatory';
    if (Game.mode === 'panorama') {
      if (Game.panoMode === 'belltower') return 'clocktower';
      if (Game.panoMode === 'flower') return 'flowerSea';
      if (Game.panoMode === 'oceanEast' || Game.panoMode === 'oceanWest' || Game.panoMode === 'oceanSouth' || Game.panoMode === 'ocean') return 'ocean';
    }
    if (mn === 'cafe') return 'cafe';
    if (mn === 'greenhouse') return 'greenhouse';
    if (mn === 'observatory') return 'observatory';
    if (mn === 'clocktower') return 'clocktower';
    if (mn === 'cave') return 'cave';
    if (mn === 'mine') return 'mine';
    if (mn === 'interior') return 'interior';
    // 室外不同生态区也有专属曲目（浪漫花海 / 星海海岸 / 夜晚 / 四季山谷）！
    const p = Game.player;
    if (p && p.y >= 1150) return 'ocean';
    if (p && p.x < 395 && p.y > 360 && p.y < 1140) return 'flowerSea';
    const h = Game.hour();
    if (h >= 20.0 || h < 5.2) return 'night';
    const s = Game.season().id;
    return this.TRACKS[s] ? s : 'spring';
  },

  currentTitle() {
    const tr = this.TRACKS[this.track || this.desiredTrack()];
    return tr ? tr.name : '云边微风';
  },

  targetGain() {
    return Math.max(0.0001, this.baseVol * AudioMixer.gain('bgm'));
  },

  applyVolume() {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime;
    const on = this.shouldPlay();
    this.master.gain.cancelScheduledValues(t0);
    this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), t0);
    this.master.gain.exponentialRampToValueAtTime(on ? this.targetGain() : 0.0001, t0 + 0.15);
  },

  shouldPlay() {
    if (!Save.data || Save.data.settings.bgm === false) return false;
    if (AudioMixer.gain('bgm') <= 0.001) return false;
    if (Game.mode === 'loading' || Game.mode === 'title') return false;
    if (typeof Music !== 'undefined' && Music.playing) return false;
    if (typeof TV !== 'undefined' && TV.playing && !TV.paused) return false;
    return true;
  },

  sync() {
    const want = this.shouldPlay();
    const tr = this.desiredTrack();
    if (this.track !== tr) {
      this.track = tr;
      this.step = 0;
      if (this.running) this.restartLoop();
      const el = document.getElementById('mx-now');
      if (el) el.textContent = '♪ 正在播放：' + this.currentTitle();
    }
    if (!want) {
      this.fade(false);
      return;
    }
    const c = this.ensure();
    if (!c) return;
    if (!this.running) this.startLoop();
    this.fade(true);
  },

  fade(on) {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime;
    const target = on ? this.targetGain() : 0.0001;
    this.master.gain.cancelScheduledValues(t0);
    this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), t0);
    this.master.gain.exponentialRampToValueAtTime(target, t0 + (on ? 0.85 : 0.4));
    this.ducked = !on;
  },

  startLoop() {
    this.running = true;
    this.restartLoop();
  },

  restartLoop() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    const tr = this.TRACKS[this.track] || this.TRACKS.spring;
    this.tick();
    this.timer = setInterval(() => this.tick(), tr.tempo);
  },

  tick() {
    if (!this.shouldPlay()) { this.fade(false); return; }
    if (!this.ctx || this.ctx.state !== 'running') return;
    const tr = this.TRACKS[this.track] || this.TRACKS.spring;
    const len = tr.mel.length;
    const i = this.step % len;
    this.step = (this.step + 1) % len;

    const mNote = tr.mel[i];
    const aNote = tr.arp[i];
    const bNote = tr.bass[i];
    const beatSec = tr.tempo / 1000;

    if (mNote) this.playVoice(this.freq(mNote), beatSec * 2.4, 0.24, tr.inst);
    if (aNote) this.playVoice(this.freq(aNote), beatSec * 1.8, 0.11, 'harp', 0.01);
    if (bNote) this.playVoice(this.freq(bNote), beatSec * 5.2, 0.14, 'pad');
  },
};
