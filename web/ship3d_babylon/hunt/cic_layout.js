// The control room's floor plan, as data (2026-12-02). One source for the build, the floor-plan drawing and the layout checker
// (tools/cic_layout_check.js), so nothing is placed by eye. Room-local metres: y up, +z toward the main viewer (the front),
// +x on the captain's left. Angles are degrees from +x toward +z (90 = front, 270 = aft). Docs it answers to:
// docs/ship_interior_hull_spec.md (round room, dome, two wall shafts with round doors, the captain's floor hatch),
// docs/cic-decisions-2026-12-02.md (stations and screens), docs/ftl-and-chart-table.md (chart table aft of the chair).
window.CIC_LAYOUT = {
  "room": {
    "R": 5.6,
    "rim": 3.0,
    "apex": 5.0,
    "bays": 24,
    "fixtureFace": 5.30,
    "kick": [0, 0.15],
    "cornice": [2.75, 3.0],
    "note": "11.2 m floor (Dave, 2026-12-02: a little roomier; hull spec 9.6 m). Ceiling 3.0 m at the rim rising to 5.0 m at the centre (hull spec: the forward head is the dome)."
  },
  "eye": { "chair": [0, 1.35, -0.55], "standing": 1.62 },
  "bays": ["shaft", "plain", "plain", "vent", "vent", "plain", "plain", "plain", "vent", "vent", "plain", "plain",
           "shaft", "doorside", "services", "locker", "breaker", "plain", "vent", "plain", "breaker", "locker", "services", "doorside"],
  "floor": [
    { "id": "tactical", "kind": "console", "a": 52, "Rc": 4.66, "w": 1.6, "d": 1.0, "h": 1.45, "face": "in", "who": "Dace", "screens": ["tid", "tac", "fire"] },
    { "id": "seat_tactical", "kind": "seat", "a": 52, "Rc": 3.62, "w": 0.7, "d": 0.7, "h": 1.35, "face": "out", "of": "tactical" },
    { "id": "nav", "kind": "console", "a": 128, "Rc": 4.66, "w": 1.6, "d": 1.0, "h": 1.45, "face": "in", "who": "Abara", "screens": ["helm", "nav", "comms"] },
    { "id": "seat_nav", "kind": "seat", "a": 128, "Rc": 3.62, "w": 0.7, "d": 0.7, "h": 1.35, "face": "out", "of": "nav" },
    { "id": "science", "kind": "console", "a": 270, "Rc": 4.47, "w": 3.4, "d": 0.95, "h": 1.45, "face": "in", "who": "Quill", "screens": ["em", "opt", "ir", "contacts"] },
    { "id": "seat_science", "kind": "seat", "a": 270, "Rc": 3.47, "w": 0.7, "d": 0.7, "h": 1.35, "face": "out", "of": "science" },
    { "id": "dais", "kind": "step", "x": 0, "z": -0.55, "r": 1.5, "h": 0.14 },
    { "id": "couch", "kind": "chair", "x": 0, "z": -0.55, "w": 1.0, "d": 1.6, "h": 1.55, "rot": 90 },
    { "id": "pell_pedestal", "kind": "prop", "x": 1.9, "z": -0.6, "r": 0.36, "h": 1.0 },
    { "id": "chart_table", "kind": "table", "a": 232, "Rc": 3.3, "w": 1.5, "d": 1.0, "h": 0.95, "face": "chair", "screens": ["chart"], "new": true },
    { "id": "coffee", "kind": "prop", "a": 154, "Rc": 4.92, "w": 1.3, "d": 0.65, "h": 1.3, "face": "in" },
    { "id": "shaft_L", "kind": "shaft", "a": 0, "w": 1.5, "d": 0.7, "h": 2.75, "door": 1.2 },
    { "id": "shaft_R", "kind": "shaft", "a": 180, "w": 1.5, "d": 0.7, "h": 2.75, "door": 1.2 },
    { "id": "floor_hatch", "kind": "hatch", "x": 0, "z": 1.6, "r": 0.45, "h": 0, "note": "the captain's hatch: a short ladder down to the stateroom pod on A2 (hull spec)" }
  ],
  "zones": [
    { "id": "door_L_approach", "a": 0, "R0": 3.7, "R1": 4.9, "w": 1.2 },
    { "id": "door_R_approach", "a": 180, "R0": 3.7, "R1": 4.9, "w": 1.2 },
    { "id": "floor_hatch_clear", "x": 0, "z": 1.6, "r": 0.8 }
  ],
  "wall": [
    { "id": "eng_panel", "kind": "panel", "a": 20, "w": 2.0, "y0": 0.9, "y1": 2.1, "depth": 0.25, "screens": ["eng", "engdials"] },
    { "id": "annunciator", "kind": "panel", "a": 36.5, "w": 0.75, "y0": 1.35, "y1": 1.95, "depth": 0.15, "screens": ["annun"] },
    { "id": "main_viewer", "kind": "panel", "a": 90, "w": 2.5, "y0": 0.95, "y1": 2.6, "depth": 0.25, "screens": ["overview"] }
  ],
  "fixtures": {
    "services": "vertical bundle of three pipes from the cornice to the kick plate, a hand wheel valve and a junction box",
    "locker": "tall damage-control locker with a latched door",
    "breaker": "breaker cabinet with a conduit up to the cornice and two small dial gauges",
    "doorside": "vertical grab rail, an extinguisher in a quick-release bracket, a 1MC speaker grille high up"
  },
  "targets": [
    { "id": "main_viewer", "must": 1.0 },
    { "id": "eng_panel", "must": 0.9 },
    { "id": "annunciator", "must": 0.9 }
  ]
};
