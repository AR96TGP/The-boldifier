"""High sculpt -> even quad base mesh. Density is raised locally by inflating the metric around face/hands before the quad solver, then mapping back."""
import sys;sys.path.insert(0,'src')
from clay import *
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import time
CENT=dict(body=[((0,-.45,3.68),.42,2.4),((.17,-.44,3.80),.16,1.9),((-.17,-.44,3.80),.16,1.9),((0,-.5,3.48),.24,1.5),((1.62,.02,1.60),.36,2.3),((-1.62,.02,1.60),.36,2.3)])
SC=30.
FACES=dict(body=17000,tunic=11000,cap=5000,trousers=6000,shoes=2600,soles=1800)
def warp(P,c):
    # radial maps that enlarge a ball by s near its centre and just translate the outside outward
    P=P.copy()
    for ctr,R,s in c:
        ctr=np.array(ctr);d=P-ctr;r=np.linalg.norm(d,axis=1)+1e-9
        g=r+(s-1)*R*(1-np.exp(-r/R));P=ctr+d*(g/r)[:,None]
        # keep other centres consistent
    return P
def run(n):
    t=time.time();clear();D=np.load(f'p/{n}.npz');V=D['V'].astype(float);T=D['T']
    c=[];pts=[]
    if n in CENT:
        cs=[(np.array(a,float),b,s) for a,b,s in CENT[n]];W=V.copy()
        for k,(a,R,s) in enumerate(cs):
            W=warp(W,[(a,R,s)])
            for m in range(k+1,len(cs)): cs[m]=(warp(cs[m][0][None],[(a,R,s)])[0],cs[m][1]*1.,cs[m][2])
    else: W=V.copy()
    o=add(n,W,T);bpy.context.view_layer.objects.active=o;o.select_set(True)
    m=o.modifiers.new('d','DECIMATE');m.ratio=min(1,160000/len(T));bpy.ops.object.modifier_apply(modifier='d')
    import bmesh
    bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.scale(bm,vec=(SC,)*3,verts=bm.verts)
    bmesh.ops.dissolve_degenerate(bm,dist=.002*SC,edges=bm.edges);bmesh.ops.triangulate(bm,faces=bm.faces)
    for _ in range(3):
        bad=[f for e in bm.edges if len(e.link_faces)>2 for f in e.link_faces]
        if not bad: break
        bmesh.ops.delete(bm,geom=list(set(bad)),context='FACES')
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free()
    sym=n in('body','cap')
    r=bpy.ops.object.quadriflow_remesh(use_mesh_symmetry=sym,use_preserve_sharp=False,use_preserve_boundary=True,smooth_normals=False,mode='FACES',target_faces=int(FACES[n]*float(__import__('os').environ.get('FM',1))),seed=int(__import__('os').environ.get('SEED',1)))
    me=o.data;Q=np.array([v.co for v in me.vertices])/SC;F=[list(p.vertices) for p in me.polygons]
    # map back
    b=BVHTree.FromPolygons(W.tolist(),T.tolist(),all_triangles=True);out=np.empty_like(Q)
    for i,q in enumerate(Q):
        p,_,k,_=b.find_nearest(Vector(q));A,B,C=W[T[k]];p=np.array(p)
        M=np.stack([B-A,C-A],1);w,*_=np.linalg.lstsq(M,p-A,rcond=None);a,bb,cc=V[T[k]];out[i]=a+w[0]*(bb-a)+w[1]*(cc-a)
    import collections
    e=collections.Counter(tuple(sorted((f[i],f[(i+1)%len(f)]))) for f in F for i in range(len(f)))
    print(n,r,len(Q),'faces',len(F),'quads',sum(len(f)==4 for f in F),'boundary',sum(v==1 for v in e.values()),'nonmanifold',sum(v>2 for v in e.values()),round(time.time()-t,1),'s',flush=True)
    F4=np.array([f+[-1]*(4-len(f)) for f in F]);np.savez(f"p/{n}{__import__('os').environ.get('OUT','_q')}.npz",V=out,F=F4)
for n in sys.argv[1].split(','): run(n)
