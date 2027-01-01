# Living shapes: balls and tubes melt into one smooth skin. For statues, animals and people.
from props import *; import bmesh; from sharp import M; import numpy as np
def body(k, parts, vox=.007, soft=8, faces=None, mat=None): # parts: ('e', middle, radii, colour[, rotation]) an egg; ('t', points, radii, colour) a tube. The skin takes the colour of the nearest part
    from mathutils import Euler; bm = bmesh.new(); near = []
    for p in parts:
        if p[0] == 'e':
            m = M.Translation(V(p[1])) @ (Euler(p[4]).to_matrix().to_4x4() if len(p) > 4 else M.Identity(4)) @ M.Diagonal((*p[2], 1)); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1, matrix=m); near.append((m.inverted(), min(p[2]), p[3]))
        else:
            P, r = [V(q) for q in p[1]], p[2] if isinstance(p[2], (list, tuple)) else [p[2]] * len(p[1])
            for i in range(len(P)):
                n = 1 if i == len(P) - 1 else max(1, int((P[i + 1] - P[i]).length / (min(r[i], r[i + 1]) * .45)))
                for j in range(n): t = j / n; c = P[i].lerp(P[i + 1], t) if n > 1 or i < len(P) - 1 else P[i]; q = r[i] + (r[i + 1] - r[i]) * t if i < len(P) - 1 else r[i]; m = M.Translation(c) @ M.Diagonal((q, q, q, 1)); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1, matrix=m); near.append((m.inverted(), q, p[3]))
    me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('s', me); bpy.context.scene.collection.objects.link(o)
    a = o.modifiers.new('r', 'REMESH'); a.mode = 'VOXEL'; a.voxel_size = vox; b = o.modifiers.new('s', 'SMOOTH'); b.iterations = soft; b.factor = .5
    dg = bpy.context.evaluated_depsgraph_get(); n = len(o.evaluated_get(dg).data.polygons) * 2
    if faces and n > faces: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = faces / n
    dg.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.data; W = [v.co.copy() for v in q.vertices]; N = [v.normal.copy() for v in q.vertices]; F_ = [tuple(p.vertices) for p in q.polygons]; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    X = np.c_[np.array([tuple(v) for v in W]), np.ones(len(W))]; one = len({str(c) for _, _, c in near}) == 1; ix = np.zeros(len(W), int) if one else np.array([(np.linalg.norm((X @ np.array(m).T)[:, :3], axis=1) - 1) * r for m, r, _ in near]).argmin(0); cs = [col(c) for _, _, c in near]
    if mat: cs = [Q(c, mat) for c in cs]
    for f in F_: c = [cs[ix[i]] for i in f]; ms = [x.name for x in c]; g = max(set(ms), key=ms.count); k.poly([W[i] for i in f], [N[i] for i in f], [Q(x, g) for x in c])
def eye(k, p, r, c='hair3'): k.ball(*p, r, c, 9); k.ball(p[0] - r * .3, p[1] - r * .75, p[2] + r * .45, r * .33, 'white', 5)
Fine.body, Fine.eye = body, eye
