#!/usr/bin/env python3
"""Rest-pose data for animation retargeting. Meshy rigs share bone NAMES but not bone rest orientations (Quill's Head bone is ~100 deg off the others, arms 10-27 deg),
so rotations cannot be copied between rigs as they are. The true rest pose is the skin's inverse bind matrices; this writes, per rig GLB, each bone's parent, rest world
rotation (skin space), rest local rotation and rest local translation to web/ship3d_babylon/hunt/rigrest.js (window.RIG_REST).
Usage: tools/make_rigrest.py file1.glb file2.glb ...  (paths under web/ship3d_babylon/glb)"""
import json, struct, sys, os, numpy as np
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', 'ship3d_babylon')
def load(f):
    b = open(f, 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + l]); o = 20 + l; l2 = struct.unpack('<I', b[o:o + 4])[0]; return j, b[o + 8:o + 8 + l2]
def acc(j, bn, i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; c = {'MAT4': 16}[a['type']]; o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.frombuffer(bn[o:o + a['count'] * c * 4], dtype=np.float32).reshape(a['count'], c)
def mat2q(m):
    t = np.trace(m)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(m))); j2, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(m[i, i] - m[j2, j2] - m[k, k] + 1) * 2; q = [0] * 4; q[i] = s / 4; q[3] = (m[k, j2] - m[j2, k]) / s; q[j2] = (m[j2, i] + m[i, j2]) / s; q[k] = (m[k, i] + m[i, k]) / s
    q = np.array(q); return (q / np.linalg.norm(q)).tolist()
out = {}
for f in sys.argv[1:]:
    j, bn = load(os.path.join(root, 'glb', f)); sk = j['skins'][0]; ibm = acc(j, bn, sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
    names = [j['nodes'][n]['name'] for n in sk['joints']]; world = {n: np.linalg.inv(ibm[i]) for i, n in enumerate(names)}; parent = {}
    for n in j['nodes']:
        for c in n.get('children', []): parent[j['nodes'][c]['name']] = n['name']
    # topological order (parents first)
    order = []; todo = list(names)
    while todo:
        for n in list(todo):
            p = parent.get(n)
            if p not in names or p in order: order.append(n); todo.remove(n)
    r = {'order': order, 'parent': {}, 'qw': {}, 'ql': {}, 'tl': {}}
    for n in order:
        p = parent.get(n); p = p if p in names else None; W = world[n]; L = np.linalg.inv(world[p]) @ W if p else W
        sc = np.linalg.norm(W[:3, :3], axis=0); sl = np.linalg.norm(L[:3, :3], axis=0)
        r['parent'][n] = p; r['qw'][n] = mat2q(W[:3, :3] / sc); r['ql'][n] = mat2q(L[:3, :3] / sl); r['tl'][n] = [round(float(x), 5) for x in L[:3, 3]]
    out[f] = r
js = os.path.join(root, 'hunt', 'rigrest.js'); open(js, 'w').write('window.RIG_REST=' + json.dumps(out, separators=(',', ':')) + ';\n'); print(js, os.path.getsize(js) // 1024, 'KB', list(out))
