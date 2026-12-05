// VOIDBOUND v2 — the sector and the run's state. One job: build the world
// from a seed, hold everything that changes during a run, and judge contracts
// and timed events.

import { SYSTEMS, COMET, CONTRACTS, TIME, SHIP, EVENTS } from './config.js';
import { mulberry32, range } from './random.js';

// A flat list of every surveyable body, moons included, with live state.
export function buildWorld(seed) {
  const rng = mulberry32(seed);
  const systems = SYSTEMS.map((s) => ({
    ...s,
    station: s.station ? { ...s.station } : null,
    planets: s.planets.map((p) => ({
      ...p,
      surveyed: false,
      surveyProgress: 0,
      revealed: false,
      moons: (p.moons || []).map((m) => ({ ...m, surveyed: false, surveyProgress: 0, revealed: false })),
    })),
    charted: false,
  }));
  // A few drifting asteroids for the starfield to feel lived-in.
  const asteroids = [];
  for (let i = 0; i < 26; i++) {
    asteroids.push({
      x: range(rng, 80, 2520),
      y: range(rng, 80, 1420),
      r: range(rng, 2, 6),
      a: range(rng, 0, Math.PI * 2),
      spin: range(rng, -0.4, 0.4),
    });
  }
  return {
    seed,
    systems,
    asteroids,
    comet: { ...COMET, active: false, surveyed: false, surveyProgress: 0, revealed: false },
    // Random events (see events.js): wandering signals and solar flares.
    signals: [], // surveyable signal sites {x,y,r:0,kind:'signal',...}
    flare: null, // { system, warn, active, hit } or null
    hurtFlash: 0, // red vignette timer after hull damage
    // Run state.
    sol: 1,
    solClock: 0, // seconds into the current sol
    credits: TIME.startCredits,
    data: 0, // total survey data banked (the endless-mode score)
    log: [],
    banners: [], // { text, sub, t }
    shake: 0,
    contractIndex: 0, // 0-based; CONTRACTS.length means campaign done
    campaignDone: false,
    endless: false,
    runOver: false,
    runOverReason: '',
    stranded: false,
    beaconDead: false,
    cometSeen: false,
    upgrades: { tank: 0, scanner: 0, engine: 0, hull: 0, survey: 0, shield: 0 },
    stats: { surveys: 0, systemsCharted: 0, distance: 0, rescues: 0, derelicts: 0, signals: 0 },
  };
}

export function logEntry(world, text) {
  world.log.unshift({ sol: world.sol, text });
  if (world.log.length > 8) world.log.length = 8;
}

export function banner(world, text, sub) {
  world.banners.push({ text, sub: sub || '', t: 0 });
  if (world.banners.length > 2) world.banners.shift();
  world.shake = 10;
}

export function currentContract(world) {
  return world.contractIndex < CONTRACTS.length ? CONTRACTS[world.contractIndex] : null;
}

export function fuelMax(world) {
  return SHIP.fuelMax + world.upgrades.tank * 40;
}

export function scanRange(world) {
  return 320 + world.upgrades.scanner * 170;
}

export function surveyRate(world) {
  return 0.34 + world.upgrades.survey * 0.22;
}

export function thrustPower(world) {
  return 260 * (1 + world.upgrades.engine * 0.35);
}

// All surveyable bodies in one list (planets, moons, comet when active,
// wandering signals while they live).
export function allBodies(world) {
  const out = [];
  for (const sys of world.systems) {
    for (const p of sys.planets) {
      out.push({ body: p, system: sys });
      for (const m of p.moons || []) out.push({ body: m, system: sys, parent: p });
    }
  }
  if (world.comet.active) out.push({ body: world.comet, system: world.systems[3] });
  for (const s of world.signals) out.push({ body: s, system: null });
  return out;
}

export function systemAt(world, x, y) {
  for (const sys of world.systems) {
    const dx = x - sys.x;
    const dy = y - sys.y;
    if (dx * dx + dy * dy < 300 * 300) return sys;
  }
  return null;
}

// Called every tick: clock, comet window, beacon deadline, charting.
export function updateWorld(world, dt, ship) {
  if (world.runOver || world.campaignDone) return;
  world.solClock += dt;
  if (world.solClock >= 45) {
    world.solClock -= 45;
    world.sol += 1;
    logEntry(world, `Sol ${world.sol} — Relay Kestrel check-in. The Reach waits.`);
  }
  // Comet perihelion: sols 4-6 only.
  const cometOn = world.sol >= TIME.cometFromSol && world.sol <= TIME.cometToSol;
  if (cometOn && !world.comet.active) {
    world.comet.active = true;
    world.comet.revealed = true;
    banner(world, 'COMET PERIHELION', 'A bright comet crosses Halcyon Reach — rich survey, 3 sols only.');
    logEntry(world, `Sol ${world.sol} — Comet perihelion over Halcyon Reach.`);
  }
  if (!cometOn && world.comet.active) {
    world.comet.active = false;
    if (!world.comet.surveyed) logEntry(world, `Sol ${world.sol} — The comet is gone. Missed it.`);
  }
  // Distress beacon dies after Sol 9.
  if (!world.beaconDead && world.sol > TIME.beaconDiesSol) {
    world.beaconDead = true;
    banner(world, 'BEACON LOST', 'Freighter Kestrel-9 went silent. Contract 5 can no longer be done.');
    logEntry(world, `Sol ${world.sol} — Kestrel-9's beacon died. Too late.`);
  }
  // Charting: entering a system's radius marks it charted.
  const sys = systemAt(world, ship.x, ship.y);
  if (sys && !sys.charted) {
    sys.charted = true;
    world.stats.systemsCharted += 1;
    logEntry(world, `Sol ${world.sol} — Charted ${sys.name} (${world.stats.systemsCharted}/9).`);
    checkContracts(world);
  }
  // Banner lifetimes.
  for (const b of world.banners) b.t += dt;
  world.banners = world.banners.filter((b) => b.t < 4.5);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  if (world.hurtFlash > 0) world.hurtFlash = Math.max(0, world.hurtFlash - dt * 1.4);
}

// Contract progress checks after every survey / chart / rescue.
export function checkContracts(world) {
  if (world.campaignDone) return;
  const done = (n) => {
    world.contractIndex = n;
    const c = CONTRACTS[n - 1];
    banner(world, `CONTRACT ${n} COMPLETE`, c.title);
    logEntry(world, `Sol ${world.sol} — Contract ${n} complete: ${c.title}.`);
    if (n >= CONTRACTS.length) {
      world.campaignDone = true;
      world.endless = true;
      banner(world, 'CAMPAIGN COMPLETE', 'The Kestrel Reach is charted. Free roam — keep surveying.');
      logEntry(world, `Sol ${world.sol} — Campaign complete. Endless free roam begins.`);
    }
  };
  const moonsDone = () => {
    const hal = world.systems[3].planets[0];
    return hal.moons.every((m) => m.surveyed);
  };
  const meridian = () => world.systems[5].planets[0].surveyed;
  const anomaly = () => world.systems[7].planets[0].surveyed;
  const rescue = () => world.systems[6].planets[0].surveyed;
  const salvage = () => world.stats.derelicts >= 2;
  const blackhole = () => world.systems[10].planets[0].surveyed;
  const glassSea = () => world.systems[11].charted;

  if (world.contractIndex === 0 && world.stats.systemsCharted >= 3) done(1);
  else if (world.contractIndex === 1 && moonsDone()) done(2);
  else if (world.contractIndex === 2 && meridian()) done(3);
  else if (world.contractIndex === 3 && anomaly()) done(4);
  else if (world.contractIndex === 4 && rescue()) done(5);
  else if (world.contractIndex === 5 && salvage()) done(6);
  else if (world.contractIndex === 6 && blackhole()) done(7);
  else if (world.contractIndex === 7 && glassSea()) done(8);
}
