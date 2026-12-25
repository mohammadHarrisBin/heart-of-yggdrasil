// All sound is synthesised with WebAudio. No audio files are loaded.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.ambient = null;
    this.noiseBuffer = null;
    this.volume = 0.7;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 20;
    comp.ratio.value = 5;
    comp.attack.value = 0.004;
    comp.release.value = 0.18;
    this.master.connect(comp);
    comp.connect(this.ctx.destination);
    // 2 seconds of white noise
    const len = Math.floor(this.ctx.sampleRate * 2);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.ctx && this.master) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, t, 0.02);
    }
  }

  now() {
    return this.ensure() ? this.ctx.currentTime : 0;
  }

  tone({ type = 'sine', f0 = 440, f1 = null, dur = 0.15, vol = 0.2, when = 0, attack = 0.005, detune = 0, pan = 0 }) {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(10, f0), t);
    if (f1 !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + dur);
    if (detune) osc.detune.value = detune;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      p.connect(this.master);
    } else g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  noise({ dur = 0.15, vol = 0.2, type = 'bandpass', f0 = 1000, f1 = null, q = 1, when = 0, attack = 0.004, pan = 0 }) {
    const ctx = this.ctx;
    if (!ctx || this.muted || !this.noiseBuffer) return;
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = type;
    filt.Q.value = q;
    filt.frequency.setValueAtTime(Math.max(20, f0), t);
    if (f1 !== null) filt.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt);
    filt.connect(g);
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      p.connect(this.master);
    } else g.connect(this.master);
    src.start(t, Math.random() * 1.5);
    src.stop(t + dur + 0.05);
  }

  arp(freqs, step = 0.07, { type = 'triangle', vol = 0.16, dur = 0.22, when = 0 } = {}) {
    freqs.forEach((f, i) => this.tone({ type, f0: f, dur, vol, when: when + i * step }));
  }

  /* ------------------------- Ambient drone ------------------------- */
  startAmbient(level = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const roots = [
      [73.42, 110.0, 146.83],
      [65.41, 98.0, 130.81],
      [55.0, 82.41, 110.0],
    ];
    if (!this.ambient) {
      const bus = ctx.createGain();
      bus.gain.value = 0.0001;
      bus.connect(this.master);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      filter.Q.value = 0.6;
      filter.connect(bus);
      const oscs = [];
      for (let i = 0; i < 3; i++) {
        const o = ctx.createOscillator();
        o.type = i === 0 ? 'triangle' : i === 1 ? 'sawtooth' : 'triangle';
        o.frequency.value = roots[0][i];
        const g = ctx.createGain();
        g.gain.value = i === 0 ? 0.4 : i === 1 ? 0.14 : 0.22;
        o.connect(g);
        g.connect(filter);
        o.start();
        oscs.push(o);
      }
      // slow filter wobble
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 110;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      // wind
      const wind = ctx.createBufferSource();
      wind.buffer = this.noiseBuffer;
      wind.loop = true;
      const wf = ctx.createBiquadFilter();
      wf.type = 'bandpass';
      wf.frequency.value = 420;
      wf.Q.value = 0.5;
      const wg = ctx.createGain();
      wg.gain.value = 0.22;
      wind.connect(wf);
      wf.connect(wg);
      wg.connect(bus);
      wind.start();
      this.ambient = { bus, filter, oscs };
    }
    const notes = roots[Math.max(0, Math.min(2, level))];
    const t = ctx.currentTime;
    this.ambient.oscs.forEach((o, i) => o.frequency.setTargetAtTime(notes[i], t, 0.35));
    this.ambient.bus.gain.cancelScheduledValues(t);
    this.ambient.bus.gain.setTargetAtTime(0.075, t, 0.4);
  }

  stopAmbient() {
    if (!this.ctx || !this.ambient) return;
    const t = this.ctx.currentTime;
    this.ambient.bus.gain.cancelScheduledValues(t);
    this.ambient.bus.gain.setTargetAtTime(0.0001, t, 0.08);
  }

  /* --------------------------- Weapons ----------------------------- */
  shoot(kind) {
    if (!this.ctx) return;
    if (kind === 'breaker') {
      this.noise({ dur: 0.38, vol: 0.5, type: 'lowpass', f0: 1700, f1: 160, q: 0.8 });
      this.tone({ type: 'sine', f0: 128, f1: 34, dur: 0.34, vol: 0.45 });
      this.tone({ type: 'sawtooth', f0: 210, f1: 52, dur: 0.16, vol: 0.16 });
      this.noise({ dur: 0.07, vol: 0.26, type: 'highpass', f0: 2200, q: 0.7 });
    } else {
      this.tone({ type: 'sawtooth', f0: 940, f1: 170, dur: 0.09, vol: 0.2 });
      this.tone({ type: 'square', f0: 1480, f1: 330, dur: 0.055, vol: 0.08 });
      this.noise({ dur: 0.07, vol: 0.24, type: 'bandpass', f0: 2400, f1: 900, q: 1.2 });
      this.tone({ type: 'sine', f0: 180, f1: 70, dur: 0.08, vol: 0.18 });
    }
  }

  empty() {
    this.tone({ type: 'square', f0: 170, f1: 120, dur: 0.035, vol: 0.07 });
    this.noise({ dur: 0.03, vol: 0.05, type: 'highpass', f0: 3000 });
  }

  hit() {
    this.noise({ dur: 0.045, vol: 0.16, type: 'bandpass', f0: 1900, q: 1.5 });
    this.tone({ type: 'square', f0: 720, f1: 480, dur: 0.045, vol: 0.06 });
  }

  kill() {
    this.noise({ dur: 0.34, vol: 0.3, type: 'lowpass', f0: 900, f1: 110, q: 0.8 });
    this.tone({ type: 'sawtooth', f0: 170, f1: 44, dur: 0.3, vol: 0.15 });
    this.noise({ dur: 0.1, vol: 0.12, type: 'bandpass', f0: 1500, q: 1.2, when: 0.05 });
  }

  hurt() {
    this.tone({ type: 'sawtooth', f0: 150, f1: 64, dur: 0.24, vol: 0.26 });
    this.noise({ dur: 0.18, vol: 0.22, type: 'lowpass', f0: 600, f1: 180, q: 0.7 });
  }

  death() {
    this.tone({ type: 'sawtooth', f0: 190, f1: 36, dur: 1.2, vol: 0.28 });
    this.tone({ type: 'triangle', f0: 440, f1: 55, dur: 1.1, vol: 0.16, when: 0.08 });
    this.noise({ dur: 1.0, vol: 0.22, type: 'lowpass', f0: 800, f1: 90 });
    this.tone({ type: 'sine', f0: 74, f1: 28, dur: 1.3, vol: 0.4, when: 0.2 });
  }

  pickup() {
    this.arp([660, 990], 0.065, { type: 'triangle', vol: 0.15, dur: 0.16 });
  }

  heal() {
    this.arp([523.25, 659.25, 783.99], 0.055, { type: 'sine', vol: 0.14, dur: 0.22 });
  }

  rune() {
    this.arp([392, 523.25, 659.25, 783.99, 1046.5], 0.07, { type: 'triangle', vol: 0.17, dur: 0.5 });
    this.tone({ type: 'sine', f0: 130.81, dur: 0.9, vol: 0.22 });
    this.noise({ dur: 0.5, vol: 0.08, type: 'bandpass', f0: 3200, f1: 5200, q: 2 });
  }

  weaponPickup() {
    this.tone({ type: 'sawtooth', f0: 110, f1: 146.8, dur: 0.35, vol: 0.22 });
    this.arp([440, 554.37, 659.25, 880], 0.08, { type: 'triangle', vol: 0.16, dur: 0.4, when: 0.08 });
    this.noise({ dur: 0.45, vol: 0.14, type: 'bandpass', f0: 1800, f1: 600, q: 1 });
  }

  gate() {
    this.noise({ dur: 1.1, vol: 0.28, type: 'lowpass', f0: 240, f1: 80, q: 0.7 });
    this.tone({ type: 'sine', f0: 73.4, f1: 55, dur: 1.1, vol: 0.32 });
    this.arp([220, 277.18, 329.63, 440], 0.11, { type: 'triangle', vol: 0.12, dur: 0.8, when: 0.18 });
  }

  portal() {
    this.tone({ type: 'sine', f0: 196, f1: 880, dur: 0.75, vol: 0.2 });
    this.noise({ dur: 0.8, vol: 0.1, type: 'bandpass', f0: 500, f1: 4200, q: 2 });
    this.arp([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.075, { type: 'triangle', vol: 0.16, dur: 0.6, when: 0.35 });
  }

  enemyShoot(kind = 'spore') {
    if (kind === 'rune') {
      this.tone({ type: 'triangle', f0: 880, f1: 320, dur: 0.18, vol: 0.11 });
      this.noise({ dur: 0.14, vol: 0.08, type: 'bandpass', f0: 2600, f1: 1200, q: 2 });
    } else {
      this.noise({ dur: 0.2, vol: 0.12, type: 'bandpass', f0: 700, f1: 1600, q: 1.5 });
      this.tone({ type: 'sine', f0: 280, f1: 140, dur: 0.18, vol: 0.08 });
    }
  }

  bossShoot() {
    this.tone({ type: 'triangle', f0: 320, f1: 110, dur: 0.28, vol: 0.16 });
    this.noise({ dur: 0.25, vol: 0.12, type: 'bandpass', f0: 600, f1: 1800, q: 1.2 });
  }

  bossRoar() {
    const w = 0;
    this.tone({ type: 'sawtooth', f0: 86, f1: 42, dur: 1.2, vol: 0.32, when: w });
    this.tone({ type: 'sawtooth', f0: 91, f1: 45, dur: 1.15, vol: 0.24, when: w + 0.03, detune: 14 });
    this.tone({ type: 'square', f0: 43, f1: 30, dur: 1.25, vol: 0.18, when: w });
    this.noise({ dur: 1.0, vol: 0.26, type: 'lowpass', f0: 520, f1: 140, q: 0.8, when: w });
    this.noise({ dur: 0.5, vol: 0.12, type: 'bandpass', f0: 900, f1: 400, q: 1.5, when: w + 0.1 });
  }

  phase2() {
    this.bossRoar();
    this.tone({ type: 'sawtooth', f0: 110, f1: 220, dur: 0.9, vol: 0.16, when: 0.2 });
    this.noise({ dur: 0.9, vol: 0.18, type: 'highpass', f0: 1000, f1: 3000, q: 0.8, when: 0.25 });
  }

  summon() {
    this.tone({ type: 'sine', f0: 110, f1: 320, dur: 0.35, vol: 0.12 });
    this.noise({ dur: 0.35, vol: 0.1, type: 'bandpass', f0: 300, f1: 1400, q: 1.8 });
  }

  wardHit() {
    this.tone({ type: 'triangle', f0: 1180, f1: 820, dur: 0.1, vol: 0.13 });
    this.tone({ type: 'sine', f0: 1760, dur: 0.14, vol: 0.08 });
    this.noise({ dur: 0.05, vol: 0.08, type: 'highpass', f0: 3500 });
  }

  wardBreak() {
    this.noise({ dur: 0.55, vol: 0.3, type: 'highpass', f0: 2400, f1: 900, q: 0.7 });
    this.arp([1568, 1174.7, 880, 659.25], 0.055, { type: 'triangle', vol: 0.15, dur: 0.3 });
    this.tone({ type: 'sine', f0: 146.8, f1: 73.4, dur: 0.6, vol: 0.34 });
    this.noise({ dur: 0.48, vol: 0.28, type: 'lowpass', f0: 500, f1: 90 });
  }

  bossDown() {
    this.tone({ type: 'sawtooth', f0: 110, f1: 28, dur: 1.8, vol: 0.34 });
    this.tone({ type: 'triangle', f0: 330, f1: 55, dur: 1.5, vol: 0.18, when: 0.1 });
    this.noise({ dur: 1.5, vol: 0.34, type: 'lowpass', f0: 1300, f1: 70, q: 0.7 });
    this.noise({ dur: 0.25, vol: 0.24, type: 'highpass', f0: 2200, when: 0.02 });
    this.arp([392, 329.63, 261.63, 196], 0.13, { type: 'triangle', vol: 0.13, dur: 0.55, when: 0.6 });
  }

  heartRip() {
    if (!this.ctx || this.muted) return;
    // long sub drop, tearing fibre, a wet snap, then a heartbeat that slows as the tree trembles
    this.tone({ type: 'sine', f0: 76, f1: 26, dur: 2.1, vol: 0.6, attack: 0.02 });
    this.tone({ type: 'sawtooth', f0: 120, f1: 32, dur: 1.5, vol: 0.2, when: 0.05 });
    this.noise({ dur: 1.3, vol: 0.42, type: 'lowpass', f0: 760, f1: 90, q: 0.9, attack: 0.08 });
    this.noise({ dur: 0.5, vol: 0.34, type: 'bandpass', f0: 1300, f1: 380, q: 1.3, when: 0.42, attack: 0.03 });
    this.noise({ dur: 0.28, vol: 0.16, type: 'highpass', f0: 2800, f1: 1400, when: 0.55 });
    // golden bloom chord
    [146.83, 220, 293.66, 369.99, 440, 587.33].forEach((f, i) => {
      this.tone({ type: 'triangle', f0: f, dur: 3.6, vol: 0.075, when: 0.85 + i * 0.05, attack: 0.25 });
      this.tone({ type: 'sine', f0: f * 2, dur: 3.0, vol: 0.03, when: 0.95 + i * 0.05, attack: 0.3 });
    });
    // shimmering ascending motif
    this.arp([587.33, 739.99, 880, 1174.66, 1479.98, 1760], 0.12, { type: 'triangle', vol: 0.07, dur: 1.7, when: 1.25 });
    // heartbeat
    const beats = [0.1, 0.95, 1.55, 2.12, 2.74, 3.44];
    beats.forEach((b, i) => {
      const v = 0.5 - i * 0.045;
      this.tone({ type: 'sine', f0: 70, f1: 38, dur: 0.24, vol: v, when: b, attack: 0.012 });
      this.noise({ dur: 0.16, vol: v * 0.4, type: 'lowpass', f0: 120, f1: 70, when: b });
      this.tone({ type: 'sine', f0: 60, f1: 34, dur: 0.2, vol: v * 0.62, when: b + 0.22, attack: 0.012 });
    });
    // distant creak of the world tree
    this.tone({ type: 'sawtooth', f0: 58, f1: 42, dur: 3.2, vol: 0.12, when: 1.2, attack: 0.5 });
    this.noise({ dur: 3.0, vol: 0.07, type: 'bandpass', f0: 160, f1: 320, q: 3, when: 1.1, attack: 0.6 });
  }

  victory() {
    const when = 0;
    this.arp([293.66, 440, 587.33, 739.99, 880, 1174.66], 0.12, { type: 'triangle', vol: 0.17, dur: 1.3, when });
    this.tone({ type: 'triangle', f0: 146.83, dur: 3.2, vol: 0.25, when, attack: 0.1 });
    this.tone({ type: 'sine', f0: 220, dur: 3.2, vol: 0.14, when: when + 0.05, attack: 0.1 });
    this.tone({ type: 'triangle', f0: 293.66, dur: 3.0, vol: 0.13, when: when + 0.1, attack: 0.1 });
    this.arp([880, 1174.66, 1479.98, 1760], 0.09, { type: 'sine', vol: 0.08, dur: 1.8, when: 0.75 });
    this.noise({ dur: 1.2, vol: 0.06, type: 'bandpass', f0: 4200, f1: 6000, q: 1.5, when: 0.7, attack: 0.2 });
  }

  healDenied() {
    this.tone({ type: 'square', f0: 140, f1: 110, dur: 0.05, vol: 0.05 });
  }
}
