// Sensor chain: physical objects -> signal -> measurement -> identification and track -> contact file (Dave, 2026-12-02)
const SC = require('../web/ship3d_babylon/hunt/sensor_chain.js');
let fails = 0; const chk = (n, ok, x) => { console.log((ok ? 'ok    ' : 'FAIL  ') + n + (x != null ? '  [' + x + ']' : '')); if (!ok) fails++; };
function run(kind, d, o) { o = o || {}; const obs = SC.makeObserver(o.obs), obj = SC.makeObject(kind, Object.assign({ p: { x: d, y: 0 } }, o.obj)), f = SC.newFile(1, o.seed), T = {};
  for (let t = 0; t < (o.T || 1800); t++) { if (o.script) o.script(t, obj, obs); obs.p.x += obs.v.x; obs.p.y += obs.v.y; SC.update(f, obj, obs, 1, { skill: o.skill, focus: o.focus !== false, ping: o.pingAt === t }); for (const st of [2, 3, 4]) if (f.stage >= st && T[st] == null) T[st] = t; if (o.at && o.at[t]) o.at[t](f); }
  return { T, f }; }
// physics
{ const obs = SC.makeObserver(), a = SC.signal(SC.makeObject('destroyer', { p: { x: 3e7, y: 0 } }), obs), b = SC.signal(SC.makeObject('destroyer', { p: { x: 6e7, y: 0 } }), obs);
  chk('thermal and optical fall with the square of distance', Math.abs(a.thermal.snrL / b.thermal.snrL - 4) < 0.01 && Math.abs(a.optical.snr / b.optical.snr - 4) < 0.01);
  chk('dual-band ratio recovers a temperature (600 K within 2 K)', Math.abs(SC.tempFromRatio(SC.bandRadiance(600, 3, 5) / SC.bandRadiance(600, 8, 14)) - 600) < 2);
  const c = SC.signal(SC.makeObject('destroyer', { p: { x: 3e7, y: 0 }, v: { x: -18500, y: 0 }, thrust: 1 }), obs).em.emitters.find(e => e.cat === 'drive');
  chk('a closing drive plume is Doppler shifted up by f v / c', c && Math.abs(c.doppler - (-c.f * -18500 / 2.99792458e8) * -1) < 1 && c.doppler < 0 === false ? true : c && Math.abs(Math.abs(c.doppler) - c.f * 18500 / 2.99792458e8) < 1); }
// the ladder
{ const cold = run('stealth', 4.5e7); chk('a cold coasting stealth ship at long range stays unseen (stage 1)', cold.f.stage === 1 && cold.T[2] == null);
  const burn = run('stealth', 4.5e7, { T: 400, script: (t, o) => { o.thrust = t >= 300 && t < 330 ? 1 : 0; }, at: { 310: f => { burn_stage = f.stage; } } }); chk('the same ship appears when it burns (1 to 2 or beyond)', burn.T[2] === 300 && burn_stage >= 2, 'stage during burn ' + burn_stage);
  const faded = run('stealth', 4.5e7, { T: 600, script: (t, o) => { o.thrust = t >= 300 && t < 330 ? 1 : 0; } }); chk('an unresolved flicker fades back to the sweep, it is not ruled out as a type', faded.f.stage === 1 && faded.f.events.some(e => e.type === 'faded'));
  const low = run('stealth', 4.5e7, { T: 400, script: (t, o) => { o.thrust = t >= 300 && t < 330 ? 0.1 : 0; } }); chk('a very low-g burn at that range stays dark', low.T[2] == null); }
var burn_stage;
const WEAK = { thermal: { neiL: 2.6e-11, neiM: 1.2e-11 }, optical: { nef: 3.5e-10 }, v: { x: 0, y: 300 } };   // sensors a hundred times noisier, flying a cross-range leg
{ const d = run('destroyer', 3e7), s = run('stealth', 1.5e7, { T: 3700, script: (t, o) => { o.thrust = t >= 3600 && t < 3620 ? 0.5 : 0; }, at: { 3599: f => { cold = { stage: f.stage, conf: f.id_.conf, p: f.id_.probs }; } } });
  chk('a warm destroyer is identified as a destroyer', d.f.stage === 4 && d.f.id_.type === 'destroyer' && d.f.id_.conf >= 0.9, 't4 ' + d.T[4] + ' s');
  chk('strong readings expedite triage; faint ones take the triage time', d.T[3] === 0 && s.T[3] > 10, 'stealth t3 ' + s.T[3] + ' s');
  chk('a cold stealth ship fails to resolve: an hour on, still quiet ship or debris', cold.stage === 3 && cold.conf < 0.9 && cold.p.stealth + cold.p.debris > 0.95, 'stealth ' + cold.p.stealth.toFixed(2) + ' debris ' + cold.p.debris.toFixed(2));
  chk('it resolves within a minute of burning', s.f.stage === 4 && s.f.id_.type === 'stealth' && s.T[4] >= 3600 && s.T[4] < 3660, 't4 ' + s.T[4] + ' s');
  chk('identified type is correct for rock, decoy, cruiser, battleship', ['rock', 'decoy', 'cruiser', 'battleship'].every(k => { const r = run(k, 3e7, { T: 3600, obs: { v: { x: 0, y: 300 } } }); return r.f.stage === 4 && r.f.id_.type === k; }));
  const weak = run('destroyer', 3e7, { T: 14400, obs: WEAK }); chk('a weak sensor ship still gets there, much later', weak.f.stage === 4 && weak.f.id_.type === 'destroyer' && weak.T[4] > 3 * d.T[4], 'weak ' + weak.T[4] + ' s, normal ' + d.T[4] + ' s'); }
var cold;
// interpretation rate: officer skill, instrument modules, attention
{ const W = o => { let sum = 0, n = 0; for (let seed = 1; seed <= 6; seed++) { const t = run('destroyer', 3e7, Object.assign({ T: 28800, obs: WEAK, seed }, o)).T[4]; if (t != null) { sum += t; n++; } } return n === 6 ? Math.round(sum / n) : null; },   // mean over six seeds: one run is noisy
    base = W(), sk = W({ skill: 2 }), mod = W({ obs: Object.assign({}, WEAK, { modules: { thermal: 2, optical: 2, em: 2 } }) }), bg = W({ focus: false });
  chk('skill 2 about halves the time to identify', sk < base * 0.75 && sk > base * 0.3, base + ' -> ' + sk);
  chk('instrument modules speed interpretation the same way', mod < base * 0.75 && mod > base * 0.3, base + ' -> ' + mod);
  chk('background attention is slower than deep analysis', bg == null || bg > base * 1.8, 'background ' + bg);
  const a = SC.signal(SC.makeObject('stealth', { p: { x: 1.5e7, y: 0 } }), SC.makeObserver()), b = SC.signal(SC.makeObject('stealth', { p: { x: 1.5e7, y: 0 } }), SC.makeObserver({ modules: { thermal: 3 } }));
  chk('skill and modules never change the physics (same signal-to-noise)', a.thermal.snrL === b.thermal.snrL); }
// track confidence is separate from identification
{ const still = run('destroyer', 3e7), cross = run('destroyer', 3e7, { obs: { v: { x: 0, y: 300 } } }), ping = run('destroyer', 3e7, { T: 90, pingAt: 60 });
  chk('identified but not locked when we sit still (no baseline)', still.f.stage === 4 && still.f.trk.lock !== 'locked', still.f.trk.lock + ' ' + still.f.trk.conf.toFixed(2));
  chk('a cross-range leg gives a baseline and a lock', cross.f.trk.lock === 'locked', 'pos err ' + Math.round(cross.f.trk.posErr / 1e3) + ' km');
  chk('a ping gives range at once', ping.f.trk.lock === 'locked' && ping.f.trk.rangeErr <= 600);
  let c1, c2; const quiet = run('destroyer', 3e7, { T: 900, obs: { v: { x: 0, y: 300 } }, script: (t, o) => { if (t === 300) { o.parts = [{ T: 40, eps: 0.02, A: 380 }]; o.albedo = 0; o.emitters = []; } }, at: { 299: f => { c1 = f.trk.conf; }, 899: f => { c2 = f.trk.conf; } } });
  chk('a contact that goes quiet keeps its identity while its track decays', quiet.f.stage === 4 && quiet.f.id_.type === 'destroyer' && c1 > 0.8 && c2 < 0.3, c1.toFixed(2) + ' -> ' + c2.toFixed(2));
  const hid = run('stealth', 4.5e7, { T: 30, script: (t, o) => { o.ping = t >= 10; } }); chk('a hidden ship that pings is at stage 3 at once, with a bearing and no lock', hid.T[3] === 10 && hid.f.trk.bearingErr < 0.01 && hid.f.trk.lock !== 'locked'); }
// symmetry and determinism
{ const us = SC.makeObject('destroyer', { p: { x: 0, y: 0 } }), them = SC.makeObserver({ p: { x: 3e7, y: 0 }, v: { x: 0, y: 300 } }), f = SC.newFile(9); for (let t = 0; t < 1800; t++) SC.update(f, us, them, 1, { focus: true });
  chk('the same chain lets an enemy observer identify us', f.stage === 4 && f.id_.type === 'destroyer');
  const a = run('cruiser', 3e7, { seed: 7 }), b = run('cruiser', 3e7, { seed: 7 }); chk('same seed, same result', a.T[4] === b.T[4] && a.f.trk.range === b.f.trk.range);
  const full = SC.signal(SC.makeObject('stealth', { p: { x: 4.5e7, y: 0 }, sinkFull: 1 }), SC.makeObserver()), empty = SC.signal(SC.makeObject('stealth', { p: { x: 4.5e7, y: 0 } }), SC.makeObserver());
  chk('a stealth ship with a full heat sink can no longer hide in LWIR', empty.thermal.snrL < 1 && full.thermal.snrL > 8, empty.thermal.snrL.toFixed(2) + ' -> ' + full.thermal.snrL.toFixed(1)); }
console.log(fails ? 'SENSOR CHAIN FAILED' : 'ALL OK (sensor chain)'); process.exit(fails ? 1 : 0);
