// scoring.js — score, combo chain, near-miss bonus and the risk-zone
// multiplier. The chain is the game: every pickup inside a 3-second window
// raises it, and anything that hits you resets it to zero.

import { SCORE_VALUES } from './config.js';

const BEST_KEY = 'lantern-reef-rush-best';

export function createScore() {
  return {
    value: 0,
    chain: 0,
    bestChain: 0,
    chainTimer: 0,
    nearMisses: 0,
    best: bestScore(),
  };
}

export function bestScore() {
  try {
    const saved = window.localStorage.getItem(BEST_KEY);
    const n = saved === null ? 0 : parseInt(saved, 10);
    return Number.isFinite(n) ? Math.max(0, n) : 0;
  } catch (err) {
    return 0;
  }
}

export function saveBest(score) {
  if (score.value <= score.best) return;
  score.best = score.value;
  try {
    window.localStorage.setItem(BEST_KEY, String(score.value));
  } catch (err) {
    // The game plays fully without storage; the best score just does not persist.
  }
}

// A pickup pays its base times the current chain, capped at x8 — no
// runaway multiplier, however long the chain runs. The Deep Zone doubles
// the whole thing — the risk pays, visibly.
export function awardPickup(score, deep) {
  score.chain += 1;
  score.chainTimer = SCORE_VALUES.CHAIN_WINDOW_SECONDS;
  if (score.chain > score.bestChain) score.bestChain = score.chain;
  const mult = Math.min(score.chain, SCORE_VALUES.CHAIN_CAP);
  let points = SCORE_VALUES.PICKUP_BASE * mult;
  points = applyRiskMultiplier(points, deep);
  score.value += points;
  // Every completed run of five pickups pays the bonus once: at 5, 10,
  // 15, ... — never twice for the same chain, never farmed by stalling.
  if (score.chain % SCORE_VALUES.CHAIN_BONUS_AT === 0) {
    score.value += SCORE_VALUES.CHAIN_BONUS;
    return { points, bonus: SCORE_VALUES.CHAIN_BONUS, chain: score.chain };
  }
  return { points, bonus: 0, chain: score.chain };
}

// A near miss pays for skill, scaled by tide: threading eels late in the
// game is worth more than threading them on tide 1.
export function awardNearMiss(score, tide) {
  const points = SCORE_VALUES.NEAR_MISS_BASE * tide;
  score.value += points;
  score.nearMisses += 1;
  return points;
}

// The risk multiplier: anything collected below the Deep Zone line pays double.
export function applyRiskMultiplier(points, deep) {
  return deep ? points * SCORE_VALUES.DEEP_ZONE_MULTIPLIER : points;
}

// A hit ends the chain. The score stays; the multiplier does not.
export function breakCombo(score) {
  score.chain = 0;
  score.chainTimer = 0;
}

// The chain decays in real time. Called every tick; when the window lapses
// the chain quietly falls back to zero.
export function tickChain(score, dt) {
  if (score.chainTimer > 0) {
    score.chainTimer -= dt;
    if (score.chainTimer <= 0) {
      score.chain = 0;
      score.chainTimer = 0;
    }
  }
}

export function chainFraction(score) {
  if (score.chain <= 0) return 0;
  return score.chainTimer / SCORE_VALUES.CHAIN_WINDOW_SECONDS;
}

export function formatScore(n) {
  return n.toLocaleString('en-US');
}
