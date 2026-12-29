// The two cars you can drive, the traffic body, driving physics and the engine sound.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { makeMoto, leanOf } from './moto.js';
import { col, clamp, Geo, project, pbr, lam, patch } from './kit.js';
const { hypot, sin, cos, atan2, min, max, abs, PI, sign, sqrt, exp } = Math;

/* ---------- lofted bodywork: +z is the front, x = -.. is the driver's side ---------- */
const curve = P => v => { if (v <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (v <= P[i][0]) { const [a, b] = P[i - 1], [c, d] = P[i], p0 = P[max(0, i - 2)], p3 = P[min(P.length - 1, i + 1)], t = (v - a) / (c - a), m0 = (d - p0[1]) / (c - p0[0] || 1) * (c - a), m1 = (p3[1] - b) / (p3[0] - a || 1) * (c - a), T = t * t, U = T * t; return (2 * U - 3 * T + 1) * b + (U - 2 * T + t) * m0 + (3 * T - 2 * U) * d + (U - T) * m1; } return P.at(-1)[1]; };
function loft(zs, ring, pick, out) {          // ring(z) = half section from the sill (first) to the centre line (last)
  const R = zs.map(z => { const h = ring(z); return [...h.map(([x, y]) => [x, y, z]), ...h.slice(0, -1).reverse().map(([x, y]) => [-x, y, z])]; }), n = R[0].length, h = (n + 1) / 2;
  const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.Float32BufferAttribute(R.flat(2), 3)); for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j + 1 < n; j++) { const a = i * n + j, b = a + 1, c = a + n, d = c + 1; ix.push(a, b, c, b, d, c); }
  g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal.array, P = R.flat();
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j + 1 < n; j++) {
    const jj = j < h - 1 ? j : n - 2 - j, k = pick((zs[i] + zs[i + 1]) / 2, jj, i); if (!k) continue; const [m, c] = k, q = [i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j], C = col(c);
    for (const t of [[0, 1, 2], [0, 2, 3]]) for (const v of t) { const e = q[v]; out[m].v(P[e], [N[e * 3], N[e * 3 + 1], N[e * 3 + 2]], C); }
  }
}
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const SPEC = {
  mx5: { pull: 0, L: 3.915, hw: .867, front: 1.205, rear: -1.105, R: .315, track: .75, eye: [-.36, 1.07, -.36], acc: 6.2, vmax: 50, grip: 17, red: 7200,
    hump: .06, top: curve([[-1.957, .62], [-1.9, .775], [-1.75, .855], [-1.3, .885], [-.86, .875], [-.2, .845], [.5, .872], [.95, .815], [1.45, .70], [1.8, .575], [1.957, .47]]), w: curve([[-1.957, .60], [-1.85, .745], [-1.55, .835], [-1.1, .867], [-.35, .832], [.4, .832], [1.15, .867], [1.55, .815], [1.82, .68], [1.957, .50]]), low: .17, cock: [-.86, .52, 5], door: [-.70, .50] },
  gr: { pull: .6, L: 4.408, hw: .925, front: 1.33, rear: -1.31, R: .335, track: .80, eye: [-.37, 1.2, -.12], acc: 7.6, vmax: 56, grip: 19, red: 6800,
    top: curve([[-2.204, .72], [-2.14, .98], [-1.9, 1.05], [-1, 1.02], [.6, 1.0], [1.0, .985], [1.5, .915], [1.95, .80], [2.12, .66], [2.204, .52]]), w: curve([[-2.204, .72], [-2.05, .845], [-1.75, .905], [-1.3, .925], [-.75, .872], [.6, .872], [1.3, .925], [1.75, .885], [2.05, .77], [2.204, .60]]), low: .17, hump: .03, cabin: [-1.8, 1.0], door: [-.93, .02, .80] },
};
const M = {
  paint: c => pbr({ color: c, vertexColors: true, roughness: .34, metalness: .35, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.1, side: THREE.DoubleSide }),
  dark: pbr({ roughness: .75, side: THREE.DoubleSide }), get shell() { return this.dark; }, get shellGlass() { return this.glass; }, get inside() { return this.dark; }, glass: pbr({ roughness: .04, metalness: .2, envMapIntensity: 1.3 }), chrome: pbr({ roughness: .18, metalness: .95, envMapIntensity: 1.2 }), clear: pbr({ roughness: .03, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, envMapIntensity: 1.5 }),
  head: patch(lam(), { key: 'head', color: 'glow=diffuseColor.rgb*mix(.55,3.,uNight);' }), tail: patch(lam(), { key: 'tail', color: 'glow=diffuseColor.rgb*mix(.35,1.5,uNight);' }),
};
function wheel(R, gold) {
  const g = { dark: new Geo(), chrome: new Geo() }, side = q => q.rotateZ(PI / 2), rim = gold || '#c9ccd0';
  g.dark.add(side(new THREE.CylinderGeometry(R, R, .2, 36, 1, true)), col('#17181a')); g.dark.add(new THREE.TorusGeometry(R - .035, .036, 8, 36).rotateY(PI / 2).translate(-.1, 0, 0), col('#1a1b1d')); g.dark.add(new THREE.TorusGeometry(R - .035, .036, 8, 36).rotateY(PI / 2).translate(.1, 0, 0), col('#1a1b1d')); g.dark.add(side(new THREE.CylinderGeometry(R - .07, R - .07, .1, 24)), col('#0c0d0e')); g.chrome.add(side(new THREE.CylinderGeometry(R * .55, R * .55, .13, 24)), col('#6d7073'));
  for (const s of [-1, 1]) { g.chrome.add(new THREE.TorusGeometry(R - .075, .014, 8, 36).rotateY(PI / 2).translate(s * .105, 0, 0), col(rim)); for (let i = 0; i < 10; i++) g.chrome.add(new THREE.BoxGeometry(.02, R - .1, .03).translate(s * .1, (R - .1) / 2, 0).rotateX(floorSpoke(i)), col(rim)); g.chrome.add(side(new THREE.CylinderGeometry(.045, .045, .03, 14)).translate(s * .108, 0, 0), col(rim)); }
  return g;
}
const floorSpoke = i => Math.floor(i / 2) * 2 * PI / 5 + (i % 2 ? .13 : -.13);
function parts(S, kind, lite) {
  const o = { paint: new Geo(), dark: new Geo(), glass: new Geo(), chrome: new Geo(), clear: new Geo(), head: new Geo(), tail: new Geo(), shell: new Geo(), shellGlass: new Geo(), inside: new Geo() }, H = S.L / 2, W = '#ffffff', aR = S.R + .055, arch = z => { const d = min(abs(z - S.front), abs(z - S.rear)); return d < aR ? S.R + sqrt(aR * aR - d * d) : 0; };
  const E = H - .07, cap = [.3, .6, .82, .95, 1].map(q => E + .07 * q);
  const zs = [...new Set([...steps(-E, E, lite ? 26 : 84), ...cap, ...cap.map(q => -q), ...[S.front, S.rear].flatMap(q => [q - aR, q - aR + .001, q + aR - .001, q + aR]), ...(S.cock ? S.cock.slice(0, 2) : [])])].sort((a, b) => a - b), f = [0, .10, .36, .62, .80, .915, .975, 1, 1.012, 1.02], fx = [.93, .985, 1, .985, .955, .90, .82, .66, .36, 0];
  const ring = z0 => {
    const q = max(0, (abs(z0) - E) / .07), k0 = sqrt(max(0, 1 - q * q)), z = clamp(z0, -E, E), t = S.top(z), w = S.w(z), b = S.low + .10 * max(0, abs(z) - H + .35) / .35, a = arch(z), my = b + (t - b) * .5;
    const hump = S.hump * (exp(-(((z - S.front) / .36) ** 2)) + exp(-(((z - S.rear) / .36) ** 2))), waist = 1 - .035 * exp(-((z / .75) ** 2));
    return f.map((k, j) => { const y = max(b + (t - b) * k + (j > 4 && j < 8 ? hump * (j === 7 ? .8 : 1) : 0), j < 7 ? min(a, t - .02) : 0); return [w * fx[j] * (j === 2 ? waist : 1) * k0, my + (y - my) * k0]; });
  };
  loft(zs, ring, (z, j) => S.cock && z > S.cock[0] && z < S.cock[1] && j >= 7 ? null : S.cabin && z > S.cabin[0] && z < S.cabin[1] && j >= 7 ? null : j === 0 ? ['dark', '#17181a'] : ['paint', W], o);
  if (!lite) for (const s of [-1, 1]) {        // panel gaps drawn on the skin itself
    const at = (z, k) => { const h = ring(z); for (let j = 1; j < h.length; j++) if (f[j] >= k) { const u = (k - f[j - 1]) / (f[j] - f[j - 1]); return [s * (h[j - 1][0] + (h[j][0] - h[j - 1][0]) * u + .001), h[j - 1][1] + (h[j][1] - h[j - 1][1]) * u, z]; } }, ks = [.1, .24, .36, .5, .62, .72, .80, .86, .915, .955];
    for (const z of S.door) strip(o, 'dark', ks.map(k => at(z, k)), .007, '#0d0e0f'); strip(o, 'dark', steps(S.door[0], S.door.at(-1), 10).map(z => at(z, .1)), .007, '#0d0e0f');
    const hood = S.cock ? .60 : .98; strip(o, 'dark', steps(hood, S.front + .42, 12).map(z => at(z, .975)), .006, '#0d0e0f');
  }
  for (const s of [-1, 1]) for (const z of [S.front, S.rear]) o.dark.add(new THREE.CylinderGeometry(aR, aR, .34, 24, 1, true).rotateZ(PI / 2).translate(s * (S.hw - .24), S.R, z), col('#0b0c0d')).add(new THREE.CircleGeometry(aR, 24).rotateY(s * PI / 2).translate(s * (S.hw - .4), S.R, z), col('#0b0c0d'));
  o.dark.box(0, S.low + .02, 0, S.hw * 1.6, .06, S.L * .86, col('#111'));
  return o;
}
const strip = (o, m, pts, w, c) => { for (let i = 0; i + 1 < pts.length; i++) { const A = new THREE.Vector3(...pts[i]), B = new THREE.Vector3(...pts[i + 1]), L = A.distanceTo(B), q = new THREE.BoxGeometry(w, w, L + w * .6); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), B.clone().sub(A).normalize())); q.translate(...A.add(B).multiplyScalar(.5).toArray()); o[m].add(q, col(c)); } };
const plateTex = t => { const c = document.createElement('canvas'); c.width = 256; c.height = 80; const x = c.getContext('2d'); x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, 256, 80); x.strokeStyle = '#7a2030'; x.lineWidth = 5; x.strokeRect(3, 3, 250, 74); x.fillStyle = '#7a2030'; x.font = '700 52px Figtree,Arial'; x.textAlign = 'center'; x.fillText(t, 128, 58); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; return m; };

function mx5() {
  const S = SPEC.mx5, o = parts(S, 'mx5'), H = S.L / 2, both = f => [-1, 1].forEach(f);
  // cockpit
  const [z0, z1] = S.cock; o.dark.box(0, .33, (z0 + z1) / 2, 1.24, .06, z1 - z0, col('#1b1c1e')); both(s => o.dark.box(s * .575, .6, (z0 + z1) / 2, .05, .62, z1 - z0, col('#202124'))); o.dark.box(0, .62, z0 + .02, 1.16, .60, .05, col('#202124')); o.dark.box(0, .74, z1 - .10, 1.14, .24, .26, col('#1d1e20')); o.dark.box(0, .55, -.05, .2, .36, .95, col('#232427')); o.chrome.add(new THREE.SphereGeometry(.028, 12, 8).translate(0, .81, .1), col('#ddd')); o.chrome.add(new THREE.CylinderGeometry(.009, .009, .12, 8).translate(0, .75, .1), col('#aaa'));
  both(s => { const x = s * .36, L = '#1c1d1f'; o.dark.add(new THREE.CapsuleGeometry(.11, .28, 5, 12).rotateX(PI / 2).scale(2, .8, 1).translate(x, .46, -.28), col(L)); o.dark.add(new THREE.CapsuleGeometry(.10, .42, 5, 12).scale(2, 1, .8).rotateX(-.22).translate(x, .76, -.62), col(L)); o.dark.add(new THREE.CapsuleGeometry(.07, .05, 5, 10).scale(1.7, 1, .8).translate(x, 1.06, -.70), col(L)); both(q => o.dark.add(new THREE.CapsuleGeometry(.05, .4, 4, 8).rotateX(-.22).translate(x + q * .18, .74, -.58), col('#101112'))); o.chrome.add(new THREE.TorusGeometry(.15, .022, 8, 20, PI).scale(1.05, 1.15, 1).translate(x, .93, -.84), col('#2a2c2e')); });
  const wx = -.36; o.dark.add(new THREE.TorusGeometry(.165, .017, 10, 28).rotateX(-.42).translate(wx, .83, .16), col('#151617')); for (const a of [PI / 2 * 3, 0.15, PI - .15]) o.dark.add(new THREE.BoxGeometry(.15, .03, .015).translate(.075, 0, 0).rotateZ(a).rotateX(-.42).translate(wx, .83, .16), col('#2b2d2f')); o.dark.add(new THREE.CylinderGeometry(.05, .05, .03, 16).rotateX(PI / 2 - .42).translate(wx, .83, .16), col('#222')); for (const q of [-.13, 0, .13]) o.chrome.add(new THREE.CylinderGeometry(.06, .06, .02, 18).rotateX(PI / 2 - .3).translate(wx + q, .9, .30), col('#3a3d40')); both(s => o.chrome.add(new THREE.CylinderGeometry(.05, .05, .03, 16).rotateX(PI / 2).translate(s * .5 , .78, .275), col('#b9bdc0')));
  // windscreen
  const wb = .66, wt = .55, yb = .875, yt = 1.215, zb = .54, zt = .10; o.clear.quad([-wb, yb, zb], [wb, yb, zb], [wt, yt, zt], [-wt, yt, zt], [0, .8, .6], col('#bcd3d8')); strip(o, 'dark', [[-wb, yb - .02, zb], [-wt, yt, zt], [wt, yt, zt], [wb, yb - .02, zb]], .045, '#141516'); strip(o, 'dark', [[-wb, yb, zb + .02], [wb, yb, zb + .02]], .03, '#141516'); o.dark.box(0, 1.15, .17, .2, .055, .03, col('#101112'));
  both(s => { o.dark.add(new THREE.SphereGeometry(.1, 14, 10).scale(1.05, .68, .62).translate(s * .93, .95, .37), col('#141516')); o.chrome.box(s * .93, .965, .315, .15, .09, .012, col('#cfd6da')); o.dark.box(s * .85, .92, .39, .1, .025, .05, col('#111'));
    // slim headlights, round tail lights, twin exhausts on one side
    const hz = 1.70, hx = .60; o.dark.add(new THREE.BoxGeometry(.33, .075, .18).rotateY(s * .62).rotateX(.25).translate(s * hx, .585, hz), col('#0d0e0f')); o.head.add(new THREE.BoxGeometry(.24, .03, .02).rotateY(s * .62).translate(s * (hx + .02), .585, hz + .095), col('#f4f8ff')); o.head.add(new THREE.SphereGeometry(.034, 12, 8).translate(s * (hx - .06), .585, hz + .115), col('#ffffff'));
    o.dark.add(new THREE.CylinderGeometry(.088, .088, .05, 22).rotateX(PI / 2).translate(s * .50, .70, -1.945), col('#1b0606')); o.tail.add(new THREE.TorusGeometry(.062, .015, 8, 24).translate(s * .50, .70, -1.975), col('#ff2412')); o.tail.add(new THREE.BoxGeometry(.10, .03, .03).rotateY(s * .75).translate(s * .625, .70, -1.905), col('#ff2412')); o.dark.box(s * .69, .862, -.17, .05, .03, 1.34, col('#141516')); });
  for (const x of [.42, .53]) o.chrome.add(new THREE.CylinderGeometry(.04, .04, .14, 16, 1, true).rotateX(PI / 2).translate(x, .27, -1.94), col('#dcdfe2')); o.dark.box(0, .38, 1.95, .80, .16, .06, col('#0c0d0e')); o.dark.box(0, .245, 1.9, 1.15, .035, .16, col('#17181a')); o.dark.box(0, .29, -1.93, 1.05, .13, .06, col('#141516')); o.chrome.add(new THREE.TorusGeometry(.045, .006, 6, 20).scale(1.2, .85, 1).translate(0, .545, 1.952), col('#e6e9ec')); return finish(o, S, '#8f866f', 'MX5-CAB', '#17181a', .55);
}
function hatch(S, o, body) {                    // glasshouse of the five-door
  const roof = curve([[-2.1, 1.05], [-1.93, 1.27], [-1.68, 1.385], [-1.3, 1.43], [-.7, 1.465], [-.1, 1.47], [.25, 1.42], [.65, 1.23], [1.08, .99]]), bw = curve([[-2.1, .70], [-1.7, .80], [-1, .835], [.4, .83], [1.08, .74]]), zs = [...steps(-2.1, 1.08, body ? 14 : 44), -1.62, -1.5, -.62, -.50, .42, .5].sort((a, b) => a - b);
  loft(zs, z => { const r = roof(z), b = bw(z), y0 = S.top(z) - .04, h = r - y0, t = .60 * min(1, h / .3) + b * (1 - min(1, h / .3)); return [[b, y0], [b * .975, y0 + h * .1], [b + (t - b) * .55, y0 + h * .5], [t + .035, y0 + h * .86], [t - .02, y0 + h * .955], [t * .7, r], [0, r + .008]]; },
    (z, j) => j >= 4 || (j === 3 && z > -1.7 && z < .28) ? (z > .28 || z < -1.72 ? (j === 4 || j === 3 ? ['dark', '#131415'] : ['glass', '#1b2226']) : [body ? 'paint' : 'dark', body ? '#fff' : '#16181a']) : j === 0 ? ['dark', '#131415'] : (z > -1.62 && z < -1.5) || (z > -.62 && z < -.5) ? ['dark', '#101112'] : z < -1.62 ? ['paint', '#fff'] : z > .42 ? (j > 2 ? ['dark', '#131415'] : ['glass', '#1b2226']) : ['glass', '#1b2226'], o);
}
function gr() {
  const S = SPEC.gr, o = parts(S, 'gr'), both = f => [-1, 1].forEach(f); hatch(S, { paint: o.paint, dark: o.shell, glass: o.shellGlass });
  o.dark.box(0, .40, 2.19, 1.12, .34, .06, col('#0b0c0d')); for (let i = 0; i < 6; i++) o.dark.box(0, .28 + i * .05, 2.225, 1.08 - i * .05, .012, .02, col('#2a2c2e')); o.dark.box(0, .20, 2.12, 1.5, .04, .22, col('#141516')); both(s => { o.dark.box(s * .72, .40, 2.06, .2, .26, .1, col('#0d0e0f')); o.dark.box(s * .9, .2, 0, .06, .08, 2.0, col('#141516')); });
  o.dark.add(new THREE.BoxGeometry(1.16, .03, .36).rotateX(-.10).translate(0, 1.405, -1.84), col('#121314')); both(s => o.dark.add(new THREE.BoxGeometry(.03, .10, .34).rotateX(-.10).translate(s * .57, 1.37, -1.83), col('#121314')));
  both(s => {
    o.dark.add(new THREE.BoxGeometry(.42, .10, .2).rotateY(s * .55).translate(s * .64, .70, 1.99), col('#0d0e0f')); o.head.add(new THREE.BoxGeometry(.34, .022, .02).rotateY(s * .55).translate(s * .665, .735, 2.09), col('#f4f8ff')); for (const q of [0, .1]) o.head.add(new THREE.SphereGeometry(.03, 12, 8).translate(s * (.56 + q), .695, 2.135 - q * .6), col('#fff'));
    o.dark.add(new THREE.BoxGeometry(.46, .11, .12).rotateY(-s * .35).translate(s * .60, .86, -2.12), col('#1a0606')); o.tail.add(new THREE.BoxGeometry(.42, .03, .02).rotateY(-s * .35).translate(s * .60, .885, -2.185), col('#ff2412')); o.paint.add(new THREE.SphereGeometry(.115, 14, 10).scale(1.05, .62, .62).translate(s * 1.0, 1.05, .55), col('#fff')); o.dark.box(s * 1.0, 1.0, .55, .2, .035, .11, col('#141516')); o.chrome.box(s * 1.0, 1.07, .49, .17, .1, .012, col('#cfd6da')); o.dark.box(s * .91, 1.02, .57, .1, .03, .06, col('#111'));
    for (const z of [S.front, S.rear]) o.paint.add(new THREE.TorusGeometry(S.R + .085, .035, 8, 24, PI).rotateY(PI / 2).translate(s * .915, S.R, z), col('#fff')); o.dark.box(s * .885, .80, -.05, .012, .022, 1.9, col('#1b1c1e')); for (const z of [.02, -.92]) o.chrome.box(s * .885, .90, z, .03, .03, .18, col('#e8e8e8')); });
  o.dark.box(0, .30, -2.16, 1.12, .15, .07, col('#111213')); for (const x of [-.36, 0, .36]) o.chrome.add(new THREE.CylinderGeometry(.052, .052, .16, 18, 1, true).rotateX(PI / 2).translate(x, .29, -2.19), col('#dfe2e5')); o.dark.box(-.28, .955, 1.42, .24, .02, .16, col('#101112')); o.dark.box(.28, .955, 1.42, .24, .02, .16, col('#101112')); o.chrome.box(0, .74, 2.155, .16, .05, .02, col('#d7282f'));
  // what the driver sees from inside
  const I = o.inside, wx = -.37; I.box(0, .80, .74, 1.56, .22, .62, col('#1b1d20')); I.box(0, .925, .62, 1.50, .05, .34, col('#24262a')); I.box(wx, .985, .50, .42, .07, .16, col('#17181a')); I.box(.02, .98, .50, .30, .17, .02, col('#0b0c0e')); I.box(.02, .98, .488, .27, .14, .004, col('#1f3b52')); I.box(0, .62, .1, .24, .30, 1.0, col('#1d1f22')); both(s => { I.box(s * .80, .80, -.2, .06, .40, 1.9, col('#1d1f22')); strip(o, 'inside', [[s * .74, .97, 1.0], [s * .60, 1.40, .27], [s * .60, 1.44, -.6], [s * .70, 1.0, -.62]], .065, '#17181a'); }); I.box(0, 1.445, -.2, 1.24, .03, 1.0, col('#2a2c2f')); I.box(0, 1.405, .27, 1.24, .06, .07, col('#17181a')); I.box(0, 1.34, .30, .24, .06, .03, col('#101112'));
  I.add(new THREE.TorusGeometry(.175, .018, 10, 32).rotateX(-.42).translate(wx, .91, .38), col('#111214')); for (const a of [PI * 1.5, .12, PI - .12]) I.add(new THREE.BoxGeometry(.16, .034, .016).translate(.08, 0, 0).rotateZ(a).rotateX(-.42).translate(wx, .91, .38), col('#2b2d2f')); I.add(new THREE.CylinderGeometry(.055, .055, .03, 18).rotateX(PI / 2 - .42).translate(wx, .91, .38), col('#1c1d1f')); I.box(wx, .99, .418, .30, .06, .004, col('#c9d2d8'));
  return finish(o, S, '#eceef0', 'GR-COR', '#141517', .62);
}
function finish(o, S, color, plate, rim, py) {
  const root = new THREE.Group(), body = new THREE.Group(), part = {}, paint = M.paint(color); root.add(body); root.S = S;
  for (const k in o) if (o[k].p.length) { const m = new THREE.Mesh(o[k].build(), k === 'paint' ? paint : M[k]); m.castShadow = k !== 'clear'; m.receiveShadow = true; if (k === 'clear') m.renderOrder = 6; if (k === 'inside') m.visible = m.castShadow = false; part[k] = m; body.add(m); }
  root.cockpit = on => { if (part.inside && on !== part.inside.visible) { part.inside.visible = on; part.shell.visible = part.shellGlass.visible = !on; } };
  const p = new THREE.Mesh(new THREE.PlaneGeometry(.37, .115), new THREE.MeshLambertMaterial({ map: plateTex(plate) })); p.rotation.y = PI; p.position.set(0, py - .04, -S.L / 2 - .015); body.add(p); const q = p.clone(); q.rotation.y = 0; q.position.set(0, .33, S.L / 2 + .035); body.add(q);
  const w = wheel(S.R, rim), wm = new THREE.Group(); for (const k of ['dark', 'chrome']) { const m = new THREE.Mesh(w[k].build(), M[k]); m.castShadow = true; wm.add(m); }
  root.wheels = [[-1, S.front], [1, S.front], [-1, S.rear], [1, S.rear]].map(([s, z]) => { const g = new THREE.Group(), c = wm.clone(); g.add(c); g.spin = c; g.position.set(s * S.track, S.R, z); root.add(g); return g; }); root.body = body; root.paint = paint; return root;
}
export const makeCars = () => ({ mx5: mx5(), gr: gr(), moto: makeMoto() });
/* ---------- driving ---------- */
// how hard a pair of tyres pushes sideways for how far it slips: grows, peaks at 1, then lets go a little
const tyre = q => { const m = abs(q); return Math.sign(q) * (m < 1 ? m * (1.5 - .5 * m * m) : max(.76, 1 - .13 * (m - 1))); };
// how far the front wheels turn at full stick: the tightest bend the tyres allow, and for a car a bit more, enough to ask too much of them
export const steerLimit = (S, v, k = 1.04, wet) => min(S.turn ?? .6, Math.atan(S.grip * (wet ? .74 : 1) * k * (S.front - S.rear) / max(9, v * v)) + (S.moto ? 0 : .10 * clamp((v - 4) / 6, 0, 1)));
export class Drive {
  constructor(api) { this.api = api; this.car = null; this.v = 0; this.vx = this.vz = 0; this.steer = 0; this.h = 0; this.gear = 1; this.input = { gas: 0, brake: 0, steer: 0, hand: 0 }; }
  enter(car, x, z, h, y) { this.car = car; Object.assign(this, { x, z, h, y, v: 0, vx: 0, vz: 0, steer: 0, pitch: 0, roll: 0, rollV: 0, w: 0, push: 0, slipF: 0, slipR: 0, spinF: 0, spinR: 0, dive: 0, diveV: 0, slope: 0, pv: 0, lean: 0, wheelie: 0 }); this.pose(0); }
  hit(x, z) { const w = this.api.walls, R = this.car?.S.r ?? .93; let r = null; if (this.api.alt(x, z, this.y) < 1.6) for (const s of w.at(x, z, 1.1)) { if (s.y < this.y + .6) continue; const p = project(x, z, s.s); if (p.d < R && (!r || p.d < r.d)) r = p; } for (const s of this.api.rails.at(x, z, 1.1)) { if (this.y > s.y - .3 || this.y < s.lo - .5) continue; const p = project(x, z, s.s); if (p.d < R && (!r || p.d < r.d)) r = p; } return r; }
  // two wheels: the front one points, the tyres hold
  bike(t) {
      const S = this.car.S, I = this.input;
      let fx = sin(this.h), fz = cos(this.h), f = this.vx * fx + this.vz * fz, l = this.vx * fz - this.vz * fx;
      if (I.gas && !(I.hand && abs(f) < 1.5)) f += I.gas * S.acc * max(0, 1 - f / (S.vmax * (this.power ?? 1))) * (f < 0 ? 2 : 1) * t; if (I.brake) f = f > .4 ? max(0, f - (S.stop ?? 13) * I.brake * t) : max(S.moto ? -1.4 : -7, f - 4.5 * I.brake * t);
      f -= f * (.05 + .003 * abs(f)) * t; if (!I.gas && !I.brake) f -= sign(f) * min(abs(f), (abs(f) < 3 ? 3 : 1.1) * t); if (abs(I.steer) > .4 && f > 9) f -= (abs(I.steer) - .4) * (f - 9) * 1.1 * t; if (I.hand) f -= sign(f) * min(abs(f), 7 * t);
      this.slide = I.hand && abs(f) > 5 ? 1 : max(0, (this.slide || 0) - t * (I.gas > .3 ? .85 : 2.4)); l *= exp(-(I.hand ? 1.6 : 7.5 - 5 * this.slide) * t);      // a slide started with the handbrake is held on the throttle, then the tyres bite again
      let yr = f * Math.tan(this.steer) / (S.front - S.rear); const cap = (I.hand ? 1.7 : 1) * S.grip / max(2, abs(f)); yr = clamp(yr, -cap, cap); this.h -= yr * t;      // steering right turns clockwise seen from above
      const gx = sin(this.h), gz = cos(this.h), fo = fx * gx + fz * gz, si = fx * gz - fz * gx, F = f, keep = l + F * si * .55; f = F * fo + abs(F) * 0; l = keep; this.vx = gx * f + gz * l; this.vz = gz * f - gx * l; this.yr = yr; this.v = f; this.lat = l; return [gx, gz];
  }
  /* Four tyres, taken two by two. Each pair can only push so hard, sideways and forwards together: the driven wheels that are busy pulling have less left to turn with.
     A front-wheel drive runs wide on the throttle, a rear-wheel drive swings its tail, and rain takes a quarter of it all away. S.pull: share of the engine that goes to the front wheels. */
  roll4(t) {
    const S = this.car.S, I = this.input, G = S.grip * (this.wet ? .74 : 1), a = S.front, b = -S.rear, L = a + b, pull = S.pull ?? 0, fx = sin(this.h), fz = cos(this.h); let f = this.vx * fx + this.vz * fz, s = this.vz * fx - this.vx * fz, w = this.w || 0; const v = abs(f);      // s and w: sliding and turning to the right
    // what the engine and the brakes ask for
    const want = I.gas && !(I.hand && v < 1.5) ? I.gas * S.acc * max(0, 1 - f / (S.vmax * (this.power ?? 1))) * (f < 0 ? 2 : 1) * (1 + .45 * max(0, 1 - v / 9)) : 0, brake = I.brake && f > .4 ? (S.stop ?? 13) * I.brake * (this.wet ? .78 : 1) : 0;
    // weight goes to the back under power, to the front under braking
    const move = clamp((this.push || 0) * .010, -.10, .09), lf = b / L - move, lr = 1 - lf, ff = G * lf, fr = G * 1.06 * lr, LONG = .74, LR = .55;
    const pf = want * pull, pr = want - pf, uf = max(pf, brake * .62) / (ff * LONG), ur = max(pr / LR, brake * .38 / LONG) / fr, over = u => max(0, u - 1), gf = pf ? min(pf, ff * LONG * (uf > 1 ? .90 : 1)) : 0, gr = pr ? min(pr, fr * LR * (ur > 1 ? .90 : 1)) : 0;
    this.spinF = pf ? min(1, over(pf / (ff * LONG)) * 2.2) : 0; this.spinR = pr ? min(1, over(pr / (fr * LR)) * 2.2) : 0; this.push = (this.push || 0) + (gf + gr - brake - (want ? 0 : 1.1 * min(1, v / 5)) - (this.push || 0)) * min(1, t * 9);
    const left = (u, low) => max(low, sqrt(max(0, 1 - min(1, u) ** 2 * .88))), hold = I.hand && v > 2 ? .34 : 1;
    // the driver's hands: a little steering into the slide, and the wheel tugging when the front tyres spin
    const drift = atan2(s, max(3, v)), back = v > 5 && f > 0 ? clamp((abs(drift) - .07) * .85, 0, .48) * sign(drift) : 0, st = this.steer + back + (pull > .5 ? this.spinF * .02 * sin(this.x * 1.7 + this.z * 1.3) : 0);
    const af = st - atan2(s + a * w, max(1.5, v)), ar = -atan2(s - b * w, max(1.5, v)), yf = tyre(af / .125) * ff * left(uf, .42), yr_ = tyre(ar / .115) * fr * left(ur, .44) * hold;
    const kin = f * Math.tan(this.steer) / L, m = f < 0 ? 0 : clamp((v - 2.5) / 3.5, 0, 1);                       // below walking pace tyres do not slip: the wheels simply roll
    f += (gf + gr) * t; if (brake) f = max(0, f - brake * t); else if (I.brake) f = max(-7, f - 4.5 * I.brake * t);
    f -= f * (.05 + .003 * v) * t; if (!I.gas && !I.brake) f -= sign(f) * min(abs(f), (v < 3 ? 3 : 1.1) * t); if (I.hand) f -= sign(f) * min(abs(f), 6 * t); f += (s * w - yf * sin(st)) * m * t;
    s += (yf * cos(st) + yr_ - f * w) * t; w += (a * yf - b * yr_) / (a * b * 1.12) * t - w * .7 * t; w = kin + (w - kin) * m; s = b * kin + (s - b * kin) * m; w = clamp(w, -2.6, 2.6); this.w = w; this.yr = w;
    this.slipF = m * clamp((abs(af) / .125 - .95) / 1.1, 0, 1); this.slipR = m * clamp((abs(ar) / .115 - .95) / 1.1, 0, 1); this.h -= w * t; this.slide = this.slipR;
    const gx = sin(this.h), gz = cos(this.h); this.vx = gx * f - gz * s; this.vz = gz * f + gx * s; this.v = f; this.lat = -s; return [gx, gz];
  }
  update(dt) {
    const S = this.car.S, I = this.input, n = max(1, Math.ceil(hypot(this.vx, this.vz) * dt / .4), S.moto ? 1 : Math.ceil(dt / .009)); this.bump = 0;
    const spd = hypot(this.vx, this.vz), lim = steerLimit(S, spd, S.moto && I.hand ? 1.5 : 1.04, this.wet);
    this.steer += (I.steer * lim - this.steer) * min(1, dt * (abs(I.steer) > .05 ? 10 : 13) * (S.moto ? .62 : 1));
    for (let k = 0, t = dt / n; k < n; k++) {
      let gx, gz; if (S.moto) [gx, gz] = this.bike(t); else [gx, gz] = this.roll4(t);
      const ox = this.x, oz = this.z; let x = ox + this.vx * t, z = oz + this.vz * t;
      for (const q of S.moto ? [S.reach, -S.reach, 0] : [1.15, -1.15, 0]) { const R = S.r ?? .93, p = this.hit(x + gx * q, z + gz * q); if (!p) continue; const px = x + gx * q - p.x, pz = z + gz * q - p.z, d = p.d || .01, nx = px / d, nz = pz / d; x += nx * (R - d); z += nz * (R - d); const vn = this.vx * nx + this.vz * nz; if (vn < 0) { this.vx -= vn * nx * 1.25; this.vz -= vn * nz * 1.25; this.vx *= .97; this.vz *= .97; this.w = (this.w || 0) * .6; this.bump = max(this.bump, -vn); this.hx = p.x; this.hz = p.z; const cr = (nx * gz - nz * gx) * q; this.h += clamp(cr * .02 * min(6, -vn), -.03, .03); } }
      if (!this.api.ok(x, z, this.y) || (this.api.solid(x, z) && !this.api.solid(ox, oz) && this.api.alt(x, z, this.y) < 2)) { this.vx *= -.25; this.vz *= -.25; this.bump = max(this.bump, 3); } else { this.x = x; this.z = z; }
      this.api.others(this);
    }
    const g = (q) => this.api.height(this.x + sin(this.h) * q, this.z + cos(this.h) * q, this.y) , a = g(1.2), b = g(-1.2), ty = (a + b) / 2; if (this.y - ty > .35) { this.vy = (this.vy || 0) - 14 * dt; this.y = max(ty, this.y + this.vy * dt); if (this.y === ty) { this.land = -this.vy; this.vy = 0; } } else { this.vy = 0; this.y += (ty - this.y) * min(1, dt * 18); }
    const acc = (this.v - (this.pv ?? 0)) / max(dt, .001); this.pv = this.v; // the body rides on springs: it dives, squats and leans a touch late, then settles
    const h = min(dt, .04), soft = (k, want, w, z) => { this[k + 'V'] = (this[k + 'V'] || 0) + ((want - this[k]) * w * w - 2 * z * w * (this[k + 'V'] || 0)) * h; this[k] += this[k + 'V'] * h; }; this.dive ??= 0; soft('dive', clamp(acc * .0048, -.05, .036), 11, .42); soft('roll', clamp((this.yr || 0) * this.v * .0068, -.085, .085), 10, .45); this.slope = (this.slope ?? 0) + (atan2(a - b, 2.4) - (this.slope ?? 0)) * min(1, dt * 12); this.pitch = this.slope + this.dive;
    if (S.moto) { const v = abs(this.v), up = I.gas > .85 && v > 2 && v < 17 && !I.hand ? .16 : 0; this.lean = (this.lean || 0) + ((v < .6 ? 0 : leanOf(S, v, this.steer)) - (this.lean || 0)) * min(1, dt * 7); this.wheelie = (this.wheelie || 0) + (up - (this.wheelie || 0)) * min(1, dt * (up ? 2.2 : 6)); }
    this.pose(dt);
  }
  pose(dt) {
    const c = this.car; c.position.set(this.x, this.y, this.z); c.rotation.set(-this.pitch || 0, this.h, 0, 'YXZ'); if (c.S.moto) { c.rotation.x -= this.wheelie || 0; c.rotation.z = this.lean || 0; c.position.y += sin(this.wheelie || 0) * -c.S.rear; } else c.body.rotation.z = this.roll || 0; c.visible = true;
    c.wheels.forEach((w, i) => { w.rotation.y = i < 2 ? -this.steer : 0; w.spin.rotation.x += this.v * dt / c.S.R + ((i < 2 ? this.spinF : this.input.hand ? 0 : this.spinR) || 0) * 22 * dt; });
  }
  rpm() { const r = [0, 11, 19, 28, 38, 49, 64], v = abs(this.v); let g = 1; while (g < 6 && v > r[g] * .93) g++; this.gear = this.v < -.5 ? 'R' : g; const lo = g === 1 ? 0 : r[g - 1] * .60; return 900 + (this.car.S.red - 900) * clamp((v - lo) / (r[g] - lo) + .30 * max(this.spinF || 0, this.spinR || 0), 0, 1); }
}
