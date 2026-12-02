// Tidepool Dash — everything drawn on the canvas: sand, tidepools, pearls,
// gulls with their ground shadows, both crabs, and floating score popups.
// The HUD and the title/game-over screens live in hud.js.

import { CRAB_RADIUS, PALETTE, PEARL_RADIUS, PLAY_BOTTOM, PLAY_TOP, VIEW_H, VIEW_W } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSand(ctx, world) {
  ctx.fillStyle = PALETTE.sand;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Speckles and shells baked in from the seeded random: same every frame.
  ctx.fillStyle = PALETTE.sandDark;
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 137.5) % VIEW_W;
    const y = PLAY_TOP + ((i * 89.3) % (PLAY_BOTTOM - PLAY_TOP));
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  // Wet sand band along the top of the play area.
  ctx.fillStyle = PALETTE.sandWet;
  ctx.fillRect(0, PLAY_TOP, VIEW_W, 10);
}

function drawPool(ctx, pool, time) {
  ctx.save();
  ctx.translate(pool.x, pool.y);
  // Pale rim, then teal water with a slow shimmer.
  ctx.fillStyle = PALETTE.poolRim;
  ctx.beginPath();
  ctx.ellipse(0, 0, pool.rx + 7, pool.ry + 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.pool;
  ctx.beginPath();
  ctx.ellipse(0, 0, pool.rx, pool.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.poolDeep;
  ctx.beginPath();
  ctx.ellipse(0, pool.ry * 0.18, pool.rx * 0.62, pool.ry * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  // Shimmer arcs drifting across the water.
  ctx.strokeStyle = 'rgba(234, 250, 243, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const slide = Math.sin(time * 0.7 + pool.wobble + i * 2.1) * pool.rx * 0.25;
    ctx.beginPath();
    ctx.ellipse(slide, -pool.ry * 0.25 + i * pool.ry * 0.28, pool.rx * 0.3, 5, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPearl(ctx, pearl) {
  const bob = Math.sin(pearl.bob) * 2;
  const glow = ctx.createRadialGradient(pearl.x, pearl.y + bob, 2, pearl.x, pearl.y + bob, 26);
  glow.addColorStop(0, 'rgba(255, 214, 232, 0.9)');
  glow.addColorStop(1, 'rgba(255, 214, 232, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(pearl.x, pearl.y + bob, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.pearl;
  ctx.beginPath();
  ctx.arc(pearl.x, pearl.y + bob, PEARL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb7d5';
  ctx.beginPath();
  ctx.arc(pearl.x - 3, pearl.y + bob - 3, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(pearl.x - 4, pearl.y + bob - 4, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrabBody(ctx, x, y, radius, color, dark, facing, scuttle, moving, invuln, time) {
  ctx.save();
  ctx.translate(x, y);
  if (invuln > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  const legSwing = moving ? Math.sin(scuttle) * 4 : 0;
  // Legs: three a side, scuttling.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 3; i += 1) {
      const lx = -14 + i * 14;
      const swing = side === 1 ? legSwing : -legSwing;
      ctx.beginPath();
      ctx.moveTo(lx * 0.8, 2);
      ctx.lineTo(lx * 0.8 + side * 10, 12 + swing * 0.4);
      ctx.stroke();
    }
  }
  // Claws, raised and snapping.
  const snap = moving ? Math.sin(scuttle * 1.3) * 3 : 0;
  for (const side of [-1, 1]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(side * (radius + 6), -8 + snap * side, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(side * (radius + 6) - 5, -15 + snap * side);
    ctx.lineTo(side * (radius + 14), -20 + snap * side);
    ctx.lineTo(side * (radius + 6) + 4, -12 + snap * side);
    ctx.closePath();
    ctx.fill();
  }
  // Round shell with a darker rim and a pale belly line.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(0, 2, radius + 3, radius * 0.82 + 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius, radius * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 3, radius * 0.62, radius * 0.45, 0, 0, Math.PI);
  ctx.stroke();
  // Eye stalks: the eyes look where the crab faces.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = dark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(side * 8, -radius * 0.6);
    ctx.lineTo(side * 8 + facing * 4, -radius - 6);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(side * 8 + facing * 4, -radius - 8, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d2b2a';
    ctx.beginPath();
    ctx.arc(side * 8 + facing * 6, -radius - 8, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGull(ctx, gull) {
  // The shadow on the sand is the warning: it shows exactly where the dive lands.
  // While circling, the shadow sits on the sand below the gull; while diving
  // it sits on the landing spot, ringed in red.
  const groundY = gull.phase === 'dive' ? gull.targetY + 26 : Math.min(PLAY_BOTTOM - 12, gull.y + 230);
  const shadowScale = gull.phase === 'dive' ? 1 : 0.6;
  ctx.fillStyle = PALETTE.gullShade;
  ctx.beginPath();
  ctx.ellipse(gull.x, groundY, 26 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  if (gull.phase === 'dive') {
    // A red ring marks the landing spot while the gull dives.
    ctx.strokeStyle = 'rgba(228, 87, 46, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(gull.targetX, gull.targetY, 26 + Math.sin(gull.wing * 2) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(gull.x, gull.y);
  const flap = Math.sin(gull.wing) * 0.9;
  ctx.fillStyle = PALETTE.gull;
  // Wings.
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-26, -14 - flap * 14, -40, -4 - flap * 18);
  ctx.quadraticCurveTo(-18, 2, 0, 4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(26, -14 - flap * 14, 40, -4 - flap * 18);
  ctx.quadraticCurveTo(18, 2, 0, 4);
  ctx.closePath();
  ctx.fill();
  // Body and head.
  ctx.beginPath();
  ctx.ellipse(0, 2, 15, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(13, -4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.accent;
  ctx.beginPath();
  ctx.moveTo(18, -5);
  ctx.lineTo(26, -2);
  ctx.lineTo(18, -1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1d2b2a';
  ctx.beginPath();
  ctx.arc(14, -5, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPopups(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px system-ui, sans-serif';
  for (const popup of world.popups) {
    const alpha = popup.age < 0.7 ? 1 : 1 - (popup.age - 0.7) / 0.4;
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = popup.color;
    ctx.strokeStyle = 'rgba(15, 61, 58, 0.85)';
    ctx.lineWidth = 4;
    const y = popup.y - popup.age * 34;
    ctx.strokeText(popup.text, popup.x, y);
    ctx.fillText(popup.text, popup.x, y);
  }
  ctx.restore();
}

export function renderWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const mag = world.shake * 22;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawSand(ctx, world);
  for (const pool of world.pools) drawPool(ctx, pool, world.time);
  for (const pearl of world.pearls) {
    if (!pearl.taken) drawPearl(ctx, pearl);
  }
  for (const rival of world.rivals) {
    drawCrabBody(ctx, rival.x, rival.y, 17, PALETTE.rival, PALETTE.rivalDark, 1, rival.angle * 3, true, 0, world.time);
  }
  // The player crab, drawn above the pools.
  const crab = world.crab;
  drawCrabBody(ctx, crab.x, crab.y, CRAB_RADIUS, PALETTE.crab, PALETTE.crabDark, crab.facing, crab.scuttle, crab.moving, world.invuln, world.time);
  for (const gull of world.gulls) drawGull(ctx, gull);
  drawPopups(ctx, world);
  // Red flash on a hit.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(228, 87, 46, ${world.flash * 0.55})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.restore();
}

export { roundRect };
