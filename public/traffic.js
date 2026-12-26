// The other cars: they live around the player, keep their distance, stop at the lights and for people, brake, honk and flee.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, clamp, hash, Geo } from './kit.js';
import { trafficSedan } from './berlines.js';
import { HIGH } from './decks.js';
const { sin, cos, max, min, abs, PI, hypot, random, floor, atan2 } = Math, V3 = THREE.Vector3, wrap = a => atan2(sin(a), cos(a));
const LIMIT = { motorway: 22, trunk: 17, primary: 13.5, secondary: 13, tertiary: 12 }, PAINT = ['#e8e8e4', '#f0f0ec', '#c4c9cc', '#8d9498', '#5b646b', '#23282c', '#15181b', '#7f1f1c', '#2f4f74', '#e8e8e4', '#3f4d43', '#b9a98c'];

/* ---------- bodies ---------- */
// a side view pulled out to the width of the vehicle, with soft edges: x forward, y up
function hull(g, pts, w, c, b = .06) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), q = new THREE.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 1 }); q.translate(0, 0, -(w / 2 - b)); q.rotateY(-PI / 2); return g.add(q, col(c)); }
const wheels = (g, R, x, zs) => { for (const s of [-1, 1]) for (const z of zs) { g.add(new THREE.CylinderGeometry(R, R, .24, 16).rotateZ(PI / 2).translate(s * x, R, z), col('#17181a')); g.add(new THREE.CylinderGeometry(R * .58, R * .58, .25, 10).rotateZ(PI / 2).translate(s * x, R, z), col('#8d9296')); } };
const finish = (g, glass) => { const paint = g.p.length / 9; for (const k of ['p', 'n', 'c']) g[k].push(...glass[k]); g.part = [['paint', paint], ['glass', g.p.length / 9]]; return g; };
function van() {
  const g = new Geo(), w = new Geo(), K = '#15181b', G = '#1b2429'; hull(g, [[-2.42, .42], [-2.46, 1.95], [-2.30, 2.02], [.75, 2.02], [1.05, 1.92], [1.72, 1.22], [2.32, 1.02], [2.42, .80], [2.42, .42]], 1.92, '#ffffff'); hull(g, [[-2.44, .28], [-2.44, .46], [2.46, .46], [2.46, .28]], 1.86, K, .03); wheels(g, .34, .84, [1.52, -1.50]);
  for (const s of [-1, 1]) { g.box(s * .963, 1.05, -.9, .012, .03, 2.7, col('#c9ccce')); g.box(s * .963, 1.15, -.42, .012, 1.42, .02, col('#8d9092')); g.box(s * 1.09, 1.30, 1.02, .20, .20, .10, col(K)); g.box(s * .72, .86, 2.40, .36, .14, .10, col('#dfe6ea'), s * .2); g.box(s * .84, 1.05, -2.47, .16, .40, .05, col('#a8261d')); w.quad([s * .966, 1.20, .10], [s * .966, 1.20, 1.42], [s * .966, 1.82, .92], [s * .966, 1.82, .10], [s, 0, 0], col(G)); }
  w.quad([-.80, 1.26, 1.76], [.80, 1.26, 1.76], [.74, 1.88, 1.17], [-.74, 1.88, 1.17], [0, .7, .7], col(G)); w.quad([-.70, 1.25, -2.535], [.70, 1.25, -2.535], [.68, 1.80, -2.515], [-.68, 1.80, -2.515], [0, 0, -1], col(G)); g.box(0, .62, 2.46, 1.2, .16, .04, col(K)); return finish(g, w);
}
function bus() {                                                             // a low-floor city bus in white, blue and yellow, no operator's name on it
  const g = new Geo(), w = new Geo(), K = '#111417', G = '#182025', D = '#23292d', blue = col('#1f5fa8'), gold = col('#f2c230'); hull(g, [[-6.0, .36], [-6.04, 1.2], [-6.0, 2.88], [-5.80, 3.08], [5.55, 3.08], [5.92, 2.92], [6.07, 1.45], [6.08, .36]], 2.5, '#ffffff', .12); wheels(g, .49, 1.115, [3.45, -2.85]);
  hull(g, [[-4.9, 3.05], [-4.7, 3.30], [-1.6, 3.30], [-1.3, 3.05]], 1.95, '#e3e6e6', .06); hull(g, [[1.6, 3.05], [1.75, 3.20], [3.6, 3.20], [3.75, 3.05]], 1.5, '#d6dada', .05); g.box(0, .33, 0, 2.44, .16, 11.8, col(D));
  for (const s of [-1, 1]) {
    g.box(s * 1.252, .60, 0, .014, .40, 11.7, blue); g.box(s * 1.254, .84, 0, .014, .07, 11.7, gold); g.box(s * 1.254, 1.02, -5.2, .014, .28, 1.3, blue);
    for (const z of [3.45, -2.85]) { const q = new THREE.CylinderGeometry(.62, .62, .03, 28, 1, false, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2); g.add(q.rotateX(PI / 2 * 0).translate(s * 1.262, .50, z), col(K)); g.box(s * 1.262, .42, z, .03, .18, 1.24, col(K)); g.add(new THREE.TorusGeometry(.63, .025, 6, 24, PI).rotateY(PI / 2).translate(s * 1.268, .50, z), col('#d9dcdc')); }
    w.quad([s * 1.264, 1.22, -5.55], [s * 1.264, 1.22, 5.30], [s * 1.264, 2.66, 5.30], [s * 1.264, 2.66, -5.55], [s, 0, 0], col(G)); for (let z = -5.55; z < 5.5; z += 1.55) g.box(s * 1.266, 1.94, z, .012, 1.44, .045, col(K)); for (let z = -4.8; z < 5; z += 1.55) g.box(s * 1.268, 2.34, z, .010, .025, 1.45, col('#2b3338'));
    g.box(s * .92, .80, 6.10, .42, .17, .08, col('#e9f0f3')); g.box(s * .92, .62, 6.10, .30, .07, .07, col('#ffab3d')); g.box(s * 1.10, 1.30, -6.06, .14, .52, .05, col('#a8261d')); g.box(s * 1.10, .92, -6.06, .14, .16, .05, col('#ff9a2e')); g.box(s * 1.10, 2.72, -6.02, .10, .10, .05, col('#a8261d')); g.box(s * 1.46, 2.30, 6.18, .09, .50, .22, col(K)); g.box(s * 1.36, 2.62, 6.10, .24, .05, .06, col(K));
  }
  for (const z of [4.72, .15]) { g.box(-1.270, 1.42, z, .016, 2.12, 1.24, col(K)); for (const e of [-.30, .30]) { w.quad([-1.282, .56, z + e - .25], [-1.282, .56, z + e + .25], [-1.282, 2.40, z + e + .25], [-1.282, 2.40, z + e - .25], [-1, 0, 0], col('#26323a')); g.box(-1.29, 1.35, z + e * .2, .02, .7, .025, gold); } }      // two doors, on the kerb side
  w.quad([-1.13, 1.12, 6.215], [1.13, 1.12, 6.215], [1.11, 2.48, 6.13], [-1.11, 2.48, 6.13], [0, .06, 1], col(G)); g.box(0, 2.70, 6.06, 2.12, .32, .10, col('#0d0c08')); for (let i = 0; i < 15; i++) if (i % 5 !== 4) g.box(-.86 + i * .115, 2.70, 6.118, .07, i % 3 ? .15 : .19, .012, col('#ffb52e')); g.box(0, .46, 6.12, 2.2, .20, .08, col(D)); g.box(0, .50, 6.17, .42, .11, .02, col('#e9e6da')); g.box(-.32, 1.16, 6.24, .9, .025, .02, col(K)); g.box(.52, 1.18, 6.24, .9, .025, .02, col(K));
  w.quad([-1.0, 1.85, -6.175], [1.0, 1.85, -6.175], [1.0, 2.6, -6.155], [-1.0, 2.6, -6.155], [0, 0, -1], col(G)); g.box(0, 1.12, -6.15, 1.75, .82, .03, col('#2a2f32')); for (let i = 0; i < 7; i++) g.box(0, .82 + i * .10, -6.17, 1.6, .03, .02, col('#454c50')); g.box(0, .50, -6.16, .42, .11, .02, col('#e9e6da')); g.box(0, 2.76, -6.13, .8, .16, .03, col('#0d0c08')); return finish(g, w);
}
const TYPE = {
  car: { L: 2.15, w: .92, q: [-1.15, 1.15], hi: .86, tail: [.62, .86, -2.21], head: [.64, .70, 2.13] }, taxi: { L: 2.15, w: .92, q: [-1.15, 1.15], hi: .86, tail: [.62, .86, -2.21], head: [.64, .70, 2.13] },
  van: { L: 2.5, w: .97, q: [-1.5, 0, 1.5], hi: 1.1, tail: [.84, 1.05, -2.52], head: [.72, .86, 2.47] }, bus: { L: 6.1, w: 1.27, q: [-5, -3, -1, 1, 3, 5], hi: 1.5, tail: [1.06, 1.25, -6.07], head: [1.02, .78, 6.17] },
};

export class Traffic {
  // w: { cars, peds, ways, nodes, me, view, drive(), along, groundY, roadY, nearest, inst, mat, small, snd, D, U, CAR, above }
  constructor(w) {
    this.w = w; this.t = 0; const S = w.small, N = { car: S ? 28 : 42, taxi: S ? 4 : 6, van: S ? 7 : 10, bus: S ? 4 : 6 }, cars = w.cars, taxi = trafficSedan('s4'); taxi.box(0, 1.53, -.55, .62, .14, .2, col('#e4662c')); for (const s of [-1, 1]) taxi.box(s * .94, .80, -.2, .012, .24, 1.5, col('#e4552a'));
    const geo = { car: ['x3', 'a45', 's4'].map(trafficSedan), taxi: [taxi], van: [van()], bus: [bus()] }; let n = 0; for (const k in N) { const ms = geo[k].map(g => { const m = w.inst(g, w.mat, Math.ceil(N[k] / geo[k].length)); m.geometry.userData.part = g.part; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return m; }); if (k === 'car') { cars.m = ms[1]; this.shapes = ms.map(m => m.geometry); } for (let q = 0; q < N[k]; q++, n++) { const m = ms[q % ms.length], i = floor(q / ms.length); m.setColorAt(i, col(k === 'taxi' || k === 'bus' ? '#f2f2ee' : k === 'van' && q % 3 ? '#eeeeea' : PAINT[floor(hash(n * 3.7) * PAINT.length)])); cars.a.push({ m, i, k, T: TYPE[k], x: null, v: 0, lane: hash(n + 7) < .5 ? -1 : 1, brave: .86 + .28 * hash(n + 2), stun: 0, wait: 0, ox: 0, oz: 0, kx: 0, kz: 0, spin: 0, ks: 0 }); } } cars.n = n;
    this.roads = w.ways.filter(o => this.ok(o) && o.len > 18 && o.c !== 'service'); for (const o of this.roads) { const p = w.along(o, o.len / 2); o.mx = p.x; o.mz = p.z; }
    this.lamps = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n * 4); this.lamps.frustumCulled = false; w.scene.add(this.lamps); this.lamps.setColorAt(0, col('#fff')); this.M = new THREE.Matrix4(); this.L = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.P = new V3(); this.one = new V3(1, 1, 1); this.lights();
    for (const o of cars.a) this.place(o, true);
  }
  ok(o) { return this.w.CAR.has(o.c) || HIGH.has(o.c); }

  /* ---------- traffic lights ---------- */
  lights() {
    const w = this.w, pts = w.D.f.filter(f => f.k === 'signal').map(f => f.p); this.cross = []; for (const [id, n] of w.nodes) { const e = n.e.filter(o => this.ok(o) && o.c !== 'service' && o.t === 'r'); if (e.length < 3 || !pts.some(p => hypot(p[0] - n.x, p[1] - n.z) < 24)) continue; let c = this.cross.find(c => hypot(c.x - n.x, c.z - n.z) < 27); if (!c) { const o = e[0], p = o.p; this.cross.push(c = { x: n.x, z: n.z, base: atan2(p[3] - p[1], p[2] - p[0]), off: hash(this.cross.length * 5.3) * 26 }); } n.cross = c; }
    this.quiet = []; for (const [id, n] of w.nodes) { if (n.cross) continue; const e = n.e.filter(o => this.ok(o) && o.c !== 'service' && o.t === 'r'); if (e.length < 3) continue; let c = this.cross.find(c => hypot(c.x - n.x, c.z - n.z) < 20) || this.quiet.find(c => hypot(c.x - n.x, c.z - n.z) < 14); if (!c) this.quiet.push(c = { x: n.x, z: n.z, free: true }); n.cross = c; }      // junctions without lights: first come, first served
    const root = c => { while (c.into) c = c.into; return c; }; for (const o of w.ways) { if (o.len > 16 || o.t !== 'r' || !this.ok(o) || o.c === 'service') continue; let a = w.nodes.get(o.a).cross, b = w.nodes.get(o.b).cross; if (!a || !b) continue; a = root(a); b = root(b); if (a === b || hypot(a.x - b.x, a.z - b.z) > 45) continue; if (a.free && !b.free) [a, b] = [b, a]; b.into = a; }      // two junctions with no room to wait between them work as one
    for (const [, n] of w.nodes) if (n.cross) n.cross = root(n.cross);
    for (const c of [...this.cross, ...this.quiet]) { c.in = new Set(); c.r = 6; } for (const [, n] of w.nodes) if (n.cross) n.cross.r = max(n.cross.r, hypot(n.x - n.cross.x, n.z - n.cross.z) + 6);
    const bulbs = this.bulbs = new THREE.InstancedMesh(new THREE.CircleGeometry(.10, 16), new THREE.MeshBasicMaterial(), max(1, pts.length * 2)); bulbs.frustumCulled = false; w.scene.add(bulbs); this.poles = [];
    pts.forEach(([x, z], i) => { const r = w.nearest(x, z, 25, o => w.CAR.has(o.c)) || w.nearest(x, z, 25); let c = null, m = 34; for (const q of this.cross) { const d = hypot(q.x - x, q.z - z); if (d < m) { m = d; c = q; } } while (c?.into) c = c.into; const a = r ? atan2(r.x - x, r.z - z) : 0; const y = w.groundY(x, z) + w.PAVE, h = r ? r.ang : 0;                  // one head looks along the street, the other across it
      this.poles.push({ i: i * 2, x: x + sin(a) * .254, z: z + cos(a) * .254, y, a, c, h: h + PI / 2, s: '' }, { i: i * 2 + 1, x: x + cos(a) * .284, z: z - sin(a) * .284, y, a: a + PI / 2, c, h, s: '' }); bulbs.setColorAt(i * 2, col('#fff')); bulbs.setColorAt(i * 2 + 1, col('#fff')); });
  }
  state(c, h) { const t = (this.t + c.off) % 26, axis = abs(cos(h - c.base)) > .707 ? 0 : 13, u = (t + axis) % 26; return u < 10 ? 'go' : u < 12 ? 'slow' : 'stop'; }
  showLights() { const C = { go: col('#38ff9a').multiplyScalar(1.6), slow: col('#ffb42e').multiplyScalar(1.6), stop: col('#ff3526').multiplyScalar(1.8) }, Y = { stop: 3.36, slow: 3.05, go: 2.74 }; let any = false; for (const p of this.poles) { const s = p.c ? this.state(p.c, p.h) : 'slow'; if (s === p.s) continue; p.s = s; any = true; this.bulbs.setMatrixAt(p.i, this.M.compose(this.P.set(p.x, p.y + Y[s], p.z), this.Q.setFromAxisAngle(UP, p.a), this.one)); this.bulbs.setColorAt(p.i, C[s]); } if (any) this.bulbs.instanceMatrix.needsUpdate = this.bulbs.instanceColor.needsUpdate = true; }

  /* ---------- where they are ---------- */
  place(o, first) {                                                          // a new street for this car, around the player but not under the player's nose
    const { me, view } = this.w, R = view.sky ? clamp(view.dist * 1.6, 260, 620) : me.car ? 300 : 210, near = first ? 25 : view.sky ? 0 : me.car ? 120 : 75, fast = me.car ? abs(this.w.drive().v) : 0, h = me.car ? this.w.drive().h : 0; let w = null;
    for (let k = 0; k < 40 && !w; k++) { const q = this.roads[floor(random() * this.roads.length)], d = hypot(q.mx - me.x, q.mz - me.z); if (d > R || d < near || (o.k === 'bus' && (q.len < 40 || q.w < 8)) || (fast > 8 && k < 25 && (q.mx - me.x) * sin(h) + (q.mz - me.z) * cos(h) < 0)) continue; w = q; }
    if (!w) { o.x = null; o.idle = .4 + random(); return false; } this.take(o, null); o.w = w; o.f = w.o ? 1 : random() < .5 ? 1 : -1; o.s = w.len * (.2 + .6 * random()); o.next = o.plan = null; o.a = null; o.x = null; o.v = this.top(o) * .7; o.stun = o.wait = o.ox = o.oz = o.kx = o.kz = o.spin = o.ks = 0; o.panic = 0; this.step(o, 0);
    for (const q of this.w.cars.a) if (q !== o && q.x != null && hypot(q.x - o.x, q.z - o.z) < q.T.L + o.T.L + 2) { o.x = null; o.idle = .3; return false; } return true;
  }
  top(o) { return (o.panic > 0 ? 19 : (LIMIT[o.w.c] || 10.5) * o.brave) * (o.k === 'bus' ? .82 : 1); }
  choose(o) {                                                                // where to go at the end of this street; straight on more often than not
    if (o.path) { const i = o.path.findIndex(q => q.w === o.w && q.f === o.f); if (i >= 0 && o.path[i + 1]) return o.path[i + 1]; }      // on an errand
    const n = this.w.nodes.get(o.f > 0 ? o.w.b : o.w.a), id = o.f > 0 ? o.w.b : o.w.a, e = this.w.along(o.w, o.f > 0 ? o.w.len : 0), h = o.f > 0 ? e.a : e.a + PI; let best = null, B = -9; for (const q of n.e) { if (q === o.w || !this.ok(q) || (q.o && q.a !== id) || (q.c === 'service' && q.len < 60)) continue; const f = q.a === id ? 1 : -1, p = this.w.along(q, f > 0 ? 0 : q.len), a = wrap((f > 0 ? p.a : p.a + PI) - h); if (abs(a) > 2.5) continue; const s = cos(a) * (HIGH.has(o.w.c) ? 1.6 : o.k === 'bus' ? 1.1 : .55) + random(); if (s > B) { B = s; best = { w: q, f, turn: a }; } } return best || 'none';
  }
  step(o, dt) {
    const w = this.w, me = w.me; if (o.w.len - o.s < 45 && !o.next) o.next = this.choose(o);
    let want = this.top(o), why = null; const left = o.w.len - o.s, brake = (d, v = 0) => Math.sqrt(max(0, v * v + 2 * 4.2 * max(0, d)));
    if (o.next && o.next !== 'none') { const t = abs(o.next.turn); if (t > .5) want = min(want, brake(left - 4, o.k === 'bus' ? 4 : 5.5)); }
    const N = w.nodes.get(o.f > 0 ? o.w.b : o.w.a), from = w.nodes.get(o.f > 0 ? o.w.a : o.w.b); if (o.x != null && N?.cross && N.cross !== from?.cross && o.res !== N.cross && left < 45 && !(o.panic > 0)) {
      const c = N.cross, s = c.free ? 'go' : this.state(c, o.a), stop = left - min(c.free ? 7 : 9.5, o.w.len * .4) - o.T.L, far = stop > 2 + o.v * o.v / 8; if (stop < -4 || (s === 'go' || s === 'slow' && stop < 6) && (far || this.clear(c, o))) { if (!far) this.take(o, c); } else { want = min(want, stop < .4 ? 0 : brake(stop - .3)); why = 'light'; }
    }
    if (o.res && o.x != null && hypot(o.x - o.res.x, o.z - o.res.z) > o.res.r + o.T.L && N?.cross !== o.res) this.take(o, null);
    if (o.x != null && dt) {                                                 // whoever is in front
      const fx = cos(o.a), fz = sin(o.a), look = 9 + o.v * 1.9, see = (x, z, y, r, vq, who) => { const dx = x - o.x, dz = z - o.z; if (abs(dx) > look + 8 || abs(dz) > look + 8 || abs(y - o.y) > 2.4) return; const a = dx * fx + dz * fz, b = abs(dx * fz - dz * fx); if (a < 0 || b > r + o.T.w + .25) return; const g = a - o.T.L - r - 1.6; if (g > look) return; const v = g < .3 ? 0 : brake(g, max(0, vq)); if (v < want) { want = v; why = who; } };
      if (!(o.ghost > 0)) for (const q of w.cars.a) { if (q === o || q.x == null || abs(q.x - o.x) > 45 || abs(q.z - o.z) > 45) continue; const c = cos(q.a - o.a); if (c < -.5) continue; if (c < .6 && q.v > .5 && q.i + q.T.L * 100 < o.i + o.T.L * 100) continue; for (const k of q.T.q) see(q.x + cos(q.a) * k, q.z + sin(q.a) * k, q.y, .95, q.v * c, q.stuck ? 'queue' : 'car'); }
      if (me.car) { const d = w.drive(), S = d.car.S, vq = (d.vx * fx + d.vz * fz); for (const k of S.moto ? [-.5, .5] : [-1.3, 0, 1.3]) see(d.x + sin(d.h) * k, d.z + cos(d.h) * k, d.y, S.hw, vq, 'me'); } else if (!w.view.sky && !o.aboard) see(me.x, me.z, me.y, .9, 0, 'me');
      if (o.panic > 0) { if (why === 'car' || why === 'queue') want = max(want, 3); } else for (const p of w.peds.a) if (p.x != null && abs(p.x - o.x) < 22 && abs(p.z - o.z) < 22) see(p.x, p.z, o.y, -.1, 0, 'ped');
      if (this.others) for (const p of this.others()) see(p.x, p.z, p.y, p.r, 0, 'me');
    }
    if (o.halt) { const v = brake(o.halt()); if (v < want) { want = v; why = 'halt'; } }
    o.why = why; o.stuck = o.v < .5 && (why === 'me' || why === 'queue');
    if (o.stun > 0) { o.stun -= dt; want = 0; if (o.stun <= 0 && random() < .7) this.honk(o, .5); } o.panic = max(0, (o.panic || 0) - dt); o.ghost = max(0, (o.ghost || 0) - dt);
    const acc = want < o.v ? -min(9, (o.v - want) / max(dt, .001)) : min(o.k === 'bus' ? 1.5 : 2.6 + (o.panic > 0 ? 3 : 0), (want - o.v) / max(dt, .001)); o.v = max(0, o.v + acc * dt); o.brk = acc < -1.2 || (o.v < .3 && want < .3) ? .25 : max(0, (o.brk || 0) - dt);
    if (o.v < .4 && why !== 'light' && why !== 'halt' && !(o.stun > 0)) { o.wait += dt; if (why === 'me') { if (o.wait > 1.6) { this.honk(o, .3 + .5 * random()); o.wait = -2.5 - 4 * random(); if (o.w.o && o.w.w >= 6.6 && !w.cars.a.some(q => q !== o && q.x != null && hypot(q.x - o.x, q.z - o.z) < q.T.L + o.T.L + 2.5 && abs((q.x - o.x) * sin(o.a) - (q.z - o.z) * cos(o.a)) > 1.2)) o.lane = -o.lane; } } else if (o.wait > (o.res ? 4 : 9)) { if (!o.own && hypot(o.x - me.x, o.z - me.z) > 60 && !w.view.sky) { this.gone(o); o.idle = .1; return; } if (o.wait > (o.res ? 4 : 14) && why === 'car') { o.ghost = 3; o.wait = 0; } } } else if (o.v > 2) o.wait = 0;
    o.s += o.v * dt; while (o.s > o.w.len) { const n = o.next ||= this.choose(o); if (n === 'none') { this.gone(o); o.idle = .2; return; } o.s -= o.w.len; o.w = n.w; o.f = n.f; o.next = o.plan?.shift() ?? null; }
    const p = w.along(o.w, o.f > 0 ? o.s : o.w.len - o.s), a = o.f > 0 ? p.a : p.a + PI; if (o.a === null) o.a = a; const da = wrap(a - o.a); o.a += da * min(1, dt * (o.k === 'bus' ? 2.2 : 4.5));
    const off = o.w.o ? (o.w.n === 'Felix Street' ? .9 : (o.w.w < 6.6 ? 0 : o.lane * o.w.w * .2))  : o.w.w * .25 - (o.k === 'bus' ? .35 : 0), x = p.x + sin(a) * off, z = p.z - cos(a) * off; if (o.x == null || hypot(x - o.x, z - o.z) > 18) { o.rx = x; o.rz = z; } const k = min(1, dt * (3 + o.v * .35)); o.rx += (x - o.rx) * k; o.rz += (z - o.rz) * k;
    if (o.ox || o.kx || o.oz || o.kz) { o.ox += o.kx * dt; o.oz += o.kz * dt; const e = Math.exp(-dt * 3.2); o.kx *= e; o.kz *= e; o.spin += o.ks * dt; o.ks *= e; if (!(o.stun > 0)) { const r = Math.exp(-dt * .9 * min(1, o.v * .3)); o.ox *= r; o.oz *= r; o.spin *= r; } if (abs(o.ox) + abs(o.oz) + abs(o.kx) + abs(o.kz) < .02) o.ox = o.oz = o.kx = o.kz = o.spin = o.ks = 0; }
    o.x = o.rx + o.ox; o.z = o.rz + o.oz; const h = o.T.L * .6, e = [cos(o.a) * h, sin(o.a) * h], Y = (x, z) => o.w.t === 'd' ? w.roadY(x, z, p.y + 1.2) : w.groundY(x, z) + .02, A = Y(o.x + e[0], o.z + e[1]), B = Y(o.x - e[0], o.z - e[1]); o.y = (A + B) / 2; o.dip = (o.dip || 0) + (clamp(acc * .006, -.045, .02) - (o.dip || 0)) * min(1, dt * 6);
    this.E.set(-atan2(A - B, 2 * h) - o.dip, PI / 2 - o.a - o.spin, clamp(da * o.v * .012, -.04, .04), 'YXZ'); o.pose = true; o.m.setMatrixAt(o.i, this.M.compose(this.P.set(o.x, o.y, o.z), this.Q.setFromEuler(this.E), this.one)); this.lamp(o);
  }
  lamp(o) { if (o.own) return; const n = this.w.U.uNight.value, i = o.n ??= this.w.cars.a.indexOf(o), T = o.T; for (let j = 0; j < 4; j++) { const s = j % 2 ? 1 : -1, back = j < 2, on = back ? o.brk > 0 || n > .25 : n > .25, q = back ? T.tail : T.head; if (!on || o.x == null) this.L.makeScale(0, 0, 0); else { this.L.makeScale(back ? .34 : .30, back ? .11 : .13, 1).setPosition(s * q[0], q[1], q[2]); this.L.premultiply(this.M); } this.lamps.setMatrixAt(i * 4 + j, this.L); if (on) this.lamps.setColorAt(i * 4 + j, back ? o.brk > 0 ? RED : DIM : WHITE); } }
  take(o, c) { o.res?.in.delete(o); o.res = c; if (c) { c.in.add(o); o.way = o.a; o.since = this.t; } }
  clear(c, o) {                                                              // nobody crossing my way, and room on the other side
    for (const q of c.in) if (q.res !== c || q.x == null) c.in.delete(q); else if (abs(sin(q.way - o.a)) > .5 && this.t - q.since < 25) return false;
    if (!o.next || o.next === 'none') return true; if (o.plan?.c !== c) { const L = [o.next]; for (let k = 0; k < 3; k++) { const e = L.at(-1), n = this.w.nodes.get(e.f > 0 ? e.w.b : e.w.a); if (n.cross !== c) break; const x = this.choose({ w: e.w, f: e.f, k: o.k, path: o.path }); if (x === 'none') break; L.push(x); } o.plan = L.slice(1); o.plan.c = c; o.out = L.at(-1); }
    const e = o.out, s = min(e.w.len * .8, 3 + o.T.L), p = this.w.along(e.w, e.f > 0 ? s : e.w.len - s), h = e.f > 0 ? p.a : p.a + PI; for (const q of this.w.cars.a) if (q !== o && q.x != null && q.v < 1.5 && abs(q.x - p.x) < 14 && abs(q.z - p.z) < 14 && cos(q.a - h) > .6 && hypot(q.x - p.x, q.z - p.z) < 3 + q.T.L) return false; return true;
  }
  gone(o) { this.take(o, null); o.x = null; }
  honk(o, v) { const { me, snd } = this.w, d = hypot(o.x - me.x, o.z - me.z); if (d > 70 || this.t - (this.honked || -9) < .5) return; this.honked = this.t; snd.horn?.(v * .16 / (1 + d / 12), 0, .18 + .5 * random()); }
  hit(o, nx, nz, dv) { o.stun = max(o.stun, 1.6 + min(2.5, dv * .3)); o.v = 0; const k = min(9, dv * (o.k === 'bus' ? .15 : .65)); o.kx -= nx * k; o.kz -= nz * k; o.ks += (random() - .5) * min(1.6, dv * .16); }
  scare(x, z) { for (const o of this.w.cars.a) if (o.x != null && hypot(o.x - x, o.z - z) < 70) { o.panic = 6 + 4 * random(); if (random() < .35) this.honk(o, .5); } }
  update(dt) {
    this.t += dt; const { me, view, cars } = this.w, R = view.sky ? max(420, view.dist * 1.8) : me.car ? 340 : 250; for (const o of cars.a) {
      if (o.own) { o.own(dt); continue; }                                    // friends.js: goes its own way, all over the city
      if (o.x == null) { if ((o.idle = (o.idle || 0) - dt) < 0) this.place(o); if (o.x == null) { o.m.setMatrixAt(o.i, this.M.makeScale(0, 0, 0)); this.lamp(o); } continue; } this.step(o, dt); if (o.x != null && hypot(o.x - me.x, o.z - me.z) > R) { this.gone(o); o.idle = 0; }
    }
    for (const m of new Set(cars.a.map(o => o.m))) m.instanceMatrix.needsUpdate = true; this.lamps.instanceMatrix.needsUpdate = true; if (this.lamps.instanceColor) this.lamps.instanceColor.needsUpdate = true; if ((this.k = (this.k || 0) + 1) % 10 === 1) this.showLights();
  }
}
const UP = new V3(0, 1, 0), RED = col('#ff2a18').multiplyScalar(1.9), DIM = col('#c01a10'), WHITE = col('#fff3d6').multiplyScalar(1.7);
