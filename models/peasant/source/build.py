import sys;sys.path.insert(0,'src')
from clay import *
import bmesh, peasant as K
GREY=dict(skin=(.30,.288,.278),cloth=(.20,.196,.19),cap=(.36,.355,.345),trouser=(.17,.165,.16),leather=(.10,.097,.093),rope=(.24,.23,.22),hair=(.075,.072,.07),eye=(.85,.85,.85),iris=(.10,.09,.08),pupil=(.004,.004,.004),teeth=(.75,.74,.72),gum=(.35,.33,.32),stitch=(.17,.165,.155),patch=(.22,.215,.205),nail=(.37,.355,.35))
ROUGH=dict(eye=.15,iris=.2,pupil=.1,leather=.45,skin=.5,nail=.35,teeth=.25)
def mats():
    M={}
    for n,c in GREY.items():
        m=bpy.data.materials.new('Grey_'+n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=ROUGH.get(n,.62);m.diffuse_color=(*c,1);M[n]=m
    m=bpy.data.materials.new('Cornea');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Transmission Weight'].default_value=1;b.inputs['Roughness'].default_value=.02;b.inputs['IOR'].default_value=1.18;b.inputs['Specular IOR Level'].default_value=1.;m.diffuse_color=(1,1,1,.1);M['cornea']=m
    return M
def close(V):
    V=V.copy();x,y,z=V.T;q=np.clip(1-(x/(K.MW+.012))**2,0,None);g=.0335*np.sqrt(q);h=z-(3.482+.030*(x/K.MW)**2)
    S=lambda a,b,t:(lambda u:u*u*(3-2*u))(np.clip((t-a)/(b-a),0,1))
    w=S(-.36,-.43,y)*(1-S(.0,.11,abs(h)-g));V[:,2]-=np.sign(h)*(np.minimum(g,abs(h))+.0022*np.clip(g/.02,0,1)*(abs(h)>.004))*w*(q>0);return V
def tuck(V,cover,it=8):
    """pull hidden vertices inside the garment that covers them"""
    import acc;V=np.array(V,float)
    for _ in range(it):
        for sid,cf,gap in cover:
            m=V*[1,1,1];k=(cf(V)>-.05) if cf else np.ones(len(V),bool);idx=np.flatnonzero(k)
            d=acc.F(sid,V[idx])+gap;b=(d>0)&(d<.25);i=idx[b]
            if len(i): V[i]-=.8*d[b][:,None]*acc.grad([sid],V[i])
    return V
def ankles(V):
    """keep the shins inside the socks"""
    V=V.copy();x,y,z=V.T;m=(z>.16)&(z<.66)&(y>-.12);cx=np.sign(x)*.412;r=np.hypot((x-cx)/.172,(y-.125)/.200);f=np.where(m&(r>.80),.80/np.maximum(r,1e-6),1);w=np.clip((z-.16)/.08,0,1)*np.clip((.66-z)/.06,0,1);f=1+(f-1)*w
    V[:,0]=cx+(x-cx)*f;V[:,1]=.125+(y-.125)*f;return V
def shoe_clip(p): return np.minimum(.36-p[:,2],p[:,2]+1)
COVER=[(1,K.clip_tunic,.045),(3,K.clip_trouser,.042),(4,shoe_clip,.045),(2,K.clip_cap,.040)]
def scene():
    clear();M=mats();root=bpy.data.collections.new('Peasant');bpy.context.scene.collection.children.link(root);C={}
    for n in('Body','Face','Hair','Hands','Clothing','Accessories'): C[n]=bpy.data.collections.new(n);root.children.link(C[n])
    def put(name,V,F,col,mat,sub=1,solid=0,par=None,midx=None):
        F=[tuple(int(i) for i in f if i>=0) for f in F];me=bpy.data.meshes.new(name);me.from_pydata(np.asarray(V,float).tolist(),[],F);bm=bmesh.new();bm.from_mesh(me)
        if midx is None: bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        bm.to_mesh(me);bm.free();me.polygons.foreach_set('use_smooth',[True]*len(F));o=bpy.data.objects.new(name,me);C[col].objects.link(o)
        for m in ([mat] if isinstance(mat,str) else mat): me.materials.append(M[m])
        if midx is not None: me.polygons.foreach_set('material_index',list(map(int,midx)))
        if solid: s=o.modifiers.new('Thickness','SOLIDIFY');s.thickness=solid;s.offset=-1;s.use_even_offset=False
        if sub: s=o.modifiers.new('Subdivision','SUBSURF');s.levels=1;s.render_levels=sub
        if par: o.parent=OB[par]
        OB[name]=o;return o
    global OB;OB={}
    q=lambda n:(lambda d:(d['V'],d['F']))(np.load(f'p/{n}_q.npz'))
    V,F=q('body');V=tuck(V,COVER);V=ankles(V);b=put('Body',close(V),F,'Body','skin',2);b.shape_key_add(name='Basis');k=b.shape_key_add(name='Mouth_Open');k.value=0;k.data.foreach_set('co',V.astype('f4').ravel())
    put('Tunic',*q('tunic'),'Clothing','cloth',1,.022);put('Cap',*q('cap'),'Clothing','cap',2,.020);TV,TF=q('trousers');put('Trousers',tuck(TV,[(1,K.clip_tunic,.05)]),TF,'Clothing','trouser',1,.018)
    m=np.array([-1,1,1])
    V,F=q('shoes');put('Shoe_L',V,F,'Clothing','leather',2,.022);put('Shoe_R',V*m,F[:,::-1],'Clothing','leather',2,.022)
    V,F=q('soles');put('Sole_L',V,F,'Clothing','leather',2,par='Shoe_L');put('Sole_R',V*m,F[:,::-1],'Clothing','leather',2,par='Shoe_R')
    A={}
    for k,v in np.load('p/acc.npz').items(): n,t=k.split('|');A.setdefault(n,{})[t]=v
    R=[('Eye','Face',['eye','iris','pupil'],'Body'),('Cornea','Face','cornea','Eye'),('Teeth','Face','teeth','Body'),('Gum','Face','gum','Body'),('Tongue','Face','gum','Body'),('Brow','Hair','hair','Body'),('Hair','Hair','hair','Body'),('Nail','Hands','nail','Body'),('Rope','Accessories','rope','Tunic'),('Pouch_Cord','Accessories','rope','Pouch'),('Pouch','Accessories','leather','Tunic'),('Cap_','Clothing','cap','Cap'),('Tunic_Lacing','Clothing','rope','Tunic'),('Tunic_St','Clothing','stitch','Tunic'),('PatchStitch','Clothing','stitch',None),('Patch','Clothing','patch',None),('Sock','Clothing','cloth','Body'),('Shoe_Lace','Clothing','rope',None)]
    for n in sorted(A,key=lambda n:(n!='Pouch',not n.startswith('Eye'),n)):
        r=next(r for r in R if n.startswith(r[0]));par=r[3]
        if n.startswith('Cornea'): par='Eye_'+n[-1]
        if n.startswith('Shoe_Lace'): par='Shoe_'+n[-1]
        if n.startswith('Patch'): par='Tunic' if 'Elbow' in n else 'Trousers'
        heavy=n.startswith(('Rope','Pouch_','Tunic_L','Hair','Brow','PatchS','Tunic_S'))
        put(n,A[n]['V'],A[n]['Q'],r[1],r[2],1,.0 if not n.startswith('Sock') else .012,par,A[n].get('M'))
        if heavy: OB[n].modifiers['Subdivision'].levels=0
    for n in('Sock_L','Sock_R'):
        me=OB[n].data;v=np.array([a.co for a in me.vertices]);me.vertices.foreach_set('co',tuck(v,[(3,K.clip_trouser,.045),(4,shoe_clip,.034)]).astype('f4').ravel())
    return OB
def light():
    area((-5,-7,7),(0,0,2.3),2.2,720);area((7,-4,3),(0,0,2),4,200);area((2.5,6,6),(0,0,2.8),1.5,520)
    bpy.context.scene.view_settings.view_transform='AgX' if 'AgX' in [e.identifier for e in bpy.context.scene.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
views={'f':((0,-16,2.2),(0,0,2.2),118,(760,920)),'b':((0,16,2.2),(0,0,2.2),118,(760,920)),'l':((16,0,2.2),(0,0,2.2),118,(560,920)),'r':((-16,0,2.2),(0,0,2.2),118,(560,920)),'q':((-6.5,-13,3.4),(0,0,2.15),118,(760,920)),
 'h':((0,-7,3.72),(0,0,3.62),150,(800,800)),'hq':((-3.6,-6,4.1),(0,-.1,3.62),150,(800,800)),'hand':((3.8,-4.5,2.2),(1.58,0,1.68),190,(600,600)),'belt':((1.3,-7,2.0),(.22,0,1.5),130,(900,600)),'feet':((-2,-7,1.6),(0,0,.45),120,(900,600)),'t':((0,0,20),(0,0,2),125,(900,600)),'arm':((5,6,3.4),(.9,.2,2.4),110,(700,700))}
if __name__=='__main__':
    ks=sys.argv[1].split(',');spp=int(sys.argv[2]);O=scene();setup(700,860,spp,.30);light();s=bpy.context.scene
    print('objects',len(O),'base faces',sum(len(o.data.polygons) for o in O.values()))
    for k in ks:
        l,t,f,r=views[k];s.render.resolution_x,s.render.resolution_y=r;cam(l,t,f)
        if k=='t': bpy.context.scene.camera.rotation_euler=(0,0,0)
        shot(f'out/b_{k}.png')
    from PIL import Image
    I=[Image.open(f'out/b_{k}.png').convert('RGB') for k in ks];W=Image.new('RGB',(sum(i.width for i in I),max(i.height for i in I)));x=0
    for i in I: W.paste(i,(x,0));x+=i.width
    W.save(f'out/b{sys.argv[3]}.png')
