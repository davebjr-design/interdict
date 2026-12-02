// The control room's floor plan, as data (2026-12-02, rev 2: wall units). One source for the build, the floor-plan drawing and the layout
// checker (tools/cic_layout_check.js), so nothing is placed by eye. Room-local metres: y up, +z toward the main viewer (the front), +x on
// the captain's left. Angles are degrees from +x toward +z (90 = front, 270 = aft).
//
// Every hatch carries a PRESS / VACUUM status lamp beside it (Dave, 2026-12-02).
//
// The wall is 24 bays of 15 degrees. Every bay belongs to exactly one UNIT (1, 2 or 3 bays wide). All units share one trim: a pilaster at
// every unit boundary (a mullion inside multi-bay units), the cornice cable tray above and the plinth below. What a unit holds (a console,
// a screen, a locker, a hatch) is built into it, with fairings that run back into its own back panel and tuck under the pilasters, so
// nothing stands loose in front of the wall (Dave, 2026-12-02).
//
// Docs it answers to: docs/ship_interior_hull_spec.md (round room, dome, ladder shafts with 1.2 m round doors, now outboard in flank
// blisters per Dave 2026-12-02), docs/cic-decisions-2026-12-02.md (stations and screens), docs/ftl-and-chart-table.md (chart table).
window.CIC_LAYOUT = {
  "room": {
    "R": 5.6, "rim": 3.0, "apex": 5.0, "bays": 24,
    "plinth": [0, 0.15], "cornice": [2.75, 3.0], "pilaster": { "w": 0.16, "d": 0.12 },
    "note": "11.2 m floor (Dave, 2026-12-02: a little roomier; hull spec 9.6 m). Ceiling 3.0 m at the rim rising to 5.0 m at the centre (hull spec: the forward head is the dome)."
  },
  "eye": { "chair": [0, 1.35, -0.55], "standing": 1.62 },
  "units": [
    { "id": "shaft_L", "type": "shaft", "bays": [0], "depth": 0.15, "door": 1.2, "blister": true, "lamp": ["PRESS", "VACUUM"] },
    { "id": "engineering", "type": "engineering", "bays": [1, 2], "depth": 0.28, "h": [0.95, 1.85], "screens": ["annun", "eng", "engdials"] },
    { "id": "tactical", "type": "console", "bays": [3, 4], "depth": 1.0, "h": 1.45, "who": "Dace", "screens": ["tid", "tac", "fire"] },
    { "id": "main_viewer", "type": "viewer", "bays": [5, 6, 7], "depth": 0.3, "h": [1.0, 2.4], "screens": ["overview"] },
    { "id": "nav", "type": "console", "bays": [8, 9], "depth": 1.0, "h": 1.45, "who": "Abara", "screens": ["helm", "nav", "comms"] },
    { "id": "coffee", "type": "coffee", "bays": [10], "depth": 0.6, "h": 1.3, "screens": ["thrace"] },
    { "id": "u11", "type": "doorside", "bays": [11], "depth": 0.3 },
    { "id": "shaft_R", "type": "shaft", "bays": [12], "depth": 0.15, "door": 1.2, "blister": true, "lamp": ["PRESS", "VACUUM"] },
    { "id": "u13", "type": "doorside", "bays": [13], "depth": 0.3 },
    { "id": "u14", "type": "services", "bays": [14], "depth": 0.3 },
    { "id": "u15", "type": "locker", "bays": [15], "depth": 0.3 },
    { "id": "u16", "type": "breaker", "bays": [16], "depth": 0.3 },
    { "id": "science", "type": "console", "bays": [17, 18, 19], "depth": 0.95, "h": 1.45, "who": "Quill", "screens": ["em", "opt", "ir", "contacts"] },
    { "id": "u20", "type": "breaker", "bays": [20], "depth": 0.3 },
    { "id": "u21", "type": "locker", "bays": [21], "depth": 0.3 },
    { "id": "u22", "type": "services", "bays": [22], "depth": 0.3 },
    { "id": "u23", "type": "doorside", "bays": [23], "depth": 0.3 }
  ],
  "floor": [
    { "id": "seat_tactical", "kind": "seat", "a": 52.5, "Rc": 3.95, "w": 0.7, "d": 0.7, "h": 1.35, "face": "out", "of": "tactical" },
    { "id": "seat_nav", "kind": "seat", "a": 127.5, "Rc": 3.95, "w": 0.7, "d": 0.7, "h": 1.35, "face": "out", "of": "nav" },
    { "id": "seat_science", "kind": "seat", "a": 270, "Rc": 4.0, "w": 0.7, "d": 0.7, "h": 1.35, "face": "out", "of": "science" },
    { "id": "dais", "kind": "step", "x": 0, "z": -0.55, "r": 1.5, "h": 0.14 },
    { "id": "couch", "kind": "chair", "x": 0, "z": -0.55, "w": 1.0, "d": 1.6, "h": 1.55, "rot": 90 },
    { "id": "pell_pedestal", "kind": "prop", "x": 1.9, "z": -0.6, "r": 0.36, "h": 1.0 },
    { "id": "chart_table", "kind": "table", "a": 232, "Rc": 3.1, "w": 1.5, "d": 1.0, "h": 0.95, "face": "chair", "screens": ["chart"], "new": true },
    { "id": "floor_hatch", "kind": "hatch", "x": 0, "z": 1.6, "r": 0.45, "h": 0, "lamp": ["PRESS", "VACUUM"], "pending": "Dave asked what it is for (2026-12-02); kept in reserve until he decides" }
  ],
  "blister": { "w": 2.2, "out": 1.7, "trunk": 1.4, "note": "bump-out along each flank of the hull, outboard of the room wall, as on some Russian submarines: the ladder trunk plus cable and pipe runs (Dave, 2026-12-02)" },
  "hatchLamp": { "labels": ["PRESS", "VACUUM"], "rule": "every hatch has one beside it: PRESS lit means the far side holds air and the hatch is safe to open; VACUUM lit means opening it vents this room (Dave, 2026-12-02). Labels are painted in code, never by the image model." },
  "zones": [
    { "id": "door_L_approach", "a": 0, "R0": 4.2, "R1": 5.4, "w": 1.2 },
    { "id": "door_R_approach", "a": 180, "R0": 4.2, "R1": 5.4, "w": 1.2 },
    { "id": "floor_hatch_clear", "x": 0, "z": 1.6, "r": 0.8 }
  ],
  "targets": [
    { "id": "main_viewer", "must": 1.0 },
    { "id": "engineering", "must": 0.9 }
  ]
};
