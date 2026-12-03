const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const toasts = []; p.on('console', m => {});
  await p.goto('http://localhost:' + srv.address().port + '/web/ship3d_babylon/cic.html?mission=0&mute=1'); await p.waitForFunction(() => window.CTL_HOST && window.SHIP_BJS && window.CIC && CIC.S, { timeout: 120000 }); await p.waitForTimeout(8000);
  const z = () => p.evaluate(() => SHIP_BJS.api.zoomed());
  for (const fk of ['F5']) { await p.keyboard.press('Escape'); await p.waitForTimeout(1500); await p.keyboard.press(fk); await p.waitForTimeout(4500); const seq = [await z()];
    for (const k of (fk === 'F5' ? ['KeyW', 'KeyS', 'KeyS', 'KeyW'] : ['KeyD', 'KeyD', 'KeyA', 'KeyA', 'KeyA'])) { await p.keyboard.press(k); await p.waitForTimeout(2600); seq.push(k.slice(3) + ':' + await z()); }
    console.log(fk, seq.join('  ')); }
  await b.close(); srv.close(); });
