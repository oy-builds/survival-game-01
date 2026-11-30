// World rendering: the island, its trees and rocks, the campfire glow, the wolves and the
// survivor, all drawn on one canvas with a camera that follows the player. Day and night
// are a tint over the world; the campfire punches a warm hole in the dark.

import { GROUND, TILE, WORLD_COLS, WORLD_ROWS, tileColor } from './island.js';
import { clamp } from './rng.js';

export function drawWorld(ctx, island, structures, wolves, player, animTime, dayFrac, particles, cam) {
  const { x: cx, y: cy } = cam;
  ctx.save();
  ctx.translate(-cx, -cy);
  drawGround(ctx, island);
  drawStructures(ctx, structures, animTime);
  drawNodes(ctx, island, animTime);
  drawWolves(ctx, wolves, animTime);
  drawPlayer(ctx, player, animTime);
  drawParticles(ctx, particles);
  ctx.restore();
  drawNightTint(ctx, dayFrac, structures, cam, player);
}

function drawGround(ctx, island) {
  for (let y = 0; y < WORLD_ROWS; y++) {
    for (let x = 0; x < WORLD_COLS; x++) {
      const g = island.tiles[y][x];
      ctx.fillStyle = tileColor(g, x, y);
      ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      if (g === GROUND.WATER) {
        ctx.strokeStyle = 'rgba(255,255,255,0.10)';
        ctx.beginPath();
        ctx.moveTo(x * TILE + 4, y * TILE + 12 + ((x * 7 + y * 3) % 9));
        ctx.lineTo(x * TILE + 30, y * TILE + 12 + ((x * 7 + y * 3) % 9));
        ctx.stroke();
      }
      if (g === GROUND.MEADOW) {
        ctx.fillStyle = '#8fce5e';
        ctx.fillRect(x * TILE + 8, y * TILE + 10, 3, 3);
        ctx.fillRect(x * TILE + 26, y * TILE + 24, 3, 3);
        ctx.fillStyle = '#ff8fb0';
        ctx.fillRect(x * TILE + 18, y * TILE + 28, 3, 3);
      }
      if (g === GROUND.SAND) {
        ctx.fillStyle = '#c9a95e';
        ctx.fillRect(x * TILE + 12, y * TILE + 18, 3, 3);
        ctx.fillRect(x * TILE + 28, y * TILE + 8, 2, 2);
      }
      if (g === GROUND.GRASS) {
        ctx.strokeStyle = '#4c8f38';
        ctx.beginPath();
        ctx.moveTo(x * TILE + 10, y * TILE + 20);
        ctx.lineTo(x * TILE + 12, y * TILE + 14);
        ctx.moveTo(x * TILE + 30, y * TILE + 28);
        ctx.lineTo(x * TILE + 32, y * TILE + 22);
        ctx.stroke();
      }
    }
  }
}

function drawNodes(ctx, island, time) {
  for (const node of island.nodes) {
    if (node.amount <= 0) continue;
    const sway = Math.sin(time * 1.4 + node.sway) * 2;
    if (node.kind === 'tree') {
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(node.x - 4, node.y - 2, 8, 20);
      ctx.fillStyle = node.amount >= 3 ? '#2f7d33' : '#3f9a44';
      ctx.beginPath();
      ctx.moveTo(node.x + sway, node.y - 44);
      ctx.lineTo(node.x - 20 + sway, node.y - 6);
      ctx.lineTo(node.x + 20 + sway, node.y - 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2f7d33';
      ctx.beginPath();
      ctx.moveTo(node.x + sway, node.y - 58);
      ctx.lineTo(node.x - 13 + sway, node.y - 28);
      ctx.lineTo(node.x + 13 + sway, node.y - 28);
      ctx.closePath();
      ctx.fill();
    } else if (node.kind === 'rock') {
      ctx.fillStyle = '#8d8d94';
      ctx.beginPath();
      ctx.ellipse(node.x, node.y + 4, 20, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a9a9b0';
      ctx.beginPath();
      ctx.ellipse(node.x - 4, node.y, 12, 8, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#3c6e2f';
      ctx.beginPath();
      ctx.arc(node.x - 8, node.y + 2, 11, 0, Math.PI * 2);
      ctx.arc(node.x + 8, node.y + 4, 11, 0, Math.PI * 2);
      ctx.arc(node.x, node.y - 6, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e14b6a';
      ctx.beginPath();
      ctx.arc(node.x - 9, node.y - 2, 3, 0, Math.PI * 2);
      ctx.arc(node.x + 7, node.y - 8, 3, 0, Math.PI * 2);
      ctx.arc(node.x + 10, node.y + 5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawStructures(ctx, structures, time) {
  for (const s of structures) {
    if (s.kind === 'campfire') {
      ctx.fillStyle = '#7a7a80';
      ctx.beginPath();
      ctx.arc(s.x - 12, s.y + 8, 8, 0, Math.PI * 2);
      ctx.arc(s.x + 12, s.y + 8, 8, 0, Math.PI * 2);
      ctx.arc(s.x, s.y + 10, 9, 0, Math.PI * 2);
      ctx.fill();
      const flick = Math.sin(time * 9 + s.x) * 3 + Math.sin(time * 23) * 2;
      ctx.fillStyle = '#ff7b1c';
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - 26 + flick * 0.4);
      ctx.quadraticCurveTo(s.x + 12, s.y - 2, s.x, s.y + 8);
      ctx.quadraticCurveTo(s.x - 12, s.y - 2, s.x, s.y - 26 + flick * 0.4);
      ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - 14 + flick * 0.3);
      ctx.quadraticCurveTo(s.x + 6, s.y + 2, s.x, s.y + 8);
      ctx.quadraticCurveTo(s.x - 6, s.y + 2, s.x, s.y - 14 + flick * 0.3);
      ctx.fill();
    } else {
      ctx.fillStyle = '#8a6a45';
      ctx.beginPath();
      ctx.moveTo(s.x - 34, s.y + 16);
      ctx.lineTo(s.x, s.y - 30);
      ctx.lineTo(s.x + 34, s.y + 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a67c52';
      ctx.beginPath();
      ctx.moveTo(s.x - 24, s.y + 16);
      ctx.lineTo(s.x, s.y - 18);
      ctx.lineTo(s.x + 24, s.y + 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5b4023';
      ctx.fillRect(s.x - 8, s.y - 2, 16, 18);
    }
  }
}

function drawWolves(ctx, wolves, time) {
  for (const wolf of wolves) {
    if (wolf.dead) continue;
    const bob = Math.sin(time * 8 + wolf.x * 0.05) * 1.5;
    ctx.fillStyle = wolf.flash > 0 ? '#ffffff' : '#5c5c66';
    ctx.beginPath();
    ctx.ellipse(wolf.x, wolf.y + bob, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    const dir = wolf.state === 'hunt' ? 1 : -1;
    ctx.beginPath();
    ctx.arc(wolf.x + 18 * dir, wolf.y - 8 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(wolf.x + 12 * dir, wolf.y - 16 + bob);
    ctx.lineTo(wolf.x + 16 * dir, wolf.y - 26 + bob);
    ctx.lineTo(wolf.x + 20 * dir, wolf.y - 15 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = wolf.state === 'hunt' ? '#ff3b30' : '#ffd23e';
    ctx.beginPath();
    ctx.arc(wolf.x + 21 * dir, wolf.y - 10 + bob, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5c5c66';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(wolf.x - 20, wolf.y + 2 + bob);
    ctx.quadraticCurveTo(wolf.x - 32, wolf.y - 6 + bob, wolf.x - 30, wolf.y - 14 + bob);
    ctx.stroke();
    ctx.lineWidth = 1;
    if (wolf.hp < 60) {
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(wolf.x - 18, wolf.y - 34, 36, 5);
      ctx.fillStyle = '#7bed6a';
      ctx.fillRect(wolf.x - 18, wolf.y - 34, 36 * clamp(wolf.hp / 60, 0, 1), 5);
    }
  }
}

function drawPlayer(ctx, player, time) {
  if (player.dead) return;
  const walking = Math.sin(player.steps * 2) * 2;
  const blink = player.hurtTimer > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 15, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = blink ? '#ffb3a7' : '#3d6b35';
  ctx.beginPath();
  ctx.arc(player.x, player.y + 2 + walking * 0.4, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = blink ? '#e8b48a' : '#f0c08a';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 16 + walking * 0.4, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 20 + walking * 0.4, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(player.x - 4 + player.facing * 2, player.y - 17, 1.8, 0, Math.PI * 2);
  ctx.arc(player.x + 4 + player.facing * 2, player.y - 17, 1.8, 0, Math.PI * 2);
  ctx.fill();
  if (player.swingTimer > 0) {
    const progress = 1 - player.swingTimer / 0.42;
    const ang = player.swingAngle - 1.1 + progress * 2.2;
    ctx.strokeStyle = '#cfd6dd';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(player.x + Math.cos(ang) * 34, player.y + Math.sin(ang) * 34);
    ctx.stroke();
    ctx.lineWidth = 1;
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNightTint(ctx, dayFrac, structures, cam, player) {
  const t = ((dayFrac % 1) + 1) % 1;
  // Night is [0.62, 1) and [0, 0.05); dusk fades in from 0.50, dawn fades out to 0.10.
  let alpha;
  if (t >= 0.5 && t < 0.62) alpha = 0.5 * ((t - 0.5) / 0.12);
  else if (t >= 0.62 || t < 0.05) alpha = 0.5;
  else if (t >= 0.05 && t < 0.1) alpha = 0.5 * (1 - (t - 0.05) / 0.05);
  else return;
  ctx.fillStyle = `rgba(8, 12, 38, ${alpha})`;
  ctx.fillRect(0, 0, 1280, 800);
  for (const s of structures) {
    if (s.kind !== 'campfire') continue;
    const sx = s.x - cam.x;
    const sy = s.y - cam.y;
    const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 210);
    glow.addColorStop(0, 'rgba(255, 170, 60, 0.34)');
    glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 210, sy - 210, 420, 420);
  }
  const px = player.x - cam.x;
  const py = player.y - cam.y;
  const pg = ctx.createRadialGradient(px, py, 10, px, py, 120);
  pg.addColorStop(0, 'rgba(255, 220, 140, 0.14)');
  pg.addColorStop(1, 'rgba(255, 220, 140, 0)');
  ctx.fillStyle = pg;
  ctx.fillRect(px - 120, py - 120, 240, 240);
}

export function timeOfDay(time) {
  return (time % 1 + 1) % 1;
}

export function isNightTime(time) {
  const t = timeOfDay(time);
  return t >= 0.62 || t < 0.05;
}

export function dayPhaseName(time) {
  const t = timeOfDay(time);
  if (t < 0.05) return 'Night';
  if (t < 0.1) return 'Dawn';
  if (t < 0.5) return 'Day';
  if (t < 0.62) return 'Dusk';
  return 'Night';
}
