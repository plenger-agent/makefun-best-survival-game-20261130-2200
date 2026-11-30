// The Hollow itself: terrain, resource nodes and the structures Wren builds.
// Everything in the world is placed from a seed, so the same seed always
// grows the same clearing, the same pond and the same berry bushes.

import { WORLD, NODES } from './config.js';
import { mulberry32, rollFloat, rollInt } from './random.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_GRASS = 'grass';
export const KIND_SHROOM = 'shroom';
export const KIND_FLOWER = 'flower';

const MARGIN = 90;
const POND = { x: 1960, y: 480, rx: 230, ry: 150 };
const CLEARING = { x: 1280, y: 960, r: 260 };

function farFromPond(x, y, pad) {
  const dx = (x - POND.x) / (POND.rx + pad);
  const dy = (y - POND.y) / (POND.ry + pad);
  return dx * dx + dy * dy > 1;
}

function farFromClearing(x, y, pad) {
  const dx = x - CLEARING.x;
  const dy = y - CLEARING.y;
  return dx * dx + dy * dy > (CLEARING.r + pad) * (CLEARING.r + pad);
}

/** One resource node: a tree, rock, bush, grass tuft or mushroom ring. */
function makeNode(rand, kind, x, y) {
  const spec = NODES[kind];
  return {
    kind,
    x,
    y,
    hitsLeft: spec.hits,
    maxHits: spec.hits,
    alive: true,
    regrowIn: 0,
    sway: rand() * Math.PI * 2,
    size: rollFloat(rand, 0.85, 1.2),
  };
}

/**
 * Grow a whole world from `seed`: the pond, the home clearing, and the
 * scattered nodes. Nodes keep a little distance from each other so the
 * map reads as forest, not clutter.
 */
export function buildWorld(seed) {
  const rand = mulberry32(seed);
  const nodes = [];
  const placed = [];
  const counts = { tree: 64, rock: 26, bush: 30, grass: 70, shroom: 18, flower: 46 };

  function spotFree(x, y, gap) {
    for (let i = 0; i < placed.length; i += 1) {
      const dx = placed[i].x - x;
      const dy = placed[i].y - y;
      if (dx * dx + dy * dy < gap * gap) return false;
    }
    return true;
  }

  for (const [kind, count] of Object.entries(counts)) {
    for (let n = 0; n < count; n += 1) {
      let x = 0;
      let y = 0;
      let tries = 0;
      do {
        x = rollFloat(rand, MARGIN, WORLD.width - MARGIN);
        y = rollFloat(rand, MARGIN, WORLD.height - MARGIN);
        tries += 1;
      } while (
        tries < 24 &&
        (!farFromPond(x, y, 26) || !farFromClearing(x, y, 30) || !spotFree(x, y, kind === KIND_TREE ? 96 : 54))
      );
      if (tries >= 24) continue;
      placed.push({ x, y });
      if (kind === KIND_FLOWER) {
        nodes.push({ kind, x, y, alive: true, sway: rand() * Math.PI * 2, size: rollFloat(rand, 0.8, 1.2) });
      } else {
        nodes.push(makeNode(rand, kind, x, y));
      }
    }
  }

  // A ring of old pines hems the clearing in, so home always reads as home.
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2 + rand() * 0.2;
    const r = CLEARING.r + 46 + rand() * 30;
    const x = CLEARING.x + Math.cos(a) * r;
    const y = CLEARING.y + Math.sin(a) * r;
    nodes.push(makeNode(rand, KIND_TREE, x, y));
  }

  return {
    seed,
    nodes,
    pond: POND,
    clearing: CLEARING,
    structures: [],
    day: 1,
    time: 0,
    // Moths drift over the flower beds; their positions are simulation state.
    moths: [],
    motes: [],
  };
}

/** The nearest living node of any kind to (x, y) inside `range`, or null. */
export function nearestNode(world, x, y, range) {
  let best = null;
  let bestD = range * range;
  for (const node of world.nodes) {
    if (!node.alive || node.kind === KIND_FLOWER) continue;
    const dx = node.x - x;
    const dy = node.y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  }
  return best;
}

/** Nodes regrow on their own schedule: a new day brings back what was taken. */
export function regrowNodes(world) {
  for (const node of world.nodes) {
    if (node.alive || node.kind === KIND_FLOWER) continue;
    const spec = NODES[node.kind];
    node.regrowIn -= 1;
    if (node.regrowIn <= 0) {
      node.alive = true;
      node.hitsLeft = spec.hits;
    }
  }
}

/** Mark a node spent: it yields once, then needs its regrow days. */
export function spendNode(world, node) {
  node.hitsLeft -= 1;
  if (node.hitsLeft <= 0) {
    node.alive = false;
    node.regrowIn = NODES[node.kind].respawnDay;
  }
}
