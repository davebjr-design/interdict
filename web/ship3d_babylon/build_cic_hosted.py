#!/usr/bin/env python3
"""Package cic.html (the inked control room) for a hosted artifact page: no .glb hosting there, so each model the page uses becomes
a base64 script (window.GLB_DATA[file]) and the manifest is inlined. Usage: build_cic_hosted.py <out_dir> <glb list json>"""
import base64, json, os, re, shutil, sys
src = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1]; os.makedirs(out + '/hunt', exist_ok=True)
files = json.load(open(sys.argv[2])); man = json.load(open(src + '/assets_manifest.json'))
for f in files:
    b = base64.b64encode(open(src + '/glb/' + f, 'rb').read()).decode()
    open(out + '/glb_' + f[:-4] + '.js', 'w').write("window.GLB_DATA=window.GLB_DATA||{};window.GLB_DATA['%s']='%s';" % (f, b))
page = open(src + '/cic.html').read(); srcs = re.findall(r'<script src="([^"]+)"></script>', page)
head = page[:page.index('<script')]
tags = '<script>window.CIC_INKED = true;</script><script>window.SHIP_MANIFEST=' + json.dumps(man) + ';</script>'
for s in srcs:
    if s == 'babylonjs.loaders.min.js': shutil.copy(src + '/' + s, out + '/' + s); tags += '<script src="%s"></script>' % s + ''.join('<script src="glb_%s.js"></script>' % f[:-4] for f in files); continue
    tags += '<script src="%s"></script>' % s
    shutil.copy(src + '/' + s, out + '/' + s)
for f in ('babylon.inspector-v2.bundle.js', 'babylonjs.materials.min.js', 'babylonjs.addons.min.js'): shutil.copy(src + '/' + f, out + '/' + f)   # loaded on demand (key I)
open(out + '/index.html', 'w').write(head + tags + '\n</body></html>\n')
print(len(files), 'models;', len(srcs), 'scripts;', sum(os.path.getsize(os.path.join(dp, x)) for dp, _, fs in os.walk(out) for x in fs) // 1024, 'KB total')
