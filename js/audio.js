// Web Audio API によるレトロ効果音＆3声チップチューンBGMエンジン

// ステージテーマに応じたBGMトラック名を返す
export function getBattleBgmTrack(stage) {
  switch (stage?.theme) {
    case "forest":
      return "battle_forest";
    case "cave":
      return "battle_cave";
    case "astral":
      return "battle_astral";
    case "beach":
      return "battle_beach";
    case "volcano":
      return "battle_volcano";
    case "closet":
      return "battle_closet";
    case "meadow":
    default:
      return "battle_meadow";
  }
}

// 音階周波数テーブル（Fs2〜A6）
const N = {
  _: 0,
  Fs2: 92.5, G2: 98.0, A2: 110.0, Bb2: 116.54, B2: 123.47,
  C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.0, G3: 196.0, Gs3: 207.65, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, Cs4: 277.18, D4: 293.66, Ds4: 311.13, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Gs4: 415.3, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, Ds5: 622.25, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Gs5: 830.61, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
  C6: 1046.5, Cs6: 1108.73, D6: 1174.66, Eb6: 1244.51, E6: 1318.51, F6: 1396.91, Fs6: 1479.98, G6: 1567.98, A6: 1760.0,
};

// 全6トラック（32ステップ・3声: lead / arp / bass + 任意 drums）
const BGM_TRACKS = {
  camp: {
    tempoMs: 245,
    lead: {
      wave: "triangle", gain: 0.022, len: 0.92,
      notes: [
        N.E5, N._, N.G5, N.E5, N.C6, N._, N.G5, N.E5,
        N.A5, N._, N.E5, N.C5, N.E5, N._, N.A5, N.G5,
        N.F5, N._, N.A5, N.C6, N.A5, N.F5, N.C5, N._,
        N.G5, N._, N.B5, N.D6, N.B5, N.G5, N.F5, N.D5,
      ],
    },
    arp: {
      wave: "sine", gain: 0.011, len: 0.75,
      notes: [
        N.C5, N.E5, N.G5, N.C5, N.E5, N.G5, N.E5, N.C5,
        N.A4, N.C5, N.E5, N.A4, N.C5, N.E5, N.C5, N.A4,
        N.F4, N.A4, N.C5, N.F4, N.A4, N.C5, N.A4, N.F4,
        N.G4, N.B4, N.D5, N.G4, N.B4, N.D5, N.B4, N.G4,
      ],
    },
    bass: {
      wave: "triangle", gain: 0.02, len: 1.5,
      notes: [
        N.C3, N._, N._, N._, N.G3, N._, N._, N._,
        N.A3, N._, N._, N._, N.E3, N._, N._, N._,
        N.F3, N._, N._, N._, N.C3, N._, N._, N._,
        N.G3, N._, N._, N._, N.D3, N._, N._, N._,
      ],
    },
  },
  // Stage 1: はじまりの草原 — 明るく弾むピクニック冒険マーチ（Fメジャー・32ステップ）
  battle_meadow: {
    tempoMs: 175,
    lead: {
      wave: "square", gain: 0.014, len: 0.62,
      notes: [
        N.F5, N._, N.A5, N.F5, N.C6, N._, N.A5, N._,
        N.G5, N._, N.E5, N.C5, N.G5, N.A5, N.G5, N._,
        N.Bb5, N._, N.F5, N.D5, N.Bb5, N.A5, N.G5, N._,
        N.C5, N.E5, N.G5, N.A5, N.Bb5, N.A5, N.G5, N._,
      ],
    },
    arp: {
      wave: "triangle", gain: 0.011, len: 0.5,
      notes: [
        N._, N.C5, N._, N.F5, N._, N.C5, N._, N.A4,
        N._, N.G4, N._, N.E5, N._, N.G4, N._, N.C5,
        N._, N.D5, N._, N.Bb4, N._, N.D5, N._, N.F4,
        N._, N.G4, N._, N.Bb4, N._, N.G4, N.E5, N._,
      ],
    },
    bass: {
      wave: "triangle", gain: 0.022, len: 0.62,
      notes: [
        N.F3, N._, N.C3, N._, N.F3, N._, N.C3, N.G3,
        N.C3, N._, N.G3, N._, N.C3, N._, N.G3, N._,
        N.Bb2, N._, N.F3, N._, N.Bb2, N._, N.F3, N._,
        N.C3, N._, N.G3, N._, N.C3, N.E3, N.G3, N._,
      ],
    },
    drums: "K..HS.H.K.KHS.H.K..HS.H.K.KHS.HH",
  },
  // Stage 2: 黄昏の森 — 神秘的な6/8拍子トワイライト・ワルツ（Dマイナー・48ステップ）
  battle_forest: {
    tempoMs: 195,
    lead: {
      wave: "triangle", gain: 0.021, len: 1.45, attack: 0.022,
      notes: [
        N.A5, N._, N.F5, N.D5, N._, N._,
        N.G5, N._, N.E5, N.C5, N._, N._,
        N.F5, N._, N.D5, N.Bb4, N.C5, N.D5,
        N.E5, N._, N.Cs5, N.A4, N._, N._,
        N.D5, N.F5, N.A5, N.D6, N._, N.A5,
        N.C6, N._, N.A5, N.F5, N._, N.G5,
        N.A5, N.G5, N.F5, N.D5, N._, N.Bb4,
        N.Cs5, N.E5, N.A5, N.E5, N._, N._,
      ],
    },
    arp: {
      wave: "sine", gain: 0.011, len: 0.95,
      notes: [
        N.D4, N.A4, N.D5, N.F5, N.A4, N.D5,
        N.C4, N.G4, N.C5, N.E5, N.G4, N.C5,
        N.Bb3, N.F4, N.Bb4, N.D5, N.F4, N.Bb4,
        N.A3, N.E4, N.A4, N.Cs5, N.E4, N.A4,
        N.D4, N.A4, N.F5, N.D5, N.A4, N.F4,
        N.F4, N.C5, N.F5, N.A5, N.C5, N.F5,
        N.G4, N.Bb4, N.D5, N.G5, N.D5, N.Bb4,
        N.A3, N.E4, N.Cs5, N.E5, N.Cs5, N.E4,
      ],
    },
    bass: {
      wave: "triangle", gain: 0.022, len: 1.85,
      notes: [
        N.D3, N._, N._, N.A3, N._, N._,
        N.C3, N._, N._, N.G3, N._, N._,
        N.Bb2, N._, N._, N.F3, N._, N._,
        N.A2, N._, N._, N.E3, N._, N._,
        N.D3, N._, N._, N.A3, N._, N._,
        N.F3, N._, N._, N.C3, N._, N._,
        N.G3, N._, N._, N.D3, N._, N._,
        N.A2, N._, N._, N.E3, N.A3, N._,
      ],
    },
    drums: "K..H..K.SH..K..H..K.SH..K..H..K.SH..K..H..K.SH.H",
  },
  // Stage 3: クリスタル洞窟 — 反響ベル×地底重低音の冷たいミニマル曲（Bマイナー・32ステップ）
  battle_cave: {
    tempoMs: 138,
    lead: {
      wave: "sine", gain: 0.016, len: 1.5, echo: true,
      notes: [
        N.Fs6, N._, N._, N.D6, N._, N._, N.B5, N._,
        N.G6, N._, N._, N.D6, N._, N.B5, N._, N._,
        N.E6, N._, N._, N.B5, N._, N._, N.G6, N._,
        N.Fs6, N._, N.Cs6, N._, N.A5, N._, N._, N._,
      ],
    },
    arp: {
      wave: "triangle", gain: 0.01, len: 0.38,
      notes: [
        N.B4, N._, N.Fs5, N.D5, N._, N.B4, N.Fs5, N._,
        N.G4, N._, N.D5, N.B4, N._, N.G4, N.D5, N._,
        N.E4, N._, N.B4, N.G4, N._, N.E4, N.B4, N._,
        N.Fs4, N._, N.Cs5, N.Bb4, N._, N.Fs4, N.Cs5, N._,
      ],
    },
    bass: {
      wave: "sawtooth", gain: 0.015, len: 1.6,
      notes: [
        N.B2, N._, N._, N._, N.Fs2, N._, N._, N._,
        N.G2, N._, N._, N._, N.B2, N._, N._, N._,
        N.E3, N._, N._, N._, N.B2, N._, N._, N._,
        N.Fs2, N._, N._, N._, N.A2, N._, N.Bb2, N._,
      ],
    },
    drums: "K.H.H.H.K.H.S.H.K.H.H.H.K.H.S.H.",
  },
  // Stage 4: 星屑の聖域（エンドレス） — 高速四つ打ちスターダスト・トランス（Cマイナー・64ステップ）
  battle_astral: {
    tempoMs: 122,
    lead: {
      wave: "square", gain: 0.012, len: 1.15,
      notes: [
        N.G5, N._, N.C6, N._, N.Eb6, N.D6, N.C6, N._,
        N.C6, N._, N.Ab5, N._, N.C6, N.Eb6, N.C6, N._,
        N.Bb5, N._, N.Eb6, N._, N.G6, N.F6, N.Eb6, N._,
        N.D6, N._, N.Bb5, N._, N.F6, N.Eb6, N.D6, N._,
        N.Eb6, N._, N.C6, N.G5, N.C6, N.Eb6, N.F6, N._,
        N.Eb6, N._, N.C6, N.Ab5, N.Ab5, N.C6, N.Eb6, N._,
        N.F6, N._, N.Eb6, N.C6, N.Ab5, N.C6, N.F6, N._,
        N.G6, N._, N.F6, N.D6, N.B5, N.D6, N.G6, N._,
      ],
    },
    arp: {
      wave: "sine", gain: 0.011, len: 0.6,
      notes: [
        N.C5, N.Eb5, N.G5, N.C6, N.G5, N.Eb5, N.C5, N.G5,
        N.Ab4, N.C5, N.Eb5, N.Ab5, N.Eb5, N.C5, N.Ab4, N.Eb5,
        N.Eb5, N.G5, N.Bb5, N.Eb6, N.Bb5, N.G5, N.Eb5, N.Bb5,
        N.Bb4, N.D5, N.F5, N.Bb5, N.F5, N.D5, N.Bb4, N.F5,
        N.C5, N.Eb5, N.G5, N.C6, N.G5, N.Eb5, N.C6, N.G5,
        N.Ab4, N.C5, N.Eb5, N.Ab5, N.Eb5, N.C5, N.Ab5, N.Eb5,
        N.F4, N.Ab4, N.C5, N.F5, N.C5, N.Ab4, N.F5, N.C5,
        N.G4, N.B4, N.D5, N.G5, N.D5, N.B4, N.G5, N.D5,
      ],
    },
    bass: {
      wave: "sawtooth", gain: 0.013, len: 0.72,
      notes: [
        N.C3, N.C4, N.C3, N.C4, N.C3, N.C4, N.C3, N.Eb3,
        N.Ab3, N.Eb4, N.Ab3, N.Eb4, N.Ab3, N.Eb4, N.Ab3, N.C4,
        N.Eb3, N.Eb4, N.Eb3, N.Eb4, N.Eb3, N.Eb4, N.Eb3, N.G3,
        N.Bb2, N.Bb3, N.Bb2, N.Bb3, N.Bb2, N.Bb3, N.Bb2, N.D3,
        N.C3, N.C4, N.C3, N.C4, N.C3, N.C4, N.C3, N.G3,
        N.Ab3, N.Eb4, N.Ab3, N.Eb4, N.Ab3, N.Eb4, N.Ab3, N.Eb3,
        N.F3, N.F4, N.F3, N.F4, N.F3, N.F4, N.F3, N.Ab3,
        N.G2, N.G3, N.G2, N.G3, N.G2, N.G3, N.B2, N.D3,
      ],
    },
    drums: "KHHHKHSHKHHHKHSHKHHHKHSHKHHHKHSHKHHHKHSHKHHHKHSHKHHHKHSHKHSKKHSS",
  },
  // Stage 5: 常夏のサンゴビーチ — 明るく弾けるトロピカル・リズム（Gメジャー・32ステップ）
  battle_beach: {
    tempoMs: 156,
    lead: {
      wave: "triangle", gain: 0.021, len: 0.72,
      notes: [
        N.G5, N._, N.B5, N.D6, N.E6, N._, N.D6, N.B5,
        N.C6, N._, N.A5, N.Fs5, N.A5, N.B5, N.G5, N._,
        N.E6, N._, N.D6, N.B5, N.C6, N._, N.A5, N._,
        N.G5, N.A5, N.B5, N.D6, N.E6, N.D6, N.B5, N._,
      ],
    },
    arp: {
      wave: "sine", gain: 0.012, len: 0.45,
      notes: [
        N.G4, N.B4, N.D5, N.G5, N._, N.D5, N.B4, N.G4,
        N.C5, N.E5, N.G5, N.C6, N._, N.G5, N.E5, N.C5,
        N.D5, N.Fs5, N.A5, N.D6, N._, N.A5, N.Fs5, N.D5,
        N.G4, N.B4, N.D5, N.G5, N.D5, N.B4, N.G4, N._,
      ],
    },
    bass: {
      wave: "triangle", gain: 0.022, len: 0.65,
      notes: [
        N.G3, N._, N.D3, N.G3, N._, N.D3, N.G3, N._,
        N.C3, N._, N.G3, N.C3, N._, N.G3, N.C3, N._,
        N.D3, N._, N.A3, N.D3, N._, N.A3, N.D3, N._,
        N.G3, N._, N.D3, N.G3, N.B3, N.A3, N.G3, N._,
      ],
    },
    drums: "K.HS.KH.K.HS.KHHK.HS.KH.K.HSKKHS",
  },
  // Stage 6: 紅蓮の溶岩神殿 — 熱いマイナー・ロック調チップチューン（Eマイナー・32ステップ）
  battle_volcano: {
    tempoMs: 128,
    lead: {
      wave: "sawtooth", gain: 0.013, len: 0.72,
      notes: [
        N.E5, N._, N.G5, N.A5, N.B5, N._, N.A5, N.G5,
        N.Fs5, N._, N.D5, N.E5, N.G5, N._, N.Fs5, N._,
        N.E5, N.G5, N.B5, N.E6, N.D6, N._, N.B5, N.G5,
        N.A5, N.G5, N.Fs5, N.D5, N.E5, N._, N._, N._,
      ],
    },
    arp: {
      wave: "square", gain: 0.008, len: 0.45,
      notes: [
        N.E4, N.B4, N.E5, N.B4, N.E4, N.B4, N.G5, N.B4,
        N.D4, N.A4, N.D5, N.A4, N.D4, N.A4, N.Fs5, N.A4,
        N.C4, N.G4, N.C5, N.G4, N.C4, N.G4, N.E5, N.G4,
        N.B3, N.Fs4, N.B4, N.Fs4, N.E4, N.G4, N.B4, N._,
      ],
    },
    bass: {
      wave: "sawtooth", gain: 0.016, len: 0.78,
      notes: [
        N.E3, N.E3, N._, N.E3, N.E3, N.G3, N.E3, N._,
        N.D3, N.D3, N._, N.D3, N.D3, N.Fs3, N.D3, N._,
        N.C3, N.C3, N._, N.C3, N.C3, N.E3, N.C3, N._,
        N.B2, N.B2, N.D3, N.B2, N.E3, N.D3, N.B2, N._,
      ],
    },
    drums: "KHSKKHS.KHSKKHSSKHSKKHS.KHSSKKSS",
  },
  // Stage 7: 夢幻のクロゼット回廊 — 華やかで疾走感のあるフィナーレ（Aマイナー・48ステップ）
  battle_closet: {
    tempoMs: 132,
    lead: {
      wave: "square", gain: 0.013, len: 1.05, echo: true,
      notes: [
        N.A5, N._, N.C6, N.E6, N._, N.D6,
        N.C6, N._, N.B5, N.A5, N._, N.G5,
        N.F5, N._, N.A5, N.C6, N._, N.B5,
        N.E5, N._, N.Gs5, N.B5, N._, N._,
        N.A5, N.C6, N.E6, N.A6, N._, N.G6,
        N.F6, N._, N.E6, N.D6, N._, N.C6,
        N.B5, N.D6, N.F6, N.E6, N._, N.D6,
        N.E6, N._, N.C6, N.B5, N.A5, N._,
      ],
    },
    arp: {
      wave: "triangle", gain: 0.011, len: 0.6,
      notes: [
        N.A4, N.C5, N.E5, N.A5, N.E5, N.C5,
        N.G4, N.B4, N.D5, N.G5, N.D5, N.B4,
        N.F4, N.A4, N.C5, N.F5, N.C5, N.A4,
        N.E4, N.Gs4, N.B4, N.E5, N.B4, N.Gs4,
        N.A4, N.C5, N.E5, N.A5, N.C6, N.E5,
        N.F4, N.A4, N.C5, N.F5, N.A5, N.C5,
        N.D4, N.F4, N.A4, N.D5, N.F5, N.A4,
        N.E4, N.Gs4, N.B4, N.E5, N.B4, N.E4,
      ],
    },
    bass: {
      wave: "sawtooth", gain: 0.012, len: 0.85,
      notes: [
        N.A3, N._, N.E3, N.A3, N._, N.E3,
        N.G3, N._, N.D3, N.G3, N._, N.D3,
        N.F3, N._, N.C3, N.F3, N._, N.C3,
        N.E3, N._, N.B2, N.E3, N._, N.Gs3,
        N.A3, N._, N.E3, N.A3, N._, N.G3,
        N.F3, N._, N.C3, N.F3, N._, N.E3,
        N.D3, N._, N.A2, N.D3, N._, N.F3,
        N.E3, N._, N.B2, N.E3, N.A3, N._,
      ],
    },
    drums: "K.HS.HK.HS.HK.HS.HK.HSSHK.HS.HK.HS.HK.HS.HKHSSKS",
  },
  boss: {
    tempoMs: 132,
    lead: {
      wave: "sawtooth", gain: 0.013, len: 0.78,
      notes: [
        N.D5, N.F5, N.A5, N.D5, N.G5, N.F5, N.E5, N.D5,
        N.Bb4, N.D5, N.F5, N.Bb5, N.A5, N.G5, N.F5, N.D5,
        N.C5, N.E5, N.G5, N.C6, N.Bb5, N.A5, N.G5, N.E5,
        N.A4, N.Cs5, N.E5, N.A5, N.G5, N.E5, N.Cs5, N.E5,
      ],
    },
    arp: {
      wave: "square", gain: 0.008, len: 0.55,
      notes: [
        N.D5, N.A4, N.F4, N.A4, N.D5, N.A4, N.F4, N.A4,
        N.Bb4, N.F4, N.D4, N.F4, N.Bb4, N.F4, N.D4, N.F4,
        N.C5, N.G4, N.E4, N.G4, N.C5, N.G4, N.E4, N.G4,
        N.A4, N.E4, N.Cs4, N.E4, N.A4, N.E4, N.Cs4, N.A4,
      ],
    },
    bass: {
      wave: "sawtooth", gain: 0.016, len: 0.82,
      notes: [
        N.D3, N.D3, N.D3, N._, N.A3, N.D3, N.C3, N.D3,
        N.Bb3, N.Bb3, N.Bb3, N._, N.F3, N.Bb3, N.A3, N.Bb3,
        N.C3, N.C3, N.C3, N._, N.G3, N.C3, N.B3, N.C3,
        N.A3, N.A3, N.E3, N.A3, N.A3, N.G3, N.F3, N.E3,
      ],
    },
    drums: "KHS.KHS.KHS.KHS.KHS.KHS.K.S.KKSS",
  },
};

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmEnabled = true;
    this.bgmVolume = 1.0;
    this.seVolume = 1.0;
    this.currentBgm = null;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this._noiseBuffer = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.muted) this.stopBgmTimer();
    else if (this.bgmEnabled && this.currentBgm) this.startBgmTimer();
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setBgmEnabled(enabled) {
    this.bgmEnabled = enabled;
    if (!enabled) this.stopBgmTimer();
    else if (!this.muted && this.currentBgm) this.startBgmTimer();
  }

  toggleBgm() {
    this.setBgmEnabled(!this.bgmEnabled);
    return this.bgmEnabled;
  }

  setBgmVolume(volume) {
    const v = Number(volume);
    this.bgmVolume = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1.0;
  }

  setSeVolume(volume) {
    const v = Number(volume);
    this.seVolume = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1.0;
  }

  playBgm(track) {
    const resolved = track === "battle" ? "battle_meadow" : track;
    if (this.currentBgm === resolved && this.bgmTimer) return;
    this.currentBgm = resolved;
    this.bgmStep = 0;
    this.stopBgmTimer();
    if (!this.muted && this.bgmEnabled && resolved) {
      this.startBgmTimer();
    }
  }

  stopBgmTimer() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  getNoiseBuffer() {
    if (!this.ctx) return null;
    if (!this._noiseBuffer) {
      const length = Math.floor(this.ctx.sampleRate * 0.12);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this._noiseBuffer = buffer;
    }
    return this._noiseBuffer;
  }

  playBgmNote({ type = "triangle", freq, duration = 0.14, gain = 0.015, attack = 0.008, delay = 0 }) {
    if (this.muted || !this.bgmEnabled || !this.ctx || !freq || freq <= 0) return;
    const finalGain = gain * this.bgmVolume;
    if (finalGain <= 0.0004) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const vol = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    const safeAtk = Math.min(attack, duration * 0.35);
    vol.gain.setValueAtTime(0.0001, now);
    vol.gain.linearRampToValueAtTime(finalGain, now + safeAtk);
    vol.gain.exponentialRampToValueAtTime(Math.max(0.0001, finalGain * 0.06), now + duration);

    osc.connect(vol);
    vol.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  playBgmDrum(hit) {
    if (this.muted || !this.bgmEnabled || !this.ctx || this.bgmVolume <= 0.001) return;
    const now = this.ctx.currentTime;
    if (hit === "K") {
      const g = 0.032 * this.bgmVolume;
      const osc = this.ctx.createOscillator();
      const vol = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(130, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.085);
      vol.gain.setValueAtTime(g, now);
      vol.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(vol);
      vol.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.095);
    } else if (hit === "S") {
      const buf = this.getNoiseBuffer();
      if (buf) {
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "highpass";
        filter.frequency.setValueAtTime(1600, now);
        const vol = this.ctx.createGain();
        vol.gain.setValueAtTime(0.015 * this.bgmVolume, now);
        vol.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
        src.connect(filter);
        filter.connect(vol);
        vol.connect(this.ctx.destination);
        src.start(now);
        src.stop(now + 0.07);
      }
      const osc = this.ctx.createOscillator();
      const vol2 = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.05);
      vol2.gain.setValueAtTime(0.014 * this.bgmVolume, now);
      vol2.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(vol2);
      vol2.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (hit === "H") {
      const buf = this.getNoiseBuffer();
      if (!buf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(5200, now);
      const vol = this.ctx.createGain();
      vol.gain.setValueAtTime(0.009 * this.bgmVolume, now);
      vol.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
      src.connect(filter);
      filter.connect(vol);
      vol.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + 0.035);
    }
  }

  startBgmTimer() {
    this.stopBgmTimer();
    const t = BGM_TRACKS[this.currentBgm] || BGM_TRACKS.battle_meadow;
    if (!t) return;
    const stepSec = t.tempoMs / 1000;
    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.bgmEnabled || !this.ctx || this.ctx.state !== "running") return;
      const idx = this.bgmStep;
      this.bgmStep += 1;
      for (const voiceKey of ["lead", "arp", "bass"]) {
        const v = t[voiceKey];
        if (!v || !v.notes?.length) continue;
        const freq = v.notes[idx % v.notes.length];
        if (freq > 0) {
          const atk = v.attack ?? (voiceKey === "bass" ? 0.01 : 0.008);
          this.playBgmNote({
            type: v.wave,
            freq,
            duration: stepSec * (v.len || 0.78),
            gain: v.gain,
            attack: atk,
          });
          if (v.echo) {
            this.playBgmNote({
              type: v.wave,
              freq,
              duration: stepSec * (v.len || 0.78) * 1.15,
              gain: v.gain * 0.36,
              attack: atk,
              delay: stepSec * 1.5,
            });
          }
        }
      }
      if (t.drums) {
        const hit = t.drums[idx % t.drums.length];
        if (hit && hit !== ".") this.playBgmDrum(hit);
      }
    }, t.tempoMs);
  }

  playTone({ type = "square", freq = 440, endFreq = null, duration = 0.08, gain = 0.12, delay = 0, channel = "se" }) {
    if (this.muted) return;
    const volumeScale = channel === "bgm" ? this.bgmVolume : this.seVolume;
    const finalGain = gain * volumeScale;
    if (finalGain <= 0.0005) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const vol = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    vol.gain.setValueAtTime(finalGain, now);
    vol.gain.exponentialRampToValueAtTime(Math.max(0.0001, Math.min(0.001, finalGain * 0.05)), now + duration);

    osc.connect(vol);
    vol.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playSlash(weaponType = "sword") {
    if (weaponType === "dagger") {
      this.playTone({ type: "triangle", freq: 880, endFreq: 320, duration: 0.055, gain: 0.08 });
    } else if (weaponType === "greatsword") {
      this.playTone({ type: "sawtooth", freq: 240, endFreq: 85, duration: 0.15, gain: 0.11 });
    } else if (weaponType === "spear") {
      this.playTone({ type: "triangle", freq: 660, endFreq: 220, duration: 0.08, gain: 0.09 });
    } else if (weaponType === "staff") {
      this.playTone({ type: "sine", freq: 520, endFreq: 980, duration: 0.11, gain: 0.09 });
    } else {
      this.playTone({ type: "triangle", freq: 520, endFreq: 180, duration: 0.08, gain: 0.09 });
    }
  }

  playHit(isCrit = false) {
    if (isCrit) {
      this.playTone({ type: "square", freq: 620, endFreq: 1240, duration: 0.07, gain: 0.1 });
    } else {
      this.playTone({ type: "square", freq: 200, endFreq: 90, duration: 0.05, gain: 0.07 });
    }
  }

  playMagicBoom() {
    this.playTone({ type: "sawtooth", freq: 340, endFreq: 75, duration: 0.14, gain: 0.1 });
  }

  playPlayerHurt() {
    this.playTone({ type: "sawtooth", freq: 180, endFreq: 70, duration: 0.14, gain: 0.13 });
  }

  playGem() {
    this.playTone({ type: "sine", freq: 880, endFreq: 1320, duration: 0.06, gain: 0.07 });
  }

  playHeal() {
    this.playTone({ type: "sine", freq: 523, duration: 0.08, gain: 0.09, delay: 0 });
    this.playTone({ type: "sine", freq: 659, duration: 0.08, gain: 0.09, delay: 0.06 });
    this.playTone({ type: "sine", freq: 784, duration: 0.12, gain: 0.09, delay: 0.12 });
  }

  playMagnet() {
    this.playTone({ type: "triangle", freq: 440, endFreq: 1200, duration: 0.22, gain: 0.1 });
  }

  playEnemyShot() {
    this.playTone({ type: "sawtooth", freq: 300, endFreq: 170, duration: 0.07, gain: 0.05 });
  }

  playElementOrb() {
    this.playTone({ type: "triangle", freq: 740, endFreq: 1480, duration: 0.08, gain: 0.08 });
  }

  playElement(kind) {
    if (kind === "thunder") {
      this.playTone({ type: "sawtooth", freq: 920, endFreq: 160, duration: 0.09, gain: 0.08 });
    } else if (kind === "ice") {
      this.playTone({ type: "sine", freq: 1400, endFreq: 2100, duration: 0.09, gain: 0.08 });
    } else if (kind === "plasma") {
      this.playTone({ type: "sawtooth", freq: 420, endFreq: 95, duration: 0.16, gain: 0.11 });
    }
  }

  playLevelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone({ type: "square", freq: n, duration: 0.11, gain: 0.09, delay: i * 0.075 });
    });
  }

  playChest() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, i) => {
      this.playTone({ type: "triangle", freq: n, duration: 0.12, gain: 0.12, delay: i * 0.07 });
    });
  }

  playGachaCharge() {
    const notes = [330, 392, 440, 523.25, 587.33, 659.25];
    notes.forEach((n, i) => {
      this.playTone({ type: "triangle", freq: n, duration: 0.09, gain: 0.08 + i * 0.008, delay: i * 0.12 });
    });
  }

  playGachaReveal(rarity = "common") {
    if (rarity === "legendary") {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
      notes.forEach((n, i) => {
        this.playTone({ type: "square", freq: n, duration: 0.15, gain: 0.11, delay: i * 0.065 });
      });
    } else if (rarity === "epic") {
      const notes = [440, 554.37, 659.25, 880, 1108.73];
      notes.forEach((n, i) => {
        this.playTone({ type: "triangle", freq: n, duration: 0.14, gain: 0.11, delay: i * 0.07 });
      });
    } else if (rarity === "rare") {
      this.playChest();
    } else {
      this.playTone({ type: "triangle", freq: 523.25, duration: 0.1, gain: 0.09, delay: 0 });
      this.playTone({ type: "triangle", freq: 783.99, duration: 0.14, gain: 0.1, delay: 0.08 });
    }
  }

  playEquip() {
    this.playTone({ type: "triangle", freq: 440, endFreq: 660, duration: 0.07, gain: 0.09 });
  }

  playUpgrade() {
    this.playTone({ type: "square", freq: 523, duration: 0.08, gain: 0.09, delay: 0 });
    this.playTone({ type: "square", freq: 784, duration: 0.12, gain: 0.1, delay: 0.08 });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone({ type: "square", freq: n, duration: 0.14, gain: 0.1, delay: i * 0.1 });
    });
  }

  playDefeat() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => {
      this.playTone({ type: "sawtooth", freq: n, duration: 0.18, gain: 0.09, delay: i * 0.14 });
    });
  }
}

export const sound = new SoundEngine();
