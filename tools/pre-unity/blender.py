# Cleans a GLB in Blender and saves it for Unity: .blend (source), .glb and .fbx, then opens both again to check that nothing moved.
# <python with bpy 5.3> tools/pre-unity/blender.py <in.glb> <folder>          or: blender -b -P tools/pre-unity/blender.py -- <in.glb> <folder>
import bpy, sys, os, json, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]; src, out = a[0], a[1]; name = os.path.splitext(os.path.basename(src))[0]; os.makedirs(out, exist_ok=True)
def empty(): bpy.ops.wm.read_factory_settings(use_empty=True)
def state():
    lo, hi, tri, bad, L = Vector((1e9,) * 3), Vector((-1e9,) * 3), 0, 0, [o for o in bpy.data.objects if o.type == 'MESH']
    bpy.context.view_layer.update()
    for o in L:
        o.data.calc_loop_triangles(); tri += len(o.data.loop_triangles); co = [o.matrix_world @ v.co for v in o.data.vertices]
        if not name.startswith('star') and '_LOD0' not in o.name: continue
        for c in co: lo = Vector(map(min, lo, c)); hi = Vector(map(max, hi, c))
    return {'objets': len(L), 'triangles': tri, 'dimensions': [round(v, 3) for v in (hi - lo)], 'bas': [round(v, 3) for v in lo], 'materiaux': len({m.name.split('.')[0] for o in L for m in o.data.materials if m}), 'pivots': {o.name: [round(v, 3) for v in o.matrix_world.translation] for o in bpy.data.objects if o.name.startswith('roue_') and 'LOD' not in o.name}}
empty(); bpy.context.scene.unit_settings.system = 'METRIC'; bpy.context.scene.unit_settings.scale_length = 1; bpy.ops.import_scene.gltf(filepath=src); first = state(); cleaned = {'faces_nulles': 0, 'points_seuls': 0, 'maillages_corriges': 0}
for m in bpy.data.meshes:
    import bmesh; b = bmesh.new(); b.from_mesh(m); flat = [f for f in b.faces if f.calc_area() < 1e-10]; bmesh.ops.delete(b, geom=flat, context='FACES_ONLY') if flat else None; alone = [v for v in b.verts if not v.link_faces]; bmesh.ops.delete(b, geom=alone, context='VERTS') if alone else None
    cleaned['faces_nulles'] += len(flat); cleaned['points_seuls'] += len(alone)
    if flat or alone: b.to_mesh(m)
    b.free(); cleaned['maillages_corriges'] += bool(m.validate()); m.update()
for o in bpy.data.objects:
    if o.type == 'MESH' and any(s < 0 for s in o.scale): o['miroir'] = True      # right-hand wheels are the left ones turned over: kept as they are, and said
clean = state(); P = lambda e: os.path.join(out, f'{name}.{e}')
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(P('blend')), compress=True)
bpy.ops.export_scene.gltf(filepath=P('glb'), export_format='GLB', export_yup=True, export_extras=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True)
bpy.ops.export_scene.fbx(filepath=P('fbx'), axis_forward='-Z', axis_up='Y', apply_unit_scale=True, apply_scale_options='FBX_SCALE_ALL', bake_space_transform=False, mesh_smooth_type='OFF', colors_type='LINEAR', use_custom_props=True, add_leaf_bones=False, bake_anim=False)
back = {}
for e, op in (('glb', bpy.ops.import_scene.gltf), ('fbx', bpy.ops.import_scene.fbx)): empty(); op(filepath=P(e)); back[e] = state()
same = {e: {'triangles': b['triangles'] == clean['triangles'], 'ecart_mm': round(max(abs(x - y) for k in ('dimensions', 'bas') for x, y in zip(b[k], clean[k])) * 1000, 1), 'pivots_mm': round(max([abs(x - y) for n in clean['pivots'] for x, y in zip(b['pivots'].get(n, [9] * 3), clean['pivots'][n])] or [0]) * 1000, 1)} for e, b in back.items()}
r = {'source': os.path.basename(src), 'blender': bpy.app.version_string, 'entree': first, 'nettoyage': cleaned, 'apres': clean, 'aller_retour': same, 'octets': {e: os.path.getsize(P(e)) for e in ('blend', 'glb', 'fbx')}}
open(P('json'), 'w').write(json.dumps(r, indent=1)); print('RESULTAT', json.dumps(r))
