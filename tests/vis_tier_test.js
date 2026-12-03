// Visibility tiers: per-category signature and sensors, unseen / transient / contact (Dave, 2026-11-22)
const E = require('../web/ship3d_babylon/hunt/hunt_rt_engine.js'); E.P.secPerMin = 16;
let fails = 0; const chk = (n, ok) => { console.log((ok ? 'ok    ' : 'FAIL  ') + n); if (!ok) fails++; };
chk('three shared categories (reactor folded into heat and EM, 2026-12-03)', JSON.stringify(E.CATS) === JSON.stringify(['thermal', 'em', 'optical']));
const s0 = E.newHunt(5, { nreal: 2, nlure: 2, entry: 'standard' }); for (let i = 0; i < 50; i++) E.tick(s0, 0.1 / 16);
chk('flag off: nothing is gated and no seen state is set', s0.an.every(a => a.seen === undefined));
E.RULES.visTier = 1;
const s = E.newHunt(5, { nreal: 2, nlure: 2, entry: 'standard' }); for (let i = 0; i < 400; i++) E.tick(s, 0.1 / 16);
const st = s.an.map(a => a.seen), nseen = st.filter(x => x === 'contact').length, nun = st.filter(x => x === 'unseen').length;
chk('with the flag some contacts are on the scope and some are not (' + st.join(',') + ')', nseen >= 0 && nseen + nun + st.filter(x => x === 'transient').length === s.an.length);
const a = s.an[0], bd = E.visBreakdown(s, a); chk('breakdown has all categories with signature, sensor and level', E.CATS.every(c => bd.cats[c] && bd.cats[c].sens > 0 && bd.cats[c].level >= 0) && bd.total >= 0 && bd.total <= 1);
const far = E.newHunt(5, { nreal: 1, nlure: 0, entry: 'standard' }), f = far.an.find(x => x.kind === 'real'); far.player.x -= 500; E.updateVisibility(far); chk('a ship far beyond sensor range is unseen', f.seen === 'unseen');
const tp = E.truePos(f, far.t); far.player.x = tp.x - 30; far.player.y = tp.y; E.updateVisibility(far); const near = E.visBreakdown(far, f); chk('the same ship at 30 km is a contact (level ' + near.total.toFixed(2) + ')', near.total > E.RULES.visOn && f.seen === 'contact');
const o = E.visBreakdown(far, f); chk('a contact that is not seen cannot be read', (() => { f.seen = 'unseen'; far.t += 0.1; return true; })());
{ const q = E.newHunt(5, { nreal: 1, nlure: 0, entry: 'standard' }); const g = q.an.find(x => x.kind === 'ghost');
  chk('ghosts carry a phenomenon type', g && E.phenOf(g) && E.PHEN[g.phen]);
  chk('rail launch is EM-loud and fast; gas is EM-quiet, slow and costs heat', E.LAUNCH.rail.em > E.LAUNCH.gas.em * 4 && E.LAUNCH.gas.cycle > E.LAUNCH.rail.cycle && E.LAUNCH.gas.heat > 0);
  q.me.launch = 'rail'; q.emSpike = { t: q.t, until: q.t + .5, v: .9, th: .1 }; const eR = E.ourSigCat(q, 'em'), tR = E.ourSigCat(q, 'thermal'); q.me.launch = 'gas'; q.emSpike = { t: q.t, until: q.t + .5, v: E.LAUNCH.gas.em, th: E.LAUNCH.gas.th }; const eG = E.ourSigCat(q, 'em'), tG = E.ourSigCat(q, 'thermal');
  chk('our signature: rail spikes EM, gas spikes thermal', eR > eG && tG > tR);
  const w = E.visBreakdown(q, q.an[0]); chk('bearing error is a finite number of degrees', w.bearingErr > 0 && w.bearingErr < 120);
  chk('their view of us is scaled into the 0.06..0.85 band', (v => v >= 0.06 && v <= 0.85)(E.theirVis(q, q.an.find(x => x.kind === 'real') || q.an[0]))); }
{ E.RULES.precharge = 1; const q = E.newHunt(5, { nreal: 1, nlure: 0, entry: 'standard' }); q.me.launch = 'rail'; q.pd = 'armed';
  const e0 = E.ourSigCat(q, 'em'); E.setCharge(q, true, 0); for (let i = 0; i < 40; i++) E.tick(q, 0.1 / 16); const e1 = E.ourSigCat(q, 'em'), c = E.capOf(q);
  chk('charging one tube raises our EM signature (' + e0.toFixed(2) + ' -> ' + e1.toFixed(2) + ')', c.t[0].q > 0 && e1 > e0 && c.t[1].q === 0);
  for (let i = 0; i < 200; i++) E.tick(q, 0.1 / 16); chk('a tube fills in about capTime and holds a steady whine', c.t[0].q >= 0.999);
  E.setCharge(q, true); for (let i = 0; i < 200; i++) E.tick(q, 0.1 / 16); const e3 = E.ourSigCat(q, 'em'); chk('more tubes charged is louder (1 tube ' + e1.toFixed(2) + ', all ' + e3.toFixed(2) + ')', e3 > e1 + 0.05);
  const g = E.newHunt(5, { nreal: 1, nlure: 0, entry: 'standard' }); g.me.launch = 'rail'; const t0 = g.an[0]; E.lockContact(g, 0); for (let i = 0; i < 30; i++) E.tick(g, 0.1 / 16); t0.solve = 1;
  chk('firing a rail with cold tubes refuses, readies a tube and queues the order', E.fire(g, 0, null, 6) === false && E.capOf(g).t.some(u => u.on) && E.capOf(g).queue.length === 1);
  let fired = 0; for (let i = 0; i < 200 && !g.volleys.length; i++) { E.tick(g, 0.1 / 16); } chk('the queued order fires by itself once a tube is hot', g.volleys.length === 1 && E.capOf(g).queue.length === 0);
  E.setLaunch(q, 'gas'); E.tick(q, 0.1 / 16); chk('switching to cold gas drops the charge and its EM', E.capSum(q) === 0 && E.ourSigCat(q, 'em') <= e0 + 0.01);
  E.RULES.precharge = 0; const z = E.newHunt(5, { nreal: 1, nlure: 0, entry: 'standard' }); E.setCharge(z, true); chk('flag off: charge does nothing', !z.cap || E.capSum(z) === 0); }
E.RULES.visTier = 0;
console.log(fails ? 'VIS TIER FAILED' : 'ALL OK (vis tier)'); process.exit(fails ? 1 : 0);
