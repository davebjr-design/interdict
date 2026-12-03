// Signatures after the 2026-12-03 rework: no reactor band, coatings and scars, sunlight on a black hull. node tests/signature_test.js
const E = require('../web/ship3d_babylon/hunt/hunt_rt_engine.js');
E.P.secPerMin = 16; E.RULES.visTier = 1; E.RULES.triage = 1; E.RULES.precharge = 1; E.RULES.tubeKinds = 1;
let bad = 0; const chk = (m, c) => { console.log(c ? 'ok   ' : 'FAIL ', m); if (!c) bad++; };
const s = E.newHunt(7, { entry: 'standard' }); for (let i = 0; i < 20; i++) E.tick(s, 0.05);
const a = s.an.find(x => x.kind === 'real');
chk('three bands: heat, EM, optical', E.CATS.join() === 'thermal,em,optical');
chk('a coated warship reflects almost nothing', E.reflOf(a) < 0.1);
a.scar = 0.5; chk('a scarred coating reflects', E.reflOf(a) > 0.4); a.scar = 0;
chk('a battleship is bare metal', E.reflOf({ kind: 'real', load: { cls: 'battleship' } }) >= 0.5);
chk('civilian ships are bare metal', E.reflOf({ kind: 'friend' }) >= 0.5);
const o0 = E.ourSigCat(s, 'optical'); E.scarUs(s, 30); const o1 = E.ourSigCat(s, 'optical');
chk(`a hit scars our coating and raises our optical signature (${o0.toFixed(2)} -> ${o1.toFixed(2)})`, s.scar > 0.3 && o1 > o0 + 0.2 && s.log.some(l => /stripped stealth coating/.test(l.text)));
const sc = s.scar; for (let i = 0; i < 100; i++) E.tick(s, 0.05); chk('damage control patches scars when nothing is incoming', s.scar < sc);
s.sunFlux = 1; const sun = E.exposure(s).parts.find(p => p.k === 'sun'); s.sunFlux = 0; const dark = E.exposure(s).parts.find(p => p.k === 'sun');
chk('sunlight soaked by the black hull adds heat (and IR); none in the dark', sun && sun.v > 0 && dark && dark.v === 0);
s.sunFlux = 1; const moon = { kind: 'planet', x: s.player.x - 30, y: s.player.y, r: 10 }; s.bodies.push(moon); s.sunDir = Math.PI;
chk('a planet between us and the sun is shade', E.illum(s, s.player) === 0); s.bodies.pop();
console.log(bad ? `${bad} FAILED` : 'ALL OK'); process.exit(bad ? 1 : 0);
