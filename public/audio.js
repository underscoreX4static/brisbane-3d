// All sound is synthesised here: engine, gun, ball, steps, crashes and the city around you. No audio files.
const { max, min, abs, exp, random, PI, sin } = Math;
export class Sound {
  constructor() {
    this.vol = 1; this.loops = {};
    const go = () => this.unlock(); for (const e of ['pointerup', 'touchend', 'click', 'keydown', 'pointerdown']) addEventListener(e, go, { passive: true, capture: true });      // iOS only starts sound when a finger lifts
    document.addEventListener('visibilitychange', () => { if (!this.c) return; document.hidden ? this.c.suspend() : this.c.resume().catch(() => 0); });
  }
  unlock() {
    if (!this.c) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { }                 // so the ring/silent switch does not mute the game
      const c = this.c = new A({ latencyHint: 'interactive' }), comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .003; comp.release.value = .18; this.out = c.createGain(); this.out.gain.value = this.vol; this.out.connect(comp).connect(c.destination);
      const N = c.sampleRate * 3; this.noise = c.createBuffer(1, N, c.sampleRate); this.brown = c.createBuffer(1, N, c.sampleRate); const a = this.noise.getChannelData(0), b = this.brown.getChannelData(0); let q = 0; for (let i = 0; i < N; i++) { a[i] = random() * 2 - 1; q = (q + .02 * a[i]) / 1.02; b[i] = q * 3.4; } for (let i = 0; i < 4000; i++) b[N - 4000 + i] += (b[i] - b[N - 4000 + i]) * i / 4000; this.start();
    }
    if (this.c.state !== 'running') { this.c.resume?.().catch(() => 0); const s = this.c.createBufferSource(); s.buffer = this.c.createBuffer(1, 1, 22050); s.connect(this.c.destination); s.start(0); }
  }
  volume(v) { this.vol = v; if (this.c) this.out.gain.setTargetAtTime(v, this.c.currentTime, .05); }
  loop(k, buf, type, f, Q = .7) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = Q; g.gain.value = 0; s.connect(b).connect(g).connect(p).connect(this.out); s.start(0, random() * 2); this.loops[k] = { s, b, g, p }; }
  start() {
    const c = this.c; this.loop('city', this.brown, 'lowpass', 420); this.loop('air', this.noise, 'bandpass', 900, .3); this.loop('pass', this.noise, 'bandpass', 620, .8); this.loop('wind', this.noise, 'lowpass', 700); this.loop('road', this.brown, 'lowpass', 900); this.loop('skid', this.noise, 'bandpass', 1500, 3.5); this.loop('water', this.noise, 'lowpass', 480);
    const g = this.eg = c.createGain(), f = this.ef = c.createBiquadFilter(), w = c.createWaveShaper(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 500; f.Q.value = 1.1; w.curve = Float32Array.from({ length: 256 }, (_, i) => Math.tanh((i / 128 - 1) * 2.4));
    this.osc = [[.5, .5, 'square'], [1, .42, 'sawtooth'], [1.503, .16, 'square'], [2, .2, 'sawtooth']].map(([m, v, t]) => { const o = c.createOscillator(), q = c.createGain(); o.type = t; q.gain.value = v; o.connect(q).connect(w); o.start(); return [o, m]; }); w.connect(f).connect(g).connect(this.out);
  }
  set(k, v, f, pan) { const l = this.loops[k], t = this.c.currentTime; if (!l) return; l.g.gain.setTargetAtTime(v, t, .08); if (f) l.b.frequency.setTargetAtTime(f, t, .08); if (pan !== undefined && l.p.pan) l.p.pan.setTargetAtTime(pan, t, .1); }
  // every frame: s = { rpm, gas, on, v, skid, city, near, pan, water, night, green, cross }
  frame(dt, s) {
    if (!this.c || this.c.state !== 'running') return; const t = this.c.currentTime; this.now = s;
    for (const [o, m] of this.osc) o.frequency.setTargetAtTime(s.rpm / 30 * m, t, .035); this.ef.frequency.setTargetAtTime(280 + s.rpm * .17 + s.gas * 1100, t, .05); this.eg.gain.setTargetAtTime(s.on ? .09 + s.gas * .11 : 0, t, .07);
    this.set('skid', s.on ? min(.3, s.skid * .07) : 0, 1300 + s.v * 14); this.set('wind', min(.22, (s.v / 45) ** 2 * .3), 400 + s.v * 26); this.set('road', s.on ? min(.35, s.v * .014) : 0, 300 + s.v * 22);
    this.set('city', .42 * s.city); this.set('air', .018 * s.city); this.set('pass', .22 * s.near, 480 + 420 * s.near, s.pan); this.set('water', .10 * s.water);
    this.bird = (this.bird ?? 2) - dt; if (this.bird < 0) { this.bird = (s.night ? 1.2 : 2.4) + random() * (s.green > .3 ? 2.5 : 8); s.night ? this.cricket(.02 + .03 * s.green) : this.chirp(.02 + .05 * s.green); }
    this.tk = (this.tk ?? 0) - dt; if (this.tk < 0) { this.tk = .92; if (s.cross > .05) this.tone(960, .03, .10 * s.cross, 'square'); }                                              // the slow tick of a pedestrian crossing
    this.hn = (this.hn ?? 25) - dt; if (this.hn < 0) { this.hn = 30 + random() * 60; this.horn(.018 * s.city, random() * 1.6 - .8); }
  }
  burst({ v, d, type = 'lowpass', f0, f1 = f0, Q = .7, buf = this.noise, pan = 0, at = 0 }) { const c = this.c, t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; b.type = type; b.Q.value = Q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(max(30, f1), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(g); this.to(g, pan); s.start(t, random() * 2, d + .05); }
  tone(f, d, v, type = 'sine', f1 = f, pan = 0, at = 0) { const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(max(.0002, v), t + min(.006, d / 4)); g.gain.exponentialRampToValueAtTime(.0002, t + d); o.connect(g); this.to(g, pan); o.start(t); o.stop(t + d + .02); }
  to(g, pan) { if (pan && this.c.createStereoPanner) { const p = this.c.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(this.out); } else g.connect(this.out); }
  chirp(v) { const f = 2200 + random() * 2200, p = random() * 1.8 - .9, n = 2 + random() * 4 | 0; for (let i = 0; i < n; i++) this.tone(f * (1 + .1 * random()), .07 + .05 * random(), v, 'sine', f * (random() < .5 ? 1.35 : .75), p, i * (.11 + .05 * random())); }
  cricket(v) { const p = random() * 1.8 - .9; for (let i = 0; i < 6; i++) this.tone(4300, .03, v, 'sine', 4250, p, i * .055); }
  horn(v, pan = 0, d = .35) { if (this.c) for (const f of [392, 494]) this.tone(f, d, v, 'sawtooth', f, pan); }
  play(k, v = 1) {
    if (!this.c || this.c.state !== 'running' || v < .01) return;
    if (k === 'shot') { this.burst({ v: 1.5 * v, d: .07, type: 'highpass', f0: 1400, f1: 500 }); this.burst({ v: 1.7 * v, d: .32, f0: 4200, f1: 180 }); this.tone(150, .16, 1.1 * v, 'sine', 42); this.burst({ v: .35 * v, d: 1.1, f0: 900, f1: 160, at: .09 }); }
    else if (k === 'kick') { this.tone(185, .13, 1.3 * v, 'sine', 62); this.burst({ v: .8 * v, d: .045, f0: 2600, f1: 500 }); }
    else if (k === 'click') { this.burst({ v, d: .03, type: 'bandpass', f0: 3200, Q: 2 }); this.burst({ v, d: .04, type: 'bandpass', f0: 1700, Q: 2, at: .09 }); }
    else if (k === 'step') { this.burst({ v: .30 * v, d: .07, type: 'bandpass', f0: 420 + 160 * random(), f1: 180, Q: .9 }); this.burst({ v: .07 * v, d: .05, type: 'highpass', f0: 3000, at: .02 }); }
    else if (k === 'land') { this.tone(110, .12, .5 * v, 'sine', 50); this.burst({ v: .4 * v, d: .1, f0: 900, f1: 200 }); }
    else if (k === 'crash') { this.tone(95, .25, 1.2 * v, 'triangle', 38); this.burst({ v: 1.2 * v, d: .35, f0: 3600, f1: 240 }); this.burst({ v: .5 * v, d: .5, type: 'bandpass', f0: 2700, f1: 1500, Q: 5, at: .03 }); }
    else if (k === 'scrape') this.burst({ v: .4 * v, d: .16, type: 'bandpass', f0: 1900, f1: 1300, Q: 2 });
    else if (k === 'door') { this.burst({ v: .5 * v, d: .05, type: 'bandpass', f0: 1300, Q: 1.5 }); this.tone(120, .14, .9 * v, 'sine', 55, 0, .16); this.burst({ v: .6 * v, d: .08, f0: 1400, f1: 200, at: .16 }); }
    else if (k === 'start') { for (let i = 0; i < 4; i++) this.burst({ v: .28 * v, d: .09, type: 'bandpass', f0: 330, Q: 2, at: i * .11 }); }
    else if (k === 'tap') this.tone(1250, .04, .10 * v, 'sine', 900);
    else if (k === 'good') { this.tone(740, .1, .16 * v, 'sine', 740); this.tone(1110, .16, .16 * v, 'sine', 1110, 0, .08); }
  }
}
