import sys;sys.path.insert(0,'src')
from build import *
from uv import setof
bpy.ops.wm.open_mainfile(filepath='/tmp/claude-0/s/709537688914/scratchpad/p/uv.blend');O={o.name:o for o in bpy.context.scene.objects if o.type=='MESH'}
SUB={'Body','Cap','Tunic','Trousers','Shoe_L','Shoe_R','Eye_L','Eye_R','Cornea_L','Cornea_R'}
for n,o in O.items():
    for m in list(o.modifiers):
        if m.type=='SUBSURF':
            if n in SUB: m.levels=1
            else: o.modifiers.remove(m)
        elif n in('Tunic','Cap','Trousers','Shoe_L','Shoe_R'): m.show_viewport=True
dg=lambda:(bpy.context.view_layer.update(),bpy.context.evaluated_depsgraph_get())[1]
B=O['Body'];k=B.data.shape_keys.key_blocks['Mouth_Open'];k.value=1;op=np.array([v.co for v in B.evaluated_get(dg()).data.vertices],'f4');k.value=0
new={n:bpy.data.meshes.new_from_object(o.evaluated_get(dg())) for n,o in O.items()};M={}
for n,o in O.items():
    if o.data.shape_keys: o.shape_key_clear()
    o.modifiers.clear();o.parent=None;o.data=new[n];s='Cornea' if n.startswith('Cornea') else setof(n)
    if s not in M: M[s]=bpy.data.materials.new('SET_'+s)
    o.data.materials.clear();o.data.materials.append(M[s]);o.data.polygons.foreach_set('material_index',[0]*len(o.data.polygons))
B.shape_key_add(name='Basis');B.shape_key_add(name='Mouth_Open').data.foreach_set('co',op.ravel());B.data.shape_keys.key_blocks[1].value=0
bpy.ops.export_scene.gltf(filepath='site/peasant.glb',export_normals=True,export_texcoords=True,export_morph=True,export_morph_normal=False,use_selection=False,export_cameras=False,export_lights=False)
