// render.js — the canvas renderer. It only draws: water, light, coral,
// the deep zone, telegraphs, entities, particles and floating text. It never
// updates simulation state, and it never draws HUD text — the HUD is DOM,
// except for floating score popups, which are part of the world.

import { ARENA, PALETTE, SWEEP } from './config.js';
import {
  drawLanternfish, drawEmberEel, drawPlanktonChain, drawCoralReef,
  drawBubble, drawTelegraphGhost,
} from './sprites.js';

// The lagoon: bright teal water, sun rays from the top, a sandy floor, and
// the Deep Zone tinted darker across the bottom third. Coral stays low
// contrast and at the edges, pushed back behind the action.
export function renderLagoon(ctx, world, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, ARENA.HEIGHT);
  grad.addColorStop(0, PALETTE.WATER_TOP);
  grad.addColorStop(0.55, PALETTE.WATER_MID);
  grad.addColorStop(1, PALETTE.WATER_DEEP);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ARENA.WIDTH, ARENA.HEIGHT);

  // Sun rays, slowly swaying.
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = '#fff8d0';
  for (let i = 0; i < 5; i++) {
    const x = 180 + i * 240 + Math.sin(time * 0.2 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 90, 0);
    ctx.lineTo(x + 220, ARENA.HEIGHT);
    ctx.lineTo(x + 60, ARENA.HEIGHT);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Sandy floor.
  ctx.fillStyle = PALETTE.SAND;
  ctx.beginPath();
  ctx.moveTo(0, ARENA.FLOOR_TOP);
  ctx.quadraticCurveTo(320, ARENA.FLOOR_TOP - 18, 640, ARENA.FLOOR_TOP);
  ctx.quadraticCurveTo(960, ARENA.FLOOR_TOP + 14, ARENA.WIDTH, ARENA.FLOOR_TOP - 6);
  ctx.lineTo(ARENA.WIDTH, ARENA.HEIGHT);
  ctx.lineTo(0, ARENA.HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.SAND_DARK;
  for (let i = 0; i < 12; i++) {
    const x = ((i * 173) % ARENA.WIDTH) + 30;
    ctx.beginPath();
    ctx.ellipse(x, ARENA.FLOOR_TOP + 28 + (i % 3) * 12, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Coral, dark and at the edges, behind everything that matters.
  drawCoralReef(ctx, world.corals, time);

  // The Deep Zone: a darker band across the bottom third, with a glowing
  // edge line and a label baked into the water itself.
  ctx.fillStyle = PALETTE.DEEP_TINT;
  ctx.fillRect(0, ARENA.DEEP_ZONE_TOP, ARENA.WIDTH, ARENA.HEIGHT - ARENA.DEEP_ZONE_TOP);
  ctx.strokeStyle = 'rgba(255, 217, 77, 0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 10]);
  ctx.beginPath();
  ctx.moveTo(0, ARENA.DEEP_ZONE_TOP);
  ctx.lineTo(ARENA.WIDTH, ARENA.DEEP_ZONE_TOP);
  ctx.stroke();
  ctx.setLineDash([]);

  // Deep-zone sweep: a warning band first (pulsing red), then the fast band
  // sweeping across the zone. Both are pure visuals — the danger is real
  // only while the band is active.
  const sweep = world.sweep;
  if (sweep.warnUntil > 0 && time < sweep.warnUntil) {
    const pulse = 0.26 + 0.12 * Math.sin(time * 10);
    ctx.fillStyle = `rgba(255, 46, 46, ${pulse})`;
    ctx.fillRect(0, ARENA.DEEP_ZONE_TOP, ARENA.WIDTH, ARENA.HEIGHT - ARENA.DEEP_ZONE_TOP);
    // A red edge line, so the warning reads even in a still frame.
    ctx.strokeStyle = `rgba(255, 46, 46, ${0.65 + 0.3 * Math.sin(time * 10)})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, ARENA.DEEP_ZONE_TOP);
    ctx.lineTo(ARENA.WIDTH, ARENA.DEEP_ZONE_TOP);
    ctx.stroke();
  } else if (sweep.activeUntil > 0 && time < sweep.activeUntil) {
    const total = SWEEP.ACTIVE_SECONDS;
    const done = 1 - (sweep.activeUntil - time) / total;
    const bandX = done * (ARENA.WIDTH + 240) - 120;
    const band = ctx.createLinearGradient(bandX - 110, 0, bandX + 110, 0);
    band.addColorStop(0, 'rgba(255, 46, 46, 0)');
    band.addColorStop(0.5, 'rgba(255, 46, 46, 0.4)');
    band.addColorStop(1, 'rgba(255, 46, 46, 0)');
    ctx.fillStyle = band;
    ctx.fillRect(bandX - 110, ARENA.DEEP_ZONE_TOP, 220, ARENA.HEIGHT - ARENA.DEEP_ZONE_TOP);
  }

  // Bubbles rising from the floor.
  for (const b of world.bubbles) drawBubble(ctx, b);
}

// Entities in draw order: telegraph ghosts, plankton, eels, player,
// particles, floating score text. The player is the only yellow-white
// object in the frame; threats are red-orange with dark outlines.
export function renderEntities(ctx, world, time) {
  for (const spot of world.pendingSpawns) drawTelegraphGhost(ctx, spot, time);
  for (const chain of world.chains) drawPlanktonChain(ctx, chain, time);
  for (const eel of world.eels) drawEmberEel(ctx, eel, time);
  // The fish is always drawn, even on the game-over frame: the cover is a
  // frozen moment of action, not an empty reef.
  const p = world.player;
  drawLanternfish(ctx, p.x, p.y, p.angle, 1, {
    flash: p.flash,
    invulnerable: time < p.invulnerableUntil,
    time,
  });
  for (const pt of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Floating score popups — the only canvas text in the game.
  for (const f of world.floats) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(6, 50, 74, 0.9)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
  // Death highlight: a frozen ring on the exact contact point.
  if (world.deathFlash && time < world.deathFlash.until) {
    const d = world.deathFlash;
    const pulse = 0.6 + 0.4 * Math.sin(time * 18);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 46, 46, ${pulse})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(d.x, d.y, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(d.x - 44, d.y);
    ctx.lineTo(d.x - 24, d.y);
    ctx.moveTo(d.x + 24, d.y);
    ctx.lineTo(d.x + 44, d.y);
    ctx.moveTo(d.x, d.y - 44);
    ctx.lineTo(d.x, d.y - 24);
    ctx.moveTo(d.x, d.y + 24);
    ctx.lineTo(d.x, d.y + 44);
    ctx.stroke();
    ctx.restore();
  }
}

// A soft vignette to hold the frame together, plus the trauma shake offset
// applied by the caller. Shake is visual only — it never moves a body.
export function renderVignette(ctx) {
  const v = ctx.createRadialGradient(640, 360, 320, 640, 360, 780);
  v.addColorStop(0, 'rgba(4, 40, 70, 0)');
  v.addColorStop(1, 'rgba(4, 40, 70, 0.28)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, ARENA.WIDTH, ARENA.HEIGHT);
}

export function shakeOffset(world, time) {
  if (world.shake <= 0) return { x: 0, y: 0 };
  const s = world.shake * world.shake;
  return {
    x: 12 * s * Math.sin(time * 47),
    y: 9 * s * Math.sin(time * 53 + 1.3),
  };
}

// Coral for one run: dark, low-contrast silhouettes hugging the edges so
// the bright middle stays clean for play. The player is the only bright
// yellow-white thing; coral never competes with it.
export function buildCorals(random) {
  const dark = ['#7a4a3a', '#5d3a5e', '#6b3a4a', '#4a5d6b'];
  const corals = [];
  const spots = [60, 150, 250, 1040, 1140, 1230];
  for (let i = 0; i < spots.length; i++) {
    corals.push({
      x: spots[i] + (random() - 0.5) * 40,
      y: ARENA.FLOOR_TOP + 8,
      height: 46 + random() * 60,
      lean: (random() - 0.5) * 0.3,
      color: dark[i % dark.length],
      alpha: 0.55,
      phase: random() * Math.PI * 2,
    });
  }
  return corals;
}
