# Navigation plot v2 and the signature readout (design, 2026-12-02)

Decisions from Dave on 2026-12-02 plus Claude's proposals, before any of it is built. Builds on `nav_planner.md` (what exists) and `unification-audit-2026-12-02.md` s3-4 (how turns fly). Marked **[Dave]** or **[proposal]**.

> **Later (2026-12-02/03), see `nav_planner.md`:** the presets stayed, renamed **Flight profile** with a CUSTOM state; top speed is set per leg beside burn g, in m/s; Emergency tops out at the 150 m/s redline.

## How a route flies
- **[Dave]** Turns are the **single vector burn** (cheaper in propellant than stop-and-turn). The ship coasts to the corner, spins to point along the change of velocity, and makes one burn centred on the corner.
- **[Dave]** There is no separate braking on a leg that ends at an elbow: the deceleration there is whatever the turn needs.
- Turn width comes from **speed into the corner** and **turn-burn g**: roughly speed squared over g. Slower or harder is tighter; gentler drifts wide.

## Inputs
| Where you act | What it sets | Status |
|---|---|---|
| Click the path of a leg | Burn g for that leg | exists |
| The leg | **Coast speed, set per leg** | **[Dave]**; built 2026-12-02 as top speed beside burn g |
| **Drag the elbow's arc** | Turn-burn g: pull the arc in for a tighter, harder turn; let it out for a wider, gentler one. Snaps to half-g steps | **[Dave]: try this first** |
| Click the elbow | Spin g (the rotation) | exists |
| A diamond on a leg that ends in a **stop** | Where the flip happens, and so the braking g: accelerating g x distance before the diamond = braking g x distance after it. Midpoint = equal; three-quarters along = three times the accelerating g. Snaps to half-g steps, stops at 6 g | **[Dave]** concept; stop legs only |
| Diamond on turn legs | Off for now | **[Dave]** |

- **[Dave]** The **style is no longer chosen; it is read off the settings.** A crew member names it from the route's highest g when the order is given: "Quiet turn, aye", "Combat turn, aye". Bands as now: quiet up to 1 g, firm to 2, combat to 3, emergency above.

## Visibility: three places, three honest jobs (revised after Dave, 2026-12-02)
Dave's correction: the path may be coloured by projected visibility rather than by g, **but the engine is only one contributor**, so the path must be clear that it shows *the engine's contribution alone*. Everything else needs somewhere honest to live.

### 1. The path: the drive's contribution only
- Each segment carries one number: **the range at which a standard warship sensor would notice our drive plume during that segment**, from the signal layer of `sensor_chain.js`. Coast and rotate segments are dark (engine off, no contribution); burn segments scale with g.
- Labelled as the drive's contribution, not as total exposure. Wording on the plot: "drive seen to 140 km".
- Better than colouring by g band, because it shows that a long gentle burn stays dark while a short hard one is bright — a real tactical difference the band colours blur.
- **[proposal] The one leak to name:** a burn also fills the sink, which warms the hull **after** the burn ends. The plume is instantaneous and belongs to the path; the lagging hull warming is not the path's to show, so it goes to the corner marker's forecast and to Castellan's spoken line.

### 2. The corner marker: everything, right now, on every screen
**[Dave]** A single visual marker, kept in the **same corner of every screen** (bottom right; this is the corner left free on the situation viewer in `cic-decisions-2026-12-02.md`), integrating the visibility contribution of the core systems.
- **[proposal] Contents:** one headline distance ("seen to 90 km") and a word (dark / faint / seen / loud); then one thin bar per band — thermal, EM, optical — showing what each is contributing now.
- **[proposal] Spikes:** each bar keeps a faint **high-water tick** for the last 60 seconds, so a spike that has already decayed is still visible as "we flared a moment ago". This is the Max Hold trace from `em-spectrum-sim-spec.md`, reused as a one-pixel memory.
- The marker is the honest total: hull heat, sink level, drive, pings, point defence, vents, launches. It is **now**, never a forecast.
- Clicking it jumps to the science station's own-signature page.

### 3. The officer: forecasts, and the consequence of an order
**[Dave]** The marker cannot carry forecasts or explain spikes, so an officer warns the captain **after an order is given** about its visibility implication. Dave: signals or engineering, either.

**[proposal] It is both, split by what each of them actually knows.**
- **Castellan (engineering)** owns what we *emit*: "That burn takes the sink to ninety percent. We will be glowing for a while after it."
- **Quill (science)** owns what it *means to them*, because she holds the contact files and their sensors: "Sierra Two will see that turn."
- Rule of thumb: Castellan speaks when the order changes our own state; Quill speaks when it changes what a known contact can hold on us. On a plan that does both, Castellan first (cause), Quill second (consequence).
- Abara still names the style on acknowledging a route ("Combat turn, aye"), which is a third, cheaper cue.

### 4. The nav plot's draft forecast (while a route is being drawn)
Only on the nav plot, only while a draft is open, and clearly a forecast:
- **Headline:** "Loudest point: drive seen to 140 km", updating live as an elbow or diamond is dragged.
- **Sink forecast:** "Sink 62% to 88%", warning when the route would fill it.
- **[proposal] Per known contact:** "Sierra Two: will see the turn at elbow 2" or "stays below notice". Uses that contact's estimated position and, once identified, its type's sensors.
- **What it cannot know, said plainly:** it counts only contacts we hold; an undetected ship may still see us. The headline distance covers that case, and the wording stays "probably".

## Open
- Whether the draft forecast also appears in the situation viewer's bottom-right marker while a draft is open (it would have to be visibly marked as a forecast, which argues against).
- Whether the corner marker's three bars are worth the space, or whether the headline distance and word are enough.
