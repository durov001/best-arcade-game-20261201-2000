// config.js — every tunable number for Lantern Reef Rush lives here.
// Nothing in this file draws, updates, or plays sound; it only names values
// so a retune is a one-line change in one place.

// The fixed playfield. The canvas is always this size internally; CSS scales
// it to the window, so screenshots are identical on every machine.
export const ARENA = {
  WIDTH: 1280,
  HEIGHT: 720,
  // The bottom third of the lagoon is the Deep Zone: darker water, denser
  // eels, and every pickup there pays double.
  DEEP_ZONE_TOP: 480,
  FLOOR_TOP: 648,
};

// Warm sunset-reef palette. Bright water on purpose: the field is full of
// near-black space shooters, and this reef has to win on sight at 250 px.
export const PALETTE = {
  WATER_TOP: '#2fd4c4',
  WATER_MID: '#1b9db4',
  WATER_DEEP: '#0d5f8a',
  DEEP_TINT: 'rgba(6, 42, 84, 0.34)',
  SAND: '#f2c879',
  SAND_DARK: '#d9a75e',
  CORAL_ORANGE: '#ff7a4d',
  CORAL_PINK: '#ff5d8f',
  CORAL_PURPLE: '#9b6bff',
  CORAL_YELLOW: '#ffc93c',
  FISH_BODY: '#ffb62e',
  FISH_BELLY: '#ffe9a3',
  FISH_FIN: '#ff8a3d',
  LURE_GLOW: '#fff3b0',
  EEL_BODY: '#e8321e',
  EEL_BELLY: '#ff6a3d',
  EEL_EYE: '#ffe94d',
  PLANKTON: '#7dffd4',
  PLANKTON_CORE: '#eafffb',
  TEXT_DARK: '#06324a',
  TEXT_LIGHT: '#ffffff',
  GOLD: '#ffd94d',
  DANGER: '#ff2e2e',
};

// One entry per tide. Eels arrive in formations; later tides add fast eels,
// speed, and bigger plankton chains. Tide 6 and beyond keep climbing slowly.
export const TIDE_TABLE = [
  { tide: 1, eels: 4, fastEels: 0, speed: 1.0, chain: 3, patterns: ['lanes'] },
  { tide: 2, eels: 6, fastEels: 1, speed: 1.05, chain: 3, patterns: ['lanes', 'ring'] },
  { tide: 3, eels: 8, fastEels: 1, speed: 1.1, chain: 5, patterns: ['lanes', 'ring'] },
  { tide: 4, eels: 10, fastEels: 2, speed: 1.15, chain: 5, patterns: ['ring', 'spiral'] },
  { tide: 5, eels: 12, fastEels: 2, speed: 1.3, chain: 5, patterns: ['lanes', 'ring', 'spiral'] },
  { tide: 6, eels: 14, fastEels: 3, speed: 1.38, chain: 6, patterns: ['lanes', 'ring', 'spiral'] },
];

// Tide 7+ is generated from the last row: +2 eels, +5% speed, +1 fast eel.
export function tideSpec(tide) {
  if (tide <= TIDE_TABLE.length) return TIDE_TABLE[tide - 1];
  const last = TIDE_TABLE[TIDE_TABLE.length - 1];
  const extra = tide - TIDE_TABLE.length;
  return {
    tide,
    eels: last.eels + extra * 2,
    fastEels: last.fastEels + extra,
    speed: Math.min(last.speed + extra * 0.05, 2.2),
    chain: Math.min(last.chain + Math.floor(extra / 2), 8),
    patterns: last.patterns,
  };
}

// Point values. The chain multiplier is the heart of the game: pickups pay
// more the longer you keep the chain alive without being hit.
export const SCORE_VALUES = {
  PICKUP_BASE: 10,
  CHAIN_BONUS_AT: 5,
  CHAIN_BONUS: 50,
  CHAIN_CAP: 8,
  NEAR_MISS_BASE: 25,
  TIDE_CLEAR_BASE: 100,
  DEEP_ZONE_MULTIPLIER: 2,
  CHAIN_WINDOW_SECONDS: 3,
};

export const PLAYER = {
  RADIUS: 26,
  ACCEL: 2600,
  MAX_SPEED: 340,
  DASH_SPEED: 780,
  DASH_SECONDS: 0.18,
  DASH_COOLDOWN_SECONDS: 2.5,
  // Respawn protection after a hit: 1 s, clearly signalled by blinking.
  INVULNERABLE_SECONDS: 1.0,
  LIVES: 3,
  // Hurtbox is ~40% of the visible sprite: the fish looks big, the hit
  // area is small. Deaths must feel fair, never cheap.
  HURTBOX_FRACTION: 0.4,
};

export const EEL = {
  HEAD_RADIUS: 22,
  SEGMENTS: 7,
  SEGMENT_GAP: 16,
  BASE_SPEED: 120,
  FAST_SPEED: 190,
  TURN_RATE: 2.4,
};

export const PLANKTON = {
  RADIUS: 11,
  GLOW_RADIUS: 26,
  BOB_AMPLITUDE: 6,
};

// From tide 2 on, the lagoon never holds fewer live entities than this, so
// no frame — and no screenshot — is ever an empty stretch of water.
export const MIN_LIVE_ENTITIES = 14;

export const TIMING = {
  FIXED_DT: 1 / 60,
  DEATH_SLOW_SECONDS: 0.6,
  TIDE_BANNER_SECONDS: 1.2,
  CHAIN_BAR_DECAY_SECONDS: 3,
  // A tide runs 20 s of scheduled spawns; every eel has left by second 24.
  TIDE_SPAWN_SECONDS: 20,
  TIDE_MAX_SECONDS: 24,
  TELEGRAPH_SECONDS: 0.6,
  TIDE_CLEAR_PAUSE_SECONDS: 1.2,
};

// A telegraphed sweep crosses the Deep Zone on a timer: a warning band
// first, then a fast band. Entering the deep zone during a sweep is the
// most dangerous moment in the game — and the most rewarding.
export const SWEEP = {
  WARN_SECONDS: 1.5,
  ACTIVE_SECONDS: 2.0,
  PERIOD_MIN: 9,
  PERIOD_MAX: 13,
  EEL_SPEED_MULTIPLIER: 1.3,
};

// A small deterministic generator. Normal play uses Math.random; the
// screenshot poses use this so every posed frame is reproducible.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
