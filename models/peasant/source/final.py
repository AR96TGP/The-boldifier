import sys;sys.path.insert(0,'src')
from build import *
from PIL import Image,ImageDraw,ImageFont
from mathutils import Matrix
D='/home/user/The-boldifier/models/peasant/';job=sys.argv[1];O=scene();s=bpy.context.scene
def font(z): return ImageFont.load_default(z)
if job=='files':
    S=.35
    for o in O.values():
        if o.data.shape_keys: o.data.transform(Matrix.Scale(S,4),shape_keys=True)
        else: o.data.transform(Matrix.Scale(S,4))
        for m in o.modifiers:
            if m.type=='SOLIDIFY': m.thickness*=S
    s.unit_settings.system='METRIC'
    area((-1.8,-2.5,2.5),(0,0,.8),.8,90);area((2.5,-1.4,1),(0,0,.7),1.4,25);area((.9,2.1,2.1),(0,0,1),.5,60);cam((-1.9,-4.6,1.25),(0,0,.77),70)
    W=bpy.data.worlds.new('World');s.world=W
    bpy.ops.wm.save_as_mainfile(filepath=D+'peasant_grey.blend',compress=True)
    bpy.ops.export_scene.gltf(filepath=D+'peasant_grey.glb',export_apply=False,export_cameras=False,export_lights=False)
    z=[v.co.z for o in O.values() for v in o.data.vertices];print('height m %.2f'%(max(z)-min(z)),'objects',len(O),'quads+tris',sum(len(o.data.polygons) for o in O.values()),'quads',sum(len(p.vertices)==4 for o in O.values() for p in o.data.polygons));sys.exit()
light()
if job=='turn':
    setup(1000,1250,32,.3);I=[]
    ls=[o for o in s.collection.objects if o.type=='LIGHT'];piv=bpy.data.objects.new('p',None);s.collection.objects.link(piv)
    for l in ls: l.parent=piv
    for n,loc,r in(('FRONT',(0,-20,2.2),0),('BACK',(0,20,2.2),math.pi),('LEFT',(20,0,2.2),math.pi/2),('RIGHT',(-20,0,2.2),-math.pi/2),('TOP',(0,0,25),0)):
        piv.rotation_euler=(0,0,r);c=cam(loc,(0,0,2.2),50);c.data.type='ORTHO';c.data.ortho_scale=5.
        if n=='TOP': c.rotation_euler=(0,0,0)
        if n=='TOP': c.location=(0,.05,25)
        shot('out/t.png');i=Image.open('out/t.png').convert('RGB');d=ImageDraw.Draw(i);d.text((500,1205),n,fill=(235,235,235),font=font(30),anchor='mm');I.append(i)
    W=Image.new('RGB',(5000,1250));[W.paste(i,(1000*k,0)) for k,i in enumerate(I)];W.save(D+'renders/turnaround.png')
if job=='wire':
    setup(1200,1500,24,.45);b=bpy.data.materials.new('blk');b.use_nodes=True;b.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.005,.005,.005,1)
    for n,o in list(O.items()):
        for m in list(o.modifiers): o.modifiers.remove(m)
        if o.data.shape_keys: o.shape_key_clear()
        w=o.copy();w.data=o.data.copy();w.data.materials.clear();w.data.materials.append(b);bpy.context.scene.collection.objects.link(w);m=w.modifiers.new('w','WIREFRAME');m.thickness=.0035;m.use_even_offset=False;m.offset=1
        if n.startswith(('Cornea','Gum')): w.hide_render=True
    cam((-6.5,-13,3.4),(0,0,2.15),100);shot('out/w0.png');cam((-2.2,-6.3,4.0),(0,-.1,3.66),165);shot('out/w1.png')
    W=Image.new('RGB',(2400,1500));[W.paste(Image.open(f'out/w{i}.png').convert('RGB'),(1200*i,0)) for i in(0,1)];W.save(D+'renders/wireframe.png')
if job=='parts':
    setup(2400,1200,20,.35);G=[]
    def grp(names,dx,dz,dy=0):
        for n,o in O.items():
            if any(n.startswith(k) for k in names): o.parent=None;o.location=(dx,dy,dz)
    grp(['Body','Eye','Cornea','Nail'],-3.9,0);grp(['Hair','Brow'],-1.95,.55);grp(['Cap'],-1.95,-.9);grp(['Teeth','Gum','Tongue'],-1.75,-2.3)
    grp(['Tunic','Patch_Elbow','PatchStitch_Elbow'],.2,.15);grp(['Rope'],.2,-.95);grp(['Trousers','Patch_Knee','Patch_Seat','PatchStitch_Knee','PatchStitch_Seat'],2.6,2.0);grp(['Sock'],2.6,1.35);grp(['Shoe','Sole'],2.6,.55);grp(['Pouch'],3.7,1.0)
    c=cam((-.55,-22,2.5),(-.55,0,2.15),50);c.data.type='ORTHO';c.data.ortho_scale=11.2;shot(D+'renders/parts.png')
if job=='face':
    setup(1000,1000,40,.3);cam((-2.4,-6.6,3.95),(0,-.1,3.62),150);shot('out/f0.png');O['Body'].data.shape_keys.key_blocks['Mouth_Open'].value=1;shot('out/f1.png');W=Image.new('RGB',(2000,1000));[W.paste(Image.open(f'out/f{i}.png').convert('RGB'),(1000*i,0)) for i in(0,1)];W.save(D+'renders/face.png')
