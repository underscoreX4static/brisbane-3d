// Human bodies made by code: one continuous skin per person, bent by the joints of hero.js. The player gets the fine version, passers-by a lighter one drawn all at once.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, hash, pbr, patch, lam, U, CLOTHES, SKIN } from './kit.js';
const { sin, cos, PI, max, min, abs, exp, pow, floor, sign } = Math, gs = (d, s) => exp(-(d * d) / (s * s)), ss = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// joints, in the order used by the skin
export const BONES = ['hips', 'spine', 'chest', 'head', 'sh-1', 'el-1', 'hp-1', 'kn-1', 'an-1', 'sh1', 'el1', 'hp1', 'kn1', 'an1'];
const B = (n, s) => BONES.indexOf(s ? n + s : n);
export const MAT = { skin: 0, hair: 1, top: 2, bottom: 3, shoe: 4, fixed: 5, sleeve: 6, shin: 7 };
// parts only some people wear
export const OPT = { long: 1, bag: 2, skirt: 4, short: 8, hat: 64, bun: 128, curls: 256, beard: 512 };

class Body {
  constructor() { this.p = []; this.c = []; this.b = []; this.m = []; this.i = []; }
  // rows of points closed in a loop, joined into a smooth tube; caps at both ends
  tube(rows, w, mat, shade = () => 1, opt = 0, caps = true) {
    const n = rows[0].length, o = this.p.length / 3, f = [], put = q => { this.p.push(...q); const k = shade(...q), b = w(...q); this.c.push(...(Array.isArray(k) ? k : [k, k, k])); this.b.push(b[0], b[1] ?? b[0], b[2] ?? 0); this.m.push(typeof mat === 'function' ? mat(...q) : mat, opt); };
    for (const r of rows) for (const q of r) put(q);
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) { const a = o + j * n + i, b = o + j * n + (i + 1) % n; f.push(a, b, a + n, b, b + n, a + n); }
    if (caps) for (const [j, s] of [[0, 1], [rows.length - 1, -1]]) { const r = rows[j], m = [0, 1, 2].map(k => r.reduce((a, q) => a + q[k], 0) / n), e = this.p.length / 3; put(m); for (let i = 0; i < n; i++) { const a = o + j * n + i, b = o + j * n + (i + 1) % n; s > 0 ? f.push(e, b, a) : f.push(e, a, b); } }
    let v = 0; const P = k => this.p.slice(k * 3, k * 3 + 3); for (let k = 0; k < f.length; k += 3) { const [a, b, c] = [P(f[k]), P(f[k + 1]), P(f[k + 2])]; v += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); }
    if (v < 0) for (let k = 0; k < f.length; k += 3) [f[k], f[k + 1]] = [f[k + 1], f[k]]; this.i.push(...f); return this;
  }
  geometry() { const g = new THREE.BufferGeometry(), F = (a, s) => new THREE.Float32BufferAttribute(a, s); g.setAttribute('position', F(this.p, 3)); g.setAttribute('color', F(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
}
// one horizontal slice: centre, half width, half depth, squareness
const slice = (n, x, y, z, a, b, e = 2, warp) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI, c = cos(t), s = sin(t), q = [x + a * sign(c) * pow(abs(c), 2 / e), y, z + b * sign(s) * pow(abs(s), 2 / e)]; return warp ? warp(q, c, s) : q; });
// slices read between given rows, so few numbers make a smooth shape
const spread = (rows, k) => { const o = []; for (let i = 0; i + 1 < rows.length; i++) { const a = rows[max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[min(rows.length - 1, i + 2)]; for (let j = 0; j < k; j++) { const t = j / k; o.push(b.map((v, q) => v + .5 * t * (c[q] - a[q] + t * (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q] + t * (3 * (b[q] - c[q]) + d[q] - a[q]))))); } } o.push(rows.at(-1)); return o; };

/* the head: a sphere pushed into a skull, a jaw, a nose, sockets and lips */
const HY = 1.632;
function skull(x, y, z, fem) {        // unit direction in, point out, around the middle of the head
  let X = .0765 * x, Y = .117 * y, Z = .097 * z; const lo = max(0, -y);
  X *= 1 - (.30 + .06 * fem) * pow(lo, 1.7) + .03 * gs(y - .1, .4); if (z < 0) Z *= 1 - .42 * pow(lo, 1.2); else Z *= 1 - .05 * pow(lo, 2) - .03 * gs(X, .02);
  if (z > 0) {
    const n = Y < .030 && Y > -.034 ? ss(.030, -.014, Y) * ss(-.034, -.020, Y) : 0, w = .0085 + .0065 * ss(.0, -.02, Y);
    Z += (.021 - .003 * fem) * n * gs(X, w) + .0035 * gs(Y - .036, .010) * gs(abs(X) - .026, .026) * (1 - .6 * fem) - .0095 * gs(Y - .018, .012) * gs(abs(X) - .030, .015) + .004 * gs(Y + .018, .02) * gs(abs(X) - .042, .016) + .0052 * gs(Y + .049, .0055) * gs(X, .019) + .0052 * gs(Y + .060, .006) * gs(X, .016) - .003 * gs(Y + .0545, .0028) * gs(X, .02) + (.009 - .003 * fem) * gs(Y + .088, .016) * gs(X, .022);
  }
  return [X, Y, Z];
}
const dirs = (n, m, f) => Array.from({ length: m }, (_, j) => { const e = (j / (m - 1) - .5) * PI * .985, y = sin(e), r = cos(e); return Array.from({ length: n }, (_, i) => { let t = i / n * 2 * PI - PI; t += .42 * sin(t) * -1; return f(sin(t) * r, y, cos(t) * r); }); });
function head(b, fine, fem, far) {
  const n = fine ? 44 : far ? 8 : 26, m = fine ? 40 : far ? 7 : 24, H = B('head'), at = () => [H];
  b.tube(dirs(n, m, (x, y, z) => { const q = skull(x, y, z, fem); return [q[0], q[1] + HY, q[2] + .008]; }), at, MAT.skin, (x, y, z) => { const Y = y - HY; if (z < .03) return 1; const lip = max(gs(Y + .049, .005), gs(Y + .060, .0055)) * gs(x, .021), eye = gs(Y - .018, .013) * gs(abs(x) - .030, .017), ch = gs(Y + .02, .022) * gs(abs(x) - .042, .02); return [1 - .10 * lip - .22 * eye + .03 * ch, 1 - (.34 + .1 * fem) * lip - .28 * eye - .05 * ch, 1 - .30 * lip - .26 * eye - .05 * ch]; });
  // neck, eyes, brows, ears
  b.tube(spread([[1.44, -.012, .066, .066], [1.485, -.006, .056 - .008 * fem, .058 - .006 * fem], [1.53, .000, .052 - .008 * fem, .056 - .006 * fem], [1.59, .004, .050, .058]], fine ? 3 : 1).map(([y, z, a, c]) => slice(fine ? 18 : far ? 5 : 10, 0, y, z, a, c)), (x, y) => [B('chest'), H, ss(1.47, 1.56, y)], MAT.skin, (x, y) => .74 + .26 * ss(1.57, 1.50, y));
  const ball = (x, y, z, r, k, mat, sh, a = 1, c = 1) => b.tube(dirs(k, max(5, k - 2), (X, Y, Z) => [x + X * r * a, y + Y * r * c, z + Z * r]), at, mat, () => sh);
  if (!far) for (const s of [-1, 1]) {
    const k = fine ? 12 : 8; ball(s * .0300, HY + .0175, .0805, .0112, k, MAT.fixed, [.66, .64, .62], 1.12, .46); ball(s * .0297, HY + .0175, .0868, .0054, k, MAT.fixed, [.04, .028, .022], 1, .84);
    const br = Array.from({ length: fine ? 6 : 4 }, (_, i, a = i / (fine ? 5 : 3)) => { const x = s * (.013 + .034 * a), y = HY + .0355 + .006 * sin(a * 2.2) - .003 * a, z = .1005 - .014 * a * a - .002, t = (.0042 - .0022 * a) * (1 - .35 * fem); return Array.from({ length: 5 }, (_, j) => [x, y + t * cos(j * 1.257), z + .003 * sin(j * 1.257)]); }); b.tube(br, at, MAT.hair, () => .85);
    b.tube(dirs(fine ? 14 : 6, fine ? 10 : 4, (X, Y, Z) => [s * (.0735 + .0085 * X * s + .010 * max(0, -Z)), HY + .003 + Y * .031 * (1 - .12 * Z), -.006 + Z * .0175 - Y * .006]), at, MAT.skin, (x, y, z) => .80 + .2 * ss(-.004, -.018, z));
  }
  // short hair everybody has, longer lengths for some
  const lift = (x, y, z) => { const a = Math.atan2(abs(x), z), line = a < 1.05 ? .47 - .10 * ss(.35, 1.0, a) : a < 1.75 ? .37 - .52 * ss(.95, 1.55, a) : -.15 - .42 * ss(1.6, 2.4, a); return ss(line - .05, line + .10, y); };
  b.tube(dirs(fine ? 48 : far ? 9 : 26, fine ? 34 : far ? 7 : 20, (x, y, z) => { const q = skull(x, y, z, fem), h = lift(x, y, z), top = max(0, y), nz = fine ? .010 * sin(x * 34 + z * 9) * sin(z * 21 + y * 13) + .006 * sin(x * 70 + y * 40) : 0, k = h > 0 ? 1 + h * (.085 + .10 * top * (1 - .5 * fem) + .06 * max(0, z) * top + nz) : .90; return [q[0] * k, q[1] * (h > 0 ? 1 + h * (.05 + .07 * top) : .9) + HY, q[2] * k + .006]; }), at, MAT.hair, (x, y, z) => .72 + .28 * ss(HY - .02, HY + .12, y) + (fine ? .16 * sin(x * 330 + z * 90) * sin(z * 210 + x * 40) : 0));
  b.tube(spread([[1.715, -.030, .074, .056], [1.65, -.050, .083, .050], [1.57, -.058, .080, .042], [1.50, -.068, .083, .034], [1.43, -.086, .078, .024], [1.375, -.094, .056, .014]], fine ? 3 : 1).map(([y, z, a, c]) => slice(fine ? 22 : 12, 0, y, z, a, c, 2.3)), (x, y) => [H, B('chest'), .75 * ss(1.60, 1.42, y)], MAT.hair, (x, y, z) => .70 + .22 * sin(x * 210) * (fine ? 1 : .4) + .1, OPT.long);
}
export function human(fine = false, fem = 0, far = false) {
  const b = new Body(), k = fine ? 3 : 1, N = fine ? 30 : far ? 8 : 16, f = fem, chest = B('chest'), spine = B('spine'), hips = B('hips');
  const trunk = (x, y) => y > 1.21 ? [spine, chest, ss(1.12, 1.30, y)] : y > 1.10 ? [spine, chest, ss(1.12, 1.30, y)] : [hips, spine, ss(.95, 1.08, y)], fold = (x, y, z) => fine ? 1 + .05 * sin(y * 46 + x * 22) * sin(x * 31 + z * 27 + y * 9) : 1;
  // top: hem, waist, chest, shoulders, collar
  const T = [[.885, 0, .166 + .012 * f, .118 + .006 * f], [.93, -.002, .170 + .010 * f, .121 + .004 * f], [1.00, 0, .160 - .008 * f, .111 - .006 * f], [1.08, .002, .152 - .022 * f, .105 - .014 * f], [1.17, .003, .161 - .024 * f, .110 - .010 * f], [1.26, .005, .174 - .022 * f, .117 - .002 * f], [1.33, .002, .186 - .022 * f, .117 - .006 * f], [1.385, -.004, .194 - .024 * f, .102 - .008 * f], [1.425, -.010, .178 - .022 * f, .086 - .006 * f], [1.452, -.012, .128 - .014 * f, .077 - .006 * f], [1.474, -.011, .084 - .008 * f, .070 - .006 * f], [1.486, -.008, .069 - .006 * f, .066 - .006 * f], [1.502, -.006, .066 - .006 * f, .065 - .006 * f]];
  b.tube(spread(T, k).map(([y, z, a, c]) => slice(N, 0, y, z, a, c, 2.35, (q, C, S) => { if (S > 0) q[2] += (.026 * f + .004) * gs(q[1] - 1.265, .055) * gs(abs(q[0]) - .066, .055); if (S < 0) q[2] += .010 * gs(q[0], .03) * ss(1.1, 1.25, q[1]); return q; })), trunk, MAT.top, (x, y, z) => fold(x, y, z) * (.80 + .20 * ss(.88, 1.0, y)) * (y > 1.485 ? .8 : 1) * (1 - .25 * gs(y - 1.27, .10) * ss(.13, .17, abs(x))));
  // pelvis, legs, shoes
  b.tube(spread([[.80, -.004, .10, .07], [.84, -.010, .150 + .012 * f, .104 + .006 * f], [.90, -.012, .163 + .012 * f, .114 + .008 * f], [.96, -.006, .158 + .006 * f, .110], [1.02, 0, .148 - .012 * f, .100 - .006 * f]], k).map(([y, z, a, c]) => slice(N, 0, y, z, a, c, 2.3)), (x, y) => [hips, B('hp', x < 0 ? -1 : 1), .45 * ss(.90, .80, y) * ss(.02, .08, abs(x))], MAT.bottom, fold);
  for (const s of [-1, 1]) {
    const hp = B('hp', s), kn = B('kn', s), an = B('an', s), thin = 1 - .10 * f, lw = (x, y) => y > .66 ? [hips, hp, ss(.96, .82, y)] : y > .30 ? [hp, kn, ss(.555, .415, y)] : [kn, an, .7 * ss(.10, .055, y)];
    const L = [[.94, .080, -.008, .070, .092], [.87, .086, -.008, .082 + .004 * f, .099], [.79, .088, -.002, .083 + .003 * f, .093], [.70, .089, .002, .076, .084], [.60, .089, .004, .068, .075], [.53, .088, .006, .0615, .069], [.48, .088, .008, .060, .068], [.42, .088, .002, .058, .066], [.34, .088, -.007, .0575, .067], [.25, .088, -.007, .053, .060], [.16, .088, -.002, .050, .056], [.095, .088, .002, .051, .059], [.055, .088, .006, .053, .064]];
    b.tube(spread(L, k).map(([y, x, z, a, c]) => slice(fine ? 22 : far ? 6 : 12, s * x, y, z, a * thin, c * thin, 2.15, q => { if (fine && y < .56) q[2] += .0035 * sin(y * 95 + q[0] * 40) * ss(.3, .1, abs(y - .47)) + .004 * sin(y * 120) * ss(.17, .08, y); return q; })), lw, () => MAT.shin, (x, y, z) => fold(x, y, z) * (.72 + .28 * ss(.0, .05, x * s - .035)));
    const sh = [[-.078, .020, .050], [-.064, .033, .070], [-.030, .037, .088], [.010, .038, .092], [.045, .040, .076], [.085, .0445, .057], [.125, .0465, .047], [.158, .041, .039], [.180, .028, .030], [.190, .010, .020]];
    b.tube(spread(sh, fine ? 2 : 1).map(([z, w, h]) => Array.from({ length: fine ? 16 : far ? 6 : 10 }, (_, i, t = i / (fine ? 16 : far ? 6 : 10) * 2 * PI) => { const c = cos(t), q = sin(t); return [s * (.088 + .012 * ss(0, .15, z)) + w * sign(c) * pow(abs(c), .75), max(.004, h * .5 + h * .5 * sign(q) * pow(abs(q), .7)), z * .97]; })), () => [an], (x, y) => MAT.shoe, (x, y, z) => y < .022 ? 1.35 : z < .09 && z > .0 && abs(x - s * .09) < .018 && y > .05 ? .72 + .28 * sin(z * 420) : 1);
    // arms and hands
    const sh0 = B('sh', s), el = B('el', s), ax = .195 - .020 * f, th = 1 - .15 * f, A = [[1.425, ax - .050, -.007, .028, .040], [1.410, ax - .022, -.006, .046, .055], [1.375, ax - .006, -.004, .0545, .0610], [1.32, ax + .002, -.002, .0550, .0600], [1.24, ax + .005, 0, .0505, .0555], [1.17, ax + .004, .001, .0470, .0500], [1.125, ax + .004, 0, .0455, .0485], [1.06, ax + .004, .002, .0445, .0465], [.98, ax + .003, .004, .0390, .0415], [.915, ax + .002, .005, .0345, .0380], [.885, ax + .002, .005, .0340, .0375]];
    b.tube(spread(A, k).map(([y, x, z, a, c]) => slice(fine ? 18 : far ? 5 : 10, s * x, y, z, a * th, c * th)), (x, y) => y > 1.30 ? [chest, sh0, ss(1.50, 1.38, y) * .85 + .15] : [sh0, el, ss(1.175, 1.075, y)], () => MAT.sleeve, (x, y, z) => fold(x, y, z) * (.80 + .20 * ss(ax - .05, ax + .01, x * s)));
    const hx = s * (ax + .001), g = 1 - .12 * f; b.tube(spread([[.900, .005, .0215, .0265], [.870, .008, .0205, .0320], [.835, .012, .0185, .0400], [.800, .014, .0165, .0395], [.785, .014, .0130, .0360]], fine ? 2 : 1).map(([y, z, a, c]) => slice(fine ? 14 : 8, hx, y, z, a * g, c * g, 2.4)), () => [el], MAT.skin);
    const finger = (z, y, l, r, bend, out = 0) => { const n = fine ? 7 : 3, R = []; let py = y, pz = z, px = hx, a = 0; for (let i = 0; i <= n; i++) { const t = i / n, q = r * (1 - .28 * t) * (i === n ? .45 : 1); R.push(Array.from({ length: fine ? 8 : 5 }, (_, j, u = j / (fine ? 8 : 5) * 2 * PI) => [px + q * cos(u), py + q * .5 * sin(u) * sin(a), pz + q * sin(u)])); a = bend * t; py -= l / n * cos(a); px -= s * l / n * sin(a); pz += out * l / n; } b.tube(R, () => [el], MAT.skin, () => .93); };
    if (fine) [[-.018, .066], [-.002, .078], [.014, .084], [.031, .078]].forEach(([z, l], i) => finger(z + .001, .792 + .003 * (i - 1.5), l * g, .0088 * g, .75 - .08 * i)); else b.tube([[.79, .013, .011, .035], [.755, .015, .011, .031], [.725, .015, .008, .020]].map(([y, z, a, c], i) => slice(6, hx - s * .006 * i, y, z, a, c)), () => [el], MAT.skin, () => .92);
    if (!far) finger(.044, .848, .066 * g, .0105 * g, .35, .42);
  }
  head(b, fine, fem, far);
  // other heads of hair, a beard
  b.tube(dirs(fine ? 16 : far ? 6 : 10, far ? 5 : 8, (x, y, z) => [x * .042, 1.735 + y * .040, -.088 + z * .040]), () => [B('head')], MAT.hair, () => .85, OPT.bun);
  b.tube(dirs(fine ? 30 : far ? 8 : 20, fine ? 22 : far ? 6 : 15, (x, y, z) => { const k = 1 + .10 * sin(x * 19 + y * 7) * sin(y * 17 + z * 13), u = y < -.1 && z > .1 ? .82 : 1; return [x * .108 * k * u, 1.678 + y * .098 * k, -.018 + z * .104 * k * (z > 0 ? .86 : 1)]; }), () => [B('head')], MAT.hair, (x, y, z) => .72 + .3 * sin(x * 160 + z * 90) * sin(y * 150) + .1, OPT.curls);
  b.tube(dirs(fine ? 26 : far ? 7 : 18, fine ? 18 : far ? 5 : 12, (x, y, z) => { const q = skull(x * .98, min(-.18, y * .45 - .55), max(.05, z), 0); return [q[0] * 1.05, q[1] + HY - .004, q[2] * 1.05 + .010]; }), () => [B('head')], MAT.hair, () => .8, OPT.beard);
  // for some: backpack, skirt, a wide hat against the sun
  b.tube([[1.745, .118], [1.752, .160], [1.744, .165], [1.757, .100], [1.80, .092], [1.835, .078], [1.842, .03]].map(([y, r]) => slice(fine ? 24 : far ? 8 : 14, 0, y, -.004, r * .88, r)).map((r, i) => r), () => [B('head')], MAT.fixed, (x, y) => y > 1.755 && y < 1.785 ? [.10, .06, .035] : [.42, .31, .18], OPT.hat);
  b.tube(spread([[1.02, -.155, .10, .030], [1.05, -.172, .128, .052], [1.18, -.178, .135, .062], [1.32, -.166, .122, .052], [1.385, -.145, .085, .028]], k).map(([y, z, a, c]) => slice(fine ? 20 : 10, 0, y, z, a, c, 3)), () => [chest], MAT.fixed, (x, y) => { const v = y > 1.17 && y < 1.19 ? .6 : 1; return [.055 * v, .06 * v, .075 * v]; }, OPT.bag);
  for (const s of [-1, 1]) b.tube([[1.40, -.125], [1.448, -.05], [1.445, .03], [1.38, .098], [1.27, .118], [1.15, .098], [1.08, .03], [1.07, -.10]].map(([y, z]) => [[-.016, 0], [.016, 0], [.016, .010], [-.016, .010]].map(([x, d]) => [s * (.098 - .012 * f) + x + s * (y < 1.12 ? .05 : 0), y + (z > -.06 && z < .05 && y > 1.4 ? d : 0), z + (z > .05 ? d : 0)])), trunk, MAT.fixed, () => [.05, .055, .07], OPT.bag);
  b.tube(spread([[1.01, 0, .120, .080], [.96, -.004, .160, .112], [.86, -.006, .196, .136], [.70, 0, .214, .156], [.54, .004, .226, .172]], fine ? 3 : 2).map(([y, z, a, c]) => slice(fine ? 30 : 18, 0, y, z, a, c, 2.1, (q, C, S) => { const t = ss(.98, .56, q[1]), w = 1 + .055 * t * sin(Math.atan2(S, C) * 9); return [q[0] * w, q[1], q[2] * w]; })), (x, y) => [hips, B('hp', x < 0 ? -1 : 1), .62 * ss(1.0, .62, y) * ss(-.03, .09, abs(x))], MAT.bottom, (x, y, z) => .84 + .16 * sin(Math.atan2(z, x) * 9), OPT.skirt);
  return b;
}
export const SKINS = ['#d9a583', '#c98f6c', '#e3b797', '#a66f4c', '#8a5a3c', '#5d3a27', '#d3a27c', '#c79a74'], HAIRS = ['#1b1512', '#2a1f18', '#3d2a1d', '#5a3d26', '#8d6a43', '#b99763', '#6a6560', '#141210', '#4a2417'];

/* ---------- the player: colours baked in, bent by real joints ---------- */
const fineBody = {};      // 2 and 3: look.plain, the lighter body for people who fill a room
const heroMat = { cloth: null, skin: null };
export function dressed(bones, look) {
  const fem = look.fem ? 1 : 0, b = fineBody[look.plain ? fem + 2 : fem] ??= (q => ({ q, g: q.geometry() }))(human(!look.plain, fem)), n = b.q.p.length / 3, C = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), has = (look.long ? OPT.long : 0) | (look.bag ? OPT.bag : 0) | (look.skirt ? OPT.skirt : 0);
  const pal = [col(look.skin || SKINS[1]), col(look.hair || '#2a1f18'), col(look.jacket || '#2b3440'), col(look.jean || '#414956'), col(look.shoe || '#d8d4ca'), col('#fff')]; const gr = pal[0].r * .3 + pal[0].g * .6 + pal[0].b * .1; pal[0].lerp(new THREE.Color(gr, gr, gr), .14); pal[6] = pal[2]; pal[7] = pal[3]; const bare = i => { const m = b.q.m[i * 2], y = b.q.p[i * 3 + 1]; return m === 0 || (m === 6 && look.short && y < 1.215) || (m === 7 && (look.skirt || (look.shorts && y < .52))); };
  for (let i = 0; i < n; i++) { const c = bare(i) ? pal[0] : pal[b.q.m[i * 2]]; C[i * 3] = c.r * b.q.c[i * 3]; C[i * 3 + 1] = c.g * b.q.c[i * 3 + 1]; C[i * 3 + 2] = c.b * b.q.c[i * 3 + 2]; si[i * 4] = b.q.b[i * 3]; si[i * 4 + 1] = b.q.b[i * 3 + 1]; sw[i * 4 + 1] = b.q.b[i * 3 + 2]; sw[i * 4] = 1 - sw[i * 4 + 1]; }
  const base = new THREE.BufferGeometry(); base.setAttribute('position', b.g.attributes.position); base.setAttribute('normal', b.g.attributes.normal); base.setAttribute('color', new THREE.BufferAttribute(C, 3)); base.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); base.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const cl = [], sk = []; for (let k = 0; k < b.q.i.length; k += 3) { const a = b.q.i[k], o = b.q.m[a * 2 + 1]; if (o && !(o & has)) continue; (bare(a) ? sk : cl).push(a, b.q.i[k + 1], b.q.i[k + 2]); }
  base.setIndex([...cl, ...sk]); base.addGroup(0, cl.length, 0); base.addGroup(cl.length, sk.length, 1); base.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.6);
  heroMat.cloth ??= pbr({ roughness: .88, envMapIntensity: .5 }, CLOTHES); heroMat.skin ??= pbr({ roughness: .52, envMapIntensity: .55 }, SKIN);
  const o = new THREE.SkinnedMesh(base, [heroMat.cloth, heroMat.skin]); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o;
}

/* ---------- passers-by: every pose of the walk is stored in a small picture, each person reads their own line of it ---------- */
const F = { walk: 48, run: 32, idle: 48, sit: 1, phone: 24, talk: 48, coffee: 48, wait: 24, lie: 12, slump: 24, slumpstand: 24, stagger: 48, beg: 24, rage: 32 }, AT = {}; let ROWS = 0; for (const k in F) { AT[k] = ROWS; ROWS += F[k]; }
export function bakeWalk(rig) {        // rig(kind, 0..1) poses the skeleton and gives back its 14 matrices relative to the rest pose
  const d = new Float32Array(BONES.length * 3 * ROWS * 4); let r = 0;
  for (const [k, n] of Object.entries(F)) for (let i = 0; i < n; i++, r++) rig(k, i / n).forEach((m, b) => { const e = m.elements; for (let q = 0; q < 3; q++) d.set([e[q], e[q + 4], e[q + 8], e[q + 12]], (r * BONES.length * 3 + b * 3 + q) * 4); });
  const t = new THREE.DataTexture(d, BONES.length * 3, ROWS, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t;
}
const PV = `attribute vec4 aB;attribute float aO;attribute vec4 iA;attribute vec3 iTop,iBot,iSkin,iHair;uniform sampler2D tPose;varying vec3 vP,vSk;varying float vEd,vHv;
mat4 bone(float b){int r=int(iA.x),x=int(b)*3;vec4 a=texelFetch(tPose,ivec2(x,r),0),c=texelFetch(tPose,ivec2(x+1,r),0),d=texelFetch(tPose,ivec2(x+2,r),0);return transpose(mat4(a,c,d,vec4(0.,0.,0.,1.)));}
bool worn(){int o=int(aO);return o==0||(o&int(iA.z))!=0;}
`, PM = 'mat4 bn=bone(aB.x)*(1.-aB.z)+bone(aB.y)*aB.z;';
export class Crowd {
  constructor(scene, tex, n) {
    this.n = n; this.sets = [0, 1, 2, 3].map(q => {
      const fem = q & 1, b = human(false, fem, q > 1), g = new THREE.InstancedBufferGeometry(), base = b.geometry(), v = b.p.length / 3, aB = new Float32Array(v * 4), aO = new Float32Array(v); for (let i = 0; i < v; i++) { aB.set([b.b[i * 3], b.b[i * 3 + 1], b.b[i * 3 + 2], b.m[i * 2]], i * 4); aO[i] = b.m[i * 2 + 1]; }
      for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.setIndex(base.index); g.setAttribute('aB', new THREE.BufferAttribute(aB, 4)); g.setAttribute('aO', new THREE.BufferAttribute(aO, 1));
      const I = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }, at = { iA: I('iA', 4), iTop: I('iTop', 3), iBot: I('iBot', 3), iSkin: I('iSkin', 3), iHair: I('iHair', 3) };
      const mat = patch(lam(), { key: 'crowd', vs: PV, nb: PM + 'objectNormal=mat3(bn)*objectNormal;\n', pre: `{float by=exp(-pow((position.y-1.04)*7.5,2.))*iA.y*step(abs(position.x),.19);transformed.x*=1.+.22*by;transformed.z=transformed.z*(1.+.30*by)+.035*by;}transformed=worn()?(bn*vec4(transformed,1.)).xyz:vec3(0.,-9.,0.);vP=position;
 {int m=int(aB.w),f=int(iA.z);vEd=m==0?9.:m==6&&(f&8)!=0?1.215:m==7&&(f&4)!=0?9.:m==7&&(f&16)!=0?.52:0.;vSk=color*iSkin;vHv=(f&32)!=0&&m==2?1.:0.;vec3 k=m==0?iSkin:m==1?iHair:m==2||m==6?iTop:m==3||m==7?iBot:m==4?mix(vec3(.62,.60,.56),vec3(.05,.045,.04),step(.5,fract(iA.w*7.3))):vec3(1.);vColor.rgb=color*k;}\n`, fs: 'varying vec3 vP,vSk;varying float vEd,vHv;\n', color: 'if(vHv>.5){float rb=step(abs(vP.y-1.03),.026)+step(abs(vP.y-1.21),.026)+step(abs(abs(vP.x)-.085),.022)*step(1.21,vP.y);if(rb>.5){diffuseColor.rgb=vec3(.62,.64,.64);glow+=vec3(.20)*uNight;}else if(vP.y<.99)diffuseColor.rgb=vec3(.02,.03,.07);}if(vP.y<vEd)diffuseColor.rgb=vSk*(1.-.35*smoothstep(.03,.0,vEd-vP.y));else diffuseColor.rgb*=.80+.34*ns(vP.xy*vec2(17.,11.)+vP.z*9.);' });
      const pb = mat.onBeforeCompile; mat.onBeforeCompile = s => { pb(s); s.uniforms.tPose = { value: tex }; };
      const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = s => { s.uniforms.tPose = { value: tex }; s.vertexShader = PV + s.vertexShader.replace('#include <project_vertex>', PM + 'transformed=worn()?(bn*vec4(transformed,1.)).xyz:vec3(0.,-9.,0.);\n#include <project_vertex>'); };
      const m = new THREE.InstancedMesh(g, mat, n); m.customDepthMaterial = dm; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return { m, at };
    });
  }
  // the look of person number i, always the same
  static look(i) {
    const h = k => hash(i * 7.13 + k * 3.7), pick = (a, k) => a[floor(h(k) * a.length)], fem = h(1) < .5 ? 1 : 0, work = h(2) < .38, sk = pick(SKINS, 3);
    const top = work ? pick(['#e8e8e6', '#cfd9e4', '#23262c', '#2b3650', '#e3dfd6', '#4b4f57'], 4) : pick(['#7d8a92', '#a8473c', '#2f4a63', '#d9d4c8', '#54633f', '#1f2023', '#c9a54e', '#7a5a6e', '#e9e7e1', '#3e6b74', '#b9b3a6'], 4), bot = work ? pick(['#1f232b', '#2c2f36', '#3b3a38', '#8c8169'], 5) : pick(['#3a4a63', '#2a3448', '#5d7391', '#1c1d20', '#8a7c62', '#4b4a45'], 5);
    const skirt = fem && h(6) < .28, f = (fem && h(7) < .72 ? OPT.long : 0) | (h(8) < .30 ? OPT.bag : 0) | (skirt ? OPT.skirt : 0) | (h(9) < (work ? .15 : .72) ? OPT.short : 0) | (!skirt && !work && h(10) < .42 ? 16 : 0);
    const hs = h(30), extra = fem ? (hs < .22 ? OPT.bun : hs < .36 ? OPT.curls : 0) : (hs < .16 ? OPT.curls : 0) | (h(31) < .30 ? OPT.beard : 0);
    if (h(20) < .11) return { fem, f: OPT.short | (h(21) < .7 ? 16 : 0) | 32 | (h(22) < .4 ? OPT.hat : 0), size: (fem ? .915 : .985) + (h(11) - .5) * .11, wide: 1 + .16 * h(12), seed: .1, top: col(h(23) < .6 ? '#d9e021' : '#f07a1c'), bot: col('#1b2436'), skin: col(sk), hair: col(pick(HAIRS, 14)) };      // off to or from a building site
    if (!work && h(24) < .16) return { fem, f: f & ~OPT.long | OPT.hat, size: (fem ? .915 : .985) + (h(11) - .5) * .11, wide: .94 + .16 * h(12), seed: h(13), top: col(top), bot: col(bot), skin: col(sk), hair: col(pick(HAIRS, 14)) };
    return { fem, f: extra & OPT.curls ? f & ~OPT.long | extra : f | extra, size: (fem ? .915 : .985) + (h(11) - .5) * .11, wide: .94 + .16 * h(12), seed: h(13), top: col(top), bot: col(bot), skin: (c => c.lerp(new THREE.Color().setScalar(c.r * .3 + c.g * .6 + c.b * .1), .14))(col(sk)), hair: col(pick(HAIRS, 14)) };
  }
  begin() { for (const s of this.sets) s.m.count = 0; }
  // kind: walk, run, idle, sit; t: 0..1 through the movement
  put(L, x, y, z, a, kind, t, far = false) {
    const s = this.sets[L.fem + (far ? 2 : 0)], i = s.m.count; if (i >= this.n) return; s.m.count++;
    const row = AT[kind] + floor(t * F[kind]) % F[kind], c = cos(a) * L.size, q = sin(a) * L.size, w = L.wide, e = s.m.instanceMatrix.array; e.set([c * w, 0, -q * w, 0, 0, L.size, 0, 0, q * w, 0, c * w, 0, x, y, z, 1], i * 16);
    s.at.iA.array.set([row, L.fat ?? (hash(L.seed * 91) < .3 ? .35 + .65 * hash(L.seed * 37) : 0), L.f, L.seed], i * 4); L.top.toArray(s.at.iTop.array, i * 3); L.bot.toArray(s.at.iBot.array, i * 3); L.skin.toArray(s.at.iSkin.array, i * 3); L.hair.toArray(s.at.iHair.array, i * 3);
  }
  end() { for (const s of this.sets) { s.m.instanceMatrix.needsUpdate = true; for (const k in s.at) s.at[k].needsUpdate = true; } }
}
