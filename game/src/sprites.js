// sprites.js — all art is procedural canvas vector work. No image files, no
// fonts loaded from anywhere: every creature is drawn from paths, so the game
// has zero assets and nothing to fetch.

import { PALETTE } from './config.js';

// The player: a round yellow lanternfish with a glowing lure on a stalk.
// Drawn facing +x; callers rotate the context to the swim direction.
export function drawLanternfish(ctx, x, y, angle, scale, opts = {}) {
  const flash = opts.flash || 0;
  const invulnerable = opts.invulnerable || false;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  if (invulnerable) ctx.globalAlpha = 0.45 + 0.35 * Math.sin(opts.time * 14);

  // Glow behind the body so the player reads at any size.
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 58);
  glow.addColorStop(0, 'rgba(255, 243, 176, 0.55)');
  glow.addColorStop(1, 'rgba(255, 243, 176, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.fill();

  // Tail fin, wagging with the swim.
  const wag = Math.sin((opts.time || 0) * 10) * 5;
  ctx.fillStyle = PALETTE.FISH_FIN;
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.lineTo(-44, -16 + wag);
  ctx.lineTo(-40, 0);
  ctx.lineTo(-44, 16 + wag);
  ctx.closePath();
  ctx.fill();

  // Body: fat ellipse, darker back, pale belly.
  ctx.fillStyle = PALETTE.FISH_BODY;
  ctx.beginPath();
  ctx.ellipse(0, 0, 32, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.FISH_BELLY;
  ctx.beginPath();
  ctx.ellipse(2, 8, 24, 11, 0, 0, Math.PI);
  ctx.fill();

  // Back fin and belly fin.
  ctx.fillStyle = PALETTE.FISH_FIN;
  ctx.beginPath();
  ctx.moveTo(-6, -20);
  ctx.lineTo(6, -30);
  ctx.lineTo(14, -18);
  ctx.closePath();
  ctx.fill();

  // Big eye, always looking where the fish is going.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(16, -7, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#10202e';
  ctx.beginPath();
  ctx.arc(19, -7, 4, 0, Math.PI * 2);
  ctx.fill();

  // The lantern lure: a stalk over the head with a glowing bulb.
  ctx.strokeStyle = '#7a4d12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(8, -18);
  ctx.quadraticCurveTo(20, -34, 30, -30);
  ctx.stroke();
  const bulb = ctx.createRadialGradient(30, -30, 1, 30, -30, 14);
  bulb.addColorStop(0, '#ffffff');
  bulb.addColorStop(0.5, PALETTE.LURE_GLOW);
  bulb.addColorStop(1, 'rgba(255, 243, 176, 0)');
  ctx.fillStyle = bulb;
  ctx.beginPath();
  ctx.arc(30, -30, 13, 0, Math.PI * 2);
  ctx.fill();

  // Hit flash: a white wash over the body for one frame.
  if (flash > 0) {
    ctx.globalAlpha = flash;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// The threat: a long red ember eel, drawn as a chain of shrinking segments
// behind a fanged head with glowing eyes. Red on teal is the highest
// contrast pairing in the lagoon, so the nearest eel is always obvious.
export function drawEmberEel(ctx, eel, time) {
  const segs = eel.segments;
  ctx.save();
  // Tail first so the head draws on top.
  for (let i = segs.length - 1; i >= 0; i--) {
    const s = segs[i];
    const t = i / segs.length;
    const r = eel.radius * (1 - t * 0.55);
    ctx.fillStyle = i % 2 === 0 ? PALETTE.EEL_BODY : PALETTE.EEL_BELLY;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
    ctx.fill();
    // Ember spots along the back.
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255, 233, 77, 0.85)';
      ctx.beginPath();
      ctx.arc(s.x, s.y - r * 0.4, Math.max(2, r * 0.22), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Head, angled along the swim direction, with a glow.
  const head = segs[0];
  const glow = ctx.createRadialGradient(head.x, head.y, 2, head.x, head.y, 46);
  glow.addColorStop(0, 'rgba(255, 80, 40, 0.5)');
  glow.addColorStop(1, 'rgba(255, 80, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(head.x, head.y, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(eel.angle);
  ctx.fillStyle = PALETTE.EEL_BODY;
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  // Open jaw.
  ctx.fillStyle = '#7a0f08';
  ctx.beginPath();
  ctx.moveTo(12, 2);
  ctx.lineTo(30, 8);
  ctx.lineTo(12, 12);
  ctx.closePath();
  ctx.fill();
  // Fangs.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(18, 4);
  ctx.lineTo(22, 10);
  ctx.lineTo(24, 4);
  ctx.closePath();
  ctx.fill();
  // Glowing eyes, both sides of the head.
  ctx.fillStyle = PALETTE.EEL_EYE;
  ctx.beginPath();
  ctx.arc(8, -10, 5, 0, Math.PI * 2);
  ctx.arc(8, 10, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#10202e';
  ctx.beginPath();
  ctx.arc(10, -10, 2.4, 0, Math.PI * 2);
  ctx.arc(10, 10, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

// A plankton chain: glowing dots joined by a visible line, so the chain
// reads at 250 px where lone dots would vanish. The line is the collectable.
export function drawPlanktonChain(ctx, chain, time) {
  const dots = chain.dots;
  if (dots.length === 0) return;
  ctx.save();
  // Connecting thread, pulsing gently.
  ctx.strokeStyle = 'rgba(125, 255, 212, 0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  dots.forEach((d, i) => {
    if (i === 0) ctx.moveTo(d.x, d.y);
    else ctx.lineTo(d.x, d.y);
  });
  ctx.stroke();
  for (const d of dots) {
    if (d.taken) continue;
    const bob = Math.sin(time * 3 + d.phase) * 3;
    const glow = ctx.createRadialGradient(d.x, d.y + bob, 1, d.x, d.y + bob, 24);
    glow.addColorStop(0, 'rgba(234, 255, 251, 0.95)');
    glow.addColorStop(0.4, 'rgba(125, 255, 212, 0.55)');
    glow.addColorStop(1, 'rgba(125, 255, 212, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(d.x, d.y + bob, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.PLANKTON_CORE;
    ctx.beginPath();
    ctx.arc(d.x, d.y + bob, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Coral silhouettes along the floor and edges: branching fans in sunset
// colours. Static per run, drawn behind everything that moves.
export function drawCoralReef(ctx, corals, time) {
  ctx.save();
  for (const c of corals) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.lean);
    ctx.fillStyle = c.color;
    ctx.globalAlpha = c.alpha;
    // A fan of three branches, swaying almost imperceptibly.
    const sway = Math.sin(time * 0.6 + c.phase) * 0.03;
    ctx.rotate(sway);
    for (let b = -1; b <= 1; b++) {
      ctx.save();
      ctx.rotate(b * 0.45);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(6, -c.height * 0.5, 0, -c.height);
      ctx.quadraticCurveTo(-6, -c.height * 0.5, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    // Polyp dots on the branches.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    for (let p = 0; p < 3; p++) {
      ctx.beginPath();
      ctx.arc((p - 1) * 7, -c.height * (0.35 + p * 0.2), 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

// A single rising bubble: a bright ring with a highlight dot.
export function drawBubble(ctx, b) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.beginPath();
  ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// A telegraphed spawn: a pulsing red ghost outline where an eel will
// arrive in 600 ms. The warning is the fairness: nothing spawns unseen.
export function drawTelegraphGhost(ctx, spot, time) {
  const pulse = 0.45 + 0.3 * Math.sin(time * 16);
  ctx.save();
  ctx.translate(spot.x, spot.y);
  ctx.rotate(spot.angle);
  ctx.strokeStyle = `rgba(255, 46, 46, ${pulse})`;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.ellipse(0, 0, 30, 20, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(-70, 0);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = `rgba(255, 46, 46, ${pulse})`;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', 0, 5);
  ctx.restore();
}

// A small lanternfish glyph for the lives HUD, drawn on a tiny canvas.
export function drawLanternIcon(ctx, x, y, scale, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = lit ? 1 : 0.25;
  ctx.fillStyle = lit ? PALETTE.FISH_BODY : '#5a6b76';
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-13, 0);
  ctx.lineTo(-22, -8);
  ctx.lineTo(-22, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = lit ? '#ffffff' : '#5a6b76';
  ctx.beginPath();
  ctx.arc(7, -3, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
