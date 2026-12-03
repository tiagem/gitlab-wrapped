"use client";

const BPM = 108;
const STEP = 60 / BPM / 4;
const LOOKAHEAD = 0.12;
const PREF_KEY = "gitlab-wrapped:music";

const CHORDS = [
  [57, 60, 64, 67],
  [53, 57, 60, 64],
  [48, 52, 55, 59],
  [55, 59, 62, 66],
];
const BASS_PATTERN = [0, null, 0, null, 12, null, 0, null, 0, null, 7, null, 12, null, 7, null];
const ARP_ORDER = [0, 1, 2, 3, 2, 1, 3, 2, 0, 2, 1, 3, 2, 3, 1, 2];

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

type Listener = (playing: boolean) => void;

class Music {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private delay: DelayNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private energy = 0;
  private listeners = new Set<Listener>();
  playing = false;

  get enabled() {
    try {
      return localStorage.getItem(PREF_KEY) !== "off";
    } catch {
      return true;
    }
  }

  set enabled(value: boolean) {
    try {
      localStorage.setItem(PREF_KEY, value ? "on" : "off");
    } catch {}
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    for (const listener of this.listeners) listener(this.playing);
  }

  unlock() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = 0;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.ratio.value = 4;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 900;
      filter.Q.value = 0.7;
      const delay = ctx.createDelay(1);
      delay.delayTime.value = STEP * 3;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.32;
      const delayOut = ctx.createGain();
      delayOut.gain.value = 0.28;
      delay.connect(feedback).connect(delay);
      delay.connect(delayOut).connect(filter);
      filter.connect(master).connect(compressor).connect(ctx.destination);

      const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      this.ctx = ctx;
      this.master = master;
      this.filter = filter;
      this.delay = delay;
      this.noise = noise;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  start() {
    this.unlock();
    if (!this.ctx || !this.master || this.playing) return;
    this.playing = true;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.08;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0.55, now + 1.2);
    this.timer = window.setInterval(() => this.schedule(), 25);
    this.emit();
  }

  stop() {
    if (!this.ctx || !this.master || !this.playing) return;
    this.playing = false;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0, now + 0.4);
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
    this.emit();
  }

  toggle() {
    if (this.playing) {
      this.enabled = false;
      this.stop();
    } else {
      this.enabled = true;
      this.start();
    }
  }

  setEnergy(level: number) {
    this.energy = level;
    if (!this.ctx || !this.filter) return;
    const target = [700, 1400, 2600, 5200][Math.max(0, Math.min(3, level))];
    this.filter.frequency.setTargetAtTime(target, this.ctx.currentTime, 0.6);
  }

  whoosh() {
    if (!this.ctx || !this.playing || !this.noise || !this.filter) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 1.4;
    band.frequency.setValueAtTime(400, t);
    band.frequency.exponentialRampToValueAtTime(3800, t + 0.28);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.09, t + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    source.connect(band).connect(gain).connect(this.master!);
    source.start(t, Math.random() * 0.5, 0.4);
  }

  private schedule() {
    if (!this.ctx) return;
    while (this.nextTime < this.ctx.currentTime + LOOKAHEAD) {
      this.playStep(this.step, this.nextTime);
      this.nextTime += STEP;
      this.step = (this.step + 1) % 64;
    }
  }

  private playStep(step: number, t: number) {
    const inBar = step % 16;
    const chord = CHORDS[Math.floor(step / 16)];
    const e = this.energy;

    if (inBar === 0) this.pad(chord, t, STEP * 16);
    if (e >= 1 && (inBar === 0 || inBar === 8 || (e >= 3 && inBar === 10))) this.kick(t);
    if (e >= 1 && (inBar === 4 || inBar === 12)) this.snare(t, e >= 2 ? 0.22 : 0.12);
    if (inBar % 2 === 0 || e >= 2) this.hat(t, inBar % 4 === 2 ? 0.07 : 0.035);
    const bass = BASS_PATTERN[inBar];
    if (e >= 1 && bass !== null) this.bass(chord[0] - 24 + bass, t);
    if (e >= 2) this.pluck(chord[ARP_ORDER[inBar]] + 12, t, inBar % 4 === 0 ? 0.11 : 0.07);
  }

  private voice(type: OscillatorType, freq: number, t: number, length: number, peak: number, attack = 0.005, target: AudioNode = this.filter!) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(target);
    osc.start(t);
    osc.stop(t + length + 0.05);
    return { osc, gain };
  }

  private pad(chord: number[], t: number, length: number) {
    for (const note of chord) {
      for (const detune of [-7, 7]) {
        const { osc } = this.voice("sawtooth", hz(note), t, length, 0.028, 0.6);
        osc.detune.value = detune;
      }
    }
  }

  private pluck(note: number, t: number, peak: number) {
    const { gain } = this.voice("triangle", hz(note), t, STEP * 2.2, peak);
    gain.connect(this.delay!);
  }

  private bass(note: number, t: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = hz(note);
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.setValueAtTime(900, t);
    low.frequency.exponentialRampToValueAtTime(180, t + STEP * 1.6);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.2, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + STEP * 1.8);
    osc.connect(low).connect(gain).connect(this.master!);
    osc.start(t);
    osc.stop(t + STEP * 2);
  }

  private kick(t: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.75, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    osc.connect(gain).connect(this.master!);
    osc.start(t);
    osc.stop(t + 0.35);
  }

  private noiseHit(t: number, type: BiquadFilterType, freq: number, length: number, peak: number) {
    const ctx = this.ctx!;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    source.connect(filter).connect(gain).connect(this.master!);
    source.start(t, Math.random() * 0.8, length + 0.02);
  }

  private snare(t: number, peak: number) {
    this.noiseHit(t, "bandpass", 1900, 0.18, peak);
    this.voice("triangle", 190, t, 0.09, peak * 0.6, 0.002, this.master!);
  }

  private hat(t: number, peak: number) {
    this.noiseHit(t, "highpass", 8000, 0.04, peak);
  }
}

export const music = new Music();
