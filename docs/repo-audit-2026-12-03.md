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
| The three.js control room (`web/hunt3d.html`, `web/cic3d/`), the first Babylon prototype (`web/ship3d/`), `assets/` and their crew GLB copies | **Retired 2026-12-03.** Deleted with their tests (`cic3d_*`). The reference photos in `assets/props/a1` moved to `design/reference/a1`. |
| Generated control-room art: `glb/ink_unit_*`, the `ink_` station, viewer, engineering panel and coffee models, `hunt/ink_screens.js` and `.json`, `tools/{glb_flat,glb_front,glb_ink,rectify_unit,find_screens}.py`, `design/mockups`, `design/spikes`, `design/art_style/{front,front_x4,models}` | **Retired 2026-12-03.** The room is built in code (`buildConsole`, the wall kit, `kit_qms.glb`). Kept: the crew seat, the command couch and the three seated crew. |
| `tests/shots/` (55 MB of screenshots) | Untracked and ignored; the ink_* scripts regenerate it. |

## 3. Generated files (rebuild, never edit)

| File | Built by | Note |
|---|---|---|
| `web/hunt_rt.html`, `design/hunt.html` | `web/build_hunt_rt.sh`, `tools/build_demo.sh` | The old 2D hunt page with the engine pasted inside. Last built 2026-11-24/25, so they embed an old engine. Rebuild only if the 2D page is still wanted. |
| `design/demo_state.js` | `tools/build_demo.sh` (copy of `web/demo_state.js`) | |
| `web/ship3d_babylon/hunt/metal_tex.js` | `tools/make_metal_tex.py` | |
| `web/ship3d_babylon/glb/kit_qms.glb` | `tools/kit_blend2glb.py`, `tools/kit_pack.py` | |
| `web/ship3d_babylon/hunt/rigrest.js` | `tools/make_rigrest.py` | |

## 4. Docs: repo and Project
- The 14 Project-only docs are now in the repo: the sensor and CIC design set in `docs/` (`cic-and-hunt-design`, `science-station`, `triage-and-classify-flow`, the EM, thermal and optical specs, `sensor-chain-module`, `nav-plot-v2`, `unification-audit-2026-12-02`, `crew-reports`, `competitor-orion-spur`); the two art docs in `docs/superseded/`. `interdict-index` is not copied: it is a list of claude.ai links, and `README.md` and `BUILD_LOG.md` do that job in the repo.
- Docs that later decisions overrode carry a banner at the top saying which decision wins and where it is.
- **`docs/superseded/`** holds docs kept for history only: the three.js plans (`cic3d_build_plan`, `cic3d_interaction`), the Meshy asset list and the inked art docs.
- Only in the repo: older design docs never mirrored (mechanics_*, crew_bible, glossary, salvo_design and others). Fine as is.

## 5. Stale directives

| Topic | Current decision | Where the old one survives |
|---|---|---|
| **Officer posts** (2026-12-02) | Dace = tactical; Abara = navigation and helm; Quill = science; Castellan = engineering incl. thermal (on the intercom); Fenwick = damage control | **Engine migrated 2026-12-03**: `CREW`, `STN`, the three analyst reads (all Quill's), every report speaker, solve and fire gating (Dace), vent rate (Castellan), moments M03/M04 (Dace) and M07/M09 (Castellan), crew reports, answerbacks, station model and screens. Crew docs carry a banner. **Still old:** scene drafts and narrative data that give Dace thermal (`docs/scene_outlines.md`, `docs/scenes/act1_first_morning.md`, `data/narrative/calls.csv`, `storylets/banter_dace.json`, `banter_pell.json`); fix when the scenes are next revised. |
| **Art direction** (2026-12-02/03) | Code-built units and stations with the Quaternius kit and textured metal; no inked look, no generated art | Moved to `docs/superseded/` with banners. The Meshy plans in `ship3d_plan.md` and `ship_assets.md` carry a banner. `cic-rebuild-plan.md` now carries a banner. |
| **Nav planner** (2026-12-02/03) | Flight profile with CUSTOM; top speed in m/s beside burn g; Emergency at the 150 m/s redline | `nav_planner.md` **updated**. The engine's SPEED rung labels and tips ("percent drive", heat by rung) are legacy text. |
| **Hull and control room size** | Control room 11.2 m across in the build; shafts in bump-outs; hull about 15.6 m | `ship_interior_hull_spec.md`: the opening still says 10 m across, the room schedule 9.6 m and 14 m; the amendment at the end supersedes. `cic_scale.md` and `ship3d_plan.md` quote 9.6 m. |
| **Two 3D control rooms** | Babylon (`web/ship3d_babylon/`) is the live build | **Resolved**: the three.js room is deleted (section 2). |

## 6. Tests
After the retirements and the posts migration, every remaining test was run against the one copy. All pass except two older failures that also fail on the code before this work:
- `maneuver_test.js`: the automatic brace warning does not name the load and how soon.
- `moments_test.js`: a decision moment fires in only 1 of 3 typical hunts.
