// The survivor: movement, gathering, eating and fighting. The player carries one small
// pack (wood, stone, berries, cooked meals) and one axe; everything the player does spends
// or earns from that pack, so every choice is a trade.

import { clamp, distance } from './rng.js';
import { nearestNode, walkableAt } from './island.js';

export const PLAYER_RADIUS = 16;
export const GATHER_RANGE = 92;
export const ATTACK_RANGE = 74;

export function createPlayer(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    facing: 1,
    hp: 100,
    maxHp: 100,
    hunger: 100,
    maxHunger: 100,
    wood: 0,
    stone: 0,
    berries: 0,
    meals: 0,
    swingTimer: 0,
    swingAngle: 0,
    gatherTimer: 0,
    hurtTimer: 0,
    steps: 0,
    dead: false,
  };
}

export function movePlayer(player, keys, dt, island) {
  let mx = 0;
  let my = 0;
  if (keys['arrowleft'] || keys['a']) mx -= 1;
  if (keys['arrowright'] || keys['d']) mx += 1;
  if (keys['arrowup'] || keys['w']) my -= 1;
  if (keys['arrowdown'] || keys['s']) my += 1;
  if (mx !== 0 || my !== 0) {
    const len = Math.sqrt(mx * mx + my * my);
    mx /= len;
    my /= len;
    player.facing = mx !== 0 ? Math.sign(mx) : player.facing;
    player.steps += dt * 6;
  }
  const speed = 185;
  const nx = player.x + mx * speed * dt;
  const ny = player.y + my * speed * dt;
  if (walkableAt(island, nx, player.y)) player.x = nx;
  if (walkableAt(island, player.x, ny)) player.y = ny;
  player.x = clamp(player.x, 24, 1336);
  player.y = clamp(player.y, 24, 1016);
  if (player.swingTimer > 0) player.swingTimer -= dt;
  if (player.gatherTimer > 0) player.gatherTimer -= dt;
  if (player.hurtTimer > 0) player.hurtTimer -= dt;
}

// Click the world: chop a tree, crack a rock, pick a bush, or swing the axe at a wolf.
export function playerUseAt(player, wx, wy, island, wolves, onEvent) {  if (player.swingTimer > 0 || player.dead) return;
  player.swingTimer = 0.42;
  player.swingAngle = Math.atan2(wy - player.y, wx - player.x);
  const node = nearestNode(island, wx, wy, GATHER_RANGE);
  const nodeDist = node ? distance(player.x, player.y, node.x, node.y) : Infinity;
  if (node && nodeDist < GATHER_RANGE + 30) {
    gatherNode(player, node, onEvent);
    return;
  }
  let hitWolf = null;
  for (const wolf of wolves) {
    if (!wolf.dead && distance(player.x, player.y, wolf.x, wolf.y) < ATTACK_RANGE + 26) {
      hitWolf = wolf;
      break;
    }
  }
  if (hitWolf) {
    hitWolf.hp -= 34;
    hitWolf.flash = 0.25;
    hitWolf.x += Math.cos(player.swingAngle) * 14;
    hitWolf.y += Math.sin(player.swingAngle) * 14;
    onEvent('hit', { x: hitWolf.x, y: hitWolf.y });
    if (hitWolf.hp <= 0) {
      hitWolf.dead = true;
      player.berries += 1;
      onEvent('wolfDown', { x: hitWolf.x, y: hitWolf.y });
    }
    return;
  }
  onEvent('swing', { x: player.x, y: player.y });
}

// Keyboard gathering (E): work the closest node within reach, same as clicking it.
export function gatherNearest(player, island, onEvent) {
  if (player.swingTimer > 0 || player.dead) return false;
  const node = nearestNode(island, player.x, player.y, GATHER_RANGE + 30);
  if (!node) {
    onEvent('message', { text: 'Nothing to gather within reach — walk up to a tree, rock or bush.' });
    return false;
  }
  player.swingTimer = 0.42;
  player.swingAngle = Math.atan2(node.y - player.y, node.x - player.x);
  gatherNode(player, node, onEvent);
  return true;
}

function gatherNode(player, node, onEvent) {  node.amount--;
  node.regrow = 0;
  if (node.kind === 'tree') {
    player.wood += 2;
    onEvent('chop', { x: node.x, y: node.y, text: '+2 wood' });
  } else if (node.kind === 'rock') {
    player.stone += 2;
    onEvent('mine', { x: node.x, y: node.y, text: '+2 stone' });
  } else {
    player.berries += 3;
    onEvent('pick', { x: node.x, y: node.y, text: '+3 berries' });
  }
}

export function eatBerry(player, onEvent) {
  if (player.berries <= 0 || player.hunger >= player.maxHunger) return false;
  player.berries--;
  player.hunger = clamp(player.hunger + 22, 0, player.maxHunger);
  onEvent('eat', { x: player.x, y: player.y, text: '+22 food' });
  return true;
}

export function eatMeal(player, onEvent) {
  if (player.meals <= 0) return false;
  player.meals--;
  player.hunger = clamp(player.hunger + 55, 0, player.maxHunger);
  player.hp = clamp(player.hp + 12, 0, player.maxHp);
  onEvent('eat', { x: player.x, y: player.y, text: 'Cooked meal: +55 food, +12 health' });
  return true;
}

export function hurtPlayer(player, amount, onEvent) {
  if (player.hurtTimer > 0 || player.dead) return;
  player.hurtTimer = 0.7;
  player.hp = clamp(player.hp - amount, 0, player.maxHp);
  onEvent('hurt', { x: player.x, y: player.y });
  if (player.hp <= 0) {
    player.dead = true;
    onEvent('died', { x: player.x, y: player.y });
  }
}
