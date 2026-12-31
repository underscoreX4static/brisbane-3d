# A building of the game (GLB from tools/star.cjs) cleaned in Blender: points shared again, flat faces cut into pieces for nothing made whole, UVs without a picture left out.
# Colours, edges and the normals of round shapes are kept: two faces are joined only when they lie in one plane, with one colour and one material.
# <python with bpy 5.3> tools/pre-unity/batiment.py <in.glb> <out.glb> [out.blend]
import bpy, bmesh, sys, os, json, math, time
import numpy as np
src, dst = sys.argv[1:3]; t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); L = [o for o in bpy.data.objects if o.type == 'MESH']
def state():
    n = [0, 0, 0.]; lo, hi = np.full(3, 1e9), np.full(3, -1e9); bpy.context.view_layer.update()
    for o in L:
        m = o.data; m.calc_loop_triangles(); n[0] += len(m.loop_triangles); n[1] += len(m.vertices); a = np.empty(len(m.polygons)); m.polygons.foreach_get('area', a); n[2] += float(a.sum()); c = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', c); c = c.reshape(-1, 3) @ np.array(o.matrix_world)[:3, :3].T + np.array(o.matrix_world)[:3, 3]
        if len(c): lo, hi = np.minimum(lo, c.min(0)), np.maximum(hi, c.max(0))
    return {'triangles': n[0], 'points': n[1], 'surface_m2': round(n[2], 1), 'min': lo.round(3).tolist(), 'max': hi.round(3).tolist()}
first = state(); done = set()
for o in L:
    m = o.data
    if m.name in done or not len(m.polygons): continue
    done.add(m.name); k = len(m.loops); N = np.empty(k * 3, np.float32); m.corner_normals.foreach_get('vector', N)
    a = m.attributes.new('garde', 'FLOAT_VECTOR', 'CORNER'); a.data.foreach_set('vector', N)
    if not any(n.type == 'TEX_IMAGE' for s in m.materials if s and s.use_nodes for n in s.node_tree.nodes):
        while m.uv_layers: m.uv_layers.remove(m.uv_layers[0])
    colour = m.color_attributes[0] if m.color_attributes else None; cname = colour and (colour.name, colour.domain, colour.data_type)
    b = bmesh.new(); b.from_mesh(m); G = b.loops.layers.float_vector['garde']; C = None; on_vert = False
    if cname: on_vert = cname[1] == 'POINT'; bag = (b.verts if on_vert else b.loops).layers; C = (bag.float_color if cname[2] == 'FLOAT_COLOR' else bag.color).get(cname[0])
    if on_vert:      # a colour held by the points would be mixed when points are joined: give it to the corners
        D = b.loops.layers.float_color.new('teinte'); 
        for f in b.faces:
            for l in f.loops: l[D] = l.vert[C]
        C = D
    # the back of a sheet uses the same points as its front: joined together Blender would drop one of them, so the backs are done apart
    there, back, twice = {}, set(), []      # twice: the same face drawn two times in the same place; the game shows the last one
    for f in b.faces:
        q = frozenset(tuple(round(v * 2500) for v in w.co) for w in f.verts)
        if q in there and there[q].normal.dot(f.normal) < 0: back.update(f.verts); continue
        if q in there: twice.append(there[q])
        there[q] = f
    bmesh.ops.delete(b, geom=twice, context='FACES_ONLY'); alone = [v for v in b.verts if not v.link_faces]; bmesh.ops.delete(b, geom=alone, context='VERTS')
    bmesh.ops.remove_doubles(b, verts=[v for v in b.verts if v not in back], dist=2e-4); bmesh.ops.remove_doubles(b, verts=[v for v in back if v.is_valid], dist=2e-4); dead = [f for f in b.faces if f.calc_area() < 1e-9]; bmesh.ops.delete(b, geom=dead, context='FACES_ONLY')
    # what a face is made of: one colour, one normal everywhere, or not to be touched
    kind = {}; b.faces.ensure_lookup_table(); b.normal_update()
    for f in b.faces:
        c0 = f.loops[0][C] if C else None; plain = all(l[G].dot(f.normal) > .99995 for l in f.loops) and (not C or all(max(abs(l[C][i] - c0[i]) for i in range(3)) < .003 for l in f.loops)); kind[f.index] = (tuple(round(v * 250) for v in c0[:3]) if C else 0) if plain else None
    keep = set()
    for e in b.edges:
        F = e.link_faces; ok = len(F) == 2 and kind[F[0].index] is not None and kind[F[0].index] == kind[F[1].index] and F[0].material_index == F[1].material_index and F[0].normal.dot(F[1].normal) > .999995; e.seam = not ok
        if ok: keep.add(e)
    bmesh.ops.dissolve_limit(b, angle_limit=math.radians(.2), use_dissolve_boundaries=False, verts=b.verts, edges=list(keep) + [e for e in b.edges if e.seam], delimit={'SEAM', 'MATERIAL', 'NORMAL'})
    bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 3], quad_method='BEAUTY', ngon_method='BEAUTY'); alone = [v for v in b.verts if not v.link_faces]; bmesh.ops.delete(b, geom=alone, context='VERTS'); b.to_mesh(m); b.free()
    if on_vert: m.color_attributes.remove(m.color_attributes[cname[0]]); m.color_attributes['teinte'].name = cname[0]
    if m.color_attributes: m.color_attributes.active_color_index = 0; m.color_attributes.render_color_index = 0
    for e in m.edges: e.use_seam = False
    N = np.empty(len(m.loops) * 3, np.float32); m.attributes['garde'].data.foreach_get('vector', N); m.attributes.remove(m.attributes['garde']); m.normals_split_custom_set(N.reshape(-1, 3).tolist()); m.update()
last = state(); bpy.context.scene.unit_settings.system = 'METRIC'
if len(sys.argv) > 3: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(sys.argv[3]), compress=True)
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
print('RESULTAT', json.dumps({'avant': first, 'apres': last, 'octets': [os.path.getsize(src), os.path.getsize(dst)], 's': round(time.time() - t0)}))
