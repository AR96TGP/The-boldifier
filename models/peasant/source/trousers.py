"""Animation-friendly trousers: edge loops down each leg, joined along a crotch seam."""
import sys;sys.path.insert(0,'src')
import numpy as np, math, acc
NO,NI,LEG,TOP=44,16,26,16         # columns outside / inside the leg, rings below / above the crotch
zc=1.045
def build():
    V=[];n=NO+NI
    def leg(z,j,f):
        t=j/NO if j<=NO else (j-NO)/NI
        a0=math.radians(-135);a=a0+t*math.radians(270) if j<=NO else math.radians(135)+t*math.radians(90)
        c=np.array([.41+.30*math.cos(a),.09+.31*math.sin(a),z])
        # crotch ring
        if j<=NO: b=-math.pi/2+t*math.pi;q=np.array([.76*math.cos(b),.02+.55*math.sin(b),zc+.03])
        else: q=np.array([0,.02+.55*math.cos(t*math.pi),zc+.03-.03*math.sin(t*math.pi)])
        g=f**2.2;return c*(1-g)+q*g
    for i in range(LEG+1):
        f=i/LEG;z=.488+(zc-.488)*f
        V+=[leg(z,j,f) for j in range(n)]
    Q=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(LEG) for j in range(n)]
    prev=[LEG*n+j for j in range(NO+1)]
    for i in range(1,TOP+1):
        z=zc+.03+(1.66-zc-.03)*i/TOP;cur=[]
        for j in range(NO+1):
            b=-math.pi/2+j/NO*math.pi;cur.append(len(V));V.append(np.array([.80*math.cos(b)*(abs(math.cos(b))>1e-9),.62*math.sin(b),z]))
        Q+=[(prev[j],prev[j+1],cur[j+1],cur[j]) for j in range(NO)];prev=cur
    V=np.array(V);V[np.abs(V[:,0])<1e-6,0]=0
    m=len(V);on=V[:,0]==0;idx=np.arange(m)+m;idx[on]=np.flatnonzero(on);W=np.concatenate([V,V*[-1,1,1]]);F=np.array(Q+[tuple(idx[k] for k in q[::-1]) for q in Q])
    u,inv=np.unique(F,return_inverse=True);return W[u],inv.reshape(F.shape)
V,F=build();N=len(V);I=np.r_[F.ravel(),np.roll(F,-1,1).ravel()];J=np.r_[np.roll(F,-1,1).ravel(),F.ravel()]
e=np.sort(np.stack([F.ravel(),np.roll(F,-1,1).ravel()],1),1);eu,c=np.unique(e,axis=0,return_counts=True);assert c.max()==2;B=np.unique(eu[c==1])
bot=B[V[B,2]<1];top=B[V[B,2]>1];zz=np.zeros(N);zz[bot]=.4885;zz[top]=1.66;isb=np.zeros(N,bool);isb[B]=True
deg=np.bincount(I,minlength=N);be=eu[c==1];bI=np.r_[be[:,0],be[:,1]];bJ=np.r_[be[:,1],be[:,0]]
def snap(V,k):
    for _ in range(k): V=V-.7*np.clip(acc.F(3,V),-.08,.08)[:,None]*acc.grad([3],V);V[isb,2]=zz[isb]
    return V
V=snap(V,10)
for it in range(70):
    A=np.stack([np.bincount(I,V[J,k],N) for k in range(3)],1)/deg[:,None]
    Ab=np.stack([np.bincount(bI,V[bJ,k],N) for k in range(3)],1)/np.maximum(np.bincount(bI,minlength=N),1)[:,None];A[isb]=Ab[isb]
    d=A-V;G=acc.grad([3],V);V=snap(V+.5*(d-(d*G).sum(1)[:,None]*G),1)
V=snap(V,6);n=np.cross(V[F[:,2]]-V[F[:,0]],V[F[:,3]]-V[F[:,1]]);a=np.linalg.norm(n,axis=1)/2;g=acc.grad([3],V[F].mean(1))
al=(n*g).sum(1)/(2*a);print('trousers',len(F),'quads; faces against surface',int((np.sign(np.median(al))*al<.5).sum()),'tiny',int((a<np.median(a)*.12).sum()),'off sculpt %.4f'%abs(acc.F(3,V)[~isb]).max())
np.savez('p/trousers_q.npz',V=V,F=F if np.median(al)>0 else F[:,::-1])
