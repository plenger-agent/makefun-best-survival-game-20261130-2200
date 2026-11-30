// Crafting and building: turn what Wren gathered into what keeps her alive.
// A recipe is a cost and a structure; placing one spends the flame's
// attention for a moment, then banks light into the ground itself.

import { RECIPES } from './config.js';

export const STRUCT_CAMPFIRE = 'campfire';
export const STRUCT_TORCH = 'torch';
export const STRUCT_PALISADE = 'palisade';
export const STRUCT_SNARE = 'snare';

/** The four buildable things, in HUD order, with their keys and costs. */
export function recipeList() {
  return [RECIPES.campfire, RECIPES.torch, RECIPES.palisade, RECIPES.snare].map((r, i) => ({
    id: ['campfire', 'torch', 'palisade', 'snare'][i],
    ...r,
  }));
}

/** True when `inventory` can pay `recipe`'s cost. */
export function canAfford(inventory, recipe) {
  return Object.entries(recipe.cost).every(([item, n]) => (inventory[item] ?? 0) >= n);
}

/** Spend `recipe`'s cost from `inventory` (call only after canAfford). */
export function payCost(inventory, recipe) {
  for (const [item, n] of Object.entries(recipe.cost)) inventory[item] -= n;
}

/** A structure standing in the world: its kind, place, light and hit points. */
export function makeStructure(kind, x, y) {
  const base = { kind, x, y, age: 0, light: 0, hp: 0, maxHp: 0, catchIn: 0 };
  if (kind === STRUCT_CAMPFIRE) {
    base.light = RECIPES.campfire.light;
    base.hp = 999;
    base.maxHp = 999;
  } else if (kind === STRUCT_TORCH) {
    base.light = RECIPES.torch.light;
    base.hp = 999;
    base.maxHp = 999;
  } else if (kind === STRUCT_PALISADE) {
    base.hp = 3;
    base.maxHp = 3;
  } else if (kind === STRUCT_SNARE) {
    base.catchIn = 24;
    base.hp = 999;
    base.maxHp = 999;
  }
  return base;
}

/** All the light the structures give off: campfires and torches. */
export function structureLights(structures) {
  const lights = [];
  for (const s of structures) {
    if (s.light > 0) lights.push({ x: s.x, y: s.y, r: s.light, flicker: s.age });
  }
  return lights;
}

/** A snare that has waited long enough catches a moth, then resets. */
export function tickSnares(structures, dt, onCatch) {
  for (const s of structures) {
    if (s.kind !== STRUCT_SNARE) continue;
    s.catchIn -= dt;
    if (s.catchIn <= 0) {
      s.catchIn = 24;
      onCatch(s);
    }
  }
}

/** Shades chew palisades: one hit, and a broken one is gone. */
export function damagePalisade(structures, structure) {
  structure.hp -= 1;
  if (structure.hp <= 0) {
    const i = structures.indexOf(structure);
    if (i >= 0) structures.splice(i, 1);
    return true;
  }
  return false;
}
