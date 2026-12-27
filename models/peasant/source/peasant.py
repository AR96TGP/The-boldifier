"""Sculpt of the peasant's organic parts as distance fields. 1 unit = 100 px of the 2000px reference. z up, faces -Y."""
import numpy as np, math, sys, time
from numba import njit, prange
from scipy.interpolate import PchipInterpolator as P
sys.path.insert(0,'src')
from sculpt import noise,smin,smax,ell,cap,ss,FM
def tab(z,*c): 
    g=np.linspace(z[0],z[-1],256); return (z[0],z[-1],np.stack([P(z,k)(g) for k in c]))
_,_,TT=tab([1.0,1.37,1.6,1.75,1.90,2.07,2.3,2.6,2.85,3.0,3.15,3.3,3.45],
  [.94,.92,.885,.865,.865,.875,.85,.79,.73,.66,.555,.455,.40],
  [.82,.82,.82,.82,.835,.835,.765,.635,.485,.385,.32,.29,.27],
  [.80,.78,.74,.70,.70,.73,.71,.71,.665,.61,.56,.505,.46])
_,_,LT=tab([.40,.47,.52,.59,.70,.85,1.05,1.30],[.175,.205,.262,.288,.287,.285,.345,.37],[.09,.10,.17,.20,.22,.31,.40,.50],[.33,.35,.405,.43,.42,.39,.44,.50])
CF=(np.array([3.30,3.45,3.60,3.71,3.85,3.98,4.10,4.18,4.215,4.25]),np.array([-.10,-.105,-.12,-.143,-.175,-.22,-.31,-.41,-.50,-1.2]))
NL=(np.array([-1.,-.38,-.1,.18,.5,1.]),np.array([2.93,2.95,3.13,3.27,3.33,3.35]))
@njit(**FM)
def look(T,r,a,b,z):
    t=min(max((z-a)/(b-a),0.),.99999)*255;i=int(t);f=t-i
    return T[r,i]*(1-f)+T[r,i+1]*f
EYE=(.168,-.352,3.805,.098)
MW=.192
@njit(**FM)
def mz(x): return 3.482+.030*(x/MW)**2
@njit(**FM)
def almond(x,z):
    u=x-.168;v=z-3.803
    return max(math.hypot(u,v+.044)-.092,math.hypot(u,v-.048)-.093)
@njit(**FM)
def head(x,y,z):
    d=ell(x,y,z,0,.03,3.85,.455,.455,.49)
    d=smin(d,ell(x,y,z,0,-.08,3.95,.405,.425,.36),.10)
    d=smin(d,ell(x,y,z,0,-.12,3.60,.415,.395,.44),.10)
    d=smin(d,ell(x,y,z,.205,-.255,3.550,.232,.260,.225),.11)
    d=smin(d,ell(x,y,z,0,-.21,3.41,.375,.30,.265),.10)
    d=smin(d,ell(x,y,z,0,-.425,3.335,.16,.12,.105),.09)
    d=smin(d,ell(x,y,z,0,-.42,3.505,.20,.135,.10),.09)
    d=smax(d,-ell(x,y,z,.175,-.545,3.81,.115,.085,.07),.10)
    d=smin(d,cap(x,y,z,.0,-.455,3.93,.25,-.375,3.935,.035,.035),.14)
    # double chin and under-lip
    if y<0:
        r=math.hypot(x,(z-3.62)*1.0);d+=.011*math.exp(-((r-.365)/.022)**2)*ss(.24,.10,x)*ss(3.4,3.32,z)
        d+=.007*math.exp(-((z-3.405-.35*x*x)/.026)**2)*ss(.15,.05,x)
        # smile fold
        t=(3.63-z)/.17
        if -.2<t<1.2:
            cx=.125+.105*t+.03*math.sin(3.14*min(max(t,0.),1.));d+=.006*math.exp(-((x-cx)/.020)**2)*ss(-.1,.25,t)*ss(1.15,.7,t)
    # lids
    a=almond(x,z)
    if y<-.2:
        l=math.sqrt((x-EYE[0])**2+(y-EYE[1])**2+(z-EYE[2])**2)-(EYE[3]+.021)
        d=smin(d,l,.035)
        up=ss(3.795,3.825,z)
        d+=up*.010*math.exp(-((a-.026)/.007)**2)+(1-up)*.004*math.exp(-((a-.036)/.012)**2)
        d=smax(d,-max(a,y-EYE[1]-.01),.010)
    # nose
    n=cap(x,y,z,0,-.44,3.87,0,-.535,3.74,.045,.06)
    n=smin(n,ell(x,y,z,0,-.570,3.675,.112,.112,.103),.04)
    n=smin(n,ell(x,y,z,.093,-.525,3.652,.050,.062,.046),.025)
    d=smin(d,n,.030)
    d=smax(d,-ell(x,y,z,.048,-.560,3.578,.022,.032,.020),.015)
    # lips
    if y<-.3:
        w=ss(MW+.01,MW*.55,x);h=z-mz(x)
        d-=.013*w*math.exp(-((h+.040+.012)/.026)**2)+.009*w*math.exp(-((h-.040-.008)/.022)**2)
        d+=.008*math.exp(-(x/.022)**2-((z-3.555)/.03)**2)
        d+=.012*math.exp(-((x-MW-.012)**2+(z-3.515)**2)/.018**2)
        g=.030*math.sqrt(max(1-(x/MW)**2,0.))
        s=max(abs(h)-g,x-MW)
        s=max(s,y+.30)
        d=smax(d,-s,.012)
    d=smax(d,-ell(x,y,z,0,-.33,3.47,.185,.125,.095),.012)
    # ear (lives under the cap)
    e=ell(x,y,z,.475,.04,3.68,.045,.085,.125);e=smax(e,-ell(x,y,z,.535,.02,3.69,.04,.05,.08),.02)
    return smin(d,e,.03)
@njit(**FM)
def chain(x,y,z,J,k):
    d=9.
    for i in range(len(J)-1):
        d=smin(d,cap(x,y,z,J[i,0],J[i,1],J[i,2],J[i+1,0],J[i+1,1],J[i+1,2],J[i,3],J[i+1,3]),k) if i else cap(x,y,z,J[0,0],J[0,1],J[0,2],J[1,0],J[1,1],J[1,2],J[0,3],J[1,3])
    return d
FINGERS=np.array([ # knuckle, pip, dip, tip : x y z r
 [[1.640,-.120,1.660,.064],[1.700,-.158,1.550,.061],[1.700,-.178,1.458,.058],[1.668,-.182,1.396,.052]],
 [[1.660,-.018,1.640,.065],[1.727,-.032,1.515,.062],[1.727,-.040,1.412,.058],[1.692,-.042,1.346,.052]],
 [[1.650, .082,1.645,.063],[1.715, .094,1.525,.060],[1.713, .100,1.426,.056],[1.678, .101,1.364,.050]],
 [[1.620, .170,1.680,.057],[1.672, .212,1.585,.053],[1.672, .230,1.503,.050],[1.644, .234,1.448,.045]]])
THUMB=np.array([[1.515,-.055,1.830,.080],[1.445,-.190,1.700,.071],[1.415,-.245,1.608,.066],[1.408,-.268,1.555,.059]])
WR=np.array([1.455,.09,1.915])
@njit(**FM)
def hand(x,y,z):
    if x<1.2 or z>2.2: return 9.
    p=9.
    for i in range(4):
        k=FINGERS[i,0];c=cap(x,y,z,1.50,.02+.045*i,1.86,k[0]-.022,k[1],k[2]+.01,.092,.074)
        p=smin(p,c,.10) if i else c
    p=smin(p,cap(x,y,z,1.40,.09,1.98,1.50,.075,1.86,.135,.125),.08)
    p=smin(p,cap(x,y,z,1.50,.0,1.86,1.47,-.13,1.75,.09,.075),.06)
    f=9.
    for i in range(4):
        c=chain(x,y,z,FINGERS[i],.05)
        for j in (1,2):   # knuckle creases on the back of each joint
            q=FINGERS[i,j];r=math.sqrt((x-q[0]-.05)**2+(z-q[2]-.01)**2)
            c+=.0035*math.exp(-((z-q[2]-.4*(x-q[0]))/.008)**2)*ss(.05,.02,r)*ss(.07,.03,abs(y-q[1]))
        f=min(f,c)
    p=smin(p,f,.030)
    return smin(p,chain(x,y,z,THUMB,.03),.035)
@njit(**FM)
def body(X,y,z):
    x=math.sqrt(X*X+2e-5);d=9.
    if z>2.9: d=head(x,y,z)
    if z<3.75:
        n=cap(x,y,z,0,.09,3.40,0,.10,2.9,.345,.40)
        d=smin(d,n,.07) if z>2.9 else n
        d=smin(d,ell(x,y,z,0,.04,2.58,.68,.55,.58),.20)
        d=smin(d,cap(x,y,z,.25,.16,2.98,.66,.18,2.84,.20,.21),.16)
        d=smin(d,ell(x,y,z,0,-.05,2.02,.75,.67,.56),.16)
        d=smin(d,ell(x,y,z,0,.01,1.50,.70,.58,.40),.12)
        d=smin(d,cap(x,y,z,.66,.18,2.84,1.06,.17,2.36,.215,.185),.08)
        a=cap(x,y,z,1.06,.17,2.36,1.43,.10,1.95,.185,.130)
        d=smin(d,smin(a,hand(x,y,z),.06),.05)
        d=smin(d,cap(x,y,z,.37,.03,1.35,.41,.07,.72,.27,.20),.08)
        d=smin(d,cap(x,y,z,.41,.07,.72,.41,.13,.22,.20,.125),.06)
        d=smin(d,cap(x,y,z,.42,.12,.15,.52,-.32,.11,.10,.09),.06)
        d=smin(d,ell(x,y,z,.51,-.30,.11,.15,.17,.065),.05)
    return d
@njit(**FM)
def zrope(y): return 1.83+.18*y-.10*y*y
@njit(**FM)
def tube(x,y,z,T,a,b,cx,p):
    w=look(T,0,a,b,z);f=look(T,1,a,b,z);k=look(T,2,a,b,z);cy=(k-f)/2;D=(k+f)/2
    u=abs(x-cx)/w;v=abs(y-cy)/D;r=(u**p+v**p)**(1/p)
    return (r-1)*math.sqrt(w*D)*(.92 if r>1 else 1),math.atan2((y-cy)/D,(x-cx)/w)
@njit(**FM)
def neck(x,y):
    f=2.90+.41*(x/.47)**2.2;t=ss(-.22,.16,y);return smin(f,3.29,.16)*(1-t)+(3.29+.05*ss(.15,.5,y))*t
@njit(**FM)
def tunic(X,y,z):
    x=math.sqrt(X*X+1e-4)
    d,th=tube(X,y,z,TT,1.0,3.45,0.,2.15)
    if z>3.45: d=max(d,z-3.5)
    h=z-zrope(y);n1=noise(X*2.2,y*2.2,z*1.3+3);n2=noise(X*5+7,y*5,z*2.6)
    # cinched by the rope, blousing above it
    d+=.038*math.exp(-(h/.055)**2)-.030*math.exp(-((h-.14)/.085)**2)*(1+.6*n2)-.012*math.exp(-((h+.12)/.09)**2)
    fo=math.sin(th*13+5*n1+2.*h)
    near=math.exp(-abs(h)/.13)
    d+=near*.013*fo*abs(fo)**.3*(1 if h>0 else .8)
    below=ss(-.02,-.35,h);d+=below*(.024*math.sin(th*6+3*n1+.8)+.010*n2)
    s=cap(x,y,z,.58,.17,2.85,1.08,.17,2.36,.335,.305)
    s=smin(s,cap(x,y,z,1.08,.17,2.36,1.55,.105,1.73,.305,.250),.05)
    # sleeve folds, bunched on the inside of the elbow
    t=(x-.58)*.60+(2.85-z)*.80; inner=ss(.05,-.25,(x-1.08)*.80+(z-2.36)*.60)
    q=t+.22*(y-.17)+.05*n1
    if x>.6:
        s+=(.004+.022*inner)*ss(.6,.85,x)*math.sin(q*30+2.2*n2)*ss(.25,.42,t)*ss(.98,.82,t)
        s+=.012*n2*ss(.2,.4,t)*ss(.6,.85,x)
        s-=.013*ss(-.098,-.085,(x-1.437)*.56-(z-1.91)*.83)   # thickened cuff band
    d=smin(d,s,.11)
    # drag folds from armpit across chest
    if z>2.05: d+=.012*math.sin((z*.8+x*.75)*20+3*n1)*math.exp(-((x-.72)**2+(z-2.32)**2)/.05)
    d+=.008*n1*ss(2.0,2.3,z)
    # raised neck band and shoulder seam
    b=neck(x,y)-z
    d-=.012*ss(.085,.070,b)
    if z>2.2:
        sm=x-.80;d+=.011*math.exp(-(sm/.011)**2)*ss(2.35,2.65,z)
    return d
@njit(**FM)
def capf(X,y,z):
    x=math.sqrt(X*X+1e-5)
    d=ell(x,y,z,0,.035,3.85,.500,.485,.527)
    d=smin(d,ell(x,y,z,0,-.075,4.0,.42,.425,.365),.08)
    d=smin(d,ell(x,y,z,0,.02,3.93,.49,.46,.44),.05)
    d=smin(d,ell(x,y,z,.455,.02,3.665,.075,.14,.17),.10)
    if z>3.2: d=smin(d,head(x,y,z)-.030,.05)
    yo=np.interp(z,CF[0],CF[1]);zb=3.445+.30*max(y+.10,0.)**1.3
    e=min((y-yo)*.80,z-zb)
    d-=.013*ss(.055,.044,e);d+=.005*math.exp(-((e-.052)/.006)**2)
    # panel seams
    xs=.285*ss(3.55,3.95,z)*.35+.185+.03*ss(-.4,.2,y)
    d+=.006*math.exp(-((x-xs)/.008)**2)*ss(3.60,3.72,z)
    n=noise(X*4,y*4,z*4);n2=noise(X*3+4,y*7,z*7+9)
    d+=.010*n+.007*math.sin((z*.8+y)*22+4*n)*math.exp(-((y-.12)**2+(z-3.60)**2)/.02)*ss(.3,.4,x)
    return d
@njit(**FM)
def trouser(X,y,z):
    x=math.sqrt(X*X+1e-4);cx=.405+.012*ss(1.0,.6,z)
    d,th=tube(x,y,z,LT,.40,1.30,cx,2.15)
    s=1. if X>0 else -1.
    n1=noise(X*3+2,y*3,z*3);n2=noise(X*7,y*7+4,z*4)
    b=math.exp(-((z-.53)/.06)**2)
    d+=b*.016*math.sin(th*11+3*n1+s)+.010*n2*ss(1.2,.8,z)
    d+=.011*math.sin((z+.10*math.cos(th-s))*38+3*n1)*math.exp(-((z-.66)/.10)**2)*(.4+.6*ss(-.2,.8,math.sin(th)))
    d=smin(d,ell(x,y,z,0,0,1.44,.76,.62,.42),.07)
    d+=.008*math.exp(-((y-.06)/.010)**2)*ss(cx,cx+.15,x)*ss(1.6,1.4,z)  # side seam
    return d
SA=math.radians(13)
@njit(**FM)
def shoelocal(x,y):
    u=abs(x)-.41;v=-(y-.13);return u*math.cos(SA)-v*math.sin(SA),u*math.sin(SA)+v*math.cos(SA)
@njit(**FM)
def outline(u,v,o):
    r=cap(u,v,0,0.,-.02,0,.015,.47,0,.205,.238)
    return r-o
@njit(**FM)
def shoe(X,y,z):
    u,v=shoelocal(X,y)
    k=1.45
    d=cap(u,v,z*k,0.,-.02,.10,.01,.20,.13,.225,.235)
    d=smin(d,ell(u,v,z,.015,.44,.085,.236,.275,.150),.10)
    f=.022*ss(.26,.40,z)
    t=(math.hypot(u/.92,(v+.0)*.86)-.200-f)
    t=max(t,z-.46)
    d=smin(d,t,.085)
    d=smax(d,outline(u,v,-.012),.03)
    d=smax(d,.030-z,.01)
    n=noise(X*5,y*5,z*5)
    d+=.006*n+.007*math.sin((v-.25*z)*48+3*n)*math.exp(-((v-.22)/.06)**2)*ss(.10,.16,z)
    d+=.006*math.exp(-((z-.245+.35*max(v-.12,0))/.008)**2)*ss(.22,.10,v)*0
    return d
@njit(**FM)
def sole(X,y,z):
    u,v=shoelocal(X,y);return smax(outline(u,v,.012),abs(z-.024)-.024,.016)
@njit(**FM)
def f(i,x,y,z):
    if i==0: return body(x,y,z)
    if i==1: return tunic(x,y,z)
    if i==2: return capf(x,y,z)
    if i==3: return trouser(x,y,z)
    if i==4: return shoe(x,y,z)
    return sole(x,y,z)
@njit(parallel=True,cache=True)
def grid(id,o0,o1,o2,h,nx,ny,nz):
    B=8;bx,by,bz=(nx+B-1)//B,(ny+B-1)//B,(nz+B-1)//B
    F=np.empty((nx,ny,nz),np.float32);R=B*h*.87*2+.05
    for q in prange(bx*by):
        i=q//by;j=q%by
        for k in range(bz):
            c=f(id,o0+(i*B+3.5)*h,o1+(j*B+3.5)*h,o2+(k*B+3.5)*h);far=abs(c)>R
            for a in range(i*B,min(i*B+B,nx)):
                for b in range(j*B,min(j*B+B,ny)):
                    for e in range(k*B,min(k*B+B,nz)):
                        F[a,b,e]=c if far else f(id,o0+a*h,o1+b*h,o2+e*h)
    return F
# ---- openings: c(p)>0 is kept
def clip_tunic(p):
    x,y,z=p.T;ax=abs(x);n=np.array([noise(a*9,b*9,2.) for a,b in p[:,:2]])
    slv=ax>.95
    c=np.where(slv&(z<2.6),-((ax-1.437)*.56-(z-1.91)*.83),9)
    t=~(slv&(z<2.6))
    zh=1.2+.16*y+.012*n
    for nx,ny,dp,w in ((-.42,-1,.075,.030),(.41,-1,.085,.028),(-.30,1,.06,.03),(.50,1,.05,.03)):
        m=(np.sign(y)==ny);zh=np.where(m,np.maximum(zh,zh+dp*(1-abs(x-nx)/w)),zh)
    slit=np.maximum(abs(y-.10)-(.006+.075*np.clip(1.50-z,0,1)),z-1.50)
    k=np.minimum(z-zh,np.where(ax>.5,slit,9))
    k=np.minimum(k,np.array([neck(a,b) for a,b in zip(ax,y)])-z)
    v=np.maximum(ax-(.004+.17*np.clip(z-2.56,0,1)),2.56-z);k=np.minimum(k,np.where(y<0,v,9))
    return np.where(t,k,np.minimum(c,9))
def clip_cap(p):
    x,y,z=p.T;return np.minimum((y-np.interp(z,*CF))*.8,z-(3.445+.30*np.maximum(y+.10,0)**1.3))
def clip_trouser(p): return np.minimum(p[:,2]-.488,1.66-p[:,2])
def clip_shoe(p):
    x,y,z=p.T;u=abs(x)-.41;v=-(y-.13);u,v=u*math.cos(SA)-v*math.sin(SA),u*math.sin(SA)+v*math.cos(SA)
    top=.385+.02*np.cos(u*8);o=np.maximum(abs(u)-(.012+.62*np.clip(z-.262,0,1)),np.maximum(.262-z,.08-v))
    return np.minimum(top-z,np.maximum(o,-9)) 
SPEC=dict(body=(0,(-1.86,-.72,-.02),(1.86,.76,4.40),.0065,None),tunic=(1,(-1.76,-.95,.95),(1.76,.90,3.56),.0085,clip_tunic),cap=(2,(-.62,-.70,3.2),(.62,.62,4.46),.006,clip_cap),
 trousers=(3,(-.90,-.72,.40),(.90,.72,1.90),.0075,clip_trouser),shoes=(4,(.10,-.68,-.02),(.90,.46,.50),.005,clip_shoe),soles=(5,(.10,-.68,-.02),(.90,.46,.10),.005,None))
def clip(V,T,c):
    """cut the surface exactly along c=0"""
    k=c>0;n=k[T].sum(1);out=[T[n==3]];E={};NV=[];b=len(V)
    def cut(i,j):
        q=(min(i,j),max(i,j))
        if q not in E:
            t=c[i]/(c[i]-c[j]);E[q]=b+len(NV);NV.append(V[i]+(V[j]-V[i])*t)
        return E[q]
    R=[]
    for t in T[(n==1)|(n==2)]:
        s=k[t]
        if s.sum()==1: r=int(np.argmax(s));a,p,q=t[r],t[(r+1)%3],t[(r+2)%3];R.append((a,cut(a,p),cut(a,q)))
        else: r=int(np.argmin(s));a,p,q=t[r],t[(r+1)%3],t[(r+2)%3];u,w=cut(p,a),cut(q,a);R+=[(p,q,w),(p,w,u)]
    V=np.concatenate([V,np.array(NV).reshape(-1,3)]);T=np.concatenate(out+[np.array(R,int).reshape(-1,3)])
    return V,T
def keep_big(V,T,frac=.02):
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    E=np.concatenate([T[:,:2],T[:,1:]]);_,l=connected_components(coo_matrix((np.ones(len(E),np.int8),(E[:,0],E[:,1])),shape=(len(V),)*2),False)
    c=np.bincount(l[T[:,0]],minlength=l.max()+1);g=c>frac*len(T);T=T[g[l[T[:,0]]]];u,i=np.unique(T,return_inverse=True)
    return V[u],i.reshape(-1,3),int(g.sum())
def build(name,scale=1.):
    from skimage.measure import marching_cubes
    i,lo,hi,h,cf=SPEC[name];h*=scale;n=[int((b-a)/h)+1 for a,b in zip(lo,hi)];t=time.time()
    F=grid(i,*lo,h,*n);V,T,N,_=marching_cubes(F,0.);V=V*h+np.array(lo)
    a,b,c=(V[T[:,k]] for k in range(3));vol=np.einsum('ij,ij->i',a,np.cross(b,c)).sum()
    if vol<0: T=T[:,::-1]
    V=V.astype(float)
    if cf: V,T=clip(V,T,cf(V))
    V,T,k=keep_big(V,T);print(name,n,len(V),'pieces',k,round(time.time()-t,1),'s',flush=True)
    np.savez(f'p/{name}.npz',V=V.astype('f4'),T=T.astype('i4'))
if __name__=='__main__':
    for n in (sys.argv[2].split(',') if len(sys.argv)>2 else SPEC): build(n,float(sys.argv[1]))
