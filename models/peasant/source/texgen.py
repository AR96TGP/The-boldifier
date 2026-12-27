"""Per-texel surface generator -> diffuse, normal, occlusion, specular, roughness, displacement"""
import sys,time,json;sys.path.insert(0,'src')
import numpy as np, math
from numba import njit,prange
import peasant as K
from sculpt import noise,ss,FM
KIND=[('Nail',16),('Body',0),('Tunic_Lacing',10),('Tunic_St',11),('Tunic',1),('Cap',2),('Trousers',3),('Sock',4),('PatchStitch',11),('Patch',5),('Shoe_Lace',8),('Shoe',6),('Sole',7),('Pouch_Cord',10),('Pouch',9),('Rope',10),('Hair',12),('Brow',12),('Eye',13),('Teeth',14),('Gum',15),('Tongue',15),('Cornea',17)]
SDF={0:0,1:1,2:2,3:3,6:4}
PATCH=dict(Patch_Knee_R=0,Patch_Knee_L=1,Patch_Elbow_L=2,Patch_Elbow_R=3,Patch_Seat_L=4)
@njit(**FM)
def hs(i,j=0): 
    n=(i*374761393+j*668265263+12345)&0xffffffff;n=((n^(n>>13))*1274126177)&0xffffffff;return ((n^(n>>16))&0xffff)/65535.
@njit(**FM)
def fbm(x,y,z,o):
    s=0.;a=.5
    for _ in range(o): s+=a*noise(x,y,z);x*=2.03;y*=2.03;z*=2.03;a*=.5
    return s
@njit(**FM)
def weave(u,v,p,rough,twill):
    """height 0..1, thread tone -1..1, gap 0..1"""
    u+=p*rough*(.9*noise(u*9,v*5,1.)+.35*noise(u*38,v*22,2.));v+=p*rough*(.9*noise(u*5,v*9,5.)+.35*noise(u*22,v*38,6.))
    a=u/p;b=v/p;i=math.floor(a);j=math.floor(b);fa=(a-i)*2-1;fb=(b-j)*2-1;i=int(i);j=int(j)
    over=((i+j)&1)==0 if not twill else ((i+j)%3)!=0
    wa=.86+.22*(hs(i,7)-.5)+.25*noise(v*7,i*3.7,3.);wb=.86+.22*(hs(j,11)-.5)+.25*noise(u*7,j*3.7,4.)   # slubs
    ha=math.sqrt(max(1-(fa/wa)**2,0.));hb=math.sqrt(max(1-(fb/wb)**2,0.))
    da=.5+.5*math.cos(fb*1.57);db=.5+.5*math.cos(fa*1.57)
    if over: ha*=.62+.38*da;hb*=.50*(1-.6*db)
    else: hb*=.62+.38*db;ha*=.50*(1-.6*da)
    f=.05*noise(u*900,v*160,1.) if ha>hb else .05*noise(u*160,v*900,1.)
    t=(hs(i,3)*2-1 if ha>hb else hs(j,5)*2-1);h=max(ha,hb)
    return h+f,t,1-ss(0.,.45,h)
@njit(**FM)
def spots(x,y,z,c,dens,seed):
    """round spots scattered in 3D: 0..1"""
    m=0.;X=x/c;Y=y/c;Z=z/c;i=int(math.floor(X));j=int(math.floor(Y));k=int(math.floor(Z))
    for a in range(-1,2):
        for b in range(-1,2):
            for d in range(-1,2):
                q=hs((i+a)*73+(k+d)*19,(j+b)*31+seed)
                if q<dens:
                    r=.16+.30*hs(i+a+seed,(j+b)*7+(k+d)*13);px=i+a+.2+.6*hs(i+a,(j+b)*3+(k+d)*5+1);py=j+b+.2+.6*hs(j+b,(k+d)*3+(i+a)*5+2);pz=k+d+.2+.6*hs(k+d,(i+a)*3+(j+b)*5+3)
                    m=max(m,(1-ss(r*.4,r,math.sqrt((X-px)**2+(Y-py)**2+(Z-pz)**2)))*(.5+.5*hs(i+a+9,j+b+k+d)))
    return m
@njit(**FM)
def crack(x,y,z,c):
    """leather grain / pores: distance between two nearest cells"""
    X=x/c;Y=y/c;Z=z/c;i=int(math.floor(X));j=int(math.floor(Y));k=int(math.floor(Z));f1=9.;f2=9.
    for a in range(-1,2):
        for b in range(-1,2):
            for d in range(-1,2):
                px=i+a+hs(i+a,(j+b)*3+(k+d)*57+1);py=j+b+hs(j+b,(k+d)*3+(i+a)*57+2);pz=k+d+hs(k+d,(i+a)*3+(j+b)*57+3);r=(X-px)**2+(Y-py)**2+(Z-pz)**2
                if r<f1: f2=f1;f1=r
                elif r<f2: f2=r
    return math.sqrt(f2)-math.sqrt(f1)
@njit(**FM)
def mix(c,r,g,b,t): c[0]+=(r-c[0])*t;c[1]+=(g-c[1])*t;c[2]+=(b-c[2])*t
@njit(**FM)
def gs(x,s): return math.exp(-(x/s)**2)
@njit(**FM)
def shade(k,sub,X,y,z,ox,oy,oz,nx,ny,nz,u,v,d,sd,c):
    """returns height, roughness, specular, micro-occlusion; c = sRGB colour. d = distance to the pattern edge"""
    x=abs(X);n1=fbm(X*3,y*3,z*3,3);n2=fbm(X*11+5,y*11,z*11,3);n3=noise(X*60,y*60,z*60)
    h=0.;ro=.6;sp=.5;ao=1.
    if k==0:
        c[0]=226;c[1]=170;c[2]=134;h=sd;ro=.50;sp=.42
        t=1+.045*n1+.05*n2+.018*n3;c[0]*=t;c[1]*=t*(1+.02*n1);c[2]*=t
        if K.ell(ox,oy,oz,0,-.33,3.47,.185,.125,.095)<.016 and oy>-.462:
            c[0]=120;c[1]=42;c[2]=40;return 0.,.35,.5,1.
        pore=spots(X,y,z,.0078,.62,21);h-=.00042*pore;h+=.0010*n2+.00022*n3+.00016*noise(X*150,y*150,z*150)
        if z>2.9:
            ck=math.exp(-((x-.275)/.115)**2-((z-3.625)/.095)**2)*ss(-.2,-.36,y);no=math.exp(-(X/.15)**2-((z-3.665)/.12)**2)*ss(-.47,-.56,y)
            mix(c,222,112,88,.62*ck*(1+.35*n2));mix(c,218,110,84,.62*no*(1+.25*n2));ro-=.10*no+.04*ck
            f=spots(X,y,z,.030,.42,3)*min(1.,1.5*ck+.45*no);mix(c,178,84,58,.50*f)
            r=math.hypot((x-.168)/1.25,z-3.805);sk=math.exp(-((r-.075)/.035)**2)*ss(-.2,-.33,y);mix(c,206,130,106,.42*sk*(1 if z<3.80 else .85))
            e=K.almond(x,z);mix(c,176,92,76,.55*gs(e-.004,.009)*ss(-.3,-.38,y))
            if x<K.MW+.03 and y<-.36:
                q=z-K.mz(x);w=ss(K.MW+.012,K.MW*.72,x);lp=gs(q-.010,.017) if q>0 else gs(q+.010,.024);mix(c,196,98,84,.72*lp*w)
                h+=.0004*math.sin(X*430+14*noise(X*26,z*40,2.))*lp*w*(.5+.5*noise(X*40,z*40,5.));ro-=.10*lp*w;mix(c,110,44,38,.75*gs(q,.0045)*ss(K.MW+.006,K.MW-.02,x));mix(c,190,112,90,.30*gs(x-K.MW-.012,.02)*gs(z-3.515,.03))
            mix(c,206,142,112,.35*ss(2.86,3.10,z)*ss(3.32,3.16,z)*ss(.1,-.2,y));mix(c,200,120,98,.35*math.exp(-((x-.475)/.06)**2)*ss(-.1,0.,y))
            nst=math.sqrt(((x-.048)/.03)**2+((z-3.582)/.022)**2);mix(c,112,48,38,.8*(1-ss(.5,1.15,nst))*ss(-.48,-.52,y))
            st=ss(3.45,3.30,z)*ss(-.30,-.42,y)*ss(.34,.2,x);sb=spots(X,y,z,.0095,.55,9)*(st*.8+.35*math.exp(-((z-3.565)/.03)**2)*ss(-.46,-.52,y)*ss(.17,.1,x));mix(c,150,118,100,.32*sb)
            mix(c,214,140,112,.25*gs(z-3.12,.08))
        if x>1.3 and z<2.1:
            mix(c,214,142,112,.25)
            for i in range(5):
                J=K.FINGERS[i] if i<4 else K.THUMB[:]
                for j in range(0,4):
                    q=J[j];r=math.sqrt((x-q[0])**2+(y-q[1])**2+(z-q[2])**2)
                    if r<.10:
                        a=J[min(j+1,3)]-J[max(j-1,0)];ln=math.sqrt(a[0]**2+a[1]**2+a[2]**2);s_=((x-q[0])*a[0]+(y-q[1])*a[1]+(z-q[2])*a[2])/ln
                        dr=(nx*(1 if X>0 else -1)*.85+nz*.35) if i<4 else -ny
                        if j==3: mix(c,216,122,98,.40*gs(r,.07))
                        else:
                            w=ss(.15,.6,dr);mix(c,212,118,94,.40*gs(r,.055)*w)
                            if j>0:
                                for o in(-.013,-.003,.008): h-=.0024*gs(s_-o-.004*noise(x*40,y*40,z*40),.0030)*w*ss(.085,.05,r)
                                h-=.0022*gs(s_,.0035)*ss(.1,.6,-dr)*ss(.085,.05,r)
            ro=.60+.05*n2;sp=.36
        ao=1-.18*pore
    elif k==16:
        c[0]=228;c[1]=172;c[2]=146;t=1+.04*n2;c[0]*=t;c[1]*=t;c[2]*=t;ro=.28;sp=.5;h=.0004*math.sin(u*420)
    elif k in(1,2,3,4,5):
        if k==1: p=.0138;rg=.55;am=.0046;c[0]=183;c[1]=165;c[2]=135
        elif k==2: p=.0112;rg=.40;am=.0026;c[0]=214;c[1]=202;c[2]=179
        elif k==3: p=.0115;rg=.38;am=.0030;c[0]=116;c[1]=80;c[2]=54
        elif k==4: p=.0120;rg=.45;am=.0034;c[0]=146;c[1]=127;c[2]=94
        else:
            p=.0125;rg=.5;am=.0036
            if sub==0: c[0]=124;c[1]=110;c[2]=80
            elif sub==1: c[0]=134;c[1]=84;c[2]=62
            elif sub==2: c[0]=146;c[1]=114;c[2]=86
            elif sub==3: c[0]=138;c[1]=106;c[2]=80
            else: c[0]=128;c[1]=100;c[2]=70
        wh,wt,gap=weave(u,v,p,rg,k==3);h=am*(wh-.6)+sd;ro=.85+.11*gap+.06*n2-.07*(wh-.6);sp=.25
        t=1+(.075 if k<3 else .06 if k==3 else .10)*wt+.06*(wh-.7)+.05*n1+.035*n2;hue=.016*noise(math.floor(u/p)*.37,2.,1.)
        c[0]*=t*(1+hue);c[1]*=t;c[2]*=t*(1-hue)
        g=.42 if k!=2 else .28;c[0]*=1-g*gap;c[1]*=1-g*1.06*gap;c[2]*=1-g*1.12*gap;ao=1-.5*gap
        # sewn seam along the pattern edge: rolled edge, crease, tiny puckers
        if k<4:
            h-=.0065*math.exp(-d/.0055);h+=.0030*gs(d-.016,.010)*(1+.7*math.sin(v*95+3*n1));q=math.exp(-d/.006);c[0]*=1-.38*q;c[1]*=1-.40*q;c[2]*=1-.42*q
        if k==1:
            hr=z-K.zrope(y);th=math.atan2(y,X)
            # fine creases gathered by the belt, elbows and armpits
            w1=math.exp(-abs(hr)/.10);r1=1-abs(noise(th*9+n1,hr*2.6,1.));r2=1-abs(noise(th*21+n1,hr*4.,8.))
            if x<.98: h+=w1*(.012*(r1**3-.4)+.006*(r2**3-.4))
            if x>.80 and z>1.7:
                t_=(x-.58)*.60+(2.85-z)*.80;inn=ss(.12,-.22,(x-1.08)*.80+(z-2.36)*.60);q=t_+.20*(y-.17)+.05*n1
                h+=(.0045+.012*inn)*((1-abs(noise(q*13,y*2.2,X*1.1)))**3-.4)*ss(.16,.35,t_)*ss(.96,.84,t_)
            h+=.0055*((1-abs(noise((z*.8+x*.75)*8,(z-x)*1.6,y*2)))**3-.4)*math.exp(-((x-.74)**2+(z-2.36)**2)/.075)*(z>1.95)
            h+=.0050*fbm(X*5,y*5,z*4,3)
            # wear: dirty hem and cuffs, faded belly, a few stains
            cu=-((x-1.437)*.56-(z-1.91)*.83) if x>.95 and z<2.6 else 9.
            zh=z-(1.2+.16*y) if x<1.0 else 9.;dm=max(1-ss(0.,.30,zh+.12*n1),.85*(1-ss(0.,.13,cu+.04*n1)));mix(c,112,88,60,.42*dm*(.65+.6*n2+.3))
            fr=max(1-ss(.0,.022,zh+.012*noise(X*60,y*60,3.)),0.);mix(c,206,188,152,.45*fr)
            wx=.35*n1+.10*n2;stn=ss(.10,.46,fbm(X*1.9+3+wx,y*1.9-wx,z*2.1+1.3+.8*wx,5));mix(c,138,112,78,.26*stn);mix(c,206,188,154,.22*ss(.05,.4,n1)*ss(-.3,-.6,y)*ss(1.9,2.3,z))
            mix(c,120,92,62,.35*w1*.5)
            nk=K.neck(x,y)-z
            if x<.8: mix(c,140,112,78,.30*(1-ss(.0,.07,nk)))
        elif k==2:
            h+=.0040*fbm(X*7,y*7,z*7,3)+.0045*((1-abs(noise(X*5,(z*.8+y)*9,(z-y)*3)))**3-.4)*ss(4.1,3.7,z);mix(c,176,154,120,.30*ss(.05,.35,n1)+.32*ss(3.62,3.45,z))
            yo=0.
        elif k==3:
            th=math.atan2(y-.09,x-.41);h+=.008*((1-abs(noise(th*5+n1,z*3.,X)))**3-.4)*math.exp(-abs(z-.53)/.10)+.0085*((1-abs(noise(th*1.4,z*9+.8*math.cos(th),X*.5+4)))**3-.4)*ss(1.15,.75,z)+.0040*n2
            mix(c,66,46,33,.55*(1-ss(.48,.80,z+.10*n1)));mix(c,150,112,80,.25*gs(x-.45,.2)*gs(z-.83,.16)*ss(0.,-.2,y));mix(c,74,52,36,.35*ss(.12,.36,fbm(X*2.6+8,y*2.6,z*2.6,4)))
        elif k==4: h+=.004*((1-abs(noise(math.atan2(y-.12,x-.41)*2,z*24,X)))**3-.4);mix(c,90,72,50,.45*ss(.46,.36,z))
        else:
            q=math.exp(-d/.010);mix(c,70,52,36,.45*q);h-=.004*q;mix(c,86,66,46,.30*ss(.05,.35,n2))
    elif k in(6,7,8,9):
        gr=crack(X,y,z,.013 if k!=9 else .016);gv=(1-ss(.0,.20,gr))*(.22 if k==9 else 1.);fine=1-ss(0.,.25,crack(X,y,z,.0055))
        if k==9: c[0]=142;c[1]=110;c[2]=75
        elif k==7: c[0]=70;c[1]=45;c[2]=31
        elif k==8: c[0]=112;c[1]=74;c[2]=47
        else: c[0]=103;c[1]=66;c[2]=46
        t=1+.16*n1+.12*n2;c[0]*=t;c[1]*=t;c[2]*=t*.98;h=sd-.0016*gv-.0007*fine+.0016*n2;ro=.50+.12*n2+.10*gv;sp=.45;ao=1-.35*gv
        c[0]*=1-.16*gv;c[1]*=1-.18*gv;c[2]*=1-.20*gv
        if k==6:
            su,sv=K.shoelocal(X,y);sc=ss(.02,.30,fbm(X*9,y*9,z*9,4))*ss(.42,.62,sv)*ss(.05,.1,z);mix(c,146,106,76,.45*sc);ro+=.20*sc
            mix(c,60,36,24,.50*ss(.13,.05,z)+.40*ss(.33,.40,z));cr=(1-abs(noise(su*3,(sv-.25*z)*17+n1,2.)))**8*gs(sv-.27,.13)*ss(.12,.2,z);h-=.0060*cr;mix(c,64,38,25,.55*cr)
            sl=0.;q=z-.085                               # welt stitching just above the sole
            a=math.atan2(sv-.2,su)*30;sl=gs(q,.0055)*ss(.15,.45,math.sin(a*1.6));h+=.0045*sl-.0025*gs(q,.012);mix(c,150,114,80,.60*sl)
            q=math.exp(-d/.006)*ss(-.02,-.08,sv);h-=.005*q;mix(c,56,34,23,.50*q)
        elif k==7: h+=.0016*math.sin(z*620+2*n2)*(abs(nz)<.5);ro=.75;mix(c,120,96,72,.35*ss(0.,.3,n2)*ss(.045,.0,z))
        elif k==9: mix(c,92,64,38,.40*ss(1.52,1.66,z)+.30*ss(1.33,1.24,z));mix(c,186,146,98,.30*ss(.0,.4,n1));ro+=.12;h+=.003*n1
    elif k in(10,11):
        if k==10: c[0]=154;c[1]=124;c[2]=89
        else: c[0]=98;c[1]=70;c[2]=45
        f=noise(u*330+3*noise(u*30,v*14,2.),v*26,1.);f2=noise(u*820,v*60,4.);h=.0022*f+.0012*f2;t=1+.20*f+.12*f2+.12*n1;c[0]*=t;c[1]*=t;c[2]*=t*.98;ro=.86;sp=.25;ao=1-.35*ss(.0,-.5,f);mix(c,92,68,42,.35*ss(.0,.4,n2))
    elif k==12:
        f=noise(u*150+1.5*noise(u*12,v*7,2.),v*5,1.);f2=noise(u*420,v*14,3.);h=.0034*f+.0016*f2;c[0]=101;c[1]=66;c[2]=43;t=1+.26*f+.16*f2+.10*n1;c[0]*=t;c[1]*=t*.99;c[2]*=t*.97;ro=.44+.08*f2;sp=.5;ao=1-.45*ss(.05,-.45,f)
    elif k==13:
        dx=x-K.EYE[0];dz=z-K.EYE[2];rr=math.hypot(dx,dz);a=math.atan2(rr,-(y-K.EYE[1]));b=math.atan2(dz,dx);ro=.30;sp=.12
        if a>.535:
            c[0]=236;c[1]=229;c[2]=220;mix(c,214,150,132,.50*ss(.75,1.25,a)+.20*ss(.0,-.09,dx)*ss(.55,.95,a));vn=(1-abs(noise(b*5+noise(a*6,b*3,1.),a*3.,X)))**14;mix(c,196,84,70,.45*vn*ss(.72,1.0,a));mix(c,150,132,122,.45*gs(a-.535,.03))
        elif a>.262:
            t=(a-.262)/(.273);fb=noise(b*16,t*2.2,3.)*.6+noise(b*44,t*3.,5.)*.4;c[0]=126;c[1]=80;c[2]=40;mix(c,186,130,66,ss(-.1,.6,fb)*(1-.5*t));mix(c,74,42,22,ss(.05,-.5,fb)*.7);mix(c,200,142,72,.35*gs(t-.30,.18));mix(c,34,20,14,ss(.76,.98,t)*.9+.75*ss(.10,.0,t));h=.0016*fb
        else: c[0]=9;c[1]=8;c[2]=9;ro=.45;sp=.0
    elif k==14: c[0]=232;c[1]=220;c[2]=196;t=1+.04*n2;c[0]*=t;c[1]*=t;c[2]*=t;ro=.22;h=.0006*n2
    elif k==15: c[0]=186;c[1]=88;c[2]=82;t=1+.10*n2;c[0]*=t;c[1]*=t;c[2]*=t;ro=.32;h=.0012*n3
    else: c[0]=c[1]=c[2]=255;ro=.02
    return h,min(max(ro,.05),1.),sp,ao
@njit(cache=True)
def raster(T,R,UV,tri,wu,wv):
    """triangle id + barycentrics per texel centre"""
    for t in range(len(UV)):
        a,b,c=UV[t,0]*R,UV[t,1]*R,UV[t,2]*R;det=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(det)<1e-9: continue
        x0=max(int(min(a[0],b[0],c[0])-.5),0);x1=min(int(max(a[0],b[0],c[0])+.5)+1,R);y0=max(int(min(a[1],b[1],c[1])-.5),0);y1=min(int(max(a[1],b[1],c[1])+.5)+1,R)
        for y in range(y0,y1):
            for x in range(x0,x1):
                px=x+.5-a[0];py=y+.5-a[1];u=(px*(c[1]-a[1])-(c[0]-a[0])*py)/det;v=((b[0]-a[0])*py-px*(b[1]-a[1]))/det
                if u>=-.002 and v>=-.002 and u+v<=1.002: tri[y,x]=t+T;wu[y,x]=u;wv[y,x]=v
@njit(parallel=True,cache=True)
def run(R,tri,wu,wv,P,Q,N,kind,sub,sid,off,ku,D,ow,oh,oc,orr,os,oa,op):
    for y in prange(R):
        c=np.zeros(3)
        for x in range(R):
            t=tri[y,x]
            if t<0: continue
            a=wu[y,x];b=wv[y,x];g=1-a-b
            p=P[t,0]*g+P[t,1]*a+P[t,2]*b;q=Q[t,0]*g+Q[t,1]*a+Q[t,2]*b;n=N[t,0]*g+N[t,1]*a+N[t,2]*b;n=n/(math.sqrt(n[0]**2+n[1]**2+n[2]**2)+1e-12)
            sd=0.;
            if sid[t]>=0:
                f=K.f(sid[t],q[0],q[1],q[2]);sd=.012*math.tanh(-f/.012)*(1-ss(.028,.060,abs(f)))*(.4 if kind[t]==2 else 1.)
            u=(x+.5)/R*ku;v=(y+.5)/R*ku
            h,ro,sp,ao=shade(kind[t],sub[t],p[0],p[1],p[2],q[0],q[1],q[2],n[0],n[1],n[2],u,v,D[y,x]/R*ku,sd,c)
            oh[y,x]=h;orr[y,x]=ro;os[y,x]=sp;oa[y,x]=ao
            for i in range(3): oc[y,x,i]=min(max(c[i],0.),255.)
@njit(parallel=True,cache=True)
def normals(R,tri,H,TU,TV,N,wu,wv,out):
    """slope of the height field in each texel's own tangent frame"""
    for y in prange(1,R-1):
        for x in range(1,R-1):
            t=tri[y,x]
            if t<0: continue
            hu=(H[y,x+1]-H[y,x-1])*.5*R;hv=(H[y+1,x]-H[y-1,x])*.5*R
            n=N[t,0]*(1-wu[y,x]-wv[y,x])+N[t,1]*wu[y,x]+N[t,2]*wv[y,x];n=n/(math.sqrt((n*n).sum())+1e-12)
            pu=TU[t]-n*(TU[t]*n).sum();pv=TV[t]-n*(TV[t]*n).sum();lu=math.sqrt((pu*pu).sum())+1e-9;tt=pu/lu
            bb=np.array([n[1]*tt[2]-n[2]*tt[1],n[2]*tt[0]-n[0]*tt[2],n[0]*tt[1]-n[1]*tt[0]]);s=1. if (bb*pv).sum()>0 else -1.;bb=bb*s
            a=(pv*tt).sum();b=(pv*bb).sum();ht=hu/lu;hb=(hv-ht*a)/max(b,.15*lu)
            ht=1.7*math.tanh(ht/1.7);hb=1.7*math.tanh(hb/1.7);l=math.sqrt(ht*ht+hb*hb+1);out[y,x,0]=-ht/l;out[y,x,1]=-hb/l;out[y,x,2]=1/l
def gather(S):
    import bpy
    from uv import setof
    bpy.ops.wm.open_mainfile(filepath='/tmp/claude-0/s/709537688914/scratchpad/p/uv.blend');A=[]
    for o in sorted([o for o in bpy.context.scene.objects if o.type=='MESH' and setof(o.name)==S],key=lambda o:o.name):
        k=next(v for n,v in KIND if o.name.startswith(n))
        for m in list(o.modifiers):
            if m.type=='SOLIDIFY': o.modifiers.remove(m)
            else: m.levels=2 if k in(0,2,6,7,13) else 1
        def ev():
            bpy.context.view_layer.update();e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();me.calc_loop_triangles();n=len(me.loop_triangles)
            v=np.empty(n*3,int);me.loop_triangles.foreach_get('vertices',v);l=np.empty(n*3,int);me.loop_triangles.foreach_get('loops',l);co=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',co);no=np.empty(len(me.vertices)*3);me.vertices.foreach_get('normal',no);uv=np.empty(len(me.loops)*2,'f4');me.uv_layers[0].uv.foreach_get('vector',uv)
            r=co.reshape(-1,3)[v].reshape(-1,3,3),no.reshape(-1,3)[v].reshape(-1,3,3),uv.reshape(-1,2)[l].reshape(-1,3,2).astype(float);e.to_mesh_clear();return r
        P,N,U=ev();Q=P
        if k==0: o.data.shape_keys.key_blocks['Mouth_Open'].value=1;Q=ev()[0]
        A.append((P,Q,N,U,np.full(len(P),k),np.full(len(P),PATCH.get(o.name,0)),np.full(len(P),SDF.get(k,-1))))
    return [np.concatenate([a[i] for a in A]) for i in range(7)]
def main(S,R):
    from scipy.ndimage import distance_transform_edt as edt, zoom, gaussian_filter
    from PIL import Image
    t0=time.time();P,Q,N,U,kind,sub,sid=gather(S)
    e1=P[:,1]-P[:,0];e2=P[:,2]-P[:,0];d1=U[:,1]-U[:,0];d2=U[:,2]-U[:,0];det=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1];det=np.where(abs(det)<1e-14,1e-14,det)[:,None]
    TU=(e1*d2[:,1:]-e2*d1[:,1:])/det;TV=(e2*d1[:,:1]-e1*d2[:,:1])/det
    ar=np.linalg.norm(np.cross(e1,e2),axis=1)/2;loc=np.sqrt(ar/(abs(det[:,0])/2));m=np.isin(kind,(1,2,3,4,5,6,9,10,12)) if S!='Skin' else kind==0;ku=float(np.median(loc[m]));
    tri=np.full((R,R),-1,np.int32);wu=np.zeros((R,R),np.float32);wv=wu.copy();raster(0,R,U,tri,wu,wv)
    mask=tri>=0;D=edt(mask).astype('f4');H=np.zeros((R,R),np.float32);C=np.zeros((R,R,3),np.float32);Ro=H.copy();Sp=H.copy();Ao=np.ones((R,R),np.float32)
    run(R,tri,wu,wv,P,Q,N,kind,sub,sid,0,ku,D,None,H,C,Ro,Sp,Ao,None)
    idx=edt(~mask,return_distances=False,return_indices=True);fill=lambda a:a[idx[0],idx[1]]
    H=fill(H);nm=np.zeros((R,R,3),np.float32);nm[...,2]=1;normals(R,tri,H,TU,TV,N,wu,wv,nm);nm=fill(nm)
    ao=np.load(f'tex/ao_{S}.npy')[::-1].astype('f4');am=ao.shape[0];msk=zoom(mask.astype('f4'),am/R,order=1)>.99;w=gaussian_filter(msk.astype('f4'),1.3)+1e-6;ao=gaussian_filter(np.where(msk,ao,0).astype('f4'),1.3)/w;ii=edt(~msk,return_distances=False,return_indices=True);ao=ao[ii[0],ii[1]]
    ao=np.clip(zoom(ao,R/am,order=1),0,1)
    AO=fill(np.clip(ao*Ao,0,1));C=fill(C)*(.72+.28*np.clip(ao*1.15,0,1))[...,None]
    pk=float(np.percentile(abs(H[mask]),99.95));o=lambda a:np.clip(a+.5,0,255).astype('u1')[::-1]
    sv=lambda a,n:Image.fromarray(o(a)).save(f'tex/{S}_{n}.png',compress_level=1)
    sv(C,'diffuse');sv((nm*.5+.5)*255,'normal');sv(AO*255,'occlusion');sv(fill(Sp)*fill(.55+.45*Ao)*255,'specular');sv(fill(Ro)*255,'roughness')
    Image.fromarray((np.clip(H/pk*.5+.5,0,1)*65535).astype('u2')[::-1]).save(f'tex/{S}_displacement.png',compress_level=1)
    face=(P[:,0,2]>3.3)&(P[:,0,1]<-.4) if S=='Skin' else np.ones(len(P),bool)
    info=dict(set=S,res=R,texels_per_unit=round(R/ku),face_or_all_texels_per_unit=round(float(R/np.median(loc[face]))),displacement_scale=pk,coverage=round(float(mask.mean()),3));json.dump(info,open(f'tex/{S}.json','w'));print(info,round(time.time()-t0,1),'s',flush=True)
if __name__=='__main__': main(sys.argv[1],int(sys.argv[2]))
