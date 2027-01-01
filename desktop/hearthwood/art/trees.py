# The trees with crooked branches: grow.js grows them in full detail, here they get light enough for a forest.
# node grow.js <folder>   then   python trees.py <folder>
import bpy, sys, os, json, bmesh
src = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__)); bpy.ops.wm.read_factory_settings(use_empty=True)
from mathutils.kdtree import KDTree
MAT = {k: bpy.data.materials.new(k) for k in ('treebark', 'birchbark', 'leaf', 'needle')}
SIZE = dict(oak_a=(.86, 1100, 9999), oak_b=(.80, 1000, 9999), oak_c=(.92, 1100, 9999), pine_a=(.92, 1300, 5200), pine_b=(.92, 1300, 5200), birch_a=(.92, 2000, 9999), blossom_a=(.90, 1300, 9999))  # how big in the game, triangles for the wood and for the leaves (the leaves come out of grow.js even and round already)
for name, (big, wood, green) in SIZE.items():
    d = json.load(open(f'{src}/{name}.json')); n = len(d['kind']); P = [(d['pos'][i * 3] * big, -d['pos'][i * 3 + 2] * big, d['pos'][i * 3 + 1] * big) for i in range(n)]; T = [tuple(d['idx'][i:i + 3]) for i in range(0, len(d['idx']), 3)]; objs = []
    for kind, mat, want in ((0, 'birchbark' if 'birch' in name else 'treebark', wood), (1, 'needle' if 'pine' in name else 'leaf', green)):
        ids = [i for i in range(n) if d['kind'][i] == kind]; at = {i: j for j, i in enumerate(ids)}; me = bpy.data.meshes.new(mat); f = [tuple(at[i] for i in t) for t in T if d['kind'][t[0]] == kind]; me.from_pydata([P[i] for i in ids], [], f); me.materials.append(MAT[mat])
        c = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); [setattr(c.data[j], 'color', (*d['col'][i * 3:i * 3 + 3], 1)) for j, i in enumerate(ids)]
        a, b = me.uv_layers.new(name='UVMap'), me.uv_layers.new(name='UV2')
        for l in me.loops: i = ids[l.vertex_index]; x, y, z = d['tex'][i * 3:i * 3 + 3]; a.data[l.index].uv = (x + .5, 1 - (y + .5)) if kind == 0 else (0, 0); b.data[l.index].uv = (z + .5, 0) if kind == 0 else (0, 0)
        for p in me.polygons: p.use_smooth = True
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); x = o.modifiers.new('d', 'DECIMATE'); x.ratio = min(1, want / len(f)); print(mat, len(f)); objs.append(o)
    dg = bpy.context.evaluated_depsgraph_get(); done = []
    for o in objs: q = bpy.data.objects.new(name, bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)); bpy.context.scene.collection.objects.link(q); done.append(q)
    N = [(d['nor'][i * 3], -d['nor'][i * 3 + 2], d['nor'][i * 3 + 1]) for i in range(n)]
    for kind, q in enumerate(done): # few triangles, but the light of the full model
        t = KDTree(n); [t.insert(P[i], i) for i in range(n) if d['kind'][i] == kind]; t.balance(); q.data.normals_split_custom_set_from_vertices([N[t.find(v.co)[1]] for v in q.data.vertices])
    for o in objs: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in done]; bpy.context.view_layer.objects.active = done[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; print(name, len(o.data.polygons), [round(v, 2) for v in o.dimensions])
    bpy.ops.export_scene.gltf(filepath=f'{here}/../models/{name}.glb', export_format='GLB', use_selection=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False); bpy.data.objects.remove(o)
