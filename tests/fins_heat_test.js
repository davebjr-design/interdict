// Fin modes and low-level heat (Dave, 2026-12-03). node tests/fins_heat_test.js
const E = require('../web/ship3d_babylon/hunt/hunt_rt_engine.js');
E.P.secPerMin = 16; E.RULES.visTier = 1; E.RULES.triage = 1; E.RULES.precharge = 1; E.RULES.tubeKinds = 1;
let bad = 0; const chk = (m, c) => { console.log(c ? 'ok   ' : 'FAIL ', m); if (!c) bad++; };
const run = (s, secs, f) => { for (let t = 0; t < secs; t += 0.25) { E.tick(s, 0.25 / 16); if (f) f(s); } };
{ const s = E.newSandbox(11); s.sink.h = 0.05; for (const w of s.analysts) E.assign(s, w.id, 5); run(s, 120); const rate = (s.sink.h - 0.05) / 120;
  chk(`scanning fills the sink slowly: full in ${(0.95 / rate / 60).toFixed(1)} min (at least 7)`, 0.95 / rate / 60 >= 7); }
{ const s = E.newSandbox(11); s.sink.h = 0.05; E.setFinMode(s, 'auto'); for (const w of s.analysts) E.assign(s, w.id, 5); let mx = 0, vents = 0, was = false; run(s, 900, s => { mx = Math.max(mx, s.sink.h); if (s.vent.on && !was) vents++; was = s.vent.on; });
  chk(`AUTO holds the sink near 15-20% (max ${(mx * 100).toFixed(0)}%, ${vents} short dumps)`, mx <= 0.23 && vents >= 1 && s.log.some(l => l.kind === 'finauto')); }
{ const s = E.newSandbox(11); s.sink.h = 0.05; E.setFinMode(s, 'combat'); for (const w of s.analysts) E.assign(s, w.id, 5); let vented = false; run(s, 600, s => { if (s.vent.on) vented = true; });
  chk(`COMBAT keeps the fins in (sink ${(s.sink.h * 100).toFixed(0)}%, no vent)`, !vented && s.sink.h > 0.3);
  s.sink.h = 1; run(s, 10); chk('COMBAT: a full sink still forces the fins', s.vent.forced || s.vent.on); }
{ const s = E.newSandbox(11); s.sink.h = 0.19; E.setFinMode(s, 'auto'); run(s, 20); E.setFinMode(s, 'combat'); chk('switching to COMBAT pulls in an auto dump', !s.vent.on); }
console.log(bad ? `${bad} FAILED` : 'ALL OK'); process.exit(bad ? 1 : 0);
