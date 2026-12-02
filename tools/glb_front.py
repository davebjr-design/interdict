#!/usr/bin/env python3
"""Paint a flat front image straight onto a wall unit's front faces (planar projection), so the front keeps every pixel of the source
painting instead of Meshy's re-painted, chopped-up texture atlas. Faces looking forward (+Z) get a second primitive using the new image
and projected UVs; sides and back keep the original texture. Usage: glb_front.py <in.glb> <front.png> <out.glb> [webp quality=90]"""
import io, json, struct, sys
import numpy as np
from PIL import Image
inp, front, out = sys.argv[1], sys.argv[2], sys.argv[3]; q = int(sys.argv[4]) if len(sys.argv) > 4 else 90
b = open(inp, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + jl]); o = 20 + jl; bn = bytearray(b[o + 8:o + 8 + struct.unpack('<I', b[o:o + 4])[0]])
assert all(n.get('matrix', [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]) == [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1] and 'rotation' not in n for n in j.get('nodes', [])), 'node transforms not handled'
CT = {5126: ('f', 4), 5125: ('I', 4), 5123: ('H', 2), 5121: ('B', 1)}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}
def acc(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t, sz = CT[a['componentType']]; n = NC[a['type']]; s = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.frombuffer(bytes(bn[s:s + a['count'] * n * sz]), dtype=np.dtype(t).newbyteorder('<')).reshape(a['count'], n) if n > 1 else np.frombuffer(bytes(bn[s:s + a['count'] * sz]), dtype=np.dtype(t).newbyteorder('<'))
def add(data, target, ctype, typ, mn=None, mx=None):
    while len(bn) % 4: bn.append(0)
    off = len(bn); raw = data.tobytes(); bn.extend(raw); j['bufferViews'].append({'buffer': 0, 'byteOffset': off, 'byteLength': len(raw), **({'target': target} if target else {})})
    a = {'bufferView': len(j['bufferViews']) - 1, 'componentType': ctype, 'count': len(data), 'type': typ}
    if mn is not None: a['min'], a['max'] = mn, mx
    j['accessors'].append(a); return len(j['accessors']) - 1
# bounds over every mesh, in model space
allp = np.vstack([acc(p['attributes']['POSITION']) for m in j['meshes'] for p in m['primitives']]); lo, hi = allp.min(0), allp.max(0)
img = Image.open(front).convert('RGB'); buf = io.BytesIO(); img.save(buf, 'WEBP', quality=q, method=6)
while len(bn) % 4: bn.append(0)
off = len(bn); bn.extend(buf.getvalue()); j['bufferViews'].append({'buffer': 0, 'byteOffset': off, 'byteLength': len(buf.getvalue())})
j['images'].append({'bufferView': len(j['bufferViews']) - 1, 'mimeType': 'image/webp'}); j['textures'].append({'source': len(j['images']) - 1, **({'sampler': j['textures'][0]['sampler']} if 'sampler' in j['textures'][0] else {})})
m0 = json.loads(json.dumps(j['materials'][0])); m0['name'] = 'front'; m0['pbrMetallicRoughness']['baseColorTexture'] = {'index': len(j['textures']) - 1}; j['materials'].append(m0); FM = len(j['materials']) - 1
nf = 0
for m in j['meshes']:
    new = []
    for p in m['primitives']:
        P = acc(p['attributes']['POSITION']); I = acc(p['indices']).astype(np.uint32).reshape(-1, 3)
        n = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        fr = n[:, 2] > .35; nf += int(fr.sum())
        uv = np.stack([(P[:, 0] - lo[0]) / (hi[0] - lo[0]), 1 - (P[:, 1] - lo[1]) / (hi[1] - lo[1])], 1).astype(np.float32)
        ia = add(I[~fr].reshape(-1), 34963, 5125, 'SCALAR'); ib = add(I[fr].reshape(-1), 34963, 5125, 'SCALAR'); iu = add(uv, 34962, 5126, 'VEC2')
        a = dict(p); a['indices'] = ia; new.append(a)
        f = {'attributes': dict(p['attributes']), 'indices': ib, 'material': FM, 'mode': p.get('mode', 4)}; f['attributes']['TEXCOORD_0'] = iu; new.append(f)
    m['primitives'] = new
j['buffers'][0]['byteLength'] = len(bn)
js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); bn += b'\0' * (-len(bn) % 4)
open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bn)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bn), 0x004E4942) + bytes(bn))
print(out, nf, 'front triangles;', len(bn) // 1024, 'KB')
