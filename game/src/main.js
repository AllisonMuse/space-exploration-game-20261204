// VOIDBOUND v2 — bootstrap and game loop. One job: own the screens (title /
// briefing / play / pause / run-over / campaign-complete), wire input to
// the ship, run the update/render tick, and expose the ?shot= demo entry.

import { VIEW_W, VIEW_H, UPGRADES, CONTRACTS, ECONOMY, TIME } from './config.js';
import { buildWorld, updateWorld, currentContract, fuelMax, logEntry, banner } from './world.js';
import { createShip, updateShip, rescue } from './ship.js';
import { createScan, fireScan, updateScan } from './scan.js';
import { createEvents, updateEvents } from './events.js';
import { createAudio, playScan, playDiscovery, playClick, playThrust, playAlarm, toggleMute } from './audio.js';
import { createInput, attachInput, consume } from './input.js';
import { render } from './render.js';
import { runShot } from './shots.js';
import { mulberry32 } from './random.js';

export function createGame(seed) {
  const world = buildWorld(seed);
  const ship = createShip(world);
  const scan = createScan();
  const events = createEvents();
  const audio = createAudio();
  const input = createInput();
  const game = {
    world, ship, scan, events, audio, input,
    screen: 'title',
    t: 0,
    camera: { x: 0, y: 0 },
    nearStation: null,
    shopRects: [],
    upgradesList: UPGRADES,
    contractsList: CONTRACTS,
    lastDiscoveryCount: 0,
    sawComplete: false,
    mutedNote: false,
  };
  logEntry(world, 'Sol 1 — Launched from Relay Kestrel. The Reach is open.');
  return game;
}

function nearestStation(game) {
  for (const sys of game.world.systems) {
    if (!sys.station) continue;
    const d = Math.hypot(game.ship.x - sys.station.x, game.ship.y - sys.station.y);
    if (d < 130) return sys;
  }
  return null;
}

function buyFuel(game) {
  const { world, ship } = game;
  const max = fuelMax(world);
  if (ship.fuel >= max - 1) return;
  const want = Math.min(ECONOMY.refuelChunk, max - ship.fuel);
  const cost = want * ECONOMY.fuelPrice;
  if (world.credits < cost) {
    banner(world, 'NOT ENOUGH CREDITS', `25 fuel costs ${ECONOMY.refuelChunk * ECONOMY.fuelPrice} cr. Survey to earn more.`);
    playAlarm(game.audio);
    return;
  }
  world.credits -= cost;
  ship.fuel += want;
  world.stranded = false;
  playClick(game.audio);
  logEntry(world, `Sol ${world.sol} — Refuelled ${Math.round(want)} (−${cost} cr).`);
}

function buyUpgrade(game, id) {
  const { world, ship } = game;
  const up = UPGRADES.find((u) => u.id === id);
  if (!up) return;
  const lvl = world.upgrades[id];
  if (lvl >= up.max) return;
  if (world.credits < up.cost) {
    banner(world, 'NOT ENOUGH CREDITS', `${up.name} costs ${up.cost} cr.`);
    playAlarm(game.audio);
    return;
  }
  world.credits -= up.cost;
  world.upgrades[id] = lvl + 1;
  if (id === 'hull') ship.hull = Math.min(100, ship.hull + 20);
  playDiscovery(game.audio);
  logEntry(world, `Sol ${world.sol} — Bought ${up.name} (−${up.cost} cr).`);
}

function handleClick(game) {
  const click = game.input.click;
  if (!click) return;
  game.input.click = null;
  const { x, y } = click;
  if (game.screen === 'title') {
    game.screen = 'briefing';
    playClick(game.audio);
    return;
  }
  if (game.screen === 'briefing') {
    game.screen = 'play';
    playClick(game.audio);
    return;
  }
  if (game.screen === 'pause') {
    game.screen = 'play';
    return;
  }
  if (game.screen === 'runover' || game.screen === 'complete') return; // Enter restarts
  if (game.screen !== 'play') return;
  // Shop clicks first.
  if (game.nearStation && game.shopRects.length) {
    for (const r of game.shopRects) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        buyUpgrade(game, r.id);
        return;
      }
    }
    // Click elsewhere while docked undocks (clears the panel next tick).
  }
  // SCAN button.
  if (Math.abs(x - 640) <= 52 && Math.abs(y - (VIEW_H - 34)) <= 13) {
    if (fireScan(game.scan, game.world, game.ship)) playScan(game.audio);
    return;
  }
  // Anywhere else: set an autopilot course.
  const cam = game.camera;
  game.ship.autopilot = { x: cam.x + x, y: cam.y + y };
}

function update(game, dt) {
  game.t += dt;
  const { world, ship, scan, input } = game;
  if (consume(input, 'mutePressed')) {
    const m = toggleMute(game.audio);
    game.mutedNote = m;
  }
  if (game.screen === 'title' || game.screen === 'briefing') {
    handleClick(game);
    if (consume(input, 'confirmPressed')) {
      game.screen = game.screen === 'title' ? 'briefing' : 'play';
      playClick(game.audio);
    }
    return;
  }
  if (game.screen === 'pause') {
    handleClick(game);
    if (consume(input, 'pausePressed')) game.screen = 'play';
    return;
  }
  if (game.screen === 'runover' || game.screen === 'complete') {
    if (consume(input, 'confirmPressed')) {
      if (game.screen === 'complete') {
        // Campaign done: Enter continues into endless free roam.
        game.screen = 'play';
        return;
      }
      const seed = world.seed;
      const fresh = createGame(seed);
      game.world = fresh.world;
      game.ship = fresh.ship;
      game.scan = fresh.scan;
      game.events = fresh.events;
      game.nearStation = null;
      game.shopRects = [];
      game.screen = 'play';
    }
    return;
  }
  // Play.
  if (consume(input, 'pausePressed')) {
    game.screen = 'pause';
    return;
  }
  if (consume(input, 'scanPressed')) {
    if (fireScan(scan, world, ship)) playScan(game.audio);
  }
  if (consume(input, 'refuelPressed') && game.nearStation) buyFuel(game);
  if (consume(input, 'rescuePressed') && world.stranded) rescue(ship, world);
  handleClick(game);

  const before = world.stats.surveys;
  updateShip(ship, world, input, dt);
  updateScan(scan, world, ship, dt);
  updateWorld(world, dt, ship);
  updateEvents(game, dt);
  // Docked ships repair slowly at the station.
  if (game.nearStation && ship.hull < 100) {
    ship.hull = Math.min(100, ship.hull + 2 * dt);
  }
  if (world.stats.surveys > before) playDiscovery(game.audio);
  if (ship.thrusting && Math.random() < dt * 2) playThrust(game.audio);
  game.nearStation = nearestStation(game);
  if (world.runOver) game.screen = 'runover';
  else if (world.campaignDone && !game.sawComplete && game.screen === 'play') {
    game.sawComplete = true;
    game.screen = 'complete';
  }
}

export function start(seed) {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  const seedParam = Number(params.get('seed'));
  const gameSeed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : (seed || 20261204);
  const canvas = document.getElementById('game');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const ctx = canvas.getContext('2d');
  const game = createGame(gameSeed);
  game.canvas = canvas;
  attachInput(game.input, canvas);

  // Deterministic screenshot scenes: scripted play, one rendered frame.
  // Seeded Math.random keeps exhaust, flame and shake identical per seed.
  if (shot) {
    const realRandom = Math.random;
    Math.random = mulberry32(gameSeed * 7 + 13);
    try {
      runShot(game, shot);
      render(ctx, game, game.t);
    } finally {
      Math.random = realRandom;
    }
    window.__shotReady = true;
    document.getElementById('status').textContent = `VOIDBOUND — shot ${shot} ready`;
    return game;
  }

  // Test/drive hook: lets scripted play-tests steer the real game.
  window.VOIDBOUND = game;
  window.VOIDBOUND_API = {
    step(dt) { update(game, dt); render(ctx, game, game.t); },
    screen: () => game.screen,
    state: () => ({
      screen: game.screen,
      fuel: game.ship.fuel,
      credits: game.world.credits,
      sol: game.world.sol,
      contract: game.world.contractIndex,
      surveys: game.world.stats.surveys,
      systems: game.world.stats.systemsCharted,
      log: game.world.log.map((e) => e.text),
    }),
  };

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(game, dt);
    render(ctx, game, game.t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  document.getElementById('status').textContent = 'VOIDBOUND — survey the Kestrel Reach. WASD thrust · click autopilot · SPACE scan.';
  return game;
}

if (typeof document !== 'undefined') {
  start();
}
