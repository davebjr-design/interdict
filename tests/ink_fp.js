// Inked CIC first person: start on your feet, sit (9), stand and walk (W), step up to a screen and come back; screenshots of each
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = process.env.OUT || '/tmp/fp', types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png' };
fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:' + srv.address().port + '/web/ship3d_babylon/cic.html?mission=0&mute=1'); await p.waitForFunction(() => window.CTL_HOST && window.SHIP_BJS && window.CIC && CIC.S, { timeout: 120000 }); await p.waitForTimeout(10000);
  const cam = () => p.evaluate(() => { const c = SHIP_BJS.sc.activeCamera; return { name: c.name, y: +c.position.y.toFixed(2), x: +c.position.x.toFixed(2), z: +c.position.z.toFixed(2), rw: SHIP_BJS.sc.getEngine().getRenderWidth() }; });
  const res = []; const ok = (n, c, d) => { res.push(c); console.log((c ? 'ok    ' : 'FAIL  ') + n + '  ' + JSON.stringify(d)); };
  let c = await cam(); const fl = c.y - 1.62; ok('starts on your feet, first person', c.name === 'fp', c); await p.screenshot({ path: out + '/1_feet.png' });
  await p.keyboard.press('9'); await p.waitForFunction(() => { const c = SHIP_BJS.sc.activeCamera.position; return Math.abs(c.x) < .05 && Math.abs(c.z + .75) < .08; }, { timeout: 60000 }).catch(() => 0); c = await cam(); ok('9 sits in the command chair', Math.abs(c.x) < .05 && Math.abs(c.z + .75) < .1 && Math.abs(c.y - fl - 1.4) < .1, c); await p.screenshot({ path: out + '/2_chair.png' });
  await p.keyboard.down('KeyW'); await p.waitForTimeout(2500); await p.keyboard.up('KeyW'); await p.waitForTimeout(1200); await p.waitForTimeout(4000); c = await cam(); ok('W stands up and walks forward', c.z > -.2 && c.y - fl > 1.5, c); await p.screenshot({ path: out + '/3_walked.png' });
  await p.keyboard.press('F7'); await p.waitForTimeout(3500); const z = await p.evaluate(() => SHIP_BJS.api.zoomed()); ok('F7 steps up to the nav screen', z === 'scr:nav', z); await p.screenshot({ path: out + '/4_nav.png' });
  await p.evaluate(() => SHIP_BJS.api.unzoom()); await p.waitForTimeout(8000); c = await cam(); ok('back on your feet after the screen', c.y - fl > 1.55 && c.y - fl < 1.7, c);
  const rings = await p.evaluate(() => SHIP_BJS.sc.meshes.filter(m => (m.name === 'ring' || m.name === 'rib') && m.isEnabled() && m.isVisible && m.parent && m.parent.isEnabled && m.parent.isEnabled()).length); ok('no floor rings or wall ribs', rings === 0, rings);
  ok('no page errors', !errs.length, errs.slice(0, 3));
  console.log(res.every(Boolean) ? 'ALL OK (first person)' : 'SOME FAILED'); await b.close(); srv.close(); });
