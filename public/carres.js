// The city by squares, first step. What is too far to be seen leaves the memory of the graphics card, and comes back before one gets there.
// Two kinds of things only, so that the picture stays the same:
//   the detailed ground, which far away is already replaced by a simple one (lay() in main.js, `lands` in loin.js);
//   the small pieces of buildings, which far away are already not drawn (details.js: biggest pieces first, so the start of a shape is enough).
// While the city is built, their points are written once to the disk of the device (IndexedDB). Nothing is ever worked out again.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { gone } from './leger.js';
const { max } = Math, MB = 1e6;
const LIGHT = .1;          // MB: below this, a shape is not worth the trip
const EVERY = 12;          // pictures between two looks around
const SOON = .5, MARGIN = 90;      // what will be needed is prepared for half the distance, less 90 m

const asked = r => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
const open = async () => {
  const q = indexedDB.open('brisbane-carres', 1); q.onupgradeneeded = () => q.result.createObjectStore('formes');
  const db = await asked(q); await asked(db.transaction('formes', 'readwrite').objectStore('formes').clear()); return db;
};

export class Squares {
  // off by default since 29 December: a device started again and again while loading. window.__carres = true turns it on, for the tests
  constructor(renderer, on = false) {
    this.renderer = renderer; this.on = on && !!globalThis.indexedDB; this.T = new Map(); this.tick = 0; this.busy = false; this.ready = false; this.jobs = [];
    this.stats = { kept: 0, away: 0, back: 0, left: 0, worst: 0, late: 0 };
    if (this.on) this.db = open().catch(e => { console.warn('carres.js', e); this.on = false; return null; });
  }
  // before the points go to the graphics card. all: how many there are; q: the entry of details.js, or nothing for a square of ground
  keep(g, q) {
    if (!this.on || this.T.has(g) || g.index || !g.attributes.position) return;
    const rows = [];
    for (const name in g.attributes) {
      const a = g.attributes[name], d = a.isInterleavedBufferAttribute ? a.data : a;
      if (d.onUploadCallback !== gone || !d.array) return;          // still read by somebody: it stays
      rows.push({ name, size: a.itemSize, step: a.isInterleavedBufferAttribute ? d.stride : a.itemSize, packed: !!a.isInterleavedBufferAttribute, norm: a.normalized, array: d.array });
    }
    const all = g.attributes.position.count, bytes = rows.reduce((n, r) => n + r.array.byteLength, 0) / all;
    if (all * bytes < LIGHT * MB) return;
    const t = { id: this.T.size, g, q, all, bytes, have: all, saved: false }; this.T.set(g, t); this.stats.kept += all * bytes / MB;
    // the copy is made at once by put(), inside this turn when the base is open
    this.jobs.push([t, rows]);
  }
  // writes what keep() has gathered. To wait for before the points are given away
  async save() {
    const list = this.jobs.splice(0); if (!list.length) return; const db = await this.db; if (!db) return;
    try {
      const x = db.transaction('formes', 'readwrite'), s = x.objectStore('formes'), end = new Promise((yes, no) => { x.oncomplete = yes; x.onerror = x.onabort = () => no(x.error); });
      for (const [t, rows] of list) s.put(rows, t.id);
      await end; for (const [t] of list) t.saved = true;
    } catch (e) { console.warn('carres.js: no room on the disk, everything stays in memory', e); }
  }
  // the first n points of a shape, or none
  async set(t, n) {
    const was = t.have;
    if (n) {
      const rows = await asked((await this.db).transaction('formes').objectStore('formes').get(t.id)); if (!rows) { t.saved = false; return; }
      const t0 = performance.now(); t.g.dispose();
      for (const r of rows) {
        const array = n < t.all ? r.array.slice(0, n * r.step) : r.array;
        if (r.packed) { const b = new THREE.InterleavedBuffer(array, r.step); b.onUpload(gone); t.g.setAttribute(r.name, new THREE.InterleavedBufferAttribute(b, r.size, 0, r.norm)); }
        else t.g.setAttribute(r.name, new THREE.BufferAttribute(array, r.size, r.norm).onUpload(gone));
      }
      this.send(t.g); if (t.q) t.q.now = n; t.g.setDrawRange(0, n);
      this.stats.worst = max(this.stats.worst, performance.now() - t0);
    } else t.g.dispose();
    if (t.land) t.land.away = (t.land.away ?? 0) + !n - !was; if (t.q) { t.q.have = n; t.q.now = Math.min(t.q.now, n); }
    t.have = n; if (n > was) this.stats.back++; else this.stats.left++;
    this.stats.away += (was - n) * t.bytes / MB;
  }
  // to the graphics card now, and not at the moment one turns round
  send(g) {
    const R = this.renderer, S = this.scene ??= new THREE.Scene(), m = this.mesh ??= new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })), to = this.to ??= new THREE.WebGLRenderTarget(1, 1), eye = this.eye ??= new THREE.Camera();
    if (!m.parent) { m.frustumCulled = false; S.add(m); } m.geometry = g; g.setDrawRange(0, 3);
    const was = R.getRenderTarget(), need = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false; R.setRenderTarget(to); R.render(S, eye); R.setRenderTarget(was); R.shadowMap.needsUpdate = need;
  }
  // how many points this shape will need soon, seen from `at`; px: metres one pixel covers at one metre
  wanted(t, at, px, ease, margin = MARGIN * ease / SOON) {
    const d = max(0, t.box.distanceToPoint(at) * ease - margin);
    if (t.land && d * px * t.fine >= t.land.err) return 0;
    return t.q ? max(3, t.count(t.q, d * px * t.thin)) : t.all;      // never none: this one stays in the scene
  }
  // details: details.js, many: loin.js. From here on, things may leave
  start(details, many) {
    if (!this.on) return;
    for (const q of details.L) { const t = this.T.get(q.g); if (t) { t.q = q; t.box = q.box; t.count = details.count.bind(details); t.thin = details.thin; } }
    // a square of ground may itself have been cut by details.js: its pieces go and come with it
    for (const l of many.lands) for (const m of l.near) m.traverse(o => { const t = this.T.get(o.geometry); if (t) { t.land = l; t.box ??= l.box; t.fine = many.fine; } });
    for (const [g, t] of this.T) if (!t.box) this.T.delete(g);
    this.ready = true;
  }
  look(at, px) {
    if (!this.ready || this.busy || this.tick++ % EVERY) return;
    let near = null, close = Infinity, heavy = null, free = LIGHT * MB;
    for (const t of this.T.values()) {
      if (!t.saved) continue;
      const need = this.wanted(t, at, px, SOON);
      if (need > t.have) { const d = t.box.distanceToPoint(at); if (d < close) { close = d; near = [t, need]; } continue; }
      const stay = max(need, this.wanted(t, at, px, SOON * .8)), out = (t.have - stay) * t.bytes; if (out > free) { free = out; heavy = [t, stay]; }
    }
    const next = near ?? heavy; if (!next) return;      // the closest thing that is missing, or else the heaviest that can go
    this.tick = near ? EVERY : EVERY - 2; this.busy = true;
    this.set(...next).catch(e => { console.warn('carres.js', e); next[0].saved = false; }).finally(() => { this.busy = false; });
  }
}
