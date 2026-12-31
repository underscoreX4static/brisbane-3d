// The city by squares, in steps. What is too far to be seen never goes to the graphics card when the game starts, and comes before one gets there.
// Two kinds of things only, so that the picture stays the same:
//   the detailed ground, which far away is already replaced by a simple one (lay() in main.js, `lands` in loin.js);
//   the small pieces of buildings, which far away are already not drawn (details.js: biggest pieces first, so the start of a shape is enough).
// First step: while the town is built, only what the place one starts from needs is sent (departs.js). Second step: the rest comes from the disk of the device
// (IndexedDB) as one moves, the closest first. The disk is written a few MB at a time, once: the next start finds its shapes there again.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { gone } from './leger.js';
const { max, min, imul } = Math, MB = 1e6;
const LIGHT = .1;          // MB: below this, a shape is not worth the trip
const EVERY = 12;          // pictures between two looks around
const SOON = .5, MARGIN = 90;      // what will be needed is prepared for half the distance, less 90 m
const PACK = 6;            // MB written at once
const HANDS = 3;           // shapes fetched at the same time

const asked = r => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
const done = x => new Promise((yes, no) => { x.oncomplete = yes; x.onerror = x.onabort = () => no(x.error); });
const open = async () => {
  const q = indexedDB.open('brisbane-carres', 2); q.onupgradeneeded = () => { for (const n of [...q.result.objectStoreNames]) q.result.deleteObjectStore(n); q.result.createObjectStore('formes'); };
  const db = await asked(q); db.onversionchange = () => db.close(); return { db, had: new Set(await asked(db.transaction('formes').objectStore('formes').getAllKeys())) };
};
// the same shape has the same name from one start to the next, a changed one gets another: every number of it counts
const nameOf = rows => { let h = 0x811c9dc5, size = 0; for (const { array } of rows) { const w = new Uint32Array(array.buffer, array.byteOffset, array.byteLength >> 2); size += array.byteLength; for (let i = 0; i < w.length; i++) h = imul(h ^ w[i], 0x01000193) ^ h >>> 13; h = imul(h ^ array[array.length - 1], 0x01000193); } return `${size.toString(36)}-${(h >>> 0).toString(36)}`; };
const listOf = a => a.isInterleavedBufferAttribute ? a.data : a;
// what a shape is made of, list by list; the index is the one without a name
const rowsOf = g => [...Object.entries(g.attributes), ...g.index ? [['', g.index]] : []].map(([name, a]) => { const d = listOf(a); return { name, d, size: a.itemSize, step: a.isInterleavedBufferAttribute ? d.stride : a.itemSize, packed: !!a.isInterleavedBufferAttribute, norm: a.normalized, array: d.array }; });

export class Squares {
  // at: { x, y, z } where one starts, px: metres one pixel covers at one metre
  constructor(renderer, on = false) {
    this.renderer = renderer; this.on = on && !!globalThis.indexedDB; this.T = new Map(); this.tick = 0; this.busy = 0; this.ready = false; this.jobs = []; this.used = new Set();
    this.stats = { kept: 0, away: 0, back: 0, left: 0, worst: 0, late: 0, written: 0, never: 0 };
    if (this.on) this.db = open().catch(e => { console.warn('carres.js', e); this.on = false; return null; });
  }
  from(at, px, details, fine) { this.at = new THREE.Vector3(at.x, at.y ?? 0, at.z); this.px = px; this.details = details; this.fine = fine; }
  // before the points go to the graphics card. q: the entry of details.js, or nothing for a square of ground; land: the square (loin.js)
  keep(g, q, land) {
    if (!this.on || this.T.has(g) || !g.attributes.position) return;
    const rows = rowsOf(g); if (rows.some(r => r.d.onUploadCallback !== gone || !r.array)) return;      // still read by somebody: it stays
    const all = g.index ? g.index.count : g.attributes.position.count, bytes = rows.reduce((n, r) => n + r.array.byteLength, 0) / all;
    if (all * bytes < LIGHT * MB) return;
    const t = { id: '', g, q, all, bytes, have: all, saved: false, box: q?.box ?? land?.box, land };
    this.T.set(g, t); this.stats.kept += all * bytes / MB; this.jobs.push([t, rows]);
  }
  // writes what keep() has gathered, a few MB at a time, then gives back what the start does not need. To wait for before the points are given away
  async save() {
    const list = this.jobs.splice(0); if (!list.length) return; const base = await this.db; if (!base) return; const { db, had } = base;
    try {
      while (list.length) {
        const now = []; let size = 0; while (list.length && size < PACK * MB) { const [t, rows] = list.shift(); t.id = nameOf(rows); this.used.add(t.id); now.push(t); if (!had.has(t.id)) { size += t.all * t.bytes; now.put = [...now.put ?? [], [t, rows]]; had.add(t.id); } }
        if (now.put) { const x = db.transaction('formes', 'readwrite'), s = x.objectStore('formes'), end = done(x); for (const [t, rows] of now.put) s.put(rows.map(({ d, ...r }) => r), t.id); now.put = null; await end; this.stats.written += size / MB; }
        for (const t of now) { t.saved = true; this.trim(t); }
      }
    } catch (e) { console.warn('carres.js: no room on the disk, everything stays in memory', e); }
  }
  // the first step: of a shape that has never been sent, keep only what one can see from the start
  trim(t) {
    if (!this.at || !t.box) return; const n = this.wanted(t, this.at, this.px, SOON); if (n >= t.all) return;
    this.stats.never += (t.all - n) * t.bytes / MB; const old = rowsOf(t.g); if (n) this.fill(t, old, n); for (const r of old) gone.call(r.d); this.now(t, n);
  }
  // the first n corners of a shape, from its lists
  fill(t, rows, n) {
    const I = rows.find(r => !r.name); let points = n; if (I && n < t.all) { points = 0; for (let i = 0; i < n; i++) if (I.array[i] >= points) points = I.array[i] + 1; } t.g.attributes = {};
    for (const r of rows) {
      const end = (r.name ? points : n) * r.step, array = n < t.all ? r.array.slice(0, end) : r.array;
      if (!r.name) t.g.setIndex(new THREE.BufferAttribute(array, 1).onUpload(gone));
      else if (r.packed) { const b = new THREE.InterleavedBuffer(array, r.step); b.onUpload(gone); t.g.setAttribute(r.name, new THREE.InterleavedBufferAttribute(b, r.size, 0, r.norm)); }
      else t.g.setAttribute(r.name, new THREE.BufferAttribute(array, r.size, r.norm).onUpload(gone));
    }
  }
  // notes how much of a shape is there
  now(t, n) {
    const was = t.have; if (t.land) { t.land.away = (t.land.away ?? 0) + !n - !was; if (!n) { t.land.far.visible = true; for (const m of t.land.near) m.visible = false; } } if (t.q) { t.q.have = n; t.q.now = min(t.q.now, n); t.g.setDrawRange(0, t.q.now); } else if (n) t.g.setDrawRange(0, n);
    t.have = n; this.stats.away += (was - n) * t.bytes / MB; return n > was;
  }
  // the first n corners of a shape, or none, from the disk
  async set(t, n) {
    if (n) {
      const rows = await asked((await this.db).db.transaction('formes').objectStore('formes').get(t.id)); if (!rows) { t.saved = false; return; }
      const t0 = performance.now(); t.g.dispose(); this.fill(t, rows, n); this.send(t.g); if (t.q) t.q.now = n; else t.g.setDrawRange(0, n); this.stats.worst = max(this.stats.worst, performance.now() - t0);
    } else t.g.dispose();
    if (this.now(t, n)) this.stats.back++; else this.stats.left++;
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
    if (t.land && d * px * this.fine >= t.land.err) return 0;
    return t.q ? max(3, this.details.count(t.q, d * px * this.details.thin)) : t.all;      // never none: this one stays in the scene
  }
  // details: details.js, many: loin.js. From here on, things may leave
  start(details, many) {
    if (!this.on) return; this.details = details; this.fine = many.fine;
    for (const [g, t] of this.T) if (!t.box || !(t.q || t.land)) this.T.delete(g);
    this.ready = true;
    this.db.then(async base => { if (!base) return; const old = [...base.had].filter(k => !this.used.has(k)); if (!old.length) return; const s = base.db.transaction('formes', 'readwrite').objectStore('formes'); for (const k of old) s.delete(k); }).catch(e => console.warn('carres.js', e));      // shapes of an older version
  }
  // what is missing around `at`, within `r` metres
  missing(at, px, r = Infinity) { if (!this.ready) return 0; let n = 0; for (const t of this.T.values()) if (t.saved && t.box.distanceToPoint(at) < r && this.wanted(t, at, px, 1, 0) > t.have) n++; return n; }
  look(at, px) {
    if (!this.ready || this.busy >= HANDS || this.tick++ % EVERY) return;
    let heavy = null, free = LIGHT * MB; const near = [];
    for (const t of this.T.values()) {
      if (!t.saved || t.moving) continue;
      const need = this.wanted(t, at, px, SOON);
      if (need > t.have) { near.push([t.box.distanceToPoint(at), t, need]); continue; }
      const stay = max(need, this.wanted(t, at, px, SOON * .8)), out = (t.have - stay) * t.bytes; if (out > free) { free = out; heavy = [0, t, stay]; }
    }
    near.sort((a, b) => a[0] - b[0]); const next = near.length ? near.slice(0, HANDS - this.busy) : heavy ? [heavy] : []; if (!next.length) return;      // the closest things that are missing, or else the heaviest that can go
    this.tick = near.length ? 0 : EVERY - 2;
    for (const [, t, n] of next) { this.busy++; t.moving = true; this.set(t, n).catch(e => { console.warn('carres.js', e); t.saved = false; }).finally(() => { this.busy--; t.moving = false; }); }
  }
}
