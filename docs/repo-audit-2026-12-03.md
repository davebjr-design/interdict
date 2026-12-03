# Repository audit: duplicates and stale directives (2026-12-03)

Dave asked for a full check after two copies of the engine turned up. What was found, what was fixed, and what is still open.

## 1. Rules from now on
- **Code: one copy.** The shared game modules live only in `web/ship3d_babylon/hunt/`. Every page, test, tool and sim script loads them from there.
- **Docs: the repo is canonical.** `docs/` in the repo is the source. The claude.ai Project (`claude/*.md`) is a reading mirror for claude.ai. Any change is made in the repo and then written to the Project as the same text. A doc that exists only in the Project is listed in section 4.
- **Generated files are never edited by hand.** They are rebuilt by their script (section 3).

## 2. Code duplicates

| What | Status |
|---|---|
| Ten engine modules existed twice, in `web/` and `web/ship3d_babylon/hunt/` (`hunt_rt_engine`, `flight_model`, `sensor_chain`, `station_model`, `station_adapter`, `answerbacks`, `annunciator`, `crew_reports`, `salvo_presets`, `voice`). They were kept identical by hand. On 2026-12-02/03 they drifted: the walkable build had changes the tests did not see. | **Fixed.** The `web/` copies are deleted. 36 tests, tools and sim scripts, the three.js page `web/hunt3d.html` and `web/build_hunt_rt.sh` now load the `ship3d_babylon/hunt/` copy. |
| `web/cic3d/live_screens.js` and `web/cic3d/audio.js` share names with Babylon files | Not duplicates: separate code for the older three.js control room (`web/hunt3d.html`). |
| Five crew GLBs exist in both `assets/props/glb/crew/` and `web/ship3d_babylon/glb/` | Same bytes. The first set feeds the three.js control room, the second the Babylon one. Goes away if the three.js page is retired (section 5). |
| `three.min.js` and `GLTFLoader.js` copied into `design/mockups/`, `design/spikes/`, `web/cic3d/`, `web/ship3d/` | Vendored libraries for old prototypes. Harmless. |
| `design/art_style/front/` and `front_x4/` | Images from the rejected painted-flat pipeline. History only. |

## 3. Generated files (rebuild, never edit)

| File | Built by | Note |
|---|---|---|
| `web/hunt_rt.html`, `design/hunt.html` | `web/build_hunt_rt.sh`, `tools/build_demo.sh` | The old 2D hunt page with the engine pasted inside. Last built 2026-11-24/25, so they embed an old engine. Rebuild only if the 2D page is still wanted. |
| `design/demo_state.js` | `tools/build_demo.sh` (copy of `web/demo_state.js`) | |
| `web/ship3d_babylon/hunt/metal_tex.js` | `tools/make_metal_tex.py` | |
| `web/ship3d_babylon/glb/kit_qms.glb` | `tools/kit_blend2glb.py`, `tools/kit_pack.py` | |
| `web/ship3d_babylon/hunt/rigrest.js` | `tools/make_rigrest.py` | |

## 4. Docs: repo and Project
- 45 docs are in both. Spot checks matched (the hull spec and the CIC asset list carry their latest sections in both).
- **Only in the Project (14):** `art-pipeline-cic-stations`, `art-style-brief`, `cic-and-hunt-design`, `competitor-orion-spur`, `crew-reports`, `em-spectrum-sim-spec`, `interdict-index`, `nav-plot-v2`, `optical-sensor-suite-spec`, `science-station`, `sensor-chain-module`, `thermal-ir-sim-spec`, `triage-and-classify-flow`, `unification-audit-2026-12-02`. To do: copy them into `docs/` so the repo is complete.
- **Only in the repo (32):** older design docs never mirrored (mechanics_*, crew_bible, glossary, salvo_design and others). Fine as is.

## 5. Stale directives

| Topic | Current decision | Where the old one survives |
|---|---|---|
| **Officer posts** (2026-12-02) | Dace = tactical; Abara = navigation and helm; Quill = science; Castellan = engineering incl. thermal (on the intercom); Fenwick = damage control | **The engine** (`CREW` map: Abara `attack`, Dace `thermal`), so crew reports and Pell's blackout line call Abara's post Tactical. About 20 docs and scenes (crew cards, roster, bible, character art brief, station model, stations and command UI, several scenes). The 3D stations already use the new posts. **Open: needs a decision on migrating the engine.** |
| **Art direction** (2026-12-02/03) | Code-built units and stations with the Quaternius kit and textured metal; no inked look, no generated art | `art-style-brief` and `art-pipeline-cic-stations` (Project), `cic_asset_list.md`, the Meshy plans in `ship3d_plan.md` and `ship_assets.md`. `cic-rebuild-plan.md` now carries a banner. |
| **Nav planner** (2026-12-02/03) | Flight profile with CUSTOM; top speed in m/s beside burn g; Emergency at the 150 m/s redline | `nav_planner.md` **updated**. The engine's SPEED rung labels and tips ("percent drive", heat by rung) are legacy text. |
| **Hull and control room size** | Control room 11.2 m across in the build; shafts in bump-outs; hull about 15.6 m | `ship_interior_hull_spec.md`: the opening still says 10 m across, the room schedule 9.6 m and 14 m; the amendment at the end supersedes. `cic_scale.md` and `ship3d_plan.md` quote 9.6 m. |
| **Two 3D control rooms** | Babylon (`web/ship3d_babylon/`) is the live build | The three.js control room (`web/hunt3d.html`, `web/cic3d/`, `docs/cic3d_*.md`) still runs and is still tested. **Open: retire it?** |

## 6. Tests
All 56 JS tests ran against the one copy. 52 pass or ran clean. Four fail, and all four fail the same way on the code before this change, so they are older problems, not new ones:
- `maneuver_test.js`: the automatic brace warning does not name the load and how soon.
- `moments_test.js`: a decision moment fires in only 1 of 3 typical hunts.
- `cic3d_shots.js` and `ink_close.js`: screenshot scripts that crash reading a page value (`"undefined" is not valid JSON`).
