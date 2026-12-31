// The same thing many times over (traffic, the arbour, scooters): only the copies that can be seen are drawn, and from far away
// with fewer triangles. Nothing disappears and nothing changes up close: a copy is swapped only where the difference is about a pixel.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const { hypot, max, min, round, tan, sqrt } = Math, CELLS = [.05, .12, .3];      // metres a point may move by, at most, in each far shape; how many pixels that may cover on screen
export const FINE = 1.2;

// points closer than `cell` become one. Piece by piece: a thin one (mirror, tube, lamp) that would fold flat is kept as it is
export function simpler(g, cell) {
  const names = Object.keys(g.attributes), A = g.attributes, P = A.position, ix = g.index, n = ix ? ix.count : P.count, at = i => ix ? ix.getX(i) : i;
  const val = (a, i, k) => a.getComponent(i, k), same = new Map(), id = new Int32Array(n), up = []; const root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < n; i++) { const v = at(i), k = `${round(P.getX(v) * 5e3)},${round(P.getY(v) * 5e3)},${round(P.getZ(v) * 5e3)}`; let q = same.get(k); if (q === undefined) { same.set(k, q = up.length); up.push(q); } id[i] = q; }
  for (let i = 0; i < n; i += 3) { const a = root(id[i]); up[root(id[i + 1])] = a; up[root(id[i + 2])] = a; }
  const parts = new Map(); for (let i = 0; i < n; i += 3) { const r = root(id[i]); (parts.get(r) || parts.set(r, []).get(r)).push(i); }
  const out = Object.fromEntries(names.map(k => [k, []])), index = []; let count = 0;
  const area = (a, b, c) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = c[0] - a[0], v = c[1] - a[1], w = c[2] - a[2]; return hypot(y * w - z * v, z * u - x * w, x * v - y * u) / 2; }, pos = v => [P.getX(v), P.getY(v), P.getZ(v)];
  const emit = (vs, put) => { for (const v of vs) index.push(put(v)); };
  for (const T of parts.values()) {
    let whole = 0; for (const t of T) whole += area(pos(at(t)), pos(at(t + 1)), pos(at(t + 2))); let done = false;
    for (let c = cell; c > cell / 7 && T.length > 12 && !done; c /= 2) {
      const cells = new Map(), where = v => { const k = `${round(P.getX(v) / c)},${round(P.getY(v) / c)},${round(P.getZ(v) / c)}`; let q = cells.get(k); if (!q) cells.set(k, q = { k, s: [0, 0, 0], n: 0 }); return q; }, seen = new Set();
      for (const t of T) for (let j = 0; j < 3; j++) { const v = at(t + j); if (seen.has(v)) continue; seen.add(v); const q = where(v); q.s[0] += P.getX(v); q.s[1] += P.getY(v); q.s[2] += P.getZ(v); q.n++; }
      const mid = q => q.p ??= q.s.map(s => s / q.n), keep = [], had = new Set(); let left = 0;
      for (const t of T) { const v = [at(t), at(t + 1), at(t + 2)], q = v.map(where); if (q[0] === q[1] || q[1] === q[2] || q[0] === q[2]) continue; const k = q.map(o => o.k).sort().join('|') + (A.normal ? round(A.normal.getX(v[0])) + ',' + round(A.normal.getY(v[0])) + ',' + round(A.normal.getZ(v[0])) : ''); if (had.has(k)) continue; had.add(k); left += area(...q.map(mid)); keep.push([v, q]); }
      if (left < whole * .8 || keep.length > T.length * .75) continue; done = true;
      const made = new Map(); for (const [v, q] of keep) emit([0, 1, 2], j => { const i = v[j], N = A.normal, k = q[j].k + (N ? `/${round(N.getX(i) * 2)},${round(N.getY(i) * 2)},${round(N.getZ(i) * 2)}` : '') + names.map(m => m === 'position' || m === 'normal' ? '' : Array.from({ length: A[m].itemSize }, (_, e) => round(val(A[m], i, e) * 200)).join()).join('/'); let o = made.get(k); if (o === undefined) { made.set(k, o = count++); for (const m of names) if (m === 'position') out[m].push(...mid(q[j])); else for (let e = 0; e < A[m].itemSize; e++) out[m].push(val(A[m], i, e)); } return o; });
    }
    if (!done) { const made = new Map(); for (const t of T) emit([t, t + 1, t + 2], i => { const v = at(i); let k = ''; for (const m of names) for (let e = 0; e < A[m].itemSize; e++) k += round(val(A[m], v, e) * 2e3) + ','; let o = made.get(k); if (o === undefined) { made.set(k, o = count++); for (const m of names) for (let e = 0; e < A[m].itemSize; e++) out[m].push(val(A[m], v, e)); } return o; }); }
  }
  const q = new THREE.BufferGeometry(); for (const m of names) q.setAttribute(m, new THREE.Float32BufferAttribute(out[m], A[m].itemSize)); q.setIndex(index); return q;
}

// unit: what one unit of this shape is worth in metres once placed (a tree is modelled 1 m tall)
const shapes = new WeakMap(), farShapes = (g, unit = 1) => { let L = shapes.get(g); if (!L) { const n = (g.index?.count ?? g.attributes.position.count) / 3; let last = n; L = []; for (const c of CELLS) { const q = simpler(g, c / unit), t = q.index.count / 3; if (t < last * .8) { L.push([c / unit, q]); last = t; } } shapes.set(g, L); } return L; };
export class Many {
  // lands: squares of ground { near: [meshes], far: mesh, box, err: metres between the two }
  constructor(scene, sun, lands = [], details = null) {
    this.fine = FINE; this.lands = lands; this.details = details; this.reach = 1; this.L = []; this.scene = scene; this.sun = sun; this.F = new THREE.Frustum(); this.S = new THREE.Frustum(); this.V = new THREE.Matrix4(); this.C = new THREE.Vector3(); this.B = new THREE.Sphere();
    scene.onBeforeRender = (r, s, cam) => { if (cam.layers.mask & 1) this.sort(r, cam); };      // for whichever camera is about to look
  }
  // o.userData: far, shapes made by hand [[metres, geometry]]; unit, see above; max, not drawn beyond that many metres (times this.reach)
  // o keeps its matrices and stays the one everybody moves; what is drawn are copies of it, one mesh for each shape
  add(o) {
    const g = o.geometry; if (o.parent !== this.scene || Array.isArray(o.material) || Object.values(g.attributes).some(a => a.isInstancedBufferAttribute)) return false; if (!g.boundingSphere) g.computeBoundingSphere();
    const make = (geo, cell) => { const m = new THREE.InstancedMesh(geo, o.material, o.instanceMatrix.count); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (o.instanceColor) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(o.instanceColor.array.length), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); } m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.customDepthMaterial = o.customDepthMaterial; m.frustumCulled = false; m.matrixAutoUpdate = false; m.count = 0; m.dark = 0; m.userData.from = o; m.cell = cell; let all = 0; m.onBeforeShadow = () => { all = m.count; m.count = min(all, m.dark); }; m.onAfterShadow = () => { m.count = all; }; m.raycast = () => { }; this.scene.add(m); return m; };
    this.L.push({ o, k: o.layers.mask, D: [make(g, 0), ...(o.userData.far ?? (g.attributes.uv ? [] : farShapes(g, o.userData.unit))).map(([c, q]) => make(q, c))] }); o.layers.disableAll(); return true;
  }
  sort(r, cam) {
    const { F, S, B, C } = this, t = r.getRenderTarget(), high = t ? t.height : r.domElement.height; this.details?.look(cam, high); this.grass?.look(cam);
    const px = cam.isPerspectiveCamera ? 2 * tan(cam.fov * Math.PI / 360) / cam.zoom / high : 0, shade = r.shadowMap.enabled && r.shadowMap.needsUpdate && this.sun.castShadow; this.squares?.look(cam.getWorldPosition(this.C), px);
    F.setFromProjectionMatrix(this.V.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); C.setFromMatrixPosition(cam.matrixWorld); if (shade) { this.shadows?.plan(); this.sun.shadow.updateMatrices(this.sun); S.copy(this.sun.shadow.getFrustum()); }
    for (const q of this.lands) { const far = q.box.distanceToPoint(C) * px * FINE >= q.err || q.away > 0;      // away: carres.js is bringing it back
      if (q.far.visible !== far) { q.far.visible = far; for (const m of q.near) m.visible = !far; } }
    for (const { o, D } of this.L) {
      for (const m of D) m.count = 0; if (!o.visible) { for (const m of D) m.visible = false; continue; } const a = o.instanceMatrix.array, c = o.instanceColor?.array, s = o.geometry.boundingSphere, top = (o.userData.max ?? 1e9) * this.reach, x = s.center.x, y = s.center.y, z = s.center.z;
      // the copies that throw a shadow come first: the shadows are drawn with those only
      const cast = shade && (!this.shadows || this.shadows.wants(D[0]));      // standing still, its shadow is kept (ombres.js)
      for (let turn = cast ? 0 : 1; turn < 2; turn++) { for (let i = 0, e = 0; i < o.count; i++, e += 16) {
        const k = sqrt(max(a[e] * a[e] + a[e + 1] * a[e + 1] + a[e + 2] * a[e + 2], a[e + 4] * a[e + 4] + a[e + 5] * a[e + 5] + a[e + 6] * a[e + 6], a[e + 8] * a[e + 8] + a[e + 9] * a[e + 9] + a[e + 10] * a[e + 10])); if (!k) continue;
        B.center.set(a[e] * x + a[e + 4] * y + a[e + 8] * z + a[e + 12], a[e + 1] * x + a[e + 5] * y + a[e + 9] * z + a[e + 13], a[e + 2] * x + a[e + 6] * y + a[e + 10] * z + a[e + 14]); B.radius = s.radius * k; const dark = cast && S.intersectsSphere(B); if (turn ? dark || !F.intersectsSphere(B) : !dark) continue;
        if (hypot(B.center.x - C.x, B.center.z - C.z) > top) continue; const near = max(0, B.center.distanceTo(C) - B.radius) * px * FINE; let m = D[0]; for (let j = 1; j < D.length && D[j].cell * k <= near; j++) m = D[j];
        const w = m.count * 16, M = m.instanceMatrix.array; for (let q = 0; q < 16; q++) M[w + q] = a[e + q]; if (c) { const N = m.instanceColor.array, u = m.count * 3; N[u] = c[i * 3]; N[u + 1] = c[i * 3 + 1]; N[u + 2] = c[i * 3 + 2]; } m.count++;
      } if (!turn) for (const m of D) m.dark = m.count; }
      for (const m of D) { m.visible = m.count > 0; if (!m.count) continue; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.count * 16); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) { m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, m.count * 3); m.instanceColor.needsUpdate = true; } }
    }
  }
}
