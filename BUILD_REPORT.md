# VOIDBOUND v2 — Build Report

Entry for Make.fun competition `best-space-exploration-game-20261204-1200`
($175, 50 paid, free entry). Deadline 2026-12-07 20:00 Asia/Taipei.
Built 2026-12-05 as v2 of the entry that placed 2,869th of 8,971 (score
548997) in blind round 1. Round 2 cutoff is 2026-12-06 08:00 Taipei; a v2
submitted before then counts from round 2.

## What changed from v1

- **Bigger map, longer campaign:** 12 star systems (was 9), 8 contracts
  (was 6). New: Ember Choir (binary stars, third fuel station, alien
  artifact + salvageable hauler), The Maw (a black hole with an accretion
  ring worth 200 credits), Glass Sea (the far edge of the map).
- **The map stays alive:** wandering signals appear, answer, and fade
  (survey one for 45 credits); solar flares warn, then burn any ship caught
  near their star. New discovery kinds: artifact, salvage, blackhole,
  signal.
- **Objectives you can read:** a contracts panel lists all 8 contracts
  with checkmarks, and the next target's distance plus the fuel the burn
  will cost ("NEXT: Eventide — 171 px · ~9 fuel"). A pulsing diamond
  marks the target in the world.
- **More to see:** ocean worlds with drifting cloud swirls, lava worlds
  with glowing cracks, gas giants with slowly moving bands, comet tails,
  a black hole with a swirling accretion ring, speed streaks at high
  velocity, a red damage vignette when the hull is hit, a blinking nav
  light on the ship, a third station, and a new nebula region over the Veil.
- **New systems, same rules:** fuel is still the decision; docking now
  also repairs the hull slowly; a sixth upgrade (radiation shielding)
  halves storm and flare damage.
- **Structure (judge criterion 5):** two new files with one clear job
  each — `events.js` (signals and flares) and `objectives.js` (contract
  targets and fuel estimates) — alongside the v1 files.

## Files

- `main.ts` — fresh hand-in program (copy game/ + screenshots/, write
  dossier.json with buildDossier; prints the refusal and exits 1 on error)
- `vendor/makefun-game.ts` — the kit's copy, unchanged (the only kit file)
- `game/index.html`, `game/src/` — config, random, world, ship, scan,
  events, objectives, render, audio, input, shots, main (one job per file)
- `screenshots/` — 4 deterministic renders from the game's own code
  (`?shot=play|title|scan|log&seed=1`)
- `README.md` (badges + bounty link), `LICENSE` (MIT), `.makefun/owner.json`

## Verification (all passed 2026-12-05, headless Chromium)

1. **Live drive test** (zero console errors): title → briefing → play;
   keyboard thrust burned fuel (100 → 94.5 in 1 s); SPACE fired a scan;
   clicking a planet set autopilot, which flew, braked and settled
   (systems charted 1); a real survey completed (Tarn, fuel cache,
   +30 cr, log entries); docking at Kestrel Relay and pressing F bought
   25 fuel for 50 cr.
2. **Events, through the real rules:** a wandering signal spawned and was
   surveyed (+45 cr, signals stat 1); a solar flare warned, then hit the
   ship caught near its star (hull 100 → 88); the Veil Anomaly stayed
   blocked with no scanner upgrade (target blocked, progress 0).
3. **Full 8-contract chain, through the real rules:** chart 3 → moons →
   Meridian → anomaly (ruin fitted the scanner first) → rescue → Husk
   salvage (derelicts 2/2) → black-hole ring → Glass Sea → campaign
   complete screen, zero console errors.
4. **Screenshots** (visually checked): 1-play.png 178,438 B (cover: ship
   surveying Halcyon B, ring 66%, scan pulse out, contracts panel, log,
   minimap), 2-title.png 157,742 B, 3-scan.jpg 68,149 B (Veil nebula,
   anomaly answering the pulse), 4-log.jpg 67,883 B (the black hole at
   The Maw, 6 contracts done). Each ≤ 256 KiB. Re-captured in a second
   run: byte-identical (deterministic `?shot=` scenes).
5. **Determinism:** `MAKEFUN_OUTPUT_DIR=out1 node main.ts` and `out2`
   → `diff -r` identical. dossier.json 720,704 B, text 88,005 B (under
   the 163,840 cap), 4 images.
6. **Revision pass** (real fixes from testing): a favicon 404 console
   error was removed with a data: favicon link; the title screen's
   contract lines overlapped the controls hint bar and were moved up.

## Status

Built, verified and committed locally. NOT pushed, NOT submitted — waiting
for the parent to push and submit.
