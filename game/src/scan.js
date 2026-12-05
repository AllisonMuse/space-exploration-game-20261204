// VOIDBOUND v2 — scanning and surveying. One job: the scan pulse, holding a
// survey ring over a body, and turning a finished survey into credits,
// a discovery and a captain's-log entry.

import { SCAN, SURVEY, TIME } from './config.js';
import { allBodies, surveyRate, scanRange, logEntry, banner, checkContracts } from './world.js';
import { damageHull } from './ship.js';

export function createScan() {
  return {
    pulses: [], // { x, y, r, max }
    cooldown: 0,
    target: null, // body currently being surveyed
    particles: [], // discovery burst {x,y,vx,vy,life,color}
  };
}

// Fire a scan pulse from the ship. Reveals bodies inside the pulse's reach.
export function fireScan(scan, world, ship) {
  if (scan.cooldown > 0) return false;
  scan.cooldown = SCAN.cooldown;
  scan.pulses.push({ x: ship.x, y: ship.y, r: 10, max: scanRange(world) + 240 });
  return true;
}

function nearestBody(world, ship) {
  let best = null;
  let bestD = Infinity;
  for (const { body, system, parent } of allBodies(world)) {
    if (body.surveyed) continue;
    // Moons orbit their planet; their live position comes from orbit+angle.
    const mx = parent ? parent.x + Math.cos(body.angle || 0) * body.orbit : body.x;
    const my = parent ? parent.y + Math.sin(body.angle || 0) * body.orbit : body.y;
    const d = Math.hypot(ship.x - mx, ship.y - my);
    if (d < bestD) { bestD = d; best = { body, system, parent, x: mx, y: my, d }; }
  }
  return best;
}

function burst(scan, x, y, color) {
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const sp = 40 + Math.random() * 120;
    scan.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.9, color });
  }
}

// What a finished survey yields, by discovery kind.
function applyDiscovery(scan, world, ship, entry) {
  const { body } = entry;
  world.stats.surveys += 1;
  world.data += body.value;
  world.credits += body.value;
  world.sol += SURVEY.timeCost;
  burst(scan, entry.x, entry.y, body.color || '#7fe3ff');
  banner(world, `DISCOVERY: ${body.name.toUpperCase()}`, body.note);
  logEntry(world, `Sol ${world.sol} — Surveyed ${body.name} (+${body.value} cr): ${body.note}`);

  if (body.discovery === 'cache') {
    ship.fuel = Math.min(ship.fuel + 35, 100 + world.upgrades.tank * 40);
    logEntry(world, `Sol ${world.sol} — Fuel cache: +35 fuel.`);
  } else if (body.discovery === 'ruin') {
    if (world.upgrades.scanner < 1) {
      world.upgrades.scanner = 1;
      logEntry(world, `Sol ${world.sol} — Ruin scanner fitted: scanner range up.`);
    }
  } else if (body.discovery === 'storm') {
    const dmg = Math.max(6, 18 - 6 * world.upgrades.shield);
    damageHull(ship, world, dmg, 'Radiation storm at ' + body.name);
  } else if (body.discovery === 'rescue') {
    world.stats.rescues += 1;
    logEntry(world, `Sol ${world.sol} — Freighter Kestrel-9 safe. Relay Kestrel sends thanks.`);
  } else if (body.discovery === 'derelict' || body.discovery === 'salvage') {
    world.stats.derelicts += 1;
    logEntry(world, `Sol ${world.sol} — Derelict salvaged (${world.stats.derelicts}/2 for the contract).`);
  } else if (body.discovery === 'artifact') {
    logEntry(world, `Sol ${world.sol} — The artifact hums in a language no one speaks. Relay Kestrel wants it studied.`);
  } else if (body.discovery === 'blackhole') {
    logEntry(world, `Sol ${world.sol} — Eventide mapped. The Maw keeps its secrets, but the ring is charted.`);
  } else if (body.discovery === 'signal') {
    world.stats.signals += 1;
    logEntry(world, `Sol ${world.sol} — Signal answered. Something out there is listening.`);
  }
  checkContracts(world);
}

export function updateScan(scan, world, ship, dt) {
  if (scan.cooldown > 0) scan.cooldown -= dt;
  // Moons drift slowly around their planet.
  for (const sys of world.systems) {
    for (const p of sys.planets) {
      for (const m of p.moons || []) m.angle = (m.angle || 0) + dt * 0.05;
    }
  }
  // Pulses expand and reveal what they pass.
  for (const p of scan.pulses) p.r += SCAN.pulseSpeed * dt;
  scan.pulses = scan.pulses.filter((p) => p.r < p.max);
  for (const p of scan.pulses) {
    for (const { body } of allBodies(world)) {
      if (body.revealed) continue;
      const d = Math.hypot(body.x - p.x, body.y - p.y);
      if (d < p.r) body.revealed = true;
    }
  }
  // Bodies near the ship are always visible.
  for (const { body } of allBodies(world)) {
    if (!body.revealed && Math.hypot(body.x - ship.x, body.y - ship.y) < 200) body.revealed = true;
  }
  // Particles fade.
  for (const pt of scan.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  scan.particles = scan.particles.filter((pt) => pt.life > 0);

  // Survey: hold close and slow over the nearest unsurveyed body.
  const near = nearestBody(world, ship);
  if (!near || near.d > SURVEY.holdRadius || Math.hypot(ship.vx, ship.vy) > SURVEY.maxSpeed) {
    if (scan.target) scan.target.body.surveyProgress = 0;
    scan.target = null;
    return;
  }
  // The nebula anomaly only answers a boosted scanner.
  if (near.body.kind === 'anomaly' && world.upgrades.scanner < 1) {
    scan.target = { ...near, blocked: true };
    return;
  }
  // The rescue freighter cannot be surveyed after its beacon dies.
  if (near.body.kind === 'rescue' && world.beaconDead) {
    scan.target = { ...near, blocked: true };
    return;
  }
  scan.target = near;
  const rate = surveyRate(world);
  near.body.surveyProgress += rate * dt;
  if (near.body.surveyProgress >= near.body.survey) {
    near.body.surveyProgress = 0;
    near.body.surveyed = true;
    applyDiscovery(scan, world, ship, near);
    scan.target = null;
  }
}
