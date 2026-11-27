"""args: blend out_prefix nframes views(comma: side,front,q) [actions comma or -]"""
import bpy, sys, os
from mathutils import Vector
blend, outp, nf, views, acts = sys.argv[-5:]
nf=int(nf)
bpy.ops.wm.open_mainfile(filepath=blend)
sc=bpy.context.scene
sc.render.engine='BLENDER_WORKBENCH'
sc.display.shading.light='STUDIO'; sc.display.shading.color_type='TEXTURE'
sc.render.resolution_x=int(os.environ.get('RX','300')); sc.render.resolution_y=int(os.environ.get('RY','340'))
arm=bpy.data.objects['Armature']
cam=bpy.data.objects.new('pcam',bpy.data.cameras.new('pcam')); sc.collection.objects.link(cam); sc.camera=cam
cam.data.type='ORTHO'; cam.data.ortho_scale=float(os.environ.get('OS','2.4')); cam.data.clip_end=100
# ground line object
bpy.ops.mesh.primitive_plane_add(size=6, location=(0,0,0)); 
V={'front':Vector((0,-1,0)),'side':Vector((-1,0,0)),'q':Vector((-0.7,-0.7,0.25)).normalized(),'back':Vector((0,1,0)),'top':Vector((0,0.35,1)).normalized(),'r':Vector((0.7,-0.7,0.2)).normalized(),'fl':Vector((-0.4,-0.9,0.3)).normalized()}
names=[a.name for a in bpy.data.actions] if acts=='-' else acts.split(',')
for an in sorted(names):
    a=bpy.data.actions[an]; arm.animation_data.action=a
    if a.slots: arm.animation_data.action_slot=a.slots[0]
    f0,f1=[int(x) for x in a.frame_range]
    fr=[round(f0+(f1-f0)*i/(nf-1)) for i in range(nf)] if nf>1 else [f0]
    for i,f in enumerate(fr):
        sc.frame_set(f)
        for vn in views.split(','):
            d=V[vn]; cam.location=Vector((0,0,float(os.environ.get('CZ','0.9'))))+d*6; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
            sc.render.filepath=f'{outp}_{an}_{vn}_{i:02d}.png'; bpy.ops.render.render(write_still=True)
print('DONE', names)
