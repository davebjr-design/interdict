# Performance budget and exterior views plan (2026-12-02)

Target machine (Dave's laptop): AMD Ryzen 7 5700U, integrated Radeon (Vega 8), 1 GB dedicated + shared system memory (17 GB total), 32 GB RAM, Windows 11, Chrome, DirectX 12. Goal: comfortably 60 fps there, never below ~45, on comparable machines.

## Where the inked CIC stands (measured, hardware-independent)

| | Command chair | Standing, whole room |
|---|---|---|
| Draw calls per frame | ~115 | ~160 (ink outlines add ~45) |
| Triangles in view | ~95k | ~150k |
| Lights | 3 | 3 |
| Textures in GPU memory | ~225 MB (after restoring the 2048 px station textures) | same |
| Live screens | 12 canvases at 1024x768, ~18 redraws/s in total | same |

Verdict: well inside what a Vega 8 handles. The real limits on an integrated chip are pixels (resolution x per-pixel shader cost) and memory bandwidth, not geometry. The scene is light on both. Headless CPU-rendered tests can't give real frame rates, so the build carries its own readout (press P) and an automatic fallback.

## Built in now

- **Native pixel density.** The engine used to render at CSS pixels, so a Windows laptop at 125-150% display scaling (and every phone) was drawn at a fraction of its pixels and stretched. This was the main cause of the soft look. It now renders at the real density, capped at 2x.
- **Full-resolution textures.** The station models were shrunk to 1024 px when packaged. They're back to Meshy's 2048 px originals (as WebP, ~6 MB for all seven).
- **Anisotropic filtering x8** on model textures: surfaces seen at a slant (floors, console tops) stay sharp.
- **Quality presets.** `?q=high|medium|low`, default `auto`. Auto starts at full resolution. If the frame rate stays under 42 for 3 s it steps the render resolution down (100% → 85% → 70% → 55%), and only then drops the ink outlines. It steps back up after 10 s above 57 fps. `low` also turns MSAA off.
- **High-performance GPU request**, plus `preserveDrawingBuffer` only for automated screenshots (it costs a copy every frame).
- **Static freeze.** Walls, floor, trims and screens get `freezeWorldMatrix()` once loaded.
- **Readout.** Press P (or `?perf=1`) for fps, frame time, draw calls, render size and quality step.

## Babylon features: use now, later, never

**Now / soon (cheap wins)**
- Thin instances for anything repeated: rivets, pipe brackets, lockers, cargo, asteroids, station modules.
- `freezeWorldMatrix` on static meshes. `material.freeze()` on materials that never change.
- LODs: pre-made from Meshy (it can export lower polycounts) or Babylon's auto-LOD for distant exterior objects.
- KTX2 / Basis compressed textures. They stay compressed on the GPU (about 4-8x less memory and bandwidth than WebP, which unpacks to full RGBA). Adopt them when the exterior assets arrive.
- AssetContainers: load the exterior, a station or a derelict as a container, add it to the scene, and remove it cleanly when you leave.
- Live screens: redraw only the screens in view; off-screen ones drop to ~2 Hz. Not needed yet (screen redraws are ~20 uploads/s), but it's the next lever if a busy room gets heavy.
- Consolidate materials (326 now). Each unique material/shader variant compiles on first sight and can hitch. Also warm shaders up behind the loading screen.

**Upgraded to Babylon 9.38.1 (2026-12-02, from 7.54.3).** All inked-CIC and legacy-build tests pass. One behaviour change bit us: a right-handed free camera now faces the other way at rotation 0, so camera facing is always set with `setTarget`, never raw angles. Useful parts still to adopt:
- the new Outline Renderer: could replace our inverted-hull outlines, which add a draw call per outlined mesh (test cost and look first);
- animation retargeting: one clip onto every crew rig;
- Frame Graph: explicit render passes, handy for an exterior-through-the-viewer pass;
- Inspector v2;
- clustered lighting, if we add many small console lights.

Risk: our toon plugin and the glTF/crew code need a regression pass. The tests in `tests/` cover most of it.

**Later, optional: WebGPU with snapshot rendering.** It cuts CPU cost per frame. Chrome on Windows supports it; keep WebGL as the fallback. Our GLSL toon plugin should translate, but needs testing.

**Avoid on the target**
- Real-time shadows beyond one small map. The toon look doesn't need them; bake or fake contact shadows.
- Screen-space reflections, SSAO, depth of field, volumetrics, Gaussian splats, PBR environment reflections (INK is already matte).
- More than ~4 dynamic lights in view.

## Budgets (Vega 8, 1080p, 60 fps)

| | Interior room | Exterior view |
|---|---|---|
| Draw calls | ≤ 300 | ≤ 300 |
| Triangles in view | ≤ 400k | ≤ 500k |
| Texture memory (resident) | ≤ 350 MB | ≤ 400 MB, KTX2 |
| Dynamic lights | ≤ 4 | 1 sun + 1 ambient |
| Outlined meshes | ≤ 120 | merged hero parts only, or screen-space outline |
| Full-screen passes | 0-1 | ≤ 2 |

## Built 2026-12-02 (round 2)
- **Exterior view** (8, or the EXTERIOR button): the control room is switched off, the hull drawn opaque, the orbit camera circles the ship; 8 or Esc returns you exactly where you were. Exterior meshes sit on their own layer (`0x10000000`) that the first-person camera never draws.
- **Exterior camera on the main viewer**: contact radial ON MAIN VIEWER, or CALL > MAIN VIEWER (SITUATION / EXT: SELECTED / EXT: OWN SHIP). A 512 px render target at a third of the frame rate, drawing only the exterior layer and the sky; over the shoulder of our hull toward the contact's displayed bearing, with a reticle and label (status, bearing, range). The hull model is still the old placeholder.
- **Babylon Inspector** behind key I (or `?inspect=1`), loaded only when asked for (Inspector v2 plus the materials and addons libraries it expects).

## Exterior views (docking, boarding, salvage)

The rule: **interior and exterior are never both live at full detail.** Each is a mode, loaded as an AssetContainer. The other is unloaded or parked at its lowest LOD.

- **Your ship from outside.** One hero model, about 40-60k triangles at LOD0, plus LOD1 (~15k) and LOD2 (~3k). 2048 KTX2 base colour, same toon/ink look. This is cheap: a single hero model costs less than the CIC does now.
- **Docked at a station.** The station is a kit of modules (rings, arms, hangars, lights), each module a thin-instanced mesh, so a big station is a few dozen draw calls. Far parts become flat impostors. Space is a single cubemap skybox (6 x 1024) with one sun light.
- **Seeing out from the CIC.** The situation viewer can show the exterior as a small render target: 512 px, 15-30 updates/s, LOD1/LOD2 models only. This costs a fraction of a full exterior view.
- **Damage.** A damage mask in the toon shader (one extra texture sample: scorch, bare metal, holes) on our ship and on derelicts. Add decals for specific hits, a few swapped broken plates, and short spark or venting particles. No physics destruction.
- **Derelicts.** Same pipeline as the hero ship. Generate a wrecked variant (or the same model with a heavy damage mask and missing pieces) plus a debris field of thin instances.
- **Asteroids.** 4-6 base rocks, each thin-instanced hundreds of times with random scale and rotation, culled per field chunk (thin instances cull as a group, so split fields into tiles). Distant belts are sprites in the skybox. A whole field costs about 10-20 draw calls.
- **Opening sequence** (demo ship approaches and boards the new ship). Camera on a scripted path (Babylon animation curves). Both ships at LOD0, a station or debris backdrop at LOD1-2. At the airlock: hatch closes, short fade, the exterior container is removed and the interior is added. The interior starts loading in the background while you fly in, so there's no stall.

## Art sharpness notes

- Meshy image-to-3D textures are AI bakes and inherently a little soft. The ink outlines and flat banded lighting carry the style, and texture detail is secondary.
- For pieces the camera sits close to (the command chair, the viewer bezel), a Meshy retexture at higher resolution, or a hand-cleaned base colour, is the next step if they still read soft.
- Screens are 1024x768 canvases. Fine at seat distance, slightly soft when stepped right up to one. They could render at 1536x1152 while zoomed if that bothers anyone.
