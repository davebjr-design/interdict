// Inked CIC rev 2: the room built from hunt/cic_layout.js. Checks the build against the layout and takes screenshots to $OUT (default /tmp/shell).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), out = process.env.OUT || '/tmp/shell', types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png' };
fs.mkdirSync(out, { recursive: true });
let lay = 'ok'; try { execFileSync('node', [path.join(root, 'tools/cic_layout_check.js'), path.join(out, 'plan.svg')]); } catch (e) { lay = String(e.stdout); }
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && !/404|GL Driver|GPU stall|voice_clips|Fetch API/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await p.goto('http://localhost:' + srv.address().port + '/web/ship3d_babylon/cic.html?mute=1'); await p.waitForFunction(() => window.CTL_HOST && window.SHIP_BJS && window.CIC && CIC.S, { timeout: 120000 }); await p.waitForTimeout(12000);
  const res = []; const ok = (n, c, d) => { res.push(!!c); console.log((c ? 'ok    ' : 'FAIL  ') + n + '  ' + JSON.stringify(d)); };
  ok('layout checker passes', lay === 'ok', lay.slice(-300));
  let r = await p.evaluate(() => { const sc = SHIP_BJS.sc, A1 = sc.transformNodes.find(q => q.metadata && q.metadata.room && q.metadata.room.id === 'A1'), n = k => sc.meshes.filter(m => m.name === k || m.name.startsWith(k)).length; return { units: CIC_SHELL.units.length, obs: CIC_SHELL.obs, dome: n('dome'), cornice: n('cornice'), plinth: n('plinth'), kit: n('cickit'), lamps: sc.meshes.filter(m => /^hatchlamp:/.test(m.name)).map(m => m.name), oldHatch: !!SHIP_BJS.slots['hatch:A1p'], ceilDisc: sc.meshes.some(m => m.name === 'ceil' && m.isEnabled() && m.parent && m.parent.metadata && m.parent.metadata.room && m.parent.metadata.room.id === 'A1') }; });
  ok('room shell: dome, cornice, plinth, welded kit, 17 units with collision', r.units === 17 && r.dome >= 1 && r.cornice >= 1 && r.plinth >= 1 && r.kit >= 5 && r.kit <= 40 && r.obs > 20, r);
  ok('both shaft doors carry a PRESS / VACUUM lamp; old shaft hatches and flat ceiling gone', r.lamps.length === 2 && !r.oldHatch && !r.ceilDisc, r);
  r = await p.evaluate(() => { SHIP_HATCHES.set('shaft_L', 'vacuum'); const a = SHIP_HATCHES.get('shaft_L'); SHIP_HATCHES.set('shaft_L', 'press'); return [a, SHIP_HATCHES.get('shaft_L')]; });
  ok('hatch lamp state can be set (VACUUM) and cleared', r[0] === 'vacuum' && r[1] === 'press', r);
  // every model sits inside its own unit's bays (angle) and inside the wall
  r = await p.evaluate(() => { const B = BABYLON, g = SHIP_BJS.sc.transformNodes.find(n => n.metadata && n.metadata.room && n.metadata.room.id === 'A1'), gp = g.getAbsolutePosition(), U = Object.fromEntries(CIC_SHELL.units.map(u => [u.id, u])), bad = [];
    const map = {};   /* stations and engineering are code-built now (2026-12-02): only generated wall units are checked here */ Object.keys(SHIP_BJS.slots).filter(k => /^unit_\w+:/.test(k)).forEach(k => { map[k] = k.split(':')[1]; });
    for (const [slot, uid] of Object.entries(map)) { const s = SHIP_BJS.slots[slot]; if (!s || !s.holder) { bad.push(slot + ': not loaded'); continue; } const u = U[uid]; let a0 = 1e9, a1 = -1e9, rmax = 0;
      s.holder.getChildMeshes().forEach(m => { if (/^p?scr:/.test(m.name)) return; m.computeWorldMatrix(true); m.getBoundingInfo().boundingBox.vectorsWorld.forEach(v => { const x = v.x - gp.x, z = v.z - gp.z; let a = Math.atan2(z, x) * 180 / Math.PI; const ac = (u.a0 + u.a1) / 2; while (a < ac - 180) a += 360; while (a > ac + 180) a -= 360; a0 = Math.min(a0, a); a1 = Math.max(a1, a); rmax = Math.max(rmax, Math.hypot(x, z)); }); });
      if (a0 < u.a0 - .5 || a1 > u.a1 + .5 || rmax > CIC_LAYOUT.room.R + .01) bad.push(slot + ` spans ${a0.toFixed(1)}..${a1.toFixed(1)} (unit ${u.a0}..${u.a1}), reaches ${rmax.toFixed(2)} m`); }
    return bad; });
  ok('every station and wall-unit model stays inside its unit and inside the wall', r.length === 0, r);
  r = await p.evaluate(() => ['pscr:overview', 'pscr:annun', 'scr:tac', 'scr:nav', 'scr:em', 'scr:eng', 'pscr:thrace'].filter(n => !SHIP_BJS.sc.getMeshByName(n)));
  ok('all the room screens are mounted', r.length === 0, r);
  const shot = async (name, pos, tgt) => { await p.evaluate(([pos, tgt]) => { const c = SHIP_BJS.sc.activeCamera, g = SHIP_BJS.sc.transformNodes.find(n => n.metadata && n.metadata.room && n.metadata.room.id === 'A1'), gp = g.getAbsolutePosition(); window.__hold = new BABYLON.Vector3(gp.x + pos[0], gp.y + pos[1], gp.z + pos[2]); c.position = window.__hold.clone(); c.setTarget(new BABYLON.Vector3(gp.x + tgt[0], gp.y + tgt[1], gp.z + tgt[2])); if (!window.__holdObs) window.__holdObs = SHIP_BJS.sc.onBeforeRenderObservable.add(() => { if (window.__hold) c.position.copyFrom(window.__hold); }); }, [pos, tgt]); await p.waitForTimeout(3500); await p.screenshot({ path: out + '/' + name + '.png' }); };
  await shot('1_forward', [0, 1.65, -2.6], [0, 1.6, 4]);
  await shot('2_aft', [0, 1.65, 2.6], [0, 1.4, -4]);
  await shot('3_left_door', [-1.5, 1.6, -.4], [5, 1.2, .6]);
  await shot('4_right_door', [1.5, 1.6, .4], [-5, 1.2, -.6]);
  await shot('5_dome', [0, 1.6, -1.5], [0, 5, 1.2]);
  await shot('6_door_lamp', [4.4, 2.0, .3], [5.6, 1.95, .3]);
  await shot('7_coffee', [-3.6, 2.2, 2.08], [-4.8, 2.25, 2.77]);
  await p.evaluate(() => { window.__hold = null; });
  ok('no page errors', errs.length === 0, errs.slice(0, 5));
  console.log(res.every(Boolean) ? 'ALL OK (shell)' : 'FAILURES'); await b.close(); srv.close(); process.exit(res.every(Boolean) ? 0 : 1);
});
