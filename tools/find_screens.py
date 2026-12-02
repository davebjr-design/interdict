#!/usr/bin/env python3
"""Find the blank screen recesses in a Meshy GLB: flat, dark, contiguous, front-facing patches of the base-colour texture.
   python3 tools/find_screens.py model.glb [--debug out.png] -> JSON list of screens in the GLB's own space:
   {center:[x,y,z], normal:[...], up:[...], right:[...], w, h, area}  (metres in model units; Y up)."""
import struct, json, sys, io, math
import numpy as np
from PIL import Image, ImageDraw
def load(p):
    b = open(p, 'rb').read(); _, _, ln = struct.unpack('<III', b[:12]); o = 12; js = bn = None
    while o < ln:
        cl, ct = struct.unpack('<II', b[o:o+8]); d = b[o+8:o+8+cl]
        if ct == 0x4E4F534A: js = json.loads(d)
        else: bn = d
        o += 8 + cl
    return js, bn
def acc(js, bn, i):
    a = js['accessors'][i]; bv = js['bufferViews'][a['bufferView']]; off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
    return np.frombuffer(bn, dtype=dt, count=a['count'] * n, offset=off).reshape(a['count'], n) if n > 1 else np.frombuffer(bn, dtype=dt, count=a['count'], offset=off)
def main():
    p = sys.argv[1]; dbg = sys.argv[sys.argv.index('--debug') + 1] if '--debug' in sys.argv else None
    js, bn = load(p); pr = js['meshes'][0]['primitives'][0]
    P = acc(js, bn, pr['attributes']['POSITION']).astype(np.float64); UV = acc(js, bn, pr['attributes']['TEXCOORD_0']).astype(np.float64); I = acc(js, bn, pr['indices']).reshape(-1, 3)
    m = np.array(js['nodes'][0].get('matrix', [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1])).reshape(4, 4).T; P = (np.c_[P, np.ones(len(P))] @ m.T)[:, :3]
    img = js['images'][js['textures'][js['materials'][pr['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]; bv = js['bufferViews'][img['bufferView']]
    tex = Image.open(io.BytesIO(bn[bv.get('byteOffset', 0): bv.get('byteOffset', 0) + bv['byteLength']])).convert('RGB'); S = 512; tx = np.asarray(tex.resize((S, S))).astype(np.float64) / 255
    def col(uv): x = np.clip((uv[:, 0] % 1) * S, 0, S - 1).astype(int); y = np.clip((uv[:, 1] % 1) * S, 0, S - 1).astype(int); return tx[y, x]
    A, Bv, Cv = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]; cr = np.cross(Bv - A, Cv - A); area = np.linalg.norm(cr, axis=1) / 2; N = cr / np.maximum(1e-12, 2 * area[:, None])
    # sample points across every front-ish triangle (big low-poly triangles often span screen and bezel), keep the dark ones
    size = np.ptp(P, axis=0); diag = float(np.linalg.norm(size)); cell = diag / 160; pts = []; nrm = []
    for t in range(len(I)):
        n = N[t]
        if abs(n[1]) > .85 or area[t] <= 0: continue
        k = int(max(1, min(60, math.sqrt(area[t]) / cell * 1.5)))
        for i in range(k + 1):
            for j in range(k + 1 - i):
                a_, b_ = (i + 1 / 3) / (k + 1), (j + 1 / 3) / (k + 1)
                if a_ + b_ > 1: continue
                pts.append((t, a_, b_))
    T = np.array([q[0] for q in pts]); a_ = np.array([q[1] for q in pts])[:, None]; b_ = np.array([q[2] for q in pts])[:, None]; c_ = 1 - a_ - b_
    SP = A[T] * c_ + Bv[T] * a_ + Cv[T] * b_; SU = UV[I[T, 0]] * c_ + UV[I[T, 1]] * a_ + UV[I[T, 2]] * b_; c = col(SU); lum = c @ [.299, .587, .114]; sat = c.max(1) - c.min(1)
    keep = (lum < .16) & (sat < .12); SP, SN = SP[keep], N[T[keep]]; dark = np.zeros(len(I), bool); dark[np.unique(T[keep])] = True
    # cluster dark samples on a grid: neighbours within one cell whose surface normals agree
    g = np.floor(SP / cell).astype(np.int64); cellmap = {}
    for i, q in enumerate(map(tuple, g)): cellmap.setdefault(q, []).append(i)
    par = list(range(len(SP)))
    def f(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    keys = list(cellmap); rep = {q: cellmap[q][0] for q in keys}
    for q in keys:
        r0 = rep[q]
        for i in cellmap[q][1:]:
            if SN[i] @ SN[r0] > .9: par[f(i)] = f(r0)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for dz in (-1, 0, 1):
                    nb = (q[0] + dx, q[1] + dy, q[2] + dz)
                    if nb in rep and SN[rep[nb]] @ SN[r0] > .9: par[f(rep[nb])] = f(r0)
    grp = {}
    for i in range(len(SP)): grp.setdefault(f(i), []).append(i)
    out = []
    for ids in grp.values():
        ids = np.array(ids); vs = SP[ids]
        n = SN[ids].mean(0); n /= np.linalg.norm(n)
        if n[1] < -.3 or abs(n[1]) > .85: continue
        up = np.array([0, 1, 0.]) - n * n[1]; up /= np.linalg.norm(up); rt = np.cross(up, n)
        u = vs @ rt; v = vs @ up; d = vs @ n
        u0, u1 = np.percentile(u, [2, 98]); v0, v1 = np.percentile(v, [2, 98]); w, h = u1 - u0, v1 - v0
        if w < diag * .06 or h < diag * .05: continue
        occ = len({(int((x - u0) / cell), int((y - v0) / cell)) for x, y in zip(u, v)}) * cell * cell
        fill = occ / max(1e-9, w * h)
        if fill < .6 or not (.35 < w / h < 3.2): continue   # a screen fills its rectangle and is a sensible shape
        cc = rt * (u0 + u1) / 2 + up * (v0 + v1) / 2 + n * d.max()   # in front of any CRT-style bulge of the glass
        out.append({'center': [round(x, 4) for x in cc], 'normal': [round(x, 4) for x in n], 'up': [round(x, 4) for x in up], 'right': [round(x, 4) for x in rt], 'w': round(float(w), 4), 'h': round(float(h), 4), 'area': round(float(occ), 5), 'fill': round(float(fill), 2)})
    out.sort(key=lambda s: -s['area'])
    res = {'file': p, 'bbox_min': [round(x, 4) for x in P.min(0)], 'bbox_max': [round(x, 4) for x in P.max(0)], 'screens': out}
    print(json.dumps(res))
    if dbg:   # front orthographic view coloured by texture, screens outlined
        R = 800; mn, mx = P.min(0), P.max(0); sc = (R - 40) / max(mx[0] - mn[0], mx[1] - mn[1]); im = Image.new('RGB', (R, R), (120, 120, 120)); dr = ImageDraw.Draw(im)
        order = np.argsort(((A + Bv + Cv) / 3)[:, 2]); cc = col((UV[I[:, 0]] + UV[I[:, 1]] + UV[I[:, 2]]) / 3)
        pt = lambda q: (20 + (q[0] - mn[0]) * sc, R - 20 - (q[1] - mn[1]) * sc)
        for t in order:
            if N[t][2] < -.05: continue
            dr.polygon([pt(A[t]), pt(Bv[t]), pt(Cv[t])], fill=tuple(int(x * 255) for x in cc[t]))
        for q in SP[::3]:
            x, y = pt(q); dr.point((x, y), fill=(255, 0, 255))
        for s in out:
            c, r_, u_ = np.array(s['center']), np.array(s['right']), np.array(s['up'])
            q = [c + r_ * s['w'] / 2 * a + u_ * s['h'] / 2 * b for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; dr.polygon([pt(x) for x in q], outline=(0, 255, 0), width=3)
        im.save(dbg)
main()
