import type { SoundKind } from './units';

// Small procedural sound engine: no audio files, everything synthesized in code.
export class SoundFX {
  enabled = true;
  private ctx: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  private last: Record<string, number> = {};

  unlock() {
    if (!this.enabled) return false;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return false;
      try {
        this.ctx = new AC();
      } catch {
        return false;
      }
      const len = this.ctx.sampleRate * 0.6;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return true;
  }

  play(kind: SoundKind) {
    if (!this.enabled || !this.ctx || !this.noise || this.ctx.state !== 'running') return;
    const now = performance.now();
    const gap = kind === 'clang' || kind === 'shield' ? 55 : kind === 'hoof' ? 95 : 38;
    if (now - (this.last[kind] ?? 0) < gap) return;
    this.last[kind] = now;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const vol = 0.11;

    const burst = (dur: number, filterType: BiquadFilterType, freq: number, q: number, gain: number) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noise!;
      const f = ctx.createBiquadFilter();
      f.type = filterType;
      f.frequency.value = freq;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f).connect(g).connect(ctx.destination);
      src.start(t, Math.random() * 0.25, dur);
    };
    const tone = (type: OscillatorType, f0: number, f1: number, dur: number, gain: number) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.01);
    };

    switch (kind) {
      case 'swing':
        burst(0.16, 'bandpass', 650 + Math.random() * 400, 1.2, vol * 0.6);
        break;
      case 'flesh':
        burst(0.14, 'lowpass', 620, 0.9, vol * 1.45);
        burst(0.07, 'bandpass', 1350, 1.8, vol * 0.7);
        tone('sine', 165, 48, 0.14, vol * 1.15);
        break;
      case 'clang':
        tone('square', 1250 + Math.random() * 700, 780, 0.12, vol * 0.32);
        tone('sine', 2350, 1900, 0.22, vol * 0.28);
        burst(0.07, 'highpass', 2400, 2, vol);
        break;
      case 'shield':
        tone('triangle', 430, 160, 0.2, vol * 0.8);
        burst(0.1, 'bandpass', 1100, 2, vol * 1.2);
        break;
      case 'bow':
        tone('triangle', 280 + Math.random() * 60, 95, 0.15, vol * 0.65);
        burst(0.13, 'bandpass', 1400, 1.5, vol * 0.6);
        break;
      case 'thud':
        tone('sine', 120, 42, 0.16, vol * 1.1);
        burst(0.08, 'lowpass', 500, 1, vol);
        break;
      case 'smash':
        tone('sine', 90, 28, 0.35, vol * 1.8);
        burst(0.25, 'lowpass', 420, 0.8, vol * 2);
        break;
      case 'shot':
        burst(.07, 'highpass', 2200, .75, vol * 1.5);
        burst(.34, 'lowpass', 1100, .62, vol * 3.1);
        tone('triangle', 175, 32, .26, vol * 1.8);
        break;
      case 'spring':
        burst(.09, 'bandpass', 1680, .95, vol * 1.7);
        tone('triangle', 385, 78, .12, vol * .95);
        break;
      case 'step':
        burst(.105, 'bandpass', 304, .51, vol * .32);
        tone('sine', 102, 49, .096, vol * .28);
        break;
      case 'hoof':
        burst(.09, 'bandpass', 520 + Math.random() * 180, 1.4, vol * .65);
        tone('triangle', 145, 58, .09, vol * .55);
        break;
      case 'horn':
        tone('triangle', 165, 166, .82, vol * 1.2);
        tone('triangle', 247, 249, .68, vol * .82);
        tone('sawtooth', 328, 330, .84, vol * .17);
        break;
      case 'magic':
        tone('sine', 520, 1280, .24, vol * .85);
        tone('triangle', 840, 320, .32, vol * .65);
        burst(.22, 'bandpass', 1800, 2.2, vol * .95);
        break;
      case 'plasma':
        tone('sawtooth', 1400, 260, .18, vol * .7);
        tone('sine', 2100, 420, .15, vol * .55);
        break;
      case 'cannon':
        burst(.58, 'lowpass', 380, .5, vol * 4.5);
        burst(.14, 'bandpass', 1200, .8, vol * 2.4);
        tone('sine', 95, 22, .52, vol * 3.0);
        break;
      case 'explosion':
        burst(.52, 'lowpass', 480, .6, vol * 3.8);
        tone('sine', 110, 24, .45, vol * 2.6);
        break;
      case 'roar':
        tone('sawtooth', 145, 72, .45, vol * .9);
        burst(.35, 'bandpass', 420, 1.1, vol * 1.5);
        break;
      case 'dash':
        burst(.16, 'bandpass', 1550, 1.3, vol * 1.05);
        tone('sine', 420, 180, .14, vol * .55);
        break;
      case 'perfectDodge':
        tone('sine', 880, 1760, .22, vol * 1.15);
        tone('triangle', 1320, 2640, .28, vol * .75);
        tone('sine', 160, 55, .32, vol * 1.2);
        break;
      case 'ult':
        tone('sawtooth', 220, 440, .38, vol * .85);
        tone('triangle', 660, 1320, .45, vol * .95);
        burst(.35, 'bandpass', 950, .85, vol * 1.8);
        break;
      case 'headshot':
        burst(.11, 'bandpass', 2100, 1.4, vol * 1.9);
        tone('sine', 195, 58, .12, vol * 1.45);
        tone('triangle', 1580, 2120, .16, vol * .92);
        tone('sine', 2640, 2320, .24, vol * .55);
        break;
    }
  }

  dispose() {
    if (this.ctx) void this.ctx.close();
    this.ctx = null;
  }
}
