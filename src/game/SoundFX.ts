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
    const gap = kind === 'clang' || kind === 'shield' ? 55 : 38;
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
        burst(0.12, 'lowpass', 700, 0.8, vol * 1.3);
        tone('sine', 150, 55, 0.12, vol);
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
        burst(.08, 'highpass', 2200, .75, vol * 1.6);
        burst(.48, 'lowpass', 950, .62, vol * 3.6);
        tone('triangle', 160, 27, .34, vol * 2);
        break;
      case 'spring':
        burst(.09, 'bandpass', 1680, .95, vol * 1.7);
        tone('triangle', 385, 78, .12, vol * .95);
        break;
      case 'step':
        burst(.105, 'bandpass', 304, .51, vol * .32);
        tone('sine', 102, 49, .096, vol * .28);
        break;
      case 'horn':
        tone('triangle', 165, 166, .82, vol * 1.2);
        tone('triangle', 247, 249, .68, vol * .82);
        tone('sawtooth', 328, 330, .84, vol * .17);
        break;
    }
  }

  dispose() {
    if (this.ctx) void this.ctx.close();
    this.ctx = null;
  }
}
