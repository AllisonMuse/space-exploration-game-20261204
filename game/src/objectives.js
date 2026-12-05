// VOIDBOUND v2 — objectives. One job: turn the contract list into things
// the HUD can show — which contracts are done, where the current one points,
// and what the burn there will cost in fuel.

import { CONTRACTS } from './config.js';

// Every contract with its state, for the objectives panel.
export function objectivesList(world) {
  return CONTRACTS.map((c, i) => ({
    n: i + 1,
    title: c.title,
    done: i < world.contractIndex,
    current: i === world.contractIndex,
  }));
}

// Where the current contract points: a world position and a name.
// Null once the campaign is done.
export function nextTarget(world) {
  const i = world.contractIndex;
  if (i >= CONTRACTS.length) return null;
  const sys = (n) => world.systems[n];
  const nearestUncharted = () => {
    let best = null;
    let bestD = Infinity;
    for (const s of world.systems) {
      if (s.charted) continue;
      const d = (s.x - 300) * (s.x - 300) + (s.y - 750) * (s.y - 750);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best;
  };
  if (i === 0) {
    const s = nearestUncharted();
    return s ? { x: s.x, y: s.y, name: s.name } : null;
  }
  if (i === 1) {
    const hal = sys(3).planets[0];
    const moon = hal.moons.find((m) => !m.surveyed);
    if (!moon) return { x: hal.x, y: hal.y, name: 'Halcyon' };
    return {
      x: hal.x + Math.cos(moon.angle || 0) * moon.orbit,
      y: hal.y + Math.sin(moon.angle || 0) * moon.orbit,
      name: moon.name,
    };
  }
  if (i === 2) return { x: 1600, y: 1020, name: 'Meridian' };
  if (i === 3) return { x: 2160, y: 880, name: 'Veil Anomaly' };
  if (i === 4) return { x: 1700, y: 330, name: 'Freighter Kestrel-9' };
  if (i === 5) {
    const husk = sys(9).planets[1];
    if (!sys(5).planets[0].surveyed) return { x: 1600, y: 1020, name: 'Meridian' };
    if (!husk.surveyed) return { x: husk.x, y: husk.y, name: 'Husk' };
    return { x: 1600, y: 1020, name: 'Meridian' };
  }
  if (i === 6) return { x: 560, y: 1400, name: 'Eventide' };
  if (i === 7) return { x: 2520, y: 480, name: 'Glass Sea' };
  return null;
}

// Rough fuel cost of a straight burn to a point: distance times the
// measured burn rate of a full-thrust leg (about 0.05 fuel per pixel,
// counting the braking burn). It is an estimate, not a promise.
export function fuelEstimate(world, ship, target) {
  if (!target) return 0;
  const d = Math.hypot(target.x - ship.x, target.y - ship.y);
  return Math.round(d * 0.05);
}
