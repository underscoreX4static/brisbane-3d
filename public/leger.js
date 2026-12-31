// Memory. Safari on a phone closes a page that takes too much of it, so what the city is made of is packed once it is built,
// and the copies kept beside the graphics card are given back as soon as it has its own.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
export const freed = { any: false };          // something can no longer be sent again: if the graphics card is taken away, the page has to reload
const { round, max, min, hypot } = Math, gone = function () { const a = this.array; this.array = null; freed.any = true; give(a); };
// Big lists of points nobody reads any more: given back at once, not when the browser gets round to it (hundreds of MB waited there while the town was built). Browsers from 2024 on.
// `twice`: lists held by two shapes, never touched
const twice = new WeakSet(), held = new WeakMap(), give = a => { const b = a?.buffer; if (b?.transfer && a.byteLength === b.byteLength && b.byteLength > 65536 && !twice.has(b)) b.transfer(0); };
const holds = g => { for (const a of [...Object.values(g.attributes), g.index]) { const b = (a?.isInterleavedBufferAttribute ? a.data : a)?.array?.buffer; if (!b) continue; const o = held.get(b); if (o && o !== g) twice.add(b); else held.set(b, g); } };
export { gone };
// three numbers per point, in 4 or 8 bytes instead of 12
const pack = (src, T, k, norm) => { const n = src.length / 3, d = new T(n * 4); for (let i = 0, a = 0, b = 0; i < n; i++, a += 3, b += 4) { d[b] = round(src[a] * k); d[b + 1] = round(src[a + 1] * k); d[b + 2] = round(src[a + 2] * k); } return new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(d, 4), 3, 0, norm); };
const within = (a, lo, hi) => { for (let i = 0; i < a.length; i++) if (!(a[i] >= lo && a[i] <= hi)) return false; return true; };
const plainFloats = a => a && !a.isInterleavedBufferAttribute && a.array instanceof Float32Array && a.itemSize === 3 && a.usage === THREE.StaticDrawUsage;
// Two triangles side by side share corners, and every corner was worked out once for each of them. Here every different point is kept once, and the triangles
// say which ones they use (an index). To the last bit the same points, in the same order: the same picture, and details.js may still stop anywhere.
// Every device has it, computers too: 110 MB less on the graphics chip. ?points=0 in the address goes without
export const shared = { on: globalThis.__points ?? !/[?&]points=0/.test(globalThis.location?.search ?? ''), before: 0, after: 0, ms: 0 };
export function share(g) {
  if (g.index || g.groups.length || g.morphAttributes.position) return false;
  const t0 = performance.now(), n = g.attributes.position.count, rows = [];
  for (const name in g.attributes) {
    const a = g.attributes[name], array = a.isInterleavedBufferAttribute ? a.data.array : a.array, step = a.isInterleavedBufferAttribute ? a.data.stride : a.itemSize, words = step * array.BYTES_PER_ELEMENT / 4;
    if (words % 1 || array.byteOffset % 4 || array.length !== n * step) return false;
    rows.push({ name, a, array, step, words, bits: new Uint32Array(array.buffer, array.byteOffset, n * words) });
  }
  let size = 1024; while (size < n * 1.5) size *= 2;
  const table = new Int32Array(size).fill(-1), from = new Int32Array(n), index = new Uint32Array(n); let kept = 0;
  for (let i = 0; i < n; i++) {
    let h = 0; for (const { bits, words } of rows) for (let j = i * words, e = j + words; j < e; j++) { h = Math.imul(h ^ bits[j], 0x9E3779B1); h ^= h >>> 15; }
    for (h &= size - 1; ; h = (h + 1) & (size - 1)) {
      const k = table[h]; if (k < 0) { table[h] = kept; from[kept] = i; index[i] = kept++; break; }
      const o = from[k]; let same = true;
      for (const { bits, words } of rows) { for (let j = 0; j < words; j++) if (bits[o * words + j] !== bits[i * words + j]) { same = false; break; } if (!same) break; }
      if (same) { index[i] = k; break; }
    }
  }
  shared.before += n; if (kept > n * .8) { shared.after += n; shared.ms += performance.now() - t0; return false; }
  for (const { name, a, array, step } of rows) {
    const out = new array.constructor(kept * step); for (let i = 0; i < kept; i++) { const o = from[i] * step, q = i * step; for (let j = 0; j < step; j++) out[q + j] = array[o + j]; }
    g.setAttribute(name, a.isInterleavedBufferAttribute ? new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(out, step), a.itemSize, a.offset, a.normalized) : new THREE.BufferAttribute(out, a.itemSize, a.normalized)); give(array);
  }
  g.setIndex(new THREE.BufferAttribute(kept < 65536 ? new Uint16Array(index) : index, 1)); shared.after += kept; shared.ms += performance.now() - t0; return true;
}
// touched(o): bullets look for the surface of this one, its points stay readable. skip(o): leave it, and all it holds, alone
export function slim(scene, skip, touched) {
  const uses = new Map(), see = o => { if (skip(o)) return; if (o.isMesh && o.geometry) { const u = uses.get(o.geometry) ?? { fixed: true, keep: false }; if (o.isInstancedMesh || o.isSkinnedMesh || o.geometry.isInstancedBufferGeometry) u.fixed = false; if (touched(o)) u.keep = true; uses.set(o.geometry, u); } for (const c of o.children) see(c); }; see(scene);
  for (const g of uses.keys()) holds(g);
  for (const [g, u] of uses) {
    const A = g.attributes, n = A.position?.count ?? 0; if (!u.fixed || n < 600 || !plainFloats(A.position) || !plainFloats(A.normal) || !plainFloats(A.color) || g.morphAttributes.position) continue;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const old = [A.normal.array, A.color.array, A.aC?.array];
    if (within(A.normal.array, -1.001, 1.001)) g.setAttribute('normal', pack(A.normal.array, Int8Array, 126.9, true)); if (within(A.color.array, 0, 1)) g.setAttribute('color', pack(A.color.array, Uint16Array, 65535, true)); if (plainFloats(A.aC) && within(A.aC.array, -32000, 32000)) g.setAttribute('aC', pack(A.aC.array, Int16Array, 1, false));
    if (!u.keep) for (const [i, k] of ['normal', 'color', 'aC'].entries()) { const q = g.attributes[k]; if (q && old[i] && (q.isInterleavedBufferAttribute ? q.data : q).array !== old[i]) give(old[i]); }
    if (shared.on && !u.keep) share(g);
    if (u.keep || window.__garde) continue; for (const k in g.attributes) { const a = g.attributes[k]; (a.isInterleavedBufferAttribute ? a.data : a).onUpload(gone); } g.index?.onUpload(gone);
  }
}
// A picture drawn by `draw` when the graphics card asks for it, that is the first time it is seen, and given back right after: hundreds of signs held their canvas from the start
// (109 MB), most of them never looked at. Asked for again, it is drawn again. So `draw` must depend on nothing that changes, and draw the same each time.
// With a `draw` that takes nothing, somebody else writes on the canvas: that one is kept.
// `draw` holds everything the function around it had: in a big one that builds the town, write it outside (see `painted` in main.js)
export function lazy(w, h, draw, scale = 1, stays = false) {
  let c = null; const live = !draw.length, make = () => { c = document.createElement('canvas'); c.width = w * scale; c.height = h * scale; const x = c.getContext('2d'); if (scale !== 1) x.scale(c.width / w, c.height / h); draw(x, w, h); return c; };
  const t = new THREE.CanvasTexture(null); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.lazy = !live; t.stays = stays; if (lazy.log) lazy.log.push(make);
  const back = () => { if (c) c.width = c.height = 0; c = null; }; if (lazy.off) make();
  Object.defineProperty(t.source, 'data', { get: () => { if (!c) { make(); if (!live && !lazy.off) setTimeout(back, 0); } return c; }, set() {} });
  return t;
}
// a picture drawn once: the canvas is given back when the graphics card has it
export const once = t => { t.onUpdate = () => { const c = t.image; t.onUpdate = null; if (c?.getContext) { c.width = c.height = 0; freed.any = true; } }; return t; };
// a phone draws the signs a little smaller
const side = min(screen.width, screen.height), touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1 && /Mac|iPad|Android/.test(navigator.userAgent);
// phones and tablets: a tablet has the screen of a computer, but the memory of a phone
export const SMALL = side < 600 || touch && side < 1100;
export const FINE = !touch || !SMALL ? 1 : side < 600 ? .6 : .75;
// how sharp the picture may be: two million points at most on a phone or a tablet
export const sharpest = (w, h, max) => SMALL ? min(max, Math.sqrt(2e6 / (w * h))) : max;

/* ---------- places one leaves ----------
   Gives back to the graphics card what a room or a table holds there. Its shapes and pictures stay in memory, so they are sent again by themselves if one comes back.
   Left alone: what is under one of `keep`, the signs of the street's own places (`stays`: that many sent again in one go when one walks out would be a shock) (the player's body), what can no longer be sent (see slim and once), and pictures made by the card itself. */
const lost = g => { for (const k in g.attributes) { const a = g.attributes[k]; if (!(a.isInterleavedBufferAttribute ? a.data : a).array) return true; } return !!g.index && !g.index.array; };
// thousands of things stand still: their place is worked out again only when it has changed. three.js does it for each of them at every picture.
// Same result to the last digit. Held by another parent: worked out again too. `quiet` counts what was spared, for the test
export const quiet = { on: true, spared: 0 };
const place = THREE.Object3D.prototype.updateMatrix;
THREE.Object3D.prototype.updateMatrix = function () {
  const p = this.position, q = this.quaternion, s = this.scale, w = this._at;
  if (!w) this._at = new Float64Array(10);
  else if (quiet.on && this._by === this.parent && w[0] === p.x && w[1] === p.y && w[2] === p.z && w[3] === q.x && w[4] === q.y && w[5] === q.z && w[6] === q.w && w[7] === s.x && w[8] === s.y && w[9] === s.z) { quiet.spared++; return; }
  const a = this._at; a[0] = p.x; a[1] = p.y; a[2] = p.z; a[3] = q.x; a[4] = q.y; a[5] = q.z; a[6] = q.w; a[7] = s.x; a[8] = s.y; a[9] = s.z; this._by = this.parent;
  place.call(this);
};
// while the city is being built: what is finished goes to the graphics card at once, so that it is never held twice. One point is drawn, nobody sees it
export function settle(renderer, scene, skip, touched) {
  slim(scene, skip, touched);
  const out = new THREE.WebGLRenderTarget(1, 1), eye = new THREE.Camera(), all = new THREE.Scene(), plain = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), seen = new Set();
  const see = o => {
    if (skip(o) || !o.visible) return;
    const g = o.geometry;
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && g?.attributes.position?.count >= 600 && !seen.has(g)) {
      seen.add(g); const m = new THREE.Mesh(g, plain); m.frustumCulled = false; m.matrixAutoUpdate = false; all.add(m);
    }
    for (const c of o.children) see(c);
  };
  see(scene);
  const was = renderer.getRenderTarget(), shadows = renderer.shadowMap.needsUpdate;
  renderer.shadowMap.needsUpdate = false; renderer.setRenderTarget(out); renderer.render(all, eye);
  renderer.setRenderTarget(was); renderer.shadowMap.needsUpdate = shadows; out.dispose(); plain.dispose();
}
export function release(scene, ...keep) {
  const T = new Set(), G = new Set(), take = t => { if (t?.isTexture && !t.isRenderTargetTexture && (t.lazy ? !t.stays : !(t.image?.getContext && !t.image.width))) T.add(t); };
  const see = o => { if (keep.includes(o)) return; if (o.geometry && !lost(o.geometry)) G.add(o.geometry); if (o.isInstancedMesh || o.isBatchedMesh) o.dispose(); if (o.isLight && o.shadow?.map) { o.shadow.map.dispose(); o.shadow.map = null; o.shadow.mapPass?.dispose(); o.shadow.mapPass = null; } if (o.isSkinnedMesh) o.skeleton.dispose(); for (const m of [].concat(o.material ?? [])) { for (const k in m) take(m[k]); for (const k in m.uniforms ?? {}) take(m.uniforms[k].value); } for (const c of o.children) see(c); };
  see(scene); take(scene.background); for (const g of G) g.dispose(); for (const t of T) t.dispose();
}
