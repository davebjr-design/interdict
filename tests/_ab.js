const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = process.argv[2], types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1430, height: 640 } });
  await p.goto('http://localhost:' + srv.address().port + '/web/ship3d_babylon/cic.html?mute=1&q=high'); await p.waitForFunction(() => window.CIC_SHELL && window.CIC && CIC.S, { timeout: 120000 }); await p.waitForTimeout(12000);
  const shot = async (name, pos, tgt) => { await p.evaluate(([pos, tgt]) => { const c = SHIP_BJS.sc.activeCamera, g = SHIP_BJS.sc.transformNodes.find(n => n.metadata && n.metadata.room && n.metadata.room.id === 'A1'), gp = g.getAbsolutePosition(); window.__h = new BABYLON.Vector3(gp.x + pos[0], gp.y + pos[1], gp.z + pos[2]); c.position = window.__h.clone(); c.setTarget(new BABYLON.Vector3(gp.x + tgt[0], gp.y + tgt[1], gp.z + tgt[2])); if (!window.__o) window.__o = SHIP_BJS.sc.onBeforeRenderObservable.add(() => { if (window.__h) c.position.copyFrom(window.__h); }); }, [pos, tgt]); await p.waitForTimeout(3500); await p.screenshot({ path: out + '_' + name + '.png' }); };
  await shot('wall', [-1.1, 1.6, -1.25], [-5.0, 1.45, -2.2]);
  await shot('door', [-3.6, 1.55, -.2], [-5.6, 1.35, -.05]);
  await shot('near', [-4.25, 1.6, .25], [-5.6, 1.35, -.05]);
  await b.close(); srv.close(); });
