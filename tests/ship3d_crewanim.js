// Babylon CIC: retargeted crew animation (Quill own clip, Castellan retargeted). node tests/ship3d_crewanim.js
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/crewanim|rror/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await p.goto('http://localhost:' + srv.address().port + '/web/ship3d_babylon/index.html?mission=0&mute=1'); await p.waitForFunction(() => window.CTL_HOST && window.SHIP_BJS && window.CIC && CIC.S, { timeout: 120000 }); await p.waitForTimeout(9000);
  await p.keyboard.press('9'); await p.waitForTimeout(1500);
  const info = await p.evaluate(() => CREWANIM.actors.map(a => { a.hips.computeWorldMatrix(true); const h = a.hips.getAbsolutePosition(), q = a.pivot.getAbsolutePosition(); return { who: a.who, hips: [h.x, h.y, h.z].map(v => +v.toFixed(2)), pivot: [q.x, q.y, q.z].map(v => +v.toFixed(2)), rootScale: a.root.scaling.x, playing: a.group.isPlaying, ratio: CREWANIM.stats }; }));
  console.log(JSON.stringify(info)); if (info.length !== 2 || !info.every(a => a.playing) || !(info[1].ratio.retargeted >= 1)) { console.log('FAIL: crew not animated / retargeted'); process.exitCode = 1; }
  // close-up camera on the first two stations
  await p.evaluate(() => { const B = SHIP_BJS.B, sc = SHIP_BJS.sc, a = CREWANIM.actors[0].pivot.getAbsolutePosition(), c = sc.activeCamera; const m = CREWANIM.actors[1].pivot.getAbsolutePosition(); const mid = a.add(m).scale(.5); const dir = mid.subtract(new B.Vector3(a.x * .0 + 0, mid.y, a.z * .0 + 0)); c.position = new B.Vector3(mid.x * .45, mid.y + 1.5, mid.z * .45 + 0); c.setTarget(new B.Vector3(mid.x, mid.y + .9, mid.z)); c.fov = .8; });
  await p.waitForTimeout(2500); await p.screenshot({ path: path.join(__dirname, 'shots', 'ca_close.png') });
  console.log(errs.slice(0, 5)); await b.close(); srv.close(); });
