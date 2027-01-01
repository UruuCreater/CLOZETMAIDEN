// Web Audio API によるレトロ効果音エンジン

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
    if (this.currentBgm === track && this.bgmTimer) return;
    this.currentBgm = track;
    this.bgmStep = 0;
    this.stopBgmTimer();
    if (!this.muted && this.bgmEnabled && track) {
      this.startBgmTimer();
    }
  }

  stopBgmTimer() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  startBgmTimer() {
    this.stopBgmTimer();
    const tracks = {
      camp: {
        tempoMs: 260,
        wave: "triangle",
        gain: 0.032,
        notes: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 698.46, 523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 0],
      },
      battle: {
        tempoMs: 175,
        wave: "square",
        gain: 0.022,
        notes: [392.0, 523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0, 523.25, 659.25, 587.33, 523.25, 493.88, 440.0, 392.0],
      },
      boss: {
        tempoMs: 140,
        wave: "sawtooth",
        gain: 0.024,
        notes: [220.0, 261.63, 311.13, 329.63, 440.0, 329.63, 311.13, 261.63, 233.08, 293.66, 349.23, 329.63, 293.66, 261.63, 246.94, 220.0],
      },
    };
    const t = tracks[this.currentBgm];
    if (!t) return;
    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.bgmEnabled || !this.ctx || this.ctx.state !== "running") return;
      const freq = t.notes[this.bgmStep % t.notes.length];
      this.bgmStep += 1;
      if (freq > 0) {
        this.playTone({ type: t.wave, freq, duration: (t.tempoMs / 1000) * 0.78, gain: t.gain, channel: "bgm" });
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
