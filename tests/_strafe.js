const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto('http://localhost:' + srv.address().port + '/web/ship3d_babylon/cic.html?mission=0&mute=1'); await p.waitForFunction(() => window.CTL_HOST && window.SHIP_BJS && window.CIC && CIC.S, { timeout: 120000 }); await p.waitForTimeout(8000);
  const info = () => p.evaluate(() => { const sc = SHIP_BJS.sc, c = sc.activeCamera, f = c.getForwardRay().direction; const W = sc.meshes.find(m => m.name === 'player' || m.name === 'who'); return { rh: sc.useRightHandedSystem, cam: c.name + ':' + c.getClassName(), fwd: [f.x, f.z].map(v => +v.toFixed(2)), pos: [c.position.x, c.position.z].map(v => +v.toFixed(2)), zoom: SHIP_BJS.api.zoomed() }; });
  console.log('start', JSON.stringify(await info()));
  for (const k of ['KeyD', 'KeyA', 'KeyW']) { const a = await info(); await p.keyboard.down(k); await p.waitForTimeout(700); await p.keyboard.up(k); await p.waitForTimeout(400); const z = await info(); console.log(k, 'fwd', a.fwd, 'moved', [z.pos[0] - a.pos[0], z.pos[1] - a.pos[1]].map(v => +v.toFixed(2))); }
  await p.keyboard.press('F3'); await p.waitForTimeout(5000); console.log('after F3', JSON.stringify(await info()));
  await p.keyboard.press('KeyS'); await p.waitForTimeout(3000); console.log('after S', JSON.stringify(await info()));
  for (const k of ['KeyD', 'KeyA']) { const a = await info(); await p.keyboard.down(k); await p.waitForTimeout(700); await p.keyboard.up(k); await p.waitForTimeout(400); const z = await info(); console.log('at station', k, 'fwd', a.fwd, 'moved', [z.pos[0] - a.pos[0], z.pos[1] - a.pos[1]].map(v => +v.toFixed(2)), z.zoom); }
  await b.close(); srv.close(); });
