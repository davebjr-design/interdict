# Control room rebuild: plan for approval (2026-12-02)

Dave, 2026-12-02: the procedural fit-out "went badly" (objects overlapping, ladders to nowhere, cables in front of screens). He approved rebuilding the room from generated pieces, stations without physical controls, keeping everything the room has now, done step by step with approval, and consistent with the documentation.

**Status:** step 0 done (the procedural pipes, ladders and wall kit are removed; shadows kept; commit 43c93e5). This plan, the floor plan and two concept images are step 1, for approval. No other credits spent.

## 1. How overlaps are prevented this time

- **One layout file is the only source of positions:** `web/ship3d_babylon/hunt/cic_layout.js`. The build places from it, the floor plan is drawn from it, and a checker tests it.
- **The checker** (`tools/cic_layout_check.js`, run as a test) fails on any of these:
  - two floor units overlap, or stand less than 0.3 m apart;
  - a floor unit reaches into the wall kit;
  - something stands in a door approach or on the floor hatch;
  - wall items overlap each other or a shaft casing;
  - a screen hangs over anything but a plain wall bay;
  - the captain cannot see the main viewer, the engineering panel or the annunciator from the chair;
  - a station, door, the hatch, the chart table or the coffee cannot be walked to.
- **The wall is 24 bays of 15° (1.47 m each)**, each given a type: shaft, plain, vent, services, locker, breaker or doorside. Height bands are fixed:

  | Band | Height | What goes there |
  |---|---|---|
  | Kick plate | 0 to 0.15 m | One continuous ring, built in code |
  | Wall kit | 0.15 to 2.75 m | Generated pieces, at most 0.30 m deep |
  | Cornice cable tray | 2.75 to 3.0 m | One continuous ring, built in code |
  | Dome | 3.0 m at the wall to 5.0 m at the centre | Shell and ribs in code, generated lamp hub |

- **Anything that runs round the room is one continuous ring in code**, so it cannot break or end in a wall. **Anything generated starts and ends inside its own bay**: its pipes run straight from the cornice down to the kick plate. Each piece is scaled to its envelope, and the checker is re-run.

Drawing: `docs/img/cic_floor_plan.png` (plan and unrolled wall).

## 2. Checked against the documentation

| The docs say | Where | The plan |
|---|---|---|
| The control room is a round puck; ceiling 3.0 m at the rim rising to 5.0 m at the centre (the bay's forward head is its dome) | `ship_interior_hull_spec.md` (room schedule; open item 6); `command_experience.md` build step 5 "CIC rebuilt to match (dome…)" | **Domed ceiling.** Today's room has a flat 3.2 m ceiling, which both docs flagged |
| Room 9.6 m across | hull spec | Keeps Dave's 11.2 m ("a little roomier", today). Noted, not changed |
| No free-standing ladders. Two 1.4 m stair shafts, port and starboard, built into the wall (half inside the room), each with a ladder and a **1.2 m round side door** into every deck | hull spec, "Moving about"; decided 15 November | **Two shaft casings on the side walls, each with a round hatch.** The ladders are inside the shafts. The CIC is the top deck, so they only go down |
| Science bank aft, "between the two ladders" | `claude/cic-and-hunt-design.md` §2 (Dave) | The science bank fills the aft wall between the two side-wall shafts. My fit-out's two ladders beside the science bank contradicted the hull spec and are gone |
| The captain's stateroom is a 3.4 m pod on A2 **under the CIC's floor hatch** | hull spec, room schedule and "Berths" | **A round floor hatch in front of the chair**, with a short ladder down. When A2 is built, the pod goes under it |
| The centre of every deck stays clear for the room's own business | hull spec | The centre holds only the dais, the chair and the hatch |
| No gravity at coast; rails everywhere; brace points | hull spec; `mechanics_brace.md` | Grab rails beside both hatches and on the door-side bays; belts at every seat. The brace-point list is rebuilt from the layout |
| Hazard stripes on hatch rims; brass fittings on our ship only | hull spec, colour cues | Striped hatch rims, brass trim |
| Stations, officers and screens | `cic-decisions-2026-12-02.md` | Unchanged: same screens, same F keys, same crew |
| Engineering panel on a side wall in the captain's glance; annunciator beside it | decisions doc | Left wall. The checker confirms the chair sees all of both |
| Coffee station | decisions doc | Right wall, unchanged |
| Chart table aft of the command chair, between the chair and the science bank | `ftl-and-chart-table.md` | **Aft right of the chair.** Straight aft leaves only 1 m between the dais and Quill's seat, too little to walk round a table. The table is built now; its screen stays black until the FTL work |
| No words on anything; blank black screens; civilian crew; no navy motifs; teal and brass palette | `claude/art-pipeline-cic-stations.md` | In every prompt |
| Remove the physical controls (Dave, today) | — | Consoles come back with a plain desk lip and hand rest. FIRE stays on the screen and the bottom bar. Kept as part of the story or fiction: the engineering panel's intercom grille (how Castellan is reached), Pell's pedestal with its dead key slot, the coffee station's clamps |

## 3. Everything in the room now, and what happens to it

| Element | Plan |
|---|---|
| Main viewer | Regenerated **without the hanging cables**, mounted flush; screen 2.2 × 1.24 m (now 1.48 × 0.83) |
| Tactical station (Dace) and seat | Regenerated without controls; three 4:3 screens: TARGET ID, TACTICAL, FIRE CONTROL |
| Nav / helm station (Abara) and seat | Regenerated without controls; three 4:3 screens: HELM, NAV PLANNER, COMMAND NET. The side screens grow from 19 cm wide to about 44 cm |
| Science bank (Quill) and seat | Regenerated without controls; four equal 4:3 screens: EM, OPTICAL, THERMAL IR, CONTACTS |
| Engineering panel | Regenerated: two 4:3 screens side by side (status, and the nine live dials as a screen) plus the intercom grille |
| Annunciator | Regenerated as a plain framed screen (today it borrows the old viewer model, buttons and all) |
| Coffee station, THRACE CAFÉ plate | Kept as is |
| Command couch, crew seats, the dais | Kept |
| Pell's pedestal | Kept |
| The two shaft hatches | Replaced by generated shaft casings with round hatches |
| Flat ceiling, its lamp collar, the three pipe rings | Replaced by the dome, the cornice tray and the kick plate |
| Contact and wall shadows | Kept, placed from the layout |
| Crew, live screens, menus, 1MC and action-stations lighting, exterior feed | Unchanged |

## 4. Pieces to generate

Each piece: one Gemini image (9 credits), which I review against the spec and show you, then a Meshy model (15 credits), then its screens are measured and mounted.

| Piece | Envelope (w × h × d) | Screens (all blank black in the art) | Notes |
|---|---|---|---|
| Wall fixture: services | 0.9 × 2.6 × 0.3 m | none | Three pipes from the cornice to the kick plate, hand-wheel valve, junction box |
| Wall fixture: locker | 0.9 × 2.6 × 0.3 m | none | Damage-control locker |
| Wall fixture: breaker | 0.9 × 2.6 × 0.3 m | none | Breaker cabinet, conduit up to the cornice, two small dials |
| Wall fixture: door side | 0.9 × 2.6 × 0.3 m | none | Grab rail, extinguisher in a bracket, 1MC speaker grille |
| Shaft casing with hatch | 1.5 × 2.75 × 0.7 m, half-round | none | 1.2 m round hatch, striped rim |
| Captain's floor hatch | 0.9 m round, flush | none | Striped rim, fold-down rail |
| Main viewer | 2.5 × 1.65 × 0.25 m | 1 × 16:9, 2.2 × 1.24 m | Flush wall mount, no cables, no buttons |
| Tactical station | 1.6 × 1.45 × 1.0 m | 3 × 4:3: centre 0.56 × 0.42 m, sides 0.44 × 0.33 m angled in | Heavier, angular body |
| Nav station | 1.6 × 1.45 × 1.0 m | 3 × 4:3, same sizes | Lighter, rounder body, so the two read apart |
| Science bank | 3.4 × 1.45 × 0.95 m | 4 × 4:3, each 0.52 × 0.39 m | Gently curved |
| Engineering panel | 2.0 × 1.2 × 0.25 m | 2 × 4:3, each 0.72 × 0.54 m | Intercom grille at the right |
| Annunciator frame | 0.75 × 0.6 × 0.15 m | 1 × 4:3, 0.56 × 0.42 m | Plain riveted frame |
| Chart table | 1.5 × 0.95 × 1.0 m | 1 × 4:3 horizontal, 1.2 × 0.9 m | Standing height, rails round it |
| Dome lamp hub | 1.8 m round | none | Seen from below |

## 5. Concept images (look target, 18 credits)

`design/art_style/cic_concept_forward_v1.png` and `cic_concept_aft_v1.png` (spec `design/art_style/specs/cic_round5_concept.json`).

What they get right:
- A round drum room with a ribbed dome, a lamp hub and caged lamps along the ribs, and a cable-tray ring where the wall meets the dome.
- Shaft doors with striped rims on both side walls, and the floor hatch in front of the chair.
- The engineering panel and annunciator on the left wall, the coffee cabinet on the right.
- Pipes running straight from the tray to the floor, valve wheels, lockers and breaker cabinets on the aft wall.
- The chart table aft left in the aft view, which is the chair's right.
- Nothing hanging in front of a screen.

What the build will not copy:
- The hatches are drawn as tall ovals. The spec says 1.2 m round, so the build makes them round.
- The chair is a sofa in one image and an office chair in the other. The real crash couch stays.
- The science bank shows three screens instead of four, and the consoles still carry small keypads. This is why each station is generated on its own with an exact screen count, then checked.
- Both images are cut-away dioramas, seen from outside the wall. In the game you stand inside.

## 6. Steps and approval gates

0. ~~Strip the procedural fit-out~~ (done).
1. **This plan, the floor plan, two concept images. Approval.**
2. **The room shell in code.** No credits. Dome, cornice tray, kick plate, plain and vent bays; the shaft casings and floor hatch as placeholders; every existing piece re-placed from the layout file. The checker runs as a test. Screenshots to you.
3. **Wall kit.** Images of the four fixtures, the shaft casing and the floor hatch go to you first, then models, then placement.
4. **Stations without controls.** Images of the six pieces go to you as a set, then models, then the screens are measured and mounted, then the tests run.
5. **Chart table and dome hub.**
6. **Finish.** Performance check (budget 300 draw calls, 400k triangles), all tests, docs, hosted build and zip.

## 7. Credits

| Item | Credits |
|---|---|
| Concept images (2), spent | 18 |
| Wall kit (6 pieces) | 144 |
| Stations (6 pieces) | 144 |
| Chart table and dome hub | 48 |
| Reserve for redos (about 3) | 70 |
| **Total** | **about 425 of 2,887** |

This is up from the ~260 first quoted, because the doc check added the shaft casings, the floor hatch, the dome hub and the chart table.

## 8. Defaults taken (say if any should change)
- The captain's floor hatch sits between the chair and the main viewer.
- The chart table sits aft right of the chair.
- The tactical station loses its guarded firing lever; FIRE stays on screen.
- The room stays 11.2 m across.
