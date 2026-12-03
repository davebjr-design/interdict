# Unification audit: sensors chain and flight model (2026-12-02)

Dave asked for two checks before the overhaul: (1) that the sensor mechanics flow in one line from the science, through the simulated objects, the sensor suite and the control screens, to the decisions; (2) that the physics model and the navigation inputs are one thing, and how turns are and should be modelled. Code read: `web/ship3d_babylon/hunt/hunt_rt_engine.js` and `flight_model.js`. Nothing was changed.

## Decisions added today (Dave)
- **Identification confidence flows from the actual science and sensor simulations** in the three specs (`em-spectrum-sim-spec.md`, `thermal-ir-sim-spec.md`, `optical-sensor-suite-spec.md`). The existing identification code may be overwritten completely.
- **Dace is the tactical officer.** (Abara: navigation and helm. Quill: science. Castellan: engineering including thermal, on the intercom. Fenwick: damage control, loading, relief.)
- **The firing cone trades area for density.** A larger cone covers more space with lower average damage inside it; a tighter cone gives higher average damage inside it. In both cases the **actual damage comes from proximity to a missile when it detonates**. The cone sets where the missiles are; it is not itself a damage zone.

## 1. Sensors chain: as it is now

| Layer | Today | Unified? |
|---|---|---|
| Science | Not used. Signatures are abstract numbers from 0 to 1.5 | No |
| Simulated objects | A contact has a hidden **kind** (real, lure, ghost, friend) and a ship class. It has no temperature, area, reflectivity or emitters | No |
| Signal reaching us | **Two separate models.** Visibility (`sigCat`, `visBreakdown`): four categories (thermal, em, reactor, optical), decides whether a contact is shown. Classification (`signal`, `infoMult`): three channels (thermal, reactor, occlusion) with different constants | No: two formulas for the same heat |
| Identification | `classify` compares noisy readings with a table of expected values **per kind** (`KMEAN`). The reading itself is generated from the hidden kind. So identification is noise around a label, not an inference from physics | No |
| Position and motion | The displayed position is the true position plus jitter sized by an uncertainty radius. Bearing, range and velocity are not estimated from measurements; the solution uses the true velocity internally | No |
| Screens | Scope, contact picture, waterfall, target ID each read engine values directly | Partly |
| Decisions | Lock, ping, fire work off those values | Partly |
| Their view of us | `ourSigCat` and `theirVis` use the same four categories against their sensors, fed by our exposure, vents and launch spikes | Mostly; good base |

Verdict: the pieces work as a game, but they are not one chain. The label drives the readings, two sensor models overlap, and kinematics bypass the sensors.

## 2. Sensors chain: the unified design

One line, five layers, one set of numbers. Each layer reads only the one before it.

1. **Object (truth).** Every body in the arena has the same physical record, whether it is a warship, a decoy, a rock or debris:
   - motion: position, velocity, acceleration (from the flight model);
   - thermal: hull temperature, radiator temperature, plume temperature when burning, emissivity, projected area;
   - optical: size, albedo, specular factor, spin rate;
   - EM: a list of emitters, each with frequency, power, bandwidth, modulation and timing (drive plume, search radar, fire-control radar, burst comms).
   There is no "kind" for the sensors to read. A lure is a small object with a hot emitter and a false plume; a ghost is a natural source; a stealth ship is a large object at 185 K with low emissivity.
2. **Signal at our ship (physics from the specs).**
   - Thermal: irradiance = area x band radiance at temperature / distance squared, in MWIR and LWIR.
   - Optical: reflected flux from area, albedo and sun angle / distance squared; angular position and rate.
   - EM: received power by free-space loss; Doppler shift from closing speed.
   Each is compared with that sensor's noise floor to give a signal-to-noise ratio per band.
3. **Measurement (the instruments).** From signal-to-noise: detection (stage 1 to 2 when a band crosses its threshold), bearing error, and features with error bars: true temperature and size (dual-band), light-curve period and glints, residual acceleration, plume lines, emitter type, pulse rate, Doppler. The instrument screens draw exactly these.
4. **Inference (the officer).** Features to a probability over types = **identification confidence**. Bearing, range and velocity estimates and their age = **track confidence**. Rate depends on the officer's skill and on which contact has the deep analysis.
5. **Contact file, then screens, then orders.** Stage, identity and confidence, bearing, range, velocity, track confidence, events. Situation, navigation and tactical read only this.

The same chain runs the other way: our own object record is published by engineering (sink level sets hull and radiator temperature; a burn adds a plume and an EM emitter; a ping is an emitter), and each enemy runs layers 2 to 5 on it with its own sensors.

Practical notes:
- **Game scale.** The specs use real distances (tens of thousands of km) and the arena is hundreds of km. Each band needs one scale constant so thresholds land in playable ranges; the physics shape (inverse square, Planck, Doppler) stays real.
- **Cost.** Layers 1 to 5 are cheap arithmetic per contact per tick. Only the instrument pictures are heavy, and those draw only when looked at.
- **What survives from today:** the thresholds with hysteresis, launch spikes, vent flare, planet blocking, range falloff shape, the their-view-of-us structure, the spoken reports.
- **What is replaced:** `signal`, `infoMult`, `KMEAN`, `classify`, the reactor and occlusion channels, position jitter as a stand-in for a track.

## 3. Flight and navigation: as it is now

Unified: yes. One Newtonian model (`flight_model.js`) flies our ship and every enemy. State is position, velocity, heading and spin. Thrust acts along the heading. Rotation is a separate bang-bang spin with its own limit. A plan is a list of segments: **burn, coast, rotate, turnburn, brake**. Position at any time is closed form.

Inputs: each route point carries the **burn g** of the leg that ends there and the **flip g** of the rotation at that elbow, in half-g detents. The crew's g load, fatigue, brace calls and propellant are computed from the same segments.

How a leg flies now: burn up to a cruise speed, **coast**, then act at the waypoint. It is not continuous thrust.

How a turn flies now, by waypoint type:
- **Turn (default):** Dave's second option. The ship coasts toward the corner, rotates while coasting to point along the **required change of velocity** (new velocity minus old), then makes **one burn centred on the corner** that removes the old direction and adds the new at the same time. It never stops. The path rounds the corner in an arc.
- **Stop:** Dave's first option, first half. Coast, flip to retrograde, brake to rest on the point. The next leg then starts from rest: rotate, burn.

Measured: at a 90 degree corner the arc misses the waypoint by 0.37 km at 0.25 g, 0.12 km at 1 g, 0.03 km at 3 g, 0.02 km at 6 g. Low g gives the wider arc.

## 4. Flight: how it should be modelled

Real spacecraft do what the default turn does. A change of course is a change of velocity, and the cheapest way to make it is one burn along the difference between the old and the new velocity.

| | One vector burn (turn) | Stop, repoint, go |
|---|---|---|
| Velocity change needed, same speed in and out | 2 x speed x sin(half the turn angle) | 2 x speed, always |
| 90 degree turn | 1.41 x speed | 2 x speed (about 40 percent more propellant and heat) |
| 180 degree reversal | 2 x speed | 2 x speed (identical) |
| Time | Shorter | Longer: two burns and two rotations |
| Path | Arcs past the corner; wider at low g | Passes exactly through the point |
| Signature | One burn | Two burns with a quiet gap |
| Use | Normal manoeuvring | Arriving somewhere: rendezvous, docking, holding position |

So: keep both, as now. The vector turn is the default; "stop here" is a deliberate choice.

Gaps found:
1. **Turn-burn g is not its own input.** The burn at an elbow uses the g of the incoming leg. Dave's brief wants g on the straights and at the elbows. Proposal: an elbow carries two settings, **spin g** (the rotation, exists) and **turn-burn g** (new; defaults to the leg's g).
2. **Legs are burn, coast, burn.** Continuous accelerate, flip, decelerate happens only if the cruise speed is set high enough that the coast vanishes. The cruise cap is a game rule (arena size, propellant, and coasting is the quiet state the stealth game needs). Proposal: keep it, and make the plot label each leg plainly: burn, coast, brake.
3. **Rotation happens only while coasting.** Real ships can also steer during a burn with gimbals; the planner ignores that, so plans are slightly conservative. Fine to leave.
4. **Burns must feed the object record** (section 2, layer 1). Thrust per tick is already known for both sides (`enemyThrust`, `s.thrust`). In the unified chain each burn segment sets the plume temperature and the plume emitter, so a course change appears as an MWIR step, a drive hump in EM and a residual on the optical plot, on their instruments and on ours. Today a target's manoeuvre is a penalty applied to our solution progress, not something the sensors see.

## 5. The cone, stated for the build
- A salvo is N missiles spread across the cone's cross-section at the target's range.
- Each missile detonates by proximity; damage falls off with miss distance from that missile.
- Cone wider: missiles further apart, lower average damage anywhere inside, more of the target's possible positions covered.
- Cone tighter: missiles closer together, higher average damage inside, less area covered.
- Hit probability and expected damage therefore come from: where the target can be (track confidence, plus how far it can run after the missiles go active) against where the missiles are (cone, count, homing delay).
- To check in the engine before building: whether damage today is computed per missile by miss distance or from a single hit roll.
