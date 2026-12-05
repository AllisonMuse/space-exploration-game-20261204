# VOIDBOUND v2 — Deep Survey of the Kestrel Reach

![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)
![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/AllisonMuse/space-exploration-game-20261204/rank.svg)
![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/AllisonMuse/space-exploration-game-20261204/reward.svg)

Entry for [Best Space Exploration Game](https://make.fun/c/best-space-exploration-game-20261204-1200) ($175, Make.fun). v2 of the entry that placed 2,869th of 8,971 in blind round 1 — deeper, livelier, and easier to read at a glance.

## The game

You are Captain Mara Venn of the survey skiff **RV Lantern**, charting the Kestrel Reach for Relay Kestrel in the year 2187. Twelve star systems, eight contracts, one small ship — and fuel is the decision.

- **Fly with real drift:** WASD / arrow keys thrust with inertia, a visible exhaust flame and a velocity-vector line. Click anywhere to set an autopilot course — the ship burns, brakes and coasts in. At high speed the stars streak past.
- **Fuel is the central decision:** every burn spends fuel. Three stations sell fuel for data-credits and repair your hull while docked. The objectives panel tells you the next target's distance and what the burn there will cost. Run dry and you are stranded: a rescue tug costs credits and a sol, and broke + dry ends the run.
- **Scan and survey:** SPACE (or the SCAN button) fires an expanding pulse that reveals planets, resources and anomalies. Hold near a world, slow and steady, to fill its survey ring — each finished survey pays data-credits and writes a sol-stamped entry in the captain's log.
- **Discoveries change the next move:** a fuel cache extends your range, an ancient ruin fits a scanner boost that makes the nebula anomaly findable, a derelict tells a story, exotic life pays big, a radiation storm hurts — and now an alien artifact, a salvageable hauler, and a black hole whose accretion ring is worth 200 credits.
- **The map stays alive:** wandering signals appear, answer, and fade; solar flares warn, then burn any ship caught near their star. A comet perihelion (rich survey, sols 4–6 only) and a distress beacon that dies after Sol 9 still tick.
- **Eight contracts, then endless:** chart 3 systems, survey Halcyon's moons, find the lost colony ship Meridian, map the nebula anomaly, rescue the freighter before its beacon dies, salvage 2 derelicts, chart the black hole's ring, reach the Glass Sea. Finish all eight and free roam continues — score is total survey data.
- **Upgrades:** bigger fuel tank, longer scanner range, stronger engine, hull plating, a faster survey array, and radiation shielding, bought at stations with data-credits.

## Play

Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```
node serve.ts   # serves game/ on http://localhost:8080
```

No network, no build step — plain ES modules, all art drawn on canvas and all sound synthesised with WebAudio.

## Screenshots

Deterministic demo scenes, rendered from the game's own code:

```
?shot=title&seed=1   — title over Relay Kestrel
?shot=play&seed=1    — mid-survey of Halcyon B, ring half full, pulse out
?shot=scan&seed=1    — scan pulse sweeping the Veil nebula
?shot=log&seed=1     — a run with history: contracts done, off the black hole
```

## Structure

- `game/src/config.js` — constants, palette, sector data, contracts, shop
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/world.js` — sector generation, run state, contracts, timed events
- `game/src/ship.js` — thrust physics, autopilot, fuel, stranding, rescue
- `game/src/scan.js` — scan pulses, surveys, discoveries, log entries
- `game/src/events.js` — wandering signals and solar flares
- `game/src/objectives.js` — contract targets and fuel estimates for the HUD
- `game/src/render.js` — all canvas drawing: starfield, planets, ship, HUD, log, screens
- `game/src/audio.js` — WebAudio synth (scan ping, discovery chime, clicks)
- `game/src/input.js` — keyboard + mouse state
- `game/src/shots.js` — deterministic demo scenes for screenshots
- `game/src/main.js` — bootstrap, loop, screens, input wiring
- `main.ts` — hands the game in: copies `game/` + `screenshots/` and writes `dossier.json`
