// The Hollow's creatures: what hunts the light, what feeds it, and what
// only nips. Shades drift toward the brightest flame; glowmoths drift
// toward the flowers; thornmites guard the berry bushes by day.

import { CREATURES, WORLD } from './config.js';
import { rollFloat } from './random.js';

export const ENEMY_WISP = 'wisp';
export const ENEMY_HOWLER = 'howler';
export const ENEMY_MITE = 'mite';
export const FRIEND_MOTH = 'moth';

/** Spawn one enemy of `kind` at the world's edge, far from the player. */
export function spawnEnemy(rand, kind, px, py) {
  const spec = CREATURES[kind];
  let x = 0;
  let y = 0;
  let tries = 0;
  do {
    const side = Math.floor(rand() * 4);
    if (side === 0) {
      x = rollFloat(rand, 80, WORLD.width - 80);
      y = 90;
    } else if (side === 1) {
      x = rollFloat(rand, 80, WORLD.width - 80);
      y = WORLD.height - 90;
    } else if (side === 2) {
      x = 90;
      y = rollFloat(rand, 80, WORLD.height - 80);
    } else {
      x = WORLD.width - 90;
      y = rollFloat(rand, 80, WORLD.height - 80);
    }
    tries += 1;
  } while (tries < 8 && (x - px) ** 2 + (y - py) ** 2 < 520 * 520);
  return {
    kind,
    x,
    y,
    hp: spec.hp,
    radius: spec.radius,
    speed: spec.speed * rollFloat(rand, 0.9, 1.15),
    damage: spec.damage,
    phase: rand() * Math.PI * 2,
    state: 'hunt',
    chargeT: 0,
    hitCooldown: 0,
    wanderA: rand() * Math.PI * 2,
  };
}

/** A glowmoth, drifting over the flowers with its little lantern. */
export function spawnMoth(rand, x, y) {
  return {
    kind: FRIEND_MOTH,
    x,
    y,
    radius: CREATURES.moth.radius,
    speed: CREATURES.moth.speed * rollFloat(rand, 0.8, 1.25),
    phase: rand() * Math.PI * 2,
    homeX: x,
    homeY: y,
  };
}

function moveToward(e, tx, ty, dt, speed) {
  const dx = tx - e.x;
  const dy = ty - e.y;
  const d = Math.hypot(dx, dy) || 1;
  e.x += (dx / d) * speed * dt;
  e.y += (dy / d) * speed * dt;
}

/** The brightest thing in the world is the player; shades steer for it. */
function brightestTarget(player, structures) {
  let tx = player.x;
  let ty = player.y;
  let best = player.flame;
  for (const s of structures) {
    if (s.kind === 'campfire' && 60 > best) {
      best = 60;
      tx = s.x;
      ty = s.y;
    }
  }
  return { x: tx, y: ty };
}

/**
 * Step one enemy for `dt`. Wisps drift at the light and fade at dawn;
 * the howler telegraphs, then charges; mites nip and skitter away.
 * Returns 'hit-player' when it lands a blow, 'faded' when dawn burns it.
 */
export function stepEnemy(e, dt, game) {
  const player = game.player;
  const target = brightestTarget(player, game.world.structures);
  e.phase += dt * 3;
  if (e.hitCooldown > 0) e.hitCooldown -= dt;

  if (e.kind === ENEMY_WISP) {
    const wobble = Math.sin(e.phase) * 26;
    const dx = target.x - e.x;
    const dy = target.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const nx = dx / d;
    const ny = dy / d;
    e.x += (nx * e.speed + -ny * wobble * 0.4) * dt;
    e.y += (ny * e.speed + nx * wobble * 0.4) * dt;
    if (game.phase === 'dawn' || game.phase === 'day') return 'faded';
  } else if (e.kind === ENEMY_HOWLER) {
    if (e.state === 'hunt') {
      moveToward(e, target.x, target.y, dt, e.speed * 0.55);
      const d = Math.hypot(target.x - e.x, target.y - e.y);
      if (d < 260) {
        e.state = 'aim';
        e.chargeT = 0.7;
      }
    } else if (e.state === 'aim') {
      e.chargeT -= dt;
      if (e.chargeT <= 0) {
        e.state = 'charge';
        e.chargeT = 0.55;
        e.chargeDx = target.x - e.x;
        e.chargeDy = target.y - e.y;
        const d = Math.hypot(e.chargeDx, e.chargeDy) || 1;
        e.chargeDx /= d;
        e.chargeDy /= d;
      }
    } else {
      e.x += e.chargeDx * e.speed * 2.6 * dt;
      e.y += e.chargeDy * e.speed * 2.6 * dt;
      e.chargeT -= dt;
      if (e.chargeT <= 0) e.state = 'hunt';
    }
    if (game.phase === 'dawn' || game.phase === 'day') return 'faded';
  } else if (e.kind === ENEMY_MITE) {
    if (game.phase === 'night' || game.phase === 'dusk') {
      e.wanderA += (Math.sin(e.phase * 0.7) * 1.4) * dt;
      e.x += Math.cos(e.wanderA) * e.speed * 0.4 * dt;
      e.y += Math.sin(e.wanderA) * e.speed * 0.4 * dt;
    } else {
      moveToward(e, target.x, target.y, dt, e.speed);
    }
  }

  e.x = Math.max(30, Math.min(WORLD.width - 30, e.x));
  e.y = Math.max(30, Math.min(WORLD.height - 30, e.y));

  const pd = Math.hypot(player.x - e.x, player.y - e.y);
  if (pd < e.radius + player.radius + 2 && e.hitCooldown <= 0) {
    e.hitCooldown = 0.9;
    return 'hit-player';
  }
  return null;
}

/** Moths wander home, glowing; at night they drift toward the lantern. */
export function stepMoth(m, dt, game) {
  m.phase += dt * 2.2;
  let tx = m.homeX;
  let ty = m.homeY;
  if (game.phase === 'night' || game.phase === 'dusk') {
    tx = game.player.x;
    ty = game.player.y;
  }
  const dx = tx - m.x + Math.sin(m.phase) * 40;
  const dy = ty - m.y + Math.cos(m.phase * 0.8) * 40;
  const d = Math.hypot(dx, dy) || 1;
  const pull = Math.min(1, d / 220);
  m.x += (dx / d) * m.speed * pull * dt;
  m.y += (dy / d) * m.speed * pull * dt;
  m.x = Math.max(30, Math.min(WORLD.width - 30, m.x));
  m.y = Math.max(30, Math.min(WORLD.height - 30, m.y));
}
