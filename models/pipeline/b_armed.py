import bpy, sys, os, math
from mathutils import Vector, Matrix, Quaternion
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animlib import *
import poses
from poses import s, c, legs, WALK_KNEE, WALK_FOOT, WALK_TOE
rig_blend, gun_glb, out_blend, POLE_R, POLE_L = sys.argv[-5], sys.argv[-4], sys.argv[-3], float(sys.argv[-2]), float(sys.argv[-1])
GS=1.1   # railgun scale
bpy.ops.wm.open_mainfile(filepath=rig_blend)
arm=bpy.data.objects['Armature']; body=[o for o in bpy.data.objects if o.type=='MESH'][0]
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
L=(arm.data.bones['LeftUpLeg'].length, arm.data.bones['LeftLeg'].length)
bpy.context.view_layer.objects.active=arm

TWIST=(-13,-13,-12)
def aim_upper(breath=0.0, sway=0.0):
    return {
      'Spine':[('x',1),('z',TWIST[0])], 'Spine1':[('x',1+breath),('z',TWIST[1])], 'Spine2':[('x',3+breath*0.6),('z',TWIST[2])],
      'Neck':[('x',2),('z',18)], 'Head':[('x',7),('z',20+sway)],
      'RightShoulder':[('y',-6),('z',6)], 'LeftShoulder':[('y',4),('z',-8)],
      'RightFingers1':[('y',-72)], 'RightFingers2':[('y',-75)], 'RightThumb1':[('z',30),('y',-20)], 'RightThumb2':[('y',-30)],
      'LeftFingers1':[('y',55)], 'LeftFingers2':[('y',60)], 'LeftThumb1':[('z',-20),('y',10)], 'LeftThumb2':[('y',20)],
    }
def stance_legs():
    d={'LeftUpLeg':[('x',-8),('y',-4)], 'LeftLeg':[('x',12)], 'LeftFoot':[('x',-4),('y',4)],
       'RightUpLeg':[('x',8),('y',4)], 'RightLeg':[('x',14)], 'RightFoot':[('x',-22),('y',-4)]}
    drop=max(leg_drop(L[0],L[1],-8,12), leg_drop(L[0],L[1],8,14))
    return d, drop

# ---- 1. evaluate aim pose to get world-space reference points
P0=aim_upper(); lg,drop=stance_legs(); P0.update(lg); P0['Hips']={'rot':[('z',0)],'loc':(0,0,-drop)}
apply_pose(arm,P0); bpy.context.view_layer.update()
pb=arm.pose.bones
S2_rest=arm.data.bones['Spine2'].matrix_local.copy(); S2_pose=pb['Spine2'].matrix.copy()
to_rest=lambda M: S2_rest @ S2_pose.inverted() @ M
rs=pb['RightArm'].head.copy(); ls=pb['LeftArm'].head.copy()
print('R shoulder',rs,'L shoulder',ls)

# ---- 2. gun placement (aim straight ahead, -Y), butt in right shoulder pocket
butt=rs+Vector((0.07,-0.10,-0.045))
G_rot=Matrix.Rotation(math.radians(90),4,'Z')      # gun local -X (muzzle) -> world -Y
def gun_pt(lx,ly,lz): return butt + (G_rot.to_3x3() @ Vector((lx-0.405,ly,lz-0.06)))*GS
origin=gun_pt(0,0,0)
grip=gun_pt(0.235,0,0.074); fore_bottom=gun_pt(-0.07,0,0.072); muzzle=gun_pt(-0.41,0,0.13)

def hand_target(bone, d, n, palm_pt, n_off, d_off):
    d=d.normalized(); n=(n-n.dot(d)*d).normalized()
    a1=arm.data.bones[bone].y_axis.normalized() if False else (arm.data.bones[bone].tail_local-arm.data.bones[bone].head_local).normalized()
    n1=Vector((0,0,-1)); n1=(n1-n1.dot(a1)*a1).normalized()
    M1=Matrix((a1,n1,a1.cross(n1))).transposed(); M2=Matrix((d,n,d.cross(n))).transposed()
    R=M2@M1.transposed()
    Rh=arm.data.bones[bone].matrix_local.to_3x3()
    wrist=palm_pt - n*n_off - d*d_off
    M=(R@Rh).to_4x4(); M.translation=wrist
    return M, wrist
MR,wR=hand_target('RightHand', Vector((0.12,-0.85,-0.5)), Vector((1,0,0)), grip, 0.045, 0.06)
ML,wL=hand_target('LeftHand', Vector((-0.45,-0.85,0.12)), Vector((0,0,1)), fore_bottom, 0.028, 0.06)
armlen=arm.data.bones['RightArm'].length+arm.data.bones['RightForeArm'].length
print('reach R %.2f  L %.2f (of arm %.2f)'%((wR-rs).length/armlen,(wL-ls).length/armlen,armlen))

# ---- 3. helper bones
bpy.ops.object.mode_set(mode='EDIT'); eb=arm.data.edit_bones
def add(name, M, parent, length=0.1):
    b=eb.new(name); b.head=(0,0,0); b.tail=(0,length,0); b.matrix=to_rest(M); b.parent=eb[parent]; b.use_deform=False; return b
W=Matrix(((-1,0,0),(0,-1,0),(0,0,1))).transposed().to_4x4(); W.translation=butt   # Y fwd, Z up
add('Weapon', W, 'Spine2', 0.3)
Mm=W.copy(); Mm.translation=muzzle
add('MuzzleFlash', Mm, 'Weapon', 0.1)
add('IK_R', MR, 'Weapon', 0.08); add('IK_L', ML, 'Weapon', 0.08)
pr=Matrix.Translation(rs+Vector((-0.35,0.15,-0.30))); add('Pole_R', pr, 'Spine2', 0.05)
pl=Matrix.Translation((ls+wL)/2+Vector((0.25,0.05,-0.40))); add('Pole_L', pl, 'Spine2', 0.05)
bpy.ops.object.mode_set(mode='POSE')
apply_pose(arm,P0); bpy.context.view_layer.update()

# ---- 4. railgun mesh + muzzle flash meshes
bpy.ops.object.mode_set(mode='OBJECT')
before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=gun_glb)
gun=[o for o in bpy.data.objects if o not in before and o.type=='MESH'][0]; gun.name='Railgun'; gun.data.name='RailgunMesh'
bpy.ops.object.select_all(action='DESELECT'); gun.select_set(True); bpy.context.view_layer.objects.active=gun
m=gun.modifiers.new('dec','DECIMATE'); m.ratio=0.05; bpy.ops.object.modifier_apply(modifier='dec'); bpy.ops.object.shade_smooth()
print('gun faces',len(gun.data.polygons))
def parent_to_bone(ob, bone, Mworld):
    ob.parent=arm; ob.parent_type='BONE'; ob.parent_bone=bone
    bpy.context.view_layer.update(); ob.matrix_world=Mworld
parent_to_bone(gun,'Weapon', Matrix.Translation(origin)@G_rot@Matrix.Scale(GS,4))
# glow material
mat=bpy.data.materials.new('RailgunFlash'); 
bsdf=mat.node_tree.nodes['Principled BSDF']; col=(0.30,1.0,0.18,1)
bsdf.inputs['Base Color'].default_value=col; bsdf.inputs['Emission Color'].default_value=col; bsdf.inputs['Emission Strength'].default_value=1.6
def finish(o,name):
    o.name=name; o.data.name=name+'Mesh'; o.data.materials.append(mat); return o
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.055, location=(0,0,0)); core=bpy.context.object
bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.075, radius2=0.0, depth=0.32, location=(0,0,0.16)); cone=bpy.context.object
bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.09, radius2=0.0, depth=0.02, location=(0,0,0.01)); star=bpy.context.object
for o in (core,cone,star): o.select_set(True)
bpy.context.view_layer.objects.active=core; bpy.ops.object.join(); bpy.ops.object.transform_apply(location=True); flash=finish(core,'MuzzleFlashFX')
bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.014, depth=10, location=(0,0,5)); bpy.ops.object.transform_apply(location=True); beam=finish(bpy.context.object,'RailBeamFX')
# local Z of these meshes -> gun forward (-Y world)
Rfwd=Matrix.Rotation(math.radians(90),4,'X')   # +Z -> -Y
parent_to_bone(flash,'MuzzleFlash', Matrix.Translation(muzzle)@Rfwd)
parent_to_bone(beam,'MuzzleFlash', Matrix.Translation(muzzle)@Rfwd)

# ---- 5. constraints
bpy.context.view_layer.objects.active=arm; bpy.ops.object.mode_set(mode='POSE')
for side,pole,pa in (('Right','Pole_R',POLE_R),('Left','Pole_L',POLE_L)):
    ik=pb[side+'ForeArm'].constraints.new('IK'); ik.target=arm; ik.subtarget='IK_'+side[0]; ik.chain_count=2
    ik.pole_target=arm; ik.pole_subtarget=pole; ik.pole_angle=math.radians(pa)
    cr=pb[side+'Hand'].constraints.new('COPY_ROTATION'); cr.target=arm; cr.subtarget='IK_'+side[0]

# ---- 6. actions
FL='MuzzleFlash'
def wpn(loc=0.0, pitch=0.0, yaw=0.0, flash=0.0):
    return {'Weapon':{'rot':[('x',pitch),('z',yaw)],'loc':(0,loc,0),'local':True},
            FL:{'rot':[('y',0)],'scale':max(flash,0.001),'local':True}}
def idle_aim(p):
    d=aim_upper(breath=1.0*s(p*2), sway=1.0*s(p)); lg,drop=stance_legs(); d.update(lg)
    d['Hips']={'rot':[('y',0.8*s(p))],'loc':(0.004*s(p),0,-drop-0.004*(1+s(p*2))/2)}
    d.update(wpn(0, 0.6*s(p,0.1), 0.5*s(p,0.3)))
    return d
def walk_aim(p):
    d,drop=legs(p, L, 20, WALK_KNEE, WALK_FOOT, WALK_TOE)
    up=aim_upper(); up['Spine'][1]=('z',TWIST[0]+5*c(p)); d.update(up)
    d['Hips']={'rot':[('x',2),('y',2*s(p)),('z',-5*c(p))],'loc':(0,0,-drop)}
    d.update(wpn(0.004*s(p*2), 1.2*s(p*2,0.15), 0.8*s(p)))
    return d
def shoot(p):
    T=30; f=p*T
    # recoil envelope: sharp kick at frame 3, damped recovery
    if f<2:   k=-0.15*(f/2)                          # tiny anticipation (pushes forward)
    elif f<3: k=-0.15+1.15*(f-2)                     # kick
    else:     k=math.exp(-(f-3)/4.5)*math.cos((f-3)*0.35)
    if f<3: fl=0
    elif f<4: fl=0.9
    elif f<5: fl=1.0
    elif f<6: fl=0.6
    elif f<7: fl=0.25
    else: fl=0
    d=aim_upper(breath=-3*k); lg,drop=stance_legs(); d.update(lg)
    d['Spine2']=[('x',3-4*k),('z',TWIST[2]+1.5*k)]
    d['Head']=[('x',7-4*k),('z',20)]
    d['Hips']={'rot':[('y',0)],'loc':(0,0.01*k,-drop)}
    d.update(wpn(-0.075*k, 10*k, -1.5*k, fl))
    return d
ACTS=[('Idle_Aim',idle_aim,60,2),('Walk_Aim',walk_aim,32,2),('Shoot',shoot,30,1)]
for n,fn,T,step in ACTS:
    bake_cycle(arm,n,fn,T,step=step,loop=True)
# ---- 7. bake IK into FK, drop helper bones
bpy.ops.pose.select_all(action='SELECT')
for n,fn,T,step in ACTS:
    act=bpy.data.actions[n]; arm.animation_data.action=act
    if act.slots: arm.animation_data.action_slot=act.slots[0]
    bpy.context.scene.frame_set(0)
    bpy.ops.nla.bake(frame_start=0, frame_end=T, step=1, only_selected=False, visual_keying=True,
                     clear_constraints=False, use_current_action=True, bake_types={'POSE'}, channel_types={'LOCATION','ROTATION','SCALE'})
for side in ('Right','Left'):
    for b in (side+'ForeArm', side+'Hand'):
        for cn in list(pb[b].constraints): pb[b].constraints.remove(cn)
def all_fcurve_holders(act):
    hs=[]
    if hasattr(act,'layers'):
        for lay in act.layers:
            for st in lay.strips:
                for cb in st.channelbags: hs.append(cb.fcurves)
    if not hs and hasattr(act,'fcurves'): hs.append(act.fcurves)
    return hs
HELP=('IK_R','IK_L','Pole_R','Pole_L')
for act in bpy.data.actions:
    for fcs in all_fcurve_holders(act):
        for fc in list(fcs):
            if any(f'"{h}"' in fc.data_path for h in HELP): fcs.remove(fc)
bpy.ops.object.mode_set(mode='EDIT')
for h in HELP: arm.data.edit_bones.remove(arm.data.edit_bones[h])
bpy.ops.object.mode_set(mode='OBJECT')
arm.animation_data.action=bpy.data.actions['Idle_Aim']
bpy.context.scene.render.fps=30
bpy.ops.wm.save_as_mainfile(filepath=out_blend)
print('ARMED OK', [a.name for a in bpy.data.actions])
