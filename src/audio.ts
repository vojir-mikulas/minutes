// WebAudio: everything synthesized, no assets.

import type { SfxName } from './state';

export class Audio {
  private ctx: AudioContext | null = null;
  private windGain: GainNode | null = null;
  private windTarget = 0;

  private ac(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.startWind();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  // Call on first user gesture.
  unlock(): void {
    this.ac();
  }

  private noiseBuffer(seconds: number): AudioBuffer {
    const ac = this.ac();
    const buf = ac.createBuffer(1, ac.sampleRate * seconds, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  private startWind(): void {
    const ac = this.ctx!;
    const src = ac.createBufferSource();
    src.buffer = this.noiseBuffer(4);
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    filter.Q.value = 0.8;
    const lfo = ac.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoGain = ac.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    this.windGain = ac.createGain();
    this.windGain.gain.value = 0;
    src.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(ac.destination);
    src.start();
    lfo.start();
  }

  // 0 = silent, 1 = indoors, 2 = outdoors in the storm
  setWind(level: number): void {
    this.windTarget = level === 0 ? 0 : level === 1 ? 0.05 : 0.16;
    if (this.ctx && this.windGain) {
      this.windGain.gain.setTargetAtTime(this.windTarget, this.ctx.currentTime, 0.8);
    }
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    when = 0,
    slideTo?: number,
  ): void {
    const ac = this.ac();
    const t = ac.currentTime + when;
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  private thump(vol: number, when = 0, freq = 70): void {
    this.tone(freq, 0.14, 'sine', vol, when, 35);
  }

  private burst(dur: number, vol: number, freq: number, when = 0): void {
    const ac = this.ac();
    const t = ac.currentTime + when;
    const src = ac.createBufferSource();
    src.buffer = this.noiseBuffer(dur + 0.1);
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 1.2;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start(t);
    src.stop(t + dur + 0.1);
  }

  play(name: SfxName): void {
    switch (name) {
      case 'click':
        this.tone(900, 0.03, 'square', 0.04);
        break;
      case 'knock':
        this.thump(0.5, 0, 90);
        this.thump(0.5, 0.22, 90);
        this.thump(0.4, 0.44, 85);
        break;
      case 'door':
        this.burst(0.5, 0.2, 400);
        this.tone(120, 0.35, 'triangle', 0.15, 0, 60);
        break;
      case 'pickup':
        this.tone(520, 0.07, 'square', 0.06);
        this.tone(780, 0.09, 'square', 0.06, 0.06);
        break;
      case 'unlock':
        this.tone(300, 0.05, 'square', 0.08);
        this.tone(220, 0.1, 'square', 0.08, 0.09);
        this.burst(0.15, 0.1, 900, 0.16);
        break;
      case 'chime': // memory kept
        this.tone(660, 0.4, 'sine', 0.09);
        this.tone(990, 0.5, 'sine', 0.07, 0.12);
        this.tone(1320, 0.7, 'sine', 0.05, 0.26);
        break;
      case 'thunder':
        this.burst(1.6, 0.25, 120);
        this.thump(0.5, 0.05, 55);
        break;
      case 'foghorn':
        this.tone(88, 1.8, 'sawtooth', 0.16);
        this.tone(92, 1.8, 'sawtooth', 0.1);
        break;
      case 'crash':
        this.burst(2.2, 0.4, 250);
        this.thump(0.7, 0, 45);
        this.burst(1.4, 0.25, 700, 0.3);
        break;
      case 'bell':
        for (let i = 0; i < 4; i++) {
          this.tone(392, 1.4, 'sine', 0.12, i * 1.5);
          this.tone(784, 1.0, 'sine', 0.05, i * 1.5);
        }
        break;
      case 'wave':
        this.burst(1.8, 0.12, 500);
        break;
      case 'mechanism':
        this.tone(200, 0.06, 'square', 0.07);
        this.tone(260, 0.06, 'square', 0.07, 0.1);
        this.tone(200, 0.06, 'square', 0.07, 0.2);
        this.tone(330, 0.12, 'square', 0.08, 0.32);
        break;
      case 'lamp':
        this.burst(0.4, 0.12, 1200);
        this.tone(440, 0.8, 'sine', 0.06, 0.15);
        this.tone(880, 1.2, 'sine', 0.04, 0.3);
        break;
    }
  }
}
