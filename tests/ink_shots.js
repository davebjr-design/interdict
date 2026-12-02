const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = '/home/claude/interdict', types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = [];
  p.on('pageerror', e => errs.push((e.stack || e.message).split('\n').slice(0, 3).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push('C: ' + m.text().slice(0, 200)); });
  await p.goto('http://localhost:' + srv.address().port + '/web/ship3d_babylon/cic.html?mission=0&mute=1' + (process.env.Q || '')); await p.waitForFunction(() => window.CTL_HOST && window.SHIP_BJS && window.CIC && CIC.S, { timeout: 120000 }); await p.waitForTimeout(9000);
  const shots = (process.env.SHOTS || 'room,seat,f7,f2,f3').split(',');
  for (const s of shots) {
    if (s === 'room') { await p.keyboard.press('9'); await p.waitForTimeout(3000); }
    else if (s === 'seat') { await p.keyboard.press('9'); await p.waitForTimeout(3000); }
    else if (/^f\d$/.test(s)) { await p.keyboard.press('Escape'); await p.waitForTimeout(400); await p.keyboard.press('F' + s.slice(1)); await p.waitForTimeout(3500); }
    else if (s === 'orbit') { await p.keyboard.press('Escape'); await p.keyboard.press('6'); await p.waitForTimeout(3000); }
    await p.screenshot({ path: '/home/claude/interdict/tests/shots/ink_' + s + '.png' });
  }
  const info = await p.evaluate(() => ({ screens: SHIP_BJS.sc.meshes.filter(m => /^p?scr:/.test(m.name) && m.isEnabled()).map(m => m.name), crew: (window.CREWANIM ? CREWANIM.actors.map(a => a.who) : []) }));
  console.log(JSON.stringify(info)); console.log('errors', errs.slice(0, 5)); await b.close(); srv.close(); });
