# Detection stages: sweep, abnormality, triage, classify, then tactical (design, 2026-12-01; supersedes the first triage proposal)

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
