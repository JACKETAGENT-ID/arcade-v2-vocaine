// Tidepool Dash — tuning constants and palette in one place.
// The whole game lives on a 960x600 canvas: a HUD strip across the top,
// then wet sand with round tidepools where pearls wash up.

export const VIEW_W = 960;
export const VIEW_H = 600;
export const HUD_H = 64;
export const PLAY_TOP = 78;
export const PLAY_BOTTOM = 592;
export const PLAY_LEFT = 8;
export const PLAY_RIGHT = 952;

// Palette: seafoam and teal water over warm sand. High contrast on purpose:
// the crab is hot orange, pearls glow white-pink, gulls are stark white.
export const PALETTE = {
  sand: '#e6d49a',
  sandDark: '#d9c184',
  sandWet: '#cbb478',
  pool: '#63c7b2',
  poolDeep: '#2f8f7d',
  poolRim: '#f4ead0',
  water: '#1d7a6e',
  deepWater: '#14555a',
  hudBar: '#0f3d3a',
  hudText: '#f7f3e3',
  accent: '#ffb703',
  danger: '#e4572e',
  crab: '#e4572e',
  crabDark: '#b23a1d',
  rival: '#7b5ea7',
  rivalDark: '#5a3f7d',
  pearl: '#fff6f0',
  pearlGlow: '#ffd6e8',
  gull: '#ffffff',
  gullShade: 'rgba(20, 60, 60, 0.35)',
  foam: '#eafaf3',
};

export function waveSetup(wave) {
  // One rule per wave: more pearls, more gulls, less tide time, faster dives.
  return {
    pearls: Math.min(4 + wave, 10),
    gulls: Math.min(1 + Math.floor(wave / 2), 4),
    rivals: Math.min(Math.floor(wave / 2), 3),
    tideSeconds: Math.max(20, 45 - 4 * (wave - 1)),
    gullDiveSpeed: 300 + wave * 22,
    rivalSpeed: 55 + wave * 6,
  };
}

export const CRAB_SPEED = 265;
export const CRAB_RADIUS = 20;
export const PEARL_RADIUS = 11;
export const CHAIN_WINDOW = 2.5; // seconds between grabs to keep the multiplier
export const MAX_MULTIPLIER = 5;
export const START_LIVES = 3;
export const WAVE_CLEAR_BONUS = 50;
export const NEAR_MISS_BONUS = 25;
export const INVULN_SECONDS = 1.6;
