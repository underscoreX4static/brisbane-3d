// What makes a street feel lived in: furniture with real shapes, cars parked along the kerb, people waiting, talking and sitting.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { onMap, col, hash, Geo, PAVE, groundY, CAR, leaves } from './kit.js';
import { Crowd } from './people.js';
const { sin, cos, PI, hypot, atan2, floor, min } = Math;
const DK = '#33393c', STEEL = '#9aa1a5', TIMBER = '#9a7350';

const pipe = (g, a, b, r, c, r2 = r, n = 8) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), q = new THREE.CylinderGeometry(r2, r, A.distanceTo(B), n); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); q.translate(...A.add(B).multiplyScalar(.5).toArray()); return g.add(q, col(c)); };
const bent = (g, P, r, c, n = 14, k = 7) => g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p))), n, r, k), col(c));
const drum = (g, r0, r1, h, y, c, n = 16, x = 0, z = 0) => g.add(new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y, z), col(c));

/* every piece looks towards +z, the road */
export const FURNITURE = {
  bench() { const g = new Geo(); for (let i = 0; i < 4; i++) g.box(0, .455 - .006 * Math.abs(i - 1.5), -.17 + i * .115, 1.75, .035, .095, col(TIMBER)); for (let i = 0; i < 3; i++) g.add(new THREE.BoxGeometry(1.75, .095, .032).rotateX(-.22).translate(0, .60 + i * .115, -.255 - i * .026), col(TIMBER)); for (const x of [-.68, .68]) { bent(g, [[x, .02, .20], [x, .40, .16], [x, .43, -.16], [x, .86, -.32]], .021, DK); bent(g, [[x, .43, -.10], [x, .22, -.18], [x, .02, -.30]], .021, DK); bent(g, [[x, .43, .14], [x, .64, .16], [x, .66, -.05], [x, .62, -.25]], .016, DK); } return g; },
  lamp() { const g = new Geo(); drum(g, .16, .14, .5, .25, DK); pipe(g, [0, .4, 0], [0, 7.2, 0], .085, DK, .055, 10); bent(g, [[0, 7.1, 0], [0, 7.7, .25], [0, 7.95, .9], [0, 8.0, 1.7]], .042, DK); g.box(0, 8.0, 1.95, .26, .07, .62, col(DK)); g.box(0, 7.955, 1.97, .19, .03, .48, col('#fff0b0')); return g; },
  signal() {
    const g = new Geo(); drum(g, .11, .09, .12, .06, DK); pipe(g, [0, 0, 0], [0, 3.75, 0], .057, '#4a5155', .052, 10);
    const head = (x, y, z, ry) => { const q = new Geo(); q.box(0, 0, -.02, .50, 1.18, .025, col('#0f1112')); q.box(0, 0, .07, .30, .98, .17, col('#17191a')); [['#3d0f0b', .31], ['#57410f', 0], ['#0d3b28', -.31]].forEach(([c, dy]) => { q.add(new THREE.CircleGeometry(.105, 18).translate(0, dy, .157), col(c)); q.add(new THREE.CylinderGeometry(.122, .122, .17, 16, 1, true, PI / 2, PI).rotateX(PI / 2).rotateZ(PI / 2).translate(0, dy, .23), col('#101112')); }); const G = q.build().rotateY(ry).translate(x, y, z), c = G.attributes.color.array, p = G.attributes.position.array, n = G.attributes.normal.array; for (let i = 0; i < p.length; i += 3) g.v([p[i], p[i + 1], p[i + 2]], [n[i], n[i + 1], n[i + 2]], new THREE.Color(c[i], c[i + 1], c[i + 2])); };
    head(0, 3.05, .09, 0); head(.12, 3.05, 0, PI / 2); g.box(-.17, 2.45, .02, .24, .46, .16, col('#17191a')); g.box(-.17, 2.55, .105, .15, .15, .01, col('#e23a28')); g.box(0, 1.08, .085, .11, .24, .06, col('#d9b52c')); drum(g, .022, .022, .02, 1.06, '#d8d9d8', 12, 0, .125); return g;
  },
  bus() {
    const g = new Geo(), fr = '#5b6468'; for (const x of [-1.75, 0, 1.75]) { pipe(g, [x, 0, -.72], [x, 2.42, -.72], .04, fr); bent(g, [[x, 2.35, -.72], [x, 2.52, -.4], [x, 2.56, .2], [x, 2.52, .72]], .032, fr); } g.add(new THREE.BoxGeometry(3.9, .035, 1.6).rotateX(.03).translate(0, 2.60, 0), col('#c9d2d3')); g.box(0, 2.585, .80, 3.9, .13, .04, col('#e0b32c'));
    for (const x of [-.875, .875]) g.box(x, 1.35, -.72, 1.66, 1.75, .02, col('#7e979c')); g.box(-1.75, 1.35, -.2, .02, 1.75, .85, col('#7e979c')); g.box(1.75, 1.28, -.12, .13, 1.95, 1.12, col('#22282b')); g.box(1.68, 1.30, -.12, .012, 1.70, .92, col('#cfd8d4')); g.box(1.675, 1.62, -.12, .012, .62, .80, col('#b4573a')); g.box(1.675, .92, -.12, .012, .38, .70, col('#4f7280'));
    for (let i = 0; i < 3; i++) g.box(-.45, .475, -.55 + i * .13, 2.1, .035, .11, col(TIMBER)); for (const x of [-1.3, .4]) pipe(g, [x, 0, -.42], [x, .46, -.42], .032, fr); return g;
  },
  bin() { const g = new Geo(); drum(g, .27, .29, .82, .45, '#4d5a55', 20); drum(g, .285, .285, .05, .06, DK, 20); drum(g, .30, .30, .05, .87, STEEL, 20); g.add(new THREE.CylinderGeometry(.29, .29, .30, 20, 1, true, PI * .72, PI * 1.56).translate(0, 1.04, 0), col('#33403c')); g.add(new THREE.CylinderGeometry(.29, .29, .30, 20, 1, true, PI * .72, PI * 1.56).scale(-.97, 1, .97).translate(0, 1.04, 0), col('#141a18')); g.add(new THREE.SphereGeometry(.30, 20, 6, 0, PI * 2, 0, PI / 2).scale(1, .35, 1).translate(0, 1.19, 0), col('#33403c')); return g; },
  post() { const g = new Geo(), r = '#c5281f'; g.box(0, .06, 0, .40, .12, .36, col(DK)); g.box(0, .70, 0, .52, 1.16, .46, col(r)); g.add(new THREE.CylinderGeometry(.26, .26, .46, 18, 1, false, 0, PI).rotateZ(PI / 2).rotateY(PI / 2).translate(0, 1.27, 0), col(r)); g.box(0, 1.20, .235, .36, .045, .02, col('#1a0f0e')); g.box(0, .95, .234, .24, .20, .01, col('#eceae2')); g.box(0, .45, .234, .52, .10, .006, col('#efeee8')); return g; },
  bollard() { const g = new Geo(); drum(g, .068, .068, .92, .46, STEEL, 14); g.add(new THREE.SphereGeometry(.068, 14, 6, 0, PI * 2, 0, PI / 2).scale(1, .5, 1).translate(0, .92, 0), col(STEEL)); drum(g, .070, .070, .07, .78, '#d9b52c', 14); return g; },
  bike() { const g = new Geo(); bent(g, [[-.36, 0, 0], [-.36, .62, 0], [-.22, .82, 0], [.22, .82, 0], [.36, .62, 0], [.36, 0, 0]], .025, STEEL, 24); return g; },
  art() { return new Geo().box(0, .25, 0, 1.3, .5, 1.3, col('#9c968a')).add(new THREE.TorusKnotGeometry(.5, .13, 90, 12).translate(0, 1.42, 0), col('#a9713a')); },
};
const plate = () => { const g = new Geo(); g.add(new THREE.CylinderGeometry(.33, .33, .012, 22).translate(0, .006, 0), col('#4a4846')); g.add(new THREE.RingGeometry(.33, .40, 22).rotateX(-PI / 2).translate(0, .008, 0), col('#8a867d')); for (let i = -2; i < 3; i++) g.box(0, .014, i * .11, .46, .005, .035, col('#3a3837')); return g; };
const grate = () => { const g = new Geo(); g.box(0, .006, 0, .95, .012, .42, col('#2a2a2a')); for (let i = 0; i < 9; i++) g.box(-.42 + i * .105, .016, 0, .035, .012, .40, col('#77746e')); return g; };
const sign = () => { const g = new Geo(); pipe(g, [0, 0, 0], [0, 2.55, 0], .028, STEEL); g.box(0, 2.30, .034, .24, .36, .008, col('#eeeeea')); g.box(0, 2.38, .040, .15, .13, .004, col('#1d7a46')); g.box(0, 2.22, .040, .17, .025, .004, col('#1d7a46')); g.box(0, 2.17, .040, .13, .02, .004, col('#1d7a46')); return g; };
const pot = () => { const g = new Geo(); g.add(new THREE.CylinderGeometry(.42, .33, .62, 4, 1).rotateY(PI / 4).translate(0, .31, 0), col('#6b6964')); g.add(new THREE.CylinderGeometry(.37, .37, .02, 4, 1).rotateY(PI / 4).translate(0, .625, 0), col('#3a2f25')); return g; };
function shrub() { const f = new Geo({ uv: 2 }), P = new THREE.Vector3(), E = new THREE.Euler(), uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (let i = 0; i < 11; i++) { const y = 1 - 1.7 * (i + .5) / 11, a = i * 2.4, q = Math.sqrt(1 - y * y), N = [q * cos(a), y + .3, q * sin(a)], C = [N[0] * .24, .88 + y * .22, N[2] * .24], s = .26, v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, t]) => { P.set(p * s, t * s, 0).applyEuler(E.set(hash(i) * 6.3, hash(i * 3) * 6.3, hash(i * 7) * 6.3)); return [C[0] + P.x, C[1] + P.y, C[2] + P.z]; }), c = col(['#5f7d3f', '#4c6a37', '#76934b'][i % 3]).multiplyScalar(.75 + .3 * (y * .5 + .5)); for (const j of [0, 1, 2, 0, 2, 3]) f.v(v[j], N, c, { uv: uv[j] }); } return f; }

// many copies of one thing, of which only those near and in front of the camera are sent to the graphics card
const all = [];
export class Near {
  constructor(scene, geo, mat, max, dist, cast = true) { const m = this.m = new THREE.InstancedMesh(geo, mat, max); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); this.max = max; this.dist = dist; this.L = []; all.push(this); }
  add(x, z, y, a, color) { this.L.push({ x, z, c: color, M: new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z) }); return this.L.at(-1); }
  update(c, fx, fz, sky) { const V = [], D = sky ? this.dist * 1.6 : this.dist; for (const p of this.L) { const dx = p.x - c.x, dz = p.z - c.z, d = dx * dx + dz * dz; if (d < D * D && (sky || d < 200 || dx * fx + dz * fz > .3 * Math.sqrt(d))) V.push(p), p.d = d; } if (V.length > this.max) V.sort((a, b) => a.d - b.d); const n = min(this.max, V.length), m = this.m; for (let i = 0; i < n; i++) { m.setMatrixAt(i, V[i].M); if (V[i].c) m.setColorAt(i, V[i].c); } m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
export function furnish(scene, list, mat, nearest) {
  for (const k in FURNITURE) { const L = list.filter(f => f.k === k); if (!L.length) continue; const N = new Near(scene, FURNITURE[k]().build(), mat, 40, k === 'signal' || k === 'lamp' || k === 'bus' ? 150 : 90); for (const f of L) { const [x, z] = f.p, w = nearest(x, z, 25, w => CAR.has(w.c)) || nearest(x, z, 25); f.a = w ? atan2(w.x - x, w.z - z) : 0; N.add(x, z, groundY(x, z) + PAVE, f.a); } }
}

const QUIET = .61;      // of the free places along the kerb (.22 to 1), only the upper half has a car
/* where things and people go, once the streets, the buildings and the shops stand */
export function liveIn(w) {
  const { scene, ways, along, nearest, solidAt, wet, deckAt, signs, stops, furniture, plain, carMat, carGeo, doors = [], peds, walls, small } = w, parked = [], still = peds.still;
  const onRoad = (x, z) => { const n = nearest(x, z, 9, o => CAR.has(o.c)); return n && n.d < n.w.w / 2 + .15; }, walk = (x, z) => !solidAt(x, z) && !onRoad(x, z) && !wet(x, z) && deckAt(x, z, groundY(x, z)) === null;
  const roads = ways.filter(o => o.t === 'r' && CAR.has(o.c) && o.len > 30 ), covers = [], drains = [], signsP = [], pots = [];
  for (const o of roads) {
    for (let s = 14 + 20 * hash(o.id); s < o.len - 10; s += 38 + 30 * hash(o.id + s)) { const p = along(o, s), k = (hash(o.id * 3 + s) - .5) * o.w * .5; covers.push([p.x - sin(p.a) * k, p.z + cos(p.a) * k, p.a]); }
    for (const e of [-1, 1]) for (let s = 11; s < o.len - 8; s += 46) { const p = along(o, s), k = e * (o.w / 2 - .26); drains.push([p.x - sin(p.a) * k, p.z + cos(p.a) * k, p.a]); }
    const wide = o.o ? o.w >= 10 : o.w >= 11.8; if (!wide) continue;                             // only where the lanes keep clear of the kerb
    for (const e of [-1, 1]) for (let s = 15, run = 0; s < o.len - 15; s += 6.1) {
      const p = along(o, s), k = e * (o.w / 2 - 1.08), x = p.x - sin(p.a) * k, z = p.z + cos(p.a) * k, id = o.id * 7.7 + s * e; run++; if (hypot(x, z) < 62 || !onMap(x, z, 40)) continue; { const q = nearest(x, z, 10, q => q !== o && CAR.has(q.c) && q.n === o.n); if (q && q.d < q.w.w / 2 - .2) continue; }      // where a street splits in two, never in the middle of the other half
      if (hash(floor(id / 40) + e) < .30 || hash(id) < .22 || nearest(x, z, 12, q => q !== o && CAR.has(q.c) && q.t === 'r' && q.n !== o.n) || stops.some(q => hypot(q.x - x, q.z - z) < 13) || doors.some(q => q[2] && hypot(q[0] - x, q[1] - z) < 11.5) || deckAt(x, z, groundY(x, z)) !== null || solidAt(x, z)) continue;
      const a = p.a + (e > 0 || o.o ? 0 : PI), j = (hash(id + 3) - .5) * .5, X = x + cos(p.a) * j, Z = z + sin(p.a) * j, h = PI / 2 - a, y = groundY(X, Z), ux = sin(h), uz = cos(h);
      if (hash(id) > QUIET) { const o = { x: X, z: Z, h, y, c: hash(id + 9), w: [] }; parked.push(o);
      const q = [[2.1, .85], [2.1, -.85], [-2.1, -.85], [-2.1, .85]].map(([f, r]) => [X + ux * f + uz * r, Z + uz * f - ux * r]); q.forEach((A, i) => { const B = q[(i + 1) % 4]; const W = { s: [...A, ...B], y: y + 1.35, g: y, car: 1 }; o.w.push(W); walls.add(A[0], A[1], B[0], B[1], W); }); }
      if (run % 6 === 1) { const D = e * (o.w / 2 + .45), sx = p.x - sin(p.a) * D, sz = p.z + cos(p.a) * D; if (walk(sx, sz)) signsP.push([sx, sz, e > 0 ? p.a + PI : p.a]); }
    }
  }
  // street lamps where the map has none, and every light of the streets: pools on the ground, glare in the air
  const pools = [], lights = [], poles = furniture.filter(f => f.k === 'lamp').map(f => [f.p[0], f.p[1], f.a]), made = [], WARM = [1, .74, .46], COOL = [.90, .95, 1];
  for (const o of ways) { if (o.t !== 'r' || !CAR.has(o.c) || o.len < 20 || o.n === 'Felix Street' || !onMap(o.p[0], o.p[1])) continue; let e = 1; for (let s = 9; s < o.len - 5; s += 19, e = -e) { const p = along(o, s), D = e * (o.w / 2 + .62), x = p.x - sin(p.a) * D, z = p.z + cos(p.a) * D; if (!walk(x, z) || doors.some(q => hypot(q[0] - x, q[1] - z) < (q[2] ? 5.5 : 3)) || poles.some(q => hypot(q[0] - x, q[1] - z) < 17)) continue; const a = atan2(p.x - x, p.z - z), P = [x, z, a]; poles.push(P); made.push(P); } }
  poles.forEach(([x, z, a], i) => { const c = i % 3 ? COOL : WARM, X = x + sin(a) * 1.95, Z = z + cos(a) * 1.95; pools.push([X, Z, 12.5, c[0] * 6.2, c[1] * 6.2, c[2] * 6.2]); lights.push([X, groundY(x, z) + PAVE + 7.9, Z, 1.5, ...c, .8]); });
  for (const f of furniture) if (f.k === 'signal') { const [x, z] = f.p, a = f.a; lights.push([x + sin(a) * .25, groundY(x, z) + PAVE + 3.36, z + cos(a) * .25, .7, 1, .10, .05, .8]); pools.push([x + sin(a) * 2, z + cos(a) * 2, 5, 1.6, .2, .1]); }
  const tint = new THREE.Color(); for (const p of signs.list) { if (!p.sign) continue; tint.set(p.bg && p.bg[0] === '#' ? p.bg : '#ffd9a0'); const m = Math.max(tint.r, tint.g, tint.b, .05); tint.multiplyScalar(1 / m); const w = m < .15 ? .85 : .45, r = tint.r + (1 - tint.r) * w, g = tint.g + (.84 - tint.g) * w, b = tint.b + (.62 - tint.b) * w; pools.push([p.x, p.z, 6.5, r * 3.6, g * 3.6, b * 3.6]); }
  if (w.front) for (let s = 2; s < 46; s += 5) { const [x, z] = w.front.at(s, 2); pools.push([x, z, 7, 3.4, 3.1, 2.7]); }
  { const L = new Near(scene, FURNITURE.lamp().build(), w.lampMat, 40, 170); for (const [x, z, a] of made) L.add(x, z, groundY(x, z) + PAVE, a); }
  const flat = (g, L, y, mat = plain, cast = false, D = 70) => { const N = new Near(scene, g.build(), mat, 40, D, cast); for (const [x, z, a] of L) N.add(x, z, groundY(x, z) + y, -a); };
  flat(plate(), covers, .012); flat(grate(), drains, .012); flat(sign(), signsP, PAVE, plain, true);
  // people: at the stops, on benches, in front of cafés and shops
  let id = 1000; const stand = (x, z, a, o = {}) => { if (still.length < 1500 && walk(x, z)) still.push({ x, z, y: groundY(x, z) + PAVE, a, t: hash(id), look: Crowd.look(id++), ...o }); };
  for (const s of stops) { const r = nearest(s.x, s.z, 25, o => CAR.has(o.c)); if (!r) continue; const dx = s.x - r.x, dz = s.z - r.z, l = hypot(dx, dz) || 1, D = r.w.w / 2 + 1.5, f = atan2(-dx, -dz), n = floor(hash(s.x) * 4.2); for (let i = 0; i < n; i++) { const t = 1.1 + i * (.9 + hash(s.z + i)), k = D + hash(s.x + i * 5) * .9; stand(r.x + dx / l * k - dz / l * t, r.z + dz / l * k + dx / l * t, f + (hash(i + s.x) - .5) * 1.3); } }
  for (const f of furniture) if (f.k === 'bench' && hash(f.p[0] * 3) < .55) { const [x, z] = f.p, a = f.a ?? 0; for (const e of hash(f.p[1]) < .4 ? [-.42, .40] : [hash(f.p[1] + 2) - .5]) still.push({ x: x + cos(a) * e + sin(a) * .02, z: z - sin(a) * e + cos(a) * .02, y: groundY(x, z) + PAVE, a, sit: 1, t: 0, look: Crowd.look(id++) }); }
  for (const p of signs.list) {
    if (!p.sign ) continue; const r = nearest(p.x, p.z, 24, o => CAR.has(o.c) || o.c === 'pedestrian'); if (!r) continue; const dx = r.x - p.x, dz = r.z - p.z, l = hypot(dx, dz) || 1, nx = dx / l, nz = dz / l, h = hash(p.x * 1.7 + p.z);
    if (/cafe|restaurant|bar|pub|fastfood|hotel/.test(p.c) && h < .34) { const a = h * 60, x = p.x + nx * .9, z = p.z + nz * .9, n = h < .1 ? 3 : 2; for (let i = 0; i < n; i++) { const b = a + i * 2 * PI / n; stand(x + cos(b) * .48, z + sin(b) * .48, atan2(-cos(b), -sin(b))); } }
    else if (h > .84) { const s = h > .92 ? 1 : -1; const x = p.x - nz * s * 1.7 + nx * .2, z = p.z + nx * s * 1.7 + nz * .2; if (walk(x, z) && !pots.some(q => hypot(q[0] - x, q[1] - z) < 5)) pots.push([x, z, h * 9]); }
    else if (h > .74) stand(p.x + nx * .5, p.z + nz * .5, atan2(-nx, -nz) + (h - .79) * 20);
  }
  flat(pot(), pots, PAVE, plain, true); flat(shrub(), pots, PAVE, leaves, true);
  const cc = ['#e8e8e4', '#e6e6e2', '#c4c9cc', '#8d9498', '#5b646b', '#23282c', '#1b1d20', '#7f1f1c', '#2f4f74', '#46543f'].map(col), Cs = carGeo.map(g => new Near(scene, g, carMat, small ? 9 : 13, small ? 110 : 150)), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1); for (const C of Cs) C.m.setColorAt(0, cc[0]);
  for (const p of parked) { const a = groundY(p.x + sin(p.h) * 1.3, p.z + cos(p.h) * 1.3), b = groundY(p.x - sin(p.h) * 1.3, p.z - cos(p.h) * 1.3); (p.it = Cs[floor(p.c * 97) % Cs.length].add(p.x, p.z, 0, 0, cc[floor(p.c * cc.length)])).M.compose(new THREE.Vector3(p.x, (a + b) / 2 + .02, p.z), Q.setFromEuler(E.set(-atan2(a - b, 2.6), p.h, 0, 'YXZ')), one); }
  // a race takes the parked cars off its streets; they come back once the player is far enough not to see it, unless something else stands there
  const clear = shut => { const mine = new Set(); for (const p of parked) if (!p.gone && !p.off && shut(p.x, p.z)) { p.off = true; p.it.x = 1e7; for (const W of p.w) mine.add(W); } if (mine.size) for (const L of walls.m.values()) for (let i = L.length - 1; i >= 0; i--) if (mine.has(L[i])) L.splice(i, 1); };
  const back = (x, z, taken) => { for (const p of parked) if (p.off && hypot(p.x - x, p.z - z) > 160 && !taken(p.x, p.z)) { p.off = false; p.it.x = p.x; for (const W of p.w) walls.add(...W.s, W); } };
  return { parked, still, pools, lights, clear, back, update(cam, sky) { const e = cam.matrixWorld.elements, l = hypot(e[8], e[10]) || 1; for (const n of all) n.update(cam.position, -e[8] / l, -e[10] / l, sky); } };
}
