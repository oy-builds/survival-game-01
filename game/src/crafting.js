// Crafting: what gathering is for. A campfire is warmth, light and a kitchen — wolves
// fear its glow and berries cook into filling meals beside it. A shelter is a roof: it
// keeps the night cold off and mends the survivor while they rest under it.

import { clamp, distance } from './rng.js';

export const RECIPES = [
  { key: '1', name: 'Campfire', wood: 5, stone: 3, kind: 'campfire', tip: 'Light, warmth, cooks meals. Wolves fear it.' },
  { key: '2', name: 'Shelter', wood: 8, stone: 4, kind: 'shelter', tip: 'Rest here at night: no cold, slow healing.' },
  { key: '3', name: 'Cook meal', wood: 0, stone: 0, kind: 'meal', tip: '3 berries -> 1 cooked meal (needs a lit campfire nearby).' },
  { key: '4', name: 'Bandage', wood: 0, stone: 0, kind: 'bandage', tip: '2 berries -> a berry poultice that mends 25 health.' },
];

export function canAfford(player, recipe) {
  return player.wood >= recipe.wood && player.stone >= recipe.stone;
}

export function craft(player, recipe, structures, onEvent) {
  if (recipe.kind === 'bandage') {
    if (player.berries < 2) {
      onEvent('message', { text: 'A bandage needs 2 berries.' });
      return false;
    }
    if (player.hp >= player.maxHp) {
      onEvent('message', { text: 'You are already at full health — save the berries.' });
      return false;
    }
    player.berries -= 2;
    player.hp = clamp(player.hp + 25, 0, player.maxHp);
    onEvent('eat', { x: player.x, y: player.y, text: 'Berry poultice: +25 health' });
    return true;
  }
  if (recipe.kind === 'meal') {
    const fire = structures.find((s) => s.kind === 'campfire' && s.lit);
    if (!fire) {
      onEvent('message', { text: 'You need a lit campfire nearby to cook.' });
      return false;
    }
    if (distance(player.x, player.y, fire.x, fire.y) > 150) {
      onEvent('message', { text: 'Stand closer to your campfire to cook.' });
      return false;
    }
    if (player.berries < 3) {
      onEvent('message', { text: 'Cooking needs 3 berries.' });
      return false;
    }
    player.berries -= 3;
    player.meals += 1;
    onEvent('cook', { x: fire.x, y: fire.y, text: 'Cooked a meal! (+1 meal)' });
    return true;
  }
  if (!canAfford(player, recipe)) {
    onEvent('message', { text: `Need ${recipe.wood} wood and ${recipe.stone} stone for a ${recipe.name}.` });
    return false;
  }
  player.wood -= recipe.wood;
  player.stone -= recipe.stone;
  const placed = { kind: recipe.kind, x: player.x + 46, y: player.y + 30, lit: true, built: 0 };
  structures.push(placed);
  onEvent('build', { x: placed.x, y: placed.y, text: `${recipe.name} built!` });
  return true;
}

export function nearStructure(player, structures, kind, range) {
  return structures.some(
    (s) => s.kind === kind && distance(player.x, player.y, s.x, s.y) < range,
  );
}

export function nearCampfire(player, structures) {
  return nearStructure(player, structures, 'campfire', 170);
}

export function insideShelter(player, structures) {
  return nearStructure(player, structures, 'shelter', 110);
}
