#!/usr/bin/env node
// Checks the control room's floor plan (web/ship3d_babylon/hunt/cic_layout.js, rev 2: wall units) and draws it.
//   node tools/cic_layout_check.js [out.svg]
// Fails (exit 1) when: a bay belongs to no unit or to two; furniture overlaps a unit or other furniture, or stands closer than 0.3 m
// (a seat may sit up to its own console); a door approach or the hatch is obstructed; the captain cannot see the main viewer or the
// engineering unit from the chair; a station, door, the hatch, the chart table or the coffee cannot be walked to.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), src = fs.readFileSync(path.join(root, 'web/ship3d_babylon/hunt/cic_layout.js'), 'utf8');
const ctx = { window: {} }; vm.runInNewContext(src, ctx); const L = ctx.window.CIC_LAYOUT, RM = L.room, R = RM.R;
const D = Math.PI / 180, out = process.argv[2] || path.join(root, 'docs/img/cic_floor_plan.svg'), bayW = 360 / RM.bays;
const fails = [], infos = [], fail = m => fails.push(m), info = m => infos.push(m);

// ---- geometry helpers
const polar = (a, r) => [Math.cos(a * D) * r, Math.sin(a * D) * r];
const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segDist = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz; let t = L2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz); };
const segX = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
const polyGap = (A, B) => { for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) if (segX(A[i], A[(i + 1) % A.length], B[j], B[(j + 1) % B.length])) return 0;
  if (inPoly(A, B[0][0], B[0][1]) || inPoly(B, A[0][0], A[0][1])) return 0; let m = 1e9;
  for (const p of A) for (let j = 0; j < B.length; j++) m = Math.min(m, segDist(p, B[j], B[(j + 1) % B.length])); for (const p of B) for (let j = 0; j < A.length; j++) m = Math.min(m, segDist(p, A[j], A[(j + 1) % A.length])); return m; };
const sector = (a0, a1, r0, r1, n = 10) => { const P = []; for (let i = 0; i <= n; i++) P.push(polar(a0 + (a1 - a0) * i / n, r1)); for (let i = n; i >= 0; i--) P.push(polar(a0 + (a1 - a0) * i / n, r0)); return P; };

// ---- units
const U = L.units.map(u => { const a0 = (Math.min(...u.bays) - .5) * bayW, a1 = (Math.max(...u.bays) + .5) * bayW, inset = (RM.pilaster.w / 2) / R / D;
  return Object.assign({}, u, { a0, a1, a: (a0 + a1) / 2, P: sector(a0 + inset, a1 - inset, R - u.depth, R) }); });
const owner = new Array(RM.bays).fill(null);
for (const u of U) for (const b of u.bays) { if (owner[b]) fail(`bay ${b} belongs to both ${owner[b]} and ${u.id}`); owner[b] = u.id; }
owner.forEach((o, b) => { if (!o) fail(`bay ${b} belongs to no unit`); });
for (const u of U) { const s = [...u.bays].sort((p, q) => p - q); for (let i = 1; i < s.length; i++) if (s[i] !== s[i - 1] + 1) fail(`${u.id}: bays not contiguous`); }

// ---- floor furniture
const centre = it => it.x != null ? [it.x, it.z] : polar(it.a, it.Rc);
const frontAngle = it => { const [x, z] = centre(it); if (it.rot != null) return it.rot * D; if (it.face === 'in') return Math.atan2(-z, -x); if (it.face === 'out') return Math.atan2(z, x);
  if (it.face === 'chair') return Math.atan2(L.eye.chair[2] - z, L.eye.chair[0] - x); return 0; };
const poly = it => { const [x, z] = centre(it); if (it.r != null) { const P = []; for (let i = 0; i < 20; i++) { const t = i / 20 * 2 * Math.PI; P.push([x + Math.cos(t) * it.r, z + Math.sin(t) * it.r]); } return P; }
  const f = frontAngle(it), fx = Math.cos(f), fz = Math.sin(f), sx = -fz, sz = fx, hw = it.w / 2, hd = it.d / 2; return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [x + sx * u + fx * v, z + sz * u + fz * v]); };
const zonePoly = z => z.r != null ? poly(z) : (() => { const c = Math.cos(z.a * D), s = Math.sin(z.a * D), hw = z.w / 2; return [[z.R0, -hw], [z.R1, -hw], [z.R1, hw], [z.R0, hw]].map(([r, u]) => [c * r - s * u, s * r + c * u]); })();
const F = L.floor.map(it => Object.assign({}, it, { P: poly(it), C: centre(it) })), SOLID = new Set(['seat', 'chair', 'prop', 'table']), solids = F.filter(f => SOLID.has(f.kind));

// ---- 1. furniture against furniture and against the wall units
const together = (a, b) => a.of === b.id || b.of === a.id || [a.id, b.id].sort().join() === 'couch,dais';
for (let i = 0; i < solids.length; i++) for (let j = i + 1; j < solids.length; j++) { const a = solids[i], b = solids[j]; if (together(a, b)) continue; const g = polyGap(a.P, b.P); if (g === 0) fail(`OVERLAP ${a.id} / ${b.id}`); else if (g < .3) fail(`${a.id} and ${b.id} only ${g.toFixed(2)} m apart`); }
for (const s of solids) for (const u of U) { const g = polyGap(s.P, u.P); if (s.of === u.id) { if (g === 0) fail(`${s.id} runs into its console`); continue; } if (g === 0) fail(`OVERLAP ${s.id} / ${u.id}`); else if (g < .3) fail(`${s.id} only ${g.toFixed(2)} m from the ${u.id} unit`); }
for (const u of U.filter(u => u.type === 'shaft')) if (!u.lamp) fail(`${u.id}: no PRESS / VACUUM lamp`);
for (const f of F.filter(f => f.kind === 'hatch')) if (!f.lamp) fail(`${f.id}: no PRESS / VACUUM lamp`);
// ---- 2. reserved zones
for (const z of L.zones) { const ZP = zonePoly(z); for (const s of solids) if (polyGap(ZP, s.P) === 0) fail(`${s.id} intrudes on ${z.id}`); for (const u of U) if (u.type !== 'shaft' && polyGap(ZP, u.P) === 0) fail(`${u.id} intrudes on ${z.id}`); }

// ---- 3. sightlines from the command chair
const E = L.eye.chair, blk = [...solids.filter(s => s.id !== 'couch').map(s => ({ id: s.id, P: s.P, h: s.h })), ...U.filter(u => u.type === 'console' || u.type === 'coffee').map(u => ({ id: u.id, P: u.P, h: u.h }))];
const blockedBy = (tx, ty, tz, skip) => { const dx = tx - E[0], dy = ty - E[1], dz = tz - E[2], n = Math.ceil(Math.hypot(dx, dz) / .03); for (let i = 1; i < n - 1; i++) { const t = i / n, x = E[0] + dx * t, y = E[1] + dy * t, z = E[2] + dz * t; for (const b of blk) if (b.id !== skip && y < b.h && inPoly(b.P, x, z)) return b.id; } return null; };
const vis = {};
for (const u of U.filter(u => Array.isArray(u.h))) { let ok = 0, n = 0; const hits = {}, rr = R - u.depth;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) { const a = u.a0 + (u.a1 - u.a0) * (.1 + .8 * i / 8), y = u.h[0] + (u.h[1] - u.h[0]) * (.1 + .8 * j / 4), [x, z] = polar(a, rr); const b = blockedBy(x, y, z, u.id); n++; if (!b) ok++; else hits[b] = (hits[b] || 0) + 1; } vis[u.id] = { frac: ok / n, hits }; }
for (const u of U.filter(u => u.type === 'console')) { let ok = 0, n = 0; const hits = {}, rr = R - u.depth + .2; for (let i = 0; i <= 6; i++) for (let j = 0; j < 3; j++) { const [x, z] = polar(u.a0 + (u.a1 - u.a0) * (.15 + .7 * i / 6), rr), b = blockedBy(x, 1.05 + j * .12, z, u.id); n++; if (!b) ok++; else hits[b] = (hits[b] || 0) + 1; }
  info(`chair sees ${(ok / n * 100).toFixed(0)}% of the ${u.id} screens${Object.keys(hits).length ? ' (past ' + Object.keys(hits).join(', ') + ')' : ''}`); }
for (const t of L.targets) { const v = vis[t.id]; if (!v) { fail('no sightline target ' + t.id); continue; } info(`chair sees ${(v.frac * 100).toFixed(0)}% of the ${t.id}`); if (v.frac < t.must) fail(`from the chair only ${(v.frac * 100).toFixed(0)}% of ${t.id} is visible (need ${t.must * 100}%), blocked by ${Object.keys(v.hits).join(', ')}`); }

// ---- 4. walking (0.1 m grid, 0.28 m body radius) from the foot of the dais
const G = .1, PR = .28, N = Math.ceil(R * 2 / G), off = R, free = new Uint8Array(N * N), obst = [...solids.map(s => s.P), ...U.map(u => u.P)];
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = -off + (i + .5) * G, z = -off + (j + .5) * G; if (Math.hypot(x, z) > R - .12 - PR) continue; let ok = true;
  for (const P of obst) { if (inPoly(P, x, z)) { ok = false; break; } for (let k = 0; k < P.length && ok; k++) if (segDist([x, z], P[k], P[(k + 1) % P.length]) < PR) ok = false; if (!ok) break; } free[i * N + j] = ok ? 1 : 0; }
const cell = (x, z) => [Math.floor((x + off) / G), Math.floor((z + off) / G)];
const astar = (s, t) => { const [si, sj] = cell(...s), [ti, tj] = cell(...t); if (!free[si * N + sj] || !free[ti * N + tj]) return null; const g = new Float32Array(N * N).fill(1e9), prev = new Int32Array(N * N).fill(-1), open = [[0, si, sj]]; g[si * N + sj] = 0;
  while (open.length) { let bi = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k; const [, i, j] = open.splice(bi, 1)[0]; if (i === ti && j === tj) break;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= N || b >= N || !free[a * N + b]) continue; if (di && dj && (!free[(i + di) * N + j] || !free[i * N + j + dj])) continue; const ng = g[i * N + j] + Math.hypot(di, dj) * G; if (ng < g[a * N + b]) { g[a * N + b] = ng; prev[a * N + b] = i * N + j; open.push([ng + Math.hypot(a - ti, b - tj) * G, a, b]); } } }
  if (g[ti * N + tj] >= 1e9) return null; const pts = []; let c = ti * N + tj; while (c >= 0) { pts.push([-off + (Math.floor(c / N) + .5) * G, -off + (c % N + .5) * G]); c = prev[c]; } return { len: g[ti * N + tj], pts: pts.reverse() }; };
const goals = [];
for (const u of U) { if (u.type === 'shaft') goals.push([u.id + ' door', polar(u.a, R - 1.0)]); if (u.type === 'coffee' || u.type === 'engineering') goals.push([u.id + ' (front)', polar(u.a, R - u.depth - .6)]); }
for (const f of F) { if (f.kind === 'seat') goals.push([f.id + ' (behind)', polar(f.a, f.Rc - .75)]); if (f.kind === 'table') { const a = frontAngle(f); goals.push([f.id + ' (front)', [f.C[0] + Math.cos(a) * (f.d / 2 + .45), f.C[1] + Math.sin(a) * (f.d / 2 + .45)]]); } if (f.kind === 'hatch') goals.push([f.id, f.C]); }
const paths = []; for (const [nm, p] of goals) { const r = astar([0, 1.05], p); if (!r) fail(`cannot walk to ${nm}`); else { paths.push(r.pts); info(`walk to ${nm}: ${r.len.toFixed(1)} m`); } }

console.log(`CIC layout rev 2: ${U.length} wall units over ${RM.bays} bays, ${F.length} floor items`);
for (const m of infos) console.log('  info  ' + m); for (const m of fails) console.log('  FAIL  ' + m); console.log(fails.length ? `FAILED (${fails.length})` : 'LAYOUT OK');

// ---- drawing
const S = 62, CX = 520, CY = 500, PX = x => CX - x * S, PY = z => CY - z * S, pts = P => P.map(([x, z]) => PX(x).toFixed(1) + ',' + PY(z).toFixed(1)).join(' ');
const UC = { shaft: '#1a2a30', engineering: '#d9a520', console: '#2f6b5f', viewer: '#d9a520', vent: '#9fb3ab', plain: '#b9c7c1', coffee: '#7d6a8a', doorside: '#4f7f74', services: '#4f7f74', locker: '#4f7f74', breaker: '#4f7f74' };
const NM = { shaft_L: 'SHAFT DOOR', shaft_R: 'SHAFT DOOR', engineering: 'ENGINEERING', tactical: 'TACTICAL', main_viewer: 'MAIN VIEWER', nav: 'NAV / HELM', coffee: 'THRACE CAFÉ', science: 'SCIENCE BANK', chart_table: 'CHART TABLE', couch: 'CHAIR', pell_pedestal: 'Pell', floor_hatch: "captain's hatch?" };
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1040" height="1480" viewBox="0 0 1040 1480" font-family="Helvetica,Arial,sans-serif"><rect width="1040" height="1480" fill="#f6f3ea"/>`;
svg += `<text x="520" y="32" text-anchor="middle" font-size="22" font-weight="700" fill="#1d2d35">Control room (A1), rev 2: the wall as units</text><text x="520" y="54" text-anchor="middle" font-size="13" fill="#4a5a62">24 bays of 15° · every station is built into its wall unit · shaft doors open into bump-outs along the hull · seen from above, main viewer at the top</text>`;
// blisters outside the wall
const BL = L.blister; for (const u of U.filter(u => u.blister)) { const c = Math.cos(u.a * D), s = Math.sin(u.a * D), hw = BL.w / 2, Q = [[R - .1, -hw], [R + BL.out - .5, -hw], [R + BL.out, -hw + .5], [R + BL.out, hw - .5], [R + BL.out - .5, hw], [R - .1, hw]].map(([r, w]) => [c * r - s * w, s * r + c * w]);
  svg += `<polygon points="${pts(Q)}" fill="#c9d4cf" stroke="#1d2d35" stroke-width="3"/>`; const [tx, tz] = polar(u.a, R + BL.out / 2); svg += `<circle cx="${PX(tx)}" cy="${PY(tz)}" r="${BL.trunk / 2 * S}" fill="#e9eeeb" stroke="#1d2d35" stroke-width="1.5"/>`;
  for (let k = 0; k < 5; k++) svg += `<line x1="${PX(tx) - 18}" y1="${PY(tz) - 16 + k * 8}" x2="${PX(tx) + 18}" y2="${PY(tz) - 16 + k * 8}" stroke="#c9a24a" stroke-width="2"/>`;
  for (const w of [-.85, .85]) { const [px, pz] = [tx - s * w, tz + c * w]; svg += `<circle cx="${PX(px)}" cy="${PY(pz)}" r="5" fill="#8c3a26"/><circle cx="${PX(px) + 9}" cy="${PY(pz)}" r="4" fill="#9c7c2c"/>`; }
  const [lx, lz] = polar(u.a, R + BL.out + .45); svg += `<text x="${PX(lx)}" y="${PY(lz) + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#1d2d35">bump-out</text>`; }
svg += `<circle cx="${CX}" cy="${CY}" r="${R * S}" fill="#e4ece6" stroke="#1d2d35" stroke-width="6"/>`;
for (const z of L.zones) svg += `<polygon points="${pts(zonePoly(z))}" fill="#c04a2a" fill-opacity=".09" stroke="#c04a2a" stroke-dasharray="4 3"/>`;
for (const p of paths) svg += `<polyline points="${pts(p)}" fill="none" stroke="#3d7fa0" stroke-opacity=".3" stroke-width="1.3" stroke-dasharray="2 3"/>`;
for (const u of U.filter(u => Array.isArray(u.h))) for (let i = 0; i <= 6; i++) { const [x, z] = polar(u.a0 + (u.a1 - u.a0) * (.1 + .8 * i / 6), R - u.depth); svg += `<line x1="${PX(E[0])}" y1="${PY(E[2])}" x2="${PX(x)}" y2="${PY(z)}" stroke="#d9a520" stroke-opacity=".3"/>`; }
for (const u of U) { svg += `<polygon points="${pts(u.P)}" fill="${UC[u.type]}" fill-opacity="${u.type === 'console' ? .9 : .85}" stroke="#101010" stroke-width="1.4"/>`;
  for (const b of u.bays.slice(1)) { const a = (b - .5) * bayW; svg += `<line x1="${PX(polar(a, R - u.depth)[0])}" y1="${PY(polar(a, R - u.depth)[1])}" x2="${PX(polar(a, R)[0])}" y2="${PY(polar(a, R)[1])}" stroke="#101010" stroke-dasharray="2 2"/>`; }
  const big = NM[u.id]; const [lx, lz] = polar(u.a, big && u.type === 'console' ? R - u.depth / 2 : R + .38); if (big) svg += `<text x="${PX(lx)}" y="${PY(lz) + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="${u.type === 'console' ? '#fff' : '#1d2d35'}">${big}</text>`; else svg += `<text x="${PX(lx)}" y="${PY(lz) + 4}" text-anchor="middle" font-size="10.5" fill="#2f5f54">${u.type}</text>`; }
for (let k = 0; k < RM.bays; k++) { const a = (k - .5) * bayW, inner = U.find(u => u.bays.includes(k) && u.bays.includes((k + RM.bays - 1) % RM.bays)); if (inner) continue; const [x0, z0] = polar(a, R - .26), [x1, z1] = polar(a, R); svg += `<line x1="${PX(x0)}" y1="${PY(z0)}" x2="${PX(x1)}" y2="${PY(z1)}" stroke="#c9a24a" stroke-width="5"/>`; }
for (const f of F.filter(f => f.kind === 'step')) svg += `<polygon points="${pts(f.P)}" fill="#3a3424" fill-opacity=".16" stroke="#3a3424" stroke-width="1.4"/>`;
for (const f of F.filter(f => f.kind !== 'step')) { const c = { seat: '#7a6a4a', chair: '#b08a3a', prop: '#4f5f70', table: '#3d7fa0', hatch: '#c9a24a' }[f.kind]; svg += `<polygon points="${pts(f.P)}" fill="${c}" fill-opacity="${f.kind === 'hatch' ? .3 : .85}" stroke="#101010" stroke-width="1.4" ${f.pending ? 'stroke-dasharray="4 3"' : ''}/>`;
  const lab = NM[f.id]; if (lab) svg += `<text x="${PX(f.C[0])}" y="${PY(f.C[1] + (f.kind === 'hatch' ? .62 : 0)) + 4}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${f.kind === 'table' || f.kind === 'chair' ? '#fff' : '#101010'}" ${f.kind === 'table' ? 'stroke="#101010" stroke-width="2.4" paint-order="stroke"' : ''}>${lab}</text>`; }
for (const u of U.filter(u => u.lamp)) { const [x, z] = polar(u.a + 5.2, R - .22); svg += `<circle cx="${PX(x)}" cy="${PY(z)}" r="4" fill="#3fd38a" stroke="#101010"/>`; }
for (const f of F.filter(f => f.lamp)) svg += `<circle cx="${PX(f.C[0] + .62)}" cy="${PY(f.C[1])}" r="4" fill="#3fd38a" stroke="#101010"/>`;
svg += `<circle cx="${PX(E[0])}" cy="${PY(E[2])}" r="5" fill="#d9a520" stroke="#101010"/>`;
svg += `<g font-size="12" fill="#1d2d35"><rect x="30" y="80" width="14" height="10" fill="#2f6b5f" stroke="#101010"/><text x="50" y="89">console built into its unit (1 or 3 bays)</text>
<rect x="30" y="98" width="14" height="10" fill="#d9a520" stroke="#101010"/><text x="50" y="107">screen units: main viewer (3 bays), engineering (2)</text>
<rect x="30" y="116" width="14" height="10" fill="#4f7f74" stroke="#101010"/><text x="50" y="125">ship's kit units: services, locker, breaker, door side</text>
<line x1="30" y1="139" x2="44" y2="139" stroke="#c9a24a" stroke-width="5"/><text x="50" y="143">pilaster between units (shared trim)</text>
<line x1="30" y1="157" x2="44" y2="157" stroke="#101010" stroke-dasharray="2 2"/><text x="50" y="161">mullion inside a wide unit</text>
<circle cx="37" cy="175" r="4" fill="#3fd38a" stroke="#101010"/><text x="50" y="179">PRESS / VACUUM lamp beside every hatch</text></g>`;
svg += `<g transform="translate(890,84)" font-size="12" fill="#1d2d35"><line x1="0" y1="0" x2="${S}" y2="0" stroke="#1d2d35" stroke-width="3"/><text x="0" y="16">0</text><text x="${S - 8}" y="16">1 m</text></g>`;
// unrolled wall at true scale, two rows, with the shared trim drawn
const UX0 = 50, UW = 940, US = UW / (Math.PI * R), rows = [[-67.5, 112.5, 1150], [112.5, 292.5, 1410]];
svg += `<text x="520" y="${rows[0][2] - 3.0 * US - 26}" text-anchor="middle" font-size="16" font-weight="700" fill="#1d2d35">The wall unrolled, seen from inside (true scale): every unit between pilasters, under one cornice, on one plinth</text>`;
for (const [A0, A1, UY] of rows) { const nz = a => { for (const o of [0, -360, 360]) if (a + o >= A0 - 1e-6 && a + o <= A1 + 1e-6) return a + o; return null; }, ux = a => UX0 + (a - A0) / (A1 - A0) * UW, uy = y => UY - y * US;
  svg += `<rect x="${UX0}" y="${uy(3)}" width="${UW}" height="${3 * US}" fill="#d5dfda" stroke="#1d2d35"/>`;
  for (const u of U) { const a0 = nz(u.a0 + .01), a1 = nz(u.a1 - .01); if (a0 == null || a1 == null || a1 < a0) continue;
    const X0 = ux(a0), X1 = ux(a1), cx = (X0 + X1) / 2;
    svg += `<rect x="${X0}" y="${uy(2.75)}" width="${X1 - X0}" height="${2.6 * US}" fill="${UC[u.type]}" fill-opacity=".28" stroke="none"/>`;
    if (u.type === 'console') { svg += `<path d="M ${X0 + 6} ${uy(.15)} L ${X0 + 6} ${uy(.8)} L ${X0 + 14} ${uy(1.55)} L ${X0 + 30} ${uy(2.0)} L ${X1 - 30} ${uy(2.0)} L ${X1 - 14} ${uy(1.55)} L ${X1 - 6} ${uy(.8)} L ${X1 - 6} ${uy(.15)} Z" fill="#2f6b5f" stroke="#101010" stroke-width="1.3"/>`;
      const n = u.screens.length, sw = Math.min(.56, ((u.a1 - u.a0) * D * R - .5) / n - .06) * US; for (let i = 0; i < n; i++) { const x = cx + (i - (n - 1) / 2) * (sw + .08 * US); svg += `<rect x="${x - sw / 2}" y="${uy(1.5)}" width="${sw}" height="${sw * .75}" fill="#101010"/>`; }
      svg += `<text x="${cx}" y="${uy(.5)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff">${NM[u.id]}</text>`; }
    else if (u.type === 'viewer') { const w = 2.4 * US, h = 1.35 * US; svg += `<rect x="${cx - w / 2 - 10}" y="${uy(2.4) - 10}" width="${w + 20}" height="${h + 20}" fill="#d9a520" stroke="#101010"/><rect x="${cx - w / 2}" y="${uy(2.4)}" width="${w}" height="${h}" fill="#101010"/><text x="${cx}" y="${uy(1.72)}" text-anchor="middle" font-size="11" font-weight="700" fill="#d9a520">MAIN VIEWER</text>`; }
    else if (u.type === 'engineering') { svg += `<rect x="${X0 + 8}" y="${uy(1.9)}" width="${X1 - X0 - 16}" height="${1.0 * US}" fill="#d9a520" stroke="#101010"/>`; [[.18, .5], [.47, .64], [.78, .64]].forEach(([f, w]) => { const x = X0 + (X1 - X0) * f; svg += `<rect x="${x - w * US / 2}" y="${uy(1.78)}" width="${w * US}" height="${w * .75 * US}" fill="#101010"/>`; }); svg += `<text x="${cx}" y="${uy(.6)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#7a5a10">ENGINEERING + ANNUNCIATOR</text>`; }
    else if (u.type === 'shaft') { svg += `<rect x="${X0 + 4}" y="${uy(2.6)}" width="${X1 - X0 - 8}" height="${2.45 * US}" fill="#2a3a42" stroke="#101010"/><circle cx="${cx}" cy="${uy(1.0)}" r="${.6 * US}" fill="#3a4a52" stroke="#e8c23a" stroke-width="4"/><text x="${cx}" y="${uy(2.3)}" text-anchor="middle" font-size="10" fill="#e8c23a">to bump-out</text><rect x="${cx + .42 * US}" y="${uy(1.82)}" width="${.18 * US}" height="${.34 * US}" fill="#101010" stroke="#e8c23a"/><circle cx="${cx + .51 * US}" cy="${uy(1.73)}" r="3.4" fill="#3fd38a"/><circle cx="${cx + .51 * US}" cy="${uy(1.57)}" r="3.4" fill="#5a1a14"/><text x="${cx}" y="${uy(1.95)}" text-anchor="middle" font-size="8" fill="#e8c23a">PRESS / VACUUM</text>`; }
    else if (u.type === 'coffee') { svg += `<rect x="${X0 + 10}" y="${uy(2.1)}" width="${X1 - X0 - 20}" height="${1.1 * US}" fill="#7d6a8a" stroke="#101010"/><rect x="${X0 + 10}" y="${uy(1.0)}" width="${X1 - X0 - 20}" height="${.85 * US}" fill="#5d4a6a" stroke="#101010"/><text x="${cx}" y="${uy(.5)}" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">THRACE CAFÉ</text>`; }
    else if (u.type === 'vent') svg += `<rect x="${cx - .45 * US}" y="${uy(2.4)}" width="${.9 * US}" height="${.6 * US}" fill="none" stroke="#4f7f74" stroke-dasharray="3 2"/><text x="${cx}" y="${uy(1.3)}" text-anchor="middle" font-size="10" fill="#2f5f54">vent</text>`;
    else svg += `<rect x="${cx - .45 * US}" y="${uy(2.6)}" width="${.9 * US}" height="${2.45 * US}" fill="#4f7f74" stroke="#101010"/><text x="${cx}" y="${uy(1.4)}" text-anchor="middle" font-size="10.5" fill="#fff" transform="rotate(-90 ${cx} ${uy(1.4)})">${u.type}</text>`; }
  svg += `<rect x="${UX0}" y="${uy(RM.cornice[1])}" width="${UW}" height="${(RM.cornice[1] - RM.cornice[0]) * US}" fill="#1d2d35"/><rect x="${UX0}" y="${uy(RM.plinth[1])}" width="${UW}" height="${RM.plinth[1] * US}" fill="#1d2d35"/>`;
  for (let k = -6; k < RM.bays + 6; k++) { const a = (k - .5) * bayW; if (a < A0 - 1e-6 || a > A1 + 1e-6) continue; const kk = ((k % RM.bays) + RM.bays) % RM.bays, inner = U.find(u => u.bays.includes(kk) && u.bays.includes((kk + RM.bays - 1) % RM.bays)); const x = ux(a);
    svg += inner ? `<line x1="${x}" y1="${uy(2.75)}" x2="${x}" y2="${uy(.15)}" stroke="#101010" stroke-opacity=".35" stroke-dasharray="2 3"/>` : `<rect x="${x - RM.pilaster.w * US / 2}" y="${uy(2.75)}" width="${RM.pilaster.w * US}" height="${2.6 * US}" fill="#c9a24a" stroke="#101010"/>`; }
  svg += `<text x="${UX0 + UW + 4}" y="${uy(2.84)}" font-size="9.5" fill="#1d2d35">cornice</text><text x="${UX0 + UW + 4}" y="${uy(.04)}" font-size="9.5" fill="#1d2d35">plinth</text>`;
  for (let a = Math.ceil(A0 / 30) * 30; a <= A1; a += 30) svg += `<text x="${ux(a)}" y="${uy(-.3)}" text-anchor="middle" font-size="10.5" fill="#1d2d35">${({ 0: '0° left door', 90: '90° front', 180: '180° right door', 270: '270° aft' })[(a + 360) % 360] || ((a + 360) % 360) + '°'}</text>`; }
svg += `<text x="50" y="1448" font-size="11.5" fill="#4a5a62">Checks (tools/cic_layout_check.js): ${fails.length ? fails.length + ' FAILED' : 'all pass'}: every bay in one unit, furniture 0.3 m clear of units and each other, door approaches and hatch clear, sightlines from the chair, everything walkable.</text>`;
svg += '</svg>'; fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, svg); console.log('drawing: ' + path.relative(root, out));
process.exit(fails.length ? 1 : 0);
