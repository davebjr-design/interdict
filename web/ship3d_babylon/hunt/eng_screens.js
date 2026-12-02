/* Engineering wall (Dave, 2026-12-02): the engineering panel's screen shows HEAT first (level, direction and rate, time to full or empty) with a big
 * VENTING annunciator; its dial block shows nine live gauges driven by the hunt (no painted dials). Live 1024x768 painters on LS.P (eng, engdials). */
(function (root) {
  'use strict';
  const LS = root.LS; if (!LS || !LS.P) return;
  const C = LS.C, W = LS.W, H = LS.H, F = 'monospace', ACC = '#ff8a4c';
  const heat = (S, E) => { const h = S.sink ? S.sink.h : 0; let rate = 0, vr = 0; try { const ex = E.exposure(S); rate = S.me.sinkK * ex.total / S.me.sink; } catch (e) { } vr = S.vent && S.vent.on ? 1 / S.me.ventFull : 0; return { h, net: rate - vr, rate, vr }; };   // fractions of the sink per game minute
  const hist = [];
  LS.P.eng = function (g, t) {
    const { S, E } = LS.ctx; LS.hdr(g, 'ENGINEERING', ACC, 'HEAT · VENTS · DRIVE'); const { h, net } = heat(S, E), now = performance.now();
    if (!hist.length || now - hist[hist.length - 1].t > 1000) { hist.push({ t: now, h }); if (hist.length > 90) hist.shift(); }
    const col = h > .8 ? C.hos : h > .6 ? C.amber : C.ok, fa = S.me.forceAt || .95;
    // the sink: a tall bar with the 50 / 80 / forced-vent marks
    g.strokeStyle = C.line; g.lineWidth = 3; g.strokeRect(30, 84, 150, 540); g.fillStyle = col; g.fillRect(33, 621 - 534 * h, 144, 534 * h);
    [[.5, '50'], [.8, '80'], [fa, 'VENT']].forEach(([f, l]) => { const y = 624 - 540 * f; g.fillStyle = f === fa ? C.hos : C.txt; g.fillRect(24, y - 1, 162, 3); g.font = '15px ' + F; g.textAlign = 'left'; g.fillText(l, 188, y + 5); });
    // the number, big
    g.fillStyle = C.dim; g.font = 'bold 24px ' + F; g.fillText('HEAT SINK', 250, 110); g.fillStyle = col; g.font = 'bold 150px ' + F; g.fillText(Math.round(h * 100) + '%', 240, 198);   /* hdr leaves textBaseline 'middle' */
    // direction and rate
    const up = net > 0.002, dn = net < -0.002, ax = 830, ay = 170; g.fillStyle = up ? C.hos : dn ? C.ok : C.dim; g.beginPath();
    if (up) { g.moveTo(ax, ay - 70); g.lineTo(ax + 70, ay + 40); g.lineTo(ax - 70, ay + 40); } else if (dn) { g.moveTo(ax, ay + 70); g.lineTo(ax + 70, ay - 40); g.lineTo(ax - 70, ay - 40); } else { g.moveTo(ax, ay - 50); g.lineTo(ax + 50, ay); g.lineTo(ax, ay + 50); g.lineTo(ax - 50, ay); } g.closePath(); g.fill();
    g.font = 'bold 34px ' + F; g.fillStyle = up ? C.hos : dn ? C.ok : C.txt; g.textAlign = 'center'; g.fillText(up ? '+' + (net * 100).toFixed(1) + '%/MIN' : dn ? (net * 100).toFixed(1) + '%/MIN' : 'STEADY', ax, ay + 92);
    g.font = '22px ' + F; g.fillStyle = C.txt; g.fillText(up ? (h < .995 ? 'FULL IN ' + ((1 - h) / net).toFixed(1) + ' MIN' : 'FULL') : dn ? 'EMPTY IN ' + (h / -net).toFixed(1) + ' MIN' : 'holding', ax, ay + 124); g.textAlign = 'left';
    // the last minute and a half
    { const x0 = 250, y0 = 300, w = 480, hh = 110; g.strokeStyle = C.line; g.lineWidth = 2; g.strokeRect(x0, y0, w, hh); g.fillStyle = C.dim; g.font = '14px ' + F; g.fillText('LAST 90 s', x0 + 6, y0 + 16); if (hist.length > 1) { g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); hist.forEach((p, i) => { const x = x0 + w * i / 89, y = y0 + hh - hh * p.h; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); } }
    g.font = '20px ' + F; g.fillStyle = C.txt; g.fillText('DRIVE ' + Math.round((S.thrust || 0) * 100) + '%', 760, 330); g.fillText('FINS ' + (S.vent && S.vent.on ? 'OUT' : 'IN'), 760, 362); g.fillStyle = C.dim; g.font = '16px ' + F; g.fillText('auto-vent at ' + Math.round(fa * 100) + '%', 760, 394);
    // VENTING: a big annunciator lamp, dark until the fins are out
    const on = !!(S.vent && S.vent.on), fl = on && Math.floor(t * 2.5) % 2 === 0; g.fillStyle = on ? (fl ? '#ff6a1a' : '#8a2c08') : '#160b05'; g.fillRect(230, 440, 764, 150); g.strokeStyle = on ? '#ffd0a0' : '#4a2410'; g.lineWidth = 5; g.strokeRect(230, 440, 764, 150);
    g.font = 'bold 104px ' + F; g.textAlign = 'center'; g.fillStyle = on ? (fl ? '#1a0800' : '#ffd8b0') : '#3a2010'; g.fillText('VENTING', 612, 508); if (on && S.vent.forced) { g.font = 'bold 20px ' + F; g.fillStyle = fl ? '#1a0800' : '#ffd8b0'; g.fillText('FORCED: SINK PAST ' + Math.round(fa * 100) + '%', 612, 570); } g.textAlign = 'left';
    LS.btn(g, 230, 610, 360, 62, on ? 'RETRACT FINS' : 'VENT HEAT', 'vent', { key: 'V', col: C.hos, on, confirm: 'CONFIRM VENT', tip: 'Venting empties the sink fast and shows us to every sensor while the fins are out.' });
    LS.btn(g, 606, 610, 260, 62, 'GO QUIET', 'act:quiet', { key: 'U', col: C.sus, fs: 22, tip: 'Sensors dark and no launches for a while. Slows how fast the sink fills; the drive still makes its heat.' });
    LS.scan(g);
  };
  // nine live dials where the panel's painted ones were
  const shown = {};
  function dial(g, cx, cy, r, key, label, v, lo, hi, unit, zones, fmt) {
    const tgt = Math.max(lo, Math.min(hi, isFinite(v) ? v : lo)); shown[key] = shown[key] == null ? tgt : shown[key] + (tgt - shown[key]) * .25; const f = (shown[key] - lo) / (hi - lo), a0 = Math.PI * .75, span = Math.PI * 1.5;
    g.fillStyle = '#0b100f'; g.beginPath(); g.arc(cx, cy, r + 10, 0, 7); g.fill(); g.fillStyle = '#d9d2bb'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    (zones || []).forEach(([z0, z1, c]) => { g.strokeStyle = c; g.lineWidth = 12; g.beginPath(); g.arc(cx, cy, r - 14, a0 + span * (z0 - lo) / (hi - lo), a0 + span * (z1 - lo) / (hi - lo)); g.stroke(); });
    g.strokeStyle = '#1a1a14'; for (let i = 0; i <= 10; i++) { const a = a0 + span * i / 10, L = i % 5 ? 10 : 18; g.lineWidth = i % 5 ? 2 : 4; g.beginPath(); g.moveTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4)); g.lineTo(cx + Math.cos(a) * (r - 4 - L), cy + Math.sin(a) * (r - 4 - L)); g.stroke(); }
    const a = a0 + span * f; g.strokeStyle = '#111'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - Math.cos(a) * 14, cy - Math.sin(a) * 14); g.lineTo(cx + Math.cos(a) * (r - 18), cy + Math.sin(a) * (r - 18)); g.stroke(); g.fillStyle = '#111'; g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.fill();
    g.fillStyle = '#2a2a20'; g.textAlign = 'center'; g.font = 'bold 20px ' + F; g.fillText(label, cx, cy + r * .42); g.font = 'bold 22px ' + F; g.fillText(fmt ? fmt(v) : Math.round(v) + unit, cx, cy + r * .72); g.textAlign = 'left';
  }
  LS.P.engdials = function (g, t) {
    const { S, E, Y } = LS.ctx; g.fillStyle = '#1c2a27'; g.fillRect(0, 0, W, H); g.fillStyle = '#0f1816'; for (const [x, y] of [[20, 20], [W - 20, 20], [20, H - 20], [W - 20, H - 20]]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
    const { h, net } = heat(S, E), tank = (S.shipP && S.shipP.tank || 250e3) / 1000, wat = S.water != null ? S.water : tank, gp = E.gPhys ? E.gPhys(S) : (S.gNow || 0), caps = S.cap && S.cap.t && S.cap.t.length ? S.cap.t.reduce((a, u) => a + u.q, 0) / S.cap.t.length : 0, pw = Y && Y.bus ? Y.bus.load / Math.max(1, Y.bus.cap) : 0;
    let sg = 0; try { let p = 1; for (const c of E.CATS) p *= 1 - Math.min(1, E.ourSigCat(S, c)); sg = 1 - p; } catch (e) { }
    const R = 104, xs = [178, 512, 846], ys = [134, 388, 642], RED = '#c8321e', AMB = '#d89a20', GRN = '#3a9a50';
    dial(g, xs[0], ys[0], R, 'heat', 'HEAT', h * 100, 0, 100, '%', [[0, 60, GRN], [60, 80, AMB], [80, 100, RED]]);
    dial(g, xs[1], ys[0], R, 'rate', 'HEAT RATE', net * 100, -5, 5, '', [[-5, 0, GRN], [0, 2, AMB], [2, 5, RED]], v => (v >= 0 ? '+' : '') + v.toFixed(1) + '/m');
    dial(g, xs[2], ys[0], R, 'sig', 'SIGNATURE', sg * 100, 0, 100, '%', [[0, 30, GRN], [30, 60, AMB], [60, 100, RED]]);
    dial(g, xs[0], ys[1], R, 'drive', 'DRIVE', (S.thrust || 0) * 100, 0, 120, '%', [[100, 120, RED]]);
    dial(g, xs[1], ys[1], R, 'g', 'G LOAD', gp, 0, 6, '', [[2, 3, AMB], [3, 6, RED]], v => (v || 0).toFixed(1) + 'g');
    dial(g, xs[2], ys[1], R, 'power', 'POWER', pw * 100, 0, 120, '%', [[90, 100, AMB], [100, 120, RED]]);
    dial(g, xs[0], ys[2], R, 'water', 'PROPELLANT', 100 * wat / tank, 0, 100, '%', [[0, 20, RED], [20, 40, AMB]]);
    dial(g, xs[1], ys[2], R, 'hull', 'HULL', S.hull == null ? 100 : S.hull, 0, 100, '%', [[0, 40, RED], [40, 70, AMB]]);
    dial(g, xs[2], ys[2], R, 'caps', 'TUBE CHARGE', caps * 100, 0, 100, '%', [[90, 100, AMB]]);
  };
})(typeof window !== 'undefined' ? window : globalThis);
