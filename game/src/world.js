// Tidepool Dash — the world: tidepools, pearls, gulls, rival crabs and the
// player crab, plus every rule that moves them. Rendering lives in render.js;
// this file only decides positions, collisions and points.

import {
  CHAIN_WINDOW,
  CRAB_RADIUS,
  CRAB_SPEED,
  INVULN_SECONDS,
  MAX_MULTIPLIER,
  NEAR_MISS_BONUS,
  PEARL_RADIUS,
  PLAY_BOTTOM,
  PLAY_LEFT,
  PLAY_RIGHT,
  PLAY_TOP,
  START_LIVES,
  WAVE_CLEAR_BONUS,
  waveSetup,
} from './config.js';
import { makeRandom, pickInRange } from './random.js';
import { playGameOver, playHurt, playPearl, playTideWarning, playWaveClear } from './audio.js';

export function createWorld(seed) {
  const random = makeRandom(seed);
  const world = {
    random,
    state: 'title', // title | playing | waveclear | gameover
    score: 0,
    best: 0,
    lives: START_LIVES,
    wave: 1,
    chain: 0,
    multiplier: 1,
    chainTimeLeft: 0,
    tideLeft: 0,
    tideTotal: 1,
    waveClearTime: 0,
    invuln: 0,
    shake: 0,
    flash: 0,
    time: 0,
    pools: [],
    pearls: [],
    gulls: [],
    rivals: [],
    popups: [],
    gullTimer: 0,
    warned: false,
    crab: { x: 480, y: 420, vx: 0, vy: 0, facing: 1, scuttle: 0, moving: false },
  };
  startWave(world, 1);
  return world;
}

function makePools(world, count) {
  const pools = [];
  let guard = 0;
  while (pools.length < count && guard < 200) {
    guard += 1;
    const pool = {
      x: pickInRange(world.random, 140, 820),
      y: pickInRange(world.random, PLAY_TOP + 70, PLAY_BOTTOM - 70),
      rx: pickInRange(world.random, 85, 150),
      ry: pickInRange(world.random, 45, 70),
      wobble: world.random() * Math.PI * 2,
    };
    const overlaps = pools.some(
      (other) => Math.hypot(pool.x - other.x, pool.y - other.y) < (pool.rx + other.rx) * 0.7,
    );
    if (!overlaps) pools.push(pool);
  }
  return pools;
}

function pointInPool(pool, x, y) {
  const dx = (x - pool.x) / pool.rx;
  const dy = (y - pool.y) / pool.ry;
  return dx * dx + dy * dy <= 1;
}

function spawnPearls(world, count) {
  world.pearls = [];
  let guard = 0;
  while (world.pearls.length < count && guard < 400) {
    guard += 1;
    const pool = world.pools[Math.floor(world.random() * world.pools.length)];
    const angle = world.random() * Math.PI * 2;
    const dist = Math.sqrt(world.random()) * 0.72;
    const x = pool.x + Math.cos(angle) * pool.rx * dist;
    const y = pool.y + Math.sin(angle) * pool.ry * dist;
    if (world.pearls.some((p) => Math.hypot(p.x - x, p.y - y) < 46)) continue;
    world.pearls.push({ x, y, bob: world.random() * Math.PI * 2, taken: false });
  }
}

function spawnRivals(world, count) {
  world.rivals = [];
  for (let i = 0; i < count; i += 1) {
    const pool = world.pools[i % world.pools.length];
    world.rivals.push({
      x: pool.x + pickInRange(world.random, -40, 40),
      y: pool.y + pickInRange(world.random, -20, 20),
      angle: world.random() * Math.PI * 2,
      speed: waveSetup(world.wave).rivalSpeed,
      pool,
      pause: 0,
    });
  }
}

export function startWave(world, wave) {
  const setup = waveSetup(wave);
  world.wave = wave;
  world.tideTotal = setup.tideSeconds;
  world.tideLeft = setup.tideSeconds;
  world.warned = false;
  world.chain = 0;
  world.multiplier = 1;
  world.chainTimeLeft = 0;
  world.gulls = [];
  world.popups = [];
  world.gullTimer = 2.2;
  world.pools = makePools(world, 3 + Math.min(1, Math.floor(wave / 3)));
  spawnPearls(world, setup.pearls);
  spawnRivals(world, setup.rivals);
  world.crab.x = 480;
  world.crab.y = PLAY_BOTTOM - 40;
  world.crab.vx = 0;
  world.crab.vy = 0;
}

export function startGame(world) {
  world.score = 0;
  world.lives = START_LIVES;
  world.state = 'playing';
  startWave(world, 1);
}

export function addPopup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color: color || '#ffffff', age: 0 });
}

function hurtCrab(world, reason) {
  if (world.invuln > 0 || world.state !== 'playing') return;
  world.lives -= 1;
  world.invuln = INVULN_SECONDS;
  world.chain = 0;
  world.multiplier = 1;
  world.chainTimeLeft = 0;
  world.shake = 0.35;
  world.flash = 0.3;
  playHurt();
  addPopup(world, world.crab.x, world.crab.y - 34, reason, '#ff8a70');
  if (world.lives <= 0) {
    world.state = 'gameover';
    world.best = Math.max(world.best, world.score);
    playGameOver();
  }
}

function collectPearl(world, pearl) {
  pearl.taken = true;
  if (world.chainTimeLeft > 0) world.chain += 1;
  else world.chain = 1;
  world.chainTimeLeft = CHAIN_WINDOW;
  world.multiplier = Math.min(1 + Math.floor((world.chain - 1) / 2), MAX_MULTIPLIER);
  const points = 10 * world.multiplier;
  world.score += points;
  playPearl(world.multiplier);
  addPopup(
    world,
    pearl.x,
    pearl.y - 18,
    `+${points}${world.multiplier > 1 ? ` x${world.multiplier}` : ''}`,
    '#ffe9a8',
  );
}

function spawnGull(world) {
  const setup = waveSetup(world.wave);
  world.gulls.push({
    x: pickInRange(world.random, 60, 900),
    y: -30,
    targetX: world.crab.x,
    targetY: world.crab.y,
    phase: 'circle', // circle | dive | leave
    phaseTime: pickInRange(world.random, 0.9, 1.6),
    diveSpeed: setup.gullDiveSpeed,
    wing: world.random() * Math.PI * 2,
    nearMissed: false,
  });
}

function updateGulls(world, dt) {
  const setup = waveSetup(world.wave);
  for (const gull of world.gulls) {
    gull.wing += dt * 14;
    gull.phaseTime -= dt;
    if (gull.phase === 'circle') {
      gull.x += Math.sin(world.time * 2.2 + gull.wing) * 42 * dt;
      gull.y += 26 * dt;
      if (gull.y > 120) gull.y = 120;
      if (gull.phaseTime <= 0) {
        gull.phase = 'dive';
        gull.targetX = world.crab.x;
        gull.targetY = world.crab.y;
      }
    } else if (gull.phase === 'dive') {
      const dx = gull.targetX - gull.x;
      const dy = gull.targetY - gull.y;
      const dist = Math.hypot(dx, dy) || 1;
      const step = Math.min(dist, gull.diveSpeed * dt);
      gull.x += (dx / dist) * step;
      gull.y += (dy / dist) * step;
      const crabDist = Math.hypot(gull.x - world.crab.x, gull.y - world.crab.y);
      if (crabDist < CRAB_RADIUS + 16) {
        hurtCrab(world, 'SNATCHED!');
        gull.phase = 'leave';
      } else if (step >= dist) {
        // Dive missed the crab: it whiffs past and climbs away.
        if (!gull.nearMissed && crabDist < 90) {
          gull.nearMissed = true;
          world.score += NEAR_MISS_BONUS;
          addPopup(world, world.crab.x, world.crab.y - 34, `CLOSE! +${NEAR_MISS_BONUS}`, '#9be8d8');
        }
        gull.phase = 'leave';
      }
    } else {
      gull.y -= 260 * dt;
      gull.x += 40 * dt;
    }
  }
  world.gulls = world.gulls.filter((g) => g.y > -80 && g.y < 700);
  world.gullTimer -= dt;
  if (world.gullTimer <= 0 && world.gulls.length < setup.gulls) {
    spawnGull(world);
    world.gullTimer = pickInRange(world.random, 1.6, 2.6);
  }
}

function updateRivals(world, dt) {
  for (const rival of world.rivals) {
    if (rival.pause > 0) {
      rival.pause -= dt;
      continue;
    }
    rival.angle += dt * 0.9;
    const nx = rival.pool.x + Math.cos(rival.angle) * rival.pool.rx * 0.6;
    const ny = rival.pool.y + Math.sin(rival.angle) * rival.pool.ry * 0.6;
    rival.x = nx;
    rival.y = ny;
    // A rival crab that reaches a pearl steals it.
    for (const pearl of world.pearls) {
      if (!pearl.taken && Math.hypot(pearl.x - rival.x, pearl.y - rival.y) < 26) {
        pearl.taken = true;
        rival.pause = 0.8;
        addPopup(world, pearl.x, pearl.y - 18, 'STOLEN!', '#c9a7e8');
      }
    }
    // Bumping a rival costs a life and knocks the player back.
    if (Math.hypot(rival.x - world.crab.x, rival.y - world.crab.y) < CRAB_RADIUS + 16) {
      const dx = world.crab.x - rival.x;
      const dy = world.crab.y - rival.y;
      const dist = Math.hypot(dx, dy) || 1;
      world.crab.x += (dx / dist) * 46;
      world.crab.y += (dy / dist) * 46;
      hurtCrab(world, 'CLAWED!');
    }
  }
}

export function updateWorld(world, input, dt) {
  world.time += dt;
  if (world.shake > 0) world.shake -= dt;
  if (world.flash > 0) world.flash -= dt;
  if (world.invuln > 0) world.invuln -= dt;
  for (const popup of world.popups) popup.age += dt;
  world.popups = world.popups.filter((p) => p.age < 1.1);
  for (const pearl of world.pearls) pearl.bob += dt * 3;

  if (world.state === 'waveclear') {
    world.waveClearTime -= dt;
    if (world.waveClearTime <= 0) {
      startWave(world, world.wave + 1);
      world.state = 'playing';
    }
    return;
  }
  if (world.state !== 'playing') return;

  // --- crab movement: keys win, otherwise a held mouse steers it ---
  const dir = input.keyDirection();
  let mx = dir.x;
  let my = dir.y;
  if (mx === 0 && my === 0 && input.mouse.down && input.mouse.inside) {
    const dx = input.mouse.x - world.crab.x;
    const dy = input.mouse.y - world.crab.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 8) {
      mx = dx / dist;
      my = dy / dist;
    }
  }
  const moving = mx !== 0 || my !== 0;
  world.crab.moving = moving;
  if (moving) {
    world.crab.x += mx * CRAB_SPEED * dt;
    world.crab.y += my * CRAB_SPEED * dt;
    if (mx !== 0) world.crab.facing = mx > 0 ? 1 : -1;
    world.crab.scuttle += dt * 14;
  }
  world.crab.x = Math.max(PLAY_LEFT + CRAB_RADIUS, Math.min(PLAY_RIGHT - CRAB_RADIUS, world.crab.x));
  world.crab.y = Math.max(PLAY_TOP + CRAB_RADIUS, Math.min(PLAY_BOTTOM - CRAB_RADIUS, world.crab.y));

  // --- tide timer: when the water returns, uncollected pearls wash away ---
  world.tideLeft -= dt;
  if (world.tideLeft <= 8 && !world.warned) {
    world.warned = true;
    playTideWarning();
    addPopup(world, 480, 120, 'THE TIDE IS COMING BACK!', '#ffb703');
  }
  if (world.tideLeft <= 0) {
    const left = world.pearls.filter((p) => !p.taken).length;
    if (left > 0) {
      addPopup(world, world.crab.x, world.crab.y - 34, 'TIDE TOOK THE PEARLS!', '#ffb703');
      hurtCrab(world, 'TIDE!');
      if (world.state === 'playing') startWave(world, world.wave);
    } else {
      clearWave(world);
    }
    return;
  }

  // --- pearl pickups and the chain multiplier ---
  if (world.chainTimeLeft > 0) {
    world.chainTimeLeft -= dt;
    if (world.chainTimeLeft <= 0) {
      world.chain = 0;
      world.multiplier = 1;
    }
  }
  for (const pearl of world.pearls) {
    if (!pearl.taken && Math.hypot(pearl.x - world.crab.x, pearl.y - world.crab.y) < CRAB_RADIUS + PEARL_RADIUS) {
      collectPearl(world, pearl);
    }
  }
  if (world.pearls.length > 0 && world.pearls.every((p) => p.taken)) {
    clearWave(world);
    return;
  }

  updateGulls(world, dt);
  updateRivals(world, dt);
}

function clearWave(world) {
  const bonus = WAVE_CLEAR_BONUS * world.wave + Math.round(world.tideLeft) * 5;
  world.score += bonus;
  playWaveClear();
  addPopup(world, 480, 200, `WAVE CLEAR! +${bonus}`, '#ffe9a8');
  world.state = 'waveclear';
  world.waveClearTime = 1.6;
}

export function poolAt(world, x, y) {
  return world.pools.find((pool) => pointInPool(pool, x, y)) || null;
}
