// The sensor chain wired into the hunt engine behind RULES.chain (Dave, 2026-12-02)
const E = require('../web/ship3d_babylon/hunt/hunt_rt_engine.js');
let fails = 0; const chk = (n, ok, x) => { console.log((ok ? 'ok    ' : 'FAIL  ') + n + (x != null ? '  [' + x + ']' : '')); if (!ok) fails++; };
const mins = (s, m) => { for (let i = 0; i < m * 20; i++) E.tick(s, 0.05); };
{ E.P.chain = 0; const s = E.newHunt(11, {}); mins(s, 2); chk('switch off: no contact files, the old game is untouched', s.an.every(a => !a.cf) && E.chainFile(s, 0) === null); }
E.P.chain = 1;
{ const s = E.newHunt(11, {}); mins(s, 12); const v = s.an.map(a => E.chainFile(s, a.id)), ev = s.evts.filter(e => e.type === 'chain_stage');
  chk('every contact has a file with a stage from 1 to 4', v.every(c => c && c.stage >= 1 && c.stage <= 4));
  chk('stage changes are announced as engine events', ev.length >= 4 && ev.every(e => e.data.stage !== e.data.from));
  const real = s.an.filter(a => a.kind === 'real'), id4 = real.filter(a => E.chainFile(s, a.id).stage === 4);
  chk('warships in view are identified by class from physics, not from a label', id4.length >= 1 && id4.every(a => E.chainFile(s, a.id).type === a.load.cls), id4.map(a => E.chainFile(s, a.id).type).join(' '));
  chk('lures come out as decoys', s.an.filter(a => a.kind === 'lure' && E.chainFile(s, a.id).stage === 4).every(a => E.chainFile(s, a.id).type === 'decoy'));
  chk('sitting still: identified contacts are not locked', s.an.filter(a => E.chainFile(s, a.id).stage === 4).every(a => E.chainFile(s, a.id).lock !== 'locked'));
  chk('the shown list is the contacts at stage 2 and up', E.shownAn(s).length === v.filter(c => c.stage >= 2).length);
  chk('each hunter keeps a file on us with the same code', real.every(a => { const t = E.chainThem(s, a.id); return t && t.stage >= 1; }), real.map(a => E.chainThem(s, a.id).stage).join(' '));
  const far = s.an.find(a => E.chainFile(s, a.id).stage >= 3 && E.chainFile(s, a.id).lock === 'none' && a.state === 'open');
  if (far) { const before = E.chainFile(s, far.id).rangeErrKm; s.pingCd = 0; s.quietUntil = 0; E.pingContact(s, far.id); mins(s, 0.1); const after = E.chainFile(s, far.id); chk('a ping tightens the range at once', after.rangeErrKm < 0.1 && after.rangeErrKm < before, before.toFixed(1) + ' km -> ' + after.rangeErrKm.toFixed(3) + ' km'); } else chk('a ping tightens the range at once', false, 'no unlocked contact to ping');
  const sum = E.chainSummary(s); chk('summary counts every contact once', sum.byStage[1] + sum.byStage[2] + sum.byStage[3] + sum.byStage[4] === s.an.length, JSON.stringify(sum.byStage)); }
{ const a = E.newHunt(7, {}), b = E.newHunt(7, {}); mins(a, 5); mins(b, 5); chk('same seed, same files', JSON.stringify(a.an.map(x => E.chainFile(a, x.id))) === JSON.stringify(b.an.map(x => E.chainFile(b, x.id)))); }
E.P.chain = 0; console.log(fails ? 'CHAIN WIRING FAILED' : 'ALL OK (chain wiring)'); process.exit(fails ? 1 : 0);
