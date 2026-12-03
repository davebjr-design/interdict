# Control room rebuild: plan for approval (2026-12-02, revision 2)

> **Superseded in part (2026-12-02/03).** The layout, the unit/bay system, the trim, the hatch lamps and the collision rules below stand. The **art method does not**: Dave rejected the generated pieces (Gemini images, Meshy models, painted flats, upscaling) and the inked style. Current method: every unit and station is **built in code** to its bay (`ship3d_bjs.js`, `KIT` and `buildConsole`), detailed with the **Quaternius Modular Sci-Fi kit** (CC0; `glb/kit_qms.glb`, `design/kits/README.md`) and **textured metal** (`hunt/metal_tex.js`: worn paint, perforated back sheets, black ribbed bay walls, tread-plate deck, scuffed overlay on the stations). Cartoon banding and outlines are off in the CIC. Stations: one perforated backboard per unit, desk, sloped deck, plain bezels like the main viewer; engineering is one vertical column (alerts, readout, gauges). The credit budget and the per-piece Gemini/Meshy steps below are history.

**History.**
- Dave, 2026-12-02: the procedural fit-out "went badly" (objects overlapping, ladders to nowhere, cables in front of screens). He approved rebuilding the room from generated pieces: stations without physical controls, everything the room has now kept, done step by step and consistent with the docs.
- Revision 1 (floor plan, two concept images): the layout is fine.
- Revision 2 answers his notes on it:
  - the art still looked like objects dropped into the room, so the wall becomes units with a shared trim;
  - the side hatches lead into bump-outs along the hull;
  - every hatch gets a PRESS / VACUUM lamp;
  - he asked what the captain's hatch is for (section 4).

**Status.**
- Step 0 done: the procedural fit-out is removed, shadows kept (commit 43c93e5).
- The layout file, checker and floor plan are revised.
- Five concept images made, 54 credits in all. Nothing else spent.

## 1. The wall as units, with one trim

Every 15° segment of the wall (24 bays of 1.47 m) belongs to exactly one **unit**, one, two or three bays wide.

**Shared trim, the same everywhere:**
- a brass-capped **pilaster** at every unit boundary (a thin mullion inside wide units);
- one continuous **cable-tray cornice** at 2.75 to 3.0 m;
- one continuous **plinth** at 0 to 0.15 m.

The cornice and plinth are built in code as continuous rings, so they cannot break.

**What goes in a unit is built into it.**
- A console grows out of its unit's back panel: a sloped top cowl, and side cheeks that sweep back and tuck under the pilasters.
- Screens sit flush in angled fascias, never on brackets.
- Lockers, pipes, breakers and extinguishers sit inside the bay, not in front of it.
- Pipes run inside their bay from the cornice down into the plinth.
- Nothing stands loose against the wall. The only things on the floor are the furniture: crew seats, the command chair on its dais, Pell's pedestal and the chart table.

**How the kit is made.**
- The pilaster is generated once and reused at every boundary.
- Each unit is generated with plain side flanges that tuck behind the pilasters, so neighbouring units always meet cleanly.

| Bays | Unit | Holds |
|---|---|---|
| 0 | Shaft door (left) | 1.2 m round hatch into the bump-out, PRESS / VACUUM lamp |
| 1–2 | Engineering | Annunciator, engineering screen, nine-dial screen, intercom grille |
| 3–4 | Tactical (Dace) | Console: TARGET ID, TACTICAL, FIRE CONTROL |
| 5–7 | Main viewer | One 2.4 × 1.35 m screen recessed in a framed surround |
| 8–9 | Nav / helm (Abara) | Console: HELM, NAV PLANNER, COMMAND NET |
| 10 | Coffee niche | Pot and mugs clamped in a recess, THRACE CAFÉ plate |
| 11, 13, 23 | Door side | Grab rail, extinguisher in a recess, 1MC grille |
| 12 | Shaft door (right) | As bay 0 |
| 14, 22 | Services | Three pipes and a hand-wheel valve in a recessed channel |
| 15, 21 | Locker | Full-height flush locker door |
| 16, 20 | Breaker | Recessed breaker cabinet |
| 17–19 | Science bank (Quill) | Console: EM, OPTICAL, THERMAL IR, CONTACTS |

The front half is one continuous built-in run: engineering, tactical, main viewer, nav, coffee.

## 2. How overlaps are prevented

All positions come from one file, `web/ship3d_babylon/hunt/cic_layout.js`. The build places from it, the floor plan is drawn from it, and the checker (`tools/cic_layout_check.js`) tests it.

The checker fails if:
- a bay is in no unit or in two;
- furniture overlaps a unit or other furniture, or stands closer than 0.3 m;
- a door approach or the hatch is blocked;
- a hatch lacks its PRESS / VACUUM lamp;
- the captain cannot see the main viewer or the engineering unit from the chair;
- a station, door, the hatch, the chart table or the coffee cannot be walked to.

It passes now. Drawing: `docs/img/cic_floor_plan.png`, the plan with the wall unrolled under it.

## 3. Hatches, the bump-outs, and the PRESS / VACUUM lamp
- **Bump-outs** (Dave): each ladder shaft runs in a bump-out along its flank of the hull, as on some Russian submarines. It carries the ladder trunk plus cable and pipe runs. In this room the shaft door is a flush wall unit: a 1.2 m round hatch, striped rim, grab rails. The ladder is beyond it, in the bump-out, going down; this is the top deck.
- **PRESS / VACUUM lamp on every hatch.** A small two-lamp box on the door panel's upper corner:
  - PRESS (green) lit: the far side holds air, safe to open;
  - VACUUM (red) lit: opening the hatch would vent the room.
- **The lamp is live, not painted.**
  - The model carries blank label plates; the words are painted in code, because the image model garbles lettering.
  - The lamps are driven by game state: PRESS normally, VACUUM if the trunk is breached. This gives damage control something to show.
- **Recorded in the hull spec** as an amendment to "Moving about". The bump-out's size and its route past the tanks and radiator channels are settled in the whole-ship pass.

## 4. The captain's floor hatch (Dave asked what it is for)
- The hull spec puts the captain's stateroom on the deck below (A2): a 3.4 m pod "under the CIC's floor hatch", with "the only door on the ship that closes".
- The hatch would be the captain's private ladder down to his quarters, which is where Dave decided the patron's briefing call can be taken.
- The alternative is to drop it and reach the quarters by the shafts like everyone else, one deck down. The pod's side door on A2 already exists in the spec.
- **Held in reserve until Dave decides.** It costs nothing until then.

## 5. The ship's diameter (Dave: small should be fine)
- The hull spec's hull is **14 m across**, built round a **9.6 m** control room: a 10 m pressure cell plus a 2 m tank ring each side. An Ohio-class submarine is 12.8 m.
- This build's room is **11.2 m** (Dave: "a little roomier"). Carried through the same way, that makes the hull **about 15.6 m**, and about 19 m across the bump-outs.
- Both are small. Which one stands is the first question of the whole-ship pass.

## 6. Checked against the documentation

| The docs say | Where | The plan |
|---|---|---|
| Round puck; ceiling 3.0 m at the rim rising to 5.0 m at the centre (the forward head is its dome) | `ship_interior_hull_spec.md`; `command_experience.md` build step 5 | Domed ceiling; today's is flat at 3.2 m |
| Ladder shafts, port and starboard, with 1.2 m round side doors | hull spec, now amended (bump-outs) | Two flush shaft-door units on the side walls |
| Science bank aft, "between the two ladders" | `claude/cic-and-hunt-design.md` §2 | The science bank fills the aft wall between the two side-wall shafts |
| No gravity at coast; rails everywhere; brace points | hull spec; `mechanics_brace.md` | Grab rails built into the door and door-side units; belts at every seat; brace points rebuilt from the layout |
| Hazard stripes on hatch rims; brass on our ship only | hull spec, colour cues | Striped hatch rims, brass pilaster caps |
| Stations, officers, screens, F keys | `cic-decisions-2026-12-02.md` | Unchanged |
| Engineering panel in the captain's glance; annunciator beside it | decisions doc | Engineering unit, bays 1–2, annunciator included; 100% visible from the chair |
| Chart table aft of the chair | `ftl-and-chart-table.md` | Aft right of the chair (straight aft leaves 1 m); its screen stays black until the FTL work |
| No words; blank screens; civilian crew; no navy motifs | `claude/art-pipeline-cic-stations.md` | In every prompt; hatch-lamp words painted in code |
| Remove physical controls (Dave) | — | Plain desk lip and hand rest. FIRE stays on screen. The intercom grille, Pell's pedestal and the coffee clamps stay |

## 7. Everything in the room now, and what happens to it

| Element | Plan |
|---|---|
| Main viewer | Becomes the 3-bay viewer unit: 2.4 × 1.35 m screen (now 1.48 × 0.83), no hanging cables |
| Tactical and nav stations, seats | 2-bay console units without controls; same three screens each; nav side screens grow from 19 cm to about 44 cm wide |
| Science bank, seat | 3-bay console unit without controls; four equal screens |
| Engineering panel and annunciator | One 2-bay engineering unit with all three screens and the intercom grille |
| Coffee station, THRACE CAFÉ plate | Rebuilt as a coffee niche unit; the plate is kept |
| Command couch, crew seats, dais, Pell's pedestal | Kept |
| Shaft hatches | Flush shaft-door units with PRESS / VACUUM lamps |
| Flat ceiling, its lamp collar, the pipe rings | Replaced by the dome, cornice and plinth |
| Contact and wall shadows | Kept, placed from the layout |
| Crew, live screens, menus, 1MC and action-stations light, exterior feed | Unchanged |

## 8. Concept images (54 credits)

`design/art_style/`: `cic_concept_forward_v1`, `cic_concept_aft_v1` (revision 1), `cic_units_forward_v1`, `cic_units_aft_v2`, `cic_units_elevation_v1` (revision 2).

What the revision 2 images show:
- **The elevation** shows the trim system itself:
  - brass-capped pilasters, the cable-tray band along the top, the plinth;
  - the door bay with its two-lamp box over blank label plates;
  - a door-side bay with grab rail and extinguisher;
  - an engineering screen bay, and a console whose cowl meets the pilasters.
- **Looking forward:** the front half as one built-in run, with the main viewer recessed across its bays, the coffee niche in the wall and status lamps over both doors.
- **Looking aft:** pipes, lockers and the extinguisher sit flush in their bays; the science bank is built into the wall.

What the build will not copy:
- the oval hatches (the spec says 1.2 m round);
- the office chair (the real crash couch stays);
- three screens on the science bank instead of four, and small keypads on the consoles;
- a coffee niche on the aft wall.

That is why each unit is generated on its own with exact screen counts, then measured.

## 9. Pieces to generate

Each piece: a Gemini image (9 credits), which I check and show you, then a Meshy model (15 credits), then its screens are measured and mounted.

| Piece | Bays | Screens (blank black in the art) |
|---|---|---|
| Pilaster (reused at every boundary) | — | none |
| Shaft door unit | 1 | none; two-lamp box with blank plates |
| Door-side unit | 1 | none |
| Services unit | 1 | none |
| Locker unit | 1 | none |
| Breaker unit | 1 | none |
| Coffee niche unit | 1 | THRACE CAFÉ plate (existing canvas) |
| Engineering unit | 2 | 3 × 4:3: annunciator 0.5 × 0.38 m, engineering 0.64 × 0.48 m, dials 0.64 × 0.48 m |
| Tactical console unit | 2 | 3 × 4:3: centre 0.6 × 0.45 m, sides 0.48 × 0.36 m angled in |
| Nav console unit | 2 | 3 × 4:3, same sizes; lighter, rounder body so the two read apart |
| Main viewer unit | 3 | 1 × 16:9, 2.4 × 1.35 m |
| Science console unit | 3 | 4 × 4:3, each 0.52 × 0.39 m |
| Chart table (furniture) | — | 1 × 4:3 horizontal, 1.2 × 0.9 m |
| Dome lamp hub | — | none |
| Captain's floor hatch | — | only if Dave keeps it |

The dome shell and ribs, cornice and plinth are built in code and painted in the same style.

## 10. Steps and approval gates
0. ~~Strip the procedural fit-out.~~ Done.
1. ~~Plan, floor plan, concept images.~~ Done; revision 2 is this document. **Approval.**
2. **Room shell in code** (no credits):
   - dome, cornice, plinth, pilasters as placeholders;
   - every unit as a placeholder block in its bays;
   - the PRESS / VACUUM lamps working;
   - every existing piece re-placed from the layout file;
   - the checker running as a test.
   Screenshots to you.
3. **Trim and small units:** pilaster, shaft door, door side, services, locker, breaker, coffee niche. Images to you first, then models.
4. **Station units:** engineering, tactical, nav, main viewer, science. Images to you as a set, then models, then the screens are measured and mounted, then the tests run.
5. **Chart table and dome hub.**
6. **Finish:** performance check (300 draw calls, 400k triangles), tests, docs, hosted build and zip.
7. **Then (Dave): the same floor plan for every deck and the whole ship in profile.** First questions: the hull diameter, the bump-outs' size and route, the captain's hatch.

## 11. Credits

| Item | Credits |
|---|---|
| Concept images so far | 54 (spent) |
| Trim and small units (7) | 168 |
| Station units (5) | 120 |
| Chart table and dome hub | 48 |
| Reserve for redos (about 3) | 70 |
| **Total** | **about 460 of the 2,887 there were** |
