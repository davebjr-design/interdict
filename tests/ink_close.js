const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = '/home/claude/interdict', types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto('http://localhost:' + srv.address().port + '/web/ship3d_babylon/cic.html?mission=0&mute=1' + (process.env.Q || '')); await p.waitForFunction(() => window.CTL_HOST && window.SHIP_BJS && window.CIC && CIC.S, { timeout: 120000 }); await p.waitForTimeout(9000);
  await p.keyboard.press('9'); await p.waitForTimeout(1500);
  const views = JSON.parse(process.env.VIEWS);
  for (const [name, pos, tgt] of views) {
    const info = await p.evaluate(([pos, tgt]) => { const B = SHIP_BJS.B, sc = SHIP_BJS.sc, c = sc.activeCamera, g = sc.getTransformNodeByName('room:A1'), o = g.getAbsolutePosition(); c.position = new B.Vector3(o.x + pos[0], o.y + pos[1], o.z + pos[2]); c.setTarget(new B.Vector3(o.x + tgt[0], o.y + tgt[1], o.z + tgt[2])); c.fov = .9;
      return CREWANIM.actors.map(a => { const h = a.hips.getAbsolutePosition(), pv = a.pivot.getAbsolutePosition(); return a.who + ' hips ' + [h.x - o.x, h.y - o.y, h.z - o.z].map(v => v.toFixed(2)).join(',') + ' pivot ' + [pv.x - o.x, pv.z - o.z].map(v => v.toFixed(2)).join(','); }); }, [pos, tgt]);
    await p.waitForTimeout(2500); await p.screenshot({ path: '/home/claude/interdict/tests/shots/ink_' + name + '.png' }); console.log(name, JSON.stringify(info));
  }
  await b.close(); srv.close(); });
