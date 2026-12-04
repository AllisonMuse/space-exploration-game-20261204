# VOIDBOUND — Deep Survey of the Kestrel Reach

![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)
![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/AllisonMuse/space-exploration-game-20261204/rank.svg)
![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/AllisonMuse/space-exploration-game-20261204/reward.svg)

Entry for [Best Space Exploration Game](https://make.fun/c/best-space-exploration-game-20261204-1200) ($175, Make.fun).

## The game

You are Captain Mara Venn of the survey skiff **RV Lantern**, charting the Kestrel Reach for Relay Kestrel in the year 2187. Nine star systems, six contracts, one small ship — and fuel is the decision.

- **Fly with real drift:** WASD / arrow keys thrust with inertia, a visible exhaust flame and a velocity-vector line. Click anywhere to set an autopilot course — the ship burns, brakes and coasts in.
- **Fuel is the central decision:** every burn spends fuel. Two stations sell fuel for data-credits. Run dry and you are stranded: a rescue tug costs credits and a sol, and broke + dry ends the run.
- **Scan and survey:** SPACE (or the SCAN button) fires an expanding pulse that reveals planets, resources and anomalies. Hold near a world, slow and steady, to fill its survey ring — each finished survey pays data-credits and writes a sol-stamped entry in the captain's log.
- **Discoveries change the next move:** a fuel cache extends your range, an ancient ruin fits a scanner boost that makes the nebula anomaly findable, a derelict tells a story, exotic life pays big, a radiation storm hurts.
- **Timed events:** a comet perihelion (rich survey, sols 4–6 only) and a distress beacon that dies after Sol 9.
- **Six contracts, then endless:** chart 3 systems, survey Halcyon's moons, find the lost colony ship Meridian, map the nebula anomaly, rescue the freighter before its beacon dies, chart the Far Rim. Finish all six and free roam continues — score is total survey data.
- **Upgrades:** bigger fuel tank, longer scanner range, stronger engine, hull plating and a faster survey array, bought at stations with data-credits.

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
?shot=play&seed=1    — mid-survey of Tarn, ring half full
?shot=scan&seed=1    — scan pulse sweeping Halcyon
?shot=log&seed=1     — a run with history: contracts done, the Meridian found
```

## Structure

- `game/src/config.js` — constants, palette, sector data, contracts, shop
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/world.js` — sector generation, run state, contracts, timed events
- `game/src/ship.js` — thrust physics, autopilot, fuel, stranding, rescue
- `game/src/scan.js` — scan pulses, surveys, discoveries, log entries
- `game/src/render.js` — all canvas drawing: starfield, planets, ship, HUD, log, screens
- `game/src/audio.js` — WebAudio synth (scan ping, discovery chime, clicks)
- `game/src/input.js` — keyboard + mouse state
- `game/src/shots.js` — deterministic demo scenes for screenshots
- `game/src/main.js` — bootstrap, loop, screens, input wiring
- `main.ts` — hands the game in: copies `game/` + `screenshots/` and writes `dossier.json`
