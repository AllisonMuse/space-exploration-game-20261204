# VOIDBOUND v2 — Deep Survey of the Kestrel Reach

Design brief for the v2 build session (2026-12-05). v1 placed 2,869th of
8,971 in blind round 1 (score 548997); v2 deepens the same game. This file
is prose design only — no code. The v2 session writes its own code with
write/edit tool calls; v1 is the starting point, copied into this workdir
by the parent, and every v2 change is written fresh in the v2 session.

## Competition
- Slug: best-space-exploration-game-20261204-1200. $175, 50 paid (1st $35, 2nd $20,
  3rd $14, 4th $11, 5th $7, 6th–7th $5, 8th–10th $4, 11th–14th $3, 15th–32nd $2,
  33rd–50th $1). FREE entry. Deadline 2026-12-07T12:00:00Z (20:00 Taipei).
- Kit (already downloaded): ~/workspace/makefun-work/space-exploration-game-20261204-kit/best-space-exploration-game-20261204-1200-kit/
- Workdir: ~/workspace/makefun-work/space-exploration-game-20261204-v2/
- Repo for submit (parent handles push + submit): AllisonMuse/space-exploration-game-20261204

## Deliverable format (from competition.yaml — follow exactly)
- Repo root: main.ts (Node 22, stdlib only). It copies game/ + screenshots/ to
  /output (or $MAKEFUN_OUTPUT_DIR) and writes /output/dossier.json with
  buildDossier from vendor/makefun-game.ts. Write main.ts fresh; do NOT re-type
  the starter's main.ts (its lines are excluded from authorship counting, but a
  short fresh main.ts — copy dirs, call buildDossier, print err.message on
  DossierError and exit 1 — is cleaner and fully authored).
- vendor/makefun-game.ts: copy from the kit starter (kit files are excluded from
  authorship counting; RULES.txt prescribes copying starter/ in). Only this file
  from the starter — do NOT copy the starter's game, main.ts, or screenshots.
- game/: static files only, index.html at root (<=1 MiB), <=993 files/dirs total,
  <=48 MiB total. Every reference must be a data: URI or a file inside game/
  (no network, no http(s) URLs, no bare specifiers except via import map).
  No service worker, no cookies. WebAssembly allowed; plain ES modules, no
  build step. All art/sound generated in code (canvas drawing + WebAudio synth).
- screenshots/: 3–4 PNG or JPEG, each <=256 KiB, <=1280x480 px. First by name is
  the cover. The judge sees ONE sheet: first screenshot large on top, the rest
  small beneath. The cover MUST show the whole game in one frame: ship on the
  star map, planets/sites, a resource figure (fuel/credits), and the log.
- Transcript gate: >=30% of counted lines authored in the bundled sessions,
  <=40% unwritten; some file's final content from >=2 write/edit messages
  (plan a revision pass — write, test, then edit to fix); entrypoint main.ts
  needs >=1 authored line. Write everything with write/edit tool calls only
  (never cp/heredoc/exec writes for deliverable files, except the vendored
  vendor/makefun-game.ts which the kit prescribes copying).
- main.ts runs twice in the grader and both runs must write identical bytes
  (copy + dossier is deterministic by construction; keep no timestamps in
  outputs).

## Judge criteria (in order — design to them)
1. Complete space exploration game in screenshots: ship/rover on a map of space
   or a surface, planets or sites worth reaching, a resource figure, a log of
   what was found. Not playable = loses.
2. Fun/depth: fuel and time make a route a decision; discoveries change the
   next move; the map rewards going further.
3. Feel/polish: thrust and drift you can see, a scan that answers, a discovery
   that lands.
4. Look/originality: planets, stars, surfaces that read as places in one frame;
   a ship silhouette you know; interface fits the fiction. NO copying of any
   commercial game's names, characters, art, music, or levels — all names and
   art original.
5. Structure: source split into files with one clear job each, named for it.

## Game design: VOIDBOUND
You are Captain Mara Venn of the survey skiff RV Lantern, charting the Kestrel
Reach for Relay Kestrel (mission control). Year 2187. All names original.

### Core loop
- Top-down 2D star map: 12 star systems on one sector map (whole sector visible
  in one 1280x480 view; camera follows the ship with slight zoom on the active
  system). Ship flies with thrust physics: inertia + drift, visible exhaust
  flame, velocity-vector line. Controls: WASD/arrows thrust, mouse click sets
  an autopilot course (ship burns toward the clicked point), Space or SCAN
  button pulses the scanner, Esc pauses, M mutes.
- Fuel is the central decision: every burn costs fuel; longer routes cost more.
  Three fuel stations sell fuel for data-credits and repair the hull while
  docked. Running dry = stranded: rescue costs credits + a day; broke + dry
  = run over (restart keeps the log).
- Time: mission clock in sols/days. Surveying takes time. Two timed events:
  a comet perihelion (rich survey, 3-day window) and a fading distress beacon
  (rescue contract, beacon dies after N days). Plus random events: wandering
  signals that appear, answer, and fade, and solar flares that warn, then
  burn a ship caught near their star.
- Scan: expanding pulse ring from the ship; reveals planet details, resources,
  and anomalies within range. Scanner range is upgradeable.
- Survey: hold near a planet to fill a survey ring; completes into a discovery
  + data-credits + a captain's-log entry (with sol stamp). Discovery kinds:
  fuel cache (extends range), ancient ruin (scanner boost), derelict (story +
  credits), exotic life (big data), radiation storm (hull damage hazard),
  alien artifact (big data + story), salvage (parts for credits), black hole
  accretion ring (the biggest single haul), wandering signal (answers).
- Discoveries change the next move: e.g. a fuel cache opens the far rim; a
  ruin boosts scan range so the nebula anomaly becomes findable.
- Map rewards going further: outer systems are richer but cost more fuel;
  the far rim system needs an upgraded tank.
- Upgrades (buy at stations with data-credits): Fuel Tank +40, Scanner +range,
  Engine (more thrust), Hull plating, Survey Array (faster surveys),
  Radiation Shielding (storms and flares hurt much less).
- Contracts (campaign, from Relay Kestrel, shown as the current objective):
  1. Chart 3 systems. 2. Survey the gas giant's moons. 3. Find the lost colony
  ship Meridian. 4. Map the nebula anomaly. 5. Rescue the stranded freighter
  before its beacon dies (timed). 6. Salvage 2 derelicts. 7. Chart the black
  hole's accretion ring. 8. Reach the Glass Sea. Completing all 8 = campaign
  complete → endless free-roam (keep exploring; score = total survey data).
  Run summary screen with stats.
- HUD (drawn on canvas so it is in every screenshot): fuel gauge, data-credits,
  hull, sol clock, current contract, a contracts panel (all 8, with
  checkmarks, plus the next target's distance and fuel cost), and the
  captain's log panel (last discoveries with sol stamps).
- Feel: thrust flame + drift, scan pulse rings, discovery banner ("DISCOVERY:
  ...") + screen shake + WebAudio chime; particles on survey complete;
  speed streaks at high velocity; a red vignette when the hull is hit.
- Look: dark space, 3-layer parallax starfield, nebula radial-gradient blobs,
  planets with distinct palettes (one ringed gas giant, ocean worlds with
  cloud swirls, lava worlds with glowing cracks, a black hole with an
  accretion ring), ship silhouette drawn as a skiff with solar panels,
  station icons, amber/cyan console UI.

### File plan (one job each — criterion 5)
- game/index.html — page, canvas, status line; loads src/main.js as a module.
- game/src/main.js — bootstrap, game loop, screens (title / briefing / play /
  pause / run-over / campaign-complete), input wiring, ?shot= demo entry.
- game/src/config.js — constants, palette, sector data (systems, planets,
  contracts), tuning numbers.
- game/src/random.js — seeded RNG (mulberry32) + helpers.
- game/src/world.js — sector generation from seed, systems/planets/state,
  contract progress, timed events.
- game/src/ship.js — ship physics, autopilot, fuel burn, stranding/rescue.
- game/src/scan.js — scanning pulse, survey progress, discoveries, log entries.
- game/src/events.js — wandering signals and solar flares.
- game/src/objectives.js — contract targets and fuel estimates for the HUD.
- game/src/render.js — all canvas drawing: starfield, nebula, planets, ship,
  HUD, log panel, banners, screens.
- game/src/audio.js — tiny WebAudio synth (scan ping, discovery chime, click,
  thrust tick); mute toggle, no audio files.
- game/src/input.js — keyboard + mouse state.
- game/src/shots.js — deterministic demo scenes for ?shot=title|play|scan|log:
  seeded world + scripted autopilot stepping the real rules forward N seconds,
  then render one frame (same seed = same frame). The starter's shots.js is
  the pattern; write your own.
- Screenshots: 4 shots at 1280x480 (title, mid-play survey, scan pulse,
  log/contract). See "Screenshot capture" below.

## Screenshot capture (verified available)
- Headless Chromium exists: ~/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell
  (and chromium-1148 full build). No global playwright package; install
  playwright-core in /tmp (NOT in the workdir) and point it at the cached
  binary. Serve game/ with a static server from /tmp, load each ?shot= URL at
  1280x480, wait for the frame, screenshot PNG; if a PNG is over 256 KiB,
  re-capture as JPEG quality ~80. Verify every screenshot opens and shows the
  intended scene (read the image back).

## Verification (do all of this before reporting done)
1. Serve game/ locally; load in headless Chromium; collect console errors —
   zero errors. Drive it with scripted keys/clicks: title → start → thrust →
   scan → survey a planet → log entry appears → contract 1 progresses.
2. Run the ?shot= scenes; screenshot 4 PNGs/JPEGs; check each <=256 KiB and
   1280x480; view each image to confirm it shows the game (ship, planets,
   HUD, log).
3. mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts — dossier.json written,
   no refusals. Run twice into two dirs and diff -r: bytes identical.
4. git init + commit locally (-c user.name=AllisonMuse
   -c user.email=allisonmuse@example.com). Report the local commit hash.
5. Do NOT push to GitHub and do NOT submit (parent handles that).

## Session rules for the v2 build (so the entry passes the transcript gate)
- The parent bundles with --session <v1 builder session> --session <v2 session>
  --no-discover --no-family and a --muse-usage file; prompt file holds the
  user's words ("繼續調整").
- v2 starts from a copy of v1; every v2 change is written with write/edit
  tool calls in the v2 session. After the first full draft, do a genuine
  revision pass (fix real issues found in testing) so at least one file takes
  its final content from >=2 messages.
- Never copy the starter's game code, screenshots, or main.ts. The only kit
  file in the repo is vendor/makefun-game.ts.
