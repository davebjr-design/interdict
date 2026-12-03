# Crew reports: four-part officer answers (2026-11-24)

Dave's brief: when the captain gives an order, the officer in charge answers ACTION | STATUS CHANGE | CURRENT STATUS | CHANGE CONSEQUENCE, e.g. "Arm tube 1, aye. Radio output up 11. Now 18, one of two tubes hot. Elevated." Low-stakes replies are curt, high-impact ones are fuller, and confidence is built in. Each officer has 4-5 patterns per interaction, picked at random, so the crew feels organic.

> **Posts changed 2026-12-02 (engine moved 2026-12-03):** the weapons verbs (arm, bleed, retool, fire, probe, decoy, destruct, lock, refresh, mark, point defence, launch type) are now answered by **Dace** (tactical); the helm verbs (speed, all stop, evasive, route, brace) stay with **Abara** (navigation and helm); vent, fins in and cut thrust moved to **Castellan** (engineering incl. thermal). The lines themselves were moved as written, so some still carry their first speaker's voice.

## How our visibility is determined (what the crew reads)
- Four signature categories, each with a level: thermal (drive, vent, hot sink, launch puff), EM (radio floor 0.1, hot capacitors, launch pulse, active point defence, quiet lowers it), reactor (0.5 base, scales with activity), optical (0.5, hull shadow).
- Enemy view: `theirVis` multiplies each of our levels by their sensor in that category and a weight (thermal 1, em 1, reactor 0.5, optical 0.4, all x0.7), then 1 - product(1 - level). The crew's report uses the same formula, so they can never contradict the scope.
- Idle total is about 0.39 (reactor and optical floors); quiet 0.29; four hot tubes 0.46; ping 0.74; active point defence 0.78; a rail launch spike about 0.76.

## The ladder (engine total -> word)
dark < 0.33, negligible < 0.43, elevated < 0.60, conspicuous < 0.75, lit up above. A launch or an active ping lands in conspicuous or lit up.

## Tier (how much they say)
Stakes add up: the level rises (+2), the level is conspicuous or worse (+2), the act is irreversible (fire, destruct, ping, redline, vent, active PD, probe, decoy: +1), the total moves by more than 0.08 (+1); hands-on stations subtract 1. 0 = the action only; 1-2 = action, change, consequence; 3+ = all four parts.

## Confidence
Own-ship readings are stated flat. A prediction within 0.05 of a ladder edge is hedged ("likely"). A read on a contact comes from the track state (lock = sure, track = likely, otherwise a guess) and the classification posterior (0.9 / 0.6). The hedge is a trailing phrase in the officer's own words ("Near as I can tell." / "But that is a guess.").

## Voices
Abara (helm, nav): dry and exact. Quill (science): formal, "Captain" as punctuation. Dace (tactical): fast, eager, over-explains. Castellan (engineering incl. thermal): folksy, talks to the ship. Pell (comms): dry, rates things out of ten. Each has three ways to say each new ladder level and two for "no change", plus five full patterns for each interaction they answer: arm tube, arm all, bleed, bleed all, retool tube, fire, fire with cold tubes, probe, decoy, destruct, lock, refresh, mark, point defence on/off, launch type (Dace); speed, all stop, evasive, route, brace (Abara); classify, rescan, ping, quiet, rule out (Quill); vent, fins in, cut thrust, redline (Castellan); hail, challenge (Pell).

## Code
`web/ship3d_babylon/hunt/crew_reports.js` (CrewReports.report / snap / PATTERNS / LV / HEDGE; the one copy since 2026-12-03). station_adapter.js builds a report after each executed order (event type 'report'); ctl_bjs.js `direct()` does the same for controls that need no order (tube charge, tube type, launch type, decoy, destruct); ship3d_bjs.js `CREW_SAY` voices and toasts it and the old generic "Aye." line is skipped for reportable verbs. A fire order to cold tubes now reports "readying, then firing" instead of "unable". Test: tests/crew_reports_test.js.

## Not yet
Reports for orders given on the nav planner's own edits, damage-control priorities, Fenwick, and the hail reply itself. Numbers for probe time of arrival are a fixed 90 s placeholder. Voice clips for the lines do not exist (text to speech only).
