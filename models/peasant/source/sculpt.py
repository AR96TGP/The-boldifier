"""Signed-distance sculpt of the guardian's head. z up, face looks to -Y."""
import numpy as np, math, sys, time
from numba import njit, prange
FM=dict(fastmath=True,cache=True)
@njit(**FM)
def h3(i,j,k):
    n=(i*374761393+j*668265263+k*1274126177)&0xffffffff
    n=((n^(n>>13))*1274126177)&0xffffffff
    return ((n^(n>>16))&0xffff)/65535.0*2-1
@njit(**FM)
def noise(x,y,z):
    i=math.floor(x);j=math.floor(y);k=math.floor(z);x-=i;y-=j;z-=k
    i=int(i);j=int(j);k=int(k)
    u=x*x*x*(x*(x*6-15)+10);v=y*y*y*(y*(y*6-15)+10);w=z*z*z*(z*(z*6-15)+10)
    a=h3(i,j,k)*(1-u)+h3(i+1,j,k)*u; b=h3(i,j+1,k)*(1-u)+h3(i+1,j+1,k)*u
    c=h3(i,j,k+1)*(1-u)+h3(i+1,j,k+1)*u; d=h3(i,j+1,k+1)*(1-u)+h3(i+1,j+1,k+1)*u
    return (a*(1-v)+b*v)*(1-w)+(c*(1-v)+d*v)*w
@njit(**FM)
def smin(a,b,k):
    h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25
@njit(**FM)
def smax(a,b,k): return -smin(-a,-b,k)
@njit(**FM)
def ell(x,y,z,cx,cy,cz,a,b,c):
    x-=cx;y-=cy;z-=cz
    k0=math.sqrt((x/a)**2+(y/b)**2+(z/c)**2)
    k1=math.sqrt((x/a/a)**2+(y/b/b)**2+(z/c/c)**2)+1e-9
    return k0*(k0-1)/k1
@njit(**FM)
def cap(x,y,z,ax,ay,az,bx,by,bz,r0,r1):
    bx-=ax;by-=ay;bz-=az;x-=ax;y-=ay;z-=az
    t=min(max((x*bx+y*by+z*bz)/(bx*bx+by*by+bz*bz),0.),1.)
    return math.sqrt((x-t*bx)**2+(y-t*by)**2+(z-t*bz)**2)-(r0+(r1-r0)*t)
@njit(**FM)
def ss(a,b,x):
    t=min(max((x-a)/(b-a),0.),1.); return t*t*(3-2*t)
@njit(**FM)
def bez2(x,z,ax,az,bx,bz,cx,cz):
    """distance to quadratic bezier in xz + parameter"""
    best=9.;bt=0.;px=ax;pz=az;N=10
    for i in range(1,N+1):
        t=i/N;qx=(1-t)**2*ax+2*t*(1-t)*bx+t*t*cx;qz=(1-t)**2*az+2*t*(1-t)*bz+t*t*cz
        dx=qx-px;dz=qz-pz
        s=min(max(((x-px)*dx+(z-pz)*dz)/(dx*dx+dz*dz+1e-12),0.),1.)
        d=math.hypot(x-px-s*dx,z-pz-s*dz)
        if d<best: best=d;bt=(i-1+s)/N
        px=qx;pz=qz
    return best,bt
@njit(**FM)
def groove(d,t,w):
    """sharp crease with soft shoulders, fading at both ends"""
    f=min(1.,4*t+.15)*min(1.,4*(1-t)+.0)
    return (math.exp(-d/w)-.45*math.exp(-((d-2.2*w)/(1.6*w))**2))*f
@njit(**FM)
def crease(ph):
    """periodic wrinkles: broad rounded folds, tight valleys. 0..1 groove"""
    s=abs(math.sin(ph)); return (1-s)**2.2
EX,EY,EZ,ER=.315,-.665,.085,.172
@njit(**FM)
def almond(x,z):
    u=x-EX;v=z-EZ;c=math.cos(.20);s=math.sin(.20);u,v=u*c+v*s,-u*s+v*c
    R=.205;up=math.hypot(u-.01,v+.125)-R;lo=math.hypot(u+.015,v-.140)-R
    return max(up,lo),u,v
@njit(**FM)
def ear(x,y,z):
    ox=x-.70;oy=y-.16;oz=z-.02
    lx,ly,lz=.80,.36,.48; n=math.sqrt(lx*lx+ly*ly+lz*lz);lx/=n;ly/=n;lz/=n
    nx,ny,nz=.42,-.90,-.02; k=nx*lx+ny*ly+nz*lz;nx-=k*lx;ny-=k*ly;nz-=k*lz
    n=math.sqrt(nx*nx+ny*ny+nz*nz);nx/=n;ny/=n;nz/=n
    wx=ny*lz-nz*ly;wy=nz*lx-nx*lz;wz=nx*ly-ny*lx
    if wz<0: wx=-wx;wy=-wy;wz=-wz
    L=1.12
    t=(ox*lx+oy*ly+oz*lz)/L;w=ox*wx+oy*wy+oz*wz;m=ox*nx+oy*ny+oz*nz
    if t<-.4 or t>1.35 or abs(w)>.8 or abs(m)>.6: return max(.12,.6*max(max(-.2-t,t-1.1),max(abs(w)-.5,abs(m)-.4)))
    tc=min(max(t,0.),1.)
    w-=-.10*tc+.17*tc*tc                       # droop then upturned tip
    W=.40*(tc+.10)**.42*(1-tc)**.85+.008
    W*=1+(.10*math.sin(tc*9+.5) if w<0 else 0)
    e=(abs(w)-W)*.72
    if t>1: e=math.hypot(max(e,0),(t-1)*L)
    q=w/(W+.02)
    bowl=.16*q*q*(1-.4*tc)+.05*math.sin(tc*5)
    m=m-bowl
    rim=.030*math.exp(-((abs(q)-.90)/.13)**2)*(1-.5*tc)
    anti=.040*math.exp(-((q-.30-.35*tc)/.13)**2)*ss(.02,.18,t)*(1-ss(.55,.85,t))
    anti2=.030*math.exp(-((q+.28-.2*tc)/.11)**2)*ss(.05,.2,t)*(1-ss(.35,.6,t))
    veins=.007*crease(q*7+tc*5+1.2*noise(t*6,q*3,7.))*ss(.25,.5,t)
    th=.026+(rim+anti+anti2-veins if m>0 else .35*rim)
    d=smax(e,(abs(m)-th)*.8,.035)
    d=smin(d,cap(x,y,z,.84,.045,.0,.86,.02,-.10,.050,.045),.05)   # tragus
    for (nt,nw,nr) in ((.52,-1.,.055),(.74,-1.,.035),(.60,1.,.03)): # torn edge
        d=smax(d,nr-math.hypot((t-nt)*L,(w-nw*W)),.02)
    return d
@njit(**FM)
def skin(X,y,z):
    x=math.sqrt(X*X+.0003)
    d=ell(x,y,z,0,.13,.38,.76,.90,.74)
    d=smin(d,ell(x,y,z,0,-.25,-.15,.60,.56,.80),.25)
    d=smin(d,cap(x,y,z,.50,-.02,-.50,.17,-.66,-.90,.17,.14),.16)       # jaw
    d=smin(d,ell(x,y,z,0,-.78,-.92,.17,.16,.145),.12)                   # chin
    d=smin(d,ell(x,y,z,0,-.62,-.55,.37,.29,.25),.14)                   # muzzle
    d=smin(d,ell(x,y,z,.47,-.52,-.10,.20,.19,.12),.13)                 # cheekbone
    d=smax(d,-ell(x,y,z,.72,-.62,-.44,.20,.26,.24),.20)               # cheek hollow
    d=smax(d,-ell(x,y,z,.86,-.38,.42,.16,.34,.24),.22)                # temple
    d=smax(d,-ell(x,y,z,.31,-.93,.06,.21,.24,.16),.13)                # socket
    # brow
    b=min(cap(x,y,z,.05,-.80,.235,.31,-.815,.330,.085,.115),cap(x,y,z,.31,-.815,.330,.60,-.55,.23,.115,.07))
    d=smin(d,b,.10)
    # neck
    n=cap(x,y,z,0,.30,-.45,0,.30,-1.9,.44,.56)
    n=smin(n,cap(x,y,z,.58,.20,-.42,.11,-.20,-1.72,.085,.075),.10)     # SCM
    n=smin(n,cap(x,y,z,.22,.62,-.55,1.1,.45,-1.95,.24,.34),.25)
    n=smin(n,ell(x,y,z,0,-.20,-1.24,.085,.10,.12),.09)
    n=smin(n,cap(x,y,z,.05,-.33,-1.80,.95,-.12,-1.70,.08,.07),.14)
    d=smin(d,n,.14)
    # lids over the eyeball
    a,u,v=almond(x,z)
    lid=math.sqrt((x-EX)**2+(y-EY)**2+(z-EZ)**2)-(ER+.034)
    d=smin(d,lid,.055)
    front=ss(.1,-.25,y)
    if y<-.3:
        if v>0: d+=.030*math.exp(-abs(a-.062)/.014)
        else:
            d+=.017*math.exp(-abs(a-.050)/.012)*front
            d-=.030*math.exp(-((a-.105)/.045)**2)                      # bag
            d+=.024*math.exp(-abs(a-.170-.02*noise(x*7,z*7,1.))/.014)
            d+=.010*math.exp(-abs(a-.225)/.012)
        d=smax(d,-max(a,y-EY-.02),.022)
    # nose
    no=cap(x,y,z,0,-.76,.20,0,-1.03,-.06,.085,.120)
    no=smin(no,ell(x,y,z,0,-1.045,-.045,.095,.09,.12),.06)             # hump
    no=smin(no,cap(x,y,z,0,-1.03,-.06,0,-1.16,-.27,.105,.125),.08)
    no=smin(no,ell(x,y,z,0,-1.17,-.345,.095,.085,.085),.07)
    no=smin(no,ell(x,y,z,.155,-.93,-.285,.105,.14,.092),.055)
    d=smin(d,no,.085)
    d+=.022*math.exp(-(bez2(x,z,.165,-.19,.27,-.21,.262,-.35)[0])/.016)*ss(-.80,-.86,y)
    d=smax(d,-ell(x,y,z,.090,-1.015,-.385,.048,.085,.055),.03)
    # mouth
    mz=-.575
    if y<-.2:
        bd,bt=bez2(x,z,0,mz+.012,.24,mz+.055,.40,mz-.075)
        lf=1-ss(.75,1.,bt)
        above=z>(mz+.012+(.055*(x/.24)-.1*max(x-.2,0)))
        d-=(.034 if above else .050)*math.exp(-((bd-.052)/.036)**2)*lf
        d+=.075*math.exp(-bd/.013)*(1-.6*ss(.8,1.,bt))
        d+=.022*math.exp(-(math.hypot(x/.030,(z+.46)/.06))**2)         # philtrum
        d+=.030*math.exp(-(bez2(x,z,0,-.715,.12,-.72,.22,-.77)[0])/.03)
        # lip creases
        d+=.006*crease(x*70+3*noise(x*9,z*9,3.))*math.exp(-((bd-.045)/.035)**2)*lf
    # expression folds
    if y<.1:
        q,t=bez2(x,z,.255,-.22,.50,-.42,.475,-.80); d+=.052*groove(q,t,.024)
        q,t=bez2(x,z,.36,-.24,.62,-.45,.585,-.78); d+=.028*groove(q,t,.017)
        q,t=bez2(x,z,.40,-.62,.45,-.72,.37,-.86); d+=.034*groove(q,t,.017)
        q,t=bez2(x,z,.055,.14,.075,.30,.045,.44); d+=.044*groove(q,t,.020)
        q,t=bez2(x,z,.115,.20,.14,.32,.13,.45); d+=.020*groove(q,t,.014)
        q,t=bez2(x,z,.0,.115,.06,.12,.12,.085); d+=.028*groove(q,t,.014)
        q,t=bez2(x,z,.0,.055,.06,.06,.13,.01); d+=.020*groove(q,t,.012)
        # crow's feet
        cx=x-.49;cz=z-.075;r=math.hypot(cx,cz);an=math.atan2(cz,cx)
        d+=.014*crease(an*4.3+.5+.9*noise(x*6,y*6,z*6))*ss(.03,.08,r)*(1-ss(.17,.32,r))*ss(-.02,.05,cx)
        # forehead
        fz=z+.05*math.cos(x*5.5)+.035*noise(x*3.2+5,y*2,z*3)
        m=ss(.40,.50,z)*(1-ss(.84,1.10,z))*ss(-.12,-.40,y)*(1-.5*ss(.35,.65,x))
        d+=.030*crease(fz*27.)*m*(.75+.5*noise(x*5,2.,z*9))
        d+=.008*crease(fz*61.+2*noise(x*5,y*5,z*5))*m
    # neck rings
    m=ss(-.92,-1.05,z)*ss(-1.75,-1.5,z)*ss(.65,.2,y)
    nz=z+.13*x*x+.05*noise(x*3,y*3,z*2)+.10*math.cos(x*4)*.3
    d+=.022*crease(nz*17.)*m+.006*crease(nz*49+2*noise(x*6,y*6,z*6))*m
    e=ear(x,y,z)
    d=smin(d,e,.075)
    # leathery secondary forms: lumps and crossing fine folds
    lf=1-.8*ss(.02,-.02,a) if y<-.4 else 1.
    if abs(d)<.12:
        d+=(.012*noise(X*6.3,y*6.3,z*6.3)+.0065*noise(X*14,y*14,z*14))*lf
        r1=1-abs(noise(X*11+3*noise(X*2,y*2,z*2),y*11,z*19)); r2=1-abs(noise(X*27,y*27,z*36+9))
        d+=(.0065*r1**5+.0036*r2**4)*lf
        # warts
        for (wx,wy,wz,wr) in ((.22,-.99,-.10,.026),(-.36,-.80,-.34,.032),(-.16,-1.03,-.20,.018),(.47,-.70,.40,.026),(-.52,-.62,.02,.02),(.14,-.93,-.87,.030),(-.29,-.86,.44,.022),(.55,-.55,-.60,.024),(-.09,-.86,-1.0,.018),(-.30,-.72,.62,.03),(.10,-.76,.72,.02)):
            q=math.sqrt((X-wx)**2+((y-wy)*.45)**2+(z-wz)**2)
            d-=.75*wr*math.exp(-(q/wr)**2*1.3)
    return d
@njit(parallel=True,cache=True)
def grid(o,h,n):
    nx,ny,nz=n;B=8;bx,by,bz=(nx+B-1)//B,(ny+B-1)//B,(nz+B-1)//B
    F=np.empty((nx,ny,nz),np.float32);R=B*h*.87*1.7+.04
    for bi in prange(bx*by):
        i=bi//by;j=bi%by
        for k in range(bz):
            c=skin(o[0]+(i*B+3.5)*h,o[1]+(j*B+3.5)*h,o[2]+(k*B+3.5)*h);far=abs(c)>R
            for a in range(i*B,min(i*B+B,nx)):
                for b in range(j*B,min(j*B+B,ny)):
                    for e in range(k*B,min(k*B+B,nz)):
                        F[a,b,e]=c if far else skin(o[0]+a*h,o[1]+b*h,o[2]+e*h)
    return F
@njit(parallel=True,cache=True)
def attrs(P,N):
    """cavity (0 deep..1 open) at two scales + convexity"""
    out=np.empty((len(P),3),np.float32)
    for i in prange(len(P)):
        x,y,z=P[i];a,b,c=N[i]
        o=0.;s=0.
        for h,w in ((.03,1.),(.08,.7),(.18,.5)):
            o+=w*min(max(skin(x+a*h,y+b*h,z+c*h)/h,0.),1.2);s+=w
        h=.018;f=min(max(skin(x+a*h,y+b*h,z+c*h)/h,0.),2.)
        g=-skin(x-a*h,y-b*h,z-c*h)/h
        out[i,0]=o/s;out[i,1]=f;out[i,2]=g
    return out
def warp(P):
    """small asymmetry so nothing is a perfect mirror; applied to every part"""
    x,y,z=P.T; Q=P.copy()
    face=1/(1+np.exp((y+.2)*8))
    Q[:,0]+=face*(.022*np.sin(z*2.3+.6)); Q[:,2]+=face*(.030*np.tanh(x*2)*np.exp(-((z+.2)/.6)**2))+.012*np.sin(x*2.1)
    return Q
def mesh(h):
    from skimage.measure import marching_cubes
    lo=np.array([-1.92,-1.38,-1.78]);hi=np.array([1.92,1.22,1.22]);n=np.ceil((hi-lo)/h).astype(int)
    t=time.time();F=grid(lo,h,(int(n[0]),int(n[1]),int(n[2])));print('sdf',F.shape,time.time()-t,flush=True)
    V,T,N,_=marching_cubes(F,0.);V=V*h+lo;T=T[:,::-1] if False else T
    del F
    # keep largest component
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    E=np.concatenate([T[:,:2],T[:,1:]]);k,l=connected_components(coo_matrix((np.ones(len(E),np.int8),(E[:,0],E[:,1])),shape=(len(V),)*2),False)
    if k>1:
        big=np.bincount(l).argmax();m=l==big;idx=np.cumsum(m)-1;T=idx[T[m[T[:,0]]]];V=V[m];N=N[m]
    print('mesh',len(V),len(T),'components',k,time.time()-t,flush=True)
    return V,T,N
if __name__=='__main__':
    h=float(sys.argv[1]);V,T,N=mesh(h)
    a,b,c=(V[T[:4000,i]] for i in range(3));fn=np.cross(b-a,c-a);
    e=2e-3;g=np.array([skin(*(p+n*e)) for p,n in zip(V[T[:200,0]],N[T[:200,0]])]);
    if g.mean()<0: N=-N
    if (fn*N[T[:4000,0]]).sum()<0: T=T[:,::-1]
    A=attrs(V,N);np.savez(sys.argv[2],V=V.astype('f4'),T=T.astype('i4'),A=A);print(A.min(0),A.max(0),A.mean(0))
