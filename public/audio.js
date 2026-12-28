// All sound is synthesised here: engine, gun, ball, steps, crashes and the city around you. No audio files.
const { max, min, abs, exp, random, PI, sin } = Math;
const FAMILY = { amg: 'v8', sls: 'v8', r8: 'v10', r8evo: 'v10', huracan: 'v10', griffe: 'v8', triche: 'v10', a147: 'busso', a156: 'busso', giulia: 'm4', gtam: 'm4', beta: 'deuxtemps', cayman: 'flat6' };      // cars that share an engine layout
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
    const f = this.ef = c.createBiquadFilter(), g = this.eg = c.createGain(), cut = this.cut = c.createGain(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = .6; g.gain.value = 0; f.connect(cut).connect(g).connect(this.out); this.engines = {};
  }
  set(k, v, f, pan) { const l = this.loops[k], t = this.c.currentTime; if (!l) return; l.g.gain.setTargetAtTime(v, t, .08); if (f) l.b.frequency.setTargetAtTime(f, t, .08); if (pan !== undefined && l.p.pan) l.p.pan.setTargetAtTime(pan, t, .1); }
  /* An engine is a train of exhaust pulses, one per cylinder, each a little different. Three loops recorded at low, middle and high
     revs are sped up or slowed down to the current revs and cross-faded, which is also how recorded clips would be played. */
  engine(k) {
    if (this.engines[k]) return this.engines[k]; const c = this.c, S = { gr: { n: 3, body: [78, 165, 410], rough: .30, bite: .55 }, mx5: { n: 4, body: [105, 235, 620], rough: .14, bite: .42 },
      m4: { n: 6, body: [92, 210, 560], rough: .16, bite: .48 }, v8: { n: 8, body: [62, 135, 360], rough: .12, bite: .55, beat: [1, .62, .95, 1, .58, .9, .66, 1] }, v10: { n: 10, body: [120, 300, 820], rough: .08, bite: .42 }, moto: { n: 4, body: [150, 390, 1050], rough: .12, bite: .5 }, busso: { n: 6, body: [118, 290, 800], rough: .09, bite: .46 }, flat6: { n: 6, body: [132, 345, 1020], rough: .07, bite: .62 }, deuxtemps: { n: 2, body: [215, 640, 1650], rough: .34, bite: .85 }, f458: { n: 8, body: [135, 330, 900], rough: .07, bite: .44 } }[FAMILY[k] || k] || { n: 4, body: [95, 210, 520], rough: .2, bite: .5 }, L = [];
    for (const base of [1300, 3000, 5600]) {
      const cyc = 120 / base, N = Math.round(.9 / cyc), len = Math.round(N * cyc * c.sampleRate), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0), hi = base / 5600, gain = Array.from({ length: S.n }, (_, i) => (S.beat?.[i] ?? 1) - S.rough * random());
      const M = Math.round(.06 * c.sampleRate), M2 = Math.round(.02 * c.sampleRate), one = new Float32Array(M), hiss = new Float32Array(M2);                    // one bang of the exhaust, repeated for every cylinder
      for (let i = 0; i < M; i++) { const t = i / c.sampleRate, at = 1 - exp(-t * 2600); let v = 0; S.body.forEach((f, j) => v += sin(2 * PI * f * (1 + .25 * hi) * t) * exp(-t * (38 + 46 * j + 60 * hi)) * [1, .75, .42 + .3 * hi][j]); one[i] = v * at; if (i < M2) hiss[i] = exp(-t * 230) * S.bite * (.45 + .8 * hi) * at; }
      for (let q = 0; q < N * S.n; q++) { const t0 = Math.round((q + (random() - .5) * .035) * cyc / S.n * c.sampleRate), a = gain[q % S.n] * (.92 + .16 * random()); for (let i = 0; i < M; i++) d[(t0 + i + len) % len] += (one[i] + (i < M2 ? (random() * 2 - 1) * hiss[i] : 0)) * a; }
      let m = 0; for (const v of d) m = max(m, abs(v)); for (let i = 0; i < len; i++) d[i] = Math.tanh(d[i] / m * 2.1) * .8; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(this.ef); s.start(); L.push({ base, s, g });
    } return this.engines[k] = L;
  }
  motor(dt, s, t) {
    if (s.on) { this.kind = s.kind; this.engine(s.kind); } this.rv = (this.rv || 900) + (s.rpm - (this.rv || 900)) * min(1, dt * (s.rpm > (this.rv || 0) ? 9 : 6)); const r = this.rv + sin(t * 9) * 14, turbo = /^(gr|m4|mito|a159|a4c|giulia|gtam)$/.test(s.kind);
    for (const k in this.engines) for (const [i, l] of this.engines[k].entries()) { const B = [1300, 3000, 5600], x = i === 0 ? 1 - (r - B[0]) / (B[1] - B[0]) : i === 2 ? (r - B[1]) / (B[2] - B[1]) : r < B[1] ? (r - B[0]) / (B[1] - B[0]) : 1 - (r - B[1]) / (B[2] - B[1]); l.g.gain.setTargetAtTime(k === this.kind ? Math.sqrt(min(1, max(0, x))) : 0, t, .04); l.s.playbackRate.setTargetAtTime(min(4, max(.3, r / l.base)), t, .03); }
    this.ef.frequency.setTargetAtTime(700 + r * .28 + s.gas * 4200, t, .06); this.eg.gain.setTargetAtTime(s.on ? .24 + .10 * r / 7000 + s.gas * .30 : 0, t, .06);
    const lim = s.on && s.gas > .5 && this.rv > s.red - 160; this.cut.gain.setTargetAtTime(lim && (t * 15 % 1) < .45 ? .12 : s.shift ? .35 : 1, t, .006);                                            // the limiter cuts the spark many times a second
    if (!this.loops.turbo) this.loop('turbo', this.noise, 'bandpass', 5200, 14); this.spool = (this.spool || 0) + ((turbo && s.on ? s.gas * min(1, r / 3800) : 0) - (this.spool || 0)) * min(1, dt * (s.gas ? 1.8 : 7)); this.set('turbo', this.spool * .20, 3200 + 5200 * this.spool);
    if (s.on && this.gas > .5 && s.gas < .1) { if (turbo && this.spool > .3) this.burst({ v: .5 * this.spool, d: .32, type: 'bandpass', f0: 3400, f1: 1300, Q: 1.2 }); if (this.rv > 4200) for (let i = 0; i < 3; i++) this.burst({ v: .5 * random() + .15, d: .07, f0: 1500, f1: 160, at: .08 + i * .09 + .05 * random() }); } this.gas = s.gas;
  }
  // every frame: s = { rpm, gas, on, v, skid, city, near, pan, water, night, green, cross }
  frame(dt, s) {
    if (!this.c || this.c.state !== 'running') return; const t = this.c.currentTime; this.now = s;
    this.motor(dt, s, t);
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
    else if (k === 'smg') { this.burst({ v: 1.1 * v, d: .05, type: 'highpass', f0: 1700, f1: 700 }); this.burst({ v: 1.2 * v, d: .16, f0: 3600, f1: 220 }); this.tone(170, .09, .8 * v, 'sine', 60); }
    else if (k === 'rifle') { this.burst({ v: 1.6 * v, d: .06, type: 'highpass', f0: 1900, f1: 600 }); this.burst({ v: 1.8 * v, d: .26, f0: 5200, f1: 160 }); this.tone(135, .15, 1.2 * v, 'sine', 38); this.burst({ v: .3 * v, d: .9, f0: 1100, f1: 150, at: .07 }); }
    else if (k === 'pump') { this.burst({ v: 1.7 * v, d: .12, type: 'highpass', f0: 900, f1: 300 }); this.burst({ v: 2.2 * v, d: .5, f0: 3000, f1: 110 }); this.tone(105, .30, 1.7 * v, 'sine', 30); this.burst({ v: .45 * v, d: 1.3, f0: 700, f1: 120, at: .10 }); }
    else if (k === 'sniper') { this.burst({ v: 2.1 * v, d: .07, type: 'highpass', f0: 2300, f1: 500 }); this.burst({ v: 2.1 * v, d: .42, f0: 6000, f1: 120 }); this.tone(120, .28, 1.6 * v, 'sine', 30); for (const [t, g] of [[.16, .5], [.42, .3], [.8, .16]]) this.burst({ v: g * v, d: 1.2, f0: 1000, f1: 130, at: t }); }
    else if (k === 'hush') { this.burst({ v: .55 * v, d: .05, type: 'bandpass', f0: 2100, f1: 900, Q: .8 }); this.burst({ v: .5 * v, d: .09, f0: 1100, f1: 200 }); }
    else if (k === 'boom') { this.burst({ v: 2.4 * v, d: .9, f0: 2600, f1: 60 }); this.tone(70, .8, 2.2 * v, 'sine', 24); this.burst({ v: .8 * v, d: 2.4, f0: 500, f1: 70, at: .12 }); }
    else if (k === 'rack') { this.burst({ v, d: .06, type: 'bandpass', f0: 1500, f1: 900, Q: 1.6 }); this.burst({ v: 1.2 * v, d: .05, type: 'bandpass', f0: 2300, f1: 1300, Q: 1.6, at: .16 }); }
    else if (k === 'metal') { const f = 1500 + 900 * random(); this.burst({ v: 1.2 * v, d: .05, type: 'bandpass', f0: 3400, f1: 1500, Q: 1.2 }); for (const [m, g] of [[1, .5], [1.51, .32], [2.63, .2]]) this.tone(f * m, .16 + .14 * random(), g * v, 'triangle', f * m * .97); this.tone(210, .09, .9 * v, 'sine', 90); if (random() < .35) this.tone(3200, .35, .14 * v, 'sine', 900, random() - .5, .03); }
    else if (k === 'glass') { this.burst({ v: 1.1 * v, d: .06, type: 'highpass', f0: 5200, f1: 2600 }); this.burst({ v: .5 * v, d: .22, type: 'highpass', f0: 6500, f1: 4200, at: .02 }); for (let i = 0; i < 9; i++) this.tone(2600 + 4200 * random(), .05 + .09 * random(), (.10 + .12 * random()) * v, 'sine', 2500 + 4000 * random(), random() - .5, .03 + .38 * random() ** 1.6); }
    else if (k === 'chip') { this.burst({ v: 1.1 * v, d: .07, type: 'bandpass', f0: 1900, f1: 520, Q: .8 }); this.tone(170, .06, .7 * v, 'sine', 80); for (let i = 0; i < 5; i++) this.burst({ v: .16 * v, d: .03, type: 'bandpass', f0: 2200 + 1500 * random(), Q: 3, at: .09 + .3 * random() }); }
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
