// main.js — boot, the fixed-timestep loop, and the state machine.
// States: title → playing → dying → gameover, plus paused on top of
// playing. Transitions live here and nowhere else; waves.js schedules
// formations, scoring.js owns points, render.js only draws.

import { ARENA, TIMING, PLAYER } from './config.js';
import { createInput, isStartPressed, isRestartPressed, isPausePressed, isMutePressed, endFrameInput } from './input.js';
import {
  createWorld, updatePlayer, updateEels, updatePlankton, updateParticles,
  updateBubbles, checkCollisions, applyDeath, inDeepZone,
} from './entities.js';
import { startTide, updateWaves } from './waves.js';
import {
  createScore, awardPickup, awardNearMiss, breakCombo, tickChain,
  saveBest,
} from './scoring.js';
import {
  createHud, drawScoreHud, drawLivesHud, drawTideHud, drawDashHud,
  showTideBanner, showDeathReason, showGameOver, hideGameOver,
  showTitle, hideTitle, showPause,
} from './hud.js';
import {
  createAudio, ensureAudio, playPickupBlip, playChainRise, playNearMissTick,
  playDashWhoosh, playDeathThud, playTideHorn, playClick, toggleMute,
} from './audio.js';
import { renderLagoon, renderEntities, renderVignette, shakeOffset, buildCorals } from './render.js';
import { SHOT_POSES } from './shots.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const input = createInput(canvas);
const hud = createHud();
const audio = createAudio();
let world = createWorld();
let score = createScore();
let paused = false;
let dyingUntil = 0;
let shotMode = 0;

// Every transition goes through here, so the overlays and the simulation
// can never disagree about which state the game is in.
export function setState(next) {
  world.state = next;
  if (next === 'title') showTitle(hud);
  else hideTitle(hud);
  if (next === 'gameover') showGameOver(hud, score, world.tide, world.deathReason);
  else hideGameOver(hud);
  showPause(hud, false);
  paused = false;
}

export function startGame() {
  world = createWorld();
  world.corals = buildCorals(world.random);
  score = createScore();
  ensureAudio(audio);
  playClick(audio);
  startTide(world, 1);
  setState('playing');
  drawScoreHud(hud, score);
  drawLivesHud(hud, world.player.lives);
  drawTideHud(hud, 1, 0);
}

// Instant restart from any state — including mid-death-sequence. R or a
// click interrupts the 0.6 s slow-mo and dives straight back in.
export function restartInstantly() {
  startGame();
}

export function endGame() {
  saveBest(score);
  setState('gameover');
}

// One fixed logic tick. Rendering is separate and runs every animation
// frame; the simulation only ever advances in 60 Hz steps.
function tick(dt) {
  world.time += dt;
  input.time = world.time;
  if (world.state === 'playing' && !paused) {
    updatePlayer(world, input, dt);
    updateEels(world, dt);
    updatePlankton(world, dt);
    updateParticles(world, dt);
    updateBubbles(world, dt);
    updateWaves(world, dt);
    checkCollisions(world);
    tickChain(score, dt);
    if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 1.4);
    drainEvents();
    const dashReady = world.time >= world.player.dashReadyAt;
    const dashFrac = dashReady ? 1 : 1 - (world.player.dashReadyAt - world.time) / PLAYER.DASH_COOLDOWN_SECONDS;
    drawScoreHud(hud, score);
    drawLivesHud(hud, world.player.lives);
    drawTideHud(hud, world.tide, world.eels.length + world.pendingSpawns.length);
    drawDashHud(hud, dashReady, dashFrac);
  } else if (world.state === 'dying') {
    updateParticles(world, dt);
    updateBubbles(world, dt);
    if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 1.4);
    if (world.time >= dyingUntil) {
      if (world.player.lives <= 0) endGame();
      else setState('playing');
    }
  } else {
    // Title and game-over frames still breathe: bubbles rise, eels drift.
    updateEels(world, dt);
    updateParticles(world, dt);
    updateBubbles(world, dt);
  }
}

// Events the simulation raised this tick: pickups, grazes, dashes, deaths,
// tide starts and tide clears. Sound and score live here, not in entities.
function drainEvents() {
  for (const event of world.events) {
    if (event.type === 'pickup') {
      const result = awardPickup(score, event.deep);
      addFloat(event.x, event.y, `+${result.points}`, event.deep ? '#ffd94d' : '#7dffd4');
      playPickupBlip(audio, score.chain);
      if (result.bonus > 0) {
        addFloat(event.x, event.y - 30, `CHAIN x${result.chain}! +${result.bonus}`, '#ffd94d');
        playChainRise(audio, score.chain);
        showTideBanner(hud, `CHAIN x${result.chain}!`);
      }
    } else if (event.type === 'nearMiss') {
      const points = awardNearMiss(score, world.tide);
      addFloat(event.x, event.y, `+${points} NEAR MISS`, '#ffd94d');
      playNearMissTick(audio);
    } else if (event.type === 'dash') {
      playDashWhoosh(audio);
    } else if (event.type === 'death') {
      breakCombo(score);
      applyDeath(world, event.eel, event.contact);
      playDeathThud(audio);
      showDeathReason(hud, world.deathReason);
      world.state = 'dying';
      dyingUntil = world.time + TIMING.DEATH_SLOW_SECONDS;
    } else if (event.type === 'tideStart') {
      showTideBanner(hud, world.tideBannerText);
      playTideHorn(audio);
    } else if (event.type === 'tideClear') {
      score.value += event.bonus;
      showTideBanner(hud, `TIDE ${event.tide} CLEAR — BONUS +${event.bonus}`);
      playTideHorn(audio);
    }
  }
  world.events.length = 0;
}

function addFloat(x, y, text, color) {
  world.floats.push({ x, y, text, color, life: 1.1 });
}

function render() {
  ctx.save();
  const off = shakeOffset(world, world.time);
  ctx.translate(off.x, off.y);
  renderLagoon(ctx, world, world.time);
  renderEntities(ctx, world, world.time);
  renderVignette(ctx);
  ctx.restore();
}

// Fixed timestep: the accumulator never lets the simulation run faster than
// real time, and a slow frame never spirals into a catch-up backlog.
let last = performance.now();
let accumulator = 0;
function gameLoop(now) {
  const frameDt = Math.min(0.1, (now - last) / 1000);
  last = now;
  // Death slow-mo: the world runs at quarter speed for 0.6 s, then resumes.
  const slow = world.state === 'dying' || world.time < world.slowUntil ? 0.25 : 1;
  accumulator += frameDt * slow;
  let steps = 0;
  while (accumulator >= TIMING.FIXED_DT && steps < 5) {
    tick(TIMING.FIXED_DT);
    accumulator -= TIMING.FIXED_DT;
    steps += 1;
  }
  if (steps === 5) accumulator = 0;

  // Edge inputs, read once per frame and applied the same frame.
  if (isMutePressed(input)) toggleMute(audio);
  if (world.state === 'title' && isStartPressed(input)) {
    startGame();
  } else if (world.state === 'gameover' && isRestartPressed(input)) {
    restartInstantly();
  } else if (world.state === 'dying' && isRestartPressed(input)) {
    restartInstantly();
  } else if (world.state === 'playing' && isPausePressed(input)) {
    paused = !paused;
    showPause(hud, paused);
  } else if (world.state === 'playing' && isRestartPressed(input)) {
    restartInstantly();
  }
  endFrameInput(input);
  render();
  requestAnimationFrame(gameLoop);
}

// A posed screenshot: a fixed world, one rendered frame, no loop. The pose
// is built by the real spawn code and drawn by the real renderer.
function poseShot(n) {
  const pose = SHOT_POSES[n];
  if (!pose) return false;
  world = pose(score);
  shotMode = n;
  drawScoreHud(hud, score);
  drawLivesHud(hud, world.player.lives);
  drawTideHud(hud, world.tide, world.eels.length);
  drawDashHud(hud, true, 1);
  if (world.state === 'title') showTitle(hud);
  else hideTitle(hud);
  if (world.state === 'gameover') {
    // The overlay already carries the death reason; a second banner on top
    // of it would overlap and double the text.
    showGameOver(hud, score, world.tide, world.deathReason);
  } else {
    hideGameOver(hud);
  }
  if (world.tideBannerText && n === 3) showTideBanner(hud, `TIDE 4 — EEL SPIRAL`);
  render();
  return true;
}

function boot() {
  const params = new URLSearchParams(window.location.search);
  const shot = parseInt(params.get('shot') || '0', 10);
  world.corals = buildCorals(world.random);
  drawScoreHud(hud, score);
  drawLivesHud(hud, world.player.lives);
  drawTideHud(hud, 1, 0);
  if (shot >= 1 && shot <= 4 && poseShot(shot)) {
    // Posed frame rendered; the loop stays off so the frame never changes.
    document.title = `Lantern Reef Rush — shot ${shot}`;
    return;
  }
  setState('title');
  startTide(world, 1);
  requestAnimationFrame(gameLoop);
}

// Test hook: the play-test driver reads state without touching the DOM.
window.__game = {
  get state() { return world.state; },
  get score() { return score.value; },
  get lives() { return world.player.lives; },
  get tide() { return world.tide; },
  get eels() { return world.eels.length; },
  get paused() { return paused; },
  get shotMode() { return shotMode; },
  start: startGame,
  restart: restartInstantly,
};

boot();
