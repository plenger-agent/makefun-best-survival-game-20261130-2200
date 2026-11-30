// The screenshot scenes behind ?shot=day|night|craft|dawn. Each one builds a
// fresh world from a fixed seed, sets the scene by hand — player, fire,
// creatures, time of day — then lets the real rules run a few steps, so the
// frame is what the game really looks like and the same seed always gives
// the same frame. Nothing here is a mock: the shot is the game.

import { DAY } from './config.js';
import { newGame, stepGame, pushToast, SCREEN_PLAY, SCREEN_WIN } from './main.js';
import { makeStructure } from './craft.js';
import { spawnEnemy, spawnMoth } from './creatures.js';
import { nearestNode } from './world.js';

const STEP = 1 / 60;

/** Put a campfire, two torches and a palisade arc around the clearing. */
function buildHome(game) {
  const c = game.world.clearing;
  game.world.structures.push(makeStructure('campfire', c.x, c.y + 30));
  game.world.structures.push(makeStructure('torch', c.x - 120, c.y - 60));
  game.world.structures.push(makeStructure('torch', c.x + 130, c.y - 40));
  game.world.structures.push(makeStructure('palisade', c.x - 90, c.y + 130));
  game.world.structures.push(makeStructure('palisade', c.x + 90, c.y + 130));
}

/** Run the real simulation for `seconds` with no input. */
function settle(game, seconds) {
  const idle = { keys: new Set(), pressed: new Set(), clicked: false, mouseX: 0, mouseY: 0 };
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (game.screen !== SCREEN_PLAY) break;
    stepGame(game, idle, STEP);
  }
}

function stageDay(game) {
  game.time = 42;
  game.phase = 'day';
  const p = game.player;
  p.inventory = { wood: 4, stone: 2, fiber: 3, berry: 5, mushroom: 1, moth: 1 };
  p.flame = 82;
  p.hunger = 88;
  const tree = nearestNode(game.world, p.x + 120, p.y - 60, 300);
  if (tree) {
    tree.hitsLeft = 2;
    p.gatherTarget = tree;
    p.gatherT = 0.3;
    p.x = tree.x - 70;
    p.y = tree.y + 40;
  }
  game.world.structures.push(makeStructure('campfire', game.world.clearing.x, game.world.clearing.y + 30));
  settle(game, 1.2);
  return game;
}

function stageNight(game) {
  game.day = 2;
  game.time = DAY.dawn + DAY.day + DAY.dusk + 12;
  game.phase = 'night';
  buildHome(game);
  const p = game.player;
  p.inventory = { wood: 6, stone: 4, fiber: 4, berry: 6, mushroom: 2, moth: 2 };
  p.flame = 78;
  p.health = 84;
  p.hunger = 72;
  p.x = game.world.clearing.x + 10;
  p.y = game.world.clearing.y + 60;
  const angles = [0.4, 1.9, 3.4, 5.1];
  for (const a of angles) {
    const w = spawnEnemy(game.rand, 'wisp', p.x, p.y);
    w.x = p.x + Math.cos(a) * 340;
    w.y = p.y + Math.sin(a) * 300;
    game.enemies.push(w);
  }
  const h = spawnEnemy(game.rand, 'howler', p.x, p.y);
  h.x = p.x - 480;
  h.y = p.y - 260;
  game.enemies.push(h);
  for (let i = 0; i < 3; i += 1) {
    game.world.moths.push(spawnMoth(game.rand, p.x + 60 + i * 50, p.y - 90 + i * 30));
  }
  game.toasts = [];
  pushToast(game, 'Night 2 — hold until dawn.');
  settle(game, 1.5);
  return game;
}

function stageCraft(game) {
  game.time = 50;
  game.phase = 'day';
  buildHome(game);
  const p = game.player;
  p.inventory = { wood: 9, stone: 5, fiber: 6, berry: 4, mushroom: 1, moth: 3 };
  p.flame = 90;
  p.buildMode = 'palisade';
  p.x = game.world.clearing.x;
  p.y = game.world.clearing.y + 60;
  game.world.structures.push(makeStructure('snare', p.x + 150, p.y - 90));
  settle(game, 0.8);
  return game;
}

function stageDawn(game) {
  game.day = 6;
  game.time = 10;
  game.phase = 'dawn';
  buildHome(game);
  const p = game.player;
  p.inventory = { wood: 5, stone: 3, fiber: 2, berry: 2, mushroom: 0, moth: 1 };
  p.flame = 64;
  p.health = 92;
  p.hunger = 80;
  p.x = game.world.clearing.x;
  p.y = game.world.clearing.y + 60;
  const w = spawnEnemy(game.rand, 'wisp', p.x, p.y);
  w.x = p.x + 260;
  w.y = p.y - 180;
  game.enemies.push(w);
  game.stats = { gathered: 87, built: 14, repelled: 23, nights: 5 };
  game.screen = SCREEN_WIN;
  settle(game, 0.6);
  game.screen = SCREEN_WIN;
  return game;
}

/**
 * Set a fresh game to the named scene (day, night, craft or dawn; any
 * other name is day) and return it, already on the play screen unless the
 * scene is the victory screen. `mouse` is where the build ghost stands
 * for the craft scene.
 */
export function stageShot(name, mouse) {
  const seeds = { day: 7, night: 11, craft: 7, dawn: 21 };
  const game = newGame(seeds[name] ?? 7);
  game.screen = SCREEN_PLAY;
  if (name === 'night') stageNight(game);
  else if (name === 'craft') stageCraft(game);
  else if (name === 'dawn') stageDawn(game);
  else stageDay(game);
  if (name === 'craft' && mouse) {
    mouse.x = 640 + 90;
    mouse.y = 360 + 120;
  }
  return game;
}
