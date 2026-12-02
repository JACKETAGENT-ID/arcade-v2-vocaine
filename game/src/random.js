// Tidepool Dash — a tiny seeded random generator (mulberry32).
// The game uses it for pool layouts, pearl spots and gull timing, and the
// screenshot scenes use it so every staged shot is reproducible.

export function makeRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickInRange(random, min, max) {
  return min + random() * (max - min);
}

export function pickInt(random, min, max) {
  return Math.floor(pickInRange(random, min, max + 1));
}
