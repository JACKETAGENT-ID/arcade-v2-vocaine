// Tidepool Dash — bootstrap and game loop: canvas setup, the state machine
// (title → playing → wave clear → game over), and the staged screenshot
// scenes (?shot=cover|action|gameover), which set up a real game state and
// freeze it so the picture is stable. No network, no storage, no workers.

import { VIEW_H, VIEW_W } from './config.js';
import { createInput } from './input.js';
import { createWorld, startGame, startWave, updateWorld, addPopup } from './world.js';
import { renderWorld } from './render.js';
import { renderGameOver, renderHud, renderTitle, renderWaveClear } from './hud.js';
import { ensureAudio, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '7') || 7;

const world = createWorld(seed);
let frozen = false;

// Keep the 960x600 canvas letterboxed inside any window, so the HUD is
// never stretched or cropped.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function stageShot(kind) {
  frozen = true;
  startGame(world);
  if (kind === 'cover') {
    // Wave 2, mid-action: a chain running, a gull circling low, pearls in reach.
    startWave(world, 2);
    world.score = 1250;
    world.lives = 3;
    world.chain = 5;
    world.multiplier = 3;
    world.chainTimeLeft = 2.0;
    world.tideLeft = world.tideTotal * 0.55;
    const pool = world.pools[0];
    world.crab.x = pool.x - 30;
    world.crab.y = pool.y + 10;
    world.crab.facing = 1;
    world.crab.moving = true;
    world.crab.scuttle = 1.2;
    world.pearls[0].taken = true;
    // Keep the rival crab in a far pool so it never hides the player crab.
    if (world.rivals[0] && world.pools[2]) {
      world.rivals[0].pool = world.pools[2];
      world.rivals[0].x = world.pools[2].x;
      world.rivals[0].y = world.pools[2].y;
    }
    world.gulls.push({
      x: world.crab.x + 60,
      y: 130,
      targetX: world.crab.x,
      targetY: world.crab.y,
      phase: 'circle',
      phaseTime: 0.8,
      diveSpeed: 340,
      wing: 0.6,
      nearMissed: false,
    });
    addPopup(world, world.crab.x + 10, world.crab.y - 40, '+30 x3', '#ffe9a8');
  } else if (kind === 'action') {
    // Wave 3, the tide almost back: two gulls diving, multiplier high, one life lost.
    startWave(world, 3);
    world.score = 2840;
    world.lives = 2;
    world.chain = 7;
    world.multiplier = 4;
    world.chainTimeLeft = 1.4;
    world.tideLeft = world.tideTotal * 0.18;
    const pool = world.pools[0];
    world.crab.x = pool.x + 20;
    world.crab.y = pool.y - 6;
    world.crab.facing = -1;
    world.crab.moving = true;
    world.crab.scuttle = 2.4;
    world.pearls[0].taken = true;
    world.pearls[1].taken = true;
    // Keep the rival crab in a far pool so it never hides the player crab.
    if (world.rivals[0] && world.pools[2]) {
      world.rivals[0].pool = world.pools[2];
      world.rivals[0].x = world.pools[2].x;
      world.rivals[0].y = world.pools[2].y;
    }
    world.gulls.push(
      {
        x: world.crab.x - 90,
        y: 190,
        targetX: world.crab.x,
        targetY: world.crab.y,
        phase: 'dive',
        phaseTime: 0,
        diveSpeed: 380,
        wing: 1.1,
        nearMissed: false,
      },
      {
        x: world.crab.x + 170,
        y: 90,
        targetX: world.crab.x + 40,
        targetY: world.crab.y,
        phase: 'circle',
        phaseTime: 0.5,
        diveSpeed: 380,
        wing: 2.2,
        nearMissed: false,
      },
    );
    addPopup(world, world.crab.x - 30, world.crab.y - 40, 'CLOSE! +25', '#9be8d8');
    addPopup(world, world.crab.x + 60, world.crab.y - 60, '+40 x4', '#ffe9a8');
  } else if (kind === 'gameover') {
    // The end screen: final score, waves survived, no lives left.
    startWave(world, 4);
    world.score = 3420;
    world.best = 3420;
    world.lives = 0;
    world.tideLeft = world.tideTotal * 0.3;
    world.state = 'gameover';
  }
  world.time = 1.5;
}

if (shot === 'cover' || shot === 'action' || shot === 'gameover') {
  stageShot(shot);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;

  if (!frozen) {
    if (world.state === 'title') {
      world.time += dt;
      if (input.wasPressed('enter') || input.wasPressed(' ') || input.consumeClick()) {
        ensureAudio();
        startGame(world);
      }
    } else if (world.state === 'gameover') {
      if (input.wasPressed('r') || input.wasPressed('enter') || input.consumeClick()) {
        ensureAudio();
        startGame(world);
      }
    } else {
      updateWorld(world, input, dt);
    }
    if (input.wasPressed('m')) toggleMute();
    if (input.wasPressed('enter') && world.state === 'playing') ensureAudio();
  }

  renderWorld(ctx, world);
  renderHud(ctx, world);
  if (world.state === 'title') renderTitle(ctx, world);
  else if (world.state === 'gameover') renderGameOver(ctx, world);
  else if (world.state === 'waveclear') renderWaveClear(ctx, world);

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A handle for play-testing from the console; not used by the game itself.
window.__tidepool = world;
