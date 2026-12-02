// entities.js — entity state and per-frame updates: the player, eels,
// plankton chains, particles and floating score text. Collision results are
// reported as events on the world, so main.js decides what they mean.

import { ARENA, PLAYER, EEL, PLANKTON, SWEEP, tideSpec } from './config.js';
import { readMoveInput, consumeDash } from './input.js';

export function createWorld(random) {
  return {
    random: random || Math.random,
    time: 0,
    state: 'title',
    player: {
      x: ARENA.WIDTH / 2,
      y: ARENA.HEIGHT / 2,
      vx: 0,
      vy: 0,
      angle: 0,
      radius: PLAYER.RADIUS,
      lives: PLAYER.LIVES,
      invulnerableUntil: 0,
      dashUntil: 0,
      dashReadyAt: 0,
      dashTrail: 0,
      flash: 0,
    },
    eels: [],
    chains: [],
    particles: [],
    floats: [],
    bubbles: [],
    corals: [],
    tide: 1,
    tideSpawned: 0,
    tideQuota: 0,
    tideSpawnTimer: 0,
    tidePatternIndex: 0,
    tideStartTime: 0,
    nextTideAt: 0,
    tideBannerUntil: 0,
    tideBannerText: '',
    // Formations telegraph 600 ms before they arrive: ghost positions wait
    // here until their moment, so nothing ever spawns on top of the player.
    pendingSpawns: [],
    // The Deep Zone sweep: warning band, then a fast band, on a timer.
    sweep: { nextAt: 9, warnUntil: 0, activeUntil: 0 },
    shake: 0,
    slowUntil: 0,
    deathReason: '',
    deathFlash: null,
    events: [],
    stats: { bestChain: 0, eelsDodged: 0 },
  };
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function inDeepZone(y) {
  return y >= ARENA.DEEP_ZONE_TOP;
}

// A fresh eel head with a trailing chain of segment points. The head steers;
// the segments follow the point ahead of them, which is what makes the eel
// look like it swims instead of slides.
export function spawnEel(world, x, y, angle, fast, pattern) {
  const speed = (fast ? EEL.FAST_SPEED : EEL.BASE_SPEED) * tideSpec(world.tide).speed;
  const segments = [];
  for (let i = 0; i < EEL.SEGMENTS; i++) {
    segments.push({ x: x - Math.cos(angle) * i * EEL.SEGMENT_GAP, y: y - Math.sin(angle) * i * EEL.SEGMENT_GAP });
  }
  const eel = {
    segments,
    angle,
    speed,
    fast: !!fast,
    pattern: pattern || 'lanes',
    radius: EEL.HEAD_RADIUS,
    wiggle: world.random() * Math.PI * 2,
    // Graze rules: one award per eel, paid only after the player leaves
    // the danger band alive. Armed while inside, paid on a clean exit.
    grazeArmed: false,
    grazePaid: false,
    exiting: false,
    exitAt: world.time + 14 + world.random() * 6,
    turnBias: (world.random() - 0.5) * 0.6,
  };
  world.eels.push(eel);
  return eel;
}

// A plankton chain: dots laid along a gentle arc, joined by a visible line.
export function spawnPlanktonChain(world, count, cx, cy) {
  const dots = [];
  const arc = (world.random() - 0.5) * 1.2;
  const step = 34;
  for (let i = 0; i < count; i++) {
    const along = (i - (count - 1) / 2) * step;
    dots.push({
      x: clamp(cx + along, 30, ARENA.WIDTH - 30),
      y: clamp(cy + Math.sin(along * 0.01) * 26 + arc * along * 0.3, 110, ARENA.HEIGHT - 30),
      phase: world.random() * Math.PI * 2,
      taken: false,
    });
  }
  const chain = { dots, id: world.time + world.random() };
  world.chains.push(chain);
  return chain;
}

export function burstParticles(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = world.random() * Math.PI * 2;
    const v = speed * (0.4 + world.random() * 0.8);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.5 + world.random() * 0.4,
      maxLife: 0.9,
      size: 2 + world.random() * 4,
      color,
    });
  }
}

export function addFloatText(world, x, y, text, color) {
  world.floats.push({ x, y, text, color: color || '#ffffff', life: 1.1 });
}

// The player: keyboard velocity with acceleration and drag, or pointer
// steering toward the mouse. A dash is a short burst in the current swim
// direction; dashing through plankton still collects it, dashing through an
// eel still kills — there is no invulnerability cheat.
export function updatePlayer(world, input, dt) {
  const p = world.player;
  // Previous position, kept for swept dash collision: a dash must never
  // tunnel through an eel between two frames.
  p.prevX = p.x;
  p.prevY = p.y;
  const move = readMoveInput(input);
  if (move.kind === 'keys') {
    p.vx += move.x * PLAYER.ACCEL * dt;
    p.vy += move.y * PLAYER.ACCEL * dt;
  } else if (move.kind === 'pointer') {
    const dx = move.x - p.x;
    const dy = move.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 8) {
      const want = Math.min(PLAYER.MAX_SPEED, dist * 6);
      p.vx += ((dx / dist) * want - p.vx) * Math.min(1, dt * 10);
      p.vy += ((dy / dist) * want - p.vy) * Math.min(1, dt * 10);
    }
  }
  // Drag keeps the fish from sliding forever; the dash overrides it briefly.
  const drag = world.time < p.dashUntil ? 0.4 : 3.2;
  p.vx -= p.vx * drag * dt;
  p.vy -= p.vy * drag * dt;
  const speed = Math.hypot(p.vx, p.vy);
  const cap = world.time < p.dashUntil ? PLAYER.DASH_SPEED : PLAYER.MAX_SPEED;
  if (speed > cap) {
    p.vx = (p.vx / speed) * cap;
    p.vy = (p.vy / speed) * cap;
  }
  if (consumeDash(input) && world.time >= p.dashReadyAt && world.state === 'playing') {
    const dir = speed > 40 ? { x: p.vx / speed, y: p.vy / speed } : { x: Math.cos(p.angle), y: Math.sin(p.angle) };
    p.vx = dir.x * PLAYER.DASH_SPEED;
    p.vy = dir.y * PLAYER.DASH_SPEED;
    p.dashUntil = world.time + PLAYER.DASH_SECONDS;
    p.dashReadyAt = world.time + PLAYER.DASH_COOLDOWN_SECONDS;
    p.dashTrail = 0.25;
    world.events.push({ type: 'dash' });
    burstParticles(world, p.x, p.y, '#bfefff', 8, 120);
  }
  p.x = clamp(p.x + p.vx * dt, 24, ARENA.WIDTH - 24);
  p.y = clamp(p.y + p.vy * dt, 90, ARENA.HEIGHT - 24);
  if (speed > 20) p.angle = Math.atan2(p.vy, p.vx);
  if (p.dashTrail > 0) {
    p.dashTrail -= dt;
    world.particles.push({
      x: p.x, y: p.y, vx: 0, vy: 0,
      life: 0.3, maxLife: 0.3, size: 9, color: 'rgba(191, 239, 255, 0.7)',
    });
  }
  if (p.flash > 0) p.flash = Math.max(0, p.flash - dt * 3);
}

// Eels swim in a slow sine weave, biased to cross the arena. They despawn
// once they have crossed or their time is up, which is how a tide ends.
export function updateEels(world, dt) {
  const p = world.player;
  const sweepActive = world.time < world.sweep.activeUntil;
  for (let i = world.eels.length - 1; i >= 0; i--) {
    const eel = world.eels[i];
    eel.wiggle += dt * 3;
    const head = eel.segments[0];
    let speed = eel.speed;
    // During a deep-zone sweep, eels down in the zone move faster.
    if (sweepActive && head.y >= ARENA.DEEP_ZONE_TOP) speed *= SWEEP.EEL_SPEED_MULTIPLIER;
    if (eel.exiting) {
      // Tide over: swim straight off the nearest horizontal edge, fast.
      const dir = head.x < ARENA.WIDTH / 2 ? Math.PI : 0;
      eel.angle += (dir - eel.angle) * Math.min(1, dt * 3);
      speed *= 2;
    } else {
      // Steer gently toward the player's depth band without homing: the threat
      // is the pattern, not a heat-seeker.
      const steer = clamp((p.y - head.y) * 0.0009, -0.5, 0.5) + eel.turnBias * 0.2;
      eel.angle += (Math.sin(eel.wiggle) * 0.9 + steer) * EEL.TURN_RATE * dt * 0.4;
    }
    head.x += Math.cos(eel.angle) * speed * dt;
    head.y += Math.sin(eel.angle) * speed * dt;
    head.y = clamp(head.y, 100, ARENA.HEIGHT - 20);
    for (let s = 1; s < eel.segments.length; s++) {
      const prev = eel.segments[s - 1];
      const seg = eel.segments[s];
      const dx = prev.x - seg.x;
      const dy = prev.y - seg.y;
      const d = Math.hypot(dx, dy) || 1;
      seg.x = prev.x - (dx / d) * EEL.SEGMENT_GAP;
      seg.y = prev.y - (dy / d) * EEL.SEGMENT_GAP;
    }
    const out = head.x < -120 || head.x > ARENA.WIDTH + 120 || world.time > eel.exitAt;
    if (out) {
      world.eels.splice(i, 1);
      world.stats.eelsDodged += 1;
    }
  }
}

export function updatePlankton(world, dt) {
  for (let i = world.chains.length - 1; i >= 0; i--) {
    const chain = world.chains[i];
    if (chain.dots.every((d) => d.taken)) world.chains.splice(i, 1);
  }
}

export function updateParticles(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 1 - 2 * dt;
    pt.vy *= 1 - 2 * dt;
    if (pt.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floats.length - 1; i >= 0; i--) {
    const f = world.floats[i];
    f.life -= dt;
    f.y -= 34 * dt;
    if (f.life <= 0) world.floats.splice(i, 1);
  }
}

// Ambient bubbles rising from the floor, recycled forever.
export function updateBubbles(world, dt) {
  while (world.bubbles.length < 14) {
    world.bubbles.push({
      x: 40 + world.random() * (ARENA.WIDTH - 80),
      y: ARENA.HEIGHT + world.random() * 60,
      r: 2 + world.random() * 5,
      speed: 22 + world.random() * 30,
    });
  }
  for (const b of world.bubbles) {
    b.y -= b.speed * dt;
    b.x += Math.sin(world.time * 2 + b.r * 5) * 8 * dt;
    if (b.y < -12) {
      b.y = ARENA.HEIGHT + 10;
      b.x = 40 + world.random() * (ARENA.WIDTH - 80);
    }
  }
}

// Collisions, run after movement each tick. The player hurtbox is ~40% of
// the visible sprite, eel collision is segmented circles along the body, and
// a dash is swept: five samples along the dash path, so a fast dash cannot
// tunnel through an eel between frames. A graze pays once per eel, only
// after the player enters the danger band and leaves it alive.
export function checkCollisions(world) {
  const p = world.player;
  // Swept path: the line the fish travelled this tick, sampled five times.
  const path = [];
  const steps = 5;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    path.push({
      x: (p.prevX ?? p.x) + (p.x - (p.prevX ?? p.x)) * t,
      y: (p.prevY ?? p.y) + (p.y - (p.prevY ?? p.y)) * t,
    });
  }
  const hurtR = PLAYER.RADIUS * 0.5;
  const invulnerable = world.time < p.invulnerableUntil;
  if (!invulnerable && world.state === 'playing') {
    for (const eel of world.eels) {
      for (let s = 0; s < eel.segments.length; s += 2) {
        const seg = eel.segments[s];
        const segR = eel.radius * (s === 0 ? 0.95 : 0.7);
        for (const pt of path) {
          if (Math.hypot(seg.x - pt.x, seg.y - pt.y) < segR + hurtR) {
            world.events.push({
              type: 'death', eel,
              contact: { x: seg.x, y: seg.y },
            });
            return;
          }
        }
      }
      // Graze: arm while inside the danger band, pay on a clean exit.
      const head = eel.segments[0];
      const d = Math.hypot(head.x - p.x, head.y - p.y);
      const band = eel.radius + hurtR + 26;
      if (!eel.grazePaid && d < band) eel.grazeArmed = true;
      if (eel.grazeArmed && !eel.grazePaid && d > band + 60) {
        eel.grazePaid = true;
        eel.grazeArmed = false;
        world.events.push({ type: 'nearMiss', x: p.x, y: p.y - 30 });
      }
    }
  }
  if (world.state === 'playing') {
    for (const chain of world.chains) {
      for (const d of chain.dots) {
        if (d.taken) continue;
        const bobY = d.y + Math.sin(world.time * 3 + d.phase) * 3;
        if (Math.hypot(d.x - p.x, bobY - p.y) < PLANKTON.RADIUS + p.radius * 0.8) {
          d.taken = true;
          world.events.push({ type: 'pickup', x: d.x, y: bobY, deep: inDeepZone(d.y) });
        }
      }
    }
  }
}

// Losing a life breaks the combo and clears eels near the player, so the
// respawn is a second chance, not a second death on the same frame. The
// death banner names the pattern and the contact, and the frame freezes on
// the exact contact point.
export function applyDeath(world, eel, contact) {
  const p = world.player;
  p.lives -= 1;
  p.flash = 1;
  world.shake = 1;
  world.slowUntil = world.time + 0.6;
  const patternName = (eel.pattern || 'lanes').toUpperCase();
  world.deathReason = `${patternName} EEL — BODY CONTACT — TIDE ${world.tide}`;
  world.deathFlash = {
    x: contact ? contact.x : p.x,
    y: contact ? contact.y : p.y,
    until: world.time + 0.9,
  };
  burstParticles(world, p.x, p.y, '#ffb62e', 26, 260);
  burstParticles(world, p.x, p.y, '#ff5d3d', 16, 180);
  for (let i = world.eels.length - 1; i >= 0; i--) {
    const head = world.eels[i].segments[0];
    if (Math.hypot(head.x - p.x, head.y - p.y) < 260) world.eels.splice(i, 1);
  }
  if (p.lives > 0) {
    p.x = ARENA.WIDTH / 2;
    p.y = ARENA.HEIGHT / 2 - 60;
    p.vx = 0;
    p.vy = 0;
    p.invulnerableUntil = world.time + PLAYER.INVULNERABLE_SECONDS;
    p.dashReadyAt = world.time;
  }
}

// Density budget: eels plus uncollected plankton only. Particles never
// count — a burst of sparks is not a game.
export function liveEntityCount(world) {
  let n = world.eels.length;
  for (const chain of world.chains) n += chain.dots.filter((d) => !d.taken).length;
  return n;
}
