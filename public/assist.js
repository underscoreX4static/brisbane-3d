// Driving help for thumbs: the car follows its lane on its own, and a push of the stick takes the next street on that side, at the right speed.
import { CAR, project, clamp } from './kit.js';
import { HIGH } from './decks.js';
import { steerLimit } from './cars.js';
const { atan2, atan, sin, cos, abs, hypot, sqrt, sign, max, min, PI } = Math;
const wrap = a => atan2(sin(a), cos(a)), road = w => (CAR.has(w.c) || HIGH.has(w.c) || w.c === 'service') && w.w > 3.8;
export class Assist {
  constructor(api) { this.api = api; this.turn = null; this.name = ''; }
  height(w, i, t, x, z) { return w.t === 'd' ? w.y[i / 2] + (w.y[i / 2 + 1] - w.y[i / 2]) * t : this.api.groundY(x, z); }
  // the street under the car, and which way along it we are going
  lane(range = 3) {
    const D = this.api.drive(); let b = null; for (const q of this.api.wayGrid.at(D.x, D.z, range + 8)) {
      const w = q.w; if (!road(w)) continue; const p = project(D.x, D.z, q.s), y = this.height(w, q.i, p.t, p.x, p.z); if (p.d > w.w / 2 + range || abs(y - D.y) > 2.2) continue;
      const a = atan2(q.s[2] - q.s[0], q.s[3] - q.s[1]), c = cos(a - D.h), f = w.o && range > 10 ? 1 : c >= 0 ? 1 : -1, sc = p.d + 5 * (1 - abs(c)) + (w.o && f < 0 ? 2 : 0) + (w.c === 'service' ? 1.5 : 0) + (w === this.w ? -1.2 : 0); if (!b || sc < b.sc) b = { ...p, w, i: q.i, f, h: f > 0 ? a : a + PI, y, sc };
    } return b;
  }
  next(w, f) {                                                               // ways leaving the end of w, with their angle, right turns positive
    const id = f > 0 ? w.b : w.a, n = this.api.nodes.get(id), k = w.p.length, h = f > 0 ? atan2(w.p[k - 2] - w.p[k - 4], w.p[k - 1] - w.p[k - 3]) : atan2(w.p[0] - w.p[2], w.p[1] - w.p[3]), out = [];
    for (const e of n.e) { if (e === w || !road(e)) continue; const g = e.a === id ? 1 : -1; if (e.o && g < 0) continue; const m = e.p.length, j = min(3, m / 2 - 1), a = g > 0 ? atan2(e.p[j * 2] - e.p[0], e.p[j * 2 + 1] - e.p[1]) : atan2(e.p[m - 2 - j * 2] - e.p[m - 2], e.p[m - 1 - j * 2] - e.p[m - 1]); out.push({ w: e, f: g, a: -wrap(a - h), id }); } return out;
  }
  straight(L, w) { let b = null; if (L.length > 1 && this.api.onRoute) { const r = L.filter(e => { const m = e.w.p.length, a = e.f > 0 ? 0 : m - 2, c = e.f > 0 ? 2 : m - 4, l = hypot(e.w.p[c] - e.w.p[a], e.w.p[c + 1] - e.w.p[a + 1]) || 1, d = min(9, l); return this.api.onRoute(e.w.p[a] + (e.w.p[c] - e.w.p[a]) / l * d, e.w.p[a + 1] + (e.w.p[c + 1] - e.w.p[a + 1]) / l * d); }); if (r.length === 1) return { ...r[0], s: 0 }; }      // follow the route on the map when there is one
    for (const e of L) { const s = abs(e.a) - (e.w.n && e.w.n === w.n ? .5 : 0) + (e.w.c === 'service' && w.c !== 'service' ? .5 : 0); if (abs(e.a) < 1.25 && (!b || s < b.s)) b = { ...e, s }; } return b && b.w.c === 'service' && w.c !== 'service' && L.some(e => e.w.c !== 'service' && abs(e.a) < 2.5) ? null : b; }
  // walk d metres along the road ahead; sees the chosen turn
  walk(L, d) {
    let w = L.w, f = L.f, i = L.i, x = L.x, z = L.z, left = d, lat = 0; for (let k = 0; k < 60; k++) {
      const j = f > 0 ? i + 2 : i, ex = w.p[j], ez = w.p[j + 1], l = hypot(ex - x, ez - z), dx = f > 0 ? w.p[i + 2] - w.p[i] : w.p[i] - w.p[i + 2], dz = f > 0 ? w.p[i + 3] - w.p[i + 1] : w.p[i + 1] - w.p[i + 3], h = atan2(dx, dz);
      if (l >= left) return { x: x + sin(h) * left, z: z + cos(h) * left, h, w, f }; left -= l; x = ex; z = ez; i += 2 * f; if (i >= 0 && i + 3 < w.p.length) continue;
      const id = f > 0 ? w.b : w.a, t = this.turn && this.turn.id === id ? this.turn : this.straight(this.next(w, f), w); if (!t) return { x, z, h, w, f, end: d - left, id }; w = t.w; f = t.f; i = f > 0 ? 0 : w.p.length - 4;
    } return { x, z, h: L.h, w, f };
  }
  pick(L, side, reach) {                                                     // first street on that side within reach
    let w = L.w, f = L.f, d = 0; { let x = L.x, z = L.z; for (let j = f > 0 ? L.i + 2 : L.i; j >= 0 && j < w.p.length; j += 2 * f) { d += hypot(w.p[j] - x, w.p[j + 1] - z); x = w.p[j]; z = w.p[j + 1]; } }
    for (let k = 0; k < 12 && d < reach; k++) { const N = this.next(w, f), s = this.straight(N, w), hi = HIGH.has(w.c); let b = null; for (const e of N) { const a = e.a * side; if (s && e.w === s.w && !hi) continue; if (hi ? N.length > 1 && !(N.some(o => o.a * side > a + .01)) : a > .4 && a < 2.5) { const q = abs(a - 1.4) + (e.w.c === 'service' ? .8 : 0); if (!b || q < b.q) b = { ...e, q, d }; } } if (b && d > (this.api.drive().v ** 2 - 90) / 22) return b; if (!s) return null; w = s.w; f = s.f; d += w.len; } return null;
  }
  steer(I, dt) {
    const D = this.api.drive(), S = D.car.S, v = D.v, m = abs(I.steer), side = sign(I.steer), L = this.lane(); this.w = L?.w; this.t = (this.t || 0) + dt; if (!L || v < .8 || I.hand) { this.turn = null; this.name = ''; return; }
    if (this.latch && (m < .3 || side !== this.latch || this.t - this.done > 1.1)) this.latch = 0;
    if (this.turn) { const T = this.turn; if (m > .4 && side !== T.side && !T.only || this.t - T.t > 9) this.turn = null; else if (L.w === T.w && abs(wrap(L.h - D.h)) < .3) { this.turn = null; this.latch = m > .3 ? side : 0; this.done = this.t; } }
    else if (m > .45 && !this.latch) { const b = this.pick(L, side, 7 + v * 1.5); if (b) this.turn = { ...b, side, t: this.t }; }
    if (!this.turn && !this.latch) { const F = this.walk(L, 12 + v * 1.6); if (F.end !== undefined) { const b = this.next(F.w, F.f).filter(e => abs(e.a) < 2.7).sort((p, q) => abs(p.a) - abs(q.a) + (p.w.c === 'service' ? 1.5 : 0) - (q.w.c === 'service' ? 1.5 : 0))[0]; if (b) this.turn = { ...b, side: sign(b.a) || 1, t: this.t, only: 1 }; } }      // the street ends: take whichever way goes on
    this.name = this.turn ? this.turn.w.n || '' : ''; const off = wrap(L.h - D.h), T = this.turn; if (abs(off) > 1 && !T) return;
    const manual = T || this.latch ? 0 : clamp((m - .10) / .22, 0, 1), Ld = T ? clamp(v * .6, 5, 8) : clamp(v * .62, 6, 24), P = this.walk(L, Ld), w = P.w, rx = -cos(P.h), rz = sin(P.h);
    const cx = -cos(L.h), cz = sin(L.h), cur = (D.x - L.x) * cx + (D.z - L.z) * cz; let o;                                     // our place across the road, right positive
    if (!w.o) o = -w.w * .24; else { const n = w.w > 10 ? 3 : w.w > 7.5 ? 2 : 1, g = w.w / n; o = clamp(Math.round((cur / g) + (n - 1) / 2), 0, n - 1) * g - (n - 1) * g / 2; }
    const tx = P.x + rx * o - D.x, tz = P.z + rz * o - D.z, e = wrap(atan2(tx, tz) - D.h), l = max(3, hypot(tx, tz)), base = S.front - S.rear, lim = steerLimit(S, v, 1.04, D.wet);
    const auto = clamp(-atan(2 * base * sin(clamp(e, -1.5, 1.5)) / l) / lim, -1, 1); I.steer = I.steer * manual + auto * (1 - manual);
    // slow for the corner we chose, for bends, and behind a car
    let cap = HIGH.has(L.w.c) ? 34 : 19; if (T) { let d = 0, w2 = L.w, x = L.x, z = L.z; const n = this.api.nodes.get(T.id); d = hypot(n.x - D.x, n.z - D.z); const vc = abs(T.a) > .5 ? 8.6 : 18; if (L.w !== T.w) cap = sqrt(vc * vc + 2 * 7 * max(0, d - 7)); else cap = vc + 2; }
    else if (manual < .5) { const far = 8 + v * 1.1, a = abs(wrap(this.walk(L, far).h - L.h)); if (a > .3) cap = sqrt(S.grip * (D.wet ? .40 : .55) * far / a); const c = this.api.ahead(); if (c < v * .9 + 5) cap = min(cap, max(0, (c - 5.5) * 1.1)); }
    if (v > cap) { I.gas = 0; if (v > cap + .6) I.brake = max(I.brake, clamp((v - cap) * .28, .2, 1)); if (v < 1) I.brake = 0; }
  }
}
