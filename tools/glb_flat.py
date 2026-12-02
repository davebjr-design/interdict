#!/usr/bin/env python3
"""Build a painted flat (a thin slab) from a straight-on front image: the front face carries the whole image, the four edges and the back
a dark edge colour. Width 1, height = image aspect, depth d (all rescaled to the bay in the game). Front faces +Z.
Usage: glb_flat.py <front.png> <out.glb> [depth=0.04] [webp quality=92]"""
import io, json, struct, sys
import numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; d = float(sys.argv[3]) if len(sys.argv) > 3 else .04; q = int(sys.argv[4]) if len(sys.argv) > 4 else 92
img = Image.open(src).convert('RGB'); w, h = 1.0, img.height / img.width
buf = io.BytesIO(); img.save(buf, 'WEBP', quality=q, method=6); webp = buf.getvalue()
x0, x1, y0, y1, z0, z1 = -w / 2, w / 2, 0, h, -d, 0
quads = [  # (corners, normal, uv?) front gets the image; the rest sample a dark corner of it via a 1-texel strip
  ([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], (0, 0, 1), True),
  ([(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)], (0, 0, -1), False),
  ([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], (-1, 0, 0), 'L'),
  ([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], (1, 0, 0), 'R'),
  ([(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], (0, 1, 0), 'T'),
  ([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], (0, -1, 0), 'B')]
P, N, UV, I = [], [], [], []
for cs, n, kind in quads:
    k = len(P)
    for (x, y, z) in cs:
        P.append((x, y, z)); N.append(n)
        if kind is True: UV.append(((x - x0) / w, 1 - (y - y0) / h))
        elif kind == 'L': UV.append((.004, 1 - (y - y0) / h))   # edges take the image's own edge colour, stretched
        elif kind == 'R': UV.append((.996, 1 - (y - y0) / h))
        elif kind == 'T': UV.append(((x - x0) / w, .004))
        elif kind == 'B': UV.append(((x - x0) / w, .996))
        else: UV.append((.004, .004))
    I += [k, k + 1, k + 2, k, k + 2, k + 3]
P = np.array(P, np.float32); N = np.array(N, np.float32); UV = np.array(UV, np.float32); I = np.array(I, np.uint32)
bn = bytearray(); views = []
def put(a, target=None):
    while len(bn) % 4: bn.append(0)
    off = len(bn); raw = a.tobytes(); bn.extend(raw); views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(raw), **({'target': target} if target else {})}); return len(views) - 1
vp, vn, vu, vi, vimg = put(P, 34962), put(N, 34962), put(UV, 34962), put(I, 34963), put(np.frombuffer(webp, np.uint8))
j = {'asset': {'version': '2.0', 'generator': 'interdict glb_flat.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}],
     'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}],
     'accessors': [{'bufferView': vp, 'componentType': 5126, 'count': len(P), 'type': 'VEC3', 'min': P.min(0).tolist(), 'max': P.max(0).tolist()},
                   {'bufferView': vn, 'componentType': 5126, 'count': len(N), 'type': 'VEC3'}, {'bufferView': vu, 'componentType': 5126, 'count': len(UV), 'type': 'VEC2'},
                   {'bufferView': vi, 'componentType': 5125, 'count': len(I), 'type': 'SCALAR'}],
     'bufferViews': views, 'buffers': [{'byteLength': 0}], 'images': [{'bufferView': vimg, 'mimeType': 'image/webp'}],
     'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'textures': [{'source': 0, 'sampler': 0}],
     'materials': [{'name': 'flat', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}}],
     'extensionsUsed': ['EXT_texture_webp'] if False else []}
while len(bn) % 4: bn.append(0)
j['buffers'][0]['byteLength'] = len(bn); js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bn)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bn), 0x004E4942) + bytes(bn))
print(out, len(webp) // 1024, 'KB')
