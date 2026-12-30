// Real shops and landmarks (places.json) on the buildings: fascias, hanging signs, props, bus stops and street name signs.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { onMap, col, clamp, hash, Geo, Grid, CAR, PAVE, U, groundY, project, lam, plain } from './kit.js';
import { once } from './leger.js';
import { trafficSedan } from './berlines.js';
const { sin, cos, max, min, abs, PI, hypot, atan2, round, floor } = Math;
const W = 2048, H = 4096, CH = 33;                                           // text atlas and height of one line of it
const FONTS = ['800 21px "Avenir Next", "Segoe UI", Inter, sans-serif', '700 21px Futura, "Century Gothic", sans-serif', 'italic 700 22px Georgia, serif', '700 22px "Avenir Next Condensed", "Arial Narrow", sans-serif', '600 22px Didot, "Playfair Display", Georgia, serif'];
const INK = [['#17191b', '#f4efe4'], ['#f1ece1', '#232323'], ['#5a1f1c', '#f6e9d0'], ['#1f3a33', '#efe6cf'], ['#1c2c44', '#f3f1ea'], ['#c9502c', '#fff6ea'], ['#d9b44a', '#1d1a14'], ['#4a3428', '#f2dfc3'], ['#30363a', '#ffd37a'], ['#e9e6df', '#8d2f22']];
// chains everybody looks for in the street: their colours, a lit box sticking out over the pavement, seen from far away. Names written out, no logo copied.
const CHAINS = { 'McDonald\'s': ['#c8102e', '#ffc72c', '#ffc72c'], 'Hungry Jack\'s': ['#d62300', '#ffffff', '#f5a800'], KFC: ['#c8102e', '#ffffff', '#ffffff'], '7-Eleven': ['#ffffff', '#00703c', '#f58220'], Subway: ['#008938', '#ffffff', '#ffc20d'], 'Domino\'s': ['#0b648f', '#ffffff', '#e31837'], 'Guzman y Gomez': ['#ffd400', '#111111', '#111111'], 'Grill\'d': ['#1f1f1f', '#ffffff', '#c8102e'], 'Nando\'s': ['#111111', '#ff3b4e', '#ffffff'], Zambrero: ['#5b2d82', '#ffffff', '#f5a800'], Oporto: ['#e35205', '#ffffff', '#111111'], 'Betty\'s Burgers': ['#8fd3c8', '#c8102e', '#ffffff'], Starbucks: ['#00704a', '#ffffff', '#ffffff'], 'The Coffee Club': ['#1b1b1b', '#ffffff', '#c9a227'], 'Zarraffa\'s': ['#5c1f1b', '#ffffff', '#e0a83c'], EzyMart: ['#121314', '#f58a2c', '#f58a2c'], NightOwl: ['#ffcc00', '#1b1b1b', '#1b1b1b'], Woolworths: ['#178841', '#ffffff', '#ffffff'], Coles: ['#e01a22', '#ffffff', '#ffffff'], IGA: ['#d50032', '#ffffff', '#111111'], BWS: ['#f26522', '#ffffff', '#ffffff'], Liquorland: ['#e2231a', '#ffffff', '#111111'], 'Chemist Warehouse': ['#ffe600', '#e4002b', '#0b5cad'], Priceline: ['#ec008c', '#ffffff', '#ffffff'], 'JB Hi-Fi': ['#ffec00', '#111111', '#e4002b'], CommBank: ['#ffcc00', '#111111', '#111111'], Westpac: ['#d5002b', '#ffffff', '#ffffff'], ANZ: ['#007dba', '#ffffff', '#ffffff'], NAB: ['#111111', '#ffffff', '#e4002b'], 'Australia Post': ['#dc1928', '#ffffff', '#ffffff'],
  'Red Rooster': ['#d2122e', '#ffffff', '#ffc72c'], 'Boost Juice': ['#43b02a', '#ffffff', '#ff7f32'], 'Taco Bell': ['#702082', '#ffffff', '#e6007e'], 'Foot Locker': ['#111111', '#ffffff', '#d8232a'], 'JD Sports': ['#111111', '#ffffff', '#ffd400'], 'Culture Kings': ['#111111', '#ffffff', '#ffffff'], Rebel: ['#111111', '#ffffff', '#e4002b'], Zara: ['#ffffff', '#111111', '#111111'], 'Apple Store': ['#e9ebed', '#111111', '#111111'], Kmart: ['#ffffff', '#e4002b', '#0046ad'], Target: ['#ffffff', '#cc0000', '#cc0000'], Telstra: ['#0d54ff', '#ffffff', '#ff6b4a'], Optus: ['#00828a', '#ffffff', '#ffd400'] };
const chainOf = p => p.b && CHAINS[p.b] ? p.b : Object.keys(CHAINS).find(k => p.n === k || p.n.startsWith(k + ' ') || k === 'Apple Store' && /^Apple( |$)/.test(p.n) && p.k === 'electronics');
const CALM = new Set(['heritage', 'church', 'worship', 'monument', 'museum', 'art', 'university', 'government', 'court', 'library', 'theatre', 'attraction', 'gallery']);
const PLAIN = new Set(['restaurant', 'cafe', 'bar', 'clothing', 'gym', 'bakery', 'dessert', 'shop', 'hair', 'books', 'pub', 'hotel']);

class Atlas {
  constructor() { this.c = document.createElement('canvas'); this.c.width = W; this.c.height = H; this.g = this.c.getContext('2d'); this.g.fillStyle = '#fff'; this.g.fillRect(0, H - 8, 8, 8); this.x = 2; this.y = 2; this.m = new Map(); }
  text(t, bg, fg, font) {
    const k = [t, bg, fg, font].join('|'), old = this.m.get(k); if (old) return old; const g = this.g; g.font = font; let w = Math.ceil(g.measureText(t).width) + 18; const sq = min(1, 330 / w); w = min(w, 330); if (this.x + w > W - 2) { this.x = 2; this.y += CH + 3; } if (this.y + CH > H - 12) return null;
    g.fillStyle = bg; g.fillRect(this.x - 1, this.y - 1, w + 2, CH + 2); g.save(); g.translate(this.x + w / 2, this.y + CH / 2 + 1); g.scale(sq, 1); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 0); g.restore();
    const r = { u0: this.x / W, u1: (this.x + w) / W, v0: 1 - (this.y + CH) / H, v1: 1 - this.y / H, k: w / CH }; this.m.set(k, r); this.x += w + 4; return r;
  }
}

export function buildSigns(w, data) {
  const { scene, walls, solidAt, nearest, nodes, ways, deckAt, wet } = w, A = new Atlas(), S = new Geo({ uv: 2 }), P = new Geo(), put = [], list = [], white = col('#fff'), names = new Set(w.known);
  // a board facing ang: centred on x,y,z, width ww, height h, its text keeping its own proportions
  const board = (x, y, z, ang, ww, h, r) => {
    const tx = cos(ang), tz = -sin(ang), n = [sin(ang), 0, cos(ang)], tw = min(ww, r.k * h), e = 1.5 / W, at = (s, v) => [x + tx * s, y + v, z + tz * s];
    const strip = (a, b, ua, ub) => b - a > .01 && S.quad(at(a, -h / 2), at(b, -h / 2), at(b, h / 2), at(a, h / 2), n, white, [{ uv: [ua, r.v0] }, { uv: [ub, r.v0] }, { uv: [ub, r.v1] }, { uv: [ua, r.v1] }]);
    strip(-ww / 2, -tw / 2, r.u0 + e, r.u0 + e); strip(-tw / 2, tw / 2, r.u0, r.u1); strip(tw / 2, ww / 2, r.u1 - e, r.u1 - e);
  };
  const slab = (x, y, z, ang, ww, h, d, c) => P.box(x, y, z, ww, h, d, c, ang), dark = col('#2c2f32'), steel = col('#8f9498');
  const free = (x, y, z, ang, ww) => !put.some(q => abs(q.y - y) < .6 && hypot(q.x - x, q.z - z) < (q.w + ww) / 2 + .1 && cos(q.a - ang) > .5);

  const bus = A.text('BUS', '#1d4f91', '#ffffff', FONTS[0]); for (const n of new Set(ways.filter(o => CAR.has(o.c) && o.n).map(o => o.n))) A.text(n, '#ffffff', '#14263f', FONTS[3]);      // these first: they matter most
  for (const p of [...data.places].sort((a, b) => a.r - b.r)) {
    if (!onMap(p.x, p.z) || names.has(p.n) && hypot(p.x - w.home[0], p.z - w.home[1]) < 60) continue;
    const kind = data.kinds[p.k] || {}, chain = chainOf(p), C = CHAINS[chain], brand = C ? { bg: C[0], fg: C[1] } : data.brands[p.b]; let x = p.x, z = p.z, hit = null;
    if (p.a !== undefined) for (const g of walls.at(x, z, 3)) { if (g.haut) continue; const q = project(x, z, g.s); if (q.d > 3) continue; const l = hypot(g.s[2] - g.s[0], g.s[3] - g.s[1]), al = abs((g.s[2] - g.s[0]) / l * sin(p.a) + (g.s[3] - g.s[1]) / l * cos(p.a)); if (al < .35 && (!hit || q.d < hit.d)) hit = { ...q, g, l }; }
    const it = { n: p.n, c: p.k, label: kind.label, x, z, shop: 1, r: p.r, inn: p.in, b: chain ?? p.b, bg: C?.[0] ?? brand?.bg, fg: C?.[1] ?? brand?.fg }; list.push(it); if (!hit) { if (p.a === undefined && solidAt(x, z)) { const r = nearest(x, z, 60, o => CAR.has(o.c) || o.c === 'pedestrian'); if (r) it.x = r.x + (x - r.x) * .3, it.z = r.z + (z - r.z) * .3; } continue; }
    let a = atan2(-(hit.g.s[3] - hit.g.s[1]), hit.g.s[2] - hit.g.s[0]); if (cos(a - p.a) < 0) a += PI; const nx = sin(a), nz = cos(a), tx = cos(a), tz = -sin(a);
    if (solidAt(hit.x + nx * .5, hit.z + nz * .5)) continue; it.x = hit.x + nx * 1.4; it.z = hit.z + nz * 1.4; if (hit.g.hand && !hit.g.shops) continue;
    const G = hit.g.g ?? groundY(it.x, it.z), gy = groundY(it.x, it.z), base = max(G, gy), aw = hit.g.aw, room = 2 * min(hit.t * hit.l, (1 - hit.t) * hit.l), calm = CALM.has(p.k);
    const [bg, fg] = brand ? [brand.bg, brand.fg] : PLAIN.has(p.k) ? INK[floor(hash(p.n.length * 7 + p.n.charCodeAt(0) + p.x) * INK.length)] : [kind.bg || '#222', kind.fg || '#fff'], font = FONTS[brand || p.k === 'police' ? 0 : floor(hash(p.n.charCodeAt(1) + p.z) * 5)];
    const text = p.k === 'police' ? 'POLICE' : chain ?? p.b ?? p.n, r = A.text(calm ? p.n : text, bg, fg, font); if (!r) continue;
    const X = (o, s = 0) => [hit.x + nx * o + tx * s, hit.z + nz * o + tz * s];
    if (calm) { const ww = clamp(r.k * .34, 1.2, max(1.2, room)), [px, pz] = X(.07); if (free(px, base + 1.9, pz, a, ww)) { slab(px, base + 1.9, pz, a, ww + .08, .42, .06, dark); board(...[X(.11)[0], base + 1.9, X(.11)[1]], a, ww, .34, r); put.push({ x: px, y: base + 1.9, z: pz, a, w: ww }); } continue; }
    const off = aw ? 2.58 : .14, h = C ? hit.g.shops ? .58 : .86 : hit.g.shops ? .46 : .72, ww = clamp(max(r.k * h * .8, p.w - .4), 1.6, max(1.6, min(room, 11))); let y = base + (aw ? 4.05 : hit.g.shops ? 3.88 : 3.66), rows = 0; const [fx, fz] = X(off);
    while (rows < 3 && !free(fx, y, fz, a, ww)) { y += .8; rows++; }
    if (rows < 3) { slab(...[X(off - .05)[0], y, X(off - .05)[1]], a, ww + .06, h + .06, .12, dark); board(...[X(off + .02)[0], y, X(off + .02)[1]], a, ww, h, r); if (C) slab(...[X(off + .03)[0], y - h / 2 + .05, X(off + .03)[1]], a, ww, .10, .06, col(C[2])); put.push({ x: fx, y, z: fz, a, w: ww }); it.sign = 1; it.bg = bg; }
    const by = base + (aw ? 3.12 : 2.95), bo = aw ? 1.35 : .85, bh = .36, bw = min(aw ? 2 : 1.4, r.k * bh), sh = min(room / 2, p.w / 2) - .3, [ex, ez] = X(bo, max(0, sh));      // hanging sign, read from the pavement
    // the lit box of a chain: high, square on to the pavement, read from the end of the street
    if (C && rows < 3) { const q = a + PI / 2, o = aw ? 3.1 : 1.75, hy = y + h / 2 + 1.05, w1 = clamp(r.k * .62, 1.9, 3.1), h1 = min(.86, w1 / r.k), [cx, cz] = X(o, max(0, sh)); if (free(cx, hy, cz, q, w1) && !solidAt(cx, cz)) { slab(cx, hy, cz, q, w1 + .16, h1 + .62, .26, col(C[0])); for (const e of [-1, 1]) slab(cx, hy + e * (h1 / 2 + .24), cz, q, w1 + .18, .10, .28, col(C[2])); for (const e of [0, PI]) board(cx + sin(q + e) * .15, hy, cz + cos(q + e) * .15, q + e, w1, h1, r); const [mx, mz] = X(.1, max(0, sh)); slab((mx + cx) / 2 - nx * w1 / 4, hy + h1 / 2 + .36, (mz + cz) / 2 - nz * w1 / 4, q, max(.1, o - .1), .07, .07, dark); put.push({ x: cx, y: hy, z: cz, a: q, w: w1 }); it.box = 1; } }
    if (rows < 3 && free(ex, by, ez, a + PI / 2, 2)) { const q = a + PI / 2; slab(ex, by, ez, q, bw + .06, bh + .06, .08, dark); board(ex + sin(q) * .05, by, ez + cos(q) * .05, q, bw, min(bh, bw / r.k), r); board(ex - sin(q) * .05, by, ez - cos(q) * .05, q + PI, bw, min(bh, bw / r.k), r); put.push({ x: ex, y: by, z: ez, a: q, w: 2 });
      if (p.k === 'pharmacy') { const g = col('#19b45a'), [cx, cz] = X(.75, max(0, sh) - .9); slab(cx, by, cz, q, .62, .2, .12, g); slab(cx, by, cz, q, .2, .62, .12, g); } }
    if (brand || p.k === 'police') for (const s of [-1, 1]) { const [qx, qz] = X(.06, s * (min(ww, p.w) / 2 - .12)); if (room > 3) slab(qx, base + 1.62, qz, a, .22, 3.2, .1, col(bg)); }
    const road = nearest(it.x, it.z, 22, o => CAR.has(o.c)), pave = road ? hypot(road.x - hit.x, road.z - hit.z) - road.w.w / 2 : 0;
    if (/cafe|bakery|dessert/.test(p.k) && pave > 3.6) for (const s of [-1, 1]) { const [cx, cz] = X(1.05, s * min(1.3, room / 3)), g0 = groundY(cx, cz) + PAVE; if (solidAt(cx, cz)) continue; P.add(new THREE.CylinderGeometry(.33, .33, .03, 14).translate(cx, g0 + .73, cz), col('#5b4433')); P.add(new THREE.CylinderGeometry(.03, .03, .72, 6).translate(cx, g0 + .36, cz), dark); for (const e of [-1, 1]) { const [sx, sz] = X(1.05, s * min(1.3, room / 3) + e * .55); slab(sx, g0 + .45, sz, a, .36, .04, .36, dark); slab(...[sx + tx * e * .17, g0 + .68, sz + tz * e * .17], a, .03, .42, .36, dark); slab(sx, g0 + .22, sz, a, .05, .44, .05, dark); } }
    if (p.k === 'police') {
      for (let i = 0; i < 24; i++) for (let j = 0; j < 2; j++) { const s = (i - 11.5) * .25; if (abs(s) * 2 < min(room, p.w)) { const [qx, qz] = X(off + .03, s); slab(qx, y - .52 - j * .14, qz, a, .25, .14, .04, col((i + j) % 2 ? '#ffffff' : '#1c4fa3')); } }
      const [lx, lz] = X(.4, -min(room, p.w) / 2 + .3); P.add(new THREE.CylinderGeometry(.13, .1, .4, 8).translate(lx, base + 2.6, lz), col('#2a6bff'));
      if (road) { const D = road.w.w / 2 - 1.15, l = hypot(it.x - road.x, it.z - road.z) || 1, cx = road.x + (it.x - road.x) / l * D, cz = road.z + (it.z - road.z) / l * D, g = groundY(cx, cz), car = new THREE.Mesh(trafficSedan('s4').build(), w.carMat); car.position.set(cx, g, cz); car.rotation.y = a + PI / 2 + (w.carTurn || 0); car.castShadow = true; scene.add(car); const q = a; slab(cx, g + 1.56, cz, q, .3, .1, 1.1, col('#1c4fff')); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) slab(cx + tx * (i - 5.5) * .28 + nx * s * .93, g + .72, cz + tz * (i - 5.5) * .28 + nz * s * .93, q, .28, .16, .02, col(i % 2 ? '#ffffff' : '#1c4fa3')); }
    }
    if (p.k === 'post') { const [cx, cz] = X(.6, 1.6), g0 = groundY(cx, cz) + PAVE; if (!solidAt(cx, cz)) { slab(cx, g0 + .62, cz, a, .5, 1.1, .5, col('#dc1928')); slab(cx, g0 + 1.2, cz, a, .54, .08, .54, col('#a5121e')); } }
  }

  const seen = [];                       // bus stops, turned to face the traffic
  for (const s of data.stops) {
    if (!onMap(s.x, s.z) || wet(s.x, s.z)) continue; const r = nearest(s.x, s.z, 25, o => CAR.has(o.c)); if (!r || deckAt(r.x, r.z, groundY(r.x, r.z)) !== null) continue; const dx = s.x - r.x, dz = s.z - r.z, l = hypot(dx, dz) || 1, D = r.w.w / 2 + .5, x = r.x + dx / l * D, z = r.z + dz / l * D; if (solidAt(x, z) || seen.some(q => hypot(q[0] - x, q[1] - z) < 6)) continue; seen.push([x, z]);
    const g = groundY(x, z) + PAVE, a = atan2(dx, dz) + PI / 2; P.box(x, g + 1.35, z, .07, 2.7, .07, steel); slab(x, g + 2.55, z, a, .62, .5, .05, dark); const nm = A.text(s.n, '#ffffff', '#1d2b3a', FONTS[3]); for (const q of [a, a + PI]) { board(x + sin(q) * .04, g + 2.62, z + cos(q) * .04, q, .56, .26, bus); if (nm) board(x + sin(q) * .04, g + 2.39, z + cos(q) * .04, q, .56, min(.13, .56 / nm.k), nm); }
  }

  const posts = [];                                                          // one post per crossing, a blade per street
  for (const n of nodes.values()) {
    const e = n.e.filter(o => CAR.has(o.c) && o.n && o.t === 'r'), N = [...new Set(e.map(o => o.n))]; if (N.length < 2 || posts.some(q => hypot(q.x - n.x, q.z - n.z) < 34 && N.every(k => q.N.includes(k)))) continue;
    const dir = o => { const f = nodes.get(o.a) === n, i = f ? 2 : o.p.length - 4, x = o.p[i] - n.x, z = o.p[i + 1] - n.z, l = hypot(x, z) || 1; return [x / l, z / l]; }, half = max(...e.map(o => o.w)) / 2; let at = null;
    for (let k = 0; k < 24 && !at; k++) { const t = PI / 4 + k * PI / 2 + floor(k / 4) * .22 + atan2(dir(e[0])[1], dir(e[0])[0]), D = (half + 1.2) * 1.42 + floor(k / 4) * .8, x = n.x + cos(t) * D, z = n.z + sin(t) * D, r = nearest(x, z, 14, o => CAR.has(o.c)); if (!solidAt(x, z) && (!r || r.d > r.w.w / 2 + .35) && !wet(x, z)) at = [x, z]; }
    if (!at) continue; const [x, z] = at, g = groundY(x, z); posts.push({ x: n.x, z: n.z, N }); P.box(x, g + 1.6, z, .07, 3.2, .07, steel);
    N.slice(0, 3).forEach((nm, i) => { const r = A.text(nm, '#ffffff', '#14263f', FONTS[3]); if (!r) return; const d = dir(e.find(o => o.n === nm)), h = .27, L = r.k * h, y = g + 3.05 - i * .33, s = (x - n.x) * d[0] + (z - n.z) * d[1] > 0 ? 1 : -1, cx = x + d[0] * s * L / 2, cz = z + d[1] * s * L / 2, a = atan2(-d[1], d[0]); slab(cx, y, cz, a, L + .03, h + .03, .03, dark); for (const q of [a, a + PI]) board(cx + sin(q) * .02, y, cz + cos(q) * .02, q, L, h, r); });
  }

  const t = once(new THREE.CanvasTexture(A.c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const mat = lam({ map: t, emissive: '#ffffff', emissiveMap: t }), add = (g, m, c) => { const o = new THREE.Mesh(g.build(), m); o.receiveShadow = true; o.castShadow = c; o.matrixAutoUpdate = false; scene.add(o); return o; };
  const sm = add(S, mat, false); sm.onBeforeRender = () => { mat.emissiveIntensity = .14 + .85 * U.uNight.value; }; add(P, plain, true); return { list, count: { signs: put.length, stops: seen.length, posts: posts.length, fill: (A.y / H).toFixed(2) }, posts, atlas: A.c };
}
