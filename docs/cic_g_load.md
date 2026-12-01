# G-load and the flip countdown in the 3D CIC (v1, 2026-12-01)

## Flip countdown
- `E.flipAhead(s, horizonRealSec)` (hunt_rt_engine.js) returns the rotation in progress or the next one inside the horizon, of any strength: `{ active, inSec | left, dur, g, brace, i }`. Times are real seconds at 1x. `brace` is true when the peak g reaches `gThresh` (2 g). Test: tests/flip_ahead_test.js.
- web/cic3d/flip3d.js draws the panel (top centre, under the master lamps): "FLIP IN" with a digit counting down from 5, the peak g, the flip length and a bar; then "FLIPPING" with seconds left. Amber for a gentle flip, red and pulsing when a brace is needed and the crew are not secure, green when they are secure. It scales with the time control (x2, x8).
- Sound: a beep each second, a higher one at one and at the start (audio.js `count`, `count_hi`). Voice, through AUD.say as Abara: "Brace. Flip in five." (crew brace on her call) or "Flipping in five seconds." (the captain calls the brace), then "Three. Two. One. Flipping." The existing AB4 call (Brace / Hold) still appears.

## G-load visuals
- Felt g is `max(gNow, gSpin, forced load)`, smoothed (`CIC3D.gFelt()`).
- Camera: sags and pitches down with g, rolls a few degrees during a flip (direction from the spin sign), rumbles above 2 g, field of view narrows. Braced crew feel about a third of it.
- Vignette: tunnel vision closing with g above about 1.1, plus the worst crew fatigue (gFat).
- Officers: head, neck and spine pitch forward above 1.5 g when unbraced; a braced officer lies back with the seat and slumps a quarter as much.
- Test: tests/cic3d_flip.js [prefix] [manual] plots the 3 g dogleg and screenshots the countdown and the flip (manual = the captain calls the brace).

## Crew
Quill (sensors) and Abara (attack) sit, Meshy clips, free and braced variants. Castellan stands at the systems bench (idle clip). Dace and Fenwick have no rig yet; the systems bench has no seats.
