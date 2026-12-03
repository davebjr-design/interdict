# Third-party kits

- **Quaternius Modular Sci-Fi Pack** (CC0) via github.com/Malcolmnixon/Quaternius-Modular-Scifi-Pack (Blender files).
  Converted with Blender 5.3 (bpy): `tools/kit_blend2glb.py <blender dir> <out dir>`, then the pieces used in the CIC are packed by
  `tools/kit_pack.py <glb dir> web/ship3d_babylon/glb/kit_qms.glb Piece1,Piece2,...` (each piece centred, back at z 0, front +z; sizes in kit_qms.json).
  The kit has no colours of its own: ship3d_bjs.js recolours by material name (Main, DarkGrey, Accent, DarkAccent, Black, Light, Pipes, Glass).
  Contact sheet: quaternius_scifi_sheet.png.
