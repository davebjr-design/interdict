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
    /* Rest-pose retargeting (window.RIG_REST, made by tools/make_rigrest.py from the skins' inverse bind matrices).  The rigs share bone NAMES but not bone rest
       orientations (Quill's Head bone is ~100 deg off the others, the arms 10-27 deg), so rotations cannot be copied.  Per frame, down the hierarchy:
         srcWorld = srcParentWorld * srcLocal ;  D = srcWorld * srcRestWorld^-1 ;  dstWorld = D * dstRestWorld ;  dstLocal = dstParentWorld^-1 * dstWorld
       i.e. the destination bone swings by the same WORLD rotation away from ITS rest pose.  Only the Hips keeps a translation track (scaled by the hip-height
       ratio); the clip's other translation and scale tracks belong to the source's bone lengths and are dropped. */
    const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    const qc = a => [-a[0], -a[1], -a[2], a[3]], qa = q => [q.x, q.y, q.z, q.w];
    const HEAD = { Head: 1, head_end: 1, headfront: 1 };
    const retarget = (group, sr, dr) => {
      const rot = {}, hipPos = []; group.targetedAnimations.slice().forEach(ta => { const n = ta.target && ta.target.name, pr = ta.animation.targetProperty;
        if (pr === 'rotationQuaternion' && dr.parent[n] !== undefined) rot[n] = ta; else if (pr === 'position' && n === 'Hips') hipPos.push(ta); else group.removeTargetedAnimation(ta.animation); });
      const ref = rot.Hips || rot[dr.order[0]]; if (!ref) return; const frames = ref.animation.getKeys().map(k => k.frame), src = {};
      for (const b in rot) src[b] = rot[b].animation.getKeys().map(k => qa(k.value));
      const out = {}; dr.order.forEach(b => { out[b] = []; });
      for (let i = 0; i < frames.length; i++) { const sw = {}, dw = {};
        for (const b of dr.order) { const p = sr.parent[b], ks = src[b], sl = ks ? ks[Math.min(i, ks.length - 1)] : sr.ql[b], swb = p ? qm(sw[p], sl) : sl; sw[b] = swb;
          const D = qm(swb, qc(sr.qw[b])); let dwb = qm(D, dr.qw[b]), dl = dr.parent[b] ? qm(qc(dw[dr.parent[b]]), dwb) : dwb;
          if (HEAD[b] && dr.parent[b]) { dl = dr.ql[b]; dwb = qm(dw[dr.parent[b]], dl); }   // head bones differ ~100 deg between rigs: keep the destination's own rest head, carried by the torso
          dw[b] = dwb;
          const prev = out[b][i - 1]; if (prev && prev[0] * dl[0] + prev[1] * dl[1] + prev[2] * dl[2] + prev[3] * dl[3] < 0) dl = dl.map(v => -v); out[b].push(dl); } }
      for (const b in rot) rot[b].animation.setKeys(frames.map((f, i) => ({ frame: f, value: new B.Quaternion(out[b][i][0], out[b][i][1], out[b][i][2], out[b][i][3]) })));
      const sH = sr.tl.Hips.map(v => v * 100), dH = dr.tl.Hips.map(v => v * 100), k = dH[1] / Math.max(.01, sH[1]);   // clip translation is in the rig's own cm units
      hipPos.forEach(ta => ta.animation.setKeys(ta.animation.getKeys().map(f => ({ frame: f.frame, value: new B.Vector3(dH[0] + (f.value.x - sH[0]) * k, dH[1] + (f.value.y - sH[1]) * k, dH[2] + (f.value.z - sH[2]) * k) }))));
    };
    L.retarget = retarget;
    L.actor = async function (parent, d) {
      const bodyC = await container(d.body), clipC = d.clip && (d.clip !== d.body || d.force) ? await container(d.clip) : bodyC;
      const inst = bodyC.instantiateModelsToScene(n => n, false, { doNotInstantiate: true }), root = inst.rootNodes[0];
      const pivot = new B.TransformNode('crewpivot_' + (d.who || d.body), sc); pivot.parent = parent; pivot.position.set(d.x || 0, d.y || 0, d.z || 0); pivot.rotation.y = d.ry || 0; root.parent = pivot;
      const dest = nodesOf(root); const dh = hipsOf(dest); let group = null;
      if (clipC === bodyC && !d.force) { group = inst.animationGroups[0]; }
      else {   // retarget: the clip's own bones -> this body's bones, by name, through both rest poses
        const src = clipC.animationGroups[0], sr = window.RIG_REST && RIG_REST[d.clip], dr = window.RIG_REST && RIG_REST[d.body];
        group = src.clone('rt_' + d.who + '_' + d.clip, t => dest[t.name] || t); if (sr && dr) retarget(group, sr, dr); else console.warn('crewanim: no rest data, raw copy', d.clip, d.body); L.stats.retargeted++; inst.animationGroups.forEach(g => g.dispose());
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
