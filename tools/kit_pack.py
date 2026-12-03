# Pack chosen kit pieces into one GLB: each piece under an empty named kit_<Piece>, centred in x and height, back face at depth 0, front toward glTF +Z.
import bpy, sys, os, json, mathutils
src, out, names = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
bpy.ops.wm.read_factory_settings(use_empty=True)
info = {}
for i, n in enumerate(names):
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(src, n + '.glb'))
    new = [o for o in bpy.context.scene.objects if o not in before]
    meshes = [o for o in new if o.type == 'MESH']
    mn = mathutils.Vector((1e9,)*3); mx = -mn
    for o in meshes:
        for v in o.data.vertices:
            w = o.matrix_world @ v.co; mn = mathutils.Vector(map(min, mn, w)); mx = mathutils.Vector(map(max, mx, w))
    off = mathutils.Vector((-(mn.x + mx.x) / 2, -mx.y, -(mn.z + mx.z) / 2))   # Blender: x right, -y toward viewer (front), z up
    root = bpy.data.objects.new('kit_' + n, None); bpy.context.scene.collection.objects.link(root)
    for o in meshes:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mathutils.Matrix.Translation(off) @ mw
        o.parent = root; o.matrix_parent_inverse = mathutils.Matrix.Identity(4); o.name = 'kit_' + n + '_' + o.name
    for o in new:
        if o.type != 'MESH': bpy.data.objects.remove(o)
    root.location = (i * 5.0, 0, 0)   # spread out; the loader zeroes this
    info[n] = [round(mx.x - mn.x, 4), round(mx.z - mn.z, 4), round(mx.y - mn.y, 4)]   # width, height, depth
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=False)
json.dump(info, open(out[:-4] + '.json', 'w'), indent=0)
print(info)
