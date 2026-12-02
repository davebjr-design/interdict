// Inked CIC round 3: tactical console (TACTICAL centre, TARGET ID left, FIRE CONTROL right with wheel pages), main viewer framed by its bezel and decluttered, nav planner on the whole arena. Screenshots to $OUT (default /tmp/r3).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = process.env.OUT || '/tmp/r3', types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png' };
fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && !/404|GL Driver|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await p.goto('http://localhost:' + srv.address().port + '/web/ship3d_babylon/cic.html?mission=0&mute=1'); await p.waitForFunction(() => window.CTL_HOST && window.SHIP_BJS && window.CIC && CIC.S, { timeout: 120000 }); await p.waitForTimeout(10000);
  const res = []; const ok = (n, c, d) => { res.push(!!c); console.log((c ? 'ok    ' : 'FAIL  ') + n + '  ' + JSON.stringify(d)); };
  const zoomed = () => p.evaluate(() => SHIP_BJS.api.zoomed()), waitZ = async (want, ms) => { const t0 = Date.now(); let z; while (Date.now() - t0 < (ms || 20000)) { z = await zoomed(); if (want(z)) return z; await p.waitForTimeout(400); } return z; };
  await p.keyboard.press('Digit9'); await p.waitForTimeout(3000); await p.screenshot({ path: out + '/1_chair.png' });
  await p.keyboard.press('F1'); let z = await waitZ(z => z === 'pscr:overview'); await p.waitForTimeout(5000);
  let r = await p.evaluate(() => { const v = SHIP_BJS.sc.meshes.find(m => m.name === 'pscr:overview'), c = SHIP_BJS.sc.activeCamera; return { frameH: v.metadata.frameH && +v.metadata.frameH.toFixed(2), dist: +BABYLON.Vector3.Distance(c.position, v.getAbsolutePosition()).toFixed(2), hud: document.getElementById('hud').innerText.slice(0, 120) }; });
  ok('F1: main viewer framed by its bezel, compact HUD', z === 'pscr:overview' && r.frameH > 1 && r.dist > 1.5 && !/Drag to look/.test(r.hud), r); await p.screenshot({ path: out + '/2_viewer.png' });
  await p.keyboard.press('F3'); z = await waitZ(z => z === 'scr:tac'); ok('F3: TACTICAL in the middle of the tactical console', z === 'scr:tac', z); await p.waitForTimeout(4500); await p.screenshot({ path: out + '/3_tac.png' });
  await p.keyboard.press('KeyA'); z = await waitZ(z => z && z !== 'scr:tac'); ok('A: TARGET ID on the left', z === 'scr:tid', z); await p.waitForTimeout(3000);
  await p.keyboard.press('KeyD'); await waitZ(z => z === 'scr:tac'); await p.waitForTimeout(2500); await p.keyboard.press('KeyD'); z = await waitZ(z => z === 'scr:fire'); ok('D, D: FIRE CONTROL on the right', z === 'scr:fire', z); await p.waitForTimeout(4000); await p.screenshot({ path: out + '/4_fire.png' });
  await p.mouse.move(640, 360); const pages = [];
  for (let i = 0; i < 4; i++) { await p.mouse.wheel(0, 120); await p.waitForTimeout(700); pages.push(await p.evaluate(() => SHIP_BJS.sc.meshes.find(m => m.name === 'scr:fire').metadata.screen)); if (i === 2) await p.screenshot({ path: out + '/5_probes.png' }); }
  ok('wheel pages FIRE CONTROL > ENGAGE > PAYLOAD > PROBES > FIRE CONTROL', pages.join() === 'engage,payload,probes,fire', pages);
  await p.keyboard.press('F7'); z = await waitZ(z => z === 'scr:nav'); await p.waitForTimeout(4500); await p.screenshot({ path: out + '/6_nav.png' });
  r = await p.evaluate(() => { const reg = (LS.regs && LS.regs.nav) || []; return { zoomed: SHIP_BJS.api.zoomed() }; }); ok('F7: nav planner', r.zoomed === 'scr:nav', r);
  ok('no page errors or painter warnings', !errs.length, errs.slice(0, 4));
  console.log(res.every(Boolean) ? 'ALL OK (round 3)' : 'SOME FAILED'); await b.close(); srv.close(); });
