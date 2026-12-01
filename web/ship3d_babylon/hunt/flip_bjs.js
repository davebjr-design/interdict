/* Flip countdown and g-load vignette for the 3D CIC. Before the ship rotates (any flip or turn: lateral g, not just thrust) a panel counts down
 * from five with the planned g and whether a brace is needed, each second beeps, and Abara calls it. While the rotation runs the panel shows the time left.
 * A tunnel-vision vignette closes in with the felt g (less when braced). Uses CIC.E.flipAhead(s, secs), CIC.gFelt(), CIC.tscale(), AUD. */
'use strict';
(function () {
  function boot() { const CIC = window.CIC, HORIZON = 6, CALL = [5, 3, 2, 1];
  const css = document.createElement('style'); css.textContent = `
  #flip3d{position:fixed;left:50%;top:172px;transform:translateX(-50%);min-width:250px;padding:7px 16px 9px;text-align:center;font:600 12px 'Share Tech Mono',ui-monospace,Menlo,monospace;letter-spacing:.12em;color:#f0ab3a;background:rgba(4,16,13,.86);border:2px solid #f0ab3a;border-radius:3px;pointer-events:none;display:none;z-index:30;box-shadow:0 0 18px rgba(240,171,58,.25)}
  #flip3d .t{font-size:11px;opacity:.9}#flip3d .n{font-size:44px;line-height:1;margin:2px 0 3px;letter-spacing:.02em}#flip3d .g{font-size:12px}
  #flip3d .bar{height:5px;margin-top:6px;background:rgba(240,171,58,.18)}#flip3d .bar i{display:block;height:100%;width:0;background:currentColor}
  #flip3d.hard{color:#ff6a4a;border-color:#ff6a4a;box-shadow:0 0 22px rgba(255,106,74,.35)}#flip3d.safe{color:#3fd38a;border-color:#3fd38a;box-shadow:0 0 18px rgba(63,211,138,.25)}
  #flip3d.pulse{animation:fp .5s steps(2) infinite}@keyframes fp{50%{background:rgba(70,16,8,.9)}}
  #gvig{position:fixed;inset:0;pointer-events:none;z-index:20;opacity:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 28%,rgba(0,0,0,.55) 62%,rgba(0,0,0,.94) 100%)}`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'flip3d'; el.innerHTML = '<div class="t"></div><div class="n"></div><div class="g"></div><div class="bar"><i></i></div>'; document.body.appendChild(el);
  const vig = document.createElement('div'); vig.id = 'gvig'; document.body.appendChild(vig);
  const T = el.children[0], N = el.children[1], G = el.children[2], B = el.children[3].firstChild; let said = {}, key = '', prevSec = null, vOp = 0;

  // ---- felt g: smoothed, drives the camera (sag, roll on a flip, rumble) and the vignette; braced crew feel about a third of it ----
  let gS = 0; CIC.gFelt = () => gS; const Bv = () => window.SHIP_BJS && SHIP_BJS.B;
  CIC.on('frame', dt => {
    const S = CIC.S; if (!S) return; const raw = Math.max(S.gNow || 0, S.gSpin || 0, S.gForce && S.t < S.gForce.until ? S.gForce.g : 0); gS += (raw - gS) * (1 - Math.exp(-dt * 3));
    const b = CIC.braceState(), brF = b === 'secure' ? .35 : b === 'bracing' ? .7 : 1, gx = Math.max(0, gS - .6) * brF, cv = document.getElementById('c'); if (!cv) return;
    const roll = Math.max(0, Math.min(6, S.gSpin || 0)) * .012 * (S.omega < 0 ? -1 : 1) * brF;   // the view tilts and slides down with g (done on the canvas: tilting a Babylon orbit camera's up vector corrupts its view matrix)
    cv.style.transform = roll || gx > .05 ? 'translateY(' + (gx * 7).toFixed(1) + 'px) rotate(' + roll.toFixed(4) + 'rad) scale(1.07)' : '';
    const cam = window.SHIP_BJS && SHIP_BJS.sc && SHIP_BJS.sc.activeCamera;
    const rumble = Math.max(0, gS - 2) * .05 * brF; if (cam && rumble > .01 && window.SHIPFX && SHIPFX.shake && (cam._gShk = (cam._gShk || 0) + dt) > .12) { cam._gShk = 0; SHIPFX.shake(rumble); }
  });
  const brace = () => { try { return CIC.braceState(); } catch (e) { return 'free'; } };
  const mode = S => S.flipBrace === 'manual' ? 'manual' : 'auto';
  function say(t) { try { window.AUD && AUD.say('Abara', t, 2); } catch (e) { } }
  CIC.on('frame', dt => {
    const S = CIC.S, ts = (typeof CIC.tscale === 'function' ? CIC.tscale() : CIC.tscale) || 1; if (!S) return;
    // vignette: the felt g above ~1.5 closes the view in; the crew's fatigue (gFat) darkens it a little more
    let fat = 0; if (S.crew) for (const k in S.crew) fat = Math.max(fat, S.crew[k].gFat || 0);
    const g = CIC.gFelt(), br = brace() === 'secure' ? .45 : brace() === 'bracing' ? .75 : 1, want = Math.min(.95, Math.max(0, (g - 1.1) / 2.4) * br + fat * .5);
    vOp += (want - vOp) * (1 - Math.exp(-dt * 2.5)); vig.style.opacity = vOp.toFixed(3);
    const f = CIC.E.flipAhead ? CIC.E.flipAhead(S, HORIZON * ts) : null;
    if (!f || S.over) { el.style.display = 'none'; key = ''; said = {}; prevSec = null; return; }
    const need = f.brace, b = brace(), secure = b === 'secure'; el.style.display = 'block';
    if (!f.active) {
      const sec = f.inSec / ts, k = f.i + ':' + (S.nav && S.nav.id); if (k !== key) { key = k; said = {}; prevSec = null; }
      const n = Math.ceil(sec - 1e-6); N.textContent = n; T.textContent = need ? (secure ? 'FLIP IN · CREW SECURE' : 'FLIP IN · BRACE') : 'FLIP IN'; G.textContent = f.g.toFixed(1) + ' g PEAK · ' + (f.dur / 1).toFixed(0) + ' s' + (need && !secure ? ' · NOT BRACED' : '');
      el.className = need ? (secure ? 'safe' : 'hard pulse') : ''; B.style.width = (100 * (1 - Math.min(1, sec / HORIZON))) + '%';
      if (prevSec !== null && n < prevSec && window.AUD) AUD.play(n <= 1 ? 'count_hi' : 'count'); if (prevSec === null && window.AUD) AUD.play('count'); prevSec = n;
      for (const c of CALL) if (n <= c && !said[c] && (c === 5 || n === c)) { said[c] = 1; if (c === 5) { if (n >= 4) say(need && mode(S) === 'auto' ? 'Brace. Flip in five.' : 'Flipping in five seconds.'); } else say(['', 'One.', 'Two.', 'Three.'][c]); }
    } else {
      const left = f.left / ts; N.textContent = left.toFixed(1); T.textContent = 'FLIPPING'; G.textContent = f.g.toFixed(1) + ' g PEAK · ' + (need && !secure ? 'NOT BRACED' : need ? 'CREW SECURE' : 'LIGHT LOAD'); el.className = need && !secure ? 'hard pulse' : (need ? 'safe' : '');
      B.style.width = (100 * (1 - Math.min(1, f.left / f.dur))) + '%'; if (!said.go) { said.go = 1; say('Flipping.'); if (window.AUD) AUD.play('count_hi'); }
    }
  });
  }
  const iv = setInterval(() => { if (window.CIC && CIC.on) { clearInterval(iv); boot(); } }, 200);
})();
