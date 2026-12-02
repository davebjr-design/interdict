#!/usr/bin/env python3
"""Straighten a three-quarter wall-unit image into a flat front view (the texture painted onto the unit's front faces).
Finds the module's four corners on the flat grey background (thin parts such as pipe ends removed first), warps that quad to a
rectangle, keeps anything that runs past the top or bottom (pipe ends) in a margin, upsamples with Lanczos and sharpens the ink.
Usage: rectify_unit.py <in.png> <out.png> [out_width=1024]  -> prints the top/bottom margin fractions as JSON"""
import sys, json, cv2, numpy as np
src, dst = sys.argv[1], sys.argv[2]; W = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
im = cv2.imread(src); h, w = im.shape[:2]
bg = np.median(np.concatenate([im[:8].reshape(-1, 3), im[-8:].reshape(-1, 3), im[:, :8].reshape(-1, 3), im[:, -8:].reshape(-1, 3)]), axis=0)
full = (np.abs(im.astype(int) - bg).sum(2) > 40).astype(np.uint8) * 255
S = w / 768.0   # kernel sizes were tuned on 768 px wide images; scale them with the input
full = cv2.morphologyEx(full, cv2.MORPH_CLOSE, np.ones((int(9 * S), int(9 * S)), np.uint8))
body = cv2.morphologyEx(full, cv2.MORPH_OPEN, np.ones((1, int(90 * S)), np.uint8))   # drop thin vertical parts (pipe ends) that stick out past the body
body = cv2.morphologyEx(body, cv2.MORPH_OPEN, np.ones((int(90 * S), 1), np.uint8))
cs, _ = cv2.findContours(body, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); c = max(cs, key=cv2.contourArea).reshape(-1, 2).astype(float)
tl = c[np.argmin(c[:, 0] + c[:, 1])]; br = c[np.argmax(c[:, 0] + c[:, 1])]; tr = c[np.argmax(c[:, 0] - c[:, 1])]; bl = c[np.argmax(c[:, 1] - c[:, 0])]
Hb = 2 * W   # the module is twice as tall as it is wide
ys, xs = np.nonzero(full); top_ext = max(0.0, (min(tl[1], tr[1]) - ys.min())); bot_ext = max(0.0, (ys.max() - max(bl[1], br[1])))
side = ((tr[0] - tl[0]) + (br[0] - bl[0])) / 2; hgt = ((bl[1] - tl[1]) + (br[1] - tr[1])) / 2; sc = Hb / hgt
mt, mb = int(round(top_ext * sc)), int(round(bot_ext * sc))
M = cv2.getPerspectiveTransform(np.float32([tl, tr, br, bl]), np.float32([[0, mt], [W - 1, mt], [W - 1, mt + Hb - 1], [0, mt + Hb - 1]]))
K = 2 if S >= 2 else 1   # an upscaled source: warp at twice the output size, then shrink with area filtering (no aliasing)
M = cv2.getPerspectiveTransform(np.float32([tl, tr, br, bl]), np.float32([[0, mt * K], [W * K - 1, mt * K], [W * K - 1, (mt + Hb) * K - 1], [0, (mt + Hb) * K - 1]]))
out = cv2.warpPerspective(im, M, (W * K, (Hb + mt + mb) * K), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
if K > 1: out = cv2.resize(out, (W, Hb + mt + mb), interpolation=cv2.INTER_AREA)
if S < 2: blur = cv2.GaussianBlur(out, (0, 0), 1.2); out = cv2.addWeighted(out, 1.45, blur, -.45, 0)   # unsharp only for un-upscaled sources: crisper ink after a plain resample
cv2.imwrite(dst, out); print(json.dumps({'top': mt / out.shape[0], 'bottom': mb / out.shape[0], 'size': [out.shape[1], out.shape[0]], 'corners': [tl.tolist(), tr.tolist(), br.tolist(), bl.tolist()]}))
