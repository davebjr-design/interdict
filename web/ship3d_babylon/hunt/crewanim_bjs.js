'use strict';
/* Animated Meshy crew for the Babylon ship, with animation RETARGETING.
 * Every Meshy rig has the same 24 bones with identical names (Hips, Spine02, Spine01, Spine, neck, Head, ...), so a clip made once on one character
 * plays on any other: AnimationGroup.clone(name, targetConverter) rebuilds the clip against the destination's bone nodes by name, and the Hips
 * translation keys are scaled by the ratio of the two hip heights so a tall officer does not float or sink.
 * CREWANIM.init({ B, sc, container }) is called by ship3d_bjs.js (container(file) = cached GLB asset container).
 *   CREWANIM.actor(parent, { who, body, clip, x, z, ry, hipY, hipZ, rate }) -> { root, hips, group }
 *      body = GLB whose mesh/skin is used; clip = GLB whose animation is played (may be a different character: that is the retarget).
 * Meshes stay PBR on purpose (Meshy look is exempt from the toon pass). */
(function () {
  const L = window.CREWANIM = { ready: false, actors: [], stats: { retargeted: 0 } };
  L.init = function (o) {
    const B = o.B, sc = o.sc, container = o.container; L.ready = true;
    const nodesOf = root => { const m = {}; [root].concat(root.getChildTransformNodes ? root.getChildTransformNodes(false) : []).forEach(n => { m[n.name] = n; }); return m; };
    const hipsOf = m => m.Hips || m.hips || null;
    const height = (n, floorY) => { n.computeWorldMatrix(true); return n.getAbsolutePosition().y - floorY; };
    // scale every Hips translation track of a (cloned) group by k
    const scaleHips = (ag, k) => { ag.targetedAnimations.forEach(ta => { if (ta.target && ta.target.name === 'Hips' && ta.animation.targetProperty === 'position') { const keys = ta.animation.getKeys().map(f => ({ frame: f.frame, value: f.value.scale(k), inTangent: f.inTangent && f.inTangent.scale ? f.inTangent.scale(k) : f.inTangent, outTangent: f.outTangent && f.outTangent.scale ? f.outTangent.scale(k) : f.outTangent })); ta.animation.setKeys(keys); } }); };
    L.actor = async function (parent, d) {
      const bodyC = await container(d.body), clipC = d.clip && d.clip !== d.body ? await container(d.clip) : bodyC;
      const inst = bodyC.instantiateModelsToScene(n => n, false, { doNotInstantiate: true }), root = inst.rootNodes[0];
      const pivot = new B.TransformNode('crewpivot_' + (d.who || d.body), sc); pivot.parent = parent; pivot.position.set(d.x || 0, d.y || 0, d.z || 0); pivot.rotation.y = d.ry || 0; root.parent = pivot;
      const dest = nodesOf(root); const dh = hipsOf(dest); let group = null;
      if (clipC === bodyC) { group = inst.animationGroups[0]; }
      else {   // retarget: the clip's own bones -> this body's bones, by name
        const src = clipC.animationGroups[0], srcNodes = nodesOf(clipC.rootNodes[0]), sh = hipsOf(srcNodes), k = (dh && sh) ? height(dh, pivot.getAbsolutePosition().y) / Math.max(.01, height(sh, clipC.rootNodes[0].getAbsolutePosition().y)) : 1;
        group = src.clone('rt_' + d.who + '_' + d.clip, t => dest[t.name] || t); scaleHips(group, k); L.stats.retargeted++; inst.animationGroups.forEach(g => g.dispose());
      }
      if (!group) return { root, pivot };
      group.start(true, d.rate || 1); const f0 = group.from, f1 = group.to; group.goToFrame(f0 + (f1 - f0) * Math.random());   // desynchronise the crew
      // snap the pelvis onto the cushion (the clip's root sits behind the seat): measure the Hips at frame 0 and shift the body
      if (d.hipY != null && dh) { const keep = group.isPlaying; group.goToFrame(f0); dh.computeWorldMatrix(true); const w = dh.getAbsolutePosition().clone(), pv = pivot.getAbsolutePosition(), tgt = new B.Vector3(0, d.hipY, d.hipZ || 0);
        const want = B.Vector3.TransformCoordinates(tgt, pivot.getWorldMatrix()), delta = want.subtract(w), inv = pivot.getWorldMatrix().clone().invert(); const ld = B.Vector3.TransformNormal(delta, inv); root.position.addInPlace(ld); group.goToFrame(f0 + (f1 - f0) * Math.random()); }
      const a = { root, pivot, hips: dh, group, who: d.who }; L.actors.push(a); return a;
    };
  };
})();
