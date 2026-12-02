#!/usr/bin/env python3
"""Make an inked-CIC model from a Meshy GLB: keep only the base colour (2048 px WebP), drop normal / metal-rough maps (the inked look is matte and
banded), make the material opaque. Geometry untouched. Usage: glb_ink.py <raw.glb> <out.glb> [webp quality]"""
import io, json, struct, sys
from PIL import Image
def load(p):
    b = open(p, 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + l]); o = 20 + l; bl = struct.unpack('<I', b[o:o + 4])[0]; return j, bytearray(b[o + 8:o + 8 + bl])
raw, out = sys.argv[1], sys.argv[2]; q = int(sys.argv[3]) if len(sys.argv) > 3 else 88
j, bn = load(raw); m = j['materials'][0]; base_tex = m['pbrMetallicRoughness']['baseColorTexture']['index']; base_img = j['textures'][base_tex]['source']
bv = j['bufferViews'][j['images'][base_img]['bufferView']]; s = bv.get('byteOffset', 0); img = Image.open(io.BytesIO(bytes(bn[s:s + bv['byteLength']]))).convert('RGB')
buf = io.BytesIO(); img.save(buf, 'WEBP', quality=q, method=6); webp = buf.getvalue()
for mm in j['materials']:
    mm.pop('normalTexture', None); mm.pop('occlusionTexture', None); mm.pop('emissiveTexture', None); mm['alphaMode'] = 'OPAQUE'; pm = mm.setdefault('pbrMetallicRoughness', {}); pm.pop('metallicRoughnessTexture', None); pm['metallicFactor'] = 0; pm['roughnessFactor'] = 1; pm['baseColorTexture'] = {'index': 0}
keep_view = j['images'][base_img]['bufferView']; drop = set(j['images'][i]['bufferView'] for i in range(len(j['images'])) if i != base_img)
j['images'] = [{'bufferView': keep_view, 'mimeType': 'image/webp'}]; j['textures'] = [{'source': 0, 'sampler': j['textures'][base_tex].get('sampler', 0)}] if 'samplers' in j else [{'source': 0}]
# rebuild the binary: dropped image views become empty (indices stay valid), the base colour view carries the WebP
nb = bytearray()
for k, v in enumerate(j['bufferViews']):
    st = v.get('byteOffset', 0); d = webp if k == keep_view else b'' if k in drop else bytes(bn[st:st + v['byteLength']])
    nb += b'\0' * (-len(nb) % 4); v['byteOffset'] = len(nb); v['byteLength'] = len(d); nb += d
j['buffers'][0]['byteLength'] = len(nb)
js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); nb += b'\0' * (-len(nb) % 4)
open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(nb)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(nb), 0x004E4942) + bytes(nb))
print(out, len(webp) // 1024, 'KB texture,', (20 + len(js) + 8 + len(nb)) // 1024, 'KB total')
