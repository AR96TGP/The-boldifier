"""assign the baked sheets and render"""
import sys;sys.path.insert(0,'src')
from build import *
from uv import setof,SETS
import json,os
def material(S,ext='png',d='tex'):
    m=bpy.data.materials.new('Peasant_'+S);m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];L=nt.links.new;out=nt.nodes['Material Output'];b.location=(300,0);out.location=(700,0)
    def tex(n,col,y):
        p=next(os.path.join(d,f'{S}_{n}.{e}') for e in (ext,'png','jpg') if os.path.exists(os.path.join(d,f'{S}_{n}.{e}')))
        t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(os.path.abspath(p),check_existing=True);t.image.colorspace_settings.name='sRGB' if col else 'Non-Color';t.name=t.label=n.capitalize();t.location=(-700,y);return t
    df=tex('diffuse',1,500);oc=tex('occlusion',0,200);mx=nt.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.label='Occlusion strength';mx.inputs[0].default_value=.25;mx.location=(-200,400);L(df.outputs[0],mx.inputs[6]);L(oc.outputs[0],mx.inputs[7]);L(mx.outputs[2],b.inputs['Base Color'])
    L(tex('roughness',0,-100).outputs[0],b.inputs['Roughness']);L(tex('specular',0,-400).outputs[0],b.inputs['Specular IOR Level'])
    n=nt.nodes.new('ShaderNodeNormalMap');n.location=(-200,-700);L(tex('normal',0,-700).outputs[0],n.inputs['Color']);L(n.outputs[0],b.inputs['Normal'])
    dp=nt.nodes.new('ShaderNodeDisplacement');dp.location=(300,-600);dp.inputs['Midlevel'].default_value=.5;dp.inputs['Scale'].default_value=0;dp.label='Displacement (full strength = %.4f x object scale)'%(2*json.load(open(f'tex/{S}.json'))['displacement_scale']);L(tex('displacement',0,-1000).outputs[0],dp.inputs['Height']);L(dp.outputs[0],out.inputs['Displacement'])
    if S=='Skin': b.inputs['Subsurface Weight'].default_value=.22;b.inputs['Subsurface Radius'].default_value=(1,.35,.2);b.inputs['Subsurface Scale'].default_value=.05
    if S in('Tunic','Cloth'): b.inputs['Sheen Weight'].default_value=.12;b.inputs['Sheen Roughness'].default_value=.5
    return m
def load(ext='png',d='tex'):
    bpy.ops.wm.open_mainfile(filepath='/tmp/claude-0/s/709537688914/scratchpad/p/uv.blend');O={o.name:o for o in bpy.context.scene.objects if o.type=='MESH'};M={}
    for n,o in O.items():
        if n.startswith('Cornea'): continue
        S=setof(n)
        if S not in M: M[S]=material(S,ext,d)
        o.data.materials.clear();o.data.materials.append(M[S])
        o.data.polygons.foreach_set('material_index',[0]*len(o.data.polygons))
        for m in o.modifiers:
            if m.type=='SUBSURF' and n in('Tunic','Trousers'): m.render_levels=2
    for m in list(bpy.data.materials):
        if not m.users: bpy.data.materials.remove(m)
    return O,M
def studio(bg=(.62,.62,.61)):
    for l in [o for o in bpy.context.scene.objects if o.type in('LIGHT','CAMERA')]: bpy.data.objects.remove(l)
    area((-5,-7.5,7),(0,0,2.4),2.6,780,(1,.955,.90));area((7,-5,3.2),(0,0,2),5,240,(.90,.95,1));area((2.8,6,6.5),(0,0,2.8),1.8,520,(1,.97,.93));area((0,-9,2.6),(0,0,2.6),4,90)
    s=bpy.context.scene;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
    s.world.node_tree.nodes['Background'].inputs[0].default_value=(*bg,1)
V2=dict(views,hq=((-2.3,-6.4,4.0),(0,-.08,3.66),165),hb=((3,5.5,4.2),(0,0,3.6),150),chest=((-.5,-5.5,3.4),(0,-.3,2.85),150),hand=((3.8,-4.5,2.2),(1.58,0,1.72),190),sleeve=((5,5.5,3.2),(1.1,.2,2.3),150),eye=((-.5,-4,3.95),(-.03,-.4,3.72),260))
if __name__=='__main__':
    ks=sys.argv[1].split(',');O,M=load();W,Hh=map(int,sys.argv[4].split('x'));setup(W,Hh,int(sys.argv[2]),.45);studio();s=bpy.context.scene
    from PIL import Image;I=[]
    for k in ks: l,t,f=V2[k][:3];cam(l,t,f);shot(f'out/t_{k}.png');I.append(Image.open(f'out/t_{k}.png').convert('RGB'))
    A=Image.new('RGB',(W*len(I),Hh));[A.paste(i,(W*j,0)) for j,i in enumerate(I)];A.save(f'out/t{sys.argv[3]}.png')
