/* Sensor chain: one line from physical objects to the contact file (claude/unification-audit-2026-12-02.md s2, Dave 2026-12-02).
 * Pure functions, no DOM, no engine import. SI units (metres, seconds, kelvin, watts). The engine converts at its boundary.
 *
 *   Layer 1  object      SC.makeObject(preset, over)          a physical record: thermal parts, plume, optical surface, emitters, motion
 *   Layer 2  signal      SC.signal(obj, observer, env)        physics per band (thermal, optical, em): flux at the sensor and signal-to-noise
 *   Layer 3  measurement inside SC.update                     noisy features and bearing / range / velocity looks, at a rate set by signal-to-noise
 *   Layer 4  inference   SC.identify(file), SC.track(file)    identification confidence over TYPES, track confidence and lock status
 *   Layer 5  contact file SC.newFile(id, seed), SC.update(file, obj, observer, dt, opts)   what every display reads
 *
 * The same functions serve every vessel: an enemy runs SC.update on our object record with its own observer.
 * Interpretation rate (Dave): opts.skill (officer), observer.modules[band] (instrument modules) and opts.focus (deep analysis or background)
 * multiply how fast raw data becomes knowledge. They never change the physics of layer 2. */
(function (root) {
  'use strict';
  const H = 6.62607015e-34, C = 2.99792458e8, KB = 1.380649e-23, BANDS = ['thermal', 'optical', 'em'];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), log10 = Math.log10;
  // ---- Planck: band radiance in W sr^-1 m^-2 between two wavelengths (micrometres), cached by rounded temperature
  const planck = (lam, T) => 2 * H * C * C / Math.pow(lam, 5) / Math.expm1(H * C / (lam * KB * T));
  const _lb = new Map();
  function bandRadiance(T, l1, l2) {
    const k = Math.round(T) + ':' + l1; let v = _lb.get(k); if (v != null) return v;
    const n = 24, a = l1 * 1e-6, b = l2 * 1e-6, h = (b - a) / n; v = 0; for (let i = 0; i < n; i++) v += planck(a + (i + .5) * h, Math.max(3, T)) * h; _lb.set(k, v); return v;
  }
  const LM = T => bandRadiance(T, 3, 5), LL = T => bandRadiance(T, 8, 14);
  function tempFromRatio(R) { let lo = 30, hi = 6000; for (let i = 0; i < 40; i++) { const m = Math.sqrt(lo * hi); if (LM(m) / LL(m) < R) lo = m; else hi = m; } return Math.sqrt(lo * hi); }   // dual-band pyrometry: the MWIR / LWIR ratio fixes the temperature

  // ---- Layer 1: objects. Every body has the same record; nothing in it says what the body "is".
  const EMIT = {   // emitter archetypes (claude/em-spectrum-sim-spec.md); power in dBm, frequencies in Hz
    drive: { cat: 'drive', f: 1.4198e9, bw: 1.2e6, pDbm: 58, duty: 0.85, when: 'thrust' },
    search: { cat: 'search', f: 1.42135e9, bw: 1.5e5, pDbm: 78, duty: 1, when: 'ping' },
    fcr: { cat: 'fcr', f: 1.42135e9, bw: 1.5e5, pDbm: 78, duty: 1, when: 'lock' },
    comms: { cat: 'comms', f: 1.421e9, bw: 6e4, pDbm: 46, duty: 0.043, when: 'talk' },
    chatter: { cat: 'chatter', f: 1.4208e9, bw: 2.5e4, pDbm: 18, duty: 1, when: 'always' } };
  const PRESETS = {
    rock: { parts: [{ T: 245, eps: 0.92, A: 45000 }], albedo: 0.1, spec: 0.0, plume: null, emitters: [] },
    debris: { parts: [{ T: 260, eps: 0.45, A: 42 }], albedo: 0.35, spec: 0.45, plume: null, emitters: [] },
    decoy: { parts: [{ T: 640, eps: 0.9, A: 9 }], albedo: 0.4, spec: 0.6, plume: { T: 2200, A: 40 }, emitters: ['drive', 'chatter'] },
    satellite: { parts: [{ T: 190, eps: 0.12, A: 5 }], albedo: 0.05, spec: 0.2, plume: null, emitters: ['chatter'] },   // a small stealthed satellite: cold, dark, a faint electronics hum (home sector, 2026-12-02)
    stealth: { parts: [{ T: 185, eps: 0.15, A: 320 }], albedo: 0.04, spec: 0.3, plume: { T: 2200, A: 250 }, emitters: ['drive', 'search', 'fcr', 'comms'] },
    destroyer: { parts: [{ T: 290, eps: 0.8, A: 380 }, { T: 600, eps: 0.9, A: 40 }], albedo: 0.3, spec: 0.5, plume: { T: 2200, A: 300 }, emitters: ['drive', 'search', 'fcr', 'comms', 'chatter'] },
    cruiser: { parts: [{ T: 290, eps: 0.8, A: 850 }, { T: 650, eps: 0.9, A: 110 }], albedo: 0.3, spec: 0.5, plume: { T: 2300, A: 600 }, emitters: ['drive', 'search', 'fcr', 'comms', 'chatter'] },
    battleship: { parts: [{ T: 295, eps: 0.8, A: 2200 }, { T: 700, eps: 0.9, A: 320 }], albedo: 0.3, spec: 0.5, plume: { T: 2400, A: 1400 }, emitters: ['drive', 'search', 'fcr', 'comms', 'chatter'] } };
  function makeObject(preset, over) {
    const b = typeof preset === 'string' ? PRESETS[preset] : preset; if (!b) throw new Error('sensor_chain: unknown preset ' + preset);
    return Object.assign({ p: { x: 0, y: 0 }, v: { x: 0, y: 0 }, thrust: 0, ping: false, lock: false, talk: false, sinkFull: 0 },
      { parts: b.parts.map(q => ({ ...q })), albedo: b.albedo, spec: b.spec, plume: b.plume ? { ...b.plume } : null, emitters: b.emitters.map(e => typeof e === 'string' ? { ...EMIT[e] } : { ...e }) }, over);
  }
  // a stealth hull that can no longer hide its heat: sinkFull 0..1 warms the hull and raises its emissivity (radiators out)
  const partsOf = o => o.sinkFull > 0 ? o.parts.map((q, i) => i ? q : { T: q.T + (560 - q.T) * o.sinkFull * 0.6, eps: q.eps + (0.85 - q.eps) * o.sinkFull, A: q.A }) : o.parts;

  // ---- observers: sensor hardware (physics) and interpretation modules (rate). Noise floors are the game-scale constants.
  const OBSERVER = { p: { x: 0, y: 0 }, v: { x: 0, y: 0 }, hull: 140, baseK: 1,   // baseK: converts cross-range speed to real baseline metres when the caller scales distances
    thermal: { neiL: 2.6e-13, neiM: 1.2e-13, res: 2e-4 },            // noise-equivalent irradiance W m^-2 (LWIR, MWIR); single-look bearing error (rad) at SNR 1
    optical: { nef: 3.5e-12, res: 2e-5 },                           // noise-equivalent flux W m^-2; bearing error at SNR 1
    em: { gainDb: 20, tsys: 290, rbw: 1e3, res: 5e-3, pingRange: 9e7 },
    modules: { thermal: 1, optical: 1, em: 1 } };
  const makeObserver = over => { const o = Object.assign({}, OBSERVER, over); for (const b of BANDS) o[b] = Object.assign({}, OBSERVER[b], over && over[b]); o.modules = Object.assign({}, OBSERVER.modules, over && over.modules); o.p = { ...o.p }; o.v = { ...o.v }; return o; };

  // ---- Layer 2: signal at the sensor
  function geom(obj, obs) { const dx = obj.p.x - obs.p.x, dy = obj.p.y - obs.p.y, d = Math.max(1, Math.hypot(dx, dy)), ux = dx / d, uy = dy / d, rvx = obj.v.x - obs.v.x, rvy = obj.v.y - obs.v.y; return { d, brg: Math.atan2(dy, dx), vr: rvx * ux + rvy * uy, vt: -rvx * uy + rvy * ux }; }
  function signal(obj, obs, env) {
    env = env || {}; const g = geom(obj, obs), d2 = g.d * g.d, blk = env.blocked ? 0 : 1, th = clamp(obj.thrust || 0, 0, 6);
    // thermal: grey bodies plus the plume while burning
    let EL = 0, EM = 0; for (const q of partsOf(obj)) { EL += q.eps * q.A * LL(q.T); EM += q.eps * q.A * LM(q.T); }
    let PL = 0, PM = 0; if (obj.plume && th > 0) { const a = obj.plume.A * Math.min(1, th) ** 2; PL = 2.5e-4 * a * LL(obj.plume.T); PM = 2.5e-4 * a * LM(obj.plume.T); }
    const eL = (EL + PL) / d2 * blk, eM = (EM + PM) / d2 * blk, snrL = eL / obs.thermal.neiL, snrM = eM / obs.thermal.neiM;
    // optical: reflected sunlight (phase from the sun angle), a silhouette against a bright backdrop, and the plume
    const A0 = obj.parts[0].A, ph = env.sunlit === false ? 0 : (env.phase != null ? env.phase : 0.5), refl = 1361 / Math.PI * A0 * obj.albedo * ph / d2;
    const sil = env.backdrop ? 2.5e-9 * A0 / d2 : 0, plv = obj.plume && th > 0 ? 1500 * obj.plume.A * Math.min(1, th) ** 2 / d2 : 0;
    const fO = (refl + sil + plv) * blk, snrO = fO / obs.optical.nef;
    // em: each active emitter by free-space loss against the receiver's noise floor in its resolution bandwidth
    const floor = -174 + 10 * log10(obs.em.tsys / 290) + 10 * log10(obs.em.rbw), ems = []; let snrE = 0;
    for (const e of obj.emitters) {
      const on = e.when === 'always' || (e.when === 'thrust' && th > 0.05) || (e.when === 'ping' && obj.ping) || (e.when === 'lock' && obj.lock) || (e.when === 'talk' && obj.talk); if (!on || !blk) continue;
      const p = e.pDbm + (e.when === 'thrust' ? 10 * log10(Math.min(1, th)) : 0) + obs.em.gainDb - 20 * log10(g.d) - 20 * log10(e.f) + 147.55 - Math.max(0, 10 * log10(e.bw / obs.em.rbw));
      const s = Math.pow(10, (p - floor) / 10) * Math.sqrt(e.duty); ems.push({ cat: e.cat, snr: s, doppler: e.f * g.vr / C, f: e.f }); snrE = Math.max(snrE, s);
    }
    return { geom: g, thermal: { eL, eM, snrL, snrM, snr: Math.max(snrL, snrM), burn: th > 0 && PM / d2 / obs.thermal.neiM >= 2 }, optical: { flux: fO, snr: snrO, burn: plv / obs.optical.nef >= 2 }, em: { emitters: ems, snr: snrE },
      snr: { thermal: Math.max(snrL, snrM), optical: snrO, em: snrE } };
  }
  // the noise-free features a perfect instrument would report for this object (used to build the type templates)
  function trueFeatures(obj) { let EL = 0, EM = 0; for (const q of partsOf(obj)) { EL += q.eps * q.A * LL(q.T); EM += q.eps * q.A * LM(q.T); } const T = tempFromRatio(EM / EL); return { logT: log10(T), logA: log10(EL / LL(T)), glint: obj.spec }; }

  // ---- Layer 4a: types. Means come from the presets through the same physics; spreads and behaviour odds are set here.
  const TYPES = {
    rock: { sd: { logT: 0.15, logA: 1.2, glint: 0.04 }, pBurn: 1e-4, pEmit: 1e-4, natural: true },
    debris: { sd: { logT: 0.15, logA: 0.45, glint: 0.2 }, pBurn: 1e-4, pEmit: 1e-4, natural: true },
    decoy: { sd: { logT: 0.10, logA: 0.3, glint: 0.2 }, pBurn: 0.5, pEmit: 0.4 },
    stealth: { sd: { logT: 0.12, logA: 0.45, glint: 0.2 }, pBurn: 0.5, pEmit: 0.5, warship: true },
    destroyer: { sd: { logT: 0.06, logA: 0.12, glint: 0.2 }, pBurn: 0.5, pEmit: 0.5, warship: true },
    cruiser: { sd: { logT: 0.06, logA: 0.12, glint: 0.2 }, pBurn: 0.5, pEmit: 0.5, warship: true },
    battleship: { sd: { logT: 0.06, logA: 0.12, glint: 0.2 }, pBurn: 0.5, pEmit: 0.5, warship: true } };
  for (const k in TYPES) TYPES[k].mean = trueFeatures(makeObject(k));
  const RULES = { on: 1.5, off: 0.8, strong: 8, triageT: 20, bg: 0.25, featRate: 0.125, idThr: 0.9, idHold: 45, loseT: 120, tau: 90, posRef: 3.0e5, velRef: 2000, lockOn: 0.8, lockWork: 0.3, aMax: 30 };

  // ---- Layer 5: the contact file
  function newFile(id, seed) {
    let s = (seed == null ? 12345 + id * 7919 : seed) >>> 0; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, gz = () => Math.sqrt(-2 * Math.log(Math.max(1e-12, r()))) * Math.cos(6.283185307 * r());
    return { id, stage: 1, phase: 'sweep', triage: 0, outcome: null, seen: false, firstT: null, lastT: null, t: 0,
      feat: { logT: { m: 0, w: 0 }, logAd: { m: 0, w: 0 }, glint: { m: 0, w: 0 } }, burnSec: 0, emitSec: {}, events: [],
      w: { brg: 0, rng: 0, vr: 0 }, z: { brg: gz(), rng: gz(), vr: gz(), vt: gz() }, pinged: 0, id_: null, trk: null, bands: { thermal: 0, optical: 0, em: 0 }, _g: gz };
  }
  const acc = (f, x, w) => { if (!(w > 0)) return; f.m = (f.m * f.w + x * w) / (f.w + w); f.w += w; };
  function update(file, obj, obs, dt, opts) {
    opts = opts || {}; const sg = signal(obj, obs, opts.env), g = sg.geom, R = RULES, gz = file._g, skill = opts.skill == null ? 1 : opts.skill, att = opts.focus ? 1 : R.bg;
    const k = b => skill * (obs.modules[b] || 1) * att, kf = b => k(b) * R.featRate;   // interpretation rate per band: officer x instrument module x attention
    file.t += dt; file.bands = { thermal: sg.snr.thermal, optical: sg.snr.optical, em: sg.snr.em };
    const top = Math.max(sg.snr.thermal, sg.snr.optical, sg.snr.em), was = file.seen; file.seen = top >= R.on || (was && top >= R.off);
    const ev = (type, data) => file.events.push(Object.assign({ t: file.t, type }, data));
    // ageing: every track precision decays; with no signal nothing replaces it
    const dec = Math.exp(-dt / R.tau); file.w.brg *= dec; file.w.rng *= dec; file.w.vr *= dec;
    if (file.seen) {
      if (file.stage === 1) { file.stage = 2; file.phase = 'anomaly'; file.firstT = file.t; ev('anomaly', { band: BANDS.reduce((m, b) => sg.snr[b] > sg.snr[m] ? b : m, 'thermal') }); }
      file.lastT = file.t;
      // triage: a quick pass on standard sensing; a strong reading expedites it
      if (file.stage === 2) { file.triage += dt * skill * Math.min(1, top / R.strong + 0.25) / R.triageT; if (top >= R.strong) file.triage = 1;
        if (file.triage >= 1) { file.stage = 3; file.phase = 'classify'; file.outcome = top >= R.strong ? 'expedite' : 'investigate'; ev('triaged', { outcome: file.outcome }); } }
      // Layer 3: feature looks. One-second error falls with signal-to-noise; precision gained = rate x dt / error^2
      const sT = Math.min(sg.thermal.snrL, Math.max(sg.thermal.snrM, 0.3 * sg.thermal.snrL));
      if (sT > 0.3 && !sg.thermal.burn) { const T = tempFromRatio(Math.max(1e-12, sg.thermal.eM / Math.max(1e-30, sg.thermal.eL))), e1 = Math.max(1.2 / sT, 0.3), w = kf('thermal') * dt / (e1 * e1); acc(file.feat.logT, log10(T) + gz() * e1 / Math.sqrt(Math.max(1e-6, kf('thermal') * dt)), w);
        const e2 = Math.max(1.6 / Math.max(0.3, sg.thermal.snrL), 0.3), w2 = kf('thermal') * dt / (e2 * e2); acc(file.feat.logAd, log10(sg.thermal.eL / LL(T)) + gz() * e2 / Math.sqrt(Math.max(1e-6, kf('thermal') * dt)), w2); }
      if (sg.optical.snr > 0.5 && !sg.optical.burn) { const e = Math.max(4 / sg.optical.snr, 0.3), w = kf('optical') * dt / (e * e); acc(file.feat.glint, obj.spec + gz() * e / Math.sqrt(Math.max(1e-6, kf("optical") * dt)), w); }
      if (sg.thermal.burn || sg.optical.burn) { const b0 = file.burnSec; file.burnSec += dt * Math.max(k('thermal'), k('optical')) / att; if (b0 < 3 && file.burnSec >= 3) ev('burn', {}); }
      for (const e of sg.em.emitters) if (e.snr >= R.on) { const c0 = file.emitSec[e.cat] || 0, c1 = c0 + dt * k('em') / att; file.emitSec[e.cat] = c1; if (c0 < 2 && c1 >= 2) ev('emitter', { cat: e.cat }); }
      // track looks: bearing from the sharpest band; range from the hull baseline plus our own cross-range motion; closing speed from Doppler when something emits
      let wb = 0; for (const b of BANDS) if (sg.snr[b] > 0.5) { const e = obs[b].res * Math.max(1 / sg.snr[b], 0.25); wb += k(b) / (e * e); } file.w.brg += wb * dt;
      const sb1 = wb > 0 ? 1 / Math.sqrt(wb) : 1, B = obs.hull + Math.abs(g.vt) * 30 * (obs.baseK || 1), er = g.d * g.d * sb1 / B; file.w.rng += dt / (er * er);
      const dop = sg.em.emitters.reduce((m, e) => e.snr > (m ? m.snr : R.on) ? e : m, null); if (dop) { const e = 8 / Math.sqrt(dop.snr); file.w.vr += k('em') * dt / (e * e); }
    } else if (file.stage >= 2 && file.stage < 4 && file.lastT != null && file.t - file.lastT > R.loseT) { file.stage = 1; file.phase = 'sweep'; file.triage = 0; ev('faded', {}); }
    if (opts.ping && g.d <= obs.em.pingRange && !(opts.env && opts.env.blocked)) { file.w.rng = Math.max(file.w.rng, 1 / (500 * 500)); file.w.brg = Math.max(file.w.brg, 1 / (1e-4 * 1e-4)); file.pinged = file.t; if (file.stage === 1) { file.stage = 2; file.phase = 'anomaly'; file.firstT = file.t; file.seen = true; file.lastT = file.t; ev('anomaly', { band: 'em' }); } }
    file.id_ = identify(file, g.d); file.trk = track(file, g);
    file.idHeld = file.stage === 3 && file.id_.conf >= R.idThr ? (file.idHeld || 0) + dt : 0;   // the call has to hold, not flicker past the line
    if (file.stage === 3 && file.idHeld >= R.idHold) { file.stage = 4; file.phase = 'identified'; ev('identified', { type: file.id_.type, conf: file.id_.conf }); }
    return file;
  }
  // ---- Layer 4b: identification confidence from the accumulated features (range error widens the size estimate)
  function identify(file, dTrue) {
    const f = file.feat, srr = file.w.rng > 0 && dTrue ? Math.min(3, 1 / Math.sqrt(file.w.rng) / dTrue) : 3, lp = {}; let mx = -1e9;
    const rEst = dTrue ? dTrue * Math.max(0.2, 1 + file.z.rng * Math.min(0.8, srr)) : 0, anyEmit = Object.keys(file.emitSec).some(c => file.emitSec[c] >= 2 && c !== 'none');
    for (const tk in TYPES) { const t = TYPES[tk]; let l = 0;
      if (f.logT.w > 0) { const v = t.sd.logT * t.sd.logT + 1 / f.logT.w; l += -0.5 * (f.logT.m - t.mean.logT) ** 2 / v - 0.5 * Math.log(v); }
      if (f.logAd.w > 0 && srr < 1 && rEst > 0) { const a = f.logAd.m + 2 * log10(rEst), v = t.sd.logA * t.sd.logA + 1 / f.logAd.w + (0.87 * srr) ** 2; l += -0.5 * (a - t.mean.logA) ** 2 / v - 0.5 * Math.log(v); }
      if (f.glint.w > 0) { const v = t.sd.glint * t.sd.glint + 1 / f.glint.w; l += -0.5 * (f.glint.m - t.mean.glint) ** 2 / v - 0.5 * Math.log(v); }
      if (file.burnSec >= 3) l += Math.log(t.pBurn); if (anyEmit) l += Math.log(t.pEmit);
      lp[tk] = l; mx = Math.max(mx, l); }
    let z = 0; for (const tk in lp) { lp[tk] = Math.exp(lp[tk] - mx); z += lp[tk]; } let best = null; for (const tk in lp) { lp[tk] /= z; if (!best || lp[tk] > lp[best]) best = tk; }
    const have = f.logT.w > 0 || f.glint.w > 0 || file.burnSec >= 3 || anyEmit; let war = 0, nat = 0; for (const tk in lp) { if (TYPES[tk].warship) war += lp[tk]; if (TYPES[tk].natural) nat += lp[tk]; }
    return { type: have ? best : null, conf: have ? lp[best] : 0, probs: lp, warship: have ? war : 0, natural: have ? nat : 0 };
  }
  // ---- Layer 4c: track confidence and the estimate the displays draw (truth plus an error that shrinks as precision grows)
  function track(file, g) {
    const R = RULES, sb = file.w.brg > 0 ? 1 / Math.sqrt(file.w.brg) : Math.PI, sr = file.w.rng > 0 ? Math.min(g.d * 3, 1 / Math.sqrt(file.w.rng)) : null;
    const svr = file.w.vr > 0 ? 1 / Math.sqrt(file.w.vr) : (sr != null ? sr / R.tau : null), svt = sr != null ? g.d * sb * 2 / R.tau + Math.abs(g.vt) * Math.min(1, sr / g.d) : null;
    const sp = sr != null ? Math.hypot(sr, g.d * Math.min(sb, 1)) : null, sv = svr != null && svt != null ? Math.hypot(svr, svt) : null;
    const conf = sp == null || sv == null ? 0 : 1 / (1 + (sp / R.posRef) ** 2 + (sv / R.velRef) ** 2);
    const brg = g.brg + file.z.brg * Math.min(sb, 1), rng = sr != null ? Math.max(1, g.d + file.z.rng * sr) : null;
    return { conf, lock: conf >= R.lockOn ? 'locked' : conf >= R.lockWork ? 'working' : 'none', bearing: brg, bearingErr: sb, range: rng, rangeErr: sr, posErr: sp, velErr: sv,
      vr: svr != null ? g.vr + file.z.vr * svr : null, vt: svt != null ? g.vt + file.z.vt * svt : null, age: file.lastT == null ? null : file.t - file.lastT };
  }
  const API = { BANDS, PRESETS, EMIT, TYPES, RULES, OBSERVER, makeObject, makeObserver, signal, trueFeatures, newFile, update, identify, track, bandRadiance, tempFromRatio, DIST_SCALE: 3e5 };
  root.SensorChain = API; if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
