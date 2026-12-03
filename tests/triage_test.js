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
  const v = E.triageView(s); chk('the view folds the rule-outs and lists the survivors', v.ruledOut.length >= ghosts.length && v.ruledOut.length + v.survivors.length === s.an.length && !v.running);
  { const s2 = E.newSandbox(11); run(s2, 30); const v2 = E.triageView(s2); chk('a survivor with no reads sits at the 60% triage limit', v2.survivors.some(x => x.stage === 3 && x.pct === 60 && /^NEEDS CLASSIFY 60%$/.test(x.label))); }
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
{ // a finished classification is spoken (Dave, 2026-12-03)
  const s = E.newSandbox(11); run(s, 40); const a = s.an.find(x => x.kind === 'lure' && x.tri.st === 3); for (const w of s.analysts) E.assign(s, w.id, a.id); run(s, 120);
  chk('Quill reads out the result when a contact is classified', a.tri.st === -1 && /^D/.test(a.tag) && s.log.some(l => l.who === 'Quill' && new RegExp('S' + (a.id + 1) + ' classified: decoy').test(l.text))); }
{ // auto fins trim gently: no signature alarm at 20 percent
  const s = E.newSandbox(11); s.finMode = 'auto'; s.sink.h = 0.19; for (const w of s.analysts) E.assign(s, w.id, 5); let hot = false; run(s, 300, null, s => { if (s.heat === 'hot') hot = true; });
  chk('an auto trim never trips the signature-high alarm', !hot && !s.log.some(l => /Signature high/.test(l.text))); }
{ // the practice drone: identified at triage, lockable, a solution with one press, destroyed, then back
  const s = E.newSandbox(11); run(s, 40); const d = s.an.find(a => a.drone);
  chk('the drone is T-designated and on tactical', /^T\d+$/.test(d.tag) && d.tri.st === 4 && E.isShown(d, s));
  E.lockContact(s, d.id); for (let i = 0; i < 80 && (d.solve || 0) < 1; i++) run(s, 4); chk('a passive lock on a bright target reaches a solution without an analyst', d.solve >= 1 && !E.assisted(s, d));
  for (let i = 0; i < 4; i++) E.setCharge && E.setCharge(s, i, true); run(s, 20); E.fire(s, d.id, null, 0.3, 'he'); for (let i = 0; i < 25 && d.state !== 'disabled'; i++) run(s, 4);
  chk('the salvo destroys it', d.state === 'disabled' && s.log.some(l => /destroyed\. Good shooting/.test(l.text)));
  run(s, 75); chk('a fresh drone comes back', d.state === 'open' && s.log.some(l => /Fresh target drone/.test(l.text))); }
{ // the decoy tell and the signature call
  const s = E.newSandbox(11); run(s, 40); const a = s.an.find(x => x.kind === 'lure' && x.tri.st === 3); for (const w of s.analysts) E.assign(s, w.id, a.id); run(s, 120);
  chk('the decoy tell is spoken before the decoy call', a.decoyTell && /^D\d+$/.test(a.tag) && s.log.findIndex(l => /Synthetic emitter/.test(l.text)) < s.log.findIndex(l => /classified: decoy/.test(l.text)));
  chk('sigCauses names what is raising the signature', (() => { s.pd = 'active'; const c = E.sigCauses(s); s.pd = 'armed'; return c.includes('point defence radars'); })()); }
{ // a weak passive lock prompts Dace's decision; 'assist' puts sensors on it and halves the time
  const AD2 = require('../web/ship3d_babylon/hunt/station_adapter.js'); const s = E.newSandbox(11), A = AD2.create({ engine: E, seed: 7, command: 'tight', preset: 'ambush' }); const calls = [];
  const go = secs => { for (let t = 0; t < secs; t += 0.25) { E.tick(s, 0.25 / 16); const o = A.update(s, 0.25); for (const e of (o && o.events) || o || []) if (e.type === 'raise' && e.call) calls.push(e.call); } };
  go(40); for (const w of s.analysts) w.task = null; const lure = s.an.find(a => a.kind === 'lure'); A.order('fire', 'track', 'Lock', { id: lure.id }); go(3);
  chk('a weak lock raises Dace\'s call with Sensors assist / Hold passive', calls.some(c => c.row === 'W10' && /weak|cannot hold|slow lock/.test(c.line) && c.opts.map(o => o.label).join('|') === 'Sensors assist|Hold passive'));
  { const s2 = E.newSandbox(11), A2 = AD2.create({ engine: E, seed: 7, command: 'tight', preset: 'ambush' }), go2 = x => { for (let t = 0; t < x; t += 0.25) { E.tick(s2, 0.25 / 16); A2.update(s2, 0.25); } };
    go2(40); const d = s2.an.find(a => a.drone); A2.order('fire', 'track', 'Lock', { id: d.id }); go2(8); A2.order('weapons', 'assist', 'Sensors assist', { id: d.id }); go2(8);
    chk('Sensors assist puts an analyst on the locked contact', E.assisted(s2, d)); } }
{ // switch off: the old behaviour
  E.RULES.triage = 0; const s = E.newSandbox(11); run(s, 60); chk('RULES.triage 0: no triage state is kept', s.an.every(a => !a.tri)); E.RULES.triage = 1; }
console.log(bad ? `${bad} FAILED` : 'ALL OK'); process.exit(bad ? 1 : 0);
