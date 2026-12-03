const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  p.on('console', m => { if (/kit|warn|error/i.test(m.text())) console.log('PAGE', m.text().slice(0, 200)); });
  await p.goto('http://localhost:' + srv.address().port + '/web/ship3d_babylon/cic.html?mute=1'); await p.waitForFunction(() => window.CIC_KITQ, { timeout: 120000 });
  console.log(JSON.stringify(await p.evaluate(() => { const sc = SHIP_BJS.sc; return { perf: sc.meshes.filter(m => m.material && m.material.metadata_metal === 'perf').map(m => m.name + ':' + m.getTotalVertices()), metal: CIC_METAL, rh: sc.useRightHandedSystem, kq: CIC_KITQ, mats: sc.meshes.filter(m => /^panelkq/.test(m.name)).map(m => [m.name, m.material.albedoColor && m.material.albedoColor.toHexString(), m.getTotalVertices(), m.sideOrientation, m.overrideMaterialSideOrientation]) }; })));
  await b.close(); srv.close(); });
