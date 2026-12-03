// Inked CIC round 4: the home sector (sandbox) and the jump, wide main viewer, coffee station, action stations lighting, contact shadows. Screenshots to $OUT (default /tmp/r5).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = process.env.OUT || '/tmp/r5', types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png' };
fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && !/404|GL Driver|GPU stall|voice_clips|Fetch API/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await p.goto('http://localhost:' + srv.address().port + '/web/ship3d_babylon/cic.html?mute=1'); await p.waitForFunction(() => window.CTL_HOST && window.SHIP_BJS && window.CIC && CIC.S, { timeout: 120000 }); await p.waitForTimeout(12000);
  const res = []; const ok = (n, c, d) => { res.push(!!c); console.log((c ? 'ok    ' : 'FAIL  ') + n + '  ' + JSON.stringify(d)); };
  let r = await p.evaluate(() => { const S = CIC.S, roles = {}; S.an.forEach(a => { roles[a.role || a.kind] = (roles[a.role || a.kind] || 0) + 1; }); return { phase: MISSION.phase, sandbox: S.sandbox, roles, moon: (S.bodies || []).filter(b => b.name === 'moon').length, bar: document.body.innerText.match(/HOME SECTOR[^\n]*/) + '' }; });
  ok('starts in the home sector: 1 moon, 11 asteroids, 1 derelict, 1 target drone, 2 decoys, 1 satellite', r.phase === 'home' && r.sandbox === 'home' && r.moon === 1 && r.roles.asteroid === 11 && r.roles.derelict === 1 && r.roles.drone === 1 && r.roles.decoy === 2 && r.roles.satellite === 1, r);
  const t0 = await p.evaluate(() => CIC.S.t); await p.waitForTimeout(3000); r = await p.evaluate(() => CIC.S.t); ok('the practice clock runs', r > t0, [t0, r]);
  await p.screenshot({ path: out + '/1_home.png' });
  r = await p.evaluate(() => { const v = SHIP_BJS.sc.meshes.find(m => m.name === 'pscr:overview'); return { file: v && v.metadata.console, tex: v && v.material.emissiveTexture.getSize() }; });
  ok('main viewer is the wide three-bay unit with a wide picture', /^viewer#/.test(r.file) && r.tex.width === 1280 && r.tex.height === 720, r);
  r = await p.evaluate(() => ({ coffee: !!SHIP_BJS.sc.meshes.find(m => m.name === 'pscr:thrace'), blobs: SHIP_BJS.sc.meshes.filter(m => m.name === 'blob').length, wall: SHIP_BJS.sc.meshes.filter(m => m.name === 'wallsh').length }));
  ok('coffee station with its THRACE CAFE plate; contact and wall shadows', r.coffee && r.blobs >= 8 && r.wall >= 2, r);
  // look at the coffee station
  await p.evaluate(() => { const c = SHIP_BJS.sc.activeCamera, m = SHIP_BJS.sc.meshes.find(x => x.name === 'pscr:thrace'), q = m.getAbsolutePosition(); const dir = new BABYLON.Vector3(q.x, 0, q.z).normalize(); window.__hold = q.subtract(dir.scale(2.2)).add(new BABYLON.Vector3(0, .9, 0)); c.position = window.__hold.clone(); c.setTarget(q.add(new BABYLON.Vector3(0, .25, 0))); SHIP_BJS.sc.onBeforeRenderObservable.add(() => { if (window.__hold) c.position.copyFrom(window.__hold); }); });
  await p.waitForTimeout(5000); await p.screenshot({ path: out + '/2_coffee.png' }); await p.evaluate(() => { window.__hold = null; });
  // the jump: to the chair, ORDER JUMP from the call radial
  await p.keyboard.press('Digit9'); await p.waitForTimeout(2500); await p.screenshot({ path: out + '/3_chair_viewer.png' });
  r = await p.evaluate(() => { const t = SHIP_BJS.api.radial.tree(); const j = t.find(i => i.lab === 'ORDER JUMP'); const one = t.find(i => i.lab === '1MC'); if (j) j.fn(); return { jump: !!j, mc: one && one.kids.map(k => k.lab).join('/'), phase: MISSION.phase }; });
  ok('seated: ORDER JUMP is on the call radial, and the 1MC holds BRACE and ACTION STATIONS', r.jump && r.phase === 'jumping' && r.mc === 'BRACE/ACTION STATIONS', r);
  await p.waitForFunction(() => MISSION.phase === 'entering' || MISSION.phase === 'running', { timeout: 30000 }).catch(() => 0); await p.keyboard.press('Space'); await p.waitForTimeout(2500);
  r = await p.evaluate(() => ({ phase: MISSION.phase, sandbox: !!CIC.S.sandbox, reals: CIC.S.an.filter(a => a.kind === 'real').length }));
  ok('after the jump: the mission hunt is running', r.phase === 'running' && !r.sandbox && r.reals >= 1, r);
  // action stations
  r = await p.evaluate(async () => { READINESS.set('battle'); await new Promise(res => setTimeout(res, 4000)); const h = SHIP_BJS.sc.getLightByName('h'); return { k: +SHIP_LIGHTS.k.toFixed(2), red: +h.diffuse.r.toFixed(2), green: +h.diffuse.g.toFixed(2) }; });
  ok('action stations: the room goes red', r.k > .5 && r.red > r.green * 1.5, r); await p.screenshot({ path: out + '/4_action_stations.png' });
  r = await p.evaluate(async () => { READINESS.set('watch'); await new Promise(res => setTimeout(res, 4000)); return +SHIP_LIGHTS.k.toFixed(2); }); ok('stand down: working light back', r < .3, r);
  ok('no page errors', !errs.length, errs.slice(0, 4));
  console.log(res.every(Boolean) ? 'ALL OK (round 4)' : 'SOME FAILED'); await b.close(); srv.close(); });
