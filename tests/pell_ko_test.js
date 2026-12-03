// Pell (the ship's AI) reports blackouts, grey-outs and recoveries, and never blacks out itself. node tests/pell_ko_test.js
const E = require('../web/ship3d_babylon/hunt/hunt_rt_engine.js'); let bad = 0; const chk = (m, c) => { console.log(c ? 'ok   ' : 'FAIL ', m); if (!c) bad++; };
const SPM = E.RULES.secPerMin, run = (s, secs, dt = 0.25) => { for (let t = 0; t < secs && !s.over; t += dt) E.tick(s, dt / SPM); };
const calm = seed => E.newHunt(seed, { nreal: 1, entry: 'standard', braceAuto: 'off' });
const pell = s => s.log.filter(l => l.who === 'Pell').map(l => l.text);
{ const s = calm(6); E.forceLoad(s, 6, 1.4); run(s, 2); const lines = pell(s), ko = E.gState(s).filter(x => x.ko).map(x => x.officer);
  console.log('      ' + lines.join(' / '));
  chk('a 6 g burn: Pell warns of greying out before anyone goes under', lines.some(t => /greying|fading|vision/.test(t)));
  chk('Pell names everyone who blacked out (' + ko.join(', ') + '), in as few lines as it can', ko.length >= 3 && ko.every(n => lines.some(t => t.includes(n) && /out|under|Lost/.test(t))) && lines.filter(t => /blacked|gone under|Lost/i.test(t)).length < ko.length);
  chk('Pell is not crew: it has no g tolerance and cannot black out', !E.gState(s).some(x => x.officer === 'Pell'));
  run(s, 60); const after = pell(s); console.log('      ' + after.slice(lines.length).join(' / '));
  chk('Pell reports them coming round', ko.every(n => after.slice(lines.length).some(t => t.includes(n) && /round|back|awake/.test(t)))); }
if (bad) { console.log('PELL KO FAILED'); process.exit(1); } console.log('ALL OK (pell ko)');
