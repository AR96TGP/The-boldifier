"""Parametric detail parts. Every part = (verts, quads). Placed by projecting onto the sculpt."""
import numpy as np, math, sys
sys.path.insert(0,'src')
import peasant as K
rng=np.random.default_rng(4)
def F(i,p): return np.array([K.f(i,*map(float,q)) for q in np.atleast_2d(p)])
def sdf(ids,p): return np.min([F(i,p) for i in ids],0)
def grad(ids,p,e=.012):
    g=np.stack([sdf(ids,p+np.eye(3)[k]*e)-sdf(ids,p-np.eye(3)[k]*e) for k in range(3)],1);return g/(np.linalg.norm(g,axis=1)[:,None]+1e-9)
def proj(ids,p,off=0.,pushonly=False,it=14):
    p=np.array(p,float)
    for _ in range(it):
        d=sdf(ids,p)-off
        if pushonly: d=np.minimum(d,0)
        p-=.8*d[:,None]*grad(ids,p)
    return p
def smooth(p,n,closed=False):
    """Catmull-Rom resample at n even steps"""
    p=np.array(p,float);m=len(p)
    q=np.concatenate([p[-1:],p,p[:2]]) if closed else np.concatenate([[2*p[0]-p[1]],p,[2*p[-1]-p[-2]]])
    out=[]
    for i in range(m if closed else m-1):
        a,b,c,d=q[i:i+4]
        for t in np.linspace(0,1,24,endpoint=False): out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    if not closed: out.append(p[-1])
    out=np.array(out); 
    if closed: out=np.concatenate([out,out[:1]])
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(out,axis=0),axis=1))];u=np.linspace(0,s[-1],n+(1 if closed else 0))
    r=np.stack([np.interp(u,s,out[:,k]) for k in range(3)],1);return r[:-1] if closed else r
def frames(P,closed=False,up=None):
    T=np.gradient(P,axis=0) if not closed else np.roll(P,-1,0)-np.roll(P,1,0)
    T/=np.linalg.norm(T,axis=1)[:,None]+1e-12
    if up is not None: N=up-(up*T).sum(1)[:,None]*T
    else:
        N=np.empty_like(P);a=np.eye(3)[np.argmin(abs(T[0]))];N[0]=a-a@T[0]*T[0]
        for i in range(1,len(P)): N[i]=N[i-1]-N[i-1]@T[i]*T[i];N[i]/=np.linalg.norm(N[i])
    N/=np.linalg.norm(N,axis=1)[:,None]+1e-12
    if closed and up is None:
        x=N[-1]-N[-1]@T[0]*T[0];a=math.atan2(np.cross(x,N[0])@T[0],x@N[0]);th=np.linspace(0,a,len(P),endpoint=False)[:,None]
        N=N*np.cos(th)+np.cross(T,N)*np.sin(th)
    return T,N,np.cross(T,N)
def sweep(P,sec,closed=False,up=None,cap=True):
    """sec: (n,m,2) cross-sections in (N,B)"""
    P=np.asarray(P,float);n=len(P);sec=np.broadcast_to(sec,(n,)+np.shape(sec)[-2:]);m=sec.shape[1];T,N,B=frames(P,closed,up)
    V=(P[:,None]+sec[...,:1]*N[:,None]+sec[...,1:]*B[:,None]).reshape(-1,3);Q=[]
    for i in range(n if closed else n-1):
        for j in range(m): a=i*m+j;b=i*m+(j+1)%m;c=(i+1)%n*m;Q.append((a,b,c+(j+1)%m,c+j))
    V=list(V)
    if cap and not closed:
        for e,s in((0,1),(n-1,-1)):     # rounded quad-ish end caps
            c=len(V);V.append(P[e]);
            for j in range(0,m,2): q=(c,e*m+(j+2)%m,e*m+j+1,e*m+j);Q.append(q if s>0 else q[::-1])
    return np.array(V),np.array(Q)
def circ(r,m=8,b=None): a=np.arange(m)/m*2*math.pi;return np.stack([np.cos(a)*r,np.sin(a)*(b or r)],1)
def join(L):
    V=[];Q=[];o=0
    for v,q in L: V.append(v);Q.append(np.asarray(q)+o);o+=len(v)
    return np.concatenate(V),np.concatenate(Q)
def mir(vq): v,q=vq;return v*[-1,1,1],q[:,::-1]
def rope(P,r,closed=False,strands=3,pitch=None,m=8,fray=0.):
    P=np.asarray(P);T,N,B=frames(P,closed);L=np.linalg.norm(np.diff(P,axis=0),axis=1).sum();pitch=pitch or r*7
    turns=L/pitch;turns=round(turns*strands)/strands if closed else turns
    o=[];n=len(P)
    for k in range(strands):
        a=2*math.pi*(k/strands+turns*np.arange(n)/(n if closed else n-1))
        e=np.zeros(n) if closed or not fray else np.clip((np.arange(n)/(n-1)-.86)/.14,0,1)**2*fray
        q=P+(N*np.cos(a)[:,None]+B*np.sin(a)[:,None])*(r*.50*(1+e))[:,None]
        o.append(sweep(q,circ(r*.58,m),closed and abs(turns-round(turns))<1e-6,None) if not closed or abs(turns-round(turns))<1e-6 else sweep(np.concatenate([q,q[:1]]),circ(r*.58,m)))
    return join(o)
def ropec(P,r,**k):   # closed rope with whole turns, so strands close on themselves
    P=np.asarray(P);L=np.linalg.norm(np.diff(np.r_[P,P[:1]],axis=0),axis=1).sum();return rope(P,r,True,pitch=L/round(L/(r*7)),**k)
def rays(ids,th,zf,off,rmax=1.4,c=(0,-.05)):
    out=[]
    for t in th:
        hi=.4
        while min(K.f(i,c[0]+hi*math.cos(t),c[1]+hi*math.sin(t),zf(c[1]+hi*math.sin(t))) for i in ids)<off: hi+=.02
        lo=hi-.02
        for _ in range(26):
            r=(lo+hi)/2;x=c[0]+r*math.cos(t);y=c[1]+r*math.sin(t);v=min(K.f(i,x,y,zf(y)) for i in ids)-off
            if v<0: lo=r
            else: hi=r
        out.append((x,y,zf(y)))
    return np.array(out)
def leaf(P,w,t,up,seed=0,m=12,ridge=.16,tip=1.):
    """hair clump: flat leaf section with strand ridges, tapered to a point"""
    n=len(P);s=np.linspace(0,1,n);W=w*np.clip((.55+.45*np.sin(math.pi*np.clip(s*1.15,0,1)))*(1-s**3.2)**tip,.02,1);a=np.arange(m)/m*2*math.pi;r=np.random.default_rng(seed)
    g=1+ridge*np.where(np.sin(a)>-.2,np.cos(a*5+r.uniform(0,6)),0);sec=np.stack([np.sin(a)*t*g*(W/w)[:,None]**.8,np.cos(a)*W[:,None]*.5*np.ones(m)],2)
    return sweep(P,sec,up=up)
def lathe(prof,m,fn=None):
    V=[];Q=[]
    for i,(r,z) in enumerate(prof):
        for j in range(m):
            a=2*math.pi*j/m;R,Z=(fn(i,a,r,z) if fn else (r,z));V.append((R*math.cos(a),R*math.sin(a),Z))
    for i in range(len(prof)-1):
        for j in range(m): Q.append((i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j))
    return np.array(V),np.array(Q)
def sphere(c,r,n=24,m=32,mod=None):
    """poles on the Y axis so the iris is made of clean rings"""
    V=[];Q=[]
    A=np.r_[0.02,.12,.20,.262,.27,.40,.50,.535,.56,np.linspace(.66,math.pi-.02,n-9)]
    for a in A:
        R=r if mod is None else r*mod(a)
        for j in range(m): b=2*math.pi*j/m;V.append((c[0]+R*math.sin(a)*math.cos(b),c[1]-R*math.cos(a),c[2]+R*math.sin(a)*math.sin(b)))
    k=len(A)
    for i in range(k-1):
        for j in range(m): Q.append((i*m+j,(i+1)*m+j,(i+1)*m+(j+1)%m,i*m+(j+1)%m))
    for e,s in((0,1),((k-1)*m,-1)):
        ce=len(V);V.append(np.mean(V[e:e+m],0))
        for j in range(0,m,2): q=(ce,e+j,e+j+1,e+(j+2)%m);Q.append(q if s>0 else q[::-1])
    return np.array(V),np.array(Q),A
def bar(a,b,ids,r=.009,off=.004,n=7):
    """one raised stitch following the surface"""
    P=np.linspace(a,b,n);P=proj(ids,P,off,it=8);s=np.linspace(-1,1,n);N=grad(ids,P);P=P+N*(.004*(1-s**2)-.008*abs(s)**4)[:,None]
    return sweep(P,circ(r,6)*(1-.35*abs(s)**3)[:,None,None])
def patch(c,n,up,w,h,ids,seed,off=.012,res=14,st=3):
    """cloth patch + stitches lying on the surface"""
    c=np.array(c,float);n=np.array(n,float);n/=np.linalg.norm(n);u=np.cross(up,n);u/=np.linalg.norm(u);v=np.cross(n,u);r=np.random.default_rng(seed)
    g=np.linspace(-1,1,res);A,B=np.meshgrid(g,g,indexing='ij');jt=r.uniform(-.07,.07,4)
    a=A*np.sqrt(1-.18*B*B)*(1+jt[0]*B)+jt[1]*B;b=B*np.sqrt(1-.18*A*A)*(1+jt[2]*A)+jt[3]*A
    P=c+a[...,None]*u*w/2+b[...,None]*v*h/2;P=P.reshape(-1,3)
    top=proj(ids,P,off,it=10);nn=grad(ids,top);edge=(np.maximum(abs(A),abs(B)).ravel()>.999)
    top[~edge]+=nn[~edge]*(.004+.004*np.sin(A*5+B*3).ravel()[~edge])[:,None]
    ring=[i*res for i in range(res)]+[(res-1)*res+j for j in range(1,res)]+[i*res+res-1 for i in range(res-2,-1,-1)]+[j for j in range(res-2,0,-1)]
    V=np.concatenate([top,top[ring]-nn[ring]*(off+.012)]);Q=[(i*res+j,(i+1)*res+j,(i+1)*res+j+1,i*res+j+1) for i in range(res-1) for j in range(res-1)]
    o=res*res;m=len(ring);Q+=[(ring[(k+1)%m],ring[k],o+k,o+(k+1)%m) for k in range(m)]
    S=[]
    for sd in range(4):
        for t in np.linspace(-.62,.62,st)+r.uniform(-.12,.12,st):
            e=1.0+.02;q=[(e,t),(-e,t),(t,e),(t,-e)][sd];d=[(1,0),(-1,0),(0,1),(0,-1)][sd];ln=.034;k=r.uniform(-.25,.25)
            p=c+q[0]*u*w/2*.97+q[1]*v*h/2*.97;dv=(d[0]*u+d[1]*v)+k*(d[1]*u+d[0]*v);p=proj(ids,p[None],0)[0]
            S.append(bar(p-dv*ln,p+dv*ln,ids,.0075,.016))
    return (V,np.array(Q)),join(S)
B,TU,CA,TR,SH=0,1,2,3,4
def parts():
    O={}
    # ---- eyes
    ex,ey,ez,er=K.EYE
    iris=lambda a: 1-.10*(np.clip((.55-a)/.03,0,1))-.03*np.clip((.27-a)/.02,0,1)
    v,q,A=sphere((ex,ey,ez),er,mod=iris);m=32;ring=np.arange(len(q))//m;ang=A[np.minimum(ring,len(A)-2)]+1e-4
    mat=np.where(ang<.262,2,np.where(ang<.534,1,0));mat[-m//2:]=0;mat[-m:-m//2]=2
    O['Eye_L']=(v,q,mat);O['Eye_R']=(v*[-1,1,1],q[:,::-1],mat)
    v,q,_=sphere((ex,ey,ez),er*1.012,mod=lambda a:1+.055*np.clip(1-(a/.62)**2,0,1)**1.2);O['Cornea_L']=(v,q);O['Cornea_R']=mir((v,q))
    # ---- teeth + tongue
    for nm,z0,sg in(('Teeth_Upper',3.512,-1),('Teeth_Lower',3.445,1)):
        L=[];x=np.linspace(-.118,.118,8 if sg<0 else 9)
        for xx in x:
            y=-.422+5.2*xx*xx;w=.0165 if sg<0 else .0142;t=np.array([1,10.4*xx,0]);t/=np.linalg.norm(t);nn=np.array([t[1],-t[0],0])
            P=np.array([[xx,y,z0-sg*.030],[xx,y,z0-sg*.012],[xx,y,z0+sg*.012],[xx,y,z0+sg*.024],[xx,y,z0+sg*.028]]);a=np.arange(12)/12*2*math.pi
            se=np.sign(np.cos(a))*abs(np.cos(a))**.6;ce=np.sign(np.sin(a))*abs(np.sin(a))**.6
            f=np.array([.80,.95,1,.9,.6])[:,None];L.append(sweep(P,np.stack([ce*.011*f,se*w*f],2),up=np.tile(nn,(5,1))))
        O[nm]=join(L)
        P=smooth([(xx,-.418+5.2*xx*xx,z0-sg*.036) for xx in np.linspace(-.135,.135,9)],26);O[nm.replace('Teeth','Gum')]=sweep(P,circ(.020,10,.017),up=np.tile([0,0,1.],(26,1)))
    P=smooth([(0,-.235,3.40),(0,-.30,3.432),(0,-.355,3.432),(0,-.392,3.418)],16);s=np.linspace(0,1,16);W=.080*np.sqrt(np.clip(1-((s-.35)/.66)**4,.02,1))
    a=np.arange(16)/16*2*math.pi;O['Tongue']=sweep(P,np.stack([(np.sin(a)*.024-.010*np.exp(-(np.cos(a)/.22)**2)*(np.sin(a)>0))*(W/.08)[:,None],np.cos(a)*W[:,None]],2),up=np.tile([0,0,1.],(16,1)))
    # ---- brows
    L=[];arc=smooth([(.062,-.5,3.955),(.11,-.5,3.975),(.175,-.5,3.980),(.245,-.45,3.950),(.312,-.4,3.885)],60)
    P=proj([B],arc[::2],.010);N=grad([B],P);n=len(P);s=np.linspace(0,1,n);W=.064*np.clip(np.minimum(1,(s+.16)*4)*(1-s**4)**.8*(1-.25*s),.06,1);m=28;a=np.arange(m)/m*2*math.pi
    rg=1+.10*np.where(np.sin(a)>-.1,np.cos(a*11+s[:,None]*5),0)   # combed strands running along the brow
    L.append(sweep(P,np.stack([np.sin(a)*.021*(W/.064)[:,None]**.6*rg,np.cos(a)*W[:,None]*.5],2),up=N))
    for i,(t,du,ln,an,w) in enumerate([(.03,.018,.075,.75,.024),(.02,.002,.070,.45,.024),(.03,-.015,.065,.10,.022),(.14,.016,.105,.26,.026),(.28,.017,.110,.18,.026),(.44,.015,.110,.12,.025),(.60,.011,.105,.08,.024),(.70,-.004,.110,.0,.024),(.60,-.016,.110,-.05,.022),(.12,-.018,.10,-.02,.022),(.35,-.020,.11,-.03,.022)]):
        j=int(t*59);d=arc[min(j+4,59)]-arc[max(j-4,0)];d/=np.linalg.norm(d);n2=np.array([-d[2],0,d[0]]);b=arc[j]+n2*du
        if i<3: b=b+d*.012
        C=np.stack([b+d*ln*q*math.cos(an)+n2*ln*(q*math.sin(an)-.45*q*q*math.sin(an)) for q in np.linspace(-.25,1,11)]);C=proj([B],C,.016);gN=grad([B],C);C+=gN*np.array([-.012,-.002,.005,.008,.009,.009,.008,.006,.003,-.001,-.005])[:,None]
        L.append(leaf(C,w,.011,gN,seed=i,m=12,ridge=.18))
    b=join(L);O['Brow_L']=b;O['Brow_R']=mir(b)
    # ---- hair: fringe, sides, nape
    L=[]
    X=lambda c:(c-450)/643; Z=lambda c:4.46-c/643
    for i,(rx,rz,tx,tz,w) in enumerate([(275,215,250,296,.050),(312,190,272,262,.055),(362,185,328,252,.055),(372,178,420,250,.070),(410,172,482,262,.090),(455,172,520,240,.070),(480,172,566,264,.090),(545,180,600,250,.070),(585,195,634,288,.070),(620,225,648,300,.045),(335,185,300,240,.05)]):
        a=np.array([X(rx),-.44,Z(rz)+.03]);e=np.array([X(tx),-.44,Z(tz)]);mdl=(a+e)/2+[(-.012 if tx<rx else .012),0,.012]
        C=proj([B],smooth([a,mdl,e],12),.018+.004*(i%3));N=grad([B],C);C+=N*(np.array([0,.004,.010,.016,.020,.022,.022,.020,.017,.013,.010,.008]))[:,None]
        L.append(leaf(C,w,.018,N,seed=i))
    for sx in(-1,1):
        for i,(x0,z0,x1,z1) in enumerate([(.34,4.09,.392,3.86),(.375,3.99,.425,3.74),(.36,4.04,.41,3.80)]):
            p0=np.array([sx*x0,-.27+.02*i,z0]);p1=np.array([sx*x1,-.185+.01*i,z1]);C=proj([B],smooth([p0,(p0+p1)/2+[sx*.02,0,0],p1],12),.016+.004*i)
            L.append(leaf(C,.075,.016,grad([B],C),seed=40+i))
    O['Hair_Front']=join(L);L=[]
    for r,(k,z1,o) in enumerate(((13,3.44,.016),(12,3.475,.034))):
        for i,t in enumerate(np.linspace(-1.12,1.12,k)):
            t+=.03*rng.normal();d=np.array([math.sin(t),math.cos(t),0]);x0=np.r_[d[:2]*[.40,.40]+[0,.08],3.63];x1=np.r_[d[:2]*[.40,.42]+[0,.08],z1+.02*rng.normal()+.06*abs(t)**2*.4];x1[0]+=.03*rng.normal()
            C=proj([B],smooth([x0,(x0+x1)/2,x1],12),0.)+0;C+=grad([B],C)*(np.linspace(-.9,1.,12).clip(None,.55)[:,None]/.55*o);N=grad([B],C);C+=N*(.022*np.linspace(0,1,12)**2)[:,None];L.append(leaf(C,.105,.020,N,seed=60+i+20*r))
    O['Hair_Back']=join(L)
    # ---- nails
    for sd,sg in(('L',1),('R',-1)):
        for i,nm in enumerate(('Index','Middle','Ring','Pinky','Thumb')):
            J=K.THUMB if nm=='Thumb' else K.FINGERS[i];p,q=J[2][:3],J[3][:3];r=J[3][3];t=q-p;t/=np.linalg.norm(t)
            bk=np.array([-.25,-1,.0]) if nm=='Thumb' else np.array([1,.12*(-1 if i<2 else 1),.35]);bk-=bk@t*t;bk/=np.linalg.norm(bk);u=np.cross(t,bk)
            n=9;g=np.linspace(-1,1,n);A_,B_=np.meshgrid(g,g,indexing='ij');a=A_*np.sqrt(1-.42*B_*B_);b=B_*np.sqrt(1-.42*A_*A_);c=q+bk*r-t*r*.22
            P=(c+a[...,None]*t*r*.62+b[...,None]*u*r*.56).reshape(-1,3);rim=np.maximum(abs(A_),abs(B_)).ravel()
            top=proj([B],P,0.)+grad([B],proj([B],P,0.))*np.where(rim>.99,-.005,np.where(rim>.7,.0020,.0035))[:,None]
            Q=np.array([(x*n+y,(x+1)*n+y,(x+1)*n+y+1,x*n+y+1) for x in range(n-1) for y in range(n-1)])
            nr=np.cross(top[Q[30,1]]-top[Q[30,0]],top[Q[30,3]]-top[Q[30,0]]);Q=Q if nr@bk>0 else Q[:,::-1]
            O[f'Nail_{nm}_{sd}']=(top,Q) if sg>0 else mir((top,Q))
    # ---- rope belt, knot, hanging ends
    r=.037;zf=lambda y:K.zrope(y);th=np.linspace(0,2*math.pi,420,endpoint=False);P=rays([TU],th,zf,r*.72)
    for _ in range(12): P=(np.roll(P,1,0)+2*P+np.roll(P,-1,0))/4
    O['Rope_Belt']=ropec(P,r)
    yk=P[np.argmin(P[:,1]),1]-.035;kz=1.612
    t=np.linspace(0,2*math.pi,90,endpoint=False);tre=np.stack([.036*(np.sin(t)+2*np.sin(2*t))*.9,yk-.012-.026*np.sin(3*t),kz+.034*(np.cos(t)-2*np.cos(2*t))*.75],1)
    O['Rope_Knot']=ropec(tre,.030,m=8)
    for sd,pts in(('R',[(-.02,1.612),(-.075,1.585),(-.125,1.49),(-.145,1.36),(-.150,1.20)]),('L',[(.02,1.62),(.085,1.590),(.115,1.50),(.140,1.38),(.158,1.27)])):
        q=smooth([(x,yk,z) for x,z in pts],70);q=proj([TU],q,.034,True);q[:14,1]=np.linspace(yk-.02,q[14,1],14)
        O[f'Rope_End_{sd}']=rope(q,.032,fray=.5)
    # ---- pouch
    c=proj([TU],[[.64,-.58,1.45]],0)[0];n=grad([TU],c[None])[0];n[2]=0;n/=np.linalg.norm(n)
    prof=[(.012,1.232),(.055,1.236),(.105,1.258),(.145,1.300),(.165,1.350),(.170,1.400),(.160,1.455),(.138,1.510),(.108,1.565),(.075,1.615),(.054,1.650),(.050,1.668),(.058,1.695),(.075,1.735),(.092,1.775),(.100,1.800),(.093,1.804),(.080,1.775),(.055,1.72),(.030,1.69),(.008,1.685)]
    def pl(i,a,r_,z):
        k=np.clip((z-1.36)/.27,0,1) if i<12 else 1
        return r_*(1+.10*k*math.cos(9*a+.6*math.sin(2*a))+.02*math.sin(3*a+z*9)),z+(.014*math.cos(4*a+1)+.010*math.cos(9*a) if 12<i<18 else 0)
    v,q=lathe(prof,54,pl);u=np.cross([0,0,1],n);R=np.stack([n*.80,u,[0,0,1]],0);pc=c+n*.135;pl3=lambda v:v@R+[pc[0],pc[1],0]
    v=pl3(v);cq=np.array([[len(prof)*54-54+j,len(prof)*54-54+(j+1)%54,len(prof)*54-54+(53-j)%54,0] for j in range(0)],int).reshape(-1,4);O['Pouch']=(v,q)
    L=[]
    for z,rr in((1.648,.066),(1.676,.066)):
        a=np.linspace(0,2*math.pi,60,endpoint=False);L.append(ropec(pl3(np.stack([rr*np.cos(a),rr*np.sin(a),z+.006*np.sin(a)],1)),.017,m=6))
    a=proj([TU],[[pc[0],pc[1],1.72]],.05)[0];L.append(rope(smooth([pl3(np.array([[-.06,.02,1.675]]))[0],a+[0,0,.02],a+[0,0,.10]-n*.02,a+[0,0,.09]-n*.06],20),.016,m=6))
    O['Pouch_Cord']=join(L)
    # ---- cap ties + bow
    half=[(.450,-.075,3.51),(.435,-.13,3.41),(.41,-.19,3.33),(.345,-.26,3.255),(.22,-.33,3.17),(.10,-.375,3.125),(0,-.385,3.112)]
    P=proj([B],smooth(half,40),.013);P[-1,0]=0;N=grad([B],P);full=np.r_[P,P[-2::-1]*[-1,1,1]];Nf=np.r_[N,N[-2::-1]*[-1,1,1]]
    for _ in range(6): full[1:-1]=(full[:-2]+2*full[1:-1]+full[2:])/4
    a=np.arange(12)/12*2*math.pi;flat=np.stack([np.sin(a)*.011,np.sign(np.cos(a))*abs(np.cos(a))**.7*.026],1);O['Cap_Tie']=sweep(full,flat,up=Nf)
    k=np.array([0,full[:,1].min()-.028,3.095]);L=[]
    v,q=sweep(np.array([k+[0,0,z] for z in(.040,.036,.018,0,-.018,-.036,-.040)]),np.stack([np.sin(a)*.030,np.sign(np.cos(a))*abs(np.cos(a))**.7*.034],1)*np.array([.6,.9,1,1.04,1,.9,.6])[:,None,None],up=np.tile([0,-1.,0],(7,1)));L.append((v,q))
    for sg in(-1,1):
        lp=smooth(k+np.array([(0,0,.004),(.050,-.004,.022),(.115,-.004,.004),(.160,-.004,-.050),(.150,-.004,-.092),(.105,-.004,-.088),(.055,0,-.035),(0,0,-.004)])*[sg,1,1],40)
        lp=proj([B,TU],lp,.022,True);L.append(sweep(lp,np.stack([np.sin(a)*.0085,np.cos(a)*.021],1),up=np.cross(np.gradient(lp,axis=0),[0,-1.,0])+[0,1e-5,0]))
        e=smooth(k+np.array([(.008,0,-.01),(.045,.01,-.08),(.066,.02,-.15),(.085,.03,-.225)])*[sg,1,1],24);e=proj([B,TU],e,.016,True);L.append(sweep(e,flat*.95,up=np.tile([0,-1.,0],(24,1))))
    O['Cap_Bow']=join(L)
    # ---- chest lacing
    L=[]
    for p,q in(((-.128,2.820),(.105,2.732)),((-.105,2.728),(.132,2.812)),((-.090,2.655),(.090,2.655)),((-.155,2.885),(-.190,2.580)),((.153,2.878),(.192,2.525))):
        i=len(L);n=26;x=np.linspace(p[0],q[0],n);z=np.linspace(p[1],q[1],n);P=proj([TU],np.stack([x,np.full(n,-.6),z],1),.012);s=np.linspace(-1,1,n)
        if i<3: P[:,1]-=(.004+.016*(i==1))*(1-s**2);P[:,1]+=.022*abs(s)**14
        else: P[:,0]+=.008*np.sin(s*3)
        L.append(rope(P,.0155,m=6,strands=2,pitch=.075,fray=.4 if i>2 else 0))
    O['Tunic_Lacing']=join(L)
    # ---- tunic stitching: neckline, cuffs, armhole
    L=[]
    for t in np.linspace(-math.pi/2+.44,1.5*math.pi-.44,38):
        def pt(t):
            lo,hi=.1,.9
            for _ in range(24):
                r_=(lo+hi)/2;x=r_*math.cos(t);y=.08+r_*math.sin(t);z=K.neck(abs(x),y)-.092
                if K.f(1,x,y,z)<0: lo=r_
                else: hi=r_
            return np.array([x,y,z])
        w=.028/max(np.linalg.norm(pt(t+.01)-pt(t-.01))/.02,.1);L.append(bar(pt(t-w),pt(t+w),[TU],.0072))
    ax_=np.array([.56,0,-.83]);ax_/=np.linalg.norm(ax_);e1=np.array([0,1.,0]);e2=np.cross(ax_,e1);H=[]
    for sg,t in [(s_,t_) for s_ in(1,-1) for t_ in np.linspace(0,2*math.pi,24,endpoint=False)]:
        cc=np.array([1.437,.118,1.91])-ax_*.105;f=lambda t:cc+(e1*math.cos(t)+e2*math.sin(t))*.27;H.append(bar(f(t-.085)*[sg,1,1],f(t+.085)*[sg,1,1],[TU],.0072))
    for sg,t in [(s_,t_) for s_ in(1,-1) for t_ in np.linspace(-1.15,1.25,9)]:
        y=.17+.42*math.sin(t);z=2.72+.42*math.cos(t);p=proj([TU],[[.76*sg,y,z]],0)[0];H.append(bar(p-[.036*sg,0,-.012],p+[.036*sg,0,-.012],[TU],.009,.012))
    L=[q for q in L if .03<np.ptp(q[0],0).max()<.085];O['Tunic_Stitches']=join(L+H)
    # ---- patches
    for nm,c,n,w,h,ids,sd in(('Elbow_L',(1.18,.48,2.34),(.25,1,.15),.27,.31,TU,1),('Elbow_R',(-1.19,.48,2.33),(-.25,1,.15),.29,.32,TU,2),('Knee_R',(-.50,-.3,.785),(-.15,-1,0),.27,.27,TR,3),('Knee_L',(.50,-.3,.795),(.15,-1,0),.29,.26,TR,4),('Seat_L',(.45,.45,1.02),(.1,1,0),.27,.26,TR,5)):
        p,s=patch(proj([ids],[c],0)[0],n,(.0 if ids==TR else math.copysign(.35,c[0]),0,1),w,h,[ids],sd);O['Patch_'+nm]=p;O['PatchStitch_'+nm]=s
    # ---- socks
    zs=np.r_[.20,.27,.32,.35,.375,.40,.42,.44,.46,.48,.50,.52,.56];v,q=[],[]
    for i,z in enumerate(zs):
        for j in range(36):
            a=2*math.pi*j/36;w=.010*math.sin(z*150+1.5*math.sin(a+1))*(z<.55);v.append((.412+(.172+w)*math.cos(a),.125+(.200+w)*math.sin(a),z+.012*math.sin(a+.5)))
    s=lathe([(1,z) for z in zs],36);O['Sock_L']=(np.array(v),s[1]);O['Sock_R']=mir(O['Sock_L'])
    # ---- shoe laces
    def W(u,v,z): c_,s_=math.cos(K.SA),math.sin(K.SA);a=u*c_+v*s_;b=-u*s_+v*c_;return (a+.41,.13-b,z)
    L=[]
    kn=np.array(proj([SH],[W(0,.21,.275)],.016)[0])
    for sg in(-1,1):
        P=smooth([W(0,.215,.275),W(sg*.055,.215,.290),W(sg*.105,.20,.275),W(sg*.135,.215,.240)],22);L.append(sweep(proj([SH],P,.012),circ(.0135,8)*np.linspace(1,.8,22)[:,None,None]))
        P=smooth([W(0,.21,.28),W(sg*.05,.17,.305),W(sg*.095,.12,.325)],14);L.append(sweep(proj([SH],P,.010),circ(.0115,8)))
    s0=np.linspace(-1,1,7);L.append(sweep(kn+np.array([[0,0,.030*t] for t in s0]),circ(.024,8)*np.sqrt(np.clip(1-.8*s0**2,.1,1))[:,None,None]))
    O['Shoe_Lace_L']=join(L);O['Shoe_Lace_R']=mir(O['Shoe_Lace_L'])
    return O
if __name__=='__main__':
    import time;t=time.time();O=parts();np.savez('p/acc.npz',**{f'{k}|{n}':a for k,v in O.items() for n,a in zip('VQM',v)});print(len(O),'parts',sum(len(v[1]) for v in O.values()),'quads',round(time.time()-t,1),'s')
