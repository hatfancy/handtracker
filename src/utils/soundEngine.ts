import { GestureId } from '../types/gestures';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private getContext(): AudioContext | null {
    if (this.muted) return null;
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

  public unlock(): void {
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    delay = 0,
    volume = 0.22,
    endFreq?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoiseBurst(duration: number, centerFreq: number, q = 1.4, volume = 0.45, delay = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(centerFreq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  public playGesture(id: GestureId): void {
    if (this.muted) return;

    switch (id) {
      case 'clap':
        // Crisp layered hand clap + bright celebratory sparkle
        this.playNoiseBurst(0.16, 1450, 1.1, 0.55, 0);
        this.playNoiseBurst(0.14, 2400, 1.8, 0.35, 0.015);
        this.playTone(880, 0.14, 'triangle', 0.03, 0.12, 1320);
        break;

      case 'fist':
        // Heavy arcade impact punch
        this.playTone(155, 0.22, 'triangle', 0, 0.35, 42);
        this.playNoiseBurst(0.12, 320, 0.8, 0.35, 0);
        break;

      case 'open_palm':
        // Friendly ascending greeting chime
        this.playTone(523.25, 0.14, 'sine', 0, 0.16);
        this.playTone(659.25, 0.14, 'sine', 0.06, 0.16);
        this.playTone(783.99, 0.18, 'sine', 0.12, 0.16);
        this.playTone(987.77, 0.24, 'triangle', 0.18, 0.14);
        break;

      case 'peace':
        // Sparkly bright arpeggio
        this.playTone(587.33, 0.12, 'triangle', 0, 0.16);
        this.playTone(739.99, 0.12, 'triangle', 0.055, 0.16);
        this.playTone(880.0, 0.14, 'triangle', 0.11, 0.16);
        this.playTone(1174.66, 0.24, 'sine', 0.165, 0.18);
        break;

      case 'thumbs_up':
        // Crisp approval two-note ding
        this.playTone(523.25, 0.12, 'sine', 0, 0.18);
        this.playTone(783.99, 0.26, 'triangle', 0.08, 0.22);
        break;

      case 'thumbs_down':
        // Playful descending cartoon wah
        this.playTone(349.23, 0.14, 'sawtooth', 0, 0.1, 311.13);
        this.playTone(293.66, 0.16, 'sawtooth', 0.12, 0.1, 246.94);
        this.playTone(220.0, 0.28, 'sawtooth', 0.24, 0.1, 174.61);
        break;

      case 'pointing':
        // Crisp directional radar ping
        this.playTone(740, 0.12, 'sine', 0, 0.18, 1240);
        break;

      case 'ok':
        // Crystalline precision bell
        this.playTone(880, 0.22, 'sine', 0, 0.18);
        this.playTone(1318.51, 0.28, 'sine', 0.04, 0.14);
        break;

      case 'rock_on':
        // Electric synth power chord stab
        this.playTone(164.81, 0.34, 'sawtooth', 0, 0.12);
        this.playTone(246.94, 0.34, 'sawtooth', 0, 0.1);
        this.playTone(329.63, 0.34, 'square', 0.01, 0.08);
        this.playNoiseBurst(0.08, 2200, 1.2, 0.18, 0);
        break;

      case 'pinch':
        // Tight elastic snap pluck
        this.playTone(520, 0.09, 'sine', 0, 0.2, 1480);
        break;

      case 'stop':
        // Bold double-tone warning alert
        this.playTone(440, 0.12, 'square', 0, 0.11);
        this.playTone(440, 0.16, 'square', 0.14, 0.12);
        break;

      case 'double_thumbs_up':
        // Grand celebration arcade fanfare
        this.playTone(523.25, 0.12, 'triangle', 0, 0.18);
        this.playTone(659.25, 0.12, 'triangle', 0.07, 0.18);
        this.playTone(783.99, 0.12, 'triangle', 0.14, 0.18);
        this.playTone(1046.5, 0.36, 'triangle', 0.21, 0.22);
        this.playTone(1318.5, 0.36, 'sine', 0.21, 0.14);
        break;

      case 'heart_hands':
        // Warm lush shimmering chord swell
        this.playTone(440, 0.38, 'sine', 0, 0.14);
        this.playTone(554.37, 0.38, 'sine', 0.05, 0.14);
        this.playTone(659.25, 0.42, 'sine', 0.1, 0.14);
        this.playTone(880, 0.48, 'triangle', 0.15, 0.12);
        break;

      case 'vulcan':
        // Sci-fi harmonic beam chord
        this.playTone(392, 0.32, 'sine', 0, 0.14, 587.33);
        this.playTone(587.33, 0.36, 'triangle', 0.06, 0.14, 880);
        break;

      case 'ily':
        // Bright affectionate rising chime
        this.playTone(523.25, 0.16, 'sine', 0, 0.15);
        this.playTone(659.25, 0.16, 'sine', 0.08, 0.15);
        this.playTone(1046.5, 0.28, 'triangle', 0.16, 0.18);
        break;

      case 'call_me':
        // Retro telephone double-ring trill
        this.playTone(784, 0.08, 'sine', 0, 0.16);
        this.playTone(987.77, 0.08, 'sine', 0.06, 0.16);
        this.playTone(784, 0.08, 'sine', 0.14, 0.16);
        this.playTone(987.77, 0.14, 'sine', 0.2, 0.18);
        break;

      case 'finger_gun':
        // Crisp arcade laser zap
        this.playTone(1100, 0.16, 'sawtooth', 0, 0.14, 220);
        this.playNoiseBurst(0.08, 1800, 1.0, 0.24, 0);
        break;

      case 'crossed_fingers':
        // Magical lucky glissando
        this.playTone(659.25, 0.1, 'sine', 0, 0.14);
        this.playTone(880, 0.1, 'sine', 0.06, 0.14);
        this.playTone(1174.66, 0.22, 'sine', 0.12, 0.16);
        break;

      case 'three_fingers':
        // Three quick ascending pips
        this.playTone(523.25, 0.08, 'triangle', 0, 0.15);
        this.playTone(659.25, 0.08, 'triangle', 0.07, 0.15);
        this.playTone(783.99, 0.14, 'triangle', 0.14, 0.17);
        break;

      case 'four_fingers':
        // Four crisp ascending pips
        this.playTone(440, 0.07, 'triangle', 0, 0.14);
        this.playTone(554.37, 0.07, 'triangle', 0.06, 0.14);
        this.playTone(659.25, 0.07, 'triangle', 0.12, 0.14);
        this.playTone(880, 0.15, 'triangle', 0.18, 0.17);
        break;

      case 'fist_bump':
        // Heavy dual-fist bass boom + spark
        this.playTone(130, 0.28, 'triangle', 0, 0.36, 38);
        this.playNoiseBurst(0.14, 420, 0.9, 0.4, 0);
        this.playTone(523.25, 0.18, 'sine', 0.04, 0.12);
        break;

      case 'double_peace':
        this.playTone(587.33, 0.1, 'triangle', 0, 0.16);
        this.playTone(880, 0.12, 'triangle', 0.06, 0.16);
        this.playTone(1174.66, 0.22, 'sine', 0.12, 0.18);
        this.playTone(1479.98, 0.28, 'sine', 0.18, 0.16);
        break;

      case 'double_rock':
        this.playTone(146.83, 0.38, 'sawtooth', 0, 0.13);
        this.playTone(220, 0.38, 'sawtooth', 0, 0.11);
        this.playTone(293.66, 0.38, 'square', 0.01, 0.09);
        this.playNoiseBurst(0.12, 2400, 1.1, 0.24, 0);
        break;

      case 'double_ok':
        this.playTone(880, 0.2, 'sine', 0, 0.16);
        this.playTone(1318.51, 0.24, 'sine', 0.05, 0.16);
        this.playTone(1760, 0.3, 'sine', 0.1, 0.14);
        break;

      case 'double_pointing':
        this.playTone(660, 0.1, 'sine', 0, 0.16, 1320);
        this.playTone(880, 0.12, 'sine', 0.07, 0.16, 1560);
        break;
    }
  }

  public playTick(urgent = false): void {
    if (this.muted) return;
    this.playTone(urgent ? 980 : 660, 0.06, 'sine', 0, urgent ? 0.14 : 0.08);
  }

  public playGameOver(): void {
    if (this.muted) return;
    this.playTone(330, 0.18, 'sawtooth', 0, 0.14, 290);
    this.playTone(260, 0.2, 'sawtooth', 0.16, 0.14, 210);
    this.playTone(175, 0.45, 'sawtooth', 0.34, 0.16, 95);
  }
}

export const soundEngine = new SoundEngine();
