// A building exported by tools/star.cjs (GLB) made fit for Unity: points shared between triangles, unused ones left out, and two lighter levels (_LOD1, _LOD2). Nothing compressed.
// NODE_DIR=<folder with node_modules> node tools/pre-unity/batiment.mjs <in.glb> <out.glb>
import { createRequire } from 'node:module'; import { statSync } from 'node:fs'; import { gzipSync } from 'node:zlib';
const need = createRequire((process.env.NODE_DIR ?? process.cwd()) + '/x.js'), { NodeIO } = need('@gltf-transform/core'), { ALL_EXTENSIONS } = need('@gltf-transform/extensions'), F = need('@gltf-transform/functions'), { MeshoptSimplifier: S, MeshoptEncoder: E } = need('meshoptimizer'); await S.ready; await E.ready;
const [from, to] = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': E }), doc = await io.read(from), R = doc.getRoot(), count = () => { let t = 0, v = 0; for (const n of R.listNodes()) for (const p of n.getMesh()?.listPrimitives() ?? []) { const a = p.getAttribute('POSITION').getCount(); v += a; t += (p.getIndices()?.getCount() ?? a) / 3; } return { triangles: t, points: v }; };
const before = count(); await doc.transform(F.dedup(), F.weld()); const welded = count(), buf = R.listBuffers()[0], sum = [0, 0, 0]; let i = 0;
for (const n of R.listNodes()) {
  const mesh = n.getMesh(); if (!mesh) continue; const name = `${n.getParentNode()?.getName() || 'piece'}_${n.getName() || ++i}`.replace(/_LOD\d/g, ''), group = doc.createNode(name).setTranslation(n.getTranslation()).setRotation(n.getRotation()).setScale(n.getScale()), up = n.getParentNode() ?? R.getDefaultScene() ?? R.listScenes()[0]; up.addChild(group); up.removeChild(n); group.addChild(n); n.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]).setName(name + '_LOD0');
  const tri = m => m.listPrimitives().reduce((s, p) => s + p.getIndices().getCount() / 3, 0); let last = tri(mesh); sum[0] += last; const lv = [];
  for (const [level, share, most] of [[1, .5, .02], [2, .2, .15]]) {
    const m = doc.createMesh(`${name}_LOD${level}`); for (const p of mesh.listPrimitives()) { const P = Float32Array.from(p.getAttribute('POSITION').getArray()), ix = Uint32Array.from(p.getIndices().getArray()), N = p.getAttribute('NORMAL').getArray(), [g] = S.simplifyWithAttributes(ix, P, 3, Float32Array.from(N), 3, [.3, .3, .3], null, Math.ceil(ix.length * share / 3) * 3, most / S.getScale(P, 3), ['Permissive', 'Prune']); if (g.length) { const q = p.clone().setIndices(doc.createAccessor().setType('SCALAR').setArray(Uint32Array.from(g)).setBuffer(buf)); m.addPrimitive(q); } }
    const t = m.listPrimitives().length ? tri(m) : 0; if (t && t < last * .8) { lv.push(m); group.addChild(doc.createNode(`${name}_LOD${lv.length}`).setMesh(m)); last = t; } sum[level] += last;
  }
}
// each level with its own points only
for (const m of R.listMeshes()) for (const p of m.listPrimitives()) F.compactPrimitive(p); await doc.transform(F.prune({ keepAttributes: true }));
await io.write(to, doc); const std = statSync(to).size; const { size } = await (async () => { const d = F.cloneDocument(doc); await d.transform(F.meshopt({ encoder: E, level: 'medium' })); return { size: (await io.writeBinary(d)).length }; })();
console.log(JSON.stringify({ avant: { octets: statSync(from).size, ...before }, points: welded.points, trianglesParNiveau: sum, octets: std, octetsMeshopt: size }));
