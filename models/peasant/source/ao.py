"""occlusion bake, one sheet. usage: ao.py Set res samples"""
import sys;sys.path.insert(0,'src')
import bpy,numpy as np
from uv import setof
S,R,N=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
bpy.ops.wm.open_mainfile(filepath='/tmp/claude-0/s/709537688914/scratchpad/p/uv.blend');s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=N;s.cycles.use_denoising=False
W=bpy.data.worlds.new('w');s.world=W;W.light_settings.distance=.45
im=bpy.data.images.new('ao',R,R,float_buffer=True);im.generated_color=(1,1,1,1);m=bpy.data.materials.new('b');m.use_nodes=True;t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=im;m.node_tree.nodes.active=t
sel=[]
for o in list(s.objects):
    if o.type!='MESH': continue
    k=setof(o.name);o.select_set(False)
    if o.name.startswith('Cornea'): o.hide_render=True;continue
    if S=='Skin' and k!='Skin' and not o.name.startswith(('Eye','Teeth','Gum','Tongue','Brow')): o.hide_render=True
    if k==S:
        o.data.materials.clear();o.data.materials.append(m);sel.append(o);o.select_set(True)
        for x in list(o.modifiers):
            if x.type=='SOLIDIFY': o.modifiers.remove(x)
            else: x.levels=x.render_levels=1
bpy.context.view_layer.objects.active=sel[0]
s.render.bake.margin=0;bpy.ops.object.bake(type='AO',margin=0,use_clear=True)
a=np.empty(R*R*4,'f4');im.pixels.foreach_get(a);np.save(f'tex/ao_{S}.npy',a.reshape(R,R,4)[::-1,:,0]);print(S,'ao mean',a.reshape(-1,4)[:,0].mean(),flush=True)
