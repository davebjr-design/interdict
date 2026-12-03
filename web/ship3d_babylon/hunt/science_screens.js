/* Science bank band screens (Dave, 2026-12-02): EM | OPTICAL | THERMAL beside CONTACTS on Quill's bank. Each shows what its band is getting from
 * one contact right now (the selected contact, else the one Quill is working, else the loudest in that band), from the sensor chain's physics
 * (E.chainSignal: flux and signal-to-noise per band; specs in claude/em-spectrum-sim-spec.md, thermal-ir-sim-spec.md, optical-sensor-suite-spec.md),
 * and what that reading tells Quill. Read-only: nothing here changes the hunt. Live 1024x768 painters registered on LS.P (em, opt, ir). */
(function (root) {
  'use strict';
  const LS = root.LS; if (!LS || !LS.P) return;
  const C = LS.C, W = LS.W, H = LS.H, F = 'monospace', SC = root.SensorChain;
  const ACC = { em: '#b48cff', opt: '#f2e6a0', ir: '#ff8a4c' };
  const db = x => x > 0 ? 10 * Math.log10(x) : -99;
  const live = (S, E, a) => a && a.state !== 'out' && (E.isSensed ? E.isSensed(a, S) : (!E.isShown || E.isShown(a, S)));   // the bank sees every signal (triage, 2026-12-03)
  const rnd = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  // which contact a band screen shows: the selection, else Quill's current task, else the strongest in this band
  function subject(band) {
    const { S, E } = LS.ctx; if (!S || !E || !E.chainSignal) return null; const sel = LS.ctx.sel != null ? S.an[LS.ctx.sel] : null;
    if (live(S, E, sel)) return { a: sel, why: 'SELECTED' };
    const w = (S.analysts || []).find(x => x.task != null && live(S, E, S.an[x.task]) && !x.hold); if (w) return { a: S.an[w.task], why: 'QUILL WORKING' };
    let best = null, bs = -1; for (const a of S.an) { if (!live(S, E, a)) continue; const g = E.chainSignal(S, a.id); const v = g ? g.snr[band === 'opt' ? 'optical' : band === 'ir' ? 'thermal' : 'em'] : 0; if (v > bs) { bs = v; best = a; } }
    return best ? { a: best, why: 'STRONGEST' } : null;
  }
  function frame(g, band, title, sub) { LS.hdr(g, title, ACC[band], sub); }
  function targetLine(g, band, sj) {
    const { S, E } = LS.ctx; g.textAlign = 'left'; g.font = 'bold 26px ' + F;
    if (!sj) { g.fillStyle = C.dim; g.fillText('NO CONTACT IN THIS BAND', 24, 100); return; }
    const a = sj.a, r = LS.rel(a), st = LS.style(a); g.fillStyle = st.col; g.fillText((a.tag || 'S' + (a.id + 1)), 24, 100); g.fillStyle = C.txt; g.font = '22px ' + F; g.fillText('BRG ' + String(Math.round(r.brg)).padStart(3, '0') + '°  RNG ' + Math.round(r.rng) + 'k', 92, 100);
    g.fillStyle = C.dim; g.font = '16px ' + F; g.fillText(sj.why, 430, 100); LS.btn(g, 860, 78, 64, 40, '<', 'sel:prev', { col: C.dim, fs: 20 }); LS.btn(g, 932, 78, 64, 40, '>', 'sel:next', { col: C.dim, fs: 20 });
  }
  function snrBar(g, x, y, w, label, snr, acc) {   // signal-to-noise in dB, with the detect (6 dB) and measure (13 dB) marks
    const v = Math.max(-10, Math.min(40, db(snr))), f = (v + 10) / 50; g.fillStyle = C.dim; g.font = 'bold 16px ' + F; g.textAlign = 'left'; g.fillText(label, x, y - 8);
    g.strokeStyle = C.line; g.lineWidth = 2; g.strokeRect(x, y, w, 20); g.fillStyle = snr >= 20 ? acc : snr >= 4 ? acc + 'aa' : '#5f8a8566'; g.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * f), 16);
    [[6, 'DETECT'], [13, 'MEASURE']].forEach(([d, l]) => { const xx = x + w * (d + 10) / 50; g.fillStyle = C.txt; g.fillRect(xx - 1, y - 4, 2, 28); g.font = '12px ' + F; g.textAlign = 'center'; g.fillText(l, xx, y + 38); });
    g.textAlign = 'right'; g.font = 'bold 16px ' + F; g.fillStyle = C.txt; g.fillText(snr > 0 ? (db(snr) >= 0 ? '+' : '') + db(snr).toFixed(0) + ' dB' : 'NOTHING', x + w, y - 8); g.textAlign = 'left';
  }
  function quillLine(g, a, tells) {   // the bottom strip: what this band says, and Quill's overall call on the contact
    const { S, E } = LS.ctx; g.fillStyle = '#ffffff0c'; g.fillRect(16, 640, W - 32, 96); g.fillStyle = C.dim; g.font = 'bold 16px ' + F; g.textAlign = 'left'; g.fillText('WHAT THIS BAND TELLS QUILL', 28, 664);
    g.fillStyle = C.txt; g.font = '21px ' + F; g.fillText(tells, 28, 694);
    if (a) { let c = null; try { c = E.classify(S, a); } catch (e) { } const cf = E.chainFile ? E.chainFile(S, a.id) : null; let call = cf && cf.type ? cf.type.toUpperCase() + ' ' + Math.round(cf.idConf * 100) + '%' : c && c.n ? (c.best === 'real' ? 'WARSHIP' : c.best === 'lure' ? 'DECOY' : 'STATIC') + ' ' + Math.round(c.p * 100) + '%' : 'NOT ENOUGH YET';
      if (a.idStatus === 'hostile') call = 'HOSTILE'; g.fillStyle = C.dim; g.font = '17px ' + F; g.fillText('QUILL’S CALL ON S' + (a.id + 1) + ':', 28, 722); g.fillStyle = C.aff; g.font = 'bold 19px ' + F; g.fillText(call, 270, 722); }
  }
  // ---- EM: the receiver's spectrum, 1419-1422 MHz; each emitter a Doppler-shifted peak above the noise floor
  const EM_LAB = { drive: 'DRIVE', search: 'SEARCH RADAR', fcr: 'FIRE CONTROL', comms: 'COMMS', chatter: 'CHATTER' }, EM_COL = { drive: '#f0ab3a', search: '#3ddbd0', fcr: '#ff4a3d', comms: '#4fe08a', chatter: '#b48cff' };
  LS.P.em = function (g, t) {
    const { S, E } = LS.ctx; frame(g, 'em', 'EM SPECTRUM', 'EMITTERS · DOPPLER · 1419-1422 MHz'); const sj = subject('em'), a = sj && sj.a, sig = a ? E.chainSignal(S, a.id) : null; targetLine(g, 'em', sj);
    const X0 = 40, X1 = 984, Y0 = 140, Y1 = 470, f0 = 1419.0e6, f1 = 1422.0e6, fx = f => X0 + (f - f0) / (f1 - f0) * (X1 - X0), floorY = 440, dbY = d => floorY - Math.max(0, d) * 5;
    g.fillStyle = '#05080c'; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0); g.strokeStyle = C.line; g.lineWidth = 2; g.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
    g.strokeStyle = '#1d4a4255'; g.lineWidth = 1; g.fillStyle = C.dim; g.font = '14px ' + F; g.textAlign = 'center'; for (let mhz = 1419.0; mhz <= 1422.0001; mhz += 0.5) { const x = fx(mhz * 1e6); g.beginPath(); g.moveTo(x, Y0); g.lineTo(x, Y1); g.stroke(); g.fillText(mhz.toFixed(1), x, Y1 + 18); }
    g.textAlign = 'left'; for (let d = 10; d <= 50; d += 10) { const y = dbY(d); g.beginPath(); g.moveTo(X0, y); g.lineTo(X1, y); g.stroke(); g.fillText('+' + d + ' dB', X0 + 4, y - 3); }
    { const x = fx(1420.40575e6); g.save(); g.strokeStyle = '#ffffff33'; g.setLineDash([3, 5]); g.beginPath(); g.moveTo(x, Y0); g.lineTo(x, Y1); g.stroke(); g.restore(); g.fillStyle = '#ffffff66'; g.font = '13px ' + F; g.fillText('H I 1420.4 (galactic hydrogen)', x + 4, Y0 + 16); }
    g.save(); g.setLineDash([6, 6]); g.strokeStyle = '#ffffff55'; g.beginPath(); g.moveTo(X0, dbY(6)); g.lineTo(X1, dbY(6)); g.stroke(); g.restore(); g.fillStyle = '#ffffff88'; g.font = '13px ' + F; g.textAlign = 'right'; g.fillText('DETECTION THRESHOLD', X1 - 6, dbY(6) - 4); g.textAlign = 'left';
    // spectrum: noise plus every emitter's peak
    const ems = sig && sig.em ? sig.em.emitters : [], R = rnd(((t * 8) | 0) * 7919 + 13); g.strokeStyle = '#9fe8de'; g.lineWidth = 1.5; g.beginPath();
    for (let x = X0; x <= X1; x += 2) { const f = f0 + (x - X0) / (X1 - X0) * (f1 - f0); let lin = 1 + (R() - .5) * .9; for (const e of ems) { const fc = e.f + e.doppler, w = Math.max(0.006e6, 0.004e6 + (EMW[e.cat] || 1e5) / 2); lin += e.snr * Math.exp(-0.5 * ((f - fc) / w) ** 2); } const y = Math.max(Y0 + 2, dbY(db(lin) * 1.0)); x === X0 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke();
    let loud = null; ems.forEach(e => { if (!loud || e.snr > loud.snr) loud = e; if (e.snr < 4) return; const x = fx(e.f + e.doppler), y = dbY(db(e.snr + 1)); g.fillStyle = EM_COL[e.cat] || C.txt; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x - 6, y - 16); g.lineTo(x + 6, y - 16); g.closePath(); g.fill(); g.font = 'bold 15px ' + F; g.textAlign = 'center'; g.fillText(EM_LAB[e.cat] || e.cat, x, y - 22); g.textAlign = 'left'; });
    snrBar(g, 40, 528, 440, 'BAND SIGNAL', sig ? sig.em.snr : 0, ACC.em);
    g.font = '19px ' + F; g.fillStyle = C.txt; const hz = loud ? loud.doppler : 0; g.fillText(loud && loud.snr >= 4 ? 'STRONGEST  ' + (EM_LAB[loud.cat] || loud.cat) + '  ' + (db(loud.snr) >= 0 ? '+' : '') + db(loud.snr).toFixed(0) + ' dB' : 'STRONGEST  --', 540, 530);
    g.fillText(loud && loud.snr >= 4 ? 'DOPPLER  ' + (hz >= 0 ? '+' : '') + (hz / 1e3).toFixed(1) + ' kHz  ' + (hz > 50 ? '(closing)' : hz < -50 ? '(opening)' : '(steady)') : 'DOPPLER  --', 540, 562);
    const cats = new Set(ems.filter(e => e.snr >= 4).map(e => e.cat));
    const tells = !a ? 'Nothing to work.' : cats.has('fcr') ? 'Fire-control radar on: it is aiming at someone. Treat as a warship.' : cats.has('search') ? 'Search radar sweeping: a ship looking for targets.' : cats.has('drive') && cats.has('comms') ? 'Drive noise and comms: a crewed ship under way.' : cats.has('drive') ? 'Drive noise: something under thrust. Ship or decoy.' : cats.has('comms') ? 'Comms bursts: someone is talking.' : cats.has('chatter') ? 'Electronics hum only: powered, quiet. A ship running dark, or a decoy.' : 'Silent on EM: a rock, debris, or a ship with everything off.';
    quillLine(g, a, tells); LS.scan(g);
  };
  const EMW = { drive: 1.2e6, search: 1.5e5, fcr: 1.5e5, comms: 6e4, chatter: 2.5e4 };
  // ---- OPTICAL: the telescope frame; reflected sunlight, a drive flare, a silhouette against a bright sky
  LS.P.opt = function (g, t) {
    const { S, E } = LS.ctx; frame(g, 'opt', 'OPTICAL', 'TELESCOPE · REFLECTED LIGHT · DRIVE FLARE'); const sj = subject('opt'), a = sj && sj.a, sig = a ? E.chainSignal(S, a.id) : null; targetLine(g, 'opt', sj);
    const X = 40, Y = 120, Sz = 470, cx = X + Sz / 2, cy = Y + Sz / 2; g.fillStyle = '#010203'; g.fillRect(X, Y, Sz, Sz);
    const R = rnd(((a ? a.id + 1 : 0) * 2654435761) >>> 0), dr = (t * 3) % Sz; for (let i = 0; i < 160; i++) { const b = R() ** 3, x = X + ((R() * Sz + dr * (0.2 + b)) % Sz), y = Y + R() * Sz; g.fillStyle = 'rgba(255,255,255,' + (0.2 + 0.8 * b) + ')'; g.fillRect(x, y, 1 + 2 * b, 1 + 2 * b); }
    const snr = sig ? sig.optical.snr : 0, vis = snr >= 1;
    if (vis) { const k = Math.min(1, Math.log10(snr) / 3), rad = 4 + 18 * k, gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad * 2.2); gr.addColorStop(0, 'rgba(255,250,230,' + (0.35 + 0.65 * k) + ')'); gr.addColorStop(.35, 'rgba(255,240,200,' + (0.25 * k + .1) + ')'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, rad * 2.2, 0, 7); g.fill();
      if (sig.optical.burn) { const fl = 0.7 + 0.3 * Math.sin(t * 23); g.save(); g.translate(cx, cy); g.rotate(.6); const gf = g.createLinearGradient(0, 0, 90, 0); gf.addColorStop(0, 'rgba(255,200,120,' + fl + ')'); gf.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = gf; g.beginPath(); g.moveTo(0, -5); g.lineTo(90, 0); g.lineTo(0, 5); g.closePath(); g.fill(); g.restore(); } }
    g.strokeStyle = ACC.opt + 'aa'; g.lineWidth = 2; const L = 26, q = 10; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => { g.beginPath(); g.moveTo(cx + sx * L, cy + sy * (L - q)); g.lineTo(cx + sx * L, cy + sy * L); g.lineTo(cx + sx * (L - q), cy + sy * L); g.stroke(); });
    if (!vis) { g.fillStyle = C.dim; g.font = 'bold 18px ' + F; g.textAlign = 'center'; g.fillText(a ? 'BELOW THE NOISE' : 'NO CONTACT', cx, cy + 56); g.textAlign = 'left'; }
    g.strokeStyle = C.line; g.lineWidth = 2; g.strokeRect(X, Y, Sz, Sz);
    const mag = sig && sig.optical.flux > 0 ? -2.5 * Math.log10(sig.optical.flux / 3.6e-8) : null, PX = 540; g.font = 'bold 18px ' + F; g.fillStyle = C.dim; g.fillText('READINGS', PX, 150);
    [['MAGNITUDE', mag != null && vis ? mag.toFixed(1) : '--'], ['SIGNAL', snr > 0 ? (db(snr) >= 0 ? '+' : '') + db(snr).toFixed(0) + ' dB' : '--'], ['DRIVE FLARE', sig && sig.optical.burn ? 'BURNING' : 'dark'], ['IMAGE', vis ? (snr > 300 ? 'bright point, glint' : 'point source') : 'nothing resolved']].forEach(([k, v], i) => { g.fillStyle = C.dim; g.font = '19px ' + F; g.fillText(k, PX, 190 + i * 40); g.fillStyle = C.txt; g.font = 'bold 21px ' + F; g.fillText(v, PX + 200, 190 + i * 40); });
    snrBar(g, PX, 410, 440, 'BAND SIGNAL', snr, ACC.opt);
    const tells = !a ? 'Nothing to work.' : !vis ? 'Too faint to see: small, dark, far, or in shadow.' : sig.optical.burn ? 'Drive flare in the frame: it is manoeuvring. Ships and decoys both burn.' : snr > 300 ? 'Bright for its range: a big or shiny hull. Metal glints; rock does not.' : 'A faint point of reflected light. Not enough to say what it is.';
    quillLine(g, a, tells); LS.scan(g);
  };
  // ---- THERMAL: dual-band infrared (MWIR 3-5 um, LWIR 8-14 um); the ratio of the two gives the temperature
  const iron = f => { f = Math.max(0, Math.min(1, f)); const st = [[0, 10, 6, 30], [.25, 70, 14, 110], [.5, 190, 40, 70], [.75, 250, 150, 30], [1, 255, 250, 220]]; let i = 0; while (i < st.length - 2 && f > st[i + 1][0]) i++; const [a0, r0, g0, b0] = st[i], [a1, r1, g1, b1] = st[i + 1], k = (f - a0) / (a1 - a0); return 'rgb(' + Math.round(r0 + (r1 - r0) * k) + ',' + Math.round(g0 + (g1 - g0) * k) + ',' + Math.round(b0 + (b1 - b0) * k) + ')'; };
  LS.P.ir = function (g, t) {
    const { S, E } = LS.ctx; frame(g, 'ir', 'THERMAL IR', 'MWIR 3-5 µm · LWIR 8-14 µm'); const sj = subject('ir'), a = sj && sj.a, sig = a ? E.chainSignal(S, a.id) : null; targetLine(g, 'ir', sj);
    const X = 40, Y = 120, Sz = 470, cx = X + Sz / 2, cy = Y + Sz / 2, R = rnd(((t * 6) | 0) * 104729 + 7); g.fillStyle = iron(0.04); g.fillRect(X, Y, Sz, Sz);
    for (let i = 0; i < 700; i++) { g.fillStyle = iron(0.02 + R() * 0.09); g.fillRect(X + R() * Sz, Y + R() * Sz, 3, 3); }
    const th = sig ? sig.thermal : null, snr = th ? th.snr : 0, vis = snr >= 1, T = th && th.eL > 0 && th.eM > 0 && SC && SC.tempFromRatio ? SC.tempFromRatio(th.eM / th.eL) : null;
    if (vis) { const k = Math.min(1, Math.log10(snr) / 3), rad = 6 + 22 * k, tf = T ? Math.min(1, Math.max(.3, (Math.log10(T) - 2) / 1.2)) : .5;
      for (let r = rad * 2; r > 1; r -= 2) { g.fillStyle = iron(tf * (1 - r / (rad * 2.2)) + .05); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }
      if (th.burn) { g.save(); g.translate(cx, cy); g.rotate(.6); for (let i = 0; i < 26; i++) { g.fillStyle = iron(1 - i / 30); g.beginPath(); g.arc(8 + i * 4, 0, 6 - i * .18, 0, 7); g.fill(); } g.restore(); } }
    else { g.fillStyle = C.dim; g.font = 'bold 18px ' + F; g.textAlign = 'center'; g.fillText(a ? 'BELOW THE NOISE' : 'NO CONTACT', cx, cy + 56); g.textAlign = 'left'; }
    g.strokeStyle = C.line; g.lineWidth = 2; g.strokeRect(X, Y, Sz, Sz); for (let i = 0; i < 10; i++) { g.fillStyle = iron(i / 9); g.fillRect(X + Sz - 22, Y + Sz - 14 - i * 16, 14, 16); }
    const PX = 540; g.font = 'bold 18px ' + F; g.fillStyle = C.dim; g.fillText('READINGS', PX, 150);
    [['TEMPERATURE', vis && T ? '~' + Math.round(T) + ' K' : '--'], ['MWIR (3-5)', th && th.snrM > 0 ? (db(th.snrM) >= 0 ? '+' : '') + db(th.snrM).toFixed(0) + ' dB' : '--'], ['LWIR (8-14)', th && th.snrL > 0 ? (db(th.snrL) >= 0 ? '+' : '') + db(th.snrL).toFixed(0) + ' dB' : '--'], ['EXHAUST', th && th.burn ? 'HOT PLUME' : 'none']].forEach(([k, v], i) => { g.fillStyle = C.dim; g.font = '19px ' + F; g.fillText(k, PX, 190 + i * 40); g.fillStyle = C.txt; g.font = 'bold 21px ' + F; g.fillText(v, PX + 200, 190 + i * 40); });
    snrBar(g, PX, 410, 440, 'BAND SIGNAL', snr, ACC.ir);
    const tells = !a ? 'Nothing to work.' : !vis ? 'No heat above the background: cold, small or far.' : th.burn ? 'Hot exhaust plume: a drive is running.' : T && T > 500 ? 'Hot spots near ' + Math.round(T) + ' K: radiators or reactor. A working ship.' : T && T > 230 ? 'Hull-warm, about ' + Math.round(T) + ' K: a crewed ship, or a decoy built to look like one.' : 'Cold, about ' + (T ? Math.round(T) : '--') + ' K: rock, debris, or a ship running cold.';
    quillLine(g, a, tells); LS.scan(g);
  };
})(typeof window !== 'undefined' ? window : globalThis);
