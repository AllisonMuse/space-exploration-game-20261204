// VOIDBOUND v2 — deterministic demo scenes for ?shot=. One job: build a
// fixed, seeded scene by stepping the real rules forward, then leave one
// frame for the caller to render. Same seed = same frame.

import { logEntry, banner } from './world.js';
import { updateShip } from './ship.js';
import { fireScan, updateScan } from './scan.js';
import { updateWorld } from './world.js';
import { updateEvents } from './events.js';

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
    updateEvents(game, dt);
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

// Play (the cover): mid-survey of Halcyon B, ring half full, a scan pulse
// racing out, moons revealed, log started, contracts panel on the left.
function shotPlay(game) {
  game.screen = 'play';
  const world = game.world;
  const hal = world.systems[3].planets[0];
  hal.revealed = true;
  const moonB = hal.moons[1];
  moonB.revealed = true;
  hal.moons[0].revealed = true;
  moonB.surveyProgress = 0.55;
  world.systems[3].planets[1].revealed = true;
  world.systems[0].charted = true;
  world.systems[1].charted = true;
  world.systems[3].charted = true;
  world.stats.systemsCharted = 3;
  world.contractIndex = 1;
  world.credits = 210;
  world.data = 145;
  game.ship.fuel = 74;
  parkShip(game, hal.x + Math.cos(moonB.angle) * moonB.orbit, hal.y + Math.sin(moonB.angle) * moonB.orbit - 62);
  game.ship.angle = -Math.PI / 2;
  seedLog(game, [
    'Sol 1 — Charted Relay Kestrel. Home, for now.',
    'Sol 2 — Surveyed Ivo: old beacons. (+25 cr)',
    'Sol 3 — Contract 1 complete: 3 systems charted.',
    'Sol 3 — Surveyed Halcyon A. (+30 cr)',
  ]);
  fireScan(game.scan, world, game.ship);
  step(game, 0.5);
}

// Scan: a pulse sweeping the Veil nebula, the anomaly answering.
function shotScan(game) {
  game.screen = 'play';
  const world = game.world;
  const veil = world.systems[7];
  veil.planets[0].revealed = true;
  veil.planets[1].revealed = true;
  veil.charted = true;
  for (const i of [0, 1, 2, 3]) world.systems[i].charted = true;
  world.stats.systemsCharted = 5;
  world.contractIndex = 3;
  world.upgrades.scanner = 1;
  world.credits = 310;
  world.data = 265;
  game.ship.fuel = 68;
  parkShip(game, 2060, 780);
  game.ship.angle = Math.PI / 4;
  seedLog(game, [
    'Sol 3 — Charted Voss Drift and Tannhauser Deep.',
    'Sol 3 — Aldous ruin: scanner array. (+60 cr)',
    'Sol 4 — Comet perihelion over Halcyon Reach.',
    'Sol 5 — Found the Meridian. She was waiting. (+90 cr)',
  ]);
  fireScan(game.scan, world, game.ship);
  step(game, 0.55);
  banner(world, 'SCAN SWEEP', 'Three bodies answered the pulse.');
  world.banners[world.banners.length - 1].t = 1.2;
}

// Log: a run with history — contracts done, the Meridian found, the artifact
// claimed, the ship holding off the black hole at The Maw.
function shotLog(game) {
  game.screen = 'play';
  const world = game.world;
  for (const i of [0, 1, 2, 3, 4, 5, 7, 9]) {
    world.systems[i].charted = true;
  }
  world.stats.systemsCharted = 8;
  world.systems[0].planets.forEach((p) => { p.surveyed = true; p.revealed = true; });
  world.systems[1].planets[0].surveyed = true;
  world.systems[1].planets[0].revealed = true;
  const hal = world.systems[3].planets[0];
  hal.moons.forEach((m) => { m.surveyed = true; m.revealed = true; });
  world.systems[5].planets[0].surveyed = true;
  world.systems[5].planets[0].revealed = true;
  world.systems[9].planets[0].surveyed = true;
  world.systems[9].planets[0].revealed = true;
  world.systems[9].planets[1].surveyed = true;
  world.systems[9].planets[1].revealed = true;
  world.systems[7].planets[0].surveyed = true;
  world.systems[7].planets[0].revealed = true;
  world.systems[10].planets[0].revealed = true;
  world.stats.derelicts = 2;
  world.stats.surveys = 11;
  world.contractIndex = 6;
  world.stats.surveys = 11;
  world.credits = 520;
  world.data = 640;
  game.ship.fuel = 88;
  game.ship.hull = 82;
  parkShip(game, 620, 1240);
  seedLog(game, [
    'Sol 1 — Charted Relay Kestrel. Home, for now.',
    'Sol 2 — Surveyed Tarn: fuel cache. (+30 cr)',
    'Sol 3 — Aldous ruin: scanner array. (+60 cr)',
    'Sol 5 — Surveyed Halcyon A and B. (+60 cr)',
    'Sol 6 — Found the Meridian. She was waiting. (+90 cr)',
    'Sol 7 — The artifact hums. (+130 cr)',
    'Sol 8 — Contract 6 complete: 2 derelicts salvaged.',
  ]);
  banner(world, 'CONTRACT 6 COMPLETE', 'Salvage 2 derelicts');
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
