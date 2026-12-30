// The comic-book people: puts a body together from the parts sculpted by tools/persos.py (persos-bd.bin), in the colours and the build of a look, and draws it in flat tones with an ink line.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { col, patch } from './kit.js';
import { fullLook } from './look.js';
import { unpack } from './maille.js';
// parts only some passers-by wear
export const OPT = { long: 1, bag: 2, skirt: 4, short: 8, hat: 64, bun: 128, curls: 256, beard: 512 }, SKINS = ['#d9a583', '#c98f6c', '#e3b797', '#a66f4c', '#8a5a3c', '#5d3a27', '#d3a27c', '#c79a74'];
const { max, min, abs, exp, sign } = Math, ss = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const BONES = ['hips', 'spine', 'chest', 'head', 'shL', 'elL', 'shR', 'elR', 'hpL', 'knL', 'anL', 'hpR', 'knR', 'anR'];

let S = null;      // the parts: S.p[name] = [first vertex, how many, first index, how many, [[indices, inked], ...]]
export async function loadPeople(url = 'persos-bd.bin') {
  if (S) return; const light = await unpack('persos'); if (light) { S = light; return; } const r = await fetch(url); if (!r.ok) throw Error(url + ' ' + r.status); const b = await r.arrayBuffer(), d = new DataView(b), l = d.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))), n = h.n, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), K = new Uint8Array(n), B = new Uint8Array(n * 3), W = new Float32Array(n * 3);
  let o = 4 + l; for (let i = 0; i < n; i++, o += 18) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = d.getInt16(o + k * 2, true) / 32767 * 2; N[i * 3 + k] = d.getInt8(o + 6 + k) / 127; B[i * 3 + k] = d.getUint8(o + 10 + k); C[i * 3 + k] = d.getUint8(o + 13 + k) / 170; } K[i] = d.getUint8(o + 9); const a = d.getUint8(o + 16) / 255, c = d.getUint8(o + 17) / 255; W[i * 3] = a; W[i * 3 + 1] = c; W[i * 3 + 2] = max(0, 1 - a - c); }
  o += (4 - (n * 18) % 4) % 4; S = { p: h.p, P, N, C, K, B, W, I: new Uint16Array(b.slice(o, o + h.i * 2)) };
}

/* ---------- which parts, which colours ---------- */
const HAIR = ['c.rase', 'c.court', 'c.degrade', 'c.meche', 'c.boucle', 'c.long', null, 'c.chignon'], BEARD = [null, 'b.trois', 'b.courte', 'b.pleine', 'b.bouc', 'b.moustache', 'b.boucmou'];
const tint = (a, b, k) => a.clone().lerp(b, k), WHITE = col('#fff');
// a look of look.js, or the short description used for those who fill the town ({ jacket, jean, hair, skin, fem, long, bag, skirt, short, shorts, hat })
function choose(o) {
  const full = !!o.peau, L = fullLook(full ? o : { jacket: o.jacket ?? '#2b3440', jean: o.jean ?? '#414956', hair: o.hair ?? '#2a1f18', peau: o.skin || SKINS[1], shoe: o.shoe ?? '#d8d4ca' }), f = o.fem ? 'f:' : 'h:', l = [];
  if (o.fem) { l.push('tete', 'oeil', 'cils', 'bouche', 'sourcil', 'mains', o.short ? 'h.tee' : 'h.pull', o.skirt ? 'p.jupe' : o.shorts ? 'p.short' : 'p.pant', 's.f', o.curls ? 'c.boucle' : o.long ? 'c.long' : o.bun || o.hat ? 'c.chignon' : 'c.carre'); if (o.short) l.push('bras'); if (o.skirt || o.shorts) l.push('jambes'); }
  else {
    const top = full ? L.haut : o.short ? 1 : 3, bas = full ? L.bas : o.shorts ? 2 : 3, cap = full && (L.acc === 3 || L.acc === 4), hair = cap ? L.coupe === 5 ? 'c.long' : L.coupe === 7 ? 'c.chignon' : L.coupe === 6 ? null : 'c.sous' : full ? HAIR[L.coupe] : o.curls ? 'c.boucle' : o.long ? 'c.long' : o.hat ? 'c.sous' : 'c.court';
    l.push('tete', 'oeil', 'cils', 'bouche', 'sourcil', 'mains', 'h.' + top, 'p.' + bas, 's.' + (full ? L.pieds : 0)); if (hair) l.push(hair); const b = full ? BEARD[L.barbe] : o.beard ? 'b.courte' : null; if (b) l.push(b); if (top === 1 || top === 8) l.push('bras'); if (bas === 2) l.push('jambes'); if (bas === 0 || bas === 3) l.push('ceinture');
    if (cap) l.push('casquette'); if (full) { if (L.acc === 1) l.push('lunettes'); if (L.acc === 2 || L.acc === 4) l.push('soleil'); if (L.acc === 5) l.push('chaine'); }
  }
  if (o.hat) l.push('chapeau'); if (o.bag) l.push('sac'); return { L, l: l.map(n => f + n) };
}
const lift = c => { const q = col(c), l = q.r * .3 + q.g * .6 + q.b * .1; return l < .03 ? q.multiplyScalar(1.35).addScalar(.006) : q; };      // very dark cloth keeps its folds
const colours = (L, fem) => { const c = { peau: col(L.peau), hair: col(L.hair), top: lift(L.jacket), bas: lift(L.jean) }; const hair = tint(c.hair, col('#4a3a30'), .12); return [c.peau, hair, c.top, col(L.top2), c.bas, col(L.bas2), col(L.shoe), col(L.shoe2), WHITE, col(L.yeux).multiplyScalar(1.5), tint(c.peau, col('#a8453f'), fem ? .72 : .45).multiplyScalar(fem ? .92 : .86), tint(c.peau, hair, .50), tint(c.top, col('#1b1e22'), .55), tint(c.bas, col('#a81c2a'), .80)]; };

// the sliders push the points about: build, weight, width of the face, jaw, nose, brows
function shape(L, name, x, y, z, nx, ny, nz, arm, out) {
  const c = L.carrure - .5, f = L.poids - .35, s = sign(x);
  if (y > 1.545 && !arm || /:(tete|c\.|b\.|cils|bouche|oeil|sourcil|casq|lun|sol)/.test(name)) {
    const v = L.visage - .5, m = L.machoire - .5, n = L.nez - .5, low = ss(1.66, 1.58, y), up = ss(1.545, 1.575, y); x *= 1 + up * (.13 * v + .09 * f + low * (.26 * m + .16 * f)); z += .010 * f * low * up;
    const k = exp(-(((y - 1.638) / .022) ** 2)) * exp(-((x / .020) ** 2)) * ss(.095, .112, z); z += k * n * .024; x *= 1 + k * n * .30; if (/sourcil/.test(name)) { const b = (L.sourcils - .5) * .005; y += ny * b * 2; z += nz * b; }
    out[0] = x; out[1] = y; out[2] = z; return;
  }
  const push = (arm ? .013 * f + .010 * c : .024 * f + .004 * c) - (L.bain && /:h\./.test(name) ? .0125 : 0), wide = .055 * c * ss(1.15, 1.36, y) + .010 * f;
  if (arm) { x += s * (wide + .004 * f) * arm; x += nx * push; z += nz * push; } else { x += s * min(1, abs(x) / .15) * wide * ss(.98, 1.10, y); x += nx * push; y += ny * push * .3; z += nz * push; const b = exp(-(((y - 1.03) / .105) ** 2)) * max(0, nz) * ss(.02, .07, z); z += .115 * max(-.10, f) * b; }
  out[0] = x; out[1] = y; out[2] = z;
}
const stack = (g, sets) => { const all = new Uint16Array(sets.reduce((s, a) => s + a[1].length, 0)), far = []; let at = 0; for (const [most, a] of sets) { all.set(a, at); far.push([most, at, a.length]); at += a.length; } g.setIndex(new THREE.BufferAttribute(all, 1)); g.setDrawRange(0, sets[0][1].length); if (far.length > 1) g.userData.far = far; };
function join(names, pal, L, slot) {
  let n = 0, m = 0, k = 0; const Q = names.map(q => S.p[q] ?? (console.warn('part', q), null)).filter(Boolean); for (const q of Q) { n += q[1]; m += q[3]; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), J = new Uint8Array(n * 4), W = new Float32Array(n * 4), I = new Uint16Array(m), ink = [], out = [0, 0, 0]; let at = 0, w = 0; const list = names.filter(q => S.p[q]);
  Q.forEach((q, e) => {
    const [a, c, b, r, parts] = q; for (let i = 0; i < c; i++) {
      const u = (a + i) * 3, v = (at + i) * 3; let arm = 0; for (let j = 0; j < 3; j++) { J[(at + i) * 4 + j] = S.B[u + j]; W[(at + i) * 4 + j] = S.W[u + j]; if (S.B[u + j] >= 4 && S.B[u + j] <= 7) arm += S.W[u + j]; N[v + j] = S.N[u + j]; }
      if (L) { shape(L, list[e], S.P[u], S.P[u + 1], S.P[u + 2], S.N[u], S.N[u + 1], S.N[u + 2], arm, out); P[v] = out[0]; P[v + 1] = out[1]; P[v + 2] = out[2]; } else { P[v] = S.P[u]; P[v + 1] = S.P[u + 1]; P[v + 2] = S.P[u + 2]; }
      const t = slot ? slot(S.K[a + i], P[v + 1], arm) : pal[S.K[a + i]]; C[v] = t.r * S.C[u]; C[v + 1] = t.g * S.C[u + 1]; C[v + 2] = t.b * S.C[u + 2];
    }
    for (let i = 0; i < r; i++) I[w + i] = S.I[b + i] + at; let z = 0; for (const [l, on] of parts) { if (on) for (let i = 0; i < l; i++) ink.push(I[w + z + i]); z += l; } at += c; w += r;
  });
  // the lighter triangles of maille.js stand behind the full ones, over the same points
  const sets = [[0, I, ink]]; for (const [most, F] of S.far ?? []) { const a = [], b = []; let v = 0; list.forEach((q, e) => { let [o, L] = F[q]; L.forEach((l, j) => { const on = Q[e][4][j][1]; for (const z = o + l; o < z; o++) { a.push(S.F[o] + v); if (on) b.push(S.F[o] + v); } }); v += Q[e][1]; }); sets.push([most, a, b]); }
  const g = new THREE.BufferGeometry(), A = (k, v, s) => g.setAttribute(k, new THREE.BufferAttribute(v, s)); A('position', P, 3); A('normal', N, 3); A('color', C, 3); A('skinIndex', J, 4); A('skinWeight', W, 4); stack(g, sets.map(s => [s[0], s[1]])); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.7);
  const line = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) line.setAttribute(k, g.attributes[k]); stack(line, sets.map(s => [s[0], s[2]])); line.boundingSphere = g.boundingSphere; return { g, line, L };
}
// in swimwear: the shirt is drawn in to the body and takes the colour of the skin. bain: trunks, or a one-piece with fem
export function person(look) {
  if (look.bain) { const k = look.peau || look.skin || SKINS[1]; look = { ...look, ...(look.fem ? { short: 1, shorts: 1, skirt: 0 } : { short: 1, shorts: 1, haut: 1, bas: 2, pieds: 0 }), jean: look.bain === 1 ? '#12a5b4' : look.bain, jacket: look.fem ? look.bain : k, shoe: k, shoe2: k }; }
  const { L, l } = choose(look), pal = colours(L, look.fem); if (look.bain) L.bain = 1; const suit = look.bain && ((k, y, arm) => k === 2 ? look.fem && arm < .30 && y < 1.415 ? pal[2] : pal[0] : k === 6 || k === 7 || k === 8 && y < .1 ? pal[0] : pal[k]), r = join(l, pal, L, suit); r.scale = .94 + L.taille * .12; return r; }
// the light body of the passers-by, for people who only fill a room
export function extra(look) {
  const fem = look.fem ? 1 : 0, has = [0, look.long, look.bag, look.skirt, look.hat, look.bun, look.curls, look.beard], c = [look.skin || SKINS[1], look.hair || '#2a1f18', look.jacket || '#2b3440', look.jean || '#414956', look.shoe || '#d8d4ca', '#fff'].map(col); c[6] = c[2]; c[7] = c[3];
  const r = join([(fem ? 'f:' : 'h:') + 'foule1'], null, null, (k, y) => { const m = k & 15; return m === 6 && look.short && y < 1.215 || m === 7 && (look.skirt || look.shorts && y < .52) ? c[0] : c[m]; }), q = S.p[(fem ? 'f:' : 'h:') + 'foule1'];
  for (const g of [r.g, r.line]) { const I = g.index.array; stack(g, (g.userData.far ?? [[0, 0, I.length]]).map(([most, from, n]) => { const o = []; for (let i = from; i < from + n; i += 3) { const k = S.K[q[0] + I[i]] >> 4; if (!k || has[k]) o.push(I[i], I[i + 1], I[i + 2]); } return [most, o]; })); } r.scale = 1; return r;
}
// the same, in the form the crowd shader of people.js reads: two bones and what each point is made of
const FLAG = [0, OPT.long, OPT.bag, OPT.skirt, OPT.hat, OPT.bun, OPT.curls, OPT.beard], ORDER = [0, 1, 2, 3, 9, 10, 4, 5, 11, 12, 13, 6, 7, 8];
export function walker(fem, far) {
  const [a, n, b, m] = S.p[(fem ? 'f:' : 'h:') + (far ? 'foule2' : 'foule1')], g = new THREE.BufferGeometry(), aB = new Float32Array(n * 4), aO = new Float32Array(n);
  for (let i = 0; i < n; i++) { const u = (a + i) * 3, w = S.W[u] + S.W[u + 1]; aB.set([ORDER[S.B[u]], ORDER[S.B[u + 1]], w ? S.W[u + 1] / w : 0, S.K[a + i] & 15], i * 4); aO[i] = FLAG[S.K[a + i] >> 4]; }
  for (const [k, v] of [['position', S.P], ['normal', S.N], ['color', S.C]]) g.setAttribute(k, new THREE.BufferAttribute(v.slice(a * 3, (a + n) * 3), 3)); stack(g, [[0, S.I.slice(b, b + m)], ...far ? [] : (S.far ?? []).map(([most, F]) => { const [o, L] = F[(fem ? 'f:' : 'h:') + 'foule1']; return [most, S.F.slice(o, o + L.reduce((s, l) => s + l, 0))]; })]); return { g, aB, aO };
}

/* ---------- flat tones and ink ---------- */
const ramp = new THREE.DataTexture(new Uint8Array([66, 66, 66, 255, 158, 158, 158, 255, 255, 255, 255, 255]), 3, 1); ramp.needsUpdate = true;
export const toon = (o = {}) => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, color: new THREE.Color().setScalar(.62), ...o });
// a dark edge where the shape turns away: the ink line of those too many to be drawn twice
export const EDGE = 'float rk=dot(normal,normalize(vViewPosition));gl_FragColor.rgb*=mix(.10,1.,smoothstep(.16,.30,rk));\n';
export const inked = m => { const f = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + EDGE); }; m.customProgramCacheKey = () => k + 'encre'; return m; };
const OPEN = 'totalEmissiveRadiance+=diffuseColor.rgb*(uHor*.30*(1.-.80*uNight)+uNight*vec3(.055,.055,.070));\n';      // shade stays readable
export const FLESH = patch(toon(), { key: 'bd', emit: OPEN });
export const INK = new THREE.MeshBasicMaterial({ color: '#08070a', side: THREE.BackSide, fog: false });
// the line keeps about the same width on the screen, near or far
INK.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n{vec4 iv=modelViewMatrix*vec4(transformed,1.);transformed+=normalize(objectNormal)*clamp(-iv.z*.00115,.0018,.011)*(position.y>1.56?.8:1.);}'); }; INK.customProgramCacheKey = () => 'encre';
