// A model cleaned in Blender (batiment.py, blender.py) made short, for Three.js and Unity: lighter levels over the same points, and numbers no longer than they need to be.
// NODE_DIR=<folder with node_modules> node tools/pre-unity/batiment.mjs <in.glb> <out.glb> [levels: metres a point may move, 0.05,0.3 ; 0 when the file has its own] [out-meshopt.glb]
// out.glb: KHR_mesh_quantization, opened by Three.js, Blender 4+ and Unity (glTFast). out-meshopt.glb: also EXT_meshopt_compression, several times shorter, for Three.js (MeshoptDecoder) and Unity (glTFast with com.unity.meshopt.decompress); Blender does not open it.
import { createRequire } from 'node:module'; import { statSync, readFileSync } from 'node:fs'; import { gzipSync } from 'node:zlib';
const need = createRequire((process.env.NODE_DIR ?? process.cwd()) + '/x.js'), { NodeIO } = need('@gltf-transform/core'), { ALL_EXTENSIONS, KHRMeshQuantization } = need('@gltf-transform/extensions'), F = need('@gltf-transform/functions'), { MeshoptSimplifier: S, MeshoptEncoder: E, MeshoptDecoder: D } = need('meshoptimizer'); await S.ready; await E.ready; await D.ready;
const [from, to, how = '0.05,0.3', short] = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': E, 'meshopt.decoder': D }), doc = await io.read(from), R = doc.getRoot(), buf = R.listBuffers()[0];
const tri = m => m.listPrimitives().reduce((s, p) => s + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0), sizes = how.split(',').map(Number).filter(Boolean), sum = [0, ...sizes.map(() => 0)];
await doc.transform(F.dedup({ keepUniqueNames: true }), F.weld());
for (const n of R.listNodes()) {
  const mesh = n.getMesh(); if (!mesh) continue; sum[0] += tri(mesh); if (!sizes.length) continue; let last = tri(mesh); const name = n.getName() || 'piece', lv = [];
  sizes.forEach((most, j) => {
    const m = doc.createMesh(`${name}_LOD${j + 1}`); for (const p of mesh.listPrimitives()) { const P = Float32Array.from(p.getAttribute('POSITION').getArray()), N = p.getAttribute('NORMAL').getArray(), C = p.getAttribute('COLOR_0'), n = P.length / 3, A = new Float32Array(n * 6), c = []; for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) A[i * 6 + k] = N[i * 3 + k]; if (C) { C.getElement(i, c); for (let k = 0; k < 3; k++) A[i * 6 + 3 + k] = c[k]; } }
      const [g] = S.simplifyWithAttributes(Uint32Array.from(p.getIndices().getArray()), P, 3, A, 6, [.3, .3, .3, .5, .5, .5], null, 0, most / S.getScale(P, 3), ['Permissive', 'Prune']); if (g.length) m.addPrimitive(p.clone().setIndices(doc.createAccessor().setType('SCALAR').setArray(n > 65535 ? Uint32Array.from(g) : Uint16Array.from(g)).setBuffer(buf))); }
    const t = m.listPrimitives().length ? tri(m) : 0; if (t && t < last * .8) { lv.push(m); last = t; } else m.dispose(); sum[j + 1] += last;
  });
  if (lv.length) { const g = doc.createNode(name); for (const [i, m] of [mesh, ...lv].entries()) g.addChild(doc.createNode(`${name}_LOD${i}`).setMesh(m)); n.setMesh(null); n.addChild(g); }
}
// numbers: positions on 16 bits over the size of each piece, normals on 8, colours on 16. A piece keeps its own pivot
doc.createExtension(KHRMeshQuantization).setRequired(true); const seen = new Map(); let grid = 0;
const box = a => { const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (let i = 0; i < a.length; i++) { const k = i % 3; b[k] = Math.min(b[k], a[i]); b[k + 3] = Math.max(b[k + 3], a[i]); } return b; };
for (const mesh of R.listMeshes()) for (const p of mesh.listPrimitives()) for (const k of p.listSemantics()) {
  const a = p.getAttribute(k); if (seen.has(a)) continue; const n = a.getCount();
  if (k === 'NORMAL') { const o = new Int8Array(n * 3), v = []; for (let i = 0; i < n; i++) { a.getElement(i, v); for (let e = 0; e < 3; e++) o[i * 3 + e] = Math.round(v[e] * 127); } a.setArray(o).setNormalized(true); }
  if (k === 'COLOR_0') { const w = a.getElementSize(), solid = (() => { if (w < 4) return true; const v = []; for (let i = 0; i < n; i++) if (a.getElement(i, v)[3] < .999) return false; return true; })(), m = solid ? 3 : 4, o = new Uint16Array(n * m), v = []; for (let i = 0; i < n; i++) { a.getElement(i, v); for (let e = 0; e < m; e++) o[i * m + e] = Math.round(Math.min(1, Math.max(0, v[e])) * 65535); } a.setType(m === 3 ? 'VEC3' : 'VEC4').setArray(o).setNormalized(true); }
  seen.set(a, k);
}
// one scale and one place for each mesh node: the numbers are 0..65535 and the node puts them back
const boxes = new Map(); for (const mesh of R.listMeshes()) for (const p of mesh.listPrimitives()) { const a = p.getAttribute('POSITION'); boxes.set(mesh, [...(boxes.get(mesh) ?? []), a]); }
const groups = []; for (const [mesh, L] of boxes) { const g = groups.filter(q => L.some(a => q.a.has(a))); const one = { a: new Set(L), m: [mesh] }; for (const q of g) { q.a.forEach(a => one.a.add(a)); one.m.push(...q.m); groups.splice(groups.indexOf(q), 1); } groups.push(one); }
for (const { a, m } of groups) { const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (const q of a) box(q.getArray()).forEach((v, k) => { b[k] = k < 3 ? Math.min(b[k], v) : Math.max(b[k], v); }); const s = Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 65535; grid = Math.max(grid, s);
  for (const q of a) { const src = q.getArray(), o = new Uint16Array(src.length); for (let i = 0; i < src.length; i++) o[i] = Math.round((src[i] - b[i % 3]) / s); q.setArray(o).setNormalized(false); }
  for (const n of R.listNodes()) if (m.includes(n.getMesh())) { const x = doc.createNode(n.getName() + '_q').setMesh(n.getMesh()).setTranslation([b[0], b[1], b[2]]).setScale([s, s, s]); if (n.listChildren().length || n.getScale().some(v => v !== 1) || n.getTranslation().some(v => v) || n.getRotation().some((v, i) => v !== +(i === 3))) { n.setMesh(null); n.addChild(x); } else { n.setTranslation([b[0], b[1], b[2]]).setScale([s, s, s]); x.dispose(); } } }
await doc.transform(F.prune({ keepAttributes: true, keepLeaves: true })); await io.write(to, doc);
let points = 0; const once = new Set(); for (const m of R.listMeshes()) for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'); if (!once.has(a)) { once.add(a); points += a.getCount(); } } const r = { source: statSync(from).size, octets: statSync(to).size, gzip: gzipSync(readFileSync(to)).length, points, trianglesParNiveau: sum, pasMm: +(grid * 1000).toFixed(2) };
if (short) { await doc.transform(F.reorder({ encoder: E, target: 'size' })); doc.createExtension(need('@gltf-transform/extensions').EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: need('@gltf-transform/extensions').EXTMeshoptCompression.EncoderMethod.QUANTIZE }); await io.write(short, doc); r.octetsMeshopt = statSync(short).size; }
console.log('RESULTAT', JSON.stringify(r));
