// Drawing the world: ground, pond, nodes, structures, creatures and the
// lantern light that makes the night readable. Everything here is canvas
// vector art, drawn fresh every frame — no image files ship with the game.

import { VIEW, WORLD, PALETTE } from './config.js';
import { darknessAt, skyAt, sunArc } from './daynight.js';

/** A stable hash of tile coordinates, for ground texture that never moves. */
function tileHash(tx, ty) {
  let h = (tx * 374761393 + ty * 668265263) | 0;
  h = (h ^ (h >> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

/** The camera: centred on the player, clamped inside the world. */
export function cameraFor(px, py) {
  return {
    x: Math.max(0, Math.min(WORLD.width - VIEW.width, px - VIEW.width / 2)),
    y: Math.max(0, Math.min(WORLD.height - VIEW.height, py - VIEW.height / 2)),
  };
}

function drawGround(ctx, cam, time, world) {
  const dark = darknessAt(time);
  const grass = dark > 0.5 ? PALETTE.grassNight : PALETTE.grassDay;
  ctx.fillStyle = grass;
  ctx.fillRect(cam.x - 4, cam.y - 4, VIEW.width + 8, VIEW.height + 8);

  // Dirt patches and grass tufts, hashed per tile so they never shimmer.
  const tile = 96;
  const x0 = Math.floor(cam.x / tile);
  const y0 = Math.floor(cam.y / tile);
  for (let ty = y0; ty <= y0 + VIEW.height / tile + 1; ty += 1) {
    for (let tx = x0; tx <= x0 + VIEW.width / tile + 1; tx += 1) {
      const h = tileHash(tx, ty);
      const cx = tx * tile + h * 60;
      const cy = ty * tile + ((h * 7919) % 1) * 60;
      if (h < 0.14) {
        ctx.fillStyle = dark > 0.5 ? '#2a2118' : PALETTE.dirt;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 34, 20, h * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (h < 0.42) {
        ctx.strokeStyle = dark > 0.5 ? '#2c4a30' : '#4a7a3d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let b = -1; b <= 1; b += 1) {
          ctx.moveTo(cx + b * 7, cy);
          ctx.quadraticCurveTo(cx + b * 7 + 3, cy - 12, cx + b * 9, cy - 16);
        }
        ctx.stroke();
      }
    }
  }

  // The pond, north-east, with a slow shimmer.
  const p = world.pond;
  ctx.fillStyle = dark > 0.5 ? '#16323e' : PALETTE.water;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx - 12, p.ry - 9, 0, Math.PI * 0.15, Math.PI * 0.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx - 40, p.ry - 26, 0, Math.PI * 1.1, Math.PI * 1.5);
  ctx.stroke();
}

function drawNode(ctx, node, time) {
  if (!node.alive) return;
  const sway = Math.sin(time * 1.4 + node.sway) * 2;
  const s = node.size;
  if (node.kind === 'tree') {
    ctx.fillStyle = PALETTE.treeTrunk;
    ctx.fillRect(node.x - 5 * s, node.y - 6, 10 * s, 22);
    ctx.fillStyle = PALETTE.treeLeafDark;
    ctx.beginPath();
    ctx.arc(node.x + sway, node.y - 26 * s, 26 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.treeLeaf;
    ctx.beginPath();
    ctx.arc(node.x - 8 * s + sway, node.y - 34 * s, 20 * s, 0, Math.PI * 2);
    ctx.arc(node.x + 10 * s + sway, node.y - 32 * s, 18 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (node.kind === 'rock') {
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    ctx.moveTo(node.x - 18 * s, node.y + 8);
    ctx.lineTo(node.x - 10 * s, node.y - 14 * s);
    ctx.lineTo(node.x + 8 * s, node.y - 16 * s);
    ctx.lineTo(node.x + 18 * s, node.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.moveTo(node.x - 12 * s, node.y + 4);
    ctx.lineTo(node.x - 6 * s, node.y - 10 * s);
    ctx.lineTo(node.x + 8 * s, node.y - 11 * s);
    ctx.lineTo(node.x + 12 * s, node.y + 4);
    ctx.closePath();
    ctx.fill();
  } else if (node.kind === 'bush') {
    ctx.fillStyle = '#2f6b34';
    ctx.beginPath();
    ctx.arc(node.x - 10 * s, node.y, 13 * s, 0, Math.PI * 2);
    ctx.arc(node.x + 10 * s, node.y - 2, 13 * s, 0, Math.PI * 2);
    ctx.arc(node.x, node.y - 10 * s, 14 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.berry;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(node.x - 12 * s + i * 8 * s, node.y - 6 * s + (i % 2) * 7, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (node.kind === 'grass') {
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let b = -2; b <= 2; b += 1) {
      ctx.moveTo(node.x + b * 5, node.y + 4);
      ctx.quadraticCurveTo(node.x + b * 5 + sway, node.y - 10, node.x + b * 7 + sway, node.y - 16);
    }
    ctx.stroke();
  } else if (node.kind === 'shroom') {
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(node.x - 3, node.y - 4, 6, 10);
    ctx.fillStyle = '#c94f6d';
    ctx.beginPath();
    ctx.arc(node.x, node.y - 4, 9 * s, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f4e8c8';
    ctx.beginPath();
    ctx.arc(node.x - 4, node.y - 8, 1.8, 0, Math.PI * 2);
    ctx.arc(node.x + 3, node.y - 10, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (node.kind === 'flower') {
    const cols = ['#e88bb0', '#ffd166', '#b388eb', '#ff9f5a'];
    ctx.fillStyle = cols[Math.floor(node.sway * 10) % 4];
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(node.x + Math.cos(a) * 5, node.y + Math.sin(a) * 5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(node.x, node.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (node.hitsLeft < node.maxHits) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(node.x - 12, node.y - 52 * s, 24 * (node.hitsLeft / node.maxHits), 3);
  }
}

function drawStructure(ctx, s, time) {
  const flick = Math.sin(time * 9 + s.x) * 0.5 + Math.sin(time * 13 + s.y) * 0.5;
  if (s.kind === 'campfire') {
    ctx.fillStyle = '#6f6a63';
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(s.x + Math.cos(a) * 22, s.y + Math.sin(a) * 16, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#5a3d28';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(s.x - 12, s.y + 6);
    ctx.lineTo(s.x + 12, s.y - 4);
    ctx.moveTo(s.x - 12, s.y - 4);
    ctx.lineTo(s.x + 12, s.y + 6);
    ctx.stroke();
    const fl = 16 + flick * 3;
    ctx.fillStyle = '#ff7b2f';
    ctx.beginPath();
    ctx.moveTo(s.x - fl * 0.6, s.y + 4);
    ctx.quadraticCurveTo(s.x - fl * 0.7, s.y - fl, s.x, s.y - fl * 1.5);
    ctx.quadraticCurveTo(s.x + fl * 0.7, s.y - fl, s.x + fl * 0.6, s.y + 4);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(s.x, s.y - 6, 6 + flick, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.kind === 'torch') {
    ctx.strokeStyle = '#5a3d28';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y + 12);
    ctx.lineTo(s.x, s.y - 10);
    ctx.stroke();
    ctx.fillStyle = '#ff9f2f';
    ctx.beginPath();
    ctx.arc(s.x, s.y - 16, 7 + flick, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.arc(s.x, s.y - 16, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.kind === 'palisade') {
    ctx.fillStyle = s.hp <= 1 ? '#7a5a34' : '#8a6a3a';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(s.x + i * 12 - 6, s.y + 14);
      ctx.lineTo(s.x + i * 12 - 6, s.y - 12);
      ctx.lineTo(s.x + i * 12, s.y - 22);
      ctx.lineTo(s.x + i * 12 + 6, s.y - 12);
      ctx.lineTo(s.x + i * 12 + 6, s.y + 14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#5a3d28';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s.x - 20, s.y + 2);
    ctx.lineTo(s.x + 20, s.y + 2);
    ctx.stroke();
  } else if (s.kind === 'snare') {
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s.x - 12, s.y);
    ctx.lineTo(s.x - 22, s.y - 8);
    ctx.stroke();
  }
}

function drawPlayer(ctx, p, time) {
  const bob = Math.sin(p.steps) * 2;
  const hurt = p.hurtT > 0;
  ctx.save();
  if (hurt) ctx.globalAlpha = 0.75;
  // Cloak.
  ctx.fillStyle = PALETTE.playerCloak;
  ctx.beginPath();
  ctx.moveTo(p.x - 13, p.y + 12);
  ctx.quadraticCurveTo(p.x - 15, p.y - 8, p.x, p.y - 14);
  ctx.quadraticCurveTo(p.x + 15, p.y - 8, p.x + 13, p.y + 12);
  ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#5a3d28';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 16 + bob * 0.4, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.arc(p.x + p.facing * 3, p.y - 15 + bob * 0.4, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // The lantern, swinging at her side.
  const swing = Math.sin(time * 2.2) * 4;
  const lx = p.x + p.facing * 16;
  const ly = p.y + 2 + swing * 0.4;
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + p.facing * 8, p.y - 4);
  ctx.lineTo(lx, ly - 6);
  ctx.stroke();
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(lx - 5, ly - 8, 10, 13);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(lx - 3, ly - 5, 6, 8);
  // Lantern swing arc.
  if (p.swingT > 0) {
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 52, -0.6 + (0.28 - p.swingT) * 6 * p.facing, 1.4 + (0.28 - p.swingT) * 6 * p.facing);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCreature(ctx, e, time) {
  const wob = Math.sin(e.phase) * 3;
  if (e.kind === 'wisp') {
    ctx.fillStyle = 'rgba(139, 127, 240, 0.35)';
    ctx.beginPath();
    ctx.arc(e.x, e.y + 6, e.radius + 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6d5fd0';
    ctx.beginPath();
    ctx.arc(e.x, e.y + wob * 0.4, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e4ff';
    ctx.beginPath();
    ctx.arc(e.x - 5, e.y - 3, 3, 0, Math.PI * 2);
    ctx.arc(e.x + 5, e.y - 3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b2350';
    ctx.beginPath();
    ctx.arc(e.x - 5, e.y - 3, 1.4, 0, Math.PI * 2);
    ctx.arc(e.x + 5, e.y - 3, 1.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'howler') {
    ctx.fillStyle = '#8e2f47';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c1d2e';
    ctx.beginPath();
    ctx.moveTo(e.x - 18, e.y - 16);
    ctx.lineTo(e.x - 26, e.y - 34);
    ctx.lineTo(e.x - 8, e.y - 22);
    ctx.moveTo(e.x + 18, e.y - 16);
    ctx.lineTo(e.x + 26, e.y - 34);
    ctx.lineTo(e.x + 8, e.y - 22);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(e.x - 8, e.y - 6, 4, 0, Math.PI * 2);
    ctx.arc(e.x + 8, e.y - 6, 4, 0, Math.PI * 2);
    ctx.fill();
    if (e.state === 'aim') {
      ctx.strokeStyle = 'rgba(255, 80, 80, 0.8)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x + (e.chargeDx || 0) * 120, e.y + (e.chargeDy || 0) * 120);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else if (e.kind === 'mite') {
    ctx.fillStyle = '#5c8a4a';
    ctx.beginPath();
    ctx.arc(e.x, e.y + wob * 0.3, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3c5a30';
    ctx.lineWidth = 2;
    for (let l = -1; l <= 1; l += 1) {
      ctx.beginPath();
      ctx.moveTo(e.x + l * 5, e.y + 4);
      ctx.lineTo(e.x + l * 8, e.y + 12);
      ctx.stroke();
    }
    ctx.fillStyle = '#1d2f24';
    ctx.beginPath();
    ctx.arc(e.x - 3, e.y - 2, 1.6, 0, Math.PI * 2);
    ctx.arc(e.x + 3, e.y - 2, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMoth(ctx, m, time) {
  const glow = 0.6 + Math.sin(m.phase * 2) * 0.3;
  ctx.fillStyle = `rgba(255, 209, 102, ${0.25 * glow})`;
  ctx.beginPath();
  ctx.arc(m.x, m.y, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.ellipse(m.x, m.y, 4, 6, Math.sin(m.phase * 6) * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(m.x, m.y, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticles(ctx, particles) {
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The darkness and the light: one overlay, holes punched where flames are. */
const lightCanvas = document.createElement('canvas');
lightCanvas.width = VIEW.width;
lightCanvas.height = VIEW.height;

function drawLighting(ctx, cam, game, time) {
  const dark = darknessAt(time);
  if (dark <= 0.02) return;
  const lctx = lightCanvas.getContext('2d');
  lctx.clearRect(0, 0, VIEW.width, VIEW.height);
  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = `rgba(8, 12, 34, ${0.55 * dark})`;
  lctx.fillRect(0, 0, VIEW.width, VIEW.height);
  lctx.globalCompositeOperation = 'destination-out';
  const holes = [];
  const p = game.player;
  const flameR = 95 + p.flame * 1.7;
  holes.push({ x: p.x - cam.x, y: p.y - cam.y, r: flameR });
  for (const s of game.world.structures) {
    if (s.light > 0) holes.push({ x: s.x - cam.x, y: s.y - cam.y, r: s.light });
  }
  for (const m of game.world.moths) {
    holes.push({ x: m.x - cam.x, y: m.y - cam.y, r: 26 });
  }
  for (const h of holes) {
    const g = lctx.createRadialGradient(h.x, h.y, 8, h.x, h.y, h.r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.75, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath();
    lctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    lctx.fill();
  }
  ctx.drawImage(lightCanvas, 0, 0);

  // Stars, only when the dark is deep.
  if (dark > 0.6) {
    ctx.fillStyle = `rgba(255, 255, 255, ${(dark - 0.6) * 1.4})`;
    for (let i = 0; i < 60; i += 1) {
      const sx = (tileHash(i, 7) * VIEW.width + time * 2) % VIEW.width;
      const sy = tileHash(i, 13) * 200;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  // Sky tint on top of everything, lightly.
  const sky = skyAt(time);
  ctx.fillStyle = `rgba(${sky.r}, ${sky.g}, ${sky.b}, ${sky.a * 0.5})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

/** Draw the whole world frame: ground, nodes, structures, creatures, player. */
export function drawWorld(ctx, game, time) {
  const cam = cameraFor(game.player.x, game.player.y);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawGround(ctx, cam, time, game.world);
  const drawables = [];
  for (const n of game.world.nodes) drawables.push({ y: n.y, draw: () => drawNode(ctx, n, time) });
  for (const s of game.world.structures) drawables.push({ y: s.y, draw: () => drawStructure(ctx, s, time) });
  for (const m of game.world.moths) drawables.push({ y: m.y, draw: () => drawMoth(ctx, m, time) });
  for (const e of game.enemies) drawables.push({ y: e.y, draw: () => drawCreature(ctx, e, time) });
  drawables.push({ y: game.player.y, draw: () => drawPlayer(ctx, game.player, time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  drawParticles(ctx, game.particles);
  // The gather in progress: a ring over the node Wren is working on.
  const target = game.player.gatherTarget;
  if (target && target.alive) {
    const frac = 1 - game.player.gatherT / 0.55;
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(target.x, target.y - 30, 18, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  drawLighting(ctx, cam, game, time);
  return cam;
}
