// Turns a detailed 3D car (.glb) into a small file the game can load on a phone: public/car-<key>.bin
// node tools/cars.mjs <folder with the .glb files> [key...]     needs: npm i @gltf-transform/core @gltf-transform/extensions meshoptimizer draco3dgltf sharp
// To add a car: put its .glb in the folder, describe it in CARS below, run this, then add its line in public/collection.js and its credit in public/credits.html.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const need = createRequire(process.cwd() + '/x.js'), { NodeIO } = need('@gltf-transform/core'), { ALL_EXTENSIONS } = need('@gltf-transform/extensions'), { MeshoptDecoder, MeshoptSimplifier } = need('meshoptimizer'), sharp = need('sharp'), draco = need('draco3dgltf');
// part(node, material) says what a piece is: paint, dark, chrome, glass, head, tail, inside, wheel or null to leave it out. nose: where the front points in the file
const race = (n, m) => /^wheel/.test(n) ? 'wheel' : /^caliper|^brake/.test(n) ? 'dark' : { paint: 'paint', glass: 'glass', headlight: 'head', taillight: 'tail', interior: 'inside', metal: 'chrome' }[n] || 'dark', KEEP = { paint: 15000, dark: 8000, chrome: 4000, glass: 1500, head: 1600, tail: 1400, inside: 5000, wheel: 2600 };
const CARS = {
  amg: { file: 'amg.glb', nose: -1, part: race, lamps: 1 }, sls: { file: 'sls.glb', nose: -1, part: race, lamps: 1 }, r8: { file: 'audi.glb', nose: -1, part: race, lamps: 1 }, r8evo: { file: 'r8evo.glb', nose: -1, part: race, lamps: 1 }, huracan: { file: 'huracan.glb', nose: -1, part: race, lamps: 1 },
  f458: { file: 'ferrari.glb', nose: -1, keep: { inside: 9000, paint: 26000, dark: 19000, wheel: 4200 }, tint: { metal_gray: [.03, .03, .032], metal_chrome: [.02, .02, .022], Carbon_Fiber: [.03, .03, .03], Carpet: [.05, .05, .05], Interior_light: [.006, .006, .007], Interior_dark: [.022, .022, .022], plastic_gray: [.03, .03, .03], Leather: [.04, .034, .03], rim: [.42, .43, .45] }, part: (n, m, up) => /^wheel_/.test(up) ? n === 'brake' ? 'dark' : 'wheel' : /^steering|^trim$|^leather|^carpet|^carbon/.test(n) ? 'inside' : { body: 'paint', glass: 'glass', lights: 'head', leds: 'tail', lights_red: 'tail', brakes: 'tail', metal: 'dark', chrome: 'dark', yellow_trim: 'dark', blue: null }[n] ?? 'dark' },
  m4: { file: 'bmw-m4.web.glb', nose: 1, length: 4.794, keep: { dark: 13000, chrome: 3000 }, part: (n, m) => /m8rim/.test(m) ? 'wheel' : /zx1|body15|livery/.test(m) ? 'paint' : /windows/.test(m) ? 'glass' : /led11/.test(m) ? 'head' : /redlight/.test(m) ? 'tail' : /headlight/.test(m) ? 'glass' : /engine|dash/.test(m) ? null : 'dark', solid: /zx1|body15|livery/, tint: { Meshesm8rim1Mtl: [.09, .09, .1], Meshesm8rim0011Mtl: [.012, .012, .013] } },
};
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco.createDecoderModule(), 'meshopt.decoder': MeshoptDecoder }); await MeshoptSimplifier.ready;
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, srgb = v => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pixels = new Map(), image = async t => { if (!t) return null; if (!pixels.has(t)) { const { data, info } = await sharp(Buffer.from(t.getImage())).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); pixels.set(t, { data, w: info.width, h: info.height }); } return pixels.get(t); };
const pick = (im, u, v) => { const x = clamp(Math.floor((u - Math.floor(u)) * im.w), 0, im.w - 1), y = clamp(Math.floor((v - Math.floor(v)) * im.h), 0, im.h - 1), i = (y * im.w + x) * 4; return [...im.data.subarray(i, i + 4)].map(q => q / 255); };

async function convert(key, dir) {
  const C = CARS[key], doc = await io.read(`${dir}/${C.file}`), tris = [];                     // one flat list: part, corners (position, normal), colour
  for (const n of doc.getRoot().listNodes()) {
    const mesh = n.getMesh(); if (!mesh) continue; const M = n.getWorldMatrix();
    for (const p of mesh.listPrimitives()) {
      const m = p.getMaterial(), kind = C.part(n.getName(), m?.getName() || '', n.getParentNode()?.getName() || ''); if (!kind) continue;
      const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), UV = p.getAttribute('TEXCOORD_0'), I = p.getIndices(), base = UV && await image(m.getBaseColorTexture()), mr = UV && await image(m.getMetallicRoughnessTexture()), f = m.getBaseColorFactor(), wn = [];
      const pos = i => { const a = P.getElement(i, []); return [0, 1, 2].map(k => M[k] * a[0] + M[4 + k] * a[1] + M[8 + k] * a[2] + M[12 + k]); }, nor = i => { const a = N.getElement(i, []), b = [0, 1, 2].map(k => M[k] * a[0] + M[4 + k] * a[1] + M[8 + k] * a[2]), l = Math.hypot(...b) || 1; return b.map(v => v / l); };
      for (let t = 0; t < I.getCount(); t += 3) {
        const ix = [0, 1, 2].map(k => I.getScalar(t + k)), uv = UV ? UV.getElement(ix[0], []) : null; let c = f.slice(0, 3), metal = m.getMetallicFactor();
        if (base) { const q = pick(base, ...uv); if (q[3] < .3 && kind !== 'glass') continue; c = c.map((v, k) => v * lin(q[k])); } if (mr) metal *= pick(mr, ...uv)[2]; if (C.solid?.test(m.getName())) c = [.9, .9, .9]; 
        c = (kind === 'wheel' && /metal/.test(m.getName()) ? C.tint?.rim : C.tint?.[m.getName()]) ?? c; tris.push({ kind: kind === 'dark' && metal > .6 && Math.max(...c) > .12 ? 'chrome' : kind, p: ix.map(pos), n: ix.map(nor), c });
      }
    }
  }
  // stand it on the ground, centred, front to +z; mirrored when the file has its nose the other way, which also puts the wheel on the right, as in Australia
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of tris) for (const q of t.p) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q[k]); hi[k] = Math.max(hi[k], q[k]); }
  const wheels = tris.filter(t => t.kind === 'wheel'); let y0 = 1e9; for (const t of wheels) for (const q of t.p) y0 = Math.min(y0, q[1]); const s = C.length ? C.length / (hi[2] - lo[2]) : 1, cx = (lo[0] + hi[0]) / 2, cz = (lo[2] + hi[2]) / 2;
  for (const t of tris) { t.p = t.p.map(q => [(q[0] - cx) * s, (q[1] - y0) * s, (q[2] - cz) * s * C.nose]); t.n = t.n.map(q => [q[0], q[1], q[2] * C.nose]); if (C.nose < 0) { t.p.reverse(); t.n.reverse(); } }
  // one wheel per axle, seen from the left (+x); the other side is its mirror image
  const groups = {}, put = (k, t) => (groups[k] ??= []).push(t), hub = {}; for (const t of tris) if (t.kind !== 'wheel') put(t.kind, t);
  for (const [k, sg] of [['front', 1], ['rear', -1]]) { const L = wheels.filter(t => { const x = (t.p[0][0] + t.p[1][0] + t.p[2][0]) / 3, z = (t.p[0][2] + t.p[1][2] + t.p[2][2]) / 3; return x > 0 && z * sg > 0; }), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const t of L) for (const q of t.p) for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], q[i]); b[i] = Math.max(b[i], q[i]); } const o = a.map((v, i) => (v + b[i]) / 2); hub[k] = { x: +o[0].toFixed(3), z: +o[2].toFixed(3), R: +((b[1] - a[1]) / 2).toFixed(3) }; for (const t of L) put('wheel_' + k, { ...t, p: t.p.map(q => q.map((v, i) => v - o[i])) }); }
  const head = { hub, L: +((hi[2] - lo[2]) * s).toFixed(3), W: +((hi[0] - lo[0]) * s).toFixed(3), H: +((hi[1] - y0) * s).toFixed(3), parts: [] }, body = []; let at = 0, total = 0; const add = b => { const pad = (4 - b.byteLength % 4) % 4; body.push(Buffer.from(b.buffer, b.byteOffset, b.byteLength), Buffer.alloc(pad)); const r = at; at += b.byteLength + pad; return r; };
  for (const [k, L] of Object.entries(groups)) {
    const map = new Map(), pos = [], nor = [], cs = [], ix = []; for (const t of L) for (let i = 0; i < 3; i++) { const id = [...t.p[i].map(v => Math.round(v * 5000)), ...t.n[i].map(v => Math.round(v * 12)), ...t.c.map(v => Math.round(v * 40))].join(); let j = map.get(id); if (j === undefined) { j = map.size; map.set(id, j); pos.push(...t.p[i]); nor.push(...t.n[i]); cs.push(...t.c); } ix.push(j); }
    const P = new Float32Array(pos), A = new Float32Array(cs.length * 2); for (let i = 0; i < cs.length / 3; i++) { A.set(nor.slice(i * 3, i * 3 + 3), i * 6); A.set(cs.slice(i * 3, i * 3 + 3), i * 6 + 3); }
    const want = ({ ...KEEP, ...C.keep }[k.replace(/_.*/, '')]) * 3; let I = new Uint32Array(ix); if (I.length > want) { const go = (e, f) => MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(ix), P, 3, A, 6, [.35, .35, .35, .6, .6, .6], null, want, e, f)[0]; I = go(.02, []); if (I.length > want * 1.2) I = go(.03, ['Permissive']); if (I.length > want * 1.2) I = go(.2, ['Permissive', 'Prune']); }
    // turn every triangle to face the way its shading says, and shade the slivers left by the simplification like their own plane
    const at3 = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], cross = (a, b, c) => { const u = b.map((v, q) => v - a[q]), w = c.map((v, q) => v - a[q]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; return n.map(v => v / l); };
    { const F = [], X = [...P], extra = (i, n) => { const j = X.length / 3; X.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); nor.push(...n); cs.push(cs[i * 3], cs[i * 3 + 1], cs[i * 3 + 2]); return j; }; for (let t = 0; t < I.length; t += 3) { let q = [I[t], I[t + 1], I[t + 2]], n = cross(...q.map(at3)); const d = q.map(i => nor[i * 3] * n[0] + nor[i * 3 + 1] * n[1] + nor[i * 3 + 2] * n[2]), s = d[0] + d[1] + d[2]; if (s < 0) { q = [q[0], q[2], q[1]]; n = n.map(v => -v); d.forEach((v, i) => d[i] = -v); [d[1], d[2]] = [d[2], d[1]]; } F.push(...q.map((i, k) => d[k] < .25 ? extra(i, n) : i)); } I = new Uint32Array(F); var Q = new Float32Array(X); }
    const used = new Map(), J = I.map(i => { let j = used.get(i); if (j === undefined) used.set(i, j = used.size); return j; }), V = [...used.keys()], a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const i of V) for (let q = 0; q < 3; q++) { a[q] = Math.min(a[q], Q[i * 3 + q]); b[q] = Math.max(b[q], Q[i * 3 + q]); }
    const size = b.map((v, q) => (v - a[q]) || 1), qp = new Uint16Array(V.length * 3), qn = new Int8Array(V.length * 3), qc = new Uint8Array(V.length * 3); V.forEach((i, n) => { for (let q = 0; q < 3; q++) { qp[n * 3 + q] = Math.round((Q[i * 3 + q] - a[q]) / size[q] * 65535); qn[n * 3 + q] = Math.round(clamp(nor[i * 3 + q], -1, 1) * 127); qc[n * 3 + q] = Math.round(clamp(srgb(cs[i * 3 + q]), 0, 1) * 255); } });
    const wide = V.length > 65535; head.parts.push({ k, n: V.length, t: J.length / 3, wide, min: a.map(v => +v.toFixed(5)), size: size.map(v => +v.toFixed(5)), p: add(qp), nn: add(qn), c: add(qc), i: add(wide ? new Uint32Array(J) : new Uint16Array(J)) }); total += J.length / 3;
  }
  const h = Buffer.from(JSON.stringify(head)), H = Buffer.concat([h, Buffer.alloc((4 - h.length % 4) % 4, 32)]), n = Buffer.alloc(4); n.writeUInt32LE(H.length); const out = gzipSync(Buffer.concat([n, H, ...body]), { level: 9 }); writeFileSync(new URL(`../public/car-${key}.bin`, import.meta.url), out);
  console.log(key, 'triangles', tris.length, '->', total, `${(out.length / 1024) | 0} KB`, JSON.stringify({ hub, L: head.L, W: head.W, H: head.H }), head.parts.map(p => p.k + ':' + p.t).join(' '));
}
const [dir, ...only] = process.argv.slice(2); for (const k of only.length ? only : Object.keys(CARS)) await convert(k, dir);
