// Elevated roads for cars: motorway, ramps, bridges. One continuous surface, solid barriers on the real outer edges, lane paint and exit signs.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, clamp, Geo, Grid, CAR, groundY, project, lam } from './kit.js';
const { max, min, abs, hypot, atan2, floor, PI } = Math;
export const HIGH = new Set(['motorway', 'trunk']);
export const carDeck = w => w.t === 'd' && w.w > 4 && w.c !== 'pedestrian';

// heights: ramps and main road share one height where they run into each other, and no step is left anywhere
function smooth(ds, nodes, nearest) {
  const at = new Map(), all = [];
  for (const w of ds) { w.vs = w.y.map((y, i) => { const end = i === 0 ? w.a : i === w.y.length - 1 ? w.b : null, x = w.p[i * 2], z = w.p[i * 2 + 1]; if (end !== null && at.has(end)) return at.get(end); const v = { x, z, y, fix: end !== null && nodes.get(end).fix, nb: [], near: [] }; if (v.fix) v.y = groundY(x, z) + .04; else if (w.c === 'motorway') { v.y = min(y, 10.5); const r = nearest(x, z, 13, o => o.t === 'r' && CAR.has(o.c)); v.low = r ? groundY(x, z) + 5.6 : -9; } if (end !== null) at.set(end, v); all.push(v); return v; }); w.vs.forEach((v, i) => { for (const j of [i - 1, i + 1]) if (w.vs[j]) v.nb.push(w.vs[j]); }); }
  const G = new Grid(16); for (const w of ds) for (let i = 0; i + 1 < w.vs.length; i++) { const a = w.vs[i], b = w.vs[i + 1]; G.add(a.x, a.z, b.x, b.z, { w, a, b, s: [a.x, a.z, b.x, b.z] }); }
  const climb = new Map(all.map(v => [v, v.fix ? 0 : 1e9])), q = all.filter(v => v.fix); while (q.length) { const v = q.shift(); for (const n of v.nb) { const d = climb.get(v) + hypot(n.x - v.x, n.z - v.z); if (d < climb.get(n) - .01) { climb.set(n, d); q.push(n); } } }
  for (const v of all) { v.up = climb.get(v); if (v.low > -9 && v.up > 95) v.y = max(v.y, v.low); }
  for (const w of ds) for (const v of w.vs) for (const s of G.at(v.x, v.z, 14)) { if (s.w === w) continue; const p = project(v.x, v.z, s.s); if (p.d < (w.w + s.w.w) * .46 && abs(s.a.y + (s.b.y - s.a.y) * p.t - v.y) < 2.6) v.near.push([s, p.t, min(1, 1.6 - 1.6 * p.d / (w.w + s.w.w) * 2 + .4)]); }
  for (let k = 0; k < 60; k++) { for (const v of all) { if (v.fix) { v.ny = v.y; continue; } let y = v.y; if (v.nb.length) y += (v.nb.reduce((s, n) => s + n.y, 0) / v.nb.length - y) * .5; for (const [s, t, f] of v.near) y += (s.a.y + (s.b.y - s.a.y) * t - y) * .5 * clamp(f, .3, 1); v.ny = max(y, groundY(v.x, v.z) + .05); } for (const v of all) v.y = v.ny; }
  for (const w of ds) w.y = w.vs.map(v => v.y); for (const [n, v] of at) nodes.get(n).y = v.y;
}

export function buildCarDecks({ ways, nodes, decks, nearest, scene, g }) {
  const ds = ways.filter(carDeck), paint = new Geo(), rails = new Grid(12), S = new Grid(16), con = col('#b7b2a8'), top = col('#5d5f62'), white = col('#e9e7de'), steel = col('#8b959c'); smooth(ds, nodes, nearest);
  for (const w of ds) {                                                      // mitred edges, shared across a joint when the road simply goes on
    const p = w.p, n = w.y.length, H = w.w / 2 + .35; w.N = [];
    const dir = i => { const l = hypot(p[i * 2 + 2] - p[i * 2], p[i * 2 + 3] - p[i * 2 + 1]) || 1; return [(p[i * 2 + 2] - p[i * 2]) / l, (p[i * 2 + 3] - p[i * 2 + 1]) / l]; };
    const beyond = (id, d, out) => { let b = null; for (const o of nodes.get(id).e) { if (o === w || !carDeck(o)) continue; const f = o.a === id, m = o.p.length, a = f ? [o.p[0], o.p[1], o.p[2], o.p[3]] : [o.p[m - 2], o.p[m - 1], o.p[m - 4], o.p[m - 3]], l = hypot(a[2] - a[0], a[3] - a[1]) || 1, e = [(a[2] - a[0]) / l * (out ? 1 : -1), (a[3] - a[1]) / l * (out ? 1 : -1)], c = e[0] * d[0] + e[1] * d[1]; if (c > .8 && (!b || c > b[2])) b = [...e, c]; } return b; };
    for (let i = 0; i < n; i++) { const a = i ? dir(i - 1) : beyond(w.a, dir(0), false) || dir(0), b = i < n - 1 ? dir(i) : beyond(w.b, dir(n - 2), true) || dir(n - 2); let x = a[0] + b[0], z = a[1] + b[1]; const l = hypot(x, z) || 1; x /= l; z /= l; const k = 1 / max(.7, x * b[0] + z * b[1]); w.N.push([z * k, -x * k]); }
    for (let i = 0; i + 1 < n; i++) { const s = p.slice(i * 2, i * 2 + 4), o = { s, y0: w.y[i] + .02, y1: w.y[i + 1] + .02, w: H, way: w, car: 1 }; decks.add(...s, o, H); S.add(...s, o, H); }
  }
  const covered = (w, x, z, y, inset = .5, older = false) => { for (const o of S.at(x, z)) { if (o.way === w || older && o.way.id > w.id) continue; const p = project(x, z, o.s); if (p.d < o.w - inset && abs(o.y0 + (o.y1 - o.y0) * p.t - y) < 1.5) return true; } return false; };
  let run = 0;
  for (const w of ds) {
    const p = w.p, y = w.y, H = w.w / 2 + .35, P = (i, s, u = 0) => [p[i * 2] + w.N[i][0] * s, y[i] + .02 + u, p[i * 2 + 1] + w.N[i][1] * s]; let at = 0; const lanes = w.w > 10 ? 3 : w.w > 6.4 ? w.o ? 1 : 2 : 1;
    for (let i = 0; i + 1 < y.length; i++) {
      const [a, b, d, e] = p.slice(i * 2, i * 2 + 4), l = hypot(d - a, e - b); if (l < .05) continue; const nx = (e - b) / l, nz = -(d - a) / l, h0 = y[i] - groundY(a, b), h1 = y[i + 1] - groundY(d, e), th = min(1.25, max(.1, min(h0, h1) - .05));
      g.quad(P(i, -H), P(i + 1, -H), P(i + 1, H), P(i, H), [0, 1, 0], top); if (min(h0, h1) > 1.5) g.quad(P(i, -H, -th), P(i + 1, -H, -th), P(i + 1, H, -th), P(i, H, -th), [0, -1, 0], con);
      for (const s of [-1, 1]) {
        const E = H * s, m = [(P(i, E)[0] + P(i + 1, E)[0]) / 2, (P(i, E)[2] + P(i + 1, E)[2]) / 2], my = (y[i] + y[i + 1]) / 2, high = max(h0, h1), N = [nx * s, 0, nz * s];
        if (covered(w, ...m, my)) continue; if (high < 2.2) { const r = nearest(...m, 9, o => o.t === 'r' && (CAR.has(o.c) || HIGH.has(o.c) || o.c === 'service')); if (r && r.d < r.w.w / 2 + .3 && abs(groundY(...m) - my) < 1.8) continue; } const lo = -max(.15, min(th, max(h0, h1)) + (high < 1.6 ? .5 : 0)), I = E - s * .32, up = .92;
        if (high > .45) { g.quad(P(i, E, lo), P(i + 1, E, lo), P(i + 1, E, up), P(i, E, up), N, con); g.quad(P(i, I - s * .12), P(i + 1, I - s * .12), P(i + 1, I, up), P(i, I, up), [-N[0], 0, -N[2]], con); g.quad(P(i, E, up), P(i + 1, E, up), P(i + 1, I, up), P(i, I, up), [0, 1, 0], con); if (high > 3) { g.quad(P(i, E, up + .22), P(i + 1, E, up + .22), P(i + 1, E, up + .3), P(i, E, up + .3), N, steel); g.quad(P(i, E, up + .22), P(i + 1, E, up + .22), P(i + 1, E, up + .3), P(i, E, up + .3), [-N[0], 0, -N[2]], steel); }
          const A = P(i, I), B = P(i + 1, I); rails.add(A[0], A[2], B[0], B[2], { s: [A[0], A[2], B[0], B[2]], y: max(A[1], B[1]) + 1.3, lo: min(A[1], B[1]) - .6 }); }
        const L = E - s * .95; paint.quad(P(i, L - .07, .025), P(i + 1, L - .07, .025), P(i + 1, L + .07, .025), P(i, L + .07, .025), [0, 1, 0], white);
      }
      if (lanes > 1) for (let q = at === 0 ? 4 : Math.ceil((at - 4) / 12) * 12 + 4; q < at + l; q += 12) { if (q < at || q + 3.5 > at + l + 3) continue; const t0 = (q - at) / l, t1 = min(1, (q + 3.5 - at) / l), z = (t, s) => { const A = P(i, s, .025), B = P(i + 1, s, .025); return A.map((v, k) => v + (B[k] - v) * t); }; for (const s of lanes === 3 ? [-w.w / 6, w.w / 6] : [0]) { const m = z(t0, s); if (!covered(w, m[0], m[2], m[1], .5, true)) paint.quad(z(t0, s - .07), z(t1, s - .07), z(t1, s + .07), z(t0, s + .07), [0, 1, 0], white); } }
      at += l; run += l; if (run > 30 && h0 > 4) { const r = nearest(a, b, 9, o => o.t === 'r' && CAR.has(o.c)); if (r && r.d < r.w.w / 2 + 1.4) continue; run = 0; const hh = h0 - 1.2 + 6; g.box(a, y[i] - 1.2 - hh / 2, b, 1.5, hh, 2.6, con, -atan2(e - b, d - a)); g.box(a, y[i] - 1.75, b, 1.7, 1.1, w.w * .8, con, -atan2(e - b, d - a)); }
    }
  }
  for (const w of ds) for (const [id, i, f] of [[w.a, 0, 1], [w.b, w.y.length - 1, -1]]) if (nodes.get(id).e.length === 1) {      // the map stops here: close the road
    const H = w.w / 2, j = i + f, l = hypot(w.p[j * 2] - w.p[i * 2], w.p[j * 2 + 1] - w.p[i * 2 + 1]), dx = (w.p[j * 2] - w.p[i * 2]) / l, dz = (w.p[j * 2 + 1] - w.p[i * 2 + 1]) / l, x = w.p[i * 2] + dx * 3, z = w.p[i * 2 + 1] + dz * 3; for (let k = 0; k < 8; k++) { const o = (k - 3.5) / 8 * w.w; g.box(x - dz * o, w.y[i] + .55, z + dx * o, .35, 1.1, w.w / 8, col(k % 2 ? '#e6e3da' : '#d2452f'), -atan2(dz, dx)); } rails.add(x + dz * H, z - dx * H, x - dz * H, z + dx * H, { s: [x + dz * H, z - dx * H, x - dz * H, z + dx * H], y: w.y[i] + 1.4, lo: w.y[i] - .6, end: 1 });
  }
  const pm = lam({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), o = new THREE.Mesh(paint.build(), pm); o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o);
  gantries(ds, nodes, g, scene); return rails;
}

// green signs over the road before each exit, with the first real street name the ramp leads to
function gantries(ds, nodes, g, scene) {
  const steel = col('#7d8489'), leads = w => { let n = nodes.get(w.b), o = w; for (let k = 0; k < 14; k++) { if (o.n) return o.n; const e = n.e.filter(q => q !== o && (!q.o || nodes.get(q.a) === n) && (HIGH.has(q.c) || CAR.has(q.c))); if (!e.length) return null; o = e.find(q => q.n) || e[0]; n = nodes.get(o.a) === n ? nodes.get(o.b) : nodes.get(o.a); } return null; };
  for (const [, n] of nodes) {
    const out = n.e.filter(w => carDeck(w) && nodes.get(w.a) === n && w.c === 'motorway'), into = n.e.find(w => carDeck(w) && nodes.get(w.b) === n && w.c === 'motorway'); if (out.length < 2 || !into) continue;
    let i = into.y.length - 1, s = 0; while (i > 1 && s < 70) { s += hypot(into.p[i * 2] - into.p[i * 2 - 2], into.p[i * 2 + 1] - into.p[i * 2 - 1]); i--; } const x = into.p[i * 2], z = into.p[i * 2 + 1], dx = into.p[i * 2 + 2] - x, dz = into.p[i * 2 + 3] - z, l = hypot(dx, dz), fx = dx / l, fz = dz / l, y = into.y[i], H = into.w / 2 + .3, a = -atan2(dz, dx);
    for (const q of [-H, H]) g.box(x - fz * q, y + 3.4, z + fx * q, .35, 6.8, .35, steel, a); g.box(x, y + 6.7, z, .3, .3, H * 2, steel, a); g.box(x, y + 5.7, z, .2, .2, H * 2, steel, a);
    const side = w => { const m = min(8, w.y.length - 1); return (w.p[m * 2] - n.x) * -fz + (w.p[m * 2 + 1] - n.z) * fx; }; out.sort((a, b) => side(a) - side(b)); const W = (H * 2 - .6) / out.length;
    out.forEach((w, k) => { const name = leads(w); if (!name) return; const c = document.createElement('canvas'), t = c.getContext('2d'); c.width = 512; c.height = 216; t.fillStyle = '#0c6a44'; t.fillRect(0, 0, 512, 216); t.strokeStyle = '#fff'; t.lineWidth = 7; t.strokeRect(9, 9, 494, 198); t.fillStyle = '#fff'; t.textAlign = 'center'; let f = 54; do t.font = `700 ${f}px Figtree, "Segoe UI", sans-serif`; while (t.measureText(name).width > 460 && f-- > 24); t.fillText(name, 256, 92); if (w.n) { t.fillStyle = '#1d7a50'; t.fillRect(206, 122, 100, 64); t.fillStyle = '#ffd34a'; t.font = '700 50px Figtree, sans-serif'; t.fillText('M3', 256, 172); } else { t.font = '700 60px sans-serif'; t.fillText(side(w) < 0 ? '↖' : '↗', 256, 180); }
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(W * .94, W * .94 * 216 / 512), lam({ vertexColors: false, map: tx, side: THREE.DoubleSide, emissive: '#fff', emissiveMap: tx, emissiveIntensity: .18 })), o = (k + .5) * W - H + .3; m.position.set(x - fz * o - fx * .25, y + 6.3, z + fx * o - fz * .25); m.rotation.y = atan2(-fx, -fz); scene.add(m); });
  }
}
