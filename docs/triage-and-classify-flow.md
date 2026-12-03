# Detection stages: sweep, abnormality, triage, classify, then tactical (design, 2026-12-01; supersedes the first triage proposal)

> **Built 2026-12-03** (`RULES.triage`, on in the 3D build) to Dave's T1-T4 of that date; see "As built" at the end.

Dave's model. Triage is part of standard minimal-emission sensing and takes a long time to resolve into a live target reading. No ship is ever "ruled out"; a ship can only fail to resolve.

## The four stages (per signal)
1. **Nothing: passive sweep.** Most things are not on any screen. A ship that is drifting or accelerating straight and kept cold can stay here indefinitely.
2. **Abnormality / potential target.** The sweep notices something. Not yet a track. Enters when a signature crosses a **threshold** (see "Jump from 1 to 2").
3. **Triage** of each potential target, after every entry, every jump, and whenever a new signal appears. Readings sort the signal three ways:
   - **Rules down** (no heat, nothing else): the signal drops back toward stage 1 or is held as background.
   - **Demands investigation** (faint heat, slight reflected light, faint EM): stays in triage and accrues.
   - **Expedites** (strong heat or EM): moves up to classify quickly.
4. **Classify** of uncertain targets: the presence of a signal is routed through the statistical and analytical readings (thermal, reactor/EM, optical/occlusion) to a specific identification (type of target), plus bearing and velocity.

Then **identified (stage 4) is the only way onto the tactical map**, where the firing game happens.

## 3 to 4 is a stats game
Rate of progress = f(target stealth rating, our sensor rating, our crew skill) plus things that make the target leak over time:
- the heat sink fills as a ship operates and eventually fails to mask heat;
- engine use and sensors raise EM;
- moving ships catch silhouettes and reflect light.
A weak sensor ship still gets there eventually; a very stealthy target can take a long time. The existing three channels and visibility categories (thermal, em, reactor, optical in `visibility_tiers.md`) are the inputs.

## Jump from 1 to 2 (the threshold)
A course change needs a burn, and a burn is a signature spike. A ship drifting or burning straight can stay invisible; a turn can push it over the threshold and it appears on the scope. This also means not every object is on screen at the start. Active emitters skip ahead: a hidden ship that pings is immediately high stage 3 with a bearing.

## Classify order and the audio report
Ordering a classify triggers an audio report in the standing call format, giving the current state of each sensor reading (thermal, reactor/EM, optical) and progress.

## Sensors also produce firing data
Bands give classification, and also bearing and velocity, which a firing solution needs.

## Tactical stage (after identification)
The tactical map shows the identified contact's bearing and speed. The player places the firing cone and manipulates its size (hit probability) and the delay before active homing. The intersection of missile arrival, the ship's path and the missile density cone is the main tactical game.

## Other changes asked for in the same message
- Station camera: going to a station must not be blocked by the crew member's head.
- Main scope clicks: clicking a contact opens a context menu that is only a shortcut to another station with that contact pulled up (sensors, weapons targeting).
- Nav legs: arc width must follow g (low g = wider turn, high g = tighter). Course changes are a giveaway (see above).
- Turn model: flip to slow, spin, accelerate again, with drift. Already how the planner works (`maneuver_model.md`); to verify in tests.

## Questions and suggestions
1. Stage 1 to 2 threshold: use the existing visibility total (visTrans 0.14 / visOn 0.40) as the threshold, with burns adding a spike? Proposed yes.
2. Triage rates should use the same posterior as classify() but with a lower evidence bar; classify keeps the three-channel reads.
3. A pinging hidden ship: jump to stage 3 with bearing only; range stays unknown (TMA).
4. Build order proposed: (a) stage state per contact in the engine plus the visibility threshold, (b) triage and classify rates, (c) audio report, (d) screen chips and tactical gating, (e) firing-cone UI.

## As built (2026-12-03)
Dave's T1-T4, in the engine (`updateTriage`, `triageView`, `triageLabel`, `triageProgress` in `hunt_rt_engine.js`), switched on by `RULES.triage` (the 3D build sets it).
- **Why it was needed.** With visibility tiers on and no triage, every signal above the line was drawn. The home sandbox has thirteen tumbling-rock glints and a satellite burst; each flared to full contact strength for a few seconds every one to two minutes, so the main viewer flashed.
- **T1 signal:** anything above the faint line (`visTrans`).
- **T2 triage:** a passive look of `RULES.triWin` game minutes (25 s) per signal, judged only on what our sensors measured, never the hidden kind. Intermittent (on less than half the look: glint, burst, dust flash, particle surge) or heat with no emissions (outgassing) is **ruled out** as background. A hostile act, a vent or a transponder answer is **obvious** (T4). The rest are **indeterminate** and go to T3 at the 60% triage limit. The opening sweep ends with one spoken report ("Triage complete. Sixteen contacts: thirteen ruled out, one identified, and two need a closer look."); later signals are reported as they pass. Each rule-out is a quiet entry on the call deck (row S2), not spoken. A ruled-out contact that then shows itself (hostile act, vent) comes straight back.
- **T3 classify:** the three reads, 60% to 100%. Progress moves only with reads, not the prior. Label NEEDS CLASSIFY nn% or CLASSIFYING nn% when Quill (an analyst) or a lock is on it.
- **T4 identified:** classify confidence at or above `RULES.idP` (0.8) with two or more reads, or obvious at triage, or locked, hostile or disabled.
- **Displays:** the sensor station sees every signal, flicker and rule-outs included (`isSensed`: science band screens, Contacts, the flap board). The main viewer shows T3 and T4 (`isShown`). Tactical shows T4, plus any T2 or T3 contact that sensors sent there (SEND TO TACTICAL on the flap board, `onTac`). A shown contact whose signal drops keeps its place as a last-known position; it does not blink. Contacts lists survivors first and folds the rest into one RULED OUT n line that reopens on a tap. Every screen carries a thin TRIAGE n/m strip while the opening sweep runs.
- **Not yet:** the two-step strip on Target ID; active ping and narrow-beam focus as T3 accelerators with their own heat and exposure cost (classify currently uses the existing analyst reads); "limit of available information" as a T4 route (a contact that cannot resolve further stays at its last %).
- **What raises information** (for T3 progress): closing range; dwell time on one contact (focus); the target doing things (burning, emitting, venting, a sink near full); geometry (a bright backdrop behind it, sunlight on a bare or scarred hull); an active ping; a probe for a second vantage point; better sensors or more power to them; getting out from behind a planet.

## Quill's flap board (2026-12-03)
The science deck has no keys: it is an airport-style split-flap board (passive screen `flap`, 2048 x 380, `passive_screens.js`) with four panels, TRIAGE, CLASSIFY, IDENTIFIED and RULED OUT. Each contact is a strip (designation, bearing, progress or identity) that clatters to its new panel when its stage changes. Tapping a strip selects that contact, and the three band screens follow the selection together. With a TRIAGE or CLASSIFY strip selected, SEND TO TACTICAL (or RECALL) puts it on the tactical plot.

## Signatures (2026-12-03)
- **Three bands:** heat, EM, optical. The reactor is no longer a band: its waste heat goes into the sink (heat shows it when the sink is near full) and its power electronics add a small EM floor (`RULES.powerEm`). The classification read keyed `reactor` is now the emission-spectrum read (structured power-plant noise).
- **Optical** is eclipse against a bright backdrop plus sunlight reflected off the hull. Our ship and the war's stealth hulls (destroyers, cruisers) wear matte-black absorbent coating (`RULES.coatRefl` 0.04); civilians and the rare battleships are bare metal (0.6). Hits scar the coating (`s.scar`, `a.scar`), scars reflect, damage control patches them when nothing is incoming, micrometeorites pit it slowly. Our silhouette against the stars (`PLAYER.eclipse`) is not hidden by paint.
- **Sunlight on the black hull** adds a small heat term (`PLAYER.solarK`) to the sink and to our infrared. A planet between us and the sun is shade.
- **Balance:** our visibility to the enemy is close to before (idle 0.32, was 0.36). Coated enemy warships are harder for us to see (about 0.33 at a typical range, was 0.48), just under the contact line: they pass triage as faint contacts that need a closer look.

## Later on 2026-12-03
- **Designations.** S while a contact is a signal (triage, classify). On classification it takes a type prefix and keeps its number: H hostile warship, W warship (intent unknown), F friendly, C civilian, X derelict, D decoy, N natural object. V is reserved for inbound missiles. The crew use the designation in their lines (`cname`); older builds without triage still say "Contact N".
- **Identified junk is ruled out.** A contact classified as a decoy or a natural object moves to RULED OUT (D or N) with a spoken line ("S6 classified: decoy, 85 percent. Now D6. Moving it to ruled out."); a lock that exposes a lure does the same instead of the contact vanishing. Ruled-out contacts cannot be locked.
- **Main viewer.** Every T3 or T4 contact is drawn as a marker with its uncertainty, including faint ones (they were wedges before and could look absent).
- **Readings on faint contacts** are allowed with triage on; without them T3 sat at 60% and the classify reply quoted the prior. Nothing names a class before there are readings.
- **Order replies (standard pattern).** The officer in charge acknowledges flatly ("Classify S6, aye."), then each officer whose system changed gives one factual line: Castellan heat (sink level, time to full or empty), Quill signature (now, was, ladder word), Abara helm (legs, time, peak g, first flip), Dace weapons (salvo, impact, magazine, tubes, solution time). `CrewReports.brief`.
- **Heat and fins.** Burn heat retuned and `sinkK` 0.45: scanning fills the sink in about 15 minutes, slow manoeuvring longer, redline still hot. Fin modes: AUTO (standing watch) trims the sink to 12-20% with partial fin extensions (dimmer than a vent, under the signature alarm, slower drain); COMBAT (action stations) keeps the fins in unless ordered or forced. The old "running hot" alarm is renamed "Signature high" (SIG HIGH lamp): it is about our signature, not the sink.
- **Why our signature moves.** The main viewer shows SIG nn% with its ladder word and the two loudest causes (fins, ping, launch flash, point defence radars, charged tubes humming, drive burn, sinks nearly full, sensors focused, scarred hull). When the signature climbs to elevated or worse without an order, Quill names the cause ("Signature up to conspicuous: 2 charged tubes humming."). After an order the reply already explains it.
- **The decoy tell.** A decoy's emission repeats on a fixed cycle, too regular for a power plant. Quill calls it once she has a couple of emission readings ("Synthetic emitter: that is a decoy's signature."), Target ID shows TELL, and the classifier weighs it heavily. A decoy call needs the tell or twice the usual readings; anything needs six readings before it is identified (`RULES.idDen`).
- **Practice drone (sandbox).** One target drone cruises the home sector: practice transponder (identified at triage, T-designated, on tactical), marker flare (easy to solve on), never shoots or dodges, destroyed by a salvo, back after a minute. A lock now brings an analyst with it, so one press starts the solution.
- **Real time in speech.** With the fast clock (16 s a game minute) the crew speak durations in real seconds and minutes ("Impact in 60 seconds").
- **Passive locks.** A lock no longer needs an analyst. Without one, the passive sweep refreshes the fix now and then (by brightness) and the solution takes about twice as long; a faint target cannot be held. Dace calls a slow, weak, failing or slipping passive lock with a decision, **Sensors assist** / **Hold passive** (call W10, default assist). Assist puts an analyst on it and roughly halves the time.
- **Tactical kill zone.** With a locked target the plot draws a line to the meeting point with a yellow trefoil, and an ENGAGEMENT inset zooms on it: the target's projected track (a dot per game minute), the zone the salvo covers there (cone, dispersion and our position error), closing toward the seekers' terminal radius after the run-silent point when the salvo is active (passive keeps its spread), and our missiles arriving. Before launch the zone closes on a loop to preview the choice; in flight it follows the real salvo. Labels: intercept or impact time, zone size (start → end, ACTIVE or PASSIVE), target course and speed, cone and seeker setting.
