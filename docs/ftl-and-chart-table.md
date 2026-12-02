# FTL rules and the chart table (2026-12-02; Dave's answers recorded below)

Dave asked two things: can a ship with a noisy FTL drive still enter a sector by stealth, and where does the galaxy map / mission selector live. This note squares both with what is already written. Items marked DECIDE need Dave.

## 1. What is already decided about FTL

From `docs/detection_model.md` (2026-11-15), `docs/glossary.md` and `docs/game_flow.md`:

- **Arrival flash.** Every ship in the arena gets a **bearing and a timestamp, no range, no identity**. It is about as bright as a few seconds of full burn. It is a moment, not a track: no trail, and afterwards the arriver is as quiet as it chooses.
- **The wash.** The arriver is blind for the first seconds, then the crew auto-triage the contacts (the Sector Drop).
- **Hostile drop-ins use the same flash**, so a flash on our scope is our warning too.
- **Departure (the knell)** is loud and system-wide, delayed by light speed. Repeated departure vectors raise relay exposure; flying the common track hides the haven.
- **Spool.** The breach drive must spool before a jump: 3 game minutes to break contact, 11.25 at a dog-leg. While spooling we show at about 90 percent visibility and move at 30 percent speed.
- **Routes are legs with dog-legs, and every dog-leg is an arena.**
- **The leg plot (M10).** Cold approach (longer transit, full quiet window) or cut the corners (15 percent shorter, briefing hints unconfirmed, quiet window 30 percent shorter).
- **Hunts start at the mission briefing table** when arriving at a mission point (`game_flow.md`).

## 2. Stealth entry: the answer already in the rules

Dave's third option is the one on file, with one difference: the flash gives a **bearing**, not just "someone arrived".

So stealth entry works like this, with no new rules:

1. You arrive. Everyone in the arena knows something arrived, when, and on what bearing. Nobody knows the range, the type, or whose it is.
2. You are blind for the wash, then you choose how loud to be.
3. If you run silent from there, the hunters hold one stale bearing line and nothing else. That is stage 2 on the ladder (an anomaly), and it fades.

What the flash costs you is surprise, not concealment. Hunters go from unaware to alert, and they know which way to look first.

**Three levers that make entry a real decision** (all inside existing rules):

| Lever | What it does | Already exists? |
|---|---|---|
| Entry distance | Arrive far out and the bearing line is long and useless; arrive close and it is nearly a fix | `START[entry]`, entry types |
| Cold approach (M10 tight) | Longer transit, but the full quiet window before the first hostile sweep | `darkWindow`, 6 min |
| Arrive behind cover | A flash behind a moon or planet is blocked from anything on the far side | Planets block sight both ways |

**DECIDE 1: bearing or no bearing?** Keep the decided rule (bearing and time), or weaken it to "someone arrived" with no bearing. My recommendation is to keep the bearing. It gives the hunters something to act on, it makes entry distance and cover matter, and it is the same information a real transient gives a passive sensor. With no bearing, arriving close costs nothing.

**DECIDE 2: does the flash say how big?** Proposal: magnitude scales with ship mass, so a battleship's arrival is brighter than a cutter's. That fits the note in `claude/universe-notes.md` that prewar ships hide nothing.

## 3. Where the map lives: a chart table, not a nav sub-screen

**Recommendation: a standalone chart table in the control room, with a repeater page on Abara's console.**

Reasons, from the existing documents:

- `game_flow.md` already says hunts start "at the mission briefing table". The table is a named place in the flow.
- The old control room had a chart table where Abara stood (`claude/ship3d-plan.md`); the inked room dropped it. Six brace-point and animation notes still refer to it.
- Choosing where to go is the captain's decision, made with the crew round a table. Flying there is Abara's job at her console. Those are different acts and deserve different places.
- The nav planner is already full: route, g, burns. A galaxy map on the same glass would bury both.

**Where it goes.** Aft of the command chair, between the chair and the science bank. The captain turns round to it; Abara leaves her seat to stand at it for a briefing. It is a horizontal screen, so it reads differently from every wall screen.

**The repeater.** Abara's NAV PLANNER gets a second page on the wheel: JUMP PLOT. It shows the leg in hand (destination, spool state, the M10 choice) so a jump can be ordered without walking to the table.

## 4. The three scales

| Scale | Shows | Lives on |
|---|---|---|
| **Sector** (one arena, 240 km) | Contacts, our route, burns | Nav planner, main viewer, tactical (built) |
| **System** | The arenas in one star system, bodies, the knell's light delay ("something left the inner system 4 minutes ago") | Chart table, zoomed in |
| **Region** | Systems, the relay network, havens, mission sites | Chart table, zoomed out |

## 5. What the chart table does

1. **Mission board.** Open jobs as pins: patron contracts, salvage leads, rumours from the captains' bar. Each shows type, pay, known risk, and how old the information is. This is the mini-mission tracker from `game_flow.md`, given a face.
2. **Pick a destination.** Select a pin. The table draws the route as legs with dog-legs.
3. **Plot each leg (M10).** Cold approach or cut the corners, per leg, with the cost shown: transit time, quiet window, whether the briefing is confirmed.
4. **Choose the entry.** Distance out and bearing of arrival, and whether a body gives cover. This is where the stealth-entry decision is made.
5. **Departure vector.** Fly the common track first, or breach direct. Shows the relay-exposure cost.
6. **Order the jump.** Sets Jump Prep (forces at least Alert, requires brace, locks changes during spool), then the spool clock runs.

In the home sector, step 6 is the ORDER JUMP that exists today; the table replaces the right-click entry once it is built.

## 6. Decided (Dave, 2026-12-02)
- **Bearing: kept.** The arrival flash gives every ship in the arena a bearing and a time, no range, no identity.
- **Flash size scales with the ship.** A battleship arrives brighter than a cutter.
- **Jumps cost fuel.** The region map is range-limited (`claude/resources-model.md`: about 8 jumps per full load, to be tuned).
- **Missions do not expire** while we travel.
- **The patron's brief is a call at the table**, and the captain can take it in their quarters instead.

## 6a. Previously open (now answered above)

- DECIDE 1 and 2 above.
- **DECIDE 3: fuel.** Does a jump cost anything besides spool time and exposure? `claude/resources-model.md` gives "8 jumps" per full load, which would make the region map a range-limited one.
- **DECIDE 4: time.** Do missions expire while we travel? A salvage clock driven by a distant knell suggests yes.
- **DECIDE 5: who briefs.** Abara plots; does the patron's brief arrive as a call at the table, or is it text on the pin?

## 7. Build order (proposal)

1. The table as a model and a horizontal screen, with a hand-written region of 5 or 6 systems and the home sector.
2. Pick a destination and order the jump from it, using today's single mission hunt behind every pin.
3. Entry distance and bearing, feeding `newHunt` (the flash event and the hunters' bearing line).
4. Legs, dog-legs and the M10 plot.
5. The JUMP PLOT repeater page on the nav console.
