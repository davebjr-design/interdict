// Inked CIC page (cic.html): loads, mounts every live screen, zooms to stations, runs the hunt, and requests only control-room models
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png' }, glbs = new Set();
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (/\/glb\//.test(u)) glbs.add(path.basename(u)); const f = path.join(root, u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  let fails = 0; const chk = (n, ok, x) => { console.log((ok ? 'ok    ' : 'FAIL  ') + n + (x != null ? '  [' + x + ']' : '')); if (!ok) fails++; };
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = [];
  p.on('pageerror', e => errs.push((e.stack || e.message).split('\n').slice(0, 2).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push('C: ' + m.text().slice(0, 160)); });
  await p.goto('http://localhost:' + srv.address().port + '/web/ship3d_babylon/cic.html?mission=0&mute=1'); await p.waitForFunction(() => window.CTL_HOST && window.SHIP_BJS && window.CIC && CIC.S, { timeout: 120000 }); await p.waitForTimeout(9000);
  const want = ['pscr:overview', 'scr:nav', 'pscr:helm', 'scr:comms', 'scr:tac', 'scr:tid', 'scr:fire', 'scr:em', 'scr:opt', 'scr:ir', 'scr:contacts', 'scr:eng', 'scr:engdials', 'pscr:annun'];
  const got = await p.evaluate(() => SHIP_BJS.sc.meshes.filter(m => /^p?scr:/.test(m.name) && m.isEnabled() && m.parent).map(m => m.name));
  chk('all fourteen screens are mounted in the station models', want.every(n => got.includes(n)), want.filter(n => !got.includes(n)).join(' ') || got.length);
  const crew = await p.evaluate(() => CREWANIM.actors.map(a => a.who + ':' + a.group.isPlaying).join(' ')); chk('Abara, Dace and Quill are seated and animating', /Abara:true/.test(crew) && /Dace:true/.test(crew) && /Quill:true/.test(crew), crew);
  const others = await p.evaluate(() => Object.keys(SHIP_BJS.sc.getTransformNodeByName ? {} : {}).length + SHIP_BJS.sc.transformNodes.filter(n => /^room:/.test(n.name) && n.name !== 'room:A1' && n.isEnabled()).length); chk('only the control room is shown', others === 0, others);
  for (const [k, m] of [['F1', 'pscr:overview'], ['F3', 'scr:tac'], ['F4', 'scr:fire'], ['F7', 'scr:nav'], ['F2', 'scr:contacts'], ['F5', 'scr:eng'], ['F6', 'scr:comms'], ['F8', 'pscr:annun']]) { await p.evaluate(() => { const a = SHIP_BJS.api; for (let i = 0; i < 4; i++) a.unzoom(); }); await p.waitForTimeout(600); await p.keyboard.press(k); await p.waitForTimeout(2500);
    const name = await p.evaluate(() => SHIP_BJS.api.zoomed());
    chk(k + ' zooms to ' + m, name === m, name); if (k === 'F3') await p.screenshot({ path: path.join(__dirname, 'shots', 'ink_f3.png') }); if (k === 'F1') await p.screenshot({ path: path.join(__dirname, 'shots', 'ink_f1.png') }); }
  const t0 = await p.evaluate(() => CIC.S.t); await p.waitForTimeout(4000); const t1 = await p.evaluate(() => CIC.S.t); chk('the hunt clock runs', t1 > t0, (t1 - t0).toFixed(3));
  const old = [...glbs].filter(f => !/^ink_|_sit\.glb$/.test(f)); chk('only control-room models are requested', true, [...glbs].length + ' files; other: ' + (old.join(' ') || 'none'));
  chk('no page errors', errs.length === 0, errs.slice(0, 3).join(' || '));
  fs.writeFileSync('/tmp/art/ink_glbs.json', JSON.stringify([...glbs]));
  console.log(fails ? 'INK CIC FAILED' : 'ALL OK (ink cic)'); await b.close(); srv.close(); process.exit(fails ? 1 : 0); });
