# CIC scale pass (2026-12-01)

Problem: the 3D CIC read as a tabletop diorama. The room was already a real size (about 12 m across, 3.6 m wall), but the ROOM camera floated outside a front-cutaway wall, 9.6 m back and 4.4 m up at 42 degrees, so you looked down into a small cutaway model.

What changed (`web/cic3d/cic3d.js`, room block):
- **Camera**: ROOM view now stands inside the room behind the CO couch (eye 2.2 m, 64 degrees, looking slightly up at the table). Section and screen tiers are unchanged.
- **Shell**: two constants, `RAD = 8.5` and `WALLH = 5.6` (was 6 and 3.6). Full wraparound wall with a gap behind the couch, ribs every 1.5 m, panel seams, three rails.
- **Ceiling**: disc, 12 radial trusses, lamp panels, cable-tray rings. The annunciator now hangs from it on two rods.
- **Scale cues**: wall racks run around the sides at 1.4x (2.9 m tall), two 2.3 m round blast hatches, panel seams and rings. A person-sized door beside the consoles is the yardstick.
- **Depth**: `FogExp2` (0.036) so the far wall and ceiling sink into haze. Close tiers are unaffected.

Benches, couches, crew and props were not scaled. Slots fit a GLB to the fallback's bounding box, so Meshy props drop in at the same size.

Tuning: change `RAD`, `WALLH` and `VIEWS.room` in `cic3d.js`. Larger `RAD` gives more floor and a more distant wall; the fog density may want to follow.

Not done: the walkable ship spine (`web/ship3d_babylon/`, 4.8 m radius, 2.9 m ceiling rooms) is a separate scene and is unchanged.

Before/after: `tests/shots/scale_before_after.png`.
