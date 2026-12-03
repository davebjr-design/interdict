# Science station and the CIC overhaul (design direction, 2026-12-02)

Dave's decisions, 2026-12-01 and 2026-12-02. This is the frame for the stations / sensors overhaul. Specs it draws on: `em-spectrum-sim-spec.md`, `thermal-ir-sim-spec.md`, `optical-sensor-suite-spec.md`, `triage-and-classify-flow.md`.

> **Later decisions (2026-12-02/03):** the open questions below are answered in `cic-decisions-2026-12-02.md` and `cic-rebuild-plan.md`. The science bank is a three-bay console on the control room's aft wall, worked by Quill (science); engineering is a station in the engineering section with a report panel in the control room.

## Decided
1. **CIC stations.** A main **command / situation** station, an **engineering / systems** station, and a **sensors** station with sections for **EM, Optical and Thermal**.
2. **The three sensor suites live at a science station.** As in Star Trek: a much bigger station, but less directly in the commander's line of view.
3. **The player never has to touch it.** Information flows from the science station to the **main situation display, the tactical display and the navigation display**. The game must be fully playable as a strict command game.
4. **But it is really simulated.** The instruments run in the background with a crew member working them. The mechanisms are simulated, and the instruments are there for the player to look at if they want to. They are not essential interaction items.

## What this implies (Claude's reading)
- **One truth, two views.** A single signal model per contact (EM emitters, thermal state, optical properties) drives both (a) the instrument screens at the science station and (b) the staged detection result (stages 1-4, bearing, velocity, class) that the command displays show. The instruments are not a separate minigame with its own answers; they are a window on the same numbers.
- **The officer is the operator.** Quill (sensors) runs the deduction funnels from the specs: EM detect / kinematics / de-clutter / classify intent; thermal detect / morphology / spectrum / light curve; optical survey / light curve / fingerprint. Her progress through a funnel is the 3-to-4 classify progress. Speed depends on target stealth vs sensor rating and her skill.
- **Visible work.** When the player looks at the station, the screens show what she is doing right now: which contact is locked, the marker she placed, the Planck slider settling, the IQ constellation stopping its spin as she dials Doppler. Her spoken reports are the summary of those same steps.
- **Optional hands-on, later.** Because the instruments are real, a player who wants to can take over a step (the existing Auto / Supervised / Hands-on autonomy setting). Not needed for the first build; nothing in the command game may depend on it.
- **Cost control.** Full 30-60 FPS instrument rendering only while the player is looking at that screen; otherwise the model ticks at the engine rate and screens redraw slowly or not at all.

## Open questions for Dave (as of 2026-12-02)
1. **Room layout.** Does the science station sit in the control room (a larger console bank on the aft or side wall, behind or beside the command chair), or in an adjoining compartment visible through an opening?
2. **Who works it.** Quill alone, or Quill plus a second seat (Pell assisting when linked)? Three suites are a lot for one officer, which could itself be a mechanic: she works one contact's funnel at a time.
3. **What happens to the four current consoles** (contacts / waterfall, target ID / fire control, thermal / damage, comms / nav)? Proposed: command/situation takes scope, contacts, tactical (firing cone) and nav; engineering/systems takes thermal-of-our-ship, damage, power; comms folds into command.
4. **Hands-on mode:** in scope eventually, or never (pure spectator instruments)?

## Proposed build order
1. Shared signal model per contact (EM, thermal, optical properties) in the engine, feeding detection stages 1-4.
2. Staged detection on the command displays (stage chips, tactical gating, classify audio report).
3. Science station room geometry and the officer at work.
4. Instrument screens, one suite at a time (thermal first: it maps most directly to the existing heat-sink model), animated from the officer's funnel progress.
5. Tactical firing-cone UI.
