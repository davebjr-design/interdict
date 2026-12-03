# Third-party kits

- **Quaternius Modular Sci-Fi Pack** (CC0) via github.com/Malcolmnixon/Quaternius-Modular-Scifi-Pack (Blender files).
  Converted with Blender 5.3 (bpy): `tools/kit_blend2glb.py <blender dir> <out dir>`, then the pieces used in the CIC are packed by
  `tools/kit_pack.py <glb dir> web/ship3d_babylon/glb/kit_qms.glb Piece1,Piece2,...` (each piece centred, back at z 0, front +z; sizes in kit_qms.json).
  The kit has no colours of its own: ship3d_bjs.js recolours by material name (Main, DarkGrey, Accent, DarkAccent, Black, Light, Pipes, Glass).
  Contact sheet: quaternius_scifi_sheet.png.
- **Tread-plate floor texture:** "Metal Floor (Rust Low) Texture" by torchwurm, CC-BY-4.0
  (https://sketchfab.com/3d-models/metal-floor-rust-low-texture-b9257d9b79254372a0d029e745fcdc20). Attribution required.
- **Perforated panel texture:** "Vintage comic style dots texture" by anastock on Magnific (formerly Freepik),
  https://www.magnific.com/free-photo/vintage-comic-style-dots-texture_2256770.htm. Free licence: attribution to the site required;
  no reselling or redistributing the image; in a game sold for money it must not be a main element. Fine as a background wall texture with credit.
- `tools/make_metal_tex.py` cuts these down and generates the worn painted-steel texture; all live in `web/ship3d_babylon/hunt/metal_tex.js`. `?metal=0` turns them off.
- **Ribbed wall texture (plain bay walls; rebuilt from the photo's rib profile so the slats are level and tile):** "Black corrugated ribbed texture background" by kues1 on Magnific, https://www.magnific.com/free-photo/black-corrugated-ribbed-texture-background_427908309.htm (free licence, attribution required).
- **Scuffed metal (station cabinets, as scratches and pits over their own colours):** "Photo wood texture pattern" by Mateus Andre on Magnific, https://www.magnific.com/free-photo/photo-wood-texture-pattern_230962405.htm (free licence, attribution required). (A perforated grille was tried on the stations and dropped.)
