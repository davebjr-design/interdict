import bpy, sys, os, glob, json
src, out = sys.argv[1], sys.argv[2]
info = {}
for f in sorted(glob.glob(os.path.join(src, '**/*.blend'), recursive=True)):
    if '/Colliders/' in f: continue
    name = os.path.relpath(f, src).replace('/', '_')[:-6]
    try:
        bpy.ops.wm.open_mainfile(filepath=f)
        objs = [o for o in bpy.data.objects if o.type == 'MESH']
        import mathutils
        mn = mathutils.Vector((1e9,)*3); mx = -mn
        for o in objs:
            for c in o.bound_box:
                w = o.matrix_world @ mathutils.Vector(c); mn = mathutils.Vector(map(min, mn, w)); mx = mathutils.Vector(map(max, mx, w))
        bpy.ops.export_scene.gltf(filepath=os.path.join(out, name + '.glb'), export_format='GLB', export_apply=True)
        info[name] = {'objs': len(objs), 'mats': sorted({m.name for o in objs for m in o.data.materials if m}), 'size': [round(v, 3) for v in (mx - mn)], 'min': [round(v, 3) for v in mn]}
    except Exception as e:
        info[name] = {'err': str(e)[:200]}
json.dump(info, open(os.path.join(out, 'kit_info.json'), 'w'), indent=1)
print(len(info))
