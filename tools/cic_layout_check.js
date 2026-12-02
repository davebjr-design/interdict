#!/usr/bin/env node
// Checks the control room's floor plan (web/ship3d_babylon/hunt/cic_layout.js) and draws it.
//   node tools/cic_layout_check.js [out.svg]
// Checks: solids do not overlap and stay clear of the wall fixtures; door approaches and the floor hatch stay clear; wall items do not
// overlap each other or the shaft casings and sit on plain bays; the captain can see the main viewer, the engineering panel and the
// annunciator from the chair; every station, door, the hatch, the chart table and the coffee can be walked to. Exit code 1 on a failure.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), src = fs.readFileSync(path.join(root, 'web/ship3d_babylon/hunt/cic_layout.js'), 'utf8');
const ctx = { window: {} }; vm.runInNewContext(src, ctx); const L = ctx.window.CIC_LAYOUT, RM = L.room;
const D = Math.PI / 180, out = process.argv[2] || path.join(root, 'docs/img/cic_floor_plan.svg');
const fails = [], warns = [], infos = [];
const fail = m => fails.push(m), warn = m => warns.push(m), info = m => infos.push(m);

// ---- geometry
const centre = it => {
  if (it.x != null) return [it.x, it.z];
  const Rc = it.kind === 'shaft' ? RM.R - it.d / 2 : it.Rc; return [Math.cos(it.a * D) * Rc, Math.sin(it.a * D) * Rc];
};
const frontAngle = it => {   // radians: the direction the item's front faces
  const [x, z] = centre(it);
  if (it.rot != null) return it.rot * D;
  if (it.face === 'in' || it.kind === 'shaft') return Math.atan2(-z, -x);
  if (it.face === 'out') return Math.atan2(z, x);
  if (it.face === 'chair') { const [cx, cz] = [L.eye.chair[0], L.eye.chair[2]]; return Math.atan2(cz - z, cx - x); }
  return 0;
};
const poly = it => {
  const [x, z] = centre(it);
  if (it.r != null) { const P = []; for (let i = 0; i < 20; i++) { const t = i / 20 * 2 * Math.PI; P.push([x + Math.cos(t) * it.r, z + Math.sin(t) * it.r]); } return P; }
  const f = frontAngle(it), fx = Math.cos(f), fz = Math.sin(f), sx = -fz, sz = fx, hw = it.w / 2, hd = it.d / 2;
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [x + sx * u + fx * v, z + sz * u + fz * v]);
};
const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segDist = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz; let t = L2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz); };
const segX = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
const polyGap = (A, B) => {   // 0 if they touch or overlap
  for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) if (segX(A[i], A[(i + 1) % A.length], B[j], B[(j + 1) % B.length])) return 0;
  if (inPoly(A, B[0][0], B[0][1]) || inPoly(B, A[0][0], A[0][1])) return 0;
  let m = 1e9; for (const p of A) for (let j = 0; j < B.length; j++) m = Math.min(m, segDist(p, B[j], B[(j + 1) % B.length]));
  for (const p of B) for (let j = 0; j < A.length; j++) m = Math.min(m, segDist(p, A[j], A[(j + 1) % A.length])); return m;
};
const zonePoly = z => { if (z.r != null) return poly(z); const a = z.a * D, c = Math.cos(a), s = Math.sin(a), px = -s, pz = c, hw = z.w / 2;
  return [[z.R0, -hw], [z.R1, -hw], [z.R1, hw], [z.R0, hw]].map(([R, u]) => [c * R + px * u, s * R + pz * u]); };
const SOLID = new Set(['console', 'seat', 'chair', 'prop', 'table', 'shaft']);
const F = L.floor.map(it => Object.assign({}, it, { P: poly(it), C: centre(it) })), byId = Object.fromEntries(F.map(f => [f.id, f]));
const solids = F.filter(f => SOLID.has(f.kind));

// ---- 1. solids: no overlaps, clear of each other by a walkable margin unless they belong together
const together = (a, b) => (a.of === b.id || b.of === a.id) || [a.id, b.id].sort().join() === 'couch,dais';
for (let i = 0; i < solids.length; i++) for (let j = i + 1; j < solids.length; j++) {
  const a = solids[i], b = solids[j], g = polyGap(a.P, b.P);
  if (together(a, b)) { if (g === 0 && a.kind !== 'chair' && b.kind !== 'chair') warn(`${a.id} touches its ${b.id} (knees under the desk is fine)`); continue; }
  if (g === 0) fail(`OVERLAP ${a.id} / ${b.id}`); else if (g < .3) fail(`${a.id} and ${b.id} only ${g.toFixed(2)} m apart (need 0.30)`);
}
// ---- 2. solids stay inside the fixture face (the wall's own kit sits between 5.30 m and the wall)
for (const s of solids) { if (s.kind === 'shaft') continue; const m = Math.max(...s.P.map(([x, z]) => Math.hypot(x, z))); if (m > RM.fixtureFace + 1e-6) fail(`${s.id} reaches ${m.toFixed(2)} m from the centre: into the wall kit (max ${RM.fixtureFace})`); }
// ---- 3. reserved zones clear
for (const z of L.zones) { const ZP = zonePoly(z); for (const s of solids) if (s.kind !== 'shaft' && polyGap(ZP, s.P) === 0) fail(`${s.id} intrudes on ${z.id}`); }
// ---- 4. wall items: no overlaps, not over a shaft, only over plain or vent bays; fixture bays have a clear strip in front
const span = (a, w, R) => { const h = (w / 2) / R / D; return [a - h, a + h]; };
const ovl = (p, q) => { const n = x => ((x % 360) + 360) % 360, A = [n(p[0]), n(p[1])], B = [n(q[0]), n(q[1])]; const sh = (x, y) => [x[0], x[1] < x[0] ? x[1] + 360 : x[1]]; const a = sh(A), b = sh(B); return [0, 360, -360].some(o => a[0] < b[1] + o && b[0] + o < a[1]); };
const W = L.wall.map(w => Object.assign({}, w, { S: span(w.a, w.w, RM.R) }));
for (let i = 0; i < W.length; i++) for (let j = i + 1; j < W.length; j++) if (ovl(W[i].S, W[j].S) && W[i].y0 < W[j].y1 && W[j].y0 < W[i].y1) fail(`wall items overlap: ${W[i].id} / ${W[j].id}`);
const bayW = 360 / RM.bays, bayOf = a => Math.round((((a % 360) + 360) % 360) / bayW) % RM.bays;
for (const w of W) {
  for (const s of F.filter(f => f.kind === 'shaft')) if (ovl(w.S, span(s.a, s.w + .3, RM.R))) fail(`${w.id} is over the ${s.id} casing (or within 15 cm of it)`);
  for (let a = w.S[0]; a <= w.S[1]; a += 1) { const t = L.bays[bayOf(a)]; if (t !== 'plain' && t !== 'vent') { fail(`${w.id} hangs over bay ${bayOf(a)} (${t}); wall-mounted items need plain or vent bays`); break; } }
}
L.bays.forEach((t, k) => { if (!/services|locker|breaker|doorside/.test(t)) return; const a = k * bayW * D, c = Math.cos(a), s = Math.sin(a), px = -s, pz = c, ZP = [[4.7, -.45], [5.3, -.45], [5.3, .45], [4.7, .45]].map(([R, u]) => [c * R + px * u, s * R + pz * u]);
  for (const so of solids) if (polyGap(ZP, so.P) === 0) fail(`${so.id} blocks the ${t} fixture in bay ${k}`); });
const shaftBays = L.bays.map((t, k) => t === 'shaft' ? k * bayW : null).filter(v => v != null), shaftA = F.filter(f => f.kind === 'shaft').map(f => f.a);
if (shaftBays.join() !== shaftA.join()) fail(`shaft bays ${shaftBays} do not match the shaft casings ${shaftA}`);

// ---- 5. sightlines from the command chair (seated eye), sampled on each target's face
const E = L.eye.chair, blockers = solids.filter(s => s.id !== 'couch');
const blocked = (tx, ty, tz) => { const dx = tx - E[0], dy = ty - E[1], dz = tz - E[2], n = Math.ceil(Math.hypot(dx, dz) / .03);
  for (let i = 1; i < n; i++) { const t = i / n, x = E[0] + dx * t, y = E[1] + dy * t, z = E[2] + dz * t; for (const b of blockers) if (y < b.h && inPoly(b.P, x, z)) return b.id; } return null; };
const vis = {};
for (const w of W) { const R = RM.fixtureFace - w.depth, hits = {}; let ok = 0, n = 0;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) { const a = (w.S[0] + (w.S[1] - w.S[0]) * (.06 + .88 * i / 8)) * D, y = w.y0 + (w.y1 - w.y0) * (.08 + .84 * j / 4); const b = blocked(Math.cos(a) * R, y, Math.sin(a) * R); n++; if (!b) ok++; else hits[b] = (hits[b] || 0) + 1; }
  vis[w.id] = { frac: ok / n, hits }; }
for (const c of F.filter(f => f.kind === 'console' || f.kind === 'table')) { const f = frontAngle(c), [x, z] = c.C, sx = x + Math.cos(f) * (c.d / 2 - .25), sz = z + Math.sin(f) * (c.d / 2 - .25), self = blockers.filter(b => b.id === c.id);
  const others = blockers.filter(b => b.id !== c.id && b.of !== c.id); let ok = 0, n = 0; const hits = {};
  for (let i = -3; i <= 3; i++) for (let j = 0; j < 3; j++) { const px = sx - Math.sin(f) * i * c.w * .12, pz = sz + Math.cos(f) * i * c.w * .12, py = (c.kind === 'table' ? c.h + .02 : 1.05 + j * .12);
    const dx = px - E[0], dy = py - E[1], dz = pz - E[2], N = Math.ceil(Math.hypot(dx, dz) / .03); let hit = null; for (let k = 1; k < N - 3 && !hit; k++) { const t = k / N, X = E[0] + dx * t, Y = E[1] + dy * t, Z = E[2] + dz * t; for (const b of others) if (Y < b.h && inPoly(b.P, X, Z)) { hit = b.id; break; } } n++; if (!hit) ok++; else hits[hit] = (hits[hit] || 0) + 1; }
  vis[c.id] = { frac: ok / n, hits, info: true }; }
for (const t of L.targets) { const v = vis[t.id]; if (!v) { fail('no sightline target ' + t.id); continue; } if (v.frac < t.must) fail(`from the chair only ${(v.frac * 100).toFixed(0)}% of ${t.id} is visible (need ${(t.must * 100).toFixed(0)}%); blocked by ${Object.keys(v.hits).join(', ')}`); }
for (const [k, v] of Object.entries(vis)) if (v.info) info(`chair can see ${(v.frac * 100).toFixed(0)}% of the ${k} screens${Object.keys(v.hits).length ? ' (behind ' + Object.keys(v.hits).join(', ') + ')' : ''}`);

// ---- 6. walking: from the foot of the dais to everything the captain walks to (0.1 m grid, 0.28 m body radius)
const G = .1, PR = .28, N = Math.ceil(RM.R * 2 / G), off = RM.R, free = new Uint8Array(N * N);
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = -off + (i + .5) * G, z = -off + (j + .5) * G; if (Math.hypot(x, z) > RM.fixtureFace - PR) continue; let ok = true;
  for (const s of solids) { if (inPoly(s.P, x, z)) { ok = false; break; } for (let k = 0; k < s.P.length; k++) if (segDist([x, z], s.P[k], s.P[(k + 1) % s.P.length]) < PR) { ok = false; break; } if (!ok) break; } free[i * N + j] = ok ? 1 : 0; }
const cell = (x, z) => [Math.floor((x + off) / G), Math.floor((z + off) / G)];
const astar = (s, t) => { const [si, sj] = cell(...s), [ti, tj] = cell(...t); if (!free[si * N + sj] || !free[ti * N + tj]) return null; const g = new Float32Array(N * N).fill(1e9), prev = new Int32Array(N * N).fill(-1), open = [[0, si, sj]]; g[si * N + sj] = 0;
  while (open.length) { let bi = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k; const [, i, j] = open.splice(bi, 1)[0]; if (i === ti && j === tj) break;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= N || b >= N || !free[a * N + b]) continue; if (di && dj && (!free[(i + di) * N + j] || !free[i * N + j + dj])) continue; const ng = g[i * N + j] + Math.hypot(di, dj) * G; if (ng < g[a * N + b]) { g[a * N + b] = ng; prev[a * N + b] = i * N + j; open.push([ng + Math.hypot(a - ti, b - tj) * G, a, b]); } } }
  if (g[ti * N + tj] >= 1e9) return null; const pts = []; let c = ti * N + tj; while (c >= 0) { pts.push([-off + (Math.floor(c / N) + .5) * G, -off + (c % N + .5) * G]); c = prev[c]; } return { len: g[ti * N + tj], pts: pts.reverse() }; };
const start = [0, 1.05], goals = [];
const polar = (a, R) => [Math.cos(a * D) * R, Math.sin(a * D) * R];
for (const f of F) {
  if (f.kind === 'shaft') goals.push([f.id + ' door', polar(f.a, 4.3)]);
  if (f.kind === 'seat') goals.push([f.id + ' (behind)', polar(f.a, f.Rc - .75)]);
  if (f.kind === 'table' || f.id === 'coffee') { const a = frontAngle(f); goals.push([f.id + ' (front)', [f.C[0] + Math.cos(a) * (f.d / 2 + .45), f.C[1] + Math.sin(a) * (f.d / 2 + .45)]]); }
  if (f.kind === 'hatch') goals.push([f.id, f.C]);
}
for (const w of W) if (w.id !== 'main_viewer') goals.push([w.id + ' (front)', polar(w.a, 4.5)]);
const paths = [];
for (const [name, p] of goals) { const r = astar(start, p); if (!r) fail(`cannot walk to ${name}`); else { paths.push(r.pts); info(`walk to ${name}: ${r.len.toFixed(1)} m`); } }

// ---- report
console.log(`CIC layout: ${F.length} floor items, ${W.length} wall items, ${L.bays.length} bays`);
for (const m of infos) console.log('  info  ' + m); for (const m of warns) console.log('  warn  ' + m); for (const m of fails) console.log('  FAIL  ' + m);
console.log(fails.length ? `FAILED (${fails.length})` : 'LAYOUT OK');

// ---- drawing: plan (front at the top, the captain's left on the left) and the wall unrolled
const S = 68, CX = 520, CY = 485, PX = x => CX - x * S, PY = z => CY - z * S, pts = P => P.map(([x, z]) => PX(x).toFixed(1) + ',' + PY(z).toFixed(1)).join(' ');
const col = { console: '#2f6b5f', seat: '#7a6a4a', chair: '#b08a3a', prop: '#4f5f70', table: '#3d7fa0', shaft: '#1a2a30', step: '#3a3424', hatch: '#c9a24a' };
const nm = { tactical: 'TACTICAL · Dace', nav: 'NAV / HELM · Abara', science: 'SCIENCE BANK · Quill', chart_table: 'CHART TABLE (new)', coffee: 'THRACE CAFÉ', couch: 'CHAIR', pell_pedestal: "Pell's pedestal", floor_hatch: "captain's hatch", shaft_L: 'SHAFT DOOR', shaft_R: 'SHAFT DOOR', seat_tactical: '', seat_nav: '', seat_science: '', dais: '' };
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1040" height="1405" viewBox="0 0 1040 1405" font-family="Helvetica,Arial,sans-serif"><rect width="1040" height="1405" fill="#f6f3ea"/>`;
svg += `<text x="520" y="34" text-anchor="middle" font-size="22" font-weight="700" fill="#1d2d35">Control room (A1): floor plan</text><text x="520" y="56" text-anchor="middle" font-size="13" fill="#4a5a62">11.2 m across · ceiling 3.0 m at the wall rising to a 5.0 m dome · seen from above, main viewer at the top</text>`;
svg += `<circle cx="${CX}" cy="${CY}" r="${RM.R * S}" fill="#e4ece6" stroke="#1d2d35" stroke-width="6"/><circle cx="${CX}" cy="${CY}" r="${RM.fixtureFace * S}" fill="none" stroke="#8aa29a" stroke-width="1.2" stroke-dasharray="5 4"/>`;
for (let k = 0; k < RM.bays; k++) { const a0 = (k - .5) * bayW * D, [x, z] = [Math.cos(a0), Math.sin(a0)]; svg += `<line x1="${PX(x * RM.fixtureFace)}" y1="${PY(z * RM.fixtureFace)}" x2="${PX(x * RM.R)}" y2="${PY(z * RM.R)}" stroke="#1d2d35" stroke-width="1.5"/>`;
  const t = L.bays[k], ac = k * bayW * D, lx = PX(Math.cos(ac) * (RM.R + .32)), ly = PY(Math.sin(ac) * (RM.R + .32)), fill = { shaft: '#c04a2a', plain: '#8aa29a', vent: '#6f8f86', services: '#2f6b5f', locker: '#2f6b5f', breaker: '#2f6b5f', doorside: '#2f6b5f' }[t];
  svg += `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" font-size="10.5" fill="${fill}" font-weight="${/plain|vent/.test(t) ? 400 : 700}">${t}</text>`; }
for (const z of L.zones) svg += `<polygon points="${pts(zonePoly(z))}" fill="#c04a2a" fill-opacity=".10" stroke="#c04a2a" stroke-dasharray="4 3" stroke-width="1"/>`;
for (const p of paths) svg += `<polyline points="${pts(p)}" fill="none" stroke="#3d7fa0" stroke-opacity=".35" stroke-width="1.4" stroke-dasharray="2 3"/>`;
for (const w of W) { const R = RM.fixtureFace - w.depth, [a0, a1] = w.S; for (let i = 0; i <= 6; i++) { const a = (a0 + (a1 - a0) * i / 6) * D; svg += `<line x1="${PX(E[0])}" y1="${PY(E[2])}" x2="${PX(Math.cos(a) * R)}" y2="${PY(Math.sin(a) * R)}" stroke="#d9a520" stroke-opacity=".28" stroke-width="1"/>`; } }
for (const f of F.filter(f => f.kind === 'step')) svg += `<polygon points="${pts(f.P)}" fill="${col.step}" fill-opacity=".18" stroke="${col.step}" stroke-width="1.5"/>`;
for (const f of F.filter(f => f.kind !== 'step')) { svg += `<polygon points="${pts(f.P)}" fill="${col[f.kind]}" fill-opacity="${f.kind === 'hatch' ? .35 : .85}" stroke="#101010" stroke-width="1.6"/>`;
  if (f.kind === 'hatch') svg += `<circle cx="${PX(f.C[0])}" cy="${PY(f.C[1])}" r="${f.r * S * .55}" fill="none" stroke="#101010" stroke-width="1.2"/>`;
  if (f.kind === 'shaft') { const a = f.a * D; svg += `<line x1="${PX(Math.cos(a) * (RM.R - f.d) + Math.sin(a) * .6)}" y1="${PY(Math.sin(a) * (RM.R - f.d) - Math.cos(a) * .6)}" x2="${PX(Math.cos(a) * (RM.R - f.d) - Math.sin(a) * .6)}" y2="${PY(Math.sin(a) * (RM.R - f.d) + Math.cos(a) * .6)}" stroke="#e8c23a" stroke-width="5"/>`; }
  const lab = nm[f.id] != null ? nm[f.id] : f.id; if (lab) { const [x, z] = f.C, dy = f.kind === 'shaft' ? 0 : 0, lx = f.kind === 'shaft' ? x * .72 : f.kind === 'hatch' ? x : x, lz = f.kind === 'shaft' ? z : f.kind === 'hatch' ? z + .62 : z; svg += `<text x="${PX(lx)}" y="${PY(lz) + 4 + dy}" text-anchor="middle" font-size="12" font-weight="700" fill="${/console|table|shaft|chair/.test(f.kind) && f.kind !== 'hatch' ? '#ffffff' : '#101010'}" ${f.kind === 'console' || f.kind === 'table' ? 'stroke="#101010" stroke-width="2.6" paint-order="stroke"' : ''}>${lab}</text>`; } }
for (const w of W) { const R0 = RM.fixtureFace - w.depth, a0 = w.S[0] * D, a1 = w.S[1] * D; const P = []; for (let i = 0; i <= 8; i++) { const a = a0 + (a1 - a0) * i / 8; P.push([Math.cos(a) * R0, Math.sin(a) * R0]); } for (let i = 8; i >= 0; i--) { const a = a0 + (a1 - a0) * i / 8; P.push([Math.cos(a) * RM.fixtureFace, Math.sin(a) * RM.fixtureFace]); }
  svg += `<polygon points="${pts(P)}" fill="#d9a520" stroke="#101010" stroke-width="1.5"/>`; const am = w.a * D, lx = PX(Math.cos(am) * (R0 - .45)), ly = PY(Math.sin(am) * (R0 - .45)); svg += `<text x="${lx}" y="${ly + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#7a5a10">${{ eng_panel: 'ENGINEERING PANEL', annunciator: 'ANNUN.', main_viewer: 'MAIN VIEWER' }[w.id] || w.id}</text>`; }
svg += `<circle cx="${PX(E[0])}" cy="${PY(E[2])}" r="5" fill="#d9a520" stroke="#101010"/>`;
svg += `<g font-size="12" fill="#1d2d35"><text x="34" y="92">Legend</text><rect x="34" y="102" width="14" height="10" fill="#d9a520" stroke="#101010"/><text x="54" y="111">on the wall: main viewer, engineering panel, annunciator</text>
<line x1="34" y1="128" x2="48" y2="128" stroke="#d9a520" stroke-opacity=".6"/><text x="54" y="132">captain's sightlines from the chair</text>
<line x1="34" y1="148" x2="48" y2="148" stroke="#3d7fa0" stroke-dasharray="2 3"/><text x="54" y="152">walk routes from the chair</text>
<rect x="34" y="162" width="14" height="10" fill="#c04a2a" fill-opacity=".2" stroke="#c04a2a" stroke-dasharray="3 2"/><text x="54" y="171">kept clear: door approaches, hatch</text>
<line x1="34" y1="188" x2="48" y2="188" stroke="#8aa29a" stroke-dasharray="5 4"/><text x="54" y="192">face of the wall kit (0.3 m deep)</text></g>`;
svg += `<g transform="translate(880,92)" font-size="12" fill="#1d2d35"><line x1="0" y1="0" x2="${S}" y2="0" stroke="#1d2d35" stroke-width="3"/><text x="0" y="16">0</text><text x="${S - 8}" y="16">1 m</text></g>`;
// the wall unrolled in two rows at true scale, seen from inside: 0-180 deg (left shaft door, engineering, main viewer, nav, coffee) and 180-360 (right shaft door, aft services, science bank)
const UX0 = 50, UW = 940, US = UW / (Math.PI * RM.R), rows = [[-67.5, 112.5, 1060], [112.5, 292.5, 1330]];
svg += `<text x="520" y="925" text-anchor="middle" font-size="16" font-weight="700" fill="#1d2d35">The wall, unrolled, as seen from inside the room (true scale)</text>`;
for (const [A0, A1, UY] of rows) {
  const nz = a => { for (const o of [0, -360, 360]) if (a + o >= A0 - 12 && a + o <= A1 + 12) return a + o; return a; }, ux = a => UX0 + (nz(a) - A0) / (A1 - A0) * UW, uy = y => UY - y * US, inRow = a => { const b = nz(a); return b >= A0 && b <= A1; }, clipA = a => Math.max(A0, Math.min(A1, nz(a)));
  svg += `<rect x="${UX0}" y="${uy(3.0)}" width="${UW}" height="${3.0 * US}" fill="#e4ece6" stroke="#1d2d35"/>`;
  svg += `<rect x="${UX0}" y="${uy(RM.cornice[1])}" width="${UW}" height="${(RM.cornice[1] - RM.cornice[0]) * US}" fill="#1d2d35" fill-opacity=".6"/><rect x="${UX0}" y="${uy(RM.kick[1])}" width="${UW}" height="${RM.kick[1] * US}" fill="#1d2d35" fill-opacity=".6"/>`;
  svg += `<text x="${UX0 + UW + 4}" y="${uy(2.84)}" font-size="9.5" fill="#1d2d35">cornice</text><text x="${UX0 + UW + 4}" y="${uy(.03)}" font-size="9.5" fill="#1d2d35">kick</text><text x="${UX0 - 6}" y="${uy(3.0) + 4}" text-anchor="end" font-size="9.5" fill="#1d2d35">3.0 m</text>`;
  for (let k = -8; k <= RM.bays + 8; k++) { const ab = (k - .5) * bayW; if (ab < A0 || ab > A1) continue;  svg += `<line x1="${ux(ab)}" y1="${uy(RM.cornice[0])}" x2="${ux(ab)}" y2="${uy(RM.kick[1])}" stroke="#8aa29a"/>`; }
  for (let k = 0; k < RM.bays; k++) { const t = L.bays[k], aa = k * bayW; if (!inRow(aa)) continue; const cx = ux(aa), w = .9 * US;
    if (/services|locker|breaker|doorside/.test(t)) svg += `<rect x="${cx - w / 2}" y="${uy(RM.cornice[0])}" width="${w}" height="${(RM.cornice[0] - RM.kick[1]) * US}" fill="#2f6b5f" fill-opacity=".8" stroke="#101010"/><text x="${cx}" y="${uy(1.45)}" text-anchor="middle" font-size="11" fill="#fff" transform="rotate(-90 ${cx} ${uy(1.45)})">${t}</text>`;
    if (t === 'vent') svg += `<rect x="${cx - .45 * US}" y="${uy(2.45)}" width="${.9 * US}" height="${.5 * US}" fill="none" stroke="#6f8f86" stroke-dasharray="3 2"/><text x="${cx}" y="${uy(2.15)}" text-anchor="middle" font-size="9" fill="#6f8f86">vent</text>`; }
  for (const f of F.filter(f => f.kind === 'shaft')) { const fa = f.a; if (!inRow(fa)) continue; const [a0, a1] = span(fa, f.w, RM.R), x0 = ux(clipA(a0)), x1 = ux(clipA(a1));
    svg += `<rect x="${x0}" y="${uy(f.h)}" width="${x1 - x0}" height="${f.h * US}" fill="#1a2a30" stroke="#101010"/>`; const cx = ux(fa), vis2 = fa > A0 && fa < A1 ? 1 : 0;
    svg += `<clipPath id="c${f.id}${A0}"><rect x="${UX0}" y="0" width="${UW}" height="1500"/></clipPath><g clip-path="url(#c${f.id}${A0})"><circle cx="${cx}" cy="${uy(.95)}" r="${.6 * US}" fill="#3a4a52" stroke="#e8c23a" stroke-width="4"/></g>`;
    svg += `<text x="${Math.max(UX0 + 24, Math.min(UX0 + UW - 24, cx))}" y="${uy(2.1)}" text-anchor="middle" font-size="10" fill="#e8c23a">shaft door</text>`; }
  for (const f of F.filter(f => SOLID.has(f.kind) && f.kind !== 'shaft')) { if (Math.max(...f.P.map(([x, z]) => Math.hypot(x, z))) < 3.8) continue; const angs = f.P.map(([x, z]) => { let a = Math.atan2(z, x) / D; if (a < 0) a += 360; return a; }); const ang2 = angs.map(nz); let a0 = Math.min(...ang2), a1 = Math.max(...ang2); if (a1 - a0 > 90 || a1 > A1 + 1 || a0 < A0 - 1) continue;
    svg += `<rect x="${ux(a0)}" y="${uy(f.h)}" width="${ux(a1) - ux(a0)}" height="${f.h * US}" fill="${col[f.kind]}" fill-opacity=".35" stroke="#101010" stroke-dasharray="4 3"/>`; const lab = (nm[f.id] || '').split(' ·')[0]; if (lab) svg += `<text x="${(ux(a0) + ux(a1)) / 2}" y="${uy(.35)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#101010">${lab}</text>`; }
  for (const w of W) { if (!inRow(w.a)) continue; svg += `<rect x="${ux(w.S[0])}" y="${uy(w.y1)}" width="${ux(w.S[1]) - ux(w.S[0])}" height="${(w.y1 - w.y0) * US}" fill="#d9a520" stroke="#101010" stroke-width="1.5"/><text x="${ux(w.a)}" y="${uy((w.y0 + w.y1) / 2) + 4}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#101010">${{ eng_panel: 'ENGINEERING', annunciator: 'ANN', main_viewer: 'MAIN VIEWER' }[w.id]}</text>`; }
  for (let a = Math.ceil(A0 / 30) * 30; a <= A1; a += 30) svg += `<text x="${ux(a)}" y="${uy(-.28)}" text-anchor="middle" font-size="10.5" fill="#1d2d35">${({0:'0° left door',90:'90° front',180:'180° right door',270:'270° aft'})[(a+360)%360] || ((a+360)%360)+'°'}</text>`;
}
svg += `<text x="50" y="1372" font-size="11.5" fill="#4a5a62">Dashed boxes: floor units standing in front of the wall, drawn at their height. Nothing on the floor stands in front of a wall-mounted screen.</text>`;
svg += `<text x="50" y="1390" font-size="11.5" fill="#4a5a62">Checks (tools/cic_layout_check.js): ${fails.length ? fails.length + ' FAILED' : 'all pass'}: no overlaps, 0.3 m between units, door approaches and hatch clear, sightlines from the chair, every station, door and the hatch walkable.</text>`;
svg += '</svg>'; fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, svg); console.log('drawing: ' + path.relative(root, out));
process.exit(fails.length ? 1 : 0);
