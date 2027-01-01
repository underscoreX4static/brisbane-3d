// The shadows of the street, redrawn every three to six pictures. Most of what throws one never moves (buildings, trees, benches, parked cars): that part is drawn once, kept,
// and laid down again before the people and the cars are added. All of it is drawn anew when the lit square moves, or when something that stood still changes.
// Nobody has to say what moves: a thing whose place, copies and points have not changed for a while stands still.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const CALM = 40;      // looks without a change before a thing is taken to stand still
const WIDE = 100;     // metres: seen from the sky the lit square is larger than this and moves at each picture, nothing is worth keeping
const sun16 = n => { const t = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); t.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedShortType); return t; };      // half the depth of three's own: two of these weigh 28 MB on a phone, one of its own 19

export class Shadows {
  constructor(renderer, scene, sun) {
    Object.assign(this, { renderer, scene, sun, on: true, L: [], by: new Map(), key: '', mode: '', had: [], age: 0, since: 0, kept: null, map: null }); this.stats = { all: 0, fresh: 0, added: 0 };
    const S = renderer.shadowMap, draw = S.render, me = this; this.still = this.cast(); this.moving = this.cast();
    S.render = function (lights, s, cam) {
      const mode = me.mode; if (s !== scene || !mode || !S.enabled || !S.needsUpdate || lights.length !== 1 || lights[0] !== sun) return draw.call(this, lights, s, cam);
      me.mode = ''; if (mode === 'all') { me.stats.all++; return draw.call(this, lights, s, cam); }
      const clear = renderer.clear;
      if (mode === 'fresh') { me.stats.fresh++; draw.call(this, lights, me.still, cam); me.copy(me.map, me.kept); S.needsUpdate = true; renderer.clear = () => { }; } else { me.stats.added++; renderer.clear = () => me.copy(me.kept, me.map); }
      try { draw.call(this, lights, me.moving, cam); } finally { renderer.clear = clear; }
    };
  }
  // what three.js goes through in place of the whole scene
  cast() { return { visible: true, layers: { test: () => false }, children: [] }; }
  copy(from, to) {
    const { state, properties } = this.renderer, G = this.renderer.getContext(), n = from.width, f = t => properties.get(t).__webglFramebuffer;
    state.bindFramebuffer(G.READ_FRAMEBUFFER, f(from)); state.bindFramebuffer(G.DRAW_FRAMEBUFFER, f(to)); G.blitFramebuffer(0, 0, n, n, 0, 0, n, n, G.COLOR_BUFFER_BIT | G.DEPTH_BUFFER_BIT, G.NEAREST);
    state.bindFramebuffer(G.READ_FRAMEBUFFER, null); state.bindFramebuffer(G.FRAMEBUFFER, f(to));
  }
  // one entry for each thing of the street that throws a shadow, with all it carries
  list() {
    const was = this.by; this.by = new Map(); this.L = []; this.had = this.scene.children.slice();
    for (const o of this.scene.children) {
      const parts = []; let alive = false; const see = q => { if ((q.isMesh || q.isLine || q.isPoints) && q.castShadow) { parts.push(q); const d = q.customDepthMaterial; if (q.isSkinnedMesh || q.isBatchedMesh || q.morphTargetInfluences || d && (d.isShaderMaterial || Object.hasOwn(d, 'onBeforeCompile'))) alive = true; } for (const c of q.children) see(c); }; see(o);
      if (!parts.length) continue; const old = was.get(o), e = { o, parts, alive, sum: old?.sum ?? NaN, calm: old?.calm ?? 0, still: false }; this.by.set(o, e); this.L.push(e);
    }
  }
  // one by one, not by their number: someone leaves as someone else arrives, or changes clothes, and the one who is gone would go on being drawn here
  changed() { const a = this.scene.children, b = this.had; if (a.length !== b.length) return true; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return true; return false; }
  sum(e) {
    let h = 0; for (const p of e.parts) {
      const src = p.userData.from ?? p, m = src.matrixWorld.elements; let v = true; for (let q = src; q && q !== this.scene; q = q.parent) if (!q.visible) { v = false; break; }
      if (!v) { h = h * 1.000123 + 1; continue; } const g = src.geometry, i = src.instanceMatrix;
      h = h * 1.000123 + m[0] * 3.1 + m[1] * 7.7 + m[2] * 5.3 + m[5] * 2.9 + m[6] * 4.3 + m[12] * 1.7 + m[13] * 1.3 + m[14] * 2.3 + (i ? i.version * 11 + src.count * 13 : 0) + (g.attributes.position?.version ?? 0) * 17;
    } return h;
  }
  // before the picture: what will have to be drawn this time
  plan() {
    this.mode = ''; if (!this.on) return; const { sun } = this, c = sun.shadow.camera, n = sun.shadow.mapSize.x;
    if (c.right > WIDE) { this.mode = 'all'; this.key = ''; return; }
    if (!sun.shadow.map || sun.shadow.map !== this.map) { sun.shadow.map?.dispose(); this.kept?.dispose(); this.map = sun.shadow.map = sun16(n); this.kept = sun16(n); this.map.addEventListener('dispose', () => { this.kept?.dispose(); this.key = ''; }); this.renderer.initRenderTarget(this.map); this.renderer.initRenderTarget(this.kept); this.key = ''; }
    if (this.changed() || ++this.age > 200) { this.age = 0; const S = new Set(this.still.children); this.list(); for (const e of this.L) { e.still = S.delete(e.o); if (e.still && e.alive) this.key = ''; } if (S.size) this.key = ''; this.moving.children = this.L.filter(e => !e.still).map(e => e.o); }
    const p = sun.position, t = sun.target.position, key = [p.x, p.y, p.z, t.x, t.y, t.z, c.right].join(); let stale = key !== this.key;
    for (const e of this.L) { if (e.alive) continue; const h = this.sum(e); if (h === e.sum) e.calm++; else { e.sum = h; e.calm = 0; if (e.still) stale = true; } }
    // things that have come to rest since are taken in when there are enough of them
    if (!stale && ++this.since > CALM && this.since % 10 === 0) { let n = 0; for (const e of this.L) if (!e.still && !e.alive && e.calm >= CALM) n++; if (n > 8) stale = true; }
    if (!stale) { this.mode = 'add'; return; }
    this.mode = 'fresh'; this.since = 0; this.key = key; this.still.children = []; this.moving.children = []; for (const e of this.L) (e.still = !e.alive && e.calm >= CALM) ? this.still.children.push(e.o) : this.moving.children.push(e.o);
  }
  // copies of `o` (loin.js) are needed for the shadows of this picture
  wants(m) { return this.mode !== 'add' || !this.by.get(m)?.still; }
}
