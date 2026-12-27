import sys;sys.path.insert(0,'src')
from textured import *
from mathutils import Matrix
from PIL import Image,ImageDraw,ImageFont
Image.MAX_IMAGE_PIXELS=None
D='/home/user/The-boldifier/models/peasant/';job=sys.argv[1];os.makedirs(D+'textures',exist_ok=True)
NAMES=('diffuse','normal','occlusion','specular','roughness','displacement');font=lambda z:ImageFont.load_default(z)
if job=='tex':
    S=sys.argv[2];web='site/tex/';os.makedirs(web,exist_ok=True);I={n:Image.open(f'tex/{S}_{n}.png') for n in NAMES}
    for n in NAMES[:5]: (I[n].convert('RGB') if n in('diffuse','normal') else I[n].convert('L')).save(D+f'textures/{S}_{n}.jpg',quality=92 if n=='diffuse' else 87,subsampling=0)
    a=np.asarray(I['displacement']).astype('f4');r=a.reshape(2048,2,2048,2).mean((1,3));Image.fromarray(r.astype('u2')).save(D+f'textures/{S}_displacement.png',optimize=True)
    big=2048 if S in('Skin','Tunic','Cloth') else 1024
    for n in('diffuse','normal'): I[n].convert('RGB').resize((big,big),Image.LANCZOS).save(web+f'{S}_{n}.jpg',quality=86,subsampling=0 if n=='normal' else 2)
    Image.merge('RGB',[I[n].convert('L').resize((1024,1024),Image.LANCZOS) for n in('occlusion','roughness','specular')]).save(web+f'{S}_orm.jpg',quality=84,subsampling=0)
    Image.fromarray((r[::2,::2]/257).astype('u1')).save(web+f'{S}_displacement.jpg',quality=86);sys.exit()
O,M=load();s=bpy.context.scene
if job=='blend':
    S=.35
    for o in O.values():
        o.data.transform(Matrix.Scale(S,4),shape_keys=True) if o.data.shape_keys else o.data.transform(Matrix.Scale(S,4))
        for m in o.modifiers:
            if m.type=='SOLIDIFY': m.thickness*=S
    for k,m in M.items():
        for n in m.node_tree.nodes:
            if n.type=='TEX_IMAGE': n.image=bpy.data.images.load(D+f"textures/{k}_{n.label.lower()}.{'png' if n.label=='Displacement' else 'jpg'}",check_existing=True);n.image.colorspace_settings.name='sRGB' if n.label=='Diffuse' else 'Non-Color'
            if n.type=='DISPLACEMENT': n.label='Displacement: full strength = %.5f'%(2*S*json.load(open(f'tex/{k}.json'))['displacement_scale'])
            if n.type=='BSDF_PRINCIPLED' and k=='Skin': n.inputs['Subsurface Scale'].default_value*=S
    setup(1600,2000,128,.45);studio()
    for l in [o for o in s.objects if o.type=='LIGHT']: l.location*=S;l.data.size*=S;l.data.energy*=S*S
    cam((-6.0*S,-13*S,3.2*S),(0,0,2.2*S),88);s.unit_settings.system='METRIC'
    for i in list(bpy.data.images):
        if not i.users: bpy.data.images.remove(i)
    bpy.ops.wm.save_as_mainfile(filepath=D+'peasant_textured.blend',compress=True);bpy.ops.file.make_paths_relative();bpy.ops.wm.save_mainfile(compress=True);print([i.filepath for i in bpy.data.images][:3]);print('saved');sys.exit()
if job=='turn':
    setup(1000,1250,28,.45);studio();I=[];ls=[o for o in s.objects if o.type=='LIGHT'];piv=bpy.data.objects.new('p',None);s.collection.objects.link(piv)
    for l in ls: l.parent=piv
    for n,loc,r in(('f',(0,-20,2.2),0),('b',(0,20,2.2),math.pi),('l',(20,0,2.2),math.pi/2),('r',(-20,0,2.2),-math.pi/2),('t',(0,.05,25),0)):
        piv.rotation_euler=(0,0,r);c=cam(loc,(0,0,2.2),50);c.data.type='ORTHO';c.data.ortho_scale=5.
        if n=='t': c.rotation_euler=(0,0,0)
        shot('out/tt.png');I.append(Image.open('out/tt.png').convert('RGB'))
    W=Image.new('RGB',(5000,1250));[W.paste(i,(1000*k,0)) for k,i in enumerate(I)];W.save(D+'renders/textured_turnaround.png')
if job=='hero':
    setup(1200,1600,56,.45);studio();cam((-6.0,-13,3.2),(0,0,2.2),88);shot(D+'renders/textured_full.png')
    s.render.resolution_x,s.render.resolution_y=1200,1200;l,t,f=V2['hq'][:3];cam(l,t,f);shot(D+'renders/textured_face.png')
if job=='maps':
    setup(700,900,4,0);s.view_settings.view_transform='Standard';s.view_settings.look='None';I=[];cam((-6.0,-13,3.2),(0,0,2.2),86);s.world.node_tree.nodes['Background'].inputs[0].default_value=(.02,.02,.024,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=1
    for o in O.values():
        if o.name.startswith('Cornea'): o.hide_render=True
    for n in NAMES:
        for m in M.values():
            nt=m.node_tree;e=nt.nodes.get('E') or nt.nodes.new('ShaderNodeEmission');e.name='E';t=next(q for q in nt.nodes if q.type=='TEX_IMAGE' and q.label==n.capitalize());nt.links.new(t.outputs[0],e.inputs[0]);nt.links.new(e.outputs[0],nt.nodes['Material Output'].inputs[0])
            if n!='diffuse': t.image.colorspace_settings.name='sRGB'
        shot('out/mp.png');i=Image.open('out/mp.png').convert('RGB');ImageDraw.Draw(i).text((350,868),n.capitalize(),fill=(240,240,240),font=font(32),anchor='mm');I.append(i)
    W=Image.new('RGB',(2100,1800));[W.paste(i,(700*(k%3),900*(k//3))) for k,i in enumerate(I)];W.save(D+'renders/maps.png')
if job=='disp':
    setup(700,700,20,.45);studio();I=[];m=M['Tunic'];nt=m.node_tree;b=nt.nodes['Principled BSDF'];o=O['Tunic'];cam((1.4,-6.5,2.2),(.28,-.6,1.95),230)
    for l in list(b.inputs['Base Color'].links): nt.links.remove(l)
    b.inputs['Base Color'].default_value=(.32,.3,.27,1);nl=b.inputs['Normal'].links[0];src=nl.from_socket;nt.links.remove(nl);shot('out/d0.png')
    nt.links.new(src,b.inputs['Normal']);shot('out/d1.png');nt.links.remove(b.inputs['Normal'].links[0])
    d=next(n for n in nt.nodes if n.type=='DISPLACEMENT');d.inputs['Scale'].default_value=2*json.load(open('tex/Tunic.json'))['displacement_scale'];m.displacement_method='DISPLACEMENT';o.modifiers['Subdivision'].render_levels=5
    for x in list(o.modifiers):
        if x.type=='SOLIDIFY': o.modifiers.remove(x)
    shot('out/d2.png')
    W=Image.new('RGB',(2100,760),(25,25,28));dr=ImageDraw.Draw(W)
    for k,n in enumerate(('Base geometry only','Base + normal map','Base + displacement map (real geometry)')): W.paste(Image.open(f'out/d{k}.png').convert('RGB'),(700*k,0));dr.text((700*k+350,730),n,fill=(240,240,240),font=font(28),anchor='mm')
    W.save(D+'renders/base_vs_maps.png')
