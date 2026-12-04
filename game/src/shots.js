// VOIDBOUND — deterministic demo scenes for ?shot=. One job: build a fixed,
// seeded scene by stepping the real rules forward, then leave one frame for
// the caller to render. Same seed = same frame.

import { logEntry, banner } from './world.js';
import { updateShip } from './ship.js';
import { fireScan, updateScan } from './scan.js';
import { updateWorld } from './world.js';

const IDLE_INPUT = { up: false, down: false, left: false, right: false };

// Step the real simulation forward in fixed 1/30s ticks.
function step(game, seconds) {
  const dt = 1 / 30;
  const n = Math.round(seconds / dt);
  for (let i = 0; i < n; i++) {
    game.t += dt;
    updateShip(game.ship, game.world, IDLE_INPUT, dt);
    updateScan(game.scan, game.world, game.ship, dt);
    updateWorld(game.world, dt, game.ship);
  }
}

function parkShip(game, x, y) {
  game.ship.x = x;
  game.ship.y = y;
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.ship.autopilot = null;
  game.ship.angle = -Math.PI / 2;
}

function seedLog(game, lines) {
  for (const line of lines) logEntry(game.world, line);
}

// Title: the ship hangs off Relay Kestrel under the title card.
function shotTitle(game) {
  game.screen = 'title';
  parkShip(game, 300, 560);
  game.t = 2;
}

// Play: mid-survey of Tarn, ring half full, fuel spent, log started.
function shotPlay(game) {
  game.screen = 'play';
  const world = game.world;
  const tarn = world.systems[0].planets[0];
  tarn.revealed = true;
  tarn.surveyProgress = 0.55;
  world.systems[0].charted = true;
  world.stats.systemsCharted = 1;
  world.credits = 125;
  world.data = 85;
  game.ship.fuel = 62;
  parkShip(game, tarn.x, tarn.y - 62);
  seedLog(game, [
    'Sol 1 — Charted Relay Kestrel. Home, for now.',
    'Sol 1 — Surveyed Ivo: old beacons. (+25 cr)',
    'Sol 2 — Burned for Tarn. Fuel is the decision.',
  ]);
  step(game, 0.6);
}

// Scan: a pulse racing out from the ship near Halcyon, moons revealed.
function shotScan(game) {
  game.screen = 'play';
  const world = game.world;
  const hal = world.systems[3].planets[0];
  hal.revealed = true;
  for (const m of hal.moons) m.revealed = true;
  world.systems[3].planets[1].revealed = true;
  world.systems[3].charted = true;
  world.stats.systemsCharted = 3;
  world.credits = 210;
  world.data = 145;
  game.ship.fuel = 74;
  parkShip(game, 1180, 720);
  game.ship.angle = Math.PI / 4;
  seedLog(game, [
    'Sol 3 — Charted Voss Drift and Tannhauser Deep.',
    'Sol 3 — Aldous ruin: scanner array. (+60 cr)',
  ]);
  fireScan(game.scan, world, game.ship);
  step(game, 0.55);
  banner(world, 'SCAN SWEEP', 'Three bodies answered the pulse.');
  world.banners[world.banners.length - 1].t = 1.2;
}

// Log: a run with history — contracts done, the Meridian found, log full.
function shotLog(game) {
  game.screen = 'play';
  const world = game.world;
  for (const i of [0, 1, 2]) {
    world.systems[i].charted = true;
  }
  world.stats.systemsCharted = 3;
  world.systems[0].planets.forEach((p) => { p.surveyed = true; p.revealed = true; });
  world.systems[1].planets[0].surveyed = true;
  world.systems[1].planets[0].revealed = true;
  const hal = world.systems[3].planets[0];
  hal.moons.forEach((m) => { m.surveyed = true; m.revealed = true; });
  world.systems[5].planets[0].surveyed = true;
  world.systems[5].planets[0].revealed = true;
  world.contractIndex = 3;
  world.stats.surveys = 7;
  world.credits = 340;
  world.data = 385;
  game.ship.fuel = 88;
  game.ship.hull = 82;
  parkShip(game, 1560, 980);
  seedLog(game, [
    'Sol 1 — Charted Relay Kestrel. Home, for now.',
    'Sol 2 — Surveyed Tarn: fuel cache. (+30 cr)',
    'Sol 3 — Aldous ruin: scanner array. (+60 cr)',
    'Sol 4 — Contract 1 complete: 3 systems charted.',
    'Sol 5 — Surveyed Halcyon A and B. (+60 cr)',
    'Sol 6 — Found the Meridian. She was waiting. (+90 cr)',
    'Sol 6 — Contract 3 complete: the lost colony ship.',
  ]);
  banner(world, 'CONTRACT 3 COMPLETE', 'Find the lost colony ship Meridian');
  world.banners[world.banners.length - 1].t = 1.0;
  step(game, 0.4);
}

export function runShot(game, shot) {
  if (shot === 'title') shotTitle(game);
  else if (shot === 'play') shotPlay(game);
  else if (shot === 'scan') shotScan(game);
  else if (shot === 'log') shotLog(game);
  else shotPlay(game);
}
