# CIC asset list (Meshy)

> **Superseded (2026-12-02/03).** The generated (Meshy) asset tiers for the control room were dropped; units and stations are built in code with the Quaternius kit (`design/kits/README.md`). The ideas list (making it feel alive, voice plan) may still be useful.

Slots come from `docs/cic3d_build_plan.md` (`Slots.make(key, fallback)`; drop `assets/props/glb/<key>.glb` and list it in `manifest.json`). Style target: worn 1980s-90s military CIC, matte olive and grey metal, amber/green/cyan screen glow, taped labels, scuffs, cable runs. Real-scale, low-poly-friendly (game-ready, under about 20k tris per prop), PBR textured.

Status (2026-12-01): Meshy signed in, balance 3,415 at start. **Done and live in the CIC: couches and CRT housings** (70 credits). Everything else still procedural. See "Tier 1 run" at the bottom.

## Tier 1: biggest immersion per credit (generate first)
| Slot | Prompt seed | Why |
|---|---|---|
| couch_crew / couch_co | Heavy acceleration couch, padded black vinyl, five-point harness, grab handles, worn armrest control pod, military spacecraft | The brace mechanic lives here; the player sees what "brace" means |
| harness | Five-point harness, buckled, olive webbing, steel buckle | Pairs with the 5 s flip warning |
| crt | Chunky 1980s military CRT monitor in a steel bezel with brushed knobs and a taped label strip | Frames all eight screens; the single most visible prop |
| bench_sensors / bench_attack / bench_systems | Modular steel console bench with sloped panel, recessed monitor bays, kick plate, cable trays, scuffed paint | Defines the room silhouette |
| annunciator | Overhead warning light panel, rectangular backlit legend tiles in a steel frame | Already live-driven; gets a proper housing |

## Tier 2: tactile controls (what the hands-on mode touches)
keypad (B3), trackball (B4), joystick (B5), fire_box (B6, guarded hot switch with hazard stripes), gauge (B7, round analog dial), rotary + toggles (B8), rack + breaker (B10). Generate as a single "control kit" sheet, then split if Meshy handles it, otherwise one call each.

## Tier 3: room dressing (cheap, high feel)
- Map table with glass top (the hologram sits over it)
- Hologram projector emitter ring
- Wall cable bundles and conduit runs
- Fire extinguisher, first-aid box, emergency light
- Coffee cup with lid and clip (zero-g flavour), taped checklist, crew-name placards (QUILL, ABARA, CASTELLAN, DACE, FENWICK, PELL)
- Overhead pipe and ducting set, floor grating, hatch door

## Not Meshy
- Screen content (already live canvases).
- Crew rigs and animation: after the F-key cuts feel right (build plan step 3). Rig through Meshy later.
- Voice: see below.

## Making it feel alive (ideas, no code yet)
1. **Ambient audio bed**: ventilation hum that rises with heat sink; relay clicks on every order; muffled hull creak that grows under g.
2. **Crew chatter layer**: low-priority overheard lines between officers (Quill and Dace trading a joke, Fenwick muttering about a seal). Never carries information; makes silence meaningful when it stops.
3. **Light as state**: room lighting shifts amber on warning, red-dim on battle stations, cold blue in stealth. Screen glow bleeds onto faces and consoles.
4. **Physical reaction**: camera and loose props (coffee cup, tags, cables) sway with g load and drift during a flip; the 5 s flip warning gets a visible tell (cup slides).
5. **Officer posture**: each officer visibly braces on Abara's call; a missed brace shows someone caught unsecured.
6. **Console wear telling a story**: handwritten tape labels from the crew, a taped photo, a counter of ships ID'd.
7. **Answerback texture**: officers lean in or turn when they raise a call; unanswered calls get repeated at rising urgency.

## AI voice generation plan
- Catalog: `tools/tts/catalog_lines.js` expands `Stations.ROWS` into 279 static lines (answerbacks and H6/H7 included). Render these once per voice and store in `web/voice_clips/` (manifest already supported by `voice.js`).
- Live-number lines ("peaks at 3.2 g") either get quantised number clips stitched together, or go to a streaming TTS service at runtime; stitched clips are cheaper and offline-safe.
- One distinct voice per officer; keep radio-filter post-processing in the audio chain so the clips match and compress well.
- Service choice is open: evaluate for latency, per-character cost, licensing for shipped games, and voice-cloning terms before committing.


## Tier 1 run (2026-12-01)
Live in the scene (`assets/props/glb/manifest.json`, wired by `Slots`):
| Slot | Source | Meshy tasks | Credits |
|---|---|---|---|
| couch_crew, couch_co (+ _br brace variants) | multi-image-to-3d from the four A1 reference views, textured (2k, no PBR), then remesh 15k | 01a232da-7fed-7288-8822-f63df99ea11b, remesh 01a232dc-ae7e-7625-bc40-fd79459614b0 | 35 |
| crt_body (nine CRTs on the benches) | text-to-3d preview, refine (2k, no PBR), remesh 8k | preview 01a232da-a6e1-7767-9c78-5080826b718f, refine 01a232dc-b1cf-7436-8750-97957aa4ece0, remesh 01a232de-9cd7-76e8-9e9d-c90f81c4b7cf | 35 |

Not generated, on purpose:
- **Harness**: stays procedural. It is part of the brace pose and tilts with the seat; a static GLB strap set would not follow.
- **Bench bodies**: stay procedural. They are crescent desks that the live hardware (keypads, gauges, rotaries) and the three CRT mounts are positioned against; a freeform bench would put controls in the air.
- **Annunciator frame**: low value for the effort (it carries the live lamp texture and lamp meshes); later.

Pipeline notes:
- Style: the A1 reference sheet (hand-inked cartoon, olive, brass, steel-teal) is the style bible. Image-to-3D from a clean reference gave the couch exactly; text-to-3D with a style-first prompt ("Chunky hand-painted stylized game prop ...", palette named, positive wording) gave a CRT that matches. For future props, generate a reference in this style first, then image-to-3D.
- Look in engine: `Slots.toon()` turns every loaded GLB into toon-shaded materials (painted map, linear encoding) plus the same inverted-hull outline as the procedural props. That is what makes Meshy output sit next to hand-built geometry.
- Size: Meshy refine output was 317k triangles and 19 MB. Remesh to 8-15k in Meshy (5 credits), then `gltf-transform resize --width 1024 --height 1024` and `webp` (the bundled GLTFLoader reads WebP). Final: couch 1.0 MB, CRT 0.6 MB. Raw and task files live in `design/assets/cic_props/` (git-ignored: signed URLs).
- Slot fixes made on the way: the manifest loaded after the scene was built, so swaps never ran (now `Slots.apply()` after load); fit boxes are measured in the slot's own space (rotated benches skewed them); the seated officer and harness straps are tagged `occ`/`keep` and survive a swap; loaded models are cached and cloned.
- CRT mode: manifest `mode: "crt"` with `k` (scale) and `screen` (centre of the GLB's own glass and its width, in GLB units) puts the glass behind the live screen plane at the group origin.
- Brace: the braced seat is now a rigid tilt (-0.8 rad about the seat pivot) of seat, officer and straps together, for both the procedural and the GLB couch.

## Tier 2 run (2026-12-01): static props
- rack (preview 01a232ec-90df-767c-8968-a47eb9f2c363, refine 01a232ed-7464-7481-8145-366719b7c463, remesh 01a232ee-4b65-7136-8549-085a993bb08c) and breaker (preview 01a232ec-9c0c-747b-873c-f0677d637fb0, refine 01a232ed-77f3-778c-ab8b-f144b9d66363, remesh 01a232ee-4ed8-70c6-95e7-e0acca79f427) are live as full GLB slots. 35 credits each via text-to-3d preview, refine, remesh, then 1024 webp.
- Interactive hardware (keypad, trackball, joystick, fire box, gauge, rotary, toggles) stays hybrid: GLB housing plus procedural moving and live parts. Not started.
- Animation catalog has sit clips: Chair Sit Idle Male/Female (32/33), Stand to Sit (57), Sit to Stand (52/53), Walk to Sit (60). Character step is next after hardware.

## Characters in the CIC (2026-12-01)
- Meshy animations on the existing Abara rig (rig 01a1843e-cd65-73f3-bca1-95d74e3d079b), 3 credits each: Chair Sit Idle Female (action 32, task 01a232f4-e0cd-7327-8efd-b40c6153e2d1), Sit to Stand Female (52, 01a232f4-e52c-72b4-a9a1-39bc3de86dc0), Chair Sit Idle Male (33, 01a232f4-b7c8-70de-99ae-c6954eb4cec1), Stand to Sit Male (57, 01a232f4-bc64-73bf-b01e-b0cffc83ff84). Raw GLBs are 14.5 MB; resize 512 + webp gives about 1.8 MB.
- web/cic3d/cic3d.js `Crew`: loads a rigged GLB, clones with SkeletonUtils, toon material plus a skinned ink outline (OUTS), snaps the pelvis bone onto the cushion (the clip root sits behind the seat), plays the clip. `Crew.sit(couches[i], 'abara_sit.glb')`. Currently only seat 1 is occupied and brace swaps back to the procedural officer.
- Open: recline (Meshy sit is an upright chair pose; the couch reclines), brace variant, the other four crew, stand-to-sit and walking in.
