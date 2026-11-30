// MOTHLIGHT's loop: one frame of simulation, one frame of drawing, and the
// state machine between title, play, pause, victory and game over.
// The game is a single fixed-step simulation so a staged screenshot scene
// and a live game run the same rules.

import { VIEW, WORLD, DAY, SPAWN, CREATURES } from './config.js';
import { buildWorld, regrowNodes } from './world.js';
import { createInput, endFrame } from './input.js';
import { makePlayer, stepPlayer, hurtPlayer } from './player.js';
import { spawnEnemy, spawnMoth, stepEnemy, stepMoth } from './creatures.js';
import { tickSnares, damagePalisade } from './craft.js';
import { drawWorld, cameraFor } from './render.js';
import {
  drawVitals, drawDayDial, drawInventory, drawCraftBar, drawBuildGhost,
  drawToasts, drawHurtFlash, drawTitle, drawPause, drawVictory, drawGameOver,
} from './hud.js';
import { phaseAt, isNight } from './daynight.js';
import { playSound, startAmbience, toggleMute } from './audio.js';
import { mulberry32, rollFloat } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const STEP = 1 / 60;

/** A fresh game: world, player, empty field, and the first toasts. */
export function newGame(seed) {
  const world = buildWorld(seed);
  const player = makePlayer(world.clearing.x, world.clearing.y - 40);
  const game = {
    seed,
    world,
    player,
    enemies: [],
    particles: [],
    toasts: [],
    screen: SCREEN_TITLE,
    time: 0,
    day: 1,
    phase: 'dawn',
    spawnT: 6,
    howlerT: SPAWN.howlerEvery,
    miteCount: 0,
    best: 0,
    stats: { gathered: 0, built: 0, repelled: 0, nights: 0 },
    rand: mulberry32(seed ^ 0x9e3779b9),
    elapsed: 0,
    over: false,
  };
  // A few moths start over the flower beds, so dusk has something to catch.
  for (let i = 0; i < 7; i += 1) {
    const f = world.nodes.filter((n) => n.kind === 'flower')[i * 5] || world.nodes[0];
    game.world.moths.push(spawnMoth(game.rand, f.x + rollFloat(game.rand, -60, 60), f.y + rollFloat(game.rand, -60, 60)));
  }
  pushToast(game, 'Gather wood, stone and berries before dusk.');
  return game;
}

export function pushToast(game, text) {
  game.toasts.push({ text, life: 5 });
  if (game.toasts.length > 3) game.toasts.shift();
}

function burst(game, x, y, color, n, speed) {
  for (let i = 0; i < n; i += 1) {
    const a = game.rand() * Math.PI * 2;
    const v = speed * (0.4 + game.rand() * 0.8);
    game.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.6 + game.rand() * 0.4,
      maxLife: 1,
      size: 2 + game.rand() * 3,
      color,
    });
  }
}

/** What a player event sounds and looks like. */
function onPlayerEvent(game, kind, x, y) {
  if (kind === 'chop') {
    playSound('chop');
    burst(game, x, y, '#c9a86a', 6, 60);
  } else if (kind === 'pickup') {
    playSound('pickup');
    burst(game, x, y, '#ffd166', 8, 70);
  } else if (kind === 'moth') {
    playSound('moth');
    burst(game, x, y, '#ffd166', 12, 90);
  } else if (kind === 'build') {
    playSound('build');
    burst(game, x, y, '#c9a86a', 10, 80);
  } else if (kind === 'eat') {
    playSound('eat');
  } else if (kind === 'swing') {
    playSound('swing');
  } else if (kind === 'repel') {
    playSound('repel');
    game.stats.repelled += 1;
    burst(game, x, y, '#b388eb', 10, 120);
  }
}

/** Night pressure: wisps trickle in, more of them the brighter the flame. */
function spawnStep(game, dt) {
  const night = isNight(game.time);
  if (!night) return;
  game.spawnT -= dt;
  if (game.spawnT <= 0) {
    const interval = Math.max(2.2, SPAWN.wispBase - game.player.flame * SPAWN.wispPerFlame);
    game.spawnT = interval;
    game.enemies.push(spawnEnemy(game.rand, 'wisp', game.player.x, game.player.y));
  }
  if (game.day >= SPAWN.howlerNight) {
    game.howlerT -= dt;
    if (game.howlerT <= 0) {
      game.howlerT = SPAWN.howlerEvery;
      game.enemies.push(spawnEnemy(game.rand, 'howler', game.player.x, game.player.y));
      playSound('howl');
      pushToast(game, 'Something big stirs in the dark…');
    }
  }
}

/** Daytime mites: a few nip at the berry bushes while the sun is up. */
function miteStep(game, dt) {
  if (game.phase !== 'day') return;
  game.miteCount -= dt;
  if (game.miteCount <= 0) {
    game.miteCount = 14;
    const mites = game.enemies.filter((e) => e.kind === 'mite').length;
    if (mites < SPAWN.miteDay) {
      game.enemies.push(spawnEnemy(game.rand, 'mite', game.player.x, game.player.y));
    }
  }
}

/** One fixed simulation step: clock, player, creatures, structures, spawns. */
export function stepGame(game, input, dt) {
  const prevPhase = game.phase;
  game.time += dt;
  game.elapsed += dt;
  if (game.time >= DAY.length) {
    game.time -= DAY.length;
    game.day += 1;
    regrowNodes(game.world);
    if (game.day > DAY.nightsToWin) {
      game.screen = SCREEN_WIN;
      game.stats.nights = DAY.nightsToWin;
      playSound('win');
      return;
    }
  }
  game.phase = phaseAt(game.time);

  if (prevPhase !== game.phase) {
    if (game.phase === 'dusk') pushToast(game, 'Dusk — the shades are waking. Feed your flame.');
    if (game.phase === 'night') {
      pushToast(game, `Night ${game.day} — hold until dawn.`);
      game.stats.nights = game.day;
    }
    if (game.phase === 'dawn') {
      playSound('dawn');
      pushToast(game, `Dawn of day ${game.day} — you made it.`);
      game.enemies = game.enemies.filter((e) => e.kind === 'mite');
    }
  }

  const camera = cameraFor(game.player.x, game.player.y);
  const dead = stepPlayer(game.player, game, input, camera, dt, (k, x, y) => onPlayerEvent(game, k, x, y));
  game.stats.gathered = game.player.gathered;
  game.stats.built = game.player.built;
  if (dead === 'dead') {
    game.screen = SCREEN_OVER;
    game.best = Math.max(game.best, game.stats.nights);
    playSound('lose');
    return;
  }

  // Enemies hunt, hit, fade at dawn; the swing's repel already shoved them.
  for (let i = game.enemies.length - 1; i >= 0; i -= 1) {
    const e = game.enemies[i];
    const result = stepEnemy(e, dt, game);
    if (result === 'faded') {
      burst(game, e.x, e.y, '#b388eb', 10, 80);
      game.enemies.splice(i, 1);
    } else if (result === 'hit-player') {
      hurtPlayer(game.player, e.damage, e.x, e.y);
      playSound('hurt');
      burst(game, game.player.x, game.player.y, '#c94f6d', 10, 90);
      if (game.player.health <= 0) {
        game.screen = SCREEN_OVER;
        game.best = Math.max(game.best, game.stats.nights);
        playSound('lose');
        return;
      }
    } else if (e.hp <= 0) {
      burst(game, e.x, e.y, '#b388eb', 12, 100);
      game.enemies.splice(i, 1);
    }
  }

  // Palisades stop shades: an enemy on a palisade chews it instead of passing.
  for (const e of game.enemies) {
    for (const s of game.world.structures) {
      if (s.kind !== 'palisade') continue;
      if (Math.hypot(e.x - s.x, e.y - s.y) < 34) {
        e.x += (e.x - s.x) * 0.02;
        e.y += (e.y - s.y) * 0.02;
        if (e.hitCooldown <= 0) {
          e.hitCooldown = 1.2;
          const broken = damagePalisade(game.world.structures, s);
          if (broken) {
            burst(game, s.x, s.y, '#8a6a3a', 12, 90);
            playSound('chop');
          }
        }
      }
    }
  }

  for (const m of game.world.moths) stepMoth(m, dt, game);
  tickSnares(game.world.structures, dt, (s) => {
    game.world.moths.push(spawnMoth(game.rand, s.x + rollFloat(game.rand, -30, 30), s.y + rollFloat(game.rand, -30, 30)));
    pushToast(game, 'Your snare caught a glowmoth.');
  });

  // Moths breed slowly over the flowers, so the flame never starves.
  if (game.world.moths.length < 9 && game.rand() < dt * 0.08) {
    const f = game.world.nodes.filter((n) => n.kind === 'flower')[Math.floor(game.rand() * 40)] || game.world.nodes[0];
    game.world.moths.push(spawnMoth(game.rand, f.x, f.y));
  }

  spawnStep(game, dt);
  miteStep(game, dt);

  for (let i = game.particles.length - 1; i >= 0; i -= 1) {
    const pt = game.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.life <= 0) game.particles.splice(i, 1);
  }
  for (let i = game.toasts.length - 1; i >= 0; i -= 1) {
    game.toasts[i].life -= dt * 0.4;
    if (game.toasts[i].life <= 0) game.toasts.splice(i, 1);
  }
  for (const s of game.world.structures) s.age += dt;
}

/** One frame of drawing: world, then HUD, then the screen over it. */
export function drawGame(ctx, game, input) {
  const cam = drawWorld(ctx, game, game.time);
  if (game.screen === SCREEN_PLAY || game.screen === SCREEN_PAUSE) {
    drawVitals(ctx, game.player);
    drawDayDial(ctx, game);
    drawInventory(ctx, game.player);
    drawCraftBar(ctx, game.player, game.player.buildMode);
    drawBuildGhost(ctx, game.player, input.mouseX, input.mouseY, cam);
    drawToasts(ctx, game.toasts);
    drawHurtFlash(ctx, game.player);
  }
  if (game.screen === SCREEN_TITLE) drawTitle(ctx, game.best);
  if (game.screen === SCREEN_PAUSE) drawPause(ctx);
  if (game.screen === SCREEN_WIN) drawVictory(ctx, game.stats);
  if (game.screen === SCREEN_OVER) drawGameOver(ctx, game.stats);
}

/** Boot the game on `canvas`: loop, input, and the title screen. */
export function boot(canvas) {
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);
  const seed = (Date.now() % 100000) | 0;
  let game = newGame(seed);
  let last = performance.now();
  let acc = 0;

  window.addEventListener('error', (event) => {
    ctx.fillStyle = '#a00';
    ctx.font = '16px monospace';
    ctx.fillText(`error: ${event.message}`, 20, 40);
  });

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (input.pressed.has('m')) toggleMute();
    if (input.pressed.has('p') && (game.screen === SCREEN_PLAY || game.screen === SCREEN_PAUSE)) {
      game.screen = game.screen === SCREEN_PLAY ? SCREEN_PAUSE : SCREEN_PLAY;
    }
    if (game.screen === SCREEN_TITLE && input.clicked) {
      game.screen = SCREEN_PLAY;
      startAmbience();
    }
    if ((game.screen === SCREEN_OVER || game.screen === SCREEN_WIN) && input.pressed.has('r')) {
      const prevBest = game.best;
      game = newGame((Date.now() % 100000) | 0);
      game.best = prevBest;
      game.screen = SCREEN_PLAY;
    }
    if (game.screen === SCREEN_PLAY) {
      acc += dt;
      while (acc >= STEP) {
        stepGame(game, input, STEP);
        acc -= STEP;
        if (game.screen !== SCREEN_PLAY) break;
      }
    }
    drawGame(ctx, game, input);
    endFrame(input);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
