// VOIDBOUND v2 — random events. One job: keep the map alive while the
// player flies — wandering signals that appear, answer, and fade, and solar
// flares that warn, then burn any ship caught near their star.

import { EVENTS, WORLD_W, WORLD_H } from './config.js';
import { logEntry, banner } from './world.js';
import { damageHull } from './ship.js';

export function createEvents() {
  return {
    nextSignal: EVENTS.signalEvery,
    nextFlare: EVENTS.flareEvery,
  };
}

function spawnSignal(world, ship) {
  // Somewhere in open space, not too close to the ship, not inside a star.
  for (let tries = 0; tries < 12; tries++) {
    const x = 120 + Math.random() * (WORLD_W - 240);
    const y = 120 + Math.random() * (WORLD_H - 240);
    if (Math.hypot(x - ship.x, y - ship.y) < 420) continue;
    let nearStar = false;
    for (const sys of world.systems) {
      if (Math.hypot(x - sys.x, y - sys.y) < 180) { nearStar = true; break; }
    }
    if (nearStar) continue;
    world.signals.push({
      id: 'sig' + world.sol + '-' + Math.round(x),
      name: 'Wandering Signal',
      x, y, r: 0, kind: 'signal', color: '#7fe3ff',
      survey: 3, value: EVENTS.signalValue, discovery: 'signal',
      note: 'A wandering signal — something answered.',
      surveyed: false, surveyProgress: 0, revealed: true, ttl: EVENTS.signalTtl,
    });
    banner(world, 'WANDERING SIGNAL', 'Something is calling from the dark — it will fade. Find it fast.');
    logEntry(world, `Sol ${world.sol} — A wandering signal appeared somewhere in the Reach.`);
    return;
  }
}

function startFlare(world) {
  const sys = world.systems[Math.floor(Math.random() * world.systems.length)];
  world.flare = { system: sys, warn: EVENTS.flareWarn, active: 0, hit: false };
  banner(world, 'SOLAR FLARE INBOUND', `${sys.name} is flaring — keep clear of its star.`);
  logEntry(world, `Sol ${world.sol} — Solar flare warning at ${sys.name}.`);
}

export function updateEvents(game, dt) {
  const { world, ship } = game;
  if (world.runOver || world.campaignDone) return;

  // Wandering signals: spawn on a timer, fade on their own clock.
  game.events.nextSignal -= dt;
  if (game.events.nextSignal <= 0) {
    game.events.nextSignal = EVENTS.signalEvery;
    if (world.signals.length < 2) spawnSignal(world, ship);
  }
  for (const s of world.signals) s.ttl -= dt;
  const before = world.signals.length;
  world.signals = world.signals.filter((s) => s.ttl > 0 && !s.surveyed);
  if (world.signals.length < before && world.signals.length === 0) {
    logEntry(world, `Sol ${world.sol} — The wandering signal faded, unanswered.`);
  }

  // Solar flares: warn first, then burn.
  game.events.nextFlare -= dt;
  if (!world.flare && game.events.nextFlare <= 0) {
    game.events.nextFlare = EVENTS.flareEvery;
    startFlare(world);
  }
  if (world.flare) {
    const f = world.flare;
    if (f.warn > 0) {
      f.warn -= dt;
      if (f.warn <= 0) {
        f.active = EVENTS.flareActive;
        banner(world, 'SOLAR FLARE', `${f.system.name} is burning.`);
      }
    } else if (f.active > 0) {
      f.active -= dt;
      if (!f.hit) {
        f.hit = true;
        const d = Math.hypot(ship.x - f.system.x, ship.y - f.system.y);
        if (d < EVENTS.flareRadius) {
          const dmg = Math.max(4, EVENTS.flareDamage - 4 * world.upgrades.shield);
          damageHull(ship, world, dmg, `Solar flare at ${f.system.name}`);
        }
      }
      if (f.active <= 0) world.flare = null;
    }
  }
}
