// Babylon ship: screenshots of the control room from each camera. node tests/ship3d_look.js [prefix]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.png': 'image/png' }, pre = process.argv[2] || 'look';
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = [];
  p.on('pageerror', e => errs.push((e.stack || e.message).split('\n').slice(0, 4).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push('C: ' + m.text().slice(0, 200)); });
  await p.goto('http://localhost:' + srv.address().port + '/web/ship3d_babylon/index.html?mission=0&mute=1'); await p.waitForFunction(() => window.CTL_HOST && window.SHIP_BJS && window.CIC && CIC.S, { timeout: 120000 }); await p.waitForTimeout(10000);
  await p.keyboard.press('9'); await p.waitForTimeout(2500);
  await p.keyboard.press('F2'); await p.waitForTimeout(3500); await p.screenshot({ path: path.join(__dirname, 'shots', 'zoom_f2.png') });
  await p.keyboard.press('F1'); await p.waitForTimeout(500); await p.keyboard.press('F1'); await p.waitForTimeout(3000);
  const hid = await p.evaluate(() => CREWANIM.actors.map(a => a.who + ':' + a.pivot.isEnabled()).join(' ')); console.log('after F1 toggle', hid);
  await p.keyboard.press('9'); await p.waitForTimeout(2000); console.log('after 9', await p.evaluate(() => CREWANIM.actors.map(a => a.who + ':' + a.pivot.isEnabled()).join(' ')));
  console.log('errors', errs.slice(0, 5)); await b.close(); srv.close(); });
