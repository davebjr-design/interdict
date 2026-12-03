'use strict';
/* Painted-toon look for the Babylon ship (ported from the three.js CIC): banded lighting on every lit material plus an inked outline on props.
 * Cheap on purpose: the banding is a few ALU ops injected into the existing PBR / Standard fragment shader through a material plugin (no extra pass, no
 * post-process), and the outline is Babylon's own inverted-hull OutlineRenderer, applied to a capped number of meshes near the camera's room.
 * Loaded BEFORE ship3d_bjs.js so the plugin attaches to every material the ship creates.  ?look=pbr turns it off; window.TOON.set(on) toggles at runtime.
 * Unlit materials (screens, sky, emissive-only) are skipped so the CRT text stays crisp. */
(function () {
  const B = BABYLON, Q = new URLSearchParams(location.search);
  const T = window.TOON = { on: Q.get('look') ? Q.get('look') !== 'pbr' : !window.CIC_INKED,   /* the CIC dropped the inked look (Dave 2026-12-02): banding and outlines are off there unless ?look=toon&ink=1 */ bands: +(Q.get('bands') || (window.CIC_INKED ? 5 : 7)), mix: +(Q.get('mix') || (window.CIC_INKED ? .6 : .7)), ink: Q.get('ink') ? Q.get('ink') !== '0' : !window.CIC_INKED, width: .010, color: new B.Color3(.02, .045, .05), mats: new Set(), outlined: new Set(), maxOutline: 260 };

  class ToonPlugin extends B.MaterialPluginBase {
    constructor(mat) { super(mat, 'Toon', 200, { TOON: false }); this._enable(true); this.on = true; T.mats.add(this); }
    prepareDefines(defines, scene, mesh) {   // lit materials only: a disableLighting screen or an emissive-only panel keeps its exact colours
      const m = this._material; defines.TOON = !!(T.on && this.on && !m.disableLighting && !m.metadata_notoon && !(m.name || '').startsWith('scr'));
    }
    getClassName() { return 'ToonPlugin'; }
    getCustomCode(shaderType) {
      if (shaderType !== 'fragment') return null;
      // posterise the LIT colour's luminance into bands, keep hue: reads as painted cel shading; a touch of lift keeps the shadows teal not black
      const v = this._material.getClassName() === 'PBRMaterial' ? 'finalColor' : 'color', n = T.bands.toFixed(1);
      return { CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: '#ifdef TOON\nfloat tl = dot(' + v + '.rgb, vec3(.299,.587,.114)); float tq = floor(tl * ' + n + ' + .5) / ' + n + '; tq = tq * .88 + .1; ' + v + '.rgb *= (tl > .0005 ? mix(1., tq / tl, ' + T.mix.toFixed(2) + ') : 1.);\n#endif' };
    }
  }
  B.RegisterMaterialPlugin('Toon', m => { if (m.getClassName() === 'PBRMaterial' || m.getClassName() === 'StandardMaterial') return new ToonPlugin(m); return null; });

  T.set = function (on) { T.on = !!on; T.mats.forEach(p => { p._material && p._material.markAsDirty(B.Material.MiscDirtyFlag | B.Material.LightDirtyFlag); }); T.refresh(); };
  /* ink: renderOutline on the meshes the camera can plausibly see (the current room's props and crew), capped; walls, floors, ceilings and glass are skipped */
  const SKIP = /^(wall|floor|ceil|deck|hull|dome|cornice|plinth|hatchlamp|chartscr|sky|planet|star|dust|glass|scr|pscr|net|ribs?|panel|arc|seg|ring|plume|oglow|coreglow|locklamp|pellcore|nav)/i;
  T.eligible = m => m && m.getTotalVertices && m.getTotalVertices() > 8 && m.isVisible !== false && !(m.name && SKIP.test(m.name)) && !m.name.startsWith('scr') && m.material && m.material.alpha >= 1 && !m.material.metadata_notoon;
  T.refresh = function (scene, center, rad) {
    scene = scene || (window.SHIP_BJS && window.SHIP_BJS.sc); if (!scene) return; const c = center || T.center, r2 = (rad || T.rad || 7) * (rad || T.rad || 7); if (center) { T.center = center; T.rad = rad; }
    let n = 0; const want = [];
    for (const m of scene.meshes) { if (!T.on || !T.ink || !c || n >= T.maxOutline || !T.eligible(m)) continue; const p = m.getAbsolutePosition(); const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z; if (dx * dx + dy * dy + dz * dz > r2) continue; want.push(m); n++; }
    const ws = new Set(want); T.outlined.forEach(m => { if (!ws.has(m)) { m.renderOutline = false; T.outlined.delete(m); } });
    want.forEach(m => { if (!m.renderOutline) { m.renderOutline = true; const bs = m.getBoundingInfo().boundingSphere, k = m.skeleton || !(bs.radius > 1e-6) ? 1 : bs.radiusWorld / bs.radius; /* skinned rigs (centimetre bones) keep the plain width */ m.outlineWidth = (m.metadata && m.metadata.outlineW) || T.width * Math.max(.6, Math.min(1.5, bs.radiusWorld * .5 + .4)) / Math.max(1e-4, k);   /* a merged fit-out mesh spans the room, so it carries its own width */ m.outlineColor = T.color; } T.outlined.add(m); });
  };
})();
