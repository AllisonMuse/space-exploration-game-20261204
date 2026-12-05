// VOIDBOUND v2 — all canvas drawing. One job: turn the game state into one
// readable 1280x480 frame: starfield, nebula, planets, ship, HUD, objectives,
// log, banners and every screen.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PALETTE, SHIP, SURVEY, SYSTEMS, CONTRACTS } from './config.js';
import { currentContract, fuelMax, scanRange } from './world.js';
import { objectivesList, nextTarget, fuelEstimate } from './objectives.js';

// Pre-built star layers (screen-space parallax), built once per seed.
let starLayers = null;
function buildStars(seed) {
  let s = seed >>> 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  starLayers = [];
  for (let layer = 0; layer < 3; layer++) {
    const stars = [];
    const count = 90 - layer * 20;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rnd() * VIEW_W * 1.4,
        y: rnd() * VIEW_H * 1.4,
        r: 0.6 + rnd() * (1.6 - layer * 0.4),
        tw: rnd() * Math.PI * 2,
      });
    }
    starLayers.push({ depth: 0.15 + layer * 0.25, stars });
  }
}

export function cameraFor(ship) {
  const cx = Math.max(VIEW_W / 2, Math.min(WORLD_W - VIEW_W / 2, ship.x));
  const cy = Math.max(VIEW_H / 2, Math.min(WORLD_H - VIEW_H / 2, ship.y));
  return { x: cx - VIEW_W / 2, y: cy - VIEW_H / 2 };
}

function drawBackground(ctx, cam, world, t) {
  if (!starLayers) buildStars(world.seed);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, PALETTE.space0);
  g.addColorStop(1, PALETTE.space1);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Parallax stars drift slower than the camera.
  for (const layer of starLayers) {
    for (const st of layer.stars) {
      const sx = (((st.x - cam.x * layer.depth) % (VIEW_W * 1.4)) + VIEW_W * 1.4) % (VIEW_W * 1.4) - VIEW_W * 0.2;
      const sy = (((st.y - cam.y * layer.depth) % (VIEW_H * 1.4)) + VIEW_H * 1.4) % (VIEW_H * 1.4) - VIEW_H * 0.2;
      const a = 0.35 + 0.45 * Math.abs(Math.sin(t * 0.7 + st.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#cfe0ff';
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // Nebula blobs, fixed in world space.
  const nebulae = [
    { x: 2100, y: 700, r: 420, c: PALETTE.nebulaA },
    { x: 900, y: 300, r: 300, c: PALETTE.nebulaB },
    { x: 1500, y: 1250, r: 340, c: PALETTE.nebulaC },
    { x: 400, y: 1200, r: 260, c: PALETTE.nebulaB },
    { x: 2160, y: 760, r: 380, c: PALETTE.nebulaD },
    { x: 480, y: 1330, r: 300, c: PALETTE.nebulaC },
  ];
  for (const n of nebulae) {
    const nx = n.x - cam.x;
    const ny = n.y - cam.y;
    if (nx < -n.r || nx > VIEW_W + n.r || ny < -n.r || ny > VIEW_H + n.r) continue;
    const rg = ctx.createRadialGradient(nx, ny, 0, nx, ny, n.r);
    rg.addColorStop(0, n.c);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(nx - n.r, ny - n.r, n.r * 2, n.r * 2);
  }
}

function drawStar(ctx, x, y, r, color, name, charted) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
  g.addColorStop(0, color);
  g.addColorStop(0.35, color + 'cc');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = charted ? '#8dff9e' : PALETTE.white;
  ctx.font = '11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(name, x, y - r - 8);
}

function drawMarkerGlyph(ctx, x, y, body) {
  // Drawn shapes, not font glyphs: they render in any headless font.
  if (body.kind === 'artifact') {
    ctx.fillStyle = body.color;
    ctx.beginPath();
    ctx.moveTo(x, y - 9);
    ctx.lineTo(x + 7, y);
    ctx.lineTo(x, y + 9);
    ctx.lineTo(x - 7, y);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (body.kind === 'salvage') {
    ctx.fillStyle = body.color;
    ctx.fillRect(x - 7, y - 7, 14, 14);
    ctx.fillStyle = '#04060f';
    ctx.fillRect(x - 2, y - 6, 4, 12);
    ctx.fillRect(x - 6, y - 2, 12, 4);
    return;
  }
  ctx.fillStyle = body.color;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  const glyph = body.kind === 'derelict' ? '◆' : body.kind === 'rescue' ? '!' : body.kind === 'anomaly' ? '?' : body.kind === 'signal' ? '?' : '*';
  ctx.fillText(glyph, x, y + 5);
}

function drawPlanet(ctx, x, y, body, t) {
  if (body.kind === 'blackhole') {
    // A black hole: dark disc, bright accretion ring, swirling sparks.
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff8a5a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, 26, 9, -0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 180, 120, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y, 34, 12, -0.3, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = t * 1.2 + (i / 5) * Math.PI * 2;
      const px = x + Math.cos(a) * 26;
      const py = y + Math.sin(a) * 9 - 2;
      ctx.fillStyle = '#ffd27a';
      ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
    }
    ctx.fillStyle = PALETTE.white;
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(body.name, x, y - 32);
    if (body.surveyed) {
      ctx.fillStyle = PALETTE.green;
      ctx.fillText('✓ SURVEYED', x, y + 30);
    }
    return;
  }
  if (body.kind === 'derelict' || body.kind === 'rescue' || body.kind === 'anomaly' || body.kind === 'comet' || body.kind === 'artifact' || body.kind === 'salvage' || body.kind === 'signal') {
    // Sites are drawn as markers, not worlds.
    const pulse = 1 + 0.15 * Math.sin(t * 3);
    ctx.strokeStyle = body.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 14 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    drawMarkerGlyph(ctx, x, y, body);
    ctx.fillStyle = PALETTE.white;
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(body.name, x, y - 20);
    if (body.kind === 'comet') {
      // A bright tail trailing behind the comet.
      for (let i = 1; i <= 6; i++) {
        ctx.globalAlpha = 0.5 - i * 0.07;
        ctx.fillStyle = '#cfe8ff';
        ctx.beginPath();
        ctx.arc(x + i * 12, y + i * 7, 4 - i * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (body.surveyed) {
      ctx.fillStyle = PALETTE.green;
      ctx.fillText('✓ SURVEYED', x, y + 28);
    }
    return;
  }
  // World: shaded disc, terminator, and a ring for gas giants.
  const g = ctx.createRadialGradient(x - body.r * 0.4, y - body.r * 0.4, body.r * 0.1, x, y, body.r);
  g.addColorStop(0, body.color);
  g.addColorStop(1, '#101018');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, body.r, 0, Math.PI * 2);
  ctx.fill();
  // Surface detail, clipped to the disc.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, body.r, 0, Math.PI * 2);
  ctx.clip();
  if (body.kind === 'gas') {
    // Bands drift slowly, like weather.
    for (let i = 0; i < 3; i++) {
      const by = y - body.r * 0.5 + i * body.r * 0.5 + Math.sin(t * 0.25 + i * 2) * 2;
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.18)';
      ctx.fillRect(x - body.r, by, body.r * 2, body.r * 0.22);
    }
  } else if (body.kind === 'ocean') {
    // Cloud swirls curling over the water.
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 2; i++) {
      const a0 = t * 0.12 + i * Math.PI;
      ctx.beginPath();
      ctx.arc(x, y, body.r * (0.45 + i * 0.25), a0, a0 + 2.2);
      ctx.stroke();
    }
  } else if (body.kind === 'lava') {
    // Glowing cracks in the crust.
    ctx.strokeStyle = 'rgba(255, 140, 60, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - body.r * 0.6, y - body.r * 0.2);
    ctx.lineTo(x - body.r * 0.1, y + body.r * 0.1);
    ctx.lineTo(x + body.r * 0.3, y - body.r * 0.3);
    ctx.moveTo(x + body.r * 0.1, y + body.r * 0.5);
    ctx.lineTo(x + body.r * 0.5, y + body.r * 0.2);
    ctx.stroke();
  }
  ctx.restore();
  if (body.ring) {
    ctx.strokeStyle = 'rgba(232, 200, 140, 0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, body.r * 1.7, body.r * 0.45, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.white;
  ctx.font = '11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(body.name, x, y - body.r - 6);
  if (body.surveyed) {
    ctx.fillStyle = PALETTE.green;
    ctx.fillText('✓', x + body.r + 8, y - body.r - 6);
  }
  // Moons orbit their planet.
  for (const m of body.moons || []) {
    const mx = x + Math.cos(m.angle || 0) * m.orbit;
    const my = y + Math.sin(m.angle || 0) * m.orbit;
    ctx.strokeStyle = 'rgba(160,180,220,0.3)';
    ctx.beginPath();
    ctx.arc(x, y, m.orbit, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.arc(mx, my, m.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.white;
    ctx.font = '10px monospace';
    ctx.fillText(m.name, mx, my - m.r - 4);
    if (m.surveyed) {
      ctx.fillStyle = PALETTE.green;
      ctx.fillText('✓', mx + m.r + 6, my - m.r - 4);
    }
  }
}

function drawShip(ctx, ship, t) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  // Velocity vector: the drift you can see.
  const sp = Math.hypot(ship.vx, ship.vy);
  if (sp > 20) {
    ctx.strokeStyle = 'rgba(127, 227, 255, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo((ship.vx / sp) * 42, (ship.vy / sp) * 42);
    ctx.stroke();
  }
  ctx.rotate(ship.angle + Math.PI / 2);
  // Exhaust flame while burning.
  if (ship.thrusting) {
    const flick = 10 + Math.random() * 8;
    ctx.fillStyle = '#ffb454';
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.lineTo(0, 10 + flick + 8);
    ctx.lineTo(4, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(-2, 10);
    ctx.lineTo(0, 10 + flick);
    ctx.lineTo(2, 10);
    ctx.closePath();
    ctx.fill();
  }
  // Skiff silhouette: hull, nose, solar panels.
  ctx.fillStyle = '#d8e4f0';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(6, 8);
  ctx.lineTo(3, 12);
  ctx.lineTo(-3, 12);
  ctx.lineTo(-6, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a6a9a';
  ctx.fillRect(-13, -4, 8, 3);
  ctx.fillRect(5, -4, 8, 3);
  ctx.fillStyle = '#7fe3ff';
  ctx.beginPath();
  ctx.arc(0, -4, 3, 0, Math.PI * 2);
  ctx.fill();
  // Blinking nav light on the nose.
  if (Math.sin(t * 4) > 0) {
    ctx.fillStyle = '#ff6b5e';
    ctx.beginPath();
    ctx.arc(0, -14, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Autopilot destination marker.
  if (ship.autopilot) {
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ship.autopilot.x, ship.autopilot.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ship.autopilot.x - 14, ship.autopilot.y);
    ctx.lineTo(ship.autopilot.x + 14, ship.autopilot.y);
    ctx.moveTo(ship.autopilot.x, ship.autopilot.y - 14);
    ctx.lineTo(ship.autopilot.x, ship.autopilot.y + 14);
    ctx.stroke();
  }
}

function drawStation(ctx, st, t) {
  const pulse = 1 + 0.1 * Math.sin(t * 2);
  ctx.strokeStyle = PALETTE.hud;
  ctx.lineWidth = 2;
  ctx.save();
  ctx.translate(st.x, st.y);
  ctx.rotate(t * 0.3);
  ctx.strokeRect(-11 * pulse, -11 * pulse, 22 * pulse, 22 * pulse);
  ctx.restore();
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('◆ ' + st.name, st.x, st.y - 18);
}

function bar(ctx, x, y, w, h, frac, color, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = PALETTE.white;
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 4);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y - 4);
}

function drawObjectives(ctx, game) {
  const { world, ship } = game;
  const list = objectivesList(world);
  const ox = 12;
  const oy = 56;
  const ow = 252;
  const oh = 26 + list.length * 16;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(ox, oy, ow, oh);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(ox, oy, ow, oh);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CONTRACTS', ox + 10, oy + 18);
  ctx.font = '10px monospace';
  let yy = oy + 36;
  for (const o of list) {
    ctx.fillStyle = o.done ? PALETTE.green : o.current ? PALETTE.hud : PALETTE.hudDim;
    const mark = o.done ? '✓' : o.current ? '▶' : '·';
    ctx.fillText(`${mark} ${o.n}. ${o.title}`, ox + 10, yy);
    yy += 16;
  }
  // The current objective's target, with the fuel it will cost to get there.
  const target = nextTarget(world);
  if (target) {
    const dist = Math.round(Math.hypot(target.x - ship.x, target.y - ship.y));
    const fuel = fuelEstimate(world, ship, target);
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = '10px monospace';
    ctx.fillText(`NEXT: ${target.name} — ${dist} px · ~${fuel} fuel`, ox + 10, yy + 2);
  }
}

function drawHud(ctx, game) {
  const { world, ship } = game;
  // Top bar.
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, VIEW_W, 46);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.lineTo(VIEW_W, 46);
  ctx.stroke();
  bar(ctx, 12, 30, 170, 8, ship.fuel / fuelMax(world), ship.fuel < 25 ? PALETTE.red : PALETTE.hud, 'FUEL', `${Math.round(ship.fuel)}/${fuelMax(world)}`);
  bar(ctx, 200, 30, 130, 8, ship.hull / 100, PALETTE.green, 'HULL', `${Math.round(ship.hull)}`);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`◈ ${world.credits} cr`, 350, 38);
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText(`DATA ${world.data}`, 470, 38);
  const c = currentContract(world);
  ctx.fillStyle = PALETTE.white;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(c ? `CONTRACT ${world.contractIndex + 1}/${CONTRACTS.length}: ${c.title}` : 'CAMPAIGN COMPLETE — FREE ROAM', 820, 24);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '11px monospace';
  ctx.fillText(c ? c.hint : `Endless mode — total survey data ${world.data}`, 820, 40);
  ctx.fillStyle = PALETTE.white;
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`SOL ${world.sol}`, VIEW_W - 14, 26);
  ctx.font = '11px monospace';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText(world.beaconDead ? 'BEACON LOST' : `beacon dies Sol ${9}`, VIEW_W - 14, 41);

  // Objectives panel (left) and captain's log panel (right).
  drawObjectives(ctx, game);
  const lx = 1010;
  const ly = 56;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(lx, ly, 256, 240);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(lx, ly, 256, 240);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText("CAPTAIN'S LOG", lx + 10, ly + 18);
  ctx.font = '11px monospace';
  let yy = ly + 38;
  if (world.log.length === 0) {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('No entries yet. Survey a world.', lx + 10, yy);
  }
  for (const entry of world.log.slice(0, 6)) {
    ctx.fillStyle = PALETTE.hud;
    ctx.fillText(`S${entry.sol}`, lx + 10, yy);
    ctx.fillStyle = PALETTE.white;
    yy += wrapText(ctx, entry.text, lx + 38, yy, 208, 13) + 8;
  }

  // Minimap (bottom right): the whole sector in one glance.
  const mx = 1010;
  const my = 330;
  const mw = 256;
  const mh = 138;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(mx, my, mw, mh);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 11px monospace';
  ctx.fillText('SECTOR MAP', mx + 8, my + 14);
  for (const sys of world.systems) {
    const sx = mx + (sys.x / WORLD_W) * mw;
    const sy = my + 18 + (sys.y / WORLD_H) * (mh - 22);
    ctx.fillStyle = sys.charted ? PALETTE.green : sys.star;
    ctx.beginPath();
    ctx.arc(sx, sy, sys.charted ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Wandering signals show as cyan dots; the black hole as a red ring.
  for (const s of world.signals) {
    const sx = mx + (s.x / WORLD_W) * mw;
    const sy = my + 18 + (s.y / WORLD_H) * (mh - 22);
    ctx.fillStyle = PALETTE.cyan;
    ctx.beginPath();
    ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const maw = world.systems[10];
  const mawX = mx + (maw.x / WORLD_W) * mw;
  const mawY = my + 18 + (maw.y / WORLD_H) * (mh - 22);
  ctx.strokeStyle = '#ff8a5a';
  ctx.beginPath();
  ctx.arc(mawX, mawY, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + (ship.x / WORLD_W) * mw, my + 18 + (ship.y / WORLD_H) * (mh - 22), 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Controls hint (bottom left).
  ctx.fillStyle = 'rgba(6,14,28,0.7)';
  ctx.fillRect(12, VIEW_H - 30, 560, 20);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('WASD thrust · click autopilot · SPACE scan · F refuel · Esc pause · M mute', 18, VIEW_H - 16);

  // SCAN button (bottom centre).
  const bx = 640;
  const by = VIEW_H - 34;
  ctx.fillStyle = game.scan.cooldown > 0 ? 'rgba(60,60,60,0.8)' : 'rgba(20,60,80,0.9)';
  ctx.fillRect(bx - 52, by - 12, 104, 26);
  ctx.strokeStyle = PALETTE.cyan;
  ctx.strokeRect(bx - 52, by - 12, 104, 26);
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(game.scan.cooldown > 0 ? 'SCANNING…' : '◉ SCAN [SPACE]', bx, by + 5);

  // Banners.
  let byy = 64;
  for (const b of game.world.banners) {
    const a = b.t < 0.4 ? b.t / 0.4 : b.t > 3.8 ? (4.5 - b.t) / 0.7 : 1;
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.fillStyle = 'rgba(6,14,28,0.85)';
    const w = Math.max(420, ctx.measureText(b.text).width + 60);
    ctx.fillRect(VIEW_W / 2 - w / 2, byy, w, b.sub ? 46 : 30);
    ctx.strokeStyle = PALETTE.hud;
    ctx.strokeRect(VIEW_W / 2 - w / 2, byy, w, b.sub ? 46 : 30);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(b.text, VIEW_W / 2, byy + 20);
    if (b.sub) {
      ctx.fillStyle = PALETTE.white;
      ctx.font = '12px monospace';
      ctx.fillText(b.sub, VIEW_W / 2, byy + 38);
    }
    ctx.globalAlpha = 1;
    byy += b.sub ? 54 : 38;
  }
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  let lines = 1;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      if (lines === 2) return lines * lineH; // both lines drawn; drop the rest
      line = w;
      yy += lineH;
      lines++;
    } else {
      line = test;
    }
  }
  if (line && lines <= 2) {
    // Second line: truncate with an ellipsis rather than overflowing.
    while (lines === 2 && ctx.measureText(line).width > maxW && line.length > 4) {
      line = line.slice(0, -2);
    }
    if (lines === 2 && ctx.measureText(line).width > maxW) line = line.slice(0, -1) + '…';
    ctx.fillText(line, x, yy);
  }
  return lines * lineH;
}

function drawShop(ctx, game) {
  const { world, ship } = game;
  const sys = game.nearStation;
  if (!sys || !sys.station) return;
  const w = 460;
  const h = 330;
  const x = VIEW_W / 2 - w / 2;
  const y = 76;
  ctx.fillStyle = 'rgba(4,8,18,0.94)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.hud;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(sys.station.name.toUpperCase() + ' — DOCKED', VIEW_W / 2, y + 28);
  ctx.fillStyle = PALETTE.white;
  ctx.font = '12px monospace';
  ctx.fillText(`Fuel ${Math.round(ship.fuel)}/${fuelMax(world)} · ${world.credits} credits — press F to buy 25 fuel (50 cr)`, VIEW_W / 2, y + 50);
  ctx.fillText('Click an upgrade to buy it. Click anywhere else to undock. Hull repairs while docked.', VIEW_W / 2, y + 68);
  // Upgrade rows; their hit rects are recorded on the game for click handling.
  game.shopRects = [];
  let yy = y + 92;
  for (const up of game.upgradesList) {
    const lvl = world.upgrades[up.id];
    const owned = lvl >= up.max;
    const afford = world.credits >= up.cost;
    ctx.fillStyle = owned ? 'rgba(40,80,50,0.9)' : afford ? 'rgba(20,60,80,0.9)' : 'rgba(50,50,50,0.9)';
    ctx.fillRect(x + 20, yy, w - 40, 30);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(x + 20, yy, w - 40, 30);
    ctx.fillStyle = PALETTE.white;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${up.name}  ${'●'.repeat(lvl)}${'○'.repeat(up.max - lvl)}`, x + 30, yy + 19);
    ctx.textAlign = 'right';
    ctx.fillStyle = owned ? PALETTE.green : afford ? PALETTE.hud : PALETTE.red;
    ctx.fillText(owned ? 'MAXED' : `${up.cost} cr`, x + w - 30, yy + 19);
    game.shopRects.push({ x: x + 20, y: yy, w: w - 40, h: 30, id: up.id });
    yy += 38;
  }
}

function centreText(ctx, text, y, size, color, bold) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW_W / 2, y);
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(3,5,12,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  centreText(ctx, 'VOIDBOUND', 150, 64, PALETTE.hud, true);
  centreText(ctx, 'DEEP SURVEY OF THE KESTREL REACH  ·  YEAR 2187', 182, 15, PALETTE.cyan, false);
  centreText(ctx, 'You are Captain Mara Venn of the survey skiff RV Lantern.', 230, 14, PALETTE.white, false);
  centreText(ctx, 'Relay Kestrel needs the Reach charted: 12 systems, 8 contracts, one small ship.', 252, 14, PALETTE.white, false);
  centreText(ctx, 'Fuel is the decision. Every burn spends it. Survey to earn it back.', 274, 14, PALETTE.hud, false);
  centreText(ctx, '▶  PRESS ENTER OR CLICK TO BEGIN', 330, 18, PALETTE.green, true);
  centreText(ctx, 'WASD / arrows — thrust    ·    click — autopilot    ·    SPACE — scan    ·    hold near a world to survey it', 380, 13, PALETTE.hudDim, false);
  centreText(ctx, 'Dock at a station (◆) to refuel and buy upgrades    ·    F — refuel    ·    Esc — pause    ·    M — mute', 402, 13, PALETTE.hudDim, false);
  centreText(ctx, 'Chart 3 systems · survey Halcyon’s moons · find the Meridian · map the anomaly · rescue Kestrel-9', 424, 12, PALETTE.white, false);
  centreText(ctx, 'salvage 2 derelicts · chart the black hole’s ring · reach the Glass Sea — and mind the solar flares', 444, 12, PALETTE.white, false);
}

function drawBriefing(ctx, game) {
  ctx.fillStyle = 'rgba(3,5,12,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  centreText(ctx, 'MISSION BRIEFING — RELAY KESTREL', 70, 24, PALETTE.hud, true);
  let y = 108;
  game.world && game.contractsList.forEach((c, i) => {
    centreText(ctx, `${i + 1}. ${c.title}`, y, 15, i === 0 ? PALETTE.green : PALETTE.white, i === 0);
    centreText(ctx, c.hint, y + 20, 12, PALETTE.hudDim, false);
    y += 38;
  });
  centreText(ctx, '▶  PRESS ENTER OR CLICK TO LAUNCH', 428, 16, PALETTE.green, true);
}

function drawEnd(ctx, game, title, lines) {
  ctx.fillStyle = 'rgba(3,5,12,0.8)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  centreText(ctx, title, 120, 40, title.includes('COMPLETE') ? PALETTE.green : PALETTE.red, true);
  let y = 190;
  for (const line of lines) {
    centreText(ctx, line, y, 15, PALETTE.white, false);
    y += 28;
  }
  centreText(ctx, 'Press Enter to fly again', 420, 15, PALETTE.green, true);
}

export function render(ctx, game, t) {
  const { world, ship, scan } = game;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  const cam = cameraFor(ship);
  game.camera = cam;
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, cam, world, t);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  // Asteroids.
  ctx.fillStyle = '#5a6a7a';
  for (const a of world.asteroids) {
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Systems, planets, stations.
  for (const sys of world.systems) {
    // System influence ring (faint).
    ctx.strokeStyle = 'rgba(120,150,200,0.12)';
    ctx.beginPath();
    ctx.arc(sys.x, sys.y, 300, 0, Math.PI * 2);
    ctx.stroke();
    drawStar(ctx, sys.x, sys.y, sys.starR, sys.star, sys.name, sys.charted);
    if (sys.twin) {
      const tw = sys.twin;
      ctx.fillStyle = tw.color;
      ctx.beginPath();
      ctx.arc(tw.x, tw.y, tw.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const p of sys.planets) {
      if (p.revealed || Math.hypot(p.x - ship.x, p.y - ship.y) < 420) drawPlanet(ctx, p.x, p.y, p, t);
    }
    if (sys.station) drawStation(ctx, sys.station, t);
  }
  // Comet, when active.
  if (world.comet.active) {
    drawPlanet(ctx, world.comet.x, world.comet.y, world.comet, t);
  }
  // Wandering signals.
  for (const s of world.signals) {
    drawPlanet(ctx, s.x, s.y, s, t);
  }
  // Solar flare: a burning ring around its star.
  if (world.flare) {
    const f = world.flare;
    const fx = f.system.x;
    const fy = f.system.y;
    const pulse = 1 + 0.08 * Math.sin(t * 6);
    ctx.strokeStyle = f.warn > 0 ? 'rgba(255, 180, 84, 0.8)' : 'rgba(255, 90, 58, 0.95)';
    ctx.lineWidth = f.warn > 0 ? 2 : 5;
    ctx.beginPath();
    ctx.arc(fx, fy, 300 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    if (f.warn <= 0) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t * 0.5;
        ctx.beginPath();
        ctx.moveTo(fx + Math.cos(a) * 300, fy + Math.sin(a) * 300);
        ctx.lineTo(fx + Math.cos(a) * 340, fy + Math.sin(a) * 340);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#ffb454';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(f.warn > 0 ? 'FLARE INBOUND — KEEP CLEAR' : 'SOLAR FLARE', fx, fy - 320);
  }
  // Scan pulses.
  for (const p of scan.pulses) {
    ctx.strokeStyle = `rgba(127,227,255,${Math.max(0, 1 - p.r / p.max)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Survey ring over the current target.
  if (scan.target && !scan.target.blocked) {
    const b = scan.target.body;
    const frac = b.surveyProgress / b.survey;
    ctx.strokeStyle = PALETTE.green;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(scan.target.x, scan.target.y, (b.r || 14) + 16, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.green;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`SURVEYING ${b.name} ${Math.round(frac * 100)}%`, scan.target.x, scan.target.y - (b.r || 14) - 24);
  } else if (scan.target && scan.target.blocked) {
    ctx.fillStyle = PALETTE.red;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    const msg = scan.target.body.kind === 'anomaly'
      ? 'ANOMALY NEEDS A BOOSTED SCANNER — survey the ruin on Aldous first'
      : 'BEACON DEAD — the freighter is gone';
    ctx.fillText(msg, scan.target.x, scan.target.y - 30);
  }
  // Discovery particles.
  for (const pt of scan.particles) {
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
  // Exhaust trail.
  for (const p of ship.trail) {
    ctx.globalAlpha = Math.max(0, p.life * 1.6);
    ctx.fillStyle = '#ffb454';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Speed streaks: at high speed the stars streak past.
  const spd = Math.hypot(ship.vx, ship.vy);
  if (spd > 240) {
    const ux = ship.vx / spd;
    const uy = ship.vy / spd;
    ctx.strokeStyle = 'rgba(200, 220, 255, 0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      const ox = (Math.random() - 0.5) * 160;
      const oy = (Math.random() - 0.5) * 160;
      const sx = ship.x + ox - ux * 40;
      const sy = ship.y + oy - uy * 40;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - ux * 26, sy - uy * 26);
      ctx.stroke();
    }
  }
  drawShip(ctx, ship, t);
  // Next-contract target marker: a pulsing diamond where to fly.
  const target = nextTarget(world);
  if (target && game.screen === 'play') {
    const pulse = 1 + 0.2 * Math.sin(t * 3);
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 2;
    ctx.save();
    ctx.translate(target.x, target.y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-9 * pulse, -9 * pulse, 18 * pulse, 18 * pulse);
    ctx.restore();
  }
  ctx.restore();
  ctx.restore();

  // Hull-damage flash: a red vignette that fades.
  if (world.hurtFlash > 0) {
    ctx.fillStyle = `rgba(255, 60, 40, ${0.14 * world.hurtFlash})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.strokeStyle = `rgba(255, 60, 40, ${0.5 * world.hurtFlash})`;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, VIEW_W - 6, VIEW_H - 6);
  }

  // Screens and HUD on top.
  if (game.screen === 'title') {
    drawHud(ctx, game);
    drawTitle(ctx, game);
  } else if (game.screen === 'briefing') {
    drawBriefing(ctx, game);
  } else if (game.screen === 'pause') {
    drawHud(ctx, game);
    ctx.fillStyle = 'rgba(3,5,12,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    centreText(ctx, 'PAUSED', 200, 36, PALETTE.hud, true);
    centreText(ctx, 'Esc or click to resume', 250, 14, PALETTE.white, false);
  } else if (game.screen === 'runover') {
    drawHud(ctx, game);
    drawEnd(ctx, game, 'RUN OVER', [
      world.runOverReason,
      `Surveys completed: ${world.stats.surveys} · Systems charted: ${world.stats.systemsCharted}/${SYSTEMS.length} · Data banked: ${world.data}`,
      'The log keeps your discoveries. Fly again, Captain.',
    ]);
  } else if (game.screen === 'complete') {
    drawHud(ctx, game);
    drawEnd(ctx, game, 'CAMPAIGN COMPLETE', [
      'The Kestrel Reach is charted. Relay Kestrel sends its thanks.',
      `Surveys: ${world.stats.surveys} · Distance flown: ${Math.round(world.stats.distance / 1000)}k · Data banked: ${world.data}`,
      'Endless free roam continues — press Enter to keep surveying.',
    ]);
  } else {
    drawHud(ctx, game);
    if (game.nearStation) drawShop(ctx, game);
    if (world.stranded && !world.runOver) {
      ctx.fillStyle = 'rgba(3,5,12,0.85)';
      ctx.fillRect(VIEW_W / 2 - 260, 180, 520, 90);
      ctx.strokeStyle = PALETTE.red;
      ctx.strokeRect(VIEW_W / 2 - 260, 180, 520, 90);
      centreText(ctx, 'STRANDED — FUEL DRY', 210, 18, PALETTE.red, true);
      centreText(ctx, `Press R for a rescue tug (−${25} cr, −1 sol). You have ${world.credits} cr.`, 240, 13, PALETTE.white, false);
    }
  }
}
