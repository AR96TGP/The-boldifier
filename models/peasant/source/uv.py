"""UV layout: garments are cut like real pattern pieces, sweeps become straight strips. 5 texture sets."""
import sys;sys.path.insert(0,'src')
from build import *
import peasant as K, collections
SETS=dict(Skin=('Body','Nail'),Tunic=('Tunic',),Cloth=('Cap','Trousers','Sock','Patch_'),Leather=('Shoe_L','Shoe_R','Sole','Shoe_Lace','Pouch'),Details=('Eye','Cornea','Teeth','Gum','Tongue','Brow','Hair','Rope','Tunic_Lacing','Tunic_Stitches','PatchStitch'))
def setof(n):
    if n=='Pouch_Cord': return 'Details'
    if n in('Tunic_Lacing','Tunic_Stitches'): return 'Details'
    for s,k in SETS.items():
        if n.startswith(k) and not(s=='Tunic' and n!='Tunic'): return s
def centers(me):
    n=len(me.polygons);c=np.empty(n*3);me.polygons.foreach_get('center',c);d=np.empty(n*3);me.polygons.foreach_get('normal',d);return c.reshape(-1,3),d.reshape(-1,3)
def edgefaces(me):
    E=collections.defaultdict(list)
    for p in me.polygons:
        for k in p.edge_keys: E[k].append(p.index)
    return E
def relabel(L,E,it):
    P=np.array([v for v in E.values() if len(v)==2]);
    for _ in range(it):
        cnt=[collections.Counter({l:1.5}) for l in L]
        for a,b in P: cnt[a][L[b]]+=1;cnt[b][L[a]]+=1
        L=np.array([c.most_common(1)[0][0] for c in cnt])
    return L
def unwrap(o,L,cut=None,it=0):
    me=o.data;E=edgefaces(me);L=relabel(L,E,it) if it else L;C,_=centers(me)
    k={e.key:e for e in me.edges}
    for key,f in E.items():
        if len(f)==2 and (L[f[0]]!=L[f[1]] or (cut is not None and cut(f[0],f[1]))): k[key].use_seam=True
    active(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.unwrap(method='MINIMUM_STRETCH',iterations=60,margin=.002);bpy.ops.object.mode_set(mode='OBJECT')
def active(o):
    for x in bpy.context.selected_objects: x.select_set(False)
    bpy.context.view_layer.objects.active=o;o.select_set(True)
def getuv(o): a=np.empty(len(o.data.loops)*2,'f4');o.data.uv_layers[0].uv.foreach_get('vector',a);return a.reshape(-1,2).astype(float)
def setuv(o,u): o.data.uv_layers[0].uv.foreach_set('vector',u.astype('f4').ravel())
def loops(o):
    v=np.empty(len(o.data.loops),int);o.data.loops.foreach_get('vertex_index',v);co=np.empty(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',co);return v,co.reshape(-1,3)
def islands(o):
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    v,co=loops(o);u=getuv(o);key=np.unique(np.concatenate([v[:,None],np.round(u*2e4)],1).astype(np.int64),axis=0,return_inverse=True)[1].ravel()
    st=np.array([p.loop_start for p in o.data.polygons]);ln=np.array([p.loop_total for p in o.data.polygons]);A=[];B=[]
    for s,l in zip(st,ln): A+=[key[s]]*(l-1);B+=list(key[s+1:s+l])
    n=key.max()+1;return connected_components(coo_matrix((np.ones(len(A)),(A,B)),shape=(n,n)),False)[1][key]
def orient(o,up):
    """turn each island so its 'up' direction on the body is up on the sheet (straight grain)"""
    v,co=loops(o);u=getuv(o);I=islands(o);h=up(co)[v]
    for i in np.unique(I):
        m=I==i;x=u[m]-u[m].mean(0);g=np.linalg.lstsq(x,h[m]-h[m].mean(),rcond=None)[0];a=math.atan2(g[0],g[1]);c,s=math.cos(a),math.sin(a);u[m]=x@np.array([[c,s],[-s,c]])+i*2
    setuv(o,u)
def strips(o,az=False):
    """sweeps/lathes: recover (ring, step) from vertex order"""
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    me=o.data;v,co=loops(o);F=[list(p.vertices) for p in me.polygons];n=len(co);a=np.array([(f[0],x) for f in F for x in f[1:]])
    lab=connected_components(coo_matrix((np.ones(len(a)),(a[:,0],a[:,1])),shape=(n,n)),False)[1];base=np.full(lab.max()+1,n);np.minimum.at(base,lab,np.arange(n));top=np.zeros(lab.max()+1,int);np.maximum.at(top,lab,np.arange(n))
    U=np.zeros((len(v),2));M={}
    for f in F:
        c=lab[f[0]]
        if c not in M: s=sorted(f);M[c]=s[2]-s[0]
    off=np.zeros(lab.max()+1);tmp=0
    info={}
    for c,m in M.items():
        b=base[c];N=(top[c]-b+1)//m;R=co[b:b+N*m].reshape(N,m,3);ln=np.r_[0,np.cumsum(np.linalg.norm(np.diff(R.mean(1),axis=0),axis=1))];cir=np.linalg.norm(np.diff(np.concatenate([R,R[:,:1]],1),axis=1),axis=2).sum(1).max();
        rr=np.r_[0,np.cumsum(np.linalg.norm(np.diff(R,axis=0),axis=2).mean(1))];info[c]=(b,N,m,rr,cir,tmp);tmp+=cir*1.3+.02
    for p,f in zip(me.polygons,F):
        b,N,m,ln,cir,x0=info[lab[f[0]]];q=[(k-b)//m for k in f];j=[(k-b)%m for k in f];capf=any(k-b>=N*m for k in f)
        for t,l in enumerate(p.loop_indices):
            if az:   # eyeball: azimuthal map seen from the front
                i,jj=q[t],j[t];ang=(ln[min(i,N-1)]/ln[-1]) if f[t]-b<N*m else (0 if f[t]-b==N*m else 1.0);A=jj/m*2*math.pi if f[t]-b<N*m else min(J_ for J_,k in zip(j,f) if k-b<N*m)/m*2*math.pi
                U[l]=(ang*math.cos(A)*cir/2,ang*math.sin(A)*cir/2)
            elif capf: # little end discs
                e=min(q) if min(q)==0 else N-1;y0=-cir*.25 if e==0 else ln[-1]+cir*.25;A=2*math.pi*j[t]/m;c0=f[t]-b>=N*m
                U[l]=(x0+cir/2+(0 if c0 else cir*.14*math.cos(A)),y0+(0 if c0 else cir*.14*math.sin(A)))
            else:
                J=j[t]+(m if max(j)==m-1 and min(j)==0 and j[t]==0 and m>3 else 0);U[l]=(x0+cir*J/m,ln[min(q[t],N-1)] )
    setuv(o,U)
def smart(o): active(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.01);bpy.ops.object.mode_set(mode='OBJECT')
def straighten(o,L,lines,sid,fixed=None):
    """slide the vertices of a pattern seam onto a smooth curve, then relax the cloth around it"""
    import acc
    me=o.data;V=np.array([v.co for v in me.vertices]);E=edgefaces(me);S={};B=set()
    for k,f in E.items():
        if len(f)==1: B.update(k)
        elif L[f[0]]!=L[f[1]]:
            g=lines(L[f[0]],L[f[1]])
            for v in k: S.setdefault(v,set()).add(g)
    e=np.array(list(E));I=np.r_[e[:,0],e[:,1]];J=np.r_[e[:,1],e[:,0]];deg=np.bincount(I,minlength=len(V))[:,None];free=np.ones(len(V),bool);free[list(S)]=False;free[list(B)]=False
    groups={}
    for v,gs_ in S.items():
        for g in gs_: groups.setdefault(g,[]).append(v)
    b0={v:V[v].copy() for v in B};bi=np.array(sorted(B));eb=np.array([k for k,f in E.items() if len(f)==1])
    def pull():
        for g,vs in groups.items():
            vs=np.array(vs);P=V[vs];G=np.stack([(g(P+h)-g(P-h))/.004 for h in np.eye(3)*.002],1);n=acc.grad([sid],P);G-=(G*n).sum(1)[:,None]*n;q=(G*G).sum(1)
            st=np.clip(g(P)/np.maximum(q,.05),-.03,.03);V[vs]-=(st[:,None]*G)*np.where(np.isin(vs,bi),.0,1)[:,None]
    for it in range(40):
        pull();A=np.stack([np.bincount(I,V[J,k],len(V)) for k in range(3)],1)/deg;d=A-V;n=acc.grad([sid],V);d-=(d*n).sum(1)[:,None]*n;V[free]+=.45*d[free]
        # even spacing along the seam itself
        m=np.array(sorted(set(S)-B));
        if len(m) and it<30: V[m]+=.12*d[m]
        s=np.clip(acc.F(sid,V),-.02,.02)[:,None]*n;ok=np.ones(len(V),bool);ok[bi]=False;V[ok]-=.8*s[ok]
    pull()
    F=[list(p.vertices) for p in me.polygons];pr=np.array([f for f in E.values() if len(f)==2]);nb=[[] for _ in V]
    for a,b in e: nb[a].append(b);nb[b].append(a)
    def folds():
        N=np.array([np.cross(V[f[2]]-V[f[0]],V[f[-1]]-V[f[1]]) for f in F]);N/=np.linalg.norm(N,axis=1)[:,None]+1e-12;C=np.array([V[f].mean(0) for f in F]);g=acc.grad([sid],C);w=(N*g).sum(1);s=np.sign(np.median(w));return np.flatnonzero((w*s<.35))
    n0=len(folds())
    for _ in range(25):
        bad=folds()
        if not len(bad): break
        r={v for f in bad for v in F[f]};r|={q for v in r for q in nb[v]};r=np.array([v for v in r if v not in B]);A=np.array([V[nb[v]].mean(0) for v in r]);V[r]+=.6*(A-V[r]);n=acc.grad([sid],V[r]);V[r]-=np.clip(acc.F(sid,V[r]),-.02,.02)[:,None]*n
    print(o.name,'pinched faces',n0,'->',len(folds()),[tuple(V[F[f]].mean(0).round(2)) for f in folds()[:5]],flush=True)
    me.vertices.foreach_set('co',V.astype('f4').ravel());me.update()
class Line:
    def __init__(s,f): s.f=f
    def __call__(s,p): return s.f(p)
def garment(n,o):
    me=o.data;C,N=centers(me);x,y,z=C.T;ax=abs(x);sg=(x>0).astype(int)
    if n=='Tunic':
        arm=(ax>.80)&(z>2.2-(ax-.87)*1.4);L=np.where(arm,2+sg,(y>.10).astype(int));side=Line(lambda p:p[:,1]-.10);hole=Line(lambda p:np.minimum(abs(p[:,0])-.80,(p[:,2]-2.2+(abs(p[:,0])-.87)*1.4)/1.72));straighten(o,L,lambda a,b:side if max(a,b)<2 else hole,1);t=np.clip(((ax-.58)*.5+(2.85-z)*.49)/(.49),0,2)
        upv=(ax-(.58+.5*t))*.70+(z-(2.85-.49*t))*.71;ang=np.arctan2(y-.17,upv);unwrap(o,L,lambda a,b:arm[a] and arm[b] and abs(ang[a]-ang[b])>3)
        orient(o,lambda p:np.where((abs(p[:,0])>.80)&(p[:,2]>2.2-(abs(p[:,0])-.87)*1.4),-(abs(p[:,0])*.56-p[:,2]*.83),p[:,2]))
    elif n=='Trousers': L=sg*2+(y>.05);side=Line(lambda p:p[:,1]-.05);mid=Line(lambda p:p[:,0]);straighten(o,L,lambda a,b:mid if a//2!=b//2 else side,3);unwrap(o,L);orient(o,lambda p:p[:,2])
    elif n=='Cap':
        S=lambda a,b,t:(lambda u:u*u*(3-2*u))(np.clip((t-a)/(b-a),0,1));xs=.285*S(3.55,3.95,z)*.35+.185+.03*S(-.4,.2,y);XS=Line(lambda p:abs(p[:,0])-(.285*S(3.55,3.95,p[:,2])*.35+.185+.03*S(-.4,.2,p[:,1])));L=np.where(ax<xs,0,1+sg);straighten(o,L,lambda a,b:XS,2);unwrap(o,L);orient(o,lambda p:p[:,2]*.6-p[:,1]*.5)
    elif n.startswith('Shoe_'):
        q=[K.shoelocal(a,b) for a,b in C[:,:2]];u=np.array(q)[:,0];unwrap(o,(u>.012).astype(int),it=2);orient(o,lambda p:p[:,2]+.001*p[:,1])
    elif n=='Body':
        op=np.array([k.co for k in me.shape_keys.key_blocks['Mouth_Open'].data]);OC=np.array([op[list(p.vertices)].mean(0) for p in me.polygons])
        bag=np.array([K.ell(*c,0,-.33,3.47,.185,.125,.095)<.012 for c in OC])&(OC[:,1]>-.455);hand=ax>1.36;head=(z>2.80)&(ax<.52)
        dor=N[:,0]*np.sign(x)*.83+N[:,2]*.55-.0*N[:,1]>0;L=np.where(bag,1,np.where(head,0,np.where(hand,10+2*sg+dor,np.where((ax>.72)&(z>1.9),20+2*sg+(N[:,1]>0),np.where(z<1.2,30+2*sg+(N[:,1]>0),40+(N[:,1]>0))))))
        L=np.where(bag|head,L,relabel(L,edgefaces(me),8));L=np.where(bag,1,np.where(head,0,np.where((L==0)|(L==1),40+(N[:,1]>0),L)))
        unwrap(o,L,lambda a,b:head[a] and head[b] and x[a]*x[b]<0 and y[a]>-.12 and not bag[a] and z[a]>2.8 and (y[a]>.1 or z[a]>4.0))
        orient(o,lambda p:p[:,2])
        v,co=loops(o);u=getuv(o);I=islands(o)
        for i in np.unique(I):
            m=I==i;c=co[v[m]].mean(0);f=1.55 if c[2]>3.1 and m.sum()>6000 else 1.25 if abs(c[0])>1.4 else .9 if c[2]>3.2 else .35;u[m]=u[m].mean(0)+(u[m]-u[m].mean(0))*f
        setuv(o,u)
if __name__=='__main__':
    O=scene();
    for n,o in O.items():
        o.data.uv_layers.new(name='UVMap')
        v=o.data
        if n in('Tunic','Trousers','Cap','Shoe_L','Shoe_R','Body'): garment(n,o)
        elif n.startswith(('Patch_','Nail','Sole')): smart(o)
        elif n.startswith(('Eye','Cornea')): strips(o,True)
        else: strips(o)
    rep={}
    for s in SETS:
        T=[o for n,o in O.items() if setof(n)==s]
        for x in bpy.context.selected_objects: x.select_set(False)
        # equalise texel density in world units, then keep the hand-set priorities
        for o in T:
            v,co=loops(o);u=getuv(o);ar=au=0
            for p in o.data.polygons:
                a=co[list(p.vertices)];b=u[list(p.loop_indices)];ar+=p.area;au+=.5*abs(sum(b[i-1][0]*b[i][1]-b[i][0]*b[i-1][1] for i in range(len(b))))
            f=math.sqrt(ar/max(au,1e-12));n=o.name;f*=3.2 if n.startswith('Eye') else 1.5 if n.startswith(('Teeth','Brow')) else .15 if n.startswith(('Cornea','Gum')) else .8 if n.startswith(('Hair_Back','Tunic_St','PatchSt')) else 1.15 if n=='Cap' else .8 if n.startswith('Sock') else 1.6 if n.startswith('Nail') else 1
            setuv(o,u*f);o.select_set(True)
        bpy.context.view_layer.objects.active=T[0];bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT')
        bpy.ops.uv.pack_islands(rotate=False,scale=True,margin_method='FRACTION',margin=.0035,shape_method='CONCAVE' if s!='Details' else 'AABB');bpy.ops.object.mode_set(mode='OBJECT')
        a=[getuv(o) for o in T];fl=0
        for o,u in zip(T,a):
            for p in o.data.polygons: b=u[list(p.loop_indices)];fl+=.5*abs(sum(b[i-1][0]*b[i][1]-b[i][0]*b[i-1][1] for i in range(len(b))))
        A=np.concatenate(a);print(s,len(T),'objects, sheet used %.0f%%'%(fl*100),'range',A.min(0).round(3),A.max(0).round(3),flush=True)
        from PIL import Image,ImageDraw
        im=Image.new('RGB',(700,700),(25,25,30));d=ImageDraw.Draw(im)
        for k,(o,u) in enumerate(zip(T,a)):
            for p in o.data.polygons: d.polygon([(u[l][0]*700,700-u[l][1]*700) for l in p.loop_indices],outline=[(240,180,90),(120,200,240),(160,230,140),(240,130,160),(200,170,250)][k%5])
        im.save(f'tex/uv_{s}.png')
    bpy.ops.wm.save_as_mainfile(filepath='/tmp/claude-0/s/709537688914/scratchpad/p/uv.blend')
    W=Image.new('RGB',(2100,1400));[W.paste(Image.open(f'tex/uv_{s}.png'),(700*(i%3),700*(i//3))) for i,s in enumerate(SETS)];W.save('out/uv.png')
