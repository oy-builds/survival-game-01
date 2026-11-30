// The threat: grey wolves that prowl the island. By day they keep their distance and
// circle; after dark they hunt, and only firelight or a swung axe keeps them off. A wolf
// that reaches the campfire's glow turns away — fire is the player's best friend at night.

import { clamp, distance, mulberry32 } from './rng.js';

export function createWolf(x, y, day) {
  return {
    x,
    y,
    hp: 60,
    speed: 96 + day * 7,
    state: 'prowl',
    targetX: x,
    targetY: y,
    retarget: 0,
    biteTimer: 0,
    flash: 0,
    dead: false,
    howled: false,
  };
}

export function spawnWolves(island, player, day, rand, count) {
  const wolves = [];
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 420 + rand() * 260;
    const x = clamp(player.x + Math.cos(angle) * dist, 40, 1320);
    const y = clamp(player.y + Math.sin(angle) * dist, 40, 1000);
    wolves.push(createWolf(x, y, day));
  }
  return wolves;
}

export function updateWolves(wolves, player, structures, isNight, dt, onEvent) {
  const fire = structures.find((s) => s.kind === 'campfire' && s.lit);
  for (const wolf of wolves) {
    if (wolf.dead) continue;
    if (wolf.flash > 0) wolf.flash -= dt;
    if (wolf.biteTimer > 0) wolf.biteTimer -= dt;
    const dPlayer = distance(wolf.x, wolf.y, player.x, player.y);
    const dFire = fire ? distance(wolf.x, wolf.y, fire.x, fire.y) : Infinity;
    const scared = fire && dFire < 170;
    if (player.dead) {
      wolf.state = 'prowl';
    } else if (!isNight && wolf.state === 'hunt') {
      // Dawn breaks the hunt: a wolf that did not catch the survivor slinks off to prowl.
      wolf.state = 'prowl';
      wolf.howled = false;
    } else if (scared) {
      wolf.state = 'flee';
    } else if (isNight && dPlayer < 560) {
      wolf.state = 'hunt';
      if (!wolf.howled) {
        wolf.howled = true;
        onEvent('howl', { x: wolf.x, y: wolf.y });
      }
    } else {
      wolf.state = 'prowl';
    }

    if (wolf.state === 'hunt') {
      const dx = player.x - wolf.x;
      const dy = player.y - wolf.y;
      const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      wolf.x += (dx / len) * wolf.speed * dt;
      wolf.y += (dy / len) * wolf.speed * dt;
      if (dPlayer < 34 && wolf.biteTimer <= 0) {
        wolf.biteTimer = 1.1;
        onEvent('bite', { wolf, amount: 9 });
      }
    } else if (wolf.state === 'flee') {
      const dx = wolf.x - (fire ? fire.x : player.x);
      const dy = wolf.y - (fire ? fire.y : player.y);
      const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      wolf.x += (dx / len) * wolf.speed * 1.15 * dt;
      wolf.y += (dy / len) * wolf.speed * 1.15 * dt;
    } else {
      wolf.retarget -= dt;
      if (wolf.retarget <= 0) {
        wolf.retarget = 2 + Math.random() * 2;
        const a = Math.random() * Math.PI * 2;
        wolf.targetX = clamp(wolf.x + Math.cos(a) * 150, 40, 1320);
        wolf.targetY = clamp(wolf.y + Math.sin(a) * 150, 40, 1000);
      }
      const dx = wolf.targetX - wolf.x;
      const dy = wolf.targetY - wolf.y;
      const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      if (len > 8) {
        wolf.x += (dx / len) * 42 * dt;
        wolf.y += (dy / len) * 42 * dt;
      }
    }
    wolf.x = clamp(wolf.x, 30, 1330);
    wolf.y = clamp(wolf.y, 30, 1010);
  }
  return wolves.filter((w) => !w.dead || w.flash > 0);
}

export function wolvesAlive(wolves) {
  return wolves.filter((w) => !w.dead).length;
}

export { mulberry32 };
