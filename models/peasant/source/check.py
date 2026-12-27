"""1) silhouette overlap with the reference sheet  2) skin poking through clothes"""
import sys;sys.path.insert(0,'src')
from build import *
from PIL import Image
from mathutils.bvhtree import BVHTree
O=scene();s=bpy.context.scene
# poke-through: from each covered skin vertex, distance outside of garment
import acc
me=O['Body'].data;V=np.array([v.co for v in me.vertices])
for nm,i,cf in(('tunic',1,K.clip_tunic),('trousers',3,K.clip_trouser),('shoes',4,shoe_clip),('cap',2,K.clip_cap)):
    k=cf(V)>.03;d=acc.F(i,V[k]);b=(d>-.022)&(d<.25);print('skin under',nm,int(k.sum()),'verts, poking through:',int(b.sum()))
s.render.engine='CYCLES';s.cycles.samples=1;s.render.film_transparent=True;s.render.resolution_x=400;s.render.resolution_y=500
R=np.asarray(Image.open('ref/peasant_turnaround.png').convert('RGB').resize((2000,500),Image.LANCZOS)).astype(float);bg=np.median(R[:30].reshape(-1,3),0);M=np.abs(R-bg).sum(2)>36
from scipy.ndimage import binary_closing,binary_fill_holes
out=[]
for n,loc,cx,fl in(('front',(0,-20,0),199.7,1),('back',(0,20,0),599.5,1),('left',(20,0,0),1005,1),('right',(-20,0,0),1397,1)):
    c=cam((loc[0],loc[1],2.26),(0,0,2.26),50);c.data.type='ORTHO';c.data.ortho_scale=5.
    shot('out/s.png');a=np.asarray(Image.open('out/s.png'))[...,3]>128
    x0=int(round(cx-200));r=np.zeros((500,400),bool);src=M[:,x0:x0+400] if x0>=0 else np.pad(M,((0,0),(-x0,0)))[:,:400];r[:,:src.shape[1]]=binary_fill_holes(binary_closing(src,iterations=2))
    best=max((( (np.roll(a,(dy,dx),(0,1))&r).sum()/(np.roll(a,(dy,dx),(0,1))|r).sum(),dx,dy) for dx in range(-8,9) for dy in range(-4,5)))
    a=np.roll(a,(best[2],best[1]),(0,1));print(n,'silhouette overlap (IoU) %.3f shift %s'%(best[0],best[1:]));im=np.full((500,400,3),255,np.uint8);im[a&r]=(150,150,150);im[a&~r]=(230,60,60);im[r&~a]=(50,90,230);out.append(im)
Image.fromarray(np.concatenate(out,1)).save('out/sil.png')
