// Inked CIC: hardware-independent load figures (draw calls, meshes, triangles, textures, screen redraws, CPU time per frame)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto('http://localhost:' + srv.address().port + '/web/ship3d_babylon/' + (process.env.PAGE || 'cic.html') + '?mission=0&mute=1'); await p.waitForFunction(() => window.CTL_HOST && window.SHIP_BJS && window.CIC && CIC.S, { timeout: 120000 }); await p.waitForTimeout(9000);
  for (const view of ['seat']) {
    await p.keyboard.press('9'); await p.waitForTimeout(3000);
    const r = await p.evaluate(async () => { const B = SHIP_BJS.B, sc = SHIP_BJS.sc, eng = sc.getEngine(), si = new B.SceneInstrumentation(sc); si.captureFrameTime = true; si.captureActiveMeshesEvaluationTime = true; si.captureRenderTime = true;
      const dts = []; let dyn = 0; const tex = sc.textures.filter(t => t.getClassName && t.getClassName() === 'DynamicTexture'), upd = tex.map(t => t.update.bind(t)); tex.forEach((t, i) => { t.update = function () { dyn++; return upd[i].apply(t, arguments); }; });
      await new Promise(res => setTimeout(res, 4000)); const fr = si.frameTimeCounter, draw = si.drawCallsCounter;
      const act = sc.getActiveMeshes(), tris = act.data.slice(0, act.length).reduce((a, m) => a + (m.getTotalIndices ? m.getTotalIndices() / 3 * (m.instances ? 1 : 1) : 0), 0);
      let texBytes = 0; for (const t of sc.textures) { const s = t.getSize && t.getSize(); if (s && s.width) texBytes += s.width * s.height * 4 * 1.33; }
      tex.forEach((t, i) => { t.update = upd[i]; });
      return { drawCalls: draw.lastSecAverage.toFixed(0), activeMeshes: act.length, totalMeshes: sc.meshes.length, enabledMeshes: sc.meshes.filter(m => m.isEnabled()).length, activeTriangles: Math.round(tris), materials: sc.materials.length, textures: sc.textures.length, textureMB: (texBytes / 1048576).toFixed(0),
        dynTextures: tex.length, dynUpdatesPerSec: (dyn / 4).toFixed(1), lights: sc.lights.length, outlined: window.TOON ? TOON.outlined.size : 0, cpuFrameMs: fr.lastSecAverage.toFixed(1), activeMeshEvalMs: si.activeMeshesEvaluationTimeCounter.lastSecAverage.toFixed(2), hwScale: eng.getHardwareScalingLevel(), particles: sc.particleSystems.length, big: [...new Set(sc.materials.flatMap(m => m.getActiveTextures ? m.getActiveTextures() : []))].filter(t => t.getSize && t.getSize().width >= 2048).map(t => t.name.slice(0, 30) + ':' + t.anisotropicFilteringLevel).slice(0, 9), sizes: [...new Set(sc.textures.map(t => t.getSize ? t.getSize().width + 'x' + t.getSize().height : '?'))].join(' ') }; });
    console.log(view, JSON.stringify(r));
  }
  await b.close(); srv.close(); });
