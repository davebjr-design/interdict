// Triage T1-T4 (Dave, 2026-12-03; docs/triage-and-classify-flow.md). node tests/triage_test.js
const E = require('../web/ship3d_babylon/hunt/hunt_rt_engine.js'), AD = require('../web/ship3d_babylon/hunt/station_adapter.js');
E.P.secPerMin = 16; E.RULES.visTier = 1; E.RULES.precharge = 1; E.RULES.tubeKinds = 1; E.RULES.triage = 1;
let bad = 0; const chk = (m, c) => { console.log(c ? 'ok   ' : 'FAIL ', m); if (!c) bad++; };
const run = (s, secs, A, f) => { for (let t = 0; t < secs; t += 0.25) { E.tick(s, 0.25 / 16); if (A) A.update(s, 0.25); if (f) f(s); } };

{ // the home sandbox: thirteen glints and a satellite burst flicker; none of them may reach the displays
  const s = E.newSandbox(11); let changes = 0, prev = null; run(s, 600, null, s => { const k = s.an.filter(a => E.isShown(a, s)).map(a => a.id).join(','); if (k !== prev) { changes++; prev = k; } });
  const ghosts = s.an.filter(a => a.kind === 'ghost');
  chk('every intermittent natural signal is ruled out', ghosts.every(a => a.tri && a.tri.st === -1));
  chk('no ruled-out contact is shown on the displays', ghosts.every(a => !E.isShown(a, s)));
  chk('decoys pass triage to classify (they mimic ships)', s.an.filter(a => a.kind === 'lure').every(a => a.tri.st === 3 && E.isShown(a, s)));
  chk(`the shown set is steady: changed ${changes} time(s) in ten minutes (was dozens of flashes a minute)`, changes <= 3);
  chk('one triage report, spoken by Quill', s.log.filter(l => /^Triage complete\./.test(l.text) && l.who === 'Quill').length === 1);
  const v = E.triageView(s); chk('the view folds the rule-outs and lists the survivors', v.ruledOut.length === ghosts.length && v.survivors.length === s.an.length - ghosts.length && !v.running);
  chk('a survivor with no reads sits at the 60% triage limit', v.survivors.some(x => x.stage === 3 && x.pct === 60 && /^NEEDS CLASSIFY 60%$/.test(x.label)));
}
{ // a hunt: survivors stay on the board, a lost signal becomes a last-known position
  const s = E.newHunt(7, { entry: 'standard', friendly: true }), A = AD.create({ engine: E, seed: 7, command: 'tight', preset: 'ambush' }); const raised = [], tx = e => e.call.text || e.call.line || '';
  for (let t = 0; t < 120; t += 0.25) { E.tick(s, 0.25 / 16); const o = A.update(s, 0.25); for (const e of (o && o.events) || o || []) if (e.call) raised.push(e); }
  chk('the report is a spoken call, each rule-out a logged one', raised.some(e => e.type === 'raise' && /^Triage complete/.test(tx(e))) && raised.filter(e => / ruled out: /.test(tx(e))).every(e => e.call.state === 'logged'));
  chk('the triage report is not mistaken for a ping alert', !raised.some(e => /just pinged/.test(tx(e))));
  const a = s.an.find(x => x.tri && x.tri.st >= 3 && x.kind === 'lure'); a.lk = { x: 1, y: 2, t: s.t }; a.seen = 'unseen';
  chk('a survivor with no signal stays shown, at its last-known position', E.isShown(a, s) && E.displayPos(s, a).x === 1);
}
{ // the sensor station sees everything; the main viewer only T3 and up; tactical T4 or sent from sensors
  const s = E.newSandbox(11); run(s, 60); const out = s.an.find(a => a.tri && a.tri.st === -1), lure = s.an.find(a => a.kind === 'lure');
  chk('a ruled-out signal is still on the sensor station (isSensed), not on the main viewer', E.isSensed(out, s) && !E.isShown(out, s));
  chk('a classify contact is not on tactical until sent', !E.onTac(lure, s)); lure.toTac = true; chk('sent to tactical from sensors, it is on tactical', E.onTac(lure, s));
  out.toTac = true; chk('a ruled-out contact cannot be on tactical', !E.onTac(out, s)); }
{ // switch off: the old behaviour
  E.RULES.triage = 0; const s = E.newSandbox(11); run(s, 60); chk('RULES.triage 0: no triage state is kept', s.an.every(a => !a.tri)); E.RULES.triage = 1; }
console.log(bad ? `${bad} FAILED` : 'ALL OK'); process.exit(bad ? 1 : 0);
