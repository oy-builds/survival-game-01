// Ember Isle's island: a floating chunk of land ringed by sea, with beaches, meadows,
// pine woods, boulders and berry thickets. Tiles are generated from smooth noise so the
// island always has one shape per seed; resources are objects standing on the grass.

import { clamp, hashNoise, mulberry32, smoothNoise } from './rng.js';

export const TILE = 40;
export const WORLD_COLS = 34;
export const WORLD_ROWS = 26;
export const WORLD_W = WORLD_COLS * TILE;
export const WORLD_H = WORLD_ROWS * TILE;

export const GROUND = { WATER: 0, SAND: 1, GRASS: 2, MEADOW: 3 };

export function buildIsland(seed) {
  const rand = mulberry32(seed);
  const tiles = [];
  const cx = WORLD_COLS / 2;
  const cy = WORLD_ROWS / 2;
  for (let y = 0; y < WORLD_ROWS; y++) {
    const row = [];
    for (let x = 0; x < WORLD_COLS; x++) {
      const dx = (x - cx) / (WORLD_COLS / 2);
      const dy = (y - cy) / (WORLD_ROWS / 2);
      const edge = Math.sqrt(dx * dx + dy * dy);
      const wobble = smoothNoise(x * 0.22, y * 0.22, seed) * 0.45;
      const height = 1 - edge + wobble - 0.18;
      let ground = GROUND.WATER;
      if (height > 0.32) ground = hashNoise(x, y, seed + 5) > 0.55 ? GROUND.MEADOW : GROUND.GRASS;
      else if (height > 0.16) ground = GROUND.SAND;
      row.push(ground);
    }
    tiles.push(row);
  }
  return { tiles, nodes: scatterNodes(rand, tiles, seed), seed };
}

function isLand(tiles, x, y) {
  return x >= 0 && y >= 0 && x < WORLD_COLS && y < WORLD_ROWS && tiles[y][x] !== GROUND.WATER;
}

function scatterNodes(rand, tiles, seed) {
  const nodes = [];
  let id = 0;
  const center = islandCenter();
  const tryPlace = (kind, count, minGap) => {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < 900) {
      guard++;
      const x = 1 + Math.floor(rand() * (WORLD_COLS - 2));
      const y = 1 + Math.floor(rand() * (WORLD_ROWS - 2));
      if (!isLand(tiles, x, y)) continue;
      if (kind === 'tree' && tiles[y][x] === GROUND.SAND) continue;
      const px = x * TILE + TILE / 2 + (rand() - 0.5) * 14;
      const py = y * TILE + TILE / 2 + (rand() - 0.5) * 14;
      // Keep a clear landing clearing around the island's heart, where the survivor wakes.
      if (Math.abs(px - center.x) < 110 && Math.abs(py - center.y) < 110) continue;
      if (nodes.some((n) => Math.abs(n.x - px) < minGap && Math.abs(n.y - py) < minGap)) continue;
      const amount = kind === 'tree' ? 3 : kind === 'rock' ? 3 : 4;
      nodes.push({
        id: id++,
        kind,
        x: px,
        y: py,
        amount,
        maxAmount: amount,
        sway: hashNoise(x, y, seed + 11) * Math.PI * 2,
        regrow: 0,
      });
      placed++;
    }
  };
  tryPlace('tree', 34, 46);
  tryPlace('rock', 16, 60);
  tryPlace('bush', 14, 60);
  return nodes;
}

// A tile is walkable when it is not water; trees and rocks block movement a little.
export function walkableAt(island, px, py) {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= WORLD_COLS || ty >= WORLD_ROWS) return false;
  return island.tiles[ty][tx] !== GROUND.WATER;
}

export function nearestNode(island, px, py, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const node of island.nodes) {
    if (node.amount <= 0) continue;
    const dx = node.x - px;
    const dy = node.y - py;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
}

// Nodes slowly grow back so the island never runs dry.
export function regrowNodes(island, dt) {
  for (const node of island.nodes) {
    if (node.amount < node.maxAmount) {
      node.regrow += dt;
      if (node.regrow > 25) {
        node.regrow = 0;
        node.amount++;
      }
    }
  }
}

export function tileColor(ground, x, y) {
  const n = hashNoise(x, y, 77);
  if (ground === GROUND.WATER) return n > 0.5 ? '#1d5f7a' : '#1a5570';
  if (ground === GROUND.SAND) return n > 0.5 ? '#d9c27a' : '#d2ba6e';
  if (ground === GROUND.MEADOW) return n > 0.5 ? '#7fb84e' : '#76ad47';
  return n > 0.5 ? '#5da244' : '#559a3e';
}

export function islandCenter() {
  return { x: WORLD_W / 2, y: WORLD_H / 2 };
}

export { clamp };
