// "Filmer la rue": what the camera has really seen of the façades. No screen and no sensor in here, so that it runs in node (tests/filmer.mjs).
// Same axes as city.json: metres, x east, z south. yaw: radians clockwise from true north, pitch: radians above the horizon.
const { sin, cos, tan, PI, hypot, min, max, abs, atan2, ceil, floor, round } = Math;
export const LON = 153.0301, LAT = -27.4705, KX = 111320 * cos(LAT * PI / 180), KY = 110850;      // pipeline/build.py
export const local = (lat, lon) => [(lon - LON) * KX, -(lat - LAT) * KY], turn = a => atan2(sin(a), cos(a));
const CELL = 4, REACH = 60, SLICES = 4, HOLD = .4, APART = 12 * PI / 180, G = 25, WALK = /^(footway|cycleway|path|steps|service|track)$/;
// how high a wall has to be filmed: all of a small building, half of a tall one, and never more than one can film from across the street
export const goal = h => h < 14 ? h * .9 : max(10, min(h / 2, 26));

/* Where the back camera looks, from the three angles of the phone (W3C DeviceOrientation, degrees). top: where the upper edge of the phone points. */
export function aim(alpha, beta, gamma) {
  const a = alpha * PI / 180, b = beta * PI / 180, g = gamma * PI / 180;
  const e = -(cos(a) * sin(g) + sin(a) * sin(b) * cos(g)), n = -(sin(a) * sin(g) - cos(a) * sin(b) * cos(g)), u = -cos(b) * cos(g), te = -sin(a) * cos(b), tn = cos(a) * cos(b);
  return { yaw: atan2(e, n), pitch: Math.asin(max(-1, min(1, u))), upright: abs(sin(b)) > .7, top: atan2(te, tn), flat: hypot(te, tn), same: te * e + tn * n };
}

export class Guide {
  constructor(recs, done = []) {
    this.walls = []; this.houses = []; this.trees = new Map(); this.roads = []; this.grid = new Map(); this.done = new Set(done); this.p = null; this.at = null; this.add(recs);
  }
  /* More of the city, while filming. A house that is already there stays as it is. */
  add(recs, twice = false) {
    const put = (m, x, z, v) => { const k = floor(x / G) + ',' + floor(z / G); let L = m.get(k); if (!L) m.set(k, L = []); L.push(v); };
    if (twice) { recs = recs.filter(r => { if (r.t !== 'b') return true; let x = 0, z = 0; const n = r.p.length / 2; for (let i = 0; i < n; i++) { x += r.p[2 * i] / n; z += r.p[2 * i + 1] / n; } return !this.inside(x, z); }); for (const w of this.walls) for (const c of w.cells) c.need = null; }
    for (const r of recs) {
      const p = r.p;
      if (r.t === 't') put(this.trees, p[0], p[1], p);
      else if (r.t === 'r' && r.n && !WALK.test(r.c)) { for (let i = 0; i + 3 < p.length; i += 2) this.roads.push([p[i], p[i + 1], p[i + 2], p[i + 3], r.w, r.n]); }
      else if (r.t === 'b' && r.c !== 'roof' && !(r.m > 3)) {
        let area = 0; const n = p.length / 2, h = { p, h: r.y, walls: [], cx: 0, cz: 0, r: 0 }; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += p[2 * i] * p[2 * j + 1] - p[2 * j] * p[2 * i + 1]; h.cx += p[2 * i] / n; h.cz += p[2 * i + 1] / n; }
        for (let i = 0; i < n; i++) h.r = max(h.r, hypot(p[2 * i] - h.cx, p[2 * i + 1] - h.cz));
        const s = area > 0 ? 1 : -1; this.houses.push(h);
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, x = p[2 * i], z = p[2 * i + 1], dx = p[2 * j] - x, dz = p[2 * j + 1] - z, l = hypot(dx, dz); if (l < .05) continue;
          const w = { x, z, dx, dz, l, nx: s * dz / l, nz: -s * dx / l, h: r.y, cells: [] }, k = l < 1 ? 0 : ceil(l / CELL);
          for (let c = 0; c < k; c++) { const f = (c + .5) / k, cx = x + dx * f, cz = z + dz * f, id = `${round(cx * 2)},${round(cz * 2)}`; w.cells.push({ id, x: cx, z: cz, w, seen: new Float32Array(SLICES), from: [], need: null, f0: c / k, f1: (c + 1) / k }); }
          h.walls.push(w); this.walls.push(w); const m = ceil(l / G) + 1, S = new Set(); for (let q = 0; q <= m * 2; q++) { const f = q / (m * 2), key = floor((x + dx * f) / G) + ',' + floor((z + dz * f) / G); if (!S.has(key)) { S.add(key); put(this.grid, x + dx * f, z + dz * f, w); } }
        }
      }
    }
  }
  near(m, x, z, r) { const out = new Set(), a = floor((x - r) / G), b = floor((x + r) / G), c = floor((z - r) / G), d = floor((z + r) / G); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) for (const v of m.get(i + ',' + j) ?? []) out.add(v); return [...out]; }
  // the first wall on the way, or null
  cast(L, x, z, dx, dz, far) { let best = null, t = far, f = 0; for (const w of L) { const k = dx * w.dz - dz * w.dx; if (abs(k) < 1e-9) continue; const ax = w.x - x, az = w.z - z, u = (ax * w.dz - az * w.dx) / k, v = (ax * dz - az * dx) / k; if (u > .05 && u < t && v >= -.001 && v <= 1.001) { t = u; best = w; f = v; } } return best && { w: best, d: t, f }; }
  inside(x, z) { for (const h of this.houses) { if (hypot(x - h.cx, z - h.cz) > h.r) continue; let c = false; const p = h.p; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; if (c) return h; } return null; }
  street(x, z) { let b = null, m = 1e9; for (const r of this.roads) { const dx = r[2] - r[0], dz = r[3] - r[1], f = max(0, min(1, ((x - r[0]) * dx + (z - r[1]) * dz) / (dx * dx + dz * dz || 1))), px = r[0] + dx * f, pz = r[1] + dz * f, d = hypot(x - px, z - pz); if (d < m) { m = d; b = { n: r[5], x: px, z: pz, w: r[4], d }; } } return b; }
  /* GPS: several readings weighed by how sure they are; a reading inside a building is brought back to the edge of the closest street. */
  fix(lat, lon, acc, t) {
    let [x, z] = local(lat, lon); const s = max(acc, 3) ** 2, q = this.p;
    if (!q || hypot(q.x - x, q.z - z) > 120) this.p = { x, z, v: s, t }; else { const v = q.v + max(0, t - q.t) * 2.2, k = v / (v + s); this.p = { x: q.x + (x - q.x) * k, z: q.z + (z - q.z) * k, v: v * (1 - k), t }; }
    ({ x, z } = this.p); if (this.inside(x, z)) { const r = this.street(x, z); if (r && r.d < 45) { const e = min(r.d, r.w / 2 + 1.5), f = e / (r.d || 1), nx = r.x + (x - r.x) * f, nz = r.z + (z - r.z) * f; [x, z] = this.inside(nx, nz) ? [r.x, r.z] : [nx, nz]; } }
    return this.at = { x, z, acc };
  }
  // only the walls that face a street count: nobody films a back yard
  needs(c) {
    if (c.need !== null) return c.need; const x = c.x + c.w.nx * .3, z = c.z + c.w.nz * .3; c.need = false; if (c.w.h < 2.5 || this.inside(x, z)) return false;
    const L = this.near(this.grid, x, z, 35); for (const r of this.roads) { if (min(r[0], r[2]) - 35 > x || max(r[0], r[2]) + 35 < x || min(r[1], r[3]) - 35 > z || max(r[1], r[3]) + 35 < z) continue; const l = hypot(r[2] - r[0], r[3] - r[1]), n = ceil(l / 6); for (let i = 0; i <= n; i++) { const dx = r[0] + (r[2] - r[0]) * i / n - x, dz = r[1] + (r[3] - r[1]) * i / n - z, d = hypot(dx, dz); if (d > 32 || d < .5 || (dx * c.w.nx + dz * c.w.nz) / d < .5) continue; if (!this.cast(L, x, z, dx / d, dz / d, d)) return c.need = true; } }
    return false;
  }
  // 0 not seen, 1 partly, 2 enough
  level(c) { if (this.done.has(c.id)) return 2; let n = 0; for (const s of c.seen) if (s >= HOLD) n++; return n === SLICES && c.from.length > 1 ? 2 : n || c.seen.some(s => s > 0) ? 1 : 0; }
  /* One look of the camera. good: false when the picture is blurred, then nothing counts. */
  look({ x, z, yaw, pitch, h, v, dt, good }) {
    const L = this.near(this.grid, x, z, REACH), T = this.near(this.trees, x, z, REACH), seen = new Map(); let mid = null; const N = 24;
    for (let i = 0; i <= N; i++) {
      const a = yaw + (i / N - .5) * h * .92, dx = sin(a), dz = -cos(a), q = this.cast(L, x, z, dx, dz, REACH); if (!q) continue; const c = q.w.cells[min(q.w.cells.length - 1, max(0, floor(q.f * q.w.cells.length)))]; if (!c) continue; if (i === N / 2) mid = { c, d: q.d };
      const face = -(dx * q.w.nx + dz * q.w.nz); if (face < .26) continue;      // too slanted to read a façade
      const tree = T.some(p => { const u = (p[0] - x) * dx + (p[1] - z) * dz; return u > 1 && u < q.d - .5 && abs((p[0] - x) * dz - (p[1] - z) * dx) < 1.6; }), o = seen.get(c); if (!o || (o.tree && !tree)) seen.set(c, { d: q.d, tree });
    }
    if (good) for (const [c, o] of seen) {
      if (o.tree) continue; const lo = 1.6 + o.d * tan(max(-1.4, pitch - v / 2)), hi = 1.6 + o.d * tan(min(1.4, pitch + v / 2)), H = goal(c.w.h); let any = false;
      for (let s = 0; s < SLICES; s++) { const y = H * (s + .5) / SLICES; if (y > lo && y < hi) { c.seen[s] += dt; any = true; } }
      if (any) { const b = atan2(x - c.x, z - c.z); if (c.from.length < 4 && c.from.every(f => abs(turn(f - b)) > APART)) c.from.push(b); }
    }
    return this.mid = mid && { ...mid, tree: seen.get(mid.c)?.tree };
  }
  around(x, z, r = 40) { const out = []; for (const w of this.near(this.grid, x, z, r)) for (const c of w.cells) if (hypot(c.x - x, c.z - z) < r && this.needs(c)) out.push(c); return out; }
  share(x, z, r) { const L = this.around(x, z, r); return L.length ? L.filter(c => this.level(c) === 2).length / L.length : null; }
  /* The one thing to do now. */
  say({ x, z, yaw, acc = 5, spin = 0, pace = 0 }) {
    if (spin > 70) return ['Doucement, tourne moins vite', 'non']; if (pace > 2.3) return ['Ralentis, marche normalement', 'non']; if (acc > 40) return ['Position imprécise, continue à découvert', 'non'];
    const m = this.mid, L = this.around(x, z, 40); if (!L.length) return ['Pas de façade connue ici, avance', ''];
    if (m && this.needs(m.c) && this.level(m.c) < 2) {
      const c = m.c; if (m.d < 4 && c.w.h > 8) return ['Recule un peu', '']; if (m.tree) return ['Un arbre cache la façade, décale-toi', ''];
      const i = c.seen.findIndex(s => s < HOLD); if (i >= 0) { const low = c.seen.slice(0, i).every(s => s >= HOLD) && i > 0; if (low) return ['Lève doucement le téléphone', '']; return [c.seen.some(s => s >= HOLD) ? 'Baisse un peu le téléphone' : 'Vise la façade, sans bouger trop vite', '']; }
      return ['Continue à marcher le long de la façade', ''];
    }
    let b = null, s = 1e9; for (const c of L) if (this.level(c) < 2) { const d = hypot(c.x - x, c.z - z), a = turn(atan2(c.x - x, -(c.z - z)) - yaw), k = d + abs(a) * 9; if (k < s) { s = k; b = a; } }
    if (b === null) return ['Portion complète, avance', 'oui']; return abs(b) < .45 ? ['Avance encore', ''] : abs(b) > 2.3 ? ['Il manque la façade derrière toi', ''] : [b > 0 ? 'Tourne-toi vers la droite' : 'Tourne-toi vers la gauche', ''];
  }
  finished() { const out = []; for (const w of this.walls) for (const c of w.cells) if (this.level(c) === 2) out.push(c.id); return [...new Set([...this.done, ...out])]; }
  reset() { for (const w of this.walls) for (const c of w.cells) { c.seen.fill(0); c.from.length = 0; } }

  /* The street in miniature, turned like the camera: walls in red, orange, green. */
  draw(g, W, H, { x, z, yaw }) {
    const S = max(W, H) / 105, s = sin(yaw), c = cos(yaw), ox = W / 2, oz = H * .66, sq = .62, up = S * .55, X = (a, b) => ox + ((a - x) * c + (b - z) * s) * S, D = (a, b) => -(a - x) * s + (b - z) * c, Y = (a, b, h = 0) => oz + D(a, b) * S * sq - h * up;
    g.clearRect(0, 0, W, H); g.lineCap = 'round'; g.strokeStyle = '#5d6a76'; for (const r of this.roads) { if (hypot((r[0] + r[2]) / 2 - x, (r[1] + r[3]) / 2 - z) > 110 + hypot(r[2] - r[0], r[3] - r[1]) / 2) continue; g.lineWidth = r[4] * S * .8; g.beginPath(); g.moveTo(X(r[0], r[1]), Y(r[0], r[1])); g.lineTo(X(r[2], r[3]), Y(r[2], r[3])); g.stroke(); }
    const C = ['#f0503c', '#ffb02e', '#35c46a'], near = this.houses.filter(h => hypot(h.cx - x, h.cz - z) < 75 + h.r).sort((a, b) => D(a.cx, a.cz) - D(b.cx, b.cz)), tall = h => D(h.cx, h.cz) > 4 ? 2 : min(h.h, 16);
    for (const h of near) { const t = tall(h); for (const w of h.walls) for (const q of w.cells) { if (-w.nx * s + w.nz * c <= 0) continue; const ax = w.x + w.dx * q.f0, az = w.z + w.dz * q.f0, bx = w.x + w.dx * q.f1, bz = w.z + w.dz * q.f1; g.fillStyle = this.needs(q) ? C[this.level(q)] : '#6d7883'; g.beginPath(); g.moveTo(X(ax, az), Y(ax, az)); g.lineTo(X(bx, bz), Y(bx, bz)); g.lineTo(X(bx, bz), Y(bx, bz, t)); g.lineTo(X(ax, az), Y(ax, az, t)); g.fill(); }
      g.fillStyle = '#39444f'; g.beginPath(); for (let i = 0; i < h.p.length; i += 2) g.lineTo(X(h.p[i], h.p[i + 1]), Y(h.p[i], h.p[i + 1], t)); g.fill(); g.lineWidth = max(2, S * .9); for (const w of h.walls) for (const q of w.cells) if (this.needs(q)) { g.strokeStyle = C[this.level(q)]; g.beginPath(); g.moveTo(X(w.x + w.dx * q.f0, w.z + w.dz * q.f0), Y(w.x + w.dx * q.f0, w.z + w.dz * q.f0, t)); g.lineTo(X(w.x + w.dx * q.f1, w.z + w.dz * q.f1), Y(w.x + w.dx * q.f1, w.z + w.dz * q.f1, t)); g.stroke(); } }
    g.fillStyle = '#ffffff30'; g.beginPath(); g.moveTo(ox, oz); g.lineTo(ox - 17 * S, oz - 25 * S * sq); g.lineTo(ox + 17 * S, oz - 25 * S * sq); g.fill(); g.fillStyle = '#fff'; g.strokeStyle = '#14191e'; g.lineWidth = 2; g.beginPath(); g.arc(ox, oz, max(5, S * 1.6), 0, 7); g.fill(); g.stroke();
  }
}

/* Outside the game's map: streets, houses and trees of OpenStreetMap (Overpass), in the shape of city.json. */
export const HOME = { x0: -1540, x1: 780, z0: -1010, z1: 1310 }, SQUARE = .005;
// the square of about 500 m one stands in: only the square is ever asked for, never the exact place
export const square = (lat, lon) => [floor(lat / SQUARE), floor(lon / SQUARE)];
export const query = ([a, b]) => { const m = .0012, B = [a * SQUARE - m, b * SQUARE - m, (a + 1) * SQUARE + m, (b + 1) * SQUARE + m].map(v => v.toFixed(4)).join(','); return `[out:json][timeout:25];(way[building](${B});relation[building](${B});way[highway](${B});node[natural=tree](${B}););out geom;`; };
const WIDE = { motorway: 11, trunk: 12, primary: 13, secondary: 12, tertiary: 10.5, residential: 8.5, unclassified: 8, living_street: 6, pedestrian: 7 };
export function osm(d) {
  const out = [], flat = g => g.flatMap(p => local(p.lat, p.lon)), house = (g, t) => { const p = flat(g), n = p.length; if (n >= 8 && hypot(p[0] - p[n - 2], p[1] - p[n - 1]) < .1) p.length = n - 2; if (p.length < 6) return; const h = parseFloat(t.height), l = parseFloat(t['building:levels']); out.push({ t: 'b', y: h > 0 ? h : l > 0 ? l * 3.2 + 1 : /^(garage|garages|shed|carport)$/.test(t.building) ? 3 : 6.5, p, ...(t.building === 'roof' ? { c: 'roof' } : {}) }); };
  for (const e of d.elements ?? []) { const t = e.tags ?? {}; if (e.type === 'node') out.push({ t: 't', p: local(e.lat, e.lon) }); else if (t.building && e.type === 'relation') { for (const m of e.members ?? []) if (m.role === 'outer' && m.geometry) house(m.geometry, t); } else if (t.building && e.geometry) house(e.geometry, t); else if (t.highway && e.geometry) out.push({ t: 'r', c: t.highway, n: t.name ?? '', w: WIDE[t.highway] ?? 5, p: flat(e.geometry) }); }
  return out;
}

/* One file only: the path of the phone is added at the end of the video, in a box that players skip (mp4 "free", webm "Void"). Read by pipeline/film.py. */
export const MARK = 'BRISBANE-FILM1';
export function tail(track, mp4) {
  const d = new TextEncoder().encode(MARK + JSON.stringify(track)), n = d.length, o = new Uint8Array(n + (mp4 ? 8 : 9)), v = new DataView(o.buffer);
  if (mp4) { v.setUint32(0, n + 8); o.set([0x66, 0x72, 0x65, 0x65], 4); o.set(d, 8); } else { o[0] = 0xec; v.setUint32(1, 0x01000000); v.setUint32(5, n); o.set(d, 9); } return o;
}
