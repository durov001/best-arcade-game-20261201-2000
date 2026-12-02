// shots.js — deterministic posed states for the four screenshots ONLY.
// Every pose builds a real world with the real spawn and draw code and a
// fixed seed, then the real renderer draws it. Nothing here affects normal
// play: main.js calls a pose only when the URL carries ?shot=N.

import { ARENA, seededRandom } from './config.js';
import { createWorld, spawnEel, spawnPlanktonChain, addFloatText } from './entities.js';
import { buildCorals } from './render.js';

// A posed world: corals, bubbles and a ticking clock, ready for a pose to
// fill with eels and chains. The seed fixes every random choice.
function posedWorld(seed) {
  const random = seededRandom(seed);
  const world = createWorld(random);
  world.corals = buildCorals(random);
  world.time = 12;
  for (let i = 0; i < 14; i++) {
    world.bubbles.push({
      x: 60 + random() * (ARENA.WIDTH - 120),
      y: 80 + random() * (ARENA.HEIGHT - 160),
      r: 2 + random() * 5,
      speed: 24,
    });
  }
  return world;
}

function placePlayer(world, x, y, angle) {
  world.player.x = x;
  world.player.y = y;
  world.player.angle = angle;
  world.player.vx = 0;
  world.player.vy = 0;
}

// Shot 1 — the cover: the game-over moment on Tide 8. Frozen action is
// still visible mid-frame (fish, eels, plankton chains), the full HUD is
// retained with 0 lives, and the overlay carries GAME OVER, the final
// score, the death reason and the restart prompt. The fish sits left of
// the centred overlay text block so it is never hidden behind the final
// score, with the death ring on the exact contact point.
export function poseGameOverShot(score) {
  const world = posedWorld(11);
  world.state = 'gameover';
  world.tide = 8;
  world.player.lives = 0;
  placePlayer(world, 300, 410, 0.15);
  world.deathReason = 'SPIRAL EEL — BODY CONTACT — TIDE 8';
  world.deathFlash = { x: 300, y: 410, until: 99 };
  // A spiral curling around the frozen fish, plus a ring crossing behind.
  const ring = seededRandom(21);
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI * 0.25 + i * 0.35;
    spawnEel(world, 300 - Math.cos(a) * i * 90, 410 - Math.sin(a) * i * 70, a + 0.6, i === 0, 'spiral');
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.8;
    spawnEel(world, 640 + Math.cos(a) * 420, 320 + Math.sin(a) * 200, Math.atan2(320 - (320 + Math.sin(a) * 200), 640 - (640 + Math.cos(a) * 420)), false, 'ring');
  }
  spawnPlanktonChain(world, 5, 420, 250);
  spawnPlanktonChain(world, 5, 880, 560);
  spawnPlanktonChain(world, 4, 300, 560);
  score.value = 28400;
  score.best = 31200;
  score.chain = 0;
  score.bestChain = 9;
  score.nearMisses = 14;
  score.chainTimer = 0;
  return world;
}

// Shot 2 — the title screen: Tide 1 posed behind the start overlay, HUD
// at zero values, the one-line rule front and centre.
export function poseTitleShot(score) {
  const world = posedWorld(22);
  world.state = 'title';
  world.tide = 1;
  world.player.lives = 3;
  placePlayer(world, 640, 380, 0.2);
  spawnEel(world, 220, 240, 0.3, false, 'lanes');
  spawnEel(world, 1060, 300, Math.PI - 0.2, false, 'lanes');
  spawnPlanktonChain(world, 3, 480, 300);
  spawnPlanktonChain(world, 3, 820, 420);
  score.value = 0;
  score.best = 31200;
  score.chain = 0;
  score.bestChain = 0;
  score.nearMisses = 0;
  score.chainTimer = 0;
  return world;
}

// Shot 3 — mid-tide dense gameplay on Tide 4: the fish mid-chain-collect,
// eels in a spiral, chain x6, full lives, the deep zone tinted below.
export function poseMidTideShot(score) {
  const world = posedWorld(33);
  world.state = 'playing';
  world.tide = 4;
  world.player.lives = 3;
  placePlayer(world, 620, 300, 0.15);
  for (let i = 0; i < 3; i++) {
    const a = Math.PI * 0.75 + i * 0.35;
    spawnEel(world, 980 - Math.cos(a) * i * 90, 220 - Math.sin(a) * i * 70, a, i === 2, 'spiral');
  }
  spawnEel(world, 180, 200, 0.1, false, 'lanes');
  spawnEel(world, 1100, 420, Math.PI + 0.1, false, 'lanes');
  spawnEel(world, 300, 560, -0.2, true, 'lanes');
  spawnPlanktonChain(world, 5, 660, 320);
  spawnPlanktonChain(world, 5, 420, 520);
  spawnPlanktonChain(world, 4, 900, 200);
  addFloatText(world, 700, 260, '+60', '#7dffd4');
  score.value = 12450;
  score.best = 31200;
  score.chain = 6;
  score.bestChain = 6;
  score.chainTimer = 2.1;
  score.nearMisses = 5;
  return world;
}

// Shot 4 — the late-tide deep-zone risk moment on Tide 8: the fish is
// down in the deep zone collecting a chain, a sweep warning band is lit,
// an eel closes from the right, open water above is the escape route, and
// a near-miss "+200" hangs in the frame.
export function poseDeepZoneShot(score) {
  const world = posedWorld(44);
  world.state = 'playing';
  world.tide = 8;
  world.player.lives = 2;
  placePlayer(world, 480, 590, 0.1);
  // The sweep is warning: the band is lit, the fast band has not arrived.
  world.sweep.warnUntil = world.time + 1.5;
  world.sweep.activeUntil = world.time + 3.5;
  world.sweep.nextAt = world.time + 12;
  spawnEel(world, 900, 580, Math.PI - 0.15, true, 'spiral');
  spawnEel(world, 1020, 300, Math.PI + 0.2, false, 'lanes');
  spawnEel(world, 220, 240, 0.2, false, 'ring');
  spawnEel(world, 760, 180, Math.PI - 0.4, false, 'lanes');
  spawnPlanktonChain(world, 6, 560, 600);
  spawnPlanktonChain(world, 5, 900, 420);
  spawnPlanktonChain(world, 4, 320, 380);
  addFloatText(world, 560, 520, '+200 NEAR MISS', '#ffd94d');
  addFloatText(world, 620, 560, '+80', '#7dffd4');
  score.value = 24600;
  score.best = 31200;
  score.chain = 9;
  score.bestChain = 9;
  score.chainTimer = 2.4;
  score.nearMisses = 14;
  return world;
}

// Shot number (1-4) to pose function. Anything else is not a pose.
export const SHOT_POSES = {
  1: poseGameOverShot,
  2: poseTitleShot,
  3: poseMidTideShot,
  4: poseDeepZoneShot,
};
