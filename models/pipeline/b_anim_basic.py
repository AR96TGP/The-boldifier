import bpy, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animlib import *
import poses
blend, out_blend, name = sys.argv[-3:]
bpy.ops.wm.open_mainfile(filepath=blend)
arm=bpy.data.objects['Armature']
bpy.context.view_layer.objects.active=arm
L=(arm.data.bones['LeftUpLeg'].length, arm.data.bones['LeftLeg'].length)
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
if name=='trooper':
    acts=[('Idle',poses.trooper_idle,60,True),('Walk',poses.trooper_walk,32,True),('Run',poses.trooper_run,20,True),('Death',poses.trooper_death,50,False)]
else:
    acts=[('Idle',poses.zombie_idle,72,True),('Walk',poses.zombie_walk,48,True),('Attack',poses.zombie_attack,40,False),('Death',poses.zombie_death,56,False)]
for n,fn,T,loop in acts:
    bake_cycle(arm, n, lambda p: fn(p,L), T, step=1 if not loop else 2, loop=loop)
arm.animation_data.action=bpy.data.actions['Idle']
bpy.context.scene.render.fps=30
bpy.ops.wm.save_as_mainfile(filepath=out_blend)
print('ACTIONS', [a.name for a in bpy.data.actions])
