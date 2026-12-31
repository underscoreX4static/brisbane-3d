// Packs the models of the game with meshoptimizer: public/car-*.bin -> public/maille-*.bin, public/persos-bd.bin -> public/maille-persos.bin.
// The sources are only read. Same points, same triangles: they are put in a better order and coded shorter. Cars also get two lighter sets of triangles for far away, over the same points.
// NODE_DIR=<folder with node_modules/meshoptimizer> node tools/pre-unity/meshopt.mjs [folder for the manifest]        needs meshoptimizer 1.3.0 (MIT)
// File, gzipped: length of the header (4 bytes), header (JSON), then the coded streams. Read by public/maille.js.
import { createRequire } from 'node:module'; import { createHash } from 'node:crypto'; import { gzipSync, gunzipSync } from 'node:zlib'; import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const need = createRequire((process.env.NODE_DIR ?? process.cwd()) + '/x.js'), { MeshoptEncoder: E, MeshoptSimplifier: S } = need('meshoptimizer'); await E.ready; await S.ready;
const pub = new URL('../../public/', import.meta.url), sum = b => createHash('sha256').update(b).digest('hex').slice(0, 16), rows = [];
const open = f => { const raw = readFileSync(new URL(f, pub)), b = raw[0] === 31 && raw[1] === 139 ? gunzipSync(raw) : raw, n = b.readUInt32LE(0); return { raw, head: JSON.parse(b.subarray(4, 4 + n)), cut: (o, l) => new Uint8Array(b.buffer.slice(b.byteOffset + 4 + n + o, b.byteOffset + 4 + n + o + l)) }; };
// how many points the graphics card works out for each triangle, with a memory of 16 of them
const acmr = ix => { const c = []; let miss = 0; for (const v of ix) if (!c.includes(v)) { miss++; c.push(v); if (c.length > 16) c.shift(); } return +(miss / (ix.length / 3)).toFixed(3); };
class Pack {
  constructor() { this.L = []; this.at = 0; }
  add(b) { const r = [this.at, b.length]; this.L.push(Buffer.from(b)); this.at += b.length; return r; }
  points(a, n, step) { return [...this.add(E.encodeVertexBuffer(a, n, step)), n, step]; }
  faces(ix) { return [...this.add(E.encodeIndexBuffer(new Uint8Array(ix.buffer, ix.byteOffset, ix.byteLength), ix.length, 4)), ix.length]; }
  write(name, from, head, info) { const h = Buffer.from(JSON.stringify(head)), n = Buffer.alloc(4); n.writeUInt32LE(h.length); const out = gzipSync(Buffer.concat([n, h, ...this.L]), { level: 9 }); writeFileSync(new URL(name, pub), out); rows.push({ source: from.name, sourceSha256: sum(from.raw), sourceOctets: from.raw.length, derive: name, deriveSha256: sum(out), deriveOctets: out.length, gain: +(100 * (1 - out.length / from.raw.length)).toFixed(1), ...info }); }
}
const wide4 = (src, n, from) => { const o = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < from; k++) o[i * 4 + k] = src[i * from + k]; return o; };

for (const f of readdirSync(pub).filter(f => /^car-.*\.bin$/.test(f))) {
  const s = open(f), P = new Pack(), { parts, ...head } = s.head, list = []; s.name = f; let t0 = 0, t1 = 0, t2 = 0, was = 0, now = 0;
  for (const p of parts) {
    const ix = p.wide ? new Uint32Array(s.cut(p.i, p.t * 12).buffer) : Uint32Array.from(new Uint16Array(s.cut(p.i, p.t * 6).buffer)); was += acmr(ix) * p.t;
    const [to, n] = E.reorderMesh(ix, true, true), q = new Uint16Array(s.cut(p.p, p.n * 6).buffer), nn = s.cut(p.nn, p.n * 3), cc = s.cut(p.c, p.n * 3), a = new Uint16Array(n * 4), b = new Uint8Array(n * 3), c = new Uint8Array(n * 3), pos = new Float32Array(n * 3), at = new Float32Array(n * 6), I8 = new Int8Array(nn.buffer);
    for (let i = 0; i < p.n; i++) { const j = to[i]; if (j === 0xffffffff) continue; for (let k = 0; k < 3; k++) { a[j * 4 + k] = q[i * 3 + k]; b[j * 3 + k] = nn[i * 3 + k]; c[j * 3 + k] = cc[i * 3 + k]; pos[j * 3 + k] = p.min[k] + q[i * 3 + k] / 65535 * p.size[k]; at[j * 6 + k] = I8[i * 3 + k] / 127; at[j * 6 + 3 + k] = cc[i * 3 + k] / 255; } }
    now += acmr(ix) * p.t; const far = [], scale = S.getScale(pos, 3); let last = p.t;
    // nothing moves by more than 1.2 cm, then 5 cm; a set that saves less than a quarter is not kept
    for (const [share, most] of [[.5, .012], [.2, .05]]) { const [g] = S.simplifyWithAttributes(ix, pos, 3, at, 6, [.3, .3, .3, .5, .5, .5], null, Math.ceil(ix.length * share / 3) * 3, most / scale, ['Permissive']); if (g.length && g.length / 3 < last * .75) { const o = new Uint32Array(g); E.reorderMesh(Uint32Array.from(o), true, true); far.push([most, P.faces(o)]); last = o.length / 3; } }
    t0 += p.t; t1 += far.find(l => l[0] === .012)?.[1][2] / 3 || p.t; t2 += last;
    list.push({ k: p.k, t: p.t, min: p.min, size: p.size, p: P.points(new Uint8Array(a.buffer), n, 8), n: P.points(wide4(b, n, 3), n, 4), c: P.points(wide4(c, n, 3), n, 4), i: P.faces(ix), far });
  }
  P.write(f.replace('car-', 'maille-'), s, { v: 1, ...head, parts: list }, { triangles: t0, triangles1cm: t1, triangles5cm: t2, pointsParTriangle: [+(was / t0).toFixed(2), +(now / t0).toFixed(2)] });
}
{ // people: the order of points and triangles means something here (bd.js reads slices), so it does not change
  const s = open('persos-bd.bin'), P = new Pack(), { n, i, p } = s.head, b = s.cut(0, n * 18), ix = new Uint16Array(s.cut(n * 18 + (4 - n * 18 % 4) % 4, i * 2).buffer), a = new Uint8Array(n * 8), rest = [[6, 3], [10, 3], [13, 3], [16, 2]].map(([from, w]) => { const o = new Uint8Array(n * 4); for (let j = 0; j < n; j++) for (let k = 0; k < w; k++) o[j * 4 + k] = b[j * 18 + from + k]; return o; }); s.name = 'persos-bd.bin';
  for (let j = 0; j < n; j++) { for (let k = 0; k < 6; k++) a[j * 8 + k] = b[j * 18 + k]; a[j * 8 + 6] = b[j * 18 + 9]; }
  // three lighter sets of triangles over the same points, piece by piece, so that hats, bags and inked parts stay apart. Joints, colours and folds hold the points back.
  // far: [metres a point may move, { part: [first index, [indices of each piece]] }]; the lists stand one after the other in ff
  const D = new DataView(b.buffer, b.byteOffset), pos = new Float32Array(n * 3), at = new Float32Array(n * 32), far = [], all = [], tri = []; for (let j = 0; j < n; j++) { for (let k = 0; k < 3; k++) { pos[j * 3 + k] = D.getInt16(j * 18 + k * 2, true) / 32767 * 2; at[j * 32 + k] = D.getInt8(j * 18 + 6 + k) / 127; } const w = [b[j * 18 + 16], b[j * 18 + 17]]; w.push(Math.max(0, 255 - w[0] - w[1])); at[j * 32 + 3] = b[j * 18 + 13] / 170; at[j * 32 + 4 + Math.min(13, b[j * 18 + 9] & 15)] = 1; for (let k = 0; k < 3; k++) at[j * 32 + 18 + b[j * 18 + 10 + k]] += w[k] / 255; }
  const weigh = [.25, .25, .25, .1, ...Array(14).fill(.3), ...Array(14).fill(.3)];
  for (const most of [.008, .025, .06]) { const set = {}; let sum = 0; for (const [name, [from, many, first, , pieces]] of Object.entries(p)) { let o = first; const start = all.length, L = pieces.map(([l]) => { const by = new Map(), was = all.length; for (let q = o; q < o + l; q += 3) { const f = b[(from + ix[q]) * 18 + 9] >> 4; (by.get(f) ?? by.set(f, []).get(f)).push(ix[q], ix[q + 1], ix[q + 2]); } o += l;
    for (const list of by.values()) { const P3 = pos.subarray(from * 3, (from + many) * 3), [g] = S.simplifyWithAttributes(Uint32Array.from(list), P3, 3, at.subarray(from * 32, (from + many) * 32), 32, weigh, null, 0, most / S.getScale(P3, 3), []); const out = Uint32Array.from(g); if (out.length) E.reorderMesh(Uint32Array.from(out), true, true); for (const v of out) all.push(v); } return all.length - was; }); set[name] = [start, L]; sum += all.length - start; } far.push([most, set]); tri.push(sum / 3); }
  P.write('maille-persos.bin', s, { v: 1, n, i, p, a: P.points(a, n, 8), r: rest.map(o => P.points(o, n, 4)), f: P.faces(Uint32Array.from(ix)), far, ff: P.faces(Uint32Array.from(all)) }, { triangles: i / 3, trianglesParNiveau: tri });
}
console.table(rows.map(({ source, sourceOctets, deriveOctets, gain, triangles, triangles1cm, triangles5cm, pointsParTriangle }) => ({ source, sourceOctets, deriveOctets, gain, triangles, triangles1cm, triangles5cm, pts: pointsParTriangle?.join(' -> ') })));
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ outil: 'tools/pre-unity/meshopt.mjs', meshoptimizer: '1.3.0 (MIT)', fichiers: rows }, null, 1));
