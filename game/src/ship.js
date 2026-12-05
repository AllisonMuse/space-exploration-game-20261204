// VOIDBOUND v2 — the survey skiff RV Lantern. One job: thrust physics, drift,
// autopilot, fuel burn, stranding and rescue.

import { WORLD_W, WORLD_H, SHIP, TIME } from './config.js';
import { fuelMax, thrustPower, logEntry, banner } from './world.js';

export function createShip(world) {
  return {
    x: 300,
    y: 560,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2, // nose up, away from the relay
    fuel: TIME.startFuel,
    hull: SHIP.hullMax,
    thrusting: false,
    autopilot: null, // { x, y } target, or null
    trail: [], // exhaust particles {x,y,vx,vy,life}
  };
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// Thrust in a direction: accelerate, burn fuel, leave exhaust.
function burn(ship, world, ax, ay, dt) {
  const power = thrustPower(world);
  const len = Math.hypot(ax, ay) || 1;
  ship.vx += (ax / len) * power * dt;
  ship.vy += (ay / len) * power * dt;
  const sp = shipSpeed(ship);
  if (sp > SHIP.maxSpeed) {
    ship.vx = (ship.vx / sp) * SHIP.maxSpeed;
    ship.vy = (ship.vy / sp) * SHIP.maxSpeed;
  }
  ship.fuel = Math.max(0, ship.fuel - SHIP.burnFuel * dt);
  ship.angle = Math.atan2(ay, ax);
  ship.thrusting = true;
  // Exhaust: two particles per frame at the tail.
  const bx = ship.x - Math.cos(ship.angle) * 14;
  const by = ship.y - Math.sin(ship.angle) * 14;
  for (let i = 0; i < 2; i++) {
    ship.trail.push({
      x: bx + (Math.random() - 0.5) * 4,
      y: by + (Math.random() - 0.5) * 4,
      vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 30,
      vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 30,
      life: 0.5,
    });
  }
}

export function updateShip(ship, world, input, dt) {
  if (world.runOver) return;
  ship.thrusting = false;
  const hasFuel = ship.fuel > 0;

  // Keyboard thrust (WASD / arrows) steers the nose and burns.
  let kx = 0;
  let ky = 0;
  if (input.left) kx -= 1;
  if (input.right) kx += 1;
  if (input.up) ky -= 1;
  if (input.down) ky += 1;
  if ((kx || ky) && hasFuel) {
    ship.autopilot = null; // manual thrust cancels autopilot
    burn(ship, world, kx, ky, dt);
  }

  // Autopilot: click a point, the ship burns toward it, brakes, and settles.
  if (ship.autopilot && hasFuel) {
    const dx = ship.autopilot.x - ship.x;
    const dy = ship.autopilot.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const sp = shipSpeed(ship);
    // Arrive only when close AND slow: clearing on proximity alone lets
    // the ship fly straight past its target at full speed.
    if (dist < 30 && sp < 60) {
      ship.autopilot = null;
      ship.vx *= 0.5;
      ship.vy *= 0.5;
    } else {
      const ux = dist > 0 ? dx / dist : 0;
      const uy = dist > 0 ? dy / dist : 0;
      const closing = ship.vx * ux + ship.vy * uy; // speed toward target
      const stopDist = (sp * sp) / (2 * thrustPower(world) * 0.9);
      if ((stopDist > dist * 0.9 && sp > 30) || closing < -20) {
        // Too fast to stop in time, or drifting away: retro-burn.
        burn(ship, world, -ship.vx, -ship.vy, dt);
      } else {
        burn(ship, world, dx, dy, dt);
      }
    }
  }

  // Drift: velocity decays slowly, never a hard stop.
  const damp = Math.exp(-SHIP.drag * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  world.stats.distance += shipSpeed(ship) * dt;

  // World edge: soft bounce, keeps the ship inside the sector.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > WORLD_W - 20) { ship.x = WORLD_W - 20; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > WORLD_H - 20) { ship.y = WORLD_H - 20; ship.vy = -Math.abs(ship.vy) * 0.4; }

  // Exhaust fades.
  for (const p of ship.trail) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  ship.trail = ship.trail.filter((p) => p.life > 0);

  // Stranded: out of fuel and barely moving.
  if (!world.stranded && ship.fuel <= 0 && shipSpeed(ship) < 25) {
    world.stranded = true;
    banner(world, 'STRANDED', 'Fuel dry. Relay Kestrel can send a rescue tug — it costs credits and a sol.');
    logEntry(world, `Sol ${world.sol} — Stranded, fuel dry. Rescue available.`);
  }
}

// Rescue tug: costs credits and a sol, refuels to half a tank.
export function rescue(ship, world) {
  if (!world.stranded) return false;
  if (world.credits < TIME.rescueCost) {
    world.runOver = true;
    world.runOverReason = 'Out of fuel and out of credits. The Lantern drifts dark.';
    logEntry(world, `Sol ${world.sol} — No fuel, no credits. Run over.`);
    return false;
  }
  world.credits -= TIME.rescueCost;
  world.sol += TIME.rescueTime;
  world.stats.rescues += 1;
  ship.fuel = fuelMax(world) * 0.5;
  ship.vx = 0;
  ship.vy = 0;
  world.stranded = false;
  banner(world, 'RESCUED', 'The tug towed you to the nearest lane. Half a tank, one sol gone.');
  logEntry(world, `Sol ${world.sol} — Rescued by tug (−${TIME.rescueCost} cr, −1 sol).`);
  return true;
}

// Hull damage (radiation storms, solar flares). Zero hull ends the run.
export function damageHull(ship, world, amount, cause) {
  ship.hull = Math.max(0, ship.hull - amount);
  world.hurtFlash = 1;
  banner(world, 'HULL DAMAGE', cause);
  logEntry(world, `Sol ${world.sol} — Hull damage: ${cause} (−${amount}).`);
  if (ship.hull <= 0) {
    world.runOver = true;
    world.runOverReason = 'Hull breached. The Lantern is lost.';
  }
}
