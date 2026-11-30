// Wren, the lantern-keeper: movement, gathering, the flame, hunger and
// health, the lantern swing, and placing what she builds. The player is
// the only thing in the game that spends the flame on purpose.

import { PLAYER, FLAME, VITALS, WORLD } from './config.js';
import { nearestNode, spendNode } from './world.js';
import { canAfford, payCost, makeStructure, recipeList } from './craft.js';
import { isNight } from './daynight.js';

/** A fresh player, standing in the home clearing at dawn of day one. */
export function makePlayer(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    radius: PLAYER.radius,
    facing: 1,
    health: VITALS.healthMax,
    hunger: VITALS.hungerMax,
    flame: FLAME.start,
    inventory: { wood: 0, stone: 0, fiber: 0, berry: 3, mushroom: 0, moth: 0 },
    gatherTarget: null,
    gatherT: 0,
    swingT: 0,
    swingCooldown: 0,
    swingHit: false,
    hurtT: 0,
    buildMode: null,
    buildGhost: null,
    steps: 0,
    gathered: 0,
    built: 0,
    nights: 0,
  };
}

/** Move the player with WASD/arrows, clamped inside the world. */
function movePlayer(p, input, dt) {
  let mx = 0;
  let my = 0;
  if (input.keys.has('a') || input.keys.has('ArrowLeft')) mx -= 1;
  if (input.keys.has('d') || input.keys.has('ArrowRight')) mx += 1;
  if (input.keys.has('w') || input.keys.has('ArrowUp')) my -= 1;
  if (input.keys.has('s') || input.keys.has('ArrowDown')) my += 1;
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    p.x += (mx / len) * PLAYER.speed * dt;
    p.y += (my / len) * PLAYER.speed * dt;
    p.facing = mx === 0 ? p.facing : Math.sign(mx);
    p.steps += dt * 8;
  }
  p.x = Math.max(24, Math.min(WORLD.width - 24, p.x));
  p.y = Math.max(24, Math.min(WORLD.height - 24, p.y));
}

/** The mouse position in world coordinates, through the camera. */
function mouseWorld(input, camera) {
  return { x: input.mouseX + camera.x, y: input.mouseY + camera.y };
}

/** The nearest moth inside the player's reach, or null. */
function nearestMoth(world, x, y) {
  let best = null;
  let bestD = PLAYER.reach * PLAYER.reach;
  for (const m of world.moths) {
    const dx = m.x - x;
    const dy = m.y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = m;
    }
  }
  return best;
}

/** A click gathers the nearest node or catches the nearest moth. */
function clickGather(p, game, input, camera, onEvent) {
  const w = mouseWorld(input, camera);
  const moth = nearestMoth(game.world, w.x, w.y);
  if (moth) {
    const i = game.world.moths.indexOf(moth);
    if (i >= 0) game.world.moths.splice(i, 1);
    p.inventory.moth += 1;
    p.flame = Math.min(FLAME.max, p.flame + FLAME.mothFeed);
    p.gathered += 1;
    onEvent('moth', moth.x, moth.y);
    return;
  }
  const node = nearestNode(game.world, w.x, w.y, PLAYER.reach);
  if (node) {
    p.gatherTarget = node;
    p.gatherT = PLAYER.gatherTime;
    onEvent('chop', node.x, node.y);
  }
}

/** Finish a gather: the node yields, and Wren pockets it. */
function finishGather(p, game, onEvent) {
  const node = p.gatherTarget;
  if (!node || !node.alive) {
    p.gatherTarget = null;
    return;
  }
  const spec = { tree: 'wood', rock: 'stone', bush: 'berry', grass: 'fiber', shroom: 'mushroom' }[node.kind];
  const amount = node.kind === 'bush' ? 2 : node.kind === 'tree' || node.kind === 'rock' ? 2 : 1;
  spendNode(game.world, node);
  p.inventory[spec] += amount;
  p.gathered += 1;
  onEvent('pickup', node.x, node.y);
  p.gatherTarget = null;
}

/** The lantern swing: a burst of light that shoves shades back, at a cost. */
function swingLantern(p, game, onEvent) {
  if (p.swingCooldown > 0 || p.flame < FLAME.swingCost) return;
  p.flame -= FLAME.swingCost;
  p.swingT = 0.28;
  p.swingCooldown = PLAYER.swingCooldown;
  p.swingHit = false;
  onEvent('swing', p.x, p.y);
}

/** Eat a berry: hunger back, a little health with it. */
function eatBerry(p, onEvent) {
  if (p.inventory.berry <= 0) return;
  p.inventory.berry -= 1;
  p.hunger = Math.min(VITALS.hungerMax, p.hunger + VITALS.berryHunger);
  p.health = Math.min(VITALS.healthMax, p.health + VITALS.berryHeal);
  onEvent('eat', p.x, p.y);
}

/** Eat a mushroom: hunger, no healing, and a warning wobble. */
function eatMushroom(p, onEvent) {
  if (p.inventory.mushroom <= 0) return;
  p.inventory.mushroom -= 1;
  p.hunger = Math.min(VITALS.hungerMax, p.hunger + VITALS.mushroomHunger);
  onEvent('eat', p.x, p.y);
}

/** Pick a recipe to place, or cancel the ghost with the same key. */
function chooseBuild(p, key) {
  const recipe = recipeList().find((r) => r.key === key);
  if (!recipe) return;
  p.buildMode = p.buildMode === recipe.id ? null : recipe.id;
}

/** Place the chosen structure where the ghost stands, if it can be paid. */
function placeBuild(p, game, input, camera, onEvent) {
  if (!p.buildMode) return false;
  const recipe = recipeList().find((r) => r.id === p.buildMode);
  if (!recipe || !canAfford(p.inventory, recipe)) return false;
  const w = mouseWorld(input, camera);
  const dx = w.x - p.x;
  const dy = w.y - p.y;
  const d = Math.hypot(dx, dy);
  if (d > 170) return false;
  payCost(p.inventory, recipe);
  game.world.structures.push(makeStructure(recipe.id, w.x, w.y));
  p.built += 1;
  onEvent('build', w.x, w.y);
  p.buildMode = null;
  return true;
}

/**
 * One frame of the player: move, gather, swing, eat, build, and the slow
 * drains of flame and hunger. `onEvent` carries (kind, x, y) for sound
 * and particles. Returns 'dead' when health reaches zero.
 */
export function stepPlayer(p, game, input, camera, dt, onEvent) {
  if (p.hurtT > 0) p.hurtT -= dt;
  if (p.swingCooldown > 0) p.swingCooldown -= dt;
  if (p.swingT > 0) p.swingT -= dt;

  movePlayer(p, input, dt);

  if (input.pressed.has('e')) eatBerry(p, onEvent);
  if (input.pressed.has('r')) eatMushroom(p, onEvent);
  if (input.pressed.has(' ')) swingLantern(p, game, onEvent);
  for (const key of ['1', '2', '3', '4']) {
    if (input.pressed.has(key)) chooseBuild(p, key);
  }
  if (input.pressed.has('Escape') || input.pressed.has('q')) p.buildMode = null;

  if (input.clicked) {
    if (p.buildMode) {
      if (!placeBuild(p, game, input, camera, onEvent)) {
        p.gatherTarget = null;
      }
    } else {
      clickGather(p, game, input, camera, onEvent);
    }
  }

  if (p.gatherTarget) {
    p.gatherT -= dt;
    if (p.gatherT <= 0) finishGather(p, game, onEvent);
  }

  // The flame always burns; the night burns it faster. Cold bites when it
  // is out and the dark is up.
  const night = isNight(game.time);
  p.flame = Math.max(0, p.flame - (night ? FLAME.drainNight : FLAME.drainDay) * dt);
  p.hunger = Math.max(0, p.hunger - VITALS.hungerDrain * dt);

  const nearFire = game.world.structures.some(
    (s) => (s.kind === 'campfire' || s.kind === 'torch') && Math.hypot(s.x - p.x, s.y - p.y) < (s.light || 0) * 0.7,
  );
  if (nearFire && p.health < VITALS.healthMax) {
    p.health = Math.min(VITALS.healthMax, p.health + VITALS.campfireHeal * dt);
  }
  if (p.flame <= 0 && night) p.health -= FLAME.coldDrain * dt;
  if (p.hunger <= 0) p.health -= VITALS.starveDrain * dt;

  // The swing shoves every shade in its arc back, once per swing.
  if (p.swingT > 0 && !p.swingHit) {
    p.swingHit = true;
    for (const e of game.enemies) {
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < PLAYER.swingRange + e.radius) {
        const push = 260;
        e.x += (dx / (d || 1)) * push * 0.12;
        e.y += (dy / (d || 1)) * push * 0.12;
        if (e.kind === 'wisp') e.hp -= 1;
        onEvent('repel', e.x, e.y);
      }
    }
  }

  if (p.health <= 0) {
    p.health = 0;
    return 'dead';
  }
  return null;
}

/** Hurt the player: knockback, a red flash, and the sound of it. */
export function hurtPlayer(p, damage, fromX, fromY) {
  if (p.hurtT > 0) return;
  p.health = Math.max(0, p.health - damage);
  p.hurtT = 0.7;
  const dx = p.x - fromX;
  const dy = p.y - fromY;
  const d = Math.hypot(dx, dy) || 1;
  p.x += (dx / d) * 26;
  p.y += (dy / d) * 26;
}
