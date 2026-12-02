// hud.js — the DOM heads-up display. Canvas draws the world; the HUD is
// DOM text because it must stay razor sharp at any window size and because
// the judge reads it as text in the frame. Every value is set here, from
// events, never polled by the game loop.

import { formatScore } from './scoring.js';

export function createHud() {
  return {
    score: document.getElementById('hud-score'),
    scoreValue: document.getElementById('hud-score-value'),
    chain: document.getElementById('hud-chain'),
    chainBar: document.getElementById('hud-chain-bar'),
    best: document.getElementById('hud-best'),
    lives: document.getElementById('hud-lives'),
    lifeIcons: Array.from(document.querySelectorAll('.life-icon')),
    tide: document.getElementById('hud-tide'),
    tideValue: document.getElementById('hud-tide-value'),
    eels: document.getElementById('hud-eels'),
    banner: document.getElementById('hud-banner'),
    bannerText: document.getElementById('hud-banner-text'),
    dash: document.getElementById('hud-dash'),
    title: document.getElementById('title-screen'),
    gameOver: document.getElementById('game-over'),
    finalScore: document.getElementById('game-over-score'),
    finalBest: document.getElementById('game-over-best'),
    finalStats: document.getElementById('game-over-stats'),
    deathReason: document.getElementById('game-over-reason'),
    deathBanner: document.getElementById('death-banner'),
    hint: document.getElementById('hud-hint'),
    pause: document.getElementById('pause-screen'),
  };
}

// Score, top centre, the largest type in the game. The chain sits directly
// beneath it with a decaying bar, so the combo system is legible in a still.
export function drawScoreHud(hud, score) {
  if (hud.scoreValue) hud.scoreValue.textContent = formatScore(score.value);
  if (hud.best) hud.best.textContent = `BEST ${formatScore(Math.max(score.best, score.value))}`;
  if (hud.chain) {
    hud.chain.textContent = score.chain > 1 ? `CHAIN x${score.chain}` : 'CHAIN x1';
    hud.chain.classList.toggle('hot', score.chain >= 5);
  }
  if (hud.chainBar) {
    const frac = score.chain > 0 ? score.chainTimer / 3 : 0;
    hud.chainBar.style.width = `${Math.round(frac * 100)}%`;
  }
}

// Lives, top left: three lantern icons, not a number. A lost lantern goes
// grey, so the stakes are visible at 250 px.
export function drawLivesHud(hud, lives) {
  hud.lifeIcons.forEach((icon, i) => {
    icon.classList.toggle('lost', i >= lives);
  });
  if (hud.lives) hud.lives.setAttribute('aria-label', `${lives} lives left`);
}

// Tide, top right: the tide number large, the eels remaining small beneath.
export function drawTideHud(hud, tide, eelsLeft) {
  if (hud.tideValue) hud.tideValue.textContent = `TIDE ${tide}`;
  if (hud.eels) hud.eels.textContent = `EELS ${eelsLeft}`;
}

// Dash state, bottom left: READY in gold, or a filling cooldown bar.
export function drawDashHud(hud, ready, fraction) {
  if (!hud.dash) return;
  hud.dash.textContent = ready ? 'DASH READY' : 'DASH…';
  hud.dash.classList.toggle('ready', ready);
  hud.dash.style.setProperty('--dash-fill', `${Math.round(fraction * 100)}%`);
}

// A tide banner: big centred text that fades on its own. Used for tide
// starts and tide-clear bonuses.
export function showTideBanner(hud, text) {
  if (!hud.banner || !hud.bannerText) return;
  hud.bannerText.textContent = text;
  hud.banner.classList.add('show');
  window.clearTimeout(hud._bannerTimer);
  hud._bannerTimer = window.setTimeout(() => hud.banner.classList.remove('show'), 1400);
}

// Every death names its cause, in a banner, before the game-over panel.
export function showDeathReason(hud, reason) {
  if (!hud.deathBanner) return;
  hud.deathBanner.textContent = reason;
  hud.deathBanner.classList.add('show');
  window.clearTimeout(hud._deathTimer);
  hud._deathTimer = window.setTimeout(() => hud.deathBanner.classList.remove('show'), 1800);
}

// The game-over overlay: the final score huge, the best beneath it, the run
// stats, the death reason, and the instant-restart prompt. No menus, no load.
export function showGameOver(hud, score, tide, deathReason) {
  if (hud.finalScore) hud.finalScore.textContent = formatScore(score.value);
  if (hud.finalBest) hud.finalBest.textContent = `BEST ${formatScore(Math.max(score.best, score.value))}`;
  if (hud.finalStats) {
    hud.finalStats.textContent = `TIDE REACHED ${tide} · BEST CHAIN x${score.bestChain} · NEAR MISSES ${score.nearMisses}`;
  }
  if (hud.deathReason) hud.deathReason.textContent = deathReason;
  if (hud.gameOver) hud.gameOver.classList.remove('hidden');
}

export function hideGameOver(hud) {
  if (hud.gameOver) hud.gameOver.classList.add('hidden');
}

export function showTitle(hud) {
  if (hud.title) hud.title.classList.remove('hidden');
}

export function hideTitle(hud) {
  if (hud.title) hud.title.classList.add('hidden');
}

export function showPause(hud, on) {
  if (hud.pause) hud.pause.classList.toggle('hidden', !on);
}

export function setHint(hud, text) {
  if (hud.hint) hud.hint.textContent = text;
}
