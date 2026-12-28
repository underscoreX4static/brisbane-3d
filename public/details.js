// The small things of a building (rails, mouldings, window bars) are drawn only where they can be seen.
// Each shape is put in order once, biggest pieces first. From far away the graphics card stops before the small ones:
// nothing is copied, nothing is lost, and everything is back as soon as one comes closer or zooms in.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const { abs, hypot, max, min, round, tan, floor, sqrt, imul } = Math;

export const STEPS = [.04, .06, .09, .13, .2, .3, .45, .7, 1, 1.5];      // metres: how thin a piece may be, step by step
const SMALLEST = 600;      // triangles: a lighter shape is left alone
const WIDE = 170, SQUARE = 120, HEAVY = 5000;      // metres and triangles: a wide and heavy shape is cut into squares
const FULL = 3000;      // triangles in one square, about: more squares would cost more than they save
const THIN = 1.2;      // how many pixels a piece may be wide and still be left out
const WELD = 200;      // points closer than 1/200 m are the same point

// which points touch: for each point, the first point of its piece
function pieces(P, count) {
  let size = 1; while (size < count * 2) size *= 2;
  const table = new Int32Array(size).fill(-1), same = new Int32Array(count), up = new Int32Array(count);
  const root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const at = (i, k) => round(P[i * 3 + k] * WELD);
  for (let i = 0; i < count; i++) {
    const x = at(i, 0), y = at(i, 1), z = at(i, 2); up[i] = i;
    let h = (imul(x, 73856093) ^ imul(y, 19349663) ^ imul(z, 83492791)) & (size - 1);
    for (; ; h = (h + 1) & (size - 1)) {
      const j = table[h];
      if (j < 0) { table[h] = same[i] = i; break; }
      if (at(j, 0) === x && at(j, 1) === y && at(j, 2) === z) { same[i] = j; break; }
    }
  }
  for (let i = 0; i < count; i += 3) { const a = root(same[i]); up[root(same[i + 1])] = a; up[root(same[i + 2])] = a; }
  return i => root(same[i]);
}

// every piece: its triangles, where it stands, and how wide it looks (its second longest side: a long thin rail is thin)
export function measure(g) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, count = P.length / 3, of = pieces(P, count), found = new Map();
  for (let i = 0; i < count; i += 3) {
    const r = of(i); let q = found.get(r);
    if (!q) found.set(r, q = { t: [], c: 1, s: 0, turned: false, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] });
    q.t.push(i);
    if (!q.turned && abs(N[i * 3 + 1]) < .3) { const l = hypot(N[i * 3], N[i * 3 + 2]); q.c = N[i * 3] / l; q.s = N[i * 3 + 2] / l; q.turned = true; }
  }
  for (const q of found.values()) {
    for (const t of q.t) for (let i = t; i < t + 3; i++) {
      const x = P[i * 3], z = P[i * 3 + 2], v = [x * q.c + z * q.s, P[i * 3 + 1], z * q.c - x * q.s];
      for (let k = 0; k < 3; k++) { q.lo[k] = min(q.lo[k], v[k]); q.hi[k] = max(q.hi[k], v[k]); }
    }
    q.wide = q.hi.map((h, k) => h - q.lo[k]).sort((a, b) => b - a)[1];
    const u = (q.lo[0] + q.hi[0]) / 2, w = (q.lo[2] + q.hi[2]) / 2; q.x = u * q.c - w * q.s; q.z = u * q.s + w * q.c;
  }
  return [...found.values()];
}

// a shape made of these pieces, biggest first; steps[i]: how many points to draw to keep all that is at least STEPS[i] wide
function ordered(g, list) {
  const rank = q => { let k = STEPS.length; while (k && q.wide < STEPS[k - 1]) k--; return k; }, rows = Array.from({ length: STEPS.length + 1 }, () => []);
  for (const q of list) { const row = rows[rank(q)]; for (const t of q.t) row.push(t); }
  const steps = []; let n = 0; for (let k = STEPS.length; k >= 0; k--) { n += rows[k].length * 3; if (k) steps[k - 1] = n; }
  const out = new THREE.BufferGeometry();
  for (const name in g.attributes) {
    const a = g.attributes[name], w = a.itemSize * 3, src = a.array, dst = new src.constructor(n * a.itemSize); let to = 0;
    for (let k = STEPS.length; k >= 0; k--) for (const t of rows[k]) { const from = t * a.itemSize; for (let j = 0; j < w; j++) dst[to++] = src[from + j]; }
    out.setAttribute(name, new THREE.BufferAttribute(dst, a.itemSize, a.normalized));
  }
  out.computeBoundingSphere(); out.computeBoundingBox();
  return { out, steps, all: n };
}

export class Details {
  constructor(sun) { this.thin = THIN; this.L = []; this.seen = new WeakSet(); this.sun = sun; this.on = true; }
  // only what is built once and never moves
  fits(o) {
    const g = o.geometry, m = o.material;
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.matrixAutoUpdate || Array.isArray(m) || m.transparent || m.polygonOffset || m.isShaderMaterial) return false;
    if (this.seen.has(g) || g.index || g.groups.length || !g.attributes.normal || o.position.lengthSq() || !(g.attributes.position?.array instanceof Float32Array)) return false;
    return g.attributes.position.count >= SMALLEST * 3 && !Object.values(g.attributes).some(a => a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute);
  }
  // whole(o): this one stays in one piece
  take(scene, skip, whole) {
    const list = []; const see = o => { if (skip(o)) return; if (this.fits(o)) list.push(o); for (const c of o.children) see(c); }; see(scene);
    for (const o of list) if (!this.seen.has(o.geometry)) this.sortOut(o, whole(o));
  }
  sortOut(o, whole) {
    const g = o.geometry, all = measure(g); if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox, w = b.max.x - b.min.x, d = b.max.z - b.min.z, n = g.attributes.position.count / 3, cells = new Map(), side = max(SQUARE, sqrt(w * d * FULL / n));
    if (!whole && max(w, d) > WIDE && n > HEAVY) for (const q of all) { const k = floor(q.x / side) + ',' + floor(q.z / side); (cells.get(k) ?? cells.set(k, []).get(k)).push(q); }
    if (cells.size < 2) { this.put(o, ordered(g, all)); g.dispose(); return; }
    for (const list of cells.values()) {
      const m = new THREE.Mesh(undefined, o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.layers.mask = o.layers.mask;
      m.customDepthMaterial = o.customDepthMaterial; m.matrixAutoUpdate = false; m.name = o.name; this.put(m, ordered(g, list)); o.add(m);
    }
    g.dispose(); o.geometry = new THREE.BufferGeometry(); o.castShadow = false; o.layers.disableAll();
  }
  put(o, { out, steps, all }) {
    this.seen.add(out); o.geometry = out; const q = { g: out, box: out.boundingBox, steps, all, now: all }; this.L.push(q);
    // a shadow is drawn on a grid: what is thinner than one square of it leaves no clear shadow
    // and what stands outside of the lit square throws nothing into it
    o.onBeforeShadow = () => {
      if (!this.on) return; const s = this.sun.shadow;
      out.setDrawRange(0, s.getFrustum().intersectsBox(q.box) ? min(q.now, this.count(q, (s.camera.right - s.camera.left) / s.mapSize.x)) : 0);
    };
    o.onAfterShadow = () => out.setDrawRange(0, q.now);
  }
  count(q, thin) { let n = q.all; for (let k = 0; k < STEPS.length && STEPS[k] <= thin; k++) n = q.steps[k]; return n; }
  // before each picture: what is thinner than a pixel, for this camera, is left out
  look(cam, high) {
    const px = this.on && cam.isPerspectiveCamera ? 2 * tan(cam.fov * Math.PI / 360) / cam.zoom / high * THIN : 0, at = this.at ??= new THREE.Vector3(); at.setFromMatrixPosition(cam.matrixWorld);
    for (const q of this.L) { const n = min(q.have ?? q.all, px ? this.count(q, q.box.distanceToPoint(at) * px) : q.all); if (n !== q.now) q.g.setDrawRange(0, q.now = n); }
  }
}
