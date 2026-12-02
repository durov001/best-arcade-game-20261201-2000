// waves.js — the tide director. A tide is fully defined: 20 seconds of
// scheduled spawns, every eel gone by second 24, a 1.2 s clear banner, then
// the next tide. Every formation is telegraphed 600 ms before it arrives —
// a ghost outline first, the eel second — and no two spawns overlap.

import { ARENA, SWEEP, TIMING, tideSpec } from './config.js';
import { spawnEel, spawnPlanktonChain, liveEntityCount } from './entities.js';

export function startTide(world, tide) {
  const spec = tideSpec(tide);
  world.tide = tide;
  world.tideQuota = spec.eels;
  world.tideSpawned = 0;
  world.tideStartTime = world.time;
  world.nextTideAt = 0;
  // Formations arrive on a schedule across the 20 s window: groups of up to
  // three, evenly spaced, so the tide escalates instead of dumping at once.
  const groups = Math.max(1, Math.ceil(spec.eels / 3));
  world.tideSpawnTimer = 0.4;
  world.tideSpawnInterval = TIMING.TIDE_SPAWN_SECONDS / groups;
  world.tidePatternIndex = 0;
  world.tideBannerText = `TIDE ${tide} — ${patternName(spec.patterns[0])}`;
  world.tideBannerUntil = world.time + TIMING.TIDE_BANNER_SECONDS;
  world.events.push({ type: 'tideStart', tide });
  // Fresh chains at the start of every tide, so there is always something
  // to chase while the first eels swim in.
  spawnPlanktonChain(world, spec.chain, 320 + world.random() * 640, 260 + world.random() * 220);
  spawnPlanktonChain(world, spec.chain, 200 + world.random() * 880, 180 + world.random() * 200);
}

function patternName(pattern) {
  if (pattern === 'ring') return 'EEL RING';
  if (pattern === 'spiral') return 'EEL SPIRAL';
  return 'EEL LANES';
}

// The director runs every tick while playing. It schedules formations, fires
// telegraphed spawns, runs the deep-zone sweep timer, and closes the tide.
export function updateWaves(world, dt) {
  const spec = tideSpec(world.tide);
  const tideAge = world.time - world.tideStartTime;

  // A tide that was cleared waits out its 1.2 s banner, then the next starts.
  if (world.nextTideAt > 0) {
    if (world.time >= world.nextTideAt) {
      world.nextTideAt = 0;
      startTide(world, world.tide + 1);
    }
    return;
  }

  // Schedule formations across the 20 s spawn window.
  if (world.tideSpawned < world.tideQuota && tideAge < TIMING.TIDE_SPAWN_SECONDS) {
    world.tideSpawnTimer -= dt;
    if (world.tideSpawnTimer <= 0) {
      const pattern = spec.patterns[world.tidePatternIndex % spec.patterns.length];
      world.tidePatternIndex += 1;
      const spots = formationSpots(world, spec, pattern);
      // Telegraph: ghost outlines appear now; the eels arrive 600 ms later.
      for (const spot of spots) {
        world.pendingSpawns.push({ ...spot, pattern, at: world.time + TIMING.TELEGRAPH_SECONDS });
      }
      world.tideSpawned += spots.length;
      world.tideSpawnTimer = world.tideSpawnInterval;
    }
  }

  // Fire telegraphed spawns whose moment has come.
  for (let i = world.pendingSpawns.length - 1; i >= 0; i--) {
    const pending = world.pendingSpawns[i];
    if (world.time >= pending.at) {
      spawnEel(world, pending.x, pending.y, pending.angle, pending.fast, pending.pattern);
      world.pendingSpawns.splice(i, 1);
    }
  }

  // Deep-zone sweep: a warning band, then a fast band, on a timer.
  updateSweep(world);

  // Past second 24 every remaining eel swims off the edge; the tide is over.
  if (tideAge >= TIMING.TIDE_MAX_SECONDS) {
    for (const eel of world.eels) eel.exiting = true;
  }

  // Density floor: from tide 2, keep at least 8 hazards or collectibles
  // visible — particles never count toward it.
  if (world.tide >= 2 && liveEntityCount(world) < 8 && world.chains.length < 4) {
    spawnPlanktonChain(world, spec.chain, 160 + world.random() * 960, 170 + world.random() * 380);
  }

  if (tideCleared(world, tideAge)) {
    const bonus = 100 * world.tide;
    world.events.push({ type: 'tideClear', bonus, tide: world.tide });
    world.tideBannerText = `TIDE ${world.tide} CLEAR — BONUS +${bonus}`;
    world.tideBannerUntil = world.time + TIMING.TIDE_CLEAR_PAUSE_SECONDS;
    world.nextTideAt = world.time + TIMING.TIDE_CLEAR_PAUSE_SECONDS;
  }
}

function updateSweep(world) {
  const sweep = world.sweep;
  if (world.time >= sweep.nextAt && sweep.warnUntil === 0 && sweep.activeUntil === 0) {
    sweep.warnUntil = world.time + SWEEP.WARN_SECONDS;
    sweep.activeUntil = world.time + SWEEP.WARN_SECONDS + SWEEP.ACTIVE_SECONDS;
    sweep.nextAt = world.time + SWEEP.PERIOD_MIN + world.random() * (SWEEP.PERIOD_MAX - SWEEP.PERIOD_MIN);
  }
  if (sweep.warnUntil > 0 && world.time >= sweep.warnUntil && world.time >= sweep.activeUntil) {
    sweep.warnUntil = 0;
    sweep.activeUntil = 0;
  }
}

// A tide is cleared when its 20 s window has passed, every eel has spawned,
// and no eel is left in the lagoon.
export function tideCleared(world, tideAge) {
  const age = tideAge === undefined ? world.time - world.tideStartTime : tideAge;
  return age >= TIMING.TIDE_SPAWN_SECONDS
    && world.tideSpawned >= world.tideQuota
    && world.pendingSpawns.length === 0
    && world.eels.length === 0;
}

// Formation geometry only — positions, never spawns. Spots are spaced so
// formations never overlap each other and always leave a route through.
function formationSpots(world, spec, pattern) {
  if (pattern === 'ring') return ringSpots(world, spec);
  if (pattern === 'spiral') return spiralSpots(world, spec);
  return laneSpots(world, spec);
}

// Eels cross in parallel lanes from alternating sides, at staggered depths
// with at least 150 px between lanes: a route always stays open.
export function tidePatternLanes(world, spec) {
  return laneSpots(world, spec);
}

function laneSpots(world, spec) {
  const count = Math.min(3, spec.eels - world.tideSpawned);
  const spots = [];
  for (let i = 0; i < count; i++) {
    const n = world.tideSpawned + i;
    const fromLeft = n % 2 === 0;
    const y = 140 + ((n * 173 + i * 211) % 440);
    spots.push({
      x: fromLeft ? -60 : ARENA.WIDTH + 60,
      y,
      angle: fromLeft ? 0 : Math.PI,
      fast: n < spec.fastEels,
    });
  }
  return spots;
}

// Eels enter from four edges toward the centre, forming a closing ring.
// The gaps between entry points are the escape routes.
export function tidePatternRing(world, spec) {
  return ringSpots(world, spec);
}

function ringSpots(world, spec) {
  const count = Math.min(4, spec.eels - world.tideSpawned);
  const cx = ARENA.WIDTH / 2;
  const cy = ARENA.HEIGHT / 2 - 40;
  const spots = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + world.tide * 0.4;
    const x = cx + Math.cos(a) * 560;
    const y = cy + Math.sin(a) * 300;
    spots.push({
      x, y,
      angle: Math.atan2(cy - y, cx - x),
      fast: world.tideSpawned + i < spec.fastEels,
    });
  }
  return spots;
}

// Eels spiral in from one corner, each offset along the same curl, so the
// formation reads as a single turning ribbon with a clear inside lane.
export function tidePatternSpiral(world, spec) {
  return spiralSpots(world, spec);
}

function spiralSpots(world, spec) {
  const count = Math.min(3, spec.eels - world.tideSpawned);
  const corner = world.tide % 2 === 0;
  const ox = corner ? ARENA.WIDTH + 60 : -60;
  const oy = corner ? 120 : ARENA.HEIGHT - 60;
  const spots = [];
  for (let i = 0; i < count; i++) {
    const a = (corner ? Math.PI * 0.75 : -Math.PI * 0.25) + i * 0.35;
    spots.push({
      x: ox - Math.cos(a) * i * 90,
      y: oy - Math.sin(a) * i * 70,
      angle: a,
      fast: world.tideSpawned + i < spec.fastEels,
    });
  }
  return spots;
}
