import bpy,numpy as np,sys,math
from mathutils import Vector
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def add(name,V,F,smooth=True):
    me=bpy.data.meshes.new(name);F=np.asarray(F);n=F.shape[1]
    me.vertices.add(len(V));me.vertices.foreach_set('co',np.asarray(V,'f4').ravel())
    me.loops.add(F.size);me.loops.foreach_set('vertex_index',F.ravel().astype('i4'))
    me.polygons.add(len(F));me.polygons.foreach_set('loop_start',np.arange(0,F.size,n,dtype='i4'))
    me.update(calc_edges=True)
    if smooth: me.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);return o
def area(loc,tgt,size,e,col=(1,1,1)):
    l=bpy.data.lights.new('a','AREA');l.size=size;l.energy=e;l.color=col;o=bpy.data.objects.new('a',l);o.location=loc
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();bpy.context.collection.objects.link(o)
def cam(loc,tgt,lens):
    c=bpy.data.cameras.new('c');c.lens=lens;o=bpy.data.objects.new('c',c);o.location=loc
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();bpy.context.collection.objects.link(o);bpy.context.scene.camera=o;return o
def setup(w,h,spp,world=.25):
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=spp;s.render.resolution_x=w;s.render.resolution_y=h
    s.cycles.max_bounces=4;s.render.use_persistent_data=True
    try: s.cycles.use_denoising=True
    except Exception as e: print(e)
    W=bpy.data.worlds.new('w');s.world=W;W.use_nodes=True
    W.node_tree.nodes['Background'].inputs[0].default_value=(.55,.62,.72,1);W.node_tree.nodes['Background'].inputs[1].default_value=world
def shot(p): bpy.context.scene.render.filepath=p;bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    clear();d=np.load(sys.argv[1]);setup(620,720,24)
    o=add('head',d['V'],d['T']);m=bpy.data.materials.new('m');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.42,.36,.31,1);b.inputs['Roughness'].default_value=.5;o.data.materials.append(m)
    for sx in(-1,1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=.172,location=(.315*sx,-.665,.085));bpy.ops.object.shade_smooth()
    area((-3.5,-4,3.5),(0,0,0),1.5,380);area((4,-1,1),(0,0,0),1,150);area((1,3,3),(0,0,0),1,250)
    for i,(l,t) in enumerate([((0,-8,-.1),(0,0,-.25)),((-5.2,-6,.3),(0,-.1,-.25)),((-8,-.6,0),(0,-.1,-.25))]):
        cam(l,t,85);shot(sys.argv[2]+f'{i}.png')
