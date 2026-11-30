// The HUD: health and hunger bars, the day clock, the little pack, the crafting keys and
// the message log — drawn in the same warm, hand-painted style as the island itself, so
// the screenshots read as one game, not a game with a spreadsheet taped on top.

import { clamp } from './rng.js';
import { RECIPES } from './crafting.js';
import { dayPhaseName } from './render.js';

export function drawHUD(ctx, state) {
  const { player, day, time, messages, structures } = state;
  ctx.save();
  drawTopBar(ctx, player, day, time);
  drawPack(ctx, player);
  drawCraftBar(ctx, player);
  drawMessages(ctx, messages);
  drawObjective(ctx, state);
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20, 26, 16, 0.78)';
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, ratio, fill, label, value) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w * clamp(ratio, 0, 1), h, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w - 8, y + h / 2 + 0.5);
  ctx.textAlign = 'left';
}

function drawTopBar(ctx, player, day, time) {
  panel(ctx, 14, 12, 420, 74);
  bar(ctx, 28, 24, 220, 20, player.hp / player.maxHp, '#d94f3d', '♥ Health', `${Math.ceil(player.hp)}`);
  bar(ctx, 28, 52, 220, 20, player.hunger / player.maxHunger, '#e8a13a', '🍖 Hunger', `${Math.ceil(player.hunger)}`);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillText(`Day ${day}`, 268, 36);
  ctx.fillStyle = '#cfe3b8';
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillText(dayPhaseName(time), 268, 62);
  const t = ((time % 1) + 1) % 1;
  const night = t >= 0.62 || t < 0.05;
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(404, 48, 15, 0, Math.PI * 2);
  ctx.stroke();
  if (night) {
    // Crescent moon: a gold disc with a dark bite taken out of it.
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(404, 48, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(20, 26, 16, 0.78)';
    ctx.beginPath();
    ctx.arc(408, 45, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Sun: a gold disc with short rays.
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(404, 48, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(404 + Math.cos(a) * 12, 48 + Math.sin(a) * 12);
      ctx.lineTo(404 + Math.cos(a) * 16, 48 + Math.sin(a) * 16);
      ctx.stroke();
    }
  }
}

function drawPack(ctx, player) {
  panel(ctx, 14, 96, 210, 118);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillText('🎒 Pack', 28, 116);
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`🪵 Wood   ${player.wood}`, 28, 140);
  ctx.fillText(`🪨 Stone  ${player.stone}`, 28, 162);
  ctx.fillText(`🫐 Berries ${player.berries}`, 28, 184);
  ctx.fillText(`🍲 Meals  ${player.meals}`, 28, 206);
}

function drawCraftBar(ctx, player) {
  const w = 1040;
  const x = (1280 - w) / 2;
  const y = 800 - 58;
  panel(ctx, x, y, w, 46);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  let cx = x + 12;
  for (const recipe of RECIPES) {
    const affordable = recipe.kind === 'meal'
      ? player.berries >= 3
      : recipe.kind === 'bandage'
        ? player.berries >= 2
        : player.wood >= recipe.wood && player.stone >= recipe.stone;
    ctx.fillStyle = affordable ? '#ffe9b0' : '#8a8a7a';
    const label = recipe.kind === 'meal'
      ? `[${recipe.key}] Cook meal (3 🫐)`
      : recipe.kind === 'bandage'
        ? `[${recipe.key}] Bandage (2 🫐)`
        : `[${recipe.key}] ${recipe.name} (${recipe.wood}🪵 ${recipe.stone}🪨)`;
    ctx.fillText(label, cx, y + 28);
    cx += ctx.measureText(label).width + 12;
  }
  ctx.fillStyle = '#cfe3b8';
  ctx.fillText('[Q] Berry  [E] Gather  [F] Meal', cx, y + 28);
}

function drawMessages(ctx, messages) {
  ctx.font = '15px "Trebuchet MS", sans-serif';
  let y = 800 - 84;
  for (let i = messages.length - 1; i >= 0; i--) {
    const age = messages.length - 1 - i;
    ctx.globalAlpha = 1 - age * 0.22;
    ctx.fillStyle = '#fff';
    ctx.fillText(messages[i], 20, y);
    y -= 22;
  }
  ctx.globalAlpha = 1;
}

function drawObjective(ctx, state) {
  const fires = state.structures.filter((s) => s.kind === 'campfire').length;
  const shelters = state.structures.filter((s) => s.kind === 'shelter').length;
  panel(ctx, 1280 - 300, 12, 286, 74);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillText('🌋 Survive 5 days on Ember Isle', 1280 - 286, 34);
  ctx.fillStyle = '#fff';
  ctx.font = '14px "Trebuchet MS", sans-serif';
  ctx.fillText(`🔥 Campfires: ${fires}    🏕️ Shelters: ${shelters}`, 1280 - 286, 58);
  ctx.fillText('Wolves hunt at night — fire keeps them off.', 1280 - 286, 78);
}

export function drawTitleScreen(ctx) {
  ctx.fillStyle = 'rgba(10, 16, 10, 0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
  ctx.fillText('EMBER ISLE', 640, 260);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '26px "Trebuchet MS", sans-serif';
  ctx.fillText('A tiny survival game on a floating island', 640, 312);
  ctx.fillStyle = '#fff';
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillText('Gather wood, stone and berries. Build a campfire and a shelter.', 640, 380);
  ctx.fillText('Wolves hunt after dark — stay by the fire. Survive 5 days to win.', 640, 412);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillText('Click anywhere to begin', 640, 490);
  ctx.fillStyle = '#cfe3b8';
  ctx.font = '17px "Trebuchet MS", sans-serif';
  ctx.fillText('WASD move · Click gather / attack · E gather · 1 campfire · 2 shelter · 3 cook · 4 bandage · Q eat · F meal', 640, 540);
  ctx.textAlign = 'left';
}

export function drawEndScreen(ctx, won, day, stats) {
  ctx.fillStyle = 'rgba(10, 16, 10, 0.78)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffd23e' : '#ff6b5e';
  ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
  ctx.fillText(won ? 'YOU SURVIVED!' : 'THE ISLE CLAIMS YOU', 640, 260);
  ctx.fillStyle = '#fff';
  ctx.font = '24px "Trebuchet MS", sans-serif';
  ctx.fillText(
    won
      ? `Five dawns on Ember Isle — the rescue boat saw your fire on day ${day}.`
      : `You fell on day ${day}. The wolves keep the island tonight.`,
    640, 320,
  );
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillText(`Wood gathered: ${stats.wood} · Stone: ${stats.stone} · Berries: ${stats.berries} · Wolves beaten: ${stats.wolves}`, 640, 380);
  ctx.fillText(`Campfires built: ${stats.fires} · Shelters built: ${stats.shelters}`, 640, 414);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillText('Press R to play again', 640, 490);
  ctx.textAlign = 'left';
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10, 16, 10, 0.6)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 48px "Trebuchet MS", sans-serif';
  ctx.fillText('Paused', 640, 400);
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillText('Press P to keep surviving', 640, 440);
  ctx.textAlign = 'left';
}
