// Mary Street, from Edward Street to George Street, after what is on record: heritage descriptions (Queensland Heritage Register, through Wikipedia)
// for the old warehouses, measured heights, and the Council's street plan for the footpaths and trees.
// Colours of the old fronts are only known where noted; the others are a guess to correct from photos.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { Geo, inPoly, groundY, hash, plain } from './kit.js';
import { maker, tex, signMat } from './felix.js';
const { min, max, round, hypot, PI, sin, cos } = Math;

export const MARY = { m169: [-65, 12, 13.7], m138: [-190, 60, 10.5], mooneys: [-200, 75, 12.1], youngs1: [-104, -44, 15], youngs2: [-98, -34, 15], youngs3: [-91, -26, 17.8], youngs4: [-81, -19, 16.6], spencer1: [-24, 58, 20], spencer2: [-18, 65, 20.6] };
const bricks = c => ['#93604a', '#8a6552', '#94705a', '#83604f'].includes(c);
export const find = (D, [x, z, y]) => D.b.find(o => Math.abs(o.y - y) < 1 && !o.m && inPoly(o, x, z));

/* the street itself: 20 m between the fronts, footpaths of 3.75 m, and rows of leopard trees */
export function prepare(D) {
  wharf(D);
  for (const o of D.r) if (o.n === 'Mary Street' && o.w > 10 && o.w < 12.5) o.w = 12.5;
  const A = [-95, 16], M = [-262, 161], B = [-425, 304]; let k = 0;
  for (const [p, q] of [[A, M], [M, B]]) { const L = hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L; for (const e of [-1, 1]) for (let s = 19 + (e > 0 ? 4 : 0); s < L - 17; s += 10.5) { const t = s + (hash(++k) - .5) * 3, x = p[0] + dx * t - dz * e * 7.35, z = p[1] + dz * t + dx * e * 7.35; if (hash(k + 90) < .10) continue; D.t.push({ t: 't', k: 4, y: 9.5 + 3 * hash(k + 40), p: [x, z] }); } }
}

/* Queen's Wharf. On record: four towers on a seven-storey podium, two curved hotel towers of 101 m on the river side, joined and ringed at the top by the Sky Deck, 100 m above William Street.
   Tower 1 and the residences: State LiDAR of May 2025 (167 and 228 m). The map data had the podium and both curved towers at 10.5 m. Which outline is which tower is deduced from shape and place. */
const QW = [[-430, 372, 30, 'Casino'], [-535, 400, 101, 'The Star Grand'], [-480, 451, 101, 'The Star Grand'], [-490, 315, 167, "Queen's Wharf Tower 1"], [-420, 404, 228, "Queen's Wharf Residences"]];
function wharf(D) { for (const [x, z, y, n] of QW) { const o = D.b.find(o => !o.m && inPoly(o, x, z)); if (o) { o.y = y; o.n ||= n; } } for (const o of D.b) if (o.y === 179.1) o.y = 222; } // One William Street, measured in May 2025
const DECK = [[-519, 344], [-531, 354], [-541, 364], [-548, 376], [-552, 389], [-552.5, 401], [-549, 415], [-543, 427], [-534, 440], [-523, 452], [-509, 461], [-495, 466], [-480, 467], [-466, 463], [-453, 455], [-439, 443.5]];
function skyDeck({ mesh }) {
  const g = new Geo(), gl = new Geo(), C = new THREE.CatmullRomCurve3(DECK.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = 72, G = groundY(-500, 440), c = k => new THREE.Color(k), Y = 100 + G, P = [];
  for (let i = 0; i <= n; i++) { const p = C.getPointAt(i / n), t = C.getTangentAt(i / n), s = Math.sign((p.x + 480) * -t.z + (p.z - 390) * t.x) || 1; P.push([p.x, p.z, -t.z * s, t.x * s]); }
  // section of the ring, from the tower side to the river side: [out, up]
  const S = [[-9, 0], [3, -.4], [4.6, .5], [4.6, 1.5], [-9, 1.5]], at = (p, [o, y]) => [p[0] + p[2] * o, Y + y, p[1] + p[3] * o], face = (G2, a, b, u, v, k) => { const A = at(a, u), B = at(b, u), E = at(b, v), F = at(a, v), N = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).cross(new THREE.Vector3(F[0] - A[0], F[1] - A[1], F[2] - A[2])).normalize(), o = (u[1] + v[1]) / 2 - .7, q = (u[0] + v[0]) / 2 + 2; if (N.x * a[2] * q + N.z * a[3] * q + N.y * o * 6 < 0) N.negate(); G2.quad(A, B, E, F, N.toArray(), c(k)); };
  for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1]; for (let k = 0; k < 5; k++) face(g, a, b, S[k], S[(k + 1) % 5], k === 3 ? '#b9b2a4' : '#e6e6e3'); face(gl, a, b, [4.4, 1.5], [4.4, 3.0], '#9cc0cc'); face(g, a, b, [4.32, 3.0], [4.5, 3.06], '#dcdcd8'); face(g, a, b, [-9, 4.9], [1.6, 5.3], '#e6e6e3'); face(g, a, b, [-9, 5.6], [1.6, 5.7], '#d8d8d4'); face(g, a, b, [1.6, 5.3], [1.6, 5.7], '#f0f0ec'); }
  mesh(g.build(), plain, true, true); mesh(gl.build(), glassy(), false, false);
}
const glassy = () => new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .35, side: THREE.DoubleSide, depthWrite: false });

// a front seen as a sheet of masonry with real openings: s along the wall, y above the footpath
export function front(w, G) {
    const mir = Math.sign(w.n[1] * (w.at(1, 0)[0] - w.at(0, 0)[0]) - w.n[0] * (w.at(1, 0)[1] - w.at(0, 0)[1])) || 1, F = {
      L: w.L, box: (m, a, b, y0, y1, o0, o1, c, br) => w.box(br ? 'brick' : m, a, b, y0 + G, y1 + G, o0, o1, c), geo: (m, g, s, y, o, c) => w.geo(m, g, s, y + G, o, c), pane: (m, a, b, y0, y1, o, c) => w.pane(m, a, b, y0 + G, y1 + G, o, c), pic: (m, s, y, o, a, b) => w.pic(m, s, y + G, o, a, b),
      // opening: { s, y, w, h, arch } where arch is the rise of the curved head (w / 2 = half circle)
      sheet(a, b, y0, y1, holes, c, o = 0, d = .38, glass = '#2f3a3e', frame = '#e9e4d8') {
        const S = new THREE.Shape([[a, y0], [b, y0], [b, y1], [a, y1]].map(([s, y]) => new THREE.Vector2((s) * mir, y))), path = (q, t, P) => { const x0 = (q.s - t / 2) * mir, x1 = (q.s + t / 2) * mir, top = q.y + q.h, r = q.arch || 0; P.moveTo(x0, q.y); P.lineTo(x1, q.y); P.lineTo(x1, top - r); if (r) for (let i = 1; i < 12; i++) { const u = i / 12, v = 1 - 2 * u; P.lineTo(q.s * mir + (x1 - x0) / 2 * v, top - r + r * Math.sqrt(max(0, 1 - v * v))); } P.lineTo(x0, top - r); P.closePath(); return P; };
        for (const q of holes) S.holes.push(path(q, q.w, new THREE.Path()));
        F.geo(bricks(c) ? 'brick' : 'stone', new THREE.ExtrudeGeometry(S, { depth: d, bevelEnabled: false }).translate(0, 0, -d), 0, 0, o, c);
        for (const q of holes) {
          if (q.open) continue; const l = q.s - q.w / 2, r = q.s + q.w / 2, t = q.y + q.h, z = o - d + .10; F.pane('glass', l, r, q.y, t, z, glass); const f = q.dark ? '#24282b' : frame, bar = (s0, s1, y0, y1) => F.box('stone', s0, s1, y0, y1, z, z + .07, f);
          bar(l, l + .07, q.y, t - (q.arch || 0) * .8); bar(r - .07, r, q.y, t - (q.arch || 0) * .8); bar(l, r, q.y, q.y + .08); if (!q.arch) bar(l, r, t - .08, t); bar(l, r, q.y + q.h * (q.shop ? .74 : .52), q.y + q.h * (q.shop ? .74 : .52) + .06); const n = q.n ?? (q.w > 1.5 ? 2 : 1); for (let i = 1; i < n; i++) bar(l + q.w * i / n - .035, l + q.w * i / n + .035, q.y, t - .05);
          if (!q.shop) F.box('stone', l - .10, r + .10, q.y - .13, q.y, o - .05, o + .10, q.sill || c);
        }
      },
      band: (y, h, out, c, a = 0, b = w.L) => { F.box('stone', a - .02, b + .02, y, y + h * .55, -.1, out * .55, c); F.box('stone', a - .05, b + .05, y + h * .55, y + h, -.1, out, c); },
      dentils: (y, a, b, out, c) => { for (let s = a + .15; s < b; s += .42) F.box('stone', s - .09, s + .09, y, y + .17, 0, out, c); },
      gable: (s, y, wd, h, c, o = .22) => { const T = (k, d) => F.geo('stone', new THREE.ExtrudeGeometry(new THREE.Shape([[-wd / 2 * k, 0], [wd / 2 * k, 0], [0, h * k]].map(p => new THREE.Vector2(...p))), { depth: d, bevelEnabled: false }).translate(0, 0, -.35), s, y, o, c); T(1, .35); const L = hypot(wd / 2, h), a = Math.atan2(h, wd / 2); for (const e of [-1, 1]) F.geo('stone', new THREE.BoxGeometry(L + .15, .15, .5).rotateZ(-e * a).translate(e * wd / 4, h / 2 + .06, -.10), s, y, o, c); },
      hood: (s, y, wd, h, c, o = .1) => { const S = new THREE.Shape(); S.moveTo(-wd / 2, 0); for (let i = 0; i <= 14; i++) { const v = -1 + 2 * i / 14; S.lineTo(wd / 2 * v, h * Math.sqrt(1 - v * v * .96)); } S.closePath(); F.geo('stone', new THREE.ExtrudeGeometry(S, { depth: .22, bevelEnabled: false }), s, y, o - .1, c); },
      ball: (s, y, r, c, o = 0) => { F.box('stone', s - r * .9, s + r * .9, y, y + r * .9, o - r * .9, o + r * .9, c); F.geo('stone', new THREE.SphereGeometry(r, 12, 10), s, y + r * 1.8, o, c); },
      urn: (s, y, c, o = -.05) => F.geo('stone', new THREE.LatheGeometry([[.16, 0], [.10, .08], [.07, .16], [.20, .36], [.23, .50], [.15, .60], [.17, .66], [.04, .74], [0, .84]].map(p => new THREE.Vector2(...p)), 12), s, y, o, c),
      rosette: (s, y, r, c, o = .1) => { F.geo('stone', new THREE.TorusGeometry(r, r * .3, 5, 14), s, y, o, c); F.geo('stone', new THREE.SphereGeometry(r * .5, 8, 6), s, y, o, c); },
      ribs: (s, wd, y0, y1, c, out = .12) => { F.box('stone', s - wd / 2, s + wd / 2, y0, y1, -.05, out, c); for (let y = y0 + .55; y < y1; y += .55) F.box('stone', s - wd / 2 - .001, s + wd / 2 + .001, y - .015, y + .015, out - .02, out + .004, '#a89f8c'); },
      name: (t, s, y, wd, h, c, k, o) => F.pic(signMat(tex(round(wd * 90), round(h * 90), (x, W, H) => { x.fillStyle = c; x.fillRect(0, 0, W, H); x.fillStyle = k; x.font = `600 ${H * .62}px Georgia,serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, W / 2, H * .54, W * .94); })), s, y, o, wd, h),
    }; return F;
  }
export function buildMary({ scene, D, mesh }) {
  const { begin, wall, cap, flush } = maker({ scene, mesh });
  const area2 = p => { let a = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return a; };
  // sides: the walls that face a street get `f(front, i)`, the others plain masonry. The roof sits at H.
  function house(key, H, side, roof, fronts, ridge = 0, twin = 1) {
    const o = find(D, MARY[key]); if (!o) return; const p = o.p, n = p.length / 2; let mx = 0, mz = 0, G = 0, lo = 1e9; for (let i = 0; i < n; i++) { mx += p[i * 2] / n; mz += p[i * 2 + 1] / n; const y = groundY(p[i * 2], p[i * 2 + 1]); lo = min(lo, y); } begin(mx, mz, 24);
    const at = i => [p[i * 2 % p.length], p[(i * 2 + 1) % p.length]], cw = area2(p) > 0;
    for (let i = 0; i < n; i++) {
      const [ax, az] = at(i), [bx, bz] = at(i + 1), L = hypot(bx - ax, bz - az); if (L < .1) continue; const nx = (cw ? 1 : -1) * (bz - az) / L, nz = (cw ? -1 : 1) * (bx - ax) / L, w = wall(ax, az, bx, bz, (ax + bx) / 2 - nx * 5, (az + bz) / 2 - nz * 5);
      const f = fronts[i]; if (f) { G = (groundY(ax + nx, az + nz) + groundY(bx + nx, bz + nz)) / 2 + .15; const F = front(w, G); w.box('stone', 0, L, lo - 1, G + .02, -.4, .02, side); f(F); w.box('room', .1, L - .1, G, G + .1, -3, -.4, '#3a3835'); } else w.box(bricks(side) ? 'brick' : 'stone', .12, L - .12, lo - .5, H + groundY(mx, mz), -.35, 0, side);
    }
    const Y = H + groundY(mx, mz); cap(o, Y - .5, roof);
    if (ridge) { const i = +Object.keys(fronts)[0], [ax, az] = at(i), [bx, bz] = at(i + 1), L = hypot(bx - ax, bz - az), t = [(bx - ax) / L, (bz - az) / L], inn = [mx - (ax + bx) / 2, mz - (az + bz) / 2], dl = inn[0] * -t[1] + inn[1] * t[0], d = [-t[1] * Math.sign(dl), t[0] * Math.sign(dl)], D2 = Math.abs(dl) * 1.75;
      for (let k = 0; k < twin; k++) { const s0 = L * k / twin + .3, s1 = L * (k + 1) / twin - .3, P = (s, q, y) => [ax + t[0] * s + d[0] * q, y, az + t[1] * s + d[1] * q], m = (s0 + s1) / 2; roofs.push([P(s0, 1, Y - .5), P(s0, D2, Y - .5), P(m, D2, Y + ridge), P(m, 1, Y + ridge)], [P(s1, 1, Y - .5), P(s1, D2, Y - .5), P(m, D2, Y + ridge), P(m, 1, Y + ridge)]); for (const q of [1, D2]) roofs.push([P(s0, q, Y - .5), P(s1, q, Y - .5), P(m, q, Y + ridge), P(m, q, Y + ridge)]); } }
  }
  const roofs = [];

  /* 169 Mary Street, corner of Edward Street, 1887: rendered, two equal halves of three bays, twin sashes above */
  { const C = '#e4d9c2', T = '#f0e8d6', side = '#8a6552';
    const bays = (F, n, halves) => { const st = F.L / n, H1 = 4.5, H2 = 8.5, H3 = 12.1, holes = []; for (let i = 0; i < n; i++) { const s = (i + .5) * st, door = halves && i === 1; holes.push(door ? { s, y: .05, w: 1.5, h: 3.3, arch: .5, shop: 1, dark: 1 } : { s, y: 1.15, w: 1.75, h: 2.35, n: 1 }); if (!door) holes.push({ s, y: .12, w: 1.3, h: .5, shop: 1, dark: 1, n: 4 }); for (const e of [-.58, .58]) holes.push({ s: s + e, y: H1 + .75, w: .88, h: 2.5, arch: .18 }, { s: s + e, y: H2 + .65, w: .88, h: 2.35, arch: .44 }); }
      F.sheet(0, F.L, 0, H3 + .3, holes, C); for (let i = 0; i <= n; i++) { const s = min(F.L - .28, max(.28, i * st)); F.ribs(s, i % 3 && halves ? .46 : .6, 0, H1 - .2, T, .16); F.box('stone', s - .22, s + .22, H1 + .35, H2 - .1, -.05, .13, T); F.box('stone', s - .22, s + .22, H2 + .35, H3, -.05, .13, T); F.box('stone', s - .30, s + .30, H2 - .35, H2 - .1, -.05, .19, T); F.box('stone', s - .30, s + .30, H3 - .3, H3, -.05, .19, T); }
      F.band(H1 - .2, .5, .34, T); F.band(H2 - .1, .42, .28, T); F.band(H3, .6, .5, T); F.dentils(H3 - .15, 0, F.L, .2, T); F.box('stone', 0, F.L, H3 + .5, 13.7, -.35, .05, C); F.box('stone', -.05, F.L + .05, 13.6, 13.8, -.4, .14, T);
      if (halves) for (const h of [0, 1]) { const s = F.L * (h * 2 + 1) / 4; F.gable(s, 13.75, st * 1.15, 1.25, T); for (const e of [-1, 1]) F.ball(s + e * st * .95, 13.8, .24, T); F.hood(s, 3.75, 2.1, .5, T); } else { F.gable(F.L / 2, 13.75, 4, 1.1, T); for (const s of [.4, F.L - .4]) F.ball(s, 13.8, .24, T); } };
    house('m169', 13.2, side, '#8b9094', { 2: F => bays(F, 6, 1), 3: F => bays(F, 4, 0) }, 1.2, 2); }

  /* 138 Mary Street, 1901, spirits store of the Perkins brewery: one tall storey on a half basement, painted cream (recorded), two halves of three arches */
  { const C = '#efe4c4', T = '#f7efd8', L0 = 1.55;
    house('m138', 7.6, '#94705a', '#8b9094', { 2: F => { const h = F.L / 2, holes = []; for (const k of [0, 1]) for (let i = 0; i < 3; i++) { const s = k * h + h * (i + .5) / 3 * .94 + h * .03, d = i === 1 || (k === 0 && i === 2); holes.push(d ? { s, y: .25, w: 1.55, h: 5.0, arch: .77, shop: 1 } : { s, y: L0 + .55, w: 1.55, h: 3.7, arch: .77 }); if (!d) holes.push({ s, y: .35, w: 1.1, h: .7, shop: 1, dark: 1, n: 3 }); }
      F.sheet(0, F.L, 0, 6.6, holes, C); for (let y = .36; y < L0; y += .36) F.box('stone', 0, F.L, y - .012, y + .012, -.02, .006, '#b9ad8e'); F.box('stone', -.03, F.L + .03, L0, L0 + .16, -.1, .1, T);
      for (const q of holes) if (q.h > 3) { F.geo('stone', new THREE.TorusGeometry(.92, .12, 6, 20, PI), q.s, q.y + q.h - .77, .03, T); F.box('stone', q.s - .13, q.s + .13, q.y + q.h - .02, q.y + q.h + .36, 0, .15, T); }
      for (const s of [.25, h - .25, h + .25, F.L - .25]) F.box('stone', s - .23, s + .23, L0 + .16, 6.2, -.05, .13, T); F.dentils(6.22, 0, F.L, .2, T); F.band(6.38, .42, .42, T); F.box('stone', 0, F.L, 6.7, 7.75, -.35, .02, C); F.box('stone', -.04, F.L + .04, 7.7, 7.9, -.4, .16, T);
      for (const k of [0, 1]) { const s = h * (k + .5); F.gable(s, 7.88, 3.4, 1.15, T); for (const e of [-1, 1]) { F.box('stone', s + e * 1.6 - .14, s + e * 1.6 + .14, 7.2, 7.9, 0, .24, T); F.geo('stone', new THREE.CylinderGeometry(.14, .14, .28, 10).rotateZ(PI / 2), s + e * 1.6, 7.2, .14, T); } } } }, 1.1, 2); }

  /* Mooneys Building, 130 Mary Street, 1883: two rendered storeys on a basement, three arches a floor in each half; side walls of Brisbane tuff */
  { const C = '#e9e3d6', T = '#f6f2e9', W = '#a8968a';
    house('mooneys', 10.6, W, '#8b9094', { 2: F => { const h = F.L / 2, H1 = 5.3, H2 = 9.6, holes = []; for (const k of [0, 1]) for (let i = 0; i < 3; i++) { const s = k * h + h * (i + .5) / 3 * .92 + h * .04; holes.push(i === 1 ? { s, y: .2, w: 1.5, h: 4.2, arch: .75, shop: 1 } : { s, y: 1.35, w: 1.5, h: 3.05, arch: .75 }, { s, y: H1 + .85, w: 1.4, h: 2.75, arch: .7 }); if (i !== 1) holes.push({ s, y: .2, w: 1.1, h: .6, shop: 1, dark: 1, n: 3 }); }
      F.sheet(0, F.L, 0, H2 + .2, holes, C); for (const q of holes) if (q.arch) { F.geo('stone', new THREE.TorusGeometry(q.w / 2 + .13, .10, 6, 20, PI), q.s, q.y + q.h - q.arch, .03, T); F.box('stone', q.s - .12, q.s + .12, q.y + q.h, q.y + q.h + .34, 0, .15, T); }
      for (const s of [.24, h - .24, h + .24, F.L - .24]) { F.ribs(s, .44, 0, H1 - .2, T, .14); F.box('stone', s - .2, s + .2, H1 + .4, H2 - .1, -.05, .13, T); F.box('stone', s - .28, s + .28, H2 - .35, H2 - .1, -.05, .2, T); F.rosette(s, H2 - .7, .13, T, .13); }
      F.band(H1 - .2, .5, .32, T); F.box('stone', 0, F.L, H1 + .55, H1 + .7, -.05, .1, T); F.band(H2, .55, .46, T); F.dentils(H2 - .16, 0, F.L, .2, T); F.box('stone', 0, F.L, H2 + .5, H2 + 1.35, -.35, .03, C); F.box('stone', -.04, F.L + .04, H2 + 1.3, H2 + 1.48, -.4, .15, T);
      for (const k of [0, 1]) { const s = h * (k + .5); F.gable(s, H2 + 1.45, 3, 1.05, T); F.rosette(s, H2 + 1.8, .2, T, .24); for (const e of [-1, 1]) F.urn(s + e * (h / 2 - .35), H2 + 1.48, T); } } }, 1.2, 2); }

  /* Youngs Building, 93-103 Edward Street, 1910: face brick with rendered bands, four bays of about the same width, a curved corner on Mary Street */
  { const B = '#93604a', R = '#ddd0b6', H1 = 4.6, H2 = 9.0, top = 13.4;
    const shopf = (F, a, b) => [{ s: a + (b - a) * .25, y: .45, w: (b - a) * .36, h: 3.1, shop: 1, dark: 1, n: 2 }, { s: a + (b - a) * .5, y: .05, w: (b - a) * .10 + .5, h: 3.5, shop: 1, dark: 1, n: 2 }, { s: a + (b - a) * .75, y: .45, w: (b - a) * .36, h: 3.1, shop: 1, dark: 1, n: 2 }];
    const strings = (F, a = 0, b = F.L) => { F.box('stone', a, b, H1 - .35, H1 + .1, -.05, .16, R); F.box('stone', a, b, H1 + .75, H1 + .98, -.05, .10, R); };
    const outer = F => { const L = F.L, a = L * .16, b = L * .84, st = (b - a) / 3, holes = shopf(F, a * .7, L - a * .7); for (let i = 0; i < 3; i++) { const s = a + (i + .5) * st; holes.push({ s, y: H1 + 1, w: st * .66, h: 2.6, sill: R }, { s, y: H2 + .25, w: st * .66, h: 2.35, sill: R }, { s, y: H2 + 2.95, w: st * .56, h: .55, arch: st * .28 > .5 ? .5 : st * .28, shop: 1 }); }
      F.sheet(0, L, 0, top, holes, B); strings(F); F.box('stone', a, b, H2 + 2.62, H2 + 2.84, -.05, .1, R); for (const [p, q] of [[0, a - .2], [b + .2, L]]) { F.box('stone', p, q, H1 + .1, top + .7, -.35, .16, B, 1); F.box('stone', p - .04, q + .04, top + .7, top + .92, -.4, .26, R); F.box('stone', p, q, H2 + 2.62, H2 + 2.84, 0, .22, R); }
      F.hood(L / 2, top, b - a, 1.35, B, .02); F.geo('stone', new THREE.TorusGeometry(1.2, .10, 6, 22, PI).scale((b - a) / 2.4, 1.1, 1), L / 2, top + .05, .12, R); F.box('stone', a, b, top - .1, top + .1, -.3, .16, R); };
    const inner = F => { const L = F.L, a = L * .14, b = L * .86, w = (b - a) * .94, s = L / 2, r = 1.15, y0 = H2 + .3, h = 3.55; const holes = shopf(F, a * .6, L - a * .6); for (const e of [-.3, 0, .3]) holes.push({ s: s + e * w * 1.08, y: H1 + 1, w: w * .28, h: 2.7, sill: R }); holes.push({ s, y: y0, w, h, arch: r, n: 4, sill: R });
      F.sheet(0, L, 0, top, holes, B); strings(F); for (let i = 0; i <= 14; i++) { const v = PI * i / 14, x = cos(v) * (w / 2 + .22), y = y0 + h - r + sin(v) * (r + .22); F.geo('stone', new THREE.BoxGeometry(.32, .48, .12).rotateZ(Math.atan2(sin(v) * r, cos(v) * w / 2) - PI / 2), s + x, y, .05, i % 2 ? B : R); }
      for (const [p, q] of [[0, a - .25], [b + .25, L]]) { F.box('stone', p, q, H1 + .1, top + .55, -.35, .16, B, 1); F.box('stone', p - .04, q + .04, top + .55, top + .75, -.4, .26, R); } F.box('stone', 0, L, top - .05, top + .2, -.35, .15, R); };
    house('youngs1', top, B, '#8d8a84', { 1: outer }); house('youngs2', top, B, '#8d8a84', { 1: inner }); house('youngs3', top, B, '#8d8a84', { 1: inner });
    house('youngs4', top, B, '#8d8a84', { 1: outer, 2: F => { const L = F.L, e = 3.4, n = 6, st = (L - e) / n, holes = [{ s: e / 2, y: .5, w: 1.5, h: 3, shop: 1, dark: 1 }, { s: e / 2, y: H1 + 1, w: 1.3, h: 2.6, sill: R }, { s: e / 2, y: H2 + .25, w: 1.3, h: 2.9, arch: .3, sill: R }];
      for (let i = 0; i < n; i++) { const s = e + (i + .5) * st; holes.push({ s, y: H2 + .3, w: st * .74, h: 3.2, arch: .9, n: 3, sill: R }, { s, y: .15, w: st * .5, h: .55, shop: 1, dark: 1, n: 3 }); for (const q of [-.21, .21]) holes.push({ s: s + q * st, y: H1 + 1, w: st * .30, h: 2.6, sill: R }, { s: s + q * st, y: 1.25, w: st * .30, h: 2.4, sill: R }); }
      F.sheet(0, L, 0, top, holes, B); F.box('stone', 0, L, H1 - .35, H1 + .1, -.05, .12, R); F.box('stone', 0, e, H1 + .1, top + .7, -.35, .001, B); F.box('stone', 0, e, top + .6, top + .85, -.4, .2, R); F.box('stone', e, L, top - .05, top + .2, -.35, .14, R); } }); }

  /* Spencers Building, 45-51 Edward Street: a pair of the same four-storey fronts, brick now painted, rendered base cut like stone */
  { const C = '#d9cdb4', T = '#eee6d3', B = '#83604f', H = [5.0, 9.1, 13.1], top = 16.9;
    const f = F => { const L = F.L, st = (L - 1) / 3, holes = []; for (let i = 0; i < 3; i++) { const s = .5 + (i + .5) * st; holes.push({ s, y: i === 2 ? .05 : .7, w: st * .72, h: i === 2 ? 4.0 : 3.35, arch: st * .3, shop: 1, dark: 1, n: 2 }); for (const k of [0, 1]) holes.push({ s, y: H[k] + .75, w: st * .56, h: 2.75, arch: st * .28, n: 2 }); holes.push({ s, y: H[2] + .7, w: st * .56, h: 2.5, arch: .28, n: 2 }); F.hood(s, H[2] + 3.32, st * .78, .3, T, .12); }
      F.sheet(0, L, 0, top, holes, C); for (let i = 0; i <= 3; i++) { const s = min(L - .25, max(.25, .5 + i * st)); F.ribs(s, .42, 0, H[0] - .2, T, .14); F.box('stone', s - .2, s + .2, H[0] + .3, top - .5, -.05, .15, C); for (const q of [-.12, .12]) F.box('stone', s + q - .07, s + q + .07, top - .55, top, 0, .36, T); if (i % 3 === 0) for (const y of H) for (let j = 0; j < 7; j++) F.box('stone', s - .13, s + .13, y + .62 + j * .42, y + .92 + j * .42, .1, .19, T); }
      F.band(H[0] - .2, .5, .3, T); for (const k of [1, 2]) F.box('stone', 0, L, H[k] - .05, H[k] + .2, -.05, .2, T); F.band(top, .55, .6, T); F.box('stone', 0, L, top + .5, top + 1.5, -.35, .03, C); F.box('stone', -.03, L + .03, top + 1.42, top + 1.6, -.4, .15, T); F.gable(L / 2, top + 1.58, 3.1, 1.1, T); F.gable(L / 2, H[0] + .28, 2.4, .7, T, .16);
      F.box('metal', .1, L - .1, 3.85, 4.05, .05, 2.6, '#3f474b'); F.box('metal', .1, L - .1, 3.75, 4.2, 2.5, 2.65, '#59636a'); };
    house('spencer1', 18.3, B, '#8b9094', { 1: f }, 1.3); house('spencer2', 18.3, B, '#8b9094', { 0: f }, 1.3); }
  // corrugated iron roofs behind the parapets
  { const g = new Geo(), c = new THREE.Color('#9aa0a2'), V = (a, b) => new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); for (const [a, b, d, e] of roofs) { const n = V(a, b).cross(V(a, d)).normalize(); if (n.y < -.01) n.negate(); g.quad(a, b, d, e, n.toArray(), c); g.quad(a, b, d, e, n.clone().negate().toArray(), c); } if (g.p.length) mesh(g.build(), plain, true, true); }
  flush(); skyDeck({ mesh });
}
