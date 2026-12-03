#!/usr/bin/env python3
"""Metal textures for the CIC (Dave 2026-12-02: "apply a metal texture to the metal surfaces").
 - tread: the uploaded Sketchfab 'Metal Floor (Rust Low) Texture' by torchwurm (CC-BY-4.0): diffuse + normal, cut to 512 px.
 - paint: procedural worn painted steel (tileable): mottling, brushed grain, scratches, chips, grime -> greyscale albedo (tinted per material in the engine) + normal.
Writes web/ship3d_babylon/hunt/metal_tex.js (data URLs in window.METAL_TEX). Usage: make_metal_tex.py <tread diffuse> <tread normal> [perforated image]
 - perf: "Vintage comic style dots texture" by anastock, Magnific/Freepik free licence (attribution required) for the bay back sheets: greyscale albedo + normal (the dots read as holes)."""
import sys, io, base64, numpy as np
from PIL import Image
rng = np.random.default_rng(7); N = 1024   # 2026-12-03: was 512 (the floor and the paint were at half the source resolution)
def tile_noise(n, beta):   # tileable 1/f^beta noise via FFT
    k = np.fft.fftfreq(n)[:, None] ** 2 + np.fft.fftfreq(n)[None, :] ** 2; k[0, 0] = 1
    f = (rng.normal(size=(n, n)) + 1j * rng.normal(size=(n, n))) / k ** (beta / 2); f[0, 0] = 0
    a = np.real(np.fft.ifft2(f)); return (a - a.mean()) / a.std()
def normal_from(h, s):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * s; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * s
    n = np.dstack([-dx, dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); return ((n * .5 + .5) * 255).astype(np.uint8)
def url(img, q=88):
    b = io.BytesIO(); img.save(b, 'JPEG', quality=q); return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
# painted steel
mott = tile_noise(N, 2.2); fine = tile_noise(N, 1.0)
grain = np.repeat(rng.normal(size=(1, N)), N, 0); grain = (grain + np.roll(grain, 1, 1) + np.roll(grain, -1, 1)) / 3   # vertical brushing
grain = grain + .4 * np.repeat(rng.normal(size=(N, 1)), N, 1) * 0
alb = .86 + .03 * mott + .025 * fine + .02 * grain
height = .4 * mott * .02 + .15 * fine * .02
yy, xx = np.mgrid[0:N, 0:N]
for _ in range(140):   # scratches: thin bright lines, slightly lower in height
    x0, y0 = rng.uniform(0, N, 2); a = rng.uniform(0, np.pi); L = rng.uniform(30, 180)
    t = np.linspace(0, L, int(L * 2)); px = ((x0 + np.cos(a) * t) % N).astype(int); py = ((y0 + np.sin(a) * t) % N).astype(int)
    alb[py, px] += rng.uniform(.04, .1); height[py, px] -= .02
chips = tile_noise(N, 1.6); edge = chips > 2.3   # paint chips: dark bare metal, recessed
alb[edge] = alb[edge] * .55; height[edge] -= .05
grime = np.clip(tile_noise(N, 2.6), 0, None); alb -= .06 * grime
alb = np.clip(alb, 0, 1)
paintD = Image.fromarray((alb * 255).astype(np.uint8)).convert('RGB'); paintN = Image.fromarray(normal_from(height, 6.0))
# tread plate
tD = Image.open(sys.argv[1]).convert('RGB').resize((N, N), Image.LANCZOS); tN = Image.open(sys.argv[2]).convert('RGB').resize((N, N), Image.LANCZOS)
a = np.asarray(tD).astype(float) / 255; a = np.clip(.58 + (a - a.mean()) / a.std() * .15, 0, 1); tD = Image.fromarray((a * 255).astype(np.uint8))   # normalise brightness so the engine tint decides the colour
for n, im in (('paint', paintD), ('tread', tD)): im.save('design/textures/%s_d.jpg' % n)
T = {'paintD': url(paintD), 'paintN': url(paintN, 92), 'treadD': url(tD), 'treadN': url(tN, 92)}
if len(sys.argv) > 3:
    pi = np.asarray(Image.open(sys.argv[3]).convert('L').resize((1024, 1024), Image.LANCZOS)).astype(float) / 255
    pa = np.clip(.8 + (pi - pi.mean()) / pi.std() * .12, 0, 1); Image.fromarray((pa * 255).astype(np.uint8)).convert('RGB').save('design/textures/perf_d.jpg')
    T['perfD'] = url(Image.fromarray((pa * 255).astype(np.uint8)).convert('RGB')); T['perfN'] = url(Image.fromarray(normal_from(pi * .6, 4.0)), 92)
if len(sys.argv) > 4:   # ribbed: "Black corrugated ribbed texture background" by kues1 on Magnific (Freepik free licence, attribution required) for the plain bay walls
    # rebuilt from the photo's rib profile so the slats are dead level and tile vertically: a tilted photo makes the slats step at every bay join
    ri = np.asarray(Image.open(sys.argv[4]).convert('L')).astype(float) / 255; H, W = ri.shape
    prof = ri[:, W // 2 - 150:W // 2 + 150].mean(1); d = prof - prof.mean()
    ac = np.correlate(d, d, 'full')[len(d) - 1:]; per = 40 + int(np.argmax(ac[40:260]))   # rib pitch in pixels
    k = max(1, int(H * .8 // per)); seg = prof[:k * per]; seg = np.interp(np.linspace(0, len(seg), 1024, endpoint=False), np.arange(len(seg)), seg)
    grain = ri[H // 2 - 512:H // 2 + 512, W // 2 - 512:W // 2 + 512]; from PIL import ImageFilter
    grain = grain - np.asarray(Image.fromarray((grain * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(12))).astype(float) / 255
    rr = seg[:, None] * np.ones((1, 1024)); ra = np.clip(.9 + (rr - rr.mean()) / rr.std() * .09 + grain * .25, 0, 1)
    rimg = Image.fromarray((ra * 255).astype(np.uint8)).convert('RGB'); rimg.save('design/textures/rib_d.jpg')
    T['ribD'] = url(rimg, 85); T['ribN'] = url(Image.fromarray(normal_from(rr * .5, 5.0)), 90); T['ribRibs'] = k
    print('rib pitch', per, 'px,', k, 'ribs per tile')
if len(sys.argv) > 5:   # grille: "Dark perforated metal grille texture" by muhammad.abdullah on Magnific (Freepik free licence, attribution required) for the station cabinets
    gi = Image.open(sys.argv[5]).convert('L'); w, h = gi.size; c = int(h * .62); gi = np.asarray(gi.crop((w // 2 - c // 2, h // 2 - c // 2, w // 2 + c // 2, h // 2 + c // 2)).resize((1024, 1024), Image.LANCZOS)).astype(float) / 255
    from PIL import ImageFilter
    low = np.asarray(Image.fromarray((gi * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(60))).astype(float) / 255; gi = np.clip(gi / np.maximum(low, .05) * .35, 0, 1)   # flatten the photo's vignette
    ga = np.clip(.42 + gi * .6, 0, 1); gimg = Image.fromarray((ga * 255).astype(np.uint8)).convert('RGB'); gimg.save('design/textures/grille_d.jpg')
    T['grilleD'] = url(gimg, 85); T['grilleN'] = url(Image.fromarray(normal_from(gi * .5, 5.0)), 90)
if len(sys.argv) > 5:   # scuffed: "Photo wood texture pattern" (distressed metal) by Mateus Andre on Magnific (Freepik free licence, attribution required) for the station cabinets
    from PIL import ImageFilter
    si = Image.open(sys.argv[5]).convert('L'); w, h = si.size; c = min(w, h); si = np.asarray(si.crop(((w - c) // 2, (h - c) // 2, (w + c) // 2, (h + c) // 2)).resize((1024, 1024), Image.LANCZOS)).astype(float) / 255
    low = np.asarray(Image.fromarray((si * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(80))).astype(float) / 255; hi = si - low   # keep the scratches and pits, drop the photo's lighting
    sa = np.clip(.88 + hi / hi.std() * .07, 0, 1); simg = Image.fromarray((sa * 255).astype(np.uint8)).convert('RGB'); simg.save('design/textures/scuff_d.jpg')
    T['scuffD'] = url(simg, 85); T['scuffN'] = url(Image.fromarray(normal_from(hi * .6, 5.0)), 90)
out = 'window.METAL_TEX = %s;\n' % repr(T).replace("'", '"')
open('web/ship3d_babylon/hunt/metal_tex.js', 'w').write('/* generated by tools/make_metal_tex.py; tread texture: "Metal Floor (Rust Low) Texture" by torchwurm, CC-BY-4.0, sketchfab.com/3d-models/metal-floor-rust-low-texture-b9257d9b79254372a0d029e745fcdc20 */\n' + out)
print('ok', len(out) // 1024, 'KB')
