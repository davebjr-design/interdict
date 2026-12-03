# Sensor chain: what is built (2026-12-02)

`web/ship3d_babylon/hunt/sensor_chain.js` with `tests/sensor_chain_test.js` (25 checks), and the wiring into `web/ship3d_babylon/hunt/hunt_rt_engine.js` with `tests/chain_wire_test.js` (11 checks). All passing. Design: `unification-audit-2026-12-02.md` s2. (Paths updated 2026-12-03: the `web/` copies of the modules were removed; there is one copy.)

**Status: wired into the engine behind a switch, `RULES.chain`, which is OFF by default.** The playable builds load the module but play exactly as before. With the switch on, contact files run for every contact and every hunter, and the shown-contact list follows them; the old classification, lock and firing solution still drive play until the screens and orders are moved over.

## The module
One line from physical objects to the contact file, the same for every vessel.
1. **Object** (`SC.makeObject`): thermal parts (temperature, emissivity, area), plume, albedo and specular factor, emitters, position, velocity, thrust, ping / lock / talk flags, `sinkFull` 0-1. Presets: rock, debris, decoy, stealth, destroyer, cruiser, battleship. Nothing in the record says what the object is.
2. **Signal** (`SC.signal`): Planck band radiance in MWIR and LWIR over distance squared; reflected sunlight, silhouette and visible plume; emitters by free-space loss with Doppler. Each against the observer's noise floor, giving signal-to-noise per band.
3. **Measurement** (inside `SC.update`): temperature by dual-band ratio, size (needs a range), glint, burn seen, emitter types seen; bearing, range and closing-speed looks.
4. **Inference** (`SC.identify`, `SC.track`): probability over the seven types = identification confidence; track confidence from position and velocity error, shown as lock none / working / locked.
5. **Contact file** (`SC.newFile`, `SC.update`): stage 1-4, phase, triage outcome, identity and confidence, bearing, range, velocity with errors, age, events (anomaly, triaged, burn, emitter, identified, faded).

## Interpretation rate (Dave's request)
`rate = officer skill x instrument module for that band x attention` (deep analysis 1, background 0.25). It multiplies how fast raw data becomes knowledge and never changes the physics (tested). Sensor hardware (noise floors, resolution, receiver gain) is separate and does change the physics. In the engine: skill = `s.me.sensSkill` x Quill's crew efficiency; modules = `s.me.modules.{thermal, optical, em}`; hardware scales with `s.me.sensor`; hunters use their loadout's per-band sensor ratings and crew rating.

## The wiring (`RULES.chain = 1`)
- `chainObject(s, a)`: each contact's record from its ship and state. Warships by class (the Shade loadout is the stealth preset), friend = cruiser, lure = decoy, ghosts = rock or debris. Thrust comes from the flight plan each tick; vent, launch spike, lit and disabled states change the record.
- `chainOurObject(s)`: our own record from our heat state, vent, drive and pings.
- `updateChain(s, h)` runs each engine sub-step: our file on every contact (`a.cf`), and every live hunter's file on us (`a.tf`).
- Deep-analysis focus goes to a contact that is locked, has an analyst assigned, or is `s.chainFocus`.
- Our directional ping feeds the chain (range at once).
- Engine events: `chain_stage` (every stage change) and `chain_event` (burn seen, emitter seen).
- API: `E.chainFile(s, id)`, `E.chainThem(s, id)`, `E.chainSummary(s)`. `E.shownAn` and `E.isShown` follow stage 2 and up.
- Game-scale constant: `E.CHAIN.scale = 300` (sensor metres per arena metre).

## Behaviour seen
Module tests:
- A cold coasting stealth ship at long range is unseen; it appears when it burns at 1 g; a very low-g burn stays dark; an unresolved flicker fades back to the sweep.
- A warm destroyer is identified in about 4 minutes of deep analysis; a sensor a hundred times noisier gets there about six times later.
- A cold stealth ship fails to resolve (about 0.73 quiet ship / 0.27 debris after an hour) and resolves within a minute of burning. Real debris plateaus the same way, so a ship is never ruled out.
- Skill 2 or doubled modules cut time-to-identify to about 55 percent (mean of six runs).
- Identified is not locked: sitting still gives no baseline; a cross-range leg or a ping gives a lock; a quiet contact keeps its identity while its track decays.
- A hidden ship that pings is at stage 3 at once with a bearing and no lock. A full heat sink ends a stealth ship's hiding.

In a hunt (two seeds, 12 game minutes, sitting still): warships identified by class and lures as decoys within 2 to 10 minutes; one or two distant ghosts never leave stage 1; ranges known to between 1 and 40 km with no lock; a ping takes the range error from 2.3 km to a few metres. About 8 ms of computing per game minute.

## Known gaps (honest list)
- **Hunters see us too easily.** Both hunters had us at stage 3 within a minute at about 100 km. Our own record needs tuning (and the enemy AI does not read its file yet, so this has no effect on play).
- Hunters never reach stage 4 on us: our ship matches none of the seven type templates.
- The track estimate is the true value plus a physically sized error, not an independent filter.
- No negative evidence: never seeing a burn does not count towards "natural".
- All timing and scale constants are first guesses. Times vary a lot from run to run.
- One pre-existing failure, unrelated: `tests/maneuver_test.js` fails with and without this change.

## Next
1. Move the screens and orders to the contact file (stage chips, lock status, tactical gated to stage 4, classify report), then turn the switch on in the build.
2. Replace `signal`, `infoMult`, `classify`, `uncertainty` and the display jitter; make the firing solution read track confidence.
3. Make the enemy AI act on its file on us, and tune our own signature.
