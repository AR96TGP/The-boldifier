import bpy, math
from mathutils import Vector, Quaternion, Matrix
AX={'x':Vector((1,0,0)),'y':Vector((0,1,0)),'z':Vector((0,0,1))}
def qworld(rots):
    q=Quaternion()
    for ax,deg in rots:
        q=Quaternion(AX[ax], math.radians(deg)) @ q
    return q
def apply_pose(arm, pose):
    """pose: {bone: [(axis,deg),...] | {'rot':[...], 'loc':(x,y,z), 'scale':s, 'local':bool}}
    Rotations/locations are expressed on rest-pose world axes, relative to the parent (Z up, char faces -Y, +X = char's left).
    With 'local':True they are applied directly in the bone's local space."""
    for pb in arm.pose.bones:
        pb.rotation_mode='QUATERNION'
        pb.rotation_quaternion=Quaternion(); pb.location=(0,0,0); pb.scale=(1,1,1)
    for name,val in pose.items():
        if name not in arm.pose.bones: continue
        pb=arm.pose.bones[name]
        d = val if isinstance(val,dict) else {'rot':val}
        rots=d.get('rot',[]); loc=d.get('loc'); sc=d.get('scale')
        if d.get('local'):
            pb.rotation_quaternion = qworld(rots)
            if loc is not None: pb.location=Vector(loc)
        else:
            R=pb.bone.matrix_local.to_quaternion()
            pb.rotation_quaternion = R.inverted() @ qworld(rots) @ R
            if loc is not None: pb.location = R.inverted() @ Vector(loc)
        if sc is not None: pb.scale=(sc,sc,sc)
def key_pose(arm, frame, pose):
    apply_pose(arm, pose)
    for pb in arm.pose.bones:
        pb.keyframe_insert('rotation_quaternion', frame=frame)
        pb.keyframe_insert('location', frame=frame)
        pb.keyframe_insert('scale', frame=frame)
def new_action(arm, name):
    act=bpy.data.actions.new(name); act.use_fake_user=True
    if not arm.animation_data: arm.animation_data_create()
    arm.animation_data.action=act
    return act
def bake_cycle(arm, name, fn, frames, step=2, loop=True):
    """fn(p)->pose for p in [0,1]. Keys every `step` frames (and the last frame)."""
    new_action(arm, name)
    fs=list(range(0, frames+1, step))
    if fs[-1]!=frames: fs.append(frames)
    for f in fs:
        p=f/frames
        key_pose(arm, f, fn(0.0 if (loop and f==frames) else p))
    return arm.animation_data.action
def interp(table, q, smooth=True):
    """piecewise interpolation over q in [0,1] (wrapping); table=[(q,v),...] sorted, first q=0, last q=1"""
    q=q%1.0
    for (q0,v0),(q1,v1) in zip(table, table[1:]):
        if q0<=q<=q1:
            t=(q-q0)/(q1-q0) if q1>q0 else 0
            if smooth: t=0.5-0.5*math.cos(math.pi*t)
            return v0+(v1-v0)*t
    return table[-1][1]
def keyframes(points, p):
    """points=[(p, pose_dict)]; blends between key poses with smoothstep. pose values must be lists or dicts."""
    for (p0,a),(p1,b) in zip(points, points[1:]):
        if p0<=p<=p1:
            t=(p-p0)/(p1-p0) if p1>p0 else 0
            t=t*t*(3-2*t)
            return blend(a,b,t)
    return points[-1][1]
def _rots(v): return v.get('rot',[]) if isinstance(v,dict) else v
def blend(p1,p2,t):
    out={}
    for k in set(p1)|set(p2):
        a=p1.get(k,[]); b=p2.get(k,[])
        ra=_rots(a); rb=_rots(b)
        # merge by axis order of union
        axes=[]
        for ax,_ in ra+rb:
            pass
        n=max(len(ra),len(rb)); res=[]
        for i in range(n):
            ax=(ra[i] if i<len(ra) else rb[i])[0]
            da=ra[i][1] if i<len(ra) else 0; db=rb[i][1] if i<len(rb) else 0
            res.append((ax, da+(db-da)*t))
        if isinstance(a,dict) or isinstance(b,dict):
            ad=a if isinstance(a,dict) else {}; bd=b if isinstance(b,dict) else {}
            d={'rot':res}
            if 'loc' in ad or 'loc' in bd:
                la=Vector(ad.get('loc',(0,0,0))); lb=Vector(bd.get('loc',(0,0,0)))
                d['loc']=tuple(la.lerp(lb,t))
            if 'scale' in ad or 'scale' in bd:
                d['scale']=ad.get('scale',1)+(bd.get('scale',1)-ad.get('scale',1))*t
            if ad.get('local') or bd.get('local'): d['local']=True
            out[k]=d
        else: out[k]=res
    return out
def leg_drop(Lt, Ls, thigh, knee):
    t=math.radians(thigh); k=math.radians(knee)
    return (Lt+Ls) - (Lt*math.cos(t) + Ls*math.cos(t+k))
