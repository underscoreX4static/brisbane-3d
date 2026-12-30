// What the tyres leave behind: dark marks on the road and smoke in the air.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const { sin, cos, max, min, abs, random, hypot } = Math, N = 700, SMOKE = 44, LIFE = 26;

function cloud() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 26; i++) { const a = random() * 6.3, r = random() * 26, R = 18 + random() * 20, X = 64 + cos(a) * r, Y = 64 + sin(a) * r, g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, 'rgba(255,255,255,.17)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } return new THREE.CanvasTexture(c); }

export class Tyres {
  constructor(scene, U) {
    this.U = U; const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(N * 12); this.c = new Float32Array(N * 16); this.age = new Float32Array(N).fill(1e9); this.a = new Float32Array(N * 2); const ix = []; for (let i = 0; i < N; i++) { const k = i * 4; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    g.setIndex(ix); this.P = new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage); this.C = new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.P); g.setAttribute('color', this.C);
    this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); this.m.frustumCulled = false; this.m.renderOrder = 1; scene.add(this.m); this.i = 0; this.last = {}; this.puffT = 0; this.live = 0;
    const map = cloud(); this.S = [...Array(SMOKE)].map(() => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, rotation: random() * 6.3 })); o.visible = false; o.renderOrder = 2; scene.add(o); return o; }); this.k = 0;
  }
  mark(w, x, y, z, dx, dz, half, a) {                                        // carries on from this wheel's last mark; (dx,dz) goes across the tyre
    const L = this.last[w], q = [x - dx * half, y, z - dz * half, x + dx * half, y, z + dz * half]; if (L && L.a + a > .02) { const d = hypot(x - L.x, z - L.z); if (d < .16) return; if (d < 3.5) { const i = this.i, o = i * 12; this.i = (i + 1) % N; this.p.set(L.q, o); this.p.set(q, o + 6); this.a[i * 2] = L.a; this.a[i * 2 + 1] = a; this.age[i] = 0; this.live = LIFE; this.P.needsUpdate = true; } } this.last[w] = { q, x, z, a };
  }
  puff(x, y, z, vx, vz, k) { const o = this.S[this.k = (this.k + 1) % SMOKE]; o.visible = true; o.position.set(x, y + .18, z); Object.assign(o.userData, { vx, vz, vy: .35 + random() * .5, t: 0, T: 1 + random() * .9 * (.6 + k), k: min(1, k), s: .45 + random() * .3 }); }
  update(dt, d, held) {                                                      // d: the car being driven, or null
    if (d) {
      const S = d.car.S, v = hypot(d.vx, d.vz), I = d.input, sx = cos(d.h), sz = -sin(d.h), fx = sin(d.h), fz = cos(d.h), air = (d.vy || 0) < -.5, lat = S.moto ? max(0, abs(d.lat || 0) - 1.3) / 3.5 : 0, wet = d.wet ? .35 : 1, lock = I.brake > .8 && d.v > 7 ? .55 : 0, spin = S.moto && I.gas > .85 && d.v > .3 && d.v < 6.5 && !I.hand ? .5 * (1 - d.v / 8) : 0, sf = S.moto ? 0 : max(d.slipF, d.spinF * .9), sr = S.moto ? 0 : max(d.slipR, d.spinR * .9), burn = held ? 1 : 0, hand = I.hand && v > 2.5 ? .75 : 0;
      const rear = air ? 0 : wet * min(1, max(lat, hand, spin, sr, lock * .8)), front = air ? 0 : wet * min(1, max(lat * .55, sf, lock)), W = S.moto ? [[0, S.rear, .075, rear], [0, S.front, .06, front]] : [[-1, S.rear, .115, rear], [1, S.rear, .115, rear], [-1, S.front, .10, front], [1, S.front, .10, front]];
      W.forEach(([s, q, half, a], i) => { const t = s * (S.hw - .16), x = d.x + sx * t + fx * q, z = d.z + sz * t + fz * q; if (a > .12) this.mark(i, x, d.y - (d.pitch ? -sin(d.pitch) * q : 0) + .018, z, sx, sz, half, a * .62); else this.last[i] = null; });
      const smoke = max(burn, min(1, max(lat - .15, hand * min(1, v / 9), lock * .5 * min(1, v / 16), spin * .7, sr, sf * .8))) * wet, nose = sf > max(sr, hand, burn, lat); this.puffT -= dt; if (smoke > .12 && this.puffT <= 0 && !air) { this.puffT = .055 - .02 * smoke; for (const s of S.moto ? [0] : [-1, 1]) { const t = s * (S.hw - .1); this.puff(d.x + sx * t + fx * (nose ? S.front : S.rear) + (random() - .5) * .3, d.y, d.z + sz * t + fz * (nose ? S.front : S.rear) + (random() - .5) * .3, d.vx * .22 - fx * burn * 1.4 + (random() - .5), d.vz * .22 - fz * burn * 1.4 + (random() - .5), smoke); } }
    } else this.last = {};
    if (this.live > 0) { this.live -= dt; for (let i = 0; i < N; i++) { if (this.age[i] > LIFE) continue; this.age[i] += dt; const f = max(0, min(1, (LIFE - this.age[i]) / 8)); for (let j = 0; j < 4; j++) { const o = i * 16 + j * 4; this.c[o] = this.c[o + 1] = this.c[o + 2] = .012; this.c[o + 3] = this.a[i * 2 + (j > 1 ? 1 : 0)] * f; } } this.C.needsUpdate = true; } this.m.visible = this.live > 0;
    const l = 1 - .80 * this.U.uNight.value; for (const o of this.S) { if (!o.visible) continue; const u = o.userData, t = (u.t += dt) / u.T; if (t >= 1) { o.visible = false; continue; } o.position.x += u.vx * dt; o.position.y += u.vy * dt; o.position.z += u.vz * dt; u.vx *= .97; u.vz *= .97; const s = u.s + t * (1.5 + 1.9 * u.k); o.scale.set(s, s, 1); o.material.rotation += dt * .35; o.material.opacity = .55 * u.k * min(1, t * 9) * (1 - t) ** 1.5; o.material.color.setScalar(.66 * l); }
  }
}
