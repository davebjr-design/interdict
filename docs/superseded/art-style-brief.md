# Art style experiment: inked cel-shaded look, and the Gemini briefs (2026-12-02)

> **Superseded (2026-12-02/03).** Dave dropped the inked look and the generated art as not good enough. Current direction: simple, reliable, undistracting; code-built geometry, the Quaternius kit, textured metal, banding and outlines off in the control room. See `../cic-rebuild-plan.md` and `../../design/kits/README.md`. Kept for history.

Dave: try a much more distinct art style that is (a) light on graphics cards, staying in Babylon, and (b) visually distinctive. Reference anchors: **Codehunters** (Ben Hibon's 2006 animated short) and **Borderlands**. Not aiming for realism. This doc holds the style definition and paste-ready prompts for Gemini.

## Why this style is cheap to run
- **Flat and banded shading** replaces physically based rendering, so no image-based lighting, no metal or roughness lookups per pixel.
- **Lighting is painted into the texture**, so the scene needs very few real lights.
- **Textures can be small.** Detail is painted, not photographed, so 512 px reads as well as 2k.
- **Poly counts can fall**, because the silhouette is carried by the outline rather than by geometry.
- **The one real cost is the outline**: an inverted-hull pass is an extra draw call per mesh. `toon_bjs.js` caps this (`maxOutline`).

**Note on an earlier decision.** In November the toon shader was switched off for all Meshy assets because banding realistic PBR models looked wrong. Going this way reversed it deliberately: the shader goes back on and the assets are made for it.

## The style, in words
Codehunters' grime, ink-wash restraint and angular shapes, with Borderlands' bold outline weight and chunky shape language. Working industrial, not bright wasteland. Everything looks printed and hand-painted, never photographed.

## Palette (taken from what the build already uses)
| Role | Hex | Where |
|---|---|---|
| Hull base, deep shadow | `#0c1f1b` `#04100d` | Interior walls, recesses |
| Gunmetal mid | `#1d4a42` `#2a4452` | Panels, structure |
| Brass and amber accent | `#f0ab3a` `#c9a24a` `#e0a020` | Rails, trim, warning stripes |
| Sodium orange | `#ffb43c` | Crew gear, lamps |
| Signal red | `#ff4a3d` | Alarms, guarded switches |
| Phosphor green | `#3fd38a` `#3ddbd0` | Screens only |
| Cool paper grey | `#d7e3ea` `#c4dcd2` | Text, labels, decals |
| Ink | `#101010` | All outlines |

Rule: base surfaces are desaturated, accents are saturated and rationed. Phosphor green belongs to screens and nowhere else.

## Two kinds of image
1. **Style frames**: full scenes, to judge whether the look is right.
2. **Asset plates**: one clean subject on a plain background, to feed **Meshy image-to-3D**.

## Master style block (pasted at the top of every prompt)
> Hand-painted cel-shaded game art, in the style of the animated short Codehunters crossed with Borderlands. Bold black ink outlines of varying weight, heavier on the silhouette and lighter on interior detail. Flat colour fills with two or three steps of banded shading and hard-edged shadow shapes; no smooth gradients anywhere. Visible brush and ink-wash texture through the mid-tones, cross-hatching and stippling in the shadows, paint worn and scuffed at every edge. Grimy working-industrial surfaces: rust streaks, chipped paint, oil stains, welded patches, scratched stencilled lettering, all hand-painted rather than photographic. Chunky exaggerated proportions and strong readable silhouettes. Lighting is painted into the surfaces, not simulated. Palette: desaturated teal-black `#0c1f1b` and gunmetal `#1d4a42` as the base, warm brass `#c9a24a` and amber `#f0ab3a` as the accent, sodium orange `#ffb43c` and signal red `#ff4a3d` rationed for alarms and crew gear, phosphor green `#3fd38a` only on screens, cool paper grey `#d7e3ea` for decals and lettering. Even flat exposure. No photorealism, no PBR metal or glass, no bloom, no lens flare, no depth of field, no chromatic aberration, no volumetric god rays, no neon cyberpunk. Matte, printed, illustrated.

## Style frames
1. **The control room.** The interior of a small warship's control room, seen from behind and above the empty command chair at the centre. A large round tactical scope screen fills the forward wall, with two smaller angled console banks flanking it. Low ceiling with exposed conduit and ribbed structural arches. Four crew in worn utility clothing sit at consoles around the aft arc, backs to us. Cramped, lived-in, cables taped down, a chipped handrail, stencilled numbers on the bulkheads. Wide-angle interior, eye level.
2. **Over the shoulder at a station.** Close over the shoulder of a seated crew member working a bank of three instrument screens in a cramped warship compartment. The screens show flat phosphor-green graphs and waterfall traces, drawn as crisp flat shapes with no glow. Her hands rest on a worn console lip with amber rubber-capped switches and a scuffed trackball. Hard-edged shadow across the panel. Tight framing.
3. **The ship outside.** A 140-metre industrial salvage-and-interdiction ship drifting in deep space, three-quarter view, seen side-on. Narrow and vertical, built like a tower lying on its side: a blunt bow crew section, a long spine of tanks and trusses, a heavy drive block aft, radiator fins folded along the hull. Patched and mismatched plating, hull numbers, no sleekness. A dull brown planet limb behind it, stars as flat white dots. No engine glow.

## Asset plates (Meshy image-to-3D)
Each added: *Single subject, centred, plain flat mid-grey background, even flat lighting, no cast shadow, no ground plane, nothing cropped, orthographic three-quarter view.*
4. **A crew member.** Full body, A-pose with arms out at 45 degrees, facing the camera, bare head. A woman in her forties, lean and severe, short dark hair, sensor officer of a small salvage warship. Patched olive-grey coverall over a dark long-sleeve, a canvas tool harness across the chest, heavy work boots, one amber wristband. No insignia, no armour, no weapons.
5. **A console unit.** A single free-standing crew console: a sloped instrument desk with three small flat screens on an angled riser, rubber-capped amber switches, a trackball, a guarded red toggle under a flip cover, and a bolted equipment box below the desk. Battered gunmetal with chipped brass trim and stencilled labels.
6. **A prop set.** A small group of industrial ship props arranged in a row: a dented cargo crate with strap buckles, a bundled coil of orange hose, a bolted pipe junction with a hand valve, and a scuffed metal toolbox. Each clearly separated with space between them.

## What to check when the images come back
1. Does the outline survive at small size?
2. Are the shadows hard-edged?
3. Is the palette held (no green anywhere but screens)?
4. Is the grime painted or photographed?
5. Do the crew still look like different people?

## If it works, what follows (did not happen)
- Turn `toon_bjs.js` back on for all assets and drop the `metadata_notoon` exemption.
- Regenerate the crew and the main props through Meshy from these plates.
- Repaint the procedural room materials to flat banded fills.
- Rough cost: 400-600 Meshy credits.
