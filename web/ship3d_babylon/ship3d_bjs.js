'use strict';
/* Interdict 3D ship spine on Babylon.js. Same data as web/ship3d (spec room schedule). Units: 1 = 1 m, Y up = toward the bow.
   Right-handed coordinates so positions match the three.js version. GLB slots come from assets_manifest.json. */
(function () {
  const B = BABYLON, HULL_L = 140, CELL_R = 5, SKIN_R = 7, yOf = x => HULL_L - x;
  const R = [];
  const bay = (id, a, names, radii, extra) => names.forEach((n, k) => R.push(Object.assign({ id: id + (k + 1), name: n, bay: id, xf: a + 1.2 + 3.2 * (k + 1) - 0.3, r: radii[k], h: 2.9 }, extra && extra[k])));
  bay('A', 12, ['Control room (CIC)', "Officer berths + captain's pod", 'Array hall'], [4.8, 5, 3.8], [{ kind: 'cic' }, { kind: 'berths' }, { kind: 'array' }]);
  bay('B', 25.5, ['Mess and galley', 'Junction (airlock off dorsal wall)', 'Utility'], [4.8, 4.0, 3.8], [{ kind: 'mess' }, { kind: 'junction' }, { kind: 'utility' }]);
  R.push({ id: 'T', name: 'Missile hall (bay T)', bay: 'T', xf: 71.6, r: 5, h: 31, kind: 'tubes' });
  bay('C', 74.5, ['Thermal control', 'Sink machinery hall', 'Valve gallery'], [4.8, 4.8, 3.8], [{ kind: 'thermal' }, { kind: 'sink' }, { kind: 'valve' }]);
  R.push({ id: 'D1', name: 'Engineering upper', bay: 'D', xf: 95.8, r: 5, h: 6.0, kind: 'reactor' });
  R.push({ id: 'D2', name: 'Engineering lower', bay: 'D', xf: 101, r: 5, h: 5.6, kind: 'reactor2' });
  R.forEach(r => { r.y = yOf(r.xf); });
  const INK = !!window.CIC_INKED;   // cic.html: the CIC alone, in the inked illustrated style (claude/art-pipeline-cic-stations.md)
  if (INK) { const a1 = R.find(q => q.id === 'A1'), CL = window.CIC_LAYOUT; a1.r = CL ? CL.room.R : 5.6; a1.h = CL ? CL.room.rim : 3.0; }   // Dave 2026-12-02: a little roomier (spec 9.6 m); rim 3.0 m under the dome (hull spec). Source: hunt/cic_layout.js

  const cv = document.getElementById('c'), QP = new URLSearchParams(location.search), QUAL = QP.get('q') || 'auto', eng = new B.Engine(cv, QUAL !== 'low', { preserveDrawingBuffer: !!navigator.webdriver, powerPreference: 'high-performance' }), sc = new B.Scene(eng);   // MSAA off on low; the drawing buffer is only kept for automated screenshots
  sc.useRightHandedSystem = true; sc.clearColor = new B.Color4(.047, .09, .094, 1);
  const hl = new B.HemisphericLight('h', new B.Vector3(0, 1, 0), sc); hl.intensity = .9; hl.groundColor = new B.Color3(.1, .16, .19);
  const dl = new B.DirectionalLight('d', new B.Vector3(-.4, -1, -.5), sc); dl.intensity = .55;
  const pbr = (c, o) => { const m = new B.PBRMaterial('m', sc); m.albedoColor = B.Color3.FromHexString(c); m.metallic = INK ? 0 : (o && o.metal) || .2; m.roughness = INK ? 1 : (o && o.rough) || .75; if (o && o.emit) { m.emissiveColor = B.Color3.FromHexString(o.emit); m.emissiveIntensity = o.ei || .3; } if (o && o.alpha) { m.alpha = o.alpha; m.backFaceCulling = false; } return m; };
  // procedural interior textures (spec palette: dark teal-grey and olive painted steel, warm brass), drawn once on canvases
  function ptex(name, w, h, draw, us, vs) { const t = new B.DynamicTexture(name, { width: w, height: h }, sc, true), g = t.getContext(); draw(g, w, h); t.update(); t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE; t.uScale = us; t.vScale = vs; return t; }
  const rnd = (() => { let q = 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; })();
  const speckle = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { const v = rnd() < .5 ? 0 : 255; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + a * rnd() + ')'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } };
  const floorTex = ptex('floorTex', 512, 512, (g, w, h) => {
    g.fillStyle = '#4a6471'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2500, .06);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = i * 256, y = j * 256; g.fillStyle = (i + j) % 2 ? '#3d5764' : '#587583'; g.fillRect(x + 4, y + 4, 248, 248);
      g.fillStyle = 'rgba(0,0,0,.22)'; for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) { g.beginPath(); g.arc(x + 36 + a * 30, y + 36 + b * 30, 3, 0, 6.3); g.fill(); } }
    g.strokeStyle = '#1b2d36'; g.lineWidth = 6; g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, h); g.moveTo(0, 256); g.lineTo(w, 256); g.stroke();
    g.fillStyle = '#c9a24a'; for (const [x, y] of [[8, 8], [248, 8], [8, 248], [248, 248], [264, 8], [504, 8], [8, 264], [248, 264], [264, 248], [504, 248], [264, 264], [504, 264], [264, 504], [504, 504], [8, 504], [248, 504]]) g.fillRect(x - 2, y - 2, 5, 5); }, 3, 3);
  const wallTex = ptex('wallTex', 512, 512, (g, w, h) => {
    g.fillStyle = '#2d4753'; g.fillRect(0, 0, w, h * .62); g.fillStyle = '#4a5636'; g.fillRect(0, h * .62, w, h * .38); speckle(g, w, h, 6000, .1);
    g.strokeStyle = '#13212a'; g.lineWidth = 4; g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(0, h * .62); g.lineTo(w, h * .62); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
    g.fillStyle = '#8fa3ad'; for (let x = 20; x < w; x += 48) for (const y of [14, h * .62 - 14, h - 14]) { g.beginPath(); g.arc(x, y, 3, 0, 6.3); g.fill(); }
    g.fillStyle = '#c9a24a'; g.fillRect(0, h * .62 - 3, w, 4); g.fillStyle = 'rgba(230,200,60,.9)'; for (let x = 0; x < w; x += 32) g.fillRect(x, h - 10, 16, 8); }, 14, 1);
  // height canvas -> normal map (so plates, seams, rivets and ribs catch the light)
  function normalTex(name, w, h, draw, us, vs, k) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const src = g.getImageData(0, 0, w, h).data;
    const t = new B.DynamicTexture(name, { width: w, height: h }, sc, true), tg = t.getContext(), out = tg.createImageData(w, h), H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), o = (y * w + x) * 4; out.data[o] = (-dx / l * .5 + .5) * 255; out.data[o + 1] = (dy / l * .5 + .5) * 255; out.data[o + 2] = (1 / l * .5 + .5) * 255; out.data[o + 3] = 255; }
    tg.putImageData(out, 0, 0); t.update(); t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE; t.uScale = us; t.vScale = vs; return t;
  }
  const RIV = [[8, 8], [248, 8], [8, 248], [248, 248], [264, 8], [504, 8], [8, 264], [248, 264], [264, 248], [504, 248], [264, 264], [504, 264], [264, 504], [504, 504], [8, 504], [248, 504]];
  const floorBump = normalTex('floorN', 512, 512, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = i * 256, y = j * 256; g.fillStyle = '#909090'; g.fillRect(x + 6, y + 6, 244, 244);
      if ((i + j) % 2) { g.save(); g.beginPath(); g.rect(x + 14, y + 14, 228, 228); g.clip(); g.strokeStyle = '#c8c8c8'; g.lineWidth = 5; for (let d = -256; d < 512; d += 20) { g.beginPath(); g.moveTo(x + d, y); g.lineTo(x + d + 256, y + 256); g.stroke(); g.beginPath(); g.moveTo(x + d + 256, y); g.lineTo(x + d, y + 256); g.stroke(); } g.restore(); }
      else { g.fillStyle = '#505050'; for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) { g.beginPath(); g.arc(x + 36 + a * 30, y + 36 + b * 30, 4, 0, 6.3); g.fill(); } }
      g.strokeStyle = '#2a2a2a'; g.lineWidth = 7; g.strokeRect(x, y, 256, 256); g.strokeStyle = '#b4b4b4'; g.lineWidth = 3; g.strokeRect(x + 9, y + 9, 238, 238); }
    g.fillStyle = '#d8d8d8'; for (const [x, y] of RIV) { g.beginPath(); g.arc(x, y, 5, 0, 6.3); g.fill(); } }, 3, 3, 1.6);
  const WW = 440, WH = 1024, wallTex2 = ptex('wallTex2', WW, WH, (g, w, h) => {
    g.fillStyle = '#2d4753'; g.fillRect(0, 0, w, h * .62); g.fillStyle = '#4a5636'; g.fillRect(0, h * .62, w, h * .38); speckle(g, w, h, 9000, .1);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(46, 70, w - 92, h * .62 - 150); g.fillStyle = 'rgba(0,0,0,.5)'; for (let k = 0; k < 8; k++) g.fillRect(70, h * .18 + k * 30, w - 140, 9);
    g.strokeStyle = '#13212a'; g.lineWidth = 6; g.strokeRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; for (let x = 110; x < w; x += 110) { g.beginPath(); g.moveTo(x, h * .62 + 14); g.lineTo(x, h - 40); g.stroke(); }
    g.fillStyle = '#8fa3ad'; for (let y = 24; y < h; y += 70) for (const x of [14, w - 14]) { g.beginPath(); g.arc(x, y, 4, 0, 6.3); g.fill(); }
    g.fillStyle = '#c9a24a'; g.fillRect(0, h * .62 - 5, w, 10); g.fillStyle = 'rgba(230,200,60,.9)'; for (let x = 0; x < w; x += 40) g.fillRect(x, h - 26, 20, 12); }, 1, 1);
  const wallBump = normalTex('wallN', WW, WH, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a6a6a'; g.fillRect(46, 70, w - 92, h * .62 - 150); g.strokeStyle = '#b0b0b0'; g.lineWidth = 4; g.strokeRect(46, 70, w - 92, h * .62 - 150);
    g.fillStyle = '#383838'; for (let k = 0; k < 8; k++) g.fillRect(70, h * .18 + k * 30, w - 140, 9);
    g.strokeStyle = '#303030'; g.lineWidth = 9; g.strokeRect(0, 0, w, h); g.fillStyle = '#b8b8b8'; g.fillRect(0, h * .62 - 5, w, 10); g.strokeStyle = '#555'; g.lineWidth = 5; for (let x = 110; x < w; x += 110) { g.beginPath(); g.moveTo(x, h * .62 + 14); g.lineTo(x, h - 40); g.stroke(); }
    g.fillStyle = '#f0f0f0'; for (let y = 24; y < h; y += 70) for (const x of [14, w - 14]) { g.beginPath(); g.arc(x, y, 5, 0, 6.3); g.fill(); } }, 1, 1, 2.2);
  const floorM = pbr('#ffffff'), wallM = pbr('#ffffff'), brass = pbr('#c9a24a', { metal: .7, rough: .4 }), steel = pbr(INK ? '#1f3d37' : '#5d7f90', { metal: .5 }), ringM = pbr(INK ? '#a8862e' : '#8fb0bd');
  floorM.albedoTexture = floorTex; floorM.bumpTexture = floorBump; floorM.backFaceCulling = false; floorM.roughness = .92; floorM.metallic = .06; floorM.bumpTexture.level = .55; for (const t of [floorTex, floorBump, wallTex2, wallBump]) t.anisotropicFilteringLevel = 8; wallM.albedoTexture = wallTex2; wallM.bumpTexture = wallBump; wallM.roughness = .75; wallM.metallic = .3;
  
  const cyl = (n, d, h, m, par, x, y, z) => { const c = B.MeshBuilder.CreateCylinder(n, { diameter: d, height: h, tessellation: 48 }, sc); c.material = m; c.parent = par || null; c.position.set(x || 0, y || 0, z || 0); return c; };
  const box = (n, w, h, d, m, par, x, y, z) => { const c = B.MeshBuilder.CreateBox(n, { width: w, height: h, depth: d }, sc); c.material = m; c.parent = par || null; c.position.set(x || 0, y || 0, z || 0); return c; };

  // ---- GLB slots: a procedural placeholder stands until a GLB listed in the manifest exists, then it is swapped in at real size.
  // Each GLB file is loaded once (AssetContainer) and instantiated per slot. opts: { id, ry (yaw), ground (sit on y=0), size (override) }
  let manifest = window.SHIP_MANIFEST || {}; if (!window.SHIP_MANIFEST) try { const xr = new XMLHttpRequest(); xr.open('GET', 'assets_manifest.json', false); xr.send(); manifest = JSON.parse(xr.responseText); } catch (e) { }
  const slots = {}, conts = {};
  const _ci = () => { if (window.CREWANIM && !CREWANIM.ready) CREWANIM.init({ B, sc, container }); };
  function container(file) {
    if (conts[file]) return conts[file];
    const D = window.GLB_DATA && window.GLB_DATA[file];   // hosted page: models are embedded as base64 in script files (no .glb hosting there)
    const noToon = c => { if (!INK) c.materials.forEach(m => { m.metadata_notoon = true; }); return c; };   // Meshy models keep their own PBR look (Dave 2026-12-01): the toon banding and ink are for the procedural props only
    if (D) { const bin = atob(D), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return conts[file] = B.SceneLoader.LoadAssetContainerAsync('file:', new File([u8], file), sc).then(noToon); }
    return conts[file] = B.SceneLoader.LoadAssetContainerAsync('glb/', file, sc).then(noToon);
  }
  const LOCK_LEN = 4.2, LK = window.AIRLOCK ? AIRLOCK.create() : null; let LKV = null;   // spec: 2.8 m round chamber, 4.2 m long, lying radially from the junction wall through the annulus to the dorsal collar (x about 31)
  // ---- collision: solid props register a room-local box (y relative to the room floor); the player is a .32 m disc. Used by keyboard walking, click-to-walk (A* path planner) and spawn.
  const SOLID = new Set(['ink_seat', 'console', 'couch', 'messtable', 'reactor', 'pumptower', 'bunk', 'tubebase', 'galley_range', 'galley_fridge', 'suit_locker', 'captain_bunk', 'captain_desk', 'med_cot', 'head_unit', 'shower_pod', 'washer', 'command_chair', 'dc_locker', 'supply_crate', 'warhead']);
  const SOLIDN = /^(ctframe|pellbase|dais_none|table|hub|lockbench|partition|pump|tank|tube|gallery|tower|net|board|crate|post)$/, PR = .32;
  function addObs(node, hint, isMesh) {
    let n = hint; while (n && !(n.metadata && n.metadata.room)) n = n.parent; if (!n) return; let mn, mx;
    if (isMesh) { node.computeWorldMatrix(true); const bb = node.getBoundingInfo().boundingBox; mn = bb.minimumWorld; mx = bb.maximumWorld; } else { const bb = node.getHierarchyBoundingVectors(true); mn = bb.min; mx = bb.max; }
    const p = n.getAbsolutePosition(), r = n.metadata.room, o = { x0: mn.x - p.x, x1: mx.x - p.x, z0: mn.z - p.z, z1: mx.z - p.z, y0: mn.y - p.y, y1: mx.y - p.y };
    if (o.y1 < .25 || !isFinite(o.x0 + o.x1 + o.z0 + o.z1)) return;
    for (const sx of [-1, 1]) { const dx = sx * (r.r - .7); if (dx > o.x0 - PR - .1 && dx < o.x1 + PR + .1 && 0 > o.z0 - PR - .1 && 0 < o.z1 + PR + .1) { (window.OBS_SKIP = window.OBS_SKIP || []).push(r.id + ':' + (node.name || '?')); return; } }   // never block the shaft door stand-points
    (r.obs = r.obs || []).push(o);
  }
  function slot(key, makeFallback, parent, x, y, z, opts) {
    opts = opts || {}; const id = opts.id || key, root = new B.TransformNode('slot:' + id, sc); root.parent = parent; root.position.set(x || 0, y || 0, z || 0);
    const fb = makeFallback(root); slots[id] = { root, fb, glb: false, key };
    const m = manifest[key]; if (!m) return root;
    if (INK) { let q = parent, ok = false; while (q) { if (q.metadata && q.metadata.room) { ok = q.metadata.room.id === 'A1'; break; } q = q.parent; } if (!ok) return root; }   // the CIC-only build loads no models for the hidden rooms
    container(m.file).then(c => {
      const inst = c.instantiateModelsToScene(n => n, false), top = inst.rootNodes[0], holder = new B.TransformNode('glb:' + id, sc); holder.parent = root; top.parent = holder;
      holder.rotation.y = (opts.ry || 0) + (m.ry || 0); if (opts.rz) holder.rotation.z = opts.rz; if (opts.rx) holder.rotation.x = opts.rx;
      const bb = holder.getHierarchyBoundingVectors(true), ext = bb.max.subtract(bb.min), k = (opts.size || m.size_m) / Math.max(ext.x, ext.y, ext.z, 1e-6);
      holder.scaling.setAll(k); const b2 = holder.getHierarchyBoundingVectors(true), cx = (b2.min.x + b2.max.x) / 2 - root.getAbsolutePosition().x, cz = (b2.min.z + b2.max.z) / 2 - root.getAbsolutePosition().z;
      holder.position.x -= cx; holder.position.z -= cz; holder.position.y -= opts.ground ? b2.min.y - root.getAbsolutePosition().y : ((b2.min.y + b2.max.y) / 2 - root.getAbsolutePosition().y);
      holder.position.y += opts.lift || 0; holder.getChildMeshes().forEach(m => { m.isPickable = false; if (m.material && m.material.getActiveTextures) m.material.getActiveTextures().forEach(t => { if (!(t instanceof B.DynamicTexture)) t.anisotropicFilteringLevel = QUAL === 'low' ? 4 : 8; }); }); fb.setEnabled(false); slots[id].glb = true; slots[id].holder = holder; if (SOLID.has(key)) addObs(holder, root, false); if (opts.onload) opts.onload(holder, root); hud();
    }).catch(e => console.warn('slot ' + id, e));
    return root;
  }
  window.SHIP_BJS = { R, slots, B, sc };

  // ---- hull and shafts
  const hullM = pbr('#05080a', { alpha: .16 }), hull = cyl('hull', SKIN_R * 2, 104, hullM, null, 0, yOf(64), 0);
  const nose = B.MeshBuilder.CreateSphere('nose', { diameter: SKIN_R * 2, slice: .5, segments: 32 }, sc); nose.material = hullM; nose.position.set(0, yOf(12), 0);
  for (const sx of [-1, 1]) cyl('shaft', 1.4, 90, pbr('#7f95a1', { alpha: .5 }), null, sx * CELL_R, yOf(57), 0);
  slot('engine_bell', root => cyl('bellfb', 3.2, 4, pbr('#33566a'), root, 0, 0, 0), null, 0, yOf(141), 0);

  const life = { crew: [], blink: [], pulse: [], glow: [] };   // things animated in the render loop
  const ledM = ['#3fd38a', '#3fd38a', '#f0ab3a', '#f0ab3a', '#ff4a3d', '#ff4a3d', '#3ddbd0', '#3ddbd0'].map((c, k) => { const m = pbr('#101010', { emit: c, ei: 1 }); life.blink.push({ m, c: k >> 1, ph: (k & 1) * 1.9 + k * .37 }); return m; });
  // ---- live hunt behind the station screens: the web/cic3d painters and the hunt engine, with THREE stubbed (see hunt/ctl_bjs.js for the controls)
  const HS = { ok: false, tex: {}, last: {} };
  if (typeof HuntRT !== 'undefined' && window.LS && window.StationAdapter && window.Annunciator) try {
    window.THREE = window.THREE || { CanvasTexture: function (c) { this.image = c; } };
    const E = HuntRT; E.P.secPerMin = 16; E.RULES.visTier = 1; E.RULES.precharge = 1; E.RULES.tubeKinds = 1; /* visibility tiers on in the 3D build */ HS.E = E; HS.S = INK && !/[?&]mission=0/.test(location.search) && E.newSandbox ? E.newSandbox(11) : E.newHunt(7, { entry: 'standard', friendly: true }); HS.A = StationAdapter.create({ engine: E, seed: 7, command: 'tight', preset: 'ambush' }); HS.A.update(HS.S, 0); HS.ANN = Annunciator.create();
    LS.ctx.S = HS.S; LS.ctx.E = E; LS.ctx.A = HS.A; LS.ctx.sel = null; window.CTL_HOST = { E, S: () => HS.S, A: () => HS.A, ANN: () => HS.ANN }; window.CTL_INIT(); HS.ok = true; if (window.AUD) AUD.attach(); if (window.SHIPSYS) { HS.Y = SHIPSYS.create(); if (window.PS) Object.assign(PS.ctx, { S: HS.S, E, A: HS.A, Y: HS.Y, ann: HS.ANN.update({ s: HS.S, model: HS.A.model, E }) }); }
    HS.load = S => { HS.S = S; HS.A = StationAdapter.create({ engine: E, seed: 7, command: 'tight', preset: 'ambush' }); HS.A.update(S, 0); HS.ANN = Annunciator.create(); LS.ctx.S = S; LS.ctx.A = HS.A; LS.ctx.sel = null; LS.ctx.hover = { scr: null, id: null };
      if (LS.ctx.nav) { LS.ctx.nav.draft = []; LS.ctx.nav.sel = null; } if (window.PS) Object.assign(PS.ctx, { S, E, A: HS.A, ann: HS.ANN.update({ s: S, model: HS.A.model, E }) }); };   // swap in a new hunt (the jump out of the home sector)
  } catch (e) { console.warn('hunt init', e); }
  const scrTex = n => HS.tex[n] || (HS.tex[n] = (() => { const o = LS.make(n), tex = new B.DynamicTexture('scr_' + n, o.c, sc, true, B.Texture.TRILINEAR_SAMPLINGMODE, B.Engine.TEXTUREFORMAT_RGBA, false); o.paint(performance.now()); tex.update(false); const m = new B.StandardMaterial('scrM_' + n, sc); m.disableLighting = true; m.emissiveTexture = tex; m.backFaceCulling = false; return { o, tex, m }; })());
  const polar = (g, a, rad, ry0) => { const n = new B.TransformNode('fx', sc); n.parent = g; n.position.set(Math.cos(a) * rad, 0, Math.sin(a) * rad); n.rotation.y = -a + Math.PI / 2 + (ry0 || 0); return n; };   // local z = radial outward, x = tangent
  const SCRN = [['contacts', 'waterfall'], ['tid', 'fire'], ['thermal', 'damage'], ['comms', 'nav']];   // the four CIC stations (fire control replaced track, engage and payload 2026-11-23), left to right
  const SCR_W = .76, SCR_H = .57;   // crewed-station screens: 46% larger than the first pass (.52 x .39)
  function mkScreens(i, top) {
    if (!HS.ok || !top) return;
    SCRN[i].forEach((n, j) => { const t = scrTex(n), p = B.MeshBuilder.CreatePlane('scr:' + n, { width: SCR_W, height: SCR_H, sideOrientation: B.Mesh.DOUBLESIDE }, sc); p.material = t.m; p.parent = top; p.position.set(j ? .2 : -.58, window.SCR_Y == null ? .3 : window.SCR_Y, window.SCR_Z == null ? .06 : window.SCR_Z); p.rotation.set(window.SCR_RX == null ? .17 : window.SCR_RX, Math.PI + (j ? .1 : -.1), Math.PI); p.metadata = { screen: n, station: i, sh: SCR_H }; p.isPickable = true; });
  }
  // passive monitors: read-only wall screens fed by PS painters (annunciator, helm, power, stores, crew, probes)
  const pTex = n => HS.tex[n] || (HS.tex[n] = (() => { const o = PS.make(n), tex = new B.DynamicTexture('pscr_' + n, o.c, sc, true, B.Texture.TRILINEAR_SAMPLINGMODE, B.Engine.TEXTUREFORMAT_RGBA, false); o.paint(performance.now()); tex.update(false); const m = new B.StandardMaterial('pscrM_' + n, sc); m.disableLighting = true; m.emissiveTexture = tex; m.backFaceCulling = false; return { o, tex, m, passive: true }; })());
  function mkPassive(g, n, a, rad, y, w) {
    const nd = polar(g, a, rad), h = w * .75, fr = box('pbezel', w + .1, h + .1, .06, pbr('#0c1418', { metal: .6, rough: .4 }), nd, 0, y, .06); fr.isPickable = false;
    const p = B.MeshBuilder.CreatePlane('pscr:' + n, { width: w, height: h }, sc); p.material = pTex(n).m; p.parent = nd; p.position.set(0, y, -.01); p.rotation.set(0, 0, Math.PI); p.metadata = { screen: n, passive: true, station: -1, sh: h }; p.isPickable = true;
    g.metadata.segAdd(a, [fr, p]); }
  // the Command view wall (docs/command_experience.md): a round overview scope with the six station tiles under it, centred on the front wall of the control room
  function mkOverview(g) {
    const a = Math.PI / 2, nd = polar(g, a, 4.62), ringMat = pbr('#0c1418', { metal: .7, rough: .35 });
    const bz = B.MeshBuilder.CreateTorus('obezel', { diameter: 2.0, thickness: .09, tessellation: 64 }, sc); bz.material = ringMat; bz.parent = nd; bz.position.set(0, 1.78, .06); bz.rotation.x = Math.PI / 2; bz.isPickable = false;
    const gl = B.MeshBuilder.CreateTorus('oglow', { diameter: 2.12, thickness: .03, tessellation: 64 }, sc); gl.material = pbr('#101010', { emit: '#3ddbd0', ei: 1.2 }); gl.parent = nd; gl.position.set(0, 1.78, .05); gl.rotation.x = Math.PI / 2; gl.isPickable = false; life.glow.push({ m: gl.material, lo: .5, hi: 1.3, sp: .9 });
    const d = B.MeshBuilder.CreateDisc('pscr:overview', { radius: .96, tessellation: 64, sideOrientation: B.Mesh.DOUBLESIDE }, sc); d.material = pTex('overview').m; d.parent = nd; d.position.set(0, 1.78, -.01); d.rotation.set(0, 0, 0); d.scaling.x = -1; d.metadata = { screen: 'overview', passive: true, station: -1, sh: 1.92, fit: 1.3 }; d.isPickable = true;
    const tb = box('tbezel', 3.1, .55, .06, ringMat, nd, 0, .44, .06); tb.isPickable = false;
    const tl = B.MeshBuilder.CreatePlane('pscr:tiles', { width: 3.0, height: .5, sideOrientation: B.Mesh.DOUBLESIDE }, sc); tl.material = pTex('tiles').m; tl.parent = nd; tl.position.set(0, .44, -.01); tl.rotation.set(0, 0, Math.PI); tl.metadata = { screen: 'tiles', passive: true, station: -1, sh: .5 }; tl.isPickable = true;
    g.metadata.segAdd(a, [bz, gl, d, tb, tl]); }
  const roomG = {};
  const crewSlot = (g, id, x, z, ry, lift) => slot('crew', rt => B.MeshBuilder.CreateCapsule('cfb', { radius: .22, height: 1.2 }, sc), g, x, 0, z, { id, ry, ground: true, lift: lift || 0, onload: h => life.crew.push({ h, ph: Math.random() * 6.3 }) });
  // ---- set dressing helpers (all cosmetic): ladders, netted supply shelves, bunk pods, head fixtures
  const matC = {}, cm = (c, o) => matC[c + (o ? JSON.stringify(o) : '')] || (matC[c + (o ? JSON.stringify(o) : '')] = pbr(c, o));
  const netTex = ptex('netTex', 128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(190,205,200,.85)'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, h); g.moveTo(0, i * 16); g.lineTo(w, i * 16); g.stroke(); } }, 6, 4);
  netTex.hasAlpha = true;
  const netM = new B.StandardMaterial('netM', sc); netM.diffuseTexture = netTex; netM.useAlphaFromDiffuseTexture = true; netM.emissiveColor = new B.Color3(.45, .5, .48); netM.backFaceCulling = false; netM.specularColor = B.Color3.Black();
  const CRATE = ['#6b7a3a', '#8a6a3a', '#4f6f86', '#b5543a', '#7d8a8f', '#c9a24a'];
  function ladder(g, x, y0, z, L, ry) {   // vertical ladder, rails along local y, rungs along z; yaw ry
    const ms = [], rm = cm('#b9c2c6', { metal: .8, rough: .35 });
    for (const s of [-1, 1]) { const r = B.MeshBuilder.CreateBox('rail', { width: .05, height: L, depth: .05 }, sc); r.position.set(0, L / 2, s * .28); ms.push(r); }
    for (let y = .25; y < L; y += .3) { const r = B.MeshBuilder.CreateBox('rung', { width: .04, height: .04, depth: .56 }, sc); r.position.set(0, y, 0); ms.push(r); }
    const m = B.Mesh.MergeMeshes(ms, true); m.name = 'ladder'; m.material = rm; m.parent = g; m.position.set(x, y0, z); m.rotation.y = ry || 0; m.isPickable = false; return m;
  }
  function shelf(g, cx, cy, cz, rot) {   // netted supply rack: 4 posts, 4 boards, crates, netting over the open face (+local x)
    const n = new B.TransformNode('shelf', sc); n.parent = g; n.position.set(cx, cy, cz); n.rotation.y = rot || 0; const L = 3.0, W = 1.5, H = 2.4, fm = cm('#8f9ea6', { metal: .7, rough: .4 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) box('post', .06, H, .06, fm, n, a * L / 2, 0, b * W / 2).isPickable = false;
    for (let k = 0; k < 4; k++) { const y = -H / 2 + k * (H / 3); box('board', L, .05, W, fm, n, 0, y, 0).isPickable = false;
      if (k < 3) for (let q = 0; q < 3; q++) { const w = .55 + rnd() * .35, hh = .3 + rnd() * .3, d = .5 + rnd() * .5; box('crate', w, hh, d, cm(CRATE[(k * 3 + q + Math.abs(cx * 7 | 0)) % 6], { rough: .8, metal: .1 }), n, -L / 2 + .55 + q * 1.0, y + .025 + hh / 2, (rnd() - .5) * (W - d)).isPickable = false; } }
    const net = B.MeshBuilder.CreatePlane('net', { width: W, height: H, sideOrientation: B.Mesh.DOUBLESIDE }, sc); net.material = netM; net.parent = n; net.position.x = L / 2 + .02; net.rotation.y = Math.PI / 2; net.isPickable = false;
  }
  const bunkPod = (g, wx, cy, wz) => {   // 8 racks: 4 high x 2 columns (rack length runs fore-aft in the hall), mattress slab in a steel frame, curtain on the aisle side
    const n = new B.TransformNode('pod', sc); n.parent = g; n.position.set(wx, cy, wz); n.rotation.y = -Math.PI / 2; const s = wx > 0 ? 1 : -1, fm = cm('#8f9ea6', { metal: .7, rough: .4 });
    for (let c = 0; c < 2; c++) for (let k = 0; k < 4; k++) { const x = (c ? 1 : -1) * .97, y = k * .8;
      box('rackframe', 1.9, .06, .8, fm, n, x, y, 0).isPickable = false;
      box('mattress', 1.8, .14, .7, cm(['#3b5a6b', '#6b4a3a', '#4a5636'][(c + k) % 3], { rough: .95, metal: 0 }), n, x, y + .1, 0).isPickable = false;
      box('curtain', 1.9, .5, .03, cm('#2f3a40', { rough: .95, metal: 0 }), n, x, y + .38, s * .4).isPickable = false; }
    for (const px of [-1.95, 0, 1.95]) box('rackpost', .06, 3.3, .06, fm, n, px, 1.45, -s * .4).isPickable = false;
  };
  const face = a => Math.atan2(-Math.cos(a), -Math.sin(a));   // yaw that turns a +z-facing model toward the room centre from polar angle a
  const lockM = pbr('#2d4753', { metal: .3, rough: .7, alpha: .22 }); lockM.backFaceCulling = false;
  function galley(g) {   // the galley crescent along the forward wall of the mess: cold stores, ranges, a prep counter and a crate stack
    [['galley_fridge', .85, 1.9, 'gfridge0'], ['galley_fridge', 1.12, 1.9, 'gfridge1'], ['galley_range', 1.45, 1.5, 'grange0'], ['galley_range', 1.85, 1.5, 'grange1'], ['galley_range', 2.25, 1.5, 'gprep'], ['supply_crate', 2.6, 1.0, 'gcrate']]
      .forEach(([k, a, size, id]) => slot(k, rt => box('gfb', size * .7, k === 'galley_fridge' ? 1.9 : 1.0, .7, steel, rt, 0, k === 'galley_fridge' ? .95 : .5, 0), g, Math.cos(a) * 4.3, 0, Math.sin(a) * 4.3, { id, ry: face(a), ground: true, size })); }
  function airlock(g, r) {   // boarding lock off the dorsal (-z) wall: 2.8 m round chamber lying radially through the annulus to the collar, six suit lockers, bench, inner and outer iris doors, status lamps, soft-dock tube
    const len = LOCK_LEN, zc = -(r + len / 2), zo = -(r + len), tub = B.MeshBuilder.CreateCylinder('lock', { diameter: 2.8, height: len, tessellation: 40, sideOrientation: B.Mesh.DOUBLESIDE }, sc);
    tub.material = lockM; tub.parent = g; tub.position.set(0, 1.0, zc); tub.rotation.x = Math.PI / 2; tub.isPickable = false;
    const dk = box('lockdeck', 1.96, .1, len, floorM, g, 0, -.05, zc); dk.metadata = { floor: 'B2' };
    for (let k = 0; k < 3; k++) for (const sx of [-1, 1]) slot('suit_locker', rt => box('lkfb', .6, 2.0, .6, pbr('#5d7f90'), rt, 0, 1.0, 0), g, sx * .74, 0, -(r + .7 + k * .85), { id: 'suit' + k + (sx < 0 ? 'p' : 's'), ry: sx < 0 ? Math.PI / 2 : -Math.PI / 2, ground: true, size: 2.0 });
    box('lockbench', 1.2, .45, .4, steel, g, 0, .22, zo + .45).isPickable = false;
    const gate = B.MeshBuilder.CreateTorus('lockgate', { diameter: 2.0, thickness: .12, tessellation: 40 }, sc); gate.material = brass; gate.parent = g; gate.position.set(0, 1.0, -(r - .02)); gate.rotation.x = Math.PI / 2; gate.isPickable = false;
    const disc = (nm, d, z, m) => { const q = B.MeshBuilder.CreateCylinder(nm, { diameter: d, height: .1, tessellation: 40 }, sc); q.material = m; q.parent = g; q.position.set(0, 1.0, z); q.rotation.x = Math.PI / 2; q.isPickable = false; return q; };
    const idoor = disc('lockidoor', 1.88, -(r - .02), pbr('#3c4f59', { metal: .6, rough: .45 })), odoor = disc('lockodoor', 1.22, zo + .1, pbr('#2c3a42', { metal: .6, rough: .5 }));
    slot('airlock_door', rt => { const d = B.MeshBuilder.CreateTorus('door', { diameter: 1.3, thickness: .12 }, sc); d.material = brass; d.parent = rt; d.rotation.x = Math.PI / 2; return d; }, g, 0, 1.0, zo + .05, { id: 'lockouter', ry: 0, size: 1.3 });
    // dorsal collar: fairing neck through the skin, 2.2 m yellow-black hazard ring, brass bolts
    const fair = B.MeshBuilder.CreateCylinder('lockfair', { diameter: 3.2, height: 1.4, tessellation: 32 }, sc); fair.material = pbr('#222e35', { metal: .6, rough: .45 }); fair.parent = g; fair.rotation.x = Math.PI / 2; fair.position.set(0, 1.0, zo + .7); fair.isPickable = false;
    const hazT = ptex('haz', 256, 32, (c, w, h) => { c.fillStyle = '#e0b020'; c.fillRect(0, 0, w, h); c.fillStyle = '#16181a'; for (let x = -h; x < w; x += 32) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 16, h); c.lineTo(x + 16 + h, 0); c.lineTo(x + h, 0); c.fill(); } }), hazM = new B.StandardMaterial('hazM', sc); hazM.diffuseTexture = hazT; hazM.specularColor = new B.Color3(.1, .1, .1);
    const col = B.MeshBuilder.CreateTorus('lockcollar', { diameter: 2.4, thickness: .3, tessellation: 48 }, sc); col.material = hazM; col.parent = g; col.rotation.x = Math.PI / 2; col.position.set(0, 1.0, zo - .02); col.isPickable = false;
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, bolt = B.MeshBuilder.CreateCylinder('colbolt', { diameter: .09, height: .06, tessellation: 8 }, sc); bolt.material = brass; bolt.parent = g; bolt.rotation.x = Math.PI / 2; bolt.position.set(Math.cos(a) * 1.2, 1.0 + Math.sin(a) * 1.2, zo - .18); bolt.isPickable = false; }
    // status lamps over the inner gate (inner, cycle, outer)
    const lamp = x => { const q = B.MeshBuilder.CreateBox('locklamp', { width: .16, height: .16, depth: .05 }, sc); const m = new B.StandardMaterial('lockLampM', sc); m.disableLighting = true; m.emissiveColor = new B.Color3(.1, .1, .1); q.material = m; q.parent = g; q.position.set(x, 2.25, -(r + .1)); q.isPickable = false; return m; };
    // soft-dock tube (telescopes out along -z) and the mated hull
    const tubeN = new B.TransformNode('locktube', sc); tubeN.parent = g; tubeN.position.set(0, 1.0, zo); const tm = pbr('#3a4a52', { metal: .5, rough: .6 });
    const tcy = B.MeshBuilder.CreateCylinder('lockbellows', { diameter: 1.9, height: 6, tessellation: 32, sideOrientation: B.Mesh.DOUBLESIDE }, sc); tcy.material = tm; tcy.parent = tubeN; tcy.rotation.x = Math.PI / 2; tcy.position.z = -3; tcy.isPickable = false;
    for (let i = 1; i <= 6; i++) { const rg = B.MeshBuilder.CreateTorus('lockrib', { diameter: 1.95, thickness: .07, tessellation: 32 }, sc); rg.material = brass; rg.parent = tubeN; rg.rotation.x = Math.PI / 2; rg.position.z = -i + .5; rg.isPickable = false; }
    tubeN.scaling.z = .001;
    const vesN = new B.TransformNode('lockvessel', sc); vesN.parent = g; const vm = pbr('#44525c', { metal: .6, rough: .5 }); const hullV = B.MeshBuilder.CreateCylinder('vhull', { diameter: 4.6, height: 12, tessellation: 32 }, sc); hullV.material = vm; hullV.parent = vesN; hullV.rotation.z = Math.PI / 2; hullV.position.z = -2.3; hullV.isPickable = false;
    const vcol = B.MeshBuilder.CreateTorus('vcollar', { diameter: 2.4, thickness: .3, tessellation: 40 }, sc); vcol.material = hazM; vcol.parent = vesN; vcol.rotation.x = Math.PI / 2; vcol.isPickable = false; vesN.setEnabled(false);
    for (const i of [17, 18]) g.metadata.segs[i].items.forEach(m => { m.isVisible = false; });   // open the bulkhead where the lock joins
    LKV = { idoor, odoor, tubeN, vesN, vm, lI: lamp(-.3), lC: lamp(0), lO: lamp(.3), r, ci: 1, co: 1 };
  }
  // ---- control room fit-out (pass 3): ceiling collar, command dais, chart table with Abara's locked drawer, Pell's pedestal, brace points (rails, belts, handholds) tagged for the brace system
  const hazTex = ptex('hazTex', 128, 32, (g, w, h) => { g.fillStyle = '#e8c23a'; g.fillRect(0, 0, w, h); g.fillStyle = '#141414'; for (let x = -h; x < w; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, h); g.lineTo(x + 16 + h, 0); g.lineTo(x + h, 0); g.closePath(); g.fill(); } }, 1, 1);
  const hazM = new B.StandardMaterial('hazM', sc); hazM.diffuseTexture = hazTex; hazM.emissiveColor = new B.Color3(.18, .15, .03); hazM.specularColor = B.Color3.Black();
  const chartTex = ptex('chartTex', 512, 320, (g, w, h) => { g.fillStyle = '#cfc7a8'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1800, .06); g.strokeStyle = 'rgba(40,60,70,.35)'; g.lineWidth = 1; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = 'rgba(30,50,60,.6)'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.arc(150, 170, i * 46, 0, 7); g.stroke(); } g.strokeStyle = '#a8321f'; g.lineWidth = 3; g.beginPath(); g.moveTo(150, 170); g.lineTo(330, 80); g.lineTo(440, 120); g.stroke(); g.fillStyle = '#a8321f'; for (const [x, y] of [[330, 80], [440, 120]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } g.fillStyle = '#1b3a52'; g.font = 'bold 14px monospace'; g.fillText('DRIFT 1.4', 20, 24); g.fillText('SECTOR CHART', 360, 300); }, 1, 1);
  const chartM = new B.StandardMaterial('chartM', sc); chartM.diffuseTexture = chartTex; chartM.specularColor = B.Color3.Black(); chartM.emissiveColor = new B.Color3(.12, .12, .1);
  const ceilTex = ptex('ceilTex', 256, 256, (g, w, h) => { g.fillStyle = '#26363e'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, .08); g.strokeStyle = '#0e171c'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#c9a24a'; for (const [x, y] of [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14]]) g.fillRect(x - 3, y - 3, 6, 6); }, 1, 1);
  const ceilM = pbr('#ffffff', { metal: .3, rough: .7 }); ceilM.albedoTexture = ceilTex;
  if (INK) {   // repaint the room's surfaces as flat, inked illustration: hard-edged fills, ink seams, painted wear, no photographic noise and no bump maps
    const R2 = (() => { let q = 11; return () => (q = (q * 16807) % 2147483647) / 2147483647; })(), INKC = '#071210';
    const paint = (t, fn) => { const sz = t.getSize(), g = t.getContext(); g.clearRect(0, 0, sz.width, sz.height); fn(g, sz.width, sz.height); t.update(); };
    const rivet = (g, x, y, r) => { g.fillStyle = INKC; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); g.fillStyle = '#4f7f74'; g.beginPath(); g.arc(x - r * .3, y - r * .3, r * .38, 0, 6.3); g.fill(); };
    const drips = (g, x0, x1, y0, y1, n, c, a) => { g.strokeStyle = c; g.globalAlpha = a; for (let i = 0; i < n; i++) { const x = x0 + R2() * (x1 - x0), y = y0 + R2() * (y1 - y0) * .4, L = 20 + R2() * (y1 - y0) * .5; g.lineWidth = 2 + R2() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R2() - .5) * 6, y + L); g.stroke(); } g.globalAlpha = 1; };
    const scuffs = (g, w, h, n, c, a) => { g.strokeStyle = c; g.globalAlpha = a; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = R2() * w, y = R2() * h, l = 8 + R2() * 30, an = R2() * 6.3; g.lineWidth = 2 + R2() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); } g.globalAlpha = 1; };
    paint(floorTex, (g, w, h) => { g.fillStyle = INKC; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = i * 256 + 7, y = j * 256 + 7, s2 = 242; g.fillStyle = (i + j) % 2 ? '#1d3934' : '#234640'; g.fillRect(x, y, s2, s2);
        g.fillStyle = '#2f5c54'; g.fillRect(x, y, s2, 5); g.fillRect(x, y, 5, s2); g.fillStyle = '#132824'; g.fillRect(x, y + s2 - 6, s2, 6); g.fillRect(x + s2 - 6, y, 6, s2);
        for (const [rx, ry] of [[16, 16], [s2 - 16, 16], [16, s2 - 16], [s2 - 16, s2 - 16]]) rivet(g, x + rx, y + ry, 6);
        g.strokeStyle = '#173129'; g.lineWidth = 3; for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(x + 40, y + k * s2 / 6); g.lineTo(x + s2 - 40, y + k * s2 / 6); g.stroke(); } }
      scuffs(g, w, h, 70, '#4d8174', .45); scuffs(g, w, h, 18, '#6b4424', .35);
      g.fillStyle = '#c9a24a'; for (const [x, y] of [[256, 256], [256, 0], [0, 256], [0, 0]]) { g.fillRect(x - 9, y - 9, 18, 18); g.strokeStyle = INKC; g.lineWidth = 3; g.strokeRect(x - 9, y - 9, 18, 18); } });
    paint(wallTex2, (g, w, h) => { const m = h * .62; g.fillStyle = '#204a43'; g.fillRect(0, 0, w, m); g.fillStyle = '#16332e'; g.fillRect(0, m, w, h - m);
      g.fillStyle = '#183b35'; g.fillRect(44, 66, w - 88, m - 140); g.strokeStyle = INKC; g.lineWidth = 6; g.strokeRect(44, 66, w - 88, m - 140);
      g.fillStyle = '#2c5e55'; g.fillRect(50, 72, w - 100, 6); g.fillStyle = '#0f2723'; for (let k = 0; k < 7; k++) g.fillRect(74, h * .17 + k * 32, w - 148, 10);
      drips(g, 30, w - 30, 0, m, 9, '#7a4422', .32); drips(g, 20, w - 20, m, h, 6, '#5c3a1f', .3); scuffs(g, w, h, 30, '#4f8a7c', .35);
      g.fillStyle = '#c9a24a'; g.fillRect(0, m - 9, w, 18); g.fillStyle = '#e8c35a'; g.fillRect(0, m - 9, w, 4); g.strokeStyle = INKC; g.lineWidth = 5; g.beginPath(); g.moveTo(0, m - 10); g.lineTo(w, m - 10); g.moveTo(0, m + 10); g.lineTo(w, m + 10); g.stroke();
      g.lineWidth = 4; for (let x = 110; x < w; x += 110) { g.beginPath(); g.moveTo(x, m + 26); g.lineTo(x, h - 52); g.stroke(); }
      for (let y = 30; y < h; y += 72) for (const x of [16, w - 16]) rivet(g, x, y, 6);
      for (let x = 0; x < w; x += 44) { g.fillStyle = '#e0b02a'; g.beginPath(); g.moveTo(x, h - 36); g.lineTo(x + 22, h - 36); g.lineTo(x + 10, h - 14); g.lineTo(x - 12, h - 14); g.fill(); }
      g.strokeStyle = INKC; g.lineWidth = 4; g.strokeRect(0, h - 38, w, 26); g.lineWidth = 9; g.strokeRect(0, 0, w, h);
      g.fillStyle = 'rgba(215,227,234,.55)'; g.fillRect(70, m - 52, 34, 22); g.fillRect(112, m - 52, 12, 22); g.fillRect(132, m - 52, 50, 8); g.fillRect(132, m - 38, 30, 8); });
    paint(ceilTex, (g, w, h) => { g.fillStyle = '#132824'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a3530'; g.fillRect(14, 14, w - 28, h - 28); g.strokeStyle = INKC; g.lineWidth = 7; g.strokeRect(4, 4, w - 8, h - 8); g.lineWidth = 3; g.strokeRect(14, 14, w - 28, h - 28);
      for (const [x, y] of [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]]) rivet(g, x, y, 5); scuffs(g, w, h, 10, '#3f7468', .35); });
    floorM.bumpTexture = null; wallM.bumpTexture = null;
  }
  const lampM = pbr('#101010', { emit: '#bfe6ff', ei: .9 });
  function cicDress(g, r, h) {
    const BP = g.metadata.brace = [];   // brace points: { x, z, y, type, seat? } in room-local metres
    // ceiling collar: 24 panels between the console ring and the wall, each tied to its wall segment so it fades with it; a lamp strip in each
    if (!INK) for (let i = 0; i < 24; i++) { const a = (i + .5) * 2 * Math.PI / 24, rr = r - .75, pn = box('ceil', 1.15, .08, 1.5, ceilM, g, Math.cos(a) * rr, h - .05, Math.sin(a) * rr); pn.rotation.y = -a + Math.PI / 2; pn.isPickable = false;
      const ln = box('ceillamp', .7, .03, .12, lampM, g, Math.cos(a) * (rr - .1), h - .1, Math.sin(a) * (rr - .1)); ln.rotation.y = -a + Math.PI / 2; ln.isPickable = false; (g.metadata.ceil = g.metadata.ceil || []).push(pn, ln); }
    life.glow.push({ m: lampM, lo: .7, hi: 1.0, sp: .3 });
    // pipe and cable runs high on the wall
    if (!INK) for (const [yy, d, c] of [[h - .28, .07, '#7f95a1'], [h - .16, .05, '#a8321f'], [h - .4, .045, '#c9a24a']]) { const t = B.MeshBuilder.CreateTorus('pipe', { diameter: (r - .12) * 2, thickness: d, tessellation: 72 }, sc); t.material = pbr(c, { metal: .6, rough: .4 }); t.parent = g; t.position.y = yy; t.isPickable = false; }
    // command dais under the chair: a low round step with a compass inlay and a lit edge
    { const dm = pbr('#ffffff', { metal: .35, rough: .6 }); dm.albedoTexture = ptex('daisTex', 256, 256, (q, w, hh) => { q.fillStyle = '#2b3f49'; q.fillRect(0, 0, w, hh); speckle(q, w, hh, 2000, .1); q.strokeStyle = '#c9a24a'; q.lineWidth = 3; q.beginPath(); q.arc(128, 128, 112, 0, 7); q.stroke(); q.beginPath(); q.arc(128, 128, 70, 0, 7); q.stroke(); for (let d = 0; d < 360; d += 30) { const an = d * Math.PI / 180; q.beginPath(); q.moveTo(128 + Math.cos(an) * 70, 128 + Math.sin(an) * 70); q.lineTo(128 + Math.cos(an) * 112, 128 + Math.sin(an) * 112); q.stroke(); } q.fillStyle = '#c9a24a'; q.beginPath(); q.moveTo(128, 8); q.lineTo(138, 40); q.lineTo(118, 40); q.closePath(); q.fill(); }, 1, 1);
      const dais = cyl('dais', 3.0, .14, dm, g, 0, .07, INK ? -.55 : -.9); dais.isPickable = false; const edge = B.MeshBuilder.CreateTorus('daisedge', { diameter: 3.0, thickness: .04, tessellation: 64 }, sc); edge.material = pbr('#101010', { emit: '#e0a020', ei: .9 }); edge.parent = g; edge.position.set(0, .14, INK ? -.55 : -.9); edge.isPickable = false; }
    // chart table: legs, a slightly tilted chart top with a lamp, a locked drawer (newer lock than the table)
    if (!INK) { const tx = -2.2, tz = .9, tm = pbr('#3b4a52', { metal: .5, rough: .5 }); const top = box('ctable', 1.6, .08, 1.0, chartM, g, tx, .86, tz); top.rotation.x = .06; const fr = box('ctframe', 1.7, .06, 1.1, tm, g, tx, .8, tz);
      for (const [dx, dz] of [[-.75, -.45], [.75, -.45], [-.75, .45], [.75, .45]]) box('ctleg', .08, .8, .08, tm, g, tx + dx, .4, tz + dz);
      const dr = box('ctdrawer', .9, .2, .06, pbr('#4a5a62', { metal: .6, rough: .4 }), g, tx, .64, tz + .53); const lk = box('ctlock', .1, .08, .03, pbr('#d9d9d9', { metal: .9, rough: .25 }), g, tx + .3, .64, tz + .57);
      const lamp = box('ctlamp', .06, .5, .06, tm, g, tx + .6, 1.1, tz - .3), lh = box('ctlamph', .25, .06, .15, pbr('#101010', { emit: '#ffd9a0', ei: 1.2 }), g, tx + .6, 1.36, tz - .3); life.glow.push({ m: lh.material, lo: .9, hi: 1.2, sp: .5 });
      for (const q of [top, fr, dr, lk, lamp, lh]) q.isPickable = false;
      for (const [dx, dz] of [[-.82, 0], [.82, 0], [0, -.55], [0, .55]]) BP.push({ x: tx + dx, z: tz + dz, y: 1, type: 'rail' });
      const rl = pbr('#e8c23a', { metal: .4, rough: .5 }); for (const [dx, dz, w2, d2] of [[0, -.6, 1.8, .04], [0, .6, 1.8, .04], [-.86, 0, .04, 1.2], [.86, 0, .04, 1.2]]) { const rr2 = box('ctrail', w2, .04, d2, rl, g, tx + dx, 1.0, tz + dz); rr2.isPickable = false; } }
    // Pell's pedestal (the red key slot, dead): beside the command dais
    { const px = 1.9, pz = -.6, pm = pbr('#2a3a42', { metal: .6, rough: .4 }); cyl('pellbase', .6, .9, pm, g, px, .45, pz).isPickable = false; const top2 = cyl('pelltop', .72, .08, pm, g, px, .94, pz); top2.isPickable = false;
      const core = B.MeshBuilder.CreateTorus('pellcore', { diameter: .46, thickness: .035, tessellation: 40 }, sc); core.material = pbr('#101010', { emit: '#e8a030', ei: 1 }); core.parent = g; core.position.set(px, .99, pz); core.isPickable = false; life.glow.push({ m: core.material, lo: .3, hi: 1.4, sp: .7 });
      const slot2 = box('pellslot', .16, .02, .05, pbr('#050505'), g, px, .99, pz); slot2.isPickable = false; box('pellkey', .1, .02, .035, pbr('#101010', { emit: '#7a1410', ei: .4 }), g, px, 1.0, pz).isPickable = false; }
    // brace points: belts at each station couch and the command chair, handholds flanking each console and locker, grab bars by the hatches
    const belt = (x, y, z, ry, tag) => { const b1 = box('belt', .06, .5, .02, hazM, g, x, y, z), b2 = box('belt', .06, .5, .02, hazM, g, x, y, z); b1.rotation.set(0, ry, .5); b2.rotation.set(0, ry, -.5); b1.isPickable = b2.isPickable = false; BP.push({ x, z, y, type: 'belt', tag }); };
    if (!INK) for (let i = 0; i < 4; i++) { const a = -.9 + i * .6, sx = Math.sin(a) * 3.15, sz = -Math.cos(a) * 3.15; belt(sx, .62, sz, -a + Math.PI, 'station' + i); }
    belt(0, .62, (INK ? -.55 : -.9) + .25, 0, 'command');
    if (!INK) for (let i = 0; i < 10; i++) { const a = -1.5 + i * .33 - (i > 4 ? 0 : 0), hx = Math.sin(a) * (r - .25), hz = -Math.cos(a) * (r - .25); const bar = box('handhold', .05, .55, .05, pbr('#e8c23a', { metal: .4, rough: .5 }), g, hx, 1.2, hz); bar.isPickable = false; BP.push({ x: hx, z: hz, y: 1.2, type: 'handhold' }); }
    if (!INK) for (const sx of [-1, 1]) { const bar = box('hatchbar', .05, .9, .05, pbr('#e8c23a', { metal: .4, rough: .5 }), g, sx * (r - .3), 1.0, .85); bar.isPickable = false; BP.push({ x: sx * (r - .3), z: .85, y: 1.0, type: 'handhold' }); }
    window.BRACE_POINTS = window.BRACE_POINTS || {}; window.BRACE_POINTS.A1 = BP;
    // one soft cyan fill from the scope so the front of the room reads
    const L = new B.PointLight('scopeFill', new B.Vector3(0, 2.0, 3.5), sc); L.parent = g; L.diffuse = B.Color3.FromHexString('#7fe8ff'); L.intensity = .5; L.range = 7;
  }
  // ---- the inked CIC (cic.html sets window.CIC_INKED). Stations were drawn as illustrations by Gemini's image model, turned into models by Meshy,
  //   and their blank screen recesses measured (tools/find_screens.py -> hunt/ink_screens.js); the live engine screens are mounted in those recesses.
  function inkMount(holder, file, specs, byX) {
    const S = window.INK_SCREENS && window.INK_SCREENS[file]; if (!S || !HS.ok) return; const top = holder.getChildren()[0] || holder, V = a => new B.Vector3(a[0], a[1], a[2]);
    let list = S.screens.slice(); if (byX) list.sort((a, b) => a.center[0] - b.center[0]); else { const m0 = list.shift(); list.sort((a, b) => a.center[0] - b.center[0]); list.unshift(m0); }   // main first, then the operator's left and right
    specs.forEach((sp, i) => { const q = list[i]; if (!q || !sp) return; const t = sp.passive ? pTex(sp.n) : scrTex(sp.n), ca = t.o.c.width / t.o.c.height, ra = q.w / q.h;
      const w = (ra > ca ? q.h * ca : q.w) * .96, hh = (ra > ca ? q.h : q.w / ca) * .96;   // keep the canvas's own shape inside the recess; the rest stays the painted black
      const p = B.MeshBuilder.CreatePlane((sp.passive ? 'pscr:' : 'scr:') + sp.n, { width: w, height: hh, sideOrientation: B.Mesh.DOUBLESIDE }, sc); p.material = t.m; p.parent = top;
      const n = V(q.normal), r = V(q.right), u = V(q.up), ks = Math.abs(holder.scaling.x) || 1; p.position = V(q.center).add(n.scale(.03 / ks));   // 3 cm proud of the glass: clears the ink outline pass, which inflates the model along its normals
      p.rotationQuaternion = B.Quaternion.FromRotationMatrix(B.Matrix.FromValues(r.x, r.y, r.z, 0, u.x, u.y, u.z, 0, n.x, n.y, n.z, 0, 0, 0, 0, 1));   // local x = the recess's right, y = up, z = out of the screen
      if (window.INK_FLIPX) p.scaling.x = -1; if (window.INK_FLIPY !== false) p.scaling.y = -1;   // the screen canvases are uploaded with invertY off, as on the old planes
      p.metadata = { deco: sp.n === 'thrace', screen: sp.n, passive: !!sp.passive, station: sp.st == null ? -1 : sp.st, sh: hh, console: file + '#' + holder.uniqueId, pages: sp.pages || null, page: 0, ca, sx: p.scaling.x, sy: p.scaling.y }; p.isPickable = sp.n !== 'thrace'; });
  }
  // ---- the inked control room, rev 2 (Dave, 2026-12-02): built from hunt/cic_layout.js. The wall is 24 bays grouped into UNITS; every unit shares
  // one trim (pilasters at unit boundaries, mullions inside wide units, a cable-tray cornice and a plinth, both continuous rings) and whatever a unit
  // holds is built into it. Pieces still waiting for their generated models are placeholders in code. The ceiling is the hull spec's dome (3.0 m at
  // the rim, 5.0 m at the centre). Every hatch carries a live PRESS / VACUUM lamp. Layout is checked by tools/cic_layout_check.js.

  // ---- metal textures (Dave 2026-12-02): worn painted steel on the walls, trim and kit, tread plate on the CIC deck. Textures come from hunt/metal_tex.js
  // (tools/make_metal_tex.py); UVs are box-projected in metres so every surface gets the same scale whatever its size; colour stays the palette (albedo tint).
  let MTX = null; const metalTex = () => MTX || (window.METAL_TEX && (MTX = (() => { const t = k => { const q = new B.Texture(METAL_TEX[k], sc); q.anisotropicFilteringLevel = 8; return q; }; return { pd: t('paintD'), pn: t('paintN'), td: t('treadD'), tn: t('treadN'), fd: METAL_TEX.perfD && t('perfD'), fn: METAL_TEX.perfN && t('perfN'), rd: METAL_TEX.ribD && t('ribD'), rn: METAL_TEX.ribN && t('ribN'), gd: METAL_TEX.grilleD && t('grilleD'), gn: METAL_TEX.grilleN && t('grilleN'), sd: METAL_TEX.scuffD && t('scuffD'), sn: METAL_TEX.scuffN && t('scuffN') }; })()));
  const boxUV = (m, tile) => { const p = m.getVerticesData('position'), n = m.getVerticesData('normal'); if (!p || !n) return; const uv = new Float32Array(p.length / 3 * 2);
    for (let i = 0, j = 0; i < p.length; i += 3, j += 2) { const ax = Math.abs(n[i]), ay = Math.abs(n[i + 1]), az = Math.abs(n[i + 2]); let u, v; if (ax >= ay && ax >= az) { u = p[i + 2]; v = p[i + 1]; } else if (ay >= az) { u = p[i]; v = p[i + 2]; } else { u = p[i]; v = p[i + 1]; } uv[j] = u / tile; uv[j + 1] = v / tile; }
    m.setVerticesData('uv', uv, false); };
  const metalize = (m, kind) => { const T = metalTex(), mt = m.material; if (!T || !mt || mt.getClassName() !== 'PBRMaterial' || mt.disableLighting || (mt.albedoTexture && !mt.metadata_metal)) return false;
    if (kind === 'perf' && !T.fd || kind === 'rib' && !T.rd) kind = 'paint'; boxUV(m, { tread: 1.1, perf: 2.2, rib: 1.5 }[kind] || 1.4); if (!mt.metadata_metal) { mt.albedoTexture = { tread: T.td, perf: T.fd, rib: T.rd }[kind] || T.pd; mt.bumpTexture = { tread: T.tn, perf: T.fn, rib: T.rn }[kind] || T.pn; mt.bumpTexture.level = { tread: .9, perf: .7, rib: .8 }[kind] || .45; if (kind === 'rib') mt.albedoColor = B.Color3.FromHexString('#1c2222');   /* Dave: black background walls */ mt.metadata_notoon = true; mt.metadata_metal = kind; mt.roughness = kind === 'tread' ? .7 : .82; mt.markAsDirty(B.Material.AllDirtyFlag); } return true; };
  const boxUV2 = (m, tile) => { const p = m.getVerticesData('position'), n = m.getVerticesData('normal'); if (!p || !n) return false; m.computeWorldMatrix(true); const W = m.getWorldMatrix(), uv = new Float32Array(p.length / 3 * 2), v3 = new B.Vector3(), n3 = new B.Vector3();
    for (let i = 0, j = 0; i < p.length; i += 3, j += 2) { B.Vector3.TransformCoordinatesFromFloatsToRef(p[i], p[i + 1], p[i + 2], W, v3); B.Vector3.TransformNormalFromFloatsToRef(n[i], n[i + 1], n[i + 2], W, n3); const ax = Math.abs(n3.x), ay = Math.abs(n3.y), az = Math.abs(n3.z); let u, v; if (ax >= ay && ax >= az) { u = v3.z; v = v3.y; } else if (ay >= az) { u = v3.x; v = v3.z; } else { u = v3.x; v = v3.y; } uv[j] = u / tile; uv[j + 1] = v / tile; }
    m.setVerticesData('uv2', uv, false); return true; };
  const weatherModel = (m, scuff) => { const T = metalTex(), mt = m.material; if (scuff && !T.sd) return false; if (!T || !mt || mt.getClassName() !== 'PBRMaterial' || !mt.albedoTexture || mt.metadata_metal || m.metadata_weathered || mt.disableLighting) return false;
    if (!boxUV2(m, scuff ? 1.0 : 1.4)) return false; m.metadata_weathered = true; if (!mt.metadata_weather) { const ln = (scuff ? T.sn : T.pn).clone(), lm = (scuff ? T.sd : T.pd).clone(); ln.coordinatesIndex = 1; lm.coordinatesIndex = 1; mt.bumpTexture = ln; ln.level = .5; mt.lightmapTexture = lm; mt.useLightmapAsShadowmap = true; mt.metadata_weather = true; mt.markAsDirty(B.Material.AllDirtyFlag); } return true; };   /* the paint texture's mottling and chips as a multiply over the model's own colours, its grain as bump */
  const slotOf = m => { let p = m; while (p && !/^slot:/.test(p.name)) p = p.parent; return p ? p.name.slice(5) : ''; };
  const grilleModel = (m, col) => { const T = metalTex(), mt = m.material; if (!T || !T.gd || !mt || mt.getClassName() !== 'PBRMaterial' || m.metadata_weathered || mt.disableLighting) return false;
    if (!boxUV2(m, .36)) return false; m.metadata_weathered = true; if (!mt.metadata_grille) { const d = T.gd.clone(), n = T.gn.clone(); d.coordinatesIndex = 1; n.coordinatesIndex = 1; mt.albedoTexture = d; mt.albedoColor = B.Color3.FromHexString(col); mt.bumpTexture = n; n.level = .8; mt.lightmapTexture = null; mt.metadata_notoon = true; mt.metadata_grille = true; mt.roughness = .6; mt.markAsDirty(B.Material.AllDirtyFlag); } return true; };   /* station cabinets: perforated grille (heat management) in the station's steel, replacing the generated paint */
  window.CIC_METAL = { on: !/[?&]metal=0/.test(location.search), n: 0 };
  function inkGround(g, r, A) {
    const mk = (name, draw) => { const t = new B.DynamicTexture(name, 128, sc, true); const c = t.getContext(); draw(c); t.update(); t.hasAlpha = true; const m = new B.StandardMaterial(name + 'M', sc); m.diffuseTexture = t; m.useAlphaFromDiffuseTexture = true; m.disableLighting = true; m.emissiveColor = new B.Color3(0, 0, 0); m.specularColor = new B.Color3(0, 0, 0); m.backFaceCulling = false; m.zOffset = -3; return m; };
    const blobM = mk('blobTex', c => { const gr = c.createRadialGradient(64, 64, 6, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(.55, 'rgba(0,0,0,.38)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); });
    const wallM = mk('wallShTex', c => { c.clearRect(0, 0, 128, 128); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 26; c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(34, 34, 60, 60); });
    const blob = (x, z, w, d, ry, y) => { const p = B.MeshBuilder.CreateGround('blob', { width: w, height: d }, sc); p.material = blobM; p.parent = g; p.position.set(x, (y || 0) + .012, z); p.rotation.y = ry || 0; p.isPickable = false; return p; };
    const wallSh = (a, y, w, hh, R0) => { const p = B.MeshBuilder.CreatePlane('wallsh', { width: w, height: hh }, sc); p.material = wallM; p.parent = g; p.position.set(Math.cos(a) * R0, y, Math.sin(a) * R0); p.rotation.y = face(a) + Math.PI; p.isPickable = false; return p; };
    for (const b of A.blobs) blob(...b);
    for (const w of A.walls) wallSh(...w);
  }
  function inkCIC(g, r, h) {
    const L = window.CIC_LAYOUT, RM = L.room, Dg = Math.PI / 180, bayW = 360 / RM.bays, P = (a, R) => [Math.cos(a * Dg) * R, Math.sin(a * Dg) * R];
    cicDress(g, r, h);
    if (/[?&]art=glb/.test(location.search)) window.CIC_ART = 'glb';   // compare against the generated wall units
    const BP = g.metadata.brace, room = g.metadata.room, obs = room.obs = room.obs || [], shadows = { blobs: [], walls: [] };
    const M = { panel: pbr('#1f433c'), panelD: pbr('#16312c'), frame: pbr('#12282a'), brass: pbr('#c9a24a'), dark: pbr('#081210'), pipe: pbr('#3f5b66'), hot: pbr('#8c3a26'), gas: pbr('#9c7c2c'), red: pbr('#a8321f'), paper: pbr('#c9d6cf'), kit: pbr('#1e2f38'), hood: pbr('#24493f') };
    const parts = new Map(); const keep = (m) => { if (!m) return m; m.isPickable = false; const a = parts.get(m.material) || []; a.push(m); parts.set(m.material, a); return m; };
    // a frame at angle a (deg) on the wall: local +x is the viewer's right facing the wall, +z points into the room, origin on the wall at floor level
    const frameAt = (name, a, R0) => { const n = new B.TransformNode(name, sc); n.parent = g; const [x, z] = P(a, R0 == null ? RM.R : R0); n.position.set(x, 0, z); n.rotation.y = face(a * Dg); n.computeWorldMatrix(true); return n; };
    const bx = (n, par, w, hh, d, m, x, y, z) => { const q = box('cicu', w, hh, d, m, par, x, y, z); return keep(q); };
    const cy = (n, par, d, len, m, x, y, z, rx) => { const q = B.MeshBuilder.CreateCylinder('cicu', { diameter: d, height: len, tessellation: 14 }, sc); q.material = m; q.parent = par; q.position.set(x, y, z); if (rx) q.rotation.x = rx; return keep(q); };
    const ring = (par, d, th, m, x, y, z) => { const q = B.MeshBuilder.CreateTorus('cicu', { diameter: d, thickness: th, tessellation: 28 }, sc); q.material = m; q.parent = par; q.position.set(x, y, z); q.rotation.x = Math.PI / 2; return keep(q); };
    const obsArc = (a0, a1, r0, r1, y1) => { const n = Math.max(1, Math.ceil((a1 - a0) / 5)); for (let i = 0; i < n; i++) { const b0 = a0 + (a1 - a0) * i / n, b1 = a0 + (a1 - a0) * (i + 1) / n, Q = [P(b0, r0), P(b1, r0), P(b0, r1), P(b1, r1)];
      obs.push({ x0: Math.min(...Q.map(q => q[0])), x1: Math.max(...Q.map(q => q[0])), z0: Math.min(...Q.map(q => q[1])), z1: Math.max(...Q.map(q => q[1])), y0: 0, y1, unit: true }); } };
    const chord = 2 * RM.R * Math.sin(bayW / 2 * Dg), pw = RM.pilaster.w, inner = chord - pw, Hk = RM.plinth[1], Hc = RM.cornice[0], H2 = Hc - Hk;
    // screens mounted on code-built frames (main viewer, annunciator, chart table) behave exactly like the ones mounted in generated models
    const mountScreen = (par, n, passive, w, hh, x, y, z, con, extra) => { const t = passive ? pTex(n) : scrTex(n), ca = t.o.c.width / t.o.c.height, ra = w / hh, W = ra > ca ? hh * ca : w, Hh = ra > ca ? hh : w / ca;
      const p = B.MeshBuilder.CreatePlane((passive ? 'pscr:' : 'scr:') + n, { width: W, height: Hh, sideOrientation: B.Mesh.DOUBLESIDE }, sc); p.material = t.m; p.parent = par; p.position.set(x, y, z);
      if (window.INK_FLIPX) p.scaling.x = -1; if (window.INK_FLIPY !== false) p.scaling.y = -1; p.metadata = Object.assign({ deco: false, screen: n, passive, station: -1, sh: Hh, console: con, pages: null, page: 0, ca, sx: p.scaling.x, sy: p.scaling.y }, extra || {}); p.isPickable = true; return p; };
    // ---- the dome, its ribs and lamp hub
    { const rise = RM.apex - RM.rim, Rs = (RM.R * RM.R + rise * rise) / (2 * rise), c0 = RM.apex - Rs, f0 = Math.asin(RM.R / Rs), prof = [], N = 18;
      for (let i = 0; i <= N; i++) { const f = f0 * (1 - i / N); prof.push(new B.Vector3(Math.max(Rs * Math.sin(f), .001), c0 + Rs * Math.cos(f), 0)); }
      const domeTex = ptex('domeTex', 256, 256, (q, w, hh) => { q.fillStyle = '#16302b'; q.fillRect(0, 0, w, hh); q.fillStyle = '#1f3d37'; q.fillRect(10, 10, w - 20, hh - 20); q.strokeStyle = '#071210'; q.lineWidth = 7; q.strokeRect(3, 3, w - 6, hh - 6); for (const [x, y] of [[22, 22], [w - 22, 22], [22, hh - 22], [w - 22, hh - 22]]) { q.fillStyle = '#071210'; q.beginPath(); q.arc(x, y, 5, 0, 7); q.fill(); } q.fillStyle = 'rgba(79,138,124,.18)'; q.fillRect(16, 16, w - 32, 8); }, 12, 3);
      const dm = pbr('#ffffff'); dm.albedoTexture = domeTex; dm.backFaceCulling = false;
      const dome = B.MeshBuilder.CreateLathe('dome', { shape: prof, tessellation: 96, sideOrientation: B.Mesh.DOUBLESIDE }, sc); dome.material = dm; dome.parent = g; dome.isPickable = false; dome.metadata = { outlineW: .004 };
      const rib = []; for (let k = 0; k < 12; k++) { const a = (k * 30 + 7.5) * Dg, path = prof.slice(0, N - 1).map(v => new B.Vector3(Math.cos(a) * v.x * .985, v.y - .04, Math.sin(a) * v.x * .985)); const t = B.MeshBuilder.CreateTube('cicu', { path, radius: .055, tessellation: 8 }, sc); t.material = M.frame; t.parent = g; keep(t);
        const mid = prof[Math.floor(N * .5)], lx = Math.cos(a) * mid.x * .97, lz = Math.sin(a) * mid.x * .97, lp = cyl('ceillamp', .1, .08, lampM, g, lx, mid.y - .16, lz); lp.isPickable = false;   // a small caged lamp hung on each rib
        const cg = B.MeshBuilder.CreateTorus('cicu', { diameter: .15, thickness: .015, tessellation: 12 }, sc); cg.material = M.brass; cg.parent = g; cg.position.set(lx, mid.y - .16, lz); keep(cg); cy('lampst', g, .03, .1, M.frame, lx, mid.y - .08, lz); }
      const hub = cyl('cicu', 1.8, .16, M.frame, g, 0, RM.apex - .1, 0); keep(hub); const hl2 = cyl('ceillamp', 1.15, .04, lampM, g, 0, RM.apex - .19, 0); hl2.isPickable = false;
      const hr = B.MeshBuilder.CreateTorus('cicu', { diameter: 1.84, thickness: .06, tessellation: 40 }, sc); hr.material = M.brass; hr.parent = g; hr.position.y = RM.apex - .18; keep(hr); }
    // ---- cornice (cable tray) and plinth: continuous rings, so nothing can break or run into a wall
    { const lathe = (name, pts, m) => { const q = B.MeshBuilder.CreateLathe(name, { shape: pts.map(([x, y]) => new B.Vector3(x, y, 0)), tessellation: 96, closed: true, sideOrientation: B.Mesh.DOUBLESIDE }, sc); q.material = m; q.parent = g; q.isPickable = false; return q; };
      const corn = lathe('cornice', [[RM.R, Hc], [RM.R - .32, Hc], [RM.R - .32, RM.cornice[1]], [RM.R, RM.cornice[1]]], M.kit);
      const lip = B.MeshBuilder.CreateTorus('cornice', { diameter: (RM.R - .32) * 2, thickness: .035, tessellation: 96 }, sc); lip.material = M.brass; lip.parent = g; lip.position.y = Hc; lip.isPickable = false;
      for (let k = 0; k < 3; k++) { const cb = B.MeshBuilder.CreateTorus('cornice', { diameter: (RM.R - .12 - k * .07) * 2, thickness: .045, tessellation: 96 }, sc); cb.material = [M.dark, M.hot, M.pipe][k]; cb.parent = g; cb.position.y = Hc + .09; cb.isPickable = false; }
      lathe('plinth', [[RM.R, 0], [RM.R - .32, 0], [RM.R - .32, Hk], [RM.R, Hk]], M.frame); }
    // ---- units
    const owner = []; L.units.forEach(u => u.bays.forEach(b => { owner[b] = u.id; }));
    const units = L.units.map(u => { const a0 = (Math.min(...u.bays) - .5) * bayW, a1 = (Math.max(...u.bays) + .5) * bayW; return Object.assign({}, u, { a0, a1, a: (a0 + a1) / 2 }); });
    // pilasters at unit boundaries, mullions inside wide units
    for (let k = 0; k < RM.bays; k++) { const a = (k - .5) * bayW, same = owner[k] === owner[(k + RM.bays - 1) % RM.bays], f = frameAt('pil', a);
      if (same) { const ut = (L.units.find(u => u.id === owner[k]) || {}).type; if (ut !== 'engineering' && ut !== 'viewer') bx('mull', f, .05, H2, .08, M.frame, 0, Hk + H2 / 2, .04); }   // one-piece units (engineering, main viewer) carry no divider
      else { bx('pil', f, pw, H2, .34, M.frame, 0, Hk + H2 / 2, .17); bx('pilcap', f, pw + .04, .07, .38, M.brass, 0, Hc - .035, .19); bx('pilcap', f, pw + .04, .07, .38, M.brass, 0, Hk + .035, .19); bx('pilface', f, .05, H2 - .3, .02, M.brass, 0, Hk + H2 / 2, .345); } }
    // a back panel on every bay, the unit's own colour
    for (const u of units) for (const b of u.bays) { const f = frameAt('bay', b * bayW, RM.R * Math.cos(bayW / 2 * Dg)); bx('bay', f, inner, H2, .04, u.type === 'console' ? M.panelD : M.panel, 0, Hk + H2 / 2, -.01); }
    const HATCH = window.SHIP_HATCHES = window.SHIP_HATCHES || { st: {}, lamps: {}, set(id, s) { this.st[id] = s; const l = this.lamps[id]; if (l) l.draw(); }, get(id) { return this.st[id] || 'press'; } };
    const hatchLamp = (par, id, x, y, z, onModel) => { const t = new B.DynamicTexture('hatchlamp_' + id, { width: 128, height: 200 }, sc, true), m = new B.StandardMaterial('hatchlampM_' + id, sc); m.disableLighting = true; m.emissiveTexture = t; m.backFaceCulling = false;
      const p = B.MeshBuilder.CreatePlane('hatchlamp:' + id, { width: .18, height: .28, sideOrientation: B.Mesh.DOUBLESIDE }, sc); p.material = m; p.parent = par; p.position.set(x, y, z); p.scaling.y = -1; p.isPickable = false; if (!onModel) bx('lampbox', par, .22, .32, .05, M.dark, x, y, z - .045);   // canvases upload with invertY off, as on the screens
      let blink = 0; const draw = () => { const c = t.getContext(), s = HATCH.get(id), on = s === 'press', vac = s === 'vacuum'; c.fillStyle = '#0b1210'; c.fillRect(0, 0, 128, 200); c.strokeStyle = '#c9a24a'; c.lineWidth = 6; c.strokeRect(3, 3, 122, 194);
        const lamp = (y0, col, lit) => { c.fillStyle = lit ? col : '#1d2522'; c.beginPath(); c.arc(64, y0, 26, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = '#000'; c.stroke(); if (lit) { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(56, y0 - 8, 8, 0, 7); c.fill(); } };
        lamp(46, '#3fd38a', on); lamp(132, '#ff4a3d', vac && blink % 2 === 0);
        c.fillStyle = '#d7e3ea'; c.font = 'bold 20px monospace'; c.textAlign = 'center'; c.fillText('PRESS', 64, 92); c.fillText('VACUUM', 64, 180); t.update(false); };
      HATCH.lamps[id] = { draw }; draw(); setInterval(() => { if (HATCH.get(id) === 'vacuum') { blink++; draw(); } }, 450); };
    const pushToWall = (hd, rt, a, gap) => { const gp = g.getAbsolutePosition(); let mx = 0; hd.getChildMeshes().forEach(m => { m.computeWorldMatrix(true); m.getBoundingInfo().boundingBox.vectorsWorld.forEach(v => { mx = Math.max(mx, Math.hypot(v.x - gp.x, v.z - gp.z)); }); });
      const dR = (RM.R - (gap == null ? .06 : gap)) - mx, [dx, dz] = P(a, 1); rt.position.x += dx * dR; rt.position.z += dz * dR; };
    // generated wall units (step 3): each model is fitted to its bay exactly (width between the posts, plinth to cornice), set back against the wall,
    // and its live parts (hatch lamp, brand plate) are mounted on the surfaces measured by a ray cast into the model
    const UNITGLB = { shaft: 'unit_shaft_door', doorside: 'unit_doorside', services: 'unit_services', locker: 'unit_locker', breaker: 'unit_breaker', coffee: 'unit_coffee' };
    const surfZ = (f, hd, x, y, hw, hh) => { hw = hw || .08; hh = hh || .12; const inv = f.getWorldMatrix().clone().invert(); let mz = -1;   // the model's front surface around (x, y), from its own vertices
      hd.getChildMeshes().forEach(m => { const src = m.sourceMesh || m, P = src.getVerticesData && src.getVerticesData(B.VertexBuffer.PositionKind); if (!P) return; const T = m.computeWorldMatrix(true).multiply(inv), v = new B.Vector3();
        for (let i = 0; i < P.length; i += 3) { B.Vector3.TransformCoordinatesFromFloatsToRef(P[i], P[i + 1], P[i + 2], T, v); if (Math.abs(v.x - x) < hw && Math.abs(v.y - y) < hh && v.z > mz) mz = v.z; } }); return mz > -1 ? mz : .2; };
    const fitUnit = (u, f, key, done) => { const man = manifest[key], hgt = u.type === 'services' ? H2 + .2 : H2, y0 = u.type === 'services' ? Hk - .1 : Hk;
      slot(key, rt => box(key + 'fb', inner, H2, .1, M.panel, rt, 0, Hk + H2 / 2, .05), f, 0, 0, 0, { id: key + ':' + u.id, ry: man.ry || 0, size: hgt, onload: (hd, rt) => {
        const bbF = () => { const inv = f.getWorldMatrix().clone().invert(); const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; hd.getChildMeshes().forEach(m => { m.computeWorldMatrix(true); m.getBoundingInfo().boundingBox.vectorsWorld.forEach(v => { const q = B.Vector3.TransformCoordinates(v, inv); [q.x, q.y, q.z].forEach((c, i) => { mn[i] = Math.min(mn[i], c); mx[i] = Math.max(mx[i], c); }); }); }); return { mn, mx }; };
        let b = bbF(); const kx = inner / (b.mx[0] - b.mn[0]), ky = hgt / (b.mx[1] - b.mn[1]), dz = (b.mx[2] - b.mn[2]) * kx, kz = dz > u.depth * 1.15 ? u.depth * 1.15 / (b.mx[2] - b.mn[2]) : kx;
        hd.scaling.x *= kx; hd.scaling.y *= ky; hd.scaling.z *= kz; hd.computeWorldMatrix(true); b = bbF();
        rt.position.x -= (b.mn[0] + b.mx[0]) / 2; rt.position.y += y0 - b.mn[1]; rt.position.z += .004 + RM.R * (1 - Math.cos(bayW / 2 * Dg)) - b.mn[2];   /* a flat panel on a round wall: its back corners touch the wall */ rt.computeWorldMatrix(true); hd.computeWorldMatrix(true);
        hd.getChildMeshes().forEach(m => { m.metadata = Object.assign(m.metadata || {}, { outlineW: .007 }); });
        const fb = bbF(), flatMat = (hd.getChildMeshes().find(m => m.material) || {}).material, made = [];
        const paint = ms => { if (!flatMat) return; const inv = f.getWorldMatrix().clone().invert(), v = new B.Vector3(); for (const m of ms) { const P = m.getVerticesData(B.VertexBuffer.PositionKind), U = new Float32Array(P.length / 3 * 2), T = m.computeWorldMatrix(true).multiply(inv);
          for (let i = 0, k = 0; i < P.length; i += 3, k += 2) { B.Vector3.TransformCoordinatesFromFloatsToRef(P[i], P[i + 1], P[i + 2], T, v); U[k] = (v.x - fb.mn[0]) / (fb.mx[0] - fb.mn[0]); U[k + 1] = 1 - (v.y - fb.mn[1]) / (fb.mx[1] - fb.mn[1]); }   /* glTF convention, as on the flat */
          m.setVerticesData(B.VertexBuffer.UVKind, U); m.material = flatMat; } };   // each part wears the panel's own painting, projected from the front: same colour, shading and rust as the painted part it stands on
        for (const q of man.parts || []) {   // real 3D parts laid exactly over their painted versions (measured from the straightened image), so the flat has depth where it matters
          const zs = surfZ(f, hd, q.x, q.y != null ? q.y : (q.y0 + q.y1) / 2, .3, .3) + (q.z || .04), mt = q.mat === 'haz' ? (M.hazRing || (M.hazRing = (() => { const m = hazM.clone('hazRingM'), t = hazTex.clone(); t.uScale = 18; t.vScale = 1; m.diffuseTexture = t; return m; })())) : M.brass;   // stripes tiled finely round the ring
          if (q.t === 'ring') { const t = B.MeshBuilder.CreateTorus('unitpartk', { diameter: q.d, thickness: q.th, tessellation: 48 }, sc); t.material = mt; t.parent = f; t.position.set(q.x, q.y, zs); t.rotation.x = Math.PI / 2; }
          if (q.t === 'wheel') { const t = B.MeshBuilder.CreateTorus('unitpartk', { diameter: q.d, thickness: .03, tessellation: 32 }, sc); t.material = M.brass; t.parent = f; t.position.set(q.x, q.y, zs); t.rotation.x = Math.PI / 2;
            for (let k = 0; k < 3; k++) { const c = B.MeshBuilder.CreateCylinder('unitpartk', { diameter: .022, height: q.d, tessellation: 8 }, sc); c.material = M.brass; c.parent = f; c.position.set(q.x, q.y, zs); c.rotation.z = k * Math.PI / 3; }
            const hb = B.MeshBuilder.CreateCylinder('unitpartk', { diameter: .07, height: .06, tessellation: 12 }, sc); hb.material = M.brass; hb.parent = f; hb.position.set(q.x, q.y, zs); hb.rotation.x = Math.PI / 2; }
          if (q.t === 'pipe') { const c = B.MeshBuilder.CreateCylinder('unitpart', { diameter: q.d, height: q.y1 - q.y0, tessellation: 14 }, sc); c.material = M[q.mat || 'pipe']; c.parent = f; c.position.set(q.x, (q.y0 + q.y1) / 2, zs - q.d * .15);
            for (const y of q.clamps || []) { const k = B.MeshBuilder.CreateTorus('unitpart', { diameter: q.d + .02, thickness: .022, tessellation: 18 }, sc); k.material = M.kit; k.parent = f; k.position.set(q.x, y, zs - q.d * .15); } }
          if (q.t === 'rail') { const L = q.y1 - q.y0, c = B.MeshBuilder.CreateCylinder('unitpart', { diameter: .038, height: L, tessellation: 10 }, sc); c.material = M.brass; c.parent = f; c.position.set(q.x, (q.y0 + q.y1) / 2, zs);
            for (const y of [q.y0 + .03, q.y1 - .03]) { const so = B.MeshBuilder.CreateCylinder('unitpart', { diameter: .03, height: zs - .02, tessellation: 8 }, sc); so.material = M.brass; so.parent = f; so.position.set(q.x, y, (zs + .02) / 2); so.rotation.x = Math.PI / 2; } } }
        paint(sc.meshes.filter(m => m.name === 'unitpart' && m.parent === f && !m.metadata)); if (done) done(hd); } }); };
    // ---- the code-built wall kit (Dave, 2026-12-02: "simple, reliable, undistracting"): every unit is modelled from boxes, cylinders and tori
    // to its bay's exact size, in flat colours from the palette, so it is sharp at any distance, identical in every bay and quick to change.
    // Detail comes from shape (frames, recesses, rivets, rails, pipes, hatches); lettering and live lamps are canvases painted in code.
    // Frame: local +x is the viewer's right facing the wall, +y up from the floor, +z into the room; z = 0 is the bay's chord on the wall.
    const K = { panel: pbr('#2f504a'), frame: pbr('#20393a'), recess: pbr('#152523'), steel: pbr('#3e5d5b'), brass: pbr('#c9a24a'), red: pbr('#b03a2a'), pipe: pbr('#5a7f82'), rust: pbr('#9a4a30'), ochre: pbr('#b9923b'), dark: pbr('#0d1615'), paper: pbr('#dfe8e4') };
    K.haz = (() => { const m = new B.StandardMaterial('kitHazM', sc), t = ptex('kitHazTex', 256, 32, (q, w, hh) => { q.fillStyle = '#e8c23a'; q.fillRect(0, 0, w, hh); q.fillStyle = '#141414'; for (let x = -hh; x < w + hh; x += 32) { q.beginPath(); q.moveTo(x, hh); q.lineTo(x + 16, hh); q.lineTo(x + 16 + hh, 0); q.lineTo(x + hh, 0); q.closePath(); q.fill(); } }, 1, 1); m.diffuseTexture = t; m.specularColor = B.Color3.Black(); m.emissiveColor = new B.Color3(.15, .13, .03); return m; })();
    K.dial = (() => { const m = new B.StandardMaterial('kitDialM', sc), t = ptex('kitDialTex', 128, 128, (q, w) => { q.fillStyle = '#e4ebe6'; q.beginPath(); q.arc(64, 64, 62, 0, 7); q.fill(); q.strokeStyle = '#1a2422'; q.lineWidth = 3; for (let k = 0; k <= 10; k++) { const a = Math.PI * .75 + k * Math.PI * 1.5 / 10; q.beginPath(); q.moveTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); q.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); q.stroke(); } q.strokeStyle = '#b03a2a'; q.lineWidth = 5; q.beginPath(); q.arc(64, 64, 52, Math.PI * 1.95, Math.PI * 2.25); q.stroke(); q.strokeStyle = '#111'; q.lineWidth = 4; q.beginPath(); q.moveTo(64, 64); q.lineTo(64 + Math.cos(-.9) * 44, 64 + Math.sin(-.9) * 44); q.stroke(); q.fillStyle = '#111'; q.beginPath(); q.arc(64, 64, 6, 0, 7); q.fill(); }, 1, 1); m.diffuseTexture = t; m.emissiveColor = new B.Color3(.35, .35, .35); m.specularColor = B.Color3.Black(); m.backFaceCulling = false; return m; })();
    const KW = chord - pw - .02, KX = KW / 2, Ky0 = Hk, Ky1 = Hc, Kmid = (Ky0 + Ky1) / 2;
    const kb = (f, w, hh, d, m, x, y, z) => bx('k', f, w, hh, d, m, x, y, z);
    const kc = (f, d, len, m, x, y, z, axis) => { const q = cy('k', f, d, len, m, x, y, z, axis === 'z' ? Math.PI / 2 : 0); if (axis === 'x') q.rotation.z = Math.PI / 2; return q; };
    const kt = (f, d, th, m, x, y, z) => ring(f, d, th, m, x, y, z);
    const disc = (f, r, m, x, y, z) => { const q = B.MeshBuilder.CreateDisc('k', { radius: r, tessellation: 28 }, sc); q.material = m; q.parent = f; q.position.set(x, y, z); q.rotation.y = Math.PI; return keep(q); };
    const rivet = (f, x, y, z) => { const q = B.MeshBuilder.CreateSphere('k', { diameter: .026, segments: 3 }, sc); q.material = K.steel; q.parent = f; q.position.set(x, y, z); return keep(q); };
    // the shared bay frame: back sheet, stiles and rails with rivets, so every unit reads as the same piece of ship
    const kFrame = (f, inset) => { kb(f, KW, Ky1 - Ky0, .03, inset || K.panel, 0, Kmid, .015);
      for (const sx of [-1, 1]) { kb(f, .07, Ky1 - Ky0, .07, K.frame, sx * (KX - .035), Kmid, .035); for (let y = Ky0 + .2; y < Ky1 - .1; y += .3) rivet(f, sx * (KX - .035), y, .072); }
      for (const y of [Ky0 + .035, Ky1 - .035]) kb(f, KW, .07, .07, K.frame, 0, y, .035); };
    const kRecess = (f, w, hh, x, y, d) => { const t = .035; kb(f, w + 2 * t, t, d, K.frame, x, y + hh / 2 + t / 2, d / 2); kb(f, w + 2 * t, t, d, K.frame, x, y - hh / 2 - t / 2, d / 2); kb(f, t, hh, d, K.frame, x - w / 2 - t / 2, y, d / 2); kb(f, t, hh, d, K.frame, x + w / 2 + t / 2, y, d / 2); kb(f, w, hh, .01, K.recess, x, y, .032); };
    const kRail = (f, x, y0, y1, z) => { kc(f, .036, y1 - y0, K.brass, x, (y0 + y1) / 2, z); for (const y of [y0 + .03, y1 - .03]) kc(f, .026, z - .03, K.brass, x, y, (z + .03) / 2, 'z'); };
    const kHaz = (f, w, x, y, z) => kb(f, w, .07, .012, K.haz, x, y, z);
    const kGauge = (f, x, y, z, r) => { kc(f, r * 2 + .03, .04, K.steel, x, y, z - .02, 'z'); disc(f, r, K.dial, x, y, z + .001); kt(f, r * 2 + .02, .018, K.brass, x, y, z + .004); };
    const kHand = (f, sx, y, z, BPtag, u) => { const [hx, hz] = P(u.a + sx / RM.R / Dg, RM.R - z - .05); BP.push({ x: hx, z: hz, y, type: 'handhold', tag: BPtag }); };

    // ---- Quaternius Modular Sci-Fi details (CC0; Dave 2026-12-02): packed by tools/kit_pack.py into glb/kit_qms.glb, one node per piece, centred in x and y, back at z 0, front toward +z.
    // kp(frame, piece, x, y, z, width, height, opts) queues one; after the units are built they are cloned from the template, recoloured from the palette by the kit's material names and merged per material.
    const KQS = {"Vent_3":[1.0521,0.2235,0.0287],"Basic_4":[0.6795,0.4605,0.068],"Plate_Large":[1.0521,1.0757,0.0287],"Plate_Details":[0.6199,0.6199,0.0321],"Plate_Small":[0.396,0.3466,0.0287],"Plate_Long":[1.0521,0.3482,0.0287],"Vent_1":[0.5265,0.3099,0.0413],"Vent_2":[0.3099,0.3099,0.0413],"Vent_4":[0.2383,0.3753,0.0905],"Vent_5":[0.6864,0.3753,0.0905],"Pipes_Long":[0.5143,1.5846,0.0932],"Pipes_Medium":[0.5143,0.7659,0.0932],"Pipes_Small":[0.3504,0.2462,0.1102],"Cylinder":[0.4302,0.3827,0.1909],"Cylinder_Long":[0.7893,0.3827,0.1909],"Output":[0.2997,0.297,0.0587],"Output_Small":[0.1584,0.1584,0.0542],"Hexagon":[0.3415,0.3944,0.079],"Dots":[0.5513,0.2231,0.0588],"Basic_1":[0.2699,0.2699,0.0503],"Basic_2":[0.2699,0.5292,0.0517],"Basic_3":[0.3099,0.3099,0.0413],"Arrow_2":[0.3673,0.2513,0.0728],"Triangles":[0.476,0.1611,0.0269],"Column_3":[0.6843,4.4634,0.6843],"Column_Slim":[0.6286,4.4597,0.693],"Walls_Pipes":[3.5084,0.3701,0.1276]}, KQ = [];
    const KQPAL = { Main: '#3f655d', DarkGrey: '#1f3536', Accent: '#7d9893', DarkAccent: '#9a4a30', Black: '#0d1615', Pipes: '#5a7f82', Glass: '#6f8f95', Light: '#e8d9a8' };
    const kp = (f, n, x, y, z, w, hh, o) => { const S = KQS[n]; if (!S) return; let sx = w ? w / S[0] : null, sy = hh ? hh / S[1] : null; sx = sx || sy || 1; sy = sy || sx; const sz = o && o.d ? o.d / S[2] : Math.min(sx, sy); KQ.push({ f, n, x, y, z, sx, sy, sz, rz: o && o.rz || 0, pal: o && o.pal }); };
    const kTop = f => { kp(f, 'Vent_3', 0, 2.56, .03, KW - .2, .17, { d: .03 }); };   // kit vent strip under the cornice
    const kKick = f => { for (const sx of [-1, 1]) kp(f, 'Basic_4', sx * (KW - .2) / 4, .37, .03, (KW - .2) / 2 - .03, .36, { d: .05 }); };   // two kit kick plates over the plinth
    const KIT = {
      shaft(f, u) {   // ladder-shaft door: 1.2 m round hatch with coaming, hinge, dogs and hand wheel; grab rails; live PRESS / VACUUM lamp on a kit plate; kit pipe block and vents
        kFrame(f); kTop(f); const hy = 1.02, R0 = u.door / 2;
        kp(f, 'Plate_Details', 0, hy, .03, u.door + .2, u.door + .2, { d: .03 });   // backing plate behind the coaming
        kc(f, u.door + .12, .06, K.frame, 0, hy, .06, 'z'); for (let k = 0; k < 24; k++) { const a = (k + .5) * Math.PI / 12, rr = R0 + .04; kb(f, .17, .07, .03, k % 2 ? K.dark : K.ochre, Math.cos(a) * rr, hy + Math.sin(a) * rr, .105).rotation.z = a + Math.PI / 2; }   // coaming and its striped rim
        kc(f, u.door - .1, .05, K.steel, 0, hy, .12, 'z'); kt(f, u.door - .26, .03, K.frame, 0, hy, .15);   // the door leaf, its raised ring and boss
        kt(f, .34, .035, K.brass, 0, hy, .2); for (let k = 0; k < 3; k++) { const s = kc(f, .025, .34, K.brass, 0, hy, .2); s.rotation.z = k * Math.PI / 3; } kc(f, .07, .07, K.brass, 0, hy, .18, 'z');   // hand wheel
        kb(f, .12, .34, .1, K.frame, -R0 - .02, hy, .13); for (const y of [hy - .1, hy + .1]) kc(f, .07, .12, K.steel, -R0 - .02, y, .19);   // hinge
        for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; kb(f, .07, .04, .05, K.steel, Math.cos(a) * (R0 - .02), hy + Math.sin(a) * (R0 - .02), .16).rotation.z = a; }   // dogs
        for (const sx of [-1, 1]) { kRail(f, sx * .6, .55, 1.5, .12); kHand(f, sx * .6, 1.0, .12, u.id, u); }
        kp(f, 'Triangles', -.3, 1.84, .03, .42, null, { pal: { Accent: '#b9923b' } }); kp(f, 'Plate_Small', .43, 2.12, .03, .36, .48);
        kb(f, .26, .38, .06, K.dark, .43, 2.12, .06); hatchLamp(f, u.id, .43, 2.12, .096, true);   // lamp box on its plate, live canvas on its face
        kp(f, 'Pipes_Small', -.36, 2.14, .03, .36); kp(f, 'Output_Small', .43, 1.78, .03, .14);
        obsArc(u.a0 + .8, u.a1 - .8, RM.R - .2, RM.R, 2.75); },
      doorside(f, u) {   // beside a door: grab rail, extinguisher in a recess, kit vent and plates, 1MC grille
        kFrame(f); kTop(f); kKick(f); kRail(f, -.36, .65, 1.95, .1); kHand(f, -.36, 1.3, .1, u.id, u);
        kRecess(f, .3, .62, .22, 1.0, .06); kc(f, .15, .46, K.red, .22, .97, .1); kc(f, .06, .08, K.dark, .22, 1.24, .1); kc(f, .1, .04, K.red, .22, 1.21, .1); kb(f, .03, .2, .03, K.dark, .28, 1.05, .14);   // extinguisher
        kp(f, 'Plate_Small', .22, 1.55, .03, .36, .26, { pal: { Main: '#b03a2a' } }); kHaz(f, .3, .22, 1.55, .065);
        kp(f, 'Vent_4', -.36, 2.18, .03, .2); kp(f, 'Basic_2', .2, 2.05, .03, .24, .5);
        kc(f, .26, .04, K.frame, .2, 2.12, .07, 'z'); disc(f, .1, K.dark, .2, 2.12, .092); kt(f, .24, .02, K.brass, .2, 2.12, .092);   // speaker on its plate
        obsArc(u.a0 + .8, u.a1 - .8, RM.R - u.depth, RM.R, 2.75); },
      services(f, u) {   // the ship's services: kit pipe runs in a recessed channel, plinth to cornice, a hand-wheel valve, an upright tank and a junction box with a gauge
        kFrame(f, K.recess); kRecess(f, .74, Ky1 - Ky0 - .22, -.12, Kmid, .07);
        kp(f, 'Pipes_Long', -.15, .3 + 1.59 / 2, .04, .62, 1.59, { d: .1, pal: { Accent: '#b9923b' } }); kp(f, 'Pipes_Medium', -.15, 1.89 + .77 / 2, .04, .62, .77, { d: .1, pal: { Accent: '#b9923b' } });
        kc(f, .15, .14, K.rust, -.12, 1.3, .14); kc(f, .06, .14, K.brass, -.12, 1.3, .24, 'z'); kt(f, .3, .03, K.brass, -.12, 1.3, .31); for (let k = 0; k < 3; k++) { const s = kc(f, .02, .3, K.brass, -.12, 1.3, .31); s.rotation.z = k * Math.PI / 3; }   // valve and hand wheel
        kp(f, 'Cylinder_Long', .43, .8, .03, .72, .3, { rz: Math.PI / 2, d: .16, pal: { Accent: '#b9923b' } });   // upright tank (rotated: its length stands up)
        kb(f, .28, .4, .16, K.steel, .43, 1.75, .09); kp(f, 'Vent_2', .43, 1.66, .17, .2, null, { d: .02 }); kGauge(f, .43, 1.86, .175, .07); kp(f, 'Output', .43, 2.3, .03, .24); kc(f, .05, Ky1 - 2.42, K.pipe, .43, (2.42 + Ky1) / 2, .07);   // junction box, gauge, outlet, conduit up
        obsArc(u.a0 + .8, u.a1 - .8, RM.R - u.depth, RM.R, 2.75); },
      locker(f, u) {   // damage-control locker: two kit-plate leaves with louvres, brass bar handles, hasp, hazard band; kick plates and header like every unit
        kFrame(f); kTop(f); kKick(f); const lw = KW - .16, lh = 1.8, ly = .62 + lh / 2;
        kb(f, lw + .04, lh + .04, .04, K.dark, 0, ly, .03);
        for (const sx of [-1, 1]) { kp(f, 'Plate_Large', sx * lw / 4, ly, .05, lw / 2 - .02, lh, { d: .04 }); kp(f, 'Vent_1', sx * lw / 4, 2.14, .09, lw / 2 - .14, null, { d: .02 }); kc(f, .03, .3, K.brass, sx * .07, 1.4, .14); for (const y of [1.27, 1.53]) kc(f, .022, .05, K.brass, sx * .07, y, .11, 'z'); }
        kHaz(f, lw - .14, 0, .82, .1); kb(f, .06, .09, .03, K.brass, 0, 1.18, .11); kp(f, 'Plate_Small', 0, 1.75, .09, .22, .14, { d: .01, pal: { Main: '#dfe8e4' } });
        obsArc(u.a0 + .8, u.a1 - .8, RM.R - u.depth, RM.R, 2.75); },
      coffee(f, u) {   // the Thrace café niche: recessed alcove with a counter, an espresso machine, hanging mugs, a cupboard under; the THRACE plate above
        kFrame(f); kTop(f); kKick(f); const nw = KW - .22;
        kRecess(f, nw, 1.05, 0, 1.5, .09); kb(f, nw, 1.05, .01, K.dark, 0, 1.5, .035);   // alcove, dark back
        kb(f, nw + .1, .05, .42, K.steel, 0, .97, .21); kb(f, nw + .12, .025, .02, K.brass, 0, .97, .43);   // counter and its brass nosing
        for (const sx of [-1, 1]) kp(f, 'Plate_Long', sx * nw / 4, .72, .03, nw / 2 - .03, .4, { d: .03 }); kb(f, .2, .025, .03, K.brass, 0, .78, .07);   // cupboard doors, pull
        const mx = -.17; kb(f, .36, .5, .3, K.steel, mx, 1.25, .2); kb(f, .3, .06, .04, K.dark, mx, 1.42, .36); kp(f, 'Cylinder', mx, 1.62, .06, .32, null, { d: .16, pal: { Accent: '#b9923b' } });   // machine body, panel strip, boiler on top
        kc(f, .04, .08, K.brass, mx - .06, 1.12, .36); kc(f, .04, .08, K.brass, mx + .06, 1.12, .36); kb(f, .3, .025, .14, K.dark, mx, 1.01, .33); kGauge(f, mx + .1, 1.33, .355, .04);   // group heads, drip tray, pressure gauge
        kc(f, .08, .09, K.paper, mx, 1.04, .33);   // a cup under the spouts
        kc(f, .02, .5, K.brass, .2, 1.82, .15, 'x'); for (let k = 0; k < 3; k++) { const x = .04 + k * .13; kc(f, .012, .08, K.brass, x, 1.78, .15); kc(f, .08, .09, [K.paper, K.red, K.paper][k], x, 1.7, .15); }   // mug rail and hanging mugs
        kc(f, .11, .2, K.rust, .3, 1.1, .2); kc(f, .06, .05, K.dark, .3, 1.22, .2);   // a tin of grounds
        kp(f, 'Plate_Long', 0, 2.25, .03, .74, .22, { d: .02 }); const pl = mountScreen(f, 'thrace', true, .62, .17, 0, 2.25, .06, 'coffee#' + u.id, { deco: true }); pl.isPickable = false;
        obsArc(u.a0 + .8, u.a1 - .8, RM.R - u.depth, RM.R, 2.75); },
      breaker(f, u) {   // breaker cabinet with a kit-plate door, two gauges, knobs and a latch; kit pipe block on top; conduit to cornice and plinth
        kFrame(f); kTop(f); kKick(f); kb(f, .8, .92, .2, K.steel, 0, 1.55, .1); kp(f, 'Plate_Details', 0, 1.55, .2, .74, .84, { d: .02 }); for (const x of [-.18, .12]) kGauge(f, x, 1.8, .235, .075);
        kb(f, .05, .14, .04, K.brass, .32, 1.5, .24); for (const x of [-.2, -.05, .1]) kp(f, 'Output_Small', x, 1.38, .22, .1, null, { d: .02 }); for (const y of [1.3, 1.82]) kc(f, .04, .07, K.frame, -.38, y, .21);
        kp(f, 'Pipes_Small', -.18, 2.15, .03, .36); kp(f, 'Vent_2', .3, 2.15, .03, .22);
        kc(f, .085, Ky1 - 2.01, K.pipe, .1, (2.01 + Ky1) / 2, .09); kc(f, .085, 1.09 - Ky0, K.pipe, .1, (1.09 + Ky0) / 2, .09); for (const y of [2.42, .7]) kt(f, .125, .02, K.steel, .1, y, .09);
        obsArc(u.a0 + .8, u.a1 - .8, RM.R - u.depth, RM.R, 2.75); } };
    // ---- stations built into their units (Dave 2026-12-02: rebuild them, built in, simple bezels like the main viewer). One flat backboard spans the unit
    // pilaster to pilaster (perforated, for the electronics behind it); the desk, the sloped control deck, the screen housing, the hood and the cable trunk
    // all hang off it, so the station reads as part of the wall. Screens sit in plain bezels: steel surround, thin brass lip, dark glass.
    const bezel = (par, n, passive, w, hh, x, y, z, ry, con, extra) => { const nd = new B.TransformNode('bez:' + n, sc); nd.parent = par; nd.position.set(x, y, z); nd.rotation.y = ry || 0;
      bx('bzf', nd, w + .1, hh + .1, .05, M.frame, 0, 0, .025); bx('bzb', nd, w + .03, hh + .03, .015, M.brass, 0, 0, .055); bx('bzg', nd, w + .006, hh + .006, .01, M.dark, 0, 0, .066);
      return mountScreen(nd, n, passive, w, hh, 0, 0, .073, con, extra); };
    const unitBoard = u => { const half = (u.a1 - u.a0) / 2 * Dg, Rb = RM.R * Math.cos(half) - .005, W = 2 * RM.R * Math.sin(half) - pw - .02, fb = frameAt('board:' + u.id, u.a, Rb);
      kb(fb, W, Ky1 - Ky0, .03, K.panel, 0, Kmid, .015); for (const y of [Ky0 + .035, Ky1 - .035]) kb(fb, W, .07, .07, K.frame, 0, y, .035);   // perforated backboard, rails top and bottom
      kp(fb, 'Vent_3', -W / 4, 2.56, .03, W / 2 - .12, .17, { d: .03 }); kp(fb, 'Vent_3', W / 4, 2.56, .03, W / 2 - .12, .17, { d: .03 });
      return { fb, W, Rb }; };
    const buildConsole = (u, specs, con, st) => { const { fb, W, Rb } = unitBoard(u), Wd = W - .12, dz = .58;
      kb(fb, Wd - .06, .1, dz - .06, K.dark, 0, Ky0 + .05, (dz - .06) / 2);   // recessed toe kick
      kb(fb, Wd, .55, dz, K.steel, 0, Ky0 + .1 + .275, dz / 2);   // desk cabinet
      const nv = Math.max(2, Math.round(Wd / .75)); for (let k = 0; k < nv; k++) kp(fb, 'Vent_5', -Wd / 2 + (k + .5) * Wd / nv, .52, dz, Math.min(.6, Wd / nv - .12), null, { d: .03 });   // cooling vents along the front
      kb(fb, Wd + .04, .04, dz + .04, K.frame, 0, .82, (dz + .04) / 2); kc(fb, .04, Wd + .04, K.brass, 0, .82, dz + .04, 'x');   // desk top, brass nosing
      const sl = new B.TransformNode('deck:' + u.id, sc); sl.parent = fb; sl.position.set(0, .98, .26); sl.rotation.x = .62;   // sloped control deck rising toward the wall
      kb(sl, Wd - .1, .38, .05, K.frame, 0, 0, 0); kb(sl, Wd - .18, .3, .01, K.recess, 0, 0, .028);
      const cols = Math.floor((Wd - .3) / .07);
      for (let r = 0; r < 3; r++) for (let c = 0; c < cols; c++) { if ((c % 9) === 4) continue; const hsh = (r * 131 + c * 71 + (u.id.length * 17)) % 29; kb(sl, .045, .045, .022, hsh === 3 ? K.ochre : hsh === 11 ? K.red : hsh === 19 || hsh === 23 ? K.paper : K.dark, -((cols - 1) * .07) / 2 + c * .07, -.09 + r * .07, .04); }   // key rows, a gap every nine
      for (const x of [-Wd / 2 + .2, Wd / 2 - .2]) { kc(sl, .07, .03, K.brass, x, .1, .045, 'z'); kc(sl, .07, .03, K.brass, x, -.08, .045, 'z'); }   // rotary knobs
      // screen housing on the backboard, then the screens in plain bezels
      const yS = 1.5, n = specs.length; kb(fb, Wd, .86, .12, K.frame, 0, yS, .06);
      const lay = n >= 4 ? specs.map((sp, i) => [sp, -Wd / 2 + (i + .5) * Wd / n, Wd / n - .2, .56, 0]) :
        n === 3 ? [[specs[0], 0, .92, .62, 0], [specs[1], -Wd / 2 + .38, .56, .44, .22], [specs[2], Wd / 2 - .38, .56, .44, -.22]] : specs.map((sp, i) => [sp, (i - (n - 1) / 2) * .9, .8, .56, 0]);
      for (const [sp, x, w, hh, ry] of lay) { const p = bezel(fb, sp.n, !!sp.passive, w, hh, x, yS, .12 + Math.abs(ry) * .25, ry, con, { station: sp.passive ? -1 : st, pages: sp.pages || null }); p.isPickable = true; }
      kb(fb, Wd + .08, .08, .4, M.hood, 0, 2.05, .2); kb(fb, Wd + .08, .05, .03, M.brass, 0, 2.01, .4);   // hood over the screens, brass edge
      for (const sx of [-1, 1]) { kc(fb, .07, Ky1 - 2.09, K.pipe, sx * (Wd / 2 - .12), (2.09 + Ky1) / 2, .07); kc(fb, .05, Ky1 - 2.09, K.rust, sx * (Wd / 2 - .22), (2.09 + Ky1) / 2, .06); }   // cable trunks up to the cornice
      obsArc(u.a0 + .8, u.a1 - .8, Rb - dz - .06, RM.R, 2.2); shadows.blobs.push([...P(u.a, Rb - dz / 2), W * .9, .8, face(u.a * Dg)]); return { fb, W, Rb }; };
    for (const u of units) {
      const f = frameAt('unit:' + u.id, u.a), spanIn = (u.a1 - u.a0) * Dg * RM.R - pw;
      if (UNITGLB[u.type] && manifest[UNITGLB[u.type]] && window.CIC_ART === 'glb') {   // generated units: only the coffee niche now (the rest are built in code, KIT); ?art=glb brings the generated ones back
        if (u.type === 'shaft') { fitUnit(u, f, UNITGLB[u.type], hd => hatchLamp(f, u.id, .405, 2.18, surfZ(f, hd, .405, 2.18, .1, .18) + .02, true));
          for (const sx of [-1, 1]) { const [bxp, bzp] = P(u.a + sx * (.5 / RM.R) / Dg, RM.R - .2); BP.push({ x: bxp, z: bzp, y: 1.1, type: 'handhold', tag: u.id }); } obsArc(u.a0 + .8, u.a1 - .8, RM.R - .2, RM.R, 2.75); continue; }
        if (u.type === 'coffee') { fitUnit(u, f, UNITGLB[u.type], hd => { const z = surfZ(f, hd, .02, 2.39, .26, .05) + .02, pl = mountScreen(f, 'thrace', true, .62, .17, .02, 2.39, z, 'coffee#' + u.id, { deco: true }); pl.isPickable = false; }); obsArc(u.a0 + .8, u.a1 - .8, RM.R - u.depth, RM.R, 2.75); continue; }
        fitUnit(u, f, UNITGLB[u.type]); if (u.type === 'doorside') { const [hx, hz] = P(u.a + (.3 / RM.R) / Dg, RM.R - .16); BP.push({ x: hx, z: hz, y: 1.35, type: 'handhold', tag: u.id }); }
        obsArc(u.a0 + .8, u.a1 - .8, RM.R - u.depth, RM.R, 2.75); continue; }
      if (KIT[u.type]) { const fk = frameAt('kit:' + u.id, u.a, RM.R * Math.cos(bayW / 2 * Dg)); KIT[u.type](fk, u); continue; }
      if (u.type === 'viewer') {   // three-bay main viewer: one large screen recessed in a framed surround (code-built until its generated unit arrives; no hanging cables)
        const sw = 2.4, sh = 1.35, yc = (u.h[0] + u.h[1]) / 2 + .02, d0 = RM.R - RM.R * Math.cos(1.4 / RM.R), vf = frameAt('viewer', u.a, RM.R - .02 - d0);
        bx('vsur', vf, sw + .5, sh + .44, .26, M.frame, 0, yc, .13); bx('vbez', vf, sw + .16, sh + .14, .06, M.brass, 0, yc, .28); bx('vglass', vf, sw + .02, sh + .02, .02, M.dark, 0, yc, .31); bx('vhood', vf, sw + .62, .12, .42, M.hood, 0, yc + sh / 2 + .3, .2); bx('vsill', vf, sw + .62, .1, .36, M.hood, 0, yc - sh / 2 - .27, .18);
        const v = mountScreen(vf, 'overview', true, sw, sh, 0, yc, .335, 'viewer#' + u.id, { frameH: (sh + .44) * 1.08 }); shadows.walls.push([u.a * Dg, yc, sw + .9, sh + .8, RM.R - .03 - d0]); continue; }
      if (u.type === 'engineering') {   // engineering: one column on the unit's centre line (Dave: readout above the gauges, not side by side across the bays): annunciator, digital readout, gauge panel
        const { fb, W } = unitBoard(u), con = 'eng#' + u.id; kb(fb, 1.24, 1.95, .1, K.frame, 0, 1.47, .05);   // column housing
        const an = bezel(fb, 'annun', true, .5, .3, 0, 2.18, .1, 0, con); an.metadata.station = 2;
        bezel(fb, 'eng', false, 1.0, .56, 0, 1.68, .1, 0, con, { station: 2 }); bezel(fb, 'engdials', false, 1.0, .62, 0, 1.0, .1, 0, con, { station: 2 });
        kb(fb, 1.0, .06, .22, K.frame, 0, .58, .11); kc(fb, .03, .9, K.brass, 0, .62, .23, 'x'); kHaz(fb, .8, 0, .48, .03);   // a rest rail under the gauges, hazard band
        for (const sx of [-1, 1]) kp(fb, 'Pipes_Long', sx * (W / 2 - .45), 1.45, .03, .5, 1.58, { d: .1, pal: { Accent: '#b9923b' } });   // service runs either side
        kKick(fb); shadows.walls.push([u.a * Dg, 1.4, 1.5, 2.0, RM.R - .03]); obsArc(u.a0 + .8, u.a1 - .8, RM.R - u.depth, RM.R, 2.2); continue; }
      if (u.type === 'console') {   // stations: built in code into their unit (buildConsole); the crew seat and crew member from the layout
        const spec = { tactical: ['ink_tactical', [{ n: 'tac', st: 1 }, { n: 'tid', st: 1 }, { n: 'fire', st: 1, pages: ['fire', 'engage', 'payload', 'probes'] }], 1, { who: 'Dace', clip: 'dace_sit.glb' }],
          nav: ['ink_nav', [{ n: 'nav', st: 3 }, { n: 'helm', passive: true }, { n: 'comms', st: 3 }], 3, { who: 'Abara', clip: 'abara_sit.glb' }],
          science: ['ink_science', [{ n: 'em', st: 0 }, { n: 'opt', st: 0 }, { n: 'ir', st: 0 }, { n: 'contacts', st: 0 }], 0, { who: 'Quill', clip: 'quill_sit.glb' }] }[u.id];
        const [key, specs, stn, crew] = spec; buildConsole(u, specs, key + '#' + u.id, stn);
        if (crew) { const s = L.floor.find(q => q.id === 'seat_' + u.id), [sx, sz] = P(s.a, s.Rc), ry = face(s.a * Dg) + Math.PI;
          slot('ink_seat', rt => box('isfb', .55, .9, .55, pbr('#3a4038'), rt, 0, .45, 0), g, sx, 0, sz, { id: 'seat_' + key, ry, ground: true, size: 1.0 });
          BP.push({ x: sx, z: sz, y: 1, type: 'belt', tag: key }); shadows.blobs.push([sx, sz, 1.05, 1.05, 0]);
          if (window.CREWANIM) { _ci(); CREWANIM.actor(g, { who: crew.who, body: crew.clip, clip: crew.clip, x: sx, z: sz, ry, hipY: window.INK_HIPY == null ? .56 : window.INK_HIPY, hipZ: window.INK_HIPZ == null ? -.06 : window.INK_HIPZ }).catch(e => console.warn('crewanim', crew.who, e)); } }
        continue; }
    }
    // ---- floor furniture from the layout
    const fl = id => L.floor.find(q => q.id === id), dais = fl('dais');
    slot('ink_couch', rt => box('icfb', .8, 1, 1.6, pbr('#3a4038'), rt, 0, .5, 0), g, dais.x, .14, dais.z, { id: 'cochair', ry: 0, ground: true, size: 1.6 }); shadows.blobs.push([dais.x, dais.z, 1.5, 1.8, 0, .14]);
    { const t = fl('chart_table'), [x, z] = P(t.a, t.Rc), ch = L.eye.chair, ang = Math.atan2(ch[2] - z, ch[0] - x), n = new B.TransformNode('charttable', sc); n.parent = g; n.position.set(x, 0, z); n.rotation.y = Math.atan2(Math.cos(ang), Math.sin(ang));   // local +z toward the chair
      bx('ctped', n, .6, .8, .45, M.kit, 0, .4, 0); bx('ctbase', n, .9, .06, .7, M.frame, 0, .03, 0); const top = bx('cttop', n, t.w, .07, t.d, M.frame, 0, t.h - .03, 0); bx('ctrim', n, t.w + .04, .03, t.d + .04, M.brass, 0, t.h + .01, 0);
      const st2 = B.MeshBuilder.CreatePlane('chartscr', { width: t.w - .26, height: t.d - .22 }, sc); const cm2 = new B.StandardMaterial('chartscrM', sc); cm2.disableLighting = true; cm2.emissiveTexture = ptex('chartScrTex', 256, 192, (q, w, hh) => { q.fillStyle = '#050a09'; q.fillRect(0, 0, w, hh); q.strokeStyle = 'rgba(61,219,208,.18)'; q.lineWidth = 1; for (let k = 16; k < w; k += 16) { q.beginPath(); q.moveTo(k, 0); q.lineTo(k, hh); q.stroke(); } for (let k = 16; k < hh; k += 16) { q.beginPath(); q.moveTo(0, k); q.lineTo(w, k); q.stroke(); } }, 1, 1); st2.material = cm2; st2.parent = n; st2.position.set(0, t.h + .03, 0); st2.rotation.x = Math.PI / 2; st2.isPickable = false;
      for (const [dx, dz, w2, d2] of [[0, -t.d / 2 - .1, t.w + .2, .04], [0, t.d / 2 + .1, t.w + .2, .04], [-t.w / 2 - .1, 0, .04, t.d + .2], [t.w / 2 + .1, 0, .04, t.d + .2]]) bx('ctrail', n, w2, .04, d2, M.brass, dx, t.h - .06, dz);
      for (const [dx, dz] of [[0, -t.d / 2 - .1], [0, t.d / 2 + .1], [-t.w / 2 - .1, 0], [t.w / 2 + .1, 0]]) { const v = B.Vector3.TransformCoordinates(new B.Vector3(dx, 0, dz), n.computeWorldMatrix(true)), gp = g.getAbsolutePosition(); BP.push({ x: v.x - gp.x, z: v.z - gp.z, y: t.h, type: 'rail', tag: 'chart' }); }
      const r2 = Math.hypot(t.w, t.d) / 2 + .05; obs.push({ x0: x - r2 * .8, x1: x + r2 * .8, z0: z - r2 * .8, z1: z + r2 * .8, y0: 0, y1: t.h }); shadows.blobs.push([x, z, t.w + .4, t.d + .4, n.rotation.y]); }
    { const pp = fl('pell_pedestal'); obs.push({ x0: pp.x - pp.r, x1: pp.x + pp.r, z0: pp.z - pp.r, z1: pp.z + pp.r, y0: 0, y1: pp.h }); shadows.blobs.push([pp.x, pp.z, .9, .9, 0]); }
    // ---- weld the code-built kit per material: a handful of draw calls, one ink outline width
    let wi = 0; for (const [mat, ms] of parts) { const mm = ms.length > 1 ? B.Mesh.MergeMeshes(ms, true, true, undefined, false, false) : ms[0]; if (!mm) continue; mm.material = mat; mm.name = 'cickit' + (wi++); mm.setParent(g); mm.isPickable = false; mm.metadata = { outlineW: .008 }; }
    if (CIC_METAL.on) { g.getChildMeshes(false).forEach(m => { if (/^(cickit\d*|cornice|plinth|dome|rib)/.test(m.name) && metalize(m, m.material === K.panel ? 'perf' : (m.material === M.panel || m.material === M.panelD) ? 'rib' : 'paint')) CIC_METAL.n++;   /* the bay back sheets get the perforated panel, everything else worn paint */ }); let sweeps = 0; const sw = setInterval(() => { g.getChildMeshes(false).forEach(m => { if (m.isEnabled() && !/^(seat_|cochair|ink_couch)/.test(slotOf(m)) && weatherModel(m, /^ink_(tactical|nav|science)$/.test(slotOf(m))))   /* seats and couch keep their upholstery as made (the metal grain read as damage) */   /* stations: their own colours with the scuffed-metal scratches and pits over them (the grille didn't work) */ CIC_METAL.models = (CIC_METAL.models || 0) + 1; }); if (++sweeps > 25) clearInterval(sw); }, 1200); const fm = sc.getMeshByName('floor:A1'); if (fm) { fm.material = fm.material.clone('floorA1M'); fm.material.albedoTexture = null; fm.material.albedoColor = B.Color3.FromHexString('#56625f'); if (metalize(fm, 'tread')) CIC_METAL.n++; } }
    if (KQ.length) container('kit_qms.glb').then(c => {   // clone the queued kit details from the templates, recolour, merge per colour
      const T = {}, mats = {}, byM = {};
      const matFor = (orig, pal) => { const key = (pal && pal[orig]) || KQPAL[orig] || KQPAL.Main; if (mats[key]) return mats[key]; const mt = key === KQPAL.Light ? pbr(key, { emit: key, ei: .8 }) : pbr(key); mt.zOffset = { Main: 0, DarkGrey: -1, Pipes: -1, Accent: -2, DarkAccent: -2, Glass: -2, Black: -3, Light: -3 }[orig] || 0; return mats[key] = mt; };   // the kit lays accent faces flush on the main ones: a depth offset per layer stops them fighting
      for (const tn of c.transformNodes.concat(c.meshes)) { if (!/^kit_/.test(tn.name) || tn.parent && /^kit_/.test(tn.parent.name)) continue; const n = tn.name.slice(4).replace('Details_Details_', '');
        tn.computeWorldMatrix(true); const inv = tn.getWorldMatrix().clone().invert();
        T[n] = tn.getChildMeshes(false).filter(m => m.getTotalVertices() > 0).map(m => { m.computeWorldMatrix(true); const t = new B.Mesh('kq', sc); const vd = B.VertexData.ExtractFromMesh(m, true, true); vd.transform(m.getWorldMatrix().multiply(inv)); const ix = vd.indices; for (let i = 0; i < ix.length; i += 3) { const a = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = a; } /* our materials use the scene's winding, not the loader's: flip it */ vd.applyToMesh(t); t.setEnabled(false); t.metadata = { kmat: m.material ? m.material.name.replace(/\.\d+$/, '') : 'Main' }; return t; }); }
      for (const q of KQ) for (const t of T[q.n] || []) { const m = t.clone('kq', null); m.setEnabled(true); m.parent = q.f; m.position.set(q.x, q.y, q.z); m.scaling.set(q.sx, q.sy, q.sz); m.rotation.z = q.rz; m.computeWorldMatrix(true); const mt = matFor(t.metadata.kmat, q.pal); (byM[mt.uniqueId] || (byM[mt.uniqueId] = [mt, []]))[1].push(m); }
      let ki = 0; for (const k in byM) { const [mt, ms] = byM[k], mm = B.Mesh.MergeMeshes(ms, true, true, undefined, false, false); if (!mm) continue; mm.material = mt; mm.name = 'panelkq' + (ki++); mm.setParent(g); mm.isPickable = false; if (CIC_METAL.on && metalize(mm, 'paint')) CIC_METAL.n++; mm.freezeWorldMatrix(); mm.metadata = { outlineW: .006 }; }
      for (const n in T) T[n].forEach(t => t.dispose()); c.dispose && 0; window.CIC_KITQ = { pieces: KQ.length, meshes: ki };
    }).catch(e => console.warn('kit_qms', e));
    inkGround(g, r, shadows);
    window.CIC_SHELL = { units: units.map(u => ({ id: u.id, type: u.type, a0: u.a0, a1: u.a1 })), obs: obs.filter(o => o.unit).length };
  }
  function prop(kind, g, r, h) {
    if (kind === 'cic' && INK) inkCIC(g, r, h);
    else if (kind === 'cic') {
      // five stations on the aft arc: a console on the wall, a seat and a crew member in front of it facing the screens
      for (let i = 0; i < 4; i++) { const a = -.9 + i * .6, s = Math.sin(a), c = -Math.cos(a);
        slot('console', rt => box('consfb', 2, .9, .7, steel, rt, 0, .45, 0), g, s * 4.15, 0, c * 4.15, { id: 'console' + i, ry: -a, ground: true, onload: h => mkScreens(i, h.getChildren()[0]) });
        slot('couch', rt => box('couch', 1.2, .5, .6, pbr('#4a4f7a'), rt, 0, .25, 0), g, s * 3.15, 0, c * 3.15, { id: 'couch' + i, ry: -a + Math.PI, ground: true, size: 1.15 });
        if (window.CREWANIM) { _ci(); const who = ['Quill', 'Castellan', 'Dace', 'Fenwick'][i]; CREWANIM.actor(g, { who, body: ['quill_sit.glb', 'castellan_sit.glb', 'dace_sit.glb', 'fenwick_sit.glb'][i], clip: ['quill_sit.glb', 'castellan_sit.glb', 'dace_sit.glb', 'fenwick_sit.glb'][i], x: s * 3.33, z: c * 3.33, ry: Math.PI - a, hipY: .62, hipZ: -.12 }).catch(e => console.warn('crewanim', who, e)); }   // Quill sits on her own clip; Castellan, Dace and Fenwick wear the SAME clip, retargeted by bone name
        else crewSlot(g, 'crew' + i, s * 3.33, c * 3.33, Math.PI - a, 0); }
      cicDress(g, r, h);
      slot('abara', rt => B.MeshBuilder.CreateCapsule('abfb', { radius: .24, height: 1.7 }, sc), g, -2.2, 0, 1.95, { id: 'abara', ry: Math.PI, ground: true });   // Abara stands at the chart table, glasses on, looking down at the plot
      slot('command_chair', rt => box('chairfb', .7, .9, .7, pbr('#4a4f7a'), rt, 0, .45, 0), g, 0, 0, -.9, { id: 'cochair', ry: 0, ground: true, size: 1.2 });
      if (HS.ok) { mkOverview(g); [['annun', -.72, 2.05], ['helm', -.72, 1.0], ['power', -1.08, 2.05], ['crew', .72, 2.05], ['stores', .72, 1.0], ['probes', 1.08, 2.05]].forEach(([n, d, y]) => mkPassive(g, n, Math.PI / 2 + d, 4.62, y, 1.15)); }
      for (const a of [.5, 2.65]) slot('dc_locker', rt => box('dcfb', .8, 1.6, .4, pbr('#8a2a22'), rt, 0, .8, 0), g, Math.cos(a) * 4.5, 0, Math.sin(a) * 4.5, { id: 'dclocker' + (a < 1 ? 0 : 1), ry: face(a), ground: true, size: 1.2 }); }
    else if (kind === 'berths') {
      for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; slot('bunk', rt => box('bunk', 2.2, 1.6, .9, steel, rt, 0, .8, 0), g, Math.cos(a) * 3.3, 0, Math.sin(a) * 3.3, { id: 'bunk' + i, ry: -a - Math.PI / 2, ground: true, size: 2.2 }); }
      crewSlot(g, 'crewB', 2.4, -2.1, 2.4, 0);
      // the captain's stateroom: a closed 3.4 m round pod under the CIC floor hatch, with the only door on the ship that closes
      const pm = pbr('#34505c', { metal: .3, rough: .7 }); pm.backFaceCulling = false; const NP = 16, DP = 2 * Math.PI / NP, walls = [];
      for (let i = 0; i < NP; i++) { if (i === 3 || i === 4) continue; const w = B.MeshBuilder.CreateCylinder('podwall' + i, { diameter: 3.4, height: 2.3, tessellation: 4, arc: 1 / NP, cap: B.Mesh.NO_CAP, sideOrientation: B.Mesh.DOUBLESIDE }, sc); w.material = pm; w.parent = g; w.position.y = 1.15; w.rotation.y = -((i + 1.5) * DP); w.isPickable = false; walls.push(w); }
      const pf = cyl('podfloor', 3.4, .08, floorM, g, 0, .04, 0); pf.isPickable = false; g.metadata.pod = { walls, r: 1.7 };
      slot('captain_bunk', rt => box('cbfb', 2.1, .6, .9, steel, rt, 0, .3, 0), g, 0, 0, -.95, { id: 'cobunk', ry: face(-Math.PI / 2), ground: true, size: 2.1 });
      slot('captain_desk', rt => box('cdfb', 1.6, .8, .6, steel, rt, 0, .4, 0), g, Math.cos(2.45) * 1.0, 0, Math.sin(2.45) * 1.0, { id: 'codesk', ry: face(2.45), ground: true, size: 1.5 });
      slot('airlock_door', rt => { const d = B.MeshBuilder.CreateTorus('door', { diameter: 1.2, thickness: .1 }, sc); d.material = brass; d.parent = rt; d.rotation.x = Math.PI / 2; return d; }, g, 0, 1.0, 1.66, { id: 'stateroomdoor', ry: Math.PI, size: 1.25 }); }
    else if (kind === 'mess') { slot('messtable', rt => { const t = B.MeshBuilder.CreateTorus('tbl', { diameter: 5.2, thickness: .9, tessellation: 40 }, sc); t.material = steel; t.parent = rt; t.position.y = .85; return t; }, g, 0, 0, 0, { id: 'messtable', ground: true, size: 4.4 }); crewSlot(g, 'crewM1', 1.7, 0, -1.57, 0); crewSlot(g, 'crewM2', -1.2, 1.2, 2.4, 0); for (const [k, a] of [[3, 1.2], [4, 3.9], [5, 5.2]]) crewSlot(g, 'crewM' + k, Math.cos(a) * 1.7, Math.sin(a) * 1.7, -a - Math.PI / 2, 0); galley(g); }
    else if (kind === 'junction') { for (const a of [0, 1.571, 3.142, 4.712]) { const t = B.MeshBuilder.CreateTorus('hatch', { diameter: 1.2, thickness: .12 }, sc); t.material = brass; t.parent = g; t.position.set(Math.cos(a) * (r - .1), 1.2, Math.sin(a) * (r - .1)); t.rotation.z = Math.PI / 2; t.rotation.y = a; } cyl('hub', 1, 2.9, steel, g, 0, 1.45, 0); airlock(g, r); }
    else if (kind === 'utility') {   // the head: 3 toilet stalls, 2 shower pods, 2 washers, sickbay cot and medical locker (spec: heads, showers, laundry, sickbay)
      const wh = cm('#d7dcdc', { rough: .5, metal: .2 }), pan = cm('#3a4c56', { rough: .6, metal: .4 }), blue = cm('#4f86a8', { rough: .2, metal: .1, alpha: .35 }), chrome = cm('#b9c2c6', { metal: .9, rough: .25 });
      [1.3, 1.6, 1.9].forEach((a, k) => { const n = polar(g, a, 3.35);
        box('stalldoor', .9, 1.7, .04, pan, n, 0, 1.0, -.62).isPickable = false;
        for (const sx of [-.47, .47]) box('partition', .04, 1.9, 1.3, pan, n, sx, .95, -.05).isPickable = false;
        slot('head_unit', rt => { const q = new B.TransformNode('headfb', sc); q.parent = rt; cyl('bowl', .38, .34, wh, q, 0, .17, 0); box('tank', .4, .45, .16, wh, q, 0, .55, .25); return q; }, n, 0, 0, .3, { id: 'head' + k, ry: Math.PI, ground: true, size: 1.0 });
        box('stallmark', .12, .12, .02, cm('#101010', { emit: '#3fd38a', ei: 1 }), n, 0, 1.75, -.64).isPickable = false; });
      [4.75, 5.25].forEach((a, k) => { const n = polar(g, a, 3.1); slot('shower_pod', rt => { cyl('shower', 1.0, 2.2, blue, rt, 0, 1.1, 0); return rt.getChildren()[0]; }, n, 0, 0, 0, { id: 'shower' + k, ry: Math.PI, ground: true, size: 1.7 }); });
      [3.8, 4.15].forEach((a, k) => { const n = polar(g, a, 3.25); slot('washer', rt => { box('washer', .85, .95, .75, wh, rt, 0, .48, 0); return rt.getChildren()[0]; }, n, 0, 0, 0, { id: 'washer' + k, ry: Math.PI, ground: true, size: .95 }); });
      { const n = polar(g, .75, 2.7); slot('med_cot', rt => { box('cot', .8, .45, 2.0, wh, rt, 0, .45, 0); return rt.getChildren()[0]; }, n, 0, 0, 0, { id: 'medcot', ry: Math.PI, ground: true, size: 2.0 }); }
      { const n = polar(g, .4, 3.7); slot('dc_locker', rt => { box('medcab', .9, 1.6, .4, wh, rt, 0, 1.0, 0); return rt.getChildren()[0]; }, n, 0, 0, 0, { id: 'medlocker', ry: Math.PI, ground: true, size: 1.2 }); }
    }
    else if (kind === 'array') cyl('tower', 2, 2.2, steel, g, 0, 1.1, 0);
    else if (kind === 'thermal') { slot('pumptower', rt => cyl('tower', 2.8, 2.9, steel, rt, 0, 1.45, 0), g, 0, 0, 0, { id: 'pumptower', ground: true, size: 2.85 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; cyl('pump', .5, 1.2, brass, g, Math.cos(a) * 2.8, .6, Math.sin(a) * 2.8); } }
    else if (kind === 'sink' || kind === 'valve') for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; cyl('tank', .6, 2, pbr('#c9822b'), g, Math.cos(a) * 3.4, 1, Math.sin(a) * 3.4); }
    else if (kind === 'reactor') { slot('reactor', rt => cyl('core', 6, h + 6, pbr('#b5543a'), rt, 0, 0, 0), g, 0, 0, 0, { id: 'reactor', ground: true, size: 5.6 }); cyl('well', 8.4, .2, pbr('#4a2a24'), g, 0, .1, 0); const core = pbr('#ff7a2a', { emit: '#ff6a1a', ei: 1 }); const gl = B.MeshBuilder.CreateTorus('coreglow', { diameter: 5.6, thickness: .12, tessellation: 48 }, sc); gl.material = core; gl.parent = g; gl.position.y = 1.2; life.glow.push({ m: core, lo: .5, hi: 1.6, sp: 1.3 }); }
    else if (kind === 'tubes') {
      // axes (spec): dorsal is -z (the 24 tube caps sit on the dorsal line), port and starboard are -x/+x (the stair shafts), the ventral gallery is +z. Local y runs aft to forward.
      const cols = ['#3ec8e0', '#e0a020', '#e0a020', '#e0a020', '#e0a020', '#4a7cff', '#e8d23a', '#e8d23a', '#e8d23a', '#e8d23a', '#e8d23a', '#e8d23a'];
      for (let i = 0; i < 12; i++) for (const sx of [-1, 1]) { const tm = pbr('#33566a', { emit: cols[i], ei: .6 }); life.glow.push({ m: tm, lo: .25, hi: .9, sp: .6 + i * .07, ph: i * .5 + (sx > 0 ? 1.7 : 0) }); const t = cyl('tube', 2.3, 8.6, tm, g, sx * 2.2, h - 2.35 - 2.45 * i, -2.7); t.rotation.x = Math.PI / 2; }
      box('gallery', 3, 29.4, 1, pbr('#2e5a4a'), g, 0, h - 1.2 - 14.7, 4.2);
      // netted supply shelves in the aisle between the two tube columns, each with a crate stack; ladders up the hall; crew pods on the flanks; spares on the gallery
      for (const i of [1, 3, 5, 7, 9, 11]) { const y = h - 2.35 - 2.45 * i + .6; shelf(g, 0, y, -3.2, -Math.PI / 2); slot('supply_crate', rt => box('cratefb', .8, .7, .8, cm('#6b7a3a'), rt, 0, .35, 0), g, 0, y - .4 + .025, -2.7, { id: 'stack' + i, ry: 0, ground: true, size: .9 }); }
      ladder(g, 0, 1.0, -0.3, h - 2.0, -Math.PI / 2); ladder(g, 0, 1.0, 2.9, h - 2.0, -Math.PI / 2);
      { const lm = pbr('#51606a', { metal: .6, rough: .5 }); for (const lv of [5, 15, 25]) { box('landing', 2.0, .12, 4.7, lm, g, 0, lv - .06, 1.15); for (const [bx, bz, bw, bd] of [[-1, 1.15, .04, 4.7], [1, 1.15, .04, 4.7], [0, 3.5, 2, .04], [0, -1.2, 2, .04]]) box('lrail', bw, .9, bd, lm, g, bx, lv + .45, bz); } }   // catwalk landings at the ladder (5, 15, 25 m)
      [[5.5, -1], [15.5, 1], [25.5, -1]].forEach(([y, s]) => bunkPod(g, s * 3.95, y, 0));
      for (let i = 0; i < 9; i++) slot('warhead', rt => cyl('spare', .5, 2.2, cm(['#b5543a', '#6b7a3a', '#c9a24a'][i % 3], { rough: .6, metal: .4 }), rt, 0, 0, 0), g, (i % 2 ? .7 : -.7), 3 + i * 3.0, 3.55, { id: 'spare' + i, rz: Math.PI / 2, size: 2.3 });
      for (const sx of [-1, 1]) slot('tubebase', rt => cyl('tbfb', 2.3, 2, pbr('#33566a'), rt, 0, 0, 0), g, sx * 2.2, h - 2.35 - 2.45 * 1, 2.4, { id: 'tubebase' + (sx < 0 ? 'p' : 's'), ry: 0 });
    }
  }
  R.forEach(r => {
    const g = new B.TransformNode('room:' + r.id, sc); g.position.y = r.y; g.metadata = { room: r }; roomG[r.id] = g;
    const fl = cyl('floor:' + r.id, r.r * 2, .3, floorM, g, 0, -.15, 0); fl.metadata = { floor: r.id };
    {   // the cylinder's own cap UVs smear the tile into radial streaks at grazing angles: re-map the top face to a planar, metre-true tile (3.2 m), like the bump map
      const P = fl.getVerticesData(B.VertexBuffer.PositionKind), N = fl.getVerticesData(B.VertexBuffer.NormalKind), U = fl.getVerticesData(B.VertexBuffer.UVKind).slice();
      for (let i = 0; i < P.length / 3; i++) if (N[i * 3 + 1] > .9) { U[i * 2] = P[i * 3] / 9.6 + .5; U[i * 2 + 1] = P[i * 3 + 2] / 9.6 + .5; }   // x3 texture scale = one tile per 3.2 m
      fl.setVerticesData(B.VertexBuffer.UVKind, U); const T = new Float32Array(P.length / 3 * 4); for (let i = 0; i < P.length / 3; i++) { T[i * 4] = 1; T[i * 4 + 3] = -1; } fl.setVerticesData(B.VertexBuffer.TangentKind, T);   // explicit tangents: without them the bump frame comes from per-triangle UV derivatives and the fan shows as dark/light wedges
      }
    // wall = 24 arc panels (each its own mesh so the ones between the camera and the character can fade), with ribs between them
    const NS = 24, DA = 2 * Math.PI / NS; g.metadata.segs = []; for (let i = 0; i < NS; i++) g.metadata.segs.push({ items: [], vis: 1, a: i * DA + DA / 2 });
    const segOf = a => Math.floor((((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / DA), segAdd = (a, ms) => { const sg = g.metadata.segs[segOf(a)]; ms.forEach(m => { if (m && m.material !== undefined) sg.items.push(m); }); };
    g.metadata.segAdd = segAdd;
    for (let i = 0; i < NS; i++) { const w = B.MeshBuilder.CreateCylinder('wall' + i, { diameter: r.r * 2, height: r.h, tessellation: 4, arc: 1 / NS, cap: B.Mesh.NO_CAP, sideOrientation: B.Mesh.BACKSIDE }, sc); w.material = wallM; w.parent = g; w.position.y = r.h / 2; w.rotation.y = -((i + 1.5) * DA); w.isPickable = false; g.metadata.segs[i].items.push(w);
      if (!INK) { const rb = box('rib', .14, r.h, .16, steel, g, Math.cos(i * DA) * (r.r - .07), r.h / 2, Math.sin(i * DA) * (r.r - .07)); rb.rotation.y = -i * DA + Math.PI / 2; rb.isPickable = false; g.metadata.segs[i].items.push(rb); } }   // inked room: no vertical ribs (Dave, 2026-12-02)
    const inkA1 = INK && r.id === 'A1';   // the inked control room builds its own trim, shaft doors and dome from hunt/cic_layout.js (inkCIC)
    if (!inkA1) for (const yy of [.12, r.h - .06]) { const t = B.MeshBuilder.CreateTorus('trim', { diameter: r.r * 2 - .3, thickness: yy < 1 ? .16 : .1, tessellation: 64 }, sc); t.material = INK ? steel : brass; t.parent = g; t.position.y = yy; t.isPickable = false; }
    if (!INK) for (const rr of [r.r * .35, r.r * .7, r.r - .2]) { const t = B.MeshBuilder.CreateTorus('ring', { diameter: rr * 2, thickness: .04, tessellation: 64 }, sc); t.material = ringM; t.parent = g; t.position.y = .04; t.isPickable = false; }
    if (!inkA1) for (const sx of [-1, 1]) { slot('hatch', rt => { const d = B.MeshBuilder.CreateTorus('door', { diameter: 1.2, thickness: .12 }, sc); d.material = brass; d.parent = rt; d.rotation.z = Math.PI / 2; d.isPickable = false; return d; }, g, sx * (r.r - .05), 1.0, 0, { id: 'hatch:' + r.id + (sx < 0 ? 'p' : 's'), ry: sx < 0 ? Math.PI / 2 : -Math.PI / 2, onload: h => segAdd(sx < 0 ? Math.PI : 0, h.getChildMeshes()) }); segAdd(sx < 0 ? Math.PI : 0, [slots['hatch:' + r.id + (sx < 0 ? 'p' : 's')].fb]); }
    prop(r.kind, g, r.r, r.h);
    // wall annunciator strips: a dark plate with three LEDs (per-LED blink phase), at the panel seams, skipping the two door positions
    const hs = r.kind === 'tubes' ? [2, 8, 14, 20, 26] : [1.9], step = r.kind === 'tubes' ? 4 : 2;
    if (!(INK && r.kind === 'cic')) for (let i = 1; i < NS; i += step) { const a = (i + .5) * DA; if (Math.abs(Math.sin(a)) < .28) continue; if (r.kind === 'junction' && Math.abs(Math.cos(a)) < .5 && Math.sin(a) < 0) continue; for (const y of hs) { const px = Math.cos(a) * (r.r - .05), pz = Math.sin(a) * (r.r - .05), ms = [];
      const pl = box('strip', .56, .2, .04, pbr('#0e1417', { metal: .5, rough: .5 }), g, px, y, pz); pl.rotation.y = -a + Math.PI / 2; pl.isPickable = false; ms.push(pl);
      for (let q = -1; q <= 1; q++) { const k = (i * 5 + q * 3 + y * 2 + r.id.length) & 7, l = box('led', .09, .09, .03, ledM[k], g, px + Math.sin(a) * q * .17 * -1 * -1 - Math.sin(a) * 0, y, pz); l.position.x = px - Math.sin(a) * q * .17; l.position.z = pz + Math.cos(a) * q * .17; l.position.x += -Math.cos(a) * .02; l.position.z += -Math.sin(a) * .02; l.rotation.y = -a + Math.PI / 2; l.isPickable = false; ms.push(l); }
      segAdd(a, ms); } }
  });

  Object.values(roomG).forEach(g => g.getChildMeshes().forEach(m => { if (SOLIDN.test(m.name.replace(/\d+$/, ''))) addObs(m, m, true); }));
  // ---- starfield, planet and sun behind the hull
  const skyM = new B.StandardMaterial('skyM', sc); skyM.backFaceCulling = false; skyM.disableLighting = true;
  skyM.emissiveTexture = ptex('stars', 2048, 1024, (g, w, h) => {
    g.fillStyle = '#01030a'; g.fillRect(0, 0, w, h);
    for (const [x, y, rr, c] of [[500, 380, 520, '40,60,130'], [1500, 640, 600, '90,40,90'], [1000, 200, 400, '30,90,110']]) { const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(' + c + ',.22)'); gr.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    for (let i = 0; i < 2600; i++) { const b = rnd() ** 3, c = rnd() < .15 ? '255,200,150' : rnd() < .3 ? '170,200,255' : '255,255,255'; g.fillStyle = 'rgba(' + c + ',' + (.25 + .75 * b) + ')'; const s = .8 + 2.2 * b; g.fillRect(rnd() * w, rnd() * h, s, s); } }, 1, 1);
  const sky = B.MeshBuilder.CreateSphere('sky', { diameter: 1800, segments: 24 }, sc); sky.material = skyM; sky.infiniteDistance = true; sky.isPickable = false;
  const planetM = new B.StandardMaterial('planetM', sc); planetM.disableLighting = true;
  planetM.emissiveTexture = ptex('planet', 512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); [['#3a5a6e', 0], ['#7a9aa6', .2], ['#4d6c7a', .35], ['#9fb5a8', .5], ['#566f7e', .7], ['#2c4655', 1]].forEach(([c, o]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(255,255,255,' + rnd() * .08 + ')'; g.fillRect(0, rnd() * h, w, 1 + rnd() * 5); } }, 1, 1);
  const planet = B.MeshBuilder.CreateSphere('planet', { diameter: 340, segments: 48 }, sc); planet.material = planetM; planet.position.set(-420, -90, -560); planet.isPickable = false;
  const sun = B.MeshBuilder.CreateSphere('sun', { diameter: 26 }, sc); sun.material = pbr('#fff6dc', { emit: '#fff1c0', ei: 2 }); sun.position.set(380, 620, 330); sun.isPickable = false;

  // ---- exterior: a submarine-like teardrop. Blunt rounded bow, tapered stern with a shroud ring and cruciform tail planes, and broad flank sponsons
  // (port/starboard) that hold the main heat-sink tanks and the four radiator-blade channels. Only drawn in ship view. Press V to run the blades out.
  const extG = new B.TransformNode('ext', sc), plate = pbr('#222e35', { metal: .6, rough: .45 }), bone = pbr('#d8d4c4', { rough: .6 }), amberM = pbr('#101010', { emit: '#ff8a3a', ei: 1 });
  const TC = ['#3ec8e0', '#e0a020', '#e0a020', '#e0a020', '#e0a020', '#4a7cff', '#e8d23a', '#e8d23a', '#e8d23a', '#e8d23a', '#e8d23a', '#e8d23a'];
  for (const x of [15, 21, 112, 118]) cyl('band', SKIN_R * 2 + .3, 1.3, bone, extG, 0, yOf(x), 0);
  nose.scaling.y = 1.9;   // blunt ellipsoid bow (the translucent hull dome follows)
  { const bow = B.MeshBuilder.CreateSphere('bow', { diameter: SKIN_R * 2, slice: .5, segments: 32 }, sc); bow.material = plate; bow.parent = extG; bow.position.y = yOf(12); bow.scaling.y = 1.9;
    const dock = B.MeshBuilder.CreateTorus('dock', { diameter: 2.6, thickness: .4, tessellation: 32 }, sc); dock.material = brass; dock.parent = extG; dock.position.y = yOf(12) + 13.2;
    const dome = B.MeshBuilder.CreateSphere('dome', { diameter: 2.4, slice: .5 }, sc); dome.material = pbr('#6f8fa0', { metal: .7, rough: .25 }); dome.parent = extG; dome.position.set(0, yOf(12) + 2, 5.4); dome.rotation.x = Math.PI / 2; }
  { const tp = B.MeshBuilder.CreateCylinder('taper', { diameterTop: 14.3, diameterBottom: 5.6, height: 22, tessellation: 48 }, sc); tp.material = plate; tp.parent = extG; tp.position.y = 13;
    const sh = B.MeshBuilder.CreateTorus('shroud', { diameter: 5.8, thickness: .9, tessellation: 40 }, sc); sh.material = steel; sh.parent = extG; sh.position.y = 2.2;
    for (let i = 0; i < 4; i++) { const f = box('tailplane', .25, 9, 5.2, plate, extG, 0, 10, 0); const pv = new B.TransformNode('tp', sc); pv.parent = extG; pv.rotation.y = i * Math.PI / 2 + Math.PI / 4; f.parent = pv; f.position.set(0, 10, 0); f.position.z = 6.4; f.rotation.x = .0; }
    const fl = B.MeshBuilder.CreateCylinder('plume0', { diameterTop: 2.6, diameterBottom: .2, height: 6, tessellation: 16 }, sc); fl.material = amberM; fl.parent = extG; fl.position.set(0, -5, 0); life.glow.push({ m: amberM, lo: .5, hi: 1.7, sp: 3.1 }); }
  // flank sponsons: long ellipsoids, translucent like the hull so the sink tanks inside show; beam over both comes to about 23 m
  const SP0 = yOf(118), SP1 = yOf(30), SPL = SP1 - SP0, SPC = (SP0 + SP1) / 2, ZS = 8.6, sponM = pbr('#10171b', { metal: .5, rough: .55, alpha: .3 }), tankM = [];
  const bladeM = pbr('#1a1f23', { metal: .4, rough: .5, emit: '#e0702a', ei: .1 }), slotM = pbr('#05080a'), hinges = [];
  for (const sz of [-1, 1]) {
    const sp = B.MeshBuilder.CreateSphere('sponson', { diameter: 1, segments: 28 }, sc); sp.material = sponM; sp.parent = extG; sp.position.set(sz * ZS, SPC, 0); sp.scaling.set(6.2, SPL, 7.5);
    [3, 4.2, 4.6, 4.2, 3].forEach((d, k) => { const tm = pbr('#aab4b8', { metal: .8, rough: .35, emit: '#ff7a2a', ei: .15 }); life.glow.push({ m: tm, lo: .1, hi: .6, sp: .35, ph: k * .9 + sz }); const tk = B.MeshBuilder.CreateCapsule('sinktank', { radius: d / 2, height: 14, tessellation: 20 }, sc); tk.material = tm; tk.parent = extG; tk.position.set(sz * ZS, SPC + (k - 2) * 15.5, 0); });
    for (const sx of [-1, 1]) { const xs = sz * (ZS + 6.2 / 2 * Math.sqrt(1 - Math.pow(1.6 / 3.75, 2))), z = sx * 1.6;
      box('channel', .3, SPL * .82, .5, slotM, extG, xs - sz * .1, SPC, z);
      for (const o of [-18.5, 18.5]) { const hg = new B.TransformNode('hinge', sc); hg.parent = extG; hg.position.set(xs, SPC + o, z); hg.scaling.x = .02; hinges.push(hg); const bl = box('blade', 6, 36, .14, bladeM, hg, sz * 3, 0, 0); bl.isPickable = false; } }
    const nav = pbr('#101010', { emit: sz < 0 ? '#ff3030' : '#30ff60', ei: 1.5 }), nl = B.MeshBuilder.CreateSphere('nav', { diameter: .6 }, sc); nl.material = nav; nl.parent = extG; nl.position.set(sz * (ZS + 3.2), SP1 - 4, 0); life.glow.push({ m: nav, lo: .1, hi: 2.4, sp: 2.2, strobe: 1, ph: sz }); }
  const FINS = { v: 0, to: 0, hinges, bladeM };
  // dorsal tube deck caps: 12 per side, glowing the tube's colour cue
  for (let i = 0; i < 12; i++) for (const sz of [-1, 1]) { const cm = pbr('#1a2328', { emit: TC[i], ei: .5, metal: .6 }); life.glow.push({ m: cm, lo: .2, hi: .8, sp: .6 + i * .07, ph: i * .5 + (sz > 0 ? 1.7 : 0) });
    const cap = cyl('cap', 1.7, .35, cm, extG, sz * 2.2, roomG['T'].position.y + 31 - 2.35 - 2.45 * i, -SKIN_R - .1); cap.rotation.x = Math.PI / 2; }
  extG.getChildMeshes().forEach(m => { m.isPickable = false; });
  // ---- dust motes drifting in the current room
  const dustT = ptex('dustT', 32, 32, g => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }, 1, 1);
  const dust = new B.ParticleSystem('dust', 160, sc); dust.particleTexture = dustT; dust.emitter = new B.Vector3(0, 0, 0); dust.minEmitBox = new B.Vector3(-4, .2, -4); dust.maxEmitBox = new B.Vector3(4, 2.7, 4);
  dust.color1 = new B.Color4(.8, .9, 1, .35); dust.color2 = new B.Color4(1, .9, .7, .2); dust.colorDead = new B.Color4(1, 1, 1, 0); dust.minSize = .006; dust.maxSize = .02; dust.minLifeTime = 6; dust.maxLifeTime = 12; dust.emitRate = 20;
  dust.direction1 = new B.Vector3(-.06, -.015, -.06); dust.direction2 = new B.Vector3(.06, .05, .06); dust.minEmitPower = .3; dust.maxEmitPower = 1; dust.preWarmCycles = 80; dust.preWarmStepOffset = 5; 

  // ---- character, camera, interaction
  const who = B.MeshBuilder.CreateCapsule('who', { radius: .3, height: 1.7 }, sc); who.material = pbr('#c9a24a', { emit: '#3a2c08', ei: 1 }); who.isPickable = false;
  let plR = null; const plRoot = slot('player', rt => B.MeshBuilder.CreateBox('plfb', { size: .01 }, sc), who, 0, -.95, 0, { id: 'player', ground: true, onload: (h, root) => { plR = root; who.visibility = 0; } });   // the standing crewman replaces the gold capsule once the GLB is in
  const faceMove = (dx, dz) => { if (plR && Math.hypot(dx, dz) > 1e-4) { const t = Math.atan2(dx, dz); let d = t - plR.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); plR.rotation.y += d * .25; } };
  const cam = new B.ArcRotateCamera('cam', .6, 1.0, 11, new B.Vector3(0, 120, 0), sc); cam.lowerRadiusLimit = 3; cam.upperRadiusLimit = 220; cam.upperBetaLimit = 1.5; cam.lowerBetaLimit = .1; cam.minZ = .1; cam.maxZ = 2500; cam.wheelPrecision = 12; cam.attachControl(cv, true);
  // first-person and room-centre cameras: a free-look camera (drag to look, wheel = zoom) at eye height 1.6 m. 'room' sits on the axis; reactor rooms
  // have the reactor on the axis, so 'room' falls back to first person there.
  const fp = new B.UniversalCamera('fp', new B.Vector3(0, 120, 0), sc); fp.minZ = .05; fp.maxZ = 2500; fp.fov = 1.1; fp.angularSensibility = 2200; fp.inertia = .55; fp.speed = 0; fp.inputs.removeByType('FreeCameraKeyboardMoveInput'); fp.rotation.y = Math.PI;
  const NOCENTER = { reactor: 1, reactor2: 1 };
  const st = { room: 'A1', mode: 'room', cam: 'orbit', tgt: new B.Vector3(0, 120, 0), lvl: 0 }, tween = [];
  const hudEl = document.getElementById('hud'), decks = document.getElementById('decks');
  // collapsible HUD help and deck list (Dave, 2026-11-23): both remembered per viewer
  const pref = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v === '1'; } catch (e) { return d; } }, setPref = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch (e) { } };
  let HINTS = pref('hudHints', true), DECKS = pref('hudDecks', false);
  hudEl.addEventListener('click', e => { if (e.target && e.target.id === 'hintbtn') { HINTS = !HINTS; setPref('hudHints', HINTS); hud(); } });
  const decksTog = document.createElement('button'); decksTog.type = 'button'; decksTog.style.cssText = 'background:#1d3340;color:#d7e3ea;border:1px solid #3c6074;border-radius:4px;padding:4px 8px;font:12px inherit;cursor:pointer;text-align:left'; decks.appendChild(decksTog);
  decksTog.onclick = () => { DECKS = !DECKS; setPref('hudDecks', DECKS); decksBtnSync(); };
  function decksBtnSync() { decksTog.textContent = (DECKS ? '\u25BE ' : '\u25B8 ') + 'DECKS' + (DECKS ? '' : ' \u00B7 ' + st.room); decks.querySelectorAll('button[data-id]').forEach(b => { b.style.display = DECKS ? '' : 'none'; }); }
  // two player cameras: 'orbit' (drag to orbit the room or ship) and 'shoulder' (orbit camera locked behind the character, offset to one side).
  // 'fp' is internal: the screen-zoom camera.
  function setCam(m, keep) {
    if (!keep) unzoom();
    if (st.mode === 'ship') { st.mode = 'room'; enter(st.room); }
    st.cam = m; const old = sc.activeCamera; if (old) old.detachControl();
    if (m === 'cmd') { if (st.room !== 'A1') { goTo('A1'); setTimeout(() => setCam('cmd'), 900); return; } sc.activeCamera = fp; fp.attachControl(cv, true); who.isVisible = false; plRoot.setEnabled(false); const g = roomG.A1, d = g.getAbsolutePosition(); if (INK) st.seat = true; else if (old === fp && st.cmdWas === 'cmd') st.seat = !st.seat;   // pressing 9 again flips between the two command vantages
      if (st.seat) { if (INK) { st.seatPos = new B.Vector3(d.x, d.y + 1.4, d.z - .75); fp.fov = 1.0; if (keep && st.look) fp.rotation.copyFrom(st.look); else { const ahead = new B.Vector3(d.x, d.y + 1.55, d.z + 5); if (old === fp && st.cmdWas === 'walk' && B.Vector3.Distance(fp.position, st.seatPos) < 1.3) { const r = rotToward(ahead); st.settle = { t: 0, x: r.x, y: r.y }; } else { fp.position.copyFrom(st.seatPos); fp.setTarget(ahead); } } } /* from across the room: cut to the chair rather than fly through it */ else { fp.position.set(d.x, d.y + 1.3, d.z - .9); fp.fov = .95; fp.setTarget(new B.Vector3(d.x, d.y + 1.5, d.z + 4)); } }   // the chair itself, facing the scope
      else if (INK) { fp.position.set(d.x + 1.5, d.y + 2.6, d.z - 4.35); fp.fov = 1.12; fp.setTarget(new B.Vector3(d.x - .2, d.y + 1.2, d.z + 2.3)); }   // inked room view: from above the science bank, the whole bridge forward
      else { fp.position.set(d.x + .5, d.y + 2.15, d.z + 3.75); fp.fov = 1.12; fp.setTarget(new B.Vector3(d.x, d.y + 1.15, d.z - 1.9)); }   // room view (ported from the three.js CIC): back by the wall, 64 deg, the whole bridge in frame
      st.zoom = null; }
    else if (m === 'fp' || m === 'walk') { sc.activeCamera = fp; fp.attachControl(cv, true); who.isVisible = false; plRoot.setEnabled(false);
      if (m === 'walk') { fp.fov = 1.05; if (keep && st.look) fp.rotation.copyFrom(st.look); } }
    else { sc.activeCamera = cam; cam.attachControl(cv, true); who.isVisible = true; plRoot.setEnabled(true);
      if (m === 'shoulder') { cam.lowerRadiusLimit = 1.4; cam.radius = 4.4; cam.beta = 1.15; cam.targetScreenOffset.set(-.3, -.06); }
      else { cam.lowerRadiusLimit = 3; cam.targetScreenOffset.set(0, 0); enter(st.room); } }
    st.cmdWas = m; camBtns.forEach(b => b.classList.toggle('on', b.dataset.cam === st.cam)); hud();
  }
  const camBox = document.createElement('div'); camBox.id = 'cams'; camBox.style.cssText = 'position:fixed;left:max(16px,env(safe-area-inset-left,0px));top:calc(170px + env(safe-area-inset-top,0px));display:flex;flex-direction:column;gap:3px';
  const camBtns = (INK ? [['walk', 'WASD  On your feet'], ['cmd', '9  Command chair']] : [['orbit', '6  Orbit view'], ['shoulder', '7  Over the shoulder'], ['cmd', '9  Command view (again = chair)']]).map(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.cam = k; b.onclick = () => { if (INK && k === 'walk' && st.cam === 'cmd') standUp(); else setCam(k); }; camBox.appendChild(b); return b; }); document.body.appendChild(camBox);
  const ladBox = document.createElement('div'); ladBox.style.cssText = 'position:fixed;left:max(16px,env(safe-area-inset-left,0px));top:calc(242px + env(safe-area-inset-top,0px));display:none;flex-direction:column;gap:3px'; [['▲  Climb up (R)', 1], ['▼  Climb down (F)', -1]].forEach(([t, d]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => climbStep(d); ladBox.appendChild(b); }); document.body.appendChild(ladBox);
  cv.addEventListener('wheel', e => { if (INK && st.zoom && st.zoom.mesh.metadata && st.zoom.mesh.metadata.pages) { e.preventDefault(); const now = performance.now(); if (now - wheelT > 400) wheelAcc = 0; wheelT = now; wheelAcc += e.deltaY; if (Math.abs(wheelAcc) >= 60) { pageScreen(st.zoom.mesh, Math.sign(wheelAcc)); wheelAcc = 0; } return; } if (st.cam === 'fp') { fp.fov = Math.max(.5, Math.min(1.7, fp.fov * (1 + Math.sign(e.deltaY) * .06))); e.preventDefault(); } }, { passive: false });
  function hud() { ladBox.style.display = st.room === 'T' && st.mode === 'room' ? 'flex' : 'none'; if (INK) camBox.style.display = st.zoom || st.mode === 'ship' ? 'none' : 'flex';
    if (INK && st.zoom) { const md = st.zoom.mesh.metadata, pg = md.pages ? ' · WHEEL: ' + md.pages.map((q, i) => i === md.page ? '<b style="color:#ffd890">' + (PAGE_NAMES[q] || q.toUpperCase()) + '</b>' : (PAGE_NAMES[q] || q.toUpperCase())).join(' › ') : ''; hudEl.innerHTML = '<b>INTERDICT</b> · ' + String(PAGE_NAMES[md.screen] || md.screen).toUpperCase() + pg + '<br><span style="opacity:.7">A / D next screen · S back off · Esc steps back</span>'; return; } const r = roomG[st.room].metadata.room, n = Object.values(slots).filter(s => s.glb).length; const vw = ({ orbit: INK ? 'Exterior view' : 'Orbit view', shoulder: 'Over the shoulder', fp: 'Screen', cmd: INK ? 'Command chair' : 'Command view', walk: 'On your feet' })[st.cam]; const tg = '<button id="hintbtn" type="button" style="pointer-events:auto;margin-left:8px;background:#1d3340;color:#d7e3ea;border:1px solid #3c6074;border-radius:3px;padding:1px 7px;font:11px inherit;cursor:pointer">' + (HINTS ? '\u25BE hints' : '\u25B8 hints') + '</button>'; { const sb = document.getElementById('stbox'); if (sb) sb.style.display = HINTS ? '' : 'none'; } { const tp = document.getElementById('tip'); if (tp) tp.style.display = HINTS ? '' : 'none'; }
    if (!HINTS) { hudEl.innerHTML = '<b>INTERDICT</b> \u00B7 ' + r.id + ' ' + r.name + ' \u00B7 ' + (st.zoom ? 'SCREEN ' + st.zoom.mesh.metadata.screen.toUpperCase() : vw) + tg; decksBtnSync(); return; }
    hudEl.innerHTML = '<b>' + (INK ? 'INTERDICT · control room (inked)' : 'INTERDICT 3D ship spine (Babylon.js)') + '</b>' + tg + '<br>' + ({ orbit: INK ? 'Exterior view' : 'Orbit view', shoulder: 'Over the shoulder', fp: 'Screen', cmd: INK ? 'Command chair' : 'Command view', walk: 'On your feet' })[st.cam] + '<br>' + r.id + ': ' + r.name + '<br>floor ' + (r.r * 2).toFixed(1) + ' m across, ' + r.h + ' m clear<br>' + (st.mode === 'ship' ? 'Ship view (140 m)' : INK ? '' : 'Room view') + (st.zoom ? '<br><b>SCREEN ' + st.zoom.mesh.metadata.screen.toUpperCase() + '</b>: click its soft keys · Esc steps back' : '') + '<br><span style="opacity:.7">' + (INK ? 'Drag to look (Alt: mouse look) · WASD or tap the floor to walk · 9 command chair · 8 exterior · click a screen to step up to it, A/D next screen, S back off · F1-F8 stations · right-click calls · I inspector ' : '6 orbit · 7 shoulder · 8 ship · 9 command · F1-F8 stations (tap = go/back, hold = radial, Shift = peek) · ` radial ') + (INK ? '· Shift run</span>' : '· V vent fins · WASD walk · Shift run · Q/E deck down/up · R/F ladder (tube hall)</span><br>GLB slots filled: ' + n + ' / ' + Object.keys(slots).length); decks.querySelectorAll('button[data-id]').forEach(b => b.classList.toggle('on', b.dataset.id === st.room)); decksBtnSync(); }
  if (INK) { decks.style.display = 'none'; document.getElementById('shipbtn').textContent = '8  Exterior'; }   // one room only in this build; the button steps outside
  R.forEach(r => { const b = document.createElement('button'); b.textContent = r.id + '  ' + r.name; b.dataset.id = r.id; b.onclick = () => goTo(r.id); decks.appendChild(b); });
  function place(id, x, z) { const r = roomG[id].metadata.room; st.room = id; st.lvl = 0; const q = pushOut(r, x, z, 0); who.position.set(q[0], r.y + .95, q[1]); }
  function enter(id) { st.mode = 'room'; st.room = id; const r = roomG[id].metadata.room; dust.emitter = roomG[id].getAbsolutePosition().clone(); dust.maxEmitBox.setAll(r.r * .85); dust.minEmitBox.set(-r.r * .85, .2, -r.r * .85); dust.maxEmitBox.y = Math.min(r.h, 6) - .3; st.tgt.set(0, r.y + (r.kind === 'tubes' ? 12 : 1.2), 0); cam.radius = r.kind === 'tubes' ? 30 : r.id === 'A1' ? 11 : 7.5; cam.beta = r.kind === 'tubes' ? 1.3 : r.id === 'A1' ? .8 : 1.3; hud(); }
  const feetOf = rr => who.position.y - .95 - roomG[rr.id].position.y;
  function pushOut(rr, nx, nz, feet) { if (!rr.obs) return [nx, nz]; for (let it = 0; it < 3; it++) { let hit = false; for (const o of rr.obs) { if (o.y1 < feet + .15 || o.y0 > feet + 1.7) continue; const x0 = o.x0 - PR, x1 = o.x1 + PR, z0 = o.z0 - PR, z1 = o.z1 + PR; if (nx > x0 && nx < x1 && nz > z0 && nz < z1) { const dl = nx - x0, dr = x1 - nx, dt = nz - z0, db = z1 - nz, m = Math.min(dl, dr, dt, db); if (m === dl) nx = x0; else if (m === dr) nx = x1; else if (m === dt) nz = z0; else nz = z1; hit = true; } } if (!hit) break; } return [nx, nz]; }
  const solidAt = (rr, x, z, feet) => { if (rr.obs) for (const o of rr.obs) { if (o.y1 < feet + .15 || o.y0 > feet + 1.7) continue; if (x > o.x0 - PR && x < o.x1 + PR && z > o.z0 - PR && z < o.z1 + PR) return true; } return false; };
  const walkable = (rr, x, z, feet) => ((Math.hypot(x, z) <= rr.r - .6) || (rr.kind === 'junction' && Math.abs(x) <= .4 && z < 0 && z >= -(rr.r + LOCK_LEN - .7))) && !solidAt(rr, x, z, feet);
  const clampIn = (rr, nx, nz) => { [nx, nz] = pushOut(rr, nx, nz, feetOf(rr)); const m = Math.hypot(nx, nz), lim = rr.r - .6;
    if (rr.kind === 'junction' && m > lim && Math.abs(nx) < .8 && nz < 0) return [Math.max(-.4, Math.min(.4, nx)), Math.max(nz, -(rr.r + LOCK_LEN - .7))];   // the boarding lock off the dorsal wall
    return m > lim ? [nx * lim / m, nz * lim / m] : [nx, nz]; };
  // A* path planner on a .25 m grid, then string-pulled: click-to-walk routes around props instead of through them
  function plan(rr, sx, sz, tx, tz, feet) {
    const cs = .25, X0 = -(rr.r + .3), Z0 = -(rr.r + LOCK_LEN + .3), NX = Math.ceil((2 * rr.r + .6) / cs) + 1, NZ = Math.ceil((2 * rr.r + LOCK_LEN + .7) / cs) + 1, idx = (i, j) => j * NX + i;
    const cx = x => Math.round((x - X0) / cs), cz = z => Math.round((z - Z0) / cs), wx = i => X0 + i * cs, wz = j => Z0 + j * cs, free = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ && walkable(rr, wx(i), wz(j), feet);
    const los = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .12); for (let k = 1; k < n; k++) { const t = k / n; if (!walkable(rr, ax + (bx - ax) * t, az + (bz - az) * t, feet)) return false; } return true; };
    const nearest = (i, j) => { if (free(i, j)) return [i, j]; let best = null, bd = 1e9; for (let di = -14; di <= 14; di++) for (let dj = -14; dj <= 14; dj++) if (free(i + di, j + dj)) { const d = di * di + dj * dj; if (d < bd) { bd = d; best = [i + di, j + dj]; } } return best; };
    let gg = nearest(cx(tx), cz(tz)); if (!gg) return [{ x: tx, z: tz }]; const [gi, gj] = gg; tx = wx(gi); tz = wz(gj);
    if (los(sx, sz, tx, tz)) return [{ x: tx, z: tz }];
    const ss = nearest(cx(sx), cz(sz)); if (!ss) return [{ x: tx, z: tz }]; const [si, sj] = ss, G = new Float32Array(NX * NZ).fill(1e9), from = new Int32Array(NX * NZ).fill(-1), open = [[0, idx(si, sj)]]; G[idx(si, sj)] = 0; let found = false;
    while (open.length) { let bi = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k; const c = open.splice(bi, 1)[0][1], ci = c % NX, cj = (c - ci) / NX; if (ci === gi && cj === gj) { found = true; break; }
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { if (!di && !dj) continue; const ni = ci + di, nj = cj + dj; if (!free(ni, nj) || (di && dj && (!free(ci + di, cj) || !free(ci, cj + dj)))) continue; const nc = G[c] + Math.hypot(di, dj), n = idx(ni, nj); if (nc < G[n]) { G[n] = nc; from[n] = c; open.push([nc + Math.hypot(ni - gi, nj - gj), n]); } } }
    if (!found) return [{ x: tx, z: tz }];
    const pts = []; for (let c = idx(gi, gj); c !== -1; c = from[c]) { const i = c % NX; pts.unshift({ x: wx(i), z: wz((c - i) / NX) }); }
    const out = []; let a = { x: sx, z: sz }, k = 0; while (k < pts.length) { let far = k; for (let m = pts.length - 1; m >= k; m--) if (los(a.x, a.z, pts[m].x, pts[m].z)) { far = m; break; } out.push(pts[far]); a = pts[far]; k = far + 1; } out[out.length - 1] = { x: tx, z: tz }; return out;
  }
  // tube-hall ladders: two ladders (local z) and catwalk landings at 0 / 5 / 15 / 25 m; R/F or the on-screen arrows climb one landing
  const LAD = { z: [-.3, 2.9], lv: [0, 5, 15, 25] };
  function ladTo(lv, done) {
    if (st.room !== 'T' || st.mode !== 'room') return; const g = roomG.T, base = g.getAbsolutePosition(), px = who.position.x - base.x, pz = who.position.z - base.z, lz = LAD.z.reduce((b, z) => Math.abs(z - pz) < Math.abs(b - pz) ? z : b);
    tween.length = 0; const go = () => tween.push({ k: 'lad', lv, lz, done: () => { st.lvl = lv; if (st.cam === 'shoulder') { cam.alpha = lz < 1 ? Math.PI / 2 : -Math.PI / 2; cam.beta = lv ? 1.3 : 1.15; cam.radius = lv ? 1.7 : 4.4; } hud(); done && done(); } });   // the tube columns fill both flanks, so on a landing the shoulder camera sits in the aisle looking ventral
    if (Math.hypot(px, pz - lz) > .7) walkTo(0, lz, go); else go(); }
  function climbStep(dir) { const to = Math.max(0, Math.min(LAD.lv.length - 1, st.lvl + dir)); if (st.room === 'T' && to !== st.lvl) ladTo(to); }
  const walkTo = (x, z, done) => tween.push({ k: 'walk', x, z, done });
  function goTo(id) { if (INK && id !== 'A1') { tt('This build is the control room only', 'w'); return; } if (id === st.room && st.mode === 'room') return; if (st.lvl && st.room === 'T') { ladTo(0, () => goTo(id)); return; } const from = roomG[st.room].metadata.room; tween.length = 0; st.mode = 'room'; walkTo(-(from.r - .7), 0, () => tween.push({ k: 'climb', id, done: () => { const to = roomG[id].metadata.room; place(id, -(to.r - .7), 0); enter(id); } })); }
  document.getElementById('shipbtn').onclick = () => { if (INK) { if (window.SHIP_EXT) SHIP_EXT.on ? SHIP_EXT.leave() : SHIP_EXT.enter(); return; } if (st.mode === 'ship') enter(st.room); else { if (st.cam !== 'orbit') setCam('orbit'); st.mode = 'ship'; st.tgt.set(0, yOf(70), 0); cam.radius = 150; cam.beta = 1.4; hud(); } };
  sc.onPointerObservable.add(pi => { if (pi.type !== B.PointerEventTypes.POINTERTAP) return; const p = pi.pickInfo; if (!p || !p.hit || !p.pickedMesh.metadata || !p.pickedMesh.metadata.floor) return; const id = p.pickedMesh.metadata.floor; unzoom(); if (INK && st.cam === 'cmd') standUp(); if (st.lvl && st.mode !== 'ship') return;
    if (st.mode === 'ship') { st.mode = 'room'; place(id, 0, 0); enter(id); return; } if (id !== st.room) { goTo(id); return; }
    const g = roomG[id], rr = g.metadata.room, [cx, cz] = clampIn(rr, p.pickedPoint.x - g.position.x, p.pickedPoint.z - g.position.z); tween.length = 0; walkTo(cx, cz); });
  // ---- screen zoom: tap a station screen to step up to it; then its soft keys are live (CTL.activate)
  // inked build, first person (Dave, 2026-12-02): you are either in the command chair or on your feet. Drag to look; WASD or tap the floor to walk; 9 sits you back down.
  const EYE = .67;
  const rotToward = pt => { const keep = fp.rotation.clone(); fp.setTarget(pt); const r = fp.rotation.clone(); fp.rotation.copyFrom(keep); return r; };
  function standUp() { const d = roomG.A1.getAbsolutePosition(); who.position.x = d.x; who.position.z = d.z - .1; st.look = fp.rotation.clone(); setCam('walk', true); }
  function fpTick(dt) {
    const k = 1 - Math.exp(-dt * 9);
    if (st.cam === 'walk') fp.position = B.Vector3.Lerp(fp.position, new B.Vector3(who.position.x, who.position.y + EYE, who.position.z), k);
    else if (st.cam === 'cmd' && st.seat && st.seatPos) fp.position = B.Vector3.Lerp(fp.position, st.seatPos, k);
    if (st.settle) { st.settle.t += dt; const a = Math.min(1, st.settle.t / .6), dy = Math.atan2(Math.sin(st.settle.y - fp.rotation.y), Math.cos(st.settle.y - fp.rotation.y)); fp.rotation.y += dy * Math.min(1, dt * 7); fp.rotation.x += (st.settle.x - fp.rotation.x) * Math.min(1, dt * 7); if (a >= 1) st.settle = null; }
    if (st.cam === 'walk' || st.cam === 'cmd') fp.rotation.x = Math.max(-1.2, Math.min(1.2, fp.rotation.x)); }
  const PAGE_NAMES = { fire: 'FIRE CONTROL', engage: 'ENGAGE', payload: 'PAYLOAD', probes: 'PROBES', tac: 'TACTICAL', tid: 'TARGET ID', nav: 'NAV PLANNER', overview: 'MAIN VIEWER', helm: 'HELM', power: 'POWER', contacts: 'CONTACTS', waterfall: 'SIGNAL FUSION', comms: 'COMMAND NET', annun: 'ANNUNCIATOR', thermal: 'ENGINEERING · THERMAL', eng: 'ENGINEERING', engdials: 'ENGINEERING GAUGES', em: 'EM SPECTRUM', opt: 'OPTICAL', ir: 'THERMAL IR' };
  function pageScreen(m, dir) {   // the wheel at a paged screen: the next page on the same glass, keeping each page's own shape inside the recess
    const md = m && m.metadata; if (!md || !md.pages) return false; md.page = (md.page + dir + md.pages.length) % md.pages.length; const n = md.pages[md.page], passive = !!(window.PS && PS.NAMES.includes(n)), t = passive ? pTex(n) : scrTex(n);
    m.material = t.m; md.screen = n; md.passive = passive; const ca2 = t.o.c.width / t.o.c.height; m.scaling.x = md.sx * (ca2 < md.ca ? ca2 / md.ca : 1); m.scaling.y = md.sy * (ca2 > md.ca ? md.ca / ca2 : 1);
    LS.ctx.hover = { scr: null, id: null }; snd2('tick'); hud(); return true; }
  let wheelAcc = 0, wheelT = 0;
  function stepScreen(dir) {   // A / D at a station: the next screen left or right on the same console, as you see it
    const cur = st.zoom && st.zoom.mesh; if (!cur || !cur.metadata || !cur.metadata.console) return; const list = sc.meshes.filter(m => m !== cur && m.metadata && m.metadata.console === cur.metadata.console && !m.metadata.deco && m.isEnabled());
    const tm = sc.getTransformMatrix(), vp = sc.activeCamera.viewport.toGlobal(eng.getRenderWidth(), eng.getRenderHeight()), sx = m => B.Vector3.Project(m.getAbsolutePosition(), B.Matrix.IdentityReadOnly, tm, vp).x, x0 = sx(cur);
    let best = null, bd = 1e9; for (const m of list) { const d = (sx(m) - x0) * dir; if (d > 2 && d < bd) { bd = d; best = m; } }
    if (best) { zNoPush = true; zoomTo(best); zNoPush = false; snd2('tick'); } else tt(dir > 0 ? 'Last screen on this console' : 'First screen on this console', 'g'); }
  function unzoom() { if (!st.zoom) return; if (INK && window.SHIP_LOOK && SHIP_LOOK.mode === 'mouse') setTimeout(() => SHIP_LOOK.lock(), 60); (st.zoomHid || []).forEach(n => n.setEnabled(true)); st.zoomHid = []; const prev = st.zoom.prev; st.zoom = null; fp.fov = 1.1; cv.style.cursor = ''; LS.ctx.hover = { scr: null, id: null }; setCam(prev === 'fp' ? 'shoulder' : prev, true); }
  const zHist = []; let zNoPush = false;   // screens visited, most recent last: BACK steps through them
  function zoomTo(mesh) {
    if (!zNoPush && st.zoom && st.zoom.mesh !== mesh) { if (zHist[zHist.length - 1] !== st.zoom.mesh) zHist.push(st.zoom.mesh); if (zHist.length > 8) zHist.shift(); }
    (st.zoomHid || []).forEach(n => n.setEnabled(true)); st.zoomHid = [];   // moving between screens: bring back whoever the last one hid
    if (!st.zoom) st.look = fp.rotation.clone();   // first person: come back looking where you were
    if (INK && document.pointerLockElement === cv) document.exitPointerLock();   // at a screen the cursor is free for the soft keys
    const prev = st.zoom ? st.zoom.prev : st.cam; setCam('fp', true); mesh.computeWorldMatrix(true); const c = mesh.getAbsolutePosition().clone(), n = B.Vector3.TransformNormal(new B.Vector3(0, 0, 1), mesh.getWorldMatrix()).normalize();
    if (B.Vector3.Dot(n, roomG[st.room].getAbsolutePosition().subtract(c)) < 0) n.scaleInPlace(-1);
    const hW = mesh.metadata.frameH || B.Vector3.TransformNormal(new B.Vector3(0, mesh.metadata.sh || .5, 0), mesh.getWorldMatrix()).length(), dist = Math.max(.45, hW / 2 / Math.tan(.425) * (mesh.metadata.frameH ? 1.08 : 1.17) * (mesh.metadata.fit || 1));   /* Dave 2026-12-02: a hair further back; the main viewer frames its bezel */   // fov .85 rad: distance at which the screen height fills the view
    st.zoom = { mesh, prev, pos: c.add(n.scale(dist)), tgt: c, zt: fp.getFrontPosition(1) }; st.zoomHid = ['crew', 'couch'].map(k => slots[k + mesh.metadata.station]).filter(Boolean).flatMap(s => [s.root, s.holder]).filter(Boolean); if (window.CREWANIM && CREWANIM.actors.length) { let best = null, bd = 2.6; for (const ac of CREWANIM.actors) { const q = ac.pivot.getAbsolutePosition(), dd = Math.hypot(q.x - c.x, q.z - c.z); if (dd < bd) { bd = dd; best = ac; } } if (best) st.zoomHid.push(best.pivot); }   // the seated officer in front of this console would put a head across the screen
    st.zoomHid.forEach(n => n.setEnabled(false));
    hud();
  }
  function zoomStep() { const z = st.zoom; fp.position = B.Vector3.Lerp(fp.position, z.pos, .12); z.zt = B.Vector3.Lerp(z.zt, z.tgt, .15); fp.setTarget(z.zt); fp.fov += (.85 - fp.fov) * .12; }
  const scrHit = () => { const p = sc.pick(sc.pointerX, sc.pointerY, m => !!(m.metadata && m.metadata.screen)); if (!p || !p.hit || !p.pickedMesh || !p.pickedMesh.metadata || !p.pickedMesh.metadata.screen) return null; const uv = p.getTextureCoordinates(); if (!uv) return null; const x = uv.x * LS.W, y = uv.y * LS.H; return { n: p.pickedMesh.metadata.screen, mesh: p.pickedMesh, x, y, reg: p.pickedMesh.metadata.passive ? (window.PS && PS.hit ? (() => { const sz = PS.SZ(p.pickedMesh.metadata.screen); return PS.hit(p.pickedMesh.metadata.screen, uv.x * sz[0], uv.y * sz[1]); })() : null) : LS.hit(p.pickedMesh.metadata.screen, x, y) }; };
  sc.onPointerObservable.add(pi => { if (!HS.ok) return;
    if (pi.type === B.PointerEventTypes.POINTERMOVE) { if (!st.zoom) return; const h = scrHit(pi); LS.ctx.hover = h && h.mesh === st.zoom.mesh && h.reg ? { scr: h.n, id: h.reg.id } : { scr: null, id: null }; cv.style.cursor = LS.ctx.hover.id ? 'pointer' : ''; return; }
    if (pi.type !== B.PointerEventTypes.POINTERTAP) return; const h = scrHit(pi); if (!h) return; if (!st.zoom || st.zoom.mesh !== h.mesh) zoomTo(h.mesh); else if (h.reg) { if (h.mesh.name === 'pscr:overview' && /^sel:\d+$/.test(h.reg.id)) { const n = +h.reg.id.slice(4), e = pi.event; CTL.select(n); radialOpen(stationTree(n), e.clientX, e.clientY, 'S' + (n + 1) + ' TO...', { sticky: true }); return; } CTL.activate(h.reg.id, { x: h.x, y: h.y }); } });
  // screen-to-screen navigation (Dave, 2026-11-20): contact icon -> main scope with 3 flashes, ID likelihood -> Target ID
  window.SHIPNAV = { go(name) { if (st.room !== 'A1') { tt('Stations are in the control room (key 9)', 'w'); return; } const m = name === 'scope' ? sc.getMeshByName('pscr:overview') : sc.getMeshByName('scr:' + name); if (m && (!st.zoom || st.zoom.mesh !== m)) zoomTo(m); },
    back() { const m = zHist.pop(); if (!m) { tt('Nothing to go back to', 'w'); return; } zNoPush = true; try { zoomTo(m); } finally { zNoPush = false; } },
    trail() { return zHist.slice(-3).map(m => String(m.metadata.screen || '').toUpperCase()).join(' \u203a '); },
    scope(id) { LS.ctx.flash = { id, t0: performance.now() }; this.go('scope'); } };
  const selBar = document.createElement('div'); selBar.style.cssText = 'display:none;position:fixed;left:50%;bottom:calc(12px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);gap:4px;align-items:center;padding:4px 8px;background:rgba(12,22,24,.88);border:1px solid #2a4452;border-radius:4px;color:#d7e3ea;font:12px system-ui,sans-serif;z-index:5';
  selBar.innerHTML = [['nav:back', '⟲ Back'], ['sel:prev', '◂'], ['', ''], ['sel:next', '▸'], ['nav:contacts', 'Contacts'], ['nav:scope', 'Scope'], ['nav:tid', 'Target ID'], ['nav:nav', 'Nav'], ['fire', 'FIRE']].map(([id, t]) => id ? '<button type="button" data-id="' + id + '" style="padding:4px 9px' + (id === 'fire' ? ';background:#7a2a22;border-color:#ff5a4d;font-weight:700' : '') + '">' + t + '</button>' : '<span data-lab style="min-width:130px;text-align:center"></span>').join('');
  document.body.appendChild(selBar); selBar.addEventListener('click', e => { const b = e.target.closest('button'); if (b && typeof CTL !== 'undefined') { CTL.activate(b.dataset.id); e.stopPropagation(); } });
  let selBarT = 0; setInterval(() => { try { const bb = selBar.querySelector('button[data-id="nav:back"]'); if (bb) { const tr = window.SHIPNAV.trail(); bb.title = tr ? 'Back (Backspace): ' + tr : 'Back (Backspace)'; bb.style.opacity = tr ? 1 : .5; } const on = HS.ok && typeof CTL !== 'undefined' && st.room === 'A1'; selBar.style.display = on ? 'flex' : 'none'; if (!on) return; const a = LS.ctx.sel != null && LS.ctx.S && LS.ctx.S.an[LS.ctx.sel]; selBar.querySelector('[data-lab]').textContent = a ? 'S' + (a.id + 1) + ' selected' : 'no contact  ([ ] Tab)'; } catch (e) { } }, 300);
  const almEl = document.createElement('div'); almEl.style.cssText = 'display:none;position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top,0px));transform:translateX(-50%);max-width:70vw;padding:6px 12px;background:rgba(12,22,24,.88);border:1px solid #f0ab3a;border-radius:4px;color:#d7e3ea;font:12px system-ui,sans-serif;z-index:5;pointer-events:none'; document.body.appendChild(almEl);
  // ---- ported from cic3d: adapter events (calls, voice, toasts), the call card, brace / time / mute status, camera shake, keys and the radial menu
  const cv2 = cv, FX = { sh: 0 }; window.SHIPFX = { shake(a) { FX.sh = Math.max(FX.sh, Math.min(1, a || .3)); } };
  const tt = (t, k) => { try { window.UI && UI.toast(t, k); } catch (e) { } }, snd2 = n => { try { window.AUD && AUD.play(n); } catch (e) { } }, say2 = (w, t, p) => { try { window.AUD && AUD.say(w, t, p); } catch (e) { } };
  window.CREW_SAY = r => { say2(r.officer, r.text, r.tier >= 2 ? 3 : 2); tt(String(r.officer).toUpperCase() + ': ' + r.text, r.level === 'lit' || r.level === 'conspicuous' ? 'w' : 'g'); };   // the officer's four-part answer (crew_reports.js): voiced and toasted
  function onEvents(evs) { for (const ev of evs) {
    if (ev.type === 'raise') { const c = ev.call; say2(c.officer, c.line, c.pri); snd2(c.pri >= 4 ? 'klaxon' : c.pri === 3 ? 'caution' : 'chime'); if (c.pri >= 3) tt(String(c.officer).toUpperCase() + ': ' + c.line, c.pri >= 4 ? 'w' : 'w'); }
    else if (ev.type === 'order' && ev.order.by === 'co' && !ev.order.instant) { if (window.Stations) { if (ev.stage === 'issued') say2('Captain', Stations.captainLine(ev.order.label), 3); else if (ev.stage === 'acked' && !(window.CrewReports && HS.A && HS.A.REPORT_VERB && HS.A.REPORT_VERB[ev.order.verb])) say2(ev.order.officer, Stations.ackLine(ev.order.label), 3); } }
    else if (ev.type === 'report') window.CREW_SAY(ev);
    else if (ev.type === 'default') { const c = ev.call, o = c.opts && c.opts[c.choice]; tt(String(c.officer).toUpperCase() + ': no answer, crew default' + (o ? ': ' + o.label : ''), 'w'); }
    else if (ev.type === 'noop') tt('NOT YET SIMULATED: ' + ev.order.label, 'w');
    else if (ev.type === 'executed' && !ev.ok && ev.order.by === 'co') tt(String(ev.order.officer).toUpperCase() + ': unable (' + ev.order.label + ')', 'w'); } }
  const callBox = document.createElement('div'), stBox = document.createElement('div');
  callBox.style.cssText = 'display:none;position:fixed;left:50%;top:calc(52px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:min(520px,86vw);padding:8px 12px;background:rgba(12,22,24,.92);border:1px solid #f0ab3a;border-radius:4px;color:#d7e3ea;font:13px system-ui,sans-serif;z-index:6';
  stBox.style.cssText = 'position:fixed;left:max(16px,env(safe-area-inset-left,0px));bottom:calc(48px + env(safe-area-inset-bottom,0px));padding:3px 8px;background:rgba(12,22,24,.75);border:1px solid #2a4452;border-radius:3px;color:#9fb5c0;font:11px ui-monospace,monospace;z-index:4;pointer-events:none';
  stBox.id = 'stbox'; document.body.appendChild(callBox); document.body.appendChild(stBox);
  callBox.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.wait != null && typeof CTL !== 'undefined') { CTL.activate('call:wait'); return; } if (b && b.dataset.i != null && typeof CTL !== 'undefined') { CTL.activate('callopt:' + b.dataset.i); snd2('click'); callKey = ''; } });
  let callKey = '', stT = 0;
  function callTick(dt) {
    if (FX.sh > .01) { FX.sh *= Math.pow(.02, dt); cv2.style.transform = 'translate(' + ((Math.random() - .5) * 18 * FX.sh).toFixed(1) + 'px,' + ((Math.random() - .5) * 18 * FX.sh).toFixed(1) + 'px)'; } else if (FX.sh) { FX.sh = 0; cv2.style.transform = ''; }
    stT += dt; if (stT < .25) return; stT = 0; if (typeof CTL === 'undefined') return;
    const c = CTL.topCall && CTL.topCall(), key = c ? c.id + ':' + c.state : ''; if (key !== callKey) { callKey = key; if (!c) callBox.style.display = 'none'; else { callBox.style.display = 'block'; callBox.innerHTML = '<b style="color:#f0ab3a">' + String(c.officer).toUpperCase() + ' · ' + String(c.station || '').toUpperCase() + '</b><div style="margin:4px 0">' + c.line + '</div>' + (c.opts || []).map((o, i) => '<button type="button" data-i="' + i + '" style="margin:2px 4px 0 0">' + (i + 1) + '  ' + o.label + '</button>').join('') + (c.state === 'raised' ? '<button type="button" data-wait="1" style="margin:2px 4px 0 0;opacity:.85">0  Wait</button>' : '') + '<div style="opacity:.6;font-size:11px;margin-top:3px">1-5 answer · 0 wait (they will ask again) · no answer: the crew takes its default</div>'; } }
    stBox.textContent = 'BRACE ' + CIC.braceState().toUpperCase() + ' · TIME x' + CIC.tscale + ' · SOUND ' + (window.AUD && AUD.muted ? 'OFF' : 'ON') + '  |  B brace · T time · Space ack · K mute' + (st.zoom ? ' · C L P O X R M U Y H Z F G [ ] Tab' : '');
  }
  // radial menu on a right-click of a contact on a zoomed screen
  const radEl = document.createElement('div'); radEl.style.cssText = 'position:fixed;display:none;z-index:25;width:0;height:0'; document.body.appendChild(radEl);
  // ---- radial menus (docs/command_experience.md): a marking menu. Hold a key (or right-click), flick toward an item, release. Two levels at most. Time runs at 25% while one is open.
  const RADIAL = window.RADIAL = { open: false, items: null, cx: 0, cy: 0, sticky: false, sel: -1, by: null }, ptr = { x: 0, y: 0 };
  addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; if (RADIAL.open && !RADIAL.sticky) radHover(); }, true);
  const radClose = () => { radEl.style.display = 'none'; RADIAL.open = false; RADIAL.items = null; RADIAL.by = null; };
  const idItem = (id, lab) => ({ lab, id, off: typeof CTL !== 'undefined' && CTL.can(id).ok === false });
  function radIndex() { const n = RADIAL.items.length, dx = ptr.x - RADIAL.cx, dy = ptr.y - RADIAL.cy; if (Math.hypot(dx, dy) < 34) return -1; const a = Math.atan2(dy, dx) + Math.PI / 2, st2 = 2 * Math.PI / n; return Math.round(((a % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)) / st2) % n; }
  function radHover() { const k = radIndex(); if (k !== RADIAL.sel) { RADIAL.sel = k; [...radEl.querySelectorAll('button')].forEach((b, i) => { b.style.background = i === k ? '#3a2d0c' : '#08201c'; b.style.borderColor = i === k ? '#f0ab3a' : '#7a5a1d'; }); if (k >= 0) snd2('tick'); } }
  function radialOpen(items, x, y, title, opts) {
    opts = opts || {}; radEl.innerHTML = ''; radEl.style.left = x + 'px'; radEl.style.top = y + 'px'; radEl.style.display = 'block'; Object.assign(RADIAL, { open: true, items, cx: x, cy: y, sticky: !!opts.sticky, sel: -1, by: opts.by || null });
    const core = document.createElement('div'); core.textContent = title || ''; core.style.cssText = 'position:absolute;transform:translate(-50%,-50%);color:#c4dcd2;font:bold 12px monospace;background:#08201c;border:1px solid #1d4a42;border-radius:12px;padding:4px 8px;white-space:nowrap'; radEl.appendChild(core);
    items.forEach((it, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / items.length, b = document.createElement('button'); b.type = 'button'; b.textContent = it.lab + (it.kids ? ' ›' : ''); b.style.cssText = 'position:absolute;transform:translate(-50%,-50%);width:96px;font:bold 12px monospace;padding:8px 2px;background:#08201c;color:#f0ab3a;border:2px solid #7a5a1d;border-radius:20px;cursor:pointer;opacity:' + (it.off ? .4 : 1) + ';left:' + Math.round(Math.cos(a) * 96) + 'px;top:' + Math.round(Math.sin(a) * 96) + 'px'; b.onclick = e => { e.stopPropagation(); radPick(i); }; radEl.appendChild(b); });
    snd2('tick'); }
  function radPick(i) { const it = RADIAL.items && RADIAL.items[i]; if (!it) { radClose(); return; } if (it.kids) { const x = RADIAL.cx, y = RADIAL.cy; radialOpen(it.kids, x, y, it.lab, { sticky: true }); return; } radClose(); if (it.off) { tt('Not available right now', 'w'); return; } try { it.fn ? it.fn() : CTL.activate(it.id); } catch (e) { console.warn('radial', e); } }
  function radRelease(by) { if (!RADIAL.open || RADIAL.sticky || (by && RADIAL.by && RADIAL.by !== by)) return; const k = radIndex(); if (k < 0) { radClose(); return; } radPick(k); }
  // Ask verbs: the officer answers in words (a spoken line and a toast), straight from the live state
  function askText(stn) { try { const S = HS.S, E = HS.E, an = (S.an || []).filter(a => a.state !== 'out'), sel = LS.ctx.sel != null ? S.an[LS.ctx.sel] : null, hos = an.filter(a => a.idStatus === 'hostile').length;
    switch (stn) {
      case 'tactical': { const m = 'Magazine ' + (S.mag ? S.mag.total : 0) + ' of ' + (S.mag ? S.mag.max : 0) + ', point defence ' + (S.pd || 'cold') + '.'; if (!sel) return 'No contact selected. ' + m; const si = E.solveInfo(S, sel); return 'S' + (sel.id + 1) + ' ' + (sel.state !== 'locked' ? 'not locked' : si.ready ? 'solution ready' : 'solution ' + Math.round(100 * si.prog) + ' percent') + '. ' + m; }
      case 'nav': { const sp = S.vel ? Math.hypot(S.vel.vx, S.vel.vy) : 0, ph = String(S.phase || ''), what = /burn/.test(ph) ? 'burning at ' + (S.gNow || 0).toFixed(1) + ' g' : /turn|rot|flip|spin/.test(ph) ? 'turning' : 'coasting', rt = S.route && S.route.length ? 'On route, leg ' + Math.min(S.route.length, (S.routeI || 0) + 1) + ' of ' + S.route.length + '.' : 'No route plotted.';
        return 'Speed ' + String(S.speed || 'v1').toUpperCase() + (sp ? ' (' + Math.round(sp) + ')' : '') + ', heading ' + String(Math.round(((S.hdg || 0) * 180 / Math.PI % 360 + 360) % 360)).padStart(3, '0') + ', ' + what + '. ' + rt; }
      case 'sensors': return an.length + ' contacts, ' + hos + ' hostile' + (sel ? '. Selected S' + (sel.id + 1) + ', ' + (sel.state === 'locked' ? 'locked' : 'open') : '. Nothing selected.') + '.';
      case 'fire': { if (!sel) return 'No contact selected.'; const si = E.solveInfo(S, sel); return 'S' + (sel.id + 1) + ' ' + (sel.state !== 'locked' ? 'not locked' : si.ready ? 'solution ready' : 'solution ' + Math.round(100 * si.prog) + ' percent') + '.'; }
      case 'weapons': return 'Magazine ' + (S.mag ? S.mag.total : 0) + ' of ' + (S.mag ? S.mag.max : 0) + '. Point defence ' + (S.pd || 'cold') + '.';
      case 'helm': return 'Speed ' + String(S.speed || 'v1').toUpperCase() + ', heading ' + Math.round(((S.hdg || 0) * 180 / Math.PI % 360 + 360) % 360) + '.';
      case 'engineering': return 'Drive ' + Math.round((S.thrust || 0) * 100) + ' percent, sink ' + Math.round((S.sink ? S.sink.h : 0) * 100) + ' percent, fins ' + (S.vent && S.vent.on ? 'out' : 'stowed') + ', water ' + Math.round(S.water || 0) + ' tonnes.';
      case 'thermal': return 'Sink at ' + Math.round((S.sink ? S.sink.h : 0) * 100) + ' percent. Fins ' + (S.vent && S.vent.on ? 'out' : 'stowed') + '.';
      case 'damage': { const hurt = Object.keys(S.crew || {}).filter(k => S.crew[k].inj); return 'Hull ' + Math.round(S.hull == null ? 100 : S.hull) + ' percent. ' + (hurt.length ? hurt.join(' and ') + ' hurt.' : 'Crew fit.'); }
      case 'comms': { const c = CTL.topCall && CTL.topCall(); return c ? String(c.officer) + ' is waiting on you.' : 'No calls waiting. Link quiet.'; }
    } } catch (e) { } return 'Standing by.'; }
  const OFFR = { tactical: 'Dace', nav: 'Abara', sensors: 'Quill', engineering: 'Castellan', damage: 'Fenwick', comms: 'Pell', fire: 'Dace', weapons: 'Dace', helm: 'Abara', thermal: 'Castellan' };   // Dave 2026-12-02: Dace tactical, Abara navigation and helm, Quill sensors, Castellan engineering with thermal
  const askItem = stn => ({ lab: 'REPORT', fn: () => { const t = askText(stn); say2(OFFR[stn], t, 2); tt(OFFR[stn].toUpperCase() + ': ' + t, 'g'); } });
  // ship posture presets (not brace: that is the crew's body state and has its own order)
  const POSTURE = window.POSTURE = { current: 'cruise', PRE: { silent: ['spd:v1', 'act:quiet', 'pd:cold'], cruise: ['spd:v3', 'pd:cold'], combat: ['spd:v4'], evade: ['spd:v5', 'post:evade'] }, LAB: { silent: 'Silent run', cruise: 'Cruise', combat: 'Combat', evade: 'Evade' },
    set(name) { if (!this.PRE[name] || typeof CTL === 'undefined') return false; const done = [], skipped = []; for (const id of this.PRE[name]) { if (CTL.can(id).ok === false) { skipped.push(id); continue; } try { CTL.activate(id); done.push(id); } catch (e) { skipped.push(id); } } this.current = name; tt('POSTURE: ' + this.LAB[name].toUpperCase() + (skipped.length ? '  (' + skipped.length + ' not available now)' : ''), 'g'); say2('Abara', this.LAB[name] + ', aye.', 2); return { done, skipped }; } };
  // Station radials (Dave, 2026-12-02): each station offers REPORT for now; orders come back one by one as they make sense. The right-click CALL radial and the
  // F-key hold radials are built from this one list so they always match. Posture is gone from the menus (it is emergent); BRACE takes its place.
  const STATIONS = [['tactical', 'TACTICAL'], ['nav', 'NAV / HELM'], ['sensors', 'SENSORS'], ['engineering', 'ENGINEERING'], ['damage', 'DAMAGE'], ['comms', 'COMMS']], STN_ALIAS = { fire: 'tactical', weapons: 'tactical', helm: 'nav', thermal: 'engineering' };
  const mkSTN = () => { const o = {}; STATIONS.forEach(([k]) => { o[k] = [askItem(k)]; }); Object.keys(STN_ALIAS).forEach(a => { o[a] = o[STN_ALIAS[a]]; }); return o; };
  function viewerItems() { return window.SHIP_EXT && SHIP_EXT.items ? SHIP_EXT.items() : [{ lab: 'SITUATION', off: true }]; }
  const callTree = () => [...STATIONS.map(([k, lab]) => ({ lab, kids: [askItem(k)] })), { lab: '1MC', kids: [idItem('brace', 'BRACE'), window.READINESS && READINESS.current === 'battle' ? { lab: 'STAND DOWN', fn: () => READINESS.set('watch') } : { lab: 'ACTION STATIONS', fn: () => READINESS.set('battle') }] }, ...(window.MISSION && MISSION.phase === 'home' ? [{ lab: 'ORDER JUMP', fn: () => MISSION.jump() }] : [])];
  // Readiness (docs/ship_conditions.md): how the crew is posted. Separate from POSTURE (how the ship moves and emits). Lamp shape plus colour so colour is never the only cue. Pell sounds the alert.
  const READY = window.READINESS = { current: 'watch', LAB: { watch: 'Standing Watch', alert: 'Alert', battle: 'Action Stations' }, SHORT: { watch: 'WATCH', alert: 'ALERT', battle: 'ACTION' }, SHAPE: { watch: '●', alert: '▲', battle: '■' }, COL: { watch: '#4cd98a', alert: '#ffb43c', battle: '#ff5a4d' },
    PELL: { watch: 'Standing watch. All stations on auto.', alert: 'Alert. All hands to stations.', battle: 'Action stations. Action stations.' },
    set(name) { if (!this.LAB[name] || this.current === name) return false; if (name === 'battle' && MISSION.phase === 'transit') { tt('Not in the mission zone yet.', 'w'); return false; } if (name === 'battle' && MISSION.phase === 'arrival' && !MISSION.atChair()) { tt('Action stations are called from the command chair.', 'w'); return false; } if (name === 'battle' && MISSION.phase === 'arrival') setTimeout(() => MISSION.enterArena(), 400); this.current = name; if (window.SHIP_LIGHTS) SHIP_LIGHTS.set(name); tt('READINESS: ' + this.SHAPE[name] + ' ' + this.LAB[name].toUpperCase(), name === 'watch' ? 'g' : 'w'); say2('Pell', this.PELL[name], 3); snd2(name === 'battle' ? 'alarm' : 'tick'); lampUpdate(); return true; } };
  const lamp = document.createElement('div'); lamp.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:30;pointer-events:none;font:bold 13px monospace;background:#08201cd9;border:1px solid #1d4a42;border-radius:14px;padding:5px 12px;color:#c4dcd2'; document.body.appendChild(lamp);
  function lampUpdate() { lamp.innerHTML = '<span style="color:' + READY.COL[READY.current] + '">' + READY.SHAPE[READY.current] + '</span> ' + READY.LAB[READY.current].toUpperCase(); }
  lampUpdate(); setInterval(lampUpdate, 1000);
  // ---- mission flow (Dave, 2026-11-23): transit -> Abara calls "entering the mission zone" -> the captain walks to the command chair and calls ACTION STATIONS -> the arrival animation plays -> the mission clock runs. ?mission=0 skips it.
  const MISSION = window.MISSION = { phase: /[?&]mission=0/.test(location.search) ? 'running' : INK ? 'home' : 'transit', type: (/[?&]type=(\w+)/.exec(location.search) || [0, 'interdiction'])[1], t0: 0, mk: null,
    TYPES: { interdiction: ['INTERDICTION', 'Find the raiders and stop them'], salvage: ['SALVAGE', 'Recover the wreck before anyone else claims it'], recon: ['RECON', 'Map the zone and stay unseen'] },
    live() { return this.phase === 'running' || this.phase === 'home' || this.phase === 'jumping'; },
    cic() { return Object.keys(roomG).find(k => roomG[k].metadata && roomG[k].metadata.room && roomG[k].metadata.room.kind === 'cic'); },
    atChair() { if (INK && st.cam === 'cmd') return true; const id = this.cic(); if (!id || st.mode !== 'room' || st.room !== id) return false; const b = roomG[id].getAbsolutePosition(); return Math.hypot(who.position.x - b.x, who.position.z - b.z + .9) < 1.9; },
    name() { return (this.TYPES[this.type] || this.TYPES.interdiction)[0]; } };
  const mbar = document.createElement('div'); mbar.style.cssText = 'position:fixed;left:50%;top:44px;transform:translateX(-50%);z-index:31;font:bold 14px monospace;background:#1c1406e6;border:2px solid #ffb43c;border-radius:6px;padding:8px 14px;color:#ffd890;display:none;text-align:center;pointer-events:auto'; document.body.appendChild(mbar);
  function mbarUpdate() { const m = MISSION;
    if (m.phase === 'home' || m.phase === 'jumping') { mbar.style.display = 'block'; mbar.style.borderColor = m.phase === 'jumping' ? '#ffb43c' : '#1d4a42'; mbar.style.background = m.phase === 'jumping' ? '#1c1406e6' : '#08201cd9'; mbar.style.color = m.phase === 'jumping' ? '#ffd890' : '#c4dcd2'; mbar.style.boxShadow = 'none';
      if (m.phase === 'jumping') { mbar.innerHTML = 'JUMPING TO THE MISSION AREA &middot; ' + m.name() + '<br><span style="font-weight:normal">Drive spooling: jump in <b>' + Math.max(0, Math.ceil((m.jumpAt - performance.now()) / 1000)) + '</b> s</span>'; return; }
      if (mbar._k === 'home') return; mbar._k = 'home'; mbar.innerHTML = 'HOME SECTOR &middot; PRACTICE AREA &middot; <span style="font-weight:normal">nothing here shoots back</span><br><span style="font-weight:normal">Ready? Command chair, then <b>ORDER JUMP</b> to the mission area (' + m.name() + ')</span> &nbsp; <button id="tochair" style="font:bold 13px monospace;background:#3ddbd0;color:#111;border:0;border-radius:4px;padding:4px 10px;cursor:pointer">TO THE CHAIR</button>';
      const b = document.getElementById('tochair'); if (b) b.onclick = () => MISSION.toChair(() => MISSION.chairMenu()); return; }
    mbar._k = null; if (m.phase === 'transit') { mbar.style.display = 'block'; mbar.style.borderColor = '#1d4a42'; mbar.style.background = '#08201cd9'; mbar.style.color = '#c4dcd2'; mbar.innerHTML = 'IN TRANSIT &middot; ' + m.name() + ' &middot; <span style="color:#8ca3b0">approaching the mission zone</span>'; }
    else if (m.phase === 'arrival') { mbar.style.display = 'block'; mbar.style.borderColor = '#ffb43c'; mbar.style.background = '#1c1406e6'; mbar.style.color = '#ffd890'; mbar.style.boxShadow = '0 0 ' + (8 + 8 * Math.sin(performance.now() / 220)) + 'px #ffb43c'; mbar.innerHTML = 'ENTERING MISSION ZONE &middot; ' + m.name() + '<br><span style="font-weight:normal">Go to the command chair and set <b>ACTION STATIONS</b></span> &nbsp; <button id="tochair" style="font:bold 13px monospace;background:#ffb43c;color:#111;border:0;border-radius:4px;padding:4px 10px;cursor:pointer">TO THE CHAIR</button>'; const b = document.getElementById('tochair'); if (b) b.onclick = () => MISSION.toChair(() => MISSION.chairMenu()); }
    else mbar.style.display = 'none'; }
  setInterval(mbarUpdate, 250);
  MISSION.toChair = function (done) { const id = this.cic(); if (!id) return; if (st.zoom) unzoom(); if (INK) { setCam('cmd'); setTimeout(() => done && done(), 400); return; } const finish = () => walkTo(0, -.2, done);
    if (st.mode === 'ship') { st.mode = 'room'; place(id, 0, 0); enter(id); finish(); return; }
    if (st.room !== id) { goTo(id); const iv = setInterval(() => { if (st.room === id && st.mode === 'room' && !tween.length) { clearInterval(iv); finish(); } }, 300); setTimeout(() => clearInterval(iv), 25000); return; }
    tween.length = 0; if (this.atChair()) done && done(); else finish(); };
  MISSION.chairMenu = function () { if (this.phase === 'home') { radialOpen([{ lab: 'ORDER JUMP', fn: () => MISSION.jump() }, { lab: 'STAY, PRACTISE', fn: () => { } }], innerWidth / 2, innerHeight / 2, 'COMMAND CHAIR'); return; } radialOpen([{ lab: 'ACTION STATIONS', fn: () => READY.set('battle') }, { lab: 'KEEP WATCH', fn: () => { } }], innerWidth / 2, innerHeight / 2, 'COMMAND CHAIR'); };
  MISSION.jumpLeft = 0;
  MISSION.jump = function () { if (this.phase !== 'home') return; if (!this.atChair()) { tt('The jump is ordered from the command chair.', 'w'); return; } this.phase = 'jumping'; this.jumpAt = performance.now() + 8000;
    say2('Abara', 'Jump plotted to the mission area. Spooling the drive, eight seconds.', 3); setTimeout(() => say2('Castellan', 'Spool is good. Ready when the clock says so.', 2), 3500); snd2('tick'); mbarUpdate();
    const iv = setInterval(() => { if (MISSION.phase !== 'jumping') { clearInterval(iv); return; } if (performance.now() < MISSION.jumpAt) return; clearInterval(iv);
      if (window.SHIP_EXT) { SHIP_EXT.hide && SHIP_EXT.hide(); } HS.load(HS.E.newHunt(7, { entry: 'standard', friendly: true })); MISSION.phase = 'arrival'; MISSION.enterArena(); }, 200); };
  MISSION.arrive = function () { if (this.phase !== 'transit') return; this.phase = 'arrival'; const id = this.cic(); if (id && !this.mk) { const m = new B.StandardMaterial('chairMkM', sc); m.diffuseColor = new B.Color3(0, 0, 0); m.emissiveColor = new B.Color3(1, .7, .2); const mk = B.MeshBuilder.CreateTorus('chairMk', { diameter: 1.7, thickness: .07, tessellation: 48 }, sc); mk.material = m; mk.parent = roomG[id]; mk.position.set(0, .34, -.9); mk.isPickable = false; this.mk = mk; }
    say2('Abara', 'Captain, we are entering the mission zone. I recommend action stations. Command chair, whenever you are ready.', 3); tt('ENTERING MISSION ZONE', 'w'); snd2('tick'); mbarUpdate(); };
  // ceiling pipe and trim rings sit between an overhead camera and the room: show them only from the first-person view (graphics pass, Dave 2026-11-23)
  let ceilRings = null; sc.onBeforeRenderObservable.add(() => { if (!ceilRings || !ceilRings.length) { ceilRings = sc.meshes.filter(m => (m.name === 'pipe' || m.name === 'trim') && m.getBoundingInfo && (() => { const bb = m.getBoundingInfo().boundingBox, rg = m.parent; return bb.maximumWorld.x - bb.minimumWorld.x > 5 && rg && rg.metadata && rg.metadata.room && bb.minimumWorld.y - rg.getAbsolutePosition().y > rg.metadata.room.h * .6; })()); } const hide = st.cam !== 'fp' && st.mode === 'room'; for (const m of ceilRings) if (m.isEnabled() === hide) m.setEnabled(!hide); });
  sc.onBeforeRenderObservable.add(() => { const m = MISSION.mk; if (m) { m.setEnabled(MISSION.phase === 'arrival'); if (m.isEnabled()) { const k = 1 + .1 * Math.sin(performance.now() / 170); m.scaling.set(k, 1, k); } } });
  setInterval(() => { if (MISSION.phase !== 'transit') return; if (!HS.ok) return; if (!MISSION.t0) MISSION.t0 = performance.now(); if (performance.now() - MISSION.t0 > 7000) MISSION.arrive(); }, 500);
  MISSION.enterArena = function () { if (this.phase !== 'arrival') return; this.phase = 'entering'; mbarUpdate(); snd2('alarm'); const ty = this.TYPES[this.type] || this.TYPES.interdiction, cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:60;background:#000;cursor:pointer'; cv.width = Math.min(1280, innerWidth); cv.height = Math.round(cv.width * innerHeight / innerWidth); document.body.appendChild(cv); const g = cv.getContext('2d'), W = cv.width, H = cv.height, T0 = performance.now(); let fin = false;
    const stars = Array.from({ length: 220 }, () => ({ x: Math.random() * W - W / 2, y: Math.random() * H - H / 2, z: Math.random() * 1 + .05 }));
    const done = () => { if (fin) return; fin = true; cv.style.transition = 'opacity .8s'; cv.style.opacity = '0'; setTimeout(() => cv.remove(), 900); MISSION.phase = 'running'; say2('Abara', 'Mission clock is running, Captain. Good hunting.', 3); tt(ty[0] + ' · MISSION CLOCK RUNNING', 'g'); };
    cv.onclick = done; const kd = e => { if (e.code === 'Space' || e.code === 'Escape') { done(); removeEventListener('keydown', kd); } }; addEventListener('keydown', kd);
    (function frame() { if (fin) return; const t = (performance.now() - T0) / 1000; g.fillStyle = '#02050a'; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2);
      const sp = t < 2.6 ? 1 - t / 2.6 : 0;   // the stars streak past while we arrive, then hang still
      stars.forEach(s => { const L = 4 + sp * 90 * s.z; g.strokeStyle = 'rgba(190,225,255,' + (0.35 + 0.5 * s.z) + ')'; g.lineWidth = 1 + s.z; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x, s.y + L); g.stroke(); s.y += (sp * 60 + 4) * s.z * .1; if (s.y > H / 2) s.y = -H / 2; });
      // arena boundary opens around us
      const ar = Math.max(0, (t - 2.4) / 1.4); if (ar > 0) { const R = Math.min(W, H) * 0.42 * Math.min(1, ar); g.strokeStyle = 'rgba(61,219,208,' + (0.8 * Math.min(1, ar)) + ')'; g.lineWidth = 3; g.setLineDash([14, 10]); g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(61,219,208,.06)'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); }
      // the ship, tall, drive down: it decelerates into the middle of the arena
      const sh = Math.min(H * 0.5, 300), sw = sh * .16, y0 = -H * 0.8, yy = y0 + (0 - y0) * (1 - Math.pow(1 - Math.min(1, t / 2.8), 3)); g.save(); g.translate(0, yy); g.fillStyle = '#9fb5b8'; g.strokeStyle = '#e8f6f4'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -sh / 2); g.lineTo(sw / 2, -sh / 2 + sw); g.lineTo(sw / 2, sh / 2); g.lineTo(-sw / 2, sh / 2); g.lineTo(-sw / 2, -sh / 2 + sw); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#6f8790'; g.fillRect(-sw * 1.2, sh * .18, sw * .7, sh * .3); g.fillRect(sw * .5, sh * .18, sw * .7, sh * .3);
      const fl = Math.max(0, 1 - Math.max(0, t - 1.6) / 1.2) * (0.8 + .2 * Math.sin(t * 40)); if (fl > 0) { const gr = g.createLinearGradient(0, sh / 2, 0, sh / 2 + 140 * fl); gr.addColorStop(0, 'rgba(255,200,120,.95)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-sw / 3, sh / 2); g.lineTo(sw / 3, sh / 2); g.lineTo(0, sh / 2 + 140 * fl); g.closePath(); g.fill(); } g.restore(); g.restore();
      g.textAlign = 'center'; g.font = 'bold ' + Math.round(H * 0.07) + 'px monospace'; if (t < 1.6) { g.fillStyle = (t * 5 | 0) % 2 ? '#ff5a4d' : '#7a1c16'; g.fillText('ACTION STATIONS', W / 2, H * 0.14); }
      if (t > 1.8) { g.fillStyle = '#c4dcd2'; g.globalAlpha = Math.min(1, (t - 1.8) / .6); g.font = 'bold ' + Math.round(H * 0.05) + 'px monospace'; g.fillText('ENTERING MISSION ZONE', W / 2, H * 0.12); g.fillStyle = '#ffb43c'; g.fillText(ty[0], W / 2, H * 0.92 - H * 0.05); g.fillStyle = '#8ca3b0'; g.font = Math.round(H * 0.03) + 'px monospace'; g.fillText(ty[1], W / 2, H * 0.92); g.globalAlpha = 1; }
      if (t > 4.6) { done(); return; } requestAnimationFrame(frame); })(); };
  // C: the ship radial (middle mouse, from the nearest intercom). D: the contact radial (click a target).
  const shipTree = () => [{ lab: 'MAIN VIEWER', kids: viewerItems() },
    { lab: 'READINESS', kids: Object.keys(READY.LAB).map(k => ({ lab: READY.SHAPE[k] + ' ' + READY.SHORT[k] + (READY.current === k ? ' •' : ''), fn: () => READY.set(k) })) },
    idItem('brace', 'BRACE'), { lab: 'DAMAGE CTRL', off: true }];
  const contactTree = () => [{ lab: 'ON MAIN VIEWER', fn: () => { if (window.SHIP_EXT && SHIP_EXT.show) SHIP_EXT.show(LS.ctx.sel); } }, idItem('act:classify', 'WATCH'), idItem('act:challenge', 'CHALLENGE'), idItem('act:hail', 'HAIL'), idItem('act:ping', 'PING'), idItem('act:mark', 'HOSTILE'), idItem('act:rule', 'RULE OUT')];
  function toIntercom(done) {   // the player goes to the nearest intercom to give ship-wide orders (four per room, on the wall at the compass points)
    if (st.mode !== 'room' || st.room === 'T' || st.lvl || st.zoom) return done(); const g = roomG[st.room]; if (!g) return done();
    const rr = g.metadata.room, base = g.getAbsolutePosition(), lx = who.position.x - base.x, lz = who.position.z - base.z, d = rr.r - .9; let best = null, bd = 1e9;
    for (const [ux, uz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const dd = Math.hypot(ux * d - lx, uz * d - lz); if (dd < bd) { bd = dd; best = [ux * d, uz * d]; } }
    if (bd < 1.6) return done(); const q = pushOut(rr, best[0], best[1], feetOf(rr)); tween.length = 0; tt('To the intercom...', 'g'); walkTo(q[0], q[1], done); }
  (function mkIntercoms() { const m = new B.StandardMaterial('icomM', sc); m.diffuseColor = new B.Color3(.08, .12, .12); m.emissiveColor = new B.Color3(.08, .5, .42);
    R.forEach(r => { const g = roomG[r.id]; if (!g || !g.metadata || !g.metadata.room || g.metadata.room.kind === 'tubes') return; const rm = g.metadata.room; [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([ux, uz], i) => { const b = B.MeshBuilder.CreateBox('icom_' + r.id + '_' + i, { width: .26, height: .18, depth: .05 }, sc); b.material = m; b.parent = g; b.position.set(ux * (rm.r - .12), rm.y + 1.4, uz * (rm.r - .12)); b.rotation.y = Math.atan2(ux, uz); b.isPickable = false; }); }); })();

  // ---- brace behaviour (docs/ship_animation_and_sandbox.md section 5). On a brace order Abara walks to the nearest brace point and stand-easy sends her back. A knocked-out officer slumps. The avatar is thrown by a hit, a jump or a loaded burn unless braced: next to a belt or seat, or holding a rail or handhold while the crew are braced.
  const BRC = window.BRACING = { S: null, seen: 0, thrown: null, ab: { ko: false, home: null }, SPEED: 1.7,
    pts(id) { const g = roomG[id || st.room]; return (g && g.metadata && g.metadata.brace) || []; },
    nearest(x, z, list) { let b = null, bd = 1e9; (list || []).forEach(p => { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } }); return { p: b, d: bd }; },
    braced() { if (st.mode !== 'room' || !HS.ok) return false; const g = roomG[st.room]; if (!g) return false; const base = g.getAbsolutePosition(), n = this.nearest(who.position.x - base.x, who.position.z - base.z, this.pts()); if (!n.p || n.d > 1.1) return false; return n.p.type === 'belt' || n.p.type === 'seat' || HS.S.brace !== 'free'; },
    throwAvatar(k, why) { if (this.thrown || st.mode !== 'room' || st.room === 'T' || this.braced()) return false; const h = Math.abs(Math.sin((HS.S.t + 1) * 12.9898) * 43758.5453) % 1, a = h * 6.283; this.thrown = { t: 0, dur: 1.0 + 1.4 * k, vx: Math.cos(a) * 3.2 * k, vz: Math.sin(a) * 3.2 * k, k }; tween.length = 0; tt('THROWN (' + why + '): hold a rail or sit and brace', 'w'); snd2('thud'); window.SHIPFX && SHIPFX.shake(.4 + .5 * k); return true; },
    events(S) { if (this.S !== S) { this.S = S; this.seen = 0; } const ev = S.evts || [];
      for (; this.seen < ev.length; this.seen++) { const e = ev[this.seen], d = e.data || {};
        if (e.type === 'impact' && d.dmg >= 6) this.throwAvatar(Math.min(1, d.dmg / 40), 'hit');
        else if (e.type === 'jump') this.throwAvatar(.9, 'jump');
        else if (e.type === 'unsecure') this.throwAvatar(.35, 'hard burn');
        else if (e.type === 'brace_plan') tt('BRACE: ' + d.g.toFixed(1) + ' g ' + (d.kind === 'rotate' ? 'turn' : 'burn') + ' ahead, crew are strapping in', 'w');
        else if (e.type === 'g_tired') tt(String(d.officer).toUpperCase() + ' is tiring under the load', 'w');
        else if (e.type === 'ko' && d.cause === 'blackout') { tt(String(d.officer).toUpperCase() + ' BLACKED OUT (g-force)', 'w'); if (d.officer === 'Abara') this.ab.ko = true; }
        else if (e.type === 'ko' && d.officer === 'Abara') this.ab.ko = true;
        else if (e.type === 'woke' && d.officer === 'Abara') this.ab.ko = false; } },
    update(S, dt) { this.events(S); dt = Math.min(dt, .1);
      const T = this.thrown; if (T) { T.t += dt; const g = roomG[st.room], rr = g.metadata.room, base = g.getAbsolutePosition(), f = Math.pow(Math.max(0, 1 - T.t / T.dur), 2), [cx, cz] = clampIn(rr, who.position.x - base.x + T.vx * f * dt, who.position.z - base.z + T.vz * f * dt); who.position.x = base.x + cx; who.position.z = base.z + cz; who.rotation.z = Math.sin(Math.min(1, T.t / T.dur) * Math.PI) * 1.3; if (T.t >= T.dur) { this.thrown = null; who.rotation.z = 0; } }
      const sl = slots.abara, root = sl && sl.root; if (!root) return; const ab = this.ab; if (!ab.home) ab.home = { x: root.position.x, z: root.position.z, y: root.position.y };
      if (ab.ko) { root.rotation.z += (1.45 - root.rotation.z) * Math.min(1, dt * 5); root.position.y = ab.home.y + .22; return; }
      if (root.rotation.z > .01) { root.rotation.z *= Math.max(0, 1 - dt * 4); root.position.y = ab.home.y; }
      let tx = ab.home.x, tz = ab.home.z, face = null;
      if (S.brace !== 'free') { if (!ab.bp) { const n = this.nearest(root.position.x, root.position.z, this.pts('A1').filter(p => p.type !== 'seat')); ab.bp = n.p; } if (ab.bp) { tx = ab.bp.x; tz = ab.bp.z; face = Math.atan2(-tx, -tz); } } else ab.bp = null;
      const dx = tx - root.position.x, dz = tz - root.position.z, dist = Math.hypot(dx, dz), step = this.SPEED * dt;
      if (dist > step) { root.position.x += dx / dist * step; root.position.z += dz / dist * step; root.rotation.y = Math.atan2(dx, dz); } else { root.position.x = tx; root.position.z = tz; root.rotation.y = face != null ? face : 0; } } };
  // the other rooms have no brace points yet: eight grab rails round the wall, so the avatar can brace anywhere
  R.forEach(r => { const g = roomG[r.id]; if (!g || !g.metadata || !g.metadata.room || g.metadata.room.kind === 'tubes' || g.metadata.brace) return; const rm = g.metadata.room, rm2 = new B.StandardMaterial('railM' + r.id, sc); rm2.diffuseColor = new B.Color3(.9, .76, .2); g.metadata.brace = [];
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, x = Math.cos(a) * (rm.r - .45), z = Math.sin(a) * (rm.r - .45), bar = B.MeshBuilder.CreateBox('handhold_' + r.id + '_' + i, { width: .05, height: .55, depth: .05 }, sc); bar.material = rm2; bar.parent = g; bar.position.set(x, rm.y + 1.2, z); bar.isPickable = false; g.metadata.brace.push({ x, z, y: 1.2, type: 'handhold' }); } });
  // a click on a contact on the main scope offers only shortcuts: go to the station that works on it, with that contact pulled up (Dave, 2026-12-01)
  const stationTree = n => [{ lab: 'SENSORS', fn: () => { CTL.select(n); window.SHIPNAV.go('tid'); } }, { lab: 'FIRE CONTROL', fn: () => { CTL.select(n); window.SHIPNAV.go('fire'); } }, { lab: 'CONTACTS', fn: () => { CTL.select(n); window.SHIPNAV.go('contacts'); } }];
  function radOpen(x, y, label) { radialOpen(contactTree(), x, y, label, { sticky: true }); }
  cv.addEventListener('mousedown', e => { if (e.button !== 1) return; e.preventDefault(); radClose(); if (!HS.ok || typeof CTL === 'undefined') return; const x = e.clientX, y = e.clientY; toIntercom(() => radialOpen(shipTree(), x, y, 'SHIP', { sticky: true })); });
  cv.addEventListener('auxclick', e => { if (e.button === 1) e.preventDefault(); });
  cv.addEventListener('contextmenu', e => { e.preventDefault(); radClose(); if (!HS.ok || typeof CTL === 'undefined') return; if (INK && document.pointerLockElement === cv) { document.exitPointerLock(); radialOpen(callTree(), innerWidth / 2, innerHeight / 2, 'CALL', { sticky: true }); return; } ptr.x = e.clientX; ptr.y = e.clientY; if (st.zoom) { sc.pointerX = e.offsetX; sc.pointerY = e.offsetY; const h = scrHit(); if (h && h.reg && /^sel:\d+$/.test(h.reg.id)) { CTL.select(+h.reg.id.slice(4)); radOpen(e.clientX, e.clientY, 'CONTACT ' + h.reg.id.slice(4)); return; } } radialOpen(callTree(), e.clientX, e.clientY, 'CALL', { sticky: true }); });
  addEventListener('pointerdown', e => { if (!radEl.contains(e.target) && !RADIAL.by) radClose(); });
  // station keys: F1-F8. Tap = go to that screen, tap again = back to the command view. Hold = that station's radial. Shift + key = peek (back on release).
  const SKEY = { F1: { m: 'pscr:overview', call: true }, F2: { st: 0, stn: 'sensors' }, F3: { m: 'scr:fire', stn: 'fire' }, F4: { m: 'scr:fire', stn: 'weapons' }, F5: { st: 2, stn: 'thermal' }, F6: { st: 3, stn: 'comms' }, F7: { m: 'scr:nav', stn: 'helm' }, F8: { m: 'pscr:power', stn: 'engineering' } };
  if (INK) Object.assign(SKEY, { F2: { m: 'scr:contacts', stn: 'sensors' }, F3: { m: 'scr:tac', stn: 'tactical' }, F4: { m: 'scr:fire', stn: 'tactical' }, F5: { m: 'scr:eng', stn: 'engineering' }, F6: { m: 'scr:comms', stn: 'comms' }, F7: { m: 'scr:nav', stn: 'nav' }, F8: { m: 'pscr:annun', stn: 'damage' } });
  const skMesh = d => sc.meshes.find(m => m.metadata && m.metadata.screen && (d.m ? m.name === d.m : (m.metadata.station === d.st && !m.metadata.passive)));
  const skDown = {}, bq = { timer: 0, held: false };
  function stationDown(e, k) { const d = SKEY[k]; if (!d || !HS.ok) return false; e.preventDefault(); if (INK && window.SHIP_EXT && SHIP_EXT.on) SHIP_EXT.leave(); if (skDown[k]) return true; if (st.room !== 'A1') { tt('Stations are in the control room (key 9)', 'w'); return true; }
    const o = skDown[k] = { t: performance.now(), peek: e.shiftKey, held: false };
    if (!e.shiftKey) o.timer = setTimeout(() => { o.held = true; radialOpen(d.call ? callTree() : mkSTN()[d.stn], innerWidth / 2, innerHeight / 2, d.call ? 'CALL' : ((STATIONS.find(x => x[0] === (STN_ALIAS[d.stn] || d.stn)) || [0, d.stn])[1]), { by: k }); }, 250);
    else { const m = skMesh(d); if (m) zoomTo(m); }
    return true; }
  function stationUp(k) { const o = skDown[k], d = SKEY[k]; if (!o) return; delete skDown[k]; clearTimeout(o.timer);
    if (o.peek) { if (st.zoom) unzoom(); return; } if (o.held) { radRelease(k); return; }
    const m = skMesh(d); if (!m) return; if (st.zoom && st.zoom.mesh === m) unzoom(); else zoomTo(m); }
  const ZKEY = { KeyC: 'act:classify', KeyL: 'act:lock', KeyP: 'act:ping', KeyO: 'act:probe', KeyX: 'act:rule', KeyR: 'act:refresh', KeyM: 'act:mark', KeyU: 'act:quiet', KeyY: 'pd:toggle', KeyH: 'post:still', KeyZ: 'post:evade', KeyF: 'fire', KeyG: 'guard' };
  function ctlKeys(e, k) {
    if (!HS.ok || typeof CTL === 'undefined') return false;
    const c = CTL.topCall && CTL.topCall(); if (c && k === 'Digit0') { CTL.activate('call:wait'); return true; } if (c && /^Digit[1-5]$/.test(k) && c.opts && c.opts[+k.slice(5) - 1]) { CTL.activate('callopt:' + (+k.slice(5) - 1)); snd2('click'); callKey = ''; return true; }
    if (k === 'KeyB') { CTL.activate('brace'); return true; } if (k === 'KeyT') { CTL.activate('time'); return true; } if (k === 'Space') { e.preventDefault(); CTL.activate('ack'); return true; }
    if (k === 'KeyK') { if (window.AUD) { AUD.mute(!AUD.muted); tt(AUD.muted ? 'MUTED' : 'SOUND ON'); } return true; }
    if (k === 'Tab') { e.preventDefault(); CTL.selStep(e.shiftKey ? -1 : 1); return true; }
    if (k === 'Escape') { radClose(); return false; }
    if (st.zoom) { if (ZKEY[k]) { CTL.activate(ZKEY[k]); return true; } if (k === 'BracketLeft' || k === 'BracketRight') { const L = ['v1', 'v2', 'v3', 'v4', 'v5'], i = Math.max(0, L.indexOf(HS.S.speed)), j = Math.max(0, Math.min(4, i + (k === 'BracketRight' ? 1 : -1))); CTL.activate('spd:' + L[j]); return true; } }
    return false; }
  function hunt(dt) {
    if (!HS.ok) return; const S = HS.S, E = HS.E; const ts = (window.CIC ? CIC.tscale : 1) * (window.RADIAL && RADIAL.open ? .25 : 1); const live = MISSION.live(); if (!S.over && !S.hold && live) E.tick(S, dt / E.P.secPerMin * ts); const evs = HS.A.update(S, S.over || S.hold || !live ? 0 : dt * ts); if (evs && evs.length) onEvents(evs); LS.ctx.annOut = HS.ANN.update({ s: S, model: HS.A.model, E }); if (window.CIC) CIC.fire('frame', dt); callTick(dt); BRC.update(S, dt); if (HS.Y && LK) HS.Y.lock = LK; if (HS.Y && window.SHIPSYS) { SHIPSYS.update(HS.Y, S, S.over || S.hold ? 0 : dt / E.P.secPerMin); if (window.PS) Object.assign(PS.ctx, { S, E, A: HS.A, Y: HS.Y, ann: LS.ctx.annOut }); }
    FINS.to = S.vent && S.vent.on ? 1 : 0; st.hunting = !S.over; { const bad = [], ao = LS.ctx.annOut || { lamps: {} }; for (const id in ao.lamps) { const l = ao.lamps[id]; if (l.state === 'warning' || l.state === 'caution') bad.push([l.state, id.toUpperCase().replace(/_/g, ' ')]); }
      if (HS.Y && window.SHIPSYS) SHIPSYS.lamps(HS.Y, S).forEach(l => { if (l.state === 'warning' || l.state === 'caution') bad.push([l.state, l.label]); });
      const w = bad.some(b => b[0] === 'warning'), key = bad.map(b => b[1]).join('|') + w; st.alarm = w ? 2 : bad.length ? 1 : 0;
      if (almEl._k !== key) { almEl._k = key; almEl.style.display = bad.length ? 'block' : 'none'; almEl.style.borderColor = w ? '#ff4a3d' : '#f0ab3a'; almEl.innerHTML = '<b style="color:' + (w ? '#ff7a6d' : '#f0ab3a') + '">' + (w ? 'WARNING' : 'CAUTION') + '</b> ' + bad.slice(0, 6).map(b => b[1]).join(' · ') + (bad.length > 6 ? ' +' + (bad.length - 6) : '') + ' <span style="opacity:.6">(see annunciator in the CIC)</span>'; } }
    if (!LS.ctx.sel && S.an.length) LS.ctx.sel = (S.an.find(a => a.state !== 'out') || S.an[0]).id;
    if (st.room !== 'A1' || st.mode !== 'room') return; const now = performance.now();
    for (const n in HS.tex) { const per = st.zoom && st.zoom.mesh.metadata.screen === n ? 110 : HS.tex[n].passive ? 700 : 450; if (now - (HS.last[n] || 0) < per) continue; HS.last[n] = now; HS.tex[n].o.paint(now); HS.tex[n].tex.update(false); } }
  const keys = {};
  addEventListener('keydown', e => { keys[e.code] = 1; if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code; if (INK && window.SHIP_EXT) { if (SHIP_EXT.on && (k === 'Escape' || k === 'Digit8')) { e.preventDefault(); SHIP_EXT.leave(); return; } if (k === 'Digit8') { SHIP_EXT.enter(); return; } } if (INK && st.zoom && (k === 'KeyA' || k === 'KeyD')) { stepScreen(k === 'KeyD' ? 1 : -1); return; } if (k === 'KeyI' && !st.zoom) { inspector(); return; } if (k === 'Backspace' && st.zoom && HS.ok) { e.preventDefault(); window.SHIPNAV.back(); return; } if (stationDown(e, k)) return; if (k === 'Backquote') { e.preventDefault(); bq.timer = setTimeout(() => { bq.held = true; radialOpen(callTree(), innerWidth / 2, innerHeight / 2, 'CALL', { by: 'bq' }); }, 200); return; } if (ctlKeys(e, k)) return; if (k === 'Escape') unzoom();
    if (INK && (k === 'Digit6' || k === 'Digit7')) { } else if (k === 'Digit6') setCam('orbit'); else if (k === 'Digit7') setCam('shoulder'); else if (k === 'Digit9') setCam('cmd'); else if (k === 'KeyV') { if (HS.ok && typeof CTL !== "undefined") { CTL.activate('vent'); return; } FINS.to = FINS.to ? 0 : 1; if (window.UI) UI.toast(FINS.to ? 'VENT: radiator blades running out' : 'Blades retracting (silent running)', FINS.to ? 'w' : 'g'); }
    else if (k === 'KeyR' || k === 'PageUp') climbStep(1); else if (k === 'KeyF' || k === 'PageDown') climbStep(-1);
    else if (lkShown && (k === 'KeyH' || k === 'KeyJ' || k === 'KeyC')) lkAct(k === 'KeyH' ? 'inner' : k === 'KeyJ' ? 'outer' : 'cycle');
    else if (k === 'Digit8' && !INK) document.getElementById('shipbtn').click();
    else if (k === 'KeyQ' || k === 'KeyE') { const i = R.findIndex(r => r.id === st.room), j = Math.max(0, Math.min(R.length - 1, i + (k === 'KeyQ' ? 1 : -1))); if (j !== i) goTo(R[j].id); } });
  addEventListener('keyup', e => { delete keys[e.code]; if (SKEY[e.code]) stationUp(e.code); if (e.code === 'Backquote') { clearTimeout(bq.timer); if (bq.held) radRelease('bq'); bq.held = false; } }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
  // keyboard walking: relative to wherever the active camera looks (fp, room centre or orbit), clamped inside the room
  function drive(dt) {
    if (BRC.thrown) return;   // thrown: no control until you land
    const dx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), dz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); if (st.moveLatch) { if (!dx && !dz) st.moveLatch = false; return; } if ((!dx && !dz) || st.mode === 'ship') return; if (INK && st.zoom) { if (dz < 0) { unzoom(); st.moveLatch = true; } return; } unzoom(); if (INK && st.cam === 'cmd') standUp();
    const d = sc.activeCamera.getForwardRay().direction, f = new B.Vector3(d.x, 0, d.z); if (f.length() < 1e-3) return; f.normalize(); const v = f.scale(dz).add(new B.Vector3(-f.z, 0, f.x).scale(dx)); v.normalize();
    const t0 = tween[0]; if (t0 && (t0.k === 'climb' || t0.k === 'lad')) return; tween.length = 0; const g = roomG[st.room], rr = g.metadata.room, s = (keys.ShiftLeft || keys.ShiftRight ? 5.5 : 3.2) * dt;
    if (st.lvl && st.room === 'T') { const bs = g.getAbsolutePosition(), lx = Math.max(-.9, Math.min(.9, who.position.x + v.x * s - bs.x)), lz = Math.max(-1.0, Math.min(3.3, who.position.z + v.z * s - bs.z)); faceMove(bs.x + lx - who.position.x, bs.z + lz - who.position.z); who.position.x = bs.x + lx; who.position.z = bs.z + lz; return; }   // standing on a catwalk landing
    const [nx, nz] = clampIn(rr, who.position.x + v.x * s - g.position.x, who.position.z + v.z * s - g.position.z); faceMove(g.position.x + nx - who.position.x, g.position.z + nz - who.position.z); who.position.x = g.position.x + nx; who.position.z = g.position.z + nz; }
  // ---- airlock: animation of the 3D parts from the state machine, the contextual panel near the lock, and the mission API
  const lkBox = document.createElement('div'); lkBox.style.cssText = 'display:none;position:fixed;left:max(16px,env(safe-area-inset-left,0px));top:calc(300px + env(safe-area-inset-top,0px));width:236px;padding:8px 10px;background:rgba(12,22,24,.9);border:1px solid #3c6074;border-radius:4px;color:#d7e3ea;font:12px system-ui,sans-serif;z-index:5'; document.body.appendChild(lkBox);
  const lsnd = n => { try { window.AUD && AUD.play(n); } catch (e) { } };
  function lkAct(a, o) { if (!LK) return; const r = AIRLOCK.act(LK, a, o); if (!r.ok && r.why && window.UI) UI.toast(r.why, 'w'); else lsnd('click'); lkKey = ''; return r; }
  let lkKey = '', lkShown = false;
  function lockTick(dt) {
    if (!LK || !LKV) return; AIRLOCK.update(LK, dt); const V = LKV, e = (a, b, k) => a + (b - a) * Math.min(1, k);
    V.ci = e(V.ci, 1 - LK.hatchI, dt * 8); V.co = e(V.co, 1 - LK.hatchO, dt * 8); const si = Math.max(.001, V.ci), so = Math.max(.001, V.co);
    V.idoor.scaling.set(si, 1, si); V.idoor.setEnabled(V.ci > .01); V.odoor.scaling.set(so, 1, so); V.odoor.setEnabled(V.co > .01);
    V.tubeN.scaling.z = Math.max(.001, LK.tube); const dockOn = LK.tube > .02 && LK.outside.id; V.tubeN.setEnabled(LK.tube > .02); V.vesN.setEnabled(!!dockOn);
    if (dockOn) { V.vesN.position.set(0, 1.0, -(V.r + LOCK_LEN + 6 * LK.tube + .15)); V.vm.albedoColor = LK.outside.p >= .9 ? new B.Color3(.2, .3, .38) : LK.outside.p > 0 ? new B.Color3(.3, .24, .18) : new B.Color3(.18, .15, .15); }
    const t = performance.now() / 1000, col = (m, r, g, b) => m.emissiveColor.set(r, g, b), blink = Math.sin(t * 8) > 0;
    LK.inner === 'open' || LK.hatchI > 0 ? col(V.lI, 1, .65, .1) : col(V.lI, .1, .8, .4); LK.busy && LK.busy.k === 'cycle' ? (blink ? col(V.lC, 1, .65, .1) : col(V.lC, .15, .1, .02)) : col(V.lC, .1, .1, .1);
    LK.outer === 'open' || LK.hatchO > 0 ? col(V.lO, 1, .2, .15) : col(V.lO, .1, .8, .4);
    // panel: only when standing at the lock mouth or inside it
    const g = roomG.B2, rr = g.metadata.room, px = who.position.x - g.position.x, pz = who.position.z - g.position.z, near = st.room === 'B2' && st.mode === 'room' && !st.zoom && pz < -(rr.r - 1.6) && Math.abs(px) < 1.4;
    if (!near) { if (lkShown) { lkBox.style.display = 'none'; lkShown = false; } return; }
    const key = AIRLOCK.status(LK) + (LK.busy ? 'b' + LK.busy.k : '') + (LK.mission ? LK.mission.id + LK.boarded : '') + (LK.busy ? Math.round(LK.p * 100) : '');
    if (key === lkKey && lkShown) return; lkKey = key; lkShown = true; lkBox.style.display = 'block'; lkBox.innerHTML = '';
    const line = (txt, css) => { const d = document.createElement('div'); d.style.cssText = css || ''; d.innerHTML = txt; lkBox.appendChild(d); return d; };
    const btn = (label, fn, ok) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.style.cssText = 'display:block;width:100%;margin:3px 0 0;text-align:left;opacity:' + (ok === false ? .5 : 1); b.onclick = fn; lkBox.appendChild(b); return b; };
    line('<b style="color:#c9a24a">BOARDING AIRLOCK</b>', 'margin-bottom:3px'); line(AIRLOCK.status(LK), 'font:11px ui-monospace,monospace;opacity:.85;margin-bottom:4px');
    const c = a => AIRLOCK.can(LK, a).ok, tgt = AIRLOCK.target(LK), toOut = Math.abs(LK.p - tgt) > .05 && LK.p > .5 * (1 + tgt);
    btn((LK.inner === 'open' ? 'Close' : 'Open') + ' inner hatch  [H]', () => lkAct('inner'), c('inner'));
    btn(toOut ? 'Cycle lock to outside (' + AIRLOCK.pct(tgt) + ' kPa)  [C]' : 'Repressurise lock to cabin  [C]', () => lkAct('cycle'), c('cycle'));
    btn((LK.outer === 'open' ? 'Close' : 'Open') + ' outer hatch  [J]', () => lkAct('outer'), c('outer'));
    btn(LK.suited ? 'Stow suit' : 'Suit up (locker)', () => lkAct('suit'), true);
    if (LK.mission && LK.docked && LK.outer === 'open') { line('<b>' + (LK.mission.label || LK.mission.id) + '</b>', 'margin-top:6px'); (LK.mission.prompt || ['Begin boarding', 'Look around first']).forEach((p, i) => btn(p, () => { AIRLOCK.choose(LK, i); lkKey = ''; if (window.UI) UI.toast(i ? 'You look around first.' : 'Boarding ' + (LK.mission.label || ''), 'g'); }, true)); }
    line('Test: mate the soft-dock tube', 'margin-top:7px;opacity:.7;font-size:11px');
    [['Friendly ship (101 kPa)', { id: 'tern', label: 'the Tern', p: 1 }], ['Derelict (30 kPa)', { id: 'hulk', label: 'derelict hulk', p: .3 }], ['Vented wreck (0 kPa)', { id: 'wreck', label: 'vented wreck', p: 0 }]].forEach(([t, h]) => btn(t, () => { const r = AIRLOCK.dock(LK, h); if (!r.ok && window.UI) UI.toast(r.why, 'w'); lkKey = ''; }, c('extend')));
    btn('Retract tube / undock', () => { const r = AIRLOCK.undock(LK); if (!r.ok && window.UI) UI.toast(r.why, 'w'); lkKey = ''; }, c('retract'));
  }
  function step(dt) {
    drive(dt); hunt(dt); lockTick(dt);
    const t = tween[0]; if (!t) return; const g = roomG[st.room], rr = g.metadata.room;
    if (t.k === 'walk') { const base = g.getAbsolutePosition(); if (!t.path) t.path = plan(rr, who.position.x - base.x, who.position.z - base.z, t.x, t.z, feetOf(rr)); const wp = t.path[0]; if (!wp) { tween.shift(); t.done && t.done(); return; }
      const tx = base.x + wp.x, tz = base.z + wp.z, dx = tx - who.position.x, dz = tz - who.position.z, d = Math.hypot(dx, dz), s = 3.2 * dt;
      if (d <= s) { who.position.x = tx; who.position.z = tz; t.path.shift(); if (!t.path.length) { tween.shift(); t.done && t.done(); } } else { faceMove(dx, dz); who.position.x += dx / d * s; who.position.z += dz / d * s; } }
    else if (t.k === 'lad') { const base = g.getAbsolutePosition(), ty = g.position.y + LAD.lv[t.lv] + .95, dy = ty - who.position.y, s = 2.6 * dt; who.position.x = base.x; who.position.z = base.z + t.lz; if (Math.abs(dy) <= s) { who.position.y = ty; tween.shift(); t.done && t.done(); } else who.position.y += Math.sign(dy) * s; }
    else if (t.k === 'climb') { const to = roomG[t.id].metadata.room, ty = to.y + .95, dy = ty - who.position.y, near = Math.min(...R.map(q => Math.abs(q.y - (who.position.y - .95)))), s = 6 * dt * (.35 + .65 * Math.min(1, near / 1.5)); who.position.x = -CELL_R; if (Math.abs(dy) <= s) { who.position.y = ty; tween.shift(); t.done && t.done(); } else { who.position.y += Math.sign(dy) * s; st.tgt.y += (who.position.y - st.tgt.y) * .1; } }
  }
  sc.onBeforeRenderObservable.add(() => { step(Math.min(.05, eng.getDeltaTime() / 1000)); if (!(st.cam === 'shoulder' && st.mode === 'room')) cam.target.copyFrom(B.Vector3.Lerp(cam.target, st.tgt, .12));   // setTarget re-derives alpha/beta/radius from the old position, so the target is always changed in place: the orbit camera then travels WITH its target to the new deck instead of staying at the old deck and just turning to look at it
    if (st.mode === 'room' && st.cam !== 'fp' && st.room !== 'A1') { const rr = roomG[st.room].metadata.room, ceil = rr.y + rr.h - .3, dy = ceil - cam.target.y;   // a deck sits over every room but the control room: keep the camera under that ceiling (so it looks across the deck from the rim instead of down through the deck above)
      const need = dy > 0 ? Math.acos(Math.max(-1, Math.min(1, dy / cam.radius))) : 1.5; if (cam.beta < need) cam.beta = Math.min(1.5, need); }
    fadeWalls();
    if (st.cam === 'fp') { if (st.zoom) zoomStep(); else fp.position.set(who.position.x, who.position.y + .65, who.position.z); }
    if (INK && !st.zoom) fpTick(Math.min(.05, eng.getDeltaTime() / 1000));
    if (st.cam === 'shoulder' && st.mode === 'room') { st.tgt.set(who.position.x, who.position.y + .35, who.position.z); cam.target.copyFrom(st.tgt); }
    { const xo = st.mode === 'ship' || !!(window.SHIP_EXT && SHIP_EXT.feed); hull.isVisible = nose.isVisible = xo; extG.setEnabled(xo); planet.setEnabled(xo); sun.setEnabled(xo); } if (st.mode === 'ship') cam.alpha += .0006; animate(performance.now() / 1000); });
  // walls fade out where they sit between the camera and the character (current room only)
  function fadeWalls() {
    const cp = sc.activeCamera.position, W = who.position;
    for (const id in roomG) { const gm = roomG[id].metadata; if (gm.ceil) { const show = cp.y < roomG[id].position.y + gm.room.h - .1 || st.mode === 'ship'; gm.ceil.forEach(m => { if (m.isVisible !== show) m.isVisible = show; }); } }   // ceilings are only drawn when the camera is under them
    for (const id in roomG) { const g = roomG[id], r = g.metadata.room, on = id === st.room && st.mode === 'room' && st.cam !== 'fp' && st.cam !== 'walk', ax = g.position.x, az = g.position.z, top = g.position.y + r.h + .3, outside = Math.hypot(cp.x - ax, cp.z - az) > r.r - .3;
      if (g.metadata.pod) { const pd = g.metadata.pod, inside = Math.hypot(W.x - ax, W.z - az) < pd.r - .15 && id === st.room, camIn = Math.hypot(cp.x - ax, cp.z - az) < pd.r - .1, tvp = inside && !camIn && on ? .1 : 1; pd.vis = (pd.vis == null ? 1 : pd.vis) + (tvp - (pd.vis == null ? 1 : pd.vis)) * .18; pd.walls.forEach(m => { m.visibility = pd.vis > .985 ? 1 : pd.vis; }); }
      for (const sg of g.metadata.segs) { let tv = 1; if (on && outside) { const da = Math.atan2(Math.sin(sg.a - Math.atan2(cp.z - az, cp.x - ax)), Math.cos(sg.a - Math.atan2(cp.z - az, cp.x - ax))); if (Math.abs(da) < 1.75) tv = 0; }   // cutaway: the whole half of the drum on the camera's side drops out, not just the chord in front of the player
        if (on && outside) { const ca = sg.a, cx = ax + Math.cos(ca) * r.r, cz = az + Math.sin(ca) * r.r, tx = -Math.sin(ca) * r.r * Math.sin(Math.PI / 24) * 2.6, tz = Math.cos(ca) * r.r * Math.sin(Math.PI / 24) * 2.6;   // chord, widened a little so neighbours soften the edge
          for (const o of [-.9, 0, .9]) { const dx = W.x - cp.x, dz = W.z - cp.z, l = Math.hypot(dx, dz) || 1, wx = W.x - dz / l * o, wz = W.z + dx / l * o, d1x = wx - cp.x, d1z = wz - cp.z, d2x = 2 * tx, d2z = 2 * tz, den = d1x * d2z - d1z * d2x; if (Math.abs(den) < 1e-6) continue;
            const qx = (cx - tx) - cp.x, qz = (cz - tz) - cp.z, u = (qx * d2z - qz * d2x) / den, v = (qx * d1z - qz * d1x) / den; if (u > 0 && u < 1 && v > 0 && v < 1 && cp.y + u * (W.y - cp.y) < top) { tv = 0; break; } } }
        sg.vis += (tv - sg.vis) * .18; if (Math.abs(sg.vis - (sg._v || 1)) > .01 || tv === 1 && sg.vis > .99) { sg._v = sg.vis; for (const m of sg.items) { m.visibility = sg.vis > .985 ? 1 : sg.vis; m.isVisible = sg.vis > .04; } } } } }
  function animate(t) {
    FINS.v += (FINS.to - FINS.v) * .025; FINS.hinges.forEach(h => { h.scaling.x = .02 + .98 * FINS.v; }); FINS.bladeM.emissiveIntensity = .1 + .8 * FINS.v;
    const ls = st.alarm || 0; for (const b of life.blink) b.m.emissiveIntensity = b.c === 0 ? (ls === 0 ? .8 + .2 * Math.sin(t * 2.1 + b.ph) : .08) : b.c === 1 ? (ls === 1 ? (Math.sin(t * 3 + b.ph) > -.3 ? 1.4 : .3) : .06) : b.c === 2 ? (ls === 2 ? (Math.sin(t * 8) > 0 ? 1.8 : .15) : .05) : (st.hunting ? .6 : .08);   // wall LEDs: green = all normal, amber = caution lamp lit, red = warning lamp lit, cyan = hunt running
    for (const o of life.glow) { const s = Math.sin(t * o.sp * (o.strobe ? 3 : 1) + (o.ph || 0)); o.m.emissiveIntensity = o.strobe ? (s > .85 ? o.hi : o.lo) : o.lo + (o.hi - o.lo) * (.5 + .5 * s); }
    ringM.emissiveColor = B.Color3.FromHexString('#3ddbd0'); ringM.emissiveIntensity = .12 + .1 * Math.sin(t * 1.4);
    for (const c of life.crew) { if (c.y0 === undefined) { c.y0 = c.h.position.y; c.r0 = c.h.rotation.y; } c.h.position.y = c.y0 + .008 * Math.sin(t * 1.7 + c.ph); c.h.rotation.y = c.r0 + .05 * Math.sin(t * .35 + c.ph); } }
  // ---- action stations lighting (Dave, 2026-12-02): the room dims and goes red; standing down brings the working light back. Eased over about a second.
  { const fill = sc.getLightByName('scopeFill'), base = { hd: hl.diffuse.clone(), hg: hl.groundColor.clone(), hi: hl.intensity, dd: dl.diffuse.clone(), di: dl.intensity, lamp: lampM.emissiveColor.clone(), fd: fill ? fill.diffuse.clone() : null, fi: fill ? fill.intensity : 0 };
    const red = { hd: new B.Color3(1, .42, .36), hg: new B.Color3(.12, .03, .03), hi: .5, dd: new B.Color3(1, .35, .3), di: .28, lamp: B.Color3.FromHexString('#ff2a1a'), fd: new B.Color3(1, .25, .2), fi: .35 };
    const L = window.SHIP_LIGHTS = { k: 0, to: 0, set(name) { this.to = name === 'battle' ? 1 : 0; } };
    sc.onBeforeRenderObservable.add(() => { if (Math.abs(L.k - L.to) < .001) return; L.k += (L.to - L.k) * Math.min(1, eng.getDeltaTime() / 1000 * 3); if (Math.abs(L.k - L.to) < .002) L.k = L.to; const k = L.k, C3 = B.Color3.Lerp;
      hl.diffuse = C3(base.hd, red.hd, k); hl.groundColor = C3(base.hg, red.hg, k); hl.intensity = base.hi + (red.hi - base.hi) * k; dl.diffuse = C3(base.dd, red.dd, k); dl.intensity = base.di + (red.di - base.di) * k; lampM.emissiveColor = C3(base.lamp, red.lamp, k); if (fill) { fill.diffuse = C3(base.fd, red.fd, k); fill.intensity = base.fi + (red.fi - base.fi) * k; } }); }
  // ---- sharpness and performance (Dave, 2026-12-02). Render at the screen's real pixel density (Windows at 125-150% scaling and phones were
  // being drawn at a fraction of their pixels and stretched: the main cause of the soft look), capped at 2x. Quality: ?q=high|medium|low, default
  // auto, which starts at full resolution and steps the render resolution down (then drops the ink outlines) only if the frame rate sags.
  // P (or ?perf=1) shows frame rate, draw calls and the current render resolution.
  const PERF = window.SHIP_PERF = { q: QUAL, res: QUAL === 'medium' ? .8 : QUAL === 'low' ? .6 : 1, fps: 60, ms: 0, draws: 0, el: null, on: QP.get('perf') === '1', lowSince: 0, highSince: 0 };
  const applyRes = () => { const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1)); eng.setHardwareScalingLevel(1 / (dpr * PERF.res)); };
  applyRes(); addEventListener('resize', applyRes); if (QUAL === 'low' && window.TOON) TOON.ink = false;
  sc.onNewTextureAddedObservable.add(t => { if (!(t instanceof B.DynamicTexture)) t.anisotropicFilteringLevel = QUAL === 'low' ? 4 : 8; });
  sc.textures.forEach(t => { if (!(t instanceof B.DynamicTexture)) t.anisotropicFilteringLevel = 8; });
  const SI = new B.SceneInstrumentation(sc); SI.captureFrameTime = true;
  PERF.el = document.createElement('div'); PERF.el.style.cssText = 'position:fixed;left:12px;bottom:44px;padding:4px 8px;background:rgba(6,18,26,.85);border:1px solid #2a4452;border-radius:4px;color:#bfe6dc;font:12px monospace;z-index:6;pointer-events:none;white-space:pre;display:none'; document.body.appendChild(PERF.el);
  addEventListener('keydown', e => { if (e.code === 'KeyP' && !e.ctrlKey && !e.metaKey && !st.zoom) { PERF.on = !PERF.on; PERF.el.style.display = PERF.on ? 'block' : 'none'; } });
  const dropInk = () => { if (!window.TOON || !TOON.ink) return; TOON.ink = false; sc.meshes.forEach(m => { m.renderOutline = false; }); TOON.outlined && TOON.outlined.clear(); };
  setInterval(() => { PERF.fps = eng.getFps(); PERF.draws = SI.drawCallsCounter.current; PERF.ms = SI.frameTimeCounter.lastSecAverage;
    if (PERF.q === 'auto' && document.visibilityState === 'visible' && !navigator.webdriver) { const now = performance.now();
      if (PERF.fps < 42) { PERF.highSince = 0; PERF.lowSince = PERF.lowSince || now; if (now - PERF.lowSince > 3000) { if (PERF.res > .56) { PERF.res = Math.max(.55, PERF.res - .15); applyRes(); } else dropInk(); PERF.lowSince = now; } }
      else if (PERF.fps > 57 && PERF.res < 1) { PERF.lowSince = 0; PERF.highSince = PERF.highSince || now; if (now - PERF.highSince > 10000) { PERF.res = Math.min(1, PERF.res + .15); applyRes(); PERF.highSince = now; } }
      else { PERF.lowSince = 0; PERF.highSince = 0; } }
    if (PERF.on) { PERF.el.style.display = 'block'; PERF.el.textContent = PERF.fps.toFixed(0) + ' fps  ' + PERF.ms.toFixed(1) + ' ms\n' + PERF.draws + ' draws  ' + sc.getActiveMeshes().length + ' meshes\n' + eng.getRenderWidth() + 'x' + eng.getRenderHeight() + '  quality ' + PERF.q + (PERF.res < 1 ? ' ' + Math.round(PERF.res * 100) + '%' : '') + (window.TOON && !TOON.ink ? '  no ink' : ''); } }, 500);
  setTimeout(() => {   // static geometry never moves: skip its world-matrix work every frame (skinned crew and anything that animates are left alone)
    const STATIC = /^(wall\d*|rib|floor:.*|ceil|ceillamp|trim|ring|pipe|dais|daisedge|door|handhold|hatchbar|belt|strip|led|node0|blob|wallsh|dome|cornice|plinth|hatchrim|cickit\d*|chartscr|p?scr:.*)$/;
    let n = 0; sc.meshes.forEach(m => { if (!m.skeleton && STATIC.test(m.name) && !m.isWorldMatrixFrozen) { m.computeWorldMatrix(true); m.freezeWorldMatrix(); n++; } }); PERF.frozen = n; }, 15000);
  eng.runRenderLoop(() => sc.render()); addEventListener('resize', () => eng.resize());
  // toon look: inked outlines on the props of the room the player is in (capped; none in the ship overview), refreshed a few times a second
  setInterval(() => { try { if (!window.TOON) return; if (st.mode !== 'room' || !roomG[st.room]) return window.TOON.refresh(sc, new B.Vector3(0, -9e5, 0), .001); const g = roomG[st.room], rr = g.metadata.room, p = g.getAbsolutePosition(); window.TOON.refresh(sc, new B.Vector3(p.x, p.y + 1.3, p.z), rr.r + 1.5); } catch (e) { } }, 900);
  if (INK) { Object.keys(roomG).forEach(k => { if (k !== 'A1') roomG[k].setEnabled(false); }); sc.transformNodes.filter(n => /^(ext|slot:engine_bell)/.test(n.name)).forEach(n => n.setEnabled(false)); sc.meshes.filter(m => /^(hull|nose|shaft)$/.test(m.name) || (m.parent && /^ext/.test(m.parent.name))).forEach(m => m.setEnabled(false)); }
  // ---- Babylon Inspector (I, or ?inspect=1): the scene graph, materials, lights and meshes of the running game, live. Loaded only when asked for (2 MB).
  function inspector() {
    const show = () => { try { if (window.SHIP_INSP) { SHIP_INSP.dispose && SHIP_INSP.dispose(); window.SHIP_INSP = null; return; } window.SHIP_INSP = INSPECTOR.ShowInspector(sc) || { dispose() { } }; } catch (e) { console.warn('inspector', e); tt('Inspector failed to open', 'w'); } };
    if (window.INSPECTOR) return show(); tt('Loading the Babylon Inspector...', 'g'); const load = (src, then) => { const s = document.createElement('script'); s.src = src; s.onload = then; s.onerror = () => tt('Inspector not available in this build', 'w'); document.head.appendChild(s); };
    load('babylonjs.materials.min.js', () => load('babylonjs.addons.min.js', () => load('babylon.inspector-v2.bundle.js', show))); }   // the Inspector expects the materials and addons libraries alongside it
  if (QP.get('inspect') === '1') setTimeout(inspector, 4000);
  // ---- look modes (Dave, 2026-12-02). Alt swaps HOLD TO LOOK (drag with a button held; the cursor stays free) and MOUSE LOOK (pointer lock: the mouse turns
  // your head, the dot in the middle is your cursor and a click acts on what is under it). At a screen, at a radial, in the exterior view or after Esc the
  // cursor comes back; the next click resumes mouse look.
  const LOOK = window.SHIP_LOOK = { mode: 'drag' };
  if (INK) {
    const dot = document.createElement('div'); dot.style.cssText = 'position:fixed;left:50%;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:#ffd890;box-shadow:0 0 0 2px #000a;z-index:7;pointer-events:none;display:none'; document.body.appendChild(dot);
    const locked = () => document.pointerLockElement === cv;
    LOOK.lock = () => { if (LOOK.mode !== 'mouse' || locked() || st.zoom || RADIAL.open || (window.SHIP_EXT && SHIP_EXT.on)) return; try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { } };
    LOOK.set = m => { LOOK.mode = m; if (m === 'mouse') { LOOK.lock(); tt('MOUSE LOOK · click to engage · Alt for hold-to-look', 'g'); } else { if (locked()) document.exitPointerLock(); tt('HOLD TO LOOK · Alt for mouse look', 'g'); } };
    document.addEventListener('pointerlockchange', () => { dot.style.display = locked() ? 'block' : 'none'; });
    addEventListener('keydown', e => { if (e.code !== 'AltLeft' && e.code !== 'AltRight') return; e.preventDefault(); if (!e.repeat) LOOK.set(LOOK.mode === 'mouse' ? 'drag' : 'mouse'); });
    addEventListener('keyup', e => { if (e.code === 'AltLeft' || e.code === 'AltRight') e.preventDefault(); });
    // clicks while locked act at the dot (the hidden cursor's position is stale); a click while unlocked in mouse mode just re-engages
    cv.addEventListener('pointerdown', e => { if (LOOK.mode !== 'mouse' || e.button !== 0) return; if (!locked()) { if (!st.zoom && !RADIAL.open && !(window.SHIP_EXT && SHIP_EXT.on)) { e.stopImmediatePropagation(); e.preventDefault(); LOOK.lock(); } return; }
      e.stopImmediatePropagation(); e.preventDefault(); const r = cv.getBoundingClientRect(), x = r.width / 2, y = r.height / 2;
      const ps = sc.pick(x, y, m => !!(m.metadata && m.metadata.screen) && m.isEnabled()); if (ps && ps.hit) { zoomTo(ps.pickedMesh); return; }
      const pf = sc.pick(x, y, m => !!(m.metadata && m.metadata.floor)); if (pf && pf.hit) { const id = pf.pickedMesh.metadata.floor; if (st.cam === 'cmd') standUp(); const g = roomG[id], rr = g.metadata.room, [cx, cz] = clampIn(rr, pf.pickedPoint.x - g.position.x, pf.pickedPoint.z - g.position.z); tween.length = 0; walkTo(cx, cz); } }, true);
  }
  // ---- inside and outside (Dave, 2026-12-02): two separate views, never both at once. 8 (or the EXTERIOR button) steps outside: the control room is switched
  // off, the hull is opaque and the orbit camera circles the ship; 8, Esc or the button puts you back exactly where you were. The main viewer can also show an
  // exterior camera trained on a contact (contact radial: ON MAIN VIEWER; right-click CALL > MAIN VIEWER): a small render of the outside only, on its own layer.
  const EXT = window.SHIP_EXT = { on: false, feed: null, back: null, meshes: [] };
  if (INK) {
    const XL = 0x10000000;   // the exterior layer: the first-person camera never draws it
    EXT.meshes = sc.meshes.filter(m => /^(hull|nose|planet|sun)$/.test(m.name) || m.isDescendantOf(extG));
    EXT.meshes.forEach(m => { m.layerMask = XL; m.isPickable = false; });
    hullM.alpha = 1; hullM.albedoColor = B.Color3.FromHexString('#2b3d44'); sponM.alpha = 1;   // the cutaway look belonged to the old ship view; from outside the hull is solid
    cam.layerMask = 0xFFFFFFFF;
    const SHIPC = new B.Vector3(0, yOf(70), 0), xbtn = document.getElementById('shipbtn');
    EXT.enter = function () { if (EXT.on) return; unzoom(); radClose(); if (document.pointerLockElement === cv) document.exitPointerLock();
      EXT.back = { cam: st.cam, seat: st.seat, pos: fp.position.clone(), rot: fp.rotation.clone(), who: who.position.clone() }; EXT.on = true;
      roomG.A1.setEnabled(false); EXT.meshes.forEach(m => m.setEnabled(true));
      fp.detachControl(); sc.activeCamera = cam; cam.attachControl(cv, true); st.cam = 'orbit'; st.mode = 'ship'; st.tgt.copyFrom(SHIPC); cam.target.copyFrom(SHIPC);
      cam.lowerRadiusLimit = 40; cam.upperRadiusLimit = 420; cam.radius = 185; cam.beta = 1.2; cam.alpha = .7; cam.targetScreenOffset.set(0, 0);
      xbtn.textContent = '8  Back inside'; tt('EXTERIOR VIEW · drag to orbit · 8 or Esc to go back inside', 'g'); hud(); };
    EXT.leave = function () { if (!EXT.on) return; EXT.on = false; if (!EXT.feed) EXT.meshes.forEach(m => m.setEnabled(false)); roomG.A1.setEnabled(true); st.mode = 'room'; const b = EXT.back;
      cam.detachControl(); sc.activeCamera = fp; fp.attachControl(cv, true); st.cam = b.cam; st.seat = b.seat; who.position.copyFrom(b.who); fp.position.copyFrom(b.pos); fp.rotation.copyFrom(b.rot);
      cam.lowerRadiusLimit = 3; cam.upperRadiusLimit = 220; xbtn.textContent = '8  Exterior'; hud(); if (LOOK.mode === 'mouse') LOOK.lock(); };
    // the exterior camera for the main viewer
    const extCam = new B.UniversalCamera('extcam', new B.Vector3(0, 300, 0), sc); extCam.fov = .75; extCam.minZ = 1; extCam.maxZ = 3000; extCam.layerMask = 0xFFFFFFFF; extCam.inputs.clear();
    const rtt = new B.RenderTargetTexture('extfeed', { width: 1024, height: 576 }, sc, true); rtt.activeCamera = extCam; rtt.refreshRate = 3; rtt.clearColor = new B.Color4(.004, .012, .04, 1);
    const mkTex = new B.DynamicTexture('scrextmk', { width: 512, height: 384 }, sc, true), mkM = new B.StandardMaterial('scrextmkM', sc); mkTex.hasAlpha = true; mkM.diffuseTexture = mkTex; mkM.emissiveTexture = mkTex; mkM.useAlphaFromDiffuseTexture = true; mkM.disableLighting = true; mkM.backFaceCulling = false;
    const mk = B.MeshBuilder.CreatePlane('extmark', { width: 150, height: 112 }, sc); mk.material = mkM; mk.billboardMode = B.Mesh.BILLBOARDMODE_ALL; mk.layerMask = XL; mk.isPickable = false; mk.setEnabled(false);
    rtt.renderList = EXT.meshes.concat([sky, mk]);
    const feedM = new B.StandardMaterial('scrfeedM', sc); feedM.emissiveTexture = rtt; feedM.diffuseColor = new B.Color3(0, 0, 0); feedM.specularColor = new B.Color3(0, 0, 0); feedM.disableLighting = true;
    let fpl = null;
    const viewer = () => sc.meshes.find(m => m.name === 'pscr:overview' && m.isEnabled());
    function drawMk(d) { const g = mkTex.getContext(), W = 512, H = 384, a = d.a, col = a.idStatus === 'hostile' ? '#ff5a4d' : a.idStatus === 'confirmed' ? '#ffb43c' : '#5fe0d2'; g.clearRect(0, 0, W, H);
      g.strokeStyle = col; g.lineWidth = 6; const cx = W / 2, cy = 120, r = 70, L = 28; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => { g.beginPath(); g.moveTo(cx + sx * r, cy + sy * (r - L)); g.lineTo(cx + sx * r, cy + sy * r); g.lineTo(cx + sx * (r - L), cy + sy * r); g.stroke(); });
      g.fillStyle = col; g.beginPath(); g.arc(cx, cy, 7, 0, 7); g.fill(); g.textAlign = 'center'; g.font = 'bold 44px monospace'; g.fillText('S' + (a.id + 1) + ' · ' + (a.idStatus === 'hostile' ? 'HOSTILE' : a.idStatus === 'confirmed' ? 'CONFIRMED' : 'UNIDENTIFIED'), cx, 262);
      g.fillStyle = '#d8efe9'; g.font = '38px monospace'; g.fillText(String(Math.round(d.brg)).padStart(3, '0') + '°  ·  ' + Math.round(d.rng) + 'k', cx, 318); mkTex.update(); }
    function target() { const S = HS.S, E = HS.E, id = EXT.feed && EXT.feed.id, a = id != null && S && S.an ? S.an.find(x => x.id === id) : null; if (!a || a.state === 'out') return null;
      const p = E.displayPos(S, a), me = S.player, brg = E.brgOf(me, p), rb = brg * Math.PI / 180 - (S.hdg || 0); return { a, brg, rng: Math.hypot(p.x - me.x, p.y - me.y), dir: new B.Vector3(Math.sin(rb), Math.cos(rb), 0) }; }
    EXT.show = function (id) { if (!HS.ok) return; const v = viewer(); if (!v) { tt('Main viewer not ready', 'w'); return; }
      if (id != null && !target.call(null, EXT.feed = { id })) { EXT.feed = null; tt('Select a contact first', 'w'); return; }
      EXT.feed = { id: id == null ? null : id }; if (!fpl) { fpl = v.clone('scr:extfeed', v.parent, true, false); fpl.metadata = null; fpl.material = feedM; fpl.isPickable = false; fpl.layerMask = 0x0FFFFFFF; fpl.scaling.y = -v.scaling.y; v.computeWorldMatrix(true); const c = v.getAbsolutePosition().clone(), n = B.Vector3.TransformNormal(new B.Vector3(0, 0, 1), v.getWorldMatrix()).normalize(); if (B.Vector3.Dot(n, roomG.A1.getAbsolutePosition().subtract(c)) < 0) n.scaleInPlace(-1); fpl.setAbsolutePosition(c.add(n.scale(.006))); }
      fpl.setEnabled(true); EXT.meshes.forEach(m => m.setEnabled(true)); if (sc.customRenderTargets.indexOf(rtt) < 0) sc.customRenderTargets.push(rtt); EXT.lt = 0;
      tt(id == null ? 'MAIN VIEWER: EXTERIOR, OWN SHIP' : 'MAIN VIEWER: EXTERIOR CAMERA ON S' + (id + 1), 'g'); };
    EXT.hide = function () { if (!EXT.feed) return; EXT.feed = null; if (fpl) fpl.setEnabled(false); mk.setEnabled(false); const i = sc.customRenderTargets.indexOf(rtt); if (i >= 0) sc.customRenderTargets.splice(i, 1); if (!EXT.on) EXT.meshes.forEach(m => m.setEnabled(false)); tt('MAIN VIEWER: SITUATION', 'g'); };
    EXT.items = () => [{ lab: 'SITUATION', fn: () => EXT.hide() }, { lab: 'EXT: SELECTED', fn: () => { const s = LS.ctx.sel; if (s == null) { tt('Select a contact first', 'w'); return; } EXT.show(s); } }, { lab: 'EXT: OWN SHIP', fn: () => EXT.show(null) }];
    EXT.cam = extCam; EXT.rtt = rtt;
    sc.onBeforeRenderObservable.add(() => { if (!EXT.feed) return; const t = performance.now() / 1000;
      if (EXT.feed.id != null) { const d = target(); if (!d) { EXT.hide(); tt('Contact lost: main viewer back to the situation picture', 'w'); return; }
        const up = new B.Vector3(0, 0, 1), side = B.Vector3.Cross(d.dir, up).normalize(); extCam.upVector = up; extCam.position = SHIPC.subtract(d.dir.scale(165)).add(up.scale(55)).add(side.scale(50)); extCam.setTarget(SHIPC.add(d.dir.scale(560)));   /* over the shoulder of our own hull */
        mk.position = SHIPC.add(d.dir.scale(560));   /* inside the sky dome, which is drawn 900 m out from whichever camera renders it */ mk.setEnabled(true); if (t - (EXT.lt || 0) > .5) { EXT.lt = t; drawMk(d); } }
      else { mk.setEnabled(false); const a = t * .06; extCam.upVector = new B.Vector3(0, 1, 0); extCam.position = SHIPC.add(new B.Vector3(Math.cos(a) * 235, 25, Math.sin(a) * 235)); extCam.setTarget(SHIPC); } });
  }
  place('A1', INK ? .7 : 0, INK ? -3.3 : 2.5); enter('A1'); cam.target = st.tgt.clone();
  if (INK) { setCam('walk'); fp.position.set(who.position.x, who.position.y + EYE, who.position.z); { const d = roomG.A1.getAbsolutePosition(); fp.setTarget(new B.Vector3(d.x - .5, d.y + 1.45, d.z + 5)); } const ti = fp.inputs.attached.touch; if (ti) { ti.singleFingerRotate = true; ti.touchAngularSensibility = 12000; } } else setCam('shoulder');
  window.SHIP_BJS.api = { zoomed: () => st.zoom ? st.zoom.mesh.name : null, radial: { open: radialOpen, close: radClose, tree: callTree, pick: radPick, state: RADIAL, stations: mkSTN }, posture: POSTURE, readiness: READY, bracing: BRC, shipTree, contactTree, toIntercom, stationDown, stationUp, airlock: LK && { L: LK, act: lkAct, dock: h => AIRLOCK.dock(LK, h), undock: () => AIRLOCK.undock(LK), arm: m => AIRLOCK.arm(LK, m), choose: i => AIRLOCK.choose(LK, i), status: () => AIRLOCK.status(LK), toLock: () => { goTo('B2'); } }, zoomTo, unzoom, scrTex, who, walkTo, cam, setCam, fp, st, goTo, enter, place, step, roomG, loadManifest: () => fetch('assets_manifest.json').then(r => r.json()).then(m => { manifest = m; return m; }) };
})();
