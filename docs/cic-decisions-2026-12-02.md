# CIC overhaul: Dave's decisions of 2026-12-02 (overrides `claude/cic-and-hunt-design.md` where they differ)

Answers to the questions in `claude/cic-and-hunt-design.md` s8. Read this together with that doc; where they disagree, this one wins.

## Decided
1. **Sides.** "Doesn't matter, put it on the right as a nod to Star Trek TNG." Read as: **navigation / helm on the right** of the situation viewer (where the conn sits in TNG), tactical on the left. To confirm.
2. **Abara flies.** Helm and navigation are the same function, and it is Abara's.
3. **Engineering is not in the control room.** It is a station in the engineering part of the ship. The control room has a **panel reporting key engineering information** on a **side wall in the captain's glance** (agreed), and talk with engineering happens **over the intercom**, as in Star Trek or a real submarine.
4. **Situation viewer.** The engine stays 2D for now (3D is too much information for this game). A **standard round scope on a square screen**, with situational information in the corners. Clicking a target fills the **top right corner**: **identification and confidence**, and **lock status (none, working, locked)**.
   - Corners (agreed): **top right** selected target; **top left** our heat sink and trend plus the crew's estimate of what stage the enemy holds us at; **bottom left** ship state (readiness, brace, g, speed); **bottom right kept free** for information that proves useful, or for buttons.
5. **Three bands.** EM, optical, thermal. The old reactor channel is folded into thermal and EM.
6. **Thresholds, for now.** Navigation shows stage 3 and up; tactical shows stage 4 only.
7. **Two confidences, kept separate (agreed).** **Identification confidence** (what it is; the ladder) and **firing-solution confidence** (how well we hold it; shown as lock status none / working / locked). When locked, show the solution confidence as a **percentage or as a band**.
8. **Dace is the tactical officer** (Dave: "Put Dace at tactical").
9. **Posture is emergent, not a menu choice** (Dave, later on 2026-12-02). The posture presets (silent / cruise / combat / evade) are gone from every menu and from the readiness lamp.
10. **Station menus, for now: REPORT only.** The right-click CALL radial lists the stations, each with REPORT, then BRACE (where Posture was) and MAIN VIEWER. The F-key hold radials are built from the same list, so they always match. Orders come back one at a time as they make sense.

## Stations and who answers (as built, 2026-12-02)

| Station | Officer | F key (inked CIC) | Report says |
|---|---|---|---|
| Tactical | Dace | F3 tactical, F4 fire control | Selected contact's lock and solution, magazine, point defence |
| Nav / helm (one station) | Abara | F7 | Speed, heading, coasting / burning / turning, route leg |
| Sensors | Quill (Pell assisting) | F2 | Contacts, hostiles, selected contact |
| Engineering incl. thermal | Castellan (intercom) | F5 engineering wall | Drive, sink, fins, water |
| Damage | Fenwick | F8 (the annunciator, on the engineering wall) | Hull, injured crew |
| Comms | Pell | F6 (nav console, right screen) | Waiting calls |

## Home sector, the jump, and the room's fit-out (Dave, later on 2026-12-02)

**The build starts in the home sector**, a practice area with nothing hostile in it: 1 moon, 12 asteroids, 1 derelict warship, 2 static decoys and 1 stealth satellite. `E.newSandbox(seed)` builds it (no live warships, so nothing can end the hunt). The mission bar reads HOME SECTOR, and the order is: take the command chair, then **ORDER JUMP** (call radial, or the chair menu). The drive spools for eight seconds, then the mission hunt replaces the sandbox and the arrival animation plays. `?mission=0` still starts straight in the mission.

**1MC** replaces BRACE on the call radial, holding **BRACE** and **ACTION STATIONS** (which becomes STAND DOWN once set). Action stations dims the compartment and turns it red over about a second; standing down brings the working light back. MAIN VIEWER moved to the ship radial (middle mouse) and the contact radial.

**Main viewer** is now a wide screen (16:9 model, no buttons under it, a little larger). Its picture is 1280x720: the round scope in the middle, the corner readouts in side columns either side of it.

**Coffee station**: starboard-forward wall, everything clamped down (pot in a bracket, mugs in spring clips, latched canisters), brand plate **THRACE CAFÉ** — for Kara "Starbuck" Thrace.

**Fit-out: REMOVED later on 2026-12-02.** Dave: objects overlapped, the ladders went nowhere, cables hung in front of screens. The contact and wall shadows stay. The two aft ladders below were also wrong by the hull spec, which puts the two ladder shafts on the side walls with round doors. The replacement is `docs/cic-rebuild-plan.md`: a checked floor plan, generated wall kit, domed ceiling. The record below is kept for history.

**Fit-out as it was** (`inkFitout`): the ship around the stations.
- An overhead ring beam at 2.9 m radius with eight cable trays spoked out to the wall, hung on rods, each ending in a junction box.
- A ceiling hub plate with radial beams and four downlights, so the overhead is structure rather than a black void.
- Eight conduit drops: two or three pipes from the high wall runs into a junction box and on into the deck.
- Two valve stands with hand wheels.
- **The two aft ladders** the layout always called for, either side of the science bank: rails, rungs, cage hoops and a trunk in the ceiling. They are solid, so you cannot walk through them.
- Wall kit: breaker cabinet, damage-control locker, two extinguishers, two 1MC horns, a chronometer.
- Deck: a kick plate all round, ten tie-down sockets, and an umbilical from each console into its own deck box.
- Soft contact shadows under everything on the floor and behind everything on the wall, so objects sit in the room instead of floating.
- Every fitting is welded per material into a handful of meshes, each with a fixed ink outline width. Measured: 157 draw calls standing, 107 in the chair; 196k and 171k triangles. Budget is 300 draws and 400k triangles.

## The rebuild: Dave's notes on the plan (later on 2026-12-02)
- **The layout is fine.** The floor plan in `docs/cic-rebuild-plan.md` stands.
- **The wall is built of units.** Each 15° segment of the wall is a unit. Whatever goes in it (console, screen, locker, hatch) is built in, with fairings that blend into the shared trim (pilasters, cornice, plinth), so nothing looks dropped into the room.
- **Shaft hatches lead into bump-outs** along the outside of the hull (as on some Russian submarines), which carry the ladder runs and other services.
- **Every hatch has a PRESS / VACUUM lamp** beside it, so the crew know opening it will not vent the room.
- **The ship's small diameter is acceptable**, and probably right.
- **Next: the same floor plan for every deck, and the whole ship in profile**, once this room is settled.
- **The captain's floor hatch:** Dave asked what it is for. It is held in reserve pending his answer.

## The room as built (after Dave's notes, later on 2026-12-02)
| Console | Screens, left to right as you face it | F key |
|---|---|---|
| Main viewer (front) | MAIN VIEWER: round scope. Corners: top left heat sink and trend plus what the enemy holds of us; top right the selected target's identity, confidence and lock; bottom left g-load and brace; bottom right small filter chips | F1 |
| Tactical (front left, Dace) | TARGET ID · **TACTICAL** · FIRE CONTROL. The wheel pages fire control: Fire control, Engage, Payload, Probes | F3 tactical, F4 fire control |
| Nav / helm (front right, Abara) | HELM · NAV PLANNER · COMMAND NET (comms moved here) | F7, F6 comms |
| Science bank (aft, Quill) | **EM SPECTRUM · OPTICAL · THERMAL IR · CONTACTS** | F2 contacts |
| Engineering wall (left) | ENGINEERING screen (heat level, direction and rate, time to full or empty, big VENTING lamp), nine live dials (heat, heat rate, signature, drive, g, power, propellant, hull, tube charge), and the ship's ANNUNCIATOR beside it | F5, F8 annunciator |

Controls at a screen: A and D step along the console, S backs off, the wheel pages a paged screen, Esc steps back. The zoom stops a little short of the glass; the main viewer frames its whole bezel, so overlays sit on the frame.

**TACTICAL** is the tactical reading of the main viewer:
- identified contacts only (stage 4), with a dashed reach ring round each identified hostile;
- every salvo in flight, ours amber and theirs red, each with its time to impact;
- on a locked target, a wedge as wide as the crew's position error, and the hit-chance band once the solution is ready;
- corners: weapons state, the selected target, inbound and outbound salvos.

**Nav planner** opens on the whole arena (240 km square, `RULES.arena`; the design target is 150 km pending the balance pass) with the edge drawn. Zooming in follows the ship without panning past the edge.

## Engine finding: are the two confidences modelled? (checked 2026-12-02, `hunt_rt_engine.js`)
Both exist, but they are not cleanly separate.
- **Identification:** `classify(s, a)` returns a probability for each of three kinds (real ship, lure, ghost) from the three channel reads. Clear and reusable, but it answers "ship, decoy or nothing", not "what type", and it is built on the old channels (thermal, reactor, occlusion).
- **Firing solution:** spread over four values: `uncertainty(s, a)` (position certainty 0-1 and an error radius), `trackState` (LOCK / TRACK / LAST), `a.solve` (solution progress 0-1), and the resolved hit-probability range `lo..hi` with a no-escape flag. The band Dave wants already exists as `lo..hi`.
- **Where they are tangled:** (a) before a lock, position certainty is computed from the same pile of channel readings as the identification, so both rise together; (b) a decoy stalls the solution progress, so identity leaks into the solution; (c) "locked" is a state the player sets by ordering a lock, not a measure of track quality.
- **What the overhaul should do:** the contact file carries two explicit numbers, identification confidence (per type) and track confidence (from bearing, range and velocity errors and age). Lock status is derived from track confidence. Hit probability is derived from track confidence plus the cone and the homing delay, and stays a band.

## Crew positions for the new layout
Six aboard (captain, Abara, Quill, Castellan, Dace, Fenwick) plus Pell.

| Post | Where | Who | Note |
|---|---|---|---|
| Command | Centre chair | Captain | |
| Navigation and helm | Front right | Abara | Decided |
| Tactical | Front left | Dace | Decided |
| Science / sensors | Aft bank | Quill, with Pell assisting | One deep analysis at a time; Pell's link makes it faster |
| Engineering incl. thermal | Engineering compartment, on the intercom | Castellan | Drive and heat in one voice |
| Damage control, loading, relief | Roaming | Fenwick | The only free hands: repairs, magazine, and the spare seat when someone is hurt |

## Open
- Hands-on instruments at the science station: ever, or spectator only?
- The covert burst emitter's hop channels in `claude/em-spectrum-sim-spec.md` are still missing.
- Which orders return to each station's radial, and in what order.
