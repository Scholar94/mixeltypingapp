import { AppSettings } from '../types/mixel';

export interface FingerGuideInfo {
  label: string;
  shortLabel: string;
  hex: string;
  homeKey: string;
}

const FINGER_MAP: Record<string, FingerGuideInfo> = {
  // Left Pinky
  q: { label: 'Left Pinky', shortLabel: 'L Pinky', hex: '#7C3AED', homeKey: 'A' },
  a: { label: 'Left Pinky', shortLabel: 'L Pinky', hex: '#7C3AED', homeKey: 'A' },
  z: { label: 'Left Pinky', shortLabel: 'L Pinky', hex: '#7C3AED', homeKey: 'A' },
  // Left Ring
  w: { label: 'Left Ring', shortLabel: 'L Ring', hex: '#2563EB', homeKey: 'S' },
  s: { label: 'Left Ring', shortLabel: 'L Ring', hex: '#2563EB', homeKey: 'S' },
  x: { label: 'Left Ring', shortLabel: 'L Ring', hex: '#2563EB', homeKey: 'S' },
  // Left Middle
  e: { label: 'Left Middle', shortLabel: 'L Middle', hex: '#059669', homeKey: 'D' },
  d: { label: 'Left Middle', shortLabel: 'L Middle', hex: '#059669', homeKey: 'D' },
  c: { label: 'Left Middle', shortLabel: 'L Middle', hex: '#059669', homeKey: 'D' },
  // Left Index
  r: { label: 'Left Index', shortLabel: 'L Index', hex: '#EA580C', homeKey: 'F' },
  f: { label: 'Left Index', shortLabel: 'L Index', hex: '#EA580C', homeKey: 'F' },
  v: { label: 'Left Index', shortLabel: 'L Index', hex: '#EA580C', homeKey: 'F' },
  t: { label: 'Left Index', shortLabel: 'L Index', hex: '#EA580C', homeKey: 'F' },
  g: { label: 'Left Index', shortLabel: 'L Index', hex: '#EA580C', homeKey: 'F' },
  b: { label: 'Left Index', shortLabel: 'L Index', hex: '#EA580C', homeKey: 'F' },
  // Right Index
  y: { label: 'Right Index', shortLabel: 'R Index', hex: '#0D9488', homeKey: 'J' },
  h: { label: 'Right Index', shortLabel: 'R Index', hex: '#0D9488', homeKey: 'J' },
  n: { label: 'Right Index', shortLabel: 'R Index', hex: '#0D9488', homeKey: 'J' },
  u: { label: 'Right Index', shortLabel: 'R Index', hex: '#0D9488', homeKey: 'J' },
  j: { label: 'Right Index', shortLabel: 'R Index', hex: '#0D9488', homeKey: 'J' },
  m: { label: 'Right Index', shortLabel: 'R Index', hex: '#0D9488', homeKey: 'J' },
  // Right Middle
  i: { label: 'Right Middle', shortLabel: 'R Middle', hex: '#4F46E5', homeKey: 'K' },
  k: { label: 'Right Middle', shortLabel: 'R Middle', hex: '#4F46E5', homeKey: 'K' },
  // Right Ring
  o: { label: 'Right Ring', shortLabel: 'R Ring', hex: '#E11D48', homeKey: 'L' },
  l: { label: 'Right Ring', shortLabel: 'R Ring', hex: '#E11D48', homeKey: 'L' },
  // Right Pinky
  p: { label: 'Right Pinky', shortLabel: 'R Pinky', hex: '#D97706', homeKey: ';' },
  ';': { label: 'Right Pinky', shortLabel: 'R Pinky', hex: '#D97706', homeKey: ';' },
  // Thumb
  ' ': { label: 'Thumb', shortLabel: 'Thumb', hex: '#64748B', homeKey: 'Space' },
};

export function getFingerGuideForChar(ch: string): FingerGuideInfo {
  const lower = (ch || '').toLowerCase();
  return (
    FINGER_MAP[lower] || {
      label: 'Right Index',
      shortLabel: 'R Index',
      hex: '#0D9488',
      homeKey: 'J',
    }
  );
}

class VoiceCoachEngine {
  private enabled = true;
  private muted = false;
  private rate = 0.95;
  private volume = 0.85;
  private lastSpokenAt = 0;
  private preferredVoice: SpeechSynthesisVoice | null = null;

  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public updateSettings(
    next: Pick<AppSettings, 'voiceCoach' | 'voiceRate' | 'muted' | 'soundVolume'>
  ) {
    this.enabled = next.voiceCoach;
    this.muted = next.muted;
    this.rate = Math.max(0.7, Math.min(1.3, next.voiceRate || 0.95));
    this.volume = Math.max(0.2, Math.min(1, next.soundVolume || 0.85));
    if (!this.enabled || this.muted) {
      this.stop();
    }
  }

  private pickVoice(): SpeechSynthesisVoice | null {
    if (!this.isSupported()) return null;
    if (this.preferredVoice) return this.preferredVoice;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;
    const picked =
      voices.find((v) => v.lang.startsWith('en') && /natural|zira|aria|jenny|samantha|google/i.test(v.name)) ||
      voices.find((v) => v.lang.startsWith('en-US')) ||
      voices.find((v) => v.lang.startsWith('en')) ||
      voices[0];
    this.preferredVoice = picked || null;
    return this.preferredVoice;
  }

  public stop() {
    if (!this.isSupported()) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }

  public speak(
    text: string,
    options: { interrupt?: boolean; rate?: number; force?: boolean } = {}
  ) {
    if (!this.isSupported()) return;
    if (!options.force && (!this.enabled || this.muted)) return;
    const clean = text.trim();
    if (!clean) return;

    try {
      if (options.interrupt !== false) {
        window.speechSynthesis.cancel();
      }
      const utter = new SpeechSynthesisUtterance(clean);
      const voice = this.pickVoice();
      if (voice) utter.voice = voice;
      utter.lang = voice?.lang || 'en-US';
      utter.rate = options.rate ?? this.rate;
      utter.pitch = 1.04;
      utter.volume = this.volume;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech synthesis restrictions
    }
  }

  public speakKeyPrompt(char: string, includeFinger = true, minGapMs = 450) {
    if (!this.enabled || this.muted || !this.isSupported()) return;
    const now = Date.now();
    if (now - this.lastSpokenAt < minGapMs) return;
    this.lastSpokenAt = now;

    const spokenKey =
      char === ' '
        ? 'Spacebar'
        : char === ';'
          ? 'semicolon'
          : /^[A-Z]$/.test(char)
            ? `capital ${char}`
            : char.toUpperCase();

    if (includeFinger) {
      const finger = getFingerGuideForChar(char);
      this.speak(`Press ${spokenKey} with your ${finger.label} finger`, {
        interrupt: true,
        rate: Math.min(1.15, this.rate + 0.05),
      });
    } else {
      this.speak(spokenKey, {
        interrupt: true,
        rate: Math.min(1.2, this.rate + 0.1),
      });
    }
  }

  public speakSample() {
    this.speak(
      'Hello! I am your Mixel voice coach. Place your index fingers on F and J, relax your wrists, and follow along!',
      { interrupt: true, force: true }
    );
  }
}

export const voiceCoach = new VoiceCoachEngine();
