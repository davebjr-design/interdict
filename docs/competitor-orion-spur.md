# Starship Command: Orion Spur — overlap and differentiation (2026-12-02)

Dave asked for a read on this game so Interdict can be clearly differentiated. Researched 2026-12-02 from the Steam page, the studio's Patreon and press coverage. Not yet released: "coming soon", a demo planned, no date.

## What it is
By Cambium Studios (with Refraxion Studios), set in military sci-fi author Daniel Gibbs's Terran Diaspora universe. Single player. You are the commanding officer of the Ajax-class destroyer CSV Leonidas in a war in the Orion Spur. Windows and Linux on Steam, SSD required.

Stated features: real-time tactical combat run from the bridge; orders to your crew; the option to **take direct control and pilot the ship yourself**; power allocation across weapons, shields and engines; neutron beams, magnetic cannons and guided missiles; **targeting enemy subsystems** to disable rather than destroy; **walking the ship and talking to officers between missions**; story choices and moral dilemmas including protecting civilians. Engagement ranges, detection mechanics and art style are not stated on the store page.

## The overlap is large; be honest about it
Both games are: single-player, indie, military-flavoured sci-fi; you are the captain, not the pilot-by-default; you give real-time orders to named officers from a bridge; you allocate power between systems; you walk your ship and talk to your crew between missions; the story turns on your choices. Both are even built on a novelist's universe. Anyone who plays one will recognise the other.

So the differentiation cannot be "a captain game". It has to be in the verbs.

## Where Interdict is different
| | Orion Spur | Interdict |
|---|---|---|
| **Direct control** | You can take the conn and fly the ship | **Never.** The captain gives orders; Abara flies. This is a hard rule in `cic-and-hunt-design.md`, not a missing feature |
| **The core loop** | Tactical combat: beams, cannons, subsystem targeting | **Finding out what is out there.** Most of a hunt is the four-stage detection ladder; shooting is the end of it, not the substance |
| **What is on screen** | Capital ships trading fire in view of each other | **Almost nothing, at first.** A contact exists only once our sensors earn it. Some are rocks, decoys or ghosts |
| **Defence** | Shields | **Heat.** No shields. The sink fills while the ship works, and a full sink ends your ability to hide. Heat is the clock on everything |
| **Flight** | Piloting, implied conventional | **Newtonian.** Flip and burn, propellant, g-force on named crew with real tolerances, slow turns that commit you minutes ahead |
| **Weapons** | Beams and cannons with subsystem targeting | **Missiles with flight time.** The firing cone trades area against density; the target can run while they fly |
| **The crew** | A destroyer's military complement | **Six people on a ship built for eighty**, held together by an AI the patron pays you to help suppress. Firefly, not a navy |
| **Scale of engagement** | Close enough to see each other | **Submarine distances.** Minutes of flight time; a contact may never be seen at all |
| **Where it runs** | Steam, Windows and Linux, SSD | **A browser.** Babylon.js, no install |

## What this means for the build
1. **Lean into the ladder.** The detection stages, the science station and the "fails to resolve" outcome are the parts no other captain game is doing. They should be the first thing a trailer shows.
2. **Never add direct control**, even as an option. It is the single clearest line between the two games, and it is also what makes the crew matter.
3. **Keep no shields.** Heat is the signature mechanic and it ties detection, combat and engineering into one resource.
4. **The art style is now a differentiator too.** (Written when the inked look was the plan, `superseded/art-style-brief.md`. Since 2026-12-02 the look is plain code-built geometry with the Quaternius kit and textured metal: simple and undistracting rather than stylised.)
5. **Watch their demo when it lands.** If their bridge-order flow is good, it is worth studying for what the captain's verbs should feel like; if their combat is the whole game, the contrast is already made for us.
