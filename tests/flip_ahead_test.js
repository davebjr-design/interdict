// flipAhead: the live flip countdown the CIC shows (any rotation, gentle or hard). node tests/flip_ahead_test.js
const E = require('../web/ship3d_babylon/hunt/hunt_rt_engine.js'), AD = require('../web/ship3d_babylon/hunt/station_adapter.js'), St = require('../web/ship3d_babylon/hunt/station_model.js');
let bad = 0; const chk = (m, c, x) => { console.log(c ? 'ok   ' : 'FAIL ', m, c ? '' : (x || '')); if (!c) bad++; };
const SPM = E.RULES.secPerMin;
const start = seed => { const s = E.newHunt(seed, { nreal: 1, entry: 'standard' }), A = AD.create ? AD.create(s, E) : AD.make(s, E); return { s, A }; };
let s, A; try { ({ s, A } = start(14)); } catch (e) { console.log('adapter ctor differs:', e.message); }
const run = (secs, dt = 0.25) => { for (let t = 0; t < secs && !s.over; t += dt) { E.tick(s, dt / SPM); A && A.update(s, dt); } };
const dogleg = () => { const x = s.player.x, y = s.player.y, a = E.P.arena, mx = x < a / 2 ? 1 : -1; return [{ x: x + mx * 25, y, g: 1, flip: 3, speed: 'v1', kind: 'turn' }, { x: x + mx * 5, y, g: 1, flip: 0.25, speed: 'v1', kind: 'stop' }]; };
chk('no route: no flip ahead', E.flipAhead(s, 60) === null);
A.order('helm', 'route', 'Route', { pts: dogleg() });
let first = null, active = null, last = null; for (let t = 0; t < 400 && !s.over; t += 0.25) { run(0.25); const f = E.flipAhead(s, 8); if (f && !f.active && !first) first = Object.assign({ at: t }, f); if (f && f.active && !active) active = Object.assign({ at: t }, f); if (f) last = f; }
chk('a countdown appears inside the 8 s horizon', !!first && first.inSec <= 8 && first.inSec > 0, JSON.stringify(first));
chk('the 3 g flip is flagged as needing a brace and quotes about 3 g', first && first.brace && first.g > 2.5 && first.g < 4, JSON.stringify(first));
chk('then it turns active with time left and a duration', !!active && active.left > 0 && active.dur > 1, JSON.stringify(active));
console.log(bad ? 'FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
