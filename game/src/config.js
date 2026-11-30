// MOTHLIGHT — tuning, palette and rules in one place.
// The whole game reads its numbers from here, so a balance change is one edit.

// Canvas the game draws into (the page letterboxes it to the window).
export const VIEW = { width: 1280, height: 720 };

// The world is bigger than the screen; the camera follows the lantern.
export const WORLD = { width: 2560, height: 1920 };

// One day in seconds, split into its four moods. Five nights stand between
// Wren and the dawn of day six, which is the win.
export const DAY = {
  length: 120,
  dawn: 12,
  day: 55,
  dusk: 10,
  night: 43,
  nightsToWin: 5,
};

// The lantern flame: the game's one resource that is also its danger.
// Flame drains always, faster at night; it is the light radius, and shades
// are drawn to it — a big flame lights more ground and calls more of them.
export const FLAME = {
  max: 100,
  start: 70,
  drainDay: 0.32,
  drainNight: 0.85,
  mothFeed: 26,
  swingCost: 6,
  lightBase: 95,
  lightPerFlame: 1.7,
  coldDrain: 2.2,
};

// Hunger and health.
export const VITALS = {
  healthMax: 100,
  hungerMax: 100,
  hungerDrain: 0.45,
  starveDrain: 1.6,
  berryHunger: 26,
  berryHeal: 5,
  mushroomHunger: 16,
  campfireHeal: 2.4,
  wispHit: 8,
  howlerHit: 18,
  miteHit: 4,
};

// The player: Wren, the lantern-keeper.
export const PLAYER = {
  radius: 15,
  speed: 215,
  reach: 92,
  gatherTime: 0.55,
  swingArc: 1.9,
  swingRange: 78,
  swingCooldown: 0.55,
};

// What a node yields, and how many hits it takes to give it up.
export const NODES = {
  tree: { hits: 3, yield: { wood: 2 }, respawnDay: 2 },
  rock: { hits: 3, yield: { stone: 2 }, respawnDay: 3 },
  bush: { hits: 1, yield: { berry: 2 }, respawnDay: 1 },
  grass: { hits: 1, yield: { fiber: 1 }, respawnDay: 1 },
  shroom: { hits: 1, yield: { mushroom: 1 }, respawnDay: 2 },
};

// Crafting recipes: what a build costs, and what it does once placed.
export const RECIPES = {
  campfire: {
    name: 'Campfire',
    cost: { wood: 3, stone: 2 },
    light: 230,
    key: '1',
    blurb: 'Warm light. Heals nearby, shades keep their distance.',
  },
  torch: {
    name: 'Torch',
    cost: { wood: 1, fiber: 1 },
    light: 150,
    key: '2',
    blurb: 'A planted flame. Banks your light into safe ground.',
  },
  palisade: {
    name: 'Palisade',
    cost: { wood: 4 },
    light: 0,
    key: '3',
    blurb: 'Sharpened stakes. Blocks shades until they chew through.',
  },
  snare: {
    name: 'Snare',
    cost: { fiber: 2, wood: 1 },
    light: 0,
    key: '4',
    blurb: 'Catches a glowmoth on its own every little while.',
  },
};

// The night's creatures.
export const CREATURES = {
  wisp: { radius: 13, speed: 62, hp: 1, damage: VITALS.wispHit, color: '#8b7ff0' },
  howler: { radius: 24, speed: 96, hp: 3, damage: VITALS.howlerHit, color: '#c94f6d' },
  mite: { radius: 9, speed: 88, hp: 1, damage: VITALS.miteHit, color: '#7fb069' },
  moth: { radius: 7, speed: 46, color: '#ffd166' },
};

// Night spawn pressure: a base trickle, plus more shades the brighter the flame.
export const SPAWN = {
  wispBase: 7.5,
  wispPerFlame: 0.09,
  howlerNight: 3,
  howlerEvery: 26,
  miteDay: 4,
};

// Palette: dusk greens, warm lantern amber, cold shade violet.
export const PALETTE = {
  grassDay: '#5d8a4a',
  grassNight: '#1d2f24',
  dirt: '#6b543a',
  water: '#3f7d8c',
  treeTrunk: '#5a3d28',
  treeLeaf: '#2f6b34',
  treeLeafDark: '#224f28',
  rock: '#8a8d94',
  rockDark: '#5f6268',
  berry: '#c94f6d',
  player: '#f2e3c6',
  playerCloak: '#7a4a2b',
  lanternGlow: '#ffb347',
  hudWood: '#8a5a2b',
  hudParchment: '#f4e8c8',
  hudInk: '#2b2118',
};
