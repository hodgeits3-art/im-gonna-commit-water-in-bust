import { ZoneId } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private stepIdx = 0;
  private currentZone: ZoneId = 'emerald-coast';
  private ringAlt = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopMusic();
    } else {
      this.startMusic(this.currentZone);
    }
  }

  public isSfxEnabled() {
    return this.sfxEnabled;
  }

  public isMusicEnabled() {
    return this.musicEnabled;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainPeak = 0.08,
    delay = 0
  ) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playJump() {
    this.playTone(260, 620, 0.14, 'square', 0.07);
  }

  public playRing() {
    this.ringAlt = !this.ringAlt;
    if (this.ringAlt) {
      this.playTone(988, 988, 0.06, 'sine', 0.09, 0);
      this.playTone(1319, 1319, 0.16, 'sine', 0.09, 0.055);
    } else {
      this.playTone(1046, 1046, 0.06, 'sine', 0.09, 0);
      this.playTone(1397, 1397, 0.16, 'sine', 0.09, 0.055);
    }
  }

  public playSpinDashCharge(chargeLevel: number) {
    const base = 180 + Math.min(chargeLevel, 8) * 45;
    this.playTone(base, base * 1.25, 0.07, 'sawtooth', 0.06);
  }

  public playSpinDashRelease() {
    this.playTone(220, 880, 0.18, 'sawtooth', 0.08);
    this.playTone(440, 1120, 0.22, 'triangle', 0.06, 0.03);
  }

  public playDropDash() {
    this.playTone(300, 920, 0.15, 'sawtooth', 0.075);
  }

  public playSpring() {
    this.playTone(220, 880, 0.22, 'triangle', 0.11);
    this.playTone(440, 1180, 0.18, 'square', 0.05, 0.04);
  }

  public playDashPad() {
    this.playTone(360, 1080, 0.18, 'sawtooth', 0.08);
  }

  public playPopBadnik() {
    this.playTone(480, 120, 0.12, 'square', 0.09);
    this.playTone(720, 960, 0.09, 'triangle', 0.06, 0.04);
  }

  public playMonitorBreak() {
    this.playTone(540, 160, 0.12, 'square', 0.08);
    this.playTone(784, 1046, 0.18, 'sine', 0.08, 0.06);
  }

  public playCheckpoint() {
    this.playTone(523, 523, 0.08, 'triangle', 0.09, 0);
    this.playTone(659, 659, 0.08, 'triangle', 0.09, 0.08);
    this.playTone(784, 784, 0.16, 'triangle', 0.09, 0.16);
  }

  public playRingScatter() {
    for (let i = 0; i < 4; i++) {
      this.playTone(1100 - i * 110, 800, 0.08, 'sine', 0.06, i * 0.04);
    }
  }

  public playHurt() {
    this.playTone(240, 75, 0.28, 'sawtooth', 0.1);
  }

  public playFlyTick() {
    this.playTone(180, 260, 0.05, 'triangle', 0.035);
  }

  public playGoal() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.09, 0.18, 0.27, 0.42, 0.54];
    notes.forEach((n, i) => {
      this.playTone(n, n, i === notes.length - 1 ? 0.35 : 0.11, 'square', 0.075, times[i]);
    });
  }

  public playPeeloutCharge(level: number) {
    const freq = 240 + Math.min(level, 10) * 55;
    this.playTone(freq, freq * 1.18, 0.05, 'triangle', 0.055);
  }

  public playPeeloutRelease() {
    this.playTone(320, 1280, 0.22, 'sawtooth', 0.085);
    this.playTone(640, 1560, 0.18, 'triangle', 0.06, 0.03);
  }

  public playBossHit() {
    this.playTone(180, 65, 0.18, 'sawtooth', 0.1);
    this.playTone(320, 110, 0.14, 'square', 0.07, 0.02);
  }

  public playBossDefeat() {
    for (let i = 0; i < 4; i++) {
      this.playTone(220 - i * 25, 50, 0.2, 'sawtooth', 0.09, i * 0.12);
    }
  }

  public playEmeraldGet() {
    const notes = [659.25, 783.99, 987.77, 1318.5, 1567.98];
    notes.forEach((n, i) => {
      this.playTone(n, n, i === notes.length - 1 ? 0.42 : 0.1, 'sine', 0.09, i * 0.08);
    });
  }

  public playHammerSwing() {
    this.playTone(340, 680, 0.09, 'triangle', 0.08);
    this.playTone(190, 110, 0.11, 'square', 0.05, 0.04);
  }

  public playChaosDash() {
    this.playTone(420, 1240, 0.16, 'sawtooth', 0.08);
    this.playTone(880, 1480, 0.12, 'sine', 0.06, 0.02);
  }

  public playFireDash() {
    this.playTone(280, 740, 0.18, 'sawtooth', 0.085);
    this.playTone(140, 420, 0.16, 'square', 0.05, 0.03);
  }

  public playBubbleBounce() {
    this.playTone(220, 520, 0.14, 'sine', 0.1);
    this.playTone(360, 680, 0.12, 'triangle', 0.06, 0.04);
  }

  public playLightningJump() {
    this.playTone(620, 1380, 0.13, 'square', 0.07);
    this.playTone(940, 1680, 0.11, 'sine', 0.06, 0.02);
  }

  public playSuperTransform() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    chord.forEach((f, idx) => {
      this.playTone(f, f * 1.04, 0.28, 'sawtooth', 0.065, idx * 0.045);
    });
  }

  public playPsychicDash() {
    this.playTone(540, 1180, 0.16, 'sine', 0.08);
    this.playTone(810, 1420, 0.18, 'triangle', 0.055, 0.02);
  }

  public playBlazeSpin() {
    this.playTone(300, 960, 0.16, 'sawtooth', 0.08);
    this.playTone(460, 1120, 0.14, 'triangle', 0.06, 0.03);
  }

  public playOverdrive() {
    this.playTone(220, 1320, 0.18, 'square', 0.075);
    this.playTone(440, 1560, 0.14, 'sawtooth', 0.055, 0.02);
  }

  public playTagSwap() {
    this.playTone(587.33, 880, 0.08, 'triangle', 0.08);
    this.playTone(880, 1318.5, 0.11, 'sine', 0.07, 0.04);
  }

  public startMusic(zone: ZoneId) {
    this.currentZone = zone;
    this.stopMusic();
    if (!this.musicEnabled) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const patterns: Record<ZoneId, { tempoMs: number; lead: number[]; bass: number[] }> = {
      'emerald-coast': {
        tempoMs: 145,
        lead: [523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 523.25, 587.33, 659.25, 783.99, 0, 880, 783.99, 659.25, 587.33],
        bass: [130.81, 130.81, 261.63, 130.81, 146.83, 146.83, 293.66, 146.83, 164.81, 164.81, 329.63, 164.81, 196.0, 196.0, 164.81, 146.83],
      },
      'sunset-canyon': {
        tempoMs: 138,
        lead: [440, 523.25, 587.33, 0, 659.25, 587.33, 523.25, 440, 392, 440, 523.25, 659.25, 783.99, 659.25, 587.33, 523.25],
        bass: [110, 220, 110, 220, 130.81, 261.63, 130.81, 261.63, 98, 196, 98, 196, 146.83, 146.83, 164.81, 196],
      },
      'starlight-foundry': {
        tempoMs: 130,
        lead: [329.63, 0, 392, 493.88, 659.25, 0, 587.33, 493.88, 440, 493.88, 523.25, 0, 659.25, 587.33, 523.25, 493.88],
        bass: [82.41, 164.81, 82.41, 164.81, 98.0, 196.0, 98.0, 196.0, 110.0, 220.0, 110.0, 220.0, 123.47, 146.83, 164.81, 123.47],
      },
      'glacier-peaks': {
        tempoMs: 140,
        lead: [659.25, 783.99, 987.77, 0, 880, 783.99, 659.25, 587.33, 659.25, 0, 783.99, 880, 987.77, 1174.66, 987.77, 783.99],
        bass: [164.81, 164.81, 329.63, 164.81, 146.83, 146.83, 293.66, 146.83, 130.81, 130.81, 261.63, 130.81, 196.0, 196.0, 146.83, 164.81],
      },
      'mystic-canopy': {
        tempoMs: 142,
        lead: [392, 493.88, 587.33, 659.25, 587.33, 0, 493.88, 440, 392, 440, 493.88, 0, 587.33, 659.25, 783.99, 659.25],
        bass: [98.0, 196.0, 98.0, 196.0, 123.47, 246.94, 123.47, 246.94, 110.0, 220.0, 110.0, 220.0, 146.83, 164.81, 196.0, 146.83],
      },
      'magma-core': {
        tempoMs: 122,
        lead: [329.63, 392, 440, 329.63, 493.88, 440, 392, 329.63, 293.66, 329.63, 392, 440, 523.25, 493.88, 440, 392],
        bass: [82.41, 82.41, 164.81, 82.41, 87.31, 87.31, 174.61, 87.31, 73.42, 73.42, 146.83, 73.42, 98.0, 110.0, 123.47, 98.0],
      },
      'orbital-colony': {
        tempoMs: 126,
        lead: [523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 523.25, 587.33, 739.99, 880, 0, 1046.5, 987.77, 880, 783.99],
        bass: [130.81, 261.63, 130.81, 261.63, 123.47, 246.94, 123.47, 246.94, 146.83, 293.66, 146.83, 293.66, 164.81, 196.0, 220.0, 196.0],
      },
    };

    const pat = patterns[zone];
    this.stepIdx = 0;

    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.stepIdx % pat.lead.length;
      const leadFreq = pat.lead[idx];
      const bassFreq = pat.bass[idx];
      const now = this.ctx.currentTime;

      if (leadFreq > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(leadFreq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.032, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.12);
      }

      if (bassFreq > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(bassFreq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.02, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.11);
      }

      this.stepIdx++;
    }, pat.tempoMs);
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
