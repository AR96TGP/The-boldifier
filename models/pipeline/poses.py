import math
from animlib import interp, leg_drop, keyframes
TAU=2*math.pi
def c(p,ph=0): return math.cos(TAU*(p+ph))
def s(p,ph=0): return math.sin(TAU*(p+ph))

# ---------- shared locomotion legs ----------
WALK_KNEE=[(0,5),(0.1,18),(0.3,6),(0.5,10),(0.62,45),(0.75,62),(0.88,25),(1,5)]
WALK_FOOT=[(0,-12),(0.08,0),(0.38,0),(0.5,22),(0.6,28),(0.8,5),(1,-12)]
WALK_TOE =[(0,0),(0.4,0),(0.5,-20),(0.6,-15),(0.7,0),(1,0)]
RUN_KNEE=[(0,18),(0.12,38),(0.32,22),(0.5,35),(0.65,100),(0.8,95),(0.92,40),(1,18)]
RUN_FOOT=[(0,-8),(0.1,0),(0.32,5),(0.5,35),(0.65,40),(0.85,5),(1,-8)]
RUN_TOE =[(0,0),(0.35,0),(0.48,-25),(0.6,-10),(0.7,0),(1,0)]
def legs(p, L, amp, knee_t, foot_t, toe_t, bias=0.0, amp_r=None, knee_scale_r=1.0, out_r=0.0):
    """returns pose dict for both legs + hips z drop computed from stance leg FK."""
    Lt,Ls=L; pose={}; drops=[]
    for side,ph,a,ks in (('Left',0.0,amp,1.0),('Right',0.5,amp_r if amp_r is not None else amp,knee_scale_r)):
        q=(p+ph)%1.0
        th=-a*math.cos(TAU*q)+bias
        kn=interp(knee_t,q)*ks
        ft=interp(foot_t,q)-th-kn
        pose[side+'UpLeg']=[('x',th)] + ([('z', out_r)] if side=='Right' and out_r else [])
        pose[side+'Leg']=[('x',kn)]
        pose[side+'Foot']=[('x',ft)]
        pose[side+'ToeBase']=[('x',interp(toe_t,q))]
        drops.append(leg_drop(Lt,Ls,th,kn))
    return pose, min(drops)

def arms_down(down, swingL=0, swingR=0, elbowL=15, elbowR=15, curl=20):
    return {
      'LeftArm':[('y',down),('x',swingL)], 'RightArm':[('y',-down),('x',swingR)],
      'LeftForeArm':[('z',-elbowL)], 'RightForeArm':[('z',elbowR)],
      'LeftHand':[('y',5)], 'RightHand':[('y',-5)],
      'LeftFingers1':[('y',curl)], 'RightFingers1':[('y',-curl)],
      'LeftFingers2':[('y',curl*1.2)], 'RightFingers2':[('y',-curl*1.2)],
      'LeftThumb1':[('z',-10)], 'RightThumb1':[('z',10)],
      'LeftShoulder':[('y',4)], 'RightShoulder':[('y',-4)],
    }

# ================= TROOPER =================
def trooper_idle(p, L):
    pose=arms_down(73, 3*s(p), 3*s(p,0.05), 14+2*s(p), 14+2*s(p,0.05))
    shift=0.012*s(p)                      # weight shift side to side
    ang=math.degrees(math.atan2(shift, L[0]+L[1]))
    pose['Hips']={'rot':[('y',1.5*s(p))], 'loc':(shift,0,-0.008-0.004*s(p,0.25))}
    pose['Spine']=[('x',1.5),('y',-1.5*s(p))]
    pose['Spine1']=[('x',1.2*s(p*2)),('y',-0.5*s(p))]    # breathing (2 breaths per loop)
    pose['Spine2']=[('x',0.8*s(p*2,0.1))]
    pose['Neck']=[('x',-1)]
    pose['Head']=[('x',-1+1.5*s(p*2,0.2)),('z',8*s(p,0.15))]
    for sd in ('Left','Right'):
        pose[sd+'UpLeg']=[('x',-3),('y',ang+1.5*s(p))]
        pose[sd+'Leg']=[('x',6)]
        pose[sd+'Foot']=[('x',-3),('y',-ang-1.5*s(p))]
    return pose

def trooper_walk(p, L):
    pose,drop=legs(p, L, 24, WALK_KNEE, WALK_FOOT, WALK_TOE)
    aL=16*c(p); aR=-16*c(p)
    pose.update(arms_down(76, aL, aR, 15+12*max(0,-aL)/16, 15+12*max(0,-aR)/16))
    pose['Hips']={'rot':[('x',3),('y',2.5*s(p)),('z',-6*c(p))], 'loc':(0,0,-drop)}
    pose['Spine']=[('x',1),('z',4*c(p))]
    pose['Spine1']=[('x',1),('z',4*c(p))]
    pose['Spine2']=[('x',0)]
    pose['Head']=[('x',-3),('z',-2*c(p))]
    return pose

def trooper_run(p, L):
    pose,drop=legs(p, L, 38, RUN_KNEE, RUN_FOOT, RUN_TOE, bias=-6)
    aL=34*c(p); aR=-34*c(p)
    pose.update(arms_down(68, aL, aR, 80+10*max(0,-aL)/34, 80+10*max(0,-aR)/34, curl=55))
    bounce=0.025*max(0, math.sin(TAU*2*(p-0.12)))
    pose['Hips']={'rot':[('x',10),('y',3*s(p)),('z',-9*c(p))], 'loc':(0,-0.02,-drop+bounce)}
    pose['Spine']=[('x',2),('z',6*c(p))]
    pose['Spine1']=[('x',2),('z',6*c(p))]
    pose['Head']=[('x',-10)]
    return pose

def _death_trooper_keys(L):
    stand=trooper_idle(0,L)
    def P(**kw):
        d={}
        d.update(arms_down(kw.get('ad',73), kw.get('sw',0), kw.get('sw',0), kw.get('el',14), kw.get('el',14), kw.get('cu',20)))
        d['Hips']={'rot':[('x',kw.get('hx',0)),('y',kw.get('hy',0)),('z',kw.get('hz',0))],'loc':kw.get('hl',(0,0,0))}
        d['Spine']=[('x',kw.get('sx',0)),('y',0)]; d['Spine1']=[('x',kw.get('sx',0)),('y',0)]; d['Spine2']=[('x',kw.get('sx',0))]
        d['Neck']=[('x',kw.get('nx',0))]; d['Head']=[('x',kw.get('nx',0)),('z',kw.get('hdz',0))]
        for sd,sg in (('Left',1),('Right',-1)):
            d[sd+'UpLeg']=[('x',kw.get('th',0)+kw.get('thd',0)*sg),('y',0)]
            d[sd+'Leg']=[('x',kw.get('kn',0))]
            d[sd+'Foot']=[('x',kw.get('ft',0)),('y',0)]
        return d
    return [
        (0.00, P(ad=73, kn=6, th=-3, ft=-3, hl=(0,0,-0.008))),
        (0.12, P(ad=40, sw=-35, el=40, cu=50, sx=-8, nx=-18, hl=(0,0.05,-0.01), th=-8, kn=10, ft=-2)),   # hit jolt
        (0.34, P(ad=55, sw=-25, el=30, cu=40, sx=12, nx=10, hx=-10, hl=(0,0.12,-0.30), th=-55, kn=95, ft=-40, thd=6)),  # knees buckle
        (0.58, P(ad=30, sw=-20, el=25, cu=30, sx=-6, nx=-10, hx=-62, hl=(0,0.40,-0.52), th=-60, kn=55, ft=0, thd=10, hdz=10)),  # falling back
        (0.72, P(ad=10, sw=0, el=10, cu=25, sx=-2, nx=-6, hx=-90, hl=(0,0.58,-0.58), th=-14, kn=14, ft=10, thd=12, hdz=25)),  # impact
        (0.80, P(ad=14, sw=0, el=14, cu=25, sx=2, nx=4, hx=-84, hl=(0,0.60,-0.555), th=-22, kn=24, ft=10, thd=12, hdz=25)),  # bounce
        (1.00, P(ad=10, sw=0, el=12, cu=30, sx=0, nx=-4, hx=-90, hl=(0,0.60,-0.59), th=-10, kn=12, ft=15, thd=14, hdz=35)),
    ]
def trooper_death(p, L, _cache={}):
    if 'k' not in _cache: _cache['k']=_death_trooper_keys(L)
    return keyframes(_cache['k'], p)

# ================= ZOMBIE =================
def zombie_upper_hang(p, sway=1.0):
    return {
      'LeftArm':[('y',68),('x',-12+4*s(p))], 'RightArm':[('y',-68),('x',-12+4*s(p,0.4))],
      'LeftForeArm':[('z',-25-5*s(p,0.2))], 'RightForeArm':[('z',25+5*s(p,0.6))],
      'LeftHand':[('y',20)], 'RightHand':[('y',-20)],
      'LeftFingers1':[('y',25)], 'RightFingers1':[('y',-25)],
      'LeftFingers2':[('y',30)], 'RightFingers2':[('y',-30)],
      'LeftShoulder':[('y',-6)], 'RightShoulder':[('y',8)],
    }
def zombie_idle(p, L):
    pose=zombie_upper_hang(p)
    twitch = 18*math.exp(-((p-0.62)/0.025)**2)       # sudden head twitch
    pose['Hips']={'rot':[('y',3*s(p))], 'loc':(0.01*s(p),0,-0.03)}
    pose['Spine']=[('x',8),('y',-2*s(p))]
    pose['Spine1']=[('x',8+1.5*s(p*2)),('y',-1.5*s(p))]
    pose['Spine2']=[('x',6)]
    pose['Neck']=[('x',14),('y',0)]
    pose['Head']=[('x',-16+3*s(p,0.3)),('y',12*s(p,0.1)-twitch),('z',6*s(p,0.35)+twitch*0.5)]
    for sd,sg in (('Left',1),('Right',-1)):
        pose[sd+'UpLeg']=[('x',-12),('y',2*s(p))]
        pose[sd+'Leg']=[('x',22)]
        pose[sd+'Foot']=[('x',-10),('y',-2*s(p))]
    return pose

def zombie_walk(p, L):
    # limping shamble: right leg drags
    knee_drag=[(0,5),(0.1,12),(0.3,4),(0.5,6),(0.65,22),(0.78,25),(0.9,12),(1,5)]
    pose,drop=legs(p, L, 22, WALK_KNEE, WALK_FOOT, WALK_TOE, amp_r=13, knee_scale_r=0.55, out_r=8)
    # override right knee with drag table
    q=(p+0.5)%1; th=-13*math.cos(TAU*q); kn=interp(knee_drag,q)
    pose['RightLeg']=[('x',kn)]; pose['RightFoot']=[('x',interp([(0,-4),(0.1,0),(0.4,0),(0.55,10),(0.8,4),(1,-4)],q)-th-kn),]
    dr=min(drop, leg_drop(L[0],L[1],th,kn))
    bobL=5*s(p); bobR=5*s(p,0.5)
    pose.update({
      'LeftArm':[('y',2+bobL),('z',-78),('x',-8)], 'RightArm':[('y',-4-bobR),('z',80),('x',-8)],
      'LeftForeArm':[('z',-10),('y',-8)], 'RightForeArm':[('z',12),('y',8)],
      'LeftHand':[('y',25)], 'RightHand':[('y',-25)],
      'LeftFingers1':[('y',30)], 'RightFingers1':[('y',-30)],
      'LeftFingers2':[('y',35)], 'RightFingers2':[('y',-35)],
    })
    pose['Hips']={'rot':[('x',4),('y',7*s(p,0.25)),('z',-5*c(p))], 'loc':(0.02*s(p,0.25),0,-dr-0.02)}
    pose['Spine']=[('x',8),('y',-4*s(p,0.25)),('z',3*c(p))]
    pose['Spine1']=[('x',8),('y',-2*s(p,0.25))]
    pose['Spine2']=[('x',6)]
    pose['Neck']=[('x',14)]
    pose['Head']=[('x',-18),('y',10*s(p,0.4)),('z',4*s(p,0.1))]
    return pose

def _zombie_attack_keys():
    def P(aly, alz, arx, elb, sx, nx, hx=0, hl=(0,0,-0.03), th=-12, kn=22, ft=-10, fwd=0):
        d={
          'LeftArm':[('y',aly),('z',alz),('x',arx)], 'RightArm':[('y',-aly),('z',-alz),('x',arx)],
          'LeftForeArm':[('z',-elb)], 'RightForeArm':[('z',elb)],
          'LeftHand':[('y',30)], 'RightHand':[('y',-30)],
          'LeftFingers1':[('y',20)], 'RightFingers1':[('y',-20)],
          'LeftFingers2':[('y',25)], 'RightFingers2':[('y',-25)],
          'Hips':{'rot':[('x',hx)],'loc':hl},
          'Spine':[('x',sx)], 'Spine1':[('x',sx)], 'Spine2':[('x',sx*0.6)],
          'Neck':[('x',14)], 'Head':[('x',nx)],
        }
        d['LeftUpLeg']=[('x',th-fwd)]; d['LeftLeg']=[('x',kn+fwd*0.5)]; d['LeftFoot']=[('x',ft+fwd*0.5)]
        d['RightUpLeg']=[('x',th+fwd*0.6)]; d['RightLeg']=[('x',kn)]; d['RightFoot']=[('x',ft-fwd*0.6)]
        return d
    ready =P(2,-78,-8,12,8,-18)
    wind  =P(-45,-40,-30,60,-6,-28, hl=(0,0.05,-0.02))          # arms up & back, rear back
    strike=P(10,-88,-10,8,14,-32, hx=4, hl=(0,-0.14,-0.07), fwd=24)   # claws lunge forward at chest height
    follow=P(35,-70,-5,25,18,-28, hx=6, hl=(0,-0.16,-0.08), fwd=26)   # rake down
    return [(0,ready),(0.28,wind),(0.42,strike),(0.55,follow),(0.75,follow),(1.0,ready)]
def zombie_attack(p, L, _c={}):
    if 'k' not in _c: _c['k']=_zombie_attack_keys()
    return keyframes(_c['k'], p)

def _zombie_death_keys():
    def P(aly, alz, elb, sx, nx, hx, hl, th, kn, ft, hdy=0, thd=0):
        d={
          'LeftArm':[('y',aly),('z',alz)], 'RightArm':[('y',-aly),('z',-alz)],
          'LeftForeArm':[('z',-elb)], 'RightForeArm':[('z',elb)],
          'LeftHand':[('y',30)], 'RightHand':[('y',-30)],
          'LeftFingers1':[('y',30)], 'RightFingers1':[('y',-30)],
          'Hips':{'rot':[('x',hx)],'loc':hl},
          'Spine':[('x',sx)], 'Spine1':[('x',sx)], 'Spine2':[('x',sx*0.6)],
          'Neck':[('x',14)], 'Head':[('x',nx),('y',hdy)],
        }
        for sd,sg in (('Left',1),('Right',-1)):
            d[sd+'UpLeg']=[('x',th+thd*sg)]; d[sd+'Leg']=[('x',kn)]; d[sd+'Foot']=[('x',ft)]
        return d
    stand=P(22,-72,12,8,-18,0,(0,0,-0.03),-12,22,-10)
    jolt =P(-10,-50,40,-14,-40,-4,(0,0.06,-0.02),-6,12,-6, hdy=-15)
    kneel=P(60,-20,20,25,5,0,(0,0.05,-0.42),-70,135,-62, hdy=10, thd=4)
    fall =P(20,-60,15,15,-10,55,(0,-0.25,-0.55),-35,80,-20, hdy=15, thd=4)
    flat =P(-5,-15,10,2,-12,88,(0,-0.48,-0.70),-6,12,30, hdy=40, thd=8)
    boun =P(0,-20,12,6,-6,82,(0,-0.47,-0.67),-10,20,30, hdy=40, thd=8)
    return [(0,stand),(0.14,jolt),(0.40,kneel),(0.60,fall),(0.72,flat),(0.80,boun),(1.0,flat)]
def zombie_death(p, L, _c={}):
    if 'k' not in _c: _c['k']=_zombie_death_keys()
    return keyframes(_c['k'], p)
