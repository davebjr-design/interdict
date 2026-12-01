// Flip countdown and g-load in the 3D CIC: plot a 3 g dogleg, screenshot the countdown, the flip, and report felt g. node tests/cic3d_flip.js [prefix]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.png': 'image/png' }, pre = process.argv[2] || 'flip';
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('C: ' + m.text().slice(0, 200)); }); await p.goto('http://localhost:' + srv.address().port + '/web/hunt3d.html?mute=1'); await p.waitForFunction(() => window.__ready, { timeout: 90000 }); await p.waitForTimeout(8000);
  const manual = process.argv[3] === 'manual'; await p.evaluate(m => { if (m) CIC3D.A().model.setDoctrine({ flipBrace: 'manual' }); const S = CIC3D.S(), A = CIC3D.A(), a = CIC.P.arena, x = S.player.x, y = S.player.y, mx = x < a / 2 ? 1 : -1; A.order('helm', 'route', 'Route', { pts: [{ x: x + mx * 25, y, g: 1, flip: 3, speed: 'v1', kind: 'turn' }, { x: x + mx * 5, y, g: 1, flip: .25, speed: 'v1', kind: 'stop' }] }); CIC.setTime(2); }, manual);
  const poll = () => p.evaluate(() => CIC.E.flipAhead(CIC3D.S(), 9999));
  const snap = async (name, f) => { const g = await p.evaluate(() => [CIC3D.gFelt(), CIC3D.brace(), document.getElementById('flip3d').innerText.replace(/\n/g, ' | ')]); console.log(name, JSON.stringify(f), g); await p.screenshot({ path: path.join(__dirname, 'shots', pre + '_' + name + '.png') }); };
  let f; for (let t = 0; t < 900; t++) { await p.waitForTimeout(100); f = await poll(); if (f && !f.active && f.g > 2 && f.inSec <= 1.6) break; }
  await p.evaluate(() => CIC.setTime(.25));
  for (let t = 0; t < 400; t++) { await p.waitForTimeout(100); f = await poll(); if (f && !f.active && f.inSec / .25 <= 3.4) { await snap('count', f); break; } }
  for (let t = 0; t < 400; t++) { await p.waitForTimeout(100); f = await poll(); if (f && f.active && f.left / f.dur < .55) { await snap('flip', f); break; } }
  console.log('errors', errs); await b.close(); srv.close(); });
