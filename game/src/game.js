// Ember Isle — main loop. One day lasts 90 seconds; survive 5 days and the rescue boat
// comes. Hunger drains through the day and faster at night; the cold bites after dark
// unless the player is by a campfire or inside a shelter. Wolves spawn at dusk and hunt
// until dawn. The ?shot= query stages a fixed scene for screenshots (day, craft, night,
// dawn) so every screenshot is a real render of this code.

import { buildIsland, regrowNodes, islandCenter, WORLD_W, WORLD_H } from './island.js';
import { createPlayer, movePlayer, playerUseAt, gatherNearest, eatBerry, eatMeal, hurtPlayer } from './player.js';
import { spawnWolves, updateWolves, wolvesAlive } from './wolves.js';
import { RECIPES, craft, nearCampfire, insideShelter } from './crafting.js';
import { drawWorld, isNightTime } from './render.js';
import { drawHUD, drawTitleScreen, drawEndScreen, drawPaused } from './hud.js';
import { unlockAudio, playSound, startWind, stopWind, toggleMute } from './audio.js';
import { clamp, mulberry32 } from './rng.js';

const DAY_LENGTH = 90;
const WIN_DAY = 5;
const VIEW_W = 1280;
const VIEW_H = 800;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = parseInt(params.get('seed') || '7', 10) || 7;
const shotMode = params.get('shot') || '';

const island = buildIsland(seed);
const center = islandCenter();
const player = createPlayer(center.x, center.y - 40);
const rand = mulberry32(seed + 99);

const state = {
  mode: 'title',
  day: 1,
  time: 0.12,
  player,
  structures: [],
  wolves: [],
  particles: [],
  floaters: [],
  messages: [],
  stats: { wood: 0, stone: 0, berries: 0, wolves: 0, fires: 0, shelters: 0 },
  spawnedNight: 0,
  howlLogged: false,
  rain: 0,
  shake: 0,
};

const keys = {};
let lastTick = performance.now();

function logMessage(text) {
  state.messages.push(text);
  if (state.messages.length > 4) state.messages.shift();
}

function addFloater(x, y, text, color) {
  state.floaters.push({ x, y, text, color: color || '#fff', life: 1.4, maxLife: 1.4 });
}

function burst(x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (speed || 90) * (0.4 + Math.random() * 0.8);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 30,
      life: 0.6 + Math.random() * 0.5,
      maxLife: 1.1,
      size: 2 + Math.random() * 3,
      color,
    });
  }
}

function onEvent(name, data) {
  if (name === 'chop' || name === 'mine' || name === 'pick') {
    playSound(name === 'chop' ? 'chop' : name === 'mine' ? 'mine' : 'pick');
    burst(data.x, data.y, name === 'pick' ? '#e14b6a' : '#c9a86a', 8, 70);
    addFloater(data.x, data.y - 24, data.text, '#ffe9b0');
    if (name === 'chop') state.stats.wood += 2;
    if (name === 'mine') state.stats.stone += 2;
    if (name === 'pick') state.stats.berries += 3;
    logMessage(data.text);
  } else if (name === 'hit') {
    playSound('hit');
    burst(data.x, data.y, '#ffd23e', 10, 120);
  } else if (name === 'wolfDown') {
    playSound('hit');
    burst(data.x, data.y, '#8d8d94', 16, 130);
    state.stats.wolves++;
    addFloater(data.x, data.y - 24, 'Wolf driven off! +1 berry', '#ffe9b0');
    logMessage('Wolf driven off — it dropped a berry.');
  } else if (name === 'swing') {
    playSound('chop');
  } else if (name === 'eat') {
    playSound('eat');
    addFloater(data.x, data.y - 30, data.text, '#a5e08a');
    logMessage(data.text);
  } else if (name === 'hurt') {
    playSound('hurt');
    state.shake = 7;
    burst(data.x, data.y, '#ff6b5e', 8, 90);
  } else if (name === 'bite') {
    hurtPlayer(player, data.amount, onEvent);
  } else if (name === 'howl') {
    playSound('howl');
    // One howl in the log no matter how many wolves join the chorus.
    if (!state.howlLogged) {
      state.howlLogged = true;
      logMessage('A wolf howls in the dark…');
    }
  } else if (name === 'build') {
    playSound('build');
    burst(data.x, data.y, '#ffb347', 14, 100);
    addFloater(data.x, data.y - 24, data.text, '#ffe9b0');
    logMessage(data.text);
    if (data.text.includes('Campfire')) state.stats.fires++;
    if (data.text.includes('Shelter')) state.stats.shelters++;
  } else if (name === 'cook') {
    playSound('cook');
    burst(data.x, data.y, '#ffb347', 12, 80);
    addFloater(data.x, data.y - 24, data.text, '#ffe9b0');
    logMessage(data.text);
  } else if (name === 'message') {
    logMessage(data.text);
  } else if (name === 'died') {
    playSound('lose');
    stopWind();
    state.mode = 'over';
  }
}

function spawnNightWolves() {
  const count = 1 + state.day;
  const pack = spawnWolves(island, player, state.day, rand, count);
  state.wolves.push(...pack);
  logMessage(`Night ${state.day}: ${count} ${count === 1 ? 'wolf' : 'wolves'} stalk the island…`);
  startWind();
}

function advanceTime(dt) {
  state.time += dt / DAY_LENGTH;
  if (state.time >= 1) {
    state.time -= 1;
    state.day++;
    state.spawnedNight = 0;
    state.howlLogged = false;
    if (state.day > WIN_DAY) {
      state.mode = 'won';
      playSound('win');
      stopWind();
      return;
    }
    logMessage(`Dawn of day ${state.day}. You survived the night.`);
    playSound('dawn');
    player.hp = clamp(player.hp + 8, 0, player.maxHp);
  }
  const night = isNightTime(state.time);
  if (night && state.spawnedNight === 0) {
    state.spawnedNight = 1;
    spawnNightWolves();
  }
  if (!night && state.spawnedNight === 1) {
    state.spawnedNight = 2;
    stopWind();
  }
}

function survivalTick(dt) {
  const night = isNightTime(state.time);
  const drain = night ? 0.55 : 0.34;
  player.hunger = clamp(player.hunger - drain * dt, 0, player.maxHunger);
  if (player.hunger <= 0) {
    player.hp = clamp(player.hp - 2.2 * dt, 0, player.maxHp);
    if (player.hp <= 0 && !player.dead) {
      player.dead = true;
      onEvent('died', { x: player.x, y: player.y });
    }
  }
  if (night) {
    const warm = nearCampfire(player, state.structures) || insideShelter(player, state.structures);
    if (!warm) {
      player.hp = clamp(player.hp - 1.6 * dt, 0, player.maxHp);
      if (player.hp <= 0 && !player.dead) {
        player.dead = true;
        onEvent('died', { x: player.x, y: player.y });
      }
    } else if (insideShelter(player, state.structures)) {
      player.hp = clamp(player.hp + 1.5 * dt, 0, player.maxHp);
    }
  }
  if (state.rain > 0) {
    state.rain -= dt;
    if (Math.random() < dt * 6) {
      state.particles.push({
        x: player.x + (Math.random() - 0.5) * 900,
        y: player.y - 420,
        vx: -30, vy: 420,
        life: 1.1, maxLife: 1.1, size: 1.5, color: '#9fc4e8',
      });
    }
  } else if (Math.random() < dt * 0.004) {
    state.rain = 14 + Math.random() * 10;
    logMessage('Rain sweeps in over the island.');
  }
  // Dust puffs at the survivor's heels while they run.
  if ((keys['w'] || keys['a'] || keys['s'] || keys['d'] || keys['arrowup'] || keys['arrowdown'] || keys['arrowleft'] || keys['arrowright']) && Math.random() < dt * 8) {
    state.particles.push({
      x: player.x + (Math.random() - 0.5) * 14,
      y: player.y + 12,
      vx: (Math.random() - 0.5) * 20,
      vy: -12 - Math.random() * 14,
      life: 0.45, maxLife: 0.45, size: 2, color: '#d9c27a',
    });
  }
}

function update(dt) {
  if (state.mode !== 'play') return;
  movePlayer(player, keys, dt, island);
  advanceTime(dt);
  if (state.mode !== 'play') return;
  survivalTick(dt);
  regrowNodes(island, dt);
  state.wolves = updateWolves(state.wolves, player, state.structures, isNightTime(state.time), dt, onEvent);
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 60 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floaters) {
    f.y -= 26 * dt;
    f.life -= dt;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  for (const s of state.structures) {
    if (s.kind === 'campfire' && Math.random() < dt * 14) {
      state.particles.push({
        x: s.x + (Math.random() - 0.5) * 14,
        y: s.y - 8,
        vx: (Math.random() - 0.5) * 12,
        vy: -46 - Math.random() * 30,
        life: 0.7, maxLife: 0.7, size: 2 + Math.random() * 2, color: '#ffb347',
      });
    }
  }
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 22);
}

function camera() {
  return {
    x: clamp(player.x - VIEW_W / 2, 0, WORLD_W - VIEW_W),
    y: clamp(player.y - VIEW_H / 2, 0, WORLD_H - VIEW_H),
  };
}

function render(now) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  const cam = camera();
  if (state.shake > 0) {
    cam.x += (Math.random() - 0.5) * state.shake;
    cam.y += (Math.random() - 0.5) * state.shake;
  }
  drawWorld(ctx, island, state.structures, state.wolves, player, now / 1000, state.time, state.particles, cam);
  for (const f of state.floaters) {
    ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  drawHUD(ctx, state);
  if (state.mode === 'title') drawTitleScreen(ctx);
  if (state.mode === 'paused') drawPaused(ctx);
  if (state.mode === 'over') drawEndScreen(ctx, false, state.day, state.stats);
  if (state.mode === 'won') drawEndScreen(ctx, true, state.day, state.stats);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTick) / 1000);
  lastTick = now;
  update(dt);
  render(now);
  requestAnimationFrame(frame);
}

function screenToWorld(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW_W / rect.width;
  const scaleY = VIEW_H / rect.height;
  const cam = camera();
  return {
    x: (clientX - rect.left) * scaleX + cam.x,
    y: (clientY - rect.top) * scaleY + cam.y,
  };
}

canvas.addEventListener('click', (event) => {
  unlockAudio();
  if (state.mode === 'title') {
    state.mode = 'play';
    logMessage('Day 1. Gather wood, stone and berries — build before dark.');
    return;
  }
  if (state.mode === 'play') {
    const world = screenToWorld(event.clientX, event.clientY);
    playerUseAt(player, world.x, world.y, island, state.wolves, onEvent);
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  keys[key] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  if (key === 'p' && (state.mode === 'play' || state.mode === 'paused')) {
    state.mode = state.mode === 'play' ? 'paused' : 'play';
  }
  if (key === 'm') toggleMute();
  if (key === 'r' && (state.mode === 'over' || state.mode === 'won')) {
    window.location.reload();
  }
  if (state.mode !== 'play') return;
  if (key === 'q') eatBerry(player, onEvent);
  if (key === 'f') eatMeal(player, onEvent);
  if (key === 'e') gatherNearest(player, island, onEvent);
  const recipe = RECIPES.find((r) => r.key === key);
  if (recipe) craft(player, recipe, state.structures, onEvent);
});

window.addEventListener('keyup', (event) => {
  keys[event.key.toLowerCase()] = false;
});

// ---- screenshot staging: fixed scenes rendered by this same code ----
function stageShot(mode) {
  const placeNear = (kind) => {
    const node = island.nodes.find((n) => n.kind === kind && n.amount > 0);
    return node || { x: center.x, y: center.y };
  };
  if (mode === 'day') {
    state.mode = 'play';
    state.day = 1;
    state.time = 0.14;
    const tree = placeNear('tree');
    player.x = tree.x - 70;
    player.y = tree.y + 30;
    player.wood = 4;
    player.berries = 3;
    logMessage('Day 1. Gather wood, stone and berries — build before dark.');
  } else if (mode === 'craft') {
    state.mode = 'play';
    state.day = 2;
    state.time = 0.42;
    player.x = center.x;
    player.y = center.y;
    player.wood = 11;
    player.stone = 7;
    player.berries = 9;
    player.meals = 2;
    state.structures.push({ kind: 'campfire', x: center.x + 60, y: center.y + 40, lit: true, built: 0 });
    state.structures.push({ kind: 'shelter', x: center.x - 90, y: center.y + 70, lit: false, built: 0 });
    state.stats.fires = 1;
    state.stats.shelters = 1;
    state.wolves.push(...spawnWolves(island, player, 2, rand, 1));
    logMessage('Campfire built! Wolves fear its glow.');
    logMessage('Shelter built — rest here at night.');
  } else if (mode === 'night') {
    state.mode = 'play';
    state.day = 2;
    state.time = 0.78;
    player.x = center.x;
    player.y = center.y;
    player.hp = 72;
    player.hunger = 46;
    player.wood = 6;
    player.stone = 4;
    player.berries = 6;
    state.structures.push({ kind: 'campfire', x: center.x + 40, y: center.y + 50, lit: true, built: 0 });
    state.structures.push({ kind: 'shelter', x: center.x - 110, y: center.y + 60, lit: false, built: 0 });
    state.stats.fires = 1;
    state.stats.shelters = 1;
    const pack = spawnWolves(island, player, 2, rand, 3);
    pack[0].x = player.x + 190;
    pack[0].y = player.y - 60;
    pack[0].state = 'hunt';
    pack[1].x = player.x - 220;
    pack[1].y = player.y + 90;
    pack[1].state = 'hunt';
    pack[2].x = player.x + 260;
    pack[2].y = player.y + 140;
    pack[2].state = 'hunt';
    state.wolves.push(...pack);
    state.spawnedNight = 1;
    logMessage('Night 2: 3 wolves stalk the island…');
    logMessage('Stay by the fire — the cold bites out here.');
  } else if (mode === 'dawn') {
    state.mode = 'play';
    state.day = 5;
    state.time = 0.05;
    state.spawnedNight = 2;
    player.x = center.x;
    player.y = center.y;
    player.hp = 88;
    player.hunger = 71;
    player.wood = 14;
    player.stone = 9;
    player.berries = 12;
    player.meals = 3;
    state.structures.push({ kind: 'campfire', x: center.x + 50, y: center.y + 45, lit: true, built: 0 });
    state.structures.push({ kind: 'shelter', x: center.x - 100, y: center.y + 65, lit: false, built: 0 });
    state.stats.fires = 2;
    state.stats.shelters = 1;
    state.stats.wolves = 4;
    state.rain = 6;
    logMessage('Dawn of day 5. One more day — the rescue boat comes at dusk.');
    logMessage('Rain sweeps in over the island.');
  }
}

if (shotMode) stageShot(shotMode);
requestAnimationFrame(frame);
