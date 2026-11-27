import bpy, sys, os
blend, out = sys.argv[-2:]
bpy.ops.wm.open_mainfile(filepath=blend)
for o in bpy.data.objects:
    if o.type=='MESH':
        for m in o.data.materials:
            if m and m.node_tree:
                for n in m.node_tree.nodes:
                    if n.type=='TEX_IMAGE' and n.image:
                        img=n.image; nm=o.name+'_BaseColor'
                        import tempfile; src=os.path.join(tempfile.gettempdir(), f'tex_{nm}.png')
                        img.filepath_raw=src; img.file_format='PNG'; img.save()
                        from PIL import Image as PI
                        dst=src.replace('.png','.jpg'); PI.open(src).convert('RGB').save(dst,quality=82,optimize=True)
                        new=bpy.data.images.load(dst); new.name=nm; n.image=new
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animation_mode='ACTIONS',
    export_image_format='JPEG', export_jpeg_quality=88, export_apply=False, export_yup=True,
    export_force_sampling=True, export_reset_pose_bones=True, export_def_bones=False)
print('EXPORTED', out)
