import { AppSettings } from '../types/mixel';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private settings: Pick<
    AppSettings,
    'typingSounds' | 'soundVolume' | 'backgroundMusic' | 'musicVolume' | 'muted'
  > = {
    typingSounds: true,
    soundVolume: 0.6,
    backgroundMusic: false,
    musicVolume: 0.25,
    muted: false,
  };

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public updateSettings(next: Pick<AppSettings, 'typingSounds' | 'soundVolume' | 'backgroundMusic' | 'musicVolume' | 'muted'>) {
    const wasMusicOn = this.settings.backgroundMusic && !this.settings.muted;
    this.settings = { ...next };
    const isMusicOn = this.settings.backgroundMusic && !this.settings.muted;
    if (isMusicOn && !wasMusicOn) {
      this.startMusicLoop();
    } else if (!isMusicOn && wasMusicOn) {
      this.stopMusicLoop();
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volumeMultiplier = 1,
    endFreq?: number
  ) {
    if (this.settings.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const vol = Math.max(0.001, Math.min(0.45, this.settings.soundVolume * 0.22 * volumeMultiplier));

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec);
  }

  public playKeyClick() {
    if (!this.settings.typingSounds || this.settings.muted) return;
    this.playTone(540, 0.045, 'triangle', 0.55, 320);
  }

  public playError() {
    if (!this.settings.typingSounds || this.settings.muted) return;
    this.playTone(190, 0.11, 'sawtooth', 0.45, 130);
  }

  public playPop() {
    if (this.settings.muted) return;
    this.playTone(420, 0.09, 'sine', 0.9, 880);
  }

  public playLaser() {
    if (this.settings.muted) return;
    this.playTone(900, 0.12, 'sawtooth', 0.5, 220);
  }

  public playCoin() {
    if (this.settings.muted) return;
    this.playTone(660, 0.08, 'sine', 0.8);
    setTimeout(() => this.playTone(880, 0.12, 'sine', 0.8), 65);
  }

  public playSuccess() {
    if (this.settings.muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.18, 'triangle', 0.85), idx * 90);
    });
  }

  public playAchievement() {
    if (this.settings.muted) return;
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.24, 'sine', 0.9), idx * 110);
    });
  }

  private startMusicLoop() {
    if (this.musicTimer !== null || typeof window === 'undefined') return;
    // Gentle C-major pentatonic study arpeggio
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66];
    this.musicTimer = window.setInterval(() => {
      if (this.settings.muted || !this.settings.backgroundMusic) return;
      const ctx = this.getContext();
      if (!ctx) return;
      const freq = scale[this.musicStep % scale.length];
      this.musicStep += 1;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const vol = Math.max(0.001, Math.min(0.12, this.settings.musicVolume * 0.08));
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.68);
    }, 700);
  }

  private stopMusicLoop() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
