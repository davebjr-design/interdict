# Art pipeline: Claude directs, Gemini's image model executes, screens mount live (2026-12-02)

> **Superseded (2026-12-02/03).** The generated stations were replaced by code-built consoles built into their bays (`ship3d_bjs.js`, `buildConsole`); the generated models and `tools/find_screens.py` were removed. Kept for history and for the prompt rules, which still apply if image generation is ever used again.

Follows `art-style-brief.md`. Dave liked the round-one Gemini frames (console, control room, ship), except the ship. He wanted Claude to direct very specific asset generation, especially stations that look right **and** hold the live screens the engine draws. Images are in the repo under `design/art_style/`.

## How Claude passes instructions to Gemini (decided: through Meshy)
- **Meshy's API includes Google's Gemini image models** (`nano-banana-pro`, `nano-banana-2`, `nano-banana-2-lite`) for `text-to-image` and `image-to-image`, alongside GPT Image models. The Meshy login works from the workspace, so no new account, key or connector is needed.
- **The channel is a spec file plus a runner.** `tools/art_gen.js` reads a spec (`design/art_style/specs/*.json`): a model, reference images, reusable prompt blocks (`{STYLE}`, `{SCREENS}`, `{NOTEXT}`, `{PLATE}`) and a list of jobs. It submits every job, waits, saves `design/art_style/<name>_vN.png` (never overwrites) and appends task id, credits and the full prompt to `design/art_style/log.jsonl`. Run: `node tools/art_gen.js <spec> [jobName ...]`.
- `image-to-image` takes 1-5 reference images (local files), so every job carries Dave's console as the style anchor.
- **Cost:** 9 credits per Nano Banana Pro image.
- The same API turns an approved image into a model (`image-to-3d`).
- **The direct Gemini API is blocked** from the workspace (the proxy refuses `generativelanguage.googleapis.com`). It could be opened by adding that host to the allowed hosts and supplying a Gemini API key as an environment secret (never pasted in chat).
- **Fallback:** Google Drive is connected, so a shared folder can act as a mailbox.

## Making a station hold live screens (the method that was used)
1. Generate the station with **blank screens**: flat matte black rectangles inside their bezels, at the aspect ratios the engine draws.
2. `image-to-3d` the approved image into a GLB, downsized to 512 px textures.
3. Measure the screen recesses in the GLB and float the engine's live canvas screens a few millimetres in front of them.
- Aspect ratios come out close, not exact, so the screen plane is fitted to the measured recess.
- A single three-quarter image means the model's back and sides are invented.

## Round 2 results (2026-12-02, spec `design/art_style/specs/cic_round2.json`)
| Asset | File | Verdict |
|---|---|---|
| Navigation station | `r2_nav_station_meshy_nanobananapro.png` | Good. Square main, two 4:3 sides, all blank. One stray pseudo-word on the brass strip |
| Tactical station | `tactical_station_v1.png` | Good. Guarded red firing lever in a striped surround, key switch, joystick; side screens angle in |
| Situation viewer | `situation_viewer_v1.png` | Good. Riveted brass bezel on a wall bracket; small anchor motifs to remove |
| Science bank | `science_bank_v1.png` | Good. Four screens on one long bank; barely curved |
| Engineering panel | `engineering_panel_v1.png` | Very good. Wide screen, nine dial gauges, bar gauge, intercom grille |
| Command couch | `command_couch_v1.png` | Very good. Reclined crash couch, five-point harness, gimbal base |
| Ship exterior | `ship_exterior_v1.png` | Closer to the hull spec but short of its slenderness; glossy highlight on the bow |

## Rules for every prompt (still valid)
- No words, letters or numbers; abstract stencil marks and hazard stripes instead. Image models copy prompt words onto signs.
- Screens blank, flat, matte black, at named aspect ratios.
- Name what not to draw from the hull spec (no long decks, no corridor, no portholes) whenever a room or the ship is in frame.
- Crew: civilian working clothes, no insignia, no armour, no helmets, no weapons.
- No navy motifs (anchors).
- Attach the approved reference to everything.

## The CIC station set (as planned then)
| Asset | Where | Screens |
|---|---|---|
| Main situation viewer | Front centre | 1 large square |
| Tactical station (Dace) | Front left | 1 square main, 2 × 4:3 |
| Navigation station (Abara) | Front right | 1 square main, 2 × 4:3 |
| Science bank (Quill) | Aft, between the two ladders | 1 square, 3 × 16:9 |
| Engineering report panel | Side wall | 1 × 16:9 plus gauges |
| Command couch | Centre | none |
