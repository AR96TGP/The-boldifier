import bpy, sys, os, math
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rigcfg
src, out, name = sys.argv[-3], sys.argv[-2], sys.argv[-1]
C = getattr(rigcfg, name.upper())
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
mesh=[o for o in bpy.data.objects if o.type=='MESH'][0]
mesh.name=name.capitalize(); mesh.data.name=name.capitalize()+'Mesh'
bpy.context.view_layer.objects.active=mesh; mesh.select_set(True)
# merge by distance then decimate
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=0.0001)
bpy.ops.object.mode_set(mode='OBJECT')
m=mesh.modifiers.new('dec','DECIMATE'); m.ratio=C['decimate']
bpy.ops.object.modifier_apply(modifier='dec')
print('faces after decimate', len(mesh.data.polygons))
bpy.ops.object.shade_smooth()

V=lambda k: Vector(C[k])
def mir(v): return Vector((-v.x, v.y, v.z))
arm_data=bpy.data.armatures.new('Armature'); arm=bpy.data.objects.new('Armature',arm_data)
bpy.context.scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active=arm; mesh.select_set(False); arm.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
eb=arm_data.edit_bones
def bone(n, h, t, parent=None, connect=False, deform=True):
    b=eb.new(n); b.head=h; b.tail=t
    if parent: b.parent=eb[parent]; b.use_connect=connect
    b.use_deform=deform
    # consistent roll: local Z points to character front (-Y) or up for horizontal-forward bones
    ax=(t-h).normalized()
    ref=Vector((0,-1,0)) if abs(ax.y)<0.8 else Vector((0,0,1))
    b.align_roll(ref)
    return b
bone('Root', Vector((0,0,0)), Vector((0,0.25,0)), deform=False)
bone('Hips', V('hips'), V('spine'), 'Root')
bone('Spine', V('spine'), V('spine1'), 'Hips', True)
bone('Spine1', V('spine1'), V('spine2'), 'Spine', True)
bone('Spine2', V('spine2'), V('neck'), 'Spine1', True)
bone('Neck', V('neck'), V('head'), 'Spine2', True)
bone('Head', V('head'), V('headtop'), 'Neck', True)
for side, f in (('Right', lambda v: v), ('Left', mir)):
    g=lambda k: f(V(k))
    bone(side+'Shoulder', g('clav'), g('shoulder'), 'Spine2')
    bone(side+'Arm', g('shoulder'), g('elbow'), side+'Shoulder', True)
    bone(side+'ForeArm', g('elbow'), g('wrist'), side+'Arm', True)
    bone(side+'Hand', g('wrist'), g('knuckle'), side+'ForeArm', True)
    bone(side+'Fingers1', g('knuckle'), g('fmid'), side+'Hand', True)
    bone(side+'Fingers2', g('fmid'), g('ftip'), side+'Fingers1', True)
    bone(side+'Thumb1', g('thumb0'), g('thumb1'), side+'Hand')
    bone(side+'Thumb2', g('thumb1'), g('thumbtip'), side+'Thumb1', True)
    bone(side+'UpLeg', g('hip'), g('knee'), 'Hips')
    bone(side+'Leg', g('knee'), g('ankle'), side+'UpLeg', True)
    bone(side+'Foot', g('ankle'), g('ball'), side+'Leg', True)
    bone(side+'ToeBase', g('ball'), g('toe'), side+'Foot', True)
bpy.ops.object.mode_set(mode='OBJECT')
# automatic (bone heat) weights
mesh.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active=arm
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
empty=[v.index for v in mesh.data.vertices if len(v.groups)==0]
print('unweighted verts', len(empty), 'of', len(mesh.data.vertices))
bpy.ops.wm.save_as_mainfile(filepath=out)
