// Landmarks seen from Felix Street: Riparian Plaza, the Waterfront Brisbane site, both bridges.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, hash, Geo, inPoly, lam, patch } from './kit.js';
import { maker, HAND } from './felix.js';
const { sin, cos, min, max, PI, round, hypot, abs } = Math;

// facade overrides by building name: [style, colour]. 0 glass, 1 ribbon, 1.4 mirrored ribbon, 2 balconies, 3 punched windows
export const FACADE = {
  'The Star Grand': [1, '#d9dcdc'], "Queen's Wharf Tower 1": [1, '#d5d8d8'], "Queen's Wharf Residences": [2, '#d9dad6'], Casino: [0, '#8a8f8c'],
  'River Park Central': [2, '#ead79a'], 'River City Apartments': [2, '#e4d49c'], 'Four Points by Sheraton': [1, '#dcdcd8'],
  'Waterfront Place': [1.4, '#4a4643'], 'AMP Place': [0, '#c98f7d'], 'One One One Eagle St': [0, '#5d8fb4'], 'Blue Tower': [0, '#4d7c9c'], 'Riverside Centre': [1, '#dcd8cf'], 'Brisbane Skytower': [0, '#2f4352'], 'Aurora Tower': [2, '#cfcfc9'], 'Soleil Building': [2, '#c9ccca'], 'One William Street': [0, '#c9bb98'], 'Central Plaza 1': [1, '#b9a79c'], 'Central Plaza 2': [1, '#b9a79c'], 'Central Plaza 3': [1, '#b9a79c'], '180 Brisbane': [0, '#6f8791'], 'Admiralty Towers II': [2, '#d8cbb0'], 'Stamford Plaza': [3, '#d9c7a8'], 'The Port Office': [3, '#d8c49c'], 'Port Office Hotel': [3, '#cfc6b4'], 'RACQ House': [1, '#b7b1a6'], 'River Quarter': [0, '#5e7f88'], 'Bostonian Apartments': [3, '#a8604a'],
};
const beamGeo = (a, b, r, n = 5) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); return g.translate(...A.add(B).multiplyScalar(.5).toArray()); };

export function buildLandmarks({ scene, D, mesh, ways }) {
  const { begin, wall, edges, cap, flush, g } = maker({ scene, mesh });
  /* Riparian Plaza: open base, ribbed drum, white office grid, wavy balconies, mast */
  const [rx, rz, ry] = HAND.riparian, R = D.b.find(o => o.y === ry && inPoly(o, rx, rz));
  if (R) {
    begin(rx, rz, 26); const W = '#e9e8e4', y1 = 9, y2 = 50, y3 = 134, y4 = 141, top = 184;
    const [mx, mz] = edges(R, (w, i) => {
      w.box('stone', 0, w.L, 0, y1, -6, -5.7, '#5c5f60'); w.box('stone', -.1, w.L + .1, y1, y2, -.8, 0, W); for (let s = .5; s < w.L; s += 1.1) w.box('stone', s - .16, s + .16, y1, y2, 0, .35, W); if (w.L > 3) w.geo('stone', new THREE.CylinderGeometry(.7, .4, y1, 10), w.L / 2, y1 / 2, -1.2, W);
      w.pane('glass', 0, w.L, y2, y3, -.4, '#37444b'); const n = max(1, round(w.L / 2.4)); for (let k = 0; k <= n; k++) w.box('stone', max(0, k * w.L / n - .16), min(w.L, k * w.L / n + .16), y2, y3, -.5, .1, W); for (let y = y2; y <= y3; y += 3.82) w.box('stone', -.05, w.L + .05, y - .42, y + .42, -.5, .14, W);
      w.pane('glass', 0, w.L, y3, y4, -2.4, '#1f2528'); if (i % 2 === 0) w.box('stone', w.L / 2 - .5, w.L / 2 + .5, y3, y4, -1.4, -.4, W); w.pane('glass', 0, w.L, y4, top, -2.2, '#39474d'); w.box('stone', 0, w.L, y4, top, -5, -4.6, W);
      for (let l = 0, y = y4; y <= top; y += 3.5, l++) { const o = .5 + .9 * sin(l * 1.25 + i * .9); w.box('stone', -.1, w.L + .1, y - .16, y + .95, -2.4, o, W); }
    });
    cap(R, y3 + .3, W); g.stone.poly(R.p, null, top + .2, col('#8b8d8e'));
    g.stone.box(mx - 3, 96, mz + 2, 5, 184, 5, col(W)); g.stone.box(mx, top + 5, mz, 13, 10, 12, col(W)); const mast = (y, h, r, r2) => g.metal.add(new THREE.CylinderGeometry(r2, r, h, 12).translate(mx, y + h / 2, mz), col('#b9bfc3')); mast(top + 10, 14, 1.1, .8); mast(top + 24, 22, .5, .35); mast(top + 46, 20, .25, .08); for (const y of [16, 19, 22, 25]) mast(top + y, .5, 2.2, 2.2); g.light.add(new THREE.SphereGeometry(.7, 10, 8).translate(mx, top + 66, mz), col('#ff2a1c'));
  }
  /* Waterfront Brisbane construction site on Eagle Street */
  begin(50, -160, 45); const red = '#c2382c', con = '#a9a7a1';
  for (const [cx, cz, h, a] of [[58, -188, 92, 2.5], [38, -205, 70, 2.1]]) {
    const L = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let y = 0; y < h; y += 4) L.forEach(([p, q], i) => { const [r, s] = L[(i + 1) % 4], C = y > h - 14 && y < h - 5 ? red : '#e4e4e0'; g.metal.add(beamGeo([cx + p, y, cz + q], [cx + p, y + 4, cz + q], .11, 4), col(C)); g.metal.add(beamGeo([cx + p, y, cz + q], [cx + r, y + 4, cz + s], .06, 4), col(C)); g.metal.add(beamGeo([cx + p, y, cz + q], [cx + r, y, cz + s], .06, 4), col(C)); });
    g.metal.box(cx, h + 1.3, cz, 3.4, 2.4, 3.4, col(red), -a); const d = [cos(a), sin(a)], J = 46, jib = t => [cx + d[0] * (2 + t * J * .64), h + 2 + t * J * .77, cz + d[1] * (2 + t * J * .64)], off = [[-.7, 0], [.7, 0], [0, 1.3]].map(([p, q]) => [-d[1] * p - d[0] * q * .7, q * .7, d[0] * p - d[1] * q * .7]);
    for (let i = 0; i < 15; i++) { const A = off.map(o => jib(i / 15).map((v, k) => v + o[k])), B = off.map(o => jib((i + 1) / 15).map((v, k) => v + o[k])); A.forEach((p, k) => { g.metal.add(beamGeo(p, B[k], .1, 4), col(i > 11 ? red : '#e4e4e0')); g.metal.add(beamGeo(p, B[(k + 1) % 3], .055, 4), col(i > 11 ? red : '#e4e4e0')); }); }
    g.metal.box(cx - d[0] * 5, h + 2.4, cz - d[1] * 5, 6, 1.6, 2.4, col('#8a8d8f'), -a); const T = jib(1), A = [cx - d[0] * 4, h + 10, cz - d[1] * 4]; g.metal.add(beamGeo([cx, h + 2, cz], A, .16, 5), col(red)); g.metal.add(beamGeo(A, T, .05, 4), col('#333')); g.metal.add(beamGeo(T, [T[0], T[1] - 38, T[2]], .05, 4), col('#333')); g.light.add(new THREE.SphereGeometry(.5, 8, 6).translate(...T), col('#ff2a1c'));
  }
  g.stone.box(40, 13, -186, 17, 26, 20, col(con)); g.stone.box(40, 26.4, -186, 18.4, 2.4, 21.4, col('#e9e8e4')); g.stone.box(40, 24.7, -186, 18.5, .7, 21.5, col('#3b3e40')); for (let i = 0; i < 26; i++) g.metal.box(33 + hash(i) * 14, 28.6, -194 + hash(i + 40) * 16, .3 + hash(i + 7), 1.2 + 2 * hash(i + 3), .5, col(['#c2382c', '#d9a21f', '#e4e4e0', '#6d7174'][i % 4]));
  for (let i = 0; i < 12; i++) g.metal.add(new THREE.CylinderGeometry(1.1, 1.1, 8, 14).translate(46 + (i % 4) * 2.5, 5, -150 + Math.floor(i / 4) * 2.6), col('#d99a1c')).add(new THREE.ConeGeometry(1.1, 1, 14).translate(46 + (i % 4) * 2.5, 9.5, -150 + Math.floor(i / 4) * 2.6), col('#e9e8e4'));
  for (const [x, z, a, h] of [[64, -148, .5, 20], [66, -120, 2, 17], [34, -128, 4, 6]]) { g.metal.box(x, .7, z, 4.6, 1, 3.4, col('#2b2d2e'), a); g.metal.box(x, 2.3, z, 4.2, 2.2, 2.8, col('#dd8a1c'), a); g.metal.box(x + cos(a), 2.7, z - sin(a) * 1, 1.5, 2, 1.4, col('#20262a'), a); g.metal.add(beamGeo([x + 2 * cos(a), 2, z - 2 * sin(a)], [x + 5 * cos(a), h, z - 5 * sin(a)], .35, 6), col('#dd8a1c')); }
  const hoard = [[13, -221], [22, -122], [24, -88], [78, -95]]; for (let i = 0; i + 1 < hoard.length; i++) { const w = wall(...hoard[i], ...hoard[i + 1], 50, -160); for (let s = 0; s < w.L; s += 2.4) w.box('stone', s + .02, min(w.L, s + 2.38), 0, 2.4, -.05, .05, hash(s + i) < .72 ? '#e6e6e2' : '#2f6f8f'); for (let s = 1; s < w.L; s += 7) { w.box('stone', s - 1, s + 1, 0, .85, .45, .95, round(s) % 2 ? red : '#f0efe9'); w.box('light', s - .1, s + .1, 2.5, 2.6, -.1, .1, '#ffe6b8'); } }
  /* Kangaroo Point Bridge: single tall mast with fanned stays, green and gold at night */
  const kp = ways.filter(w => w.n === 'Kangaroo Point Bridge' && w.t === 'd').sort((a, b) => b.len - a.len)[0];
  if (kp) {
    begin(262, 122, 200); const i = 23 * 2, bx = kp.p[i], bz = kp.p[i + 1], dx = kp.p[i + 2] - bx, dz = kp.p[i + 3] - bz, L = hypot(dx, dz), nx = -dz / L, nz = dx / L, ox = bx + nx * 3.2, oz = bz + nz * 3.2, H = 95, tp = [ox - nx * 1, H, oz - nz * 1];
    g.metal.add(new THREE.CylinderGeometry(4.6, 3.6, 7, 6).translate(ox, 0, oz), col('#a8643c')); for (const s of [-1, 1]) for (let k = 0; k < 14; k++) { const a = k / 14, b = (k + 1) / 14, W = t => s * 3.4 * (1 - t) ** 1.2, P = t => [ox + dx / L * W(t), 3 + t * (H - 3), oz + dz / L * W(t)]; g.metal.add(beamGeo(P(a), P(b), .95 - .5 * a, 8), col('#e4e2da')); }
    for (let k = 2; k < 22; k++) for (const s of [-1, 1]) { const j = i + s * k * 2; if (j < 6 || j > kp.p.length - 4) continue; const y = kp.y[j / 2]; for (const q of [-1.4, 1.4]) g.metal.add(beamGeo([kp.p[j] + nx * q, y + .3, kp.p[j + 1] + nz * q], [tp[0], H * (.55 + .44 * k / 22), tp[2]], .055, 4), col('#dcdcd8')); }
    glowAt.push([ox, H * .52, oz, 7, H * 1.02, '#2fff6a', .55], [ox, 6, oz, 11, 12, '#ffb03a', .6]);
  }
  flush();
  /* Story Bridge: coloured lights along the chords, only visible at dusk and night */
  if (glowAt.length || STORY.length) {
    const p = [], c = [], sz = []; STORY.forEach(([x, y, z], i) => { const C = new THREE.Color().setHSL((z + 1000) / 460 * .8, 1, .5); p.push(x, y, z); c.push(C.r, C.g, C.b); }); void sz;
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const pt = new THREE.Points(G, new THREE.PointsMaterial({ size: 4.2, vertexColors: true, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, map: dot(), fog: false })); pt.frustumCulled = false; night.push([pt, .95]); scene.add(pt);
    for (const [x, y, z, w, h, k, o] of glowAt) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), color: k, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.position.set(x, y, z); s.scale.set(w * 2.4, h * 1.25, 1); night.push([s, o]); scene.add(s); }
  }
}
export const STORY = [], night = [], glowAt = [];
let _d; export const dot = () => _d ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.25, '#fffa'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
