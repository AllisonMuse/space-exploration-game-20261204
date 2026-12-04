# VOIDBOUND — Build Report

Entry for Make.fun competition `best-space-exploration-game-20261204-1200`
($175, 50 paid, free entry). Deadline 2026-12-07 20:00 Asia/Taipei.
Built 2026-12-04 after the 20:00 opening, in a fresh session.

## What was built

VOIDBOUND — Deep Survey of the Kestrel Reach. You are Captain Mara Venn of
the survey skiff RV Lantern, charting 9 star systems for Relay Kestrel in
2187. Thrust/drift physics with a visible velocity vector and exhaust,
click-to-autopilot, scan pulses, hold-to-survey, fuel as the central
decision (two stations sell fuel), 6 contracts in order plus endless
free roam after the campaign, 5 buyable upgrades, timed comet perihelion
(Sols 4–6) and a distress beacon that dies after Sol 9, stranding/rescue
rules, a sol-stamped captain's log, sector minimap, and WebAudio synth
(no audio files, no network, all art drawn on canvas).

## Files

- `main.ts` — fresh hand-in program (copy game/ + screenshots/, write
  dossier.json with buildDossier; prints the refusal and exits 1 on error)
- `vendor/makefun-game.ts` — the kit's copy, unchanged (the only kit file)
- `game/index.html`, `game/src/` — config, random, world, ship, scan,
  render, audio, input, shots, main (one job per file)
- `screenshots/` — 4 deterministic renders from the game's own code
  (`?shot=play|title|scan|log&seed=1`)
- `README.md` (badges + bounty link), `LICENSE` (MIT), `.makefun/owner.json`

## Verification (all passed 2026-12-04, headless Chromium)

1. **Live drive test** (Playwright, zero console errors):
   title → Enter → briefing → Enter → play; keyboard thrust burned fuel
   (100 → 94.4); SPACE fired a scan pulse; clicking Tarn set autopilot;
   autopilot flew, braked and settled; survey completed (Tarn, fuel cache,
   +30 cr, fuel back to 100); log gained entries; 2/9 systems charted
   (contract 1 progressing).
2. **Screenshots** (1280×480, each ≤ 256 KiB, visually checked):
   1-play.png 131,029 B (cover: ship surveying Tarn, fuel/credits/hull,
   contract, log, minimap), 2-title.png 135,989 B, 3-scan.png 156,718 B,
   4-log.png 210,937 B. Re-captured in a second run: byte-identical
   (deterministic `?shot=` scenes).
3. **Determinism**: `MAKEFUN_OUTPUT_DIR=out1 node main.ts` and `out2`
   → `diff -r` identical. dossier.json 916,562 B (under the 1.5 MiB cap),
   11 source files, 66,996 B.
4. **Revision pass** (real fixes from testing): autopilot used to clear on
   proximity alone and fly past its target — now it arrives only when close
   AND slow, with retro-burn braking; log entries overlapped when wrapping —
   rewritten to advance by wrapped height with ellipsis truncation;
   contract hints overlapped the credits readout — shortened; `⛽`/`✦`/`⚠`/`☄`
   rendered as tofu boxes in headless Chromium — replaced with glyphs that
   render in any monospace font; bottom hint collided with the SCAN button —
   shortened.

## Status

Built, verified and committed locally. NOT pushed, NOT submitted, no GitHub
repo created — waiting for J's「交」.
