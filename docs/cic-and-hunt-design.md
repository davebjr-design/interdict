# The CIC and the hunt: layout, information handoff and the three sub-games (design, 2026-12-02)

Dave's direction of 2026-12-01 and 2026-12-02, thought through. This is the master frame for the overhaul; nothing here is built. It supersedes the station grouping in `station_screens.md` s8 and the open questions in `science-station.md`. Detail lives in: `triage-and-classify-flow.md` (stages), `em-spectrum-sim-spec.md`, `thermal-ir-sim-spec.md`, `optical-sensor-suite-spec.md` (instruments), `firing_solution_and_g_load.md` (solution theory), `nav_planner.md` and `maneuver_model.md` (flight).

Marked **[Dave]** = decided by Dave. **[proposal]** = Claude's suggestion, to confirm.

> **Answered later (2026-12-02, `cic-decisions-2026-12-02.md`):** Dace is tactical, Abara navigation and helm (question 2); tactical and navigation sides do not matter, navigation on the right as a nod to TNG (question 1); engineering is a station in the engineering section with a report panel on a CIC side wall (question 3); the situation viewer is the round scope (question 4). The engine moved to these posts on 2026-12-03.

## 1. What makes the hunt fun (the one idea everything hangs on)

**See without being seen, on a clock.** Every useful act buys information or position and is paid for in signature. Heat is the clock: the sink fills while the ship works, and a full sink can no longer hide it.

Both sides play the same game with the same rules. They run the same four-stage ladder on us that we run on them. So the hunt is a race between two ladders: who gets the other to stage 4 with a good track first, and who notices that it is happening.

The arc of one hunt:
1. **Arrive.** Blind for a moment, then a passive sweep. Almost nothing on the board.
2. **Notice.** Anomalies cross the threshold and appear. Some were always there; some appear because they did something.
3. **Stalk.** Quietly turn an anomaly into an identified contact with a usable track. Slow if we stay cold, fast if we spend signature (ping, burn for a baseline, probe).
4. **Commit.** Place the shot. Launching is loud; from here both ladders run fast.
5. **Survive.** Evade, vent, go cold again, and re-acquire. The crew's g tolerance and the heat sink set what is possible.

Three sub-games carry this, and they overlap on purpose (section 5).

## 2. The room

Round control room, command chair in the centre facing forward. **[Dave]** unless marked.

| Where | Station | Officer [proposal] | Main viewer | Side screens |
|---|---|---|---|---|
| Front, centre | **Main situation viewer**: a larger screen or a 3D globe projection | (the captain's) | The whole picture | none; it is the room's centrepiece |
| Front, left of it [side is Claude's pick] | **Tactical** | Abara (later: Dace) | Solution plot: stage 4 targets only, the adjustable firing cone | **Readiness** (magazine, tubes, point defence) and **Targeting** (stage 4 target list, solution quality, hit-probability range) |
| Front, right of it [side is Claude's pick] | **Navigation** | to decide (section 8, Q2; later: Abara) | Nav plot: flight path, elbows, burn g and flip g, all relevant objects | **Sensor summary** (every contact the sensors hold, with stage) and **Route cost** (time, propellant, peak g, crew fatigue, heat and signature of the plan) [second screen is a proposal] |
| Back, behind the chair, between the two ladders | **Science / sensors**: the big console bank | Quill | Track board (the contact files, what she is working now) | Three sections: **EM**, **Optical**, **Thermal** instrument suites |
| One beam [proposal: starboard] | **Engineering / systems** | Castellan and Dace (later: Castellan, in engineering) | Heat and power: sink, rates, radiators, vents, reactor, drive | **Damage control** (schematic, repairs) |

- The captain looks forward at situation, tactical and navigation. The science bank is behind: present, alive, and not in the way. Engineering is a glance to the side.
- Comms has no console **[proposal]**: hail and challenge are orders given from the situation viewer, answered by Pell.
- Rendering budget **[proposal]**: the science bank is four canvases, not eleven: one composed multi-pane screen per suite plus the track board. Instruments animate at full rate only while the player is looking at them.
- Situation viewer **[proposal]**: build it first as the existing round scope, enlarged. The engine is 2D, so a globe adds look but not information; it can be a later treatment of the same data.

## 3. Detection stages and the contact file

**[Dave]** The ladder, per signal:
1. **Unseen.** Passive sweep; not on any display.
2. **Anomaly.** A signature crossed the threshold. Something is there.
3. **Triage.** Being sorted on standard minimal-emission sensing. Readings either let it fall back (no heat, nothing else), hold it for investigation (faint heat, slight reflection, faint EM), or expedite it (strong heat or EM).
4. **Identified.** Classification has routed the signal through the analytical readings to a specific type.

No ship is ever ruled out; it can only fail to resolve. Triage runs after every entry, every jump and for each new signal. A course change is a burn and can lift a ship from 1 to 2. A hidden ship that pings arrives high in stage 3 with a bearing.

**[proposal] One file per contact, held by the science station.** It is the only thing the other stations ever read. Nobody reads the true state.

| Field | Meaning |
|---|---|
| Stage | 2, 3 or 4, with progress inside the stage |
| Identity | Type and confidence (stage 4), or the leading guesses (stage 3) |
| Bearing | Angle and its error |
| Range | A band, tightening over time; may be unknown |
| Velocity | Course and speed with error; may be unknown |
| Age | Time since the last good reading |
| Events | Burned, turned, pinged, launched, vented, went quiet |

**Track quality** is the combined tightness of bearing, range and velocity. It is separate from the stage: a contact can be identified and still poorly tracked.

**[proposal] What each suite contributes**, so that all three matter for a firing solution and not only for the label:

| Suite | Existence and class | Kinematics |
|---|---|---|
| **Thermal** | First detection of anything warm; true temperature and size (decoy vs ship); burn and vent events | Coarse bearing. Once the type is known its size is known, so brightness gives **range** |
| **Optical** | Natural vs artificial (light curve, glints); silhouette at close range | Fine **bearing** and angular rate (cross-range speed); the residual plot shows a **manoeuvre** the moment it starts |
| **EM** | Emitter type and intent: drive plume, search radar, fire-control lock, burst comms | Doppler gives **closing speed**; only when the target emits. Our own ping gives exact range and is loud |

So: optical angle rate plus a range gives cross-range speed; EM Doppler gives closing speed; together they are the velocity. Identification feeds range. A silent, cold, unlit target gives almost nothing, which is the stealth game.

**[proposal] Speed from 3 to 4.** Evidence per second = what the target is leaking in each band x our sensor rating in that band x Quill's skill, divided by the target's stealth rating. Leaks grow with what the target does: a filling sink (thermal), engine and sensor use (EM), movement against a bright background or in sunlight (optical). A weak sensor ship still arrives; against a very stealthy target it takes a long time. Quill works **one contact's deep analysis at a time**; triage runs on all of them in the background at a slow rate.

**[proposal] Reactor channel.** The existing fourth category (reactor / neutrino) folds away: reactor power shows up as radiator temperature (thermal) and electrical noise (EM). Three suites, three bands.

## 4. Information handoff rules

1. **One source.** The science station owns the contact file. Situation, navigation and tactical draw only from it.
2. **Thresholds by display.**

| Display | Shows | Why |
|---|---|---|
| Main situation viewer | Stage 2 and up, each drawn by its stage | The captain sees everything that is known to exist |
| Navigation plot | Stage 3 and up, plus terrain [Claude's reading of "a certain level"] | You route around things that have at least a bearing and a range band |
| Navigation sensor summary | Every contact, stage 2 and up, as a list | **[Dave]** a summary from the sensors about all the contacts |
| Tactical | Stage 4 only | **[Dave]** only an identified object can be pulled up for a solution |

3. **Uncertainty travels with the contact.** A display never draws a clean dot it has not earned. Stage 2 is a bearing wedge; stage 3 a region; stage 4 a marker with an error ellipse and a velocity arrow. The same shapes on every display.
4. **Spoken first, then shown.** Every promotion, demotion and event is reported once by the officer, then appears. (Existing rule, `stations_and_command_ui.md` s5.1.)
5. **Tracks age.** With no new readings the error grows and the marker fades. An identified contact that goes quiet keeps its identity and becomes a last-known position with a spreading region. Tactical may still shoot at it; the cone has to be wide.
6. **One selected contact** shared by every display and by the science bank.
7. **Requests flow back.** Tactical can ask sensors for a better track on a target ("I need range on Sierra Two"); navigation can ask whether a planned leg is exposed. These arrive as crew calls the captain can approve, because they usually cost signature.
8. **Our own state is a contact file too.** Engineering publishes our signature in the same three bands. From it the crew estimate **what stage the enemy holds us at**. That estimate is on the situation viewer at all times. It is a guess, and it is sometimes wrong.
9. **The captain never needs an instrument.** Everything decision-relevant reaches the three forward displays. The captain steers the science station with orders (section 6), not by operating it.
10. **Classify report.** **[Dave]** Ordering a classify gets a spoken report, in the standing call format, of the current state of each sensor reading. [proposal] One line per band: thermal, optical, EM, then the estimate and what would speed it up.

## 5. The three sub-games

### 5.1 The detection game (science station; captain's lever: attention and noise)
- **Goal:** move the right contacts up the ladder and tighten their tracks before the enemy does the same to us.
- **Runs itself:** sweep, triage, reports.
- **Captain decides:** which contact gets the deep analysis; whether to spend signature to go faster: **ping** (exact range, announces us), **burn a baseline leg** (ranges a bearing-only track, shows on their thermal and optical), **launch a probe** (a second vantage point); when to stop and go cold.
- **Tension:** patience against the sink filling and against their ladder.

### 5.2 The tactical game (tactical station; captain's lever: the shot)
- **Goal:** put the salvo where the target will be.
- **The plot:** the identified contact with its bearing, speed and error; its projected path; the missile's flight; the point where the two meet.
- **Player handles** **[Dave]**: the **cone size** and the **delay before active homing**.
  - Cone wide: covers a poor track or a target that may dodge, but spreads the missiles thin, so hit probability per patch of space falls.
  - Cone narrow: dense, deadly if the track is good, a clean miss if it is not.
  - Homing early: the seekers search for themselves, but the target is warned sooner, has longer to run (its reachable area grows with the square of the time), and its point defence has longer to work.
  - Homing late: little warning, but the missiles fly longer on our estimate, so a stale or loose track costs more.
- **Read-out:** a hit-probability range, shown only once the solution is resolved. The crew's g limits bound how far any target can run, which is what makes the number real (`firing_solution_and_g_load.md` s5).
- **Cost:** the launch is a spike in EM and thermal. Their ladder on us jumps.
- **The other half:** they do this to us. Dodging is the navigation plot under time pressure: the g we can pull is set by the crew and by what the sink can take.

### 5.3 The systems and heat game (engineering station; captain's lever: the budget)
- **Goal:** keep the ship able to hide, and able to act when it must.
- **The gauge:** the heat sink. Everything fills it: drive burns by g, sensors (cooling the detectors makes them sharper and costs heat) [proposal], point defence, weapons, damage.
- **Captain decides:** when to vent (loud, and it empties the sink), how to split power between drive, sensors and defence, when to redline, what to repair first.
- **Tension:** a full sink ends the stealth game for us whether we like it or not.

### 5.4 Where they overlap (the point of the design)

| Action | Detection | Tactical | Systems / heat |
|---|---|---|---|
| Burn or turn | Shows us on their thermal and optical; gives us a baseline for range | Moves us out of their solution; changes our shot geometry | Heat by g; crew fatigue above 2 g |
| Stay cold and drift | Slowest for us, safest from them | Their track on us stays good if they have one: a drifting ship is easy to predict | Sink recovers slowly |
| Ping | Exact range now | Good solution fast | Small heat; large EM spike |
| Sharpen sensors (cooling, power) | Faster ladder | Tighter tracks | Heat and power |
| Launch | Spike: we jump on their ladder | The shot | Heat; magazine |
| Vent | Thermal flare | Clears the way for hard manoeuvres afterwards | Empties the sink |
| Take damage | Sensors degrade | Tubes, point defence degrade | Heat capacity and power fall |

## 6. The captain's orders (the whole command game)

**[proposal]** Small enough to hold in the head; each is a spoken order with a spoken answer.
- **Sensors:** Classify (this contact), Ping, Go quiet, Launch probe.
- **Navigation:** Engage route, Baseline leg on (contact), Evade, All stop.
- **Tactical:** Solution on (contact), Fire, Point defence (off / armed / active).
- **Engineering:** Vent, Redline, Power to (drive / sensors / defence), Repair priority.
- **Ship:** Brace, Readiness, Hail, Challenge.

"Rule out" and "mark hostile" are removed as orders: a contact's status comes from the ladder and from what it does.

## 7. What is reused and what changes

| Existing | Becomes |
|---|---|
| Flight model, per-leg burn g, per-elbow flip g, route preview (`E.previewRoute`, nav planner screen) | Navigation main viewer and route-cost screen, nearly as is |
| Round overview scope | Main situation viewer, enlarged, drawn by stage |
| Fire control screen, solution theory, run-silent distance | Tactical main viewer with the cone and homing-delay handles |
| Visibility categories and thresholds (`visibility_tiers.md`), launch spikes | The 1-to-2 threshold and the signal model, three bands instead of four |
| `classify()` posterior, analyst reads | The 3-to-4 evidence model behind the instruments |
| Contact picture, waterfall, target ID consoles | Folded into the science bank and the navigation sensor summary |
| Heat sink, vents, redline, thermal and damage screens | Engineering station |
| Crew calls, answerbacks, crew reports, brace and g model | Unchanged; they are the voice of the handoff rules |
| Four identical aft consoles and the crew seated at them | Replaced by the new room |

## 8. Questions for Dave
1. **Sides:** tactical left and navigation right of the situation viewer, or the reverse?
2. **Who flies?** Abara has been helm and weapons both. With two stations someone else takes navigation. Fenwick, Ames, or Pell at the helm?
3. **Engineering:** on a side wall of the control room as proposed, or elsewhere with a repeater screen in the room?
4. **Situation viewer:** enlarged round scope first, globe treatment later?
5. **Stage and track kept separate** (section 3): identified does not guarantee a good track. Agreed?
6. **Reactor channel folded** into thermal and EM?
7. **Navigation plot threshold:** stage 3 and up?
8. **Hands-on instruments:** ever, or spectator only?

## 9. Build order [proposal]
1. **Engine: the contact file and signal model.** Three bands per ship both ways, the ladder, track quality, ageing, the enemy's ladder on us. Tests first. Everything else reads this.
2. **Handoff on the existing screens.** Stage drawing on the scope, the nav sensor summary, tactical gated to stage 4, spoken promotions and the classify report. The game is playable as a command game at this point.
3. **Tactical cone.** Cone size and homing delay on the solution plot, with the resolved hit-probability range.
4. **The room.** Front viewer with tactical and navigation beside it, science bank aft between the ladders, engineering on the beam, crew reseated.
5. **Instruments.** Thermal, then optical, then EM, each driven by the same signal model and by Quill's progress.
6. **Engineering game pass.** Power split and sensor cooling tied into detection.
