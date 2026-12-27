"""fill pinholes, un-fold pinched quads, even out edge flow, snap back to the sculpt"""
import sys;sys.path.insert(0,'src')
from clay import *
import bmesh, acc
ID=dict(body=0,tunic=1,cap=2,trousers=3,shoes=4,soles=5)
for n in sys.argv[1].split(','):
    D=np.load(f'p/{n}_q.npz');me=bpy.data.meshes.new(n);me.from_pydata(D['V'].tolist(),[],[tuple(int(i) for i in f if i>=0) for f in D['F']]);bm=bmesh.new();bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    E=[e for e in bm.edges if e.is_boundary];nf=len(bm.faces);bmesh.ops.holes_fill(bm,edges=E,sides=6);filled=len(bm.faces)-nf
    bm.verts.index_update();bm.verts.ensure_lookup_table();bm.normal_update()
    N=len(bm.verts);V=np.array([v.co for v in bm.verts]);bd=np.array([v.is_boundary for v in bm.verts])
    I,J=[],[]
    for v in bm.verts:
        for e in v.link_edges:
            if not bd[v.index] or e.is_boundary: I.append(v.index);J.append(e.other_vert(v).index)
    I=np.array(I);J=np.array(J);deg=np.bincount(I,minlength=N)
    def folds(V):
        for v,c in zip(bm.verts,V): v.co=c
        bm.normal_update();return [e for e in bm.edges if len(e.link_faces)==2 and e.link_faces[0].normal.dot(e.link_faces[1].normal)<-.2]
    f0=len(folds(V))
    def step(V,w):
        A=np.stack([np.bincount(I,V[J,k],N) for k in range(3)],1)/deg[:,None];d=A-V;G=acc.grad([ID[n]],V);t=d-(d*G).sum(1)[:,None]*G;W=V+w[:,None]*t
        s=acc.F(ID[n],W);m=~bd&(abs(s)<.05);W[m]-=(.8*s[:,None]*acc.grad([ID[n]],W))[m];return W
    for _ in range(4): V=step(V,np.where(bd,.0,.35))
    for _ in range(12):
        fo=folds(V)
        if not fo: break
        w=np.zeros(N);ring={v for e in fo for f in e.link_faces for v in f.verts}
        for v in ring:
            w[v.index]=.7
            for e in v.link_edges: w[e.other_vert(v).index]=max(w[e.other_vert(v).index],.4)
        w[bd]*=.6
        for _ in range(3): V=step(V,w)
    print(n,'holes filled',filled,'folded edges',f0,'->',len(folds(V)),'max distance off sculpt %.4f'%abs(acc.F(ID[n],V)[~bd]).max(),flush=True)
    F=[[v.index for v in f.verts] for f in bm.faces];w=max(map(len,F));np.savez(f'p/{n}_q.npz',V=V,F=np.array([f+[-1]*(w-len(f)) for f in F]))
