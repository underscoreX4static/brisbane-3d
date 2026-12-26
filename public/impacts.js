// What a bullet leaves behind: what was hit (metal, glass, brick, stone, asphalt), the hole, sparks, chips and dust.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, U, lam, patch } from './kit.js';
const { sin, cos, min, PI, random, floor, sqrt } = Math, V3 = THREE.Vector3, Z = new V3(0, 0, 1);
const R = (a, b) => a + (b - a) * random(), fract = v => v - floor(v);

/* ---------- pictures of the holes ---------- */
function draw(S, f) { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.translate(S / 2, S / 2); x.scale(S / 2, S / 2); f(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const blob = (x, r, wob, n = 26) => { x.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, q = r * (1 + R(-wob, wob)); x.lineTo(cos(a) * q, sin(a) * q); } x.closePath(); };
const radial = (x, r0, r1, ...s) => { const g = x.createRadialGradient(0, 0, r0, 0, 0, r1); s.forEach((c, i) => g.addColorStop(i / (s.length - 1), c)); return g; };
const PICT = {
  metal: x => {                                                              // the dent, paint flaked off, bare steel, the hole
    x.fillStyle = radial(x, .25, 1, 'rgba(0,0,0,.55)', 'rgba(0,0,0,.20)', 'rgba(255,255,255,.10)', 'rgba(0,0,0,0)'); x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill();
    x.fillStyle = '#4b4f54'; blob(x, .50, .20, 22); x.fill(); x.fillStyle = '#b9bfc4'; blob(x, .44, .16, 22); x.fill(); x.strokeStyle = '#eef2f4'; x.lineWidth = .025; for (let i = 0; i < 16; i++) { const a = R(0, 6.3); x.beginPath(); x.moveTo(cos(a) * .24, sin(a) * .24); x.lineTo(cos(a) * R(.34, .5), sin(a) * R(.34, .5)); x.stroke(); }
    x.strokeStyle = '#6a7076'; x.lineWidth = .06; blob(x, .25, .08); x.stroke(); x.fillStyle = '#050506'; blob(x, .21, .08); x.fill();
  },
  glass: x => {                                                              // white crushed centre, long rays, rings between them
    const n = 15, A = [...Array(n)].map((_, i) => (i + R(-.3, .3)) / n * 2 * PI), L = A.map(() => R(.5, .99)); x.lineCap = 'round';
    x.fillStyle = radial(x, .05, .5, 'rgba(235,244,246,.75)', 'rgba(225,238,242,.22)', 'rgba(220,235,240,0)'); x.beginPath(); x.arc(0, 0, .5, 0, 7); x.fill();
    A.forEach((a, i) => { let px = 0, py = 0, b = a; for (let k = 1; k <= 7; k++) { b += R(-.045, .045); const q = L[i] * k / 7, X = cos(b) * q, Y = sin(b) * q; for (const [w, s, o] of [[.018, `rgba(20,34,40,${.6 - k * .06})`, .012], [.013, `rgba(244,250,252,${1 - k * .09})`, 0]]) { x.lineWidth = w * (1.2 - k * .1); x.strokeStyle = s; x.beginPath(); x.moveTo(px + o, py + o); x.lineTo(X + o, Y + o); x.stroke(); } px = X; py = Y; } });
    for (const r of [.17, .27, .40, .57]) for (let i = 0; i < n; i++) { if (random() < r * .8) continue; const a = A[i], b = i + 1 < n ? A[i + 1] : A[0] + 2 * PI, q = r * R(.9, 1.1), q2 = r * R(.9, 1.1); x.lineWidth = .012; x.strokeStyle = `rgba(240,248,250,${.95 - r})`; x.beginPath(); x.moveTo(cos(a) * q, sin(a) * q); x.lineTo(cos(b) * q2, sin(b) * q2); x.stroke(); }
    x.fillStyle = 'rgba(245,250,252,.92)'; blob(x, .10, .3, 16); x.fill(); x.fillStyle = '#040607'; blob(x, .055, .15); x.fill();
  },
  brick: x => crater(x, '#7d3f2c', '#c98d72', '#5a2c1f'), stone: x => crater(x, '#8d877c', '#e6e1d6', '#5f5a52'),
  tar: x => { x.fillStyle = radial(x, .1, .9, 'rgba(20,20,20,.6)', 'rgba(120,118,112,.45)', 'rgba(120,118,112,0)'); x.beginPath(); x.arc(0, 0, .9, 0, 7); x.fill(); x.fillStyle = '#6d6b67'; blob(x, .42, .25); x.fill(); x.fillStyle = '#121212'; blob(x, .25, .2); x.fill(); },
};
function crater(x, mid, light, dark) {                                       // dust ring, broken edge lit from above, deep hole
  x.fillStyle = radial(x, .3, 1, 'rgba(235,228,215,.40)', 'rgba(220,212,198,.14)', 'rgba(220,212,198,0)'); x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill();
  x.save(); x.translate(0, .035); x.fillStyle = light; blob(x, .60, .22, 17); x.fill(); x.restore(); x.save(); x.translate(0, -.03); x.fillStyle = dark; blob(x, .53, .16, 17); x.fill(); x.restore(); x.fillStyle = mid; blob(x, .48, .15, 17); x.fill();
  for (let i = 0; i < 70; i++) { const a = R(0, 6.3), r = R(.18, .5); x.fillStyle = i % 2 ? light : dark; x.globalAlpha = .55; x.fillRect(cos(a) * r, sin(a) * r, R(.02, .07), R(.02, .05)); } x.globalAlpha = 1;
  x.strokeStyle = dark; x.lineWidth = .018; for (let i = 0; i < 5; i++) { let a = R(0, 6.3), r = .45; x.beginPath(); x.moveTo(cos(a) * r, sin(a) * r); for (let k = 0; k < 3; k++) { a += R(-.12, .12); r += R(.08, .17); x.lineTo(cos(a) * r, sin(a) * r); } x.stroke(); }
  x.fillStyle = radial(x, .06, .3, '#0a0908', '#1c1916', 'rgba(20,18,15,0)'); x.beginPath(); x.arc(0, 0, .3, 0, 7); x.fill();
}
const SIZE = { metal: .062, glass: .24, brick: .13, stone: .14, tar: .09 }, MAX = 60;

/* ---------- what the painted facades show at a point: same numbers as the facade shader in kit.js ---------- */
export function facadeAt(f, u, y) {
  const [st, sd, H, gr] = f.s, r1 = fract(sd * 7.31), r2 = fract(sd * 13.7), r3 = fract(sd * 29.3), shop = gr && y < 4.4, wall = st > 2.5 && f.c.g <= f.c.r * .62 ? 'brick' : 'stone';
  let fl = st < .5 ? 3.8 : st < 1.5 ? 3.7 : st < 2.5 ? 3.1 : 3.5, bw = st < .5 ? 1.35 + .5 * r2 : st < 1.5 ? 3 + 1.6 * r2 : st < 2.5 ? 3.6 + 1.4 * r2 : 2.1 + 1.3 * r2, y0 = gr ? 4.4 : 0; if (shop) { fl = 4.4; y0 = 0; bw = 3.6 + r2 * 1.6; }
  const top = H - y; if (top < (st < .5 ? .5 : 1.2)) return 'stone'; const gx = fract(u / bw), gy = fract((y - y0) / fl), o = shop ? [.04, .96, .07, .68] : st < .5 ? [0, 1, 0, 1] : st < 1.5 ? [r1 < .45 ? 0 : .05, r1 < .45 ? 1 : .95, .28, .84] : st < 2.5 ? [.06, .94, .02, .90] : [.33 - .08 * r1, .67 + .08 * r1, .22, .76 + .06 * r3];
  if (gx < o[0] || gx > o[1] || gy < o[2] || gy > o[3]) return wall; if (st > 1.5 && st < 2.5 && !shop) return gy < .33 && r3 < .6 ? 'glass' : 'open';      // a balcony: behind the railing there is only air on the surface
  return 'glass';
}
export const matKind = m => m.transparent || (m.roughness ?? 1) < .12 && !m.clearcoat ? 'glass' : (m.metalness ?? 0) > .3 || m.clearcoat ? 'metal' : 'stone';

// the stain that spreads under somebody shot dead
let stain; export function pool() { stain ??= patch(lam({ map: draw(128, x => { x.fillStyle = 'rgba(78,8,10,.92)'; blob(x, .78, .10, 22); x.fill(); x.fillStyle = 'rgba(48,4,6,.75)'; blob(x, .56, .12, 18); x.fill(); }), vertexColors: false, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -20 }), { key: 'hole' }); const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), stain); o.renderOrder = 5; return o; }

export class Impacts {
  constructor(scene) {
    this.scene = scene; this.sets = {}; this.bits = []; this.dust = []; const M = this.M = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new V3(); this.s = new V3();
    const s = this.sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 150); s.frustumCulled = false; s.visible = false; scene.add(s); s.setColorAt(0, col('#fff'));
    const soft = draw(64, x => { x.fillStyle = radial(x, 0, 1, 'rgba(255,255,255,.8)', 'rgba(255,255,255,.35)', 'rgba(255,255,255,0)'); x.fillRect(-1, -1, 2, 2); });
    this.puffs = [...Array(26)].map(() => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, depthWrite: false })); o.visible = false; scene.add(o); return o; });
  }
  ready() { for (const k in PICT) this.set(k); }      // every kind of hole, before the first shot
  set(k) {
    if (this.sets[k]) return this.sets[k]; const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), patch(lam({ map: draw(k === 'glass' ? 512 : 256, PICT[k]), vertexColors: false, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -20 }), { key: 'hole' }), MAX);
    m.count = 0; m.frustumCulled = false; m.renderOrder = 6; this.scene.add(m); return this.sets[k] = { m, a: [], i: 0 };
  }
  // k: what was hit, p and n in the world, host: { o } an object or { m, i } one car of the traffic, so that the hole travels with it
  hole(k, p, n, host = null) {
    const s = this.set(k), z = SIZE[k] * R(.82, 1.2) * (k === 'glass' && !host ? 1.5 : 1), w = new THREE.Matrix4().compose(this.v.copy(p).addScaledVector(n, host ? .006 : .015), this.q.setFromUnitVectors(Z, n).multiply(new THREE.Quaternion().setFromAxisAngle(Z, k === 'glass' || k === 'metal' ? R(0, 6.3) : R(-.3, .3))), this.s.set(z, z, z));
    const i = s.i++ % MAX; if (host) w.premultiply(this.world(host, this.M).clone().invert()); s.a[i] = { host, w }; s.m.count = s.a.length; if (!host) s.m.setMatrixAt(i, w); s.m.instanceMatrix.needsUpdate = true; this.follow();
  }
  world(h, out) { if (h.o) { h.o.updateWorldMatrix(true, false); return out.copy(h.o.matrixWorld); } h.m.getMatrixAt(h.i, out); return out; }
  follow() { for (const k in this.sets) { const s = this.sets[k]; let any = false; s.a.forEach((d, i) => { if (!d.host) return; any = true; if (d.host.o && !d.host.o.visible) this.M.makeScale(0, 0, 0); else this.world(d.host, this.M).multiply(d.w); s.m.setMatrixAt(i, this.M); }); if (any) s.m.instanceMatrix.needsUpdate = true; } }
  bit(b) { if (this.bits.length > 148) this.bits.shift(); this.bits.push(b); }
  burst(k, p, n, d) {                                                         // d: way of the bullet
    const out = d.clone().addScaledVector(n, -2 * d.dot(n)), at = (s, w) => n.clone().multiplyScalar(R(.4, 1) * s).addScaledVector(out, R(.1, .7) * s).add(new V3(R(-w, w), R(-w, w), R(-w, w))), puff = (c, size, life, v, a) => { const o = this.puffs.find(o => !o.visible); if (!o) return; o.visible = true; o.position.copy(p).addScaledVector(n, .06); o.material.color.set(c).multiplyScalar(1 - .75 * U.uNight.value); o.material.rotation = R(0, 6); this.dust.push({ o, t: 0, life, size, a, v: n.clone().multiplyScalar(v).add(new V3(R(-.2, .2), R(.05, .35), R(-.2, .2))) }); };
    if (k === 'flesh') { for (let i = 0; i < 9; i++) this.bit({ p: p.clone(), v: d.clone().multiplyScalar(R(.5, 2.4)).add(new V3(R(-.7, .7), R(-.1, 1), R(-.7, .7))), t: R(.25, .55), g: 9.8, w: R(.006, .016), l: 0, c: col('#6d0f12'), spin: 5 }); puff('#7a2224', .22, .3, .3, .35); }
    else if (k === 'metal') { for (let i = 0; i < 18; i++) this.bit({ p: p.clone(), v: at(6, 2.6), t: R(.12, .45), g: 9, w: .007, l: .022, hot: 1 }); puff('#b8b8b8', .22, .35, .5, .35); }
    else if (k === 'glass') { for (let i = 0; i < 20; i++) this.bit({ p: p.clone(), v: at(2.2, 1.3), t: R(.5, 1), g: 9.8, w: R(.006, .02), l: 0, c: col(i % 3 ? '#dcecef' : '#8fb0b8'), spin: R(4, 20) }); puff('#e8f2f4', .3, .5, .6, .4); }
    else { const c = { brick: ['#a3573c', '#7d3f2c', '#cf9b82'], stone: ['#cfc8ba', '#a39c8f', '#e8e3d8'], tar: ['#3a3a3a', '#5b5a57', '#8a8883'] }[k] || ['#aaa']; for (let i = 0; i < 14; i++) this.bit({ p: p.clone(), v: at(3, 1.5), t: R(.4, .9), g: 9.8, w: R(.008, .028), l: 0, c: col(c[i % 3]), spin: R(3, 14) }); for (let i = 0; i < 3; i++) puff(k === 'brick' ? '#c39a86' : k === 'tar' ? '#8d8b86' : '#d8d1c4', R(.35, .7), R(.7, 1.2), R(.5, 1.4), .6); if (k !== 'brick') for (let i = 0; i < 4; i++) this.bit({ p: p.clone(), v: at(5, 2), t: R(.08, .2), g: 9, w: .006, l: .02, hot: 1 }); }
  }
  blast(p) {
    const up = new V3(0, 1, 0); for (let i = 0; i < 60; i++) this.bit({ p: p.clone(), v: new V3(R(-9, 9), R(2, 13), R(-9, 9)), t: R(.4, 1.3), g: 9.8, w: R(.02, .07), l: .02, hot: i % 3 ? 1 : 0, c: col('#3a3632'), spin: 8 });
    for (let i = 0; i < 14; i++) { const o = this.puffs.find(o => !o.visible); if (!o) break; const fire = i < 6; o.visible = true; o.position.copy(p).add(new V3(R(-1, 1), R(0, 1.4), R(-1, 1))); o.material.color.set(fire ? '#ffb347' : '#4a4642').multiplyScalar(fire ? 2 : 1 - .6 * U.uNight.value); o.material.rotation = R(0, 6); this.dust.push({ o, t: 0, life: fire ? R(.35, .6) : R(1.6, 2.6), size: fire ? R(3.5, 6) : R(4, 7), a: .9, v: up.clone().multiplyScalar(R(1, 3)).add(new V3(R(-1, 1), 0, R(-1, 1))) }); }
  }
  update(dt) {
    this.follow(); const s = this.sparks, M = this.M; this.bits = this.bits.filter(b => (b.t -= dt) > 0);
    this.bits.forEach((b, i) => { b.v.y -= b.g * dt; b.p.addScaledVector(b.v, dt); if (b.hot) { const l = b.v.length() || 1; this.q.setFromUnitVectors(Z, this.v.copy(b.v).divideScalar(l)); this.s.set(b.w, b.w, l * b.l); s.setColorAt(i, HOT[b.t > .22 ? 0 : b.t > .1 ? 1 : 2]); } else { this.q.setFromEuler(EU.set(b.t * b.spin, b.t * b.spin * .7, i)); this.s.set(b.w, b.w * .7, b.w * .5); s.setColorAt(i, b.c); } s.setMatrixAt(i, M.compose(b.p, this.q, this.s)); });
    s.count = this.bits.length; if (s.visible = s.count > 0) { s.instanceMatrix.needsUpdate = true; s.instanceColor.needsUpdate = true; }
    this.dust = this.dust.filter(d => { d.t += dt; const u = d.t / d.life; if (u >= 1) { d.o.visible = false; return false; } d.v.multiplyScalar(1 - 2.5 * dt); d.o.position.addScaledVector(d.v, dt); d.o.scale.setScalar(d.size * (.35 + .65 * sqrt(u))); d.o.material.opacity = d.a * (1 - u) * min(1, u * 12); return true; });
  }
}
const HOT = ['#fff6d8', '#ffc65a', '#ff7a22'].map(c => col(c).multiplyScalar(2.2)), EU = new THREE.Euler();
