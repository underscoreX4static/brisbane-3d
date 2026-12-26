// How sharp the picture is, following what the device can do.
// Some phones are held at 30 pictures a second by the system (iOS in low power mode, or when hot). Drawing less cannot help them,
// so before settling for less we check that it makes a difference; when it does not, full quality comes back and 30 is taken as normal.
const N = 50, START = 4000, TRY = 4, CALM = 8;      // pictures per measure, ms ignored after the start, steps tried before calling it a limit, good measures before asking for more
export class Pace {
  constructor(max, min = .85) { Object.assign(this, { max, min, ratio: max, lite: false, slow: false, held: false, known: false, trial: null, age: 0, ms: [], calm: 0, wait: CALM, asked: 0 }); }
  // one picture took ms. best: the player asked for the best effects, so only sharpness may drop. Returns true when the size of the picture changed
  tick(ms, best = false) {
    if (ms > 200 || ms <= 0) return false; if ((this.age += ms) < START) return false; this.ms.push(ms); if (this.ms.length < N) return false;
    const L = this.ms.sort((a, b) => a - b), steady = L.filter(v => v > 30.5 && v < 36.5).length >= N * .9, a = L.slice(0, N - 3).reduce((s, v) => s + v, 0) / (N - 3), was = this.ratio; this.ms = [];      // the three longest are hiccups
    if (this.held && a < 28) this.held = false; else if (!this.held && steady && this.known) this.held = true;
    const limit = this.held ? 37 : 21, bad = a > limit; this.slow = this.held ? bad : a > 20;
    if (this.asked) { this.asked--; if (bad) { this.wait *= 2; this.asked = 0; } }      // asking for more was too much: wait longer before the next time
    if (!bad) { this.trial = null; if (a > (this.held ? 35.5 : 17.6)) this.calm = 0; else if (++this.calm >= this.wait) this.more(); return this.ratio !== was; }
    this.calm = 0;
    if (steady && !this.held) {
      const t = this.trial ??= { ratio: this.ratio, lite: this.lite, n: 0 };
      if (t.n++ >= TRY || !this.less(best)) { this.ratio = t.ratio; this.lite = t.lite; this.trial = null; this.held = this.known = true; this.slow = false; }
    } else { this.trial = null; this.less(best); }
    return this.ratio !== was;
  }
  // the light in the air goes first, then sharpness
  less(best) { if (!this.lite && !best) return this.lite = true; if (this.ratio <= this.min) return false; this.ratio = Math.max(this.min, this.ratio * .88); return true; }
  more() { this.calm = 0; if (this.ratio < this.max) this.ratio = Math.min(this.max, this.ratio * 1.1); else if (this.lite) this.lite = false; else return; this.asked = 3; }
}
// Which refreshes of the screen get a new picture. A 120 Hz screen asks for twice as many as anybody needs, and the device only gets hot:
// one in two is drawn there, always the same number apart so that it stays smooth. want: pictures a second, 60 or 30
export class Beat {
  constructor() { this.d = []; this.p = 1000 / 60; this.t = 0; this.drawn = -1e9; }
  due(t, want = 60) {
    const d = t - this.t; this.t = t; if (d > 2 && d < 100) { this.d.push(d); if (this.d.length === 40) { this.p = this.d.sort((a, b) => a - b)[20]; this.d = []; } }      // how far apart the screen's own refreshes are, late ones left out
    const n = Math.max(1, Math.floor(1000 / want / this.p + .3)); if (t - this.drawn < (n - .5) * this.p) return false; this.drawn = t; return true;
  }
}
